import {
  SETTINGS_SECTION_NAMES,
  settingsSectionHeadingId,
  type SettingsSection,
} from "./routes";

/**
 * A Settings section's heading: its visible name (also the route's
 * `section=` slug) and the landing `#/settings?section=<slug>` focuses.
 */
export function SettingsSectionHeading({
  section,
}: {
  readonly section: SettingsSection;
}) {
  return (
    <h3 id={settingsSectionHeadingId(section)} tabIndex={-1}>
      {SETTINGS_SECTION_NAMES[section]}
    </h3>
  );
}
