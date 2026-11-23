import { Fragment, type ReactNode } from "react";

import {
  classifyPowerCard,
  isPowerCardRuleExcluded,
  powerActionLabel,
  powerActionName,
  type SheetAugmentNumbers,
  type SheetCard,
  type SheetMovementTechnique,
  type SheetPowerAugment,
  type SheetPowerAttack,
  type SheetValue,
} from "@4ecb/sheet-model";

import { ActionTypeIcon } from "./ActionTypeIcon";
import { DotList } from "./DotList";
import { Icon } from "./Icon";
import { PrintPowerVariants } from "./PrintPowerVariants";
import { printAdditionalEffect } from "./print-additional-effects";
import {
  defaultPrintAttacks,
  groupedPrintRules,
  printAttackHeader,
  printSustainActions,
} from "./print-power-attacks";
import { powerTextAtLevel } from "./power-level-text";
import { Prose, proseBlocks } from "./Prose";
import { usePrintCardFit } from "./use-print-card-fit";

/**
 * The one power card format: fixed-size on the printed sheet ("print") and
 * fluid in builder detail panes ("panel"), from the same `SheetCard`.
 */
export type CardLayout = "print" | "panel";

export function cardField(
  card: SheetCard,
  ...labels: string[]
): string | undefined {
  const wanted = new Set(labels.map((label) => label.toLocaleLowerCase()));
  return card.fields.find((field) =>
    wanted.has(field.label.trim().toLocaleLowerCase()),
  )?.value;
}

/** What an inactive rider line needs: its feature, and the unresolved
 *  choice that would grant it ("Virtue of Valor (no Bardic Virtue chosen
 *  yet)", or for a character without that choice "Virtue of Valor (a
 *  Bardic Virtue option)"). */
function inactiveFeatureNote(field: SheetValue): string {
  const feature = field.inactiveFeature ?? "";
  const choice = field.inactiveChoice;
  if (choice === undefined) return feature;
  return choice.state === "open"
    ? `${feature} (no ${choice.name} chosen yet)`
    : `${feature} (${/^[aeiou]/i.test(choice.name) ? "an" : "a"} ${choice.name} option)`;
}

function PrintRuleLines({
  fields,
  characterLevel,
  separateFirst = false,
  textPresentation,
}: {
  readonly fields: readonly SheetValue[];
  readonly characterLevel: number;
  readonly separateFirst?: boolean;
  readonly textPresentation?: CardTextPresentation | undefined;
}) {
  const sameLogicalGroup = (previous: string, current: string): boolean => {
    const before = previous.trim().toLocaleLowerCase();
    const after = current.trim().toLocaleLowerCase();
    const attackResolution = new Set(["hit", "miss", "effect", "aftereffect"]);
    return (
      (before === "trigger" && after === "effect") ||
      (attackResolution.has(before) && attackResolution.has(after))
    );
  };
  return fields.map((field, index) => (
    <div
      className={`print-card-rule-line${(index === 0 ? separateFirst : !sameLogicalGroup(fields[index - 1]?.label ?? "", field.label)) ? " starts-section" : ""}${field.inactiveFeature === undefined ? "" : " is-inactive-feature"}`}
      key={`${field.label}-${index}`}
      {...(field.inactiveFeature === undefined
        ? {}
        : { title: `Needs ${inactiveFeatureNote(field)}` })}
    >
      <strong>{field.label.trim()}:</strong>{" "}
      <CardText
        value={field.value}
        characterLevel={characterLevel}
        textPresentation={textPresentation}
      />
      {field.inactiveFeature === undefined ? null : (
        <span className="visually-hidden">
          {" "}
          (inactive: needs {inactiveFeatureNote(field)})
        </span>
      )}
    </div>
  ));
}

const isPersonal = (value: string) => /^\s*personal\s*$/i.test(value);

/** A monk full discipline's movement technique (legacy
 *  PowerCard.MonkMovementTechnique), at the foot of the card: a full-width
 *  band "≫ MOVEMENT TECHNIQUE · Move Action | Personal" in the action band's
 *  style, then its rules (D079, owner 2026-11-05). */
