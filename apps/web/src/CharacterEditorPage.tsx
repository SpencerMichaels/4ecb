import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";

import {
  CampaignRepository,
  CharacterRepository,
  type ContentProfileDefinition,
} from "@4ecb/browser-storage";
import type { CampaignDocument, ContentPackManifest } from "@4ecb/content-pack";
import { appContentRuntime, type RulesRuntimeClient } from "./app-runtime";
import {
  boundContentMessage,
  boundContentReport,
  contentTargetLabel,
  ensureBoundProfilePack,
  type BoundProfileRestoreOutcome,
} from "./bound-content";
import { BoundContentNotice } from "./BoundContentNotice";
import {
  resolvedBoundProfile,
  shouldShowBoundProfileWarning,
  type BoundProfileResolution,
} from "./bound-profile-resolution";
import {
  builderEvaluationPlan,
  builderRequestBuild,
  characterDetailLevels,
  publishEvaluationResult,
  sameRulesInputs,
  type BuilderEvaluationRequest,
  type EvaluationHorizonRole,
} from "./builder-evaluation-plan";
import {
  builderIssueGroups,
  contentNotInstalledIssue,
  contentUpdateIssue,
  evaluationFailedIssue,
  deityAlignmentIssue,
  missingHoldingContentIssues,
  unwieldableWeaponIssues,
  withCharacterIssues,
  type BuilderIssue,
  type BuilderIssueTarget,
} from "./builder-diagnostics";
import { recordLoadDuration } from "./load-performance";
import {
  CharacterTransaction,
  adjustWalletCoins,
  type CoinAdjustment,
  ZERO_CURRENCY,
  characterDisplayName,
  currentWalletTextKey,
  formatLegacyCurrency,
  resolveCharacterWallet,
  type EquipmentSlotId,
  type CharacterBuild,
  type CharacterCommand,
  type CharacterRecord,
} from "@4ecb/character-domain";
import type { ContentEntity } from "@4ecb/content-domain";
import { characterClassName } from "@4ecb/sheet-model";
import {
  ABILITY_SCORE_NAMES,
  assessAbilityPointBuy,
  commandForEvaluatedChoice,
  projectBuildForEvaluation,
  type EvaluatedCharacter,
  type EvaluatedChoice,
  type EvaluationInput,
} from "@4ecb/rules-engine";

import {
  abilityScoreAdjustment,
  arrivalAccordionOverride,
  type LevelTabVisit,
  arrivalChoiceId,
  characterHeaderSubtitle,
  MAX_CHARACTER_LEVEL,
  classKeyAbilities,
  classKeyAbilitiesSentence,
  choiceSectionIcon,
  choiceSelectionTableKind,
  choiceSectionId,
  choicesAtLevel,
  contextualChoiceTitle,
  defaultAccordionUnit,
  deityAlignmentConstraint,
  evaluationAtHorizon,
  findOccurrence,
  groupChoicesByLegacyWorkflow,
  isCandidateSelectable,
  isCharacterDetailChoice,
  isBuildPresetChoice,
  primaryLevelBuildChoices,
  showsLevelChoiceEmptyState,
  isAbilityIncreaseChoiceType,
  isOptionalRetrainingChoice,
  isRequiredClassDeityChoice,
  isUnresolvedChoice,
  pickLegality,
  presentLevelChoices,
  presentedChoiceSection,
  presentationUnitRoot,
  reviewLandingElementIds,
  BASE_ABILITIES_SECTION_ID,
  NO_PICKS_LABEL,
  levelChoiceSections,
  presentationUnit,
  presentationUnitPicks,
  presentationUnitStatus,
  presentationUnitTitle,
  presentedUnitChoices,
  dependentFlowStepIds,
  openedFlowStepId,
  isPrimaryBuildChoice,
  jumpToLevelCommand,
  levelChoiceProgress,
  levelRailChoiceStatus,
  legacyChoiceSection,
  planningEvaluationHorizon,
  planningHorizonCommand,
  selectedDefinitionId,
  selectedChoiceIsHouseRule,
  shouldOmitIndividualChoiceHeading,
  unresolveEvaluatedChoiceCommand,
  type LegacyChoiceSection,
} from "./builder-ui";
import { CandidateInspectionScope } from "./builder-choice-context";
import { Icon, type IconName } from "./Icon";
import { UpdateButton } from "./PwaUpdate";
import { BuilderCharacterStats } from "./BuilderCharacterStats";
import { BuilderSidebar } from "./BuilderSidebar";
import { BuildOverview } from "./BuildOverview";
import { buildOverview } from "./build-overview";
import { LevelGainsList } from "./LevelGainsList";
import { levelGains } from "./level-gains";
import { LevelPicker, type LevelPickerEntry } from "./LevelPicker";
import { LoadingPane, LoadingScreen } from "./LoadingScreen";
import { loadingStepDetail, useLoadingProgress } from "./use-loading-progress";
import { useFittedTableHeight } from "./use-fitted-table-height";
import { useReviewLanding, type ReviewLanding } from "./review-landing";
import {
  useViewScroll,
  useViewState,
  ViewStateScope,
  WINDOW_SCROLL,
} from "./view-state";
import { ContentUpdateDialog } from "./ContentUpdateDialog";
import { loadCharacter, persistCharacterDraft } from "./character-drafts";
import { needsContentUpdate } from "./content-update";
import {
  CAMPAIGNS_CHANGED_EVENT,
  activeBaseLayers,
  campaignChangeTarget,
  contentTarget,
  type ContentTarget,
} from "./campaign-profile";
import {
  acquisitionCommands,
  loadoutChangeCommand,
  loadoutContext,
} from "./equipment-ui";
import { useArmedAction } from "./useArmedAction";
import { freebeeGiftCommand } from "./freebee-gifts";
import { type InspectedOption } from "./CandidateSelectionTable";
import { CandidateDetail } from "./CandidateDetail";
import { ChoiceAccordionItem } from "./ChoiceAccordionItem";
import { ActionMenu } from "./ActionMenu";
import { SetLevelDialog } from "./SetLevelDialog";
import {
  exportCharacterBackup,
  shareStoredCharacter,
  exportCharacterDnd4e,
} from "./character-export";
import { ToastRegion, useToasts } from "./Toasts";
import { ShareCharacterDialog } from "./CharacterShareDialogs";
import { RetrainingWorkspace } from "./RetrainingWorkspace";
import { CompanionNameFields, hasCompanionChoice } from "./CompanionNameFields";
import { BaseAbilityScoreEditor } from "./BaseAbilityScoreEditor";
import {
  AbilityIncreaseEditor,
  BackgroundChoiceGroup,
  BuildPresetPanel,
  ChoiceEditor,
  ChoiceFlowSection,
  RepeatedChoiceGroup,
  SkillTrainingEditor,
} from "./ChoiceEditors";
import {
  CharacterDetailsEditor,
  CharacterTextField,
} from "./CharacterDetailsEditor";
import {
  CharacterWallet,
  EquipmentWorkspace,
  type EquipmentWalletView,
} from "./EquipmentWorkspace";
import { OptimisticBuildSaveQueue } from "./optimistic-save";
import { useBuilderLibrarySummary } from "./use-builder-library-summary";
import { PortraitEditor } from "./PortraitEditor";
import { BuildVersion } from "./BuildVersion";
import {
  authoredBuilderCardSettings,
  BuilderCardContext,
  evaluatedBuilderCardSettings,
} from "./BuilderCards";
import {
  settingsHash,
  type BuilderNavigation,
  type BuilderSectionSlug,
  type BuilderWorkspaceTab,
} from "./routes";

const characters = new CharacterRepository();
type LevelChoiceTab = LegacyChoiceSection;

/** evaluationStatus while the rules worker has failed, before its message. */
const EVALUATION_FAILED_PREFIX = "Rules evaluation failed: ";

/** Level sections whose detail cards are mostly long text. */
const WIDE_DETAIL_SECTIONS: ReadonlySet<LevelChoiceTab> = new Set([
  "Class",
  "Race",
  "Background",
  "Theme",
]);
type CharacterTierId = "heroic" | "paragon" | "epic";
const CHARACTER_TIERS: readonly {
  readonly id: CharacterTierId;
  readonly label: string;
  readonly firstLevel: number;
  readonly lastLevel: number;
}[] = [
  { id: "heroic", label: "Heroic", firstLevel: 1, lastLevel: 10 },
  { id: "paragon", label: "Paragon", firstLevel: 11, lastLevel: 20 },
  { id: "epic", label: "Epic", firstLevel: 21, lastLevel: 30 },
];

type SaveState =
  | { readonly phase: "loading"; readonly message: string }
  | { readonly phase: "saved"; readonly message: string }
  | { readonly phase: "saving"; readonly message: string }
  | { readonly phase: "failed"; readonly message: string };

function saveStateIconName(phase: SaveState["phase"]): IconName {
  if (phase === "saved") return "save-check";
  if (phase === "failed") return "save-off";
  return "save-pen";
}

/** A level tab's panel, where a Review without a more exact target lands. */
function levelTabPanelId(level: number, section: LevelChoiceTab): string {
  return `level-${level}-${levelChoiceTabSlug(section)}-panel`;
}

function levelChoiceTabSlug(section: LevelChoiceTab): BuilderSectionSlug {
  switch (section) {
    case "Class":
      return "class";
    case "Race":
      return "race";
    case "Background":
      return "background";
    case "Theme":
      return "theme";
    case "Ability Scores":
      return "ability-scores";
    case "Companion":
      return "companion";
    case "Skills":
      return "skills";
    case "Powers":
      return "powers";
    case "Spellbook":
      return "spellbook";
    case "Feats":
      return "feats";
    case "Character Details":
    case "Other":
      return "other";
  }
}

function levelChoiceTabForSlug(
  section: BuilderSectionSlug | undefined,
): LevelChoiceTab | undefined {
  switch (section) {
    case "class":
      return "Class";
    case "race":
      return "Race";
    case "background":
      return "Background";
    case "theme":
      return "Theme";
    case "ability-scores":
      return "Ability Scores";
    case "companion":
      return "Companion";
    case "skills":
      return "Skills";
    case "powers":
      return "Powers";
    case "spellbook":
      return "Spellbook";
    case "feats":
      return "Feats";
    case "other":
      return "Other";
    case "retraining": // its own tab now; routes redirect it there
    case undefined:
      return undefined;
  }
}

