# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A modern, offline-first web replacement for the legacy Windows D&D 4th Edition
Character Builder. The repo contains three things: the recovered compatibility
specification for the legacy application (`reverse-engineering/`), the working
replacement product (`apps/`, `packages/`), and the durable product/architecture
plan (`docs/`). The legacy `CharacterBuilder/` and `CBLoader/` directories are
the supplied original application, kept for reference/compatibility testing,
not modified.

**Read `AGENTS.md` first.** It defines mandatory workflow rules for coding
agents in this repo (milestone ownership, durable-doc updates, legacy-parity
investigation method, commit discipline). This file only adds commands and
architecture; it does not replace `AGENTS.md`.

## Environment

All installed tools and project commands must run inside the project-local Nix
shell — never assume global `node`/`pnpm`:

```sh
nix develop
pnpm install --frozen-lockfile
```

Do not use `nix develop path:.`: it copies and hashes the entire working tree,
including the multi-GB `tmp/`, on every invocation (~3 minutes vs ~5 seconds).
Plain `nix develop` copies only git-tracked files.

The shared 4e kit is a git submodule at `vendor/4e-kit` (D123): clone with
`--recurse-submodules`, or run `git submodule update --init vendor/4e-kit` in
an existing checkout; the build and tests need it.

## Common commands

Run from repo root:

```sh
pnpm dev                          # start the web app (apps/web)
pnpm build                        # typecheck then build apps/web
pnpm typecheck                    # typecheck all workspace packages
pnpm lint                         # eslint .
pnpm format / pnpm format:check   # prettier
pnpm test                         # vitest run (whole workspace)
pnpm test:watch                   # vitest watch
```

Single test / focused run (vitest picks up `apps/**/*.test.ts` and
`packages/**/*.test.ts`):

```sh
pnpm vitest run apps/web/src/routes.test.ts
pnpm vitest run -t "test name substring"
pnpm --filter @4ecb/rules-engine test     # if a package defines its own test script
```

Per-package typecheck (each package has its own `tsconfig.json`):

```sh
pnpm --filter @4ecb/character-domain typecheck
```

Content tool CLI (legacy import/merge/compile/inspect):

```sh
pnpm content-tool <args>          # tsx apps/content-tool/src/main.ts
pnpm content-tool campaign build --manifest campaign.json --output x.4ecc [--against PACK.4ecp]
pnpm content-tool campaign inspect x.4ecc
pnpm content-tool advertise-campaign x.4ecc [--out-dir deploy]   # private-packs/campaigns/ + runtime-config campaigns
```

Campaigns (D116): `campaign.json` is `{campaignId, name, description?,
revision, houseRules: "<xml path>", restrict: {ids, types: {"Deity":
"campaign-only"}}, patches: [{id, field, expect, value, occurrence?} | {id,
rule}]}`;
`description` is the DM's one-line plain-text summary (at most 500
characters, in the digest; it makes the document version 5, shown in
Settings → Campaigns' Description column and printed by `campaign inspect`,
dropped by legacy export); a field patch changes
one field ("name", "prerequisites" or a specific such as "Languages") of a
server record without copying it, and applies only while the record still
has `expect`; `occurrence` (1-based) picks one of a record's same-named
specifics, and "description"/"flavor" patch that text by passage (`expect`
must appear exactly once, `value` replaces it); either makes the document
version 6 (written only when needed; a version-5 client skips it quietly,
so deploy code before publishing one); a rule patch is one operation on its rule elements (`set`,
`replaceId`, `replaceWith`, `remove` with a `match` and `count`, or `add`,
optionally `before`/`after` an anchor: rule positions key saved occurrences),
applied only while exactly `count` elements match (else, for either kind, a
composed-pack diagnostic; format in `docs/content-pack-format.md`, Rule
patches). The house-rule XML is parsed at build (same parser as `build`),
and `--against` only warns, listing each patch's status (`applies`,
`stock-differs` with the pack's value, `target-missing`,
`occurrence-missing`, `passage-missing`/`passage-ambiguous`, a rule patch's
`no-match`/`ambiguous` with the matched elements…): rerun it on each new
server pack. `advertise` and `advertise-campaign` read-modify-write
`runtime-config.json`, each changing only its own key. Built `.4ecc` files are
ignored; the public example source is `fixtures/campaigns/synthetic/`. The
Pathfinder campaign's source is `content/campaigns/pathfinder/`, built with
`pnpm content-tool campaign build --manifest content/campaigns/pathfinder/campaign.json --output tmp/campaigns/pathfinder.4ecc --against tmp/content/full-local.4ecp`.

Print/PDF check:

```sh
pnpm check:print                  # scripts/check-print.mjs (Chromium+Firefox+Poppler)
```

