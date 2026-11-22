/**
 * Stored granted benefits: what an option's rules give that its own text
 * never says. The Escaped Slave theme (Dragon 390) grants Bluff training
 * (`grant ID_INTERNAL_SKILL_TRAINING_BLUFF type="Skill Training"`), but its
 * record has only lore: a player inspecting it could not tell. A card shows
 * these as a labelled "Grants" line (sheet-model `grantedBenefitsText`).
 *
 * The pack build reads each option's unconditional rules once
 * ({@link withStoredGrantedBenefits}): skill training, class skills
 * (`modify … Field="UniversalClassSkill"`), languages, proficiencies,
 * vision, and constant bonuses to abilities, defenses, skills, initiative,
 * speed, saving throws and healing surges, through the internal grant
 * bundles a race or class uses (`type="Grants"`). It keeps those the card's
 * own text doesn't state — no sentence or field of the description or
 * authored specifics names the subject (with "train", "class skill",
 * "proficien" or the bonus's number where that matters) — and stores them
 * as {@link GRANTED_BENEFITS_FIELD} (versioned JSON), read back with
 * {@link readGrantedBenefits}. Choices (`select`), conditional rules
 * (`requires`, `wearing`, `condition`…) and other cards' records (a granted
 * feature, power or feat) are not the option's own statement. The names
 * come from other records of the set, so composing packs (or a campaign's
 * patches) recomputes it.
 */

import { entityNames } from "./aliases";
import type { ContentEntity, RuleStatement } from "./index";

/** The internal field holding what a record grants unstated. */
export const GRANTED_BENEFITS_FIELD = "_Granted Benefits IR";
/** Bump when the reading, the matching or the stored shape changes. */
export const GRANTED_BENEFITS_VERSION = 1;

export type GrantedBenefitKind =
  "training" | "class skill" | "language" | "proficiency" | "vision" | "bonus";

export interface GrantedBenefit {
  readonly kind: GrantedBenefitKind;
  /** The subject as a player reads it: "Bluff", "Draconic", "Weapon
   *  Proficiency (Longsword)", "Low-light", "Will". */
  readonly name: string;
  /** A bonus's amount (+2, -1). */
  readonly value?: number;
  /** The level the rule grants it at, when it says. */
  readonly level?: number;
}

export interface GrantedBenefits {
  readonly version: typeof GRANTED_BENEFITS_VERSION;
  /** In rule order, once each. */
  readonly benefits: readonly GrantedBenefit[];
}

/** The records a player inspects as an option or a part of one. */
const GRANTING_TYPES = new Set([
  "race",
  "class",
  "hybrid class",
  "theme",
  "background",
  "background choice",
  "feat",
  "paragon path",
  "epic destiny",
  "class feature",
  "racial trait",
  "trait package",
  "domain",
]);

/** Rule attributes that make a rule conditional. */
const CONDITIONS = [
  "requires",
  "wearing",
  "not-wearing",
  "condition",
  "zero",
  "non-zero",
];

const key = (value: string) => value.trim().toLocaleLowerCase();
/** Lower case, straight apostrophes, single spaces. */
const normalized = (value: string) =>
  value.toLocaleLowerCase().replace(/[‘’]/gu, "'").replace(/\s+/gu, " ").trim();

function attribute(rule: RuleStatement, name: string): string | undefined {
  return rule.attributes.find((item) => key(item.name) === name)?.value;
}

/** A stat bonus's subject and the words a text may name it by. */
interface StatSubject {
  readonly name: string;
  readonly words: readonly string[];
}

const ABILITIES = [
  ["Strength", "Str"],
  ["Constitution", "Con"],
  ["Dexterity", "Dex"],
  ["Intelligence", "Int"],
  ["Wisdom", "Wis"],
  ["Charisma", "Cha"],
] as const;

const FIXED_STATS: ReadonlyMap<string, StatSubject> = new Map<
  string,
  StatSubject
