import { describe, expect, it } from "vitest";

import { appStyles } from "./test-styles";
import { applyThemePreference, parseThemePreference } from "./theme";

describe("theme preference", () => {
  it("accepts only explicit light and dark overrides", () => {
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("unknown")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
  });

  it("leaves system preference to CSS and applies explicit overrides", () => {
    const root = {
      dataset: {} as Record<string, string | undefined>,
      style: { colorScheme: "" },
    } as unknown as HTMLElement;
    applyThemePreference(root, "dark");
    expect(root.dataset.theme).toBe("dark");
    applyThemePreference(root, "system");
    expect(root.dataset.theme).toBeUndefined();
    // The stylesheet owns color-scheme; no inline value overrides it.
    expect(root.style.colorScheme).toBe("");
  });
});

/** The declarations of every top-level rule whose selector is exactly
 *  `selector` (nested in `@media` blocks too). */
function rulesFor(css: string, selector: string): string[] {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return [
    ...css.matchAll(
      new RegExp(`(?:^|[}\\n])\\s*${escaped}\\s*\\{([^}]*)\\}`, "g"),
    ),
  ].map((match) => match[1] ?? "");
}

describe("theme stylesheet", () => {
  const css = appStyles;

  it("pairs color-scheme with every token block", () => {
    // Light tokens on :root, dark ones for the override and the system
    // preference: the UA's widgets must use the scheme of the tokens.
    const root = rulesFor(css, ":root").find((body) =>
      body.includes("--background:"),
    );
    expect(root).toMatch(/color-scheme:\s*light;/);
    const darkBlocks = [
      ...rulesFor(css, ':root[data-theme="dark"]'),
      ...rulesFor(css, ":root:not([data-theme])"),
    ].filter((body) => body.includes("--background:"));
    expect(darkBlocks).toHaveLength(2);
    for (const body of darkBlocks)
      expect(body).toMatch(/color-scheme:\s*dark;/);
    // The system dark block sits behind the media query.
    expect(css).toMatch(
      /@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme\]\) \{\s*color-scheme: dark;/,
    );
  });

  it("gives native form controls and select options token colors", () => {
    for (const body of rulesFor(
      css,
      "button,\ninput,\nselect,\ntextarea",
    ).filter((rule) => rule.includes("color:")))
      expect(body).toMatch(/background: var\(--surface-raised\);/);
    const options = rulesFor(css, "select option,\nselect optgroup");
    expect(options).toHaveLength(1);
    expect(options[0]).toMatch(/background-color: var\(--surface-raised\);/);
    expect(options[0]).toMatch(/color: var\(--text\);/);
  });

  it("never makes a select's own background transparent", () => {
    // A transparent select's open list falls back to the system field
    // color under themed text (white on white in dark theme).
    const offenders = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
      .filter(
        ([, selector, body]) =>
          /\bselect\b/.test(selector ?? "") &&
          /background(?:-color)?:\s*(?:transparent|none)/.test(body ?? ""),
      )
      .map(([, selector]) => selector?.trim());
    expect(offenders).toEqual([]);
  });
});