It prints a synthetic fixture in Letter and A4 (the paper is the app-wide
`4ecb.paperSize.v1` setting; monochrome is left to the print dialog, D083).
Inside the Nix shell (`IN_NIX_SHELL` set) it launches the browsers without an
inherited `LD_LIBRARY_PATH`: a host value pointing at newer-glibc libraries
(alsa-lib needing GLIBC_2.43) stops the flake's Chromium from starting. CI is
not a Nix shell and keeps its environment.

Full public verification gate (run before declaring a milestone/checkpoint
done — mirrors CI, uses only synthetic content):

```sh
nix develop --command bash scripts/check.sh
```

CI splits it: `public-checks` runs it with `FOURECB_SKIP_PRINT_CHECK=1` (and gates
image publishing), and a separate `print-checks` job runs `check:print`.

This runs format:check, lint, test, build, check:print, PWA artifact checks,
a deterministic content-pack build/validate/diff/benchmark round-trip
against `fixtures/content/synthetic.dnd40.xml`, and a deterministic campaign
build/inspect/advertise round-trip of `fixtures/campaigns/synthetic/`.

Release (push to GitHub `main` and wait for the published image; the homelab
deploys it automatically — see `docs/public-deployment.md`):

```sh
scripts/deploy.sh    # --skip-checks, --no-wait
```

Content updates are separate from code releases (private data, homenet's deploy
key, Admin VLAN only): rebuild the corrections pack, build every campaign in
`content/campaigns/`, and push them to the homelab. Run it after every campaign
revision too, or the server keeps the old one:

```sh
scripts/publish-content.sh    # --no-push, --rebuild
```

Private-corpus-only commands (require the supplied proprietary data; never
required by public tests/CI):

```sh
nix develop --command bash scripts/build-private-content.sh
nix develop --command bash scripts/build-private-content.sh --stock   # stock-only parity oracle, tmp/content/stock-local.4ecp
pnpm benchmark:query tmp/content/full-local.4ecp
pnpm audit:rules
pnpm audit:native-workflow
pnpm evaluate:character
pnpm evaluate:matrix
pnpm parity:baseline              # baselined legacy-cache parity, tmp/parity/ (--accept, --jobs N, --no-profiles; ~30 s)
pnpm audit:saved-selections       # every saved element active or accounted for; silent drops and extras (--verbose; ~4 min)
pnpm audit:record-drift           # which content each save was made on: saved records vs full/stock pack (--verbose)
pnpm audit:power-text             # power text the stored parse did not consume, by pattern (tmp/audit/power-text.md)
pnpm audit:scoped-requests        # builder scoped requests vs unscoped, every save/tab/level (--shard K/N; tmp/audit/scoped-requests.json)
pnpm audit:card-fields            # every card-type record's fields vs print card, builder pane, reference entry (tmp/audit/card-fields.md; --json)
pnpm regenerate:edited-dnd4e
```

The locally built pack is `tmp/content/full-local.4ecp`; legacy sample
characters are in `sample-chars/*.dnd4e` (both ignored). They are the inputs for
checking real-character output against legacy PDFs, and `parity:baseline`
covers only them and the SampleHeroes: copy every player's legacy-builder save
(e.g. one attached to a bug report) into `sample-chars/` and re-accept the
baseline, never leave it in `scratch/` or Downloads. A save made on stock WotC
data (no CBLoader parts) goes in the ignored `tmp/parity/content-profiles.json`
as `"stock"`: the run then baselines it on the stock pack and shows the full
pack as an informational line; the run prints profile suggestions for
unmapped saves (`docs/rules-engine.md`).

Small-group deployment (static PWA container, no backend):

```sh
pnpm content-tool advertise /path/to/pack.4ecp   # writes ignored deploy/ (pack copy + runtime-config.json contentPacks)
pnpm content-tool advertise-campaign x.4ecc      # deploy/private-packs/campaigns/ + runtime-config.json campaigns
FOURECB_TAG=$(git rev-parse --short HEAD) docker compose up -d --build
```

The image serves `/private-packs/` from the read-only `deploy/` mount; see
`docs/public-deployment.md` and `docs/m5.7-beta-deployment.md` for status.
With runtime-config `features.characterShare` on, `docker/entrypoint.sh`
also starts the character-share relay (D122, `apps/share-relay` bundled to
`dist/server.mjs`, limits from `FOURECB_SHARE_*`) beside nginx at
`/api/share/`; `pnpm dev` serves the same handler as Vite middleware.

## Monorepo layout

pnpm workspace: `apps/*` and `packages/*`, TypeScript project references,
shared strict `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`,
`exactOptionalPropertyTypes`, ESNext/Bundler resolution). Each package exports
a single `src/index.ts` entry point.

