import { describe, expect, it } from "vitest";

import type { CharacterBuild } from "@4ecb/character-domain";
import type { ContentEntity } from "@4ecb/content-domain";
import type {
  CandidateDecision,
  EvaluatedCharacter,
  EvaluatedChoice,
} from "@4ecb/rules-engine";

import { buildOverview } from "./build-overview";
import {
  contextualChoiceTitle,
  contextualTimelineChoiceTitle,
  groupChoicesByLegacyWorkflow,
  isSourcedChoice,
  levelChoiceSections,
  presentationUnitTitle,
  presentLevelChoices,
  repeatedChoiceGroupTitle,
  sourcedChoiceTitle,
} from "./builder-ui";

// Owner rule (2026-11-21): a choice a feature, feat, item, racial trait or
// paragon path makes names its source, so it never reads like the level's
// own slot of the same kind.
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
  provenance: { sourceKey: "choice-source-title", sourceOrdinal: 0 },
});

const power = (id: string, name: string, usage: string) =>
  entity(id, name, "Power", {
    "Power Usage": usage,
    "Power Type": "Attack",
    "Action Type": "Standard Action",
  });

const providers = {
  level: entity("LEVEL_7", "7", "Level"),
  class: entity("CLASS_WIZARD", "Wizard", "Class"),
  hybrid: entity("HYBRID_BARD", "Hybrid Bard", "Hybrid Class"),
  feat: entity("FEAT_PARAGON", "Synthetic Paragon Multiclass", "Feat"),
  bonusFeat: entity("TRAIT_BONUS_FEAT", "Bonus Feat", "Racial Trait"),
  ritual: entity("FEATURE_RITUAL", "Ritual Casting", "Class Feature"),
  channel: entity("FEATURE_CHANNEL", "Channel Divinity", "Class Feature"),
  breath: entity("POWER_BREATH", "Dragon Breath", "Power"),
  trait: entity("TRAIT_STANDARD", "Standard Racial Traits", "Racial Trait"),
  augment: entity("INTERNAL_AUGMENT", "Augment Powers", "Internal"),
  benefit: entity("INTERNAL_BENEFIT", "Background Benefit", "Internal"),
  hunter: entity(
    "FEATURE_ASPECTS",
    "Aspects of the Wild (Hunter)",
    "Class Feature",
  ),
  mage: entity(
    "FEATURE_MAGE_DAILY",
    "Level 7 Mage Daily Powers",
    "Class Feature",
  ),
  hexblade: entity(
    "FEATURE_HEXBLADE_DAILY",
    "Level 7 Hexblade Daily Power",
    "Class Feature",
  ),
  elementalist: entity(
    "FEATURE_ELEMENTALIST_UTILITY",
    "Level 7 Elementalist Utility Power",
    "Class Feature",
  ),
  priest: entity(
    "FEATURE_PRIEST",
    "Level 1 Ordained Priest Feature",
    "Class Feature",
  ),
  ghost: entity(
    "FEATURE_GHOST",
    "Level 1 Ghost of the Past Starting Feature",
    "Class Feature",
  ),
  spellbook: entity("FEATURE_SPELLBOOK", "Spellbook", "Class Feature"),
  swordMagic: entity("FEAT_SWORD_MAGIC", "Student of Sword Magic", "Feat"),
  novice: entity("FEAT_NOVICE", "Novice Power", "Feat"),
};
/** How each provider came to the character: a class feature the class
 *  grants, else (absent) a top-level occurrence. */
const occurrenceLinks: Partial<
  Record<keyof typeof providers, { kind: string; parentId: string }>
