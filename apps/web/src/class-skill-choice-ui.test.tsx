import type { ContentEntity } from "@4ecb/content-domain";
import type { CandidateDecision } from "@4ecb/rules-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  isCandidateAlreadyHad,
  isCandidateSelectable,
  isCandidateVisible,
} from "./builder-ui";
import { CompactChoiceButtons } from "./ChoiceEditors";
import { classSkillStatus } from "./skill-training-ui";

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

const byId = new Map(
  [
    entity("ID_SYN_CLASS_SKALD", "Skald", "Class"),
    entity("ID_SYN_RACIAL_TRAIT_SLY_WORDS", "Sly Words", "Racial Trait"),
    entity("ID_SYN_BACKGROUND_CHOICE_ARCANA", "Arcana", "Background Choice"),
  ].map((value) => [value.id.toLowerCase(), value]),
);
const resolve = (reference: string) => byId.get(reference.toLowerCase());

const decision = (
  reasons: string[],
  extra: Partial<CandidateDecision> = {},
): CandidateDecision => ({
  definitionId: "ID_INTERNAL_BACKGROUND_CHOICE_BLUFF_CLASS_SKILL",
  eligible: reasons.length === 0,
  sourceEntitled: !reasons.includes("source-unentitled"),
  rulesLegal: reasons.every((reason) => reason === "source-unentitled"),
  activeDefinition: false,
  activeOccurrenceIds: [],
  providerOccurrenceIds: [],
  reasons,
  ...extra,
});

describe("class-skill benefits the character already has", () => {
  it("are listed but never picked", () => {
    const had = decision(["already-class-skill"], {
      classSkillOf: ["ID_SYN_CLASS_SKALD"],
    });
    expect(isCandidateAlreadyHad(had)).toBe(true);
    expect(isCandidateVisible(had, false)).toBe(true);
    expect(isCandidateSelectable(had)).toBe(false);
    // One that also fails its prerequisite is illegal, not already had.
    const illegal = decision(["prerequisite", "already-class-skill"]);
    expect(isCandidateAlreadyHad(illegal)).toBe(false);
    expect(isCandidateVisible(illegal, false)).toBe(false);
    expect(isCandidateAlreadyHad(decision([]))).toBe(false);
  });

  it("name the class or element that already makes the skill a class skill", () => {
    const status = (classSkillOf?: string[]) =>
      classSkillStatus(
        decision(
          ["already-class-skill"],
          classSkillOf === undefined ? {} : { classSkillOf },
        ),
        resolve,
      );
    expect(status(["ID_SYN_CLASS_SKALD"])).toBe("Class skill — Skald");
    expect(status(["ID_SYN_RACIAL_TRAIT_SLY_WORDS"])).toBe(
      "Class skill — Sly Words",
    );
    expect(status(["ID_SYN_BACKGROUND_CHOICE_ARCANA"])).toBe(
      "Class skill — Background benefit",
    );
    expect(status()).toBe("Class skill");
  });

  it("render as a disabled row with the source instead of a reason badge", () => {
    const html = renderToStaticMarkup(
      <CompactChoiceButtons
        label="Skill"
        options={[
          { id: "stealth", label: "Stealth", selectable: true },
          {
            id: "bluff",
            label: "Bluff",
            selectable: false,
            status: "Class skill — Skald",
          },
        ]}
        selectedId=""
        disabled={false}
        onChoose={() => undefined}
        onClear={() => undefined}
      />,
    );
    expect(html).toContain(
      '<button aria-disabled="true" aria-pressed="false" class="is-had" title="Class skill — Skald" type="button">',
    );
    expect(html).toContain(
      '<span class="compact-choice-status">Class skill — Skald</span>',
    );
    expect(html).not.toContain("candidate-unavailable");
  });
});
