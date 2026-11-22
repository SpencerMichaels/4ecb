import {
  applyCharacterCommand,
  type CharacterBuild,
  type CharacterCommand,
  type CharacterRecord,
  type BuildOccurrence,
} from "@4ecb/character-domain";
import {
  contentEntitiesById,
  type ContentEntity,
  type ContentProvenance,
} from "@4ecb/content-domain";
import {
  classifyPowerEntity,
  deityDomainsText,
  powerActionLabel,
} from "@4ecb/sheet-model";
import {
  ABILITY_SCORE_NAMES,
  choiceHeading,
  choiceName,
  commandForEvaluatedChoice,
  findBuildChildIndex,
  isInternalChoiceType,
  matchingDeityAlignmentClasses,
  parseRules,
  PERMISSION_REASONS,
  pointBuyCostToRaise,
  type AbilityScoreName,
  type SelectRule,
} from "@4ecb/rules-engine";
import type {
  CandidateDecision,
  EvaluatedCharacter,
  EvaluatedChoice,
  EvaluatedStat,
} from "@4ecb/rules-engine";

import type { ChoiceAccordionStatus } from "./ChoiceAccordionItem";
import type { IconName } from "./Icon";
import { createLevelFrame } from "./new-character";
import { entityVisualTone, type LegacyVisualTone } from "./visual-language";

export const MAX_CHARACTER_LEVEL = 30;

export interface PointBuyStepControl {
  readonly ariaLabel: string;
  readonly disabled: boolean;
  readonly title: string;
}

export function pointBuyStepControl(
  ability: string,
  score: number,
  direction: "decrement" | "increment",
): PointBuyStepControl {
  if (direction === "decrement") {
    if (score <= 8) {
      return {
        ariaLabel:
          score === 8
            ? `Cannot lower ${ability}; already at point-buy minimum of 8`
            : `Cannot lower ${ability}; below point-buy minimum of 8`,
        disabled: true,
        title: score === 8 ? "Minimum 8" : "Below point-buy range",
      };
    }
    const refund = pointBuyCostToRaise(score - 1);
    return {
      ariaLabel:
        refund === undefined
          ? `Lower ${ability} to ${score - 1}; refund unavailable outside point-buy range`
          : `Lower ${ability} to ${score - 1}; refund ${refund} ${refund === 1 ? "point" : "points"}`,
      disabled: false,
      title:
        refund === undefined
          ? "Refund unavailable"
          : `Refunds ${refund} ${refund === 1 ? "point" : "points"}`,
    };
  }

  if (score >= 18) {
    return {
      ariaLabel:
        score === 18
          ? `Cannot raise ${ability}; already at point-buy maximum of 18`
          : `Cannot raise ${ability}; above point-buy maximum of 18`,
      disabled: true,
      title: score === 18 ? "Maximum 18" : "Above point-buy range",
    };
  }
  const cost = pointBuyCostToRaise(score);
  return {
    ariaLabel:
      cost === undefined
        ? `Raise ${ability} to ${score + 1}; cost unavailable outside point-buy range`
        : `Raise ${ability} to ${score + 1}; costs ${cost} ${cost === 1 ? "point" : "points"}`,
    disabled: false,
    title:
      cost === undefined
        ? "Cost unavailable"
        : `Costs ${cost} ${cost === 1 ? "point" : "points"}`,
  };
}

/** "Dwarf Paladin" for the sidebar; the level is its own control there. */
/** "Dwarf Paladin 7", or "Level 1" before a race or class is chosen. */
export function characterHeaderSubtitle(
  race: string | undefined,
  characterClass: string | undefined,
  level?: number,
): string {
  const identity = [race?.trim(), characterClass?.trim()]
    .filter((value): value is string => Boolean(value))
    .join(" ");
  if (level === undefined) return identity;
  return identity === "" ? `Level ${level}` : `${identity} ${level}`;
}

export function choiceLevel(choice: EvaluatedChoice): number {
  return choice.level;
}

export function choicesAtLevel(
  level: number,
  evaluation: EvaluatedCharacter | undefined,
): readonly EvaluatedChoice[] {
  return (
    evaluation?.choices.filter(
      (choice) =>
        choiceLevel(choice) === level &&
        evaluation.occurrences.find(
          (occurrence) => occurrence.id === choice.providerOccurrenceId,
        )?.kind !== "inventory",
    ) ?? []
  );
}

export function evaluationAtHorizon(
  evaluation: EvaluatedCharacter | undefined,
  horizon: number | undefined,
): EvaluatedCharacter | undefined {
  return evaluation?.level === horizon ? evaluation : undefined;
}

/**
 * Empty future frames make levels browseable but do not by themselves extend
 * the saved plan. Keep evaluating any level that is current, visible, or owns
 * authored character state.
 */
export function planningEvaluationHorizon(
  build: CharacterBuild,
  selectedLevel: number,
): number {
  const authoredOccurrenceLevel = (occurrence: BuildOccurrence): number =>
    occurrence.children.reduce(
      (level, child) => Math.max(level, authoredOccurrenceLevel(child)),
      occurrence.acquiredLevel,
    );
  let horizon = Math.max(build.effectiveLevel, selectedLevel);
  for (const frame of build.levels) {
    if (frame.root.children.length > 0)
      horizon = Math.max(
        horizon,
        frame.level,
        ...frame.root.children.map(authoredOccurrenceLevel),
      );
    if (frame.userEdit !== undefined)
      horizon = Math.max(
        horizon,
        frame.level,
        authoredOccurrenceLevel(frame.userEdit.root),
      );
  }
  for (const occurrence of build.grabbag)
    horizon = Math.max(horizon, authoredOccurrenceLevel(occurrence));
  for (const alternate of build.alternates)
    horizon = Math.max(horizon, authoredOccurrenceLevel(alternate.choice));
  return horizon;
}

export function abilityScoreBonus(stat: EvaluatedStat | undefined): number {
  if (stat === undefined) return 0;
  let bonus = 0;
  for (const contribution of stat.contributions) {
    if (!contribution.applied || contribution.providerId === "base-abilities")
      continue;
    const parsed =
      contribution.numericValue ?? Number.parseFloat(contribution.value);
    if (Number.isFinite(parsed)) bonus += parsed;
  }
  return bonus;
}

export function abilityScoreAdjustment(
  entity: ContentEntity | undefined,
  ability: string,
): number {
  if (entity === undefined) return 0;
  return parseRules(entity.id, entity.rules).reduce((total, rule) => {
    if (
      rule.kind !== "statadd" ||
      rule.name.trim().toLocaleLowerCase() !==
        ability.trim().toLocaleLowerCase() ||
      rule.requires !== undefined ||
      rule.condition !== undefined ||
      rule.wearing !== undefined ||
      rule.notWearing !== undefined
    )
      return total;
    const value = Number(rule.value);
    return Number.isFinite(value) ? total + value : total;
  }, 0);
}

export type RaceAbilityScoreCell =
  | { readonly kind: "none" }
  | { readonly kind: "static"; readonly value: number }
  | {
      readonly kind: "choice";
      readonly definitionId: string;
      readonly value: number;
      readonly selectable: boolean;
    };

function contentReferenceIndex(
  byId: ReadonlyMap<string, ContentEntity>,
): ReadonlyMap<string, ContentEntity> {
  const index = new Map<string, ContentEntity>();
  for (const entity of byId.values()) {
    index.set(entity.id.trim().toLocaleLowerCase(), entity);
    const name = entity.name.trim().toLocaleLowerCase();
    if (!index.has(name)) index.set(name, entity);
  }
  return index;
}

/** Includes the root and every definition reached through authored grants. */
function grantedDefinitionClosure(
  root: ContentEntity | undefined,
  byId: ReadonlyMap<string, ContentEntity>,
): readonly ContentEntity[] {
  if (root === undefined) return [];
  const references = contentReferenceIndex(byId);
  const visited = new Set<string>();
  const result: ContentEntity[] = [];
  const visit = (entity: ContentEntity): void => {
    const key = entity.id.trim().toLocaleLowerCase();
    if (visited.has(key)) return;
    visited.add(key);
    result.push(entity);
    for (const rule of parseRules(entity.id, entity.rules)) {
      if (rule.kind !== "grant") continue;
      const granted = references.get(rule.name.trim().toLocaleLowerCase());
      if (granted !== undefined) visit(granted);
    }
  };
  visit(root);
  return result;
}

/** Builds the compact racial-bonus presentation used by the level-1 table. */
export function raceAbilityScoreCells(
  race: ContentEntity | undefined,
  choice: EvaluatedChoice | undefined,
  byId: ReadonlyMap<string, ContentEntity>,
): Readonly<Record<AbilityScoreName, RaceAbilityScoreCell>> {
  const fixedDefinitions = grantedDefinitionClosure(race, byId);
  const flexibleRule =
    race === undefined
      ? undefined
      : parseRules(race.id, race.rules).find(
          (rule): rule is SelectRule =>
            rule.kind === "select" &&
            rule.type.trim().toLocaleLowerCase() === "race ability bonus",
        );
  const flexibleCategories = flexibleRule?.category
    ?.split("|")
    .map((category) => category.trim().toLocaleLowerCase())
    .filter(Boolean);
  const flexibleDefinitions =
    flexibleRule === undefined
      ? []
      : [...byId.values()].filter((entity) => {
          if (entity.type.trim().toLocaleLowerCase() !== "race ability bonus")
            return false;
          if (flexibleCategories === undefined) return true;
          const identities = new Set(
            [entity.id, entity.name, ...entity.categories].map((value) =>
              value.trim().toLocaleLowerCase(),
            ),
          );
          return flexibleCategories.some((category) =>
            identities.has(category),
          );
        });
  return Object.fromEntries(
    ABILITY_SCORE_NAMES.map((ability) => {
      const flexibleDefinition = flexibleDefinitions.find(
        (entity) => abilityScoreAdjustment(entity, ability) !== 0,
      );
      if (flexibleDefinition !== undefined) {
        const candidate = choice?.candidates.find(
          (item) => item.definitionId === flexibleDefinition.id,
        );
        return [
          ability,
          {
            kind: "choice",
            definitionId: flexibleDefinition.id,
            value: abilityScoreAdjustment(flexibleDefinition, ability),
            selectable:
              candidate === undefined || isCandidateSelectable(candidate),
          },
        ] as const;
      }
      const value = fixedDefinitions.reduce(
        (total, entity) => total + abilityScoreAdjustment(entity, ability),
        0,
      );
      return [
        ability,
        value === 0
          ? ({ kind: "none" } as const)
          : ({ kind: "static", value } as const),
      ] as const;
    }),
  ) as Record<AbilityScoreName, RaceAbilityScoreCell>;
}

export function abilityScoreDisplay(
  evaluation: EvaluatedCharacter,
  ability: string,
  baseScore: number,
  pendingBonusDelta = 0,
): { readonly bonus: number; readonly total: number | string } {
  const stat = evaluation.stats[ability];
  const evaluatedBase = stat?.contributions.reduce((total, contribution) => {
    if (!contribution.applied || contribution.providerId !== "base-abilities")
      return total;
    const value =
      contribution.numericValue ?? Number.parseFloat(contribution.value);
    return Number.isFinite(value) ? total + value : total;
  }, 0);
  const baseDelta = evaluatedBase === undefined ? 0 : baseScore - evaluatedBase;
  const total = abilityScoreWithPendingDelta(
    evaluation,
    ability,
    baseDelta + pendingBonusDelta,
  );
  return {
    bonus: abilityScoreBonus(stat) + pendingBonusDelta,
    total: total ?? baseScore + pendingBonusDelta,
  };
}

/** Applies only the unevaluated click delta to an authoritative horizon score. */
export function abilityScoreWithPendingDelta(
  evaluation: EvaluatedCharacter,
  ability: string,
  pendingDelta: number,
): number | string | undefined {
  const evaluatedScore = evaluation.stats[ability]?.value;
  if (typeof evaluatedScore === "number") return evaluatedScore + pendingDelta;
  if (evaluatedScore !== undefined && Number.isFinite(Number(evaluatedScore)))
    return Number(evaluatedScore) + pendingDelta;
  return evaluatedScore;
}

export function isUnresolvedChoice(choice: EvaluatedChoice): boolean {
  return !choice.optional && choice.selectedOccurrenceId === undefined;
}

/**
 * The choice a level tab selects on arrival: its first unresolved one, or
 * none when every slot is filled, so filled slots start folded to their
 * picks instead of opening the first one's full table.
 */
export function arrivalChoiceId(
  choices: readonly EvaluatedChoice[],
): string | undefined {
  return choices.find(isUnresolvedChoice)?.id;
}

/**
 * The accordion unit a level tab opens when the user hasn't picked a
 * heading: the one holding the tab's selected choice (which selecting a
 * candidate never moves, so the page doesn't jump), else the first
 * unresolved one, else none.
 */
export function defaultAccordionUnit<Unit extends readonly EvaluatedChoice[]>(
  units: readonly Unit[],
  selectedChoiceId: string | undefined,
  unresolved: (unit: Unit) => boolean,
): Unit | undefined {
  return (
    units.find((unit) => unit.some((item) => item.id === selectedChoiceId)) ??
    units.find(unresolved)
  );
}

/**
 * What a folded accordion item says it holds, or undefined when nothing is
 * picked. A dependent flow reads as its main pick followed by each filled
 * later step under the heading that step has when open ("Revenant ·
 * Language: Elven", "Druid · Power: Pounce · …"), so a sub-choice never
 * reads as part of the main pick's name; unfilled steps are left out (the
 * item's status flags them). Slots of equal standing (a repeated group's
 * feats or powers, backgrounds, skill training) have no main pick and list
 * every pick: "Toughness, Weapon Focus".
 */
export function accordionPicksSummary(
  unit: readonly EvaluatedChoice[],
  presentation: LevelChoicePresentation,
  pickOf: (choice: EvaluatedChoice) => string | undefined,
  stepLabel: (choice: EvaluatedChoice) => string,
): string | undefined {
  const [root, ...steps] = unit;
  if (root === undefined) return undefined;
  if (presentation.dependentFlowByChoiceId.get(root.id) !== unit) {
    const picks = unit.flatMap((choice) => pickOf(choice) ?? []);
    return picks.length === 0 ? undefined : picks.join(", ");
  }
  const main = pickOf(root);
  if (main === undefined) return undefined;
  return [
    main,
    ...steps.flatMap((step) => {
      const pick = pickOf(step);
      return pick === undefined ? [] : [`${stepLabel(step)}: ${pick}`];
    }),
  ].join(" · ");
}

/** Where the player left a Build level tab: its open accordion item (null:
 *  all folded) and selected choice, remembered for the editing session. */
export interface LevelTabVisit {
  readonly open: string | null;
  readonly choiceId: string | undefined;
}

/**
 * The accordion override a level tab arrives with. The first visit has none,
 * so the tab arrives with its filled slots folded and its first unresolved
 * slot open; every later visit reopens what was open when the player left
 * (`remembered`). An override for another tab is dropped either way.
 */
export function arrivalAccordionOverride(
  current: { readonly tab: string; readonly key: string | null } | undefined,
  tab: string,
  remembered: LevelTabVisit | undefined,
): { readonly tab: string; readonly key: string | null } | undefined {
  if (remembered !== undefined) return { tab, key: remembered.open };
  return current?.tab === tab ? current : undefined;
}

export interface LevelChoiceProgress {
  readonly completed: number;
  readonly required: number;
  readonly state: "none" | "partial" | "complete";
}