function MovementTechnique({
  technique,
  characterLevel,
  textPresentation,
}: {
  readonly technique: SheetMovementTechnique;
  readonly characterLevel: number;
  readonly textPresentation?: CardTextPresentation | undefined;
}) {
  const attackType = technique.attackType?.trim() ?? "";
  return (
    <section className="print-card-technique">
      <div className="print-card-action-band print-card-technique-band">
        <span className="print-card-action-types">
          <span className="print-card-action-line">
            <ActionTypeIcon decorative value={technique.actionType} />
            <DotList
              items={[
                <strong className="print-card-technique-title">
                  Movement Technique
                </strong>,
                powerActionName(technique.actionType),
              ]}
            />
          </span>
        </span>
        {attackType ? (
          <span>
            <Icon name={isPersonal(attackType) ? "attack-personal" : "sword"} />
            {attackType}
          </span>
        ) : null}
      </div>
      <div className="print-card-technique-rules">
        <PrintRuleLines
          fields={technique.fields}
          characterLevel={characterLevel}
          textPresentation={textPresentation}
        />
      </div>
    </section>
  );
}

/** An augment's evaluated numbers as rule lines: per weapon when the card
 *  lists several ("Staggering Flail +3: 2d10+11 damage"), else "Attack:"
 *  and "Damage:". */
function augmentNumberLines(
  numbers: readonly SheetAugmentNumbers[],
): SheetValue[] {
  return numbers.flatMap(({ equipmentName, ordinal, attack, damage }) => {
    const attackLabel = ordinal === undefined ? "" : ` ${ordinal}`;
    if (equipmentName !== undefined)
      return [
        {
          label: `${equipmentName}${ordinal === undefined ? "" : ` (attack ${ordinal})`}`,
          value: [attack, damage === undefined ? undefined : `${damage} damage`]
            .filter(Boolean)
            .join(", "),
        },
      ];
    return [
      ...(attack === undefined
        ? []
        : [{ label: `Attack${attackLabel}`, value: attack }]),
      ...(damage === undefined
        ? []
        : [{ label: `Damage${attackLabel}`, value: damage }]),
    ];
  });
}

/** An augmentable power's "Augment N" section (D118), laid out as the book
 *  prints it: the heading, the augment's numbers, then its rules. */
function AugmentSection({
  augment,
  characterLevel,
  textPresentation,
}: {
  readonly augment: SheetPowerAugment;
  readonly characterLevel: number;
  readonly textPresentation?: CardTextPresentation | undefined;
}) {
  const title = `Augment ${augment.augment}`;
  return (
    <section className="print-card-augment" aria-label={title}>
      <p className="print-card-rule-line print-card-augment-title">
        <strong>{title}</strong>
      </p>
      <PrintRuleLines
        fields={[
          ...augmentNumberLines(augment.numbers ?? []),
          ...augment.fields,
        ]}
        characterLevel={characterLevel}
        textPresentation={textPresentation}
      />
    </section>
  );
}

function PrintAttackBand({
  attack,
  secondary = false,
}: {
  readonly attack: SheetPowerAttack;
  readonly secondary?: boolean;
}) {
  const total = printAttackHeader(attack);
  return (
    <dl className={`print-card-combat-band${secondary ? " is-secondary" : ""}`}>
      <div className="print-card-attack-total">
        <Icon name="dices" />
        <dd>{total}</dd>
      </div>
      {!secondary || attack.target?.trim() ? (
        <div className="print-card-attack-target">
          {attack.target === undefined ? null : (
            <Icon
              name={isPersonal(attack.target) ? "attack-personal" : "target"}
            />
          )}
          <dd>{attack.target ?? ""}</dd>
        </div>
      ) : null}
    </dl>
  );
}

/** Builder display preferences applied to authored rules text. */
export interface CardTextPresentation {
  readonly transform?: (value: string) => string;
  readonly renderText?: (text: string) => ReactNode;
}

/** Builder-only additions around the shared card; print passes none. */
export interface CardPanelProps {
  readonly headingId?: string;
  /** Relationship/availability badges under the title. */
  readonly subheading?: ReactNode;
  /** Shown first in the body; physical cards omit flavor. */
  readonly flavor?: string;
  /** Descriptive text (a power's book sidebar) the flavor band adds when
   *  the body doesn't print it; physical cards omit it too. */
  readonly description?: string;
  /** Appended after the body (e.g. an unavailable reason). */
  readonly afterBody?: ReactNode;
  /** A control at the right end of the title band (e.g. a favorite star). */
  readonly headerAction?: ReactNode;
  /** A "Source: …" line at the bottom of the card, above its type bar. */
  readonly source?: string;
  readonly textPresentation?: CardTextPresentation;
}

export function CardText({
  value,
  characterLevel,
  textPresentation,
}: {
  readonly value: string;
  readonly characterLevel?: number;
  readonly textPresentation?: CardTextPresentation | undefined;
}) {
  const leveled =
    characterLevel === undefined
      ? value
      : powerTextAtLevel(value, characterLevel);
  const transformed = textPresentation?.transform?.(leveled) ?? leveled;
  return textPresentation?.renderText === undefined ? (
    <Prose value={transformed} />
  ) : (
    <Prose value={transformed} renderText={textPresentation.renderText} />
  );
}

