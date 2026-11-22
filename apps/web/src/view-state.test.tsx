// @vitest-environment jsdom
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  cancelViewScrollRestores,
  forgetViewState,
  useViewScroll,
  useViewState,
  ViewStateScope,
} from "./view-state";

let container: HTMLDivElement;
let root: Root;
let height = 200;
let contentHeight = 1000;
const scrollTops = new WeakMap<Element, number>();

function installLayout() {
  const proto = window.HTMLElement.prototype;
  Object.defineProperty(proto, "clientHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains("scroller") ? height : 0;
    },
  });
  // Clamped like a browser's: at most the content's overflow.
  Object.defineProperty(window.Element.prototype, "scrollTop", {
    configurable: true,
    get(this: Element) {
      return scrollTops.get(this) ?? 0;
    },
    set(this: Element, value: number) {
      scrollTops.set(
        this,
        Math.max(0, Math.min(value, Math.max(0, contentHeight - height))),
      );
    },
  });
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
}

let setCount: (update: (value: number) => number) => void = () => undefined;

function Counter({ name }: { readonly name: string }) {
  const [count, set] = useViewState(name, 0);
  setCount = set;
  return <output>{count}</output>;
}

function Scroller() {
  const ref = useRef<HTMLDivElement>(null);
  useViewScroll(ref, "scroll.list");
  return (
    <div className="scroller" ref={ref}>
      <div />
    </div>
  );
}

const output = () => container.querySelector("output")!.textContent;
const scroller = () => container.querySelector<HTMLElement>(".scroller")!;

describe("builder view state", () => {
  beforeEach(() => {
    installLayout();
    forgetViewState();
    height = 200;
    contentHeight = 1000;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("starts a remounted view from its remembered value", () => {
    act(() =>
      root.render(
        <ViewStateScope name="character:a">
          <ViewStateScope name="tab:inventory">
            <Counter name="count" />
          </ViewStateScope>
        </ViewStateScope>,
      ),
    );
    act(() => setCount((value) => value + 2));
    act(() => root.render(<></>));
    act(() =>
      root.render(
        <ViewStateScope name="character:a">
          <ViewStateScope name="tab:inventory">
            <Counter name="count" />
          </ViewStateScope>
        </ViewStateScope>,
      ),
    );
    expect(output()).toBe("2");
  });

  it("reads another scope's own value when the scope changes in place", () => {
    const at = (tab: string) => (
      <ViewStateScope name={`character:a/tab:${tab}`}>
        <Counter name="count" />
      </ViewStateScope>
    );
    act(() => root.render(at("inventory")));
    act(() => setCount(() => 5));
    act(() => root.render(at("loadout")));
    expect(output()).toBe("0");
    act(() => setCount(() => 1));
    act(() => root.render(at("inventory")));
    expect(output()).toBe("5");
    // Another character keeps nothing of this one's.
    act(() =>
      root.render(
        <ViewStateScope name="character:b/tab:inventory">
          <Counter name="count" />
        </ViewStateScope>,
      ),
    );
    expect(output()).toBe("0");
  });

  it("restores a scroll position, waiting for the content to be tall enough", async () => {
    const view = (
      <ViewStateScope name="character:a/tab:overview">
        <Scroller />
      </ViewStateScope>
    );
    act(() => root.render(view));
    act(() => {
      scroller().scrollTop = 500;
      scroller().dispatchEvent(new Event("scroll"));
    });
    act(() => root.render(<></>));
    // Shown again before its rows have rendered in.
    contentHeight = 300;
    act(() => root.render(view));
    expect(scroller().scrollTop).toBe(100);
    contentHeight = 1000;
    act(() => {
      scroller().firstElementChild!.append(document.createElement("p"));
    });
    // MutationObserver callbacks run as microtasks.
    await Promise.resolve();
    expect(scroller().scrollTop).toBe(500);
    // Once reached, the player's own scrolling is remembered again.
    act(() => {
      scroller().scrollTop = 40;
      scroller().dispatchEvent(new Event("scroll"));
    });
    act(() => root.render(<></>));
    act(() => root.render(view));
    expect(scroller().scrollTop).toBe(40);
  });

  it("stops restoring when a landing cancels it", async () => {
    const view = (
      <ViewStateScope name="character:a/tab:overview">
        <Scroller />
      </ViewStateScope>
    );
    act(() => root.render(view));
    act(() => {
      scroller().scrollTop = 500;
      scroller().dispatchEvent(new Event("scroll"));
    });
    act(() => root.render(<></>));
    contentHeight = 300;
    act(() => root.render(view));
    cancelViewScrollRestores();
    contentHeight = 1000;
    act(() => {
      scroller().firstElementChild!.append(document.createElement("p"));
    });
    await Promise.resolve();
    expect(scroller().scrollTop).toBe(100);
  });

  it("stops restoring when the player scrolls or clicks", async () => {
    const view = (
      <ViewStateScope name="character:a/tab:overview">
        <Scroller />
      </ViewStateScope>
    );
    act(() => root.render(view));
    act(() => {
      scroller().scrollTop = 500;
      scroller().dispatchEvent(new Event("scroll"));
    });
    act(() => root.render(<></>));
    contentHeight = 300;
    act(() => root.render(view));
    window.dispatchEvent(new Event("wheel"));
    contentHeight = 1000;
    act(() => {
      scroller().firstElementChild!.append(document.createElement("p"));
    });
    await Promise.resolve();
    expect(scroller().scrollTop).toBe(100);
  });
});
