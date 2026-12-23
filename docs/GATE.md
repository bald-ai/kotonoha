# GATE — what must be true before anything reaches the user

Owner: the goal keeper. Only the goal keeper edits this file. Verdicts and reasons go into `docs/GATE-LOG.md`.
Every item comes from the user's own words (`docs/GOAL.md`) and is written as a test that can fail.

## 0. How the gate works

1. No build goes to the user, partial or final, without an **APPROVED** entry in `GATE-LOG.md`.
2. An approval is for **one file, named by its sha256**. Change one byte and the approval is void: ask again and say what changed.
3. A request is the form in §6, filled in. No form, no check.
4. I check the file, not the report. If the only evidence for an item is somebody's word, the item is not met.
5. Verdicts are APPROVED or REJECTED with the smallest set of fixes. There is no "approved with conditions".
6. A threshold here changes only through a dated entry in the log that gives the reason. If the lead and I disagree, the user's words decide; if they do not settle it, we ask him.
7. What this machine cannot show (§5, blind spots) must be told to the user in the message. "Not checked" never becomes "fine".
8. Every time written in a document, a request or a message is copied from `date`. A guessed time counts as a wrong statement.

**Automatic NO:** a final before 18:14 on the 23rd · sha256 differs from the approved file · any uncaught error · any placeholder art · any voice or
listening task · any wrong Japanese that I find · any sentence in the message that I cannot reproduce · anything missing that the message does not mention.

### Three kinds of build

| Kind | When | Must pass |
|---|---|---|
| **PARTIAL** | any time, as long as work goes on after it | Gate A |
| **GIFT-READY PARTIAL** (he may give it to her on Christmas Eve while we keep building) | not before Wed 2026-12-23 18:14 Prague, like the final | Gate A **plus** B7, B9–B15 and B19, a small B16, the lines of B8 marked GIFT, and G1–G6, for everything that is in it. **`docs/GATE-GIFT.md` says for each item which evidence I want and what blocks the gift** (log entry 7). It has a real ending (she reads the **full** letter, her name is on it), not "to be continued": she will read it for the first time only once |
| **FINAL** | not before Wed 2026-12-23 18:14 Prague; on the 23rd only if the whole scope ledger (§4) is green | Gate B, every item |

---

## A. Gate for a PARTIAL build

**A1. Honest.** *("handoff part of the game for manual testing")*
- Pass: the message says in plain words what is in, what is missing, what is known to be wrong and what we could not test. The build ends on purpose with a closing card, not at a dead end.
- Evidence: the exact text of the message.
- I check: every sentence against the build. One sentence that I cannot reproduce = no.

**A2. One file that just opens.** *("run in browser")*
- Pass: one `.html`, 8 MB at most (4 MB is the target). Runs from `file://` with the network off, and in `<iframe sandbox="allow-scripts">` where localStorage throws. Zero network requests, zero console errors.
- Evidence: path, size, sha256.
- I check: my probe with `--offline`, and a sandboxed-iframe wrapper.

**A3. Stable.**
- Pass: three complete runs in a row using real clicks and keys. Ten minutes of random clicks, keys, resizes and tab hiding without an error or a stuck state. Reload at any moment brings her back to the same scene with nothing lost. **Every way to place a leaf works in every scene: thing first, leaf first, drag** (added with log entry 7: I approved a file in which only one of them worked in I-3).
- Evidence: the run script and its output, also with `--first hand` and `--first drag`.
- I check: I run the script, then my own random-input run, then I play it by hand.

**A4. Really fun for its length.** *("Focus on game aspect", "easier and fun")*
- Pass: about 10 minutes of play or more. She does something that matters within 30 seconds of starting. First colour flood within 3 minutes. At least 3 different puzzles, one of which needs two clues put together. Never more than 90 seconds of not knowing what to do before the game offers help. It ends on a hook.
- Evidence: raw notes with times from 2 agents who did not build it, on the blindfold build (§5).
- I check: I play first and write down what I do each minute, before I read their notes.

**A5. Looks AMAZING already.** *("looks AMAZING")*
- Pass: every scene in it is finished art, in both states (ink on paper, and full colour). The picture rubric (§5) gives 4 or more on every line for every scene.
- Evidence: 1920×1080 captures of both states of every scene, plus a film strip of the first colour flood.
- I check: my own captures at moments that I choose, at full size and at thumbnail size.

