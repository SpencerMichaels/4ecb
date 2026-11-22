import { describe, expect, it } from "vitest";

import {
  GRANTED_BENEFITS_FIELD,
  readGrantedBenefits,
  withStoredGrantedBenefits,
  type ContentEntity,
} from "./index";

type Rule = readonly [
  name: string,
  attributes: Readonly<Record<string, string>>,
];

function record(
  id: string,
  name: string,
  type: string,
  options: {
    readonly description?: string;
    readonly specifics?: Readonly<Record<string, string>>;
    readonly rules?: readonly Rule[];
  } = {},
): ContentEntity {
  return {
    id,
    name,
    type,
    source: "Synthetic",
    sources: [],
    attributes: [],
    categories: [],
    description: options.description ?? "",
    specifics: Object.entries(options.specifics ?? {}).map(
      ([field, value], ordinal) => ({
        name: field,
        value,
        extraAttributes: [],
        ordinal,
      }),
    ),
    rules: (options.rules ?? []).map(([rule, attributes], ordinal) => ({
      name: rule,
      attributes: Object.entries(attributes).map(([key, value]) => ({
        name: key,
        value,
      })),
      text: "",
      children: [],
      ordinal,
    })),
    extensions: [],
    provenance: { sourceKey: "granted-benefits", sourceOrdinal: 0 },
  };
}

// Spelled as the real content spells them.
const shared = [
  record("ID_INTERNAL_SKILL_TRAINING_BLUFF", "Bluff", "Skill Training"),
  record("ID_INTERNAL_SKILL_TRAINING_ATHLETICS", "Athletics", "Skill Training"),
  record("ID_FMP_LANGUAGE_1", "Common", "Language"),
  record("ID_FMP_LANGUAGE_9", "Giant", "Language"),
  record("ID_INTERNAL_VISION_NORMAL", "Normal", "Vision"),
  record("ID_INTERNAL_VISION_LOW-LIGHT", "Low-light", "Vision"),
  record(
    "ID_INTERNAL_PROFICIENCY_IMPLEMENT_PROFICIENCY_(ORB)",
    "Implement Proficiency (Orb)",
    "Proficiency",
  ),
  record(
    "ID_INTERNAL_PROFICIENCY_WEAPON_PROFICIENCY_(THROWING_HAMMER)",
    "Weapon Proficiency (Throwing hammer)",
    "Proficiency",
  ),
];

const grantsOf = (entity: ContentEntity, others = shared) =>
  readGrantedBenefits(
    withStoredGrantedBenefits([...others, entity]).at(-1)!.specifics,
  );

const grant = (name: string, type: string, extra = {}): Rule => [
  "grant",
  { name, type, ...extra },
];
const statadd = (name: string, value: string, extra = {}): Rule => [
  "statadd",
  { name, value, ...extra },
];

