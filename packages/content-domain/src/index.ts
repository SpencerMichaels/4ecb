export type DiagnosticSeverity = "error" | "warning" | "info";

/** Compact weapon Properties can omit values retained by authored Full Text
 * headings. Never infer values from descriptive prose or replace explicit ones. */
export function weaponPropertyText(
  entity: ContentEntity | undefined,
  value: string,
): string {
  if (entity?.type.trim().toLocaleLowerCase() !== "weapon") return value;
  const fullText = entity.specifics.find(
    (field) => field.name.trim().toLocaleLowerCase() === "full text",
  )?.value;
  const section = fullText?.match(
    /(?:^|\n)\s*Properties:\s*([\s\S]*?)(?=\n\s*Group:|$)/i,
  )?.[1];
  if (!section) return value;
  return value
    .split(",")
    .map((part) => {
      const property = part.trim();
      if (!property || /\d/.test(property)) return part;
      const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const values = [
        ...section.matchAll(
          new RegExp(`(?:^|\\n)\\s*(?:[•*]\\s*)?${escaped}\\s+(\\d+)\\b`, "gi"),
        ),
      ].map((match) => match[1]);
      const unique = [...new Set(values)];
      return unique.length === 1
        ? part.replace(property, `${property} ${unique[0]}`)
        : part;
    })
    .join(",");
}

export interface ContentDiagnostic {
  readonly severity: DiagnosticSeverity;
  readonly code: string;
  readonly message: string;
  readonly entityId?: string;
  readonly ordinal?: number;
}

export interface ContentAttribute {
  readonly name: string;
  readonly value: string;
}

export interface ContentTextNode {
  readonly kind: "text";
  readonly value: string;
}

export interface ContentCommentNode {
  readonly kind: "comment";
  readonly value: string;
}

export interface ContentElementNode {
  readonly kind: "element";
  readonly name: string;
  readonly attributes: readonly ContentAttribute[];
  readonly children: readonly ContentNode[];
}

export type ContentNode =
  ContentTextNode | ContentCommentNode | ContentElementNode;

export interface SpecificField {
  readonly name: string;
  readonly value: string;
  readonly extraAttributes: readonly ContentAttribute[];
  readonly ordinal: number;
}

export interface RuleStatement {
  readonly name: string;
  readonly attributes: readonly ContentAttribute[];
  readonly text: string;
  readonly children: readonly ContentNode[];
  readonly ordinal: number;
}

export interface ContentProvenance {
  readonly sourceKey: string;
  readonly sourceOrdinal: number;
}

export interface EntityExtension {
  readonly ordinal: number;
  readonly node: ContentNode;
}

export interface ContentEntity {
  readonly id: string;
  readonly name: string;
  /**
   * Other names the record is known by ("Also known as", D116): matched by
   * name lookups as the record's own name. Present only when non-empty
   * (see `aliases.ts`), so records without aliases keep their digests.
   */
  readonly aliases?: readonly string[];
  readonly type: string;
  readonly source: string;
  readonly sources: readonly string[];
  readonly revisionDate?: string;
  readonly attributes: readonly ContentAttribute[];
  readonly categories: readonly string[];
  readonly flavor?: string;
  readonly prerequisites?: string;
  readonly printPrerequisites?: string;
  readonly specifics: readonly SpecificField[];
  readonly rules: readonly RuleStatement[];
  readonly description: string;
  readonly extensions: readonly EntityExtension[];
  readonly provenance: ContentProvenance;
}

export interface ParsedContentEntity extends ContentEntity {
  readonly content: readonly ContentNode[];
}

export interface RejectedContentRecord {
  readonly ordinal: number;
  readonly reason: string;
  readonly content: ContentElementNode;
}

export interface ContentAccounting {
  readonly topLevelRecords: number;
  readonly acceptedRecords: number;
  readonly warnedRecords: number;
  readonly rejectedRecords: number;
  readonly rawTopLevelElements: number;
}

export interface ParsedContentSource {
  readonly gameSystem: string;
  readonly sourceKey: string;
  readonly entities: readonly ParsedContentEntity[];
  readonly rejected: readonly RejectedContentRecord[];
  readonly rawTopLevel: readonly ContentNode[];
  readonly diagnostics: readonly ContentDiagnostic[];
  readonly accounting: ContentAccounting;
}

