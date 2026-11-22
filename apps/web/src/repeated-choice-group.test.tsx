import type { CharacterRecord } from "@4ecb/character-domain";
import type { ContentEntity } from "@4ecb/content-domain";
import type {
  CandidateDecision,
  EvaluatedCharacter,
  EvaluatedChoice,
} from "@4ecb/rules-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  choiceSectionId,
  presentLevelChoices,
  presentedUnitChoices,
  repeatedChoiceTableKind,
  reviewLandingElementIds,
} from "./builder-ui";
import { RepeatedChoiceGroup } from "./ChoiceEditors";

const entity = (id: string, name: string, type: string): ContentEntity =>
  ({
    id,
    name,
    type,
    source: "Synthetic",
    attributes: [],
    categories: [],
    specifics: [],
    rules: [],
    description: "",
    extensions: [],
  }) as unknown as ContentEntity;

const languages = [
  entity("ID_SYN_LANGUAGE_ELVEN", "Elven", "Language"),
  entity("ID_SYN_LANGUAGE_DWARVEN", "Dwarven", "Language"),
  entity("ID_SYN_LANGUAGE_GOBLIN", "Goblin", "Language"),
  entity("ID_SYN_LANGUAGE_DRACONIC", "Draconic", "Language"),
];
const linguist = entity("ID_SYN_FEAT_LINGUIST", "Linguist", "Feat");
const byId = new Map(
  [...languages, linguist].map((value) => [value.id.toLowerCase(), value]),
);

const candidate = (definitionId: string): CandidateDecision => ({
  definitionId,
  eligible: true,
  sourceEntitled: true,
  rulesLegal: true,
  activeDefinition: false,
  activeOccurrenceIds: [],
  providerOccurrenceIds: [],
  reasons: [],
});

/** Linguist's `select type="Language" number="3"`: three slots, one rule. */
const slots = (selected: readonly (string | undefined)[]): EvaluatedChoice[] =>
  selected.map((pick, index) => ({
    id: `choice:linguist:${index}`,
    level: 1,
    providerOccurrenceId: "occ:linguist",
    ruleOrdinal: 0,
    index,
    type: "Language",
    optional: false,
    ...(pick === undefined ? {} : { selectedOccurrenceId: `occ:${pick}` }),
    candidates: languages.map(({ id }) => candidate(id)),
  }));

function evaluationFor(choices: readonly EvaluatedChoice[]) {
  return {
    level: 1,
    choices,
    occurrences: [
      {
        id: "occ:linguist",
        definitionId: linguist.id,
        acquiredLevel: 1,
        children: [],
      },
      ...choices.flatMap((choice) =>
        choice.selectedOccurrenceId === undefined
          ? []
          : [
              {
                id: choice.selectedOccurrenceId,
                definitionId: choice.selectedOccurrenceId.slice(4),
                parentId: "occ:linguist",
                acquiredLevel: 1,
                children: [],
              },
            ],
      ),
    ],
  } as unknown as EvaluatedCharacter;
}

const build = {
  effectiveLevel: 1,
  levels: [],
  grabbag: [],
} as unknown as CharacterRecord["build"];

function render(choices: readonly EvaluatedChoice[]): string {
  return renderToStaticMarkup(
    <RepeatedChoiceGroup
      choices={choices}
      evaluation={evaluationFor(choices)}
      build={build}
      entities={[...byId.values()]}
      byId={byId}
      rollbackRevision={0}
      onDispatch={() => undefined}
    />,
  );
}

describe("a repeated language choice", () => {
  it("is one multi-select table, not one table per slot", () => {
    const choices = slots(["ID_SYN_LANGUAGE_ELVEN", undefined, undefined]);
    expect(repeatedChoiceTableKind(choices)).toBe("option");
    const html = render(choices);
    expect(html.match(/candidate-selection-table /g)).toHaveLength(1);
    expect(html).not.toContain("grouped-choice-item");
    expect(html).toContain("1 of 3 chosen");
    // Still incomplete (orange) until every slot is filled.
    expect(html).toContain("choice-section-incomplete");
  });

  it("is complete once every slot holds a language", () => {
    const html = render(
      slots([
        "ID_SYN_LANGUAGE_ELVEN",
        "ID_SYN_LANGUAGE_DWARVEN",
        "ID_SYN_LANGUAGE_GOBLIN",
      ]),
    );
    expect(html).toContain("3 of 3 chosen");
    expect(html).not.toContain("choice-section-incomplete");
  });
});

