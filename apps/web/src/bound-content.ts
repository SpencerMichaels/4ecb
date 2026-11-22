// A character's bound content (its pinned profile pack) when this browser
// doesn't have it. A character moved between browsers (a `.4ecb` import, a
// share, a backup restore) is bound to a composed profile pack that only the
// browser that composed it stores; `ensureBoundProfilePack` recomposes it
// from the installed layers, digest-checked, before a page opens the
// character. What is still missing is described in player terms by
// `boundContentReport`/`boundContentMessage`, shared by the builder's
// not-installed issue, the Build tab and the sheet, so they never disagree.

import {
  CampaignRepository,
  ContentPackRepository,
} from "@4ecb/browser-storage";
import type { CharacterProfileBinding } from "@4ecb/character-domain";
import type { CampaignDocument, ContentPackManifest } from "@4ecb/content-pack";

import type { ContentTarget } from "./campaign-profile";
import { ACTIVE_PROFILE_ID, ACTIVE_PROFILE_NAME } from "./content-profile-ui";
import { restoreBoundProfileInWorker } from "./content-worker-client";

export type BoundProfileRestoreOutcome = "stored" | "mismatch" | "unavailable";

export interface BoundProfileRestoreDependencies {
  readonly manifest: (packId: string) => Promise<unknown>;
  readonly installedManifests: () => Promise<readonly ContentPackManifest[]>;
  readonly campaign: (
    campaignId: string,
    contentDigest: string,
  ) => Promise<CampaignDocument | undefined>;
  readonly restoreInWorker: (
    binding: CharacterProfileBinding,
    profile: { readonly profileId: string; readonly name: string },
    campaign: CampaignDocument | undefined,
  ) => Promise<BoundProfileRestoreOutcome>;
}

const defaultDependencies: BoundProfileRestoreDependencies = {
  manifest: (packId) => new ContentPackRepository().manifest(packId),
  installedManifests: async () =>
    (await new ContentPackRepository().listInstalled()).map(
      ({ manifest }) => manifest,
    ),
  campaign: (campaignId, contentDigest) =>
    new CampaignRepository().get(campaignId, contentDigest),
  restoreInWorker: (binding, profile, campaign) =>
    restoreBoundProfileInWorker(binding, profile, campaign),
};

// One recompose per bound profile per document: pages opening the same
// character (editor, sheet, backup) share it. Failures are retried.
const restores = new Map<string, Promise<BoundProfileRestoreOutcome>>();

/** @internal Tests reset the per-document cache. */
export function resetBoundProfileRestores(): void {
  restores.clear();
}

/** Layers a campaign binding composes from: all but the campaign's own
 *  house-rule layer, which the campaign document carries. */
function sourceLayers(
  binding: CharacterProfileBinding,
): readonly { readonly packId: string; readonly contentDigest: string }[] {
  const layers = binding.layers ?? [];
  return binding.campaign === undefined ? layers : layers.slice(0, -1);
}

/**
 * Makes sure `binding`'s pack is stored: a manifest lookup when it is;
 * otherwise, when every source layer (and a campaign binding's campaign
 * revision) is installed at the bound revision, the profile is recomposed
 * in the content worker and stored only if its digest equals the
 * binding's. Never changes the binding. "unavailable" also covers a
 * binding to a plain pack that isn't installed.
 */
export async function ensureBoundProfilePack(
  binding: CharacterProfileBinding | undefined,
  dependencies: BoundProfileRestoreDependencies = defaultDependencies,
): Promise<BoundProfileRestoreOutcome> {
  if (binding?.contentDigest === undefined) return "unavailable";
  if ((await dependencies.manifest(binding.packId)) !== undefined)
    return "stored";
  const layers = sourceLayers(binding);
  if (layers.length === 0 || binding.packId === layers[0]?.packId)
    return "unavailable";
  const installed = await dependencies.installedManifests();
  const allInstalled = layers.every((layer) =>
    installed.some(
      (manifest) =>
        manifest.packId === layer.packId &&
        manifest.contentDigest === layer.contentDigest,
    ),
  );
  if (!allInstalled) return "unavailable";
  const membership = binding.campaign;
  const campaign =
    membership === undefined
      ? undefined
      : await dependencies.campaign(
          membership.campaignId,
          membership.contentDigest,
        );
  if (membership !== undefined && campaign === undefined) return "unavailable";
  const key = `${binding.packId}\0${binding.contentDigest}`;
  let restore = restores.get(key);
  if (restore === undefined) {
    restore = dependencies
      .restoreInWorker(
        binding,
        { profileId: ACTIVE_PROFILE_ID, name: ACTIVE_PROFILE_NAME },
        campaign,
      )
      .catch((reason: unknown) => {
        restores.delete(key);
        throw reason;
      });
    restores.set(key, restore);
  }
  return restore;
}

export type BoundLayerState = "installed" | "other-version" | "missing";

export interface BoundLayerStatus {
  readonly packId: string;
  readonly contentDigest: string;
  readonly state: BoundLayerState;
  /** The installed pack's name, when a pack with this ID is installed. */
  readonly name?: string;
  /** The installed pack's version, when it differs from the bound one. */
  readonly installedDigest?: string;
}

export interface BoundContentReport {
  /** The content packs the character was made with, in order. */
  readonly layers: readonly BoundLayerStatus[];
  /** A campaign character's campaign revision. */
  readonly campaign?: {
    readonly campaignId: string;
    readonly revision: number;
    readonly installed: boolean;
    readonly name?: string;
  };
  /** Everything is installed, but it composes to different content (the
   *  builder changed since the character was made). */
  readonly recomposeMismatch: boolean;
}

