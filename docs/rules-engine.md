# Rules engine and authoritative build

## Boundary

`character-domain` owns the durable build tree and commands. `rules-engine`
accepts that projected build plus an immutable content pack and returns a pure
evaluated snapshot. React dispatches commands and renders results; it contains
no competing character formulas. The imported legacy snapshot is comparison
evidence, not an input to modern calculations.

The evaluator deliberately preserves invalid and incomplete states. Each
evaluated choice lists its structural candidates and current selection, while
diagnostics explain missing choices, unresolved definitions, prerequisites,
house rules, and nonconvergence. This lets users repair old, custom, or partially
built characters instead of preventing them from opening.

Choice availability does not collapse the legacy engine's different ownership
relations. Every candidate reports `sourceEntitled` (campaign/source access),
`rulesLegal` (the native-style legality bit), `activeDefinition` plus the active
occurrence IDs (global membership), and the provider occurrence IDs that own
those active occurrences. `eligible` remains the compatibility conjunction of
source entitlement and rules legality. With no entitlement list configured all
content is source-entitled; a configured list includes Core implicitly and
recursively honors `_RequiresID`. Source-unentitled imported selections remain
recoverable and diagnostic, but the ordinary choose command does not turn them
into house rules. Rules-illegal same-category candidates remain revealable and
selectable through the explicit unavailable/house-rule workflow.

Source entitlement and campaign restriction are the permission reasons
(`PERMISSION_REASONS`). An owned definition failing one gets its own
occurrence diagnostic (`occurrence.source-unentitled`, an error;
`occurrence.campaign-restricted`, a warning), and that diagnostic speaks for
it: a selected pick's `choice.ineligible` considers, and names, only its
other (rules) reasons, so a pick ineligible only by permission raises just
the occurrence diagnostic. `builder-diagnostics.ts` drops the same reasons
from its selected-ineligible issues.

Campaign restrictions (D116) are the other half of that access policy.
`EvaluationInput.restrictedDefinitionIds` lists the definition IDs a
campaign does not use (matched case-insensitively; undefined or empty
restricts nothing); the engine only receives the IDs and knows nothing of
campaign documents. A restricted candidate gets reason `campaign-restricted`
and `sourceEntitled: false` (its `rulesLegal` is unaffected) at every
entitlement site: ordinary choices, rule defaults, replacement and
retraining options, and the archery-mastery replacement. Restricted records
stay in the rules index, so prerequisite and worship names still resolve
them: "must worship Moradin" is met through a campaign deity's CountsAsDeity
while Moradin itself is restricted. Items are restricted the same way (owner,
2026-11-06): a `select` of an item type marks a restricted item like any
candidate. An owned restricted occurrence stays active and gets the warning
`occurrence.campaign-restricted`; a held holding (equipped or not) whose
item or enchantment is restricted gets `item.campaign-restricted` instead,
targeted at the holding's `<entry>:definition:<index>` occurrence ID like
`item.requirement-unmet`. Either makes `legal` false. "Show all" lists in
the builder show restricted options but they stay unselectable
(`sourceEntitled: false`); Shop catalog filtering is the web's. The input is threaded into the nested prerequisite snapshots
(and their cache key) like `sourceEntitlements`;
`previewProfileMigration` takes `sourceRestrictedDefinitionIds` and
`targetRestrictedDefinitionIds` so each side evaluates under its own
campaign, and the target's also reach `evaluateRitualChoiceFills`
(`fillRitualChoicesFromKnown` takes them as an optional third argument).
The preview's `restrictedSelections` names the restricted picks and holdings
the target reports that the source did not (the update dialog's "Not used in
<campaign>" list).
The web's rules worker supplies the IDs from the loaded pack's
`campaign.restrictedIds` for every evaluation, library summary, ritual fill
and each preview side (from that side's own pack); the main-thread
evaluation cache keys on pack ID and digest, which covers the pack's
`campaign`.

## Recovered rule language

Content statements are parsed into a typed IR for `select`, `grant`, `modify`,
`statadd`, `statset`, `textstring`, `suggest`, `replace`, and `remove`. The
expression layer handles boolean category and requirement expressions, dynamic
class categories, level-qualified powers, equipment predicates, aliases, and
the recovered named exception hooks.

Evaluation proceeds as follows:

1. Resolve active build occurrences and equipped definitions for the effective
   level.
2. Iterate automatic grants to a fixed point with stable synthetic identities.
3. Materialize choice/replacement slots and evaluate structural constraints.
4. Apply stat operations, typed stacking, aliases, text values, and overlays.
5. Evaluate every candidate's internalized `Prereqs` expression against the
   projected character at that choice's acquisition level, then recheck selected
   elements at that same historical boundary and emit
   recoverable legality diagnostics.
6. Return values with provenance, completeness, legality, and diagnostics.

A `modify` changes one field of a record as native `ProcessModify` does: a
`list-addition` (skipped when the field already contains it, native
`ListContains`), else a `die-increase`, else the `value` (item-fields.ts
`modifiedFieldValue`, used for item and power fields alike). `name="this"`
without conditions or `type` is native `ParseOneRule`'s load-time rewrite of
the record itself, so the content-pack import applies it
(legacy-wotc `self-modify.ts`; a value the authored list already contains
keeps the list, a D105 difference for Faervian); with `requires`/`wearing` it
modifies the providing record at evaluation time.

Typed stacking follows native `CalculateStatValue`/`AddStatValue`
(D103): a stat's statadds apply in order against one cap per bonus type (a
higher bonus replaces a lower one, a lower penalty a higher one, a bonus
overrides a penalty, and a typed literal `0` zeroes its type for good). A
linked stat (`+X`, `-X`, `ABILITYMOD(X)`, a bare stat name) is evaluated
against the parent stat's caps, so typed bonuses reached through links
never stack with the parent's or with each other (two untyped AC links to
Swordmage Warding add it once); the link's result is then added under the
link's own type. Applied contributions sum to the total: an untyped `+`
link is credited with what its pieces actually added. Types compare
case-insensitively, and `type=""` is a type of its own (native interns the
empty string), so two `type=""` statadds on one stat keep one maximum.
Statadds apply in occurrence order, which follows native `UpdateInternal`
where order can matter: element rules first, inventory statadds last.

A statadd applies only while its `requires`, `wearing`, `not-wearing` and
`statmin` hold (native `StatAddApplies`; `statmin="Dexterity 13"` splits at
the last space and fails while that stat is below the number). Zero- and
non-zero-gated statadds (`zero="true"`, `non-zero="true"`, nearly all
resistances) are kept out of the sum, valued untyped and uncapped, and once
the top-level sum is known the stat adds all its non-zero-gated ones if the
sum is non-zero, else all its zero-gated ones (native `CalculateStatValue`
~36266, D104); a linked stat's gated statadds are dropped. An untyped
literal `value="0"` sets the stat to 0 and ends it (Armor Specialization
(Chainmail)'s Armor Penalty). `MINONEMOD(X)` and `HALFMOD(X)` link X's
ability modifier at least 1 or halved, as `ABILITYMOD(X)` links it whole.
A `[Name]` in a statadd or textstring name is replaced by the element the
character's select named Name chose, or "no selection" (native
`BracketSubstitute`): Signature Spell (Archspell)'s
`[Signature Spell]:attack` becomes the chosen daily's `<name>:attack`.

After every element's rules, `psionics.ts` runs native `Psionics`: each
owned unlocked augmentable power (`_AugmentVersions`, no
`_SuppressAugments`, not picked by a Racial Trait such as Dilettante) of a
Class whose Power Usage is At-Will and Power Type attack adds 2/4/6 (by its
Level) to the untyped "Hybrid Power Points" literal, which the hybrid
power-point records and Psionic Dabbler link into Power Points; locked
records lose "Augmentable, " from their Keywords. Psionic Conventionalist
then takes 2/4/6 Power Points by the Level of the at-will it swapped out.
Psionic Dabbler's swapped-in at-will counts by its record's own At-Will
usage, although the feat's `modify` makes it Encounter (D105, PHB3 p195:
the feat grants the points; native counts 0). A power locked by its Racial
Trait also gets a `_SuppressAugments` overlay, and power rows list only
version 0 of any locked augmentable power, as native `CharPowerAugmentCount`
does for the sheet's cards.

A select's `number` may also be a count formula (D121, a modern extension
for campaign content; the legacy builder reads only an integer):
`ABILITYMOD(X)`, `MINONEMOD(X)` or `HALFMOD(X)` of an ability (full name
or `str`/`con`/`dex`/`int`/`wis`/`cha`) at the choice's level, optionally
wrapped in `GAIN(…)`: how far that value exceeds its highest at any earlier
level (0 before level 1), never below 0. Pathfinder's bonus languages are
`GAIN(MINONEMOD(Intelligence))` on every level record. Abilities are known
only after the choices, so the topology pass assumes as many slots as the
saved picks fill, the formula's slots are listed once the stats (and earlier
levels' prerequisite scopes) give the count, and `evaluateCharacter` runs
once more only when the count keeps or drops a different saved pick (or a
default); a pick past the count is kept but inactive until the count
returns. `build-projection` gives such a select 10 positional slots for
legacy import.

