import {
  getAttribute,
  type ContentAttribute,
  type RuleStatement,
} from "@4ecb/content-domain";

export interface LevelRange {
  readonly minimum: number;
  readonly maximum: number;
}

export interface RuleSource {
  readonly providerId: string;
  readonly ordinal: number;
  readonly original: RuleStatement;
  readonly level: LevelRange;
  readonly unknownAttributes: readonly ContentAttribute[];
}

interface BaseRule {
  readonly source: RuleSource;
  readonly requires?: string;
}

export interface StatAddRule extends BaseRule {
  readonly kind: "statadd";
  readonly name: string;
  readonly value: string;
  /** Present but empty for `type=""`: native FillStringField interns ""
   *  as a real type (`-Module-.cs` ~32018, ST_Enter ~36826), so every
   *  `type=""` statadd shares one empty bonus type. */
  readonly bonusType?: string;
  readonly condition?: string;
  readonly wearing?: string;
  readonly notWearing?: string;
  readonly zero?: string;
  readonly nonZero?: string;
  readonly halfPoint?: string;
  readonly statMinimum?: string;
}

export interface TextStringRule extends BaseRule {
  readonly kind: "textstring";
  readonly name: string;
  readonly value: string;
  readonly condition?: string;
  readonly wearing?: string;
}

export interface StatAliasRule extends BaseRule {
  readonly kind: "statalias";
  readonly name: string;
  readonly alias: string;
}

export interface GrantRule extends BaseRule {
  readonly kind: "grant";
  readonly name: string;
  readonly type?: string;
}

export interface DropRule extends BaseRule {
  readonly kind: "drop";
  readonly name?: string;
  readonly type?: string;
  readonly select?: string;
}

export interface SelectRule extends BaseRule {
  readonly kind: "select";
  readonly type: string;
  /** The authored slot count; 0 when `countFormula` gives it instead. */
  readonly number: number;
  /** A modern `number` formula (D121): the count depends on an ability. */
  readonly countFormula?: SelectCountFormula;
  readonly category?: string;
  readonly name?: string;
  readonly spellbook?: string;
  readonly prepare?: string;
  readonly optional: boolean;
  readonly existing: boolean;
  readonly defaultId?: string;
  readonly grant?: string;
  readonly label?: string;
}

/**
 * A select `number` given by an ability modifier (D121, a modern extension
 * the legacy builder lacks): `ABILITYMOD(X)`, `MINONEMOD(X)` (at least 1)
 * or `HALFMOD(X)`, the statadd link forms, of the ability at the choice's
 * level, optionally wrapped in `GAIN(…)`: how far that value exceeds its
 * highest at any earlier level (0 before level 1). A count below 0 is 0.
 */
export interface SelectCountFormula {
  /** The ability's full name ("Intelligence"). */
  readonly ability: string;
  readonly minimumOne: boolean;
  readonly half: boolean;
  readonly gain: boolean;
}

const COUNT_FORMULA_ABILITIES: Readonly<Record<string, string>> = {
  str: "Strength",
  strength: "Strength",
  con: "Constitution",
  constitution: "Constitution",
  dex: "Dexterity",
  dexterity: "Dexterity",
  int: "Intelligence",
  intelligence: "Intelligence",
  wis: "Wisdom",
  wisdom: "Wisdom",
  cha: "Charisma",
  charisma: "Charisma",
};

/** A select `number` formula, or undefined for a literal (or unknown). */
export function parseSelectCountFormula(
  value: string,
): SelectCountFormula | undefined {
  const gain = /^GAIN\((.+)\)$/i.exec(value.trim());
  const inner = (gain?.[1] ?? value).trim();
  const link = /^(ABILITYMOD|MINONEMOD|HALFMOD)\((.+)\)$/i.exec(inner);
  if (link?.[1] === undefined || link[2] === undefined) return undefined;
  const ability = COUNT_FORMULA_ABILITIES[link[2].trim().toLocaleLowerCase()];
  if (ability === undefined) return undefined;
  const modifier = link[1].toLocaleUpperCase();
  return {
    ability,
    minimumOne: modifier === "MINONEMOD",
    half: modifier === "HALFMOD",
    gain: gain !== null,
  };
}