/** Summarizes required evaluated choices for one level in the advancement rail. */
export function levelChoiceProgress(
  choices: readonly EvaluatedChoice[],
): LevelChoiceProgress {
  const requiredChoices = choices.filter((choice) => !choice.optional);
  const completed = requiredChoices.filter(
    (choice) => choice.selectedOccurrenceId !== undefined,
  ).length;
  return {
    completed,
    required: requiredChoices.length,
    state:
      completed === 0
        ? "none"
        : completed === requiredChoices.length
          ? "complete"
          : "partial",
  };
}

export type LevelRailChoiceStatus =
  "future" | "planned-partial" | "planned-complete" | "incomplete" | "complete";

export function levelRailChoiceStatus(
  choices: readonly EvaluatedChoice[],
  reached: boolean,
  additionalUnresolved = 0,
): LevelRailChoiceStatus {
  if (reached)
    return additionalUnresolved > 0 || choices.some(isUnresolvedChoice)
      ? "incomplete"
      : "complete";
  const progress = levelChoiceProgress(choices);
  return progress.state === "complete"
    ? "planned-complete"
    : progress.state === "partial"
      ? "planned-partial"
      : "future";
}

/** A level's ordinary retrain (the Retraining tab's). An unlabelled
 *  optional swap a feat offers (Novice Power's multiclass swap) is a
 *  Build-tab row, so the engine's flag decides, not the missing label. */
export function isOptionalRetrainingChoice(choice: EvaluatedChoice): boolean {
  return choice.type === "Replacement" && choice.retraining === true;
}

/** Which kind of thing a retrain replaces: a skill, a feat, a power or (Martial
 *  Power p. 42) a beast companion. */
export type RetrainingCategory = "skill" | "feat" | "power" | "companion";

export function retrainingCategory(
  type: string | undefined,
): RetrainingCategory | undefined {
  const normalized = type?.trim().toLocaleLowerCase();
  if (normalized === "skill training" || normalized === "skill") return "skill";
  if (
    normalized === "feat" ||
    normalized === "power" ||
    normalized === "companion"
  )
    return normalized;
  return undefined;
}

export function isBuildPresetChoice(choice: EvaluatedChoice): boolean {
  return ["build", "class build"].includes(
    choice.type.trim().toLocaleLowerCase(),
  );
}

/**
 * The level's choices that get Build-tab section tabs: not character
 * details (Details tab), the optional retrain (Retraining tab) or a build
 * preset (shown inside the Class section).
 */
export function primaryLevelBuildChoices(
  choices: readonly EvaluatedChoice[],
): readonly EvaluatedChoice[] {
  return choices.filter(
    (choice) =>
      !isCharacterDetailChoice(choice) &&
      !isOptionalRetrainingChoice(choice) &&
      !isBuildPresetChoice(choice),
  );
}

/**
 * Whether the Build tab shows "No choices need attention" for a level:
 * nothing would be displayed as a section tab. Level 1 always has its
 * Ability Scores tab. Decided from the displayed sections, never from the
 * raw choice list, which carries the optional retrain at every level ≥ 2.
 */
export function showsLevelChoiceEmptyState(
  level: number,
  displayedSections: readonly unknown[],
): boolean {
  return level !== 1 && displayedSections.length === 0;
}

export type ChoiceSelectionTableKind =
  | "feat"
  | "power"
  | "class"
  | "feature"
  | "deity"
  | "background"
  | "preset"
  | "option";

/**
 * Choice types whose options are bare labels (no rules text to read), shown
 * as buttons when there are few of them. Every other choice is a table, even
 * a short one, so options such as racial traits, languages or familiars can
 * be inspected before choosing.
 */
const BUTTON_CHOICE_TYPES = new Set([
  "gender",
  "alignment",
  "proficiency",
  "god fragment",
  "background choice",
]);

export function choiceSelectionTableKind(
  choice: EvaluatedChoice,
): ChoiceSelectionTableKind | undefined {
  const type = choice.type.trim().toLocaleLowerCase();
  if (type === "feat" || type.startsWith("feat ")) return "feat";
  if (
    type === "power" ||
    /^power (at-will|encounter|daily|utility)\b/.test(type)
  )
    return "power";
  if (type === "class") return "class";
  if (type === "class feature") return "feature";
  if (type === "deity") return "deity";
  if (type === "background") return "background";
  if (
    (BUTTON_CHOICE_TYPES.has(type) || type.includes("ability increase")) &&
    (type === "background choice" || (choice.candidates?.length ?? 0) <= 8)
  )
    return undefined;
  return "option";
}

/**
 * The one multi-select table a repeated slot group shares ("N of M
 * chosen"): its slots' table kind when they are tables (feats, powers,
 * class features, and option tables such as a race's, Linguist's or a
 * campaign's language picks), else undefined, and each slot keeps its own
 * editor (button rows, swaps, ability increases).
 */
export function repeatedChoiceTableKind(
  choices: readonly EvaluatedChoice[],
): "feat" | "power" | "feature" | "option" | undefined {
  const root = choices[0];
  if (root === undefined) return undefined;
  if (root.type.trim().toLocaleLowerCase() === "replacement") return undefined;
  const kind = choiceSelectionTableKind(root);
  return kind === "feat" ||
    kind === "power" ||
    kind === "feature" ||
    kind === "option"
    ? kind
    : undefined;
}

export function contentSpecificValue(
  entity: ContentEntity,
  name: string,
): string | undefined {
  const value = entity.specifics.find(
    (field) =>
      field.name.trim().toLocaleLowerCase() === name.trim().toLocaleLowerCase(),
  )?.value;
  return value === undefined || value.trim() === "" ? undefined : value.trim();
}

/** Preserves the class record's authored Key Abilities order. */
export function classKeyAbilities(
  selectedClass: ContentEntity | undefined,
): readonly AbilityScoreName[] {
  if (selectedClass === undefined) return [];
  const authored = contentSpecificValue(selectedClass, "Key Abilities");
  if (authored === undefined) return [];
  const abilitiesByName = new Map<string, AbilityScoreName>([
    ...ABILITY_SCORE_NAMES.map(
      (ability) => [ability.toLocaleLowerCase(), ability] as const,
    ),
    ["str", "Strength"],
    ["con", "Constitution"],
    ["dex", "Dexterity"],
    ["int", "Intelligence"],
    ["wis", "Wisdom"],
    ["cha", "Charisma"],
  ]);
  const seen = new Set<AbilityScoreName>();
  return [
    ...authored.matchAll(
      /\b(?:strength|str|constitution|con|dexterity|dex|intelligence|int|wisdom|wis|charisma|cha)\b/giu,
    ),
  ].flatMap(([value]) => {
    const ability = abilitiesByName.get(value.toLocaleLowerCase());
    if (ability === undefined || seen.has(ability)) return [];
    seen.add(ability);
    return [ability];
  });
}

export function classKeyAbilitiesSentence(
  selectedClass: ContentEntity | undefined,
  abilities: readonly AbilityScoreName[] = classKeyAbilities(selectedClass),
): string | undefined {
  const className = selectedClass?.name.trim();
  if (className === undefined || className === "" || abilities.length === 0)
    return undefined;
  const article = /^[aeiou]/iu.test(className) ? "An" : "A";
  const list =
    abilities.length === 1
      ? abilities[0]
      : abilities.length === 2
        ? `${abilities[0]} and ${abilities[1]}`
        : `${abilities.slice(0, -1).join(", ")}, and ${abilities.at(-1)}`;
  return `${article} ${className}'s key ${abilities.length === 1 ? "ability is" : "abilities are"} ${list}.`;
}

/** User-facing feats and powers directly granted by an inspected definition. */
export function grantedDetailEntities(
  entity: ContentEntity,
  references: ReadonlyMap<string, ContentEntity>,
): readonly ContentEntity[] {
  const seen = new Set<string>();
  return parseRules(entity.id, entity.rules).flatMap((rule) => {
    if (rule.kind !== "grant" || rule.requires !== undefined) return [];
    const granted = references.get(rule.name.trim().toLocaleLowerCase());
    if (
      granted === undefined ||
      !["feat", "power"].includes(granted.type.trim().toLocaleLowerCase()) ||
      seen.has(granted.id.trim().toLocaleLowerCase())
    )
      return [];
    seen.add(granted.id.trim().toLocaleLowerCase());
    return [granted];
  });
}

export interface ThemePowerGroup {
  readonly level: number | undefined;
  readonly powers: readonly ContentEntity[];
}

/** Powers authored as direct grants or members of a theme's power list. */
export function themePowerGroups(
  theme: ContentEntity,
  entities: Iterable<ContentEntity>,
): readonly ThemePowerGroup[] {
  if (theme.type.trim().toLocaleLowerCase() !== "theme") return [];

  const allEntities = [...entities];
  const references = new Map<string, ContentEntity>();
  for (const entity of allEntities) {
    references.set(entity.id.trim().toLocaleLowerCase(), entity);
    const name = entity.name.trim().toLocaleLowerCase();
    if (!references.has(name)) references.set(name, entity);
  }
  const directlyGrantedPowerIds = new Set(
    grantedDetailEntities(theme, references)
      .filter((entity) => entity.type.trim().toLocaleLowerCase() === "power")
      .map((entity) => entity.id.trim().toLocaleLowerCase()),
  );
  const themeValues = new Set(
    [theme.id, theme.name, ...theme.categories].map((value) =>
      value.trim().toLocaleLowerCase(),
    ),
  );
  const powers = new Map<string, ContentEntity>();
  for (const entity of allEntities) {
    if (entity.type.trim().toLocaleLowerCase() !== "power") continue;
    const entityId = entity.id.trim().toLocaleLowerCase();
    const isThemePower = entity.specifics.some(
      (field) =>
        ["class", "_themepower"].includes(
          field.name.trim().toLocaleLowerCase(),
        ) && themeValues.has(field.value.trim().toLocaleLowerCase()),
    );
    if (isThemePower || directlyGrantedPowerIds.has(entityId))
      powers.set(entityId, entity);
  }

  const groups = new Map<number | undefined, ContentEntity[]>();
  for (const power of powers.values()) {
    const authoredLevel = contentSpecificValue(power, "Level");
    const parsedLevel =
      authoredLevel !== undefined && /^\d+$/.test(authoredLevel)
        ? Number(authoredLevel)
        : undefined;
    const level =
      parsedLevel !== undefined && parsedLevel > 0
        ? parsedLevel
        : directlyGrantedPowerIds.has(power.id.trim().toLocaleLowerCase())
          ? 1
          : undefined;
    const group = groups.get(level) ?? [];
    group.push(power);
    groups.set(level, group);
  }

  return [...groups.entries()]
    .sort(([left], [right]) => {
      if (left === undefined) return right === undefined ? 0 : 1;
      if (right === undefined) return -1;
      return left - right;
    })
    .map(([level, groupedPowers]) => ({
      level,
      powers: groupedPowers.sort((left, right) =>
        left.name.localeCompare(right.name, undefined, { sensitivity: "base" }),
      ),
    }));
}

export function choiceTableSummary(
  entity: ContentEntity,
  kind: ChoiceSelectionTableKind,
): string | undefined {
  if (kind === "deity") return contentSpecificValue(entity, "Alignment");
  if (kind === "preset") return firstSentence(entity.description);
  // Any other option summarizes itself by its authored one-line Short
  // Description when it has one (a feat's benefit, a pact's "You have the Fey
  // pact."); its flavor is often a paragraph. Without one, feats and classes
  // show nothing, features their first sentence and other options their
  // flavor or description.
  const short = contentSpecificValue(entity, "Short Description")?.trim();
  if (short) return short;
  if (kind === "feat" || kind === "class") return undefined;
  if (kind === "feature") return firstSentence(entity.description);
  return entity.flavor?.trim() || entity.description.trim() || undefined;
}

/** Presentation-only synopsis for deity selection rows. */
export function deityTableDescription(
  entity: ContentEntity,
): string | undefined {
  return firstSentence(entity.description);
}

const deityDomainTexts = new WeakMap<
  ReadonlyMap<string, ContentEntity>,
  WeakMap<ContentEntity, string | null>
>();

/**
 * The Deity table's Domains column: the deity's domain names
 * (`deityDomainsText`), resolved by ID in the content's entity map and
 * cached per map and record, so sorting and filtering re-read nothing.
 */
export function deityTableDomains(
  entity: ContentEntity,
  byId: ReadonlyMap<string, ContentEntity>,
): string | undefined {
  let texts = deityDomainTexts.get(byId);
  if (texts === undefined) {
    texts = new WeakMap();
    deityDomainTexts.set(byId, texts);
  }
  let text = texts.get(entity);
  if (text === undefined) {
    text =
      deityDomainsText(entity, (id) =>
        byId.get(id.trim().toLocaleLowerCase()),
      ) ?? null;
    texts.set(entity, text);
  }
  return text ?? undefined;
}

/** Skills listed by the authored background metadata, without prose inference. */
export function backgroundAssociatedSkills(
  entity: ContentEntity,
): string | undefined {
  return contentSpecificValue(entity, "Associated Skills");
}

export interface LabeledDescription {
  readonly label?: string;
  readonly description?: string;
}

/** Splits legacy fields such as `Defender. You are durable...` for table use. */
export function splitLabeledDescription(
  value: string | undefined,
): LabeledDescription {
  const normalized = value?.trim();
  if (!normalized) return {};
  const separator = normalized.indexOf(".");
  const lead = (separator < 0 ? normalized : normalized.slice(0, separator))
    .trim()
    .split(/\s+/)[0];
  const description =
    separator < 0 ? undefined : normalized.slice(separator + 1).trim();
  return {
    ...(lead ? { label: lead } : {}),
    ...(description ? { description } : {}),
  };
}

export function firstSentence(value: string | undefined): string | undefined {
  const normalized = value?.trim().replaceAll(/\s+/g, " ");
  if (!normalized) return undefined;
  const match = normalized.match(/^.*?[.!?](?=\s|$)/);
  return match?.[0] ?? normalized;
}

export function classTableMetadata(entity: ContentEntity): {
  readonly role: LabeledDescription;
  readonly powerSource: LabeledDescription;
} {
  return {
    role: splitLabeledDescription(contentSpecificValue(entity, "Role")),
    powerSource: splitLabeledDescription(
      contentSpecificValue(entity, "Power Source"),
    ),
  };
}

/** Feature types whose name heads the internal-type choices they offer. */
const CHOICE_FEATURE_TYPES = new Set(["class feature", "racial trait"]);

/** Provider types that are build structure, not something the player
 *  picked or recognizes ("Level 4", the level-1 rules). */
const STRUCTURAL_PROVIDER_TYPES = new Set(["level", "level1rules"]);

/** The player-recognizable element whose rules make `choice` (a feat, a
 *  power, a race), never a level or the level-1 rules. */
export function choiceProviderName(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  resolveEntity: (reference: string) => ContentEntity | undefined,
): string | undefined {
  const provider = evaluation.occurrences.find(
    (occurrence) => occurrence.id === choice.providerOccurrenceId,
  );
  const entity =
    provider === undefined ? undefined : resolveEntity(provider.definitionId);
  return entity === undefined ||
    STRUCTURAL_PROVIDER_TYPES.has(entity.type.trim().toLocaleLowerCase())
    ? undefined
    : entity.name;
}

/**
 * Recovers the authored parent feature behind a generic nested select. The
 * evaluator keeps the provider occurrence, while shared candidate categories
 * provide a fallback for unresolved or partially materialized legacy builds;
 * failing both, the element that makes the choice (a feat, a power) names
 * it, so its internal type ("Class Feature") never shows.
 */
