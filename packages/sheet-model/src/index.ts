import {
  characterWalletTextKey,
  detailsWithLegacyTextStrings,
  formatInventoryItemName,
  walletTextLevel,
  type CharacterBuild,
  type BuildInventoryElement,
  type LegacyCharacterSnapshot,
  type LegacyLootSnapshot,
  type LegacyPowerSnapshot,
} from "@4ecb/character-domain";
import {
  contentEntitiesById,
  displayPrerequisites,
  isUserFacingSpecific,
  powerAttackSlots,
  readCreatureStatBlock,
  readFormulaItems,
  readItemRulesText,
  weaponPropertyText,
  type ClauseResource,
  type ContentEntity,
  type FormulaItems,
  type SpecificField,
} from "@4ecb/content-domain";
import {
  abilityModifier,
  aggregateInventory,
  evaluationInventory,
  applyFieldOverlays,
  halfLevel,
  knownRecords,
  legacyLoadoutHints,
  loadoutContext,
  overlaidEntity,
  recordFieldOverlays,
  resolveLoadoutAssignments,
  type CharacterInventoryEntry,
  type EvaluatedCharacter,
  type EvaluatedPower,
  type FieldOverlay,
  type PowerVariant,
} from "@4ecb/rules-engine";

import {
  inactiveFeatureClauses,
  markInactiveFeatureClauses,
  type InactiveFeatureClauses,
} from "./power-feature-clauses";
import {
  creatureRecord,
  defaultPowerVariant,
  descriptionRepeatsStatBlock,
  sheetCreatureCard,
  summonCommandRows,
  summonCommandVariants,
  summonCreatureFieldNames,
  summonRowsOnCreature,
  type SheetCreatureCard,
} from "./creature-card";
import { universalPowerDefinitionIds } from "./power-reference";
import {
  missingClauseResources,
  withoutInapplicableClauses,
} from "./applicable-properties";
import { mergeAdditionalEffects } from "./additional-effects";
import { withUniversalActionCards } from "./universal-action-cards";
import {
  isFamiliarEntity,
  sheetFamiliarCard,
  type SheetCompanionCard,
} from "./familiar-card";
import { sheetBeastCompanionCard } from "./beast-companion-card";
import { sheetAssociateCard } from "./associate-card";
import {
  inventoryWeight,
  inventoryHoldingWeight,
  sheetEncumbrance,
  type SheetEncumbrance,
} from "./encumbrance";
import {
  contentReferenceFinder,
  inventoryPackageGroups,
} from "./inventory-packages";
import {
  withSheetOverview,
  type SheetOverview,
  type OverviewInventory,
} from "./overview";
import {
  featureChoices,
  markChoicesShownElsewhere,
  type SheetFeatureChoice,
} from "./feature-choices";
import { sheetDeckRecordIds } from "./card-deck";
import {
  augmentParentOf,
  augmentVersionIdsOf,
  combinedAugmentCard,
  withCombinedAugmentCards,
  type AugmentCardParts,
  type SheetPowerAugment,
} from "./augment-cards";
export {
  augmentParentOf,
  augmentVersionIdsOf,
  type SheetAugmentNumbers,
  type SheetPowerAugment,
} from "./augment-cards";
import {
  sheetDeityReference,
  type SheetDeityReference,
} from "./deity-reference";
import { godFragmentPowerCards } from "./god-fragment-card";
import {
  powerCardMentionEffects,
  powerMentionEffects,
  type PowerMentionEffect,
  type PowerMentionHolding,
} from "./power-mention-effects";
import { sheetItemSetCards, type SheetItemSetCard } from "./item-set-card";
import { characterClassName } from "./class-identity";
import { featureNoteHidden, featureNoteText } from "./feature-notes";
import {
  POWER_CARD_BODY_EXCLUDES,
  isPowerCardRuleExcluded,
  movementTechniqueOf,
  powerClassBlock,
  spellbookPowerIds,
} from "./power-card-header";
export { characterClassName, hybridClassName } from "./class-identity";
export { featureNoteHidden, featureNoteText } from "./feature-notes";
export { learnedRecordFieldLabel } from "./learned-record-fields";
export {
  CREATURE_ACTIONS_KEY_SUFFIX,
  creatureCardText,
  creatureCardTitle,
  creatureCardTypeLabel,
  creatureRecord,
  defaultPowerVariant,
  descriptionRepeatsStatBlock,
  itemCardBesideCreature,
  sheetCreatureCard,
  sheetCreatureCardKeyBase,
  summonCommandRows,
  summonCommandVariants,
  summonCreatureFieldNames,
  summonRowsOnCreature,
  type SheetCreatureCard,
  type SheetCreatureCardInput,
  type SheetCreatureCardPart,
  type SheetCreatureCommandVariant,
  type SheetCreatureRoll,
  type SummonCommandVariant,
  type SheetCreatureEntry,
  type SheetCreatureOrigin,
} from "./creature-card";
import { learnedRecordFieldLabel } from "./learned-record-fields";
import { powerVariantLabel } from "./power-variant-label";
export {
  NO_IMPLEMENT_ROW_LABEL,
  powerVariantLabel,
} from "./power-variant-label";
export {
  POWER_CARD_BODY_EXCLUDES,
  POWER_CARD_RULE_EXCLUDES,
  isPowerCardRuleExcluded,
  isPowerTargetLabel,
  movementTechniqueOf,
  powerClassBlock,
  spellbookPowerIds,
} from "./power-card-header";
// The loadout resolver lives in the rules engine, which evaluates the same
// placements (D101).
export {
  inventoryAlternateSlot,
  inventoryDefinitionIds,
  inventoryForcedTwoHanded,
  inventoryIsVersatile,
  inventoryRequiresBothHands,
  inventorySlotCandidates,
  inventoryUnwieldableReason,
  inventoryWieldsTwoHanded,
  isAuthoredShield,
  legacyLoadoutHints,
  loadoutContext,
  loadoutRingSlotCount,
  resolveLoadoutAssignments,
  RING_SLOT_IDS,
  type LegacyLoadoutHints,
  type LoadoutContext,
  type LoadoutSlotContext,
  type LoadoutHolding,
  type ResolvedLoadoutAssignments,
} from "@4ecb/rules-engine";
export {
  contentReferenceFinder,
  inventoryPackageGroups,
  inventoryPackagePair,
  packageSplit,
  plainHoldingOf,
  type InventoryPackageGroup,
  type InventoryPackagePair,
} from "./inventory-packages";
export {
  classLeadPhrase,
  entityCardFieldPlacements,
  entityCardFields,
  immortalityText,
  layoutCardFields,
  type CardField,
  type CardFieldLayout,
  type CardFieldPlace,
  type CardFieldPlacement,
  type EntityCardFields,
} from "./entity-card-fields";
export { grantedBenefitsText } from "./granted-benefits-text";
export {
  deityDomains,
  deityCountsAs,
  deityCountsAsText,
  deityDomainsText,
  deityCardFields,
  deitySubheaderRows,
  DEITY_SUBHEADER_SPECIFICS,
  sheetDeityReference,
  type DeityCardFields,
  type DeityField,
  type SheetDeityReference,
} from "./deity-reference";
export {
  godFragmentConstantBenefits,
  godFragmentPowerCard,
  isGodFragmentEntity,
} from "./god-fragment-card";
export {
  isRulesReferencePower,
  isSheetPlayCard,
  SHEET_DECK_GROUPS,
  sheetCardDeck,
  sheetCompanionCardKeyBase,
  sheetItemCardKeyBase,
  sheetPowerCardKeyBase,
  deckPowerCards,
  sortedPowerCards,
  type SheetDeckCard,
  type SheetDeckEntry,
  type SheetDeckGroup,
  type SheetPlayCard,
} from "./card-deck";
export {
  applySheetLayout,
  ITEM_RULES_TEXT_KEY_SUFFIX,
  sheetHiddenSections,
  sheetLayoutCardKey,
  sheetLayoutCardKeys,
  type ResolvedSheetLayout,
  type SheetLayoutCard,
  type SheetLayoutReminder,
} from "./sheet-layout";
export {
  itemSetOf,
  sheetItemSetCard,
  sheetItemSetCards,
  type SheetItemSetBenefit,
  type SheetItemSetCard,
} from "./item-set-card";
import {
  sheetProficiencies,
  type SheetProficiencyGroup,
} from "./proficiencies";
export {
  featureChoiceText,
  SHEET_ALIAS_TYPES,
  type SheetFeatureChoice,
} from "./feature-choices";
export {
  featureRowTitle,
  soleClassName,
  withoutDanglingChoiceLeadIn,
} from "./feature-titles";
export {
  type SheetProficiencyGroup,
  type SheetProficiencyKind,
  type SheetWeaponCategory,
  type SheetWeaponCategoryRange,
  type SheetWeaponCategoryTier,
} from "./proficiencies";
export {
  classifyPower,
  classifyPowerCard,
  classifyPowerEntity,
  powerActionLabel,
  powerActionName,
  powerActionRank,
  powerUsageCategory,
  type PowerCardTone,
  type PowerClassification,
  type PowerClassificationInput,
  type PowerUsageCategory,
} from "./power-classification";
export {
  FAMILIAR_RULES_REMINDER,
  isFamiliarEntity,
  sheetFamiliarCard,
  type SheetCompanionCard,
  type SheetFamiliarCard,
} from "./familiar-card";
export {
  BEAST_COMPANION_COMMANDS,
  BEAST_NOTES_KEY_SUFFIX,
  SENTINEL_COMPANION_COMMANDS,
  sheetBeastCompanionCard,
  type SheetBeastCompanionCard,
  type SheetBeastCompanionCardPart,
} from "./beast-companion-card";
export { sheetAssociateCard, type SheetAssociateCard } from "./associate-card";
export type {
  SheetOverview,
  OverviewFeature,
  OverviewInventory,
  OverviewReminder,
  OverviewReminderCandidate,
} from "./overview";
export {
  deityFeature,
  featureReferenceDescription,
  featureReferenceFields,
} from "./overview";
export {
  combinedConditionalModifiers,
  conditionalModifiers,
  type ConditionalModifier,
  type ConditionalModifierSurface,
} from "./conditional-modifiers";
export type { DefensiveTrait } from "./defensive-traits";
export {
  CONDITIONAL_DEFENSES_POINTER,
  CONDITIONAL_MODIFIERS_HEADING,
  defensiveTraitText,
  hasConditionalDefenses,
  isSavingThrowTrait,
  playDataDefenseLine,
  type PlayDataDefensesInput,
} from "./play-data-defenses";

/** Content types listed by name in the sheet's features section. */
export const SHEET_FEATURE_TYPES: readonly string[] = [
  "Racial Trait",
  "Class Feature",
  "Feat",
  "Theme",
  "Background",
  "Paragon Path",
  "Epic Destiny",
  "Language",
];

/** Content types shown in the sheet's identity block, with their detail key. */
export const SHEET_IDENTITY_TYPES = [
  ["Race", "Race"],
  ["Class", "Class"],
  ["Theme", "Theme"],
  ["Paragon Path", "ParagonPath"],
  ["Epic Destiny", "EpicDestiny"],
  ["Size", "Size"],
  ["Gender", "Gender"],
  ["Alignment", "Alignment"],
  ["Deity", "Deity"],
] as const;

export interface SheetValue {
  readonly label: string;
  readonly value: string;
  /**
   * A power card's rider line keyed to a class feature the character
   * doesn't have (`markInactiveFeatureClauses`): the feature it needs.
   * Only builder panes carry these lines (struck through); the sheet
   * model's cards drop them.
   */
  readonly inactiveFeature?: string;
  /** With `inactiveFeature`, when the choice that would grant it isn't
   *  resolved: that choice ("Bardic Virtue"), still open or absent (the
   *  character has neither it nor any option, e.g. a skald). */
  readonly inactiveChoice?: {
    readonly name: string;
    readonly state: "open" | "absent";
  };
}

/** A features-section row; choices made under it show on the row. */
export interface SheetFeatureEntry extends SheetValue {
  readonly choices?: readonly SheetFeatureChoice[];
}

