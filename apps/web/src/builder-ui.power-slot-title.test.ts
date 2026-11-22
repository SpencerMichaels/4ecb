import { describe, expect, it } from "vitest";

import type { ContentEntity } from "@4ecb/content-domain";
import type {
  CandidateDecision,
  EvaluatedCharacter,
  EvaluatedChoice,
} from "@4ecb/rules-engine";

import {
  choiceWording,
  contextualChoiceTitle,
  contextualTimelineChoiceTitle,
  repeatedChoiceGroupTitle,
  unlabeledPowerChoiceTitle,
} from "./builder-ui";

// An Essentials skald's Master of Story and Song: a class feature whose
// `<select type="Power" number="1" Category="ID_FMP_CLASS_104,daily,1">`
// has no label, beside the level's own labelled "Power Daily 1" slot.
const entity = (
  id: string,
  name: string,
  type: string,
  specifics: Readonly<Record<string, string>> = {},
): ContentEntity => ({
  id,
  name,
  type,
  source: "Public test fixture",
  sources: ["Public test fixture"],
  attributes: [],
  categories: [],
  specifics: Object.entries(specifics).map(([field, value], ordinal) => ({
    name: field,
    value,
    extraAttributes: [],
    ordinal,
  })),
  rules: [],
  description: "",
  extensions: [],
  provenance: { sourceKey: "power-slot-title", sourceOrdinal: 0 },
});

const power = (id: string, name: string, usage: string, type = "Attack") =>
  entity(id, name, "Power", {
    "Power Usage": usage,
    "Power Type": type,
    "Action Type": "Standard Action",
  });

const feature = entity(
  "FEATURE_MASTER_OF_STORY_AND_SONG",
  "Master of Story and Song",
  "Class Feature",
);
const dailies = [
  power("POWER_STIRRING_SAGA", "Stirring Saga", "Daily"),
  power("POWER_VERSE_OF_VALOR", "Verse of Valor", "Daily"),
];
const atWill = power("POWER_VICIOUS_MOCKERY", "Vicious Mockery", "At-Will");
const byId = new Map(
  [feature, ...dailies, atWill].map(
    (record) => [record.id.toLocaleLowerCase(), record] as const,
  ),
);

const candidate = (
  definitionId: string,
  reasons: readonly string[] = [],
): CandidateDecision => ({
  definitionId,
  eligible: true,
  sourceEntitled: true,
  rulesLegal: true,
  activeDefinition: false,
  activeOccurrenceIds: [],
  providerOccurrenceIds: [],
  reasons,
});

const featureChoice: EvaluatedChoice = {
  id: "story-and-song-daily",
  level: 1,
  providerOccurrenceId: "feature",
  ruleOrdinal: 0,
  index: 0,
  type: "Power",
  optional: false,
  candidates: [
    ...dailies.map(({ id }) => candidate(id)),
    // Listed only as a category mismatch: never the slot's usage.
    candidate(atWill.id, ["category"]),
  ],
};

const level = entity("LEVEL_1", "1", "Level");
byId.set(level.id.toLocaleLowerCase(), level);

const evaluation = {
  occurrences: [
    { id: "level", definitionId: level.id, acquiredLevel: 1 },
    {
      id: "feature",
      definitionId: feature.id,
      acquiredLevel: 1,
      kind: "grant",
    },
    { id: "picked", definitionId: dailies[0]!.id, acquiredLevel: 1 },
  ],
  choices: [],
  replacedSelections: [],
} as unknown as EvaluatedCharacter;

describe("an unlabeled power slot's title", () => {
  it("is the usage its offered powers share, as the level's own slots", () => {
    expect(unlabeledPowerChoiceTitle(featureChoice, evaluation, byId)).toBe(
      "Daily Power",
    );
    // Named by its source, so it never reads like the level's own slot.
    expect(contextualChoiceTitle(featureChoice, evaluation, byId)).toBe(
      "Daily Power (Master of Story and Song)",
    );
    expect(contextualTimelineChoiceTitle(featureChoice, evaluation, byId)).toBe(
      "Daily Power (Master of Story and Song)",
    );
    // The level's own labelled slot reads the usage alone.
    expect(
      contextualChoiceTitle(
        {
          ...featureChoice,
          id: "level-daily",
          providerOccurrenceId: "level",
          name: "Power Daily 1",
          candidates: [],
        },
        evaluation,
        byId,
      ),
    ).toBe("Daily Power");
  });

  it("asks for that usage, naming the feature that offers it", () => {
    expect(choiceWording(featureChoice, evaluation, byId)).toEqual({
      name: "Daily Power",
      heading: "Choose a daily power",
      feature: "Master of Story and Song",
    });
  });

  it("follows the pick when an evaluation lists only the pick", () => {
    const picked = {
      ...featureChoice,
      selectedOccurrenceId: "picked",
      candidates: [],
    };
    expect(contextualChoiceTitle(picked, evaluation, byId)).toBe(
      "Daily Power (Master of Story and Song)",
    );
  });

  it("stays Power when the offered powers' usages differ", () => {
    const mixed = {
      ...featureChoice,
      candidates: [candidate(dailies[0]!.id), candidate(atWill.id)],
    };
    expect(unlabeledPowerChoiceTitle(mixed, evaluation, byId)).toBeUndefined();
    expect(contextualChoiceTitle(mixed, evaluation, byId)).toBe(
      "Power (Master of Story and Song)",
    );
  });

  it("leaves labelled, spellbook and other slots to their own titles", () => {
    expect(
      unlabeledPowerChoiceTitle(
        { ...featureChoice, name: "Power Encounter 1" },
        evaluation,
        byId,
      ),
    ).toBeUndefined();
    expect(
      unlabeledPowerChoiceTitle(
        { ...featureChoice, spellbook: "Power Daily 1" },
        evaluation,
        byId,
      ),
    ).toBeUndefined();
    expect(
      unlabeledPowerChoiceTitle(
        { ...featureChoice, type: "Feat" },
        evaluation,
        byId,
      ),
    ).toBeUndefined();
  });

  it("heads a repeated group by the same shared usage, in the plural", () => {
    const second = { ...featureChoice, id: "second", index: 1 };
    expect(
      repeatedChoiceGroupTitle([featureChoice, second], evaluation, byId),
    ).toBe("Daily Powers (Master of Story and Song)");
  });
});