export function contextualChoiceName(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  resolveEntity: (reference: string) => ContentEntity | undefined,
): string | undefined {
  // Internal container types (a nested feature select, a hexblade's Pact
  // Choice trait package, a breath power's racial-trait ability) take their
  // feature's name.
  if (!isInternalChoiceType(choice.type)) return undefined;
  const isFeature = (
    entity: ContentEntity | undefined,
  ): entity is ContentEntity =>
    entity !== undefined &&
    CHOICE_FEATURE_TYPES.has(entity.type.trim().toLocaleLowerCase());

  const provider = evaluation.occurrences.find(
    (occurrence) => occurrence.id === choice.providerOccurrenceId,
  );
  const providerEntity =
    provider === undefined ? undefined : resolveEntity(provider.definitionId);
  if (isFeature(providerEntity)) return providerEntity.name;

  // The feature the offered options share, as the Build tab lists them (no
  // category mismatches). A lone option shares nothing with anything: it
  // is all an evaluation that lists only each slot's pick (the Overview's,
  // `candidateDetailLevels`) has, and its own categories would name a
  // feature the Build tab doesn't (Sylestine's Twofold Pact pick read
  // "Eldritch Pact").
  const candidateEntities = choice.candidates.flatMap((candidate) => {
    if (candidate.reasons.includes("category")) return [];
    const entity = resolveEntity(candidate.definitionId);
    return entity === undefined ? [] : [entity];
  });
  const first = candidateEntities[0];
  const sharedCategories =
    first === undefined || candidateEntities.length < 2
      ? []
      : first.categories.filter((category) =>
          candidateEntities.every((entity) =>
            entity.categories.includes(category),
          ),
        );
  return (
    sharedCategories.map(resolveEntity).find(isFeature)?.name ??
    choiceProviderName(choice, evaluation, resolveEntity)
  );
}

export interface CandidateTableTypeGroup {
  readonly key: string;
  readonly label: string;
  readonly order: number;
}

const candidateTypeOrder: Readonly<Record<string, number>> = {
  class: 10,
  race: 20,
  skill: 30,
  multiclass: 40,
  theme: 50,
  "paragon path": 60,
  "epic destiny": 70,
  paragon: 80,
  epic: 90,
  general: 100,
  other: 900,
};

function tableTypeGroup(
  label: string,
  orderLabel: string = label,
): CandidateTableTypeGroup {
  const normalized = label.trim().toLocaleLowerCase();
  const normalizedOrder = orderLabel.trim().toLocaleLowerCase();
  return {
    key: normalized.replaceAll(/[^a-z0-9]+/g, "-") || "other",
    label,
    order: candidateTypeOrder[normalizedOrder] ?? 500,
  };
}

export function powerTableLevel(entity: ContentEntity): number | undefined {
  const value = contentSpecificValue(entity, "Level");
  if (value === undefined) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function powerTableActionLabel(
  entity: ContentEntity,
): string | undefined {
  return powerActionLabel(contentSpecificValue(entity, "Action Type"));
}

export function powerTableAttackLabel(
  entity: ContentEntity,
): string | undefined {
  const attackType = contentSpecificValue(entity, "Attack Type");
  if (attackType === undefined) return undefined;

  const label = attackType
    .replaceAll(/\s+/gu, " ")
    .replaceAll(/\(\s*beast\s+\d+\s*\)/giu, "(beast)")
    .replaceAll(/\s*\((?!\s*beast\s*\))[^)]*\)/giu, "")
    .replace(/\s*,?\s+(?:centered|within|w\/in|with|from)\b.*$/iu, "")
    .replaceAll(/\s*\+\s*\d+(?:\s*reach)?\b/giu, "")
    .replaceAll(/\breach\s+\d+\b/giu, "")
    .replaceAll(/\b(ranged)(?=\d)/giu, "$1 ")
    .replaceAll(
      /\b\d+(?:(?:d|\/)\d+)?(?:st|nd|rd|th)?\b(?:\s+(?:squares?|miles?))?/giu,
      "",
    )
    .replaceAll(/\s+/gu, " ")
    .replace(/\s+([.,])/gu, "$1")
    .replace(/[.,]+$/gu, "")
    .trim();
  return label || undefined;
}

export function powerTableAttackTitle(
  entity: ContentEntity,
): string | undefined {
  const attackType = contentSpecificValue(entity, "Attack Type");
  if (attackType === undefined) return undefined;
  const target =
    contentSpecificValue(entity, "Target") ??
    contentSpecificValue(entity, "Targets");
  return target === undefined ? attackType : `${attackType} (${target})`;
}

/** The compact type shown opposite an entity name in primary detail panes. */
export function primaryDetailTypeLabel(entity: ContentEntity): string {
  if (entity.type.trim().toLocaleLowerCase() !== "power") return entity.type;
  return classifyPowerEntity(entity).compactLabel;
}

/**
 * Produces the player-facing category used by the feat/power browser. The
 * legacy feat page gives an authored subtype priority, then derives its broad
 * Race/Class/tier buckets from prerequisite references. Power categories use
 * the type of their authored Class/owner reference, with skill powers called
 * out by their dedicated metadata field.
 */
export function candidateTableTypeGroup(
  entity: ContentEntity,
  kind: Extract<ChoiceSelectionTableKind, "feat" | "power">,
  resolveEntity: (reference: string) => ContentEntity | undefined,
): CandidateTableTypeGroup {
  if (kind === "power") {
    if (contentSpecificValue(entity, "_SkillPower") !== undefined)
      return tableTypeGroup("Skill");
    const owner = (contentSpecificValue(entity, "Class") ?? "")
      .split(",")
      .map((reference) => resolveEntity(reference.trim()))
      .find((candidate) => candidate !== undefined);
    const ownerType = owner?.type.trim().toLocaleLowerCase();
    if (ownerType === "class" || ownerType === "pseudo class")
      return tableTypeGroup("Class");
    if (ownerType === "race") return tableTypeGroup("Race");
    if (ownerType === "theme")
      return tableTypeGroup(`Theme (${owner!.name})`, "Theme");
    if (ownerType === "paragon path") return tableTypeGroup("Paragon Path");
    if (ownerType === "epic destiny") return tableTypeGroup("Epic Destiny");
    const display = contentSpecificValue(entity, "Display") ?? "";
    if (/\bracial\b/i.test(display)) return tableTypeGroup("Race");
    return tableTypeGroup("Other");
  }

  const subtype = contentSpecificValue(entity, "Type");
  if (subtype !== undefined) {
    if (/\bmulticlass\b/i.test(subtype)) return tableTypeGroup("Multiclass");
    if (/\b(?:greater|lesser) style\b/i.test(subtype))
      return tableTypeGroup("Style");
    return tableTypeGroup(subtype);
  }

  const prerequisite = `${entity.prerequisites ?? ""};${entity.printPrerequisites ?? ""}`;
  const references = prerequisite
    .split(/[,;]|\bor\b|\band\b/i)
    .map((reference) => reference.trim().replace(/^[!~]+/, ""))
    .filter(Boolean);
  const referencedTypes = new Set(
    references.flatMap((reference) => {
      const direct = resolveEntity(reference);
      if (direct !== undefined) return [direct.type.trim().toLocaleLowerCase()];
      const withoutQualifier = reference.replace(
        /\s+(?:racial power|racial trait|class feature)$/i,
        "",
      );
      const qualified = resolveEntity(withoutQualifier);
      return qualified === undefined
        ? []
        : [qualified.type.trim().toLocaleLowerCase()];
    }),
  );
  if (
    referencedTypes.has("race") ||
    referencedTypes.has("racial trait") ||
    /\bracial (?:power|trait)\b/i.test(prerequisite)
  )
    return tableTypeGroup("Race");
  if (
    referencedTypes.has("class") ||
    referencedTypes.has("class feature") ||
    /\b(?:class feature|any \w+ class)\b/i.test(prerequisite)
  )
    return tableTypeGroup("Class");
  if (
    referencedTypes.has("skill") ||
    /\btrain(?:ed|ing) in\b/i.test(prerequisite)
  )
    return tableTypeGroup("Skill");
  if (/\bepic tier\b/i.test(prerequisite)) return tableTypeGroup("Epic");
  if (/\bparagon tier\b/i.test(prerequisite)) return tableTypeGroup("Paragon");
  return tableTypeGroup("General");
}

/**
 * A table whose rows band by an authored specific of their records (D042
 * amendment; languages, D116 amendment 2026-11-07): the deity's Pantheon,
 * the language's Language Group. One mechanism for every such table.
 */
export interface AuthoredTableBands {
  /** The banded records' type, lowercase. */
  readonly type: string;
  /** The authored specific naming a record's band. */
  readonly specific: string;
  /** The band key prefix ("pantheon:core"). */
  readonly keyPrefix: string;
  /** The final band of records without the specific. */
  readonly fallback: string;
  /** Whether the table bands when no candidate has the specific (stock
   *  languages have none, so their table stays one unbanded list). */
  readonly withoutAuthoredValues: boolean;
}

/** The Deity table's bands, by authored Pantheon; always banded. */
export const DEITY_TABLE_BANDS: AuthoredTableBands = {
  type: "deity",
  specific: "Pantheon",
  keyPrefix: "pantheon",
  fallback: "Other",
  withoutAuthoredValues: true,
};

/** A language table's bands, by authored Language Group (a campaign's
 *  Common, Regional, Uncommon, Ancient); only when a language has one. */
export const LANGUAGE_TABLE_BANDS: AuthoredTableBands = {
  type: "language",
  specific: "Language Group",
  keyPrefix: "language-group",
  fallback: "Other",
  withoutAuthoredValues: false,
};

/** The Deity table's band for deities without an authored Pantheon. */
export const DEITY_PANTHEON_FALLBACK = DEITY_TABLE_BANDS.fallback;

const AUTHORED_TABLE_BANDS: readonly AuthoredTableBands[] = [
  DEITY_TABLE_BANDS,
  LANGUAGE_TABLE_BANDS,
];

/**
 * The authored bands a candidate table uses, if any: the Deity table's
 * always; an option table's when its candidates are records of a banded
 * type and one of them has the authored specific (a campaign's languages),
 * so content without it (stock languages) keeps one unbanded list.
 */
export function candidateTableBands(
  kind: ChoiceSelectionTableKind,
  candidates: readonly CandidateDecision[],
  byId: ReadonlyMap<string, ContentEntity>,
): AuthoredTableBands | undefined {
  if (kind === "deity") return DEITY_TABLE_BANDS;
  if (kind !== "option") return undefined;
  for (const { definitionId } of candidates) {
    const entity = byId.get(definitionId.toLocaleLowerCase());
    if (entity === undefined) continue;
    const type = entity.type.trim().toLocaleLowerCase();
    const bands = AUTHORED_TABLE_BANDS.find((spec) => spec.type === type);
    if (
      bands !== undefined &&
      (bands.withoutAuthoredValues ||
        contentSpecificValue(entity, bands.specific) !== undefined)
    )
      return bands;
  }
  return undefined;
}

interface AuthoredBandPositions {
  /** Each authored value's band, by its earliest record, in order. */
  readonly keys: readonly string[];
  /** Band orders by the bands offered, keyed by their sorted band keys. */
  readonly orders: Map<string, ReadonlyMap<string, number>>;
}

const authoredBandPositions = new WeakMap<
  ReadonlyMap<string, ContentEntity>,
  Map<AuthoredTableBands, AuthoredBandPositions>
>();

function authoredBandValue(
  entity: ContentEntity | undefined,
  bands: AuthoredTableBands,
): string | undefined {
  return entity === undefined
    ? undefined
    : contentSpecificValue(entity, bands.specific);
}

function authoredBandKey(
  entity: ContentEntity | undefined,
  bands: AuthoredTableBands,
): string {
  const value = authoredBandValue(entity, bands) ?? bands.fallback;
  return `${bands.keyPrefix}:${value.toLocaleLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`;
}

/**
 * Each authored value's band position: its records' earliest place in the
 * content as authored (stock content lists its Player's Handbook deities
 * first, so Core leads; a campaign lists its language groups in order).
 * Composition sorts records by ID, so the place is each record's
 * provenance: within one source its `sourceOrdinal`; across sources (e.g. a
 * personal pack beside the server's) the larger source first, then by
 * source key, since the composed pack names no layer per record. Computed
 * once per content and band kind, by its immutable entity map.
 */
function authoredBandPositionsFor(
  byId: ReadonlyMap<string, ContentEntity>,
  bands: AuthoredTableBands,
): AuthoredBandPositions {
  let byBands = authoredBandPositions.get(byId);
  if (byBands === undefined) {
    byBands = new Map();
    authoredBandPositions.set(byId, byBands);
  }
  const cached = byBands.get(bands);
  if (cached !== undefined) return cached;
  const sourceSizes = new Map<string, number>();
  for (const { provenance } of byId.values())
    sourceSizes.set(
      provenance.sourceKey,
      (sourceSizes.get(provenance.sourceKey) ?? 0) + 1,
    );
  const before = (left: ContentProvenance, right: ContentProvenance) => {
    if (left.sourceKey === right.sourceKey)
      return left.sourceOrdinal - right.sourceOrdinal;
    const bySize =
      (sourceSizes.get(right.sourceKey) ?? 0) -
      (sourceSizes.get(left.sourceKey) ?? 0);
    return bySize !== 0
      ? bySize
      : left.sourceKey.localeCompare(right.sourceKey);
  };
  const earliest = new Map<string, ContentProvenance>();
  for (const entity of byId.values()) {
    if (entity.type.trim().toLocaleLowerCase() !== bands.type) continue;
    if (authoredBandValue(entity, bands) === undefined) continue;
    const key = authoredBandKey(entity, bands);
    const previous = earliest.get(key);
    if (previous === undefined || before(entity.provenance, previous) < 0)
      earliest.set(key, entity.provenance);
  }
  const positions: AuthoredBandPositions = {
    keys: [...earliest]
      .sort(([, left], [, right]) => before(left, right))
      .map(([key]) => key),
    orders: new Map(),
  };
  byBands.set(bands, positions);
  return positions;
}

/**
 * The bands with a record the character may pick: those whose candidates
 * are not all campaign-restricted (D116; restricted ones are listed only
 * under Show all). Pass it to `authoredTableGroup`.
 */
export function authoredOfferedBands(
  candidates: readonly CandidateDecision[],
  byId: ReadonlyMap<string, ContentEntity>,
  bands: AuthoredTableBands,
): ReadonlySet<string> {
  return new Set(
    candidates
      .filter(({ reasons }) => !reasons.includes("campaign-restricted"))
      .map(({ definitionId }) =>
        authoredBandKey(byId.get(definitionId.toLocaleLowerCase()), bands),
      ),
  );
}

function authoredBandOrder(
  byId: ReadonlyMap<string, ContentEntity>,
  bands: AuthoredTableBands,
  offered: ReadonlySet<string> | undefined,
): ReadonlyMap<string, number> {
  const positions = authoredBandPositionsFor(byId, bands);
  const offeredKey =
    offered === undefined ? "*" : [...offered].sort().join("\n");
  const cached = positions.orders.get(offeredKey);
  if (cached !== undefined) return cached;
  // Bands with a pickable record come first (a campaign's, over the stock
  // bands it restricts), each part in content order.
  const isOffered = (key: string) => offered === undefined || offered.has(key);
  const order = new Map(
    [
      ...positions.keys.filter(isOffered),
      ...positions.keys.filter((key) => !isOffered(key)),
    ].map((key, index) => [key, index] as const),
  );
  positions.orders.set(offeredKey, order);
  return order;
}

/**
 * A banded table's band: the record's authored value (a deity's Pantheon:
 * a setting for stock deities, a source table for a campaign's; a
 * campaign language's Language Group), offered bands
 * (`authoredOfferedBands`) before campaign-restricted ones, each in content
 * order; records without one share a final "Other" band.
 */