describe("a repeated language choice's level tab", () => {
  const choices = slots(["ID_SYN_LANGUAGE_ELVEN", undefined, undefined]);
  const presentation = presentLevelChoices(choices);

  it("lists the group once and reads every slot for completeness", () => {
    expect(presentation.presentationChoices).toEqual([choices[0]]);
    expect(
      presentedUnitChoices(presentation.presentationChoices, presentation),
    ).toEqual(choices);
  });

  it("lands a later slot's Review on the shared table", () => {
    expect(reviewLandingElementIds(choices[2]!, presentation, "panel")).toEqual(
      [choiceSectionId(choices[0]!.id), "panel"],
    );
  });
});

describe("repeatedChoiceTableKind", () => {
  const typed = (type: string): EvaluatedChoice[] =>
    slots([undefined, undefined]).map((choice) => ({ ...choice, type }));

  it("shares one table for feats, powers, class features and option tables", () => {
    expect(repeatedChoiceTableKind(typed("Feat"))).toBe("feat");
    expect(repeatedChoiceTableKind(typed("Power"))).toBe("power");
    expect(repeatedChoiceTableKind(typed("Class Feature"))).toBe("feature");
    expect(repeatedChoiceTableKind(typed("Hybrid Class"))).toBe("option");
  });

  it("keeps per-slot editors for swaps", () => {
    expect(repeatedChoiceTableKind(typed("Replacement"))).toBeUndefined();
  });
});

describe("identical selects of one source", () => {
  /** Well Traveled's two `select type="Language" number="2"`: the second
   *  rule repeats the first (`repeatsRuleOrdinal`), one pick of four. */
  const wellTraveled = (
    selected: readonly (string | undefined)[],
  ): EvaluatedChoice[] =>
    slots(selected).map((choice, slot) => {
      const ruleOrdinal = slot < 2 ? 0 : 1;
      return {
        ...choice,
        ruleOrdinal,
        index: slot % 2,
        ...(ruleOrdinal === 0 ? {} : { repeatsRuleOrdinal: 0 }),
      };
    });

  it("share one table across their rules", () => {
    const choices = wellTraveled([
      "ID_SYN_LANGUAGE_ELVEN",
      undefined,
      "ID_SYN_LANGUAGE_GOBLIN",
      undefined,
    ]);
    const presentation = presentLevelChoices(choices);
    expect(presentation.presentationChoices).toEqual([choices[0]]);
    expect(presentation.repeatedGroupByChoiceId.get(choices[3]!.id)).toEqual(
      choices,
    );
    const html = render(choices);
    expect(html.match(/candidate-selection-table /g)).toHaveLength(1);
    expect(html).toContain("2 of 4 chosen");
    expect(html).toContain("choice-section-incomplete");
    // Review of the second rule's slot lands on the shared table.
    expect(reviewLandingElementIds(choices[3]!, presentation, "panel")).toEqual(
      [choiceSectionId(choices[0]!.id), "panel"],
    );
  });

  it("stay apart from a different select of the same source", () => {
    // Two selects that differ (no `repeatsRuleOrdinal`): two groups.
    const separate = slots([undefined, undefined, undefined, undefined]).map(
      (choice, slot) => ({
        ...choice,
        ruleOrdinal: slot < 2 ? 0 : 1,
        index: slot % 2,
      }),
    );
    const groups = new Set(
      presentLevelChoices(separate).repeatedGroupByChoiceId.values(),
    );
    expect([...groups].map((group) => group.length)).toEqual([2, 2]);
  });
});