A select whose category names records only by ID (`ID_A` or `ID_A|ID_B`: no
`$$` prefix, no negation, one group, every term an existing record) fixes
its candidates whatever the character holds (`RulesIndex.fixedSelectCandidates`,
cached per content). When those records, the provider aside, are exactly
`number`, the choice is `onlyOption`. A required one (not `optional`, no
`default`, `grant`, `existing`, `Prepare`, `spellbook` or count formula, all
candidates entitled) is filled at evaluation like a rule default, unsaved
(`<provider>:only:<ordinal>:<index>`); a saved pick in its slot, even an
off-category house rule, wins. Native builders leave it open (D129). An
optional one stays open: the Build tab shows it as one "Take" line. In the
2026-11-22 pack the fill reaches Sentinel's Wolf and Bear Companion and the
Renegade Red Wizard Apprentice/Expert picks, and the `onlyOption` line Bard
and Skald Signs of Influence, Beastwalker Circle's level-5 and level-9
druid dailies and Assassin's Strike (Hybrid)'s level-7 upgrade; no sample
save changes.

`pnpm audit:selectors` (private corpus) records, through the opt-in
condition trace (`condition-trace.ts`), whether every `wearing`/
`not-wearing` operand, `requires` expression, zero/non-zero/`statmin`
gate, statlink and select category in the pack is ever true and ever
false on the sample characters and on generated equipment probes; a
condition that is never true is reported, not silently ignored.

The full local corpus contains 54,012 statements across 38,339 entities. The
audit recognizes every observed opcode and attribute with no unexplained
required field. Public tests use synthetic content; private files remain ignored.

The recovered proficiency grammar includes `Can use the X implement`. The
prerequisite internalizer resolves that form to the concrete `Proficiency`
definition named `Implement Proficiency (X)` and emits an element prerequisite,
so ownership satisfies it while a known but unowned proficiency fails normally.
This also preserves corpus spellings such as `Ki focuses`: case-insensitive exact
definition resolution maps all nine observed implement names across 41 records
to one existing proficiency definition each. The original executable `Prereqs`
text remains authoritative; parallel `print-prereqs` display prose is not used
as an evaluator substitute.

## Authoritative character history

`CharacterBuild` stores effective level, one nested root per acquired level,
typed per-level native user edits, grabbag occurrences, inventory, alternates,
base abilities, and text strings.
Every occurrence has a character-local ID, definition identity, acquisition
level, legality marker, children, and optional replacement link. Imported trees
are mapped against all provider slots even when those slots activate only at a
later level, so future grants do not activate prematurely. Legacy inventory rows
are level-history deltas; evaluation sums them into a current owned/equipped
projection before activating item rules or constructing power loadouts.

Native `UserEdit` containers are parsed and re-emitted as a generated provider
plus recursive typed rule statements. Projection synthesizes stable
character-local content entities and passes them alongside `EvaluationInput`,
so the evaluator executes their rules through the same index and fixed-point
phases as profile content. They are intrinsically source-entitled, affect
regenerated sheet caches, and never become shared pack records.

Commands cover choosing/removing/replacing/retraining occurrences, adding and
removing level frames, effective level and ability changes, alternate-slot
spellbook choices, inventory, and text.
`CharacterTransaction` provides session undo/redo without mutating persisted
objects. Persistence remains explicit at the application boundary.

Legacy `<alternate>` entries are not generic bonus ownership when their provider
and `SelectName` resolve. Projection matches the provider definition, finds the
select rule whose `spellbook` attribute names that slot, and emits the alternate
as that choice's selected occurrence at the rule's effective level. This mirrors
the recovered native `ParseAlternate` → `FindProvider` path while leaving the
durable alternate envelope intact for exact export. Unresolvable envelopes
remain grabbag occurrences so malformed or custom evidence stays recoverable.

Duplicate-choice cleanup is evaluated at the choice's own effective level, as
the native `CheckPrevious` → `AlreadyHas` path does. An occurrence acquired at a
later level therefore cannot retroactively empty an earlier slot. This matters
for `existing="true"` features such as Adroit Explorer's Ambitious Effort: the
later feature preserves a second occurrence of an already-known encounter power
so its `_ADDITIONAL_USES` modification can apply, while the original level-3 or
level-7 power remains the resolved source choice. Active-definition membership
still collapses by definition; occurrence topology does not.

Prerequisites follow the same acquisition-level boundary. A choice at level X
sees the character projected through level X, including ability increases,
training, and other features acquired at X, but never receives credit for a
selection acquired at X+1 or later. Consequently a level-4 Dexterity increase
can satisfy a level-4 feat's Dexterity prerequisite, while a level-8 increase
cannot retroactively legalize that feat. Both candidate availability and saved
selection diagnostics use this boundary. The evaluator caches bounded
context-only snapshots by immutable profile and exact build prefix, so edits at
later levels reuse unaffected earlier prerequisite contexts.