export function authoredTableGroup(
  entity: ContentEntity | undefined,
  byId: ReadonlyMap<string, ContentEntity>,
  bands: AuthoredTableBands,
  offered?: ReadonlySet<string>,
): CandidateTableTypeGroup {
  const key = authoredBandKey(entity, bands);
  const order = authoredBandOrder(byId, bands, offered).get(key);
  return {
    key,
    label: authoredBandValue(entity, bands) ?? bands.fallback,
    order: order ?? Number.MAX_SAFE_INTEGER,
  };
}

/** The Deity table's bands offered (`authoredOfferedBands`). */
export function deityOfferedBands(
  candidates: readonly CandidateDecision[],
  byId: ReadonlyMap<string, ContentEntity>,
): ReadonlySet<string> {
  return authoredOfferedBands(candidates, byId, DEITY_TABLE_BANDS);
}

/** The Deity table's band, by authored Pantheon (`authoredTableGroup`). */
export function deityTableGroup(
  entity: ContentEntity | undefined,
  byId: ReadonlyMap<string, ContentEntity>,
  offered?: ReadonlySet<string>,
): CandidateTableTypeGroup {
  return authoredTableGroup(entity, byId, DEITY_TABLE_BANDS, offered);
}

export function buildPresetSuggestionNames(
  preset: ContentEntity,
): readonly string[] {
  const suggested = preset.specifics.find(
    (field) => field.name.trim().toLocaleLowerCase() === "suggested",
  )?.value;
  if (suggested === undefined) return [];
  return suggested.split(/\r?\n/).flatMap((line) => {
    const separator = line.indexOf(":");
    if (separator < 0) return [];
    const value = line.slice(separator + 1).trim();
    const humanFeat = /\(Human feat:\s*([^)]+)\)/i.exec(value)?.[1]?.trim();
    const ordinary = value.replace(/\s*\(Human feat:[^)]+\)\s*/i, "");
    return [
      ...ordinary.split(",").map((name) => name.trim()),
      ...(humanFeat === undefined ? [] : [humanFeat]),
    ].filter(Boolean);
  });
}

/** A pick a preset would replace: the choice's current option and the new. */
export interface BuildPresetReplacement {
  readonly from: string;
  readonly to: string;
}

export interface BuildPresetPlan {
  readonly command: CharacterCommand;
  /** Existing picks the command overwrites (empty: it only fills gaps). */
  readonly replaced: readonly BuildPresetReplacement[];
}

/**
 * What applying a preset does: each suggested option already chosen stays;
 * otherwise it fills an empty matching choice, or else replaces a matching
 * choice's current pick (never one that is itself a suggestion of the
 * preset). Replacements are reported so the UI can confirm them first.
 */
export function buildPresetPlan(
  build: CharacterBuild,
  preset: ContentEntity,
  choices: readonly EvaluatedChoice[],
  evaluation: EvaluatedCharacter,
  entities: readonly ContentEntity[],
  occurrenceId: (definitionId: string, index: number) => string,
): BuildPresetPlan | undefined {
  const byId = new Map(
    entities.map((entity) => [entity.id.toLocaleLowerCase(), entity]),
  );
  const normalize = (name: string) => name.trim().toLocaleLowerCase();
  const selectedName = (choice: EvaluatedChoice) => {
    const definitionId = selectedDefinitionId(choice, evaluation);
    return definitionId === undefined
      ? undefined
      : byId.get(definitionId.toLocaleLowerCase())?.name;
  };
  const suggestions = buildPresetSuggestionNames(preset);
  const suggested = new Set(suggestions.map(normalize));
  const slots = choices.filter((choice) => !isBuildPresetChoice(choice));
  // Choices already holding one of the preset's options are left alone.
  const assignedChoices = new Set<string>();
  const satisfied = new Set<string>();
  for (const choice of slots) {
    const name = selectedName(choice);
    if (name === undefined || !suggested.has(normalize(name))) continue;
    assignedChoices.add(choice.id);
    satisfied.add(normalize(name));
  }
  const assignedDefinitions = new Set<string>();
  const commands: CharacterCommand[] = [];
  const replaced: BuildPresetReplacement[] = [];
  let projectedBuild = build;
  for (const [suggestionIndex, suggestion] of suggestions.entries()) {
    const normalized = normalize(suggestion);
    if (satisfied.has(normalized)) continue;
    const matchIn = (pool: readonly EvaluatedChoice[]) =>
      pool
        .flatMap((choice) =>
          choice.candidates.map((candidate) => ({ choice, candidate })),
        )
        .find(({ candidate }) => {
          const entity = byId.get(candidate.definitionId.toLocaleLowerCase());
          return (
            entity !== undefined &&
            normalize(entity.name) === normalized &&
            candidate.eligible &&
            !assignedDefinitions.has(candidate.definitionId.toLocaleLowerCase())
          );
        });
    const open = slots.filter(
      (choice) =>
        choice.selectedOccurrenceId === undefined &&
        !assignedChoices.has(choice.id),
    );
    const filled = slots.filter(
      (choice) =>
        choice.selectedOccurrenceId !== undefined &&
        !assignedChoices.has(choice.id),
    );
    const match = matchIn(open) ?? matchIn(filled);
    if (match === undefined) continue;
    const definition = byId.get(
      match.candidate.definitionId.toLocaleLowerCase(),
    );
    if (definition === undefined) continue;
    const command = commandForEvaluatedChoice(
      projectedBuild,
      match.choice,
      evaluation.occurrences,
      entities,
      {
        id: occurrenceId(definition.id, suggestionIndex),
        identity: {
          definitionId: definition.id,
          name: definition.name,
          type: definition.type,
        },
        acquiredLevel: match.choice.level,
        legality: "rules-legal",
        children: [],
        unresolved: false,
      },
      (index) => `web:placeholder:preset:${suggestionIndex}:${index}`,
    );
    if (command === undefined) continue;
    const previous = selectedName(match.choice);
    if (previous !== undefined)
      replaced.push({ from: previous, to: definition.name });
    assignedChoices.add(match.choice.id);
    assignedDefinitions.add(definition.id.toLocaleLowerCase());
    satisfied.add(normalized);
    commands.push(command);
    projectedBuild = applyCharacterCommand(projectedBuild, command);
  }
  return commands.length === 0
    ? undefined
    : { command: { kind: "batch", commands }, replaced };
}

export function applyBuildPresetCommand(
  ...args: Parameters<typeof buildPresetPlan>
): CharacterCommand | undefined {
  return buildPresetPlan(...args)?.command;
}

/** Conventional option orders where content order reads oddly. */
const CONVENTIONAL_OPTION_ORDER: Readonly<Record<string, readonly string[]>> = {
  gender: ["male", "female"],
};

/**
 * Orders a compact choice's options for display: Gender reads "Male,
 * Female"; anything unlisted keeps its content order after the listed ones.
 */
export function conventionalOptionOrder<T>(
  choiceType: string,
  options: readonly T[],
  nameOf: (option: T) => string,
): readonly T[] {
  const order =
    CONVENTIONAL_OPTION_ORDER[choiceType.trim().toLocaleLowerCase()];
  if (order === undefined) return options;
  const rank = (option: T) => {
    const index = order.indexOf(nameOf(option).trim().toLocaleLowerCase());
    return index < 0 ? order.length : index;
  };
  return [...options].sort((left, right) => rank(left) - rank(right));
}

export function isCharacterDetailChoice(choice: EvaluatedChoice): boolean {
  return ["gender", "alignment", "deity"].includes(
    choice.type.trim().toLocaleLowerCase(),
  );
}

export interface DeityAlignmentConstraint {
  readonly classNames: readonly string[];
  readonly deityName: string;
  readonly alignmentName: string;
  readonly alignmentChoice: EvaluatedChoice;
}

/** Resolves an enforceable exact deity/alignment rule from authored content. */
export function deityAlignmentConstraint(
  evaluation: EvaluatedCharacter,
  entities: readonly ContentEntity[],
): DeityAlignmentConstraint | undefined {
  // The content's id map is built once per content: this runs on every
  // planning evaluation.
  const byId = contentEntitiesById(entities);
  const activeDefinitions = evaluation.occurrences.flatMap((occurrence) => {
    const definition = byId.get(occurrence.definitionId.toLocaleLowerCase());
    return definition === undefined ? [] : [definition];
  });
  const enforcingClasses = matchingDeityAlignmentClasses(
    activeDefinitions,
    entities,
  );
  if (enforcingClasses.length === 0) return undefined;
  const deityChoice = evaluation.choices.find(
    (choice) => choice.type.trim().toLocaleLowerCase() === "deity",
  );
  const deityDefinitionId =
    deityChoice === undefined
      ? undefined
      : selectedDefinitionId(deityChoice, evaluation);
  const deity =
    deityDefinitionId === undefined
      ? undefined
      : byId.get(deityDefinitionId.toLocaleLowerCase());
  const alignmentName =
    deity === undefined ? undefined : contentSpecificValue(deity, "Alignment");
  const alignmentChoice = evaluation.choices.find(
    (choice) => choice.type.trim().toLocaleLowerCase() === "alignment",
  );
  if (
    deity === undefined ||
    alignmentName === undefined ||
    alignmentChoice === undefined
  )
    return undefined;
  return {
    classNames: [...new Set(enforcingClasses.map(({ name }) => name))],
    deityName: deity.name,
    alignmentName,
    alignmentChoice,
  };
}

/** A deity promoted by the evaluator's legacy class predicate also appears in Class. */
export function isRequiredClassDeityChoice(choice: EvaluatedChoice): boolean {
  return (
    choice.level === 1 &&
    choice.type.trim().toLocaleLowerCase() === "deity" &&
    !choice.optional
  );
}

export function choicePresentationLabel(label: string): string {
  const concise = label.trim().replace(/^Choose\s+/i, "");
  const power = /^Power\s+(At-Will|Encounter|Daily|Utility)(?:\s+\d+)?$/i.exec(
    concise,
  );
  if (power !== null) {
    const usage = power[1]!.toLocaleLowerCase();
    const displayUsage =
      usage === "at-will"
        ? "At-Will"
        : `${usage[0]!.toLocaleUpperCase()}${usage.slice(1)}`;
    return `${displayUsage} Power`;
  }
  if (isAbilityIncreaseChoiceType(concise)) return "Ability Score Increase";
  return concise.replace(/\s+Choice$/i, "");
}

export function shouldOmitIndividualChoiceHeading(
  choice: EvaluatedChoice,
  sectionChoiceCount: number,
  selectedLevel: number,
): boolean {
  return (
    sectionChoiceCount === 1 ||
    (selectedLevel === 1 &&
      choice.type.trim().toLocaleLowerCase() === "racial trait")
  );
}

export function isAbilityIncreaseChoiceType(type: string): boolean {
  return /^(?:Companion )?Ability Increase(?:\s*\(Level\s+\d+\))?$/i.test(
    type.trim(),
  );
}

export function isCompanionChoiceType(type: string | undefined): boolean {
  if (type === undefined) return false;
  const normalized = type.trim().toLocaleLowerCase();
  return (
    normalized === "companion" ||
    normalized === "familiar" ||
    /^companion ability increase(?:\s*\(level\s+\d+\))?$/i.test(type.trim())
  );
}

export function identityChoiceLabel(type: string): string | undefined {
  return ["class", "hybrid class", "race"].includes(
    type.trim().toLocaleLowerCase(),
  )
    ? choicePresentationLabel(type)
    : undefined;
}

/**
 * The evaluator's decision for a choice's current selection. When the same
 * definition is offered more than once, the selection stands if any offer
 * allows it.
 */
export function selectedCandidateDecision(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
): CandidateDecision | undefined {
  const selected = selectedOccurrence(choice, evaluation);
  if (selected === undefined) return undefined;
  const decisions = (
    choice.type === "Replacement"
      ? ((choice.replacementOptions ?? []).find(
          (option) => option.replacesOccurrenceId === selected.replacesId,
        )?.candidates ?? [])
      : choice.candidates
  ).filter((candidate) => candidate.definitionId === selected.definitionId);
  return decisions.find((candidate) => candidate.eligible) ?? decisions[0];
}

export function selectedChoiceIsHouseRule(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
): boolean {
  return selectedOccurrence(choice, evaluation)?.legality === "houserule";
}

function interveningLevelFrameCommands(
  build: CharacterBuild,
  targetLevel: number,
  entities: readonly ContentEntity[],
  occurrenceId: (level: number) => string,
): CharacterCommand[] {
  return Array.from(
    { length: targetLevel - build.levels.length },
    (_, index) => {
      const level = build.levels.length + index + 1;
      return {
        kind: "add-level" as const,
        frame: createLevelFrame(level, entities, occurrenceId(level)),
      };
    },
  );
}

export function planningHorizonCommand(
  build: CharacterBuild,
  targetLevel: number,
  entities: readonly ContentEntity[],
  occurrenceId: (level: number) => string,
): CharacterCommand | undefined {
  if (
    !Number.isInteger(targetLevel) ||
    targetLevel < 1 ||
    targetLevel > MAX_CHARACTER_LEVEL
  )
    throw new Error(
      `Planning horizons must be integers from 1 through ${MAX_CHARACTER_LEVEL}`,
    );
  if (targetLevel <= build.levels.length) return undefined;
  return {
    kind: "batch",
    commands: [
      ...interveningLevelFrameCommands(
        build,
        targetLevel,
        entities,
        occurrenceId,
      ),
      { kind: "set-effective-level", level: build.effectiveLevel },
    ],
  };
}

/**
 * Moves the character's current level to `targetLevel`, creating any
 * intervening level frames (empty) along the way if needed. Unlike
 * `planningHorizonCommand`, which restores the prior effective level so
 * higher levels can be browsed without moving "current", this actually
 * advances (or retreats) what level the character is on. Newly created
 * frames start with unresolved choices, which surface as ordinary
 * non-blocking diagnostics rather than blocking the level change.
 */
export function jumpToLevelCommand(
  build: CharacterBuild,
  targetLevel: number,
  entities: readonly ContentEntity[],
  occurrenceId: (level: number) => string,
): CharacterCommand {
  if (
    !Number.isInteger(targetLevel) ||
    targetLevel < 1 ||
    targetLevel > MAX_CHARACTER_LEVEL
  )
    throw new Error(
      `Character level must be an integer from 1 through ${MAX_CHARACTER_LEVEL}`,
    );
  return {
    kind: "batch",
    commands: [
      ...interveningLevelFrameCommands(
        build,
        targetLevel,
        entities,
        occurrenceId,
      ),
      { kind: "set-effective-level", level: targetLevel },
    ],
  };
}

/**
 * The legality a pick is saved with. Only a candidate that is known to break
 * a rule is a house rule; one whose prerequisite merely can't be read yet is
 * saved rules-legal, and the live "unverified" warning speaks for it.
 */
export function pickLegality(
  candidate: Pick<CandidateDecision, "eligible" | "reasons">,
): "rules-legal" | "houserule" {
  return candidate.eligible ||
    candidate.reasons.every((reason) => reason === "prerequisite-unverified")
    ? "rules-legal"
    : "houserule";
}

