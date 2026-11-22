import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";

/**
 * Builder tabs keep their view state (search text, filters, sort, folded
 * bands, the inspected row, scroll positions) when the player switches to
 * another tab and comes back. The state lives in memory for the session,
 * keyed by a scope path (`character:<id>/tab:inventory/…`) built from nested
 * `ViewStateScope`s; it is not character data and never reaches the
 * CharacterRecord, and a reload starts fresh. Outside any scope the hooks
 * behave like plain `useState`, so the same components in dialogs or
 * Settings remember nothing.
 *
 * Only the first visit to a view starts from its defaults (the Build tab's
 * level tabs arrive folded, a table pre-scrolls to its pick); every later
 * visit restores where the player left it. Explicit navigation (an issue's
 * Review, review-landing.ts) outranks a remembered scroll.
 */
const store = new Map<string, unknown>();

const ViewStateScopeContext = createContext<string | undefined>(undefined);

export function ViewStateScope({
  name,
  children,
}: {
  readonly name: string;
  readonly children: ReactNode;
}) {
  const parent = useContext(ViewStateScopeContext);
  return (
    <ViewStateScopeContext.Provider
      value={parent === undefined ? name : `${parent}/${name}`}
    >
      {children}
    </ViewStateScopeContext.Provider>
  );
}

/** The enclosing scope's path, or undefined outside every scope. */
export function useViewStateScopePath(): string | undefined {
  return useContext(ViewStateScopeContext);
}

function viewStatePath(scope: string | undefined, key: string) {
  return scope === undefined ? undefined : `${scope}/${key}`;
}

/** Forgets everything remembered under `scope` (tests, mostly). */
export function forgetViewState(scope?: string): void {
  if (scope === undefined) {
    store.clear();
    return;
  }
  const prefix = `${scope}/`;
  for (const path of [...store.keys()])
    if (path.startsWith(prefix)) store.delete(path);
}

/** The remembered value at `key` in the current scope, if any. */
export function useRememberedViewState<T>(
  key: string,
  scope?: string,
): T | undefined {
  const context = useContext(ViewStateScopeContext);
  const path = viewStatePath(scope ?? context, key);
  return path === undefined ? undefined : (store.get(path) as T | undefined);
}

/**
 * `useState` whose value is remembered under `key` in the enclosing scope:
 * a remount (the tab shown again) starts from the remembered value, and a
 * different scope path (another level's table) reads its own. `scope`
 * names the scope explicitly, for the component that provides it.
 */
export function useViewState<T>(
  key: string,
  initial: T | (() => T),
  scope?: string,
): [T, Dispatch<SetStateAction<T>>] {
  const context = useContext(ViewStateScopeContext);
  const path = viewStatePath(scope ?? context, key);
  const read = (): T =>
    path !== undefined && store.has(path)
      ? (store.get(path) as T)
      : typeof initial === "function"
        ? (initial as () => T)()
        : initial;
  const [state, setState] = useState(() => ({ path, value: read() }));
  let current = state;
  if (state.path !== path) {
    current = { path, value: read() };
    setState(current);
  }
  const setValue = useCallback<Dispatch<SetStateAction<T>>>(
    (action) =>
      setState((previous) => {
        const value =
          typeof action === "function"
            ? (action as (value: T) => T)(previous.value)
            : action;
        if (previous.path !== undefined) store.set(previous.path, value);
        return { path: previous.path, value };
      }),
    [],
  );
  return [current.value, setValue];
}

/** Input that means the player has taken over: stop restoring for them. */
const USER_INPUT = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
/** Content arrives late (a re-evaluation); give up after this long. */
const RESTORE_TIMEOUT_MS = 10_000;

const pendingRestores = new Set<() => void>();

/**
 * Stops every scroll restore still waiting for content. An explicit landing
 * (an issue's Review, review-landing.ts) calls it so its own scroll wins.
 */
export function cancelViewScrollRestores(): void {
  for (const cancel of [...pendingRestores]) cancel();
}

let suppressions = 0;

/**
 * While a landing is requested (until it settles), restores neither run
 * nor start: an element mounting on the way to the landed choice keeps the
 * scroll the landing gives it. Returns the release.
 */