describe("stored granted benefits", () => {
  it("stores the skill training a theme's lore never mentions (Escaped Slave)", () => {
    expect(
      grantsOf(
        record("ID_FMP_THEME_768", "Escaped Slave", "Theme", {
          description: "Rogues, bards and others with a penchant for deceit…",
          rules: [
            grant("ID_FMP_POWER_13431", "Power"),
            grant("ID_INTERNAL_SKILL_TRAINING_BLUFF", "Skill Training"),
          ],
        }),
      ),
    ).toEqual([{ kind: "training", name: "Bluff" }]);
  });

  it("leaves out what the text or a field already states", () => {
    expect(
      grantsOf(
        record("ID_FEAT_ACOLYTE", "Golden Initiate", "Feat", {
          description:
            "You gain training in the Bluff skill. In addition, you can use an orb as an implement.",
          rules: [
            grant("ID_INTERNAL_SKILL_TRAINING_BLUFF", "Skill Training"),
            grant(
              "ID_INTERNAL_PROFICIENCY_IMPLEMENT_PROFICIENCY_(ORB)",
              "Proficiency",
            ),
            grant(
              "ID_INTERNAL_PROFICIENCY_WEAPON_PROFICIENCY_(THROWING_HAMMER)",
              "Proficiency",
            ),
          ],
          specifics: {
            Special: "You gain proficiency with throwing hammers.",
          },
        }),
      ),
    ).toBeUndefined();
  });

  it("needs the subject and its kind in one sentence", () => {
    // "Bluff" names the skill, but not its training.
    expect(
      grantsOf(
        record("ID_FEAT_LIAR", "Golden Liar", "Feat", {
          description:
            "You are a practiced liar. You gain a +2 bonus to Bluff.",
          rules: [
            grant("ID_INTERNAL_SKILL_TRAINING_BLUFF", "Skill Training"),
            statadd("Bluff Misc", "+2"),
          ],
        }),
      ),
    ).toEqual([{ kind: "training", name: "Bluff" }]);
  });

  it("follows a race's grant bundle and skips a normal vision", () => {
    const bundle = record("ID_INTERNAL_GRANTS_GOLIATH", "Goliath", "Grants", {
      rules: [
        grant("ID_INTERNAL_VISION_NORMAL", "Vision"),
        grant("ID_INTERNAL_VISION_LOW-LIGHT", "Vision"),
        grant("ID_FMP_LANGUAGE_1", "Language"),
        grant("ID_FMP_LANGUAGE_9", "Language"),
      ],
    });
    expect(
      grantsOf(
        record("ID_RACE_GOLIATH", "Goliath", "Race", {
          specifics: { Languages: "Common, choice of one other" },
          rules: [grant("ID_INTERNAL_GRANTS_GOLIATH", "Grants")],
        }),
        [...shared, bundle],
      ),
    ).toEqual([
      { kind: "vision", name: "Low-light" },
      { kind: "language", name: "Giant" },
    ]);
  });

  it("skips choices and conditional rules", () => {
    expect(
      grantsOf(
        record("ID_FEATURE_ARMORED", "Golden Armored", "Class Feature", {
          rules: [
            statadd("AC", "+1", { "not-wearing": "armor:heavy" }),
            statadd("Will Defense", "+1", { requires: "ID_FMP_CLASS_2" }),
            ["select", { type: "Skill Training", number: "1" }],
          ],
        }),
      ),
    ).toBeUndefined();
  });

  it("reads bonuses stated in words, for all defenses or all skills", () => {
    expect(
      grantsOf(
        record("ID_FEAT_DURABLE", "Durable", "Feat", {
          description: "Your number of healing surges increases by two.",
          rules: [statadd("Healing Surges", "+2")],
        }),
      ),
    ).toBeUndefined();
    expect(
      grantsOf(
        record("ID_FEATURE_SEALS", "Golden Seals", "Class Feature", {
          description: "You gain a +1 bonus to all defenses.",
          rules: [
            statadd("AC", "+1"),
            statadd("Fortitude Defense", "+1"),
            statadd("Will Defense", "+1"),
          ],
        }),
      ),
    ).toBeUndefined();
    expect(
      grantsOf(
        record("ID_FEATURE_DABBLER", "Dabbler", "Class Feature", {
          description: "You gain a +2 bonus to all skill checks.",
          rules: [statadd("Bluff Misc", "+2"), statadd("Athletics Misc", "+2")],
        }),
      ),
    ).toBeUndefined();
  });

  it("takes a class's own surges line over its number", () => {
    expect(
      grantsOf(
        record("ID_CLASS_SCOUT", "Scout", "Class", {
          specifics: { "Healing Surges": "6+ Constitution Modifier" },
          rules: [statadd("Healing Surges", "+7")],
        }),
      ),
    ).toBeUndefined();
  });

  it("stores a class skill and a bonus with its level", () => {
    expect(
      grantsOf(
        record("ID_BACKGROUND_CHOICE_BLUFF", "Bluff", "Background Choice", {
          description: "Gain a +2 bonus to Bluff checks.",
          rules: [
            [
              "modify",
              {
                name: "Bluff",
                type: "Skill Training",
                Field: "UniversalClassSkill",
                value: "true",
              },
            ],
            statadd("Bluff Misc", "+2"),
            statadd("Constitution", "+2", { Level: "11" }),
          ],
        }),
      ),
    ).toEqual([
      { kind: "class skill", name: "Bluff" },
      { kind: "bonus", name: "Constitution", value: 2, level: 11 },
    ]);
  });

  it("stores nothing for other types and replaces an older field", () => {
    const power = record("ID_POWER", "Golden Power", "Power", {
      rules: [grant("ID_INTERNAL_SKILL_TRAINING_BLUFF", "Skill Training")],
    });
    expect(grantsOf(power)).toBeUndefined();
    const theme = record("ID_THEME", "Golden Theme", "Theme", {
      rules: [grant("ID_INTERNAL_SKILL_TRAINING_BLUFF", "Skill Training")],
    });
    const linked = withStoredGrantedBenefits([...shared, theme]).at(-1)!;
    const relinked = withStoredGrantedBenefits([...shared, linked]).at(-1)!;
    expect(
      relinked.specifics.filter(({ name }) => name === GRANTED_BENEFITS_FIELD),
    ).toHaveLength(1);
    expect(readGrantedBenefits(relinked.specifics)).toEqual([
      { kind: "training", name: "Bluff" },
    ]);
  });

  it("ignores a field of another version", () => {
    expect(
      readGrantedBenefits([
        {
          name: GRANTED_BENEFITS_FIELD,
          value: JSON.stringify({
            version: 0,
            benefits: [{ kind: "training" }],
          }),
        },
      ]),
    ).toBeUndefined();
  });
});