export function candidateReason(reasons: readonly string[]): string {
  if (reasons.length === 0) return "Available";
  const labels: Readonly<Record<string, string>> = {
    category: "Does not match this choice category",
    prerequisite: "Does not meet prerequisites",
    "prerequisite-unverified": "Prerequisites could not be verified",
    "source-unentitled": "Not included in this character's allowed sources",
    "campaign-restricted": "Not used in this campaign",
    self: "A feature cannot select itself",
    duplicate: "Already selected in another slot",
    owned: "Already owned",
    "already-class-skill": "Already a class skill",
    "theme-power":
      "You cannot choose a theme attack power in place of a class attack power if you have no other class power of that type",
    "hybrid-class":
      "Must choose a power from your other hybrid class: with two powers of this kind, at least one must come from each hybrid class",
    "hybrid-class-target":
      "A hybrid character can give up a hybrid class's power only while holding another power of that class with the same type and usage",
    "swap-gained":
      "A power gained by a multiclass or power-replace swap cannot be given up",
    "class-feature-feat":
      "A feat that is part of a class feature cannot be retrained",
    "augment-locked":
      "Only an augmentable at-will power can be replaced this way",
    "prepare-source": "Not chosen by a select that prepares for this choice",
    "prepare-level": "Another power of this level is already prepared",
  };
  return reasons.map((reason) => labels[reason] ?? reason).join("; ");
}

/** Reasons that say the character may not use an option at all (the
 * campaign, the allowed sources), not that a rule blocks it: the option
 * is "Unavailable". Campaign first, the one shown when both apply. */
const permissionReasonLabels: Readonly<Record<string, string>> = {
  "campaign-restricted": "Unavailable in this campaign",
  "source-unentitled": "Unavailable: not in your allowed sources",
};

function lowerFirst(text: string): string {
  return text.charAt(0).toLocaleLowerCase() + text.slice(1);
}

/** The engine could not parse the prerequisite; `pickLegality` treats the
 * option as rules-legal, so alone it reads "Unverified", not "Illegal". */
const UNVERIFIED_REASON = "prerequisite-unverified";
const UNVERIFIED_LABEL = "Unverified: prerequisites can't be checked";

/** The tone of an `UnavailableLabel` badge: a permission reason
 * ("unavailable", amber), a rule the option breaks ("illegal", red) or a
 * prerequisite the engine could not check ("unverified", amber). */
export type UnavailableStatus = "unavailable" | "illegal" | "unverified";

/**
 * How an option that can't be chosen says why, on every surface (one
 * `UnavailableLabel`, one label per status). A permission reason makes it
 * "Unavailable" ("Unavailable in this campaign"); every other reason is a
 * rule the option breaks, "Illegal: <reason>" ("Illegal: does not meet
 * prerequisites"), except a lone unparsed prerequisite, "Unverified:
 * prerequisites can't be checked". When both apply the permission label is
 * shown: no rule matters for an option the character may not use; a rule
 * reason likewise wins over an unverified one. Several reasons show the
 * first rule in the label and "(+N more)" after it, so a row stays one
 * short line. `description` is every reason in full, for the title and
 * accessible description; `status` picks the badge tone.
 */
export function unavailablePresentation(reasons: readonly string[]): {
  readonly label: string;
  readonly description: string;
  readonly status: UnavailableStatus;
} {
  const permissionLabels = Object.keys(permissionReasonLabels)
    .filter((reason) => reasons.includes(reason))
    .map((reason) => permissionReasonLabels[reason]!);
  const others = reasons.filter(
    (reason) => !(reason in permissionReasonLabels),
  );
  const unverified = others.includes(UNVERIFIED_REASON);
  const rules = others
    .filter((reason) => reason !== UNVERIFIED_REASON)
    .map((reason) => lowerFirst(candidateReason([reason])));
  const description = [
    ...permissionLabels,
    ...(rules.length === 0 ? [] : [`Illegal: ${rules.join("; ")}`]),
    ...(unverified ? [UNVERIFIED_LABEL] : []),
  ].join(". ");
  const more = others.length > 1 ? ` (+${others.length - 1} more)` : "";
  const [label, status]: readonly [string, UnavailableStatus] =
    permissionLabels[0] !== undefined
      ? [permissionLabels[0], "unavailable"]
      : rules[0] !== undefined
        ? [`Illegal: ${rules[0]}${more}`, "illegal"]
        : unverified
          ? [UNVERIFIED_LABEL, "unverified"]
          : ["Unavailable", "unavailable"];
  return { label, description: description || label, status };
}

/**
 * A candidate whose effect the character already has, and nothing else bars:
 * a background's "X class skill" benefit for a skill that already is one
 * (the engine's `already-class-skill`, D127). Listed like a skill trained
 * elsewhere: a disabled row naming its source, never a pick.
 */
export function isCandidateAlreadyHad(candidate: CandidateDecision): boolean {
  return (
    candidate.reasons.includes("already-class-skill") &&
    candidate.reasons.every(
      (reason) =>
        reason === "already-class-skill" || PERMISSION_REASONS.has(reason),
    )
  );
}

export function isCandidateSelectable(candidate: CandidateDecision): boolean {
  return (
    candidate.sourceEntitled !== false && !isCandidateAlreadyHad(candidate)
  );
}

export function isCandidateVisible(
  candidate: CandidateDecision,
  showAll: boolean,
  selectedDefinitionId?: string,
): boolean {
  if (candidate.reasons.includes("category")) return false;
  return (
    showAll ||
    candidate.eligible ||
    isCandidateAlreadyHad(candidate) ||
    candidate.definitionId === selectedDefinitionId
  );
}

export interface CandidatePresentationOption {
  readonly candidate: CandidateDecision;
  readonly label: string;
}

export interface CandidatePresentationGroup {
  readonly key: string;
  readonly label: string;
  readonly parameterLabel?: string;
  readonly options: readonly CandidatePresentationOption[];
}

export function parentheticalName(
  name: string,
): { readonly base: string; readonly variant: string } | undefined {
  const open = name.indexOf(" (");
  return open <= 0 || !name.endsWith(")")
    ? undefined
    : { base: name.slice(0, open), variant: name.slice(open + 2, -1) };
}

/**
 * The label an item-owned choice shows beside its item: the choice record's
 * last parenthetical, which names what was chosen. Choice records are named
 * "<item name> (<choice>)", and the item name may carry its own tier
 * ("Harper Pin (heroic tier) (Lliira's grace)" → "Lliira's grace",
 * "Armor of Resistance +2 (Fire)" → "Fire"); a name without one is its own
 * label.
 */
export function itemChoiceLabel(name: string): string {
  const trimmed = name.trim();
  if (!trimmed.endsWith(")")) return trimmed;
  let depth = 0;
  for (let index = trimmed.length - 1; index >= 0; index -= 1) {
    const character = trimmed[index];
    if (character === ")") depth += 1;
    else if (character === "(") {
      depth -= 1;
      if (depth === 0) {
        const label = trimmed.slice(index + 1, -1).trim();
        return index === 0 || label === "" ? trimmed : label;
      }
    }
  }
  return trimmed;
}

export function groupParameterizedCandidates(
  candidates: readonly CandidateDecision[],
  nameFor: (definitionId: string) => string,
  minimumFamilySize = 4,
): readonly CandidatePresentationGroup[] {
  const parsed = candidates.map((candidate) => ({
    candidate,
    name: nameFor(candidate.definitionId),
    parsed: parentheticalName(nameFor(candidate.definitionId)),
  }));
  const familyCounts = new Map<string, number>();
  for (const item of parsed)
    if (item.parsed !== undefined)
      familyCounts.set(
        item.parsed.base,
        (familyCounts.get(item.parsed.base) ?? 0) + 1,
      );
  const groups: CandidatePresentationGroup[] = [];
  const familyGroups = new Map<string, number>();
  for (const item of parsed) {
    const family =
      item.parsed !== undefined &&
      (familyCounts.get(item.parsed.base) ?? 0) >= minimumFamilySize
        ? item.parsed
        : undefined;
    if (family === undefined) {
      groups.push({
        key: `candidate:${item.candidate.definitionId}`,
        label: item.name,
        options: [{ candidate: item.candidate, label: item.name }],
      });
      continue;
    }
    const existing = familyGroups.get(family.base);
    if (existing === undefined) {
      familyGroups.set(family.base, groups.length);
      groups.push({
        key: `family:${family.base}`,
        label: family.base,
        parameterLabel:
          family.base === "Weapon Proficiency"
            ? "Weapon type"
            : family.base === "Superior Implement Training"
              ? "Implement type"
              : "Option",
        options: [{ candidate: item.candidate, label: family.variant }],
      });
    } else {
      const group = groups[existing]!;
      groups[existing] = {
        ...group,
        options: [
          ...group.options,
          { candidate: item.candidate, label: family.variant },
        ],
      };
    }
  }
  return groups;
}

export function groupBackgroundChoiceCandidates(
  candidates: readonly CandidateDecision[],
  nameFor: (definitionId: string) => string,
): readonly CandidatePresentationGroup[] {
  const definitions = [
    {
      key: "skill-plus-two",
      label: "+2 to a skill",
      parameterLabel: "Skill",
      match: (name: string) => /^\+2 to /i.test(name),
      optionLabel: (name: string) => name.replace(/^\+2 to /i, ""),
    },
    {
      key: "class-skill",
      label: "Add a class skill",
      parameterLabel: "Skill",
      match: (name: string) => / class skill$/i.test(name),
      optionLabel: (name: string) => name.replace(/ class skill$/i, ""),
    },
    {
      key: "language",
      label: "Language",
      parameterLabel: "Language",
      match: (name: string) => /^Learn /i.test(name),
      optionLabel: (name: string) => name.replace(/^Learn /i, ""),
    },
    {
      key: "benefit",
      label: "Background benefit",
      parameterLabel: "Benefit",
      match: (name: string) => / Benefit$/i.test(name),
      optionLabel: (name: string) => name.replace(/ Benefit$/i, ""),
    },
  ] as const;
  const groups = new Map<string, CandidatePresentationGroup>();
  for (const candidate of candidates) {
    const name = nameFor(candidate.definitionId);
    const definition = definitions.find(({ match }) => match(name)) ?? {
      key: "other",
      label: "Other",
      parameterLabel: "Option",
      optionLabel: (value: string) => value,
    };
    const option = { candidate, label: definition.optionLabel(name) };
    const existing = groups.get(definition.key);
    groups.set(
      definition.key,
      existing === undefined
        ? {
            key: `background:${definition.key}`,
            label: definition.label,
            parameterLabel: definition.parameterLabel,
            options: [option],
          }
        : { ...existing, options: [...existing.options, option] },
    );
  }
  return [...groups.values()];
}

export interface GroupedLevelChoices {
  readonly backgrounds: readonly EvaluatedChoice[];
  readonly skillTraining: readonly EvaluatedChoice[];
  readonly ordinary: readonly EvaluatedChoice[];
}

export type LegacyChoiceSection =
  | "Class"
  | "Race"
  | "Background"
  | "Theme"
  | "Ability Scores"
  | "Companion"
  | "Skills"
  | "Powers"
  | "Spellbook"
  | "Feats"
  | "Character Details"
  | "Other";

const legacySectionOrder: readonly LegacyChoiceSection[] = [
  "Class",
  "Race",
  "Background",
  "Theme",
  "Ability Scores",
  "Companion",
  "Skills",
  "Powers",
  "Spellbook",
  "Feats",
  "Character Details",
  "Other",
];

/**
 * Recreate the legacy builder's familiar wizard-pane order while retaining
 * the rules engine's exact choices. This is deliberately a presentation-only
 * classification: no choice is merged or re-parented.
 */
export function legacyChoiceSection(
  choice: Pick<EvaluatedChoice, "type" | "spellbook">,
): LegacyChoiceSection {
  const type = choice.type.trim().toLocaleLowerCase();
  if (choice.spellbook !== undefined) return "Spellbook";
  if (isCompanionChoiceType(type)) return "Companion";
  if (
    [
      "class",
      "hybrid class",
      "build",
      "class build",
      "class feature",
      "trait package",
      "proficiency",
      "god fragment",
      "magic item",
      "paragon path",
      "epic destiny",
    ].includes(type)
  )
    return "Class";
  if (
    type === "race" ||
    type === "racial trait" ||
    type === "language" ||
    // A revenant's past life.
    type === "countsasrace"
  )
    return "Race";
  if (type === "background" || type === "background choice")
    return "Background";
  if (type === "theme") return "Theme";
  if (
    type === "race ability bonus" ||
    type.includes("ability score") ||
    isAbilityIncreaseChoiceType(type)
  )
    return "Ability Scores";
  if (type === "skill" || type === "skill training") return "Skills";
  if (type === "spellbook") return "Spellbook";
  if (type === "power" || type.startsWith("power ")) return "Powers";
  if (type === "feat") return "Feats";
  if (["gender", "alignment", "deity"].includes(type))
    return "Character Details";
  return "Other";
}

export interface LegacyChoiceSectionGroup {
  readonly section: LegacyChoiceSection;
  readonly choices: readonly EvaluatedChoice[];
}

function legacyChoiceTypeRank(choice: EvaluatedChoice): number {
  const type = choice.type.trim().toLocaleLowerCase();
  const description = `${type} ${choice.name ?? ""}`.toLocaleLowerCase();
  const exactOrder = [
    "class",
    "hybrid class",
    "build",
    "class build",
    "class feature",
    "trait package",
    "proficiency",
    "god fragment",
    "magic item",
    "paragon path",
    "epic destiny",
    "race",
    "racial trait",
    "race ability bonus",
    "language",
    "background",
    "background choice",
    "theme",
    "gender",
    "alignment",
    "deity",
  ];
  const rank = exactOrder.indexOf(type);
  if (rank >= 0) return rank;
  if (description.includes("at-will")) return 100;
  if (description.includes("encounter")) return 101;
  if (description.includes("daily")) return 102;
  if (description.includes("utility")) return 103;
  if (type === "power") return 100;
  return 50;
}

/** What `groupChoicesByLegacyWorkflow` reads to tell the character's own
 *  slots from the ones a feature, feat, item or trait grants. */
export interface ChoiceOrderContext {
  /** Undefined while nothing is evaluated (then there are no choices). */
  readonly evaluation: EvaluatedCharacter | undefined;
  readonly byId: ReadonlyMap<string, ContentEntity>;
}

/**
 * A level's choices by legacy section, each section's in the Build tab's
 * order (owner rule 2026-11-22): first the character's own slots, the ones
 * from the level, class and race progression (level 1's at-will, encounter
 * and daily powers; the level's feat), by type in their usual order; then
 * the choices a class feature, feat, racial trait, item or paragon path
 * grants (the ones whose titles name their source, `isSourcedChoice`), by
 * type too, one type's by the order their granting elements appear. So
 * "Daily Power (Master of Story and Song)" follows the skald's own daily
 * power instead of sitting among the at-wills. A hybrid's two classes are
 * its own, grouped by class (owner decision 2026-11-22): within a type,
 * each hybrid class's own slot, then what its features grant, then the
 * next class's ("Hybrid Bard", "Hybrid Warlock", "Eldritch Pact (Hybrid)").
 * Shared skill training and backgrounds read as own slots.
 */
