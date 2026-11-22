import { describe, expect, it } from "vitest";

import {
  applyCharacterCommand,
  type BuildInventoryEntry,
  type BuildOccurrence,
  type CharacterBuild,
} from "@4ecb/character-domain";
import type { ContentEntity } from "@4ecb/content-domain";
import type { EvaluatedCharacter, EvaluatedChoice } from "@4ecb/rules-engine";
import type { DeityAlignmentConstraint } from "./builder-ui";
import {
  builderIssueGroups,
  contentNotInstalledIssue,
  contentUpdateIssue,
  deityAlignmentIssue,
  evaluationFailedIssue,
  missingHoldingContentIssues,
  savedOccurrenceNames,
  unwieldableWeaponIssues,
  withCharacterIssues,
} from "./builder-diagnostics";

function evaluation(
  overrides: Partial<EvaluatedCharacter> = {},
): EvaluatedCharacter {
  return {
    level: 1,
    converged: true,
    iterations: 1,
    complete: true,
    legal: true,
    occurrences: [],
    activeDefinitionIds: [],
    activeDefinitions: [],
    choices: [],
    stats: {},
    textStrings: {},
    overlays: [],
    powers: [],
    suggestions: [],
    diagnostics: [],
    ...overrides,
  };
}

const common = {
  byId: new Map(),
  effectiveLevel: 1,
  planningHorizon: 1,
  abilityScoresIncomplete: false,
  abilityScoresHouseRuled: false,
};

