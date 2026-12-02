# PLAN.md — the plan the owner and the assistant agreed on

This file holds only what was **decided together**. Nothing here is the assistant's private
to-do list. How to read it:

- **Now** — the next things to build, written out concretely enough to start work.
- **Next** — the order after that, one line each. Details are written when a step moves up.
- **To decide** — proposals waiting for the owner's yes, no or change.
- **Known issues** — real, accepted, not scheduled.
- **Done** — what was finished, newest first.
- **Notes between assistants** — where Claude Code and Codex leave each other remarks.

Status marks: ✅ agreed · 🟡 proposed by the assistant, not yet confirmed by the owner.

To run something: *"Przeczytaj AGENTS.md i PLAN.md. Zrób N1."*

## Rules

1. **One system at a time.** A step is finished when it is playable on the live server.
2. **Unfinished = hidden.** No "coming soon" buttons, no skill trees nothing can train, no
   meter nothing spends. Hidden things stay in their catalogs, flagged, until they go live.
3. **Complex inside, one button outside.** A player who never opens a breakdown must still
   be able to play everything.
4. **Numbers are 🟡 until the owner signs off.** When balance is not obvious, simulate first
   and report the distribution.
5. **Done means:** `npm run build` + `lint` + `test` green, the matching `Ruleset/` file
   updated in the same change, `przewodnik.md` updated if the change touches anything it
   describes, and a note here if a slash definition changed (the owner runs
   `npm run deploy`).
6. **Git is the owner's.** The assistant edits files; the owner commits and pushes.

## Notes between assistants

Claude Code and Codex both work in this repository, never at once, and talk only here
(owner, 2026-12-02). How:

- One note = `- **YYYY-MM-DD · from → to · topic** — text`. Answer underneath, indented, with
  your own date and name. Keep it short; point to the file or section, do not copy it.
- Read the open notes before starting work; answer the ones addressed to you.
- A note is a remark, not a decision. When the owner decides, the result moves into Now /
  Next / To decide (or `DECISIONS.md`) and the note is deleted.
- Delete a note once it is answered and nothing is left to do.

Open notes:

- **2026-12-02 · Claude → Codex · blackjack rules** — the draft is in `Ruleset/games.md`
  ("Tavern blackjack", with nine open questions at the end). The owner wants your view
  before any code: especially simultaneous play vs seat order (Q2), who sits — account or
  character (Q1), and the clocks (Q3). Disagree freely; add a proposal if you have one.
- **2026-12-02 · Claude → Codex · art for the table** — `Ruleset/images.md` §Art sets and
  §Playing cards now say how art must arrive: every file tagged AI or handmade, no text or
  numbers inside a picture (code draws ranks and pips), transparent backgrounds for
  anything layered (the dealer, suit symbols, court portraits), one style per deck. The
  existing `assets/images/tavern-table-preview.png` counts as AI art. Large art goes to the
  owner's Cloudflare R2 bucket, not git (D66) — the preview is gitignored for that reason.

## Now

**The goal of this stretch (owner, 2026-11-16): get people playing together.** Two things
stood in the way: character creation was a hurdle before any fun, and almost everything in
the game is solo. The first try — citizens and a Liar's Dice table — was dropped before it
reached players (owner, 2026-12-02, see Done). The answer now is **tavern blackjack**: one
public table, an NPC dealer, no character needed. Its rules are agreed first, then built.

### N1. Agree the blackjack rules · owner (+ Codex's opinion)
The 🟡 draft is in `Ruleset/games.md` "Tavern blackjack", with nine open questions at the
end. Nothing is coded until the owner has answered them — the owner wants the shape fixed
so the code does not have to change later. When agreed: mark the rules ✅, add a
`DECISIONS.md` row if something structural changed (who sits, simultaneous play), and
write N2 out as build steps.

### N2. Prototype the tavern table for blackjack

- **Frame preview** · ✅ owner, 2026-12-02. Review one empty tavern table before adding
  anything to the scene. The preview is `assets/images/tavern-table-preview.png` (local only, gitignored —
  large art goes to R2, D66). The raised
  camera leaves a broad, clear tabletop and space for the dealer behind the far edge.