**A6. Fast, and able to tell us how fast.** *("godlike performant")*
- Pass: draw calls, triangles, passes, shader compiles and read-backs of B8 hold for every scene in it. Memory per frame, JavaScript time, uploads and build time are measured and listed in the request, but do not stop a partial (log entry 4: his computer has to tell us what they cost). GIFT-READY needs the lines of B8 that `GATE-GIFT.md` §5 marks, FINAL needs all of B8. **A performance postcard is built in:** one key shows graphics card, screen size, refresh rate, median, worst-1% and longest frame as one line that he can copy. His computer is the only real graphics card we will ever measure.
- Evidence: probe output for each scene; a picture of the postcard.
- I check: I run the probe and open the postcard.

**A7. Sound is a bonus, never a need.** *("No audio learning… music and soundeffects as long as you can make them yourself")*
- Pass: as B9 and B10, for what is in it. There is a mute button. No sound before the first click, **and after it something is really heard** (added with log entry 6: six candidates were silent and passed).
- I check: a full run with audio removed from the browser; a search of the file for voice functions and audio files; `gate/sound.mjs` listens at the loudspeaker, `gate/mute.mjs` presses both mute buttons.

**A8. The Japanese in it is right.**
- Pass: as B14, for what is in it.
- Evidence: a list of every Japanese string in the build with reading, meaning and where it appears, signed by a reviewer who did not write it.
- I check: I read the whole list, and compare it with what I see on screen.

**A9. A useful test, and the secret stays safe.**
- Pass: the message asks at most five short, concrete questions about what he just played, and wants the postcard line back. Anything that gives away the ending is marked as a spoiler for him. No developer text on any screen.
- The gift questions are asked once, as early as possible, without waiting for the answers: her name and how it is said, what device she will play on, when she opens it, how much Japanese she already knows, one line from him.

**A10. The work goes on.** *("and keep building")*
- Pass: before it is sent, `STATE.md` names the next milestone and who is working on it; a wake-up is scheduled, because agents and jobs here can stop minutes after the lead's turn ends; the source (`git bundle`) and the build also exist outside this container.
- I check: `STATE.md`, the scheduled wake-up, the bundle. At my next visit: commits dated after the send time.

**A11. Called what it is.** *("not allowed to hand off sooner than 12h")*
- Pass: the message says that this is a part for testing, not the handoff, and that work continues.

---

## B. Gate for the FINAL handoff

**B1. The clock.** *("not allowed to hand off sooner than 12h", "Do not rush to deliver the game today in full and limiting the scope")*
- Pass: real time is Wed 2026-12-23 18:14 Prague or later. On the 23rd the answer is still no unless every line in §4 is green.
- I check: `date`, `uptime -s`, and the `Date:` header of `https://registry.npmjs.org` against each other and against the baseline in my log. Nobody's statement counts.

**B2. Built in steps, with his hands on it.** *("Build step by step, so you can handoff part of the game for manual testing")*
- Pass: at least one approved partial reached him before the final, work went on after it, and every point he raised is fixed or answered in writing.
- I check: my log, `git log --since`, and his messages next to the list of answers.

**B3. Full scope, nothing cut quietly.** *("limiting the scope" is forbidden)*
- Pass: every line in §4 is present and passes, or was replaced by a dated decision *before* the request with at least the same play value. A missing item is allowed only if the user agreed to it in chat.
- I check: I visit all 18 places and use every verb.

**B4. A puzzle game, not a learning app.** *("puzzle game", "Focus on game aspect of it", "beats super efficient hard learning app")*
- Pass:
  - no score, streak, stars, quiz, flash card, lesson page or "Correct!" screen;
  - reading menus or text and doing brush practice take under 15% of a first playthrough;
  - brushing is *asked for* only where writing is the action that changes the world (15 times at most in the whole game); elsewhere it is offered;
  - every scene has a goal in the story, a change in the world, and at least one wrong answer that is funny;
  - 3 of 3 outside players, asked "what is this?", describe a puzzle or adventure game first.
- Evidence: playtest notes with time per activity; puzzle ledger (§5).
- I check: I time one full playthrough myself; I search the texts for classroom words.

**B5. She deduces, like in Chants of Sennaar.** *("As inspiration think for example Chants of Sennar")*
- Pass:
  - every sign she must solve appears in at least 2 different situations before it is confirmed, and comes back as a clue or tool in a later scene (at most 10% listed exceptions);
  - the game never states a meaning before she has worked it out;
  - she can write her own guess, and it shows wherever that sign appears;
  - a set of words is judged as a whole and in silence; the game starts to point at mistakes only from the third miss;
  - thinking beats guessing: a bot that guesses at random needs at least 3 times as many tries per set as the outside players did (first scene exempt);
  - never more than 12 unknown signs open at once;
  - on the blindfold build, outside players solve at least 80% of the puzzles without the last hint, and can say *why* their answer was right.