>([
  ...ABILITIES.map(([name, short]): [string, StatSubject] => [
    key(name),
    { name, words: [name, short] },
  ]),
  // "+1 bonus to all defenses" (Keeper of the Cerulean Seals).
  ["ac", { name: "AC", words: ["AC", "Armor Class", "defenses"] }],
  ["armor class", { name: "AC", words: ["AC", "Armor Class", "defenses"] }],
  ...(["Fortitude", "Reflex", "Will"] as const).flatMap((defense) =>
    [defense, `${defense} Defense`, `${defense} Defense Class Bonus`].map(
      (stat): [string, StatSubject] => [
        key(stat),
        {
          name: defense,
          words: [
            defense,
            ...(defense === "Fortitude" ? ["Fort"] : []),
            "defenses",
          ],
        },
      ],
    ),
  ),
  ["initiative", { name: "initiative", words: ["initiative"] }],
  ["initiative misc", { name: "initiative", words: ["initiative"] }],
  ["speed", { name: "speed", words: ["speed"] }],
  ["saving throws", { name: "saving throws", words: ["saving throw*"] }],
  ["healing surges", { name: "healing surges", words: ["healing surge*"] }],
]);

interface Names {
  /** By record ID (lower case). */
  readonly byId: ReadonlyMap<string, ContentEntity>;
  /** Skill names (lower case) to their spelling. */
  readonly skills: ReadonlyMap<string, string>;
}

function namesOf(entities: readonly ContentEntity[]): Names {
  const byId = new Map<string, ContentEntity>();
  const skills = new Map<string, string>();
  for (const entity of entities) {
    byId.set(key(entity.id), entity);
    if (["skill", "skill training"].includes(key(entity.type)))
      for (const name of entityNames(entity))
        if (!skills.has(key(name))) skills.set(key(name), name.trim());
  }
  return { byId, skills };
}

function statSubject(stat: string, names: Names): StatSubject | undefined {
  const fixed = FIXED_STATS.get(key(stat));
  if (fixed !== undefined) return fixed;
  const skill = /^(.+?) misc$/iu.exec(stat.trim())?.[1];
  const spelled =
    skill === undefined ? undefined : names.skills.get(key(skill));
  // "+2 bonus to all skill checks" (Dabbler), "Wisdom-based skills"
  // (Social Savant) state a bonus to each skill they cover.
  return spelled === undefined
    ? undefined
    : { name: spelled, words: [spelled, "skill*"] };
}

const NUMBER_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];

/** How a text may give a bonus's amount: "+2", "2", "two"; for one also
 *  "an extra" or "additional" ("You have one additional healing surge",
 *  "You gain an extra healing surge"). */
function amountWords(amount: number): readonly string[] {
  const size = Math.abs(amount);
  const word = NUMBER_WORDS[size];
  return [
    `#${String(size)}`,
    ...(word === undefined ? [] : [word]),
    ...(size === 1 ? ["extra", "additional"] : []),
  ];
}

function positiveLevel(value: string | undefined): number | undefined {
  return value !== undefined && /^\s*\d+\s*$/u.test(value) && Number(value) > 0
    ? Number(value)
    : undefined;
}

const GRANT_KINDS: Readonly<Record<string, GrantedBenefitKind>> = {
  "skill training": "training",
  language: "language",
  proficiency: "proficiency",
  vision: "vision",
};

/** A benefit and the words a text must name together to state it. */
interface Candidate {
  readonly benefit: GrantedBenefit;
  readonly words: readonly (readonly string[])[];
  /** Words an authored field's name may name to state it by itself. */
  readonly fieldWords?: readonly string[];
}

/** The unconditional benefits `entity`'s rules grant, through grant
 *  bundles, with the words that state each. */
