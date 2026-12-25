# Performance

Kept by the performance lead. Date, commit, command, before → after; what is not known is said. The machine has two cores for twenty people and more, so everything here is processor time unless it says "clock". Since the restart on 24 December, 18:11, it has another processor: milliseconds of the 23rd and the 24th cannot be compared.

## Main beside rc2 and rc5 (25 December, 05:37 to 06:44)

What a finished picture costs, painted by Mesa on one thread at 1920x1080, processor time, the cheapest of four pictures. Main and rc2: two rounds and more, main first at a73dcbb1 (lights, answers, colour in Act III), then at 615b379e (word in the hand, I-D too: same triangles, same draw calls). rc5: one round only, so its numbers may be too high. The machine was busy (load 14 to 28) and single runs lay up to half above the lowest; the lowest one counts, because a busy machine only ever adds. No real graphics card has been measured. The limit is 1.25 times rc2.

| place | rc2, ms blank / colour | rc5 | main | main : rc2 | rc5 : rc2 | draw calls in Chrome, rc2 → main | bytes per picture in Chrome, rc2 → main |
|---|---|---|---|---|---|---|---|
| I-4 | 669 / 948 | 774 / 1194 | 586 / 873 | **0.88 / 0.92** | 1.16 / 1.26 | 66 → 52 | 6,742 → 11,774 |
| II-1 | 933 / 974 | 1079 / 1064 | 839 / 853 | **0.90 / 0.88** | 1.16 / 1.09 | 59 → 55 | 17,169 → 10,499 |
| II-3 | 696 / 844 | 804 / 1030 | 694 / 687 | **1.00 / 0.81** | 1.16 / 1.22 | 68 → 67 | 18,314 → 16,596 |
| III-3 | 628 / 627 | 830 / 980 | 638 / 616 | **1.02 / 0.98** | 1.32 / 1.56 | 50 → 54 | 6,281 → 13,678 |
| III-4 | 774 / 794 | 964 / 995 | 763 / 801 | **0.99 / 1.01** | 1.25 / 1.25 | 71 → 69 | 6,208 → 8,584 |
| IV-1 | 1070 / 1075 | 1420 / 1469 | 910 / 1015 | **0.85 / 0.94** | 1.33 / 1.37 | 51 → 54 | 6,917 → 7,392 |

Draw calls and bytes from Chrome (`perf.mjs --quick`, main at a73dcbb1; rc2 on the 24th, table below): no compiles, no read-backs, JavaScript at most 0.67 ms (median) and 1.60 ms (95 %, II-3). Every place is over the 4 KB of B8, as in rc2; I-4, III-3 and III-4 need more bytes than then. The limit of 80 draw calls holds everywhere.

Places and moments that rc2 does not have (as they stand, one round; the dearest picture of rc2 above is 1,075 ms):

| moment | main, ms | rc5, ms | draw calls | triangles |
|---|---|---|---|---|
| II-D, the word before the moon | 674 | not in it | 48 | 251,149 |
| II-D, at the noodle stall | 1,021 | 1,097 | 58 | 264,251 |
| III-D, the ring round the summit | 809 | not in it | 33 | 137,991 |

In Chrome II-D has 53 draw calls and 15,277 bytes, III-D 53 and 11,789. III-D still has one block of 101 ms while it is built (limit 50).

**Why main is cheaper than rc5 although it shows more:** what stands in front is painted first (`src/core/order.ts`). Until then the ground came before everything that stands on it. Times that a pixel of the world is worked out, on average over the picture (counted at 960x540, not timed): I-4 1.40 → 1.05, II-3 1.53 → 1.25, III-4 1.33 → 0.83. More is hardly to be had: 0.88, 0.85 and 0.67 of the picture are covered at all. The print and the wet ground also work out only what is seen. Old and new order were compared pixel by pixel in 19 places, blank and in colour: at most 0.35 % of the pixels differ (III-2), single dots and thin lines where two surfaces touch.