export interface SheetCard {
  readonly id?: string;
  /** An item card's inventory holding (evaluated sheets), its stable key. */
  readonly holdingId?: string;
  /**
   * An item whose holding asks for no card (legacy `showPowerCard="0"`): it
   * stays in the model, and the sheet layout decides whether it prints.
   */
  readonly hiddenByDefault?: boolean;
  readonly kind: "power" | "item";
  readonly name: string;
  readonly itemType?: string;
  readonly baseItemType?: string;
  readonly usage?: string;
  /** Evaluated uses per encounter, present only above 1 (legacy
   *  twice-per-encounter powers and _ADDITIONAL_USES). */
  readonly encounterUses?: number;
  readonly actionType?: string;
  readonly keywords?: string;
  readonly attack?: string;
  readonly damage?: string;
  readonly damageType?: string;
  readonly critical?: string;
  readonly brutal?: number;
  readonly fields: readonly SheetValue[];
  /** Retained legacy index metadata, separate from authored card rule fields. */
  readonly referenceFields?: readonly SheetValue[];
  /** Positively identified unconditional generic starting-rule power grant. */
  readonly universal?: boolean;
  /** Authored shared encounter allowance; not inferred from the power name. */
  /** Powers that spend one shared use per encounter. */
  readonly sharedUsage?: "Channel Divinity" | "Second Wind";
  /**
   * An augmentable power's card (D118): its augment versions' cards folded
   * into one, under the parent power's ID and name. These are the version
   * records it shows (version 0 first), for lookups and saved layout keys.
   */
  readonly augmentVersionIds?: readonly string[];
  /** Its "Augment N" sections after the unaugmented power (D118). */
  readonly augments?: readonly SheetPowerAugment[];
  readonly basicAttackKind?: "melee" | "ranged";
  readonly flavor?: string;
  readonly prerequisites?: string;
  readonly description?: string;
  /**
   * An item card shown beside its creature's card (a mount, D110): the
   * description is the creature's, so only the creature card shows it (all
   * of it in a builder pane, its tables in print) and the item card keeps
   * its item parts (`itemCardBesideCreature`).
   */
  readonly descriptionOnCreatureCard?: true;
  /**
   * The part of an item's description its printed card prints after its
   * rules: an artifact's concordance and states, a cursed item's curse
   * rules (`_Item Rules Text IR`). Builder panes show the whole description.
   */
  readonly rulesText?: string;
  /** What `rulesText` is: an artifact's concordance or roll table, or a
   *  curse. */
  readonly rulesTextKind?: "concordance" | "table" | "curse";
  readonly source?: string;
  readonly variants?: readonly SheetPowerVariant[];
  /** Calculation diagnostics, never authored rules or physical-card sections. */
  readonly calculationWarnings?: readonly string[];
  readonly additionalEffects?: readonly SheetAdditionalEffect[];
  /** The legacy card's CLASS block: the power's class, "Racial", or a skill
   *  power's skill (`powerClassBlock`). */
  readonly classBlock?: string;
  /** Known only through a spellbook slot (legacy "SPELLBOOK" subtitle). */
  readonly spellbook?: boolean;
  /** A monk full discipline's movement technique, printed on its card. */
  readonly movementTechnique?: SheetMovementTechnique;
  /**
   * A summon power whose creature card (D111) carries everything this card
   * would print beyond its header (a hexblade's pact creature): the deck
   * prints no card for it; page-1 lists and the power index keep it, and
   * the creature card's type bar shows its usage.
   */
  readonly foldedIntoCreature?: boolean;
  /**
   * An item card printed in two (D110's companion split, applied to an
   * item whose `rulesText` overflows its card at the minimum text size):
   * `rules` leaves that text out, `rules-text` is that text alone, titled
   * by `itemRulesTextTitle` ("<name> — Curse").
   */
  readonly part?: "rules" | "rules-text";
}

/** The movement technique part of a monk full discipline's card. */
export interface SheetMovementTechnique {
  readonly id: string;
  readonly name: string;
  readonly actionType?: string;
  readonly attackType?: string;
  /** Its card-body fields (the legacy power-card excludes removed). */
  readonly fields: readonly SheetValue[];
}

export interface SheetAdditionalEffect {
  readonly text: string;
  readonly source: "authoritative-evaluation" | "legacy-cache";
  readonly provider?: string;
  readonly provenanceId?: string;
  /** Belongs only on its card (special cards), not in page-1 reminders. */
  readonly cardOnly?: boolean;
}

export type SheetLearnedReferenceKind =
  "ritual" | "alchemical-formula" | "martial-practice";

/** Known-record groups in their sheet and builder order. */
export const LEARNED_REFERENCE_KINDS: readonly SheetLearnedReferenceKind[] = [
  "ritual",
  "alchemical-formula",
  "martial-practice",
];

/** Why an evaluated sheet knows a record. Legacy caches can't tell. */
/**
 * A known rules reference, distinct from quantity-bearing physical gear.
 * The sheet shows what the character knows, not where it came from (D114
 * amendment): no learned/granted/chosen provenance.
 */
export interface SheetLearnedReference {
  readonly id?: string;
  readonly kind: SheetLearnedReferenceKind;
  readonly name: string;
  /** The one card format (D079) for on-screen surfaces. */
  readonly card: SheetCard;
  readonly fields: readonly SheetValue[];
  readonly flavor?: string;
  readonly prerequisites?: string;
  readonly description?: string;
  readonly source?: string;
}

export interface SheetPowerVariant {
  readonly basicAttackTypes?: readonly ("melee" | "ranged")[];
  readonly id: string;
  readonly equipmentName: string;
  readonly equipped: boolean;
  readonly weaponDamage?: string;
  readonly hand?: "main" | "off";
  readonly pairedEquipmentName?: string;
  readonly ability?: string;
  readonly powerBonus?: number;
  readonly attack?: string;
  readonly attacks?: readonly SheetPowerAttack[];
  /** Every attack of this variant is the beast companion's own. */
  readonly attacker?: "beast";
  readonly damage?: string;
  readonly damageType?: string;
  readonly additionalEffects?: readonly SheetAdditionalEffect[];
}

export interface SheetPowerAttack {
  readonly id: string;
  readonly ordinal: number;
  readonly ability: string;
  readonly powerBonus: number;
  readonly attack: string;
  readonly target?: string;
  readonly damage?: string;
  readonly damageType?: string;
  readonly weaponRole?: "main" | "off";
  readonly eligible?: boolean;
  /** The beast companion makes this attack, with its own numbers. */
  readonly attacker?: "beast";
}

export interface CharacterSheetModel {
  readonly encumbrance?: SheetEncumbrance;
  readonly currency?: readonly SheetValue[];
  readonly overview?: SheetOverview;
  readonly source: "legacy-cache" | "native-empty" | "authoritative-evaluation";
  readonly identity: readonly SheetValue[];
  readonly abilities: readonly SheetValue[];
  readonly defenses: readonly SheetValue[];
  readonly resources: readonly SheetValue[];
  readonly senses: readonly SheetValue[];
  readonly skills: readonly SheetValue[];
  readonly equipment: readonly SheetValue[];
  readonly features: readonly {
    readonly group: string;
    readonly entries: readonly SheetFeatureEntry[];
  }[];
  /** Proficiencies by kind (evaluated sheets only). */
  readonly proficiencies?: readonly SheetProficiencyGroup[];
  readonly powers: readonly SheetCard[];
  readonly items: readonly SheetCard[];
  /** The beast companion, then familiars, printed after the Skills card. */
  readonly companions: readonly SheetCompanionCard[];
  /** Sets the character owns pieces of; each card follows its pieces'. */
  readonly itemSets?: readonly SheetItemSetCard[];
  /** The deity's Character Reference entry (evaluated sheets only). */
  readonly deity?: SheetDeityReference;
  readonly learnedReferences: readonly SheetLearnedReference[];
  readonly notes: readonly SheetValue[];
}

/**
 * The wallet text, verbatim, at `legacyLevel`: the character's one current
 * wallet at its level (D097), or a legacy cache sheet's at its saved level.
 */
function sheetCurrency(
  details: Readonly<Record<string, string>>,
  textStrings: Readonly<Record<string, string>>,
  legacyLevel?: number,
): SheetValue[] {
  return (["carried", "stored"] as const).map((location) => {
    const label = location === "carried" ? "Carried" : "Stored";
    const level = walletTextLevel(
      textStrings,
      location,
      legacyLevel === undefined
        ? undefined
        : Math.min(30, Math.max(1, Math.floor(legacyLevel))),
    );
    if (level !== undefined)
      return {
        label,
        value:
          textStrings[characterWalletTextKey(level, location)]?.trim() ||
          "0 gp",
      };
    return { label, value: details[`${label}Money`]?.trim() || "—" };
  });
}

export interface SheetModelOptions {
  readonly countCoinWeight?: boolean;
  readonly resolveAbilityChoices?: boolean;
  /**
   * Show the ability modifiers and half levels power text names compactly
   * ("2d6 + CHA (4)") instead of the legacy annotation ("2d6 + your
   * Charisma modifier (+4)"). Off by default here.
   */
  readonly compactAbilityValues?: boolean;
  /**
   * Hide implement-power variants for items the character is not proficient
   * with as implements (D081). Legacy lists every owned weapon and implement;
   * defaults to true.
   */
  readonly proficientEquipmentOnly?: boolean;
  /**
   * Leave out of item cards the Property sentences that need a resource the
   * character lacks (power points, Channel Divinity), as stored at pack
   * build (`_Resource Clauses IR`). The printed sheet's setting; off by
   * default here.
   */
  readonly hideInapplicableItemProperties?: boolean;
  readonly inventoryCategory?: (
    elements: readonly BuildInventoryElement[],
  ) => string | undefined;
}

function inventoryCategoryFields(
  elements: readonly BuildInventoryElement[],
  options: SheetModelOptions,
): Pick<OverviewInventory, "category"> {
  const category = options.inventoryCategory?.(elements);
  return category === undefined ? {} : { category };
}

/** Marks a Channel Divinity power, by its keyword or its authored "Channel
 * Divinity" usage line (most deity feats carry only the line). */
function withChannelDivinityUsage(
  card: SheetCard,
  definition: ContentEntity | undefined,
): SheetCard {
  if (card.sharedUsage !== undefined) return card;
  const fields = [
    ...card.fields,
    ...(definition?.specifics.map((field) => ({
      label: field.name,
      value: field.value,
    })) ?? []),
  ];
  return /(?:^|,)\s*Channel Divinity\s*(?:,|$)/i.test(card.keywords ?? "") ||
    fields.some(
      (field) =>
        field.label.trim().toLowerCase() === "channel divinity" &&
        field.value.trim().length > 0,
    )
    ? { ...card, sharedUsage: "Channel Divinity" }
    : card;
}

/**
 * The printed sheet's card: without the rider lines keyed to a feature the
 * character doesn't have (`markInactiveFeatureClauses`), which only
 * builder panes show.
 */
function withoutInactiveFeatureClauses(card: SheetCard): SheetCard {
  const active = (field: SheetValue) => field.inactiveFeature === undefined;
  if (
    card.fields.every(active) &&
    (card.augments ?? []).every((augment) => augment.fields.every(active))
  )
    return card;
  return {
    ...card,
    fields: card.fields.filter(active),
    ...(card.augments === undefined
      ? {}
      : {
          augments: card.augments.map((augment) => ({
            ...augment,
            fields: augment.fields.filter(active),
          })),
        }),
  };
}

/**
 * How an augmentable power's version cards fold into one card (D118): the
 * parent's authored fields, filtered and personalized as a power card's.
 */
function augmentCardParts(
  lookup: (id: string) => ContentEntity | undefined,
  personalize: (text: string) => string,
  inactiveClauses: InactiveFeatureClauses = new Map(),
  prerequisiteLines?: Readonly<Record<string, string>>,
): AugmentCardParts {
  return {
    lookup,
    parentFields: (parent) =>
      markInactiveFeatureClauses(
        [...parent.specifics]
          .sort((left, right) => left.ordinal - right.ordinal)
          .filter(
            (specific) =>
              isUserFacingPowerField(specific) &&
              !CARD_HEADER_POWER_FIELDS.has(
                specific.name.trim().toLocaleLowerCase(),
              ),
          )
          .map(({ name, value }) => ({
            label: name,
            value: personalize(value),
          })),
        inactiveClauses,
      ),
    presentation: (parent) => entityPresentation(parent, prerequisiteLines),
  };
}

function withPowerReferenceMetadata(
  model: CharacterSheetModel,
  content: readonly ContentEntity[],
): CharacterSheetModel {
  const universal = universalPowerDefinitionIds(content);
  const definitions = entityMap(content);
  return {
    ...model,
    powers: model.powers
      .map((card) => ({
        ...card,
        ...(card.id && universal.has(card.id.trim().toLowerCase())
          ? { universal: true }
          : {}),
      }))
      .map((card) =>
        withChannelDivinityUsage(
          card,
          card.id ? definitions.get(card.id.trim().toLowerCase()) : undefined,
        ),
      ),
  };
}

function extendedLegacyNotes(
  textStrings: Readonly<Record<string, string>>,
): SheetValue[] {
  const fields = [
    ["Character Background", "NOTE_Character Background"],
    ["RPGA Notes", "NOTE_RPGA Notes"],
  ] as const;
  return fields.flatMap(([label, name]) => {
    const value = textStrings[name];
    return value === undefined || value.length === 0 ? [] : [{ label, value }];
  });
}

const ABILITIES = [
  "Strength",
  "Constitution",
  "Dexterity",
  "Intelligence",
  "Wisdom",
  "Charisma",
] as const;
const SKILLS = [
  "Acrobatics",
  "Arcana",
  "Athletics",
  "Bluff",
  "Diplomacy",
  "Dungeoneering",
  "Endurance",
  "Heal",
  "History",
  "Insight",
  "Intimidate",
  "Nature",
  "Perception",
  "Religion",
  "Stealth",
  "Streetwise",
  "Thievery",
] as const;

function values(
  stats: Readonly<Record<string, string>>,
  names: readonly string[],
): SheetValue[] {
  return names.flatMap((name) =>
    stats[name] === undefined ? [] : [{ label: name, value: stats[name] }],
  );
}

/**
 * A psionic character's daily pool (the "Power Points" class-feature stat),
 * listed only when it is above 0, as legacy's power list printed it
 * (CharTracker PanelModelPowerList).
 */
export const POWER_POINTS_RESOURCE = "Power Points";
function withPowerPoints(
  resources: readonly SheetValue[],
  value: string | undefined,
): SheetValue[] {
  return value !== undefined && Number(value) > 0
    ? [...resources, { label: POWER_POINTS_RESOURCE, value }]
    : [...resources];
}

/** The content's records by id, built once per content. */
function entityMap(
  entities: readonly ContentEntity[],
): ReadonlyMap<string, ContentEntity> {
  return contentEntitiesById(entities);
}

function entityFields(entity: ContentEntity | undefined): SheetValue[] {
  if (entity === undefined) return [];
  // An alchemical formula whose cost is "See below" (the created version's
  // market price, from the item's level table under it in the book) names
  // that price and lists the versions it creates, linked at pack build.
  const created = readFormulaItems(entity.specifics);
  const fields: SheetValue[] = entity.specifics.flatMap((field) => {
    if (field.value.length === 0 || !isUserFacingSpecific(field)) return [];
    const name = field.name.trim().toLocaleLowerCase();
    return [
      {
        label: field.name,
        value:
          name === "properties"
            ? weaponPropertyText(entity, field.value)
            : created !== undefined && name === "component cost"
              ? FORMULA_ITEM_PRICE
              : field.value,
      },
    ];
  });
  return created === undefined
    ? fields
    : [...fields, { label: "Creates", value: formulaCreatesText(created) }];
}

