import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BoundContentNotice } from "./BoundContentNotice";
import { appStyles } from "./test-styles";

const message = {
  summary: "Bluff was made with game content this browser doesn't have.",
  lines: ["local-wotc-corrected (version dcce0349): missing"],
  install: "local-wotc-corrected.4ecp in Settings → Game content",
  settingsSection: "game-content" as const,
};

describe("BoundContentNotice", () => {
  it("says what is missing and always offers Settings", () => {
    const html = renderToStaticMarkup(<BoundContentNotice message={message} />);
    expect(html).toContain("Game content isn&#x27;t installed");
    expect(html).toContain("local-wotc-corrected (version dcce0349): missing");
    expect(html).toContain(
      "To use it here, import local-wotc-corrected.4ecp in Settings → Game content.",
    );
    expect(html).toContain("Open Game content settings");
    expect(html).not.toContain("Move to");
  });

  it("offers the move onto installed content when there is a target", () => {
    const html = renderToStaticMarkup(
      <BoundContentNotice
        message={{ ...message, install: "" }}
        moveLabel="Core + House"
        onMove={() => undefined}
      />,
    );
    expect(html).toContain("Move to Core + House");
    expect(html).toContain("Open Game content settings");
    expect(html).not.toContain("To use it here");
  });

  it("names the Campaigns section for a missing campaign revision", () => {
    const html = renderToStaticMarkup(
      <BoundContentNotice
        message={{ ...message, settingsSection: "campaigns" }}
      />,
    );
    expect(html).toContain("Open Campaign settings");
  });

  it("styles the notice in the choice-details stylesheet", () => {
    expect(appStyles).toContain(".bound-content-notice");
    expect(appStyles).toContain(".bound-content-actions");
  });
});
