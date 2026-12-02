# Games — gaming tables and the games played at them

Games several players play together at one table. The point is company, not progression: a
table needs no stats, so a newcomer sits down as an equal.

> **Status (2026-12-02):** nothing is built. The first table, Liar's Dice, was built and then
> dropped before it reached players (`DECISIONS.md`); its lessons are kept under "The table".
> **Tavern blackjack** below is a 🟡 draft for the owner and the assistants to agree on
> before any code is written. Its implementation file is created with the first code.

---

## Reference (decided data & math)

### The table (lessons from the first build, still valid)

| Rule | Value |
|---|---|
| The message | One public message is the game; everyone watches it change |
| Private information | Only as an answer to that player's own click — nothing private can be pushed |
| Stats | Have no effect at a table |
| Clock | A table always has a deadline; a player who does not act is not waited for |
| Walking away | Allowed at any moment; never better than staying |

### Tavern blackjack 🟡 draft — every value open

| Rule | Proposed value |
|---|---|
| Table | One permanent table in a games channel (later: more, or one per location) |
| Seats | **5** around the near edge of the table picture |
| Who sits | Any Discord member — **no character needed** while there are no stakes |
| Deck | One 52-card deck, **shuffled fresh every round** (nothing to count, nothing to store) |
| Card values | 2–10 as printed; J, Q, K = 10; A = 1 or 11, whichever is better |
| Deal | Every seated player two cards face up; the dealer one up, one down |
| Blackjack | Ace + a ten-value card as the first two cards; beats any other 21 |
| Dealer's peek | With an Ace or a ten-value card showing, the dealer checks for blackjack at once; if it is there, the round ends before anyone acts |
| Player choices | **Hit** or **Stand**. Reaching 21 stands by itself; going over 21 (bust) loses at once |
| Not in the first version | Double, Split, Insurance, Surrender — they matter only with stakes |
| Turn order | **None: every player acts at the same time** within one round clock |
| Round clock | **45 s**; a player who has not stood when it runs out stands with what they hold |
| Dealer | Plays after everyone has stood or busted: draws to 16, **stands on every 17** |
| Outcome | Win / lose / push (a tie) per player, against the dealer only |
| Between rounds | A short pause (**15 s**) to sit down or leave, then the next deal; nobody seated ⇒ the table rests until someone sits |
| An empty seat | A player who did not press anything for **2 rounds** in a row is stood up |
| Leaving mid-round | Allowed; the hand counts as lost |
| Score (no stakes) | Per player: hands won, blackjacks, best streak — shown on the table and later on `/profile` |

---

## Ruleset

### The table ✅ (owner, 2026-11-16; kept after Liar's Dice was dropped)
A table is public: everything all players may know is on one message for the whole server
to watch. Discord shows a private message only as an answer to that player's own click, so
a game at a table follows one rule: *what changes on another player's move is public*.

**Why a table has a clock when solo activities do not.** A solo activity waits for ever,
because waiting gains nothing. At a table one absent player would hold everyone else.

**Why stats do not count.** The table is the door for people who have not made a full
character. A newcomer must never be the weaker player there.

### Tavern blackjack 🟡 draft (owner's choice of game, 2026-12-02)
The house game of the tavern: everyone at the table plays their own hand against the same
dealer, the first NPC a newcomer meets. Chosen over Liar's Dice because it is simpler in
every way that matters on Discord:

- **Nothing is hidden from the table** except the dealer's face-down card, so the whole
  game lives on the public message — no private panels.
- **One person can play.** The dealer is always there, so the table is never waiting for
  a second player.
- **Players do not wait for each other.** A player's choice does not change anyone else's
  hand, so everyone acts at once; one round takes under a minute.

**The round, step by step (proposed):**

1. *Resting.* No one seated: the message shows the empty table and a **Sit down** button.
2. *Between rounds* (15 s). Seated players see the countdown; others may sit down, seated
   ones may **Leave**. Every seated player pressing **Deal** starts the round early.
3. *Deal.* Two cards to each seat, two to the dealer (one face down). The dealer peeks.
4. *Players act* (45 s). Each seat shows its cards and total. **Hit** and **Stand** act on
   the clicker's own seat; a seat that stood or busted is marked.
5. *Dealer plays.* The hidden card turns; the dealer draws to 17.
6. *Results.* Each seat is marked won / lost / push; the scores update; back to step 2.

**Why fresh shuffling every round.** Card counting is a real skill only with stakes, and a
shoe that lasts across rounds is state that a restart must keep. A fresh deck per round
makes every round independent.

**Why no Double or Split yet.** Both exist to change the bet. Without stakes they only add
buttons. Split also turns one seat into two hands, which the picture and the text must then
show — worth doing once there is something to win.

**What a newcomer sees.** The dealer is an NPC with a name and a few lines (greeting,
blackjack, bust). Text shows the totals and the outcome in words too, so the game reads on
a phone and with images switched off ([images.md](images.md)).

---

## Open questions (owner — and a second opinion from Codex is welcome)

1. **Who sits:** a Discord account (proposed while there are no stakes), or a character
   (needed once coins are at stake — coins belong to characters).
2. **Simultaneous play** (proposed) or turns in seat order like a real table.
3. **The clocks:** 45 s to act, 15 s between rounds, 2 idle rounds before a seat is freed.
4. **Dealer rule:** stand on every 17 (proposed) or hit a soft 17 (better for the house).
5. **Peek** for blackjack (proposed) or reveal only at the end.
6. **Score without stakes:** wins / blackjacks / streak per player (proposed), a
   leaderboard, nothing.
7. **The chronicle:** which moments earn a public line — a blackjack, five cards without
   busting, a long streak — or none, to keep it quiet.
8. **The name and the dealer:** a name for the game from the setting; who the dealer is.
9. **One table or several:** one permanent table (proposed), or anyone may open one.

## Expansion ideas & risks

- **Stakes** — the house edge comes from the rules themselves (it grows without Double and
  Split; simulate it before any price is set); a daily limit keeps it from being a coin tap.
  Then Double and Split.
- **Cheating as a skill** — a full character could mark a card, with a risk of being caught.
- **More games on the same table code**: races with betting for the whole server, arm
  wrestling or a drinking contest for two, battleships in the setting's colours. The order
  is in `PLAN.md`.
- **Risk: Discord's edit limit.** Five players clicking at once produce five changes in a
  second; the message must show the newest state and drop the ones in between (the first
  build's paint queue did exactly this).
- **Risk: picture size on a phone.** Five seats with five or six cards each must stay
  readable at phone width; the text line per seat is the fallback.