function candidates(entity: ContentEntity, names: Names): Candidate[] {
  const found: Candidate[] = [];
  const visited = new Set([key(entity.id)]);
  const walk = (record: ContentEntity, inherited: number | undefined) => {
    for (const rule of record.rules) {
      if (CONDITIONS.some((name) => attribute(rule, name) !== undefined))
        continue;
      const level = positiveLevel(attribute(rule, "level")) ?? inherited;
      const at = level === undefined ? {} : { level };
      const ruleName = key(rule.name);
      const type = key(attribute(rule, "type") ?? "");
      const target = attribute(rule, "name") ?? "";
      if (ruleName === "grant") {
        const granted = names.byId.get(key(target));
        if (granted === undefined) continue;
        if (type === "grants") {
          if (visited.has(key(granted.id))) continue;
          visited.add(key(granted.id));
          walk(granted, level);
          continue;
        }
        const kind = GRANT_KINDS[type];
        if (kind === undefined || key(granted.type) !== type) continue;
        const name = granted.name.trim();
        if (kind === "vision" && key(name) === "normal") continue;
        if (kind === "proficiency" && key(name) === "choose nothing") continue;
        // "Weapon Proficiency (Throwing hammer)" is "throwing hammers" in
        // a text, "Implement Proficiency (Light Blade group)" "light blades",
        // and a class's implements are its "Implements" line.
        // A plural subject is its stem ("Ki Focuses" in "ki focus").
        const subject = (/\(([^)]+)\)\s*$/u.exec(name)?.[1] ?? name)
          .replace(/\s+group$/iu, "")
          .replace(/(?<=\p{L}{3})(?:es|s)$/u, "");
        const implement = /^implement\b/iu.test(name);
        found.push({
          benefit: { kind, name, ...at },
          words:
            kind === "training"
              ? [[name], ["train*"]]
              : kind === "proficiency"
                ? [
                    key(subject) === "proficient weapon"
                      ? // A monk's "weapons with which you're proficient" ("you have
                        // proficiency").
                        [
                          `${subject}*`,
                          "with which you're proficient",
                          "with which you have proficiency",
                        ]
                      : [`${subject}*`],
                    implement ? ["proficien*", "implement*"] : ["proficien*"],
                  ]
                : kind === "language"
                  ? // "You know all the languages listed in…" (Scholar).
                    [[name, "all languages", "all the languages"]]
                  : [[name]],
        });
      } else if (
        ruleName === "modify" &&
        type === "skill training" &&
        key(attribute(rule, "field") ?? "") === "universalclassskill"
      ) {
        const name = names.skills.get(key(target)) ?? target.trim();
        if (name === "") continue;
        found.push({
          benefit: { kind: "class skill", name, ...at },
          words: [[name], ["class skill*"]],
        });
      } else if (ruleName === "statadd") {
        const value = attribute(rule, "value")?.trim() ?? "";
        if (!/^[+-]?\d+$/u.test(value) || Number(value) === 0) continue;
        const subject = statSubject(target, names);
        if (subject === undefined) continue;
        const amount = Number(value);
        found.push({
          benefit: { kind: "bonus", name: subject.name, value: amount, ...at },
          words: [subject.words, amountWords(amount)],
          // A class's "Healing Surges" line states its surges, whatever
          // number it prints.
          fieldWords: subject.words,
        });
      }
    }
  };
  walk(entity, undefined);
  return found;
}

/** Types whose card leads with the Short Description (a race's, class's
 *  or background's lede); other cards print the full description only. */
const SHORT_DESCRIPTION_CARDS = new Set([
  "race",
  "class",
  "hybrid class",
  "background",
]);

/** The authored fields a card shows of `entity`. */
function shownFields(entity: ContentEntity) {
  const short = SHORT_DESCRIPTION_CARDS.has(key(entity.type));
  return entity.specifics.filter(
    ({ name, value }) =>
      !name.trim().startsWith("_") &&
      (short || key(name) !== "short description") &&
      value.trim() !== "",
  );
}

/** The passages a card shows of `entity`: its description's sentences and
 *  each authored field's ("Languages: Common, Dwarven"). */
function statedPassages(entity: ContentEntity): string[] {
  const fields = shownFields(entity);
  return [entity.description, ...fields.map(({ value }) => value)]
    .flatMap((text, index) => {
      const field = index === 0 ? undefined : fields[index - 1];
      const prefix = field === undefined ? "" : `${field.name}: `;
      return text
        .split(/(?<=[.;!?])\s+|\r?\n/u)
        .map((passage) => normalized(prefix + passage));
    })
    .filter(Boolean);
}

const escape = (value: string) =>
  value.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** Whether `passage` names `word`: "#2" a number (+2, 2), "train*" any
 *  word starting so ("trained", a proficiency's "Throwing hammer*" in
 *  "throwing hammers"), else the whole word ("Will", not "willing"). */
