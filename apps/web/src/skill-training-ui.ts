import type { ContentEntity } from "@4ecb/content-domain";
import type {
  CandidateDecision,
  EvaluatedCharacter,
  EvaluatedChoice,
} from "@4ecb/rules-engine";

const key = (value: string) => value.trim().toLocaleLowerCase();

/** Container types a grant passes through on its way from the element the
 *  player recognizes (a class's "Grants" bundle, internal records) and
 *  build structure (a level, the level-1 rules): never named as a source. */
const PASS_THROUGH_SOURCE_TYPES = new Set([
  "grants",
  "internal",
  "level",
  "level1rules",
]);

/**
 * A skill the character already has from something other than these skill
 * slots: legacy's Skills page keeps it in the list but unselectable (native
 * `D20Choice.UpdateArrays` marks an owned candidate Selected; SkillPage's row
 * flag is `!Selected && (Legal || ShowIllegalSkills)`) and names its source
 * in the Granted skills panel (`UpdateGrantedSkills`: "Theme: Escaped Slave"
 * for Bluff). The engine marks such a candidate `owned`; this returns the
 * name of the element that grants it ("Escaped Slave", "Skald"), or
 * `undefined` when the skill is not owned that way.
 */
export function grantedSkillSource(
  definitionId: string,
  decisions: readonly CandidateDecision[],
  choices: readonly EvaluatedChoice[],
  evaluation: EvaluatedCharacter,
  resolveEntity: (reference: string) => ContentEntity | undefined,
): { readonly name?: string } | undefined {
  if (
    !decisions.some(
      (candidate) =>
        candidate.reasons.includes("owned") &&
        !candidate.reasons.includes("category"),
    )
  )
    return undefined;
  const slotSelections = new Set(
    choices.flatMap((choice) =>
      choice.selectedOccurrenceId === undefined
        ? []
        : [choice.selectedOccurrenceId],
    ),
  );
  const byId = new Map(
    evaluation.occurrences.map((occurrence) => [occurrence.id, occurrence]),
  );
  const owned = evaluation.occurrences.find(
    (occurrence) =>
      key(occurrence.definitionId) === key(definitionId) &&
      !slotSelections.has(occurrence.id),
  );
  if (owned === undefined) return undefined;
  const seen = new Set<string>();
  let parentId = owned.parentId;
  while (parentId !== undefined && !seen.has(parentId)) {
    seen.add(parentId);
    const parent = byId.get(parentId);
    if (parent === undefined) break;
    const entity = resolveEntity(parent.definitionId);
    if (
      entity !== undefined &&
      !PASS_THROUGH_SOURCE_TYPES.has(key(entity.type))
    )
      return { name: entity.name };
    parentId = parent.parentId;
  }
  return {};
}

/** A skill row's status when the skill is already trained from elsewhere. */
export function grantedSkillStatus(source: { readonly name?: string }): string {
  return source.name === undefined ? "Trained" : `Trained — ${source.name}`;
}