export function suppressViewScrollRestores(): () => void {
  suppressions += 1;
  cancelViewScrollRestores();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    suppressions -= 1;
  };
}

/** The window's scroll, for layouts where the page itself scrolls. */
export const WINDOW_SCROLL: RefObject<"window"> = { current: "window" };

/**
 * Remembers `ref`'s scroll position under `key` and restores it when the
 * element mounts (or is replaced by a remount) or is shown again (a
 * `hidden` tab), retrying as its content grows until it can reach the
 * remembered offset, the player scrolls or clicks, or a landing cancels it.
 * Returns the remembered offset found at mount, so a table can skip its own
 * opening pre-scroll.
 */
export function useViewScroll(
  ref: RefObject<HTMLElement | null> | RefObject<"window">,
  key: string,
  scope?: string,
): number | undefined {
  const context = useContext(ViewStateScopeContext);
  const path = viewStatePath(scope ?? context, key);
  const remembered = useRef<{ path: string | undefined; top?: number }>(
    undefined,
  );
  if (remembered.current?.path !== path) {
    const top = path === undefined ? undefined : store.get(path);
    remembered.current = {
      path,
      ...(typeof top === "number" ? { top } : {}),
    };
  }
  // Every commit: the element behind `ref` can change without the hook's
  // inputs changing (a keyed parent remounting it).
  const attached = useRef<{
    readonly target: HTMLElement | "window" | null;
    readonly path: string | undefined;
    readonly detach: () => void;
  }>(undefined);
  useLayoutEffect(() => {
    const target = ref.current;
    if (attached.current?.target === target && attached.current.path === path)
      return;
    attached.current?.detach();
    attached.current = {
      target,
      path,
      detach:
        path === undefined || target === null
          ? () => {}
          : attachScrollMemory(target, path),
    };
  });
  useLayoutEffect(
    () => () => {
      attached.current?.detach();
      attached.current = undefined;
    },
    [],
  );
  return remembered.current?.top;
}

function attachScrollMemory(
  target: HTMLElement | "window",
  path: string,
): () => void {
  const element = target === "window" ? document.scrollingElement : target;
  if (element === null) return () => {};
  const view = element.ownerDocument.defaultView;
  const scrollEvents: EventTarget | null = target === "window" ? view : element;
  const shown = () => target === "window" || element.clientHeight > 0;
  let pending = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const apply = () => {
    if (!pending || !shown()) return;
    const top = store.get(path);
    if (typeof top !== "number") {
      stop();
      return;
    }
    element.scrollTop = top;
    if (Math.abs(element.scrollTop - top) <= 1) stop();
  };
  // While waiting, rows rendering in (a table filling with candidates) grow
  // the content without resizing the element itself.
  const mutations =
    typeof MutationObserver === "undefined"
      ? undefined
      : new MutationObserver(apply);
  function stop() {
    pending = false;
    pendingRestores.delete(stop);
    mutations?.disconnect();
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    for (const type of USER_INPUT) view?.removeEventListener(type, stop, true);
  }
  const start = () => {
    if (suppressions > 0) return;
    const top = store.get(path);
    if (typeof top !== "number" || top <= 0) return;
    if (!pending) {
      pending = true;
      pendingRestores.add(stop);
      mutations?.observe(element, { childList: true, subtree: true });
      for (const type of USER_INPUT)
        view?.addEventListener(type, stop, { capture: true, passive: true });
      timer = setTimeout(stop, RESTORE_TIMEOUT_MS);
    }
    apply();
  };
  const save = () => {
    // Restoring (or the browser clamping a shrinking page) isn't the
    // player's scroll, and a hidden element reads 0.
    if (pending || !shown()) return;
    store.set(path, element.scrollTop);
  };
  scrollEvents?.addEventListener("scroll", save, { passive: true });
  start();
  let wasShown = shown();
  const observer =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(() => {
          const nowShown = shown();
          if (nowShown && !wasShown) start();
          else apply();
          wasShown = nowShown;
        });
  observer?.observe(element);
  const content = element.firstElementChild;
  if (content !== null) observer?.observe(content);
  return () => {
    scrollEvents?.removeEventListener("scroll", save);
    observer?.disconnect();
    stop();
  };
}