export function CharacterEditorPage({
  characterId,
  navigation,
  onNavigate,
  mergeFunds,
  resolveAbilityChoices,
  proficientEquipmentOnly = true,
  abbreviateAbilityValues,
  characterShare,
  activeManifest,
  activeProfile,
  manifests = [],
}: {
  readonly characterId: string;
  readonly navigation: BuilderNavigation;
  readonly onNavigate: (
    characterId: string,
    navigation: BuilderNavigation,
    replace?: boolean,
  ) => void;
  readonly mergeFunds: boolean;
  readonly resolveAbilityChoices: boolean;
  readonly proficientEquipmentOnly?: boolean;
  readonly abbreviateAbilityValues: boolean;
  /** runtime-config.json's features.characterShare (D122). */
  readonly characterShare?: boolean;
  readonly activeManifest?: ContentPackManifest;
  readonly activeProfile?: ContentProfileDefinition;
  /** Every installed content pack, to say which of the character's are
   *  missing when its content isn't here. */
  readonly manifests?: readonly ContentPackManifest[];
}) {
  const [reloadKey, setReloadKey] = useState(0);
  const [reviewingContentUpdate, setReviewingContentUpdate] = useState(false);
  // A move into or out of a campaign chosen in Details (D116), under review.
  const [campaignChange, setCampaignChange] = useState<ContentTarget>();
  const [character, setCharacter] = useState<CharacterRecord>();
  const [entities, setEntities] = useState<readonly ContentEntity[]>([]);
  // The bound pack's campaign restrictions (D116); the rules worker applies
  // them to evaluation, the Shop to what it offers.
  const [restrictedIds, setRestrictedIds] = useState<
    readonly string[] | undefined
  >();
  const [boundProfileResolution, setBoundProfileResolution] =
    useState<BoundProfileResolution>("pending");
  // Whether a bound profile made in another browser was recomposed here.
  const [boundProfileRestore, setBoundProfileRestore] =
    useState<BoundProfileRestoreOutcome>();
  const [, setRevision] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>({
    phase: "loading",
    message: "Loading build…",
  });
  const [loadError, setLoadError] = useState<string>();
  // Latched once the first evaluation (or a reason none can run) arrives, so
  // later re-evaluations update in place instead of reopening the loader.
  const [initialLoadSettled, setInitialLoadSettled] = useState(false);
  const [currentEvaluationResult, setCurrentEvaluation] =
    useState<EvaluatedCharacter>();
  const [planningEvaluationResult, setPlanningEvaluation] =
    useState<EvaluatedCharacter>();
  const [selectedLevelEvaluationResult, setSelectedLevelEvaluation] =
    useState<EvaluatedCharacter>();
  const [evaluationStatus, setEvaluationStatus] = useState("Loading rules…");
  const [readyPackId, setReadyPackId] = useState<string>();
  // Mirrors rulesClient once ready, so the loader can render its progress.
  const [readyRulesClient, setReadyRulesClient] =
    useState<RulesRuntimeClient>();
  const [selectedLevel, setSelectedLevel] = useState(
    navigation.workspace === "build" ? (navigation.level ?? 1) : 1,
  );
  const [selectedChoiceId, setSelectedChoiceId] = useState<string>();
  // Where an issue's Review (or a pick that opens a later step) lands on
  // the Build tab, once its level is evaluated: the choice can sit below a
  // window-height table, as step 2 of a feat's flow (review-landing.ts).
  const [buildLanding, setBuildLanding] = useState<ReviewLanding>();
  const landingRequest = useRef(0);
  const landOnBuild = (elementIds: readonly string[], focus: boolean): void => {
    landingRequest.current += 1;
    setBuildLanding({
      elementIds,
      block: "start",
      focus,
      request: landingRequest.current,
    });
  };
  // The holding an issue's Review link selects on the Equipment tab.
  const [inventoryFocus, setInventoryFocus] = useState<{
    readonly entryId: string;
    readonly request: number;
  }>();
  // The Details choice and Retraining level an issue's Review opens.
  const [detailsReview, setDetailsReview] = useState<{
    readonly choiceId: string;
    readonly request: number;
  }>();
  const [retrainingReview, setRetrainingReview] = useState<{
    readonly level: number;
    readonly request: number;
  }>();
  // The accordion item the user opened (or null: all folded) on one level
  // tab; elsewhere, and after a tab change or Review jump, the default rules.
  const [settingLevel, setSettingLevel] = useState(false);
  const toasts = useToasts();
  // Removing a missing-content occurrence arms the button (a second click
  // confirms), like Inventory's Remove; the change is also undoable.
  const issueRemoval = useArmedAction("issue-remove-trigger");
  // Exports read the stored record: wait for pending saves, and store a new
  // character that was never changed (exporting it is a deliberate ask).
  // A .dnd4e export evaluates the character in a fresh rules worker, which
  // takes a while; the Export button spins until the download starts.
  const [exporting, setExporting] = useState(false);
  const exportFrom = (write: (id: string) => Promise<void>): void => {
    setExporting(true);
    void (async () => {
      await saveQueue.current?.whenIdle();
      await persistCharacterDraft(characters, characterId);
      await write(characterId);
    })()
      .catch((reason: unknown) =>
        toasts.push({
          tone: "error",
          title: `Couldn't export ${character?.title ?? "the character"}`,
          messages: [reason instanceof Error ? reason.message : String(reason)],
        }),
      )
      .finally(() => setExporting(false));
  };
  // Share (D122) uploads the stored record too, after the same wait.
  const [sharing, setSharing] = useState(false);
  const shareSaved = useCallback<typeof shareStoredCharacter>(
    async (id, options) => {
      await saveQueue.current?.whenIdle();
      await persistCharacterDraft(characters, id);
      return shareStoredCharacter(id, options);
    },
    [],
  );
  const [accordionOverride, setAccordionOverride] = useState<{
    readonly tab: string;
    readonly key: string | null;
  }>();
  const [selectedSectionByLevel, setSelectedSectionByLevel] = useState<
    Readonly<Partial<Record<number, LevelChoiceTab>>>
  >({});
  const workspaceTab: BuilderWorkspaceTab = navigation.workspace;
  const navigationLevel =
    navigation.workspace === "build" ? navigation.level : undefined;
  const navigationSection =
    navigation.workspace === "build" ? navigation.section : undefined;
  const [inspectedOption, setInspectedOption] = useState<InspectedOption>();
  const [rollbackRevision, setRollbackRevision] = useState(0);
  const [
    pendingLevelOneAbilitySelections,
    setPendingLevelOneAbilitySelections,
  ] = useState<ReadonlyMap<string, string | undefined>>(new Map());
  const [expandedReplacementChoiceId, setExpandedReplacementChoiceId] =
    useState<string>();
  const transaction = useRef<CharacterTransaction | undefined>(undefined);
  // Level tab tables fill the window; the Next button is gone.
  const levelChoicePage = useRef<HTMLDivElement>(null);
  const buildDetailPane = useRef<HTMLDivElement>(null);
  // Each builder tab keeps its view state (view-state.tsx) for this
  // character while the app is open: searches, filters, sorts, folds,
  // inspected rows and scroll positions.
  const viewScope = `character:${characterId}`;
  // Retraining's selected level is its own: picking a row there doesn't
  // move the Build tab's level, nor the reverse. Its first visit starts on
  // the Build tab's level.
  const [retrainingLevel, setRetrainingLevel] = useViewState<
    number | undefined
  >(
    "retraining.level",
    () =>
      navigation.workspace === "retraining" ? navigation.level : undefined,
    viewScope,
  );
  const viewTab =
    navigation.workspace === "equipment"
      ? navigation.loadout === true
        ? "loadout"
        : "inventory"
      : navigation.workspace;
  // Narrow windows scroll the page itself: remember it per tab.
  useViewScroll(WINDOW_SCROLL, `scroll.window:${viewTab}`, viewScope);
  const overviewScroll = useRef<HTMLDivElement>(null);
  const detailsScroll = useRef<HTMLDivElement>(null);
  const diagnosticsScroll = useRef<HTMLElement>(null);
  const houseRulesScroll = useRef<HTMLElement>(null);
  useViewScroll(overviewScroll, "scroll.tab", `${viewScope}/tab:overview`);
  useViewScroll(detailsScroll, "scroll.tab", `${viewScope}/tab:details`);
  useViewScroll(
    diagnosticsScroll,
    "scroll.tab",
    `${viewScope}/tab:diagnostics`,
  );
  useViewScroll(houseRulesScroll, "scroll.tab", `${viewScope}/tab:house-rules`);
  useFittedTableHeight(levelChoicePage);
  const saveQueue = useRef<
    OptimisticBuildSaveQueue<CharacterRecord> | undefined
  >(undefined);
  const rulesClient = useRef<RulesRuntimeClient | undefined>(undefined);
  const evaluationRevision = useRef(0);
  // The build each published current-level evaluation was computed from,
  // so the library summary is written only for the build that was saved.
  const evaluatedBuilds = useRef(
    new WeakMap<EvaluatedCharacter, CharacterBuild>(),
  );
  // The workspace and levels each published planning evaluation lists full
  // candidates for (only the visible workspace's): until they arrive, its
  // tables and option buttons hold just their picks, and a Review must not
  // land yet.
  const planningDetail = useRef(
    new WeakMap<
      EvaluatedCharacter,
      {
        readonly workspace: BuilderWorkspaceTab;
        readonly levels: readonly number[];
        /** Retraining choices whose gains it lists (an open editor's). */
        readonly replacementChoiceIds: readonly string[];
      }
    >(),
  );
  const characterLoadStartedAt = useRef(performance.now());
  const firstEvaluationRecorded = useRef(false);
  const rulesCachesWarmed = useRef(false);

  // The window title names the open character, following renames; leaving
  // the builder restores the app's title.
  const windowTitle =
    character === undefined
      ? undefined
      : characterDisplayName(character) || "Unnamed character";
  useEffect(() => {
    if (windowTitle === undefined) return;
    const previous = document.title;
    document.title = windowTitle;
    return () => {
      document.title = previous;
    };
  }, [windowTitle]);

  useEffect(() => {
    let cancelled = false;
    const startedAt = performance.now();
    setCharacter(undefined);
    setEntities([]);
    setRestrictedIds(undefined);
    setBoundProfileResolution("pending");
    setBoundProfileRestore(undefined);
    setLoadError(undefined);
    setInitialLoadSettled(false);
    characterLoadStartedAt.current = startedAt;
    firstEvaluationRecorded.current = false;
    rulesCachesWarmed.current = false;
    void loadCharacter(characters, characterId)
      .then(async (loaded) => {
        recordLoadDuration("character-record-ready", startedAt, {
          characterId,
        });
        if (loaded === undefined) throw new Error("Character not found");
        if (cancelled) return;
        setCharacter(loaded);
        transaction.current = new CharacterTransaction(loaded.build);
        saveQueue.current = new OptimisticBuildSaveQueue(
          loaded.build,
          async (next) => {
            // A new character is first stored with its first change.
            await persistCharacterDraft(characters, characterId);
            return characters.updateBuild(characterId, next);
          },
          (result) => result.build,
          {
            onSaving: (pendingCount) => {
              if (cancelled) return;
              setSaveState({
                phase: "saving",
                message:
                  pendingCount === 1
                    ? "Saving…"
                    : `Saving ${pendingCount} changes…`,
              });
            },
            onCommit: (updated) => {
              if (!cancelled) setCharacter(updated);
            },
            onSaved: (message) => {
              if (!cancelled) setSaveState({ phase: "saved", message });
            },
            onFailure: (reason, lastPersistedBuild, rolledBackCount) => {
              if (cancelled) return;
              transaction.current = new CharacterTransaction(
                lastPersistedBuild,
              );
              setRevision((value) => value + 1);
              setRollbackRevision((value) => value + 1);
              setSaveState({
                phase: "failed",
                message: `Save failed; rolled back ${rolledBackCount} ${
                  rolledBackCount === 1 ? "change" : "changes"
                }: ${reason instanceof Error ? reason.message : String(reason)}`,
              });
            },
          },
        );
        setSelectedLevel(loaded.build.effectiveLevel);
        setSaveState({ phase: "saved", message: "Saved locally" });
        if (loaded.profileBinding === undefined) {
          setBoundProfileResolution(resolvedBoundProfile(undefined, undefined));
          return;
        }
        // A character made in another browser: its composed profile pack
        // is recomposed here from the installed layers (digest-checked)
        // before the builder opens.
        const restore = await ensureBoundProfilePack(
          loaded.profileBinding,
        ).catch((): BoundProfileRestoreOutcome => "unavailable");
        if (cancelled) return;
        setBoundProfileRestore(restore);
        const pack = await appContentRuntime.getPack(
          loaded.profileBinding.packId,
        );
        if (cancelled) return;
        const resolution = resolvedBoundProfile(
          loaded.profileBinding,
          pack?.manifest.contentDigest,
        );
        if (resolution === "available") {
          setEntities(pack?.entities ?? []);
          setRestrictedIds(pack?.campaign?.restrictedIds);
        }
        setBoundProfileResolution(resolution);
      })
      .catch((reason: unknown) => {
        if (!cancelled)
          setLoadError(
            reason instanceof Error ? reason.message : String(reason),
          );
      });
    return () => {
      cancelled = true;
      saveQueue.current = undefined;
    };
  }, [characterId, reloadKey]);

  // The installed revisions of the character's campaign (D116), re-read
  // when campaigns change. A campaign character has no target while they
  // load, so no update issue flashes against the plain active content.
  const campaignId = character?.profileBinding?.campaign?.campaignId;
  const [campaignRevisions, setCampaignRevisions] = useState<{
    readonly campaignId: string;
    readonly revisions: readonly CampaignDocument[];
  }>();
  useEffect(() => {
    if (campaignId === undefined) return;
    let cancelled = false;
    const load = () => {
      void new CampaignRepository()
        .revisions(campaignId)
        .then((revisions) => {
          if (!cancelled) setCampaignRevisions({ campaignId, revisions });
        })
        .catch(() => {
          // Unreadable campaigns leave the character on its pinned pack.
          if (!cancelled) setCampaignRevisions({ campaignId, revisions: [] });
        });
    };
    load();
    window.addEventListener(CAMPAIGNS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(CAMPAIGNS_CHANGED_EVENT, load);
    };
  }, [campaignId]);
  const profileBinding = character?.profileBinding;
  const updateTarget = useMemo(() => {
    const active = { manifest: activeManifest, profile: activeProfile };
    if (campaignId === undefined)
      return contentTarget(profileBinding, active, []);
    return campaignRevisions?.campaignId === campaignId
      ? contentTarget(profileBinding, active, campaignRevisions.revisions)
      : undefined;
  }, [
    activeManifest,
    activeProfile,
    campaignId,
    campaignRevisions,
    profileBinding,
  ]);

  useEffect(() => {
    if (navigation.workspace !== "retraining" || character === undefined)
      return;
    if (navigation.level !== undefined) setRetrainingLevel(navigation.level);
  }, [character, navigation, setRetrainingLevel]);

  useEffect(() => {
    if (navigation.workspace !== "build" || character === undefined) return;
    const level = navigationLevel ?? character.build.effectiveLevel;
    setSelectedLevel(level);
    const section = levelChoiceTabForSlug(navigationSection);
    if (section !== undefined)
      setSelectedSectionByLevel((current) =>
        current[level] === section ? current : { ...current, [level]: section },
      );
  }, [character, navigationLevel, navigationSection, navigation.workspace]);

  const packId = character?.profileBinding?.packId;
  const contentDigest = character?.profileBinding?.contentDigest;
  useEffect(() => {
    rulesClient.current = undefined;
    setReadyPackId(undefined);
    setReadyRulesClient(undefined);
    setCurrentEvaluation(undefined);
    setPlanningEvaluation(undefined);
    setSelectedLevelEvaluation(undefined);
    if (packId === undefined || boundProfileResolution !== "available") return;
    let cancelled = false;
    void appContentRuntime
      .getRulesClient(packId, contentDigest)
      .then((client) => {
        if (cancelled) return;
        rulesClient.current = client;
        setReadyPackId(packId);
        setReadyRulesClient(client);
      })
      .catch((reason: unknown) => {
        if (!cancelled)
          setLoadError(
            reason instanceof Error ? reason.message : String(reason),
          );
      });
    return () => {
      cancelled = true;
      rulesClient.current = undefined;
    };
  }, [boundProfileResolution, contentDigest, packId]);

  const build = transaction.current?.current;
  // What evaluation sees: the build, kept as the previous object while edits
  // only touch text evaluation never reads, so those don't re-run it.
  const evaluationBuildRef = useRef(build);
  if (
    build === undefined ||
    evaluationBuildRef.current === undefined ||
    !sameRulesInputs(evaluationBuildRef.current, build)
  )
    evaluationBuildRef.current = build;
  const evaluationBuild = evaluationBuildRef.current;
  // The level whose full candidate lists the shown tab needs: Retraining's
  // own selected level there, else the Build tab's.
  const detailLevel =
    workspaceTab === "retraining"
      ? (retrainingLevel ?? selectedLevel)
      : selectedLevel;
  const planningHorizon =
    build === undefined
      ? selectedLevel
      : planningEvaluationHorizon(build, selectedLevel);
  const abilityPointBuy = assessAbilityPointBuy(build?.baseAbilities ?? {});
  const abilityScoresIncomplete = !abilityPointBuy.complete;
  const abilityScoresHouseRuled =
    abilityPointBuy.complete && !abilityPointBuy.legal;
  const currentEvaluation = evaluationAtHorizon(
    currentEvaluationResult,
    build?.effectiveLevel,
  );
  const planningEvaluation = evaluationAtHorizon(
    planningEvaluationResult,
    planningHorizon,
  );
  const selectedLevelEvaluation = evaluationAtHorizon(
    selectedLevelEvaluationResult,
    selectedLevel,
  );
  const initialLoadReady =
    initialLoadSettled ||
    (build !== undefined &&
      boundProfileResolution !== "pending" &&
      // Open once the current level is evaluated; a further planning
      // horizon keeps loading behind the Build tab's choice pane.
      (boundProfileResolution !== "available" ||
        entities.length === 0 ||
        currentEvaluation !== undefined ||
        evaluationStatus.startsWith(EVALUATION_FAILED_PREFIX)));
  useEffect(() => {
    if (initialLoadReady) setInitialLoadSettled(true);
  }, [initialLoadReady]);
  const loadingProgress = useLoadingProgress(
    packId,
    readyRulesClient,
    !initialLoadReady || planningEvaluation === undefined,
  );
  const byId = useMemo(
    () =>
      new Map(
        entities.map((entity) => [entity.id.toLocaleLowerCase(), entity]),
      ),
    [entities],
  );
  const cardPreferences = useMemo(
    () => ({
      resolveAbilityChoices,
      proficientEquipmentOnly,
      abbreviateAbilityValues,
    }),
    [abbreviateAbilityValues, proficientEquipmentOnly, resolveAbilityChoices],
  );
  const equipmentCardSettings = useMemo(
    () =>
      build === undefined || currentEvaluation === undefined
        ? undefined
        : evaluatedBuilderCardSettings(
            build,
            currentEvaluation,
            entities,
            cardPreferences,
          ),
    [build, cardPreferences, currentEvaluation, entities],
  );
  // The Build tab shows the same evaluated cards at the level being viewed.
  const buildEvaluation = selectedLevelEvaluation ?? currentEvaluation;
  const buildCardSettings = useMemo(
    () =>
      build === undefined || buildEvaluation === undefined
        ? authoredBuilderCardSettings(selectedLevel)
        : evaluatedBuilderCardSettings(
            build,
            buildEvaluation,
            entities,
            cardPreferences,
          ),
    [build, buildEvaluation, cardPreferences, entities, selectedLevel],
  );
  const carriedWallet =
    build === undefined
      ? undefined
      : resolveCharacterWallet(build, "carried").amount;
  const storedWallet =
    build === undefined
      ? undefined
      : resolveCharacterWallet(build, "stored").amount;
  const characterDetailLevelKey =
    characterDetailLevels(planningEvaluation).join(",");

  useEffect(() => {
    const client = rulesClient.current;
    if (
      evaluationBuild === undefined ||
      entities.length === 0 ||
      packId === undefined ||
      readyPackId !== packId ||
      client === undefined
    )
      return;
    const revision = evaluationRevision.current + 1;
    evaluationRevision.current = revision;
    // Superseded evaluations still queued in the single rules worker are
    // dropped when the next edit's requests go out (cleanup below).
    const superseded = new AbortController();
    const signal = superseded.signal;
    setEvaluationStatus("Evaluating current build and plan…");
    const project = (
      projectedBuild: CharacterBuild,
      role: "planning" | "current" | "selected",
    ): EvaluationInput => {
      const startedAt = performance.now();
      const input = projectBuildForEvaluation(projectedBuild, entities);
      recordLoadDuration("build-projection", startedAt, {
        role,
        level: projectedBuild.effectiveLevel,
      });
      return input;
    };
    // Dispatch order determines which evaluation the single rules worker
    // finishes first; see evaluationDispatchOrder. A horizon without its own
    // request reads the one it coincides with (builderEvaluationPlan).
    const plan = builderEvaluationPlan({
      workspace: workspaceTab,
      currentLevel: evaluationBuild.effectiveLevel,
      selectedLevel: detailLevel,
      planningHorizon,
      characterDetailLevels: characterDetailLevelKey
        .split(",")
        .filter(Boolean)
        .map(Number),
      expandedReplacementChoiceId,
    });
    const requests = new Map<
      EvaluationHorizonRole,
      Promise<EvaluatedCharacter>
    >();
    let planningInput: EvaluationInput | undefined;
    let planningRequest: BuilderEvaluationRequest | undefined;
    for (const request of plan.requests) {
      const input = project(
        builderRequestBuild(evaluationBuild, request),
        request.role,
      );
      if (request.role === "planning") {
        planningInput = input;
        planningRequest = request;
      }
      requests.set(
        request.role,
        client.evaluate(
          {
            ...input,
            candidateDetailLevels: request.candidateDetailLevels,
            ...(request.candidateDetailReplacementChoiceIds === undefined
              ? {}
              : {
                  candidateDetailReplacementChoiceIds:
                    request.candidateDetailReplacementChoiceIds,
                }),
            includePowers: false,
          },
          signal,
        ),
      );
    }
    // Results may come from the persistent cache without the worker building
    // its level snapshots; build them now, queued behind the visible
    // evaluations, so the first edit doesn't pay a cold evaluation. The
    // planning horizon's snapshots cover every lower level.
    if (!rulesCachesWarmed.current && planningInput !== undefined) {
      rulesCachesWarmed.current = true;
      client.warm?.(planningInput);
    }
    const planningLevels = planningRequest?.candidateDetailLevels ?? [];
    const planningReplacementChoiceIds =
      planningRequest?.candidateDetailReplacementChoiceIds ?? [];
    const planningPromise = requests.get("planning")!;
    const currentRequest = requests.get(plan.current) ?? planningPromise;
    const selectedLevelRequest = requests.get(plan.selected) ?? planningPromise;
    const publish = (
      request: Promise<EvaluatedCharacter>,
      setter: (evaluation: EvaluatedCharacter) => void,
    ) =>
      publishEvaluationResult(
        request,
        () => evaluationRevision.current === revision,
        setter,
        (evaluation) => {
          if (firstEvaluationRecorded.current) return;
          firstEvaluationRecorded.current = true;
          recordLoadDuration(
            "character-first-evaluation",
            characterLoadStartedAt.current,
            { characterId, level: evaluation.level },
          );
        },
      );
    const currentPublished = publish(currentRequest, (evaluation) => {
      evaluatedBuilds.current.set(evaluation, evaluationBuild);
      setCurrentEvaluation(evaluation);
    });
    const planningPublished = publish(planningPromise, (evaluation) => {
      planningDetail.current.set(evaluation, {
        workspace: workspaceTab,
        levels: planningLevels,
        replacementChoiceIds: planningReplacementChoiceIds,
      });
      setPlanningEvaluation(evaluation);
    });
    const selectedPublished = publish(
      selectedLevelRequest,
      setSelectedLevelEvaluation,
    );
    void Promise.all([currentPublished, planningPublished, selectedPublished])
      .then(() => {
        if (evaluationRevision.current === revision)
          setEvaluationStatus("Rules up to date");
      })
      .catch((reason: unknown) => {
        if (evaluationRevision.current !== revision || signal.aborted) return;
        setEvaluationStatus(
          `${EVALUATION_FAILED_PREFIX}${reason instanceof Error ? reason.message : String(reason)}`,
        );
      });
    // Abort after the next run has requested its evaluations, so identical
    // ones stay shared in the client instead of being cancelled and redone.
    return () => queueMicrotask(() => superseded.abort());
  }, [
    evaluationBuild,
    characterId,
    characterDetailLevelKey,
    contentDigest,
    entities,
    expandedReplacementChoiceId,
    packId,
    planningHorizon,
    readyPackId,
    detailLevel,
    workspaceTab,
  ]);

  useBuilderLibrarySummary({
    characters,
    character,
    evaluation: currentEvaluation,
    evaluatedBuild:
      currentEvaluation === undefined
        ? undefined
        : evaluatedBuilds.current.get(currentEvaluation),
    entities,
    saved: saveState.phase === "saved",
  });

  // Free items (legacy GiveFreebees): once the current level is evaluated
  // for exactly this build, give any FREEBEE item not yet marked as given.
  // It joins the edit that entitled the character to it, so undo removes
  // both together; the marker keeps a removed gift from coming back.
  useEffect(() => {
    if (build === undefined || currentEvaluation === undefined) return;
    if (evaluatedBuilds.current.get(currentEvaluation) !== evaluationBuild)
      return;
    if (currentEvaluation.level !== build.effectiveLevel) return;
    const command = freebeeGiftCommand(build, currentEvaluation, byId);
    if (command !== undefined) amend(command);
  }, [build, byId, currentEvaluation, evaluationBuild]);

  const levelChoices = useMemo(
    () => choicesAtLevel(selectedLevel, planningEvaluation),
    [planningEvaluation, selectedLevel],
  );
  // The Overview tab reads the planning evaluation the editor already holds
  // (it covers every level up to the character's); no evaluation of its own.
  const overviewLevels = useMemo(
    () =>
      workspaceTab !== "overview" ||
      build === undefined ||
      planningEvaluation === undefined
        ? undefined
        : buildOverview(planningEvaluation, build, byId),
    [build, byId, planningEvaluation, workspaceTab],
  );
  const characterDetailChoices = useMemo(
    () =>
      groupChoicesByLegacyWorkflow(
        (planningEvaluation?.choices ?? []).filter(isCharacterDetailChoice),
        { evaluation: planningEvaluation, byId },
      ).flatMap(({ choices }) => choices),
    [byId, planningEvaluation],
  );
  const unresolvedCharacterDetailChoices = useMemo(
    () =>
      characterDetailChoices.filter(
        (choice) =>
          choice.level <= (build?.effectiveLevel ?? selectedLevel) &&
          isUnresolvedChoice(choice),
      ),
    [build?.effectiveLevel, characterDetailChoices, selectedLevel],
  );
  const requiredClassDeityChoices = useMemo(
    () => levelChoices.filter(isRequiredClassDeityChoice),
    [levelChoices],
  );
  const deityAlignment = useMemo(
    () =>
      planningEvaluation === undefined
        ? undefined
        : deityAlignmentConstraint(planningEvaluation, entities),
    [entities, planningEvaluation],
  );
  const mechanicalLevelChoices = useMemo(
    () => levelChoices.filter((choice) => !isCharacterDetailChoice(choice)),
    [levelChoices],
  );
  const buildPresetChoices = useMemo(
    () => mechanicalLevelChoices.filter(isBuildPresetChoice),
    [mechanicalLevelChoices],
  );
  const primaryLevelChoices = useMemo(
    () => primaryLevelBuildChoices(levelChoices),
    [levelChoices],
  );
  const evaluatedLevelOneAbilityChoices = useMemo(
    () =>
      choicesAtLevel(1, selectedLevelEvaluation).filter(
        (choice) =>
          choice.type.trim().toLocaleLowerCase() === "race ability bonus",
      ),
    [selectedLevelEvaluation],
  );
  const raceAbilityChoice = evaluatedLevelOneAbilityChoices[0];
  const evaluatedRaceAbilitySelectionId =
    raceAbilityChoice === undefined || selectedLevelEvaluation === undefined
      ? undefined
      : selectedDefinitionId(raceAbilityChoice, selectedLevelEvaluation);
  const raceAbilitySelectionId =
    raceAbilityChoice !== undefined &&
    pendingLevelOneAbilitySelections.has(raceAbilityChoice.id)
      ? pendingLevelOneAbilitySelections.get(raceAbilityChoice.id)
      : evaluatedRaceAbilitySelectionId;
  const selectedRaceEntity = (() => {
    if (selectedLevelEvaluation === undefined) return undefined;
    const providerOccurrence =
      raceAbilityChoice === undefined
        ? undefined
        : selectedLevelEvaluation.occurrences.find(
            (occurrence) =>
              occurrence.id === raceAbilityChoice.providerOccurrenceId,
          );
    if (providerOccurrence !== undefined)
      return byId.get(providerOccurrence.definitionId.toLocaleLowerCase());
    for (const occurrence of selectedLevelEvaluation.occurrences) {
      const entity = byId.get(occurrence.definitionId.toLocaleLowerCase());
      if (entity?.type.trim().toLocaleLowerCase() === "race") return entity;
    }
    return undefined;
  })();
  useEffect(() => {
    setPendingLevelOneAbilitySelections((current) => {
      const next = new Map(current);
      let changed = false;
      for (const [choiceId, definitionId] of next) {
        const choice = evaluatedLevelOneAbilityChoices.find(
          (candidate) => candidate.id === choiceId,
        );
        if (
          choice === undefined ||
          selectedDefinitionId(choice, selectedLevelEvaluation!) ===
            definitionId
        ) {
          next.delete(choiceId);
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [
    evaluatedLevelOneAbilityChoices,
    rollbackRevision,
    selectedLevelEvaluation,
  ]);
  const pendingLevelOneAbilityDeltas = Object.fromEntries(
    ABILITY_SCORE_NAMES.map((ability) => {
      let delta = 0;
      for (const [
        choiceId,
        optimisticDefinitionId,
      ] of pendingLevelOneAbilitySelections) {
        const choice = evaluatedLevelOneAbilityChoices.find(
          (candidate) => candidate.id === choiceId,
        );
        const evaluatedDefinitionId =
          choice === undefined || selectedLevelEvaluation === undefined
            ? undefined
            : selectedDefinitionId(choice, selectedLevelEvaluation);
        delta +=
          abilityScoreAdjustment(
            optimisticDefinitionId === undefined
              ? undefined
              : byId.get(optimisticDefinitionId.toLocaleLowerCase()),
            ability,
          ) -
          abilityScoreAdjustment(
            evaluatedDefinitionId === undefined
              ? undefined
              : byId.get(evaluatedDefinitionId.toLocaleLowerCase()),
            ability,
          );
      }
      return [ability, delta] as const;
    }),
  );
  const levelChoicePresentation = presentLevelChoices(primaryLevelChoices);
  const {
    grouped: groupedLevelChoices,
    repeatedGroupByChoiceId,
    dependentFlowByChoiceId,
    presentationChoices,
  } = levelChoicePresentation;
  const legacyChoiceSections = levelChoiceSections(
    presentationChoices,
    requiredClassDeityChoices,
    { evaluation: planningEvaluation, byId },
  );
  const abilitySectionIndex = legacyChoiceSections.findIndex(({ section }) =>
    [
      "Ability Scores",
      "Companion",
      "Skills",
      "Powers",
      "Spellbook",
      "Feats",
    ].includes(section),
  );
  const displayedChoiceSections =
    selectedLevel !== 1 ||
    legacyChoiceSections.some(({ section }) => section === "Ability Scores")
      ? legacyChoiceSections
      : [
          ...legacyChoiceSections.slice(
            0,
            abilitySectionIndex < 0
              ? legacyChoiceSections.length
              : abilitySectionIndex,
          ),
          { section: "Ability Scores" as const, choices: [] },
          ...legacyChoiceSections.slice(
            abilitySectionIndex < 0
              ? legacyChoiceSections.length
              : abilitySectionIndex,
          ),
        ];
  const levelSectionTabs: readonly LevelChoiceTab[] =
    displayedChoiceSections.map(({ section }) => section);
  const levelChoiceEmptyState = showsLevelChoiceEmptyState(
    selectedLevel,
    displayedChoiceSections,
  );
  // What the level grants on its own, listed under its empty state.
  const emptyLevelGains = useMemo(
    () =>
      !levelChoiceEmptyState || planningEvaluation === undefined
        ? []
        : levelGains(planningEvaluation, selectedLevel, byId),
    [byId, levelChoiceEmptyState, planningEvaluation, selectedLevel],
  );
  const selectedChoice = primaryLevelChoices.find(
    (choice) => choice.id === selectedChoiceId,
  );
  // The unit root that shows the selected choice (itself, or the pick whose
  // flow it is a later step of).
  const selectedUnitRoot =
    selectedChoice === undefined
      ? undefined
      : presentationUnitRoot(selectedChoice, levelChoicePresentation);
  const selectedChoiceSection = displayedChoiceSections.find(({ choices }) =>
    choices.some(
      (choice) => choice.id === selectedChoiceId || choice === selectedUnitRoot,
    ),
  )?.section;
  const preferredLevelSection =
    displayedChoiceSections.find(
      ({ section, choices }) =>
        (section === "Ability Scores" &&
          selectedLevel === 1 &&
          abilityScoresIncomplete) ||
        presentedUnitChoices(choices, levelChoicePresentation).some(
          isUnresolvedChoice,
        ),
    )?.section ?? levelSectionTabs[0];
  const requestedLevelSection =
    selectedSectionByLevel[selectedLevel] ??
    (selectedChoiceSection === undefined ? undefined : selectedChoiceSection);
  const activeLevelSection =
    requestedLevelSection !== undefined &&
    levelSectionTabs.includes(requestedLevelSection)
      ? requestedLevelSection
      : preferredLevelSection;
  const activeChoiceSection = displayedChoiceSections.find(
    ({ section }) => section === activeLevelSection,
  );
  const activeSectionChoices = activeChoiceSection?.choices ?? [];
  const classChoicePlacementId = activeChoiceSection?.choices.find((choice) =>
    ["class", "hybrid class"].includes(choice.type.trim().toLocaleLowerCase()),
  )?.id;
  // Arriving at a tab selects its first unresolved choice, or none when
  // every choice is filled, so filled slots start folded to their picks.
  // A choice shown inside another's unit (step 2 of a feat's flow) counts as
  // on the tab, so an issue that leads to it keeps its unit open.
  const selectedChoiceOnTab = activeSectionChoices.some(
    (choice) => choice.id === selectedChoiceId || choice === selectedUnitRoot,
  );
  const activeSectionArrivalId = arrivalChoiceId(
    presentedUnitChoices(activeSectionChoices, levelChoicePresentation),
  );
  useEffect(() => {
    if (selectedChoiceOnTab) return;
    setSelectedChoiceId(activeSectionArrivalId);
  }, [activeSectionArrivalId, selectedChoiceOnTab]);
  // Only the first visit to a level tab in this editing session arrives
  // folded (its first unresolved slot open); a later visit, by any route,
  // reopens what was open when the player left and selects the same choice.
  // A Review's landing outranks the memory: it opens its own choice.
  const arrivedTabKey = `${selectedLevel}:${activeLevelSection ?? ""}`;
  const [levelTabVisits, setLevelTabVisits] = useViewState<
    ReadonlyMap<string, LevelTabVisit>
  >("build.level-tabs", () => new Map(), viewScope);
  const [arrivedAt, setArrivedAt] = useState<string>();
  if (arrivedAt !== arrivedTabKey) {
    setArrivedAt(arrivedTabKey);
    const remembered =
      buildLanding === undefined
        ? levelTabVisits.get(arrivedTabKey)
        : undefined;
    setAccordionOverride((current) =>
      arrivalAccordionOverride(current, arrivedTabKey, remembered),
    );
    if (remembered?.choiceId !== undefined)
      setSelectedChoiceId(remembered.choiceId);
  }
  // Lands once the Build tab shows the evaluated level with its full
  // candidate lists. A Review from another tab arrives with an evaluation
  // that lists only each table's picks; when the full lists come in, the
  // tables grow to the window's height and push a later step (Hybrid
  // Talent's choice under the feat table) out of view.
  const planningDetailFor =
    planningEvaluation === undefined
      ? undefined
      : planningDetail.current.get(planningEvaluation);
  useReviewLanding(
    buildLanding,
    workspaceTab === "build" &&
      planningDetailFor?.workspace === "build" &&
      planningDetailFor.levels.includes(selectedLevel) &&
      selectedLevelEvaluation !== undefined,
    () => setBuildLanding(undefined),
  );

  useEffect(() => {
    if (
      character === undefined ||
      // Until the level's choices are evaluated, the default section is
      // only a placeholder (the injected Ability Scores tab); writing it to
      // the URL would pin it as if the user had picked it.
      planningEvaluation === undefined ||
      navigation.workspace !== "build" ||
      (navigationLevel !== undefined && navigationLevel !== selectedLevel)
    )
      return;
    const canonicalSection =
      activeLevelSection === undefined
        ? undefined
        : levelChoiceTabSlug(activeLevelSection);
    // Skip when the URL already matches: replacing history with an identical
    // target can otherwise oscillate against the effect that reads the URL's
    // section back into selectedSectionByLevel, looping the two indefinitely.
    if (
      navigationLevel === selectedLevel &&
      navigationSection === canonicalSection
    )
      return;
    const canonical: BuilderNavigation = {
      workspace: "build",
      level: selectedLevel,
      ...(canonicalSection === undefined ? {} : { section: canonicalSection }),
    };
    onNavigate(characterId, canonical, true);
  }, [
    activeLevelSection,
    character,
    characterId,
    navigationLevel,
    navigationSection,
    navigation.workspace,
    onNavigate,
    planningEvaluation,
    selectedLevel,
  ]);

  // Clear the details while rendering the new level, before its tables mount
  // and show their selection; an effect would run after them and erase it.
  const [inspectedLevel, setInspectedLevel] = useState(selectedLevel);
  if (inspectedLevel !== selectedLevel) {
    setInspectedLevel(selectedLevel);
    setInspectedOption(undefined);
  }

  // A pick that opens a new step of its flow (Hybrid Talent's class feature
  // under the feat table) brings that step into view, as Review does. The
  // first evaluation published after a rules-changing edit is that edit's
  // result; compare its flow steps with the ones shown before it.
  const [pickAwaitingEvaluation, setPickAwaitingEvaluation] = useState(false);
  const [seenFlowSteps, setSeenFlowSteps] = useState<{
    readonly evaluation: EvaluatedCharacter;
    readonly level: number;
    readonly stepIds: ReadonlySet<string>;
  }>();
  if (
    planningEvaluation !== undefined &&
    seenFlowSteps?.evaluation !== planningEvaluation
  ) {
    setSeenFlowSteps({
      evaluation: planningEvaluation,
      level: selectedLevel,
      stepIds: dependentFlowStepIds(levelChoicePresentation),
    });
    if (pickAwaitingEvaluation) {
      setPickAwaitingEvaluation(false);
      const opened =
        seenFlowSteps?.level === selectedLevel
          ? openedFlowStepId(seenFlowSteps.stepIds, levelChoicePresentation)
          : undefined;
      if (opened !== undefined) landOnBuild([choiceSectionId(opened)], false);
    }
  }

  function dispatch(command: CharacterCommand): void {
    const active = transaction.current;
    const queue = saveQueue.current;
    if (active === undefined || queue === undefined) return;
    try {
      const previous = active.current;
      const next = active.dispatch(command);
      if (!sameRulesInputs(previous, next)) {
        setEvaluationStatus("Evaluating current build and plan…");
        setPickAwaitingEvaluation(true);
      }
      setRevision((value) => value + 1);
      queue.enqueue(next, "Saved locally");
    } catch (reason: unknown) {
      setSaveState({
        phase: "failed",
        message: `Change rejected: ${reason instanceof Error ? reason.message : String(reason)}`,
      });
    }
  }

  /** Applies a follow-up into the current undo step (see CharacterTransaction.amend). */
  function amend(command: CharacterCommand): void {
    const active = transaction.current;
    const queue = saveQueue.current;
    if (active === undefined || queue === undefined) return;
    try {
      const previous = active.current;
      const next = active.amend(command);
      if (!sameRulesInputs(previous, next))
        setEvaluationStatus("Evaluating current build and plan…");
      setRevision((value) => value + 1);
      queue.enqueue(next, "Saved locally");
    } catch (reason: unknown) {
      setSaveState({
        phase: "failed",
        message: `Change rejected: ${reason instanceof Error ? reason.message : String(reason)}`,
      });
    }
  }

  function selectRaceAbilityBonus(
    choice: EvaluatedChoice,
    definitionId: string | undefined,
  ): void {
    if (selectedLevelEvaluation === undefined || build === undefined) return;
    let command: CharacterCommand | undefined;
    if (definitionId === undefined) {
      command = unresolveEvaluatedChoiceCommand(
        build,
        choice,
        selectedLevelEvaluation,
        entities,
        `web:placeholder:${crypto.randomUUID()}`,
      );
    } else {
      const candidate = choice.candidates.find(
        (item) => item.definitionId === definitionId,
      );
      const definition = byId.get(definitionId.toLocaleLowerCase());
      const provider = selectedLevelEvaluation.occurrences.find(
        (occurrence) => occurrence.id === choice.providerOccurrenceId,
      );
      const buildProvider = findOccurrence(build, choice.providerOccurrenceId);
      if (
        definition === undefined ||
        (candidate !== undefined && !isCandidateSelectable(candidate))
      )
        return;
      command = commandForEvaluatedChoice(
        build,
        choice,
        selectedLevelEvaluation.occurrences,
        entities,
        {
          id: `web:${crypto.randomUUID()}`,
          identity: {
            definitionId: definition.id,
            name: definition.name,
            type: definition.type,
          },
          acquiredLevel:
            buildProvider?.acquiredLevel ??
            provider?.acquiredLevel ??
            selectedLevelEvaluation.level,
          legality:
            candidate === undefined ? "rules-legal" : pickLegality(candidate),
          children: [],
          unresolved: false,
        },
        (index) => `web:placeholder:${index}:${crypto.randomUUID()}`,
      );
    }
    if (command === undefined) return;
    setPendingLevelOneAbilitySelections((current) => {
      const next = new Map(current);
      next.set(choice.id, definitionId);
      return next;
    });
    dispatch(command);
  }

  function undo(): void {
    const active = transaction.current;
    const queue = saveQueue.current;
    if (active === undefined || queue === undefined || !active.canUndo) return;
    const previous = active.current;
    const next = active.undo();
    if (!sameRulesInputs(previous, next))
      setEvaluationStatus("Evaluating current build and plan…");
    setRevision((value) => value + 1);
    queue.enqueue(next, "Undo saved locally");
  }

  function redo(): void {
    const active = transaction.current;
    const queue = saveQueue.current;
    if (active === undefined || queue === undefined || !active.canRedo) return;
    const previous = active.current;
    const next = active.redo();
    if (!sameRulesInputs(previous, next))
      setEvaluationStatus("Evaluating current build and plan…");
    setRevision((value) => value + 1);
    queue.enqueue(next, "Redo saved locally");
  }

  if (loadError !== undefined)
    return (
      <main className="editor-page" id="main-content">
        <div className="error" role="alert">
          {loadError}
        </div>
      </main>
    );
  if (character === undefined || build === undefined || !initialLoadReady)
    return (
      <LoadingScreen
        className="editor-page"
        portraitFrame
        portraitUrl={character?.portrait?.renderedDataUrl}
        label={
          character === undefined
            ? "Loading character…"
            : `Loading ${characterDisplayName(character) || "character"}…`
        }
        detail={
          character === undefined
            ? undefined
            : loadingStepDetail(
                boundProfileResolution !== "pending",
                loadingProgress,
              )
        }
      />
    );

  const saving = saveState.phase === "saving";
  const entityOfType = (type: string) =>
    currentEvaluation?.occurrences
      .map((occurrence) =>
        byId.get(occurrence.definitionId.toLocaleLowerCase()),
      )
      .find(
        (entity) =>
          entity?.type.toLocaleLowerCase() === type.toLocaleLowerCase(),
      );
  // The import-time snapshot is only a fallback while no evaluation exists;
  // once one does, a removed race/class must not resurface from it.
  const race =
    currentEvaluation === undefined
      ? character.snapshot.details.Race
      : entityOfType("Race")?.name;
  const selectedClass = entityOfType("Class") ?? entityOfType("Hybrid Class");
  // The sheet's Class identity line: a hybrid reads "Artificer / Ardent".
  const className =
    currentEvaluation === undefined
      ? character.snapshot.details.Class
      : characterClassName(
          currentEvaluation.occurrences.flatMap((occurrence) => {
            const entity = byId.get(
              occurrence.definitionId.toLocaleLowerCase(),
            );
            return entity === undefined ? [] : [entity];
          }),
          byId,
        );
  const selectedClassKeyAbilities = classKeyAbilities(selectedClass);
  const keyAbilitiesSentence = classKeyAbilitiesSentence(
    selectedClass,
    selectedClassKeyAbilities,
  );
  const alignmentIssue =
    deityAlignment === undefined || planningEvaluation === undefined
      ? undefined
      : deityAlignmentIssue(deityAlignment, planningEvaluation, byId);
  const contentMissing = shouldShowBoundProfileWarning(boundProfileResolution);
  const boundContent = boundContentMessage(
    character.title,
    character.profileBinding === undefined
      ? undefined
      : boundContentReport(
          character.profileBinding,
          manifests,
          campaignRevisions?.revisions ?? [],
          boundProfileRestore,
        ),
  );
  const moveTargetLabel =
    updateTarget === undefined
      ? undefined
      : contentTargetLabel(
          updateTarget,
          activeBaseLayers({
            manifest: activeManifest,
            profile: activeProfile,
          }),
          manifests,
        );
  // Pages that can't be calculated without content say what is missing
  // and offer the fixes (the Build tab, Details' rules choices).
  const boundContentNotice =
    planningEvaluation === undefined && entities.length === 0 ? (
      <BoundContentNotice
        message={boundContent}
        {...(moveTargetLabel === undefined
          ? {}
          : {
              moveLabel: moveTargetLabel,
              onMove: () => navigateToTarget({ kind: "content-update" }),
            })}
      />
    ) : undefined;
  const evaluationFailure = evaluationStatus.startsWith(
    EVALUATION_FAILED_PREFIX,
  )
    ? evaluationStatus.slice(EVALUATION_FAILED_PREFIX.length)
    : undefined;
  const builderIssues = withCharacterIssues(
    builderIssueGroups({
      evaluation: planningEvaluation,
      byId,
      effectiveLevel: build.effectiveLevel,
      planningHorizon,
      abilityScoresIncomplete,
      abilityScoresHouseRuled,
      build,
    }),
    [
      // One cause, one issue: missing content outranks "content updated".
      ...(contentMissing
        ? [contentNotInstalledIssue(boundContent, moveTargetLabel)]
        : needsContentUpdate(character.profileBinding, updateTarget)
          ? [contentUpdateIssue(character.title)]
          : []),
      ...(evaluationFailure === undefined
        ? []
        : [evaluationFailedIssue(evaluationFailure)]),
      ...(alignmentIssue === undefined ? [] : [alignmentIssue]),
      // Without any content every holding would be "missing"; the
      // not-installed issue already covers that.
      ...(contentMissing || byId.size === 0
        ? []
        : missingHoldingContentIssues(build, byId)),
      ...unwieldableWeaponIssues(
        build,
        byId,
        currentEvaluation?.loadoutSlotContext,
      ),
    ],
  );
  const totalUnresolved = builderIssues.unresolved.length;
  const warningCount = builderIssues.warnings.length;
  const errorCount = builderIssues.errors.length;
  const houseRuleCount = builderIssues.houseRules.length;
  const contentUpdate = builderIssues.updates[0];
  const navigateToDiagnosticIssue = (issue: BuilderIssue): void =>
    navigateToTarget(issue.target);
  // Where an issue's Review or an Overview row leads: the choice's own
  // tab, level and section, landing on it (review-landing.ts).
  const navigateToTarget = (target: BuilderIssueTarget | undefined): void => {
    setAccordionOverride(undefined);
    if (target?.kind === "settings") {
      window.location.hash = settingsHash(target.section);
      return;
    }
    if (target?.kind === "content-update") {
      setReviewingContentUpdate(true);
      return;
    }
    setBuildLanding(undefined);
    if (target?.kind === "inventory") {
      const { entryId } = target;
      setInventoryFocus((current) => ({
        entryId,
        request: (current?.request ?? 0) + 1,
      }));
      onNavigate(characterId, { workspace: "equipment" });
      return;
    }
    if (target?.kind === "abilities") {
      setSelectedLevel(1);
      setSelectedSectionByLevel((current) => ({
        ...current,
        1: "Ability Scores",
      }));
      landOnBuild(
        [BASE_ABILITIES_SECTION_ID, levelTabPanelId(1, "Ability Scores")],
        true,
      );
      onNavigate(characterId, {
        workspace: "build",
        level: 1,
        section: "ability-scores",
      });
      return;
    }
    if (target?.kind === "level-section") {
      const { level, section } = target;
      setSelectedLevel(level);
      setSelectedSectionByLevel((current) => ({
        ...current,
        [level]: section,
      }));
      landOnBuild([levelTabPanelId(level, section)], true);
      onNavigate(characterId, {
        workspace: "build",
        level,
        section: levelChoiceTabSlug(section),
      });
      return;
    }
    if (target?.kind !== "choice") return;
    const choice = planningEvaluation?.choices.find(
      (candidate) => candidate.id === target.choiceId,
    );
    if (choice === undefined) return;
    if (isCharacterDetailChoice(choice)) {
      setSelectedChoiceId(choice.id);
      setDetailsReview((current) => ({
        choiceId: choice.id,
        request: (current?.request ?? 0) + 1,
      }));
      onNavigate(characterId, { workspace: "details" });
      return;
    }
    if (isOptionalRetrainingChoice(choice)) {
      setRetrainingLevel(choice.level);
      setRetrainingReview((current) => ({
        level: choice.level,
        request: (current?.request ?? 0) + 1,
      }));
      onNavigate(characterId, { workspace: "retraining", level: choice.level });
      return;
    }
    // The tab that presents the choice, which for a choice granted by
    // another pick (a feat's class feature) is the granting pick's tab.
    const presentation = presentLevelChoices(
      choicesAtLevel(choice.level, planningEvaluation).filter(
        isPrimaryBuildChoice,
      ),
    );
    const section = presentedChoiceSection(choice, presentation);
    setSelectedLevel(choice.level);
    setSelectedChoiceId(choice.id);
    landOnBuild(
      reviewLandingElementIds(
        choice,
        presentation,
        levelTabPanelId(choice.level, section),
      ),
      true,
    );
    setSelectedSectionByLevel((current) => ({
      ...current,
      [choice.level]: section,
    }));
    onNavigate(characterId, {
      workspace: "build",
      level: choice.level,
      section: levelChoiceTabSlug(section),
    });
  };
  const activateLevelSection = (section: LevelChoiceTab): void => {
    setAccordionOverride(undefined);
    setBuildLanding(undefined);
    setSelectedSectionByLevel((current) => ({
      ...current,
      [selectedLevel]: section,
    }));
    setInspectedOption(undefined);
    const sectionChoices =
      displayedChoiceSections.find((group) => group.section === section)
        ?.choices ?? [];
    setSelectedChoiceId(
      arrivalChoiceId(
        presentedUnitChoices(sectionChoices, levelChoicePresentation),
      ),
    );
    onNavigate(characterId, {
      workspace: "build",
      level: selectedLevel,
      section: levelChoiceTabSlug(section),
    });
  };

  const selectLevel = (
    level: number,
    requestedSection?: LevelChoiceTab,
  ): void => {
    setAccordionOverride(undefined);
    setBuildLanding(undefined);
    try {
      const command = planningHorizonCommand(
        build,
        level,
        entities,
        (addedLevel) => `web:level:${addedLevel}:${crypto.randomUUID()}`,
      );
      if (command !== undefined) dispatch(command);
      const choices = choicesAtLevel(level, planningEvaluation).filter(
        (choice) =>
          (!isCharacterDetailChoice(choice) ||
            isRequiredClassDeityChoice(choice)) &&
          !isBuildPresetChoice(choice),
      );
      const primary = choices.filter(
        (choice) => !isOptionalRetrainingChoice(choice),
      );
      const ordered = groupChoicesByLegacyWorkflow(primary, {
        evaluation: planningEvaluation,
        byId,
      }).flatMap(({ choices: sectionChoices }) => sectionChoices);
      const presentation = presentLevelChoices(primary);
      const rememberedSection =
        requestedSection ?? selectedSectionByLevel[level];
      const destinationChoices =
        rememberedSection === undefined
          ? ordered
          : ordered.filter(
              (choice) =>
                (isRequiredClassDeityChoice(choice)
                  ? "Class"
                  : presentedChoiceSection(choice, presentation)) ===
                rememberedSection,
            );
      setSelectedLevel(level);
      setSelectedChoiceId(arrivalChoiceId(destinationChoices));
      if (requestedSection !== undefined)
        setSelectedSectionByLevel((current) => ({
          ...current,
          [level]: requestedSection,
        }));
      onNavigate(characterId, {
        workspace: "build",
        level,
        ...(rememberedSection === undefined
          ? {}
          : { section: levelChoiceTabSlug(rememberedSection) }),
      });
    } catch (reason: unknown) {
      setSaveState({
        phase: "failed",
        message: reason instanceof Error ? reason.message : String(reason),
      });
    }
  };

  const changeCurrentLevel = (level: number): void => {
    try {
      if (level > build.levels.length) {
        dispatch(
          jumpToLevelCommand(
            build,
            level,
            entities,
            (addedLevel) => `web:level:${addedLevel}:${crypto.randomUUID()}`,
          ),
        );
      } else {
        dispatch({ kind: "set-effective-level", level });
      }
      setSelectedLevel(level);
      if (workspaceTab === "build")
        onNavigate(characterId, { workspace: "build", level }, true);
    } catch (reason: unknown) {
      setSaveState({
        phase: "failed",
        message: reason instanceof Error ? reason.message : String(reason),
      });
    }
  };

  // The choices a level-tab unit renders together (a repeated group shares
  // one table, a dependent flow one section…), keyed by its first choice.
  const unitChoicesFor = (
    choice: EvaluatedChoice,
  ): readonly EvaluatedChoice[] =>
    presentationUnit(choice, levelChoicePresentation);
  // A tab shows at most one table at a time: each table unit (even a tab's
  // only one) folds to an accordion heading (title, picks, status), and the
  // open heading folds away again. Unless the user picks a heading, the open
  // one is the tab's selected choice (first unresolved on arrival, never
  // moved by selecting), so the page doesn't jump on its own; a tab whose
  // slots are all filled arrives with every item folded to its picks. At
  // level 1 the Class tab's starting presets are an item too, closed by
  // default.
  const presetsInAccordion =
    activeLevelSection === "Class" &&
    selectedLevel === 1 &&
    buildPresetChoices.some((choice) =>
      choice.candidates.some((candidate) => candidate.eligible),
    );
  const accordionUnits = (() => {
    if (activeChoiceSection === undefined) return [];
    const seen = new Set<string>();
    const units: (readonly EvaluatedChoice[])[] = [];
    for (const choice of activeChoiceSection.choices) {
      if (
        selectedLevel === 1 &&
        choice.type.trim().toLocaleLowerCase() === "race ability bonus"
      )
        continue;
      const unit = unitChoicesFor(choice);
      if (seen.has(unit[0]!.id)) continue;
      seen.add(unit[0]!.id);
      if (
        unit !== groupedLevelChoices.skillTraining &&
        !unit.every((item) => isAbilityIncreaseChoiceType(item.type)) &&
        unit.some((item) => choiceSelectionTableKind(item) !== undefined)
      )
        units.push(unit);
    }
    return units;
  })();
  const accordionTabKey = arrivedTabKey;
  const unitUnresolved = (unit: readonly EvaluatedChoice[]) =>
    unit.some(
      (item) => item.level <= build.effectiveLevel && isUnresolvedChoice(item),
    );
  const defaultAccordionKey = defaultAccordionUnit(
    accordionUnits,
    selectedChoiceId,
    unitUnresolved,
  )?.[0]?.id;
  const openAccordionKey =
    accordionOverride?.tab === accordionTabKey
      ? accordionOverride.key
      : defaultAccordionKey;
  const toggleAccordion = (key: string, firstChoiceId?: string) => {
    if (openAccordionKey === key) {
      setAccordionOverride({ tab: accordionTabKey, key: null });
      // No table is left to fill the details pane, so empty it.
      setInspectedOption(undefined);
      return;
    }
    setAccordionOverride({ tab: accordionTabKey, key });
    if (firstChoiceId !== undefined) setSelectedChoiceId(firstChoiceId);
  };
  const renderAccordionItem = ({
    key,
    title,
    picks,
    status,
    onToggle,
    children,
  }: {
    readonly key: string;
    readonly title: string;
    readonly picks: string;
    readonly status?: "complete" | "unresolved" | "house-rule" | undefined;
    readonly onToggle: () => void;
    readonly children: ReactNode;
  }) => {
    return (
      <ChoiceAccordionItem
        key={`accordion:${key}`}
        open={openAccordionKey === key}
        title={title}
        picks={picks}
        status={status}
        onToggle={onToggle}
      >
        {children}
      </ChoiceAccordionItem>
    );
  };
  const renderPrimaryChoice = (
    choice: EvaluatedChoice,
    omitIndividualHeading = false,
  ) => {
    const element = renderPrimaryChoiceUnit(choice, omitIndividualHeading);
    if (element === null || planningEvaluation === undefined) return element;
    const unit = accordionUnits.find((candidate) => candidate.includes(choice));
    if (unit === undefined) return element;
    const picks = presentationUnitPicks(
      unit,
      levelChoicePresentation,
      planningEvaluation,
      byId,
      build,
    );
    return renderAccordionItem({
      key: unit[0]!.id,
      title: presentationUnitTitle(
        unit,
        levelChoicePresentation,
        planningEvaluation,
        byId,
      ),
      picks: picks ?? NO_PICKS_LABEL,
      status: presentationUnitStatus(
        unit,
        planningEvaluation,
        build.effectiveLevel,
        picks,
      ),
      onToggle: () => toggleAccordion(unit[0]!.id, unit[0]!.id),
      children: element,
    });
  };
  const renderPrimaryChoiceUnit = (
    choice: EvaluatedChoice,
    omitIndividualHeading = false,
  ) => {
    if (planningEvaluation === undefined) return null;
    if (groupedLevelChoices.backgrounds.includes(choice))
      return choice === groupedLevelChoices.backgrounds[0] ? (
        <BackgroundChoiceGroup
          key="backgrounds"
          choices={groupedLevelChoices.backgrounds}
          evaluation={planningEvaluation}
          build={build}
          entities={entities}
          byId={byId}
          rollbackRevision={rollbackRevision}
          onDispatch={dispatch}
        />
      ) : null;
    if (groupedLevelChoices.skillTraining.includes(choice))
      return choice === groupedLevelChoices.skillTraining[0] ? (
        <SkillTrainingEditor
          key="skill-training"
          choices={groupedLevelChoices.skillTraining}
          evaluation={planningEvaluation}
          build={build}
          entities={entities}
          byId={byId}
          rollbackRevision={rollbackRevision}
          onDispatch={dispatch}
        />
      ) : null;
    const repeated = repeatedGroupByChoiceId.get(choice.id);
    if (repeated !== undefined)
      return choice !== repeated[0] ? null : repeated.every((item) =>
          isAbilityIncreaseChoiceType(item.type),
        ) ? (
        selectedLevelEvaluation === undefined ? null : (
          <AbilityIncreaseEditor
            key={choice.id}
            choices={repeated}
            evaluation={selectedLevelEvaluation}
            build={build}
            entities={entities}
            byId={byId}
            keyAbilities={selectedClassKeyAbilities}
            keyAbilitiesSentence={keyAbilitiesSentence}
            rollbackRevision={rollbackRevision}
            onDispatch={dispatch}
          />
        )
      ) : (
        <RepeatedChoiceGroup
          key={choice.id}
          choices={repeated}
          evaluation={planningEvaluation}
          build={build}
          entities={entities}
          byId={byId}
          rollbackRevision={rollbackRevision}
          onDispatch={dispatch}
        />
      );
    const flow = dependentFlowByChoiceId.get(choice.id);
    if (flow !== undefined)
      return choice === flow[0] ? (
        <ChoiceFlowSection
          key={choice.id}
          choices={flow}
          evaluation={planningEvaluation}
          build={build}
          entities={entities}
          byId={byId}
          rollbackRevision={rollbackRevision}
          onDispatch={dispatch}
        />
      ) : null;
    const houseRule = selectedChoiceIsHouseRule(choice, planningEvaluation);
    return (
      <section
        {...(omitIndividualHeading
          ? {
              "aria-label": contextualChoiceTitle(
                choice,
                planningEvaluation,
                byId,
              ),
            }
          : { "aria-labelledby": `${choiceSectionId(choice.id)}-heading` })}
        className={`level-choice-section${selectedLevel <= build.effectiveLevel && isUnresolvedChoice(choice) ? " choice-section-incomplete" : ""}`}
        id={choiceSectionId(choice.id)}
        key={choice.id}
        tabIndex={-1}
      >
        {omitIndividualHeading ? null : (
          <header>
            <div>
              <h4
                className="selection-section-heading"
                id={`${choiceSectionId(choice.id)}-heading`}
              >
                {contextualChoiceTitle(choice, planningEvaluation, byId)}
              </h4>
            </div>
            {houseRule ? (
              <span className="attention-badge">
                <Icon name="house" /> House rule
              </span>
            ) : isUnresolvedChoice(choice) ? (
              <span className="visually-hidden">Incomplete</span>
            ) : null}
          </header>
        )}
        <ChoiceEditor
          choice={choice}
          evaluation={planningEvaluation}
          build={build}
          entities={entities}
          byId={byId}
          disabled={false}
          hideSelectionLabel
          keyAbilities={
            legacyChoiceSection(choice) === "Ability Scores"
              ? selectedClassKeyAbilities
              : []
          }
          rollbackRevision={rollbackRevision}
          {...(choice.type.trim().toLocaleLowerCase() === "race ability bonus"
            ? {
                onOptimisticSelectionChange: (
                  definitionId: string | undefined,
                ) =>
                  setPendingLevelOneAbilitySelections((current) => {
                    const next = new Map(current);
                    next.set(choice.id, definitionId);
                    return next;
                  }),
              }
            : {})}
          onDispatch={dispatch}
        />
      </section>
    );
  };

  const diagnosticGroups: readonly {
    title: string;
    description: string;
    issues: readonly BuilderIssue[];
  }[] = [
    {
      title: "Unresolved choices",
      description:
        "Required choices that must be completed for the character's current level.",
      issues: builderIssues.unresolved,
    },
    {
      title: "Errors",
      description: "Problems that prevent reliable rules evaluation.",
      issues: builderIssues.errors,
    },
    {
      title: "Warnings",
      description:
        "Rules the evaluator preserved but cannot fully verify or calculate.",
      issues: builderIssues.warnings,
    },
  ];
  const renderIssueList = (issues: readonly BuilderIssue[]) => (
    <ul className="diagnostic-list">
      {issues.map((issue) => (
        <li key={issue.key}>
          <div>
            <strong>{issue.title}</strong>
            <p>{issue.detail}</p>
            <p className="diagnostic-effect">
              <strong>Effect:</strong> {issue.effect}
            </p>
          </div>
          {issue.target === undefined && issue.removal === undefined ? null : (
            <div className="diagnostic-actions">
              {issue.target === undefined ? null : (
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => navigateToDiagnosticIssue(issue)}
                >
                  Review
                </button>
              )}
              {issue.removal === undefined
                ? null
                : (() => {
                    const { occurrenceId } = issue.removal;
                    const armed = issueRemoval.isArmed(issue.key);
                    return (
                      <button
                        className="secondary-button danger-action"
                        type="button"
                        data-issue-remove-trigger={issue.key}
                        data-armed={armed || undefined}
                        aria-label={
                          armed
                            ? `Confirm removing ${issue.title}`
                            : `Remove ${issue.title}`
                        }
                        title={
                          armed
                            ? "Click again to remove it from the character"
                            : "Remove it from the character"
                        }
                        onClick={() => {
                          if (!armed) {
                            issueRemoval.arm(issue.key);
                            return;
                          }
                          issueRemoval.disarm();
                          dispatch({
                            kind: "remove-occurrence",
                            occurrenceId,
                          });
                        }}
                      >
                        {armed ? "Click again to remove" : "Remove"}
                      </button>
                    );
                  })()}
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  // The level picker shows progress only (done, unresolved, planned).
  // Warnings, errors and house rules live in the tab bar's badges and their
  // pages, whose Review buttons jump to the choice.
  const levelPlanEntries: readonly LevelPickerEntry[] =
    planningEvaluation === undefined
      ? []
      : Array.from(
          { length: MAX_CHARACTER_LEVEL },
          (_, index) => index + 1,
        ).map((level) => {
          const choices = choicesAtLevel(level, planningEvaluation);
          const timelineChoices = choices.filter(
            (choice) =>
              !isOptionalRetrainingChoice(choice) &&
              (!isCharacterDetailChoice(choice) ||
                isRequiredClassDeityChoice(choice)) &&
              !isBuildPresetChoice(choice),
          );
          const progress = levelChoiceProgress(timelineChoices);
          const unresolved =
            timelineChoices.filter(isUnresolvedChoice).length +
            (level === 1 && abilityScoresIncomplete ? 1 : 0);
          const status = levelRailChoiceStatus(
            timelineChoices,
            level <= build.effectiveLevel,
            level === 1 && abilityScoresIncomplete ? 1 : 0,
          );
          const statusLabel =
            status === "future"
              ? "no choices made"
              : status === "planned-complete"
                ? `all ${progress.required} choices complete`
                : status === "planned-partial"
                  ? `${progress.completed} of ${progress.required} choices complete`
                  : status === "incomplete"
                    ? `${unresolved} unresolved`
                    : "complete";
          return { level, status, statusLabel };
        });

  const equipmentWallet: EquipmentWalletView | undefined =
    carriedWallet === undefined || storedWallet === undefined
      ? undefined
      : {
          carried: {
            copper: carriedWallet.cp,
            silver: carriedWallet.sp,
            gold: carriedWallet.gp,
            platinum: carriedWallet.pp,
            astral: carriedWallet.ad,
          },
          stored: {
            copper: storedWallet.cp,
            silver: storedWallet.sp,
            gold: storedWallet.gp,
            platinum: storedWallet.pp,
            astral: storedWallet.ad,
          },
        };
  const setWalletAmounts = (nextWallet: EquipmentWalletView): void => {
    const amount = (location: "carried" | "stored") => ({
      cp: Math.max(0, Math.trunc(nextWallet[location].copper)),
      sp: Math.max(0, Math.trunc(nextWallet[location].silver)),
      gp: Math.max(0, Math.trunc(nextWallet[location].gold)),
      pp: Math.max(0, Math.trunc(nextWallet[location].platinum)),
      ad: Math.max(0, Math.trunc(nextWallet[location].astral)),
    });
    dispatch({
      kind: "batch",
      commands: (["carried", "stored"] as const).map((location) => ({
        kind: "set-text" as const,
        name: currentWalletTextKey(build, location),
        value: formatLegacyCurrency(amount(location)),
      })),
    });
  };
  const adjustMoney = (
    coins: CoinAdjustment,
    location: "carried" | "stored" | undefined,
  ): string | undefined => {
    const activeBuild = transaction.current?.current;
    if (activeBuild === undefined) return "Character funds are not available";
    const carried = resolveCharacterWallet(activeBuild, "carried").amount;
    const stored = resolveCharacterWallet(activeBuild, "stored").amount;
    let adjusted: ReturnType<typeof adjustWalletCoins>;
    try {
      // Quick adjust changes the coin typed; it never re-mints the wallet.
      if (location === undefined)
        // Merged funds: spend carried coins first, then stored.
        adjusted = adjustWalletCoins(carried, stored, coins);
      else {
        // Separate funds: adjust only the location the wallet shows.
        const one = adjustWalletCoins(
          location === "carried" ? carried : stored,
          ZERO_CURRENCY,
          coins,
        ).carried;
        adjusted =
          location === "carried"
            ? { carried: one, stored }
            : { carried, stored: one };
      }
    } catch (reason: unknown) {
      return reason instanceof Error
        ? reason.message
        : "Currency adjustment was rejected";
    }
    dispatch({
      kind: "batch",
      commands: [
        {
          kind: "set-text",
          name: currentWalletTextKey(activeBuild, "carried"),
          value: formatLegacyCurrency(adjusted.carried),
        },
        {
          kind: "set-text",
          name: currentWalletTextKey(activeBuild, "stored"),
          value: formatLegacyCurrency(adjusted.stored),
        },
      ],
    });
    return undefined;
  };

  const levelPicker = (
    <LevelPicker
      disabled={entities.length === 0}
      entries={levelPlanEntries}
      selectedLevel={selectedLevel}
      tiers={CHARACTER_TIERS}
      onSelect={(level) => selectLevel(level)}
    />
  );

  return (
    <BuilderCardContext.Provider value={buildCardSettings}>
      <main
        aria-busy={saving}
        className="editor-page modern-builder"
        id="main-content"
      >
        <div className="builder-layout">
          <BuilderSidebar>
            <header className="builder-sidebar-identity">
              <PortraitEditor
                name={character.title}
                portrait={character.portrait}
                onSave={async (portrait) => {
                  await persistCharacterDraft(characters, characterId);
                  setCharacter(
                    await characters.updateMetadata(characterId, { portrait }),
                  );
                }}
              />
              <h2 className="builder-character-name-heading">
                <CharacterTextField
                  className="builder-character-name"
                  fitContent
                  label="Character name"
                  name="Name"
                  value={characterDisplayName({
                    build,
                    title: character.title,
                  })}
                  visuallyHideLabel
                  onDispatch={dispatch}
                />
              </h2>
              {/* Race, class and level; the level changes from the tab
                  bar's Change level menu (a rare, build-wide change). */}
              <p className="builder-character-facts">
                {characterHeaderSubtitle(race, className, build.effectiveLevel)}
              </p>
            </header>
            <div className="builder-sidebar-panel">
              <BuilderCharacterStats evaluation={currentEvaluation} />
              {equipmentWallet !== undefined ? (
                <CharacterWallet
                  wallet={equipmentWallet}
                  mergeFunds={mergeFunds}
                  onSetWallet={setWalletAmounts}
                  onAdjustMoney={adjustMoney}
                />
              ) : null}
            </div>
            <BuildVersion />
          </BuilderSidebar>
          <div className="builder-main">
            {sharing ? (
              <ShareCharacterDialog
                characterId={characterId}
                characterName={
                  characterDisplayName({ build, title: character.title }) ||
                  "character"
                }
                enabled={characterShare}
                share={shareSaved}
                onClose={() => setSharing(false)}
              />
            ) : null}
            {settingLevel ? (
              <SetLevelDialog
                name={
                  characterDisplayName({ build, title: character.title }) ||
                  "This character"
                }
                currentLevel={build.effectiveLevel}
                tiers={CHARACTER_TIERS}
                entries={levelPlanEntries}
                onCancel={() => setSettingLevel(false)}
                onSet={(level) => {
                  setSettingLevel(false);
                  changeCurrentLevel(level);
                }}
              />
            ) : null}
            {reviewingContentUpdate &&
            character !== undefined &&
            updateTarget !== undefined ? (
              <ContentUpdateDialog
                character={character}
                target={updateTarget}
                rulesClient={readyRulesClient}
                onClose={() => setReviewingContentUpdate(false)}
                onUpdated={() => {
                  setReviewingContentUpdate(false);
                  setReloadKey((key) => key + 1);
                }}
              />
            ) : null}
            {campaignChange !== undefined && character !== undefined ? (
              <ContentUpdateDialog
                character={character}
                target={campaignChange}
                rulesClient={readyRulesClient}
                onClose={() => setCampaignChange(undefined)}
                onUpdated={() => {
                  setCampaignChange(undefined);
                  setReloadKey((key) => key + 1);
                }}
              />
            ) : null}

            <div className="builder-tabs-bar">
              <div
                aria-label="Character editor sections"
                className="builder-tabs"
                role="tablist"
              >
                <button
                  aria-selected={workspaceTab === "build"}
                  role="tab"
                  title="Build"
                  type="button"
                  onClick={() =>
                    onNavigate(characterId, {
                      workspace: "build",
                      level: selectedLevel,
                      ...(activeLevelSection === undefined
                        ? {}
                        : { section: levelChoiceTabSlug(activeLevelSection) }),
                    })
                  }
                >
                  <Icon name="level" />
                  <span className="builder-tab-label">Build</span>
                </button>
                <button
                  aria-selected={workspaceTab === "overview"}
                  role="tab"
                  title="Overview"
                  type="button"
                  onClick={() =>
                    onNavigate(characterId, { workspace: "overview" })
                  }
                >
                  <Icon name="list-checks" />
                  <span className="builder-tab-label">Overview</span>
                </button>
                <button
                  aria-selected={workspaceTab === "details"}
                  role="tab"
                  title="Details"
                  type="button"
                  onClick={() =>
                    onNavigate(characterId, { workspace: "details" })
                  }
                >
                  <Icon name="details" />
                  <span className="builder-tab-label">Details</span>
                  {unresolvedCharacterDetailChoices.length > 0 ? (
                    <span
                      aria-label="Details has unresolved required choices"
                      className="tab-attention"
                      title="Details has unresolved required choices"
                    >
                      <Icon name="circle-help" />
                    </span>
                  ) : null}
                </button>
                <button
                  aria-selected={
                    navigation.workspace === "equipment" &&
                    navigation.loadout === true
                  }
                  role="tab"
                  title="Loadout"
                  type="button"
                  onClick={() =>
                    onNavigate(characterId, {
                      workspace: "equipment",
                      loadout: true,
                    })
                  }
                >
                  <Icon name="sword" />
                  <span className="builder-tab-label">Loadout</span>
                </button>
                <button
                  aria-selected={
                    navigation.workspace === "equipment" &&
                    navigation.loadout !== true
                  }
                  role="tab"
                  title="Inventory"
                  type="button"
                  onClick={() =>
                    onNavigate(characterId, { workspace: "equipment" })
                  }
                >
                  <Icon name="handbag" />
                  <span className="builder-tab-label">Inventory</span>
                </button>
                <button
                  aria-selected={workspaceTab === "shop"}
                  role="tab"
                  title="Shop"
                  type="button"
                  onClick={() => onNavigate(characterId, { workspace: "shop" })}
                >
                  <Icon name="shopping-cart" />
                  <span className="builder-tab-label">Shop</span>
                </button>
                {/* Least used, so last. */}
                <button
                  aria-selected={workspaceTab === "retraining"}
                  role="tab"
                  title="Retraining"
                  type="button"
                  onClick={() =>
                    onNavigate(characterId, {
                      workspace: "retraining",
                      level: retrainingLevel ?? selectedLevel,
                    })
                  }
                >
                  <Icon name="undo" />
                  <span className="builder-tab-label">Retraining</span>
                </button>
              </div>
              <div aria-label="Builder status" className="builder-status">
                {totalUnresolved > 0 ? (
                  <button
                    aria-label={`${totalUnresolved} unresolved ${totalUnresolved === 1 ? "choice" : "choices"}, open diagnostics`}
                    className="builder-health builder-health-attention"
                    title={`${totalUnresolved} unresolved ${totalUnresolved === 1 ? "choice" : "choices"}`}
                    type="button"
                    onClick={() =>
                      onNavigate(characterId, { workspace: "diagnostics" })
                    }
                  >
                    <Icon name="circle-help" />
                    <span aria-hidden="true">{totalUnresolved}</span>
                  </button>
                ) : null}
                {warningCount > 0 ? (
                  <button
                    aria-label={`${warningCount} ${warningCount === 1 ? "warning" : "warnings"}, open diagnostics`}
                    className="builder-health builder-health-warning"
                    title={`${warningCount} ${warningCount === 1 ? "warning" : "warnings"}`}
                    type="button"
                    onClick={() =>
                      onNavigate(characterId, { workspace: "diagnostics" })
                    }
                  >
                    <Icon name="warning" />
                    <span aria-hidden="true">{warningCount}</span>
                  </button>
                ) : null}
                {errorCount > 0 ? (
                  <button
                    aria-label={`${errorCount} ${errorCount === 1 ? "error" : "errors"}, open diagnostics`}
                    className="builder-health builder-health-error"
                    title={`${errorCount} ${errorCount === 1 ? "evaluation error" : "evaluation errors"}`}
                    type="button"
                    onClick={() =>
                      onNavigate(characterId, { workspace: "diagnostics" })
                    }
                  >
                    <Icon name="circle-x" />
                    <span aria-hidden="true">{errorCount}</span>
                  </button>
                ) : null}
                {contentUpdate === undefined ? null : (
                  <button
                    aria-label="Game content update available, review it"
                    className="builder-health builder-health-update"
                    title="Review the game content update. Until you apply it, rules, powers and items stay as they were."
                    type="button"
                    onClick={() => navigateToDiagnosticIssue(contentUpdate)}
                  >
                    <Icon name="archive-restore" />
                  </button>
                )}
                {houseRuleCount > 0 ? (
                  <button
                    aria-label={`${houseRuleCount} ${houseRuleCount === 1 ? "house rule" : "house rules"}, open house rules`}
                    className="builder-health builder-health-house-rule"
                    title={`${houseRuleCount} ${houseRuleCount === 1 ? "house rule" : "house rules"}`}
                    type="button"
                    onClick={() =>
                      onNavigate(characterId, { workspace: "house-rules" })
                    }
                  >
                    <Icon name="house" />
                    <span aria-hidden="true">{houseRuleCount}</span>
                  </button>
                ) : null}
                <span
                  aria-live={
                    saveState.phase === "failed" ? "assertive" : "polite"
                  }
                  className={`save-status save-${saveState.phase}`}
                  role={saveState.phase === "failed" ? "alert" : "status"}
                  title={saveState.message}
                >
                  <Icon name={saveStateIconName(saveState.phase)} />
                  <span className="visually-hidden">{saveState.message}</span>
                </span>
                <button
                  aria-label="Undo"
                  className="icon-only-button button-icon"
                  type="button"
                  disabled={!transaction.current?.canUndo}
                  title="Undo"
                  onClick={undo}
                >
                  <Icon name="undo" />
                </button>
                <button
                  aria-label="Redo"
                  className="icon-only-button button-icon"
                  type="button"
                  disabled={!transaction.current?.canRedo}
                  title="Redo"
                  onClick={redo}
                >
                  <Icon name="redo" />
                </button>
                <span aria-hidden="true" className="builder-actions-divider" />
                <ActionMenu
                  icon="change-level"
                  label="Change level"
                  menuLabel="Change level"
                  triggerClassName="icon-only-button button-icon"
                  items={[
                    {
                      label:
                        build.effectiveLevel >= MAX_CHARACTER_LEVEL
                          ? `Level up (${MAX_CHARACTER_LEVEL} is the highest)`
                          : `Level up to ${build.effectiveLevel + 1}`,
                      disabled:
                        entities.length === 0 ||
                        build.effectiveLevel >= MAX_CHARACTER_LEVEL,
                      onSelect: () =>
                        changeCurrentLevel(build.effectiveLevel + 1),
                    },
                    {
                      label: "Set level…",
                      disabled: entities.length === 0,
                      onSelect: () => setSettingLevel(true),
                    },
                  ]}
                />
                <a
                  aria-label="Character sheet"
                  className="icon-only-button button-icon"
                  href={`#/characters/${encodeURIComponent(characterId)}?preview=1`}
                  title="Character sheet"
                >
                  <Icon name="sheet" />
                </a>
                <ActionMenu
                  icon="export"
                  label="Export"
                  {...(exporting
                    ? { busyLabel: `Exporting ${character.title}…` }
                    : {})}
                  menuLabel={`Export ${character.title} as`}
                  triggerClassName="icon-only-button button-icon"
                  items={[
                    {
                      label: ".4ecb",
                      onSelect: () => exportFrom(exportCharacterBackup),
                    },
                    {
                      label: ".dnd4e",
                      onSelect: () => exportFrom(exportCharacterDnd4e),
                    },
                  ]}
                />
                <button
                  aria-label="Share"
                  className="icon-only-button button-icon"
                  title="Share by code"
                  type="button"
                  onClick={() => setSharing(true)}
                >
                  <Icon name="share" />
                </button>
                <UpdateButton />
                <a
                  aria-label="Settings"
                  className="icon-only-button button-icon"
                  href="#/settings"
                  title="Settings"
                >
                  <Icon name="settings" />
                </a>
                <a
                  aria-label="Close character"
                  className="icon-only-button button-icon"
                  href="#/characters"
                  title="Close character"
                >
                  <Icon name="remove" />
                </a>
              </div>
            </div>

            <div
              className="builder-workspace builder-tab-content"
              hidden={workspaceTab !== "build"}
            >
              <section
                aria-label={`Level ${selectedLevel}`}
                className="choice-pane"
                hidden={workspaceTab !== "build"}
              >
                {boundContentNotice !== undefined ? (
                  boundContentNotice
                ) : planningEvaluation === undefined ? (
                  <div className="level-choice-tabs-layout">
                    <div className="level-choice-tab-bar">{levelPicker}</div>
                    <LoadingPane
                      label={`Evaluating choices through level ${planningHorizon}…`}
                      detail={
                        loadingProgress.evaluationPercent === undefined
                          ? undefined
                          : `${loadingProgress.evaluationPercent}%`
                      }
                    />
                  </div>
                ) : levelChoiceEmptyState ? (
                  <div className="level-choice-tabs-layout">
                    <div className="level-choice-tab-bar">{levelPicker}</div>
                    <div className="level-choice-empty">
                      <div className="choice-empty-state">
                        <Icon name="check" />
                        <h4>
                          No choices need attention at level {selectedLevel}
                        </h4>
                        <p>
                          Choose another level from the Level {selectedLevel}{" "}
                          menu above.
                        </p>
                      </div>
                      <LevelGainsList gains={emptyLevelGains} />
                    </div>
                  </div>
                ) : (
                  <div className="level-choice-tabs-layout">
                    <div className="level-choice-tab-bar">
                      {levelPicker}
                      <div
                        aria-label={`Level ${selectedLevel} choice sections`}
                        className="level-choice-tabs"
                        role="tablist"
                      >
                        {levelSectionTabs.map((section, index) => {
                          const sectionChoices =
                            displayedChoiceSections.find(
                              (group) => group.section === section,
                            )?.choices ?? [];
                          const incomplete =
                            selectedLevel <= build.effectiveLevel &&
                            ((section === "Ability Scores" &&
                              selectedLevel === 1 &&
                              abilityScoresIncomplete) ||
                              presentedUnitChoices(
                                sectionChoices,
                                levelChoicePresentation,
                              ).some(isUnresolvedChoice));
                          const tabId = `level-${selectedLevel}-${levelChoiceTabSlug(section)}-tab`;
                          const panelId = levelTabPanelId(
                            selectedLevel,
                            section,
                          );
                          return (
                            <button
                              aria-controls={panelId}
                              aria-selected={section === activeLevelSection}
                              className={
                                incomplete ? "choice-tab-incomplete" : undefined
                              }
                              id={tabId}
                              key={section}
                              role="tab"
                              tabIndex={section === activeLevelSection ? 0 : -1}
                              type="button"
                              onClick={() => activateLevelSection(section)}
                              onKeyDown={(event) => {
                                const direction =
                                  event.key === "ArrowRight"
                                    ? 1
                                    : event.key === "ArrowLeft"
                                      ? -1
                                      : 0;
                                const targetIndex =
                                  event.key === "Home"
                                    ? 0
                                    : event.key === "End"
                                      ? levelSectionTabs.length - 1
                                      : direction === 0
                                        ? -1
                                        : (index +
                                            direction +
                                            levelSectionTabs.length) %
                                          levelSectionTabs.length;
                                if (targetIndex < 0) return;
                                event.preventDefault();
                                const target = levelSectionTabs[targetIndex]!;
                                activateLevelSection(target);
                                requestAnimationFrame(() =>
                                  document
                                    .getElementById(
                                      `level-${selectedLevel}-${levelChoiceTabSlug(target)}-tab`,
                                    )
                                    ?.focus(),
                                );
                              }}
                            >
                              <Icon name={choiceSectionIcon(section)} />
                              <span>{section}</span>
                              {/* Progress only: warnings and house rules
                                  live in the tab bar's badges. */}
                              {incomplete ? (
                                <>
                                  <span
                                    aria-hidden="true"
                                    className="choice-tab-status"
                                  />
                                  <span className="visually-hidden">
                                    Incomplete
                                  </span>
                                </>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {/* Sections whose cards are long text get a wider
                        detail pane (see .is-wide-detail). */}
                    <div
                      className={`level-choice-workspace${activeLevelSection !== undefined && WIDE_DETAIL_SECTIONS.has(activeLevelSection) ? " is-wide-detail" : ""}`}
                    >
                      <CandidateInspectionScope
                        viewStateScope={`${viewScope}/tab:build/level:${selectedLevel}/section:${activeLevelSection ?? "empty"}`}
                        key={`${workspaceTab === "build" ? "open" : "closed"}:${selectedLevel}:${activeLevelSection ?? "empty"}:${openAccordionKey ?? "none"}`}
                        memoryKey={`inspected:${openAccordionKey ?? "none"}`}
                        onInspect={setInspectedOption}
                      >
                        <div
                          className="level-choice-page"
                          ref={levelChoicePage}
                        >
                          {activeChoiceSection === undefined ? null : (
                            <section
                              aria-labelledby={`level-${selectedLevel}-${levelChoiceTabSlug(activeChoiceSection.section)}-tab`}
                              className="level-choice-tab-panel"
                              id={levelTabPanelId(
                                selectedLevel,
                                activeChoiceSection.section,
                              )}
                              tabIndex={-1}
                              role="tabpanel"
                            >
                              <div className="legacy-choice-list">
                                {activeChoiceSection.section ===
                                  "Ability Scores" && selectedLevel === 1 ? (
                                  selectedLevelEvaluation ===
                                  undefined ? null : (
                                    <BaseAbilityScoreEditor
                                      build={build}
                                      evaluation={selectedLevelEvaluation}
                                      pendingBonusDeltas={
                                        pendingLevelOneAbilityDeltas
                                      }
                                      keyAbilities={selectedClassKeyAbilities}
                                      keyAbilitiesSentence={
                                        keyAbilitiesSentence
                                      }
                                      race={selectedRaceEntity}
                                      raceAbilityChoice={raceAbilityChoice}
                                      raceAbilitySelectionId={
                                        raceAbilitySelectionId
                                      }
                                      byId={byId}
                                      onRaceAbilitySelection={
                                        selectRaceAbilityBonus
                                      }
                                      onDispatch={dispatch}
                                    />
                                  )
                                ) : null}
                                {activeChoiceSection.choices.map((choice) =>
                                  selectedLevel === 1 &&
                                  choice.type.trim().toLocaleLowerCase() ===
                                    "race ability bonus" ? null : (
                                    <Fragment key={choice.id}>
                                      {isRequiredClassDeityChoice(choice)
                                        ? null
                                        : renderPrimaryChoice(
                                            choice,
                                            shouldOmitIndividualChoiceHeading(
                                              choice,
                                              activeChoiceSection.choices
                                                .length,
                                              selectedLevel,
                                            ),
                                          )}
                                      {activeChoiceSection.section ===
                                        "Class" &&
                                      selectedLevel === 1 &&
                                      choice.id === classChoicePlacementId ? (
                                        <>
                                          {presetsInAccordion
                                            ? renderAccordionItem({
                                                key: "presets",
                                                title: "Starting presets",
                                                picks: "optional",
                                                onToggle: () =>
                                                  toggleAccordion("presets"),
                                                children: (
                                                  <BuildPresetPanel
                                                    choices={buildPresetChoices}
                                                    levelChoices={
                                                      mechanicalLevelChoices
                                                    }
                                                    evaluation={
                                                      planningEvaluation
                                                    }
                                                    build={build}
                                                    entities={entities}
                                                    byId={byId}
                                                    onDispatch={dispatch}
                                                  />
                                                ),
                                              })
                                            : null}
                                          {requiredClassDeityChoices.length ===
                                          0 ? null : (
                                            <div className="class-deity-choice">
                                              {requiredClassDeityChoices.map(
                                                (deityChoice) => (
                                                  <Fragment
                                                    key={deityChoice.id}
                                                  >
                                                    {renderPrimaryChoice(
                                                      deityChoice,
                                                      false,
                                                    )}
                                                  </Fragment>
                                                ),
                                              )}
                                            </div>
                                          )}
                                        </>
                                      ) : null}
                                    </Fragment>
                                  ),
                                )}
                                {activeChoiceSection.section === "Companion" &&
                                hasCompanionChoice(
                                  activeChoiceSection.choices,
                                ) ? (
                                  <CompanionNameFields
                                    build={build}
                                    onDispatch={dispatch}
                                  />
                                ) : null}
                              </div>
                            </section>
                          )}
                        </div>
                        <div
                          className="shared-choice-detail"
                          ref={buildDetailPane}
                        >
                          <CandidateDetail
                            byId={byId}
                            candidate={inspectedOption?.candidate}
                            entity={inspectedOption?.entity}
                            favoritable={inspectedOption?.favoritable === true}
                          />
                        </div>
                      </CandidateInspectionScope>
                    </div>
                  </div>
                )}
              </section>
            </div>

            <div
              className="builder-tab-content"
              hidden={workspaceTab !== "overview"}
              ref={overviewScroll}
            >
              {workspaceTab === "overview" ? (
                <ViewStateScope name={`${viewScope}/tab:overview`}>
                  <BuildOverview
                    levels={overviewLevels}
                    onOpen={navigateToTarget}
                  />
                </ViewStateScope>
              ) : null}
            </div>

            <div
              className="builder-workspace builder-tab-content"
              hidden={workspaceTab !== "retraining"}
            >
              {workspaceTab === "retraining" ? (
                <ViewStateScope name={`${viewScope}/tab:retraining`}>
                  <RetrainingWorkspace
                    evaluation={planningEvaluation}
                    build={build}
                    entities={entities}
                    byId={byId}
                    rollbackRevision={rollbackRevision}
                    selectedLevel={retrainingLevel ?? selectedLevel}
                    onSelectLevel={(level) => {
                      setRetrainingLevel(level);
                      onNavigate(characterId, {
                        workspace: "retraining",
                        level,
                      });
                    }}
                    onRequestDetails={setExpandedReplacementChoiceId}
                    listedReplacementChoiceIds={
                      planningDetailFor?.replacementChoiceIds ?? []
                    }
                    {...(retrainingReview === undefined
                      ? {}
                      : { review: retrainingReview })}
                    onDispatch={dispatch}
                  />
                </ViewStateScope>
              ) : null}
            </div>

            <div
              className="builder-tab-content"
              hidden={workspaceTab !== "details"}
              ref={detailsScroll}
            >
              <CharacterDetailsEditor
                {...(boundContentNotice === undefined
                  ? {}
                  : { contentMissing: boundContentNotice })}
                viewStateScope={`${viewScope}/tab:details`}
                active={workspaceTab === "details"}
                candidatesListed={planningDetailFor?.workspace === "details"}
                choices={characterDetailChoices}
                evaluation={planningEvaluation}
                build={build}
                snapshotDetails={character.snapshot.details}
                entities={entities}
                byId={byId}
                rollbackRevision={rollbackRevision}
                effectiveLevel={build.effectiveLevel}
                deityAlignment={deityAlignment}
                alignmentHouseRuled={alignmentIssue !== undefined}
                campaignId={campaignId}
                campaignDisabledReason={
                  activeManifest === undefined
                    ? "Turn on game content in Settings to choose a campaign"
                    : undefined
                }
                onChooseCampaign={(campaign) =>
                  setCampaignChange(
                    campaignChangeTarget(campaign, {
                      manifest: activeManifest,
                      profile: activeProfile,
                    }),
                  )
                }
                {...(detailsReview === undefined
                  ? {}
                  : { review: detailsReview })}
                onDispatch={dispatch}
              />
            </div>

            <section
              aria-labelledby="diagnostics-heading"
              className="choice-pane standalone-workspace-pane builder-tab-content"
              hidden={workspaceTab !== "diagnostics"}
              ref={diagnosticsScroll}
            >
              <header>
                <h3 id="diagnostics-heading">Diagnostics</h3>
              </header>
              <div className="standalone-workspace-content diagnostics-workspace">
                {planningEvaluation === undefined ? (
                  <p>Evaluating character…</p>
                ) : diagnosticGroups.every(
                    ({ issues }) => issues.length === 0,
                  ) ? (
                  <p>No build issues.</p>
                ) : (
                  diagnosticGroups.map(({ title, description, issues }) =>
                    issues.length === 0 ? null : (
                      <section className="diagnostic-group" key={title}>
                        <header>
                          <h4>
                            {title} <span>{issues.length}</span>
                          </h4>
                          <p>{description}</p>
                        </header>
                        {renderIssueList(issues)}
                      </section>
                    ),
                  )
                )}
              </div>
            </section>

            <section
              aria-labelledby="house-rules-heading"
              className="choice-pane standalone-workspace-pane builder-tab-content"
              hidden={workspaceTab !== "house-rules"}
              ref={houseRulesScroll}
            >
              <header>
                <h3 id="house-rules-heading">House rules</h3>
              </header>
              <div className="standalone-workspace-content diagnostics-workspace">
                {planningEvaluation === undefined ? (
                  <p>Evaluating character…</p>
                ) : builderIssues.houseRules.length === 0 ? (
                  <p>This character follows the standard rules.</p>
                ) : (
                  <>
                    <p className="field-help">
                      Intentional departures from the standard
                      character-building rules. They stay active and are kept on
                      export.
                    </p>
                    {renderIssueList(builderIssues.houseRules)}
                  </>
                )}
              </div>
            </section>

            <div
              className="builder-tab-content"
              hidden={workspaceTab !== "equipment" && workspaceTab !== "shop"}
            >
              {equipmentWallet === undefined ? null : (
                <BuilderCardContext.Provider
                  value={equipmentCardSettings ?? buildCardSettings}
                >
                  {/* Inventory, Loadout and Shop are tabs of their own: each
                      keeps its own inspected item and scroll. */}
                  <ViewStateScope
                    name={`${viewScope}/tab:${workspaceTab === "shop" ? "shop" : viewTab}`}
                  >
                    <EquipmentWorkspace
                      {...(inventoryFocus === undefined
                        ? {}
                        : { focusRequest: inventoryFocus })}
                      build={build}
                      entities={entities}
                      restrictedIds={restrictedIds}
                      byId={byId}
                      activeDefinitionIds={
                        currentEvaluation?.activeDefinitionIds ?? []
                      }
                      loadoutSlotContext={currentEvaluation?.loadoutSlotContext}
                      workspace={workspaceTab === "shop" ? "shop" : "equipment"}
                      loadoutView={
                        navigation.workspace === "equipment" &&
                        navigation.loadout === true
                      }
                      shopCategory={
                        navigation.workspace === "shop"
                          ? (navigation.category ?? "items")
                          : "items"
                      }
                      onShopCategoryChange={(category) =>
                        onNavigate(characterId, {
                          workspace: "shop",
                          category,
                        })
                      }
                      wallet={equipmentWallet}
                      onPutInventory={(entry) =>
                        dispatch({ kind: "put-inventory", entry })
                      }
                      onInventoryCommands={(commands) =>
                        dispatch({ kind: "batch", commands })
                      }
                      onPurchase={(entry, priceCopper) =>
                        dispatch({
                          kind: "batch",
                          commands: acquisitionCommands(
                            build.inventory,
                            entry,
                            priceCopper,
                            byId,
                          ),
                        })
                      }
                      onSell={(entry, priceCopper, percentage) =>
                        dispatch({
                          kind: "sell-inventory",
                          entryId: entry.id,
                          priceCopper,
                          percentage,
                        })
                      }
                      onEquipSlot={(
                        entryId,
                        slots,
                        currentEntryId,
                        currentSlots,
                      ) => {
                        const slotIds = slots as readonly EquipmentSlotId[];
                        const displacedSlotIds = (currentSlots ??
                          slots) as readonly EquipmentSlotId[];
                        const command = loadoutChangeCommand(
                          build.inventory.filter(
                            ({ quantity }) => quantity > 0,
                          ),
                          byId,
                          entryId,
                          slotIds,
                          currentEntryId,
                          displacedSlotIds,
                          loadoutContext(
                            build.textStrings,
                            currentEvaluation?.loadoutSlotContext,
                          ),
                        );
                        if (command !== undefined) dispatch(command);
                      }}
                      onSetWielding={(entryId, twoHanded) =>
                        dispatch({
                          kind: "set-inventory-wielding",
                          entryId,
                          twoHanded,
                        })
                      }
                      onSetAugment={(bindings) =>
                        dispatch({
                          kind: "batch",
                          commands: bindings.map(
                            ({ hostEntryId, augmentEntryId }) => ({
                              kind: "set-inventory-augment",
                              hostEntryId,
                              augmentEntryId,
                            }),
                          ),
                        })
                      }
                      onSetText={(name, value) =>
                        dispatch({ kind: "set-text", name, value })
                      }
                      evaluation={currentEvaluation}
                      onLearnKnown={(entry, priceCopper) =>
                        dispatch({ kind: "learn-known", entry, priceCopper })
                      }
                      onRemoveKnown={(id) =>
                        dispatch({ kind: "remove-known", id })
                      }
                    />
                  </ViewStateScope>
                </BuilderCardContext.Provider>
              )}
            </div>
          </div>
        </div>
        <ToastRegion toasts={toasts.toasts} onDismiss={toasts.dismiss} />
        <LevelTabViewMemory
          scope={`${viewScope}/tab:build/level:${selectedLevel}/section:${activeLevelSection ?? "empty"}`}
          tabKey={arrivedTabKey}
          shown={
            workspaceTab === "build" &&
            planningEvaluation !== undefined &&
            activeChoiceSection !== undefined
          }
          openAccordionKey={openAccordionKey ?? null}
          selectedChoiceId={selectedChoiceId}
          onVisit={setLevelTabVisits}
          page={levelChoicePage}
          detail={buildDetailPane}
        />
      </main>
    </BuilderCardContext.Provider>
  );
}

/**
 * Remembers where the player is on the shown Build level tab (view-state):
 * its open accordion item and selected choice, read back when the tab is
 * visited again, and the level page's and detail pane's scroll, per open
 * item (opening another item remounts the page at its top, as before).
 * A component so its hooks follow the editor page's loading returns.
 */
function LevelTabViewMemory({
  scope,
  tabKey,
  shown,
  openAccordionKey,
  selectedChoiceId,
  onVisit,
  page,
  detail,
}: {
  readonly scope: string;
  readonly tabKey: string;
  readonly shown: boolean;
  readonly openAccordionKey: string | null;
  readonly selectedChoiceId: string | undefined;
  readonly onVisit: Dispatch<
    SetStateAction<ReadonlyMap<string, LevelTabVisit>>
  >;
  readonly page: RefObject<HTMLDivElement | null>;
  readonly detail: RefObject<HTMLDivElement | null>;
}) {
  useEffect(() => {
    if (!shown) return;
    onVisit((current) => {
      const visit = current.get(tabKey);
      if (
        visit?.open === openAccordionKey &&
        visit.choiceId === selectedChoiceId
      )
        return current;
      return new Map(current).set(tabKey, {
        open: openAccordionKey,
        choiceId: selectedChoiceId,
      });
    });
  }, [onVisit, openAccordionKey, selectedChoiceId, shown, tabKey]);
  useViewScroll(page, `scroll.page:${openAccordionKey ?? "none"}`, scope);
  useViewScroll(detail, `scroll.detail:${openAccordionKey ?? "none"}`, scope);
  return null;
}