/** What `binding`'s character was made with, against what this browser has. */
export function boundContentReport(
  binding: CharacterProfileBinding,
  installed: readonly ContentPackManifest[],
  campaigns: readonly CampaignDocument[],
  restoreOutcome?: BoundProfileRestoreOutcome,
): BoundContentReport {
  const composed = sourceLayers(binding);
  const layers =
    composed.length === 0
      ? [
          {
            packId: binding.packId,
            contentDigest: binding.contentDigest ?? "",
          },
        ]
      : composed;
  const statuses = layers.map((layer): BoundLayerStatus => {
    const sameId = installed.filter(
      (manifest) => manifest.packId === layer.packId,
    );
    const exact = sameId.find(
      (manifest) =>
        layer.contentDigest === "" ||
        manifest.contentDigest === layer.contentDigest,
    );
    if (exact !== undefined)
      return { ...layer, state: "installed", name: exact.name };
    const other = sameId[0];
    return other === undefined
      ? { ...layer, state: "missing" }
      : {
          ...layer,
          state: "other-version",
          name: other.name,
          installedDigest: other.contentDigest,
        };
  });
  const membership = binding.campaign;
  const known = campaigns.filter(
    ({ campaignId }) => campaignId === membership?.campaignId,
  );
  return {
    layers: statuses,
    ...(membership === undefined
      ? {}
      : {
          campaign: {
            campaignId: membership.campaignId,
            revision: membership.revision,
            installed: known.some(
              ({ contentDigest }) => contentDigest === membership.contentDigest,
            ),
            ...(known[0] === undefined ? {} : { name: known[0].name }),
          },
        }),
    recomposeMismatch: restoreOutcome === "mismatch",
  };
}

/** A content version as players compare it: the digest's first 8 digits. */
export function contentVersion(digest: string): string {
  return digest.slice(0, 8);
}

function layerName(layer: BoundLayerStatus): string {
  return layer.name ?? layer.packId;
}

export interface BoundContentMessage {
  /** One sentence: what is wrong. */
  readonly summary: string;
  /** One line per content pack (and campaign) the character was made with. */
  readonly lines: readonly string[];
  /** What to import and where ("<pack>.4ecp in Settings → Game content"),
   *  "" when nothing is missing. */
  readonly install: string;
  /** The Settings section that fixes it: Game content while a pack is
   *  missing (or nothing is bound), else Campaigns for a missing campaign
   *  revision. */
  readonly settingsSection: "game-content" | "campaigns";
}

/** The always-present button that opens `message`'s Settings section. */
export function boundContentSettingsLabel(
  message: Pick<BoundContentMessage, "settingsSection">,
): string {
  return message.settingsSection === "campaigns"
    ? "Open Campaign settings"
    : "Open Game content settings";
}

/**
 * The words for a character whose bound content isn't in this browser, in
 * player terms: what it was made with, which parts are installed, missing
 * or installed at another version, and what to import. No report: the
 * character isn't bound to any content.
 */
export function boundContentMessage(
  characterName: string,
  report: BoundContentReport | undefined,
): BoundContentMessage {
  const name = characterName || "This character";
  if (report === undefined)
    return {
      summary: `${name} isn't linked to any game content, so its choices can't be calculated. Its history stays editable.`,
      lines: [],
      install: "",
      settingsSection: "game-content",
    };
  const lines = report.layers.map((layer) => {
    const label = `${layerName(layer)} (version ${contentVersion(layer.contentDigest)})`;
    if (layer.state === "installed") return `${label}: installed`;
    if (layer.state === "missing") return `${label}: missing`;
    return `${label}: this browser has version ${contentVersion(layer.installedDigest ?? "")} instead`;
  });
  const campaign = report.campaign;
  if (campaign !== undefined)
    lines.push(
      `Campaign ${campaign.name ?? campaign.campaignId}, revision ${campaign.revision}: ${campaign.installed ? "installed" : "missing"}`,
    );
  const needed = report.layers.filter(({ state }) => state !== "installed");
  const install = [
    ...(needed.length === 0
      ? []
      : [
          `${needed.map((layer) => `${layer.packId}.4ecp`).join(", ")} in Settings → Game content`,
        ]),
    ...(campaign === undefined || campaign.installed
      ? []
      : [
          `the ${campaign.name ?? campaign.campaignId} campaign (revision ${campaign.revision}) in Settings → Campaigns`,
        ]),
  ].join(" and ");
  const summary =
    report.recomposeMismatch && install === ""
      ? `${name} was made with this content, but combining it in this version of the builder gives different results, so its choices can't be calculated. Its history stays editable.`
      : `${name} was made with game content this browser doesn't have, so its choices can't be calculated. Its history stays editable.`;
  const settingsSection =
    needed.length === 0 && campaign !== undefined && !campaign.installed
      ? "campaigns"
      : "game-content";
  return { summary, lines, install, settingsSection };
}

/** The content a "Move to" action names: the campaign, or the active
 *  content's pack names in their order. */
export function contentTargetLabel(
  target: ContentTarget,
  activeLayers: readonly { readonly packId: string }[] | undefined,
  installed: readonly ContentPackManifest[],
): string {
  if (target.kind === "campaign") return target.campaign.name;
  const names = (activeLayers ?? []).flatMap(({ packId }) => {
    const manifest = installed.find((entry) => entry.packId === packId);
    return manifest === undefined ? [] : [manifest.name];
  });
  return names.length > 0 ? names.join(" + ") : target.name;
}