/** A formula's Component Cost when it is the created version's price. */
export const FORMULA_ITEM_PRICE = "Item's price";

/** "Acidic Fire — level 5 (50 gp), 10 (200 gp), 15 (1,000 gp)". */
export function formulaCreatesText(created: FormulaItems): string {
  const versions = created.items.map(
    ({ level, gold }) =>
      `${level} (${gold.toLocaleString("en-US", { maximumFractionDigits: 2 })} gp)`,
  );
  return `${created.name} — level ${versions.join(", ")}`;
}

function fieldFromOverlay(
  entity: ContentEntity,
  name: string,
  value: string,
  ordinal: number,
): SpecificField {
  const authored = entity.specifics.find(
    (specific) =>
      specific.name.trim().toLocaleLowerCase() ===
      name.trim().toLocaleLowerCase(),
  );
  return {
    name,
    value,
    extraAttributes: authored?.extraAttributes ?? [],
    ordinal: authored?.ordinal ?? entity.specifics.length + ordinal,
  };
}

const INTERNAL_POWER_FIELD_NAMES = new Set([
  "class",
  "class id",
  "associated feat",
  "associated feat id",
  "associated theme",
  "associated theme id",
]);

function isUserFacingPowerField(field: SpecificField): boolean {
  return (
    isUserFacingSpecific(field) &&
    !INTERNAL_POWER_FIELD_NAMES.has(field.name.trim().toLocaleLowerCase())
  );
}

/**
 * Field overlays are returned as a name/value record, so rebuild the minimum
 * SpecificField shape before applying the canonical public-field predicate.
 * Object insertion order retains the entity's authored order; newly introduced
 * overlay fields follow the authored fields.
 */
function evaluatedEntityFields(
  entity: ContentEntity,
  overlays: EvaluatedCharacter["overlays"],
): SheetValue[] {
  const applied = applyFieldOverlays(entity, overlays);
  const appliedByName = new Map(
    Object.entries(applied).map(([name, value]) => [
      name.trim().toLocaleLowerCase(),
      { name, value },
    ]),
  );
  // An augment version also takes its parent power's overlays (native
  // C_RulesElementField).
  const matchingOverlays = recordFieldOverlays(entity, overlays, (overlay) =>
    overlay.targetDefinitionIds.some(
      (id) => id.toLocaleLowerCase() === entity.id.toLocaleLowerCase(),
    ),
  );
  const overlaidNames = new Set(
    matchingOverlays.map((overlay) => overlay.field.trim().toLocaleLowerCase()),
  );
  const authored = [...entity.specifics].sort(
    (left, right) => left.ordinal - right.ordinal,
  );
  const lastAuthoredIndex = new Map<string, number>();
  authored.forEach((specific, index) =>
    lastAuthoredIndex.set(specific.name.trim().toLocaleLowerCase(), index),
  );
  const authoredFields = authored.flatMap((specific, index) => {
    const normalizedName = specific.name.trim().toLocaleLowerCase();
    const overlaid = appliedByName.get(normalizedName);
    const resolved =
      overlaidNames.has(normalizedName) &&
      lastAuthoredIndex.get(normalizedName) === index &&
      overlaid !== undefined
        ? { ...specific, name: overlaid.name, value: overlaid.value }
        : specific;
    return isUserFacingPowerField(resolved)
      ? [{ label: resolved.name, value: resolved.value }]
      : [];
  });
  const introducedFields = Object.entries(applied).flatMap(
    ([label, value], ordinal) => {
      if (lastAuthoredIndex.has(label.trim().toLocaleLowerCase())) return [];
      const specific = fieldFromOverlay(entity, label, value, ordinal);
      return isUserFacingPowerField(specific)
        ? [{ label: specific.name, value: specific.value }]
        : [];
    },
  );
  return [...authoredFields, ...introducedFields];
}

/** `renamedLines`: an evaluation's `prerequisiteLines` (D116 aliases). */
function entityPresentation(
  entity: ContentEntity | undefined,
  renamedLines?: Readonly<Record<string, string>>,
): Pick<SheetCard, "flavor" | "prerequisites" | "description" | "source"> {
  if (entity === undefined) return {};
  const prerequisites = displayPrerequisites(entity, renamedLines);
  return {
    ...(entity.flavor === undefined || entity.flavor.trim().length === 0
      ? {}
      : { flavor: entity.flavor }),
    ...(prerequisites === undefined || prerequisites.length === 0
      ? {}
      : { prerequisites }),
    // A mount whose description repeats its stat block (D110) leaves it to
    // the creature card.
    ...(entity.description.length === 0 || descriptionRepeatsStatBlock(entity)
      ? {}
      : { description: entity.description }),
    ...(entity.source.length === 0 ? {} : { source: entity.source }),
  };
}

/**
 * The parts of a power card its record decides beyond its own fields: the
 * class block and a full discipline's movement technique.
 */
function powerRecordParts(
  entity: ContentEntity | undefined,
  lookup: ((id: string) => ContentEntity | undefined) | undefined,
  overlays: EvaluatedCharacter["overlays"],
  personalize: (text: string) => string,
): Pick<SheetCard, "classBlock" | "movementTechnique"> {
  if (entity === undefined || lookup === undefined) return {};
  const classBlock = powerClassBlock(entity, lookup);
  const technique = movementTechniqueOf(entity, lookup);
  const techniqueFields =
    technique === undefined ? [] : evaluatedEntityFields(technique, overlays);
  const techniqueField = (name: string) =>
    techniqueFields
      .find(({ label }) => label.trim().toLocaleLowerCase() === name)
      ?.value.trim() || undefined;
  const actionType = techniqueField("action type");
  const attackType = techniqueField("attack type");
  return {
    ...(classBlock === undefined ? {} : { classBlock }),
    ...(technique === undefined
      ? {}
      : {
          movementTechnique: {
            id: technique.id,
            name: technique.name,
            ...(actionType === undefined ? {} : { actionType }),
            ...(attackType === undefined ? {} : { attackType }),
            fields: techniqueFields
              .filter(({ label }) => !isPowerCardRuleExcluded(label))
              .map(({ label, value }) => ({
                label,
                value: personalize(value),
              })),
          },
        }),
  };
}

function learnedReferenceKind(
  entity: ContentEntity | undefined,
  elementTypes: readonly string[],
): SheetLearnedReferenceKind | undefined {
  const type = entity?.type.trim().toLocaleLowerCase();
  if (type === "ritual scroll") return undefined;
  if (
    type !== "ritual" &&
    !elementTypes.some(
      (candidate) => candidate.trim().toLocaleLowerCase() === "ritual",
    )
  )
    return undefined;
  return learnedReferenceKindOf(field(entity, "Type"));
}

/** A Ritual record's kind from its subtype field (a lowercase "type":
 *  "Alchemical Formula", "Martial Practice"; anything else is a ritual). */
export function learnedReferenceKindOf(
  subtype: string | undefined,
): SheetLearnedReferenceKind {
  const value = subtype?.trim().toLocaleLowerCase();
  if (value === "alchemical formula") return "alchemical-formula";
  if (value === "martial practice") return "martial-practice";
  return "ritual";
}

/** A known record's sheet entry: its card and printed reference fields. */
export function learnedReference(
  kind: SheetLearnedReferenceKind,
  name: string,
  entity: ContentEntity | undefined,
  prerequisiteLines?: Readonly<Record<string, string>>,
): SheetLearnedReference {
  return {
    ...(entity === undefined ? {} : { id: entity.id }),
    kind,
    name,
    card: sheetItemCard({
      name,
      entities: entity === undefined ? [] : [entity],
      itemType: entity?.type ?? "Ritual",
      prerequisiteLines,
    }),
    // The printed reference entry: the card's one-word labels.
    fields: entityFields(entity).map((field) => ({
      ...field,
      label: learnedRecordFieldLabel(field.label),
    })),
    ...entityPresentation(entity, prerequisiteLines),
  };
}

function legacyLootEntity(
  loot: LegacyLootSnapshot,
  entities: ReadonlyMap<string, ContentEntity>,
): ContentEntity | undefined {
  return [...loot.elements]
    .reverse()
    .flatMap((element) =>
      element.id === undefined
        ? []
        : [entities.get(element.id.toLocaleLowerCase())],
    )
    .find((entity) => entity !== undefined);
}

function field(entity: ContentEntity | undefined, name: string): string {
  return (
    entity?.specifics.find(
      (specific) =>
        specific.name.trim().toLocaleLowerCase() ===
        name.trim().toLocaleLowerCase(),
    )?.value ?? ""
  );
}

function classKeyAbilities(
  entity: ContentEntity | undefined,
): readonly string[] {
  const authored = field(entity, "Key Abilities");
  if (authored.length === 0) return [];
  const aliases = new Map<string, string>([
    ...ABILITIES.map(
      (ability) => [ability.toLocaleLowerCase(), ability] as const,
    ),
    ["str", "Strength"],
    ["con", "Constitution"],
    ["dex", "Dexterity"],
    ["int", "Intelligence"],
    ["wis", "Wisdom"],
    ["cha", "Charisma"],
  ]);
  const seen = new Set<string>();
  return [
    ...authored.matchAll(
      /\b(?:strength|str|constitution|con|dexterity|dex|intelligence|int|wisdom|wis|charisma|cha)\b/giu,
    ),
  ].flatMap(([value]) => {
    const ability = aliases.get(value.toLocaleLowerCase());
    if (ability === undefined || seen.has(ability)) return [];
    seen.add(ability);
    return [ability];
  });
}

function preferredClassEntity(
  entities: readonly ContentEntity[],
): ContentEntity | undefined {
  return (
    entities.find((entity) => entity.type.toLocaleLowerCase() === "class") ??
    entities.find(
      (entity) => entity.type.toLocaleLowerCase() === "hybrid class",
    )
  );
}

function evaluatedStat(
  evaluation: EvaluatedCharacter,
  name: string,
): string | undefined {
  const exact = evaluation.stats[name];
  const found =
    exact ??
    Object.entries(evaluation.stats).find(
      ([candidate]) =>
        candidate.trim().toLocaleLowerCase() ===
        name.trim().toLocaleLowerCase(),
    )?.[1];
  return found === undefined ? undefined : String(found.value);
}

function signed(value: number): string {
  return value >= 0 ? `+${value}` : String(value);
}

type NumericStat = (name: string) => number | undefined;

interface AbilityPresentationContext {
  readonly modifier: NumericStat;
  readonly score: NumericStat;
  readonly keyAbilities: readonly string[];
}

const ABILITY_PATTERN = ABILITIES.join("|");
const ABILITY_CHOICE_LIST_PATTERN = `(?:your\\s+)?(?:${ABILITY_PATTERN})(?:(?:\\s*,\\s*(?:(?:or|and)\\s+)?|\\s+(?:or|and)\\s+|\\s*\\/\\s*)(?:your\\s+)?(?:${ABILITY_PATTERN}))+`;
const ABILITY_CHOICE_MODIFIER_PATTERN = new RegExp(
  `\\b(${ABILITY_CHOICE_LIST_PATTERN})\\s+modifier\\b`,
  "gi",
);
// "X modifier or Y modifier" is a choice; "X modifier and Y modifier" sums both.
const ABILITY_MODIFIER_OPTION = `(?:your\\s+)?(?:${ABILITY_PATTERN})\\s+modifier`;
const ABILITY_MODIFIER_OPTIONS_PATTERN = new RegExp(
  `\\b(${ABILITY_MODIFIER_OPTION}(?:\\s*,\\s*${ABILITY_MODIFIER_OPTION})*\\s*,?\\s+or\\s+${ABILITY_MODIFIER_OPTION})\\b(?!\\s*\\([+-]?\\d+\\))`,
  "gi",
);
const ABILITY_CHOICE_ATTACK_PATTERN = new RegExp(
  `\\b(${ABILITY_CHOICE_LIST_PATTERN})(?=\\s+vs\\.?\\s)`,
  "gi",
);
const ABILITY_ATTACK_OPTION_PATTERN = `(?:${ABILITY_PATTERN})(?:\\s*[+-]\\s*\\d+)?\\s+vs\\.?\\s+[A-Za-z]+`;
const ABILITY_ATTACK_OPTION_LIST_PATTERN = new RegExp(
  `\\b(${ABILITY_ATTACK_OPTION_PATTERN}(?:(?:\\s*,\\s*(?:(?:or|and)\\s+)?|\\s+(?:or|and)\\s+)${ABILITY_ATTACK_OPTION_PATTERN})+)`,
  "gi",
);
const ABILITY_MODIFIER_PATTERN = new RegExp(
  `\\b(${ABILITY_PATTERN})\\s+modifier\\b(?!\\s*\\([+-]?\\d+\\))`,
  "gi",
);
const HALF_LEVEL_PATTERN =
  /\b(?:one[- ]half|half)(?:\s+your)?\s+level\b(?!\s*\([+-]?\d+\))|\b1\/2(?:\s+your)?\s+level\b(?!\s*\([+-]?\d+\))/gi;

function isAbilityChoice(text: string, start: number, length: number): boolean {
  const neighboringAbility = new RegExp(
    `(?:${ABILITY_PATTERN})(?:\\s+modifier)?(?:\\s*[,/]\\s*(?:(?:or|and)\\s*)?|\\s+(?:or|and)\\s+)$`,
    "i",
  );
  const followingAbility = new RegExp(
    `^\\s*(?:[,/]\\s*(?:(?:or|and)\\s*)?|(?:or|and)\\s+)(?:your\\s+)?(?:${ABILITY_PATTERN})\\b`,
    "i",
  );
  return (
    neighboringAbility.test(text.slice(0, start)) ||
    followingAbility.test(text.slice(start + length))
  );
}

/** How the personalizer shows the ability modifiers and half levels it
 *  annotates. */
