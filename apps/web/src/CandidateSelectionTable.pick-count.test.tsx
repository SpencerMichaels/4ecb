// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { ContentEntity } from "@4ecb/content-domain";
import type { CandidateDecision } from "@4ecb/rules-engine";

import { CandidateSelectionTable } from "./CandidateSelectionTable";

function power(id: string, name: string): ContentEntity {
  return {
    id,
    name,
    type: "Power",
    source: "test",
    sources: ["test"],
    attributes: [],
    categories: [],
    specifics: [],
    rules: [],
    description: "",
    extensions: [],
    provenance: { sourceKey: "test", sourceOrdinal: 0 },
  };
}

const entities = [
  power("ID_MOCKERY", "Vicious Mockery"),
  power("ID_MISSTEP", "Misstep"),
  power("ID_WORD", "Guiding Word"),
];
const byId = new Map(
  entities.map((entity) => [entity.id.toLocaleLowerCase(), entity]),
);

function candidate(entity: ContentEntity): CandidateDecision {
  return {
    definitionId: entity.id,
    eligible: true,
    sourceEntitled: true,
    rulesLegal: true,
    activeDefinition: false,
    activeOccurrenceIds: [],
    providerOccurrenceIds: [],
    reasons: [],
  };
}

describe("choice table pick count", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    (
      globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    ).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function render(selectionLimit: number, chosenCount: number) {
    act(() =>
      root.render(
        <CandidateSelectionTable
          kind="power"
          candidates={entities.map(candidate)}
          featGroups={[]}
          selectedIds={new Set(chosenCount > 0 ? ["ID_MOCKERY"] : [])}
          expandedGroupKey=""
          byId={byId}
          disabled={false}
          selectionLimit={selectionLimit}
          chosenCount={chosenCount}
          onExpandGroup={() => undefined}
          onInspect={() => undefined}
          onToggle={() => undefined}
        />,
      ),
    );
  }

  const toolbarCounts = () =>
    [
      ...container.querySelectorAll(
        ".selection-table-toolbar > .selection-table-picks, .selection-table-toolbar > .selection-table-count",
      ),
    ].map((element) => element.textContent);

  it("shows a multi-pick table's chosen of allowed before its row count", () => {
    render(2, 1);
    expect(toolbarCounts()).toEqual(["1 of 2 chosen", "3 shown"]);
  });

  it("keeps a single-pick table's row count alone", () => {
    render(1, 1);
    expect(toolbarCounts()).toEqual(["3 shown"]);
  });
});
