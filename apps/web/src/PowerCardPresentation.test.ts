import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  abbreviatePowerAbilities,
  renderPowerText,
} from "./PowerCardPresentation";

const markup = (value: string) =>
  renderToStaticMarkup(
    createElement(Fragment, null, renderPowerText(value, true)),
  );

describe("power card text presentation", () => {
  it("keeps Build formulas authored while abbreviating ability names", () => {
    expect(
      abbreviatePowerAbilities(
        "Strength + 1 vs. AC; 2[W] + your Strength modifier damage, and gain your Wisdom modifier temporary hit points.",
      ),
    ).toBe(
      "STR + 1 vs. AC; 2[W] + STR damage, and gain WIS temporary hit points.",
    );
  });

  it("adds a tooltip to the sheet model's compact values, text unchanged", () => {
    const rendered = markup(
      "2[W] + CHA (4) damage, STR (-1) or DEX (3), and ½ level (5) more.",
    );
    expect(rendered).toContain(
      '2[W] + <abbr class="power-value-abbreviation" title="Charisma modifier">CHA (4)</abbr> damage',
    );
    expect(rendered).toContain(
      '<abbr class="power-value-abbreviation" title="Strength modifier">STR (-1)</abbr> or <abbr class="power-value-abbreviation" title="Dexterity modifier">DEX (3)</abbr>',
    );
    expect(rendered).toContain(
      '<abbr class="power-value-abbreviation" title="One-half your level">½ level (5)</abbr> more.',
    );
    // An authored abbreviation without a value is left alone.
    expect(markup("CHA vs. Will")).toBe("CHA vs. Will");
    expect(renderPowerText("CHA (4)", false)).toBe("CHA (4)");
  });
});