export function groupChoicesByLegacyWorkflow(
  choices: readonly EvaluatedChoice[],
  { evaluation, byId }: ChoiceOrderContext,
): readonly LegacyChoiceSectionGroup[] {
  const grouped = new Map<LegacyChoiceSection, EvaluatedChoice[]>();
  for (const choice of choices) {
    const section = legacyChoiceSection(choice);
    grouped.set(section, [...(grouped.get(section) ?? []), choice]);
  }
  const occurrences = evaluation?.occurrences ?? [];
  const occurrenceIndex = new Map(
    occurrences.map(({ id }, index) => [id, index] as const),
  );
  const typeOf = (occurrence: { readonly definitionId: string }) =>
    byId
      .get(occurrence.definitionId.trim().toLocaleLowerCase())
      ?.type.trim()
      .toLocaleLowerCase();
  const byOccurrenceId = new Map(
    occurrences.map((occurrence) => [occurrence.id, occurrence] as const),
  );
  /** The hybrid class whose slot `choice` is (`granted` false) or whose
   *  feature makes it (true), by that class's position. */
  const hybridClass = (
    choice: EvaluatedChoice,
  ): { readonly position: number; readonly granted: boolean } | undefined => {
    const seen = new Set<string>();
    let current = byOccurrenceId.get(choice.providerOccurrenceId);
    while (current !== undefined && !seen.has(current.id)) {
      if (typeOf(current) === "hybrid class")
        return {
          position: occurrenceIndex.get(current.id)!,
          granted: seen.size > 0,
        };
      seen.add(current.id);
      current =
        current.parentId === undefined
          ? undefined
          : byOccurrenceId.get(current.parentId);
    }
    return undefined;
  };
  const orderKey = (choice: EvaluatedChoice, index: number) => {
    const type = legacyChoiceTypeRank(choice);
    const kind = choice.type.trim().toLocaleLowerCase();
    // A hybrid's two classes are the character's own: each class's slot,
    // then what that class's features grant, then the other class's.
    const hybrid = hybridClass(choice);
    const own =
      evaluation === undefined ||
      kind === "skill training" ||
      kind === "background" ||
      hybrid !== undefined ||
      !isSourcedChoice(choice, evaluation, byId);
    return {
      choice,
      index,
      type,
      sourced: own ? 0 : 1,
      hybrid: hybrid?.position ?? -1,
      granted: hybrid?.granted === true ? 1 : 0,
      provider: own
        ? -1
        : (occurrenceIndex.get(choice.providerOccurrenceId) ??
          occurrences.length),
    };
  };
  return legacySectionOrder.flatMap((section) => {
    const sectionChoices = grouped.get(section);
    return sectionChoices === undefined
      ? []
      : [
          {
            section,
            choices: sectionChoices
              .map(orderKey)
              .sort(
                (left, right) =>
                  left.sourced - right.sourced ||
                  left.type - right.type ||
                  left.hybrid - right.hybrid ||
                  left.granted - right.granted ||
                  left.provider - right.provider ||
                  left.index - right.index,
              )
              .map(({ choice }) => choice),
          },
        ];
  });
}

/**
 * Keep rules-engine choices exact while presenting choices created by the
 * preceding selection as one progressive decision. For example, a feat that
 * grants a mastery choice and that mastery's power replacement should read as
 * one flow rather than three unrelated cards.
 */
export function groupDependentChoiceFlows(
  choices: readonly EvaluatedChoice[],
): readonly (readonly EvaluatedChoice[])[] {
  const choiceBySelectedOccurrence = new Map(
    choices.flatMap((choice) =>
      choice.selectedOccurrenceId === undefined
        ? []
        : [[choice.selectedOccurrenceId, choice] as const],
    ),
  );
  const children = new Map<string, EvaluatedChoice[]>();
  const roots: EvaluatedChoice[] = [];
  for (const choice of choices) {
    const parent = choiceBySelectedOccurrence.get(choice.providerOccurrenceId);
    const startsCompanionFlow =
      parent !== undefined &&
      isCompanionChoiceType(choice.type) &&
      !isCompanionChoiceType(parent.type);
    const startsRacialAbilityFlow =
      parent !== undefined &&
      choice.type?.trim().toLocaleLowerCase() === "race ability bonus";
    if (
      parent === undefined ||
      parent.id === choice.id ||
      startsCompanionFlow ||
      startsRacialAbilityFlow
    )
      roots.push(choice);
    else children.set(parent.id, [...(children.get(parent.id) ?? []), choice]);
  }
  const visited = new Set<string>();
  const collect = (root: EvaluatedChoice): EvaluatedChoice[] => {
    if (visited.has(root.id)) return [];
    visited.add(root.id);
    return [
      root,
      ...(children.get(root.id) ?? []).flatMap((child) => collect(child)),
    ];
  };
  const flows = roots.map(collect).filter((flow) => flow.length > 0);
  for (const choice of choices)
    if (!visited.has(choice.id)) flows.push(collect(choice));
  return flows;
}

/**
 * The select a slot belongs to as the player sees it: its own rule's
 * ordinal, or the earlier identical select's its rule repeats
 * (`EvaluatedChoice.repeatsRuleOrdinal`), so Well Traveled's two
 * `select type="Language" number="2"` are one pick of four.
 */
export function choiceSlotGroupOrdinal(choice: EvaluatedChoice): number {
  return choice.repeatsRuleOrdinal ?? choice.ruleOrdinal;
}

/**
 * Group the positional slots of one select rule, or of a provider's
 * identical selects (`choiceSlotGroupOrdinal`), without merging them: each
 * slot stays its own choice, saved under its own rule.
 */
