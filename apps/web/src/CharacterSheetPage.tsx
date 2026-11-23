import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import { CampaignRepository, CharacterRepository } from "@4ecb/browser-storage";
import {
  characterDisplayName,
  normalizeSheetLayout,
  withSheetCardOrder,
  withSheetCardsShown,
  withSheetReminderShown,
  withSheetSectionCopies,
  withSheetSectionOrder,
  withSheetSectionShown,
  type CharacterPortrait,
  type CharacterRecord,
  type SheetLayout,
  type SheetCopyableSectionId,
  type SheetSectionId,
} from "@4ecb/character-domain";
import type { CampaignDocument, ContentPackManifest } from "@4ecb/content-pack";
import { appContentRuntime, type RulesRuntimeClient } from "./app-runtime";
import {
  boundContentMessage,
  boundContentSettingsLabel,
  boundContentReport,
  ensureBoundProfilePack,
  type BoundProfileRestoreOutcome,
} from "./bound-content";
import {
  projectBuildForEvaluation,
  type EvaluatedCharacter,
} from "@4ecb/rules-engine";
import {
  applySheetLayout,
  buildEvaluatedSheetModel,
  buildSheetModel,
  featureChoiceText,
  isSheetPlayCard,
  deckPowerCards,
  sheetCardDeck,
  sheetCompanionCardKeyBase,
  sheetLayoutCardKey,
  sheetLayoutCardKeys,
  type CharacterSheetModel,
  type SheetCard,
  type SheetDeckCard,
  type SheetLayoutCard,
  type SheetValue,
} from "@4ecb/sheet-model";

import { contentProfileMatchesRevision } from "./profile-migration";
import { loadCharacter, persistCharacterDraft } from "./character-drafts";
import { DotList } from "./DotList";
import { Icon } from "./Icon";
import type { PaperSize } from "./paper-size";
import { PortraitImage } from "./PortraitEditor";
import { characterEditorHash, settingsHash } from "./routes";
import { inventoryCategory } from "./equipment-ui";
import { PrintCharacterCard, PrintSkillsCard } from "./PrintPlayCards";
import { AssociateCard } from "./AssociateCard";
import { BeastCompanionCard } from "./BeastCompanionCard";
import { CreatureCard } from "./CreatureCard";
import { FamiliarCard } from "./FamiliarCard";
import { ItemCard } from "./ItemCard";
import { printItemPresentation } from "./print-item-presentation";
import { ItemSetCard } from "./ItemSetCard";
import { LoadingScreen } from "./LoadingScreen";
import { loadingStepDetail, useLoadingProgress } from "./use-loading-progress";
import { PowerCard } from "./PowerCard";
import { cardTextPresentation } from "./BuilderCards";
import { preferredPrintCardTextSize } from "./print-card-fit";
import { printWithFileName } from "./print-file-name";
import { SheetOverview } from "./SheetOverview";
import { SheetSectionsMenu } from "./SheetSectionsMenu";
import { SegmentedControl } from "./SegmentedControl";
import { movedBefore, SheetEditTarget, usePrinting } from "./SheetEditTarget";
import { sheetCardLabel } from "./sheet-edit-labels";

const characters = new CharacterRepository();

/** Whether the printed sheet follows the compact ability-value display
 *  preference ("2d6 + CHA (4)"); off, it keeps the legacy wording
 *  ("2d6 + your Charisma modifier (+4)"). */
const PRINT_COMPACT_ABILITY_VALUES = true;

/** Each holding's `showPowerCard` flag: whether it prints an item card. */
const holdingCardFlags = (record: CharacterRecord | undefined) =>
  new Map(
    (record?.build.inventory ?? []).map((entry) => [
      entry.id,
      entry.showPowerCard !== false,
    ]),
  );

