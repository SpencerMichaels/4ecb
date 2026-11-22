/// <reference lib="webworker" />

import { ContentPackRepository } from "@4ecb/browser-storage";
import {
  decodeAndValidateContentPackForStorage,
  storeAlreadyValidatedContentPack,
} from "@4ecb/browser-storage/validated-pack-storage";
import type { CharacterProfileBinding } from "@4ecb/character-domain";
import type { CampaignDocument } from "@4ecb/content-pack";

import type {
  ContentWorkerRequest,
  ImportPackResponse,
  MaterializeCampaignProfileResponse,
  MaterializeProfileResponse,
  RestoreBoundProfileResponse,
} from "./worker-messages";

// Heavy pack work (decode, validate, compose, encode, store) runs here so the
// page never freezes on a large pack.

const worker = self as DedicatedWorkerGlobalScope;

function respond(
  message:
    | ImportPackResponse
    | MaterializeCampaignProfileResponse
    | MaterializeProfileResponse
    | RestoreBoundProfileResponse,
): void {
  worker.postMessage(message);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

worker.onmessage = (event: MessageEvent<ContentWorkerRequest>) => {
  const request = event.data;
  if (request.type === "materialize-campaign-profile")
    void materializeCampaignProfile(request.baseLayerPackIds, request.campaign);
  else if (request.type === "materialize-profile")
    void materializeProfile(
      request.profileId,
      request.name,
      request.layerPackIds,
    );
  else if (request.type === "restore-bound-profile")
    void restoreBoundProfile(
      request.binding,
      request.profile,
      request.campaign,
    );
  else void importPack(request.buffer);
};

async function importPack(buffer: ArrayBuffer): Promise<void> {
  try {
    respond({ type: "progress", phase: "decoding" });
    const validated = await decodeAndValidateContentPackForStorage(
      buffer,
      "Pack validation failed",
      () => respond({ type: "progress", phase: "validating" }),
    );
    respond({ type: "progress", phase: "storing" });
    const manifest = await storeAlreadyValidatedContentPack(validated);
    respond({ type: "complete", manifest });
  } catch (error: unknown) {
    respond({ type: "error", message: errorMessage(error) });
  }
}

async function materializeCampaignProfile(
  baseLayerPackIds: readonly string[],
  campaign: CampaignDocument,
): Promise<void> {
  try {
    const definition =
      await new ContentPackRepository().materializeCampaignProfile(
        baseLayerPackIds,
        campaign,
      );
    respond({ type: "campaign-profile", definition });
  } catch (error: unknown) {
    respond({ type: "error", message: errorMessage(error) });
  }
}

async function materializeProfile(
  profileId: string,
  name: string,
  layerPackIds: readonly string[],
): Promise<void> {
  try {
    const definition = await new ContentPackRepository().materializeProfile(
      profileId,
      name,
      layerPackIds,
    );
    respond({ type: "profile", definition });
  } catch (error: unknown) {
    respond({ type: "error", message: errorMessage(error) });
  }
}

async function restoreBoundProfile(
  binding: CharacterProfileBinding,
  profile: { readonly profileId: string; readonly name: string },
  campaign: CampaignDocument | undefined,
): Promise<void> {
  try {
    const outcome = await new ContentPackRepository().restoreBoundProfile(
      binding,
      profile,
      campaign,
    );
    respond({ type: "bound-profile", outcome });
  } catch (error: unknown) {
    respond({ type: "error", message: errorMessage(error) });
  }
}
