import {
  boundContentSettingsLabel,
  type BoundContentMessage,
} from "./bound-content";
import { Icon } from "./Icon";
import { settingsHash } from "./routes";

/**
 * In place of a page that can't be calculated because the character's
 * content isn't in this browser: what it was made with, which parts are
 * installed or missing, and the fixes (`boundContentMessage` words, the same
 * as the builder's not-installed issue). The Settings section that fixes it
 * (Game content, or Campaigns for a missing campaign) is always offered; the
 * move onto installed content only when there is content to move onto.
 */
export function BoundContentNotice({
  message,
  moveLabel,
  onMove,
}: {
  readonly message: BoundContentMessage;
  /** "Move to <content>"; absent when there is nothing to move onto. */
  readonly moveLabel?: string;
  readonly onMove?: () => void;
}) {
  return (
    <div className="choice-empty-state bound-content-notice">
      <Icon name="warning" />
      <h4>Game content isn&apos;t installed</h4>
      <p>{message.summary}</p>
      <ul className="bound-content-layers">
        {message.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {message.install === "" ? null : (
        <p>To use it here, import {message.install}.</p>
      )}
      <div className="bound-content-actions">
        <button
          className={moveLabel === undefined ? "button-primary" : undefined}
          type="button"
          onClick={() => {
            window.location.hash = settingsHash(message.settingsSection);
          }}
        >
          {boundContentSettingsLabel(message)}
        </button>
        {moveLabel === undefined || onMove === undefined ? null : (
          <button className="button-primary" type="button" onClick={onMove}>
            Move to {moveLabel}
          </button>
        )}
      </div>
    </div>
  );
}