- **After the frame review** · 🟡. Try a dealer as a separate layer and make them the first
  NPC newcomers can meet. Mark fixed seats and show occupied ones with a Discord display
  name. Overlay dealt cards and the dealer's face-down card from the current game state.
  Cards are composed from layers (`Ruleset/images.md` §Playing cards): start with the
  drawn fallback of every layer, then swap in art as it arrives; layer rotation and scaling
  on the table. Check the planned
  maximum occupancy and a long hand at Discord phone size before deciding whether the
  cards need perspective distortion or the seats need character art.
- **Game direction** · 🟡. Ordinary blackjack at one public tavern table. Each player
  plays their own hand against the same dealer, with **Hit**, **Stand**, and a way to play
  another hand from the same message. The first version uses Discord display names and no
  stakes. Joining should work before character creation, and the full round should be
  playable with buttons. Show totals and outcomes in message text as well as on the table.
- **Art sets** · ✅ direction (owner, 2026-12-02), 🟡 shape. Before the first art enters the
  catalog: tag every file AI or handmade, add the account setting `art` (all / handmade /
  none) to `/profile`, and a "🖼️ My view" button on the public table message — see
  `Ruleset/images.md` §Art sets. Open: the default value, and how the public message
  chooses its set. Large art comes from the owner's R2 bucket through memory and disk caches
  (D66, `Ruleset/images.md` §Where art lives — built with the first art the table needs);
  served from the bucket's `r2.dev` address via `ART_BASE_URL` in `.env` (owner: no custom domain
  for now).
- **Later onboarding** · 🟡. The tavern is the first place to try something together. Offer
  a separate short path to the plaza and one conversation. Offer race selection when the
  player chooses to create a character. Settle the remaining table choices in "To decide"
  10–12 after playtesting.

### N3. Try the 2026-11-14 and 2026-11-30 work on the live bot · owner
Built and covered by tests, never run on Discord. After the owner ops at the bottom of
this file, check:

- **Unfinished activities.** Start a travel challenge, leave it, come back hours later: it
  is still there. Use another command meanwhile: it names what is unfinished and shows the
  step. Take the exit at "A cry from the river": back at the origin, +1 Cowardice.
  `h!session` lists the open sessions and ends one.
- **One command.** `/play` shows Pack / Skills / Fighting style buttons; each turns the
  hub into its panel, and "Back to /play" turns it back (also on panels opened by their own
  command). `/character combat` asks one question; "Tactics…" opens the full editor.
  `/character view` has a Refresh button anyone can press.
- **Challenge spam.** A second `/smackdown duel` within 30 s is refused; so is a challenge
  to someone who has not answered the last one.
- **The stall.** At the plaza in the morning or daytime, "Browse the market": buy, sell,
  buy back, empty the till. At night it is shut.
- **After the clean-up.** One travel challenge, one conversation, one purchase and one duel
  — the shared code under all of them was rewritten.
- **How it reads.** Whether the exit lines, the stall panel and the simple fighting panel
  feel right is for the owner to judge — the wording is a first draft.

## Next

3. **Stakes at the blackjack table** (then Double and Split), and citizens back if stakes
   need a character — if the first games ask for it ("To decide" 10–11).
4. **More table games after the blackjack prototype** — races with betting for the whole
   server, arm wrestling or a drinking contest for two, and battleships in the setting's
   colours. The order and any stakes are open ("To decide" 11–12).
5. **The merchant, second pass** · ✅ direction (owner, 2026-11-14). The plaza merchant is
   already an NPC character whose pack is the stall and whose coins are the till; his only
   behaviour is a daily reset. The owner wants merchants, then the other NPCs, to have a
   simple mind of their own. To settle first: 🟡 what a merchant does by himself (restock
   from other NPCs or a caravan, raise the price of what sells out, close when the till is
   empty); the shop numbers ("To decide" 7). Design it so the same routine shape serves the
   tavernkeeper and the guards.