function ValueList({
  values,
  className = "",
}: {
  readonly values: readonly SheetValue[];
  readonly className?: string;
}) {
  return (
    <dl className={`sheet-values ${className}`}>
      {values.map((entry) => (
        <div key={entry.label}>
          <dt>{entry.label}</dt>
          <dd>{entry.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function PrintCard({
  card,
  model,
  name,
  portrait,
  characterLevel,
}: {
  readonly card: SheetDeckCard;
  readonly model: CharacterSheetModel;
  readonly name: string;
  readonly portrait: CharacterPortrait | undefined;
  readonly characterLevel: number;
}) {
  if (isSheetPlayCard(card))
    return card.kind === "play-character" ? (
      <PrintCharacterCard model={model} name={name} portrait={portrait} />
    ) : (
      <PrintSkillsCard model={model} />
    );
  if (card.kind === "beast") return <BeastCompanionCard card={card} />;
  if (card.kind === "familiar") return <FamiliarCard card={card} />;
  if (card.kind === "associate") return <AssociateCard card={card} />;
  if (card.kind === "creature") return <CreatureCard card={card} />;
  if (card.kind === "item-set") return <ItemSetCard card={card} />;
  return card.kind === "power" ? (
    <PowerCard card={card} characterLevel={characterLevel} />
  ) : (
    <ItemCard card={card} />
  );
}

function chunks<Value>(values: readonly Value[], size: number): Value[][] {
  const result: Value[][] = [];
  for (let index = 0; index < values.length; index += size)
    result.push(values.slice(index, index + size));
  return result;
}

export function CharacterSheetPage({
  characterId,
  manifests,
  printOnReady = false,
  openPrintPreview = false,
  resolveAbilityChoices = true,
  proficientEquipmentOnly = true,
  abbreviateAbilityValues = true,
  printCardTextSize = 8,
  countCoinWeight = true,
  mergeFunds = true,
  hideInapplicableItemProperties = true,
  paper = "letter",
  sheetEditing = false,
  onSheetModeChange,
  onBack,
  backLabel = "Return to builder",
}: {
  readonly characterId: string;
  readonly manifests: readonly ContentPackManifest[];
  readonly printOnReady?: boolean;
  readonly openPrintPreview?: boolean;
  readonly resolveAbilityChoices?: boolean;
  readonly proficientEquipmentOnly?: boolean;
  readonly abbreviateAbilityValues?: boolean;
  readonly printCardTextSize?: number;
  readonly countCoinWeight?: boolean;
  /** One Funds wallet on the Equipment page (the app-wide setting). */
  readonly mergeFunds?: boolean;
  /** Leave item properties the character can't use off the cards. */
  readonly hideInapplicableItemProperties?: boolean;
  /** The app-wide paper size (a preference, not per-character data). */
  readonly paper?: PaperSize;
  /** The print preview's Edit mode (`?preview=1&edit=1`, D099). */
  readonly sheetEditing?: boolean;
  readonly onSheetModeChange?: (editing: boolean) => void;
  /** The toolbar Back: the app returns to this character's builder (a real
   *  Back when the builder is the previous entry). */
  readonly onBack?: () => void;
  /** Back's tooltip and accessible name, naming where it leads
   *  (`sheetBackLabel`); opened directly, this character's builder. */
  readonly backLabel?: string;
}) {
  const [showPrintPreview, setShowPrintPreview] = useState(openPrintPreview);
  useEffect(() => {
    setShowPrintPreview(openPrintPreview);
  }, [characterId, openPrintPreview]);
  const [character, setCharacter] = useState<CharacterRecord>();
  const [content, setContent] =
    useState<Awaited<ReturnType<typeof appContentRuntime.getPack>>>();
  const [error, setError] = useState<string>();
  const [evaluationError, setEvaluationError] = useState<string>();
  const [evaluation, setEvaluation] = useState<EvaluatedCharacter>();
  const [evaluating, setEvaluating] = useState(false);
  const [contentLoaded, setContentLoaded] = useState(false);
  // Whether a bound profile made in another browser was recomposed here,
  // and the installed revisions of the character's campaign, to say what
  // is missing when the content isn't here.
  const [boundProfileRestore, setBoundProfileRestore] =
    useState<BoundProfileRestoreOutcome>();
  const [campaignRevisions, setCampaignRevisions] = useState<
    readonly CampaignDocument[]
  >([]);
  // Latched once the first sheet is ready, so settings changes that
  // re-evaluate keep the sheet on screen instead of reopening the loader.
  const [initialLoadSettled, setInitialLoadSettled] = useState(false);
  const [rulesClient, setRulesClient] = useState<RulesRuntimeClient>();
  const printRequested = useRef(false);
  // Sheet presentation lives apart from `character`, so changing it never
  // re-evaluates the character or rebuilds the sheet model (D099).
  const [sheetLayout, setSheetLayout] = useState<SheetLayout>();
  const [itemCardsShown, setItemCardsShown] = useState<
    ReadonlyMap<string, boolean>
  >(() => new Map());
  const printing = usePrinting();
  const [saveError, setSaveError] = useState<string>();
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const latestPresentation = useRef({ sheetLayout, itemCardsShown });
  latestPresentation.current = { sheetLayout, itemCardsShown };
  useEffect(() => {
    setError(undefined);
    setSheetLayout(undefined);
    setItemCardsShown(new Map());
    setSaveError(undefined);
    setInitialLoadSettled(false);
    setCharacter(undefined);
    setContent(undefined);
    setEvaluation(undefined);
    setEvaluationError(undefined);
    setContentLoaded(false);
    setBoundProfileRestore(undefined);
    setCampaignRevisions([]);
    void (async () => {
      try {
        const loaded = await loadCharacter(characters, characterId);
        setCharacter(loaded);
        setSheetLayout(normalizeSheetLayout(loaded?.sheetLayout));
        setItemCardsShown(holdingCardFlags(loaded));
        const binding = loaded?.profileBinding;
        if (binding !== undefined) {
          // A character made in another browser: its composed profile is
          // recomposed here from the installed layers (digest-checked).
          setBoundProfileRestore(
            await ensureBoundProfilePack(binding).catch(
              (): BoundProfileRestoreOutcome => "unavailable",
            ),
          );
          if (binding.campaign !== undefined)
            setCampaignRevisions(
              await new CampaignRepository()
                .revisions(binding.campaign.campaignId)
                .catch(() => []),
            );
          setContent(await appContentRuntime.getPack(binding.packId));
        }
      } catch (reason: unknown) {
        setError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        setContentLoaded(true);
      }
    })();
  }, [characterId]);
  useEffect(() => {
    printRequested.current = false;
  }, [characterId, printOnReady]);
  const exactProfile = contentProfileMatchesRevision(
    character?.profileBinding,
    content?.manifest,
  );
  useEffect(() => {
    if (character === undefined || content === undefined || !exactProfile)
      return;
    let cancelled = false;
    setEvaluating(true);
    setEvaluation(undefined);
    setEvaluationError(undefined);
    void appContentRuntime
      .getRulesClient(
        content.manifest.packId,
        character.profileBinding?.contentDigest,
      )
      .then((client) => {
        if (!cancelled) setRulesClient(client);
        return client.evaluate({
          ...projectBuildForEvaluation(character.build, content.entities),
          // Sheets consume calculated powers, but never selectable choice
          // catalogs. Keep powers at their compatibility-default `true`.
          candidateDetailLevels: [],
        });
      })
      .then((result) => {
        if (cancelled) return;
        if (!result.converged) {
          setEvaluationError(
            "The rules engine did not converge, so the legacy cached sheet remains visible.",
          );
          return;
        }
        setEvaluation(result);
      })
      .catch((reason: unknown) => {
        if (!cancelled)
          setEvaluationError(
            reason instanceof Error ? reason.message : String(reason),
          );
      })
      .finally(() => {
        if (!cancelled) setEvaluating(false);
      });
    return () => {
      cancelled = true;
    };
  }, [character?.build, content, exactProfile]);
  const model = useMemo(() => {
    if (character === undefined) return undefined;
    const byId = new Map(
      (exactProfile ? (content?.entities ?? []) : []).map((entity) => [
        entity.id.toLocaleLowerCase(),
        entity,
      ]),
    );
    const options = {
      countCoinWeight,
      hideInapplicableItemProperties,
      resolveAbilityChoices,
      compactAbilityValues:
        abbreviateAbilityValues && PRINT_COMPACT_ABILITY_VALUES,
      proficientEquipmentOnly,
      inventoryCategory: (
        elements: Parameters<typeof inventoryCategory>[0]["elements"],
      ) => inventoryCategory({ elements }, byId),
    };
    return evaluation !== undefined && content !== undefined && exactProfile
      ? buildEvaluatedSheetModel(
          character.snapshot,
          character.build,
          evaluation,
          content.entities,
          options,
        )
      : buildSheetModel(
          character.snapshot,
          exactProfile ? content?.entities : undefined,
          options,
        );
  }, [
    character,
    content,
    evaluation,
    exactProfile,
    resolveAbilityChoices,
    abbreviateAbilityValues,
    proficientEquipmentOnly,
    countCoinWeight,
    hideInapplicableItemProperties,
  ]);
  const evaluatedSheetReady =
    !exactProfile || evaluation !== undefined || evaluationError !== undefined;
  const initialLoadReady =
    initialLoadSettled || (contentLoaded && evaluatedSheetReady);
  useEffect(() => {
    if (initialLoadReady) setInitialLoadSettled(true);
  }, [initialLoadReady]);
  const loadingProgress = useLoadingProgress(
    character?.profileBinding?.packId,
    rulesClient,
    !initialLoadReady,
  );
  // Saves are silent and serialized (D098): only a failure shows, with a
  // retry that saves the whole current presentation.
  const savePresentation = useCallback(
    (changes: Parameters<CharacterRepository["updateMetadata"]>[1]) => {
      saveQueue.current = saveQueue.current
        .then(async () => {
          await persistCharacterDraft(characters, characterId);
          await characters.updateMetadata(characterId, changes);
          setSaveError(undefined);
        })
        .catch((reason: unknown) => {
          setSaveError(
            reason instanceof Error ? reason.message : String(reason),
          );
        });
    },
    [characterId],
  );
  const retrySave = useCallback(() => {
    const current = latestPresentation.current;
    savePresentation({
      sheetLayout: current.sheetLayout ?? null,
      itemCardsShown: Object.fromEntries(current.itemCardsShown),
    });
  }, [savePresentation]);
  const updateLayout = useCallback(
    (next: SheetLayout | undefined) => {
      setSheetLayout(next);
      savePresentation({ sheetLayout: next ?? null });
    },
    [savePresentation],
  );
  const showSection = useCallback(
    (section: SheetSectionId, shown: boolean) =>
      updateLayout(
        withSheetSectionShown(
          latestPresentation.current.sheetLayout,
          section,
          shown,
        ),
      ),
    [updateLayout],
  );
  const setSectionCopies = useCallback(
    (section: SheetCopyableSectionId, count: number) =>
      updateLayout(
        withSheetSectionCopies(
          latestPresentation.current.sheetLayout,
          section,
          count,
        ),
      ),
    [updateLayout],
  );
  const reorderSections = useCallback(
    (order: readonly SheetSectionId[]) =>
      updateLayout(
        withSheetSectionOrder(latestPresentation.current.sheetLayout, order),
      ),
    [updateLayout],
  );
  const showCards = useCallback(
    (cards: readonly SheetLayoutCard[], shown: boolean) => {
      const holdingIds = cards.flatMap(({ holdingId }) =>
        holdingId === undefined ? [] : [holdingId],
      );
      // A split creature's actions card stands for the creature (D110);
      // an augmentable power's card also clears its versions' old keys
      // (D118).
      const layoutCards = cards
        .filter(({ holdingId }) => holdingId === undefined)
        .flatMap((card) =>
          sheetLayoutCardKeys(card, shown).map((key) => ({ ...card, key })),
        );
      const current = latestPresentation.current;
      const nextLayout =
        layoutCards.length === 0
          ? current.sheetLayout
          : withSheetCardsShown(current.sheetLayout, layoutCards, shown);
      if (holdingIds.length > 0) {
        const nextFlags = new Map(current.itemCardsShown);
        for (const id of holdingIds) nextFlags.set(id, shown);
        setItemCardsShown(nextFlags);
      }
      if (layoutCards.length > 0) setSheetLayout(nextLayout);
      savePresentation({
        ...(layoutCards.length === 0
          ? {}
          : { sheetLayout: nextLayout ?? null }),
        ...(holdingIds.length === 0
          ? {}
          : {
              itemCardsShown: Object.fromEntries(
                holdingIds.map((id) => [id, shown]),
              ),
            }),
      });
    },
    [savePresentation],
  );
  // Creatures, beasts and familiars whose whole card overflows the printed
  // card at the minimum text size, as their measuring copies report: each
  // prints as a stats card and an actions (creature) or notes (beast,
  // familiar) card (D110).
  const [splitCompanions, setSplitCompanions] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const reportCompanionFit = useCallback((key: string, fits: boolean) => {
    setSplitCompanions((current) => {
      if (current.has(key) === !fits) return current;
      const next = new Set(current);
      if (fits) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);
  // Item cards whose printed description mechanics (a curse's rules; an
  // artifact's concordance prints on the reference pages instead) make the
  // whole card overflow at the minimum text size: each prints as a rules
  // card and a "— Curse" card, as a companion splits (D110).
  const [splitItems, setSplitItems] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const reportItemFit = useCallback((key: string, fits: boolean) => {
    setSplitItems((current) => {
      if (current.has(key) === !fits) return current;
      const next = new Set(current);
      if (fits) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);
  const rulesTextItems = useMemo(
    () =>
      model === undefined
        ? []
        : sheetCardDeck(model).flatMap((entry) =>
            entry.card.kind === "item" &&
            printItemPresentation(entry.card as SheetCard)
              .trailingDescription !== undefined
              ? [{ key: entry.key, card: entry.card as SheetCard }]
              : [],
          ),
    [model],
  );
  const resolvedLayout = useMemo(
    () =>
      model === undefined
        ? undefined
        : applySheetLayout(model, sheetLayout, {
            itemCardsShown,
            splitCompanions,
            splitItems,
          }),
    [model, sheetLayout, itemCardsShown, splitCompanions, splitItems],
  );
  // Page 1's reminder rows: Edit mode (never while printing) lists hidden
  // rows too, in place; View mode and print only the shown ones.
  const reminderRows = useMemo(
    () =>
      showPrintPreview && sheetEditing && !printing
        ? resolvedLayout?.reminders
        : resolvedLayout?.reminders.filter((reminder) => reminder.shown),
    [resolvedLayout, showPrintPreview, sheetEditing, printing],
  );
  // Right-clicking a page-1 reminder row in Edit mode shows or hides it.
  const toggleReminder = useCallback(
    (id: string) => {
      const reminder = resolvedLayout?.reminders.find(
        (candidate) => candidate.id === id,
      );
      if (reminder === undefined) return;
      updateLayout(
        withSheetReminderShown(
          latestPresentation.current.sheetLayout,
          reminder,
          !reminder.shown,
        ),
      );
    },
    [resolvedLayout, updateLayout],
  );
  // Dragging a card onto another moves it (D099): the dragged card's key,
  // and the card and edge it would land on.
  const [draggedCard, setDraggedCard] = useState<string>();
  const [cardDrop, setCardDrop] = useState<{
    readonly key: string;
    readonly after: boolean;
  }>();
  const endCardDrag = useCallback(() => {
    setDraggedCard(undefined);
    setCardDrop(undefined);
  }, []);
  const moveCard = useCallback(
    (key: string, target: string, after: boolean) => {
      if (resolvedLayout === undefined) return;
      // A split creature's actions card moves, and takes drops, as the
      // creature: a drop onto it lands after the pair (D110).
      const layoutKeyOf = (cardKey: string) => {
        const card = resolvedLayout.cards.find(
          (candidate) => candidate.key === cardKey,
        );
        return card === undefined ? cardKey : sheetLayoutCardKey(card);
      };
      const moving = layoutKeyOf(key);
      const onto = layoutKeyOf(target);
      const dropAfter = after || onto !== target;
      if (moving === onto) return;
      const order = [
        ...new Set(
          resolvedLayout.cards.map((card) => sheetLayoutCardKey(card)),
        ),
      ];
      const before = dropAfter ? order[order.indexOf(onto) + 1] : onto;
      if (before === moving) return;
      const next = movedBefore(order, moving, before);
      if (next.every((entry, index) => entry === order[index])) return;
      updateLayout(
        withSheetCardOrder(
          latestPresentation.current.sheetLayout,
          next,
          resolvedLayout.defaultCardOrder,
        ),
      );
    },
    [resolvedLayout, updateLayout],
  );
  // A saved PDF is named "Ingi - Level 8.pdf", from the title and print path.
  const pdfTitle =
    character === undefined
      ? undefined
      : `${characterDisplayName(character) || "Unnamed character"} - Level ${character.build.effectiveLevel}`;
  useEffect(() => {
    if (pdfTitle === undefined) return;
    const previous = document.title;
    document.title = pdfTitle;
    return () => {
      document.title = previous;
    };
  }, [pdfTitle]);
  const print = useCallback(
    () => printWithFileName(pdfTitle ?? document.title),
    [pdfTitle],
  );
  useEffect(() => {
    if (
      !printOnReady ||
      printRequested.current ||
      model === undefined ||
      error !== undefined ||
      !contentLoaded ||
      !evaluatedSheetReady
    )
      return;
    printRequested.current = true;
    if (window.location.hash.endsWith("?print=1"))
      // The entry keeps its record of where it came from (`routes.ts`).
      window.history.replaceState(
        window.history.state,
        "",
        window.location.hash.slice(0, -"?print=1".length),
      );
    let finalFrame: number | undefined;
    const initialFrame = window.requestAnimationFrame(() => {
      finalFrame = window.requestAnimationFrame(print);
    });
    return () => {
      window.cancelAnimationFrame(initialFrame);
      if (finalFrame !== undefined) window.cancelAnimationFrame(finalFrame);
    };
  }, [contentLoaded, error, evaluatedSheetReady, model, print, printOnReady]);
  const printPaper = paper;
  useEffect(() => {
    const link = document.createElement("link");
    link.dataset.printPaper = printPaper;
    link.href = `${import.meta.env.BASE_URL}print-${printPaper}.css`;
    link.media = "print";
    link.rel = "stylesheet";
    document.head.append(link);
    return () => link.remove();
  }, [printPaper]);
  if (error !== undefined)
    return (
      <main className="sheet-page" id="main-content">
        <div className="error">{error}</div>
      </main>
    );
  if (
    character === undefined ||
    model === undefined ||
    resolvedLayout === undefined ||
    !initialLoadReady
  )
    return (
      <LoadingScreen
        className="sheet-page"
        portraitFrame
        portraitUrl={character?.portrait?.renderedDataUrl}
        label={
          character === undefined || !characterDisplayName(character)
            ? "Generating character sheet…"
            : `Generating ${characterDisplayName(character)}'s character sheet…`
        }
        detail={
          character === undefined
            ? undefined
            : loadingStepDetail(contentLoaded, loadingProgress)
        }
      />
    );
  // The bound pack as loaded: undefined, or another revision, when this
  // browser doesn't have the character's content.
  const boundManifest = exactProfile ? content?.manifest : undefined;
  const characterName = characterDisplayName(character) || "Unnamed character";
  const missingContent =
    boundManifest !== undefined
      ? undefined
      : boundContentMessage(
          characterName,
          character.profileBinding === undefined
            ? undefined
            : boundContentReport(
                character.profileBinding,
                manifests,
                campaignRevisions,
                boundProfileRestore,
              ),
        );
  const missingContentText =
    missingContent === undefined
      ? ""
      : [
          missingContent.summary,
          ...(missingContent.lines.length === 0
            ? []
            : [`${missingContent.lines.join("; ")}.`]),
          missingContent.install === ""
            ? "The builder can move it onto the content installed here."
            : `To use it here, import ${missingContent.install}, or move it onto installed content in the builder.`,
        ].join(" ");
  const identitySummary = model.identity
    .filter((entry) => ["Level", "Race", "Class"].includes(entry.label))
    .map((entry) => entry.value);
  // Missing content is installed in Settings or moved off in the builder
  // (its Build tab offers the move); anything else is reviewed there.
  const recoveryLinks = [
    ...(missingContent === undefined || missingContent.install === ""
      ? []
      : [
          {
            href: settingsHash(missingContent.settingsSection),
            label: boundContentSettingsLabel(missingContent),
          },
        ]),
    {
      href: characterEditorHash(characterId, { workspace: "build" }),
      label: "Open the builder",
    },
  ];
  const sourceNotice =
    model.source === "authoritative-evaluation" ? undefined : model.source ===
      "native-empty" ? (
      <>
        <strong>No cached calculation snapshot.</strong> This character was
        created in the web builder and needs its exact content profile for an
        authoritative sheet.{" "}
        {boundManifest === undefined
          ? missingContentText
          : evaluating
            ? "The rules engine is evaluating the bound profile…"
            : (evaluationError ??
              `The exact ${boundManifest.name} profile is installed, but evaluation is not available.`)}
      </>
    ) : (
      <>
        <strong>Legacy cached calculations.</strong> Values shown here were
        computed by the original builder because an exact modern evaluation is
        not available.{" "}
        {boundManifest === undefined
          ? missingContentText
          : evaluating
            ? "The rules engine is evaluating the bound profile…"
            : (evaluationError ??
              `The exact ${boundManifest.name} profile is installed, but evaluation is not available.`)}
      </>
    );
  const sourceStatus =
    sourceNotice === undefined ? null : (
      <aside className="view-source-status cache-warning" aria-live="polite">
        <span>{sourceNotice}</span>
        {recoveryLinks.map(({ href, label }) => (
          <a href={href} key={href}>
            {label}
          </a>
        ))}
      </aside>
    );
  const powerCards = deckPowerCards(model.powers);
  const screenItems = resolvedLayout.deck.flatMap(({ card, group }) =>
    group === "items" && card.kind === "item" ? [card] : [],
  );
  const editing = showPrintPreview && sheetEditing;
  // Printing always drops Edit mode's controls and its hidden-card reveal.
  const editControls = editing && !printing;
  // Hidden cards leave the deck before it is cut into 9-card pages; Edit
  // mode keeps them in their deck position, dimmed, on screen only. The
  // "cards" section hides every card page.
  const printCardPages = resolvedLayout.hiddenSections.has("cards")
    ? []
    : chunks(
        editControls
          ? resolvedLayout.cards
          : resolvedLayout.cards.filter((card) => card.shown),
        9,
      );
  const characterLevel =
    Number(
      model.identity.find((entry) => entry.label === "Level")?.value ??
        character.snapshot.levelCount,
    ) || 1;
  return (
    <main
      className={`sheet-page paper-${paper}${showPrintPreview ? " is-print-preview" : ""}${editing ? " is-sheet-editing" : ""}`}
      id="main-content"
      style={
        {
          "--preferred-print-card-text-size": String(
            preferredPrintCardTextSize(printCardTextSize),
          ),
        } as CSSProperties
      }
    >
      {showPrintPreview ? (
        <div className="print-preview-toolbar page-actions">
          {openPrintPreview ? (
            <button
              aria-label={backLabel}
              className="icon-only-button button-icon sheet-toolbar-button"
              title={backLabel}
              type="button"
              onClick={() => {
                if (onBack !== undefined) onBack();
                else
                  window.location.hash = characterEditorHash(characterId, {
                    workspace: "build",
                  });
              }}
            >
              <Icon name="back" />
            </button>
          ) : (
            <button
              aria-label="Back to character view"
              className="icon-only-button button-icon sheet-toolbar-button"
              title="Back to character view"
              type="button"
              onClick={() => setShowPrintPreview(false)}
            >
              <Icon name="back" />
            </button>
          )}
          <button
            aria-label="Print or save as PDF"
            className="icon-only-button button-icon sheet-toolbar-button sheet-toolbar-print"
            title="Print or save as PDF"
            type="button"
            onClick={print}
          >
            <Icon name="print" />
          </button>
          <SegmentedControl
            label="Sheet mode"
            labelHidden
            options={[
              ["view", "View"],
              ["edit", "Edit"],
            ]}
            value={editing ? "edit" : "view"}
            onChange={(mode) => onSheetModeChange?.(mode === "edit")}
          />
          {editing ? (
            <>
              <SheetSectionsMenu
                hiddenSections={resolvedLayout.hiddenSections}
                sectionCopies={resolvedLayout.sectionCopies}
                sectionOrder={resolvedLayout.sectionOrder}
                onCopies={setSectionCopies}
                onReorder={reorderSections}
                onShowSection={showSection}
              />
              <span className="sheet-edit-hint">
                Right-click a card or reminder to hide or show it; drag cards to
                reorder.
              </span>
            </>
          ) : null}
          {saveError === undefined ? null : (
            <div className="error sheet-layout-save-error" role="alert">
              <span>Couldn't save the sheet layout: {saveError}</span>
              <button type="button" onClick={retrySave}>
                Try again
              </button>
            </div>
          )}
        </div>
      ) : null}
      {/* The preview hides the screen view, so missing content is said
          above the pages too (never printed: .cache-warning). */}
      {showPrintPreview && missingContent !== undefined ? sourceStatus : null}
      <div className="screen-sheet-view">
        <header className="view-sheet-header">
          <div className="view-sheet-identity">
            {character.portrait === undefined ? null : (
              <PortraitImage
                className="view-sheet-portrait"
                name={characterName}
                portrait={character.portrait}
              />
            )}
            <div>
              <p className="eyebrow">Character view</p>
              <h1>{characterName}</h1>
              <p>
                <DotList items={identitySummary} />
              </p>
            </div>
          </div>
          <div className="view-sheet-actions">
            <a href="#/characters">Characters</a>
            <a
              className="button-link"
              href={`#/characters/${encodeURIComponent(characterId)}/edit`}
            >
              Build
            </a>
            <button type="button" onClick={() => setShowPrintPreview(true)}>
              Print / save PDF
            </button>
          </div>
        </header>

        {/* An exact evaluation is the expected case and needs no notice. */}
        {sourceStatus}

        <nav aria-label="Character view sections" className="view-section-nav">
          <a href="#view-summary">Summary</a>
          <a href="#view-powers">Powers</a>
          <a href="#view-equipment">Equipment</a>
          {model.learnedReferences.length === 0 ? null : (
            <a href="#view-learned-references">Rituals &amp; practices</a>
          )}
          <a href="#view-features">Features</a>
          <a href="#view-notes">Notes</a>
        </nav>

        <section className="view-sheet-section" id="view-summary">
          <header>
            <p className="eyebrow">At a glance</p>
            <h2>Summary</h2>
          </header>
          <div className="view-summary-grid">
            <section>
              <h3>Defenses</h3>
              <ValueList values={model.defenses} className="large-values" />
            </section>
            <section>
              <h3>Abilities</h3>
              <ValueList values={model.abilities} />
            </section>
            <section>
              <h3>Resources</h3>
              <ValueList values={model.resources} />
            </section>
            <section>
              <h3>Senses</h3>
              <ValueList values={model.senses} />
            </section>
            <section className="view-summary-skills">
              <h3>Skills</h3>
              <ValueList values={model.skills} />
            </section>
            <section className="view-summary-identity">
              <h3>Character</h3>
              <ValueList values={model.identity} />
            </section>
          </div>
        </section>

        {model.powers.length === 0 ? null : (
          <section className="view-sheet-section" id="view-powers">
            <header>
              <p className="eyebrow">Complete reference</p>
              <h2>Powers</h2>
            </header>
            <div className="view-card-grid">
              {powerCards.map((card, index) => (
                <PowerCard
                  key={`${card.name}-${index}`}
                  card={card}
                  characterLevel={characterLevel}
                  layout="panel"
                  panel={{
                    textPresentation: cardTextPresentation(
                      abbreviateAbilityValues,
                    ),
                  }}
                />
              ))}
            </div>
          </section>
        )}

        <section className="view-sheet-section" id="view-equipment">
          <header>
            <p className="eyebrow">Owned and equipped</p>
            <h2>Equipment</h2>
          </header>
          {model.equipment.length === 0 ? (
            <p className="view-empty-state">No equipment is recorded.</p>
          ) : (
            <ul className="view-equipment-list">
              {model.equipment.map((item) => (
                <li key={`${item.label}-${item.value}`}>
                  <strong>{item.label}</strong>
                  <span>{item.value}</span>
                </li>
              ))}
            </ul>
          )}
          {screenItems.length === 0 ? null : (
            <div className="view-item-reference">
              <h3>Item reference</h3>
              <div className="view-card-grid">
                {screenItems.map((card, index) => (
                  <ItemCard
                    key={`${card.name}-${index}`}
                    card={card}
                    layout="panel"
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        {model.learnedReferences.length === 0 ? null : (
          <section className="view-sheet-section" id="view-learned-references">
            <header>
              <p className="eyebrow">Learned references</p>
              <h2>Rituals &amp; practices</h2>
            </header>
            <div className="view-card-grid">
              {model.learnedReferences.map((reference, index) => (
                <ItemCard
                  key={`${reference.kind}-${reference.id ?? reference.name}-${index}`}
                  card={reference.card}
                  layout="panel"
                  panel={{
                    textPresentation: cardTextPresentation(
                      abbreviateAbilityValues,
                    ),
                  }}
                />
              ))}
            </div>
          </section>
        )}

        <section className="view-sheet-section" id="view-features">
          <header>
            <p className="eyebrow">Build reference</p>
            <h2>Features</h2>
          </header>
          <div className="view-feature-grid">
            {model.features.map((group) => (
              <section key={group.group}>
                <h3>{group.group}</h3>
                <ValueList
                  values={group.entries.map((entry) => {
                    const choice = featureChoiceText(entry.choices);
                    if (group.group === "Feat" && choice !== undefined)
                      return {
                        ...entry,
                        value: [entry.value, `Choices: ${choice}`]
                          .filter(Boolean)
                          .join("\n\n"),
                      };
                    return choice === undefined
                      ? entry
                      : { ...entry, label: `${entry.label}: ${choice}` };
                  })}
                />
              </section>
            ))}
          </div>
        </section>

        <section className="view-sheet-section" id="view-notes">
          <header>
            <p className="eyebrow">Character Profile</p>
            <h2>Notes</h2>
          </header>
          {model.notes.length === 0 ? (
            <p className="view-empty-state">No notes are recorded.</p>
          ) : (
            <dl className="view-notes-list">
              {model.notes.map((note) => (
                <div key={`${note.label}-${note.value}`}>
                  <dt>{note.label}</dt>
                  <dd>{note.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>

      {/* Each creature's, beast's and familiar's whole card, and each item
          card whose description mechanics print (`rulesText`), measured at print size: one
          that overflows at the minimum text size prints as two cards (D110).
          Never printed or seen. */}
      {model.companions.some((card) => card.kind !== "associate") ||
      rulesTextItems.length > 0 ? (
        <div className="print-card-probe print-excluded" aria-hidden="true">
          {model.companions.flatMap((card) => {
            const key = sheetCompanionCardKeyBase(card);
            const onFit = (fits: boolean) => reportCompanionFit(key, fits);
            if (card.kind === "creature")
              return [<CreatureCard card={card} key={key} onFit={onFit} />];
            if (card.kind === "beast")
              return [
                <BeastCompanionCard card={card} key={key} onFit={onFit} />,
              ];
            if (card.kind === "familiar")
              return [<FamiliarCard card={card} key={key} onFit={onFit} />];
            return [];
          })}
          {rulesTextItems.map(({ key, card }) => (
            <ItemCard
              card={card}
              key={key}
              onFit={(fits) => reportItemFit(key, fits)}
            />
          ))}
        </div>
      ) : null}
      <div className="sheet-preview-pages">
        <SheetOverview
          model={model}
          name={characterName}
          portrait={character.portrait}
          paper={paper}
          hiddenSections={resolvedLayout.hiddenSections}
          sectionOrder={resolvedLayout.sectionOrder}
          sectionCopies={resolvedLayout.sectionCopies}
          cardPageCount={printCardPages.length}
          mergeFunds={mergeFunds}
          {...(reminderRows === undefined ? {} : { reminders: reminderRows })}
          {...(editControls ? { onToggleReminder: toggleReminder } : {})}
        >
          {(firstCardPage) =>
            printCardPages.map((page, pageIndex) => (
              <section
                className="print-card-page print-page print-only"
                key={`print-card-page-${pageIndex}`}
              >
                <div className="print-card-grid">
                  {page.map(({ card, key, shown }) => {
                    const printed = (
                      <PrintCard
                        card={card}
                        model={model}
                        name={characterName}
                        portrait={character.portrait}
                        characterLevel={characterLevel}
                        key={key}
                      />
                    );
                    // Edit mode keeps a hidden card's header and blanks its
                    // body. The wrapper is display: contents, so size and
                    // fit hold.
                    return shown ? (
                      printed
                    ) : (
                      <div className="sheet-concealed-card" key={key}>
                        {printed}
                      </div>
                    );
                  })}
                  {/* Edit overlays sit in the cards' grid areas, out of flow,
                      so the cards and their fitting never change. */}
                  {editControls
                    ? page.map((entry, index) => (
                        <SheetEditTarget
                          className="sheet-card-edit print-excluded"
                          hidden={!entry.shown}
                          key={`edit-${entry.key}`}
                          name={sheetCardLabel(entry)}
                          dataKey={entry.key}
                          drag={{
                            dragging: draggedCard === entry.key,
                            accepting: draggedCard !== undefined,
                            ...(cardDrop?.key === entry.key &&
                            draggedCard !== entry.key
                              ? {
                                  dropEdge: cardDrop.after ? "after" : "before",
                                }
                              : {}),
                            // The card itself (a hidden card's wrapper is
                            // display: contents) follows the pointer.
                            image: (target) => {
                              const card =
                                target.parentElement?.children[index];
                              return card?.classList.contains(
                                "sheet-concealed-card",
                              )
                                ? card.firstElementChild
                                : card;
                            },
                            onStart: () => setDraggedCard(entry.key),
                            onOver: (after) =>
                              setCardDrop((current) =>
                                current?.key === entry.key &&
                                current.after === after
                                  ? current
                                  : { key: entry.key, after },
                              ),
                            onLeave: () =>
                              setCardDrop((current) =>
                                current?.key === entry.key
                                  ? undefined
                                  : current,
                              ),
                            onDrop: (after) => {
                              // The dragged overlay may move to another page
                              // and never see dragend, so the drop ends it.
                              if (draggedCard !== undefined)
                                moveCard(draggedCard, entry.key, after);
                              endCardDrag();
                            },
                            onEnd: endCardDrag,
                          }}
                          onToggle={() => showCards([entry], !entry.shown)}
                          {...(entry.shown
                            ? {}
                            : {
                                children: (
                                  <span className="sheet-hidden-card-mark">
                                    Hidden
                                  </span>
                                ),
                              })}
                          // An absolutely positioned grid item's auto end
                          // line is the container's edge, so span one track.
                          style={{
                            gridColumn: `${(index % 3) + 1} / span 1`,
                            gridRow: `${Math.floor(index / 3) + 1} / span 1`,
                          }}
                        />
                      ))
                    : null}
                </div>
                <footer className="print-card-page-footer">
                  <span>Power &amp; Item Cards</span>
                  <span
                    className="print-card-footer-identity"
                    title={[
                      characterName,
                      ...["Race", "Class", "Level"].map(
                        (label) =>
                          model.identity.find((value) => value.label === label)
                            ?.value,
                      ),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  >
                    {characterName} ·{" "}
                    {["Race", "Class", "Level"]
                      .map(
                        (label) =>
                          model.identity.find((value) => value.label === label)
                            ?.value,
                      )
                      .filter(Boolean)
                      .join(" ")}
                  </span>
                  <span className="ov-page-number">
                    {firstCardPage + pageIndex}
                  </span>
                </footer>
              </section>
            ))
          }
        </SheetOverview>
      </div>
    </main>
  );
}