interface PowerTextPresentation {
  readonly resolveAbilityChoices: boolean;
  /**
   * The compact form: "your Charisma modifier" reads "CHA (4)", after the
   * authored operator ("2d6 + CHA (-1)"); only a negative value shows a
   * sign. Off, the legacy builder's annotation: "your Charisma modifier
   * (+4)".
   */
  readonly compactAbilityValues: boolean;
}

/** Whether the compact form also shows a half level as "½ level (5)"
 *  (otherwise it keeps the legacy "one-half your level (+5)"). */
const COMPACT_HALF_LEVEL = true;

const ABILITY_ABBREVIATIONS: Readonly<Record<string, string>> = {
  strength: "STR",
  constitution: "CON",
  dexterity: "DEX",
  intelligence: "INT",
  wisdom: "WIS",
  charisma: "CHA",
};

/** The compact token for an ability's modifier: "CHA (4)", "STR (-1)". */
function compactAbilityValue(ability: string, value: number): string {
  return `${ABILITY_ABBREVIATIONS[ability.toLocaleLowerCase()] ?? ability} (${value})`;
}

const COMPACT_ABILITY_MODIFIER_PATTERN = new RegExp(
  `\\b(?:your\\s+)?(${ABILITY_PATTERN})\\s+modifier\\b(?!\\s*\\([+-]?\\d+\\))`,
  "gi",
);
const COMPACT_ABILITY_OPTION_PATTERN = new RegExp(
  `\\b(?:your\\s+)?(${ABILITY_PATTERN})(?:\\s+modifier\\b)?`,
  "gi",
);

function personalizePowerText(
  text: string,
  level: number,
  abilities: AbilityPresentationContext,
  { resolveAbilityChoices, compactAbilityValues }: PowerTextPresentation,
): string {
  const chooseAbility = (
    list: string,
  ): { name: string; value: number } | undefined => {
    const mentions = [
      ...list.matchAll(new RegExp(`\\b(${ABILITY_PATTERN})\\b`, "gi")),
    ].map((match) =>
      ABILITIES.find(
        (ability) =>
          ability.toLocaleLowerCase() === match[1]?.toLocaleLowerCase(),
      ),
    );
    if (mentions.some((ability) => ability === undefined)) return undefined;
    const choices = mentions.map((name, authoredIndex) => ({
      name: name ?? "",
      value: abilities.modifier(`${name} modifier`),
      score: abilities.score(name ?? ""),
      keyIndex: abilities.keyAbilities.findIndex(
        (ability) => ability.toLocaleLowerCase() === name?.toLocaleLowerCase(),
      ),
      authoredIndex,
    }));
    if (choices.some(({ value }) => value === undefined)) return undefined;
    const best = choices.reduce<(typeof choices)[number] | undefined>(
      (best, choice) => {
        if (best === undefined) return choice;
        if (choice.value !== best.value)
          return (choice.value ?? 0) > (best.value ?? 0) ? choice : best;
        if (
          best.score !== undefined &&
          choice.score !== undefined &&
          choice.score !== best.score
        )
          return choice.score > best.score ? choice : best;
        const currentKeyIndex =
          best.keyIndex < 0 ? Number.POSITIVE_INFINITY : best.keyIndex;
        const choiceKeyIndex =
          choice.keyIndex < 0 ? Number.POSITIVE_INFINITY : choice.keyIndex;
        if (choiceKeyIndex !== currentKeyIndex)
          return choiceKeyIndex < currentKeyIndex ? choice : best;
        return choice.authoredIndex < best.authoredIndex ? choice : best;
      },
      undefined,
    );
    return best === undefined
      ? undefined
      : { name: best.name, value: best.value ?? 0 };
  };
  const chosenModifier = (chosen: { name: string; value: number }) =>
    compactAbilityValues
      ? compactAbilityValue(chosen.name, chosen.value)
      : `${chosen.name} modifier (${signed(chosen.value)})`;
  // Compact, an unresolved choice shows each option's value ("your
  // Strength or Dexterity modifier": "STR (3) or DEX (4)"), naming no pick.
  const eachModifier = (match: string) =>
    match.replace(
      COMPACT_ABILITY_OPTION_PATTERN,
      (option: string, ability: string) => {
        const value = abilities.modifier(`${ability} modifier`);
        return value === undefined
          ? option
          : compactAbilityValue(ability, value);
      },
    );
  const resolvedChoices = resolveAbilityChoices
    ? text
        .replace(ABILITY_ATTACK_OPTION_LIST_PATTERN, (match) => {
          const chosen = chooseAbility(match);
          if (chosen === undefined) return match;
          const options = [
            ...match.matchAll(new RegExp(ABILITY_ATTACK_OPTION_PATTERN, "gi")),
          ];
          return (
            options.find(([option]) =>
              new RegExp(`^${chosen.name}\\b`, "i").test(option),
            )?.[0] ?? match
          );
        })
        .replace(ABILITY_MODIFIER_OPTIONS_PATTERN, (match, list: string) => {
          const chosen = chooseAbility(list);
          return chosen === undefined ? match : chosenModifier(chosen);
        })
        .replace(ABILITY_CHOICE_MODIFIER_PATTERN, (match, list: string) => {
          const chosen = chooseAbility(list);
          return chosen === undefined ? match : chosenModifier(chosen);
        })
        .replace(ABILITY_CHOICE_ATTACK_PATTERN, (match, list: string) => {
          const chosen = chooseAbility(list);
          return chosen === undefined
            ? match
            : compactAbilityValues
              ? compactAbilityValue(chosen.name, chosen.value)
              : `${chosen.name} (${signed(chosen.value)})`;
        })
    : compactAbilityValues
      ? text
          .replace(ABILITY_MODIFIER_OPTIONS_PATTERN, eachModifier)
          .replace(ABILITY_CHOICE_MODIFIER_PATTERN, eachModifier)
      : text;
  const withAbilities = compactAbilityValues
    ? resolvedChoices.replace(
        COMPACT_ABILITY_MODIFIER_PATTERN,
        (match: string, ability: string) => {
          const value = abilities.modifier(`${ability} modifier`);
          return value === undefined
            ? match
            : compactAbilityValue(ability, value);
        },
      )
    : resolvedChoices.replace(
        ABILITY_MODIFIER_PATTERN,
        (match: string, ability: string, offset: number) => {
          if (isAbilityChoice(resolvedChoices, offset, match.length))
            return match;
          const value = abilities.modifier(`${ability} modifier`);
          return value === undefined ? match : `${match} (${signed(value)})`;
        },
      );
  return withAbilities.replace(HALF_LEVEL_PATTERN, (match) =>
    compactAbilityValues && COMPACT_HALF_LEVEL
      ? `½ level (${halfLevel(level)})`
      : `${match} (${signed(halfLevel(level))})`,
  );
}

/**
 * Creates the character-aware power-text formatter shared by the browser
 * detail cards and the printable character sheet.
 */
export function createEvaluatedPowerTextPersonalizer(
  evaluation: EvaluatedCharacter,
  content: readonly ContentEntity[],
  resolveAbilityChoices: boolean,
  compactAbilityValues = false,
): (text: string) => string {
  const entities = entityMap(content);
  const activeEntities = evaluation.occurrences.flatMap((occurrence) => {
    const entity = entities.get(occurrence.definitionId.toLocaleLowerCase());
    return entity === undefined ? [] : [entity];
  });
  const numericStat = (name: string): number | undefined => {
    const raw = evaluatedStat(evaluation, name);
    if (raw === undefined) return undefined;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
  };
  const abilities: AbilityPresentationContext = {
    modifier: numericStat,
    score: numericStat,
    keyAbilities: classKeyAbilities(preferredClassEntity(activeEntities)),
  };
  return (text) =>
    personalizePowerText(text, evaluation.level, abilities, {
      resolveAbilityChoices,
      compactAbilityValues,
    });
}

/** A power card's label for one of its rows: the holding's name (an
 *  implement power's Unarmed row reads "No implement",
 *  {@link powerVariantLabel}). */
function powerVariantName(
  power: EvaluatedPower,
  inventoryNames: ReadonlyMap<string, string>,
): (variant: PowerVariant) => string {
  // Older in-memory evaluations lack equipmentId but retain the exact native
  // power:inventory variant identity. Never join equipment by its display name.
  const legacyVariantNames = new Map(
    [...inventoryNames].map(([id, name]) => [
      `${power.definitionId}:${id}`,
      name,
    ]),
  );
  return (variant) =>
    powerVariantLabel(
      power,
      variant,
      (variant.equipmentId === undefined
        ? undefined
        : inventoryNames.get(variant.equipmentId)) ??
        legacyVariantNames.get(variant.id) ??
        variant.equipmentName,
    );
}

/** The holdings whose equipped items' lines go on the powers they name. */
export function mentionHoldings(
  inventory: readonly CharacterInventoryEntry[],
  names: ReadonlyMap<string, string> = new Map(),
): PowerMentionHolding[] {
  return inventory.map((entry) => ({
    id: entry.id,
    name: names.get(entry.id) ?? entry.name,
    equipped: entry.equippedQuantity > 0 || entry.wornSymbol === true,
  }));
}

function evaluatedPowerCards(
  power: EvaluatedPower,
  entity: ContentEntity | undefined,
  evaluation: EvaluatedCharacter,
  personalize: (text: string) => string,
  inactiveClauses: InactiveFeatureClauses,
  inventoryNames: ReadonlyMap<string, string>,
  proficientEquipmentOnly: boolean,
  records: {
    readonly lookup: (id: string) => ContentEntity | undefined;
    readonly spellbookPowerIds: ReadonlySet<string>;
    /** Feats' and items' lines for the powers they name (D126). */
    readonly mentions: ReadonlyMap<string, readonly PowerMentionEffect[]>;
  },
): SheetCard[] {
  const variantName = powerVariantName(power, inventoryNames);
  // A summon's creature is its own card (D111).
  const creatureFields = summonCreatureFieldNames(entity);
  const commonFields: SheetValue[] = markInactiveFeatureClauses(
    (entity === undefined
      ? []
      : evaluatedEntityFields(entity, evaluation.overlays)
    )
      .filter(
        ({ label }) =>
          !creatureFields.has(label) &&
          !["power usage", "action type", "keywords"].includes(
            label.toLocaleLowerCase(),
          ),
      )
      .map(({ label, value }) => ({
        label,
        value: personalize(value),
      })),
    inactiveClauses,
  );
  const variants: readonly SheetPowerVariant[] = power.variants
    .filter((variant) => !proficientEquipmentOnly || variant.proficient)
    .map((variant) => ({
      id: variant.id,
      equipmentName: variantName(variant),
      ...(variant.basicAttackTypes === undefined
        ? {}
        : { basicAttackTypes: variant.basicAttackTypes }),
      equipped: variant.equipped === true,
      ...(variant.weaponDamage === undefined
        ? {}
        : { weaponDamage: variant.weaponDamage }),
      ...(variant.hand === undefined ? {} : { hand: variant.hand }),
      ...(variant.pairedEquipmentName === undefined
        ? {}
        : { pairedEquipmentName: variant.pairedEquipmentName }),
      ...(variant.attackBonus === undefined
        ? {}
        : {
            attack: `${signed(variant.attackBonus)} vs ${variant.defense ?? "defense"}`,
          }),
      ...(variant.attackStat === undefined
        ? {}
        : { ability: variant.attackStat }),
      powerBonus: variant.attacks?.[0]?.powerBonus ?? 0,
      ...((variant.attacks ?? []).length === 0
        ? {}
        : {
            attacks: (variant.attacks ?? []).map((attack) => ({
              id: attack.id,
              ordinal: attack.ordinal,
              ability: attack.attackStat,
              powerBonus: attack.powerBonus,
              attack: `${signed(attack.attackBonus)} vs ${attack.defense}`,
              ...(attack.target === undefined ? {} : { target: attack.target }),
              ...(attack.damage === undefined ? {} : { damage: attack.damage }),
              ...(attack.damageType === undefined
                ? {}
                : { damageType: attack.damageType }),
              ...(attack.weaponRole === undefined
                ? {}
                : { weaponRole: attack.weaponRole }),
              ...(attack.eligible === undefined
                ? {}
                : { eligible: attack.eligible }),
              ...(attack.attacker === undefined
                ? {}
                : { attacker: attack.attacker }),
            })),
          }),
      ...(variant.attacker === undefined ? {} : { attacker: variant.attacker }),
      ...(variant.damage === undefined ? {} : { damage: variant.damage }),
      ...(variant.damageType === undefined
        ? {}
        : { damageType: variant.damageType }),
      ...(variant.critical === undefined ? {} : { critical: variant.critical }),
      ...(variant.brutal === undefined ? {} : { brutal: variant.brutal }),
      // A source's paired attack and damage bonus reads as one line.
      additionalEffects: mergeAdditionalEffects([
        ...(variant.additionalEffects ?? []).map((effect) => ({
          text: effect.text,
          source: "authoritative-evaluation" as const,
          provider: effect.source,
          ...(effect.provenanceId === undefined
            ? {}
            : { provenanceId: effect.provenanceId }),
        })),
        ...variant.conditionalDamage.map((effect) => ({
          text: `${effect.expression.startsWith("-") || effect.expression.startsWith("+") ? "" : "+"}${effect.expression} to damage ${effect.condition} (${effect.source}).`,
          source: "authoritative-evaluation" as const,
          provider: effect.source,
        })),
      ]),
    }));
  const defaultVariant = defaultPowerVariant(variants);
  // A summon whose creature card shows its commands' rows (D111) leaves
  // the numbers to it: the power card prints no attack band or weapon
  // table (the engine keeps the rows, which legacy also computes).
  const rowsOnCreature = summonRowsOnCreature(entity);
  // Healing bonuses other features grant this power (Healer's Lore), like
  // legacy's "regain an additional N hit points", plus the situational ones
  // ("while you are bloodied") as reminders.
  const healingEffects: SheetAdditionalEffect[] = [
    ...(power.healing?.components ?? []).map((component) => ({
      text: `Regain an additional ${component.value} hit points.`,
      source: "authoritative-evaluation" as const,
      provider: component.source ?? component.label,
      ...(component.provenanceId === undefined
        ? {}
        : { provenanceId: component.provenanceId }),
    })),
    ...(power.healing?.conditional ?? []).map((bonus) => ({
      text: `Regain an additional ${bonus.amount} hit points ${bonus.condition}.`,
      source: "authoritative-evaluation" as const,
      provider: bonus.source,
      provenanceId: bonus.provenanceId,
    })),
  ];
  // Extra damage dice other features add (Assassin's Strike upgrades), summed
  // into one line on the card; the evaluated power keeps each source, and the
  // features themselves have their own page-1 rows.
  const extraDamageEffects: SheetAdditionalEffect[] =
    power.extraDamage === undefined
      ? []
      : [
          {
            text: `+${power.extraDamage.dice} extra damage.`,
            source: "authoritative-evaluation" as const,
            cardOnly: true,
          },
        ];
  const ownEffects = [
    ...(defaultVariant?.additionalEffects ?? []),
    ...healingEffects,
    ...extraDamageEffects,
  ];
  // A feat or item whose text names this power (Wrenching Abjuration's
  // abjure undead) prints its note here, unless a rider of its already does.
  const additionalEffects = [
    ...ownEffects,
    ...powerCardMentionEffects(
      records.mentions,
      entity ?? { name: power.name },
      ownEffects.map((effect) => effect.provider),
    ),
  ];
  return [
    {
      id: power.definitionId,
      kind: "power",
      name: power.name,
      ...(power.basicAttackKind === undefined
        ? {}
        : { basicAttackKind: power.basicAttackKind }),
      ...(power.usage === undefined ? {} : { usage: power.usage }),
      ...(power.encounterUses === undefined
        ? {}
        : { encounterUses: power.encounterUses }),
      ...(power.actionType === undefined
        ? {}
        : { actionType: power.actionType }),
      ...(power.keywords.length === 0
        ? {}
        : { keywords: power.keywords.join(", ") }),
      ...(defaultVariant?.attack === undefined || rowsOnCreature
        ? {}
        : { attack: defaultVariant.attack }),
      ...(defaultVariant?.damage === undefined || rowsOnCreature
        ? {}
        : { damage: defaultVariant.damage }),
      ...(variants.length === 0 || rowsOnCreature ? {} : { variants }),
      ...(additionalEffects.length > 0 ? { additionalEffects } : {}),
      fields: commonFields,
      ...(foldsIntoCreature(
        entity,
        commonFields.filter((field) => field.inactiveFeature === undefined),
        additionalEffects,
      )
        ? { foldedIntoCreature: true }
        : {}),
      ...(power.unsupported.length === 0
        ? {}
        : { calculationWarnings: power.unsupported }),
      ...entityPresentation(entity, evaluation.prerequisiteLines),
      ...powerRecordParts(
        entity,
        records.lookup,
        evaluation.overlays,
        personalize,
      ),
      ...(records.spellbookPowerIds.has(power.definitionId.toLocaleLowerCase())
        ? { spellbook: true }
        : {}),
    },
  ];
}