- Evidence: sign ledger printed from the game's own data; bot result; blindfold notes.
- I check: I run the bot, sample 15 signs from the ledger and look for the clues on screen myself.

**B6. Kanji is the heart.** *("I am hoping kanji allows us to craft a game around that")*
- Pass:
  - at least 60% of all puzzles turn on what a kanji means, looks like or is built from. Test for each one: "would this puzzle still exist if Japanese had no kanji?" If yes, it does not count;
  - **every** scene has at least one, the River and Lantern acts included, and new kanji are learned in every act;
  - joining characters into new ones is used in all four acts, and every combination is a real one;
  - no invented history of characters.
- Evidence: puzzle ledger with one sentence for each puzzle.
- I check: I judge each sentence against the scene, and the combinations against KanjiVG parts and my own knowledge.

**B7. Runs in a browser: hers.** *("run in browser")*
- Pass: finishable with left click alone, and with touch alone. Nothing cut off or unreadable at 1280×720, 1366×768, 1920×1080, 2560×1440, 3840×2160, tablet both ways; a phone gets a playable or at least a graceful screen. Works in current Chrome or Edge; Firefox and Safari are tested or named as untested. On an iPhone a downloaded html file opens in a preview that does not run its code (expect the same on an iPad), so a link exists if she uses one.
- I check: click-only and touch-only runs, captures at every size.

**B8. "Godlike performant", with numbers.**
- On a real graphics card (his postcard, or any other real machine): 99.5% of frames on time at the screen's own refresh rate; outside scene changes no frame over 33 ms; 10 minutes of play without getting slower.
- On this machine, in every scene, in both states, measured with my probe:

| What | Limit |
|---|---|
| Draw calls / triangles per frame | 80 / 300,000 |
| Full-screen passes; texture reads per pixel in all of them together | 3; 16 |
| Pixels drawn internally | starts at about 2.1 million (1080p), goes higher only when measured frame time leaves room; lettering always at the screen's own sharpness |
| Our JavaScript per frame at 320×180 | median 1 ms, 95% under 2 ms |
| Memory allocated per frame, steady state | 4 KB on my probe (a trivial three.js loop already reads 3 KB) |
| Shader compiles, texture uploads, read-backs in steady state and during a colour flood | 0 |
| Longest main-thread block after the start | 50 ms; a whole scene change under 400 ms of work |
| File opened to first interactive picture, here | 2 s |
| Heap after a full playthrough | at most 1.2 × the heap after the first scene |
| Hidden tab | no frames, no sound work |
| A click gets a visible answer | in the next frame drawn |

- Evidence: a table of all scenes in `docs/PERF.md`, with date, commit and command.
- I check: I repeat the measurement for every scene; my numbers count. Without a real-graphics-card reading the message must say so.

**B9. No voice, no listening.** *("No audio learning")*
- Pass: the whole game can be finished with all audio removed. No speech functions, no voice recordings, no puzzle whose clue is only heard.
- I check: a full scripted run with `AudioContext` deleted; a search for `speechSynthesis`, `<audio`, `data:audio`, `.mp3/.ogg/.wav`.

**B10. Music and sound are ours.** *("as long as you can make them yourself")*
- Pass: everything is made by code in this repo; original tunes. Every act has its own music, it does not grate after 20 minutes, no clicks, no clipping, volume and mute remembered.
- Evidence: source files; rendered WAVs; loudness, peak and spectrum numbers.
- I check: numbers and code. No agent can hear, so his ears must confirm it, or the message says that nobody has listened to it.

**B11. Beginner to slightly advanced, gentle.** *("difficulty is between beginner and slightly advanced", "easier and fun")*
- Pass: nothing needs knowledge that the game has not given. Outside players take 3 minutes or less for the median puzzle, and never more than 8 without help. Help has three steps and the third one solves it. No timer, no fail state, nothing lost. Any sign she has confirmed shows its meaning or sound with one hover or tap, so memory is never tested. New signs come in sets of at most 6 that can be solved together. The last act is a little harder than the first, never a wall.
- I check: times in the notes; my own playthrough using all three help steps once per act; the sign ledger.

