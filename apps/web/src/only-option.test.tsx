import type { ContentEntity } from "@4ecb/content-domain";
import type { CandidateDecision, EvaluatedChoice } from "@4ecb/rules-engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { onlyOptionCandidate } from "./only-option";
import { OnlyOptionChoice } from "./OnlyOptionChoice";

const SIGNS = "ID_FMP_CLASS_FEATURE_4139";

const decision = (definitionId: string): CandidateDecision => ({
  definitionId,
  eligible: true,
  sourceEntitled: true,
  rulesLegal: true,
  activeDefinition: false,
  activeOccurrenceIds: [],
  providerOccurrenceIds: [],
  reasons: [],
});

// As Skald's `<select type="Class Feature"
// category="ID_FMP_CLASS_FEATURE_4139" optional="true" />`.
const choice = (extra: Partial<EvaluatedChoice> = {}): EvaluatedChoice => ({
  id: "skald:choice:29:0",
  level: 1,
  providerOccurrenceId: "skald",
  ruleOrdinal: 29,
  index: 0,
  type: "Class Feature",
  optional: true,
  onlyOption: true,
  candidates: [decision(SIGNS)],
  ...extra,
});

const signs = {
  id: SIGNS,
  name: "Signs of Influence",
  type: "Class Feature",
  source: "Synthetic",
  attributes: [],
  categories: [],
  specifics: [],
  rules: [],
} as unknown as ContentEntity;

describe("a choice's only option (D129)", () => {
  it("is one line for an optional choice, taken or not", () => {
    expect(onlyOptionCandidate(choice(), undefined)?.definitionId).toBe(SIGNS);
    expect(onlyOptionCandidate(choice(), SIGNS.toLowerCase())).toBeDefined();
  });

  it("is one line for a required choice only once the engine filled it", () => {
    const required = choice({ optional: false });
    expect(onlyOptionCandidate(required, undefined)).toBeUndefined();
    expect(onlyOptionCandidate(required, SIGNS)).toBeDefined();
  });

  it("keeps the ordinary editor otherwise", () => {
    // A saved house-rule pick of another record.
    expect(onlyOptionCandidate(choice(), "ID_OTHER")).toBeUndefined();
    // A select whose one eligible candidate depends on the character.
    const open: EvaluatedChoice = { ...choice() };
    delete (open as { onlyOption?: true }).onlyOption;
    expect(onlyOptionCandidate(open, undefined)).toBeUndefined();
    expect(
      onlyOptionCandidate(
        choice({ candidates: [decision(SIGNS), decision("ID_OTHER")] }),
        undefined,
      ),
    ).toBeUndefined();
  });

  it("offers an optional one as a Take toggle with a stable name", () => {
    const render = (taken: boolean) =>
      renderToStaticMarkup(
        <OnlyOptionChoice
          choice={choice()}
          candidate={decision(SIGNS)}
          entity={signs}
          taken={taken}
          disabled={false}
          onTake={() => undefined}
          onClear={() => undefined}
        />,
      );
    expect(render(false)).toContain(
      '<button aria-label="Take Signs of Influence" aria-pressed="false" class="only-option-take" type="button">Take</button>',
    );
    expect(render(true)).toContain(
      'aria-label="Take Signs of Influence" aria-pressed="true" class="only-option-take is-selected"',
    );
    expect(render(false)).toContain(
      '<span class="only-option-note">Optional</span>',
    );
  });

  it("names a required one's pick without a control to clear it", () => {
    const html = renderToStaticMarkup(
      <OnlyOptionChoice
        choice={choice({ optional: false })}
        candidate={decision(SIGNS)}
        entity={signs}
        taken
        disabled={false}
        onTake={() => undefined}
        onClear={() => undefined}
      />,
    );
    expect(html).toContain('<span class="only-option-note">Only option</span>');
    expect(html).not.toContain("only-option-take");
  });
});
