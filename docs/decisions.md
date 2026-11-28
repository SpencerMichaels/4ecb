# Architecture decision log

### Action Point reminder policy (2026-10-24)

Status: superseded by D099 (2026-10-26): Action Point riders are ordinary
power-card riders, offered in Edit mode but off by default.

Owner decision: retain all Action Point benefit reminders in "Remember in
play", even when the Action Point card or another specific surface repeats
them. These benefits can influence the decision to spend a point. This applies
to self, ally and companion benefits, not just Demonskin Tattoo; other reminder
deduplication remains unchanged.

This file records product-level decisions. Implementation-level decisions should
be added as short ADRs when they affect multiple packages, stored formats,
compatibility, deployment, security, or long-term maintenance.

## Settled decisions

### D001 — Offline-first, account-free ownership

Character and content data are owned by the browser installation and persisted
in IndexedDB. Accounts and a permanent user database are not prerequisites.
Portable export, backup, and cross-device transfer are explicit features.

### D002 — React, TypeScript, and Vite PWA

The browser application uses React, TypeScript, and Vite, with service-worker
offline support and Web Workers for rules, indexing, and heavy imports. Builder
and browser View target desktop/tablet. Beyond parity, Play first establishes a
desktop/tablet sheet-shaped interaction before a separate purpose-built phone
surface adapts the same state and commands.

Amended 2026-11-05: the installed app's title bar follows the page theme only
through the page's `theme-color` meta, so the web manifest sets no
`theme_color` or `background_color`. A manifest holds one color for every
color scheme: Chromium parses no dark-mode override (its `user_preferences`
experiment is obsolete; the spec's `color_scheme_dark`, merged April 2026, is
not implemented). Chromium desktop, macOS included, colors an app window from
the page's meta, then the manifest `theme_color`, then a shade of the page or
manifest background, else its default frame, which follows Chrome's own
light/dark mode; a light manifest color therefore showed a light bar at every
launch and wherever the page's meta was not in effect. `index.html` keeps one
meta per `prefers-color-scheme` for the first paint and Safari's Add to Dock;
`theme.ts` `syncThemeColor` then tracks the Display setting. The manifest is
`src/web-manifest.ts`, emitted by `vite.config.ts` rather than
vite-plugin-pwa, which fills missing colors with its own defaults. Installed
copies keep the old manifest colors until reinstalled.

### D003 — Normalized native model with legacy adapters

`.dnd4e`, `.dndcamp`, WotC indexes/containers, and CBLoader formats are
compatibility boundaries. The native model uses versioned typed documents and
retains a preservation envelope for unknown legacy data.

### D004 — Versioned immutable content profiles

Characters pin a resolved profile and rules-semantics version. Content updates do
not silently alter existing characters. Migration is previewed and explicit.

Amended 2026-10-19: a browser whose active content is made only of server
packs activates a newly advertised server revision on its next load, without
asking, so content updates reach users without manual steps. Content a user
assembled with packs of their own is left alone. Characters still stay pinned;
each shows a content-update badge (news, not a warning) until the user reviews
and accepts it.

### D005 — Separate durable character, play state, and derived snapshot

Build choices and possessions live in `CharacterRecord`; mutable table values
live in `PlayState`; calculated values live in disposable deterministic
snapshots. A play state references a specific character revision.

### D006 — Generic data-driven builder is required for MVP

The MVP cannot be a hand-coded showcase for a subset of races/classes. UI views
may be domain-specific, but required choices and legality come from the recovered
generic engine and content.

### D007 — Import and read-only viewing precede full editing

Read-only `.dnd4e` import, sheet viewing, and round-trip work ship as pre-MVP
milestones. Full editing remains an MVP requirement.

### D008 — One semantic sheet model, multiple render modes

Browser, print, and interactive play sheets consume the same `SheetDocument` and
card models. Rules and character domains do not contain PDF or CSS layout logic.
Browser print/save-to-PDF is the first PDF implementation; a deterministic PDF
backend can be added behind the model if evidence requires it.

### D009 — Public code, user-supplied proprietary corpus

The public application, hosted deployment, CI fixtures, and default Docker image
do not bundle the full official 4E corpus without later legal permission. Users
may import legally obtained local data or compile/mount private content packs.

### D010 — Optional encrypted relay, no server character ownership

Device handoff and live sessions use an optional WebSocket relay. The relay
orders and temporarily stores opaque encrypted envelopes, has no accounts, and
does not become the authoritative character database.

### D011 — Capability-based linked sessions

Player, DM, and read-only capabilities authorize session commands. A DM may apply
permitted damage/effects and observe a projection but cannot change build
choices. Operations are idempotent, ordered, visible in an audit log, and
recoverable after disconnection.

### D012 — WebSockets before WebRTC

WebSockets are the initial transport because reliability across mobile networks,
reverse proxies, and homelabs is more valuable than eliminating the small relay.
End-to-end payload encryption preserves privacy. WebRTC can be evaluated later
without changing the session command model.

### D013 — Phone receives a portable character slice

Desktop-to-phone handoff transfers a `PortablePlayBundle` containing the
character and referenced descriptions, not the complete content corpus. Manual
file transfer is the no-relay fallback.

### D014 — Project-local Nix tooling

Development and analysis dependencies that require installation are declared in
project-local Nix environments. Documentation and CI commands must not assume
host-global installations.

### D015 — Public relay is supported but optional

The project may operate a public short-lived relay to make QR handoff and linked
sessions convenient. Self-hosters can configure their own relay, and all core
building/local-play functionality works with no relay configured.

### D016 — Functional UI structure precedes visual refinement

Early UI work concentrates on information architecture, workflow completeness,
responsive structure, accessibility, and every meaningful system state. It uses
a restrained, replaceable baseline style and does not spend substantial effort
on branding, elaborate themes, or animation. Visual refinement is performed
later against functioning screens in short feedback loops with the product
owner. No workflow may depend on animation or decorative presentation for its
correctness.

### D017 — M2 uses a purpose-built in-memory query index

**Status:** the index and its typed AST remain the compendium query
architecture; the browser worker built around it for M2 was never adopted by
a production route and was retired by D062. A future consumer would build a
new worker client against the same package rather than reviving the removed
one.

The first physical compendium index is a dependency-free, worker-hosted inverted
token index over normalized entities. It precomputes normalized facets and
numeric sort/filter values, resolves ID-valued facets to display names, and
builds relationship edges from stable-ID references. The public serializable
query AST remains independent of this implementation so a later measured need
can replace it without changing URLs, saved searches, builder choice dialogs, or
UI contracts. Full-corpus measurements met the M2 budgets without adding a
search runtime or prebuilt binary index.

### D018 — IndexedDB stores verified encoded pack bytes

New content-pack installations retain the original verified `.4ecp` bytes in
IndexedDB rather than cloning the much larger decoded object graph. Readers
decompress and decode on demand in a worker. This keeps the installed private
corpus close to its approximately 5.6 MiB gzip size and makes storage writes
proportional to the portable artifact. M1 object-form records remain readable so
the change does not invalidate existing browser installations.

### D019 — M3 preserves the complete legacy character envelope verbatim

Before the modern rules engine can regenerate every legacy cache, an imported
character stores the complete `.dnd4e` XML string alongside a normalized,
versioned read model. Export returns that envelope unchanged, so comments,
ordering, unknown elements and attributes, unresolved choices, and compatibility
caches survive. Library metadata, content binding, and sheet preferences live
outside the envelope. M4 commands will make normalized authoritative state
editable; engine-backed export will then update recognized XML while retaining
unknown extensions. The UI labels all M3 calculations as legacy cached values.

### D020 — Edited `.dnd4e` export is a separate explicit compatibility target

The byte-exact imported envelope remains available as **Original imported file
(no edits)** and never silently absorbs native edits. **Legacy Character Builder
0.07a** is a separate target that requires a converged exact-profile evaluation,
regenerates recognized authoritative structures and `CharacterSheet` caches,
and merges opaque campaign/extension data from the envelope. It allocates fresh
document-local occurrence tokens and repairs representable replacement links.
The application re-imports and semantically compares edited output before
download. Structural round-trip success is necessary but does not claim old-
application compatibility until the curated launch matrix passes.

### D021 — Browser directory onboarding reads normalized sources, not keys

**Status:** superseded by D082.

The progressive directory picker discovers portable `.4ecp` packs and
recognized decrypted/merged `.dnd40.xml` files through a bounded, read-only
scan. It keeps directory handles ephemeral and reads only the candidate the user
chooses to install. Rules XML is parsed, normalized, compressed, and validated
in a worker before IndexedDB commit. The ordinary file picker accepts the same
formats as a Firefox/Safari fallback. Encrypted-container decryption, update URL
processing, and loose `.part` merging remain in the project-local Nix content
tool so the public browser does not acquire private keys or a legacy updater
attack surface.

### D022 — Comprehensive UI validation follows UI design

**Status:** superseded by D054 and then D063. Continuous structural safeguards
remain, but there is no later formal certification program.

M5 retains inexpensive structural safeguards: semantic landmarks and labels,
basic keyboard operation, non-forced viewport sizing, readable functional
layouts, and automated Letter/A4 print correctness. It does not require full
keyboard traversal, screen-reader audits, touch/zoom approval, physical-device
matrices, Safari coverage, raster print review, or subjective visual
accessibility sign-off while the interface is intentionally provisional.

Those checks were originally assigned to M5.5 after the product-owner design
pass, then moved after 1.0 by D054. D063 later removed the formal matrix
entirely while retaining a lightweight M9 browser check and continuous
safeguards.

### D023 — Layered local content profiles with advertised baselines

Administrators may advertise an ordered immutable baseline of `.4ecp` URLs and
exact digests through non-secret runtime configuration. Browsers download with
the ordinary 128 MiB bound, validate the configured identity/digest, and retain
verified bytes in IndexedDB for offline use. Users may layer ordered personal
packs above that baseline; personal bytes never upload. Stable-ID collisions
use explicit `last-pack-wins-v1` resolution and are previewed before activation.
Installing or downloading never changes the active profile or an existing
character. Characters bind to the materialized digest, ordered source
IDs/digests, and resolution policy. Existing single-pack activation is read as
a one-layer profile. Changed immutable revisions require a new
revision-qualified pack ID; a digest may not replace an installed ID.

### D024 — Printed sheets are selectable views of one sheet model

The builder and printed character sheets use separate presentation layouts over
the same authoritative sheet model. Print preview exposes a sheet-template
choice. The first maintained template closely preserves the legacy sheet's page
and information geography because it is familiar and supplies the lowest-risk
starting point; later modern templates may redesign hierarchy and pagination.
Templates do not fork character data, rules evaluation, or content-profile
bindings. A new template is therefore presentation work with its own print
regression fixtures, not a new character format.

### D025 — Current level and planned build horizon are distinct

A character has a current effective level and may retain planned selections at
higher levels. Future selections remain editable and survive planning-horizon
changes, but do not contribute to current evaluation, sheets, or compatibility
exports until their level becomes active. Lowering the planning horizon hides
rather than destroys retained future work. Character commands autosave after
their transactional storage commit and remain undoable; the interface exposes
truthful saving, saved, and failure states instead of relying on an explicit
Save action.

### D026 — Choice browsing is category-bounded and optimistically responsive

The temporary **Show all** control expands a choice only to candidates that
belong to that slot's category but fail an objective legality constraint such as
a prerequisite. Category mismatches are evaluator diagnostics and recovery
evidence, not options for that slot, so the control never exposes them. Every
information-bearing choice presents the focused/selected record in an adjacent
detail pane. A selection updates the in-memory transaction and visible control
before storage completes; IndexedDB writes are serialized in the background.
Success remains truthful only after commit, and failure rolls the entire pending
suffix back to the last durable build.

### D027 — Levels are workspace pages and repeated slots use specialized controls

The main builder pane presents the selected level as one scrollable page with a
subsection for every choice; the timeline summarizes status and navigates into
that page instead of replacing it with a one-dropdown screen. Up to six
repeated Background slots share one candidate table while retaining their exact
evaluator order and per-slot compatibility. Skill Training slots render as
category-bounded toggle lists with an `X out of Y` count. A filled
single-slot scope behaves like a radio group: clicking another eligible skill
replaces the current selection immediately. These are presentation groupings
only: every background and skill still maps to its exact provider, rule ordinal,
and choice index. Clearing a trained skill writes a blank unresolved placeholder
at the same position, and filling chooses the first compatible unresolved
position, so history and legacy serialization do not compact or reorder.

Every shared large-table selection summary uses one chip per selected item,
including repeated Backgrounds. Activating the chip name opens that item's
detail card; its trailing X unresolves the exact backing slot. A chip derives
its leading entity/action/item icon and visual tone from the same shared
EntityCard and visual-language helpers as that selected entity's detail-card
header. Its soft tone fill, heavy full-tone top edge, thin full-tone bottom
divider, and thin neutral side edges are a compact projection of that header;
the icon is centered with the bold name on the header line. Power usage, item,
and neutral semantics therefore require no second mapping. The former
locate-in-table control and the prose **Current selection(s)** treatment are not
part of this interaction. Existing table selection limits remain authoritative.

Background-benefit records use a presentation-only two-stage control grouped
by their legacy names: language, +2 to one skill, add a class skill, background
benefit, and an explicit fallback for unknown forms. The second stage always
dispatches the original exact content record. The optional +1-to-two-skills
rule is deliberately not synthesized without confirmed legacy-builder storage
behavior. When repeated skill slots have different candidate sets, the UI
groups identical scopes into separate selectors so constrained grants and
ordinary class training remain visibly distinct.
Standard background-benefit candidates whose prerequisites name a background
association or exact background ID are eligible only while that association or
background is currently owned. This mirrors the legacy content's explicit
prerequisite fields and prevents unrelated class-skill, skill-bonus, language,
and named-benefit records from leaking into the default selector.

### D028 — Raw content metadata is preserved but not presented as rules text

Imported categories, underscore-prefixed specifics, rules-engine prerequisite
expressions, and specific values made only of uppercase underscore-delimited
machine tokens remain losslessly stored and available to the rules, query, and
compatibility layers. Builder detail, compendium detail, and sheet-card
presentation omit them, along with the legacy renderer's named internal fields
such as `Display`, `InternalOnly`, equivalence links, and granted-power IDs.
Player-facing prerequisite text comes only from the separate
printable-prerequisite field. This follows the legacy builder's
separation between display fields and internal relationship metadata: its card
path rejects underscore fields and applies type-specific standard-field
exclusions, while its generic detail path does not enumerate the entire raw
specific collection.

### D029 — Archery mastery is an exact legacy exception; feat families are presentation groups

The three published Archery Mastery class-feature IDs synthesize an optional
replacement choice for their corresponding Expert Archer power. Eligible
targets are owned, leveled Ranger at-will attack powers; the replacement remains
an exact occurrence with `replacesId`, preserving retraining history and legacy
serialization. This is deliberately ID-bounded because these feature records
carry associated-power metadata but no declarative replacement rule.

Large parenthetical feat families use a two-stage control when at least four
currently visible candidates share the same outer base name. The first stage
chooses the family and the second its parameter; only the final exact candidate
is dispatched. Thus `Weapon Proficiency` plus `Greatbow` still stores and exports
the original `Weapon Proficiency (Greatbow)` definition. Smaller families remain
ordinary exact choices, and this grouping never changes rules eligibility.

Dependent choices whose provider is the preceding choice's selected occurrence
are also grouped for presentation. They remain separate evaluated and stored
choices, but the level pane and timeline expose one progressive flow. This
keeps multi-part decisions such as Archery Mastery together without introducing
a special composite domain command or weakening round-trip compatibility.
Repeated slots from the same provider, rule ordinal, type, and level are also
one presentation group with separate exact controls. Corpus auditing confirms
this general rule covers paired ability increases, level-1 at-will selections,
and hybrid-class pairs without conflating unrelated choices.

Generic optional replacement rules are an on-demand retraining affordance, not
a standing choice card or timeline to-do. Their skill, feat, and power actions
filter only the replaceable targets while retaining the evaluator's exact
replacement candidates and command. Named replacement consequences remain in
their owning progressive flow. The unavailable-choice filter is shared by the
selected level, and compact mechanical choices may omit a non-informative
candidate detail pane.

Selected-level choices use the legacy builder's mechanical creation-pane
category order as a presentation convention: Class, Race, Background, Theme,
Ability Scores, Skills, Powers, Spellbook, and Feats. Gender, alignment, and deity are
excluded from levels and the level timeline and live in a sibling Character
details tab. This does not change provider ownership, rule order, or
serialization. Each category contains compact controls and the workspace owns
one focus-driven detail viewer, matching the legacy checklist/`InfoViewer`
relationship without reproducing its modal wizard navigation. Numbered step
chrome is limited to actual dependent flows; simple detail choices render as
one label and one control.
Choice headings follow the same rule across all categories: the outer bar names
the legacy workflow category once, an inner heading is retained only when it
identifies a distinct decision or dependent flow, and generic dropdowns do not
visibly repeat the word **Selection**. Repeated power groups derive their
player-facing usage label from same-category candidates (for example,
**At-Will Powers**) and keep positional labels only where they distinguish
multiple exact slots.
Base ability scores are part of the level-1 Ability Scores presentation even
though they remain scalar fields in the native build rather than evaluated
choice occurrences. Replacement choices suppress their result selector only
when the underlying replacement rule has exactly one candidate and that
candidate is visible; selecting the replaced occurrence then dispatches that
exact candidate automatically.

The recovered exact deity-alignment rule edits that same saved Alignment
choice; it is not a second derived field. For Paladin, Invoker, Hybrid
Paladin, and Hybrid Invoker, Character details explains the deity's alignment
beside the Alignment choice, but the choice stays freely editable: an
alignment that differs from the deity's is a derived house-rule issue
(`deityAlignmentIssue`), not a forced or disabled selection. A class change
removes the constraint without touching the occurrence. Cleric compatibility is intentionally not treated as identity, and
Avenger has no exact-alignment rule in the full corpus.

Base ability entry defaults to the legacy 22-point-buy workflow. A new native
character starts at `8, 10, 10, 10, 10, 10`; the level-1 editor uses compact
plus/minus steppers, reports points remaining, shows the cost of the next
increase, and offers an atomic reset to that allocation. The level timeline and
overview count an allocation with unspent points as unresolved. Exact 22-point
allocations are complete; overspent, out-of-range, or multiple-low-score arrays
are retained and displayed as house rules. Direct numeric entry remains
available for rolled/custom characters, preserving the legacy builder's
separation between recoverability and legality. Racial and level adjustments
remain outside these base inputs.

Repeated ability-increase slots from one legacy select rule render as one
six-ability toggle grid rather than positional dropdowns. The UI preserves the
two exact underlying occurrences, allows each ability at most once, updates the
count optimistically, and requires clearing one selected ability before choosing
a different one when all slots are occupied.

The Character details tab covers the legacy finishing-data pattern, not merely
the three rule-backed examples. It exposes the primary legacy text fields
(the name itself is edited in the builder sidebar),
Gender/Alignment/Deity choices, and the six known `NOTE_` information fields.
Text edits remain exact `set-text` commands, debounce into the existing
optimistic save queue, and are projected into regenerated CharacterSheet details
where the legacy format has a corresponding cache field. Name edits also update
the native library title. Portrait manipulation and arbitrary journal-entry
management remain separate later surfaces, matching their distinct legacy data
models rather than pretending they are ordinary strings.

The interactive visual language preserves the legacy builder's semantic and
spatial grammar without reproducing its period Windows chrome. The exact sheet
identities are authoritative: at-will is `#006400`/`#AADDAA`, encounter is
`#8B0000`/`#DDBBBB`, daily is `#808080`/`#D3D3D3`, utility is
`#000080`/`#BBBBDD`, and items are `#FF8C00`/`#FFE3CC`. The application shell
uses the recovered PHB navy `#1D3D5D`, neutral `#DEDCCB`, SteelBlue selection
cue `#4682B4`, cool ice canvas, and cream detail surface. A derived dark palette
keeps those semantic identities while lifting their visible accents for
contrast. Dense square-edged groups, full-width category bars, dividers, and a
persistent information pane replace rounded floating-card chrome. Tree-shaken
Lucide SVG components provide a consistent open-source monochrome icon set for
entity families and status; emoji, private-use icon-font glyphs, and proprietary
legacy raster/logo assets are excluded. Completed timeline choices color their
single category icon while unresolved choices leave it muted; a redundant
checkmark is not added. Player-facing choice titles remove evaluator phrasing
such as `Choose` and reorder internal names such as `Power Encounter 1` to
`Encounter Power` within an already level-scoped list. Positive `Rules-legal`
badges are omitted; only unavailable options and actual house rules receive a
legality marker. System UI type remains
the control/body default, with the recovered Goudy Old Style role represented
by a conservative old-style serif stack only for app and page identity. The
evidence and confidence boundary are recorded in
`reverse-engineering/docs/10-visual-language.md`.

### D030 — Candidate legality uses executable `Prereqs`, not printable prose

Every choice candidate is filtered through the same prerequisite evaluator used
for selected-choice diagnostics. Failed prerequisites and unrecognized tokens
are unavailable by default but remain visible through **Show unavailable
options**, matching the legacy feat page's `choice.Legal`/`ShowIllegal` path.
Selected imported illegal records remain recoverable.

The authoritative field is `RulesElement/Prereqs`. The legacy engine parses it
at database load into its in-memory `_INTERNAL_PREREQS` tree; `print-prereqs` is
presentation-only. The modern content index retains the source expression and
resolves its names and IDs against indexed definition tokens. Candidate results
are memoized per evaluation so the 38,339-record private profile does not repeat
full-pack scans. The connective and internalization evidence is specified in
`reverse-engineering/docs/04-rule-language.md`.

### D031 — Choice ownership dimensions remain separate

Candidate decisions expose source entitlement, rules legality,
active-definition membership, active occurrence identities, and provider
occurrence ownership independently. The older `eligible` field remains a
compatibility aggregate and is true only when both source entitlement and rules
legality pass. Absence of an entitlement list preserves local/offline behavior
by entitling every source; a configured list adds Core and follows the recovered
`_RequiresID` dependency recursively.

**Show unavailable options** reveals same-category rules-illegal choices and may
store one as an explicit house rule, matching `D20Choice.Choose` checking source
ownership rather than the `Legal` bit. Source-unentitled content may be shown to
explain the restriction, but ordinary selection controls disable it and command
handlers reject it rather than relabeling it as a house rule. Already-imported
source-unentitled, illegal, custom, or missing occurrences remain recoverable and
carry structured diagnostics.

### D032 — Legacy builds are non-binding starting presets

Legacy `Build` and `Class Build` selections describe suggested packages rather
than a durable mechanical identity. The evaluator therefore treats their select
slots as optional. The level-1 UI removes them from required-choice and timeline
projections and presents eligible records in a one-shot preset table after a
class is chosen. The selected record uses the ordinary shared detail card so its
description and structured suggestions remain visible before application.
Applying one batches only exact-name, currently eligible suggestions into
still-open choices, reports the applied count immediately, and never overwrites
an existing selection.
Imported Build occurrences remain losslessly stored for legacy round trips even
though the modern builder does not ask the player to maintain one.

The timeline counts incomplete choices only at or below `effectiveLevel`.
Future-plan choices are neutral because they are planning opportunities, not
requirements for the current character. Stable colors, icons, and inset markers
carry ordinary complete/incomplete state without repeated prose or changing
font metrics. An incomplete subsection gives its header a strong warning fill
while retaining the ordinary content background; textual warnings remain for
exceptional house-rule and evaluation states.

Clearing an ordinary choice is a first-class character command, not transient
form state. It writes an unresolved placeholder into the same
provider/rule/index slot, clears the focused detail immediately, and uses the
normal autosave and undo path. “Unresolved” is not rendered as a candidate;
the absence of a selected visible button or table row communicates that state.
Dependent choices disappear through ordinary reevaluation of the now-unresolved
provider rather than by deleting unrelated historical occurrences.

### D033 — Feats and powers use metadata-backed selection tables

Feat and power choices use searchable row tables instead of dropdowns. Feats
show the legacy builder's compact `ShortDesc`; its `Prereqs` remains searchable
and appears in the focused detail pane rather than occupying a redundant column
after legal rows. Powers show authored flavor plus icon-only action and
attack-type fields; exact source
strings remain available through tooltips and accessible names. Repeated slots
from one rules selection share one multi-select table while continuing to write
the exact underlying slot and definition identities. Large result sets render a
bounded window over a full-corpus search to prevent candidate browsing from
stalling the editor. This changes only presentation: legality, source
entitlement, house-rule selection, command construction, autosave, and undo all
remain evaluator/domain responsibilities.

Table inspection and commitment are separate actions. A single click pins a row
in the shared detail pane; pointer hover and keyboard focus never replace that
inspection. Double-click commits the row selection, and Enter provides the
keyboard commit equivalent. Space retains normal button-click behavior and
therefore inspects without committing. Explicit Clear remains the consistent
way to return slots to unresolved. Parameterized feat-family rows remain
expanders: clicking one both inspects its representative definition and reveals
the exact parameter rows that can be committed.

### D034 — Content-derived runtimes live at application scope

The client-side router preserves one browser document across ordinary page
changes. Decoded packs, initialized rules workers, and exact-input evaluation
promises therefore belong to an application-scoped runtime rather than
individual route components. Resources are keyed by
immutable pack identity/revision, bounded to two recently used profiles per
cache family, and terminated only on eviction, initialization failure, or an
explicit content/profile change. Route unmount cancels UI delivery but does not
discard expensive immutable state. Full refresh remains a fresh reconstruction
from IndexedDB because dedicated workers and the document heap are destroyed;
neither Electron nor a service worker changes that boundary automatically.

### D035 — The level timeline expands from a compact navigation rail

The level plan is important navigation and status context but is not the
builder's primary work surface. Desktop layouts therefore reserve only a narrow
rail for the Plan action, level numbers, current-level indication, and stable
complete/incomplete/warning/planned markers. The complete timeline opens on
explicit request as an overlay over the builder, closes with its X action,
Escape, backdrop selection, or successful navigation, and does not resize the
choice and detail panes. Narrow layouts reduce the rail to the Plan trigger.

Choice pages and their adjacent detail cards participate in normal document
flow and grow to their content height. Tables retain bounded internal scrolling
because their candidate sets can be extremely large; ordinary cards, timelines,
and form sections do not. This keeps browser scrolling as the page's single
primary scroll model while giving the frequent selection-and-inspection task the
majority of horizontal space.

### D036 — Planned prerequisites are scoped to choice acquisition level

Candidate availability and selected-choice legality are evaluated against the
character projected through the choice's effective acquisition level, not the
current playable level and not the final planning horizon. Every occurrence and
stat contribution acquired at or before that level participates, so decisions
within one level can satisfy one another. Later choices are excluded and cannot
retroactively legalize an earlier selection.

The rules engine owns this boundary because it must apply equally to the builder
table, diagnostics, imports, and non-UI consumers. It derives context-only
historical snapshots through the same occurrence, grant, equipment, stat, and
stacking pipeline as an ordinary evaluation. These snapshots omit candidate and
power expansion, are cached by immutable content profile and the exact build
prefix through that level, and are bounded to 64 recent prefixes. This preserves
replacement and level-gated rule behavior without maintaining a second,
approximate prerequisite formula in React.

### D037 — Candidate tables expose complete, grouped, favorite-able sets

Feat and power table presentation follows the legacy specialized-page boundary
without changing rules identity or order in the engine. Feats use authored
subtype metadata first and resolved prerequisite metadata for broad semantic
fallback groups; powers use their authored skill/owner relationship. The UI
renders those categories as collapsible row groups and keeps family expansion
as a nested presentation concern.

Matching candidates are not capped. The table's bounded scroll container and
collapsed groups control ordinary DOM size, and virtualization remains a future
optimization only if profiling demonstrates a problem. A full-corpus Silaqui
selector exposed all 335 matching feat groups and expanded its 181-row General
group in about 0.28 seconds through browser automation.

Favorites are a browser-local, application-wide set of normalized content IDs.
Starring never selects a rules choice; it is durable comparison metadata shared
by feat and power tables and intended for reuse by later equipment tables. The
Favorites toggle is temporary table state and composes with text search.

### D038 — Character portraits are bounded, portable record metadata

An optional portrait lives in `CharacterRecord` outside the legacy `.dnd4e`
envelope. Uploads are decoded and normalized in the browser to a maximum
1600-pixel source edge. The record retains that normalized source, its dimensions,
and normalized square-crop coordinates so the user can reframe it later; it also
caches a 512-pixel square rendering for inexpensive library, builder, and print
display. Every display clips the square rendering to a circle.

The image fields accept only bounded PNG, JPEG, or WebP data URLs during record
validation. Keeping them in the record makes duplication and checksummed JSON
backup/restore complete without a second image lifecycle or orphan cleanup.
Portraits are application metadata and are deliberately omitted from both
preserved-original and regenerated legacy exports.

### D039 — A level workspace exposes one mechanical category at a time

The selected level remains the builder's primary unit, but its Class, Race,
Background, Theme, Ability Scores, Companion, Skills, Powers, Spellbook, Feats,
and optional Retraining categories are presented as one horizontal tab list.
Only the active category is mounted beside the shared detail pane.
Expanded-timeline links open the owning category, and the browser session
remembers the active category per visited level; this is transient navigation
state, not character data.

Theme is a presentation-only category immediately after Background. Theme
choices retain their exact evaluator ownership, selection state, candidate
table, and shared detail rendering; separating the tab does not re-parent or
serialize them differently.

Tabs use the standard tab/list/panel accessibility relationship and support
Left/Right/Home/End movement. Incomplete and warning cues do not alter text
metrics. Ordinary form content retains natural height, while large candidate
tables may consume the remaining desktop viewport and scroll internally. This
keeps the main choice surface visually focused without splitting progressive or
repeated rules choices that deliberately belong to one category.

The selected level is a visually distinct, non-interactive leading title in the
same strip, not a tab and not a separate pane heading. The outer choice pane is
layout-only and supplies no background, border, warning inset, or padding; the
active selection and shared detail surfaces provide the meaningful visual
boundaries. The unavailable-options control is temporarily withheld while its
compact placement is redesigned, without changing the engine's ability to
classify or intentionally select unavailable candidates later.

Each mounted category pane ends with a right-aligned **Next** action in the
choice surface, never the shared detail surface. It enables only when every
required evaluator choice represented by that category is resolved; optional
choices and warning/house-rule state do not block it, while the level-1 base
ability allocation counts as a required Ability Scores decision. Next follows
the same category and level activation paths as direct tab/rail navigation and
moves focus to the newly active tab. It advances through categories, then to the
first category of the immediately following level only while that level is at
or below `effectiveLevel`. At the final category of the effective level it
remains visible but disabled, making the current-character boundary explicit
without growing the planning horizon.

Folded section summaries (2026-11-04). Each table unit of a category folds to
an accordion heading naming its picks (`accordionPicksSummary`). A dependent
flow reads as its main pick, then each filled sub-choice under the heading the
step has when open, joined with " · ": "Revenant · Language: Elven", "Druid ·
Power: Pounce · Power: Call of the Beast · Power: Savage Rend". A bare
"Revenant, Elven" read as an Elven Revenant. Unfilled steps are left out (the
status icon flags them) and the grouping is unchanged, so Past life and a
hexblade's Pact Choice keep their own headings. Units of equal standing with
no main pick (repeated slots of one rule, backgrounds, skill training) still
list their picks with commas. The summary stays one line and ellipsizes;
across the content a flow holds at most three filled sub-choices in practice
(Druid's at-wills), mostly none or one (a race's language).

### D040 — Planning is level navigation, not a separate overview setting

The builder header is the single compact character summary: portrait and name
are followed by race, class, editable current level, and XP, while unresolved
and warning totals sit beside local save state. The former overview panel,
Role/Plan cells, and routine “Rules up to date” message are removed. Actual
evaluation failures remain visible.

The narrow level rail always exposes levels 1–30 under collapsible Heroic,
Paragon, and Epic tier headings. Only the effective character's tier is expanded
when a record first loads; players may open other tiers independently. Selecting
a level above the saved build creates all intervening frames and navigates there
without changing `effectiveLevel`. This supersedes D035's horizon-selection and
narrow-layout-collapse details: there is no separate plan-horizon input, and the
tiered rail remains directly operable on narrow layouts.

### D041 — Overview is the single navigable build checklist

The former expanded-plan overlay and bottom **Complete level history**
disclosure are replaced by a sibling **Overview** tab beside Build and
Character details. Overview reorganizes the compact choice summaries into
checklist panes for Character, Ability Scores, Companion, Skills, Powers,
Spellbook, Feats, Retraining, and Other rather than repeating a pane for every level. Each row carries
its owning level, and choices within a pane are ordered from earliest to latest.
It does not also expose the evaluator's raw
occurrence tree as “Stored features,” because that duplicates selections and
leaks an implementation-oriented representation into the interface. Completed
optional retraining remains in this history even though an unused retraining
slot is not a required decision.

Overview shows current levels by default. Its temporary **Show planned levels**
control reveals only future frames containing at least one saved selection, so
automatically created but untouched plan levels do not add noise. Every choice
row is navigation: activating it switches to Build, selects the owning
level and choice, and opens the corresponding category tab. The narrow 1–30
level rail remains Build's direct navigation surface and is hidden while the
checklists are open.

Checklist columns are pane-specific rather than mechanically repeating the
evaluator's fields. Character omits Level because its identity choices are not
presented as level-up decisions; Feats and Skills omit their constant choice
type; blank optional Background slots are absent. Paired character ability
increases collapse to one row per level, such as
`8 | Dexterity, Constitution`. Companion ability increases use the same compact
row shape in the separate Companion checklist. Optional retraining has its own explicit
`Level | From | → | To` pane. Feature-driven replacement choices remain with
the content they replace rather than being mislabeled as retraining.

The resulting row in Powers, Feats, Skills, or another applicable checklist is
annotated by exact replacement-occurrence identity, not by matching its name.
A compact superscript **R** keeps the table scannable; its tooltip and accessible
label state `Retrained from X at level Y`. This exposes provenance without
repeating the full explanation in every primary checklist row.

Power rows retain Level, Type, and selected Power. Type is the concise At-Will,
Encounter, Daily, Utility, or Item usage without repeating “Power,” including
for unresolved slots inferred from their authored candidate set. The row uses
the corresponding legacy power color. Checklist panes wrap at their intrinsic
content width instead of expanding every pane to a uniform large grid track.

### D042 — Rules choices prefer visible buttons or shared candidate tables

Native dropdowns are not the default rules-choice control because they hide the
candidate set and require a synthetic “Unresolved” option. Mutually exclusive
sets of eight or fewer low-information candidates use stable button/radio grids;
larger or information-rich candidate sets use the shared searchable table.
Clearing is an explicit adjacent action and continues to write the ordinary
unresolved placeholder through the domain command path. Starting presets use
the table plus their existing explicit Apply action. Retraining shows its prior
selection targets as buttons and its replacement candidates as a table. The
compact numeric current-level selector remains a dropdown because its ordered
1–30 scalar range is familiar and space-sensitive.

The shared candidate table now supports feats, powers, classes, class features,
deities, starting presets, and generic large choices. Its reusable shell owns
filtering, result counts, persistent content-ID favorites, inspection, sorting,
and commit behavior; type-specific columns are supplied by the table kind.
Tables initially sort alphabetically by Name. Activating another column header
sorts by that column with alphabetical Name as the stable tie-breaker, and
activating the current sort header reverses its direction. Missing values remain
last in either direction. Selection changes only the row highlight and never
promotes a row or adds a checkmark beside its name. Tables with six or fewer visible rows size
to their content, while larger sets consume the available viewport and scroll.
Every shared candidate table keeps a sticky selection summary between its
controls and column headers. Empty tables say **No selection**; otherwise the
summary renders one chip per selected item. Each chip name opens that option's
detail card and its trailing X unresolves the exact backing choice. There is no
separate locate-in-table control. This behavior belongs to the shared table
shell and does not apply to compact radio/button choices.
When a candidate-table pane opens, the first mounted table exclusively
initializes the shared detail card from its first existing selection; if that
table is unselected, later tables do not claim the card. Independently, every
mounted candidate table with an existing selection positions its first selected
row beneath the sticky header at the top of its own scroll viewport when space
allows, with the browser's scroll bound providing the ensure-visible fallback
near the end of the table. Selection order follows the existing choice-backed
`Set` insertion order, so repeated selections retain evaluator slot order.
Initialization is scoped to that pane opening and never reruns for selection,
filter, sort, or evaluation rerenders. Explicit inspection wins permanently
within the open pane. This changes neither row order nor filtering and does not
restore the removed user-triggered locator.
Deities show Name and authored Alignment. Class-feature rows use authored Short
Description where available and a concise description fallback otherwise.
Character details requests full candidate data for its owning choice levels
when that tab opens, preserving the normal bounded evaluator request outside
that workspace.

Equipment and Diagnostics are peer workspace tabs beside Build, Overview, and
Character details. This removes the persistent bottom disclosures and gives the
next equipment-design pass a dedicated surface without changing inventory data
or commands.

Class and preset tables have dedicated presentation models rather than relying
on the generic option summary. A class row uses its authored Short Description
and derives separate Role and Power Source labels from the first word of those
compound legacy fields, retaining the remainder as descriptive metadata. A
preset row uses the first complete sentence of its authored description; its
full text remains available in the shared detail pane.

Starting presets follow the class selector and remain collapsed by default
because applying one is optional. Generic nested Class Feature choices use the
authored provider feature's name when the evaluator/provider graph supplies it,
falling back through a shared parent category. If neither relationship exists,
the UI keeps the generic Class Feature label and does not infer a heading from
the candidate names.

The shared detail column also resolves unconditional `grant` statements to
user-facing Feat and Power records and stacks their full cards beneath the
granting option. It deliberately uses rule metadata rather than names found in
description prose. Conditional and internal grants are not presented as
unconditional benefits.

Power tables show an authored Level column. They share the alphabetical Name
default and interactive column sorting used by the other candidate tables;
selecting Level recreates the legacy checklist's level-oriented scan when
desired. Theme ownership headings use
the resolved theme name, such as `Theme (Dune Trader)`, rather than an anonymous
Theme label.

Regular and companion ability-increase occurrences share the same exactly-two
six-button interaction, but not the same category. Regular increases remain in
Ability Scores; `Companion`, `Familiar`, and `Companion Ability Increase`
choices live in Companion. This follows the recovered legacy ownership rather
than only the common control implementation: `CompanionPage.Update` enumerates
both companion and familiar choices, while `BeastCompanion` mounts
`AbilityLeveling.LevelChoices(..., companion: true)` within that page. A
familiar-owned nested choice also remains with its familiar in Companion.

The full local content corpus has no Feat selection rule owned by a Companion
or Familiar record, so the UI does not invent companion feat slots. Automatic
records whose IDs contain `FEAT_COMPANION` are typed Companion and model beast
stat progression; granted companion/familiar powers remain grants rather than
new player choices. Mounts remain equipment, while shaman spirit-companion
features and powers remain in their authored Class/Power/Feat categories.

Amendment (2026-11-06, owner: "for the deities list in the builder … add
subsections to it? collapsible just like … the shop or inventory tab"): the
Deity table bands its rows by an authored `Pantheon` specific, using the
shell's existing type-section bands (the feat/power `selection-type-row`,
the same `table-section-row`/`table-section-toggle` band as the Inventory's
and Shop's groups; no new look). Stock deities get a Pantheon by setting
from a corrections part (`9I-deity-pantheons.part`: Core for the Player's
Handbook and Dungeon Master's Guide, then Forgotten Realms, Eberron, Dragon
Magazine, by each record's first source); a campaign's deities carry their
own (the Pathfinder campaign's are the wiki tables they came from).
Deities without one share a final "Other" band. Bands follow the order in
which the content first names each pantheon (Core first for stock),
computed once per content (`deityTableGroup` in `builder-ui.ts`, keyed by
the entity map). Unlike the feat/power bands, which open only the first
band and any holding a selection, deity bands all start open, as the
Inventory's and Shop's do; folding is not remembered. Filters and search
span every band; a band with no visible row is not shown; under a campaign
the restricted stock deities appear in their bands only under Show all.
The deity card shows the Pantheon as an ordinary authored field beside
Alignment. Only the Deity table is grouped this way; grouping another
choice table needs the owner's OK.

Amendment (2026-11-06, band order): "first names" means the content's
authored order, not the composed pack's record order (composition sorts
records by ID, which put Pathfinder's Dwarven before Elven). A band sits at
its earliest record's provenance: within one source by `sourceOrdinal`
(the stock part's records and a campaign's house-rules file each keep
theirs through the pack build and composition); bands with a pickable
deity come before bands whose deities are all campaign-restricted (shown
only under Show all), so a campaign's bands lead; between offered bands
from different sources (a personal pack beside the server's) the larger
source comes first, then by source key, since the composed pack names no
layer per record. Pathfinder: Inner Sea major deities, Other deities,
Elven, Dwarven, Eldest, Archdevils; stock: Core, Forgotten Realms, Eberron,
Dragon Magazine; "Other" stays last. The positions are cached per entity
map and the order per set of offered bands (`deityTableGroup`,
`deityOfferedBands`).

Amendment (2026-11-06, owner: "it should list the domains for each deity,
if there is space"; "searching deities by name should also search their
'counts as' entries … The same should be true for races and languages"):
the Deity table's columns are Name, Alignment, Domains, Description.
Domains lists the deity's domain names (sheet-model `deityDomainsText`,
by ID, cached per entity map and record as `deityTableDomains`). It is an
optional column: a container query on the table itself
(`candidate-table`, 11-selection-tables.css, never a media query) collapses
it to no width, contents hidden, when the table is under 40rem; the cells
stay in the table, so the bands' and empty row's colspan (four) always
matches the columns. Every choice table's filter, the Shop's search and
the compendium full text also match the names (aliases included) of the
CountsAs* records an option's rules grant, of any CountsAs* type
(content-domain `countsAsSearchNames`, by ID, cached per entity map):
"Moradin" finds Torag. That is search only: a counts-as name is never
one of the record's own names (`entityNames`), so rule name matching keeps
the counts-as semantics of D116 (alternates, stand-ins, "met through").
Since the table filter matches its visible columns' text, the Domains
text is searchable too.

Amendment (2026-11-06, owner: "Deity detail cards ought to have subheaders
containing their common fields - pantheon, alignment, domains"): the deity
card's Alignment and Pantheon are no longer body fields, nor its Domains
and Counts as opening lines. They are its subheader, the ritual cards'
(`CardSubheader.tsx`, undivided lines, one-word labels): "Alignment ·
Pantheon", then Domains and any Counts as on their own lines, each only
when it has a value (sheet-model `deitySubheaderRows`). The body is the
description. The printed Deity reference entry lists the same fields.

Amendment (2026-11-07, owner: language table bands for the Pathfinder
campaign, "Common, Regional, Uncommon, Ancient"): the deity bands are one
general mechanism, and a language choice's table uses it too. A banded
table is described by `AuthoredTableBands` in `builder-ui.ts` (the
records' type, the authored specific naming the band, the key prefix, the
"Other" fallback, and whether it bands when no candidate has the
specific): `DEITY_TABLE_BANDS` (Pantheon, always banded) and
`LANGUAGE_TABLE_BANDS` (an authored `Language Group` specific, banded only
when a candidate language has one). `candidateTableBands(kind, candidates,
byId)` picks the bands a table uses: the Deity table's always, an option
table's (languages are option tables, not buttons) when its candidates are
records of a banded type with the specific. `authoredTableGroup` and
`authoredOfferedBands` are the old `deityTableGroup`/`deityOfferedBands`
(kept as thin deity wrappers), with the same behavior for every banded
table: bands at their earliest record's authored position, offered bands
before all-restricted ones, all bands open, records without a value in a
final "Other" band, positions cached per entity map and band kind. So a
campaign's language table shows its groups in its file's order, the kept
ungrouped records (Secret Language, The language of the mind) and, under
Show all, the restricted stock languages in "Other"; stock content, whose
languages have no group, keeps one unbanded list exactly as before. A
language card's subheader shows the group as "Group: Regional" (one-word
label, a short bounded value, the Pantheon precedent; sheet-model
`entityCardFields`' `language` placement). Grouping any other choice table
still needs the owner's OK.

### D043 — Inactive provider rules preserve but suppress their saved children

Statement-level `requires` controls whether a `select`, `grant`, or other rule
is active. The evaluator therefore distinguishes durable saved topology from
the active occurrence projection: when a provider rule becomes inactive, its
saved child and descendants stop contributing definitions, rules, stats, and
choices without being deleted. If the provider reactivates, its preserved child
can return. The evaluation lists each saved pick whose select rule's
`requires` switches it off (`dormantSelections`, with the blocking records) as
evaluation data for diagnostics and development. Dormant picks are silent in
the UI (owner decision 2026-10-25): no Diagnostics group, badge, warning or
note, because a pick only a `.dnd4e` save holds means nothing to a player and
reads as a bug. They are preserved silently and kept on export (see D098).
This holds even when the legacy builder kept a dormant pick active (owner
decision 2026-10-29, D105): Erdan 11's seven Invoker powers, left from a class
change to Hunter and saved as house rules, print on his legacy sheet although
the legacy power list shows no slot for them. Choices from a former class must
not stay active, so they stay dormant and silent here.

This is recovered generic behavior, not a Ranger exception. In the original
content, `ID_INTERNAL_GRANTS_RANGER` places
`requires="!ID_FMP_CLASS_FEATURE_1030"` on the Prime Shot/Running Attack
selector. Selecting Beast Mastery consequently makes a saved Prime Shot dormant;
switching away can restore it. Truly orphaned imported/custom occurrences whose
provider is absent remain recoverable under the existing compatibility policy.

### D044 — Equipment preserves exact holdings while adding an app-native slot projection

Equipment is an Inventory-first peer workspace whose Loadout control swaps its
left pane while retaining one focus-driven item-detail viewer. Shop is a peer
editor workspace whose Browse taxonomy also contains rituals, formulas, and
practices. Shop filtering is the memoized main-thread pipeline accepted in D062;
bounded pages prevent the editor from mounting the full 38,000-record profile
or 10,000-item catalog as one DOM table.

An inventory holding continues to own its exact ordered base/enchantment IDs,
quantity, legacy equipped quantity, overrides, legality, and nested item
choices. Optional app-native slot assignments identify both a stable slot and
the indexed physical copy within the holding. Multiple slot assignments may
refer to one copy for a two-handed item, while two identical rings use distinct
copy indices. Historical imports without assignments remain valid: their
legacy equipped count stays authoritative until the player makes the placement
explicit. Regenerated legacy export projects assignments back to
`equip-count`; exact modern slot identity is intentionally not invented in XML
that did not store it.

The wallet does not introduce a second wealth aggregate. The five legacy
denominations remain authoritative in inherited
`_PER_LEVEL_<N>_Carried Money` and `_PER_LEVEL_<N>_Stored Money` text strings.
Edits write only the current effective-level key. Purchases atomically add one
exact holding and spend carried funds before stored funds; sales remove one
copy and credit carried funds at the explicit legacy 20%, 50%, or 100% rate.

Terminal `+N` magic-item names are presentation families only when their
stripped name and compatibility fields match. Filtering always selects exact
variants first, and a family selector still commits the exact content ID.
Magic armor and weapon purchases require a compatible mundane base and retain
both IDs. Rituals, alchemical formulas, and martial practices remain exact
Ritual records distinguished by their authored `type`; ritual scrolls remain
separate quantity-bearing `Ritual Scroll` holdings, so owning a scroll never
makes its corresponding practice known. Spellbook alternates remain in Build.

This checkpoint does not claim complete native `IsValidLoot` or slot-pair
parity. Shield/implement equivalence, double-weapon secondary ends, dependent
hand/ring rebalancing, holy-symbol name storage, augments, package lot
reconciliation, automatic equipment, and custom-item editing require focused
follow-up from recovered paths rather than approximation in the UI. Item-owned
choices are no longer in this tail: Shop resolves them, including recursively
required choices on a selected candidate, before acquisition and stores their
exact occurrence tree for evaluation and legacy export.

A focused follow-up establishes that loadout eligibility accumulates every
authored slot-bearing classification on every definition in a holding. The two
fields, `Item Slot` and `Magic Item Type`, are independent evidence rather than
fallbacks. A magic holy symbol authored as both `Off-hand` and `Holy Symbol`
therefore remains eligible for hand placement and also appears in the dedicated
Holy symbol slot. This is the same metadata rule used by catalog slot facets and
does not infer eligibility from an item's display name.

Physical base-item classification takes precedence when those accumulated
classifications describe different aspects of a composed holding. An `Armor`
definition with authored `Armor Type: Shield` is a held shield and occupies only
Off hand. Its authored `Item Slot: Off-hand` corroborates that rule. A paired
magic shield definition may independently say `Arms Slot Item`/`Arms`, but that
is the enchantment's magic-item category and does not move the composed shield
from the hand to the Arms loadout slot. Ordinary non-shield `Armor` continues to
occupy Body. This rule uses domain fields across the holding and never searches
its display name for “shield.”

That same physical-identity precedence now governs item imagery. Loadout slot
icons are the canonical item-slot vocabulary for detail-card headers and
selection chips: notably Waist uses `SquareStar`, Head uses `HardHat`, Holy
symbol uses `Church`, rings use `Gem`, and Tattoo uses `Stamp`. A composed magic
shield therefore uses the Off-hand `Shield` icon even when its enchantment is
authored as an Arms Slot Item. Shared presentation code receives the physical
base definition explicitly; it does not infer a shield or belt from the display
name. Stale saved slot assignments are not displayed in a slot whose current
authored eligibility rejects the holding.

The same exact holding boundary is authoritative for item inspection. The
recovered builder presents a `CharacterLootItem` by rendering its base element
first and concatenating its enchantment element second. Accordingly, every
owned-item and loadout inspection resolves all ordered holding definition IDs
and uses the existing composed inventory name for the card title. Catalog
inspection remains a single-record view until the player chooses a compatible
base; that selection immediately uses the same composed detail path.

The modern weapon card projects those two records as one usable object rather
than exposing their storage boundary. Physical descriptors come from the base;
level, authored price denomination, rarity, enhancement, critical effect,
flavor, and magic rules come from the enchantment. Enhancement occupies its own
first descriptor line even when the title contains `+N`, matching the approved
scan order for composed and standalone magic weapons. Generic applicability
(`Weapon: Any`), item slot, and duplicative Full Text are omitted once a
concrete weapon base is present. Sources remain ordered and deduplicated in one
final footer. This is a presentation projection only: no synthetic content
record is stored, and purchase, evaluation, and export continue to preserve the
exact two IDs.

Ordinary slot-category magic items do not repeat their slot classification in
the header: authored labels such as `Neck Slot Item` collapse to `Item`, while
the level remains (`Item 6`). Their compact descriptor band places Enhancement
on its own first line, then Price, Slot, and Rarity on the second; authored
`Item Slot` is presented as `Slot`. Weapon and armor identity labels remain
`Weapon N` and `Armor N`. If a composed shield's enchantment carries the corpus'
distinct Arms classification, presentation follows the physical shield and
shows Off hand rather than Arms.

Unified composed weapon and armor cards remove the ordinary tinted detail
header's trailing margin. Their flavor band owns the entire
header-to-descriptor spacing, including the small asymmetric padding needed to
compensate the italic font's line box. This exception is scoped to unified
composed-item cards so it cannot alter power cards or ordinary detail-card
rhythm.

Composed magic armor follows the same projection boundary. The physical armor
or shield supplies armor bonus, check and speed modifiers, category, type,
slot, weight, icon, and source. The enchantment supplies level, enhancement,
price, rarity, flavor, properties, granted powers, and source. The approved
descriptor scan order is Enhancement; Armor bonus, Check, Speed; Category,
Type, Slot; then Price, Weight, Rarity. Generic armor applicability, duplicate
Full Text, and the two source-record headings are omitted after a concrete base
is chosen. Shields retain their physical Off hand identity even when the magic
definition belongs to the Arms item family.

### D045 — Global navigation names destinations, not character modes

The branded application header is the only global navigation surface. It
contains Characters, Compendium, and Settings; the former Build and Character
sheet entries were views of one selected character rather than durable global
destinations. The character library opens a character, and the character
builder exposes its own Character sheet action.

Settings groups browser-level concerns into Display, character-library backup
and restore, and Content. Theme preference defaults to the browser and operating
system through `prefers-color-scheme`; explicit Light and Dark overrides remain
browser-local. Characters is a compact library surface with Import and New
Character actions, and new characters open immediately with their name edited
later under Character details. A new character is held unsaved in memory
(`character-drafts.ts`) until its first change (a build edit, its name or a
portrait), so opening New character and closing it adds nothing to the
library (2026-10-18).

### D046 — Content browsing is contextual, not a global destination

The standalone Compendium was useful while query and entity-detail rendering
were being developed, but duplicated the tables and shared entity cards now
available in the character builder and Equipment workspace. Global navigation
therefore contains only Characters and Settings. The Compendium page, saved
queries, and entity-detail routes are removed; stale `#/compendium` hashes
canonicalize to `#/characters`.

The worker-backed query engine and shared entity-card renderer remain product
infrastructure. Builder choice tables and Equipment catalogs continue to use
them, so removing the global page does not narrow contextual content access.

### D047 — Builder page navigation is canonical hash state

The character editor stores page-like navigation in its bookmarkable hash. The
five workspace tabs are stable `tab` values; Build additionally owns `level`
and choice-section `section`, while Equipment owns only its section. Level-rail,
workspace-tab, choice-section, and Equipment-section activation push history.
An Overview checklist jump writes its final Build level/section as one entry.

Filters, inspected records, favorites, disclosures, form values, and character
commands remain component or character state and never enter browser history.
Back/Forward therefore restores navigation without undoing edits. Parsing drops
inapplicable parameters, invalid values fall back to the relevant default, and
post-evaluation section fallback canonicalizes with `replaceState`; identical
targets are ignored so synchronization cannot create duplicate entries. The
library, sheet, and settings hashes retain their existing identities.

### D048 — Production detail cards share one semantic power/item structure

Power and equipment details use the shared production `EntityCard` renderer in
builder, Equipment, and granted/theme contexts. A power header contains only its
action symbol and name on the left and authored usage, lower-case power type,
and level on the right; attack type remains a body descriptor. A missing or
blank Action Type renders no icon element or reserved space. Authored `No
Action` uses the Free Action symbol, and both values appear as **Free** in power
selection tables. Power Type, Power Usage, and Level are header-only. The exact
authored descriptor `Attack Type: Personal` displays as **Range: Personal**
because Personal describes the power's range, while the separate authored Power
Type (such as Attack or Utility) remains in the header. Other Attack Type values
retain their authored label, so Melee, Ranged, Close, Area, and custom
geometries are not reclassified. This is a display-only rule; imported
specifics remain unchanged. A read-only audit of the merged local corpus found
2,350 exact Personal values among 10,679 powers with Attack Type; their separate
Power Type values span Utility (1,826), Attack (268), Feature (16), Pact Boon
(4), and missing (236), confirming that Power Type is not an interchangeable
label. Header tone follows actual `Power Usage`
only—at-will green, encounter red, daily gray—so Utility is not a fourth usage
color. Power and item headers use the approved tinted treatment: the soft tone
is the background, normal text remains readable, and the full tone is retained
as border accent. Flavor precedes a text-only descriptor strip and
fixed-label-column rules rows. Source appears only on the top-level detail card.
A resolvable granted Power entity is an initially expanded nested card whose one
real power header is also its disclosure control; authored item `Power` prose is
not promoted into a synthetic power entity.

Recovered `PowerDisplay.BuildSpecificFields` explicitly emits Action Type plus
Attack Type, Target or Targets, and Attack. Its `standards` exclusions are power
type, power usage, class, level, keywords, action type, attack type, attack,
target, targets, and display. `CheckerSpecifics` does not sort everything else:
it walks those remaining visible fields in authored order and preserves
duplicate values. The production order adapts that evidence rather than
claiming literal legacy sorting: Requirement/Prerequisite and Trigger lead;
ordinary and Primary/Secondary/Tertiary Target, Attack, Hit, Miss, and Effect
clauses retain authored order as coherent combat phases; unknown/custom clauses
remain stable; Sustain and Aftereffect form the tail; and exact Special is last.

Item headers use user-facing type, level, and rarity rather than weapon/armor
subtype. Their monochrome Lucide icon is resolved from the finite imported-corpus
vocabulary: Sword for Weapon, Shirt for body Armor, Shield only for armor with
authored `Armor Type: Shield`, Backpack for Gear, the approved
slot/implement/consumable/reward icons for their exact families, and Sparkles for
Wondrous/Special/Any/blank fallback. Artifact or Dragonshard identity takes
precedence over another compatible type. The temporary card-proposal files are
visual evidence only and are not a production dependency.

### D049 — Evaluated-character caches are exact, versioned, and disposable

Rules evaluation remains authoritative and deterministic from the durable
character build plus its immutable content-profile revision. Product screens
may persist an evaluated snapshot only when its key includes the rules-cache
semantic version, exact pack ID and content digest, canonical projected input,
candidate-detail projection, replacement-detail projection, and power-output
mode. Any build, equipment, entitlement, profile, horizon, output, or engine
semantic change is therefore a cache miss rather than an incremental guess.

The cache lives in a separate bounded IndexedDB database and is never part of a
character record or backup. Missing, malformed, unreadable, or unwritable cache
state falls back to canonical worker evaluation; product correctness cannot
depend on derived storage. Only candidate-scoped product evaluations are
persisted. Exhaustive compatibility/reporting evaluations are intentionally
excluded because their complete candidate catalogs can be much larger.

Rules-worker initialization validates the requested manifest revision without
decoding the full pack. The first genuine cache miss loads the pack lazily, and
concurrent requests share that one load. An exact persistent hit can therefore
avoid both worker-side pack decoding and rules evaluation after a document
restart. This does not replace normal invalidation after edits and does not make
the imported legacy calculated cache authoritative.

### D050 — Character export is current-state and format-oriented

The compact character-card export disclosure offers exactly three destinations:
a versioned checksummed single-record `.4ecb` package, a regenerated `.dnd4e`
compatibility document, and the browser character-sheet print/PDF flow. The
`.4ecb` package reuses the native backup schema and restore validation rather
than introducing an unversioned raw-record format.

Every user-visible `.dnd4e` export represents current edited state and passes
the existing exact-profile evaluation and semantic re-import gates. Imported
source XML remains embedded inside the native record because regeneration uses
it to preserve unknown legacy fields, but the untouched original is no longer a
user export target. PDF remains browser print output rather than a stored or
server-generated artifact.

### D051 — Builder header is identity-first; level editing belongs to details

The builder header retains the character portrait and operational status, but
its identity treatment is deliberately simpler than D040. The portrait is
visually prominent relative to the adjacent text. Character name is a labeled,
directly editable text field backed by the existing `set-text` command,
optimistic save queue, and repository title synchronization. Its unfocused
resting state retains plain heading typography with no visible textbox border
or background; pointer hover supplies a subtle underline and keyboard focus
replaces it with a thicker accent-colored underline rather than a rectangular
outline. The name text and subtitle text begin at the same horizontal edge. The
subtitle is the available race, class, and effective-level number joined by
ordinary spaces only; it contains no labels, separators, placeholders, or XP.

The header no longer owns any level-changing control. Character details owns
the explicit 1–30 current-level selector and dispatches the same canonical
level-frame creation and `set-effective-level` commands previously used by the
header. The level rail remains navigation for viewing and authoring planned
levels, not a substitute for changing the playable character's effective
level. This supersedes only D040's header content and current-level-control
placement; its planning-horizon and level-rail decisions remain in force.

### D052 — Detail prose normalization is presentation-only

Imported descriptions and prose-like specifics remain byte-for-byte content
data; neither corpus compilation nor character import rewrites their whitespace
or inferred structure. The shared detail-card renderer normalizes presentation
at render time instead. It discards indentation at the start and end of each
source line, treats every non-empty source line as a paragraph boundary whether
or not blank lines intervene, and collapses repeated blank lines.

Recognizable authored headings and contiguous bulleted or numbered lines render
as semantic headings and lists. Ordinary prose paragraphs receive one uniform
CSS first-line indent after source indentation is removed; headings and list
items remain unindented. Text remains React text content rather than interpreted
HTML. Power/item rule rows and tabular or otherwise genuinely preformatted
specifics retain their established `preserve-lines` path.

### D053 — Loadout is two ordered icon stacks with rules-backed implement visibility

The Equipment Loadout pane presents two equal columns. The left column follows
body position from head to feet: Head, Neck, Body, Arms, Hands, Waist, and Feet.
The right column starts with Main hand and Off hand, then Holy symbol, Ki focus,
Ring 1, Ring 2, and Tattoo. Each slot is one compact horizontal row containing
its monochrome icon and name beside the select control. Loadout does not carry
per-slot Shop buttons; purchasing remains available through the existing Shop
tab and its ordinary filters. This presentation decision supersedes the earlier
loadout shop-shortcut checkpoint without changing the Shop workspace itself.
Each stack sizes its own icon-and-label track to that stack's longest label, then
uses a compact consistent gap before a dropdown track that shrinks with available
space and caps at `18rem`. The two stacks collapse to one responsive column at
`48rem` while retaining their independent alignment.

The installed Lucide 1.39.0 set determines the exact glyphs. The ordered left
column uses HardHat, Medal, Shirt, BicepsFlexed, Hand, SquareStar, and Footprints;
the ordered right column uses Sword, Shield, Church, Focus, Gem, Gem, and Stamp.
Lucide supplies no Helmet, Belt, Pants, or standalone Latin-cross/crucifix
alternative. HardHat is therefore the closest head-protection glyph, the product
owner selected the existing SquareStar glyph for Waist instead of a custom belt
glyph, Church replaces the plus-like Cross for an unambiguous Christian
association, and the existing Stamp glyph represents Tattoo.

Holy symbol and Ki focus are shown only when the current evaluator result
contains, respectively, the exact active definition IDs
`ID_INTERNAL_PROFICIENCY_IMPLEMENT_PROFICIENCY_(HOLY_SYMBOL)` and
`ID_INTERNAL_PROFICIENCY_IMPLEMENT_PROFICIENCY_(KI_FOCUSES)`. Names, aliases,
partial IDs, and case-folded matches do not grant visibility. Companion,
Familiar, and Mount remain appended to the right column only when owned
inventory has matching authored slot metadata; all three use PawPrint.

Every committed non-empty Loadout selection updates the shared equipment detail
viewer to that holding's resolved item definition. Focusing a populated native
select likewise restores its currently equipped item to the viewer, so keyboard
and pointer users can recover context without changing equipment. Native select
popup highlighting is intentionally not treated as inspection: browsers and
platform controls do not expose transient, not-yet-committed option highlights
with portable event semantics, and a popup can be cancelled. Loadout therefore
uses reliable `focus` and committed `change` behavior only; it does not add an
`input` or key-event preview and does not replace the native select with a custom
combobox.

### D054 — Sheet/play foundation precedes phone adaptation; comprehensive accessibility certification follows 1.0

**Status:** superseded by D064 for milestone ownership and by D063 for
accessibility scope. The architectural requirement that desktop/tablet Play
settle before phone adaptation remains accepted.

**Date:** 2026-09-18

M5.5 closes the builder, library, and complete Equipment workspace through the
product-owner feedback loop. Inventory, Shop, and Rituals & Practices require the
same focused workflow refinement already applied to Loadout; unavailable-option
browsing and item-owned choices also require approved homes before closure.

This decision originally assigned both screen modes to M5.6. D064 now splits
them: M5.6 owns the authoritative read-only desktop/tablet **View**, and M5.8
owns the character-sheet-shaped desktop/tablet **Play** interface plus its
separately persisted, versioned `PlayState`, deterministic commands,
provenance, history, and undo. Print remains its own page-oriented rendering.
M6 depends on M5.8 and consumes that settled state and interaction vocabulary in
a purpose-built, task-oriented phone surface; it does not compress the desktop
Play sheet to phone width.

There is no formal keyboard-only, screen-reader, zoom/reflow, touch-target, or
cross-client certification matrix at any point; D063 supersedes that part of
this decision. Continuous semantic structure, labels, focus behavior, ordinary
keyboard operation, contrast, reduced motion, responsive sizing, and automated
regression tests remain required. M9 retains a lightweight best-effort browser
workflow check plus print, security, data-migration, and performance hardening.

### D055 — Inventory foregrounds holdings and total funds without flattening legacy state

**Status:** accepted

**Date:** 2026-09-18

Inventory presents one compact total-funds summary in its normal state. Stable
AD/PP/GP/SP/CP stat cells include zero values rather than collapsing the balance
into variable-length prose. Editing reveals the authoritative carried and stored
CP/SP/GP/PP/AD values plus a read-only normalized total. This is presentation
only: inherited per-level
`Carried Money` and `Stored Money` strings remain separate, purchases still spend
carried before stored, and sales still credit carried funds.

The summary's Quick adjust field accepts exactly one signed or unsigned integer
amount in CP, SP, GP, PP, or AD, case-insensitively and with optional whitespace.
Unsigned input is positive. A positive delta credits carried funds; a negative
delta deducts carried first and stored second, matching purchase order. Parsing,
safe-integer checks, insufficient-funds rejection, and wallet arithmetic complete
before one batch writes canonical current-level carried and stored text strings,
so partial or stale denomination callbacks cannot expose an intermediate wallet.
Successful adjustments announce through the live region and briefly emphasize
only denomination cells whose displayed totals changed; failures retain and
focus the input, announce the error, and use a non-layout-shifting error flash.
Both effects respect reduced-motion preferences.

(Superseded by D086: the preference is removed and nothing re-mints a wallet.)
The browser-persisted **Keep large amounts in gold** display preference caps
automatic normalization at GP for Quick adjust, purchases, sales, and compact
totals. It does not prohibit PP or AD: explicitly entered larger coins remain
exact wallet denominations while affordable, and only a spend that must break
one converts its change to GP. This changes neither copper-equivalent wealth nor
the carried-first/stored-second transaction order, and legacy export continues
to serialize the resulting exact denomination records.

Each holding is one stable row with its canonical physical-item icon, name,
compact icon-mounted equipped marker, quantity stepper, and trailing actions. A
single equipped copy uses a check rather than redundant visible prose; multiple
copies retain a compact exact equipped/owned ratio, and a question marker plus
accessible text keeps historical unknown-slot counts unresolved and perceivable.
Sell is an icon-triggered menu that shows 20%, 50%, and 100% choices with actual
one-copy proceeds. All three use the largest denomination that exactly expresses
the 20% baseline, allowing exact decimals for the other rates only when needed,
so their values remain directly comparable. Unpriced holdings cannot be sold
but remain removable without proceeds through an in-place two-click destructive
action. The first click arms the button and the second removes the holding;
outside interaction or Escape disarms it.
Only one sale menu is open at a time; outside pointer interaction and Escape
dismiss it, and Escape or a completed sale restores focus to its trigger.

Double-clicking a holding is a shortcut into the existing Loadout resolution
and command path, not a second equipment algorithm. An assigned holding removes
all of its exact assignments. An unassigned holding chooses the first compatible
open slot in current visible Loadout order, or the required Main hand/Off hand
bundle for a two-handed item. Only when no compatible slot is open may it target
the first occupied compatible slot. That reversible displacement happens
immediately and does not receive a destructive-action confirmation.
Holdings with unresolved legacy equipped counts and no deterministic inferred
slots remain unchanged and direct the player to Loadout.

Quantity reduction and sale retain equipped copies ahead of unequipped copies.
When an equipped copy must be removed, the reversible unequip happens
immediately, and known slot assignments are reindexed to the remaining
contiguous copy identities. Quantity
updates replace the holding in place instead of moving its row, and zero-quantity
holdings are removed rather than retained invisibly.

### D056 — Inventory categories describe item roles without changing holdings

**Status:** accepted

**Date:** 2026-09-19

Inventory uses the same presentation-only physical-role taxonomy as modern
Shop Browse, in display order: Adventuring gear, Ammunition, Armor & shields,
Companion, familiar & mount, Consumables, Implements, Special items, Weapons,
Wondrous items, Worn items, and Miscellaneous. Shop-only enchantment acquisition
categories project to their resulting physical role. Ordinary reusable Gear is
Adventuring gear; mechanically active carried magic such as onyx figurines is
Wondrous items. Ritual Scroll holdings remain Consumables; learned rituals are
not holdings.

The classifier reads every resolved component and repeated authored specific,
never display names, flavor, or descriptive prose. Consumables and Ammunition
take precedence over equipment roles. A composed physical base then preserves
its physical identity; the remaining categories follow authored Browse-role
evidence. Missing, custom, or ambiguous content falls back to Miscellaneous and
remains visible. Grouping never changes
holding IDs, equipped assignments, choices, durable order, rules behavior, or
legacy export topology.

Sections omit empty categories and count holding rows rather than owned copies.
All populated categories initially expand except Miscellaneous; the current
editor component retains later expansion choices. Semantic toggle buttons and
ordinary table structure provide the interaction without making collapse state
part of the character document.

### D057 — Equipment is Inventory-first; Shop is a peer workspace

**Status:** accepted

**Date:** 2026-09-19

Equipment opens directly on Inventory and does not add a second tab bar inside
the character editor. Its route-backed Loadout control swaps only the main pane
between Inventory and the existing rules-backed slot projection; the shared
item detail viewer remains fixed in the right pane. Shop is a peer top-level
character-editor workspace. Its ordinary Browse control exposes the modern
role-based item taxonomy alongside rituals, alchemical formulas, and martial
practices; ritual scrolls appear with other Consumables. This presentation
change does not merge learnable-record Known state, quantity-bearing holdings,
or exact content-ID semantics.

Canonical navigation represents Equipment, its optional Loadout pane,
Shop, and the active Shop category. Existing Equipment deep links remain
compatible: Inventory maps to Equipment, Loadout maps to Equipment with the
Loadout pane visible, Shop maps to Shop/Items, and Rituals & Practices maps to
Shop/Rituals. Pane switches update the route, and browser Back/Forward therefore
restores the same visible state rather than retaining component-only navigation.

### D058 — Shop uses a derived acquisition view over exact holding topology

**Status:** accepted

**Date:** 2026-09-21

Shop presents a modern role-based Browse taxonomy with the original builder's
categories available only as an advanced filter. Rituals, alchemical formulas,
and martial practices share this catalog and its Buy/Give actions; ritual
scrolls remain quantity-bearing Consumables. Slot, subtype, affordability,
proficiency, known state, sorting, and magic-item family folding are presentation
projections over exact content records and never replace their stable IDs.

Enchantments are inspected independently and choose a compatible physical item
only at acquisition time. Compatibility is derived from authored type,
compatibility, and minimum-enhancement fields rather than display-name guesses.
Weapon, armor, and shield enchantments compose with an exact compatible physical
record. A standard magic implement retains the legacy standalone `[Magic Item]`
shape; a superior implement retains `[Superior Implement, Magic Item]` in that
order. The UI may interpret both as one semantic implement/enchantment pair, but
that interpretation is derived and is not a second persisted model. Imported,
unknown, custom, or ambiguous element sequences remain exact and recoverable.

Buy and Give are separate commands over the same exact item choice. Give spends
zero currency. `_CannotBeBought` and missing-price records retain a disabled Buy
control with an explanatory tooltip but remain eligible for Give. Proficiency is
a filter and visual cue, never an acquisition gate. A compatible-item chooser is
independent of the descriptive detail card; a single eligible choice bypasses
the chooser. Enchantment aliases remove carrier words only for Shop display and
search, while canonical names and IDs remain authoritative.

### D059 — Builder status counts and Diagnostics share one issue projection

**Status:** accepted

**Date:** 2026-09-22

The builder header remains a compact status surface: it shows only nonzero
icon-and-count indicators, with accessible labels and concise tooltips. Detailed
explanations and repair actions belong to the Diagnostics workspace; house
rules, which may be entirely legitimate table choices rather than problems,
have their own House rules workspace opened from the house-rule badge.

Unresolved required choices, evaluator warnings, evaluator errors, and explicit
house rules are four separate categories. A required-choice diagnostic appears
only as unresolved; an explicitly house-ruled occurrence appears only as a house
rule and is not promoted to a warning or error merely because it is
rules-ineligible. Actual evaluator limitations remain warnings or errors
according to their engine severity. Ability-score incompleteness and
out-of-bounds completed point buys follow the same unresolved and house-rule
split.

One deduplicated structured issue projection supplies both the status counts and
the Diagnostics lists. Diagnostics explains the issue and its mechanical or
legality effect, and links back to the exact builder choice or ability-score
surface when that target is known. This prevents a header count from disagreeing
with the detailed issues intended to explain it.

### D060 — Shared CSS primitives own cross-workspace visual contracts

**Status:** accepted

**Date:** 2026-09-23

Cross-workspace heading roles, collapsible table-section rows, item icons,
dialog shells, and primary/icon button anatomy are named shared primitives.
Feature styles retain only their deliberate surface-specific differences, such
as Shop density, Inventory equipped state, or the branded portrait-dialog
header. Detail cards likewise expose named header, subheading, flavor,
descriptor, and rules anatomy; tone and composition variants adjust that
anatomy through variables rather than repeating structural spacing rules.

`apps/web/src/styles/primitives.css` loads before the existing surface
stylesheet so feature rules can continue to specialize primitives without
increasing specificity. Tests that inspect CSS concatenate the stylesheets in
runtime order. Chromium computed-style checks lock the shared heading roles and
detail-card rhythm in addition to the existing structural tests. Refactoring a
shared primitive therefore requires both component-contract verification and
visual comparison across the representative responsive/theme matrix.

### D061 — IndexedDB listings use transactional metadata sidecars

**Status:** accepted

**Date:** 2026-09-23

Schema 5 adds `characterMetadata`, `characterPortraits`, and
`contentPackMetadata` sidecar stores. Text/numeric metadata remains separate
from the domain-validated rendered thumbnail (bounded to 5 MiB); the retained
portrait source, accepted up to 20 MiB, remains only in the authoritative
character record. The stores are backfilled while upgrading schema generations
1–4. A schema-5 database whose content-pack projection is incomplete from an
interrupted development build repairs missing and orphaned rows from the
authoritative pack store. Healthy listings compare keys without cloning encoded
pack values. Historical character, pack, settings, and migration-journal stores
remain untouched and authoritative. Every later payload mutation updates or
removes its projections in the same IndexedDB transaction, including backup
restore, trash/restore, purge, lazy character migration, pack install, and pack
removal.

Public content installation continues to decode and validate untrusted objects
or bytes. A separate internal package subpath can produce a storage artifact
only by decoding and validating the exact encoded bytes that artifact contains;
forged artifacts are rejected at runtime. Imported, advertised, and newly
generated legacy packs therefore cannot pair a valid decoded object with
corrupt or mismatched stored bytes. Digest collision checks and atomic payload/
metadata writes still occur at the storage seam. Exact evaluation promise
caching belongs only to the application runtime, whose 32-entry bound now
refreshes recency on hits; the editor no longer maintains a second cache.

### D062 — Shop keeps its main-thread filtering; the unused general query worker is retired

**Status:** accepted

**Date:** 2026-09-23

Functional refactor Stage 4 was scoped to decide whether Shop should adopt the
general query-engine worker (D017) or a new Shop-specific index. Reading
`ShopWorkspace.tsx`'s filtering pipeline (category → advanced filters → search
→ slot/subtype → family grouping → sort) found only linear per-record work,
each stage memoized on its real dependencies; `entities`/`byId` are loaded
once per character session rather than reconstructed per render. No
exponential/geometric complexity or unnecessary reload was found, so no new
indexing architecture is adopted and Shop's existing main-thread approach is
kept as-is.

The audited general query worker (`query.worker.ts`, `QueryWorkerClient`, and
`AppContentRuntime.getQueryClient`) had zero production callers — Shop never
adopted it after its M2 introduction (D017) — yet it was still built, shipped
(~58 KB / ~17 KB gzip), and precached by the service worker. That dead code
path is removed from the web app. `packages/query-engine` itself, its typed
AST, and `scripts/benchmark-query.ts`'s budgets/evidence (still exercised by
`scripts/check.sh`) are unaffected; this decision only retires the unused
browser worker wiring around it. A future feature that needs full-text/facet
query over the compendium can still build a new worker client against the
existing package.

### D063 — No formal accessibility-certification or cross-client support-matrix program

**Status:** accepted

**Date:** 2026-09-23

**Supersedes:** the certification scope of D054 and M10 as originally written
in `roadmap.md`.

This project's actual audience is the product owner and a small group of
hobbyist players who mostly interact with the product owner directly — not a
public commercial release with compliance obligations. The roadmap previously
carried a dedicated post-1.0 milestone (M10) for formal accessibility
certification (end-to-end keyboard-only audits, screen-reader testing against
a documented browser/assistive-technology matrix, 200% zoom/reflow across
desktop/tablet/phone, and a public accessibility statement), plus matching
formal-support-matrix, release-signing, and relay-abuse-control-runbook
deliverables in M9, and public-relay-operator documentation in M7. That level
of ceremony matches a vendor with compliance or support obligations to
strangers, not this project.

M10 is removed from the roadmap. Continuous structural safeguards continue
unchanged: semantic structure, labeled controls, ordinary keyboard operation,
contrast, reduced motion, and responsive sizing remain required throughout
implementation, exactly as before. What changes is that there is no dedicated
certification pass, formal matrix, or public statement layered on top of that
baseline — real accessibility or cross-browser complaints from actual users
are fixed as ordinary bugs against the continuous baseline, at whatever
priority the product owner judges appropriate, not staged into a compliance
program.

M9 keeps a security review, data-migration reliability, a lightweight
best-effort check in whatever browsers the actual users run, and player-facing
documentation (install, import, backup/recovery, known limitations). It drops
release signing, a published support matrix, formal self-hoster/integration
documentation, and a relay abuse-control runbook as separate deliverables.

M7's linked-session/device-handoff feature is kept — it's genuinely useful for
running a session with the product owner's own table — but its scope stops at
working reliably for that group. Public-relay-operator documentation, abuse
controls, and a self-hosted configuration guide for third parties are dropped;
if someone outside the group ever wants to operate this themselves, that is a
new, separately scoped ask, not something built speculatively now.

### D064 — View parity, invited beta, and local Play are separate milestones

**Status:** accepted

**Date:** 2026-09-28

The post-M5.5 sequence is split around a clear compatibility boundary. M5.6 is
only the refined, authoritative browser View sheet. Its goal is to bring the web
application mostly to original Character Builder parity through a complete,
approved read-only character reference; it does not create mutable table state.

M5.7 performs final cleanup of the parity UI and prepares an easily hostable
invited beta for the product owner's D&D group. The production image,
unprivileged static server, runtime-configuration path, health endpoint,
offline PWA, and proprietary-content separation already exist; M5.7 packages,
documents, and rehearses that foundation for a small known group. It does not
move browser-owned characters into a server, add accounts or a relay, or claim
the later M9 browser/visual-print, security, migration, representative-device,
and release-performance hardening.

M5.8 owns everything formerly assigned to the Play portion of M5.6: the
desktop/tablet Play sheet; separately persisted, versioned `PlayState`;
deterministic play commands, history, provenance, and undo; mutable HP and
resources; power use and rest/recharge; structured effects; persistence and
mode switching; and explicit reconciliation with durable character changes.
This capability is explicitly beyond legacy-builder parity. M6 may begin its
phone adaptation only after M5.8 establishes and verifies the shared play-state
and command vocabulary.

### D065 — Settings favors ordinary jobs; ability alternatives are presentation choices

**Status:** accepted

**Date:** 2026-09-28

Settings presents three ordinary browser-level jobs directly: **Display**,
**Backups & storage**, and **Game content**. The default Game content surface
shows readiness, content in use, host-provided content, browser-added content,
and the ordinary add/review/use flow. Pack identities, digests, ordered
composition, collision IDs, raw rules-XML import, directory discovery, and
quota diagnostics remain available under a collapsed **Advanced content
management** disclosure. This changes presentation and terminology, not the
content-profile, exact-revision, or browser-local storage contracts.

Power-card presentation may resolve an authored list of alternative abilities
to the character's highest corresponding ability modifier. This browser-local
Display preference is enabled by default and can be disabled to retain the
authored alternatives. Equal modifiers prefer the higher underlying score,
then abilities marked as key abilities in the class record's authored order,
then the power's authored order. Resolution occurs only when every listed
modifier is available; otherwise the prose remains unchanged. The same
character-aware formatter supplies in-app power detail cards, the browser View,
and print without changing content, character selections, attack calculations,
or serialized data.

### D066 — Power weapon variants use selection plus comparison, not duplicated cards

**Status:** accepted

**Date:** 2026-09-29

Interactive power details show one compatible weapon variant at a time. They
default to the equipped main-hand variant, then another equipped variant, then
the first compatible owned variant. A compact selector and collapsed comparison
table retain every compatible evaluated variant, with equipped main/off-hand
status and pairings visible. Selecting a variant changes presentation only; it
does not equip an item or mutate the character.

Two default-on browser Display preferences control interactive prose only. One
replaces a fully annotated ability phrase with its underlined signed value and
an identifying tooltip. The other replaces `[W]` expressions with the selected
variant's authoritative weapon dice. Browser View uses the same interaction.
Print keeps full ability wording and authored `[W]` prose because tooltips and a
single interactive selection do not survive on paper. (Amended 2026-11-27,
owner, `99a0707e`: with the "Show ability values compactly" setting on, the
default, sheet-model power text writes a named modifier as "CHA (4)" and a
half level as "½ level (5)" on every surface, print included, since the
abbreviation plus its value reads without a tooltip: "2d6 + CHA (4)", "CHA
(4)" alone, the authored operator kept, a sign only on a negative value
("INT (-1)"), an unresolved choice as "STR (3) or DEX (4)". Screen cards add
an underlined tooltip naming the ability; off keeps "your Charisma modifier
(+4)". `[W]` prose on print is unchanged.) Instead, one printed
power card lists each compatible owned weapon once near the bottom of its body.
Every table form orders equipped main hand first, then equipped off hand,
then other equipped weapons/implements, then inventory alternatives. Sorting
preserves the original order within each group and does not mutate the model.
Every printed weapon summary uses a compact table with a weapon column and
calculation cells containing `+bonus → expression`. Single attacks and
identical repeated calculations use a three-column table labeled Weapon,
Attack, and Damage for like-for-like alignment. Distinct
phases add numbered attack-column headers.
Weapon names use normal body weight rather than subsection-heading bold.
Table and cell text explicitly inherit the card body's dark ink color; row
tints do not change text color.
The table is anchored at the bottom of the available card body, with a minimum
section gap above it; rules remain in normal order above the table, and adaptive
card fitting continues to account for both rules and table height.
Soft alternating row backgrounds, without cell borders, make both forms
recognizable as tables without competing with the card border. Multiattack
headers use a slightly stronger tint. Columns size to their contents across the full
available width rather than reserving a fixed percentage for weapon names;
names wrap at word boundaries only when space requires it.
The word `damage`, equipment-state labels, and defenses already shown in the
attack bands are omitted. Damage types are not repeated in the table; authored
Hit rules and item descriptions supply that context. Cells wrap at the arrow
when needed. Table damage expressions omit spaces around `+` (for example
`2d10+5`), independently of body prose formatting. Collapse requires the same
resolved ability, numerical to-hit,
damage expression, and availability across phases. Defense, intrinsic-bonus,
and weapon-role labels alone do not split identical table values. Distinct
columns use Attack 1, Attack 2, etc.; the body attack
bands already identify abilities. A power with matching known to-hit values
across phases for every weapon, but differing
damage expressions, instead uses one shared Attacks column and Dmg 1/Dmg 2/etc.
columns. Ability labels remain in the body headers, even if the abilities differ
but the resulting bonuses match. A missing or ineligible phase
shows a dash. The equipped-first default supplies each attack header, using the
eligible equipped hand for a phase that explicitly requires it. Inventory
alternatives remain visible as hypothetical loadouts without equipping them.
Phase damage uses the same recovered parser and component rules as the
existing primary summary; the single primary cache remains the compatibility
export boundary. Unavailable companion values and unstructured legacy caches
do not acquire invented per-phase totals.
The print fallback preserves every ordered authored attack header and its Hit
block even when a cached export supplies only the primary calculation. Missing
secondary totals show a dash rather than removing the phase or reusing the
primary total. A generic Attack field following an explicit secondary-section
marker stays in that secondary section.
Secondary target cells are blank unless that phase supplies explicit target
metadata. General primary target wording is not automatically copied: a
secondary attack may be constrained to the same creature by the first Hit's
prose, and repeating `one creature` could imply a new choice. Adding phase-aware calculations requires a rules cache
revision bump: older derived evaluations must not pass the top-level shape
check and silently omit phase data. Version v4 invalidates the pre-phase v3
cache without modifying character builds or legacy snapshots.

### D067 — Build power cards preserve complete authored combat clauses

**Status:** superseded by D079 (2026-10-18): Build cards are the printed,
evaluated card with its weapon table.

**Date:** 2026-09-29

Build selection dialogs do not show weapon-specific calculations or a weapon
selector. Their purpose is comparing general power choices before committing to
one, so they retain authored formulas such as `2[W] + STR` and abbreviate named
abilities to `STR`, `CON`, `DEX`, `INT`, `WIS`, and `CHA` without substituting
character values.

Build power cards use one consistent aligned rules layout rather than a separate
colored Attack/Hit section. A Hit clause remains whole: damage and its associated
conditions, movement, or other effects are never split into separate summary
and rule rows. Multiattack cards replace long combined labels such as
`PRIMARY ATTACK` with compact numbered row labels such as `TARGET 1`,
`ATTACK 1`, `TARGET 2`, and `ATTACK 2`; they do not add separate phase rows.
An Attack, its adjacent Hit rows, and following Effect rows form one visual group
with a shared label column and no internal separators. A before-attack Effect is
unconditional setup and remains a separate row above that group.

A clearly damage-only Hit row is labeled `DAMAGE`, and its displayed formula
omits the redundant word “damage.” Typed damage, weapon alternatives, and level
scaling remain eligible. Any condition, movement, ongoing damage, target-based
clause, additional attack, or other rider keeps the authored `HIT` label and
complete prose; the presentation must prefer a false negative over hiding a
rule.

Internal descriptor, rule, and Source dividers use a deliberately lower-contrast
version of the shared border color. The card outline and header boundary remain
the stronger visual hierarchy. Undivided rows inside one combat group use half
the normal inter-row spacing while retaining the normal outer group padding, so
the sequence reads as one unit without crowding its neighboring blocks.

Requirement/Prerequisite and Trigger still lead. All other combat clauses retain
their authored order, including Effects before an Attack, Effects after a Hit,
and Effects that bridge primary and secondary phases. This relies on explicit
corpus timing and ordering rather than guessing from the generic `Effect` label.
D066 continues to govern calculated Equipment and browser View cards, where
weapon switching supports play rather than power selection.

### D068 — View and print use distinct layouts over a sanitized semantic sheet

**Status:** accepted

**Date:** 2026-09-30

Browser View and print are distinct presentations over one semantic sheet/card
model. View is a navigable desktop/tablet reference with an at-a-glance summary,
complete interactive cards, equipment, learned references, features, notes,
recovery guidance, and direct Build/print actions. The print action first shows
the actual print projection in an explicit in-app preview, then invokes the
browser print/save dialog from that preview; native print UI is not treated as a
reliable preview surface. Print remains page-oriented: compact statistics use
purpose-built panels, narrative data is either placed in bounded readable note
panels or represented by a compact index, and the fixed physical-card grid
remains separate. Print inclusion preferences never hide the corresponding
browser View reference. D069 defines the physical-card projection in detail.

The semantic model owns content classification and card sanitation rather than
either renderer. Post-overlay power fields pass the canonical user-facing-field
predicate; machine labels, identifiers, and presentation metadata do not reach
cards. Repeated authored clauses retain ordinal order. Supported flavor and
printable prerequisites are first-class card data. Rituals, alchemical formulas,
and martial practices are learned references rather than physical equipment;
Ritual Scroll remains an item. Missing/custom inventory stays recoverable and
visible. Legacy paragraphs normalize into safe plain-text structure. Legacy
tables preserve rows/cells as semantic React tables, including tab-delimited
rows wrapped in a table tag and HTML tr/th/td forms; surrounding prose remains
in order. Corpus attributes are never copied and cell contents remain escaped
text. Arbitrary imported markup is never injected as HTML. Malformed or
unrecognized structures retain the conservative plain-text fallback.

This separation allows View hierarchy and print pagination to evolve without
forking rules calculations or character data. A legacy cache without matching
content may identify a generic Ritual but cannot reliably recover whether it was
an alchemical formula or martial practice; the model keeps that limitation
explicit instead of guessing.

### D069 — Physical print cards use a fixed legacy-derived projection

**Status:** accepted

**Date:** 2026-09-30

The physical power/item cards are a separate, minimal projection from browser
View cards. The supplied Hu and Fei Zhu PDFs and recovered
`CharacterSheetViewer` implementation establish a fixed 233 by 321 device-pixel
card contract, three cards across by three cards down, with text reduced or
trimmed inside the boundary. Web print therefore chunks selected cards into
explicit nine-card pages and uses a fixed 233:321 aspect at paper-specific
physical dimensions. Content must never increase a card's height.

Power cards project the title, optional regular-weight keywords band with a key
icon as the first subheader row, action/range icon band, compact
attack/defense/target band when applicable, authored rules clauses in order,
calculated compatible-weapon lines, a populated-only Additional effects section, and the
usage-first type bar defined by D071. Attackless utility powers do not receive
invented attack values. Item cards use their own legacy-derived stat grid,
properties/power region, and compact footer. Flavor text, source citations,
verbose full text already represented by structured fields, internal
identifiers, and other presentation-only metadata do not appear on physical
cards. The interactive browser cards remain free to expose richer context and
weapon switching.
Keywords retain their softer background (12% card color versus 20% for
action/attack). Internal subheader dividers use 35% card color mixed with white;
the bottom divider retains the full card color. Long titles wrap at their
preferred title size, consuming space within the fixed card rather than
clipping text or moving the utility frequency badge, which remains anchored at
the top right. Body fitting and the existing readable floor still apply.
Composed-item cards merge the ordered public fields of every inventory element,
so a magic weapon or armor card keeps the base item's physical statistics as
well as its enchantment's enhancement, level, critical, properties, and powers.

Within a power card, action labels omit the redundant word `Action`. Authored
Sustain action fields add a second line in that cell with a `step-forward` icon
and the action type, without removing the full Sustain clause from the body.
Both compact
combat bands use an icon-left layout: action plus range on the first row, then
the per-attack formula, calculated total/defense, and wrapping target defined by
D070. Target text must be complete even when the row becomes taller; the fixed
card body yields space rather than truncating the target. Action symbols are
optically centered; Opportunity Action shares the reaction symbol because it is
a triggered response rather than a standard action. The title bar has no
paper-used checkbox: physical-card state is left to table practices such as
flipping or turning a card. Spacing follows authored rule structure rather than
every row uniformly: Hit, Miss, and associated Effect clauses remain a tight
attack-resolution group, and Trigger stays tight with its Effect; Special,
Sustain, prerequisites, requirements, and other independent clauses begin a
visibly separated section. Compact cards reduce that section gap and condensed
cards remove it before sacrificing text or fixed card geometry.

Character-view and printed rules select current-level text only for the
level-scaling grammars confirmed in the corpus: newline `Level N:` alternatives,
inline `Increase damage to ... at Nth level` clauses, and Dragon Breath-style
`Increase to +N bonus and ... damage at Nth level` chains. The highest threshold
not exceeding the character level applies. A damage tier replaces only the
damage phrase so that conditions and movement in the same Hit clause survive.
Repeated complete ability/bonus/defense alternatives are candidates for the
existing modifier, raw-score, class-key-order, then authored-order selection;
the selected clause remains otherwise verbatim. Unrecognized prose is
not rewritten; this boundary prevents a density optimization from silently
changing a power's meaning.

The pre-card pages likewise use bounded, named panels rather than a generic
multi-column dump: a character dashboard followed by indexes and note/portrait
panels. This is a print compatibility boundary, not a requirement that browser
View imitate the legacy sheet visually.

### D070 — Printed attacks pair authored formulas with unambiguous totals

**Status:** accepted

**Date:** 2026-09-30

Each authored attack phase is a first-class evaluated value rather than a
single power-wide attack cache. The rules engine preserves its ordinal, resolved
ability, intrinsic power bonus, defense, target, final attack bonus, and the
components that produced that bonus. Multiattack powers therefore calculate
each phase independently; an explicit power ability choice applies only to a
phase that actually offers that ability or names `Primary ability`. Generic
`Primary ability` resolves like native `CalcStatVsDefense`: `HighestAbility`,
the highest of all six scores with earlier scores winning ties, whatever the
class's key abilities are (amended 2026-10-28 by owner decision; it first
used the selected class's authored key-ability order).

Each phase also retains its own ordered Hit clause, level-relevant damage
expression and type (including compound types), damage component provenance,
and explicit main/off-hand role. Repeated whitespace-prefixed Hit fields bind
to their surrounding attack ordinal. Secondary attack-type overrides drive
their own contextual contributions. The first damage clause supplies the
immediate type; ongoing and other rider damage remains in authored prose.
Equipped hand restrictions affect the phase's table-cell eligibility while
owned inventory alternatives remain available for comparison. Companion
attack/damage stays explicitly unsupported until its stat block is modeled.

The physical card renders one compact band per phase:
`⚔ +12 · STR+2 vs AC | target`. The calculated total leads, while a centered
dot separates the authored formula and preserves an intrinsic power bonus
without confusing it with the total. Multiattack bands have no ordinal prefixes:
their top-to-bottom order identifies each phase, while weapon-table columns
retain their numbered labels. The same cell
uses a default-on browser Display preference, “Show equipped weapon to-hit bonus
in attack headers.” Disabling it removes the equipped total and center-dot
prefix, leaving the abbreviated authored formula and defense (for example
`STR+2 vs Ref`). Weapon-table calculations and interactive cards do not change.
The preference is browser-local and persistent; intrinsic power bonuses remain
visible because they are part of the power, not the equipped weapon. The cell
abbreviates only the long defense names `Fortitude` and `Reflex` to `Fort` and
`Ref`; underlying calculations and authored rules text retain the full names.
The action/range and primary attack/target rows share a first-column split sized
to the wider intrinsic action or attack cell at each fitted font size. Reset the
shared width before refitting to avoid retaining a stale larger split.
The combined attack cell uses that shared width and the target receives the
remaining width, wrapping vertically when needed. The action/range and first
attack bands remain visually contiguous;
Requirement, trigger, and other unconditional setup follow the first attack
band but precede Hit. Hit and following phase-bound effects remain directly
below their attack band, preserving scan order and avoiding detached
damage/effect summaries.

Authoritative evaluations project the structured attacks through the shared
sheet model. Legacy snapshots also expose their cached weapon attack stat and
total as presentation variants so a known `DEX`, `WIS`, and similar value is not
degraded to an `ABILITY` placeholder. Unsupported legacy multi-phase caches
remain recoverable as authored prose rather than inventing independent totals.

### D071 — Printed power identity prioritizes usage over Utility classification

**Status:** accepted

**Date:** 2026-10-01

At-Will, Encounter, and Daily are the mechanically important identities players
scan for during play, while Utility is an additional power classification rather
than a fourth usage frequency. Printed power cards therefore use usage for their
default border and header color: green for At-Will, red for Encounter, and gray
for Daily. Non-Utility title and bottom bars use the same solid usage color with
white text. A Utility card keeps its usage color everywhere except the bottom
type bar, which is always Utility blue and reads forms such as `AT-WILL UTILITY
POWER`; the numeric power level, when present, is right-aligned in the same bar.
The three-checkbox frequency matrix is omitted.
Utility titles additionally show a fixed-size rounded W/E/D badge at the right,
using green/red/gray for At-Will/Encounter/Daily with bold white letters and a
white outline. It is independent of the blue Utility preference; long titles
yield space to the badge. Monochrome uses a white badge with dark text and border.
Full usage wording remains in the footer, and title badges do not shrink with
body fitting. This applies to printed utility power cards, not non-utility powers.
The separate class/level/source footer is removed because class origin is not
needed during play, keywords already carry Arcane, Divine, Martial, and similar
descriptors, and physical cards do not need source citations.

Utility classification comes only from the authored `Power Type: Utility`
metadata. An attackless power is not inferred to be Utility: feature/rules-item
powers such as Divine Challenge and Divine Sanction, and delegated attacks such
as Opportunity Attack, retain their authored non-Utility identity and simply
omit a calculated attack band when none exists.

An off-by-default browser Display preference may reproduce the original
builder's all-blue Utility card style for users who prefer that visual
convention. It changes the Utility card's title, borders, dividers, and tinted
bands from the usage color to Utility blue; the already-blue bottom bar remains
unchanged and continues to name the actual At-Will, Encounter, or Daily
frequency. Monochrome print overrides both color treatments.

**Superseded (2026-10-16, corrected 2026-10-17):** The preference is removed and
the all-blue Utility card is now the only behavior: the whole card uses Utility
blue, and the top-right usage badge (green / red / gray) carries At-Will,
Encounter, or Daily.

**Feature cards (2026-10-17):** A power carrying an authored Rules Item (for
example Divine Sanction, `Power Type: Feature`) is a rules reference, not a usable
power, even when its data says `Power Usage: At-Will`. Its printed card uses
plum (`#5e3a78`, distinct from every usage and item color) and the type bar reads **Feature**;
feature cards sort before at-will cards. Power and item cards omit an empty
action band or subheading instead of reserving a blank line.

### D072 — Keep Lucide after small-size icon evaluation

Status: accepted (supersedes the brief Nerd Fonts integration). Date: 2026-10-01.

The product owner rejected the selected Nerd Fonts `nf-fa-dice_d20` glyph as
too detailed for the small printed attack-header space. Revert the local font
subset, loading/print-readiness paths, font-generation tooling and notices;
retain Lucide as the icon source. After evaluating `dice-5` as well, the product
owner chose `dices` for the attack-roll field.
All earlier power-card presentation changes remain intact.

### D073 — Item cards retain item identity with structured, wrapping rules

Status: accepted. Date: 2026-10-01.

Bring printed items into the fixed-size power-card presentation language without
assigning an overall power frequency to an item that may have several powers.
Keep orange item identity, add the existing shop/equipment category icon to the
title, and reuse its canonical category mapping. The sheet model exposes neutral
item/base-type metadata; icon selection remains a web presentation concern.

Combat values use item-specific rows: melee Proficiency / Damage / Critical;
ranged-capable Range / Proficiency / Damage / Critical on one wrapping row; implement
Critical; armor/shield AC bonus then nonzero penalties. Omit absent values and
empty rows. Enhancement is never a subheader stat (revised 2026-10-16): a bare
`+N` only repeats the item name and is omitted, while `+N <what it modifies>`
(e.g. `+2 AC`, `+2 Fortitude, Reflex, and Will`) leads the card body verbatim
before powers and properties. Use
dot-separated values in softly tinted rows without boxed cells.
Retain the earlier bold uppercase stat-label styling, per visual feedback.
Noncombat enums become compact metadata prose on the footer's left; slot,
weight, and price share its right with dot separators. Only worn items show
slots; held weapons and implements do not. A Critical entry with a rider or
conditional wording is freeform:
keep its entire value as a labeled Critical line in the body and omit it from
the subheader. Prices remain in the footer, including silver/copper denominations.
Activated rules and freeform properties live in the body. Unknown fields are
preserved there until their semantics are established, not classified by guessing
from a short value. Weapon keyword `Properties` occupy a wrapping
regular stat-subheader row below the numeric stats, with the same background,
labels, values and spacing. Its final bottom divider is omitted; stat-only
subheaders keep their bottom boundary. General paragraph-style `Property`
entries remain in the body; these are distinct authored field types, not aliases.
Compact weapon Properties may omit numeric qualifiers present in the weapon's
authored Full Text Properties block (for example Gouge's Brutal 1). A shared
content helper restores an unambiguous exact property-heading value for item
details, sheet cards and power weapon metadata. Explicit compact values win;
ambiguous or missing evidence stays unchanged. Never infer from descriptive
prose outside the Properties block or mutate the stored corpus.
Recognized usage/action prefixes
become per-power headings; unfamiliar prose is never rewritten speculatively.
Item power metadata may be authored in either the field label or the value.
Recognize both, including No Action and consumables. Following visual feedback,
item-power headings now place action and canonical usage together with a single
bullet separator, rather than pushing usage to the right edge. Color the whole
inset header with established light power-subheading colors (`#aaddaa`,
`#ddbbbb`, `#d3d3d3`) for At-Will/Encounter/Daily with dark text, matching
the native LinerAtWill/LinerEncounter/LinerDaily palette rather than diluted mixes or
dark title headers; Consumable and unknown headers retain the orange tint with dark
text. Monochrome uses the neutral light header with dark text.
Usage-colored 1px outlines surround each complete power subsection, including
its heading and body clauses (green/red/gray for
At-Will/Encounter/Daily, orange for Consumable); monochrome outlines are black.
Regular-weight, comma-separated keywords appear below, aligned with action text rather than
the icon; disabling icons removes the reserved icon column.
The icon aligns to the action's first text line, not the
whole wrapped heading. Consumable prefixes may end with a colon, period/newline
or newline (Coin of Good Luck); frequency and action capitalization normalize
without changing original content. Explicit Trigger,
Effect, Hit and other known authored clause labels render in bold, with Augment
clauses separated but still associated with their activated power. Flowform's
Augment is an authored power modification, not a passive item Property.
Preserve unfamiliar activation forms and all remaining prose; do not guess rules.
General item rules (Special, Property, Critical riders and unknown notes) follow
activated powers. Only explicitly labeled Prerequisite/Requirement fields precede
them. Clauses authored inside a power remain inside that power, including its
Special and Augment clauses. Cards without powers retain their authored order.
Preserve authored order
within each group. Item-action headings and their rule bodies form inset bordered
subsections, with a colored top strip and padded white body; general item rules
remain outside those boxes. Their headings are not the item stat header:
body-aligned bold usage/action text, an optional leading action symbol, and a
modest adaptive gap. A tinted rounded strip inset within the body makes the
granted power easy to spot without resembling the top subheader's cell grid;
the outer border groups the heading with its rules. Action symbols are
controlled by the existing printed-card icon preference; category icons
in item titles remain independent of that preference.
Combine category and level in the bottom bar and label numeric weight/price with
units. Inventory quantity is not an inherent item property and is omitted from
physical cards. Honor both legacy Armor Bonus and AC Bonus. Omit identified flavor
and retain unstructured custom instructions when structured rules are unavailable.
Keep fixed card dimensions and adaptive fitting rather than growing cards.
Printed weapon proficiency is signed. Recognized heroic/paragon/epic tier
parentheses move from item titles to footer metadata without changing stored
names. Item-action prose is slightly inset beneath its colored heading strip.
Subsequent power attacks use the same inset strip language, preserving their
attack/target data but omitting the main header's cell borders; the first attack
retains its existing top-band treatment.
Inset subsection headers match the main subheader background, rather than using
a darker tint. Secondary-attack prose shares the item-power text inset. Hide
separators at the start of wrapped target/stat rows, using measured row positions
during fitting. Remove their occupied space too, aligning wrapped target icons
with the attack icon above. Restore separators before measuring the natural
layout; keep a wrapped secondary target on its own row to avoid wrap oscillation.
Secondary target headers use only authored phase metadata, even if a calculated
equipment variant supplies primary-target wording. Preserve same-target
constraints in the authored Hit prose rather than implying a new target choice.

Evidence: recovered `PowerCardItem.UpdatePowerCardItem` field composition,
product-owner item-card audit approval, and synthetic presentation fixtures.
This checkpoint does not close M5.6 or replace its broader acceptance gates.

### D074 — Card rules labels must come from authored rules

Status: accepted. Date: 2026-10-14.

Do not synthesize novel rules sections from calculated metadata. Recovery was
an invented heading that duplicated healing/temporary-hit-point sentences from
Hit or Effect; omit it from sheet card fields while retaining rules-engine
metadata. Compatibility diagnostics likewise belong to separate interactive
warnings, not rules fields or physical cards. Preserve original authored labels
and text, including legitimate repeated fields. Approved calculated attack/damage
headers and tables remain presentation, not extra rules sections. The legacy
Additional effects is confirmed by recovered `PowerCardPower.cs`; product-owner
feedback now omits the entire section and writing area when there are no effects.

### D075 — Preferred printed card size with readable adaptive fitting

Status: accepted. Date: 2026-10-14.

Display settings expose a browser-local preferred printed card text size from
6.5–10 pt in half-point steps, defaulting to 8 pt instead of the previous 6.7 pt.
The preference applies to power and item cards, including body text, weapon
tables, keywords, subheaders, and proportionally sized titles/labels/footers.
Compact labels keep a 4.7 pt floor; titles keep an 8 pt floor and usage bars a
5.5 pt floor. Physical card geometry and pagination do not change.

Title sizes remain consistent between sparse and dense cards. Keep titles and
footers at their preferred sizes, but fit body text, weapon tables, keywords,
subheaders, additional attack headings and embedded item-action headings together.
Keeping subheaders fixed squeezed multiattack body text excessively; the accepted
follow-up permits subheading shrinkage to share the space pressure. Power and
item cards use the same size and fitting policy, starting at the preferred size.

For each visible card's body, try the preferred size first, then half-point
decrements down to a 6.5 pt minimum, replacing the unreadable 4.8 pt floor.
Saved 6 pt preferences are raised to 6.5 pt. Reduce section spacing at 7 pt and
again at the minimum rather than shrinking below the floor.
Check body, card, and header-cell overflow; do not shrink other cards because
one card is dense. Refit on resize, print, and rerender so increasing a
preference restores the largest fitting size rather than retaining an old fit.
Screen print preview flags any card that still overflows at the minimum. Do not
silently lower the floor or drop authored rules to force a pass. Exceptionally
dense cards require a further overflow/continuation layout decision; physical
print overflow remains a visible acceptance blocker rather than a resolved case.
Invalid saved preferences fall back to 8 pt. The preference is presentation-only
and does not modify character data or rules calculations.

Amended 2026-10-29 (owner): the floor is 6 pt (`MIN_PRINT_CARD_TEXT_SIZE`),
and the preference range is 6–10 pt. Section spacing still condenses at 6.5 pt
and below, so a card that fit at 6.5 pt lays out exactly as before; only cards
that overflowed at 6.5 pt now try 6 pt.

### D076 — Additional effects retain situational rules and calculation provenance

Status: accepted. Date: 2026-10-14.

Printed power cards populate the recovered Additional effects area from the
selected equipped/main-hand/default power variant. Do not pool reminders from
all owned equipment alternatives. The rules engine supplies conditional attack
and damage contributions separately from ordinary totals, preserving authored
condition text, evaluated amounts, bonus types, providers, and contribution IDs.
Native global attack/damage stats, matching contextual keyword stats, comma
keyword conjunctions, and exact base/enchantment name limits are supported.
Native opportunity-attack and charge-only condition spellings remain restricted
to basic attacks, including powers authored with `_BasicAttack`.
Keyword `:info` values remain authored text. Existing recovered striker damage
expressions also appear here with their provider and cadence.
Printed reminders lead with their known provider as a bold `Name:` label.
Move an exact matching trailing provider suffix out of the displayed prose
without changing the stored reminder/provenance. Do not infer providers from
arbitrary parentheses or rewrite legacy-cache text whose provider is unknown.

The shared sheet model tags these effects as authoritative evaluation output.
Fallback sheets project the selected serialized weapon's `Conditions` verbatim
and tag it as legacy-cache; cached text never enters authoritative calculations.
Saved main-hand and equipped inventory evidence select the legacy variant when
available, with the historical first-cache fallback retained for incomplete
imports. Original clauses remain in the card body. Populated effects share the
body's adaptive fitting and 6.5 pt floor; an empty card omits the section and
reserved writing area, yielding that space back to its rules body.
Fixed card dimensions and visible overflow reporting remain unchanged.

Evidence: `PowerCardPower.AddPowerDetails` uses `DefaultWeapon` and
`PowerStats.conditions`; native `CalcConditionals`, `InfoKeyword`, `IsKeyword`,
`IsLimiterName`, `BasicAttackOnly`, `CalcStriker`, and `MergeConditionals` establish
the separate reminder channel. Public synthetic fixtures cover provenance,
equipment selection, keyword conjunction/limits, alias deduplication and legacy
preservation. The private Hu sample confirms Censure of Unity on damage-roll
cards. This is ordinary power-card coverage: the distinct native Action Point
card and dwarf Second Wind specialization remain separate parity work, as do
special generated keyword families outside the current power-loadout model.

### D077 — Personalized power clauses follow resolved class-feature choice families

Status: accepted (2026-10-14).

Personalized evaluated View/print cards omit named clauses that uniquely match
an inactive sibling of a confirmed single-choice Class Feature selection. Derive
the family from the parent feature's literal `select` category and the complete
content definitions, not a hardcoded list or a potentially trimmed candidate
list. Require a legal, source-entitled selected option, one resolved choice slot,
and exactly one active family member. Normalize whitespace/case only when
matching labels; retain authored field ordering and text.

Unresolved/custom choices, non-converged evaluation, multi-pick or composite
selectors, duplicate names and standard rules labels remain visible. Generic
Build details and legacy-cache sheets remain unfiltered; stored content and
selections are unchanged. This is an approved display enhancement rather than
legacy parity: recovered `BuildSpecifics` enumerates the fields, and
`RulesElementSpecificIsHidden` returns false. Local metadata confirms the parent
selection/category relationship for Avenger's Censure and Divine Covenant.

### D078 — Integrate the approved printed overview without mutable Play state

Status: accepted (2026-10-14).

The production print preview adopts the reviewed summary/scratchpad design.
One summary prioritizes defenses, health, awareness and basic attacks, with
abilities/skills/languages adjacent. The paper scratchpad centralizes mutable
writing spaces. Full selected feature/feat rules, equipment, power indexes and
notes flow through measured two-column reference pages, preserving content and
marking continuations. The fixed-size physical cards are unchanged.

Keep full feature text, prerequisites and user-facing fields distinct from
authored short descriptions in the sheet model. Use exact definition IDs, not
name-only corpus joins; retain missing-rule/source boundaries explicitly.
Model-derived ability checks and training do not create a second React evaluator.
Inventory retains explicit slots and hidden-card items; unknown slots are labelled.

Channel Divinity's explicit authored field or keyword establishes its scratchpad grouping. Other
shared allowances must have comparable evidence before grouping. Reminders reuse
authored conditional/ally-facing class/racial/feat text, equipped item properties
and existing Additional Effects, prioritizing ally-facing entries. This display
heuristic is not exhaustive mechanical inference; full descriptions remain in
references. Bound optional summary content, never silently discard detail rules.

Tracking hearts, skulls, usage boxes, AP and XP are printable affordances only;
no persisted PlayState or character mutation is introduced. Real-character
feedback continues under M5.6. Overview-only PDF diagnostics supplement, but do
not relax, the existing dense physical-card overflow assertion.

Scratchpad stock-tracking feedback (2026-10-16): generic Session notes and
Treasure writing panes are removed in favor of owned Consumables below Daily
powers in the right column, independent of Encounter powers on the left. Date
appears only in the Session Notes pane header; XP writing space moves to that
separate ruled template, appended after all references/cards. It has Session
notes, Treasure and XP panes, without prefilled recorded XP or a page number.
The numbered character sheet remains continuous and excludes this repeat-print
template. Its identity/section footer otherwise matches. Small stocks use power-tracking boxes and larger stacks a count
box; classification follows authored inventory metadata, not names or the
item-card visibility checkbox. Item cards remain stock-tracker-free after the
rejected bottom-strip trial. All three tracking streams use measured pagination.
Consumables retain ordinary pane borders, with muted item-card gold only in the header,
and use shared item-card icons. Parentheticals are suppressed unless different
owned names would collide without them.

Shared-use placement (2026-10-16): Channel Divinity stays in the encounter table
at its earliest sorted member's position (owner-selected option 2), not in a
separate subsection. Each member retains its action icon; all share one set of
boxes. Members sort by action then alphabetically. The original definitions use
a specific Channel Divinity field even when their Keywords contain only Divine;
recognition must preserve that authored distinction rather than add a fake
keyword or infer shared usage from a power's name.

Picks shown elsewhere (owner, 2026-11-05): a feature's heading names its
sub-choices ("Scholar Feature: Dungeoneering") only when the sheet does not
print those picks on their own. A pick whose record the default card deck
prints (a power, item, item set, companion or creature card, or a movement
technique on its discipline's card: `sheetDeckRecordIds`), or that is itself
a listed feature with a reference entry of its own, is flagged
`shownElsewhere` on the `SheetFeatureChoice` (`markChoicesShownElsewhere`,
by record ID, never by name), and `featureChoiceText` leaves it out. Jim
Darkmagic's "Spellbook: Expeditious Retreat, Freezing Cloud" therefore reads
"Spellbook", since both spells are power cards, and "Druid Wilderness
Knacks: Beast Empathy, Mountain Guide" reads "Druid Wilderness Knacks",
since each knack has its own entry. The one rule covers every
place that names picks: the Character Reference headings, a feat's "Choices"
line there, page-1 reminder rows (the no-duplicate rule: a reminder never
repeats what a more specific surface prints) and the screen sheet's feature
list. Granted aliases ("counts as Fey Pact") are never cards and always show;
the pick stays on the model for other uses (a god fragment's constant
benefit). The test is the default deck, not the character's edited layout:
hiding a card does not bring its name back to the heading.

### Basic-attack alternatives (2026-10-16)

Status: accepted.

Owned powers with an effective authored `_BasicAttack` value of Melee/Ranged
join the summary Basic Attacks table. Keep power eligibility separate from
equipment `basicAttackTypes`: a staff can deliver a ranged implement power even
though the physical staff is a melee weapon. Each nonstandard BA power is
labelled by its power name alone and uses one eligible equipped/main-hand-first
calculation, falling back to the best available variant. Ordinary basic attacks
retain multiple weapon rows. Preserve the power's own ability/damage; native
basic-specific bonus channels recognize the effective flag after overlays.
This is metadata-driven, not a Power of Skill name special case or prose parser.
Cached recovery does not fabricate feat overlays absent authoritative evaluation.

### D079 — One card classification and one card format for builder and sheet

Status: accepted (2026-10-18).

An audit found three power/item card renderers (builder `EntityCard`, printed
`PrintPowerCard`/`PrintItemCard`, the screen sheet `Card`) on two data paths
(raw content specifics vs. `SheetCard`), each classifying cards itself. The
builder showed "At-Will feature" and "Encounter attack 7" while print showed
"Feature" and "Encounter power". Like the legacy builder, the product uses one
card format on every surface.

Classification lives only in `sheet-model/src/power-classification.ts`
(`classifyPower`, `powerActionLabel`, `powerActionRank`). Following legacy
`PowerCardFactory`, the card type is Utility for `Power Type: Utility`, else
the usage with "(Special)" removed; the authored attack/feature Power Type is
never shown. A power is anything with an action: class-feature powers such as
Divine Challenge and Lay on Hands are At-Will/Encounter powers. A **Feature**
card is a rules reference: a `Rules Item`, or `Power Type: Feature` with no
action (Divine Sanction). Companion stat blocks without an action keep their
usage. Builder tones match printed cards: usage colors, Utility blue, plum
features. Compact labels read "Encounter 7", "Daily Utility 2", "Feature".

Free and No Action are distinct actions (No Action powers work even when unable
to take actions). No Action keeps its own label and uses the Lucide `minus`
icon; Opportunity Action uses Lucide `redo-dot` and Immediate Reaction `redo-2`,
beside Immediate Interrupt's `trending-up`: one arrow family for triggered actions;
action order is Standard, Move, Minor, Free, No Action, triggered.

Cards show only the power text tier at the character's level; beyond a power's
later tiers the base tier is shown. Builder cards present clauses exactly as
printed cards do (no builder-only relabelling). Builder detail panes reuse the
printed card components in a fluid "panel" layout with builder additions
(availability, relationship, source below the card); other choices (class,
race, feats, …) adopt the same card frame. Every builder card is the
character's evaluated card, including the printed weapon table: the Build tab
at the level being viewed, Equipment and Shop at the current level. This
supersedes D067's authored-formula Build cards. Rules clauses keep weapon dice
as [W]; weapon-specific damage appears only in the weapon table, so the
"Replace [W] with the selected weapon's dice" setting is removed. Item prices
and weights group thousands ("3,400 gp").

Panel cards (builder, on-screen sheet) have dark-theme paper, ink and card
colors; printed cards and the print preview always use light paper. Panel cards
keep the printed width-to-text ratio (2.47in at 8pt) and grow downward rather
than widening; other choices' reference cards use the same width. Panel flavor
text sits directly under the name bar, as in published power blocks; printed
cards omit it.

**Movement technique band (owner, 2026-11-05).** A monk full discipline's
movement technique sits at the card's foot instead of directly under the
attack, where it looked cramped while free space was left lower down: the
body's free space (the `print-card-spacer`) goes above the foot, which is any
weapon table, then the technique, then Additional effects at the very bottom.
The technique is headed by a full-width tinted band in the attack action
band's style: the technique's own action symbol (`ActionTypeIcon`), then
"MOVEMENT TECHNIQUE · Move Action" (the full action name from
`powerActionName`, an exception to the short action labels inside cards, and
no timer icon), with the attack type, if any, in the band's right cell; its
rules follow at the body's normal padding. The fluid panel card has no free
space, so there the band simply follows the attack with normal spacing.

**Wrapped "·" lists (owner, 2026-11-05).** Wherever a "·"-separated list on
a card or pane wraps, the item that starts the new line drops its separator
(the line break is the separator). Every such list is a `DotList`
(`apps/web/src/DotList.tsx`, CSS separators) whose line starts are marked by
`line-starts.ts`, the one mechanism shared with the secondary attack and item
stat rows (`starts-wrapped-row`), re-run by the card fit loop at each text
size, by one shared ResizeObserver and before printing.

**Card subheaders (owner, 2026-11-06).** Every card type places each of
its fields once: on a subheader line under the title (the shared
`CardSubheader.tsx`, undivided lines, "·" between a line's fields), as a
labelled line in the body, or nowhere. Owner rules: "we should not put
fields whose size can _vary widely_ in the subheader" — short fields of
steady size, and bounded lists of names or words (a deity's Domains), go
up; phrases and sentences are body lines; a short fixed-size field never
follows a variable one on a line; labels are one word ("Cost", not
"Component Cost"). Nothing is shown twice: a field the card already shows
in its title, type bar, header bands, footer, fold heading or level tag is
dropped. The placements are data in sheet-model, one entry per field
(`entityCardFields` in `entity-card-fields.ts` for reference cards,
`deityCardFields` for deities, `layoutCardFields` shared; items in
`print-item-presentation.ts`), so moving a field is a one-line change.
The per-type decisions (subheader `Tier · Type` on feats, `Size · Speed ·
Vision` and `Height · Weight` on races, `Role · Source`, `HP · Level ·
Surges` and `Defenses` on classes, `Campaign · Type` on backgrounds,
`Ability` on skills, `Time · Cost · Skill` on alchemical items,
`Minimum · Bonus` on mundane armor, `Quirks` on god fragments; the
duplicates dropped) are recorded in `docs/implementation-status.md`,
"Card subheaders". Powers and companions keep their header bands.

### D080 — Builder character sidebar and level picker

Status: accepted (2026-10-18).

Builder detail cards are now one card wide, so the full-width character header
and the always-visible level rail no longer earn their space. Every builder tab
shares one sticky left sidebar beside the tab bar: a large centered portrait,
the editable name and race/class/level line, then the key numbers arranged like
the printed Play-data card (abilities as score + modifier, defenses, health,
then initiative, speed and passive senses). Resistances and other notes stay
on the sheet. The sidebar is its own component (`BuilderCharacterStats`),
borrowing the Play card's arrangement rather than sharing the print
component, because the two are expected to diverge; values and tooltips come
from the evaluated stats and shared derived values as before.

Level switching is rare (play mostly fills the newest level), so the level
plan moves behind the Build tab's own "Level N ▾" heading, which drops down a
tier-by-level grid keeping the former rail's completion status (a dropdown,
matching its chevron, rather than a modal). It is not in
the sidebar and has no extra arrows. The section tabs replace the former
Next button: level tab tables instead end at the bottom of the window, later
tables in a tab sharing the first one's height, and short lists shrinking to
their rows. Detail
columns are one card wide and flush right; below 63rem the sidebar folds above
the workspace (superseded by the 2026-11-05 drawer below).

**Navigation cleanup (2026-10-18).** The portrait, name and race/class/level
sit on the page above the sidebar's stat groups, which are unboxed and use
the printed Play card's group colors (with hue-derived dark-theme tints). The
funds are a stat group shown on every tab: five coin tiles (Platinum, Gold,
Silver, Copper, Diamond; "AD" if abbreviated) and a quick-adjust field top
right shaped like a coin tile (type "-15 gp", Enter), in one 3 × 2 grid, values with thousands separators
under their labels and never truncated. Tiles show actual coins and edit in
place (double-click or Enter); there is no edit-funds dialog. A "Merge carried
and stored funds" setting (on by default) shows one set of coins, edits adding
to carried and spending carried before stored; when off, a Carried / Stored
switch chooses which location the tiles and quick adjust use. Quick adjust changes the coin typed
("-1pp" spends one platinum): added coins are carried, spent coins come from
that coin (carried before stored), and only a shortfall makes change, by
breaking the nearest larger coin or spending smaller ones. Purchases keep the
recovered legacy change-making order. Every detail column is one card wide. Tabs are Build, Details,
Loadout, Inventory and Shop: Overview is removed (the character sheet replaces
it; old links fall back to Build), Equipment splits into Inventory and Loadout,
and Diagnostics is reached only from the status badges, so it is hidden when
nothing needs attention. The app header is removed: the builder's Character
sheet, Settings and Close icons follow undo/redo, the library has a visible
title and Settings gear, and Settings has a close button.

**Narrow-window drawer (2026-11-05).** The owner decided the sidebar no
longer folds above the workspace below 63rem. Below that width (the point
where the 17rem sidebar stops fitting beside a usable workspace, the same
threshold as the wide layout's pinned rules at 63.01rem; rem-based, so at
140% zoom it is about 1411 device pixels) the sidebar becomes a drawer
(`BuilderSidebar.tsx`): it is parked off-screen to the left, and only its
right-edge strip, a slim button with a ">" chevron, shows at the window's
left edge. Clicking the strip slides the whole sidebar out over the
workspace, which keeps its full width; the strip travels with it as its
right edge, now showing "<", and clicking it again slides it back. A first
version showed a portrait thumbnail and the chevron in a separate rail; the
owner dropped it: "the collapsed sidebar takes up a lot of unnecessary
vertical space below it. We could just do a narrow vertical line top to
bottom, with a `>` chevron indicating it can be clicked to pull out", and
then "let's not make it full height, just make it the height needed to
display its content". So the drawer, strip included, is as tall as the
sidebar's content, sticky at the top like the docked sidebar, and capped at
the window's height, where the panel scrolls inside. The sidebar's content
is the same component docked and in the drawer. The open drawer is a
non-modal disclosure, not a dialog: the strip is a button with
`aria-expanded` and `aria-controls` naming the sidebar (the `aside`
labelled "Character"), focus moves to the sidebar on open, and Esc or the
strip closes it with focus back on the strip; a click outside closes it and
leaves focus where the click landed. Esc inside a dialog opened from the
sidebar (the portrait editor) stays with that dialog. Wide windows keep the
always-open docked sidebar with no strip, and widening the window docks it
again, closed. Each builder tab now puts its detail pane beside its table by
its own width (a `builder-tab` container query at 42rem: a 21.5rem table,
the 19.45rem card and the 1rem gap, just under what the docked layout
leaves at its narrowest window), not the window's, so the drawer's extra
width keeps tabs side by side down to about a 45rem window while docked
layouts stay as they were.

**Icon-only tabs (2026-11-05).** The owner decided the builder's tab bar
never scrolls: when the tab labels don't fit beside the status buttons, the
tabs show only their icons, each keeping its accessible name and a tooltip,
except the selected tab, which keeps its label; the status buttons stay at
the right. The tabs are a `builder-tabs` inline-size container taking the
width the status buttons leave, so the switch (below 47rem, the measured
width of all seven labels with the Details attention mark, since the
Rituals tab went, D114) follows the
badge count, the window and the sidebar drawer, and switching tabs can't
flip it. When even the icon-only tabs (about 23.5rem) don't fit, the status
buttons wrap onto a row above the tabs, still at the right.

### D081 — Implement powers list only usable implements (rules over legacy)

Status: accepted (2026-10-18); amended 2026-10-19 (now a display setting).

Amendment (2026-10-22, owner): any item the engine decides this character can use
as an implement counts as proficient for implement powers, whatever field makes
it an implement (e.g. Rose Scythe of Chauntea for a divine or primal character).
On weapon attacks it still needs weapon proficiency. The display filter reuses
the engine's implement decision rather than re-deriving it.

Amendment (2026-10-19): legacy offers every _owned_ weapon and implement, not
only equipped ones: its `CheckPower` ends in an unconditional `return true`,
so the unequipped Quick Crossbow appears on Arizona's Sacred Flame. The engine
now lists every owned weapon and implement for an implement power like legacy,
and marks each variant `proficient`. The rule below is a presentation setting,
"Only show implements you're proficient with" (on by default), applied by the
sheet model on screen and in print. `.dnd4e` export writes every variant, so
cached-parity tools no longer report these rows as mismatches.

The legacy builder's PowerStats offers every equipped item to an Implement
power and even adds a plain weapon's enhancement bonus (Hu Sheng-Ming's
Way-Leader Gouge +1 shows +10 on Shining Symbol, like his holy symbol). By the
4E rules an implement power uses only an implement the character is proficient
with; with anything else in hand the attack gets no implement benefits, which
is the Unarmed (no implement) calculation. This is a deliberate, owner-approved
departure from the legacy oracle.

Implement powers list: implements matching an active "Implement Proficiency
(…)" or "Arcane Implement Proficiency (…)" element; weapons those proficiencies
name by weapon or group (e.g. a swordmage's blades, a monk's weapons); and
Unarmed, labeled as before with a "No implement" tooltip. If the content
records no implement proficiency at all, implements are still listed rather
than leaving only Unarmed. Weapon powers are unchanged. Cached-parity tools
report the dropped legacy weapon rows (Hu's gouge, Piri's spear and dagger) as
expected mismatches.

Items also become implements through authored metadata: `_ImplementForClass`
and `_ImplementForPower` scopes (a class's class and paragon path powers,
"PP <class>" paragon path powers, a power source or "@Power Source:<name>",
with a race qualifier such as "warlock(dwarf)" requiring that race) make an
item usable for matching powers regardless of proficiency (pact blades,
Alfsair Spear, Star of Corellon); `_ImplementEquiv` makes a weapon count as
an implement kind for proficiency (Holy Avenger as a holy symbol); and
`_UniversalImplement` makes it usable for any implement power. Weapon
proficiency bonuses never apply to implement attacks.

### D082 — The browser installs portable packs only (supersedes D021)

Status: accepted (2026-10-18).

D021 let the browser turn a decrypted, merged `.dnd40.xml` into a pack and scan
a legacy data directory for sources, under Settings → Advanced content options.
In practice every group gets content as an advertised server pack or a `.4ecp`
built with the content tool, decryption and `.part` merging already required
the tool, and the advanced section (pack digests, quota numbers, raw XML
import) was developer tooling in a user screen. The main import button already
accepted only `.4ecp`, so D021's "ordinary file picker accepts the same
formats" had drifted from the code.

The web app now installs `.4ecp` packs only, through Settings → Game content;
raw rules XML, directory scanning and pack-identity fields are removed from the
browser along with the web-only `legacy-rules-import` and `content-onboarding`
modules. All conversion (`import`, `merge`, `compile`, `inspect`) lives in the
project-local content tool. Exact versions and storage quota diagnostics are
dropped; `pnpm content-tool inspect` covers digests. Asking the browser for
persistent storage moves to a library banner (D083).

### D083 — Print options, paper size and persistent storage

Status: accepted (2026-10-18).

The per-character print options (paper, monochrome, blank hit points, power
and item card inclusion) were reachable only in the deferred screen sheet view
that every route skips for print preview. Blank hit points is dropped (the
scratchpad tracks play), cards always print, and monochrome is left to the
browser's print dialog; the stored `sheetSettings` fields stay in the record
for compatibility but the sheet ignores them. Paper size can't be left to the
print dialog: the sheet is a fixed-size, measured layout pinned by
`@page size`. It is a per-user preference, not character data: an app-wide
Settings → Printed sheet Letter | A4 control, defaulting from the browser
locale (`paper-size.ts`). The print-preview toolbar keeps only Back and Print.

The library shows a standing banner, on arrival and only while the browser
supports persistent storage, has not granted it, and the library has
characters, explaining in plain terms that browsers can clear saved data and
offering "Keep my characters". A refusal turns it into a backup suggestion;
dismissal is remembered, and Settings → Backups & storage keeps the request.

### D084 — Replacement candidates get the same legality as ordinary choices

Status: accepted (2026-10-18).

What a replacement (retraining, power swap, power replace) may take was built
by the shared candidate code but skipped the prerequisite pass that ordinary
choices get, so the Retrain dialog offered feats the character didn't qualify
for. Every offered candidate, ordinary or replacement, now goes through one
prerequisite check (`withPrerequisites` in `evaluator.ts`). For a
replacement it is evaluated at the replacement's level on the character
without the occurrence being given up and everything it granted, and
without the slot's current pick: per the product owner, what a retrain gives
up can never count toward what it takes. The retrained definition itself is
not offered (Endurance → Endurance changes nothing).

### D085 — Action icons and attack headers are fixed, not settings

Status: accepted (2026-10-19).

Two printed-card display settings are removed, each keeping one behavior.
Action icons are integral to how the rest of the app presents powers, so
printed power cards always show the action symbol beside the power name (the
action band shows the timer icon) and item cards always show it in item-power
headers. Attack headers never include the equipped weapon's total to-hit
bonus: the weapon table on each card lists every weapon's bonus, and one place
to look it up is clearer than two. Headers show the ability formula against
the defense (`STR vs AC`, `DEX+2 vs Ref`). The settings' stored preferences
(`4ecb.showEquippedAttackBonus.v1`, `4ecb.showPrintTitleActionIcon.v1`) are no
longer read.

### D086 — Coins are never consolidated automatically

Status: accepted (2026-10-19). Supersedes the **Keep large amounts in gold**
preference.

Player feedback: coins "simplified themselves" (1,500 gp became 15 pp, large
totals became astral diamonds), which read as an import bug. Purchases and
sales re-minted the whole wallet from a copper total unless the preference was
on. Now no transaction re-mints a wallet. A purchase still pays carried funds
before stored (the recovered legacy order) but from the coins themselves
(`payWalletCopper`): it spends the price's gold, silver and copper, and breaks
the nearest larger coin only for a shortfall, as quick adjust does. A sale adds
its proceeds as gold, silver and copper. The preference is removed.
Consolidation is an explicit wallet action (`consolidateCurrency`): coins
become the fewest of equal value up to platinum, each location on its own.
Like moving a character to trash it takes two clicks (it sits beside the
quick-adjust field, so a misclick is easy). Astral diamonds are kept and never
minted. They are treasure rather than change, and a level-30 hoard still
reads fine in platinum.

Quick adjust takes a bare number as gold (`50`, `-15`) and `d` as well as `ad`
for astral diamonds, since prices are
quoted in gold and players typed numbers that were silently rejected. Its
error, previously screen-reader only, shows in a bubble under the field until
the next keystroke, Escape or blur. A changed coin count rolls like an
odometer: each changed digit turns in from below as the count grows, from
above as it shrinks, the rightmost first, while its tile pulses. A count typed
into its own cell changes without either: the user already knows the number.
With reduced motion the new digits show at once.

### D087 — A saved house-rule flag yields to the live check

Status: accepted (2026-10-19).

Each selection stores `legality: "rules-legal" | "houserule"`. The `.dnd4e`
format carries it, so it must round-trip, and it marks a deliberate house rule.
But it was also used to freeze the builder's verdict at the moment of the
pick, and it was never re-checked. So it disagreed with the live evaluation
whenever that verdict changed: a prerequisite the parser couldn't read yet
("Training in Endurance"), or training gained after the pick.

Now a pick whose only problem is an unverifiable prerequisite is saved
rules-legal (`pickLegality`); the live `prerequisite.unverified` warning
speaks for it. And the evaluator honors a saved `houserule` flag on a
selected choice only while that pick is still ineligible: once it is eligible
with a satisfied prerequisite, the occurrence evaluates as rules-legal, with no
house-rule warning and no effect on `legal`. Selections without a choice to
re-check (roots, grants) keep their flag. The stored flag itself is unchanged,
so a `.dnd4e` export still writes it until the pick is re-chosen.

### D088 — Power rows follow legacy PowerStats; healing has its own line

Status: accepted (2026-10-19).

Legacy `D20Workspace.PowerStats` gives a power calculated rows ("weapon rows")
only when it has a Hit line. Two exceptions are hardcoded: Storm Pillar gets a
substitute damage line, and a power whose Keywords include "Healing" gets a
placeholder Unarmed row so `CalcHealing` can attach "regain an additional N
hit points" (from the `Healing`, `<power>:healing` and `<class>:healing`
stats, typed bonuses sharing one maximum). Weapon powers keep a weapon only if
its category matches the power's range (`FigureWeaponType`, `IsMeleePower`,
`IsRangedPower`): a thrown melee weapon is also ranged, close weapon powers
take both, a "ranged" power with the thrown-melee requirement is melee, and
"Stab and Shoot" is ranged. A power with both the Implement and Weapon
keywords takes the implement path (`IsValidPowerCombo` tests Implement first),
listing every owned weapon and implement; an implement without a weapon die
(a rod) deals only the ability modifier on a `[W]` power. Combat bonuses match
the power keywords native `CalcKeywords` adds: the power's name and internal
ID, its Class references and their names, `_ExtraKeywords`, `_Associated
Feats` as "<feat> association", and Power Usage, plus the equipment's
definition IDs (Hexblade content keys Pact Reward as `ID_FMP_CLASS_7:damage`).
Dual Implement Spellcaster's bonus is an "off-hand enhancement", sharing one
maximum with pact-blade transfers of the same bonus.

We match the range rule, and give rows only to a power with an attack or a Hit
line (keeping an attack without a Hit line, for its attack bonus). Healing is
not hijacked onto a weapon row: an evaluated power carries `healing` (bonus and
sources), shown on its card as one additional effect per source ("Healer's
Lore: Regain an additional 5 hit points."). Beyond legacy, which reads only
`Healing`, `<power name>:healing` and `<class>:healing`, healing keyed by the
power's internal ID (Vigorous Spirit) or one of its keywords (Golden Halo's
`divine:healing`) also counts, as the game rules intend; a class power also
counts as its class's power source (Healing Word is a divine healing power,
though its keywords omit Divine); conditional healing
bonuses ("while you are bloodied") become reminders. Content corrections stay
a last resort, for elements that carry no rules at all: always-on Healer's
Lore, Improved Inspiring Word, Tactical Inspiration, Expert Rejuvenation and
Beatific Healer, and conditional Holy Resolve, Revitalizing Dabbler,
Protector Spirit, Scar's Gift, Gift of Life (+1d6) and Mournland Dedicate
(+2d6). Jadehand Action already reminds on the Action Point card. `.dnd4e` export still
writes legacy's placeholder row and `<Healing>` element for compatibility.
Storm Pillar's damage line is a content correction, the hidden
`_CalculatedHit` field, not a name check in code. A weapon without a category
(custom content) is offered to any weapon power.

### D089 — Content special cases go in corrections, not code

Status: accepted (2026-10-20). See `docs/coverage-audit-proposal.md`.

When legacy behavior, or a gap in the content, targets particular content (an
ID, a name, a field value), we fix it in `content/corrections/*.part` wherever
the rule language or a field can express it: a field overlay, an added grant or
statadd, `Unselectable`, a type change. Code is reserved for engine semantics
the data cannot express. Any IDs or names that code keys on live in one
registry (`EXCEPTION_IDS`), each with a test, never as inline literals.

Existing code exceptions are reviewed against the coverage audit's legacy
special-case inventory, and each is moved into corrections or justified there.
Corrections never add copied published prose; they may change structure,
fields, rules and numbers. Where only prose would fix something, presentation
handling or leaving it is preferred. This supersedes the "port verbatim first"
policy in `reverse-engineering/docs/08-hard-coded-exceptions.md`.

A record's machine-read `Prereqs` text counts as structure: a correction may
rewrite it into a form the prerequisite parser resolves, since players see
`print-prereqs`, which stays as published (product owner, 2026-10-21).

### D090 — Story memberships are met by a matching option, else unverified

Status: accepted (2026-10-21).

Some prerequisites name a story membership or condition: "membership in the
Harpers", "member of House Vadalis", "Membership in the Circle of Smoke and
Whispers", "you have a spellscar". Legacy maps these to Internal records that
no content grants, so it fails them for every character.

We count such a clause as met when the character owns an option that
represents it:

- **Harpers:** the Harper Agent background or theme.
- **House Vadalis:** a Vadalis background.
- **Spellscar:** Student of the Plague, any Spellscarred class feature, or
  the Spellscarred Harbinger theme or background.

Otherwise the clause stays unverified. That is a warning, not illegal, because
the DM can grant the membership in play. A membership with no representing
option (the Circle of Smoke and Whispers) is always unverified. Implemented as
prerequisite corrections under D089.

### D091 — Legacy import first; export to the old builder is best-effort

Status: accepted (2026-10-21).

Priority goes to importing legacy characters into this app correctly. Export
back to the original builder is best-effort: we don't maintain backwards
compatibility with it. Where a better feature in this app conflicts with the
old builder's behavior, the new builder wins.

Consequences:

- Content corrections, new records (for example the `ID_4ECB_*` aliases) and
  fields only this app reads are allowed, even though an exported `.dnd4e`
  may then carry elements the old builder doesn't know.
- No legacy-safe corrections bundle is maintained, and export is not filtered
  for the old builder, unless a concrete need comes up.
- The legacy engine remains the behavioral oracle for interpreting legacy
  characters and content (AGENTS.md). This decision is about which way
  compatibility must hold, not about how rules are recovered.

### D092 — The character library is a table with a detail pane

Status: accepted (2026-10-21). Refines D045's "compact library surface".

The Characters page lists characters in a sortable table with a sticky
detail pane, as the builder's selection tables do. Per-character actions
live only in the pane, which is just a header band (identity, role line,
actions). The product owner simplified it on 2026-10-21: no filter box, no
Play data stats in the pane, and no content-update indicator in the
library, since an update applies to every character at once and the
builder's status badge handles it when a character is opened. The page
header's buttons carry one-word text labels (the builder header stays
icon-only). Emptying the trash, a bulk irreversible action, uses an explicit
confirmation dialog rather than the two-click arm.

Consequences:

- The library may show evaluated values (today only the role line). They
  come from a disposable library summary, never a source of truth, or from
  a live evaluation in a worker that never blocks the page.
- New library metadata fields bump `CHARACTER_METADATA_VERSION`, so
  existing rows backfill on read.

### D093 — Requirement != Prerequisite: situational requirements keep card rows

Status: accepted (2026-10-22, product owner). A deliberate divergence from
legacy `IsRestricted` under D091.

A power's Requirement limits when the power can be used, not whether it can
be chosen or what its card shows. Legacy `IsRestricted`/`OtherRestrictions`
dropped every weapon row that the current loadout couldn't use, so Press of
Steel ("You must be using a shield.") had no attack, damage or Additional
effects on a character without a shield.

Consequences:

- Clauses that identify the weapon making the attack (a light or heavy
  blade, a dagger, a reach, two-handed or thrown weapon, a bow or crossbow, a
  spiked chain, a monk weapon, a named weapon or group) still select which
  weapon rows a card shows.
- Clauses about the rest of the loadout never remove a row: "You must be
  using a shield.", "two melee weapons", "two melee weapons or a ranged
  weapon", "two shields", "both a thrown weapon and a melee weapon", and in
  a `_WeaponRequirement` a pair's other hand (`a & b` is met by either) or a
  `free hand`.
- The card still prints the Requirement line, so the player sees the
  condition. The rule lives in `power-requirements.ts` (`isPowerRestricted`).

Amendment (2026-11-04, product owner): "hide the rows a power's requirement
rules out." A Requirement of the form "You must use this power with your
<item>." names the one item the power is used with, so the power keeps only
that item's rows. This departs from legacy `PowerStats`, which lists every
other implement and Unarmed too: a hexblade's rod on Moonfire Blade printed
damage "5", its 1[W] dropped by native `ParseWeaponDmg` for an item without
weapon dice, a row the power's own text forbids.

- The pack stores the named item at build (`_Power Text IR` v5
  `requiredItem`, `requiredPowerItem` in content-domain `power-text.ts`). In
  the 2026-11-04 pack, 12 powers name an item (the six hexblade pact blades'
  powers: Blade of Winter's Mourning, Blade of Annihilation, Starshadow
  Blade, Sword of the White Well, Scourge of Exquisite Agony, Blade of
  Chaos) and Soul Cutter says "your pact weapon".
- The engine (`requiredItemRows` in `powers.ts`) keeps the rows of the held
  item of that name (the holding or its base or enchantment record). For a
  phrase no held item has, it keeps the free items (`FREEBEE:<id>` stats)
  that an element whose name contains the phrase's words grants. The owner
  ruled that "your pact weapon" is the item the character's own pact grants
  (the "Fey Pact of the White Well Weapon" feature gives the Sword of the
  White Well).
- A requirement that resolves to no row leaves every row. The other hand
  (Dual Implement Spellcaster's off-hand enhancement) still comes from every
  eligible item.
- `pnpm parity:baseline` lists the dropped legacy rows as
  `requirementExcludedRows`, not as mismatches.

### D094 — Healing powers without a Hit line get no attack row

Status: accepted (2026-10-22). A deliberate divergence from legacy
`PowerStats` under D091.

Native `D20Workspace.PowerStats` calculates a row for a power with a Hit
line, for Storm Pillar by name, and for any power whose Keywords contain
`Healing`. A Healing power with no attack (Healing Word, Inspiring Word,
Destined for Greatness, Longtooth Shifting, Boundless Endurance) therefore
gets an Unarmed row with AttackStat `Unknown`, no defense or damage, and an
"attack bonus" of half level plus any untyped attack bonuses. It is not an
attack and nothing can roll it.

Consequences:

- The evaluator gives such a power no weapon rows; its healing comes from
  `EvaluatedPower.healing`.
- The `.dnd4e` writer still emits the placeholder row on export, so files
  read by the old builder and viewer keep the shape they expect.
- The parity check (`pnpm parity:baseline`) lists these cached rows as
  legacy placeholders, not as mismatches.

### D095 — Companions, summons and familiars take only rules-backed bonuses

Status: accepted (2026-10-23). Partly a deliberate divergence from legacy
under D091.

Native `D20Workspace.PowerStats` runs `CalcKeywords` and `CalcGlobal` on
every row, so the character's `attack rolls`, `damage` and `damage rolls`
reach beast-companion power rows after `CalcBAB` returns the beast attack
bonus early. Legacy's own beast stat block (`BeastBlock.SetAttackBonus`)
leaves them out, so the power-row behaviour follows from code order, not a
rule.

Decision:

- **Beast companions** take no character-wide bonuses: beast attack bonus
  (level + category bonus + `ALLY.`/`COMPANION.`/`BEAST.` stats) plus
  power-keyed bonuses only. Martial Power pp.39, 43 ("treated as separate
  creatures"; beast powers "use the beast's attack bonus"); Inherent Bonuses
  are for PCs (DMG2 p.138).
- **Summons that attack with the summoner's statistics** (e.g. "Wisdom vs.
  Reflex") are ordinary character rows with every non-temporary bonus,
  including implement enhancement and implement feats. Rules Compendium
  pp.120–121; matches legacy.
- **Fixed-bonus creatures** ("your level + N": hexblade and binder allies)
  take only creature and power-keyed bonuses, on attack and damage alike, as
  their description "specifies otherwise". This covers creatures only: a
  "your level + N" attack the character makes itself (Wyrm Form's bite,
  Bahamut's Vessel, boons) is an ordinary row that keeps keyword and
  `attack rolls` bonuses, as native does (amended 2026-10-31).
- **Familiars** can't attack (Arcane Power p.138), so nothing applies.

Consequences: a beastmaster with Inherent Bonuses or Epic Combatant shows
lower beast-power numbers than the legacy sheet. Research notes are in the
ignored `tmp/summon-research/`.

### D096 — Import matches missing content by unique name and type

Status: accepted (2026-10-23). Product-owner decision.

Players' `.dnd4e` files built with content sources we don't ship save
records under IDs our content lacks, though the same records exist under
other IDs (a Hunter saved with `ID_FMP_CLASS_FEATURE_3327` "Aspects of the
Wild (Hunter)", ours `ID_DBB_CLASS_FEATURE_100014`). Players often don't know
which sources they used.

Decision:

- On `.dnd4e` import, a saved internal-id missing from the active content is
  pointed at the content record with the same name and type when exactly one
  exists. Names compare with XML entities decoded, whitespace collapsed and
  case folded. Several same-named records means no match; the import warns
  and lists the candidates.
- A saved child of a matched record whose own name differs (a theme's
  "Ghost of the Past Starting Feature", ours "Level 1 Ghost of the Past
  Starting Feature") takes the one record of its type that the matched
  parent grants at its level (the legacy record's `Level` specific) and the
  build doesn't already hold. Nothing else is matched structurally. The
  product owner approved this grant alignment as implemented (2026-10-23);
  it is not provisional.
- A saved name ending in "(<Class>)" whose class is one of the character's
  own — its Class and Hybrid Class records, and every CountsAsClass those
  records grant (a Hunter, the Essentials Ranger build, counts as Ranger) —
  takes the one record of its type named without that suffix, when no record
  has the saved name itself ("Mountain Guide (Ranger)", ours "Mountain
  Guide"). Exact names always win; a class the character lacks (including
  one only a multiclass feat counts it as) and any other parenthetical
  ("(heroic tier)", "(level 8)") is never stripped; several same-named
  records mean no match. Reported with basis `class-suffix` (2026-10-23).
- It is the Settings option "Match missing content by name" (Importing
  characters), on by default.
- Each changed identity keeps its saved name and type and records the saved
  ID as `importedDefinitionId`; the untouched original stays in
  `legacyEnvelope.sourceXml`. Exports write the matched ID (D091). Matches are
  silent in the UI (D098); the import report keeps them.

Implemented in `packages/legacy-dnd4e/src/definition-matching.ts`.

### D097 — Inventory, loadout and wealth are one current state

Status: accepted (2026-10-24). Product-owner decision.

Legacy `.dnd4e` files store gear as per-level `loot` transactions that
`D20Workspace.TallyLoot` sums (a later level records a sale or unequip as a
negative count), and money as per-level `_PER_LEVEL_<n>_Carried/Stored
Money` text. The builder exposed the raw rows as holdings: Hu Sheng-Ming's
level-5 Gouge and Belt of Vigor purchases showed as owned and equipped,
and equipping them edited the level-5 row that his level-6 row still
cancelled, so nothing changed.

Decision:

- Inventory, loadout and wealth (every denomination) are **one current
  state** on every surface. Players never see or reason about them per
  level, and no UI views them "at an earlier level". Every edit —
  equip/unequip, add/remove, buy/sell, quantity, coins — changes the current
  state, from any tab and at any viewed level.
- `CharacterBuild.inventory` holds only current, concrete holdings: one per
  item (same name and elements), non-negative counts, valid slots. Rules
  evaluation, the sheet, Equipment, Shop and Loadout all read it, and an
  evaluation at an earlier viewed level still carries today's holdings and
  their saved item choices (`evaluationInventory`, `build-projection.ts`).
- Imported per-level rows are kept verbatim as
  `CharacterBuild.inventoryHistory` (never read for current state). Import
  and the format-3 upgrade of stored characters
  (`CHARACTER_BUILD_FORMAT_VERSION` 2 → 3, journalled like the format-1
  upgrade) fold them with `currentInventoryHoldings`: counts sum, an
  over-equipped sum stays owned so it executes as before, items summing to
  nothing are gone, the first row's ID identifies the holding.
- Buying an owned item adds copies to that holding; an edit that makes a
  holding another item's twin joins it.
- Export to the legacy builder (best-effort, D091) writes the preserved
  history, then one delta row per changed item at the current level, so
  legacy TallyLoot sums to the current holdings; an unedited import writes
  its rows back unchanged. Holdings bought above a lowered level are
  exported at the current level.
- The current wallet is the latest stored wallet text **at or below the
  character's level** (`resolveCharacterWallet`, `walletTextLevel(text,
kind, effectiveLevel)`); edits write the character's level's key
  (`currentWalletTextKey`). Amended 2026-10-28: the first rule read the
  latest key at any level, so levelled-down legacy saves showed and edited a
  stale higher wallet (Beatrix, level 8, showed her level-10/11 "100 gp"
  over level 8's "1 pp; 48 gp"; "copy of character", level 5, showed level
  6's "15 gp" over "786 gp"), and export copied it over the real one. Native
  evidence: `GetPerLevelText(ws, null, name)` (`-Module-.cs` ~16170) reads
  only `_PER_LEVEL_<current level>_<name>`, `WritePLDetailTag` (~12068)
  saves that as the CharacterSheet `CarriedMoney`/`StoredMoney` (which
  always equals the current level's key in the player saves), and
  `D20Workspace.LevelUp` (~877–960) copies every `_PER_LEVEL_<n>_*` text to
  level n+1 while lowering a level leaves the higher keys. So raising the
  character's level (`set-effective-level`, `add-level`) carries the current
  wallet text to each new level, overwriting stale keys; lowering keeps them
  unread. Export writes the wallet keys verbatim, stale higher ones included
  (loss-free; re-import and legacy both ignore them, and legacy's own
  LevelUp overwrites them).

Implemented in `packages/character-domain/src/build.ts`,
`packages/legacy-dnd4e/src/{index,writer}.ts`,
`packages/rules-engine/src/build-projection.ts` and
`packages/sheet-model/src/index.ts`.

### D098 — Success and non-actionable states are silent

Status: accepted (2026-10-25). Product-owner decision.

"We should never display a nonactionable notification, or notification
indicating that success occurred. Success should happen cleanly and
silently."

Decision:

- No toast, banner, badge, Diagnostics group or status line reports success
  ("Imported", "N choices applied", "Authoritative rules evaluation") or a
  state the player can do nothing about.
- `.dnd4e` storage artifacts never surface as user-facing issues: dormant
  saved picks (D043) and records matched by name on import (D096) are kept
  silently for export. The import report and `EvaluatedCharacter` still
  carry them as data for diagnostics and development.
- Problems the player can act on (warnings, errors, missing content, house
  rules, content updates), progress and loading indicators, and empty states
  inside always-present controls remain.

Implemented in `apps/web/src/builder-diagnostics.ts`,
`apps/web/src/CharacterEditorPage.tsx`, `apps/web/src/import-report.ts`,
`apps/web/src/ChoiceEditors.tsx` and `apps/web/src/CharacterSheetPage.tsx`.

Amendment (2026-11-04, product owner): success is silent only when the
result is visible where the player is. The owner's clarification: success
is silent only when the operation's result is inherently obvious on screen
(importing a content pack adds a visible row to the content table); an
operation whose result is not visible where the user is needs a separate
success confirmation; when the result lands somewhere off-screen in the
current view (e.g. an imported character added to a part of the library
table that is scrolled out of view), bring it into view instead, e.g.
scroll the table to the new item.

- Settings → Restore backup puts its characters in the library, not on
  Settings, so it confirms with a plain status line under its buttons,
  "Restored N characters." ("(M to the trash)" when the backup held
  trashed ones) and an "Open library" link, also announced through the
  page's polite live region (`restoreSuccessText` in
  `apps/web/src/RestoreBackupDialog.tsx`, `SettingsPage.tsx`). It has no
  dismiss button and clears on the next restore.
- The library's Import selects the topmost imported row in the current
  sort (`firstImportedRow`, `character-library-ui.ts`), and the table
  scrolls a changed selection into view (`block: "nearest"`, so a visible
  row stays put; `CharacterLibraryTable.tsx`). No notice is shown.
- Everything else in this decision stands: no confirmation for a result
  already visible, and no non-actionable notices.

### D099 — The printed sheet has an editable, per-character layout

Status: accepted (2026-10-25), phases 0–3 implemented (phase 2, reminders,
on 2026-10-26, after phase 3). Product-owner plan
and decisions in `docs/sheet-editing-plan.md` §7.

Decision:

- A character's sheet layout is presentation, never build input: an
  optional `CharacterRecord.sheetLayout` (`SheetLayout`,
  `packages/character-domain/src/sheet-layout.ts`) beside `sheetSettings`
  and `portrait`. No schema bump; backups, export, duplicate and trash carry
  it unchanged; the rules engine and `.dnd4e` import/export never see it.
  It stores only deltas from the default sheet (`hiddenSections`,
  `shownSections` (2026-11-06 amendment below), `hiddenCards`, `shownCards`, `sectionOrder`, `sectionCopies`, `cardOrder`,
  `reminders`), so new cards and reminders get default behavior; vanished
  keys are ignored, not pruned. `normalizeSheetLayout` reads stored values
  leniently (malformed entries are dropped; an empty layout is the default).
- Item cards are the exception (owner decision 1): whether a holding prints
  its card is the holding's legacy `showPowerCard` flag, so it round-trips
  to the old builder. It is presentation, not a build edit: evaluation input
  (`evaluationInventory`) never carries it, and the sheet applies it after
  evaluation, so toggling it never re-evaluates. Legacy-cache sheets, whose
  item cards have no holding, use the layout's lists instead.
- Layout edits do not touch the library's "last modified" order (owner
  decision 5): `CharacterRepository.updateMetadata` keeps `updatedAt` when
  it only changes `sheetLayout` (`null` resets it) or `itemCardsShown`.
- Cards and sections have stable keys built in sheet-model from
  provenance, never text: `power:<definitionId>` (legacy name fallback +
  `#n`), `item:<holdingId>`, `item-set:<id>`, `companion:<id>`,
  `play:character`/`play:skills`; sections `summary` (the overview: page 1 by default, with its continuation
  pages), `scratchpad`, `reference:<features|items|power-index|rituals|profile>`,
  `cards` (every card page) and `session-notes`, in that default order. A retrained
  power is a new card and starts from defaults.
- The card deck order (`sheetCardDeck`) lives in sheet-model, and the pure
  `applySheetLayout` selects what prints: hidden cards leave the deck before
  it is cut into 9-card pages; hiding a card never removes its power from
  the scratchpad usage boxes or power index; hidden sections count no pages,
  so page numbers chain without them. Layout never computes a value.
- The print preview has View and Edit modes
  (`#/characters/<id>?preview=1&edit=1`; `?print=1` is always View; the
  builder and library link to View). Edit keeps the paper preview and puts
  the card controls on the paper (owner feedback 2026-10-25, replacing a
  "Sheet contents" checkbox panel): every card hides or shows on
  right-click, like the legacy builder's card "Hide" (keyboard: focus the
  overlay, "Hide <name>" / "Show <name>", then Enter, Space, the Menu key or
  Shift+F10); a plain click does nothing, leaving it for dragging. Owner
  follow-ups (2026-10-25): no visible per-card button and no long press —
  the ⋮ buttons were too noisy and touch screens are out of scope for now;
  and no menu while hide/show is the only card action (a menu returns only
  with a second action, e.g. Customize). Edit mode always shows hidden cards
  (the legacy one-shot "Restore Hidden Power Cards" became a "Show hidden"
  toggle, then the owner dropped the toggle): a hidden card stays in its deck
  position with its header and type bar as printed and the rest of the body
  blanked behind a large faint "Hidden" (border kept). View mode and
  printing always omit hidden cards — `beforeprint` turns Edit's reveal and
  every edit control off synchronously. The card overlays are out of flow
  (they take their card's grid area), screen-only and never inside probe
  copies, so they change no card size or fit.
- Sections are not right-clicked (owner, 2026-10-25: right-clicking an
  entire page is unintuitive). Edit's toolbar has a **Sections** button
  opening a small popover (`SheetSectionsMenu.tsx`, sharing ActionMenu's
  dismissal: Escape returns focus to the button, an outside click or Tab out
  closes) with one row per section in print order, each an ordinary
  checkbox: Overview (page 1 by default, with its continuation pages), Play
  scratchpad, each reference group, Power & item cards (every card page;
  single cards still hide by right-click) and Session notes. No row is
  locked (owner: e.g. hide the overview to reprint only some cards) and a
  group that prints nothing for this character is an ordinary row too. A
  hidden section simply does not render; hiding every section leaves an
  empty preview with no notice.
- Sections reorder (owner, 2026-10-25): drag a row (native drag and drop,
  a grip handle on each row, a focus-coloured rule marking the drop edge),
  or press Alt+Up / Alt+Down on a focused row. The order is stored as
  `sectionOrder` only when it differs from `SHEET_SECTION_IDS`; the lenient
  normalizer drops unknown ids and appends missing ones in default order.
  `SheetOverview` renders the sections in that order and chains page
  numbers through it (hidden sections count no pages; the overview's
  continuation pages stay with it and its "more reminders on page N" note
  follows).
- Play scratchpad and Session notes print no page number and take none
  (owner, 2026-10-25): the numbered sections run on as if those pages were
  not there (e.g. Overview 1, two scratchpads, cards 2–4, notes, reference
  5…), and the scratchpad's "Tracking continues on the next page…" names no
  page. Their footers keep the title and centred identity; the empty number
  column balances the grid.
- Those two rows also carry a copies stepper (− button, number field, +
  button: "Fewer copies of …" / "Copies of …" / "More copies of …"): at
  least 1 (the checkbox prints none), no maximum; a typed whole number saves
  at once and anything else reverts on blur. Stored as `sectionCopies`
  only above 1 (the normalizer drops non-integers and counts below 1); the
  section prints its whole page set that many times, one after another, at
  its place in the order. Only the grip drags a row, so the checkbox and
  field keep ordinary pointer input.
- The toolbar packs from the start (Back, View | Edit, then Edit's
  Sections and Reset; Print at the end; reordered and Reset removed by the
  2026-11-06 toolbar-cleanup amendment below), and each View | Edit option
  reserves its bold width, so the control never moves between modes. Bulk
  group toggles were dropped. Saves are silent and
  serialized (D098); only a failure shows, with a retry.
- Cards reorder (phase 3, owner decision 4 "cards move anywhere in the
  deck"; built before phase 2, which the owner postponed): in Edit mode,
  press on a card's overlay and drag it onto another card, on any page
  (native drag and drop; the card itself is the drag image and fades in
  place). A focus-coloured rule in the gap on the target card's left or
  right edge marks whether it lands before or after it; dropping on the
  first card's left half or the last card's right half moves a card to
  either end. A plain click still does nothing and right-click still
  hides/shows. Drag only for now: the owner dropped the planned Alt+Arrow
  keys (the app has almost no other key bindings). Any card moves anywhere,
  including Play data, Skills, Action Point, Second Wind and item cards, and
  hidden cards keep their place (Edit mode shows them in deck position) and
  move like any other. The order is stored as `cardOrder` (deck card keys)
  only when it differs from the default deck order; the lenient normalizer
  drops non-strings and repeats, Reset clears it, and a new order keeps
  stored keys of cards no longer in the deck after the key they followed.
  `applySheetLayout` merges it with the current deck before print cuts it
  into 9-card pages (plan §4): listed cards in stored order, a card the
  order does not list (new since it was saved) right after its nearest
  default-order predecessor, vanished keys ignored.
- Page-1 reminders show and hide (phase 2, owner-approved 2026-10-26;
  supersedes the "Action Point reminder policy (2026-10-24)"). There are
  two kinds of candidate. **Detected** reminders (the page-1 reminders as
  before) are on by default. **Riders** — reminders a power card's rider
  line (`additionalEffects`) already prints, which the old dedup removed —
  are off by default; Action Point riders are ordinary riders now (the
  `actionPointEffects` special case is gone). A reminder another page-1
  pane already shows (Conditional modifiers, defensive traits) or the
  companion card's notes show is never a candidate, so nothing prints twice
  on one page. One row per source: a source's riders fold into its detected
  row, or else into one rider row worded as the source (an item's property
  text, e.g. Gauntlets of Blood's "You gain a +2 bonus to damage rolls
  against bloodied targets"), the rider text only when the source has none.
  `withSheetOverview` emits `reminderCandidates` (`id`, `defaultShown`)
  in page order without splicing; `reminders`/`summaryReminders` are the
  default-layout result. Ids come from provenance, never text:
  `feature:<definitionId>` (`feature:<group>:<name>` without content),
  `item:<holdingId>` (an equipped item's grouped actionable properties;
  `item:name:<name>` without a holding), `effect:<sourceKey>:<provider>`
  (`sourceKey` is `def:<definitionId>`, `inv:<holdingId>` or
  `prov:<providerId>`), with `#2`… on a repeat. `SheetLayout.reminders`
  maps ids to "show"/"hide", stored only where it differs from the default
  (`withSheetReminderShown`); vanished ids are ignored, not pruned, and
  Reset clears them. `applySheetLayout` decides: an explicit hide drops a
  reminder, an explicit show keeps it, otherwise `defaultShown`. Showing a
  rider (pinning) never removes the card's line, and hiding a card never
  changes a reminder. In Edit mode, right-clicking a reminder row on page 1
  or its continuation pages toggles it with no menu (no keyboard binding,
  owner); rows that are off stay in place in their category, faded, with no
  "Hidden" mark (owner, 2026-10-26: the fade is enough). Edit mode
  fits page 1 with those rows included, so it may run longer than the
  print. View mode and print (`beforeprint`) show only rows that are on,
  without edit behaviour; probe copies never carry it. Toggling never
  re-evaluates. Custom reminders, provenance hints, per-row or per-section
  reset, starring and reminder ordering were not approved.
  Concrete values (owner, 2026-11-05; D112): a reminder that only vaguely
  mentions a bonus states the value at the character's level and abilities,
  or goes when the bonus is already in the numbers.
- A monk full discipline's movement technique prints once, on the
  discipline's card (owner decision 2026-10-28, a layout choice, not a
  rules one): `deckPowerCards` drops the technique's own card from the deck
  (print and screen sheet) when an owned power's card carries it as
  `SheetCard.movementTechnique`. Legacy prints both (PowerCard
  `MonkMovementTechnique` plus the technique's own card). A technique the
  character owns without its discipline keeps its card, and the technique
  stays in `model.powers`, so page-1 lists and the power index are
  unchanged. Builder detail panes already show it only inside the
  discipline's card.
- The Play data card's Defenses line shows only defenses that always apply
  (owner decision 2026-11-05, on Natan, whose defenses ran off the card;
  for every character, not only on overflow): "the card's Defenses line
  shows only unconditional defenses: resistances, immunities,
  vulnerabilities, save bonuses that always apply … Conditional defenses …
  go to page 1 … once … When the character has any conditional defenses,
  the card's line ends with a short pointer." One line replaces the
  Defenses, Saves, Resistances, Vulnerabilities, Immunities and Other
  lines: each kind keeps its leading word once ("Resist 11 necrotic, 11
  radiant"), then the evaluated save total ("+1 to saves") and death-save
  total, then "conditional defenses in Conditional modifiers" (the page-1
  pane's heading, `CONDITIONAL_MODIFIERS_HEADING`); a line with only
  conditional defenses is just the pointer, capitalized. The page-1
  destination is the existing Conditional modifiers pane, which already
  lists every resistance, save bonus and conditional defense bonus with its
  value and source, above the reminders: no reminder rows are added, since
  they would repeat the pane on the same page. Conditional means the
  evaluated contribution is a conditional statadd
  (`DefensiveTrait.conditional`, from `defensiveStatTraits`) or a
  `defenses`-surface conditional modifier; a feature's or item's own
  defense clause (`DefensiveTrait.authored`, e.g. Timeless Body, Child of
  the Night) has no evaluated condition, so it also stays on page 1 behind
  the pointer. `playDataDefenseLine` (`sheet-model/src/play-data-defenses.ts`)
  builds the line; Initiative, Speed and Allies lines are unchanged. With
  it, the reminder dedup reads a pane bonus to all four defenses as one to
  "defenses" (`reminder-coverage.ts`), so Natan's Astral Majesty, Aversion
  staff and Cloak of Distortion reminders no longer repeat the pane.
- Amendment (owner, 2026-11-06; the rule recorded as D117): "we should
  avoid hiding features like this behind right click unless there is no
  main-UI alternative." This supersedes "no visible per-card button" above
  (the 2026-10-25 objection was to noisy ⋮ menu buttons): in Edit mode
  every card and every page-1 reminder row (including riders that are off
  by default) has a small eye toggle — eye while it prints, eye-off while
  hidden — at the card's top-right corner or the row's end, labelled
  "Hide <name>" / "Show <name>" (`SheetEditToggle` in `SheetEditTarget.tsx`).
  Right-click stays a shortcut for the same `onToggle` (one action, so they
  cannot drift); still no menu. The toggle is the one keyboard control: the
  card overlay is no longer focusable (Enter/Space press the toggle; the
  Menu key and Shift+F10 raise its contextmenu event), and reminder rows,
  which had no keyboard path, now have one. A card's toggle is a sibling of
  its draggable overlay in the same grid area, never inside it, so pressing
  it cannot start a drag. Both toggles are absolutely positioned (out of
  flow), `print-excluded`, exist only while Edit mode is on and not
  printing, and never appear in probe copies, so card fitting and page-1
  measuring are unchanged.
- Amendment (owner, 2026-11-06, later the same day): "The eye icon in
  sheet edit hides the [E] [D] [W] icons in the top right of utility
  powers. I think we could remove those icons, and just put a 'right click
  to hide card' note somewhere in the top bar in edit mode." The eye
  toggles are removed from cards and reminder rows (and the `eye-off`
  icon with them). Instead Edit mode's toolbar tools end with muted helper
  text, "Right-click a card or reminder to hide or show it; drag cards to
  reorder." (`.sheet-edit-hint`; the toolbar is screen-only, so it never
  prints; drag-to-reorder was explained nowhere visible, so the hint names
  it). The card overlay is again the focusable `role="button"` it was
  before (Enter, Space, the Menu key or Shift+F10 toggle it; focus stays on
  the sheet). Reminder rows are right-click only again, as before the eye
  toggles. This is D117's main-UI alternative for sheet Edit mode: the
  action is still right-click, but the visible UI says so.
- Amendment (owner, 2026-11-06): "Enabled by default: overview,
  scratchpad, power and item cards. Everything else disabled by default."
  Sections now have a default visibility, one table beside
  `SHEET_SECTION_IDS`: `SHEET_SECTION_DEFAULT_SHOWN` in
  `character-domain/src/sheet-layout.ts` (`summary`, `scratchpad`,
  `cards` shown; the five `reference:*` groups and `session-notes`
  hidden). The layout stores deltas from it the way cards do:
  `hiddenSections` keeps meaning default-shown sections the player turned
  off, and a new optional `shownSections` lists default-hidden sections
  they turned on (`withSheetSectionShown` writes the right list,
  `sheetSectionShown` reads one section, sheet-model
  `sheetHiddenSections` the whole set `applySheetLayout` and
  `SheetOverview`'s no-layout default use). An id in the other default's
  list (an older save's `hiddenSections: ["reference:features"]`) is inert.
  No layout version bump: the field is optional and an older reader's
  `normalizeSheetLayout` drops it (it would just print its own defaults).
  Existing characters are not migrated (owner): one without explicit
  choices switches to the new defaults, and Reset returned to them (Reset
  is removed below). Copies steppers are unchanged; the layout stays
  native-only, so `.dnd4e` export is unaffected.
- Amendment (owner, 2026-11-06, toolbar cleanup): "The sections and reset
  buttons in the statusbar are a different height than the view/edit
  buttons", "the word 'sheet' on the top left is kind of irrelevant", "the
  'print' icon is way off on the right side, and it wraps around due to
  the 'right click a card...' text". The toolbar is now, from the start,
  Back, Print, View | Edit, then in Edit mode Sections and the hint. Print
  sits beside Back: both are page actions (leave, print) as icon buttons,
  and View | Edit stays next to the Sections menu and hint it reveals, so
  Edit's tools appear right after the control that brings them and nothing
  before them moves between modes. The hint takes the rest of the row and
  drops to its own line when narrow, never pushing a button. Back, Print
  and Sections share `.sheet-toolbar-button`, sized with the View | Edit
  options by one rule (`--sheet-toolbar-control-height`, block padding
  0); before, each had its own padding and line height (base button,
  2rem icon-only button, 2.1rem segmented option). The visible "Sheet"
  legend is gone (the group keeps "Sheet mode" as its accessible name).
  Back's tooltip and accessible name name its destination
  (`sheetBackLabel` in `routes.ts`, from the entry's `previousHash`
  record): "Return to builder" (any character's builder, or the
  direct-open fallback to this character's builder), "Return to library",
  "Return to settings", "Return to sheet". The global Reset is removed
  with its arm-then-confirm handler (owner: players edit the sheet
  progressively, so resetting to defaults is not a real use case); undo a
  choice by toggling it back.
- Amendment (owner, 2026-11-16): "the original builder actually shows the
  equipment page by default … have Equipment be a separate section … and
  have it display as the 2nd page (ideally being double sided printed
  with the 1st page)." The `reference:items` section (currency, Worn/Held
  and Carried Items with encumbrance, proficiencies) is now the Equipment
  page: Sections-menu label "Equipment", its pages titled, headed and
  footed "Equipment" rather than "Character Reference" (its reference
  group is "Equipment"). It is shown by default and is the default second
  section: `SHEET_SECTION_IDS` is summary, Equipment, scratchpad, the
  other reference groups, cards, session notes. The id stays
  `reference:items` (stored layouts name it; no migration). Stored
  layouts keep their choices: a `shownSections` entry for it (turned on
  under the old default) is now inert and it still prints; hiding it
  stores `hiddenSections`; a stored `sectionOrder` keeps it where the
  player had it. Duplex parity is not enforced: the Equipment page
  follows the overview and its continuation pages with no blank page
  inserted, so it backs page 1 only when the overview has no
  continuation. The legacy viewer's default portrait sheet was likewise
  two pages, its page 2 holding Powers, Other Equipment, Coins and
  Wealth, Magic Items, Rituals, the portrait and the character notes
  (`PageLayout.GetDefaultLayout`, `PortraitPage2`).

Implemented in `packages/character-domain/src/sheet-layout.ts`,
`packages/browser-storage/src/character-repository.ts`,
`packages/sheet-model/src/{card-deck,sheet-layout,overview}.ts`,
`apps/web/src/{CharacterSheetPage,SheetEditTarget,SheetSectionsMenu,SheetOverview}.tsx`
and `apps/web/src/routes.ts`.

### D100 — Swordmage Warding counts once; hand slots follow native CharLootSlot

Status: accepted (2026-10-26), owner-approved player bug fix.

Context: a swordmage wielding a longsword and wrist razors got Swordmage
Warding twice (+6 AC). The current WotC record adds the warding to AC in
two untyped statadds, one for a light blade and one for a heavy blade, so
both fire when both are wielded; older WotC data typed both lines
"Swordmage Warding" (SampleHeroes `GeranHulmaster.dnd4e`). Legacy counts it
once even with the untyped lines: native `CalculateStatAddValue` evaluates a
linked stat against the parent stat's `type_max`, so the second
"Swordmage Warding"-typed link adds 0 (`sample-chars/DV.dnd4e`: AC 26 with a
longsword and arms-worn wrist razors; the 2 above modern's 24 is an old
CBLoader Wrist Razors `DUAL-WIELDING:` +2 line the current part removed).
The modern stat table applied type caps within one stat only, so the
correction below reproduced the native result for this feature
(superseded by D103: the engine now shares the caps and the correction is
gone).
Separately, the modern `SLOT:` selector compared the raw
`Item Slot` ("Off-hand") with "off hand", so `SLOT:off hand` (Swordmage
Warding's +3, Brawler Style, Brawler Guard, Guarded Flourish, Improved
Swordmage Armor) never matched.

Decision:

- A content correction (`content/corrections/90-4ecb-corrections.part`)
  typed both AC lines "Swordmage Warding", so the bonus counted once,
  as native does (D091: the class feature grants one field, +1 or +3).
  (Superseded by D103: removed; the generic statlink rule counts it once,
  and under that rule the typed lines would have added nothing.)
- `SLOT:` compares native `CharLootSlot` (`legacyLootSlots` in
  `rules-engine/src/item-fields.ts`), so a shield, an off-hand weapon, two
  of one weapon or a two-handed weapon fills the off hand, as native does.
- The legacy loot `_AlternateSlot` flag (wrist razors on the arms) stays
  where the importer already keeps it, in the holding's loot overrides; the
  evaluator reads it there, as it reads `augment`. Export is unchanged and
  loss-free. There is no builder control to move an item to its alternate
  slot yet; that UI waits for an owner decision. (Superseded by D101: the
  loadout is now the source of all three hand facts.)

### D101 — The loadout is the source of the main hand, alternate slot and two-handed use

Status: accepted (2026-10-27), owner-approved (part 1 of the Equipment-tab
slot work; size rules and unwieldable weapons follow separately).

Context: D100's `CharLootSlot` read three facts only from imported legacy
data: the loot `_AlternateSlot` flag, `_INTERNAL_MainHandWeapon` and
`_INTERNAL_VersatileUsedTwoHanded`. Placement in our own Equipment tab never
fed them, so Wrist Razors placed in the main hand still counted as off-hand,
natively built characters could never wear them on the arms, and nothing
could wield a versatile weapon two-handed. Native sets all three while
equipping: `EquipDescription.Equip` (RulesEngineCommon) sets
`_INTERNAL_VersatileUsedTwoHanded` to 1 or 0 on any hand-slot equip (the
"two-handed" versatile candidate) and passes `in_alt_slot` when the slot
name contains the item's `_AlternateSlot`; `D20Workspace.AddLoot` /
`AddEquippedLoot` (D20Workspace.cs ~3290–3390) set
`_INTERNAL_MainHandWeapon` to the item whenever an `ItemSlot` "off-hand"
item is equipped; `CharLootItemSlot` offers the Item Slot plus
`_AlternateSlot` (only Wrist Razors → Arms, Spiked gauntlet → Hands and
Dantrag's Bracers → Feet carry one).

Decision:

- The loadout resolver moves to `rules-engine/src/loadout-slots.ts` (sheet-model
  and the web app re-export it), so the evaluator, the Equipment tab and the
  sheet place holdings with one function. An item's `_AlternateSlot` is a
  slot candidate; a double-click never defaults to it.
- `legacyLoadoutState` derives the native facts from the resolved loadout:
  the holding alone in the main hand (not a weapon in both hands, as native
  sets the text only for off-hand items) is `_INTERNAL_MainHandWeapon`, a
  holding placed in its alternate slot is worn there, and a versatile
  weapon in both hands is used two-handed. `CharLootSlot` and the power
  rows (hand order and the versatile +1 damage/requirements) read them from
  there, never from the raw text strings or loot overrides.
- Two-handed use is per holding (native keeps one character-wide text
  string): `BuildInventoryEntry.wieldedTwoHanded`, set by the
  `set-inventory-wielding` command, which also moves an exactly placed
  holding into both hands (displacing what held them) or out of the off hand.
  The Equipment tab offers it as a right-click "Wield two-handed" menu item
  on a versatile weapon's inventory row or loadout slot.
- Imported holdings without exact slots (legacy equip counts) are placed by
  the resolver from the imported state, as native `CharLootSlot` would show
  them: a loot flagged `_AlternateSlot` in its alternate slot, a versatile
  weapon in both hands when `_INTERNAL_VersatileUsedTwoHanded` is set and the
  holding has no modern choice, a one-handed item in the main hand, else the
  `_INTERNAL_MainHandWeapon` item, other off-hand items in the off hand. An
  imported holding that cannot be placed keeps its legacy state so it stays
  rules-active. Once a holding has exact slots or a wielding choice, the
  legacy encodings no longer apply to it; nothing needs migrating.
- Export (`withLegacyLoadoutState`, via `legacyExportedBuild`) writes the
  loadout back as `_AlternateSlot` ("1", or "0" over an earlier imported
  "1"), `_INTERNAL_MainHandWeapon` and `_INTERNAL_VersatileUsedTwoHanded`.
  A loadout nobody placed by hand is written back as imported. Per-holding
  two-handed use exports as the one native flag, so a re-import applies it
  to every versatile weapon, as native does.

### D102 — The loadout applies the character's size; unwieldable weapons are a house rule

Status: accepted (2026-10-27), owner-approved (part 2 of the Equipment-tab
slot work).

Context: after D101 the Equipment tab's slot logic (`inventoryRequiresBothHands`,
the Loadout selects, double-click equip, `set-inventory-wielding`) read only
the record's Item Slot, while the evaluator's `SLOT:` matching applies native
`ItemSlot` (`-Module-.cs` ~19019): a halfling's longsword sat in the main hand
with a free off hand, but the engine counted it as two-handed. Native
`ItemSlot` returns an empty slot for a weapon the character can't wield (a
non-small two-handed weapon for a Small character; a Large weapon without
`CanUseLargeWeapons`), and native `ValidateEquip` (~20144) then refuses to
equip it. Native `BuildWeaponsList` (~22312) lists every owned weapon for
power rows regardless of slot.

Decision:

- The evaluator exposes the size facts native `ItemSlot` reads as
  `EvaluatedCharacter.loadoutSlotContext` (Small, Oversized, One Size
  Larger, Ambidextrous; cache v64). The loadout resolver takes them through
  `loadoutContext(textStrings, slotContext)` and applies `legacyItemSlot` to
  the hands a weapon fills: a Small character holds a non-small versatile
  weapon in both hands, One Size Larger holds a two-handed weapon in one.
  The Equipment tab, the sheet and the evaluator pass the same facts.
- A weapon placed in one hand that now needs both (saved before the loadout
  knew the character's size) also fills the other hand when it is free; the
  durable build changes only on the next loadout edit.
- Staff-as-off-hand and Ambidextrous only rename the slot `SLOT:` compares;
  loadout placement ignores them.
- The right-click "Wield two-handed" item is offered only where the player
  chooses (amended 2026-11-04, below): a versatile weapon whose two-handed
  use the character's size forces has no such item.
- Unlike native, a weapon the character can't wield may still be placed
  (owner decision: allow with an issue). It fills the hands its record
  names, and the builder raises one house-rule character issue per equipped
  weapon (`unwieldableWeaponIssues`, via `withCharacterIssues`) naming the
  weapon and why. Its attack rows stay, as native lists every owned weapon.

Follow-up (2026-10-27, cache v65): power rows now apply native
`IsProficient`'s size rule too. A Large weapon has no proficiency without
`CanUseLargeWeapons`, and with it the weapon is matched by its normalized
name (no " (large)").

Amended 2026-11-04 (owner, visual review): the checked, inert "Wield
two-handed" item on a weapon the character's size forces into both hands
is dropped. Owner: "We don't need a special 'wield two handed' version of
the right click popup. It can just be 'wield' as usual. We're not asking the
user to choose between wield 2 handed and wield 1 handed." When size forces
the hands (`inventoryForcedTwoHanded`: a Small character's non-small
versatile weapon), the weapon gets no two-handed menu item and is wielded
like any other; One Size Larger's two-handed weapon in one hand is not
versatile and never had one. A Medium character's versatile weapon keeps
the checkable item.

### D103 — A statlink shares its parent stat's type caps

Status: accepted (2026-10-27), owner-approved (follow-up to D100).

Context: native `CalculateStatValue` (D20RulesEngine `-Module-.cs`
~36160) adds a stat's statadds in order, each typed one through
`AddStatValue` (~36000) against one per-type cap list (`type_max`). A
statadd whose value links another stat (`+X`, `-X`, a bare name,
`ABILITYMOD(X)`; `ParseStatAdd` ~31955 allows only a ±1 multiplier) is
valued by `CalculateStatAddValue` (~36137), which evaluates the linked
stat with the PARENT's cap list. The linked stat's typed bonuses therefore
compete with the parent's: AC's two untyped links to Swordmage Warding
(typed "Swordmage Warding" inside) add it once (`sample-chars/DV.dnd4e`),
a skill's own feat bonus does not stack with a feat bonus in its "Misc"
stat, and Passive Perception's item bonus does not stack with Perception's.
The result is then added under the link's own type, so a link typed like
its linked stat's bonuses adds nothing (the cap already holds the value);
that is why D100's typed correction could not survive this rule. A typed
literal `value="0"` zeroes its type for good (`SetStatToZero` ~36063).
The modern stat table evaluated every link independently and capped types
within one stat only.

Decision:

- `StatAccumulator` (`rules-engine/src/stats.ts`) evaluates a stat in
  order with native `AddStatValue`/`SetStatToZero` caps and evaluates
  every link against the parent's caps. A stat evaluated on its own (its
  sheet value, a stand-alone link display) starts its own caps, as native
  does with a null `type_max`.
- Provenance keeps applied contributions summing to the total: an untyped
  `+` link is credited with what its pieces actually added (a link whose
  pieces are all capped is "typed-stacking" at 0); a typed or transformed
  link is credited with its result.
- D100's Swordmage Warding content correction is removed.
- Native also drops zero/non-zero-gated statadds inside a linked stat; no
  linked stat in the content carries one, so the modern zero gate is kept
  unchanged. (Superseded by D104: the engine now drops them, as native.)

Cache v66.

### D104 — Conditions the engine never decided are audited; native gates and dual wielding

Status: accepted (2026-10-28), owner-approved postmortem step 1 (follow-up to
D100: `SLOT:off hand` never matched and nothing noticed).

Context: `pnpm audit:selectors` (private corpus) traces every condition the
evaluator decides (opt-in `condition-trace.ts` on `equipmentPredicate`,
`requires`, zero/non-zero/`statmin` gates, statlinks, select categories)
over the 43 sample characters and about 2,100 generated equipment probes,
and flags operands that are never true, never false or unrecognized. It
found engine gaps against native D20RulesEngine:

- `statmin` (Superior Defense) was parsed but never evaluated. Native
  `StatAddApplies` (`-Module-.cs` ~36109) drops the statadd while the named
  stat is below the number.
- Zero/non-zero gates were decided in order against the running untyped
  sum. Native `CalculateStatValue` (~36160–36270) keeps gated statadds out
  of the sum, adds them untyped and uncapped, and picks the non-zero group
  when the finished sum is non-zero, else the zero group; a linked stat's
  gated statadds land in locals that are never added. An untyped literal
  `0` sets the stat to 0 and ends it (~36222).
- `MINONEMOD(X)`/`HALFMOD(X)` statadd values (Storm Adept, Shared
  Prescience) were read as links to a stat of that name. Native
  `ParseStatAdd` (~31955) reads them as X's ability modifier, at least 1 /
  halved.
- `DUAL-WIELDING:` counted any two equipped weapons and matched multi-group
  operands by assigning one weapon per group. Native `IsDualWielding`
  (D20Workspace.cs, `DWSlotEquipped` ~18860) needs a non-armor item whose
  ItemSlot is off-hand plus a one-hand one (or two off-hand items;
  Ambidextrous makes one-hand items off-hand), or a lone double weapon;
  `DualWieldingConditional` (~19300) then requires every equipped weapon's
  Group to be in the operand list, and special-cases `rapier-blade`
  (a rapier with an off-hand light blade, Bladestorm Technique).
- `DEFENSIVE:` (the Level 1 record's AC +1) held for any equipped Defensive
  weapon. Native `WieldingDefensive` (~19206) needs dual wielding and
  proficiency with the Defensive weapon (staff read as the Quarterstaff);
  PHB2's Defensive property agrees.
- A group item set's party count (the "<set> Set Count" textstring) never
  reached the "<set> Set Count" stat its benefits link. Native
  `GroupSetCounts` (~19691) adds it while a piece is equipped and the
  textstring exists.

Decision: implement each as native does (cache v67). The audit stays as a
standing check; a flagged operand is fixed or listed in its `TRIAGED` table
with a reason. Content typos it found (misspelled `modify` targets such as
"Predator's Strike", Stalwart Assault's "constition modifier") fail in
native too and wait for an owner decision on corrections.

Consequence: Drizzt (SampleHeroes, older builder) now gets Cross-Body Parry
and Blade Dance's Dexterity damage with two scimitars, as native code and
the power text ("two light blades, two heavy blades, or a heavy blade and a
light blade") say; his cached rows omit it. The cause in that older save is
not established.

### D105 — Departures from native behavior that the rules require

Status: accepted (2026-10-28), owner-approved review of every D091-cited
departure (AGENTS.md: follow legacy unless it is inconsistent with the
rules). Page numbers are PDF page indexes of the 4eBooks rulebooks.

Context: the engine diverged from recovered native behavior in a dozen
places, citing D091 ("the new builder wins"). D091 is about which way export
compatibility must hold, not about overriding the oracle. Each departure was
re-checked against the printed rules: those where native contradicts the text
change or stay modern, the rest revert to native.

Decision — the builder departs from native here (cache v83):

- **Reactive Shot** (Martial Power 2 p41, "Strength (thrown weapon) or
  Dexterity"): a thrown weapon uses Strength for attack and damage, any
  other weapon Dexterity for both. Native WhichAttack (`-Module-.cs`
  ~23628) gives a bow a Dexterity attack but Strength damage; modern took
  the higher of the two. `thrownWeaponAlternative` in content-domain
  `power-text.ts` (parsed at pack build).
- **A `Weapon` rider counts once per attack** (PHB p81 Giant's Wake, p84
  Fangs of Steel): native CalcMisc (~25992) adds a matching rider once per
  `Weapon` field, so a power repeating it under its secondary Hit adds it
  twice to every attack. `native-power-field-bonuses.ts`.
- **Psionic Dabbler** (PHB3 p195): grants 2/4/6 power points by the swapped
  at-will's level. Its own `modify` makes the power Encounter, so native
  `Psionics` (~16312) counts nothing wherever that modify reaches the power
  (it targets the last `replace` slot's child; no save shows which slot a
  swap lands in). `psionics.ts` counts the power the feat swapped in by its
  record's own Power Usage either way.
- **Armor Specialization (Chainmail)** (PHB p202) and **Battle Agility**
  (Martial Power 2 p24) remove only the chain/scale check penalty: their
  untyped literal `Armor Penalty 0` also zeroed a heavy shield's -2 (D104).
  Content correction typed `Chain`/`Scale`, as Armor Supremacy and Eladrin
  Armor are (`content/corrections/9E-rules-divergences.part`).
- **Weapon damage riders native's table misses**: Smashing Hammer (Martial
  Power p20), Earthfast Assault and Stonechannel Strike (p124), Press Forward
  and Keystone Collapse (p28), Brutal Rebuke (p15), Titan's Hammer (p24),
  Barreling Swing (Martial Power 2 p28), Skullcrusher (PHB p85; its record
  says "the target is blinded" where native's table line reads "your
  enemy"), plus Storm of Blows (PHB p82), Fangs of Steel (p84), Elegant
  Strike (Divine Power p96) and Reaping Lunge (Martial Power p27). Native
  WeaponBonuses (~25976) matches exact texts, so these add nothing although
  each power grants the modifier. They get CBLoader's own `<power
ID>,<group> group:damage` statadds in `9E-rules-divergences.part`; the
  former code superset in `native-power-field-bonuses.ts` is gone. The eight
  siblings CBLoader parts already cover (Driving Flurry, Gale of Steel,
  Agonizing Assault, Assured Strike, Protective Sweep, Meticulous Stab,
  Cross-Body Parry, Blade Dance) are unchanged.

Kept modern, where native contradicts the text or nullifies the feature:

- **Fight On** (Martial Power 2 p143): Inspiring Word gets its extra use;
  native's twice-per-encounter match returns before `_ADDITIONAL_USES`.
- **Ardent Surge** (PHB3 p24): 2 uses (3 from 16th). Native's exact Special
  compare fails only on CBLoader's line-broken text; on stock data it gives 2.
- **Faervian**: keeps all five `_ImplementForPower` sources; native's
  load-time self-`modify` keeps only the last, while the item says any
  implement class may use it.
- **Chilling Cloud** at 21+: keeps the cold damage type that native's by-name
  rewrite drops (its Hit names cold; display only).
- **Bare "Highest ability" attack lines**: resolve to the highest score.
  Trey Spectre 12's saved Sohei Flurry row (Wisdom, +18) shows legacy does
  the same, so this may not be a departure.
- **"+ primary ability modifier" damage** (Elemental Eruption, Soul
  Scourge): resolves like "Primary ability"; native's unknown "primary"
  stat adds 0.
- **`_ImplementAsClass`** is read as an alias of `_ImplementForClass`:
  native reads only the latter, so Avernian Knight's Melee Implement ("use
  any melee weapon as a warlock implement") did nothing.
- **"+N bonus and XdY" increase lines** (Sun Flare, Improved Razor Storm):
  the dice after the bonus are read; native parses from the first digit.
- **Parenthetical weapon terms in damage** (added 2026-10-28, cache v88;
  owner-confirmed):
  native CalcDamage (~24760) stops at the first term that is not followed by
  "+", so Eruption of Steel's "2[W] (main weapon) + 2[W] (off-hand weapon) +
  Strength modifier + Dexterity modifier" (Martial Power 2) deals 2[W] alone,
  and Deceptive Steel's "2[W] (off-hand) + Strength modifier" and Binding
  Cahulaks' "1[W] + 1[W] (off-hand end) + Strength modifier" lose Strength.
  Native ParseWeaponDmg (~24133) also uses the main die for "(off-hand)" and
  "(off-hand end)". The builder reads every term and rolls those two with the
  off-hand weapon (a double weapon's other end), as the power text says.
- **"+ <ability> (off-hand weapon)" damage terms**: native looks up a stat
  named "<ability> (off-hand weapon)", which does not exist (adds 0); the
  builder adds the ability modifier. No current record has such a term.
- **Conditional reminders of linked statadds** (2026-10-28): a reminder
  states the bonus the statadd would add, with its `-` sign and
  HALFMOD/MINONEMOD. Native `BuildConditionalString` (BasicUtils.cs ~149)
  prints the linked stat's stand-alone value (or ability modifier) without
  them, which would state a different bonus than the one the rule grants.
  No content conditional has a negative or HALF/MINONE link today, so no
  shown number changes (`StatAccumulator.#raw` in `stats.ts`).
- **A holy symbol worn in the holy symbol slot runs its rules** (PHB p62,
  "a cleric wearing or holding a magic holy symbol"; added 2026-10-28 with
  queue item 4; owner-confirmed 2026-10-28). Native keeps that slot as the
  `_INTERNAL_EquippedSymbol` text string outside the equip count
  (`D20Workspace.AddEquippedLoot`, `EquipHolySymbol`), so `ShouldExecute`
  skipped a worn-only standalone symbol's own statadds (Symbol of Courage's
  save bonus). The modern loadout follows native otherwise: the slot is not
  a hand for `SLOT:` selectors, exports as equip-count 0 plus the text
  string, and native `comes_before` lists its rows as equipped.
- **A WeaponEquiv row keeps its item's own Critical** (owner-confirmed
  2026-10-28): loot that attacks as its WeaponEquiv weapon (e.g. a Rod of
  Smiting as a mace) shows the item's Critical (+1d10 force per plus), not
  the equivalent weapon's. Native power stats never read Critical; the item
  text grants its critical to attacks made with it.
- **A retrained theme's later features are lost** (Neverwinter Campaign
  Setting, "Changing Themes": "When you do lose a theme, you lose all the
  features that it granted to you"; added 2026-10-28 with the new-saves
  pass). Mellivora-L7 took Explorer at level 1 and retrained it to Gladiator
  at level 2 (`replaces=` the Explorer element), yet legacy still lists
  "Level 5 Explorer Feature" in its level-5 tally and applies its +2
  `Endurance Misc` (legacy Endurance 9, builder 7): native keeps the grants
  the replaced level-1 element schedules for later levels. The builder drops
  every feature of the replaced theme. Inferred from the save, not traced
  in native code.

- **Power text native reads that contradict the power** (added 2026-10-29
  with queue item 12, the unconsumed power-text sweep, `POWER_TEXT_VERSION`
  4, cache v97; owner-confirmed 2026-10-29). Native CalcDamage's "+" chain,
  LevelIncrease's "Level N:" texts anywhere, theme "Level N" header fields
  and CalcStatVsDefense's sign after any stat word are now followed
  (`docs/rules-engine.md`, audit doc rows), except where the power text
  disagrees:
  - a hit with no "damage" word, or with a sentence before its first
    "damage", still deals its dice (native deals none);
  - a later line starting (after indentation) "Level 13/17/23/26/27:" steps
    there (native reads only 5/11/15/21/25); a level step's text is cut at
    its first "damage" (native's uncut "Level 21:" text adds Magic Weapon's
    "+2 power bonus to attack rolls" to damage); Goring Charge at 21st level
    is unchanged;
  - "3[W] + Strength (melee) or Dexterity (ranged) modifier damage" (Wolf
    Howl Strike, Deadly Nightshade, Blood for Blood, Bloodfury Rampage,
    Rattle the Senses): the ranged row deals the weapon dice + Dexterity;
    native reads "Dexterity (ranged) modifier" alone;
  - a theme power's "Level N" header Hit "As above, but …" (Cruel Decree,
    Wildfire Bolt, Mind Clash, Unnerving Suggestion) keeps the main Hit's
    damage; native parses the changed rider ("+4 power bonus to damage
    rolls") as the damage expression;
  - a "+N bonus to …"/"penalty to …" of prose before the first "damage" is
    not a damage term (native's chain would add it);
  - a "(melee) or (ranged)" hit's ranged clause is the part naming
    "(ranged", not the text after its last " or ";
  - "1d4 squares" (Winds of Woe, Call of the Plague) is a push/pull
    distance, not damage.
    Knockdown Assault's by-name ability-only damage is gone: its "Strength
    modifier damage" is the generic flat Strength damage (parity identical).
- **A ki focus's enhancement needs weapon proficiency on weapon attacks**
  (PHB3 p. 203 "Ki Focuses": "You can add its enhancement bonus to the
  attack rolls and the damage rolls of weapon attacks you make using a
  weapon with which you have proficiency"; added 2026-10-31 with queue item
  14, cache v103). Native `BuildKiList` (`-Module-.cs` ~22237) pairs every
  owned weapon base with the equipped ki focus, and `CalcBAB` (~24032) and
  `CalcDamage` (~24957) add `EnhancementBonus` (the ki focus, through
  `WeaponEnchant`) with no proficiency check, so a "Ki Focused Longsword +1"
  Melee Basic Attack row added +1 for a monk without Longsword proficiency.
  The builder keeps the row but drops the ki focus enhancement on a weapon
  power that is not also an Implement power. A plain magic weapon the
  character is not proficient with still adds its own enhancement (the
  rules gate only the proficiency bonus), as native does. No sample
  character owns such a row; parity is unchanged.
- **A binder's level-27 pact power replaces the level-13 one** (Heroes of
  Shadow p75, Level 27 Pact Encounter Power: "This new power replaces the
  encounter attack power you gained at 13th level"; added 2026-10-31 with
  queue item 15, cache v105). The level-27 class features name the level-13
  power as their power-replace LOSE ("ID_FMP_POWER_13911:ID_FMP_POWER_13908"),
  but native `CheckReplaceElem` (`-Module-.cs` ~16765) keeps any power a
  power-replace gained out of every replace list, so native never makes the
  swap. The builder's automatic power-replace swap may take a swap's gain.
- **A power-replace's named gain skips the power's prerequisite** (Skald
  Training, "You swap your majestic word for the skald's aura power"; queue
  item 15, cache v105). Native Chooses the GAIN as the replacement choice's
  pick, whose legality reads Skald's Aura's "Skald" prerequisite, so a
  non-skald bard taking the feat would be house-ruled. The feat gives the
  power; the prerequisite limits picking it as a class power. Lily (a
  Cunning Bard with Skald Training) is the one sample it touches: her swap
  raises no prerequisite error.
- **Hybrid Arena Training gets the improvised-weapon rules** (Dark Sun
  Campaign Setting p. 85, Arena Training: "You treat all weapons with which
  you are not proficient as improvised weapons. You gain a +2 proficiency
  bonus to attack rolls with improvised weapons. Your attacks with
  one-handed improvised weapons deal 1d8 damage, and your attacks with
  two-handed improvised weapons deal 1d10 damage"; PHB3: a "(hybrid)"
  feature counts as the full feature; owner-approved 2026-11-05, cache
  v111). Native `ArenaTrainingImprovisedWeapon` (`-Module-.cs` ~23941-23962)
  keys only on the class feature `ID_FMP_CLASS_FEATURE_2893`, so the
  community "Arena Training (Hybrid)" / "Expanded Arena Training (Hybrid)"
  records (which copy the text, AC statadd and arena weapon picks and grant
  the `ID_INTERNAL_COUNTSASFEATURE_ARENA_TRAINING` CountsAsFeature) got
  only the AC bonus. `powers.ts` `hasArenaTraining` also matches that
  CountsAsFeature (`EXCEPTION_IDS.arenaTrainingCountsAs`); a character with
  both applies the rule once. No sample character owns either hybrid
  record; parity is unchanged.
- **Former-class picks stay dormant (owner, 2026-10-29).** The legacy builder
  keeps a house-rule pick active after a class change even when its slot is
  switched off and not shown in its power list (Erdan 11: seven Invoker powers
  on a Hunter print on the legacy sheet). Modern keeps them dormant and silent
  (D043); parity baselines the difference.

Consequence: no sample character owns a changed power or feature, so parity
is unchanged. Code comments that cite these departures cite D105; D093
(power requirements) and D095 (summoned creatures) stay as decided.

### D106 — Earlier-level prerequisite snapshots carry no inventory

Status: accepted (2026-10-28), owner decision (follows D097; D091 divergence).

Context: a pick made at level L is checked against a nested "character at
level L" evaluation (`prerequisiteScopeAt` in `rules-engine/src/evaluator.ts`).
Since D097 every holding enters at level 1, and the snapshot's input and
cache key carried the whole inventory and every rules text string, so any
equipment, loadout, item-set or `USAGE_` edit recomputed one nested
evaluation per earlier level (about 5 s cold in the browser for a level-9
character). Native `UpdateInternal` (D20Workspace.cs ~137-268) records each
level's element bitmask before `TallyLoot`/`EquipLoot` and re-records only
the latest level after loot; `CheckOnePrereq` (`-Module-.cs` ~30077) tests
`HasRulesElement(char, elem, level)` against that per-level bitmask and a
pre-loot ability cache, so native earlier levels see no item grants at all.

Decision:

- An earlier level's snapshot evaluates the build through that level with
  `inventory: []`, without occurrences stored beneath an item, and with only
  the text strings the nested pass reads (`select default="[KEY]"` keys from
  the content, `PowersAsClass`). Its cache key is that reduced input.
- The scope adds what the character's items grant now (inventory-kind
  occurrences and their descendants from the current evaluation) to its owned
  definitions and dynamic categories. Items therefore count toward
  earlier-level picks exactly as before D106, deliberately unlike native: a
  4e feat whose prerequisite is lost stops working, so "has it now" is the
  test (D091, new builder wins).
- Item ability-score bonuses no longer reach earlier-level ability
  prerequisites. No stock item adds an ability score.
- A current-level scope (a retrain's exclusions at the character's level)
  keeps the full input with inventory.
- An item's own choices (provider with inventory ancestry) are checked at the
  current level, as native `ExecuteLoot` runs at `LatestLevel()`, not at the
  holding's projected level 1.

Consequences: equipment and text edits reuse every earlier snapshot (Hu
Sheng-Ming at level 9, Node: warm re-evaluation after an unequip ~430 ms →
~170 ms). Parity baseline unchanged. Cache v85.

### D107 — Associates: a stat block parsed at pack build, numbers from the master

Status: accepted (2026-10-28), owner-approved feature.

Context: the pack has 54 `Associate` records (Heroes of the Feywild, Heroes
of the Elemental Chaos, The Book of Vile Darkness, Dragon 405/406/414): fey
beast companions, summoned creatures, elemental companions, a quasit, a
mount. They have no rules, only a prose stat block relative to the master
("HP your bloodied value", "Defenses your defenses + 2", "your level + 5 vs.
AC", "1d8 + one-half your level damage", "Level 21: 2d8 + …"). Legacy shows
nothing for them; the community card sets restate them as fake power cards
whose numbers are typed per level (the Fey Beast Tamer's blink dog is one
point too high from 3rd level on).

Decision:

- **Parsed once, at pack build.** The legacy-wotc import parses each
  Associate record's description into a typed `AssociateStatBlock`
  (content-domain) and stores it on the record as the internal field
  `_Associate Stat Block` (versioned JSON); lines it cannot place become
  `associate.stat-block-unparsed` pack diagnostics. All 54 parse with none.
  The engine never reads the prose. A pack built before D107 has no field and
  so no associates.
- **Which associates a character has** is the content's own signal, a
  positive `FREEBEE:<associate id>` stat (Elemental Companion, Summon
  Warlock's Ally (Elemental), Demonic Companion, …). Sources that gave the
  creature only through a community card (Fey Beast Tamer, Summon Natural
  Ally with its aspect and level gates, Unleash Monolith, Summon Flame
  Zephyr) carry the FREEBEE on that card (`9F-associates.part`, D089).
- **Numbers** come from one place, `associateStatistics` in
  `derived-values.ts`, over the master's evaluated stats at the master's
  level: HP (bloodied value, healing surge value or fixed), defenses (your
  defenses plus the block's bonuses; base + level; or fixed), initiative and
  Perception (yours + N), attack (level + N, or fixed) and damage (dice plus
  ½ level, level, named, "or" and highest ability modifiers and flat terms,
  at the highest damage step reached). A summoned creature (role "Summoned
  Creature") also takes the `SUMMON.` creature bonuses (Alien Summoning), as
  D095's fixed-bonus creatures do. `EvaluatedCharacter.associates`; cache
  v86.
- **Sheet**: one associate card per associate in the companion frame
  (`kind: "associate"`, deck key `companion:<id>`, after the beast and
  familiars), hideable and reorderable like the other cards. Its traits and
  powers are sections of the card, not separate power cards, as the
  companion cards' stat blocks are. Page-1 reminders whose source is a
  feature that only gives the creature, and that name no game term, are
  dropped as shown on the card.
- **Community cards**: the 54 Tivaan/community power cards restating an
  associate become inert Internal records under the same ID (imports
  resolve, exports keep the ID). Their per-level helpers stay granted:
  legacy saves store all 29, and orphaning them would raise unslotted
  occurrences.
- **Content errors** fixed with compendium text (iws.mx): Living Zephyr's
  13th/23rd-level damage steps, the Sidhe House Guard's "highest ability
  modifier".

Consequences: Sylestine (level 12) prints a Trained Blink Dog card with HP
41, AC 27, Fort/Ref/Will 25, initiative +6, Perception +15, Blinking Bite
+17 vs. AC for 1d8 + 6; the community card printed AC 28 / 26. Her
legacy power-usage comparison loses the community card's row (26 → 25
comparable). Rider prose inside a hit line ("damage equal to 10 + your
Wisdom modifier") stays text. Players need a content republish
(`scripts/publish-content.sh`) for the cards to appear.

Amended 2026-11-05 (product owner asked why associate cards never show a
description, under the goal "flavor text must be consistent across card
types"): they have none to show. The 54 Associate records have no Flavor
field, and their description is the stat block itself (title line, HP,
defenses, traits, powers, abilities; the long lines are rules: the
command defaults "If you haven't given the … any commands", the elemental
companions' "You gain a +2 power bonus …"). The pack build parses every
line into `_Associate Stat Block` with no unparsed lines, and the card
shows all of it as tiles, traits and powers, so the card has no flavor
band. The powers that give an associate keep their own Flavor on their
power cards (D110 amendment, 2026-11-05).

### D108 — Shop loot validity follows native IsValidLoot, with four fixes

Status: accepted (2026-10-28), roadmap queue item 7; package presentation
amended the same day (owner decision: one combined row).

Context: the Shop paired enchantments with bases by its own reading of the
Weapon/Armor fields. Native `D20Workspace.IsValidLoot`, `IsValidWeapon`,
`ValidateShield`, `TransformLoot`, `LootCost` and the gear page's package
handling (`CharacterLootItem.PackageManipulation`) decide what can be held.

Decision: `apps/web/src/loot-validity.ts` ports them (native `ListContains`
whole-entry matching, IsValidWeapon's phrases, a staff superior implement
as Quarterstaff and a dagger by WeaponEquiv, masterwork armor alone only
with Inherent Bonuses, Armor/Weapon enchantments never alone, a slotless
magic item naming one weapon or armor becomes base + enchantment). Weapon
enchantments that fit a superior implement also list under Implement
enchantments (`EnchantmentItem.InitializeCategoryMembership`). Rituals cost
`100 / (Ritual Cost Modifier + 1)` percent (Secret Formularies). Buying or
giving Arrow/Arrows, Crossbow Bolt(s), Sling Bullet(s) or Journeybread(s)
rebalances the pair into full packages plus singles. Deliberate differences
(D091):

- An Armor magic item whose Armor field names shields (Shield of Turathi
  Defiance) may go on those shields; native has no path and never sells it.
- An empty list entry matches nothing: native's `stristr("", "")` would make
  barding (no Armor Category) a base for any item without an Armor field.
  Barding is never a magic-armor base (legacy lists it in its own category).
- A slotless item whose TransformLoot pair is invalid stays on its own;
  native refuses the purchase.
- Two content lists native cannot read are corrected in
  `96-content-fixes.part`: Berserk Weapon's plural "Axes, hammers, heavy
  blades" and Soulwarding Armor's "Chain, Scale, or Plate".
- Presentation (owner decision 2026-10-28): a pair is one inventory row of
  its total units under the package's name ("Arrows" 35), legacy-style, on
  the Equipment workspace, the sheet's page-1 equipment and inventory
  reference, and its item card (`sheet-model` `inventory-packages.ts`
  `inventoryPackageGroups`; the package holding stands for the row, else the
  singles). Storage keeps the two native holdings, so `.dnd4e` export writes
  native rows and each holding keeps its own record's price and weight (the
  row's weight sums them). The row's −/+ and Remove set its units and
  rebalance (`packageQuantityCommands`); Sell one sells one single item at
  the single's price (Arrow 4 cp), breaking a package when no singles are
  owned (`packageSaleCommands`). Legacy names the row for the single item
  while singles are owned, and its Sell on a package-only row removes a whole
  package; the modern row always sells one unit.

Consequences: 17 enchantments that offered no base now do (Warsoul, Reckless,
Tigerclaw, Greater Stonewall Shield…), 38 artifacts and intelligent items
come with their weapon or armor, "Any" armor enchantments no longer reach
shields, and the 80 masterwork armors show disabled Buy/Give (with the
reason) unless the character has Inherent Bonuses. Evaluation is unchanged.

### D109 — Every PowersAsClass value counts

Status: accepted (2026-10-28), roadmap queue item 6.

Context: native `CategoryOpt::Build` (`-Module-.cs` ~30610) reads the
`PowersAsClass` text string with `GetCharText`, which keeps only the last
applicable value (`CalculateStringValue` without stacking), and lets a Power
match `$$CLASS` through that one class. Level1Rules sets it to Any Class
(`ID_FMP_CLASS_0`, the category of the 677 skill and racial utility
powers); Knowledge of Ancient Lives (40 class variants), Witch (Wizard) and
the level 5 Order Adept feature set another class, which in native ends the
Any Class powers for those characters.

Decision: the builder joins every applicable value's class to `$$CLASS` and
`$$NOT_CLASS` for Power candidates, each from the level its provider adds it
(native builds the categories per choice level). PHB3 p165 (PDF page) lets any
character take a skill power in place of a class utility power, and each of
those features adds a class ("You can choose Cleric powers when choosing or
retraining a class power"), replacing none. The builder already seeded Any
Class into `$$CLASS`; this keeps that seed alongside the new classes.

Consequences: DV (Order Adept) is offered Wizard utility powers in the
level-6 utility slot, as native does, and keeps its skill powers there, which
native drops.

These are deliberately deferred until a milestone produces the evidence needed
to choose well.

### Source-independent `.dnd4e` writer and storage

`LegacyEnvelope.sourceXml` is transitional compatibility debt, not the intended
permanent native character model. The current edited writer still parses that
complete imported document to copy campaign, journal, companion-presentation,
unknown root, unknown sheet, and unknown root-attribute payloads. Its semantic
re-import gate proves parity only for the normalized `CharacterBuild`; it does
not prove that every meaningful part of the `.dnd4e` document is understood.

A read-only 2026-09-17 audit covered the eight supplied correction characters
and nine bundled sample heroes. All 17 use the same known root and
`CharacterSheet` vocabulary, none has an unknown root element, all 17 embedded
campaign blocks are empty, and all sheet-level companion blocks are empty. One
bundled hero contains a structured journal entry. The public structural fixture
continues to exercise synthetic unknown root and sheet extensions. The static
official corpus therefore makes the preservation tail small, but not empty.

Generated `StatBlock`, `RulesElementTally`, `LootTally`, and `PowerStats` data is
disposable cache or compatibility output and must be regenerated from an exact
build/profile evaluation. It must not justify retaining a source document as
authoritative state. Campaign policy, journal entries, meaningful companion
presentation, historical wrappers, and extension data are different: until
normalized, they are authoritative or user-authored payloads that would be lost
if `sourceXml` were removed. The current preservation envelope also does not
fully protect unknown attributes or children nested inside recognized structures
that the edited writer replaces wholesale.

The deferred migration is staged: define the supported official/historical
format boundary; normalize the remaining campaign, journal, companion, wrapper,
attribute, and extension payloads; make the writer consume only authoritative
build state, normalized compatibility data, an exact evaluation, and the bound
content profile; expand semantic comparison to the complete normalized document;
then introduce a character-record schema migration that makes `sourceXml`
optional before removing it. Unknown third-party extensions may remain as a
typed generic element tree at explicit document anchors; preserving an entire
opaque source file is not required.

The decisive exit criterion is:

```text
import .dnd4e -> discard source XML -> export -> re-import
-> compare complete normalized semantics
```

The comparison must cover campaign, journal, companion/extension payloads,
container attributes, and user content in addition to levels, choices,
replacement topology, inventory, alternates, abilities, and text strings.
Original-builder open/save/reopen and representative sheet comparison remain
separate compatibility evidence. This migration is deferred and has not been
implemented; `sourceXml` remains required until the complete gate passes.

### Content-pack physical encoding

Start with a deterministic, inspectable representation. Adopt compression,
binary records, prebuilt indexes, SQLite/WASM, or another encoding only when M1
measurements demonstrate a concrete startup, size, or memory problem.

### Incremental rules evaluation

Implement a correct deterministic pipeline first. Add dependency graphs and
incremental invalidation during M4 only where profiling identifies expensive
repeated work.

### Dedicated PDF backend

Ship browser printing if it meets Letter/A4 acceptance tests. Adopt a separate
client-side PDF implementation if supported browsers cannot paginate cards and
sections consistently enough.

### Relay implementation language and ephemeral store

Select the smallest maintainable runtime during M7. The protocol, privacy
boundary, TTL, and Docker contract matter more than Node versus another runtime.
Use memory for development; choose optional SQLite or equivalent only if the
required restart behavior warrants it.

### Public-relay operating limits

Room TTL, payload limits, connection limits, and rate limits require realistic
M7 bundle sizes and load tests. Secure conservative defaults are fixed before a
public endpoint launches.

## ADR template

Future decisions should include:

```text
Title
Status: proposed | accepted | superseded
Date
Context
Decision
Consequences
Alternatives considered
Evidence / milestone that triggered the decision
```

### D110 — Creature stat blocks parsed at pack build (mounts first)

Status: accepted (2026-10-29): the stored model, then the card layout
(owner decisions, roadmap queue item 10).

Legacy showed a mount's `_Monster` stat block only in the builder's detail
pane (`MonsterDisplay.Build`), as split text, and never printed it. The
owner asked for a creature card instead (a card in the companion frame:
defense and HP tiles, speed and senses, ability scores, then attacks and
traits), generic enough that a summoned creature can reuse it later. Following
the pack-build parsing rule, the import parses each `_Monster` block once into
the versioned internal field `_Creature Stat Block` (`CREATURE_STAT_BLOCK_VERSION`
in content-domain, covered by the stored-IR golden guard), with
`mount.stat-block-unparsed` diagnostics for lines it cannot place.

Two shapes, because the content has two kinds of block: `fixed` keeps a
published monster block's printed numbers (a monster's ability modifiers
include half its level, so nothing is recomputed), and `master` stores an
owner-relative block ("HP your bloodied value", "your level + 5 vs. AC") as an
associate stat block (D107), so one model and one function
(`associateStatistics`) cover every owner-relative creature. The `master`
respelling is a spelling adapter in front of the associate parser, not a
second parser.

Fit, measured before any UI was built (Arial metrics, the companion card
CSS, 6 pt floor, `tmp/queue10/fit-creature.mjs`): the tile layout overflows
the printed card for 31 of 47 blocks, worst Silver Dragon Steed at 155%.

Card layout (owner decisions):

- **One creature card, or two, never a continuation.** A mount prints a
  creature card in the companion frame (sheet-model `creature-card.ts`,
  web `CreatureCard.tsx`, which shares the stat and entry parts with the
  associate card). When the whole card fits the printed card at the 6 pt
  floor it prints as one card. When it does not, it prints as two
  deliberately formatted cards: a **stats** card (identity, defense and HP
  tiles, initiative/perception/speed/senses, abilities, skills and
  languages, notes, passive traits and auras, the load table) and an
  **actions** card titled "<creature> — Actions" (attacks, triggered, minor
  and move actions, each shown like a power entry). Never "(continued)".
- **Compact frame.** Defense and HP tiles share one row; initiative and
  perception join the speed line; notes take the body text size, so they
  shrink with it.
- **Printed text.** The alignment line, a description that only repeats
  the stat block (the Celestial steeds, Silver Dragon Steed) and the
  description's flavor prose stay off the printed card; its tables (the
  load table) stay. The builder's panel card shows the whole description.
  Rules text is never abbreviated or reworded. The mount's item card keeps
  its price and load, not the block (superseded 2026-11-05: the item card
  keeps only its item parts and the description, load table included, is
  the creature card's; see the amendment "you get the following
  creature").
- **Split by measurement, not a stored hint.** The print preview renders
  each creature's whole card at print size in a hidden probe copy
  (`print-card-probe`), as page 1 measures its panes, and the fit hook's
  `onFit` reports whether it fits at the floor; `applySheetLayout`'s
  `splitCreatures` (now `splitCompanions`) then puts the stats and actions cards in the creature's
  deck place. Measuring in the browser follows the real fonts, the reader's
  preferred card text size and future CSS changes, which a pack-build
  font-metric hint would not; the metric model
  (`tmp/queue10b/fit-split.mjs`) is evidence only: 13 of 47 blocks overflow
  as one card and every stats and actions half fits at 8 pt.
- **Edit mode.** The deck key is `creature:mount:<holding id>` (companions
  run, after associates); the actions card's key adds `:actions` with the
  creature's key as its `layoutKey`, so hiding either half hides both and
  dragging either moves the pair; the stored card order holds only the
  creature's key.
- **Page-1 reminders** from what gives the creature (its holding, or a
  summon's providers) are dropped by provenance as the associate card's
  are (D107).
- **Content**: Cat's `_Monster` (Dragon 399, CBLoader 40-gear.part) is
  restored by `content/corrections/9G-creatures.part` (a stray "Large
  natural beast (mount) - XP 175" line and "Skills s Athletics"), so the
  full pack builds with no `mount.stat-block-unparsed` diagnostic. The
  parse is unchanged, so the stored version stays 1.

Amended 2026-11-04 (product owner, visual review Pass 6 "Sentinel druid:
Bruin's printed card"): beast companion cards. "Keep the cards
mechanics-only": the printed beast card never prints the record's
description (flavor, and the Vadalis-bred Griffon's paragon-path note with
it); the builder's Companion pane still shows it, as a creature's pane
shows its whole description. The printed card shrinks like a power card:
its play notes (speed, attack, saves and resistances, skills, commands)
take the fitted body text size and a condensed card closes up its blocks.
It splits only when the rules can't fit: a beast whose whole card still
overflows at the 6 pt floor prints as a **stats** card (identity, defense,
health and ability tiles, speed, attack, skills) and a "<name> — Notes"
card (situational notes, special rules, command line), measured by the
same hidden probe copy, keyed `companion:<id>` and `companion:<id>:notes`
with one `layoutKey`; `applySheetLayout`'s option is now
`splitCompanions`. Measured in Firefox on every beast record (L11 and L25,
`tmp/beast-fit/`): before, all 13 overflowed at the floor; now 11 fit one
card at 6.5–8 pt (Bruin at 7.5 pt), and the Horse (Mount Companion) and the
Simian (its Manipulate Items rule, which the card had left out) split, both
halves fitting at 7–8 pt.
Same day (Pass 5 "One-line Appearance"): the beast card's title is
"<name> — <kind>" ("Ash — Wolf") on every surface, never the player's
`_COMPANION_APPEARANCE` (the legacy panel's species line), which is now a
freeform multi-line box shown only in the Build tab's Companion section.
Same day (Pass 4 "Fey warlock: printed Arcane Wisp card"): familiars,
"Same as beasts". The printed familiar card is mechanics only (its
description shows only in the builder pane), and a familiar whose rules
still overflow at the 6 pt floor prints as a **stats** card (identity,
defense tiles, HP and Speed, senses, the familiar rules line) and a
"<name> — Notes" card (constant and active benefits, quirks), through the
same probe copy and `splitCompanions`, keyed `companion:<id>` and
`companion:<id>:notes` with one `layoutKey`. Its HP and Speed tiles share
one row, and its notes and tiles scale with the fitted body text. Measured
in Firefox on all 104 familiar records (`tmp/familiar-card/`): 99 fit one
card at 6–8 pt (the Arcane Wisp at 8 pt); Gibbering Pet, Floating Polyp,
Hurrum, Jank and Sitak split, both halves fitting at 7–8 pt. The creature
card's defense and hit point tiles now really share one row (the card
body's inline flow for its direct `div`s had stacked them); in the review
characters, the Warhorse, Silver Dragon Steed and both Thought Warriors
now fit one card.
Same day (owner): in the builder pane, a familiar's and a beast's
description is flavor text: it shows just under the card header, above the
defense tiles, as a power card's flavor (`print-card-flavor`), and hides
with the flavor text preference (`HideFlavortextContext`); printed cards
stay mechanics only. Associates show no description; a creature's pane
keeps its whole description in the body, because it carries rules tables
(a mount's load table) as well as prose.
Same day (owner report, the Cat familiar): each paragraph of a familiar's
benefit or a beast's trait ("Independent Spirit: …" then "Silent Predator:
…", stored one per line in the record) is its own line on both surfaces;
the card body's inline flow for power text had run them together. 81 of
the 104 familiars have such multi-paragraph benefits, and one beast (the
Horse). With the extra lines, 98 familiars fit one card at 6–8 pt (the
Arcane Wisp at 7.5 pt) and Wrab joins the five that split, every half
still fitting.

Amended 2026-11-05 (product owner): "flavor text must be consistent across
card types". In the builder pane the flavor band (`print-card-flavor`,
just under the card header, hidden with `HideFlavortextContext`) holds only
purely descriptive text, and creature cards now follow it: a creature
description's paragraphs are its flavor, its tables (a mount's load or
travel table) stay in the body. Surveyed on the full pack
(`tmp/creature-flavor/`): of 165 creature blocks (47 mounts, 118 summon
powers) 12 records have a description: 5 only repeat the block and stay
hidden (the Celestial steeds, Silver Dragon Steed), 2 are a load table
alone (Riding Horse, Warhorse), 4 are one descriptive paragraph and a
travel/load table (the Dark Sun Erdlu, Inix, Kank, Mekillot), and 1 is a
descriptive paragraph alone (the Writhing Henge summon, whose power card
shows no description because it has rules). No paragraph carries rules, so
the split is by block structure (`proseBlocks` paragraphs vs tables), with
no new parse or stored field. The printed creature card is unchanged (its
tables only). The summon's power keeps its own Flavor on its power card;
the creature card never repeats it. Associates (D107) have no flavor:
their 54 records have no Flavor field and their description is the stat
block itself, every line of which the pack build parses into the card's
tiles, traits and powers (no unparsed lines); the card has never shown the
description, because the card _is_ that description.
Same day (owner: a mount's description showed twice in the item pane): an
item card shown beside its creature card in a builder pane (Equipment and
Shop item detail) leaves out the description the creature card shows
(sheet-model `itemCardBesideCreature`), so the Kank's paragraph shows once,
as the creature card's flavor (hidden with the flavor text preference),
and a load or travel table once, in the creature card's body. An item
whose description differs from its creature's, or with no creature card
beside it (a Build-tab candidate, a mount without a stat block), keeps its
own.
Same day (owner, on both surfaces): for an item that grants a creature,
"the 'item' part of it is essentially just 'you get the following
creature'". The item card keeps only the parts every item has (name,
category line, price, weight, its own Flavor field) and everything about
the creature is the creature card's alone. Field audit of the 47 mount
records with a stat block (`tmp/mount-dup/`): their item card's fields are
only `Category` ("Mount", 47), `Gold` (42; not the Celestial steeds and
Silver Dragon Steed) and the hidden legacy `Full Text`; none has a Flavor
field, weight, properties, item powers or rider text, so the description
is the only creature text on the item card, and the creature card already
holds it (its description is the same record's): 6 records had it twice
(the load table: Riding Horse, Warhorse; the descriptive paragraph and the
travel/load table: Erdlu, Inix, Kank, Mekillot), and the 5 that only
repeat the stat block were already hidden. Nothing moves; nothing is
lost. So while the creature card is shown with the item (a builder pane
always; in print, while the held mount's creature card prints, which
`applySheetLayout` decides), the item card is marked with
`itemCardBesideCreature` and shows no description on either surface: the
pane's creature card shows the paragraph as flavor and the table in its
body; the printed creature card, mechanics only, prints the table and not
the paragraph. A creature card hidden in sheet Edit mode leaves the item
card its full description. After the change every one of the 47 mount
item cards reads name, "Mount", price (when it has one) and the Gear type
bar on both surfaces. The printed item card only loses text and the
creature card is unchanged, so both still fit.

### D111 — Summoned creatures print as creature cards; the power keeps the summoning

Status: accepted (2026-10-29): owner decision (roadmap queue item 11), the
parse and its field boundaries chosen within it.

Context: summon powers carry their creature in their own fields: Player's
Handbook 2 special commands (`" Standard action"`, `" Opportunity Attack"`,
"Instinctive Effect", "Intrinsic Nature", "Symbiosis") after an Effect
that summons it, or stat fields (`Hit Points`, `Defenses`, `Speed`,
`Statistics`, `Creature`/`Size`/`Origin`/`Type`, traits and actions: Bound
Soul, Earth-friend, Servant of the Staff, the hexblade and binder pact
creatures). The longest overflowed the printed power card at the old
6.5 pt floor (Summon Mind Weirds 119%, Simulacrum, Summon Elemental
Warrior and Bound Soul 107%).

Decision:

- **The power keeps its card** (name, usage, keyword and action bands, the
  Effect, augments, its own attack and the evaluated attack rows); the
  creature's block moves to a **creature card** (D110's frame and split
  rule: one card when it fits at the 6 pt floor, else stats and
  "— Actions" cards, never a continuation; rules text never rewritten).
  When in doubt a field stays on the power card: fields after "Augment",
  Servant of the Staff's Attack and Hit, Summon Elemental Warrior's
  per-element riders of the attack its Effect describes.
- **Parsed at pack build** into the power's `_Creature Stat Block`
  (version 2, `master` kind) with `powerFields`, the power's field names
  the block shows (legacy-wotc `summon-creature.ts`). Stat fields are
  respelled as associate stat blocks (D107). A special-command summon
  takes the Summoning keyword's rules (Player's Handbook 2 p. 220: hit
  points your bloodied value, defenses yours without temporary bonuses)
  and the size, speed, defense bonuses and resistances the Effect's
  sentences about the creature give; a conditional bonus stays in the
  Effect, and a defense bonus of a subject not read as the creature, or no
  "you summon a …" sentence, is a `summon.stat-block-unparsed` diagnostic
  that leaves the power card whole. Its commands are attacks you make with
  your own statistics (D095), so their text is kept whole and personalized
  like the power card's.
- **Numbers** come from `associateStatistics` with role "Summoned Creature",
  so `SUMMON.` creature bonuses (Alien Summoning) reach its defenses and
  any "your level + N" attack (D095).
- **Sheet**: origin `{ kind: "summon", powerId }`, deck key
  `creature:summon:<power id>`, after mounts in the companions run, type
  bar "Summoned creature". Its provenance is the power's occurrences (and
  the Internal records that granted them), so page-1 reminders from them
  dedup by provenance. The builder's power and item details show its panel
  card under the power card.

Consequences: on the full pack 118 of 196 summon powers carry a creature;
3 are diagnostics (Dancing Weapon and Animate Arbalester, whose Effect
throws a weapon; Fleeting Thoughts (Augment 1)) and Bound Soul's damage
lines ("your intelligence, Wisdom, or Charisma", no "modifier") print as
text with 3 more; the other 75 have none of their own (associates, the
community trait and attack cards, Effect-only summons, Summon Elemental
Warrior). By the font-metric model at 6.5 pt the overflowing power cards
drop (Simulacrum 107% → 33%, Mind Weirds 119% → 82%, Bound Soul 107% →
0%); Summon Elemental Warrior keeps its fields (107% at 6.5 pt, 91% at the
6 pt floor): moving its per-element riders would leave a creature card
whose stats half alone overflows. 21 of 118 creature cards split, and
every half fits.
Open, for the owner: the power card's attack band and weapon table still
show the summoner's total for the first command (the engine row legacy
also prints), while the command text is on the creature card; the
hexblade pact powers now print an empty body and their trait cards
(auras, special movement) stay separate cards. Glyph of Warding is a trap,
not a summon, and keeps its card (115% at 6.5 pt, 87% at 6 pt).

Amended (2026-10-29, owner decisions on the open questions):

- **Numbers on the creature card.** Each command the summoner rolls gets
  its own row from the rules engine (`PowerCommand`: `PowerVariant.commands`
  per equipment row, `EvaluatedPower.commands` for a power with no rows of
  its own), worked out by the same calculation as a power's attack: the
  summoner's ability, half level, implement or weapon and every
  non-temporary bonus for "Wisdom vs. Reflex" (D095), "your level + N" with
  only creature (`SUMMON.`) and keyed bonuses for a fixed-bonus creature.
  The pack build stores each command's attack and hit texts as its `roll`
  (`_Creature Stat Block` version 3; their parse in the power text IR,
  version 3). The creature card prints the row of the power card's own
  row (equipped main hand, else equipped, else first): a stat-block line
  ("Attack: Melee 1; +30 vs. Reflex", "Hit: 2d8+21 radiant damage …")
  takes the row's numbers, and a special command written as one text gets
  an "Attack +13 vs. Fortitude · Damage 1d8+8" row beside it. A summon
  whose commands moved prints no attack band or weapon table on its power
  card; the engine keeps its legacy-compatible row (the first "X vs. Y"
  command field) for parity. A power with its own attack (Servant of the
  Staff) keeps its rows.
- **Usage in the type bar; empty pact cards fold.** A summoned creature's
  type bar reads "Summoned creature · <usage>" ("· Daily"). A summon power
  whose card has nothing left beyond its header (the 16 hexblade and binder
  pact summons, Earth-friend, Bound Soul) prints no card
  (`foldedIntoCreature`); it stays in page-1 lists and the power index.
- **Community cards merge.** The pack build merges each pact summon's
  community cards (`<prefix>_POWERCARD_<n>`, granted by the same records as
  `<prefix>_POWERCARD_0`; legacy-wotc `summon-community-cards.ts`) into
  its creature: a trait card's auras and passive traits become traits (the
  stats card), its "Minor Action. …" and opportunity actions become actions,
  and each attack card becomes an action with its corrected "your level +
  N" line (its own `modify`, `9B-summoned-allies.part`) and a roll keyed to
  the card, so bonuses the content keys to it (Pact Reward, Superior
  Warlock's Ally) still reach its row. The card's Requirement ("You must
  have summoned your …") is left off, and the Special every attack card
  repeats prints once with the creature's notes. The merged cards become
  inert Internal records under their IDs (no fields, no self-`modify`), so
  imports resolve and export writes the same IDs, as D107's associate cards.
  All 16 creatures merge (44 cards).
- **"X, Y, or Z modifier"** is the highest of the listed abilities by score,
  earlier ones winning ties, as native MultipleAbilityChoices (`-Module-.cs`
  ~24663) reads a damage line's ability list: in the engine when the attack
  names none of them (a fixed-bonus creature) and in `associateStatistics`
  (the Unicorn Destrier's "your Strength or Charisma modifier" now prints
  one total). Bound Soul's damage lines lost "modifier"; `9G-creatures.part`
  restores the word, so its creature parses clean. On the full pack the
  summon diagnostics are the 3 Effect-only ones above.

Consequences: `pnpm parity:baseline` is unchanged (the legacy rows stay;
no legacy save prints the community cards' rows). A republish of the
content is needed for the merged creatures and command rows.

Amended (2026-10-30, owner decision): **per-implement numbers on the
creature card.** Moving the commands left a summoner with several
implements or weapons only the leading row's numbers, where the power card
used to print a weapon table. Each command now lists its engine row per
implement or weapon (the rows `PowerVariant.commands` already carried;
sheet-model `summonCommandVariants`, `SheetCreatureEntry.variants`),
with the power card's weapon-table rows (`PrintPowerVariants`: the same
labels, equipped main hand first, proficiency filter) under the command.
Only when there is more than one row and they differ: one row, or rows
that all give the same numbers ("your level + N" commands, the pact
creatures with no rows of their own), print exactly as before. Within the
decision, to keep the actions half at or above the 6 pt floor: the rows
carry no column-heading row, and a special command's "Attack … · Damage …"
row is left off when the rows print (it is their leading row, and the
command text names the defense); a stat-block line keeps the leading
row's numbers in its text, as a power card's attack band does above its
table. Fit by the font-metric model (`tmp/summon-variants/fit.mjs`, 90
creatures with commands, 3 rows per command named "Rod of the Dragonborn
+3"): every stats and actions half fits at the floor, the worst Summon
Thought Warrior (Augment 1)'s actions at 93% of the card at 6 pt (it
prints at 6.5 pt); with the heading row and roll kept, 6 actions halves
overflowed (Thought Warrior 114%). With 4 rows per command 2 overflow
(Thought Warrior (Augment 1) 105%, Phantasmist Stalker 102%). Rows per
command push more creatures into the stats/actions split (20 with one
row, 57 with three). The review character `invoker-drow` carries a rod
so Summon Blade Angel shows three rows.

Amended (2026-10-31, owner decision): **adjacent commands that give the
same numbers share one table.** With 4 rows per command, Thought Warrior
(Augment 1)'s three commands and Phantasmist Stalker's melee attack and
opportunity attack each printed the same rows again. Now a run of
adjacent commands whose rows agree row for row prints them once, under the
run's last command (sheet-model `SheetCreatureEntry.variantsFor`: the
names of the commands they serve), as a table caption naming those
commands ("Standard Action · Immediate Interrupt · Opportunity Attack");
the other commands print their text with no rows and no roll. The command
text and the power card's table format are unchanged, and implements whose
numbers tie are not merged into one row. By the font model
(`tmp/summon-variants/fit2.mjs`, `MODE=shared`), with 4 rows per command
every actions half fits at the floor, Summon Emerald Terror (three
different commands) at exactly 100%; with 5 rows it overflows (112%), the
remaining edge case. Considered: inline rows per command (fit through 6
rows, but drops the power card's table look), one card-level table with a
column per command (needs new column headings, and commands often share a
name), merging tied implements (fits nothing on its own).

Amended (2026-11-05, owner decision): **the shared table has no caption.**
The owner, on the Thought Warrior card's "Standard Action · Immediate
Interrupt · Opportunity Attack" caption: "Which is it? why is that line
even there?" It read as one attack with three action types. The shared
rows still print once, after the run's last command, and the other
commands still print their text with no rows and no roll; nothing names
the commands the rows serve. Generic for every creature card on every
surface (print, builder panel): `SheetCreatureEntry.variantsFor` and the
`PrintPowerVariants` `caption` prop are gone (no other consumer), so a
card with a run is one line shorter. Reach: with two or more differing
implement rows, 12 of the full pack's 106 summon powers with rolled
commands have adjacent commands with identical attack and hit text, and
26 whose attack and damage lines agree (e.g. Summon Thought Warrior,
Phantasmist Stalker, Summon Angel of Fire); mount creature cards carry no
implement rows, so none.

Amended (2026-11-04, owner decision): **an implement power's no-implement
row reads "No implement".** The owner's visual review of the Blade Angel
card: "I'm seeing weapon tables listed for its attacks; but its attacks
have a fixed damage expression and don't seem to have anything to do with
the character's weapons." The rows were right: Summon Blade Angel has the
Implement keyword, you make the attack through the creature (Player's
Handbook 2, Summoning: "you make an attack through the creature"), the
Rose Scythe of Chauntea "functions as a staff implement" for a divine
class, and the damage ("1d8 + Wisdom modifier") takes the implement's
enhancement. Legacy prints the same rows on implement powers, its last one
"Unarmed" (Natan 12: "Aversion Accurate staff +3" +18, "Unarmed" +12).
The owner chose to rename only: "On powers with the Implement keyword
(summon creature cards and ordinary implement power cards alike), the
no-implement row reads 'No implement' instead of 'Unarmed'. Weapon-keyword
powers keep 'Unarmed'", with no "Implement" caption ("the card's keywords
already have 'implement'"; captions add noise to cluttered cards).
Presentation only: the engine's row stays "Unarmed" (legacy's name, used
for parity); sheet-model `powerVariantLabel` relabels it on power cards,
creature-card command rows, builder panel cards and the legacy-cache sheet,
and the print table's no-implement tooltip keys on that label. Within the
decision: a power with both the Weapon and Implement keywords (19 on the
full pack, e.g. Freezing Swordburst, Soul Cutter, Moonfire Blade) keeps
"Unarmed", since that row is an unarmed weapon attack. 89 summon powers
with commands have the Implement keyword, none the Weapon keyword.

### D112 — Page-1 reminders state their values

Status: accepted (2026-11-05).

Owner decision: page-1 "Remember in play" reminders that only vaguely
mention a bonus become concrete; "we should err on the side of trying to
auto calculate the values for tiered stuff (should be able to)". Examples
were Tome of Binding ("creatures summoned gain a bonus to damage rolls")
and Fey Pact of the White Well Reward ("Gain tiered damage bonus").

- **Already in the numbers: no reminder.** A reminder exists only for what
  the player must remember at the table (D099). Three text triggers wrongly
  made applied bonuses reminders: a possessive "ally" that names a creature
  or power ("the creature you summon with summon warlock's ally": every
  Pact Reward, whose `Pact Reward` stat is on the warlock power rows and the
  summoned ally's attack cards, and the Binder's Ally / Summon Warlock's
  Ally grants, which have creature cards); a held loadout ("when you hold a
  rod", a `WearingRod` statadd, joining the worn/wielded conditions of
  580ddda); and "when you use a power that has the cold … keyword" on a
  record whose own statadds are keyword-scoped (`cold:damage`), which the
  evaluator puts on those power rows (Student of Moil, Astral Fire,
  Elemental Empowerment). A stripped loadout condition now ends at its
  clause's comma, so a benefit after it still counts ("When holding a light
  blade …, you do not provoke opportunity attacks": Drow Fighting Style,
  Serpent Strike Fighting, Heavy Blade Expertise's OA defense).
- **Otherwise the value, resolved.** The pack build parses each feat's,
  class feature's and racial trait's note (`Short Description` and the
  `_CS_ShortDescription` override) into `_Note Values IR` (content-domain
  `note-values.ts`, parser legacy-wotc `note-values.ts`, version 2, golden
  in `stored-ir-golden`): tier tables ("+1/+2/+3 (by tier)", "1d8/2d8/3d8"),
  per-tier multiples ("+1 damage per tier", "1[W] per tier"), level steps
  ("(+2 at 11th, +3 at 21st level)", "(+3 at epic)", ", or 2d6 at level
  21", replacing the value or, "Con mod (+5 at 11th)", adding to it),
  ability modifiers ("Dex mod", "your Con or Int modifier": the higher
  score's, as native MultipleAbilityChoices) and one-half the level. A note
  that leaves a bonus to the full text ("a bonus to damage rolls" beside
  "… equal to your Constitution modifier") takes the full text's value. A
  clause that is only a bonus to a defense, initiative, speed or skill which
  the record's unconditional statadds apply is marked applied and left out
  ("+2/+3/+4 (by tier) to Will; make saving throw …" prints "Make saving
  throw …"). The sheet (`featureReminderText`) prints each value with
  rules-engine `noteValueText` at the character's level and evaluated
  ability modifiers, so Tome of Binding reads "creatures summoned gain a +1
  bonus to damage rolls" on the level-5 gnome. The feature list and
  reference pages keep the authored note.
- **Left as written** when no value is determinable: values that depend on
  play ("equal to the number of allies adjacent to you", rune feat counts),
  class tables the note only names ("deal bonus damage": Sneak Attack,
  Warlock's Curse, Hunter's Quarry), multiples ("twice your Con mod",
  "2x Cha mod"), slash-separated pairs ("+4/+6 when bloodied"), cumulative
  wording ("+2 at paragon and epic") and other creatures' modifiers ("its
  Con modifier", "that power's relevant ability modifier"). An ability
  named to replace another ("use Str modifier instead of Cha modifier") is
  never a value. Of the pack's notes that are reminders, 690 now print
  fully resolved values and 19 partly, 14 vague ones went as already
  applied, and 46 keep vague wording (version 2 also reads "1/2 level").

Amended (2026-11-05, owner decisions):

- **Conditional summoner bonuses stay page-1 reminders.** Tome of Binding
  and the other text-only bonuses to summoned creatures (Careful Summoner,
  Durable Artifice, Demonic Summons …) are not folded into creature-card
  rows or riders for now: most hold only for one power source, once per
  encounter or for instinctive actions.
- **A bonus of 0 or less is no reminder.** Player's Handbook: "A bonus
  refers to positive values. If a feat adds your Dexterity modifier to
  damage, it won't do anything if your Dexterity modifier isn't positive."
  The owner chose to drop such a reminder from page 1: it does nothing at
  the current numbers and returns by itself when the value turns positive.
  `featureReminderText` drops each clause (split at a semicolon or a
  sentence's full stop) holding a note value that works out, without dice,
  at 0 or less (rules-engine `noteValueAmount`); a note with no clause left
  is no reminder. It applies only to values parsed from feature notes,
  never to a power's own damage expression, and the reference pages keep
  the full text. On the 67 evaluable player and SampleHero saves it
  affects 5 reminders: Militant Dawn on Natan 12, KrizDevvon and
  KrizDevvon15 (Charisma −1) goes; bannor's Combat Superiority keeps "Hit
  ends foe's movement (if any) this action." (Wisdom 0) and YoungRaistlin's
  Staff of Defense keeps "With staff, +1 AC." Of the review characters only
  natan changes.

### D113 — The build overview is a builder tab again

Status: accepted (2026-11-05).

Owner decision (2026-11-05, a player request: "we used to have an
'overview' page that listed in one place, the full set of choices per level
that a character has. It fell behind the rest of the app so I removed it.
Players still want that feature though."): a **build overview** that
lists, in one place, every choice the character has made, level by level.
It is a builder tab, **Overview**, beside Build (icon `list-checks`, the
`CandidateSelectionTable` checklist icon, so it reads in the coming
icon-only tab bar), at `tab=overview`. The slug is the old Overview tab's
(D041), which the 2026-10-18 navigation cleanup removed because it had
fallen behind the Build tab; old `tab=overview` links now open the new tab
(their `level`/`section` parameters are dropped). Nothing of the old tab is
resurrected:

- **One list, divided by level.** A section per level from 1 to the
  character's level. A level without choices keeps its "Level N" heading
  with "No choices at this level" beside it, so the sequence has no gaps.
  Planned levels above the character's level are not listed.
- **Grouped by kind, in a fixed order.** Character (the Class, Race,
  Background and Theme tabs' choices, in the Build tab's order: a starting
  build preset, class, its features and pact, paragon path, epic destiny,
  race and its flow, past life, backgrounds, theme), then Feats, then
  Powers (and Spellbook) by the classification of the picks (else of the
  offered powers): at-will, encounter, daily, then utility; then Other: the
  level-1 point-buy scores, ability bonuses and increases, companion,
  skills, the Other tab's choices, the Details tab's choices, and a used
  retrain. Unused optional retrains are no decision and are left out; any
  other empty optional slot reads "none chosen" unflagged, once per title
  per level (a background's own sub-choice doesn't repeat "Background —
  none chosen").
- **Rows are the Build tab's folded items.** Each row is the slot's
  Build-tab heading and its folded picks, from the same single sources the
  Build tab now shares with it (`builder-ui.ts`: `levelChoiceSections`,
  `presentationUnit`, `presentationUnitTitle`, `presentationUnitPicks` over
  `accordionPicksSummary`, `presentationUnitStatus`): "Race — Revenant ·
  Language: Elven", retrains and swaps "old → new". Three readings are the
  overview's own, from existing sources: a lone power slot whose heading is
  the bare "Power" reads as its pick's card type (`classifyPowerEntity`'s
  `typeLabel`, "Daily power"); ability increases and the racial ability
  bonus read as their bonuses ("+1 CHA, +1 DEX", via
  `abilityScoreAdjustment`); and level 1 adds "Ability Scores — STR 10, …"
  for the point-buy scores (status from `assessAbilityPointBuy`, as the
  ability-score issue). An open required choice at a reached level carries
  the Build tab's incomplete mark, a house-ruled pick its house mark.
- **Each row opens its choice.** Activating a row follows the same path as
  an issue's Review (`navigateToTarget` in `CharacterEditorPage.tsx`, the
  row's `BuilderIssueTarget`): the Build tab at the choice's level and
  section, landing on it through `review-landing.ts` (expanded, scrolled,
  focused); Details and Retraining choices open those tabs; the point-buy
  row opens Level 1's Ability Scores, a build preset the Class tab. No
  per-row menu.
- **No evaluation of its own.** The overview is computed from the editor's
  planning evaluation (it covers every level up to the character's), only
  while the tab is open; off the Build tab that evaluation lists no full
  candidate lists, which the rows don't need.

Model `apps/web/src/build-overview.ts`, view `BuildOverview.tsx`, styles in
`styles/10-builder-choices.css` (rows shaped like a folded accordion
heading, titles in one column). Supersedes the 2026-10-18 note that
Overview is removed (D041's navigation cleanup).

Note (2026-11-05, owner feedback on the first build: "Level headings should
stand out like the inventory/shop tables' group subheadings", "No phantom
dividers", "Each level section can be collapsed/expanded from its heading,
using the same collapsible group header behavior as Inventory's groups"):

- **Level bands.** Each "Level N" heading is the Inventory's collapsible
  group band, the shared `table-section-row` / `table-section-toggle` /
  `table-section-count` styling (`primitives.css`, which now also selects
  `.build-overview`), with the level's choice count
  (`buildOverviewLevelChoiceCount`). "No choices at this level" moves from
  beside the heading into the level's body.
- **Collapsible.** The band's button toggles its level (`aria-expanded`,
  `aria-controls`, the rotating chevron); all levels start expanded and,
  like the Inventory's groups, collapsed levels are not remembered (the
  tab reopens expanded). Rows still open their choice on the Build tab.
- **One line per level.** The divider the first build drew between rows
  of the same kind group (`li + li` borders), but not between groups,
  read as stray lines under some rows; rows and groups now have no lines,
  groups are only spaced apart, and the band is the only break.

Note (2026-11-05, second owner pass: drop the bands' choice count, "it's
just confusing"; "alternate row background colours like the rest of our
tables"):

- **No count.** A level band reads only its chevron and "Level N";
  `buildOverviewLevelChoiceCount` is gone.
- **Table stripes.** The rows take the candidate selection tables' stripe
  rules themselves (`11-selection-tables.css`: `--surface`, every second
  row `--surface-subtle`, the 18% accent hover tint, and a focused row
  underlines its title in `--accent-strong` like a focused table name),
  by sharing their selectors, not copying their colours. A row's
  `is-striped` is counted through its level's kind groups and restarts
  under each band, so every level opens on a plain row.
- **No gaps.** The 0.4rem gaps between kind groups and under the band
  broke the stripe rhythm (a gap after a plain row read as a taller row),
  so the rows now sit flush; groups are no longer visually separated, the
  bands are the only break.
- **Every table.** The Inventory and Shop tables had no stripes ("That
  was an oversight"), so the same rule now also selects them
  (`.equipment-table-scroll`, rituals and other known records included)
  and Retraining (`.retraining-levels`); the library already shared it.
  Each Inventory/Shop group band has its own `<tbody>`, so the stripes
  restart under every band as the Overview's do. Selected rows and the
  hover tint draw over the stripes.

Amendment (2026-11-16, owner decision: "one sortable table that regroups
by its sort column", sub-tabs rejected as clunky):

- **One table.** The Overview is one table with the columns Level, Slot,
  Pick and the status mark. Slot is the Build tab's heading for the
  choice ("Feat", "Race", "Encounter Power", "Retraining", "Swap an
  encounter attack power"…), unchanged. Each row also carries its
  category, in a fixed order: Character (the Class, Race, Background and
  Theme tabs' choices and the Details tab's: build preset, class, paragon
  path, epic destiny, race, background, theme, deity, gender,
  alignment…), Ability Scores (the point-buy row, racial bonus,
  increases), Skills, Feats, Powers, then Features & Other (companion,
  the Other tab's choices). A power row also carries its usage, At-Will,
  Encounter, Daily or Utility (from the picks', else the offered powers',
  `classifyPowerEntity` tone; a feature or unknown usage files the row
  under Features & Other). A retrain, or a swap the level or a feat
  offers, is filed by what it picks, as a choice of that record's type
  would be (a power by usage, a theme under Character).
  `BuildOverviewGroupKind` carries the six categories and
  `BuildOverviewPowerUsage` the four usages; each row also carries its
  `level`, `kind`, `usage` and `held` (below). Rows within a level run by
  category (powers by usage), then in the Build tab's order.
- **Revised (owner, 2026-11-16, after a visual check):** the first
  version had a Category column and four power categories (At-Will,
  Encounter, Daily, Utility Powers), so a power row read "Encounter Powers
  | Encounter Power", the slot repeating its category. The Category
  column is gone; sorting by Slot groups by category instead, and the
  powers are one Powers category (at first in usage sub-bands; see
  below). The owner
  then renamed the Slot header "Category" (its cells still hold the slot
  titles; the stored sort value stays `"slot"`).
- **Sorting regroups.** Level and Slot headers sort with the candidate
  tables' header control (`th[aria-sort]` around a
  `selection-sort-button` with the chevron indicator); clicking the active
  one flips its direction (the bands reverse), the other starts
  ascending. Pick doesn't sort. The chosen sort is remembered per browser
  in localStorage (`4ecb.buildOverviewSort.v1`, a stored `"category"`
  from the first version reads as `"slot"`), as the library remembers its
  sort; the candidate tables keep none. There is no hint line above the
  table: the owner dropped "Grouped by level — select the Level or
  Category heading to regroup" (2026-11-16); the active header's
  indicator and the band titles say how it is grouped.
- **By level** (the default) is the earlier view: a band per level, every
  row, the full history including retrains ("Toughness → Improved
  Initiative").
- **By slot:** a band per category, every category listed (an empty one
  reads "Nothing in this category"), rows by level. The Powers band is
  one run of rows like the others, by level, usages intermixed: within a
  level its powers keep the Level grouping's order (by usage, then the
  Build tab's order), and the stripes run on unbroken under the band.
  Revised (owner, 2026-11-16): the band first ran in lighter usage
  sub-bands (At-Will, Encounter, Daily, Utility); the owner: "Powers
  should not be split by sub-sub headings. List them in order of level,
  with usage types intermixed." The row's `usage` now only orders a
  level's powers. It shows only what
  the character has now (owner's option i): a pick a later retrain or swap
  traded away, or that came by one (the evaluator reports a replaced
  slot's pick as the replacement's occurrence), leaves its slot's row
  (the row goes when it holds nothing else), and the replacement's row
  reads its new pick with a small muted note, "Reaping Strike (replaced
  Cleave at L4)", at the level it was gained. The names come from
  `builder-ui.ts` `replacementPickNames`, the Build tab's "old → new"
  source (`replacementPickSummary` now formats it); `replacedDefinitionId`
  also finds a traded-away retrain's pick in `replacedSelections`.
- **Unchanged:** rows open their choice like an issue's Review (the Slot
  cell's button is the row's one focus stop; a click anywhere on the row
  does the same), each band's rows are a `<tbody>` of their own so the
  shared stripes restart under every band, bands collapse and aren't
  remembered, the loading state and no evaluation of its own. Column
  widths are fixed and narrow under the `builder-tab` container query
  (42rem), so 140% zoom and the parked sidebar keep the picks lined up.
  `buildOverviewBands` (build-overview.ts) shapes either grouping.

### D114 — Rituals are learned in the Shop and listed in the Inventory

Status: accepted (2026-11-05). Supersedes the Rituals tab of the known
rituals proposal (§4; owner answers 1 and 2 of 2026-10-21).

Owner decision (2026-11-05): remove the separate Rituals tab and fold it
into the existing Shop and Inventory, "the way Loadout/Equipment modes were
unified". The tab's complaints must not recur in the new places: the Level
column title broke across two lines, "bought at level X" was unnecessary
(inventory, loadout and currency are current state in the UI), the Known
count was much smaller than its word, and the Learn/Known buttons jumped
position between modes.

- **Shop.** The Type list gains Rituals, Alchemical formulas and Martial
  practices after the item categories (ordinary options; the "Rituals and practices"
  group heading was removed by owner request, 2026-11-06;
  `LEARNING_BROWSE_CATEGORIES` in `equipment-ui.ts`), in the same table,
  toolbar, search, filters and detail pane (the ritual's card, D079).
  Buying one learns it (`learn-known`, wealth deducted at the
  `ritualCostPercent` price, as the tab charged); the gift button is Learn
  free, through the `AllowanceChoiceDialog` when several allowances fit. A
  known record (learned or granted) reads Known in the Owned column with
  Buy and Learn free disabled. "All items" stays the item categories only.
  The toolbar is the same in every category: the learning-only Known chip
  is gone (the Inventory is the known list).
- **Inventory.** After the item categories, "Rituals known",
  "Alchemical formulas known" and "Martial practices known" groups, each a
  collapsible group row on the item categories' label (its count the
  title's size), present when the character knows one of that kind, like
  an item category with holdings. A row spans the table: the name, then one
  muted line "Level N · Category · Key skill" and, where it matters, the
  source ("Granted by Druid", "Learned free (Spellbook)"); no level is
  named. Remove is the row's right-click menu (`ItemContextMenu`), inert
  with the reason on a granted record. The compact free-ritual block
  (`RitualAllowanceSummary`, 139fa6f) is a full-width row before the known
  groups, absent when nothing is left.
- **Routes.** `tab=rituals` (with any category, else Rituals) and the old
  `tab=equipment&section=practices` canonicalize to
  `tab=shop&category=<learning category>`; `tab=shop&category=rituals` is
  canonical again.
- Unchanged: the character-domain known list, allowances and wealth
  commands (`learn-known`, `remove-known`), `knownRecords` and
  `ritualAllowanceStatuses`. The shared UI pieces are
  `apps/web/src/known-records-ui.tsx` (`useKnownRecordsModel`, one model
  for the Shop's known IDs and price percent and the Inventory's groups).

Amendment (2026-11-06, owner): the Inventory list was right-aligned, "the
title is displaced by a subtitle that just repeats a bunch of info that is
in (or should be in) the card's subheading", and "'Learned free' also
resurfaces, despite making a decision earlier that we don't need to show
the provenance of rituals to the player like that" (this decision's
"bought at level X was unnecessary"). The groups are named "Rituals",
"Alchemical formulas" and "Martial practices", as in the Shop. A row is the
item rows' three cells with the name alone; no source shows in the list or
on the card (the inert Remove still gives a grant's reason). The card's
subheader carries the ritual's short fields with one-word labels, its lines
undivided: Category · Time · Skill, then Duration, Cost and any
Prerequisite each on its own line ("don't put a field with a short
fixed(ish) size value after a variable length one"); its level stays in
the type bar, its price in the footer, and its description is the body.

Amendment (2026-11-06, owner): the sheet follows the same rule as the
Inventory, showing what the character knows, not where it came from. The
on-screen sheet's ritual cards lose their "Granted by X" / "Chosen for X"
heading and the printed reference pages their "Granted by: X" first line;
`SheetLearnedReference` no longer carries an `origin`. The Inventory's
inert Remove still says why a grant can't be removed.

Amendment (2026-11-06, owner: "it looks like we lost the 'Remove' button
for known stuff (rituals etc) in the inventory table"): a known row's
actions cell has the item rows' trash Remove again, the same button
(`InventoryRemoveButton` in `EquipmentWorkspace.tsx`) with the same
click-to-arm, click-again confirm. On a granted or chosen record it stays
in place, aria-disabled, its tooltip the right-click menu's reason
(`knownRecordRemoveBlockedReason`: "Granted by Druid; it can't be
removed."). The right-click Remove stays.

Amendment (2026-11-06, owner: "we should not put fields whose size can
_vary widely_ in the subheader"; fields whose values can be phrases or
sentences go in the body, bounded lists of names or words stay): a
ritual's subheader is Category · Time · Skill alone (a formula's skill
list, up to "Arcana, Dungeoneering, or Thievery (no check)", wraps inside
that line). Duration, Cost and any Prerequisite ("Until you take an
extended rest", "50 gp plus 1 healing surge") are labelled lines at the
top of the body, above the description (`leadFields` in
`print-item-presentation.ts`, one placement per field). Deity cards follow
the same rule (D042 amendment): their Alignment, Pantheon, Domains and
Counts as are all bounded.

### D115 — A choice among named rituals is a Build-tab choice

Status: accepted (2026-11-05, owner). Amends D114's allowances.

Owner, on the psion's "1 free ritual: Sending or Tenser's Floating Disk"
allowance line: "Shouldn't that be a table choice kind of thing, rather than
something they have to navigate to the shop to look up?"

Only two providers choose among named rituals: Psion (PH3 Ritual Casting:
"Choose either Sending or Tenser's Floating Disk… It also contains another
1st-level ritual of your choice") and the Wild Sage feat (Dowsing Rod,
Portend Weather or Traveler's Camouflage). Neither stock nor CBLoader
content has a select for them, and the legacy builder had none: its saves
hold the ritual as known loot.

- **Content (D089).** `98-ritual-allowances.part` gives Psion's class record
  (`ID_FMP_CLASS_437`, so the Build tab shows it in the Class flow beside
  the augmented at-wills) and Wild Sage (`ID_FMP_FEAT_1885`, in the feat's
  flow) a `select type="Ritual" number="1" Category="ID|ID"`, stock's
  named-option idiom (Shifter Soul, Genasi Soul). The psion keeps its open
  `Ritual; 1@1<=1` allowance. The allowance grammar's `from=` restriction is
  removed. The same change adds the open allowances research found missing:
  Practiced Study (1 practice of your level or lower), Alchemical Innovator
  (2 formulas at 11, 15, 21, 25), Duplicitous Nature (2 formulas, 2 more at
  21; its doubled Bloodstinger Poison grant is now one) and the Alchemist's
  5th and 10th level formulas as "of your level or lower" (the Level 5 and
  10 Alchemist Features). The Level 5 Sorcere Adept Feature ("if you
  already have Ritual Caster, two rituals instead") is not modeled: the
  feature grants Ritual Caster itself, so "already have" can't be expressed
  (modeled since the amendment below).
- **Known.** A ritual picked in a Ritual select is known through the choice
  (`grantedKnownRecords` via `choice`, "Chosen for Psion"): changed in the
  Build tab, never removed from the Inventory, never counted against an
  allowance, marked Known in the Shop. A stored known copy of it (imported
  loot) is listed once and kept, but does not enter evaluation as an owned
  element, which would make the topology pass drop the pick
  (`projectBuildForEvaluation`).
- **Import and content updates** (`rules-engine/src/ritual-choices.ts`). An
  open Ritual choice is filled from the known entry that stands for it: one
  learned from a retired allowance of the provider or what it grants
  (`ID_INTERNAL_GRANTS_PSION#2`, Wild Sage's key), else the earliest free
  entry from imported loot. Never a bought entry or one on a current
  allowance; one entry per choice. The .dnd4e import does it in the rules
  worker, and the content-update dialog lists it ("Sending: now chosen under
  Psion") and applies it on update. It never happens silently later, so a
  player's own change stands. A psion with no matching ritual (Azreille)
  shows the choice as required.
- **Export.** The pick is dropped from the element tree and written as the
  `<loot>` the old builder stores, at its level: the imported loot it was
  filled from as it was, else new loot (`withLegacyRitualChoices`). A
  re-import fills the choice again from that loot.

Amendment (2026-11-06, owner, on the unmodeled Sorcere Adept rituals):
"Let's just do it now." The allowance grammar gains a condition part,
`requires-other=ID[|ID…]`: the allowance counts only while the character
has one of those records through an occurrence outside the provider's own
subtree (occurrence provenance in `ritual-allowances.ts`, never names). The
Level 5 Sorcere Adept Feature (`ID_TIV_CLASS_FEATURE_DRAGON_413-6-2`)
gets `Ritual; 2@5<=level; requires-other=ID_FMP_FEAT_159`, so a wizard,
a character who chose Ritual Caster or anyone else who has it from another
source gets two free rituals of their level or lower at 5; one who gets
Ritual Caster from the feature gets none. Its grant gains the stock guard
`requires="!ID_FMP_FEAT_159"` (Master Trickster's idiom), because the rules
text gives the feat only to a character without it. Legacy
`VerifyGrant` (`D20RulesEngine/-Module-.cs` ~34973) never checks for a
held element (only choices do, `D20Choice.CheckPrevious` → `AlreadyHas`
~16620–16650), so legacy holds two Ritual Caster elements, as its saves
hold Ghost Sound twice under Master Trickster and Cantrips. The modern
grant pass already skips a grant of a held record, but not when the
feature's grant lands before the other source (a wizard default arriving
in a later pass): without the guard that build held Ritual Caster twice.

### D116 — Campaigns layer a DM's content and restrictions over the server's

Status: implemented (2026-11-06); accepted the same day (owner), built
ahead of M9 (owner: "You can build it now. I'm not strict on ordering.");
roadmap M8, "Campaign slice".

Owner's user story: "as the DM, I want to use the Pathfinder setting for my
4e game. For players, the biggest change is that the list of deities
changes", with "the ability to create a 'campaign' of some sort that players
can either be invited to or add themselves to … that has all my custom
content on top of the base content served by the server (without having to
apply my custom content to the server as a whole)."

A plain personal pack can't do it: profile layers only add or replace
records by ID (`last-pack-wins-v1`), so the stock deities would stay
choosable; a personal pack applies to every new character in the browser;
and it stops the browser following server revisions (D004 amendment).

- **Model.** A Campaign is a portable, versioned document: ID, name,
  revision, house-rule content (an overlay pack) and restrictions. It is the
  legacy `D20CampaignSetting` (`reverse-engineering/docs/09-campaign-format.md`:
  `Restricted` + `Houserules`) as a native document. A character belongs to
  at most one campaign; its profile is the server packs plus the campaign
  layer, recomposed on each server revision, so server updates keep reaching
  campaign characters. Characters outside the campaign are unaffected.
- **Restrictions.** By ID (legacy's form) or by type ("Deity: campaign
  only"), so content added later is covered too; export expands a type rule
  to the legacy ID list. Restricted records stay in the catalog (prerequisites
  still resolve their names) but are not offered; an existing pick is a
  house-rule character issue with a Review target, as legacy did.
- **Distribution.** A campaign file the DM exports and players import, and
  an invite link to a copy hosted beside the private packs in `deploy/`
  (digest-pinned; hosting it applies it to nobody). A new revision reaches
  characters as the existing content-update issue and preview. No accounts
  or backend.
- **Authoring.** Until M8's editor, the DM writes the house-rule records as
  XML and builds the campaign with `content-tool`; parsing stays at pack
  build.
- **Pathfinder deities.** Alignment maps 9 → 5 in the content: LG → Lawful
  Good; NG, CG → Good; LN, N, CN → Unaligned; LE, NE → Evil; CE → Chaotic
  Evil, so `deityAlignmentIssue` works unchanged. Each deity's Pathfinder
  domains map to the 34 4e Domain records as closely as possible (not 1:1),
  so domain feats and Channel Divinity keep working.
- **Deity equivalents: `CountsAsDeity`** (owner, 2026-11-06: "add
  CountsAsDeity"). Deity-specific content stays available through
  equivalents (owner: "Moradin in D&D is roughly the same as Torag in
  Pathfinder"). About 220 stock records require a named deity (128 feats,
  25 paragon paths, 31 class features, 30 backgrounds, 5 epic destinies, 1
  power), so the equivalence lives on the campaign's deity, not on those
  records. The legacy rule language's alternates (`ConnectAlternate`,
  `RULE.cs`: CountsAsClass, CountsAsRace, CountsAsPact, CountsAsFeature;
  modern `COUNTS_AS_ALTERNATES` in `prerequisites.ts`) gain one entry,
  `deity: "CountsAsDeity"`: a `worship` requirement is also met by an owned
  same-named CountsAsDeity record, which content grants (Torag grants a
  "Moradin" CountsAsDeity). The engine knows nothing of any setting. One
  deity may count as several, and a deity with no equivalent counts as none
  but still carries mapped domains. The requirement still reads "Moradin",
  and the builder says what met it: "Must worship Moradin — met through
  Torag", for every counts-as alternate (a hybrid class's CountsAsClass
  too); a deity's card lists what it counts as after its domains. The type
  is a modern
  extension: the old builder ignores it, so an exported character fails
  those prerequisites there (exported silently, below). Stock content uses it
  too: the seven "<Deity> (Forgotten Realms)" duplicates count as their
  base deity, whose name-matched requirements they otherwise fail.
- **Owner decisions (2026-11-06).** A campaign character's base is the
  browser's active content (personal packs included) plus the campaign
  layer. Players pick a campaign in Details or with "New character in
  <campaign>" on the invite page; the library's New character is unchanged.
  A legacy save with a non-empty campaign block offers to join a matching
  installed campaign or create one from it. Restrictions cover items as
  well as build choices: the Shop doesn't sell a restricted item and an
  owned one is a house-rule issue on its holding. Under "Show all" a
  restricted option is shown but not selectable. Legacy export drops
  counts-as silently (no confirmation; this replaces the lossy-export note
  above). The Pathfinder campaign source is tracked in
  `content/campaigns/pathfinder/`; built `.4ecc` files are ignored.
- **Implementation notes (2026-11-06).** The document, its codec and
  limits, restriction resolution and `composeCampaignProfile` are
  content-pack `campaign.ts` (`.4ecc`: gzip-optional JSON; 16 MiB encoded
  and decoded, at most 10,000 house-rule records, 50,000 restricted IDs, 32
  type rules and 8 MiB of legacy house-rule XML; identity is the campaign ID
  plus content digest, the revision orders them). The legacy block is
  legacy-dnd4e `campaign-setting.ts`; house-rule XML parsing is legacy-wotc
  `house-rules.ts`, shared by `content-tool campaign build` and the browser.
  Installed documents live in the existing IndexedDB `settings` store under
  `campaign:<id>:<digest>` (browser-storage `campaign-repository.ts`, no
  schema bump; backups carry them). The web app's per-character target and
  materializer are `campaign-profile.ts`, the compose running in the content
  worker, off the main thread; Settings → Campaigns is
  `CampaignSettings.tsx`, legacy import's join-or-create offer
  `imported-campaign.ts`. (The invite page `CampaignJoinPage.tsx` at
  `<app>#/campaigns/join/<campaignId>` was removed the same day: hosted
  campaigns install by themselves, amendment below.) The revision and
  digest come from the `campaigns` entry of `runtime-config.json`, so
  the browser installs only the advertised, digest-checked document. Creating a campaign from a legacy save parses its
  `Houserules` in the browser, which D082 otherwise leaves to the content
  tool, because it is a handful of records from a character file the browser
  already reads, parsed once into the stored document
  (`campaign-from-setting.ts`, a lazily loaded chunk). Follow-ups are listed
  under the roadmap's Campaign slice.
- **Amendment (2026-11-06): `CountsAsLanguage` and counts-as stand-ins**
  (owner: "General engine rule"). The alternate table gains
  `language: "CountsAsLanguage"`, and a typed requirement whose name no
  record of its type carries reads that type's same-named counts-as records
  instead, so a campaign can rename Supernal to "Celestial" and keep "fluent
  in Supernal" met through Celestial's CountsAsLanguage "Supernal". Stock
  prerequisite results are unchanged.
- **Amendment (2026-11-06): field patches** (owner: a campaign changes one
  field of a stock record without copying it, since a whole-record override
  shadows later server fixes to the record's other fields; for Pathfinder,
  the Languages of about ten races and the names of four "Learn <language>"
  Background Choices). A campaign carries `patches`, each `{id, field,
expect, value}`: `field` is "name" or a specific's name; other top-level
  fields and prose are out of scope, and `_` fields (stored IR) are refused.
  `composeCampaignProfile` applies them to the composed records before
  restrictions resolve; a patch whose record is missing, or whose field's
  current value is not `expect`, is not applied (the server's value stays)
  and the composed pack records a `campaign.patch-not-applied` warning
  diagnostic; composition never fails. A patch on a record the campaign's
  own house rules supply is a build error (edit that record). Patches are
  in the digest, validated and bounded (10,000 patches, 4,000-character
  values). They are authored in `campaign.json`, not the house-rule XML,
  because that XML is the legacy `Houserules` block, kept verbatim for
  export and limited to RulesElement records. `campaign build --against`
  reports every patch (applies, target missing, field missing or repeated,
  stock value differs with both values): the drift guard. Legacy export
  drops patches silently and legacy import creates none; the invite page's
  summary shows a "Changed fields" count. The document format is version
  2, because a version-1 reader would ignore patches; version-1 documents
  still load as having none and keep their digests
  (`docs/content-pack-format.md`, Campaign documents).
- **Amendment (2026-11-06): record aliases** (owner-approved design: a
  renamed record keeps its old name, so everything that matches by name
  keeps working, the UI says "Also known as: Deva", and searching the old
  name finds it; owner: aliases are for same-thing renames, while deity
  equivalents such as Torag for Moradin stay counts-as). A record carries
  optional `aliases` (content-domain `aliases.ts`), in the entity and the
  pack digest only when present, so stock packs keep their digests. A
  campaign `name` patch adds the stock name automatically (Deva → Aasimar,
  Genasi → Geniekin, Supernal → Celestial); a record may also author an
  "Also Known As" specific (comma-separated), which the D20Rules parser
  consumes into `aliases` at pack build, and the reference card shows once,
  first, as "Also known as". Every name lookup reads names through
  `entityNames`: prerequisite internalization (untyped names, "<name>
  <type>", the "fluent in" and "worship" prefixes, counts-as alternates and
  stand-ins), the evaluation-time name clauses, and the evaluator's
  `RulesIndex` (grants, selections and category values by name), where a
  record that has the name itself wins over another's alias. An alias is
  the record's own name, not an alternate: the name walk's CountsAsRace
  exclusion for non-feat owners never blocks it, and nothing reports "met
  through". The builder tables' filter, the Shop search and the
  query-engine full-text index match aliases. Legacy export is by ID and
  unchanged; a campaign's legacy house-rule XML keeps "Also Known As"
  verbatim, which the old builder shows as an ordinary field. Stock
  prerequisite trees are byte-identical on the full and stock packs, and
  the legacy parity baseline is unchanged
  (`docs/content-pack-format.md`, Record aliases; `docs/rules-engine.md`).
- **Amendment (2026-11-06): prerequisite lines use current names**
  (owner decision). Players read a renamed record by its current name in
  prerequisite lines ("Prerequisite: Fetchling", not "Shadar-kai"); prose
  stays as written. Precise, not text replacement: the displayed line
  (usually the authored print line) keeps its wording, and only an old
  name the internalized rule text resolves to the renamed record is
  swapped, including inside clauses ("fluent in Supernal" → "fluent in
  Celestial"). Occurrences inside clauses naming other records are never
  touched; a line naming an old name more often than resolved clauses
  name it keeps all of them and records a diagnostic. Case follows the
  occurrence (lower-case in running text, as the books write race names).
  The lines are derived in the rules engine once per content set and
  travel with the evaluation (`EvaluatedCharacter.prerequisiteLines`), so
  composed campaign profiles need no stored field and stock packs, which
  have no aliases, are unchanged (`docs/rules-engine.md`, prerequisite
  display). `campaign build --against` lists the lines left unchanged
  (`prerequisiteRenames`), the drift guard for renames. Pathfinder
  revision 5 (2026-11-06) is the first campaign to use aliases, rule
  patches and renames: its 70 non-language copies became patches, its
  CountsAsLanguage records aliases, and five races are renamed (Deva is
  not); race power `Display` labels stay unpatched because no surface
  shows them.
- **Amendment (2026-11-06): rule patches** (owner-approved: the Pathfinder
  campaign carried about 70 full copies of stock records — race Grants,
  races, familiars, feats, items, Shifter backgrounds, class features —
  only to change what they grant or offer, and a copy hides later server
  fixes to the record's other fields). A `patches` entry may be a rule
  patch `{id, rule}`, one operation on the record's rule elements: `set`
  attributes, `replaceId` (a whole ID token in attribute values, e.g. a
  grant's `name` or one entry of a select's `Category`), `replaceWith` an
  element in place, `remove`, or `add` elements (appended, or placed
  `before`/`after` one anchor element: rule positions key a character's
  saved grant and choice occurrences, so a patch replacing a copy that
  characters were built on must keep the copy's order). Each operation but `add`
  carries a `match` (element name and attribute values) and an optional
  `count` (default 1): its drift guard, applied only when exactly that many
  elements match; `add` applies only while none of its elements is
  present. A record's rule patches apply in order after its field patches
  (layering, field patches, rule patches, restrictions: the two kinds touch
  different parts of a record, and restrictions resolve over the result);
  one that does not apply leaves the server's rules and a
  `campaign.rule-patch-not-applied` warning, never a failed composition.
  Field patches also gain `"prerequisites"` (the `<Prereqs>` line; empty
  removes it), because the five Moteborn language options change their
  prerequisites with their rules. Stored `_Prerequisite IR` is never stale:
  a campaign composition always has two or more layers and
  `composeContentPacks` drops stored prerequisite IR from multi-layer packs.
  Category edits were not needed: of the 82 Pathfinder records that replace
  a stock ID, only Abyssal and Supernal change categories, and the 12
  Language copies stay full copies anyway, because the `Language:
campaign-only` type rule exempts only house-rule records (and Giant, Deep
  Speech and Supernal change their description prose). A prototype
  conversion turned the other 70 into 9 field and 124 rule patches whose
  composed records equal the copies' exactly, rule ordinals included
  (appending instead of anchoring, three — Scholar L10, the Ioun Stone of
  Perfect Language and the Helm of Languages — differed in grant order). The document format is version 3: a version-2
  reader would refuse rule patches as malformed and read "prerequisites" as
  a specific; version-2 documents keep loading with their digests (a
  recorded version-2 digest is a test golden) and cannot carry either.
  Patches of both kinds are in the digest, validated and bounded; one on a
  house-rule record is a build error; `campaign build --against` reports
  each rule patch with its status (applies, target missing, no match,
  ambiguous, present) and the matched elements; `campaign inspect` counts
  them; the invite page shows "Changed rules". Legacy export drops them
  silently and legacy import creates none (`docs/content-pack-format.md`,
  Rule patches).
- **Amendment (2026-11-06): alternate names replace the race renames**
  (owner decision, reversing revision 5's five race renames: "keep all
  the racial stuff pinned to Shadar-Kai (including feats, etc), but just
  make it known in the race's title and detail card that the Pathfinder
  race name is an alternate name for the 4e race. Otherwise, we're going
  to just confuse players with prose mentioning the name in some places,
  fields mentioning the new name in others … So fetchling would be
  'Shadar-Kai (Fetchling)'"). Languages keep their renames (owner:
  languages are names that map 1-to-1; Celestial keeps "Also known as:
  Supernal"). A campaign gives a stock record a setting name without
  renaming it with an alternate-name patch `{id, alternateName}`, stored
  as `ContentEntity.alternateName` (one name; in the entity and the pack
  digest only when present), distinct from rename aliases because it
  displays differently: the builder's choice-table row and detail card
  title the record "Shadar-kai (Fetchling)" (`entityTitle`: the record's
  own name and capitalization, then the alternate in parentheses), and
  the card's first line says "Called Fetchling in this campaign."; an
  alias keeps its "Also known as" line. Name lookups, the builder table
  filter, the Shop search and the compendium index match an alternate
  name like an alias (`entityNames`, `entityOtherNames`), so "Fetchling"
  finds Shadar-kai; prerequisite display lines never change for one
  (only aliases are old names), and no other rule reads it. The drift
  guard: a patch applies only when its record exists and none of the
  record's names already is the alternate name; otherwise the
  composition keeps the record as it is with a
  `campaign.patch-not-applied` warning. One per record; on a house-rule
  record a build error (name it there). It applies after field patches
  and before rule patches, and `campaign build --against` lists each
  (`alternateNames`: ID, record name, alternate name, status);
  `campaign inspect` counts them and the invite page shows "Alternate
  names". The document format is version 4, because a version-3 reader
  refuses the patch as malformed; versions 1-3 keep loading with their
  digests (a recorded version-3 digest is a test golden) and cannot
  carry one. Legacy export drops it silently (the old builder shows the
  stock name) and legacy import creates none. Only the choice-table row
  and the detail card use the title: the builder sidebar subtitle
  ("Shadar-kai Cleric 7"), the Build tab's summaries, the library's Race
  column and the sheet's Race line keep the record's name, an owner call
  if the setting name should show there too. Pathfinder revision 6
  removes the five race `name` patches and their 49 embedded-name patches
  (feats, paragon paths, racial traits, powers, items, backgrounds) and
  gives Genasi, Shadar-kai, Kenku, Vryloka and Warforged the alternate
  names Geniekin, Fetchling, Tengu, Dhampir and Automaton; its
  prerequisite-rename report now lists only language lines (6 renamed,
  none unchanged).
- **Amendment (2026-11-06): alternate race names dropped entirely**
  (owner decision: "Drop them entirely"). The parenthetical tags
  ("Shadar-kai (Fetchling)") are noise: a player reads the 4e race
  everywhere else (feats, paths, sheet, sidebar), so a second name in only
  the table and card adds nothing to choose by. Pathfinder races are the
  plain 4e records, with neither renames nor alternate names, and the
  feature is removed: no `alternateName` patch kind or
  `ContentEntity.alternateName`, no title form or "Called … in this
  campaign." line, no alternate-name search or lookup matching, no
  `alternateNames` in `campaign build --against` / `campaign inspect`,
  no "Alternate names" invite line; `content-tool campaign build`
  refuses an `alternateName` patch. Record aliases ("Also known as", the
  language renames) and counts-as search are unchanged. Builds write
  campaign format version 3 again, the lowest version their content
  needs, so a rebuild gets the digest version 3 always gave. Version-4
  documents (Pathfinder revision 6, already installed in browsers) keep
  loading with their digests (a recorded version-4 digest is a test
  golden): their alternate-name entries stay in `patches` only for the
  digest, change nothing, and composition notes them with one `info`
  diagnostic (`campaign.alternate-names-ignored`) that no surface shows.
  Pathfinder revision 7 removes the five alternate-name patches; languages
  are unchanged (36 field and 101 rule patches, all applying, 159 records
  restricted over the full pack).
- **Amendment (2026-11-06): campaign descriptions** (owner decision). A
  campaign carries an optional DM-written `description`, a short
  plain-text summary in `campaign.json`, because the generated counts
  can't say what the DM intends. It is part of the document and its
  digest; one line of at most 500 trimmed characters, no control
  characters, never markup. Settings → Campaigns shows it in a Description
  column (owner: like the builder tables' short-description column,
  reusing its three-line clamp; empty when absent) and `campaign inspect`
  prints it; the invite page is left as it was, because the owner decided
  the same day to remove it (a follow-up makes hosted campaigns install
  automatically). Legacy export drops it silently (the legacy block has a
  name only) and legacy import creates none. The document format is
  version 5 for a campaign with a description, version 3 plus the field:
  a version-3 reader would otherwise refuse the document as a digest
  mismatch, as if it were corrupt, instead of as an unsupported version.
  Builds still write the lowest version their content needs, so a
  campaign without a description stays version 3 with its digest; versions
  1-4 keep loading with theirs (a recorded version-5 digest is a test
  golden). Pathfinder revision 8 adds "Replaced 4e's gods and languages
  with their equivalents from Pathfinder's campaign setting." and is
  otherwise unchanged (36 field and 101 rule patches, all applying, 159
  records restricted over the full pack)
  (`docs/content-pack-format.md`, Description).
- **Amendment (2026-11-06): hosted campaigns install by themselves; no
  invite page** (owner: "there's no need for a shortcut - all the hosted
  campaigns are already added"). This replaces the invite link of
  Distribution and "New character in <campaign>" of the owner decisions
  above. Every campaign in runtime-config `campaigns` is installed in the
  background on app load, with the same size-limited, identity- and
  digest-checked download as a newer revision (`App.tsx`'s
  `refreshInstalledCampaigns`, `runtime-content.ts`
  `advertisedCampaignsToInstall`: every advertised campaign not installed,
  and every newer revision of one installed); a failure is quiet and
  retried next load, and only what the server advertises is fetched.
  Hosting a campaign therefore adds it to every browser of the group, in
  Details' Campaign select and Settings → Campaigns, but still moves no
  character into it. Removed: the `#/campaigns/join/<id>` route (an old
  link canonicalizes to `#/settings`, where the campaign is listed),
  `CampaignJoinPage.tsx`, `campaign-join-ui.ts`, Settings' Copy invite
  link, the content worker's `campaign-removed-records` request and
  content-pack `campaignRemovedRecordCounts` (nothing else used them),
  and `newCharacter`'s campaign argument. Settings → Campaigns keeps
  Import campaign… (a campaign file still works for a campaign the server
  doesn't host) and Export; a hosted campaign's Remove stays visible but
  disabled (aria-disabled, hover reason "Hosted by your group's server"),
  since it would come back on the next load; an imported one removes as
  before, blocked while a character uses it.
- **Amendment (2026-11-07): Pathfinder's wider language list; no Learn
  choice restricted** (owner decisions). Revision 10 adds 42 PathfinderWiki
  languages as new records (monster-named ones and sign languages left
  out): 26 regional human languages with the Starting category, so every
  unspecified "choice of one other" offers them beside the 11 common ones;
  and, without it, 7 ancient and 9 planar and Darklands languages,
  offered where a feature names them or takes any language. Every
  campaign language authors a `Language Group` (Common, Regional,
  Uncommon, Ancient) that bands the language tables (D042 amendment of
  2026-11-07). A stock language with a convincing Pathfinder equivalent
  is that language's "Also Known As" (Netherese: Thassilonian, Shou: Tien,
  Tulgan: Hongali, Untheric: Ancient Osiriani, Thayan: Osiriani, Damaran:
  Hallit), so a requirement naming it resolves; the stock records stay
  restricted. Swap, don't restrict: none of the 11 "Learn <language>"
  background choices is restricted any more. Each with an equivalent is
  renamed and grants it, its background association renamed to match
  (Learn Hallit, Thassilonian, Tien, Osiriani, Hongali, Ancient Osiriani;
  Argon, an altered Common of northern sea-raiding barbarians, becomes
  Learn Skald without an alias, since nothing names Argon); the rest have
  no single equivalent and become a choice of one language: Chondathan
  "Learn a regional language" (the 26), Riedran "Learn a Tian language"
  (the 7 of Tian Xia; Tien alone would duplicate Learn Tien), Quori
  "Learn a planar language" (15), Thri-kreen "Learn an uncommon
  language" (22). The Shifter backgrounds that granted Damaran, Netherese
  and Shou grant Hallit, Thassilonian and Tien instead of a common
  choice. The race picks that add an uncommon language to the common
  ones (Tiefling, Deva, Shadar-kai, Shade, Revenant, Vryloka) offer
  "Starting" plus their extras, so they include the regional languages.
  Scholar L10, the Ioun Stone of Perfect Language and the Helm of
  Languages grant all 66 campaign languages. (Revision 11, below,
  replaces the equivalents, aliases and Learn choices for setting
  languages.)
- **Amendment (2026-11-07, owner rule): direct equivalents vs
  setting-specific languages; Pathfinder revision 11.** A stock language
  has a Pathfinder equivalent only when it is a direct equivalent, a
  language spoken by a kind of creature, usually one with a mechanical
  creature type: Supernal → Celestial, Giant → Jotun, Deep Speech →
  Undercommon, Primordial → the elemental tongues, Unseelie fey → Sylvan
  (all fey speak Sylvan; Sylvan is "Also Known As" Unseelie fey and the
  Unseelie Agent feature grants it), and a race's own language, as Orcish
  for orcs or Sylvan for fey. These keep their aliases, grants and names. A setting-specific language, the language of
  a culture or people of one setting (Damaran, Netherese, Shou, Thayan,
  Tulgan, Untheric, Chondathan, Argon, Quori, Riedran, Thri-Kreen), gets
  no guessed equivalent: wherever stock content grants, offers or names
  one, the campaign offers an open choice of any language other than the
  11 common ones (the 26 regional, 22 uncommon and 7 ancient, banded), and
  the player or DM decides what fits. Setting-specific mechanical choices
  that can be reflavored (Forgotten Realms, Eberron and Dark Sun
  backgrounds and races) stay available; only their setting-tied
  language part is generalized. Revision 11 therefore drops the six
  setting aliases of revision 10; the Thri-Kreen race and the Shifter
  backgrounds Luruar, Luskan, Moonshae Isles, Rashemen and Sembia offer
  the open choice (Tethyr: Draconic or the open choice); the 11 setting
  "Learn <language>" background choices are restricted again, replaced by
  one house-rule "Learn another language" choice of the 55 for a
  background associating any of them. Restricting them is not the
  restrict-the-whole-record case ("swap, don't restrict"): each would be
  an identical "Learn another language" row, so the duplicates go and one
  record carries them all. The any-language backgrounds (Bounty Hunter,
  Infiltrator, Lost Kin, Unhomed, Wandering Master: "Any one other than
  Abyssal or Supernal") get a second record of the same name, never
  eligible together with the first, without Abyssal and Celestial, as
  stock content keeps Abyssal and Supernal from them. Card text follows
  the rules: field patches rename creature-type languages in Associated
  Languages, Benefit, Short Description, Constant Benefits, Property,
  Power and Effect (to the tongue the rules grant where there is one, else
  "an elemental tongue") and word the setting ones as the open choice
  ("Any language other than the common ones"). Descriptions and fields
  that occur several times on a record (Staff of Tongues' second
  Property) cannot be field-patched and keep the stock wording for now
  (revision 12, below, patches them).
  The Helm of Languages grants the 64 campaign languages other than
  Abyssal and Celestial, as its text says.
- **Amendment (2026-11-07, owner-approved): text patches, campaign
  document version 6; Pathfinder revision 12.** Field patches reach two
  more targets, so a campaign renames languages in every text a card
  shows without copying the record:
  - `field: "description"` / `"flavor"` patch the record's description or
    flavor text by passage: `expect` is a passage that must appear in the
    text exactly once, `value` replaces it, and a record's several passage
    patches apply in the order authored. Chosen over a whole-text
    `expect`: descriptions run to 14,000 characters (artifact concordance
    tables), past the 4,000-character limit, a DM copying a whole
    description with its tabs and newlines would get it wrong, and any
    unrelated server correction anywhere in the text would stop the patch.
    A passage is what the DM reads on the card and means to change, and
    the exactly-once guard is a rule patch's match with its default
    `count` of 1: a passage no longer there or now repeated does not apply
    and `--against` says so (`passage-missing`, `passage-ambiguous` with
    the count); no `count` option, since a longer passage is the safer
    way to change two mentions. Flavor joined description because the
    same survey found flavor text naming Supernal and Primordial (12
    records), unreachable for the same reason.
  - `occurrence` (1-based, specifics only) names one of several
    same-named specifics, with `expect` still that occurrence's whole
    value; without it a repeated field stays `field-ambiguous`.
  - Version 6 (description optional) is written only when a patch needs
    it; earlier documents keep their digests and meaning (there
    "description" and "flavor" name specifics, and `occurrence` is
    refused). A deployed version-5 client refuses a version-6 document
    as "Unsupported campaign version: 6": the background install of a
    hosted campaign swallows it and retries each load, so the player sees
    nothing and keeps the installed revision until the app updates; it
    never applies part of one. Release order: deploy the code before
    publishing a version-6 campaign, or its players wait for the code.
  - Pathfinder revision 12 applies the owner rule above to every text the
    revision-11 survey (widened to flavor, and to mentions without
    "language" beside them) found: creature-type equivalents take the
    Pathfinder name (the tongue the rules grant, else "an elemental
    tongue"), Book Imp-style fiend marks Infernal (Infernal Slave's "a
    Supernal rune"). The aberrant Deep Speech mentions read Aklo:
    owner-confirmed 2026-11-07 (Githyanki, Githzerai, Shardmind,
    Beholderkin, Deep Sage, Escaped Thrall, the Coat of Eyes). The four
    Moteborn language options' stock lore, which derives Dwarven from
    Supernal and Jotun from Primordial, is replaced by what each option
    teaches ("Jotun is the language of giants."). Lore about peoples and
    beings stays (the Netherese of Umbriri, Netheril and Scion of Shadow,
    thri-kreen, the quori, Unseelie fey creatures, primordials and
    "primordial ice", Use Cinderspeech's "adapted from the Primordial
    language", the power name Supernal Radiance).

- **Amendment (2026-11-07, owner house rules): bonus slots; Pathfinder
  revision 13.** A campaign adds a slot by a rule patch that `add`s a
  select after a stock level record's last rule, so the stock selects'
  ordinals (which key saved choices) never move; the select's `name`
  attribute is what the builder titles the choice. Pathfinder: every 4th
  level one "Bonus Skill, Racial or Theme Utility" (Category
  `$$LEVEL,Skill Power|Any Class,Utility`: the Skill Power feat's
  selector plus the stock "Any Class" utility pool, which the powers'
  own race, theme and skill-training prerequisites limit to what the
  character qualifies for), and a "Flavor Feat" at levels 1, 11 and 21
  (the stock level feat selector). The flavor restriction ("benefits must
  apply only against a particular kind of creature, effect, or
  circumstance, never always-on bonuses to attack, damage, defenses, hit
  points, or skills") is honor-system: the builder offers every legal
  feat, and the guideline is in the campaign description, the only
  campaign text players see (no new UI). With it, a leading `$$LEVEL`
  in a category now limits candidates to the character's level, as
  native `CategoryMatch::FromString` does (the stock Skill Power feat
  offered above-level powers before).

### D117 — Right-click is a shortcut, never the only way to an action

Status: accepted (2026-11-06, owner).

Owner rule: "we should avoid hiding features like this behind right click
unless there is no main-UI alternative." Right-click menus stay (the legacy
builder's habit, and a fast path for desktop players), but every action they
offer also has a visible control. Owner decision for the Inventory: the
selected holding's actions are buttons in its detail pane.

- **One list.** `EquipmentWorkspace`'s `itemActions(entry)` (label, key,
  `checked`, `disabledReason`, `onSelect`) builds both the holding's
  right-click menu (`ItemContextMenu`) and the pane's button row
  (`ItemActionButtons`, `.item-detail-actions`, above the item card), so
  they cannot drift. A checkable menu item is a toggle button
  (`aria-pressed`, a check while on); an inert one keeps its reason as the
  tooltip, present but inert in both places.
- **The actions** (the whole menu, surveyed): "Wield two-handed" on a
  versatile weapon the player chooses how to wield (absent when size
  forces both hands, D102); on a dragonshard augment one "Attach to
  <item>" toggle per eligible host (or an inert "Attach to…" when there is
  none) and "Detach" (inert while loose); "<Choose …>…" per item-owned
  choice, opening `ItemChoiceDialog` (inert when the content offers
  nothing). The Loadout's slot right-click is the same menu; focusing a
  slot selects its holding, so the same buttons show in the pane there.
  The known-record menu's only action, Remove, already has the row's
  trash button.
- **Wording.** An item-choice issue now says to make the choice "from its
  detail pane on the Inventory tab", not to right-click.
- **Sheet Edit mode.** Its right-click hide/show on cards and page-1
  reminder rows briefly had visible eye toggles; the owner replaced them
  with a toolbar hint the same day, because a card's toggle covered the
  power card's usage icons (D099 amendments, 2026-11-06). The hint is the
  main-UI pointer to the right-click action there.

### D118 — An augmentable power prints as one card, laid out like the book

Status: accepted (2026-11-06, owner). A deliberate difference from the
legacy sheet.

An augmentable psionic power (a record with `_AugmentVersions`, whose
version records carry `_AugmentParent`) is one power with one use. The
rules engine still evaluates one power per version, as native
`CharPowerAugmentCount` does (a locked power, `_SuppressAugments`, has only
version 0), because each version has its own attack and damage. The legacy
sheet prints a card per version ("Stygian Strike (Augment 0)", "Stygian
Strike (Augment 2)", CharTracker `CharacterSheetDisplay.cs` ~1078). Owner
decision: one card per power, as the rulebook prints it.

- **The card** (`sheet-model/src/augment-cards.ts`,
  `withCombinedAugmentCards`/`combinedAugmentCard`): the lowest present
  version's card (version 0, the unaugmented power, with its evaluated
  numbers) under the parent's ID and name, and the parent's flavor,
  prerequisites, description and source; then one `SheetPowerAugment` per
  further version, in `_AugmentVersions` order (versions need not be
  contiguous: 0, 2): "Augment N" from the parent's `Augment` marker, the
  parent's authored fields under that marker (the indented " Hit" and
  similar, labels trimmed, personalized like every card field: "Hit: As
  above, and …"), and that version's evaluated attack and damage only where
  they differ from the base's for the same weapon and attack (`numbers`,
  copied from the version's evaluated card, never recomputed). A parent
  without an authored block for a version shows that version's differing
  fields. A locked power's card has no augment sections.
  `SheetCard.augmentVersionIds` lists the versions shown.
- **Every surface.** The evaluated sheet, the legacy-cache sheet (which
  lists the parent itself: its own fields are split the same way, without
  numbers) and `createSheetPowerCardFinder` all build it, so the print deck,
  screen sheet, builder panes, power index, page-1 lists and scratchpad
  show the same one card (D079). The finder answers a lookup by the parent
  or any version's record: the owned versions, else hypothetical versions
  the builder evaluates (`BuilderCards.tsx`), else every version's authored
  card. `PowerCard.tsx` prints each augment as a section after the rules
  (`print-card-augment`: a bold "Augment N" line, the numbers as rule lines,
  then its rules); it goes through the normal print fit.
- **Saved layouts.** The card's deck key is the parent's (`power:<parent
id>`). `applySheetLayout` reads a saved layout's former version keys as
  this card's: it is hidden when the card's key or every version's key is
  hidden, and a stored order places it at its first version's place;
  showing it clears the version keys too (`SheetLayoutCard.layoutAliases`,
  `sheetLayoutCardKeys`).
- The scratchpad's tracking rows need no special case any more (one card,
  one row); the interim `SheetCard.augmentParent` is gone.

### D119 — A bare race name in a prerequisite means the race

Status: accepted (2026-11-07, owner). A deliberate difference from the
legacy engine.

Native InternalizeElement (`-Module-.cs` ~29875) meets an untyped name
clause with any record of that name, skipping only Grants, CountsAsRace
outside feats and the Assassin background (D089 port,
`internalizedDefinitions`). So the stock "Thri-kreen" clause of Flailing
Claws, Four-Armed Flurry, Hunting Thri-Kreen, Sturdy Plating and Past Soul
(thri-kreen) resolves to the Thri-Kreen race, its CountsAsRace, the
Thri-Kreen language and the Thri-Kreen background association; "Goblin"
likewise to the Goblin race, language and association. A human who learned
the language, or took a Tablelands background (which grants the
association), met it; in the Pathfinder campaign the same held for the
Halfling and Gnoll languages. The rules mean the race (owner: "a human who
learns the language qualifies, which makes no sense"), so the rules win
over legacy behavior here.

- **The reading** (`bareNameReading` in rules-engine `prerequisites.ts`,
  applied to the untyped name walk only): when the same-named records
  include a Race or CountsAsRace, a same-named Language does not meet the
  clause; and a Background Association, the internal link a background
  grants for its benefit list, never meets a name another record answers.
  A record named by its ID, typed references ("Thri-kreen language",
  "fluent in Goblin", "Goblin background association") and a name only a
  language carries ("Draconic") are unchanged.
- `PREREQUISITE_IR_VERSION` is 2, so packs built earlier keep their stored
  trees out of use until rebuilt (the engine internalizes the text
  itself); `RULES_EVALUATION_CACHE_VERSION` is bumped. Survey of the full
  pack's stored trees: the only untyped clauses naming a Race and a
  Language are "thri-kreen" (5) and "goblin" (5); `pnpm parity:baseline`
  is unchanged.

### D120 — Prose-only situational bonuses join the conditional panes; background benefits are reminders

Status: accepted (2026-11-07, owner).

Page 1 showed a situational bonus only when a statadd with a `condition`
carried it (the Conditional modifiers pane, `conditionalModifiers` and
`defensiveStatTraits`) or when the record's text passed the reminder test
(when/if/trigger…). A record whose bonus exists only in its prose fell
through both: Foreign Memories has no rules at all ("+5 feat bonus to
Arcana, Insight, History, and Dungeoneering checks as they relate to
aberrant creatures"); Stone Cunning's statadd carries only its flat
Dungeoneering half; Enemy of the Darkness carries initiative and
Perception but not "saving throws against poison".

- **Detection at pack build.** The legacy-wotc import
  (`legacy-wotc/src/prose-bonuses.ts`) parses each feature's full text
  (else its benefit, else its note), each item's Property text (never its
  powers) and a Background Choice's or self-implementing background's
  benefit, and stores `_Prose Bonuses IR` (content-domain
  `prose-bonuses.ts`, `PROSE_BONUSES_VERSION` 1, golden-tested). It keeps
  only **standing** bonuses: a signed amount to a skill, kind of check,
  defense, save, initiative, speed or resistance, granted to the character
  ("you gain", "Gain a…", "grants you", "you and allies…"), with a
  condition before or after it, and no duration, action trigger, action
  point, choice or modification of another bonus. Clauses the record's
  own statadds carry (same stat, amount and type; a statadd routed
  through the record's own stat; legacy `resist:<condition>` stats; a
  statadd condition that swallowed the clause) are left out. A flat prose
  bonus without a statadd is missing content, not a situation, and is
  skipped, except checks no stat holds ("Strength ability checks").
- **Coverage (full pack, hand-labelled).** The owner's raw rule ("text
  mentions a bonus, no statadd of that stat") matches 2,030 records,
  mostly triggered or temporary effects and other creatures' bonuses
  (already reminders or power text). The standing parse keeps 235 records
  (252 bonuses: 150 magic items, 42 class features, 37 feats, 16 gear,
  the rest racial traits, a theme, item-set benefits and two
  backgrounds); the last precision sample was 48/50 before its two
  patterns were fixed. Known misses: a bonus whose clause follows a
  non-target ("+2 to Intelligence attacks, and a +4 to Intelligence
  checks"), "the owner/master gains", choice-dependent bonuses.
- **Where it shows.** sheet-model `proseBonusRows`
  (`prose-bonus-modifiers.ts`) reads the field for page 1's features, the
  picks made under them and equipped holdings (`OverviewInventory`
  `definitionIds`), and adds each bonus where a conditional statadd of the
  stat would go: skills, checks, defenses, initiative and speed as
  conditional modifiers; saves and resistances as defensive traits
  (`conditional`, `authored`). The text is the record's own clause. A
  bonus the evaluation already carries from the same source (same stat and
  amount) is dropped. The rows carry the record's source keys, so the
  reminder dedup (reminder-coverage.ts) drops a reminder the row covers.
  Content corrections were not needed; they stay the tool for a wrong or
  missing statadd.
- **Background benefits** (`background-benefits.ts`). A chosen benefit
  (the "Background benefit" row's Background Choice) and the benefit of a
  background that implements it itself ("Shifter - The Dalelands") are
  "Remember in play" Other reminders when they hold a mechanical benefit
  the build does not apply: a reroll, Terrain Walk, a skill substitution,
  four failed death saves. Class skills, languages, proficiencies,
  starting hit points and flat bonuses and resistances are left out;
  conditional bonuses stay deduped against the panes. Theme, paragon and
  epic features are Class Feature records and already reached reminders;
  Background was the only feature group that never did.
- Limitation: a campaign `description` patch does not re-run pack-build
  parses, so a patched record keeps the stock text's prose bonuses (as
  with `_Note Values IR`).

### D121 — A select's count can follow an ability; Pathfinder bonus languages

Status: accepted (2026-11-07, owner).

Owner house rule for the Pathfinder campaign (revision 14): a character
learns bonus languages equal to their Intelligence modifier (minimum 1) at
1st level, and one more, chosen at that level, each time a later increase
raises the modifier. Any of the campaign's 66 languages may be chosen; the
DM enforces any further restriction.

- **Rule language extension.** The legacy rule language has no
  stat-dependent choice count (`number` is an integer, `requires` tests
  only ownership, `statmin` gates only statadds), and no stock content
  needs one. A select's `number` may now be `ABILITYMOD(X)`,
  `MINONEMOD(X)` or `HALFMOD(X)` (the statadd link forms, computed by the
  same `linkedAbilityModifier`) of an ability at the choice's level,
  optionally wrapped in `GAIN(…)`: how far it exceeds its highest value at
  any earlier level (0 before level 1), never below 0 (rules-engine
  `ir.ts` `SelectCountFormula`). Modern-only: legacy export writes the
  picks as ordinary rules-legal languages the old builder has no slot for,
  as with every rule patch (D116).
- **Evaluation.** Abilities depend on choices (a racial +2), so the
  count is resolved after the stats: the topology pass assumes the slots
  the saved picks fill, the formula's slots are listed afterwards with the
  resolved count (the current level from its stats, an earlier level from
  its prerequisite scope, D106: no item adds an ability score), and
  `evaluateCharacter` runs once more only when the resolved count keeps or
  drops a different saved pick or fills a different default. What the
  slots hold never changes the abilities they follow, so that pass
  settles it (capped at three passes). A pick past the count (Intelligence
  lowered after choosing) is kept, inactive, until the count returns; no
  issue is raised (a legacy-format-style dormant pick, not a choice to
  make).
- **Pathfinder.** Thirty rule patches add `<select type="Language"
name="Bonus Language" number="GAIN(MINONEMOD(Intelligence))"
Category="…the 66 languages…">` after each level record's last rule
  (after revision 13's bonus slots, so earlier ordinals keep their saved
  choices). The explicit category offers exactly the 66, not the kept
  All, Secret Language and The language of the mind records. Existing
  characters see the new choice as an open choice once they move to
  revision 14. The campaign description names the rule.

### D122 — Share a character between devices with a 6-digit code

Status: accepted (2026-11-07, owner).

A player moves a character from one device to another the way Pathbuilder
does: **Share** on device A uploads it and shows a 6-digit code; **Receive**
on device B takes the code and adds the character to the library. Manual
`.4ecb` export/import stays the fallback (D013, D015).

- **Trusted relay for handoff (amends D010).** The share relay stores the
  character in plaintext, in memory only, for at most ten minutes and until
  its first download; TLS protects it in transit. A 6-digit code cannot
  carry a key the relay couldn't brute-force, and the owner runs the relay
  for their own group: a guessed code exposes one character the owner of
  the code can re-share in seconds. D010's end-to-end encryption still
  governs M7's live sessions and QR handoff, which may be added later
  without changing this relay's contract.
- **Store-and-forward HTTP, not WebSocket.** The two devices need not be
  online together. `POST /api/share` returns `{code, expiresAt}`;
  `GET /api/share/<code>` returns the bytes once and deletes them. The
  payload is the `.4ecb` single-character package (record, digest, bound
  campaign), gzip'd; the relay never parses it.
- **Limits** (environment-configurable): 10-minute TTL, single use, 8 MiB
  payload, 5 active shares per client IP, 100 in total, 256 MiB stored in
  total, and about 10 wrong codes per IP per minute. The client IP comes
  from the proxy's `X-Forwarded-For` through nginx's realip module.
- **Same container.** The relay is a small Node service
  (`apps/share-relay`) started beside nginx in the existing image, behind
  nginx at `/api/share/`, so homenet and CI publish one image as before.
  It runs only when `runtime-config.json` sets
  `features.characterShare`. Same origin, so the hosting proxy's invite
  gate covers sharing and receiving with no auth of its own.
- **Receiving reuses native import.** The download goes through the same
  validated path as a `.4ecb` file. When its character's ID is already in
  the library, a modal asks Replace / Keep both / Cancel; native
  `.4ecb` file import asks the same way (it used to keep both silently).
- **Always-present controls.** Share and Receive are shown even when the
  server doesn't offer sharing or the browser is offline; the dialog says
  why.
- Amendment (2026-11-07, owner, Pathfinder revision 15): the minimum is
  0, not 1. The patches' formula is `GAIN(ABILITYMOD(Intelligence))`: a
  modifier of 0 or less gives no bonus language at 1st level, and since
  `GAIN` measures from 0 a later rise counts only above 0. The campaign
  description says "(if positive)". A character with a saved 1st-level
  pick and a modifier of 0 or less keeps it, inactive (the over-count
  rule above).
  The select's name, the Build tab's choice title, is now "Bonus
  Languages".

### D123 — Shared 4e code lives in the 4e-kit submodule

Status: accepted (2026-11-12, owner).

4ecb and the sibling 4e DM Dashboard share D&D 4e vocabulary (action types
and their glyphs, usages, defenses, damage types, conditions, the XP table),
the content schema, and the `CharacterSnapshot` 4ecb will export. That code
lives in its own GPL-3.0-or-later repository, 4e-kit, included in both apps
as a git submodule (`vendor/4e-kit`) and imported as TypeScript source
through the `@kit` alias; it has no build step, and the submodule commit is
the pinned version.

- Shared code changes in 4e-kit first, then each app bumps its submodule.
  The kit keeps its own style and tests and is excluded from 4ecb's ESLint,
  Prettier and test run; 4ecb's typecheck covers the kit modules it imports.
- The Docker build copies `vendor/4e-kit`; CI initializes that submodule
  only (`cbloader-source` stays reference material).
- First use: `powerActionSymbol` maps a power's action text to a kit
  `ActionType` and prints the kit's `ACTION_TYPE_SYMBOLS`, so both apps show
  the same glyphs.

### D124 — Softened power-usage tones on screen; printed cards stay vivid

Status: accepted (2026-11-12, owner).

The visual language adopted the exact legacy sheet colors (at-will
`#006400`, encounter `#8B0000`, utility `#000080`, item `#FF8C00`) for every
surface. The owner approved softer power tones for the on-screen builder;
printed cards keep the vivid legacy colors.

- Light tokens (`01-base.css`): at-will `#286023`, encounter `#782b22`,
  utility `#09205b`, item `#f49340`; daily `#808080` and feature `#5e3a78`
  are unchanged. The `-soft` tints are unchanged.
- Dark `.tone-*` overrides (`12-choice-details.css`): at-will `#7dbc8a`,
  encounter `#d68784`, utility `#8d9fe0`, feature `#b08ecd`, item `#e8ab5c`;
  daily `#b8bec7` is unchanged. Dark utility now also sets
  `--tone-contrast: #111727` like the others (white on its light blue was
  2.6:1).
- Builder panel cards (`.is-panel`, D079) no longer share the printed
  `--card-color` in the light theme: on screen, at-will, encounter, utility
  and item panel cards take the tokens above. Daily keeps the printed `#777`
  (the token `#808080` is 3.95:1 under the white title) and feature was
  already the token. This amends D079's "builder tones match printed cards"
  for color only.
- Dark-theme panel cards (`06-cards.css`, both dark scopes) take the same
  OKLCH chroma cap of 0.10 at their hue and lightness, under white titles:
  at-will `#2d6644` and daily `#6b7280` unchanged, encounter `#853c3b`
  (was `#8c3535`), utility `#40518d` (was `#3346b5`), feature `#74538f` (was
  `#7a4b9c`), item `#a06b31` (was `#e08a12`). The item panel card was darkened
  for a white title and type bar like the power cards (its `#111` text would
  read 4.2:1 on the new fill). White title contrast: 6.8, 7.8, 4.8, 7.6, 6.2,
  4.5:1. The color-mix bands and the dark item-power headings still read
  above 7.7:1 under the `#e7e9ee` card ink.
- Every `.print-*` rule keeps its color, and `--success`/`--danger` keep
  `#006400`/`#8b0000`.
- Title text and contrast: white on at-will 7.5:1, encounter 9.7:1, utility
  15.3:1, feature 8.9:1; `#251506` on item 7.7:1 (the panel item title's
  `#111` 8.2:1). Dark tones under `#111727`: 8.0, 6.5, 9.6 (daily), 6.9,
  6.5, 8.9:1.
- The shared 4e-kit `styles/tokens.css` carries the same values, with the
  dark tones as dark-theme `--power-*` overrides.

### D125 — .4ecb exports carry evaluated CharacterSnapshots for 4e DM Dashboard

Status: accepted (2026-11-13, owner handoff from the dashboard project).

4e DM Dashboard imports player characters but has no rules engine, so a
`.4ecb` file carries each character's printed numbers as the shared kit's
`CharacterSnapshot` (D123), as a legacy save carries its `<CharacterSheet>`.
It is not a new file type.

- Backups gain a top-level `snapshots` list, one per character that
  evaluates, `sourceId` = the character's id. Single-character exports and
  full backups carry it; share packages (D122) and the content-update
  dialog's safety backup don't (nothing reads them outside 4ecb).
- Snapshots are derived data: outside `payloadDigest`, never read by
  4ecb's restore/import, which re-evaluate from the build. The backup stays
  version 2 (an added optional field; older 4ecb builds already ignore it).
- The web app adds them after the repository's export
  (`backup-snapshots.ts` `withCharacterSnapshots`): each character is
  evaluated on its exact bound content through the shared rules worker and
  projected from `buildEvaluatedSheetModel` by `characterSnapshot`
  (`character-snapshot.ts`), never recomputed. A character that can't be
  evaluated, or whose sheet lacks a required number (no class, no
  defenses), gets no snapshot; the export still succeeds.
- Field choices: class and hybrid names as the sheet prints them ("Warlord /
  Fighter"); ability `modifier` is the sheet's check column (with half
  level); `resist` lists positive `resist:<type>` totals for a kit
  `DAMAGE_TYPES` type or `all` (resistances against attackers or areas,
  and the few malformed content stat names, are left out); `actionPoints`
  is the evaluated `_BaseActionPoints` (1); `markType` comes from the
  class feature or power that marks, in the dashboard's id list, and a
  swordmage's Aegis of Shielding/Ensnarement has none; `powers` is empty
  (the dashboard doesn't read them yet).

### D126 — Power cards' Additional Effects: charge and opportunity-attack riders on substitute powers; feats and items that name a power

Status: accepted (2026-11-16, owner playtest reports).

Two kinds of rider reach a power card's Additional Effects that legacy
never puts there.

- **Riders of a melee basic attack's situation (D091 divergence).**
  Native CalcConditionals keeps a rider whose condition is an opportunity
  attack, "when you charge" or "on any successful charge" (BasicAttackOnly,
  `-Module-.cs` ~24975), and any `melee basic:*` stat, to IsBasicAttack
  powers (~34377: a basic attack's name or `_BasicAttack`), so Life-Ending
  Strike ("When charging, you can use this power in place of a melee basic
  attack.") lists neither Horned Helm ("Your charge attacks deal +1d6
  damage") nor Powerful Charge. A charge is a melee basic attack made at the
  end of the move (Player's Handbook p287, Charge), and such a power is
  that attack when so used, so a melee power whose Special, Requirement or
  Effect lets it replace a melee basic attack on a charge (or an
  opportunity attack, or either) gets the riders of that situation: one
  whose condition names a charge (or an opportunity attack), including
  `melee basic:*` stats with such a condition. Its other `melee basic`
  riders still don't apply. The pack build parses the situations into
  `_Power Text IR` (`meleeBasicSubstitute`, version 6); like the IR's other
  facts the engine parses them itself for a pack without that version.
  **Amendment (2026-11-16, owner: "We should do this for ranged BAs as
  well").** Generalized to either kind of basic attack and to "any time"
  (`basicAttackSubstitutes`: a kind, melee or ranged; a situation,
  any, charge or opportunity; and whether only unaugmented;
  `_Power Text IR` version 7).
  The pack has 29 powers usable "as" or "in place of" a ranged basic
  attack (44 records with augment versions), every one any time (Magic
  Missile, Eldritch Blast, the seeker's spirit shots, Leader of the
  Bowmen, Mind Thrust "unaugmented"); none names a situation, since a
  charge and an opportunity attack are melee basic attacks (Player's
  Handbook p287; Heroes of the Forgotten Kingdoms p25). 23 carry
  native `_BasicAttack` and so are basic attacks outright; the ones that
  don't (Mind Thrust, Mind Break, Psychic Brand, Kinetic Trawl, Decerebrate
  and their augment versions, Lunar Transposition; on the melee side
  Intent Laid Bare, Clarifying Impact and [Boon] Chasme Gore) now get
  every rider of their kind of basic attack (`ranged basic:*` such as
  Bracers of the Perfect Shot, Eagle Eye Goggles, Draw First Blood), a
  melee one its charge and opportunity riders too, listed in Additional
  Effects with "when used as a <kind> basic attack" added to the rider,
  not folded into the numbers, since the power may also be used normally.
  A substitute only "unaugmented" gets none on an augment version above
  version 0. The parse now also reads "as a melee basic attack" (it read
  only "in place of"), "the charge's melee basic attack", and a charge an
  Effect's earlier sentence names ("You and your beast companion charge
  the target. You can make the following attack in place of a melee basic
  attack.", Coordinated Charge).
- **Feats and items that name a power.** Legacy's Additional Effects are
  the engine's Conditions only (CharTracker `PowerCardPower.cs`
  `AddPowerDetails`), so a feat with no rules (Wrenching Abjuration: "When
  you hit with your abjure undead class feature, …") stays a page-1 feat
  reminder. The pack build stores, on each feat and magic item, the Power
  names its description or Property marks as the character's
  (`_Power Mentions IR`: "your <name>" for a name of several words, or
  "<name> power / class feature / racial power / attack power / utility power";
  the longest name at a place; not a sentence that gains the power, "swap
  … for the <name> power", nor a power the record grants). Linked against
  the whole record set like `_Formula Items IR`, and again when packs are
  composed. The sheet (`power-mention-effects.ts`) adds an active feat's
  page-1 note, or an equipped item's Property, to the card of each owned
  power so named (the Second Wind card too), as "<text> - <source>.",
  unless a rider of that source is already there; the page-1 reminder it
  covers is then a rider, off by default (D099). A pack without the field
  gets no such lines: the link needs the whole pack, so there is no
  evaluation-time fallback.

### D127 — A class-skill benefit the character already has is listed, not offered

Status: accepted (2026-11-22, owner bug report: a Halfling Skald's
background offered "Bluff class skill").

Legacy offers a background's "X class skill" benefit as an ordinary legal
pick whenever its association prerequisite is met, even when X already is a
class skill (BackgroundPage.PopulateChoiceList gives the Background Choice
list no filter; `D20Choice.UpdateArrays`/`LegalCheck` test only the
prerequisite and category; `sample-chars/sonya morecut.dnd4e`, a Warlord,
saves "Diplomacy class skill" as rules-legal). Picking one does nothing.

- **Marked, not offered.** The engine marks such a candidate
  `already-class-skill` when its only rules are
  `modify … Field="UniversalClassSkill"` and each skill already is a class
  skill: its categories name an owned Class, its `_ParentClass` (native
  CategoryOpt::Build's class list, so a Skald has the Bard's skills) or a
  Hybrid Class's `_BaseClass`, or another element's modify already makes
  it universal (Sly Words' Bluff; the candidate's own saved pick doesn't
  count). `classSkillOf` names those sources. A benefit with any other rule
  (a skill bonus, a language) still has an effect and is never marked.
- **Presentation.** Like a skill trained elsewhere in the Skills section,
  it stays in the benefit list as a disabled row naming its source ("Class
  skill — Skald"), whether or not illegal options are shown; it can't be
  picked.
- **Saves.** A saved redundant pick loads silently and stays active: legacy
  saved it as legal, so it raises no issue (it was a house rule before).

### D128 — Option cards say what their rules grant that their text doesn't

Status: accepted (2026-11-22, owner bug report: the Escaped Slave theme).

The Escaped Slave theme (Dragon 390, `ID_FMP_THEME_768`) grants Bluff
training (`grant ID_INTERNAL_SKILL_TRAINING_BLUFF type="Skill Training"`),
but the record holds only lore and powers: no Benefit field, and the
description never names Bluff. The card a player inspects said nothing of it.

- **What counts.** An option's unconditional rules, through the internal
  grant bundles races and classes use (`type="Grants"`): skill training,
  class skills (`modify … Field="UniversalClassSkill"`), languages,
  proficiencies, vision other than normal, and constant numeric statadds to
  abilities, AC and defenses, skills (`<Skill> Misc`), initiative, speed,
  saving throws and healing surges. Choices (`select`) are the Build tab's
  own choices; conditional rules (`requires`, `wearing`, `not-wearing`,
  `condition`, `zero`, `non-zero`) and granted features, feats and powers
  (their own cards) are left out. Types: race, class, hybrid class, theme,
  background, background choice, feat, paragon path, epic destiny, class
  feature, racial trait, trait package, domain.
- **Never repeat the text.** A benefit is dropped when one sentence of the
  description, or one authored field the card shows ("Name: value"; the
  Short Description only for race, class and background cards, whose lede
  it is), names its subject together with its kind: "train…" for training,
  "class skill" for a class skill, "proficien…" (or "implement…" for an
  implement) for a proficiency, the bonus's number (digits, "two", or for
  one "an extra"/"additional") for a bonus. "All defenses", "all skill
  checks"/"Wisdom-based skills" and "all the languages" cover each member;
  a field named for the stat (a class's "Healing Surges") states it
  whatever number it prints. This is text matching, so it runs at pack
  build as a stored IR (`_Granted Benefits IR`, content-domain
  `granted-benefits.ts`, version 1, golden-tested), linked against the
  whole record set and again by `composeContentPacks`.
- **Where it shows.** A "Grants" labelled body line (a variable list, so
  never the subheader), the last body placement of every type in
  sheet-model `entity-card-fields.ts`, worded by `grantedBenefitsText`
  ("Bluff training"; "Implement Proficiency (Orb, Staff, Wand, Tome)";
  "+2 Constitution"; a later grant "… at level 11"). The same placement
  reaches the builder detail cards, the traits and features a race or class
  card lists inside itself, and printed reference entries.
- **Survey** (full pack, 2026-11-22): 2,795 granted benefits on option
  records, of which 66 records had 100 benefits no text states: 32 feats
  (mostly multiclass and implement feats whose text says "you can use
  wizard implements"), 31 class features (internal choice options such as
  Divine Spark Constitution, pact weapons, Callidyrr Dragoon weapon picks),
  2 hybrid classes, and the Escaped Slave theme. Races, racial traits,
  backgrounds and background choices state everything they grant.

### D129 — A select the content fixes to its only records

Status: accepted (2026-11-22, owner request: a level-1 Skald's Signs of
Influence was a one-row table to click).

The legacy builder fills a select by itself only from its `default` or
`grant` attribute or a `power-replace` target (D20Choice.Update,
`-Module-.cs` ~17475-17540; UpdateReplacement ~16945); a single legal
candidate is left for the player or the Auto pick buttons
(`D20Choice.AutoComplete` ~8380, UI-only). The modern builder diverges, as
a convenience, only where the content fixes the answer:

- **Which selects.** A category of record IDs only (`ID_A|ID_B`, no `$$`
  prefix or negation) whose records of the select's type, the provider
  aside, are exactly `number` (`EvaluatedChoice.onlyOption`). A category by
  name or a dynamic one is never a candidate: its one eligible pick depends
  on the character (a Ranger's Dungeoneering once Nature is trained, a
  background's one Background Benefit), and filling it would lock the
  player in once another pick changes.
- **Required ones are filled, unsaved.** Like a rule default
  (`<provider>:only:<ordinal>:<index>`), so legacy saves without the pick
  load silently, the pick is resolved and nothing is stored until the
  player changes it; a saved pick in the slot wins. Export treats it as a
  default. Sentinel's Wolf/Bear Companion and the Renegade Red Wizard
  Apprentice/Expert picks; no sample save changes.
- **Optional ones stay the player's.** Signs of Influence is "an optional
  class feature … if you and your DM agree" (Heroes of the Feywild, its
  record's flavor), and taking it opens two required sign choices; filling
  it would make every new bard and skald incomplete and leave nothing to
  store when the player declines. The Build tab shows it as one line
  (`OnlyOptionChoice`): the record's name (it opens the card in the detail
  pane), "Optional", and a "Take" toggle button (`aria-pressed`) that
  stores an ordinary selection or clears it. The note is the generic
  "Optional": the other such records (Beastwalker Circle's druid dailies,
  Assassin's Strike (Hybrid)'s upgrade) are trades, not DM permissions, and
  the card carries each record's own text.
- **Not state-dependent slots.** A choice that is down to one eligible
  candidate only because of the character (Background Benefit) keeps its
  table: its unavailable-options toggle and house-rule picks still apply.
