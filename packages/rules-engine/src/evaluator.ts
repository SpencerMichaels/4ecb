import type { EquipmentSlotAssignment } from "@4ecb/character-domain";
import {
  contentCache,
  entityNames,
  type ContentEntity,
} from "@4ecb/content-domain";

import {
  equipmentPredicate,
  type EquippedItem,
  type EquipmentState,
} from "./equipment";
import {
  archeryMasteryPowerId,
  dilettanteChoice,
  diverseStudyException,
  EXCEPTION_IDS,
  EXCEPTION_NAMES,
  isLeveledRangerAtWillAttack,
  isCustomChoiceException,
  isUniversalSkill,
  meetsItemRequirement,
  seekerException,
  shouldChooseDeity,
  versatileMasterException,
} from "./exceptions";
import {
  evaluateRequires,
  matchesCategory,
  nativeCategoryFlags,
  parseCategoryExpression,
  parseRequires,
  type ExpressionContext,
  type RequiresExpression,
} from "./expressions";
import {
  parseRules,
  repeatedSelectOrdinal,
  splitPowerReplace,
  type ExecutableRule,
  type GrantRule,
  type ModifyRule,
  type ReplaceRule,
  type SelectCountFormula,
  type SelectRule,
} from "./ir";
import {
  StatAccumulator,
  linkedAbilityModifier,
  type EvaluatedStat,
} from "./stats";
import {
  choiceSelectionSetAside,
  evaluatePrerequisite,
  evaluatePrerequisiteStatus,
  prerequisiteAlternates,
  ownedPrerequisiteTokens,
  withoutOwnedDefinitions,
  type PrerequisiteContext,
} from "./prerequisites";
import { evaluatePowers, type EvaluatedPower } from "./powers";
import {
  evaluateBeastCompanion,
  isBeastCompanionEntity,
  type EvaluatedBeastCompanion,
} from "./beast-companion";
import { evaluateAssociates, type EvaluatedAssociate } from "./associates";
import { evaluateItemSets, type EvaluatedItemSet } from "./item-sets";
import {
  equipmentName,
  legacyCanUseLargeWeapons,
  legacyIsDoubleWeapon,
  legacyIsLargeWeapon,
  legacyIsStaff,
  legacyItemSlot,
  legacyLootSlotContext,
  legacyLootSlots,
  overlaidEntity,
  overlaidFields,
  type LootSlotContext,
} from "./item-fields";
import { itemChoiceRequiredMessage } from "./build-projection";
import { legacyKeywordList } from "./weapon-groups";
import { legacyProficiencyWeaponName } from "./power-requirements";
import { traceCondition, traceEvaluationState } from "./condition-trace";
import {
  legacyLoadoutState,
  loadoutContext,
  type LegacyLoadoutState,
  type LoadoutSlotContext,
} from "./loadout-slots";
import { prerequisiteDisplayLines } from "./prerequisite-display";
import {
  hasAtWillCategory,
  nativePsionics,
  unlockedAugmentablePowerTest,
} from "./psionics";
import {
  disallowedHybridClass,
  hybridPowerReplaceable,
  hybridPowerSlot,
  nativeHybridClasses,
  type NativeHybridClasses,
} from "./hybrid-powers";

/** Bump whenever EvaluationInput semantics or EvaluatedCharacter shape changes. */
export const RULES_EVALUATION_CACHE_VERSION =
  "evaluated-character-v133-2026-11-22-only-candidate-selects";

export interface CharacterOccurrence {
  readonly id: string;
  readonly definitionId: string;
  readonly acquiredLevel: number;
  readonly parentId?: string;
  readonly ruleOrdinal?: number;
  readonly choiceIndex?: number;
  readonly kind: "root" | "choice" | "grant" | "grabbag" | "inventory";
  readonly legality?: "rules-legal" | "houserule";
  readonly replacesId?: string;
}

export interface CharacterInventoryEntry {
  readonly id: string;
  readonly name?: string;
  readonly definitionIds: readonly string[];
  readonly quantity: number;
  readonly equippedQuantity: number;
  readonly acquiredLevel: number;
  readonly overrides?: Readonly<Record<string, string>>;
  /** The holding's exact loadout slots (missing on an imported legacy
   * equip count, which the shared loadout resolver places). */
  readonly equippedSlots?: readonly EquipmentSlotAssignment[];
  /** A versatile weapon wielded two-handed (D101). */
  readonly wieldedTwoHanded?: boolean;
  /** Worn in the holy symbol slot (native `_INTERNAL_EquippedSymbol`),
   * which is not part of `equippedQuantity`. */
  readonly wornSymbol?: boolean;
  /** The augment holding this loot carries; see `boundAugmentHolding`. */
  readonly augmentEntryId?: string | null;
}

export interface EvaluationInput {
  readonly level: number;
  readonly baseAbilities: Readonly<Record<string, number>>;
  readonly occurrences: readonly CharacterOccurrence[];
  readonly inventory: readonly CharacterInventoryEntry[];
  readonly textStrings?: Readonly<Record<string, string>>;
  /** Character-local definitions synthesized from legacy per-level UserEdit rules. */
  readonly localEntities?: readonly ContentEntity[];
  /**
   * Legacy source entitlements by Source name/ID. Undefined means that no
   * entitlement list is configured and therefore every definition is
   * source-entitled. A configured list always includes Core implicitly.
   */
  readonly sourceEntitlements?: readonly string[];
  /**
   * Definition IDs a campaign does not use (D116), matched
   * case-insensitively. They stay in the content (prerequisites and
   * worship names still resolve them) but are never offered: a candidate
   * gets reason `campaign-restricted` and `sourceEntitled: false`, and an
   * owned one is an `occurrence.campaign-restricted` warning that makes the
   * character not legal. Undefined or empty restricts nothing.
   */
  readonly restrictedDefinitionIds?: readonly string[];
  /**
   * Levels whose choices need complete candidate lists. Undefined preserves
   * the exhaustive compatibility/reporting result; presentation-scoped lists
   * omit category mismatches because the builder never exposes those as
   * options. An empty list keeps only selected candidates and the active
   * candidates needed by `existing` choices.
   */
  readonly candidateDetailLevels?: readonly number[];
  /** Optional replacement choices whose nested replacement lists are open. */
  readonly candidateDetailReplacementChoiceIds?: readonly string[];
  /**
   * Whether to materialize attack/loadout variants. Defaults to true for
   * compatibility reports, sheets, exports, and callers that need them.
   */
  readonly includePowers?: boolean;
}

export interface CandidateDecision {
  readonly definitionId: string;
  /** Compatibility aggregate: sourceEntitled && rulesLegal. */
  readonly eligible: boolean;
  /** Whether campaign/source policy permits choosing this definition. */
  readonly sourceEntitled: boolean;
  /** The native Legal bit: structural and prerequisite legality only. */
  readonly rulesLegal: boolean;
  /** Whether this definition is already present in active membership. */
  readonly activeDefinition: boolean;
  /** Active occurrences carrying this definition. */
  readonly activeOccurrenceIds: readonly string[];
  /** Occurrences whose rules/slots own those active occurrences. */
  readonly providerOccurrenceIds: readonly string[];
  readonly reasons: readonly string[];
  /**
   * A met prerequisite that counts-as alternates satisfy: the definitions
   * that granted them (the deity Torag for its CountsAsDeity "Moradin", the
   * hybrid class for its CountsAsClass), so the builder can say "met through
   * Torag". Absent when the prerequisite is met directly.
   */
  readonly prerequisiteMetThrough?: readonly string[];
  /**
   * For an `already-class-skill` candidate: the definitions that already
   * make its skill a class skill (the class, a hybrid class, or the element
   * whose modify does, such as a racial trait), so the builder can say
   * "Class skill — Skald". Absent when no single source is known.
   */
  readonly classSkillOf?: readonly string[];
}

export interface ActiveDefinitionMembership {
  readonly definitionId: string;
  readonly occurrenceIds: readonly string[];
  readonly providerOccurrenceIds: readonly string[];
}

export interface EvaluatedChoice {
  readonly id: string;
  /** Effective level of this decision, including a rule's delayed minimum. */
  readonly level: number;
  readonly providerOccurrenceId: string;
  readonly ruleOrdinal: number;
  /**
   * The earlier select of the same provider this choice's select repeats
   * (identical but for `number` and `Level`, `repeatedSelectOrdinal`):
   * its slots and this one's at the same `level` are one pick of N, as a
   * single `number=N` select's are.
   * Each slot keeps its own `ruleOrdinal`, which saved picks key on.
   */
  readonly repeatsRuleOrdinal?: number;
  readonly index: number;
  readonly type: string;
  readonly name?: string;
  /** Legacy alternate-slot name for spellbook/prepared-power choices. */
  readonly spellbook?: string;
  readonly optional: boolean;
  /**
   * The content fixes this select's records to exactly as many as it picks
   * (a category of record IDs, D129): its only options whatever the
   * character holds. A required one is filled unsaved, like a rule default;
   * an optional one (Signs of Influence) the builder offers as one "Take"
   * line.
   */
  readonly onlyOption?: true;
  /**
   * An ordinary retraining (a `replace` with `retrain`, every level's
   * rule +1704): the Retraining tab's, never a swap the level or a feat
   * offers (powerswap, multiclass, power-replace), which are Build-tab rows
   * whether or not their rule has a label (Novice Power's and Paragon
   * Multiclassing's have none).
   */
  readonly retraining?: true;
  /**
   * The slot's selection. A replacement's is its own saved pick, which a
   * later replacement may have traded away: then it is in
   * `EvaluatedCharacter.replacedSelections`, not `occurrences`.
   */
  readonly selectedOccurrenceId?: string;
  readonly candidates: readonly CandidateDecision[];
  readonly replacementOptions?: readonly {
    readonly replacesOccurrenceId: string;
    readonly definitionId: string;
    readonly candidates: readonly CandidateDecision[];
    /**
     * Why this target may not be given up (native CheckReplaceElem). Only
     * the slot's saved target is ever listed with reasons; any other
     * forbidden target is left out.
     */
    readonly targetReasons?: readonly string[];
  }[];
}

/**
 * A saved pick whose provider's select rule is inactive because its
 * `requires` isn't met (D043). Level-gated (future) slots, replacement swaps
 * and drop rules are not dormancy.
 */
export interface DormantSelection {
  readonly occurrence: CharacterOccurrence;
  readonly providerOccurrenceId: string;
  readonly ruleOrdinal: number;
  /** The select rule's name ("Power Encounter 3") and type ("Power"). */
  readonly slotName?: string;
  readonly slotType: string;
  readonly requires: string;
  /**
   * Active occurrences whose presence switches the slot off: they match a
   * negated name in `requires` ("!No Level 3 Encounter Power").
   */
  readonly blockedBy: readonly CharacterOccurrence[];
}

export interface FieldOverlay {
  readonly providerOccurrenceId: string;
  readonly targetDefinitionIds: readonly string[];
  /** The rule's target name, kept even when no owned definition matches it. */
  readonly targetName?: string;
  /** The rule's target type, which qualifies `targetName`. */
  readonly targetType?: string;
  readonly field: string;
  readonly value?: string;
  readonly listAddition?: string;
  readonly dieIncrease?: string;
}

export interface EngineDiagnostic {
  readonly severity: "error" | "warning" | "info";
  readonly code: string;
  readonly message: string;
  readonly occurrenceId?: string;
  readonly ruleOrdinal?: number;
}

export interface EvaluatedTextContribution {
  readonly name: string;
  readonly value: string;
  readonly providerId: string;
  readonly providerName: string;
  readonly definitionId: string;
}

export interface EvaluatedCharacter {
  readonly level: number;
  readonly converged: boolean;
  readonly iterations: number;
  readonly complete: boolean;
  readonly legal: boolean;
  readonly occurrences: readonly CharacterOccurrence[];
  /**
   * Replacement picks that a later replacement traded away (Hurricane
   * Strike swapped in at 15 and out at 19). None is active; each is still
   * its own slot's `selectedOccurrenceId`, so that level shows its pick.
   */
  readonly replacedSelections?: readonly CharacterOccurrence[];
  /**
   * Saved picks whose slot a statement-level `requires` currently switches
   * off (D043): kept in the build, but contributing nothing.
   */
  readonly dormantSelections?: readonly DormantSelection[];
  readonly activeDefinitionIds: readonly string[];
  readonly activeDefinitions: readonly ActiveDefinitionMembership[];
  readonly choices: readonly EvaluatedChoice[];
  readonly stats: Readonly<Record<string, EvaluatedStat>>;
  readonly textStrings: Readonly<Record<string, string>>;
  /** Every applied textstring with its source; stackable strings such as
   *  "Action Point" accumulate here where `textStrings` keeps the last value. */
  readonly textContributions?: readonly EvaluatedTextContribution[];
  readonly overlays: readonly FieldOverlay[];
  readonly powers: readonly EvaluatedPower[];
  /** The size facts native ItemSlot reads and the "Ring Slots" stat native
   *  SlotManip reads, for the builder's loadout (`loadout-slots.ts`, D102);
   *  always set by the evaluator. */
  readonly loadoutSlotContext?: LoadoutSlotContext;
  /** The beast companion's statistics, when the character has one. */
  readonly beastCompanion?: EvaluatedBeastCompanion;
  /** The associates the character has (D107), when any. */
  readonly associates?: readonly EvaluatedAssociate[];
  /** Item sets the character has pieces of (legacy `ItemSetCount`). */
  readonly itemSets?: readonly EvaluatedItemSet[];
  /**
   * Displayed prerequisite lines by record ID, for the content's records
   * whose line names a renamed record (D116 aliases), with its current
   * name (`prerequisite-display.ts`); absent when none does (every stock
   * pack). Per content set, not per character: built once and shared.
   */
  readonly prerequisiteLines?: Readonly<Record<string, string>>;
  readonly suggestions: readonly {
    readonly providerOccurrenceId: string;
    readonly definitionId: string;
    readonly type: string;
  }[];
  readonly diagnostics: readonly EngineDiagnostic[];
}

function key(value: string): string {
  return value.trim().toLocaleLowerCase();
}

const ANY_CLASS_CATEGORY = "ID_FMP_CLASS_0";

function field(entity: ContentEntity, name: string): string | undefined {
  return entity.specifics.find((specific) => key(specific.name) === key(name))
    ?.value;
}

function sourceEntitlementChecker(
  configured: readonly string[] | undefined,
  index: RulesIndex,
): (entity: ContentEntity) => boolean {
  if (configured === undefined) return () => true;
  const entitled = new Set(["core", ...configured.map(key)]);
  for (const requested of [...entitled]) {
    const source =
      index.find(requested, "Source") ??
      index.type("Source").find((entity) => key(entity.id) === requested);
    if (source === undefined) continue;
    entitled.add(key(source.id));
    entitled.add(key(source.name));
  }
  const memo = new Map<string, boolean>();
  const visiting = new Set<string>();
  const check = (entity: ContentEntity): boolean => {
    const entityKey = key(entity.id);
    const cached = memo.get(entityKey);
    if (cached !== undefined) return cached;
    if (visiting.has(entityKey)) return false;
    visiting.add(entityKey);
    const requiresId =
      field(entity, "_RequiresID") ??
      entity.attributes.find(({ name }) => key(name) === "_requiresid")?.value;
    const dependency =
      requiresId === undefined ? undefined : index.get(requiresId);
    const dependencyEntitled = dependency === undefined || check(dependency);
    const ownSourceEntitled = entity.sources.some((source) =>
      entitled.has(key(source)),
    );
    const result = dependencyEntitled && ownSourceEntitled;
    visiting.delete(entityKey);
    memo.set(entityKey, result);
    return result;
  };
  return check;
}

/** Whether a campaign restricts a definition (D116); by ID only. */
function campaignRestrictionChecker(
  restricted: readonly string[] | undefined,
): (entity: ContentEntity) => boolean {
  if (restricted === undefined || restricted.length === 0) return () => false;
  const ids = new Set(restricted.map(key));
  return (entity) => ids.has(key(entity.id));
}

/** Candidate reasons that are policy, not rules: they clear
 *  `sourceEntitled`, never `rulesLegal`. */
export const PERMISSION_REASONS: ReadonlySet<string> = new Set([
  "source-unentitled",
  "campaign-restricted",
]);

export class RulesIndex {
  readonly entities: readonly ContentEntity[];
  readonly #byId = new Map<string, ContentEntity>();
  readonly #byNameType = new Map<string, ContentEntity>();
  /** Records by alias (D116), read only where no record has the name. */
  readonly #byAlias = new Map<string, ContentEntity>();
  readonly #byAliasType = new Map<string, ContentEntity>();
  readonly #byType = new Map<string, ContentEntity[]>();
  readonly #expandedCategoryValues = new Map<string, ReadonlySet<string>>();
  readonly categoryAliases = new Map<string, ReadonlySet<string>>();

