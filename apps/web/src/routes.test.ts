import { describe, expect, it } from "vitest";

import {
  canonicalHashRedirect,
  characterEditorHash,
  characterSheetHash,
  commitHashNavigation,
  parseHashRoute,
  SETTINGS_SECTION_NAMES,
  settingsHash,
  sheetBackLabel,
  type SettingsSection,
} from "./routes";

describe("hash routes", () => {
  it("parses character library and sheet routes", () => {
    expect(parseHashRoute("#/characters")).toEqual({ page: "characters" });
    expect(parseHashRoute("#/characters/character%201")).toEqual({
      page: "characters",
      characterId: "character 1",
    });
    expect(parseHashRoute("#/characters/character%201?print=1")).toEqual({
      page: "characters",
      characterId: "character 1",
      print: true,
    });
    expect(parseHashRoute("#/characters/character%201/edit")).toEqual({
      page: "characters",
      characterId: "character 1",
      mode: "edit",
      builder: { workspace: "build" },
    });
  });

  it("canonicalizes sheet print intent without retaining unrelated state", () => {
    expect(
      canonicalHashRedirect("#/characters/one?print=1&filter=ignored"),
    ).toBe("#/characters/one?print=1");
    expect(parseHashRoute("#/characters/one?preview=1")).toEqual({
      page: "characters",
      characterId: "one",
      preview: true,
    });
    expect(canonicalHashRedirect("#/characters/one?preview=1")).toBeUndefined();
    expect(canonicalHashRedirect("#/characters/one?print=0")).toBe(
      "#/characters/one",
    );
  });

  it("parses the sheet's Edit mode only inside the print preview", () => {
    expect(parseHashRoute("#/characters/one?preview=1&edit=1")).toEqual({
      page: "characters",
      characterId: "one",
      preview: true,
      sheetEdit: true,
    });
    expect(
      canonicalHashRedirect("#/characters/one?preview=1&edit=1"),
    ).toBeUndefined();
    expect(canonicalHashRedirect("#/characters/one?edit=1&preview=1")).toBe(
      "#/characters/one?preview=1&edit=1",
    );
    // Printing is view-only, and edit alone is no preview.
    expect(canonicalHashRedirect("#/characters/one?print=1&edit=1")).toBe(
      "#/characters/one?print=1",
    );
    expect(canonicalHashRedirect("#/characters/one?edit=1")).toBe(
      "#/characters/one",
    );
    expect(characterSheetHash("a b", { preview: true, edit: true })).toBe(
      "#/characters/a%20b?preview=1&edit=1",
    );
    expect(characterSheetHash("one", { preview: true })).toBe(
      "#/characters/one?preview=1",
    );
  });

  it("round-trips every editor workspace and only its applicable nested state", () => {
    const routes = [
      {
        navigation: {
          workspace: "build" as const,
          level: 8,
          section: "powers" as const,
        },
        expected: {
          workspace: "build",
          level: 8,
          section: "powers",
        },
      },
      {
        navigation: {
          workspace: "build" as const,
          level: 1,
          section: "theme" as const,
        },
        expected: {
          workspace: "build",
          level: 1,
          section: "theme",
        },
      },
      {
        navigation: { workspace: "details" as const },
        expected: { workspace: "details" },
      },
      {
        navigation: {
          workspace: "equipment" as const,
          loadout: true,
        },
        expected: { workspace: "equipment", loadout: true },
      },
      {
        navigation: {
          workspace: "shop" as const,
          category: "consumables" as const,
        },
        expected: { workspace: "shop", category: "consumables" },
      },
      {
        navigation: {
          workspace: "shop" as const,
          category: "martial-practices" as const,
        },
        expected: { workspace: "shop", category: "martial-practices" },
      },
      {
        navigation: { workspace: "diagnostics" as const },
        expected: { workspace: "diagnostics" },
      },
      {
        navigation: { workspace: "house-rules" as const },
        expected: { workspace: "house-rules" },
      },
    ];
    for (const { navigation, expected } of routes) {
      const hash = characterEditorHash("character / one", navigation);
      expect(parseHashRoute(hash)).toMatchObject({
        characterId: "character / one",
        mode: "edit",
        builder: expected,
      });
    }
    expect(
      characterEditorHash("one", {
        workspace: "details",
      }),
    ).toBe("#/characters/one/edit?tab=details");
    // The build overview (D113) reuses the old Overview tab's slug.
    expect(parseHashRoute("#/characters/one/edit?tab=overview")).toMatchObject({
      builder: { workspace: "overview" },
    });
    // The old Overview's level and section parameters are dropped.
    expect(
      canonicalHashRedirect(
        "#/characters/one/edit?tab=overview&level=3&section=feats",
      ),
    ).toBe("#/characters/one/edit?tab=overview");
    expect(
      canonicalHashRedirect("#/characters/one/edit?tab=overview"),
    ).toBeUndefined();
  });

  it("names each builder tab's URL slug after the visible tab", () => {
    const slugs = [
      [{ workspace: "build" as const }, "build"],
      [{ workspace: "overview" as const }, "overview"],
      [{ workspace: "details" as const }, "details"],
      [{ workspace: "equipment" as const, loadout: true }, "loadout"],
      [{ workspace: "equipment" as const }, "inventory"],
      [{ workspace: "shop" as const }, "shop"],
      [{ workspace: "retraining" as const }, "retraining"],
      [{ workspace: "diagnostics" as const }, "diagnostics"],
      [{ workspace: "house-rules" as const }, "house-rules"],
    ] as const;
    for (const [navigation, slug] of slugs)
      expect(characterEditorHash("one", navigation)).toBe(
        `#/characters/one/edit?tab=${slug}`,
      );
    expect(parseHashRoute("#/characters/one/edit?tab=inventory")).toEqual({
      page: "characters",
      characterId: "one",
      mode: "edit",
      builder: { workspace: "equipment" },
    });
    expect(parseHashRoute("#/characters/one/edit?tab=loadout")).toMatchObject({
      builder: { workspace: "equipment", loadout: true },
    });
    // Bookmarks from before the slugs were renamed still open the right tab.
    expect(canonicalHashRedirect("#/characters/one/edit?tab=equipment")).toBe(
      "#/characters/one/edit?tab=inventory",
    );
    expect(
      canonicalHashRedirect("#/characters/one/edit?tab=equipment&loadout=1"),
    ).toBe("#/characters/one/edit?tab=loadout");
    expect(
      canonicalHashRedirect("#/characters/one/edit?tab=loadout"),
    ).toBeUndefined();
    expect(
      canonicalHashRedirect("#/characters/one/edit?tab=inventory&loadout=1"),
    ).toBe("#/characters/one/edit?tab=inventory");
  });

  it("falls back safely from invalid and inapplicable editor values", () => {
    expect(
      parseHashRoute(
        "#/characters/one/edit?tab=build&level=99&section=missing&filter=axe",
      ),
    ).toMatchObject({ builder: { workspace: "build" } });
    expect(
      canonicalHashRedirect(
        "#/characters/one/edit?tab=details&level=8&section=powers",
      ),
    ).toBe("#/characters/one/edit?tab=details");
    expect(
      canonicalHashRedirect(
        "#/characters/one/edit?tab=equipment&section=unknown",
      ),
    ).toBe("#/characters/one/edit?tab=inventory");
    expect(
      parseHashRoute("#/characters/one/edit?tab=equipment&section=practices"),
    ).toMatchObject({
      builder: { workspace: "shop", category: "rituals" },
    });
    // The Shop's learning categories are its own again (D114).
    expect(
      canonicalHashRedirect(
        "#/characters/one/edit?tab=shop&category=alchemical-formulas",
      ),
    ).toBeUndefined();
    // The removed Rituals tab, and its catalogs, open the Shop's categories.
    expect(canonicalHashRedirect("#/characters/one/edit?tab=rituals")).toBe(
      "#/characters/one/edit?tab=shop&category=rituals",
    );
    expect(
      canonicalHashRedirect(
        "#/characters/one/edit?tab=rituals&category=martial-practices",
      ),
    ).toBe("#/characters/one/edit?tab=shop&category=martial-practices");
    expect(
      canonicalHashRedirect("#/characters/one/edit?tab=rituals&category=bogus"),
    ).toBe("#/characters/one/edit?tab=shop&category=rituals");
    expect(
      parseHashRoute("#/characters/one/edit?tab=equipment&section=shop"),
    ).toMatchObject({
      builder: { workspace: "shop", category: "items" },
    });
    expect(
      canonicalHashRedirect(
        "#/characters/one/edit?tab=equipment&section=inventory",
      ),
    ).toBe("#/characters/one/edit?tab=inventory");
    expect(
      canonicalHashRedirect(
        "#/characters/one/edit?tab=equipment&section=loadout",
      ),
    ).toBe("#/characters/one/edit?tab=loadout");
  });

  it("pushes major destinations, restores them Back/Forward, and deduplicates synchronization", () => {
    const entries = ["#/characters"];
    let index = 0;
    const target = {
      location: {
        get hash() {
          return entries[index]!;
        },
      },
      history: {
        pushState: (_data: null, _unused: string, url: string) => {
          entries.splice(index + 1, entries.length, url);
          index += 1;
        },
        replaceState: (_data: null, _unused: string, url: string) => {
          entries[index] = url;
        },
      },
    };
    const build = characterEditorHash("one", {
      workspace: "build",
      level: 4,
      section: "feats",
    });
    const overview = characterEditorHash("one", { workspace: "details" });
    const inventory = characterEditorHash("one", {
      workspace: "equipment",
    });
    expect(commitHashNavigation(target, build)).toBe(true);
    expect(commitHashNavigation(target, overview)).toBe(true);
    expect(commitHashNavigation(target, inventory)).toBe(true);
    expect(commitHashNavigation(target, inventory)).toBe(false);
    expect(entries).toHaveLength(4);

    index -= 1;
    expect(parseHashRoute(target.location.hash)).toMatchObject({
      builder: { workspace: "details" },
    });
    index -= 1;
    expect(parseHashRoute(target.location.hash)).toMatchObject({
      builder: { workspace: "build", level: 4, section: "feats" },
    });
    index += 1;
    expect(parseHashRoute(target.location.hash)).toMatchObject({
      builder: { workspace: "details" },
    });

    expect(commitHashNavigation(target, overview, true)).toBe(false);
    expect(entries).toHaveLength(4);
  });

  it("falls back to Characters for empty, retired, and unknown routes", () => {
    expect(parseHashRoute("")).toEqual({ page: "characters" });
    expect(parseHashRoute("#/compendium?text=stone")).toEqual({
      page: "characters",
    });
    expect(parseHashRoute("#/compendium/entity/ID%3ATEST%2FONE")).toEqual({
      page: "characters",
    });
    expect(parseHashRoute("#/not-a-page")).toEqual({ page: "characters" });
    expect(parseHashRoute("#/characters/%E0%A4%A")).toEqual({
      page: "characters",
    });
  });

  it("canonicalizes unsupported hashes without rewriting supported routes", () => {
    expect(canonicalHashRedirect("")).toBe("#/characters");
    expect(canonicalHashRedirect("#/compendium/entity/old-id")).toBe(
      "#/characters",
    );
    expect(canonicalHashRedirect("#/not-a-page")).toBe("#/characters");
    expect(canonicalHashRedirect("#/characters/character%201/edit")).toBe(
      "#/characters/character%201/edit?tab=build",
    );
    expect(
      canonicalHashRedirect("#/characters/character%201/edit?tab=build"),
    ).toBeUndefined();
    expect(canonicalHashRedirect("#/settings")).toBe(undefined);
  });
  it("routes to a Settings section by its visible name, dropping unknown ones", () => {
    expect(parseHashRoute("#/settings")).toEqual({ page: "settings" });
    expect(parseHashRoute("#/settings?section=game-content")).toEqual({
      page: "settings",
      section: "game-content",
    });
    for (const [section, name] of Object.entries(SETTINGS_SECTION_NAMES)) {
      // Each slug is the section's visible heading, like the builder tabs.
      expect(section).toBe(
        name.toLowerCase().replace(/&/g, "").trim().replace(/\s+/g, "-"),
      );
      const hash = settingsHash(section as SettingsSection);
      expect(hash).toBe(`#/settings?section=${section}`);
      expect(canonicalHashRedirect(hash)).toBeUndefined();
    }
    expect(settingsHash()).toBe("#/settings");
    expect(canonicalHashRedirect("#/settings?section=theme")).toBe(
      "#/settings",
    );
    expect(canonicalHashRedirect("#/settings?section=")).toBe("#/settings");
    expect(canonicalHashRedirect("#/settings?section=campaigns&other=1")).toBe(
      "#/settings?section=campaigns",
    );
    expect(sheetBackLabel("#/settings?section=campaigns")).toBe(
      "Return to settings",
    );
  });
  it("sends old campaign invite links to Settings (D116)", () => {
    expect(parseHashRoute("#/campaigns/join/pathfinder")).toEqual({
      page: "settings",
    });
    for (const hash of [
      "#/campaigns/join/pathfinder",
      "#/campaigns/join/my%20game?x=1",
      "#/campaigns/join/",
      "#/campaigns/join/%E0%A4%A",
      "#/campaigns/join/a/b",
    ])
      expect(canonicalHashRedirect(hash)).toBe("#/settings");
    expect(canonicalHashRedirect("#/campaigns/joined")).toBe("#/characters");
  });
  it("gives Retraining its own builder tab, redirecting the old Build section", () => {
    expect(
      parseHashRoute("#/characters/c/edit?tab=retraining&level=4"),
    ).toMatchObject({ builder: { workspace: "retraining", level: 4 } });
    expect(
      parseHashRoute(
        "#/characters/c/edit?tab=build&level=4&section=retraining",
      ),
    ).toMatchObject({ builder: { workspace: "retraining", level: 4 } });
    expect(
      characterEditorHash("c", { workspace: "retraining", level: 4 }),
    ).toBe("#/characters/c/edit?tab=retraining&level=4");
  });
});
