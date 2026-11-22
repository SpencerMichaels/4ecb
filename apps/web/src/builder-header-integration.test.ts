import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { appStyles } from "./test-styles";

const source = readFileSync(
  new URL("./CharacterEditorPage.tsx", import.meta.url),
  "utf8",
);
const characterDetailsEditor = readFileSync(
  new URL("./CharacterDetailsEditor.tsx", import.meta.url),
  "utf8",
);
const choiceEditors = readFileSync(
  new URL("./ChoiceEditors.tsx", import.meta.url),
  "utf8",
);
const iconSource = readFileSync(new URL("./Icon.tsx", import.meta.url), "utf8");
const styles = appStyles;

describe("builder header integration", () => {
  it("renders key statistics from the effective-level evaluation", () => {
    expect(source).toContain(
      "const currentEvaluation = evaluationAtHorizon(\n    currentEvaluationResult,\n    build?.effectiveLevel,\n  );",
    );
    expect(source).toContain(
      "<BuilderCharacterStats evaluation={currentEvaluation} />",
    );
    expect(source).not.toContain(
      "<BuilderCharacterStats evaluation={planningEvaluation}",
    );
    expect(source).not.toContain(
      "<BuilderCharacterStats evaluation={selectedLevelEvaluation}",
    );
  });

  it("keeps sheet navigation and compact history controls in the tab bar", () => {
    const tabsBar = source.slice(
      source.indexOf('<div className="builder-tabs-bar">'),
      source.indexOf('<div className="builder-workspace"'),
    );

    expect(tabsBar).toContain("Character sheet");
    expect(tabsBar).toContain('aria-label="Builder status"');
    expect(tabsBar).toContain('aria-label="Undo"');
    expect(tabsBar).toContain('title="Undo"');
    expect(tabsBar).toContain('aria-label="Redo"');
    expect(tabsBar).toContain('title="Redo"');
    expect(tabsBar).not.toContain('<div className="builder-actions">');
  });

  it("shows save state with distinct icons while keeping its message accessible", () => {
    const tabsBar = source.slice(
      source.indexOf('<div className="builder-tabs-bar">'),
      source.indexOf('<div className="builder-workspace"'),
    );

    expect(source).toContain('if (phase === "saved") return "save-check"');
    expect(source).toContain('if (phase === "failed") return "save-off"');
    expect(source).toContain('return "save-pen"');
    expect(iconSource).toContain('"save-check": SaveCheck');
    expect(iconSource).toContain('"save-pen": SavePen');
    expect(iconSource).toContain('"save-off": SaveOff');
    expect(tabsBar).toContain("title={saveState.message}");
    expect(tabsBar).toContain(
      '<span className="visually-hidden">{saveState.message}</span>',
    );
    expect(tabsBar).toContain(
      'role={saveState.phase === "failed" ? "alert" : "status"}',
    );
    expect(tabsBar).toContain(
      'saveState.phase === "failed" ? "assertive" : "polite"',
    );
    expect(tabsBar).not.toContain("            {saveState.message}");
    expect(styles).toMatch(/\.save-saved\s*\{[^}]*color: var\(--success\)/);
    expect(styles).toMatch(
      /\.builder-status > :is\(\.save-loading, \.save-saving\)\s*\{[^}]*color: var\(--accent\)/,
    );
    expect(styles).toMatch(/\.save-failed\s*\{[^}]*color: var\(--danger\)/);
  });

  it("shows only nonzero builder health counts as labeled icon indicators", () => {
    const tabsBar = source.slice(
      source.indexOf('<div className="builder-tabs-bar">'),
      source.indexOf('<div className="builder-workspace"'),
    );

    expect(tabsBar).toContain("{totalUnresolved > 0 ? (");
    expect(tabsBar).toContain("{warningCount > 0 ? (");
    expect(tabsBar).toContain("{errorCount > 0 ? (");
    expect(tabsBar).toContain("{houseRuleCount > 0 ? (");
    expect(tabsBar).toContain('<Icon name="circle-help" />');
    expect(tabsBar).toContain('<Icon name="warning" />');
    expect(tabsBar).toContain('<Icon name="circle-x" />');
    expect(tabsBar).toContain('<Icon name="house" />');
    expect(tabsBar).toContain("aria-label={`${totalUnresolved} unresolved");
    expect(tabsBar).toContain("aria-label={`${warningCount}");
    expect(tabsBar).toContain(
      '<span aria-hidden="true">{totalUnresolved}</span>',
    );
    expect(tabsBar).toContain('<span aria-hidden="true">{warningCount}</span>');
    expect(tabsBar).toContain('<span aria-hidden="true">{errorCount}</span>');
    expect(tabsBar).toContain(
      '<span aria-hidden="true">{houseRuleCount}</span>',
    );
    expect(tabsBar).not.toContain(
      ">\n            {totalUnresolved} unresolved\n          </span>",
    );
    expect(tabsBar).not.toContain(
      '>\n            {warningCount} {warningCount === 1 ? "warning" : "warnings"}\n          </span>',
    );
    expect(iconSource).toContain('"circle-help": CircleHelp');
    expect(iconSource).toContain('"circle-x": CircleX');
    expect(iconSource).toContain("house: House");
    expect(source).toContain(
      "const totalUnresolved = builderIssues.unresolved.length",
    );
    expect(source).toContain(
      "const warningCount = builderIssues.warnings.length",
    );
    expect(source).toContain("const errorCount = builderIssues.errors.length");
    expect(source).toContain(
      "const houseRuleCount = builderIssues.houseRules.length",
    );
    expect(source).not.toContain("const warningCount = Math.max(");
  });

  it("uses a compact current-level indicator for unresolved character details", () => {
    const tabsBar = source.slice(
      source.indexOf('<div className="builder-tabs-bar">'),
      source.indexOf('<div className="builder-workspace"'),
    );

    expect(source).toContain("const unresolvedCharacterDetailChoices");
    expect(source).toContain("choice.level <= (build?.effectiveLevel");
    expect(tabsBar).toContain(
      "{unresolvedCharacterDetailChoices.length > 0 ? (",
    );
    expect(tabsBar).toContain('<Icon name="circle-help" />');
    expect(tabsBar).not.toContain("Needs attention");
    expect(tabsBar).not.toContain(
      "{unresolvedCharacterDetailChoices.length}</span>",
    );
    expect(characterDetailsEditor).toContain(
      'className={`character-detail-choice${unresolved(choice) ? " is-unresolved" : ""}`}',
    );
    expect(characterDetailsEditor).toContain(
      'className="detail-choice-attention"',
    );
  });

  it("uses shared typography classes for selection-pane heading levels", () => {
    expect(choiceEditors).toContain(
      'hideLabel ? "visually-hidden" : "selection-subsection-heading"',
    );
    expect(characterDetailsEditor).toContain(
      '<h4 className="selection-section-heading selection-section-heading--panel">',
    );
    expect(source).toContain('className="selection-section-heading"');
    expect(styles).toMatch(
      /\.selection-section-heading\s*\{[^}]*font-size: 0\.95rem;[^}]*font-weight: 800;[^}]*line-height: 1\.35;/,
    );
    expect(styles).toMatch(
      /\.selection-subsection-heading\s*\{[^}]*font-size: 0\.85rem;[^}]*font-weight: 800;[^}]*line-height: 1\.5;/,
    );
    expect(styles).not.toMatch(
      /\.compact-choice-picker > legend,\s*\.character-detail-choice-heading h5/,
    );
  });
  it("gives every control right of the tabs one borderless, centered style", () => {
    expect(styles).toMatch(
      /\.builder-status > :is\(button, a, \.save-status\),\s*\.builder-status > \.action-menu > button\s*\{[^}]*border: 0;[^}]*display: inline-flex;[^}]*height: 2rem;[^}]*justify-content: center;/,
    );
    expect(styles).toMatch(/\.builder-status \.icon\s*\{[^}]*height: 1\.1rem;/);
    expect(styles).not.toContain(".builder-status .icon-only-button");
    // Level section tabs mark selection with a bottom line, like the main tabs.
    expect(styles).toMatch(
      /\.level-choice-tabs button\[aria-selected="true"\]\s*\{[^}]*border-bottom-color: var\(--accent\)/,
    );
    expect(styles).not.toMatch(
      /\.level-choice-tabs button\s*\{[^}]*border-top:/,
    );
  });
});