  constructor(entities: readonly ContentEntity[]) {
    this.entities = entities;
    for (const entity of entities) {
      this.#byId.set(key(entity.id), entity);
      this.#byNameType.set(`${key(entity.type)}\0${key(entity.name)}`, entity);
      this.#byType.set(key(entity.type), [
        ...(this.#byType.get(key(entity.type)) ?? []),
        entity,
      ]);
      const tokens = (name: string) => [
        key(name),
        key(`${name} ${entity.type}`),
        key(`${entity.type} ${name}`),
      ];
      const own = [key(entity.id), ...tokens(entity.name)];
      // An alias (D116) is one of the record's names; a record that has
      // the name itself keeps its token.
      const aliasTokens = (entity.aliases ?? []).flatMap(tokens);
      const aliases = new Set([...own, ...aliasTokens]);
      for (const value of own) this.categoryAliases.set(value, aliases);
      for (const value of aliasTokens)
        if (!this.categoryAliases.has(value))
          this.categoryAliases.set(value, aliases);
    }
    for (const entity of entities)
      for (const alias of entity.aliases ?? []) {
        if (!this.#byAlias.has(key(alias)))
          this.#byAlias.set(key(alias), entity);
        const typed = `${key(entity.type)}\0${key(alias)}`;
        if (!this.#byAliasType.has(typed)) this.#byAliasType.set(typed, entity);
      }
  }

  get(id: string): ContentEntity | undefined {
    return this.#byId.get(key(id));
  }
  find(nameOrId: string, type?: string): ContentEntity | undefined {
    return (
      this.get(nameOrId) ??
      (type === undefined
        ? (this.entities.find((entity) => key(entity.name) === key(nameOrId)) ??
          this.#byAlias.get(key(nameOrId)))
        : (this.#byNameType.get(`${key(type)}\0${key(nameOrId)}`) ??
          this.#byAliasType.get(`${key(type)}\0${key(nameOrId)}`)))
    );
  }
  type(type: string): readonly ContentEntity[] {
    return this.#byType.get(key(type)) ?? [];
  }
  readonly #fixedSelectCandidates = new Map<
    string,
    readonly ContentEntity[] | undefined
  >();
  /**
   * The records of `type` a select category of only record IDs ("ID_A" or
   * "ID_A|ID_B", no `$$` prefix, no negation, one group) matches: a set the
   * content fixes, whatever the character holds (D129). Undefined for any
   * other category, whose matches can depend on the character.
   */
  fixedSelectCandidates(
    type: string,
    category: string,
  ): readonly ContentEntity[] | undefined {
    const cacheKey = `${key(type)}\0${category}`;
    if (this.#fixedSelectCandidates.has(cacheKey))
      return this.#fixedSelectCandidates.get(cacheKey);
    const expression = parseCategoryExpression(category);
    const terms = expression.groups[0]?.alternatives ?? [];
    const fixed =
      expression.dynamicPrefix === undefined &&
      expression.groups.length === 1 &&
      terms.length > 0 &&
      terms.every(
        (term) =>
          !term.negated &&
          /^ID_/i.test(term.value) &&
          this.get(term.value) !== undefined,
      );
    const termKeys = terms.map((term) => key(term.value));
    const candidates = fixed
      ? this.type(type).filter((entity) => {
          const values = this.categoryValues(entity);
          return termKeys.some((term) => values.has(term));
        })
      : undefined;
    this.#fixedSelectCandidates.set(cacheKey, candidates);
    return candidates;
  }
  categoryValues(entity: ContentEntity): ReadonlySet<string> {
    const id = key(entity.id);
    const cached = this.#expandedCategoryValues.get(id);
    if (cached !== undefined) return cached;
    const values = new Set<string>();
    for (const value of [
      entity.id,
      ...entityNames(entity),
      ...entity.categories,
    ]) {
      values.add(key(value));
      for (const alias of this.categoryAliases.get(key(value)) ?? [])
        values.add(key(alias));
    }
    this.#expandedCategoryValues.set(id, values);
    return values;
  }
}

const sharedRulesIndexCache = new WeakMap<
  readonly ContentEntity[],
  RulesIndex
>();

/** One index per entity array, shared by every evaluation of that array. */
export function sharedRulesIndex(
  entities: readonly ContentEntity[],
): RulesIndex {
  const cached = sharedRulesIndexCache.get(entities);
  if (cached !== undefined) return cached;
  const created = new RulesIndex(entities);
  sharedRulesIndexCache.set(entities, created);
  return created;
}

/** Combined content arrays kept per content: a session edits one or two
 * characters with user edits at a time. */
const LOCAL_CONTENT_KEPT = 4;

const localContentArrays = contentCache(
  "content-with-local-records",
  () => new Map<string, readonly ContentEntity[]>(),
);

/**
 * The content plus a character's local records (its user edits): the same
 * array for the same records, so the per-content caches (rules index,
 * powers lookups) hold across that character's evaluations instead of
 * being rebuilt over the whole pack for each one.
 */
export function contentWithLocalEntities(
  entities: readonly ContentEntity[],
  localEntities: readonly ContentEntity[],
): readonly ContentEntity[] {
  if (localEntities.length === 0) return entities;
  const kept = localContentArrays(entities);
  const signature = JSON.stringify(localEntities);
  let combined = kept.get(signature);
  if (combined === undefined) {
    combined = [...entities, ...localEntities];
    kept.set(signature, combined);
    if (kept.size > LOCAL_CONTENT_KEPT) kept.delete(kept.keys().next().value!);
  }
  return combined;
}

const prerequisiteSnapshotCaches = new WeakMap<
  readonly ContentEntity[],
  Map<string, EvaluatedCharacter>
>();

/** The text string `dynamicCategories` reads (native PowersAsClass). */
const POWERS_AS_CLASS_TEXT = "PowersAsClass";

const selectDefaultTextKeysCache = new WeakMap<
  readonly ContentEntity[],
  ReadonlySet<string>
>();

/** Text keys a `select default="[KEY]"` resolves through (`defaultName`). */
function selectDefaultTextKeys(
  entities: readonly ContentEntity[],
): ReadonlySet<string> {
  const cached = selectDefaultTextKeysCache.get(entities);
  if (cached !== undefined) return cached;
  const keys = new Set<string>();
  for (const entity of entities)
    for (const statement of entity.rules) {
      if (key(statement.name) !== "select") continue;
      const value = statement.attributes.find(
        (attribute) => key(attribute.name) === "default",
      )?.value;
      const textKey =
        value === undefined ? undefined : /^\[([^\]]+)\]$/.exec(value)?.[1];
      if (textKey !== undefined) keys.add(key(textKey));
    }
  selectDefaultTextKeysCache.set(entities, keys);
  return keys;
}

/** Synthetic inventory provider IDs (`<entry>:definition:<index>`) and the
 *  input occurrences stored beneath them (item choices, D097). */
function inventoryOwnedOccurrenceIds(
  input: EvaluationInput,
): ReadonlySet<string> {
  const owned = new Set(
    input.inventory.flatMap((entry) =>
      entry.definitionIds.map((_, index) => `${entry.id}:definition:${index}`),
    ),
  );
  let grew = owned.size > 0;
  while (grew) {
    grew = false;
    for (const occurrence of input.occurrences)
      if (
        occurrence.parentId !== undefined &&
        owned.has(occurrence.parentId) &&
        !owned.has(occurrence.id)
      ) {
        owned.add(occurrence.id);
        grew = true;
      }
  }
  return owned;
}

/**
 * The input an earlier level's prerequisite snapshot evaluates (D106): the
 * build through that level without inventory, item-owned choices or text
 * strings other than those the nested pass reads (select defaults,
 * PowersAsClass). What items grant enters the scope from the current
 * evaluation instead, so equipment, loadout, wallet and other text edits
 * leave every earlier snapshot cached.
 */
function earlierLevelPrerequisiteInput(
  input: EvaluationInput,
  level: number,
  entities: readonly ContentEntity[],
): EvaluationInput {
  const itemOwned = inventoryOwnedOccurrenceIds(input);
  const textKeys = new Set([
    ...selectDefaultTextKeys(entities),
    ...selectDefaultTextKeys(input.localEntities ?? []),
    key(POWERS_AS_CLASS_TEXT),
  ]);
  return {
    level,
    baseAbilities: input.baseAbilities,
    occurrences: input.occurrences.filter(
      (occurrence) =>
        occurrence.acquiredLevel <= level && !itemOwned.has(occurrence.id),
    ),
    inventory: [],
    textStrings: Object.fromEntries(
      Object.entries(input.textStrings ?? {}).filter(([name]) =>
        textKeys.has(key(name)),
      ),
    ),
    ...(input.localEntities === undefined
      ? {}
      : { localEntities: input.localEntities }),
    ...(input.sourceEntitlements === undefined
      ? {}
      : { sourceEntitlements: input.sourceEntitlements }),
    ...(input.restrictedDefinitionIds === undefined
      ? {}
      : { restrictedDefinitionIds: input.restrictedDefinitionIds }),
  };
}

/** @internal How many nested prerequisite snapshots are cached for a
 *  content set (tests count nested evaluations through it). */
export function prerequisiteSnapshotCount(
  entities: readonly ContentEntity[],
): number {
  return prerequisiteSnapshotCaches.get(entities)?.size ?? 0;
}

function prerequisiteSnapshotKey(
  input: EvaluationInput,
  level: number,
): string {
  return JSON.stringify({
    level,
    baseAbilities: input.baseAbilities,
    occurrences: input.occurrences.filter(
      (occurrence) => occurrence.acquiredLevel <= level,
    ),
    inventory: input.inventory.filter((entry) => entry.acquiredLevel <= level),
    textStrings: input.textStrings,
    localEntities: input.localEntities,
    sourceEntitlements: input.sourceEntitlements,
    restrictedDefinitionIds: input.restrictedDefinitionIds,
  });
}

function dynamicCategories(
  owned: readonly ContentEntity[],
  occurrences: readonly CharacterOccurrence[],
  index: RulesIndex,
): Readonly<Record<string, ReadonlySet<string>>> {
  // The stock builder seeds $$CLASS with its synthetic "Any Class" entry.
  // Published racial utility powers use that category, then restrict the
  // result to the correct race through their authored prerequisite.
  const classValues = new Set<string>([key(ANY_CLASS_CATEGORY), "any class"]);
  const hybridValues = new Set<string>();
  const multiclassValues = new Set<string>();
  const occurrencesById = new Map(
    occurrences.map((occurrence) => [occurrence.id, occurrence]),
  );
  const inheritedClassTarget = (
    occurrence: CharacterOccurrence,
  ): Set<string> | undefined => {
    let parentId = occurrence.parentId;
    const visited = new Set<string>();
    while (parentId !== undefined && !visited.has(parentId)) {
      visited.add(parentId);
      const parent = occurrencesById.get(parentId);
      if (parent === undefined) return undefined;
      const parentType = key(index.get(parent.definitionId)?.type ?? "");
      if (parentType === "class") return classValues;
      if (parentType === "hybrid class") return hybridValues;
      parentId = parent.parentId;
    }
    return undefined;
  };
  for (const occurrence of occurrences) {
    const entity = index.get(occurrence.definitionId);
    if (entity === undefined) continue;
    const countsAsClass = field(entity, "CountsAsClass");
    const entityType = key(entity.type);
    // Native CategoryOpt::Build (`-Module-.cs` ~30543-30564) adds each Class
    // record's `_ParentClass` (the Skald's Bard, the Mage's Wizard) and each
    // Hybrid Class's `_BaseClass` to the class list.
    const baseClassId =
      field(entity, "_BaseClass") ??
      (entityType === "class"
        ? field(entity, "_ParentClass")?.trim() || undefined
        : undefined);
    const baseClass =
      baseClassId === undefined ? undefined : index.get(baseClassId);
    const targets =
      entityType === "hybrid class"
        ? [
            hybridValues,
            ...(inheritedClassTarget(occurrence) === classValues
              ? [classValues]
              : []),
          ]
        : entityType === "class"
          ? [classValues]
          : entityType === "countsasclass" || countsAsClass !== undefined
            ? [inheritedClassTarget(occurrence) ?? multiclassValues]
            : [];
    for (const target of targets)
      [
        entity.id,
        entity.name,
        ...entity.categories,
        countsAsClass ?? "",
        baseClassId ?? "",
        baseClass?.name ?? "",
        ...(baseClass?.categories ?? []),
      ]
        .filter(Boolean)
        .forEach((value) => target.add(key(value)));
  }
  // Native CategoryOpt setup (`-Module-.cs` ~30584): Student of the Plague
  // makes Spellscarred a multiclass, though no CountsAsClass names it, so a
  // multiclass swap's "$$MULTICLASS" gain offers spellscarred powers.
  if (
    owned.some((entity) => key(entity.id) === key(EXCEPTION_IDS.diverseStudy))
  )
    multiclassValues.add(key(EXCEPTION_IDS.diverseStudyClass));
  if (
    owned.some(
      (entity) => key(entity.id) === key(EXCEPTION_IDS.paragonMulticlassing),
    )
  )
    for (const value of multiclassValues) classValues.add(value);
  const all = new Set([...classValues, ...multiclassValues]);
  return {
    $$CLASS: classValues,
    $$HYBRID: hybridValues,
    $$MULTICLASS: multiclassValues,
    $$CLASS_OR_MULTICLASS: all,
    $$NOT_CLASS: classValues,
  };
}

/**
 * Category values of the classes the `PowersAsClass` text string names
 * (native CategoryOpt::Build, `-Module-.cs` ~30610: GetCharText, then the
 * Class record), which CategoryMatch::Matches lets a Power match `$$CLASS`
 * through. Level1Rules sets it to Any Class; Knowledge of Ancient Lives,
 * Witch (Wizard) and the level 5 Order Adept feature name another class.
 * Native keeps only the last value set, so any of those would end the Any
 * Class (skill and racial) powers; the builder keeps every value set (D109:
 * PHB3 p165 lets any character take a skill power in place of a class
 * utility power, and each of those features adds a class, replacing none).
 * Native builds the categories for each choice at the choice's level
 * (D20Workspace::UpdateSelections), so a value counts from the level its
 * provider (or the rule's Level) adds it. A text string saved on the
 * character counts from level 1, as native's comes first.
 */
function powersAsClassCategoryValues(
  occurrences: readonly CharacterOccurrence[],
  index: RulesIndex,
  input: EvaluationInput,
  applies: (rule: ExecutableRule, occurrence: CharacterOccurrence) => boolean,
): readonly { readonly level: number; readonly values: readonly string[] }[] {
  const entries: { level: number; value: string }[] = Object.entries(
    input.textStrings ?? {},
  )
    .filter(([name]) => key(name) === key(POWERS_AS_CLASS_TEXT))
    .map(([, value]) => ({ level: 1, value }));
  for (const occurrence of occurrences) {
    const entity = index.get(occurrence.definitionId);
    if (entity === undefined) continue;
    for (const rule of parseRules(entity.id, entity.rules))
      if (
        rule.kind === "textstring" &&
        rule.condition === undefined &&
        key(rule.name) === key(POWERS_AS_CLASS_TEXT) &&
        applies(rule, occurrence)
      )
        entries.push({
          level: Math.max(occurrence.acquiredLevel, rule.source.level.minimum),
          value: rule.value,
        });
  }
  return entries.map(({ level, value }) => {
    const classEntity = index.find(value.trim(), "Class");
    return {
      level,
      values:
        classEntity === undefined
          ? [key(value)]
          : [key(classEntity.id), key(classEntity.name)],
    };
  });
}

/**
 * The equipped records the wearing/not-wearing selectors read. Fields
 * resolve through the character's `modify` overlays (native
 * C_RulesElementField), which the rule pass is still collecting, so the
 * items are rebuilt whenever an overlay has been added since the last read.
 */
function equippedState(
  input: EvaluationInput,
  index: RulesIndex,
  overlays: readonly FieldOverlay[],
  slotContext: LootSlotContext,
  proficiencies: ReadonlySet<string>,
): EquipmentState {
  let builtFor = -1;
  let items: readonly EquippedItem[] = [];
  let loadout: LegacyLoadoutState | undefined;
  const build = () => {
    if (builtFor === overlays.length && loadout !== undefined) return;
    loadout = evaluatedLoadout(input, index, overlays, slotContext);
    items = equippedItems(
      input,
      index,
      overlays,
      {
        ...slotContext,
        ...(loadout.mainHandWeapon === undefined
          ? {}
          : { mainHandWeapon: loadout.mainHandWeapon }),
      },
      loadout,
      proficiencies,
    );
    builtFor = overlays.length;
  };
  return {
    get items() {
      build();
      return items;
    },
    get loadout() {
      build();
      return loadout!;
    },
  };
}

/**
 * The character's resolved loadout (D101): the same resolver the builder's
 * Loadout and the sheet use, over the overlaid records of the holdings
 * current at this level.
 */
function evaluatedLoadout(
  input: EvaluationInput,
  index: RulesIndex,
  overlays: readonly FieldOverlay[],
  slotContext: LootSlotContext,
): LegacyLoadoutState {
  const holdings = input.inventory.filter(
    (item) => item.acquiredLevel <= input.level,
  );
  const byId = new Map<string, ContentEntity>();
  for (const entry of holdings)
    for (const id of entry.definitionIds) {
      const record = index.get(id);
      if (record !== undefined)
        byId.set(key(id), overlaidEntity(record, overlays));
    }
  return legacyLoadoutState(
    holdings.map((entry) => ({
      id: entry.id,
      quantity: entry.quantity,
      equippedQuantity: entry.equippedQuantity,
      elements: entry.definitionIds.map((definitionId) => ({ definitionId })),
      ...(entry.name === undefined ? {} : { name: entry.name }),
      ...(entry.overrides === undefined ? {} : { overrides: entry.overrides }),
      ...(entry.equippedSlots === undefined
        ? {}
        : { equippedSlots: entry.equippedSlots }),
      ...(entry.wieldedTwoHanded === undefined
        ? {}
        : { wieldedTwoHanded: entry.wieldedTwoHanded }),
    })),
    byId,
    loadoutContext(input.textStrings, slotContext),
  );
}

function equippedItems(
  input: EvaluationInput,
  index: RulesIndex,
  overlays: readonly FieldOverlay[],
  slotContext: LootSlotContext,
  loadout: LegacyLoadoutState,
  proficiencies: ReadonlySet<string>,
): EquippedItem[] {
  const items: EquippedItem[] = [];
  // Native IsProficient(weapon, enchant): an owned "Weapon Proficiency
  // (<weapon>)", or one for the enchantment's "Proficient As"; a Large
  // weapon needs CanUseLargeWeapons first.
  const resolveWeapon = (reference: string) =>
    index.get(reference) ?? index.find(reference, "Weapon");
  const legacyIsProficient = (
    weapon: ContentEntity,
    enchant: ContentEntity | undefined,
  ) => {
    if (legacyIsLargeWeapon(weapon) && !legacyCanUseLargeWeapons(slotContext))
      return false;
    const proficientAs =
      enchant === undefined ? "" : (field(enchant, "Proficient As") ?? "");
    return [legacyProficiencyWeaponName(weapon, resolveWeapon), proficientAs]
      .filter((name) => name.trim() !== "")
      .some((name) => proficiencies.has(key(`Weapon Proficiency (${name})`)));
  };
  const equipped = input.inventory.filter(
    (item) => item.acquiredLevel <= input.level && item.equippedQuantity > 0,
  );
  const holdings = equipped.flatMap((entry) => {
    const record = index.get(entry.definitionIds[0] ?? "");
    if (record === undefined) return [];
    const parts = entry.definitionIds.flatMap((id) => {
      const part = index.get(id);
      return part === undefined ? [] : [overlaidEntity(part, overlays)];
    });
    return [
      {
        entry,
        holding: {
          base: overlaidEntity(record, overlays),
          name: entry.name ?? equipmentName(parts),
          equippedQuantity: entry.equippedQuantity,
          alternate: loadout.alternateEntryIds.has(entry.id),
          twoHanded: loadout.twoHandedEntryIds.has(entry.id),
        },
      },
    ];
  });
  const lootSlots = new Map(
    legacyLootSlots(
      holdings.map(({ holding }) => holding),
      slotContext,
    ).map((slot, holdingIndex) => [holdings[holdingIndex]?.entry, slot]),
  );
  for (const entry of equipped) {
    const lootSlot = lootSlots.get(entry);
    entry.definitionIds.forEach((definitionId, definitionIndex) => {
      const record = index.get(definitionId);
      if (record === undefined) return;
      const entity = overlaidEntity(record, overlays);
      const properties = (
        field(entity, "Properties") ??
        field(entity, "Weapon Property") ??
        ""
      )
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      const handsText = field(entity, "Hands Required") ?? "";
      // Native CategoryMatch reads the record's categories, which name
      // Two-Handed, each weapon group and so on by ID; LootCheck also takes
      // the record's name (or its name without "Large "), and the weapon a
      // superior implement's WeaponEquiv names.
      const equivalentId = field(entity, "WeaponEquiv")?.trim();
      const equivalent =
        equivalentId === undefined || equivalentId === ""
          ? undefined
          : (index.get(equivalentId) ??
            index.find(equivalentId.replace(/:weapon$/iu, ""), "Weapon"));
      const categories = [
        ...index.categoryValues(record),
        entity.name.replace(/^large\s+/iu, ""),
        ...(equivalent === undefined
          ? []
          : [
              ...index.categoryValues(equivalent),
              ...legacyKeywordList(field(equivalent, "Group")),
              field(equivalent, "Hands Required") ?? "",
            ]),
        field(entity, "Armor Type") ?? "",
        field(entity, "Armor Category") ?? "",
        field(entity, "Weapon Category") ?? "",
        ...legacyKeywordList(field(entity, "Weapon Group")),
        ...legacyKeywordList(field(entity, "Group")),
        handsText,
        field(entity, "Implement Type") ?? "",
        field(entity, "Magic Item Type") ?? "",
      ].filter(Boolean);
      const magicItemType = field(entity, "Magic Item Type") ?? "";
      if (
        /(implement|holy symbol|ki focus|orb|rod|staff|tome|totem|wand)/i.test(
          magicItemType,
        ) ||
        /^(holy symbol|ki focus)$/i.test(entity.name)
      )
        categories.push(
          "Implement",
          /holy symbol/i.test(entity.name) ? "Holy Symbol" : "",
          /ki focus/i.test(entity.name) ? "Ki Focus" : "",
        );
      const slot = field(entity, "Item Slot");
      const enchantmentId = entry.definitionIds[1];
      const enchantment =
        enchantmentId === undefined ? undefined : index.get(enchantmentId);
      // Native IsDualWielding and WieldingDefensive read a staff as the
      // Quarterstaff.
      const quarterstaff = index.get(EXCEPTION_IDS.quarterstaff);
      const handWeapon =
        legacyIsStaff(entity) && quarterstaff !== undefined
          ? overlaidEntity(quarterstaff, overlays)
          : entity;
      items.push({
        id: entry.id,
        definitionId: entity.id,
        name: entity.name,
        type: entity.type,
        categories,
        properties,
        groups: legacyKeywordList(field(entity, "Group")),
        ...(slot === undefined ? {} : { slot }),
        ...(definitionIndex === 0
          ? { itemSlot: legacyItemSlot(entity, slotContext) }
          : {}),
        ...(definitionIndex === 0 && legacyIsDoubleWeapon(handWeapon)
          ? { doubleWeapon: true }
          : {}),
        ...(definitionIndex === 0 &&
        key(handWeapon.type) === "weapon" &&
        /defensive/iu.test(field(handWeapon, "Properties") ?? "") &&
        legacyIsProficient(
          handWeapon,
          handWeapon === entity ? enchantment : undefined,
        )
          ? { defensiveWeapon: true }
          : {}),
        ...(definitionIndex === 0 && lootSlot !== undefined
          ? { lootSlot }
          : {}),
        ...(handsText.length === 0
          ? {}
          : { hands: /two/i.test(handsText) ? 2 : 1 }),
        quantity: entry.equippedQuantity,
        base: definitionIndex === 0,
        ...(equivalent === undefined ? {} : { weaponEquivalent: true }),
        ...(definitionIndex === 0 && legacyIsStaff(entity)
          ? { staff: true }
          : {}),
      });
    });
  }
  return items;
}

function activeAt(rule: ExecutableRule, level: number): boolean {
  return (
    level >= rule.source.level.minimum && level <= rule.source.level.maximum
  );
}

export function aggregateInventory(
  entries: readonly CharacterInventoryEntry[],
  level: number,
): readonly CharacterInventoryEntry[] {
  const aggregated = new Map<string, CharacterInventoryEntry>();
  for (const entry of entries.filter((item) => item.acquiredLevel <= level)) {
    const identity = `${entry.name ?? ""}\0${entry.definitionIds.join("\0")}`;
    const current = aggregated.get(identity);
    if (current === undefined) {
      aggregated.set(identity, entry);
      continue;
    }
    // Summed rows no longer name exact slots.
    const { equippedSlots: _slots, ...rest } = current;
    void _slots;
    aggregated.set(identity, {
      ...rest,
      quantity: current.quantity + entry.quantity,
      equippedQuantity: current.equippedQuantity + entry.equippedQuantity,
      overrides: { ...current.overrides, ...entry.overrides },
    });
  }
  return [...aggregated.values()].filter(
    (entry) => entry.quantity > 0 || entry.equippedQuantity > 0,
  );
}

function itemSlot(entity: ContentEntity | undefined): string {
  return entity === undefined ? "" : (field(entity, "Item Slot") ?? "");
}

/**
 * Legacy ShouldExecute: a holding's rules run while any of it is equipped,
 * or while it is owned (count > 0) and its base element either has no Item
 * Slot (wondrous items, augments, rituals, most gear) or sets
 * `_AlwaysExecute`. Only the base element (the holding's first definition)
 * decides; an owned, unequipped slotted item stays inert.
 *
 * Deliberate D105 difference: a holy symbol worn in the holy symbol slot
 * runs its rules too. Native keeps that slot as a text string outside the
 * equip count, so a worn (not held) magic symbol's own properties did
 * nothing; the PHB (p. 62, "a cleric wearing or holding a magic holy
 * symbol") treats a worn symbol as in use.
 */
function lootExecutes(
  entry: CharacterInventoryEntry,
  index: RulesIndex,
): boolean {
  if (entry.equippedQuantity > 0 || entry.wornSymbol === true) return true;
  if (entry.quantity <= 0) return false;
  const baseId = entry.definitionIds[0];
  const base = baseId === undefined ? undefined : index.get(baseId);
  if (base === undefined) return false;
  return (
    itemSlot(base).length === 0 ||
    (field(base, "_AlwaysExecute") ?? "").length > 0
  );
}

/**
 * The inventory definitions whose rules execute, in inventory order, as
 * legacy EquipLoot does: each executing holding runs its base element and,
 * per ShouldExecuteEnchant, its enchantment unless an equipped holding's base
 * occupies the Arms slot and the enchantment is itself an Arms item (a shield
 * enchantment yields to worn bracers). AlreadyExecuted skips a definition an
 * earlier executing holding already ran (as its base or executed
 * enchantment). Executing is not equipping: wearing predicates, loadout and
 * weapon/implement rows still read only equipped holdings (SlotEquipped).
 */
function executedLoot(
  inventory: readonly CharacterInventoryEntry[],
  index: RulesIndex,
): readonly {
  readonly entry: CharacterInventoryEntry;
  readonly definitionIndex: number;
  readonly definitionId: string;
}[] {
  const armsSlotUsed = inventory.some((entry) => {
    const baseId = entry.definitionIds[0];
    return (
      entry.equippedQuantity > 0 &&
      baseId !== undefined &&
      key(itemSlot(index.get(baseId))) === "arms"
    );
  });
  const ran = new Set<string>();
  const result: {
    entry: CharacterInventoryEntry;
    definitionIndex: number;
    definitionId: string;
  }[] = [];
  for (const entry of inventory) {
    if (!lootExecutes(entry, index)) continue;
    entry.definitionIds.forEach((definitionId, definitionIndex) => {
      if (
        definitionIndex > 0 &&
        armsSlotUsed &&
        key(itemSlot(index.get(definitionId))) === "arms"
      )
        return;
      const definitionKey = key(definitionId);
      if (ran.has(definitionKey)) return;
      ran.add(definitionKey);
      result.push({ entry, definitionIndex, definitionId });
    });
  }
  return result;
}

const magicArmorAdjustment = {
  light: [0, 0, 0, 0, 1, 1, 2],
  heavy: [0, 0, 1, 2, 3, 4, 6],
} as const;

function leadingInteger(value: string | undefined): number {
  const match = /^[+-]?\d+/.exec(value?.trim() ?? "");
  return match === null ? 0 : Number(match[0]);
}

function essentialsMagicArmorBonuses(
  inventory: readonly CharacterInventoryEntry[],
  index: RulesIndex,
): ReadonlyMap<string, number> {
  const bonuses = new Map<string, number>();
  // Native EssentialsMagicArmor runs for each executing holding.
  for (const entry of inventory.filter((item) => lootExecutes(item, index))) {
    const definitions = entry.definitionIds.flatMap((definitionId) => {
      const definition = index.get(definitionId);
      return definition === undefined ? [] : [definition];
    });
    const armor = definitions.find(({ type }) => key(type) === "armor");
    const enchantment = definitions.find(
      (definition) =>
        definition !== armor && field(definition, "Enhancement") !== undefined,
    );
    if (
      armor === undefined ||
      enchantment === undefined ||
      leadingInteger(field(armor, "Minimum Enhancement Bonus")) !== 0
    )
      continue;
    const enhancement = leadingInteger(field(enchantment, "Enhancement"));
    const armorType = key(field(armor, "Armor Type") ?? "");
    const adjustment =
      magicArmorAdjustment[armorType === "heavy" ? "heavy" : "light"][
        enhancement
      ] ?? 0;
    if (adjustment === 0) continue;
    const adjusted = leadingInteger(field(armor, "Armor Bonus")) + adjustment;
    const id = key(armor.id);
    bonuses.set(id, Math.max(bonuses.get(id) ?? 0, adjusted));
  }
  return bonuses;
}

/** Coarse, monotonic progress of one top-level evaluation. */
export interface EvaluationProgress {
  readonly completed: number;
  readonly total: number;
}

export interface EvaluationOptions {
  readonly onProgress?: (progress: EvaluationProgress) => void;
}

function evaluateCharacterInternal(
  input: EvaluationInput,
  entities: readonly ContentEntity[],
  prerequisiteContextOnly: boolean,
  prepared?: {
    readonly evaluationEntities: readonly ContentEntity[];
    readonly index: RulesIndex;
  },
  options: EvaluationOptions = {},
  assumedSelectCounts?: ReadonlyMap<string, number>,
): EvaluatedCharacter {
  // Progress counts work items, not time: one per earlier level's
  // prerequisite scope (each a nested evaluation, the bulk of a cold run)
  // plus one for the top-level pass.
  const progressTotal = Math.max(0, input.level - 1) + 1;
  let progressCompleted = 0;
  const reportProgress = (completed: number) => {
    progressCompleted = Math.min(progressTotal, completed);
    options.onProgress?.({
      completed: progressCompleted,
      total: progressTotal,
    });
  };
  reportProgress(0);
  const localEntities = input.localEntities ?? [];
  const evaluationEntities =
    prepared?.evaluationEntities ??
    contentWithLocalEntities(entities, localEntities);
  const index = prepared?.index ?? sharedRulesIndex(evaluationEntities);
  const isEntitledBySource = sourceEntitlementChecker(
    input.sourceEntitlements,
    index,
  );
  const isCampaignRestricted = campaignRestrictionChecker(
    input.restrictedDefinitionIds,
  );
  /** Why source or campaign policy does not permit choosing a definition. */
  const permissionReasons = (entity: ContentEntity | undefined): string[] => {
    if (entity === undefined) return [];
    const reasons: string[] = [];
    if (!isEntitledBySource(entity)) reasons.push("source-unentitled");
    if (isCampaignRestricted(entity)) reasons.push("campaign-restricted");
    return reasons;
  };
  /** Source entitlement and campaign restrictions together. */
  const isSourceEntitled = (entity: ContentEntity): boolean =>
    isEntitledBySource(entity) && !isCampaignRestricted(entity);
  const diagnostics: EngineDiagnostic[] = [];
  const inventory = aggregateInventory(input.inventory, input.level);
  const adjustedMagicArmorBonuses = essentialsMagicArmorBonuses(
    inventory,
    index,
  );
  const currentInput = { ...input, inventory };
  const savedDefinitionIds = new Set(
    input.occurrences.map(({ definitionId }) => key(definitionId)),
  );
  const lootDefinitions = executedLoot(
    inventory.filter((entry) => entry.acquiredLevel <= input.level),
    index,
  );
  // Each executed enchantment's holding base, for `modify name="BaseItem"`,
  // by occurrence ID and (when the enchantment is also a saved occurrence)
  // by definition.
  const baseItemIds = new Map(
    lootDefinitions.flatMap(({ entry, definitionIndex, definitionId }) => {
      const baseId = entry.definitionIds[0];
      return definitionIndex === 0 || baseId === undefined
        ? []
        : [
            [`${entry.id}:definition:${definitionIndex}`, baseId] as const,
            [key(definitionId), baseId] as const,
          ];
    }),
  );
  const inventoryOccurrences: CharacterOccurrence[] = lootDefinitions.flatMap(
    ({ entry, definitionIndex, definitionId }) =>
      savedDefinitionIds.has(key(definitionId))
        ? []
        : [
            {
              id: `${entry.id}:definition:${definitionIndex}`,
              definitionId,
              acquiredLevel: entry.acquiredLevel,
              kind: "inventory" as const,
            },
          ],
  );
  const executed: CharacterOccurrence[] = [
    ...input.occurrences.filter(
      (occurrence) => occurrence.acquiredLevel <= input.level,
    ),
    ...inventoryOccurrences,
  ];
  // Unlocked item set benefits are elements too (legacy native Sets).
  const itemSets = evaluateItemSets(executed, index, input.textStrings ?? {});
  const saved: CharacterOccurrence[] = [
    ...executed,
    ...itemSets.benefitOccurrences,
  ];
  /**
   * A select's slot count. A count formula's (D121) depends on abilities,
   * which the stats phase computes after the choices; this pass assumes
   * `assumedSelectCounts` (else as many slots as the saved picks fill),
   * and `evaluateCharacter` runs again when the resolved count would keep
   * or drop a different pick.
   */
  const selectSlotCount = (
    rule: SelectRule,
    provider: CharacterOccurrence,
  ): number => {
    if (rule.countFormula === undefined) return rule.number;
    return (
      assumedSelectCounts?.get(
        selectCountKey(provider.id, rule.source.ordinal),
      ) ?? savedSlotCount(rule, provider)
    );
  };
  /** How many of a select's slots its saved picks reach. */
  const savedSlotCount = (
    rule: SelectRule,
    provider: CharacterOccurrence,
  ): number => {
    let count = 0;
    for (const candidate of saved)
      if (
        candidate.parentId === provider.id &&
        candidate.ruleOrdinal === rule.source.ordinal
      )
        count = Math.max(count, (candidate.choiceIndex ?? 0) + 1);
    return count;
  };
  const replacedIds = new Set(
    saved.flatMap((occurrence) =>
      occurrence.replacesId === undefined ? [] : [occurrence.replacesId],
    ),
  );
  let occurrences = saved.filter(
    (occurrence) => !replacedIds.has(occurrence.id),
  );
  // Occurrences currently displaced by a replacement (see displacedBy).
  let displacedIds: ReadonlySet<string> = replacedIds;
  const replacementIncludes = (
    candidate: CharacterOccurrence,
    targetId: string,
  ): boolean => {
    let replacedId = candidate.replacesId;
    const visited = new Set<string>();
    while (replacedId !== undefined && !visited.has(replacedId)) {
      if (replacedId === targetId) return true;
      visited.add(replacedId);
      replacedId = saved.find(({ id }) => id === replacedId)?.replacesId;
    }
    return false;
  };
  const passThroughDefinition = (definition: ContentEntity): ContentEntity => {
    const rules = parseRules(definition.id, definition.rules);
    if (rules.length !== 1 || rules[0]?.kind !== "grant") return definition;
    const target = index.find(rules[0].name, rules[0].type);
    return target !== undefined &&
      ["proficiency", "skill training"].includes(key(target.type))
      ? target
      : definition;
  };
  /**
   * D129, a modern convenience the legacy builder lacks (it fills a select
   * only from `default`, `grant` or `power-replace`: D20Choice.Update,
   * `-Module-.cs` ~17475-17540): a required select with none of those whose
   * category names records by ID and so fixes exactly `number` of them, the
   * provider aside, all entitled, takes them as it would a default. An
   * optional select stays the player's (Signs of Influence).
   */
  /** The records a select's category of record IDs fixes, when they are
   *  exactly as many as it picks (`EvaluatedChoice.onlyOption`). */
  const fixedOnlyCandidates = (
    rule: SelectRule,
    provider: CharacterOccurrence,
  ): readonly ContentEntity[] | undefined => {
    if (
      rule.category === undefined ||
      rule.countFormula !== undefined ||
      rule.number < 1
    )
      return undefined;
    const fixed = index
      .fixedSelectCandidates(rule.type, rule.category)
      ?.filter((candidate) => key(candidate.id) !== key(provider.definitionId));
    return fixed !== undefined && fixed.length === rule.number
      ? fixed
      : undefined;
  };
  const onlyCandidates = (
    rule: SelectRule,
    provider: CharacterOccurrence,
  ): readonly ContentEntity[] | undefined => {
    if (
      rule.optional ||
      rule.existing ||
      rule.defaultId !== undefined ||
      rule.grant !== undefined ||
      rule.countFormula !== undefined ||
      rule.prepare !== undefined ||
      rule.spellbook !== undefined ||
      ["build", "class build"].includes(key(rule.type))
    )
      return undefined;
    const fixed = fixedOnlyCandidates(rule, provider);
    return fixed?.every(isSourceEntitled) === true ? fixed : undefined;
  };
  const defaultName = (rule: SelectRule): string | undefined => {
    if (rule.defaultId === undefined) return undefined;
    const textKey = /^\[([^\]]+)\]$/.exec(rule.defaultId)?.[1];
    const value =
      textKey === undefined
        ? rule.defaultId
        : (input.textStrings?.[textKey] ?? "");
    return value.trim().length === 0 ? undefined : value;
  };
  const isDescendantOf = (
    candidate: CharacterOccurrence,
    ancestorId: string,
  ): boolean => {
    let parentId = candidate.parentId;
    const visited = new Set<string>();
    while (parentId !== undefined && !visited.has(parentId)) {
      if (parentId === ancestorId) return true;
      visited.add(parentId);
      parentId = occurrences.find(({ id }) => id === parentId)?.parentId;
    }
    return false;
  };
  // Native MeetsRequires passes the rule's owner as `checker`, and a named
  // requirement ignores elements whose parent is that owner. So Master
  // Trickster's `grant Ghost Sound requires="!Ghost Sound"` keeps the power it
  // granted instead of dropping it every other pass.
  const ownChildrenIndex = new WeakMap<
    readonly CharacterOccurrence[],
    {
      readonly children: ReadonlyMap<string, readonly CharacterOccurrence[]>;
      readonly counts: ReadonlyMap<string, number>;
    }
  >();
  const ruleRequiresMet = (
    requires: string | undefined,
    owner: CharacterOccurrence,
    activeOccurrences: readonly CharacterOccurrence[],
    context: ExpressionContext,
  ): boolean => {
    if (requires === undefined) return true;
    const expression = parseRequires(requires);
    let indexed = ownChildrenIndex.get(activeOccurrences);
    if (indexed === undefined) {
      const children = new Map<string, CharacterOccurrence[]>();
      const counts = new Map<string, number>();
      for (const occurrence of activeOccurrences) {
        const definitionKey = key(occurrence.definitionId);
        counts.set(definitionKey, (counts.get(definitionKey) ?? 0) + 1);
        if (occurrence.parentId !== undefined)
          children.set(occurrence.parentId, [
            ...(children.get(occurrence.parentId) ?? []),
            occurrence,
          ]);
      }
      indexed = { children, counts };
      ownChildrenIndex.set(activeOccurrences, indexed);
    }
    const ownChildren = indexed.children.get(owner.id) ?? [];
    const childCounts = new Map<string, number>();
    for (const child of ownChildren) {
      const definitionKey = key(child.definitionId);
      childCounts.set(definitionKey, (childCounts.get(definitionKey) ?? 0) + 1);
    }
    // Definitions owned only through the owner's own children.
    const ignored = new Set(
      [...childCounts].flatMap(([definitionKey, count]) =>
        indexed.counts.get(definitionKey) === count ? [definitionKey] : [],
      ),
    );
    return traceCondition(
      "requires",
      requires,
      evaluateRequires(
        expression,
        ignored.size === 0
          ? context
          : {
              ...context,
              namedOwned: context.owned.filter(
                (entity) => !ignored.has(key(entity.id)),
              ),
            },
      ),
    );
  };
  const droppedBy = (
    drop: { readonly name?: string; readonly type?: string },
    candidate: CharacterOccurrence,
  ): boolean => {
    const definition = index.get(candidate.definitionId);
    return (
      definition !== undefined &&
      (drop.name === undefined ||
        key(definition.name) === key(drop.name) ||
        key(definition.id) === key(drop.name)) &&
      (drop.type === undefined || key(definition.type) === key(drop.type))
    );
  };
  let droppedSelectSlots: ReadonlySet<string> = new Set();
  let converged = false;
  let iterations = 0;

  const expressionContextFor = (
    activeOccurrences: readonly CharacterOccurrence[],
  ): ExpressionContext => {
    const definitions = activeOccurrences.flatMap((occurrence) => {
      const entity = index.get(occurrence.definitionId);
      return entity === undefined ? [] : [entity];
    });
    return {
      owned: definitions,
      level: input.level,
      dynamicCategories: dynamicCategories(
        definitions,
        activeOccurrences,
        index,
      ),
      categoryAliases: index.categoryAliases,
      categoryValuesFor: (entity) => index.categoryValues(entity),
    };
  };
  /**
   * A grant's target. Native FindGrantElement (`-Module-.cs` ~35482) reads
   * a CountsAsClass grant named "[Dilettante]" (Adept Dilettante) as the
   * CountsAsClass named after the class of the Dilettante power
   * (FindDilettante), and grants nothing without one.
   */
  const grantTarget = (
    rule: GrantRule,
    activeOccurrences: readonly CharacterOccurrence[],
  ): ContentEntity | null | undefined => {
    if (
      key(rule.name) !== key(EXCEPTION_NAMES.dilettanteGrant) ||
      key(rule.type ?? "") !== "countsasclass"
    )
      return index.find(rule.name, rule.type);
    const dilettante = dilettanteChoice(activeOccurrences);
    const power =
      dilettante === undefined ? undefined : index.get(dilettante.definitionId);
    const classField = power === undefined ? undefined : field(power, "Class");
    const powerClass =
      classField === undefined
        ? undefined
        : index.find(classField.trim(), "Class");
    return (
      (powerClass === undefined
        ? undefined
        : index.find(powerClass.name, rule.type)) ?? null
    );
  };
  const activeProviderRule = (
    occurrence: CharacterOccurrence,
    activeOccurrences: readonly CharacterOccurrence[],
    context: ExpressionContext,
  ): boolean => {
    if (
      occurrence.parentId === undefined ||
      occurrence.ruleOrdinal === undefined
    )
      return true;
    const parent = activeOccurrences.find(
      (candidate) => candidate.id === occurrence.parentId,
    );
    // Preserve recoverable legacy or custom occurrences whose serialized
    // provider is genuinely absent. A provider that is present in the saved
    // graph but currently inactive suppresses its descendants.
    if (parent === undefined)
      return !saved.some((candidate) => candidate.id === occurrence.parentId);
    const parentDefinition = index.get(parent.definitionId);
    if (parentDefinition === undefined) return true;
    const rule = parseRules(parentDefinition.id, parentDefinition.rules).find(
      (candidate) => candidate.source.ordinal === occurrence.ruleOrdinal,
    );
    if (rule === undefined) return true;
    // A pick past a count formula's current count waits, kept (D121).
    if (
      rule.kind === "select" &&
      rule.countFormula !== undefined &&
      (occurrence.choiceIndex ?? 0) >= selectSlotCount(rule, parent)
    )
      return false;
    return (
      activeAt(rule, input.level) &&
      ruleRequiresMet(rule.requires, parent, activeOccurrences, context)
    );
  };
  /**
   * Native HybridArmorProf: an armor or shield Proficiency granted by a
   * hybrid Grants record waits until the other half's hybrid Grants record
   * grants it too, so a hybrid is proficient only with the armor and shields
   * both classes grant. Another source (Armored Warlord, a hybrid talent
   * feature) still grants it normally.
   */
  const hybridGrantDeferred = (
    provider: CharacterOccurrence,
    target: ContentEntity,
    activeOccurrences: readonly CharacterOccurrence[],
    context: ExpressionContext,
  ): boolean => {
    const isHybridGrants = (entity: ContentEntity | undefined) =>
      entity !== undefined &&
      key(entity.type) === "grants" &&
      /hybrid/iu.test(entity.name);
    if (
      key(target.type) !== "proficiency" ||
      !/armor|shield/iu.test(target.name) ||
      !isHybridGrants(index.get(provider.definitionId))
    )
      return false;
    return !activeOccurrences.some((other) => {
      if (other.id === provider.id) return false;
      const entity = index.get(other.definitionId);
      if (entity === undefined || !isHybridGrants(entity)) return false;
      return parseRules(entity.id, entity.rules).some(
        (rule) =>
          rule.kind === "grant" &&
          activeAt(rule, input.level) &&
          key(index.find(rule.name, rule.type)?.id ?? "") === key(target.id) &&
          ruleRequiresMet(rule.requires, other, activeOccurrences, context),
      );
    });
  };
  /** A granted occurrence that HybridArmorProf defers. */
  const deferredHybridGrant = (
    occurrence: CharacterOccurrence,
    activeOccurrences: readonly CharacterOccurrence[],
    context: ExpressionContext,
  ): boolean => {
    if (occurrence.parentId === undefined) return false;
    const provider = activeOccurrences.find(
      (candidate) => candidate.id === occurrence.parentId,
    );
    const target = index.get(occurrence.definitionId);
    return (
      provider !== undefined &&
      target !== undefined &&
      hybridGrantDeferred(provider, target, activeOccurrences, context)
    );
  };
  const savedById = new Map(
    saved.map((occurrence) => [occurrence.id, occurrence]),
  );
  /** The select that picked an occurrence (native CharElement [15]'s
   *  choice rule), if a select did. */
  const pickingSelect = (
    occurrence: CharacterOccurrence,
  ): SelectRule | undefined => {
    if (
      occurrence.parentId === undefined ||
      occurrence.ruleOrdinal === undefined
    )
      return undefined;
    const parent =
      occurrences.find(({ id }) => id === occurrence.parentId) ??
      savedById.get(occurrence.parentId);
    const parentEntity =
      parent === undefined ? undefined : index.get(parent.definitionId);
    if (parentEntity === undefined) return undefined;
    const rule = parseRules(parentEntity.id, parentEntity.rules).find(
      (candidate) => candidate.source.ordinal === occurrence.ruleOrdinal,
    );
    return rule?.kind === "select" ? rule : undefined;
  };
  /** Native IsSpellbook (its select half): a pick of a spellbook select. */
  const chosenBySpellbook = (occurrence: CharacterOccurrence): boolean =>
    pickingSelect(occurrence)?.spellbook !== undefined;
  const savedReplacements = saved.filter(
    (occurrence) => occurrence.replacesId !== undefined,
  );
  /**
   * Occurrences displaced by a replacement whose slot is live, following
   * each chain. A replacement whose provider rule went dormant (a level-17
   * swap once an Assassin's Strike upgrade grants No Level 17 Encounter
   * Power) displaces nothing, so its target is active again. A replacement
   * merely dropped by a drop rule still displaces its target.
   */
  const displacedBy = (
    active: readonly CharacterOccurrence[],
    context: ExpressionContext,
    counts: (replacement: CharacterOccurrence) => boolean = () => true,
  ): ReadonlySet<string> => {
    const ids = new Set<string>();
    for (const replacement of [
      ...savedReplacements,
      // A power-replace's automatic swap (autoPowerReplacement).
      ...active.filter(
        (candidate) =>
          candidate.replacesId !== undefined && !savedById.has(candidate.id),
      ),
    ]) {
      if (!counts(replacement)) continue;
      if (!activeProviderRule(replacement, active, context)) continue;
      let replacedId = replacement.replacesId;
      while (replacedId !== undefined && !ids.has(replacedId)) {
        ids.add(replacedId);
        replacedId = (
          savedById.get(replacedId) ?? autoReplacements.get(replacedId)
        )?.replacesId;
      }
    }
    return ids;
  };
  const reactivatableSaved = saved.filter(
    (occurrence) =>
      occurrence.parentId !== undefined && occurrence.ruleOrdinal !== undefined,
  );
  /**
   * Native CheckReplaceElem (`-Module-.cs` ~16765): no replacement may lose
   * an element a multiclass or power-replace swap gained (its CharElement
   * [15] choice's rule is a replace with `multiclass` or `power-replace`).
   * A retraining's own gain stays retrainable.
   */
  const gainedBySwapUnder = (
    candidate: CharacterOccurrence,
    parent: CharacterOccurrence | undefined,
  ): boolean => {
    if (candidate.replacesId === undefined) return false;
    const parentDefinition =
      parent === undefined ? undefined : index.get(parent.definitionId);
    if (parentDefinition === undefined) return false;
    const parentRule = parseRules(
      parentDefinition.id,
      parentDefinition.rules,
    ).find((value) => value.source.ordinal === candidate.ruleOrdinal);
    return (
      parentRule?.kind === "replace" &&
      (parentRule.powerReplace !== undefined ||
        parentRule.multiclass !== undefined)
    );
  };
  /** The one Power a power-replace GAIN or LOSE names (native
   *  FindRulesElement with the Power type): a name, an ID, or "Name Power". */
  const powerReplaceNamed = (name: string): ContentEntity | undefined =>
    index.find(name, "Power") ??
    (key(index.get(name)?.type ?? "") === "power"
      ? index.get(name)
      : undefined) ??
    index.find(name.replace(/\s+power$/i, ""), "Power");
  /** Each automatic power-replace swap (autoPowerReplacement) and the
   *  power it gave up, by swap ID. */
  const autoReplacements = new Map<string, CharacterOccurrence>();
  const autoReplacementTargets = new Map<string, CharacterOccurrence>();
  /**
   * Native UpdateReplacement (`-Module-.cs` ~16994-17015): a power-replace
   * with no target targets the power its LOSE names (FindRulesElement after
   * the ':') when that power is in its replace list, and PowerReplaceCategory
   * (~17110) then Chooses the power its GAIN names (Choose checks only
   * source ownership). So "GAIN:LOSE" naming one power each swaps on its
   * own: Skald Training trades Majestic Word for Skald's Aura, a binder's
   * Level 13 Gloom Pact Encounter Power its level-1 pact power. The swap is
   * generated, never stored (a legacy save holds no target either); a saved
   * pick in the slot wins. A LOSE that is a category ("utility,6+") or a
   * GAIN starting with `$` stays the player's choice.
   *
   * D105: native CheckReplaceElem (~16765) also keeps a power another
   * power-replace gained out of the list, so the binder's Level 27 Gloom
   * Pact Encounter Power ("ID_FMP_POWER_13911:ID_FMP_POWER_13908") never
   * finds the Haunting Shadow its level-13 swap gave. Heroes of Shadow's
   * binder progression says the level-27 power "replaces the encounter
   * attack power you gained at 13th level", and a LOSE naming that one
   * power can mean nothing else, so the automatic swap may take it.
   */
  /**
   * Native CheckHybridPower (CheckReplaceElem ~16838) also builds a
   * power-replace's list, and UpdateReplacement targets the LOSE power only
   * from that list: a hybrid never automatically gives up its class's only
   * power of that Power Type and Power Usage. The list is then empty, so the
   * replacement is not incomplete either (~16217 needs a non-empty list).
   * Checked against what the pass holds at the swap's level without the
   * swap's own gain (native builds the list before choosing it) and with
   * the records' own fields: `modify` overlays are not collected yet.
   */
  const autoTargetHybridReplaceable = (
    target: CharacterOccurrence,
    swapId: string,
    level: number,
    active: readonly CharacterOccurrence[],
  ): boolean => {
    const find = (nameOrId: string, type?: string) =>
      index.find(nameOrId, type);
    const lost = index.get(target.definitionId);
    const passHybrid = nativeHybridClasses(
      active.flatMap((occurrence) => {
        const entity = index.get(occurrence.definitionId);
        return entity === undefined ? [] : [entity];
      }),
      find,
    );
    if (passHybrid === undefined || lost === undefined) return true;
    const held = active.flatMap((occurrence) => {
      if (
        occurrence.id === swapId ||
        occurrence.acquiredLevel > level ||
        displacedIds.has(occurrence.id) ||
        chosenBySpellbook(occurrence)
      )
        return [];
      const entity = index.get(occurrence.definitionId);
      return entity !== undefined && key(entity.type) === "power"
        ? [entity]
        : [];
    });
    return hybridPowerReplaceable(passHybrid, lost, held, find);
  };
  const autoPowerReplacement = (
    provider: CharacterOccurrence,
    rule: ReplaceRule,
    active: readonly CharacterOccurrence[],
    context: ExpressionContext,
  ): CharacterOccurrence | undefined => {
    if (rule.powerReplace === undefined) return undefined;
    const { gain, lose } = splitPowerReplace(rule.powerReplace);
    if (gain.startsWith("$") || lose.length === 0) return undefined;
    if (
      saved.some(
        (candidate) =>
          candidate.parentId === provider.id &&
          candidate.ruleOrdinal === rule.source.ordinal,
      )
    )
      return undefined;
    const gained = powerReplaceNamed(gain);
    const lost = powerReplaceNamed(lose);
    if (gained === undefined || lost === undefined) return undefined;
    const id = `${provider.id}:power-replace:${rule.source.ordinal}`;
    const level = Math.max(provider.acquiredLevel, rule.source.level.minimum);
    const byId = new Map(active.map((candidate) => [candidate.id, candidate]));
    // Once displaced, the target is out of `active`; it stays the target
    // while whatever holds it still does.
    const known = autoReplacementTargets.get(id);
    const target =
      known !== undefined &&
      (byId.has(known.id) || activeProviderRule(known, active, context))
        ? known
        : active.find(
            (candidate) =>
              key(candidate.definitionId) === key(lost.id) &&
              candidate.kind !== "root" &&
              candidate.kind !== "inventory" &&
              candidate.acquiredLevel <= level,
          );
    if (
      target === undefined ||
      !autoTargetHybridReplaceable(target, id, level, active)
    )
      return undefined;
    const swap: CharacterOccurrence = {
      id,
      definitionId: gained.id,
      acquiredLevel: level,
      parentId: provider.id,
      ruleOrdinal: rule.source.ordinal,
      choiceIndex: 0,
      kind: "choice",
      replacesId: target.id,
    };
    autoReplacementTargets.set(id, target);
    autoReplacements.set(id, swap);
    return swap;
  };

  for (iterations = 1; iterations <= 30; iterations += 1) {
    const before = occurrences.map((occurrence) => occurrence.id).join("\0");
    const preliminaryContext = expressionContextFor(occurrences);
    displacedIds = displacedBy(occurrences, preliminaryContext);
    const restored = reactivatableSaved.filter(
      (occurrence) =>
        !displacedIds.has(occurrence.id) &&
        !occurrences.some((candidate) => candidate.id === occurrence.id) &&
        activeProviderRule(occurrence, occurrences, preliminaryContext) &&
        !deferredHybridGrant(occurrence, occurrences, preliminaryContext),
    );
    if (restored.length > 0) occurrences = [...occurrences, ...restored];
    const context = expressionContextFor(occurrences);
    const additions: CharacterOccurrence[] = [];
    const dropped = new Set<string>();
    const namedDrops: { readonly name?: string; readonly type?: string }[] = [];
    // Native VerifyDrop unlinks a named select's slot element, so the slot
    // is no longer an active choice (Level 19 Cavalier Daily Power drops
    // the level-5 daily select).
    const droppedSlots = new Set<string>();
    droppedSelectSlots = droppedSlots;
    for (const occurrence of occurrences)
      if (
        displacedIds.has(occurrence.id) ||
        !activeProviderRule(occurrence, occurrences, context) ||
        deferredHybridGrant(occurrence, occurrences, context)
      )
        dropped.add(occurrence.id);
    // What a grant checks it would not duplicate, indexed once per pass.
    const passIds = new Set(occurrences.map(({ id }) => id));
    const passDefinitionKeys = new Set(
      occurrences.map(({ definitionId }) => key(definitionId)),
    );
    const passGrantSlots = new Set(
      occurrences.flatMap((candidate) =>
        candidate.kind === "grant" && candidate.parentId !== undefined
          ? [`${candidate.parentId}\0${candidate.ruleOrdinal}`]
          : [],
      ),
    );
    // A grant a live replacement displaced (a granted at-will a Paragon
    // Multiclassing swap traded away) stays given up: it is not granted
    // again, under its saved or generated ID.
    const displacedGrantSlots = new Set(
      saved.flatMap((candidate) =>
        candidate.kind === "grant" &&
        candidate.parentId !== undefined &&
        displacedIds.has(candidate.id)
          ? [`${candidate.parentId}\0${candidate.ruleOrdinal}`]
          : [],
      ),
    );
    for (const occurrence of occurrences) {
      const entity = index.get(occurrence.definitionId);
      if (entity === undefined) continue;
      for (const rule of parseRules(entity.id, entity.rules)) {
        if (
          !activeAt(rule, input.level) ||
          !ruleRequiresMet(rule.requires, occurrence, occurrences, context)
        )
          continue;
        if (rule.kind === "grant") {
          const target = grantTarget(rule, occurrences);
          if (target === null) continue;
          if (target === undefined) {
            diagnostics.push({
              severity: "error",
              code: "grant.missing-target",
              message: `${entity.name} grants missing ${rule.type ?? "record"} ${rule.name}`,
              occurrenceId: occurrence.id,
              ruleOrdinal: rule.source.ordinal,
            });
            continue;
          }
          if (hybridGrantDeferred(occurrence, target, occurrences, context))
            continue;
          const id = `${occurrence.id}:grant:${rule.source.ordinal}`;
          if (
            !passIds.has(id) &&
            !displacedIds.has(id) &&
            !passDefinitionKeys.has(key(target.id)) &&
            !passGrantSlots.has(`${occurrence.id}\0${rule.source.ordinal}`) &&
            !displacedGrantSlots.has(`${occurrence.id}\0${rule.source.ordinal}`)
          )
            additions.push({
              id,
              definitionId: target.id,
              acquiredLevel: Math.max(
                occurrence.acquiredLevel,
                rule.source.level.minimum,
              ),
              parentId: occurrence.id,
              ruleOrdinal: rule.source.ordinal,
              kind: "grant",
            });
        } else if (rule.kind === "drop") {
          if (rule.select !== undefined) {
            for (const selectProvider of occurrences) {
              const selectEntity = index.get(selectProvider.definitionId);
              if (selectEntity === undefined) continue;
              for (const selectRule of parseRules(
                selectEntity.id,
                selectEntity.rules,
              )) {
                if (
                  selectRule.kind !== "select" ||
                  key(selectRule.name ?? "") !== key(rule.select) ||
                  !activeAt(selectRule, input.level)
                )
                  continue;
                for (
                  let choiceIndex = 0;
                  choiceIndex < selectSlotCount(selectRule, selectProvider);
                  choiceIndex += 1
                ) {
                  droppedSlots.add(
                    `${selectProvider.id}:${selectRule.source.ordinal}:${choiceIndex}`,
                  );
                  const selected = saved.find(
                    (candidate) =>
                      candidate.parentId === selectProvider.id &&
                      candidate.ruleOrdinal === selectRule.source.ordinal &&
                      (candidate.choiceIndex ?? 0) === choiceIndex,
                  );
                  if (selected === undefined) continue;
                  const active = occurrences.find(
                    (candidate) =>
                      candidate.id === selected.id ||
                      replacementIncludes(candidate, selected.id),
                  );
                  if (active !== undefined) dropped.add(active.id);
                }
              }
            }
            continue;
          }
          namedDrops.push(rule);
          for (const candidate of occurrences)
            if (droppedBy(rule, candidate)) dropped.add(candidate.id);
        } else if (
          rule.kind === "select" &&
          (rule.defaultId !== undefined ||
            onlyCandidates(rule, occurrence) !== undefined)
        ) {
          // A rule default, or (D129) the only records a required select
          // can take: filled unsaved, stored only when the player changes it.
          const only =
            rule.defaultId === undefined
              ? onlyCandidates(rule, occurrence)
              : undefined;
          const target =
            rule.defaultId === undefined
              ? undefined
              : index.find(rule.defaultId, rule.type);
          if (
            only === undefined &&
            (target === undefined || !isSourceEntitled(target))
          )
            continue;
          const fillTag = only === undefined ? "default" : "only";
          for (
            let choiceIndex = 0;
            choiceIndex < selectSlotCount(rule, occurrence);
            choiceIndex += 1
          ) {
            const direct = saved.find(
              (candidate) =>
                candidate.parentId === occurrence.id &&
                candidate.ruleOrdinal === rule.source.ordinal &&
                (candidate.choiceIndex ?? 0) === choiceIndex,
            );
            const defaultId = `${occurrence.id}:${fillTag}:${rule.source.ordinal}:${choiceIndex}`;
            if (
              displacedIds.has(defaultId) ||
              occurrences.some(
                (candidate) =>
                  (candidate.parentId === occurrence.id &&
                    candidate.ruleOrdinal === rule.source.ordinal &&
                    (candidate.choiceIndex ?? 0) === choiceIndex) ||
                  (direct !== undefined &&
                    replacementIncludes(candidate, direct.id)),
              )
            )
              continue;
            const fill =
              target ??
              only?.find(
                (candidate) =>
                  ![...occurrences, ...additions].some(
                    (sibling) =>
                      sibling.parentId === occurrence.id &&
                      sibling.ruleOrdinal === rule.source.ordinal &&
                      key(sibling.definitionId) === key(candidate.id),
                  ),
              );
            if (fill === undefined) continue;
            additions.push({
              id: defaultId,
              definitionId: fill.id,
              acquiredLevel: Math.max(
                occurrence.acquiredLevel,
                rule.source.level.minimum,
              ),
              parentId: occurrence.id,
              ruleOrdinal: rule.source.ordinal,
              choiceIndex,
              kind: "choice",
            });
          }
        } else if (rule.kind === "replace" && rule.powerReplace !== undefined) {
          const swap = autoPowerReplacement(
            occurrence,
            rule,
            occurrences,
            context,
          );
          const swapId = `${occurrence.id}:power-replace:${rule.source.ordinal}`;
          if (swap === undefined) {
            autoReplacementTargets.delete(swapId);
            autoReplacements.delete(swapId);
            if (passIds.has(swapId)) dropped.add(swapId);
          }
          // A later swap that took this one's gain keeps it given up.
          else if (!passIds.has(swap.id) && !displacedIds.has(swap.id))
            additions.push(swap);
        }
        if (rule.kind === "select" && !rule.existing) {
          for (
            let choiceIndex = 0;
            choiceIndex < selectSlotCount(rule, occurrence);
            choiceIndex += 1
          ) {
            const direct = saved.find(
              (candidate) =>
                candidate.parentId === occurrence.id &&
                candidate.ruleOrdinal === rule.source.ordinal &&
                (candidate.choiceIndex ?? 0) === choiceIndex,
            );
            const selected = occurrences.find(
              (candidate) =>
                (candidate.parentId === occurrence.id &&
                  candidate.ruleOrdinal === rule.source.ordinal &&
                  (candidate.choiceIndex ?? 0) === choiceIndex) ||
                (direct !== undefined &&
                  replacementIncludes(candidate, direct.id)),
            );
            if (selected === undefined) continue;
            const selectedDefinition = index.get(selected.definitionId);
            if (
              selectedDefinition === undefined ||
              key(selectedDefinition.name) === key(defaultName(rule) ?? "")
            )
              continue;
            const equivalent = passThroughDefinition(selectedDefinition);
            const choiceLevel = Math.max(
              occurrence.acquiredLevel,
              rule.source.level.minimum,
            );
            const selectedKey = key(selectedDefinition.id);
            const equivalentKey =
              equivalent === selectedDefinition
                ? undefined
                : key(equivalent.id);
            // An occurrence this pass already drops (its provider rule's
            // requires failed) is not "previous": Master Trickster's
            // `grant Ghost Sound requires="!Ghost Sound"` lapses when
            // Arcanist Cantrips selects Ghost Sound, and native
            // CheckPrevious → AlreadyHas then keeps the selection instead
            // of emptying the slot too.
            const duplicate = occurrences.some((candidate) => {
              // The cheap definition match first; the ancestry walk last.
              const candidateKey = key(candidate.definitionId);
              return (
                (candidateKey === selectedKey ||
                  candidateKey === equivalentKey) &&
                candidate.id !== selected.id &&
                !dropped.has(candidate.id) &&
                candidate.acquiredLevel <= choiceLevel &&
                !isDescendantOf(candidate, selected.id)
              );
            });
            if (duplicate) dropped.add(selected.id);
          }
        }
      }
    }
    for (const candidate of occurrences)
      if ([...dropped].some((id) => isDescendantOf(candidate, id)))
        dropped.add(candidate.id);
    occurrences = [
      ...occurrences.filter((occurrence) => !dropped.has(occurrence.id)),
      // A drop also suppresses a grant of what it drops; otherwise the
      // grant re-adds it every other pass (Born of Shadow drops the Fey
      // Origin its race grants).
      ...additions.filter(
        (addition) => !namedDrops.some((drop) => droppedBy(drop, addition)),
      ),
    ];
    const after = occurrences.map((occurrence) => occurrence.id).join("\0");
    if (before === after) {
      converged = true;
      break;
    }
  }
  if (!converged)
    diagnostics.push({
      severity: "error",
      code: "engine.non-convergent",
      message: "Rule topology did not converge within 30 iterations.",
    });
  /** An automatic power-replace swap that is held, or that a later swap
   *  traded away. */
  const liveAutoReplacement = (swap: CharacterOccurrence): boolean =>
    displacedIds.has(swap.id) || occurrences.some(({ id }) => id === swap.id);
  // A saved child with a provider but no rule position is one the projection
  // found no current slot for (content changed since it was saved). It stays
  // owned and preserved; say so rather than let it pass unnoticed.
  for (const occurrence of input.occurrences) {
    if (
      occurrence.kind !== "choice" ||
      occurrence.parentId === undefined ||
      occurrence.ruleOrdinal !== undefined
    )
      continue;
    const definition = index.get(occurrence.definitionId);
    const parent = saved.find(({ id }) => id === occurrence.parentId);
    const provider =
      parent === undefined ? undefined : index.get(parent.definitionId);
    if (definition === undefined || provider === undefined) continue;
    diagnostics.push({
      severity: "warning",
      code: "occurrence.unslotted",
      message: `${definition.name} is saved under ${provider.name}, which no longer grants it and has no free ${definition.type} choice to hold it.`,
      occurrenceId: occurrence.id,
    });
  }
  const ownedDefinitions = occurrences.flatMap((occurrence) => {
    const definition = index.get(occurrence.definitionId);
    if (definition !== undefined) return [definition];
    diagnostics.push({
      severity: "error",
      code: "occurrence.missing-definition",
      message: `Missing content definition ${occurrence.definitionId}`,
      occurrenceId: occurrence.id,
    });
    return [];
  });
  const memberships = new Map<
    string,
    {
      definitionId: string;
      occurrenceIds: string[];
      providerOccurrenceIds: string[];
    }
  >();
  for (const occurrence of occurrences) {
    const definitionKey = key(occurrence.definitionId);
    const membership = memberships.get(definitionKey) ?? {
      definitionId: occurrence.definitionId,
      occurrenceIds: [],
      providerOccurrenceIds: [],
    };
    membership.occurrenceIds.push(occurrence.id);
    if (
      occurrence.parentId !== undefined &&
      !membership.providerOccurrenceIds.includes(occurrence.parentId)
    )
      membership.providerOccurrenceIds.push(occurrence.parentId);
    memberships.set(definitionKey, membership);
    const definition = index.get(occurrence.definitionId);
    if (definition !== undefined && !isEntitledBySource(definition))
      diagnostics.push({
        severity: "error",
        code: "occurrence.source-unentitled",
        message: `${definition.name} is not included in the configured source entitlements.`,
        occurrenceId: occurrence.id,
      });
    // A holding's restricted item is reported on the holding, below.
    if (
      definition !== undefined &&
      occurrence.kind !== "inventory" &&
      isCampaignRestricted(definition)
    )
      diagnostics.push({
        severity: "warning",
        code: "occurrence.campaign-restricted",
        message: `${definition.name} is not used in this campaign.`,
        occurrenceId: occurrence.id,
      });
  }
  const ownedIds = new Set(ownedDefinitions.map((entity) => key(entity.id)));
  const expressionContext: ExpressionContext = {
    owned: ownedDefinitions,
    level: input.level,
    dynamicCategories: dynamicCategories(ownedDefinitions, occurrences, index),
    categoryAliases: index.categoryAliases,
    categoryValuesFor: (entity) => index.categoryValues(entity),
  };
  // Active-definition membership is intentionally collapsed by definition,
  // but every active grant provider remains an owner of its rule occurrence.
  // This preserves the native distinction even where the modern evaluator has
  // already deduplicated a generated grant from the occurrence projection.
  for (const provider of occurrences) {
    const providerDefinition = index.get(provider.definitionId);
    if (providerDefinition === undefined) continue;
    for (const rule of parseRules(
      providerDefinition.id,
      providerDefinition.rules,
    )) {
      if (
        rule.kind !== "grant" ||
        !activeAt(rule, input.level) ||
        !ruleRequiresMet(
          rule.requires,
          provider,
          occurrences,
          expressionContext,
        )
      )
        continue;
      const target = grantTarget(rule, occurrences);
      if (target === undefined || target === null) continue;
      const membership = memberships.get(key(target.id));
      if (
        membership !== undefined &&
        !membership.providerOccurrenceIds.includes(provider.id)
      )
        membership.providerOccurrenceIds.push(provider.id);
    }
  }
  const activeDefinitions: ActiveDefinitionMembership[] = [
    ...memberships.values(),
  ];
  const selectedTheme = ownedDefinitions.find(
    (definition) => key(definition.type) === "theme",
  );
  const themeClassValues =
    selectedTheme === undefined
      ? []
      : [selectedTheme.id, selectedTheme.name, ...selectedTheme.categories].map(
          key,
        );
  const powersAsClassEntries = powersAsClassCategoryValues(
    occurrences,
    index,
    input,
    (rule, occurrence) =>
      activeAt(rule, input.level) &&
      ruleRequiresMet(
        rule.requires,
        occurrence,
        occurrences,
        expressionContext,
      ),
  );
  const overlays: FieldOverlay[] = [];
  const slotContext = legacyLootSlotContext(ownedDefinitions);
  const equipment = equippedState(
    currentInput,
    index,
    overlays,
    slotContext,
    new Set(
      ownedDefinitions
        .filter((definition) => key(definition.type) === "proficiency")
        .map((definition) => key(definition.name)),
    ),
  );
  const stats = new StatAccumulator(equipment);
  for (const [ability, value] of Object.entries(input.baseAbilities))
    stats.add({
      id: `base:${ability}`,
      stat: ability,
      value: String(value),
      providerId: "base-abilities",
      providerName: "Base ability score",
    });
  // Native GroupSetCounts: a group set's party pieces join its Set Count.
  for (const set of itemSets.itemSets)
    if (set.partyPieces !== undefined)
      stats.add({
        id: `item-set:${set.setId}`,
        stat: `${set.setId} Set Count`,
        value: String(set.partyPieces),
        providerId: set.setId,
        providerName: index.get(set.setId)?.name ?? set.setId,
      });
  for (const occurrence of occurrences) {
    if (index.get(occurrence.definitionId) !== undefined) continue;
    const target = occurrence.definitionId.match(
      /^ID_INTERNAL_FEAT_FOCUSED_EXPERTISE_\((.+)\)$/i,
    )?.[1];
    if (target === undefined) continue;
    const weaponName = target.replaceAll("_", " ");
    const weapon = index.find(weaponName, "Weapon");
    if (weapon === undefined) continue;
    // The save's own Stat names the weapon ("Monk Unarmed Strike:attack"),
    // so the bonus follows that weapon, not its group: the Unarmed row
    // (whose base is the Unarmed attack record, also "Unarmed group") does
    // not get it.
    stats.add({
      id: `${occurrence.id}:legacy-focused-expertise`,
      stat: `${weapon.name}:attack`,
      value: String(1 + Math.floor((Math.max(1, input.level) - 1) / 10)),
      bonusType: "Feat",
      providerId: occurrence.id,
      providerName: `Focused Expertise (${weapon.name})`,
    });
  }
  let choices: EvaluatedChoice[] = [];
  const suggestions: EvaluatedCharacter["suggestions"][number][] = [];
  const text = { ...(input.textStrings ?? {}) };
  const textContributions: EvaluatedTextContribution[] = [];
  const candidateCache = new Map<string, CandidateDecision[]>();
  const categoryCache = new Map<
    string,
    ReturnType<typeof parseCategoryExpression>
  >();
  const categoryTermsCache = new Map<string, readonly string[]>();
  const candidateDetailLevels =
    input.candidateDetailLevels === undefined
      ? undefined
      : new Set(input.candidateDetailLevels);
  const candidateDetailReplacementChoiceIds = new Set(
    input.candidateDetailReplacementChoiceIds ?? [],
  );
  const universalSkillIds = new Set<string>();
  /** Skill ID -> the definitions whose modifies make it a class skill. */
  const universalSkillSources = new Map<string, Set<string>>();
  for (const occurrence of occurrences) {
    const provider = index.get(occurrence.definitionId);
    if (provider === undefined) continue;
    for (const rule of parseRules(provider.id, provider.rules)) {
      if (
        rule.kind !== "modify" ||
        key(rule.field) !== "universalclassskill" ||
        key(rule.value ?? "") !== "true" ||
        !activeAt(rule, input.level) ||
        !ruleRequiresMet(
          rule.requires,
          occurrence,
          occurrences,
          expressionContext,
        )
      )
        continue;
      for (const candidate of index.type(rule.type ?? "Skill Training"))
        if (
          rule.name === undefined ||
          key(candidate.name) === key(rule.name) ||
          key(candidate.id) === key(rule.name)
        ) {
          universalSkillIds.add(key(candidate.id));
          const sources =
            universalSkillSources.get(key(candidate.id)) ?? new Set<string>();
          sources.add(provider.id);
          universalSkillSources.set(key(candidate.id), sources);
        }
    }
  }

  // A choice whose only effect is to make skills class skills (a
  // background's "X class skill" benefit) does nothing when each skill
  // already is one: a skill of the character's class or hybrid class (its
  // categories name the class, its `_ParentClass` or a hybrid's
  // `_BaseClass`, as native CategoryMatch reads the class list), or one
  // another element already makes a universal class skill (Sly Words'
  // Bluff). Legacy offers it as an ordinary legal pick (BackgroundPage
  // lists every legal Background Choice); the builder marks it
  // already-class-skill instead, naming the class or element in
  // `classSkillOf` (D127). A candidate with any other rule (a skill bonus, a
  // language) still has an effect and is never marked.
  const classSkillValues = new Set([
    ...(expressionContext.dynamicCategories?.$$CLASS ?? []),
    ...(expressionContext.dynamicCategories?.$$HYBRID ?? []),
  ]);
  const classSkillClasses = ownedDefinitions.flatMap((entity) => {
    const type = key(entity.type);
    if (type !== "class" && type !== "hybrid class") return [];
    const base = [field(entity, "_ParentClass"), field(entity, "_BaseClass")]
      .map((value) => value?.trim())
      .filter((value): value is string => Boolean(value))
      .map((value) => index.get(value) ?? index.find(value));
    return [
      {
        id: entity.id,
        values: new Set(
          [entity, ...base]
            .filter((value): value is ContentEntity => value !== undefined)
            .map((value) => key(value.id)),
        ),
      },
    ];
  });
  const existingClassSkillSources = (
    candidate: ContentEntity,
  ): readonly string[] | undefined => {
    if (key(candidate.type) !== "background choice") return undefined;
    const rules = parseRules(candidate.id, candidate.rules);
    const grants = rules.flatMap((rule) =>
      rule.kind === "modify" &&
      key(rule.field) === "universalclassskill" &&
      key(rule.value ?? "") === "true"
        ? [rule]
        : [],
    );
    if (grants.length === 0 || grants.length !== rules.length) return undefined;
    const sources = new Set<string>();
    for (const rule of grants) {
      const skill =
        rule.name === undefined
          ? undefined
          : index.find(rule.name, rule.type ?? "Skill Training");
      if (skill === undefined) return undefined;
      const categories = skill.categories.map(key);
      const classes = classSkillClasses.filter(({ values }) =>
        categories.some((category) => values.has(category)),
      );
      // Another element's modify counts; the candidate's own (its saved
      // pick) does not.
      const universal = [
        ...(universalSkillSources.get(key(skill.id)) ?? []),
      ].filter((id) => key(id) !== key(candidate.id));
      if (
        classes.length === 0 &&
        universal.length === 0 &&
        !categories.some((category) => classSkillValues.has(category)) &&
        (field(skill, "UniversalClassSkill")?.length ?? 0) === 0
      )
        return undefined;
      for (const { id } of classes) sources.add(id);
      for (const id of universal) sources.add(id);
    }
    return [...sources];
  };

  /** Saved replacement picks whose provider rule is dormant (never held). */
  const dormantReplacementIds = new Set(
    savedReplacements
      .filter(
        (replacement) =>
          !activeProviderRule(replacement, occurrences, expressionContext),
      )
      .map(({ id }) => id),
  );
  /**
   * A replacement slot at `level` (a retraining or power swap), resolved on
   * its own even inside a chain of swaps: its selection is its own saved
   * pick, even when a later swap traded that pick away, and it can trade what
   * the character held at that level. Native BuildReplaceList walks the
   * elements present at the choice's level (ElemAtLevel) and re-adds the
   * choice's own current target (AddReplaceChoice), so a level-15 swap of
   * Bristling Defense still lists Bristling Defense after a level-19 swap
   * trades its Hurricane Strike away. Another slot's replacement at the same
   * or an earlier level has displaced its target by then; a later one, or one
   * whose provider rule is dormant, hasn't.
   */
  const replacementSlot = (
    provider: CharacterOccurrence,
    ruleOrdinal: number,
    level: number,
  ): {
    readonly selected: CharacterOccurrence | undefined;
    readonly held: (candidate: CharacterOccurrence) => boolean;
    /** Held at `level` but traded away by a later replacement since. */
    readonly heldThenReplaced: readonly CharacterOccurrence[];
  } => {
    const isPick = (candidate: CharacterOccurrence): boolean =>
      candidate.parentId === provider.id &&
      candidate.ruleOrdinal === ruleOrdinal &&
      candidate.replacesId !== undefined;
    // A saved pick, else the slot's automatic power-replace swap (held, or
    // traded away by a later swap like a saved pick).
    const selected =
      saved.find(isPick) ??
      [...autoReplacements.values()].find(
        (candidate) => isPick(candidate) && liveAutoReplacement(candidate),
      );
    const displaced = displacedBy(
      occurrences,
      expressionContext,
      (replacement) =>
        replacement.acquiredLevel <= level && replacement.id !== selected?.id,
    );
    const held = (candidate: CharacterOccurrence): boolean =>
      candidate.id === selected?.replacesId ||
      (!displaced.has(candidate.id) &&
        !dormantReplacementIds.has(candidate.id));
    return {
      selected,
      held,
      heldThenReplaced: saved.filter(
        (candidate) =>
          displacedIds.has(candidate.id) &&
          candidate.acquiredLevel <= level &&
          held(candidate),
      ),
    };
  };

  const occurrencesByDefinition = new Map<string, CharacterOccurrence[]>();
  for (const occurrence of occurrences) {
    const definitionKey = key(occurrence.definitionId);
    occurrencesByDefinition.set(definitionKey, [
      ...(occurrencesByDefinition.get(definitionKey) ?? []),
      occurrence,
    ]);
  }
  /**
   * Whether choosing `definition` in a slot at `choiceLevel` would duplicate
   * an occurrence owned by then. Mirrors the topology pass's duplicate drop:
   * the slot's own selection and its descendants don't count.
   */
  const ownedElsewhere = (
    definition: ContentEntity,
    equivalent: ContentEntity,
    choiceLevel: number,
    excludedIds: readonly string[],
    alsoOwned: readonly CharacterOccurrence[] = [],
  ): boolean =>
    [definition, ...(equivalent === definition ? [] : [equivalent])].some(
      (entity) =>
        [
          ...(occurrencesByDefinition.get(key(entity.id)) ?? []),
          ...alsoOwned.filter(
            (owned) => key(owned.definitionId) === key(entity.id),
          ),
        ].some(
          (owned) =>
            owned.acquiredLevel <= choiceLevel &&
            excludedIds.every(
              (id) => owned.id !== id && !isDescendantOf(owned, id),
            ),
        ),
    );
  /** A gain candidate already owned is marked like a select's (native
   * UpdateArrays runs for a replacement's gain list too), counting what was
   * held then but traded away by a later replacement. */
  const markOwned = (
    candidate: CandidateDecision,
    choiceLevel: number,
    excludedIds: readonly string[],
    alsoOwned: readonly CharacterOccurrence[] = [],
  ): CandidateDecision => {
    const definition = index.get(candidate.definitionId);
    return definition !== undefined &&
      !candidate.reasons.includes("self") &&
      ownedElsewhere(
        definition,
        passThroughDefinition(definition),
        choiceLevel,
        excludedIds,
        alsoOwned,
      )
      ? {
          ...candidate,
          eligible: false,
          rulesLegal: false,
          reasons: [...candidate.reasons, "owned"],
        }
      : candidate;
  };
  /**
   * A retraining or swap target's offered gains: never the lost element
   * itself (retraining X into X changes nothing) and, in a
   * presentation-scoped evaluation, only what the gain select's category
   * admits, as for an ordinary choice (the editor never shows another,
   * `isCandidateVisible`). Listing every record of the type for each target,
   * each with its own prerequisite checks, made a level-30 sorcerer's
   * retraining list 34 targets x 10,668 powers (43 MB). The slot's saved
   * gain stays listed whatever its category, so its diagnostics and the
   * editor's selected row still find it.
   */
  const offeredReplacementGain = (
    decision: CandidateDecision,
    lostDefinitionId: string,
    savedGain: ContentEntity | undefined,
  ): boolean =>
    key(decision.definitionId) !== key(lostDefinitionId) &&
    (candidateDetailLevels === undefined ||
      !decision.reasons.includes("category") ||
      (savedGain !== undefined &&
        key(decision.definitionId) === key(savedGain.id)));
  // The legacy engine treats the selected theme as a class category for
  // power choices only. This is what permits a theme attack such as Sly
  // Gambit to occupy the ordinary level-7 class encounter-power slot.
  // Native CategoryMatch::Matches likewise lets a Power match `$$CLASS` (and
  // fail `$$NOT_CLASS`) through the PowersAsClass class (CategoryOpt::Build).
  /** How many PowersAsClass values count at a choice level (a cache key). */
  const powersAsClassCount = (level: number): number =>
    powersAsClassEntries.filter((entry) => entry.level <= level).length;
  const powerCategoryContexts = new WeakMap<
    ExpressionContext,
    Map<number, ExpressionContext>
  >();
  const powerCategoryContext = (
    base: ExpressionContext,
    level: number,
  ): ExpressionContext => {
    const count = powersAsClassCount(level);
    if (themeClassValues.length === 0 && count === 0) return base;
    const byCount = powerCategoryContexts.get(base) ?? new Map();
    powerCategoryContexts.set(base, byCount);
    const cached = byCount.get(count);
    if (cached !== undefined) return cached;
    const powerClassValues = [
      ...themeClassValues,
      ...powersAsClassEntries
        .filter((entry) => entry.level <= level)
        .flatMap((entry) => entry.values),
    ];
    const context: ExpressionContext = {
      ...base,
      dynamicCategories: {
        ...base.dynamicCategories,
        $$CLASS: new Set([
          ...(base.dynamicCategories?.$$CLASS ?? []),
          ...powerClassValues,
        ]),
        $$NOT_CLASS: new Set([
          ...(base.dynamicCategories?.$$NOT_CLASS ?? []),
          ...powerClassValues,
        ]),
      },
      ...(themeClassValues.length === 0
        ? {}
        : {
            categoryValuesFor: (entity: ContentEntity) =>
              new Set([
                ...index.categoryValues(entity),
                ...[field(entity, "Class"), field(entity, "_ThemePower")]
                  .filter((value): value is string => value !== undefined)
                  .map(key),
              ]),
          }),
    };
    byCount.set(count, context);
    return context;
  };
  /**
   * A candidate's decision for a select. `baseContext` replaces the
   * character's categories: a hybrid slot DisallowClass limits to one class
   * checks the category without the other.
   */
  const candidateFor = (
    rule: SelectRule,
    provider: CharacterOccurrence,
    candidate: ContentEntity,
    level: number = input.level,
    baseContext: ExpressionContext = expressionContext,
  ): CandidateDecision => {
    const reasons: string[] = [];
    if (key(candidate.id) === key(provider.definitionId)) reasons.push("self");
    if (rule.category !== undefined) {
      const category =
        categoryCache.get(rule.category) ??
        parseCategoryExpression(rule.category);
      categoryCache.set(rule.category, category);
      const candidateContext =
        key(candidate.type) !== "power"
          ? baseContext
          : powerCategoryContext(baseContext, level);
      let match = matchesCategory(candidate, category, candidateContext);
      const terms =
        categoryTermsCache.get(rule.category) ??
        category.groups.flatMap((group) =>
          group.alternatives.map((term) => term.value),
        );
      categoryTermsCache.set(rule.category, terms);
      // Native CategoryMatch.Matches (Module.decoded.cs ~31125-31240) checks
      // IsUniversalSkill against each of the character's classes for
      // $$CLASS/$$NOT_CLASS (so a universal skill is a class skill, and never
      // "not a class skill"), accepts it outright for $$HYBRID, and against
      // each literal Class term.
      if (isUniversalSkill(candidate, universalSkillIds)) {
        const prefix = category.dynamicPrefix?.toLocaleUpperCase();
        if (prefix === "$$NOT_CLASS") match = false;
        else if (prefix === "$$HYBRID") match = true;
        else {
          if (prefix === "$$CLASS")
            match ||= matchesCategory(
              candidate,
              { groups: category.groups },
              candidateContext,
            );
          match ||= terms.some(
            (term) => key(index.find(term)?.type ?? "") === "class",
          );
        }
      }
      match ||= terms.some((term) =>
        diverseStudyException(candidate, term, ownedIds),
      );
      match ||= seekerException(
        candidate,
        provider.definitionId,
        terms,
        ownedIds,
      );
      match ||= versatileMasterException(
        candidate,
        provider.definitionId,
        ownedIds,
      );
      match ||= isCustomChoiceException(candidate);
      traceCondition("select-category", `${rule.type}|${rule.category}`, match);
      if (!match) reasons.push("category");
    }
    const classSkillOf = existingClassSkillSources(candidate);
    if (classSkillOf !== undefined) reasons.push("already-class-skill");
    const membership = memberships.get(key(candidate.id));
    if (rule.existing && membership === undefined) reasons.push("existing");
    const permission = permissionReasons(candidate);
    const sourceEntitled = permission.length === 0;
    reasons.push(...permission);
    const rulesLegal = !reasons.some(
      (reason) => !PERMISSION_REASONS.has(reason),
    );
    return {
      definitionId: candidate.id,
      eligible: sourceEntitled && rulesLegal,
      sourceEntitled,
      rulesLegal,
      activeDefinition: membership !== undefined,
      activeOccurrenceIds: membership?.occurrenceIds ?? [],
      providerOccurrenceIds: membership?.providerOccurrenceIds ?? [],
      reasons,
      ...(classSkillOf === undefined || classSkillOf.length === 0
        ? {}
        : { classSkillOf }),
    };
  };
  const candidatesFor = (
    rule: SelectRule,
    provider: CharacterOccurrence,
    level: number = input.level,
  ): CandidateDecision[] => {
    const cacheKey = [
      key(rule.type),
      rule.category ?? "",
      provider.definitionId,
      input.level,
      powersAsClassCount(level),
      rule.existing,
    ].join("\0");
    const cached = candidateCache.get(cacheKey);
    if (cached !== undefined) return cached;
    const decisions = index
      .type(rule.type)
      .map((candidate) => candidateFor(rule, provider, candidate, level));
    candidateCache.set(cacheKey, decisions);
    return decisions;
  };
  /**
   * Native ThemePowerRestriction (-Module-.cs ~17410), applied by
   * D20Choice::UpdateArrays to every candidate LoadRulesDatabase flagged
   * `_ThemePower`: in a Power select whose category carries the `$$CLASS`
   * flag (exactly `$$CLASS`, not `$$CLASS_OR_MULTICLASS`) and whose category
   * text names neither "utility" nor "at-will", a theme power is illegal
   * unless the character already holds, at the choice's level, another
   * element matching that category whose `Class` field names one of its
   * classes. A theme power may replace a class encounter or daily power, but
   * never the only one of that category.
   */
  const themePowerRestricted = (
    rule: SelectRule,
    provider: CharacterOccurrence,
    choiceLevel: number,
    selected: CharacterOccurrence | undefined,
  ): boolean => {
    const category = rule.category;
    if (key(rule.type) !== "power" || category === undefined) return false;
    const lower = category.toLocaleLowerCase();
    if (lower.includes("utility") || lower.includes("at-will")) return false;
    if (
      parseCategoryExpression(category).dynamicPrefix?.toLocaleUpperCase() !==
      "$$CLASS"
    )
      return false;
    const classes = expressionContext.dynamicCategories?.$$CLASS;
    return !occurrences.some((owned) => {
      if (
        owned.acquiredLevel > choiceLevel ||
        (selected !== undefined &&
          key(owned.definitionId) === key(selected.definitionId))
      )
        return false;
      const entity = index.get(owned.definitionId);
      const classField =
        entity === undefined ? undefined : field(entity, "Class");
      if (entity === undefined || classField === undefined) return false;
      const ownerClass = index.find(classField, "Class");
      return (
        ownerClass !== undefined &&
        key(ownerClass.type) === "class" &&
        (classes?.has(key(ownerClass.name)) === true ||
          classes?.has(key(ownerClass.id)) === true) &&
        !candidateFor(rule, provider, entity, choiceLevel).reasons.includes(
          "category",
        )
      );
    });
  };
  const findEntity = (nameOrId: string, type?: string) =>
    index.find(nameOrId, type);
  const hybrid = nativeHybridClasses(ownedDefinitions, findEntity);
  const hybridClassContexts = new Map<number, ExpressionContext>();
  /** The categories without one hybrid class: native DisallowClass clears
   *  that class's entry while UpdateArrays checks the candidates. */
  const withoutHybridClass = (
    classes: NativeHybridClasses,
    removed: 0 | 1,
  ): ExpressionContext => {
    const cached = hybridClassContexts.get(removed);
    if (cached !== undefined) return cached;
    const hybridClassId = key(classes.hybridClasses[removed].id);
    const context: ExpressionContext = {
      ...expressionContext,
      dynamicCategories: dynamicCategories(
        ownedDefinitions,
        occurrences.filter(
          (occurrence) => key(occurrence.definitionId) !== hybridClassId,
        ),
        index,
      ),
    };
    hybridClassContexts.set(removed, context);
    return context;
  };
  /**
   * Native `select existing="true" Prepare="X"` (D20Choice BuildReplaceList
   * `-Module-.cs` ~16872 and CheckReplaceElem ~16748; Prepare is rule +1732,
   * `existing` +1729, Category +20). The choice lists only what a select
   * with the same Prepare picked (`prepare-source`: a grant or another kind
   * of pick never qualifies), and none of the Level of a power another
   * `existing` select with the same Prepare and Category already took
   * (`prepare-level`: one prepared power per level). Prepare is a
   * select-only attribute (FillStringField flags 32), so it never applies
   * to a `replace`. No shipped or CBLoader record combines it with
   * `existing` (the wizard's spellbook selects use `spellbook`), so this
   * follows the recovered code alone.
   */
  const preparedPickReasons = (
    rule: SelectRule,
    level: number,
    selected: CharacterOccurrence | undefined,
  ): ((definitionId: string) => readonly string[]) | undefined => {
    const prepare = rule.prepare;
    if (!rule.existing || prepare === undefined) return undefined;
    const sources = new Set<string>();
    const takenLevels = new Set<string>();
    for (const candidate of occurrences) {
      if (candidate.acquiredLevel > level || candidate.id === selected?.id)
        continue;
      const picker = pickingSelect(candidate);
      if (picker?.prepare === undefined || key(picker.prepare) !== key(prepare))
        continue;
      if (!picker.existing) sources.add(key(candidate.definitionId));
      else if (key(picker.category ?? "") === key(rule.category ?? "")) {
        const pickedLevel = index.get(candidate.definitionId);
        const value =
          pickedLevel === undefined ? undefined : field(pickedLevel, "Level");
        if (value !== undefined) takenLevels.add(value.trim());
      }
    }
    return (definitionId) => {
      const entity = index.get(definitionId);
      const value =
        entity === undefined ? undefined : field(entity, "Level")?.trim();
      return [
        ...(sources.has(key(definitionId)) ? [] : ["prepare-source"]),
        ...(value !== undefined && takenLevels.has(value)
          ? ["prepare-level"]
          : []),
      ];
    };
  };
  const heldPowersCache = new Map<string, readonly ContentEntity[]>();
  /** The powers held at `level` (native ElemAtLevel), without
   *  `excludedIds` and spellbook picks. */
  const heldPowersAt = (
    level: number,
    excludedIds: readonly string[],
  ): readonly ContentEntity[] => {
    const cacheKey = [level, ...excludedIds].join("\0");
    const cached = heldPowersCache.get(cacheKey);
    if (cached !== undefined) return cached;
    const displacedThen = displacedBy(
      occurrences,
      expressionContext,
      (replacement) => replacement.acquiredLevel <= level,
    );
    const live = new Set(occurrences.map(({ id }) => id));
    const powers = [
      ...occurrences,
      ...saved.filter(({ id }) => !live.has(id) && displacedIds.has(id)),
    ].flatMap((occurrence) => {
      if (
        occurrence.acquiredLevel > level ||
        displacedThen.has(occurrence.id) ||
        excludedIds.includes(occurrence.id) ||
        chosenBySpellbook(occurrence)
      )
        return [];
      const entity = index.get(occurrence.definitionId);
      return entity !== undefined && key(entity.type) === "power"
        ? [entity]
        : [];
    });
    heldPowersCache.set(cacheKey, powers);
    return powers;
  };
  /** A hybrid power slot whose candidates DisallowClass checks once the
   *  rule pass has collected every `modify` overlay (native
   *  C_RulesElementField reads them). */
  interface HybridSlotRequest {
    readonly slotName: string | undefined;
    readonly level: number;
    readonly excludedIds: readonly string[];
    readonly replacement: boolean;
    readonly rule: SelectRule;
    readonly provider: CharacterOccurrence;
  }
  /** By choice ID, or `<choice ID>\0<replaced occurrence ID>` for a
   *  replacement's gain list. */
  const hybridSlotRequests = new Map<string, HybridSlotRequest>();
  /** Replacements CheckHybridPower limits (not a retraining or power swap),
   *  by choice ID, with the slot's current target (always kept). */
  const hybridReplaceChecks = new Map<
    string,
    { readonly level: number; readonly currentTargetId?: string }
  >();
  /** Power swaps whose at-will targets must be unlocked augmentable powers,
   *  by choice ID, with the slot's current target (always kept). */
  const augmentableSwapChecks = new Map<
    string,
    { readonly currentTargetId?: string }
  >();
  /**
   * Power-replace choices whose GAIN names one power, by choice ID. The feat
   * gives that power ("You swap your majestic word for the skald's aura
   * power"), so the power's own prerequisite (Skald's Aura: "Skald") is not
   * checked; it limits picking the power as a class power. D105: native
   * Chooses it as a choice pick, whose legality reads the prerequisite.
   */
  const namedGainChoiceIds = new Set<string>();
  /** A record field through the character's `modify` overlays. */
  const overlaidField = (
    entity: ContentEntity,
    name: string,
  ): string | undefined => {
    const fields = overlaidFields(entity, overlays);
    const fieldName = Object.keys(fields).find(
      (candidate) => key(candidate) === key(name),
    );
    return fieldName === undefined ? undefined : fields[fieldName];
  };
  /**
   * Native DisallowClass for a hybrid power slot (a select named "Power
   * Encounter 3", or a replacement of a power such a select chose): once one
   * hybrid class holds a power of the slot's kind at that level, the slot's
   * candidates of the other class's category become illegal ("hybrid-class",
   * native "Must choose power from second hybrid class."). A select reads
   * the level its name carries, a replacement its own level.
   */
  const withHybridSlotLimit = (
    request: HybridSlotRequest | undefined,
    candidates: readonly CandidateDecision[],
  ): readonly CandidateDecision[] => {
    const slot =
      request === undefined ? undefined : hybridPowerSlot(request.slotName);
    if (hybrid === undefined || request === undefined || slot === undefined)
      return candidates;
    const removed = disallowedHybridClass(
      hybrid,
      slot,
      heldPowersAt(
        request.replacement ? request.level : slot.level,
        request.excludedIds,
      ),
      findEntity,
      overlaidField,
    );
    if (removed === undefined) return candidates;
    const context = withoutHybridClass(hybrid, removed);
    return candidates.map((candidate) => {
      if (candidate.reasons.includes("category")) return candidate;
      const entity = index.get(candidate.definitionId);
      if (
        entity === undefined ||
        !candidateFor(
          request.rule,
          request.provider,
          entity,
          request.level,
          context,
        ).reasons.includes("category")
      )
        return candidate;
      return {
        ...candidate,
        eligible: false,
        rulesLegal: false,
        reasons: [...candidate.reasons, "hybrid-class"],
      };
    });
  };
  /**
   * Native CheckHybridPower (CheckReplaceElem): a replacement that is not a
   * retraining or power swap may lose a hybrid class's power only while
   * another power of that class, Power Type and Power Usage is held then.
   */
  const hybridReplaceable = (lostId: string, level: number): boolean => {
    const lost = index.get(lostId);
    return (
      hybrid === undefined ||
      lost === undefined ||
      hybridPowerReplaceable(
        hybrid,
        lost,
        heldPowersAt(level, []),
        findEntity,
        overlaidField,
      )
    );
  };
  /** A replace target's entry in its choice's candidates, made illegal by
   *  the reasons it may not be given up for (`targetReasons`). */
  const withTargetReasons = (
    decision: CandidateDecision,
    reasons: readonly string[] | undefined,
  ): CandidateDecision =>
    reasons === undefined || reasons.length === 0
      ? decision
      : {
          ...decision,
          eligible: false,
          rulesLegal: false,
          reasons: [...decision.reasons, ...reasons],
        };
  /** Active grants and rule defaults the build does not store: the
   *  evaluator materializes them, so they are not in `saved`. */
  const unsavedGenerated = occurrences.filter(
    (occurrence) =>
      !savedById.has(occurrence.id) &&
      (occurrence.kind === "grant" || occurrence.kind === "choice"),
  );
  /** Every occurrence a replacement may lose, saved or generated, by ID,
   *  with the powers automatic power-replace swaps gave up. */
  const replaceableById = new Map(
    [
      ...saved,
      ...unsavedGenerated,
      ...[...autoReplacements.values()].flatMap((swap) => {
        const target = autoReplacementTargets.get(swap.id);
        return target !== undefined && liveAutoReplacement(swap)
          ? [swap, target]
          : [];
      }),
    ].map((occurrence) => [occurrence.id, occurrence]),
  );
  const gainedBySwap = (candidate: CharacterOccurrence): boolean =>
    gainedBySwapUnder(candidate, replaceableById.get(candidate.parentId ?? ""));
  /**
   * Native CheckReplaceElem (~16769): no replacement may lose a feat held
   * under a class feature (Bardic Training's or Ritual Casting's Ritual
   * Caster): it is part of the class feature, and PHB p. 28 retrains feats,
   * powers and skills, never class features.
   */
  const classFeatureFeat = (candidate: CharacterOccurrence): boolean => {
    const parent = replaceableById.get(candidate.parentId ?? "");
    return (
      key(index.get(candidate.definitionId)?.type ?? "") === "feat" &&
      parent !== undefined &&
      key(index.get(parent.definitionId)?.type ?? "") === "class feature"
    );
  };
  /**
   * Native CheckReplaceElem (`-Module-.cs` ~16821-16832): a replacement
   * other than a power-replace (rule +1708) may lose an element no choice
   * picked (CharElement [15] 0, a grant) only when it is a multiclass swap
   * whose category's first entry is "At-Will" (Paragon Multiclassing) and
   * the power's Display contains "attack" (stristr): a warlock's granted
   * at-will attack, never a granted utility. A retraining (rule +1704) and
   * a power swap reject granted powers but take a rule default, which a
   * choice picked (choice [24] is the select's `existing` flag, not
   * retraining). PHB p. 209 lets Paragon Multiclassing replace any of your
   * at-will powers.
   */
  const multiclassLosesGranted = (
    rule: ReplaceRule,
    candidate: CharacterOccurrence,
  ): boolean => {
    const lost = index.get(candidate.definitionId);
    return (
      rule.multiclass !== undefined &&
      rule.retrain === undefined &&
      rule.powerReplace === undefined &&
      key(rule.multiclass.split(",")[0] ?? "") === "at-will" &&
      lost !== undefined &&
      /attack/i.test(overlaidField(lost, "Display") ?? "")
    );
  };
  /** A Power select matching `category`, for category checks only. */
  const powerCategoryRule = (
    source: ReplaceRule["source"],
    category: string | undefined,
  ): SelectRule => ({
    kind: "select",
    source,
    type: "Power",
    number: 1,
    ...(category === undefined || category.length === 0 ? {} : { category }),
    optional: false,
    existing: false,
  });
  /**
   * Native `power-replace="GAIN:LOSE"` (D20Choice ChoiceMatch,
   * BuildReplaceList, CheckReplaceElem, PowerReplaceCategory). Any power the
   * character holds at the replacement's level that matches LOSE can be
   * lost, except one gained by another multiclass or power-replace swap; the
   * gain is the one Power named by GAIN (exact name, ID or "Name Power"),
   * held under the swap's provider, not in the lost power's slot. A GAIN
   * starting with `$` (Secrets of Belial's `$$NOT_CLASS`) is instead a
   * choice of a power matching `GAIN,LOSE` of the lost power's level or
   * lower. Native skips its granted-element block for a power-replace
   * (CheckReplaceElem ~16821 tests rule +1708), so a granted power (Skald
   * Training's Majestic Word, a binder's pact power, a tiefling's Infernal
   * Wrath) can be lost as well as a chosen one, saved or generated;
   * CheckHybridPower still applies (`hybridReplaceChecks`).
   */
  const powerReplaceOptions = (
    rule: ReplaceRule & { readonly powerReplace: string },
    provider: CharacterOccurrence,
    level: number,
    slot: ReturnType<typeof replacementSlot>,
    detailed: boolean,
  ): NonNullable<EvaluatedChoice["replacementOptions"]> => {
    const { gain, lose } = splitPowerReplace(rule.powerReplace);
    const loseRule = powerCategoryRule(rule.source, lose);
    const named = gain.startsWith("$") ? undefined : powerReplaceNamed(gain);
    if (!gain.startsWith("$") && named === undefined) return [];
    const excluded = (lost: CharacterOccurrence) => [
      lost.id,
      ...(slot.selected === undefined ? [] : [slot.selected.id]),
    ];
    return [...replaceableById.values()].flatMap((candidate) => {
      const lost = index.get(candidate.definitionId);
      if (
        lost === undefined ||
        key(lost.type) !== "power" ||
        candidate.kind === "root" ||
        candidate.kind === "inventory" ||
        candidate.id === slot.selected?.id ||
        candidate.acquiredLevel > level ||
        !slot.held(candidate) ||
        // The current target stays (an automatic swap may take a swap's
        // gain; see autoPowerReplacement).
        (gainedBySwap(candidate) &&
          candidate.id !== slot.selected?.replacesId) ||
        candidateFor(loseRule, provider, lost, level).reasons.includes(
          "category",
        )
      )
        return [];
      const selectedGain =
        slot.selected?.replacesId === candidate.id
          ? index.get(slot.selected.definitionId)
          : undefined;
      let gains: readonly CandidateDecision[];
      if (named !== undefined)
        gains = [
          candidateFor(
            powerCategoryRule(rule.source, ""),
            provider,
            named,
            level,
          ),
        ];
      else {
        const lostLevel = field(lost, "Level")?.trim();
        const gainRule = powerCategoryRule(
          rule.source,
          [gain, lose, lostLevel].filter((part) => part).join(","),
        );
        gains = detailed
          ? candidatesFor(gainRule, provider, level)
          : selectedGain === undefined
            ? []
            : [candidateFor(gainRule, provider, selectedGain, level)];
      }
      return [
        {
          replacesOccurrenceId: candidate.id,
          definitionId: candidate.definitionId,
          candidates: gains
            .filter((decision) =>
              offeredReplacementGain(
                decision,
                candidate.definitionId,
                selectedGain,
              ),
            )
            .map((decision) =>
              markOwned(
                decision,
                level,
                excluded(candidate),
                slot.heldThenReplaced,
              ),
            ),
        },
      ];
    });
  };

  // Native `BracketSubstitute` (D20RulesEngine `-Module-.cs` ~34699, called
  // by `ProcessStat` ~34775 and the textstring case of
  // `ExecuteRulesStatement` ~35527) replaces each "[Name]" in a statadd or
  // textstring name with the name of the element chosen by the character's
  // first select named Name (`FindNamedSelect` ~34534), or "no selection":
  // Signature Spell (Archspell)'s "[Signature Spell]:attack" becomes
  // "<chosen daily>:attack", which the power rows read.
  const chosenNameBySelect = new Map<string, string>();
  for (const occurrence of occurrences) {
    if (
      occurrence.parentId === undefined ||
      occurrence.ruleOrdinal === undefined
    )
      continue;
    const parent = occurrences.find(({ id }) => id === occurrence.parentId);
    const parentEntity =
      parent === undefined ? undefined : index.get(parent.definitionId);
    const chosen = index.get(occurrence.definitionId);
    if (parentEntity === undefined || chosen === undefined) continue;
    const select = parseRules(parentEntity.id, parentEntity.rules).find(
      (candidate) =>
        candidate.kind === "select" &&
        candidate.source.ordinal === occurrence.ruleOrdinal,
    );
    if (select?.kind !== "select" || select.name === undefined) continue;
    if (!chosenNameBySelect.has(key(select.name)))
      chosenNameBySelect.set(key(select.name), chosen.name);
  }
  const bracketSubstitute = (name: string): string =>
    name.includes("[")
      ? name.replace(
          /\[([^\]]*)\]/g,
          (_, selectName: string) =>
            chosenNameBySelect.get(key(selectName)) ?? "no selection",
        )
      : name;

  /** The choice slots a select offers: the first `count`, less dropped ones. */
  const listSelectSlots = (
    occurrence: CharacterOccurrence,
    rule: SelectRule,
    count: number,
  ): void => {
    const choiceLevel = Math.max(
      occurrence.acquiredLevel,
      rule.source.level.minimum,
    );
    const providerEntity = index.get(occurrence.definitionId);
    const repeatsRuleOrdinal =
      providerEntity === undefined
        ? undefined
        : repeatedSelectOrdinal(
            parseRules(providerEntity.id, providerEntity.rules),
            rule,
          );
    for (let choiceIndex = 0; choiceIndex < count; choiceIndex += 1) {
      if (
        droppedSelectSlots.has(
          `${occurrence.id}:${rule.source.ordinal}:${choiceIndex}`,
        )
      )
        continue;
      const directSelection = saved.find(
        (candidate) =>
          candidate.parentId === occurrence.id &&
          candidate.ruleOrdinal === rule.source.ordinal &&
          (candidate.choiceIndex ?? 0) === choiceIndex,
      );
      const selected =
        occurrences.find(
          (candidate) =>
            candidate.parentId === occurrence.id &&
            candidate.ruleOrdinal === rule.source.ordinal &&
            (candidate.choiceIndex ?? 0) === choiceIndex,
        ) ??
        (directSelection === undefined
          ? undefined
          : occurrences.find((candidate) =>
              replacementIncludes(candidate, directSelection.id),
            ));
      const siblingDefinitionIds = new Set(
        occurrences
          .filter(
            (candidate) =>
              candidate.parentId === occurrence.id &&
              candidate.ruleOrdinal === rule.source.ordinal &&
              (candidate.choiceIndex ?? 0) !== choiceIndex,
          )
          .map((candidate) => key(candidate.definitionId)),
      );
      const detailed =
        candidateDetailLevels === undefined ||
        candidateDetailLevels.has(choiceLevel);
      const selectedEntity =
        selected === undefined ? undefined : index.get(selected.definitionId);
      const baseCandidates = detailed
        ? candidatesFor(rule, occurrence, choiceLevel)
        : selectedEntity !== undefined
          ? [candidateFor(rule, occurrence, selectedEntity, choiceLevel)]
          : rule.existing
            ? ownedDefinitions
                .filter((candidate) => key(candidate.type) === key(rule.type))
                .map((candidate) =>
                  candidateFor(rule, occurrence, candidate, choiceLevel),
                )
            : [];
      let themeRestricted: boolean | undefined;
      const preparedReasons = preparedPickReasons(rule, choiceLevel, selected);
      const choiceId = `${occurrence.id}:choice:${rule.source.ordinal}:${choiceIndex}`;
      if (hybrid !== undefined && hybridPowerSlot(rule.name) !== undefined)
        hybridSlotRequests.set(choiceId, {
          slotName: rule.name,
          level: choiceLevel,
          excludedIds: selected === undefined ? [] : [selected.id],
          replacement: false,
          rule,
          provider: occurrence,
        });
      const candidates = baseCandidates
        .map((candidate) => {
          const definition = index.get(candidate.definitionId);
          if (
            definition !== undefined &&
            field(definition, "_ThemePower") !== undefined &&
            (themeRestricted ??= themePowerRestricted(
              rule,
              occurrence,
              choiceLevel,
              selected,
            ))
          )
            candidate = {
              ...candidate,
              eligible: false,
              rulesLegal: false,
              reasons: [...candidate.reasons, "theme-power"],
            };
          const prepared = preparedReasons?.(candidate.definitionId);
          if (prepared !== undefined && prepared.length > 0)
            candidate = {
              ...candidate,
              eligible: false,
              rulesLegal: false,
              reasons: [...candidate.reasons, ...prepared],
            };
          if (
            rule.existing ||
            definition === undefined ||
            key(definition.name) === key(defaultName(rule) ?? "")
          )
            return candidate;
          const equivalent = passThroughDefinition(definition);
          const duplicate =
            siblingDefinitionIds.has(key(definition.id)) ||
            (equivalent !== definition &&
              siblingDefinitionIds.has(key(equivalent.id)));
          if (duplicate)
            return {
              ...candidate,
              eligible: false,
              rulesLegal: false,
              reasons: [...candidate.reasons, "duplicate"],
            };
          // The topology pass drops a selection whose definition is
          // already owned by the choice's level (legacy marks such a
          // candidate Selected), so offering it would let a pick vanish.
          return !candidate.reasons.includes("self") &&
            ownedElsewhere(
              definition,
              equivalent,
              choiceLevel,
              selected === undefined ? [] : [selected.id],
            )
            ? {
                ...candidate,
                eligible: false,
                rulesLegal: false,
                reasons: [...candidate.reasons, "owned"],
              }
            : candidate;
        })
        .filter(
          (candidate) =>
            candidateDetailLevels === undefined ||
            candidate.definitionId === selected?.definitionId ||
            !candidate.reasons.includes("category"),
        )
        // Native never lists what Prepare rules out; a saved pick
        // stays, flagged.
        .filter(
          (candidate) =>
            candidate.definitionId === selected?.definitionId ||
            !candidate.reasons.some(
              (reason) =>
                reason === "prepare-source" || reason === "prepare-level",
            ),
        );
      choices.push({
        id: choiceId,
        level: choiceLevel,
        providerOccurrenceId: occurrence.id,
        ruleOrdinal: rule.source.ordinal,
        ...(repeatsRuleOrdinal === undefined ? {} : { repeatsRuleOrdinal }),
        index: choiceIndex,
        type: rule.type,
        ...(rule.name === undefined ? {} : { name: rule.name }),
        ...(rule.spellbook === undefined ? {} : { spellbook: rule.spellbook }),
        optional:
          rule.optional || ["build", "class build"].includes(key(rule.type)),
        ...(rule.existing || fixedOnlyCandidates(rule, occurrence) === undefined
          ? {}
          : { onlyOption: true as const }),
        ...(selected === undefined
          ? {}
          : { selectedOccurrenceId: selected.id }),
        candidates,
      });
    }
  };
  const deferredCountSelects: {
    readonly occurrence: CharacterOccurrence;
    readonly rule: SelectRule;
    readonly formula: SelectCountFormula;
  }[] = [];
  for (const occurrence of occurrences) {
    const entity = index.get(occurrence.definitionId);
    if (entity === undefined) continue;
    if (occurrence.legality === "houserule")
      diagnostics.push({
        severity: "warning",
        code: "occurrence.houserule",
        message: `${entity.name} is marked as a house rule.`,
        occurrenceId: occurrence.id,
      });
    // Race "Skill Bonuses" and background "Benefit" text is display-only: the
    // native engine never reads either field, and content grants the real
    // bonuses through rules (parsing the text double-counted them).
    const entityRules = parseRules(entity.id, entity.rules);
    for (const rule of entityRules) {
      if (
        !activeAt(rule, input.level) ||
        !ruleRequiresMet(
          rule.requires,
          occurrence,
          occurrences,
          expressionContext,
        )
      )
        continue;
      switch (rule.kind) {
        case "statadd": {
          const adjustedArmorBonus = adjustedMagicArmorBonuses.get(
            key(entity.id),
          );
          stats.add({
            id: `${occurrence.id}:${rule.source.ordinal}`,
            stat: bracketSubstitute(rule.name),
            value:
              adjustedArmorBonus !== undefined &&
              key(rule.name) === "armor class" &&
              key(rule.bonusType ?? "") === "armor"
                ? String(adjustedArmorBonus)
                : rule.value,
            providerId: occurrence.id,
            providerName: entity.name,
            ...(rule.bonusType === undefined
              ? {}
              : { bonusType: rule.bonusType }),
            ...(rule.condition === undefined
              ? {}
              : { condition: rule.condition }),
            ...(rule.wearing === undefined ? {} : { wearing: rule.wearing }),
            ...(rule.notWearing === undefined
              ? {}
              : { notWearing: rule.notWearing }),
            ...(rule.zero === undefined ? {} : { zeroOnly: true }),
            ...(rule.nonZero === undefined ? {} : { nonZeroOnly: true }),
            ...(rule.halfPoint === undefined ? {} : { halfPoint: true }),
            ...(rule.statMinimum === undefined
              ? {}
              : { statMinimum: rule.statMinimum }),
          });
          break;
        }
        case "statalias":
          stats.alias(rule.name, rule.alias);
          break;
        case "textstring":
          // Native records a conditional textstring as a string statadd on
          // its stat (StatBlock `statadd String="+1d6" conditional=...`),
          // which CalcConditionals reads back as a power-card reminder.
          if (rule.condition !== undefined) {
            stats.add({
              id: `${occurrence.id}:${rule.source.ordinal}`,
              stat: bracketSubstitute(rule.name),
              value: rule.value,
              providerId: occurrence.id,
              providerName: entity.name,
              condition: rule.condition,
              ...(rule.wearing === undefined ? {} : { wearing: rule.wearing }),
              text: true,
            });
            break;
          }
          if (
            rule.wearing === undefined ||
            equipmentPredicate(equipment, rule.wearing)
          ) {
            const textName = bracketSubstitute(rule.name);
            text[textName] = rule.value;
            textContributions.push({
              name: textName,
              value: rule.value,
              providerId: occurrence.id,
              providerName: entity.name,
              definitionId: entity.id,
            });
          }
          break;
        case "select": {
          if (prerequisiteContextOnly) break;
          // A count formula's slots wait for its resolved count (D121).
          if (rule.countFormula !== undefined)
            deferredCountSelects.push({
              occurrence,
              rule,
              formula: rule.countFormula,
            });
          else listSelectSlots(occurrence, rule, rule.number);
          break;
        }
        case "replace": {
          if (prerequisiteContextOnly) break;
          const replacementChoiceId = `${occurrence.id}:replacement:${rule.source.ordinal}`;
          const replacementLevel = Math.max(
            occurrence.acquiredLevel,
            rule.source.level.minimum,
          );
          // An ordinary retraining (rule +1704) at every level lists its
          // gains only while its editor is open; a swap the level itself
          // offers (a powerswap, a multiclass or power-replace swap: the
          // Build tab's own rows) lists them with its level's choices, so
          // its "New power" step is never empty.
          const detailedReplacement =
            candidateDetailLevels === undefined ||
            candidateDetailReplacementChoiceIds.has(replacementChoiceId) ||
            (rule.retrain === undefined &&
              candidateDetailLevels.has(replacementLevel));
          const slot = replacementSlot(
            occurrence,
            rule.source.ordinal,
            replacementLevel,
          );
          const { selected, held, heldThenReplaced } = slot;
          const powerReplace = rule.powerReplace;
          if (
            powerReplace !== undefined &&
            !splitPowerReplace(powerReplace).gain.startsWith("$")
          )
            namedGainChoiceIds.add(replacementChoiceId);
          const replacementOptions =
            powerReplace !== undefined
              ? powerReplaceOptions(
                  { ...rule, powerReplace },
                  occurrence,
                  replacementLevel,
                  slot,
                  detailedReplacement,
                )
              : [...replaceableById.values()]
                  .filter((candidate) => {
                    const candidateType = key(
                      index.get(candidate.definitionId)?.type ?? "",
                    );
                    const powerOnly =
                      rule.powerReplace !== undefined ||
                      rule.multiclass !== undefined ||
                      rule.powerSwap !== undefined;
                    // Martial Power p. 42: instead of a feat, a power or a skill,
                    // a retrain can change the beast companion.
                    const ordinaryRetraining =
                      rule.retrain === undefined ||
                      ["feat", "power", "skill training"].includes(
                        candidateType,
                      ) ||
                      isBeastCompanionEntity(index.get(candidate.definitionId));
                    return (
                      held(candidate) &&
                      candidate.acquiredLevel < replacementLevel &&
                      (candidate.kind === "choice" ||
                        (candidate.kind === "grant" &&
                          multiclassLosesGranted(rule, candidate))) &&
                      // A swap's current target stays listed (flagged).
                      (candidate.id === selected?.replacesId ||
                        (!gainedBySwap(candidate) &&
                          !classFeatureFeat(candidate))) &&
                      ordinaryRetraining &&
                      (!powerOnly || candidateType === "power")
                    );
                  })
                  .flatMap((candidate) => {
                    let original = candidate;
                    const visited = new Set<string>();
                    while (
                      original.replacesId !== undefined &&
                      !visited.has(original.id)
                    ) {
                      visited.add(original.id);
                      const previous = replaceableById.get(original.replacesId);
                      if (previous === undefined) break;
                      original = previous;
                    }
                    // A rule default's provider may itself be generated (a
                    // granted class feature's select).
                    const originalProvider = replaceableById.get(
                      original.parentId ?? "",
                    );
                    const originalDefinition =
                      originalProvider === undefined
                        ? undefined
                        : index.get(originalProvider.definitionId);
                    const originalSelect =
                      originalDefinition === undefined
                        ? undefined
                        : parseRules(
                            originalDefinition.id,
                            originalDefinition.rules,
                          )
                            .filter(
                              (candidateRule): candidateRule is SelectRule =>
                                candidateRule.kind === "select",
                            )
                            .find(
                              (candidateRule) =>
                                candidateRule.source.ordinal ===
                                original.ruleOrdinal,
                            );
                    const lost = index.get(candidate.definitionId);
                    // Native UpdateReplacement (~17020): a multiclass swap's
                    // gain is always its own category with the $$MULTICLASS
                    // flag (CategoryMatch [527], set through choice [587])
                    // plus the lost power's Level, never the lost power's
                    // slot: Eldritch Blast's slot (its class feature's
                    // select) offers only Eldritch Blast, and a warlock
                    // at-will slot also offers warlock at-wills. A granted
                    // power has no slot at all.
                    const multiclassGain =
                      rule.multiclass === undefined || lost === undefined
                        ? undefined
                        : powerCategoryRule(
                            rule.source,
                            [
                              "$$MULTICLASS",
                              rule.multiclass,
                              overlaidField(lost, "Level")?.trim(),
                            ]
                              .filter((part) => part)
                              .join(","),
                          );
                    let gainSelect: SelectRule;
                    let gainProvider: CharacterOccurrence;
                    if (multiclassGain !== undefined) {
                      gainSelect = multiclassGain;
                      gainProvider = occurrence;
                    } else if (
                      originalProvider === undefined ||
                      originalSelect === undefined
                    )
                      return [];
                    else if (rule.powerSwap === undefined) {
                      gainSelect = originalSelect;
                      gainProvider = originalProvider;
                    } else {
                      gainSelect = {
                        ...originalSelect,
                        category: rule.powerSwap,
                      };
                      gainProvider = occurrence;
                    }
                    const selectedReplacement =
                      selected?.replacesId === candidate.id
                        ? index.get(selected.definitionId)
                        : undefined;
                    // Native CheckReplaceElem: a power swap can only lose a power
                    // that matches its own category (class, usage, level or
                    // lower), so a level-13 encounter swap never offers a daily.
                    if (
                      rule.powerSwap !== undefined &&
                      candidate.id !== selected?.replacesId &&
                      lost !== undefined &&
                      candidateFor(
                        gainSelect,
                        gainProvider,
                        lost,
                        replacementLevel,
                      ).reasons.includes("category")
                    )
                      return [];
                    // Native ChoiceMatch (~16846) and CheckReplaceElem
                    // (~16770): a multiclass swap can only lose a power of
                    // the character's class matching its category, of the
                    // character's level or lower ("$$CLASS,<multiclass>,
                    // <level>"), so Adept Power's daily swap never offers an
                    // at-will. A saved swap that breaks it keeps its target,
                    // flagged.
                    const targetReasons = [
                      ...(rule.multiclass !== undefined &&
                      lost !== undefined &&
                      candidateFor(
                        powerCategoryRule(
                          rule.source,
                          `$$CLASS,${rule.multiclass},${input.level}`,
                        ),
                        occurrence,
                        lost,
                        replacementLevel,
                      ).reasons.includes("category")
                        ? ["category"]
                        : []),
                      ...(gainedBySwap(candidate) ? ["swap-gained"] : []),
                      ...(classFeatureFeat(candidate)
                        ? ["class-feature-feat"]
                        : []),
                    ];
                    if (
                      targetReasons.length > 0 &&
                      candidate.id !== selected?.replacesId
                    )
                      return [];
                    const excludedIds = [
                      candidate.id,
                      ...(selected === undefined ? [] : [selected.id]),
                    ];
                    if (
                      hybrid !== undefined &&
                      originalSelect !== undefined &&
                      hybridPowerSlot(originalSelect.name) !== undefined
                    )
                      hybridSlotRequests.set(
                        `${replacementChoiceId}\0${candidate.id}`,
                        {
                          slotName: originalSelect.name,
                          level: replacementLevel,
                          excludedIds,
                          replacement: true,
                          rule: gainSelect,
                          provider: gainProvider,
                        },
                      );
                    return [
                      {
                        replacesOccurrenceId: candidate.id,
                        definitionId: candidate.definitionId,
                        ...(targetReasons.length === 0
                          ? {}
                          : { targetReasons }),
                        candidates: detailedReplacement
                          ? candidatesFor(
                              gainSelect,
                              gainProvider,
                              replacementLevel,
                            )
                              .filter((decision) =>
                                offeredReplacementGain(
                                  decision,
                                  candidate.definitionId,
                                  selectedReplacement,
                                ),
                              )
                              .map((decision) =>
                                markOwned(
                                  decision,
                                  replacementLevel,
                                  excludedIds,
                                  heldThenReplaced,
                                ),
                              )
                          : selectedReplacement === undefined
                            ? []
                            : [
                                candidateFor(
                                  gainSelect,
                                  gainProvider,
                                  selectedReplacement,
                                  replacementLevel,
                                ),
                              ],
                      },
                    ];
                  });
          if (
            hybrid !== undefined &&
            rule.retrain === undefined &&
            rule.powerSwap === undefined
          )
            hybridReplaceChecks.set(replacementChoiceId, {
              level: replacementLevel,
              ...(selected?.replacesId === undefined
                ? {}
                : { currentTargetId: selected.replacesId }),
            });
          // Native CheckReplaceElem's powerswap branch (~16792-16806): an
          // at-will target must pass IsUnlockedAugmentablePower unless the
          // swap's category carries `$$CLASS_OR_MULTICLASS` (rule +1700 is
          // byte 528 of the CategoryMatch at +1172). Checked once every
          // `modify` has run (Disciplined Talent's `_SuppressAugments`).
          if (
            rule.powerSwap !== undefined &&
            !nativeCategoryFlags(rule.powerSwap).has("$$CLASS_OR_MULTICLASS")
          )
            augmentableSwapChecks.set(
              replacementChoiceId,
              selected?.replacesId === undefined
                ? {}
                : { currentTargetId: selected.replacesId },
            );
          choices.push({
            id: replacementChoiceId,
            level: replacementLevel,
            providerOccurrenceId: occurrence.id,
            ruleOrdinal: rule.source.ordinal,
            index: 0,
            type: "Replacement",
            ...(rule.label === undefined ? {} : { name: rule.label }),
            optional: rule.optional,
            ...(rule.retrain === undefined ? {} : { retraining: true }),
            ...(selected === undefined
              ? {}
              : { selectedOccurrenceId: selected.id }),
            candidates: replacementOptions.map((option) =>
              withTargetReasons(
                {
                  definitionId: option.definitionId,
                  eligible:
                    permissionReasons(index.get(option.definitionId)).length ===
                    0,
                  sourceEntitled:
                    permissionReasons(index.get(option.definitionId)).length ===
                    0,
                  rulesLegal: true,
                  activeDefinition: memberships.has(key(option.definitionId)),
                  activeOccurrenceIds:
                    memberships.get(key(option.definitionId))?.occurrenceIds ??
                    [],
                  providerOccurrenceIds:
                    memberships.get(key(option.definitionId))
                      ?.providerOccurrenceIds ?? [],
                  reasons: permissionReasons(index.get(option.definitionId)),
                },
                option.targetReasons,
              ),
            ),
            replacementOptions,
          });
          break;
        }
        case "modify":
          if (
            rule.wearing === undefined ||
            equipmentPredicate(equipment, rule.wearing)
          )
            overlays.push(
              overlay(
                rule,
                occurrence,
                entityRules,
                occurrences,
                index,
                baseItemIds,
              ),
            );
          break;
        case "suggest": {
          const target = index.find(rule.name, rule.type);
          if (target !== undefined)
            suggestions.push({
              providerOccurrenceId: occurrence.id,
              definitionId: target.id,
              type: target.type,
            });
          break;
        }
        case "unknown":
          diagnostics.push({
            severity: "warning",
            code: "rule.unknown",
            message: `Unknown rule statement ${rule.statementName} was preserved but not evaluated.`,
            occurrenceId: occurrence.id,
            ruleOrdinal: rule.source.ordinal,
          });
          break;
        default:
          break;
      }
    }
    const masteryPowerId = archeryMasteryPowerId(entity);
    const masteryPower =
      masteryPowerId === undefined ? undefined : index.get(masteryPowerId);
    if (!prerequisiteContextOnly && masteryPower !== undefined) {
      const ruleOrdinal = 0;
      const { selected, held } = replacementSlot(
        occurrence,
        ruleOrdinal,
        occurrence.acquiredLevel,
      );
      const replacementOptions = saved.flatMap((candidate) => {
        const candidateEntity = index.get(candidate.definitionId);
        return candidate.kind === "choice" &&
          candidate.acquiredLevel <= occurrence.acquiredLevel &&
          held(candidate) &&
          candidateEntity !== undefined &&
          isLeveledRangerAtWillAttack(candidateEntity)
          ? [
              {
                replacesOccurrenceId: candidate.id,
                definitionId: candidate.definitionId,
                candidates: [
                  {
                    definitionId: masteryPower.id,
                    eligible: permissionReasons(masteryPower).length === 0,
                    sourceEntitled:
                      permissionReasons(masteryPower).length === 0,
                    rulesLegal: true,
                    activeDefinition: memberships.has(key(masteryPower.id)),
                    activeOccurrenceIds:
                      memberships.get(key(masteryPower.id))?.occurrenceIds ??
                      [],
                    providerOccurrenceIds:
                      memberships.get(key(masteryPower.id))
                        ?.providerOccurrenceIds ?? [],
                    reasons: permissionReasons(masteryPower),
                  },
                ],
              },
            ]
          : [];
      });
      choices.push({
        id: `${occurrence.id}:archery-mastery-replacement`,
        level: occurrence.acquiredLevel,
        providerOccurrenceId: occurrence.id,
        ruleOrdinal,
        index: 0,
        type: "Replacement",
        name: `${entity.name} power replacement`,
        optional: true,
        ...(selected === undefined
          ? {}
          : { selectedOccurrenceId: selected.id }),
        candidates: replacementOptions.map((option) => ({
          definitionId: option.definitionId,
          eligible:
            permissionReasons(index.get(option.definitionId)).length === 0,
          sourceEntitled:
            permissionReasons(index.get(option.definitionId)).length === 0,
          rulesLegal: true,
          activeDefinition: memberships.has(key(option.definitionId)),
          activeOccurrenceIds:
            memberships.get(key(option.definitionId))?.occurrenceIds ?? [],
          providerOccurrenceIds:
            memberships.get(key(option.definitionId))?.providerOccurrenceIds ??
            [],
          reasons: permissionReasons(index.get(option.definitionId)),
        })),
        replacementOptions,
      });
    }
  }
  // Native `Psionics`/`PsionicConventionalist` run once every element's
  // rules have executed (D20Workspace.UpdateInternal ~249).
  const psionics = nativePsionics({ occurrences, saved, index, overlays });
  overlays.push(...psionics.overlays);
  stats.add({
    id: "native:hybrid-power-points",
    stat: "Hybrid Power Points",
    value: String(psionics.hybridPowerPoints),
    providerId: "native:psionics",
    providerName: "Augmentable at-will attack powers",
  });
  if (psionics.conventionalist !== undefined)
    stats.add({
      id: `${psionics.conventionalist.occurrenceId}:native-power-points`,
      stat: "Power Points",
      value: String(psionics.conventionalist.value),
      providerId: psionics.conventionalist.occurrenceId,
      providerName: psionics.conventionalist.name,
    });
  const evaluatedStats = Object.fromEntries(
    stats.allNames().map((name) => [name, stats.evaluate(name)]),
  );
  const ringSlots = Object.values(evaluatedStats).find(
    (stat) => key(stat.name) === "ring slots",
  );
  if (prerequisiteContextOnly) choices = [];
  const abilityNames = [
    "Strength",
    "Constitution",
    "Dexterity",
    "Intelligence",
    "Wisdom",
    "Charisma",
  ] as const;
  const prerequisiteContextFor = (
    level: number,
    owned: readonly ContentEntity[],
    abilityValue: (ability: string) => number | string | undefined,
    owners: readonly CharacterOccurrence[],
  ): PrerequisiteContext => {
    const dilettante = dilettanteChoice(owners);
    const dilettantePower =
      dilettante === undefined ? undefined : index.get(dilettante.definitionId);
    return {
      owned,
      ...(dilettantePower === undefined ? {} : { dilettantePower }),
      definitions: evaluationEntities,
      level,
      abilities: Object.fromEntries(
        abilityNames.map((ability) => {
          const value = abilityValue(ability);
          return [ability, typeof value === "number" ? value : 0];
        }),
      ),
      ownedTokens: ownedPrerequisiteTokens(owned),
    };
  };
  const prerequisiteScopes = new Map<
    string,
    {
      readonly context: PrerequisiteContext;
      readonly expressionContext: ExpressionContext;
      /** The scope's occurrences, to name what granted an alternate. */
      readonly owners: readonly CharacterOccurrence[];
    }
  >([
    [
      String(input.level),
      {
        context: prerequisiteContextFor(
          input.level,
          ownedDefinitions,
          (ability) => stats.evaluate(ability).value,
          occurrences,
        ),
        expressionContext,
        owners: occurrences,
      },
    ],
  ]);
  /** Scopes by the (level, excluded IDs) a caller asked for, before
   *  `withDescendants` widens the exclusion: one lookup per candidate. */
  const prerequisiteScopeRequests: typeof prerequisiteScopes = new Map();
  /** Occurrences and everything they granted (their descendants). */
  const withDescendants = (ids: readonly string[]): ReadonlySet<string> => {
    const excluded = new Set(ids);
    let grew = excluded.size > 0;
    while (grew) {
      grew = false;
      for (const occurrence of input.occurrences)
        if (
          occurrence.parentId !== undefined &&
          excluded.has(occurrence.parentId) &&
          !excluded.has(occurrence.id)
        ) {
          excluded.add(occurrence.id);
          grew = true;
        }
    }
    return excluded;
  };
  /** Active occurrences that are holdings (and unlocked set benefits) or
   *  descend from one: what the character's items grant now. */
  let itemDerivedIds: ReadonlySet<string> | undefined;
  const itemDerived = (): ReadonlySet<string> => {
    if (itemDerivedIds !== undefined) return itemDerivedIds;
    const ids = new Set(inventoryOwnedOccurrenceIds(input));
    for (const occurrence of occurrences)
      if (occurrence.kind === "inventory") ids.add(occurrence.id);
    let grew = ids.size > 0;
    while (grew) {
      grew = false;
      for (const occurrence of occurrences)
        if (
          occurrence.parentId !== undefined &&
          ids.has(occurrence.parentId) &&
          !ids.has(occurrence.id)
        ) {
          ids.add(occurrence.id);
          grew = true;
        }
    }
    itemDerivedIds = ids;
    return ids;
  };
  let itemDerivedList: readonly CharacterOccurrence[] | undefined;
  const itemDerivedOccurrences = () =>
    (itemDerivedList ??= occurrences.filter(({ id }) => itemDerived().has(id)));
  /** The character at a level, optionally without some occurrences (what a
   *  retrain gives up can't count toward what it takes). Earlier levels
   *  carry no inventory (D106). */
  const prerequisiteScopeAt = (
    requestedLevel: number,
    excludedIds: readonly string[] = [],
  ) => {
    const level = Math.min(input.level, requestedLevel);
    const requestKey = [level, ...excludedIds].join("\0");
    const requested = prerequisiteScopeRequests.get(requestKey);
    if (requested !== undefined) return requested;
    const excluded = withDescendants(excludedIds);
    const scopeKey = [level, ...[...excluded].sort()].join("\0");
    const cached = prerequisiteScopes.get(scopeKey);
    if (cached !== undefined) {
      prerequisiteScopeRequests.set(requestKey, cached);
      return cached;
    }
    const excludedInput =
      excluded.size === 0
        ? input
        : {
            ...input,
            occurrences: input.occurrences.filter(
              ({ id }) => !excluded.has(id),
            ),
          };
    // Earlier levels evaluate without inventory (D106); the current level
    // (a retrain's exclusions) keeps the full input with its items.
    const earlier = level < input.level;
    const scopedInput = earlier
      ? earlierLevelPrerequisiteInput(excludedInput, level, entities)
      : excludedInput;
    const snapshotCache =
      prerequisiteSnapshotCaches.get(entities) ??
      new Map<string, EvaluatedCharacter>();
    if (!prerequisiteSnapshotCaches.has(entities))
      prerequisiteSnapshotCaches.set(entities, snapshotCache);
    const snapshotKey = prerequisiteSnapshotKey(scopedInput, level);
    let scoped = snapshotCache.get(snapshotKey);
    if (scoped === undefined) {
      scoped = evaluateCharacterInternal(
        {
          ...scopedInput,
          level,
          candidateDetailLevels: [],
          candidateDetailReplacementChoiceIds: [],
        },
        entities,
        true,
        { evaluationEntities, index },
      );
      snapshotCache.set(snapshotKey, scoped);
      while (snapshotCache.size > 64)
        snapshotCache.delete(snapshotCache.keys().next().value!);
    } else {
      snapshotCache.delete(snapshotKey);
      snapshotCache.set(snapshotKey, scoped);
    }
    // What items grant now counts at every earlier level, as it did when the
    // snapshot carried today's holdings (a lost prerequisite disables a
    // feat, so "has it now" is the test). Their ability bonuses don't: no
    // stock item adds an ability score.
    const scopedOccurrences = earlier
      ? [
          ...scoped.occurrences,
          ...itemDerivedOccurrences().filter(({ id }) => !excluded.has(id)),
        ]
      : scoped.occurrences;
    const scopedOwned = scopedOccurrences.flatMap((occurrence) => {
      const definition = index.get(occurrence.definitionId);
      return definition === undefined ? [] : [definition];
    });
    const scope = {
      context: prerequisiteContextFor(
        level,
        scopedOwned,
        (ability: string) => scoped.stats[ability]?.value,
        scopedOccurrences,
      ),
      expressionContext: {
        owned: scopedOwned,
        level,
        dynamicCategories: dynamicCategories(
          scopedOwned,
          scopedOccurrences,
          index,
        ),
        categoryAliases: index.categoryAliases,
        categoryValuesFor: (entity: ContentEntity) =>
          index.categoryValues(entity),
      },
      owners: scopedOccurrences,
    };
    prerequisiteScopes.set(scopeKey, scope);
    prerequisiteScopeRequests.set(requestKey, scope);
    reportProgress(progressCompleted + 1);
    return scope;
  };
  const candidatePrerequisiteStatuses = new Map<
    string,
    {
      readonly status: ReturnType<typeof evaluatePrerequisite>["status"];
      readonly metThrough: readonly string[];
    }
  >();
  const ownersById = new WeakMap<
    readonly CharacterOccurrence[],
    ReadonlyMap<string, CharacterOccurrence>
  >();
  /** What granted each alternate: its occurrence's parent's definition,
   *  past internal `Grants` records (a class grants its CountsAsClass
   *  through one) to the element the player chose. */
  const alternateGranters = (
    alternates: readonly ContentEntity[],
    owners: readonly CharacterOccurrence[],
  ): readonly string[] => {
    if (alternates.length === 0) return [];
    const wanted = new Set(alternates.map(({ id }) => key(id)));
    let byId = ownersById.get(owners);
    if (byId === undefined) {
      byId = new Map(owners.map((occurrence) => [occurrence.id, occurrence]));
      ownersById.set(owners, byId);
    }
    const parentOf = (occurrence: CharacterOccurrence) =>
      occurrence.parentId === undefined
        ? undefined
        : byId.get(occurrence.parentId);
    const granters: string[] = [];
    for (const occurrence of owners) {
      if (!wanted.has(key(occurrence.definitionId))) continue;
      let parent = parentOf(occurrence);
      for (
        let depth = 0;
        parent !== undefined &&
        depth < 8 &&
        key(index.get(parent.definitionId)?.type ?? "") === "grants";
        depth += 1
      )
        parent = parentOf(parent);
      if (parent !== undefined && !granters.includes(parent.definitionId))
        granters.push(parent.definitionId);
    }
    return granters;
  };
  const withPrerequisites = (
    level: number,
    candidate: CandidateDecision,
    excludedIds: readonly string[] = [],
    setAside: readonly string[] = [],
  ): CandidateDecision => {
    const candidateEntity = index.get(candidate.definitionId);
    if (
      candidateEntity?.prerequisites === undefined ||
      candidateEntity.prerequisites.trim().length === 0
    )
      return candidate;
    const candidateKey = [
      level,
      key(candidate.definitionId),
      ...[...excludedIds].sort(),
      "",
      ...[...setAside].map(key).sort(),
    ].join("\0");
    let evaluated = candidatePrerequisiteStatuses.get(candidateKey);
    if (evaluated === undefined) {
      const scope = prerequisiteScopeAt(level, excludedIds);
      const prerequisiteContext = {
        ...withoutOwnedDefinitions(scope.context, setAside),
        ...(candidateEntity === undefined ? {} : { subject: candidateEntity }),
      };
      const status = evaluatePrerequisiteStatus(
        candidateEntity?.prerequisites,
        prerequisiteContext,
      );
      evaluated = {
        status,
        metThrough:
          status === "satisfied"
            ? alternateGranters(
                prerequisiteAlternates(
                  candidateEntity?.prerequisites,
                  prerequisiteContext,
                ),
                scope.owners,
              )
            : [],
      };
      candidatePrerequisiteStatuses.set(candidateKey, evaluated);
    }
    const prerequisiteStatus = evaluated.status;
    if (prerequisiteStatus === "satisfied")
      return evaluated.metThrough.length === 0
        ? candidate
        : { ...candidate, prerequisiteMetThrough: evaluated.metThrough };
    if (
      candidate.reasons.includes("prerequisite") ||
      candidate.reasons.includes("prerequisite-unverified")
    )
      return candidate;
    return {
      ...candidate,
      eligible: false,
      rulesLegal: false,
      reasons: [
        ...candidate.reasons,
        prerequisiteStatus === "failed"
          ? "prerequisite"
          : "prerequisite-unverified",
      ],
    };
  };
  // Count formulas (D121), resolved from each choice level's abilities (the
  // current level's stats, an earlier level's prerequisite scope), list
  // their slots now. The topology pass held saved picks to the assumed
  // count; `evaluateCharacter` runs again only when the resolved count
  // keeps or drops a different pick, or fills a different default.
  const resolvedCounts = new Map<string, number>();
  let countsAsAssumed = true;
  for (const { occurrence, rule, formula } of deferredCountSelects) {
    const valueAt = (level: number): number => {
      const score =
        level >= input.level
          ? stats.evaluate(formula.ability).value
          : prerequisiteScopeAt(level).context.abilities[formula.ability];
      return linkedAbilityModifier(
        typeof score === "number" ? score : 0,
        formula,
      );
    };
    const choiceLevel = Math.max(
      occurrence.acquiredLevel,
      rule.source.level.minimum,
    );
    let count = valueAt(choiceLevel);
    if (formula.gain) {
      let highest = 0;
      for (let level = 1; level < choiceLevel; level += 1)
        highest = Math.max(highest, valueAt(level));
      count -= highest;
    }
    count = Math.max(0, count);
    resolvedCounts.set(
      selectCountKey(occurrence.id, rule.source.ordinal),
      count,
    );
    listSelectSlots(occurrence, rule, count);
    const assumed = selectSlotCount(rule, occurrence);
    const filled = savedSlotCount(rule, occurrence);
    if (
      Math.min(assumed, filled) !== Math.min(count, filled) ||
      (rule.defaultId !== undefined && assumed !== count)
    )
      countsAsAssumed = false;
  }
  // Prerequisites hold for every offered candidate, including what a
  // replacement (retraining, power swap) may take, checked at its level
  // without what it gives up (nor the slot's current pick, being redone).
  // An ordinary slot's candidates are checked with its own pick set aside.
  const selectionSetAside = (choice: (typeof choices)[number]) =>
    choiceSelectionSetAside(
      occurrences.find(({ id }) => id === choice.selectedOccurrenceId),
      occurrences,
      (definitionId) => index.get(definitionId),
    );
  // An item's own choices (an item power or language select) are made when
  // its loot executes, at the latest level (legacy ExecuteLoot), not at the
  // holding's projected level 1.
  const prerequisiteLevel = (choice: (typeof choices)[number]) =>
    itemDerived().has(choice.providerOccurrenceId) ? input.level : choice.level;
  const unlockedAugmentable = unlockedAugmentablePowerTest({
    occurrences,
    saved,
    index,
    overlays,
  });
  if (
    hybridSlotRequests.size > 0 ||
    hybridReplaceChecks.size > 0 ||
    augmentableSwapChecks.size > 0
  )
    choices = choices.map((choice) => {
      const replaceCheck = hybridReplaceChecks.get(choice.id);
      const augmentCheck = augmentableSwapChecks.get(choice.id);
      const augmentLocked = (option: {
        readonly replacesOccurrenceId: string;
        readonly definitionId: string;
      }): boolean => {
        const target = replaceableById.get(option.replacesOccurrenceId);
        const power = index.get(option.definitionId);
        return (
          target !== undefined &&
          power !== undefined &&
          hasAtWillCategory(power, index) &&
          !unlockedAugmentable(target, power)
        );
      };
      // A target CheckHybridPower or the power-swap at-will test forbids is
      // dropped, unless it is the slot's saved target: that one stays
      // listed, flagged, so the saved swap is reported as illegal (like a
      // gain DisallowClass forbids).
      const forbidden = (choice.replacementOptions ?? []).map((option) => [
        ...(replaceCheck !== undefined &&
        !hybridReplaceable(option.definitionId, replaceCheck.level)
          ? ["hybrid-class-target"]
          : []),
        ...(augmentCheck !== undefined && augmentLocked(option)
          ? ["augment-locked"]
          : []),
      ]);
      const currentTargetId =
        replaceCheck?.currentTargetId ?? augmentCheck?.currentTargetId;
      const kept = (choice.replacementOptions ?? []).map(
        (option, index) =>
          forbidden[index]!.length === 0 ||
          option.replacesOccurrenceId === currentTargetId,
      );
      const flagged = (index: number): readonly string[] =>
        forbidden[index] ?? [];
      return {
        ...choice,
        candidates: [
          ...withHybridSlotLimit(
            hybridSlotRequests.get(choice.id),
            choice.replacementOptions === undefined
              ? choice.candidates
              : choice.candidates.flatMap((candidate, index) =>
                  kept[index] === false
                    ? []
                    : [withTargetReasons(candidate, flagged(index))],
                ),
          ),
        ],
        ...(choice.replacementOptions === undefined
          ? {}
          : {
              replacementOptions: choice.replacementOptions
                .flatMap((option, index) =>
                  kept[index]
                    ? [
                        flagged(index).length === 0
                          ? option
                          : {
                              ...option,
                              targetReasons: [
                                ...(option.targetReasons ?? []),
                                ...flagged(index),
                              ],
                            },
                      ]
                    : [],
                )
                .map((option) => ({
                  ...option,
                  candidates: [
                    ...withHybridSlotLimit(
                      hybridSlotRequests.get(
                        `${choice.id}\0${option.replacesOccurrenceId}`,
                      ),
                      option.candidates,
                    ),
                  ],
                })),
            }),
      };
    });
  choices = choices.map((choice) => {
    const setAside = selectionSetAside(choice);
    return {
      ...choice,
      candidates: choice.candidates.map((candidate) =>
        withPrerequisites(prerequisiteLevel(choice), candidate, [], setAside),
      ),
      ...(choice.replacementOptions === undefined
        ? {}
        : {
            replacementOptions: choice.replacementOptions.map((option) => ({
              ...option,
              candidates: option.candidates.map((candidate) =>
                namedGainChoiceIds.has(choice.id)
                  ? candidate
                  : withPrerequisites(prerequisiteLevel(choice), candidate, [
                      option.replacesOccurrenceId,
                      ...(choice.selectedOccurrenceId === undefined
                        ? []
                        : [choice.selectedOccurrenceId]),
                    ]),
              ),
            })),
          }),
    };
  });
  if (shouldChooseDeity(ownedDefinitions))
    choices = choices.map((choice) =>
      key(choice.type) === "deity" ? { ...choice, optional: false } : choice,
    );
  for (const choice of choices) {
    if (
      choice.optional ||
      choice.selectedOccurrenceId !== undefined ||
      (choice.type === "Replacement" &&
        (choice.replacementOptions?.length ?? 0) === 0)
    )
      continue;
    const provider = occurrences.find(
      ({ id }) => id === choice.providerOccurrenceId,
    );
    const definition =
      provider === undefined ? undefined : index.get(provider.definitionId);
    const rule =
      definition === undefined
        ? undefined
        : parseRules(definition.id, definition.rules).find(
            (candidate) => candidate.source.ordinal === choice.ruleOrdinal,
          );
    if (
      rule?.kind === "select" &&
      rule.existing &&
      !choice.candidates.some(
        (candidate) => candidate.activeDefinition && candidate.sourceEntitled,
      )
    )
      continue;
    // An item's own choice (directly, or through a chosen candidate's further
    // choice) names the item and what it asks for, never the select's
    // internal type ("Class Feature").
    let holder = provider;
    for (
      let depth = 0;
      holder !== undefined && holder.kind !== "inventory" && depth < 16;
      depth += 1
    )
      holder =
        holder.parentId === undefined
          ? undefined
          : occurrences.find(({ id }) => id === holder!.parentId);
    const itemName =
      holder === undefined ? undefined : index.get(holder.definitionId)?.name;
    diagnostics.push({
      severity: "error",
      code: "choice.required",
      message:
        itemName === undefined
          ? `Required ${choice.type} choice is unresolved.`
          : itemChoiceRequiredMessage(
              {
                type: choice.type,
                ...(rule?.kind === "select" && rule.label !== undefined
                  ? { label: rule.label }
                  : {}),
              },
              itemName,
              choice.candidates.flatMap(({ definitionId, reasons }) => {
                const candidate = reasons.includes("category")
                  ? undefined
                  : index.get(definitionId);
                return candidate === undefined ? [] : [candidate];
              }),
            ),
      occurrenceId: choice.providerOccurrenceId,
      ruleOrdinal: choice.ruleOrdinal,
    });
  }
  // House-ruled selections that the live checks below now find legal.
  const nowLegalOccurrenceIds = new Set<string>();
  for (const choice of choices) {
    if (choice.selectedOccurrenceId === undefined) continue;
    const selectedOccurrence = occurrences.find(
      (occurrence) => occurrence.id === choice.selectedOccurrenceId,
    );
    // A swap pick a later swap traded away is history, not held now.
    if (selectedOccurrence === undefined) continue;
    if (
      selectedOccurrence.replacesId !== undefined &&
      (selectedOccurrence.parentId !== choice.providerOccurrenceId ||
        selectedOccurrence.ruleOrdinal !== choice.ruleOrdinal)
    )
      continue;
    const selectedDefinitionId = selectedOccurrence?.definitionId;
    const selected = choice.candidates.find(
      (candidate) => candidate.definitionId === selectedDefinitionId,
    );
    // A retraining or swap must still follow the hybrid power rules (PHB3
    // p138 "Retraining"), so a gain DisallowClass forbids is an error.
    const replacementTarget = choice.replacementOptions?.find(
      (option) => option.replacesOccurrenceId === selectedOccurrence.replacesId,
    );
    const replacementGain = replacementTarget?.candidates.find(
      (candidate) => candidate.definitionId === selectedDefinitionId,
    );
    if (replacementGain?.reasons.includes("hybrid-class") === true)
      diagnostics.push({
        severity: "error",
        code: "choice.ineligible",
        message: `The selected ${choice.type} is not eligible: hybrid-class.`,
        occurrenceId: choice.selectedOccurrenceId,
        ruleOrdinal: choice.ruleOrdinal,
      });
    // Native CheckReplaceElem: the swap gave up what it may not (a
    // multiclass swap's category, CheckHybridPower, a swap's gain, a class
    // feature's feat, a power swap's locked at-will).
    if ((replacementTarget?.targetReasons?.length ?? 0) > 0)
      diagnostics.push({
        severity: "error",
        code: "choice.ineligible",
        message: `The selected ${choice.type} gives up what it cannot: ${replacementTarget!
          .targetReasons!.map(
            (reason) =>
              ({
                category: "it does not match the swap's category",
                "hybrid-class-target":
                  "it is its hybrid class's only power of that type and usage",
                "swap-gained": "a multiclass or power-replace swap gained it",
                "class-feature-feat": "it is a class feature's feat",
                "augment-locked": "it is not an augmentable at-will power",
              })[reason] ?? reason,
          )
          .join("; ")}.`,
        occurrenceId: choice.selectedOccurrenceId,
        ruleOrdinal: choice.ruleOrdinal,
      });
    const selectedEntity =
      selectedDefinitionId === undefined
        ? undefined
        : index.get(selectedDefinitionId);
    const prerequisiteScope =
      selectedEntity?.prerequisites === undefined ||
      selectedEntity.prerequisites.trim().length === 0
        ? prerequisiteScopes.get(String(input.level))!
        : prerequisiteScopeAt(prerequisiteLevel(choice));
    const prerequisite = evaluatePrerequisite(
      namedGainChoiceIds.has(choice.id)
        ? undefined
        : selectedEntity?.prerequisites,
      {
        ...withoutOwnedDefinitions(
          prerequisiteScope.context,
          selectionSetAside(choice),
        ),
        ...(selectedEntity === undefined ? {} : { subject: selectedEntity }),
      },
    );
    const exactOwnedPrerequisite =
      selectedEntity?.prerequisites !== undefined &&
      !/[;,]/.test(selectedEntity.prerequisites) &&
      evaluateRequires(
        parseRequires(selectedEntity.prerequisites),
        prerequisiteScope.expressionContext,
      );
    if (prerequisite.status === "unverified")
      diagnostics.push({
        severity: "warning",
        code: "prerequisite.unverified",
        message: `The selected ${choice.type} has a legacy prerequisite that is not yet machine-verified: ${selectedDefinitionId ?? "unknown"}`,
        occurrenceId: choice.selectedOccurrenceId,
        ruleOrdinal: choice.ruleOrdinal,
      });
    if (prerequisite.status === "failed")
      diagnostics.push({
        severity: "error",
        code: "prerequisite.failed",
        message: `The selected ${choice.type} does not satisfy its prerequisite: ${selectedEntity?.prerequisites ?? "unknown"}.`,
        occurrenceId: choice.selectedOccurrenceId,
        ruleOrdinal: choice.ruleOrdinal,
      });
    // The pick's occurrence diagnostic (occurrence.source-unentitled,
    // occurrence.campaign-restricted) speaks for a permission reason.
    const rulesReasons =
      selected?.reasons.filter((reason) => !PERMISSION_REASONS.has(reason)) ??
      [];
    if (
      rulesReasons.some(
        (reason) =>
          reason !== "prerequisite" &&
          reason !== "prerequisite-unverified" &&
          // A redundant pick is harmless, not an error.
          reason !== "already-class-skill" &&
          (reason !== "category" || !exactOwnedPrerequisite),
      )
    )
      diagnostics.push({
        severity: "error",
        code: "choice.ineligible",
        message: `The selected ${choice.type} is not eligible: ${rulesReasons.join(", ")}.`,
        occurrenceId: choice.selectedOccurrenceId,
        ruleOrdinal: choice.ruleOrdinal,
      });
    // A saved house-rule flag stands only while the pick is still ineligible.
    // One that now passes every check (a prerequisite the parser has since
    // learned to read, a training gained later) is rules-legal again.
    if (
      selectedOccurrence?.legality === "houserule" &&
      selected?.eligible === true &&
      prerequisite.status === "satisfied"
    )
      nowLegalOccurrenceIds.add(selectedOccurrence.id);
  }
  if (nowLegalOccurrenceIds.size > 0) {
    occurrences = occurrences.map((occurrence) =>
      nowLegalOccurrenceIds.has(occurrence.id)
        ? { ...occurrence, legality: "rules-legal" }
        : occurrence,
    );
    for (let index = diagnostics.length - 1; index >= 0; index -= 1) {
      const diagnostic = diagnostics[index]!;
      if (
        diagnostic.code === "occurrence.houserule" &&
        diagnostic.occurrenceId !== undefined &&
        nowLegalOccurrenceIds.has(diagnostic.occurrenceId)
      )
        diagnostics.splice(index, 1);
    }
  }
  // Legacy EquipLoot/MeetsItemRequirement: an equipped item whose
  // Requirement the character does not meet is "custom equipment", a house
  // rule. It stays equipped and its rules still apply (ShouldExecute ignores
  // the flag); an unequipped one is not reported.
  const activeIds = new Set(
    occurrences.map((occurrence) => key(occurrence.definitionId)),
  );
  let itemRequirementUnmet = false;
  for (const entry of inventory) {
    if (entry.equippedQuantity <= 0 || entry.quantity <= 0) continue;
    entry.definitionIds.forEach((definitionId, definitionIndex) => {
      const entity = index.get(definitionId);
      if (entity === undefined || meetsItemRequirement(entity, activeIds))
        return;
      itemRequirementUnmet = true;
      diagnostics.push({
        severity: "warning",
        code: "item.requirement-unmet",
        message: `${entry.name ?? entity.name}: ${field(entity, "Requirement") ?? ""}`,
        // The holding's own occurrence ID (as inventoryOccurrences names
        // it), so the issue can land on its Inventory row.
        occurrenceId: `${entry.id}:definition:${definitionIndex}`,
      });
    });
  }
  // A held item (or enchantment) the campaign does not use, equipped or
  // not, is reported on its holding like an unmet item requirement (D116).
  for (const entry of inventory) {
    if (entry.quantity <= 0 || entry.acquiredLevel > input.level) continue;
    entry.definitionIds.forEach((definitionId, definitionIndex) => {
      const entity = index.get(definitionId);
      if (entity === undefined || !isCampaignRestricted(entity)) return;
      diagnostics.push({
        severity: "warning",
        code: "item.campaign-restricted",
        message: `${entity.name} is not used in this campaign.`,
        occurrenceId: `${entry.id}:definition:${definitionIndex}`,
      });
    });
  }
  const complete =
    converged &&
    !diagnostics.some((diagnostic) => diagnostic.code === "choice.required");
  const legal =
    converged &&
    !diagnostics.some(
      (diagnostic) =>
        (diagnostic.severity === "error" &&
          diagnostic.code !== "choice.required") ||
        diagnostic.code === "prerequisite.unverified" ||
        diagnostic.code === "occurrence.campaign-restricted" ||
        diagnostic.code === "item.campaign-restricted",
    ) &&
    !itemRequirementUnmet &&
    !occurrences.some((occurrence) => occurrence.legality === "houserule");
  const activeDefinitionIds = occurrences.map(
    (occurrence) => occurrence.definitionId,
  );
  const beastCompanion = prerequisiteContextOnly
    ? undefined
    : evaluateBeastCompanion({
        level: input.level,
        occurrences,
        stats: evaluatedStats,
        fieldsOf: (entity) => applyFieldOverlays(entity, overlays),
        content: index,
      });
  const associates = prerequisiteContextOnly
    ? []
    : evaluateAssociates({
        level: input.level,
        occurrences,
        stats: evaluatedStats,
        content: index,
      });
  const powers =
    prerequisiteContextOnly || input.includePowers === false
      ? []
      : evaluatePowers({
          level: input.level,
          activeDefinitionIds,
          inventory,
          stats: evaluatedStats,
          overlays,
          textStrings: text,
          textContributions,
          equipment,
          occurrences,
          entities: evaluationEntities,
          ...(beastCompanion === undefined
            ? {}
            : { beastCompanion: beastCompanion.statistics }),
        });
  const activeOccurrenceIds = new Set(occurrences.map(({ id }) => id));
  const replacedSelections = choices.flatMap((choice) => {
    if (choice.type !== "Replacement") return [];
    const selected =
      choice.selectedOccurrenceId === undefined ||
      activeOccurrenceIds.has(choice.selectedOccurrenceId)
        ? undefined
        : (savedById.get(choice.selectedOccurrenceId) ??
          autoReplacements.get(choice.selectedOccurrenceId));
    return selected === undefined ? [] : [selected];
  });
  const replacedSelectionIds = new Set(replacedSelections.map(({ id }) => id));
  /** Names a requires expression needs absent ("!X"), under any nesting. */
  const negatedNames = (
    expression: RequiresExpression,
    negated = false,
  ): string[] => {
    switch (expression.kind) {
      case "owned":
        return negated ? [expression.token] : [];
      case "category":
        return [];
      case "not":
        return negatedNames(expression.operand, !negated);
      case "and":
      case "or":
        return expression.operands.flatMap((operand) =>
          negatedNames(operand, negated),
        );
    }
  };
  const dormantSelections = saved.flatMap((occurrence): DormantSelection[] => {
    if (
      occurrence.kind !== "choice" ||
      occurrence.parentId === undefined ||
      occurrence.ruleOrdinal === undefined ||
      activeOccurrenceIds.has(occurrence.id) ||
      displacedIds.has(occurrence.id) ||
      replacedSelectionIds.has(occurrence.id) ||
      droppedSelectSlots.has(
        `${occurrence.parentId}:${occurrence.ruleOrdinal}:${occurrence.choiceIndex ?? 0}`,
      )
    )
      return [];
    const provider = occurrences.find(({ id }) => id === occurrence.parentId);
    const providerDefinition =
      provider === undefined ? undefined : index.get(provider.definitionId);
    if (provider === undefined || providerDefinition === undefined) return [];
    const rule = parseRules(
      providerDefinition.id,
      providerDefinition.rules,
    ).find((candidate) => candidate.source.ordinal === occurrence.ruleOrdinal);
    if (
      rule?.kind !== "select" ||
      rule.requires === undefined ||
      !activeAt(rule, input.level) ||
      ruleRequiresMet(rule.requires, provider, occurrences, expressionContext)
    )
      return [];
    const names = negatedNames(parseRequires(rule.requires));
    const blockedBy = occurrences.filter((candidate) => {
      const entity = index.get(candidate.definitionId);
      return (
        entity !== undefined &&
        names.some((token) =>
          evaluateRequires(
            { kind: "owned", token },
            { ...expressionContext, owned: [entity], namedOwned: [entity] },
          ),
        )
      );
    });
    return [
      {
        occurrence,
        providerOccurrenceId: provider.id,
        ruleOrdinal: occurrence.ruleOrdinal,
        ...(rule.name === undefined ? {} : { slotName: rule.name }),
        slotType: rule.type,
        requires: rule.requires,
        blockedBy,
      },
    ];
  });
  traceEvaluationState(equipment, expressionContext);
  const prerequisiteLines = prerequisiteDisplayLines(evaluationEntities).lines;
  const evaluated: EvaluatedCharacter = {
    level: input.level,
    converged,
    iterations,
    complete,
    legal,
    occurrences,
    ...(replacedSelections.length === 0 ? {} : { replacedSelections }),
    ...(dormantSelections.length === 0 ? {} : { dormantSelections }),
    activeDefinitionIds,
    activeDefinitions,
    choices,
    stats: evaluatedStats,
    textStrings: text,
    textContributions,
    overlays,
    powers,
    loadoutSlotContext: {
      ...slotContext,
      // Native SlotManip reads the "Ring Slots" stat (Level 1's +2).
      ...(ringSlots === undefined
        ? {}
        : { ringSlots: Number(ringSlots.value) || 0 }),
    },
    ...(beastCompanion === undefined ? {} : { beastCompanion }),
    ...(associates.length === 0 ? {} : { associates }),
    ...(itemSets.itemSets.length === 0 ? {} : { itemSets: itemSets.itemSets }),
    ...(Object.keys(prerequisiteLines).length === 0
      ? {}
      : { prerequisiteLines }),
    suggestions,
    diagnostics,
  };
  if (resolvedCounts.size > 0)
    selectCountResolutions.set(evaluated, {
      resolved: resolvedCounts,
      asAssumed: countsAsAssumed,
    });
  return evaluated;
}

export function evaluateCharacter(
  input: EvaluationInput,
  entities: readonly ContentEntity[],
  options: EvaluationOptions = {},
): EvaluatedCharacter {
  let evaluated = evaluateCharacterInternal(
    input,
    entities,
    false,
    undefined,
    options,
  );
  // A count formula's slots (D121) follow abilities the first pass computed
  // after its choices; a pass on the resolved counts settles them, since
  // what those slots hold doesn't change the abilities they follow.
  for (let pass = 1; pass < 3; pass += 1) {
    const counts = selectCountResolutions.get(evaluated);
    if (counts === undefined || counts.asAssumed) break;
    evaluated = evaluateCharacterInternal(
      input,
      entities,
      false,
      undefined,
      options,
      counts.resolved,
    );
  }
  options.onProgress?.({ completed: 1, total: 1 });
  return evaluated;
}

function selectCountKey(providerId: string, ruleOrdinal: number): string {
  return `${providerId}\0${ruleOrdinal}`;
}

/** Each top-level evaluation's resolved count formulas (D121), and whether
 *  the pass assumed exactly those counts. */
const selectCountResolutions = new WeakMap<
  EvaluatedCharacter,
  {
    readonly resolved: ReadonlyMap<string, number>;
    readonly asAssumed: boolean;
  }
>();

/**
 * Native ProcessModify with neither `name` nor `select` walks the
 * provider's child list up to the rule's cursor and modifies the element of
 * the last child created so far. ExecuteRules runs the provider's rules in
 * order, and each grant and replace makes one child (VerifyChild) and each
 * select `number` children, whatever their level or conditions; drops and
 * other statements make none. So the target is the preceding grant's record
 * (FindGrantElement) or what the preceding replace, or the preceding
 * select's last slot, chose. With no child yet, or an empty slot, nothing is
 * modified (Gauntlets of Brilliance makes only Light at-will, Student of
 * Battle only Inspiring Word daily).
 */
function precedingChildTarget(
  rule: ModifyRule,
  providerRules: readonly ExecutableRule[],
  provider: CharacterOccurrence,
  occurrences: readonly CharacterOccurrence[],
  index: RulesIndex,
): string | undefined {
  let child: ExecutableRule | undefined;
  for (const candidate of providerRules) {
    if (candidate.source.ordinal >= rule.source.ordinal) break;
    if (
      candidate.kind === "grant" ||
      candidate.kind === "replace" ||
      (candidate.kind === "select" && candidate.number > 0)
    )
      child = candidate;
  }
  if (child === undefined) return undefined;
  const childRule = child;
  const lastSlot = childRule.kind === "select" ? childRule.number - 1 : 0;
  const created = occurrences.find(
    (occurrence) =>
      occurrence.parentId === provider.id &&
      occurrence.ruleOrdinal === childRule.source.ordinal &&
      (childRule.kind !== "select" ||
        (occurrence.choiceIndex ?? 0) === lastSlot),
  );
  if (created !== undefined) return created.definitionId;
  // A grant whose record another provider already supplies makes no
  // occurrence of its own; native still targets the granted record.
  return childRule.kind === "grant"
    ? index.find(childRule.name, childRule.type)?.id
    : undefined;
}

function overlay(
  rule: ModifyRule,
  provider: CharacterOccurrence,
  providerRules: readonly ExecutableRule[],
  occurrences: readonly CharacterOccurrence[],
  index: RulesIndex,
  baseItemIds: ReadonlyMap<string, string>,
): FieldOverlay {
  // Native ProcessModify: `BaseItem` is the holding's base record while
  // EquipLoot executes its enchantment (Heartwood Spear's spear), and
  // nothing otherwise. `this` with conditions (`requires`, `wearing`; met,
  // or the rule would not run) modifies the providing record itself
  // (Unforgettable Cudgel's `_PowerstatKeywords` for a Divine character).
  // Without conditions it does nothing here: content-pack import already
  // wrote it into the record, as native ParseOneRule does at load
  // (legacy-wotc self-modify.ts).
  const self = rule.name !== undefined && key(rule.name) === "this";
  if (self || (rule.name !== undefined && key(rule.name) === "baseitem")) {
    const conditional = Boolean(rule.requires || rule.wearing);
    const targetId = self
      ? conditional
        ? provider.definitionId
        : undefined
      : (baseItemIds.get(provider.id) ??
        baseItemIds.get(key(provider.definitionId)));
    return {
      providerOccurrenceId: provider.id,
      targetDefinitionIds: targetId === undefined ? [] : [targetId],
      targetName: rule.name,
      field: rule.field,
      ...(rule.value === undefined ? {} : { value: rule.value }),
      ...(rule.listAddition === undefined
        ? {}
        : { listAddition: rule.listAddition }),
      ...(rule.dieIncrease === undefined
        ? {}
        : { dieIncrease: rule.dieIncrease }),
    };
  }
  if (rule.name === undefined && rule.select === undefined) {
    const target = precedingChildTarget(
      rule,
      providerRules,
      provider,
      occurrences,
      index,
    );
    return {
      providerOccurrenceId: provider.id,
      targetDefinitionIds: target === undefined ? [] : [target],
      ...(rule.type === undefined ? {} : { targetType: rule.type }),
      field: rule.field,
      ...(rule.value === undefined ? {} : { value: rule.value }),
      ...(rule.listAddition === undefined
        ? {}
        : { listAddition: rule.listAddition }),
      ...(rule.dieIncrease === undefined
        ? {}
        : { dieIncrease: rule.dieIncrease }),
    };
  }
  // `modify select="X"` targets only what the select named X chose (the
  // Dilettante power, Unexpected Flourish's spell), not every occurrence.
  const occurrencesById =
    rule.select === undefined
      ? undefined
      : new Map(occurrences.map((occurrence) => [occurrence.id, occurrence]));
  const chosenBySelect = (occurrence: CharacterOccurrence): boolean => {
    if (rule.select === undefined || occurrencesById === undefined) return true;
    const parent =
      occurrence.parentId === undefined
        ? undefined
        : occurrencesById.get(occurrence.parentId);
    const parentEntity =
      parent === undefined ? undefined : index.get(parent.definitionId);
    return (
      parentEntity !== undefined &&
      occurrence.ruleOrdinal !== undefined &&
      parseRules(parentEntity.id, parentEntity.rules).some(
        (candidate) =>
          candidate.kind === "select" &&
          candidate.source.ordinal === occurrence.ruleOrdinal &&
          key(candidate.name ?? "") === key(rule.select ?? ""),
      )
    );
  };
  const targetDefinitionIds = occurrences.flatMap((occurrence) => {
    const entity = index.get(occurrence.definitionId);
    if (entity === undefined || !chosenBySelect(occurrence)) return [];
    return (rule.name === undefined ||
      key(entity.name) === key(rule.name) ||
      key(entity.id) === key(rule.name)) &&
      (rule.type === undefined || key(entity.type) === key(rule.type))
      ? [entity.id]
      : [];
  });
  return {
    providerOccurrenceId: provider.id,
    targetDefinitionIds,
    ...(rule.name === undefined ? {} : { targetName: rule.name }),
    ...(rule.type === undefined ? {} : { targetType: rule.type }),
    field: rule.field,
    ...(rule.value === undefined ? {} : { value: rule.value }),
    ...(rule.listAddition === undefined
      ? {}
      : { listAddition: rule.listAddition }),
    ...(rule.dieIncrease === undefined
      ? {}
      : { dieIncrease: rule.dieIncrease }),
  };
}

/**
 * A record's fields as native C_RulesElementField reads them: every `modify`
 * overlay that targets it (see item-fields.ts `overlayTargets`) applied in
 * order over its own specifics.
 */
export function applyFieldOverlays(
  entity: ContentEntity,
  overlays: readonly FieldOverlay[],
): Readonly<Record<string, string>> {
  return overlaidFields(entity, overlays);
}