## All places in Chrome: tonight's file (24 December)

`node tools/perf.mjs --quick --file Kotonoha-giver.html` (= kotonoha-gift-rc2, commit 6353998, sha256 984d4f59…), 19:24 to 19:58, load up to 30, sound worker running. `--quick`: the real Chrome with a graphics card that does nothing and a beat of its own, sixty pictures a second with pauses in between, so the code is as warm as on a computer that keeps up. Each row is the worst of three states (blank, during a flood, everything named). Full-screen passes: 2.06 everywhere (limit 3). About 0.6 to 1 KB of the bytes is made by the tool.

<!-- perf -->
| place | draw calls | triangles | JavaScript ms, median | 95 % | bytes per picture | buffers sent, most in one picture | compiles | read-backs | work of the change of place, ms | longest block, ms |
|---|---|---|---|---|---|---|---|---|---|---|
| prologue | 31 | 160,402 | 0.18 | 0.51 | 4435 | 0 | 0 | 0 | 219 | 18 |
| a1s1 | 44 | 161,325 | 0.43 | 1.05 | 2078 | 4 | 0 | 0 | 573 | 46 |
| a1s2 | 49 | 105,245 | 0.36 | 0.79 | 2580 | 0 | 0 | 0 | 193 | 23 |
| a1s3 | 34 | 96,274 | 0.34 | 0.64 | 2320 | 0 | 0 | 0 | 384 | 33 |
| a1s4 | 66 | 224,526 | 0.30 | 1.04 | 6742 | 5 | 0 | 0 | 353 | 54 |
| a1s5 | 51 | 155,576 | 0.52 | 0.79 | 4336 | 0 | 0 | 0 | 198 | 22 |
| a2f | 49 | 180,618 | 0.48 | 0.90 | 6349 | 0 | 0 | 0 | 313 | 65 |
| a2s1 | 59 | 167,689 | 0.57 | 0.99 | 17169 | 0 | 0 | 0 | 253 | 26 |
| a2s2 | 55 | 212,392 | 0.66 | 1.14 | 7332 | 10 | 0 | 0 | 300 | 27 |
| a2s3 | 68 | 146,566 | 1.08 | 1.74 | 18314 | 6 | 0 | 0 | 328 | 21 |
| a2s4 | 68 | 141,288 | 1.11 | 1.53 | 4543 | 0 | 0 | 0 | 242 | 32 |
| a3s1 | 37 | 112,933 | 0.15 | 0.41 | 6606 | 0 | 0 | 0 | 222 | 18 |
| a3s2 | 41 | 92,791 | 0.17 | 0.65 | 7050 | 0 | 0 | 0 | 190 | 11 |
| a3s3 | 50 | 130,042 | 0.68 | 1.18 | 6281 | 0 | 0 | 0 | 181 | 15 |
| a3s4 | 71 | 221,347 | 0.48 | 1.15 | 6208 | 0 | 0 | 0 | 221 | 13 |
| a4s1 | 51 | 180,964 | 0.49 | 1.08 | 6917 | 0 | 0 | 0 | 394 | 39 |
| a4s2 | 26 | 73,990 | 0.35 | 0.94 | 4584 | 0 | 0 | 0 | 348 | 44 |
| a4s3 | 47 | 116,722 | 0.58 | 0.93 | 8188 | 0 | 0 | 0 | 273 | 20 |
| a4s4 | 54 | 117,720 | 0.56 | 1.26 | 66436 | 6 | 0 | 0 | 535 | 83 |
| a4s4-bend | 70 | 156,484 | 0.54 | 0.98 | 12787 | 22 | 0 | 0 | 66 | 16 |
| a4s4-home | 30 | 93,253 | 0.16 | 0.51 | 2322 | 0 | 0 | 0 | 240 | 33 |
| a4s4-letter | 24 | 25,866 | 0.17 | 0.42 | 3094 | 0 | 0 | 0 | 167 | 43 |
<!-- /perf -->

