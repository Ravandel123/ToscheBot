# Images — optional art for events, places & characters

See [README.md](README.md) for the legend. This is a **presentation** topic (how the game
*looks*), not a mechanic — nothing here changes a roll or an outcome. It exists so that when
art is added it drops into a system that already expects it, and so the game never breaks when
art is **absent**.

---

> **What is built:** [implementation/images.md](implementation/images.md). This file holds only the rules.

## Reference (decided data & math)

- **Images are OPTIONAL, everywhere.** Every image is a garnish on top of the text that already
  carries the meaning (an embed still reads correctly with no picture). The code must **tolerate
  a missing image** — no crash, no broken-link, no empty embed: it silently falls back to
  text-only. (Owner's rule.)
- **What gets art:** *most* **events**, **places** (locations), and **characters** (player
  characters, NPCs, Spire champions). Not everything needs it; coverage is best-effort content.
- **Places have VARIATIONS, selected by world state**, not one fixed picture:
  - **weather** (the location's current weather spell — world-travel.md/D31),
  - **time of day / night vs day** (the game clock — world-travel.md/D31),
  - room to add more axes later (season, running event, danger tier).
- **Selection is best-effort with graceful degradation:** pick the most specific variant that
  exists (place + weather + time), fall back to a less specific one (place + time → place →
  nothing). A missing specific variant is normal, never an error.
- **Ids, not filenames, in the DB** (D10): a stored doc references content by stable slug; the
  actual image (URL/attachment/file) is resolved from a code-side catalog at render time, so art
  can be re-pointed or added without touching stored data.
- **COMPOSITING (layered images) is a distinct, planned capability** (owner's ask): beyond picking
  *one* picture, the bot must be able to **stack images** — draw overlays on a base at **(x, y)
  coordinates** and upload the result as one attachment. The named example: a **map** base with an
  **X / marker** placed at a character's current coordinates; the owner plans much wider use (party
  tokens on a map, weather/status overlays on a portrait, damage pips on a body diagram, an equipped
  item layered on a paper-doll). Same optional-with-fallback rule: if compositing isn't available or
  a layer is missing, degrade to the base image (or text). 🟡 The rendering seam is built and
  verified on Sparkedhost (D46) — see Ruleset §Compositing; no art catalog or consumer yet.
- **Who made a picture matters** (owner, 2026-12-02): every file is tagged AI or handmade,
  and each player picks all / handmade only / none — see §Art sets. Playing cards are built
  from layers, never generated whole — see §Playing cards.
- **Already present today:** a player character carries an optional `identity.avatarUrl` (shown
  as an embed thumbnail, blank = none) — the first, working instance of "optional image + text
  fallback". The compositing *seam* also exists (D46); place/event/NPC/champion art, variation
  selection, and every actual compositing consumer are still ⬜ not built.

---

## Ruleset

### Optional, always ✅ direction (owner)
The owner's explicit rule: art is **added over time**, so the game must be fully playable with
**zero** images and get progressively richer as pictures are dropped in — never blocked waiting
for an artist. Concretely this means: every place/event/character render is written **text-first**,
and the image is an *addition* the renderer includes **only if it resolves**. A missing image is
the expected default, handled the same way an empty optional field is (like `avatarUrl` already
is on the character sheet), not an exceptional case that logs or breaks layout.

### Places vary with the world ✅ direction (owner)
A location is not one static picture. The same plaza looks different in rain vs sun, at night vs
midday — and the game already tracks both: D31 gives each location a current **weather spell** and
a **game clock** (world-travel.md). So a place's image is chosen from a small set of **variants
keyed on that world state**, picking the most specific one that exists and degrading gracefully
when it doesn't. This makes the world feel alive *reusing state the game already computes* — no
new tracking, just art keyed on the weather/time it already knows. The axis set is open-ended
(season, active event, danger tier could all key variants later) but weather + time-of-day is the
starting pair the owner named.

### Compositing — layered images & coordinate markers ✅ direction (owner) / 🟡 seam built (D46)
Selection (above) picks *one* finished picture. **Compositing** builds a new picture at render
time by stacking layers, so the image can show **live game state a static asset never could**.
The owner's driving example: a **map** with an **X marking where a character is**, computed from
the character's location — the marker's (x, y) comes from data, not from a pre-drawn file.

The framework (design):
- **A layer stack.** A composite is a **base layer** (a map, a portrait, a body silhouette) plus an
  ordered list of **overlays**, each an image (or generated shape/text) placed at a coordinate with
  a size/anchor/rotation/opacity. Rendered top-to-bottom into one raster, uploaded as a single
  Discord **attachment** (`AttachmentBuilder`), then referenced by the embed like any image.
- **A named coordinate model, not raw pixels.** Overlay positions are authored against the base's
  own coordinate space (ideally **named anchor points** baked into the base's catalog entry — e.g. a
  map lists `locations: { plaza: {x,y}, jetty: {x,y}, … }`), so a character at `plaza` resolves to
  that anchor. Raw pixel (x, y) is the fallback for free placement (a token dropped anywhere). This
  keeps content authoring in *game* terms ("at the plaza") and survives an art re-draw (re-map the
  anchors once, every marker follows) — the D10 discipline applied to positions, not just files.
- **A pure `composite(spec) → image` seam. 🟡 Built (D46/D47):** `game/images/composite.ts` on
  `@napi-rs/canvas`. `composite({ base, layers })` takes a base (image path/URL/bytes, or a blank
  canvas `{width, height, color?}`) and a `CompositeLayer[]` (`image` with
  width/height/opacity/rotate/center-anchor, `marker`, `text`, `rect`) and returns a flattened
  PNG buffer; the game code builds the spec from state and never touches pixels directly.
  Discord-agnostic — a caller wraps the buffer in an `AttachmentBuilder`. The named anchor table
  lives in the asset catalog (`assets.ts`, D47) — still empty of entries, but the mechanism is
  in place; raw pixel `{x,y}` remains the free-placement fallback, exactly as designed.
- **Optional & cached.** A thrown error from `composite()` (rendering lib unavailable, bad
  source) must be caught by the caller and degrade to the base image (or text), per the
  always-optional rule — `composite()` itself does not swallow errors. **Verified working on
  Sparkedhost**, not just locally/CI, via the owner-only `h!imagetest` smoke-test command (renders
  a self-contained fixture, no art needed — re-run after any host change). Caching is NOT built:
  because a composite is deterministic from its spec, identical specs (same map + same positions)
  *could* be cached (keyed on a spec hash) to avoid re-rendering every `/play` — worth adding once
  a real consumer's render cost is measured, not before.

This is the one image topic that is a *capability*, not just art delivery: it turns images into a
**readout of state** (a live map, a marked body, a paper-doll), which is why the owner flags it as
needed infrastructure rather than a nice-to-have garnish.

### Art sets — AI art, handmade art, no art ✅ direction (owner, 2026-12-02) / 🟡 shape
Some members do not want to see AI-generated pictures. Every picture therefore records
**who made it**, and each player chooses what they are shown. Nothing is built yet; this is
the shape the code must take from the first piece of art on, so it never has to be
retrofitted.

- **Every asset file is tagged** in the catalog: `by: 'ai'` or `by: 'human'`. One asset id
  may have both files — a handmade piece added later sits beside the AI one; nothing is
  renamed and no stored data changes.
- **A per-account setting `art`** (server-wide, like units), three values 🟡:

  | Value | Shows |
  |---|---|
  | `all` (default 🟡) | the handmade file if there is one, else the AI one |
  | `handmade` | handmade files only; where none exists, the **placeholder** |
  | `none` | no decorative pictures at all — text, and the drawn game pieces below |

- **Placeholders are drawn by code**, never generated: a plain frame, a shape, a name. When
  someone draws the real piece (or lets their work be used), it is added as a `human` file
  and replaces the placeholder for everyone who chose `handmade` — a catalog edit, nothing
  else.
- **Game information is never only a picture.** Cards, totals and outcomes are always in
  the text as well, so `none` loses nothing but looks.

**The hard part: a public message has one picture for everyone.** A table message is seen
by the whole channel, so it cannot follow each viewer's setting. 🟡 Proposed:
1. A public message is painted in the **server's default set** (an owner setting).
2. Every public game message has a **🖼️ My view** button: it answers privately with the
   same picture in the clicker's own set (or the text only, for `none`). That private copy
   does not update by itself; pressing again shows the newest state.
3. If the owner prefers it: a table whose seated players include anyone on `handmade` is
   painted in the handmade set for everyone, since they are the ones who must look at it.

Private panels (`/play`, the pack, a portrait on a profile) simply follow the viewer's
setting.

### Playing cards — drawn in layers 🟡 (owner's idea, 2026-12-02)
Cards are not 52 finished pictures. A card is **put together when it is drawn**, from a few
parts, so a new deck style is a handful of files and the numbers can never be wrong:

| Layer | What | Comes from |
|---|---|---|
| 1. Blank | The card shape: paper, frame, rounded corners | asset `card.blank` (any set) — or drawn by code |
| 2. Index | Rank (A, 2…10, J, Q, K) and a small suit symbol in two opposite corners | **always code** — the bundled font and the suit symbol |
| 3. Pips (A–10) | The suit symbol repeated as many times as the rank, at fixed spots | symbol asset `card.pip.<suit>`, placed by a code table of positions — or a drawn shape |
| 3. Court (J, Q, K) | A portrait in the window of the card | asset `card.court.<suit>.<rank>` — or a placeholder: a large letter over the suit symbol |
| Back | The reverse, for the dealer's hidden card | asset `card.back` — or the drawn lattice of today |

Rules:
- **No text or numbers come from a generator.** Generated pictures get counts and letters
  wrong; ranks, indices and pip counts are always drawn by code.
- **Pip positions are a fixed table** (the classic layouts: 2 in a column, 3 in a column,
  4 in the corners …; the lower half turned upside down), so a six always shows six.
- **Every layer has a drawn fallback**, so the deck works with no files at all — that is
  also the `none` set and the placeholder of the `handmade` set.
- **Suits from the setting** 🟡: Paws, Leaves, Fish, Acorns (the owner's sketch). Four
  colours rather than two red/two black, so suits read apart at phone size. One idea: each
  suit's court is one of the peoples (e.g. Fish — lutren, Acorns — tamian), so the deck is
  Deltrada's own.
- **One master size** (about 200×280 px), cached per set and card; the table picture scales
  and turns the cached card, it does not redraw it.

What an artist (or a generator) is asked for — each on a transparent background, no text:
the blank, four suit symbols, the back, and the court portraits. Court portraits are the
expensive part (12 in one consistent style); a first deck can do with placeholders and add
portraits one suit at a time.

### Why a code-side catalog, not filenames in the DB (D10)
Following the project's content-vs-state split: the DB stores only *which* place/event/character
(a stable id it already stores), never *which file*. The mapping id → image (and id + weather +
time → variant) lives in a code catalog resolved at render time. Adding art or re-pointing a
broken link is then a catalog edit shipped with a deploy — no migration, and a stored doc from
before the art existed renders identically (just text) until the catalog gains an entry.

---

## Open questions

- **Hosting — changed by D66 (owner, 2026-12-02):** large art lives in a **Cloudflare R2**
  bucket, not in git; the repo keeps only small files the code needs to run and test (fonts,
  card layers such as suit symbols). The bot fetches a remote file on first use into a local
  cache and draws from there; a missing or unreachable file falls back to the drawn
  placeholder (§Art sets), so a render never fails. A used key never changes. 🟡 Open: a
  public bucket (no secret on the bot, Discord can show a link directly) or a private one
  (keys in `.env`); where the cache lives on the host; whether to fetch everything at
  start-up or each file on first use. The D46 text below stays for its reasons only.
- ~~**Hosting / delivery**~~ **Decided (D46, 2026-07-11), replaced for large art by D66:** split by *purpose*, not one global
  choice. Anything the bot's own renderer draws layers **ON** (map bases, avatar-frame overlays,
  board/piece art) is **repo-committed** under `assets/images/`, resolved by a code-side catalog
  (id → relative path, D10) and loaded by local path — the render happens inside a request, so it
  must not gain a network dependency for art that ships with the code anyway. Purely-linked,
  non-composited art (a plain `setImage`, no layers) may stay external since Discord fetches it
  directly — prefer **GitHub raw links** (already owned, versioned, free) over a generic host like
  imgur (hotlink throttling / anonymous-upload purges make it unreliable for art a live feature
  depends on). A character's `avatarUrl` (Discord CDN, user-supplied) is the one deliberate
  remote `ImageSource` *inside* a composite (e.g. a border over a player's avatar) — a failed load
  there must be caught by the caller and degrade to the base/no-overlay, never crash the command.
- **Embed image vs thumbnail** — a place probably wants a large `setImage`, a character a small
  `setThumbnail`; is that per content-type fixed, or a catalog field?
- **Variant key shape** — is the place-variant lookup a structured key (`{weather, timeOfDay}`) or
  a flat composed slug (`plaza__rain__night`)? And the fallback order when a specific variant is
  missing (weather+time → time → base → none) — confirm the precedence.
- **Per-character art for NPCs/champions** — Spire champions (D37/combat.md) and NPCs (npcs.md,
  `ownerId:null`) have no `avatarUrl` field; do they reuse the same field, or resolve art from a
  code catalog by their content id (they're code content, not player-authored)?
- **How many axes are worth it** — weather + day/night is the owner's ask; season/event/danger are
  tempting but each multiplies the art an artist must produce. Cap the axes to what art actually
  exists for, so the matrix never demands pictures nobody will draw.
- ~~**Compositing rendering library**~~ **Decided (D46): `@napi-rs/canvas`.** Chosen over `sharp`
  (great at image-on-image blending, but no real drawing API for the marker/shape case) and `jimp`
  (pure-JS safety net, but slow and weak at drawing) because it has an actual 2D canvas API
  (arcs/text/shapes, not just compositing) and ships prebuilt native binaries — no system Cairo,
  the historical pain with the older `canvas` package. **Verified on the actual host, not just
  locally/CI**, via `h!imagetest` — confirmed working on Sparkedhost (2026-07-11); re-run it after
  any host change. If a future host can't load it, `jimp` is the documented fallback — the whole
  dependency is isolated behind `composite()`, so swapping libraries touches one file.
- **Coordinate authoring** (§Compositing) — named anchors baked into each base's catalog entry
  (authoring in game terms, survives art re-draws) vs raw pixel coordinates (free placement). Likely
  both (anchors for known points like locations, raw for dropped tokens); confirm the `CompositeSpec`
  shape and whether coordinates are absolute px or normalized 0–1 (resolution-independent).

---

## Expansion ideas & risks

**Risks:**
- **Art matrix explosion.** Every variation axis *multiplies* the pictures needed (5 places × 4
  weathers × 2 times = 40 images). The graceful-fallback rule is the mitigation — most cells can
  stay empty and degrade to a base image — but the catalog should make "just one base image per
  place" the easy default and variants the opt-in, so coverage can grow one cell at a time.
- **External-URL rot.** If art is remote URLs (option a), a host going down silently blanks images
  server-wide. The optional-with-fallback rule means the game still *works*, but a periodic
  link-check (or committing assets, option b) avoids a slow decay of the art.

**Expansion ideas:**
- **Reuse the variant selector for ambient flavor**, not just static art: the same
  weather/time-keyed lookup could pick a matching *flavor line* or embed color, so a rainy-night
  plaza reads different in words even before any picture exists — art and prose sharing one
  world-state key.
- **Event art as a one-shot spectacle** — a rare location event (world-travel.md) firing with a
  dedicated image makes it feel like an occasion; cheap payoff reusing the event system already
  built.
