import type { ContentEntity } from "@4ecb/content-domain";
import type {
  CandidateDecision,
  CharacterOccurrence,
  EvaluatedCharacter,
  EvaluatedChoice,
} from "@4ecb/rules-engine";
import { describe, expect, it } from "vitest";

import { grantedSkillSource, grantedSkillStatus } from "./skill-training-ui";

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
  }) as unknown as ContentEntity;

const entities = [
  entity("ID_INTERNAL_LEVEL_1", "1", "Level"),
  entity("ID_SYN_CLASS_SKALD", "Skald", "Class"),
  entity("ID_SYN_GRANTS_SKALD", "Skald", "Grants"),
  entity("ID_SYN_THEME_ESCAPED_SLAVE", "Escaped Slave", "Theme"),
  entity("ID_INTERNAL_SKILL_TRAINING_ARCANA", "Arcana", "Skill Training"),
  entity("ID_INTERNAL_SKILL_TRAINING_BLUFF", "Bluff", "Skill Training"),
  entity("ID_INTERNAL_SKILL_TRAINING_INSIGHT", "Insight", "Skill Training"),
];
const byId = new Map(entities.map((value) => [value.id.toLowerCase(), value]));
const resolve = (reference: string) => byId.get(reference.toLowerCase());

const occurrence = (
  id: string,
  definitionId: string,
  parentId?: string,
): CharacterOccurrence => ({
  id,
  definitionId,
  acquiredLevel: 1,
  kind: parentId === undefined ? "root" : "grant",
  ...(parentId === undefined ? {} : { parentId }),
});

const occurrences = [
  occurrence("level", "ID_INTERNAL_LEVEL_1"),
  occurrence("class", "ID_SYN_CLASS_SKALD", "level"),
  occurrence("grants", "ID_SYN_GRANTS_SKALD", "class"),
  occurrence("arcana", "ID_INTERNAL_SKILL_TRAINING_ARCANA", "grants"),
  occurrence("theme", "ID_SYN_THEME_ESCAPED_SLAVE", "level"),
  occurrence("bluff", "ID_INTERNAL_SKILL_TRAINING_BLUFF", "theme"),
  occurrence("insight", "ID_INTERNAL_SKILL_TRAINING_INSIGHT", "class"),
];
const evaluation = { occurrences } as unknown as EvaluatedCharacter;

const decision = (
  definitionId: string,
  reasons: readonly string[],
): CandidateDecision =>
  ({
    definitionId,
    eligible: reasons.length === 0,
    reasons,
    activeOccurrenceIds: [],
  }) as unknown as CandidateDecision;

const choice = {
  id: "class:choice:0",
  selectedOccurrenceId: "insight",
  candidates: [],
} as unknown as EvaluatedChoice;

describe("grantedSkillSource", () => {
  it("names the element that grants an owned skill, past Grants bundles", () => {
    const arcana = grantedSkillSource(
      "ID_INTERNAL_SKILL_TRAINING_ARCANA",
      [decision("ID_INTERNAL_SKILL_TRAINING_ARCANA", ["owned"])],
      [choice],
      evaluation,
      resolve,
    );
    const bluff = grantedSkillSource(
      "ID_INTERNAL_SKILL_TRAINING_BLUFF",
      [decision("ID_INTERNAL_SKILL_TRAINING_BLUFF", ["owned"])],
      [choice],
      evaluation,
      resolve,
    );
    expect(arcana).toEqual({ name: "Skald" });
    expect(bluff).toEqual({ name: "Escaped Slave" });
    expect(grantedSkillStatus(bluff!)).toBe("Trained — Escaped Slave");
    expect(grantedSkillStatus({})).toBe("Trained");
  });

  it("leaves unowned skills and other slots' picks alone", () => {
    expect(
      grantedSkillSource(
        "ID_INTERNAL_SKILL_TRAINING_BLUFF",
        [decision("ID_INTERNAL_SKILL_TRAINING_BLUFF", ["duplicate"])],
        [choice],
        evaluation,
        resolve,
      ),
    ).toBeUndefined();
    expect(
      grantedSkillSource(
        "ID_INTERNAL_SKILL_TRAINING_BLUFF",
        [decision("ID_INTERNAL_SKILL_TRAINING_BLUFF", ["category", "owned"])],
        [choice],
        evaluation,
        resolve,
      ),
    ).toBeUndefined();
    // Owned only as one of these slots' own picks: not granted.
    expect(
      grantedSkillSource(
        "ID_INTERNAL_SKILL_TRAINING_INSIGHT",
        [decision("ID_INTERNAL_SKILL_TRAINING_INSIGHT", ["owned"])],
        [choice],
        evaluation,
        resolve,
      ),
    ).toBeUndefined();
  });
});