```
apps/
  web/                 React + TypeScript + Vite PWA (the product)
  content-tool/        CLI: decrypt/import/merge/compile/inspect content packs
  share-relay/         6-digit-code character handoff relay (D122, in-memory, runs in the web image)
  session-relay/       (planned, post-MVP) opaque-envelope WebSocket relay
  dm/                  (planned, out of builder-1.0 scope)

packages/
  content-domain/      Normalized game entities and provenance
  content-pack/        Pack manifest, codecs, validation, migration
  character-domain/    Durable character aggregate + edit commands
  play-domain/         (planned) Mutable table/play state and deterministic operations
  rules-engine/        Choice, prerequisite, stat, and legality evaluator
  query-engine/        Full-text/facet/filter/sort query AST for the compendium
  sheet-model/         Evaluated snapshot -> semantic SheetDocument/cards
  legacy-wotc/         WotC.index / encrypted-container compatibility
  legacy-dnd4e/        Loss-preserving .dnd4e character import/export
  legacy-campaign/     (out of scope) .dndcamp compatibility
  session-protocol/    (planned) Pairing, capabilities, encrypted message schemas
  browser-storage/     IndexedDB repositories, transactions, migrations
  ui/                  (planned) Low-level accessible visual primitives (deliberately thin)

docs/                  Product plan, architecture, roadmap, decisions (source of truth)
reverse-engineering/   Legacy evidence, recovered spec, schemas, fixtures
vendor/4e-kit/         Submodule: 4e vocabulary/schema shared with 4e DM Dashboard (`@kit`)
```

`vendor/4e-kit` (D123) is TypeScript source with no build step, imported
through the `@kit` alias (`@kit` is its `src/index.ts`, `@kit/<module>` one
file), mapped in `apps/web/vite.config.ts`, `apps/web/tsconfig.app.json`, the
root `vitest.config.ts`, and the root `tsconfig.json` (for `tsx` scripts). It
keeps its own style (single quotes, no semicolons) and is excluded from
ESLint and Prettier. Change shared code in the 4e-kit repo first (with its
own tests), then bump the submodule here (`git -C vendor/4e-kit pull`, commit
`vendor/4e-kit`); never edit the submodule's files from this repo.

Packages are independently testable domain/runtime boundaries. Feature UI
pages stay in `apps/web` until a second real consumer justifies extracting a
package — don't pre-extract.

## Architecture (read `docs/architecture.md` for full detail)

Core invariant: **stored inputs are authoritative; calculated snapshots are
reproducible; legacy caches are compatibility evidence, not the new source of
truth.**

Pipeline:

```
Legacy WotC data / .dnd4e --> compatibility adapters --> content profile / character record
character record + content profile + play state --> rules engine --> EvaluatedCharacterSnapshot
                                                                        /      |       \
                                                                  builder  sheet/print  phone play
```

- **CharacterRecord** (`character-domain`) is the durable, edited-by-command
  aggregate: identity, `buildTimeline[]` (level-by-level history; a flattened
  "current build" is a derived projection), selections, inventory, wealth,
  `legacyEnvelope` (preserves unrecognized legacy XML for loss-preserving
  export — never read back as a semantic source of truth). Every nested
  occurrence has a stable occurrence ID. Components never mutate nested fields
  directly; all edits go through transactional commands
  (`chooseElement`, `replaceSelection`, `retrainSelection`, `advanceLevel`,
  `addInventoryHolding`, `equipHolding`, ...).
- **PlayState** (planned `play-domain`; not built yet) is a separate mutable overlay (HP, surges,
  action points, effects, power uses) referencing a `baseRecordRevision`, with
  stable operation IDs — not folded into CharacterRecord.
- **EvaluatedCharacterSnapshot** is the disposable, cacheable, deterministic
  output of the rules engine: totals _and_ full provenance per modifier,
  legality diagnostics, resolved powers/equipment. Given identical versioned
  inputs, evaluation is deterministic.
