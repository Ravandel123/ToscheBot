# assets/images — art the bot's renderer draws ON

Repo-committed images used by the compositing pipeline (`src/game/images/`, D46):
map bases, avatar frames, board/piece art. Every file here is referenced by an
entry in the `IMAGE_ASSETS` catalog (`src/game/images/assets.ts`) — id, relative
path, and optional named anchor coordinates. Add the file and the catalog entry
in the same commit; a test validates that every catalog entry's file exists.

Only **small** files belong here (card layers, suit symbols, anything a test
reads). Large art — backgrounds, the dealer, portraits — lives in the owner's
Cloudflare R2 bucket and is fetched into a local cache (D66, `Ruleset/images.md`
§Open questions, hosting). Never commit a large picture: git keeps it for ever.

Fonts live next door in `assets/fonts/` and are auto-registered by
`src/game/images/fonts.ts`.
