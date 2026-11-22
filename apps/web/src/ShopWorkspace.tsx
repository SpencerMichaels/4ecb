import { Fragment, useEffect, useMemo, useRef, useState } from "react";

import type {
  BuildInventoryEntry,
  BuildOccurrence,
} from "@4ecb/character-domain";
import { type ContentEntity, countsAsSearchNames } from "@4ecb/content-domain";
import { EXCEPTION_IDS, itemChoiceSlots } from "@4ecb/rules-engine";

import { contentSpecificValue } from "./builder-ui";
import { itemKindLabel } from "./EntityCard";
import {
  campaignOfferedEntities,
  compatibleBaseItems,
  lootPriceCopper,
  formatCopperPrice,
  groupMagicItemFamilies,
  inventoryDefinitionIds,
  inventoryDisplayName,
  inventoryEntryForEntity,
  isLearnedRecord,
  isLearningBrowse,
  ITEM_BROWSE_CATEGORIES,
  itemCanBeBought,
  itemProficiencyStatus,
  LEARNING_BROWSE_CATEGORIES,
  recommendedMagicItemVariant,
  SHOP_BROWSE_CATEGORIES,
  shopAcquireBlockedReason,
  shopAlsoImplementEnchantment,
  shopBrowseCategory,
  shopCatalog,
  shopDisplayName,
  shopItemLevel,
  shopSlot,
  shopSubtype,
  type MagicItemFamily,
  type ShopBrowseId,
} from "./equipment-ui";
import { Icon } from "./Icon";
import {
  isComplexItemChoice,
  itemChoiceHeading,
  itemChoicePages,
  itemChoicePathKey,
  resolveItemChoiceOccurrences,
} from "./item-choice-pages";
import { canonicalItemIcon } from "./item-icons";
import { ItemChoicePicker } from "./ItemChoicePicker";
import { useViewScroll, useViewState } from "./view-state";

type SortColumn = "name" | "level" | "price" | "owned";
type SortDirection = "ascending" | "descending";
type AcquireMode = "buy" | "give";
export type AcquisitionDialogPage =
  | { readonly kind: "item-choice"; readonly slotPath: readonly number[] }
  | { readonly kind: "physical" };
type PhysicalSortColumn = "name" | "type";

const SHOP_SESSION_KEY = "4ecb.shopPreferences.v1";

interface ShopSessionPreferences {
  readonly browse: ShopBrowseId;
  readonly search: string;
  readonly slot: string;
  readonly subtype: string;
  readonly affordable: boolean;
  readonly proficient: boolean;
  readonly advancedOpen: boolean;
  readonly legacy: string;
  readonly source: string;
  readonly rarity: string;
  readonly tier: string;
  readonly sort: {
    readonly column: SortColumn;
    readonly direction: SortDirection;
  };
}

const DEFAULT_SHOP_SESSION_PREFERENCES: ShopSessionPreferences = {
  browse: "all",
  search: "",
  slot: "",
  subtype: "",
  affordable: true,
  proficient: true,
  advancedOpen: false,
  legacy: "",
  source: "",
  rarity: "",
  tier: "",
  sort: { column: "name", direction: "ascending" },
};

function isShopBrowseId(value: unknown): value is ShopBrowseId {
  return SHOP_BROWSE_CATEGORIES.some(({ id }) => id === value);
}

function isSortColumn(value: unknown): value is SortColumn {
  return ["name", "level", "price", "owned"].includes(String(value));
}

function isSortDirection(value: unknown): value is SortDirection {
  return value === "ascending" || value === "descending";
}

export function readShopSessionPreferences(
  storage: Pick<Storage, "getItem"> | undefined = typeof window === "undefined"
    ? undefined
    : window.sessionStorage,
): ShopSessionPreferences {
  const defaults = DEFAULT_SHOP_SESSION_PREFERENCES;
  if (storage === undefined) return defaults;
  try {
    const raw = storage.getItem(SHOP_SESSION_KEY);
    if (raw === null) return defaults;
    const saved = JSON.parse(raw) as Record<string, unknown>;
    const savedSort =
      typeof saved.sort === "object" && saved.sort !== null
        ? (saved.sort as Record<string, unknown>)
        : {};
    return {
      browse: isShopBrowseId(saved.browse) ? saved.browse : defaults.browse,
      search: typeof saved.search === "string" ? saved.search : "",
      slot: typeof saved.slot === "string" ? saved.slot : "",
      subtype: typeof saved.subtype === "string" ? saved.subtype : "",
      affordable:
        typeof saved.affordable === "boolean" ? saved.affordable : true,
      proficient:
        typeof saved.proficient === "boolean" ? saved.proficient : true,
      advancedOpen:
        typeof saved.advancedOpen === "boolean" ? saved.advancedOpen : false,
      legacy: typeof saved.legacy === "string" ? saved.legacy : "",
      source: typeof saved.source === "string" ? saved.source : "",
      rarity: typeof saved.rarity === "string" ? saved.rarity : "",
      tier: typeof saved.tier === "string" ? saved.tier : "",
      sort: {
        column: isSortColumn(savedSort.column) ? savedSort.column : "name",
        direction: isSortDirection(savedSort.direction)
          ? savedSort.direction
          : "ascending",
      },
    };
  } catch {
    return defaults;
  }
}

export function writeShopSessionPreferences(
  preferences: ShopSessionPreferences,
  storage: Pick<Storage, "setItem"> | undefined = typeof window === "undefined"
    ? undefined
    : window.sessionStorage,
): void {
  if (storage === undefined) return;
  try {
    storage.setItem(SHOP_SESSION_KEY, JSON.stringify(preferences));
  } catch {
    // Shop preferences are deliberately best-effort session UI state.
  }
}

