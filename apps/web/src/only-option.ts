import type { CandidateDecision, EvaluatedChoice } from "@4ecb/rules-engine";

/**
 * The candidate a choice shows as one line (`OnlyOptionChoice`) instead of
 * a table: the content fixes it as the choice's only option
 * (`onlyOption`, D129), and the slot holds it or nothing. An optional one
 * is the player's to take; a required one shows only once the engine has
 * filled it. Anything else (a saved off-category pick, a required slot
 * the engine could not fill) keeps the ordinary editor.
 */
export function onlyOptionCandidate(
  choice: EvaluatedChoice,
  selectedDefinitionId: string | undefined,
): CandidateDecision | undefined {
  if (choice.onlyOption !== true || choice.type === "Replacement")
    return undefined;
  const [only, ...others] = choice.candidates;
  if (only === undefined || others.length > 0) return undefined;
  const sameRecord =
    selectedDefinitionId?.toLocaleLowerCase() ===
    only.definitionId.toLocaleLowerCase();
  if (selectedDefinitionId !== undefined && !sameRecord) return undefined;
  if (!choice.optional && !sameRecord) return undefined;
  return only;
}