describe("builder issue groups", () => {
  it("lists required choices only as unresolved and deduplicates choice.required", () => {
    const result = builderIssueGroups({
      ...common,
      evaluation: evaluation({
        choices: [
          {
            id: "choice-1",
            level: 1,
            providerOccurrenceId: "provider",
            ruleOrdinal: 2,
            index: 0,
            type: "Feat",
            optional: false,
            candidates: [],
          },
        ],
        diagnostics: [
          {
            severity: "error",
            code: "choice.required",
            message: "Required Feat choice is unresolved.",
            occurrenceId: "provider",
            ruleOrdinal: 2,
          },
        ],
      }),
    });

    expect(result.unresolved).toHaveLength(1);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it("titles an item's own unresolved choice after the holding and links to it", () => {
    const armor: ContentEntity = {
      id: "ID_FMP_MAGIC_ITEM_1474",
      name: "Armor of Resistance +2",
      type: "Magic Item",
      source: "Public test fixture",
      sources: ["Public test fixture"],
      attributes: [],
      categories: [],
      specifics: [],
      rules: [
        {
          name: "select",
          attributes: [
            { name: "type", value: "Class Feature" },
            { name: "number", value: "1" },
            { name: "Category", value: "Armor of Resistance +2" },
          ],
          text: "Choose Resistance Type ",
          children: [],
          ordinal: 0,
        },
      ],
      description: "",
      extensions: [],
      provenance: { sourceKey: "diagnostics-test", sourceOrdinal: 0 },
    };
    const entry: BuildInventoryEntry = {
      id: "legacy:loot:11",
      acquiredLevel: 1,
      quantity: 1,
      equippedQuantity: 1,
      elements: [
        {
          definitionId: armor.id,
          name: armor.name,
          type: armor.type,
        },
      ],
      overrides: {},
      legality: "rules-legal",
    };
    const result = builderIssueGroups({
      ...common,
      byId: new Map([[armor.id.toLocaleLowerCase(), armor]]),
      build: {
        formatVersion: 3,
        known: [],
        effectiveLevel: 1,
        levels: [],
        grabbag: [],
        inventory: [entry],
        alternates: [],
        baseAbilities: {},
        textStrings: {},
      },
      evaluation: evaluation({
        occurrences: [
          {
            id: "legacy:loot:11:definition:0",
            definitionId: armor.id,
            acquiredLevel: 1,
            kind: "inventory",
          },
        ],
        choices: [
          {
            id: "armor-choice",
            level: 1,
            providerOccurrenceId: "legacy:loot:11:definition:0",
            ruleOrdinal: 0,
            index: 0,
            type: "Class Feature",
            optional: false,
            candidates: [],
          },
        ],
      }),
    });
    expect(result.unresolved).toEqual([
      expect.objectContaining({
        title: "Armor of Resistance +2: Resistance Type",
        detail:
          "Choose Resistance Type for Armor of Resistance +2 from its detail pane on the Inventory tab.",
        target: { kind: "inventory", entryId: "legacy:loot:11" },
      }),
    ]);
    // An unlabeled item select never shows its internal "Class Feature" type.
    const unlabeled: ContentEntity = {
      ...armor,
      rules: armor.rules.map((rule) => ({ ...rule, text: "" })),
    };
    const plain = builderIssueGroups({
      ...common,
      byId: new Map([[armor.id.toLocaleLowerCase(), unlabeled]]),
      build: {
        formatVersion: 3,
        known: [],
        effectiveLevel: 1,
        levels: [],
        grabbag: [],
        inventory: [entry],
        alternates: [],
        baseAbilities: {},
        textStrings: {},
      },
      evaluation: evaluation({
        occurrences: [
          {
            id: "legacy:loot:11:definition:0",
            definitionId: armor.id,
            acquiredLevel: 1,
            kind: "inventory",
          },
        ],
        choices: [
          {
            id: "armor-choice",
            level: 1,
            providerOccurrenceId: "legacy:loot:11:definition:0",
            ruleOrdinal: 0,
            index: 0,
            type: "Class Feature",
            optional: false,
            candidates: [],
          },
        ],
      }),
    });
    expect(plain.unresolved).toEqual([
      expect.objectContaining({
        title: "Armor of Resistance +2: Option",
        detail:
          "Choose an option for Armor of Resistance +2 from its detail pane on the Inventory tab.",
      }),
    ]);
    // Every other issue about the item's pick (house-ruled, ineligible)
    // reviews to the same holding, never to a Build tab it isn't on.
    const ruled = builderIssueGroups({
      ...common,
      byId: new Map([[armor.id.toLocaleLowerCase(), armor]]),
      build: {
        formatVersion: 3,
        known: [],
        effectiveLevel: 1,
        levels: [],
        grabbag: [],
        inventory: [entry],
        alternates: [],
        baseAbilities: {},
        textStrings: {},
      },
      evaluation: evaluation({
        occurrences: [
          {
            id: "legacy:loot:11:definition:0",
            definitionId: armor.id,
            acquiredLevel: 1,
            kind: "inventory",
          },
          {
            id: "armor-pick",
            definitionId: "ID_FIRE",
            acquiredLevel: 1,
            parentId: "legacy:loot:11:definition:0",
            kind: "choice",
            legality: "houserule",
          },
          {
            id: "legacy:loot:11:definition:1",
            definitionId: "ID_HOMEBREW",
            acquiredLevel: 1,
            kind: "inventory",
            legality: "houserule",
          },
        ],
        choices: [
          {
            id: "armor-choice",
            level: 1,
            providerOccurrenceId: "legacy:loot:11:definition:0",
            ruleOrdinal: 0,
            index: 0,
            type: "Class Feature",
            optional: false,
            selectedOccurrenceId: "armor-pick",
            candidates: [],
          },
        ],
      }),
    });
    expect(ruled.houseRules.map(({ target }) => target)).toEqual([
      { kind: "inventory", entryId: "legacy:loot:11" },
      { kind: "inventory", entryId: "legacy:loot:11" },
    ]);
  });

  it("names a nested open choice after the feature that offers it", () => {
    const record = (
      id: string,
      name: string,
      type: string,
      categories: string[] = [],
    ): ContentEntity => ({
      id,
      name,
      type,
      source: "Public test fixture",
      sources: ["Public test fixture"],
      attributes: [],
      categories,
      specifics: [],
      rules: [],
      description: "",
      extensions: [],
      provenance: { sourceKey: "diagnostics-test", sourceOrdinal: 0 },
    });
    const style = record(
      "ID_FMP_CLASS_FEATURE_321",
      "Fighting Style",
      "Class Feature",
    );
    const styles = ["Two-Blade Style", "Defender Style"].map((name, index) =>
      record(`ID_FMP_CLASS_FEATURE_${900 + index}`, name, "Class Feature", [
        style.id,
      ]),
    );
    const breath = record("ID_FMP_POWER_1", "Dragon Breath", "Power");
    const abilities = ["Strength", "Constitution"].map((ability, index) =>
      record(
        `ID_FMP_RACIAL_TRAIT_${800 + index}`,
        `Dragon Breath ${ability}`,
        "Racial Trait",
      ),
    );
    const linguist = record("ID_FMP_FEAT_1", "Linguist", "Feat");
    const level = record("ID_INTERNAL_LEVEL_4", "4", "Level");
    const byId = new Map(
      [style, ...styles, breath, ...abilities, linguist, level].map(
        (entity) => [entity.id.toLocaleLowerCase(), entity] as const,
      ),
    );
    const candidates = (options: readonly ContentEntity[]) =>
      options.map(
        ({ id }) =>
          ({
            definitionId: id,
            eligible: true,
            reasons: [],
          }) as unknown as EvaluatedChoice["candidates"][number],
      );
    const open = (
      id: string,
      providerOccurrenceId: string,
      type: string,
      options: readonly ContentEntity[] = [],
    ): EvaluatedChoice => ({
      id,
      level: 1,
      providerOccurrenceId,
      ruleOrdinal: 0,
      index: 0,
      type,
      optional: false,
      candidates: candidates(options),
    });
    const result = builderIssueGroups({
      ...common,
      byId,
      evaluation: evaluation({
        occurrences: [
          [style, "style-occurrence"],
          [breath, "breath-occurrence"],
          [linguist, "linguist-occurrence"],
          [level, "level-occurrence"],
        ].map(([entity, id]) => ({
          id: id as string,
          definitionId: (entity as ContentEntity).id,
          acquiredLevel: 1,
          kind: "grant",
        })) as unknown as EvaluatedCharacter["occurrences"],
        choices: [
          open("style", "style-occurrence", "Class Feature", styles),
          open("breath", "breath-occurrence", "Racial Trait", abilities),
          open("language", "linguist-occurrence", "Language"),
          open("feat", "level-occurrence", "Feat"),
        ],
      }),
    });
    expect(
      result.unresolved.map(({ title, detail }) => [title, detail]),
    ).toEqual([
      // Never the internal "Class Feature" or "Racial Trait" type.
      ["Level 1 Fighting Style", "Choose an option for Fighting Style."],
      ["Level 1 Dragon Breath", "Choose an ability score for Dragon Breath."],
      // A feat's slot names the feat.
      ["Level 1 Language (Linguist)", "Choose a language for Linguist."],
      ["Level 1 Feat", "Choose a feat."],
    ]);
  });

  it("lists an equipped item's unmet requirement as a house rule on its holding", () => {
    const focus: BuildInventoryEntry = {
      id: "legacy:loot:4",
      acquiredLevel: 1,
      quantity: 1,
      equippedQuantity: 1,
      elements: [
        {
          definitionId: "KI_FOCUS",
          name: "Synthetic Ki Focus +1",
          type: "Magic Item",
        },
      ],
      overrides: {},
      legality: "rules-legal",
    };
    const diagnostic = {
      severity: "warning" as const,
      code: "item.requirement-unmet",
      message: "Synthetic Ki Focus +1: Must be able to use Ki Focuses.",
      occurrenceId: "legacy:loot:4:definition:0",
    };
    const build = {
      formatVersion: 3 as const,
      known: [],
      effectiveLevel: 1,
      levels: [],
      grabbag: [],
      inventory: [focus],
      alternates: [],
      baseAbilities: {},
      textStrings: {},
    };
    const result = builderIssueGroups({
      ...common,
      build,
      evaluation: evaluation({
        legal: false,
        occurrences: [
          {
            id: "legacy:loot:4:definition:0",
            definitionId: "KI_FOCUS",
            acquiredLevel: 1,
            kind: "inventory",
          },
        ],
        diagnostics: [diagnostic],
      }),
    });

    expect(result.warnings).toHaveLength(0);
    expect(result.houseRules).toHaveLength(1);
    expect(result.houseRules[0]?.detail).toBe(
      "Synthetic Ki Focus +1: Must be able to use Ki Focuses.",
    );
    expect(result.houseRules[0]?.target).toEqual({
      kind: "inventory",
      entryId: "legacy:loot:4",
    });
    // A definition saved as its own occurrence has no holding occurrence
    // row; the diagnostic's holding ID still finds the Inventory row.
    const saved = builderIssueGroups({
      ...common,
      build,
      evaluation: evaluation({ legal: false, diagnostics: [diagnostic] }),
    });
    expect(saved.houseRules[0]?.target).toEqual({
      kind: "inventory",
      entryId: "legacy:loot:4",
    });
  });

  it("lists a pick the campaign doesn't use as a house rule on its choice", () => {
    const deityChoice = (reasons: string[]): EvaluatedChoice => ({
      id: "deity-choice",
      level: 1,
      providerOccurrenceId: "root",
      ruleOrdinal: 0,
      index: 0,
      type: "Deity",
      optional: true,
      selectedOccurrenceId: "selected-deity",
      candidates: [
        {
          definitionId: "ID_DEITY_STOCK",
          eligible: false,
          sourceEntitled: false,
          rulesLegal: !reasons.includes("prerequisite"),
          activeDefinition: true,
          activeOccurrenceIds: ["selected-deity"],
          providerOccurrenceIds: ["root"],
          reasons,
        },
      ],
    });
    const restricted = (reasons: string[]) =>
      builderIssueGroups({
        ...common,
        byId: new Map([
          [
            "id_deity_stock",
            { id: "ID_DEITY_STOCK", name: "Stock Deity", type: "Deity" },
          ],
        ]) as unknown as ReadonlyMap<string, ContentEntity>,
        evaluation: evaluation({
          legal: false,
          occurrences: [
            {
              id: "selected-deity",
              definitionId: "ID_DEITY_STOCK",
              acquiredLevel: 1,
              parentId: "root",
              kind: "choice",
            },
          ],
          choices: [deityChoice(reasons)],
          diagnostics: [
            {
              severity: "warning",
              code: "occurrence.campaign-restricted",
              message: "Stock Deity is not used in this campaign.",
              occurrenceId: "selected-deity",
            },
          ],
        }),
      });

    const result = restricted(["campaign-restricted"]);
    expect(result.warnings).toEqual([]);
    expect(result.errors).toEqual([]);
    expect(result.houseRules).toEqual([
      expect.objectContaining({
        key: "house-rule:selected-deity",
        kind: "house-rule",
        detail: "Stock Deity is not used in this campaign.",
        target: { kind: "choice", choiceId: "deity-choice" },
      }),
    ]);
    expect(result.houseRules[0]?.title).toMatch(/^Stock Deity — level 1 /);

    // A rule the pick also breaks stays an error, without the campaign reason.
    const alsoIllegal = restricted(["prerequisite", "campaign-restricted"]);
    expect(alsoIllegal.houseRules).toHaveLength(1);
    expect(alsoIllegal.errors.map(({ detail }) => detail)).toEqual([
      "This selection is not eligible: Does not meet prerequisites.",
    ]);
  });

  it("lists a pick outside the allowed sources once, as an error on its choice", () => {
    const featChoice = (reasons: string[]): EvaluatedChoice => ({
      id: "feat-choice",
      level: 1,
      providerOccurrenceId: "root",
      ruleOrdinal: 0,
      index: 0,
      type: "Feat",
      optional: false,
      selectedOccurrenceId: "selected-feat",
      candidates: [
        {
          definitionId: "ID_BLOCKED_FEAT",
          eligible: false,
          sourceEntitled: false,
          rulesLegal: !reasons.includes("already-class-skill"),
          activeDefinition: true,
          activeOccurrenceIds: ["selected-feat"],
          providerOccurrenceIds: ["root"],
          reasons,
        },
      ],
    });
    const unentitled = (reasons: string[]) =>
      builderIssueGroups({
        ...common,
        byId: new Map([
          [
            "id_blocked_feat",
            { id: "ID_BLOCKED_FEAT", name: "Blocked Feat", type: "Feat" },
          ],
        ]) as unknown as ReadonlyMap<string, ContentEntity>,
        evaluation: evaluation({
          legal: false,
          occurrences: [
            {
              id: "selected-feat",
              definitionId: "ID_BLOCKED_FEAT",
              acquiredLevel: 1,
              parentId: "root",
              kind: "choice",
            },
          ],
          choices: [featChoice(reasons)],
          diagnostics: [
            {
              severity: "error",
              code: "occurrence.source-unentitled",
              message:
                "Blocked Feat is not included in the configured source entitlements.",
              occurrenceId: "selected-feat",
            },
          ],
        }),
      });

    const result = unentitled(["source-unentitled"]);
    expect(result.warnings).toEqual([]);
    expect(result.houseRules).toEqual([]);
    expect(result.errors).toEqual([
      expect.objectContaining({
        kind: "error",
        detail:
          "Blocked Feat is not included in the configured source entitlements.",
        target: { kind: "choice", choiceId: "feat-choice" },
      }),
    ]);

    // A redundant class-skill pick adds nothing beside the source issue.
    const redundant = unentitled(["source-unentitled", "already-class-skill"]);
    expect(redundant.errors).toHaveLength(1);
    expect(redundant.houseRules).toEqual([]);
    expect(redundant.warnings).toEqual([]);
  });

  it("lists a granted occurrence the campaign doesn't use by name", () => {
    const result = builderIssueGroups({
      ...common,
      byId: new Map([
        [
          "id_granted",
          { id: "ID_GRANTED", name: "Granted Feature", type: "Class Feature" },
        ],
      ]) as unknown as ReadonlyMap<string, ContentEntity>,
      evaluation: evaluation({
        legal: false,
        occurrences: [
          {
            id: "granted",
            definitionId: "ID_GRANTED",
            acquiredLevel: 1,
            kind: "grant",
          },
        ],
        diagnostics: [
          {
            severity: "warning",
            code: "occurrence.campaign-restricted",
            message: "Granted Feature is not used in this campaign.",
            occurrenceId: "granted",
          },
        ],
      }),
    });
    expect(result.warnings).toEqual([]);
    expect(result.houseRules).toEqual([
      expect.objectContaining({
        key: "house-rule:granted",
        title: "Granted Feature",
      }),
    ]);
    expect(result.houseRules[0]?.target).toBeUndefined();
  });

  it("lists a held item the campaign doesn't use as a house rule on its holding", () => {
    const sword: BuildInventoryEntry = {
      id: "legacy:loot:7",
      acquiredLevel: 1,
      quantity: 1,
      equippedQuantity: 0,
      elements: [
        {
          definitionId: "ID_ITEM_STOCK",
          name: "Synthetic Stock Blade",
          type: "Weapon",
        },
      ],
      overrides: {},
      legality: "rules-legal",
    };
    const result = builderIssueGroups({
      ...common,
      build: {
        formatVersion: 3,
        known: [],
        effectiveLevel: 1,
        levels: [],
        grabbag: [],
        inventory: [sword],
        alternates: [],
        baseAbilities: {},
        textStrings: {},
      },
      evaluation: evaluation({
        legal: false,
        diagnostics: [
          {
            severity: "warning",
            code: "item.campaign-restricted",
            message: "Synthetic Stock Blade is not used in this campaign.",
            occurrenceId: "legacy:loot:7:definition:0",
          },
        ],
      }),
    });
    expect(result.warnings).toEqual([]);
    expect(result.houseRules).toEqual([
      expect.objectContaining({
        kind: "house-rule",
        title: "Synthetic Stock Blade",
        detail: "Synthetic Stock Blade is not used in this campaign.",
        target: { kind: "inventory", entryId: "legacy:loot:7" },
      }),
    ]);
  });

  it("separates house rules from evaluation warnings and errors", () => {
    const result = builderIssueGroups({
      ...common,
      evaluation: evaluation({
        occurrences: [
          {
            id: "selected",
            definitionId: "feat",
            acquiredLevel: 1,
            kind: "choice",
            legality: "houserule",
          },
        ],
        choices: [
          {
            id: "choice-1",
            level: 1,
            providerOccurrenceId: "provider",
            ruleOrdinal: 2,
            index: 0,
            type: "Feat",
            optional: false,
            selectedOccurrenceId: "selected",
            candidates: [],
          },
        ],
        diagnostics: [
          {
            severity: "warning",
            code: "occurrence.houserule",
            message: "Feat is marked as a house rule.",
            occurrenceId: "selected",
          },
          {
            severity: "error",
            code: "choice.ineligible",
            message: "The selected Feat is not eligible.",
            occurrenceId: "selected",
          },
          {
            severity: "warning",
            code: "rule.unknown",
            message: "Unknown rule was preserved but not evaluated.",
          },
          {
            severity: "error",
            code: "engine.non-convergent",
            message: "Rule topology did not converge.",
          },
        ],
      }),
    });

    expect(result.houseRules).toHaveLength(1);
    expect(result.warnings.map((issue) => issue.detail)).toEqual([
      "Unknown rule was preserved but not evaluated.",
    ]);
    expect(result.errors.map((issue) => issue.detail)).toEqual([
      "Rule topology did not converge.",
    ]);
  });

  it("puts ability-score states in their exact categories", () => {
    const incomplete = builderIssueGroups({
      ...common,
      evaluation: evaluation(),
      abilityScoresIncomplete: true,
    });
    expect(incomplete.unresolved.map((issue) => issue.key)).toEqual([
      "abilities:incomplete",
    ]);
    expect(incomplete.houseRules).toHaveLength(0);

    const houseRuled = builderIssueGroups({
      ...common,
      evaluation: evaluation(),
      abilityScoresHouseRuled: true,
    });
    expect(houseRuled.houseRules.map((issue) => issue.key)).toEqual([
      "abilities:house-rule",
    ]);
    expect(houseRuled.warnings).toHaveLength(0);
  });

  it("deduplicates identical diagnostics before counting and display", () => {
    const duplicate = {
      severity: "warning" as const,
      code: "rule.unknown",
      message: "Unknown rule was preserved but not evaluated.",
      occurrenceId: "owner",
      ruleOrdinal: 4,
    };
    const result = builderIssueGroups({
      ...common,
      evaluation: evaluation({ diagnostics: [duplicate, duplicate] }),
    });

    expect(result.warnings).toHaveLength(1);
  });

  it("reports an ineligible selected choice even when the evaluator emitted no diagnostic", () => {
    const result = builderIssueGroups({
      ...common,
      evaluation: evaluation({
        occurrences: [
          {
            id: "selected",
            definitionId: "feat",
            acquiredLevel: 1,
            kind: "choice",
            legality: "rules-legal",
          },
        ],
        choices: [
          {
            id: "choice-1",
            level: 1,
            providerOccurrenceId: "provider",
            ruleOrdinal: 2,
            index: 0,
            type: "Feat",
            optional: false,
            selectedOccurrenceId: "selected",
            candidates: [
              {
                definitionId: "feat",
                eligible: false,
                sourceEntitled: true,
                rulesLegal: false,
                activeDefinition: true,
                activeOccurrenceIds: ["selected"],
                providerOccurrenceIds: ["provider"],
                reasons: ["prerequisite"],
              },
            ],
          },
        ],
      }),
    });

    expect(result.errors).toEqual([
      expect.objectContaining({
        key: "selected-ineligible:choice-1:selected",
        detail: "This selection is not eligible: Does not meet prerequisites.",
        target: { kind: "choice", choiceId: "choice-1" },
      }),
    ]);
    expect(result.warnings).toHaveLength(0);
    expect(result.houseRules).toHaveLength(0);
  });

  it("loads a saved redundant class-skill benefit silently", () => {
    const result = builderIssueGroups({
      ...common,
      evaluation: evaluation({
        occurrences: [
          {
            id: "selected",
            definitionId: "religion-class-skill",
            acquiredLevel: 1,
            kind: "choice",
            legality: "rules-legal",
          },
        ],
        choices: [
          {
            id: "choice-1",
            level: 1,
            providerOccurrenceId: "provider",
            ruleOrdinal: 0,
            index: 0,
            type: "Background Choice",
            optional: false,
            selectedOccurrenceId: "selected",
            candidates: [
              {
                definitionId: "religion-class-skill",
                eligible: false,
                sourceEntitled: true,
                rulesLegal: false,
                activeDefinition: true,
                activeOccurrenceIds: ["selected"],
                providerOccurrenceIds: ["provider"],
                reasons: ["already-class-skill"],
              },
            ],
          },
        ],
      }),
    });

    // Legacy saves it as rules-legal (D127): no issue of any kind.
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
    expect(result.houseRules).toEqual([]);
  });

  it("uses the selected replacement target's candidates when checking eligibility", () => {
    const result = builderIssueGroups({
      ...common,
      evaluation: evaluation({
        occurrences: [
          {
            id: "replacement",
            definitionId: "new-feat",
            acquiredLevel: 1,
            kind: "choice",
            legality: "rules-legal",
            replacesId: "old-feat",
          },
        ],
        choices: [
          {
            id: "replacement-choice",
            level: 1,
            providerOccurrenceId: "provider",
            ruleOrdinal: 3,
            index: 0,
            type: "Replacement",
            optional: true,
            selectedOccurrenceId: "replacement",
            candidates: [
              {
                definitionId: "old-feat",
                eligible: true,
                sourceEntitled: true,
                rulesLegal: true,
                activeDefinition: false,
                activeOccurrenceIds: [],
                providerOccurrenceIds: [],
                reasons: [],
              },
            ],
            replacementOptions: [
              {
                replacesOccurrenceId: "old-feat",
                definitionId: "old-feat",
                candidates: [
                  {
                    definitionId: "new-feat",
                    eligible: false,
                    sourceEntitled: true,
                    rulesLegal: false,
                    activeDefinition: true,
                    activeOccurrenceIds: ["replacement"],
                    providerOccurrenceIds: ["provider"],
                    reasons: ["duplicate"],
                  },
                ],
              },
            ],
          },
        ],
      }),
    });

    expect(result.errors).toEqual([
      expect.objectContaining({
        key: "selected-ineligible:replacement-choice:replacement",
        detail:
          "This selection is not eligible: Already selected in another slot.",
        target: { kind: "choice", choiceId: "replacement-choice" },
      }),
    ]);
  });

  it("keeps an explicitly house-ruled ineligible selection out of errors", () => {
    const result = builderIssueGroups({
      ...common,
      evaluation: evaluation({
        occurrences: [
          {
            id: "selected",
            definitionId: "feat",
            acquiredLevel: 1,
            kind: "choice",
            legality: "houserule",
          },
        ],
        choices: [
          {
            id: "choice-1",
            level: 1,
            providerOccurrenceId: "provider",
            ruleOrdinal: 2,
            index: 0,
            type: "Feat",
            optional: false,
            selectedOccurrenceId: "selected",
            candidates: [
              {
                definitionId: "feat",
                eligible: false,
                sourceEntitled: true,
                rulesLegal: false,
                activeDefinition: true,
                activeOccurrenceIds: ["selected"],
                providerOccurrenceIds: ["provider"],
                reasons: ["prerequisite"],
              },
            ],
          },
        ],
      }),
    });

    expect(result.errors).toHaveLength(0);
    expect(result.houseRules).toHaveLength(1);
  });

  it("treats a solely unverified prerequisite as a warning without duplicating its diagnostic", () => {
    const selectedChoice = {
      id: "choice-1",
      level: 1,
      providerOccurrenceId: "provider",
      ruleOrdinal: 2,
      index: 0,
      type: "Feat",
      optional: false,
      selectedOccurrenceId: "selected",
      candidates: [
        {
          definitionId: "feat",
          eligible: false,
          sourceEntitled: true,
          rulesLegal: false,
          activeDefinition: true,
          activeOccurrenceIds: ["selected"],
          providerOccurrenceIds: ["provider"],
          reasons: ["prerequisite-unverified"],
        },
      ],
    } as const;
    const selectedOccurrence = {
      id: "selected",
      definitionId: "feat",
      acquiredLevel: 1,
      kind: "choice" as const,
      legality: "rules-legal" as const,
    };
    const synthesized = builderIssueGroups({
      ...common,
      evaluation: evaluation({
        occurrences: [selectedOccurrence],
        choices: [selectedChoice],
      }),
    });

    expect(synthesized.warnings).toEqual([
      expect.objectContaining({
        key: "selected-ineligible:choice-1:selected",
        effect:
          "The selection remains active, but its rules legality cannot be confirmed automatically.",
      }),
    ]);
    expect(synthesized.errors).toHaveLength(0);

    const diagnosed = builderIssueGroups({
      ...common,
      evaluation: evaluation({
        occurrences: [selectedOccurrence],
        choices: [selectedChoice],
        diagnostics: [
          {
            severity: "warning",
            code: "prerequisite.unverified",
            message: "The selected Feat prerequisite could not be verified.",
            occurrenceId: "selected",
            ruleOrdinal: 2,
          },
        ],
      }),
    });

    expect(diagnosed.warnings).toHaveLength(1);
    expect(diagnosed.warnings[0]?.detail).toBe(
      "The selected Feat prerequisite could not be verified.",
    );
    expect(diagnosed.errors).toHaveLength(0);
  });

  it("preserves house rules with missing or out-of-horizon levels and orphaned diagnostics", () => {
    const result = builderIssueGroups({
      ...common,
      planningHorizon: 1,
      evaluation: evaluation({
        occurrences: [
          {
            id: "future-house-rule",
            definitionId: "future-feat",
            acquiredLevel: 20,
            kind: "choice",
            legality: "houserule",
          },
          {
            id: "level-less-house-rule",
            definitionId: "legacy-feat",
            kind: "choice",
            legality: "houserule",
          } as unknown as EvaluatedCharacter["occurrences"][number],
        ],
        diagnostics: [
          {
            severity: "warning",
            code: "occurrence.houserule",
            message: "Future feat is marked as a house rule.",
            occurrenceId: "future-house-rule",
          },
          {
            severity: "warning",
            code: "occurrence.houserule",
            message: "An imported selection is marked as a house rule.",
            occurrenceId: "missing-house-rule",
          },
        ],
      }),
    });

    expect(result.houseRules).toHaveLength(3);
    expect(result.houseRules.map((issue) => issue.key)).toEqual([
      "house-rule:future-house-rule",
      "house-rule:level-less-house-rule",
      "house-rule-diagnostic:missing-house-rule:An imported selection is marked as a house rule.",
    ]);
    expect(result.warnings).toHaveLength(0);
    expect(result.errors).toHaveLength(0);
  });
});

describe("character issues outside rules evaluation", () => {
  it("raises available content updates as a reviewable warning", () => {
    const issue = contentUpdateIssue("Ingi");
    // News, not a problem: it has its own badge, never counted as a warning.
    expect(issue).toMatchObject({
      kind: "update",
      title: "Game content has been updated",
      target: { kind: "content-update" },
    });
    expect(issue.detail).toContain("Ingi still uses the older version");
    expect(contentUpdateIssue("").detail).toContain("This character");

    const groups = withCharacterIssues(
      {
        unresolved: [],
        warnings: [],
        errors: [],
        houseRules: [],
        updates: [],
      },
      [issue],
    );
    expect(groups.updates).toEqual([issue]);
    expect(groups.warnings).toEqual([]);
    expect(groups.unresolved).toEqual([]);
  });
});

describe("deity alignment", () => {
  const alignmentChoice = {
    id: "alignment-choice",
    type: "Alignment",
    selectedOccurrenceId: "alignment",
  } as unknown as EvaluatedChoice;
  const constraint = {
    classNames: ["Paladin"],
    deityName: "Pelor",
    alignmentName: "Good",
    alignmentChoice,
  } as unknown as DeityAlignmentConstraint;
  // No candidate list: tabs other than Details evaluate without one.
  const byId = new Map(
    [
      { id: "GOOD", name: "Good" },
      { id: "UNALIGNED", name: "Unaligned" },
    ].map((entity) => [entity.id.toLocaleLowerCase(), entity]),
  ) as unknown as ReadonlyMap<string, ContentEntity>;
  const chosen = (definitionId: string) =>
    evaluation({
      occurrences: [
        { id: "alignment", definitionId },
      ] as unknown as EvaluatedCharacter["occurrences"],
    });

  it("marks an alignment that differs from the deity's as a house rule", () => {
    expect(
      deityAlignmentIssue(constraint, chosen("UNALIGNED"), byId),
    ).toMatchObject({
      key: "house-rule:deity-alignment",
      kind: "house-rule",
      detail:
        "As a Paladin, your alignment should match your deity's. Pelor is Good.",
      target: { kind: "choice", choiceId: "alignment-choice" },
    });
  });

  it("raises nothing for a matching or unchosen alignment", () => {
    expect(
      deityAlignmentIssue(constraint, chosen("GOOD"), byId),
    ).toBeUndefined();
    expect(deityAlignmentIssue(constraint, evaluation(), byId)).toBeUndefined();
  });
  it("raises missing content and failed evaluation as errors, not banners", () => {
    const message = {
      summary: "Ingi was made with game content this browser doesn't have.",
      lines: ["Base (version 0123abcd): missing"],
      install: "base.4ecp in Settings → Game content",
      settingsSection: "game-content" as const,
    };
    expect(contentNotInstalledIssue(message, "Core")).toMatchObject({
      kind: "error",
      title: "Game content isn't installed",
      // The Build tab's notice words, so the two never disagree.
      detail:
        "Ingi was made with game content this browser doesn't have. Base (version 0123abcd): missing.",
      effect:
        "Review moves it onto Core, or import base.4ecp in Settings → Game content to keep it as it is.",
      target: { kind: "content-update" },
    });
    expect(contentNotInstalledIssue(message, undefined)).toMatchObject({
      effect: "Import base.4ecp in Settings → Game content.",
      target: { kind: "settings", section: "game-content" },
    });
    const failed = evaluationFailedIssue("Worker crashed");
    expect(failed).toMatchObject({ kind: "error", detail: "Worker crashed" });
    const groups = withCharacterIssues(
      {
        unresolved: [],
        warnings: [],
        errors: [],
        houseRules: [],
        updates: [],
      },
      [failed],
    );
    expect(groups.errors).toEqual([failed]);
  });
});

describe("missing-content issues", () => {
  const occurrence = (
    id: string,
    definitionId: string,
    name: string,
    children: BuildOccurrence[] = [],
  ): BuildOccurrence => ({
    id,
    identity: { definitionId, name, type: "Skill" },
    acquiredLevel: 1,
    legality: "rules-legal",
    children,
    unresolved: false,
  });
  const holding = (
    id: string,
    equippedQuantity: number,
    elements: BuildInventoryEntry["elements"],
  ): BuildInventoryEntry => ({
    id,
    acquiredLevel: 1,
    quantity: 1,
    equippedQuantity,
    elements,
    overrides: {},
    legality: "rules-legal",
  });
  const build: CharacterBuild = {
    formatVersion: 3,
    known: [],
    effectiveLevel: 1,
    levels: [
      {
        level: 1,
        root: occurrence("level-1", "ID_LEVEL_1", "1", [
          occurrence("skill-rules", "ID_SKILL_RULES", "Skill Rules", [
            occurrence("homebrew-skill", "ID_HOMEBREW_SKILL", "Cooking"),
          ]),
          occurrence("deity", "ID_HOMEBREW_DEITY", "Aeros"),
        ]),
      },
    ],
    grabbag: [],
    inventory: [
      holding("shield", 1, [
        { definitionId: "ID_HOMEBREW_SHIELD", name: "Buckler", type: "Armor" },
      ]),
      holding("charm", 0, [
        {
          definitionId: "ID_HOMEBREW_CHARM",
          name: "Lucky Charm",
          type: "Magic Item",
        },
      ]),
      holding("rope", 0, [
        { definitionId: "ID_ROPE", name: "Rope", type: "Gear" },
      ]),
    ],
    alternates: [],
    baseAbilities: {},
    textStrings: {},
  };
  const known: ContentEntity = {
    id: "ID_ROPE",
    name: "Rope",
    type: "Gear",
    source: "Public test fixture",
    sources: ["Public test fixture"],
    attributes: [],
    categories: [],
    specifics: [],
    rules: [],
    description: "",
    extensions: [],
    provenance: { sourceKey: "diagnostics-test", sourceOrdinal: 0 },
  };
  const byId = new Map([["id_rope", known]]);
  const missing = (occurrenceId: string, definitionId: string) => ({
    severity: "error" as const,
    code: "occurrence.missing-definition",
    message: `Missing content definition ${definitionId}`,
    occurrenceId,
  });
  const evaluated = evaluation({
    occurrences: [
      {
        id: "homebrew-skill",
        definitionId: "ID_HOMEBREW_SKILL",
        acquiredLevel: 1,
        parentId: "skill-rules",
        kind: "grant",
      },
      {
        id: "deity",
        definitionId: "ID_HOMEBREW_DEITY",
        acquiredLevel: 1,
        parentId: "level-1",
        kind: "choice",
      },
      {
        id: "shield:definition:0",
        definitionId: "ID_HOMEBREW_SHIELD",
        acquiredLevel: 1,
        kind: "inventory",
      },
    ],
    choices: [
      {
        id: "deity-choice",
        level: 1,
        providerOccurrenceId: "level-1",
        ruleOrdinal: 0,
        index: 0,
        type: "Deity",
        optional: true,
        selectedOccurrenceId: "deity",
        candidates: [],
      },
    ],
    diagnostics: [
      missing("homebrew-skill", "ID_HOMEBREW_SKILL"),
      missing("deity", "ID_HOMEBREW_DEITY"),
      missing("shield:definition:0", "ID_HOMEBREW_SHIELD"),
    ],
  });

  it("titles missing definitions by their saved names, not internal IDs", () => {
    const { errors } = builderIssueGroups({
      ...common,
      byId,
      evaluation: evaluated,
      build,
    });
    expect(errors.map(({ title }) => title)).toEqual([
      "Cooking",
      "Aeros — level 1 Deity",
    ]);
    expect(errors[0]?.detail).toBe(
      "Cooking isn't in the game content in use (ID_HOMEBREW_SKILL).",
    );
  });

  it("falls back to the internal ID when no name was saved", () => {
    const { errors } = builderIssueGroups({
      ...common,
      evaluation: evaluated,
    });
    expect(errors.map(({ title }) => title)).toContain("ID_HOMEBREW_SKILL");
  });

  it("offers Remove only for saved occurrences no choice owns", () => {
    const { errors } = builderIssueGroups({
      ...common,
      byId,
      evaluation: evaluated,
      build,
    });
    const skill = errors.find(({ title }) => title === "Cooking");
    const deity = errors.find(({ title }) => title.startsWith("Aeros"));
    expect(skill?.removal).toEqual({ occurrenceId: "homebrew-skill" });
    expect(skill?.target).toBeUndefined();
    expect(deity?.removal).toBeUndefined();
    expect(deity?.target).toEqual({ kind: "choice", choiceId: "deity-choice" });

    const removed = applyCharacterCommand(build, {
      kind: "remove-occurrence",
      occurrenceId: skill!.removal!.occurrenceId,
    });
    expect(savedOccurrenceNames(removed).has("homebrew-skill")).toBe(false);
    expect(savedOccurrenceNames(removed).get("deity")).toBe("Aeros");
  });

  it("names a saved child no slot holds and offers Review and Remove", () => {
    const language: ContentEntity = {
      ...known,
      id: "ID_ELVEN",
      name: "Elven",
      type: "Language",
    };
    const message =
      "Elven is saved under Deva, which no longer grants it and has no free Language choice to hold it.";
    const { warnings } = builderIssueGroups({
      ...common,
      byId: new Map([["id_elven", language]]),
      evaluation: evaluation({
        occurrences: [
          {
            id: "deity",
            definitionId: "ID_ELVEN",
            acquiredLevel: 1,
            parentId: "level-1",
            kind: "choice",
          },
        ],
        choices: [],
        diagnostics: [
          {
            severity: "warning",
            code: "occurrence.unslotted",
            message,
            occurrenceId: "deity",
          },
        ],
      }),
      build,
    });
    expect(warnings).toEqual([
      expect.objectContaining({
        kind: "warning",
        title: "Elven",
        detail: message,
        effect:
          "It still applies and is kept on export. Remove it if it no longer belongs on the character.",
        removal: { occurrenceId: "deity" },
        target: { kind: "level-section", level: 1, section: "Race" },
      }),
    ]);
  });

  it("raises one issue per holding with missing content, equipped or not", () => {
    const issues = missingHoldingContentIssues(build, byId);
    expect(issues).toEqual([
      expect.objectContaining({
        key: "inventory:missing-content:shield",
        kind: "error",
        title: "Buckler",
        detail: "Buckler isn't in the game content in use.",
        target: { kind: "inventory", entryId: "shield" },
      }),
      expect.objectContaining({
        key: "inventory:missing-content:charm",
        kind: "warning",
        title: "Lucky Charm",
      }),
    ]);
    // The equipped holding's engine diagnostic folds into its holding issue.
    const groups = withCharacterIssues(
      builderIssueGroups({
        ...common,
        byId,
        evaluation: evaluated,
        build,
      }),
      issues,
    );
    expect(
      groups.errors.filter(({ title }) => title === "Buckler"),
    ).toHaveLength(1);
    expect(groups.warnings.map(({ title }) => title)).toEqual(["Lucky Charm"]);
  });
});

describe("dormant saved selections", () => {
  const byId = new Map(
    [
      { id: "L3", name: "3", type: "Level" },
      { id: "HUNTER", name: "Hunter", type: "Class" },
      { id: "ID_FMP_CLASS_2", name: "Cleric", type: "Class" },
      { id: "HUNTER_GRANTS", name: "Hunter", type: "Grants" },
      { id: "NO_LV3", name: "No Level 3 Encounter Power", type: "Internal" },
      { id: "PICK", name: "Lightning's Revelation", type: "Power" },
    ].map((entity) => [
      entity.id.toLocaleLowerCase(),
      { rules: [], ...entity } as unknown as ContentEntity,
    ]),
  );
  const pick = {
    id: "pick",
    definitionId: "PICK",
    acquiredLevel: 3,
    parentId: "level-3",
    ruleOrdinal: 2,
    choiceIndex: 0,
    kind: "choice" as const,
  };
  const blocker = {
    id: "no-lv3",
    definitionId: "NO_LV3",
    acquiredLevel: 1,
    parentId: "hunter-grants",
    ruleOrdinal: 0,
    kind: "grant" as const,
  };
  const dormantEvaluation = evaluation({
    occurrences: [
      { id: "level-3", definitionId: "L3", acquiredLevel: 3, kind: "root" },
      {
        id: "hunter",
        definitionId: "HUNTER",
        acquiredLevel: 1,
        kind: "choice",
      },
      {
        id: "hunter-grants",
        definitionId: "HUNTER_GRANTS",
        acquiredLevel: 1,
        parentId: "hunter",
        ruleOrdinal: 0,
        kind: "grant",
      },
      blocker,
    ],
    dormantSelections: [
      {
        occurrence: pick,
        providerOccurrenceId: "level-3",
        ruleOrdinal: 2,
        slotName: "Power Encounter 3",
        slotType: "Power",
        requires: "!No Level 3 Encounter Power",
        blockedBy: [blocker],
      },
    ],
  });

  it("raise no builder issue in any group (saved silently, D043)", () => {
    const groups = builderIssueGroups({
      evaluation: dormantEvaluation,
      byId,
      effectiveLevel: 3,
      planningHorizon: 3,
      abilityScoresIncomplete: false,
      abilityScoresHouseRuled: false,
    });
    for (const issues of Object.values(groups)) expect(issues).toEqual([]);
  });
});

describe("unwieldable weapon issues (D102)", () => {
  const weapon = (
    id: string,
    name: string,
    specifics: Record<string, string>,
  ): ContentEntity => ({
    id,
    name,
    type: "Weapon",
    source: "test",
    sources: ["test"],
    attributes: [],
    categories: [],
    specifics: Object.entries(specifics).map(([fieldName, value], ordinal) => ({
      name: fieldName,
      value,
      extraAttributes: [],
      ordinal,
    })),
    rules: [],
    description: "",
    extensions: [],
    provenance: { sourceKey: "test", sourceOrdinal: 0 },
  });
  const great = weapon("GREAT", "Great blade", {
    "Item Slot": "Two-Hands",
    "Hands Required": "Two-Handed",
  });
  const huge = weapon("HUGE", "Large arming sword", {
    "Item Slot": "One-hand",
    Size: "Large",
  });
  const byId = new Map([
    ["great", great],
    ["huge", huge],
  ]);
  const holding = (
    id: string,
    item: ContentEntity,
    equippedQuantity: number,
  ): BuildInventoryEntry => ({
    id,
    acquiredLevel: 1,
    quantity: 1,
    equippedQuantity,
    elements: [{ definitionId: item.id, name: item.name, type: item.type }],
    overrides: {},
    legality: "rules-legal",
  });
  const build: CharacterBuild = {
    formatVersion: 3,
    known: [],
    effectiveLevel: 1,
    levels: [],
    grabbag: [],
    inventory: [
      holding("great", great, 1),
      holding("huge", huge, 1),
      holding("spare", great, 0),
    ],
    alternates: [],
    baseAbilities: {},
    textStrings: {},
  };
  const facts = {
    small: true,
    oversized: false,
    oneSizeLarger: false,
    ambidextrous: false,
  };

  it("raises a house-rule issue per equipped weapon the character can't wield", () => {
    const issues = unwieldableWeaponIssues(build, byId, facts);
    expect(issues).toEqual([
      {
        key: "house-rule:unwieldable-weapon:great",
        kind: "house-rule",
        title: "Great blade",
        detail:
          "Small characters can't wield two-handed weapons, so this character can't wield the Great blade.",
        effect:
          "The weapon stays equipped and its attacks are still listed, but the character is marked as using house rules.",
        target: { kind: "inventory", entryId: "great" },
      },
      expect.objectContaining({
        key: "house-rule:unwieldable-weapon:huge",
        detail:
          "The Large arming sword is a Large weapon, which this character can't wield without a feature such as Oversized.",
      }),
    ]);
    const groups = withCharacterIssues(
      builderIssueGroups({ ...common, evaluation: evaluation(), build }),
      issues,
    );
    expect(groups.houseRules.map(({ key }) => key)).toEqual([
      "house-rule:unwieldable-weapon:great",
      "house-rule:unwieldable-weapon:huge",
    ]);
  });

  it("raises nothing for a character who can wield them, or before evaluation", () => {
    expect(
      unwieldableWeaponIssues(build, byId, {
        ...facts,
        small: false,
        oversized: true,
      }),
    ).toEqual([]);
    expect(unwieldableWeaponIssues(build, byId, undefined)).toEqual([]);
  });
});