export function getAttribute(
  attributes: readonly ContentAttribute[],
  name: string,
): string | undefined {
  const expected = name.toLocaleLowerCase();
  return attributes.find(
    (attribute) => attribute.name.toLocaleLowerCase() === expected,
  )?.value;
}

export function getElementText(node: ContentElementNode): string {
  return node.children
    .map((child) => {
      if (child.kind === "text") return child.value;
      if (child.kind === "element") return getElementText(child);
      return "";
    })
    .join("");
}

export function normalizeDisplayText(value: string): string {
  return value.replace(/\r\n?/g, "\n").trim();
}

/**
 * Native ListContains: the list is "any", or the item's first
 * case-insensitive occurrence in the list is a whole comma entry (only
 * spaces between it and the neighbouring commas). Like native, only that
 * first occurrence is tested.
 */
export function legacyListContains(list: string, item: string): boolean {
  if (list.toLocaleLowerCase() === "any") return true;
  const start = list.toLocaleLowerCase().indexOf(item.toLocaleLowerCase());
  if (start < 0) return false;
  const after = list.slice(start + item.length).trimStart();
  if (after !== "" && !after.startsWith(",")) return false;
  const before = list.slice(0, start).trimEnd();
  return before === "" || before.endsWith(",");
}

const internalSpecificNames = new Set([
  "categories",
  "display",
  "enchantequiv",
  "granted powers",
  "internalonly",
  "weaponequiv",
]);

/** The prerequisite line to show a reader: the printed line when authored,
 *  else the rule's own Prereqs only when it is plain prose rather than rule
 *  grammar (`~MULTICLASS`, `!ID_…`, `CountsAsClass`). `renamedLines`
 *  (an evaluation's `prerequisiteLines`, by record ID) holds the lines
 *  that name renamed records by their current names (D116 aliases). */
export function displayPrerequisites(
  entity: Pick<ContentEntity, "prerequisites" | "printPrerequisites"> &
    Partial<Pick<ContentEntity, "id">>,
  renamedLines?: Readonly<Record<string, string>>,
): string | undefined {
  const renamed =
    entity.id === undefined || renamedLines === undefined
      ? undefined
      : Object.hasOwn(renamedLines, entity.id)
        ? renamedLines[entity.id]
        : undefined;
  if (renamed !== undefined) return renamed;
  const printed = entity.printPrerequisites?.trim();
  if (printed) return printed;
  const rule = entity.prerequisites?.trim();
  if (
    !rule ||
    // Legacy bookkeeping, not a requirement a reader can meet: a record
    // no one picks ("Unselectable; 2nd Level", "…, Not Selectable").
    rule
      .split(/\s*[;,]\s*/)
      .some((clause) => /^(?:unselectable|not selectable)$/i.test(clause)) ||
    /(?:^|[;,\s])[~!]|\bID_[A-Z0-9_]|\bCountsAs/.test(rule) ||
    !isUserFacingSpecific({
      name: "Prerequisite",
      value: rule,
      extraAttributes: [],
      ordinal: 0,
    })
  )
    return undefined;
  return rule;
}

export function isUserFacingSpecific(field: SpecificField): boolean {
  const name = field.name.trim();
  const value = field.value.trim();
  if (
    name.length === 0 ||
    value.length === 0 ||
    name.startsWith("_") ||
    internalSpecificNames.has(name.toLocaleLowerCase())
  )
    return false;
  const tokens = value.split(/\s*[,;]\s*/);
  return !tokens.every((token) => /^[A-Z0-9]+(?:_[A-Z0-9-]+)+$/.test(token));
}

export * from "./aliases";
export * from "./associate-stat-block";
export * from "./creature-stat-block";
export * from "./formula-items";
export * from "./item-rules-text";
export * from "./granted-benefits";
export * from "./power-mentions";
export * from "./power-text";
export * from "./power-field-bonuses";
export * from "./prerequisite-ir";
export * from "./content-cache";
export * from "./counts-as";
export * from "./note-values";
export * from "./prose-bonuses";
export * from "./resource-clauses";