export function preferredShopBrowse(
  routeCategory: ShopBrowseId | "items" | "scrolls",
  storage?: Pick<Storage, "getItem">,
): ShopBrowseId {
  if (routeCategory === "scrolls") return "consumables";
  if (routeCategory !== "items") return routeCategory;
  return readShopSessionPreferences(storage).browse;
}

interface AcquisitionRequest {
  readonly entity: ContentEntity;
  readonly mode: AcquireMode;
}

export function retainedShopFilter(
  current: string,
  available: readonly string[],
  disabled: boolean,
): string {
  return disabled || (current !== "" && !available.includes(current))
    ? ""
    : current;
}

export function compatibleChoiceType(
  entity: ContentEntity,
  implementChoice: boolean,
): string {
  if (implementChoice) return "Superior";
  return shopSubtype(entity) ?? entity.type;
}

/**
 * The acquisition dialog's page sequence: each item-owned choice page (see
 * `itemChoicePages`) comes before a compatible-base-item choice — so the
 * properties that define what the character is buying are each settled one
 * at a time, before picking its physical form. A page is included only when
 * it has a genuine choice to make; any number of item-choice pages, and the
 * physical page, may be absent.
 */
export function acquisitionDialogPages(
  itemChoicePaths: readonly (readonly number[])[],
  physicalChoiceCount: number,
): readonly AcquisitionDialogPage[] {
  return [
    ...itemChoicePaths.map((slotPath): AcquisitionDialogPage => ({
      kind: "item-choice",
      slotPath,
    })),
    ...(physicalChoiceCount > 0
      ? [{ kind: "physical" } as const satisfies AcquisitionDialogPage]
      : []),
  ];
}

interface ShopWorkspaceProps {
  readonly browse: ShopBrowseId;
  readonly characterLevel: number;
  readonly entities: readonly ContentEntity[];
  readonly inventory: readonly BuildInventoryEntry[];
  readonly ownedDefinitions: readonly ContentEntity[];
  readonly walletCopper: number;
  readonly onInspect: (
    entity: ContentEntity,
    displayName: string,
    kindLabel?: string,
  ) => void;
  readonly onAcquire: (entry: BuildInventoryEntry, priceCopper: number) => void;
  readonly onBrowseChange: (browse: ShopBrowseId) => void;
  /** Lower-case content IDs the character already knows (learned or granted). */
  readonly knownDefinitionIds?: ReadonlySet<string>;
  /** Learns a ritual, formula or practice (buying one is learning it),
   *  paying `priceCopper` (0 when free: Learn free). */
  readonly onLearn?: (entity: ContentEntity, priceCopper: number) => void;
  /** Percent of market price the character pays for a ritual
   * (`ritualCostPercent` of its evaluated stats); 100 by default. */
  readonly ritualCostPercent?: number;
  /** The character's pack's `campaign.restrictedIds` (D116): never offered,
   *  for purchase or as an item's choice. */
  readonly restrictedIds?: readonly string[];
}

const PAGE_SIZE = 200;
const NO_KNOWN_IDS: ReadonlySet<string> = new Set();

function normalized(value: string | undefined): string {
  return value?.trim().toLocaleLowerCase() ?? "";
}

function legacyCategory(entity: ContentEntity): string {
  if (entity.type === "Ritual Scroll") return "Scrolls";
  if (entity.type === "Superior Implement") return "Superior Implements";
  if (entity.type === "Weapon") return "Weapons";
  if (entity.type === "Armor") return "Armor";
  const magicType = contentSpecificValue(entity, "Magic Item Type")?.trim();
  if (magicType === "Weapon") return "Magic Weapons";
  if (magicType === "Armor") return "Magic Armor";
  return magicType || entity.type;
}

const searchTexts = new WeakMap<
  ReadonlyMap<string, ContentEntity>,
  WeakMap<ContentEntity, string>
>();

/** What the Shop's search matches in a record, lower-cased: once per
 * (immutable) record and content, not on every keystroke. Its names, its
 * aliases and the names of the CountsAs* records it grants. */
function shopSearchText(
  entity: ContentEntity,
  byId: ReadonlyMap<string, ContentEntity>,
): string {
  let texts = searchTexts.get(byId);
  if (texts === undefined) {
    texts = new WeakMap();
    searchTexts.set(byId, texts);
  }
  let text = texts.get(entity);
  if (text === undefined) {
    text = [
      entity.name,
      ...(entity.aliases ?? []),
      ...countsAsSearchNames(entity, byId),
      shopDisplayName(entity),
      entity.type,
      shopSubtype(entity) ?? "",
      shopSlot(entity) ?? "",
      legacyCategory(entity),
    ]
      .join(" ")
      .toLocaleLowerCase();
    texts.set(entity, text);
  }
  return text;
}

function itemSource(entity: ContentEntity): string {
  return entity.source.trim();
}

function itemRarity(entity: ContentEntity): string {
  return contentSpecificValue(entity, "Rarity")?.trim() ?? "";
}

function itemTier(entity: ContentEntity): string {
  const level = shopItemLevel(entity);
  return level >= 21 ? "Epic" : level >= 11 ? "Paragon" : "Heroic";
}

function implementKind(entity: ContentEntity): string | undefined {
  if (shopBrowseCategory(entity) !== "implement-enchantments") return undefined;
  const authored =
    contentSpecificValue(entity, "Implement Type") ??
    contentSpecificValue(entity, "Group") ??
    contentSpecificValue(entity, "Magic Item Type");
  const kinds = (authored ?? "")
    .split(/\s*[,;]\s*/u)
    .map((value) => value.trim())
    .filter((value) => value !== "" && normalized(value) !== "implement");
  return kinds.length === 1 ? kinds[0] : undefined;
}