/** `{ commands }` when there are any (exactOptionalPropertyTypes). */
function optionalCommands(commands: ReturnType<typeof summonCommandRows>): {
  commands?: NonNullable<ReturnType<typeof summonCommandRows>>;
} {
  return commands === undefined ? {} : { commands };
}

/**
 * Whether a summon power's card is empty once its creature card (D111)
 * takes the creature's fields: no body field, no attack rows and no
 * riders. Its flavor prints with neither card.
 */
function foldsIntoCreature(
  entity: ContentEntity | undefined,
  fields: readonly SheetValue[],
  additionalEffects: readonly SheetAdditionalEffect[],
): boolean {
  if (entity === undefined) return false;
  const block = readCreatureStatBlock(entity.specifics);
  if (block?.kind !== "master" || additionalEffects.length > 0) return false;
  const attackRows = powerAttackSlots(entity.specifics).some(
    ([ordinal, role]) =>
      role === "attack" &&
      !(block.powerFields ?? []).includes(
        entity.specifics.find((field) => field.ordinal === ordinal)?.name ?? "",
      ),
  );
  return (
    !attackRows &&
    fields.every(
      ({ label, value }) =>
        POWER_CARD_BODY_EXCLUDES.has(label.trim().toLocaleLowerCase()) ||
        value.trim() === "",
    )
  );
}

const CARD_HEADER_POWER_FIELDS = new Set([
  "power usage",
  "action type",
  "keywords",
]);

/**
 * The printed card for a power the character is only considering (a build
 * choice): authored formulas, no equipment calculations. The same card shape
 * and field selection as an evaluated power card, so builder and sheet render
 * one format.
 */
export function authoredSheetPowerCard(
  entity: ContentEntity,
  personalize: (text: string) => string = (text) => text,
  lookup?: (id: string) => ContentEntity | undefined,
  prerequisiteLines?: Readonly<Record<string, string>>,
  /** The lines keyed to features the character lacks, marked
   *  inactive (`markInactiveFeatureClauses`). */
  inactiveClauses: InactiveFeatureClauses = new Map(),
): SheetCard {
  const field = (name: string) =>
    entity.specifics
      .find(
        (specific) =>
          specific.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase(),
      )
      ?.value.trim() || undefined;
  const usage = field("Power Usage");
  const actionType = field("Action Type");
  const keywords = field("Keywords");
  return {
    id: entity.id,
    kind: "power",
    name: entity.name,
    ...(usage === undefined ? {} : { usage }),
    ...(actionType === undefined ? {} : { actionType }),
    ...(keywords === undefined ? {} : { keywords }),
    fields: markInactiveFeatureClauses(
      evaluatedEntityFields(entity, [])
        .filter(
          ({ label }) =>
            !CARD_HEADER_POWER_FIELDS.has(label.toLocaleLowerCase()),
        )
        .map(({ label, value }) => ({ label, value: personalize(value) })),
      inactiveClauses,
    ),
    ...entityPresentation(entity, prerequisiteLines),
    ...powerRecordParts(entity, lookup, [], personalize),
  };
}

/**
 * A summon power's card without the fields its creature card shows (D111),
 * where the creature card can be built (an evaluated character).
 */
function withoutSummonCreatureFields(
  card: SheetCard,
  entity: ContentEntity,
): SheetCard {
  const creatureFields = summonCreatureFieldNames(entity);
  return creatureFields.size === 0
    ? card
    : {
        ...card,
        fields: card.fields.filter(({ label }) => !creatureFields.has(label)),
      };
}

/**
 * Builds printed power cards from a builder evaluation, including powers the
 * character does not own yet when the caller supplies a hypothetical
 * evaluation of that power. Owned powers produce exactly the sheet's card.
 *
 * An augmentable power, asked for by its own record or any augment
 * version's, is its one combined card (D118): from the evaluation's owned
 * versions, else the hypothetical versions supplied, else every version's
 * authored card.
 */
export function createSheetPowerCardFinder(
  evaluation: EvaluatedCharacter,
  content: readonly ContentEntity[],
  options: Pick<
    SheetModelOptions,
    "resolveAbilityChoices" | "compactAbilityValues" | "proficientEquipmentOnly"
  > & {
    /** The character's holdings, for its equipped items' lines on the
     *  powers they name (D126). */
    readonly holdings?: readonly PowerMentionHolding[];
  } = {},
): (
  entity: ContentEntity,
  power: EvaluatedPower | readonly EvaluatedPower[] | undefined,
) => SheetCard {
  const personalize = createEvaluatedPowerTextPersonalizer(
    evaluation,
    content,
    options.resolveAbilityChoices === true,
    options.compactAbilityValues === true,
  );
  const inactiveClauses = inactiveFeatureClauses(evaluation, content);
  const contentById = entityMap(content);
  const lookup = (id: string) => contentById.get(id.trim().toLocaleLowerCase());
  const records = {
    lookup,
    spellbookPowerIds: spellbookPowerIds(evaluation),
    mentions: powerMentionEffects(evaluation, lookup, options.holdings),
  };
  const ownedById = new Map(
    evaluation.powers.map((power) => [
      power.definitionId.toLocaleLowerCase(),
      power,
    ]),
  );
  const augmentParts = augmentCardParts(
    records.lookup,
    personalize,
    inactiveClauses,
    evaluation.prerequisiteLines,
  );
  const singleCard = (
    entity: ContentEntity,
    power: EvaluatedPower | undefined,
  ): SheetCard =>
    power === undefined
      ? withoutSummonCreatureFields(
          authoredSheetPowerCard(
            entity,
            personalize,
            records.lookup,
            evaluation.prerequisiteLines,
            inactiveClauses,
          ),
          entity,
        )
      : evaluatedPowerCards(
          power,
          entity,
          evaluation,
          personalize,
          inactiveClauses,
          new Map(),
          options.proficientEquipmentOnly !== false,
          records,
        )[0]!;
  const cache = new Map<string, SheetCard>();
  return (entity, given) => {
    const powers: readonly EvaluatedPower[] =
      given === undefined ? [] : "definitionId" in given ? [given] : given;
    const parent = augmentParentOf(entity, records.lookup);
    const versionIds = parent === undefined ? [] : augmentVersionIdsOf(parent);
    const owned = versionIds.flatMap((id) => {
      const power = ownedById.get(id.toLocaleLowerCase());
      return power === undefined ? [] : [power];
    });
    const versions =
      owned.length > 0
        ? owned
        : powers.filter((power) =>
            versionIds.some(
              (id) =>
                id.toLocaleLowerCase() ===
                power.definitionId.toLocaleLowerCase(),
            ),
          );
    const key =
      parent === undefined
        ? `${entity.id}\u0000${powers[0]?.definitionId ?? ""}`
        : `${parent.id}\u0000${versions.map((power) => power.definitionId).join(",")}`;
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    const combined =
      parent === undefined
        ? undefined
        : combinedAugmentCard(
            parent,
            versions.length > 0
              ? versions.flatMap((power) => {
                  const version = records.lookup(power.definitionId);
                  return version === undefined
                    ? []
                    : [singleCard(version, power)];
                })
              : versionIds.flatMap((id) => {
                  const version = records.lookup(id);
                  return version === undefined
                    ? []
                    : [singleCard(version, undefined)];
                }),
            augmentParts,
          );
    const card =
      combined === undefined
        ? withChannelDivinityUsage(singleCard(entity, powers[0]), entity)
        : withChannelDivinityUsage(combined, parent);
    cache.set(key, card);
    return card;
  };
}

/**
 * The printed card for an item composed of its content entities (a base item
 * and its enchantment, the last one naming it). Shared by the sheet and the
 * builder's equipment and shop details. With the evaluation's `overlays`,
 * each record's fields are the character's (a Reaper's Blade scythe is High
 * Crit, a Heartwood Spear's spear is heavy thrown with a range).
 */
export function sheetItemCard(input: {
  /** The inventory holding the card shows, its stable sheet key (D099). */
  readonly holdingId?: string | undefined;
  readonly hiddenByDefault?: boolean | undefined;
  readonly name: string;
  readonly entities: readonly ContentEntity[];
  readonly itemType?: string | undefined;
  readonly baseItemType?: string | undefined;
  readonly quantity?: number | undefined;
  readonly equippedQuantity?: number | undefined;
  readonly overlays?: readonly FieldOverlay[] | undefined;
  /** An evaluation's `prerequisiteLines` (D116 aliases). */
  readonly prerequisiteLines?: Readonly<Record<string, string>> | undefined;
  /** Resources the character lacks: their Property sentences are left
   *  out (`hideInapplicableItemProperties`). */
  readonly missingResources?: ReadonlySet<ClauseResource> | undefined;
}): SheetCard {
  const overlays = input.overlays ?? [];
  const missing = input.missingResources;
  const entities = input.entities.map((candidate) => {
    const overlaid = overlaidEntity(candidate, overlays);
    return missing === undefined
      ? overlaid
      : withoutInapplicableClauses(overlaid, missing);
  });
  const entity = entities.at(-1);
  const rulesText =
    entity === undefined ? undefined : readItemRulesText(entity.specifics);
  return {
    ...(entity === undefined ? {} : { id: entity.id }),
    ...(input.holdingId === undefined ? {} : { holdingId: input.holdingId }),
    ...(input.hiddenByDefault === true ? { hiddenByDefault: true } : {}),
    kind: "item",
    name: input.name,
    itemType: input.itemType ?? entity?.type ?? "Item",
    baseItemType: input.baseItemType ?? entities[0]?.type ?? "Item",
    fields: [
      ...(input.quantity === undefined
        ? []
        : [{ label: "Quantity", value: String(input.quantity) }]),
      ...(input.equippedQuantity === undefined || input.equippedQuantity === 0
        ? []
        : [{ label: "Equipped", value: String(input.equippedQuantity) }]),
      ...entities.flatMap((candidate) => entityFields(candidate)),
    ],
    ...(rulesText === undefined
      ? {}
      : { rulesText: rulesText.text, rulesTextKind: rulesText.kind }),
    ...entityPresentation(entity, input.prerequisiteLines),
  };
}

/** A legacy cache sheet's power text personalizer, from its cached
 *  stats and ability scores. */