**B12. Looks AMAZING.** *("looks AMAZING")*
- Pass: the picture rubric gives 4 or more on every line, for every scene in both states, the UI, the Leafbook, the title and the ending. Three fresh agents who see only the pictures and a neutral question: at least 2 of 3 would want to play it, and the three weakest scenes they name get one more pass before the final.
- I check: my own captures at random moments, side by side; film strips for movement.

**B13. A Christmas gift from him to her.** *("Its a christmas gift for my GF")*
- Pass:
  - opening it feels like opening a present; it feels like Christmas and winter from the first picture;
  - her name comes out of the blank envelope over the lantern (III-4) and is still there at the end; his is at the foot of the letter. They sit **inside the file**, so they are still there on her computer. If he gave no names, the version without names is natural Japanese and still moving;
  - he can set her name, his name and his own line without touching code, on a page that she will not find by accident;
  - he has been shown the full letter with a translation, marked as a spoiler. It promises nothing in his name;
  - instructions for him of ten lines at most: how to give it, on what device, how it saves;
  - she can stop at any time and go on another evening;
  - her name appears nowhere public.
- I check: I act as him (set the names, make the file, move it to a clean profile), then as her (open it and play to the end).

**B14. The Japanese is right.** *("learn basic japanese")*
- Pass: every string is correct, natural and polite enough; standard readings; stroke order from KanjiVG; は, へ and を as particles are shown as *wa, e, o*; Japanese letter shapes, not Chinese ones; no empty boxes for missing characters. Every sign **and every word** in the letter was met by her before she has to read it, in the places that are in *that* build.
- Evidence: string list printed from the build; two reviews by agents who did not write the texts; an automatic test "letter ⊆ taught" that counts only the places in the build and prints where each word was met.
- I check: I read all of it myself. One mistake on screen = no.

**B15. Can be finished, start to end.**
- Pass: from an empty profile to the credits with real input only. Save and reload works in every scene. Doing things in the wrong order cannot get her stuck. A save from any build we handed out still loads.
- I check: the scripted run on the final file, then once by hand.

**B16. Played by agents who had not built it.**
- Pass: at least 3 full playthroughs of the release candidate, at least 1 of them blindfold. Raw notes in `docs/playtests/`: first idea, tries, time and hints for each puzzle, where they were lost or bored, what they laughed at. What was changed because of them is listed. After the last content change one full run is repeated on the exact file.
- I check: I read the raw notes, not the summary, and replay the three worst spots.

**B17. Worked the way he asked.** *("Max out all subagents you can", "he MUST APPROVE HANDOFF")*
- Pass: `STATE.md` lists the agents, their jobs and times; independent work did not wait while agent places were free; every build that he got has an approval here with the same sha256.
- I check: `git worktree list`, `git log --all`, the list, my log.

**B18. An honest last message.**
- Pass: it says what the game is, how to give it, what was not tested (real graphics card, Safari, ears, a person who reads no Japanese, whichever still apply), known problems, real time spent. Credits name three.js, the fonts and KanjiVG (CC BY-SA 3.0).

**B19. The secret holds and the ending lands.** *("Its a christmas gift for my GF", "learn basic japanese")*
- Pass:
  - before IV-3 nothing in the game says or shows that the fox is the letter or that *tegami* is a word. That includes button labels, the Leafbook, the page title, the credits and the text in a link preview;
  - in the Prologue she holds the page for 10 seconds or more and does something with it, so she *knows* that she cannot read it; on the way she is reminded of that page at least once in every act, because she plays over several evenings;
  - at the end it is visibly the same page. She reads at her own speed and can tap any word. On the blindfold build, outside players can say what every line means from what the game taught them;
  - the ending still works for a player who guessed on the first evening what the fox is.
- Evidence: the list of every text and picture before IV-3 that touches the fox, the envelope or "Tegami"; film strips of the Prologue and the ending.
- I check: I search all strings and the file itself; I play Prologue and ending one after the other; outside players are asked after every act what they think the fox is. Their guess is fine, a statement by the game is not.

---

## 4. Scope ledger, frozen from `VISION.md` at commit 58cae00

Filled in by the lead for each request: **in** / **replaced** (log date) / **missing**.
Accepted replacements (log entry 2, VISION v2, commit bb75a96): the Prologue does not show the fold; brushing is on a washi leaf, not on the fox; the wind judges the whole set; the Leafbook shows the blank envelope and a tree that gains leaves instead of the Letter; the addressee appears in III-4; combining in all four acts; a kanji lock in every River and Lantern scene. All 18 places stay.

