# Implementation status

## Skald playtest fixes and tab view state (2026-11-22)

A player's Skald build plus owner reports, fixed as one batch:

- **Theme** (`883f7d37`): `color-scheme` comes from each CSS token block
  (not an inline style), select options carry token colors, the inline
  Campaign select inherits its frame's background: no white-on-white list
  in dark theme. "System" follows the browser's `prefers-color-scheme`
  (a dark browser theme on a light OS is dark, by design).
- **Multi-pick completeness** (`82cf0453`): a level tab stays incomplete
  until every slot of a grouped choice (skills, at-wills, feats,
  languages) is filled (`presentedUnitChoices`); multi-pick tables show
  "N of M chosen" (Backgrounds reads "of 6": 1 + 5 optional, owner kept).
- **Granted powers in detail panes** (`f32d4464`, `5ea0207a`): race,
  class and hybrid panes show powers their listed traits/features grant
  (Halfling Second Chance, Skald's Aura); the stack follows grant chains of
  any length (Soul Binder's Bound Soul, Reincarnate Champion's 42 racial
  powers), excluding other classes' powers, choice-gated grants,
  display-only names, a record's listed alternatives (Wilden's aspects stay
  on Nature's Aspect) and monk movement techniques.
- **Choice titles** (`27967e8c`, `a856152a`, `78661b75`): unlabeled power
  selects are titled by their powers' shared usage ("Daily Power", 547 in
  the pack); a choice a feature, feat, item, racial trait or paragon path
  makes names its source ("Daily Power (Master of Story and Song)"),
  cleaned of "Level N"/"Feature", repeated usage phrases and nested
  parentheses; class/race/level slots and a class-granted spellbook stay
  unsourced; a bare replacement reads "Power Swap". Sample saves: 32 kinds
  of same-level title collision → 0.
- **Skills already trained** (`9b10b893`): the Skills section lists skills
  trained elsewhere as disabled rows naming the source ("Trained — Escaped
  Slave"), sorted by name like legacy's SkillPage. Other editors keep their
  "Show all" toggle (owner: Common stays behind it in language picks).
- **Hybrid Sentinel Insight** (`f02b8873`): correction appends the hybrid's
  category to Insight (`96-content-fixes.part`).
- **Class-skill benefits already had** (D127, `cc0b1b9b`): `$$CLASS` adds
  a class's `_ParentClass` (native `CategoryOpt.Build`); background "X
  class skill" benefits for a skill the class, parent class, hybrid base or
  another element's UniversalClassSkill already gives are disabled rows
  ("Class skill — Skald"); saved ones load silently (the
  `selected-redundant` issue is gone). Cache `evaluated-character-v131`.
- **Granted benefits on option cards** (D128, `010a1bcc`): stored
  `_Granted Benefits IR` v1; cards end with "Grants: …" for unconditional
  rule grants their text doesn't state (65 records, e.g. Escaped Slave's
  Bluff training, multiclass implement proficiencies).
- **Tab view state** (`75c23478`): `view-state.tsx` keeps every builder
  tab's search, filters, sort, bands, inspected row, open accordion item
  and scroll per character/tab/level/table until reload; a Build level tab
  folds only on its first visit; Review landings outrank it; Retraining
  keeps its own level; Inventory and Loadout inspect separately.

- **Inactive feature riders in builder cards** (`9b71185c`, `1bc7f7c8`):
  power lines keyed to an unchosen sibling of a resolved class-feature
  choice (Bardic Virtue, Eldritch Pact, Rogue Tactics… ~790 lines in the
  pack) are marked in sheet-model; print still drops them, builder panel
  cards show them muted and struck through ("Needs Virtue of Valor"). With
  the choice still open every option's line is marked (owner: never imply
  an unchosen feature is active), so print drops them all; an unconverged
  evaluation, house rule, illegal pick or an option owned another way marks
  nothing. A character with neither the feature nor any option (a Skald,
  Raleigh's Elementalist, Valria's hybrid sorcerer) has every option's line
  marked too (`e58e41d4`); a legacy CountsAsFeature/CountsAsPact of the
  option's name (hybrid "(Hybrid)" variants, Pact Initiate, Hexblade) counts
  as owning it.

- **Characters moved between browsers** (`bd9081a6`, `b79c0ee7`): a bound
  profile pack exists only in the browser that composed it, so every
  imported, shared or restored character opened as "Content is unavailable
  for planning" even with its layers installed. Opening it now recomposes
  the profile from installed layers (and campaign revision), stored only on
  an exact digest match; `getPack` no longer caches "not found". The
  dead-end text is replaced by one player-terms message (`bound-content.ts`)
  naming each pack's state and what to import, with "Open Game content
  settings" (or "Open Campaign settings") and "Move to <content>", on the
  Build and Details tabs, the issue, the sheet and print preview.
- **Settings section links** (`23c21d63`): `#/settings?section=<slug>`
  scrolls to a section and focuses its heading (8 slugs, one per visible
  heading); missing-content fixes and the Campaign field's link use it.

- **Choice order** (`3518ead5`): every Build-tab section and the
  Overview's level rows list the level's own slots first, then sourced
  choices by type and granting element (`isSourcedChoice`; a hybrid's
  choices are grouped by class, `817f93ad`). 24 of 583 sample levels change (Skald: Daily Power,
  then Daily Power (Master of Story and Song)).
- **Repeated choices in one table** (`ad26cfa3`, `7d326d84`): option-table
  groups (languages, Hybrid Class; Pathfinder's Bonus Languages, a deva's
  two languages) get the shared "N of M chosen" table; a provider's
  identical selects (Essentials Mage powers, Well Traveled, Lorekeeper's
  Revelation) are one group via `EvaluatedChoice.repeatsRuleOrdinal`
  (cache `evaluated-character-v132`), titled without "1"/"2".

- **Inline values as "CHA (4)"** (D066 amendment, `99a0707e`, 2026-11-27):
  with "Show ability values compactly" on, power text on every surface,
  print included, reads "2d6 + CHA (4)", "CHA (4)", "STR (3) or DEX (4)",
  "½ level (5)"; screen cards keep an underlined tooltip. All 599 changed
  sample print cards got shorter (~29 characters), none grew.
- **Only-option choices** (D129; `b876525f`, `3f123a3f`): a select whose
  ID-only category fixes exactly `number` candidates is, when required,
  filled at evaluation like a rule default (unsaved; Sentinel Wolf/Bear
  Companion, Renegade Red Wizard; cache `evaluated-character-v133`), and,
  when optional, one Build-tab line with a Take toggle storing an ordinary
  pick (Signs of Influence, Beastwalker Circle, Assassin's Strike
  (Hybrid)). State-dependent single options (Background Benefit) keep
  their table.
- **Aerenal Arcanist** (`40b5a82d`): correction moves CBLoader's level-16
  and level-22 Mage copies of the feat's spellbook selects off level 2
  (copy-paste error; EPG: one extra per utility level). A scan found no
  other record with the pattern.

Needs a pack rebuild (`build-private-content.sh`) for the Insight and
Aerenal Arcanist corrections and the Grants line. Visual checks: `docs/visual-review-checklist.md`
Pass 28.

## Playtest fixes (2026-11-16)

Eight owner playtest reports, fixed as one batch:

- **Wary Fighter** (`62130d38`): page-1 reminders drop ability-substitution
  sentences the record's own `type="Ability"` statadd applies (Wary
  Fighter, Battlewise, Haunted Blade L10). Perception's +1 was correct
  (Power of Skill's feat bonus doesn't stack); initiative already used Wis.
  Enlightened Spirit's Con on Athletics Misc was checked: it replaces Str
  per D103's shared caps (`11483dc1`, test only).
- **Builder stat tooltips** (`bd7aa0ca`, `900661c1`): rules-element rows
  (SkillRules, level increases, Misc/class-bonus totals) are named by what
  they add; passive senses show Base 10 plus the skill's own breakdown;
  ability-score rows name their race or "Level N increase".
- **Power card Target** (`e9360727`): a target field prints in the body
  unless the attack band shows it (legacy `PowerCardUtility`); 1,426 pack
  powers had lost theirs.
- **Additional Effects** (D126; `1675b07d`, `5f460230`, `78ec3b9f`,
  `82c4b95f`): powers usable in place of a melee basic attack take that
  situation's charge/OA riders (`_Power Text IR` v6); new stored
  `_Power Mentions IR` puts a feat's or equipped item's text on the card of
  each owned power it names (815 feats, 340 items).
- **Text cleanup** (`1aa7e64e`, `164407bd`): inline emphasis tags stripped
  at pack build (12 records); legacy `<rule>` callouts render; Shop
  enchantment names drop "the" after a removed "<base> of" (78 families).
- **Hide item properties you can't use** (`c801fbdc`, `ba431f7b`): new
  stored `_Resource Clauses IR` (power-point and Channel Divinity property
  sentences, 51 records); Settings → Printed sheet option, on by default.

Cache `evaluated-character-v129`. Verification: `scripts/check.sh` and
`parity:baseline` on the rebuilt pack. Visual checks:
`docs/visual-review-checklist.md` Pass 27.

Follow-ups (same day, cache `evaluated-character-v130`):

- **Inline formatting** stays stripped (owner: 12 italic power names in the
  whole pack would look inconsistent). The prose renderer tolerates
  malformed legacy tables (a second `<table>` closes the first, `</table`
  without `>`, stray closers) and renders tab-less artifact concordance
  tables as two columns without a header (`99fb12cd`; 47 fields change).
- **Ranged basic attack substitutes** (D126 amendment, `e3e1624e`):
  `_Power Text IR` v7 `basicAttackSubstitutes` ({melee|ranged,
  any|charge|opportunity, unaugmented}); any-time substitutes list
  ranged/melee basic riders "when used as a … basic attack".
- **Card-field audit** (`pnpm audit:card-fields`, guard test
  `apps/web/src/card-field-coverage.test.tsx`, `63ee854f`): renders every
  card-type record (36,398) through the print card, builder pane and
  reference entry and reports fields shown nowhere. Fixed: power Attack
  lines beyond the band and defense-less phases (~600 powers), follow-up
  attacks, prerequisites on builder/item/familiar cards and "Unselectable"
  junk, feats' Associated Power Info on reference entries, god-fragment
  ability in the pane. Remaining: 14 content quirks.
- **Owner's card-field layout decisions:** power book sidebars in the
  builder flavor band; item descriptions in the builder pane after the
  rules; printed cards are mechanics only: `_Item Rules Text IR` (v2) keeps
  a cursed item's curse (printed on the card, "— Curse" split card when it
  overflows) and an artifact's Concordance and moods or rules table
  (printed as a `reference:artifacts` Character Reference entry, shown by
  default, the card saying "Concordance: see Reference pages"); gear count
  in the title ("Arrows (30)"); class "Options:" (trait packages); weapon
  "Shield Light"; augment sections print differing keywords. Type bar
  "attack" and class role sentences deliberately unchanged. Known fit
  issue: Crystal of Ebon Flame, Rod of Convergence and Rod of Kruthik
  Command overflow at 6 pt on their rules alone.
- **Equipment page** (D099 amendment; `615e965e`, `4870766b`): the
  existing `reference:items` section (currency, worn/held and carried
  items, proficiencies) prints by default as its own "Equipment" page,
  second after the overview so duplex backs page 1 (legacy's default
  sheet had equipment and coins on page 2). Proficiencies are compact
  run-in kinds directly under Currency (`cf2d6fd1`, `88b8c6f0`); with
  "Merge carried and stored funds" (now passed to the sheet, `6f1a916c`)
  the wallet is one summed set of coin tiles, half-width beside
  Proficiencies. Spill on the 58 sample saves: merged 0 (Letter and A4);
  separate 3 Letter, 2 A4 (was 9 and 7). Long coin counts shrink to fit
  their tile (`2b4b04b2`).
- **Overview table** (D113 amendment; `b1cb8e8a`, `ffce69cf`,
  `2099b4ec`, `7f65d064`): one table, Level | Category | Pick, regrouped
  by its sorted column (remembered); by Category it shows current picks
  with "(replaced X at LN)", Powers by level with usages intermixed.

## Evaluated snapshots in .4ecb exports (2026-11-13)

D125: a `.4ecb` character export and the full backup carry a top-level
`snapshots` list of kit `CharacterSnapshot`s (one per character that
evaluates, `sourceId` = its id) for 4e DM Dashboard. apps/web
`character-snapshot.ts` (`characterSnapshot`, pure, from the evaluated
sheet model) and `backup-snapshots.ts` (`withCharacterSnapshots`,
`evaluateStoredCharacter`, now also used by the `.dnd4e` export);
`downloadCharacterBackup` moved to `character-export.ts`. Backup format
unchanged at version 2; restore/import ignore the field.

Verification: `character-snapshot.test.ts` (native character end to end,
incomplete build and legacy-cache sheet omitted), a
`character-repository.test.ts` round trip with snapshots. Private: all 59
`sample-chars/` saves on their parity profiles produce a snapshot; against
each save's own `<CharacterSheet>` cache, defenses 230/236, HP 58/59,
surges 59/59, initiative 57/59, speed and passives 59/59, skill totals
990/1003, skill training 1003/1003; every difference is an accepted
`parity:baseline` mismatch (DV, Hystan_8, Mellivora-L7, oleander_8/9,
yew).

## Pathfinder revision 15: bonus languages minimum 0 (2026-11-07)

Owner change to D121: the Intelligence-modifier bonus languages have a
minimum of 0, not 1. `content/campaigns/pathfinder/` revision 15: the 30
rule patches use `GAIN(ABILITYMOD(Intelligence))` (was `MINONEMOD`); the
description says "(if positive)". The select is renamed "Bonus Languages"
(the Build tab's choice title). Content only; the deployed engine
already reads `ABILITYMOD`, and `GAIN` already counts from 0.

Verification: `content-tool campaign build --against
tmp/content/full-local.4ecp`: all 360 patch outcomes `applies`.

## Character sharing by 6-digit code (2026-11-07)

D122: **Share** uploads a character and shows a 6-digit code for ten
minutes; **Receive** on another device takes the code and adds it.

- Relay (`apps/share-relay`, `@4ecb/share-relay`): in-memory
  store/handler (`share-store.ts`, `http-handler.ts`) with the D122
  limits from `FOURECB_SHARE_*` environment variables (`config.ts`), a
  `node:http` entry (`server.ts`, 127.0.0.1:8081) bundled by esbuild to
  `dist/server.mjs`. The same handler is Vite dev middleware
  (`apps/web/vite.config.ts` `developmentShareRelay`).
- Image: the final nginx stage carries `node` (from the build stage) and
  the bundle; `docker/entrypoint.sh` starts the relay only when
  `runtime-config.json` sets `features.characterShare`, and stops the
  container if nginx or the relay exits. nginx renders
  `/tmp/nginx/share.conf` from `docker/share-enabled.conf.template` or
  `share-disabled.conf` (503 `disabled`); realip takes the client from
  the proxy's `X-Forwarded-For`; share paths are never logged and bodies
  stream unbuffered. `/healthz` includes the relay when it runs.
- Web: `character-share.ts` (gzip transport, error kinds and messages,
  code helpers; one retry without the portrait's original image when the
  package is over 8 MiB), `CharacterShareDialogs.tsx`. Share sits after
  Export in the library detail actions and the builder toolbar; Receive
  after Import in the library header. Both always open and explain when
  sharing is off or the browser is offline.
- Import: `.4ecb` files and received shares share one flow
  (`CharacterLibraryPage.tsx` `importNativePackage`); an ID already in
  the library (or its trash) asks Replace / Keep both / Cancel in
  `CharacterConflictDialog` (extracted from `RestoreBackupDialog.tsx`).
  browser-storage: `exportCharacter(id, {prepare})`,
  `importCharacters(value, {replaceExisting})`.

Verification: 30 relay tests, 16 `character-share.test.ts`, 8
`CharacterShareDialogs.test.tsx`, 3 `CharacterLibraryPage.import.test.tsx`,
repository tests; full suite, typecheck, lint, format. A real round trip
through the dev middleware (upload, identical download, single use, wrong
code). The production image, read-only with the `/tmp` tmpfs, checked with
sharing off (nginx only, 503 `disabled`, healthy) and on (round trip,
per-address limit keyed by `X-Forwarded-For` including a spoofed prefix,
413 for declared, mid-size and chunked bodies, wrong-code lockout, clean
stop, container exit when either process dies). Owner visual check pending
(checklist "Character sharing").

## Pathfinder revision 14: bonus languages; select count formulas (2026-11-07)

Owner house rule (D121): bonus languages equal to the 1st-level
Intelligence modifier (minimum 1), and one more at each level where an
increase raises the modifier, from any of the campaign's 66 languages.

- Engine (rules-engine): a select `number` may be `ABILITYMOD`/
  `MINONEMOD`/`HALFMOD(<ability>)`, optionally in `GAIN(…)` (`ir.ts`
  `parseSelectCountFormula`; `stats.ts` `linkedAbilityModifier`, now
  shared with statadd links). `evaluator.ts`: `selectSlotCount` replaces
  `rule.number` in the topology pass (assumed count, else the saved
  picks' slots) and in `activeProviderRule` (a pick past the count is
  inactive, kept); the slot listing is `listSelectSlots`, run for a
  formula select after the stats with the resolved count (earlier levels
  from their prerequisite scopes); `evaluateCharacter` re-runs once with
  the resolved counts only when a saved pick or default would differ.
  `build-projection` gives formula selects 10 positional import slots.
  `RULES_EVALUATION_CACHE_VERSION` v128.
- Content: `content/campaigns/pathfinder/` revision 14, 30 rule patches,
  one per level record, appended after revision 13's (`add` of `<select
type="Language" name="Bonus Language"
number="GAIN(MINONEMOD(Intelligence))" Category="…66 IDs…">`); the
  campaign description names the rule (492 of 500 characters).
- Release order: deploy the code before publishing revision 14; older
  code reads the formula as 0 slots and shows no bonus language choice.

Verification: `select-count-formula.test.ts` (parse forms, level-1 count
with the minimum, a level-4 increase, an over-count pick inactive and
restored); `pnpm test` 2498 passed. `content-tool campaign build --against
tmp/content/full-local.4ecp`: all 360 patch outcomes `applies`. Private
scratch evaluation on the composed pack (full candidates): Gizmo (Int 18
at level 6) 3 bonus languages at level 1 and 1 at level 4; Beldin (Int 9),
Hystan (Int 8) and Fei Zhu (Int 13) 1 at level 1 and none later; 63-64
eligible candidates (known languages excluded). Timing matches the
campaign-free evaluation (Beldin 10.7 s vs 9.9 s, Gizmo 2.7 s vs 2.6 s):
no second pass when picks fit the count. `audit:native-workflow` on the
composed pack to level 30: complete, legal, 0 diagnostics, export round
trip passed; the export re-imports with its bonus language in its slot.
`pnpm parity:baseline`: no new mismatches (stats 4905/4944, powers
3328/3459). `pnpm audit:saved-selections`: 0 silent drops, 0 unexplained
extras.

## Prose-only situational bonuses on page 1; background benefit reminders (2026-11-07)

D120. A situational bonus a record states only in its prose (no
conditional statadd) now reaches page 1's Conditional modifiers pane,
grouped like a conditional statadd of the same stat (Skills & checks,
Defenses, Initiative, Speed; Saving throws and Resistances as defensive
traits):

- Pack build: legacy-wotc `prose-bonuses.ts` stores `_Prose Bonuses IR`
  (content-domain `prose-bonuses.ts`, version 1; golden
  `apps/content-tool/src/stored-ir-golden/prose-bonuses.golden.json`) for
  feats, class features, racial traits, themes, paragon/epic records,
  Background Choices, self-implementing backgrounds, item-set benefits and
  item Property text. On the full private pack: 235 records, 252 bonuses.
  The pack must be rebuilt (`scripts/build-private-content.sh`, then
  `scripts/publish-content.sh`) for the rows to appear; older packs simply
  have no field.
- Sheet: sheet-model `prose-bonus-modifiers.ts` (`proseBonusRows`), called
  by `withSheetOverview` for page-1 features, their picks and equipped
  holdings (new `OverviewInventory.definitionIds`); rows carry the record's
  source keys, so reminders they cover are dropped; a bonus the evaluation
  already carries from the same source is dropped.
- Background benefits (`background-benefits.ts`): a chosen benefit, or a
  self-implementing background's, is an Other reminder when it holds a
  mechanical benefit the build does not apply (rerolls, Terrain Walk,
  substitutions, death-save count). 49 of the pack's 100 benefits qualify.
- No `RULES_EVALUATION_CACHE_VERSION` change (EvaluatedCharacter
  unchanged); `profile-migration.ts` treats the new field as derived.

Verification: `prose-bonuses.test.ts` (legacy-wotc, 11 cases),
`prose-bonus-modifiers.test.ts` and `background-benefits.test.ts`
(sheet-model), stored-IR golden regenerated for the extended fixture.
Detection precision/recall hand-labelled on the full pack (D120).
Page-1 before/after (main vs branch, rebuilt pack) on the 68 sample-char
and SampleHeroes saves: 20 change, every change reviewed as correct —
new rows such as Ranger Wilderness Knacks (Erdan 11, Max Unger 12), Mark
of Storm (Fei Zhu, Hunzu 10), Wee Warrior (Flint, oleander_8/9,
test_test), Greaves of Maldeen (KrizDevvon ×4), Gauntlets of Ogre Power
(Mellivora-L7, kai at 5th), Elemental Specialty saves (Raleigh), Disciple
of Darkness (Wren); Point Blank Greatbow (HystanStart, Hystan_8) and Hat of
Disguise (Edward Kenway) reminders dropped as covered; new background
reminders for Raleigh (High Imaskar reroll) and "copy of character"
(Sarifal Terrain Walk). No false positives found.

## Pathfinder revision 13: bonus utility and flavor feat slots; leading `$$LEVEL` (2026-11-07)

Owner house rules (D116 amendment of 2026-11-07, below in
`docs/decisions.md`). `content/campaigns/pathfinder/` revision 13 adds 10
rule patches, each one `add` of a select after a stock level record's last
rule (stock selects keep their ordinals):

- ID_INTERNAL_LEVEL_4, 8, 12, 16, 20, 24, 28: `<select type="Power"
name="Bonus Skill, Racial or Theme Utility" number="1"
Category="$$LEVEL,Skill Power|Any Class,Utility">`. The pool: the 145
  skill powers (Skill Power category; 29 of them lack Any Class, so it
  stays its own alternative), 116 racial and 357 theme utility powers
  (ID_FMP_CLASS_0 "Any Class" + Utility, the stock `$$CLASS` utility
  slots' extra pool, rules-engine `dynamicCategories`), limited to the
  character's own race and theme and to trained skills by their authored
  prerequisites, and 3 Harper Agent feature powers whose "Unselectable"
  prerequisite never passes. Nothing else carries Any Class + Utility.
- ID_INTERNAL_LEVEL_1, 11, 21: `<select type="Feat" name="Flavor Feat"
number="1" requires="!Nonstandard Feats">`, the stock level feat
  selector (level 1's own feat is rule 60 of ID_INTERNAL_LEVEL_1). The
  flavor guideline is not enforced; it is in the campaign description
  (Settings → Campaigns), the only campaign text players see.

The select's `name` is the Build tab's and Overview's row title
(`choiceTitle`); the heading reads "Choose a power" / "Choose a feat".
`house-rules.xml`'s header comment documents both. Legacy export drops
rule patches as before: the picks are written as ordinary rules-legal
elements the old builder has no slot for (best-effort, not checked in the
old builder).

Engine fix found on the way (rules-engine `expressions.ts`
`matchesCategory`): a leading `$$LEVEL` was parsed as a dynamic prefix
and then ignored, so the stock Skill Power and Skill Swap feats, Tome of
Readiness, Monastic Perfection, Martial Cross-Training, Scoundrel
Training and Shadow Poisoner offered powers above the character's level.
Native `CategoryMatch::FromString` reads it as the match level
(`-Module-.cs` ~30866, read in `Matches` ~31266): a power of that level
or lower, another record of exactly that level. `RULES_EVALUATION_CACHE_VERSION`
v127.

Verification: `expressions.test.ts` (new case). `content-tool campaign
build --against tmp/content/full-local.4ecp`: valid, 0 errors, version 6,
216 field and 114 rule patches all applying, 207 house-rule records, 159
records restricted, only the 12 known language-replacement warnings.
Private scratch evaluation (Half-Orc Warpriest, Noble theme, composed
pack, the Build tab's scoped planning requests): the bonus utility choice
at levels 4 through 28 offers only skill powers in trained skills,
Half-Orc racial and Noble theme utilities, of the character's level or
lower (level 4: 10 eligible, all level 2; level 8: 25, up to 6; level 16:
36, up to 16); levels 1, 11 and 21 have two feat choices (the stock one
and "Flavor Feat") with ordinary feat legality; complete and legal at
level 28 with no diagnostics; the Overview lists each bonus row under
Feats or Powers; 9 of the 10 bonus picks are offered to retraining (all
but level 28's own); the edited .dnd4e export round-trips.
`audit:native-workflow` on the composed pack to level 30: complete,
legal, export round trip passed. `pnpm parity:baseline`: no new
mismatches (stats 4905/4944, powers 3328/3459).
`pnpm audit:saved-selections`: 0 silent drops, 0 unexplained extras.

## Campaign text patches (document version 6); Pathfinder revision 12 (2026-11-07)

D116 amendment of 2026-11-07 (owner-approved format extension).
content-pack `campaign.ts`: a field patch's `field` may be
`"description"` or `"flavor"`, patched by passage (`expect` must appear in
the text exactly once; several per record apply in the order authored),
and `occurrence` (1-based) names one of a record's same-named specifics;
`runCampaignPatches` applies field patches in order with the new statuses
`occurrence-missing`, `passage-missing` and `passage-ambiguous`.
`CAMPAIGN_TEXT_PATCH_VERSION` 6 is written only when a patch needs it
(description optional); versions 1-5 keep their digests and meaning
("description"/"flavor" name specifics there, `occurrence` is refused).
`content-tool campaign build` reads `occurrence` and reports it, with
`count`, under `--against`. Old clients: a deployed version-5 app refuses
a version-6 document as "Unsupported campaign version: 6"; the hosted
background install (`refreshInstalledCampaigns`) swallows the error and
retries on each load, so players see nothing and keep revision 11 until
the app updates (Settings → Import shows the message); nothing is applied
in part. Deploy the code before publishing revision 12. Legacy export
drops patches as before; legacy import (a save's campaign block) builds a
patch-free campaign, unchanged. The public fixture campaign gains a
description patch (version 6), asserted by `scripts/check.sh`.

`content/campaigns/pathfinder/` revision 12: 78 new field patches, so
every card text naming a stock language the campaign renames or lacks
now names the campaign's: 9 occurrence patches (the Coat of Eyes, Orb of
Light and Staff of Tongues +1 to +6 Property, Syllable of Grace's Power),
51 description passages (Holy Tongue, Remembered Mother Tongue, the
elemental theme features, the Learn Celestial / Jotun / Undercommon /
elemental tongue cards, Mrtok, Eremann, Emblem of Ossandrya, the
Adamantine Horse of Xarn, Audaviator, Donning Trollflesh and 30 more), 12
flavor passages (Earth-Splitter Weapon +1 to +6, Ring of Adaptation,
Dauntless Champion's Ring, Infernal Slave, Wall of Winter, Utterance of
Mockery, Sigil of Repulsion) and 6 single fields revision 11's survey
missed (Epic Insight, Wizard's Apprentice L10, Chaosmade L10, Earthspur
Deepminer and Deep Sage Short Descriptions; Prophetic Sanctification's
Common Knowledge). The aberrant Deep Speech mentions read Aklo
(owner-confirmed 2026-11-07); the Moteborn language options' stock
language-origin lore is replaced by what each teaches. Lore about peoples
and beings stays (the Netherese, thri-kreen, quori, Unseelie fey
creatures, primordials, Use Cinderspeech's "adapted from the Primordial
language", Supernal Radiance).

Verification: `campaign.test.ts` (version 6 digest recorded, version-5
digest and "description"-as-specific unchanged, occurrence and passage
apply, drift statuses and messages, flavor, invalid patches) and
`campaign-command.test.ts` (manifest `occurrence`, `--against` report).
`content-tool campaign build --against tmp/content/full-local.4ecp`:
valid, 0 errors, version 6, digest
`e0210e559fbdf02ef4340e5208ee624bfe500dcdc5f6fd3d7f9eb830a64a51fd`, 207
house-rule records, 216 field and 104 rule patches all applying, 159
records restricted, 6 prerequisite lines renamed, 0 unchanged, only the
12 known language-replacement warnings. Private probe
(`tmp/pf-languages/probe.rev12.ts`, ignored): 138 pass, 0 fail (revision
11's 109 checks, the generic field-patch check extended to passages and
occurrences, plus each Staff of Tongues changing only its Supernal
Property, 18 card texts, kept lore, and no unpatched record's description
or flavor changed). Surveys (`survey.ts`, and `survey2.ts`, which also
reads flavor and mentions without "language" beside them): only the lore
above and the prerequisite lines (shown renamed, revision 5) remain.
`scripts/check.sh` with `FOURECB_SKIP_PRINT_CHECK=1`: all public checks
passed (253 test files, 2,474 tests).
Owner visual check pending (Pass 24, "Pathfinder card text (revision
12)").

## A bare race name in a prerequisite means the race (2026-11-07)

D119 (owner). The legacy name walk met "Thri-kreen" (Flailing Claws and
four more feats) and "Goblin" with the same-named Language and Background
Association too, so a human who learned Thri-Kreen, or took a Tablelands
background, qualified; the Pathfinder campaign's Halfling and Gnoll
languages did the same for "Halfling" and "Gnoll". rules-engine
`prerequisites.ts` `bareNameReading`: in the untyped walk, a Race or
CountsAsRace match drops same-named Languages, and a Background Association
never meets a name another record answers; ID and typed references are
unchanged. `PREREQUISITE_IR_VERSION` 2 (stored-IR golden regenerated),
`RULES_EVALUATION_CACHE_VERSION` v126. The private full pack keeps its
version-1 trees out of use until rebuilt (`build-private-content.sh`).
Verification: `prerequisites.test.ts` (new case, fails without the fix),
`stored-ir-golden.test.ts`; the Pathfinder probe (below); survey of the
full pack's stored trees: "thri-kreen" ×5 and "goblin" ×5 are the only
untyped Race + Language clauses; `pnpm parity:baseline` unchanged (stats
4905/4944, powers 3328/3459).

## Pathfinder revision 11: setting languages become an open choice (2026-11-07)

D116 amendment of 2026-11-07 (owner rule: direct equivalents vs
setting-specific languages). `content/campaigns/pathfinder/` revision 11,
with an audit of every language decision since revision 4:

- **Kept (direct equivalents and same-named languages).** Common,
  Draconic, Dwarven, Elven, Goblin and Abyssal keep their stock records;
  Celestial (Supernal), Jotun (Giant), Undercommon (Deep Speech) and the
  six elemental tongues (Primordial) keep their aliases. Race and feature
  swaps to a creature's own Pathfinder language stay: Orc and Half-Orc
  Giant → Orcish, Gnoll Abyssal → Gnoll, Gnome Elven → Gnomish and
  Sylvan, the fey races, Fey-Minded and two fey feats Elven → Sylvan,
  Minotaur + Jotun, Halfling and Tinker Gnome + their language, Drow,
  Duergar and Svirfneblin Undercommon, Bullywug, the mephits and the
  elemental themes their element's tongue (Ironwrought Talican), Book Imp
  Supernal → Infernal, and the aberrant Deep Speech grants → Aklo
  (Githyanki, Githzerai, Shardmind, Beholderkin, Deep Sage,
  Escaped Thrall, the Coat of Eyes; owner-confirmed 2026-11-07). The race picks reading
  `Starting|<extras>` (Tiefling, Deva, Shadar-kai, Shade, Revenant,
  Vryloka) only add creature-type tongues. Unseelie Agent's "Unseelie
  fey" (Aklo in revision 4) is now Sylvan, a direct equivalent (all fey
  speak Sylvan; owner ruling), and Sylvan is "Also Known As" Unseelie fey.
- **Changed (setting-specific).** The six setting aliases (Hallit
  Damaran, Thassilonian Netherese, Tien Shou, Osiriani Thayan, Hongali
  Tulgan, Ancient Osiriani Untheric) are gone. The open choice (one
  `select` of the 26 regional, 22 uncommon and 7 ancient languages, 55,
  banded) replaces the Thri-Kreen race's Thri-Kreen grant (revision 4: a
  common choice) and the Shifter backgrounds' grants: Luruar and Moonshae
  Isles (Chondathan; a common choice), Luskan (Shou; Tien), Rashemen
  (Damaran; Hallit), Sembia (Netherese; Thassilonian); Tethyr offers
  Draconic or the 55. The 11 setting "Learn <language>" choices are
  restricted by ID again, with their stock names; two house-rule
  Background Choice records named "Learn another language" replace
  them: `ID_4ECB_PF_BACKGROUND_CHOICE_LEARN_ANOTHER_LANGUAGE` (the 55; a
  background with any setting association and not the All association:
  Quori, Thri-Kreen and Neverwinter backgrounds) and `…_ANY` (the 55
  without Abyssal and Celestial, 53; the All association of the five
  any-language backgrounds, whose text excludes Abyssal and Supernal).
  The Helm of Languages no longer grants Abyssal and Celestial (64), as
  its text says.
- **Card text.** New field patches: 54 background Associated Languages,
  8 background Benefits, 17 class-feature and 5 feat Short Descriptions,
  8 familiar Constant Benefits (Book Imp, the four mephits, Beholderkin,
  Gibbering Pet's table, Dimensional Pet), 5 item Properties (Dreamstone
  Weapon +3 to +6, Helm of Languages), 4 Syllable Powers and Bahamut's
  Voice's Effect; the Thri-Kreen Languages line reads "Common, choice of
  one language other than the common ones". Each names the tongue the
  rules grant, "an elemental tongue" for a choice of four, Celestial,
  Jotun or Undercommon, and the setting ones "Any language other than the
  common ones" / "a language of your choice other than the common ones".
  The house-rule Common, Draconic, Dwarven, Elven and Goblin descriptions
  ("a debased form of Supernal") are original. Left as they are: record
  descriptions (about 45, e.g. Holy Tongue "fluent in Supernal", the
  Learn Celestial card), fields a record has several of (Coat of Eyes,
  Orb of Light, Staff of Tongues +1 to +6, Syllable of Grace), which
  field patches cannot address (revision 12, above, patches them with
  version-6 text patches); prerequisite lines, which already show
  the Pathfinder names ("fluent in Celestial"; "Primordial language"
  stays, revision 5); and lore naming peoples or beings (the quori,
  thri-kreen, Shou pirates, primordials, Use Cinderspeech's "adapted from
  the Primordial language").

Verification: `content-tool campaign build --against
tmp/content/full-local.4ecp`: valid, 0 errors, version 5, digest
`75e031ce606067ec27caec890eb5eb3d872399ec3d51c75456c6474ff4f68be1`, 207
house-rule records (77 Deity, 59 CountsAsDeity, 69 Language, 2
Background Choice), 138 field and 104 rule patches all applying, 159
records restricted (135 deities, 13 languages, 11 Learn choices), 6
prerequisite lines renamed, 0 unchanged, only the 12 known
language-replacement warnings. Private probe
(`tmp/pf-languages/probe.rev11.ts`, ignored): 109 pass, 0 fail: Thri-Kreen
and the five Shifter backgrounds offer exactly the 55 (banded Regional
26, Uncommon 22, Ancient 7), Tethyr Draconic and the 55; every
single-setting background shows one eligible "Learn another language"
(the 55) and no setting Learn row; the five any-language backgrounds show
the other one (53, Varisian among them) and reach every non-common
language but Abyssal and Celestial; the six removed aliases no longer
meet "Netherese" and the rest; the 12 thri-kreen feats' "Thri-kreen"
clauses are met through the race, and (D119) a Human with Tablelands -
Herder, or one speaking Halfling, Gnoll or Goblin, does not meet bare
"Thri-kreen", "Halfling", "Gnoll" or "Goblin" (stock too: the Thri-Kreen
language alone); Unseelie Agent grants Sylvan, which meets "Unseelie fey"; Human's pick is still the 11 common and
26 regional; the Ioun Stone and Scholar L10 grant 66, the Helm 64; aliases
only on the creature-type languages and Sylvan; the earlier race, Genasi, Moteborn,
Holy Speech and Primordial checks pass. A survey of the composed campaign
(`tmp/pf-languages/survey.ts`) finds no rule naming a restricted
language and only the text exceptions above. `scripts/check.sh` with
`FOURECB_SKIP_PRINT_CHECK=1`. Owner visual check pending (Pass 24,
"Pathfinder languages").

## Pathfinder revision 10: 66 languages, banded language tables (2026-11-07)

D116 and D042 amendments of 2026-11-07, owner decisions.
`content/campaigns/pathfinder/` revision 10 adds 42 PathfinderWiki
languages as `ID_4ECB_PF_LANGUAGE_*` records (source Pathfinder,
`Language Count +1`, original one-sentence descriptions), 66 in all:

- **Common** (11, Starting): Common, Draconic, Dwarven, Elven, Sylvan,
  Gnomish, Goblin, Halfling, Jotun, Orcish, Undercommon.
- **Regional** (26, new, Starting): Calda, Erutaki, Hallit, Hongali, Hwan,
  Iblydosi, Iobarian, Kelish, Kibwani, Lirgeni, Minatan, Minkaian, Mwangi,
  Mzunu, Ocotan, Osiriani, Razatlani, Shoanti, Skald, Taltien, Tang, Tien,
  Varisian, Varki, Vudrani, Xanmba.
- **Uncommon** (22): the core 13 (Aklo, Abyssal, Infernal, Celestial,
  Gnoll, Necril, Terran, Ignan, Auran, Aquan, Shadowtongue, Muan, Talican)
  and, new, Daemonic, Protean, Utopian, Requian, First Speech, Caligni,
  Canto, Orvian, Darklands Slang.
- **Ancient** (7, new): Thassilonian, Azlanti, Ancient Osiriani, Jistka,
  Shory, Tekritanin, Senzar.

Every one authors a `Language Group` with its band's name; All, Secret
Language and The language of the mind stay ungrouped copies. New aliases:
Hallit "Damaran", Thassilonian "Netherese", Tien "Shou", Osiriani
"Thayan", Hongali "Tulgan", Ancient Osiriani "Untheric" (no stock record
names Mulhorandi or Tuigan; Argon, Quori, Riedran, Thri-Kreen and
Chondathan get none). The 11 "Learn <language>" background choices are no
longer restricted (`restrict.ids` is gone): Learn Hallit, Thassilonian,
Tien, Osiriani, Hongali, Ancient Osiriani and Skald (from Damaran,
Netherese, Shou, Thayan, Tulgan, Untheric, Argon) grant that language,
their background associations renamed to match; Chondathan, Riedran,
Quori and Thri-kreen become "Learn a regional language" (26), "Learn a
Tian language" (Tien, Hongali, Hwan, Minatan, Minkaian, Tang, Taltien),
"Learn a planar language" (Celestial, Abyssal, Infernal, the five new
planar ones, Shadowtongue, the six elemental tongues) and "Learn an
uncommon language" (22). Shifter - Rashemen, Sembia and Luskan grant
Hallit, Thassilonian and Tien; the six race picks adding an uncommon
language now read `Starting|<extras>`; Scholar L10, the Ioun Stone of
Perfect Language and the Helm of Languages add the 42.

Builder (`builder-ui.ts`, `CandidateSelectionTable.tsx`): the deity band
code is now `AuthoredTableBands` (`DEITY_TABLE_BANDS`,
`LANGUAGE_TABLE_BANDS`), `candidateTableBands`, `authoredTableGroup` and
`authoredOfferedBands` (`deityTableGroup`/`deityOfferedBands` wrap them).
A language option table bands by Language Group only when a candidate has
one, so stock content is unchanged; bands open, in authored order, offered
before restricted, ungrouped records in a final "Other". The language
card's subheader shows "Group" (sheet-model `entityCardFields`).

Verification: `content-tool campaign build --against
tmp/content/full-local.4ecp`: valid, 0 errors, version 5, digest
`24d226d8aa769f99ac5f7d4b144347d65b1fc1b4986f84c316f2ab59fea2781c`, 205
house-rule records (77 Deity, 59 CountsAsDeity, 69 Language), 54 field
and 115 rule patches all applying, 148 records restricted (135 deities,
13 languages), 13 prerequisite lines renamed, only the 12 known
language-replacement warnings (not advertised). Private probe
(`tmp/pf-languages/probe.rev10.ts`, ignored): 100 pass, 0 fail: Human's
pick offers exactly the 11 common and 26 regional languages, no uncommon
or ancient one, banded Common 10 (Common known) and Regional 26 by the
web code over the composed pack (stock Human: unbanded); the Tiefling,
Deva, Shadar-kai, Shade, Revenant and Vryloka picks add their extras;
every Learn choice is offered on an any-language background (Thri-kreen
on Tablelands - Herder) and grants its language or offers exactly its
list; "Netherese", "Shou", "Tulgan", "Untheric", "Thayan", "Damaran"
(and "<name> language") are met by the Pathfinder language and not
without it; Scholar L10 and both items grant all 66; every campaign
language has its group, all from the house rules (Common, Regional,
Uncommon, Ancient by file position); the earlier race, Genasi, Moteborn,
Holy Speech and Primordial checks still pass. Tests:
`CandidateSelectionTable.language-bands.test.tsx` (new),
`CandidateSelectionTable.deity-bands.test.tsx`,
`entity-card-fields.test.ts`; `scripts/check.sh` with
`FOURECB_SKIP_PRINT_CHECK=1`: all public checks passed (253 test files,
2466 tests). Owner visual check pending (Pass 24, "Language table
bands").

## Scoped builder requests guarded (2026-11-06)

The empty Build-tab swap step (e0633d5d) slipped past every audit because
they all evaluate unscoped, while the builder asks for full option lists
only for what the open tab shows. The editor's requests now come from one
pure plan, `builderEvaluationPlan` (`builder-evaluation-plan.ts`, used by
`CharacterEditorPage`), and `builder-scoped-requests.ts` names what each
tab shows (Build-tab rows and level 1's racial ability bonus, Details,
Retraining targets and the open retrain's gains) and compares the plan's
scoped evaluations with unscoped ones of the same horizons: shown choices'
candidates, replacement targets and gains, Overview rows, issue pages and
non-presentation facts. A public test runs it on a synthetic level-4
fighter with every kind of choice (picks, companion, details, powerswap,
multiclass, power-replace, retrains, an item-owned power choice) on every
tab and level; it fails with e0633d5d's engine condition reverted. The
private `pnpm audit:scoped-requests` sweeps every sample-chars save, tab
and level (`--shard K/N`), and `audit:native-workflow` now evaluates each
level as the Build tab requests it. Fixes it found: the Overview headed a
filled power group by its picks while the Build tab used its candidates
(Akagi: "At-Will Powers" vs "Powers"), so a filled group is now headed by
its picks everywhere; a feature choice named from the feature its options
share took the lone pick's own category in the Overview (Sylestine's
Twofold Pact pick read "Eldritch Pact: Dark Pact", the Build tab "Twofold
Pact: Dark Pact"), so a lone listed option now names nothing; and an
unlabelled optional feat swap (stock Novice,
Acolyte and Adept Power, Paragon Multiclassing: no rule text) was taken for
the optional retrain and moved to the Retraining tab, so replacement
choices now carry the engine's `retraining` flag and only those go there.
Evaluation cache v125. Known residual: an unresolved choice at a level the
open tab doesn't detail (only Overview or the issue pages see it) has no
candidates there, so an internal-type choice's issue wording ("Choose an
option" vs "Choose a damage type") and the Overview's power-slot order fall
back; no sample save has one.

## An augmentable power is one card (2026-11-06)

D118 (owner decision, a deliberate difference from the legacy sheet): an
augmentable psionic power prints as one card under its own name, laid out
like the book, instead of a card per augment version. `sheet-model`
`augment-cards.ts` folds the evaluated version cards into version 0's card
under the parent's ID, then an "Augment N" section per further version: the
parent's authored block under its `Augment` marker ("Hit: As above, and …")
and that version's evaluated attack/damage where they differ (per weapon).
A locked power's card has no sections. The evaluated sheet, the legacy-cache
sheet (its parent card is split the same way) and
`createSheetPowerCardFinder` (looked up by the parent or any version;
`BuilderCards.tsx` evaluates unowned versions) all build it, so print, the
builder panes, the power index, page-1 lists and the scratchpad agree; the
scratchpad's interim row collapsing (30e29b80) is gone. Saved layouts keyed
by a version card still apply (`layoutAliases`). `PowerCard.tsx` prints the
sections (`print-card-augment`) inside the fitted body. Beldin
Hammertongue's Stygian Strike, Energizing Strike, Demoralizing Strike,
Forward-Thinking Cut and Adept's Insight each print one card;
`pnpm parity:baseline` is unchanged.

Verification: `augment-cards.test.ts` (non-contiguous 0/2/4 versions,
locked version 0, differing damage per weapon, fallback without an authored
block, finder by parent or version id, unowned hypothetical and authored
cards, saved version keys hidden/ordered/cleared, legacy-cache split),
`PowerCard.test.tsx`, `BuilderCards.test.ts`, `SheetOverview.test.tsx`,
`pnpm vitest run packages apps`, typecheck, lint, format:check,
`scripts/check.sh`.

## Power swap replacements on the Build tab (2026-11-06)

A player's level 30 sorcerer (Wren) could not complete a power swap: step 2
listed nothing. The engine built a Replacement choice's gains only for
choice IDs in `candidateDetailReplacementChoiceIds`, which only the
Retraining editor sent, so every swap the Build tab shows (level
powerswaps, multiclass swaps, power-replace swaps) had an empty step 2 for
every class; Wren's eight unsaved paragon/epic powerswaps (levels 13–29)
made it visible. A level's own swap (`replace` without `retrain`) now lists
its gains with that level's candidates; an optional retrain still waits for
its editor. Scoped (builder) evaluations drop off-category replacement gains
except the saved pick (Wren level 30: 43 MB → 14 MB). The Retraining
editor's step 2 reads "Listing the replacements…" until its evaluation
arrives, and before a target is picked "Double-click a <kind> in step 1 to
choose it." Evaluation cache v124 (e0633d5d). Wren's Build-tab level 13
swap now lists 53 powers. Tests: 2,444 pass, public checks pass;
`parity:baseline` unchanged for the other saves, Wren added (full pack;
stats 76/76, powers 23/23, usage/action 21/21) and accepted.

## Exported RulesElementTally legality (2026-11-06)

Edited `.dnd4e` export wrote `legality="houserule"` on every tally entry
without a saved legality: every evaluation-granted element (Flint's Pixie
Limited Flight trait) and every inventory item (all of Flint's, Valria's
and yew's items), and omitted the attribute on legal ones. The old builder
rebuilds the tally, but other readers (our own legacy-cache sheet model
prints "House rule" from it) saw false flags. Legacy evidence: in the 68
sample-chars and SampleHeroes saves the tally's values are `rules-legal`
(10,086) and `houserule` (138; Wren, a partial-CBLoader save, has 99
entries without one); no Weapon, Armor or Magic Item entry appears (Gear
only as a granted Ritual Book). Native `SaveElementTally` walks the
character's `CharElement` list (not loot) through `SaveElement`, which
always writes legality: `houserule` when the `CharElement` legal bit is
clear (it starts set; load reads the saved attribute; `D20Choice::Sync`
sets it to `IsLegalChoice`, false for a user edit or a pick whose candidate
fails its Legal bit) or the record is a stub or custom element, else
`rules-legal`. The writer now does the same: inventory occurrences are left
to the `LootTally`, and each entry's legality comes from rules-engine
`occurrenceLegality` (saved `houserule`, or an `occurrence.houserule`,
`occurrence.campaign-restricted`, `occurrence.source-unentitled`,
`choice.ineligible` or `prerequisite.failed` diagnostic on the occurrence;
`prerequisite.unverified` is not one). The level tree still writes each
occurrence's saved legality.

Private check (`regenerate:edited-dnd4e`, full pack): tally houserule
entries Flint 6 → 0, Valria 6 → 0, yew 8 → 0, every entry now explicit
`rules-legal` like the original saves (156/131/108 there; the exports list
159/135/108, the extra entries being the new Limited Flight grant and
repeated occurrences of one record). Across all 59 sample-chars exports no
diagnostic-derived house rule appears that the save's level tree didn't
already store; tally houserule entries the legacy save had but the export
doesn't (Erdan 11's seven powers, Beldin, Gizmo, Lily, Zilvra...) are saved
house-rule picks the evaluator now finds legal and clears (the existing
"a saved house-rule flag stands only while the pick is still ineligible"
rule), unchanged by this fix. `pnpm parity:baseline` unchanged. Tests:
`legacy-dnd4e` `index.test.ts` (granted trait and race rules-legal, saved
and campaign-restricted feats houserule, item absent from the tally and
present in the LootTally, level-tree legality kept),
`rules-engine` `occurrence-legality.test.ts`.

## Scratchpad Resources trackers redone (2026-11-06)

Owner feedback on the play scratchpad's tracker row. The panel holding it is
renamed "Resources" (it was "Health"; it now also tracks item dailies,
power points and action points; its class and page 1's Health stat group
are unchanged). Every tracker is one `Tracker` (`SheetOverview.tsx`): its
label above its marks, in the muted 9 pt of the "Current HP"/"Temporary
HP" write-in labels. Item dailies has one centred label, "Item dailies + Milestones" (owner: all
four trackers share one centre line), over one marks row: the tier's
solid boxes, then four dashed milestone boxes, the groups 0.04in apart like
the boxes, so all boxes read as one evenly spaced row
(screen readers still hear "N uses per day" and "4 milestone uses" groups).
Power points replace the "___ / N" blank: one pencil box per point up to
`POWER_POINT_BOX_LIMIT` (3), else the Consumables pane's bordered count
blank followed by "/ N", at the row's 0.2in mark height. The limit is
measured: with epic dailies the A4 row (4.23in) leaves 0.88in for this
tracker, a box plus gap is 0.24in, so three fit and a fourth overflows
(real pools: 2 at levels 1–2, 4 at 3–6, then 6–15+, e.g. Azreille 4,
Beldin Hammertongue 9, so most psionics get the write-in). Verification:
`SheetOverview.test.tsx` (markup order, one marks row, dashed class,
"+ Milestones", boxes for 1 and 3 points, write-in for 4 and 9, CSS rules,
"Resources" heading); `check:print` now gives its fixture a 3-point pool
and asserts, in Chromium and Firefox at Letter and A4, that the four
trackers fit one line inside the row at least 0.1in apart, labels above
marks and centred on them, the six item-daily boxes evenly spaced and the same size as the
power point boxes, milestones dashed. Owner visual checks pending ("Hu:
scratchpad magic item dailies" and "Beldin: printed Power Points" in
`visual-review-checklist.md`).

## Printed psionic Power Points pool (2026-11-06)

A character whose evaluated "Power Points" stat is above 0 (psionic
augmentation classes, hybrids, Psionic Dabbler) gets the pool on the
printed sheet, as legacy printed it beside the power list (CharTracker
`PanelModelPowerList`, `GetCharStat("Power Points")`). sheet-model lists
it in `resources` as "Power Points" only when above 0
(`POWER_POINTS_RESOURCE`, both the evaluated and legacy-cache models); the
UI only reads it. Page 1's Health stat group carries a fifth tile, "Pwr
Pts" (the longer "Power pts" was cut off), after Surge HP (the numeric band's columns become 5/5/1/1 for these
characters only, `.ov-numeric-band.has-power-points`); the play
scratchpad's Resources panel (then "Health") adds a "Power points" tracker
in its tracker row, between Item dailies and Action points (boxes or a
count write-in since the redo above). Others print exactly as before. The engine's value matches
the legacy cache on the psionic samples (Beldin Hammertongue 11: 9,
Azreille: 4; `parity:baseline` unchanged). Verification:
`overview.test.ts` and `sheet-gaps.test.ts` (listed only above 0, both
models), `SheetOverview.test.tsx` (tile, write-in, band class, absent for
others). Owner visual check pending ("Beldin: printed Power Points" in
`visual-review-checklist.md`).

## Scratchpad magic item daily power tracker (2026-11-06)

The play scratchpad's Resources panel (then "Health") prints an "Item
dailies" row on every character, in one tracker row (labels above marks
since the redo above; first built marks over labels) (owner layout,
2026-11-06: Death saves, Item dailies, a psionic's Power points, Action
points; two lines tall): the tier's magic item daily uses (PHB 226: one at
heroic, two at paragon, three at epic, each from a different item) over
"Item dailies", then four dashed boxes ("+ Milestones" since the redo) for the extra use
each milestone grants. Blank pencil boxes, no live
state (play state is M6). Counts mirror the legacy CharTracker
`PanelModelMagicItemList` textstrings (`USAGE_Magic Item <Tier> Use Box
1–3`, `<Tier> Milestone Box 1–4`, reset by `ApplyExtendedRest`) and come
from new derived values `magicItemDailyUses(level)` (over `levelTier`) and
`MAGIC_ITEM_MILESTONE_USES` (`packages/rules-engine/src/derived-values.ts`).
The row is fixed-size, so the tracking pagination below (measured from the
region's top) absorbs it. Scratchpad rows are not individually hideable;
the whole section still is. Verification: `derived-values.test.ts` (uses at
levels 1, 10, 11, 20, 21, 30), `SheetOverview.test.tsx` (1/2/3 base boxes,
four milestone boxes, labels). Owner visual check pending ("Hu: scratchpad
magic item dailies" in `visual-review-checklist.md`).

## Content-type icons: owner mapping (2026-11-06)

Owner-approved icon mapping after the content-type icon audit. One mapping
per surface: `entityTypeIcon` (`visual-language.ts`, builder rows and
cards), `canonicalItemIcon`/`itemCategoryIcon` (`item-icons.ts`, Shop,
Inventory, item cards, scratchpad) and the new `sheetReferenceIcon`
(`visual-language.ts`), which replaces `SheetOverview.tsx`'s
`referenceIcon` and its page-1 reminder-panel `categoryIcons`. Class,
Hybrid Class, Class Feature and Trait Package use the person
(`character`); nothing class-related uses the Shield any more (the sheet's
"Class features" reference group and reminder panel and the Build tab's
Class section icon, `choiceSectionIcon`, switched too); the `class` icon
name is now used only by the unshipped `prototypes/SheetPrototype.tsx`.
Racial Trait and CountsAsRace use `race`; Companion, Familiar and Associate
rows `companion` (paw print), like their cards, and a Gear Mount the mount
slot's paw print; Proficiency `proficient`; God Fragment `church`; a
Superior Implement its `Group`'s implement icon (church, orbit,
wand-sparkles, book-marked, focus; a Light Blade the sword). New Lucide
glyphs: `languages` (Language rows and page-1 Languages panel, was
`race`), `globe` (Domain), `signpost` (Build, the Starting presets) and
`amphora` (Wondrous Item and other uncategorized magic items, was the Feat
sparkles). Reference groups: Paragon paths crown, Epic destinies sun,
Theme background, Power index power, Item power index item. Internal
types keep `content`. Verification: `item-icons.test.ts` (new: superior
implements, mount, amphora, and a sweep that no player-visible type in a
synthetic set falls to `content`, the Feat sparkles or the Shield) and
`visual-language.test.ts`; `pnpm test`, typecheck, lint, format:check,
`review:verify`. Owner visual check pending ("Content-type icons" in the
visual-review checklist).

## Hosted campaigns install by themselves; invite page removed (2026-11-06)

D116 amendment (owner: "there's no need for a shortcut - all the hosted
campaigns are already added"). `App.tsx`'s existing background
`refreshInstalledCampaigns` (`runtime-content.ts`) now installs every
campaign in runtime-config `campaigns` the browser lacks as well as newer
revisions of installed ones (`advertisedCampaignsToInstall`, which
replaces `newerAdvertisedCampaigns`), with the same size-limited, identity-
and digest-checked `downloadAdvertisedCampaign`; failures are quiet and
retried next load, and `CAMPAIGNS_CHANGED_EVENT` makes Details' Campaign
select and Settings → Campaigns list them. Removed: route
`#/campaigns/join/<id>` (`routes.ts`: any `#/campaigns/join…` hash now
canonicalizes to `#/settings`), `CampaignJoinPage.tsx`,
`campaign-join-ui.ts` and their test, the `campaign-join-*` and
`campaign-invite-url` CSS, Settings' Copy invite link
(`campaignInviteUrl`, `inviteDisabledReason`), the content worker's
`campaign-removed-records` request (`worker-messages.ts`,
`content-worker-client.ts`) and content-pack
`campaignRemovedRecordCounts`, and `create-character.ts`'s campaign
argument (only the invite page used it). Settings → Campaigns keeps Import
campaign…, Export and the Description column; `removeDisabledReason`
disables a hosted campaign's Remove ("Hosted by your group's server",
`aria-disabled` plus title) and an imported one's while a character uses
it. Details' empty-state hint no longer mentions invite links. User guide
(Campaigns), CLAUDE.md routes, D116 amendment, visual-review checklist Pass
24 and `scripts/visual-review-plan.ts` updated. Verification:
`runtime-content.test.ts` (not-installed and newer-revision install,
unadvertised file never fetched, quiet failure then retry),
`CampaignSettings.test.tsx` (hosted Remove disabled with the reason),
`routes.test.ts` (old join hashes), `create-character.test.ts`,
`content-worker-client.test.ts`, `campaign.test.ts`; `pnpm test`,
typecheck, lint, format:check, `review:verify`, `scripts/check.sh`
(print skipped). Owner visual check pending (Pass 24).

## Pathfinder revision 9: archdevils and Eldest; renamed "Pathfinder" (2026-11-06)

D116, owner decisions of 2026-11-06. `content/campaigns/pathfinder/`
revision 9 completes the wiki's Deities Quick Reference tables: 15 new
deities in the existing records' shape (alignment, domains and grants,
"!Deity of the <Domain> domain" for the rest, Pantheon, original
description). Eldest (8): Imbrex, Magdh, The Lost Prince, Ng, Shyka, Count
Ranalc, The Green Mother, Ragadahn. Archdevils (7): Baalzebul, Barbatos,
Belial, Dispater, Geryon, Mammon, Mephistopheles. Eight new CountsAsDeity
records point at the Forgotten Realms Campaign Guide archdevils: the five
same-name archdevils count as their namesakes (cards show no "Counts as"
line for those), Barbatos as Bel, Geryon as Levistus, and Moloch now also
counts as Glasya (`ID_FMP_DEITY_94`). No stock record has a worship clause
naming any of these eight, so legality is unchanged. Torag's Pantheon is
Dwarven (he is in both wiki tables), and his record moved into the Dwarven
records. The campaign is renamed "Pathfinder" (was "Pathfinder (Inner
Sea)"), and every house-rule record's source reads "Pathfinder"; the
campaign ID stays `pathfinder` and the "Inner Sea major deities" Pantheon
keeps the wiki table's name. Rebuilt against `tmp/content/full-local.4ecp`:
version 5, digest
`e8f2ef928c72b17e6948dad63a2576566781f114eee3732dea8a6995eb144204`, 163
house-rule records (77 Deity, 59 CountsAsDeity, 27 Language), 36 field and
101 rule patches all applying, 159 records restricted (135 deities), only
the 12 known language-replacement warnings (not advertised). Private
probe (`tmp/probe/pf/probe.ts`, ignored): the Deity choice offers exactly
the 77 deities, in bands Inner Sea major deities 19, Other deities 28,
Elven 3, Dwarven 10, Eldest 9, Archdevils 8; each grants its domains and
counts-as records and each counts-as name meets its worship clause;
Barbatos's card reads "Counts as: Bel", Moloch's "Bane, Glasya".
Band order (fixed): the composed profile is sorted by entity ID
(content-pack `index.ts`), so `deityTableGroup`'s old first-mention order
showed Inner Sea, Other, Dwarven, Archdevils, Eldest, Elven; bands now
follow each record's source position (D042 band-order amendment, "Order
the Deity table's bands by authored position"), and revision 9 composed
over the full pack shows Inner Sea major deities, Other deities, Elven,
Dwarven, Eldest, Archdevils. Owner visual check pending.

## Campaign descriptions; Pathfinder revision 8 (2026-11-06)

D116 amendment, campaign descriptions. A campaign document may carry an
optional DM-written `description` (content-pack `campaign.ts`: one line of
at most `MAX_CAMPAIGN_DESCRIPTION_LENGTH` = 500 trimmed characters, no
control characters, in the digest input after `name` only when present).
`buildCampaign` trims it and writes `CAMPAIGN_DESCRIPTION_VERSION` = 5 for
a campaign with one, still version 3 without (same digest as before);
`decodeCampaign` reads versions 1-5, refuses a non-string or over-long
description before validating, and `validateCampaign` refuses one on
versions 1-4, a version-5 document without one, an untrimmed, empty or
multi-line one, and alternate names on version 5. `content-tool`'s
`campaign.json` accepts `description` and `campaign inspect` (and
`campaign build`'s summary) prints it. Settings → Campaigns has a
Description column (`CampaignSettings.tsx`, the builder tables'
`.selection-table-summary` three-line clamp; empty cell when absent;
Description takes the table's spare width). Legacy export drops it
(`character-export.ts` note). The invite page is unchanged (owner: it is to
be removed). The synthetic fixture campaign has a description, so
`scripts/check.sh` builds and inspects a version-5 document. Pathfinder
revision 8 (`content/campaigns/pathfinder/campaign.json`) adds "Replaced
4e's gods and languages with their equivalents from Pathfinder's campaign
setting."; rebuilt against `tmp/content/full-local.4ecp`: version 5,
digest `bb5ec562aae392c1944ae96f090e78572bd35f3080316a199eaf713339daeaff`,
36 field and 101 rule patches all applying, 159 records restricted (not
advertised). Verification: `campaign.test.ts` (round trip plain and gzip,
digest golden, tamper, version rules, limits), `campaign-command.test.ts`,
`CampaignSettings.test.tsx`; `pnpm typecheck`, lint,
`FOURECB_SKIP_PRINT_CHECK=1 scripts/check.sh` (244 files, 2,379 tests) and
`pnpm review:verify` (177 rows passed) pass.

## Repetitive conditional-bonus rows combined (2026-11-06)

Owner, on the drow invoker: the Scarf of Reconciliation's three "+2 item
bonus to X checks and Y checks while you have a <race> ally …" properties
printed as six page-1 Conditional modifiers rows. The rows came from
sheet-model `conditionalModifiers` (one per evaluated stat contribution);
its display combiner, which joined only defenses, is now
`combinedConditionalModifiers` (`conditional-modifiers.ts`): rows of one
surface, source and wording-with-the-target-removed (so the same amount,
bonus type and condition) become one row listing the targets in row
(authored) order, "+2 item bonus to Intimidate and Stealth checks while you
have a drow ally within 10 squares of you"; defenses keep AC/Fortitude/
Reflex/Will order and "all defenses". It serves page 1's pane and the Play
data card's notes; the builder's per-stat tooltips and the reminder dedup
(by provenance, on the separate rows) are unchanged. Invoker-drow's pane
goes from 10 to 4 rows; executioner-fighter's Unexpected Escape now reads
"+4 to Athletics and Acrobatics checks to escape a grab". 68 pack records
carry same-condition statadds on two or more skills (Mnemonic Staff,
Headband of Intellect, Delthuntle Sailor, Slave Sympathy, Scale of the
Serpent, …); no other sample character has one.

Verification: `conditional-modifiers.test.ts` (two conditions × two skills
→ two rows; amount, type, condition and source each keep rows apart; row
order), `pnpm review:verify` (invoker-drow "Grouped skill bonuses": the
three rows printed on page 1, no per-skill row, no Scarf reminder).

## Companion speed shrinks instead of wrapping (2026-11-06)

Owner: "The speed text in the familiar cards (and maybe analogous
companion etc cards) should shrink rather than wrap" (Spiderling of Lolth
broke between "spider" and "climb"). One shrink-to-fit mechanism,
`apps/web/src/one-line-fit.ts`: `fittingOneLineSize` (the page-1 name's
binary search, moved from `SheetOverview.tsx`) and `fitOneLineText(s)`,
which shrinks a `.one-line-fit` element from its stylesheet size to its
floor (`data-fit-min`, "7pt"/"9px"/"0.75em"; default the 6pt print
floor), then wraps (`is-wrapped`) or, with `data-fit-overflow="ellipsis"`,
truncates (`is-truncated`). `usePrintCardFit`'s `layoutCardBands` fits
every marked element in a card at each fitted text size (print) and on
resize (builder pane), before line starts and the card's own fit are
measured, so the measuring probes see the fitted width. Marked: the
familiar's Speed tile (`StatTileValue.oneLine`) and Senses line; the
beast's speed and vision; the associate's and creature's speed and senses
(creature initiative/perception too) as whole "·" items (an inline-block
`span.one-line-fit` moves to its own line before shrinking). Defense and
HP tiles are numbers and need no fit. CSS in `primitives.css`.

Verification: `one-line-fit.test.tsx` (search, shrink, wrap at floor,
per-element floor, ellipsis, a panel familiar card fits its speed),
`one-line-fit.style.test.ts` (nowrap/inline-block/wrap/ellipsis rules via
`appStyles`), card tests for each kind's marked speed; a scratch Chromium
render (`tmp/speed-fit/`) confirmed a 160px tile shrinks "6, climb 6
(spider climb)" from 22px to 14px on one line, and a far longer speed
wraps at 8px.

## Sheet toolbar cleanup (2026-11-06)

D099 amendment (owner: mismatched button heights, an irrelevant "Sheet"
label, Print pushed off and wrapped by the Edit hint, Reset not a real use
case). The print preview toolbar is Back, Print, View | Edit, then in Edit
mode Sections and the hint, which takes the rest of the row and drops to
its own line when narrow. Back, Print and Sections share
`.sheet-toolbar-button`, one height with the View | Edit options
(`--sheet-toolbar-control-height`, `05-sheet.css`). The "Sheet" legend is
visually hidden ("Sheet mode", `SegmentedControl`'s `labelHidden`).
Back's tooltip and accessible name come from `sheetBackLabel`
(`routes.ts`, from the entry's `previousHash`; App reads the record after
`recordRouteEntry`): "Return to builder" / "library" / "settings" /
"sheet", "Return to builder" when opened directly. The Reset button, its
arm-then-confirm state and `resetPresentation` are removed; the
repository's `sheetLayout: null` stays (a layout edit back to no deltas
still writes it).

Verification: `route-history.test.ts` (labels per previous route and the
direct-open fallback), `CharacterSheetPage.editing.test.tsx` (toolbar order
in View and Edit, one button class, hidden legend, no Reset, Back label
prop), `print-layout.test.ts` (one shared height rule, hint wraps alone).

## Only the overview, scratchpad and cards print by default (2026-11-06)

D099 amendment (owner: "Enabled by default: overview, scratchpad, power and
item cards. Everything else disabled by default."). One default-visibility
table, `SHEET_SECTION_DEFAULT_SHOWN` beside `SHEET_SECTION_IDS`
(`packages/character-domain/src/sheet-layout.ts`), marks `summary`,
`scratchpad` and `cards` shown and the five `reference:*` groups and
`session-notes` hidden. `SheetLayout` gains an optional `shownSections`
(default-hidden sections the player turned on), mirroring `shownCards`;
`hiddenSections` keeps meaning default-shown sections turned off, and an id
in the other default's list is inert. `withSheetSectionShown` stores only
the delta, `sheetSectionShown` reads it, and sheet-model's
`sheetHiddenSections` gives `applySheetLayout` and `SheetOverview`'s
no-layout default the hidden set, so the Sections menu, Reset (back to the
defaults), preview, print and on-screen sheet all follow it. No layout
version bump and no migration: characters without explicit choices switch
to the new defaults. Copies steppers are unchanged; `.dnd4e` export never
sees the layout. `check:print`'s synthetic fixture turns the reference
pages and Session notes on through `shownSections` so their print checks
still run; `review:verify` renders its printed-pages surface with every
section on.

Verification: `sheet-layout.test.ts` (character-domain: defaults table,
`shownSections` normalize/round-trip, stale-list ids inert; sheet-model:
default hidden set, both lists applied), `SheetOverview.test.tsx` (no-layout
print omits reference pages and Session notes), `CharacterSheetPage.editing.test.tsx`
(menu checkboxes from defaults plus `shownSections`, hide/show saves the
right list, Reset clears both), `pnpm vitest run packages apps`, typecheck,
lint, format:check, `review:verify` (176 passed), `check:print`.

## Sheet Edit mode explains hide/show in its toolbar (2026-11-06)

D099 amendment (owner, replacing the same day's eye toggles, which covered
power cards' [E] [D] [W] usage icons). Cards and page-1 reminder rows have
no on-paper toggle again; Edit mode's toolbar tools end with a muted hint,
"Right-click a card or reminder to hide or show it; drag cards to
reorder." (`.sheet-edit-hint` in `CharacterSheetPage.tsx`, styled in
`05-sheet.css` like the app's other muted hints). It shows only while Edit
is on, never in View, and the toolbar never prints. The card overlay is the
focusable `role="button"` again (Enter, Space, the Menu key and Shift+F10
toggle it, `aria-pressed` follows the state); reminder rows are
right-click only, as before. `SheetEditToggle`, its CSS and the `eye-off`
icon are removed.

Verification: `CharacterSheetPage.editing.test.tsx` (no buttons on cards
or reminder rows, hint present in Edit only, overlay role/tabIndex and the
four toggle keys, right-click hide/show of cards and the off-by-default
Action Point rider), `print-layout.test.ts` (hint style),
`pnpm vitest run packages apps`, typecheck, lint, format:check,
`review:verify`.

## Item actions are visible in the detail pane (2026-11-06)

D117 (owner rule: right-click is a shortcut, never the only way to an
action). The selected Inventory or Loadout holding's actions are a row of
buttons above its card in the detail pane (`ItemActionButtons` in
`ItemContextMenu.tsx`, `.item-detail-actions` in `13-equipment.css`), built
from the same `itemActions(entry)` list as its right-click menu
(`EquipmentWorkspace.tsx`; the inspected detail carries its `holdingId` and
the pane reads the live holding). Surveyed menu actions, all now visible:
"Wield two-handed" (toggle, `aria-pressed`; absent when size forces both
hands), a dragonshard's "Attach to <item>" toggles, or an inert "Attach
to…" with nothing eligible, and "Detach" (inert while loose), and each
item-owned choice's "<heading>…" (e.g. "Choose Resistance Type…") opening
`ItemChoiceDialog` (inert when the content offers nothing). The
known-record menu's Remove already had the
row's trash button. The Shop's catalog detail has no holding, so no row.
An item-choice issue's detail now reads "… from its detail pane on the
Inventory tab." (was "right-click the item on the Equipment tab").

Verification: `EquipmentWorkspace.itemactions.test.tsx` (pane buttons per
state: versatile toggle off/on and its calls, none for a plain or a
size-forced weapon, augment attach/attached/detach/none-eligible, the
choice button opening the dialog; pane and menu list the same labels,
states and reasons), `EquipmentWorkspace.itemactions.style.test.ts`,
`builder-diagnostics.test.ts`, `review:verify`.

## Known records have a visible Remove again (2026-11-06)

D114 amendment (owner: "it looks like we lost the 'Remove' button for
known stuff (rituals etc) in the inventory table"). Every Inventory row of
a ritual, alchemical formula or martial practice has the item rows' trash
Remove in its actions cell: both now render one `InventoryRemoveButton`
(`EquipmentWorkspace.tsx`), with the same markup, classes and two-click
arm/confirm (`useArmedAction`'s `inventory-remove-trigger`, a known
record's arm ID prefixed `known:`). A learned record's Remove calls
`onRemoveKnown`; a granted or chosen record's stays visible but
aria-disabled, its tooltip the reason the right-click menu gives
(`knownRecordRemoveBlockedReason` in `known-records-ui.tsx`, shared by
both). Clicks in the cell don't select the row. The right-click Remove is
unchanged. `13-equipment.css` greys an aria-disabled inventory icon
action like a disabled one.

Verification: `known-records-ui.test.tsx` (learned Remove's two-click
confirm calls `onRemoveKnown` without inspecting the row; a grant's is
aria-disabled with the reason and never arms; the known and item rows'
buttons have identical markup); the drow invoker's `review:verify` Remove
row now checks each known row's button and its reason.

## Campaign alternate names removed; Pathfinder revision 7 (2026-11-06)

D116 amendment (owner: "Drop them entirely"; the parenthetical tags are
noise). The alternate-name feature of "Campaign alternate names;
Pathfinder revision 6" below is removed: `ContentEntity.alternateName`,
content-domain `entityTitle`, `entityOtherNames`, `withAlternateName` and
`entityAlternateNameErrors`, the content-pack alternate-name patch kind
and its outcomes, the "Shadar-kai (Fetchling)" title in
`CandidateSelectionTable`, `CandidateDetail` and `EntityCardHeader`, the
"Called … in this campaign." line (`EntityAliases` is aliases only again),
alternate-name matching in `entityNames`, `RulesIndex`, the prerequisite
IR stamp, the Shop search and the compendium index, `alternateNames` in
`campaign build --against` and `campaign inspect`, the invite page's
"Alternate names" line, and the synthetic fixture's alternate name with
its `check.sh` assertions. `content-tool campaign build` refuses an
`alternateName` patch ("alternate names were removed"). Record aliases
("Also known as", the language renames) and counts-as search are
unchanged (`CandidateSelectionTable.aliases.test.tsx` keeps the alias
search test).

Compatibility: `buildCampaign` writes format version 3 again (the lowest
version the content needs), and a rebuilt version-3 campaign keeps the
digest version 3 always gave (golden in `campaign.test.ts`). Version 4
stays readable (`CAMPAIGN_VERSIONS` 1-4): a version-4 document's
`{id, alternateName}` entries are kept in `patches` as
`RetiredCampaignAlternateNamePatch` so its digest verifies (version-4
golden), are left out of `campaignPatches` and `campaignRulePatches`,
change no record, and composition adds one `info` diagnostic,
`campaign.alternate-names-ignored`, that no surface shows; any other
version carrying one is refused. A stored profile pack's stale
`alternateName` entity field is never read.

Pathfinder revision 7 (`content/campaigns/pathfinder/campaign.json`): the
five alternate-name patches are removed; races are the plain 4e records.
Rebuilt `tmp/campaigns/pathfinder.4ecc` (version 3) `--against
tmp/content/full-local.4ecp`: 36 field and 101 rule patches all apply,
159 records restricted, 6 prerequisite lines renamed (languages), none
unchanged.

Verification: `campaign.test.ts` (version-3 and version-4 goldens, the
ignored version-4 entries and their diagnostic, version 3 refusing them),
`campaign-command.test.ts`, `CandidateSelectionTable.aliases.test.tsx`.
Private probes: `tmp/probe/pf/rev6.ts` (adapted: races titled plainly,
"Fetchling" finds no race, no record carries an alternate name) 57/57,
`tmp/pf-languages/probe.ts` 62/62, `tmp/probe/pf/probe.ts` (deities)
28/28. `pnpm typecheck`, lint, prettier, `pnpm test`, `pnpm review:verify`
and `scripts/check.sh` with `FOURECB_SKIP_PRINT_CHECK=1`.

## Fitted tables leave room for their pager (2026-11-06)

Follow-up to "Inventory table ends at the window bottom": in the drawer
layout (the page scrolls) the Shop's pager sat just below the window's
bottom, and so did a Build-tab selection table's pager ("Rows 1–200 of
N", e.g. the feat table): `useFittedTableHeight` subtracted what trails the
table only when the container was its own scroller, and never counted
siblings after the table's block (the Shop's pager follows its scroller
directly in `.equipment-primary`). The measurement is now
`trailingContentHeight` (use-fitted-table-height.ts), used in both
layouts: from the table's block (the outermost ancestor holding no other
table) it adds each following sibling at every level up to the container
until one holds another table, skipping boxless content (the closed
acquisition dialog), plus the last content's bottom margin at the
container's end. A lone table still leaves room for everything after it;
with several, the first and what trails it fit, as before. The docked
Shop/Inventory keep their flex chain.

Verification: `use-fitted-table-height.test.ts` (Shop-shaped pager after
the scroller, a selection table's own block, margins, stopping at the next
table, a closed dialog) and `known-records-ui.test.tsx` (the rendered
Shop's pager follows its scroller in the measured container and is
counted). Owner check: the checklist's "Beatrix: Inventory and Shop end
at the window" (now including the pager and the Build tab's feat table).

## Printed rituals use the card's one-word labels (2026-11-06)

The printed "Rituals & practices" reference entries read "Component Cost",
"Key Skill" and "Market Price" while the card read Cost, Skill and Price.
One label source, sheet-model `learnedRecordFieldLabel`
(learned-record-fields.ts), now names both: the card subheader
(`print-item-presentation.ts`) and `SheetLearnedReference.fields`, which
the reference pages print (also "Prerequisites" → "Prerequisite"). The
card's own `fields` keep the authored names it reads values by. Other
surfaces checked: item reference entries print only slot, name and
quantity; the on-screen sheet and builder panes use the card.

Verification: `ritual-card.test.tsx` (each ritual, formula and practice
subheader cell appears among the relabeled reference fields; Acidic
Fire's Cost/Skill/Price) and sheet-model `index.test.ts`. Owner check:
the checklist's "Piri: rituals on the sheet".

## Alchemical formulas name the created item's price (2026-11-06)

Owner-approved. Adventurer's Vault prints a formula above the item it
creates, so its Component Cost "See below" (AV1: "See Alchemical Item")
meant the market price of the version made, from the item's level table;
our card has no table, so the cost dangled. The pack build now links each
alchemical formula whose cost is a "See …" reference to its item versions,
the records named "<formula> (level N)" or "<formula> (heroic|paragon|epic
tier)" (any case; level and Gold from the record; one entry per distinct
level and price), and stores them as `_Formula Items IR` version 1
(content-domain `formula-items.ts`, `withStoredFormulaItems`, run by
`content-tool build` after the prerequisite IR). The link depends on other
records, so `composeContentPacks` links again over a multi-layer or
campaign-patched pack (a single-layer composition keeps the stored field).
sheet-model `entityFields` reads it: the Cost reads "Item's price" and a
"Creates" field follows the description ("Creates: Acidic Fire — level 5
(50 gp), 10 (200 gp), 15 (1,000 gp), 20 (5,000 gp), 25 (25,000 gp), 30
(125,000 gp)"), on every card surface and the printed reference entry,
which is built from the same fields. A formula with a real cost or without
versions is unchanged.

Private pack: all 17 "See below" formulas resolve (Acidic Fire, Alchemist's
Spark, Clear-Path Mist, Clockwork Bomb, Heartflow, Inferno Oil, Lodret
Leaf, Noxious Grenade, Resonance Crystal, Spotted Toadstool Venom,
Suppression Crystal, Tension Wheel, Tethercord, Woundpatch, Rust Bomb,
Corrosive Oil, Bravery Powder), as do the 35 formulas whose cost is "See
Alchemical Item", "See Alchemical", "see alchemical item <name>" or "See the
item's price" (52 in all). Lodret Leaf, Suppression Crystal, Tension Wheel
and Woundpatch name their versions by tier. "Alchemist's Spark Ammunition
(level N)" records are a separate item, not listed.

The known-record icon is one mapping (`KNOWN_RECORD_ICONS`, item-icons.ts;
kind from sheet-model `learnedReferenceKindOf`): a formula's or practice's
card showed the ritual book because the card passed no subtype; it now
shows its Inventory row's flask or dumbbell.

Verification: `content-domain/src/formula-items.test.ts`,
`content-pack/src/index.test.ts` (linked across layers),
`stored-ir-golden.test.ts` (new `formula-items.golden.json`; the fixture's
new records changed only the prerequisite stamps), `ritual-card.test.tsx`
(cost, Creates line, unlinked formula, card/row icons for all three kinds);
private pack rebuilt; `pnpm parity:baseline` unchanged.

## No ritual provenance on the sheet (2026-11-06)

D114 amendment (owner: same rule as the Inventory). The on-screen sheet's
"Rituals & practices" cards (`CharacterSheetPage.tsx`) no longer have a
"Granted by X" / "Chosen for X" heading, and a granted ritual's printed
reference entry (`SheetOverview.tsx` `references`) starts with its
description instead of "Granted by: X". `SheetLearnedReference.origin`
(and `SheetLearnedReferenceOrigin`) is gone from sheet-model, which had
no other reader; the Inventory's known-record source
(`knownRecordGrantLabel`) is unchanged.

Verification: `sheet-model/src/index.test.ts` (no origin on learned or
granted references), `SheetOverview.test.tsx` (a ritual's printed parts),
`pnpm review:verify` (Piri's and the drow invoker's printed reference
pages have no "Granted by:" line; the on-screen ritual cards have no
source heading). Owner check: the checklist's "Piri: rituals on the sheet".

## Inventory table ends at the window bottom (2026-11-06)

Owner feedback: the Inventory table grew taller than the window, so the
page and then the table had to be scrolled. The pinned builder (windows
over 63rem wide) already bounded it by its flex chain; below 63rem (the
sidebar drawer, e.g. a ~1400px window at 140% zoom) it kept its own
`max(44rem, 200vh - 46rem)` height from before the Loadout split. The
Inventory and Shop tables now use the level page's fitting:
`useFittedTableHeight` takes a table selector and measures
`.equipment-primary`'s `.equipment-table-scroll`, and 13-equipment.css
caps it at `--fitted-table-height` while the detail pane sits beside it
(`--builder-split` on `.equipment-workspace`); the old
`--equipment-mode-block-size` and the mode content's 44rem minimum are
gone. Item bands and the known Rituals/formulas/practices groups are rows
of the one table, so they scroll with it (bands are not sticky, as in the
Shop). Loadout is a grid of slots, not a table, and needs no bound.

Verification: `known-records-ui.test.tsx` (one scroller holds the whole
table and the known lists), `loadout-ui.test.ts` and
`builder-header-style.test.ts` (CSS); a DOM skeleton in headless Chromium
at 1000×700: table 704px tall in a 613px viewport before, ending 16px above
the window bottom after; the pinned layout unchanged. Owner check: the
checklist's "Beatrix: Inventory and Shop end at the window".

## Campaign alternate names; Pathfinder revision 6 (2026-11-06)

D116 amendment (owner decision reversing revision 5's race renames). A
campaign patch `{id, alternateName}` gives a stock record a setting name
without renaming it, stored as `ContentEntity.alternateName` (content-domain
`aliases.ts`: `entityTitle`, `entityOtherNames`, `withAlternateName`,
`entityAlternateNameErrors`; validated by content-pack; in the entity and
the pack digest only when present). Campaign format version 4
(content-pack `campaign.ts`: `CampaignAlternateNamePatch`,
`campaignAlternateNamePatches`, `campaignAlternateNameOutcomes`,
`applyCampaignAlternateNames`, applied after field patches and before rule
patches; a missing target or a name the record already has leaves it with
a `campaign.patch-not-applied` warning; one per record, none on a
house-rule record); versions 1-3 load with their digests (version-3 golden
in `campaign.test.ts`). `entityNames` includes the alternate name, so the
prerequisite name index, `RulesIndex` (`find`, `categoryValues`) and the
prerequisite IR stamp read it like an alias; prerequisite display lines
never change for it. UI: the choice-table row (`CandidateSelectionTable`)
and the detail card headings (`CandidateDetail` reference card,
`EntityCardHeader`) read "Shadar-kai (Fetchling)", and the card's first
line "Called Fetchling in this campaign." (`EntityAliases`); the table
filter, Shop search and compendium index match it. The sidebar subtitle,
Build summaries, library Race column and sheet Race line keep the record's
name (owner call). `campaign build --against` reports `alternateNames`,
`campaign inspect` counts them, the invite page shows "Alternate names".

Pathfinder revision 6 (`content/campaigns/pathfinder/campaign.json`):
the five race `name` patches and their 49 embedded-name patches are
removed (142 patches: 36 field, 5 alternate-name, 101 rule); Genasi,
Shadar-kai, Kenku, Vryloka and Warforged get the alternate names Geniekin,
Fetchling, Tengu, Dhampir and Automaton. The language renames stay.
`--against tmp/content/full-local.4ecp`: every patch applies, 6
prerequisite lines renamed (all language lines), none unchanged.

Verification: synthetic `campaign.test.ts` (applies, drift guard, digest,
validation, version 3 golden), `campaign-command.test.ts`,
`CampaignJoinPage.test.tsx`, `EntityCard.test.ts`, `CandidateDetail.test.ts`,
`CandidateSelectionTable.alternate-names.test.tsx`, `rules-index.test.ts`,
`prerequisite-display.test.ts`, query-engine `index.test.ts`. Private
probes: `tmp/probe/pf/rev6.ts` 56/56 (titles, search, Shadar-kai feats and
paths keep their names and lines, language lines, Valria loads as Vryloka
(Dhampir), Deva unchanged), `tmp/pf-languages/probe.ts` 62/62,
`tmp/probe/pf/probe.ts` (deities) all pass. `pnpm test`, `pnpm typecheck`,
lint, prettier and `scripts/check.sh` with `FOURECB_SKIP_PRINT_CHECK=1`.

## In-app Back controls know where the player came from (2026-11-06)

- The print preview's Back button used `history.length > 1` to choose a
  browser Back, so a sheet link opened directly (whose tab already had other
  history) left the app instead of opening the builder. Each history entry
  now records the in-app entry before it in `history.state`
  (`routes.ts`: `commitHashNavigation` writes it on push and keeps it on
  replace; App's `recordRouteEntry` fills entries the browser added through
  links or a typed hash; the canonical redirect and the `?print=1` rewrite
  keep it; a reload keeps it).
- `backToPreviousRoute`: a real `history.back()` whenever the previous entry
  is any app page (the builder at any tab or level, the library, another
  character, Settings), so that page's state and the Forward stack behave as
  the browser's Back; opened directly or from outside the app, the sheet's
  Back replaces the sheet with the character's default builder
  (`#/characters/<id>/edit?tab=build`), so the browser's Back then leaves
  the app instead of looping to the sheet. View and Edit modes of the
  preview count as the sheet.
- Settings' close button and Esc use the same helper (they pushed a new entry
  before, so Back after closing returned to Settings); opened directly they
  replace Settings with the last other page, else the library. The campaign
  invite page's "Back to characters" and the builder's "Close character" go
  to the library by name and stay as they are.
- Tests: `route-history.test.ts` (modeled session history: direct open,
  builder tab, other character, library, Edit mode, print rewrite, reload,
  redirect, Settings) and `route-history.dom.test.ts` (jsdom History API).

## One label per status: "Unavailable" or "Illegal" (2026-11-06)

Owner feedback: never two labels for one status, and options blocked by a
rule are "illegal", not "unavailable". Every place an option shows why it
can't be chosen renders `UnavailableLabel.tsx` (class
`candidate-unavailable`, from `unavailablePresentation` in
`builder-ui.ts`), the only text for the status: the candidate card's
subheading (`CandidateDetail.tsx`), selection-table rows
(`CandidateSelectionTable.tsx`), choice buttons (`CompactChoiceButtons`,
including `ItemChoicePicker`'s kept restricted pick; options pass
`unavailableReasons`) and skill toggles' status line (`status`). A
permission reason reads "Unavailable in this campaign"
(`campaign-restricted`) or "Unavailable: not in your allowed sources"
(`source-unentitled`); every other reason is a rule, "Illegal: <reason>"
with the reason's first letter lowercased ("Illegal: does not meet
prerequisites"). Several rule reasons show the first and "(+N more)". When a
permission and a rule reason both apply, the permission label is shown. The
card's `candidate-reason` box, the rows' and buttons' small reason text and
the `unavailable-note` wrapper and their CSS are gone. `description`
holds every reason in full ("Unavailable in this campaign. Illegal: does not
meet prerequisites"): the badge's title, and in a row the end of the name
button's accessible description. A lone `prerequisite-unverified` (the
engine couldn't parse the prerequisite; `pickLegality` keeps it
rules-legal) reads "Unverified: prerequisites can't be checked"; a rule
reason beside it wins ("Illegal: …", counted in "(+N more)") and a
permission reason wins over both; the description lists it last. Tone
follows the presentation's `status` (`unavailable` / `illegal` /
`unverified`) through a `candidate-unavailable-<status>` modifier on the
same badge: Illegal is the danger red (`--danger`/`--danger-soft`, with
their dark-mode values), Unavailable and Unverified stay amber (the app
has no neutral/info advisory tone). Skill toggles' status line uses the
`label`. Verification: `UnavailableLabel.test.tsx`,
`UnavailableLabel.style.test.ts`, `ShopWorkspace.test.ts`,
`accessibility-contract.test.ts`.

## Pathfinder campaign revision 5 (2026-11-06)

Campaign content (D116 rule-patch, alias and prerequisite-line amendments;
owner decisions of 2026-11-06, languages item 16 and the race renames).
`content/campaigns/pathfinder/` revision 5:

- **Copies → patches.** The 70 non-language full copies of stock records
  (19 race Grants, 7 races, 7 familiars, 6 feats, 21 class features, 3
  items, Learn Primordial, 6 Shifter backgrounds) are gone from
  `house-rules.xml`, replaced in `campaign.json` by 9 field patches (the
  Genasi Languages line, the Moteborn and Learn Primordial names, four
  Moteborn prerequisites) and 101 rule patches (67 `set`, 16
  `replaceWith`, 6 `remove`, 12 `add`, chained anchored adds grouped),
  so those records follow later server fixes. Composed over the full
  pack, every affected record equals the revision-4 copy exactly (fields,
  rules and rule ordinals), except that the three renamed records gain
  their stock name as an alias, as every name patch does. The 12 Language
  copies stay full records.
- **Language aliases.** The two CountsAsLanguage records and their seven
  grants are removed; Celestial is "Also Known As" Supernal, Jotun Giant,
  Undercommon Deep Speech, and Terran, Ignan, Auran, Aquan, Muan and
  Talican Primordial. Name patches: Supernal Linguist → Celestial
  Linguist, the Background Associations Supernal, Giant and Deep Speech →
  Celestial, Jotun and Undercommon (the Learn records' "<name> background
  association" prerequisites still resolve through the aliases).
- **Race renames** by name patch: Genasi → Geniekin, Shadar-kai →
  Fetchling, Kenku → Tengu, Vryloka → Dhampir, Warforged → Automaton, and
  49 records embedding those names (paragon paths, feats, racial traits,
  powers, items, backgrounds, Past Spirit/Past Soul/Among Another Race),
  keeping each row's capitalization style. Deva is not renamed; Cannith
  Warforged, Warforged Faceplate and Familiar: Warforged Faceplate keep
  their Eberron names; Primordial-named records with no single Pathfinder
  name are left. Patches: 90 field (58 name) and 101 rule; 140 house-rule
  records (62 deities, 51 CountsAsDeity, 27 languages).
- **Race power Display labels are not patched.** `Display` ("Genasi
  Racial Power", "Warforged Juggernaut Attack 11"; 39 records for the five
  renamed races) is never shown to a player: it is an internal specific
  (`internalSpecificNames`, excluded from card bodies), read only to class
  a classless power as "Racial" (`powerClassBlock`) and to group powers in
  the builder table (`builder-ui.ts`). The legacy power card printed it;
  ours does not.
- **`campaign build --against` reports prerequisite renames.** The report
  gains `prerequisiteRenames` (`renamedLines` and `unchanged`: each
  displayed line that keeps an old name because swapping it is not safe,
  from rules-engine `prerequisiteDisplayLines(...).diagnostics` over the
  patched records) and warns on each unchanged line
  (`apps/content-tool/src/campaign-command.ts`).

"Primordial language" (Rimetongue Caller, Summon Rimefire Brute) still
reads "Primordial language": the stock Primordial record keeps the name
itself (restricted, not offered), and a record's own name wins over
another's alias, so the clause names it and no alias is swapped; the
requirement is still met by any of the six elemental tongues.

Verification: `campaign build --against tmp/content/full-local.4ecp`:
valid, all 90 field and 101 rule patches apply, 159 records restricted
(unchanged), the only warnings the 12 Language "replaces" notices; 221
prerequisite lines show current names, 0 unchanged. Private probes over
the full pack (ignored): the language probe (62 checks: the 61 language
checks plus no rule-patch diagnostics) passes, with "fluent in Supernal"
met by Celestial (Holy Speech, Sivis Truenamer) and "Primordial language"
by Ignan, Muan, Talican and Aquan; `tmp/probe/pf/rev5.ts` (45 checks):
the five race cards carry the new names with "Also known as" the old one,
Deva and the Eberron names are unchanged, the table filter's "warforged"
finds Automaton, a Fetchling meets the shadar-kai clauses of feats and the
Abiding Reaper and Doomspeaker paragon paths (Abiding Reaper eligible at
11), lines read "11th level, fetchling", "Revenant, fetchling", "fluent in
Celestial", "Celestial background association", "Geniekin, firesoul
elemental manifestation"; Learn Celestial, Jotun and Undercommon stay
eligible; a Firesoul Geniekin meets Extra Manifestation and Wildfire
Geniekin; an Automaton meets Automaton Juggernaut; Valria (Vryloka, now
Dhampir) and the 8 Deva saves load with the same issues as on revision 4;
the deity probe (28 checks) passes. A composed revision 4 vs 5 diff
changes only the intended names, aliases and CountsAsLanguage grants.
`campaign-command.test.ts`; `pnpm test`, `pnpm typecheck`, lint, prettier
and `scripts/check.sh` with `FOURECB_SKIP_PRINT_CHECK=1`.

## Campaign rule patches (2026-11-06)

Campaign follow-up (D116 amendment, owner-approved). A campaign's `patches`
may hold rule patches, `{id, rule}`: one operation on a stock record's rule
elements. `set` attributes, `replaceId` (a whole ID token in attribute
values), `replaceWith` an element in place and `remove` each take a `match`
(element name plus attribute values, ignoring case) and a `count` (default
one) as the drift guard; `add` inserts elements, appended or `before` /
`after` one anchor element, and applies only while none is present.
Positions matter: the evaluator keys a granted element's occurrence by its
rule's ordinal (`<parent>:grant:<ordinal>`, and a saved grant holds its
slot) and a select's choices by the select's ordinal, so a patch replacing
a copy that characters were built on must keep the copy's order. Field
patches gain `"prerequisites"`. content-pack `campaign.ts`:
`CampaignRulePatch`, `CampaignRuleOperation`, `campaignRulePatches`,
`runCampaignRulePatches`, `campaignRulePatchOutcomes`,
`applyCampaignRulePatches`, `describeCampaignRuleOperation`;
`composeCampaignProfile` applies field patches, then rule patches (a
record's in authored order), then resolves restrictions; a patch that does
not apply (target missing, no match, a different match count, an `add`
element already present, an anchor matching no element or several) leaves
the server's rules with a `campaign.rule-patch-not-applied` warning. Rule
ordinals are renumbered to positions. Composition already drops stored
`_Prerequisite IR` from multi-layer packs (every campaign profile), so
patched prerequisites are parsed against the composed records. The format
is version 3; version-1 and version-2 documents load unchanged with their
digests (a recorded version-2 digest is a test golden), and version 2
cannot carry rule patches or "prerequisites". `content-tool campaign build`
reads rule patches from `campaign.json` (strict keys and types),
`--against` lists each under `rulePatches` with `operation`, status
(`applies`, `target-missing`, `no-match`, `ambiguous`, `present`) and the
`matched` elements as XML, and warns on each that would not apply;
`campaign inspect` prints `rulePatches`. Legacy export drops them; legacy
import creates none. The invite page summary adds "Changed rules: N rules".
The synthetic fixture campaign has one rule patch (the Cliffkin's Speed
statadd +6 → +5), and `scripts/check.sh` asserts its `--against` entry and
the inspect counts.

Pathfinder coverage (converted in revision 5, above): 82 house-rule records replace a
stock ID. 70 (19 race Grants, 7 races, 7 familiars, 6 feats, 21 class
features including the Moteborn options and Scholar, 3 items, 6 Shifter
backgrounds, Learn Primordial) change only rules, names, Languages and
prerequisites; a prototype conversion against `tmp/content/full-local.4ecp`
turned them into 9 field and 124 rule patches whose composed records equal
the copies' exactly (fields, rules and rule ordinals; with unanchored adds,
Scholar L10, the Ioun Stone of Perfect Language and the Helm of Languages
differed in grant order), with no diagnostics and the same restricted IDs.
The 12 Language copies stay full copies: the `Language: campaign-only` type
rule restricts every stock Language record the house rules don't supply
(Giant, Deep Speech and Supernal also change their description prose;
Abyssal and Supernal their categories, the only category edits, so none
were added).

Verification: synthetic `campaign.test.ts` (each operation, order and
whole-token matching, anchored adds, no-match / ambiguous / present /
missing target keep the server's rules with a diagnostic, declared count,
overlay target and invalid operations refused, digest and canonical
`count`, version 2 golden), `campaign-command.test.ts` (manifest parsing,
`--against` report), `imported-campaign.test.ts` (export unaffected),
`CampaignJoinPage.test.tsx`; `pnpm test`, `pnpm typecheck`, lint, prettier
and `scripts/check.sh` with `FOURECB_SKIP_PRINT_CHECK=1`.

## Record aliases (2026-11-06)

Campaign follow-up (D116 amendment, owner-approved design). A record may
carry `aliases` ("also known as", content-domain `aliases.ts`:
`entityNames`, `renamedEntity`, `parseAlsoKnownAs`, `entityAliasErrors`),
in the entity and the pack digest only when present, validated by
content-pack (1-32 trimmed names of at most 120 characters, no repeats of
each other or the name). Sources: a campaign `name` patch keeps the stock
name as an alias (`applyCampaignPatches`), and an authored "Also Known As"
specific is consumed into `aliases` by the legacy-wotc D20Rules parser at
pack build (content-tool build, campaign build, browser house-rule
parsing); the legacy house-rule XML keeps the field verbatim for export.
Lookups: the prerequisite name index, owned/definition tokens, Domain map
and evaluation-time name clauses (`prerequisites.ts` `namedAs`,
`entityTokens`) and the evaluator's `RulesIndex` (`find`,
`categoryValues`, `categoryAliases`; real names win over aliases) read
every name through `entityNames`. The stored `_Prerequisite IR` stamp
hashes a record's aliases with its ID only when present (stock stamps
unchanged, no IR version bump); evaluation cache v122. UI: the reference
card (`EntityCardBody`, `StructuredEntityBody`) shows "Also known as: …"
first; the builder tables' filter, the Shop search and the query-engine
full-text index match aliases; profile-migration fingerprints compare
them. The synthetic campaign renames the Cliffkin "Crag Folk" and gives
the Tide Mother an "Also Known As" (Sea Mother), and `scripts/check.sh`
asserts both patches apply and the alias is in the built campaign. The
Pathfinder campaign uses them from revision 5 (above). Verification: synthetic
`aliases` tests in `prerequisites.test.ts` (Deva race untyped, typed and
"Race Deva" for feat and paragon-path owners; "fluent in Supernal" through
an aliased Celestial without CountsAsLanguage; "Primordial language" with
a restricted Primordial and an aliased elemental tongue; worship),
`rules-index.test.ts`, `campaign.test.ts`, content-pack `index.test.ts`,
`parser.test.ts`, query-engine `index.test.ts`, `EntityCard.test.ts`,
`StructuredEntityBody.test.ts`, `campaign-command.test.ts`; every
prerequisite of the full and stock packs internalizes byte-identically
before and after (11,265 and 7,166 records); `pnpm parity:baseline`
unchanged; `pnpm test`, `pnpm typecheck`, lint, prettier and
`scripts/check.sh` with `FOURECB_SKIP_PRINT_CHECK=1`.

## Prerequisite lines name renamed records (2026-11-06)

D116 aliases amendment (owner decision). `rules-engine`
`prerequisite-display.ts` (`prerequisiteDisplayLines`, per content set via
`contentCache`) swaps an old name in the displayed prerequisite line for
the renamed record's current name where the internalized rule text
resolves it (`prerequisiteReferences` in `prerequisites.ts`), keeping the
authored print line's wording, masking clauses that name other records,
and swapping none of a name (with a `PrerequisiteRenameDiagnostic`) when
the line names it more often than resolved clauses do. The evaluator
attaches the result as `EvaluatedCharacter.prerequisiteLines` (cache
v123); `displayPrerequisites(entity, lines)` reads it for the builder
reference cards (`EntityPrerequisites`, met-through filter on the
substituted line) and the sheet's feature prerequisites and cards. The
diagnostics are available from `prerequisiteDisplayLines(...).diagnostics`;
`campaign build --against` lists them from revision 5 (above). Content
correction (`93-prerequisites.part`): the Flailing Gauntlet's
Traveler's Unpredictable Power gets Self-Forged's rule form "!Warforged,
artificer" (was unverified) and keeps its wording as its print line.
Verification: `prerequisite-display.test.ts` (authored print line,
reworded line, substring clauses, other records' names and unresolved
clauses untouched, more occurrences than clauses, kept stock name, built
once and carried by the evaluation, stock content unchanged),
`CandidateDetail.test.ts` (renamed line and met-through filter),
sheet-model `prerequisite-lines.test.ts`; private: the Pathfinder
profile over the rebuilt full pack with a temporary local rename of
Shadar-kai, Genasi, Warforged, Deva, Revenant, Deva Heritage and the
Primordial and Supernal records changes 372 lines with no diagnostics
(e.g. "11th level, shadar-kai" → "11th level, fetchling", "Wis 13, deva
or Deva Heritage" → "Wis 13, aasimar or Aasimar Heritage", "Wizard,
Primordial language" → "Wizard, Ignan language"; "Warforged Juggernaut"
and "warforged resolve racial power" untouched) in about 0.3 s once, and
none on the full pack; the rebuilt Flailing Gauntlet internalizes to a
negated Warforged element and the artificer class; `pnpm parity:baseline`
unchanged; `pnpm test`, `pnpm typecheck`, lint, prettier.

## Pathfinder campaign languages (2026-11-06)

Campaign content (D116 and its CountsAsLanguage and field-patch
amendments; owner decisions of 2026-11-06). The Pathfinder campaign
(revision 4) restricts every stock Language (`"Language": "campaign-only"`)
and supplies the 24 Pathfinder languages in
`content/campaigns/pathfinder/house-rules.xml`. The 11 common ones (Common,
Draconic, Dwarven, Elven, Sylvan, Gnomish, Goblin, Halfling, Jotun, Orcish,
Undercommon) carry the Starting category, so every unfiltered "choice of
one other" offers exactly them; the 13 uncommon ones (Aklo, Abyssal,
Infernal, Celestial, Gnoll, Necril, Terran, Ignan, Auran, Aquan,
Shadowtongue, Muan, Talican) appear only where a race or feature names
them. Nine keep a stock ID (Common, Draconic, Dwarven, Elven, Goblin,
Abyssal, and Celestial, Jotun and Undercommon in place of Supernal, Giant
and Deep Speech), so existing grants, picks and ID prerequisites reach
them; Abyssal and Celestial drop the stock "2nd level" prerequisite with the
Starting category, so a Tiefling or Deva can take them at 1st level. The
other 15 are new `ID_4ECB_PF_LANGUAGE_*` records, and All, Secret Language
and The language of the mind are unchanged copies. Celestial grants a
"Supernal" CountsAsLanguage and the six elemental tongues a "Primordial"
one, so "fluent in Supernal" (Holy Speech, met through Celestial) and
"Primordial language" (Rimetongue Caller) still resolve. 70 stock records
whose language grants or choices change are full copies with only that
change (19 race Grants records, 7 Race records, 7 familiars, 6 feats, 21
class features, 3 items, Learn Primordial and 6 Shifter backgrounds): for
example Genasi's single race-level choice of Aquan, Auran, Ignan or Terran,
the uncommon additions to the Tiefling, Deva, Shadar-kai, Shade, Revenant
and Vryloka picks, the elemental themes' tongues, Moteborn's options
("an elemental tongue" in place of Primordial, Jotun renamed), and Scholar
L10, the Ioun Stone of Perfect Language and the Helm of Languages granting
all 24. A restricted language's grantor is swapped, never restricted: the
five Forgotten Realms Shifter backgrounds and the Thri-Kreen race give a
choice of one common language instead; only the 11 "Learn <restricted
language>" background choices are restricted by ID. 23 field patches change
the Languages line of 20 races and the names Learn Celestial, Learn Jotun
and Learn Undercommon. A save with a Primordial free pick shows it as "not
used in this campaign" (accepted, decision 15). Revision 5 (above)
replaced the 70 copies with patches and the CountsAsLanguage records with
aliases.

Verification: `content-tool campaign build --against
tmp/content/full-local.4ecp`: valid, 0 errors, all 23 patches apply, 159
records restricted (135 deities, 13 languages, 11 Learn choices; no race or
background), the only warnings the 82 expected "replaces" notices. A
private probe composing the campaign over the full pack (61 checks, all
pass) evaluates races and features: Human's pick offers exactly the 11
common languages; Dwarf, Orc, Gnome, Githyanki, Duergar, Svirfneblin, Drow
and others know their Pathfinder languages; Genasi has one choice of the
four tongues and Extra Manifestation adds none; the uncommon race picks;
Deva with Celestial meets Holy Speech (met through Celestial); Firecrafter's
Ignan, Muan and Talican meet "Primordial language"; Thri-Kreen and the
Shifter backgrounds are offered and give a common-language choice; the
restricted Learn options are not offered; the Moteborn options in five
language states; the patched race lines; Azreille's Primordial pick is
campaign-restricted; the language items and Scholar L10 grant all 24. A
round-trip parse of the house rules confirms every copied record matches
the stock record except its intended change. `pnpm test`, prettier.

## Campaign field patches (2026-11-06)

Campaign follow-up (D116 amendment). A campaign document carries `patches`
(`{id, field, expect, value}`; field "name" or a specific's name) that
change one field of a server record without copying it. content-pack
`campaign.ts`: `CampaignPatch`, `campaignPatches`, `campaignPatchOutcomes`,
`applyCampaignPatches`; `composeCampaignProfile` applies them after
layering (via `composeContentPacks`'s internal campaign-layer hook) and
before restrictions resolve, leaving a record at the server's value with a
`campaign.patch-not-applied` warning diagnostic when its target is missing
or its value is no longer `expect`. A patch on a house-rule record, a
duplicate, a no-op, a `_` field or an over-limit patch is a build and
validation error. The format is version 2 (always `patches`, in the
digest); version-1 documents still decode as having none with their
original digests (a recorded version-1 digest is a test golden).
`content-tool campaign build` reads `patches` from `campaign.json`;
`--against` lists every patch's status (`applies`, `target-missing`,
`field-missing`, `field-ambiguous`, `stock-differs` with `current`) and
warns on each that would not apply; `campaign inspect` prints the version
and patch count. Legacy export drops patches; legacy import creates none.
The invite page summary shows "Changed fields: N fields". The synthetic
fixture campaign patches the Cliffkin's Short Description, and
`scripts/check.sh` asserts every patch applies against the synthetic pack.
The Pathfinder campaign's race Languages and "Learn <language>" patches
were authored with its languages (above). Verification: synthetic
`campaign.test.ts` (applies, expect mismatch, missing target and field,
overlay target refused, digest, limits, version 1), `campaign-command.test.ts`
(manifest parsing, drift report), `imported-campaign.test.ts` (export
unaffected, import creates none), `CampaignJoinPage.test.tsx`; `pnpm test`,
`pnpm typecheck`, lint, prettier and `scripts/check.sh` with
`FOURECB_SKIP_PRINT_CHECK=1`.

## CountsAsLanguage and counts-as stand-ins (2026-11-06)

Campaign follow-up (D116 amendment; owner: "General engine rule").
`COUNTS_AS_ALTERNATES` (rules-engine `prerequisites.ts`) gains
`language: "CountsAsLanguage"`, and a typed requirement whose name no record
of its type carries now reads that type's same-named counts-as records
(`countsAsStandIns`, for every type in the table: class, class feature,
race, deity, language; negated requirements take none). The five stock
language prerequisites parse as typed Language elements: Holy Speech, Sivis
Truenamer and Traveler's Unpredictable Power (Utterance of Domination)
through the `fluent in ` → Language prefix (`typedElement`), Rimetongue
Caller and Traveler's Unpredictable Power (Summon Rimefire Brute) as the
`<name> <type>` token "Primordial language". Both paths now fall back to
the stand-ins, so a campaign that renames Supernal to "Celestial" keeps
"fluent in Supernal" met through Celestial's CountsAsLanguage, and the
builder says "met through Celestial". `COUNTS_AS_ALTERNATE_TYPES` is
exported so `audit:coverage` accepts a registry entry for a counts-as type
the pack lacks (CountsAsLanguage comes only from campaigns);
`content-type-coverage.ts` lists CountsAsLanguage as internal. Evaluation
cache v121. `_Prerequisite IR` is unchanged (no version bump): every
prerequisite of the full and stock packs internalizes byte-identically
before and after. Verification: synthetic `prerequisites.test.ts` (renamed
and kept Supernal, no grant, "Primordial language" through an elemental
tongue, met-through IDs, negation, a deity stand-in, no cross-type
stand-in) and `prerequisite-met-through.test.ts` (names Celestial);
`pnpm test`, `pnpm typecheck`, lint, prettier, `pnpm audit:coverage`, and
`pnpm parity:baseline` with no new mismatches.

## One issue for a pick outside the allowed sources (2026-11-06)

Campaign follow-up (D116). A pick whose source the character isn't entitled
to raised both `occurrence.source-unentitled` and `choice.ineligible`
(reason `source-unentitled`), so the player saw two errors for it, as a
campaign-restricted pick did before `e0d89803`. The evaluator now drops
every `PERMISSION_REASONS` reason (source-unentitled, campaign-restricted;
exported from `rules-engine`) before deciding on `choice.ineligible` and
from its message: the pick's occurrence diagnostic speaks for it, and a
rules reason (category, owned, …) still raises the error, naming only the
rules reasons (cache v120). `builder-diagnostics.ts` follows the same rule:
`selectedIneligibleIssues` drops the permission reasons for any occurrence
with its own permission diagnostic, instead of a campaign-only filter and a
blanket skip of source-unentitled occurrences, so a pick outside the sources
is exactly one error with a Review target on its choice. Tests:
`evaluator.test.ts` ("reports a pick ineligible only by source once") and
`builder-diagnostics.test.ts` ("lists a pick outside the allowed sources
once").

Evaluation timing after `dd70d3cb` (prerequisite met-through): full
`evaluateCharacter` on `full-local.4ecp`, best of 6 warm runs, `a6c87530`
vs `dd70d3cb` — Alysa Redfield (hybrid) 4558 vs 4423 ms, KrizDevvon15 10715
vs 10479 ms, Natan 12 6421 vs 6393 ms, the Pathfinder Torag probe (irina at
6th, campaign profile) 2090 vs 2185 ms: within run-to-run noise (<5%), so no
change. Script: ignored `tmp/probe/timing/time.ts`.

Verification: `pnpm typecheck`, `pnpm test`, eslint/prettier on the changed
files, `pnpm parity:baseline` (no new mismatches).

## Full-width choice tables beside a shared detail pane (2026-11-06)

Owner report: the Details tab's Deity table filled only about a third of
its section. Cause (since the Details redesign, d95e252d): a choice
editor's `.choice-selection-layout` is a fields-beside-card grid
(`minmax(15rem, 0.6fr) minmax(20rem, 1fr)`); where a shared pane shows
the inspected option (`CandidateInspectionScope`: Build, Details,
Retraining) the editor drops its own card but kept both columns, so its
fields sat in the narrow first one. Only the Build tab
(`.level-choice-workspace`) and Details' button choices
(`.character-detail-choice`) overrode it; Details' table choices (Deity)
and the Retraining dialog's tables did not. `ChoiceEditor` and the
replacement editor now build their class with
`choiceSelectionLayoutClass` (`ChoiceEditors.tsx`), adding
`is-detail-shared` whenever the detail is shown elsewhere, styled as one
full-width column (`12-choice-details.css`; compact editors keep their
32rem cap); the Details-only override is gone. `ItemChoicePicker` always
renders its own card and keeps two columns. Verification:
`choice-selection-layout-style.test.ts`; measured in headless Chromium
(table scroll width 418 px of a 1136 px section before, the 58rem
`.choice-editor-fields` cap after, as on the Build tab).

## Deity table Domains column; search by counts-as names (2026-11-06)

The Deity table gains a Domains column between Alignment and Description
(D042 amendment): the deity's domain names from sheet-model
`deityDomainsText`, cached per entity map and record (`deityTableDomains`,
`builder-ui.ts`), sortable. It is optional (`selection-col-optional`): a
container query on the Deity table (`candidate-table`,
`11-selection-tables.css`) collapses it to no width with its contents
hidden below 40rem of table width, so it follows the detail pane and
sidebar drawer at any zoom; its cells stay in the table, so the pantheon
bands and empty row span four columns at every width
(`candidateTableColumnCount`). Search: content-domain `countsAsRecords` /
`countsAsSearchNames` read the CountsAs* records an option's grant rules
name (any CountsAs* type, by ID, cached per entity map); every choice
table's filter, the Shop's search and query-engine full text match those
names, so "Moradin" finds Torag and a race or language is found by what it
counts as. Search only: `entityNames` is unchanged, so rules keep D116's
counts-as semantics (sheet-model `deityCountsAs` now reads the same
helper). The table filter already matched visible column text, so domain
names are searchable with the column. Verification: synthetic
`CandidateSelectionTable.deity-domains.test.tsx` (columns, colspan at every
width, Moradin → Torag, counts-as race and language, domain search),
`CandidateSelectionTable.deity-domains.style.test.ts` (container query,
collapse not removal, no media query), `counts-as.test.ts`, a query-engine
counts-as case and a rules-engine check that "must worship Moradin" is still
met through Torag; focused tests, touched-package typechecks, lint and
format pass; `parity:baseline` on two samples unchanged. The full test run
and `pnpm typecheck` currently fail only in content-pack/content-tool from
another change's uncommitted campaign work. Owner visual check pending
(visual-review checklist pass 24).

## Deity table bands by pantheon (2026-11-06)

The builder's Deity table bands its rows by an authored `Pantheon`
specific (D042 amendment), reusing the choice-table shell's feat/power
type-section bands (`selection-type-row table-section-row`, the
Inventory's and Shop's band). Deity bands all start open; a band with no
visible row under the filter is not drawn; under a campaign the restricted
stock deities appear in their bands only under Show all. Band order is the
content's authored order (D042 band-order amendment): each band at its
earliest record's provenance `sourceOrdinal`, bands with a pickable deity
before all-campaign-restricted ones, then larger source first between
sources; positions cached per entity map, the order per offered-band set
(`deityTableGroup`, `deityOfferedBands`, `builder-ui.ts`); deities
without one share a final "Other" band. Composition's ID sort had put
Pathfinder r9 in Inner Sea, Other, Dwarven, Archdevils, Eldest, Elven
order; it now reads Inner Sea major deities 19, Other deities 28, Elven 3,
Dwarven 10, Eldest 9, Archdevils 8, then under Show all the restricted
Core 20, Forgotten Realms 85, Eberron 24, Dragon Magazine 6 (r9 composed
over the full pack; the full pack alone: Core, Forgotten Realms, Eberron,
Dragon Magazine). The deity card shows "Pantheon" after Alignment (since
2026-11-06 in its subheader, "Alignment · Pantheon"). Stock content: `content/corrections/9I-deity-pantheons.part`
(generated from the pack) gives all 135 stock deities a Pantheon: Core 20,
Forgotten Realms 85, Eberron 24, Dragon Magazine 6 (none missing on the
rebuilt full pack). Pathfinder campaign revision 3: Inner Sea major deities
20, Other deities 28, Elven 3, Dwarven 9, Eldest 1, Archdevils 1, in that
band order (`tmp/campaigns/pathfinder.4ecc` rebuilt against the full pack, 0
warnings; not advertised). Verification: synthetic
`CandidateSelectionTable.deity-bands.test.tsx` (grouping, order, fallback
band, collapse, filtering across bands, Show all under a campaign, card
field); `pnpm test`, typecheck, lint and format:check pass;
`parity:baseline` shows no new mismatches. Owner visual check pending.

## Campaign slice complete (2026-11-06)

D116 is implemented and the roadmap's Campaign slice (M8, pulled ahead of
M9) is done. A DM builds a campaign (`.4ecc`: house-rule overlay plus ID and
type restrictions) with `content-tool campaign build`, shares the file or
hosts it beside the private packs (`advertise-campaign`, invite link
`#/campaigns/join/<id>`); players add it in Settings → Campaigns or from the
invite page and put characters in it from Details, "New character in
<campaign>" or a legacy save's campaign block. A campaign character's
content is the active content plus the campaign layer, composed in the
content worker; restricted choices and items are offered only under Show
all, unselectable, and an existing restricted pick or holding is a
house-rule issue; new server or campaign revisions arrive through the
content-update issue. Legacy `.dnd4e` export writes the campaign as a
`D20CampaignSetting`. The Pathfinder campaign source
(`content/campaigns/pathfinder/`) is the first real campaign. The per-step
entries below, from "Deity equivalents: CountsAsDeity" up to "Campaigns in
legacy .dnd4e export and import", record each step's code and verification.
The owner's walk-through is the Campaigns pass of
`docs/visual-review-checklist.md`.

Verification: `nix develop --command bash scripts/check.sh` and
`pnpm parity:baseline` (results in this entry's commit message).

Follow-ups (also in the roadmap's Campaign slice): an owner skim of eight
Pathfinder deity descriptions. (The possible double report of
source-unentitled picks was real and is fixed: "One issue for a pick outside
the allowed sources".) Owner action outside the
repo: homenet `apps/4ecb/pack.yml` must copy and keep
`private-packs/campaigns/`.

## Garbage collection of profile packs and campaign revisions (2026-11-06)

Campaign follow-up (D116, D004). Every composed profile (origin "profile":
`profile:<id>:<hash>` and `profile:campaign:<id>:<hash>`, 60–75 MB each on
the full corpus) used to stay in IndexedDB forever, one more per server
revision × campaign revision, and old campaign revisions piled up beside
them. New browser-storage `content-collection.ts`,
`collectUnusedContent(databaseName?, {now, graceMs})`, the single entry
point: candidates are origin-"profile" packs and campaign revisions older
than their campaign's newest; it keeps the active pack and profile, every
character's bound pack and campaign revision (trash and pending
`characterMigrations` journals included) and each campaign's current
target pack (active base layers + newest revision: kept as a cache, the
pack the next update or join dialog composes); server and personal packs
and each campaign's newest revision are never candidates. Concurrency rule:
a candidate is removed only when it was already unreferenced on an earlier
run at least 24 hours before (`CONTENT_COLLECTION_GRACE_MS`; first
sightings in the `settings` row `content-collection-marks`, cleared when
the candidate is referenced again), which covers a pack another tab or an
open dialog composed but hasn't bound; references are read and removals
made in one readwrite transaction. Web: `apps/web/src/content-collection.ts`
`scheduleContentCollection()` (2 s debounce, single-flight, quiet failures)
runs after load, in `refreshAfterContentChange` (Settings switch, D004
follow), on `CAMPAIGNS_CHANGED_EVENT` (install, remove, join-page add,
legacy-save create) and after the content-update dialog applies. Stale
evaluation-cache entries for removed packs are left to that cache's own
bound. Verification: `content-collection.test.ts` (4, fake-indexeddb:
referenced packs kept incl. trash, journal and active pack alone;
unreferenced profile packs and old unbound campaign revisions removed only
past the grace period; server/personal packs and the newest revision kept;
a referenced-in-between candidate restarts its grace; a second run is a
no-op); `pnpm test`, `pnpm typecheck`, lint, prettier.

## Prerequisites met through counts-as alternates (2026-11-06)

Campaign follow-up (D116). A prerequisite met only through a counts-as
alternate says what met it: the option's card reads "Prerequisite: Must
worship Moradin — met through Torag". `prerequisiteAlternates` (rules-engine
`prerequisites.ts`) returns the owned alternates (any `CountsAs*` type:
CountsAsClass, CountsAsRace, CountsAsFeature, CountsAsPact, CountsAsDeity) a
satisfied prerequisite relies on, for `element`, `class` and `worship`
clauses; a clause an owned record meets directly, or an "any" group one
child meets directly, needs none, and negated clauses take none. Clause
results carry them as `alternateIds`. The evaluator names the granting
element from the alternate occurrence's parent, past internal `Grants`
records (the deity, the hybrid class, a multiclass feat) on `CandidateDecision.prerequisiteMetThrough`, computed only for
satisfied candidates when the scope owns an alternate and cached with the
candidate's status. `CandidateDetail.tsx` resolves the names through the
cached reference index and `EntityPrerequisites` (`EntityCard.tsx`,
also under `StructuredEntityBody`) appends "— met through <names>". The
other direction: a deity's card lists what it counts as after its domains
("Counts as: The Raven Queen, Kelemvor", now a subheader line,
`DeitySubheader.tsx` over sheet-model
`deityCountsAs`, the CountsAsDeity records its rules grant, resolved by ID),
only when it has any. Same-name equivalents are left out on both sides
(owner, 2026-11-06): a deity counting as one of its own name (the campaign's
Asmodeus) shows no "Counts as" for it, and a granter the prerequisite line
already names as whole words adds no "met through". Evaluation cache bumped
to v119; no stored IR changed.
Verification: synthetic `prerequisites.test.ts`,
`prerequisite-met-through.test.ts` (Torag → Moradin feat, a Warlord feat
through a hybrid class's CountsAsClass, nothing for a direct or unmet one),
`deity-reference.test.ts` and `CandidateDetail.test.ts`; `pnpm vitest run
packages apps`, typecheck, lint and prettier pass; `parity:baseline` shows
no new mismatches. Private: on the Pathfinder campaign over the full pack,
Pharasma's card reads "The Raven Queen, Kelemvor" (Torag "Moradin, Onatar")
and a Torag character's Moradin and Onatar feats are met through Torag;
the hybrid samples (Alysa Redfield, DV, Sylestine) show 54–79 candidates
met through their hybrid classes and hybrid class features.

## Content profile activation in the content worker (2026-11-06)

Campaign follow-up. Switching the active content (Settings' content table,
"Switching content…") and the startup move to newly advertised server
content (D004) no longer compose on the page. `profile-activation.ts`
(`activateContentProfile`, `followAdvertisedContent`) looks up a stored
profile pack (`ContentPackRepository.storedProfile`, manifests only) and
otherwise sends a `materialize-profile` request to the content worker
(`composeProfileInWorker`, the same client as the campaign compose), which
runs `materializeProfile` (compose, validate, encode, store, without
activating); the page then writes the active-profile setting
(`setActiveProfile`, which refuses a pack that isn't stored).
`activateProfile` is gone. App startup still awaits the follow before
refreshing, so screens open on the new content as before; Settings keeps its
progress line and error toast. Measured in Node (fake-indexeddb) on
`tmp/content/full-local.4ecp`: materializing about 3.3 s (now in the
worker); the stored lookup and the activation about 2 ms each on the page.
Verification: `pack-repository.test.ts`, `content-worker-client.test.ts`,
`profile-activation.test.ts`, `SettingsPage.content-switch.test.tsx`;
`pnpm test`, `pnpm typecheck`, `pnpm lint`.

## Campaigns in legacy .dnd4e export and import (2026-11-06)

D116 step 10. Export (`character-export.ts` `legacyCampaignSetting`): a
campaign character's `.dnd4e` gets `campaignSetting` = the campaign's name,
the bound pack's `campaign.restrictedIds` (type rules expanded) and the
installed document's `legacyHouseRulesXml` (CountsAsDeity included, no
confirmation, owner decision); outside a campaign, or when the bound document
isn't installed, the save's own setting is preserved byte for byte. Import
(`CharacterLibraryPage.tsx`): after the import, `campaignOfferForSave`
(`imported-campaign.ts`) reads `readCampaignSetting` (now also
`houseRuleIds`); an empty setting reads no campaigns or content. A matching
installed campaign (same resolved restricted IDs over the active content and
same house-rule IDs, any revision) offers "Put in <campaign>"; otherwise
"Create campaign <name>" builds revision 1 in the browser
(`campaign-from-setting.ts`, its own lazily loaded chunk with the legacy
rules parser; `parseHouseRules`/`houseRulesChildrenXml`/`houseRulesDocument`
moved from content-tool to `legacy-wotc`), installs it and dispatches
`CAMPAIGNS_CHANGED_EVENT`. Both go on to `ContentUpdateDialog` with
`campaignChangeTarget` (`ImportedCampaignDialog.tsx`, Cancel keeps the
character outside). Verification: `imported-campaign.test.ts` (expanded IDs
and house-rule XML in the export, preservation cases, empty setting reads
nothing, join incl. older revision and case/order, create on differing
restrictions or house rules, created campaign validates and then matches, ID
derivation, parser kept out of static imports, dialog labels),
`campaign-setting.test.ts`, `campaign-command.test.ts`; `pnpm build` emits
`campaign-from-setting-*.js` (47 kB) holding the parser; `pnpm test`,
typecheck, lint, format:check. Private (`tmp/probe/pf/export-roundtrip.ts`): a
Torag Irina on the Pathfinder campaign exports 135 restricted IDs and 113
house-rule records, passes the re-import check, and re-imports offering to join
Pathfinder; with no campaign installed it offers create, which builds a valid
campaign (12 ms) the save then matches.

## Joining a campaign and choosing a character's campaign (2026-11-06)

D116 step 9. Route `#/campaigns/join/<campaignId>` (`routes.ts`
`campaignJoinHash`, also used by the invite link; code-split
`CampaignJoinPage.tsx`, states in `campaign-join-ui.ts`): waits for the
runtime config before calling an ID unknown; a hosted campaign the browser
lacks (or has an older revision of) is fetched with
`downloadAdvertisedCampaign` (size-limited, identity and digest checked) to
show the intro (`campaignInviteIntro`), revision, house-rule record count,
each type rule ("<plural type>: Fully replaces the originals") and one
"Removed" line: the base records the type and ID rules take away, by type
(content-pack `campaignRemovedRecordCounts`, counted over
`activeBaseLayers` in the content worker's `campaign-removed-records`
request, "Counting…" meanwhile, left out with no active content or a failed
count; plural type names in `campaign-join-ui.ts`), then Join campaign
installs it ("Joined <name>.") and dispatches `CAMPAIGNS_CHANGED_EVENT`; Cancel returns to the
library; a failed fetch offers Try again. An installed campaign offers "New
character in <name>" (`create-character.ts` `startNewCharacter`, shared with
the library's New character: the campaign target is materialized, busy label
"Creating character…"). An unknown ID explains itself and links back and to
Settings → Campaigns. Details has an always-present Campaign select
(`CharacterCampaignField.tsx`: None + installed campaigns, the character's
missing campaign shown disabled, an empty-state hint linking to Settings);
choosing opens `ContentUpdateDialog` with `campaignChangeTarget(...)` from
`CharacterEditorPage.tsx`, and the controlled select changes only after the
move is applied. `runtime-content.ts`: a malformed campaign entry now drops
only itself (a duplicated ID drops each copy; a non-list or over-64 value the
list), never the content packs; drops are listed in `campaignProblems` and
logged by `App.tsx`. Verification: `routes.test.ts`,
`runtime-content.test.ts`, `CampaignJoinPage.test.tsx`,
`create-character.test.ts`, `CharacterCampaignField.test.tsx`,
`builder-header-integration.test.ts`; `pnpm test`, typecheck, lint,
format:check.

## Settings → Campaigns and hosted revisions (2026-11-06)

D116 step 8 (`68af49fc`). `CampaignSettings.tsx` (Settings, after Game
content; rules in `campaign-settings-ui.ts`): a Name/Revision/Characters
table over `CampaignRepository.list()` (newest installed revision per
campaign) and library metadata `campaignId` (metadata v3, rebuilt lazily);
the empty state is a row inside the table; Import campaign… is always
present (`.4ecc`, `installEncoded`, errors as toasts); per-row Export /
Copy invite link (`#/campaigns/join/<id>`, enabled whenever the runtime
config hosts any revision of that campaign) / Remove (disabled while any
character, trash included, belongs to it) buttons in the content packs
table's `content-row-actions` pattern, a disabled one `aria-disabled` with
its reason as the title (owner follow-up, 2026-11-06: buttons replaced the
first version's right-click menu).
`runtime-content.ts` parses `campaigns` (same-origin, at most 64, one per
campaign); `App.tsx`'s background `refreshInstalledCampaigns` installs only
newer revisions of installed campaigns (identity and digest checked before
install, quiet on failure, retried next load) and dispatches
`CAMPAIGNS_CHANGED_EVENT`. The dev server's deploy/ middleware
(`dev-deploy-path.ts`, used by `vite.config.ts`) serves
`/private-packs/` subpaths such as `campaigns/<file>.4ecc` (it used to keep
only the basename, so hosted campaigns 404ed in dev), rejecting traversal,
encoded separators and malformed escapes with a 404; the image's nginx
`alias` already served the subdirectory. Verification:
`runtime-content.test.ts`, `CampaignSettings.test.tsx`,
`dev-deploy-path.test.ts`, `character-repository.test.ts`; a real dev-server
`curl` of `/private-packs/campaigns/pathfinder-0ca4afd36ef9.4ecc` (200,
identical bytes); `pnpm test`, typecheck, lint, format:check.

## Per-character content target (2026-11-06)

D116 step 7. New `apps/web/src/campaign-profile.ts`: `contentTarget(binding,
{manifest, profile}, campaigns)` gives a character outside a campaign the
active content (unchanged behavior) and a campaign character the active
profile's layers (or the active pack alone) plus its campaign's newest
installed revision; `bindingMatchesTarget` compares by identity, without
composing; `materialize()` composes (or reuses) the campaign profile through
`ContentPackRepository.materializeCampaignProfile` and returns the pack ID
and binding. `campaignChangeTarget(campaign | undefined, active)` is the
target for moving a character into or out of a campaign (step 9's Details
select uses it with the same dialog); `contentTargetMove` tells joining,
leaving and updating apart for the dialog's wording. `content-update.ts`:
`needsContentUpdate(binding, target)`; `activeProfileBinding` moved to
`campaign-profile.ts` (re-exported). `ContentUpdateDialog.tsx` takes a
target, materializes it when it opens ("Preparing <campaign>"), and lists
"Not used in <campaign>" from the new
`ProfileMigrationPreview.restrictedSelections` (rules-engine: the
campaign-restricted picks and holdings the target reports and the source
did not, named from the target content). `CharacterEditorPage.tsx` reads the
character's campaign revisions (re-read on the window event
`CAMPAIGNS_CHANGED_EVENT`, for step 8 to dispatch after installs) and raises
the update issue against the target. A campaign with no installed revision
leaves the character on its pinned pack silently (nothing to do that keeps
it in its campaign); with its pinned pack missing too, the not-installed
issue points to Settings. The compose never runs on the page:
`campaignProfileMaterializer` looks up the stored pack
(`ContentPackRepository.storedCampaignProfile`, manifests only) and
otherwise sends a `materialize-campaign-profile` request to the content
worker (`content.worker.ts`, the pack-import worker;
`content-worker-client.ts`), which composes, validates, encodes and stores
it; the dialog shows "Preparing <campaign>" meanwhile. Measured outside the
browser on the full local pack plus the Pathfinder campaign (38,493
records, 74.7 MB encoded): about 0.8 s decode, 0.9 s compose, 0.8 s
validate and 0.7 s encode, so roughly 3 s plus IndexedDB on first open,
then a lookup. Verification: `campaign-profile.test.ts`,
`content-update.test.tsx`, `campaign-restrictions.test.ts`,
`content-worker-client.test.ts`, `ContentUpdateDialog.prepare.test.tsx`,
`campaign-repository.test.ts`; `pnpm test`, `pnpm typecheck`.

## Pathfinder campaign source (2026-11-06)

D116 step 11. `content/campaigns/pathfinder/campaign.json` (campaignId
`pathfinder`, "Pathfinder (Inner Sea)", revision 1, restricts `Deity`
campaign-only) and `house-rules.xml`: the owner-approved table of 62
Pathfinder deities (Inner Sea major deities, other deities, and the elven,
dwarven, Eldest and archdevil entries), IDs `ID_4ECB_PF_DEITY_<NAME>`, source
"Pathfinder (Inner Sea)". Each has the stock Deity shape: `Alignment` (the
D116 9 → 5 mapping; the Pathfinder alignment is a comment on the record),
`Domains` (the mapped `ID_FMP_DOMAIN_*` IDs) with matching Domain grants, the
"!Deity of the <Domain> domain" `Prereqs` for every domain it lacks (as stock
deities carry, authored; `_Prerequisite IR` is generated at pack build and
dropped on composition, so it is not authored), and a short original
description. 51 `CountsAsDeity` records (`ID_4ECB_PF_COUNTSASDEITY_<NAME>`,
named exactly as the stock Deity, `_SupportsID` its ID) are granted by each
deity that counts as one; 14 deities count as none. The campaign does not use
the corrections pack's FR CountsAsDeity records. The XML is the source (it
was generated once from the approved table with every ID checked against the
full pack; edit it directly). No 4e equivalent: Vecna, Lolth, Oghma, Ilmater,
the Sovereign Host and the Undying Court (owner decision / no fit).

Verification (private, full pack 945c723d…): `campaign build --against
tmp/content/full-local.4ecp` → 113 records, 0 warnings, 135 stock deities
restricted. A probe (ignored `tmp/probe/pf/probe.ts`) composes the campaign
over the full pack with `composeCampaignProfile` and evaluates the
`irina at 6th` paladin with its deity swapped: the Deity choice offers
exactly the 62 Pathfinder deities and every one of the 135 stock candidates
is `campaign-restricted`; Torag meets "must worship Moradin" (Moradin's
Resolve eligible, Hammer of Moradin's clause met); Pharasma meets "must
worship the Raven Queen" (lowercase "the" and "you must worship the Raven
Queen." both match the "The Raven Queen" record; Raven Queen's Blessing
eligible) and Kelemvor; Ketephys meets Sehanine's Reversal and Moon Strike
and "must worship Selûne"; Gozreh meets "a deity of the winter domain" (Path
of Winter, Power of Winter eligible) while Torag does not; the paladin's
deity alignment check reads Lawful Good for Torag (no issue) and Unaligned
for Gozreh (house-rule issue); the save left on Ilmater gets
`occurrence.campaign-restricted` ("Ilmater is not used in this campaign.")
and `legal` false; all 62 deities grant their domains and counts-as records
with no restriction warning, and each counts-as name meets its worship
clause. The campaign is not advertised or published (owner).

## Campaign restrictions in the builder and Shop (2026-11-06)

D116 step 6. `rules.worker.ts` passes the loaded pack's
`campaign.restrictedIds` as `restrictedDefinitionIds` to evaluate,
library-summary and fill-ritual-choices, and each migration-preview side
its own pack's (`source/targetRestrictedDefinitionIds`); the main-thread
cache key (pack ID + digest) already covers it. `builder-ui.ts` labels
reason `campaign-restricted` "Not used in this campaign" (shown as the merged
label "Unavailable in this campaign", 2026-11-06); such candidates
are hidden unless Show all and never selectable (`sourceEntitled: false`).
`builder-diagnostics.ts` raises `occurrence.campaign-restricted` as a
house-rule issue on the choice (else the occurrence's holding/no target)
under key `house-rule:<occurrence>` (so a pick also saved as a house rule
lists once), and `item.campaign-restricted` as a house-rule issue on the
holding, titled with its display name; neither is a generic warning, and
`selectedIneligibleIssues` drops the campaign reason (an error only when
another reason remains). Engine fix: a restricted pick no longer also gets
`choice.ineligible` (cache v118). The Shop (no Show all) lists no
restricted record, for purchase or as a purchase's item choice:
`campaignOfferedEntities(entities, restrictedIds)` in `equipment-ui.ts`,
cached by content and restriction-list identity, feeds `shopCatalog` and the
acquisition dialog's item-choice pages; the editor keeps the bound pack's
restrictions beside its entities and passes them through
`EquipmentWorkspace`. The Inventory tab's right-click `ItemChoiceDialog`
for an owned item's choice takes the same `restrictedIds` (follow-up,
2026-11-06): `campaignItemChoicePages` (`item-choice-pages.ts`, over
`campaignRestricted` in `equipment-ui.ts`, the per-ID test
`campaignOfferedEntities` uses) drops restricted candidates (the dialog
has no Show all) except the holding's saved pick at that path, kept listed,
selected and choosable again, marked "Unavailable in this campaign", while the
picks above it are the saved ones; it is already the holding's house-rule
issue. Verification: `ShopWorkspace.test.ts`. Nothing creates campaign characters yet (steps 7–9).
Verification: `rules.worker.campaign.test.ts`, `builder-ui.test.ts`,
`builder-diagnostics.test.ts`, `equipment-ui.test.ts`,
`ShopWorkspace.test.ts`, `campaign-restrictions.test.ts`; `pnpm test`,
`pnpm typecheck`.

## Campaign membership, storage and backups (2026-11-06)

D116 step 5. character-domain: `CharacterProfileBinding.campaign?:
{campaignId, revision, contentDigest}` (`CharacterCampaignMembership`),
validated in `characterRecordBase`; `CharacterBackup<Campaign>` gains an
optional `campaigns`. browser-storage: `CampaignRepository`
(`campaign-repository.ts`: `install`, `installEncoded`, `list`,
`revisions`, `latest`, `get`, `remove`) stores documents in the
`settings` store under `campaign:<id>:<digest>` with no schema bump;
`ContentPackRepository.materializeCampaignProfile(baseLayerPackIds,
campaign)` → `CampaignProfileDefinition` (reused by its hashed ID, else
composed and stored with origin "profile"; never activated) and
`campaignProfileBinding`; full backups carry every installed campaign, a
character package its bound revision, and restore/import/keep-both verify
and install them in the same transaction (`payloadDigest` still covers
characters only). apps/web `contentProfileRevisionKey` includes the
campaign (unchanged keys without one). Nothing in the UI uses these yet
(steps 6–9). Not built: GC of materialized campaign packs; the library
metadata row does not carry the campaign (a "Characters" count per campaign
needs it or a records scan). Verification: `campaign-repository.test.ts`
(6) and 4 new `character-repository.test.ts` cases with fake-indexeddb, a
binding validation test, a migration-key test; `pnpm typecheck`, lint,
prettier and full `pnpm test`.

## Campaign authoring and hosting in content-tool (2026-11-06)

D116 step 3: `apps/content-tool/src/campaign-command.ts`.
`content-tool campaign build --manifest campaign.json --output x.4ecc
[--against PACK.4ecp]` reads `{campaignId, name, revision, houseRules,
restrict: {ids, types: {"Deity": "campaign-only"}}}` (unknown keys refused),
parses the house-rule XML with `parseD20Rules` (the `build` parser; a
rejected record or a non-RulesElement top-level element is an error), keeps
the root's children verbatim as `legacyHouseRulesXml` and writes a gzipped
`.4ecc` through content-pack `buildCampaign`/`encodeCampaign`. The overlay
stores no `_Prerequisite IR`: composition strips it from a multi-pack
profile anyway. `--against` warns only: restricted IDs the pack lacks (or
that name the campaign's own records), house rules replacing pack records,
type rules matching nothing; it reports each type rule's restricted count
and the total. `campaign inspect` decodes, verifies and summarizes a file.
`advertise-campaign FILE [--out-dir deploy]` copies it to
`private-packs/campaigns/<id>-<digest12>.4ecc` and merges
`{campaignId, name, revision, contentDigest, url}` into `campaigns` in
`runtime-config.json` (an older revision of the same campaign is replaced;
an older revision, or the same revision with other content, is refused).
`advertise` now read-modify-writes the config too: it still sets
`contentPacks` to exactly the one pack (rebuilt packs get a new packId) but
keeps `campaigns` and every other key (`runtime-config.ts`). `*.4ecc` is
ignored. Public fixture `fixtures/campaigns/synthetic/`: three invented
deities, one granting a `CountsAsDeity` "Hearthfather" (the synthetic
content has no deity, so the base deity it names is absent there), a
`Deity: campaign-only` rule and one restricted synthetic feat;
`scripts/check.sh` builds it twice (byte-identical), inspects and
advertises it. Verification: 11 synthetic tests
(`campaign-command.test.ts`, `runtime-config.test.ts`), content-tool
typecheck, lint, prettier, full `pnpm test` and `scripts/check.sh`. Open:
homenet's `apps/4ecb/pack.yml` must copy and keep `private-packs/campaigns/`
(owner, other repo).

## Campaign restrictions in the rules engine (2026-11-06)

D116 step 2 is built: `EvaluationInput.restrictedDefinitionIds` (rules-engine
`evaluator.ts`), modelled on `sourceEntitlements` and threaded into nested
prerequisite evaluations. A restricted candidate reads reason
`campaign-restricted` and `sourceEntitled: false` at every entitlement site
(choices, defaults, replacements/retraining, archery mastery); restricted
records stay indexed, so prerequisite and worship names still resolve; an
owned restricted occurrence is a warning `occurrence.campaign-restricted`,
and a held holding whose item is restricted (equipped or not) a warning
`item.campaign-restricted` on the holding (owner: restrictions apply to
items too); either makes `legal` false. Item-type `select` candidates are
marked like any other; Shop catalog filtering is a later web step. `previewProfileMigration` takes source and target
restricted IDs (`ProfileMigrationOptions`), and `evaluateRitualChoiceFills`
an optional list. Nothing supplies the IDs yet: the worker and builder issue
are step 6. Evaluation cache bumped to v117. Verification: synthetic
`campaign-restrictions.test.ts` (restricted deity not offered; a worship
feat met through Torag's CountsAsDeity while Moradin is restricted; an
existing restricted pick → diagnostic and `legal: false`; a held
restricted item → one holding diagnostic, equipped or not; an empty list
changes nothing; migration preview applies each side's restrictions), full
`pnpm test` (2092 passing), rules-engine typecheck, lint and prettier;
`parity:baseline` shows no new mismatches.

## Legacy campaign setting read/write (2026-11-06)

D116 step 4: `packages/legacy-dnd4e/src/campaign-setting.ts` reads and
writes the legacy `D20CampaignSetting` (`reverse-engineering/docs/09-campaign-format.md`).
`readCampaignSetting(sourceXml)` takes a `.dndcamp` root or a `.dnd4e`
save's direct child and returns `{name, restrictedIds, restrictedIdentities,
houseRulesXml, unknownXml, empty, diagnostics}`: ID-as-tag children decoded
with the legacy `ID_In` substitutions (`_LPAREN_`, `_RPAREN_`, `_APOS_`),
the `RulesElement` identity form by `internal-id` (one without an ID is kept
as `restrictedIdentities` with a diagnostic for name/type resolution),
`Houserules` children verbatim, unknown children kept with a diagnostic and
never written back. Input that is not well-formed is rejected, except that
literal `(`, `)`, `'` in tag names inside `Restricted` are repaired and
reported (`campaign.restricted-repaired`); the parser is the package's
saxes parser (no DTD/external entities). `campaignSettingXml` writes the
ID-as-tag form (the `RulesElement internal-id` form for an ID that is not a
plain XML name) and omits empty containers. `exportEditedDnd4e` takes an
optional `campaignSetting` that replaces the save's setting in place; without
it the source fragment stays byte-exact as before. Verification: 11
synthetic tests (`campaign-setting.test.ts`), package suite, typecheck and
lint; privately, all 58 `sample-chars/*.dnd4e` (52 carrying the empty
`<D20CampaignSetting name="" >` form) read as empty with no diagnostics,
the RPGA General campaign reads 347 IDs, and the LFR campaign reads 814
with its 3 literal-parenthesis/apostrophe tags repaired; both round-trip
through the writer.

## Deity equivalents: CountsAsDeity (2026-11-06)

D116's `CountsAsDeity` alternate is built. `COUNTS_AS_ALTERNATES`
(rules-engine `prerequisites.ts`, legacy ConnectAlternate) gains
`deity: "CountsAsDeity"`, and the `worship` clause ("must worship
Moradin") is met by an owned Deity or same-named CountsAsDeity, both read
from that one table. Negated requirements take no alternate, and a
CountsAsDeity brings no domains or alignment: domain requirements and the
deity-alignment issue still read only the Deity record. The new
`content/corrections/9H-deity-equivalents.part` gives the seven
"<Deity> (Forgotten Realms)" duplicates a CountsAsDeity of their base deity
(`_SupportsID` names it, like `ID_INTERNAL_COUNTSASCLASS_CLERIC`). Before
the change they failed all 24 name-matched "must worship <Deity>"
requirements (Bahamut 10, Bane 5, Corellon 5, one each for Asmodeus,
Gruumsh, Lolth and Tiamat). The builder did not yet say how a requirement
is met (built since: "Prerequisites met through counts-as alternates"), and `.dnd4e` export does not yet note the alternate
as lossy. Evaluation cache bumped to v116; the stored `_Prerequisite IR`
version is unchanged, because its parse changes only for record sets that
contain CountsAsDeity records, and those sets are new. Verification:
synthetic `prerequisites.test.ts` case, rules-engine suite, typecheck and
lint pass; on the rebuilt private pack, an evaluated character holding each
FR deity owns its CountsAsDeity and meets every one of the 24 clauses
(each fails without the grant); `parity:baseline` shows no new mismatches.

## Build overview tab (2026-11-05)

The builder has an **Overview** tab again (D113, a player request): beside
Build, at `tab=overview`, one list of every level from 1 to the
character's, each level's choices grouped Character → Feats → Powers
(at-will, encounter, daily, utility) → Other, each row the Build tab's
folded item (slot heading and picks; retrains "old → new"; open required
choices marked). A row opens its choice on Build (or Details/Retraining)
through the Review landing. The Build tab's folded-item title, picks and
status and its section grouping moved into shared `builder-ui.ts` helpers
that both tabs use; the overview reads the editor's planning evaluation and
adds no evaluation. Verification: `build-overview.test.ts`,
`BuildOverview.test.tsx`, route and contract tests, the full app suite,
typecheck and lint pass; `review:verify` checks Beatrix's Level 1 rows
(automatic row `beatrix|6|build overview rows`). Owner visual check pending
(checklist "Beatrix: build overview").

## Ritual choices in the Build tab (2026-11-05)

Owner decision D115: the psion's Sending or Tenser's Floating Disk and the
Wild Sage's three rituals are Build-tab choices (content `select
type="Ritual"` on the Psion class and the feat), shown in the Class and
Feats flows; the allowance grammar's `from=` is gone. A chosen ritual is
known through its choice ("Chosen for Psion"): listed once in the
Inventory, Known in the Shop, never counted against an allowance. Import
(rules worker) and the content-update dialog fill an open choice from the
known ritual that stands for it; export writes the pick as legacy loot. The
same content change adds Practiced Study, Alchemical Innovator and
Duplicitous Nature allowances (Bloodstinger Poison granted once) and makes
the Alchemist's later formulas "of your level or lower".

Sorcere Adept (D115 amendment, 2026-11-06): the allowance grammar's
`requires-other=ID` condition counts an allowance only while the character
has the record from a source other than the provider (occurrence
provenance). The Level 5 Sorcere Adept Feature gives two free rituals of
the character's level or lower when Ritual Caster comes from elsewhere (a
wizard, a chosen feat), else grants Ritual Caster, never twice (its grant
gained `requires="!ID_FMP_FEAT_159"`). Verification:
`ritual-allowance-conditions.test.ts` (wizard at 5: two free rituals, one
Ritual Caster; non-caster: Ritual Caster granted, no allowance; level 4:
nothing; the grant arriving before another source), a real-content probe
(Jim Darkmagic plus the theme: 2 free of level 5 or lower at 5, none at 4;
Chopper Farlund: Ritual Caster from the feature, no allowance), full suites,
typecheck, lint; `review:build` 176 factual rows pass; parity on the 17
Ritual Caster characters: no new mismatches (no save holds the theme).

Verification: `ritual-choices.test.ts`, `known-records.test.ts`,
`ritual-allowances.test.ts`, `profile-migration.test.ts`, the legacy-dnd4e
export round trip, `content-update.test.ts` and `known-records-ui.test.tsx`;
the full package and app suites, typecheck, lint and format pass.
`pnpm review:build`: 176 factual rows pass, 0 fail (new rows
`psion-thought-warrior|1|chosen ritual` and `|2|psion ritual choice
(d115)`; the psion review character picks Tenser's Floating Disk). Parity
on the 14 characters with psion, Wild Sage or ritual loot: no new
mismatches; Azreille's informational full-pack run is now incomplete (the
required Ritual choice, she knows no ritual). Owner visual checks pending:
checklist "Psion: the ritual choice in the Class flow" and the updated
"Psion: free rituals in the Inventory and Shop".

## Deity card subheader; ritual body fields (2026-11-06)

Owner: deity detail cards get a subheader with their common fields. The
builder's deity card (`CandidateDetail.tsx`'s reference-entity card, Build
and Details tabs) shows, under the title, the ritual cards' undivided
subheader, now the shared `CardSubheader.tsx` (ItemCard uses it too; the
modifier class is `is-undivided`): "Alignment · Pantheon" (fixed-size
first), then "Domains" and any "Counts as" (D116, same-name equivalents
left out) each on their own line; empty fields and lines are left out.
Rows come from sheet-model `deityCardFields` (`deity-reference.ts`), which
places each field on a subheader line or in the body (labelled lines above
the description, `DeityBodyFields`; none today), so moving one is a
one-line change; `DeitySubheader.tsx` replaces `DeityDomains.tsx`, and the body drops
Alignment and Pantheon (`DEITY_SUBHEADER_SPECIFICS`, `entityCardSpecifics`),
keeping the description. The printed Character Reference Deity entry lists
the same fields (`SheetDeityReference.fields`) before its description,
where it had Domains only. "Counts as" stays two words: no one-word label
says it. Owner rule (D114 amendment): the subheader holds no field whose
size varies widely. Measured on the full pack and the Pathfinder
campaign: Domains 10 to 33 characters (two or three names); Counts as 3
to 46 (one to four names; seven deities in the full pack, 44 under
Pathfinder, its longest "Sehanine, Mielikki, Selûne, Solonor
Thelandira"). Ritual, formula and practice cards therefore keep only
Category · Time · Skill in the subheader (Skill 4 to 29 characters on
rituals, 17 to 45 on formulas); Duration, Cost and Prerequisite are
labelled lines at the top of the body, above the description
(`leadFields`, one placement per field in `print-item-presentation.ts`).
Tests: `deity-card.test.tsx`, `deity-reference.test.ts`,
`ritual-card.test.tsx`, `sheet-gaps.test.ts`, `CandidateDetail.test.ts`.
Owner checks: the checklist's "Deity card subheader" and "Drow invoker:
rituals in the Inventory and Shop".

## Card subheaders (2026-11-06)

D079 amendment (owner decisions over the subheader audit). Reference cards
(`CandidateDetail.tsx`'s reference-entity card, Build and Details tabs and
detail stacks) take their subheader and body lines from sheet-model
`entityCardFields` (`entity-card-fields.ts`): one placement entry per
field (a subheader line, `"body"`, or `"drop"` for a duplicate), laid
out by `layoutCardFields`, which `deityCardFields` now shares.
`EntitySubheader.tsx` (was `DeitySubheader.tsx`) renders the subheader
for every type through `CardSubheader`; `entityCardSpecifics` lists the
placed body fields first, one-word labels, then any other authored field,
leaving out what was placed or dropped.

- **Feat:** subheader "Tier · Type" (Type in either authored case; an
  empty one is left out). Body: the Prerequisite line above the text, then
  Powers (Associated Powers), Associated Power Info and Special after it.
  Tier no longer ends the body. Tests: `entity-card-fields.test.tsx`,
  `entity-card-fields.test.ts`.
- **Duplicates dropped** (`"drop"` placements and item rules): a class
  feature's or racial trait's Level (the detail stack's "Level N" fold, the
  sheet's level tag) and, when it grants a power (`Powers` or
  `_DisplayPowers`), its usage ("type": the power card's band); a paragon
  path's, epic destiny's, theme's or trait package's legacy Power Name
  ("Spells"); the "Immortality" (or "Immortality?") first line of an epic
  destiny's Immortality text (`immortalityText`; another first line such
  as "Living the Destiny" is a heading and stays); an item set benefit's
  Piece Count (its name); a god fragment's Power Usage, Action Type,
  Keywords, Trigger and Effect (its power card, `godFragmentPowerCard`).
  Items (`print-item-presentation.ts`, every ItemCard: builder panes,
  Inventory, Shop, printed cards): an Enhancement that only repeats the
  name's "+N" (`isNamedEnhancement`: a bare "+N", or the kind's standard
  "+N attack rolls and damage rolls", "+N AC", "+N Fortitude, Reflex, and
  Will" with the name ending in that "+N"; an artifact's or a familiar
  item's other enhancement stays a rule); an Implement row naming the item's
  own kind ("Ki Focus", "Tome", "Wand"); a mundane weapon's Size when its
  name carries it ("Club (Large)"). The printed Character Reference entries
  list the same placed fields (`entityCardFieldPlacements`, filtered by the
  overview's own omissions: level, type, tier, associated powers…), so
  they drop Power Name and the repeated Immortality line too. The class
  card's "<Source> <Role>." lede moves with batch 3, when the subheader
  carries it. Tests: `entity-card-fields.test.tsx`,
  `print-item-presentation.test.ts`, `EquipmentWorkspace.test.ts`,
  `overview.test.ts`.
- **Class and hybrid class:** subheader "Role · Source" (the phrase each
  field leads with, `classLeadPhrase`: "Defender and Striker", "Martial
  and Primal"), then "HP · Level · Surges" (Hit Points at 1st Level, per
  Level Gained, Healing Surges as authored), then "Defenses" (owner: both
  in the subheader). Body lines, above the lore: Abilities (Key Abilities
  as authored), Secondary, Armor, Weapons, Implements, Trained, Class
  skills, Builds, Hybrid talents; Power Name dropped. The lede is the short
  description alone: its bold "Arcane Striker." repeated the subheader
  (`.entity-card-summary` removed). The two stat grids are gone, and so is
  `EntityCard.tsx`'s grouped class field list (`groupClassSpecifics`,
  dead once every class has placements; a card without the reference index
  lists the same `CardFieldLines`). Review rule "Class detail card"
  (beatrix) checks the real Hexblade and Paladin. Tests:
  `entity-card-fields.test.tsx`, `StructuredEntityBody.test.ts`,
  `EntityCard.test.ts`.
- **Background:** subheader "Campaign · Type", hiding the "General"
  campaign (518 of 868 backgrounds) and a Type of "Campaign" (beside a
  campaign's name it adds nothing); the old body context line
  (`.entity-card-context`) is gone, not duplicated. Body: Prerequisite,
  then Skills and Languages lines (Associated Skills/Languages, which run
  to sentences), the description, the Benefit section and Common
  knowledge. The printed reference entry (`references()` in
  `SheetOverview.tsx`, which prints a background's mechanics only) labels
  them "Skills:" and "Languages:" too, before the Benefit. Tests:
  `entity-card-fields.test.tsx`, `StructuredEntityBody.test.ts`,
  `overview.test.ts`, `SheetOverview.test.tsx`.
- **Race:** subheader "Size · Speed · Vision", then "Height · Weight".
  Body lines before the racial traits: Abilities (Ability Scores),
  Languages, Skills (Skill Bonuses). The stat grid (`entity-stat-grid`,
  its CSS and `StatGrid`) is gone with the last race, class and
  background use. Content: `content/corrections/9J-race-speeds.part`
  gives the Pixie the Speed "4 squares, fly 6 (Limited Flight)" (it was a
  119-character rule sentence, every other race's is "6 squares" or
  similar); the Speed specific is display text only (the evaluated
  speed comes from the race's statadd). The rule is a new Racial Trait,
  Limited Flight (`ID_4ECB_RACIAL_TRAIT_LIMITED_FLIGHT`, Heroes of the
  Feywild; owner decision 2026-11-06): altitude limit 1 (you fall at the
  end of your turn if you are using your racial fly speed more than 1
  square above the ground, as the race's Special Rules word it) and no
  flying while carrying more than a normal load. `ID_INTERNAL_GRANTS_PIXIE`
  grants it after the stock traits and the race's "Racial Traits" list
  names it last, so the race card lists it and the sheet's racial features
  and page-1 reminders print it (checked on Flint). It is never stored in
  the build (grants are derived), so a `.dnd4e` export writes it only in
  the regenerated `RulesElementTally`, not the level tree the old builder
  loads (D091). The pack was rebuilt (`build-private-content.sh`, valid);
  the four Pixie saves evaluate with the trait and no new diagnostic;
  `pnpm parity:baseline` is unchanged (re-accepted on the new pack). Tests:
  `entity-card-fields.test.tsx`, `StructuredEntityBody.test.ts`.
- **Skill, god fragment, items, paths:** a skill's subheader is
  "Ability" (Key Ability); a god fragment's is "Quirks", with Constant
  Benefits as its body line. A crafted alchemical item (Magic Item Type
  "Alchemical") shows "Time · Cost · Skill" (Formula Cost labelled "Cost",
  now in sheet-model's `learnedRecordFieldLabel`); mundane armor shows
  "Minimum · Bonus" (Minimum Enhancement Bonus as "+4", the Special bonus
  "+1 Reflex") on a line after its AC and penalties. Both were body rules.
  `print-item-presentation.ts` now lays every kind's placements (the
  ritual's too) out with sheet-model's `layoutCardFields`, and excludes
  each placed field from the body by its placement. A paragon path's,
  epic destiny's or theme's prerequisite is its "Prerequisite:" body line
  above the text (unchanged; now tested), no subheader. Tests:
  `entity-card-fields.test.tsx`, `print-item-presentation.test.ts`.
- **Theme section icon:** the Build tab's Theme section heading
  (`choiceSectionIcon("Theme")`, was the generic `content`) uses
  `background`, the icon its Theme cards and rows already use
  (`entityTypeIcon`, the owner's content-type mapping). Test:
  `visual-language.test.ts`.

Owner checks: the checklist's "Feat card subheader", "Duplicate card
fields dropped", "Class card subheader", "Background card subheader",
"Race card subheader", "Skill, god fragment, alchemical item and special
armor subheaders" and "Theme section icon".

## Known-record rows and ritual cards (2026-11-06)

D114 amendment (owner feedback). The Inventory's known groups read
"Rituals", "Alchemical formulas" and "Martial practices" (the Shop's
category names, no "known"). Each row is the item rows' three cells, the
name alone in the Item column: before, one cell spanned the table, which
made it the row's last cell and so right-aligned by the actions column's
rule. The muted "Level · Category · Key skill · source" line is gone, and
so is every source label ("Learned free (…)", "Granted by …", "Chosen
for …") in the row and as the detail card's subheading; only the inert
Remove's reason names a grant (`knownRecordGrantLabel`). The ritual,
formula and practice card (`ItemCard` via `print-item-presentation.ts`,
every surface) gains a subheader, its lines undivided: Category · Time ·
Skill, then Duration, Cost and any Prerequisite each on its own line;
one-word labels; a practice's category is not repeated. Level stays in the
type bar ("Martial Practice … Level 8"), the market price in the footer. Its description is the body again: the
card showed a description only for an item with no body fields, and every
ritual has some, so all 371 ritual records printed none (Alter Ego, Animal
Messenger, Alchemical Silver checked on the private pack; now 0 of 371
without one).

Verification: `ritual-card.test.tsx`, `known-records-ui.test.tsx`,
`visual-review-styles.test.ts`; `pnpm review:verify` 175 of 176 factual
rows pass (the failure, invoker "rituals category", expects the Shop's
removed "Rituals and practices" optgroup, from 0bd40e44). Owner checks:
the checklist's "Drow invoker: rituals in the Inventory and Shop" and
"Psion: free rituals in the Inventory and Shop".

## Rituals fold into the Shop and Inventory (2026-11-05)

Owner decision D114: the Rituals tab is removed. The Shop's Type list has
Rituals, Alchemical formulas and Martial practices after the item
categories, as ordinary options since 2026-11-06 (no group heading); Buy learns a record at its
ritual-cost price, Learn free uses the allowance it fits (the allowance
dialog when several do), and a known record reads Known with its buttons
disabled. All items stays items only, and the toolbar is the same in every
category (the learning-only Known chip is gone). The Inventory lists
"Rituals known (N)" style groups after the items, on the item categories'
label, each row the name and one muted "Level · Category · Key skill ·
source" line (no "bought at level"), Remove in the row's right-click menu
(inert, with the reason, for a granted record), and the free-ritual block
as a row before the groups. `tab=rituals` and `section=practices`
canonicalize to the Shop's learning categories. Domain commands and storage
are unchanged; `RitualsWorkspace.tsx` is deleted and its helpers live in
`known-records-ui.tsx`.

Verification: `known-records-ui.test.tsx` (groups, allowance row,
right-click Remove, Buy and Learn free), Shop and route tests;
`pnpm review:build`: 174 factual rows pass, 0 fail, 43 owner rows; the
checklist's Psion and Drow invoker ritual entries await the owner's look
(140% zoom, both themes).

## M5.7 and M5.75 closed (2026-11-05)

The product owner walked every pass of the visual review
([`visual-review-checklist.md`](visual-review-checklist.md), 2026-11-04/05)
and approved the parity-surface cleanup (M5.7) and the editable printed sheet
(M5.75, phases 0–3; phase 4 optional and unscheduled). Feedback raised during
the review was fixed in the same session. Next by owner decision: M9's
stabilization work; the play milestones M5.8–M7 are deferred (roadmap, "How
milestones are used").

## M5.7 beta deployment checkpoint (2026-10-31)

The invited beta is live at `https://4ecb.spencermichaels.net`: CI-published
image, automatic homelab deployment, HTTPS behind Caddy and invite-cookie access
control (403 without it, `/private-packs/` included). The product owner verified
the invite gate, onboarding and pack install, the character workflow and an image
update on the real origin, and on 2026-11-04 CSP (console reports came only from
extension-injected code), offline reload and backup/restore (restore dialog
simplified per owner feedback, below). Rollback is not rehearsed by owner
decision: it isn't expected in normal operation, the procedure stays in the
homenet README, and restoring an older build over data a newer one wrote is
untested. Closed 2026-11-05 with the owner's approval of the parity-surface
cleanup (above); see [`m5.7-beta-deployment.md`](m5.7-beta-deployment.md).

## Backup restore asks only on conflict (2026-11-04)

Settings → Backups & storage no longer shows a "Restore preview" (format,
checksum, active/trashed counts, replaced IDs, no-checksum warning). Picking a
backup restores it at once when none of its characters is in the library,
silently. Otherwise `RestoreBackupDialog.tsx` (the `EmptyTrashDialog` modal
pattern; focus on Cancel, Esc cancels) names the library's conflicting
characters ("3 characters in this backup are already in your library: Lily,
Beatrix and Hu.") and offers Cancel / Keep both / Replace them (the dialog contract order, Replace
as the danger action). Replace is the
unchanged `restoreBackup`. Keep both is the new
`CharacterRepository.restoreBackupKeepingBoth`: one transaction that keeps the
IDs of non-conflicting records and gives conflicting ones (active or trashed in
the library) fresh IDs, every record keeping its backup state (trashed stays
trashed) and portrait. `inspectBackup` adds `conflictingTitles`. An
unreadable, invalid or tampered file still shows its error toast and writes
nothing. Tests: `character-repository.test.ts` (names, keep-both IDs, state,
portraits), `SettingsPage.restore.test.tsx` (jsdom: no-conflict restore with
no dialog or notice, dialog text and buttons, Replace, Keep both, Cancel/Esc,
error paths). Visual check: Pass 17.

## Installed app icons (2026-11-04)

The installed PWA had no icon in Chrome on macOS: the manifest listed only the
SVG favicon, and Chrome desktop needs PNGs. The favicon `public/icon.svg` is
now the owner-approved "4E" monogram (cream 4, light-accent E on the
`#1d3d5d` tile), its strokes outlined to filled paths. The manifest
(`src/pwa-icons.ts`) adds `/icons/icon-192.png` and `/icons/icon-512.png`
(`any`) and `/icons/icon-maskable-512.png` (`maskable`: the glyphs scaled
about the tile centre into the 80% safe circle on a full-bleed tile), and
`index.html` links `/icons/apple-touch-icon-180.png` (full-bleed). The PNGs are
committed; `apps/web/scripts/render-pwa-icons.mjs` regenerates them from
`icon.svg` with no dependencies (it accepts only the rect-and-filled-path
subset the icon uses). Workbox precaches `png`, and `includeManifestIcons` is
off so no icon is listed twice. `pwa-icons.test.ts` checks the list, the PNG
sizes and the full-bleed corners; `check-built-pwa.mjs` checks the built
manifest, that every icon ships and is precached. A reverse-proxy gate must
exempt the manifest and icons (`public-deployment.md`). Visual check: Pass 16.

## Installed app title bar follows the theme (2026-11-04)

The installed PWA's title/status bar was always light (manifest `theme_color`
`#f4f1e8`). The built `index.html` now carries one `<meta name="theme-color">`
per `prefers-color-scheme`, so the first paint is right before scripts run, and
the app (`syncThemeColor` in `theme.ts`, from `App.tsx`) collapses them into one
that tracks the effective theme: the Display setting, and system preference
changes under System. The colors are the page background token `--background`:
`vite.config.ts` reads the light and dark values from `styles/01-base.css`
(`theme-tokens.ts`) for the metas, and the runtime reads the resolved token,
so there is no second copy. Amended 2026-11-05 (`db79449`, D002): the
manifest (`web-manifest.ts`, emitted by its own build plugin) has no
`theme_color` or `background_color`, because Chromium pins an installed
window's frame to them whenever the page meta isn't in effect (at launch, or
on a stale build); without them the frame falls back to the page background or
the browser's own light/dark frame. `scripts/check-built-pwa.mjs` checks the
built metas and that the manifest has no colors. Visual check: Pass 23 in
`visual-review-checklist.md`.

## Power swaps: augmentable at-will targets (2026-10-31)

A power swap (`powerswap`) now gives up an at-will power only when it is an
unlocked augmentable power, as native `CheckReplaceElem` requires
(`-Module-.cs` ~16792-16806). The target counts as at-will when its
Category names the At-Will category record. It is unlocked when it has
`_AugmentVersions`, no `_SuppressAugments` and no Racial Trait chose it
(`IsUnlockedAugmentablePower`, shared with `nativePsionics`). The
native exemption, rule +1700, decoded as the `$$CLASS_OR_MULTICLASS` flag
of the swap's category (CategoryMatch byte 528). It applies only to
SecondNotFirstPsionic's Paragon Multiclassing swap. A locked target is left
out. A saved one stays listed with `augment-locked` and is reported as
`choice.ineligible`. The sample saves with powerswap choices keep the
same swap target lists: Beldin Hammertongue 11's Augment Powers swap, and the
encounter/daily swaps of Ezio, KrizDevvon and others. `parity:baseline`
and `audit:saved-selections` are unchanged. Evaluation cache v107.

## Swap leftovers: Prepare selects, hybrid automatic swaps (2026-10-31)

An automatic power-replace swap now respects native `CheckHybridPower`
(`-Module-.cs` ~16838, which builds the list `UpdateReplacement` targets
from): a hybrid never automatically gives up its class's only power of that
Power Type and Power Usage, checked at the swap's level without the swap's
own gain. With no swap the replacement's list is empty, which native (~16217)
calls complete, so no error appears.

Native's Prepare check (~16748, with `BuildReplaceList` ~16872) turned out
to apply only to a `select existing="true" Prepare="X"`: Prepare is a
select-only attribute (rule +1732, FillStringField flags 32). Such a select
now lists only powers a same-Prepare select picked (`prepare-source`), and
none of the Level of a power another same-Prepare, same-Category existing
select took (`prepare-level`). No shipped or CBLoader record combines the
two (the 54 Prepare selects are Expanded Spellbook-style spellbook picks), and
no sample save holds a power-replace record with a hybrid class, so both
follow the recovered code alone with synthetic tests. `parity:baseline` and
`audit:saved-selections` are unchanged. Evaluation cache v106.

## Swap targets: power-replace grants, automatic swaps, retraining defaults (2026-10-31)

A power-replace can now give up a granted power, as native `CheckReplaceElem`
skips its granted-element block for one (`-Module-.cs` ~16821). A
power-replace naming one power on each side ("ID_FMP_POWER_15849:
ID_FMP_POWER_2339") swaps on its own, as native `UpdateReplacement`
(~16994-17015) targets the named LOSE and `PowerReplaceCategory` chooses the
named GAIN: the swap is generated, never stored, and a saved pick wins. It
covers Skald Training (Majestic Word → Skald's Aura), Warlock's Wrath-style
racial-power feats, Krinth Heritage and the binder's pact encounter powers:
a probe binder at 13 holds Haunting Shadow for Hound of Dark Omen, and at 27
Umbral Swap for Haunting Shadow (D105: native would refuse to lose the
level-13 swap's gain; Heroes of Shadow says the level-27 power replaces it).
A named GAIN's own prerequisite is not checked (D105: Skald's Aura requires
"Skald", but the feat gives it).

Retraining and power swaps now offer unsaved rule defaults (never grants),
with the default's select as the gain; the builder stores the default before
the retrain, so it survives `.dnd4e` export and re-import (a Japheth probe
retraining his generated Eldritch Blast default round-trips equivalent). No
replacement offers a power a multiclass or power-replace swap gained
(~16765) or a feat under a class feature (~16769). The Retraining lists
change accordingly: Ritual Caster under Bardic Training or Ritual Casting
left 16 saves' lists (13 sample-chars, 3 SampleHeroes), RaidonKane's Student
of the Plague gain Plaguefire Body left one, and no unsaved defaults appear
on any save (all store theirs).

Lily now holds Skald's Aura instead of Majestic Word: complete, no new
errors, and her export re-imports with the swap. That gives her 2 new
full-pack mismatches (`usage`/`action` Majestic Word: Encounter/Minor ->
none). They are expected: `audit:record-drift` shows her save holds Skald
Training as a CBLoader-only houserule placeholder, so the legacy cache was
made without the record and cannot show the swap the record and the feat
text ("You swap your majestic word for the skald's aura power") require. She
stays on the full profile. `audit:saved-selections` reports her Majestic
Word as `replaced` and Skald's Aura as an `automatic-swap` extra (canonical
totals: 9043 active, 330 accounted, 0 silent drops, 111 extras, 0
unexplained). No other `parity:baseline` change. Evaluation cache v105.

## Ki focus enhancement on non-proficient weapon attacks (2026-10-31)

A weapon power's row of a ki-focused weapon the character is not proficient
with ("Quick Strike Ki Focused Longsword +1" on a Melee Basic Attack) no
longer adds the ki focus's enhancement: PHB3 "Ki Focuses" (p. 203) grants it
to weapon attacks only with a proficient weapon. Native adds it (`BuildKiList`
lists every weapon base with the ki focus; `CalcBAB` ~24032 and `CalcDamage`
~24957 add `EnhancementBonus` without a proficiency check), so this is a D105
departure; the row stays, implement powers keep the enhancement, and a plain
non-proficient magic weapon keeps its own (native and rules agree). A Jackie
Lee probe with a Longsword went from +5 / 1d8+5 to +4 / 1d8+4 on that row
(the plain Longsword's numbers). `parity:baseline` is unchanged (Jackie Lee
132/132, Valria 42/42; no sample owns such a row). Evaluation cache v103.

## Ki-focused weapons as implements (2026-10-31)

A ki-focused weapon the character is not proficient with ("Quick Strike Ki
Focused Longsword +1") is now a proficient variant of its implement powers
when the character has "Implement Proficiency (Ki Focuses)": the ki focus is
the implement (PHB3 "Ki Focuses"). Native `IsValidImplement` (`-Module-.cs`
~22051) accepts it because the synthetic `BuildKiList` loot's
`ImplementName` (~21917) is empty, as for any plain weapon (D081 keeps the
modern test stricter). The modern cause was `implementKind` in `powers.ts`
singularizing "Ki Focus" to "ki focu", so the enchantment's kind never
matched "Ki Focuses"; a word ending in "us"/"ss" now stays whole. A Jackie
Lee probe with a Longsword lists the ki-focused Longsword as proficient and
the plain Longsword not; `parity:baseline` is unchanged (Jackie Lee
132/132). Evaluation cache v102.

## Multiclass swaps of granted at-wills, and native multiclass gains (2026-10-31)

A multiclass swap whose category starts with "At-Will" (Paragon
Multiclassing) can now give up a granted power whose `Display` contains
"attack", as native `CheckReplaceElem` allows (`-Module-.cs` ~16821-16832).
That covers a warlock's pact at-will. A Japheth probe with Arcane Initiate and
Paragon Multiclassing now lists Fey Pact's Eyebite, both as his saved grant and
as a generated one. The swap removes Eyebite for good: the grant pass no
longer grants a displaced grant or default again. The builder stores a
generated target before the swap, so the swap survives `.dnd4e` export and
re-import.

Every multiclass swap now gains native `UpdateReplacement`'s
`$$MULTICLASS,<multiclass>,<lost Level>` (~17020) instead of the lost power's
slot. Before, GeranHulmaster's Novice Power offered swordmage (own-class)
encounters, and in the Japheth probe Eldritch Blast offered nothing. They now
offer fighter and wizard powers. Student of the Plague makes Spellscarred a
multiclass (native ~30584), so RaidonKane's saved Acolyte Power gain
Plaguefire Body is now eligible. `parity:baseline` and
`audit:saved-selections` are unchanged. Evaluation cache v104.

## Proficient weapons as implements (2026-10-31)

"Implement Proficiency (Proficient Weapons)" (Monk, Assassin and Hybrid Monk
Implements, Diversified Study) now follows native `IsValidImplement`
(`-Module-.cs` ~22051): with it, a Weapon-type loot base the character is
proficient with (`ImplementWeaponEquiv` + `IsProficient`, via the shared
`proficientWithWeapon`) marks an implement power's variant `proficient`, so
the D081 "Only show implements you're proficient with" view keeps it. The
record's own gated per-weapon grants (87 weapons) had hidden the rest: a
Jackie Lee probe with a Talid and Weapon Proficiency (Talid) listed the
Talid as non-proficient on every monk power and now lists it; a Longsword
stays non-proficient. Native's trailing `ForPower`/`CheckPower` still
accepts any item, so legacy rows and `parity:baseline` are unchanged
(Jackie Lee 132/132). Evaluation cache v100.

## Multiclass swap targets and forbidden saved swaps (2026-10-31)

A multiclass swap (Novice/Acolyte/Adept Power, Paragon Multiclassing,
Psionic Conventionalist/Dabbler) now offers only powers that match native
`ChoiceMatch`'s lose category, `$$CLASS,<multiclass>,<character level>`
(`-Module-.cs` ~16846 and ~16770). Before, it offered any chosen power: a
Beldin Hammertongue 11 probe with Adept Power (`multiclass="Daily"`) was
offered his at-wills and encounters. A saved swap whose target breaks that
rule, or breaks `CheckHybridPower`, keeps its target listed. The target
carries `targetReasons` (`category` or the new `hybrid-class-target`), its
row in the target table is marked ineligible, and the swap raises
`choice.ineligible`, like a gain that `DisallowClass` forbids. Earlier, a
saved swap that `CheckHybridPower` forbids was not flagged. No
`sample-chars/` or SampleHeroes save has such a swap, and `parity:baseline`
is unchanged. Still open: native also lets a multiclass "At-Will" swap lose a
granted at-will attack power (roadmap queue item 6). Evaluation cache v101.

## Item-limited global reminders on power rows (2026-10-31)

Conditional bonuses on item-limited global stats (`damage(<item>)`,
`attack rolls(<item>)`, `damage rolls(<item>)`; ~40 records such as
Challenge-Seeking, Frost Fury, Rod of Devilry, Ruinblade, the totems) now
become reminders on the rows of the matching weapon or implement, as native
`CalcGlobal` → `LimitKeyword` → `CalcConditionals` does; their numbers already
applied through the same limiter split. On `corvo attano type 1 5th` every
Challenge-Seeking Dagger row reads "+1d6 to damage rolls against enemies at
maximum hit points" (legacy's 8 rows plus Poisoned Strike, which that save
lacks), no other weapon's row does, and the page-1 item reminder becomes an
off-by-default rider (D099). It is the only `sample-chars/`/SampleHeroes save
with such a stat; `parity:baseline` is unchanged. Evaluation cache v98.

## "Your level + N" attacks the character makes (2026-10-31)

The five non-summon powers whose attack is "your level + N vs. X" (Wyrm Form
Basic Bite Attack, Bahamut's Vessel's Dragon Bite and Breath Weapon, Shake
the Bridge, [Boon] Chasme Gore) printed level + N plus power-keyed bonuses
only. Native `PowerStats` (`D20Workspace.cs` ~3917–3920) runs `CalcKeywords`
and `CalcGlobal("attack rolls")` on every row, and Arcane Power's Wyrm Form
keeps the sorcerer's statistics, so these rows now add keyword stats and
`attack rolls` (typed maxima; a power-keyed stat counts once). They still take
no ability, half level, proficiency, weapon/implement enhancement or `weapon
attack rolls`; fixed-bonus summoned creatures (D095) are unchanged. No sample
save holds these powers (`parity:baseline` unchanged); on a probe (Max Unger
12 with all five added) each gains its +3 `attack rolls`. Evaluation cache v99.

## .dnd4e export and parity skip candidate catalogs (2026-10-29)

The `.dnd4e` export (`character-export.ts`) evaluated in the exhaustive mode
in a fresh worker that decoded the pack again; it now uses the app's shared
pack and rules worker (`appContentRuntime`, so an open character's warm
snapshots are reused) and passes `candidateDetailLevels: []`. The writer reads
only occurrences, stats, overlays, powers and legality: on all 58
`sample-chars/` saves the exported XML is byte-identical in both modes, at
~0.3 s instead of ~4.9 s per evaluation (Node). `parity:baseline`
(`scripts/legacy-parity.ts`) evaluates the same scoped way as the app's
sheet; every result matches the accepted baseline and a run takes ~26 s
instead of ~2 min. Developer audits that walk choices
(`audit:native-workflow`, coverage/modifier audits) keep exhaustive lists.

## Content-update preview skips candidate catalogs (2026-10-29)

"Checking what would change…" evaluated the character twice (old and new
content) in the exhaustive mode that builds every level's full candidate
catalog, though the preview compares only stats, powers and diagnostic codes.
`previewProfileMigration` now passes `candidateDetailLevels: []` to both
evaluations. On all 34 `sample-chars/` saves the stats, powers and diagnostic
codes are identical in both modes; per evaluation it averages ~0.3 s instead
of ~4.9 s (Node; Hu Sheng-Ming 0.9 s vs 5.9 s).

## New player saves and parity content profiles (2026-10-28)

24 new `sample-chars/` saves (plus 6 re-saved) were triaged. Most diffs were
the players' content, not the engine: many legacy builders ran stock WotC data
(`combined.dnd40.original.xml`, no CBLoader parts) or only some parts.
`parity:baseline` now evaluates such saves against a stock pack
(`scripts/build-private-content.sh --stock` → `tmp/content/stock-local.4ecp`)
through the ignored `tmp/parity/content-profiles.json`; the run prints
suggestions for unmapped saves. Mapping and evidence (keep in sync with that
file):

- **stock:** Azreille, Dunfinshmurts, Ebok, Edward Kenway, Gareth at 8th,
  Gizmo, Hystan, Salman Ibn Jad, Zilvra at 8th, bannor the bloodguard, idon
  tkare at 6th, irina at 6th, sonya morecut, Must _Mustard_, corvo attano type
  1 5th (placeholder and statadd evidence, triage); KrizDevvon (23 mismatches
  on full, 0 on stock); Hystan_Original_7 (Weight); jackie lee 5th (Stone Fist
  Flurry of Blows action); Chopper Farlund, chopper farlund at 8th, HystanStart,
  kai at 5th, Sagittarius, Skye (cached weapon-group attack stats only stock
  produces); 171793, Alysa Redfield, Piri (2026-10-29, `audit:record-drift`:
  records match stock only; identical numbers on both packs).
- **full:** yew, Mellivora-L7, tazer face 2, KrizDevvon15, krizdevvon15_2,
  krizdevvon16_2 (saved CBLoader records); Lily (identical on both packs);
  since 2026-10-29 every other save, which `audit:record-drift` matches to
  the full pack. Beldin Hammertongue 11, Erdan 11, Hunzu 10, Max Unger 12,
  Natan 12 and Trey Spectre 12 were made with another CBLoader set (records
  neither pack has); full is the closest and their stats match it.

Three private checks guard this (roadmap queue item 12):
`audit:record-drift` classifies each save's content from its saved records,
`audit:saved-selections` requires every saved element to be active or
accounted for (no silent drops on the 58 saves), and `audit:power-text`
lists power text the stored parse leaves unread.

Engine and import fixes from the pass are listed in the roadmap queue (items
8–9). Baseline re-accepted with the 2026-10-29 profiles: stats 4829/4868, powers 3313/3444,
usage 1102/1114, action 1101/1113, main hand 122/122. Known content-only
diffs: oleander_8/9 Weight (homebrew TIV items).

## Equipment edits keep earlier-level prerequisite snapshots (2026-10-28)

Every equipment, loadout or rules-text edit invalidated each earlier level's
nested prerequisite snapshot, because the snapshot input carried the whole
inventory (D097) and every text string. D106: an earlier level now evaluates
without inventory, item-owned choices or text other than select-default keys
and `PowersAsClass` (`earlierLevelPrerequisiteInput` in `evaluator.ts`), and
the scope adds what items grant now from the current evaluation, so items
still count toward earlier picks. Item ability bonuses no longer reach
earlier-level ability prerequisites (no stock item has one). An item's own
choices are checked at the current level (legacy `ExecuteLoot` at
`LatestLevel()`), not at level 1. Hu Sheng-Ming at level 9 (editor shape,
Node): warm re-evaluation after an unequip or quantity edit ~425-475 ms →
~155-200 ms (an unchanged re-evaluation is ~150 ms). `parity:baseline`
unchanged. Covered by three `evaluator.test.ts` cases. Cache v85.

## Owner decisions applied (2026-10-28)

- Parity: `sample-chars/` saves are the canonical baseline; SampleHeroes
  diffs are informational and no longer fail `parity:baseline` (`9406cf5`).
- "Primary ability" and the bare "+ ability modifier" damage term use native
  HighestAbility (`821f01b`, D070 amended); five prose-bearing typo modifies
  corrected (`595b27f`).
- D105 (`d5444dd`): rules-checked departures — Reactive Shot thrown/other
  split, weapon riders once per attack (Giant's Wake), Psionic Dabbler power
  points, chain/scale-only armor penalty for Armor Specialization (Chainmail)
  and Battle Agility, and 13 weapon riders as content corrections; kept
  departures documented with citations.
- New characters start with 100 gp (`fbbd68a`); power cards show
  "Encounter (2×)" (`f60c1b1`); locked augmentable powers list version 0 and
  the Shifter prerequisite is native code (`7209676`); dragonshard augments
  attach/detach by right-click in Equipment (`81e22d7`, `ac4e11f`; detail-pane
  buttons too since D117); the
  theme-power reason quotes the Dark Sun rule (`f900e82`); `.dndcamp` support
  is out of scope.

Verification: 1627 tests pass; pack rebuilt; full `parity:baseline` clean
(accepted for the rebuilt pack). Cache v84.

## Overnight parity batch, part 2: calculation audit fixes (2026-10-28)

`reverse-engineering/docs/12-calculation-logic-audit.md` (new) is the
calculation counterpart of the construction audit: stat engine, derived
values and power rows, function by function against native, with evidence
labels. Fixed from it (cache v81):

- **Stat engine** (`8c2dd08`, `698a32d`, `a07a872`, `6d4b074`): `[Select]`
  bracket substitution in stat names (Signature Spell), native half-point
  pairing, blank ability modifier 0, native Psionics / Hybrid Power Points /
  Psionic Conventionalist (Hybrid Power Points now compared on 29 samples, all
  matching). Three content target typos corrected (`6cb492b`); the `.dnd4e`
  writer exports MINONEMOD/HALFMOD natively (`1009273`).
- **Power keywords** (`98a4ade`, `8565dc5`, `893f5b9`): `_PowerstatKeywords`,
  the `<Class> Paragon Path` category channel, and uses per encounter
  (`EvaluatedPower.encounterUses`, not displayed yet).
- **Power math** (`cc20870`, `de36186`, `f533156`, `3d7238b`): highest /
  highest-mental / chosen ability attack and damage, `+N` power bonuses,
  `_DamageDie`, Chilling Cloud and "twice X modifier", Hawk's Talon, Attacks
  on the Run; CalcBonuses build-option riders (31 powers) and the exact
  16-line WeaponBonuses table; the unarmed WeaponBase (keywords, proficiency,
  die); no versatile +1 for a Small character's non-small weapon.
- **Explained, no change:** the Fey Pact warlocks' Charisma attacks
  (test_test, oleander_9) come from a player homebrew part; the 42 remaining
  stat mismatches are content revisions, homebrew or rule-less stubs.

Verification: 1606 tests pass; full `parity:baseline` differs from the
accepted baseline only on SampleHeroes (older builder) rows awaiting the
owner: Drizzt Cross-Body Parry/Blade Dance ×2 weapons (dual-wielding Dex),
Binwin Shield Bash [Unarmed] (dwarf Wisdom rider), Geran Hesitation Slash
(table Dex line), RaidonKane Melee Basic Attack [Unarmed] damage (Weapon
Focus (Unarmed) via the unarmed base; open conflict).

## Overnight parity batch from the Swordmage Warding postmortem (2026-10-28)

Process: AGENTS.md and the agent definitions now require legacy claims to be
checked against a save's numbers (or labelled inferred), engine gaps to be
fixed in the engine rather than content corrections, synthetic tests to use
real content spellings, and `generic` registry entries to feed no rule.

- **`pnpm audit:selectors`** (D104, `c7ef50e`): private-corpus audit that
  traces every condition (equipment selectors, `requires`, zero/non-zero
  gates, `statmin`, statlinks, select categories) across the 43 samples and
  ~2,100 generated equipment probes and flags any never decided both ways.
  52/52 selector operands now seen true and false (was 43/52). Gated
  statadds and `statmin` are reached by no sample (unit-tested only).
- **Native stat/selector fixes** (D104, `6a2056c`): `statmin` evaluated;
  zero/non-zero gates follow native (kept out of the sum, chosen by the
  finished sum, dropped inside links); untyped literal `0` zeroes the stat
  and stops (Armor Specialization (Chainmail), Battle Agility);
  `MINONEMOD()`/`HALFMOD()` values; `DUAL-WIELDING:` follows native
  `IsDualWielding` (off-hand + one-hand by native ItemSlot, lone double
  weapon; two longswords no longer count) with group lists and the
  rapier-blade case; `DEFENSIVE:` needs dual wielding and proficiency;
  group item-set counts.
- **Prerequisites** (`35e794e`): native `InternalizeElement` name-walk
  exclusions (the Assassin background no longer meets 33 "Assassin"
  prerequisites); `ThemePowerRestriction` (a theme power can't be the only
  class power of its kind in an exact `$$CLASS` encounter/daily slot).
- **Power level scaling** (`65aa0c7`): native `AttackPowerModRepl` named
  cases and `ParseIncreaseLine` — Dragon Breath +4/2d6 at 11th, +6/3d6 at
  21st; Kelemvor's Judgment 2d12→6d12; Firepulse, Goring Charge, Warrior's
  Surge, Probing Strike, Hunter's Teamwork scale.
- **Self-modifies** (`672824d`): native load-time `modify name="this"`
  applied at content import (46 fields WotC never pre-filled: Divine
  Sanction ×36, Hyrsam Fiddle bard implement, Spiked Shield, Deck of Many
  Things/Whistle of the Wind slot, Clarifying Impact); conditional `this`
  targets the providing record; duplicate list-additions skipped (Hunzu's
  Divine Bolts "Lightning, Lightning"). Faervian keeps all five power
  sources (D091). Needs a content republish.

Verification: 1568 tests pass, typecheck clean; pack rebuilt; full
`parity:baseline`: unchanged except 4 Drizzt rows (Cross-Body Parry / Blade
Dance with Twinkle and Icingdeath, 1d8+7 → 1d8+14, 2d8+13 → 2d8+20): two
scimitars now count as dual wielding for the `DUAL-WIELDING:heavy
blade,light blade` Dexterity bonus, as the power text says; the older
save's rows omit it. Not accepted pending the owner's decision. Cache v71.

## Builder drops superseded rules evaluations (2026-10-28)

Picking Light of Truth in Hu's level-9 daily slot took minutes to apply on a
loaded machine. The editor sends up to three evaluations per edit to the one
rules worker, which ran every request to completion in arrival order even
after a later edit made it stale, so a backlog of discarded work delayed the
fresh result. The worker now queues `evaluate` requests and yields between
them, and a `cancel` message drops a queued one before it starts
(`rules.worker.ts`). `RulesWorkerClient.evaluate` and the memoizing
`RulesRuntimeClient` take an `AbortSignal`; a shared evaluation is cancelled
only when every waiting caller has aborted. `CharacterEditorPage` aborts the
previous edit's evaluations one microtask after the next set is requested, so
identical requests stay shared. A running evaluation still finishes. Covered
by `rules.worker.test.ts`, `rules-client.test.ts` and `app-runtime.test.ts`.
No evaluation semantics changed, so no cache bump. `rules.worker.test.ts`
mocks the rules engine and library summary whole: importing the real engine
took 3-4 s of the 5 s test timeout, so it timed out under full-suite load.
`CharacterSheetPage.editing.test.tsx` runs with a 30 s test timeout. Each
test renders the whole print preview (about 1,500 elements over ~6
development-mode React commits): 0.1-0.5 s idle, up to about 2 s under
three concurrent suites. A test that timed out kept running into the next
one through overlapping `act()` calls, so one timeout failed all 17 later
tests. The assertions are unchanged.

A persistent-cache hit on opening a character left the worker's per-level
prerequisite snapshots cold, so the first edit paid a full evaluation (~5 s
for Hu). The editor now calls `RulesRuntimeClient.warm` once per opened
character with the planning-horizon input: the worker evaluates it in the
background (no candidate catalogs), queued behind the visible evaluations,
so the UI loads as before and later edits reuse the warm snapshots.

## Player report: DV shows the off-hand weapon's to-hit (2026-10-28)

DV (Hybrid Swordmage/Warlock) showed +9 MBA / +12 Eldritch Strike where
legacy shows +13 with Aegis Blade. Native `AddLoot` names any equipped
off-hand item as `_INTERNAL_MainHandWeapon` (D20Workspace.cs ~3323), but
`CharLootSlot` (`-Module-.cs` ~19185) honours it only while no one-handed
item is equipped; the old power rows honoured it always, so the arms-worn
Wrist Razors became the main hand. D101's loadout resolver already fixes
it (Aegis Blade main: +10 / +13; razors off: +9 / +12); a `powers.test.ts`
case pins the DV shape. The parity comparison matched rows by weapon, so
the swap was invisible: `compareLegacyMainHandOrder` (`legacy-dnd4e`) now
checks that the first equipped cached row is the evaluated main hand
(native `comes_before` sorts the "Main hand" loot first), reported as
`main hand` counts and keys by `parity:baseline` (`1426b8c`). AC 24 vs 26
stays (old CBLoader Wrist Razors line; see the D102 entry). No evaluation
change, so no cache bump. Full baseline: no key changes, main hand 59/59
on 8 characters; accepted.

## Statlinks share type caps; Large-weapon proficiency (2026-10-28)

D103 (`9abfdb4`). As native `CalculateStatAddValue` does, a linked stat is
evaluated against its parent stat's type caps, so a typed bonus reached
through a link no longer stacks with the same type already on the parent
(`StatAccumulator` in `rules-engine/src/stats.ts`, which now also follows
native `AddStatValue`/`SetStatToZero` order and zeroing). The Swordmage
Warding content correction (D100) is retired: the untyped WotC record now
counts Warding once, and the typed correction would have given 0 under the
native rule. A pack audit found 24 link pairs that can differ (AC ←
Swordmage Warding, skills ← "X Misc", Passive Perception ← Perception,
defenses ← Shield Bonus, attack ← Combat Superiority); among the 43 sample
characters only DV changes on the uncorrected pack (AC 27 → 24, as with
the correction).

Large weapons (`02544d0`): native `IsProficient` gives no proficiency with a
Large weapon without `CanUseLargeWeapons` (Oversized, or One Size Larger when
not Small) and otherwise matches the name without " (large)". Modern used to
match "X (Large)" literally, so a Large weapon was never proficient even
with Oversized. Probe: Alysa Redfield with a Large longsword drops the +3
proficiency without Oversized and matches legacy with it. No sample has a
Large weapon. Cache version v66.

Verification: 1532 tests pass, typecheck clean; full `parity:baseline` after
both: no key changes (stats 3082/3124, powers 2015/2159, usage 744/756,
action 742/754, main hand 59/59); accepted for the rebuilt pack.

## Loadout applies the character's size; unwieldable weapons are an issue (2026-10-27)

D102 (part 2 of the Equipment-tab slot work, `cb945bd`). The evaluator
exposes `EvaluatedCharacter.loadoutSlotContext` (Small, Oversized, One Size
Larger, Ambidextrous) and the one loadout resolver applies native
`ItemSlot` size rules through `legacyItemSlot`: a Small character's
non-small versatile weapon fills both hands (amended 2026-11-04: it has no
"Wield two-handed" item and is wielded like any other weapon), One Size
Larger holds a two-handed weapon in one hand. A weapon the character can't
wield (Small with a two-handed weapon, a Large weapon without Oversized/One Size Larger) can still be
equipped and raises a house-rule character issue naming the weapon and why
(`unwieldableWeaponIssues` in `builder-diagnostics.ts`); its attack rows
stay, as native `BuildWeaponsList` lists every owned weapon. Staff and
Ambidextrous only change `SLOT:` matching, not placement. Export still
resolves without the size flags (best effort). Cache version v64.

Verification: synthetic tests in `loadout-slots.test.ts`,
`evaluator.test.ts`, `equipment-ui.test.ts`, `builder-diagnostics.test.ts`
and `EquipmentWorkspace.contextmenu.test.tsx`; 1526 tests pass, typecheck
clean. No sample character is Small with an equipped versatile or
two-handed weapon, so real-character coverage of the size rules is nil.

**DV (new player save).** Legacy AC 26 vs modern 24 is a stale content
revision, not the D100 correction: native counts Swordmage Warding once
(see D100), and the player's CBLoader still had the old Wrist Razors
`requires="Swordmage Warding" wearing="DUAL-WIELDING:"` +2 line the current
`07-darksun.part` removed. DV is now in the accepted parity baseline with
that known 2-point AC/Armor Class mismatch.

**Faster parity baseline.** Exhaustive candidate prerequisite checks
dominated evaluation (up to 4.7M checks per character); memoised owned-set
narrowing, a per-profile type index, cached `parseRules` and an ASCII fast
path for name comparisons cut a cold evaluation from ~40–55 s to ~8 s (app
evaluation benefits too; results byte-identical). `parity:baseline` runs
characters on worker threads (`--jobs N`, default by cores and free
memory): a full run takes about 2 minutes instead of ~19. Full run after
merging all of the above: no new or fixed mismatch keys; accepted with DV.

## Loadout drives the main hand, arms slot and two-handed use (2026-10-27)

D101 (part 1 of the Equipment-tab slot work). The loadout resolver moved to
`rules-engine/src/loadout-slots.ts` and is now what the evaluator reads:
`legacyLoadoutState` gives native `CharLootSlot` and the power rows the
holding alone in the main hand (was the raw `_INTERNAL_MainHandWeapon`), the
holdings worn in their `_AlternateSlot` (was the raw loot flag) and the
versatile weapons held in both hands (was the character-wide
`_INTERNAL_VersatileUsedTwoHanded`). Wrist Razors, a spiked gauntlet and
Dantrag's Bracers can be placed in their alternate slot in the Loadout
(never the double-click default; choosing it moves a placed copy). A new
per-holding `wieldedTwoHanded` field and `set-inventory-wielding` command,
offered as a right-click "Wield two-handed" item on a versatile weapon's
inventory row or loadout slot (`ItemContextMenu.tsx`), puts the weapon in
both hands and feeds the +1 versatile damage and two-handed requirements.
Imported holdings without exact slots are placed from the legacy
encodings as native shows them; export writes them back
(`withLegacyLoadoutState`/`legacyExportedBuild`). Cache version v63.

Verification: synthetic tests in `loadout-slots.test.ts`, `evaluator.test.ts`,
`powers.test.ts`, `item-fields.test.ts`, `inventory-holdings.test.ts`,
`legacy-dnd4e/index.test.ts` (export round trip), `equipment-ui.test.ts`
and `EquipmentWorkspace.contextmenu.test.tsx`; `pnpm vitest run packages
apps`, typecheck, lint. `pnpm parity:baseline` (not accepted): no stat or
power count changed; main hand 59/59 (Skye's two longswords keep the
named one first; DV's stale `_INTERNAL_MainHandWeapon` no longer puts the
arms-worn Wrist Razors ahead of the longsword). DV's AC 24 vs legacy 26 is
an old CBLoader Wrist Razors line, not D100 (see the entry above).

## Player report: Swordmage Warding counted twice (2026-10-26)

D100. A swordmage with a longsword and wrist razors got Swordmage Warding
twice (+6 AC): the record's two untyped AC lines (light blade, heavy blade)
both fired. A content correction types them "Swordmage Warding" so the
bonus counts once. The `SLOT:` selector now compares native `CharLootSlot`
(`legacyLootSlots`/`legacySlotMatches` in `rules-engine/src/item-fields.ts`,
with native `ItemSlot`'s staff, size and Ambidextrous adjustments) instead
of the raw `Item Slot`, so `SLOT:off hand` (Swordmage Warding's +3, Brawler
Style, Brawler Guard, Guarded Flourish, Improved Swordmage Armor) finally
matches a shield, an off-hand weapon, two of one weapon or a two-handed
weapon. A holding imported with the legacy `_AlternateSlot` loot flag
(wrist razors on the arms) uses the base's `_AlternateSlot` slot; there is
no builder control for that yet. Cache version v62. Expected AC for a
swordmage: longsword alone +3; longsword and razor in hand +1; longsword and
arms-slotted razor +3; rapier and razor +1; longsword and shield +1.

Verification: synthetic tests in `evaluator.test.ts` and
`item-fields.test.ts`, `pnpm vitest run packages apps`, typecheck, lint,
format and `scripts/check.sh`. A private probe over Geran Hulmaster's
variants gave the AC above; `pnpm parity:baseline` reported no mismatch
added or fixed (no sample character wields an off-hand item with an
affected feature), so the baseline was not re-accepted.

## Editable printed sheet, phase 2: reminders (2026-10-26)

Roadmap M5.75, D099, [`sheet-editing-plan.md`](sheet-editing-plan.md).
`withSheetOverview` (`packages/sheet-model/src/overview.ts`) now emits
`reminderCandidates` with provenance ids (`feature:<definitionId>`,
`item:<holdingId>`, `effect:<sourceKey>:<provider>`) and `defaultShown`:
detected reminders on, power-card riders (Action Point riders included; the
`actionPointEffects` special case and its policy are superseded) off, one
row per source in the source's own wording, and reminders another page-1
pane or the companion card shows never offered. `reminders` /
`summaryReminders` are the default-layout result, so default sheets change
only by dropping Action Point riders. `SheetLayout.reminders` stores
"show"/"hide" deltas (`withSheetReminderShown`; lenient normalizer;
vanished ids kept; Reset clears), and `applySheetLayout` resolves them
into `ResolvedSheetLayout.reminders`. In Edit mode a right-click on a
page-1 or continuation reminder row toggles it (no menu, no keyboard
binding); rows that are off stay in place, faded (no mark, owner);
View mode and print show only rows that are on. Toggling never
re-evaluates (jsdom test) and saves silently.

Verification: `pnpm vitest run packages apps`, typecheck, lint, format and
`FOURECB_SKIP_PRINT_CHECK=1 bash scripts/check.sh` clean. A private probe
over `sample-chars/` confirmed the only default page-1 change is Action
Point riders leaving page 1. `pnpm check:print` not run (headless Chromium
cannot start in the Nix shell); the owner checks the page visually.

## Editable printed sheet, phase 3: card ordering (2026-10-25)

Roadmap M5.75, D099, [`sheet-editing-plan.md`](sheet-editing-plan.md).
Built before phase 2 (reminders, done 2026-10-26, above). In the
print preview's Edit mode, pressing on a card and dragging it onto another
card, on any page, moves it there (native drag and drop on the existing
card overlays; a focus-coloured rule in the gap on the target card's left or
right edge marks before/after; the dragged card fades). Any card moves
anywhere, including Play data, Skills, Action Point, Second Wind and item
cards; hidden cards keep and change their place like any other. Drag only:
the owner dropped the planned Alt+Arrow keys (the app has almost no other
key bindings). The order is `SheetLayout.cardOrder` (deck card keys,
lenient normalizer drops non-strings and repeats), stored by
`withSheetCardOrder` only when it differs from the default deck order and
keeping stored keys of cards that left the deck after the key they
followed; Reset clears it. `applySheetLayout` merges it per plan §4
(`orderedCards`: listed cards in stored order, unlisted new cards after
their nearest default predecessor, vanished keys ignored) before print
cuts the deck into 9-card pages, and reports `defaultCardOrder`. Saves are
the existing silent serialized layout saves; a reorder never re-evaluates.

Verification: focused vitest (character-domain and sheet-model layout,
repository round trip, `CharacterSheetPage.editing.test.tsx` drag test,
`print-layout.test.ts` drop-rule CSS), `pnpm vitest run packages apps`,
typecheck, lint, format:check and `FOURECB_SKIP_PRINT_CHECK=1
scripts/check.sh`. `pnpm check:print` not run (headless Chromium cannot
start in the Nix shell); dragging is the owner's visual check.

## Player reports: background benefits, pact-blade damage, granted choices (2026-10-25)

A background benefit is marked `already-class-skill` (shown as a redundant
house-rule pick and left out of the default candidates) only when redundant
`UniversalClassSkill` grants are its only rules. Benefits that also add a
skill bonus or language (Beatrix's Luskan Benefit: +1 Stealth/Thievery; about
80 such benefits in the merged content) are ordinary picks again; 18
class-skill-only benefits stay marked.

A power row now applies one maximum per bonus type across both its implement
and weapon paths, as native `D20Workspace.PowerStats` keeps one
`att_type_max`/`dmg_type_max` list per row. Before, a pact blade's
"off-hand enhancement" transfer survived the weapon path beside Dual
Implement Spellcaster's: Beatrix's five Sword of the White Well rows were +2
high and now match legacy (38/38 power fields). Evaluation cache bumped to
v61.

A choice granted by an earlier pick on the same level (Hybrid Talent's class
feature) stays a later step of the granting pick's flow on its tab (owner
decision). Review now routes by the tab that presents the choice
(`presentedChoiceSection`, shared `presentLevelChoices` grouping) instead of
the choice's own type, which sent players to an empty Class tab; it opens
the flow and scrolls the step into view. A pick that opens a new flow step
scrolls to it the same way. Visual checks are in
[`visual-review-checklist.md`](visual-review-checklist.md).

Verification: `pnpm vitest run packages apps`, typecheck, lint and format
clean; `pnpm parity:baseline` unchanged on all 40 characters; Beatrix
`evaluate:character` 101/101 cached numeric fields; the Hybrid Talent flow
checked in a jsdom render of the Build tab on the private pack.

## Editable printed sheet, phases 0–1 (2026-10-25)

Roadmap M5.75, D099, [`sheet-editing-plan.md`](sheet-editing-plan.md).
Phase 0: the card deck order moved from the web app into sheet-model
(`sheetCardDeck`, `sortedPowerCards`) with stable provenance keys
(`power:<definitionId>`, `item:<holdingId>`, `item-set:`, `companion:`,
`play:`); evaluated item cards carry their holding id, and items whose
holding has `showPowerCard=false` stay in the model as `hiddenByDefault`
(the default deck still omits them). Phase 1: optional
`CharacterRecord.sheetLayout` with a lenient normalizer, saved by
`updateMetadata` without moving `updatedAt`; `applySheetLayout` in
sheet-model; the print preview's "Sheet: View | Edit" control and
`#/characters/<id>?preview=1&edit=1`; Edit mode's right-click hide/show on
every card (or Enter/Space/Menu key on a focused one; no menu, no visible
per-card button), with hidden cards always shown in Edit mode (header and
type bar kept, body marked "Hidden") and omitted in View and print
(`beforeprint` turns the reveal off); a toolbar Sections menu
(`SheetSectionsMenu.tsx`) with one checkbox per section — the overview with
its continuations, scratchpad, each reference group, the card pages,
session notes; none locked — replacing section right-click and the "Show
hidden" toggle, whose rows reorder by drag or Alt+Up/Alt+Down (stored as
`sectionOrder`, rendered in that order with chained page numbers) and
whose scratchpad and session-notes rows set how many copies print
(`sectionCopies`; both print unnumbered and take no page number); and
an arm-then-confirm Reset in the toolbar (the first cut's "Sheet contents"
checkbox panel was replaced the same day after owner feedback);
silent serialized saves with a retry alert on failure. Item cards toggle
the holding's `showPowerCard` flag, which never reaches evaluation input,
and the sheet page keeps layout and flags out of the evaluated character's
state (a jsdom test asserts one evaluation across toggles). Hidden sections
count no pages; numbering starts at 1 on the first printed section.
Phase 4 (optional extras) remains; phases 2 and 3 are above.

Verification: `pnpm vitest run packages apps`, typecheck, lint and
format clean. `pnpm check:print` not run (headless Chromium cannot start
in the Nix shell); the owner's visual check covers the panel.

## Task-list triage and quick wins (2026-10-24)

Investigation and complexity ordering are recorded in
[`tasks-triage.md`](tasks-triage.md). The original `tasks.txt` remains the
owner's report; its Divine Fortune item was corrected to **inactive saved
choice**, not missing choice; dormant picks are now silent in the UI and kept
for export (owner decision 2026-10-25, D043).

Success and non-actionable notices are silent (D098, 2026-10-25): the builder
no longer shows "Inactive saved choices" or "Matched by name on import"
(Diagnostics groups and their status badges), the import toast appears only
for warnings, applying a build preset no longer says "N choices applied", and
the sheet drops its "Authoritative rules evaluation" notice. The evaluator and
import report keep that data. Amended 2026-11-04: success is silent only when
its result is visible where the player is; Restore backup now confirms
"Restored N characters." on Settings, and a library import selects and scrolls
to the first imported row.

Action Point benefits now remain in "Remember in play" as well as on their
card. This owner-approved exception applies to self, ally and beast-companion
Action Point notes, including effects otherwise represented by conditional
modifiers. Ordinary power-card and conditional-modifier deduplication remains.
Feat reminder and reference titles use the plain feat name; selection and
class-alias metadata remains in the reference body. Verification evidence and
the remaining equipment/content work are recorded with the triage.

Battle Awareness and Arcane Prodigy now grant their existing encounter powers
(`content/corrections/9C-feat-powers.part`). The legacy builder never granted
them, so saved legacy power lists lack them; parity baseline unchanged.
Triage item 8 audited the remaining 99 limited-use feats without a power
grant: Blade Initiate now grants its existing Swordmage Warding feat power,
and 17 feats (two through Student of the Plague traits) gain structural
`ID_4ECB_POWER_*` records with original summaries (D089), each one card with
the right usage and action. The other 78 are riders, recovery, ritual, Action
Point or transitive grants. By owner decision Far Thought trades its permanent
telepathy for a Daily power card, and Coincidental Success and Secret of
Reawakening stay reminders. Native `power-replace` swaps (named gain, LOSE
category) now work; Blowgun Expert and Gythka Novice name their real powers,
Disrupting Shot gains its swap rule, and Power Strike is choosable with
Powerful Strike (its Category level is read when it has no Level field). Path of Destruction's feat power now carries the
feat's name. CBLoader parity clean; parity baseline unchanged. Some feats
still show both card and reminder (listed in the triage) pending a refinement
of the access-only reminder rule.

Loadout slots are single-sourced: the builder's resolver moved to
`sheet-model/src/loadout-slots.ts`, the sheet model projects its slots, and the
printed loadout no longer infers slots from authored Item Slot text (an
imported holy symbol now sits in the Holy symbol slot, not Off hand).

Inventory, loadout and wealth are one current state (D097, item 7): the
build's inventory is current holdings only, imported per-level loot is kept
verbatim as `inventoryHistory` for export, and stored characters migrate via
a format-3 build upgrade. Every surface and evaluation (any viewed level)
reads the holdings; legacy export writes history plus per-item deltas. Hu's
builder and sheet now agree with his LootTally (Symbol equipped, Gouge
carried, no Belt of Vigor); equipping the Gouge or buying and wearing Belt
of Vigor takes effect (surge value 17 → 18).

## Calculation-gap queue, conditional modifiers, new player saves (2026-10-23)

Continues "Player report: Oleander" below. Verification: `pnpm vitest run
packages apps` 148 files / 1417 tests, typecheck, lint and format clean at
`0c204fe`; public `scripts/check.sh` (print skipped) passed at `7a3cf95`.
`pnpm check:print` cannot run locally (Chromium in the Nix shell fails:
`libasound` needs GLIBC_2.43); CI's print job covers it.

**Tier 1, wrong numbers** (roadmap "Calculation-gap queue"; each finding
confirmed on a sample or probe character first):

- Row-wide `attack rolls`, `damage`, `damage rolls`, `<ability>:damage`
  (native `CalcGlobal`; typed Enhancement only above the item's own),
  `0d11b30`.
- Attack key-ability overrides (native `OverrideStat`, 11-step precedence,
  `DMG:`/`HALF-DMG:`/`!`/`*`, `_KeyAbilityAs`, dilettante/multiclass origin;
  `key-ability-overrides.ts`), `89590ba`. Also `modify select=` targets only
  that select's pick (Hystan's powers had all shown Encounter).
- Weapon `modify` overlays, native die steps, `[W] (off-hand weapon)`, Arena
  Training, equipment selectors (one resolver, `item-fields.ts`), `871b0d9`.
- Native power keyword channels and mundane implement rows, `c8669e2`;
  Sneak Attack Weapons, striker dice and Usage, `e2544c7`; hybrid armor
  proficiency only when both halves grant it, `7a3cf95`.
- A nameless `modify` targets the provider's most recent child (native
  `ProcessModify`), `f2bb532`. Gauntlets of Brilliance had made all of Geran's
  powers At-Will, Student of Battle all of Omin's Daily.
- `_ImplementAsClass` read as an alias of `_ImplementForClass` (Avernian
  Knight's Melee Implement; D091), `cf75a8f`.
- Staff Expertise on staff weapon attacks (a staff without a weapon part takes
  the Quarterstaff's `AddWeaponKeywords`), `fbe0821`.
- Decisions: D095 (companions take no character-wide bonuses; summons that use
  your statistics take all non-temporary ones; fixed-bonus allies only their
  own; familiars can't attack).

**Tier 2, conditional modifiers.** Conditional statadds and textstrings are
kept as recorded-but-unapplied contributions; conditional damage textstrings
show as power-card reminders; the `.dnd4e` writer uses legacy `conditional=` /
`String=` (`cd5f262`, `23b725d`, `375cddf`). Page 1's "Resistances &
Weaknesses" pane is now **Conditional modifiers** (screen-reader-only group
names), the Play data card gains Defenses/Initiative/Speed/Allies lines, and
builder stat-tile tooltips list each stat's entries (`fdaef9f`, `c8239e5`).
"Remember in play" drops a reminder that a more specific place already says in
full, including the Action Point and Second Wind cards (`5ff422d`).

**Parity check.** `parity:baseline` compares power usage and action type
(`5738b65`) and recognises newer healing-placeholder rows and psionic augment
base powers (`17c2af9`). Drizzt's Cutting Steps on close attacks is accepted
as an older-builder cache. All SampleHeroes were saved by an older builder;
`sample-chars/` are current-builder saves.

**New player saves.** 18 more files in the ignored `sample-chars/` (27
total). Import now:

- matches a saved ID the content lacks to the one same-named, same-type
  record, a renamed child through its matched parent's grants, and a trailing
  "(Class)" for one of the character's classes (D096; Settings → Importing
  characters, default on; matches silent in the UI since D098) — `93c7051`,
  `19cad84`, `8f450cb`. Erdan 11: 33 → 6 missing records, Max Unger 12: 32 → 5,
  Hunzu 10's items resolve (AC 31 → 34, as cached);
- seats a saved child only in a select of its own type, and warns about one no
  slot holds (`0635243`, `0c204fe`; KrizDevvon's Elven no longer fills the Deva
  ability-bonus choice);
- preserves saved picks whose slot a `requires` switches off, silently (D043;
  the "Inactive saved choices" notes of `ace6cb5`, `e8b6ffd` were removed on
  2026-10-25: Erdan 9, Beldin 3, Hu Sheng-Ming's Divine Fortune, KrizDevvon),
  including former-class picks the legacy builder still applies (Erdan's seven
  Invoker powers; owner 2026-10-29, D105; a short-lived warning, `e187bee`,
  was reverted).

Remaining differences on the new files are classified (triage notes in ignored
`tmp/triage18/`): one player's homebrew (TIV skills, DOMT items, Lunge, many
proficiencies; also Charisma for Constitution powers on that machine:
oleander's Feast of Souls, test_test's Diabolic Grasp), artifact-blade
proficiencies saved as weapons (Beldin, Erdan, Max, Trey), a different base
part set (house-ruled extra encounter powers, preserved as inactive),
KrizDevvon level 14's feats saved as illegal stubs, and Hystan_Original_7 saved
without the gear part. Ghost of the Past keeps its Language choice (the
records the players used omit it; both texts grant a language).

**Later the same day:** four more player saves (`copy of character`,
`tgretgtyrhv e`, `Valria`, `Sylestine`) joined the accepted baseline (31
characters). A power's flat damage bonus is read only from its damage
expression, as native `CalcDamage` reads the hit line up to its first
"damage" (`da275bc`, cache v55): 29 hit lines had added a follow-up rider
(Villain's Menace +4, Great Cleave, Warlord's Strike, Tactician's Favor, …).
1418 tests pass. Valria's ki-focus wrist razors and Sylestine's three gaps are
queued in the roadmap.

**2026-10-24/25:** native `BuildKiList` ki-focused weapon rows (`2f9566d`;
Valria 42/42); dice-less damage expressions ("Charisma modifier … damage",
"5 + Charisma modifier …") per native `CalcDamage`/`IsDamageRoll`, with
`:nonroll-damage` now read (`095daae`, `fbcaef2`; ~95 powers; Sylestine all
fields match); the parity check lists retired community power cards instead of
comparing them (`1b92954`); fixed-bonus summoned creatures take only creature
and power-keyed damage bonuses, plus `SUMMON.` stats (`ac996dc`, D095);
special-case evidence (`ea4db0c`). Cache v59. 1441 tests pass; the accepted
parity baseline covers 40 characters. Remaining open items are in the roadmap
queue: Tier 3, owner decisions, Hunzu's Divine Bolts (needs a legacy save),
the visual checks in `docs/visual-review-checklist.md`, and
`scripts/publish-content.sh` after the next deploy.

**Open:**

- Hunzu 10's Divine Bolts (legacy omits Eagle Eye Goggles' `ranged basic`
  bonus; the native trace says it should apply). Needs a same-profile legacy
  save to settle.
- Tier 1 item 8 (fixed-bonus ally damage, D095) and Tier 3; owner decisions
  listed in the roadmap queue.
- Content-update publish: `content/corrections/` changed since the last
  release, so `scripts/publish-content.sh` must follow the next deploy.
- Visual checks for today's UI are in `docs/visual-review-checklist.md`.
- Custom items are deferred to M8.

## Legacy parity baseline (2026-10-22)

Every difference between our engine and the legacy builder's cached sheets
on the 18 comparison characters (9 in the ignored `sample-chars/`, 9
SampleHeroes) is triaged. `pnpm parity:baseline` (`scripts/parity-baseline.ts`,
private corpus) now checks them: it evaluates all of them on a pool of
worker threads (`--jobs N`), writes per-character counts and mismatch keys to
`tmp/parity/latest.json`, and diffs them against the accepted
`tmp/parity/baseline.json`. A new key exits 1. `--accept` records a new
baseline. `pnpm evaluate:character` shares its comparison code
(`scripts/legacy-parity.ts`). A full run of 43 characters takes about 1.5
minutes with 8 jobs (it took 19 minutes sequentially before the evaluator's
prerequisite-check memoization: the exhaustive candidate lists re-check up to
4.7 million candidates per character across every replacement option).

Totals on `tmp/content/full-local.4ecp`: stats 1109/1130 → 1125/1146, power
fields 882/965 → 882/953.

**Provenance (owner, 2026-10-22):** SampleHeroes may be old saves.
Everything in `sample-chars/`, and the batches the owner supplies, was saved
by the newest legacy builder. "Content revision" is therefore not an
acceptable classification for a `sample-chars/` difference on its own. It
needs evidence that the saver's content differed from ours.

- **Oleander** is another player's character. Its save references 10 homebrew
  records that are in no copy of our corpus, so its saver's CBLoader parts
  provably differ from ours. Its differences are expected unless we get those
  parts. That includes Feast of Souls: the published power (also at
  iws.mx/dnd, power 4098) uses Constitution, so the cache's Charisma most
  likely comes from the saver's own content.
- **Hystan** (2 lb weight difference) is open again. If the saver used the
  owner's CBLoader setup, Camouflaged Clothing should weigh the corrected 6 lb,
  so check how we compose that part against CBLoader. To be re-examined with
  the owner's next batch of current-builder saves.

| Character       | Stats before → after | Power fields before → after |
| --------------- | -------------------- | --------------------------- |
| Aeofel          | 51/53 → 52/54        | 10/10 → 10/10               |
| Binwin          | 57/57 → 58/58        | 46/47 → 46/46               |
| Drizzt          | 61/61 → 62/62        | 62/63 → 62/63               |
| Geran Hulmaster | 55/56 → 56/57        | 46/58 → 46/58               |
| Japheth         | 56/57 → 57/58        | 32/35 → 32/34               |
| Jim Darkmagic   | 64/64 → 65/65        | 26/32 → 26/32               |
| Omin Dran       | 55/55 → 56/56        | 40/43 → 40/40               |
| Raidon Kane     | 54/55 → 55/56        | 24/39 → 24/38               |
| Young Raistlin  | 55/55 → 56/56        | 38/44 → 38/44               |
| Alysa           | 68/68 → 69/69        | 56/57 → 56/56               |
| chopper         | 68/68 → 69/69        | 90/91 → 90/90               |
| Hu Sheng-Ming   | 72/72 → 73/73        | 50/52 → 50/50               |
| Hystan          | 68/68 → 68/69        | 60/60 → 60/60               |
| idon tkare      | 62/63 → 63/64        | 30/30 → 30/30               |
| Oleander        | 64/78 → 64/78        | 82/112 → 82/112             |
| Piri            | 63/63 → 64/64        | 70/71 → 70/70               |
| Silaqui         | 68/69 → 69/69        | 70/71 → 70/70               |
| Skye            | 68/68 → 69/69        | 50/50 → 50/50               |

Changes (`54e2248`, `4fcc00b`):

- **Weight is compared as the sheet shows it.** Native `TallyLoot`
  (`D20Workspace.cs`, around line 378) writes the inventory weight into the
  `Weight` stat, and rules add to it. Our evaluated stat holds only the
  rules, and the sheet adds the inventory (`sheet-model` `inventoryWeight`).
  The old harness compared the rules-only stat, giving 1 vs 58 and 2 vs 113.
  It now compares the sheet's gear weight on every character, which is why
  each stats count gained one comparison. This was a harness bug, not a
  product bug.
- **Healing placeholder rows** (D094). Native `PowerStats`
  (`D20Workspace.cs`, around line 3889) writes a row for any power with the
  `Healing` keyword, even without a Hit line: AttackStat `Unknown`, no damage,
  half level as the "attack". These rows (Healing Word, Inspiring Word, Cure
  Light Wounds, Destined for Greatness, Invigorating Stride, Boundless
  Endurance, Longtooth Shifting, Unstoppable, Word of Comfort, Healer's
  Mercy) are now listed as legacy placeholders instead of mismatches. The
  writer already emits them on export.
- **Native exact increase lines.** `AttackPowerModRepl` (`-Module-.cs`,
  around line 23530) replaces `+N` with the 11th/21st values of five exact
  lines. We read only the first step, so Darkfire stayed +6 at 21st (now +8).
  Cache `v42`.

Remaining differences and their classification:

- **SampleHeroes predate the shipped content and the CBLoader parts.** The
  stock (`combined.dnd40.original.xml`) or older record gives the cached value
  every time:
  - Weapon Expertise is +2 from 15th level in stock and +2 from paragon in
    the parts. This explains Geran's 12 attack fields (18 vs 19).
  - Iron Will's cached +2 at level 14 is the pre-errata flat bonus (Raidon
    Will 29 vs 30).
  - The parts give Freezing Cloud 2d8 and Curse of the Bloody Fangs 3d10.
    Stock has 1d8 and 2d10, which match the cache.
  - The monk powers (Five Storms 1d6 vs 1d8, One Hundred Leaves 1d10 vs
    3d8, and five more) and Fireball (3d6 vs 4d6) have smaller dice in the
    cache than the 8/27/2010 stock records, which we match.
    Centered Flurry of Blows and Mental Equilibrium (`ID_FMP_CLASS_FEATURE_1545/1546`)
    are in no copy of the content. Without them, Crane's Wings loses its
    unarmed-strike proficiency (22 vs 19).
  - Magic Missile's rows (attack vs Reflex, 2d4) are the pre-Essentials
    record. The current one has no attack.
  - Dalelands (+1 Initiative, Geran) and Baldur's Gate (+2 Streetwise,
    Japheth) backgrounds carried rules in the saved revision. Every copy now
    has only Benefit text.
  - Eladrin's +2 Arcana/History (Aeofel) is stock. The parts replace it with
    a trait choice, which also leaves Aeofel and Skye incomplete. The parts
    also add Binwin's Dwarf trait choice and Armor of Resistance
    resistance-type choice, so Binwin is incomplete too.
  - The parts restructure Barbarian Agility's internal stat (idon tkare 1 vs
    0). AC and Reflex agree.
  - Darkfire's cached +4 at level 21 contradicts both the text and the
    recovered native table (+8). It is classified with the 8/27/2010 revision
    batch above, but this one is not proven.
- **Player characters with homebrew we lack.**
  - Oleander references 10 records in no copy of the corpus (DOMT Str/Dex
    items, three homebrew skills, a deity, two proficiencies, two TIV
    armors). The DOMT items explain Str/Dex and their cascade (AC, Reflex,
    Initiative, skills, basic attacks) plus Arcana +5. The missing gear
    leaves Weight unknown.
  - Oleander's Feast of Souls (and test_test's Diabolic Grasp) use Charisma
    in the cache because the player's homebrew `SGPWarlockAbilityOptionsBGUK.part`
    (cbloader.org Homebrew) rewrites 186 warlock attack lines to "Charisma or
    Constitution"; no native override applies and modern needs no change (2026-10-28).
  - Hystan's Weight 107 vs 109: Camouflaged Clothing is 4 lb in stock and 6
    lb in `40-gear.part`.
- **Engine gaps the samples don't exercise:** `OverrideStat` key-ability
  overrides stay queued (roadmap tier 1, item 3).

Owner question, executioner-fighter level 13/17/23 swaps: the dormancy is
correct. The level-entity `replace name="Power Encounter 13|17|23"` rules
require `!No Level N Encounter Power`. Each Assassin's Strike upgrade
(`ID_CDJ_CLASS_FEATURE_LV13/17/23_ASSASSINS_STRIKE_*`) grants that Internal,
so legacy offers no swap at those levels. The level-17 Bitter Harvest pick
is an artifact of the review harness. The engine ignores it. Spinning Sweep
held into the level-27 "Power to replace" list is correct.

## Player report: Oleander, and audit re-checks (2026-10-22)

A player imported `oleander_9.dnd4e` (level 9 Pixie Warlock; now in the
ignored `sample-chars/`). Fixed:

- **Implement damage** (`2575583`, cache `v37`). Dual Implement Spellcaster
  pairs hands like native `DetermineOffhand` and needs an arcane implement
  power; `_ImplementEquiv` items (the Vistani Buzuq instrument) are implements;
  `implement:damage(<augment>)` matches the augment bound to the row's item.
  See `docs/rules-engine.md`.
- **Owned unslotted loot executes** like native `ShouldExecute` (`9b8e67d`,
  cache `v38`): the unequipped Bag of Holding and the Siberys Shard augment now
  apply; slotted items stay inert until equipped.
- **Missing content** (`057b054`). Missing-definition issues use the saved
  name; holdings whose base or enchantment is missing get a "Content not
  installed" marker and an issue (error if equipped, warning if carried); a
  granted occurrence the pack lacks (homebrew skills, a homebrew proficiency)
  can be removed from Diagnostics, undoably, and leaves the export.

Oleander, legacy-cached parity on the private pack: stats 62/77 → 64/78, power
fields 64/112 → 82/112. Every implement power matches legacy except Feast of
Souls, where the save uses Charisma but every copy of the content (original,
CBLoader-merged, ours) says Constitution and no native override applies: the
save came from a machine with homebrew parts we lack (11 missing IDs). The
other remaining mismatches are the homebrew DOMT Str/Dex items, and Weight,
which the sheet totals from inventory. The other 17 samples are unchanged
except Silaqui, which gained one Weight comparison of the same kind.

**Why the coverage audit missed these.** Steps 1–4 checked presence, not
numbers. Step 5 marked Dual Implement Spellcaster handled because code
existed, marked dragonshard augments handled despite a "no augment slot model"
note, and never listed `ShouldExecute`, because it was keyed on field names.
None of the 26 legacy comparison files used these features. Follow-ups, all
private-corpus tools with reports in ignored `tmp/`:

- `pnpm audit:legacy-special-cases` (`3c29489`): 348 cases (137 new
  field-keyed ones). A handled claim needs evidence (a public test or a private
  sample) or is reported unverified; a note admitting a gap fails the audit.
  43 not handled, 37 partial, 16 unverified.
- `pnpm audit:modifiers` (`3d447ac`, `6754ad3`): probes every statadd, modify
  and textstring shape by evaluation. 1,272 shapes: 261 applied, 34 partial,
  932 ignored (mostly internal counters), 45 not probed.
- `pnpm audit:parity-coverage`: the 18 comparison files exercise 155 shapes.
- `pnpm evaluate:matrix` includes `sample-chars/` and defaults its pack
  (`036d46a`).

The ranked calculation gaps from these reports are queued in
`docs/roadmap.md` ("Calculation-gap queue").

Requested and deferred to M8: creating a custom item that travels with the
character (the player's Deck of Many Things bonuses).

## Owner review round 2 (2026-10-22)

From the owner's second pass through the visual review:

- **Library.** The detail pane is header-only, and there's no filter box and
  no content-update indicator (`0858ff1`). The identity line reads "Race
  Class N" (`0592d9e`). The labelled Settings action has no underline
  (`aa7e8a9`). The role line keeps multi-word sources and roles (`5134cee`).
- **Rituals.** Each "Learn X free" option says what its allowance covers, so a
  psion's two no longer both read "Psion" (`b2e2ef3`).
- **Builder.**
  - A trait package choice takes its feature's name, "Pact Choice"
    (`f7bea15`).
  - Class cards show About before Class features (`0a01180`).
  - Level-progression power swaps say what they are: "Swap a daily attack
    power", a one-line rule, numbered steps, and a "lost → gained" summary
    (`f1c1f0c`).
- **Detail cards** (`ed80ca9`, `732108d`):
  - One spacing rhythm: a block gap, a heading gap, and no element margins
    inside card bodies.
  - One-line prerequisites and inline short fields ("Level: 1").
  - The rhythm is enforced by `detail-card-spacing.test.ts`, a cascade audit
    over `appStyles`, with jsdom as a dev dependency.
- **Power cards.** A source's matching attack and damage bonuses are one line
  ("+1 to attack and damage rolls …") on print, panel and reminders
  (`9faffaf`).
- **Reference pages.** Feature rows drop a "Level N" their tag repeats and a
  sole class's name, and omit a dangling "one of the following … of your
  choice" lead-in (`3793ec3`).
- **Item names** (`e7ba7f6`, `0c8d551`, cache `v39`):
  - Holdings follow legacy `CharLootName` (`D20RulesEngine/-Module-.cs`
    ~20619–20740): an Artifact enchantment is named alone, otherwise the
    base replaces the first weapon, armor or implement word.
  - No holding is named "A + B" any more (3,049 such pairings before across
    the private pack, 0 after).
  - Deliberate D091 differences from legacy: "Magic Weapon +N" stays
    "Greatbow +N", not "Magic Greatbow +N", and a base the enchantment
    already names isn't repeated.
- **Visual review.** The checklist now gives Where / Expect / Wrong if steps
  for every item (`bf35993`), and the page's wrong steps are corrected
  (`aba6b10`).

- **Build-tab folding and pre-scroll** (a tester's report; `49b95e6`,
  `8554ab4`). Every filled table choice arrives folded to its pick, even a
  tab's only one, and leaving a tab by any route forgets the item opened
  there. Opening a filled choice scrolls its pick to the top row under the
  column header and sticky type band (it used to land behind the band in
  power and feat tables), aims at the topmost of several picks, and waits for
  candidates and layout instead of giving up. Visual check pending.

Queued in `docs/task-clarifications.md`: the power-swap chain evaluation fix
in `evaluator.ts`.
Open owner decisions are the **Decide** lines in the checklist (flavor
divider, summoned allies' Back to the Wall, class names inside feature names).

Verification: 1230 tests pass across character-domain, rules-engine,
sheet-model, legacy-dnd4e and apps/web, plus the web, sheet-model and
character-domain typechecks. Print checks were not run.

## Owner review round 1 (2026-10-22)

From the owner's first pass through the visual review and the new auto checks
(`pnpm review:verify`, `1687060`: 107 checklist rows verified
automatically, 44 left for the owner):

- **Content layering** (`6a05782`). `composeContentPacks` now overrides an
  entity whose ID differs only in case. A capitalisation-fixing correction
  made the composed profile fail validation ("Duplicate entity ID").
- **Detail panes.**
  - `4d4aa5c`: in a multi-card stack each card sizes to its content.
  - `06cd2af`: options granting benefits at several levels (pacts, themes,
    paragon paths, epic destinies) fold them into collapsible per-level
    sections. A folded section's bullets sit inside its clickable heading
    and hide when expanded. From level 11, benefits that depend on the
    paragon path get one section per path ("Legendary Hexblade (Levels
    11–20)"), and a chosen path hides the others.
  - Generic option cards now put Prerequisites before the description.
  - `05a377e`: class cards are headed "Arcane Striker", with a Key
    abilities row.
- **Builder tables** (`5ff311f`): every option shows its Short Description
  when it has one; the White Well pact had shown its long flavor text.
- **Weapons** (`555d6e6`, `a89dc68`): weapons are tagged with each of
  their groups, after Group overlays, and as "military" when their category
  says so, as legacy `AddWeaponKeywords`/`InsertList` do. Githzerai Blade
  Master's bonus now reaches the glaive, and, per Arena Training, the other
  arena weapon.
- **Summoned allies** (`74da1b4`, `9B-summoned-allies.part`): 22 hexblade
  and binder summon attacks written as "Beast's attack bonus" printed
  "UNKNOWN". They now use the published "your level + N vs. X" (from
  HotFK, Heroes of Shadow, and Dragon 393/406 via the compendium), which the
  engine resolves. An unresolvable attack prints "— vs X". The stat-block
  powers' own duplicate +N statadds are removed, so each bonus counts once:
  level + N, e.g. +30 for White Well at level 25 (`3b7b18c`; this also drops
  Shadow Lurk's +5, which was misaimed at the Wood Woad's attack).
- **Class card** (`6eae474`): the description opens with power source and
  role ("Arcane Striker. You wield …"), and key abilities get their own row.
- **Content fixes:**
  - the White Well pact lists the Legendary Hexblade features White Well
    characters are actually granted (`_1D`–`_6D`);
  - nine executioner attacks name their weapon (`bbefdd2`);
  - Rose Scythe of Chauntea is an implement for divine and primal powers
    (`c5ae1a6`; D081 amendment `d5e5329`).
- **Evaluation cache:** v36.

Open:

- Weapon-requirement gaps outside the executioner, not yet fixable: Zadatl
  Grab/Control, Tiger Jump/Slashing Frenzy (expressible); Crescendo Sword, the
  cleric "simple weapon" powers, Wrathful Lightning/Thunder of Justice and
  Shield Block (need new selectors).

Verification: 1266 tests; `audit:coverage` and `audit:requires` clean.

## Visual-review harness (2026-10-22)

`pnpm review:build` (`d1e70bd`; scripts/build-visual-review.ts,
visual-review-plan.ts, visual-review-page.ts) synthesizes review characters
from the private pack and writes the following to ignored
`tmp/visual-review/`:

- a restorable backup, with fixed `visual-review-<slug>` IDs;
- a re-ID'd copy of the content pack;
- `index.html`, grouped by character, with deep links into the dev server
  and a checkbox per checklist item.

It reads `docs/visual-review-checklist.md` on every run and reports unmapped
items; all 69 are mapped.

Fixed after building it (`ddf2357`, `2b45fe7`, `cb1f7ec`, `87d8179`,
`4be5e16`, `f66004b`):

- **Backup restore.** Legacy per-level loot entries are changes, not totals:
  removals are -1, an unequip is equip -1, and equipping an earlier purchase
  is 0/+1. `isCharacterRecord` rejected them, so a backup containing 6 of
  the 8 sample characters failed to restore. A slotless entry now only needs
  whole numbers; concrete holdings stay strict. All 17 sample characters and
  heroes round-trip through backup and restore.
- **Hybrid identity.** `sheet-model/src/class-identity.ts` names each hybrid
  by its base class, and subclass hybrids by their own class (Hybrid
  Blackguard → Blackguard): "Warlord / Fighter". The builder sidebar too.
- **Reserve Maneuver / Martial Versatility errors** came from the matrix
  generator choosing a feat with no possible power. It now backs out such
  picks. The full run has 0 errors and 0 incomplete sheets.
- **Beast candidate preview** includes the candidate's own statadds (a
  sentinel candidate shares surges).
- **Harness rebuilt** with all 17 characters, including Hu and Piri. 69
  checklist items, 0 unmapped.

Open (external library code): the library table's Class column likely reads
"Hybrid" for hybrids. `characterMetadata` in `character-repository.ts`
takes the first Class element; it could use `characterClassName`.

Intended incompleteness (2026-11-04): an import spec may set
`expectComplete: false`; `review:build` then prints "incomplete (intended)"
and counts it a failure only if it comes out complete. Zilvra uses it: the
save (level 9, made on stock content and complete on its stock profile)
never answered the full pack's Armor of Resistance +2 damage-type select,
the open choice its review item checks. Its INCOMPLETE report was a
harness false alarm, not a regression of the
2026-11-04 swap work: the save evaluates identically at `026d9ef`, and every
save's complete/incomplete and error-count annotation in `parity:baseline`
matches between `026d9ef` and today.

Item-choice wording (2026-11-04): an item's open own choice names the item
and what to choose, never the select's internal type. rules-engine
`itemChoiceName`/`itemChoiceHeading` (build-projection.ts, re-exported by
`item-choice-pages.ts`) are the one wording for the Shop picker, the
Equipment right-click menu and the issue: the authored label ("Choose
Resistance Type") or "Choose <type>", and an unlabeled "Class Feature"
select (Armor of Adaptable Resistance, Harper Pin) reads "Option"/"Choose an
option" instead of "class feature". Zilvra's issue is "Leather Armor of
Resistance +2: Resistance Type" with the detail "Choose Resistance Type for
Leather Armor of Resistance +2: right-click the item on the Equipment tab."
(was "This item's required choice has not been made…"), checked by
`review:verify`. The engine's `choice.required` diagnostic (not shown in the
app, which builds its own issue) says "Choose Resistance Type for Armor of
Resistance +2." for an item-owned choice (was "Required Class Feature choice
is unresolved."); other choices keep their message. Cache v108.

Choices named from their candidates (2026-11-04, follow-up): one wording
source, rules-engine `choice-wording.ts` (`choiceName`/`choiceHeading`;
`itemChoiceName`/`itemChoiceHeading` delegate to it), names a choice of an
internal container type (Class Feature, Racial Trait, Trait Package,
CountsAsRace) without an authored label from what its candidates share, at
runtime with no pack field: names that differ only by an ability ("Ability
Score"), a damage type ("Damage Type") or a defense ("Defense"), else every
candidate's only rule granting one power, feat or proficiency; otherwise
"Option". Full pack, unlabeled selects of those types: items — Armor of
Adaptable Resistance +1…+6 (6) "Option" → "Damage Type", Harper Pin (heroic
tier) (3) "Option" → "Power"; non-item Class Feature — Ability Score 60,
Damage Type 15, Defense 21, Power 10, Feat 2, Proficiency 2, Option 162;
Racial Trait — Ability Score 9, Damage Type 4, Defense 1, Power 1, Option
24; Trait Package — Option 11. The engine's item `choice.required` message
uses the candidates too ("Choose a damage type for Armor of Adaptable
Resistance +1."); cache v109. Non-item open choices: the issue title uses
the Build tab's heading (`contextualChoiceName`, which now also covers
Racial Trait and CountsAsRace selects and falls back to the providing
feat/power/race; else the presented type, so "Power Daily 1" reads "Daily
Power"), and the detail reads "Choose an option for Fighting Style." /
"Choose a language for Linguist." / "Choose a feat." (`choiceWording` in
builder-ui.ts) instead of "This required choice has not been selected.".
The Build tab's option-table name column and choice-flow step headings use
the same name ("Option", "Damage Type") instead of "Class Feature". Across
the sample and SampleHeroes saves with every choice treated as open:
internal-type Build headings 114 → 0, issue titles showing an internal or
raw type 832 → 0, generic details 3299 → 0. `review:verify` checks
Sylestine's Hybrid Talent wording and the two items' headings.

## Beast companion card (companion proposal, slice 2; 2026-10-21)

Commits `36c0188`, `1df9924`, `a31f505`. The matrix and audit script
changes landed in the orchestrator's `15f4992` (shared staging area).

- **Card.** `BeastCompanionCard.tsx` in the familiar/Play data frame. It
  shows defenses, health tiles (a sentinel's surges read "Yours"), abilities,
  speed and vision, the attack line, saves, resistances, trained skill totals,
  situational notes, traits and the command line; the description shows only
  in the builder pane (the printed card is mechanics-only and splits into
  stats and "<name> — Notes" cards when its rules overflow, D110 amended
  2026-11-04). It prints after Skills and before the familiar, and is the
  Companion choice's builder detail card. Candidates are previewed with
  `previewBeastCompanion`.
- **Name and appearance** inputs (`CompanionNameFields.tsx`) edit
  `_COMPANION_NAME`/`_COMPANION_APPEARANCE`: Name is a short inline field,
  Appearance a multi-line box like the Details tab's (2026-11-04).
- **Retraining.** A "Retrain a companion" option in the Retraining tab,
  mutually exclusive with feat, power and skill (Martial Power p. 42).
- **Beast power cards.** Headed "Beast +N vs AC". All-beast powers collapse
  the weapon table to one "Beast damage" line.
- **Notes filter** (owner decision 2). Only `BEAST.`/`COMPANION.` bonuses,
  and `ALLY.` ones whose condition names the companion.
- **Timeless Body.** The 13th-level sentinel damage overlay was overriding the
  25th-level one; it is now conditioned off at 25 (`99-companions.part`).
- **Coverage.** Companion and Companion Ability Increase are presented. Four
  beast companion matrix lines were added (L093–L096). The full run has 2
  unrelated `choice.required` (Reserve Maneuver/Martial Versatility).
  Animal Master and Quasit helpers stay deferred (associates, step 3).

Open:

- A candidate preview omits the candidate's own non-ability statadds; a
  sentinel candidate shows 2 surges until chosen.
- 2 `choice.required` errors on Reserve Maneuver/Martial Versatility.

## Domains, god fragments, item sets (owner decisions, 2026-10-21)

Commit `c958f77`; evaluation cache v33.

- **Domains.** The builder's deity card opens with "**Domains:** Love, Moon,
  Trickery" (`DeityDomains.tsx`). The Character Reference pages get a Deity
  entry after Background, with the same line first. Page 1 keeps the name.
  Shared helper: `sheet-model/src/deity-reference.ts`.
- **God fragments.** The fragment shows on the Awaken God Fragment row with a
  "Constant Benefits:" line. `god-fragment-card.ts` builds a power card from
  the fragment's own fields, detected structurally, with no copied prose.
- **Item sets.** Legacy `Sets`/`GroupSetCounts` were missing, so set
  benefits never applied. `rules-engine/src/item-sets.ts` now applies the
  unlocked benefits, counting equipped pieces (a group set also uses its party
  count). This is a rules change for characters with 2+ equipped pieces of a
  set. Following legacy `PowerCardItemSetInfo`, each set with an owned piece
  gets an orange Item Set card after its last piece in the deck, with unlocked
  benefits marked. Equipment and Shop show it as a panel card.
- **Registry.** Domain, God Fragment, Item Set Benefit and Deity are now
  presented. No registry gaps remain except Associate (deferred).

Open:

- **Party pieces** (`4e6812c`, owner decision). A group set's builder panel
  card (Equipment and Shop item detail) has a "Party pieces" number field. It
  writes the `<set> Set Count` textstring through `set-text`, and clearing
  it returns to unset. When unset, the printed card shows "Party pieces ___"
  to fill in by hand and lists every benefit with none dimmed. The textstring
  is read only by the `itemSetPartyPieces` helper.
- The matrix never picks a deity, a god fragment or multiple set pieces, so
  these were confirmed on modified real data rather than in the matrix.

## Beast companion engine (companion proposal, slice 1; 2026-10-21)

Commits `6b52544`, `2a0571f`; evaluation cache v31.

- **Derived statistics.** `beastCompanionStatistics` (`derived-values.ts`)
  covers all 13 beasts at levels 1–30, from the legacy formulas and the owner
  answers. Bonuses are `ALLY.` + `COMPANION.` + `BEAST.`.
  - abilities: the `Companion.*` stats
  - defenses: field + level
  - HP: base + level × per level, or your bloodied value for the sentinel
  - surges: 2 + bonus, or shared
  - attack and damage: `[B]` + modifier
  - skills: ability modifier + half level + 5 if trained (PHB p. 178; DMG2
    p. 27; consistent with the Monster Manual)
  - situational bonuses as notes

  The result is stored as `EvaluatedCharacter.beastCompanion`, with the
  beast identified structurally.

- **Beast powers get numbers.** In `powers.ts`, the beast's attack bonus,
  `[B]` and "beast's X modifier" are filled in, with `attacker: "beast"`
  on variants.
- **Content** (`99-companions.part`):
  - the 11 community "Companion: X" cards become inert;
  - the 11 companion records no longer grant the 1,515 per-level helpers;
  - enclose the prey becomes a stat;
  - sentinel HP equals your bloodied value.
- **Verified.** Checked against the community tables: 325 of 330 rows agree,
  and the other 5 are the known typos.
- **Sheet model.** `SheetBeastCompanionCard` data comes first in
  `companions`. The print deck skips it until the UI slice.

## Mis-written `requires` conditions (2026-10-21)

Commits `67f4c36`, `130867b`.

- **Assassin's Strike (Hybrid).** The upgrades now require the power, and
  their selects are offered only to characters with it.
- **`pnpm audit:requires`** parses all 12,928 conditions with the engine
  grammar. It flags leading-`!` and similar mis-writings and fails on
  anything not fixed or allowlisted (73 deliberate, 0 unexpected).
- **17 conditions fixed** in `95-requires-grammar.part`:
  - Order Adept's PowersAsClass;
  - Spear Expertise [Arena Fighter] tiers;
  - the Githzerai Blade Master "GLAVE" typo;
  - Thundertusk Companion;
  - the Rose Scythe of Chauntea divine/primal implement bonus.
- **Grammar difference.** Legacy reads a bare inner `!B` as a lookup, not
  negation; corrections use `(!B)`, which both engines read the same way.

1200 tests pass; audit:coverage is clean.

## Known rituals, slice 2: free items and allowances (2026-10-21)

Commits `46621bc`, `f8df178`.

- **Free items** (legacy `GiveFreebees`). `rules-engine/src/freebees.ts`
  lists pending `FREEBEE:<id>` item gifts. The new `give-freebees` command
  adds each one at no cost, equipping it only into a free slot, and sets the
  `Given` marker. The builder runs it after an evaluation of the current
  build, folded into the triggering edit's undo step. A removed gift is never
  re-added. Examples: a wizard's Spellbook, a druid's or psion's Ritual Book,
  pact weapons, poison doses, a monk's Unarmed Strike. Student of Sword
  Magic's Spellbook is now data (`98` part), not code.
- **Free-ritual allowances** (owner answer 4). The structured
  `_FreeRitualAllowance` field is added in
  `content/corrections/98-ritual-allowances.part` for the Wizard Spellbook,
  Bard, Cleric, Druid, Invoker, Psion (plus a named pool), Alchemist,
  Practiced Prodigy and Wild Sage. `rules-engine/src/ritual-allowances.ts`
  counts free-learned entries per pool; granted rituals don't count. The
  Rituals tab (since D114, the Inventory) shows "N free … left" under each
  text. "Learn free" asks which
  pool to use when several fit.
- **Imported characters.** The 8 sample characters are unchanged. Four
  bundled heroes get only the `Given` marker for books they already own.

Evaluation output unchanged (v30). 1200 tests pass.

Open (minor):

- A gift can't be undone separately from its triggering edit; use Remove.
- Unslotted gifted magic items (e.g. Master of Secrets Workaround) are never
  equipped, as in legacy. Whether their equipped-only grants apply is
  unverified.

## Assassin's Strike upgrades, grant targets, Scholar (2026-10-21)

Commits `1a2b2ce`, `ba8b751`, `7fc3738`; evaluation cache v30.

- **Extra damage dice.** A `<power>:extra damage` stat of dice (e.g.
  `+1d10`) is summed per die size into `EvaluatedPower.extraDamage`, and
  the card shows one additional effect, "+Nd10 extra damage.".
  `97-hybrid-assassins-strike.part` rebuilds the hybrid assassin's five
  upgrade selects and all 15 upgrade records with this stat, without the
  copied Effect prose. Every level 7/13/17/23/27 choice can now be filled.
- **Grant targets** (`96-content-fixes.part`):
  - background association typos fixed, and the undefined Mul association
    dropped;
  - the Sorcerer-King pact ID fixed;
  - Serene Blade gets the military heavy blade group;
  - the community horse/simian/bear companion helpers that had wrong IDs are
    re-keyed.

  `audit:coverage` now fails on any unresolvable grant or select target: 0
  unexpected, 7 allowlisted, 1 case-only match.

- **Scholar.** The level-5 language choice's `requires` was written as
  `!A|!B|!C`; in the legacy grammar a leading `!` negates the whole rest.
  It is rewritten so a scholar lacking one of the three languages gets the
  choice, and none from level 10.
- **The 11 not-legal matrix sheets are legitimate.** They come from items
  handed out by rotation whose requirements aren't met.

Full matrix: 0 evaluation errors, 0 incomplete sheets, 1 never-fillable
choice (intentional), 0 audit problems. The 17 sample characters are
unchanged. 1138 tests pass.

## Character library table, detail pane and trash (2026-10-21)

`docs/character-library-proposal.md`, all of it. Commits `98d83ce`,
`f748323`, `d62b51e`. Visual review pending.

- **Trash.** Rows show the portrait, identity line and "Trashed N ago",
  most recent first. **Empty trash…** opens its own confirmation
  (`EmptyTrashDialog.tsx`) backed by `CharacterRepository.emptyTrash()`
  in one transaction.
- **Library.** A sortable table (`CharacterLibraryTable.tsx`, no filter
  box, its top level with the pane's) beside a sticky detail pane
  (`CharacterLibraryDetail.tsx`). The sort and selection are remembered per
  browser. The page header buttons are New, Import, Trash, Update, Settings,
  with one-word labels.
- **Detail pane.** Just a navy band: the portrait, identity, role line,
  paragon path, epic destiny, edited time, and a five-button action row.
  No stats and no content-update indicator (product-owner simplifications,
  2026-10-21; the builder's `update` status badge covers updates). The
  Play data card's stat body stays one shared body (`play-data.ts`,
  `PlayDataStats.tsx`) for the print card.
- **Metadata.** It now carries paragon path, epic destiny and the content
  revision, with existing rows backfilled on read (`metadataVersion`).
- **Library summary.** A disposable `librarySummary` on the metadata row
  holds just the role line (summary format 4). It is stamped with the engine version,
  `updatedAt` and the content digest. The builder writes it when idle after
  a converged evaluation. A missing or stale summary is evaluated live in
  the library's own rules worker (`library-summary` request, no powers and
  no sheet model), one at a time and never blocking the page, then
  backfilled. While it loads a placeholder bar holds the role line's place;
  on error the role line is left out.

810 tests pass (apps/web, browser-storage, sheet-model) after the
simplifications. Web and browser-storage typecheck and lint are clean. Print checks not run (user
visual review).

## Known rituals, slice 1 (2026-10-21)

`docs/known-rituals-proposal.md` §1, §2 and §4–§7. Commits `eec8a8d`,
`640924d`, `db22ff1`, `40a9db2`.

- **Model.** `CharacterBuild` format v2 with `known` entries, and the
  `learn-known` (pays like a purchase) and `remove-known` (no refund)
  commands. Saved characters migrate on load, from storage, recovery and
  backup. Known entries still reach the rules engine.
- **Granted rituals.** These are worked out after evaluation in
  `rules-engine/src/known-records.ts`: `grant type="Ritual"` and
  `FREEBEE:` stats, one per content ID, with the grant taking precedence
  over a stored copy.
- **Legacy files.** Ritual loot imports as known, keeping the original
  record. Export writes it back as loot, adding FREEBEE rituals with their
  `Given` marker (best-effort, D091).
- **Builder.** A Rituals tab after Shop:
  - the free-rituals text;
  - a Known list grouped Rituals / Alchemical formulas / Martial practices,
    with empty states;
  - Learn rituals (Buy / Learn free);
  - Remove for learned entries only.

  The three learning categories have left Shop, and old links redirect.

- **Sheet.** Learned references come from the known records, with
  "Granted by X" on granted ones. The on-screen sheet uses the D079 card.
- **Checks.** Piri's Animal Messenger appears once, granted by Druid, and
  round-trips. The sample characters' evaluations are unchanged, and the
  coverage matrix no longer flags granted rituals. No cache bump: the
  evaluation inputs are unchanged.

Accepted defaults:

- A Buy at price 0 is recorded as free.
- Export re-adds a FREEBEE ritual even if it was removed in legacy (D091).

Next slices: FREEBEE items (§3), then the structured free-ritual allowance
counter.

## Coverage matrix: engine fixes (2026-10-21)

Commits `dcc062a` … `5a8ec47`; evaluation cache v29.

1. **Picks no longer delete each other.** A candidate the character already
   owns is now ineligible ("Already owned"), as in legacy `UpdateArrays`;
   before, picking it made the slot reopen and flip-flop.
2. **Convergence.** Rule requirements ignore the owner's own children, as
   native `MeetsRequires` does. Gnome's Master Trickster and four wands no
   longer oscillate. A drop also suppresses grants of what it drops (Born of
   Shadow).
3. **Essentials power swaps fill.** Swaps provided by generated grants are
   now commandable in the builder's replacement editor (they could not be
   filled before). A swap offers only powers of its own category to lose
   (native `CheckReplaceElem`). A dropped named select is removed, not
   reopened (`VerifyDrop`). Only a live replacement displaces its target.
4. **Spellbook picks** save their class-granted provider, so they no longer
   land in the grabbag.
5. **Item and default choices** (e.g. the warlock's default Eldritch Blast)
   are commandable.
6. **Hybrid classes** show "A / B" on the Class identity line.

Full matrix run (pack `7c75a5c7a39f`, 512 characters, 788 sheets):

| Measure                | Before         | After     |
| ---------------------- | -------------- | --------- |
| Evaluation errors      | 463            | 3         |
| Audit problems         | 43             | 0         |
| Incomplete sheets      | 99             | 3         |
| Not rules-legal sheets | 85             | 11        |
| Gnome                  | not converging | converges |

`audit:native-workflow` now completes all 30 levels, complete and legal.
Legacy samples, bundled heroes and Beatrix are unchanged.

Still open:

- the Level 5 Scholar Feature language choice (one Gnome hybrid line);
- 11 sheets not rules-legal with no errors (L048 Bugbear Warpriest, L091
  Warforged Mage).

## Proficiencies and sub-choices on the sheet (2026-10-21)

Commit `3e61a5e`.

- **Proficiencies.** A Proficiencies pane on the Character Reference pages,
  after Worn/Held Items and Carried Items (not on page 1, per the owner). It has one line
  per kind: armor, shields, weapons, implements. A group proficiency collapses
  what it grants. Code: `packages/sheet-model/src/proficiencies.ts`.
- **Sub-choices on their parent feature's row** (owner-approved rule;
  `feature-choices.ts`). It works from the occurrence tree only, and shows
  in reference card headings, page-1 reminder labels and the screen features
  list. Beatrix: "Pact Choice: Fey Pact of the White Well", "Past life:
  Eladrin", "Luskan: Luskan Benefit", "Daily Power: Crown of Stars". On
  reference rows (`feature-titles.ts`) a leading "Level N" that repeats the
  level tag is dropped, and with it a single-class character's class name
  ("Level 1 Hexblade Daily Power" reads "Daily Power"; hybrids and
  multiclass characters keep it). A closing "You gain one of the following
  … of your choice." whose list is not printed is dropped too.
- **Registry.** New `choices` and `proficiencies` surfaces. Trait Package,
  CountsAsRace (when chosen), Background Choice and Proficiency are now
  presented, which the coverage matrix confirms on targeted lines.

Follow-up (`84715db`, `cd9bec3`, owner decisions):

- **Background benefit row.** Every character gets one, after the backgrounds,
  because the benefit belongs to all backgrounds together. This replaces the
  "Luskan: Luskan Benefit" attachment, and Hystan's and Hu's benefits now
  show.
- **Granted aliases.** CountsAsRace, CountsAsClass and CountsAsPact aliases
  show on their granting feature's row ("Dual Heritage: counts as Elf,
  Human"). Aliases granted by the race or class itself are counted as shown
  on the identity line.

Visual review pending. 1116 workspace tests pass.

## Coverage matrix: content and prerequisite errors (2026-10-21)

- **Missing grant targets** (`3b60f85`,
  `content/corrections/96-content-fixes.part`):
  - Blindsight vision now exists, covering Deep Delver, two items and a feat.
  - In the community part, the DMG2 companion classes' "Level 17 Encounter
    Power" records reused the level 13 IDs. The level 13 records are restored
    and the level 17 ones added.
  - Other dangling grant IDs found in the merged XML are not yet fixed:
    background-association typos, Bladesinger CountsAsClass, the Sorcerer-King
    pact, a two-handed heavy-blade proficiency, and community companion
    helpers.
- **Prerequisites of a choice's own pick** (`9dce3a2`): legacy
  `D20Choice::UpdateArrays` sets a slot's pick and its direct grants aside
  while checking legality. This is now ported, fixing Born of Two Races, Past
  Spirit, Moteborn's Primordial and treasure-hunter Skill Focus.
- **Deity-domain clauses** (`9dce3a2`): a deity's `Domains` lists Domain
  IDs, so no deity had ever met "worship a deity of the X domain". It now
  matches, and the prerequisite audit checks for it. Hu Sheng-Ming stays
  illegal: his deity Aurom has no domains, and legacy marks the same feat a
  house rule.
- **Evaluation cache:** v26 (`7694de8`).
- **Queued (owner decided: fix it):** Assassin's Strike (Hybrid) choices at
  levels 13 and 23 are empty after earlier upgrades, because the content lacks
  the upgrade records. Fix: add the missing upgrades as a structured
  extra-damage-dice field, printed on the card in our own words (no copied
  effect text, D089).

Verification: pack rebuilt (41 warnings); 1111 workspace tests pass; no sample
character's legality changed.

## Summoned creature commands share implement rows (D111, 2026-10-31)

Adjacent creature commands whose per-implement rows give the same numbers
print those rows once, under the last of them (sheet-model `withCommandRows`,
`CreatureCard.tsx`; the caption naming the commands was dropped 2026-11-05,
`2c82612`, D111 amendment). With 4
implements this fits Summon Thought Warrior (Augment 1) and Phantasmist
Stalker's actions cards at the 6pt floor (they were 105% and 102% by the font
model); Summon Emerald Terror stays the edge case (100% with 4 implements, 112%
with 5 that all differ). Synthetic tests in `summon-creature-card.test.ts` and
`CreatureCard.test.tsx`; `review:verify` checks Blade Angel's two commands
keep their own rows.

## Associates (D107, 2026-10-28)

Associates (54 records) print as associate cards in the companion card frame
(`59ed876..ac5f3ea`). The stat block is parsed once at pack build into the
versioned `_Associate Stat Block` field (no unparsed diagnostics on the full
pack); ownership is a `FREEBEE:<associate>` stat; every number comes from
`associateStatistics` in `derived-values.ts`; the duplicating community cards
are inert (`content/corrections/9F-associates.part`). Sylestine's blink dog at
level 12: HP 41, AC 27, F/R/W 25, Blinking Bite +17 for 1d8 + 6 (the
community card's hand-typed defenses were one level ahead). Still deferred:
hexblade summons (e.g. Lesser Planar Ally), Animal Master minions and the
Veiled Horde Shadow, which have no Associate record; an associate card in the
builder's detail panes. Players need a content republish.

Coverage audit fix (2026-11-06): `pnpm audit:coverage` failed with "Associate:
registry claims companions; code disagrees". The registry was right; the
audit's companions check (`scripts/audit-coverage.ts`) predated D107 and
accepted only familiars and the beast companion. It now accepts the Associate
type, and the audit exits 0.

## Prerequisite qualifiers scope over the whole list (2026-10-21)

Commit `1149276` (D091: correct meaning over legacy's mis-parse; each
difference is documented in 08):

- Trailing relative clauses apply to every alternative ("any axe, hammer, or
  mace that has the versatile property").
- "any" carries to later proficiency alternatives.
- A "from" head applies to the whole list: Ghost of Eventide is Rogue AND one
  of the regions. Each region is a background, and regions with no background
  stay unverified (D090).
- In "A, or B and C", the "and" stays inside the last alternative (Doomlord).
- Joined clauses ("21st-level wizard", "warlock with the fey pact",
  "affiliated with Cormyr") read as both requirements.
- "class that can use an implement" and "class that uses power points" are
  read.
- The Ghost of Eventide and Silverstar rewrites are removed from
  `93-prerequisites.part`; the parser reads the published text.

Results:

- 35 of 11,321 records' parsed prerequisites changed, all reviewed.
- Unverified clause uses fell from 121 (58 distinct) to 93 (45).
- Four new failing audit checks flag the previous parser.
- No sample character's legality changed.

Evaluation cache v24. 1095 workspace tests pass.

## Coverage audit, steps 3–4: generated-character matrix (2026-10-21)

`pnpm audit:coverage-matrix [PACK] [--levels=…] [--limit=N] [--only=…]
[--jobs=N]` (`0b92093`; shared helpers in `scripts/native-character.ts`,
`fdf42ec`) generates characters across every class, hybrid class, race, theme,
paragon path and epic destiny. It checks:

- that every active occurrence appears on a sheet surface
  (`apps/web/src/sheet-coverage.ts`);
- evaluation errors;
- choice reachability.

Final run, on pack `fc0d65b4aadb`: 511 characters, 787 sheets at levels
1/11/21/30, 23 minutes with 4 jobs, deterministic for a given job count.
Coverage of each option kind:

- classes 50/52 and hybrid classes 31/31;
- races 45/46 (Gnome doesn't converge);
- themes 85/119;
- paragon paths 384/579 (194 never eligible for any line);
- epic destinies 99/115.

Engine speed: `same()` in `expressions.ts` reuses one collator (`eb65054`),
with identical results, making evaluation about 5× faster.

Findings, ranked by characters affected:

- **Engine bugs:**
  - Picking a choice removes an earlier pick, e.g. level-21 feat choices
    flip-flop (32 cases; `audit:native-workflow` hits it at level 2).
  - Gnome, four wands and one feat stop a character converging.
  - Essentials-style required replacement power choices have no candidates
    (Controller/Defender/Leader/Striker, Binder, Blackguard, Hexblade).
  - Spellbook choices are left unresolved, and magic-item class-feature
    choices can't be made into commands.
- **Content errors:**
  - Missing grant targets: Deep Delver's blindsight, and the level-17
    companion-class features.
  - Assassin's Strike (Hybrid) choices point at the wrong category.
  - Default or granted picks fail their prerequisites (Born of Two Races,
    Past Spirit, Moteborn's Primordial).
- **Sheet gaps:**
  - not shown: proficiencies, CountsAsRace, trait package names, background
    choices, companions;
  - granted (non-inventory) magic items and rituals;
  - hybrid classes: the identity line shows "Hybrid" instead of the classes.
- 707 of 1,213 select rules were offered to some character, and none lands in
  the builder's Other section.

## Shared words and carried prefixes in prerequisites (2026-10-21)

Commit `31375bc`. Legacy splits at every " or " and reads each side alone,
carrying only the prefix's record type. The parser now does four more things:

- It carries a prefix's type to later comma parts and alternatives, so
  "trained in Bluff or Stealth" means Stealth training (65 uses).
- It distributes shared words across alternatives that don't resolve alone:
  "Any martial or divine class", and "proficiency with light or heavy
  shields".
- It drops ignored alternatives. "Nth-level or higher utility power" (8
  records) had been always met.
- It reads "<name> class" as a class requirement only when a class of that
  name exists, which fixes 14 silent always-fails (e.g. "divine class",
  "!Hunter class").

A dump of all 11,321 records' parsed prerequisites changed 75, all reviewed.
`scripts/audit-prerequisites.ts` gained four failing checks (and
`--parser=PATH`); they flag the previous parser and pass the new one.
Evaluation cache v23. 1087 workspace tests pass.

The three readings this left matching legacy were fixed next; see "Prerequisite
qualifiers scope over the whole list".

## Prerequisites never split inside a name (2026-10-21)

Commit `736503e`. Legacy splits prerequisite blocks at every comma and
" and ". It keeps only two exact phrases whole: Harper training and the Circle
of Smoke and Whispers. The parser now generalises that:

- It never splits inside a record name that contains a comma, "and" or "or"
  (`knownNameSpans`).
- It reads "training in any N of …" as the OR of every N-skill combination.

A dump of all 11,321 records' parsed prerequisites changed exactly 5:

- The two Circle of Smoke and Whispers records now hold one unverified clause.
- The three Harper of Legend class features now require two of the four
  skills; before, any one passed.

`scripts/audit-prerequisites.ts` now fails on a split inside a known name or
a legacy whole clause; it flags the old parser and passes the new one. The
Spellscarred Harbinger background's spellscar grant is verified on the
rebuilt pack. Evaluation cache v22. 1079 workspace tests pass.

## Story-membership prerequisites (D090, 2026-10-21)

Commit `d79eb12`; corrections only, in
`content/corrections/93-prerequisites.part`. Each clause is rewritten as
"<representing option> or <original wording>"; the existing OR semantics
(satisfied, else unverified, else failed) do the rest.

- **Harpers:** Harper of Legend's clause is met by the Harper Agent background
  or theme.
- **House Vadalis:** Vigorous Familiar's clause is met by any Vadalis
  background, as well as Mark of Handling.
- **Spellscar:** a new "Spellscar" CountsAsFeature
  (`ID_4ECB_COUNTSASFEATURE_SPELLSCAR`) is granted by Student of the Plague,
  its three Spellscarred-category features, and the Spellscarred Harbinger
  theme's starting feature. It meets 24 feats and Spellscarred Savant.
- **Circle of Smoke and Whispers:** stays unverified.

A before/after dump of all 11,321 records' parsed prerequisites changed exactly
the 28 targeted records. Not rewritten: the three Harper of Legend class
features. They have no `print-prereqs`, so a rewrite would change what
players read, and they are only granted, never chosen. No cache bump: the
content profile revision changes the cache key.

Verification: both directions checked on the real pack; 1067 workspace tests
pass.

## Legacy power and item requirements (2026-10-21)

Commit `94987ee`.

- **Power requirements.** `packages/rules-engine/src/power-requirements.ts`
  ports legacy `IsValidPowerCombo`/`IsRestricted`/`OtherRestrictions`
  branch for branch. A weapon power keeps only the weapon (and Unarmed) rows
  its Requirement allows. `content/corrections/94-power-requirements.part`
  gives 15 powers a hidden machine-read `_WeaponRequirement` the grammar can
  read; the published text is untouched.
- **Item requirements.** Legacy `MeetsItemRequirement`: an equipped item
  needing a living construct or a ki focus user, without the matching record,
  raises an `item.requirement-unmet` issue and makes the character not
  rules-legal. The shop is unchanged, as in legacy.
- **Versatile weapons.** An absent `_INTERNAL_VersatileUsedTwoHanded` text
  now reads as false, as in legacy. Natively built characters had been getting
  the two-handed versatile +1 damage on every versatile weapon.
- **Evaluation cache:** v21.

Verification: against all 8 samples' cached legacy PowerStats (122 powers),
extra modern weapon variants fell from 14 to 0, with no new missing variants.
Attack and damage matches are unchanged. 1065 workspace tests pass.

Follow-up (`8626be5`, owner approved): about 30 powers name specific weapons
or pairs (bola, net, "greatbow or a longbow", "rapier or a short sword", …).
Legacy's grammar can't read those, so they had no weapon rows.
`_WeaponRequirement` now also accepts selectors, read only from that field;
powers without it keep the legacy-exact path:

- `weapon:<id|name>`, which matches a magic weapon on that base and Large
  sizes
- `group:`, `property:`, `melee`, `ranged` and `thrown melee`
- `A & B` for weapon pairs, `A & free hand`, and `any`

`94-power-requirements.part` covers all 30 powers, and each now lists exactly
the weapons its Requirement allows. The sample characters' output is
unchanged.

## Legacy prerequisite grammar and aliases (2026-10-21)

Unverified prerequisite clause uses across the private pack fell from 650 (256
distinct) to 122 (59). Records with any unverified clause fell from 577 to 110.
Measured with `tsx scripts/audit-prerequisites.ts`.

- **Code** (`64783ff`). The legacy `SpecialCase` family was traced and
  ported into `prerequisites.ts`. It applies only to clauses that were
  otherwise unverified, and covers:
  - the decoded native prefix and suffix tables ("Follower of", "X racial
    power", "regional benefit", …);
  - Nth-level, race + class, "any"/"at least one X feat";
  - paragon multiclassing and the multiclass families;
  - armor and weapon proficiency forms, carried across comma parts;
  - owned-power checks.

  Names are keyed through `EXCEPTION_NAMES`. The evaluation cache is v20.

- **Corrections** (`c76a729`, `content/corrections/93-prerequisites.part`).
  It rewrites the machine-read `Prereqs` of 111 records with exact legacy
  aliases (D089), and `print-prereqs` is untouched.

Legality: no saved sample character became illegal. Piri and chopper farlund
are now legal; five warnings now pass.

Behaviour changes:

- "1 or more power points" is now unverified; it used to pass by mistake.
- Lorekeeper, Harper of Legend's skill pairs, martial/psionic paragon
  multiclassing and il-Yannah/Berronar worship are now actually checked.

Left unverified on purpose:

- Spellscar/Harpers/House Vadalis clauses (about 33). Legacy maps these to
  records nothing grants, so it always fails them. Pending an owner
  interpretation.
- About 45 granted epic-destiny features that have no `print-prereqs`.
- Dilettante checks and power points (engine gaps).
- Freeform prose and missing records.

Verification: 1046 workspace tests, format, lint and typecheck pass; the pack
rebuilds with 41 warnings.

## Coverage audit, step 3: legacy special cases (2026-10-21)

`pnpm audit:legacy-special-cases [PACK]` builds the inventory. Its decoder
and classifier are `apps/content-tool/src/legacy-literals.ts`, and the
reviewed statuses are in `legacy-special-cases.ts`.

- **What it reads:** it decodes every string literal in the decompiled legacy
  applications: native `data()` literals, C# literals, and CharacterBuilder's
  SmartAssembly-encrypted strings. That is 3,050 distinct literals.
- **What it finds:** it groups content-targeting literals by member, giving 206
  special cases. Each has a reviewed modern status:
  - 84 handled in code
  - 1 handled declaratively
  - 1 drift risk
  - 43 not handled
  - 13 out of scope (auto-build and wizard pages)
  - 64 generic
- **Drift checks:** it fails when two hand-maintained modern lists drift from
  the legacy literals: the boon types and the ignored prerequisite clauses.

Fixes:

- The boon list now matches legacy `RulesElementIsBoon` exactly, adding
  Battle Scars and Martial Training.
- Power-math IDs and names that were inline literals now live in
  `EXCEPTION_IDS`/`EXCEPTION_NAMES`.
- `content/corrections/92-legacy-special-cases.part` resolves the bare
  "Shifter" prerequisite (47 records) through a CountsAsRace alias granted by
  both shifter races. Unverified prerequisite clauses across the pack fell
  from 697 to 650.

Open for owner decisions, ranked:

1. The prerequisite alias table and clause predicates (650 unverified uses).
2. Power requirement restrictions on weapon variants.
3. Item requirements (living construct, ki focus user).
4. The psionic power-point model.
5. Exact level-increase damage lines and non-damage powers.
6. Extra encounter uses.
7. Arena Training and size-based wielding.
8. App gaps that overlap the coverage audit: God Fragment, the beast
   companion card, and Student of Sword Magic.

Verification: format, lint, typecheck and 1016 workspace tests pass; both
audits run against the rebuilt pack, which has 41 warnings as before.

## Coverage audit, steps 1–2 (2026-10-20)

`pnpm audit:coverage [PACK]` (`docs/coverage-audit-proposal.md`) writes
`tmp/coverage-audit/coverage.{json,md}`.

- **Registry check.** Every pack type is checked against the registry
  `apps/web/src/content-type-coverage.ts`: presented, applied, internal or
  gap. Sheet claims are verified against the newly exported
  `SHEET_FEATURE_TYPES`/`SHEET_IDENTITY_TYPES`, and the run reports each
  type's detail-pane renderer and builder section.
- **Reference-field scan.** It lists ID-valued fields, separates followed and
  plumbing fields, and computes how many references the detail pane shows as
  granted cards.
- **Public test.** A test keeps the registry consistent with the sheet's type
  lists.

First run on the full pack: 74 types, all classified; 98 reference fields, 36
not shown. Fixed along the way:

- Superior implements now get the item card.
- A revenant's past-life choice is filed under Race instead of Other.

Open gaps for triage:

- Not on the sheet: Domain, Background Choice, God Fragment, Item Set Benefit,
  Proficiency, Trait Package names, the past-life race, beast companions and
  associates.

Verification: format, lint, typecheck and 997 workspace tests pass.

**Detail-pane gaps closed (2026-10-21).** `apps/web/src/detail-stack.ts`
follows each card in the builder detail stack with:

- **The parts it names:** `Class Features`, `_PARSED_CLASS_FEATURE`,
  `_PARSED_SUB_FEATURES`, `_PARSED_CHILD_FEATURES` and `Domains`.
- **What it offers:** unconditional grants plus everything named in
  `Powers`, `_DisplayPowers`, `_ChildPower`, `Granted Powers` and
  `_DisplayWeapons`.

The walk goes at most three levels deep and shows each card once. This covers
paragon path and epic destiny features, theme level features, deity domains,
racial-trait and feature sub-options, and every power an option will grant,
including later-level ones. Equipment item details show conditional item
powers too.

The audit now measures the stack itself: reference fields not shown fell from
36 to 9. The rest are associates, companions and item sets.

Pending owner review:

- **Long stacks:** up to about 38 cards, for the Fey and binder pacts.
- **Flat stack:** a sub-option's power isn't visually nested under it.
- **"Granted" label:** choice options such as cantrips are also labelled
  "Granted".

Verification: 1004 workspace tests, lint and typecheck pass.

## Familiar card; trait package benefits (2026-10-20)

Player reports. A familiar had no place on the sheet beyond a community
"Familiar: X" power card, and a pact's builder detail pane listed no benefits.

- **Familiar card** (`docs/familiar-card-proposal.md`). Rules-engine
  `familiarSpeed`/`familiarDefenses` follow legacy `GetCompanionStat`
  (`ALLY.` + `COMPANION.` + `FAMILIAR.` bonuses) and the _Arcane Power_
  familiar rules (your defenses, 1 hit point). `sheet-model` builds
  `companions` from evaluated `Familiar` occurrences. `FamiliarCard` prints
  after the Skills card and is the builder's familiar detail card.
- **Content.** `content/corrections/91-familiar-cards.part` turns 93
  community familiar cards into inert Internal records. The Widow of
  Arach-Tinilith theme's spiderling, which existed only as such a card, becomes
  a Familiar instead. The file also hides nine empty duplicate familiars that
  the community part created by appending to misspelled IDs.
- **Trait packages.** Pacts, domains, virtues and bloodlines are followed by a
  card for each class feature in `_PARSED_CLASS_FEATURE`, then the powers each
  feature grants or names for display, including later-level ones. The White
  Well pact's "Star pact" summary is corrected.

Verification: the private pack rebuilds with no new warnings. A copy of Beatrix
with Arcane Familiar (Sprite) and Vigorous Familiar evaluates to a Sprite card
with AC +1 and speed 6, fly 6, and no "Familiar:" power card. All 103 familiars
produce a card. Format, lint, typecheck and 994 workspace tests pass. Visual
review of the printed deck and builder pane is pending.

## "Training in X" prerequisites; live house-rule legality (2026-10-19)

Player report: Ingi's Swift Recovery ("Training in Endurance") showed as
house-ruled though he is trained in Endurance. The prerequisite parser knew
"Trained in", "You must be trained in" and "You must have training in" but not
"Training in", so the check stayed unverified, which makes a character not
rules-legal. It now accepts that wording (27 entries use it; simple ones such
as Swift Recovery and Combat Medic now verify, while "training in any two
of …" stays unverified).

The saved per-pick house-rule flag could also disagree with the live check
(D087). A pick that only fails an unverifiable prerequisite is now saved
rules-legal, and a saved `houserule` flag on a choice counts only while the
live check still finds the pick ineligible. Evaluation cache bumped to v17,
then v18.
Verification: the supplied Ingi export evaluates legal with no unverified
prerequisite; new prerequisite, evaluator and `pickLegality` tests; format,
lint, typecheck and 970 workspace tests pass.

## Wallet: no automatic consolidation; clearer quick adjust (2026-10-19)

Player feedback (D086). Purchases and sales keep the coins held instead of
re-minting the wallet. Carried funds are still spent before stored, and a
shortfall breaks the nearest larger coin. The **Keep large amounts in gold**
setting is gone. A Consolidate button at the end of the quick-adjust tile
exchanges coins for the fewest of equal value up to platinum (diamonds kept);
it is disabled when there is nothing to consolidate. Quick adjust reads a bare
number as gold, shows its error in a bubble under the field, and every
changed coin count rolls its changed digits like an odometer. Verification:
format, lint, typecheck, build and 969 workspace tests pass; visual review is pending.

## Stylesheets split by surface (2026-10-18)

`apps/web/src/styles.css` (~7,900 lines) became 16 files in
`apps/web/src/styles/`, imported in order from `styles/index.css` after
`primitives.css`. Rules kept their order, and a clean production build of the
old and new sources produced a byte-identical CSS bundle. Tests read the
combined CSS through `test-styles.ts`. Verification: format, lint,
typecheck, 970 workspace tests and the build pass.

## Retraining tab and replacement candidates (2026-10-18)

Retraining is its own builder tab: an overview table of every level's retrain
with a per-level edit dialog (see the interface brief). Rules engine: what a
replacement (retraining, power swap) may take now has its prerequisites
checked at the replacement's level, like ordinary choices (they were never
checked, so e.g. an 11th-level wizard feat was offered to a character who
is neither), and the retrained definition itself is no longer offered
(Endurance → Endurance). What a retrain gives up never counts toward what it
takes (D084). Evaluation cache bumped to v15. Verification: 965 workspace
tests, typecheck and lint pass; visual review is pending.

## UI polish pass (2026-10-18, branch `builder-character-sidebar`)

Audit findings and decisions are in `CLEANUP.md` (Current pass, items 1–7).
D082: the browser installs `.4ecp` packs only; Settings → Advanced content
options (digests, quota, raw rules XML and directory import) is removed with
the web-only `legacy-rules-import` and `content-onboarding` modules. D083:
per-character print options are gone (cards always print; no blank HP or
monochrome); paper size is an app setting defaulting from the locale; the
library offers persistent storage in a dismissible banner. Settings uses
toasts (no success chatter), closes back to where it was opened (× or Esc),
and gains a Power cards section and segmented theme/paper controls. Builder
banners for missing content and failed evaluation became error issues. All
dialogs share one header/footer contract. Verification: web typecheck, lint,
format and tests pass; visual review is pending.

## Legacy power rows, healing, and saved grants (2026-10-19)

D081 amended and D088 added. Implement powers now list every owned weapon and
implement like legacy, marking `proficient`; the "Only show implements you're
proficient with" setting (default on) hides the rest on screen and in print,
and `.dnd4e` export writes them all. Weapon powers keep only weapons of the
power's range. Powers with neither an attack nor a Hit line get no rows;
Healing powers report a healing bonus as an additional effect per source, exported as
legacy's placeholder Unarmed row with `<Healing>`. Storm Pillar's damage comes
from the `_CalculatedHit` content correction. Healer's Lore, which has no rules in
current content, gets its older `ID_FMP_CLASS_2:healing` (+Wisdom modifier)
back as a correction, matching bundled hero Omin Dran's cached +2. Defense-keyed damage
(`will:damage`) applies to powers targeting that defense. Saved grant
children match grant rules by target, not position; race `Skill Bonuses`
and background `Benefit` text is no longer parsed. Hexblade (Beatrix): ID-keyed
combat bonuses now match, Weapon+Implement powers take the implement path, and
a rod deals ability-only damage on `[W]` powers (38/38 cached power fields).
A saved trait that newer content wraps in a selection container is adopted as
its selection. Hybrids meet class and class-feature prerequisites through
their CountsAsClass/CountsAsFeature elements, as legacy `CreateElementPrereq`
does ("warlord class", class IDs, "Battlefront Leader class feature"); rule
`requires=` expressions naming class IDs are not yet checked for hybrids. `.dnd4e` export now writes full power text, every
weapon field, and per-bonus `statadd` lines, which iPlay4e requires.
Evaluation cache bumped to v19. Visual review of the healing additional effects and the
new setting is pending.

## Implement power equipment (2026-10-18)

D081: Implement powers list only implements the character is proficient
with, weapons their implement proficiencies cover, and Unarmed (tooltip: no
implement); plain weapons are no longer offered. Evaluation cache bumped to
v13. Private check: Hu Sheng-Ming's implement powers now offer Symbol of
Hope +1 and Unarmed, Piri's Pure Spirit Totem +1 and Unarmed; the only cached
parity mismatches are the dropped legacy weapon rows; the other six samples
match exactly. Item implement metadata (`_ImplementForClass`,
`_ImplementForPower`, `_ImplementEquiv`, `_UniversalImplement`) is honored,
covering pact blades and similar items; cache bumped to v14.

## Builder character sidebar (2026-10-18, branch `builder-character-sidebar`)

D080: the builder header and level rail are replaced by a sticky sidebar on
every builder tab (large portrait, editable name, race/class/level, Play-card
stat arrangement with passive senses and score + modifier abilities). The
Build tab's "Level N ▾" heading opens a modal level plan with per-level
status, including on levels with no choices. Navigation cleanup: identity above
the sidebar box; funds in the sidebar on Inventory/Loadout/Shop; tabs Build,
Details, Loadout, Inventory, Shop (Overview removed, Diagnostics via status
badges); no app header (per-page Settings/Close/Character sheet icons). Sidebar
stats are unboxed and Play-card colored; funds are a coin-tile stat group on
every tab. Choice, details and detail
panes give their second column exactly one card width. Verification: 920
tests, typecheck, lint and build pass; visual review is pending.

## Unified builder and sheet cards (2026-10-18)

D079 implemented on branch `unified-cards`:

- Builder detail headers, power tables, overview, printed and screen cards,
  and sheet card order classify powers only through `sheet-model`
  `classifyPower`. The builder reads "Encounter 7" / "Feature" (Divine
  Sanction) with Utility-blue and plum-feature tones; No Action is distinct
  from Free with the `minus` icon and sorts after Free.
- The printed `PowerCard`/`ItemCard` are the only power/item renderers. Builder
  Build choices, granted/theme powers, Equipment, Shop and the screen sheet use
  them in a fluid `panel` layout from the same `SheetCard` projections
  (`authoredSheetPowerCard`, `createSheetPowerCardFinder`, `sheetItemCard`).
  A parity test confirms an owned power's builder card equals the sheet's.
- Cards show only the power tier for the character level (Build: the viewed
  level; Equipment: the current level) and the printed clause labels; the
  builder-only Damage/numbered relabelling is gone. Every builder card is the
  evaluated printed card with its weapon table (superseding D067's authored
  Build cards), honoring the equipped to-hit bonus print setting; the old
  variant selector is gone.
- Item prices and weights group thousands ("3,400 gp") on every card.
- Rules clauses keep [W]; the weapon table carries weapon-specific damage, and
  the "Replace [W] with the selected weapon's dice" setting is removed. Panel
  weapon tables keep attack cells on one line, giving spare width to names.
  Every weapon table hangs wrapped weapon names under their first word, divides
  every column and bolds each to-hit bonus so adjacent expressions stay apart.
  Column headings ("Dmg 2", "Attack 1") never wrap on any layout, so each
  number column is at least its heading wide and weapon names take the
  squeeze (owner, 2026-11-06).
- Every card's grid is one `minmax(0, 1fr)` column (`.print-reference-card`),
  so a nowrap line never sizes the column past the card: the Play data card's
  one-line name (f06f2834) had widened its column to the full name, carrying
  the whole stat body past the right edge of 26 of the 31 review characters'
  cards (Drow invoker: 413 px of content in a 235 px card; now 235/235).
  The name itself stays on one line through the shared one-line fitter
  (`one-line-fit.ts`, run by `PrintCharacterCard`): it shrinks from 13pt no
  smaller than the identity line under it (its computed size, 7.5pt), then
  truncates with an ellipsis, the full name in its title (owner,
  2026-11-06). `check:print` sets a longer and an overlong fixture name and
  fails if the card widens, the longer one doesn't shrink to fit, or the
  overlong one isn't truncated at the identity size.
- Panel cards lay out their bands like printed cards, so a wrapped secondary
  attack line starts with its target icon rather than a "·" separator.
- Builder and on-screen panel cards have dark-theme paper, ink and card
  colors (`--card-paper`/`--card-ink` tokens); printing and the print
  preview always stay light.
- Class, race, feat and other choice details use the printed card frame
  (title band, border, type bar) around the existing detail body.
- An enchantment without a physical base names the weapons/armor it fits.
- Removed: the builder's structured power/item body, embedded/composed cards,
  weapon variant panel, the screen sheet's own `Card`, and their CSS/tests.

Verification: `pnpm vitest run` (912 tests), `pnpm typecheck`, `pnpm lint`,
`pnpm format:check` and `pnpm build` pass through Nix. Visual review of the
builder panel cards, including their dark-theme colors, is pending with the
product owner.

## Shared derived values (2026-10-17)

Audit of numeric values shown in more than one place: totals read directly from
evaluated stats (HP, surges, speed, initiative, defenses, abilities, skills,
passives, attack variants) already had one source. Derived values now come only
from `rules-engine/src/derived-values.ts`: healing surge value (fixes the builder
header, which showed only the bonus, e.g. Ingi 1 instead of 17), bloodied (page
1 no longer prefers a stored bloodied stat over half max HP, matching legacy),
ability modifier and half level. Verification: 917 tests, typecheck and lint
pass through Nix.

## Universal action cards (2026-10-17)

Following the legacy CharacterSheetViewer special cards, printed cards now include
Action Point and Second Wind immediately after the play-data cards. Action Point
(Encounter (Special), free action, footer "Encounter power (Special)") lists the stacked
`Action Point`, `ALLY.Action Point` and `BEAST.Action Point` textstrings like
`ActionPointCard`; the evaluator now records every textstring contribution with
its source (cache v10) because same-named strings previously overwrote each
other. Second Wind is always synthesized like `SecondWindCard` (Utility,
Personal, healing HP / 4 + Healing Surge Value), and any content-supplied Second
Wind is dropped so it never prints twice; the card never depends on community
content. There is no race- or power-specific code: `modify name="Second Wind"`
overlays (matched by the overlay's recorded target name, cache v11) set the
card's action from the last `Action Type` overlay and print other fields as card
notes. Content errata live in the tracked corrections pack
`content/corrections/*.part`, merged by `scripts/build-private-content.sh` after
the CBLoader parts and their parity check: Dwarven Resilience becomes a trait
that makes second wind a minor action, and Stoneheart Warrior makes it a free
action. Other encounter powers whose own effect uses your second wind share its
single use (`sharedUsage: "Second Wind"`) and are grouped with it in the
scratchpad tracker without a separate heading; dailies keep their own tracking.
Other `(Special)` usages print a "(Special)" footer suffix, and Personal
ranges/targets use a person icon.

## Content updates and Game content settings (2026-10-17)

Characters stay pinned to their content. When the active content differs, the
builder raises a "Game content has been updated" warning through the ordinary
character diagnostics (header warning badge and Diagnostics tab, 2026-10-18;
previously its own banner) whose Review button opens a dialog that
lists, in player terms, stat and power changes, rewritten rules, selections the
new content no longer grants (removed on update; from
`previewProfileMigration().removedSelections`, which compares each provider's
grants in old and new content and has no false positives on unchanged content
across the sample characters), and missing entries, with a backup download.
Settings > Game content is one table of every installed pack in precedence
order (lower rows win), each with an In use checkbox, Replace… (imports a file
into that row's place and state, removing the old pack unless characters are
pinned to it directly) and Remove (confirmed inline with the number of
dependent characters), plus a single Import button that adds packs at the
bottom, turned on. Rows reorder by drag or arrow keys on the handle; group
(server) packs stay above imported packs, as the repository requires. Changes
apply immediately and report how many characters will be offered the update;
the order of packs that are off is remembered per browser. Duplicate pack names
are qualified with their ID. A browser with no active content starts on the
server-advertised group content, and a stale group pack offers "Use new
version". Digests, IDs, raw rules-XML import and storage diagnostics live under
Advanced content options. Verification: 925 tests, workspace typecheck, lint
and format check pass through Nix.

## Printed play-data cards (2026-10-17)

The card pages now open with two "Play data" cards modeled on the legacy builder
(teal frame): a character card (circular portrait, bold name, race/class/level,
ability tiles reading score–label–modifier, defenses, health incl. bloodied and
surges, initiative, speed, passive insight/perception, then senses, saves and
resistances) and a skills card whose column band serves as its header, with a
bottom-right trained key. Both use the shared stat tiles; they print whenever
power cards do. `defensive-text.ts` now holds the defensive clause wording shared
with page 1. Verification: 546 web tests, typecheck and lint pass through Nix,
plus product-owner print-preview review.

## Shared stat tiles (2026-10-17)

Page 1's combat band and the builder header now share `StatTiles.tsx` /
`stat-tiles.css` (em-sized; page 1 sets an 8pt base). The builder shows
Defenses / Health (Max HP, Bloodied, Surges, Surge HP) / Initiative / Speed in
page-1 order plus compact ability tiles, colored from the app theme; print keeps
its group palette and monochrome override. The deployment security-contract
test now requires security headers on every nginx location instead of a fixed
count. Verification: 544 web tests, typecheck and lint pass through Nix.

## M5.7 beta deployment checkpoint (2026-10-16)

Compose deployment, image-served advertised packs and `content-tool advertise`
are implemented and verified against a locally running container. Browser,
real-host, access-control and rehearsal steps remain; see
[`m5.7-beta-deployment.md`](m5.7-beta-deployment.md).

## Settings cleanup (2026-10-16)

Removed the obsolete "Color utility powers entirely blue" preference, its stored
key and CSS (see D071 superseded note). Display options are now grouped as
Display (theme), Builder & Equipment (flavortext, large gold amounts, compact
ability values, weapon dice) and Printed sheet (best ability, coin weight,
equipped to-hit bonus, action icons, card text size). Help text no longer refers
to the deferred character View. A follow-up style pass caps text width,
pairs each option with its described help text, uses a Smaller–Larger slider
(with an always-present Reset) for printed card text size, and flows the four
preference panels into two columns on wide windows. Verification: 544 web tests, web typecheck and
lint pass through Nix.

## M5.6 printable character sheet closure (2026-10-16)

M5.6 is complete as the printable character sheet. The product owner reviewed
the summary, scratchpad, references, power/item cards and Session Notes template
against real characters in browser print preview and accepted them. By the same
decision the unfinished interactive View sheet moves to M6 (mobile interface);
the builder's Character sheet tab and the library's sheet action now open print
preview through `#/characters/:id?preview=1`, whose back button returns to the
previous page. The synthetic dense-card overflow assertion remains in the print
check as an accepted known boundary, not a closure blocker.

Verification: `nix develop -c pnpm vitest run` (910 tests), workspace
typecheck and lint pass. The automated print matrix (`check:print`) was not
rerun for closure; in this environment Chromium only starts when an inherited
`LD_LIBRARY_PATH` (alsa-lib built against a newer glibc) is unset.

Remaining work: interactive View sheet (M6); invited-beta UI cleanup and hosting
(M5.7).

## M5.6 initial View and print-structure checkpoint (2026-09-30)

Scratchpad defenses strip (2026-10-16): Health now starts with a compact,
single-line AC/Fort/Ref/Will bar above its four health reference cells.
It uses the same calculated defenses as page 1, with 10pt regular-case inline labels and 11pt
values instead of the health cells' taller label-over-17pt-value layout.
Slate-blue and monochrome styling match the health pane; missing values remain
explicit em dashes. Verification: 87 focused overview/layout tests and the
production/PWA build pass through Nix. A focused Letter/17-surge preview was
rendered and visually inspected; the strip fits without changing the health
pane's outer height. The neighboring pane is titled Conditions; its right-hand
header note displays a known nonzero saving-throw modifier (e.g. +1 to saves),
omitting zero/unknown values. This label/header follow-up passes all 69 overview
tests and web typecheck through Nix, including positive/negative saves and
zero/unknown omission. No full milestone gate was rerun for this layout trial.
The subsequent regular-case/10pt-label styling adjustment also passes the 69
overview tests; no broader test run was repeated for that small visual edit.
The defense-icon trial was removed after owner feedback: the strip retains
text-only 10pt labels. The later health-cell color trial removes those icons too.
Verification: 87 focused overview/layout tests and web typecheck pass through
Nix; no broader print/milestone gate was repeated for this styling follow-up.

Scratchpad health-cell color trial (2026-10-16): Max HP/Bloodied/Surges/Surge HP
use muted green/rose/gold/blue tints respectively, with dark readable ink.
The defenses strip is now neutral gray, preventing a misleading color
association with blue Surge HP. This follows feedback that teal resembled
Max HP, lavender resembled Bloodied, and a lone gray health cell looked out of place.
All four icons are removed; label/number stacks remain centered, with 17pt
values and blank-HP writing space. The connected surge bar matches Surges gold.
Monochrome remains grayscale; page-1 groups remain unchanged. This supersedes
the beside-number/label and corner-icon trials and is for owner visual feedback.
Verification: 87 focused overview/layout tests and the production/PWA build
pass through Nix. The Letter/17-surge preview was rendered and visually
inspected. Public print assertions now expect four tints (grayscale in
monochrome) and match the surge bar/connector to the third cell, not Max HP.
The neutral-defense/blue-Surge-HP palette follow-up passes all 18 focused
layout tests and the production/PWA build; its Letter preview was inspected.
No full print/milestone gate was rerun for this styling trial. M5.6 remains open.

Balanced surge wrapping (2026-10-16): 18 surges is now the Letter-oriented
two-row threshold, yielding 9+9 (19: 10+9; 20: 10+10). Larger or narrower bars
use as many measured rows as needed, balanced evenly with extras on earlier
rows. Both rows share the same slot width; shorter rows remain left-aligned.
Sequential remaining-count labels and the explicit 100-mark safety bound stay
intact. This supersedes the previous fill-first/overflow-only behavior.
Verification: 85 focused overview/layout tests, web typecheck, focused lint and
production/PWA build pass. The public print fixture now has 18 surges and checks
9+9 explicitly; all eight Chromium/Firefox Letter/A4 color/monochrome overview
cases pass, including narrow-track reflow and restoration. The Letter preview
was visually inspected. Commands: Nix-wrapped focused `vitest run`, web
`typecheck`/`build`, `eslint`, and `node scripts/check-print.mjs --overview-only
--include-card-pages --firefox-scratchpad --scratchpad-preview`. The existing
full milestone/dense-card gate remains separate; M5.6 is still open.

Health tracker spacing (2026-10-16): gaps within death-save skulls and action-point
circles shrink from 0.1in to 0.04in; icon sizes and label/group placement stay
unchanged. Surge wrapping remains fill-first, overflow-only on subsequent rows,
not balanced; all rows retain the same segment width. This is a small styling
follow-up, not a change to surge counts, wrapping or tracking behavior.
Verification: all 16 focused scratchpad layout/style tests pass via Nix. The
full print/milestone suite was not rerun for this spacing-only edit.

Reusable notes-template follow-up (2026-10-16): Session Notes now follows all
reference and enabled card pages at the document's end. Its page-number element
is omitted entirely, and it does not advance any character-sheet page numbers.
The remaining pages retain continuous 1…N numbering. Recorded character XP is
no longer prefilled: Notes/Treasure/XP are blank ruled writing areas intended
for repeat printing; the right-aligned Date field remains. Identity/section
footer and pane styling are retained. Public renderer/PDF checks explicitly
verify this final unnumbered template rather than weakening numbered-page checks.
Verification: 68 focused overview tests, web typecheck, focused lint and
production/PWA build pass. All eight Chromium/Firefox Letter/A4 color/monochrome
overview PDF cases pass, verifying continuous numbered character pages followed
by exactly the unnumbered template, with no overflow or extra blank pages. The
updated template preview was visually inspected. Commands: Nix-wrapped focused
`vitest run`, web `typecheck`/`build`, `eslint`, and
`node scripts/check-print.mjs --overview-only --include-card-pages
--firefox-scratchpad --reference-preview`. No full milestone/dense-card gate was
rerun; M5.6 remains open.

BA-flag cache invalidation correction (2026-10-16): the preceding eligibility
change omitted the required engine-cache version bump. Version v8 results could
still be accepted from persistent storage with no `basicAttackKind`, so a fresh
private evaluation passed while existing browser sheets could omit the row.
`RULES_EVALUATION_CACHE_VERSION` now advances to
`evaluated-character-v9-2026-10-16-effective-basic-attack-flags`, invalidating
derived results only, not character/profile/content data. Runtime regression
tests seed old flagged-power projections without eligibility metadata and
require a fresh worker evaluation with the flag, including the former v8 key.
After loading the updated app, sheets recompute rather than reuse old results.
Verification: 129 focused runtime-cache/overview/power tests pass, including
old-v8-cache rejection and fresh BA-flag preservation. Web/rules typechecks,
focused lint and production/PWA build pass through Nix. No full print/milestone
gate was rerun: this changes cache identity, not layout or character data. The
connected browser tab could not be inspected because its control connection
timed out; reopening/reloading the updated browser document is still needed to
confirm the owner's live Hu sheet. M5.6 remains open.

Basic-attack alternatives (2026-10-16): owned powers with effective authored
`_BasicAttack` = Melee/Ranged now join the summary table. Active rule overlays
are authoritative, including Power of Skill; no feat-name/prose heuristic is
used. Typed `basicAttackKind` passes through evaluation and sheet projection,
remaining separate from equipment `basicAttackTypes` and hidden from printed
rules fields. Each flagged nonstandard power gets one row labelled only by its
power name, using eligible equipped/main-hand-first math with best-available
fallback. Ordinary MBA/RBA weapon alternatives and numeric ranking stay intact;
ranged implement powers are not rejected because their staff is a melee weapon.
The power's original ability and damage remain unchanged, not substituted with
generic Strength-based MBA math. Full riders/other weapon alternatives stay on
power cards. Cached recovery recognizes direct authored flags only; it does not
invent missing feat overlays.

Recovered `IsBasicAttack` and `BuildKeywordSet` show that effective BA flags also
qualify basic-specific numeric channels. The evaluator now propagates that tag
to attack/damage stat matching and conditional reminders, including feat-added
flags rather than only raw fields. Evidence is recorded in the legacy exception
notes. A read-only private Hu diagnostic using the current local pack finds
Overwhelming Strike flagged Melee with Power of Skill and unflagged after
removing that feat; its projected main-hand calculation is +12 vs AC, 2d6+8.
This is current-profile diagnostic evidence, not a same-profile legacy golden.
Public tests use synthetic rules/data only; private character/corpus artifacts
remain ignored.
Verification: all 340 rules-engine/sheet-model/overview tests, their three
package typechecks, focused lint and production/PWA build pass. A read-only Hu
evaluation confirms selected/deselected feat eligibility as described above;
this is separate from public tests. All eight Chromium/Firefox Letter/A4
color/monochrome overview print cases pass with no overflow or numbering loss.
Commands: Nix-wrapped `vitest run packages/rules-engine/src
packages/sheet-model/src apps/web/src/SheetOverview.test.tsx`, package
`typecheck`, focused `eslint`, web `build`, and `node scripts/check-print.mjs
--overview-only --include-card-pages --firefox-scratchpad --scratchpad-preview`.
No full milestone/dense-card gate was rerun; M5.6 remains open.

Shared tracker alignment (2026-10-16): Channel Divinity's encounter boxes align
to the top group-heading line, using the same top inset as the name cell rather
than centering through the multi-power row. Ordinary single-power rows retain
their existing alignment. All 82 focused overview/layout tests pass via Nix;
the full print/milestone suite was not rerun for this small alignment change.
No calculation, grouping, pagination or milestone status changes.

Notes date follow-up (2026-10-16): Date returns only at the right of the separate
Session notes pane header, reusing the 1.25in × 0.25in rounded handwriting box
and bold 10pt label. The combat scratchpad remains Date/XP-free. The header-note
slot supplies right alignment without a separate row. Renderer and print
assertions now distinguish the notes-page Date from the intentionally absent
scratchpad field. No page order, numbering or persisted character data changes.
Verification: all 67 focused overview tests and web typecheck pass through the
project Nix environment. The full print/milestone suite was not rerun for this
small header edit; M5.6's existing blocker is unchanged.

Shared encounter/session-notes follow-up (2026-10-16): Channel Divinity now
recognizes the authored Channel Divinity specific field, not just a keyword.
Inspection of the private original definitions for Ingi's two Channel Divinity
powers confirms Keywords contains only Divine while a separate field states the
shared limit; this explains the prior recognition failure. Both sheet-model
paths project explicit `sharedUsage` metadata without inventing a keyword.
Recognized members share one indivisible encounter row/box set, placed at the
earliest member's normal sorted position (owner-selected option 2). Within it,
powers sort by action then alphabetically, retaining action icons; utility type
does not override that internal alphabetical tie-breaker. Name-only matches
remain excluded.

Date and XP are removed from the combat scratchpad. A separate Session Notes
page follows it and any usage continuations, before references/cards. Most of
the page is ruled notes space; the lower row has Treasure and XP panes. Recorded
XP (including zero) is retained in the XP header when present. No Date field is
added. The page uses standard pane styling, identity footer and continuous
numbering; it is paper-only, not persisted session/XP state.
Verification: 188 focused overview/pagination/sheet-model tests, web and
sheet-model typechecks, focused lint and production/PWA build pass. All eight
Chromium/Firefox Letter/A4 color/monochrome overview print cases pass with no
overflow, including notes-page ruled-area/clearance/order checks and shifted
continuous numbering. Notes and scratchpad previews visually inspected.
Commands: focused `vitest run`, package `typecheck`, `eslint`, web `build`, and
`node scripts/check-print.mjs --overview-only --include-card-pages
--firefox-scratchpad --reference-preview --scratchpad-preview`, through project
Nix. No full milestone/dense-card gate was rerun; M5.6 remains open.

Scratchpad visual follow-up (2026-10-16): immediate interrupts now use Lucide
`trending-up`. Consumables uses the 20% item-gold/white combat-subheading tint
rather than the saturated title color; stock boxes/count controls right-align.
Channel Divinity investigation: existing `usageGroups` merges recognized members
across action types into one indivisible row with one set of encounter boxes.
Recognition currently requires an explicit comma-delimited Channel Divinity
keyword. A mixed-standard/free-action renderer regression test confirms sorting
alone does not split recognized members. Broader recognition and preferred group
placement are pending owner review; no Channel Divinity behavior changed here.
Verification: 76 focused overview/stock/action-icon tests, focused lint, web
typecheck and production/PWA build pass using the project Nix environment.
Print assertions now expect the muted header and right-aligned boxes; the full
print matrix was not rerun for these small styling changes. M5.6 remains open.

Consumables styling follow-up (2026-10-16): remaining-stock circles are replaced
by the exact square boxes shared by Encounter/Daily power tables. Pane borders
now match ordinary panes; only the header uses item-card gold. Rows use the same
item-category icon mapping as cards, preserving physical-base and composed-item
type metadata in both sheet projections. Parenthetical annotations are hidden
unless distinct owned consumable names would otherwise collide; exact duplicate
names alone do not force annotations back on. Shared immediate-interrupt icons
now use Lucide `zap-off`; the old octagon-specific scaling is removed.
Verification: 238 focused stock/overview/icon/style/item-presentation/sheet-model
tests pass, along with web/sheet-model typechecks, focused lint and production
build. The eight Chromium/Firefox Letter/A4 color/monochrome overview print cases
pass, checking shared box dimensions, ordinary pane borders, item icons, exact
stock coverage and pagination. Scratchpad preview visually inspected; the final
header-divider color reset uses the inherited pane rule and does not alter
geometry. No full milestone or dense-card gate was rerun; the known M5.6 blocker
remains unchanged. Verification used Nix-wrapped focused `vitest run`, package
`typecheck`, `eslint`, web `build`, and `node scripts/check-print.mjs
--overview-only --include-card-pages --firefox-scratchpad --scratchpad-preview`.

Consumable scratchpad feedback (2026-10-16): the rejected bottom-of-item-card
Remaining strip stays reverted. Session notes and Treasure & consumables blank
writing panes are removed; Date/XP retain a compact row below Health/Conditions.
Encounter powers occupy the wider left column, while Daily powers and then
Consumables stack independently on the right. The consumables header matches
item-card gold/yellow, with circles for stocks up to five and a remaining-count
box for larger/custom quantities. All owned consumables/ammunition qualify from
authored category/type/power metadata, including hidden-card items; names are
not guessed. Empty stock is omitted. Optional item type is preserved in both
sheet projections. All three tracking streams use measured pagination without
changing character/inventory data. The discarded card-strip trial remains
recoverable in Git history.
Verification: 83 focused overview/stock/pagination tests plus all 106 sheet-model
tests, web and sheet-model
typechecks, focused lint, production/PWA build, and all eight Chromium/Firefox
Letter/A4 color/monochrome overview print cases pass. Geometry checks cover gold
and monochrome headers, right-column positioning, circles/count box, exact-once
row retention and dense tracking continuations. Scratchpad preview visually
inspected. Commands: focused `vitest run`, package `typecheck`, `eslint`, web
`build`, and `node scripts/check-print.mjs --overview-only --include-card-pages
--firefox-scratchpad --reference-preview --scratchpad-preview`, all through the
project Nix environment. No full milestone/dense-card gate was rerun; M5.6 remains
open with its previously recorded dense physical-card blocker.

Inventory weight-noise follow-up (2026-10-16): unspecified/blank item weights
are omitted entirely, not rendered as zero or an em dash. Explicit numeric zero
and weight overrides remain visible. Native aggregate encumbrance semantics are
unchanged: known definitions without Weight still contribute zero to the total.
Verification: 77 focused overview/encumbrance tests and web typecheck pass.
The preceding Character Details column-heading removal is retained. No full
print/milestone suite was rerun for these small display changes.

Identity-header feedback (2026-10-16): the single four-column grid and its
internal gutter are replaced by two separately bordered, content-sized tables
side by side. Size/Deity/Alignment occupy the left table; Theme/Paragon path/
Epic destiny the right. The combined width cap, right alignment, wrapped values
and em-dash blanks remain unchanged.
Verification: 65 focused overview tests, web typecheck and production/PWA build
pass. Print geometry assertions now target the two-table structure; the full
print/milestone matrix was not rerun for this visual feedback change.

Paired identity-header trial (2026-10-16): page 1 now uses a right-aligned,
content-sized four-column identity table. Rows pair Size/Theme, Deity/Paragon
path and Alignment/Epic destiny. A 62% width cap leaves room for the character
name; label tracks fit the longest label and value tracks wrap only as needed.
Empty values remain em dashes. The three mechanical identity fields are removed
from the reference Details table; Gender/Age/Height/Weight/RPGA remain there.
This supersedes the prior pending status-line proposal and is for owner feedback.
Verification: 65 overview tests, web typecheck, focused lint, formatting and
production build pass. All eight Chromium/Firefox Letter/A4 color/monochrome
overview print cases pass with no overflow and continuous numbering. Added
geometry assertions check three four-cell rows in reading order within the
header. The generated summary preview was visually inspected. No full milestone
or dense-card content gate was rerun.

Coin-weight preference (2026-10-16): Settings now offers “Count coin weight,”
enabled by default, persisted per browser with session fallback when storage is
unavailable. Character sheets rebuild their model when it changes. Both evaluated
and legacy-cache encumbrance/load omit carried coins when disabled; wallets,
per-item weights, limits and character/export data remain unchanged. Unknown
money does not block gear-only encumbrance, but unknown gear still does.
The proposed page-1 identity status line is not implemented yet: its scope is
Size, Deity and possibly Alignment only, not physical-description trivia.
Verification: 195 focused sheet-model/overview/settings-contract tests,
sheet-model/web typechecks, focused lint, formatting and production/PWA build
pass. Tests cover default-on counting, off-state load changes, both projection
paths, custom money, unknown gear and unchanged wallets. A stale source-shape
assertion now follows the reference title variable introduced by the prior
footer refactor; its page-title requirement is retained. No print-layout or
full milestone suite was rerun for this calculation/settings-only change.

Inventory follow-up (2026-10-16): encumbrance now appears as a compact line
inside Inventory, replacing the separate pane. Each item cell has a muted,
right-aligned quantity-inclusive weight; per-row fractions are retained before
the native aggregate stock-weight truncation. Unknown weights remain em dashes.
Character Details remains in place pending the product owner's choice of a
page-1 status-line design; no header redesign has been implemented in this slice.
Verification: 168 focused sheet-model/overview tests, sheet-model/web typechecks,
focused lint, formatting and production build pass. Four Chromium Letter/A4
color/monochrome overview cases pass with no overflow and continuous numbering;
the updated Items preview was visually inspected. Firefox/full milestone gates
were not rerun for this refinement.

Final print audit follow-up (2026-10-16): all four requested corrections are
implemented for owner feedback. Items has a carried-weight/normal-limit/load
pane. Character Record opens with populated physical/identity details (Size,
Gender, Age, Height, Weight, Alignment, Deity, RPGA) before descriptive notes;
Size stays out of the page-1 identity header. Both evaluated and legacy sheet
paths retain these fields. Encumbrance follows the recovered native gear,
coin-weight, StrLoadAdjust and Weight Discount paths; see the sheet specification
for exact semantics and unknown-data boundaries. Private diagnostic Hu results
are 65/130 lb in both cached and evaluated projections; Ingi is 70/100 lb in
both. These are supplied-file diagnostics, not a new exhaustive same-profile
parity claim.

Reminder overflow now reuses page-1 category panes, inset descriptions and
multi-benefit bullets in measured two-column pages directly after the summary.
There is no large continuation title or reference-card restyling. Category
headings repeat when needed; an oversized indivisible reminder stays intact and
raises the existing overflow warning. Card margins now carry the same ruled
identity/title/page footer as the overview. Letter grids move upward 0.05in for
footer clearance; fixed sleeve sizes and inter-card gaps do not change. A4 card
placement is unchanged. The prior Date-box size/font/corner feedback is retained.

Verification: 193 focused sheet-model/overview/print-layout/scratchpad tests,
sheet-model and web typechecks, focused lint, formatting and production/PWA build
pass. The legacy-shape variant test now explicitly types its removed equipmentId
as optional (test-only typing repair; no runtime or assertion relaxation).
`node scripts/check-print.mjs --overview-only --include-card-pages --firefox-scratchpad --reference-preview`
passes all eight Chromium/Firefox Letter/A4 color/monochrome cases: 16 pages each,
continuous numbering, no overview overflow, fixed card sizes and footer clearance.
It verifies compact continuation panes with matching page-1 heading colors,
Character Details, encumbrance, and card-footer contents. An additional four-case
Chromium pass generated previews for visual review of Details, reminder overflow,
Items and card-page footers. Native Hu/Ingi diagnostics used the supplied files
and local private content; no private data is required by public tests.
The full milestone gate and known dense-card content-overflow assertion were not
rerun or relaxed. Owner review and that existing blocker remain; M5.6 stays open.

Scratchpad working-surface redesign (2026-10-15): The product owner accepts both
the first-page summary and scratchpad. The accepted scratchpad layout has
Health with a three-circle action-point tracker beside Effect/Ends, a full-width Encounter/Daily
tracking pair, then wider Session notes beside Treasure/consumables with XP. Slate pane headers, violet health
reference cells, encounter-red/daily-gray tracking headings and explicit grayscale
reuse the accepted visual vocabulary. Current/temp HP retain at least 0.7in writing boxes,
temporary effects six 0.42in rows. Redundant quick-reference/two-short-reminder
panes are removed. Surge hearts become markable segmented bars with boxes at
least as wide as they are tall, remaining-count labels inside every box
and deliberate aligned additional tracks. Unknown/very large custom totals remain
explicit; the existing 100-mark rendering bound is not a silent truncation.

Scratchpad Encounter/Daily lists sort by action (standard, move, minor, free,
reaction), then attack/non-utility before explicitly metadata-labeled Utility,
then alphabetically. No Action sorts with free; immediate interrupts and
opportunity actions sort with reactions; unrecognized actions follow known ones.
Shared-use groups stay intact, positioned by their first sorted member, with
members sorted by the same precedence. Item-granted powers participate too.
Sorting verification: all 30 overview tests, web typecheck and focused lint pass.
Scratchpad item-power names omit enhancement suffixes and parenthetical
heroic/paragon/epic tiers; full item names remain in the reference index and
underlying character data. The compact-name regression brings overview coverage
to 31 passing tests; web typecheck passes.
Scratchpad Health now mirrors the summary's four reference values (Max HP,
Bloodied, Surges, Surge HP) with tighter cell padding. Death-save skulls sit
beside their label rather than at the opposite edge of the pane; HP writing
areas and the segmented surge bar are unchanged.
Verification: 32 overview tests and production build pass; the refreshed-build
overview print check passes Letter/A4 in color/monochrome with no overflow,
including assertions for four health cells and left-grouped death-save skulls.
Page 1 ability names use regular weight, matching the other left-column table
labels; this isolated CSS adjustment does not alter values or layout structure.
Surge bars are continuous at all counts, with every box numbered from the total
down to one and no visual grouping gaps. Encounter and Daily panes share a row,
across the full page body, with Encounter receiving 1.5 times Daily's width.
A sole pane fills the available
width; containers below 3.6in fall back to stacked panes. Pagination measures the
actual narrow/wide row heights and uses the maximum pane height when adjacent,
rather than adding both heights. Full names, shared-use grouping and adjacent
overflow pages remain intact.
The redundant surges `X/day` marker is removed. Health and action points occupy
the upper left, Conditions the upper right; Treasure and Session Notes sit below
the full-width power pair. Their writing-area heights are reserved before power
pagination, so long power lists cannot consume those areas. Both hidden width
probes and visible trackers use full page width.
The full-width follow-up passes the same 43 focused tests, typecheck, build,
lint and eight Chromium/Firefox print-layout variants; the new assertions check
full body-width trackers and removal of the redundant surge count. The generated
preview was reviewed. Writing-area stability checks allow less than 0.5px of
subpixel rounding after Firefox reflows, rather than exact floating-point equality;
overflow, row completeness and reserved-area checks are unchanged.
The separate Action points & milestones pane is removed: milestones are not
tracked, and Action points has one 0.28in writing box beside Death saves inside
Health. The upper Health/Conditions panes stretch to matching bottom edges;
power panes remain full width and the other writing-area sizes are unchanged.
Verification: 32 overview tests, production build and focused lint pass; all
eight overview Chromium/Firefox layout variants pass, including matching upper
pane bottoms, exactly one small AP box and no milestone text. Generated preview
reviewed; no full milestone suite was run for this refinement.
Health's standalone heart/Surges heading is removed; the numeric reference cell
remains simply “Surges.” Death saves/APs are anchored at the bottom of the
stretched Health pane with normal content padding below, rather than leaving
an unused line beneath them. Surge tracking sits above Current/Temporary HP,
immediately below the numeric reference row so it is closer to the Surges total.
The surge bar has a pale violet backing with a short connector to the Surges
reference cell, matching its background (neutral gray in monochrome); individual
segments stay white for pencil marks. This replaces the removed standalone label
with a visual association rather than another caption.
Verification: production build and focused lint pass. The heading removal,
bar-before-HP ordering and bottom-tracker padding pass all eight Chromium/Firefox
overview layout variants; the final connector styling passes four Chromium
Letter/A4 color/monochrome variants and was visually reviewed. Assertions require
the backing/connector to match the reference-cell color. No full unit/milestone
suite rerun for these markup/style refinements.
Surge numbers now sit inside their boxes, removing the extra label strip below.
All bars label each box, counting down to the last box (one remaining), with no
separate zero boundary label; sparse numbering was removed after visual feedback.
The connector now spans the full width of the Surges reference cell rather than
a thin stem; the bar's backing has even vertical padding.
Verification: all 11 focused layout/surge tests and production build pass. Four
Chromium overview variants pass with assertions that labels stay within boxes
and connector width matches the Surges cell; the generated preview was reviewed.
Firefox/full milestone suites were not rerun for this refinement.
The subsequent every-box numbering change passes all 11 focused surge/layout
tests; its print expectation is updated, with no full print rerun for this
text-only follow-up.
Surge wrapping now derives column capacity from the actual row width, box height
and inter-box gap, replacing the fixed 18px estimate. Additional rows retain the
first row's column widths rather than stretching the last few boxes. Focused
tests cover the exact square-box boundary and 20/25-surges split over two rows;
the rendered regression narrows a track, verifies wrapping with width >= height,
then restores its original width and single row.
Verification: all 12 focused layout/surge tests, production build and focused
lint pass. All eight Chromium/Firefox overview variants pass, including the new
wrapping/restoration check. The every-box print expectation now compares DOM
strings with strings (previously numeric expected values); the numbering itself
is unchanged. No full milestone suite was run.
Scratchpad spacing/header follow-up: the surge bar-to-reference gap now matches
the 0.05in reference-cell gap, including the connector height. Current/Temp HP
boxes flex to consume spare Health height above the bottom trackers, retaining
their 0.7in minimum. Power panes use the same 1.5:1 split and 0.15in gutter as
the upper/lower panes. Encounter tracking uses fixed 0.22in square writing boxes
within each row, preserving their shape even beside multi-line power names.
The scratchpad now follows the reference pages' footer-only running layout:
name · race class level at left (ellipsis for long identities), centered
Scratchpad, and page number at right. Date now occupies the right side of the
Session notes heading, followed by a small bordered writing box. Page 1 uses
the same identity/title/number footer with Character Summary centered, replacing
its differing source-status note (source provenance remains on the page's
data-sheet-source attribute).
Optional summary/power-usage continuations also use footers rather than running
top headers; measurement probes use the same geometry. No standalone date row
occupies body space. The first-page identity header remains unchanged.
Footer/Date-placement consistency verification: 73 focused overview/scratchpad tests, web
typecheck, focused lint and production build pass. All eight Chromium/Firefox
Letter/A4 color/monochrome print cases pass, with continuous numbering 1–16
and no overview overflow. The scratchpad preview was visually inspected.
The full milestone gate was not rerun; M5.6 remains open.
Verification for this spacing/header follow-up: 45 focused overview/layout
tests, web typecheck, production build and focused lint pass. All eight
Chromium/Firefox overview variants pass the added gap, HP-fill, column-split,
square-box and session-header checks. The generated Chromium preview was
visually reviewed. No full milestone/card gate was run.
Action points now use three hollow circle marks, matching Death saves' three
skulls in size and spacing, rather than a single numeric box. This is a paper
tracking affordance, not a new calculated cap or persisted Play-state rule.
Encounter tracking columns alternate subtle vertical backgrounds;
the name column is unstriped and row stripes are removed. Daily now uses the
same table styling rather than horizontal row striping.
Verification: 33 focused overview tests and production build pass; four
Chromium overview variants verify three hollow AP icons and alternating tracking
column backgrounds with no name-column stripe. The generated preview was
reviewed; Firefox/full milestone suites were not rerun for this style follow-up.
Encounter tracking has ten numbered columns, and Daily has five numbered
columns. Their numbers sit in the colored pane-title band, directly aligned with the tracking
boxes. A shared width variable and matching header/body padding keep centers
aligned; screen-reader column headers remain but occupy no visible row. Both
retain vertical column stripes and an unstriped name column. Squares increase from
0.2in to 0.22in, with 0.26in column widths. Faint horizontal rules between power
rows span the name and all tracking cells, guiding the eye without restoring
row backgrounds. Column widths are set through a colgroup. Both tables share
one renderer and measured row/heading pagination; encounter and daily measurements
are scoped independently so daily rows cannot be counted as encounters.
Shared-use groups remain one encounter tracking row.
Verification: 71 focused overview/scratchpad tests, web typechecking, focused
lint and production build pass. Four Chromium overview print variants verify
1–10/1–5 headers, vertical stripes, horizontal dividers, and complete measured
dense-tracker continuation without overflow. Scratchpad preview visually inspected;
Firefox/full milestone gates were not rerun.
The merged-title-band follow-up passes the same 71 focused tests, web typechecking,
lint/build and four Chromium overview variants. It checks number/box centers
within one pixel and confirms the accessible table header has no visible row
height; the scratchpad preview was visually inspected.
Health/header polish: the Surges reference cell has square bottom corners where
it joins its connector; race/class/level use regular weight while the character
name remains bold. Death-save skulls precede their label, mirroring AP circles
at the opposite outside edge of the pane. All 34 focused overview tests pass,
including assertions covering
the identity span and skull/label ordering; no full print rerun for this polish.
Treasure/consumables and Session Notes now expand together to the available
bottom edge above the footer, including their ruled writing areas; XP stays at
the bottom of Notes. A shared hidden record-pane probe measures minimum natural
height (at least 1in treasure lines and 1.25in note lines). Power pagination
reserves that minimum, not the expanded visible height, avoiding a feedback loop
that would push powers off the page. Visible records then consume remaining
height. Dense-power checks now require minimum writing areas and stable bottom
alignment rather than identical record heights before/after power growth.
Verification: 46 focused overview/layout tests, web typecheck, production build
and focused lint pass. Four Chromium PDF and four Firefox print-preview geometry
variants pass bottom-edge alignment, dense-power minimum-space preservation,
exact-once power coverage and restoration checks. Generated preview reviewed;
no full milestone/card suite was run.
Firefox overflow-warning follow-up: expanding records reproduced a false
warning with a content/footer gap of 7.99993896484375px against Paper's strict
8px guard, while the record panes themselves had an 8px gap. Scratchpad now
targets 9px clearance so fractional layout rounding stays safely within that
unchanged guard. The rendered check explicitly requires the visible warning
flag to be false, including after resize/restoration, rather than checking only
physical page overflow with a looser measurement margin.
Verification: production build and all eight Chromium/Firefox overview variants
pass, explicitly including absence of the warning before and after resizing.
No full milestone suite rerun for this one-pixel clearance correction.
XP's label now sits inside its bordered writing area at the upper left, matching
the HP-box label style. Scratchpad Current/Temporary HP use a 3:1 width split,
giving Current HP three quarters of the available row while preserving their
shared expanding height. This does not alter any resource calculation.
All 34 focused overview tests pass; no full print/milestone rerun for this
small label/proportion adjustment.
The visible scratchpad header now reads “Scratchpad” in the center and bold
“Date” beside the upper-right writing line (replacing “Session / date”).
All 34 focused overview tests pass; no full print rerun for this text-only tweak.
Verification: 43 focused overview/layout tests, web typecheck, focused lint and
production build pass. `node scripts/check-print.mjs --overview-only
--firefox-scratchpad --scratchpad-preview` passes all four Chromium PDF variants
and four Firefox print-preview geometry variants, with exact-once power coverage,
side-by-side pane proportions and no surge grouping gaps. The overflow stress
fixture now uses 160px rows (80px rows all fit in parallel columns), retaining
the same overflow/restoration assertions. The generated Chromium preview was
visually reviewed. No full milestone/card gate was run.

Measured row/group heights and panel/caption gaps replace fixed power-count
limits. Encounter and daily lists share available space, shared-use groups remain
intact, and excess rows continue on immediately adjacent pages at a separately
measured full width. Resizing restores rows; no text shrink is used. Handwriting
areas and health do not move or contract as power lists grow. Oversized custom
groups remain visible with an overflow warning. These are paper affordances,
not persisted Play state. The isolated prototype's stale even-row CSS assertions
now reflect the previously accepted first-row-shaded production convention.

Verification via the project Nix environment: 44 focused overview/scratchpad/
prototype tests, web typecheck, focused lint and production build pass.
`node scripts/check-print.mjs --overview-only --firefox-scratchpad` passes all four
Letter/A4 × color/monochrome Chromium PDF checks (11 overview fixture pages each,
no overflow) and four Firefox print-preview geometry checks. Both engines verify
13 markable surge segments in one bar with 13/10/5/0 labels, preserved writing
space, correct projected Surge HP, exact-once power coverage, dense-row measured
continuations and restoration after space returns. A Chromium scratchpad screenshot
was visually reviewed (`--scratchpad-preview`). Synthetic fixture surge input was
corrected from a displayed total to the native additive-bonus convention; no rules
formula changed. No full milestone/physical-card suite was run. M5.6 remains open
for reference-page refinement and the separately recorded
summary-continuation formatting issue.

Reference first draft (2026-10-15): implemented for owner feedback. Printed order
is summary/optional nearby reminder continuation, scratchpad/usage continuations,
the existing power/item card pages, then full character references. Card pages
remain outside the overview's typography wrapper so their accepted presentation
does not inherit reference styles. No rules calculations or mutable Play state
are changed.

Feature references have visible origin sections (class, race, theme, background,
paragon path, epic destiny, feats, other), sorted by known acquired/granted level
then name, with unknown levels last and explicitly marked. Evaluated occurrence
ancestry resolves generic features to their granting origin; legacy fallback
follows explicit automatic grants from selected origins. Core starting grants
count as level 1. Publication Source remains separate. Full feature/feat rules
remain present, including precalculated and access-only selections excluded from
page-1 reminders. Identical authored Benefit/Flavor text already present in the
description is not repeated. Theme root overviews (identity/origin narratives,
like a whole Class/Race description) are not printed as feature cards. Their
separately granted features retain native feature types and Theme provenance,
so they remain in Theme references; granted powers keep their power cards. This
is a root-entity boundary, not a name/length-based flavor-text heuristic, and
does not remove full descriptions from actual feature cards or change the model.
Background root references retain authored Benefit, Associated Skills/Languages
and prerequisites, excluding story/Common Knowledge/campaign fields. Explicitly
labeled prose Benefit tails are retained when no structured Benefit exists.
Story-only background roots produce no empty card; unresolved legacy-only text
is preserved rather than semantically guessed away. Full raw feature descriptions
remain in the model, and actual granted feature cards are not abbreviated. An
explicit Background Benefit is retained in overview fields even when identical
to its description, so mechanics-only projection cannot lose it as a duplicate.

Reference headings use subtle origin-category tints without the oversized
repeated page title or per-card category strip. Variable-height panes retain
readable body text, quiet source footers, known level metadata and explicit
missing-full-text notices. Each category has one prominent opening heading,
with its tint carried by subsequent pane headers and borders across columns and
pages. Feature/ritual/character-record categories now form vertically stacked
full-width sections: a single heading above a category-local two-column block.
Contiguous level/name order runs down the left column then down the right, with
the split balanced by measured card heights; the next category starts beneath
both columns. Large categories continue onto later pages without repeating their
opening heading. Oversized cards retain measured prose continuations, and the
whole category is moved intact to a fresh page if its balanced block fits there
but not in the remaining space. Only categories larger than a page split, keeping
their first two cards with the heading when feasible. This applies to every
category, not just the last one (often Feats).
Summary reminder continuation and full-width indexes remain separate. Category
titles are larger, unboxed and underlined to distinguish them from pane headers.
References present existing character entities: synthetic defensive summaries
and expanded reminder entries are omitted; page-1 defensive traits remain unchanged.
At-will/encounter/daily index panes use subtle green/red/gray headers, with neutral
monochrome output. Internally chunked long paragraphs
rejoin within each rendered pane; only actual continuation boundaries divide
them. Reference continuations repeat titles and retain their complete parts.

Recorded XP appears as a small "Recorded: …" label within the existing scratchpad
XP writing box, aligned to the right of its XP label and leaving writing space
below, within Treasure & consumables on the right. Session notes occupies the
wider left pane; both panes continue filling the available height. XP does not
appear in page-1 identity metadata, restoring the compact
three-row Theme/Paragon/Epic box. The standalone Advancement card remains removed,
so XP alone cannot create a Character Record page. Missing XP leaves the writing
box blank; explicit zero remains visible.
Verification: 58 focused overview tests and web typechecking pass. The print
matrix was not rerun for this small placement adjustment.
The subsequent pane swap passes 72 focused overview/scratchpad tests, including
Session notes first and XP scoped to Treasure & consumables. The print matrix
was not rerun for this simple order/ownership swap.

Items and power indexes use full-width panes. Items opens with Currency above
two-column Equipped (breaking after Feet like the builder), then Inventory.
The independent Equipped tables size slot labels to their contents like the
builder, keeping Holy Symbol unwrapped without over-widening the left labels.
Inventory has
two category columns, assigning each category to the shorter column by estimated
printed lines and preserving category order within each column. Whole categories remain in one column, even if that leaves a
shorter/empty partner column. Measured pagination moves categories intact;
only a category taller than a fresh page column may split, repeating its heading.
Equipped lists open
ordinary slots with an em dash, preserving builder slot order/icons; conditional
implement/companion slots appear when occupied. Currency uses current-level
carried/stored wallet text (latest applicable per-level key, legacy details as
fallback). Currency reuses page-1-style numeric groups with small denomination
labels above prominent counts in softly tinted cells. Carried and Stored are
always side by side, with no separate Total group or denomination conversion. Unknown/custom text is
preserved below the groups and never silently converted to zero. Inventory uses a
reserved leading quantity prefix (2×, 3×; blank for one) rather than a Qty column;
item names naturally indent beneath flush-left category headings. Row striping
restarts with a shaded row in each category, including continuation starts.
The generic reference-table odd-tbody rule excludes Inventory: its type-selector
specificity previously overrode the clear category-local rows after odd-length
categories. The print harness verifies computed backgrounds for two consecutive
three-item categories, not merely the assigned stripe classes.
Verification: production build and all four Chromium overview-only print cases
pass, including that computed-style regression; Firefox was not rerun.
Worn/Held vs Carried split (2026-10-25, owner decision): the sheet panes are
renamed "Worn/Held Items" (was Equipped) and "Carried Items" (was Inventory).
Carried Items lists only unequipped copies (quantity minus equipped; a fully
equipped holding is absent), with each row weight taken from sheet-model's new
`OverviewInventory.carriedWeight`. The equipped superscript and legend are
removed. Encumbrance stays the evaluated total, including equipped gear. The
builder's Equipment/Inventory/Loadout/Shop naming is unchanged.
Redundant carried/stored character-note cards are omitted. Equipment/Currency
are measured as a stacked block; inventory pagination retains complete category groups
and repeats category headings at continuation starts. The equipment-layout
follow-up passes 57 focused overview/sheet-model tests, web typechecking, focused
lint, and the production build. The Chromium overview-only Letter/A4 ×
color/monochrome print check passes without overflow and verifies the paired
panes, open slots, four inventory columns, and per-item equipped markers. Firefox
and the full physical-card/milestone suite were not rerun for this feedback slice.
The subsequent two-column Equipped/full-width wallet refinement passes 56 focused
overview/wallet tests, web typechecking, focused lint and production build, plus
the same four Chromium overview print cases with no overflow. The Items page was
visually inspected using nonzero carried/stored synthetic balances. Wallet tests
cover zero/absent stored funds, per-denomination totals, unknown/custom text and
unknown versus known-zero balances. The category-preserving Inventory/numeric
Currency follow-up passes 61 focused overview/wallet tests, including wrapped-name
line estimates, intact-category pagination, and oversized-category preservation.
Web typechecking, focused lint and the production build pass; the four Chromium
overview print cases remain free of overflow. The print harness retries temporary
directory cleanup briefly to tolerate Chromium's late profile writes. Owner visual
review remains open. The slot-width/category-striping/quantity-prefix refinement
passes 62 focused overview/wallet tests. Currency now precedes Equipped, with
Carried and Stored always side by side and no Total group; explicit zero balances
and unknown/custom balances remain distinct. A known zero Stored balance fades
its whole group to 50% opacity without changing layout; unknown/custom balances
do not fade. That opacity-only follow-up passes eight focused wallet tests;
the print matrix was not rerun for it. Web typechecking, focused lint,
production build, and four Chromium overview print cases pass; rendered Items
pages were visually inspected. Firefox/full milestone gates were not rerun.
Features,
rituals and character prose use category-local two-column blocks. The power index columns are
Power, Level, Range, Target, Attack and Damage. Action icons precede power names;
item-power indexes likewise place icons beside item names, leaving Item/Usage
columns. Attack/damage values use weapon-independent authored formulas, preserving
intrinsic power offsets (STR+2 vs AC) and [W] expressions rather than selecting an
equipped weapon. Multiattack phases retain their own formulas and explicit
targets; secondary targets are not inherited without authored metadata. Missing
authored formulas point to the card, never reverse-engineer a cached total. Unfamiliar
damage formulas point to the card rather than absorbing riders. Legacy range,
target and level are retained separately as index metadata, without adding them
to physical-card rule fields. References now precede physical power/item cards.
Numbering is continuous from summary through summary/scratchpad continuations,
references, and cards (1 through N; no R prefix). The overview owns measured
scratchpad/reference page counts and passes the next page offset to card rendering.
Fixed card dimensions remain unchanged; card-page numbers sit in the existing
bottom margin on the same full-sheet named Letter/A4 pages used by the overview.
Verification: 88 focused overview/scratchpad/print-layout tests, web typechecking,
focused lint, and production build pass. The print-layout source contract now
follows the previously extracted defaultPrintAttacks helper and still asserts its
legacy fallback path; attack calculations are unchanged. Running
`node scripts/check-print.mjs --overview-only --include-card-pages --firefox-scratchpad`
through Nix passes eight Chromium/Firefox Letter/A4 color/monochrome cases,
including every printed PDF footer numbered 1–16, references before cards, exact
card sizes and footer bounds, and no extra blank transition pages. This explicit
document-order diagnostic includes card pages but does not evaluate the separately
recorded dense-card content-overflow blocker. The default gate's assertion stays
unchanged.
Basic attacks are regular Power Index entries; their standalone alternatives
tables and page-link plumbing are removed. Page-1 omitted-weapon notes point to
power cards, which retain the complete comparison tables.
Character-specific at-wills and universal at-will actions share one green pane
and one set of column headings. A full-width "Universal actions" table
subheading introduces the universal rows, using white fill and quiet green rules;
it stays attached to its first power and repeats at continuation starts. The sheet
model marks universal powers only from unconditional generic
Level1Rules grants (including generic grant containers, excluding conditioned or
later-level grants). Class/power names and publication Source do not establish
universal availability. With unavailable content, provenance remains unknown
rather than guessed. Explicit nonempty Rules Item fields identify rules records
such as Divine Sanction: their complete Rules Item text becomes a normal feature
reference card under explicit class/race/theme/background/path/destiny origin
metadata, falling back to evaluated/grant ancestry and then Other Features.
Non-reference metadata is not dumped into the body; authored additional fields
and source are retained. No separate name-only rules index remains. The underlying
power/physical card remains intact. Reference-only projections are added after
summary/reminder/defensive processing so long rules descriptions cannot change
page-1 reminder or defensive-trait inference. Power Type Feature or No Action
alone never cause exclusion.
Only the power index switches back to formulas; physical-card calculations and
weapon comparison tables retain their accepted behavior.
Character-sheet power cards on screen and in print sort specific at-will,
universal at-will, encounter, daily. Within each group, the shared table/card
action hierarchy comes first (standard, move, minor, free/no action, reaction,
unknown), then non-utility/attack before explicit utility and alphabetical names.
Unknown usage
follows known usage; Rules Item cards follow actionable powers, before items.
This changes no builder-dialog/table or scratchpad action ordering.
"Equipped by slot" is a Slot/Item lookup using the builder's body/held/other
slot order, labels and icons (unknown slots last), then item name. "Inventory" includes
all owned quantities (including equipped holdings) in Item/Qty columns, with a
superscript E indicating equipped holdings and a small legend. It is divided by the builder's inventory
category labels/order. The UI injects its existing authored-role classifier into
both evaluated and legacy sheet projections; the sheet model retains optional
category metadata rather than duplicating UI taxonomy or guessing from names.
No private corpus or UI dependencies enter the shared model. Unknown categories
remain visible under Miscellaneous. Category rows are table row-group headers,
kept with their first item and repeated at continuation starts.
Category subheaders have white backgrounds and quiet rules instead of a tint
that blends with alternating row fills. Reference pages omit the running top
header; their three-part footer has name · race class level at left, Character
Reference centered, and the continuous page number at right. Long identity text truncates on one
line rather than displacing the centered title. Scratchpad/summary continuations
now follow this footer-only layout too; page 1 now uses identity/title/number
instead of a source-status note. Reference measurement probes use
the same footer layout and omit the header too, reclaiming that content space.
The footer refinement passes 56 focused overview tests, web typechecking, focused
lint, production build, and all four Chromium overview print cases without
overflow. Rendered reference pages were visually inspected; Firefox/full milestone
gates were not rerun.
Verification of these lookup-table refinements: all 40 overview tests pass,
including explicit/fallback slot ordering, carried spares and updated basic-attack
reference links. No full print matrix was rerun for this small table change.

Reference feedback follow-up verification (2026-10-15): 54 focused web
overview/index/layout tests, web typecheck, focused lint and production build
pass. `node scripts/check-print.mjs --overview-only --firefox-scratchpad
--reference-preview` passes all four Chromium PDF and four Firefox variants
(13 overview fixture pages, no overflow). Checks include one opening heading per
category, absence of synthetic defensive/reminder entries, three distinct usage
tints in color and neutral monochrome headers. Feature/index previews were
visually reviewed. Owner review of the reference draft remains open.

Category-opening reflow follow-up: 55 focused overview/index/layout tests pass,
including two-card keep-together, sufficient remaining space, oversized-pair
fallback and unchanged summary continuation. Web typecheck, focused lint,
formatting and production build pass. The overview-only Chromium/Firefox print
matrix again passes all eight variants with no overview overflow (13 fixture
pages). The larger unboxed category titles are included in these measurements.

Category-local two-column follow-up: 58 focused overview/index/layout tests,
web typecheck, focused lint and production build pass. Tests cover balanced
contiguous ordering, stacked origins, page deferral and complete oversized-card
continuations. The public print fixture now includes four class features and two
racial traits so browser checks exercise populated paired columns and full-width
category headings, not just one-card sections. All four Chromium PDF and four
Firefox overview variants pass (13 fixture pages; no overflow), with complete
entry coverage and unchanged index/card boundaries. The feature preview was
visually reviewed. Owner reference review remains open.

Builder-aligned equipment follow-up: 98 focused overview/equipment/model tests,
web typecheck, focused lint, formatting and production build pass. The
overview-only Chromium/Firefox matrix passes all eight variants (13 fixture
pages, no overflow), including Slot/Item equipped headers and grouped Item/Qty
Inventory headers. Tests cover canonical slot order, authored slot fallback,
carried/spare quantities, category metadata projection and shared builder
classification. M5.6 reference review remains open.

Whole-category reflow follow-up: all 44 focused overview tests pass. Parameterized
Feats/Racial traits regressions verify intact movement to a fresh page, even
before a later category, while genuinely oversized categories still split and
preserve all entries. The existing space-available case remains covered. No full
print matrix was rerun for this small pagination-policy adjustment.

Theme-root follow-up: inspected the ignored Guardian Theme definition and its
explicit level-1/5/10 Class Feature grants; the root contains origin narrative,
while benefits are separate features. 48 focused overview/provenance tests pass,
including omission of a synthetic Theme root while preserving a granted Class
Feature under Theme. No private text was added to public fixtures. No full print
matrix was rerun for this reference-entry selection adjustment.

Background follow-up: inspected the ignored background definitions' explicit
Benefit/Associated Skills/Associated Languages/Common Knowledge structure.
65 focused overview/model tests pass, covering compact mechanical fields,
description-equal Benefits, inline Benefit fallback, flavor-only omission and
unresolved legacy text preservation. Web typecheck and focused lint pass. No full
print matrix was rerun for this content-selection adjustment.

Inventory/header follow-up: 59 focused overview/scratchpad tests, web typecheck,
focused lint, formatting and production build pass. The overview-only print
matrix passes four Chromium PDFs and four Firefox variants (13 fixture pages,
no overflow), checking page-number-only reference footers, equipped slot icons,
full-inventory inclusion of a fully equipped holding, and unchanged summary
continuation/scratchpad numbering. Unit tests cover total stack quantities,
equipped superscripts and the retained page-top identity header. Owner reference
review remains open; M5.6 is not closed.

Consolidated power-index follow-up: 82 focused overview/index/print-attack/
scratchpad tests, web typecheck, focused lint, formatting and production build
pass. The shared default variant/phase helper is extracted from the accepted
physical-card path without changing its selection semantics; indexes consume
those existing results rather than recalculating attack math. Tests cover
equipped-main preference, distinct secondary totals, equipped off-hand fallback,
unknown cached secondary totals and basic-power inclusion without separate
tables. All eight overview-only Chromium/Firefox variants pass (13 fixture pages,
no overflow), checking six index columns, inline action icons, calculated/explicit
unknown attack cells and absence of standalone basic tables. The index preview
was visually reviewed. Reference review and M5.6 remain open.

Weapon-independent/grouped-index follow-up: inspected ignored generic starting
grants and the explicit Divine Sanction Rules Item definition. 162 focused
sheet-model/overview/index/print-attack tests, web typecheck, focused lint,
formatting and production build pass. Regressions verify ignoring equipped/cache
totals, preserving authored per-phase formulas, rules-item separation without
excluding legitimate No Action powers, conditional/later-level grant rejection,
and conservative behavior without content. The overview-only Chromium/Firefox
matrix passes all eight variants (13 fixture pages, no overflow), checking
formula/explicit See-card attack cells rather than weapon-specific totals.
The cache-only public print fixture cannot supply authored formulas; exact
formula and grouping assertions live in synthetic model/UI tests. Original
cards and physical-card math remain unchanged. Reference review remains open.

Full rules-card follow-up: removed the name-only Rules references index. Rules
Item records project their complete authored text into origin-grouped feature
cards, retaining native identity/source and any additional authored fields.
71 focused overview/model/provenance tests, web typecheck, focused lint and
formatting pass. Tests cover full Class Features text, explicit Class routing,
historical missing-ID field fallback, unknown-origin preservation, no new page-1
reminders, original power retention and absence of the name-only index. No full
print matrix was rerun for this content-placement refinement. M5.6 remains open.

Card-order/terminology follow-up: renamed Common to Universal at-will actions;
its pane-to-subheading redesign awaits owner choice. Applied the requested
specific at-will/universal at-will/encounter/daily card order to screen and print,
with utility metadata and alphabetical tie-breaks; rules-only cards follow
actionable powers. 55 focused card-order/index/overview tests, web typecheck and
focused lint pass. Input card arrays are not mutated. No full print matrix was
rerun for this ordering-only refinement.

At-will consolidation/action-order follow-up: implemented the owner's option 1,
one at-will pane/table with an internal Universal at-will actions divider and no
repeated column headings or separate universal card. The table category-row
mechanism retains heading/first-power attachment and continuation context.
Cards and power tables share one action-rank helper; within usage groups action
rank precedes utility and alphabetical tie-breaks. 68 focused order/overview/
index/scratchpad tests, web typecheck, focused lint, formatting and production
build pass. Tests assert the single table header, six-column subsection, absence
of a separate universal pane, all action ranks and action-before-utility behavior.
No full print matrix was rerun for this feedback iteration; owner visual review
and M5.6 remain open.

Verification: 139 focused sheet-model/overview/index/layout tests, web typecheck,
focused lint and production build pass. The overview-only print check passes
four Chromium Letter/A4 color/monochrome PDFs (13 overview fixture pages each)
and four Firefox geometry variants, covering post-card ordering, isolated card
styles, reference-entry coverage, separate Range/Target columns, table bounds,
scratchpad invariants and long-note preservation. The PDF text check normalizes
extracted whitespace before checking the final note phrase, since natural
paragraph flow can wrap it across lines; no words or evidence are dropped.
Feature and index previews were visually reviewed. `--reference-preview` retains
optional diagnostic screenshots. No full milestone/physical-card gate was run;
owner reference review, summary-continuation styling and the recorded dense-card
boundary remain open. M5.6 is not closed.

Calculated superior-implement modifiers (2026-10-15): Attack/damage projection
now consumes comma-conjoined, item-limited stat channels using each attack's
defense and the power's keywords. This follows recovered native `CalcKeywords`,
`IsKeyword`, `IsLimiterName`, and shared typed maxima; no property-name-derived
second bonus is invented. Item- and training-feat-provided rules both work,
preserving training requirements and tier-scaled expressions. Unenchanted
Superior Implement bases also appear as variants. Bonuses do not leak between
inventory alternatives or from weapon expertise onto implement attacks, and
matching channels deduplicate provenance and obey typed stacking. Undeniable,
Unerring, Unstoppable and Energized move from manual reminders to reference-only
traits because their encoded conditions are now resolved by the calculator.
Evaluation cache v8 invalidates pre-fix v7 totals.

Verification through `nix develop -c ...`: 273 tests pass across the rules
and sheet-model suites plus app-runtime and print-variant tests (`pnpm exec
vitest run packages/rules-engine/src packages/sheet-model/src
apps/web/src/app-runtime.test.ts apps/web/src/PrintPowerVariants.test.tsx`).
Rules-engine/web typechecks, focused lint and web production build pass. The
ignored `tmp/audit-qualified-implement-bonuses.ts` checks 42 controlled cases
using actual local superior-implement/training/tier definitions: seven implements,
levels 8/18/28, trained/untrained. These are local-content calculation diagnostics
with synthetic spells, not original-application character-export goldens. Public
fixtures are synthetic; proprietary content remains ignored. The earlier
sheet-model test-file typecheck limitation remains separately recorded; no full
milestone/physical-print gate was run, and M5.6 remains open.

Named weapon/implement reminder classification (2026-10-15): Explicit
show/reference-only trait sets replace prose-trigger guessing for the known
weapon/implement property families. Handling/loading/thrown/reach/size traits and
unconditional numerical traits stay in item rules, not reminders. Situational
benefits (including Brutal, High Crit, Versatile, Defensive and triggered superior
implement benefits) retain authored explanations. Numeric/damage-type parameters
normalize for policy lookup without being removed from displayed descriptions.
Unknown custom traits retain the existing heuristic; independent freeform magic
item properties are unaffected. See `sheet-overview-prototype.md` for both lists.

Verification: 69 focused item-reminder/sheet-model/overview tests pass, including
all known classification families, numeric parameters, authored Full Text and
generic-definition paths, custom fallback and independent enchanted properties.
A read-only local-corpus Greatbow check confirms Properties=Load Free and zero
reminders. Focused lint and the web production build pass. Package typecheck
fails at the pre-existing, unchanged
`packages/sheet-model/src/index.test.ts:922` (`delete older.equipmentId`, TS2790);
that exact line is also present in HEAD. This is not a milestone closure.
Remaining review issue: summary continuation still uses reference-card styling
rather than page-1 reminder panes, and its one-reminder caption needs singular
grammar. Removing ineligible traits can remove unnecessary continuation pages,
but does not correct that separate presentation mismatch.

Numeric-group color swap (2026-10-15): Swapped the complete Defenses and Health
palettes (text, tint and separator): Defenses is sage green, Health muted violet.
Other colors and layout are unchanged. Updated focused browser color assertions;
only diff/whitespace checks were run for this direct palette swap.

Defense-group accent feedback (2026-10-15): The Defenses numeric group now uses
muted violet, distinct from the body panes' slate blue. Health remains sage green
and Initiative/Speed teal; grayscale behavior is unchanged. Production build and
all four Chromium overview-only Letter/A4 × color/monochrome checks pass, including
the updated numeric-group color assertion. No full milestone gate was rerun.

Numeric-band palette clarification (2026-10-15): The uniform slate-blue treatment
applies only to body pane headers. The top numeric groups retain their previous
colors: slate-blue Defenses, sage-green Health, teal Initiative/Speed. All numeric
labels, fills and borders follow those group colors; body panes stay slate blue.
Verification: production build and four Chromium overview-only Letter/A4 ×
color/monochrome checks pass, including explicit numeric-group and uniform-pane
color assertions. No full unit/milestone gate was rerun for this CSS correction.

Unified summary accent (2026-10-15): All first-page overview pane headers and
numeric groups share muted slate-blue text, tint and separators. Category-specific
rust, ochre, green and teal overrides are removed; layout, headings and icons carry
the grouping instead. Body text/striped rows remain neutral, monochrome retains
explicit grayscale, and physical power/item card usage colors are unchanged.
This supersedes the earlier functional summary palette experiments below.
Verification: production build and all four Chromium overview-only Letter/A4 ×
color/monochrome checks pass, with shared slate-blue tint assertions and no
overview overflow. Full unit/milestone gates were not rerun for this CSS change.

Summary naming/color feedback (2026-10-15): The defensive-traits pane and its
reference entry are now named Resistances & Weaknesses, reserving Defenses for
AC/Fortitude/Reflex/Will. Senses inherits the same teal accent, tint and separator
color as Skills/Abilities/Languages rather than a separate lavender palette.
Verification: 28 focused overview tests and production build pass; all four
Chromium overview-only Letter/A4 × color/monochrome checks pass without overflow,
including matching Senses/informational-pane accent assertions. No full milestone
gate was rerun for this label/style refinement.

Summary pane placement feedback (2026-10-15): Senses now precedes Skills in the
left-column flow, followed by Abilities/Languages and Basic Attacks. The Defenses
trait pane is fixed above the right-column reminders, so additional defensive
traits consume reminder space rather than displacing Skills or Abilities. Whole
left-pane overflow handling and adjacent reminder continuation remain unchanged.
Verification: 28 focused overview tests, focused lint and production build pass.
All four Chromium overview-only Letter/A4 × color/monochrome checks pass without
overflow, including a new regression assertion that growing the Defenses pane
leaves the left-pane placement unchanged. No full milestone gate was run.

Adjacent summary reminder continuation (2026-10-15): The defensive-traits pane
is now titled Defenses. Reminders omitted by measured page-1 fitting continue
immediately on an optional summary page 2, before the scratchpad. Category labels
and distinct item-benefit bullets are retained. Shared measured reference-card
pagination handles unusually long reminders across adjacent continuation pages;
the scratchpad's page labels follow the actual continuation count. Matching
summary reminders are removed from the later reference reminder collection;
expanded reference-only core-power descriptions and full feature/item rules
remain. Hidden measurement surfaces retain layout geometry in print media while
staying clipped and invisible, allowing continuations to be added or removed
after a paper-size/media change.

Verification: 28 focused overview tests, web typecheck, focused lint and production
build pass. All four Chromium overview-only Letter/A4 × color/monochrome checks
pass (12 normal fixture pages each, no overview overflow). Each also forces
reminder overflow and verifies an adjacent page 2 with all omitted reminders,
scratchpad relabeling to page 3, and removal/restored numbering when space
returns. No full milestone/physical-card suite or Firefox print matrix was run
for this slice. M5.6 remains open for real-character review.

Reminder wrapping feedback (2026-10-15): Reminder paragraphs use `text-wrap:
pretty` as progressive enhancement; Firefox currently falls back to normal
wrapping. A `balance` experiment was verified in headless Firefox 154 but rejected
after visual review because the evenly balanced lines looked awkward. Existing
paragraph grouping, bullets and insets are unchanged. No full-sheet pagination
or milestone gate was rerun for this CSS-only adjustment.

Structured reminder benefit bullets (2026-10-15): Grouped item-property reminders
now retain distinct authored property fields/named-property explanations as
structured elements in addition to their compatible combined text. Multi-element
reminders render one bullet per element under the shared heading, with no second
inset on nested paragraphs. Paragraph breaks inside one property stay within that
same bullet. The shared renderer accepts elements in any reminder category, but
does not invent boundaries in unannotated prose. Group fitting still measures the
whole entry as one unit; original text and reference data remain recoverable.

Verification: 51 focused item/model/render tests, web typecheck, focused lint and
production build pass. A read-only native Ingi check confirms Defensive Warhammer
+2 has two elements. Browser checks verify visible bullet style and a single
description inset; all four overview-only Letter/A4 × color/monochrome print
checks pass (12 measured pages each, no overview overflow). Full milestone and
physical-card gates remain separate.

Reminder block-inset feedback (2026-10-15): Bold reminder titles stay flush left;
the entire description block is now inset 1em, including wrapped lines. Paragraph
first-line indents are removed, with no extra paragraph gaps and unchanged spacing
between independent entries. This supersedes the first-line-indent experiments.
Verification: production build and formatting pass; browser assertions check the
block inset, zero paragraph indents/gaps and preserved inter-entry spacing. All
four overview-only Letter/A4 × color/monochrome print checks pass without overflow. Full
unit/milestone checks were not rerun for this CSS-only adjustment.

Reminder paragraph grouping (2026-10-15): Paragraphs within a reminder now have
zero internal vertical gaps/margins; the first paragraph stays flush left and
later paragraphs use a 1em first-line indent. Existing spacing between independent
entries remains intact across item/class/racial/feat reminders. Verification:
production build and all four overview-only Letter/A4 × color/monochrome checks
pass with no overview overflow. A focused browser style assertion checks zero
paragraph gaps, subsequent indentation and positive inter-entry spacing. The
full unit/milestone suite was not rerun for this CSS-only change.

Concise page-one reminders restored (2026-10-15): Page 1 now uses reminder
candidates captured before expanded core-power descriptions are consolidated.
This removes the newly added Oath/Challenge descriptions from the summary while
retaining earlier concise feature/effect reminders, including calculated quarry
damage. Core class-power discovery, provenance checks and full reminder references
remain intact. Summary fitting/probes/overflow counts use only summary-eligible
candidates; reference-only expansions do not trigger a misleading overflow count.
Verification: 52 focused overview/render/core-discovery tests, web typecheck and
focused lint pass. Regression coverage preserves concise candidates separately
and verifies expanded text is absent on page 1 but retained in references. No
calculation or layout-structure change; full print/suite gates were not rerun.

Core class-power reminders (2026-10-15): Added metadata-driven discovery through
the selected class's level-one feature grants and explicit feature-to-owned-power
links, including intermediate Grants containers and evaluated grant ancestry.
The usefulness filter selects non-attack ongoing target-dependent powers; it does
not restore ordinary attacks, instantaneous healing with only a temporary personal
drawback, or grant/shared-use containers. Selected class identity prevents other
active class records from supplying unrelated core powers. Reminder names/text
come from the granted power (useful authored summaries first, otherwise full
evaluated mechanical fields), merging known conditional damage once rather than
duplicating its feature reminder. Full feature references, power cards, builds,
calculations and evaluation-cache semantics are unchanged.

Private-data checks: Hu has one Oath of Enmity reminder alongside Censure of Unity;
Ingi's current native backup has Divine Challenge; Silaqui retains one Hunter's
Quarry reminder with its authored designation summary and calculated extra-damage
text. An additional fighter sample retains its existing feature reminders rather
than duplicating its attack power. The first broad probe also surfaced an
instantaneous healing candidate; selected-class and personal-drawback safeguards
exclude it. These are local content evaluations, not new same-profile golden
parity claims. No proprietary definitions/descriptions enter public fixtures.

Verification: 58 focused core-power/overview/model/render tests, web typecheck,
focused lint, formatting and production build pass. All four overview-only
Letter/A4 × color/monochrome print checks pass (12 measured pages each, no overview
overflow); full physical-card
and milestone exit gates remain separate. M5.6 is still open for real-sheet review.
Discovery remains conservative when level/grant ownership metadata is unavailable;
long mechanical reminders use the existing measured-fit/reference fallback rather
than losing restrictions through automatic truncation.

Known-source conditional reminder categories (2026-10-15): Additional Effects
whose selected feature is an access-only power grant now retain that feature's
known source category while keeping the evaluated effect text. Previously this
fallback incorrectly assigned Other reminders even after resolving a Class
Feature provider. Grant-only features without an independent effect remain
excluded; unknown sources remain Other reminders, with no named-feature exception.
A private Silaqui evaluation reproduces the old misclassification and confirms
one Hunter's Quarry entry under Class features after the fix. The small pending
header-note follow-up uses a Unicode ellipsis (`More on pg R…`).
Verification: 41 focused overview/render tests, web typecheck and focused lint
pass. No calculation or layout change; the print matrix/full suite was not rerun.

Compact Basic Attacks reference note (2026-10-15): Removed the two-line body
caption about additional weapons. When eligible alternatives are omitted, a
muted right-aligned header note now reads `More on pg R…`, using the first
Basic attack alternatives page from measured reference pagination and the sheet's
existing R-page labels. Until pagination resolves it says `More in references`;
there is no note when all eligible variants fit. Weapon calculations and reference
contents are unchanged. Verification: 25 focused rendering/fitting tests, web
typecheck, focused lint, formatting and production build pass. All four
overview-only Letter/A4 × color/monochrome PDF checks pass (12 measured pages
each, no overview overflow); full milestone/physical-card gates remain separate.

Per-ability modifier choices (2026-10-16): Best-ability resolution now also
recognizes `X modifier or Y modifier` (e.g. Ardent Strike), so cards and the
Power Index show the chosen ability (`1[W]+CHA`) instead of `See card`. `and`
lists still sum and are not collapsed. With best-ability resolution disabled the
index keeps `See card` rather than an ambiguous multi-ability formula.

Space-fitted Basic Attacks (2026-10-16): The fixed two-alternative cap left the
`More on power cards…` note visible while free left-column space remained (e.g.
Unarmed hidden as a third melee alternative). The hidden pane probe now renders
every alternative; pane placement still uses the two-alternative height, and
when Basic Attacks stays on the left its per-kind limit grows to the largest
count whose measured rows fit the remaining column space. The note appears only
when rows are actually omitted. Verification: 70 focused overview tests
(including a new fitting test), web typecheck, focused lint and formatting pass.
`check:print` could not run locally: the Nix-shell Chromium fails to load
(`GLIBC_2.43 not found`), unrelated to this change.

Palette feedback (2026-10-15): Health changes from rose to sage green to distinguish
it from rust-colored attacks. The separate Senses pane uses lavender rather than
sharing the teal Skills/Abilities/Languages accent. Grayscale overrides are
unchanged. Browser palette checks distinguish these pairs; production build and
all four overview-only Letter/A4 × color/monochrome print checks pass with no
overview overflow. No calculation or layout changes; the full suite was not rerun
for this color-only adjustment.

Functional summary palette / eligibility-cache invalidation (2026-10-15): Page 1
uses muted rust for Basic Attacks, slate blue for Defensive Traits/Defenses, teal
for informational panes and Initiative/Speed, ochre for Reminders, and soft rose
for Health. Color is confined to headings/icons and numeric-group accents; body
text and table stripes remain neutral. Monochrome mode explicitly replaces these
accents with grayscale without rasterizing PDF text. Later pages/cards are unchanged.

The evaluation-cache revision advances from v6 to v7 to invalidate results created
before weapon basic-attack eligibility/inventory-identity metadata was added. The
old revision could admit variants without eligibility metadata; the UI deliberately
retains unknown/custom cases rather than pretending they are known-invalid. Fresh
local evaluation marks Hu's Way-Leader Gouge melee-only, consistent with its base
weapon metadata and absence from the legacy ranged-basic-attack variants. The
owner's live cached value was not inspected; the concrete invalidation gap is
fixed without altering character documents, weapon formulas or unknown-data policy.
Reloading the app adopts the new version and recomputes derived results.

Verification: 77 focused runtime/render/power tests, web typecheck, focused lint,
formatting and production build pass. Runtime tests reject both the previous v6
cache and pre-multiattack versions while preserving exact current-version reuse.
Chromium checks distinguish functional accent groups and confirm grayscale
monochrome output. All four overview-only Letter/A4 × color/monochrome PDF checks
pass (12 measured pages each, no overview overflow), including existing pane-flow
and long-name checks. Full physical-card/milestone gates remain separate; M5.6
remains open for product review.

Summary presentation consistency (2026-10-15): Bold reminder names no longer have
trailing colons. Senses uses a shared Eye icon; class/racial reminder panes reuse
the builder's class/race mappings instead of showing the feat icon for every
non-item category. Skills/Abilities now shade the first row, consistent with
Languages, Basic Attacks and continuous Defensive Traits striping. First-page
names fit from 27pt to a minimum 18pt, then use single-line ellipsis with the full
name retained in the heading/title tooltip. Name/font/width changes remeasure the
heading without changing stored identity or card typography.

Verification: 24 focused rendering/fitting tests, web typecheck, focused lint,
formatting and production build pass. Chromium presentation checks verify the Eye
glyph, shaded first table rows, the 18pt floor/ellipsis under a very long name,
and restoration after the diagnostic. All four overview-only Letter/A4 ×
color/monochrome PDF checks pass (12 measured pages each, no overview overflow),
alongside the pane overflow/restoration checks. Full physical-card and milestone
exit gates remain separate; M5.6 is still open.

Opportunistic summary columns (2026-10-15): Preferred left order is Defensive
Traits, Skills, Abilities/Languages (one unit), then Basic Attacks. Senses leads
the right column. Measured whole-pane fitting keeps a prefix on the left and
moves the first unfitting pane plus its ordered suffix below Senses and above
Reminders. Reminder fitting uses only the remaining right-column space. Equal-
width hidden probes and resize/font/content checks allow panes to return left
when room increases; no table splitting or fit-driven text shrinking is added.
Basic Attacks retains its usual two alternatives per attack kind rather than
dropping alternatives merely because the left column is full. Full references
and the existing visible overflow warning remain the recovery boundary for data
too large for both columns.

Verification: all 22 focused rendering/fitting tests, web typecheck, focused lint,
formatting and production build pass. The Chromium print check now forces actual
last-pane overflow using a temporary CSSOM height constraint, verifies placement
before reminders/above the footer, then verifies restoration after removing it.
All four overview-only Letter/A4 × color/monochrome PDF checks pass (12 measured
pages each, no overview overflow). Full physical-card/milestone gates remain
separate; M5.6 is still open for product review.

Summary Senses pane (2026-10-15): Vision and special senses now appear below
Defensive Traits and above Basic Attacks, rather than in a small line under Skills.
Projection reads explicit Vision/Senses fields on selected definitions, matching
stats and selected rules of type Vision. This covers racial Low-light metadata
without guessing from arbitrary feature names. Duplicates collapse; enhanced
vision suppresses redundant Normal vision. Special-sense direct-provider sentences
retain authored ranges/conditions, with explicit numeric sense stats as a range
fallback; missing ranges are not invented. Temporary senses expressed only in
item/power prose are not exhaustively inferred and remain in full descriptions.
The earlier approved identity label-column widening (0.85in to 0.95in) is included.

Verification: 48 focused senses/overview/model/render tests, web typecheck, focused
lint, formatting and production build pass. Read-only private-content checks show
Low-light vision for Silaqui and Normal vision for Hu without adding private data
to public fixtures. The print fixture now explicitly has Low-light vision; all
four overview-only Letter/A4 × color/monochrome PDF checks pass (12 measured pages
each, no overview overflow). Full physical-card/milestone gates remain separate;
M5.6 is still open for product review.

Identity subtitle refinement (2026-10-15): Player/company subtitles now omit field
labels and blank values, adding a center dot only between actual values. An empty
subtitle takes no space; the three-row identity box retains its labeled em-dash
placeholders. All 20 focused rendering tests pass, including a blank-company case.
No calculation or structural print change; the full print matrix was not rerun.

Compact identity follow-up (2026-10-15): Player and Company move from the bordered
box to a muted line beneath race/class/level, separated by a center dot. The box
now has only Theme, Paragon path and Epic destiny, reducing its height and pressure
on summary-body space. Missing values still use em dashes in both locations.
Verification: all 19 focused overview rendering tests and focused lint pass;
formatting is checked. This small follow-up does not change calculations; the
print matrix/full milestone gate was not rerun.

Identity details box / development-module diagnosis (2026-10-15): Summary identity
details now always show Player, Company, Theme, Paragon path and Epic destiny in a
bordered label/value box, with delimited rows and em dashes for absent/blank fields.
Sparse metadata no longer leaves isolated labels floating in the header.

The reported missing createEvaluatedPowerTextPersonalizer export was reproduced
as a port-5173 development-server response containing only an empty source map.
The source export exists; a fresh query returned the full module. Refreshing the
source invalidated the stale transform, after which both the original timestamped
URL and the unqualified URL returned the function again. No application export or
calculation change was necessary; a browser reload may still be needed to recover
from the failed module load. The initiating cause of the cached empty transform
has not been established.

Verification: 34 focused rendering/overview tests, web typecheck, focused lint
and production build pass. All four overview-only Letter/A4 × color/monochrome
PDF checks pass (12 measured pages each, no overview overflow). Full physical-card
and milestone exit gates remain separate; M5.6 is still open.

Concise feature reminders (2026-10-15): Matching Additional Effects no longer
replace an authored Short Description with the feature's full prose. Both direct
feature candidates and matched effect providers prefer the same authored summary,
with description fallback when absent. This preserves timing/scope omitted by
conditional stat contributions while avoiding flavor and grant text when a
mechanical summary is available. Complete feature references and original power
effects are unchanged. Synthetic coverage checks legacy/native provider matching,
deduplication, summary preference and missing-summary fallback.

Verification: 22 focused overview/model tests, focused lint and web typecheck
pass. No layout or calculation changes; the print matrix/full milestone gates
were not rerun for this text-selection fix. M5.6 remains open.

Grouped item properties / consistent variant names (2026-10-15): Item Properties
now groups distinct property paragraphs under one heading per item display name,
retaining every property and treating the group as one measured fitting unit.
Evaluated power variants carry inventory identity so sheet projection can reuse
the existing composed/custom inventory display name instead of the calculation
engine's raw component-name string. Exact native power:inventory IDs support
older in-memory evaluations without equipmentId; unresolved/unarmed names fall
back unchanged. Numerical calculations and rules identities are unchanged.

Verification: 84 focused property/model/render/power tests, web typecheck, focused
lint and production build pass. A local private-definition diagnostic confirms
one Aversion Quickbeam staff +2 heading containing all extracted properties.
All four overview-only Letter/A4 × color/monochrome PDF checks pass (12 measured
pages each, no overview overflow). Full physical-card and milestone exit gates
remain separate.

Weapon/implement property reminders (2026-10-14): Fixed two general extraction
gaps behind the owner's Quickbeam/Aversion examples. Declared `Properties`
keywords now resolve authored explanations from the same item's Full Text first
and matching Weapon Property definitions second, retaining numeric/parenthetical
parameters and nested examples. Freeform `Property` condition detection also
recognizes target-dependent wording such as `against ... enemies subject to your
effects`, rather than requiring the old small when/if/while vocabulary. The
shared inventory projection covers both native and legacy sheets and does not
depend on printing an item card. Carried/zero-quantity items, plain always-on
numeric bonuses, powers/flavor/group prose and missing descriptions are not
invented into reminders; complete original fields remain recoverable. This is
still a conservative display heuristic, not exhaustive mechanical analysis.

Verification: 43 focused property/model/render tests, web typecheck, focused lint
and production build pass. A read-only private-definition diagnostic yields
Quickbeam's Energized (thunder) and Forceful entries plus Aversion's conditional
defense property, without private definitions in public fixtures. The
overview-only Letter/A4 × color/monochrome PDF matrix passes (12 measured pages
each, no overview overflow). The physical-card/milestone gate remains separate.

Dedicated reminder column / compact defensive rows (2026-10-14): The left column
now contains Defensive Traits above Basic Attacks, then Abilities/Languages and
Skills. The right column is dedicated to source-categorized Class features,
Racial features, Feats and Item properties panes. Unattributed effects remain in
Other reminders, and empty categories are omitted. Source categories are carried
by the sheet projection, not inferred from displayed names. Measured fitting
accounts for each pane's heading, padding, row gaps and the overflow caption;
unfittable entries stay in full references. The left-column fit check includes
the blocks following Basic Attacks when choosing one/two variants per attack
kind. Its alternatives note now explicitly points to all eligible weapon rows in
the reference pages.

Defensive rows retain benefit and source columns but no visible column/category
headings; numeric clauses are self-contained (`resist 5 fire`, `vulnerable 5 cold`)
and immunity lists read `immune to ...`. Related categories remain adjacent and
spaced apart without dropping authored conditions or changing calculations.
Verification: 39 focused model/render/fit tests, web typecheck, lint and production
build pass. All four overview-only Letter/A4 × color/monochrome PDF checks pass
(12 measured pages each, no overview overflow). Physical cards/full milestone
acceptance remain separate; M5.6 is still open for product review.

Defensive table / AC investigation (2026-10-14): The full-width identity divider
is restored. Defensive traits use a striped Bonus/Source table with related
resistance, immunity, vulnerability and saving-throw groups; native applied
contributors and per-condition providers are retained separately from bonus text,
and cached totals explicitly retain legacy-cache provenance. Full references
keep both the benefits and sources.

Ingi's reported AC 15 was traced against both supplied private `.dnd4e` and native
`.4ecb` exports, the exact bound content digest, typed item contributions and the
recovered `CharSummaryCard` AC projection. Both exports evaluate to the legacy
total 26: 10 base + 3 half level + 9 plate + 2 enhancement + 2 shield. The owner
confirmed the browser also displays 26 after a full reload. No formula, cached
total, content definition or saved equipment state was changed to fit the report;
the transient browser-state discrepancy was not independently reproduced.

Verification for this slice: 75 focused overview/model/defensive projection and
evaluator tests, web typecheck, focused lint and production build pass. The
overview-only Letter/A4 × color/monochrome print matrix also passes (12 measured
pages each, no overview overflow). Physical cards and the full milestone gate
remain separate.

Defensive traits / identity header follow-up (2026-10-14): The first-page body
now groups resistances, vulnerabilities, authored self-immunity clauses,
conditional saves and death-save modifiers in an optional Defensive traits panel
between Basic Attacks and Reminders. The projection follows recovered
`BasicUtils.BuildResistancesString`/`BuildSavingThrowString`: signed `resist:*`
totals map to resistance/vulnerability, while conditional contributions retain
their values, bonus types, conditions and providers separately, without summing
or inflating universal Saves. Equipment-inapplicable contributions are excluded;
unresolved conditions stay explicit. Authored immunity wording is preserved whole;
this is conservative extraction, not exhaustive prose interpretation. Legacy
snapshots do not acquire invented conditional provenance. Full references retain
the same defensive list. Player/theme/path/destiny/company move to the header's
right identity block, with no empty placeholders.

Verification: 37 focused projection/model/render tests, web typecheck, focused
lint and production build pass. The populated overview-only Chromium Letter/A4
× color/monochrome PDF matrix passes (12 measured pages each, no overview
overflow, defensive text retained). A read-only local reference evaluation shows
its two expected resistance entries. The full suite / unchanged physical-card
gate was not rerun; M5.6 remains open for overview review and existing exit gates.

Summary sign/passive refinement (2026-10-14): Positive Initiative includes + in
the Movement pane and scratchpad reference; existing signs, zero and unknown
values are preserved. Passive Insight/Perception appear in parentheses beside
their ordinary skill bonuses, replacing separate footer rows. Source calculations
are unchanged. Live Silaqui review confirms +12 and +8 (18)/+15 (25), with no
skill-cell/table overflow and the summary still fitting its page. Focused rendering
coverage checks both inline placement and initiative sign edge cases; no full
print matrix was rerun for this small display adjustment.

Compact summary grouping (2026-10-14): Basic attacks now share one icon-led
Weapon/Attack/Damage table, with no separate melee/ranged headings or STR/DEX vs
AC indicators. Melee uses sword, ranged bow-arrow; ranged Unarmed is omitted from
overview attack tables. The existing evaluated attack/damage values and source
variants are unchanged. Abilities show raw score before abbreviated name, followed
by Modifier and +½ level; no separate Score header. A vertical Initiative/Speed
pane sits to the left of Abilities. Passive senses move into Skills footer rows,
with Vision retained nearby. Live Silaqui preview has no page/cell overflow;
the narrow Movement header fits after a compact heading adjustment.
Verification: all ten focused overview tests, web typechecking, focused lint and
the production build pass. Chromium overview-only Letter/A4 × color/monochrome
PDF checks pass with no overview overflow. The full public/physical-card matrix
was not rerun for this summary-layout refinement.

Power-access reminder exclusion (2026-10-14): Grant/select-only definitions are
not reminders merely because their prose describes once-per-encounter activation
or a shared allowance. They must supply an independent mechanical benefit rather
than only access to other powers. Authored mixed benefits (including manual
movement/roll effects not encoded in native statements) remain eligible for the
existing reminder rules. The implementation uses rule structure and benefit text,
not a Channel Divinity special case; its full feature reference, powers and
shared-use tracker are preserved. Seventeen focused overview/model tests, web
typechecking and focused lint pass. The full print matrix was not rerun for this
selection-only change.
A read-only exact-profile evaluation confirms four reminders for Hu, with
Channel Divinity retained as a full feature but not a reminder; all 21 powers
remain in the sheet model.

Reminder fitting/source refinement (2026-10-14): Remember in play now measures
rendered entries and fills available left-column space rather than enforcing a
four-entry/320-character cap. It reserves the overflow caption only when needed;
long entries remain in full references. Basic-attack summaries can reduce their
weapon rows when the right column would otherwise overflow, retaining complete
alternatives in references. Live Silaqui review fits nine reminders and keeps both
columns above the footer (20/22 px clearance).

Grant/choice-only feats/features are excluded using actual Benefit text and
grant/select metadata rather than introductory flavor; mixed benefits remain
eligible. Additional Effects resolve exact provider IDs or uniquely known selected
names/suffixes and reuse the feature's full authored rule once, not once per
affected power. Unattributed identical effects deduplicate without merging
different texts. Original power/card effects and full references are unchanged.
A read-only exact-profile evaluation of Hu yields one Censure of Unity reminder,
no Level 1 Ordained Priest Feature wrapper, and five total reminder entries.
Verification: 23 focused sheet-model/render tests, web typechecking, focused lint
and formatting pass, along with the production web build and Chromium
overview-only Letter/A4 × color/monochrome PDF checks
(12 measured pages each, no overview overflow). The full public suite and
unchanged dense physical-card gate were not rerun for this focused change.

Summary geography (2026-10-14): Basic attacks move to the right column directly
below Languages, leaving the left column's remaining space for Remember in play.
Focused rendering coverage asserts column membership and ordering; calculations,
physical cards and reference contents are unchanged.
Verification: all seven overview rendering tests pass. The full test/print matrix
was not rerun for this small layout move.

Unified reminders (2026-10-14): The summary now has one Remember in play panel
for actionable feats, features and item benefits. The separate Feat reminders
category is removed; summary, scratchpad and full reminder reference consume the
same deduplicated model list. Up to four entries fit in the summary before the
existing measured compact fallback; all remaining entries stay in references.
Focused rendering coverage checks mixed origins, one heading, no duplicated feat
entry and preservation of the full feat reference.
Verification: 12 focused model/render tests, web typechecking and focused lint
pass. The full print matrix was not rerun for this category consolidation.

Feat-reminder refinement (2026-10-14): Summary feat reminders no longer take the
first four arbitrary short descriptions. The model marks authored in-play
conditions, ally-facing benefits and changed actions as reminder candidates,
excluding passive grants and armor-only loadout conditions from feat reminders
and the general reminder list. Full feat references remain intact. Hu's local
definitions confirm proficiency, trained-skill bonuses and unarmored AC as the
reported passive cases. Synthetic tests cover these patterns alongside retained
action/shift/ally-facing reminders; this is a display heuristic, not an evaluator
completeness assertion.
Verification: 12 focused overview/model tests pass, along with web typechecking
and focused lint. A read-only local projection of Hu excludes the three reported
feats and retains Battle Awareness. The full print matrix was not rerun for this
reminder-selection-only change.

Real-data overview integration (2026-10-14): The reviewed prototype now supplies
the normal character print preview: one summary, a paper scratchpad with usage
continuations, and measured full-description reference pages before the accepted
physical cards. Interactive View, saved characters and card rendering are not
changed. Full feature/feat rules and authored summaries are separate model
values; prerequisites, explicit training/slots, carried spares, learned references,
power levels, item powers (including hidden-card items), XP and narrative records
remain available. Reminder candidates retain authored text and prioritize allies;
Channel Divinity grouping requires its explicit keyword. Missing data and
oversized custom content remain explicit. See D078 and
`sheet-overview-prototype.md` for heuristics and review boundaries.

Overview verification: `nix develop -c node scripts/check-print.mjs --overview-only`
passes Chromium Letter/A4 × color/monochrome. The long-note fixture produces 12
measured pages in each case, all matching the generated PDF page count/dimensions,
with no overview overflow, tagged/selectable text, blank-HP behavior and the final
continued-note marker retained. This diagnostic deliberately excludes physical
cards; the default gate retains every card assertion. Browser review of Silaqui's
actual evaluated print preview confirms no overview page crosses its footer
(minimum 37 px clearance); summary, scratchpad, usage continuation and seven
reference pages remain available for owner feedback. The accepted physical-card
overflow blocker is unchanged. M5.6 remains open.

Checkpoint verification: `nix develop -c bash scripts/check.sh` passes
formatting, lint, all 696 tests in 83 files, workspace typechecks and the
production/PWA build. The default print check then stops on the same unchanged
Synthetic power 01 dense-card assertion (279/256 px at the 6.5 pt floor).
The fixture, assertion and minimum font remain intact. Later public-check stages
are not reached; this is not a clean full-gate or milestone completion claim.
Separately, `nix develop -c node scripts/check-built-pwa.mjs` passes;
the built web output contains no `.4ecp` or `.dnd4e` artifacts.

Earlier overview prototype (2026-10-14): A separate development entry at
`/sheet-prototype.html` presents four print-sized synthetic review pages:
summary, play scratchpad, full feature/feat references, and equipment/character
record. The scratchpad follows the private quicksheet's organizational pattern,
including numbered surge hearts and a multi-encounter matrix without copying
private rules or character content. Letter/A4 and monochrome controls are local
to the prototype. At that earlier checkpoint production sheets, card layouts,
data and settings were untouched; the integration above supersedes that boundary.
See `sheet-overview-prototype.md` for review scope and integration boundaries.
This is a design review artifact, not finalized pagination or milestone closure.
Feedback revisions: abilities are a compact six-row table above Skills, showing
full names, score, modifier and modifier plus rounded-down half level. Shared
headings use Ability/Score/Modifier/+½ level; four equal-width columns replace
slash expressions and repeated legends. Browser measurements confirm equal
column widths (within subpixel rounding), including no cell overflow on Letter/A4.
Skills use two name-first columns with superscript T training markers, muted
subscript governing abilities beside the name and rightmost bonuses. Ability/
skill tables have neutral alternating row fills; training no longer changes
row colors. The training key occupies the unused bottom-right skill row; there
is no Skills preamble. Passive senses use `Pass.` labels on one line. Basic
attacks now reuse `PrintPowerVariants` for melee/ranged weapon, attack and damage
tables, with synthetic illustrative loadouts. Feat reminders move below Languages
in the right column to keep combat references together on the left.
Health uses four equal HP/bloodied/surges/surge-value cells. Saving throws sit
in a fifth label-first defense cell (Saves); Fortitude/Reflex use full names.
Movement/awareness matches Health's four-cell row, with labels above values and
unqualified Speed. Skill cells have horizontal padding. The summary panel is now
named Health.
Summary XP/AP are removed; XP has scratchpad writing space and
a details-page advancement record. Tracking instructions/captions are removed.
Languages has a dedicated panel beside Skills. Scratchpad surges join
health, skulls replace death-save dots, the large heading/rest field are removed,
and the Channel Divinity example retains each power's action icon. Feature cards
are grouped by category; the power index shows levels or nonlevel origins.
Verification: `nix develop -c pnpm exec vitest run apps/web/src/prototypes/SheetPrototype.test.tsx`
passes 7 focused render/style tests; web typecheck and prototype lint pass at the
basic-attack checkpoint. In-app browser
review confirms all four fixture pages stay above their footers with no horizontal
page overflow on Letter (minimum clearance 49 px) and A4 (minimum 116 px).
Monochrome toggling is confirmed visually. Browser print/PDF output and arbitrary
real-data pagination are not acceptance-tested by this isolated review slice.

Printed-card product review accepted (2026-10-14): The product owner approved
the accumulated power/item card changes for a checkpoint commit. This includes
readable adaptive fitting, grouped item powers and metadata, weapon property
values, Additional Effects with provenance, inactive sibling clause filtering,
wrapped titles with anchored badges/icons, first-row keywords, softer internal
dividers and compact sustain action indicators. Private corpus/recovered sources
remain ignored; public regression coverage uses synthetic content. Next work is
the printable sheet's first two reference pages. M5.6 is still open; product
acceptance of cards does not remove the documented dense-card overflow boundary
or substitute for the complete milestone exit criteria.
Checkpoint verification: `nix develop -c bash scripts/check.sh` passes
formatting, lint, all 679 tests in 80 files, workspace typechecks and the
production/PWA build. It then fails the unchanged print-overflow assertion on
Chromium Letter color Synthetic power 01: body 279/256 px at the 6.5 pt floor.
This supersedes the earlier 279/222 px measurement below, but is not a passing
print matrix. Later checks in the script are not reached. The fixture/assertion
are preserved; dense-card continuation/overflow presentation remains deferred
to a separate product decision before M5.6 print-fit acceptance. No claim of
full public-check or milestone completion is made by this checkpoint.
Separately, `nix develop -c node scripts/check-built-pwa.mjs` passes;
the built web output contains no `.4ecp` or `.dnd4e` artifacts.

Card-header refinement (2026-10-14): Long titles now wrap naturally without
scaling title text; utility W/E/D badges remain fixed at the top right. Title
action icons align with the first text line, including wrapped titles. Keywords
return to the first subheader row, retaining their muted background and key icon.
Immediate Interrupt's octagon glyph uses an 80% optical scale within its unchanged
icon box to balance the font-based action symbols across app and printed cards.
Internal horizontal/vertical subheader rules are softened to 35% card color;
the bottom edge retains the prominent full-color divider. Cards remain fixed-size
and excess content remains subject to the existing fitting/overflow boundary.
Verification: `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts apps/web/src/print-card-fit.test.ts`
passes 18 focused tests. The full print matrix was not rerun for this style edit.
Sustain follow-up: authored Sustain action fields add a second action-cell line
with `step-forward` and the action type, preserving the complete clause in the
body. Ordinary cards retain their single action line. Distinct sustain types
remain individually visible; repeated labels are deduplicated in the header.
Verification: `nix develop -c pnpm exec vitest run apps/web/src/print-power-attacks.test.ts apps/web/src/print-layout.test.ts`
passes 33 tests; `nix develop -c pnpm --filter @4ecb/web typecheck` passes.

Class-feature clause filtering (2026-10-14): Personalized evaluated View/print
cards now omit confirmed inactive sibling clauses using the parent Class Feature
selection/category relationship, not hardcoded Censure/Covenant names. Ambiguous,
custom, unresolved, multi-pick and composite families retain their text; generic
Build details and legacy-cache sheets remain unchanged. See D077. The private Hu
diagnostic retains Fury's Advance's Unity clause and omits Angelic Alacrity's
Pursuit clause, with Pursuit/Retribution identified as inactive siblings. A local
content diagnostic with a selected-Wrath fixture retains Wrath and hides
Preservation/Malediction clauses. The latter is not a full Fei Zhu import replay
(only the PDF reference is available), and neither diagnostic is a same-profile
golden. Verification: `nix develop -c pnpm exec vitest run packages/sheet-model/src/power-feature-clauses.test.ts packages/sheet-model/src/index.test.ts`
passes 12 tests; `nix develop -c pnpm typecheck` passes workspace checks.
This presentation change does not close M5.6 or resolve the documented dense-card
overflow blocker.

Additional-effects checkpoint (2026-10-14): Printed power cards now show selected
variant conditional attack/damage reminders, keyword `:info` text, and recovered
striker extra damage. Conditional bonuses retain their provider/provenance and
stay out of ordinary totals. Legacy fallback retains selected weapon `Conditions`
verbatim as legacy-cache; equipped/saved main-hand evidence takes precedence over
the historical first-cache fallback. No reminders are pooled across inventory
alternatives. Populated effects participate in the body's existing fitting;
empty cards omit the section and its reserved writing area. Fixed geometry and
the 6.5 pt floor remain.
Empty-section follow-up verification: `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts apps/web/src/print-card-fit.test.ts`
passed 16 focused tests; populated effects remain in the fitted body.
Known effect providers now appear as bold leading `Name:` labels rather than
trailing parenthetical/hyphenated prose. This is presentation-only: reminder text
and provenance remain unchanged in the model; unidentified legacy text remains
verbatim rather than guessing names from parenthetical conditions.
Provider-label follow-up verification: `nix develop -c pnpm exec vitest run apps/web/src/print-additional-effects.test.ts apps/web/src/print-layout.test.ts packages/sheet-model/src/index.test.ts`
passed 22 focused tests; web typecheck passed.
See D076 and `character-import-and-sheets.md` for the source/selection boundary.
The original private Hu sample produces Censure of Unity reminders on all 11
cards whose first cached weapon contains that condition, with the same evaluated
+1 amount and authored condition; all 11 projected reminder strings match the
first legacy weapon cache exactly. This is diagnostic comparison against the
local profile, not a new same-profile golden. Native special Action Point cards,
dwarf Second Wind reminders and specialized generated keyword families remain
separate parity work. Verification: 68 tests in the focused rules-power,
sheet-model, print-layout and runtime-cache suites pass; workspace typecheck and
production/PWA build pass. `nix develop -c pnpm check:print` verifies the
new synthetic populated effects before reproducing the existing Chromium Letter
color Synthetic power 01 overflow (279/222 px at 6.5 pt). Its assertion and dense
fixture remain intact. This does not close M5.6 or its print overflow blocker.

Printed-card text-size checkpoint (2026-10-14): Display now offers a persistent,
browser-local preferred size of 6.5–10 pt in half-point steps, default 8 pt.
The preference sets body text, weapon tables, keywords, subheaders, and
proportional titles/labels/footers, with readable floors for compact text.
Automatic fitting now reduces body text, weapon tables, keywords and subheaders
(including additional attacks and item actions) together, preventing fixed
subheadings from squeezing multiattack prose too far. Titles and footers retain
their preferred sizes consistently across cards. Both item and power cards
start at the preferred size and shrink gradually only on overflow, retaining
fixed physical dimensions with a raised 6.5 pt minimum. Saved 6 pt preferences
are raised to the new minimum. The previous body-only fitting checkpoint passed
11 focused tests and all eight browser/paper/color print variants.
Readable-floor follow-up: 50 focused fit/layout/attack/item tests, web typecheck
and production build pass. The rebuilt `nix develop -c pnpm check:print`
currently fails on the deliberately oversized Synthetic power 01: body 279 px
in 222 px available on Chromium Letter color at 6.5 pt. Keep that fixture and
assertion unchanged; do not conceal the overflow by shrinking below the floor.
Screen print preview marks cards that still exceed their fixed geometry. A
continuation/overflow presentation decision remains necessary before M5.6 exit;
this is not a completed print-fit acceptance checkpoint.
Focused card-fit/layout/settings/item/sheet-model tests pass (62 tests in five
files), web typecheck and production build pass, and `nix develop -c pnpm
check:print` passes all eight Chromium/Firefox Letter/A4 color/monochrome variants
with 24 cards, five pages, no measured overflow, and short cards retaining 8 pt.
Local UI review confirms persistence of a 10 pt preference across reload,
individual fitting on Silaqui with no measured overflow at 8 or 10 pt, and
restoration of the default 8 pt preference afterward. Full milestone acceptance
remains separate.

The first reviewable M5.6 slice replaces the browser's print-preview-like
character route with a dedicated read-only View while retaining print as a
separate projection over the same semantic model.

- View now provides an at-a-glance summary, sticky section navigation, powers,
  equipment/item references, learned rituals/formulas/practices, features,
  notes, explicit recovery guidance, and direct Characters, Build, and
  Print/save-PDF actions. The print action first opens an explicit in-app
  preview of the actual print projection, with paper/color context, a return to
  View, and a second action that invokes the browser's print/save dialog; it no
  longer depends on a browser exposing print-media changes clearly. Screen
  references remain available regardless of which optional card groups the user
  includes on paper.
- The print projection now follows the recovered legacy sheet's purpose-built
  page grammar rather than flowing the whole semantic model through generic
  columns. Page one is a bounded character dashboard; page two is a bounded
  power/equipment/learned-reference index plus portrait and note panels. Feature
  groups are compact name indexes, so long descriptions can no longer collide,
  overlap, or force narrow columns off the physical page.
- Print cards have a dedicated renderer and the recovered fixed 233:321 aspect
  contract. They paginate explicitly in three-by-three pages (nine cards), use
  fixed physical dimensions for Letter and A4, and trim or reduce type inside
  the boundary rather than growing. Power cards project compact action/range and
  attack/defense/target bands, authored rules clauses, calculated equipped
  variants, and a compact usage-first type bar. Item cards project their legacy
  stat grid, properties/powers, and footer. Flavor, source citations, and
  presentation-only metadata are deliberately absent from physical cards;
  browser View retains its richer interactive cards. Composed magic-item cards
  now merge public base and enchantment fields so weapon/armor statistics are
  not lost behind the enchantment record.
- Item-card follow-up (2026-10-01): title bars now use the equipment/shop's
  category icons and readable bold sans-serif type. Physical statistics wrap
  without four/eight-entry caps; both recovered `Armor Bonus` and `AC Bonus`
  are supported. The revised combat-focused subheader groups melee weapons as
  Proficiency / Damage / Critical; ranged-capable weapons as Range / Proficiency
  / Damage / Critical on one wrapping row; implements as Critical; armor/shields as AC
  bonus then nonzero Check / Speed penalties. Missing fields and empty rows
  disappear. Enhancement is no longer a stat (2026-10-16): a bare `+N` is
  omitted, and `+N <what it modifies>` leads the card body as a rule. Shared
  prose no longer treats a heading-like final line (nothing after it) as a
  heading, so single-line rule values are not bolded with a trailing colon. Combat rows retain the earlier bold uppercase
  labels (Crit abbreviated; Proficiency abbreviates to Prof only on rows with
  Range) and use dot separators without boxed
  cells. Category, group, hands, armor type, rarity, and key ability move to
  compact metadata prose on the footer's left; slot/weight/price share its right
  with dot separators. Only worn items show slots, not weapons or implements.
  Critical entries with riders or conditional wording are freeform rules
  and remain labeled Critical lines in the body, not subheader values.
  Activated powers and freeform Property entries stay in the body.
  Item activation headers read usage/keywords from either field labels or body
  prefixes, including No Action and consumables. Inset headings use muted green/
  red/gray power-subheading backgrounds (#aaddaa/#ddbbbb/#d3d3d3) and dark text for
  At-Will/Encounter/Daily, matching power subheaders; Consumable and
  unknown headers retain their orange tint. Action and capitalized usage sit
  together with one bullet, not right-aligned at opposite ends. Regular-weight,
  comma-separated keywords align below the action text, not the icon. Disabling
  icons removes the icon column; monochrome headers remain light with dark text.
  Each complete inset item-power subsection has a 1px usage-colored border
  around both heading and padded white rules body, or orange for Consumable;
  monochrome uses a black border. General item rules remain outside the box.
  Enclosed-power follow-up: `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts`
  passed all 11 focused layout tests.
  Usage-color/inline-frequency/aligned-keyword follow-up:
  `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts`
  passed 11 focused layout tests; no full-suite rerun for this visual adjustment.
  Icons align to the action's first line when it wraps. Consumable prefixes
  without a colon (Coin of Good Luck) are recognized without losing Effect or
  Special clauses. Explicit Trigger/Effect/etc. clauses have
  bold labels; authored Augment clauses receive a separate labeled row within
  their power rather than being mistaken for passive item properties. Unknown
  activation forms stay intact.
  Separated-header follow-up verification: `nix develop -c pnpm exec vitest run apps/web/src/print-item-presentation.test.ts apps/web/src/print-layout.test.ts apps/web/src/Prose.test.ts`
  passed 56 focused tests; web typecheck passed. Private Coin of Good Luck
  diagnostic resolves Consumable/Free and preserves both Effect and Special.
  Verification: `nix develop -c pnpm exec vitest run apps/web/src/print-item-presentation.test.ts apps/web/src/print-layout.test.ts apps/web/src/Prose.test.ts`
  passed 52 focused tests; web typecheck passed. Private definition diagnostics
  confirm Flowform's Encounter/Augmentable/No Action header with separate
  Trigger, Effect and Augment 1 clauses; Guardian's Whistle resolves its label
  metadata into Daily/Teleportation/Move; Cape resolves Daily/Teleportation/
  Immediate Reaction.
  Weapon keyword `Properties` occupy a wrapping
  regular final stat-subheader row, without repeating them in the body.
  Following product-owner feedback, item Properties follows the numeric
  subheader rather than preceding it.
  Its bottom divider is omitted; power Keywords borders remain unchanged.
  Item stats have a full-color bottom boundary even for a single Crit cell;
  Properties now shares the stat row labels, values, background and spacing,
  rather than the separate Keywords-band styling. When present it is the final
  subheader row and has no bottom boundary; stat-only subheaders retain theirs.
  Paragraph-style `Property` entries remain in the body.
  Shared prose now renders legacy HTML-cell and tab-delimited tables as lightly
  styled semantic tables rather than concatenated or accidentally bold headings.
  The local Hunter's Quarry Effect parses as one two-column table with three
  data rows and no accidental heading; original content remains unchanged.
  Table cells remain escaped text; corpus HTML attributes are not rendered.
  Verification: `nix develop -c pnpm exec vitest run apps/web/src/Prose.test.ts apps/web/src/print-layout.test.ts apps/web/src/power-level-text.test.ts apps/web/src/print-item-presentation.test.ts`
  passed 50 focused tests; web typecheck passed. Existing dense-card print-fit
  blocker remains separate; no full-suite rerun for these presentation changes.
  Weapon keyword values retain authored casing with regular subheader value
  weight, rather than uppercasing every property name. A shared helper now recovers
  omitted numeric qualifiers from exact headings in authored Full Text
  Properties blocks. Hu's gouge projects Brutal 1 across item details, sheet
  cards and weapon metadata. Explicit values and ambiguous/missing evidence stay
  unchanged; raw properties remain context tags. The evaluation cache version
  is bumped for corrected weapon-property metadata.
  Verification: `nix develop -c pnpm exec vitest run packages/content-domain/src/index.test.ts packages/rules-engine/src/powers.test.ts packages/sheet-model/src/index.test.ts apps/web/src/EntityCard.test.ts`
  passed 79 tests; `nix develop -c pnpm exec vitest run apps/web/src/app-runtime.test.ts packages/rules-engine/src/powers.test.ts`
  passed 52 tests. Workspace typecheck passed. Private gouge diagnostic confirms
  original compact `Brutal` remains unchanged while projection is `Brutal 1`.
  General body rules (Special, Property, Critical riders and unknown notes)
  follow activated powers; only explicit Prerequisite/Requirement fields precede
  them. Authored order is retained within each group and on cards without powers;
  Special/Augment clauses within a power remain associated with that power.
  General-rule ordering verification: `nix develop -c pnpm exec vitest run apps/web/src/print-item-presentation.test.ts apps/web/src/print-layout.test.ts`
  passed 51 focused tests. Power Jewel's standalone Special field is confirmed
  in the local definition and now follows its activated Power subsection.
  Item-power usage/action headings are compact body subsections, aligned
  with rule text, using a tinted rounded strip inset within the body rather
  than a subheader-style grid, cell dividers, or edge-to-edge borders.
  A modest adaptive gap separates them from passive rules; action symbols follow
  the existing card icon setting and precede Usage / Action text.
  Follow-up verification: focused item-presentation/accessibility tests pass
  (38 tests), web typecheck passes, and local visual review confirms Bracers of
  Archery's passive Property precedes its icon-bearing Daily/Minor header.
  Grouped-layout checkpoint (2026-10-14): `nix develop -c pnpm exec
vitest run apps/web/src/print-item-presentation.test.ts
apps/web/src/print-layout.test.ts apps/web/src/EntityCard.test.ts
apps/web/src/accessibility-contract.test.ts packages/sheet-model/src/index.test.ts`
  passes 80 tests in five files. Web typecheck, focused ESLint, and production
  build pass; `nix develop -c pnpm check:print` passes all eight browser /
  paper / color variants. Visual review on Silaqui confirms melee/ranged rows,
  compact armor bonuses, dot-separated right footer details, and no measured
  item-body/footer overflow. Full milestone acceptance remains separate.
  Recognized item-power and consumable prefixes become compact usage/action headings; unknown wording
  remains intact. Category and level share the orange bottom bar, with slot,
  weight, and price in a compact footer; numeric weights/prices receive units.
  Ordinary weapons, armor, and gear are no longer universally labeled magic
  items. Weapon proficiency values are explicitly signed (Prof +3). Item-power
  body text receives a small side inset matching heading content padding.
  Recognized heroic/paragon/epic tier parentheses move from printed item titles
  into footer metadata; other parentheses and stored names remain unchanged.
  Focused item/layout tests pass (37 tests), and web typecheck passes for this
  follow-up. Inventory quantity is omitted from physical cards. Explicit flavor is
  omitted; unstructured custom instructions are
  preserved when no structured rules replace them. Shared category mapping
  uses neutral item/base-type metadata in the sheet model, not UI icons there.
  Recovered `PowerCardItem.UpdatePowerCardItem` informed base/enchantment field
  ownership. Public focused fixtures cover weapon, armor, implement,
  consumable, passive, and custom projections; the print matrix still uses
  generic synthetic item descriptions rather than every structured category.
  Product-owner review and M5.6's broader acceptance remain open.
  Verification: `nix develop -c pnpm exec vitest run
apps/web/src/print-item-presentation.test.ts apps/web/src/EntityCard.test.ts
apps/web/src/print-layout.test.ts packages/sheet-model/src/index.test.ts`
  passes 45 tests across four files. Web typecheck, focused ESLint, and production
  build pass. Visual review on the supplied character confirmed category icons,
  wrapping stat bands, grouped powers, and bounded long-title body layout.
  Item stat cells place labels and values inline on a shared baseline, wrapping
  long values without forcing short values onto a separate line.
  Ammunition uses Lucide `bow-arrow` through the shared item mapping, including
  mundane gear category metadata, across shop, equipment, details, and print.
  `nix develop -c pnpm check:print` passes all eight Chromium/Firefox
  Letter/A4 color/monochrome variants: 24 cards, five pages, no measured card,
  header-band, target, or table overflow. The matrix now covers a long item title
  and checks body boundaries as well as internal scroll overflow. Full milestone
  validation is deferred until the M5.6 acceptance checkpoint.
- Printed title line boxes use a 1.2 line-height to preserve descenders inside
  the clipped single-line header; usage bars and item footers vertically center
  their text. Power titles use bold Arial, matching the sans-serif body. The
  action/range and attack/target bands share text sizing and 0.1-inch icon boxes
  for equal single-line heights; long targets can still expand without clipping.
  Action/range and primary attack/target dividers share a per-card first-column
  width, measured from their widest intrinsic first cell at each fitted size.
  Reset that width before refitting so smaller preferences do not retain a stale
  split; secondary inset attack sections are unaffected.
  Shared-column verification: `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts apps/web/src/print-card-fit.test.ts`
  passed 16 focused tests; web typecheck passed.
  Subsequent attack headers use rounded tinted strips inset in the body,
  matching item-power headings without repeating the main subheader's dividers.
  Their rule text uses the same side inset as item-power text. Inset headers
  match their card's main subheader tint (including monochrome); row-leading
  separators and their occupied space are removed after target/stat fields wrap,
  recalculated during fit; wrapped target icons align with the attack icon above.
  Secondary headers accept only explicit authored phase targets, not copied
  primary target text from equipment variants. Same-target restrictions remain
  in their original Hit prose.
  Utility power title headers now include a fixed-size W/E/D badge at the right
  for At-Will/Encounter/Daily, with green/red/gray backgrounds and white text.
  The blue-utility option does not alter its usage color; monochrome keeps the
  letter in dark text on white. Titles truncate before displacing the badge.
  Badge verification: `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts`
  passed all 10 layout-contract tests; no full-suite rerun for this visual tweak.
  Verification for wrapped separator alignment and authored secondary targets:
  `nix develop -c pnpm exec vitest run apps/web/src/print-power-attacks.test.ts apps/web/src/print-card-fit.test.ts apps/web/src/print-layout.test.ts`
  passed 21 tests; `nix develop -c pnpm --filter @4ecb/web typecheck`
  passed. The local Assess and Strike definition has only a primary Target field;
  the primary Hit constrains its secondary attack to that same target.
  Authored target fields are omitted from the printed body only when the same
  target text is already displayed in that specific attack's header.
  A browser-local Display setting (on by default) moves action symbols into
  printed power titles and uses a generic timer beside the action description.
  Turning it off restores the symbol beside that description; actionless powers,
  item cards, and interactive cards are unchanged.
  Power Keywords now occupy an optional band immediately above the usage footer,
  below Additional effects, using
  the same bottom divider, spacing and icon size as action/attack rows, but a
  slightly more muted background (12% card color versus their 20%).
  A key icon replaces the visible Keywords label; values stay regular
  weight. Empty/whitespace-only keywords omit the entire row. There is no
  duplicate body property. Power card grids use five rows when keywords exist and four
  otherwise, with the body as the third flexible row and unchanged dimensions.
  Bottom-band placement verification: `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts apps/web/src/print-card-fit.test.ts`
  passed 16 focused tests.
  Key-icon subheader follow-up verification: `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts apps/web/src/print-card-fit.test.ts`
  passed 16 focused tests; web typecheck passed. Full browser print-fit acceptance
  remains a separate checkpoint.
  Keywords-placement verification: `nix develop -c pnpm exec vitest run apps/web/src/print-layout.test.ts apps/web/src/print-card-fit.test.ts`
  passed 16 focused tests; web typecheck passed. Full browser print-fit acceptance
  remains separate from this feedback change and its existing dense-card blocker.
  Printed action labels retain No Action (including authored qualifiers); only
  redundant Action suffixes such as Standard Action are abbreviated.
  Action-label regression verification: `nix develop -c pnpm exec vitest run apps/web/src/print-power-attacks.test.ts apps/web/src/print-layout.test.ts`
  passed 28 focused tests.
  Action symbol glyphs share a font-relative downward optical adjustment across
  print titles, subheaders, item powers and interactive cards/selection summaries.
  Separate per-surface shifts are removed to avoid inconsistent alignment;
  interactive action-icon boxes align to the heading center rather than baseline.
  Shared alignment and independent Additional Effects regression verification:
  `nix develop -c pnpm exec vitest run apps/web/src/ActionTypeIcon.test.ts apps/web/src/selection-summary-style.test.ts apps/web/src/print-layout.test.ts packages/rules-engine/src/powers.test.ts packages/sheet-model/src/index.test.ts`
  passed 63 tests across five files; no full-suite rerun for this optical tweak.
  Immediate Interrupt uses the octagon-minus icon across print and interactive
  action displays; other action symbols are unchanged.
  Printed attack targets use the crosshair icon rather than the bullseye.
  Empty printed action/type bands retain their spacing but omit the internal
  divider and icons (for example, Divine Sanction); sword icons appear only
  beside nonempty attack-type text.
  Card-label audit (2026-10-14): removed synthesized Recovery rules sections;
  healing/temporary-hit-point sentences remain solely in their authored Hit or
  Effect fields. The other synthesized rules label, Compatibility, is replaced
  by separate interactive calculation warnings, never physical-card sections.
  Rules-engine recovery metadata remains available for calculations. Remaining
  body labels originate from authored public fields or established prerequisite
  metadata. Additional effects is verified in recovered `PowerCardPower.cs`;
  approved Attack/Damage table and header labels are presentation, not new rules.
  Verification: `nix develop -c pnpm exec vitest run
packages/sheet-model/src/index.test.ts apps/web/src/print-layout.test.ts`
  passes 11 tests; web typecheck passes. The synthetic fixture contains recovery
  metadata and unsupported calculations while asserting only authored card
  fields and separately preserved calculation warnings.
  The printed attack-type cell uses a fixed sword icon to identify the field,
  independent of its melee/ranged/area text.
  Printed to-hit cells use Lucide's dices to distinguish the attack roll from
  attack type. The brief Nerd Fonts integration was reverted after visual
  feedback: its d20 glyph was too detailed at card-header size. No icon font,
  font preload, font-readiness print path, or font-generation tooling remains.
- The compact power header now removes the redundant word `Action`, uses the
  same icon-left rhythm for action/range and attack/target, combines the authored
  attack stat and defense into one cell, and lets the target cell grow vertically
  inside the fixed card so target text is never ellipsized. Both combat-band
  icons stay aligned to the top-left of their cells when either value wraps.
  The action/range and attack/target rows share one continuous header-band
  background in both color and monochrome output. Printed rule text
  reduces the corpus's established tier forms (`Level N:` alternatives,
  `Increase damage to ... at Nth level`, and Dragon Breath-style `Increase to
+N bonus and ... damage at Nth level` chains) to the highest tier applicable
  to the character. The same reduction now applies to character-view power
  cards. Damage replacement preserves the rest of a Hit effect; prose that does
  not match those forms remains untouched. Repeated full attack alternatives
  such as `Strength +2 vs. Reflex, Constitution +2 vs. Reflex, or Dexterity +2
vs. Reflex` use the configured highest-ability selection and established
  tie-break rules.
- Printed power identity is now usage-first. At-Will, Encounter, and Daily
  choose the default green, red, or gray treatment; Utility is retained as an
  explicit qualifier in the bottom type bar rather than replacing frequency or
  requiring a three-checkbox matrix. A Utility card's footer is always blue,
  while its other accents use the usage color by default. The off-by-default
  Display preference extends Utility blue to the entire card treatment. Numeric
  level shares the bottom bar, and the redundant class/source footer is omitted.
  Both modes leave the actual usage text visible. Item cards likewise omit the paper-oriented
  frequency matrix and source fallback while retaining authored item-power
  usage in their rules text. Focused print-layout/accessibility contracts, the
  web typecheck, and the Chromium/Firefox Letter/A4 color/monochrome print
  matrix pass with 24 fixed cards, five pages, and no card, band, or target
  overflow. Live Silaqui review covered both preference states and the compact
  attack form. Utility classification now relies only on explicit `Power Type:
Utility` metadata: attackless non-Utility cards such as Opportunity Attack,
  Divine Challenge, Divine Sanction, and other feature/rules-item powers keep
  their actual identity and omit a fabricated attack band. The paper title no
  longer includes a used-state checkbox; action symbols are optically centered,
  and Opportunity Action uses the reaction symbol instead of the standard-action
  dot. Authored body spacing now preserves logical groups: Hit/Miss/Effect and
  Trigger/Effect stay tight, while independent clauses start a separated
  section. Compact cards halve that section gap and condensed cards remove it to
  preserve fixed geometry. Weapon-compatible powers now place one concise
  attack/damage line per compatible owned weapon after the authored rules. Each
  line contains only weapon name, total bonus, and damage; equipment-state
  labels and the defense already shown in the header are omitted. Inventory
  alternatives remain visible, and the equipped-first variant still drives the
  compact attack header. Weapon lines inherit the same size and line height as
  other body text. Print cards now start at normal size and measure the rendered
  body against the available height, using compact/condensed text only when it
  actually overflows; hidden metadata, removed level variants, and omitted
  flavor no longer cause premature shrinking (including Divine Sanction).
  Summaries now consistently use a compact bottom table with one row per
  weapon and calculation cells such as `+12 → 2d8 + 5`, omitting the word
  `damage` and damage types already available in authored Hit/item rules.
  Single attacks and identical repeated calculations use a labeled
  three-column weapon/to-hit/damage table; distinct calculations retain combined
  cells and add numbered attack-column headers.
  When all of each weapon's phase bonuses match but damage differs, the table
  instead uses one shared Attacks column and Dmg 1/Dmg 2/etc. columns.
  All table forms sort equipped main/off-hand variants first, followed by other
  equipped implements/weapons and then inventory alternatives; within-group
  order and the underlying model are preserved.
  This consistent-layout follow-up passes eight focused print tests, the web
  build, focused lint, and all eight print-matrix cases; the harness checks every
  weapon table for cell overflow, not just the first table.
  The subsequent styling refinement uses soft alternating row backgrounds
  rather than cell borders, with slightly stronger multiattack-header shading.
  Automatic column sizing replaces the fixed 30%
  weapon column to reduce unnecessary name wrapping; focused print contracts
  cover the style and sizing boundary.
  Weapon names now use normal body weight, and the table sits at the bottom of
  the available body area rather than immediately following short prose. The
  minimum section gap and non-shrinking content preserve separation while the
  existing adaptive fit still measures the complete rules-plus-table body.
  This bottom-alignment refinement passes ten focused print tests, the web
  build, and all eight Chromium/Firefox print cases without body or table-cell
  overflow.
- Multiattack investigation confirmed the weapon-list limitation also affects
  attacks with the same ability but different damage or weapon roles. The local
  merged corpus's Ranger Sudden Strike uses Strength for both phases but has
  separate off-hand and main-hand Hit formulas; Driving Offensive likewise has
  different damage per phase. Prayer of Two Paths (Paladin) changes from
  Strength vs AC to Charisma vs Will. The evaluator now calculates damage and
  types separately for each ordered attack phase using the existing recovered
  component path. Explicit main/off-hand roles constrain equipped phase cells,
  while inventory alternatives remain hypothetical loadouts. Collapse compares
  resolved ability, numerical to-hit, damage expression, and availability rather
  than defense, intrinsic-bonus, or hand-role labels. Distinct columns retain
  simple Attack 1/Attack 2 titles; abilities are already in the body headers.
  Unavailable companion phases show a dash and retain the compatibility
  diagnostic; legacy snapshots without per-phase data keep their recorded
  primary summary and do not invent secondary values. Ongoing damage and riders
  remain in the full authored Hit text.
  A printed legacy-cache fallback now also retains every authored phase header
  and Hit block, showing a dash for secondary totals unavailable in the cache.
  Generic Attack fields after a secondary-section marker remain in that phase
  rather than being regrouped with the primary attack.
  Verification: 14 focused print/phase tests, the web typecheck, and focused lint
  pass. A read-only private diagnostic using Silaqui's imported inputs and the
  local Assess and Strike definition emits both calculated phases (Reflex
  off-hand and AC main-hand). The precise reported live card was not available
  in the inspected saved Silaqui views, so this verifies the fallback defect and
  calculation path, not a reproduction of the product owner's missing card.
  Follow-up: the engine cache revision is now v4 to invalidate persisted v3
  evaluations created before phase-aware calculations. The earlier renderer
  fallback preserved the secondary header but could not populate absent totals;
  fresh evaluation supplies the actual phase totals and damage. Secondary
  target cells remain blank without explicit phase-specific target metadata:
  copying the primary's `one creature` could imply a new choice when the first
  Hit instead requires attacking that same creature.
  Cache/target regression verification passes 64 focused tests across powers,
  runtime caching, printed phases, variants, and layout, plus the web typecheck
  and focused lint. Refreshing an already open app starts the new cache revision;
  character builds and serialized legacy snapshots are unchanged.
- Per-attack weapon-table checkpoint (2026-10-01): the focused rules-engine,
  sheet-model, printed-variant, and print-layout suites pass 50 tests. Workspace
  typechecks, focused lint, and the web build pass. `pnpm check:print` exercises
  the actual table component with public synthetic multiattack data in all eight
  Chromium/Firefox Letter/A4 color/monochrome cases: 24 cards, five pages, no
  body/band/target or table-cell overflow, and matching weapon/body text sizes.
  The harness now enters Firefox's in-app print preview before measuring; print
  media hides the preview controls and restores the physical page width in both
  browsers. The private Silaqui level-8 diagnostic retains 71/71 comparable
  cached power-field matches with no unsupported fields or mismatches. This is
  a cache comparison, not an exact same-profile multiattack golden.
- Rendered-fit checkpoint (2026-10-01): `pnpm exec vitest run
apps/web/src/print-layout.test.ts`, the web typecheck/build, focused ESLint,
  and `pnpm check:print` pass through `nix develop -c`. The print fixture
  now includes deliberately crowded prose and checks body overflow, matching
  weapon/body font sizes, and preservation of normal size on a short card.
  Chromium 152 and Firefox 154 pass all eight Letter/A4 color/monochrome cases:
  24 cards, five pages, no body/band/target overflow, and short-card body size
  6.7pt (8.93333px/8.9375px respectively). The action-symbol box now reserves
  enough height for the glyph without overflowing its header cell.
- Attack calculation and print projection are now phase-aware. The rules engine
  retains every authored attack's ordinal, resolved ability, intrinsic power
  bonus, defense, target, final total, and component provenance; primary and
  subsequent attacks are calculated independently. Printed cards render these
  as compact `⚔ +12 · STR+2 vs AC | target` rows, followed immediately by that
  phase's Hit and associated Effect clauses. Multiattack bands use their
  top-to-bottom order without ordinal prefixes; the weapon table retains
  numbered columns. A browser-local default-on Display
  toggle now hides equipped totals from printed attack bands when requested,
  leaving `STR vs AC` / `STR+2 vs Ref` while preserving all weapon-table totals
  and interactive cards, independently of weapon-table layout. This preference
  slice passes 47 focused header/layout/variant/accessibility tests, the web
  typecheck, and focused lint. Putting the complete to-hit first and separating the
  authored formula with a centered dot preserves a power's intrinsic `+2` without
  mistaking it for the total. Header-only defense abbreviations use `Fort` and
  `Ref`. The combined attack cell fits its content while long targets wrap in
  the remaining width.
  Requirements and other setup rules now follow the first attack band rather
  than splitting the two compact header bands, while still preceding Hit.
  Legacy cached weapon variants carry
  their recorded attack stat and an explicit zero intrinsic bonus into the
  shared sheet model, preventing a personalized `Charisma (+4)` annotation from
  being mistaken for an authored `Charisma +4` power formula.
- Evaluated cards now apply the canonical user-facing-field predicate after
  overlays, suppress machine metadata and ID tokens, preserve repeated authored
  combat clauses in ordinal order, and expose supported flavor and printable
  prerequisites. Known legacy table/paragraph layout tags become safe readable
  prose; unfamiliar markup is still escaped rather than interpreted.
- Rituals, alchemical formulas, and martial practices are semantic learned
  references rather than physical equipment or item cards. Ritual Scrolls
  remain physical equipment. Custom and unresolved inventory remains visible;
  it is not discarded to make the partition appear cleaner.
- Focused sheet-model/prose/structural tests, workspace typechecks, the
  production PWA build, and the Chromium/Firefox Letter/A4 print matrix are the
  checkpoint gate. The print matrix now asserts exactly two reference pages plus
  one page per nine-card chunk, fixed non-overflowing card boxes, all expected
  card content, hidden application chrome, paper dimensions, and color and
  monochrome modes. A live exact-profile Silaqui pass confirmed bounded summary
  pages, fixed card geometry, compact utility handling, and the absence of
  flavor on physical cards. Product-owner review is still required; this
  checkpoint does not close M5.6.
- The per-attack checkpoint passes the full repository gate: formatting, lint,
  566 tests, every workspace typecheck, production/PWA build, Chromium and
  Firefox Letter/A4 color/monochrome print checks with 24 fixed cards and no
  card/header/target overflow, deterministic public-pack checks, and the query
  benchmark. Live Silaqui review confirms the compact formula/total/target row,
  complete long Grab Attack target, recorded `DEX` fallback for legacy cached
  Quick Formation, and `Fort`/`Ref` header abbreviations.

## Extend two-click confirmation to the character library page (2026-09-28)

Follow-up to the same-day native-confirm() removal: the product owner asked
for the same click-to-arm, click-again-to-confirm pattern on the character
library page's (`/characters`) "Move to trash" button, alongside the
"Delete permanently" button already converted there.

- Extracted the pattern into a shared `useArmedAction(triggerAttribute)`
  hook (`useArmedAction.ts`) — only one id armed at a time, with the same
  outside-click/Escape dismissal both existing implementations already used
  independently. Refactored `EquipmentWorkspace.tsx`'s Remove button and
  `CharacterLibraryPage.tsx`'s "Delete permanently" button onto it (now
  three call sites; duplicating the dismissal listener a third time crossed
  the threshold worth generalizing).
- Applied the same hook to the active character card's "Move to trash"
  button: first click arms it (icon `trash` → `warning`, filled
  `var(--danger)` background, title "Click again to move to trash"),
  second click moves it to trash. Added the matching
  `.character-card-action.danger-action[data-armed="true"]` CSS rule.
- Verification: full web suite (548/548), typecheck, lint,
  `scripts/check.sh` all pass. Manual CDP verification of the trash
  button's full state machine (unarmed → armed → Escape-disarmed →
  re-armed → confirmed-and-moved-to-trash) confirms the exact
  title/aria-label/icon/`data-armed` transitions and that
  `Page.javascriptDialogOpening` never fires.

## M5.5 complete — builder and Equipment interface closure (2026-09-28)

The product owner gave final approval to the shipped builder, library,
Inventory/Loadout, Shop, unavailable-option, and item-acquisition interactions
on 2026-09-28. That approval follows the recorded prototype and production
review passes rather than replacing them: the combined Shop/ritual/practice
surface was accepted live on 2026-09-22, and the final review covered the
subsequent per-choice purchase pages, recursively nested item choices, sibling
Power detail card, destructive-only two-click confirmation, immediate
reversible equipment changes, and matched Equipment/Shop wallet sizing.

Every M5.5 exit criterion has direct evidence:

| Exit criterion                                                        | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Result |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Product-owner approval                                                | Recorded accepted passes for the library, builder, navigation, candidate tables, Loadout, Inventory, shared cards, Shop, and rituals/practices, followed by the 2026-09-28 final approval of the shipped interaction.                                                                                                                                                                                                                                                             | Pass   |
| Complete principal Equipment workflows without the retired Compendium | Inventory-first Equipment and its Loadout swap share one inspector; peer Shop Browse covers items, rituals, formulas, and practices with exact acquire/manage/learn semantics. Stale Compendium routes recover to Characters, and D062 records that Shop uses its own memoized main-thread filter rather than the retired general query worker.                                                                                                                                   | Pass   |
| Approved unavailable candidates and item-owned choices                | Every candidate table owns its focused rules-illegal toggle. Shop resolves each item-owned choice, including a selected candidate's recursively required choices, before acquisition; the stored occurrence tree retains exact evaluator and legacy-export identity. Resolved names and sibling Power cards keep the result attached to the item.                                                                                                                                 | Pass   |
| Functional/browser and structural safeguards                          | The current gate passes 548/548 tests, formatting, lint, every TypeScript project, production/PWA build, Chromium/Firefox Letter/A4 print checks, deterministic content checks, and the query benchmark. Focused live Chromium passes cover the production Shop and final Equipment interactions; automated Firefox print/layout coverage remains green. Semantic labels, ordinary keyboard controls, responsive sizing, and reduced-motion behavior remain continuous contracts. | Pass   |
| Reconciled durable and user-facing documentation                      | `roadmap.md`, `interface-design-brief.md`, `decisions.md`, this status record, the repository summaries, architecture/checklist boundary, and `user-guide.md` now describe the shipped topology and the same deliberate deferrals.                                                                                                                                                                                                                                                | Pass   |

M5.5 is therefore complete. M5.6 owns only the refined browser View parity
surface. M5.7 owns final UI cleanup and invited-beta hostability preparation;
M5.8 owns the beyond-parity desktop/tablet Play foundation, and M6 depends on
M5.8 before phone adaptation. M9 owns the lightweight best-effort
browser/visual-print, security, migration, representative-device, and
release-performance hardening pass. D063 explicitly
removes a formal accessibility-certification or cross-client support-matrix
program. The native equipment edge cases retained in D044 and exact rules
limitations retained by the M5 support contract remain visible compatibility
work, not hidden M5.5 blockers. The coordinator reran
`nix develop -c bash scripts/check.sh` on the exact documentation-closure
tree: all 548 tests, formatting, lint, workspace typechecks, production/PWA
build, Chromium/Firefox Letter/A4 print checks, deterministic public-pack checks,
and the query benchmark pass.

## Give the Equipment tab's wallet the same fixed width as Shop's (2026-09-28)

Product-owner report: on the Equipment tab, the wallet summary sat in a
`minmax(0, 1fr)` grid cell next to the Loadout/Inventory toggle and
stretched to fill it — expanding leftward across most of the pane instead
of staying a compact, fixed-size pill the way it appears in the Shop tab's
right rail (where its width comes for free from the rail's own
`clamp(28rem, 41vw, 32rem)` column).

- Added a `.funds-pane` rule giving it that identical `clamp(28rem, 41vw,
32rem)` width (plus `max-width: 100%` so it can still shrink on a narrow
  Equipment row rather than overflow) and `justify-self: end`, so within its
  still-flexible grid cell it hugs the right edge instead of stretching.
  Applies to both `FundsPane` usages (Equipment's inline placement and
  Shop's sticky rail placement) — harmless in the Shop rail, where the
  computed width already matched exactly (same `vw`-based expression,
  context-independent), confirmed via CDP (`getBoundingClientRect().width`
  512px in both tabs, and the Equipment wallet's right edge flush with its
  row's right edge — no leftover stretch space).
- Verification: full web suite (548/548 — no existing test covers this
  layout), typecheck, lint, `scripts/check.sh` (including the print
  computed-style contract, which didn't need updating) all pass.

## Replace native confirm() dialogs with in-place two-click confirmation (2026-09-28)

Product-owner request: the browser's native `confirm()` popup is clunky and
inconsistent with the rest of the UI. Audited every use in the app (4 total,
all in `EquipmentWorkspace.tsx`/`CharacterLibraryPage.tsx`) against the
stated principle — only confirm an action that's destructive or
irreversible — and handled each accordingly:

- **Equipment inventory "Remove" button** (destructive: loses the item with
  no proceeds) — replaced the native confirm with click-to-arm,
  click-again-to-confirm on the button itself. First click sets
  `data-armed="true"`: the icon swaps from `trash` to `warning`
  (`TriangleAlert`) and the button fills solid `var(--danger)` (its baseline
  is already the danger _text_ color, so the armed state needed a stronger,
  distinct signal — a filled background plus an icon change, not relying on
  color alone). The tooltip/aria-label switch to "Click again to remove"
  (and note the unequip side effect when relevant). Clicking elsewhere or
  pressing Escape disarms it, reusing the same dismiss-on-outside-click
  convention `openSaleId`'s sale menu already established in this file
  (`pointerdown` + `Escape` listeners keyed by a `data-*-trigger` attribute).
  Tooltip text also changed from "Remove without proceeds" to "Remove".
- **Equip-displace confirm** ("This will replace an item in the first
  compatible occupied Loadout slot.") — removed outright, no replacement.
  Displacing a Loadout occupant is reversible (re-equip it), so per the
  stated principle it doesn't warrant confirmation at all. The double-click
  equip/unequip toggle now always proceeds immediately; the row's tooltip
  wording was adjusted to state the replacement as fact rather than
  "after confirmation."
- **Quantity-reduction/sell-forces-unequip confirm** ("has no unequipped
  copies... will also unequip one copy") — also removed outright, same
  reasoning: unequipping is reversible, not data loss. The `−` quantity
  button and each sell-percentage option now act immediately.
- **Character library "Delete permanently" button** (genuinely destructive
  _and_ irreversible — purges from the trash) — this one does warrant
  confirmation, so it got the same two-click armed-button treatment as
  Remove rather than losing confirmation entirely: first click arms it
  (`data-armed="true"`, filled danger background, label changes to "Click
  again to delete permanently"), second click purges. Same outside-click/
  Escape dismissal convention as the Equipment button.
- Zero `window.confirm`/`window.alert`/`window.prompt` calls remain anywhere
  in `apps/web/src` (verified by grep).
- Verification: full web suite (548/548 — no existing tests referenced the
  removed confirm text or covered this interactive flow, so none needed
  updating), typecheck, lint, `scripts/check.sh` all pass. Manual CDP
  verification of the Remove button's full state machine (unarmed → armed →
  Escape-disarmed → re-armed → confirmed-and-removed) confirms the exact
  title/aria-label/icon/`data-armed` transitions at each step and that
  `Page.javascriptDialogOpening` never fires. Product-owner manually
  verified the interaction end-to-end.

## Resolve a chosen item power's own further choice at purchase time (2026-09-28)

Product-owner bug report: buying Genasi Soul Armor and picking its Ashfall
Evasion power caused a new "Ashfall Evasion Wisdom/Charisma/Intelligence"
choice to appear in the Build tab, grouped under "Race" — and locked
(unselectable). Root cause: item-owned choices are projected into the
rules evaluator so a chosen power's own effects apply, but Ashfall Evasion
itself has its own embedded choice (which ability governs it — an ordinary
part of how that power is authored, unrelated to genasi-ness). Once active,
the evaluator's generic per-occurrence scan found that embedded choice and
surfaced it as a real build-level choice: bucketed under "Race" because the
Build tab groups purely by the select rule's raw content-authoring type
label ("Racial Trait"), with no awareness of the actual grantor; locked
because resolving a choice requires locating its provider in the
character's normal level-by-level history, which the lookup never searches
inside inventory items for.

Rather than teaching that machinery to also reach into inventory items,
resolve it entirely within the Shop dialog, the same way as everything
else — as another page in the same purchase flow, using the exact
recursive occurrence-nesting the evaluator's projection step already
understands, so the evaluator sees it as already answered and never
surfaces it as an open build-level choice at all:

- `AcquisitionDialogPage`'s item-choice variant now carries a `slotPath:
readonly number[]` instead of a flat `slotIndex: number`, so a page can
  represent an arbitrarily nested choice (`[0]` = the item's own first
  choice; `[0, 0]` = that choice's chosen candidate's own first choice).
- New `itemChoicePages(entity, entities, characterLevel, selections)`
  (`ShopWorkspace.tsx`) depth-first-discovers every currently-needed page:
  each of `entity`'s own slots, and — once a slot has an answer — that
  candidate's own further choices, recursively. A candidate's choices only
  become visible once it's picked, so the page list grows as `selections`
  fills in; nothing guesses ahead at what an unpicked candidate might need.
  `acquisitionDialogPages` now takes the resulting path list directly
  (signature change, existing tests updated) instead of a bare count.
- New `resolveItemChoiceOccurrences(...)` mirrors that same recursion but
  builds the actual `BuildOccurrence` tree to store — each resolved
  sub-choice nested under its parent candidate's own occurrence, matching
  exactly where `build-projection.ts`'s existing projection step already
  looks for one. Confirmed this needs no evaluator-side changes at all: the
  projection's `visit` is already recursive over `occurrence.children`.
- `itemChoiceSelections` changed from `Map<number, string>` to `Map<string,
string>`, keyed by dot-joined path (`"0"`, `"0.0"`). Changing a choice now
  prunes any selections nested under it (`onChoose` deletes keys with that
  prefix) so switching to a candidate without a sub-choice doesn't leave a
  stale, harmless-but-confusing leftover answer for a different candidate's
  slot shape.
- Verification: 4 new unit tests covering nested-page discovery, nested
  occurrence resolution, and the stale-selection-pruning edge case, plus 2
  new `acquisitionDialogPages` cases for the new signature — full web suite
  548/548, typecheck, lint, `scripts/check.sh` all pass. Product-owner
  manually verified end-to-end: picking the power with its own further
  choice now presents it as a second page in the same dialog, and after
  the purchase completes, nothing related to it appears anywhere else in
  the Build tab.

## Move the Shop dialog's Resulting item/Price into the footer (2026-09-25)

Product-owner correction: "Resulting item"/"Price" lived in the dialog's
scrollable body, alongside the candidate list — on a page with a long list
(28 compatible base items, say), they could scroll out of view along with
everything else, even though the earlier scroll-gap fix already guaranteed
the _footer_ stays pinned.

- Moved `<dl className="shop-physical-summary">` out of
  `.shop-physical-dialog-body` and into `<footer>`, as its first child; the
  Cancel/Back/Next-or-Confirm buttons now live in a new sibling
  `.shop-physical-dialog-actions` wrapper. The footer already never scrolls
  (it's outside the flex-column body's `overflow-y: auto` region), so this
  makes the summary permanently visible regardless of list length or scroll
  position.
- Redesigned `.shop-physical-summary` for its new home: a compact two-row
  block (`font-size: 0.8rem`) that takes the remaining footer width
  (`flex: 1; min-inline-size: 0`) and truncates a long resulting name with
  an ellipsis rather than wrapping or pushing the action buttons
  (`flex: none` on the actions wrapper) off-screen. `.shop-physical-dialog
  > form > footer`changed from`justify-content: flex-end`to`space-between`to place the summary on the left and actions on the
right; split that rule out from the one shared with`.wallet-dialog`,
which keeps its own unrelated footer unchanged (`flex-end`, no summary).
- Verification: full web suite (302/302), typecheck, lint,
  `scripts/check.sh` all pass. Manual CDP verification: scrolled a 28-item
  candidate list to its true bottom and confirmed the footer — including
  "Resulting item"/"Price" — stays visible the entire time, on both the
  normal (45rem) and complex-choice-widened (58rem) dialog states.

## Fix: resolved-choice Power card was nested, not a sibling (2026-09-25)

Product-owner correction on the same-day secondary-detail-card checkpoint:
the resolved-choice Power card was placed _inside_ the item's own primary
card (via `EntityCardBody`'s `afterFields`, the same slot `ItemDetail`
already used for an item's own unconditionally-granted powers) rather than
as a sibling card immediately after it — unlike how a granted power is
shown in the Build choice inspector (`CandidateDetail.tsx`), where a
granted entity is a true sibling `CandidateDetailCard` in
`.candidate-detail-stack`, never nested inside the entity that grants it.

- `ItemDetail` (`EquipmentWorkspace.tsx`) no longer merges
  `resolvedChoicePowers` into `grantedPowerCards`/any component's
  `afterFields`. It now builds a separate `resolvedChoicePowerCards` list
  and renders it as a sibling of `primaryCard`, reusing the existing
  `formulaItem` sibling-wrapping branch (`.candidate-detail-stack`) that
  previously only fired for alchemical formula items — both a resolved
  Power choice and a formula item can now cause that wrapper, independently
  or together.
- An item's own unconditionally-granted powers (`composedGrantedPowers`,
  entirely unrelated to item-owned choices) are unchanged — still nested
  via `afterFields`, since the correction only concerns resolved item-owned
  choices.
- Strengthened the regression test (`EquipmentWorkspace.test.ts`) to assert
  structure, not just presence: the resolved Power's card must render after
  the primary card's own `</aside>` closes, confirmed via string-index
  comparison on the rendered markup (the SSR-only test convention this
  codebase uses for interactive component coverage).
- Verification: full workspace suite (544/544), typecheck, lint,
  `scripts/check.sh` all pass. Manual CDP verification confirms the
  rendered DOM: the Power card element is a direct child of
  `.candidate-detail-stack` and `.contains()` from the primary `<aside>`
  returns false for it.

## Shop acquisition dialog: per-choice pages and a detail card for complex choices (2026-09-25)

Follow-up to the same-day secondary-detail-card checkpoint: the product
owner approved a proposed design and asked for it, plus one refinement —
give each item-owned choice its own dialog page instead of stacking
multiple choices on one page.

- **`AcquisitionDialogPage` is now a discriminated union**
  (`{kind: "item-choice", slotIndex} | {kind: "physical"}`) instead of a
  flat `"item-choices" | "physical"` string. `acquisitionDialogPages`
  produces one `item-choice` page per slot, in slot order, before the
  physical page — so an item like Book of Undeniable Fire (two Power
  choices) now gets three pages total instead of one crowded page. Every
  page-comparison call site in `ShopWorkspace.tsx` (the header, the Next/
  disabled guards, the Resulting-item text, the Confirm/Buy/Give label)
  switched from string equality to `.kind`/`.slotIndex` checks.
- **A choice whose candidates are Powers now shows a two-column picker +
  detail-card layout**, reusing `.choice-selection-layout`/
  `.choice-editor-fields` — the exact same primitive Build's choice editors
  already use for "pick from a list, see the full card for whatever's
  selected." Left column: the existing `CompactChoiceButtons`. Right column:
  a full detail card for whichever candidate is currently selected
  (defaulting to the first, so something's visible immediately), built by
  exporting the previously-private `CandidateDetailCard` from
  `CandidateDetail.tsx` and calling it with just `entity` — it already
  handles a missing `candidate`/`relationship`/`themePowerLevel` and reads
  `hideFlavortext` from context itself, so no new card-rendering code was
  needed. A simple choice (resistance type, language) keeps the original
  single-column, no-detail-card layout — decided by a new exported pure
  predicate, `isComplexItemChoice(candidates)`, checking for a `"power"`
  candidate type (the same threshold `ItemDetail`'s granted-power filter and
  the resolved-choice secondary card both already use).
- **The dialog widens for a complex-choice page and narrows back down for
  every other page** (`shop-physical-dialog--detail`, 58rem vs. the normal
  45rem) — `.choice-selection-layout`'s two columns want more room than a
  single compact button list does, and confirmed via CDP that this resizing
  is clean (no layout jank, no reintroduction of the earlier scroll-gap bug
  — the detail card has no nested `overflow:auto` of its own, so it doesn't
  trigger the same `<dialog>` sizing quirk that a previous checkpoint fixed
  for the base-item list).
- Verification: two new `acquisitionDialogPages` cases (multi-slot
  pagination) plus a new `isComplexItemChoice` unit test; full workspace
  suite (544/544, +3), typecheck, lint, `scripts/check.sh` all pass. Manual
  CDP verification against a new three-page synthetic fixture (Power choice
  → resistance-type choice → base-armor pairing): page 1 renders the wide
  two-column layout with "Fireheart Blast" previewed by default and swaps to
  "Iceheart Blast" on click; page 2 renders the narrow single-column layout
  for the resistance-type pick; Back from page 3 to page 1 preserves both
  earlier selections; the final inventory entry composes both choices
  correctly ("Dual-Soul Public Plate of Probing +2 (Fireheart Blast, Fire)").

## Item-owned choice: show the chosen Power as a secondary detail card (2026-09-25)

Product-owner report: buying an item like Genasi Soul Armor (armor with an
item-owned choice resolving to a specific Power) showed no secondary detail
card for the chosen Power in Equipment's item detail pane, unlike how a
power such as Valorous Smite shows a granted power (e.g. Divine Challenge)
as a nested card beneath it. Traced the gap: `grantedDetailEntities`
(`builder-ui.ts`) — the existing mechanism behind that nested-card pattern —
only reads an entity's own unconditional `grant` rules; an item-owned choice
is a `select` rule resolved at purchase time and stored as a
`BuildOccurrence` child on the inventory entry's last element, which nothing
before this change ever resolved into a `ContentEntity` for card rendering
(`inventoryDisplayName` resolved it only far enough to read its `.name` for
the parenthesized-suffix string, then discarded the entity).

- Extracted `resolvedItemChoices(entry, byId)` (`equipment-ui.ts`) out of
  `inventoryDisplayName`'s inline logic — same resolution, now returning
  `{name, entity}` per resolved (non-`unresolved`) child instead of just a
  joined string, so both the display name and any future consumer share one
  source of truth. `inventoryDisplayName` itself is unchanged in behavior.
- `InspectedItemDetail` (`EquipmentWorkspace.tsx`) gained an optional
  `resolvedChoiceEntities` field; `inventoryItemDetail` populates it via
  `resolvedItemChoices`. `catalogItemDetail` (pre-purchase Shop browsing)
  doesn't set it — there's no resolved choice before a purchase exists.
- `ItemDetail` now merges `resolvedChoiceEntities` (filtered to
  `type === "power"`, matching the exact filter already used for granted
  powers — feats and other granted types don't get their own card there
  either) into the same `EmbeddedPowerCard` list as granted powers, attached
  to the item's last (enchantment) component — the same one the resolved
  child actually lives under. Reuses the existing primitive exactly as-is;
  no new card component needed.
- A resolved choice that ISN'T a power (a resistance type, a language) still
  shows only in the parenthesized name suffix, unchanged — those aren't
  card-worthy entities and getting one would just be noise.
- Verification: three new unit tests (`EquipmentWorkspace.test.ts`) —
  `inventoryItemDetail` resolves the chosen entity; `ItemDetail` renders a
  nested `theme-power-card` for a resolved Power; a resolved non-Power choice
  renders no such card. Full workspace suite (542/542, +3), typecheck, lint,
  `scripts/check.sh` all pass. Manual CDP verification against a synthetic
  fixture modeled on Genasi Soul Armor (armor enchantment with its own
  `select type="Power"` choice, paired with a base armor): after purchase,
  Equipment's detail pane for "Soul Public Plate of Probing +2 (Fireheart
  Blast)" shows a nested "Fireheart Blast" power card with its own
  usage/type/level line and flavor text, matching the Valorous
  Smite/Divine Challenge pattern.

## Shop acquisition dialog follow-up fixes (2026-09-24)

Four more product-owner review items on the same dialog, after using it hands-on:

- **Restored the "Resulting item"/"Price" summary on page 1**, but page 1's
  "Resulting item" always uses the generic form (e.g. "Armor of Resistance +2
  (Fire)") regardless of any base-item already picked on page 2 (persisted in
  `selectedPhysicalId` if the user went Back), while page 2 still shows the
  fully composed specific name (e.g. "Banded Mail of Resistance +2 (Fire)").
  Added `genericPreviewName`, computed identically to the existing
  `previewName` but always passing `undefined` for the physical base to
  `inventoryEntryForEntity`, so it can't pick up a stale page-2 selection.
- **The physical-item list's Name and Type columns are both now sortable**,
  matching the sort-button convention used by every other selector table in
  the app (`selection-sort-button` + chevron, toggling ascending/descending
  on repeat clicks). Added `physicalSort` state (defaulting to name/
  ascending, matching `compatibleBaseItems`'s existing name-sorted return
  order) and a `selectPhysicalSort` toggler mirroring the existing
  `sort`/`selectSort` pattern, scoped to this dialog only. The list isn't a
  real `<table>` (it's a radiogroup of `<label>` rows), so `aria-sort` —
  which the spec ties to `columnheader`/`row header` roles — isn't
  appropriate here; used a `data-sort-active` attribute instead and extended
  the shared chevron opacity/rotation CSS to match on it as an alternative to
  `th[aria-sort]`.
- **Fixed a real bug: page 2 left a large blank scrollable area below the
  footer.** Root cause, found via `scrollHeight`/`clientHeight` diagnostics
  in a raw-CDP repro with a 28-item candidate list: `.shop-physical-list` had
  its own `max-block-size: 20rem; overflow: auto` to keep long lists from
  growing the dialog, but `<dialog>` elements are `overflow: auto` and
  `height: fit-content` by UA default — nesting one auto-sizing scroll
  container inside another made Chromium compute the _outer_ `<dialog>`'s
  `scrollHeight` from the _inner_ list's unclamped content height (nearly
  1400px) while its rendered `clientHeight` stayed correctly clamped
  (~650px), so the dialog itself became independently, spuriously
  scrollable — revealing a gap of pure phantom overflow below the footer.
  Fixed by giving `.shop-physical-dialog` an explicit `max-block-size:
min(88vh, 42rem)` and `overflow: hidden` (so it can never itself scroll),
  making `form` a `flex: 1` column with its own `overflow: hidden`, and
  wrapping everything between `<header>` and `<footer>` in a single new
  `.shop-physical-dialog-body` (`flex: 1 1 auto; min-block-size: 0;
overflow-y: auto`) — the one legitimate scroll container. Removed the
  now-redundant per-child `max-block-size`/`overflow` from
  `.shop-physical-list` itself. Result: header and footer (Cancel/Back/
  Confirm) are always pinned and reachable; the body scrolls as one region
  only when content genuinely exceeds the dialog's height cap, with no
  phantom trailing space. Verified via the same CDP repro (a 28-item
  synthetic list, matching the real "Armor of Resistance" candidate count) at
  both a typical (1000px) and a short (800px) viewport height, scrolling the
  body to its true end and confirming the last row, summary, and footer sit
  flush with no gap.
- **The base-item list's rows didn't highlight on hover**, unlike every row
  in the main Shop browse table (`.shop-table tbody tr:hover`), which was
  jarring since both look and behave like item tables. `.shop-physical-list
label` previously only styled `:has(input:checked)` (selected) and
  `:has(input:focus-visible)`; added a matching `:hover` background
  (`var(--surface-subtle)`, the same token and `100ms` transition as the
  main table) plus `cursor: pointer`, ordered before the `:checked` rule so
  a selected row's accent background still wins over hover. The row
  background alone didn't match the main table's full hover treatment
  though — there, hovering also turns the item _name_ the focus color and
  underlines it (`.table-inspect-button:hover`); added the equivalent
  `label:hover .shop-physical-choice > strong` rule so the name itself
  reacts the same way.
- Verification: full public web suite (297/297), typecheck, lint, and
  `scripts/check.sh` all pass; manual CDP verification as above, plus a
  synthetic mouse-move check confirming the hovered row's computed
  `background-color` changes.

## Shop acquisition dialog simplification (2026-09-24)

Product-owner review of the two-page acquisition dialog (`.shop-physical-dialog`
in `ShopWorkspace.tsx`) asked for less chrome now that the item-owned-choice
naming design (previous checkpoint) carries most of the information the
removed elements used to convey:

- **Removed the "Step X of Y: ..." eyebrow line from both pages.** The dialog
  header is now just the `<h2>` and the close button.
- **Page 1's `<h2>` now shows the choice's own label** (the same text
  previously passed as `CompactChoiceButtons`'s `label` prop, e.g. "Choose
  damage type") instead of a generic "Buy/Give {item}" heading, and the
  redundant `selection-subsection-heading` legend inside
  `CompactChoiceButtons` is gone for this caller. Added a `hideLabel` prop to
  `CompactChoiceButtons` (`ChoiceEditors.tsx`) that keeps `label` as the
  fieldset's accessible name (via a `visually-hidden` legend) without
  rendering it visibly, for callers — like this one — that already show the
  same text as their own heading. Page 1's "Resulting item"/"Price" summary
  (`dl.shop-physical-summary`) is removed entirely; a single item-owned choice
  with no base-item pairing doesn't need a preview.
- **Page 2's `<h2>` is now "Choose base {kind} type"**, where `{kind}` is the
  same item-kind text the detail card's `entity-kind` eyebrow shows (e.g.
  "Armor", "Weapon") rather than the dialog's own `nouns.singular` value —
  those two disagreed in edge cases (the noun helper adds shield/holy-symbol
  special cases the card label doesn't have). Extracted the shared kind
  computation out of `EntityCard.tsx`'s `itemCardLabel` into a new exported
  `itemKindLabel(entity, physicalBase?)` (same logic, just without the
  trailing level `itemCardLabel` appends), and `itemCardLabel` now calls it
  instead of duplicating the logic. Corrected same day after initial review
  used `nouns.singular` instead. "Resulting item" is reformatted to the same
  composed name `inventoryDisplayName` produces elsewhere (base + enchantment + bonus
  suffix + parenthesized choice), computed from a live preview
  `BuildInventoryEntry` built from the current page-1/page-2 selections
  (`inventoryEntryForEntity`, already existed for the commit path) instead of
  the previous ad hoc `"{item} · {base}"` string. "Price" is unchanged.
- **The final submit button reads "Confirm" whenever page 2 (the physical/
  base-item page) is the last page**, replacing "Buy"/"Give" there; the
  single-page item-choices-only case (no base-item pairing needed) still
  reads "Buy"/"Give", since the product owner's request was scoped to "the
  2nd page".
- Deduplicated the `itemChoiceChildren`-construction logic that used to be
  inline in the submit handler only — it's now a single `useMemo`-free
  `resolvedItemChoiceChildren` computed value shared by both the live preview
  and the actual commit, so they can't drift.
- Verification: updated the one test (`builder-header-integration.test.ts`)
  that asserted on `CompactChoiceButtons`'s legend source text literally;
  full public web suite (297/297) and `scripts/check.sh` pass. Manual
  end-to-end verification through a production build via raw CDP confirms
  both pages render as described, the Back/Next/Confirm flow preserves
  selections, and the final inventory entry is unaffected
  ("Public Bastard Sword of Probing +2 (Fire)").

## Item-owned choice design simplification, round 3 (2026-09-24)

Further product-owner review simplified the design rather than continuing to
patch it:

- **A resolved item-owned choice now shows in the item's own display name**,
  as a parenthesized suffix — `Banded Mail of Resistance +2 (Fire)` — instead
  of a separate "Properties" line in the detail card. `inventoryDisplayName`
  (`equipment-ui.ts`) appends every resolved (non-`unresolved`) child on the
  holding's last element, stripped to its bracketed variant via the same
  `parentheticalName` helper the pickers use, comma-joined if an item ever has
  more than one such choice. An item with no resolved choice is unaffected.
  This is the single shared naming path already used by Inventory, Loadout,
  Shop, and the detail card header (`inventoryItemDetail`/`catalogItemDetail`
  both route through it), so the change is visible everywhere consistently.
- **The Equipment-workspace item-choice editor (previous two checkpoints) is
  removed entirely** — the product owner judged it redundant now that the
  name itself carries the information, given every purchase already resolves
  its choice through the Shop wizard (mandatory before Buy/Give completes)
  and legacy `.dnd4e` imports either already carry the recovered choice or
  didn't in the original game either. Removed as dead code, not just hidden:
  the `item-choice-panel` JSX and its CSS; the `onChooseInventoryChild` prop
  threaded from `CharacterEditorPage.tsx` through `EquipmentWorkspace`/
  `ItemDetail`; the `entry`/`entities` props `ItemDetail` only needed for
  this; the `choose-inventory-child` `CharacterCommand` (character-domain)
  and its reducer case; and `unresolvedInventoryItemChoices` (rules-engine),
  which in fact had no other caller even before this round. The Shop
  purchase-time wizard (page 1 of the acquisition dialog) is unaffected and
  remains the only way a choice is made — this is a real, acknowledged scope
  reduction: an already-owned holding whose choice was never resolved (never
  actually observed, but theoretically possible from an unusual import) now
  has no in-app editor. `itemChoiceSlots`/`itemChoiceCandidates`/
  `CompactChoiceButtons` remain in Shop's own dialog, which still needs them.
- **The composed bonus prefix is now a suffix, matching the legacy builder's
  "Item +X" convention, for every item type.** `formatInventoryItemName`
  (character-domain) previously special-cased armor/weapon/implement
  composition to read `+2 Banded Mail of Resistance`; other item types
  already displayed correctly because they fall through to using the raw
  (already suffix-authored) entity name unchanged. Changed the one line
  constructing the composed name so armor/weapon/implement items match
  everything else: `Banded Mail of Resistance +2`. Confirmed this is
  display-only — `formatInventoryItemName` has exactly three callers
  (`equipment-ui.ts`'s `inventoryDisplayName`, `sheet-model`'s card/equipment
  labels, and its own tests); `legacy-dnd4e`'s byte-preserving export does
  not call it, so the legacy-compatibility export contract is untouched.
- Verification: updated/added unit tests across `character-domain`,
  `equipment-ui.test.ts`, `sheet-model`, and `EquipmentWorkspace.test.ts` for
  the suffix ordering and the parenthesized-choice suffix (including the
  ordering between them: bonus before choice). Full public suite: 539/539
  tests (down from 546 — 8 removed with the deleted editor, all replaced or
  superseded by the naming tests), typechecks, lint, production/PWA build,
  and the print/style-contract gate all pass (`scripts/check.sh`). Manual
  end-to-end verification through a production build via raw CDP: buying an
  item needing only its own choice (no base pairing) now shows
  "Armor of Probing (Fire)" in Inventory; buying one needing both a
  choice and a base-item pairing (through the two-page wizard, unaffected)
  shows the full composed form, "Public Bastard Sword of Probing +2 (Fire)";
  clicking either item in Equipment confirms no Properties panel renders. No
  console errors.

## Item-owned choice product-owner review fixes, round 2 (2026-09-24)

Four more issues from continued product-owner review, all fixed and verified:

- **Compatibility header removed; its info was already available and more
  precise elsewhere.** The product owner pointed out that an enchantment's
  own "Armor"/"Weapon" specific field (already surfaced in
  `.item-card-descriptors` — the same field `compatibleBaseItems` in
  `equipment-ui.ts` reads) already names the exact compatible base types,
  making the separate compatibility header from the prior checkpoint
  redundant. Removed it entirely (`ItemDetail`'s use of `item.compatibility`,
  the `InspectedItemDetail.compatibility` field, and the `onInspect`
  4th argument in both `ShopWorkspace.tsx` and `EquipmentWorkspace.tsx`).
  `EntityCard.tsx`'s `itemDescriptorRows` now leads with the "Armor"/"Weapon"
  field instead of leaving it in the unordered tail group, so the same
  information is emphasized where it already lived.
- **Header/flavor-text spacing, found via the same investigation.** The
  `.candidate-detail > header.primary-detail-heading` box contributes its own
  bottom margin (`--entity-card-header-margin-bottom`, 0.85rem) _and_ flavor
  text (`.candidate-flavor`) supplies its own top padding (0.8rem); composed
  and top-level-power cards already zeroed the header's margin to avoid
  stacking both, but an ordinary single-entity card (e.g. an uncomposed Shop
  enchantment) never got the same treatment. Added
  `header.primary-detail-heading:has(+ .candidate-flavor) { --entity-card-header-margin-bottom: 0; }`
  so any card immediately followed by flavor text gets the same tight,
  single-source spacing. `scripts/check-print.mjs`'s computed-style contract
  gate had a hardcoded `"13.6px"` expectation for exactly this "ordinary
  header, then flavor" case — updated to `"0px"` to match the corrected,
  intentional rhythm (not a regression: the gate is what caught that this
  spacing is now shared code, verifying the fix rather than blocking it).
- **Item-owned choice candidates showed the full redundant name.** Real
  corpus candidates are named like `Armor of Resistance +2 (Fire)`, not just
  `Fire` — every option in a picker repeated the item's own name. Reused the
  existing `parentheticalName` helper (until now module-private in
  `builder-ui.ts`, already used by `groupParameterizedCandidates` for the
  established "Name (Parameter)" family/variant split, e.g. `Weapon
Proficiency (Greatbow)`) to display just the bracketed variant
  (`.variant`) wherever a candidate or an already-resolved choice is shown,
  falling back to the full name for any candidate that isn't
  parenthetically shaped. The stored `BuildOccurrence`/`ContentEntity` name
  is unchanged — only the display label is stripped.
- **Picker styling didn't distinguish header from choices.** Both item-choice
  pickers (the Shop dialog's page 1 and the Equipment-workspace editor) used
  ad hoc `<input type="radio">` markup with no dedicated styling, so the
  heading and the options read as the same weight. Exported the existing
  `CompactChoiceButtons` component (previously module-private in
  `ChoiceEditors.tsx`; already the established pattern for Gender/Alignment/
  retraining-target pickers elsewhere in the builder — a `<fieldset>` legend
  heading plus a button grid with a clear selected/bordered state) and reused
  it in both surfaces instead of hand-rolled markup, deleting the
  now-dead `.shop-item-choice-label`/`.item-choice-options` CSS.
- Verification: `EntityCard.test.ts` and `EquipmentWorkspace.test.ts` cover
  the descriptor-row promotion and the parenthetical-name stripping
  (unresolved picker and locked display) with a real "Armor of Resistance +2
  (Fire)"-shaped fixture, not just plain names. Full public suite: 546/546
  tests, workspace typechecks, lint, production/PWA build, and the updated
  Chromium/Firefox print/style-contract gate all pass (`scripts/check.sh`).
  Manual end-to-end verification extended the probe fixture with a `flavor`
  field and a realistic parenthetical candidate-name pattern, driven through
  a production build via raw CDP: the Shop dialog and the Equipment editor
  both now show plain "Fire"/"Poison" as clearly bordered `CompactChoiceButtons`
  options (selected state highlighted, matching the app's established
  choice-picker look) instead of full-name radio rows; the resolved/locked
  display also shows the stripped name; inspecting the weapon enchantment
  in Shop shows "Weapon" as the first descriptor row with no compatibility
  header, and the measured gap between the header and its flavor text
  dropped from a doubled margin to exactly the flavor element's own padding
  (0px extra). No console errors.

## Item-owned choice product-owner review fixes (2026-09-24)

Three issues the product owner found testing the prior two checkpoints against
the real corpus's Armor of Resistance, all now fixed and verified:

- **Candidate list was wrong, not just noisy.** `itemChoiceCandidates`
  (`equipment-ui.ts`) filtered only by content `type`, ignoring the select
  rule's `Category` expression entirely (`ItemChoiceSlot.category` was
  captured but never read). Real corpus "Class Feature"-typed records include
  many unrelated entities (ability scores, other features) narrowed only by
  Category, so every one of them offered as a "resistance type." Fixed by
  reusing the rules engine's own production matching — `RulesIndex.type`,
  `RulesIndex.categoryValues`/`categoryAliases`, and
  `matchesCategory`/`parseCategoryExpression` from `expressions.ts` — rather
  than reimplementing category logic; a small `WeakMap`-cached `RulesIndex`
  per `entities` array avoids rebuilding it per slot/render. `level` is now an
  optional third parameter (Shop passes `characterLevel`, the Equipment
  editor passes the holding's `acquiredLevel`) for the rare numeric/`$$LEVEL`
  category term; `$$`-dynamic prefixes and the five class/power-specific
  exceptions layered onto ordinary category matching do not apply to item
  properties and were deliberately not ported.
- **Shop dialog crammed both choices into one crowded page.** Restructured
  into a paginated wizard: item-owned choices are page 1, a compatible-base
  pairing is page 2 (only when both are actually needed — either alone still
  shows as a single page with no Back/Next, matching prior behavior). Footer
  shows Back (not on page 1) and Next/Buy·Give (Next advances when the
  current page is answered; the last page keeps the existing Buy/Give
  submit). The eyebrow reads "Step X of Y: …" only when there are multiple
  pages. Page sequencing is an extracted pure function,
  `acquisitionDialogPages(itemChoiceCount, physicalChoiceCount)`, directly
  unit-tested — the interactive paging itself isn't, since this codebase's
  React component tests are `renderToStaticMarkup`-only and cannot reach a
  dialog's post-click state; manual end-to-end verification (below) covers
  that gap.
- **Compatibility note visually inside the header, unstyled since it was
  first written.** Investigated via full git archaeology
  (`git log -p --follow` / `git log -S` across `EntityCard.tsx`/
  `styles.css`): this was never a regression from the M5.5 CSS-primitives
  consolidation or from this feature's own commits — `.shop-detail-compatibility`
  has had zero dedicated CSS since its introduction on 2026-09-22, always
  rendered through `EntityCardHeader`'s shared `subheading` slot (which is
  correctly still used for other header-level notes like "Unavailable"/
  "Replaces X" in `CandidateDetail.tsx` — untouched). It only became visible
  as a real issue once the new Properties panel started sitting directly
  below it. Fixed by moving Shop's compatibility note out of the header
  subheading and rendering it as an ordinary body row reusing the existing
  `.entity-card-rules` treatment (the same visual language as "PRICE"/
  "WEAPON" specific-field rows), so it now sits in the card's normal
  dark-background body, not the tone-colored header band.
- Verification: new unit tests — `equipment-ui.test.ts` (Category narrows a
  shared-type candidate pool to the correct subset, decoys excluded),
  `ShopWorkspace.test.ts` (`acquisitionDialogPages` page-sequencing table),
  `EquipmentWorkspace.test.ts` (compatibility markup sits after `</header>`).
  Full public suite: 545/545 tests, workspace typechecks, lint,
  production/PWA build, and Chromium/Firefox print checks all pass
  (`scripts/check.sh`). Manual end-to-end verification used an extended
  version of the prior checkpoints' public probe fixture — a `select`
  rule with an explicit `Category: Resistance` plus two matching candidates
  and two same-type decoys ("Dexterity", "Unrelated Class Feature") that must
  not appear — driven through a production preview build via raw CDP:
  - Purchasing an item needing only its own choice (no base pairing) still
    shows the correct two-candidate list (decoys excluded) with the earlier
    single-page flow intact.
  - Purchasing an item needing both an item-owned choice and a base-item
    pairing (a weapon enchantment) shows the wizard: page 1 "Step 1 of 2:
    Choose its properties" with Next disabled until a candidate is picked, a
    "Back" button appearing only from page 2 onward, page 2 "Step 2 of 2:
    Choose a compatible weapon" with the physical radiogroup and a "Buy"
    submit, Back correctly returning to page 1 with the earlier selection
    retained, and the finished purchase landing in Inventory correctly
    composed.
  - The Equipment-workspace editor (previous checkpoint) still offers only
    the correctly filtered candidates and still locks live on selection.
  - Inspecting a Shop weapon enchantment shows its "Compatible weapons"
    note as a normal body row beneath the header, not inside the
    tone-colored title band.
  - No browser console errors in any of the above.

## Equipment-workspace item-owned choice editor checkpoint (2026-09-24)

- Closes the M5.5 item-owned-choice deliverable's second half. The shared
  `ItemDetail` card (used identically by Inventory, Loadout, and Shop) now
  accepts an optional owned `entry` plus `entities`/`onChooseInventoryChild`.
  When the inspected holding's own element has unresolved `itemChoiceSlots`,
  it renders a "Properties" panel: one radiogroup per unresolved slot
  (candidates via the same `itemChoiceCandidates` helper the Shop dialog
  uses, now shared in `equipment-ui.ts`), or, once a slot has a resolved
  child, a locked read-only row (lock icon + slot label + chosen name) that
  is not re-editable — matching the product owner's "fixed at purchase,
  forever" model. Selecting a candidate dispatches the new
  `choose-inventory-child` command directly.
- `EquipmentWorkspace` tracks the inspected holding by `entryId` (not just
  the earlier detail snapshot) and re-derives the live `BuildInventoryEntry`
  from `build.inventory` on every render, so a choice made in the panel
  flips to locked immediately without needing to re-click the row. Shop
  catalog inspection (not an owned holding) continues to clear this and
  shows no properties panel, matching that a not-yet-purchased item has
  nothing to edit here — its own prompt is the purchase-time modal from the
  previous checkpoint.
- Verification: three new `EquipmentWorkspace.test.ts` cases (unresolved
  slot offers every candidate, a resolved slot renders locked and not as a
  radio input, catalog inspection omits the panel entirely) plus the
  existing `equipment-ui.test.ts`/`ShopWorkspace.test.ts` suites, all
  passing. Full public suite: 542/542 tests, workspace typechecks, lint,
  production/PWA build, and Chromium/Firefox print checks all pass
  (`scripts/check.sh`). Manual end-to-end verification extended the prior
  checkpoint's public probe fixture with a second, pre-owned holding that
  has the item's `select` rule but no stored child (simulating an import or
  a purchase made before this existed), driven through a production preview
  build via raw CDP: opening it in Equipment shows the properties panel with
  both candidates and no lock; clicking "Resist Poison" flips it to
  "🔒 Class Feature: Resist Poison" in the same render pass, with no
  options remaining and no console errors.
- This closes both named M5.5 item-owned-choice deliverables (purchase-time
  prompt and Equipment-workspace editor). What remains for M5.5 overall is
  product-owner review of the shipped interaction and reconciling the final
  milestone documentation — see `docs/roadmap.md`'s M5.5 closure status.

## Shop purchase-time item-owned choice checkpoint (2026-09-24)

- The Shop acquisition flow now prompts for an item's own choices (for
  example Armor of Resistance's damage type) at purchase time, using the same
  dialog and state machine as the existing enchantment-to-base-item picker
  rather than a separate flow. `beginAcquire` now also computes
  `itemChoiceSlots(entity)` (content-only, no character context needed) and
  opens the modal whenever either a base-item pairing or an item-owned choice
  is required; the previous instant-commit fast path is unchanged when
  neither is needed.
- The dialog renders the compatible-base-item radiogroup only when more than
  one physical option exists (unchanged), and one additional radiogroup per
  required item-owned choice slot, each listing every entity whose `type`
  matches the slot's required category. The eyebrow copy adapts to which
  sections are present ("Choose a compatible weapon", "Choose its
  properties", or both combined). Submission is blocked until every required
  slot has a selection; the resolved choices are built into
  `BuildOccurrence` children and passed through `inventoryEntryForEntity`'s
  new fourth parameter, which attaches them beneath the purchased item's own
  element (not the base item's, when both are present).
- Verification: new unit test in `equipment-ui.test.ts` covers
  `inventoryEntryForEntity`'s new parameter (with and without a base item,
  and the unchanged no-choice case). Full public suite: 539/539 tests,
  workspace typechecks, lint, production/PWA build, and Chromium/Firefox
  print checks all pass (`scripts/check.sh`). Manual end-to-end verification
  used a purpose-built public fixture (one Magic Item with a `select
Class Feature` rule and two candidate class features, no base-item pairing
  needed) driven through a production preview build via raw CDP: the Shop
  listed the item, Buy opened the dialog with eyebrow "Choose its
  properties", no physical-item section, one "Choose class feature"
  radiogroup listing both candidates, Buy disabled until a candidate was
  selected; after selecting and submitting, the item appeared in Inventory
  with no console errors.
- Not yet built: an Equipment-workspace surface for holdings whose
  item-owned choice is still unresolved (covers `.dnd4e` imports and any
  future edge cases where a purchase produced no prompt). That is the next
  checkpoint and closes out this M5.5 item.

## Item-owned choice domain foundation checkpoint (2026-09-24)

- `packages/rules-engine/src/build-projection.ts` gains `itemChoiceSlots(entity)`,
  a pure content-only helper (parses `select` rules via the existing `parseRules`)
  that reports the item-owned choice slots an item's own rules require (for
  example Armor of Resistance's damage type), independent of any character —
  safe to call before the item is ever owned, at Shop purchase time.
  `unresolvedInventoryItemChoices(inventory, entities)` scans every owned
  holding and reports which item-owned choice slots are still unfilled,
  regardless of equip state.
- This closes a real evaluation gap found while investigating: the existing
  evaluator already surfaces a pending item-owned choice as an
  `EvaluatedChoice` when the item is equipped (confirmed by probing), but
  never when it is carried unequipped — so a freshly purchased item produced
  no prompt at all. Rather than changing the core per-occurrence evaluation
  loop (risking leaking an unequipped item's other rules, like stat bonuses,
  into the character), the new functions are a separate, read-only surface
  that Shop and the Equipment workspace call directly; they do not touch
  `projectBuildForEvaluation`'s existing occurrence-materialization path at
  all, so no evaluated numeric output changes.
- `packages/character-domain/src/build.ts` gains the `choose-inventory-child`
  `CharacterCommand`: sets one child occurrence at `(entryId, elementIndex,
index)` under `BuildInventoryElement.children`. Distinct from `choose`
  because item-owned children live under inventory elements, not the
  level/grabbag occurrence tree `updateOccurrence` walks — `choose` cannot
  reach them today.
- New unit tests: 4 in `build-projection.test.ts` for the two rules-engine
  functions, 1 in `character-domain/src/index.test.ts` (sets, replaces, and
  rejects an unknown entry/element) for the new command. Full public suite:
  538/538 tests, workspace typechecks, lint, production/PWA build, and
  Chromium/Firefox print checks all pass (`scripts/check.sh`).
- Not yet wired to any UI: the Shop acquisition flow does not yet prompt for
  item-owned choices at purchase, and no Equipment-workspace surface yet lists
  or edits holdings with an unresolved item-owned choice. Both are the next
  checkpoint.

## Illegal-options toggle checkpoint (2026-09-24)

- Every `CandidateSelectionTable` now exposes a small icon-only toggle button
  at the top-right of its toolbar (after the result count), matching the
  legacy builder's placement. It uses lucide's `Scale` glyph (`Icon
name="scale"`) to signal a rules-legality filter, carries `aria-pressed`,
  `aria-label`, and a native `title` tooltip that both flip with the boolean
  state ("Show illegal options" / "Hide illegal options", with the tooltip
  spelling out "options the rules do not allow you to pick" so the exclusion
  reason — not general unavailability — is explicit), and its pressed state
  reuses the existing Favorites-toggle visual treatment.
- The underlying filtering mechanism (`isCandidateVisible` in `builder-ui.ts`,
  and the `visible`/`visibleCandidates` derivations in `ChoiceEditors.tsx`)
  was already implemented and unit-tested; it had been headless since the
  compact-layout density pass removed its control pending this redesign. This
  checkpoint only adds the control.
- `ReplacementEditor`, `ChoiceEditor`, and `RepeatedCandidateTableEditor` each
  now own local `showAll` state (`useState`, not a shared context) rather than
  reading the removed `ShowAllChoicesContext`. Because each is mounted keyed
  by `choice.id` at its call site, the toggle naturally resets to off when the
  focused choice changes, matching the documented "local to the focused
  choice, resets when focus changes" behavior with no extra reset code.
  `SkillTrainingEditor` has no candidate table (it uses a toggle-list
  presentation) and keeps its existing always-filtered behavior unchanged.
- `ShowAllChoicesContext` is removed as dead code: it had no `Provider`
  anywhere in the app and always evaluated to `false`.
- A new `accessibility-contract.test.ts` case source-verifies the toggle
  button's wiring, styling, and that each of the three choice editors owns
  local `showAll` state (component prop names are `showIllegal` /
  `onToggleShowIllegal`, matching the user-facing wording). Full public suite:
  533/533 tests, workspace typechecks, lint, production/PWA build, and
  Chromium/Firefox print checks all pass (`scripts/check.sh`). Manual
  verification used a production preview build against the existing public
  420-feat synthetic fixture (raw CDP, no extension available): the button
  renders at the table's top-right corner, toggling it flips
  `aria-pressed`/label/title with no console errors; that fixture has no
  ineligible candidates, so it does not exercise row reveal — the reveal logic
  itself is covered by the pre-existing `isCandidateVisible` unit tests, which
  are unchanged.
- Unrelated pre-existing Prettier drift in
  `packages/rules-engine/src/build-projection.ts` (present before this
  checkpoint, blocking `scripts/check.sh`'s formatting gate for anyone) was
  fixed as a small aside; the change is whitespace-only.

## Current stopping point

Milestones M1 through M5.5 are complete at their stated release boundaries. M4 is
the builder beta: it delivers the authoritative rules-backed editor and records
native parity risks. M5 is the functional MVP/core builder release. Profile
migration preview and explicit adoption are implemented, and the product owner
successfully opened, saved, and reopened several regenerated real level-8
characters in the original builder. Functional print regression coverage is complete in
Chromium and Firefox. M5.5 closes the approved builder, library, and Equipment
interfaces. M5.6 now owns only the refined browser View parity surface; M5.7
owns final UI cleanup and invited-beta hostability preparation; M5.8 owns the
beyond-parity desktop/tablet Play foundation, which M6 phone adaptation depends
on. A lightweight best-effort browser check belongs to M9. This project does not run a formal
cross-browser/device support matrix or an accessibility-certification program
(decision D063); continuous structural safeguards remain required throughout.
The installable PWA, update/offline
UX, content onboarding, public-distribution boundary, production Docker guide,
and authoritative exact-profile browser sheet are verified checkpoints.
The content model now supports an administrator-advertised immutable baseline
plus ordered local personal overlays. Same-origin downloads are size-bounded,
identity/digest verified, and cached for offline use; availability does not
imply activation. Profiles preview last-layer-wins collisions, materialize an
exact digest for existing workers, and preserve single-pack activation as a
one-layer migration. New character bindings record ordered layer digests and
the resolution policy. Personal packs have no upload path.
The focused Chromium workflow rendered a migrated one-layer profile, previewed
one layer with zero overrides and a resolved digest, and completed explicit
activation without console errors. Tablet and 375 px phone settings layouts
were also checked; the phone viewport had no horizontal overflow.
The first manual Hu attempt failed before opening because regenerated empty
`textstring` values self-closed; the legacy parser requires an explicit body.
Body-required leaves now serialize as paired tags, and that correction opens in
the original builder. The open then exposed evaluated ability totals written in
the base-allocation sheet field (Hu Wisdom 20 instead of 16). Both ability
scores then preserved the base allocation and Wisdom loaded correctly, but the
next run showed Strength and Intelligence one point high. Recovered native save
code proved that our extra root score block and levels-first ordering were
non-native; level-up choices themselves were not duplicated. Export now follows
the native sheet/campaign/levels/grabbag/text order, emits one sheet score block,
and rejects duplicate occurrence tokens. The newest correction opens in the
original builder, and PDFs exported there from the original and regenerated Hu
records are visually identical under manual comparison. Subsequent product-owner
testing successfully saved and reopened several regenerated real level-8
characters. That representative evidence closes the M5 legacy-application
criterion; future character-specific failures remain tracked compatibility bugs.

## Functional refactor Stage 0 baseline accepted (2026-09-23)

- A deterministic public fixture now supplies 420 feat candidates and 260 Shop
  records without depending on the ignored private corpus. Its normal unit test
  verifies stable encoding, content-pack validity, profile binding, and the
  expected high-cardinality shape.
- The production-preview Chromium harness covers cold library, direct editor,
  warm reopen, Build → Overview → Equipment → Shop → Sheet, broad candidate and
  Shop filtering, save/undo/redo, browser back/forward, and deep links. It
  records raw/gzip bundle sizes, worker construction, approximate IndexedDB
  records/bytes read, Long Tasks, mounted rows, query-to-paint, environment,
  run count, and variance. Timing remains evidence rather than a brittle CI
  assertion; broken behavior and browser errors are hard failures.
- The three-run public evidence records a 600,058-byte / 172,260-byte-gzip main
  bundle, 118.9 ms median direct-editor readiness, 58.0 ms median warm reopen,
  28.6 ms median candidate query-to-paint, and 31.2 ms median Shop query-to-
  paint. Warm tab changes created no worker, and interaction-attributed Long
  Tasks remained absent.
- The candidate table fails the approved DOM guardrail honestly with 420
  mounted rows; Shop passes at exactly 200. Cold library reads approximately
  797,000 payload bytes, dominated by two content-pack reads, while the first
  direct editor reads approximately 1,192,771 bytes, dominated by three pack
  reads. These remain owned by Stages 3 and 1 respectively.
- Candidate, Inventory, funds-dialog, Shop, sheet, and print-media screenshots
  were reviewed. Existing Chromium/Firefox PDF checks remain authoritative for
  cross-engine print output. The coordinator accepted the baseline, including
  its honest 420-row failure and full verification evidence. Stage 0 is complete;
  Stage 1 — Storage and cache mechanics is the next stopping point.

## Functional refactor Stage 1 implementation checkpoint (2026-09-23)

- IndexedDB schema 5 adds transactionally maintained character/pack metadata
  sidecars plus a distinct rendered-thumbnail store. Upgrades backfill schemas
  1–4 without replacing payload stores or migration journals; lazy character
  migration, backup restore, trash/restore, purge, install, and removal keep
  projection writes atomic. Already-version-5 development databases with an
  incomplete pack sidecar now self-repair missing or orphaned projections from
  the authoritative store; healthy listings inspect keys only and do not clone
  encoded pack values. Metadata never carries the retained portrait source.
- The character library reads and partitions summaries once. Pack list,
  manifest, and activation checks no longer clone encoded packs. Public decoded
  and encoded install APIs still validate. The internal seam can store only a
  runtime proof created by decoding and validating the exact stored bytes;
  corrupt, mismatched, and forged artifacts are rejected.
- Exact evaluation promise caching now has one application-runtime owner. Hits
  refresh the 32-entry LRU recency, while persistent cache version/profile/input
  isolation and malformed/read/write failure recovery remain unchanged.
- The comparable public three-run baseline records 1,822 median cold-library
  payload bytes (-99.77%) and 469,440 direct-editor bytes (-60.64%). Direct
  editor, warm reopen, and main-bundle gzip changed +2.0%, +3.6%, and +0.6%,
  within the approved 10% guardrail. No interaction Long Task or warm-tab worker
  appeared; the known candidate-row failure remains Stage 3 work.
- Portrait list reads fetch only the rendered thumbnail sidecar, which is still
  bounded by the domain's 5 MiB accepted data-URL limit. Tests prove that a
  large retained source image and legacy source XML remain only in the
  authoritative character record and are absent from both listing stores.
- Focused Stage 1 suites pass 46 tests. The full public gate passes formatting,
  lint, 69 files / 512 tests, all workspace typechecks, the production/PWA
  build, Chromium and Firefox print matrices, deterministic content checks, and
  the query benchmark. The coordinator independently reran the full gate on the
  final tree and accepted every Stage 1 exit criterion. Stage 1 is complete;
  Stage 2 — Route-level lazy loading is the next stopping point.

## Functional refactor Stage 2 complete (2026-09-23)

- Settings, the character editor, and the character sheet now ship as
  independent route chunks; the library remains in the initial shell.
  `HideFlavortextContext` lives in its own dependency-light module so the shell
  no longer imports the shared card implementation solely to provide display
  state.
- Direct Settings/editor/sheet hashes begin only their requested chunk before
  mounting the shell. This preserves direct-link readiness without loading any
  workspace chunk on the default library route. Later navigation uses an
  accessible Suspense landmark, focuses the resolved main landmark, and sends a
  failed chunk to the reloadable application error boundary.
- The final-tree comparable three-run production baseline records a 113,334-byte
  gzip initial graph, 34.6% below Stage 1 and below the 120 KiB target. Against
  Stage 0, direct editor (122.9 ms), warm reopen (57.6 ms), candidate interaction
  (29.0 ms), and Shop interaction (31.3 ms) remain within the 10% guardrail. No interaction Long
  Task or warm-tab worker was observed.
- All route chunks and workers remain in the service-worker precache. A direct
  sheet reload passed with network emulation offline, the production journey
  retained back/forward behavior and session state, and blocked-chunk recovery
  reached the captured error UI. The existing Chromium/Firefox print matrix
  remains the authoritative print gate.
- Raw measurements and reviewed screenshots are in
  `docs/evidence/functional-stage2-2026-09-23/`, including representative
  Firefox Settings/library routes and Chromium loading/recovery states. The
  known 420-row candidate failure remains Stage 3 work. The full public gate
  passes formatting, lint,
  70 files / 518 tests, workspace typechecks, production/PWA build,
  Chromium/Firefox print matrices, content determinism/validation, and the query
  benchmark. The coordinator and product owner accepted every Stage 2 exit
  criterion with no deferred incompatibility. Stage 2 is complete; Stage 3 —
  Bound Builder candidate rendering is next.

## Functional refactor Stage 3 complete (2026-09-23)

- The Builder candidate selector, its favorites store, and its inspection-
  initialization context moved from `CharacterEditorPage.tsx` into
  `apps/web/src/CandidateSelectionTable.tsx` with no behavioral change beyond
  the paging added in this stage. Filtering, favorites, type grouping, feat-
  family folding, and sorting still run over the whole candidate corpus;
  `apps/web/src/candidate-table-paging.ts` then bounds the mounted rows to 200
  per page (candidate and feat-family rows), repeating a section header on
  every page it spans and placing a collapsed or trailing section on the page
  where its rows would begin.
- The table opens on the page containing the initially selected row and pins
  that page against later selection or expansion changes; filtering, the
  Favorites toggle, and any sort change return to page 1; changing page scrolls
  the table's own viewport to the top. Selection never reorders rows. Paging
  reuses the Shop's `.equipment-pagination` control markup and only appears
  when more than one page exists.
- The product owner approved a lighter Stage 3 verification bar for this
  personal-use application: focused regression tests, the full public
  `scripts/check.sh` gate, and one desktop Chromium pass with before/after
  screenshots, rather than the plan's full cross-browser/tablet/dark-mode
  matrix.
- `apps/web/src/candidate-table-paging.test.ts` covers empty/short/exactly-200/
  thousands-row totals, stale-page clamping after the result set shrinks, the
  page containing an out-of-window selected row, and section-header repetition
  across pages and at collapse boundaries. `scripts/check-functional-baseline.mjs`
  adds a first-run `checkCandidatePaging()` browser check that walks every page
  via Next, asserting the pager label, a scroll reset to the top on each page
  change, that sorting and filtering both return to page 1, and that no page
  ever exceeds 200 mounted rows.
- The final-tree public gate and functional-baseline harness both pass: the
  candidate DOM guardrail that failed at 420 rows in the Stage 0 baseline now
  passes at exactly 200; every `checkCandidatePaging()` assertion passed
  against the full 420-row synthetic fixture; interaction metrics (63.1 ms warm
  reopen, 28.4 ms median candidate query-to-paint, 33.9 ms median Shop query-
  to-paint, no interaction Long Task, no warm-tab worker) remain within the
  Stage 0 guardrails. Raw evidence and reviewed screenshots (including
  `candidate-table-page-2.png`) are in
  `docs/evidence/functional-stage3-2026-09-23/`; the added pager does not crowd
  the table at the established 1440x1000 desktop viewport.
- No evaluator or persistence semantics changed. Stage 4 — deciding Shop's
  indexing architecture — is next and requires the plan's product decision gate
  before any implementation begins.

## Functional refactor Stage 5 complete (2026-09-23)

- Following the Stage 3/4 precedent, the product owner approved a minimal
  verification bar for this stage's small, behavior-preserving fix: one
  focused test, the full `scripts/check.sh` gate, and a manual browser check,
  rather than the plan's full evaluator-goldens/cancellation/Chromium+Firefox
  matrix.
- The single rules worker processes `evaluate` requests strictly FIFO and runs
  each one synchronously to completion. The editor previously always
  dispatched the (usually hidden) planning evaluation before the visible
  current-level evaluation whenever a user browsed a future level — a normal,
  supported workflow. `evaluationDispatchOrder` (new, in
  `builder-evaluation-plan.ts`) decides which distinct evaluation requests are
  needed given the current/selected/planning horizons and returns them in
  priority order, so `CharacterEditorPage.tsx` now dispatches any distinct
  current- or selected-level request before the planning request. Which result
  a coincident consumer receives is unchanged; no priority queue,
  cancellation, batching, or incremental evaluation was introduced.
- `builder-evaluation-plan.test.ts` covers every branch of
  `evaluationDispatchOrder`. Web typecheck and the full
  `nix develop -c bash scripts/check.sh` gate pass. A manual dev-server
  browser check confirmed the header stays pinned to the current effective
  level while browsing an unpopulated future level, and that editing at the
  current level still evaluates and updates the header.
- That manual check also surfaced an unrelated, pre-existing bug (confirmed via
  `git stash` to reproduce identically without this change): a URL-
  canonicalization effect around `CharacterEditorPage.tsx:4417` can crash the
  editor with a React "Maximum update depth exceeded" error when navigating
  from a level with available choices to one with none and back. The product
  owner asked for this to be fixed as a follow-up aside; see the next entry.

## Functional refactor Stage 6 complete — program closed (2026-09-23)

- Following the Stage 3–5 pattern, the product owner rejected Stage 6's full
  planned scope (extracting controller/state hooks out of the orchestration
  component itself, dialog-lifecycle/sortable-header extraction, and replacing
  source-text tests with rendered behavioral tests) as disproportionate risk
  for a personal-use application with no concrete driving problem — the audit
  finding behind this stage was only that `CharacterEditorPage.tsx` is long,
  not a measured defect. Approved scope: low-risk file splits only, moving
  already-distinct helper components verbatim and leaving the orchestration
  component's internals untouched.
- Extracted `CharacterOverview.tsx`, `CandidateDetail.tsx`,
  `BaseAbilityScoreEditor.tsx`, `ChoiceEditors.tsx` (the cohesive
  `ChoiceEditor`/`ChoiceFlowSection`/`RepeatedChoiceGroup`/
  `RepeatedCandidateTableEditor`/`RetrainingControls`/`BackgroundChoiceGroup`/
  `SkillTrainingEditor`/`AbilityIncreaseEditor`/`BuildPresetPanel`/
  `CompactChoiceButtons`/`ReplacementEditor` cluster), `CharacterDetailsEditor.tsx`,
  and a small shared `builder-choice-context.tsx` from `CharacterEditorPage.tsx`.
  Exact line ranges were relocated with `sed`, not retyped, eliminating
  transcription risk; small pure helpers shared across the new file boundaries
  moved to the existing `builder-ui.ts`. `CharacterEditorPage.tsx` shrank from
  5,882 to 2,337 lines (-60%); the 2,100-line orchestration component itself
  was left unchanged.
- The four affected source-text contract tests
  (`accessibility-contract.test.ts`, `candidate-table-initialization-contract.test.ts`,
  `builder-header-integration.test.ts`, `option-details-empty-state.test.ts`)
  were updated to read each assertion from its new file location — the same
  style of check, redirected, not replaced with a different test approach.
- Full workspace typecheck, lint, the complete 71-file/529-test suite, and
  `nix develop -c bash scripts/check.sh` all pass with no regressions.
  A live dev-server smoke test (seeded synthetic fixture, raw CDP, no browser
  extension available) exercised every extracted file's real render path —
  Ability Scores, the Feats candidate table, Overview, Character details, and
  clicking a feat to populate the detail pane — with zero browser console
  errors or exceptions.
- Stage 6 is complete under the approved reduced scope. This closes the
  functional refactor and performance program: Stages 0–6 are all complete or
  complete-as-adjusted, each with an explicit product-owner scope decision
  recorded in `docs/functional-refactor-plan.md` where the approved scope
  differed from the original audit-driven plan.

## Level-navigation crash fix (2026-09-23)

- Manual browser verification during Stage 5 found that navigating from a
  level with available choices to one with none and back (e.g. level 1 to
  level 2 in the synthetic fixture) could crash the character editor with a
  React "Maximum update depth exceeded" error.
- Root cause: `CharacterEditorPage.tsx`'s canonicalization effect (which syncs
  derived `activeLevelSection` to the URL via `onNavigate`) called `onNavigate`
  unconditionally on every dependency change, even when the target navigation
  already matched the current URL. This could oscillate against the companion
  effect that reads the URL's section back into `selectedSectionByLevel`.
  Fixed by adding a guard so the effect is a no-op once the URL already
  matches the canonical level/section.
- Verified by reproducing the exact original crash sequence against a dev
  server both before the fix (crash reproduced, and confirmed via `git stash`
  to be present without the unrelated Stage 5 change too) and after (no
  crash, no console errors, URL settles at the correct preferred section).
  Full `nix develop -c bash scripts/check.sh` passes. No new automated
  test was added — the guard sits inline in tightly-coupled render-time
  derived state, and extracting it would be a larger refactor than this
  quick-aside fix's scope — so the manual browser reproduction is the
  regression evidence.

## Functional refactor Stage 4 complete (2026-09-23)

- Stage 4's original scope called for prototyping and measuring two competing
  Shop indexing architectures. The product owner rejected that as
  disproportionate for this personal-use application and approved a direct
  code-reading audit instead, clarifying that "unnecessary resource (re)loads"
  and "exponential/geometric complexity" were illustrative examples of the
  magnitude worth fixing, not an exhaustive checklist.
- The audit found `ShopWorkspace.tsx`'s filtering pipeline (category → advanced
  filters → search → slot/subtype → family grouping → sort) is a chain of
  `useMemo`s, each linear in record count and memoized on its real
  dependencies, with `entities`/`byId` loaded once per character session
  rather than reconstructed per render. No exponential/geometric complexity or
  unnecessary reload was found, so no new Shop indexing architecture is
  adopted; Shop's existing main-thread approach is unchanged.
- Separately, the audit confirmed by exhaustive grep and the production bundle
  report that the M2 general query worker (`query.worker.ts`,
  `QueryWorkerClient`, `AppContentRuntime.getQueryClient`) had zero production
  callers — Shop never adopted it after its 2026-09-22 redesign — yet it was
  still built, shipped (~58 KB / ~17 KB gzip as `query.worker-BDBrJK5s.js`),
  and precached by the service worker. That dead code was removed from
  `apps/web`; `@4ecb/query-engine` and `scripts/benchmark-query.ts` (still
  exercised by `scripts/check.sh`) are unaffected.
- This is recorded as `decisions.md` D062, with a superseding status note added
  to D017, and `docs/query-engine.md`'s contract and worker/persistence
  sections updated to describe the current state.
- Verification: updating `app-runtime.ts` (dropped `QueryRuntimeClient`,
  `QueryEntry`, `getQueryClient`, and the `createQueryClient` option) and its
  focused test file, then deleting `query.worker.ts`, `query-client.ts`, and
  `query-worker-messages.ts`. The web package typecheck passes, the focused
  `app-runtime.test.ts` suite passes 10/10, the production build no longer
  emits a `query.worker` chunk, and the full
  `nix develop -c bash scripts/check.sh` gate passes. Stage 5 —
  Evaluation scheduling is next.

## M5.5 shared visual-contract consolidation checkpoint (2026-09-23)

- Cross-workspace selection headings now use authoritative named typography
  roles, with explicit compact Overview and panel variants instead of
  feature-selector overrides.
- Candidate, Inventory, and Shop category rows share one collapsible
  table-section primitive. Inventory and Shop item glyphs share one item-icon
  primitive, while density, equipped state, and proficiency badges remain
  deliberate surface variants. Dialog shells and primary/icon button anatomy
  are likewise shared without merging Shop filter toggles into action buttons.
- Detail-card header and flavor rhythm is expressed through the shared card
  anatomy and variant variables. The previous Shop-only header correction is no
  longer necessary; composed-item and top-level-power values remain unchanged.
- Verified unused timeline, legacy choice-container, old Equipment-catalog, and
  superseded editor selectors were removed. Adjacent duplicate rules were
  merged, and stable brand colors now use the existing tokens where doing so
  does not alter theme behavior.
- Shared primitives have moved to `styles/primitives.css`, imported before the
  feature stylesheet. CSS-reading tests concatenate both sources in runtime
  order, and the Chromium print/layout gate now also asserts computed heading
  typography and detail-card spacing.

## M5.5/M5.6 roadmap reconciliation checkpoint (2026-09-18)

**Superseded milestone assignment (2026-09-28):** D064 retains the architectural
Play-before-phone sequence but splits the work differently. M5.6 now owns only
browser View parity, M5.7 owns final UI cleanup and invited-beta hostability,
M5.8 owns the complete desktop/tablet Play/PlayState foundation described below,
and M6 depends on M5.8. The bullets that follow record the earlier assignment
for historical context rather than the current roadmap boundary.

- M5.5 now closes the builder, library, and complete Equipment interface rather
  than owning comprehensive release certification. Loadout has received its
  focused pass; Inventory, Shop, and Rituals & Practices still require equivalent
  workflow refinement and live product-owner approval. Redesigned unavailable-
  option browsing and Equipment-owned editing for item-granted choices are also
  explicit closure work.
- New M5.6 establishes the shared sheet/local-play foundation before phone work:
  an authoritative desktop/tablet View sheet, a distinct Play sheet backed by
  versioned `PlayState`, deterministic commands/history/undo, and approved shared
  sheet/card interaction semantics. M6 is narrowed to the purpose-built phone
  adaptation and portable/offline mobile workflow.
- M9 retains a lightweight browser workflow, visual-print, security,
  data-migration, and release-performance check. D063 later removed the formal
  keyboard-only, screen-reader, zoom/reflow, touch-target, and cross-client
  certification matrix. Continuous semantic structure, labels, focus behavior,
  ordinary keyboard use, contrast, reduced motion, and responsive sizing remain
  required throughout.
- D054 records the sequencing decision as superseded in this respect by D063.
  The roadmap, product definition,
  architecture, interface brief, sheet specification, M5 checklist, deployment
  notes, and user guide now use the same ownership boundaries.

## M5.5 builder-header statistics checkpoint (2026-09-18)

- The compact builder identity header now includes a wide, shallow statistics
  strip sourced exclusively from the evaluation at the character's current
  effective level. It shows evaluated maximum HP, Speed, signed Initiative,
  AC/Fortitude/Reflex/Will, and Strength through Charisma; navigating to an
  earlier choice or a future planning level cannot change these totals.
- HP, movement, defenses, and abilities use four visually distinct clusters
  without visible group headings. Ability scores occupy a centered three-column,
  two-row arrangement with fixed label/value tracks so each top and bottom pair
  shares its left edges. Missing current evaluation values remain stable em
  dashes rather than falling back to imported snapshot caches.
- Every available numeric total exposes the evaluator's applied contribution
  provenance in a native multiline tooltip on the value itself. The tooltip
  presents a player-facing total and signed breakdown, translates opaque legacy
  level-node labels from their rule metadata, and never recomputes a stat in the
  web UI.
- Character sheet is now a peer top-level navigation tab. Unresolved choices,
  warnings, and save state sit at the tab bar's trailing edge, followed by
  icon-only Undo and Redo controls with accessible labels and native tooltips.
  The identity/stat row and the tab/status row progressively stack at narrower
  widths without introducing a vertical tab scrollbar.
- Imported legacy equipment records only `equip-count`, not modern hand, ring,
  or body-slot assignments. Loadout now projects those active counts into
  deterministic compatible open slots after preserving every explicit modern
  assignment. This keeps the visible loadout consistent with the evaluator:
  selecting an already-active imported item is no longer a no-op disguised as
  equipping it, and clearing the inferred slot atomically materializes the
  modern assignment change so equipment-backed header defenses update. Entries
  that cannot be placed without ambiguity remain rules-active and visibly
  explained rather than being silently unequipped.

### Builder diagnostics refinement (2026-09-22)

- Builder status now keeps four compact, nonzero icon counts for unresolved
  choices, evaluator warnings, evaluator errors, and explicit house rules.
  House-ruledness is no longer folded into warning totals, and required-choice
  engine diagnostics are represented only by the corresponding unresolved item.
- The header and Diagnostics workspace consume the same deduplicated structured
  issue groups. Diagnostics now explains what each issue is and what it affects,
  and provides a Review action to the exact choice or level-1 ability-score pane
  where the evaluator exposes a stable target.
- Unknown rules explicitly state that their source representation is preserved
  while their mechanical effect is not calculated. Intentional house-rule
  selections remain active and exportable while being reported separately from
  actual evaluation failures.

## M5.5 candidate-table initialization checkpoint (2026-09-18)

- Opening a Build category or Character details pane now gives its first shared
  candidate table sole responsibility for initializing the adjacent detail card.
  Its first existing selection is inspected in established choice order; an
  unselected first table leaves the card blank rather than allowing a later table
  to claim it. A scope gate prevents subsequent mounts or rerenders from
  overwriting explicit user inspection.
- Every shared candidate table independently captures its first existing
  selection at mount and positions that row directly beneath the sticky header
  in its own scroll viewport. Native scroll bounds keep rows near the table end
  visible when they cannot reach the top. Selection changes, evaluation
  rerenders, filters, and sorting do not repeat the positioning, clear filters,
  or alter established row order.
- Focused unit coverage fixes first-selection order, first-table ownership,
  explicit-inspection precedence, sticky-header scroll geometry, and the
  non-negative top bound. The existing shared-table accessibility contract
  continues to reject the removed user-triggered locator and `scrollIntoView`.
  The focused initialization/selection suites pass 30/30. The full
  `scripts/check.sh` gate passes formatting, lint, all 406 public tests, every
  workspace typecheck, the production/PWA build, Chromium and Firefox Letter/A4
  print checks, deterministic synthetic content-pack checks, and the query
  benchmark.

## M5.5 two-column loadout checkpoint (2026-09-18)

- Loadout is split into two ordered stacks. Body-location slots run Head through
  Feet in the left column; hands, implements, rings, and Tattoo occupy the right
  column. Every slot is one horizontal icon/name-and-select row, and the pane no
  longer renders per-slot Shop buttons. The Shop tab and its filters are
  unchanged; this intentionally supersedes the earlier shortcut presentation.
- The final Lucide glyph sequence is HardHat, Medal, Shirt, BicepsFlexed, Hand,
  SquareStar, Footprints and Sword, Shield, Church, Focus, Gem, Gem, Stamp. The
  installed Lucide 1.39.0 set has no Helmet, Belt, Pants, or standalone
  Latin-cross/crucifix alternative. The product owner approved the existing
  SquareStar for Waist instead of a custom belt glyph; HardHat and Church remain
  the approved fallbacks, and Tattoo reuses the existing Stamp glyph.
- Holy symbol and Ki focus visibility is gated by their exact evaluator-active
  Proficiency definition IDs. Companion, Familiar, and Mount remain strictly
  conditional on compatible owned inventory and retain PawPrint.
- Focused verification passes all 28 Equipment UI and accessibility-contract
  tests, the web TypeScript check, affected-file ESLint and Prettier checks, and
  whitespace validation. A read-only search of the local full content pack
  confirms both exact proficiency IDs used by the visibility gates.

## M5.5 loadout slot-metadata checkpoint (2026-09-18)

- Loadout eligibility now accumulates `Item Slot` and `Magic Item Type` across
  every resolved definition in a holding instead of treating those authored
  classifications as fallbacks. The full-corpus `Magic Holy Symbol +1` record
  consequently retains its `Off-hand` hand choices and also appears in the
  dedicated Holy symbol dropdown because it is explicitly typed `Holy Symbol`.
  No display-name inference is involved.
- A focused public fixture covers an item carrying both classifications and
  verifies all three resulting loadout choices.
- Focused verification passes all 6 Equipment UI tests, both web TypeScript
  projects, affected-file ESLint, and whitespace checks.

## M5.5 loadout correction checkpoint (2026-09-18)

- Mundane shield definitions carry authored `Armor Type` value `Shield` and
  `Item Slot` value `Off-hand`. Loadout now uses that base-item domain identity to place any such
  shield only in Off hand. A composed magic shield's `Arms Slot Item`/`Arms`
  metadata remains valid magic-item classification but no longer relocates the
  physical shield to Arms. The former display-name check and Arms result are
  removed; a name-neutral composed public fixture fixes the precedence rule.
- Each Loadout stack now sizes its own icon-and-label track to its longest label
  and uses a compact consistent gap before the dropdown. Dropdowns shrink with
  their column, cap at `18rem`, and the two stacks still collapse to one column
  at the existing `48rem` responsive boundary.
- Committing any non-empty slot selection immediately shows that holding in the
  shared equipment detail viewer. Focusing a populated slot restores its current
  item to the viewer. Transient native-select popup highlights are not previewed:
  supported browser/platform controls do not expose a reliable pre-commit event,
  and cancellation could otherwise leave the viewer out of sync. The native
  selects remain unchanged and use only reliable focus/committed-change events.
- The product owner approved Lucide SquareStar for Waist and explicitly rejected
  a custom glyph. One shared slot-icon map now supplies Loadout, item-card, and
  selection-chip item imagery, eliminating the former detail-card `badge`,
  `crown`, `sun`, and plain-circle variants. A composed shield explicitly passes
  its physical base identity to shared presentation, so an Arms-classified magic
  enchantment cannot replace the shield icon with the strong-arm icon. Ordinary
  armor uses the canonical Body `Shirt` icon; only an armor definition with
  authored `Armor Type: Shield` uses the Off-hand `Shield` icon.
- Loadout now derives both compatible options and the displayed assignment from
  current authored slot eligibility. A stale Arms assignment for a composed
  shield is therefore not presented as an Arms-slot item; the base armor's
  authored `Armor Type: Shield` still makes Off hand its sole candidate.
- A read-only full-profile audit found four `Armor Type: Shield` base records,
  all four authored `Item Slot: Off-hand`, plus 15 shield-compatible magic
  definitions carrying the distinct `Arms Slot Item`/`Arms` classification.
  Focused Equipment/Loadout/accessibility coverage passes 31/31. The full
  `scripts/check.sh` gate passes formatting, lint, all 411 public tests across 57
  files, every workspace typecheck, the production/PWA build, Chromium and
  Firefox Letter/A4 print checks, deterministic synthetic content-pack checks,
  and the query benchmark. The build retains the existing large-chunk advisory.

## M5.5 inventory-interface candidate (2026-09-18)

### Role-based Inventory sections (2026-09-19)

- Inventory holdings now project into collapsible Adventuring gear, Ammunition,
  Armor & shields, Companion, familiar & mount, Consumables, Implements,
  Special items, Weapons, Wondrous items, Worn items, and Miscellaneous
  sections. Empty groups are omitted, counts describe holding
  rows, category order is fixed, and the original order within each group is
  retained. All populated groups initially expand except Miscellaneous, and
  subsequent expansion state survives Inventory edits for the component
  lifetime.
- Classification uses all resolved holding components and all repeated authored
  specifics, with consumable/ammunition and physical-base precedence. It now
  shares the accepted modern Browse role projection: ordinary Gear is
  Adventuring gear, mechanically active carried magic is Wondrous items, and
  nonphysical rewards are Special items. Missing/custom definitions still fall
  back to Miscellaneous. Display names, flavor, and descriptions do not decide
  a category. Public coverage uses synthetic definitions only; the earlier
  private-corpus counts used the superseded Inventory-specific taxonomy.

- Inventory now foregrounds a compact combined Funds total in stable
  AD/PP/GP/SP/CP stat cells, including zero values. Quick adjust accepts one
  signed or unsigned integer denomination amount, credits positives to carried,
  and deducts negatives from carried before stored. Validation and safe wallet
  arithmetic precede one batch of canonical per-level text updates. Its Edit
  disclosure retains separate carried and stored CP/SP/GP/PP/AD inputs and shows
  a read-only normalized total, preserving the recovered per-level text-string
  model and existing carried-first purchase/stored-fallback/sale-to-carried
  behavior. Success briefly emphasizes only changed total cells; errors retain
  the input and use a non-layout-shifting red flash. Both states are announced
  accessibly and honor reduced motion.
- Each holding is a stable row with the shared canonical item icon (including the
  physical base for composed equipment), an icon-mounted check or compact
  equipped ratio, compact quantity controls, and trailing sell/remove icons.
  Unknown-slot historical counts use a question marker plus accessible text. The
  sale menu exposes 20%, 50%, and 100% one-copy proceeds in one directly
  comparable unit selected from the exact 20% baseline; unpriced items explain
  their disabled sale action and remain removable without proceeds after
  confirmation. One controlled menu is open at a time and dismisses on outside
  pointer interaction or Escape.
- Inventory row double-clicks reuse the existing Loadout resolution and command
  callback. They unequip exact current assignments or select the first open
  compatible slot in visible Loadout order, including the paired-hand bundle;
  occupied fallback requires confirmation. Unresolved historical equipped counts
  remain untouched and point to Loadout instead of receiving invented slots.
- Reductions retain equipped copies before unequipped copies, warn before they
  must unequip, and reindex exact slot assignments. In-place domain replacement
  prevents quantity edits from reordering rows, and zero-quantity holdings are
  removed. Historical equipped counts with unknown slots remain visible rather
  than receiving invented assignments.
- Focused character-domain, Equipment, Loadout, and accessibility tests pass
  62/62, both web TypeScript projects pass, changed files are Prettier-clean, and
  whitespace validation passes. Live product-owner review approved this
  Inventory candidate.

## M5.5 composed item-detail checkpoint (2026-09-18)

- Equipment inspection now retains the inspected holding rather than reducing
  it to the last definition ID. Inventory rows and loadout dropdowns therefore
  present a composed weapon or armor under its natural inventory name. Composed
  weapons render as one card: the base supplies physical statistics while the
  enchantment supplies flavor, level, price, rarity, critical effect, magic
  rules, and granted powers. Storage-only or redundant fields are suppressed;
  ordered, deduplicated sources share one final footer.
- Shop enchantments continue to render independently before a base is chosen.
  Selecting a compatible base immediately switches the same detail pane to the
  composed projection, so shop preview, Inventory, and Loadout cannot diverge.
- This reproduces the recovered `CharacterLootItem.Element` plus
  `ExtraInfoElement` flow through `DDIUIHelpers.UpdateInfoViewer` and
  `App.ConcatViewer`. Public regression coverage uses synthetic base and
  enchantment records; no proprietary corpus fixture is committed.
- The approved production projection for **+2 Defensive Warhammer** uses an
  Enhancement line followed by four compact semantic descriptor lines,
  content-sized separators, an unbroken
  rules-label column, and optically compensated flavor spacing. Synthetic tests
  cover composition, field ownership and order, multiple base properties,
  duplicate Full Text suppression, source deduplication, and the shared
  Inventory/Loadout/Shop inspection inputs. Live verification against the local
  complete corpus confirms the composed card at 512 px and 307 px widths with
  no horizontal overflow and a measured flavor-spacing difference under 0.04
  px. A production Loadout follow-up removed the shared tinted-header's 0.85 rem
  trailing margin from unified composed-item cards; direct DOM
  measurement now records 13.195 px above and 13.156 px below the rendered
  flavor line at both 480 px and 288 px card widths. Standalone Warhammer
  remains complete and compact. `scripts/check.sh`
  passes formatting, lint, all 424 public tests across 62 files, every workspace
  typecheck, the production/PWA build, Chromium and Firefox Letter/A4 print
  checks, deterministic synthetic content-pack checks, and the query benchmark.
  The build retains the existing large-chunk advisory.
- Shared item headers and descriptors now keep slot location out of ordinary
  magic-item type labels (`Neck Slot Item 6` becomes `Item 6`). Such cards use
  an Enhancement line followed by Price, Slot, and Rarity; the user-facing
  descriptor is `Slot`, not `Item Slot`. Standalone and composed magic weapons
  likewise restore Enhancement as the first descriptor line. Composed shield
  details project the physical base's Off hand slot instead of the paired
  enchantment's Arms category. Composed magic armor and shields now use the
  same unified projection as weapons: physical defensive statistics, category,
  type, slot, weight, icon, and source are combined with the enchantment's
  level, enhancement, magical price, rarity, flavor, properties, granted
  powers, and source. Its compact descriptor rows are Enhancement; Armor bonus,
  Check, Speed; Category, Type, Slot; and Price, Weight, Rarity. Generic Armor
  applicability, duplicate Full Text, and storage-boundary subheadings are
  suppressed. Live corpus checks cover Absence Amulet +3, Acidic Weapon +1,
  +2 Bloodiron Plate Armor, and Hammer Heavy Shield. The latter two were
  exercised through the production Shop composition path, and Hammer Heavy
  Shield was then verified unchanged in Inventory and Loadout. Desktop and
  327 px mobile measurements have no horizontal overflow. Shield enchantments
  whose magic-item family is Arms use authored `_IsEnchant: Shield` metadata to
  offer compatible physical shields in Shop; no display-name inference is
  involved. The complete public gate passes all 430 tests, typechecks, build,
  Chromium/Firefox print checks, deterministic content-pack checks, and query
  benchmark.

## M5.5 selection-chip and background-table checkpoint (2026-09-18)

- The shared large-candidate table keeps a sticky selection summary directly
  between its filter controls and column headers only while the candidate rows
  have vertical overflow. A shared DOM measurement
  observes both the scroll viewport and table content, so filtering, disclosure,
  container/viewport resizing, and candidate changes update its visibility;
  horizontal overflow alone does not show it. It renders **No selection** or one
  chip per selected item; compact radio/button choices are unchanged.
- Each chip name opens its detail card and its trailing X unresolves the exact
  backing choice. The former locate-in-table action and prose **Current
  selection(s)** wording are removed everywhere `CandidateSelectionTable` is
  used. Chips now reuse the detail-card leading-icon renderer and visual-language
  tone helpers: entity-family, authored power-action, and corpus-specific item
  icons match the associated detail header. Their compact header treatment uses
  the same soft tone fill and shared card tokens: a 3px full-tone top edge scales
  the card's 5px accent, the 1px full-tone bottom divider is retained, and 1px
  neutral side edges replace the former uniform tone box. The centered icon and
  bold name share the card header's `1.15` line-height with compact padding and
  gap tokens. The icons are decorative; inspect/remove labels, contrast-safe
  hover/focus treatment, existing selection limits, and table ordering remain
  unchanged.
- Up to six repeated Background choices now share one candidate table. The
  presentation retains exact evaluator-slot assignment, candidate legality,
  autosave, undo, and the established selection limit.
- Column headers remain visible as one sticky, opaque, full-width header group
  rather than independently floating cells. Separate zero-spacing table borders
  remove the top and left compositing seams while preserving shared column
  sizing. The Class table also labels its compact power-source column **Power**.
- Focused component coverage verifies empty and multi-chip rendering, shared
  neutral/power/item icons and tones, detail buttons, removal buttons, and the
  absence of the locator. The accessibility
  contract verifies the shared chip treatment, one-table Background structure,
  sticky placement, and preservation of the existing no-checkmark row model.
- Focused verification passes all 41 selection-summary render, shared-header
  style, EntityCard, and accessibility-contract tests. Live browser inspection
  confirms the 14.40px entity SVG and power-action icon slots remain centered
  within 0.01px of the bold chip name. The power-action slot now contains an
  11.20px glyph line box instead of the inherited 16px line box, with a 0.64px
  logical-block optical correction for the symbol font; its rasterized visual
  center is within 0.26px of the bold text across three antialiasing thresholds.
  Ordinary Lucide chip icons and 16.80px detail-header action icons are
  unchanged. The same check confirms visible 3px keyboard focus outlines and
  per-tone top and bottom accents with neutral side borders in the dark theme.
- Verification: `nix develop -c scripts/check.sh` passes formatting,
  lint, all 413 public tests across 58 files, every workspace TypeScript check,
  the production/PWA build, Chromium and Firefox Letter/A4 print checks,
  deterministic synthetic content-pack checks, and the query benchmark. The
  build retains the existing large-chunk advisory.

## M5.5 per-level Next navigation checkpoint (2026-09-17)

- Every mounted per-level category pane now ends with a bottom-right **Next**
  button in the choice surface. Required unresolved evaluator choices disable
  it; optional-only/empty categories and warning-only states do not. Level-1
  point buy participates as the required non-evaluator Ability Scores state.
- Next uses the established category and level activation paths, updates the
  canonical builder URL, and focuses the newly active tab. It advances to the
  next category in the selected level, then to the first category of the next
  level only when that level is no higher than the character's current
  effective level. The last category at the current-level boundary keeps a
  visible disabled button and never creates future planning levels.
- Focused builder tests cover required-choice gating, optional categories,
  intra-level navigation, cross-level navigation, and the current-level
  boundary. The accessibility contract also fixes the control to the choice
  column rather than the shared detail pane. The focused suites pass 71/71;
  the full public test suite passes 369/369 alongside lint, every workspace
  typecheck, the production/PWA build, built-PWA validation, and Chromium and
  Firefox Letter/A4 print checks. `scripts/check.sh` still stops at its initial
  formatting gate on the unrelated pre-existing
  `apps/web/src/equipment-ui.test.ts`; this change leaves that file untouched.

## M5.5 implement-proficiency prerequisite parity correction (2026-09-17)

- Recovered native prerequisite grammar `Can use the X implement` now resolves
  to the exact typed `Implement Proficiency (X)` definition. The resulting
  element prerequisite passes only when that definition is owned; a known but
  unowned proficiency fails instead of remaining unverified.
- The private full-content audit found 41 records using the exact grammar across
  nine implement spellings. Every spelling, including plural `Ki focuses`, maps
  uniquely to an existing Proficiency definition. Devout Protector Expertise's
  authored machine prerequisite remains unchanged.
- A focused synthetic regression follows the original Paladin -> Paladin
  Implements -> Implement Proficiency (Holy Symbol) fixed-point grant chain into
  a selected level-2 Devout Protector-style feat. The candidate is rules-legal
  and no prerequisite warning or failure is emitted.
- The same read-only scenario against `tmp/content/full-local.4ecp` activates the
  exact holy-symbol proficiency and returns Devout Protector Expertise eligible
  and rules-legal with no prerequisite diagnostics.
- `RULES_EVALUATION_CACHE_VERSION` advanced to
  `evaluated-character-v2-2026-09-17`, invalidating persisted browser evaluation
  snapshots created before the prerequisite semantics changed.
- Verification: the focused prerequisite and evaluator suites pass 47/47 via
  `nix develop -c pnpm exec vitest run packages/rules-engine/src/prerequisites.test.ts packages/rules-engine/src/evaluator.test.ts`.

## M5.5 builder identity-header checkpoint (2026-09-17)

- The Build header now gives its portrait more visual weight and presents the
  character name as a directly editable, accessible field. Name edits use the
  established `set-text` command, optimistic autosave queue, and repository
  title synchronization, so the header and Character details share one durable
  update path. The unfocused field preserves the former plain-heading look with
  no visible textbox border or fill; pointer hover adds a subtle underline and
  keyboard focus replaces it with a thicker accent-colored underline rather
  than a rectangular outline. The name and subtitle visible text share the same
  horizontal start edge.
- The subtitle is limited to the available race, class, and current level in
  natural space-separated form such as `Dwarf Paladin 7`; XP, placeholder
  labels, and visual separators are absent.
- Current-level editing has moved from the header to the Character details
  Identity group. It retains the full 1–30 range, canonical intervening-frame
  creation, effective-level command, autosave behavior, and responsive native
  select semantics.
- Focused tests pass 74/74, and the full public suite passes 354/354 alongside
  lint, workspace typechecks, the production/PWA build, built-PWA validation,
  and Chromium/Firefox Letter/A4 print checks. Live desktop and 375 px checks
  verified name persistence across reload, a restored test record, no header
  level control or XP, the Character details level selector, no page-level
  horizontal overflow, and no browser console errors. `scripts/check.sh` still
  stops at its initial formatting gate on the unrelated pre-existing
  `apps/web/src/equipment-ui.test.ts`; this change leaves that file untouched.

## M5.5 compact character library checkpoint (2026-09-17)

- Character cards present only the portrait, character name, level/race/class
  summary, and top-right actions for editing the build, opening the sheet,
  exporting, duplicating, and moving the character to recoverable trash.
- Profile diagnostics, migration controls, and editable library-only title and
  notes no longer compete with character identity on the library surface. Their
  stored data and the underlying migration and recovery infrastructure remain
  intact.
- The export icon opens an on-demand menu with exactly three user formats:
  checksummed single-character `.4ecb`, regenerated current-state `.dnd4e`, and
  the character-sheet PDF print flow. The untouched imported XML is no longer a
  user export option, but remains embedded as preservation input when regenerated
  `.dnd4e` retains unknown legacy fields.
- Every icon action has an accessible name, tooltip, keyboard focus treatment,
  and a distinct danger treatment for trash. The export button exposes expanded
  state and its controlled panel, supports Escape-to-close with focus return,
  and keeps its three choices out of the tab order until opened.

## M5.5 composed shield naming checkpoint (2026-09-16)

- The shared inventory-name formatter now composes mundane shield bases with
  non-`+N` magic shield templates, so `Heavy Shield` plus
  `Storm Shield (heroic tier)` displays as `Storm Heavy Shield`. Exact holding
  IDs, saved elements, pricing, compatibility, and non-shield names are
  unchanged.
- The two focused character-domain and Equipment UI test files pass all 21
  tests, and the affected character-domain and web TypeScript checks pass in
  the project Nix environment.

## M5.5 unified production detail-card implementation (accepted 2026-09-16)

- The approved temporary power/equipment study is implemented in the shared
  production `EntityCard` path; production does not import or depend on the
  prototype files. Power headers contain the action symbol and name on the left
  and authored usage, lower-case power type, and level on the right. Attack type
  is a text-only body descriptor; Level, Power Type, and Power Usage do not
  repeat in the body. The exact `Attack Type: Personal` case displays as
  **Range: Personal** without mutating imported data; ordinary attack geometries
  retain **Attack Type**. This avoids colliding with the independent authored
  Power Type already shown in the header. Utility no longer overrides the
  authored at-will, encounter, or daily usage color. Power and item headers use
  the approved soft tinted background with normal text and a full-tone border
  accent.
- Power and item bodies now place flavor before a text-only descriptor strip and
  aligned rules rows with a fixed 4.75rem label column. Top-level cards retain a
  small Source footer. Resolvable granted powers use the same actual power
  header as an initially open disclosure and omit the embedded Source footer;
  an authored item `Power` field remains an inline rules clause.
- Recovered `PowerDisplay.BuildSpecificFields` explicitly renders Action Type
  plus Attack Type, Target/Targets, and Attack; its standard exclusion list is
  power type, power usage, class, level, keywords, action type, attack type,
  attack, target, targets, and display. `CheckerSpecifics` then retains authored
  order for every other visible field and preserves duplicate values. The modern
  stable adaptation puts Requirement/Prerequisite and Trigger first, preserves
  authored Primary/Secondary/Tertiary combat phases and unknown/custom clauses,
  moves Sustain and Aftereffect near the end, and guarantees exact Special last.
- Item headers resolve a compact user-facing type/level/rarity label and the
  approved corpus-backed Lucide family, including one `Sword` for mundane and
  magic weapons and artifact/dragonshard precedence. Focused tests cover usage
  tone, item labels/icons, structured rendering, default-open embedding, Source
  suppression, and inline item-power text.
- Verification passes all 117 web tests across 22 files, the web TypeScript
  checks, affected-file ESLint, formatting, and the production PWA build.
  Product-owner visual verification accepted the unified cards and the widened,
  responsive Shop detail column; focused follow-up checks passed after the final
  width adjustment.

## M5.5 builder browser-history checkpoint (2026-09-16)

- Build, Overview, Character details, Equipment, and Diagnostics now have
  bookmarkable editor hashes and push browser history. Build includes the
  selected level and available choice-section tab; Equipment includes Loadout,
  Inventory, Shop, or Rituals & Practices. Level-rail and nested-tab changes are
  therefore restored by Back/Forward before the edit route returns to the
  character library.
- Overview choice links create one final Build level/section destination.
  Invalid, retired, inapplicable, and currently unavailable nested values fall
  back and canonicalize by replacement. Same-route activation and route/state
  synchronization do not duplicate entries. Filters, accordions, inspected
  rows, choice edits, and other form state remain outside history.
- Focused route tests cover every workspace, nested-state scoping, invalid
  values, push/replace deduplication, and modeled Back/Forward restoration.
  Live browser verification opened a real level-8 character and observed the
  canonical Build/Feats, Overview, Equipment/Loadout, and Equipment/Inventory
  hashes. `nix develop -c scripts/check.sh` passes all 319 tests across
  45 files, all workspace TypeScript checks, the production/PWA build,
  Chromium and Firefox print checks, deterministic public-pack checks, and the
  public query benchmark.

## M5.5 contextual content surface checkpoint (2026-09-16)

- The standalone Compendium navigation item, search/detail routes, saved-query
  UI, and page-only renderers are removed. Powers, feats, classes, equipment,
  and other entities remain available through their contextual builder and
  Equipment tables using the shared entity-card presentation.
- Empty, unknown, and retired `#/compendium` hashes resolve to Characters; the
  application replaces legacy Compendium hashes with `#/characters` so stale
  bookmarks recover to a coherent supported destination.
- The shared query worker, typed query engine, application-scoped index cache,
  and entity-card helpers remain because builder and Equipment flows use them.

## M5.5 radio selection checkpoint (2026-09-15)

- Custom compact choices no longer add a check glyph to the selected option.
  Clearable sets use toggle-button semantics and clicking the selected button
  clears it; mandatory sets retain `radiogroup`/`radio` semantics. Both retain
  the green selected background and border treatment. The shared change covers
  Gender, Alignment, replacement targets, parameterized choices, and other
  compact choice sets without changing unrelated X removal actions.
- The radio-styled paired ability-increase buttons likewise rely on their green
  selected treatment while retaining `aria-pressed`. Their displayed scores now
  apply pending selection deltas immediately and reconcile without double
  application when the authoritative evaluation catches up. The paired-choice
  header also keeps the same box layout as it moves between incomplete and
  complete states. Native theme radio inputs are unchanged, and the check glyph
  for the non-radio completed-level empty state remains in place.
- Focused accessibility-contract tests protect both sides of that distinction.
  The checkpoint command `nix develop -c scripts/check.sh` passes all
  298 tests across 44 files, all workspace TypeScript checks, the production/PWA
  build, Chromium and Firefox print checks, deterministic public-pack checks,
  and the public query benchmark.
- The clear-on-repeat and immediate-score follow-up passes all 305 tests across
  44 files, ESLint, the web TypeScript checks, formatting, and the whitespace
  diff check in the project-local Nix environment.

## M5.5 action-type icon checkpoint (2026-09-15)

- Power-choice tables now use the same monochrome Unicode action symbols as
  `tabletop-dashboard`: standard `●`, minor `◔`, move `≫`, free `○`, immediate
  reaction `↻`, immediate interrupt `↯`, and no/unspecified action `–`.
- Each glyph is presentational text rather than an SVG or icon-font character.
  The exact authored Action Type value remains the tooltip and accessible name;
  the unspecified fallback retains its existing explicit label.
- Attack/range icons are unchanged. Their separate redesign remains deferred
  pending product-owner approval of the complete icon set recorded in
  [task-clarifications.md](task-clarifications.md).

Focused action-symbol and rendered-accessibility tests pass. The checkpoint
command `nix develop -c scripts/check.sh` passes all 296 tests across 44
files, all workspace TypeScript checks, and the production build.

## M5.5 level-scoped ability totals checkpoint (2026-09-16)

- The level-1 Ability Scores pane shows point buy, racial/other bonus, and
  calculated total as three numeric columns per ability, using rules-engine
  stat contributions rather than hand-summed values.
- The level-1 editor and later ability-increase editors consume an evaluation
  scoped to the selected pane level. Historical and planned panes therefore
  include choices through that level while excluding later-level increases.
- Pending ability select/deselect clicks add only their unevaluated delta and
  clear when the level-scoped evaluation catches up, preserving immediate
  feedback without double application.

Focused tests cover an effective-level 8 build at levels 1, 4, and 8, including
immediate level-4 select/deselect behavior and the caught-up result. All 55
focused builder/accessibility tests and the web TypeScript check pass.

## M5.5 power selector sorting checkpoint (2026-09-16)

- Power selection tables default to Level descending, placing the highest-level
  candidates first. Other selection-table kinds retain Name ascending as their
  default, and switching table kinds restores the appropriate default sort.

The focused accessibility contract test and live web-app verification pass.

## M5.5 semantic description columns checkpoint (2026-09-16)

- Candidate headers named Description or Short Description are non-sortable by
  semantic label; unrelated fields such as deity Alignment use the normal
  sortable-header path without position- or entity-specific exceptions.
- Deity selection tables add a presentation-only Description column derived
  from the first sentence of each deity's full description. The Deity and
  Alignment columns size compactly to their contents while Description takes
  the remaining width. Stored content and detail-page prose are unchanged.

All 55 focused builder/accessibility tests, the web TypeScript check, and live
web-app verification pass.

## M5.5 content-sized table columns checkpoint (2026-09-16)

- Candidate selection tables now use automatic column layout: identity and
  short metadata columns size compactly, while prose/Description columns take
  the remaining width and wrap normally. Oversized fixed percentages and class/
  background minimum widths were removed.
- Equipment inventory, shop, and ritual/practice tables give item names the
  flexible width while quantity, type, level, price, and action columns remain
  compact. Character-overview tables were audited and already used intrinsic
  sizing, so they required no change.

The focused accessibility contract test, web TypeScript check, and live
web-app verification pass.

## M5.5 unified entity cards checkpoint (2026-09-16)

- Compendium, builder selection details, Equipment details, granted entities,
  and embedded theme powers now share one entity-card header/body renderer.
  Context wrappers add only controls and contextual metadata such as
  collapsibility, selection state, price, navigation, or relationships.
- Shared power headers retain the approved action icon, normal-weight lowercase
  attack type, and right-aligned usage/level in every context. Flavor,
  description, prerequisites, specifics, and subdued Source ordering are also
  shared; Short Description is omitted everywhere.
- The global Hide flavortext preference is persisted and applies to every
  entity-card surface.

All 55 focused builder/accessibility tests and the web TypeScript check pass.
The shared card presentation was verified live across Compendium, builder,
Equipment, and embedded/collapsible cards.

## M5.5 Shop redesign implementation checkpoint (2026-09-22)

- The accepted Shop prototype is now implemented against production content,
  holdings, wallet commands, and shared item cards. One alphabetical Browse
  control covers the modern role taxonomy plus rituals, formulas, and martial
  practices; ritual scrolls are Consumables. Dynamic Slot and Subtype filters,
  optional legacy categories, Source/Rarity/Tier filters, reversible Name/Level/
  Price/Owned sorting, and session-persistent preferences replace the former
  one-table query form. Affordable and Proficient start enabled; learning
  categories substitute the Known toggle while retaining disabled Slot/Subtype
  controls for layout stability. First-time Shop visits open Adventuring gear
  rather than the expensive All Items view; returning during the same browser
  session restores the last Browse, search, filter, and sort configuration.
- All Items uses the same high-level headings as Browse. Dense rows use canonical
  item icons, fixed right-aligned numeric/action columns, independent Buy and
  Give controls, and a bottom-right not-proficient cue. Give records an exact
  holding at zero cost. Nonpurchaseable or unpriced records keep a disabled Buy
  icon with the approved tooltip and remain giveable; proficiency never blocks
  acquisition. Transaction feedback relies on the existing save-state and
  changed inventory/funds rather than verbose messages.
- Exact terminal `+N` families collapse to the highest eligible level not above
  the character, display `N+` when higher matching variants exist, remember an
  explicit session choice, and expand deterministically low-to-high. Shop-only
  aliases remove Weapon/Armor/Shield/implement carrier words from table and
  detail headings without changing canonical IDs or names.
- The descriptive detail card no longer contains acquisition controls. Funds are
  independently sticky above the normally scrolling detail cards and use the
  same denomination summary and Edit modal as Equipment. Shop exposes Quick
  adjust directly as an icon-triggered popover whose preselected field submits
  with Enter; the shared modal is reserved for explicit denomination editing.
  Both compact summaries omit the redundant visible Funds label while retaining
  their accessible section name. Compatible physical-item selection is a separate dialog using
  authored compatibility. Standard magic implements create the standalone
  `[Magic Item]` legacy shape; superior implements create the exact ordered
  `[Superior Implement, Magic Item]` shape. A one-choice case bypasses the
  dialog. Single-type implement cards use a qualifier such as
  `Implement Enchantment (Staff)` and omit a redundant compatibility row.
- The follow-up full-corpus taxonomy audit normalizes every `Ritual Scroll`
  record to the player-facing **Scrolls** subtype instead of leaking the type of
  the supported practice, collapses generic consumable labels to **Other**, and
  disables Slot or Subtype controls that have only one represented choice.
  Authored mount, worn/tattoo, universal-implement, and special-item evidence
  now closes previously unclassified or misplaced edge cases, while internal
  companion-advancement and workaround definitions remain outside the catalog.
  Inspecting an alchemical formula follows its exact `_RELATED_ITEMS` IDs and
  renders the highest created-item variant not above character level as a
  regular secondary detail card, falling back to the lowest variant.
- Follow-up verification passes 62 focused Shop, Equipment, helper,
  profile-resolution, and accessibility tests plus all 484 public tests across
  67 files. Web TypeScript, affected lint, formatting, and diff checks pass.
  The earlier production/PWA, print, deterministic-pack, and benchmark checks
  were not rerun for this follow-up.
- Focused verification passes 68 Shop, Equipment, routing, helper, and
  accessibility tests. The complete public gate passes all 475 tests across 66 files, every
  workspace TypeScript check, the production/PWA build, Chromium and Firefox
  Letter/A4 print matrices, deterministic public-pack rebuild/validation, and
  the public query benchmark. An ignored private-pack diagnostic confirms that
  the authored Group compatibility returns exactly four superior staffs for
  Staff of Ruin and four superior holy symbols for Symbol of Victory.
  The product owner completed the production live-review pass on 2026-09-22
  after an element-for-element visual reconciliation with the accepted
  prototype. The production denomination-cell treatment was retained by
  explicit preference. This accepts the combined Shop and ritual/practice
  interface without declaring the remaining M5.5 closure work complete.

- Display settings now offer **Keep large amounts in gold**. When enabled,
  automatic adjustments, purchases, and sales normalize CP/SP overflow through
  GP without promoting it to PP or AD. Explicitly entered PP and AD remain
  visible and persisted until spending requires a larger coin to be broken;
  exact total value, carried/stored order, and legacy currency export are
  unchanged.

## M5.5 Equipment/Shop navigation candidate (2026-09-19)

- Equipment now opens directly on Inventory with no nested tab strip. Loadout is
  a route-backed alternate main pane with responsive slot stacks. Inventory and
  Loadout buttons swap that left pane in place while the shared item detail
  viewer remains fixed on the right.
- Shop is a peer top-level character-editor tab. Its Browse select covers Items,
  Rituals, Alchemical formulas, Martial practices, and Ritual scrolls while
  retaining the existing exact query, Buy/Learn/Known, affordability, pagination,
  and inventory semantics.
- Canonical hashes use `tab=equipment` with optional `loadout=1`, or `tab=shop`
  with an optional category. Legacy Equipment section hashes still resolve:
  Inventory opens Equipment, Loadout opens its pane, Shop opens Shop/Items, and
  Rituals & Practices opens Shop/Rituals.
- This candidate passes the web TypeScript check and 67 focused route, Equipment,
  Loadout, builder-header, and accessibility-contract tests. It remains subject
  to live product-owner review.

## M5.5 shared class-card organization checkpoint (2026-09-16)

- Class and Hybrid Class specifics are organized by the shared entity-card
  renderer into Role & Power Source, Starting Statistics, Proficiencies &
  Training, Class Features & Build, Flavor, and an Other fallback.
- The organization applies identically in Compendium, builder selection
  details, and every other entity-card context. Context wrappers retain only
  controls and contextual metadata.
- Every authored user-facing field is retained exactly once; duplicate fields
  remain visible, while legacy Implements and Implement values share one
  labeled row. Non-class cards retain the standard Details presentation.

Focused grouping, rendered-card, shared-context contract, formatting, web
TypeScript checks, and live product-owner verification pass.

## M5.5 equipment workspace checkpoint (2026-09-14)

- Equipment is now a full peer workspace with Loadout, Inventory, Shop, and
  Rituals & Practices tabs and one shared details column. Loadout exposes the
  recovered Body, paired hand, Head, Neck, Arms, Hands, paired Ring, Waist,
  Feet, Symbol, Ki Focus, and Tattoo locations; Companion, Familiar, and Mount
  locations appear when compatible owned content requires them. Slot selectors
  list only holdings whose authored item-slot metadata is compatible.
- `BuildInventoryEntry` retains legacy `equippedQuantity` and adds optional
  exact slot/copy assignments. Historical imports remain valid without guessed
  slot identity. Domain commands enforce stable slot IDs, copy indices, global
  slot exclusivity, and equipped-count synchronization. Regenerated `.dnd4e`
  export retains the legacy count projection; a focused round-trip fixture
  verifies that app-native slot identity is omitted rather than written into an
  invented compatibility field.
- The wallet reads inherited per-level **Carried Money** and **Stored Money**
  from the exact legacy `_PER_LEVEL_<N>_...` keys. Copper, silver, gold,
  platinum, and astral denominations use the recovered 10/10/100/100 exchange
  rates. Editing writes the current effective-level key. Purchases are atomic,
  consume carried funds before stored funds, and reject insufficient funds;
  20%, 50%, and 100% sales remove one exact copy and credit carried money.
- Shop and Rituals & Practices reuse the application-retained Compendium query
  worker, deterministic name sorting, typed source/type/slot/rarity/tier facets,
  level ranges, a character-aware known-proficiency/not-confirmed filter, and
  200-record previous/next pages. The full corpus is never rendered as one DOM
  table. Buy controls reject `_CannotBeBought`, unpriced, unaffordable, and
  already-known practice records. Proficiency wording remains conservative
  because this checkpoint does not introduce an alternate item-proficiency
  formula outside the evaluator.
- Terminal `+N` magic-item variants are grouped only by stripped name plus
  magic type, slot, armor, and weapon compatibility fields. The worker applies
  exact filters first; each displayed variant remains an exact selectable and
  purchased content ID. Magic armor and weapon enchantments require a
  compatible base, preserve the ordered base/enchantment IDs, honor common
  native `Any`, melee/ranged/handed/thrown/group/name and minimum-enhancement
  gates, and use the enchantment price as the transaction value.
- Ritual records are split by authored subtype into rituals, alchemical
  formulas, and martial practices. Exact Ritual ownership is unique/known;
  exact Ritual Scroll ownership remains a separate quantity-bearing inventory
  record and never implies knowledge. Spellbook alternates remain in Build.

Focused public verification passes 29 tests across the equipment UI, character
domain, and legacy import/export packages. The 2026-09-14 checkpoint command
`nix develop -c scripts/check.sh` passes all 287 tests across 42 files,
all workspace TypeScript checks, the production/PWA build, Chromium and Firefox
Letter/A4 print checks, deterministic public-pack rebuild and validation, and
the public query benchmark. A live Equipment interaction run is not claimed:
the in-app browser had no installed content profile and could not reach the
local development server in this environment. The coordinator's independent
browser review remains the next live full-profile evidence gate.

Deferred recovered complexities are explicit: dependent hand/ring movement,
versatile/staff modes, holy-symbol name storage, magic-implement and shield
equivalence, double-weapon secondary ends, augments, package lot reconciliation,
automatic equipment, custom item/ritual creation, and relocating item-owned
choices into Equipment. These remain visible as ordinary holdings/evaluator
evidence; the implementation does not discard or fabricate them.

## Legacy construction-logic audit (2026-09-02)

A systematic documentation-only audit traced the original builder pages through
`D20Workspace` and the recovered native engine for candidate enumeration,
prerequisite internalization, Show Illegal behavior, grant/drop topology, choice
slots, fixed-point phases, level/history operations, replacements, suggestions,
ownership/duplicates, and save effects. The resulting
[construction-logic ledger](../reverse-engineering/docs/11-construction-logic-audit.md)
corrects the prior universal-order claim, records that suggestions guide Auto Pick
without changing legality, separates source entitlement from active/provider
ownership, refines the update/convergence sequence, and records the history-exit
and stale-evaluation boundary of native save. No production code or public fixture
depends on the decompiled application or ignored private corpus.

The P0 ownership follow-up is now implemented in the public evaluator model.
Candidate decisions separately report source entitlement, rules legality,
active definition/occurrence membership, and owning provider occurrences;
evaluated snapshots also expose the deduplicated membership projection. A
configured source list includes Core and recursively follows `_RequiresID`,
while an absent list retains the existing all-content-entitled local behavior.
Focused engine tests cover configured/unconfigured sources, dependency
entitlement, imported blocked occurrences, and provider identities. Builder
tests verify that unavailable source content remains explainable but cannot be
chosen as a house rule; rules-illegal content retains the explicit Show
Unavailable workflow.

The P1 construction-conformance follow-up adds public synthetic differentials
for deferred future grants, multi-iteration generated topology, level-one
grabbag timing, named definition drops, explicit replacement source identities
across ordinary/retrain/multiclass/power-swap/power-replace modes, replacement
chains, spellbook alternates, impossible replacement completeness, and current-
level regenerated export that rejects a historical evaluation and replaces
stale imported caches. Typed per-level `UserEdit` providers and recursive rule
statements now survive import, current-level projection, regenerated export,
and semantic re-import. Projection now synthesizes stable character-local
entities for them, and the evaluator executes their stat/grant/select effects
through the ordinary fixed-point path before regenerating sheet caches.

Named-select drops follow a saved selection through its active replacement
chain, blank selects materialize an available default and restart topology, and
an `existing` select with no active candidate does not make the character
incomplete. Contextual duplicate clearing now covers exact definitions and the
native one-hop Proficiency/Skill Training pass-through, preserves defaults and
same-definition replacement sources, removes derived descendants, and restarts
topology. The native prior-level active-mask edge remains documented for a later
temporal-membership model; it is not approximated with acquisition level.
Optional Auto Pick and UI sorting remain outside this follow-up.

The evaluator now also reconciles durable saved children with statement-level
`requires`. An inactive provider rule suppresses its selected child and entire
subtree from active membership and rule execution without deleting the saved
choice; reactivation restores that choice. Missing providers in imported/custom
data retain the existing recoverability behavior. This closes the concrete
Ranger gap recovered from `ID_INTERNAL_GRANTS_RANGER`: Beast Mastery disables
the Prime Shot/Running Attack selector through
`requires="!ID_FMP_CLASS_FEATURE_1030"`, so Prime Shot can no longer remain
active alongside Beast Mastery.

The current M5.5 interaction pass replaces feat and power dropdowns with
searchable tables backed by authored legacy metadata. Feats expose printable
prerequisites in search/details and Short Description in the table, avoiding a
redundant prerequisite column for already-legal rows; powers expose flavor plus
icon-only action and attack types whose exact labels remain accessible. Repeated
at-will and other same-category slots share one multi-select table, and selected
rows update optimistically. Rows are organized into collapsible legacy-derived
type sections: authored feat subtypes take priority before prerequisite-derived
Race/Class/Skill/tier groups, while powers use their skill or owner metadata.
The former 150-row cap has been removed: every matching row is available without
changing the search. In the Silaqui/full-corpus browser check, all 335 matching
feat groups were present and expanding the 181-row General section took about
0.28 seconds through the browser control layer, so virtualization is not yet
justified. Any feat or power candidate can be starred without selecting it;
favorites persist by content ID across reloads and combine with text search and
type filtering. The complete public check passes all 265 tests, workspace
typechecks, the production/PWA build, both browser print suites, deterministic
content-pack checks, and the query benchmark; a clean live reload reported no
browser warnings or errors.

Candidate details now follow unconditional executable `grant` metadata for
user-facing feats and powers. The granted record appears as a second full card
below the inspected option; for Archer Fighting Style this resolves the authored
`ID_FMP_FEAT_127` link and shows Defensive Mobility. The UI does not parse prose
to guess relationships, and it withholds conditional/internal grants from this
unqualified presentation. Public synthetic coverage verifies grant-card
resolution, inactive-select suppression/reactivation, and preservation of
genuinely orphaned compatibility records. The complete public check passes all
275 tests, every workspace typecheck, the production/PWA build, Chromium and
Firefox print checks, deterministic content-pack checks, and the query benchmark.

Character portraits are now browser-local, portable character metadata. The
shared editor accepts bounded PNG/JPEG/WebP/GIF uploads, normalizes the decoded
source to a 1600-pixel maximum edge, and provides pointer/touch panning plus
wheel and range-control zoom within a circular crop. It retains normalized crop
coordinates for later adjustment and caches a 512-pixel rendering. Circular
portraits appear on library cards, unobtrusively in the builder heading, and in
the printable sheet header. Portrait editing is intentionally confined to the
builder; the library and sheet are read-only presentation surfaces.
Portraits survive repository reconstruction, duplication, and checksummed JSON
backup/restore while remaining outside legacy export. Focused validation covers
record rejection, persistence/removal, and crop bounds. Live Chromium validation
loaded a synthetic landscape PNG under the existing strict image CSP, panned and
saved it, confirmed it survived reload and appeared on all three requested
surfaces, and reported no console errors. The complete public check passes all
270 tests, workspace typechecks, the production/PWA build, Chromium and Firefox
print checks, deterministic content-pack checks, and the query benchmark.

The M5.5 runtime pass moves immutable content-derived state out of route
components and into a bounded application-scoped cache. Decoded packs,
initialized rules workers, the most recent exact evaluation inputs, and built
Compendium indexes now survive Build/Sheet/Compendium/Characters navigation in
the same document. Content/profile changes explicitly invalidate the cache;
failed or least-recently-used worker entries terminate cleanly. Focused tests
cover concurrent decode/initialization deduplication, exact evaluation
memoization, invalidation, and worker disposal. Live Chromium verification built
the 38,339-record index once in 6,019 ms, navigated Compendium → Characters →
Compendium, reused the original completed index without presenting Cancel
indexing, and logged no warnings or errors. Full browser refresh remains one
intentional reconstruction from IndexedDB.

Verification for this slice: `nix develop -c pnpm --filter
@4ecb/character-domain typecheck`, the equivalent `@4ecb/rules-engine` and
`@4ecb/legacy-dnd4e` typechecks, and `nix develop -c pnpm vitest run
packages/character-domain packages/rules-engine packages/legacy-dnd4e` all
pass. The package run covers 145 passing tests in 16 files.

The final public checkpoint `nix develop -c scripts/check.sh` passes 248
tests, every workspace typecheck, the production/PWA build, Chromium and Firefox
print checks, deterministic pack build/diff, and query benchmarks. The ignored
full-pack diagnostic covers all eight user samples: cached powers match 482/482
comparable fields and numeric stats match 536/537. The sole numeric difference
remains Idon Tkare's previously investigated `Barbarian Agility` cache value
(legacy 0, evaluated 1). Silaqui is 67/67 numeric and 71/71 power fields with no
evaluation diagnostics. A profile-identity-cached definition lookup prevents
resolved prerequisite parsing from rescanning all 38,339 definitions for every
candidate.

## M5.5 first builder-interface draft

- The working rules-backed editor now uses the approved hybrid structure: a
  compact portrait-and-identity header, tiered 1–30 level rail, and a
  selected-level workspace whose mechanical categories are horizontal tabs.
  Race, class, current level, and XP appear beside the portrait; unresolved and
  warning totals appear beside local save state. The redundant overview panel,
  role/plan facts, and routine successful-evaluation prose are removed. Only the active
  Class, Race, Background, Theme, Ability Scores, Companion, Skills, Powers,
  Spellbook, Feats, or optional Retraining category is mounted, and each visited
  level remembers its active category. Unresolved decisions are prominent,
  completed selections stay visible in compact form, and a chosen target creates every intervening
  level in one autosaved transaction without advancing the current effective
  level.
- The level rail no longer expands into an overlay. A sibling **Overview** tab
  provides category checklists for Character, Ability Scores, Companion, Skills,
  Powers, Spellbook, Feats, Retraining, and Other without shifting the choice and
  option detail panes, while the rail remains compact direct navigation within
  Build. Overview replaces both the former popout and bottom history disclosure,
  and deliberately omits the duplicate raw “Stored features” occurrence tree.
  Each row identifies its owning level and choices are ordered by level within
  their pane. Its planned-level toggle starts off and reveals only future levels
  containing saved selections; untouched plan frames stay absent. History rows navigate
  back to the owning level and category, and completed optional retraining is
  retained as history without becoming a required decision. Ordinary detail
  surfaces use natural document height; only large candidate tables retain
  bounded internal scrolling. Live Silaqui verification found one history list
  for each displayed level, no “Stored features” subtree, no untouched level 9,
  and a level-8 feat row that returned to Build with level 8 and Feats active.
- Overview checklists now remove pane-specific redundancy: Character omits its
  constant level, Feats and Skills omit constant choice labels, and unselected
  optional Background slots do not render. Regular ability increases at levels
  4 and 8 each render as one paired row. Optional retraining has dedicated
  `From → To` columns; feature-driven replacements remain in their actual content
  pane. Silaqui's unresolved Rapid Shot replacement renders in Powers as
  `8 | At-Will | —`, with the green At-Will row tone. Content-sized wrapping
  produced approximately 290 px compact panes and 402 px Power/Retraining panes
  in live browser verification instead of uniformly stretched panels. All
  navigable checklist cells share the same plain-text treatment, including the
  Character Choice and Power Type columns; their controls do not render as
  raised form buttons.
- Retraining provenance also appears on the resulting checklist item as a
  superscript **R**, joined by exact selected occurrence rather than a name
  heuristic. Its native tooltip and accessible label state the original item
  and level. Live Silaqui verification showed `Nimble Strike → Fading Strike`
  in Retraining and exactly one marker beside Fading Strike reading
  “Retrained from Nimble Strike at level 6.”
- The compact rail now exposes all 30 levels under collapsible Heroic, Paragon,
  and Epic headings. A loaded character starts with only its current tier open;
  other tiers can be expanded independently. Selecting a not-yet-built level
  creates every intervening frame, opens that level, and leaves the effective
  character level unchanged. The separate plan-horizon selector is removed;
  current level remains an explicit compact control in the identity header.
  Live Silaqui verification selected unplanned level 9, observed the saved
  horizon and current-level options extend through 9 while effective level
  remained 8, and restored the test record through undo. Reopening the builder
  restored Heroic-open/Paragon-and-Epic-closed defaults; the 1280px layout used
  an 88px rail, left 1113px for choices, and had no header overlap or horizontal
  overflow. The 2026-09-14 public check passed all 270 tests, typechecks,
  production/PWA build, Chromium/Firefox print checks, deterministic content
  checks, and query benchmark.
- The level-category tabs use native tab semantics, stable status color and
  icons, and Left/Right/Home/End keyboard navigation without typography or
  layout shifts. Timeline links activate the category that owns their target;
  selecting level-1 ability work likewise opens Ability Scores directly.
  Candidate tables retain the sole intentional inner scrollbar and grow with
  taller desktop viewports, while ordinary forms keep their natural height.
  Live full-profile verification on 2026-09-14 confirmed the complete seven-tab
  level-1 order, one mounted tab panel and one keyboard tab stop, per-level tab
  memory, ArrowLeft focus/content movement, no page-level horizontal overflow,
  visible ordinary-panel overflow, and table-only automatic overflow. The same
  checkpoint passed all 270 public tests, workspace typechecks, production/PWA
  build, Chromium/Firefox print checks, deterministic content checks, and query
  benchmark.
- The selected level is now the non-interactive leading title in the category
  strip rather than a separate pane heading. The outer choice pane no longer
  contributes a surface, border, inset warning, or padding: selection and detail
  surfaces sit independently against the page background. The redundant
  **Build workspace** eyebrow is removed, tier headings align left, and **Show
  unavailable options** is temporarily removed pending its later redesign.
  Live Silaqui inspection confirmed equal 46.4px level-title/tab heights, one
  keyboard tab stop, no heading exposed as a tab, transparent zero-border and
  zero-padding outer choice chrome, and no horizontal overflow.
- Desktop feat and power tables now use a 24rem minimum rather than the obsolete
  12rem fallback left over from the removed overview chrome, and subtract 30rem
  rather than 34rem when growing with a taller viewport. At the constrained
  1280×720 browser viewport, the Silaqui feat table grew from 192px to 384px
  while retaining its bounded row scroll and no horizontal overflow.
- Feat and power rows now separate browsing from commitment: single-click pins
  details, hover/focus do nothing, and double-click selects. Enter is the
  keyboard selection equivalent; Space remains inspection-only. Live Silaqui
  verification single-clicked Bloodhound Style without changing the selected
  feat, double-clicked it to replace Archery Mastery, selected Cruel Cut Style
  with Enter, and restored Archery Mastery through the normal undo path after
  each mutation.
- Verification on 2026-09-14 passed the complete public check (270 tests,
  workspace typechecks, production/PWA build, print checks, deterministic
  content checks, and query benchmark). Live full-corpus verification at 1280px
  confirmed the Build rail and focused selection layout, then confirmed the
  separate Overview history and its level/category navigation without a second
  raw occurrence list.
- The builder evaluates the current character and the full saved planning
  timeline as separate projections. Future choices can be inspected and edited
  out of order without entering current calculations. Lowering **Show plan
  through** hides levels for the session and never mutates saved frames; a
  durable separately hidden horizon remains a named schema follow-up rather
  than being encoded in unrelated character fields. Changing or extending the
  plan immediately invalidates both displayed projections: future levels show
  an evaluating state until a result for the exact saved horizon arrives,
  rather than rendering a stale current-level result as “no choices.”
- Choice surfaces show valid candidates by default. **Show all options for this
  choice** is local to the focused choice, exposes same-category candidates
  blocked by objective rules, excludes category mismatches, resets when focus
  changes, and marks an intentionally selected unavailable candidate as a house
  rule. The focused/selected record renders in an adjacent source,
  prerequisite, description, and mechanical-detail pane. The UI adds no
  popularity or recommendation inference.
- Autosave now exposes loading, saving, saved, and failure states independently
  from rules evaluation. Selection controls update optimistically while a
  serialized background queue persists rapid edits. Storage failure rolls the
  complete pending suffix back to the last persisted build; undo and redo retain
  the same commit-before-success contract. The application shell adds system/light/dark theme preference,
  simple inline monochrome icons, and semantic color tokens preserving the
  established at-will, encounter, daily, and item mappings.
- Global navigation now occupies the branded application header and contains
  only Characters, Compendium, and Settings. The Characters page starts or
  imports characters without a second introductory/create panel; the builder
  owns its Character sheet action. Settings contains browser-local display
  preference (System Default, Light, or Dark), character-library backup and
  restore, and the complete Content configuration surface.
- Interactive state changes use color, icons, fills, and inset markers without
  changing typography or control geometry. Timeline entries retain identical
  font metrics and height when unresolved, selected, warned, or complete; skill
  buttons reserve the same two-line status area for trained, available, and
  unavailable explanations so choices do not shift during interaction.
- Future planning no longer blocks or contaminates compatibility output. The
  canonical legacy-export projection trims frames, nested choices, inventory,
  and alternates above `effectiveLevel`; the library uses that same projection
  for its post-export semantic re-import gate. The full native record remains
  unchanged.
- Production in-app-browser verification on 2026-09-02 used an uncommitted
  public 11-record synthetic profile. It created and completed a native level-1
  Human Fighter, planned through level 4 while current level remained 1,
  selected an objectively unavailable future feat through the temporary
  show-all mode, exercised autosave/undo/redo and the dark override, and passed
  regenerated 0.07a semantic re-import with the future plan retained only in
  the native record. At 900 px and 375 px the builder collapsed to one column
  with no horizontal overflow; the browser console had no warnings or errors.
- A Silaqui-focused oracle pass traced three prototype discrepancies through
  native `CategoryMatch`, replacement, and loot serialization paths. Completed
  retraining now retains its inactive source option; power-only `$$CLASS`
  matching recognizes the selected theme through `Class`/`_ThemePower`; and an
  exactly matched current loot tally recovers item selections omitted from the
  level acquisition record. Silaqui now has zero unresolved choices, Sly Gambit
  is legal in the level-7 encounter slot, and the existing Poison armor choice
  suppresses the false level-8 prompt while cached parity remains 67/67 numeric
  and 71/71 power fields.
- The second product-review pass changes the main interaction unit from one
  choice to one level. A selected level now renders all of its choice sections;
  timeline Background and Skill Training entries are aggregated summaries that
  navigate to their grouped controls. Silaqui's two selected backgrounds remain
  visible under one primary section while further optional slots reveal through
  **Add another background…**. Her five Skill Training slots render as one
  eight-skill toggle list with a live `5 out of 5` count and adjacent details.
  The later selection-chip checkpoint above supersedes that progressive
  Background presentation with one shared table.
  Browser verification exercised optimistic untrain/train, restored the original
  skills through undo, and found no fresh console errors or horizontal overflow
  at 1200 px or 375 px.
- Player-facing detail and sheet-card surfaces no longer dump internal content
  metadata. Raw categories, underscore-prefixed relationship fields, and
  uppercase underscore-delimited machine-token values remain available to the
  rules/query/export layers but are omitted from display. The builder and
  compendium now use `printPrerequisites` for authored prerequisite prose and
  never present the rules-engine `prerequisites` expression as player text.
- Silaqui's selected Rapid Shot Mastery now exposes the legacy optional power
  replacement at level 8, limited to her leveled Ranger at-will attacks; live
  verification replaced Fading Strike with Rapid Shot, observed immediate and
  persisted selection, then restored the original build through undo. Large
  parenthetical feat families now render as a family selector followed by a
  parameter selector while dispatching the original exact candidate. Live
  verification changed `Weapon Proficiency (Greatbow)` to the Handaxe variant,
  confirmed the exact timeline identity, and restored Greatbow through undo.
- Dependent rules choices now collapse into one numbered progressive section.
  Silaqui's level-8 feat, Rapid Shot Mastery selection, and resulting at-will
  replacement appear under one Archery Mastery heading and one timeline entry;
  the three exact saved occurrences and legacy export topology are unchanged.
- Repeated positional slots from one rule now share one section and timeline
  summary with an `X of Y chosen` status. A complete private-corpus audit found
  the generic treatment applies to paired ability increases, level-1 at-will
  powers, and hybrid-class pairs; Background and Skill Training remain under
  their existing specialized controls. Live Silaqui verification confirmed one
  level-8 ability section with Dexterity and Constitution as its two slots and
  one level-1 Power section with two slots.
- Choice-list filtering is now one temporary level-wide **Show unavailable
  options** control. Ability-increase groups omit repeated filter prose and
  empty candidate-detail cards. Generic optional replacements are presented as
  collapsed, category-specific retraining actions and are omitted from timeline
  summaries; existing retraining remains visible as completed history. Live
  Silaqui verification confirmed the unused level-5 actions, category-filtered
  Power editor and cancellation, and her saved level-6 Power retraining.
- The selected-level workspace now follows the legacy builder's recovered
  mechanical pane order: Class, Race, Background, Theme, Ability Scores,
  Companion, Skills, Powers, Spellbook, and Feats. Gender, alignment, and deity
  live outside the level timeline in a sibling Character details tab, matching the legacy
  builder's Build/Details separation. Gender and Alignment render as visible
  button/radio grids; Deity uses the shared candidate table with Name and
  Alignment columns, filtering, persistent favorites, Clear, and detail
  inspection. Opening Character details requests full candidates for those
  choice levels while other workspaces retain bounded candidate expansion.
  Choice controls occupy one ordered middle list and update a single sticky
  detail viewer; no per-choice detail cards remain mounted. Single decisions no
  longer inherit the numbered progressive-flow chrome reserved for genuinely
  dependent multi-step choices. Live Silaqui verification confirmed the
  first-level group/row order, click-to-inspect Alignment details, one mounted
  detail viewer, no inline duplicates, and no horizontal overflow.
- Live Silaqui verification confirmed that level 1 and its timeline contain no
  identity choices, Character details orders Gender, Alignment, and Deity
  without nested headings, switching tabs hides the build workspace, and the
  374 px viewport has neither horizontal overflow nor browser-console errors.
- Rules choices no longer use dropdowns merely to encode “Unresolved.” Sets of
  at most eight compact candidates use visible stable button grids; larger and
  information-rich choices use the shared searchable/favorite table. This also
  covers retraining targets/results and one-shot starting presets, whose Apply
  action remains explicit. The only remaining builder dropdown is the compact
  numeric current-level control. Live Silaqui verification exposed five
  table-backed Ranger presets, 135 deities with authored alignments, visible
  Gender/Alignment choices, and exactly one `select` in the builder main area.
- Equipment and Diagnostics now occupy peer workspace tabs beside Build,
  Overview, and Character details. Their prior bottom disclosures are removed;
  existing inventory quantities/equipped quantities and evaluator diagnostics
  remain unchanged pending the dedicated equipment redesign.
- Class selection uses its authored Short Description and adds compact Role and
  Power Source columns. The compound legacy values are parsed into label and
  retained-description pairs (for example, `Striker` plus its explanatory
  prose). Starting-preset rows use only the first sentence of the full authored
  description while the details pane continues to show the complete record.
- Class-feature choices now use shared candidate tables with Short Description
  summaries instead of radio-button grids. Nested choices recover an authored
  parent feature name from evaluator/provider provenance or a shared parent
  category—covering Avenger's Censure—while anonymous direct class rules retain
  the generic Class Feature heading. Overview uses the same names. Starting
  presets now follow the Class table and are collapsed by default.
- Candidate tables default to alphabetical Name order and preserve their order
  when a row is selected. Clicking another column heading sorts by that column
  with Name as the tie-breaker; clicking the active heading reverses it. They
  communicate selection through the existing green row highlight without a
  second checkmark. Tables with six or fewer visible rows now size to their
  contents rather than inheriting the large-table viewport height.
- Power tables now show authored levels and participate in the shared sortable
  table behavior. Resolved theme headings include their
  theme name. Ordinary class utility slots now include the legacy `Any Class`
  category, restoring race-qualified utility powers alongside authored class,
  trained-skill, and theme powers; prerequisite legality still filters powers
  for other races or untrained skills.
- Theme candidate details now list their structured `Class`/`_ThemePower`
  members and direct power grants under collapsible per-level headings. Direct
  grants without authored levels appear at level 1, and duplicate grant/member
  relationships render only once.
- Background candidate tables now show a sortable **Associated Skills** column
  from the authored `Associated Skills` field. Empty metadata remains visibly
  unspecified; the UI does not infer associations from benefit or description
  prose.
- Ability Scores panes now read the selected class's structured `Key Abilities`
  field and present its values in authored order in a grammatically formed
  sentence above the controls. Matching radio and level-up button options carry
  a right-aligned, assistively labeled key icon without adding another
  selected-state color; missing class or key-ability metadata leaves both
  treatments absent.
- Base ability scores now live only in the level-1 Ability Scores group, before
  racial increases, and no longer appear as an unrelated editor below the level
  workspace. The editor now mirrors the legacy 22-point-buy path: new native
  characters start from `8, 10, 10, 10, 10, 10`, escalating-cost steppers show
  points remaining and next-increase cost, exact allocations complete the level
  timeline item, and invalid/custom arrays remain editable with a house-rule
  status. Regular and companion level increases share one six-button control
  accepting two distinct choices, matching the recovered legacy
  `AbilityLeveling.LevelChoices` grouping, but companion increases now live in
  the separate Companion category with beast-companion, familiar, and
  companion-owned follow-up choices. The recovered `CompanionPage` displays
  both Companion and Familiar choices and mounts beast ability leveling there;
  the full corpus contains no player-selectable companion feat slots.
  Live Silaqui verification confirmed her existing standard allocation
  is recognized as complete, decrementing a score immediately reports the point
  difference, undo restores it, and the control has no horizontal overflow at
  374 px. A replacement choice with exactly one visible result treats that
  result as implied: choosing the source to replace dispatches the exact
  replacement immediately and omits the redundant **With** control. Live
  Silaqui verification selected Fading Strike and observed Rapid Shot applied,
  then restored the original build through undo.
- Paired ability-score increases now render as one ordered six-button selector
  with a live `N of 2 chosen` count. Selected abilities can be cleared, duplicate
  selection is impossible, and the other four abilities are disabled once both
  exact rules-engine slots are occupied. Live Silaqui level-8 verification
  confirmed immediate optimistic selection/clearing, restoration of her
  Constitution/Dexterity choices, and no horizontal overflow at 374 px.
- Character details now implements the complete recovered legacy text-field
  pattern: character/player/company/RPGA identity, age/height/weight, the three
  rule-backed identity choices, and Personality, Appearance, Character
  Background, Companions, Session/Campaign, and RPGA notes. Text edits update
  optimistically, autosave after a short pause or blur, survive `.dnd4e` export,
  refresh corresponding derived sheet fields, and keep the library title in sync
  with Character Name. Live Silaqui verification confirmed all fields load,
  temporary rename and restoration update immediately, the page has no console
  errors, and it has no horizontal overflow at 374 px.
- Silaqui's false level-6 house-rule warning was a presentation bug: warning
  detection flattened candidate decisions from every possible replacement
  target. It now evaluates the selected replacement only, correctly recognizing
  the imported Nimble Strike to Fading Strike retraining as rules-legal.
- A direct legacy-resource and recovered-code audit now documents the builder's
  visual language. The web shell uses its PHB navy, SteelBlue selection cue,
  neutral/ice/cream surfaces, and exact at-will, encounter, daily, utility, and
  item identities. Choice categories, entity details, compendium results, and
  navigation use tree-shaken Lucide monochrome symbols alongside text. The layout is
  denser and square-edged, with full-width bars and dividers replacing pill and
  floating-card chrome; a contrast-checked derived dark palette preserves the
  same semantic meanings. Live Silaqui checks covered light and dark desktop
  rendering plus both themes at 374 px, including an encounter-power detail
  pane, without clipped controls or horizontal spill.
- Timeline rows now use one category icon rather than a category icon plus a
  redundant completion check: unresolved icons are muted, completed icons are
  colored, and house rules retain a warning treatment. Presentation labels are
  independent of evaluator names, remove redundant `Choose` prefixes, and show
  usage before `Power` without repeating the surrounding level. Eligible entity
  details no longer carry a positive legality badge; unavailable choices and
  selected house rules remain explicit. Live Silaqui verification confirmed the
  concise level-1 labels, the single-icon rows, and an Encounter Power detail
  without a `Rules-legal` marker.
- Choice chrome now applies one hierarchy rule across generic, repeated,
  progressive, background, and skill controls: category bars are not echoed by
  type eyebrows, ordinary controls omit the visible **Selection** boilerplate,
  and subordinate labels remain only where they distinguish real steps or
  slots. Silaqui's level-1 repeated group and timeline now say **At-Will
  Powers**, with only **Power 1** and **Power 2** beneath it. Her background
  benefit is a two-stage **Benefit type** and exact parameter control covering
  language, skill bonuses, class skills, and named benefits without changing
  the stored candidate. Background-association and exact-background
  prerequisites now limit those options to benefits supplied by at least one
  selected background; Silaqui consequently sees only Nature, Perception, and
  Athletics for both skill-bonus and add-class-skill choices. The unconfirmed
  Dragon 383 +1-to-two-skills form is intentionally not synthesized.
- Skill Training now separates different evaluator scopes rather than combining
  them into one ambiguous toggle list. Silaqui sees one **Dungeoneering or
  Nature** selector (`1 of 1`) followed by **Ranger skills** (`4 of 4`), with
  duplicate choices disabled across scopes. A filled one-slot scope replaces
  its selection when another eligible skill is clicked, without requiring an
  intermediate deselection.
  Level-1 point buy now uses one full-width row per ability and reports points
  as `X out of 22 points spent`; browser inspection confirmed the steppers no
  longer collide in the middle pane.
- Choice candidates now apply the legacy executable `Prereqs` expression before
  presentation. Silaqui's level-1 feat selector drops from 3,330 candidates to
  299 candidates plus its placeholder by default; **Show unavailable options**
  restores the full list, including Arcane Admixture IV. The implementation
  resolves prerequisite names/IDs through indexed definition tokens and caches
  each result per evaluation. Direct inspection of the legacy engine confirms
  `_INTERNAL_PREREQS` is an in-memory tree parsed from `Prereqs`, not a separate
  XML metadata field; `print-prereqs` remains display-only. The recovered
  `A, B, or C` grammar also eliminates Silaqui's false Archery Mastery warning.
- Planned prerequisite checks now use each choice's effective acquisition level
  rather than the final planning horizon. Same-level ability increases and
  owned features can unlock a choice, while later planned levels cannot leak
  backward; selected earlier choices retain a failed-prerequisite diagnostic if
  they qualify only later. Bounded build-prefix snapshots reuse the ordinary
  topology/stat pipeline. Public regression fixtures cover ability, level, and
  owned-feature prerequisites. The full Silaqui profile remains 67/67 numeric
  and 71/71 power-field matches with zero diagnostics; its scoped evaluation
  measured approximately 4.8 seconds cold and 0.55 seconds warm in the
  development runner, and a live level-1-to-8 plan expansion settled in 0.85
  seconds. The complete public check passes all 264 tests plus workspace
  typechecks, the production/PWA build, browser print checks, deterministic
  content-pack checks, and the query benchmark.
- Choice controls now recognize the same arbitrarily deep generated-grant
  ancestry that the build projection can materialize. This keeps an unresolved
  racial-trait selector enabled when its race grants an intermediate feature
  before exposing the actual choice. A single ordinary choice beneath a
  category bar no longer repeats its individual title, and grouped feat
  selectors suppress the redundant visible **Feat** field label while retaining
  an accessible control name.
- Rules reevaluation is now stale-while-revalidate for an unchanged planning
  horizon: the worker updates in the background while the last complete choice
  workspace remains mounted and optimistic controls remain responsive. A small
  profile-revision-keyed result cache reuses the unchanged current-level
  projection during future-level edits and recent exact projections during
  undo/redo. Only creating a genuinely new planning horizon shows the loading
  state because no result for those new levels exists yet.
- Full-profile evaluation now reuses immutable rules indexes, known-definition
  tokens, and compiled prerequisite trees. Prerequisite ownership tests use the
  evaluator's existing normalized token set instead of repeatedly scanning and
  normalizing every owned definition. A four-pass Silaqui/full-pack development
  benchmark improved from approximately 13.1 seconds on every pass to 5.7
  seconds cold and 1.5 seconds warm. A live level-10 selection kept the complete
  workspace visible throughout reevaluation and settled end-to-end in about
  2.3 seconds before the test plan and choice were restored through undo.
- Builder evaluations now expand complete candidate lists only for the viewed
  level. Other levels retain their exact choice topology, selected-candidate
  legality, and the active candidates needed by `existing` rules. The scoped
  result omits category mismatches that **Show unavailable options** is not
  allowed to reveal. Nested ordinary-retraining candidates are generated only
  after the user opens a retraining editor; completed selections retain their
  selected replacement while collapsed.
- On Silaqui, the ordinary level-8 builder projection now carries 3,861 direct
  candidate decisions instead of 144,490, and three nested replacement
  decisions instead of 112,597. Warm evaluation fell to approximately 0.45
  seconds (about 2.7 seconds cold). A live future level-10 selection remained
  usable while reevaluating and settled end-to-end in 0.69 seconds; opening a
  feat-retraining editor populated its on-demand target choices, and all test
  edits were restored through undo/cancel. Exhaustive compatibility evaluation
  remains available and unchanged in shape; category-parser reuse also reduced
  its warm benchmark from about 1.5 to 1.2 seconds.
- Optional additions now have a complete reversible interaction. A newly
  revealed empty background slot can be removed; a completed extra background
  can be removed without touching the required primary slot; and completed
  ordinary retraining exposes the same accessible X action, which clears the exact
  replacement slot so the evaluator restores its source selection. Removal uses
  the ordinary optimistic save and undo transaction. Focused browser checks
  covered empty background and retraining cancellation plus the presence of
  removal actions on Silaqui; a public command regression covers completed
  background and retraining slots.
- The level workspace now uses one **Level X** heading, with no redundant
  current/choices labels. Required choices at or below the effective level use
  stable warning color and inset markers; completed choices use the established
  colored icons without repeating **Complete**, while future-plan choices remain
  visually neutral and do not increase unresolved counts. Optional backgrounds
  and retraining share a compact accessible X removal action.
- Legacy Build records are now optional one-shot starting presets rather than
  persistent level-1 selections. They use one dropdown plus Apply button, and
  the selected preset's authored description and structured suggestion list
  appear in the shared right-hand detail pane. Eligible presets fill only
  matching open legal choices in one undoable batch, leave existing work
  untouched, report the applied count or a no-match result immediately, and are
  omitted from the timeline and unresolved counts; imported Build occurrences
  remain preserved for exact compatibility. Focused tests cover suggestion
  parsing, multi-slot preset application, and evaluator completeness. A live
  full-profile test selected Hunter Ranger and applied 12 class-feature, feat,
  skill, and power choices to a fresh Ranger in one action.
- Incomplete current-level groups and their individual subsections now give the
  header a substantially stronger warning fill while leaving the choice contents
  on their ordinary surface background. A fresh-character browser check verified
  the treatment in the dark theme; future-plan groups remain neutral. The
  temporary test character was moved to the recoverable app trash afterward.
- Ordinary choice dropdowns now commit **Unresolved** through an exact-slot
  character command and optimistically clear the control and detail pane rather
  than snapping back to the prior selection. A live Silaqui check cleared Hunter
  Fighting Style, observed the saved unresolved state and header-only warning
  treatment after reevaluation, then restored Hunter Fighting Style through
  Undo.
- A live Silaqui check confirmed the level-8 heading is simply **Level 8**, the
  timeline reads **Feat · Archery Mastery**, and the progressive mastery flow
  still offers both **Twin Strike** and **Fading Strike** as replacement targets.
  The earlier level-1 at-wills remain present; domain and evaluator regressions
  separately enforce later-frame replacement overlays and retention of earlier
  choices when a later selector grants another use.
- A representative cross-character builder review found that the bundled
  level-3 Wizard Jim Darkmagic displayed two generic required **Power** choices
  even though his alternate Daily and Utility spellbook selections were saved.
  Recovered `D20RulesEngine.ParseAlternate` calls
  `FindProvider(provider, SelectName)` and replaces the element in that exact
  `spellbook` select slot. Evaluation now projects the preserved alternate
  envelope through the same provider/rule relationship, and editing upserts the
  alternate rather than creating an ordinary level child. Jim consequently
  moves from two unresolved choices/two errors to complete, legal, and zero
  diagnostics; the UI presents **Daily Spell** and **Utility Spell** beneath a
  distinct **Spellbook** group. Live testing changed the daily alternate,
  persisted it, undid it, and confirmed Freezing Cloud after reload.
- Continuing that review found false unresolved level-3/7 encounter slots on
  Japheth and Raidon. Both choose an already-known power again through Adroit
  Explorer's `existing="true"` Ambitious Effort feature. Native
  `CheckPrevious`/`AlreadyHas` evaluates duplication at the original choice's
  historical level, so the later extra-use occurrence must not erase it. The
  evaluator now preserves both occurrence identities while keeping one active
  definition membership. The same review found that level-13/15 `powerswap`
  gains were being checked against the displaced level-3/1 category; gain
  legality now uses the replacement rule's category, matching native
  `UpdateReplacement`. Japheth is consequently complete, legal, and diagnostic
  free; Raidon has no unresolved slots or category errors.
- The nine bundled heroes now have no unexplained required builder choices
  except Binwin's item-owned resistance choice, which remains assigned to the
  deferred equipment-pane work. Six evaluate complete/legal without
  diagnostics. Geran retains two explicitly serialized house-rule powers and
  unverified legacy feat prerequisites. Raidon retains three missing-definition
  diagnostics for two cached Monk class-feature records and one generated
  Focused Expertise variant absent from the installed pack, plus two unverified
  legacy feat prerequisites; the importer preserves that evidence rather than
  inventing rules for it.
- `nix develop -c scripts/check.sh` passes 262 tests across 40 files,
  formatting, ESLint, all TypeScript projects, the production/PWA build,
  Chromium/Firefox Letter and A4 print artifacts, deterministic content checks,
  and the query benchmark.

This is a coherent prototype checkpoint, not M5.5 completion. Product-owner
closure of Inventory, Shop, Rituals & Practices, unavailable-option browsing,
and item-owned Equipment choices remains. The later milestone ownership for
sheet/play design, supported-client release checks, and comprehensive
accessibility certification is recorded in the roadmap and D054.

## M5 checkpoints

### Automated closure boundary and final security review

- Exact implemented compatibility families remain authoritative. Five
  identified native `SpecialCase` entities, absent-companion ability
  substitution, unknown prerequisite prose, and unparsed power expressions keep
  stable diagnostics; no cached field or selection is discarded to improve a
  percentage.
- Item-set and inherent-bonus rules are supported when imported or serialized
  content activates their ordinary rules. No available private character or
  settings artifact activates the recovered implicit campaign fallback, so M5
  does not synthesize one. A same-profile activation artifact is the required
  future differential.
- Public cross-tier fixtures plus full-profile Fighter, Psion, Shaman, Knight,
  Hybrid Cleric/Fighter, Hu, fixed-special, and companion-blocker audits cover
  the generic automated boundary. Unknown-revision caches remain diagnostics.
- The advertised-baseline extension adds one same-origin read boundary. Runtime
  configuration pins identity/digest; downloads and decoding are bounded and
  validated before IndexedDB storage, never auto-activate, and add no upload
  endpoint. Native creation, migration, evaluation, sheets, and regenerated
  export retain their prior trust boundaries. Bounded
  decoders, schema-validated workers/storage, text-only rendering, XML escaping,
  checksummed backup, atomic migration, CSP, and corpus-exclusion gates cover
  the completed behavior. Residual local-device access, weakened deployment
  headers, unsupported rules, and the manual legacy application remain
  documented operator/user risks.

### Seven-sample private compatibility correction pass

- A new ignored seven-character corpus exposed three importer/evaluator defects
  without changing the same-profile golden contract. Power damage contributions
  now deduplicate by serialized rule-contribution provenance, so one rule seen
  through overlapping implement/weapon channels applies once while distinct
  providers remain additive.
- Cached power variants now match evaluated loadouts by their serialized
  weapon/magic-item definition set when available. Unknown older records fall
  back to order-insensitive canonical display tokens; rendered name order is no
  longer treated as identity. Public synthetic differentials cover Dwarven
  Thrower, Luckblade, and Foe-Seeking ordering.
- Legacy race selections nested under a generated Grants subtree are recovered
  only when the parent race's category leaves exactly one matching descendant.
  Both observed private cases now have zero unresolved choices; ambiguous
  structures retain the ordinary required-choice diagnostic.
- Exact public power fixtures cover Howling Strike's combined `[W]` plus extra
  die, Knockdown Assault's ability-only damage, and Call of the Beast's deferred
  conditional damage. Follow-up recovered-code slices add qualified implement
  aliases, actual melee/ranged weapon-channel selection, power weapon-field
  bonuses, weapon-reach attack-branch selection, Rage Strike's literal output,
  versatile two-handed damage, and serialized two-hand slot keywords. Across
  the seven ignored samples, all seven evaluations converge and complete with
  zero unresolved choices; the expanded eight-character diagnostic is 536/537
  numeric aliases and 482/482 power fields with no unsupported power branches. These caches
  are not known-profile goldens. All eight regenerated edited exports pass
  semantic re-import.
- The hybrid surge discrepancy was a real evaluator gap: native `half-point`
  contributions carry a signed half within their target stat, combine before
  truncation, and truncate before linked stats consume the result. The observed
  hybrid's serialized `3` and `4` surge components therefore represent 3.5 and
  4.5 and correctly add the missing whole point; public synthetic tests also pin
  the lone-half link boundary and negative half direction.
- The two armor discrepancies were also evaluator gaps, not content drift.
  Recovered `EquipLoot` calls `EssentialsMagicArmor` after composing base armor
  with its enchantment. Its native heavy-armor table adds +1 to a non-masterwork
  base at enhancement +2, while leaving enhancement as a distinct typed bonus;
  this produces the serialized 7 and 8 Armor contributions from current bases 6
  and 7. Public fixtures pin the +2 adjustment and the nonzero-minimum masterwork
  bypass.
- The one remaining numeric cache difference is retained as internally
  inconsistent evidence: one feature cache omits the base bonus that both its
  own serialized description and dependent defense contribution retain. Three
  older skill-power selections in ordinary level utility slots also remain
  `choice.ineligible`: the current exact pack exposes skill-power substitution
  through a separate feat selection, and the recovered native category matcher
  does not authorize bypassing the level rule's class category. No cache total
  or legality diagnostic was suppressed to improve the aggregate.

### Companion ability provenance guard

- Recovered power parsing treats `beast's <ability> modifier` as the selected
  companion's score, not the character's same-named score. Until companion
  occurrences and their stat blocks are connected to power evaluation, these
  clauses are removed from ordinary character-ability math and reported as
  `companion-ability:<power-id>`.
- A public synthetic fixture prevents the prior silent substitution. An ignored
  full-profile level-9 audit selected the corresponding beast power through a
  complete, legal workflow, but did not materialize its requested companion;
  that run is blocker reproduction, not companion parity evidence.
- No local character or settings artifact activates the recovered inherent-bonus
  entity, so inherent fallback behavior remains unimplemented rather than being
  inferred from the entity alone.

### Fixed-output native power special cases

- Power math now ports the recovered early-return behavior for `Bond of
Censure`: its conditional movement prose yields `1d10`, or `2d10` at level
  21, without incorrectly adding the mentioned Intelligence modifier. Ordinary
  implement enhancement still applies after that native branch.
- Three recovered hit-text branches now retain their fixed `ongoing 10` output:
  the exact Brilliant Beacon radiant line, Baleful Gaze of the Basilisk's
  stunned/poison line, and Contagion's longer failed-save line.
- Public same-profile fixtures cover heroic/epic Bond output, +1 implement
  enhancement, and all three ongoing forms. Other recovered `SpecialCase`
  strings remain explicitly tagged `native-special-case:<power-id>` rather than
  receiving guessed math.
- The ignored supplied Hu level-8 exact-profile comparison improved from 49/52
  to 52/52 cached power fields while retaining 72/72 numeric aliases. Its two
  legality diagnostics are unchanged. The unrelated nine-character historical
  matrix remains 501/509 aliases and 277/371 power fields with 67 conditional
  variants; those unknown-revision caches remain diagnostics, not goldens.
- A follow-up exact-pack inventory identified six remaining native branches.
  The level-5 Dexterity ongoing branch has a reproducible, zero-diagnostic
  native selection path and now produces `ongoing 10+<Dexterity modifier>`.
  The other five identified entities remain unsupported pending equivalent
  exact-profile selection or character evidence.

### Conditional striker power projections

- The renderer-neutral power model now separates conditional damage from the
  ordinary hit total. The recovered `Hunter's Quarry`, `Warlock's Curse`, and
  `Sneak Attack` class-feature IDs use evaluated tier-scaled dice, optional flat
  bonuses, and rule-generated die-size text overrides with named cadence and
  provenance.
- Hybrid quarry, curse, and sneak-attack IDs apply only to powers from their
  Ranger, Warlock, or Rogue class category. Sneak Attack additionally checks the
  recovered crossbow/light-blade/shortbow/sling weapon families. Unknown class
  feature variants carrying those names remain visible in `unsupported` rather
  than receiving guessed behavior.
- Exact public fixtures require epic `3d8+2` quarry damage to stay outside the
  ordinary `1d8` hit, verify hybrid class-power exclusion, enforce Sneak Attack
  weapon eligibility, and retain an unknown-variant diagnostic. Evaluated
  textstring rules now feed power math, so content-authored die overrides are
  authoritative rather than limited to imported text input. Edited 0.07a export
  regenerates these expressions in each weapon variant's `Conditions` cache.
- The ignored historical matrix remains 501/509 numeric aliases and 277/371
  cached power fields. Its new diagnostic-only projection records 67 conditional
  variants: 48 Hunter's Quarry and 19 Warlock's Curse. This is regression and
  plausibility evidence, not same-profile parity.

### Explicit hand pairing and dual-implement selection

- Power evaluation now consumes the durable `_INTERNAL_MainHandWeapon` value,
  identifies the selected equipped main hand and a distinct equipped off hand,
  and exposes both roles and the paired equipment name on calculated variants.
  Alternate legal variants remain present, matching the legacy `PowerStats`
  boundary rather than treating current hand selection as inventory deletion.
- The recovered `Dual Implement Spellcaster` native exception recognizes the
  exact feat ID or name. For implement powers, only the selected main-hand
  variant receives the distinct off-hand implement's enhancement as an
  explainable damage component. An ambiguous multi-off-hand state adds no bonus
  rather than inventing a pairing. Swapping unequal +3/+2 implements in the public
  same-profile differential swaps attack enhancement and off-hand damage bonus
  exactly; an off-hand-only weapon fixture also proves stable explicit pairing.
- The ignored nine-character historical matrix remains 501/509 comparable
  numeric aliases and 277/371 cached power fields after the change. Those
  unknown-revision caches are regression diagnostics, not goldens. The native
  `SpecialCase` and situational striker/conditional tails use the later explicit
  diagnostic boundary.

### First-class native character creation

- The Characters route can create a profile-bound native record without an
  imported `.dnd4e`. Creation requires the active pack's canonical
  `ID_INTERNAL_LEVEL_1`, pins its ID and digest, persists six base ability inputs
  of 10, and enters the existing rules-worker editor.
- Required Race, Class, Feat, and generated nested choices are supplied by the
  level/content rules and use the same generic durable choice commands as
  imported builds. The editor's shared canonical-level constructor advances the
  same build through level 30.
- Native records carry a minimal 0.07a compatibility envelope explicitly marked
  as native. Their `.dnd4e` compatibility export uses the same regenerated 0.07a
  path as imported records; native `.4ecb` and sheet PDF are also available.
  Root-level authoritative ability input is written separately from the derived
  sheet cache so a rule-derived bonus cannot become a compounded base score
  after re-import.
- The public synthetic profile now includes level 1, Class, Race, Feat, and
  nested Race Ability Bonus candidates. Unit/integration smoke coverage resolves
  all required identity choices, advances level 1 through 30, rejects missing
  canonical levels/inexact profiles/unsafe names, and round-trips a native build
  whose base Dexterity 10 evaluates to 12.

Live production-browser verification on 2026-09-01 imported and activated the
seven-record public profile, created a native character, displayed the required
generic choices, resolved Race/Class/Feat and nested ability choice to a
complete legal build, reloaded with every selection persisted, exposed only the
edited export target, and passed its semantic re-import gate without console
warnings or errors. This closes the old-application dependency for starting a
character; the remaining M4 compatibility and legacy-application matrices still
blocked complete M5 closure at this checkpoint. D063 later removed the formal
accessibility-certification program; continuous safeguards do not block this
functional milestone.
The complete public gate passes 143 tests across 30 files plus formatting,
ESLint, every TypeScript project, the production/PWA build, Chromium/Firefox
print artifacts, deterministic content checks, and the query benchmark.

### Full-profile native advancement audit

- `pnpm audit:native-workflow PACK.4ecp [--max-level=N]
[PREFERRED_DEFINITION_ID ...]` builds a native record from an exact private
  pack, resolves prerequisite-aware candidates deterministically, advances
  through canonical levels, follows ordinary and power-swap retraining, equips
  an item, JSON-decodes the saved record, constructs the authoritative sheet,
  and requires edited `.dnd4e` semantic re-import parity. Private content and
  output remain ignored evidence. Its JSON report repeats `maxLevel` and every
  preferred definition ID so results remain reproducible independently of
  terminal history.
- The audit exposed and closed generic durability defects: out-of-order
  sibling choices no longer create sparse arrays; generated choices can
  materialize through arbitrarily nested grant ancestors; a provider cannot
  select itself recursively; and active replacement chains satisfy every prior
  select/replacement slot while later retraining targets only the active chain.
  Level-qualified replacements use the rule's effective level even when their
  provider was granted at level 1. Primary-class grant ancestry extends
  `CountsAsClass` aliases for Essentials choices, Hybrid Class `_BaseClass`
  aliases feed both `$$CLASS` and `$$HYBRID`, and repeated multi-slot choices
  exclude already selected siblings.
- Durable nested occurrences use the enclosing legacy level while projection
  propagates the effective grant/select level through descendants. This retains
  correct advancement timing and makes edited legacy XML semantic re-import
  exact for later choices nested beneath a level-1 class. The audit resolves
  dependency-ready choices before temporarily blocked parent-level slots.
- On 2026-09-01, an explicit Human/Fighter path against the 38,339-record local
  profile reached level 30 complete at every level, resolved 63 choices and 8
  retrainings, retained all 8 replacement targets, equipped one item, survived
  domain serialization, produced an authoritative sheet with 20 cards plus one
  item card, and passed regenerated 0.07a semantic re-import. Bracketed
  definition prerequisites such as `Blood Thirst [Multiclass Vampire] feat`
  are now verified by typed name, and prerequisite-aware retraining avoids an
  illegal custom power. The rerun is complete and legal with zero diagnostics.
  This is one real-profile workflow, not evidence that every class/build family
  passes M5 criterion 2.
- The same 38,339-record profile now has additional deterministic family
  evidence. Human/Psion reaches level 30 complete and legal with 63 choices,
  nine retrainings, zero diagnostics, and exact persistence/sheet/export gates.
  Human/Shaman reaches level 30 complete and legal with 61 choices, eight
  retrainings, and zero diagnostics after the same prerequisite-aware candidate
  policy. Human/Knight reaches level 30 complete and legal with 50 choices and
  zero diagnostics, exercising the Essentials class-alias and nested
  future-grant paths. A Hybrid shell with two distinct imported component
  classes historically reached level 30 complete with 68 resolved choices,
  eight intact retraining links, and two preserved unverified prerequisites,
  but that report did not retain its preferred component IDs and cannot be
  reproduced exactly. A newly recorded Hybrid Cleric/Fighter request reaches
  level 30 complete and legal with 65 resolved choices, eight intact
  retrainings, and zero diagnostics. Broader class/build sampling remains useful
  future evidence rather than an allowlist requirement.

### Profile migration preview and explicit adoption

- A character's pinned profile can no longer be changed by an ordinary library
  metadata save. Changing or accepting a content revision requires a separate
  preview and explicit adoption action.
- Preview evaluation runs in the rules worker. It checks every definition ID
  referenced by authoritative level history, grabbag, alternates, and inventory;
  compares referenced definitions when the exact source pack is installed; and
  reports calculated stat, power, completeness, legality, convergence, and
  diagnostic changes.
- A stored source digest is checked before treating an installed pack as the
  source revision. If that exact revision is unavailable, the UI says so and
  reports target-only compatibility evidence rather than fabricating a delta.
- Missing or illegal target content remains visible and adoptable when the
  evaluator converges, preserving the project's editable-invalid-state policy.
  Nonconvergent target evaluation blocks adoption.

Verification on 2026-08-31 used the project-local Nix environment: two focused
profile-migration tests, affected TypeScript projects, and affected ESLint files
passed. A live browser run installed and activated a public synthetic pack,
imported the public `.dnd4e` structural fixture, previewed its four missing
definition references, and explicitly adopted the profile with no console
warnings or errors. The full public suite is rerun before the checkpoint commit.

### Storage persistence, migration recovery, and verified backup

- New native backups are format version 2. Their manifest records the character
  count and a SHA-256 digest over the complete ordered character payload. Restore
  rejects a changed payload or count before opening a write transaction.
- Every restored record also passes the character-domain decoder, including
  required metadata, snapshot arrays and scalar maps, sheet settings, nested
  authoritative occurrences, inventory quantities, alternates, and build
  bounds. A self-checksummed payload cannot use the integrity field to bypass
  structural validation.
- Backup selection now performs a non-mutating preview first. It reports format
  version, checksum availability, active/trashed counts, and IDs that will
  replace existing records; restore requires a separate explicit action. Legacy
  version-1 backups remain structurally validated and are clearly labeled as
  unchecksummed.
- IndexedDB schema 3 adds a character migration journal. Lazy schema-1 migration
  writes the untouched prior record before conversion and removes the journal
  only in the same transaction that commits schema 2. Startup recovery restores
  a journaled prior record if an interrupted migration left the character
  missing, then restarts the ordinary migration.
- A reconstruction test saves native metadata, exact profile binding, and every
  sheet preference, discards the repository instance, and requires a newly
  constructed repository over the same database to return the complete record.
  An application-upgrade fixture creates the historical database version 2 with
  a schema-1 character, legacy object-form pack, and active-profile setting. The
  current repositories upgrade it to database version 3, migrate the character,
  preserve and read the pack and setting, create the journal store, and leave no
  stale journal entry.
- Content settings display the browser's current persistence decision, storage
  use, quota, and percentage used. A user-triggered action requests persistent
  storage where the API is supported and explains a denied request without
  treating it as durable-backup success.

Focused browser-storage tests cover checksummed round trip, tamper rejection, a
self-checksummed malformed schema-2 record, legacy backup inspection, repository
reconstruction, historical application upgrade, and a simulated interrupted
migration recovery. Live
browser verification displayed the persistence/quota facts against the public
synthetic profile; backup export reported one complete record. The automated
restart, application-upgrade, restore, and interrupted-migration matrix covers
the four durability cases in M5 exit criterion 5. D063 later removed the formal
accessibility traversal program while retaining continuous safeguards. The original
checkpoint public suite passed 98 tests
across 23 files plus formatting, ESLint, every TypeScript project, the
production/PWA build, deterministic content checks, and the query benchmark.
After adding the comprehensive domain decoder and crafted self-checksummed
malformed-record fixture, that public suite passed 100 tests. The current full
M5 public gate, including the durability matrix, passes 119 tests across 26
files.

### Installable PWA and public Docker boundary

- The production PWA presents explicit first-offline readiness, offline state,
  deferred update, and browser installation controls. Updates never silently
  reload the editor; the user chooses when to activate a waiting worker.
- Every application route carries the unofficial-product, local-data, and
  no-official-corpus notice. `NOTICE.md` establishes the repository, hosted
  build, CI, and image distribution boundary without treating it as legal
  advice.
- The production image serves immutable application assets from `/app/static`
  while keeping the reserved `/app/runtime-config.json` separately replaceable,
  outside the service-worker precache, and network-only. The application does
  not yet consume its fields. The image runs as the upstream unprivileged nginx
  user with a read-only root filesystem and a bounded writable `/tmp` in the
  documented invocation.
- The public suite now requires a standalone web manifest, service worker,
  runtime configuration, a generated-worker assertion that the configuration is
  network-only rather than precached, and absence of `.4ecp` and `.dnd4e`
  artifacts from the production web build. The deployment guide documents
  HTTPS, reverse-proxy caching, health checks, update behavior, and the
  browser-local backup boundary.

Verification on 2026-08-31 used a production build in the project-local Nix
environment and a live Chromium browser. The installed service worker announced
offline readiness, restored the application after the preview server was fully
stopped, detected a rebuilt release, offered **Reload and update** and **Later**,
and deferred without console warnings or errors. The production Docker image
built successfully, returned `ok` from `/healthz`, served the external runtime
configuration, contained its service worker, manifest, and notice, and contained
no `.4ecp` or `.dnd4e` artifacts. It passed the same checks while running
read-only with a bounded temporary filesystem. Core security review remains an
M5 concern; supported-client performance belongs to M9. D063 later removed the
formal accessibility matrix. The checkpoint public suite passes 102 tests across 24 files plus
formatting, ESLint, every TypeScript project, the production/PWA build,
deterministic content checks, and the query benchmark.

### Explicit original and edited `.dnd4e` export targets

- The library exposes two non-ambiguous targets. **Original imported file (no
  edits)** keeps the byte-exact M3 envelope path; **Legacy Character Builder
  0.07a** serializes current authoritative state and regenerated caches.
- Edited export requires a converged evaluation from the exact adopted content
  pack digest and the latest saved level. It writes fresh document-local
  occurrence tokens, repairs replacement links when their target remains
  representable, escapes XML content, and regenerates details, abilities, stats,
  selected-rule and loot tallies, and power calculations.
- Level history, grabbag, inventory, alternates, and text values come from the
  build. Opaque campaign and unknown root blocks remain byte-exact; companion
  journal, and unknown sheet blocks are carried into the regenerated sheet.
- Every edited download is re-imported first and compared with the build while
  ignoring regenerated local IDs. A difference in levels, choices, replacement
  topology, inventory, alternates, abilities, or text blocks the download.

Public structural fixtures cover edited ability/text/inventory state, XML
escaping, preserved opaque data, fresh tokens, repaired replacements,
regenerated sheet caches, semantic re-import, and the latest-level guard. These
checks establish the writer boundary but do not substitute for opening a
curated exported corpus in the original Windows application. M5 exit criterion
4 remains open until that launch matrix is recorded. The complete public gate
passes 108 tests across 24 files plus formatting, ESLint, every TypeScript
project, the production/PWA build and cache-boundary assertion, deterministic
content checks, and the query benchmark. A live Chromium run selected and
downloaded both targets against the public synthetic character: edited export
reported a passed semantic re-import, original export explicitly reported that
local edits were excluded, and the final post-fix flows added no console errors.

The original-application boundary now has a repeatable candidate builder and
an exact recovered launch contract in `docs/legacy-builder-launch-matrix.md`.
The 2026-09-01 candidate set includes a public custom-content diagnostic, an
ignored exact-profile imported level-8 character, and an ignored native
exact-profile level-1 character. All three pass edited-export semantic
re-import; the native case is complete, legal, converged, and diagnostic-free.
This host could not execute the Windows matrix because neither project Nix
shell contains Wine/Xvfb, no project-local prefix or offline Microsoft .NET
Framework runtime exists, and no Wine package is already available in the Nix
store. No original-application pass is claimed; M5 exit criterion 4 remains
open pending observed UI results on a prepared compatibility host.

### Authoritative browser sheet with recoverable fallback

- `sheet-model` now projects a converged `EvaluatedCharacter` into identity,
  current ability/stat sections, selected feature groups, aggregated inventory,
  item cards, and every evaluated power/equipment variant. Field overlays and
  current content prose feed the cards. The visible equipment summary and cards
  both come from that model, including edited quantity and equipped state; the
  legacy snapshot remains a separate fallback input.
- The sheet evaluates in the rules worker only when the installed pack ID and
  digest match the character binding. Worker initialization repeats the digest
  assertion so a same-ID pack replacement cannot be evaluated after an earlier
  UI check.
- Missing or mismatched content, nonconvergence, and worker errors retain the
  imported sheet cache with an explicit warning. Sparse preserved characters do
  not gain fabricated zero-valued abilities.
- The existing Letter/A4, blank-hit-point, monochrome, power-card, item-card,
  and browser-print controls now operate on the authoritative model when that
  model is available. Supported-browser pagination goldens remain open.

Focused tests cover current engine stats over stale cached values, identity
updates, evaluated weapon variants, authoritative equipment quantities and
equipped state, inventory cards,
nonconvergence rejection, sparse-value preservation, and exact revision gating.
A live Chromium run opened the public synthetic character against its exact
bound digest, displayed the authoritative evaluation state and regenerated
inventory, omitted unknown abilities instead of showing zeroes, and produced no
console warnings or errors. The full public-suite result is recorded with the
checkpoint commit: 105 tests across 24 files plus formatting, ESLint, every
TypeScript project, the production/PWA build and cache-boundary assertion,
deterministic content checks, and the query benchmark.

### Data-directory and portable-pack onboarding

Superseded by D082 (2026-10-18): the browser installs `.4ecp` packs only;
the rules-XML and directory paths below were removed.

- Content settings accepts portable `.4ecp` files and decrypted/merged
  `.dnd40.xml` through the ordinary file input. Rules XML is compiled with the
  production parser/content-pack builder in a worker, compressed, validated, and
  committed only after validation succeeds.
- Browsers with the File System Access API expose a read-only directory picker.
  Discovery examines names only, stops after four nested levels or 2,000
  entries, and offers supported candidates for a separate install action.
  Handles are kept only in component memory.
- Browsers without that progressive API receive an explicit Firefox/Safari-safe
  fallback message and use the ordinary file picker for the same formats.
- The UI documents that encrypted containers and loose `.part` files must be
  processed with the local Nix content tool. The public app does not retain
  decryption keys or interpret legacy update metadata.
- Pack input and decompressed output have separate 128 MiB checks. Gzip output is
  consumed incrementally and cancelled before JSON parsing when it crosses the
  decoded cap, preventing a small compressed pack from expanding without bound.
- Local profile IDs are limited to 64 safe ASCII identifier characters, and
  display names to 120 trimmed, control-free characters. The checks run before
  worker creation; generated packs enforce them again, and encoded portable
  packs are decoded and revalidated inside the storage repository before commit.

Public tests cover source classification, bounded read-only discovery without
opening candidate files, deterministic browser-side compilation of the
synthetic rules XML, compressed pack decode, and digest equality. Live Chromium
rendering confirms the directory control and labeled ordinary-file fallback;
the actual OS directory chooser remains a user-mediated system surface. The
onboarding page produced no Chromium console errors. The complete public gate
passes 117 tests across 26 files plus formatting, ESLint, every TypeScript
project, the production/PWA build and cache-boundary assertion, deterministic
content checks, and the query benchmark. Adversarial cases additionally cover a
small gzip expanding past the decoded limit, an oversized encoded input,
oversized generated output, unsafe/oversized profile identifiers, control
characters, and storage-boundary revalidation.

### Public import and rendering security pass

- Portable-pack decoding now validates the complete nested normalized domain
  before digest checking or IndexedDB storage. Manifest counts, entities,
  attributes, specific fields, rule statements and children, extensions,
  preserved/rejected nodes, diagnostics, and provenance are all required.
- Packs are limited to 100,000 accepted or rejected records and preserved XML
  nodes to 100 levels of nesting in addition to the independent encoded and
  decoded byte limits. The complete known private corpus remains below both
  record and byte ceilings.
- Hosted HTML carries a same-origin CSP. The reference nginx image applies that
  policy with frame denial, no-sniff, no-referrer, same-origin opener/resource,
  and least-privilege browser-feature headers to health, configuration, asset,
  and application routes. A public test also prevents executable-markup sinks
  from entering the React application source.

Focused adversarial tests reject an incomplete nested rule and a preserved node
beyond the depth ceiling before validation/storage. A production build loaded
under the HTML policy in live Chromium, installed its service worker, reported
offline readiness, rendered content onboarding, and produced no console warning
or error. The rebuilt image ran with a read-only root and bounded temporary
filesystem; application, immutable-asset, runtime-configuration, and health
routes all returned the required security policy while retaining their distinct
cache behavior. The complete public gate passes 123 tests across 27 files. This
checkpoint is a structural and security baseline, not a formal accessibility
certification; D063 removes such a program from the roadmap.

### Structural accessibility and responsive-shell baseline

- Hash-route changes now move focus to the new `main` landmark while preserving
  the browser's ordinary initial focus. The focus helper has missing-landmark and
  successful-handoff tests.
- The 720 px body minimum was removed. At tablet/narrow breakpoints the header,
  navigation, compendium workspace, library/editor forms, sheet columns/cards,
  and fact grids wrap or stack; fixed three-column card rules remain scoped to
  print.
- A palette contract checks every normal-size shell/status/action/power/item
  foreground/background pair at the WCAG AA 4.5:1 threshold. The item-card
  orange was darkened because its prior white-text contrast did not pass.
- The durable checklist distinguishes this low-cost structural baseline from
  M9's lightweight browser/visual-print hardening. D063 later removed the formal
  keyboard/screen-reader/zoom/touch certification matrix.

Live production Chromium found one `h1`, one `main`, no duplicate IDs, and no
unnamed native interactive controls on the top-level empty-state Settings,
Characters, and Compendium routes. Clicking between routes placed focus on the
new `main` with `tabIndex=-1`; the fresh initial load kept body focus and the
updated shell had no forced minimum width or console warnings/errors. The full
public gate passes 127 tests across 29 files. D063 later removed formal
keyboard-only and assistive-technology certification; lightweight browser and
visual-print validation belongs to M9.

### Chromium and Firefox Letter/A4 functional PDF regression gate

- Chromium 152, Firefox 154, geckodriver 0.37, and Poppler are pinned in the
  project-local Nix shell. The public gate starts the production preview and
  ephemeral headless browser profiles, seeds a synthetic schema-2 character,
  and prints the real sheet route through Chromium's debugging protocol and the
  standard Firefox WebDriver print command.
- The fixture contains 18 powers with alternating long/short prose, six item
  cards, features, skills, equipment, and blank hit points. Four variants cover
  Letter/A4 crossed with color/monochrome.
- Each browser/variant combination produces a five-page PDF. Every page—not just
  the first—measures 612 × 792 points for Letter or approximately 595 × 842 for
  A4. Extracted text contains both section headings and the first/last power and
  item, while the mutable hit-point value and application chrome are absent. All
  24 cards report no DOM overflow, and monochrome variants compute white headers
  with black text. Chromium output is tagged; Firefox 154 output is explicitly
  recorded as untagged.
- Firefox ignores the named-page switch when a global Letter page is present.
  The character sheet therefore installs a same-origin global print stylesheet
  for the persisted Letter/A4 choice; named pages remain a progressive
  enhancement. Both engines now honor the selected paper size.

The harness deletes its browser profile and PDFs and uses only public synthetic
data. `scripts/check.sh` includes this real-browser print gate after the
production build. It closes M5's functional Letter/A4 boundary. Safari/device
execution and cross-engine raster inspection are M9 visual-validation work.

### User and recovery documentation

The maintained user guide now covers hosted/PWA and reference-Docker
installation, project-local private pack construction, bounded content and
character import, storage persistence, exact-revision profile migration, both
compatibility export targets, sheet/PDF controls, checksummed backup inspection
and restore, application updates, offline and migration recovery, destructive
actions, and troubleshooting. It also names the current blank-character,
compatibility, legacy-launch, current browser evidence, deferred M9/M10
validation, Firefox tagging, and reserved-runtime-configuration limitations.
This closes the documentation boundary in M5 exit criterion 10; it does not
claim that the later supported-client or accessibility matrices have run.

## M4 delivered

- `rules-engine` parses every rule opcode and attribute found in the 38,339
  entity private corpus: 54,012 statements audit with no unknown opcode,
  attribute, or unexplained required field.
- Fixed-point grants and choices, category expressions, stat modifiers and
  aliases, text updates, field overlays, equipped-item predicates, structured
  prerequisites, provenance, and editable incomplete/illegal states.
- Schema-2 records with an authoritative level-tree build, stable occurrence
  IDs, retained retraining links, base abilities, inventory, text values, and a
  lazy migration from the M3 read-only record.
- Transactional commands with undo/redo for abilities, effective level, level
  frames, choices, retraining, inventory, and text values.
- A desktop/tablet character editor for abilities, advancement, choices,
  materialized nested grants, focused retraining/replacements, inventory
  quantities/equipment, history, and engine diagnostics.
- A private-corpus audit and a supplied-character parity reporter, kept outside
  the distributable public fixtures.
- A renderer-neutral power result model with explicit equipment variants,
  attack/damage components, ordinary weapon and implement math, level-scaled
  hit lines, chosen abilities, enhancement/proficiency, weapon-group and
  implement-category bonuses, primary attacks, and effect-only calculations.
- Legacy alternates/spellbooks participate in ownership and power evaluation;
  serialized grants suppress duplicate fixed-point grants. Equipment projection
  recognizes weapon groups, magic implements, dual-use staves, and mundane holy
  symbols in the forms used by the corpus.
- Psionic parents materialize their augment-version records; heavy-thrown and
  weapon-as-implement calculations, multiple ability modifiers, ongoing damage,
  high-crit/brutal metadata, and recovery effects broaden the power model.
- Observed compound equipment selectors and common published prerequisite prose
  are evaluated, with unknown prose explicitly reported as unverified.
- Full-pack evaluation runs in a dedicated browser worker, preserving a
  responsive editor and one engine-owned calculation boundary.
- A distributable three-character golden matrix spans heroic, paragon, and epic
  play; martial, psionic, and primal sources; dual weapons and implements;
  companions, custom content, advancement, and retraining.

## M4 verification record

On 2026-08-31, the supplied level-8 character converged in one fixed-point
iteration and matched all 72 comparable cached numeric aliases. Its only
remaining legality findings are its explicit house-rule selection and one
custom feat prerequisite the imported content cannot prove. The public suite
also matches all 52 comparable cached attack/damage fields across its power
variants. The bundled nine-character cross-profile diagnostic matrix matches
513/514 numeric aliases and 331/371 cached power fields. The remaining sample
differences are concentrated in historical content revisions, removed internal
definitions, hand-specific calculations, and named native power exceptions.
The public suite passes 91 tests plus formatting, ESLint, all TypeScript
projects, the production/PWA build, deterministic content checks, and the query
benchmark. Live browser verification loaded the 38,339-record profile in the
rules worker, completed evaluation, persisted an edit, and restored it through
undo. See [m4-compatibility-ledger.md](m4-compatibility-ledger.md) for the M4
acceptance boundary and exact M5 blocker inventory.

## M3 delivered

- `character-domain`, `legacy-dnd4e`, and `sheet-model` packages separating the
  versioned durable record, compatibility adapter, and semantic rendering model.
- A SAX-based `.dnd4e` importer that extracts details, final cached stats,
  selections, level count, text strings, inventory, powers, and weapon
  calculations without dropping the source envelope.
- Exact legacy-envelope export and an export/re-import preservation diff. No-edit
  exports keep comments, whitespace, order, unknown attributes/elements, and
  opaque link tokens unchanged.
- IndexedDB schema v2 with character list/get/put, metadata and content-profile
  binding, sheet preferences, duplication, recoverable trash, permanent purge,
  and full native JSON backup/restore.
- An accessible local character library with `.dnd4e` import reports, explicit
  missing-profile state and rebinding, metadata editing, backup/restore, and
  checked legacy export.
- A browser sheet with summary sections, familiar usage-colored power/item
  cards, bound-content enrichment, cached-value warnings, blank hit points,
  Letter/A4 selection, monochrome mode, card inclusion switches, and browser
  print/save-to-PDF entry point.

## M3 verification record

On 2026-08-31:

- formatting, ESLint, all TypeScript projects, 35 unit/integration tests, and the
  production Vite/PWA build passed;
- the supplied private level-8 character imported as Hu Sheng-ming with 8 level
  records, 185 selected rules, 21 powers, 24 carried/equipped loot entries, and
  113 cached stat aliases; exact export/re-import comparison found no differing
  character;
- the live browser exercised file import, IndexedDB persistence, the structured
  import report, library navigation, final ability/defense/skill values, all 45
  power and item cards, and a reload after changing A4 plus blank-HP settings;
- rendered card geometry formed three stable columns and reported zero
  horizontal or vertical overflow for all 45 cards at the tested desktop
  viewport; print CSS uses explicit Letter/A4 page rules, three-column grids,
  and `break-inside: avoid` for sections and cards; and
- the seven-page legacy-generated Letter PDF was rendered and visually inspected
  as the reference for section hierarchy, usage colors, and three-by-three card
  density. The modern sheet intentionally omits legacy ornamental chrome.

The private character and reference PDF remain ignored local evidence. Public
tests use only synthetic XML. See
[character-import-and-sheets.md](character-import-and-sheets.md) for the storage,
compatibility, and known-limitations contract.

## M2 delivered

- A versioned serializable query AST and dependency-free `query-engine` package
  with Unicode tokenization, quoted phrases, relevance, include/exclude facets,
  numeric ranges, stable sorting/paging, self-excluding facet counts, and
  bidirectional stable-ID relationships.
- A dedicated worker that loads the active immutable pack from IndexedDB,
  constructs the index away from React, services typed query/detail requests,
  and is safely terminated on cancellation or profile/page changes.
- Cross-type search and explicit pages for powers, feats, magic items, weapons,
  armor, gear, races, classes, paths, destinies, backgrounds, themes, and
  rituals, plus searchable values for every typed facet.
- Fragment-addressed queries and entity details, browser-local named saved
  searches, accessible include/exclude controls, level ranges, sort controls,
  result/empty/loading/error states, and stable pagination.
- Compact IndexedDB pack storage using verified encoded `.4ecp` bytes with
  transparent reads of older M1 object-form installations.
- A reproducible full-pack benchmark with enforced index, broad-query, and
  representative-query budgets.

## M2 verification record

On 2026-08-31:

- formatting, ESLint, all TypeScript projects, 24 unit/integration tests, the
  production Vite/PWA build, and the synthetic public suite passed;
- every full-corpus benchmark stayed within budget: approximately 4,978 ms
  index construction, 456 ms unfiltered, and 0.4-80 ms representative queries;
- the browser exercised full text, exact fragment restoration, entity-type and
  level filters, source exclusion, named saved-query persistence, stable detail
  URLs, ID-resolved outbound relationships, and worker reconstruction after
  reload against all 38,339 private records;
- the unprivileged production Docker PWA imported and activated the private
  pack; after its server was stopped completely, an offline reload restored the
  application and returned all 38,339 IndexedDB-backed records.

The query contract and budgets are maintained in
[query-engine.md](query-engine.md). The public suite builds and benchmarks only
synthetic content; `pnpm benchmark:query tmp/content/full-local.4ecp` exercises a
private local pack.

## M1 delivered

- A pnpm/TypeScript monorepo and project-local Nix toolchain with pinned lock
  files, formatting, linting, type checking, unit tests, production build, and
  public CI.
- `content-domain`, `legacy-wotc`, and `content-pack` packages with streaming
  `D20Rules` parsing, normalized records, preservation of unknown data,
  diagnostics, total record accounting, deterministic serialization, digest
  validation, summaries, and pack diffs.
- A command-line content tool with `build`, `inspect`, `validate`, and `diff`.
- A typed IndexedDB repository supporting verified install, collision rejection,
  list/get, activate/deactivate, and removal without touching future user data.
- A minimal React/Vite PWA shell with a typed import worker, gzip decoding,
  validation, progress, cancellation, error containment, local persistence,
  pack lifecycle controls, and a deliberately basic record inspector.
- Unprivileged development and production Docker targets with a production
  health check and SPA/offline asset serving.
- Synthetic distributable XML for public tests plus a private-corpus script that
  reproduces CBLoader's ordered merge with the verified reference merger before
  building a pack.

## Verification record

On 2026-08-31 the following passed in the root Nix environment:

- formatting, ESLint, TypeScript checks, 10 unit tests, Vite production build,
  and PWA service-worker generation;
- two independent synthetic builds compared byte-for-byte, followed by pack
  validation and a zero-change semantic diff;
- the reverse-engineering smoke suite, including schemas, sample characters,
  campaign XML, decryption/hash evidence, and merge semantics;
- the supplied full private merged corpus: 38,339 accepted records, zero
  rejected records, 41 explicit missing-source warnings, zero unaccounted raw
  top-level records, and a valid approximately 5.6 MiB compressed pack;
- browser import of both synthetic and full packs, activation, filtering,
  normalized detail rendering, IndexedDB persistence, and no console errors.

The public CI and repository do not require or contain the private corpus. Run
`nix develop --command bash scripts/check.sh` for the public suite. With
the supplied ignored legacy files present, run `nix develop --command
bash scripts/build-private-content.sh` for the ordered full-corpus path. Do not
feed a previously merged/decrypted CBLoader snapshot back through the parts
merger; begin from `combined.dnd40.original.xml` as the script does.

## Deferred by design

- M5 owns the explicitly recorded native exception blockers, regenerated
  `.dnd4e` snapshots, exhaustive cross-browser print goldens, profile adoption,
  and MVP parity closure.
- M5.8 owns desktop/tablet play state, M6 adapts it to phones, and M7 owns
  encrypted relay-linked sessions.
- Visual theming, animation, and fine interaction polish wait for the tighter
  user feedback loop requested for later UI work.

## Theme detail-card checkpoint (2026-09-16)

- Theme-granted powers are listed directly in ascending level order without
  per-level wrapper panes. Each power's one-line header shows its action symbol,
  name, lowercase authored attack/range type, usage and level, followed by the
  disclosure chevron. The whole header is its keyboard-operable expand/collapse
  control, and every card starts expanded.
- Collapsed power cards contain only their header and outer border. Theme
  descriptions initially show their first authored paragraph with accessible
  More…/Less… controls.
- Source is suppressed from ordinary facts and specifics, then shown as subdued
  text at the bottom of candidate, granted, power, and equipment detail cards.

The product owner verified the complete interaction and presentation live.
Focused verification passed 52 tests covering theme descriptions, action icons,
and detail-card structure.

## Historical loadout shop-shortcut checkpoint (2026-09-16; superseded 2026-09-18)

- At this checkpoint, Loadout slots offered shop shortcuts that switched to the
  Shop tab, populated the existing Slot dropdown, reset pagination, and left
  filtering, counts, and paging in the ordinary query path. Ring positions
  shared `Ring`; hand positions used the nearest distinct authored values.
- `Holy Symbol` follows the recovered legacy shop category: magic records
  contribute it from `Magic Item Type`, while the mundane `Gear` record is
  included by the legacy exact-name exception. Holy symbols retain their
  physical `Off-hand` facet too. Ki Focus and Tattoo already use authored
  `Item Slot` values.

The product owner verified those shortcuts, existing-filter integration,
pagination, and Holy Symbol results live at that checkpoint. D053 subsequently
removed the per-slot buttons; the current Loadout leaves shopping to the Shop
tab. All 308 public tests, formatting, lint, TypeScript checks, and whitespace
checks passed at the historical checkpoint.

## Shop text-search submission checkpoint (2026-09-17)

- Shop text entry is held as a draft and reaches the existing catalog query only
  when its accessible form is submitted. Enter and the visible Search button
  both apply the value; submitting an empty value clears the text filter.
- At this checkpoint, submission reset the 200-record page offset. Facets still
  applied immediately, and tab switches plus the then-present loadout slot
  shortcuts retained their existing filtering and pagination behavior. D053
  subsequently removed those shortcuts.

## Retraining dismissal checkpoint (2026-09-16)

- The Retraining pane uses the same icon-only X control before and after a
  target is selected. It cancels an unfinished choice or removes a completed
  retraining while retaining state-specific accessible labels.

The product owner verified both states live.

## Arbitrary-level planning checkpoint (2026-09-16)

- The Current level control offers levels 1–30 and can jump directly to any
  target, creating intervening frames with unresolved choices rather than
  requiring lower levels to be completed first.
- The level rail distinguishes untouched, partially completed, and fully
  completed future levels with accessible labels and gray empty, half-filled,
  and filled markers. Reached levels with unresolved choices use an orange
  half-filled marker; reached complete levels retain the green marker.

The product owner verified direct level changes and every marker state live.
All 311 public tests, formatting, lint, TypeScript checks, and whitespace checks
pass.

## M5.5 Theme tab checkpoint (2026-09-16)

- The level-1 Theme selector is a peer tab immediately after Background instead
  of sharing the Background tab. The existing exact choice, candidate table,
  selection state, detail cards, keyboard tab behavior, and ordering within the
  Theme section are unchanged.
- Build navigation accepts the bookmarkable `theme` section and restores it
  through the same canonical hash path as every other choice tab.
- Overview continues to group Theme under Character, suppress an unselected
  optional Theme the same way as before, and retain its concise timeline label;
  only the Build-tab placement changes.

## M5.5 racial ability bonus placement checkpoint (2026-09-17)

- The exact level-1 `Race Ability Bonus` choice is presented inside the
  point-buy table's `Race` column instead of as a separate selector. Each score
  shows a dash, a fixed racial modifier, or a compact ability-choice button
  when it is one of the selected race's flexible bonus options. Clicking the
  selected button again clears the choice.
- Fixed modifiers follow the selected race's complete authored grant closure,
  including `Race -> Grants -> Race Ability Bonus` chains. Flexible options
  come from the race's authored select rule: its `Category` list when present,
  or every ability-bonus definition when omitted. Presentation therefore stays
  complete even when an imported character's evaluated choice reports only its
  currently selected candidate.
- Race, Racial Trait, and Language choices remain in Race. The table preserves
  immediate optimistic totals for both point-buy edits and flexible racial
  bonus selection while the rules worker catches up.
- This is presentation-only: evaluator ownership, occurrence identity,
  serialization, selection commands, level ordering, existing tab-navigation
  mechanisms, and calculated ability-score values are unchanged.
- The level-1 Race tab omits the redundant outer `Racial Trait` subsection
  heading while retaining the selector's own heading. Race, Language, and all
  other multi-choice subsection headings remain unchanged.

## Authored planning-horizon checkpoint (2026-09-17)

- Future-level browsing still retains intervening empty frames through level
  30, but those frames no longer extend evaluation after the builder is
  reopened. The planning horizon is now the highest of the current level, the
  visible level, and durable authored state such as saved/imported choices,
  user edits, grabbag entries, or alternates. Inventory metadata is excluded:
  an item's acquisition/item level does not represent a character-planning
  level and must not force unrelated future choice evaluation.
- The ignored Alysa fixture imports truthfully at level 8 with eight populated
  frames; the erroneous level-12 progress came from four later persisted empty
  browse-ahead frames being counted as authored plan depth. A public synthetic
  regression preserves all 12 frames while requiring a reopen horizon of 8,
  future browsing at 12, and restoration of horizon 12 when an ability increase
  is saved there.
- Focused verification passed 44 builder UI tests and the web TypeScript check.

## Inventory horizon provenance checkpoint (2026-09-17)

- Inventory entry and nested item-property acquisition levels no longer extend
  the choice-planning horizon. They control equipment availability during an
  evaluation, but are not evidence that the character has authored choices at
  that level.
- A level-8 build carrying level-26 equipment metadata now evaluates choices
  through level 8. Saved level-frame choices, user edits, grabbag selections,
  and alternates continue to extend the horizon normally.
- The temporary foreground/background scheduling workaround was removed; the
  bogus level-26 evaluation is no longer requested.

## Character initial-load performance checkpoint (2026-09-17)

- Candidate-scoped evaluated snapshots persist in a separate 24-entry LRU
  IndexedDB cache. Keys include an explicit rules semantic version, exact pack
  ID/content digest, canonical projected build input, candidate/replacement
  detail scopes, and power-output mode. Input, profile, version, level, or
  projection changes miss safely; malformed entries are deleted, and every
  storage/hash/quota failure falls back to canonical worker evaluation.
- Rules workers now validate the small stored manifest at initialization and
  defer full pack decoding until a cache miss. Concurrent current/planning/
  selected-level misses share one decode. An unchanged repeat open can use the
  persistent result without decoding the corpus a second time in the worker.
- Build requests expand candidates only for the visible level; Character
  details expands its own choice levels; Overview, Equipment, and Diagnostics
  request no presentation-only catalogs. Distinct historical/current Build
  evaluations still expand the visible level required by ability and choice
  controls. Results publish independently as each horizon completes.
- The editor's detail surfaces use content entities and do not consume
  evaluated attack/loadout variants, so editor evaluations use
  `includePowers: false`. Sheet evaluations retain the compatibility-default
  power output while omitting unused choice catalogs. Public evaluator tests
  prove that explicit/default power output is unchanged and that omitting power
  materialization changes no other evaluated field.
- Immutable content-ID indexes are reused by build projections, including
  character-local user-edit overlays without cloning the 38,339-record map.
  Power evaluation also shares one lookup map between loadout and power phases.
- Best-effort `4ecb:*` Performance Timeline entries expose character storage,
  content readiness, projection, worker initialization/content/evaluation,
  round-trip, persistent-versus-worker source, and first-result timings.
- A local 38,339-record Silaqui level-8 scoped benchmark measured approximately
  5.03 s cold / 0.49 s warm without power materialization versus 5.31 s cold /
  0.58 s warm with powers on this host. The no-powers result was about 917 KB
  serialized versus 946 KB. These are development-runner evidence, not browser
  budgets; the larger repeat-open gain comes from bypassing worker decode and
  evaluation on an exact persistent hit.
- Focused verification passes 103 tests covering cache hit/miss/version/profile/
  input behavior, malformed recovery, read/write failure fallback, LRU storage,
  route scoping, independent publication, power compatibility, pack manifests,
  the planning-horizon regression, and the evaluator. Web, browser-storage, and
  rules-engine TypeScript checks plus targeted lint pass. The full 347-test
  suite, workspace typechecks, production/PWA build, and Chromium/Firefox print
  checks also pass. The `scripts/check.sh` wrapper stops at its initial formatting
  gate because the unrelated, otherwise clean `apps/web/src/equipment-ui.test.ts`
  is not Prettier-clean; this checkpoint leaves that pre-existing file untouched.

## Key-ability presentation checkpoint (2026-09-17)

- Every ability-selection treatment now places the assistively labeled key icon
  immediately after the authored ability name. The level-up score remains a
  separate trailing value, and level-1 point-buy rows use the same shared
  name-and-marker presentation.
- The selected class's grammatically formed key-ability sentence now occupies
  the heading area in both the level-1 point-buy pane and later ability-increase
  panes. In point buy it sits above compact **Base**, **Race**, and **Total**
  column labels rather than a verbose explanation of those columns.
- This remains presentation-only: authored key-ability order, score evaluation,
  choice occurrence identity, selection commands, and serialization are
  unchanged.
- Point-buy numeric fields suppress browser-native spinner chrome because the
  pane already supplies explicit minus and plus controls. They remain native
  number inputs with manual entry, keyboard stepping, min/max constraints,
  Enter commit, and Escape rollback. Key markers use the app's muted monochrome
  Lucide outline treatment rather than an accent-colored glyph.
- The level-1 pane no longer repeats a visible **Point buy** title: its hidden
  heading still names the region for assistive technology, while the class
  key-abilities sentence remains left-aligned opposite the point-spend status.
  The ability-name, **Base**, **Race**, and **Total** columns are aligned and
  content-sized as one compact group with moderate fixed spacing. **Race** and
  **Total** headers and values are centered, so fixed and selectable racial
  bonuses share one centerline. Each ability-row border ends after **Total**;
  any spare pane width remains empty outside the row to its right.
  Per-row `Next +1` copy has also been removed. Each explicit minus/plus control
  retains a full accessible name with the ability, destination, and exact
  refund/cost, while its visible tooltip is limited to concise economics such
  as `Refunds 1 point` or `Costs 2 points`. Minimum, maximum, and recoverable
  custom-range states use similarly concise titles. The reset action is visibly
  **Reset** and retains a fuller accessible name.
- Focused key-ability/accessibility coverage passes 68 tests, the full public
  suite passes all 363 tests, and web TypeScript checking plus targeted lint
  pass. The broader workspace typecheck, production/PWA build, Chromium and
  Firefox print checks, deterministic synthetic-pack checks, and query
  benchmark recorded for the underlying checkpoint were not rerun for this UI
  refinement. The `scripts/check.sh` wrapper still stops at its initial gate on
  the pre-existing `apps/web/src/equipment-ui.test.ts` formatting issue recorded
  above; every file changed by this checkpoint is Prettier-clean.

## Class deity-choice parity checkpoint (2026-09-17)

- The evaluator now reproduces the recovered native `ShouldChooseDeity`
  predicate from selected Class and Hybrid Class metadata. A deity is required
  when `_PARSED_CLASS_FEATURE` or `Hybrid Talent Options` contains `Channel
Divinity`, except for the native function's explicit, case-insensitive
  `Warpriest` exclusion.
- In the complete local corpus this covers Cleric, Paladin, Invoker, Avenger,
  Hybrid Cleric, Hybrid Paladin, Hybrid Invoker, and Hybrid Avenger. The rule is
  metadata-driven rather than hard-coded to those eight names, preserving the
  recovered behavior.
- Covered builds reuse the existing level-1 Deity choice below Starting Presets
  in the Class pane. The same occurrence remains editable in Character details;
  Class completion, Next-button gating, unresolved counts, and level-rail state
  treat it as required. Changing to an uncovered class makes the choice optional
  without deleting an existing deity selection.
- The ignored merged corpus distinguishes deity compatibility from identity.
  Cleric says the deity must be compatible with the character alignment and
  Avenger has no exact-alignment rule. Paladin says the alignment must be
  identical to the patron deity's, while Invoker says it must match. The
  `_BaseClass` links carry only the latter two rules to Hybrid Paladin and
  Hybrid Invoker. Therefore the exact synchronization set is Paladin, Invoker,
  Hybrid Paladin, and Hybrid Invoker; Cleric, Avenger, and their hybrids remain
  editable, and Warpriest remains excluded from `ShouldChooseDeity` entirely.
- For that exact set, choosing or changing a deity automatically saves the
  matching Alignment occurrence. Character details disables the Alignment
  control, places a lock icon before the selected alignment, suppresses its
  normal hover affordance, and explains the active class, deity, and alignment.
  Moving to a nonmatching class removes the constraint without deleting the
  saved choice, so the ordinary Alignment control becomes editable again.
- Focused rules-engine and builder tests pass 121 tests, and the full workspace
  TypeScript check passes. Live browser verification with a Paladin confirms
  the Deity table follows Starting Presets, selecting there updates Character
  details, Avandra saves and locks Good with the explanatory note, and changing
  to Fighter hides the Class copy and unlocks Alignment without clearing either
  saved selection.

## M5.7 inline power-value checkpoint (2026-09-28)

- Recovered native behavior confirms that `RulesElementField` passes authored
  prose through a word-based named-ability replacement step. It is not encoded
  as structured substitution tokens in the content. The original formatter
  appends signed values to named modifiers, leaves generic/choice-based
  `ability modifier` text alone, and does not expand half-level expressions.
- The shared sheet model now appends authoritative signed values to unambiguous
  named ability modifiers and to `half your level`, `one-half your level`, and
  `1/2 level` variants. It does not double-annotate existing parentheticals or
  guess among multiple abilities unless the explicit best-ability preference
  described below is enabled. Browser View and print therefore receive the same
  personalized card prose without changing source content or rules math. Build
  option details and powers shown inside Equipment now use that same formatter,
  so in-app detail cards, browser View, and print cannot diverge.
- Hu's legacy PDF confirms `Wisdom modifier (+5)` alongside its separate weapon
  calculation line. Fei Zhu's image-only legacy PDF confirms named modifiers
  such as `Wisdom modifier (+4)`, an unexpanded generic `ability modifier`, and
  the unexpanded `5 + 1/2 level` form that this cleanup intentionally improves.
- Focused sheet-model coverage passes four tests, including named modifiers,
  ambiguous choices, existing annotations, and both textual and fractional
  half-level forms. Package TypeScript checking also passes.

## M5.7 Settings simplification and best-ability checkpoint (2026-09-28)

- Settings now foregrounds Display, Backups & storage, and Game content. The
  ordinary content card reports readiness and recognizable content names,
  accepts portable packs, and provides a short review/use flow. Exact layer
  ordering, digests, collision IDs, raw XML import, directory discovery, pack
  removal, and quota diagnostics remain recoverable under collapsed Advanced
  content management.
- A browser-local, default-on Display preference resolves multi-ability modifier
  and attack phrases to the highest available modifier. Equal modifiers prefer
  the higher underlying score, then the selected class's authored key-ability
  order, then the power's authored order. Missing values leave the prose
  untouched, and disabling the preference retains the authored alternatives.
  The setting feeds the shared formatter used by in-app power detail cards and
  the sheet model, so Build, Equipment, browser View, and print agree without
  altering stored characters or rules calculations.
- Focused power-card, Settings contract, and sheet-model tests pass 51 tests.
  Web and sheet-model TypeScript checks pass. The full 550-test suite, workspace
  typechecks, targeted lint, production/PWA build, and Chromium/Firefox
  Letter/A4 color/monochrome print matrix also pass. A live narrow-width browser
  pass confirms the three primary cards, default checked preference,
  persistence after toggling/reload, and collapsed Advanced content management.

## M5.7 interactive weapon-variant checkpoint (2026-09-29)

- Evaluated power variants now retain their authoritative weapon-damage die,
  equipped state, main/off-hand role, and existing paired-weapon identity. The
  rules engine continues to retain every compatible owned variant rather than
  filtering calculations to the currently equipped weapon.
- In-app power details and browser View default to the equipped main hand, then
  another equipped variant, then the first compatible inventory option. A
  selector updates the displayed attack, damage, and optional `[W]` expansion;
  a collapsed comparison table keeps every compatible weapon visible and
  selectable without changing the character's equipment.
- Two default-on Display preferences independently control compact interactive
  ability values and selected-weapon dice expansion. Compact values use native
  tooltip markup such as an underlined `+4` titled `Charisma modifier`. Neither
  abbreviation is used in print.
- The evaluated sheet model now represents one power card with attached weapon
  variants instead of duplicating the full card per weapon. Print retains full
  ability phrases and authored `[W]` text, then lists concise attack/damage
  lines for every compatible owned variant. Each line contains the weapon name,
  total attack bonus, and damage expression only; equipment-state labels and
  the repeated defense are omitted. The equipped-first default remains the
  compact header calculation while inventory alternatives remain visible near
  the bottom of the card body. Phase-specific multiattack damage remains a
  model limitation: attacks are structured per phase, but damage is currently
  stored once per weapon variant.
- Focused rules-engine, sheet-model, and web coverage passes 99 tests. The full
  554-test suite, workspace TypeScript checks, lint, production/PWA build, and
  Chromium/Firefox Letter/A4 color/monochrome print matrix pass with all 24
  synthetic cards present and unclipped. Live validation against an imported
  character confirms equipped-first ordering, inventory comparisons, selection
  without equipment mutation, `1d12 + 5` and `1d4 + 5` prose expansion, compact
  Dexterity tooltips, and the balanced operator spacing required for forms such
  as `2[W] + 4`.
- A follow-up Build review against Ingi first exposed that candidate powers were
  not evaluated, but live product review established that weapon-specific
  calculations made selection dialogs harder to scan. Build power details now
  intentionally keep authored formulas and abbreviate ability names (`STR`,
  `DEX`, and so on). Attack and complete Hit clauses use the same aligned rule
  rows as Requirement, Effect, and other fields rather than introducing a
  second colored card section. Damage remains beside every associated hit
  effect, including conditions and movement. Compact numbered labels such as
  `TARGET 1`, `ATTACK 1`, `TARGET 2`, and `ATTACK 2` distinguish multiattack
  phases without adding vertical divider rows. Each Attack shares one aligned
  visual group with its adjacent Hit rows and following Effect rows, so their
  descriptions start on the same horizontal line and no divider breaks a single
  combat sequence. A before-attack Effect remains a separate unconditional
  setup row above that group. Requirements and Triggers lead;
  otherwise Target, Effect, Attack, Hit, and bridging Effect clauses retain
  authored order, which preserves explicit before/after-attack timing. Weapon
  selection and calculated variants remain available in Equipment and browser
  View, where they support using the finished character. The Source divider now
  spans the same full card width as the preceding rule dividers. Focused
  coverage includes complete Hit prose, explicit before-attack Effect ordering,
  phase transitions, and compact numbered labels. Clearly damage-only Hit rows
  display as `DAMAGE` with the redundant word “damage” removed from their
  formula; conditions, movement, ongoing damage, and other riders retain the
  complete `HIT` label and prose. The full 558-test suite and all public checks
  pass. Internal descriptor, rule, and Source separators use a lower-contrast
  divider than the card outline so row structure does not compete with the card
  boundary. Undivided Attack, Hit/Damage, and associated Effect rows use half
  the normal inter-row spacing while preserving the group's outer padding.

## M5.7 sticky builder-table headers (2026-09-29)

- Builder candidate tables keep their column headings pinned to the top of the
  table's own scrolling viewport, including powers, feats, classes, races,
  backgrounds, themes, deities, and other shared choice lists. Horizontal
  scrolling remains unchanged. Power and feat subcategory rows form a second
  sticky tier beneath the column headings; the current category remains named
  and collapsible until the next category replaces it.