describe("one table or none at a time", () => {
  it("folds a tab's table choices into an accordion opened only by its headings", () => {
    // Even a tab's only table choice folds, so its heading shows the pick.
    expect(source).toContain("    return units;\n  })();");
    // A heading opens its item; the open heading folds it (none open).
    expect(source).toContain(
      "setAccordionOverride({ tab: accordionTabKey, key: null });",
    );
    expect(source).toContain(
      "if (firstChoiceId !== undefined) setSelectedChoiceId(firstChoiceId);",
    );
    // The fold itself is the shared ChoiceAccordionItem (also Retraining).
    expect(source).toContain("<ChoiceAccordionItem");
    expect(
      readFileSync(
        new URL("./ChoiceAccordionItem.tsx", import.meta.url),
        "utf8",
      ),
    ).toContain("{open ? children : null}");
    // By default the open item follows the tab's selected choice, which a
    // selection never moves: no auto-advance to the next unresolved choice.
    // Arrival selects the first unresolved choice or none, so a filled tab
    // arrives folded (see arrivalChoiceId/defaultAccordionUnit).
    expect(source).toContain("defaultAccordionUnit(");
    // A tab's arrival reads every slot of its units (presentedUnitChoices),
    // so a half-filled group of skills or at-wills still counts as open.
    expect(source).toContain(
      "presentedUnitChoices(activeSectionChoices, levelChoicePresentation)",
    );
    expect(source).toContain("setSelectedChoiceId(activeSectionArrivalId);");
    expect(source).toContain(
      "presentedUnitChoices(sectionChoices, levelChoicePresentation)",
    );
    expect(source).toContain(
      "setSelectedChoiceId(arrivalChoiceId(destinationChoices));",
    );
    // Only the first visit to a level tab arrives folded: a later visit, by
    // any route, reopens what was open when the player left (remembered per
    // level tab for the editing session, view-state), unless a Review is
    // landing on its own choice.
    expect(source).toContain(
      "arrivalAccordionOverride(current, arrivedTabKey, remembered),",
    );
    expect(source).toContain("buildLanding === undefined");
    expect(source).toContain("levelTabVisits.get(arrivedTabKey)");
    expect(source).toContain("<LevelTabViewMemory");
  });

  it("makes starting presets an accordion item that starts closed", () => {
    expect(source).toContain('key: "presets",');
    expect(source).toContain('toggleAccordion("presets")');
    expect(choiceEditors).not.toContain("<summary>Starting presets</summary>");
  });

  it("leads an issue to the tab and step that present its choice", () => {
    const handler = source.slice(
      source.indexOf("const navigateToDiagnosticIssue ="),
      source.indexOf("const activateLevelSection ="),
    );

    // A feat-granted class feature is step 2 of the feat's flow on the
    // Feats tab, not on the Class tab its own type suggests.
    expect(handler).toContain("presentedChoiceSection(");
    expect(handler).not.toContain("legacyChoiceSection(choice)");
    // Review lands on the exact step (review-landing.ts), and only once the
    // Build tab's evaluation lists full candidates: a Review from another
    // tab first renders tables holding only their picks.
    expect(handler).toContain("reviewLandingElementIds(");
    expect(source).toContain('planningDetailFor?.workspace === "build"');
    // A pick that opens a new flow step scrolls to it the same way, without
    // taking focus from the table.
    expect(source).toContain(
      "openedFlowStepId(seenFlowSteps.stepIds, levelChoicePresentation)",
    );
    expect(source).toContain("landOnBuild([choiceSectionId(opened)], false);");
    // Instant scrolling only, so reduced-motion users never get animation.
    expect(source).not.toContain('behavior: "smooth"');
  });
});