function legacyPowerTextPersonalizer(
  snapshot: LegacyCharacterSnapshot,
  keyAbilities: readonly string[],
  options: SheetModelOptions,
): (value: string) => string {
  return (value) =>
    personalizePowerText(
      value,
      snapshot.levelCount,
      {
        modifier: (name) => {
          const found = Object.entries(snapshot.stats).find(
            ([candidate]) =>
              candidate.trim().toLocaleLowerCase() ===
              name.trim().toLocaleLowerCase(),
          )?.[1];
          if (found !== undefined) {
            const parsed = Number(found);
            if (Number.isFinite(parsed)) return parsed;
          }
          const ability = ABILITIES.find(
            (candidate) =>
              `${candidate} modifier`.toLocaleLowerCase() ===
              name.toLocaleLowerCase(),
          );
          const score =
            ability === undefined ? undefined : snapshot.abilities[ability];
          return score === undefined ? undefined : abilityModifier(score);
        },
        score: (name) => {
          const found = Object.entries(snapshot.stats).find(
            ([candidate]) =>
              candidate.trim().toLocaleLowerCase() ===
              name.trim().toLocaleLowerCase(),
          )?.[1];
          const ability = ABILITIES.find(
            (candidate) =>
              candidate.toLocaleLowerCase() === name.toLocaleLowerCase(),
          );
          const raw =
            found ??
            (ability === undefined ? undefined : snapshot.abilities[ability]);
          const parsed = Number(raw);
          return Number.isFinite(parsed) ? parsed : undefined;
        },
        keyAbilities,
      },
      {
        resolveAbilityChoices: options.resolveAbilityChoices === true,
        compactAbilityValues: options.compactAbilityValues === true,
      },
    );
}

function powerCard(
  power: LegacyPowerSnapshot,
  entities: ReadonlyMap<string, ContentEntity>,
  snapshot: LegacyCharacterSnapshot,
  keyAbilities: readonly string[],
  options: SheetModelOptions,
): SheetCard {
  const entity =
    power.id === undefined
      ? undefined
      : entities.get(power.id.toLocaleLowerCase());
  const personalize = legacyPowerTextPersonalizer(
    snapshot,
    keyAbilities,
    options,
  );
  const normalize = (value: string) => value.trim().toLocaleLowerCase();
  const mainHandName = Object.entries(snapshot.textStrings).find(
    ([name]) => normalize(name) === "_internal_mainhandweapon",
  )?.[1];
  const equippedWeapon = (candidate: LegacyPowerSnapshot["weapons"][number]) =>
    snapshot.loot.some(
      (item) =>
        item.equippedCount > 0 &&
        (normalize(item.name) === normalize(candidate.name) ||
          (candidate.definitionIds?.length &&
            candidate.definitionIds.every((id) =>
              item.elements.some(
                (element) => normalize(element.id ?? "") === normalize(id),
              ),
            ))),
    );
  const weapon =
    power.weapons.find(
      (candidate) =>
        mainHandName !== undefined &&
        normalize(candidate.name) === normalize(mainHandName) &&
        equippedWeapon(candidate),
    ) ??
    power.weapons.find(equippedWeapon) ??
    power.weapons[0];
  const attack =
    weapon?.attackBonus === undefined
      ? undefined
      : `+${weapon.attackBonus} vs ${weapon.defense ?? "defense"}`;
  const authoredAttack =
    field(entity, "Attack") || field(entity, "Primary Attack");
  const powerBonus = Number(authoredAttack.match(/\+\s*(\d+)/)?.[1] ?? 0);
  // The legacy cache names its no-weapon row "Unarmed" (D111, 2026-11-04).
  const keywords = {
    keywords: (field(entity, "Keywords") || (power.keywords ?? "")).split(","),
  };
  const variants: readonly SheetPowerVariant[] = power.weapons.map(
    (candidate, index) => ({
      id: `${power.id ?? power.name}:weapon-${index}`,
      equipmentName: powerVariantLabel(
        keywords,
        normalize(candidate.name) === "unarmed" &&
          (candidate.definitionIds?.length ?? 0) === 0
          ? { id: "", equipmentId: "unarmed" }
          : { id: "" },
        candidate.name,
      ),
      equipped: equippedWeapon(candidate) || candidate === weapon,
      ...(candidate === weapon ? { hand: "main" as const } : {}),
      ...(candidate.attackStat === undefined
        ? {}
        : { ability: candidate.attackStat }),
      powerBonus,
      ...(candidate.attackBonus === undefined
        ? {}
        : {
            attack: `+${candidate.attackBonus} vs ${candidate.defense ?? "defense"}`,
          }),
      ...(candidate.damage === undefined ? {} : { damage: candidate.damage }),
      ...(candidate.conditions?.trim()
        ? {
            additionalEffects: [
              {
                text: candidate.conditions.trim(),
                source: "legacy-cache" as const,
              },
            ],
          }
        : {}),
    }),
  );
  const rawBasic = entity?.specifics
    .find((field) => field.name.trim().toLowerCase() === "_basicattack")
    ?.value.trim()
    .toLowerCase();
  return {
    ...(power.id === undefined ? {} : { id: power.id }),
    kind: "power",
    name: power.name,
    ...(rawBasic === "melee" || rawBasic === "ranged"
      ? { basicAttackKind: rawBasic }
      : {}),
    ...(power.usage === undefined ? {} : { usage: power.usage }),
    ...(power.actionType === undefined ? {} : { actionType: power.actionType }),
    ...(entity?.specifics.find((field) => field.name === "Keywords")?.value ===
    undefined
      ? power.keywords === undefined
        ? {}
        : { keywords: power.keywords }
      : {
          keywords:
            entity.specifics.find((field) => field.name === "Keywords")
              ?.value ?? "",
        }),
    ...(attack === undefined ? {} : { attack }),
    ...(weapon?.damage === undefined ? {} : { damage: weapon.damage }),
    ...(variants.length === 0 ? {} : { variants }),
    ...(variants.find((variant) => variant.hand === "main")
      ?.additionalEffects === undefined
      ? {}
      : {
          additionalEffects: variants.find(
            (variant) => variant.hand === "main",
          )!.additionalEffects,
        }),
    ...powerRecordParts(
      entity,
      (id) => entities.get(id.trim().toLocaleLowerCase()),
      [],
      (text) => text,
    ),
    referenceFields: [
      ["Level", power.level],
      ["Attack Type", power.attackType],
      ["Target", power.target],
    ].flatMap(([label, value]) => (value && label ? [{ label, value }] : [])),
    fields: entityFields(entity)
      .filter(
        (field) =>
          !["Power Usage", "Action Type", "Keywords"].includes(field.label),
      )
      .map(({ label, value }) => ({
        label,
        value: personalize(value),
      })),
    ...entityPresentation(entity),
    ...(entity?.description === undefined || entity.description.length === 0
      ? power.description === undefined
        ? {}
        : { description: power.description }
      : {}),
    ...(entity?.source === undefined || entity.source.length === 0
      ? power.source === undefined
        ? {}
        : { source: power.source }
      : {}),
  };
}

export function buildSheetModel(
  snapshot: LegacyCharacterSnapshot,
  content: readonly ContentEntity[] = [],
  options: SheetModelOptions = {},
): CharacterSheetModel {
  const entities = entityMap(content);
  const selectedClassRule =
    snapshot.selectedRules.find(
      (rule) => rule.type.toLocaleLowerCase() === "class",
    ) ??
    snapshot.selectedRules.find(
      (rule) => rule.type.toLocaleLowerCase() === "hybrid class",
    );
  const selectedClass =
    selectedClassRule === undefined
      ? undefined
      : selectedClassRule.id === undefined
        ? preferredClassEntity(
            [...entities.values()].filter(
              (entity) =>
                entity.name.toLocaleLowerCase() ===
                selectedClassRule.name.toLocaleLowerCase(),
            ),
          )
        : entities.get(selectedClassRule.id.toLocaleLowerCase());
  const keyAbilities = classKeyAbilities(selectedClass);
  const ruleGroups = new Map<string, SheetValue[]>();
  for (const rule of snapshot.selectedRules) {
    if (!SHEET_FEATURE_TYPES.includes(rule.type)) continue;
    const entry: SheetValue = {
      label: rule.name,
      value: [
        rule.legality === "houserule" ? "House rule" : "",
        rule.description ?? "",
      ]
        .filter(Boolean)
        .join(" · "),
    };
    ruleGroups.set(rule.type, [...(ruleGroups.get(rule.type) ?? []), entry]);
  }
  const lootPresentations = snapshot.loot.map((loot) => {
    const element =
      [...loot.elements]
        .reverse()
        .find((candidate) => candidate.id !== undefined) ?? loot.elements[0];
    const itemEntities = loot.elements.flatMap((candidate) => {
      const entity =
        candidate.id === undefined
          ? undefined
          : entities.get(candidate.id.toLocaleLowerCase());
      return entity === undefined ? [] : [entity];
    });
    const entity = itemEntities.at(-1) ?? legacyLootEntity(loot, entities);
    return {
      loot,
      element,
      entity,
      itemEntities,
      referenceKind: learnedReferenceKind(
        entity,
        loot.elements.map((candidate) => candidate.type),
      ),
    };
  });
  const itemCards: SheetCard[] = lootPresentations
    .filter(({ referenceKind }) => referenceKind === undefined)
    .map(({ loot, element, entity, itemEntities }) => {
      return {
        ...(element?.id === undefined ? {} : { id: element.id }),
        ...(loot.showPowerCard ? {} : { hiddenByDefault: true }),
        kind: "item" as const,
        name: loot.name,
        itemType: entity?.type ?? element?.type ?? "Item",
        baseItemType: itemEntities[0]?.type ?? loot.elements[0]?.type ?? "Item",
        fields: [
          { label: "Quantity", value: String(loot.count) },
          ...itemEntities.flatMap((candidate) => entityFields(candidate)),
        ],
        ...entityPresentation(entity),
      };
    });
  const learnedReferences = lootPresentations.flatMap(
    ({ loot, entity, referenceKind }) =>
      referenceKind === undefined
        ? []
        : [learnedReference(referenceKind, loot.name, entity)],
  );
  const detail = detailsWithLegacyTextStrings(
    snapshot.details,
    snapshot.textStrings,
  );
  for (const type of ["Size", "Gender", "Alignment", "Deity"]) {
    const selected = snapshot.selectedRules.find(
      (rule) => rule.type.toLowerCase() === type.toLowerCase(),
    );
    if (selected) detail[type] = selected.name;
  }
  if (snapshot.textStrings.RPGA !== undefined)
    detail.RPGA = snapshot.textStrings.RPGA;
  const cachedNumber = (name: string) => {
    const value = snapshot.stats[name];
    return value === undefined ||
      !value.trim() ||
      !Number.isFinite(Number(value))
      ? undefined
      : Number(value);
  };
  const model: CharacterSheetModel = {
    source: snapshot.source,
    currency: sheetCurrency(detail, snapshot.textStrings, snapshot.levelCount),
    encumbrance: sheetEncumbrance({
      countCoinWeight: options.countCoinWeight !== false,
      gearWeight: cachedNumber("Weight"),
      strength: cachedNumber("Strength") ?? snapshot.abilities.Strength,
      loadAdjustment: cachedNumber("StrLoadAdjust") ?? 0,
      weightDiscount: cachedNumber("Weight Discount") ?? 0,
      currency: sheetCurrency(
        detail,
        snapshot.textStrings,
        snapshot.levelCount,
      ),
    }),
    identity: [
      "name",
      "Level",
      "Race",
      "Class",
      "Theme",
      "ParagonPath",
      "EpicDestiny",
      "Player",
      "Experience",
      "Company",
      "Size",
      "Gender",
      "Age",
      "Height",
      "Weight",
      "Alignment",
      "Deity",
      "RPGA",
    ].flatMap((name) =>
      detail[name] === undefined || detail[name]?.length === 0
        ? []
        : [{ label: name, value: detail[name] ?? "" }],
    ),
    abilities: ABILITIES.flatMap((name) => {
      const score = snapshot.stats[name] ?? snapshot.abilities[name];
      return score === undefined ? [] : [{ label: name, value: String(score) }];
    }),
    defenses: values(snapshot.stats, ["AC", "Fortitude", "Reflex", "Will"]),
    resources: withPowerPoints(
      values(snapshot.stats, [
        "Hit Points",
        "Healing Surges",
        "Healing Surge Value",
        "Action Point",
        "Speed",
        "Initiative",
      ]),
      snapshot.stats[POWER_POINTS_RESOURCE],
    ),
    senses: values(snapshot.stats, ["Passive Insight", "Passive Perception"]),
    skills: values(snapshot.stats, SKILLS),
    equipment: lootPresentations.flatMap(({ loot, referenceKind }) =>
      referenceKind === undefined
        ? [
            {
              label: loot.name,
              value: [
                `× ${loot.count}`,
                loot.equippedCount > 0 ? `${loot.equippedCount} equipped` : "",
              ]
                .filter(Boolean)
                .join(" · "),
            },
          ]
        : [],
    ),
    features: [...ruleGroups].map(([group, entries]) => ({ group, entries })),
    // An augmentable power's versions are one card (D118).
    powers: withCombinedAugmentCards(
      snapshot.powers.map((power) =>
        powerCard(power, entities, snapshot, keyAbilities, options),
      ),
      augmentCardParts(
        (id) => entities.get(id.trim().toLocaleLowerCase()),
        legacyPowerTextPersonalizer(snapshot, keyAbilities, options),
      ),
    ),
    items: itemCards,
    companions: [],
    learnedReferences,
    notes: [
      ...[
        "Traits",
        "Appearance",
        "Companions",
        "Notes",
        "CarriedMoney",
        "StoredMoney",
      ].flatMap((name) =>
        detail[name] === undefined || detail[name]?.length === 0
          ? []
          : [{ label: name, value: detail[name] ?? "" }],
      ),
      ...extendedLegacyNotes(snapshot.textStrings),
    ],
  };
  // Legacy loot records equipped counts only; place them with the same
  // resolver the builder's Loadout uses.
  const lootLoadout = resolveLoadoutAssignments(
    lootPresentations.map(({ loot }, index) => ({
      id: String(index),
      name: loot.name,
      quantity: loot.count,
      equippedQuantity: loot.equippedCount,
      elements: loot.elements.map(({ id, name, type }) => ({
        ...(id === undefined ? {} : { definitionId: id }),
        name,
        type,
      })),
    })),
    entities,
    legacyLoadoutHints(snapshot.textStrings),
  );
  return withSheetOverview(withPowerReferenceMetadata(model, content), {
    level: Number(detail.Level) || snapshot.levelCount || 1,
    stats: snapshot.stats,
    selections: snapshot.selectedRules,
    content,
    inventory: lootPresentations
      .map((presentation, index) => ({ ...presentation, index }))
      .filter(({ referenceKind }) => referenceKind === undefined)
      .map(({ loot, element, entity, itemEntities, index }) => ({
        name: loot.name,
        itemType: entity?.type ?? element?.type,
        baseItemType: itemEntities[0]?.type ?? loot.elements[0]?.type,
        weight: inventoryHoldingWeight({
          quantity: loot.count,
          definitions: itemEntities,
          complete: itemEntities.length === loot.elements.length,
        }),
        carriedWeight: inventoryHoldingWeight({
          quantity: Math.max(0, loot.count - loot.equippedCount),
          definitions: itemEntities,
          complete: itemEntities.length === loot.elements.length,
        }),
        quantity: loot.count,
        equipped: loot.equippedCount,
        slots:
          lootLoadout.assignmentsByEntry
            .get(String(index))
            ?.map((assignment) => assignment.slot) ?? [],
        ...inventoryCategoryFields(
          loot.elements.map((element) => ({
            name: element.name,
            type: element.type,
            ...(element.id ? { definitionId: element.id } : {}),
          })),
          options,
        ),
        definitionIds: itemEntities.map((item) => item.id),
        fields: loot.elements.flatMap((element) =>
          element.id
            ? entityFields(entities.get(element.id.toLocaleLowerCase()))
            : [],
        ),
      })),
  });
}

