// @vitest-environment jsdom
import { act, useContext, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { ContentEntity } from "@4ecb/content-domain";
import type { CandidateDecision } from "@4ecb/rules-engine";

import {
  CandidateInspectionScope,
  InspectCandidateContext,
} from "./builder-choice-context";
import {
  CandidateSelectionTable,
  type InspectedOption,
} from "./CandidateSelectionTable";
import {
  forgetViewState,
  suppressViewScrollRestores,
  ViewStateScope,
} from "./view-state";

// A modelled layout (jsdom has none), as in the pre-scroll test: the table's
// scroll box is 300px tall at y=100 with a 30px header and 20px rows.
const VIEWPORT_TOP = 100;
const HEADER = 30;
const ROW = 20;
const VIEWPORT = 300;
const scrollTops = new WeakMap<Element, number>();
const observers = new Set<FakeResizeObserver>();

class FakeResizeObserver {
  constructor(private readonly callback: () => void) {}
  observe() {
    observers.add(this);
  }
  disconnect() {
    observers.delete(this);
  }
}

const scrollBox = (element: Element) =>
  element.closest(".selection-table-scroll");
const rect = (top: number, height: number) =>
  ({ top, height, bottom: top + height }) as DOMRect;

function installLayout() {
  const proto = window.HTMLElement.prototype;
  Object.defineProperty(proto, "clientHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains("selection-table-scroll") ? VIEWPORT : 0;
    },
  });
  Object.defineProperty(proto, "scrollHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return this.classList.contains("selection-table-scroll")
        ? HEADER + this.querySelectorAll("tbody tr").length * ROW
        : 0;
    },
  });
  Object.defineProperty(window.Element.prototype, "scrollTop", {
    configurable: true,
    get(this: Element) {
      return scrollTops.get(this) ?? 0;
    },
    set(this: Element, value: number) {
      scrollTops.set(this, value);
    },
  });
  proto.getBoundingClientRect = function (this: HTMLElement) {
    const box = scrollBox(this);
    if (box === null) return rect(0, 0);
    if (this === box) return rect(VIEWPORT_TOP, VIEWPORT);
    if (this.tagName === "THEAD") return rect(VIEWPORT_TOP, HEADER);
    const row = this.closest("tbody tr");
    if (row === null) return rect(0, 0);
    const index = [...box.querySelectorAll("tbody tr")].indexOf(row);
    return rect(
      VIEWPORT_TOP + HEADER + index * ROW - (scrollTops.get(box) ?? 0),
      ROW,
    );
  };
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver =
    FakeResizeObserver;
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
}

function power(index: number): ContentEntity {
  const id = `POWER_${String(index).padStart(3, "0")}`;
  return {
    id,
    name: `Power ${String(index).padStart(3, "0")}`,
    type: "Power",
    source: "test",
    sources: ["test"],
    attributes: [],
    categories: [],
    specifics: [],
    rules: [],
    description: "",
    extensions: [],
    provenance: { sourceKey: "test", sourceOrdinal: index },
  };
}

const entities = Array.from({ length: 40 }, (_, index) => power(index));
const byId = new Map(
  entities.map((entity) => [entity.id.toLocaleLowerCase(), entity]),
);
const candidates = (): CandidateDecision[] =>
  entities.map((entity) => ({
    definitionId: entity.id,
    eligible: true,
    sourceEntitled: true,
    rulesLegal: true,
    activeDefinition: false,
    activeOccurrenceIds: [],
    providerOccurrenceIds: [],
    reasons: [],
  }));

let container: HTMLDivElement;
let root: Root;
let inspected: (InspectedOption | undefined)[] = [];

