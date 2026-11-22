// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { InstalledContentPack } from "@4ecb/browser-storage";
import { SETTINGS_SECTION_NAMES, settingsSectionHeadingId } from "./routes";
import type { SettingsSection } from "./routes";
import type { ContentPackManifest } from "@4ecb/content-pack";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// #/settings?section=<slug> lands on that section: scrolled into view with
// focus on its heading (routes.ts settingsHash).
const activation = vi.hoisted(() => ({
  activateContentProfile: vi.fn(),
}));

vi.mock("./profile-activation", () => activation);

vi.mock("./character-export", () => ({ downloadCharacterBackup: vi.fn() }));
vi.mock("@4ecb/browser-storage", () => ({
  CharacterRepository: class {
    listMetadataPartitioned = () =>
      Promise.resolve({ active: [], deleted: [] });
  },
  CampaignRepository: class {
    list = () => Promise.resolve([]);
  },
  ContentPackRepository: class {
    deactivate = () => Promise.resolve();
  },
}));

const { SettingsPage } = await import("./SettingsPage");

const noop = () => undefined;

const personal: InstalledContentPack = {
  manifest: {
    packId: "homebrew",
    contentDigest: "h1",
    name: "Homebrew",
  } as ContentPackManifest,
  origin: "personal",
};

describe("SettingsPage section landing", () => {
  let container: HTMLDivElement;
  let root: Root;
  const onChanged = vi.fn(() => Promise.resolve());
  const scrolled: Element[] = [];

  beforeEach(() => {
    scrolled.length = 0;
    Element.prototype.scrollIntoView = function scrollIntoView(this: Element) {
      scrolled.push(this);
    };
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function render(section?: SettingsSection): void {
    act(() =>
      root.render(
        <SettingsPage
          installedPacks={[personal]}
          advertisedPacks={[]}
          contentDownloads={{}}
          onChanged={onChanged}
          onRetryAdvertised={() => Promise.resolve()}
          theme="system"
          onThemeChange={noop}
          hideFlavortext={false}
          onHideFlavortextChange={noop}
          showEntitySource={false}
          onShowEntitySourceChange={noop}
          countCoinWeight={false}
          onCountCoinWeightChange={noop}
          hideInapplicableItemProperties
          onHideInapplicableItemPropertiesChange={noop}
          mergeFunds={false}
          onMergeFundsChange={noop}
          matchContentByName={false}
          onMatchContentByNameChange={noop}
          resolveAbilityChoices={false}
          onResolveAbilityChoicesChange={noop}
          proficientEquipmentOnly={false}
          onProficientEquipmentOnlyChange={noop}
          abbreviateAbilityValues={false}
          onAbbreviateAbilityValuesChange={noop}
          printCardTextSize={8}
          onPrintCardTextSizeChange={noop}
          {...(section === undefined ? {} : { section })}
          paperSize="letter"
          onPaperSizeChange={noop}
        />,
      ),
    );
  }

  it("gives every section a heading named like its slug", () => {
    render();
    for (const [section, name] of Object.entries(SETTINGS_SECTION_NAMES)) {
      const heading = document.getElementById(
        settingsSectionHeadingId(section as SettingsSection),
      );
      expect(heading?.tagName).toBe("H3");
      expect(heading?.textContent).toBe(name);
    }
    expect(scrolled).toEqual([]);
    expect(document.activeElement).toBe(document.body);
  });

  it("scrolls the named section into view and focuses its heading", () => {
    render("campaigns");
    const heading = document.getElementById(
      settingsSectionHeadingId("campaigns"),
    );
    expect(document.activeElement).toBe(heading);
    expect(scrolled).toEqual([heading?.closest("section")]);
    render("game-content");
    expect(document.activeElement).toBe(
      document.getElementById(settingsSectionHeadingId("game-content")),
    );
  });
});