function physicalNouns(entity: ContentEntity): {
  readonly singular: string;
  readonly plural: string;
} {
  const category = shopBrowseCategory(entity);
  if (category === "weapon-enchantments")
    return { singular: "weapon", plural: "weapons" };
  if (normalized(contentSpecificValue(entity, "_IsEnchant")) === "shield")
    return { singular: "shield", plural: "shields" };
  if (category === "armor-enchantments")
    return { singular: "armor", plural: "armor" };
  const kind = implementKind(entity)?.toLocaleLowerCase();
  if (kind === "holy symbol")
    return { singular: "holy symbol", plural: "holy symbols" };
  if (kind !== undefined)
    return { singular: kind, plural: kind === "staff" ? "staffs" : `${kind}s` };
  return { singular: "implement", plural: "implements" };
}

function isImplementEnchantment(entity: ContentEntity): boolean {
  return shopBrowseCategory(entity) === "implement-enchantments";
}

function familyLevelLabel(
  family: MagicItemFamily,
  selected: ContentEntity,
): string {
  const level = contentSpecificValue(selected, "Level") ?? "—";
  return family.entities.some(
    (entity) => shopItemLevel(entity) > shopItemLevel(selected),
  )
    ? `${level}+`
    : level;
}

function ownedCount(
  entity: ContentEntity,
  inventory: readonly BuildInventoryEntry[],
): number {
  const id = entity.id.toLocaleLowerCase();
  return inventory.reduce(
    (count, entry) =>
      count + (inventoryDefinitionIds(entry).includes(id) ? entry.quantity : 0),
    0,
  );
}

