# RELEASE: what goes to him next, and what is missing

Owner: test and release lead. How a file leaves the house: `docs/GATE.md`. Tools: `tools/release.mjs` (build and check), `tools/fullrun.mjs` (the bot climbs from
the cover to the closing card, three times, page closed and opened in the middle of every place), `tools/play.mjs` (playtests from pictures only,
[guide](playtests/README.md)), `tools/perf.mjs` ([numbers](PERF.md)). Finished files: `/home/claude/releases/`.

## PARTIAL 1: title, prologue, I-1, I-2, I-3, closing card with the postcard
Target: a candidate at the latest 13:00 on the 23rd. Looked at 10:10. All four places are on main since 09:57, and the bot climbs from the cover to the
closing card and back to the cover.

| Place | Playable to the end | Finished art, ink / colour | Bot: dry · browser | Page closed and opened | Nonsense, 5 min | Only the fox | Numbers | Owner |
|---|---|---|---|---|---|---|---|---|
| Title and cover | yes | yes | yes · yes | yes | yes | – | – | ui |
| Prologue | yes | yes / yes | yes · yes | yes | yes | nothing to solve | open | prologue |
| I-1 Trailhead | yes | yes / nearly (see below) | yes · yes | yes | yes | reaches the end | open | a1s1 |
| I-2 Shrine | yes | yes / last pass going on | yes · yes | yes | yes | reaches the end | open | a1s2 |
| I-3 Grove | yes | yes / last pass going on | yes · up to step 21, then the bot could not turn the fan; repaired, not repeated yet | yes | yes | reaches the end | open | a1s3 |
| Closing card, postcard | yes | yes | yes · yes | – | – | – | – | release |

Main is played without a browser after every landing (watcher, about 90 s); `tools/land.sh` plays every place that was changed before it lands.

**Seen, not repaired yet**
- I-1, looking stone C: the sky ends in a hard vertical edge where the unnamed part begins. (a1s1)
- Nudges sit in a paper whose right third is empty; the act card breaks a sentence in the middle. (ui, told 10:00)
- A player who never hesitates sees the first colour after about 2 min 15 s; GATE A4 wants 3 minutes for a real one. The playtests will tell.
- Title on this machine: 6 to 32 s under full load, not measured in a quiet moment yet. (engine)

**Still open besides the places:** two blindfold playtests (A4) · pictures 1920x1080 and the first flood (A5) and numbers (A6): `node tools/release.mjs --evidence FILE`
· soak, 10 minutes (A3) · the message ([draft](releases/partial-1.message.md)) · bundle and build outside of this container (A10, the lead).
Japanese (A8): [list](releases/partial-1.japanese.md), reviewed by the Japanese editor (REVIEW-JA.md).
