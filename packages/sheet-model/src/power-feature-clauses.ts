import {
  contentCache,
  getAttribute,
  type ContentEntity,
} from "@4ecb/content-domain";
import type { EvaluatedCharacter } from "@4ecb/rules-engine";

export function featureClauseKey(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

/** The content's class features, by id, name and category: built once per
 * content, since every sheet and builder card set asks. */
const classFeatureIndex = contentCache("feature-clauses", (content) => {
  const definitions = new Map(
    content.map((entity) => [featureClauseKey(entity.id), entity]),
  );
  const features = content.filter(
    (entity) => featureClauseKey(entity.type) === "class feature",
  );
  const nameCounts = new Map<string, number>();
  const byCategory = new Map<string, ContentEntity[]>();
  for (const feature of features) {
    const name = featureClauseKey(feature.name);
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
    for (const tag of new Set(feature.categories.map(featureClauseKey))) {
      const family = byCategory.get(tag);
      if (family === undefined) byCategory.set(tag, [feature]);
      else family.push(feature);
    }
  }
  return {
    definitions: definitions as ReadonlyMap<string, ContentEntity>,
    nameCounts: nameCounts as ReadonlyMap<string, number>,
    byCategory: byCategory as ReadonlyMap<string, readonly ContentEntity[]>,
  };
});

/** A rider line's feature the character doesn't have. */
export interface InactiveFeatureClause {
  /** The feature the line needs ("Virtue of Valor"). */
  readonly feature: string;
  /** The governing choice when it is still open ("Bardic Virtue"): every
   *  option's line is inactive until the player picks one. */
  readonly openChoice?: string;
}

/** Rider-line keys (`featureClauseKey` of the field label) to the feature
 *  each needs. */
export type InactiveFeatureClauses = ReadonlyMap<string, InactiveFeatureClause>;

const STANDARD_POWER_LABEL =
  /^(?:attack|hit|miss|effect|special|trigger|targets?|requirements?|prerequisites?|keywords|(?:primary|secondary|tertiary|quaternary) (?:attack|hit|targets?)|sustain (?:minor|move|standard)|augment \d+)$/;

/**
 * The power-card rider lines keyed to a class feature the character
 * doesn't have, from its single class-feature choices (a bard's Virtue):
 * a resolved choice's unselected siblings, and every option of a choice
 * still open. Only proven cases: an unconverged evaluation, a house-rule
 * provider or pick, an illegal or unentitled pick, a family option owned
 * some other way, composite selectors and duplicate feature names mark
 * nothing. Do not use presentation-scoped candidate lists as the complete
 * option family.
 */
export function inactiveFeatureClauses(
  evaluation: EvaluatedCharacter,
  content: readonly ContentEntity[],
): InactiveFeatureClauses {
  const inactive = new Map<string, InactiveFeatureClause>();
  if (!evaluation.converged) return inactive;
  const { definitions, nameCounts, byCategory } = classFeatureIndex(content);
  const occurrences = new Map(
    evaluation.occurrences.map((occurrence) => [occurrence.id, occurrence]),
  );
  const active = new Set(evaluation.activeDefinitionIds.map(featureClauseKey));
  for (const choice of evaluation.choices) {
    if (featureClauseKey(choice.type) !== "class feature") continue;
    const provider = occurrences.get(choice.providerOccurrenceId);
    const selected =
      choice.selectedOccurrenceId === undefined
        ? undefined
        : occurrences.get(choice.selectedOccurrenceId);
    if (
      !provider ||
      provider.legality === "houserule" ||
      (choice.selectedOccurrenceId !== undefined &&
        (!selected || selected.legality === "houserule"))
    )
      continue;
    const parent = definitions.get(featureClauseKey(provider.definitionId));
    if (
      !parent ||
      featureClauseKey(parent.type) !== "class feature" ||
      !active.has(featureClauseKey(parent.id))
    )
      continue;
    const rule = parent.rules.find(
      (rule) =>
        rule.ordinal === choice.ruleOrdinal &&
        featureClauseKey(rule.name) === "select",
    );
    if (
      !rule ||
      featureClauseKey(getAttribute(rule.attributes, "type") ?? "") !==
        "class feature" ||
      (getAttribute(rule.attributes, "number") ?? "1").trim() !== "1"
    )
      continue;
    const category = getAttribute(rule.attributes, "Category")?.trim();
    // Composite/dynamic selectors need their own proven resolution path.
    if (!category || !/^[\w-]+$/.test(category)) continue;
    const slots = evaluation.choices.filter(
      (slot) =>
        slot.ruleOrdinal === choice.ruleOrdinal &&
        featureClauseKey(
          occurrences.get(slot.providerOccurrenceId)?.definitionId ?? "",
        ) === featureClauseKey(parent.id),
    );
    if (slots.length !== 1) continue;
    const family = byCategory.get(featureClauseKey(category)) ?? [];
    const owned = family.filter((feature) =>
      active.has(featureClauseKey(feature.id)),
    );
    if (selected === undefined) {
      // An open choice: no option is the character's yet.
      if (owned.length !== 0) continue;
    } else {
      if (
        owned.length !== 1 ||
        featureClauseKey(owned[0]!.id) !==
          featureClauseKey(selected.definitionId)
      )
        continue;
      const decision = choice.candidates.find(
        (candidate) =>
          featureClauseKey(candidate.definitionId) ===
          featureClauseKey(selected.definitionId),
      );
      if (!decision?.rulesLegal || !decision.sourceEntitled) continue;
    }
    for (const feature of family) {
      const name = featureClauseKey(feature.name);
      if (STANDARD_POWER_LABEL.test(name)) continue;
      if (
        !active.has(featureClauseKey(feature.id)) &&
        nameCounts.get(name) === 1
      )
        inactive.set(name, {
          feature: feature.name.trim(),
          ...(selected === undefined ? { openChoice: parent.name.trim() } : {}),
        });
    }
  }
  return inactive;
}

/**
 * Marks a card's rider lines keyed to a class feature the character
 * doesn't have (`inactiveFeatureClauses`, e.g. a bard with Virtue of
 * Valor's "Virtue of Cunning:" line, or every Virtue's line before the
 * bard picks one): `inactiveFeature` names the feature the line needs,
 * `inactiveOpenChoice` the open choice that would grant it. The printed
 * sheet drops marked lines (`withoutInactiveFeatureClauses`); builder
 * panes show them struck through.
 */
export function markInactiveFeatureClauses<
  Field extends { readonly label: string },
>(
  fields: readonly Field[],
  inactive: InactiveFeatureClauses,
): (Field & {
  readonly inactiveFeature?: string;
  readonly inactiveOpenChoice?: string;
})[] {
  if (inactive.size === 0) return [...fields];
  return fields.map((field) => {
    const clause = inactive.get(featureClauseKey(field.label));
    return clause === undefined
      ? field
      : {
          ...field,
          inactiveFeature: clause.feature,
          ...(clause.openChoice === undefined
            ? {}
            : { inactiveOpenChoice: clause.openChoice }),
        };
  });
}