- **Content packs** are immutable and content-addressed (manifest + normalized
  entities + rule IR + indexes + diagnostics). A **ContentProfile** is an
  ordered set of packs + resolution policy, materialized as another verified
  local pack so workers see one immutable input. Characters pin a resolved
  profile revision; installing a newer pack never silently changes them.
  Heavy text parsing of content (stat blocks, prose fields, rule strings)
  happens once, at pack generation (`legacy-wotc` import / `content-tool
build`), and is stored as normalized fields or IR in the pack; the app and
  rules engine only read those, computing just what depends on the character.
  Precedents: `_Associate Stat Block` and `_Power Text IR` (a power's
  attack/hit/effect texts and field riders, content-domain `power-text.ts`,
  looked up by text in `rules-engine/src/power-text-index.ts`),
  `_Note Values IR` (a feature note's tier, level-step and ability values,
  content-domain `note-values.ts`, printed in page-1 reminders by
  `featureReminderText` via derived-values `noteValueText`, D112),
  `_Prose Bonuses IR` (the standing situational bonuses a feature's,
  chosen benefit's or item property's prose states and its own statadds
  don't carry, content-domain `prose-bonuses.ts`, parsed by legacy-wotc
  `prose-bonuses.ts`; sheet-model `proseBonusRows` lists them in page 1's
  Conditional modifiers pane or defensive traits, D120),
  `_Prerequisite IR` (prerequisite trees, content-domain
  `prerequisite-ir.ts`, stored by `content-tool build` against the whole
  pack and used only for that same record set), `_Formula Items IR`
  (the item versions, level and gold, an alchemical formula whose cost is
  "See below"/"See Alchemical Item" creates, content-domain
  `formula-items.ts`: linked by `content-tool build` and again by
  `composeContentPacks` over a multi-layer pack; sheet-model `entityFields`
  turns it into the card's "Item's price" cost and "Creates" line),
  `_Power Mentions IR` (the powers a feat's description or magic item's
  Property names as the character's own, content-domain
  `power-mentions.ts`, linked like `_Formula Items IR`; sheet-model
  `power-mention-effects.ts` prints the text in that power card's
  Additional Effects, D126) and `_Resource Clauses IR` (item property
  sentences that need power points or Channel Divinity, content-domain
  `resource-clauses.ts`; sheet-model `applicable-properties.ts` drops them
  under Settings' "Hide item properties you can't use") and
  `_Item Rules Text IR` (the mechanical part of an item description: a
  curse, an artifact's Concordance and moods, or its rules table;
  content-domain `item-rules-text.ts`; the printed card prints a curse, an
  artifact points to its "Artifacts" Character Reference entry) and
  `_Granted Benefits IR` (what an option's unconditional rules grant — skill
  training, class skills, languages, proficiencies, vision, constant bonuses —
  that no sentence or field of its card's text states, content-domain
  `granted-benefits.ts`, linked like `_Power Mentions IR`; sheet-model
  `grantedBenefitsText` prints it as every card type's last body line,
  "Grants", D128); bump the field's version
  when its parse changes. `apps/content-tool/src/stored-ir-golden.test.ts`
  enforces it: it snapshots each kind's output for a synthetic fixture with
  its version, fails when output changes under an unchanged version, and
  after a bump the golden is regenerated with
  `UPDATE_STORED_IR_GOLDEN=1 pnpm vitest run apps/content-tool/src/stored-ir-golden.test.ts`.
  A record's optional `aliases` ("also known as", D116: a campaign `name`
  patch's stock name, or an authored "Also Known As" parsed at pack build)
  are its own names: code that matches records by name reads them through
  content-domain `entityNames`, never `entity.name` alone.
- **Rules engine** (`rules-engine`) implements the recovered rule language as
  explicit phases (resolve profile -> level/history context -> grants/removals
  -> choices -> prerequisites/legality -> stat/text/power statements ->
  equipment/weapon/implement resolution -> campaign/play effects ->
  diagnostics -> snapshot), not one opaque `calculate()`. Runs in a Web Worker.
  UI never accesses rules XML or implements formulas directly — it talks to
  rules/content-query/import workers via typed request/response messages.
- **sheet-model** converts a snapshot into a layout-neutral `SheetDocument`
  (sections + cards), consumed identically by browser reference view, print,
  and interactive play mode.
- **Legacy compatibility** is isolated in `legacy-wotc` (encrypted
  container/index/CBLoader semantics) and `legacy-dnd4e` (`.dnd4e` import/export,
  separating authoritative input from regenerated `CharacterSheet` caches).
  `.dndcamp` campaign support is out of scope. Import produces a structured report
  (mapped fields, preserved unknown data, missing refs, stale caches, lossy
  decisions); export is explicit about its target compatibility profile.
- **Browser persistence** (`browser-storage`) uses IndexedDB with separate
  logical repositories for packs/profiles/characters/play-state/indexes;
  content packs are digest-verified before activation; migrations are
  restartable and never evict user-authored documents.
- **Campaigns (D116)**: document/compose in content-pack `campaign.ts`,
  legacy block in legacy-dnd4e `campaign-setting.ts`, storage in
  browser-storage `campaign-repository.ts` (settings store), engine
  `restrictedDefinitionIds`; web `campaign-profile.ts` (per-character
  content target, composed in the content worker), `CampaignSettings.tsx`
  (Import/Export/Remove; a hosted campaign's Remove is disabled),
  `imported-campaign.ts`. Hosted campaigns (runtime-config `campaigns`)
  install by themselves: `App.tsx`'s background `refreshInstalledCampaigns`
  (`runtime-content.ts`) downloads, verifies and installs every advertised
  campaign not installed and every newer revision, quietly retrying next
  load; there is no invite or join page.
- **Character sharing (D122)**: Share (library detail actions, builder
  toolbar) and Receive (library header) in `CharacterShareDialogs.tsx`
  over `character-share.ts` (gzip'd `.4ecb` package, error kinds). A
  received share and a `.4ecb` file import go through one flow
  (`CharacterLibraryPage.tsx` `importNativePackage`); an ID already in the
  library asks Replace / Keep both / Cancel in `CharacterConflictDialog`
  (`RestoreBackupDialog.tsx`, also the restore's dialog).
- **Snapshots for 4e DM Dashboard (D125)**: `.4ecb` exports and full
  backups carry `snapshots`, each character's kit `CharacterSnapshot`
  (`character-snapshot.ts` `characterSnapshot`, projected from the
  evaluated sheet model; added by `backup-snapshots.ts`
  `withCharacterSnapshots` after the repository's export). Derived data:
  outside `payloadDigest`, ignored on restore/import; a character that
  can't be evaluated has none.

### Web app routes (`apps/web`)

Hash routes (parsed/canonicalized in `routes.ts`, code-split per route):
`#/characters` (library), `#/characters/:id/edit?…` (builder workspaces:
`tab=` build/overview/details/loadout/inventory/shop/retraining/diagnostics/house-rules, each slug the visible tab name; old `tab=equipment[&loadout=1]` canonicalizes to inventory/loadout, old `tab=rituals` to the Shop's learning categories (D114: rituals, formulas and practices are learned in the Shop and listed in the Inventory, `known-records-ui.tsx`);
Diagnostics and House rules open from the status badges; Overview (D113,
`BuildOverview.tsx` over `build-overview.ts`) is one table of every
choice (Level, Category, Pick; the Category column holds the slot title; a choice a feature, feat, item, racial trait or paragon path makes names its source, `sourcedChoiceTitle` in `builder-ui.ts`: "Daily Power (Master of Story and Song)", cleaned by `cleanSourceName` (no "Level N"/"Feature", no repeated usage phrase, no nested parentheses: "Utility Power (Elementalist)"), while the level's, class's and race's own slots, including a spellbook a class feature grants, don't; a bare replacement reads "Power Swap"; each Build-tab section and the Overview's level rows list the level's own slots first, then the sourced ones, by type then granting element, `isSourcedChoice`, a hybrid's two classes are its own, grouped by class: within a type, each hybrid class's own slot, then what its features grant, then the other class's; a repeated group — one `select number=N`, or a provider's identical selects, `EvaluatedChoice.repeatsRuleOrdinal` — is one multi-select table for every table kind, languages and hybrid classes included, with an unnumbered title, "Daily Powers (Mage)", each slot saved under its own rule, while swaps, button rows and ability increases keep per-slot editors) as the Build tab's folded items, from the
editor's planning evaluation, regrouped by its sorted column: by level the
full history, by category a band per category with what the character has now
(Powers by level, usages intermixed; a retrain notes what
it replaced; the sort is remembered in localStorage); each row opens
its choice the way an issue's Review does; a character's
campaign is the Details tab's Campaign select), `#/characters/:id`
(sheet; `?preview=1` opens print preview, `?preview=1&edit=1` its Edit mode
for the per-character sheet layout: right-click hide/show and drag-to-reorder on cards
(`SheetEditTarget.tsx`; the overlay is focusable, Enter/Space/Menu
key/Shift+F10 toggle it), right-click hide/show on page-1 reminder rows
(`SheetOverview.tsx`; power-card riders offered off by default), a muted
toolbar hint saying so (`sheet-edit-hint`; no on-card controls, which
would cover the power cards' usage icons) and the
toolbar Sections menu of sections
(`SheetSectionsMenu.tsx`: hide/show and reorder) — D099, `?print=1` auto-opens the print
dialog), `#/settings` (`?section=<slug>` scrolls to one section and focuses its heading: display, builder-equipment, power-cards, printed-sheet, importing-characters, backups-storage, game-content, campaigns, each the visible heading from `SETTINGS_SECTION_NAMES` in `routes.ts`, rendered by `SettingsSectionHeading.tsx`; an unknown slug canonicalizes to `#/settings`; missing-content fixes link to game-content, or campaigns for a missing campaign revision; old `#/campaigns/join/…` invite links canonicalize to it). The interactive (non-print) View sheet is deferred to M6,
so the builder tab and library sheet action link to `?preview=1`. Each
builder tab keeps its view state for the session (`view-state.tsx`: an
in-memory store under nested `ViewStateScope`s per character, tab, Build
level/section and table; `useViewState`/`useViewScroll`; never in the
CharacterRecord, reset on reload): only a Build level tab's first visit
arrives folded, a requested Review landing outranks remembered scroll, and
Retraining keeps its own selected level, apart from the Build tab's. Hash-route
changes move focus to the new main landmark. Each history entry records the
in-app entry before it in `history.state` (`commitHashNavigation` on push,
`recordRouteEntry` for browser-added entries; replaces and redirects keep the
record, which survives a reload); in-app Back controls use
`backToPreviousRoute`: a real `history.back()` when that previous entry is any
app page, otherwise their fallback by replacement (the sheet toolbar's Back:
the character's default builder; Settings' close and Esc: the last other page,
else the library). Every builder tab shares the
sticky character sidebar (`builder-layout`/`builder-sidebar` in
`CharacterEditorPage.tsx`: portrait, name, `BuilderCharacterStats`; below
63rem `BuilderSidebar.tsx` parks it as a left drawer whose right-edge
chevron strip slides it out over the workspace, a non-modal disclosure; each
tab's table/detail split is a `builder-tab` container query, not a media
query, so it follows the sidebar's width too) and the
Build tab's "Level N" heading is the `LevelPicker` modal — D080; there is no
separate header or level rail.

### Printable sheet and derived values

- **Single source for numbers.** Every value shown on more than one surface
  (builder header, page 1, play cards, power cards, scratchpad) comes from
  evaluated stats or `packages/rules-engine/src/derived-values.ts` (healing
  surge value = HP/4 + the additive "Healing Surge Value" stat, bloodied,
  ability modifier, half level). Never re-derive a formula in UI/sheet code.
- **Evaluation cache.** Evaluations persist in IndexedDB keyed by
  `RULES_EVALUATION_CACHE_VERSION` (`rules-engine/src/evaluator.ts`); bump it
  whenever `EvaluatedCharacter`'s shape or semantics change.
- **Caching rule.** Per-content setup (id maps, indexes, catalogs) is cached
  by immutable content identity (`contentCache`/`contentEntitiesById` in
  `content-domain`); per-character work by character state; nothing
  pack-wide runs per row, card or render. Guard tests use
  `scanCountingContent` (`docs/architecture.md`, Rules engine).
- **Loadout slots.** `rules-engine/src/loadout-slots.ts` is the one loadout
  resolver (evaluator, Equipment tab, sheet; sheet-model and `equipment-ui.ts`
  re-export it). The evaluator takes the main hand, alternate-slot wear and
  versatile two-handed use from the resolved loadout (`legacyLoadoutState`,
  D101), never from raw legacy text strings. The resolver also applies the
  character's size facts (`EvaluatedCharacter.loadoutSlotContext`, passed as
  `loadoutContext(textStrings, slotContext)`; D102): a Small character's
  versatile weapon fills both hands, One Size Larger holds a two-handed
  weapon in one, and an equipped weapon the character can't wield is a
  house-rule character issue (`unwieldableWeaponIssues`). The slot context
  also carries the "Ring Slots" stat (`ring-1`…`ring-4`), and the holy
  symbol slot is native `_INTERNAL_EquippedSymbol`, outside the equip count
  (`legacyEquipCount`, `wornSymbol`). Inventory/Loadout
  per-item actions are buttons above the selected holding's card in the
  detail pane (`ItemActionButtons`), with a right-click menu
  (`ItemContextMenu.tsx`) as a shortcut, both built from one
  `itemActions(entry)` list (D117: right-click is never the only way in),
  e.g. "Wield two-handed" (a toggle, only where the player chooses: absent
  when size forces both hands), on a dragonshard
  augment "Attach to <item>"/"Detach" (`set-inventory-augment`; the host's
  `augmentEntryId`, resolved by `boundAugmentHolding`, else the imported loot
  `augment` CharLootID), and an item-owned choice's "Choose …" opening
  `ItemChoiceDialog`.
- **Stylesheets.** `apps/web/src/styles/index.css` imports every app
  stylesheet in cascade order: `primitives.css`, then `01-base.css` …
  `16-actions-notices.css`, split by surface without reordering rules. Put a
  new rule in the file of the surface it styles; tests read the combined CSS
  through `test-styles.ts` (`appStyles`).
- **Print layout.** `SheetOverview.tsx` renders page 1, continuations,
  the Equipment page, scratchpad, reference pages, the card pages (its
  children) and Session Notes in the layout's section order (D099); by
  default only the overview, the Equipment page (section id
  `reference:items`, second by default so duplex backs page 1), the
  scratchpad, a held artifact's Artifacts reference and the cards print
  (`SHEET_SECTION_DEFAULT_SHOWN` in
  character-domain `sheet-layout.ts`; the layout stores `hiddenSections`
  and `shownSections` deltas from it), fitting content by measuring
  hidden "probe" copies (`ov-pane-probe`, `ov-reminder-probe`). Power and
  item cards are `PowerCard.tsx`/`ItemCard.tsx` (fit hook in
  `use-print-card-fit.ts`) plus `PrintPlayCards.tsx`. The deck and its
  default order (Play data → Skills → companion cards → Action Point → Second Wind →
  `sortedPowerCards` → items) come from `sheetCardDeck` in `sheet-model/src/card-deck.ts`, with
  stable provenance card keys; `applySheetLayout`
  (`sheet-model/src/sheet-layout.ts`) applies the character's `sheetLayout` (including its `cardOrder`
  and page-1 `reminders` choices over the overview's `reminderCandidates`)
  and item `showPowerCard` flags (D099). `print-item-presentation.ts` and
  `reference-power-index.ts` shape card/index text. `StatTiles.tsx` is shared
  by page 1, play cards and the builder header. Companion cards (key
  `companion:<id>`) are the beast (`BeastCompanionCard.tsx`), familiars
  (`FamiliarCard.tsx`) and associates (`AssociateCard.tsx`, D107: the stat
  block is parsed at pack build, the numbers come from `associateStatistics`
  in `derived-values.ts`), then creatures (`CreatureCard.tsx`, D110: a held
  mount's `_Creature Stat Block`, key `creature:mount:<holding id>`; then a
  summon power's, D111, key `creature:summon:<power id>`, whose power card
  drops the block's `powerFields`; it shares the stat/entry parts with
  `AssociateCard.tsx`). A creature whose
  whole card overflows at the 6 pt floor, measured by a hidden
  `print-card-probe` copy, prints as a stats card and a "<name> — Actions"
  card (`applySheetLayout`'s `splitCompanions`; the halves share one
  `layoutKey`), never a continuation card. The printed beast and familiar
  cards are mechanics only (no description) and split the same way into
  stats and "<name> — Notes" cards only when their rules overflow at the
  floor (D110 amendment, 2026-11-04). Flavor text is one rule on every card
  type: in the builder pane purely descriptive text sits in the flavor band
  (`print-card-flavor`, under the header, hidden by `HideFlavortextContext`)
  — the Flavor field of power/item/reference cards, a familiar's or beast's
  description, a creature description's paragraphs (its tables stay in the
  body, and are all a printed creature card keeps); associates have none
  (their description is the stat block) (D110 amendment, 2026-11-05).
- **One card format (D079).** Every power/item card on every surface (print,
  screen sheet, builder detail panes) is `PowerCard`/`ItemCard` rendering a
  `SheetCard`: `layout="print"` is fixed-size and fitted, `layout="panel"` is
  fluid with builder slots. Builder panes get cards via `BuilderCards.tsx`
  (`BuilderCardContext` + `evaluatedBuilderCardSettings`: the evaluated
  `createSheetPowerCardFinder` card at the Build tab's viewed level or
  Equipment/Shop's current level; `sheetItemCard` for items). Panel cards use
  dark `--card-paper`/`--card-ink` on screen only; print stays light. Card type, usage, tone and action labels come only from
  `sheet-model/src/power-classification.ts` (`classifyPower`,
  `powerActionLabel`, `powerActionRank`) — never re-derive them in UI code.
  A card's class block, Spellbook subtitle and monk movement technique come
  from `sheet-model/src/power-card-header.ts`; feature notes (legacy
  `_CS_ShortDescription`, "@" hiding) from `sheet-model/src/feature-notes.ts`.
  A power's rider line keyed to a class-feature option the character doesn't
  have is marked `inactiveFeature` (sheet-model
  `inactiveFeatureClauses`/`markInactiveFeatureClauses`): a resolved single
  choice's unselected siblings, every option while that choice is open, and
  every option of a feature's own choice (its Category is its own ID) when
  the character has neither the feature nor any option (a skald's Virtue
  lines; `inactiveChoice` names the choice and its state). An option counts
  as owned by its record or an active definition of its name (a legacy
  CountsAsFeature/CountsAsPact); an unconverged evaluation marks nothing.
  The sheet document drops marked lines (`withoutInactiveFeatureClauses`);
  builder panel cards show them muted and struck through, with a "Needs
  <feature>" tooltip naming an open ("no Bardic Virtue chosen yet") or
  absent ("a Bardic Virtue option") choice.
  An augmentable power's versions (`_AugmentVersions`/`_AugmentParent`) are
  one card under the parent (D118, `sheet-model/src/augment-cards.ts`):
  version 0's card, then an "Augment N" section per further version (the
  parent's authored block, plus that version's evaluated numbers where they
  differ); the finder finds it by the parent or any version, and saved
  layouts' version keys map to it (`layoutAliases`).
  A feature heading or reminder row names its picks (`featureChoiceText`)
  except those the sheet prints on their own (a deck card or a listed
  feature's entry), flagged `shownElsewhere` by record ID (D078 note).
  Other choices (class, race, feat…) use the same frame via
  `reference-entity-card` in `CandidateDetail.tsx`. Where a card's fields
  go — subheader line (`CardSubheader.tsx`), labelled body line, or dropped
  as a duplicate — is one placement list per type in sheet-model
  `entity-card-fields.ts` (`entityCardFields`, `layoutCardFields`; deities
  via `deityCardFields`, rituals/items in `print-item-presentation.ts`), also
  read by the printed reference entries. Subheader rules (D079 amendment):
  only fields whose size doesn't vary widely, short fixed-size fields first,
  one-word labels, never a field the title, type bar or footer already shows.
- **Special cards.** `sheet-model/src/universal-action-cards.ts` synthesizes
  Action Point (stacked `Action Point`/`ALLY.`/`BEAST.` textstrings via
  `EvaluatedCharacter.textContributions`) and Second Wind, mirroring the
  legacy `CharTracker` special cards. Second Wind's action and notes come only
  from `modify name="Second Wind"` overlays — never special-case races or
  powers in code; fix content errata in `content/corrections/*.part`, merged
  by `scripts/build-private-content.sh` after the CBLoader parity check.
- **Content updates.** Characters stay pinned to their content; an available
  update is a character issue of kind `update` (`contentUpdateIssue` in
  `builder-diagnostics.ts`, raised via `withCharacterIssues`), not a warning:
  its own status badge opens `ContentUpdateDialog.tsx` (`content-update.ts`,
  backed by `previewProfileMigration`) to move a character onto its content
  target (`campaign-profile.ts` `contentTarget`: the active content, or for a
  campaign character the active layers plus its campaign's newest installed
  revision, materialized only when the dialog opens; D116).
  Raise new character issues the same way, never as one-off banners.
  A character whose bound profile pack isn't stored (moved from another
  browser by `.4ecb` import, share or backup restore) has it recomposed from
  its installed layers, plus its installed campaign revision for a campaign
  binding, before the editor or sheet opens it (`bound-content.ts`
  `ensureBoundProfilePack` → content worker → browser-storage
  `restoreBoundProfile`); it is stored only when the digest equals the
  binding's, so a character is never re-pinned. What is still missing is
  described by `boundContentMessage`, shared by the not-installed issue, the
  Build/Details `BoundContentNotice` and the sheet's notice.
  An issue's `target` names the exact choice (choice ID, or the holding
  for an item's choice); its Review lands there through `review-landing.ts`
  (`reviewLandingElementIds` in `builder-ui.ts`: the step's own section,
  else its group, else the tab panel), expanding its accordion item, and
  only once the Build tab's planning evaluation lists full candidates for
  the level (off the Build tab it lists only picks, so the tables grow
  after arrival). Ordinary navigation never scrolls.
  Settings' content table logic lives in `content-profile-ui.ts`.
- **Legacy viewer source.** When available locally,
  `reverse-engineering/generated/decompiled/CharacterSheetViewer/CharTracker/`
  holds the decompiled legacy sheet/card logic — check it before inventing
  card behavior (it is ignored by git and not required by public tests).

## Legacy-parity investigation method

When a modern calculated value differs from a legacy sample character's value,
follow `AGENTS.md`'s method: treat the legacy engine as the behavioral oracle,
trace the original code path in `reverse-engineering/` before changing a
modern formula, and prefer "an unknown native factor is missing" over "the
legacy value is stale" absent direct evidence. Implement corrections from
recovered behavior and exact fixtures, never by curve-fitting formulas to
cached totals.

## Verification expectations

Milestones/checkpoints are not done from a dirty or unverified worktree. Use
the smallest layer that catches a problem while iterating (focused
`pnpm vitest run <file>`, package typecheck), then run `scripts/check.sh`
before a milestone or release checkpoint. Public tests and commits must never
require or include the proprietary legacy corpus; private-corpus diagnostics
stay separate and ignored by git. Update `docs/implementation-status.md` and
`docs/roadmap.md` in the same change that changes verified status.