export interface ReplaceRule extends BaseRule {
  readonly kind: "replace";
  readonly name?: string;
  readonly optional: boolean;
  readonly multiclass?: string;
  readonly powerReplace?: string;
  readonly retrain?: string;
  readonly powerSwap?: string;
  readonly label?: string;
}

/**
 * Native `power-replace="GAIN:LOSE"` (D20Choice PowerReplaceCategory and
 * ChoiceMatch): GAIN names the one Power gained (a name or ID; a leading
 * `$` makes it a choice instead), LOSE is the category a lost power must
 * match. Without a ':' every owned power qualifies.
 */
export function splitPowerReplace(value: string): {
  readonly gain: string;
  readonly lose: string;
} {
  const separator = value.indexOf(":");
  return separator < 0
    ? { gain: value.trim(), lose: "" }
    : {
        gain: value.slice(0, separator).trim(),
        lose: value.slice(separator + 1).trim(),
      };
}

export interface SuggestRule extends BaseRule {
  readonly kind: "suggest";
  readonly name: string;
  readonly type: string;
}

export interface ModifyRule extends BaseRule {
  readonly kind: "modify";
  readonly field: string;
  readonly name?: string;
  readonly type?: string;
  readonly select?: string;
  readonly value?: string;
  readonly listAddition?: string;
  readonly dieIncrease?: string;
  readonly wearing?: string;
}

export interface UnknownRule extends BaseRule {
  readonly kind: "unknown";
  readonly statementName: string;
}

export type ExecutableRule =
  | StatAddRule
  | TextStringRule
  | StatAliasRule
  | GrantRule
  | DropRule
  | SelectRule
  | ReplaceRule
  | SuggestRule
  | ModifyRule
  | UnknownRule;

function optional(statement: RuleStatement, name: string): string | undefined {
  const value = getAttribute(statement.attributes, name)?.trim();
  return value === undefined || value.length === 0 ? undefined : value;
}

function required(statement: RuleStatement, name: string): string {
  return optional(statement, name) ?? "";
}

function boolean(value: string | undefined): boolean {
  return (
    value !== undefined &&
    !["false", "0", "no"].includes(value.toLocaleLowerCase())
  );
}

export function parseLevelRange(value: string | undefined): LevelRange {
  if (value === undefined || value.trim().length === 0)
    return { minimum: 1, maximum: 30 };
  const match = /^(\d+)\s*(?:-\s*(\d+))?$/.exec(value.trim());
  if (match === null) return { minimum: 1, maximum: 30 };
  const minimum = Number(match[1]);
  const maximum = match[2] === undefined ? 30 : Number(match[2]);
  return {
    minimum: Math.max(1, minimum),
    maximum: Math.min(30, Math.max(minimum, maximum)),
  };
}

function source(
  providerId: string,
  statement: RuleStatement,
  known: readonly string[],
): RuleSource {
  const knownNames = new Set(
    [...known, "level"].map((name) => name.toLocaleLowerCase()),
  );
  return {
    providerId,
    ordinal: statement.ordinal,
    original: statement,
    level: parseLevelRange(optional(statement, "Level")),
    unknownAttributes: statement.attributes.filter(
      (attribute) => !knownNames.has(attribute.name.toLocaleLowerCase()),
    ),
  };
}

function base(
  providerId: string,
  statement: RuleStatement,
  known: readonly string[],
): BaseRule {
  const requires = optional(statement, "requires");
  return {
    source: source(providerId, statement, [...known, "requires"]),
    ...(requires === undefined ? {} : { requires }),
  };
}

