import { afterEach, describe, expect, it, vi } from "vitest";

import type { CharacterProfileBinding } from "@4ecb/character-domain";
import type { CampaignDocument, ContentPackManifest } from "@4ecb/content-pack";

import {
  boundContentMessage,
  boundContentSettingsLabel,
  boundContentReport,
  contentTargetLabel,
  ensureBoundProfilePack,
  resetBoundProfileRestores,
  type BoundProfileRestoreDependencies,
} from "./bound-content";
import type { ContentTarget } from "./campaign-profile";

const BASE = "a".repeat(64);
const HOUSE = "b".repeat(64);

function manifest(
  packId: string,
  contentDigest: string,
  name = packId,
): ContentPackManifest {
  return { packId, contentDigest, name } as ContentPackManifest;
}

// A character composed in another browser from two layers (the shape of
// a real export: a materialized profile pack plus its layers).
const binding: CharacterProfileBinding = {
  packId: "profile:browser-active-profile:17bf09d244cf",
  contentDigest: "c".repeat(64),
  layers: [
    { packId: "base", contentDigest: BASE },
    { packId: "house", contentDigest: HOUSE },
  ],
  resolutionPolicy: "last-pack-wins-v1",
};

const campaign = {
  campaignId: "golarion",
  name: "Golarion",
  revision: 2,
  contentDigest: "doc-2",
} as CampaignDocument;

const campaignBinding: CharacterProfileBinding = {
  packId: "profile:campaign:golarion:abc",
  contentDigest: "d".repeat(64),
  layers: [
    { packId: "base", contentDigest: BASE },
    { packId: "campaign.golarion.r2", contentDigest: "rules" },
  ],
  campaign: { campaignId: "golarion", revision: 2, contentDigest: "doc-2" },
};

function dependencies(
  installed: readonly ContentPackManifest[],
  overrides: Partial<BoundProfileRestoreDependencies> = {},
) {
  const restoreInWorker = vi.fn<
    BoundProfileRestoreDependencies["restoreInWorker"]
  >(() => Promise.resolve("stored"));
  return {
    restoreInWorker,
    value: {
      manifest: () => Promise.resolve(undefined),
      installedManifests: () => Promise.resolve(installed),
      campaign: () => Promise.resolve(undefined),
      restoreInWorker,
      ...overrides,
    } satisfies BoundProfileRestoreDependencies,
  };
}

afterEach(() => resetBoundProfileRestores());

describe("ensureBoundProfilePack", () => {
  it("is a manifest lookup when the bound pack is stored", async () => {
    const { value, restoreInWorker } = dependencies([], {
      manifest: () => Promise.resolve(manifest(binding.packId, "x")),
    });
    await expect(ensureBoundProfilePack(binding, value)).resolves.toBe(
      "stored",
    );
    expect(restoreInWorker).not.toHaveBeenCalled();
  });

  it("recomposes once, as the active profile, when every layer is installed", async () => {
    const { value, restoreInWorker } = dependencies([
      manifest("base", BASE),
      manifest("house", HOUSE),
    ]);
    await expect(ensureBoundProfilePack(binding, value)).resolves.toBe(
      "stored",
    );
    await ensureBoundProfilePack(binding, value);
    expect(restoreInWorker).toHaveBeenCalledTimes(1);
    expect(restoreInWorker).toHaveBeenCalledWith(
      binding,
      {
        profileId: "browser-active-profile",
        name: "Active browser content profile",
      },
      undefined,
    );
  });

  it("passes a digest mismatch through and never composes without the layers", async () => {
    const mismatch = dependencies(
      [manifest("base", BASE), manifest("house", HOUSE)],
      { restoreInWorker: () => Promise.resolve("mismatch") },
    );
    await expect(ensureBoundProfilePack(binding, mismatch.value)).resolves.toBe(
      "mismatch",
    );
    resetBoundProfileRestores();
    const revised = dependencies([
      manifest("base", BASE),
      manifest("house", "e".repeat(64)),
    ]);
    await expect(ensureBoundProfilePack(binding, revised.value)).resolves.toBe(
      "unavailable",
    );
    const missing = dependencies([manifest("base", BASE)]);
    await expect(ensureBoundProfilePack(binding, missing.value)).resolves.toBe(
      "unavailable",
    );
    expect(revised.restoreInWorker).not.toHaveBeenCalled();
    expect(missing.restoreInWorker).not.toHaveBeenCalled();
  });

  it("retries after a failed compose", async () => {
    const failing = dependencies(
      [manifest("base", BASE), manifest("house", HOUSE)],
      { restoreInWorker: () => Promise.reject(new Error("worker crashed")) },
    );
    await expect(
      ensureBoundProfilePack(binding, failing.value),
    ).rejects.toThrow("worker crashed");
    const working = dependencies([
      manifest("base", BASE),
      manifest("house", HOUSE),
    ]);
    await expect(ensureBoundProfilePack(binding, working.value)).resolves.toBe(
      "stored",
    );
  });

  it("recomposes a campaign profile only with its campaign revision installed", async () => {
    const without = dependencies([manifest("base", BASE)]);
    await expect(
      ensureBoundProfilePack(campaignBinding, without.value),
    ).resolves.toBe("unavailable");
    const withCampaign = dependencies([manifest("base", BASE)], {
      campaign: (campaignId, contentDigest) =>
        Promise.resolve(
          campaignId === "golarion" && contentDigest === "doc-2"
            ? campaign
            : undefined,
        ),
    });
    await expect(
      ensureBoundProfilePack(campaignBinding, withCampaign.value),
    ).resolves.toBe("stored");
    expect(withCampaign.restoreInWorker).toHaveBeenCalledWith(
      campaignBinding,
      expect.anything(),
      campaign,
    );
  });

  it("has nothing to compose for a plain pack or an unpinned binding", async () => {
    const { value, restoreInWorker } = dependencies([]);
    await expect(
      ensureBoundProfilePack(
        {
          packId: "base",
          contentDigest: BASE,
          layers: [{ packId: "base", contentDigest: BASE }],
        },
        value,
      ),
    ).resolves.toBe("unavailable");
    await expect(
      ensureBoundProfilePack({ packId: "base" }, value),
    ).resolves.toBe("unavailable");
    expect(restoreInWorker).not.toHaveBeenCalled();
  });
});