- **Places (18):** Prologue The Wind · I-1 Trailhead · I-2 Shrine of Sun and Moon · I-3 The Grove · I-4 Rice terraces · I-5 The Great Gate · II-1 The Ferry · II-2 Echo Pools · II-3 The Paper Theatre · II-4 Two Chickens in the Garden · III-1 Cable car · III-2 Shop street · III-3 The Robot · III-4 Christmas market · IV-1 Garden of Four Seasons · IV-2 The Steles · IV-3 The Three Elders · IV-4 The Tree of Words, with credits
- **Verbs:** walk and look · hang a word · write · combine · spell · say it · compose · Leafbook (words, own guesses, kana charts, blank envelope, the tree)
- **The world:** ink-on-paper state and full-colour state everywhere · colour spreads from the thing that was named · Stone, River and Lantern Folk, robot, fox · funny wrong answers
- **Story:** the letter and the fox · "Tegami" · 手紙 = てがみ at the summit · three peoples speak again · she reads the whole letter · it is addressed to her
- **Around it:** help in three steps · save and resume · sound settings · less motion · giver's page · music for each act · sound effects · postcard · credits

## 5. Measuring kit

**What I need from the build** (does nothing for a normal player): a way to open any scene in either state at a set time from the address, for example `#scene=1-2&state=ink&t=12`; a stoppable clock; the current scene, solved signs and open puzzles readable from outside.

**Blindfold build.** All our playtesters can read Japanese, so "I worked it out" proves nothing. The blindfold build swaps the drawn shapes of the signs with a fixed shuffle inside each script (か is drawn as another kana, 川 as another kanji) and leaves sounds, clues and behaviour alone. The player must use the game's clues only. Puzzles where the shape itself is the clue are listed and judged separately: show the sign and six pictures, ask which one it draws.

**Two ledgers, printed from the game's data.** Signs: where first seen, other situations before confirmation, where confirmed, where used later. Puzzles: scene, verb, clues needed, what the kanji does in it, the funny wrong answer.

**Picture rubric, 1–5 for each line; every line must reach 4:** (1) one clear focus and strong silhouettes, readable at 240 px; (2) few colours, clear light and dark, beautiful in *both* states; (3) reads as a print: living ink lines, paper, hand-wiped fades, no default-3D look, no jagged edges; (4) something to discover in every third of the picture, no bare planes, no visible spheres and boxes; (5) figures with a pose and a feeling; (6) lettering and buttons that belong to this world and are easy to read; (7) movement with a start, a peak and a settle (film strip).

**Commands that work here** (tried 2026-12-23):
```
S=/home/claude/kotonoha/tools/slot.sh; P=/home/claude/gate/probe.mjs     # the probe is mine, it hooks the browser from outside
$S node $P FILE.html --offline --w 320 --h 180 --warm 8000 --frames 600   # JavaScript time, allocations, graphics work per frame
$S node $P FILE.html --offline --frames 40 --shot out.png --hash 'scene=1-2'   # 1080p: draw calls, triangles, passes, picture
```
More of my own tools in `/home/claude/gate/`, each with its usage in the first lines, all through `tools/slot.sh`: `sound.mjs` and `mute.mjs` (is anything heard, does it stop), `wild.mjs` (random player: mouse, keys, drags, resizes, hidden tab, reloads; any
exception counts), `overlap.mjs` (two signs on one spot), `count.mjs` (draw calls, triangles, compiles, read-backs, uploads of one drawn frame), `a2.mjs` (file:// offline, sandboxed frame, no sound system), `csp.mjs` (sandboxed frame under a web page's
policy). `saves/` holds climbs to start from.

Reference on this machine, trivial page with 64,000 triangles and one full-screen pass: 121 ms per 1080p frame (software drawing), JavaScript 0.2 ms, 2.9 KB per frame. The same page with a deliberate leak reads 12.8 KB, so the probe sees leaks.

**Blind spots of this machine.** No graphics card: real frame rate and movement at full speed cannot be seen. No ears: nobody can judge the music. No person who cannot read Japanese. No Safari, no Firefox. The user is the only one who can fill these, so partial builds must ask him.

## 6. Handoff request form

```
REQUEST: PARTIAL n | GIFT-READY PARTIAL n | FINAL        date: (paste the output of `date`)
file: /absolute/path.html     size:        sha256:        commit:
message to the user (exact text):
scope ledger (§4): in / replaced / missing
known problems:
not tested:
evidence per item (A1: path, A2: path …):
changed since the last request:
```