export function parseRule(
  providerId: string,
  statement: RuleStatement,
): ExecutableRule {
  const kind = statement.name.toLocaleLowerCase();
  switch (kind) {
    case "statadd": {
      const common = base(providerId, statement, [
        "name",
        "value",
        "type",
        "condition",
        "wearing",
        "not-wearing",
        "zero",
        "non-zero",
        "half-point",
        "statmin",
      ]);
      const values = {
        bonusType: getAttribute(statement.attributes, "type")?.trim(),
        condition: optional(statement, "condition"),
        wearing: optional(statement, "wearing"),
        notWearing: optional(statement, "not-wearing"),
        zero: optional(statement, "zero"),
        nonZero: optional(statement, "non-zero"),
        halfPoint: optional(statement, "half-point"),
        statMinimum: optional(statement, "statmin"),
      };
      return {
        ...common,
        kind,
        name: required(statement, "name"),
        value: required(statement, "value"),
        ...Object.fromEntries(
          Object.entries(values).filter(([, value]) => value !== undefined),
        ),
      } as StatAddRule;
    }
    case "textstring": {
      const common = base(providerId, statement, [
        "name",
        "value",
        "condition",
        "wearing",
      ]);
      const condition = optional(statement, "condition");
      const wearing = optional(statement, "wearing");
      return {
        ...common,
        kind,
        name: required(statement, "name"),
        value: required(statement, "value"),
        ...(condition === undefined ? {} : { condition }),
        ...(wearing === undefined ? {} : { wearing }),
      };
    }
    case "statalias":
      return {
        ...base(providerId, statement, ["name", "alias"]),
        kind,
        name: required(statement, "name"),
        alias: required(statement, "alias"),
      };
    case "grant": {
      const type = optional(statement, "type");
      return {
        ...base(providerId, statement, ["name", "type"]),
        kind,
        name: required(statement, "name"),
        ...(type === undefined ? {} : { type }),
      };
    }
    case "drop": {
      const rule = base(providerId, statement, ["name", "type", "select"]);
      const name = optional(statement, "name");
      const type = optional(statement, "type");
      const select = optional(statement, "select");
      return {
        ...rule,
        kind,
        ...(name === undefined ? {} : { name }),
        ...(type === undefined ? {} : { type }),
        ...(select === undefined ? {} : { select }),
      };
    }
    case "select": {
      const rule = base(providerId, statement, [
        "type",
        "number",
        "category",
        "name",
        "spellbook",
        "prepare",
        "optional",
        "existing",
        "default",
        "grant",
      ]);
      const stringValues = {
        category: optional(statement, "Category"),
        name: optional(statement, "name"),
        spellbook: optional(statement, "spellbook"),
        prepare: optional(statement, "Prepare"),
        defaultId: optional(statement, "default"),
        grant: optional(statement, "grant"),
        label: statement.text.trim() || undefined,
      };
      const number = optional(statement, "number");
      const countFormula =
        number === undefined ? undefined : parseSelectCountFormula(number);
      return {
        ...rule,
        kind,
        type: required(statement, "type"),
        number:
          number === undefined
            ? 1
            : countFormula !== undefined
              ? 0
              : Math.max(0, Number.parseInt(number, 10) || 0),
        ...(countFormula === undefined ? {} : { countFormula }),
        optional: boolean(optional(statement, "optional")),
        existing: boolean(optional(statement, "existing")),
        ...Object.fromEntries(
          Object.entries(stringValues).filter(
            ([, value]) => value !== undefined,
          ),
        ),
      } as SelectRule;
    }
    case "replace": {
      const rule = base(providerId, statement, [
        "name",
        "optional",
        "multiclass",
        "power-replace",
        "retrain",
        "powerswap",
      ]);
      const values = {
        name: optional(statement, "name"),
        multiclass: optional(statement, "multiclass"),
        powerReplace: optional(statement, "power-replace"),
        retrain: optional(statement, "retrain"),
        powerSwap: optional(statement, "powerswap"),
        label: statement.text.trim() || undefined,
      };
      return {
        ...rule,
        kind,
        optional: boolean(optional(statement, "optional")),
        ...Object.fromEntries(
          Object.entries(values).filter(([, value]) => value !== undefined),
        ),
      } as ReplaceRule;
    }
    case "suggest":
      return {
        ...base(providerId, statement, ["name", "type"]),
        kind,
        name: required(statement, "name"),
        type: required(statement, "type"),
      };
    case "modify": {
      const rule = base(providerId, statement, [
        "field",
        "name",
        "type",
        "select",
        "value",
        "list-addition",
        "die-increase",
        "wearing",
      ]);
      const values = {
        name: optional(statement, "name"),
        type: optional(statement, "type"),
        select: optional(statement, "select"),
        value: optional(statement, "value"),
        listAddition: optional(statement, "list-addition"),
        dieIncrease: optional(statement, "die-increase"),
        wearing: optional(statement, "wearing"),
      };
      return {
        ...rule,
        kind,
        field: required(statement, "Field"),
        ...Object.fromEntries(
          Object.entries(values).filter(([, value]) => value !== undefined),
        ),
      } as ModifyRule;
    }
    default:
      return {
        ...base(providerId, statement, []),
        kind: "unknown",
        statementName: statement.name,
      };
  }
}