describe("boundContentMessage", () => {
  it("names each pack as installed, missing or at another version, and what to import", () => {
    const report = boundContentReport(
      binding,
      [manifest("base", BASE, "Core rules"), manifest("other", HOUSE)],
      [],
    );
    expect(boundContentMessage("Bluff", report)).toEqual({
      summary:
        "Bluff was made with game content this browser doesn't have, so its choices can't be calculated. Its history stays editable.",
      lines: [
        "Core rules (version aaaaaaaa): installed",
        "house (version bbbbbbbb): missing",
      ],
      install: "house.4ecp in Settings → Game content",
      settingsSection: "game-content",
    });
    const revised = boundContentReport(
      binding,
      [manifest("base", BASE), manifest("house", "1234567890", "House")],
      [],
    );
    expect(boundContentMessage("Bluff", revised).lines[1]).toBe(
      "House (version bbbbbbbb): this browser has version 12345678 instead",
    );
  });

  it("explains a recompose that came out different", () => {
    const report = boundContentReport(
      binding,
      [manifest("base", BASE), manifest("house", HOUSE)],
      [],
      "mismatch",
    );
    const message = boundContentMessage("Bluff", report);
    expect(message.install).toBe("");
    expect(message.summary).toContain(
      "combining it in this version of the builder gives different results",
    );
  });

  it("names a campaign character's campaign revision", () => {
    const report = boundContentReport(
      campaignBinding,
      [manifest("base", BASE)],
      [],
    );
    const message = boundContentMessage("Ingi", report);
    expect(message.lines).toEqual([
      "base (version aaaaaaaa): installed",
      "Campaign golarion, revision 2: missing",
    ]);
    expect(message.install).toBe(
      "the golarion campaign (revision 2) in Settings → Campaigns",
    );
    expect(message.settingsSection).toBe("campaigns");
    expect(boundContentSettingsLabel(message)).toBe("Open Campaign settings");
    // A missing pack comes first: nothing composes without it.
    const both = boundContentMessage(
      "Ingi",
      boundContentReport(campaignBinding, [], []),
    );
    expect(both.settingsSection).toBe("game-content");
    expect(boundContentSettingsLabel(both)).toBe("Open Game content settings");
    expect(
      boundContentMessage(
        "Ingi",
        boundContentReport(
          campaignBinding,
          [manifest("base", BASE)],
          [campaign],
        ),
      ).lines[1],
    ).toBe("Campaign Golarion, revision 2: installed");
  });

  it("names an unbound character's problem", () => {
    expect(boundContentMessage("", undefined)).toMatchObject({
      summary:
        "This character isn't linked to any game content, so its choices can't be calculated. Its history stays editable.",
      settingsSection: "game-content",
    });
  });
});

describe("contentTargetLabel", () => {
  it("names the active content by its packs, and a campaign by its name", () => {
    const active = {
      kind: "active",
      name: "Active browser content profile",
      manifest: manifest("profile:x", "f"),
      materialize: () => Promise.reject(new Error("unused")),
    } as ContentTarget;
    expect(
      contentTargetLabel(
        active,
        [{ packId: "base" }, { packId: "house" }],
        [manifest("base", BASE, "Core"), manifest("house", HOUSE, "House")],
      ),
    ).toBe("Core + House");
    expect(contentTargetLabel(active, undefined, [])).toBe(
      "Active browser content profile",
    );
    expect(
      contentTargetLabel(
        {
          ...active,
          kind: "campaign",
          campaign,
          baseLayers: [],
        } as ContentTarget,
        [],
        [],
      ),
    ).toBe("Golarion");
  });
});
