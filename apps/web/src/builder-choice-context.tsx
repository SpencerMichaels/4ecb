import {
  createContext,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";

import {
  explicitlyInspectCandidate,
  initializeCandidateInspection,
  type CandidateInspectionInitializationState,
} from "./candidate-table-initialization";
import {
  InitializeCandidateInspectionContext,
  RememberedInspectionContext,
  type InspectedOption,
  type RememberedInspection,
} from "./CandidateSelectionTable";
import {
  useRememberedViewState,
  useViewState,
  ViewStateScope,
} from "./view-state";

export const InspectCandidateContext = createContext<
  ((option: InspectedOption | undefined) => void) | undefined
>(undefined);

/**
 * The detail pane's inspection for the tables inside. The first table with
 * a selection inspects its pick; a row the player inspects outranks it.
 * Under a view-state scope (`memoryKey`), the player's inspection is
 * remembered, so the next visit shows it again instead of the pick.
 */
export function CandidateInspectionScope({
  children,
  onInspect,
  memoryKey = "inspected",
  viewStateScope,
}: {
  readonly children: ReactNode;
  readonly onInspect: (option: InspectedOption | undefined) => void;
  /** The view-state key for this scope's remembered inspection. */
  readonly memoryKey?: string;
  /** A view-state scope to open for the tables inside (and this memory). */
  readonly viewStateScope?: string;
}) {
  const remembered = useRememberedViewState<InspectedOption | null>(
    memoryKey,
    viewStateScope,
  );
  const [, remember] = useViewState<InspectedOption | null | undefined>(
    memoryKey,
    undefined,
    viewStateScope,
  );
  const initializationState = useRef<CandidateInspectionInitializationState>({
    initializationClaimed: false,
    explicitlyInspected: remembered !== undefined,
  });
  const awaitingRefresh = useRef(remembered ?? undefined);
  const inspect = useCallback(
    (option: InspectedOption | undefined) => {
      awaitingRefresh.current = undefined;
      remember(option ?? null);
      explicitlyInspectCandidate(
        initializationState.current,
        option,
        onInspect,
      );
    },
    [onInspect, remember],
  );
  const initialize = useCallback(
    (option: InspectedOption | undefined) =>
      initializeCandidateInspection(
        initializationState.current,
        option,
        onInspect,
      ),
    [onInspect],
  );
  // Show the remembered inspection straight away, unless a table (its
  // layout effects run first) already refreshed it or it was cleared.
  const restoredOnMount = useRef(false);
  useLayoutEffect(() => {
    if (restoredOnMount.current) return;
    restoredOnMount.current = true;
    if (remembered === null) onInspect(undefined);
    else if (remembered !== undefined && awaitingRefresh.current !== undefined)
      onInspect(remembered);
    // Mount only: later changes are the player's own inspections.
  }, []);
  const rememberedDefinitionId = remembered?.candidate.definitionId;
  const rememberedInspection = useMemo<RememberedInspection | undefined>(
    () =>
      rememberedDefinitionId === undefined
        ? undefined
        : {
            definitionId: rememberedDefinitionId,
            refresh: (option) => {
              if (
                awaitingRefresh.current?.candidate.definitionId !==
                option.candidate.definitionId
              )
                return;
              awaitingRefresh.current = undefined;
              remember(option);
              onInspect(option);
            },
          },
    [onInspect, remember, rememberedDefinitionId],
  );

  const scoped =
    viewStateScope === undefined ? (
      children
    ) : (
      <ViewStateScope name={viewStateScope}>{children}</ViewStateScope>
    );
  return (
    <InitializeCandidateInspectionContext.Provider value={initialize}>
      <InspectCandidateContext.Provider value={inspect}>
        <RememberedInspectionContext.Provider value={rememberedInspection}>
          {scoped}
        </RememberedInspectionContext.Provider>
      </InspectCandidateContext.Provider>
    </InitializeCandidateInspectionContext.Provider>
  );
}
