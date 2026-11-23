import { Fragment, type ReactNode } from "react";

import { ABILITY_ABBREVIATIONS } from "./ability-abbreviations";

/**
 * Display-only transforms for power rules text on cards: ability-name
 * abbreviation and tooltips on compact ability values. Calculations stay in
 * the rules engine and sheet model.
 */

export function abbreviatePowerAbilities(value: string): string {
  return ABILITY_ABBREVIATIONS.reduce(
    (result, [ability, abbreviation]) =>
      result.replace(
        new RegExp(`\\b(?:your\\s+)?${ability}(?:\\s+modifier)?\\b`, "giu"),
        abbreviation,
      ),
    value,
  );
}

/** The compact values the sheet model writes into power text ("CHA (4)",
 *  "STR (-1)", "½ level (5)"); the renderer only adds their tooltip. */
const COMPACT_VALUE_PATTERN =
  /\b(STR|CON|DEX|INT|WIS|CHA) \((-?\d+)\)|½ level \((\d+)\)/gu;

const ABILITY_NAMES: ReadonlyMap<string, string> = new Map(
  ABILITY_ABBREVIATIONS.map(([ability, abbreviation]) => [
    abbreviation,
    ability,
  ]),
);

/**
 * Underlines each compact value in sheet-model power text with a tooltip
 * naming what it is ("Charisma modifier"). The text itself, numbers
 * included, is the sheet model's.
 */
export function renderPowerText(
  value: string,
  abbreviateAbilityValues: boolean,
): ReactNode {
  if (!abbreviateAbilityValues) return value;
  const matches = [...value.matchAll(COMPACT_VALUE_PATTERN)];
  if (matches.length === 0) return value;
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const [index, match] of matches.entries()) {
    const start = match.index;
    const abbreviation = match[1];
    const title =
      abbreviation === undefined
        ? "One-half your level"
        : `${ABILITY_NAMES.get(abbreviation) ?? abbreviation} modifier`;
    if (start > cursor) nodes.push(value.slice(cursor, start));
    nodes.push(
      <abbr
        className="power-value-abbreviation"
        key={`${start}-${index}`}
        title={title}
      >
        {match[0]}
      </abbr>,
    );
    cursor = start + match[0].length;
  }
  if (cursor < value.length) nodes.push(value.slice(cursor));
  return nodes.map((node, index) => <Fragment key={index}>{node}</Fragment>);
}