/** A choice editor's table: rows inspect through the scope's context. */
function Table({ tableKey }: { readonly tableKey: string }) {
  const inspect = useContext(InspectCandidateContext);
  return (
    <CandidateSelectionTable
      viewStateKey={tableKey}
      kind="power"
      candidates={candidates()}
      featGroups={[]}
      selectedIds={new Set(["POWER_020"])}
      expandedGroupKey=""
      byId={byId}
      disabled={false}
      onExpandGroup={() => undefined}
      onInspect={(candidate) =>
        inspect?.({
          candidate,
          entity: byId.get(candidate.definitionId.toLocaleLowerCase())!,
          favoritable: true,
        })
      }
      onToggle={() => undefined}
    />
  );
}

function render(scope: string | undefined, tableKey = "at-will") {
  const table: ReactNode = (
    <CandidateInspectionScope onInspect={(option) => inspected.push(option)}>
      <Table tableKey={tableKey} />
    </CandidateInspectionScope>
  );
  act(() =>
    root.render(
      scope === undefined ? (
        table
      ) : (
        <ViewStateScope name={scope}>{table}</ViewStateScope>
      ),
    ),
  );
}
const unmount = () => act(() => root.render(<></>));

const viewport = () =>
  container.querySelector<HTMLElement>(".selection-table-scroll")!;
const filterInput = () =>
  container.querySelector<HTMLInputElement>('input[type="search"]')!;
function type(value: string) {
  const input = filterInput();
  act(() => {
    Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value",
    )!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
function scrollTo(top: number) {
  act(() => {
    viewport().scrollTop = top;
    viewport().dispatchEvent(new Event("scroll"));
  });
}
const rowButton = (name: string) =>
  [...container.querySelectorAll<HTMLButtonElement>("tbody tr button")].find(
    (button) => button.querySelector("span")?.textContent === name,
  )!;

describe("candidate table view state", () => {
  beforeEach(() => {
    installLayout();
    observers.clear();
    forgetViewState();
    inspected = [];
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("brings back its search and scroll when its tab is shown again", () => {
    render("character:a/tab:build/level:1");
    // The first visit pre-scrolls to the pick.
    expect(viewport().scrollTop).toBe(20 * ROW);
    type("Power 0");
    scrollTo(60);
    unmount();

    render("character:a/tab:build/level:1");
    expect(filterInput().value).toBe("Power 0");
    // A later visit returns to where the player left it, not to the pick.
    expect(viewport().scrollTop).toBe(60);
  });

  it("keeps each level's table to itself", () => {
    render("character:a/tab:build/level:1");
    type("Power 01");
    unmount();
    render("character:a/tab:build/level:2");
    expect(filterInput().value).toBe("");
    unmount();
    render("character:a/tab:build/level:1");
    expect(filterInput().value).toBe("Power 01");
  });

  it("remembers nothing outside a view-state scope (dialogs, Settings)", () => {
    render(undefined);
    type("Power 01");
    unmount();
    render(undefined);
    expect(filterInput().value).toBe("");
  });

  it("re-inspects the row the player inspected, with its fresh candidate", () => {
    render("character:a/tab:build/level:1");
    // The first visit inspects the pick.
    expect(inspected.at(-1)?.candidate.definitionId).toBe("POWER_020");
    act(() => rowButton("Power 025").click());
    expect(inspected.at(-1)?.candidate.definitionId).toBe("POWER_025");
    const clicked = inspected.at(-1)!;
    unmount();

    inspected = [];
    render("character:a/tab:build/level:1");
    expect(inspected.at(-1)?.candidate.definitionId).toBe("POWER_025");
    // Refreshed from the table's current candidates, not the old object.
    expect(inspected.at(-1)?.candidate).not.toBe(clicked.candidate);
    expect(
      inspected.some(
        (option) => option?.candidate.definitionId === "POWER_020",
      ),
    ).toBe(false);
  });

  it("lets a requested landing outrank the remembered scroll", () => {
    render("character:a/tab:build/level:1");
    scrollTo(60);
    unmount();
    const release = suppressViewScrollRestores();
    render("character:a/tab:build/level:1");
    expect(viewport().scrollTop).toBe(0);
    release();
  });
});