describe("Details campaign select (D116)", () => {
  it("reviews a campaign change in the content-update dialog", () => {
    expect(characterDetailsEditor).toContain("<CharacterCampaignField");
    expect(source).toContain(
      "setCampaignChange(\n                    campaignChangeTarget(campaign, {",
    );
    expect(source).toContain("target={campaignChange}");
    // Cancel closes the dialog; the select keeps the character's campaign.
    expect(source).toContain("onClose={() => setCampaignChange(undefined)}");
  });
});

describe("builder tabs keep their view (view-state)", () => {
  it("gives Retraining its own level, apart from the Build tab's", () => {
    const retraining = source.slice(
      source.indexOf("<RetrainingWorkspace"),
      source.indexOf("onRequestDetails={setExpandedReplacementChoiceId}"),
    );
    // A Retraining row selects Retraining's level only.
    expect(retraining).toContain(
      "selectedLevel={retrainingLevel ?? selectedLevel}",
    );
    expect(retraining).toContain("setRetrainingLevel(level);");
    expect(retraining).not.toContain("setSelectedLevel(");
    // Its route and its Review set its level, not the Build tab's.
    expect(source).toContain(
      "if (navigation.level !== undefined) setRetrainingLevel(navigation.level);",
    );
    expect(source).toContain(
      "if (isOptionalRetrainingChoice(choice)) {\n      setRetrainingLevel(choice.level);",
    );
    // Each tab button returns to its own tab's level.
    expect(source).toContain(
      'workspace: "retraining",\n                      level: retrainingLevel ?? selectedLevel,',
    );
    expect(source).toContain(
      'workspace: "build",\n                      level: selectedLevel,',
    );
    // Retraining's candidate lists are requested at its own level.
    expect(source).toContain("selectedLevel: detailLevel,");
  });

  it("scopes every tab's view per character and tab", () => {
    expect(source).toContain("const viewScope = `character:${characterId}`;");
    for (const tab of ["overview", "retraining"])
      expect(source).toContain(
        `<ViewStateScope name={\`\${viewScope}/tab:${tab}\`}>`,
      );
    expect(source).toContain(
      'viewStateScope={`${viewScope}/tab:build/level:${selectedLevel}/section:${activeLevelSection ?? "empty"}`}',
    );
    expect(source).toContain("viewStateScope={`${viewScope}/tab:details`}");
    // Inventory, Loadout and Shop are tabs of their own.
    expect(source).toContain(
      'name={`${viewScope}/tab:${workspaceTab === "shop" ? "shop" : viewTab}`}',
    );
    // Page scroll per tab on narrow windows; each tab's own scroller.
    expect(source).toContain(
      "useViewScroll(WINDOW_SCROLL, `scroll.window:${viewTab}`, viewScope);",
    );
    for (const tab of ["overview", "details", "diagnostics", "house-rules"])
      expect(source).toMatch(
        new RegExp(`"scroll\\.tab",\\s*\`\\$\\{viewScope\\}/tab:${tab}\``),
      );
    expect(source).toContain(
      'memoryKey={`inspected:${openAccordionKey ?? "none"}`}',
    );
    for (const ref of [
      "ref={overviewScroll}",
      "ref={detailsScroll}",
      "ref={diagnosticsScroll}",
      "ref={houseRulesScroll}",
      "ref={buildDetailPane}",
    ])
      expect(source).toContain(ref);
  });

  it("lets a requested Review landing outrank remembered scroll", () => {
    const landing = readFileSync(
      new URL("./review-landing.ts", import.meta.url),
      "utf8",
    );
    expect(landing).toContain("return suppressViewScrollRestores();");
  });
});
