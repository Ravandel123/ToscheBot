# Ruleset/ — single source of truth for the server-RPG

This folder is **the** place to read and edit the server-RPG game model. It has two layers,
kept in separate files since 2026-11-11 so the rules can be read and thought about on their
own:

- **The rules** — one file per topic in this folder (`combat.md`, `skills.md`…): what the
  rule is and why. No file paths, no model fields. This is the layer to open when designing.
- **The implementation** — one file per topic in [`implementation/`](implementation/), same
  names: which files in `src/` carry each rule and how far the code gets it. This is the
  layer to open when changing code.

A rule file never needs the implementation file to be understood. A change to game code
updates the implementation file; a change to a rule updates the rule file, and the
implementation file only if the code changed with it.

**Audience:** both the human owner and any AI assistant picking up work on the game.

## How this folder is organized

One rule file per topic. **Every rule file has the same four-part shape** (the owner's "raw
data on top, explanations after" request):

0. **Reference (decided data & math)** — the terse, authoritative dump at the **top** of the
   file: the decided values, catalogs (name + what each does), and formulas/math, with **no
   rationale**. This is the "what we have, raw" layer — read this first to know the numbers; read
   Ruleset below for *why*. Where a value is still a placeholder it's marked 🟡 here too.
   **Exact formulas go FIRST, in a `### Formulas` block at the very top of this section**
   (owner's rule): any file that computes something — a health/stamina pool, move speed, a
   damage/soak line, a price, an XP cost — opens with the literal formula (`Health max = …`),
   marked 🟡 if the numbers aren't locked, so the math is never buried in prose. A reader
   should get every formula the system uses without scrolling past the first screen.
1. **Ruleset** — the design: the rule as currently decided (or the leading proposal, if not
   yet locked), and the reasoning behind it. This is the "what should happen / why" layer.
2. **Open questions** — what's still undecided, deferred, or waiting on the owner: a fork with (at
   least) two named directions, framed and ready for a decision.
3. **Expansion ideas & risks** — the informal, ongoing "notebook" section: unprompted proposals
   for making a system richer (not yet a decision, not even necessarily a good idea — a place to
   park it before it's lost), and named risks/problems with the *current* design as written (a
   thing that could go wrong or feel bad in play, not a missing number). Unlike "Open questions,"
   nothing here needs to be resolved before building — it's read, not blocking.

Status markers (used throughout, consistent with the old docs):
- ✅ **decided & built** — the rule is locked and the code implements it.
- ✅ **decided** / 🟡 **not built** — the rule is locked but code doesn't do it yet.
- 🟡 **placeholder** — code exists but the *numbers/balance* are not designed yet.
- ⬜ **planned** — not decided and not built.
- ❓→`Pn` — an open fork; see that topic file's "Open questions" section for the proposal.

**Balance is a first-class concern here, not an afterthought.** A 🟡 number is not "any
number that type-checks" — before marking a mechanic built, weigh how it interacts with the
rest of the system, whether it can be exploited or feel degenerate, and whether it holds up at
the *extremes* (a lopsided matchup, a maxed build) as well as the average case. When reasoning
alone can't settle it, **verify empirically** — a throwaway simulation over representative
scenarios, read the distribution, tune the constants against it (combat momentum, `combat.md`
D42, is the worked example). This is the owner's standing instruction for all new/changed work;
the full statement lives in `AGENTS.md`'s "Working agreement".

Topic files:

| File | Covers |
|---|---|
| [character.md](character.md) | Account↔Character split (+ server-wide units/country/timezone settings), identity, the 8 attributes + racial bases + creation point-buy + **skill-gated XP raises**, the 7 races + **signature talents**, **body/weight/height/age/shape**, physical & mental state, likes/dislikes, movement speed, approval lifecycle, the creation wizard |
| [skills.md](skills.md) | The skill-tree model, learn-by-doing growth, Roles, the **XP economy** (skill-gated attribute raises), talents + their requirement types, the skill panel |
| [combat.md](combat.md) | The core d100 test (shared by every system), difficulty ladder, Success Levels, opposed tests + criticals/fumbles, **Health pool + hit-location trauma tally** (replaces Wounds), Soak + **armour ✕ weapon-type**, Downed, Fate points, combat styles + counter-play, named moves, **auto-resolve v1 / manual later**, positioning+terrain (future), Smackdown (sparring/duel/trial, armed & unarmed) |
| [world-travel.md](world-travel.md) | The location graph, travel, Action Points, living locations (weather/events/discoveries/stats), the game clock & conditions, travel encounters (multi-approach challenges), the chronicle |
| [items-equipment.md](items-equipment.md) | The item catalog, equipment slots, the carried pack, the stash (stored items), equip rules, encumbrance, **quality tiers**, **material composition** |
| [economy.md](economy.md) | Currencies, per-race currency/exchange (future), pricing, haggle × reputation |
| [flavor-progression.md](flavor-progression.md) | Deed (personality) traits, Stress→**insanity**, the "texture" menu (scars, cold, vice, hunger, combat morale) |
| [factions.md](factions.md) | Factions + per-character **reputation**, tiers, racial baselines, relation-spillover, what rep gates |
| [conversations.md](conversations.md) | **Dialogue** as a durable multi-step event: options gated on / awarding traits/rep/checks, memory, quests |
| [professions.md](professions.md) | **Foraging** (identification + misidentification), **fishing**, **gardening**, **cooking** (flavor/texture/likes) |
| [npcs.md](npcs.md) | **NPCs** = `ownerId:null` Characters: seeding script, hourly behavior CRON, trade, teaming, conversation |
| [games.md](games.md) | **Gaming tables**: games several players play together (the table, its clock, what is public and what is private); **tavern blackjack** (draft) |
| [images.md](images.md) | **Optional art** for events/places/characters: text-first with graceful fallback, place variants keyed on weather/time-of-day, **art sets** (AI / handmade / none per player), **playing cards drawn in layers** (presentation, not a mechanic), **where art lives** (small files in git, the rest in R2 behind memory + disk caches) |

Engineering conventions that are *not* game rules (tech stack, concurrency model, file layout,
how commands/components/services are wired) stay in the root [`AGENTS.md`](../AGENTS.md) —
this folder is about *what the game is*, not *how the bot is built*.

---

## Design pillars ✅ (locked — everything below must serve these)

From the working agreement with the owner (Ravandel): the simulation underneath should be
**deep and realistic**, with plenty of room to min-max; the surface a casual player touches
should stay **simple** (pick a few things, press a few buttons). Concretely:

1. **One mechanic: d100, roll-under.** Everything risky is the same test — see combat.md's
   "Core test" section. Your **Effective** skill *is* your % up to ~95; past 100 it's
   **Mastery**.
2. **Roles + learn-by-doing, not levels.** A role (guard, tavern keeper, craftsman…) is your
   identity, chosen ~once. Skills rise through use. Points bought with skill-ups/quests buy
   talents. No XP-level treadmill, no WHFRP career ladder.
3. **Gritty but not cruel.** A legible Health pool with **hit locations** (R12 — not the old low
   Wounds pool), real injuries, fast decisive fights — but **no permanent death** in the server
   game. Losing costs time and setback, never the character.
4. **Persistent & asynchronous.** A living server, not a sit-down session. Actions cost
   **Action Points** (uncapped, accrue hourly) — nobody is "at the table."
5. **Flavor-rich realism.** Systems a lean game would cut — Stress→Madness, scars,
   reputation, cold — are *features* here. They must always stay auto-managed for casuals.
6. **Two layers, one contract.** Casual = race + role + name, then stance + button. Deep =
   manual points, loadouts, called shots, treatments, trade. **The bot always has a sensible
   default for every single choice** — if a system can't be auto-resolved to a reasonable
   default, it isn't finished. When proposing a mechanic, state how it appears in *both*
   layers; if it can only exist in the deep layer, it must be skippable with a good default.

Not 1:1 WHFRP: percentile tests and the gritty low-HP tone are borrowed, the rest (roles
instead of careers, use-based skill growth, no permanent death, uncapped async Action Points)
is the owner's own design. This project is a **modified version of BtWD canon**: diverging is
the owner's call, but getting a canon fact wrong by accident is not — say so when unsure. The
full sourced canon lives in the owner's separate lore project (not in this repo).

## Setting — Beyond the Western Deep

*Beyond the Western Deep* (BtWD) by Alex Kain & Rachel Bennett: a **low-fantasy**, medieval-ish
world of anthropomorphic animal nations — **no magic** (see skills.md's "Magic stance"), an
"anthropomorphic *Game of Thrones*": fragile peace, political backstabbing, racial tension,
history written by the victors. The continent is **Dunia**: the **Four Kingdoms** (Aisling/
canid, Sunsgrove/tamian+lutren, Navran/vulpin, Kishar/felis) plus two **stateless** peoples
(ermehn, polcan). The calendar runs the *Era of Reason* then the *Civilized Era* (the comic
opens in CE 249).

**The setting's core wound:** the Canid of Aisling fabricated the **Ermehn War**, drove the
Ermehn from their homeland into the Northern Wastes, and still hunt them; the exiled Ermehn
(e.g. the revived Sratha-din) resist. This tension is the natural seed for faction reputation
(flavor-progression.md) and quest content once the Imperator starts authoring it.

Each race also has its own canon **currency** — canid obsidian chips, tamian amber drops,
lutren pearl flakes, vulpin silver coins, felis gold — reserved for economy.md's future
regional-currency/exchange layer, not the single shared currency the game ships with today.

Seven playable races: `canid, ermehn, felis, lutren, polcan, tamian, vulpin` — see
character.md for their mechanical modifiers. The niches in that table (militaristic Aisling
army, Kishar scholars, Sunsgrove scouts/seafarers, Navran cosmopolitans/nomads, stateless
exiles, stateless raiders) are a *design* starting point informed by canon, not a lore
citation — verify specifics against the owner's canon docs before stating them as fact. Two
canon proper nouns worth remembering if quest/dialogue content (conversations.md) ever names a
place or institution: Kishar/felis's scholarly landmark **the Spire of Gair**, and Navran/
vulpin's governing body **the Council**.

## Relationship to the rest of ToscheBot

This ruleset **is** ToscheBot's server-RPG game model — not a separate game. It replaces the
placeholder attributes/skills/combat that the bot shipped with while the ruleset was being
designed (root `CLAUDE.md`'s old "Phase 7" framing). A **separate, later** pen-and-paper
voice-chat campaign (`DECISIONS.md` D9) is out of scope here and shares no models with this.

The world is run by the **bot** (exploration, travel, encounters) plus the **Imperator**
(the owner, as admin — authors quests/rewards by hand). The AI persona (Tosch) is
**flavor/narration only** and never decides outcomes — dice and rules decide, the AI describes.

## Status at a glance

The cross-system status — what is built, what has no consumer yet, what is design-only — lives
in the repo-root `AGENTS.md` ("Status") and [`PLAN.md`](../PLAN.md), so it is kept in one place. *(This
section used to carry its own summary; it described 2026-07-05 and still listed the duel
engine, NPC seeding, foraging and dialogue as unbuilt after all four had shipped.)*

Per system: see each topic file's "Reference" section for the decided data/math at a glance,
its `implementation/` file for the precise ✅/🟡/⬜ breakdown, and its "Open questions" section
for what's still waiting on the owner.

---

## Decision log

Numbered decisions that are locked (design **R#**, mirroring the old `RPG/CLAUDE.md`'s log;
bot-engineering **D#** entries that are pure infrastructure, not game rules, live in root
`DECISIONS.md` and aren't duplicated here). Each topic file links back to the entries relevant to
it; this table is the chronological master list.

| # | Decision | Where it lives now |
|---|---|---|
| R1 | d100 roll-under with Success Levels is the core resolution. | combat.md |
| R2 | Career-based progression, no XP levels — superseded by R7 (Roles). | skills.md |
| R3 | Gritty low-HP combat (Wounds in single/low-double digits; Fate points). *(pool reframed → legible Health + hit locations by R12.)* | combat.md |
| R4 | Low fantasy = no player spellcasting. | README (pillars) |
| R5 | This project is the real ruleset for ToscheBot's server-RPG; ships into ToscheBot. | README |
| R6 | Bot-run world + Imperator-authored quests; AI = flavor/narration only, never outcomes. | README |
| R7 | Progression = fixed Roles + learn-by-doing skills + points-for-talents. | skills.md |
| R8 | No permanent death: 0 Health (or a vital critical injury — R12) = Downed → infirmary → recovery, not AP loss. | combat.md |
| R9 | Flavor-rich attrition (Stress→Madness + texture systems) is a pillar. | flavor-progression.md |
| R10 | Core math = the summed skill-tree model; AV (never "AP") for armour; ~~Wounds keep Willpower at half weight~~ *(dropped by R12 — a legible Health pool needs no Willpower padding)*; a connecting hit deals ≥1 damage; real-stakes PvP needs button-consent. | skills.md, combat.md |
| R11 | The skill-tree model (R10) is BUILT in ToscheBot (2026-07-05) — structure locked, numbers still 🟡. | skills.md |
| D12 | Account ↔ Character split; currencies/ELO live per character. | character.md |
| D13 | Characters have an approval lifecycle (draft→pending→approved/rejected). | character.md |
| D15 | Action Points: no cap, accrue hourly even while busy. | world-travel.md |
| D16 | (superseded by D51) Smackdown had two tiers: for-fun sparring vs the serious duel. | combat.md |
| D19 | One currency (`deltradaCoins`) until the economy layer exists. | economy.md |
| D20 | Character creation is a step-driven wizard over the draft doc. | character.md |
| D21 | The world is a data-driven location graph with a travel-encounter seam. | world-travel.md |
| D25 | Eight attributes with hardcoded racial bases + a creation point-buy. | character.md |
| D26 | Travel encounters are multi-approach challenges resolved by d100 checks. | world-travel.md |
| D27 | Account-level settings on `Account`; `/profile` = account, `/character view` = sheet. | character.md |
| D28 | Inventory & equipment prototype (WHFRP-flavored). | items-equipment.md |
| D31 | Locations live: static catalog + dynamic `LocationState` + derived presence. | world-travel.md |
| D32 | Persistence follows access pattern: embed bounded+hot-path, split unbounded. | skills.md, items-equipment.md |
| D33 | Owned items are two-tier: embedded carried pack + a separate `Item` collection (the stash). | items-equipment.md |
| D34 | Skills are arbitrary-depth trees in code; a character stores a sparse flat node map. | skills.md |
| R12 | Drop the low "Wounds" pool for an intuitive **Health-points pool** (never split per location — a per-location trauma **tally** drives critical injuries instead, limbs ~50%/vitals ~30% thresholds). | combat.md, character.md |
| R13 | **Attribute growth is skill-gated + XP-bought**: training attribute-tied skills unlocks buying *that* attribute with XP; XP also buys talents. | skills.md, character.md |
| R14 | **Conversations** are durable multi-step dialogue sessions; options gate on checks/traits/rep/items and award traits/rep/flags. | conversations.md |
| R15 | **Factions & reputation** — per-character public standing (racial baselines, relation-spillover) gates prices/access/quests/dialogue. | factions.md |
| R16 | **Peaceful professions** (foraging/fishing/gardening/cooking) = skill-tree gather→produce loops; foraged items can be **unidentified & misidentified**. | professions.md |
| R17 | **Food model** — flavor/texture/hidden-trait stats + **likes/dislikes** drive a dish's benefit; meals are dynamically-composed instances. | professions.md, character.md |
| R18 | **NPCs** = `ownerId:null` Characters simulated by an hourly behavior CRON; seeding script; trade, teaming, conversation. | npcs.md |
| R19 | **Account settings are server-wide** (units metric-in-DB/imperial-on-display, country, timezone), not game-scoped. | character.md |
| R20 | **Character body & condition** — weight/height → derived body-shape (**Size dropped**), age affects stats, physical & mental state, movement speed. | character.md |
| R21 | **Fate points** (reroll / dodge knockout) and **Stress → insanity points** (treatment-only removal; gaining risks a mental disadvantage); **criticals/fumbles on doubles** adopted. | combat.md, flavor-progression.md |
| R22 | **Racial signature talents** always applied to checks/combat (check affinity and/or a special effect). | character.md |
| R23 | **Item quality is a universal 0–4 tier NUMBER; the display NAME is resolved per item family** (a sword's "Masterwork" ≠ a fish's "Prize Catch"). | items-equipment.md |
| R24 | **Combat resolution v1 = auto-resolve** (pre-fight stance/style/target menu, one narrated pass, no per-round input); **manual turn-by-turn control is a later, additive upgrade**, not v1. | combat.md |
| R25 | **Positioning grid + terrain tags** (cramped rooms block 2H weapons, sand hinders footwork styles) — designed direction, explicitly deferred until after R24's manual mode exists. | combat.md |
| R26 | **Images are optional art** for events/places/characters — code renders text-first and includes an image only if it resolves (never breaks when absent); places carry **variants keyed on weather + time-of-day** (D31 world state), picked most-specific-first with graceful fallback; the id→image mapping is a code catalog (D10), not filenames in the DB. | images.md |
| D39 | **Health/Stamina max are attribute-derived** (Constitution-led, 2×; Strength/Willpower a lesser 1× nudge each on Health, Willpower alone on Stamina) — closes the `recalculateMaxResources` seam. Constants tuned so a raceless/unallocated draft matches the old flat defaults (Health 20/Stamina 10). | character.md |
| D58 | **Activities never expire; every one has an in-character exit** that is never better than its worst choice (the climber lets go, the talker insults, the fighter yields). The owner can end a stuck one. | world-travel.md, conversations.md |
| D59 | **One command to know**: the `/play` hub links to the pack, skills and fighting style; the fighting-style panel asks one question, with tactics behind a button. | world-travel.md, combat.md |
| D60 | **A shop is a merchant NPC** — its pack is the stall, its coins the till. Buy at value, sell at half; unidentified finds do not sell, mislabeled ones sell by their label. The stall resets each game day. | economy.md, npcs.md |
| — | **The overall mental-health gauge term is Sanity** (owner, 2026-07-07) — `Sanity = MENTAL_MAX − Stress`; the gauge/mechanic itself is still ⬜. | character.md |

New decisions get the next free number in whichever series makes sense (a design call →
next `R#`; keep this table and the topic file in sync in the same change) and are recorded in
the relevant topic file's Ruleset section, then indexed here.

## Open forks awaiting the owner

The old `RPG/Propositions.md` numbered forks (`P5`…`P18`, `P-skilltree`, `P-combat`, …) are
folded into each topic file's "Open questions" section, next to the rule they'd change, instead
of living on a separate decision board. `P-skilltree` is resolved (→ R11/D34); architecture forks
`P1`–`P4` are resolved (→ R5/R6/R7, see README above). Search a topic file's "Open questions" for
a `Pn` tag to find the original framing preserved. The `Pn` tags are just historical labels now —
the source files that defined them no longer exist (see below).

## Cross-cutting expansion ideas & risks

Per-topic ideas/risks live in each file's own "Expansion ideas & risks" section. A few don't
belong to one file — they're about how the systems interact:

- **Content-authoring bottleneck is the real scaling limit, not code.** R14 (conversations), R16
  (professions), R18 (NPCs) and R15 (factions) all lean on the Imperator hand-authoring trees,
  dialogue, roster entries and quests — a single person. Before building all four, consider which
  gives the most *playable content per hour authored*: a generic system that reuses the same 3
  dialogue nodes for every merchant NPC beats 10 bespoke trees nobody has time to write.
- **Five meters now describe "who a character is"**: deed traits (flavor-progression.md),
  faction reputation (factions.md), Stress/insanity (flavor-progression.md), likes/dislikes and
  physical/mental state (character.md). They're deliberately kept conceptually distinct (inner
  deeds vs public standing vs mental wear vs taste vs body), but nothing stops two of them
  drifting into overlapping mechanical effects if authored independently (e.g. does a disliked
  meal *also* nudge Stress, or only satisfaction?). Worth a single arbitration pass once 2–3 of
  them are actually built, rather than each file inventing its own rule for the boundary.
- **Casual-UI overload** — this batch alone adds combat styles + hit locations + named moves,
  reputation, dialogue options, profession gather-loops, and NPC interactions, each with its own
  buttons/selects. Individually each stays inside the two-layer contract (README pillar 6), but a
  hub screen showing all of them at once for one location risks becoming unreadable. Worth an
  explicit UI budget per screen (e.g. "no more than 5 primary buttons, rest behind a submenu")
  once 2–3 of these systems actually render side by side.
- **Self-driving economy is the riskiest coupling.** If NPC-produced goods (npcs.md) actually
  stock merchant shelves (economy.md) that professions (professions.md) also harvest from and
  factions (factions.md) price-modify, that's four systems whose *numbers* all lean on each
  other; a bug or an unbalanced rate in any one can starve or flood the whole loop. Recommend
  building each with a hard hand-authored fallback/cap first (a shop that never truly empties,
  a harvest rate that can't be zeroed by griefing) before trusting the chain end-to-end.

---

## Superseded sources (deleted — verified fully migrated first)

The following files predated this folder, were fully folded into it, and were **deleted on
2026-07-05** after a full content audit confirmed nothing substantive was lost (a couple of
loose canon nouns — "Dogged" as the polcan signature trait, felis's "Spire of Gair" landmark,
vulpin/Navran's "the Council" — were ported into this folder's files first; see character.md's
race table and this file's "Setting" section):

- `RPG/CLAUDE.md`, `RPG/Ruleset.md`, `RPG/Propositions.md`, `RPG/Examples.md`, `RPG/memory/` —
  the original design-project workspace. Fully folded into this folder's topic files.
- `RPG_SYSTEM.md` (repo root) — the original implementation-tracking doc. Fully folded into
  this folder's `implementation/` files.

If you find a citation anywhere (root `DECISIONS.md`, a topic file's prose) still
pointing at a path under `RPG/` or at `RPG_SYSTEM.md`, it's a stale reference from before the
deletion — the content it pointed to is here, in the relevant topic file, not lost.

> **2026-11-10:** the owner restored the original workspace as **`Ruleset/RPG/`** — a local,
> gitignored, **read-only archive** (it is not in the GitHub repo). It is frozen at 2026-07-02
> and stops at R10: it still describes Wounds, careers and "nothing is coded yet". **Nothing in
> it is current** — not its rules, not its `CLAUDE.md`, not its `memory/`. Where it disagrees
> with a topic file in this folder, the topic file wins. Use it only to look up how a decision
> was originally framed.

Root `AGENTS.md` still owns the bot's engineering conventions, and root `DECISIONS.md` the decision log for
non-game infrastructure calls (D1–D11, D14, D17, D18, D22–D24, D29, D30 and similar) — those
never moved.
