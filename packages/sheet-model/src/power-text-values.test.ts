import { describe, expect, it } from "vitest";
import type { ContentEntity } from "@4ecb/content-domain";
import type { EvaluatedCharacter } from "@4ecb/rules-engine";

import { createEvaluatedPowerTextPersonalizer } from "./index";

// The inline values power text shows (D066 amendment): compact, "your
// Charisma modifier" reads "CHA (4)" after any authored operator; off, the
// legacy annotation "your Charisma modifier (+4)".

const stat = (value: number) => ({ value, contributions: [] });

const modifiers: Record<string, number> = {
  Strength: 3,
  Constitution: 0,
  Dexterity: 4,
  Intelligence: -1,
  Wisdom: 2,
  Charisma: 4,
};

const evaluation = {
  level: 11,
  occurrences: [],
  stats: Object.fromEntries(
    Object.entries(modifiers).flatMap(([ability, modifier]) => [
      [`${ability} modifier`, stat(modifier)],
      [ability, stat(10 + modifier * 2)],
    ]),
  ),
} as unknown as EvaluatedCharacter;

const content: readonly ContentEntity[] = [];

const compact = (resolve = false) =>
  createEvaluatedPowerTextPersonalizer(evaluation, content, resolve, true);
const legacy = (resolve = false) =>
  createEvaluatedPowerTextPersonalizer(evaluation, content, resolve, false);

describe("inline power values", () => {
  it("shows each named ability modifier as its abbreviation and value", () => {
    const personalize = compact();
    expect(personalize("damage equal to 2d6 + your Charisma modifier.")).toBe(
      "damage equal to 2d6 + CHA (4).",
    );
    expect(personalize("a bonus equal to your Charisma modifier")).toBe(
      "a bonus equal to CHA (4)",
    );
    expect(
      personalize(
        "Strength modifier, Constitution modifier, Dexterity modifier, Intelligence modifier, Wisdom modifier, Charisma modifier",
      ),
    ).toBe("STR (3), CON (0), DEX (4), INT (-1), WIS (2), CHA (4)");
    expect(personalize("Your Wisdom modifier + 2 temporary hit points")).toBe(
      "WIS (2) + 2 temporary hit points",
    );
  });

  it("keeps the authored operator and signs only a negative value", () => {
    const personalize = compact();
    expect(personalize("2d6 + your Intelligence modifier damage")).toBe(
      "2d6 + INT (-1) damage",
    );
    expect(personalize("10 - your Intelligence modifier")).toBe(
      "10 - INT (-1)",
    );
    expect(personalize("1d8 + Constitution modifier")).toBe("1d8 + CON (0)");
    expect(personalize("1d8 + Strength modifier")).not.toMatch(/\+\s*\+/u);
  });

  it("shows each option of an unresolved ability choice", () => {
    const personalize = compact();
    expect(
      personalize("your Strength modifier or Dexterity modifier damage"),
    ).toBe("STR (3) or DEX (4) damage");
    expect(personalize("1[W] + your Strength or Dexterity modifier")).toBe(
      "1[W] + STR (3) or DEX (4)",
    );
    expect(personalize("Strength or Dexterity vs. AC")).toBe(
      "Strength or Dexterity vs. AC",
    );
  });

  it("names the ability the best-ability preference uses", () => {
    const personalize = compact(true);
    expect(personalize("1[W] + your Strength or Dexterity modifier")).toBe(
      "1[W] + DEX (4)",
    );
    expect(
      personalize("your Strength modifier or Dexterity modifier damage"),
    ).toBe("DEX (4) damage");
    expect(personalize("Strength or Dexterity vs. AC")).toBe("DEX (4) vs. AC");
    // A tie goes to the higher score, then the authored order.
    expect(personalize("your Dexterity or Charisma modifier")).toBe("DEX (4)");
  });

  it("shows a half level compactly", () => {
    const personalize = compact();
    expect(personalize("5 + one-half your level")).toBe("5 + ½ level (5)");
    expect(personalize("resist 5 + 1/2 level")).toBe("resist 5 + ½ level (5)");
    expect(personalize("half your level + your Wisdom modifier")).toBe(
      "½ level (5) + WIS (2)",
    );
  });

  it("keeps the legacy annotation when compact values are off", () => {
    expect(legacy()("2d6 + your Charisma modifier damage")).toBe(
      "2d6 + your Charisma modifier (+4) damage",
    );
    expect(legacy()("Strength modifier or Dexterity modifier")).toBe(
      "Strength modifier or Dexterity modifier",
    );
    expect(legacy(true)("Strength or Dexterity vs. AC")).toBe(
      "Dexterity (+4) vs. AC",
    );
    expect(legacy()("5 + one-half your level")).toBe(
      "5 + one-half your level (+5)",
    );
  });

  it("never annotates twice", () => {
    const personalize = compact(true);
    const once = personalize(
      "2d6 + your Strength or Dexterity modifier + half your level",
    );
    expect(personalize(once)).toBe(once);
    expect(compact()("Charisma modifier (+4)")).toBe("Charisma modifier (+4)");
  });
});