export function ShopWorkspace({
  browse,
  characterLevel,
  entities,
  inventory,
  ownedDefinitions,
  walletCopper,
  onInspect,
  onAcquire,
  onBrowseChange,
  knownDefinitionIds = NO_KNOWN_IDS,
  onLearn,
  ritualCostPercent = 100,
  restrictedIds,
}: ShopWorkspaceProps) {
  const priceOf = (entity: ContentEntity) =>
    lootPriceCopper(entity, ritualCostPercent);
  const initialPreferences = useMemo(() => readShopSessionPreferences(), []);
  const categories = SHOP_BROWSE_CATEGORIES;
  const [search, setSearch] = useState(initialPreferences.search);
  const [slot, setSlot] = useState(initialPreferences.slot);
  const [subtype, setSubtype] = useState(initialPreferences.subtype);
  const [affordable, setAffordable] = useState(initialPreferences.affordable);
  const [proficient, setProficient] = useState(initialPreferences.proficient);
  // The catalog's own view (the editor's Shop tab view-state scope): the
  // filters above are this browser session's Shop preferences.
  const [inspectedEntityId, setInspectedEntityId] = useViewState<
    string | undefined
  >("inspected-entity", undefined);
  const [advancedOpen, setAdvancedOpen] = useState(
    initialPreferences.advancedOpen,
  );
  const [legacy, setLegacy] = useState(initialPreferences.legacy);
  const [source, setSource] = useState(initialPreferences.source);
  const [rarity, setRarity] = useState(initialPreferences.rarity);
  const [tier, setTier] = useState(initialPreferences.tier);
  const [sort, setSort] = useState<{
    readonly column: SortColumn;
    readonly direction: SortDirection;
  }>(initialPreferences.sort);
  const [offset, setOffset] = useViewState("page-offset", 0);
  const [expandedFamilies, setExpandedFamilies] = useViewState<
    ReadonlySet<string>
  >("families", () => new Set());
  const [collapsedCategories, setCollapsedCategories] = useViewState<
    ReadonlySet<ShopBrowseId>
  >("collapsed-bands", () => new Set());
  const [preferredVariants, setPreferredVariants] = useViewState<
    ReadonlyMap<string, string>
  >("variants", () => new Map());
  const tableScroll = useRef<HTMLDivElement>(null);
  useViewScroll(tableScroll, "scroll.table");
  const [acquisition, setAcquisition] = useState<AcquisitionRequest>();
  const [physicalSearch, setPhysicalSearch] = useState("");
  const [physicalSubtype, setPhysicalSubtype] = useState("");
  const [physicalSort, setPhysicalSort] = useState<{
    readonly column: PhysicalSortColumn;
    readonly direction: SortDirection;
  }>({ column: "name", direction: "ascending" });
  const [selectedPhysicalId, setSelectedPhysicalId] = useState("");
  const [itemChoiceSelections, setItemChoiceSelections] = useState<
    ReadonlyMap<string, string>
  >(new Map());
  const [dialogPageIndex, setDialogPageIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    writeShopSessionPreferences(
      {
        browse,
        search,
        slot,
        subtype,
        affordable,
        proficient,
        advancedOpen,
        legacy,
        source,
        rarity,
        tier,
        sort,
      },
      undefined,
    );
  }, [
    advancedOpen,
    affordable,
    browse,
    legacy,
    proficient,
    rarity,
    search,
    slot,
    sort,
    source,
    subtype,
    tier,
  ]);

  // What the character's campaign lets it acquire (D116). The Shop has no
  // "Show all", so restricted records are simply not listed.
  const offered = campaignOfferedEntities(entities, restrictedIds);
  const catalog = useMemo(
    () => shopCatalog(offered, categories),
    [categories, offered],
  );
  const byId = useMemo(
    () =>
      new Map(
        entities.map((entity) => [entity.id.toLocaleLowerCase(), entity]),
      ),
    [entities],
  );
  // A learning category lists rituals, formulas or practices: buying one
  // learns it (D114).
  const learning = isLearningBrowse(browse);
  const browseLabel =
    categories.find(({ id }) => id === browse)?.label ?? "Items";
  // Known records live in the build's known list (learned or granted), never
  // in inventory; a Ritual Scroll is an item, not a known record.
  const known = (entity: ContentEntity) =>
    isLearnedRecord(entity) &&
    knownDefinitionIds.has(entity.id.toLocaleLowerCase());
  const categoryRecords = useMemo(
    () =>
      catalog.filter(
        (entity) =>
          // "All items" is the item categories, not the learning ones.
          (browse === "all" && !isLearnedRecord(entity)) ||
          shopBrowseCategory(entity) === browse ||
          (browse === "implement-enchantments" &&
            shopAlsoImplementEnchantment(entity, catalog, entities)),
      ),
    [browse, catalog, entities],
  );
  const inherentBonuses = useMemo(
    () =>
      ownedDefinitions.some(
        ({ id }) =>
          id.toLocaleLowerCase() ===
          EXCEPTION_IDS.inherentBonuses.toLocaleLowerCase(),
      ),
    [ownedDefinitions],
  );
  const advancedRecords = useMemo(
    () =>
      categoryRecords.filter(
        (entity) =>
          (legacy === "" || legacyCategory(entity) === legacy) &&
          (source === "" || itemSource(entity) === source) &&
          (rarity === "" || itemRarity(entity) === rarity) &&
          (tier === "" || itemTier(entity) === tier),
      ),
    [categoryRecords, legacy, rarity, source, tier],
  );
  const searchRecords = useMemo(() => {
    const needle = normalized(search);
    return advancedRecords.filter((entity) => {
      if (needle !== "" && !shopSearchText(entity, byId).includes(needle))
        return false;
      const price = priceOf(entity);
      if (
        affordable &&
        itemCanBeBought(entity) &&
        price !== undefined &&
        price > walletCopper
      )
        return false;
      if (
        proficient &&
        itemProficiencyStatus(entity, ownedDefinitions) !== "proficient"
      )
        return false;
      return true;
    });
  }, [
    advancedRecords,
    affordable,
    byId,
    ownedDefinitions,
    ritualCostPercent,
    search,
    walletCopper,
  ]);
  const slots = useMemo(
    () =>
      [
        ...new Set(
          searchRecords
            .map(shopSlot)
            .filter((value): value is string => value !== undefined),
        ),
      ].sort(),
    [searchRecords],
  );
  const subtypes = useMemo(
    () =>
      [
        ...new Set(
          searchRecords
            .filter((entity) => slot === "" || shopSlot(entity) === slot)
            .map(shopSubtype)
            .filter((value): value is string => value !== undefined),
        ),
      ].sort(),
    [searchRecords, slot],
  );
  const filtered = useMemo(
    () =>
      searchRecords.filter(
        (entity) =>
          (slot === "" || shopSlot(entity) === slot) &&
          (subtype === "" || shopSubtype(entity) === subtype),
      ),
    [searchRecords, slot, subtype],
  );

  useEffect(() => {
    const next = retainedShopFilter(slot, slots, slots.length <= 1);
    if (next !== slot) {
      setSlot(next);
      setSubtype("");
      setOffset(0);
    }
  }, [slot, slots]);

  useEffect(() => {
    const next = retainedShopFilter(subtype, subtypes, subtypes.length <= 1);
    if (next !== subtype) {
      setSubtype(next);
      setOffset(0);
    }
  }, [subtype, subtypes]);

  const compare = (left: ContentEntity, right: ContentEntity) => {
    const value = (entity: ContentEntity): string | number => {
      if (sort.column === "name") return shopDisplayName(entity);
      if (sort.column === "level") return shopItemLevel(entity);
      if (sort.column === "price")
        return priceOf(entity) ?? Number.MAX_SAFE_INTEGER;
      return isLearnedRecord(entity)
        ? Number(known(entity))
        : ownedCount(entity, inventory);
    };
    const leftValue = value(left);
    const rightValue = value(right);
    const result =
      typeof leftValue === "string"
        ? leftValue.localeCompare(String(rightValue))
        : leftValue - Number(rightValue);
    return sort.direction === "ascending" ? result : -result;
  };

  const rows = useMemo(() => {
    const families = groupMagicItemFamilies(filtered, catalog);
    return families
      .map((family) => {
        const preferred = preferredVariants.get(family.key);
        const selected =
          family.entities.find(({ id }) => id === preferred) ??
          recommendedMagicItemVariant(family, characterLevel);
        return { family, selected };
      })
      .sort((left, right) => compare(left.selected, right.selected));
  }, [
    catalog,
    characterLevel,
    filtered,
    preferredVariants,
    ritualCostPercent,
    sort,
  ]);
  const pageRows = rows.slice(offset, offset + PAGE_SIZE);

  const selectSort = (column: SortColumn) => {
    setSort((current) => ({
      column,
      direction:
        current.column === column && current.direction === "ascending"
          ? "descending"
          : "ascending",
    }));
    setOffset(0);
  };

  const selectPhysicalSort = (column: PhysicalSortColumn) => {
    setPhysicalSort((current) => ({
      column,
      direction:
        current.column === column && current.direction === "ascending"
          ? "descending"
          : "ascending",
    }));
  };

  const beginAcquire = (entity: ContentEntity, acquireMode: AcquireMode) => {
    // A learned record has no physical form or item choices to settle.
    if (isLearnedRecord(entity)) {
      onLearn?.(entity, acquireMode === "buy" ? (priceOf(entity) ?? 0) : 0);
      return;
    }
    const compatible = compatibleBaseItems(entity, catalog, entities);
    const hasStandardImplement = isImplementEnchantment(entity);
    const physicalChoiceCount =
      compatible.length + (hasStandardImplement ? 1 : 0);
    const requiredItemChoices = itemChoiceSlots(entity);
    if (physicalChoiceCount <= 1 && requiredItemChoices.length === 0) {
      const physical = compatible[0];
      onAcquire(
        inventoryEntryForEntity(entity, characterLevel, physical),
        acquireMode === "buy" ? (priceOf(entity) ?? 0) : 0,
      );
      return;
    }
    setAcquisition({ entity, mode: acquireMode });
    setPhysicalSearch("");
    setPhysicalSubtype("");
    setPhysicalSort({ column: "name", direction: "ascending" });
    setSelectedPhysicalId(
      hasStandardImplement ? "standard" : (compatible[0]?.id ?? ""),
    );
    setItemChoiceSelections(new Map());
    setDialogPageIndex(0);
    requestAnimationFrame(() => dialogRef.current?.showModal());
  };

  const physicalChoices = acquisition
    ? compatibleBaseItems(acquisition.entity, catalog, entities)
    : [];
  const nouns = acquisition ? physicalNouns(acquisition.entity) : undefined;
  const standardImplement =
    acquisition && isImplementEnchantment(acquisition.entity);
  const visiblePhysicalChoices = physicalChoices
    .filter(
      (entity) =>
        (physicalSearch === "" ||
          entity.name
            .toLocaleLowerCase()
            .includes(physicalSearch.toLocaleLowerCase())) &&
        (physicalSubtype === "" || shopSubtype(entity) === physicalSubtype),
    )
    .sort((left, right) => {
      const key = (entity: ContentEntity) =>
        physicalSort.column === "name"
          ? entity.name
          : compatibleChoiceType(entity, standardImplement === true);
      const order = key(left).localeCompare(key(right));
      return physicalSort.direction === "ascending" ? order : -order;
    });
  const physicalSubtypes = [
    ...new Set(
      physicalChoices
        .map(shopSubtype)
        .filter((value): value is string => value !== undefined),
    ),
  ].sort();
  const itemChoicePageInfos = acquisition
    ? itemChoicePages(
        acquisition.entity,
        offered,
        characterLevel,
        itemChoiceSelections,
      )
    : [];
  const physicalNeeded = physicalChoices.length + (standardImplement ? 1 : 0);
  const dialogPages = acquisitionDialogPages(
    itemChoicePageInfos.map((info) => info.path),
    physicalNeeded,
  );
  const currentDialogPage = dialogPages[dialogPageIndex] ?? dialogPages[0];
  const currentItemChoicePage =
    currentDialogPage?.kind === "item-choice"
      ? itemChoicePageInfos.find(
          (info) =>
            itemChoicePathKey(info.path) ===
            itemChoicePathKey(currentDialogPage.slotPath),
        )
      : undefined;
  const currentItemChoiceCandidates = currentItemChoicePage?.candidates ?? [];
  const currentItemChoiceIsComplex = isComplexItemChoice(
    currentItemChoiceCandidates,
  );
  const currentItemChoiceComplete =
    currentDialogPage?.kind === "item-choice" &&
    itemChoiceSelections.has(itemChoicePathKey(currentDialogPage.slotPath));
  const allItemChoicesComplete = itemChoicePageInfos.every((info) =>
    itemChoiceSelections.has(itemChoicePathKey(info.path)),
  );
  const physicalChoiceComplete =
    physicalNeeded === 0 || selectedPhysicalId !== "";
  const onLastDialogPage = dialogPageIndex >= dialogPages.length - 1;
  const resolvedItemChoiceChildren: readonly BuildOccurrence[] =
    acquisition === undefined
      ? []
      : resolveItemChoiceOccurrences(
          acquisition.entity,
          offered,
          characterLevel,
          itemChoiceSelections,
        );
  const previewPhysical =
    physicalNeeded === 0 || selectedPhysicalId === "standard"
      ? undefined
      : physicalChoices.find(({ id }) => id === selectedPhysicalId);
  const previewName =
    acquisition === undefined
      ? ""
      : inventoryDisplayName(
          inventoryEntryForEntity(
            acquisition.entity,
            characterLevel,
            previewPhysical,
            resolvedItemChoiceChildren,
          ),
          byId,
        );
  const genericPreviewName =
    acquisition === undefined
      ? ""
      : inventoryDisplayName(
          inventoryEntryForEntity(
            acquisition.entity,
            characterLevel,
            undefined,
            resolvedItemChoiceChildren,
          ),
          byId,
        );
  const currentItemChoiceHeading =
    currentItemChoicePage === undefined
      ? undefined
      : itemChoiceHeading(
          currentItemChoicePage.slot,
          currentItemChoicePage.candidates,
        );

  const renderRow = (
    entity: ContentEntity,
    family: MagicItemFamily,
    options: {
      readonly child?: boolean;
      readonly disclosure?: boolean;
      readonly levelPlus?: boolean;
    },
  ) => {
    const displayName = shopDisplayName(entity);
    const price = priceOf(entity);
    const purchased = itemCanBeBought(entity);
    const canAfford = price !== undefined && price <= walletCopper;
    const learned = isLearnedRecord(entity);
    const blocked = learned
      ? undefined
      : shopAcquireBlockedReason(entity, catalog, entities, {
          inherentBonuses,
        });
    const isKnown = known(entity);
    const proficiency = itemProficiencyStatus(entity, ownedDefinitions);
    const showIndent = options.disclosure || browse === "all";
    const inspect = () => {
      setInspectedEntityId(entity.id);
      const kind = implementKind(entity);
      onInspect(
        entity,
        displayName,
        kind === undefined ? undefined : `Implement Enchantment (${kind})`,
      );
      setPreferredVariants((current) =>
        new Map(current).set(family.key, entity.id),
      );
    };
    return (
      // Clicking anywhere in the row inspects the item; the row's own
      // controls (buy, give, variants, the name button) keep their actions.
      <tr
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("button, input, select, a, label") !== null
          )
            return;
          inspect();
        }}
        className={
          [
            "table-clickable-row",
            options.child ? "shop-family-child" : undefined,
            inspectedEntityId === entity.id ? "is-selected" : undefined,
          ]
            .filter(Boolean)
            .join(" ") || undefined
        }
        aria-selected={inspectedEntityId === entity.id || undefined}
        key={entity.id}
      >
        <th scope="row">
          <div
            className={
              showIndent
                ? "shop-item-identity"
                : "shop-item-identity shop-item-identity--flush"
            }
          >
            {options.disclosure ? (
              <button
                type="button"
                className="shop-family-toggle"
                aria-label={`${expandedFamilies.has(family.key) ? "Collapse" : "Expand"} ${displayName} variants`}
                aria-expanded={expandedFamilies.has(family.key)}
                onClick={() =>
                  setExpandedFamilies((current) => {
                    const next = new Set(current);
                    if (next.has(family.key)) next.delete(family.key);
                    else next.add(family.key);
                    return next;
                  })
                }
              >
                <Icon name="chevron" />
              </button>
            ) : showIndent ? (
              <span className="shop-family-indent" />
            ) : null}
            <span className="shop-item-icon item-icon item-icon--dense">
              <Icon name={canonicalItemIcon(entity)} />
              {proficiency === "unverified" ? (
                <span
                  className="shop-proficiency-badge"
                  role="img"
                  aria-label="Not proficient"
                  title="Not proficient"
                >
                  <Icon name="warning" />
                </span>
              ) : null}
            </span>
            <button
              type="button"
              className="table-inspect-button"
              onClick={inspect}
            >
              <span>{displayName}</span>
            </button>
          </div>
        </th>
        <td>
          {options.levelPlus
            ? familyLevelLabel(family, entity)
            : (contentSpecificValue(entity, "Level") ?? "—")}
        </td>
        <td>{formatCopperPrice(price)}</td>
        <td>
          {isKnown
            ? "Known"
            : learned
              ? "—"
              : ownedCount(entity, inventory) || "—"}
        </td>
        <td>
          <div className="shop-row-actions">
            <span
              title={
                blocked ??
                (!purchased
                  ? "This item cannot be purchased."
                  : !canAfford
                    ? "Insufficient funds"
                    : undefined)
              }
            >
              <button
                className="button-icon"
                type="button"
                aria-label={`Buy ${displayName}`}
                title={
                  blocked ??
                  (!purchased ? "This item cannot be purchased." : "Buy")
                }
                disabled={
                  blocked !== undefined || !purchased || !canAfford || isKnown
                }
                onClick={() => beginAcquire(entity, "buy")}
              >
                <Icon name="shopping-cart" />
              </button>
            </span>
            <span title={blocked}>
              <button
                className="button-icon"
                type="button"
                aria-label={
                  learned ? `Learn ${displayName} free` : `Give ${displayName}`
                }
                title={blocked ?? (learned ? "Learn free" : "Give")}
                disabled={blocked !== undefined || isKnown}
                onClick={() => beginAcquire(entity, "give")}
              >
                <Icon name="gift" />
              </button>
            </span>
          </div>
        </td>
      </tr>
    );
  };

  const legacyValues = [...new Set(categoryRecords.map(legacyCategory))].sort();
  const sources = [
    ...new Set(categoryRecords.map(itemSource).filter(Boolean)),
  ].sort();
  const rarities = [
    ...new Set(categoryRecords.map(itemRarity).filter(Boolean)),
  ].sort();

  return (
    <>
      <div className="shop-toolbar">
        {/* Each dropdown carries its name inside its own frame, so a chosen
            value ("Head") still says what it filters by. */}
        <label className="inline-field">
          <span className="inline-field-label">Type</span>
          <select
            value={browse}
            onChange={(event) => {
              onBrowseChange(event.currentTarget.value as ShopBrowseId);
              setOffset(0);
            }}
          >
            {ITEM_BROWSE_CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
            {/* Learned, not held: listed after the items (D114). */}
            {LEARNING_BROWSE_CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </label>
        <label className="inline-field">
          <span className="inline-field-label">Slot</span>
          <select
            disabled={slots.length <= 1}
            value={slot}
            onChange={(event) => {
              setSlot(event.currentTarget.value);
              setSubtype("");
              setOffset(0);
            }}
          >
            {slots.length <= 1 ? (
              <option>—</option>
            ) : (
              <>
                <option value="">All slots</option>
                {slots.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </>
            )}
          </select>
        </label>
        <label className="inline-field">
          <span className="inline-field-label">Subtype</span>
          <select
            disabled={subtypes.length <= 1}
            value={subtype}
            onChange={(event) => {
              setSubtype(event.currentTarget.value);
              setOffset(0);
            }}
          >
            {subtypes.length <= 1 ? (
              <option>—</option>
            ) : (
              <>
                <option value="">All subtypes</option>
                {subtypes.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </>
            )}
          </select>
        </label>
        <div className="shop-result-tools">
          <label className="shop-search">
            <span className="visually-hidden">Search</span>
            <Icon name="search" />
            <input
              type="search"
              value={search}
              placeholder={
                learning
                  ? `Search ${browseLabel.toLocaleLowerCase()}…`
                  : "Search all items…"
              }
              onChange={(event) => {
                setSearch(event.currentTarget.value);
                setOffset(0);
              }}
            />
          </label>
          <button
            className="shop-filter-chip"
            type="button"
            aria-pressed={affordable}
            onClick={() => setAffordable((value) => !value)}
          >
            <Icon name="affordable" /> Affordable
          </button>
          <button
            className="shop-filter-chip"
            type="button"
            aria-pressed={proficient}
            onClick={() => setProficient((value) => !value)}
          >
            <Icon name="proficient" /> Proficient
          </button>
          <button
            className="shop-filter-button"
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((value) => !value)}
          >
            <Icon name="filter" /> Filters
          </button>
        </div>
        {advancedOpen ? (
          <div className="shop-advanced-filters">
            <label>
              Legacy category
              <select
                value={legacy}
                onChange={(event) => setLegacy(event.currentTarget.value)}
              >
                <option value="">All legacy categories</option>
                {legacyValues.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Source
              <select
                value={source}
                onChange={(event) => setSource(event.currentTarget.value)}
              >
                <option value="">All sources</option>
                {sources.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Rarity
              <select
                value={rarity}
                onChange={(event) => setRarity(event.currentTarget.value)}
              >
                <option value="">All rarities</option>
                {rarities.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Tier
              <select
                value={tier}
                onChange={(event) => setTier(event.currentTarget.value)}
              >
                <option value="">All tiers</option>
                <option>Heroic</option>
                <option>Paragon</option>
                <option>Epic</option>
              </select>
            </label>
          </div>
        ) : null}
      </div>

      <div
        className="equipment-table-scroll shop-table-scroll"
        ref={tableScroll}
      >
        <table className="shop-table">
          <thead>
            <tr>
              {(["name", "level", "price", "owned"] as const).map((column) => (
                <th
                  key={column}
                  aria-sort={sort.column === column ? sort.direction : "none"}
                >
                  <button
                    type="button"
                    className="selection-sort-button"
                    onClick={() => selectSort(column)}
                  >
                    {column === "name"
                      ? "Name"
                      : column[0]!.toUpperCase() + column.slice(1)}
                    <Icon name="chevron" />
                  </button>
                </th>
              ))}
              <th>
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          {pageRows.length === 0 ? (
            <tbody>
              <tr className="shop-empty-row">
                <td colSpan={5} className="shop-empty">
                  {learning
                    ? `No ${browseLabel.toLocaleLowerCase()} match these filters.`
                    : "No items match these filters."}
                </td>
              </tr>
            </tbody>
          ) : null}
          {categories
            .filter(({ id }) => id !== "all")
            .map((category) => {
              const categoryRows =
                browse === "all"
                  ? pageRows.filter(
                      ({ selected }) =>
                        shopBrowseCategory(selected) === category.id,
                    )
                  : category.id === browse
                    ? pageRows
                    : [];
              if (categoryRows.length === 0) return null;
              return (
                <Fragment key={category.id}>
                  {browse === "all" ? (
                    <tbody>
                      <tr className="shop-category-row table-section-row table-section-row--dense">
                        <th colSpan={5}>
                          <button
                            className="table-section-toggle"
                            type="button"
                            aria-expanded={
                              !collapsedCategories.has(category.id)
                            }
                            onClick={() =>
                              setCollapsedCategories((current) => {
                                const next = new Set(current);
                                if (next.has(category.id))
                                  next.delete(category.id);
                                else next.add(category.id);
                                return next;
                              })
                            }
                          >
                            <Icon name="chevron" />
                            <span>{category.label}</span>
                            <small className="table-section-count">
                              {categoryRows.length}
                            </small>
                          </button>
                        </th>
                      </tr>
                    </tbody>
                  ) : null}
                  <tbody>
                    {browse === "all" && collapsedCategories.has(category.id)
                      ? null
                      : categoryRows.flatMap(({ family, selected }) => {
                          const expanded =
                            family.entities.length > 1 &&
                            expandedFamilies.has(family.key);
                          if (!expanded)
                            return [
                              renderRow(selected, family, {
                                disclosure: family.entities.length > 1,
                                levelPlus: family.entities.length > 1,
                              }),
                            ];
                          return [...family.entities]
                            .sort(
                              (left, right) =>
                                shopItemLevel(left) - shopItemLevel(right) ||
                                left.name.localeCompare(right.name) ||
                                left.id.localeCompare(right.id),
                            )
                            .map((entity, index) =>
                              renderRow(entity, family, {
                                disclosure: index === 0,
                                child: index > 0,
                              }),
                            );
                        })}
                  </tbody>
                </Fragment>
              );
            })}
        </table>
      </div>
      <div className="equipment-pagination">
        <button
          type="button"
          disabled={offset === 0}
          onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
        >
          Previous
        </button>
        <span>
          {rows.length === 0
            ? "0 results"
            : `${offset + 1}–${Math.min(offset + PAGE_SIZE, rows.length)} of ${rows.length.toLocaleString()}`}
        </span>
        <button
          type="button"
          disabled={offset + PAGE_SIZE >= rows.length}
          onClick={() => setOffset(offset + PAGE_SIZE)}
        >
          Next
        </button>
      </div>

      <dialog
        className={`shop-physical-dialog dialog-shell dialog-shell--wide${
          currentDialogPage?.kind === "item-choice" &&
          currentItemChoiceIsComplex
            ? " shop-physical-dialog--detail"
            : ""
        }`}
        ref={dialogRef}
        onClose={() => setAcquisition(undefined)}
      >
        {acquisition && nouns ? (
          <form
            method="dialog"
            onSubmit={(event) => {
              event.preventDefault();
              if (!onLastDialogPage) {
                if (
                  (currentDialogPage?.kind === "item-choice" &&
                    currentItemChoiceComplete) ||
                  (currentDialogPage?.kind === "physical" &&
                    physicalChoiceComplete)
                )
                  setDialogPageIndex((index) => index + 1);
                return;
              }
              if (
                physicalNeeded > 0 &&
                selectedPhysicalId !== "standard" &&
                previewPhysical === undefined
              )
                return;
              if (!allItemChoicesComplete) return;
              onAcquire(
                inventoryEntryForEntity(
                  acquisition.entity,
                  characterLevel,
                  previewPhysical,
                  resolvedItemChoiceChildren,
                ),
                acquisition.mode === "buy"
                  ? (priceOf(acquisition.entity) ?? 0)
                  : 0,
              );
              dialogRef.current?.close();
            }}
          >
            <header>
              <div>
                <h2>
                  {currentDialogPage?.kind === "item-choice"
                    ? (currentItemChoiceHeading ?? "Choose its properties")
                    : `Choose base ${itemKindLabel(acquisition.entity).toLocaleLowerCase()} type`}
                </h2>
              </div>
              <button
                aria-label="Close"
                className="button-icon dialog-close"
                title="Close"
                type="button"
                onClick={() => dialogRef.current?.close()}
              >
                <Icon name="remove" />
              </button>
            </header>
            <div className="shop-physical-dialog-body">
              {physicalNeeded === 0 ||
              currentDialogPage?.kind !== "physical" ? null : (
                <>
                  <div className="shop-physical-tools">
                    <label>
                      Search
                      <input
                        type="search"
                        placeholder={`Search compatible ${nouns.plural}…`}
                        value={physicalSearch}
                        onChange={(event) =>
                          setPhysicalSearch(event.currentTarget.value)
                        }
                      />
                    </label>
                    <label>
                      Subtype
                      <select
                        value={physicalSubtype}
                        onChange={(event) =>
                          setPhysicalSubtype(event.currentTarget.value)
                        }
                      >
                        <option value="">All subtypes</option>
                        {physicalSubtypes.map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div
                    className="shop-physical-list"
                    role="radiogroup"
                    aria-label={`Compatible ${nouns.plural}`}
                  >
                    <div className="shop-physical-list-heading">
                      <span
                        data-sort-active={
                          physicalSort.column === "name"
                            ? physicalSort.direction
                            : undefined
                        }
                      >
                        <button
                          type="button"
                          className="selection-sort-button"
                          onClick={() => selectPhysicalSort("name")}
                        >
                          {nouns.singular[0]!.toLocaleUpperCase() +
                            nouns.singular.slice(1)}
                          <Icon name="chevron" />
                        </button>
                      </span>
                      <span
                        data-sort-active={
                          physicalSort.column === "type"
                            ? physicalSort.direction
                            : undefined
                        }
                      >
                        <button
                          type="button"
                          className="selection-sort-button"
                          onClick={() => selectPhysicalSort("type")}
                        >
                          Type
                          <Icon name="chevron" />
                        </button>
                      </span>
                    </div>
                    {standardImplement ? (
                      <label>
                        <input
                          type="radio"
                          name="physical-item"
                          value="standard"
                          checked={selectedPhysicalId === "standard"}
                          onChange={() => setSelectedPhysicalId("standard")}
                        />
                        <span className="shop-physical-choice">
                          <span className="shop-item-icon item-icon item-icon--dense">
                            <Icon
                              name={canonicalItemIcon(acquisition.entity)}
                            />
                          </span>
                          <strong>
                            {implementKind(acquisition.entity) ??
                              "Standard implement"}
                          </strong>
                          <small>Standard</small>
                        </span>
                      </label>
                    ) : null}
                    {visiblePhysicalChoices.map((entity) => (
                      <label key={entity.id}>
                        <input
                          type="radio"
                          name="physical-item"
                          value={entity.id}
                          checked={selectedPhysicalId === entity.id}
                          onChange={() => setSelectedPhysicalId(entity.id)}
                        />
                        <span className="shop-physical-choice">
                          <span className="shop-item-icon item-icon item-icon--dense">
                            <Icon name={canonicalItemIcon(entity)} />
                            {itemProficiencyStatus(entity, ownedDefinitions) ===
                            "unverified" ? (
                              <span
                                className="shop-proficiency-badge"
                                role="img"
                                aria-label="Not proficient"
                                title="Not proficient"
                              >
                                <Icon name="warning" />
                              </span>
                            ) : null}
                          </span>
                          <strong>{entity.name}</strong>
                          <small>
                            {compatibleChoiceType(
                              entity,
                              standardImplement === true,
                            )}
                          </small>
                        </span>
                      </label>
                    ))}
                  </div>
                </>
              )}
              {currentDialogPage?.kind !== "item-choice" ||
              currentItemChoicePage === undefined ? null : (
                <ItemChoicePicker
                  page={currentItemChoicePage}
                  selections={itemChoiceSelections}
                  onChange={setItemChoiceSelections}
                />
              )}
            </div>
            <footer>
              <dl className="shop-physical-summary dialog-footer-start">
                <div>
                  <dt>Resulting item</dt>
                  <dd>
                    {currentDialogPage?.kind === "item-choice"
                      ? genericPreviewName
                      : physicalNeeded > 0 && selectedPhysicalId === ""
                        ? `Choose a ${nouns.singular}`
                        : previewName}
                  </dd>
                </div>
                <div>
                  <dt>Price</dt>
                  <dd>
                    {acquisition.mode === "give"
                      ? "Free"
                      : formatCopperPrice(priceOf(acquisition.entity))}
                  </dd>
                </div>
              </dl>
              <button type="button" onClick={() => dialogRef.current?.close()}>
                Cancel
              </button>
              {dialogPageIndex === 0 ? null : (
                <button
                  type="button"
                  onClick={() =>
                    setDialogPageIndex((index) => Math.max(0, index - 1))
                  }
                >
                  Back
                </button>
              )}
              <button
                className="dialog-primary button-primary"
                type="submit"
                disabled={
                  onLastDialogPage
                    ? (physicalNeeded > 0 && selectedPhysicalId === "") ||
                      !allItemChoicesComplete
                    : (currentDialogPage?.kind === "item-choice" &&
                        !currentItemChoiceComplete) ||
                      (currentDialogPage?.kind === "physical" &&
                        !physicalChoiceComplete)
                }
              >
                {onLastDialogPage
                  ? currentDialogPage?.kind === "physical"
                    ? "Confirm"
                    : acquisition.mode === "buy"
                      ? "Buy"
                      : "Give"
                  : "Next"}
              </button>
            </footer>
          </form>
        ) : null}
      </dialog>
    </>
  );
}