Items are the exception to that boundary (D106). Inventory is one current
state (D097), and a lost prerequisite disables a feat, so what the character's
items grant now counts toward every level's picks. An earlier level's snapshot
(`earlierLevelPrerequisiteInput` in `evaluator.ts`) is evaluated without
inventory, without item-owned choice occurrences, and with only the text
strings the nested pass reads (the `select default="[KEY]"` keys, collected
from the content, and `PowersAsClass`); its cache key is that reduced input.
The scope then adds the current evaluation's item-derived occurrences
(holdings, unlocked set benefits and everything beneath them, such as Born of
Shadow from Liquid Shadow or a primordial shard's Elemental Origin) to its
owned definitions and dynamic categories. Equipment, loadout, wallet and other
text edits therefore never invalidate an earlier snapshot. Item ability-score
bonuses no longer reach earlier-level ability prerequisites; no stock item
adds an ability score. A current-level scope (a retrain's exclusions at the
character's level) keeps the full input with inventory. An item's own choices
(a Book of Undeniable Fire power, a Gem of Colloquy language) are checked
against the current level, as legacy `ExecuteLoot` runs at `LatestLevel()`,
not at the holding's projected level 1.

Replacement gain candidates follow the replacement rule's mode. In particular,
`powerswap` supplies the gain category used by the native
`UpdateReplacement` path; it is not validated against the displaced power's
older select category. The prior select remains satisfied through the linked
replacement chain, while legality is decided by the active replacement slot.
Ordinary retraining continues to inherit its source select until its distinct
mode rules are implemented from equivalent evidence.

`power-replace="GAIN:LOSE"` is its own mode (native `PowerReplaceCategory`,
`ChoiceMatch`, `BuildReplaceList`, `CheckReplaceElem`). GAIN names the one
Power gained: an exact, case-insensitive name, an ID, or "Name Power". LOSE is
an ordinary category string that an owned power must match to be lost. There
is no class restriction unless LOSE names one. A bare level `N` means level N
or lower, and `N+` means N or higher. The power may be held at the swap's own
level, but not if another multiclass or power-replace swap gained it. The gain
belongs to the swap's provider; it does not take over the lost power's slot.
If GAIN names no power, the swap offers nothing. A GAIN starting with `$`
(Secrets of Belial's `$$NOT_CLASS`) is a choice instead: any power matching
`GAIN,LOSE` at the lost power's level or lower. Native skips its
granted-element block for a power-replace (`CheckReplaceElem` ~16821 tests the
rule's power-replace string), so a granted power can be lost as well as a
chosen one, saved or generated (Skald Training's Majestic Word, a tiefling's
Infernal Wrath for Warlock's Wrath, a binder's pact power). The hybrid
`CheckHybridPower` limit applies (`hybrid-powers.ts`, D109). A named GAIN's
own prerequisite is not checked: the feat gives the power (Skald's Aura's
"Skald" prerequisite limits picking it as a class power; D105).

A power-replace whose GAIN and LOSE each name one power swaps on its own
(`autoPowerReplacement` in `evaluator.ts`). Native `UpdateReplacement`
(~16994-17015) targets the power LOSE names when the slot has no target and
that power is in its list, and `PowerReplaceCategory` then Chooses the named
GAIN (Choose checks only source ownership). The swap is generated, never
stored: it is the slot's `selectedOccurrenceId`
(`<provider>:power-replace:<ordinal>`), displaces its target like a saved
pick, and appears in `replacedSelections` when a later swap trades it away. A
saved pick in the slot wins. A LOSE that is a category (`utility,6+`) or a
GAIN starting with `$` stays the player's choice. The binder's pact powers
chain this way: level 13 trades the level-1 pact power, level 27 the level-13
one. Native would refuse that second step (no replacement may lose a swap's
gain, ~16765); Heroes of Shadow says the level-27 power replaces the one
gained at 13th level, so the automatic swap may take it (D105).
`CheckHybridPower` (~16838) also builds the list the automatic swap targets
from, so a hybrid never automatically gives up its class's only power of
that Power Type and Power Usage. The check reads what the character holds at
the swap's level without the swap's own gain (native builds the list before
choosing it) and the records' own fields, since `modify` overlays are
collected later. With no swap the list is empty, and native (~16217) calls
an empty replacement complete, so nothing is flagged.
`audit:saved-selections` reports a saved power an automatic swap gave up as
`replaced` and its gain as an `automatic-swap` extra.

A `multiclass` swap (native `ChoiceMatch`, `CheckReplaceElem`) can lose only a
power matching `$$CLASS,<multiclass>,<character level>`. That is a power of
the character's class, of the swap's category ("Daily", "encounter|
Augmentable At-Will"), at the character's level or lower. Chosen powers
qualify, including rule defaults the build never stored (Eldritch Blast from
its class feature's select). A granted power (native `CharElement[15]` 0,
`-Module-.cs` ~16821-16832) qualifies only when the swap's category starts
with exactly "At-Will" (Paragon Multiclassing) and the power's `Display`,
read through `modify` overlays, contains "attack": a warlock's pact at-will
such as Fey Pact's Eyebite, never a granted utility. PHB p. 209 agrees
("replace one of your at-will powers").

Retrainings and power swaps never lose granted powers, but they do lose a
rule default the build never stored (native: a default is a choice's pick,
`CharElement[15]` set), with its select as the gain, as multiclass swaps do.
(Native choice `[24]` is the select's `existing` flag, not retraining; the
retrain flag is the rule's `+1704`.) For every replacement mode native
`CheckReplaceElem` also refuses two targets, which stay listed only as a
slot's saved target with `targetReasons`: a power a multiclass or
power-replace swap gained (~16765, `swap-gained`; a retraining's own gain
stays retrainable), and a feat held under a class feature (~16769,
`class-feature-feat`: Bardic Training's or Ritual Casting's Ritual Caster;
PHB p. 28 retrains feats, powers and skills, never class features).

A `select existing="true"` with `Prepare="X"` follows the same list
(native `BuildReplaceList` ~16872, `CheckReplaceElem` ~16748; Prepare is
rule `+1732`, a select-only attribute, so it never applies to a `replace`).
It offers only powers a select with the same Prepare picked
(`prepare-source`: a grant or another pick never qualifies). It also never
offers a power of the Level of one another `existing` select with the same
Prepare and Category already took (`prepare-level`: one prepared power per
level). Candidates either rule excludes are left out, except a saved pick,
which stays listed, ineligible, with `choice.ineligible`
(`preparedPickReasons` in `evaluator.ts`). No shipped or CBLoader record
combines Prepare with `existing`; the wizard's spellbook selects
(Expanded Spellbook) use `spellbook`. So this follows the recovered code
alone.

A power swap (`powerswap`) may give up an at-will power only when it is an
unlocked augmentable power (native `CheckReplaceElem` ~16792-16806). The
at-will test is the target's Category: an element named "At-Will"
(`ID_INTERNAL_CATEGORY_AT-WILL`), not its Power Usage. Unlocked is native
`IsUnlockedAugmentablePower` (D20Workspace.cs ~1625, `psionics.ts`
`unlockedAugmentablePowerTest`): the power has `_AugmentVersions`, no
`_SuppressAugments` through `modify` overlays (Disciplined Talent), and was
not chosen by a Racial Trait (Dilettante). The check runs after every
`modify` has run. A swap whose category carries `$$CLASS_OR_MULTICLASS`
skips it. That is native rule +1700, byte 528 of the CategoryMatch at +1172,
which `CategoryMatch::FromString` (~30855) sets for that prefix
(`nativeCategoryFlags` in `expressions.ts`). Only SecondNotFirstPsionic's
Paragon Multiclassing swap carries it. The rules affected are Augment
Powers' at-will swaps at 7–27 (PHB3: "Both powers must be augmentable and
from this class"), Hybrid Encounter Power's level-3 swap and Psionic
Augmentation (Hybrid)'s `encounter|Augmentable At-Will` swaps. A locked
target is left out of the list. A saved one stays listed with
`augment-locked` and raises `choice.ineligible`. Native tests only the lost
power, so the gain list is not checked for augmentability. Every psionic
class at-will in the pack is augmentable, so the gain list needs no check.

The gain of every multiclass swap is native `UpdateReplacement`'s (~17020):
the swap's own category with the `$$MULTICLASS` flag plus the lost power's
Level, `$$MULTICLASS,<multiclass>,<lost Level>`, checked against the swap's
provider. It never reuses the lost power's slot, which offered Eldritch
Blast's slot only Eldritch Blast and a class slot the character's own class
powers (GeranHulmaster's Novice Power listed swordmage encounters). The
multiclass set is every CountsAsClass, plus Spellscarred when the character
has Student of the Plague (native CategoryOpt setup ~30584).

A swapped-away grant or rule default stays given up: the grant pass does not
grant it again, under its saved or generated ID. When the builder makes a
swap whose target exists only in the evaluation (`commandForEvaluatedChoice`),
it first stores the target beneath its saved ancestor, as legacy saves hold
granted elements, so the `replaces` link names a stored occurrence and
survives `.dnd4e` export and re-import.

A target a swap may not give up is left out, unless it is the slot's saved
target. That one stays listed with `targetReasons` (`category`,
`hybrid-class-target` for `CheckHybridPower`, `swap-gained` or
`class-feature-feat`). Its entry in the choice's candidates is ineligible, and the swap raises `choice.ineligible`, as a gain
forbidden by `DisallowClass` does.

A power's level for category matching is its Level field, or else, when the
record has no Level field at all, the bare number in its `<Category>`, which is
where native reads it. An empty Level field stays level 0, as before. Two power
records have only the category number: Power Strike and Backstab. They become
choosable in a regular class encounter slot once their prerequisite feat is
owned (Powerful Strike, Thief's Backstab). This is how the legacy builder
offers them. Where the two values disagree (four records), the Level field
wins. A category level `N-N` is the exact level N (native reads only the first
number). A power carrying a `_ThemePower` field also matches it at any level up
to N. No shipped category uses that form.

Theme powers (`_ThemePower`) follow native ThemePowerRestriction. Some Power
selects carry exactly the `$$CLASS` prefix (not `$$CLASS_OR_MULTICLASS`) and a
category naming neither utility nor at-will: the Level records' encounter and
daily slots and similar class features. In such a select, a theme power is
offered only when the character already holds, at that choice's level, another
power matching the select's category whose `Class` field names one of its
classes. The candidate reason is `theme-power`. So a theme power can replace a
class encounter or daily power, but never the only one of its kind.

Prerequisite name lookup follows native InternalizeElement. Its walk of
same-named records skips three kinds of record: `Grants` records,
`CountsAsRace` records unless the prerequisite belongs to a Feat, and a
`Background` named "assassin". So the Assassin background never meets a bare
`Assassin` clause. One modern correction (D119): when the walk finds a Race
or CountsAsRace, a same-named Language does not meet the clause (stock
"Thri-kreen" and "Goblin" mean the race), and a Background Association
never meets a name another record answers. Two lookups bypass that walk: a record named by its internal
ID, and one named as `<name> <type>` (for example `!Dwarf CountsAsRace`).
When the walk finds nothing, native SpecialCase follows: a bare `Shifter`
clause (feats, paragon paths, backgrounds, themes) is Razorclaw Shifter or
Longtooth Shifter, each looked up the same way (`legacyClause`). Before
SpecialCase, a clause that is still a name or `<name> <type>` token of some
record of the profile (`Warpriest Paragon Path` where only the Warpriest class
exists, a name only skipped records carry) becomes an element on that token,
met when the character owns a record with that token. The internalized tree
therefore depends only on the profile, the owning record and the text: it is
cached by profile array identity, then owner record identity (its type steers
the walk), then text, and is shared by every caller and character
(`prerequisiteIrCache`); ownership is read only when the tree is evaluated.

Native CreateElementPrereq (ConnectAlternate) also accepts an alternate for
a class, class feature or race requirement: the same-named CountsAsClass,
CountsAsFeature or CountsAsRace record (`COUNTS_AS_ALTERNATES`). 4ecb adds
two modern entries (D116): a Deity requirement's CountsAsDeity and a
Language requirement's CountsAsLanguage ("fluent in Supernal", "Primordial
language"). 4ecb also adds stand-ins: when a typed requirement's name
resolves to no record of its type (the `fluent in` prefix, a `<name> <type>`
token, an inherited prefix type), that type's same-named counts-as records
become the requirement (`countsAsStandIns`). So a campaign that renames
Supernal to "Celestial" and has Celestial grant a CountsAsLanguage
"Supernal" keeps "fluent in Supernal" verifiable and met, "met through
Celestial". The stand-ins come last, after the type's article-stripped and
"<name> (<variant>)" readings, and change no stock prerequisite tree (the
full and stock packs internalize identically). The `worship`
clause ("must worship Moradin") reads the same table, so it is met by an
owned Deity or CountsAsDeity of that name. A deity grants the CountsAsDeity
to count as another: the Forgotten Realms duplicates count as their base
deity (`content/corrections/9H-deity-equivalents.part`), and a campaign
deity can count as a stock one. Negated requirements take no alternate. A
CountsAsDeity brings no domains or alignment, so domain requirements and
the deity-alignment issue read only the Deity record. The old builder
ignores the type.

A record's aliases (`ContentEntity.aliases`, "also known as", D116
amendment) are its own names, not alternates: a campaign that renames the
Deva "Aasimar" keeps "Deva" as an alias, and "Deva", "Deva race" and
"Race Deva" still resolve to that record, for every owner (the name walk's
CountsAsRace exclusion is about the record's type, so it never touches an
alias). Every lookup reads names through content-domain `entityNames`
(name, then aliases), in one place each: the prerequisite name index
(`definitionIndex`, cached by profile array identity, which also feeds
`resolveDefinitions`, the connector-name spans, the counts-as alternates
and stand-ins and the "<name> (<variant>)" reading), the owned and
definition tokens (`entityTokens`: ID, each name, "<name> <type>",
"<type> <name>"), the Domain-by-name map, and the evaluation-time name
clauses (`namedAs`: training, class source, class, `worship`, domains,
proficiency). So "fluent in Supernal" is met by a Language named Celestial
aliased Supernal without any CountsAsLanguage, and "Primordial language"
lists both a restricted stock Primordial and an elemental tongue aliased
Primordial. The evaluator's `RulesIndex` does the same for grants,
selections and category values by name (`find`, `categoryValues`); a
record that has the name itself wins over another's alias. Stock content
has no aliases, so stock trees are unchanged (the full and stock packs
internalize byte-identically, 2026-11-06). The stored-IR stamp below hashes
a record's aliases with its ID only when it has some, so a set whose
aliases differ internalizes afresh.

Displayed prerequisite lines name a renamed record by its current name
(`prerequisite-display.ts`, D116 aliases amendment): "Prerequisite:
Fetchling", not "Shadar-kai", while descriptions and other prose stay as
written. The displayed line (`displayPrerequisites`: usually the authored
print line, which drops "; Paragon Tier" or rewords a clause in about 15%
of records) keeps its wording; only an old name that the internalized rule
text resolves to the renamed record is swapped. `prerequisiteReferences`
lists the tree's clauses with the records each resolves to (an element's
IDs; for a name clause, the records of the type it is evaluated against
that have the name). An occurrence of an alias in the line is swapped for
its record's current name when a clause naming it resolves to the record
carrying that alias, inside whatever clause names it ("fluent in
Supernal", "Primordial language", "warforged race", "Supernal background
association"); aliases match as whole words (letters, digits, apostrophes
and hyphens continue a word, so "Half-Giant" never names Giant), longest
first, so a renamed "Deva Heritage" wins over a renamed "Deva". A clause
resolving to other records ("Emergent Primordial", "Warforged
Juggernaut") masks its text in the line; a resolved record that still has
the name itself (a kept stock Primordial beside a tongue also known as
Primordial; counts-as alternates excepted, which keep stock names) keeps
it. When the line has more unmasked occurrences of a name than clauses
resolving it, or they resolve to different current names, none of that
name's occurrences change and a `PrerequisiteRenameDiagnostic` records
it; an old name in a clause the rule text does not resolve counts as an
unresolved occurrence, so it stays and is reported. Case follows the
occurrence: the books lower-case race names in running text ("11th level,
shadar-kai, avenger class", "Any race except warforged"), so an
all-lower-case occurrence gets the lower-cased name, an all-capitals one
the capitalized name, and anything else the name as the record spells it
with the occurrence's leading capital. `prerequisiteDisplayLines` builds
every changed line and the diagnostics once per content set
(`contentCache`), in the rules worker where the composed profile's
prerequisites are internalized (composition drops stored IR, so a campaign
profile internalizes there; on the Pathfinder profile the first build
takes about 0.3 s, then nothing); a set without aliases (every stock pack)
returns nothing after one scan. The evaluator attaches the lines as
`EvaluatedCharacter.prerequisiteLines` (by record ID, absent when none;
cache v123), and every display surface passes them to
`displayPrerequisites(entity, lines)`: the builder's reference cards
(`BuilderCardSettings.prerequisiteLines` → `EntityPrerequisites`, whose
"met through" filter then reads the substituted line) and the sheet's
feature prerequisites and power, item and learned-reference cards.

Because the tree depends only on the profile, the owner and the text,
`content-tool build` internalizes every record's prerequisites once against
the finished record set (`withStoredPrerequisiteIr`) and stores the tree as
the versioned internal field `_Prerequisite IR` (content-domain
`prerequisite-ir.ts`) with the text and an order-independent stamp of the
set's record IDs. `internalizePrerequisite` uses the stored tree only when
the text and the stamp of the definitions it is given match, so a profile
with a house rule's local records, a test's synthetic set or any other set
internalizes the text itself (then cached as above). Composing several packs
into a profile drops the field, since a later layer may replace a record
under the same ID; a one-layer profile keeps it. Its benefit is the first
candidate-catalog evaluation of a session: about 450 ms of a ~1.4 s cold
builder evaluation of a character choosing feats (3,900 candidates).

## Verified parity and performance

The supplied private level-8 character matches all 72 numeric aliases shared by
the modern evaluation and legacy cached `StatBlock`, including ability-derived
values, typed modifier stacking, defenses, resources, senses, and skills. It
converges in one grant iteration. The immutable full-profile rules index,
the profile's record tokens, and compiled prerequisite trees are cached by
profile array identity; per-character prerequisite ownership uses a normalized token
index. On the 38,339-record private pack, a four-pass Silaqui benchmark measures
approximately 5.7 seconds cold and 1.5 seconds warm in the development runner,
versus about 13.1 seconds on every pass before these caches. These are checkpoint
measurements, not final browser budgets.

`EvaluationInput.candidateDetailLevels` provides a presentation-only projection
for interactive builders. Choices outside those levels retain selected and
active candidate decisions required for legality and completeness, while the
requested levels expand their selectable-category candidates. A swap the
level itself offers (a powerswap, multiclass or power-replace `replace`: the
Build tab's own rows) lists its gains with its level; an ordinary retraining
(`retrain`, at every level) lists them only when requested through
`candidateDetailReplacementChoiceIds`, which the Retraining editor does when it
opens (showing "Listing the replacements…" until that evaluation arrives).
Scoped replacement gains, like scoped choice candidates, leave out what the
gain's category rejects, except the slot's saved gain (a level-30 sorcerer's
retraining list was 43 MB with them, 14 MB without). Omitting both fields
preserves the exhaustive compatibility/reporting result. An ordinary
retraining's choice carries `retraining: true`; the builder puts only those
on the Retraining tab (`isOptionalRetrainingChoice`), so an unlabelled
optional feat swap (Novice Power's and Paragon Multiclassing's multiclass
swaps have no rule text) stays a Build-tab row.

The web builder's requests come from one pure plan,
`builderEvaluationPlan` (`apps/web/src/builder-evaluation-plan.ts`: the
current, selected-level and planning requests per tab, and which evaluation
each consumer reads). Every other audit evaluates unscoped, so a scoped
request that omits what a visible editor needs (the empty Build-tab swap
step above) passes them; `builder-scoped-requests.ts` names what each tab
shows and compares the plan's scoped evaluations against unscoped ones of
the same horizons: every shown choice's candidates, replacement targets and
gains (the open retrain's), the Overview rows, the issue pages and the
non-presentation facts. `builder-scoped-requests.test.ts` runs it over a
synthetic character with every kind of choice, and `pnpm
audit:scoped-requests` over every `sample-chars` save, tab and level
(`--shard K/N` for parallel runs; JSON in `tmp/audit/`). With
acquisition-level prerequisite snapshots enabled, the development runner
measures Silaqui at approximately 7.8 seconds cold and 1.6 seconds warm for the
exhaustive diagnostic, and 4.8 seconds cold and 0.55 seconds warm for the
ordinary level-8 builder projection. The browser's application-level exact
evaluation cache still bypasses unchanged projections entirely.

That exact cache now survives a document restart. Its SHA-256 key covers the
rules-cache semantic version, exact pack ID/content digest, and canonical
`EvaluationInput`, including candidate and power-output projections. Entries
are disposable, shape-checked, bounded by least-recent use, and isolated from
durable character/backup storage; any read, validation, deletion, or quota
failure falls through to the worker. Exhaustive candidate evaluations are not
persisted. The worker validates only the pack manifest during initialization,
then shares one lazy full-pack decode across concurrent misses, so a persistent
hit does not pay the former duplicate worker decode.

Advance `RULES_EVALUATION_CACHE_VERSION` for changes to evaluated math, input
semantics or output projections, even when added output fields are optional.
Shape validation cannot distinguish an older otherwise-valid power record
missing newly computed metadata. The effective basic-attack flag projection
uses v9 (`evaluated-character-v9-2026-10-16-effective-basic-attack-flags`);
runtime regression tests require pre-v9 cached powers to miss and recompute.
Fresh command-line evaluations alone do not validate a browser cache upgrade.

Builder routes explicitly request full candidates only where a selectable UI is
visible: the chosen Build level or the Character details choice levels.
Overview, Equipment, and Diagnostics retain topology, selected candidates, and
legality without expanding catalogs. A distinct selected/current Build horizon
still requests its visible level so level-local ability controls remain
complete. The editor does not consume `EvaluatedCharacter.powers`—its power
detail cards use content entities—so editor requests omit attack/loadout
materialization. Authoritative sheets continue to request powers while omitting
unused choice catalogs, and omission of `includePowers` remains compatibility
equivalent to `true` for every other caller.

Browser performance entries named `4ecb:*` cover character-record readiness,
main-thread content readiness, build projection, worker readiness, worker
content load/evaluation/round-trip, evaluation source (worker or persistent
cache), and the first returned character evaluation. These diagnostics are
best-effort and never affect loading behavior.

The character remains intentionally reported as illegal because its file marks
a house-rule selection and the corpus cannot prove one custom feat
prerequisite. Those are evidence-preserving diagnostics rather than parity
failures. Its ordinary power results also match all 52 comparable cached attack
and damage fields across weapon, implement, and unarmed variants. These two
counts are separate because the legacy `PowerStats` blocks are cached per
power/loadout combination.

Run `pnpm evaluate:matrix PACK.4ecp [CHARACTER.dnd4e ...]` inside the project
Nix environment for JSON-lines reports over multiple legacy characters. With no
character arguments it uses the bundled sample heroes. This matrix is diagnostic:
it records incomplete/illegal imports and every stat/power mismatch rather than
relaxing assertions to make a percentage pass.

The standing check is
`pnpm parity:baseline [--pack PACK.4ecp] [--accept] [--jobs N]`. It
evaluates the player characters in `sample-chars/` and the SampleHeroes on a
pool of worker threads (cores, capped by available memory; output is the
same for any job count), writes `tmp/parity/latest.json`, and diffs per-character
match counts and mismatch keys against the accepted
`tmp/parity/baseline.json`. It exits 1 on any new key on a `sample-chars/`
save; SampleHeroes keys are informational. Run it after an
engine or content change, then `--accept` once each new difference is
fixed or classified in `docs/implementation-status.md`.

Some players' legacy builders ran stock WotC data without CBLoader parts (or
only some parts), so on our full pack their saves differ in content, not
engine. `tmp/parity/content-profiles.json` (ignored) maps such saves to the
`stock` profile: they are evaluated on `tmp/content/stock-local.4ecp`
(`scripts/build-private-content.sh --stock`: `combined.dnd40.original.xml`
alone, no 4ecb corrections, since those patch CBLoader-merged records), and
that run is their baselined result. Each is also shown on the full pack as an
informational line that never fails the run, so engine diffs stay separate
from content diffs. The run suggests, never applies, profiles for unmapped
saves: CBLoader-only IDs saved only as `legality="houserule"` placeholders
point to stock data; placeholders beside saved CBLoader records point to
partial parts, which stay on `full`. `--no-profiles` evaluates every save on
the run's pack.

Parity compares cached numbers, so a saved choice that vanishes shows up only
as a missing number later. `pnpm audit:saved-selections [--verbose] [FILE.dnd4e
...]` (private corpus, same imports and content profiles as `parity:baseline`)
checks the selections themselves: every element a save holds (the level tree
with its saved grants, grabbag, alternates, UserEdit roots, loot choices and
LootTally holdings) must be active in the evaluation or carry a stated reason
(replaced, retrained, dormant per D043, an engine or import diagnostic, under
an accounted provider, absent from legacy's own RulesElementTally, or a
house rule); anything else is a silent drop. It also lists active modern
elements the save never held, by cause (an unconditional grant of a saved
element, i.e. newer content; a conditional grant; a recovered selection;
unexplained), and flags accounted elements that legacy's tally shows as
applied. The invariant is `auditSavedSelections` in
`packages/legacy-dnd4e/src/saved-selection-audit.ts`, with synthetic public
tests. It is a triage report and never fails.

`pnpm audit:record-drift [SAVE.dnd4e ...] [--verbose]` (private corpus,
read-only) checks the content-profile mapping record by record. A save stores, per element,
the specifics its builder saw and, in the StatBlock by `charelem`, the
statadds that element's record carried (`savedCharacterRules` in
`legacy-dnd4e`). The audit compares them with the same ID's record in the full
and stock packs, after the save's own transforms (the export writer's
`legacyStatAddValue` form, statlinks naming the Stat rather than an alias,
`condition` saved as `conditional`, `half-point`/`zero` dropped, base armor's
bonus adjusted for its magic armor). It reports elements matching the full pack
only, the stock pack only, both or neither, the CBLoader-only `houserule`
placeholders, and IDs neither pack has, then classifies each save (full /
stock / partial or other CBLoader / mixed) against its `content-profiles.json`
entry and lists records whose statadds match neither pack, with the saves
holding them. A parity diff on such a record is content drift, not an engine
bug.

`pnpm audit:power-text [PACK.4ecp] [--examples=N] [--top=N]` (private corpus,
read-only) is the unconsumed-text sweep over the stored `_Power Text IR`. For
every attack and hit text the engine reads (each level step as
`hitFieldStepTexts` selects it, thrown and melee/ranged variants included) it
tokenizes the source (numbers, signs, dice, `N[W]`/`N[B]`, abilities,
"modifier", "twice", "highest", "half level") and checks each token against
the IR values that can explain it, within the regions native reads: the attack
stat before each " vs." (CalcStatVsDefense) and the hit line up to its first
" damage", nothing when a sentence ends first (CalcDamage). Leftovers are
grouped by a normalized pattern with counts and example records, regions
`hit-expr` and `attack-stat` first, tails (riders, conditions) after. It also
lists over-reads (`over:*`: IR values from outside native's region, "Level N:"
lines native LevelIncrease reads differently, attack/hit slots from fields
native never reads or reads only from a theme level header) and power fields
that read like a CalcMisc/CalcBonuses rider but match no native table entry.
It writes ignored `tmp/audit/power-text.{json,md}` and never fails; the pack's
IR must have this checkout's `POWER_TEXT_VERSION`.

The initial nine-character bundled-sample baseline was 494/509 comparable
numeric stat aliases and 219/371 cached power attack/damage fields. The current
checkpoint is 513/514 and 331/371 after projecting legacy alternates, suppressing
duplicate serialized grants, recognizing corpus equipment groups/implements,
consuming category-specific combat stats, and broadening ordinary power
semantics. The latest audit corrected two direct legacy-engine differences:
Versatile damage now requires the serialized
`_INTERNAL_VersatileUsedTwoHanded` choice, and the alternate native `Weapon`
clause wording used by Crushing Blow adds the Constitution modifier for an
axe, hammer, or mace. Background `Benefit` text is display-only too
(2026-10-19): the native engine never reads it, and parsing it double-counted
real rules (Luskan Benefit, the Shifter backgrounds), applied conditional
bonuses ("+5 to Endurance checks made due to thirst") unconditionally, and
invented a `skill Misc` stat. Bundled hero Japheth's Streetwise +2 came from a
`statadd` on the Baldur's Gate element itself in older content; the current
Forgotten Realms regional backgrounds carry no rules. Race `Skill Bonuses` text is display-only
(2026-10-19): the native engine never reads that field, every race grants its
bonuses through `<Skill> Bonus` racial traits, and parsing the text invented
stats such as "to choice of one other Misc" (Kalashtar, Shardmind) and gave
Moon/Sun Elf eladrin the standard Arcana/History bonuses on top of their
chosen ones. The parser had masked a projection defect: saved grant children
were matched to their parent's grant rules by position, so a record saved
against older content (bundled heroes Omin Dran, Binwin Bronzebottom) shifted
onto the wrong slots and suppressed current grants such as Diplomacy Bonus.
Saved grant children now first claim the grant whose target they are
(`assignChildSlots`); a child whose categories name an unclaimed container
grant becomes that container's selection (Bonus At-Will Power under Human
Power Selection, Dilettante under Half-Elf Power Selection); others keep their
own position if free and of the select's exact type, else take the first free
select of their type (2026-10-23: an older Deva save's Elven no longer fills
the newer Race Ability Bonus select; native `CopyLoadedChoice` would drop it).
An empty saved placeholder keeps only its own position (re-seating it took
sonya's Battlefront Leader slot). When content wrapped formerly fixed grants
in a required selection inside a new container grant (CBLoader's Elf and
Eladrin Subrace, Archer Warlord Optional Choice) and exactly one candidate of
that selection grants every left-over child of a type some candidate grants,
the projection selects it (`<id>:grant:<n>:recovered:<ordinal>:<index>`,
unsaved like a rule default) and those leftovers become its grants
(2026-10-28: Standard Elf Racial Traits, Standard Eladrin Racial Traits,
Standard Warlord Armor Features; this also gives bundled hero Aeofel the
Arcana/History bonuses his Eladrin record predates). Otherwise the selection
stays an open choice. A saved child no slot can take stays owned, fills no
choice and raises the `occurrence.unslotted` warning. Defense-keyed damage stats (`will:damage`, e.g. Resplendent
Gloves) apply to powers that target that defense, as legacy Hold Foe shows.
Equipped-loadout predicates also no
longer leak onto carried alternate power variants. These samples were created
against unidentified older content and are
cross-profile compatibility evidence, not exact public test fixtures.

An additional ignored eight-character correction corpus exercises a different
compatibility surface. It now converges and completes all seven records with
zero unresolved choices, matches 536/537 comparable numeric aliases and 482/482
cached power fields with no unsupported power branches, and passes seven
regenerated-export semantic re-imports. The eighth record also converges, matches
all 67 numeric aliases and 71 power fields, and passes regenerated semantic
re-import while retaining one incomplete and one legality diagnostic. Those
cache totals remain cross-profile
diagnostics. Hybrid `half-point` rules add +1 on every second half-point statadd
of a stat evaluation (native `CalculateStatValue` ~36246), closing the prior surge mismatch.
Native magic-armor composition also adjusts a non-masterwork base through the
recovered light/heavy enhancement table before typed stacking, closing both AC
alias pairs. The one residual numeric difference is retained because its own
serialized feature description and dependent defense contribution contradict
the cached alias. Three legacy skill-power selections also remain explicitly
category-ineligible: current level choices require a class utility, while the
exact pack models skill-power substitution through a separate feat choice. The
public assertions are instead synthetic exact fixtures for contribution
provenance, structural weapon/magic-item identity, uniquely categorized nested
race choices, equipment-channel and weapon-branch semantics, and the recovered
power forms below.

## M4 closure and M5 blockers

M4's exact public matrix spans three tiers and the required build dimensions.
Full evaluation now runs off the main thread. Psionic augment records, common
prerequisites, the observed equipment-selector language, recovery
classification, and ordinary weapon/implement variants are directly covered.

The remaining hand-specific, situational, and named native exceptions are M5
MVP blockers, as are authoritative cache regeneration and edited `.dnd4e`
export. The complete disposition is maintained in
[m4-compatibility-ledger.md](m4-compatibility-ledger.md). M4 is therefore a
completed builder beta, not a claim of complete legacy-builder parity or a
public MVP.

M5's full-profile native workflow audit now verifies that generic choices can
be selected out of order, nested generated-grant providers become durable, and
retraining chains keep prior slots satisfied without dangling replacement
links. Rule-level acquisition controls early-granted power swaps, projection
propagates effective acquisition through legacy-nested descendants, and dynamic
class categories distinguish primary Essentials ancestry from multiclass
markers while binding Hybrid Class records through their explicit `_BaseClass`.
Multi-slot choices reject duplicate siblings.

Human/Fighter, Psion, Shaman, Knight, and a recorded Hybrid Cleric/Fighter path
complete level 30. Every path passes persistence,
authoritative-sheet, and edited-export semantic round-trip gates. Psion and
Knight have zero diagnostics. Fighter and Shaman also reach zero diagnostics
after typed bracketed feat prerequisites and prerequisite-aware retraining
prevent illegal custom-power replacements. A historical Hybrid run preserved
two `prerequisite.unverified` findings but omitted its component IDs, so it
cannot support parser changes. These are deterministic private-profile
workflows, not a claim that every class or named native power exception is
closed.

The recovered fixed-output power branch (native `SpecialCase`) is ported in
`nativeSpecialDamage`. Bond of Censure uses native `1d10`/epic `2d10` output,
suppresses the conditional prose's Intelligence modifier, and still receives
ordinary implement enhancement. Exact Brilliant Beacon, Baleful Gaze of the
Basilisk, and Contagion hit forms produce `ongoing 10`. Warlock's Bargain deals
`3d10` + Constitution + half the level (a damage roll); Final Reproach deals a
flat 15 (not a damage roll, so no enhancement); Deathly Retort shows "The
damage you took"; a hit line starting "Deal damage equal to your strength
modifier," is Strength-only. Summons to Doom's native rewrite to "4[W] +
charisma modifier psychic damage" is what ordinary parsing already reads.
Native `NonDamagePower` (Exacting Utterance, Forced Opportunity, two powers by
ID) gives those powers no damage at all.

The exact slowed/ongoing hit form that adds Dexterity is also ported as
`ongoing 10+<Dexterity modifier>`. The full private profile can select that
level-5 power through a complete, legal native workflow with no diagnostics;
the generated character remains ignored and is not a public golden.

Ordinary named parsing also preserves Howling Strike's level-scaled extra die
beside its weapon dice, reads Knockdown Assault's "Strength modifier damage" as
generic flat Strength damage (a dice-less expression, not a damage roll, so no
weapon or enhancement damage; no by-name case), and records Call of the
Beast's psychic damage as a next-turn conditional expression rather than an immediate hit.
Exact synthetic fixtures pin all three forms. Unknown prose still takes the
explicit unsupported path.

Level scaling follows native `AttackPowerModRepl` and `HigherLevelDamage`. The
attack line's `+N` becomes the tier bonus for a few exact increase lines and,
by name, for Blood Drain, Razor Storm, Dragon Breath (+4 at 11th, +6 at 21st)
and Dragon's Wrath (+6 at 21st); otherwise `Level N:` attack lines apply. For
damage, a `Level N:` hit line wins; otherwise the hit's first "Increase damage
to" (else "Increase to") sentence is parsed as native `ParseIncreaseLine` does:
each clause from its first digit up to " at N" is the damage from level N on,
after native's four exact rewrites (Kelemvor's Judgment's thresholds, the
breath lines). Deliberate divergence (D105): a clause leading with "+N bonus
and" (Sun Flare, Improved Razor Storm) skips that lead, where native reads it
as damage; their attack bonus stays native (no increase).

A dice-less damage expression (the hit text up to its first " damage", with no
sentence ending before it) that starts with an ability modifier or a number is
flat damage, as native `CalcDamage` computes it: Staggering Note's "Charisma
modifier thunder damage" is the bare modifier, Well of Shadows' secondary "5 +
Charisma modifier necrotic damage" 5 plus it (a later "ongoing" rider does not
replace it). Native `IsDamageRoll` is false for it, so
the weapon's enhancement, `damage rolls`, `:damage` keyword stats and
versatile do not apply; `damage` and `:nonroll-damage` do (the latter also for
damage rolls), and striker reminders still attach.

A "your level + N vs. X" attack line is the attack bonus alone (plus bonuses
keyed to the power). When the power is a summoned creature's (the Summoning
keyword, or a stat block naming a "Summoned Creature") it is a fixed-bonus
creature under D095: attack and damage add the creature's `ALLY.`,
`COMPANION.` and `SUMMON.` stats (`attack rolls`; `damage`, and `damage rolls`
for a damage roll) and power-keyed stats, but none of the summoner's weapon,
implement, keyword or character-wide bonuses. Its damage keeps the dice, the
named ability modifiers and flat terms. Other "your level + N" powers made by
the character (Wyrm Form Basic Bite, Dragon Bite, Breath Weapon, Shake the
Bridge, boons) keep ordinary damage, and their attack adds the row's keyword
stats (`arcane:attack`, `melee:attack`, the power's name) and `attack rolls`
with typed maxima, as native `PowerStats` runs `CalcKeywords` and
`CalcGlobal("attack rolls")` on every row; still no ability modifier, half
level, proficiency, weapon or implement enhancement, or `weapon attack rolls`
(these are not weapon or implement attacks).

Associates (D107) are creatures the content describes only as a prose stat
block on an `Associate` record. The legacy-wotc import parses that block once,
at pack build, into the typed `_Associate Stat Block` field
(`AssociateStatBlock` in content-domain; unplaced lines are
`associate.stat-block-unparsed` pack diagnostics). The character has every
associate a positive `FREEBEE:<associate id>` stat names
(`evaluateAssociates`, `EvaluatedCharacter.associates`), in the order of
the first providing occurrence. `associateStatistics` in `derived-values.ts`
works out the master-relative values at the character's level: HP from the
bloodied value, the healing surge value or a fixed number; defenses as the
master's plus the block's bonuses, base + level, or fixed; initiative and
Perception as the master's plus N; attacks as level + N or a fixed bonus; and
damage as the dice plus one-half level, level, the named ability modifiers
("your Strength or Charisma modifier" prints a total for each), the highest
ability modifier and flat terms, at the highest "Level N:" step reached. A summoned creature (role
"Summoned Creature") also adds its `SUMMON.`/`ALLY.`/`COMPANION.` creature
bonuses to defenses, attack rolls and damage, as D095 fixed-bonus creatures
do. Rider prose inside a line stays text.

Power text is parsed once, at pack build, too. The legacy-wotc import stores
on every Power record the versioned internal field `_Power Text IR`
(`PowerTextStore` in content-domain `power-text.ts`): its attack slots
(each Attack/Hit/Target/Attack Type field with its attack ordinal), whether
a field names a summoned creature, its native field riders
(`power-field-bonuses.ts`: CalcMisc's WeaponBonuses lines, CalcBeast's
companion line and CalcBonuses' build-option sentences, by table entry), and
the parsed facets of each attack, hit and effect text, keyed by the exact
text. An attack text holds its defense, named abilities, special phrase
(highest / highest mental / chosen / primary), beast or "your level + N"
line, first-line "+N" with its level steps and native AttackPowerModRepl
tier, and its thrown-weapon and dual (melee/ranged) alternatives; a hit text
holds the line each level reads (native HigherLevelDamage: "Level N:"
lines, ParseIncreaseLine clauses and rewrites) and, per line and weapon
alternative, its native SpecialCase kind, ongoing flag and damage clauses
(N[W] terms with "(off-hand …)" flags, dice, flat base, ability modifier
terms, "twice", "+N … damage", damage type, and the beast-damage reading).
Any record's `modify` value that replaces an attack, hit or effect field is
parsed into that record's own field, so a feat's overlay text is found
through its provider. The engine (`power-text-index.ts`) looks each
effective field text up there and only resolves what depends on the
character: the level step, the thrown/ranged weapon, ability modifiers and
bonuses, owned elements and weapon groups. Text the pack does not carry (a
pack built before the field, a house rule's `modify`, the constructed
Defender's Gambit and Chilling Cloud lines) is parsed by the same
content-domain functions, memoized by text. Attack and hit texts that parse
to no ability or no damage are `power.text-unparsed` info diagnostics of the
pack build (101 on the full corpus, mostly prose-only hits).

Power prose naming a `beast's <ability> modifier` is not a character-ability
reference. Such a clause is excluded from ordinary ability math and emits
`companion-ability:<power-id>` until the selected companion occurrence and its
stat block are available to the power evaluator. The private level-9 audit
currently selects a qualifying power but no companion occurrence, so it proves
the blocker rather than the substitution result.

For the M5 automated boundary, unimplemented recovered branches remain visible
as `companion-ability:*`, `unparsed-hit`, or
`prerequisite.unverified`. These diagnostics are supported outcomes: they do
not authorize a guessed calculation or illegal selection, and the imported
definition plus legacy cache remain available for inspection. Item-set and
inherent-bonus definitions use ordinary evaluation only when a build or import
explicitly activates them; no implicit campaign flag is synthesized.

Power loadouts take the main hand from the resolved loadout (the holding alone
in the main-hand slot, D101; an imported loadout places it from
`_INTERNAL_MainHandWeapon`) and
project explicit main/off-hand roles plus the paired equipment name without
discarding alternate `PowerStats` variants. The recovered native
`Dual Implement Spellcaster` exception is evaluated by exact feat identity/name
and applies only to powers whose Keywords include both "implement" and
"arcane". A row adds a different equipped implement's enhancement to damage,
with a named provenance component: the main-hand row pairs with the single
off-hand implement (no bonus if several make it ambiguous), an off-hand row
pairs with the main-hand item, and with no hand selection each row uses native
`DetermineOffhand` (the first other equipped weapon or non-ki-focus implement;
`legacyOffhand` in `powers.ts`). A non-weapon item with `_ImplementEquiv`
(e.g. an instrument) is an implement, as in native `LootImplement`. Public
same-profile fixtures swap two unequal implement enhancements and require the
bonus to follow the hand selection exactly; the private `oleander_9` sample
matches legacy on every arcane implement row.

Global stats take the same limiter without a keyword: native `CalcGlobal`
reads `attack rolls`, `damage` and `damage rolls` bare and through
`LimitKeyword` as `<global>(<weapon base or enchantment name>)` (and
`AugmentLimitKeyword`), and passes the limited stat to `CalcConditionals`.
So a conditional `damage(Challenge-Seeking Weapon +1)` is a reminder on that
weapon's rows only (`powerAdditionalEffects`), as its numbers already were
(`keywordComponents`).

A parenthesized stat limiter (`implement:damage(<name>)`) matches the row's
base, its enchantment, or the augment bound to the row's item (native
`CalcKeywords` + `CharLootAugment`). The binding is the host holding's
`augmentEntryId` (the augment holding's ID; null for none), set by the
`set-inventory-augment` command from the Equipment tab's right-click menu on
an augment (native `CharLootIsAugment`: Magic Item Type "Dragonshard
Augment"; hosts per native `IsMagicWeapon`: an enchanted weapon, a Staff
magic item, or an enchanted Staff/Light Blade superior implement). A holding
without the field follows the imported loot `augment` CharLootID, resolved
like `FindLoot` to an owned holding with that base. Export writes the modern
binding back as that attribute (`withLegacyAugmentState`; empty when
detached). `boundAugmentHolding` in `character-domain` is the one resolver.

Owned loot executes like native `EquipLoot`/`ShouldExecute`: a holding runs
its rules when equipped, or when owned and its base has an empty `Item Slot`
or a non-empty `_AlwaysExecute`. Its enchantment runs with it unless an
equipped Arms-slot base already occupies the arms slot and the enchantment is
also Arms. Each definition runs once across holdings. Executing is not
equipping: `wearing`/`not-wearing` predicates and weapon/implement rows still
require an equipped holding (`lootExecutes`/`executedLoot` in `evaluator.ts`).

A `SLOT:<slot>` selector follows native `HasLoot`: it compares each equipped
holding's native `CharLootSlot` (`legacyLootSlots` in `item-fields.ts`), not
the raw `Item Slot`, ignoring case. A one-handed item is "Main hand", an
off-hand item "Off hand", two equipped of one item "Main hand, off hand", a
double weapon or a versatile weapon used two-handed "Two-hands", and a
holding placed in its alternate slot (wrist razors worn on the arms) the
base's `_AlternateSlot` field. `SLOT:off hand` is also met by "Main hand,
off hand" and "Two-hands". The Item Slot itself goes through native
`ItemSlot` (a staff is off-hand; Small, Oversized, One Size Larger and
Ambidextrous adjust it).

The three character facts `CharLootSlot` reads besides the Item Slot come
from the loadout (D101): `legacyLoadoutState` in `loadout-slots.ts` runs the
one loadout resolver the Equipment tab and sheet use, and reports the
holding alone in the main hand (native `_INTERNAL_MainHandWeapon`), the
holdings in their alternate slot (native loot `_AlternateSlot`) and the
versatile weapons in both hands (native `_INTERNAL_VersatileUsedTwoHanded`,
per holding: `BuildInventoryEntry.wieldedTwoHanded`, set by the
`set-inventory-wielding` command). Imported holdings without exact slots
are placed from those legacy encodings; export writes them back
(`withLegacyLoadoutState` in `legacy-dnd4e`). The versatile +1 damage and
the power requirements' two-handed use read the same per-holding state.

The loadout applies the same native `ItemSlot` size rules to the hands a
weapon fills (D102), from the evaluated size facts
(`EvaluatedCharacter.loadoutSlotContext`: Small, Oversized, One Size Larger,
Ambidextrous): a Small character holds a non-small versatile weapon in both
hands (`inventoryForcedTwoHanded`) but, as native `VersatileUsedTwoHanded`
and the PHB say, without the versatile +1 damage (`SmallWithNonSmallWeapon`);
One Size Larger holds a two-handed
weapon in one. A weapon placed in one hand that needs both also fills the
other hand when it is free. Staff-as-off-hand and Ambidextrous only rename
the slot `SLOT:` compares, so placement ignores them. A weapon native
`ItemSlot` leaves with no slot (a non-small two-handed weapon for a Small
character, a Large weapon without Oversized or One Size Larger) is one
native `ValidateEquip` refuses to equip; the loadout still places it as
authored and the builder raises a house-rule character issue. Its attack
rows stay, as native `BuildWeaponsList` lists every owned weapon whatever
its slot. Native `IsProficient` gives such a Large weapon no proficiency
either: its rows lose the proficiency bonus (and anything else that reads
proficiency: Arena Training's improvised +2, `*` key-ability entries, the
thrown basic-attack key ability), even with a magic item's Proficient As.
With Oversized or One Size Larger, a Large weapon is proficient by its
normalized name (`legacyNormalizedWeaponName`: the primary end, without
" (large)"), so "Weapon Proficiency (Longsword)" covers "Longsword (Large)".

The loadout offers as many ring slots as the evaluated "Ring Slots" stat
(`loadoutSlotContext.ringSlots`; native `SlotManip` lets a new ring displace
only the rings past the first `Ring Slots - 1`): Level 1 gives two, Many-
Fingered Gloves and the Mummified Hand one more each, up to the model's four
(`ring-1`…`ring-4`). A ring slot a holding already occupies stays offered
after the stat drops, as native leaves such a ring equipped.

The holy symbol slot is native's `_INTERNAL_EquippedSymbol` text string, not
an equip count. It accepts a loot whose base is a holy symbol or has
`_ImplementEquiv` "Holy Symbol" (`HolySymbolLootSlot.IsItemCandidate`; a Holy
Avenger carries that field on its enchantment, so it is not offered). An
imported holding named by the text string is placed there (beside any hand
its equip count puts it in, as native `CharLootSlot` does; an equip count is
never inferred into the symbol slot); export writes the text string and
leaves the slot out of `equip-count`. `evaluationInventory` projects the
slot as `wornSymbol` outside `equippedQuantity`: the symbol is no hand for
`SLOT:` selectors, its rows count as equipped (native `comes_before`), and
its rules run (a D105 departure: PHB p62 "wearing or holding").
The ignored nine-character historical matrix remains cross-profile diagnostic
evidence; it is not used to define these calculations.

Power combat-stat selection follows native `CalcKeywords`/`IsKeyword` for
comma-conjoined keyword predicates and `IsLimiterName` for parenthesized base/
enchantment names. Each attack phase supplies its own target defense; power
keywords qualify damage. Thus authored channels such as
`implement,will:attack(Synthetic orb)` and
`implement,Fire:damage(Synthetic orb)` contribute only to the matching implement
variant and attack/power context. Contributions must already be applied by the
evaluator, preserving training requirements, conditions and tier-scaled values;
no second formula is synthesized from descriptive property names. Matching
channels share typed bonus maxima and deduplicate contribution provenance —
one maximum per row (native `att_type_max`/`dmg_type_max`), so an implement
power used through a pact blade applies one maximum across its implement- and weapon-path
bonuses: the blade's transferred off-hand enhancement and Dual
Implement Spellcaster's do not stack. The attack's own parts hold their
native `CalcBAB` types in that maximum ("abilmod", "HALF-LEVEL",
"Proficiency Bonus", "Enhancement"), so a stat bonus of one of those types
adds only its excess.
An implement power's row through a weapon has no `weapon` keyword (native
`BuildKeywordSet` adds it only from the power's Keywords), so it reads no
stat whose keyword list names `weapon`: Weapon Focus's
`Polearm group,weapon:damage` misses it, while `Polearm group:damage` and
group-limited expertise still apply.
A melee power's Unarmed row has native `WeaponBase`'s unarmed record as its
base: the weapon the "Unarmed Weapon" text names (Belt of the Brawler's Club),
else "Unarmed attack" (`withUnarmedWeaponBase`). Its name, ID, group, slot and
properties join the keyword set (Brawler Style's `Unarmed group:attack`), its
proficiency bonus applies with proficiency, and its Damage (after `modify`)
stepped by `:die` stats is the [W] die; the "Unarmed Damage Die" text is only
the fallback for a row without that record. Other powers' Unarmed rows have
no base.
A row's keyword set also takes native `AdditionalKeywords`: the
`_PowerstatKeywords` of the power, its weapon base and its enchantment, read
from the overlaid records, so a conditional `modify name="this"` list-addition
(Staff of Divinity's "holy symbol implement" for a Divine character) feeds
Implement Expertise (Holy Symbol). An entry "<keyword>?<class ID>" (Eladrin
Sword Wizardry's "wand implement?ID_FMP_CLASS_9") joins only for that class's
powers, a paragon path power counting as its path's prerequisite class
(native `BaseClass`). A paragon path power's keywords hold the path's ID (its
Class field; Pact Reward's `ID_FMP_PARAGON_PATH_<n>:damage`) and, per native
`InsertParagonPath`, the ID of the "<class name> Paragon Path" record
(Sorcerous Power's `ID_INTERNAL_CATEGORY_SORCERER_PARAGON_PATH:damage`).
`EvaluatedPower.encounterUses` (set when above one) is native
`RulesElementEncounterUses`, the legacy tracker's use boxes: 2 (3 from 16th
level) for the recovered "twice per encounter" Special texts, plus the
overlaid `_ADDITIONAL_USES` field and the "<power ID>\_ADDITIONAL_USES" stat.
Two D105 divergences, both from the records' own text: Special texts compare
with whitespace collapsed (Ardent Surge), and additional uses add to the
twice-per-encounter count (Fight On on Inspiring Word). Power cards show the
count on their usage line ("Encounter (2×) power", `classifyPower`).
Native CalcMisc `Weapon` riders (the decoded 16-line WeaponBonuses table)
count once per attack: a text repeated under a secondary Hit (Giant's Wake)
adds once, not once per field (D105). Riders the table misses are content
statadds (`<power ID>,<group> group:damage`), not code. An attack or hit
line's "<Ability> (thrown weapon) or <Ability>" (Reactive Shot) takes the
first ability with a thrown weapon and the second otherwise, for attack and
damage alike (D105).
Equipment's `Weapon` category does not turn an Implement power into a Weapon
power. Unenchanted Superior Implement bases also appear as implement variants.
An implement power's variant is `proficient` (the D081 display filter) by the
item's implement proficiency, class/power scope, or, with "Implement
Proficiency (Proficient Weapons)" (Monk, Assassin and Hybrid Monk Implements,
Diversified Study), by a Weapon-type loot base the character is proficient
with (native `IsValidImplement`'s `ImplementWeaponEquiv` + `IsProficient`
branch; `usableAsImplement` reuses `proficientWithWeapon`). The record's own
per-weapon implement grants cover only 87 weapons, so Dark Sun, MME and pact
weapons depend on this branch. A ki-focused weapon (native `BuildKiList`'s
weapon base + ki focus enchantment) is proficient through the ki focus's
Magic Item Type against "Implement Proficiency (Ki Focuses)", whatever the
weapon: PHB3 "Ki Focuses" makes the ki focus the implement and needs weapon
proficiency only for its enhancement on weapon attacks. Native accepts that
loot as it accepts any plain weapon (its `ImplementName` is empty, since
`IsKiFocus` reads only the base); modern keeps D081's stricter test.
Implement kinds compare singular and plural alike ("Ki Focus" and "Ki
Focuses", "Rods"), keeping a word ending in "us" or "ss" whole.
On a weapon power (not also an Implement power), a ki-focused weapon the
character is not proficient with keeps its row but not the ki focus's
enhancement: PHB3 "Ki Focuses" (p. 203) adds it to weapon attacks only "using
a weapon with which you have proficiency". Native `CalcBAB` (`-Module-.cs`
~24032) and `CalcDamage` (~24957) add `EnhancementBonus` on every row with
a main-hand weapon, so this is a D105 departure; a plain non-proficient
magic weapon keeps its own enhancement and loses only the proficiency bonus,
as in native.
This resolves the executable rules behind Undeniable/Unerring/Unstoppable and
Energized, whether those rules live on the base or its training feat. Their prose
reminders are omitted, while original item rules remain available. Evaluation
cache v8 invalidates pre-fix totals.

Attack phases now retain their own ordered Hit field, optional attack-type
override, evaluated damage components/expression, immediate damage type, and
explicit main/off-hand role. The same damage parser and recovered exception,
enhancement, typed contribution, and dual-implement rules are reused per phase;
the existing power-wide primary cache remains the legacy export projection.
Compound types preserve authored `and`/`or` connectors. Ongoing and other rider
damage stays in authored prose rather than being added to the immediate-hit
summary. Companion phases are unavailable and retain `companion-ability:*`
diagnostics, including when the companion appears only in a secondary attack.
Equipped roles determine phase eligibility for the sheet's comparison table;
inventory alternatives remain available as hypothetical loadouts.

Recovered striker features are projected separately from unconditional hit
damage. `Hunter's Quarry`, `Warlock's Curse`, and `Sneak Attack` consume their
evaluated `... Dice` stat, optional flat stat, and generated `... Die` text
override to produce an explainable conditional expression and cadence. Hybrid
feature IDs apply only to powers carrying the corresponding Ranger, Warlock, or
Rogue class category. Sneak Attack additionally requires a recovered eligible
weapon family. Unknown class-feature variants with those names remain in the
power's `unsupported` list instead of inheriting guessed semantics.