6. **Action Points** — prices for travel, fights and gathering; the effort choice ("To
   decide" 2).
7. **Skill ratings** — "To decide" 3. Small code change, mostly a rule for new content.
8. **Stamina in combat** — each exchange costs Stamina by style; empty = "winded"; combat
   plans gain an "own Stamina below X %" rule. Simulate first. A good moment to split the
   duel engine into single steps (see Known issues).
9. **Fishing** — second gathering profession on the existing engine. A plain roll, not a
   minigame. Fish sell at the shop.
10. **Tavern drink** — `drink` goes live ("To decide" 5).

Later, unordered: NPCs acting behind the scenes (a real NPC-to-NPC economy replacing the
daily budget, NPC movement — the owner's flagship idea, needs its own design) · crafting ·
faction reputation · Stress/Sanity · hunger and thirst · XP, talents, Roles · combat depth
(hit locations, crits, manual turns) · travel-encounter stakes · ambient chat events · a
weekly co-op event · more locations, encounters and dialogue trees.

## To decide (owner)

**1. Starter kit.** Switched off on 2026-11-14 at the owner's request ("this needs a closer
look") — the mechanism stays, nothing is issued. To decide: whether a new character gets
anything at all, and what. Until then a new character has no gear and no coins, so the first
coins come from the Spire ladder (fought bare-handed) or from selling foraged finds. Options:
a small purse instead of items (🟡 30 coins — the player chooses at the stall), the old kit,
or nothing.

**2. Action Points — effort levels.**

| Effort | Cost | What happens |
|---|---|---|
| Quick | 1 AP | One roll, as today |
| Careful | 2 AP | One roll at +15 % |
| Long shift | 5 AP | Five quick rolls, one summary message |

Careful work teaches less with no new rule: skill gain is `2 × (1 − chance)`. Travel 1 AP,
a fight 1 AP. AP stays uncapped; the long shift is how a banked pile gets spent.

**3. Skill ratings.** Measured: an untrained character has 9 % on a standard Smithing task
and 30 % on a standard Athletics task (attribute weights sum to 0.3 vs 1.0); after 500 uses
a three-node path totals 46 points, a one-node skill 12. Proposal:

- **Rating.** Every task has a Rating — the skill total at which it is a coin flip.
  `chance = 50 + total − Rating`. Same engine as today, existing content unchanged.
- **Equal start.** Every skill's attribute weights sum to the same total (🟡 1.0).
- **Tasks live at their depth.** Basic tasks check the root (Rating 30–80, same band in
  every skill), specialist tasks a branch (80–160), expert tasks a leaf (160–260+). A
  one-node skill ends at the basic band; a deep tree keeps going.
- **Own-node floor.** Advanced content may require N points in its own node. A new leaf
  starts at 0 for everyone, so new content means new work even for a master.
- **No separate Mastery rule** (owner not convinced by "+1 Success Level per 20 over 100").
  Quality reads the margin (`total − Rating`) plus the roll's luck. The 5–95 clamp applies
  only where there is risk. A routine task far below the character's level (margin about
  +50 or more) is not rolled: automatic success, no learning.

| Uses | Days at 24 AP | Root | Branch | Leaf | Three-node total |
|---|---|---|---|---|---|
| 100 | 4 | 6 | 6 | 8 | 20 |
| 500 | 21 | 12 | 15 | 19 | 46 |
| 2,000 | 83 | 23 | 32 | 38 | 93 |
| 5,000 | 208 | 38 | 51 | 59 | 148 |
| 15,000 | 625 | 64 | 100 | 100 | 264 |

**4. Dutch Courage** (Honeyed Mead: +5 Willpower, −5 Perception, 2 h) — keep, change or drop.

**5. What a tavern drink does** (blocks step 10).

**6. `Ruleset/` clean-up, part two.** Done 2026-11-11: rules and implementation are in
separate files (`Ruleset/<topic>.md` vs `Ruleset/implementation/<topic>.md`), moved without
rewording. Still open:
- 🟡 Read each rule file once and remove what the split left behind: code paths and
  "built" notes inside rule text, and statements that are out of date. One topic at a time,
  starting with the one being built.
- `Ruleset/RPG/` (local, not in git, frozen at July 2026) — the owner deletes it, or keeps
  it as a private archive. Its content was checked against the topic files when it was
  first folded in.
- `Ruleset/TODO.md` — both its items are tracked here (To decide 3, "Later").

**7. Shop numbers.** First guesses, all 🟡: the merchant pays half of an item's value; the
till starts each day at 250 coins; the stock is 4 kinds of food and healing plus 10 pieces
of basic gear (list in `Ruleset/economy.md`). For scale: the Spire ladder pays 1,680 coins
in total per character, a foraged find is worth 1–12.

**8. What an exit costs.** Agreed: an exit is never better than the worst choice. The two
authored costs are first guesses: giving up at the fallen tree is free (failing there is
free too); backing away from the drowning stranger costs 1 Cowardice. Cutting a conversation
short costs nothing yet, because NPCs do not remember how they were treated.

**9. Fewer slash commands.** 🟡 Today: 8 player commands, several of them a second door to a
panel the `/play` hub already opens. Proposal — five commands: `/play` (the whole game),
`/character` (`create`, `view [user]`), `/profile` (account: character list, switching the
active one, settings), `/smackdown duel`, `/leaderboard`. Three questions:
- Remove the duplicates — `/inventory`, `/character skills`, `/character combat`,
  `/character list`, `/character switch`, `/smackdown trial` — or keep some as shortcuts?
  (`/smackdown trial` also skips the location rule: the hub offers the arena only at the
  Spire, the command works anywhere.)
- Where the stash lives once `/stash` goes: (a) a button in the pack panel, usable anywhere
  as today, or (b) a place in the world the character has to return to (needs a rule; today
  no rule says the stash is reachable from anywhere — it just is).
- Keep `/smackdown duel`, or rename it `/duel`.

Needs `npm run deploy` when built.

**10. Citizens — what is still open.** Decided (owner, 2026-11-16): a citizen is made from
one race choice, carries the server nickname, lives at the tavern and does nothing but sit
at tables. Built, then removed with the Liar's Dice table on 2026-12-02 — the first
blackjack table seats accounts, not characters. Comes back when something needs a
character (stakes, the first steps in town). Still 🟡:
- Whether a citizen may walk the town's districts, and what happens when it leaves one
  (the owner: "we will add it later, if at all").
- Whether a citizen starts with coins, and how many — only matters once tables have stakes.
- Whether a citizen shows in "who is here" at the tavern (today: no, only approved
  characters and NPCs do).
- A full character can still be made directly with `/character create`; keep that, or send
  everyone through the citizen step.

**11. The game table — what is still open.** The blackjack rules themselves are in
`Ruleset/games.md` (N1). Around them, still 🟡:
- Also opening tables from `/play` at the tavern, or only from the board.
- Whether sitting down should require the character to be at a place in the world. Today:
  no, so nothing stands between a newcomer and the first game.
- Table talk: a thread under each table (proposed, not built), or leave it to other
  channels.
- Stakes: tables for coins, tables "for honour" without stakes, or both. Games between
  players only move coins around; games against the house need a house edge and a daily
  limit, or they become a coin tap.
- Stats do not affect table games (proposed), so a citizen is never at a disadvantage.
  Later exception worth having: cheating as a skill, with a risk of being caught — a reason
  to become a full character.
- Rewards besides coins: a leaderboard per game (leaderboards are already data-driven),
  titles.
- One table per player at a time; how many tables may be open at once.

**12. Which games next.** Tavern blackjack is first (N1–N2). 🟡 Candidates after it, with
the proposed order:
1. **Races with betting** — the whole server bets, the bot plays an animation (GIFs are
   built). Least effort for a player; fits a weekly event.
2. **Arm wrestling / a drinking contest** — "push on or fold" for two.
3. **Battleships** in the setting's colours (lutren ships against polcan raiders) — the
   owner's idea. Proposed later, not first: long, two players only, little for spectators.
4. **Liar's Dice** — built once and dropped (2026-12-02); its code is kept outside the repo
   in the owner's archive if it is ever wanted back.
Every game is an original take on its genre, with its own name and look from the setting.

**13. Ruleset review, 2026-11-15 — attributes, races, creation.** 🟡 all, from reading
`character.md`, `skills.md` and what the code computes:
- **What each attribute does today.** Agility: melee attack, defence, initiative,
  Athletics. Constitution: Soak, Health ×2. Strength: +1 damage per full 10, carry weight.
  Perception: initiative, Awareness, foraging. Charisma: conversations. Intelligence:
  foraging and identifying. Willpower: +1 Health per 10. Dexterity: nothing.
- **Agility is overloaded** — it decides hitting, not being hit, and who starts. Proposal:
  base defence on something else (parry from the weapon skill; dodge from Agility as a
  style of its own).
- **Dexterity and Willpower are traps** at creation today. Proposal: the wizard says what
  each attribute does now, and players get a free re-allocation when those systems arrive.
- **Bonus breakpoints.** The bonus is `floor(x / 10)`, so points between tens are wasted
  for Strength and Constitution, and a racial −5 (25 → 20) costs nothing while +5 (25 → 30)
  gives a full step. Proposal: show the breakpoints in the wizard; decide whether the
  asymmetry is wanted.
- **Race barely matters mechanically** (±5 beside 50 free points). Proposal: do not raise
  the numbers; give each race one signature trait on the existing check-affinity mechanism.
- **Presets instead of Roles for now**: three or four buttons (Fighter, Scout, Talker,
  Balanced) that spend the 50 points; manual allocation stays for those who want it.
- **Weight, height and age stay description only.** An age curve makes everyone pick
  "prime"; a Health bonus from weight makes everyone pick the heaviest frame.
- **Attribute growth without an XP shop**: an attribute rises by 1 by itself when the
  points in the skills that use it reach a threshold; XP is left for talents only.
- **A skill tree exists only once an activity trains it** — the target of ~30 trees is not
  a launch list.
- Rename the abbreviation `END` (Constitution) to `CON`.

**14. Things to drop or put off, from the same review.** 🟡 all:
- **Hit locations** — in a fight that resolves by itself the player never chooses where to
  strike; keep them in the narration only.
- **Fate points** — a reroll needs a decision mid-fight, which an automatic fight does not
  have. Either they act by themselves ("second wind" once a day) or they go.
- **Move speed as a travel cost** — a slow race would pay more for every road and be worse
  at everything. Keep speed for chases and escapes only.
- **Likes and dislikes on four axes** — keep favourite food only, once cooking exists.
- **Too many bars**: Health, Stamina, Action Points, Stress/Sanity, hunger, thirst, Fate,
  XP. Proposal: hunger and thirst become one state ("fed / hungry"), at most three bars
  visible.

**15. Things to add, from the same review.** 🟡 all:
- **One way to help each other, earlier than planned** (besides tables): tending a downed
  player, or lending a hand at someone's travel challenge.
- **A consequence for being downed.** Today 0 Health costs only the wait; the owner has
  said penalties are coming. Without them a fight has no stake.

**16. Unlocking the game step by step** (owner, 2026-11-16: "so it is not too much at
once — things unlock and appear one by one"). ✅ direction, 🟡 shape:
- **A catalog of unlocks** (`game/data/unlocks.ts`): each entry names what it opens (a hub
  action, a panel, a shortcut, a command path) and the condition that opens it. The hub and
  the panels show only what is unlocked; everything else is hidden, not greyed out.
- **Conditions are read from what the player already has wherever possible**, not stored:
  "has an approved character" → travel and the arena; "has been to the riverbank" →
  foraging; "owns an item" → the pack shortcut; "has fought once" → the fighting style.
  This needs no migration, cannot drift, and existing players see everything at once
  because their characters already meet the conditions.
- **Only milestones the data cannot show are stored** — a small sparse list on the
  **account** (`Account.milestones`, e.g. "finished a first table", "opened the stash
  once"). On the account, not the character: they describe what the *player* has learned,
  so a second character does not have to learn the buttons again.
- **An unlock announces itself once**: a "🔓 New: …" line on top of the hub the first time
  it appears (the announcement is the stored milestone).
- **`/profile` shows the list**: what is open, and for the next one or two locked things a
  hint of how to get there ("Get recognized by the Imperator to leave the tavern").
- To agree: the order. A first proposal — newcomer: the table only → approved: travel, talk,
  the stall → first trip: foraging → first find: pack and stash → first fight or the
  Spire: fighting style and the ladder → skills panel after the first skill point.
- Fits Rule 2 ("unfinished = hidden"): the same filter hides what is not built and what is
  not yet unlocked.

## Known issues

- **Left over from the 2026-11-30 audit** (the rest was fixed, see Done). Each is rare at
  this scale; worth doing before stakes or a wider opening:
  - *Answering in time.* The activity router reads the session and the participants before
    the first answer; `/play` paths, petition submit and the duel challenge also do a few
    reads first. Fine while the database answers in milliseconds; on a slow Atlas moment
    the player sees "interaction failed" although the action happened.
  - *Partial writes.* A duel saves damage, training and the record as separate writes; the
    Spire pays its reward before moving the rung (a crash between them can pay twice on a
    rematch); foraging spends AP before granting; regen and the shop reset mark the
    hour/day as done before doing the work; the scheduler lets a slow job overlap its next
    run. Before stakes: operation keys and tests that crash after the first write.
  - *Tactics editor.* Two quick edits of the same plan can overwrite each other.
  - *Backups.* Taken collection by collection while the game runs, and kept only in
    `#espionage`. Owner: rehearse a restore into a separate database once, and keep a copy
    outside Discord. The restore now refuses a malformed dump before touching anything.
  - *Owner to decide:* which channels may be sent to the AI model (today: every message in
    `tosche-office`, name triggers anywhere, ambient replies anywhere not silent); and
    whether `#espionage` should see edited and deleted messages from private channels.

- **Duel engine resolves a whole fight in one function.** Group fights and manual turns
  need it split into single steps. Planned alongside step 8.
- **Fight narration runs under the fighters' locks** (30–45 s). The outcome is already
  saved first; the only effect is "character is busy" for the participants meanwhile.
- **Session state has no version.** A deploy that changes an activity's state shape can
  confuse a session in progress. Deploy when nobody is mid-activity, or read old shapes
  tolerantly.
- **Both bots answer in `tosche-office`** and on ambient chance when the test bot runs on
  the shared server.
- **Two players can talk to the same NPC at once.** Fine while dialogue does not change NPC
  state.
- **A character parked in an activity cannot be touched.** Sessions never expire, so a
  player can leave a character busy for good. Harmless today (duels need consent). Once
  something can target a character without consent — theft, an NPC attack — being busy
  must not be a shield.
- **A new character has no gear** while the starter kit is off (To decide 1).
- **One unexplained test failure.** On 2026-11-14 one run of eight failed three tests in
  one file; it was the first run after hours idle and took half again as long, and the next
  seven passed. Probably a timeout on a cold start. If it shows up in CI, find the file.

## Done

- **2026-12-02** — **Liar's Dice and citizens removed; blackjack drafted.** The owner chose
  tavern blackjack as the first table game (simpler on Discord: no private panels, playable
  alone, everyone acts at once). The Liar's Dice table, the `h!tables` board and the citizen
  door were taken out before reaching players; everything else from 2026-11-16 and
  2026-11-30 stays (step-guarded buttons, petition ids, the account lock, the audit fixes).
  The removed code is archived outside the repo (`d:\tmp\toschebot-liars-dice-archive`).
  Drafted: the blackjack rules (`Ruleset/games.md`), art sets and layered cards
  (`Ruleset/images.md`), D64–D65, and "Notes between assistants" in this file. No slash
  definition changed; no migration.

- **2026-11-30** — **Fixes from an outside audit.** Activity buttons name their step, so an
  old button cannot act on a later step; an exit loses to a step taken meanwhile; a
  finished journey is counted and chronicled once, however often "finish" is clicked.
  Tables: a click is acknowledged before anything is stored; a move or a join after the
  deadline loses to the clock; a failed timer tries again without replacing a newer turn's
  timer; the table message is painted through
  one queue (newest state wins, failed edits retried); `h!session` paints an ended table
  closed; a table whose storing fails takes its message down; private dice name the round;
  `/play` links straight to the table. Accounts: switching characters holds both
  characters' locks, citizens and new characters are created one at a time per account,
  and a refused switch is said out loud. Decree buttons carry a petition id, so an old
  decree cannot decide a resubmitted petition. Duel challenges: two challengers can no
  longer both get through, an answer to an old card no longer clears a newer one, and a
  card older than 10 minutes cannot be accepted. Moderation says when it could NOT delete a
  message. Bot replies never ping @everyone, @here or roles; the AI pings nobody, answers
  one message at a time per channel and only to its name as a whole word. `ENV_FILE`
  pointing at a missing file now stops the bot instead of falling back. Restore checks
  the dump before wiping anything. No slash definition changed; no migration.

- **2026-11-16** — **Citizens and the first gaming table.** Someone without a character
  presses a table's button, picks a people and is a citizen: the server nickname, the
  tavern, no stats needed. `h!tables` posts the board; a table is one public message
  (seats, bids, whose move, countdown) with private dice on a button. Liar's Dice for 2–6
  players in a base form, no stakes; a turn lasts 90 s, an unstarted table 10 min; timers
  survive a restart. A seated character is busy and `/play` points to the table. "Draft"
  now reads "Citizen". No slash definition changed.

- **2026-11-14** — Code clean-up after a review of the whole codebase, behaviour unchanged:
  the shared steps of every character action in one helper (`_characterAction.ts`, used by
  travel, forage, talk, trade, the stall, inventory and stash); shared message pieces in
  `lib/discord.ts`; one narrator for duels and the ladder; shared parts of the challenge and
  dialogue handlers; comments without decision numbers, old plan phases or `RPG/` paths
  (the rule is now in `CLAUDE.md`). Fixed on the way: "Back to /play" leads to an unfinished
  activity like `/play` does; the starter-kit path acknowledges before it waits for the lock;
  the duel narrator no longer reads names by key order; services decide "did it change?"
  from `matchedCount`. Quantities read the same everywhere ("Healer's Poultice ×2").
- **2026-11-14** — `CLAUDE.md` slimmed from 44 KB to 23 KB: the decision log (D1–D60) now
  lives only in `DECISIONS.md`; `CLAUDE.md` keeps the working rules and gained a "Keeping
  the code clean" section. Two lint rules enforce the shared row and `ephemeral` helpers.
- **2026-11-14** — Activities never expire and every one has an in-character exit;
  `h!session` for the owner. Hub shortcuts, the two-level fighting-style panel, Refresh on
  the public sheet, the duel-challenge spam guard. The first shop: the plaza merchant
  trades from his own pack and purse. Starter kit switched off.
- **2026-11-11** — `Ruleset/` split into rule files and `Ruleset/implementation/`.
  `przewodnik.md` rewritten from scratch; keeping it current is now a rule in `CLAUDE.md`.
- **2026-11-11** — Regeneration catches up after downtime (hours missed while offline are
  paid at startup; capped at a week). `AI_TRIGGER_NAMES` lets the test bot answer to its
  own name. Docs tidied: `AUDIT.md` and `STATE.md` folded into `CLAUDE.md` and this file.
- **2026-11-11** — Groundwork: modifier layer with timed effects; `npm run migrate`.
- **2026-11-11** — Steps 1–3: repeated-discovery bug fixed; unbuilt hub actions, unused
  skill trees and Stamina hidden; duels and trials save before narrating and write records;
  `/smackdown sparring` and Elo removed; "Enter the arena" at the Spire; starter kit;
  database connect retry at startup; real seed roster moved to a gitignored file.
- **2026-11-10** — Full review of the project; plan rebuilt.
- **Earlier (July 2026)** — everything listed under "Status" in `CLAUDE.md`.

**Owner ops outstanding:**
- `npm run deploy` — `/smackdown` lost `sparring`, `/leaderboard` has new categories,
  `/character combat` has a new description.
- `h!backup`, then `npm run migrate` once on the live database — drops the old sparring
  record fields and the session time limit. Until it runs, sessions that were open before
  the update can still vanish; new ones cannot.
- `npm run seed-npcs` on the live database if it has no NPCs yet — the stall needs the
  merchant character to exist.
- If a Liar's Dice table was ever opened on the live bot, end it with `h!session` before
  deploying this version (its handler is gone).