export function CardPanelSubheading({
  subheading,
}: {
  readonly subheading: ReactNode;
}) {
  return subheading === undefined || subheading === null ? null : (
    <div className="print-card-panel-subheading">{subheading}</div>
  );
}

export function PowerCard({
  card,
  characterLevel,
  layout = "print",
  panel = {},
}: {
  readonly card: SheetCard;
  readonly characterLevel: number;
  readonly layout?: CardLayout;
  readonly panel?: CardPanelProps;
}) {
  const cardRef = usePrintCardFit(layout === "print");
  const isPanel = layout === "panel";
  const textPresentation = panel.textPresentation;
  const attackType = cardField(card, "Attack Type")?.trim() ?? "";
  const classification = classifyPowerCard(card);
  const level = classification.level;
  const displayActionType = powerActionLabel(card.actionType);
  const sustainActions = printSustainActions(card.fields);
  const isUtility = classification.utility;
  const variants = card.variants ?? [];
  const printVariants = variants.filter(
    (variant) =>
      variant.damage !== undefined ||
      (variant.attack !== undefined && !variant.attack.includes("Unknown")),
  );
  const attacks = defaultPrintAttacks(card);
  const rules = card.fields.filter(
    (field) => !isPowerCardRuleExcluded(field.label),
  );
  const groupedRules = groupedPrintRules(rules, attacks, characterLevel);
  // The builder pane's descriptive text: its flavor, then the record's
  // description when the body doesn't print it (a power with rules).
  const flavorBand = [
    ...(panel.flavor === undefined ? [] : [panel.flavor]),
    ...(panel.description === undefined || rules.length === 0
      ? []
      : proseBlocks(panel.description).flatMap((block) =>
          block.kind === "paragraph" ? [block.text] : [],
        )),
  ];
  // Card frame color follows usage; an unknown usage keeps the at-will frame.
  const usageTone = classification.feature
    ? "feature"
    : (classification.usage ?? "at-will");
  const displayUsage = classification.usageLabel ?? "At-Will";
  const hasActionBand =
    Boolean(displayActionType) ||
    Boolean(attackType) ||
    sustainActions.length > 0;
  const typeLabel = classification.typeLabel;
  // Legacy's CLASS and LEVEL boxes share the type bar's right end.
  const classAndLevel = [
    card.classBlock,
    level === undefined ? undefined : `Level ${level}`,
  ].filter(Boolean);
  return (
    <article
      ref={cardRef}
      {...(isPanel
        ? {
            tabIndex: 0,
            ...(panel.headingId === undefined
              ? {}
              : { "aria-labelledby": panel.headingId }),
          }
        : {})}
      className={`print-reference-card print-power-card${isPanel ? " is-panel" : ""} usage-${usageTone}${card.keywords?.trim() ? " has-keywords" : ""}${isUtility ? " utility-power" : ""}${hasActionBand ? "" : " no-action-band"}`}
    >
      <header>
        <h3>
          {card.actionType?.trim() ? (
            <ActionTypeIcon decorative value={card.actionType} />
          ) : null}
          <span
            {...(panel.headingId === undefined ? {} : { id: panel.headingId })}
          >
            {card.name}
          </span>
        </h3>
        {/* Legacy's "SPELLBOOK" name subtext (PowerCardPower). */}
        {card.spellbook === true ? (
          <span className="print-card-name-subtext">Spellbook</span>
        ) : null}
        {/* Channel Divinity's shared use, before a utility's usage badge. */}
        {card.sharedUsage === "Channel Divinity" ? (
          <span
            className="print-utility-usage-badge print-channel-divinity-badge"
            aria-label="Channel Divinity power"
            title="Channel Divinity"
          >
            CD
          </span>
        ) : null}
        {isUtility ? (
          <span
            className={`print-utility-usage-badge usage-${usageTone}`}
            aria-label={`${displayUsage} utility power`}
            title={displayUsage}
          >
            {usageTone === "encounter"
              ? "E"
              : usageTone === "daily"
                ? "D"
                : "W"}
          </span>
        ) : null}
        {panel.headerAction}
      </header>
      {/* Like published power blocks: italic flavor right under the name,
          then any descriptive text the body leaves out (a book sidebar). */}
      {flavorBand.length === 0 ? null : (
        <p className="print-card-flavor">
          {flavorBand.map((text, index) => (
            <Fragment key={index}>
              {index === 0 ? null : <br />}
              {text}
            </Fragment>
          ))}
        </p>
      )}
      <CardPanelSubheading subheading={panel.subheading} />
      {card.keywords?.trim() ? (
        <div className="print-card-keyword-band" aria-label="Keywords">
          <Icon name="key" />
          <span>{card.keywords.trim()}</span>
        </div>
      ) : null}
      {!hasActionBand ? null : (
        <div className="print-card-action-band">
          <span className="print-card-action-types">
            <span className="print-card-action-line">
              {card.actionType?.trim() ? (
                <Icon name="timer" />
              ) : (
                <ActionTypeIcon decorative value={card.actionType} />
              )}
              {displayActionType}
            </span>
            {sustainActions.map((action) => (
              <span
                className="print-card-action-line"
                key={action}
                aria-label={`Sustain ${action}`}
                title={`Sustain ${action}`}
              >
                <Icon name="step-forward" />
                {action}
              </span>
            ))}
          </span>
          <span>
            {attackType ? (
              <Icon
                name={isPersonal(attackType) ? "attack-personal" : "sword"}
              />
            ) : null}
            {attackType}
          </span>
        </div>
      )}
      <div className="print-card-body">
        {attacks.length === 0 ? (
          <div className="print-card-leading-rules">
            {card.prerequisites === undefined ? null : (
              <p className="print-card-rule-line">
                <strong>Prerequisite:</strong> {card.prerequisites}
              </p>
            )}
            <PrintRuleLines
              fields={groupedRules.leading}
              characterLevel={characterLevel}
              separateFirst={card.prerequisites !== undefined}
              textPresentation={textPresentation}
            />
          </div>
        ) : null}
        {attacks.map((attack, attackIndex) => (
          <section className="print-card-attack-section" key={attack.id}>
            <PrintAttackBand attack={attack} secondary={attackIndex > 0} />
            <div className="print-card-attack-rules">
              {attackIndex === 0 ? (
                <>
                  {card.prerequisites === undefined ? null : (
                    <p className="print-card-rule-line">
                      <strong>Prerequisite:</strong> {card.prerequisites}
                    </p>
                  )}
                  <PrintRuleLines
                    fields={groupedRules.leading}
                    characterLevel={characterLevel}
                    separateFirst={card.prerequisites !== undefined}
                    textPresentation={textPresentation}
                  />
                </>
              ) : null}
              <PrintRuleLines
                fields={groupedRules.attacks.get(attack.ordinal) ?? []}
                characterLevel={characterLevel}
                separateFirst={
                  attackIndex === 0 &&
                  (card.prerequisites !== undefined ||
                    groupedRules.leading.length > 0)
                }
                textPresentation={textPresentation}
              />
            </div>
          </section>
        ))}
        {(card.augments ?? []).map((augment) => (
          <AugmentSection
            key={augment.id}
            augment={augment}
            characterLevel={characterLevel}
            textPresentation={textPresentation}
          />
        ))}
        {rules.length === 0 && card.description !== undefined ? (
          <CardText
            value={card.description}
            characterLevel={characterLevel}
            textPresentation={textPresentation}
          />
        ) : null}
        {card.movementTechnique !== undefined ||
        ((card.additionalEffects ?? []).length > 0 &&
          printVariants.length === 0) ? (
          // Free space goes above the card's foot: the weapon table (which
          // otherwise sits at the bottom by itself), the movement technique
          // and additional effects, in that order.
          <div className="print-card-spacer" aria-hidden="true" />
        ) : null}
        <PrintPowerVariants
          variants={printVariants}
          attackOrdinals={attacks.map((attack) => attack.ordinal)}
        />
        {card.movementTechnique === undefined ? null : (
          <MovementTechnique
            technique={card.movementTechnique}
            characterLevel={characterLevel}
            textPresentation={textPresentation}
          />
        )}
        {(card.additionalEffects ?? []).length === 0 ? null : (
          <section className="print-card-additional has-effects">
            <strong>Additional effects</strong>
            {card.additionalEffects?.map((effect, index) => {
              const display = printAdditionalEffect(effect);
              return (
                <p
                  key={`${effect.provenanceId ?? effect.provider ?? "effect"}:${index}`}
                >
                  {display.name ? <strong>{display.name}: </strong> : null}
                  {display.text}
                </p>
              );
            })}
          </section>
        )}
      </div>
      {panel.afterBody}
      {panel.source === undefined ? null : (
        <footer className="print-card-source-footer">
          <span className="print-card-source">{panel.source}</span>
        </footer>
      )}
      <div className="print-card-type">
        <span>{typeLabel}</span>
        {classAndLevel.length > 0 ? (
          <span>
            <DotList items={classAndLevel} />
          </span>
        ) : null}
      </div>
    </article>
  );
}