/** Where an associate's provenance stops climbing its granting features. */
const ASSOCIATE_PROVENANCE_STOP_TYPES = new Set([
  "class",
  "hybrid class",
  "race",
  "theme",
  "background",
  "paragon path",
  "epic destiny",
]);

/** Build a sheet only from a converged rules evaluation and its exact content profile. */
export function buildEvaluatedSheetModel(
  snapshot: LegacyCharacterSnapshot,
  build: CharacterBuild,
  evaluation: EvaluatedCharacter,
  content: readonly ContentEntity[],
  options: SheetModelOptions = {},
): CharacterSheetModel {
  if (!evaluation.converged)
    throw new Error("A nonconvergent evaluation cannot produce a sheet");

  const entities = entityMap(content);
  const active = evaluation.occurrences.flatMap((occurrence) => {
    const entity = entities.get(occurrence.definitionId.toLocaleLowerCase());
    return entity === undefined ? [] : [{ occurrence, entity }];
  });
  const familiarCards = [
    ...new Map(
      active
        .filter(({ entity }) => isFamiliarEntity(entity))
        .map(({ entity }) => [
          entity.id,
          sheetFamiliarCard(entity, evaluation.stats),
        ]),
    ).values(),
  ];
  const beastEntity =
    evaluation.beastCompanion === undefined
      ? undefined
      : entities.get(
          evaluation.beastCompanion.definitionId.toLocaleLowerCase(),
        );
  // The beast companion's card comes before the familiars' (owner answer 5,
  // docs/companion-card-proposal.md).
  const companionCards: SheetCompanionCard[] = [
    ...(beastEntity === undefined || evaluation.beastCompanion === undefined
      ? []
      : [
          sheetBeastCompanionCard(beastEntity, evaluation.beastCompanion, {
            textStrings: { ...evaluation.textStrings, ...build.textStrings },
            powers: evaluation.powers,
            abilityIncreaseIds: [
              ...new Set(
                evaluation.occurrences.flatMap((occurrence) => {
                  const entity = entities.get(
                    occurrence.definitionId.toLocaleLowerCase(),
                  );
                  return entity !== undefined &&
                    /^companion ability increase\b/i.test(entity.type.trim())
                    ? [entity.id]
                    : [];
                }),
              ),
            ],
          }),
        ]),
    ...familiarCards,
    // Associates (D107) after the beast and familiars. A provider that is an
    // inert Internal record (a community card, 9F-associates.part) stands
    // for the features that grant it, up to the class, race or theme.
    ...(evaluation.associates ?? []).flatMap((associate) => {
      const entity = entities.get(associate.definitionId.toLocaleLowerCase());
      if (entity === undefined) return [];
      const occurrenceById = new Map(
        evaluation.occurrences.map((occurrence) => [occurrence.id, occurrence]),
      );
      const typeOf = (occurrenceId: string | undefined) => {
        const occurrence =
          occurrenceId === undefined
            ? undefined
            : occurrenceById.get(occurrenceId);
        return occurrence === undefined
          ? undefined
          : entities
              .get(occurrence.definitionId.toLocaleLowerCase())
              ?.type.trim()
              .toLocaleLowerCase();
      };
      const provenanceIds = associate.providerIds.flatMap((providerId) => {
        const chain = [providerId];
        if (typeOf(providerId) !== "internal") return chain;
        let parentId = occurrenceById.get(providerId)?.parentId;
        while (
          parentId !== undefined &&
          !ASSOCIATE_PROVENANCE_STOP_TYPES.has(typeOf(parentId) ?? "")
        ) {
          chain.push(parentId);
          parentId = occurrenceById.get(parentId)?.parentId;
        }
        return chain;
      });
      return [sheetAssociateCard(entity, associate, provenanceIds)];
    }),
  ];
  const personalizePowerText = createEvaluatedPowerTextPersonalizer(
    evaluation,
    content,
    options.resolveAbilityChoices === true,
    options.compactAbilityValues === true,
  );
  const identityDetails: Record<string, string> = {
    ...detailsWithLegacyTextStrings(snapshot.details, build.textStrings),
    Level: String(evaluation.level),
    ...(build.textStrings.RPGA === undefined
      ? {}
      : { RPGA: build.textStrings.RPGA }),
  };
  for (const [type, detailName] of SHEET_IDENTITY_TYPES) {
    const namesOf = (entityType: string) =>
      active
        .filter(
          ({ entity }) =>
            entity.type.toLocaleLowerCase() === entityType.toLocaleLowerCase(),
        )
        .map(({ entity }) => entity.name);
    const selected =
      type === "Class"
        ? characterClassName(
            active.map(({ entity }) => entity),
            entities,
          )
        : namesOf(type)[0];
    // The evaluated build is authoritative: an element cleared in the
    // builder must not fall back to the import-time snapshot's value.
    if (selected === undefined) delete identityDetails[detailName];
    else identityDetails[detailName] = selected;
  }

  const features = new Map<string, SheetFeatureEntry[]>();
  const seenFeatures = new Set<string>();
  const activeEntities = new Map(
    active.map(({ occurrence, entity }) => [occurrence.id, entity]),
  );
  const { byFeature: choicesUnder, rows: choiceRows } = featureChoices(
    evaluation.occurrences,
    (occurrence) => activeEntities.get(occurrence.id),
    (occurrence) =>
      SHEET_FEATURE_TYPES.includes(
        activeEntities.get(occurrence.id)?.type ?? "",
      ),
  );
  // A feature listed once collects the choices made under every occurrence.
  const featureChoicesById = new Map<string, SheetFeatureChoice[]>();
  for (const { occurrence, entity } of active)
    for (const choice of choicesUnder.get(occurrence.id) ?? []) {
      const choices = featureChoicesById.get(entity.id) ?? [];
      if (!choices.some(({ id }) => id === choice.id)) choices.push(choice);
      featureChoicesById.set(entity.id, choices);
    }
  const ownedClassFeatures = new Set(
    active.flatMap(({ entity }) =>
      entity.type.trim().toLocaleLowerCase() === "class feature"
        ? [
            entity.id.toLocaleLowerCase(),
            entity.name.trim().toLocaleLowerCase(),
          ]
        : [],
    ),
  );
  const ownsClassFeature = (nameOrId: string) =>
    ownedClassFeatures.has(nameOrId.trim().toLocaleLowerCase());
  for (const { occurrence, entity } of active) {
    if (
      !SHEET_FEATURE_TYPES.includes(entity.type) ||
      seenFeatures.has(entity.id) ||
      featureNoteHidden(entity, ownsClassFeature)
    )
      continue;
    seenFeatures.add(entity.id);
    const choices = featureChoicesById.get(entity.id);
    features.set(entity.type, [
      ...(features.get(entity.type) ?? []),
      {
        label: entity.name,
        value: [
          occurrence.legality === "houserule" ? "House rule" : "",
          featureNoteText(entity) || entity.description,
        ]
          .filter(Boolean)
          .join(" · "),
        ...(choices === undefined ? {} : { choices }),
      },
    ]);
  }
  // A choice belonging to a whole group (the one background benefit) is a
  // row of its own after that group's features; its text is the chosen
  // benefit's.
  for (const row of choiceRows)
    features.set(row.group, [
      ...(features.get(row.group) ?? []),
      {
        label: row.label,
        value: row.choices
          .map(({ id }) => {
            const chosen = entities.get(id.toLocaleLowerCase());
            return chosen === undefined
              ? ""
              : featureNoteText(chosen) || chosen.description;
          })
          .filter(Boolean)
          .join(" "),
        choices: row.choices,
      },
    ]);

  const inventory = aggregateInventory(
    evaluationInventory(build.inventory),
    evaluation.level,
  );
  const inventoryNames = new Map(
    inventory.map((entry) => {
      const original = build.inventory.find(
        (candidate) => candidate.id === entry.id,
      );
      const elements =
        original?.elements.map((element) => {
          const definition =
            element.definitionId === undefined
              ? undefined
              : entities.get(element.definitionId.toLocaleLowerCase());
          return {
            name: definition?.name ?? element.name,
            type: definition?.type ?? element.type,
            magicItemType: field(definition, "Magic Item Type"),
          };
        }) ??
        entry.definitionIds.map((id) => {
          const definition = entities.get(id.toLocaleLowerCase());
          return {
            name: definition?.name ?? id,
            type: definition?.type ?? "",
            magicItemType: field(definition, "Magic Item Type"),
          };
        });
      return [
        entry.id,
        formatInventoryItemName(elements, entry.name ?? original?.name),
      ] as const;
    }),
  );
  const inventoryPresentations = inventory.map((entry) => {
    const original = build.inventory.find(
      (candidate) => candidate.id === entry.id,
    );
    const itemEntities =
      original?.elements.flatMap((element) => {
        const entity =
          element.definitionId === undefined
            ? undefined
            : entities.get(element.definitionId.toLocaleLowerCase());
        return entity === undefined ? [] : [entity];
      }) ?? [];
    const fallbackEntities = entry.definitionIds.flatMap((id) => {
      const entity = entities.get(id.toLocaleLowerCase());
      return entity === undefined ? [] : [entity];
    });
    const composedEntities =
      itemEntities.length === 0 ? fallbackEntities : itemEntities;
    const entity = composedEntities.at(-1);
    return {
      entry,
      original,
      entity,
      itemEntities: composedEntities,
      name: inventoryNames.get(entry.id) ?? "Unnamed item",
      referenceKind: learnedReferenceKind(
        entity,
        original?.elements.map((element) => element.type) ?? [],
      ),
    };
  });
  // Packaged gear (Arrows and Arrow) lists as one row of the pair's total
  // units under the package's name; its weight sums each holding's own
  // (D108). Encumbrance, loadout and item sets keep the native holdings.
  const packageGroups = inventoryPackageGroups(
    build.inventory,
    (id) => entities.get(id.toLocaleLowerCase()),
    contentReferenceFinder(entities),
  );
  type InventoryPresentation = (typeof inventoryPresentations)[number];
  const inventoryRows = inventoryPresentations.flatMap<
    InventoryPresentation & {
      readonly members: readonly InventoryPresentation[] | undefined;
    }
  >((presentation) => {
    const group = packageGroups.get(presentation.entry.id);
    if (group === undefined) return [{ ...presentation, members: undefined }];
    if (group.representative.id !== presentation.entry.id) return [];
    const memberIds = new Set(
      [group.packHolding, group.singleHolding].flatMap((holding) =>
        holding === undefined ? [] : [holding.id],
      ),
    );
    return [
      {
        ...presentation,
        name: group.name,
        entry: { ...presentation.entry, quantity: group.units },
        members: inventoryPresentations.filter(({ entry }) =>
          memberIds.has(entry.id),
        ),
      },
    ];
  });
  // A held mount's creature card (D110), after the companions above.
  const creatureCards: SheetCreatureCard[] = inventoryRows.flatMap(
    ({ entry, itemEntities, name, referenceKind }) => {
      const record =
        referenceKind === undefined ? creatureRecord(itemEntities) : undefined;
      return record === undefined
        ? []
        : [
            sheetCreatureCard({
              ...record,
              origin: { kind: "mount", holdingId: entry.id },
              name,
              stats: evaluation.stats,
              level: evaluation.level,
            }),
          ];
    },
  );
  // A summon power's creature card (D111), after the mounts. Its
  // provenance is the power's occurrences (and the Internal records that
  // granted them), so page-1 reminders from them dedup against the card.
  const summonOccurrences = new Map(
    evaluation.occurrences.map((occurrence) => [occurrence.id, occurrence]),
  );
  const summonPersonalize = createEvaluatedPowerTextPersonalizer(
    evaluation,
    content,
    options.resolveAbilityChoices === true,
    options.compactAbilityValues === true,
  );
  const summonCards: SheetCreatureCard[] = evaluation.powers.flatMap(
    (power) => {
      const entity = entities.get(power.definitionId.toLocaleLowerCase());
      const block =
        entity === undefined ||
        entity.type.trim().toLocaleLowerCase() !== "power"
          ? undefined
          : readCreatureStatBlock(entity.specifics);
      if (entity === undefined || block === undefined) return [];
      // The power's occurrences and the community cards merged into its
      // creature at pack build (D111).
      const givers = new Set(
        [
          power.definitionId,
          ...(block.kind === "master" ? (block.absorbed ?? []) : []),
        ].map((id) => id.toLocaleLowerCase()),
      );
      const provenanceIds = evaluation.occurrences
        .filter((occurrence) =>
          givers.has(occurrence.definitionId.toLocaleLowerCase()),
        )
        .flatMap((occurrence) => {
          const chain = [occurrence.id];
          let parent =
            occurrence.parentId === undefined
              ? undefined
              : summonOccurrences.get(occurrence.parentId);
          while (
            parent !== undefined &&
            entities
              .get(parent.definitionId.toLocaleLowerCase())
              ?.type.trim()
              .toLocaleLowerCase() === "internal"
          ) {
            chain.push(parent.id);
            parent =
              parent.parentId === undefined
                ? undefined
                : summonOccurrences.get(parent.parentId);
          }
          return chain;
        });
      return [
        sheetCreatureCard({
          entity,
          block,
          origin: { kind: "summon", powerId: entity.id },
          name: block.name,
          stats: evaluation.stats,
          level: evaluation.level,
          provenanceIds,
          personalize: summonPersonalize,
          ...optionalCommands(
            summonCommandRows(power, options.proficientEquipmentOnly !== false),
          ),
          commandVariants: summonCommandVariants(
            power,
            options.proficientEquipmentOnly !== false,
            powerVariantName(power, inventoryNames),
          ),
          ...(power.usage === undefined ? {} : { usage: power.usage }),
        }),
      ];
    },
  );
  // Known records: the build's learned entries plus what the evaluation
  // grants (`grant type="Ritual"`, `FREEBEE:`), once each.
  const learnedReferences = knownRecords(build, evaluation, (id) =>
    entities.get(id.toLocaleLowerCase()),
  )
    .map((record) =>
      learnedReference(
        learnedReferenceKind(record.entity, [record.element.type]) ?? "ritual",
        record.entity?.name ?? record.element.name,
        record.entity,
        evaluation.prerequisiteLines,
      ),
    )
    .sort(
      (left, right) =>
        LEARNED_REFERENCE_KINDS.indexOf(left.kind) -
          LEARNED_REFERENCE_KINDS.indexOf(right.kind) ||
        left.name.localeCompare(right.name),
    );

  const inactiveClauses = inactiveFeatureClauses(evaluation, content);
  const lookupRecord = (id: string) =>
    entities.get(id.trim().toLocaleLowerCase());
  const powerRecords = {
    lookup: lookupRecord,
    spellbookPowerIds: spellbookPowerIds(evaluation),
    mentions: powerMentionEffects(
      evaluation,
      lookupRecord,
      mentionHoldings(evaluationInventory(build.inventory), inventoryNames),
    ),
  };
  const powerCards = withUniversalActionCards(
    [
      // An augmentable power's versions are one card (D118).
      ...withCombinedAugmentCards(
        evaluation.powers.flatMap((power) =>
          evaluatedPowerCards(
            power,
            entities.get(power.definitionId.toLocaleLowerCase()),
            evaluation,
            personalizePowerText,
            inactiveClauses,
            inventoryNames,
            options.proficientEquipmentOnly !== false,
            powerRecords,
          ),
        ),
        augmentCardParts(
          powerRecords.lookup,
          personalizePowerText,
          inactiveClauses,
          evaluation.prerequisiteLines,
        ),
      ).map(withoutInactiveFeatureClauses),
      // A god fragment's ability is in its own fields, not a Power record.
      ...godFragmentPowerCards(active.map(({ entity }) => entity)),
    ],
    evaluation,
    powerRecords.mentions,
  );
  // Item cards come after the power cards: hiding inapplicable properties
  // reads the character's Channel Divinity cards.
  const missingResources =
    options.hideInapplicableItemProperties === true
      ? missingClauseResources({
          powerPoints: evaluatedStat(evaluation, POWER_POINTS_RESOURCE),
          powers: powerCards,
        })
      : undefined;
  const itemCards: SheetCard[] = inventoryRows.flatMap(
    ({ entry, original, entity, itemEntities, name, referenceKind }) => {
      if (referenceKind !== undefined) return [];
      return [
        sheetItemCard({
          holdingId: entry.id,
          hiddenByDefault: original?.showPowerCard === false,
          name,
          entities: itemEntities,
          itemType: entity?.type ?? original?.elements.at(-1)?.type,
          baseItemType: itemEntities[0]?.type ?? original?.elements[0]?.type,
          quantity: entry.quantity,
          equippedQuantity: entry.equippedQuantity,
          overlays: evaluation.overlays,
          prerequisiteLines: evaluation.prerequisiteLines,
          missingResources,
        }),
      ];
    },
  );
  const lookup = (id: string) => entities.get(id.toLocaleLowerCase());
  const itemSets = sheetItemSetCards(
    inventoryPresentations
      .filter(({ entry }) => entry.quantity > 0)
      .map(({ itemEntities }) => itemEntities),
    lookup,
    evaluation.itemSets,
    build.textStrings,
  );
  const deityEntity = active.find(
    ({ entity }) => entity.type.trim().toLocaleLowerCase() === "deity",
  )?.entity;
  const evaluatedValues = (names: readonly string[]) =>
    names.flatMap((name) => {
      const value = evaluatedStat(evaluation, name);
      return value === undefined ? [] : [{ label: name, value }];
    });
  const evaluatedAliasedValues = (
    definitions: readonly (readonly [label: string, ...names: string[]])[],
  ) =>
    definitions.flatMap(([label, ...names]) => {
      const value = names
        .map((name) => evaluatedStat(evaluation, name))
        .find((candidate) => candidate !== undefined);
      return value === undefined ? [] : [{ label, value }];
    });
  const companions = [...companionCards, ...creatureCards, ...summonCards];
  // A pick the sheet prints on its own (a card, or a listed feature's
  // reference entry) is not named again on its feature's heading or row.
  const printedRecords = new Set([
    ...sheetDeckRecordIds({
      powers: powerCards,
      items: itemCards,
      companions,
      itemSets,
    }),
    ...[...seenFeatures].map((id) => id.trim().toLocaleLowerCase()),
  ]);

  const model: CharacterSheetModel = {
    source: "authoritative-evaluation",
    encumbrance: sheetEncumbrance({
      countCoinWeight: options.countCoinWeight !== false,
      gearWeight:
        inventoryWeight(
          inventoryPresentations.map(({ entry, itemEntities }) => ({
            quantity: entry.quantity,
            definitions: itemEntities,
            override: Object.entries(entry.overrides ?? {}).find(
              ([name]) => name.toLowerCase() === "weight",
            )?.[1],
            complete: entry.definitionIds.length === itemEntities.length,
          })),
        ) + Number(evaluatedStat(evaluation, "Weight") ?? 0),
      strength: Number(
        evaluatedStat(evaluation, "Strength") ??
          build.baseAbilities.Strength ??
          snapshot.abilities.Strength,
      ),
      loadAdjustment: Number(evaluatedStat(evaluation, "StrLoadAdjust") ?? 0),
      weightDiscount: Number(evaluatedStat(evaluation, "Weight Discount") ?? 0),
      currency: sheetCurrency(
        identityDetails,
        build.textStrings,
        build.effectiveLevel,
      ),
    }),
    currency: sheetCurrency(
      identityDetails,
      build.textStrings,
      build.effectiveLevel,
    ),
    identity: [
      "name",
      "Level",
      "Race",
      "Class",
      "Theme",
      "ParagonPath",
      "EpicDestiny",
      "Player",
      "Experience",
      "Company",
      "Size",
      "Gender",
      "Age",
      "Height",
      "Weight",
      "Alignment",
      "Deity",
      "RPGA",
    ].flatMap((name) =>
      identityDetails[name] === undefined || identityDetails[name]?.length === 0
        ? []
        : [{ label: name, value: identityDetails[name] ?? "" }],
    ),
    abilities: ABILITIES.flatMap((name) => {
      const value =
        evaluatedStat(evaluation, name) ??
        build.baseAbilities[name] ??
        snapshot.abilities[name];
      return value === undefined ? [] : [{ label: name, value: String(value) }];
    }),
    defenses: evaluatedAliasedValues([
      ["AC", "AC", "Armor Class"],
      ["Fortitude", "Fortitude Defense", "Fortitude"],
      ["Reflex", "Reflex Defense", "Reflex"],
      ["Will", "Will Defense", "Will"],
    ]),
    resources: withPowerPoints(
      evaluatedValues([
        "Hit Points",
        "Healing Surges",
        "Healing Surge Value",
        "Action Point",
        "Speed",
        "Initiative",
      ]),
      evaluatedStat(evaluation, POWER_POINTS_RESOURCE),
    ),
    senses: evaluatedValues(["Passive Insight", "Passive Perception"]),
    skills: evaluatedValues(SKILLS),
    equipment: inventoryRows.flatMap(({ entry, name, referenceKind }) =>
      referenceKind === undefined
        ? [
            {
              label: name,
              value: [
                `× ${entry.quantity}`,
                entry.equippedQuantity > 0
                  ? `${entry.equippedQuantity} equipped`
                  : "",
              ]
                .filter(Boolean)
                .join(" · "),
            },
          ]
        : [],
    ),
    features: [...features].map(([group, entries]) => ({
      group,
      entries: markChoicesShownElsewhere(entries, printedRecords),
    })),
    proficiencies: sheetProficiencies(active),
    powers: powerCards,
    items: itemCards,
    companions,
    ...(itemSets.length === 0 ? {} : { itemSets }),
    ...(deityEntity === undefined
      ? {}
      : { deity: sheetDeityReference(deityEntity, lookup) }),
    learnedReferences,
    notes: [
      ...[
        "Traits",
        "Appearance",
        "Companions",
        "Notes",
        "CarriedMoney",
        "StoredMoney",
      ].flatMap((name) =>
        identityDetails[name] === undefined ||
        identityDetails[name]?.length === 0
          ? []
          : [{ label: name, value: identityDetails[name] ?? "" }],
      ),
      ...extendedLegacyNotes(build.textStrings),
    ],
  };
  // Explicit modern slots win; imported equip-count holdings are placed by
  // the same resolver as the builder's Loadout, so both surfaces agree.
  const loadout = resolveLoadoutAssignments(
    inventoryPresentations.map(({ entry, original }) => ({
      id: entry.id,
      quantity: entry.quantity,
      equippedQuantity: entry.equippedQuantity,
      ...(original?.equippedSlots === undefined
        ? {}
        : { equippedSlots: original.equippedSlots }),
      ...(original?.name === undefined ? {} : { name: original.name }),
      ...(original?.wieldedTwoHanded === undefined
        ? {}
        : { wieldedTwoHanded: original.wieldedTwoHanded }),
      overrides: original?.overrides ?? entry.overrides ?? {},
      elements:
        original?.elements ??
        entry.definitionIds.map((definitionId) => ({
          definitionId,
          name: "",
          type: "",
        })),
    })),
    entities,
    loadoutContext(build.textStrings, evaluation.loadoutSlotContext),
  );
  return withSheetOverview(withPowerReferenceMetadata(model, content), {
    ...(evaluation.prerequisiteLines === undefined
      ? {}
      : { prerequisiteLines: evaluation.prerequisiteLines }),
    level: evaluation.level,
    evaluatedStats: evaluation.stats,
    occurrences: evaluation.occurrences,
    stats: Object.fromEntries(
      Object.entries(evaluation.stats).map(([name, stat]) => [
        name,
        String(stat.value),
      ]),
    ),
    selections: active.map(({ entity }) => ({
      id: entity.id,
      name: entity.name,
      type: entity.type,
    })),
    content,
    inventory: inventoryRows
      .filter(({ referenceKind }) => referenceKind === undefined)
      .map((row) => {
        const { entry, original, name, entity, itemEntities } = row;
        const weightOf = (quantity: (holding: typeof entry) => number) =>
          sumWeights(
            (row.members ?? [row]).map((member) =>
              inventoryHoldingWeight({
                quantity: quantity(member.entry),
                definitions: member.itemEntities,
                complete:
                  member.entry.definitionIds.length ===
                  member.itemEntities.length,
                override: Object.entries(member.entry.overrides ?? {}).find(
                  ([label]) => label.toLowerCase() === "weight",
                )?.[1],
              }),
            ),
          );
        return {
          id: entry.id,
          name,
          itemType: entity?.type ?? original?.elements.at(-1)?.type,
          baseItemType: itemEntities[0]?.type ?? original?.elements[0]?.type,
          ...inventoryCategoryFields(
            original?.elements ??
              entry.definitionIds.map((definitionId) => {
                const entity = entities.get(definitionId.toLocaleLowerCase());
                return {
                  definitionId,
                  name: entity?.name ?? "",
                  type: entity?.type ?? "",
                };
              }),
            options,
          ),
          quantity: entry.quantity,
          equipped: entry.equippedQuantity,
          // A package row weighs each native holding by its own record.
          weight: weightOf((holding) => holding.quantity),
          carriedWeight: weightOf((holding) =>
            Math.max(0, holding.quantity - holding.equippedQuantity),
          ),
          slots:
            loadout.assignmentsByEntry
              .get(entry.id)
              ?.map((assignment) => assignment.slot) ?? [],
          definitionIds: itemEntities.map((item) => item.id),
          fields: itemEntities.flatMap(entityFields),
        };
      }),
  });
}

/** Holding weights summed; undefined when no holding lists a weight. */
function sumWeights(weights: readonly (number | undefined)[]) {
  const listed = weights.filter((weight) => weight !== undefined);
  return listed.length === 0
    ? undefined
    : listed.reduce((total, weight) => total + weight, 0);
}

/** The title of an item's second printed card (`part: "rules-text"`, a
 *  curse that overflows its card): "Periapt of Foul Rotting — Curse". */
export function itemRulesTextTitle(
  card: Pick<SheetCard, "name" | "rulesTextKind">,
  name: string = card.name,
): string {
  const title = { curse: "Curse", concordance: "Concordance", table: "Table" };
  return `${name} — ${title[card.rulesTextKind ?? "curse"]}`;
}
