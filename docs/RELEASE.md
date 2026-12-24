# RELEASE: what goes to him next, and what is missing

Owner: test and release lead. How a file leaves the house: `docs/GATE.md`. Tools: `tools/release.mjs` (build and check), `tools/fullrun.mjs` (the bot climbs from
the cover to the closing card, three times, page closed and opened in the middle of every place), `tools/play.mjs` (playtests from pictures only,
[guide](playtests/README.md)), `tools/perf.mjs` ([numbers](PERF.md)). Finished files: `/home/claude/releases/`.

## PARTIAL 1: title, prologue, I-1, I-2, I-3, closing card with the postcard

**Candidate 2 stands since 10:47: `/home/claude/releases/kotonoha-partial-1-rc2.html`, 2.51 MB, commit 54a20a7,
sha256 94bfa9347f2dd2286ca7a032b3714d6709448229da6505888c244f2728a4e96b.** It passes: one file, no address, no request, offline, sandboxed frame without
localStorage, no sound system, closing card and postcard; three full climbs in a row with real clicks (83 each, page closed and opened in the middle of every
place, 10:47 to 11:01). Playtesters can start on it: [guide](playtests/README.md). It is not the file that goes out: the places are still being polished, so the last
candidate is made after the playtests.

| Place | Playable to the end | Finished art, ink / colour (my view, the keeper judges) | Real clicks on candidate 2 | Page closed and opened | Nonsense, 5 min, dry (09:50, merged tree) | Only the fox, dry (09:50) | Over budget (candidate 1, busy machine, limits in PERF.md) | Owner |
|---|---|---|---|---|---|---|---|---|
| Title and cover | yes | yes | 3 of 3 | yes | – | – | title after 15 to 30 s under load 20; quiet: not measured | ui, engine |
| Prologue | yes | yes / yes | 3 of 3 | yes | no error | nothing to solve | build 549 ms, one block 111 ms | prologue |
| I-1 Trailhead | yes | yes / yes, small notes below | 3 of 3 | yes | no error | reaches the end | 4 uploads in play | a1s1 |
| I-2 Shrine | yes | yes / yes | 3 of 3 | yes | no error | reaches the end | 13 uploads in play, 402 KB kept per visit | a1s2 |
| I-3 Grove | yes | yes / yes | 3 of 3 | yes | no error | reaches the end | build 649 ms, blocks 95 and 85 ms | a1s3 |
| Closing card, postcard | yes | yes | 3 of 3 | – | – | – | – | release |

All places: draw calls 30 to 54, triangles 94k to 162k, 1.6 full-screen passes, no compile, no read-back. Bytes per frame are over the limit in perf.mjs (17 to 55 KB,
limit 4) but 3.4 to 4.7 KB in `dry.mjs --garbage`; the keeper's probe decides, it is running.
Main is played without a browser after every landing (about 90 s); `tools/land.sh` plays every place that was changed before it lands.

**Known, not repaired yet**
- Small windows (640x360): on the cover the line about sound lies over "Open" and takes the click. (ui, told 10:22)
- I-1 from looking stone C: the unnamed part of the sky begins with a hard vertical edge. (a1s1)
- A player who never hesitates sees the first colour after about 2 min 15 s; GATE A4 wants 3 minutes for a real one. The playtests will tell.

**Still open:** two blindfold playtests (A4) and one with open eyes · ten minutes of nonsense in the browser on the candidate (A3), running · pictures 1920x1080, film
strip of the first flood (A5) and the keeper's probe (A6), running, all into `/home/claude/releases/kotonoha-partial-1-rc2/` · the message
([draft](releases/partial-1.message.md)) · bundle and build outside of this container (A10, the lead).
Japanese (A8): [list](releases/partial-1.japanese.md), reviewed by the Japanese editor (REVIEW-JA.md).

## The whole game and the gift (since 18:30 on 23 Dec)
- `node tools/release.mjs gift` builds all places of `src/game/climb.ts` (no closing card: the game has a real ending). `node tools/fullrun.mjs --release gift --file x.html` climbs from the cover to the window, closes and opens the page once in every place and once after the ending, and writes how loud each place is. `--dry` does the same without a browser in about ten minutes.
- `node tools/ending.mjs x.html [--from a4s3]`: makes her copy from the finished file as he does, plays it with the bot from test/saves-whole to the last picture. `release.mjs` runs it for every candidate of the whole game.
- `node tools/giftcheck.mjs x.html --name Kateřina --from Petr` walks the way of the giver in a real browser: the page behind `#giver`, her name in katakana, colours, words, a drawn line, "Make the gift", her file, her cover; then the same inside a frame that hands out files through `window.claude` (Claude's viewer, capability `downloads`).
- **Detours** (docs/EXPANSION.md): `tools/releases.json` → `gift` → `"detours"` lists the ones that are finished (`["a1d"]` or `"all"`; `--detours a1d,a3d` for one time). A detour that is not in the file has no fork either: the road is as it was. `node tools/fullrun.mjs --release gift` walks the road, `… --detours` every long way round that is in the tree, both close and open the page at every fork.
- In a play file a step that ends with `&` must not be interrupted (she carries something that a closed page forgets).