**What is over a limit of docs/GATE.md B8, and would she feel it?**

- JavaScript: II-3 1.08 and II-4 1.11 ms (limit 1). No: 15 of the 16.7 ms of a picture are free, and no place needs more than 1.74 ms at 95 %.
- Bytes: I-1, I-2, I-3, IV-4 letter and window are under 4 KB. The others 4.3 to 8 KB, II-1 and II-3 17 to 18 KB in the first seconds. No: a collection every second or two, a fraction of a millisecond. IV-4 66 KB: only while the letter is painted and unfolds.
- Buffers: single events (a leaf falls, a frog's sign changes, the letter unfolds).
- Change of place: I-1 573 ms and IV-4 535 ms of work (limit 400), blocks of 54 to 83 ms in I-4, II-F and IV-4 (limit 50, the gift's limit is 150). It happens behind the ink or behind a cut.
- I-4 drew its still shadow map again in 61 % of the pictures, because the child never leaves its bucket alone. That is work for the graphics card all the time, and a weak laptop would have felt it. Cured on the 24th, not in tonight's file.
- "leaks 35 geometries" in IV-4 was the tool's mistake (IV-4 goes on to the bend by itself): 74 shapes after every visit.

One climb through all places in one game (`--climb --quick`, 23 December, 8fba9af): heap 13.9 → 28.7 MB, buffers 21 → 36 MB, one place in memory at a time.

## After that file: people nobody sees, and the new places (24 December, 21:35 to 22:30, Node)

People were drawn wherever they stood, also far outside the picture. Now every joint has a ball around what hangs on it, and whoever lies outside altogether is left out, of the picture and of the shadow map (`src/core/lean.ts`, `apart`; a skin that moves its points by itself is always drawn). Same place, same view, before → after: **II-1** 58 → 52 draw calls, 166,251 → 147,521 triangles; **II-F** 51 → 46, 181,212 → 166,272. Four places were counted: I-5 has three people outside the shadow map, II-4 has nobody to leave out; the counts of I-4, II-3, III-4 and IV-3 were cut off by their time limit. Test: 1,500 random poses, nobody with a point in the picture is ever left out (`test/core-view.test.mjs`). No pictures were compared, and it has not run in a browser.

The new places, `node tools/lab.mjs`, in their authors' worktrees at about 22:05, on a very busy machine (a3d read 1.34 and 0.53 ms a minute apart, so take the milliseconds as "hardly more than"):

| place | JavaScript ms, median / 95 % | bytes per picture | draw calls | longest block of the first build, ms |
|---|---|---|---|---|
| a1d | 0.40 / 1.11 | 11,277 | 40 | 66 |
| a2d | 1.35 / 1.90 | 15,792 | 53 | 54 |
| a3c | 0.49 / 1.24 | 12,246 | 36 | 55 |
| a3d | 0.53 / 1.06 | 5,101 | 57 | 102 |
| a4d | 0.78 / 1.34 | 6,046 | 42 | 65 |

a2d drew the big still shadow map again in every picture (a towel and a tail that never rest); its author has cured that since (39a2315), not measured again. a3d has one block far over the limit of 50 ms, its author knows which line.

The art director's new shaders (branch art, not on main then), painted by Mesa in I-2, one round, noisy: the whole picture 5 to 10 % dearer. What that means on a real card is not known.

## Every scene, before → after (Node, not Chrome)

"Before" is 36c56aa (17:05). "After" was measured on 23 December between 20:24 and 20:37 on 41caaac plus two small commits (landed as 76c7da7 and 94148ba). Command: `node tools/lab.mjs --all --warm 480 --frames 300`. That is the real game in Node with a graphics card that does nothing, eight seconds after the scene has opened, with ten milliseconds of pause between two frames, in which rehearsals and jokes run; their garbage counts, too. Builds: all places one after the other in one process, first visit.

**These numbers compare old with new. They are not what Chrome shows**: see the next section.

| scene | KB per frame, blank / in colour | JavaScript ms, median / 95 % | buffers sent in 600 frames | build ms, all / longest block |
|---|---|---|---|---|
| prologue | 11.6 / 14.4 → **2.9 / 3.9** | 0.32 / 0.67 → **0.12 / 0.36** | 0 → **0** | 161 / 18 → **111 / 16** (again) |
| a1s1 | 16.5 / 20.4 → **5.2 / 6.8** | 0.44 / 0.93 → **0.26 / 0.54** | 250 → **236** | 448 / 47 → **374 / 42** |
| a1s2 | 10.8 / 13.3 → **4.7 / 3.3** | 0.37 / 0.7 → **0.1 / 0.32** | 0 → **0** | 147 / 26 → **116 / 25** |
| a1s3 | 16.9 / 12.6 → **5.9 / 4.2** | 0.4 / 0.79 → **0.19 / 0.5** | 0 → **0** | 233 / 32 → **206 / 29** |
| a1s4 | 40.3 / 30.1 → **14.5 / 11.8** | 0.89 / 1.51 → **0.42 / 0.81** | 1468 → **28** | 194 / 28 → **232 / 32** |
| a1s5 | 17.4 / 14.4 → **6.3 / 5.7** | 0.48 / 0.77 → **0.25 / 0.48** | 0 → **0** | 216 / 30 → **206 / 37** |
| a2f | 30.5 / 18.8 → **13.2 / 10.9** | 0.69 / 1.03 → **0.22 / 0.48** | 3000 → **0** | 123 / 34 → **115 / 22** |
| a2s1 | 37.2 / 33.8 → **17.3 / 16.3** | 0.81 / 1.6 → **0.53 / 1.1** | 3600 → **0** | 278 / 52 → **256 / 54** |
| a2s2 | 31.9 / 24.5 → **20.3 / 10.7** | 0.78 / 1.25 → **0.32 / 0.84** | 105 → **105** | 240 / 26 → **202 / 22** |
| a2s3 | 28.5 / 62.5 → **12.3 / 16.9** | 0.98 / 2.6 → **0.46 / 0.95** | 1836 → **0** | 230 / 34 → **226 / 32** |
| a2s4 | 22.8 / 21.8 → **4.7 / 3.7** | 0.66 / 1.05 → **0.34 / 0.63** | 6000 → **0** | 203 / 35 → **206 / 26** |
| a3s1 | 13.7 / 14.4 → **2.3 / 2.1** | 0.36 / 0.61 → **0.17 / 0.37** | 0 → **0** | 174 / 29 → **169 / 26** |
| a3s2 | 26.8 / 18.4 → **7.7 / 6.2** | 0.66 / 0.99 → **0.32 / 0.63** | 2400 → **0** | 137 / 32 → **144 / 24** |
| a3s3 | 23.5 / 21.3 → **5.9 / 5.8** | 0.55 / 0.86 → **0.25 / 0.52** | 60 → **0** | 161 / 25 → **167 / 21** |
| a3s4 | 16.7 / 18.2 → **5.5 / 5.2** | 0.53 / 1.02 → **0.3 / 0.6** | 0 → **0** | 139 / 21 → **183 / 30** |
| a4s1 | 14.4 / 9.7 → **8.7 / 4.7** | 0.31 / 0.54 → **0.28 / 0.54** | 672 → **0** | 513 / 56 → **483 / 58** |
| a4s2 | 20.5 / 16.3 → **4.8 / 4.3** | 0.42 / 0.64 → **0.09 / 0.35** | 0 → **0** | 288 / 63 → **235 / 67** |
| a4s3 | 15.3 / 28.8 → **6.3 / 11.8** | 0.42 / 0.95 → **0.19 / 0.6** | 0 → **0** | 163 / 32 → **153 / 26** |
| a4s4 | 19.8 / 18.9 → **8.8 / 11.0** | 0.62 / 0.92 → **0.19 / 0.47** | 0 → **0** | 359 / 166 → **330 / 89** |
| a4s4-bend | 32.5 / 18.4 → **8.6 / 3.9** | 0.41 / 0.93 → **0.13 / 0.42** | 1200 → **0** | 58 / 23 → **87 / 31** (again) |
| a4s4-home | 6.1 / 5.7 → **1.2 / 1.2** | 0.16 / 0.45 → **0.09 / 0.32** | 0 → **0** | 159 / 42 → **168 / 41** |
| a4s4-letter | 11.8 / 8.4 → **2.9 / 2.8** | 0.19 / 0.58 → **0.1 / 0.36** | 1190 → **0** | 157 / 73 → **133 / 61** |

Over 4 KB in this table: a1s1 6.8 · a1s2 4.7 · a1s3 5.9 · a1s4 14.5 · a1s5 6.3 · a2f 13.2 · a2s1 17.3 · a2s2 20.3 · a2s3 16.9 · a2s4 4.7 · a3s2 7.7 · a3s3 5.9 · a3s4 5.5 · a4s1 8.7 · a4s2 4.8 · a4s3 11.8 · a4s4 11.0 · a4s4-bend 8.6.

After forty seconds of play (`--warm 2400 --frames 200`, 19:28, before the last cures): I-1 2.6 / 3.5 KB, I-4 11.5 / 7.1, II-F 2.9 / 2.9, II-1 4.7 / 4.6, II-2 6.1 / 4.0, II-3 3.4 / 3.2, III-4 7.2 / 14.3, IV-2 6.4 / 7.3, IV-3 6.1 / 5.1. IV-4 is another matter: by then the letter fox unfolds itself on the bend, and for about two seconds that takes 180 to 213 KB and up to 6.8 ms of JavaScript per frame.
(An earlier draft of this page, commit 5d02480, said "2.6 to 7 KB after forty seconds" and "no big source left". That was wrong, see I-4, III-4 and IV-4 above.)

Buffers that are still sent are events (a leaf falls, a stone gets another sign, the letter fox unfolds), never a place that stands still.

Pictures: `tools/photo.mjs SCENE --film 2 --every 0.7 --from 2 --state colour --steady` from the old and the new sources, compared pixel by pixel: 17 scenes identical to the last bit; the prologue differs by up to 7 of 255 in one corner, only when the colour state is forced; the cover by 1 of 255 in 8.6 % of its pixels (the glow of a lantern behind the painted night is not drawn any more).

(On the 23rd at 20:39 this page showed three places from Chrome with 47 to 63 KB per picture and 1.7 to 1.9 ms. That was cold code: a browser that waits for four busy processes shows one to five pictures per second here. The tool now has its own beat, see above.)

## Memory

- 67161c3 (19:42, mine) kept every place she had seen in memory as long as the browser had no pause between two frames: 1.2 MB of heap and up to 6 MB of buffers for each visit. Found by the builder of IV-1. Cured in 0be3361 (21:02), with a test. Chrome, I-3 five times: 5 places alive before, 1 now; +60 to +320 KB per visit, as at 36c56aa.
- One pass through all places in Node: heap 44 → 70 MB, a second pass 71 → 72 MB. So nothing grows without end; what the first pass adds is mostly the browser's own code for every place.

## Opening the file

`node tools/start.mjs` (Chrome, production build, 1280x720, no graphics card: software does its work), 20:47 to 20:52, old and new taken in turns, load 14 to 20:

| | page (renderer) | graphics process | clock |
|---|---|---|---|
| 36c56aa | 2170, 2370 ms | 6960, 7240 ms | 28, 43 s |
| 5d02480 (main of 20:46 and three small commits) | 1190, 1240 ms | 1990, 2510 ms | 11, 12 s |

What changed: the first picture is two hands before a painted wall, so only these are drawn and compiled (9 programs instead of 24, 13 drawings instead of 35); shadows, weather, street signs, the writing leaf, two of three fonts, jokes and the sound workshop follow while the title is up; nothing waits for a frame while nothing can move. The longest block is the browser reading and starting the script: 451 ms, 234 of them parsing. Not measured: a quiet machine, a real graphics card.

Since the 24th (landing with this page): the later acts lie folded at the end of the file and are unfolded when she goes there (tools/split.mjs). The title reads 2.5 MB of script instead of 5.1 (reading alone: 237 → 93 ms in Node), the file has 3.9 instead of 5.1 MB. The prologue's street is built behind the title: work before the title without reading 224 → 153 ms (Node, best of five, in turns).

## What was cured, and where it is written down

- **Numbers.** Every actor's numbers live in one object of one class (`Motion`, `Traits`, `Playing`): read through `this` of twenty kinds of people each number cost 12 to 16 bytes, also in fast code. Numbers are born as fractions, fields show early that they can change (`loosen`), and floods, lamps, camera moves, glances and hats are rehearsed before they come (docs/ARCH.md §7, 10 to 13).
- **Uploads.** Whatever moves all the time is a uniform: `src/core/live.ts` for signs and lamps, `live()` / `ctx.instances(…, { live: true })` for whole meshes, particles of the effects too, so a flood sends nothing.
- **Work that waits.** `ctx.later`, `app.settled`, `app.chore`. Jokes used to be built inside the frames, two milliseconds in each, for the first ten seconds of play.
- **The still shadow map** was drawn again in every frame of I-4, because a bucket came closer and closer to its place for ever. Moves below a quarter of a point of the map no longer count.
- **Builds.** `noise3` without function objects (2.7 times as fast, same bits), boxes and curves without small arrays (same bytes, checked on 6,000 shapes), our own `Math.hypot`, the nets of the letter fox in steps. The gain is small: all places together 4562 → 4303 ms; only IV-1 is over 400 ms.

Not done yet: a real graphics card, a quiet machine, the same table for the build of the 23rd, 17:05.

## Older measurements

### measured 2026-12-23 10:26 UTC at 1353134

Command: `node tools/perf.mjs --md /home/claude/wt/release/docs/PERF.md`. Work per frame in the worst of three states (ink, during a colour flood, everything named), counted on a machine without a graphics card; JavaScript time at 320x180. The machine was busy (load up to 23.5 on 2 cores): median, 95% and build times are too high; counts, bytes and CPU time are right.
Limits (docs/GATE.md B8): 80 draw calls, 300,000 triangles, 3 full-screen passes, JavaScript 1 ms (median) and 2 ms (95%), 4096 bytes, 0 uploads, 0 compiles, 0 read-backs, 400 ms to build, no block over 50 ms.

| scene | draw calls | triangles | full-screen passes | JS median ms | JS 95% ms | JS CPU ms | bytes/frame | uniforms sent | style+layout ms | uploads | compiles | read-backs | build ms | longest block ms | leak KB/visit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| prologue | 30 | 160,150 | 1.48 | 8.40 | 22.10 | 1.05 | 20161 | 73 | 0.00 | 0 | 0 | 0 | 1402 | 284 | 195 |
| a1s1 | 44 | 160,195 | 1.61 | 17.20 | 86.00 | 2.52 | 111620 | 108 | 0.01 | 11 | 0 | 0 | 1257 | 142 | 274 |
| a1s2 | 54 | 119,021 | 1.61 | 11.50 | 39.70 | 1.74 | 73017 | 79 | 0.03 | 15 | 0 | 0 | 896 | 235 | 393 |
| a1s3 | 34 | 94,332 | 1.61 | 12.50 | 28.60 | 1.45 | 64759 | 154 | 0.04 | 0 | 0 | 0 | 1012 | 155 | 235 |

File: 2571 KB (limit 8192). Over budget:

- prologue: bytes per frame 20161 is over 4096
- prologue: JavaScript ms (median) 1.05 is over 1
- prologue: ms to build 1402 is over 400
- prologue: a block of 284 ms while building (limit 50). Blocks between two breathe(): 17, 37, 16, 23, 23, 37, 15, 22, 51, 20, 73, 98, 28, 60, 15, 20, 21, 20, 34, 25, 27, 23, 40, 284, 57, 20, 29, 35, 54, 48, 56, 75 ms on a busy machine
- a1s1: bytes per frame 111620 is over 4096
- a1s1: uploads during play 11 is over 0
- a1s1: JavaScript ms (median) 2.52 is over 1
- a1s1: ms to build 1257 is over 400
- a1s1: a block of 142 ms while building (limit 50). Blocks between two breathe(): 86, 1, 45, 101, 20, 142, 56, 40, 25, 59, 26, 34, 15, 106, 22, 85, 138, 28, 102, 30, 47, 52 ms on a busy machine
- a1s2: bytes per frame 73017 is over 4096
- a1s2: uploads during play 15 is over 0
- a1s2: JavaScript ms (median) 1.74 is over 1
- a1s2: ms to build 896 is over 400
- a1s2: a block of 235 ms while building (limit 50). Blocks between two breathe(): 175, 54, 62, 19, 50, 11, 3, 24, 29, 124, 37, 33, 18, 235, 32, 51, 29, 10, 80, 20, 35 ms on a busy machine
- a1s2: KB of heap kept per visit 393 is over 300
- a1s3: bytes per frame 64759 is over 4096
- a1s3: JavaScript ms (median) 1.45 is over 1
- a1s3: ms to build 1012 is over 400
- a1s3: a block of 155 ms while building (limit 50). Blocks between two breathe(): 0, 42, 37, 39, 46, 69, 1, 16, 57, 35, 28, 155, 148, 54, 29, 38, 20, 21, 35, 50, 61, 0, 33 ms on a busy machine

### The same file through the keeper's probe
`/home/claude/gate/probe.mjs FILE --offline --w 320 --h 180 --warm 8000 --frames 600 --hash scene=…&state=…&fresh` · file kotonoha-partial-1-rc2.html · sha256 94bfa9347f2dd2286ca7a032b3714d6709448229da6505888c244f2728a4e96b · Wed Dec 23 11:57:08 CET 2026

| place | state | JS median ms | JS 95% ms | draw calls | triangles | uploads | compiles | read-backs | bytes/frame | console lines | requests |
|---|---|---|---|---|---|---|---|---|---|---|---|
| prologue | ink | 7.9 | 22.6 | 31 | 160151 | 143 | 20 | 42 | 51301 | 4 | 0 |
| prologue | colour | 6.9 | 24.5 | 66 | 314144 | 143 | 20 | 42 | 65726 | 4 | 0 |
| a1s1 | ink | 7 | 27 | 48 | 160840 | 246 | 18 | 33 | 138004 | 4 | 0 |
| a1s1 | colour | 11.3 | 53.5 | 98 | 342078 | 232 | 18 | 33 | 246818 | 4 | 0 |
| a1s2 | ink | 8.5 | 32.6 | 106 | 234522 | 73 | 0 | 6 | 49899 | 4 | 0 |
| a1s2 | colour | 5.1 | 29.5 | 69 | 168680 | 311 | 18 | 33 | 112671 | 4 | 0 |
| a1s3 | ink | 6.2 | 17.4 | 34 | 151264 | 148 | 23 | 33 | 57459 | 4 | 0 |
| a1s3 | colour | 4.8 | 17.5 | 62 | 186856 | 134 | 0 | 9 | 40848 | 4 | 0 |
