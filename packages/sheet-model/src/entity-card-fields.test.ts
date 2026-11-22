import { describe, expect, it } from "vitest";

import {
  GRANTED_BENEFITS_FIELD,
  GRANTED_BENEFITS_VERSION,
  type ContentEntity,
} from "@4ecb/content-domain";

import { entityCardFields, layoutCardFields } from "./entity-card-fields";
import { grantedBenefitsText } from "./granted-benefits-text";

function entity(
  type: string,
  specifics: Readonly<Record<string, string>>,
): ContentEntity {
  return {
    id: `ID_${type}`,
    name: type,
    type,
    source: "",
    sources: [],
    attributes: [],
    categories: [],
    specifics: Object.entries(specifics).map(([name, value], ordinal) => ({
      name,
      value,
      extraAttributes: [],
      ordinal,
    })),
    rules: [],
    description: "",
    extensions: [],
    provenance: { sourceKey: "entity-card-fields", sourceOrdinal: 0 },
  };
}

describe("layoutCardFields", () => {
  it("groups subheader lines by number, keeps body order, drops empties", () => {
    expect(
      layoutCardFields([
        { label: "B", value: "2", place: 2 },
        { label: "A", value: "1", place: 1 },
        { label: "Gone", value: "x", place: "drop" },
        { label: "Blank", value: "  ", place: 1 },
        { label: "Missing", value: undefined, place: 3 },
        { label: "Z", value: " body ", place: "body" },
        { label: "C", value: "3", place: 1 },
      ]),
    ).toEqual({
      subheader: [
        [
          { label: "A", value: "1" },
          { label: "C", value: "3" },
        ],
        [{ label: "B", value: "2" }],
      ],
      body: [{ label: "Z", value: "body" }],
    });
  });
});

describe("entityCardFields", () => {
  it("has none for a type without placements", () => {
    expect(entityCardFields(entity("Domain", { Script: "Davek" }))).toBe(
      undefined,
    );
  });

  it("puts a campaign language's group in its subheader", () => {
    // Spelled as content/campaigns/pathfinder/house-rules.xml spells it.
    const fields = entityCardFields(
      entity("Language", { "Language Group": " Regional ", Script: "Davek" }),
    );
    expect(fields?.subheader).toEqual([
      [{ label: "Group", value: "Regional" }],
    ]);
    expect(fields?.body).toEqual([]);
    expect([...(fields?.placed ?? [])]).toEqual(["language group"]);
    // A stock language has no group, so no subheader.
    expect(entityCardFields(entity("Language", {}))?.subheader).toEqual([]);
  });

  it("places a feat's fields and accounts for their specifics", () => {
    const fields = entityCardFields(
      entity("Feat", {
        Tier: "Heroic",
        type: "Lesser Style",
        "Associated Powers": "Wolf Strike",
        Special: "Once.",
      }),
    );
    expect(fields?.subheader).toEqual([
      [
        { label: "Tier", value: "Heroic" },
        { label: "Type", value: "Lesser Style" },
      ],
    ]);
    expect(fields?.body).toEqual([
      { label: "Powers", value: "Wolf Strike" },
      { label: "Special", value: "Once." },
    ]);
    expect([...(fields?.placed ?? [])]).toEqual([
      "tier",
      "type",
      "associated powers",
      "associated power info",
      "special",
    ]);
  });
});

describe("granted benefits line", () => {
  const grants = (benefits: readonly unknown[]) =>
    JSON.stringify({ version: GRANTED_BENEFITS_VERSION, benefits });

  it("ends the body with what the rules grant unstated (Escaped Slave)", () => {
    const fields = entityCardFields(
      entity("Theme", {
        "Power Name": "Spells",
        [GRANTED_BENEFITS_FIELD]: grants([{ kind: "training", name: "Bluff" }]),
      }),
    );
    expect(fields?.body).toEqual([
      { label: "Grants", value: "Bluff training" },
    ]);
    expect(fields?.placed.has(GRANTED_BENEFITS_FIELD.toLocaleLowerCase())).toBe(
      true,
    );
  });

  it("gives a type without placements the line alone", () => {
    expect(entityCardFields(entity("Background Choice", {}))).toBeUndefined();
    expect(
      entityCardFields(
        entity("Background Choice", {
          [GRANTED_BENEFITS_FIELD]: grants([
            { kind: "class skill", name: "Bluff" },
          ]),
        }),
      )?.body,
    ).toEqual([{ label: "Grants", value: "Bluff as a class skill" }]);
  });

  it("groups each kind, a later level naming its level", () => {
    expect(
      grantedBenefitsText(
        entity("Feat", {
          [GRANTED_BENEFITS_FIELD]: grants([
            { kind: "proficiency", name: "Implement Proficiency (Orb)" },
            { kind: "proficiency", name: "Implement Proficiency (Staff)" },
            { kind: "proficiency", name: "Military Axe" },
            { kind: "language", name: "Giant" },
            { kind: "language", name: "Primordial" },
            { kind: "vision", name: "Low-light" },
            { kind: "bonus", name: "Constitution", value: 2 },
            { kind: "bonus", name: "healing surges", value: -1 },
            { kind: "training", name: "Bluff", level: 11 },
            { kind: "training", name: "Stealth", level: 11 },
            { kind: "class skill", name: "Insight" },
            { kind: "class skill", name: "Nature" },
          ]),
        }),
      ),
    ).toBe(
      "Implement Proficiency (Orb, Staff), Military Axe proficiency; " +
        "Giant and Primordial languages; low-light vision; " +
        "+2 Constitution, -1 healing surges; " +
        "Bluff and Stealth training at level 11; " +
        "Insight and Nature as class skills",
    );
  });
});