function passageNames(passage: string, word: string): boolean {
  if (word.startsWith("#"))
    return new RegExp(`(?<![\\d.])${escape(word.slice(1))}(?!\\d)`, "u").test(
      passage,
    );
  const stem = word.endsWith("*");
  const text = escape(normalized(stem ? word.slice(0, -1) : word));
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${text}${stem ? "" : "(?![\\p{L}\\p{N}])"}`,
    "u",
  ).test(passage);
}

/** Whether one passage names one word of each group of `words`. */
function stated(
  passages: readonly string[],
  words: readonly (readonly string[])[],
): boolean {
  return passages.some((passage) =>
    words.every((group) => group.some((word) => passageNames(passage, word))),
  );
}

const benefitKey = ({ kind, name, value, level }: GrantedBenefit) =>
  `${kind}|${key(name)}|${String(value)}|${String(level)}`;

/** What `entity` grants unstated, against the set's `names`. */
function unstatedBenefits(
  entity: ContentEntity,
  names: Names,
): GrantedBenefit[] {
  const found = candidates(entity, names);
  if (found.length === 0) return [];
  const passages = statedPassages(entity);
  const fieldNames = shownFields(entity).map(({ name }) => normalized(name));
  const seen = new Set<string>();
  return found.flatMap(({ benefit, words, fieldWords }) => {
    const id = benefitKey(benefit);
    if (
      seen.has(id) ||
      stated(passages, words) ||
      fieldNames.some((name) =>
        (fieldWords ?? []).some((word) => passageNames(name, word)),
      )
    )
      return [];
    seen.add(id);
    return [benefit];
  });
}

/** What a record grants that its text doesn't state, or undefined when
 *  nothing (no field, a pack built before it, another version). */
export function readGrantedBenefits(
  specifics:
    readonly { readonly name: string; readonly value: string }[] | undefined,
): readonly GrantedBenefit[] | undefined {
  const raw = specifics?.find(
    (field) => field.name === GRANTED_BENEFITS_FIELD,
  )?.value;
  if (raw === undefined) return undefined;
  try {
    const parsed = JSON.parse(raw) as Partial<GrantedBenefits>;
    if (
      parsed.version !== GRANTED_BENEFITS_VERSION ||
      !Array.isArray(parsed.benefits) ||
      parsed.benefits.length === 0
    )
      return undefined;
    return parsed.benefits;
  } catch {
    return undefined;
  }
}

function withoutField<T extends ContentEntity>(entity: T): T {
  if (!entity.specifics.some(({ name }) => name === GRANTED_BENEFITS_FIELD))
    return entity;
  return {
    ...entity,
    specifics: entity.specifics.filter(
      ({ name }) => name !== GRANTED_BENEFITS_FIELD,
    ),
  };
}

/**
 * The records with each option whose rules grant something its text
 * doesn't state storing those benefits as {@link GRANTED_BENEFITS_FIELD};
 * any older field is replaced. Pack build and multi-layer profile
 * composition only; cards read the stored field.
 */
export function withStoredGrantedBenefits<T extends ContentEntity>(
  entities: readonly T[],
): T[] {
  const names = namesOf(entities);
  return entities.map((entity) => {
    const base = withoutField(entity);
    if (!GRANTING_TYPES.has(key(entity.type))) return base;
    const benefits = unstatedBenefits(base, names);
    if (benefits.length === 0) return base;
    const stored: GrantedBenefits = {
      version: GRANTED_BENEFITS_VERSION,
      benefits,
    };
    return {
      ...base,
      specifics: [
        ...base.specifics,
        {
          name: GRANTED_BENEFITS_FIELD,
          value: JSON.stringify(stored),
          extraAttributes: [],
          ordinal:
            base.specifics.reduce(
              (max, field) => Math.max(max, field.ordinal),
              -1,
            ) + 1,
        },
      ],
    };
  });
}

/** Every benefit a record's rules grant, stated or not, for audits. */
export function grantedBenefitCandidates(
  entities: readonly ContentEntity[],
): (entity: ContentEntity) => readonly GrantedBenefit[] {
  const names = namesOf(entities);
  return (entity) =>
    GRANTING_TYPES.has(key(entity.type))
      ? candidates(entity, names).map(({ benefit }) => benefit)
      : [];
}