export function groupRepeatedChoiceSlots(
  choices: readonly EvaluatedChoice[],
): readonly (readonly EvaluatedChoice[])[] {
  const groups = new Map<string, EvaluatedChoice[]>();
  for (const choice of choices) {
    const key = [
      choice.level,
      choice.providerOccurrenceId,
      choiceSlotGroupOrdinal(choice),
      choice.type,
      choice.name,
    ].join("\0");
    groups.set(key, [...(groups.get(key) ?? []), choice]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}

export function groupLevelChoices(
  choices: readonly EvaluatedChoice[],
): GroupedLevelChoices {
  const backgrounds: EvaluatedChoice[] = [];
  const skillTraining: EvaluatedChoice[] = [];
  const ordinary: EvaluatedChoice[] = [];
  for (const choice of choices) {
    const type = choice.type.trim().toLocaleLowerCase();
    if (type === "background") backgrounds.push(choice);
    else if (type === "skill training") skillTraining.push(choice);
    else ordinary.push(choice);
  }
  return { backgrounds, skillTraining, ordinary };
}

/**
 * How a level's Build-tab choices are presented: backgrounds and skill
 * training each share one editor, positional slots of one select rule share
 * one table, and a choice opened by the preceding pick joins its flow (a
 * feat's granted class feature is step 2 under the feat). `presentationChoices`
 * holds the one choice that stands for each unit, in the level's order.
 */
export interface LevelChoicePresentation {
  readonly grouped: GroupedLevelChoices;
  readonly repeatedGroupByChoiceId: ReadonlyMap<
    string,
    readonly EvaluatedChoice[]
  >;
  readonly dependentFlowByChoiceId: ReadonlyMap<
    string,
    readonly EvaluatedChoice[]
  >;
  readonly presentationChoices: readonly EvaluatedChoice[];
}

export function presentLevelChoices(
  primaryLevelChoices: readonly EvaluatedChoice[],
): LevelChoicePresentation {
  const grouped = groupLevelChoices(primaryLevelChoices);
  const repeatedGroupByChoiceId = new Map(
    groupRepeatedChoiceSlots(grouped.ordinary).flatMap((group) =>
      group.map((choice) => [choice.id, group] as const),
    ),
  );
  const dependentFlowByChoiceId = new Map(
    groupDependentChoiceFlows(
      grouped.ordinary.filter(
        (choice) => !repeatedGroupByChoiceId.has(choice.id),
      ),
    )
      .filter((flow) => flow.length > 1)
      .flatMap((flow) => flow.map((choice) => [choice.id, flow] as const)),
  );
  const presentationChoices = primaryLevelChoices.filter((choice) => {
    if (grouped.backgrounds.includes(choice))
      return choice === grouped.backgrounds[0];
    if (grouped.skillTraining.includes(choice))
      return choice === grouped.skillTraining[0];
    const repeated = repeatedGroupByChoiceId.get(choice.id);
    if (repeated !== undefined) return choice === repeated[0];
    const flow = dependentFlowByChoiceId.get(choice.id);
    return flow === undefined || choice === flow[0];
  });
  return {
    grouped,
    repeatedGroupByChoiceId,
    dependentFlowByChoiceId,
    presentationChoices,
  };
}

/** Build-tab choices proper: not details, optional retraining or presets. */
export function isPrimaryBuildChoice(choice: EvaluatedChoice): boolean {
  return (
    !isCharacterDetailChoice(choice) &&
    !isOptionalRetrainingChoice(choice) &&
    !isBuildPresetChoice(choice)
  );
}

/**
 * The level tab that actually shows `choice`: the tab of the unit it is
 * presented in, not the tab its own type would suggest. A class feature a
 * feat grants (Hybrid Talent) is step 2 of that feat's flow on the Feats tab,
 * so an issue for it must lead there rather than to the Class tab.
 */
export function presentedChoiceSection(
  choice: EvaluatedChoice,
  presentation: LevelChoicePresentation,
): LegacyChoiceSection {
  return legacyChoiceSection(presentationUnitRoot(choice, presentation));
}

/** Ids of every later step of a dependent flow (not the flow's first pick). */
export function dependentFlowStepIds(
  presentation: LevelChoicePresentation,
): ReadonlySet<string> {
  return new Set(
    [...presentation.dependentFlowByChoiceId].flatMap(([id, flow]) =>
      flow[0]?.id === id ? [] : [id],
    ),
  );
}

/**
 * The first unresolved flow step a pick just opened (absent from
 * `previousStepIds`), e.g. Hybrid Talent's class feature after the feat is
 * picked, so the page can bring it into view below the feat's table.
 */
export function openedFlowStepId(
  previousStepIds: ReadonlySet<string>,
  presentation: LevelChoicePresentation,
): string | undefined {
  for (const flow of new Set(presentation.dependentFlowByChoiceId.values()))
    for (const step of flow.slice(1))
      if (!previousStepIds.has(step.id) && isUnresolvedChoice(step))
        return step.id;
  return undefined;
}

/**
 * A level's Build-tab section tabs: the presentation choices by legacy
 * section, with a required class deity choice joining the Class tab (adding
 * it when the level has none).
 */
export function levelChoiceSections(
  presentationChoices: readonly EvaluatedChoice[],
  requiredClassDeityChoices: readonly EvaluatedChoice[],
  order: ChoiceOrderContext,
): readonly LegacyChoiceSectionGroup[] {
  const sections = groupChoicesByLegacyWorkflow(presentationChoices, order);
  if (requiredClassDeityChoices.length === 0) return sections;
  if (!sections.some(({ section }) => section === "Class"))
    return [
      { section: "Class" as const, choices: requiredClassDeityChoices },
      ...sections,
    ];
  return sections.map((group) =>
    group.section === "Class"
      ? { ...group, choices: [...group.choices, ...requiredClassDeityChoices] }
      : group,
  );
}

/**
 * Every choice a level tab shows together with `choice`: the backgrounds'
 * or skill training's shared editor, a repeated slot group's table or a
 * dependent flow, else the choice alone.
 */
export function presentationUnit(
  choice: EvaluatedChoice,
  presentation: LevelChoicePresentation,
): readonly EvaluatedChoice[] {
  const { backgrounds, skillTraining } = presentation.grouped;
  if (backgrounds.includes(choice)) return backgrounds;
  if (skillTraining.includes(choice)) return skillTraining;
  return (
    presentation.repeatedGroupByChoiceId.get(choice.id) ??
    presentation.dependentFlowByChoiceId.get(choice.id) ?? [choice]
  );
}

/**
 * Every choice `presented` stands for on its level tab: a tab lists one
 * presentation choice per unit (the first skill training slot, a repeated
 * group's first slot, a flow's first step), so a tab's completeness and
 * arrival read the whole units, never only their first slots.
 */
export function presentedUnitChoices(
  presented: readonly EvaluatedChoice[],
  presentation: LevelChoicePresentation,
): readonly EvaluatedChoice[] {
  return presented.flatMap((choice) => presentationUnit(choice, presentation));
}

/** The heading a presentation unit folds to on its level tab. */
export function presentationUnitTitle(
  unit: readonly EvaluatedChoice[],
  presentation: LevelChoicePresentation,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): string {
  const root = unit[0]!;
  if (unit === presentation.grouped.backgrounds) return "Background";
  // One editor for every skill training slot, whatever grants each.
  if (unit === presentation.grouped.skillTraining) return choiceTitle(root);
  if (presentation.repeatedGroupByChoiceId.has(root.id))
    return repeatedChoiceGroupTitle(unit, evaluation, byId);
  return contextualChoiceTitle(root, evaluation, byId);
}

/**
 * What a presentation unit folds to on its level tab (accordionPicksSummary
 * over the unit's picks; a swap reads "Press of Steel → Hurricane Strike"),
 * or undefined when nothing is picked.
 */
export function presentationUnitPicks(
  unit: readonly EvaluatedChoice[],
  presentation: LevelChoicePresentation,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
  build: CharacterBuild | undefined,
): string | undefined {
  return accordionPicksSummary(
    unit,
    presentation,
    (item) => {
      if (item.type === "Replacement")
        return replacementPickSummary(item, evaluation, byId, build);
      const definitionId = selectedDefinitionId(item, evaluation);
      return definitionId === undefined
        ? undefined
        : (byId.get(definitionId.toLocaleLowerCase())?.name ?? definitionId);
    },
    // Each step's heading in the open flow (ChoiceFlowSection).
    (item) => contextualChoiceTitle(item, evaluation, byId),
  );
}

/** What a folded unit with no picks reads. */
export const NO_PICKS_LABEL = "none chosen";

/**
 * A folded unit's status: a house-ruled pick, else an open required slot
 * at a reached level, else complete once something is picked.
 */
export function presentationUnitStatus(
  unit: readonly EvaluatedChoice[],
  evaluation: EvaluatedCharacter,
  effectiveLevel: number,
  picks: string | undefined,
): ChoiceAccordionStatus | undefined {
  if (unit.some((item) => selectedChoiceIsHouseRule(item, evaluation)))
    return "house-rule";
  if (
    unit.some(
      (item) => item.level <= effectiveLevel && isUnresolvedChoice(item),
    )
  )
    return "unresolved";
  return picks === undefined ? undefined : "complete";
}

/** The presentation choice standing for the unit that shows `choice`. */
export function presentationUnitRoot(
  choice: EvaluatedChoice,
  presentation: LevelChoicePresentation,
): EvaluatedChoice {
  const { backgrounds, skillTraining } = presentation.grouped;
  if (backgrounds.includes(choice)) return backgrounds[0]!;
  if (skillTraining.includes(choice)) return skillTraining[0]!;
  return (
    presentation.repeatedGroupByChoiceId.get(choice.id)?.[0] ??
    presentation.dependentFlowByChoiceId.get(choice.id)?.[0] ??
    choice
  );
}

/**
 * The DOM ids an issue's Review tries, most exact first: the choice's own
 * section (a flow's later step, a repeated slot's item), then the group
 * that shows it when its slot has no element of its own (repeated feat or
 * power slots share one table; ability increases, backgrounds and skill
 * training are one editor each), then the level tab's panel.
 */
export function reviewLandingElementIds(
  choice: EvaluatedChoice,
  presentation: LevelChoicePresentation,
  panelId: string,
): readonly string[] {
  const root = presentationUnitRoot(choice, presentation);
  const repeated = presentation.repeatedGroupByChoiceId.get(choice.id);
  const sharedTable =
    presentation.grouped.backgrounds.includes(choice) ||
    presentation.grouped.skillTraining.includes(choice) ||
    (repeated !== undefined &&
      (repeatedChoiceTableKind(repeated) !== undefined ||
        repeated.every((item) => isAbilityIncreaseChoiceType(item.type))));
  return [
    ...new Set([
      ...(sharedTable ? [] : [choiceSectionId(choice.id)]),
      choiceSectionId(root.id),
      panelId,
    ]),
  ];
}

export function selectedDefinitionId(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
): string | undefined {
  return selectedOccurrence(choice, evaluation)?.definitionId;
}

export function choiceForRepeatedCandidate(
  choices: readonly EvaluatedChoice[],
  occupiedChoiceIds: ReadonlySet<string>,
  definitionId: string,
  showAll: boolean,
  replaceFilledSingleChoice = false,
): EvaluatedChoice | undefined {
  const available = choices.find(
    (choice) =>
      !occupiedChoiceIds.has(choice.id) &&
      choice.candidates.some(
        (candidate) =>
          candidate.definitionId === definitionId &&
          isCandidateSelectable(candidate) &&
          isCandidateVisible(candidate, showAll),
      ),
  );
  if (available !== undefined) return available;
  if (!replaceFilledSingleChoice || choices.length !== 1) return undefined;
  const choice = choices[0]!;
  return choice.candidates.some(
    (candidate) =>
      candidate.definitionId === definitionId &&
      isCandidateSelectable(candidate) &&
      isCandidateVisible(candidate, showAll),
  )
    ? choice
    : undefined;
}

export interface RepeatedCandidateScope {
  readonly key: string;
  readonly choices: readonly EvaluatedChoice[];
  readonly candidateIds: readonly string[];
}

export function groupRepeatedCandidateScopes(
  choices: readonly EvaluatedChoice[],
): readonly RepeatedCandidateScope[] {
  const groups = new Map<string, RepeatedCandidateScope>();
  for (const choice of choices) {
    const candidateIds = [
      ...new Set(
        choice.candidates
          .filter((candidate) => !candidate.reasons.includes("category"))
          .map((candidate) => candidate.definitionId),
      ),
    ];
    const signature = `${choice.providerOccurrenceId}\0${[...candidateIds]
      .sort((left, right) => left.localeCompare(right))
      .join("\0")}`;
    const existing = groups.get(signature);
    groups.set(
      signature,
      existing === undefined
        ? { key: signature, choices: [choice], candidateIds }
        : { ...existing, choices: [...existing.choices, choice] },
    );
  }
  return [...groups.values()];
}

export function unresolveEvaluatedChoiceCommand(
  build: CharacterBuild,
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  entities: readonly ContentEntity[],
  occurrenceId: string,
): CharacterCommand | undefined {
  const visit = (
    occurrence: CharacterBuild["levels"][number]["root"],
  ): CharacterBuild["levels"][number]["root"] | undefined =>
    occurrence.id === choice.providerOccurrenceId
      ? occurrence
      : occurrence.children.map(visit).find((value) => value !== undefined);
  const provider = [
    ...build.levels.map((frame) => frame.root),
    ...build.grabbag,
  ]
    .map(visit)
    .find((value) => value !== undefined);
  if (provider === undefined) return undefined;
  const evaluatedProvider = evaluation.occurrences.find(
    (occurrence) => occurrence.id === choice.providerOccurrenceId,
  );
  const providerEntity = entities.find(
    (entity) =>
      entity.id.toLocaleLowerCase() ===
      evaluatedProvider?.definitionId.toLocaleLowerCase(),
  );
  return {
    kind: "choose",
    parentId: provider.id,
    index: findBuildChildIndex(
      provider,
      providerEntity,
      choice.ruleOrdinal,
      choice.index,
    ),
    occurrence: {
      id: occurrenceId,
      identity: { name: "", type: "" },
      acquiredLevel: provider.acquiredLevel,
      legality: "rules-legal",
      children: [],
      unresolved: true,
    },
  };
}

/** The choice's selection; a swap pick a later swap traded away is in
 * `replacedSelections`, not among the active occurrences. */
export function selectedOccurrence(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
) {
  if (choice.selectedOccurrenceId === undefined) return undefined;
  const matches = (occurrence: { readonly id: string }) =>
    occurrence.id === choice.selectedOccurrenceId;
  return (
    evaluation.occurrences.find(matches) ??
    evaluation.replacedSelections?.find(matches)
  );
}

export function choiceTitle(choice: EvaluatedChoice): string {
  const spellbook = /^Power\s+(Daily|Utility)\s+(\d+)$/i.exec(
    choice.spellbook ?? "",
  );
  if (spellbook !== null)
    return `${spellbook[1]![0]!.toLocaleUpperCase()}${spellbook[1]!.slice(1).toLocaleLowerCase()} Spell`;
  // A bare replacement is a power swap, the builder's word for the trade
  // (a level's retrain keeps the Retraining tab's wording).
  if (
    !choice.name &&
    choice.type.trim() === "Replacement" &&
    !isOptionalRetrainingChoice(choice)
  )
    return "Power Swap";
  return choicePresentationLabel(choice.name || choice.type);
}

/** A choice's offered candidates as content records, without the ones the
 *  evaluator lists only as category mismatches. */
export function choiceCandidateEntities(
  choice: EvaluatedChoice,
  byId: ReadonlyMap<string, ContentEntity>,
): ContentEntity[] {
  return choice.candidates.flatMap((candidate) => {
    if (candidate.reasons.includes("category")) return [];
    const entity = byId.get(candidate.definitionId.toLocaleLowerCase());
    return entity === undefined ? [] : [entity];
  });
}

/** How a Build-tab choice asks for its pick, from the same single source as
 *  item choices (`choiceName`/`choiceHeading` in rules-engine). */
export interface ChoiceWording {
  /** What the choice asks for: "Damage Type", "Option", "Language". */
  readonly name: string;
  /** "Choose a damage type", "Choose an option", "Choose a language". */
  readonly heading: string;
  /** The feature or element that makes the choice, as the Build tab heads
   *  it ("Fighting Style", "Linguist"); undefined for a level's own pick. */
  readonly feature?: string;
}

/** A presented usage noun ("Daily Power", "Utility Spell"). */
const CHOICE_USAGE_NOUN =
  /^(?:At-Will|Encounter|Daily|Utility) (?:Power|Spell)$/;

export function choiceWording(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): ChoiceWording {
  const resolve = (reference: string) =>
    byId.get(reference.trim().toLocaleLowerCase());
  // An authored "Choose …" label is the instruction itself, as is any label
  // on an internal container type ("Elemental Specialty"); another label is
  // a section title ("Human Bonus At-Will", "Power Daily 1"), so the choice
  // asks for its type, or the usage the title presents ("Daily Power").
  const label = choice.name?.trim() ?? "";
  const title =
    unlabeledPowerChoiceTitle(choice, evaluation, byId) ?? choiceTitle(choice);
  const slot =
    /^choose\s/i.test(label) ||
    (label !== "" && isInternalChoiceType(choice.type))
      ? { type: choice.type, label }
      : {
          type: CHOICE_USAGE_NOUN.test(title)
            ? title
            : choicePresentationLabel(choice.type),
        };
  const candidates = choiceCandidateEntities(choice, byId);
  const feature =
    contextualChoiceName(choice, evaluation, resolve) ??
    choiceProviderName(choice, evaluation, resolve);
  return {
    name: choiceName(slot, candidates),
    heading: choiceHeading(slot, candidates),
    ...(feature === undefined ? {} : { feature }),
  };
}

/** What a choice-flow step or an option table's name column is headed:
 *  `presented` (the type or title as the Build tab shows it), or — for an
 *  internal container type ("Class Feature") — what the choice asks for
 *  ("Damage Type", "Option"). */
export function choiceStepName(
  choice: EvaluatedChoice,
  byId: ReadonlyMap<string, ContentEntity>,
  presented: string,
): string {
  if (!isInternalChoiceType(choice.type)) return presented;
  const label = choice.name?.trim() ?? "";
  return choiceName(
    label === "" ? { type: choice.type } : { type: choice.type, label },
    choiceCandidateEntities(choice, byId),
  );
}

/** How a level-progression power swap reads in the builder. */
export interface PowerSwapPresentation {
  /** "daily attack", "encounter attack", "utility", … */
  readonly kind: string;
  /** "Swap a daily attack power" */
  readonly title: string;
  /** "At 15th level, replace one of your daily attack powers with a new
   *  one of level 15 or lower." */
  readonly explanation: string;
}

function levelOrdinal(level: number): string {
  const tens = level % 100;
  const suffix =
    tens >= 11 && tens <= 13
      ? "th"
      : (["th", "st", "nd", "rd"][level % 10] ?? "th");
  return `${level}${suffix}`;
}

const SWAP_ATTACK_USAGES = new Set(["at-will", "encounter", "daily"]);

/**
 * A power swap's wording from its own rule (`<replace powerswap=
 * "class,usage,level">`: the level-progression and Essentials swaps that
 * trade a power of that usage for a new one of the level or lower). Labelled
 * replaces (e.g. Paragon Multiclassing) keep their label; retraining has no
 * swap category and gets nothing.
 */
export function powerSwapPresentation(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): PowerSwapPresentation | undefined {
  if (choice.type !== "Replacement" || choice.name !== undefined)
    return undefined;
  const provider = evaluation.occurrences.find(
    ({ id }) => id === choice.providerOccurrenceId,
  );
  const entity =
    provider === undefined
      ? undefined
      : byId.get(provider.definitionId.toLocaleLowerCase());
  if (entity === undefined) return undefined;
  const rule = parseRules(entity.id, entity.rules).find(
    (candidate) =>
      candidate.kind === "replace" &&
      candidate.source.ordinal === choice.ruleOrdinal,
  );
  if (rule?.kind !== "replace" || rule.powerSwap === undefined)
    return undefined;
  const [, usage = "", cap = ""] = rule.powerSwap.split(",");
  const kinds = usage
    .split("|")
    .map((part) => part.trim().toLocaleLowerCase())
    .filter((part) => part !== "")
    .map((part) => (SWAP_ATTACK_USAGES.has(part) ? `${part} attack` : part));
  const maxLevel = Number.parseInt(cap, 10);
  if (kinds.length === 0 || !Number.isFinite(maxLevel)) return undefined;
  const kind = kinds.join(" or ");
  const article = /^[aeiou]/.test(kind) ? "an" : "a";
  return {
    kind,
    title: `Swap ${article} ${kind} power`,
    explanation: `At ${levelOrdinal(choice.level)} level, replace one of your ${kind} powers with a new one of level ${maxLevel} or lower.`,
  };
}

/** The definition a filled replacement gave up, if known, also when that pick
 *  was itself a replacement a later one traded away. */
export function replacedDefinitionId(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
): string | undefined {
  const selected = selectedOccurrence(choice, evaluation);
  if (selected?.replacesId === undefined) return undefined;
  return (
    evaluation.occurrences.find(({ id }) => id === selected.replacesId)
      ?.definitionId ??
    choice.replacementOptions?.find(
      (option) => option.replacesOccurrenceId === selected.replacesId,
    )?.definitionId ??
    evaluation.replacedSelections?.find(({ id }) => id === selected.replacesId)
      ?.definitionId
  );
}

/**
 * A filled replacement's names: what it gave up (undefined when unknown)
 * and what it picked; undefined while unfilled. The saved build's own pick
 * for this slot wins when given; the evaluation reports the same pick, from
 * `replacedSelections` once a later swap traded it away.
 */
export function replacementPickNames(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
  build?: CharacterBuild,
): { readonly from: string | undefined; readonly to: string } | undefined {
  const selected = selectedOccurrence(choice, evaluation);
  if (selected === undefined) return undefined;
  const name = (definitionId: string) =>
    byId.get(definitionId.toLocaleLowerCase())?.name ?? definitionId;
  const provider =
    build === undefined
      ? undefined
      : findOccurrence(build, choice.providerOccurrenceId);
  const direct =
    provider === undefined
      ? undefined
      : provider.children[
          findBuildChildIndex(
            provider,
            provider.identity.definitionId === undefined
              ? undefined
              : byId.get(provider.identity.definitionId.toLocaleLowerCase()),
            choice.ruleOrdinal,
            choice.index,
          )
        ];
  const directReplaced =
    build === undefined || direct?.replacesId === undefined
      ? undefined
      : findOccurrence(build, direct.replacesId);
  if (
    direct?.identity.definitionId !== undefined &&
    directReplaced?.identity.definitionId !== undefined
  )
    return {
      from: name(directReplaced.identity.definitionId),
      to: name(direct.identity.definitionId),
    };
  const replacedId = replacedDefinitionId(choice, evaluation);
  return {
    from: replacedId === undefined ? undefined : name(replacedId),
    to: name(selected.definitionId),
  };
}

/**
 * A filled replacement as "Replaced → New" (just the new pick when the
 * replaced definition is unknown); undefined while unfilled.
 */
export function replacementPickSummary(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
  build?: CharacterBuild,
): string | undefined {
  const names = replacementPickNames(choice, evaluation, byId, build);
  if (names === undefined) return undefined;
  return names.from === undefined ? names.to : `${names.from} → ${names.to}`;
}

/**
 * Providers whose choices are the character's own slots (the level's, the
 * level-1 rules', the class's and race's), so their titles name no source.
 */
const UNSOURCED_PROVIDER_TYPES = new Set([
  ...STRUCTURAL_PROVIDER_TYPES,
  "class",
  "race",
]);

/** Choice types that are one of a kind whatever makes them. */
const UNSOURCED_CHOICE_TYPES = new Set(["race ability bonus"]);

/**
 * What heads a choice before its source is named: a power swap's wording,
 * the feature an internal container type names (`named`), else the generic
 * title (its usage for an unlabeled power slot, else `fallback`).
 */
function baseChoiceTitle(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
  fallback: (choice: EvaluatedChoice) => string,
): { readonly title: string; readonly named: boolean } {
  const swap = powerSwapPresentation(choice, evaluation, byId)?.title;
  if (swap !== undefined) return { title: swap, named: false };
  const named = contextualChoiceName(choice, evaluation, (reference) =>
    byId.get(reference.trim().toLocaleLowerCase()),
  );
  if (named !== undefined)
    return { title: cleanSourceName(named), named: true };
  return {
    title:
      unlabeledPowerChoiceTitle(choice, evaluation, byId) ?? fallback(choice),
    named: false,
  };
}

/**
 * A feature's name as a title or source reads it: without the level
 * progression's "Level N " prefix or a trailing "Feature" type word
 * ("Level 1 Ghost of the Past Starting Feature" → "Ghost of the Past",
 * "Spellscarred Harbinger Level 10 Feature" → "Spellscarred Harbinger").
 * A plural ("Domain Features") is the feature's own name and stays.
 */
export function cleanSourceName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/^Level\s+\d+\s+/i, "")
    .replace(/\s+(?:(?:Starting|Level\s+\d+)\s+)?Feature(?:\s+Option)?$/i, "")
    .trim();
  return cleaned === "" ? name.trim() : cleaned;
}

/** A name set inside a title's parentheses, without nesting them: "Aspects
 *  of the Wild (Hunter)" reads "Aspects of the Wild: Hunter". */
function parenthesizedName(name: string): string {
  return name.replace(/\s*\(([^()]+)\)$/, ": $1");
}

/** A power usage phrase ("Daily Power", "Utility Powers", "At-Will
 *  Spell"), the part of a level-progression feature's name its slot's
 *  title already says. */
const USAGE_PHRASE =
  /(?:At-Will|Encounter|Daily|Utility)\s+(?:Power|Spell)s?/gi;

/** The usage phrases `text` holds, lowercased and singular. */
function usagePhrases(text: string): Set<string> {
  return new Set(
    [...text.matchAll(USAGE_PHRASE)].map(([phrase]) =>
      phrase.toLocaleLowerCase().replace(/\s+/g, " ").replace(/s$/, ""),
    ),
  );
}

/**
 * `source` without the usage phrases `title` already says ("Mage Daily
 * Powers" under "Daily Power 1" → "Mage", "Elementalist Utility Power"
 * under "Daily Utility power" → "Elementalist"): "" when nothing else is
 * left, `source` itself when it repeats none.
 */