> = {
  spellbook: { kind: "grant", parentId: "class" },
  mage: { kind: "grant", parentId: "class" },
  swordMagic: { kind: "choice", parentId: "level" },
};
const encounters = [
  power("POWER_E1", "Synthetic Strike", "Encounter"),
  power("POWER_E2", "Synthetic Burst", "Encounter"),
];
const dailies = [power("POWER_D1", "Synthetic Blast", "Daily")];
const atWills = [
  power("POWER_A1", "Synthetic Jab", "At-Will"),
  power("POWER_A2", "Synthetic Feint", "At-Will"),
];
const breathOptions = [
  entity("TRAIT_BREATH_STR", "Dragon Breath Strength", "Racial Trait"),
  entity("TRAIT_BREATH_CON", "Dragon Breath Constitution", "Racial Trait"),
  entity("TRAIT_BREATH_FIRE", "Fire Breath", "Racial Trait"),
  entity("TRAIT_BREATH_COLD", "Cold Breath", "Racial Trait"),
];
const byId = new Map(
  [
    ...Object.values(providers),
    ...encounters,
    ...dailies,
    ...atWills,
    ...breathOptions,
  ].map((record) => [record.id.toLocaleLowerCase(), record] as const),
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

const slot = (
  id: string,
  provider: keyof typeof providers,
  type: string,
  extra: Partial<EvaluatedChoice> = {},
): EvaluatedChoice => ({
  id,
  level: 7,
  providerOccurrenceId: provider,
  ruleOrdinal: 0,
  index: 0,
  type,
  optional: false,
  candidates: [],
  ...extra,
});

const encounterCandidates = encounters.map(({ id }) => candidate(id));
const atWillCandidates = atWills.map(({ id }) => candidate(id));

const choices = {
  levelEncounter: slot("level-encounter", "level", "Power", {
    name: "Power Encounter 7",
    candidates: encounterCandidates,
  }),
  featEncounter: slot("feat-encounter", "feat", "Power", {
    candidates: encounterCandidates,
  }),
  levelFeat: slot("level-feat", "level", "Feat"),
  bonusFeat: slot("bonus-feat", "bonusFeat", "Feat"),
  ritualFeat: slot("ritual-feat", "ritual", "Feat", {
    name: "Ritual Casting Feat",
  }),
  classAtWills: [0, 1].map((index) =>
    slot(`class-at-will-${index}`, "class", "Power", {
      index,
      candidates: atWillCandidates,
    }),
  ),
  hybridAtWill: slot("hybrid-at-will", "hybrid", "Power", {
    candidates: atWillCandidates,
  }),
  channel: [0, 1].map((ruleOrdinal) =>
    slot(`channel-${ruleOrdinal}`, "channel", "Power", {
      ruleOrdinal,
      candidates: encounterCandidates,
    }),
  ),
  breath: [
    slot("breath-ability", "breath", "Racial Trait", {
      candidates: breathOptions.slice(0, 2).map(({ id }) => candidate(id)),
    }),
    slot("breath-damage", "breath", "Racial Trait", {
      ruleOrdinal: 1,
      candidates: breathOptions.slice(2).map(({ id }) => candidate(id)),
    }),
  ],
  raceBonus: slot("race-bonus", "trait", "Race Ability Bonus"),
  augment: slot("augment", "augment", "Power", {
    name: "Level 3 Augment At-Will",
  }),
  benefit: slot("benefit", "benefit", "Background Choice"),
  hunter: [0, 1].map((index) =>
    slot(`hunter-${index}`, "hunter", "Power", {
      index,
      candidates: atWillCandidates,
    }),
  ),
  // The Essentials mage's two identical selects: one pick of two.
  mage: [0, 1].map((ruleOrdinal) =>
    slot(`mage-${ruleOrdinal}`, "mage", "Power", {
      ruleOrdinal,
      ...(ruleOrdinal === 0 ? {} : { repeatsRuleOrdinal: 0 }),
      name: "Power Daily 7",
      candidates: [candidate("POWER_D1")],
    }),
  ),
  hexblade: slot("hexblade", "hexblade", "Power", { name: "Power Daily 7" }),
  elementalist: slot("elementalist", "elementalist", "Power", {
    name: "Power Utility 7",
  }),
  priest: slot("priest", "priest", "Power", { name: "Power Encounter 7" }),
  ghost: slot("ghost", "ghost", "Language"),
  classSpell: slot("class-spell", "spellbook", "Power", {
    spellbook: "Power Daily 7",
  }),
  featSpell: slot("feat-spell", "swordMagic", "Power", {
    spellbook: "Power Daily 7",
  }),
  novice: slot("novice", "novice", "Replacement"),
};

const allChoices = Object.values(choices).flat();
const evaluation = {
  level: 7,
  choices: allChoices,
  occurrences: [
    ...Object.entries(providers).map(([id, record]) => ({
      id,
      definitionId: record.id,
      acquiredLevel: 1,
      ...occurrenceLinks[id as keyof typeof providers],
    })),
    { id: "picked-strike", definitionId: encounters[0]!.id },
  ],
  replacedSelections: [],
} as unknown as EvaluatedCharacter;

const title = (choice: EvaluatedChoice) =>
  contextualChoiceTitle(choice, evaluation, byId);

describe("a choice's source in its title", () => {
  it("names the feat beside the level's own slot of the same usage", () => {
    expect(title(choices.levelEncounter)).toBe("Encounter Power");
    expect(title(choices.featEncounter)).toBe(
      "Encounter Power (Synthetic Paragon Multiclass)",
    );
    expect(
      contextualTimelineChoiceTitle(choices.featEncounter, evaluation, byId),
    ).toBe("Encounter Power (Synthetic Paragon Multiclass)");
  });

  it("leaves the class's and race's own slots unsourced", () => {
    expect(
      repeatedChoiceGroupTitle(choices.classAtWills, evaluation, byId),
    ).toBe("At-Will Powers");
    expect(title(choices.raceBonus)).toBe("Race Ability Bonus");
    // A hybrid class is one of two, so it is named.
    expect(title(choices.hybridAtWill)).toBe("At-Will Power (Hybrid Bard)");
  });

  it("heads by a source that names the title, never doubling it", () => {
    expect(title(choices.levelFeat)).toBe("Feat");
    expect(title(choices.bonusFeat)).toBe("Bonus Feat");
    // A label that already names its source stays as it is.
    expect(title(choices.ritualFeat)).toBe("Ritual Casting Feat");
  });

  it("numbers a feature's separate same-titled selects", () => {
    expect(choices.channel.map(title)).toEqual([
      "Encounter Power 1 (Channel Divinity)",
      "Encounter Power 2 (Channel Divinity)",
    ]);
  });

  it("tells a feature's separate options apart by what each asks for", () => {
    expect(choices.breath.map(title)).toEqual([
      "Ability Score (Dragon Breath)",
      "Damage Type (Dragon Breath)",
    ]);
    // Without its candidates (the Overview's evaluation), by number.
    const bare = {
      ...evaluation,
      choices: choices.breath.map((choice) => ({ ...choice, candidates: [] })),
    } as EvaluatedCharacter;
    expect(
      bare.choices.map((choice) => contextualChoiceTitle(choice, bare, byId)),
    ).toEqual(["Dragon Breath 1", "Dragon Breath 2"]);
  });

  it("lets a builder-mechanics element lend only a better name", () => {
    expect(title(choices.augment)).toBe("Level 3 Augment At-Will");
    expect(title(choices.benefit)).toBe("Background Benefit");
  });

  it("names a repeated group's source after its plural usage", () => {
    // A source whose name has parentheses of its own never nests them.
    expect(repeatedChoiceGroupTitle(choices.hunter, evaluation, byId)).toBe(
      "At-Will Powers (Aspects of the Wild: Hunter)",
    );
    const presentation = presentLevelChoices(allChoices);
    expect(
      presentationUnitTitle(choices.hunter, presentation, evaluation, byId),
    ).toBe("At-Will Powers (Aspects of the Wild: Hunter)");
  });

  it("drops a source's level prefix and trailing Feature type word", () => {
    expect(title(choices.priest)).toBe("Encounter Power (Ordained Priest)");
    expect(title(choices.ghost)).toBe("Language (Ghost of the Past)");
  });

  it("drops the words a level-progression source repeats from its slot", () => {
    // Its two identical selects are one pick, never numbered.
    expect(choices.mage.map(title)).toEqual([
      "Daily Power (Mage)",
      "Daily Power (Mage)",
    ]);
    expect(repeatedChoiceGroupTitle(choices.mage, evaluation, byId)).toBe(
      "Daily Powers (Mage)",
    );
    const presentation = presentLevelChoices(allChoices);
    expect(presentation.repeatedGroupByChoiceId.get("mage-1")).toEqual(
      choices.mage,
    );
    expect(
      presentationUnitTitle(choices.mage, presentation, evaluation, byId),
    ).toBe("Daily Powers (Mage)");
    // A source that is the slot's own name reads the same way.
    expect(title(choices.hexblade)).toBe("Daily Power (Hexblade)");
    expect(title(choices.elementalist)).toBe("Utility Power (Elementalist)");
    // The Overview's card type, the same source.
    expect(
      sourcedChoiceTitle(
        choices.elementalist,
        evaluation,
        byId,
        "Daily Utility power",
      ),
    ).toBe("Daily Utility power (Elementalist)");
  });

  it("leaves the class's own spellbook slot unsourced, not a feat's", () => {
    expect(title(choices.classSpell)).toBe("Daily Spell");
    expect(title(choices.featSpell)).toBe(
      "Daily Spell (Student of Sword Magic)",
    );
  });

  it("calls a bare replacement a power swap", () => {
    expect(title(choices.novice)).toBe("Power Swap (Novice Power)");
  });

  it("keeps the source on the Overview's card-type category", () => {
    const picked = {
      ...choices.featEncounter,
      selectedOccurrenceId: "picked-strike",
      candidates: [],
    };
    const overviewEvaluation = {
      ...evaluation,
      choices: [picked],
    } as EvaluatedCharacter;
    const build = {
      effectiveLevel: 7,
      baseAbilities: {},
      levels: [],
      grabbag: [],
      alternates: [],
    } as unknown as CharacterBuild;
    const level = buildOverview(overviewEvaluation, build, byId).find(
      (entry) => entry.level === 7,
    )!;
    expect(
      level.groups.flatMap((group) => group.rows.map((row) => row.title)),
    ).toEqual(["Encounter power (Synthetic Paragon Multiclass)"]);
  });
});

// Owner rule (2026-11-22): a Build-tab section lists the character's own
// slots first, in their usual order, then the ones a feature, feat, item,
// racial trait or paragon path grants, by the order their sources appear.
describe("own slots before sourced ones", () => {
  const ids = (section: string, list: readonly EvaluatedChoice[]) =>
    groupChoicesByLegacyWorkflow(list, { evaluation, byId })
      .find((group) => group.section === section)
      ?.choices.map(({ id }) => id);

  it("classifies exactly the choices whose titles name a source", () => {
    expect(isSourcedChoice(choices.levelEncounter, evaluation, byId)).toBe(
      false,
    );
    expect(isSourcedChoice(choices.classAtWills[0]!, evaluation, byId)).toBe(
      false,
    );
    expect(isSourcedChoice(choices.raceBonus, evaluation, byId)).toBe(false);
    expect(isSourcedChoice(choices.classSpell, evaluation, byId)).toBe(false);
    for (const choice of [
      choices.featEncounter,
      choices.hybridAtWill,
      choices.bonusFeat,
      choices.ritualFeat,
      choices.featSpell,
      ...choices.breath,
    ])
      expect(isSourcedChoice(choice, evaluation, byId)).toBe(true);
  });

  it("lists a section's own slots first, then sourced ones by source", () => {
    expect(
      ids("Powers", [
        choices.featEncounter,
        choices.channel[0]!,
        choices.levelEncounter,
        ...choices.classAtWills,
        choices.hybridAtWill,
        choices.channel[1]!,
      ]),
    ).toEqual([
      "class-at-will-0",
      "class-at-will-1",
      // A hybrid class's slot is the class's own, though its title names it.
      "hybrid-at-will",
      "level-encounter",
      "feat-encounter",
      "channel-0",
      "channel-1",
    ]);
    expect(
      ids("Feats", [choices.ritualFeat, choices.bonusFeat, choices.levelFeat]),
    ).toEqual(["level-feat", "bonus-feat", "ritual-feat"]);
    // The level tabs and the Overview read the same order.
    expect(
      levelChoiceSections([choices.featEncounter, choices.levelEncounter], [], {
        evaluation,
        byId,
      }).map(({ choices: list }) => list.map(({ id }) => id)),
    ).toEqual([["level-encounter", "feat-encounter"]]);
  });

  it("orders the Overview's level rows the same way", () => {
    const overviewEvaluation = {
      ...evaluation,
      choices: [choices.featEncounter, choices.levelEncounter],
    } as EvaluatedCharacter;
    const build = {
      effectiveLevel: 7,
      baseAbilities: {},
      levels: [],
      grabbag: [],
      alternates: [],
    } as unknown as CharacterBuild;
    const level = buildOverview(overviewEvaluation, build, byId).find(
      (entry) => entry.level === 7,
    )!;
    expect(
      level.groups.flatMap((group) => group.rows.map((row) => row.key)),
    ).toEqual(["level-encounter", "feat-encounter"]);
  });
});

// Owner decision (2026-11-22): a hybrid's classes group by class, each
// class's own slot followed by what its features grant.
describe("a hybrid's choices by class", () => {
  const hybridWarlock = entity(
    "HYBRID_WARLOCK",
    "Hybrid Warlock",
    "Hybrid Class",
  );
  const aegis = entity(
    "FEATURE_AEGIS",
    "Swordmage Aegis (Hybrid)",
    "Class Feature",
  );
  const pact = entity(
    "FEATURE_PACT",
    "Eldritch Pact (Hybrid)",
    "Class Feature",
  );
  const hybridById = new Map([
    ...byId,
    ...[hybridWarlock, aegis, pact].map(
      (record) => [record.id.toLocaleLowerCase(), record] as const,
    ),
  ]);
  const hybridEvaluation = {
    ...evaluation,
    occurrences: [
      ...evaluation.occurrences,
      { id: "hybrid-warlock", definitionId: hybridWarlock.id },
      {
        id: "aegis",
        definitionId: aegis.id,
        kind: "grant",
        parentId: "hybrid",
      },
      {
        id: "pact",
        definitionId: pact.id,
        kind: "grant",
        parentId: "hybrid-warlock",
      },
    ],
  } as unknown as EvaluatedCharacter;
  const feature = (id: string, provider: string) =>
    ({
      ...slot(id, "level", "Class Feature"),
      providerOccurrenceId: provider,
    }) as EvaluatedChoice;

  it("follows each class's own slot with what its features grant", () => {
    const list = [
      feature("ritual-feature", "ritual"),
      feature("pact-choice", "pact"),
      feature("warlock-defense", "hybrid-warlock"),
      feature("aegis-choice", "aegis"),
    ];
    expect(
      groupChoicesByLegacyWorkflow(list, {
        evaluation: hybridEvaluation,
        byId: hybridById,
      })[0]?.choices.map(({ id }) => id),
    ).toEqual([
      "aegis-choice",
      "warlock-defense",
      "pact-choice",
      // Not a hybrid class's: after both classes.
      "ritual-feature",
    ]);
  });
});
