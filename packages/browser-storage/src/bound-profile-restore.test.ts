import "fake-indexeddb/auto";

import { afterEach, describe, expect, it } from "vitest";

import type { CharacterProfileBinding } from "@4ecb/character-domain";
import {
  buildCampaign,
  buildContentPack,
  encodeContentPack,
  type CampaignDocument,
} from "@4ecb/content-pack";
import type {
  ParsedContentEntity,
  ParsedContentSource,
} from "@4ecb/content-domain";

import {
  campaignProfileBinding,
  ContentPackRepository,
  deleteContentDatabase,
  type ContentProfileDefinition,
} from "./pack-repository";

const databases: string[] = [];

afterEach(async () => {
  await Promise.all(databases.splice(0).map(deleteContentDatabase));
});

/** One browser's content storage. */
function browser(): ContentPackRepository {
  const name = `4ecb-restore-test-${crypto.randomUUID()}`;
  databases.push(name);
  return new ContentPackRepository(name);
}

function entity(id: string, type: string, text = `${id} text`) {
  return {
    id,
    name: id,
    type,
    source: "Synthetic",
    sources: ["Synthetic"],
    attributes: [],
    categories: [],
    specifics: [],
    rules: [],
    description: text,
    extensions: [],
    content: [],
    provenance: { sourceKey: "synthetic.xml", sourceOrdinal: 0 },
  } satisfies ParsedContentEntity;
}

function source(entities: readonly ParsedContentEntity[]): ParsedContentSource {
  return {
    gameSystem: "D&D4E",
    sourceKey: "synthetic.xml",
    entities,
    rejected: [],
    rawTopLevel: [],
    diagnostics: [],
    accounting: {
      topLevelRecords: entities.length,
      acceptedRecords: entities.length,
      warnedRecords: 0,
      rejectedRecords: 0,
      rawTopLevelElements: 0,
    },
  };
}

async function install(
  packs: ContentPackRepository,
  packId: string,
  origin: "server" | "personal",
  text = "original",
): Promise<void> {
  const pack = await buildContentPack(
    source([entity(`ID_SYN_${packId.toUpperCase()}`, "Feat", text)]),
    { packId, name: packId },
  );
  await packs.installEncoded(
    new TextEncoder().encode(encodeContentPack(pack)).buffer,
    { origin },
  );
}

function campaign(): Promise<CampaignDocument> {
  return buildCampaign(
    {
      campaignId: "synthetic-setting",
      name: "Synthetic Setting",
      revision: 1,
      restrictions: { ids: [], types: [] },
    },
    source([entity("ID_SYN_DEITY", "Deity")]),
    "",
  );
}

function binding(profile: ContentProfileDefinition): CharacterProfileBinding {
  return {
    packId: profile.materializedPackId,
    contentDigest: profile.contentDigest,
    layers: profile.layers,
    resolutionPolicy: profile.resolutionPolicy,
  };
}

const PROFILE = { profileId: "browser-active-profile", name: "Active" };

describe("restoreBoundProfile", () => {
  it("recomposes a profile made in another browser from the same layers", async () => {
    const made = browser();
    await install(made, "base", "server");
    await install(made, "house", "personal");
    const profile = binding(
      await made.materializeProfile(PROFILE.profileId, PROFILE.name, [
        "base",
        "house",
      ]),
    );

    const other = browser();
    await install(other, "base", "server");
    await install(other, "house", "personal");
    expect(await other.manifest(profile.packId)).toBeUndefined();
    await expect(other.restoreBoundProfile(profile, PROFILE)).resolves.toBe(
      "stored",
    );
    const restored = await other.manifest(profile.packId);
    expect(restored?.contentDigest).toBe(profile.contentDigest);
    expect(
      (await other.listInstalled()).find(
        ({ manifest }) => manifest.packId === profile.packId,
      )?.origin,
    ).toBe("profile");
    // A second call is a manifest lookup.
    await expect(other.restoreBoundProfile(profile, PROFILE)).resolves.toBe(
      "stored",
    );
  });

  it("never stores content that composes to a different digest", async () => {
    const made = browser();
    await install(made, "base", "server");
    const profile = binding(
      await made.materializeProfile(PROFILE.profileId, PROFILE.name, ["base"]),
    );
    const other = browser();
    await install(other, "base", "server");
    await expect(
      other.restoreBoundProfile(profile, { ...PROFILE, name: "Renamed" }),
    ).resolves.toBe("mismatch");
    expect(await other.manifest(profile.packId)).toBeUndefined();
  });

  it("is unavailable while a layer is missing or installed at another revision", async () => {
    const made = browser();
    await install(made, "base", "server");
    await install(made, "house", "personal");
    const profile = binding(
      await made.materializeProfile(PROFILE.profileId, PROFILE.name, [
        "base",
        "house",
      ]),
    );
    const missing = browser();
    await install(missing, "base", "server");
    await expect(missing.restoreBoundProfile(profile, PROFILE)).resolves.toBe(
      "unavailable",
    );
    const revised = browser();
    await install(revised, "base", "server");
    await install(revised, "house", "personal", "revised");
    await expect(revised.restoreBoundProfile(profile, PROFILE)).resolves.toBe(
      "unavailable",
    );
    expect(await revised.manifest(profile.packId)).toBeUndefined();
    // A binding to a plain pack has nothing to compose.
    await expect(
      revised.restoreBoundProfile(
        { packId: "absent", contentDigest: "0".repeat(64) },
        PROFILE,
      ),
    ).resolves.toBe("unavailable");
  });

  it("recomposes a campaign profile when the campaign revision is installed", async () => {
    const document = await campaign();
    const made = browser();
    await install(made, "base", "server");
    const profile = campaignProfileBinding(
      await made.materializeCampaignProfile(["base"], document),
    );
    const other = browser();
    await install(other, "base", "server");
    await expect(other.restoreBoundProfile(profile, PROFILE)).resolves.toBe(
      "unavailable",
    );
    await expect(
      other.restoreBoundProfile(profile, PROFILE, document),
    ).resolves.toBe("stored");
    expect((await other.manifest(profile.packId))?.contentDigest).toBe(
      profile.contentDigest,
    );
  });
});