const parsedRulesCache = new WeakMap<
  readonly RuleStatement[],
  Map<string, readonly ExecutableRule[]>
>();

/**
 * The provider's statements as executable rules, memoized per statement list
 * (content records are immutable): evaluation re-reads the same rules on
 * every pass and in every nested prerequisite evaluation.
 */
export function parseRules(
  providerId: string,
  statements: readonly RuleStatement[],
): readonly ExecutableRule[] {
  let byProvider = parsedRulesCache.get(statements);
  if (byProvider === undefined) {
    byProvider = new Map();
    parsedRulesCache.set(statements, byProvider);
  }
  const cached = byProvider.get(providerId);
  if (cached !== undefined) return cached;
  const parsed = statements.map((statement) =>
    parseRule(providerId, statement),
  );
  byProvider.set(providerId, parsed);
  return parsed;
}

/** A statement's authored form apart from `omit`: attribute names folded
 *  to lower case, sorted, values and text trimmed. */
function statementSignature(
  statement: RuleStatement,
  omit: ReadonlySet<string>,
): string {
  const attributes = statement.attributes
    .map(({ name, value }) => [name.trim().toLowerCase(), value.trim()])
    .filter(([name]) => !omit.has(name!))
    .sort(([left], [right]) => (left! < right! ? -1 : left! > right! ? 1 : 0));
  return JSON.stringify([
    statement.name.trim().toLowerCase(),
    attributes,
    statement.text.trim(),
  ]);
}

/** A select's count, and its level, which only sets the level its slots
 *  are chosen at (`Level="2"` on a feature a level-2 character gains). */
const SLOT_COUNT_AND_LEVEL = new Set(["number", "level"]);
const NO_ATTRIBUTE = new Set<string>();
const repeatedSelectCache = new WeakMap<
  readonly ExecutableRule[],
  ReadonlyMap<number, number>
>();

/**
 * The earlier select of the same rules that `select` repeats, by ordinal,
 * or undefined when it repeats none: content that authors one pick of N as
 * separate identical selects (Well Traveled's two `select type="Language"
 * number="2"`, an Essentials mage's "Level 1 Mage Daily Powers" pair, Ring
 * of Borrowed Spells' select+modify pairs). Identical means every authored
 * attribute but `number` and `Level` (type, category, name, requires,
 * spellbook, prepare, optional, existing, default, grant), the label, and
 * the modify rules that follow each up to the next select (they change the
 * preceding select's pick), so a pick changed differently stays its own
 * choice. `Level` only delays a select's slots ("Level 2 Mage Utility
 * Powers" authors it on one of its two selects): slots are one pick only
 * where they fall at the same level.
 */
export function repeatedSelectOrdinal(
  rules: readonly ExecutableRule[],
  select: SelectRule,
): number | undefined {
  let byOrdinal = repeatedSelectCache.get(rules);
  if (byOrdinal === undefined) {
    const first = new Map<string, number>();
    const repeats = new Map<number, number>();
    rules.forEach((rule, index) => {
      if (rule.kind !== "select") return;
      const modifies: string[] = [];
      for (const following of rules.slice(index + 1)) {
        if (following.kind === "select") break;
        if (following.kind === "modify")
          modifies.push(
            statementSignature(following.source.original, NO_ATTRIBUTE),
          );
      }
      const signature = JSON.stringify([
        statementSignature(rule.source.original, SLOT_COUNT_AND_LEVEL),
        modifies,
      ]);
      const earlier = first.get(signature);
      if (earlier === undefined) first.set(signature, rule.source.ordinal);
      else repeats.set(rule.source.ordinal, earlier);
    });
    byOrdinal = repeats;
    repeatedSelectCache.set(rules, byOrdinal);
  }
  return byOrdinal.get(select.source.ordinal);
}
