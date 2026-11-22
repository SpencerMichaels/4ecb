import { useContext, useLayoutEffect, useRef } from "react";

import type { ContentEntity } from "@4ecb/content-domain";
import type { CandidateDecision, EvaluatedChoice } from "@4ecb/rules-engine";

import { InspectCandidateContext } from "./builder-choice-context";
import {
  InitializeCandidateInspectionContext,
  RememberedInspectionContext,
} from "./CandidateSelectionTable";
import { Icon } from "./Icon";
import { UnavailableLabel } from "./UnavailableLabel";

/**
 * The one record a choice can take, when the content fixes it
 * (`EvaluatedChoice.onlyOption`, D129), as one line instead of a one-row
 * table. An optional choice (Signs of Influence) offers a "Take" toggle:
 * taking it stores an ordinary selection, taking it back clears it. A
 * required one is filled for the player, so the line only names its pick.
 * The record's card is the detail pane's, as a table's pick would be.
 */
export function OnlyOptionChoice({
  choice,
  candidate,
  entity,
  taken,
  disabled,
  onTake,
  onClear,
}: {
  readonly choice: EvaluatedChoice;
  readonly candidate: CandidateDecision;
  readonly entity: ContentEntity;
  readonly taken: boolean;
  readonly disabled: boolean;
  readonly onTake: () => void;
  readonly onClear: () => void;
}) {
  const inspect = useContext(InspectCandidateContext);
  const initializeInspection = useContext(InitializeCandidateInspectionContext);
  const rememberedInspection = useContext(RememberedInspectionContext);
  const initialized = useRef(false);
  // The pane shows the only option straight away, taken or not: there is
  // nothing else here to compare it with.
  useLayoutEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    initializeInspection?.({ candidate, entity });
  }, [candidate, entity, initializeInspection]);
  useLayoutEffect(() => {
    if (rememberedInspection?.definitionId === candidate.definitionId)
      rememberedInspection.refresh({ candidate, entity });
  }, [candidate, entity, rememberedInspection]);
  const name = entity.name;
  return (
    <div className="only-option-choice">
      <button
        className="only-option-name"
        type="button"
        title={`Show ${name}`}
        onClick={() => inspect?.({ candidate, entity })}
      >
        {name}
      </button>
      <span className="only-option-note">
        {choice.optional ? "Optional" : "Only option"}
      </span>
      {candidate.eligible ? null : (
        <UnavailableLabel reasons={candidate.reasons} />
      )}
      {choice.optional ? (
        <button
          aria-label={`Take ${name}`}
          aria-pressed={taken}
          className={`only-option-take${taken ? " is-selected" : ""}`}
          disabled={disabled}
          type="button"
          onClick={() => {
            inspect?.({ candidate, entity });
            if (taken) onClear();
            else onTake();
          }}
        >
          {taken ? <Icon name="check" /> : null}
          Take
        </button>
      ) : null}
    </div>
  );
}
