import {
  readGrantedBenefits,
  type ContentEntity,
  type GrantedBenefit,
  type GrantedBenefitKind,
} from "@4ecb/content-domain";

/** "A", "A and B", "A, B and C". */
function list(names: readonly string[]): string {
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)!}`;
}

/** "Implement Proficiency (Orb)" → its kind and subject. */
const PROFICIENCY = /^(.*\bProficiency) \((.+)\)$/u;

/** Proficiencies of one kind share it: "Implement Proficiency (Orb,
 *  Staff)"; a bare record name says what it is ("Simple Spear
 *  proficiency"). */
function proficiencies(names: readonly string[]): string {
  const kinds = new Map<string, string[]>();
  for (const name of names) {
    const match = PROFICIENCY.exec(name);
    const kind = match?.[1] ?? name;
    const subjects = kinds.get(kind) ?? [];
    if (match?.[2] !== undefined) subjects.push(match[2]);
    kinds.set(kind, subjects);
  }
  return [...kinds]
    .map(([kind, subjects]) =>
      subjects.length === 0
        ? /proficiency/iu.test(kind)
          ? kind
          : `${kind} proficiency`
        : `${kind} (${subjects.join(", ")})`,
    )
    .join(", ");
}

function phrase(kind: GrantedBenefitKind, group: readonly GrantedBenefit[]) {
  const names = group.map(({ name }) => name);
  const plural = names.length > 1;
  switch (kind) {
    case "training":
      return `${list(names)} training`;
    case "class skill":
      return `${list(names)} as ${plural ? "class skills" : "a class skill"}`;
    case "language":
      return `${list(names)} ${plural ? "languages" : "language"}`;
    case "proficiency":
      return proficiencies(names);
    case "vision":
      return list(
        names.map((name) =>
          /vision$/iu.test(name)
            ? name.toLocaleLowerCase()
            : `${name.toLocaleLowerCase()} vision`,
        ),
      );
    case "bonus":
      return group
        .map(
          ({ name, value = 0 }) =>
            `${value < 0 ? "-" : "+"}${String(Math.abs(value))} ${name}`,
        )
        .join(", ");
  }
}

/**
 * What a record's rules grant that its card's own text never says, as one
 * line for the card's "Grants" field: "Bluff training" (the Escaped Slave
 * theme), "Implement Proficiency (Orb, Staff, Wand, Tome)" (Arcane
 * Initiate), "+2 Constitution". The pack build decides what is unstated
 * (content-domain `_Granted Benefits IR`); grouped by kind and level, in
 * rule order, a later-level group naming its level. Undefined when the
 * record has none.
 */
export function grantedBenefitsText(entity: ContentEntity): string | undefined {
  const benefits = readGrantedBenefits(entity.specifics);
  if (benefits === undefined) return undefined;
  const groups = new Map<string, GrantedBenefit[]>();
  for (const benefit of benefits) {
    const id = `${benefit.kind}|${String(benefit.level)}`;
    const group = groups.get(id) ?? [];
    group.push(benefit);
    groups.set(id, group);
  }
  return [...groups.values()]
    .map((group) => {
      const [first] = group;
      if (first === undefined) return "";
      const text = phrase(first.kind, group);
      return first.level === undefined
        ? text
        : `${text} at level ${String(first.level)}`;
    })
    .filter(Boolean)
    .join("; ");
}