function withoutTitleUsage(source: string, title: string): string {
  const said = usagePhrases(title);
  if (said.size === 0) return source;
  return source
    .replace(USAGE_PHRASE, (phrase) =>
      said.has(
        phrase.toLocaleLowerCase().replace(/\s+/g, " ").replace(/s$/, ""),
      )
        ? ""
        : phrase,
    )
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Whether `occurrence` is a feature its unsourced provider (the class, race
 * or level) grants outright, through grants alone, never a pick.
 */
function grantedByOwnSlot(
  occurrence: EvaluatedCharacter["occurrences"][number],
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): boolean {
  let current: EvaluatedCharacter["occurrences"][number] | undefined =
    occurrence;
  const seen = new Set<string>();
  while (current?.kind === "grant" && !seen.has(current.id)) {
    seen.add(current.id);
    const parentId: string | undefined = current.parentId;
    current = evaluation.occurrences.find(({ id }) => id === parentId);
    const type = byId
      .get(current?.definitionId.trim().toLocaleLowerCase() ?? "")
      ?.type.trim()
      .toLocaleLowerCase();
    if (type !== undefined && UNSOURCED_PROVIDER_TYPES.has(type)) return true;
  }
  return false;
}

/** The feature, feat, item, racial trait or paragon path that makes
 *  `choice`, when it is not one of the character's own slots; `internal`
 *  for a builder-mechanics element (Augment Powers, Background Benefit).
 *  A spellbook slot a feature of the class itself grants ("Daily Spell",
 *  the wizard's Spellbook) is the class's own too; a feat's spellbook slot
 *  keeps its source ("Daily Spell (Student of Sword Magic)"). */
function choiceSource(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): { readonly name: string; readonly internal: boolean } | undefined {
  if (UNSOURCED_CHOICE_TYPES.has(choice.type.trim().toLocaleLowerCase()))
    return undefined;
  const provider = evaluation.occurrences.find(
    (occurrence) => occurrence.id === choice.providerOccurrenceId,
  );
  const entity =
    provider === undefined
      ? undefined
      : byId.get(provider.definitionId.trim().toLocaleLowerCase());
  const type = entity?.type.trim().toLocaleLowerCase();
  if (
    provider === undefined ||
    entity === undefined ||
    type === undefined ||
    UNSOURCED_PROVIDER_TYPES.has(type) ||
    (choice.spellbook !== undefined &&
      grantedByOwnSlot(provider, evaluation, byId))
  )
    return undefined;
  return { name: entity.name, internal: type === "internal" };
}

/** Whether `text` holds `phrase` as whole words (a plural too: "Level 1
 *  Mage Daily Powers" holds "Daily Power"). */
function holdsPhrase(text: string, phrase: string): boolean {
  const escaped = phrase.trim().replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    escaped !== "" &&
    new RegExp(`(?:^|\\W)${escaped}s?(?:$|\\W)`, "i").test(text)
  );
}

/**
 * The separate choices (one per rule select; a repeated group's slots,
 * identical selects' included, are one) its provider makes at `choice`'s
 * level under the same base title, `choice` included, in rule order:
 * Channel Divinity's two "Encounter Power" selects. Just `[choice]` when
 * it is the only one.
 */
function siblingChoices(
  choice: EvaluatedChoice,
  base: string,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
  fallback: (choice: EvaluatedChoice) => string,
): readonly EvaluatedChoice[] {
  const level = choiceLevel(choice);
  const byOrdinal = new Map<number, EvaluatedChoice>([
    [choiceSlotGroupOrdinal(choice), choice],
  ]);
  for (const other of evaluation.choices) {
    if (
      other.providerOccurrenceId !== choice.providerOccurrenceId ||
      byOrdinal.has(choiceSlotGroupOrdinal(other)) ||
      choiceLevel(other) !== level ||
      isOptionalRetrainingChoice(other)
    )
      continue;
    if (baseChoiceTitle(other, evaluation, byId, fallback).title === base)
      byOrdinal.set(choiceSlotGroupOrdinal(other), other);
  }
  return [...byOrdinal.values()].sort(
    (a, b) => choiceSlotGroupOrdinal(a) - choiceSlotGroupOrdinal(b),
  );
}

/**
 * A generic title with its source named, so a feature's slot never reads
 * like the level's own (D113 Build tab, owner rule 2026-11-21): "Daily
 * Power (Master of Story and Song)". The source reads without a "Level N"
 * prefix or "Feature" type word (`cleanSourceName`), without the usage
 * phrase the title already says ("Daily Power (Hexblade)" for "Level 1
 * Hexblade Daily Power") and without nested parentheses ("Aspects of the
 * Wild: Hunter"). Another source that already names the title heads it
 * alone ("Bonus Feat"), a title that names its source stays as it is, and
 * the provider's separate same-titled selects are numbered ("Encounter
 * Power 2 (Channel Divinity)"), except identical ones, which are one pick
 * (`choiceSlotGroupOrdinal`: "Daily Power (Mage)"). `generic` replaces the
 * generic title in the result (the Overview's card type) without changing
 * how siblings are counted.
 */
/**
 * Whether `choice` is granted by a specific class feature, feat, racial
 * trait, item or paragon path rather than being one of the character's own
 * level, class or race slots: exactly the choices whose titles name their
 * source (`sourcedChoiceTitle`).
 */
export function isSourcedChoice(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): boolean {
  return (
    baseChoiceTitle(choice, evaluation, byId, choiceTitle).named ||
    choiceSource(choice, evaluation, byId) !== undefined
  );
}

export function sourcedChoiceTitle(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
  generic?: string,
): string {
  return sourcedTitle(choice, evaluation, byId, choiceTitle, generic);
}

function sourcedTitle(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
  fallback: (choice: EvaluatedChoice) => string,
  generic?: string,
): string {
  const base = baseChoiceTitle(choice, evaluation, byId, fallback);
  const found = base.named
    ? { name: base.title, internal: false }
    : choiceSource(choice, evaluation, byId);
  if (found === undefined) return generic ?? base.title;
  const siblings = siblingChoices(
    choice,
    base.title,
    evaluation,
    byId,
    fallback,
  );
  const position =
    siblings.length < 2
      ? undefined
      : siblings.findIndex(
          (sibling) =>
            choiceSlotGroupOrdinal(sibling) === choiceSlotGroupOrdinal(choice),
        ) + 1;
  if (base.named) {
    if (position === undefined) return base.title;
    // A feature's separate options read by what each asks for ("Damage
    // Type (Dragon Breath)") when that tells them apart, else by number.
    const asks = siblings.map(
      (sibling) => choiceWording(sibling, evaluation, byId).name,
    );
    const own = asks[position - 1]!;
    return new Set(asks).size === asks.length && !holdsPhrase(base.title, own)
      ? `${own} (${parenthesizedName(base.title)})`
      : `${base.title} ${position}`;
  }
  const title = generic ?? base.title;
  const named = cleanSourceName(found.name);
  // A level-progression feature named for its slot ("Level 1 Mage Daily
  // Powers") reads by what is left ("Daily Power (Mage)").
  const source = withoutTitleUsage(named, title);
  const numbered = position === undefined ? title : `${title} ${position}`;
  if (source === "") return numbered;
  if (position !== undefined || source !== named)
    return `${numbered} (${parenthesizedName(source)})`;
  if (holdsPhrase(title, source)) return title;
  if (holdsPhrase(source, title)) return source;
  // A builder-mechanics element is nothing the player picked: it only
  // lends its name when that is the better title.
  if (found.internal) return title;
  return `${title} (${parenthesizedName(source)})`;
}

export function contextualChoiceTitle(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): string {
  return sourcedTitle(choice, evaluation, byId, choiceTitle);
}

function timelineChoiceTitle(choice: EvaluatedChoice): string {
  const identityLabel = identityChoiceLabel(choice.type);
  if (identityLabel !== undefined) return identityLabel;
  return ["Class", "Race", "Background", "Theme"].includes(
    legacyChoiceSection(choice),
  )
    ? choicePresentationLabel(choice.type)
    : choiceTitle(choice);
}

export function contextualTimelineChoiceTitle(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): string {
  return sourcedTitle(choice, evaluation, byId, timelineChoiceTitle);
}

const powerGroupLabels: Readonly<Record<LegacyVisualTone, string>> = {
  feature: "Features",
  "at-will": "At-Will Powers",
  encounter: "Encounter Powers",
  daily: "Daily Powers",
  utility: "Utility Powers",
  item: "Item Powers",
  neutral: "Powers",
};

/** A lone power slot headed by its usage ("Daily Power"). */
const powerSlotLabels: Readonly<Partial<Record<LegacyVisualTone, string>>> = {
  "at-will": "At-Will Power",
  encounter: "Encounter Power",
  daily: "Daily Power",
  utility: "Utility Power",
  item: "Item Power",
};

/**
 * The usage tone power slots' powers share: their picks' once every slot
 * has one, else their offered candidates'. Picks first, so the Overview
 * (whose evaluation lists only each slot's pick, `candidateDetailLevels`)
 * heads a filled slot as the Build tab does. Undefined when the powers'
 * usages differ or nothing is known.
 */
function sharedPowerSlotTone(
  choices: readonly EvaluatedChoice[],
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): LegacyVisualTone | undefined {
  const picks = choices.map((choice) =>
    selectedDefinitionId(choice, evaluation),
  );
  const ids = picks.every((pick) => pick !== undefined)
    ? (picks as readonly string[])
    : choices.flatMap((choice) =>
        choice.candidates
          .filter(({ reasons }) => !reasons.includes("category"))
          .map(({ definitionId }) => definitionId),
      );
  const tones = new Set(
    ids.flatMap((id) => {
      const entity = byId.get(id.toLocaleLowerCase());
      return entity === undefined ? [] : [entityVisualTone(entity)];
    }),
  );
  tones.delete("neutral");
  return tones.size === 1 ? [...tones][0] : undefined;
}

/**
 * A power slot whose rule names neither a label nor a spellbook (a class
 * feature's, feat's or paragon path's `select type="Power"`, e.g. Master of
 * Story and Song's daily) is headed by the usage its powers share, as the
 * level's own slots are ("Daily Power"), never the bare type "Power".
 * Undefined for any other choice, or when the powers' usages differ.
 */
export function unlabeledPowerChoiceTitle(
  choice: EvaluatedChoice,
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): string | undefined {
  if (choice.type.trim().toLocaleLowerCase() !== "power") return undefined;
  if (choiceTitle(choice) !== "Power") return undefined;
  const tone = sharedPowerSlotTone([choice], evaluation, byId);
  return tone === undefined ? undefined : powerSlotLabels[tone];
}

/**
 * A group of repeated power slots is headed by the usage its powers share
 * (`sharedPowerSlotTone`), else "Powers"; another group by its slots'
 * title. Either names the group's source (`sourcedChoiceTitle`).
 */
export function repeatedChoiceGroupTitle(
  choices: readonly EvaluatedChoice[],
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): string {
  const first = choices[0]!;
  if (!choices.every((choice) => choice.type.trim().toLowerCase() === "power"))
    return sourcedChoiceTitle(first, evaluation, byId);
  const tone = sharedPowerSlotTone(choices, evaluation, byId);
  return sourcedChoiceTitle(
    first,
    evaluation,
    byId,
    tone === undefined ? "Powers" : powerGroupLabels[tone],
  );
}

export function choiceSectionIcon(section: string): IconName {
  switch (section) {
    case "Class":
      return "character";
    case "Race":
      return "race";
    // A theme's cards share the background's icon (entityTypeIcon), and
    // so does its section heading.
    case "Background":
    case "Theme":
      return "background";
    case "Ability Scores":
      return "ability";
    case "Companion":
      return "companion";
    case "Skills":
      return "skill";
    case "Powers":
      return "power";
    case "Spellbook":
      return "book";
    case "Feats":
      return "feat";
    case "Character Details":
      return "details";
    default:
      return "content";
  }
}

export function isCompanionOwnedChoice(
  choice: EvaluatedChoice,
  occurrenceById: ReadonlyMap<
    string,
    EvaluatedCharacter["occurrences"][number]
  >,
  byId: ReadonlyMap<string, ContentEntity>,
): boolean {
  if (isCompanionChoiceType(choice.type)) return true;
  const visited = new Set<string>();
  let providerId: string | undefined = choice.providerOccurrenceId;
  while (providerId !== undefined && !visited.has(providerId)) {
    visited.add(providerId);
    const provider = occurrenceById.get(providerId);
    if (provider === undefined) return false;
    const providerType = byId
      .get(provider.definitionId.toLocaleLowerCase())
      ?.type.trim()
      .toLocaleLowerCase();
    if (providerType === "companion" || providerType === "familiar")
      return true;
    providerId = provider.parentId;
  }
  return false;
}

/** The level 1 point-buy editor, where an ability-score issue lands. */
export const BASE_ABILITIES_SECTION_ID = "choice-section-base-abilities";

export function choiceSectionId(choiceId: string): string {
  return `choice-section-${choiceId.replaceAll(/[^a-zA-Z0-9_-]/g, "-")}`;
}

export function findOccurrence(
  build: CharacterRecord["build"],
  id: string,
): BuildOccurrence | undefined {
  const visit = (occurrence: BuildOccurrence): BuildOccurrence | undefined =>
    occurrence.id === id
      ? occurrence
      : occurrence.children.map(visit).find((value) => value !== undefined);
  return [...build.levels.map((frame) => frame.root), ...build.grabbag]
    .map(visit)
    .find((value) => value !== undefined);
}
/** The Build tab's rows for a level: everything but the Details tab's
 *  choices (a class's required deity stays, in Class) and the optional
 *  retrain (Retraining tab). */
export function buildTabChoices(
  choices: readonly EvaluatedChoice[],
): readonly EvaluatedChoice[] {
  return choices.filter(
    (choice) =>
      !isOptionalRetrainingChoice(choice) &&
      (!isCharacterDetailChoice(choice) || isRequiredClassDeityChoice(choice)),
  );
}

/** The Retraining tab's levels: each reached level's optional retrains. */
export function retrainingChoicesByLevel(
  evaluation: EvaluatedCharacter,
  effectiveLevel: number,
): ReadonlyMap<number, readonly EvaluatedChoice[]> {
  const byLevel = new Map<number, EvaluatedChoice[]>();
  for (const choice of evaluation.choices) {
    if (!isOptionalRetrainingChoice(choice)) continue;
    if (choice.level > effectiveLevel) continue;
    byLevel.set(choice.level, [...(byLevel.get(choice.level) ?? []), choice]);
  }
  return byLevel;
}

export interface LevelRetrain {
  readonly choice: EvaluatedChoice;
  readonly category: RetrainingCategory | undefined;
  readonly from: string;
  readonly to: string;
  readonly toId: string | undefined;
}

function retrainedEntityName(
  definitionId: string | undefined,
  byId: ReadonlyMap<string, ContentEntity>,
): string {
  if (definitionId === undefined) return "";
  return byId.get(definitionId.toLocaleLowerCase())?.name ?? definitionId;
}

/** The retrain made at a level (one per level), if any. */
export function levelRetrain(
  choices: readonly EvaluatedChoice[],
  evaluation: EvaluatedCharacter,
  byId: ReadonlyMap<string, ContentEntity>,
): LevelRetrain | undefined {
  for (const choice of choices) {
    const selected = selectedOccurrence(choice, evaluation);
    if (selected === undefined) continue;
    const replacedId = replacedDefinitionId(choice, evaluation);
    return {
      choice,
      category: retrainingCategory(
        replacedId === undefined
          ? undefined
          : byId.get(replacedId.toLocaleLowerCase())?.type,
      ),
      from: retrainedEntityName(replacedId, byId),
      to: retrainedEntityName(selected.definitionId, byId),
      toId: selected.definitionId,
    };
  }
  return undefined;
}
