# GATE LOG — the goal keeper's running record

Newest entry at the bottom. Verdicts are APPROVED or REJECTED, always with sha256, time from `date`, and the reason.

| Verdicts so far | |
|---|---|
| Partial builds | none requested |
| Final | none requested; impossible before Wed 2026-12-23 18:14 Prague |

---

## 2026-12-23 06:39 · Entry 1 · Baseline and challenge to the vision (no handoff requested)

Read: `GOAL.md`, `VISION.md` (58cae00), `TEAM.md`, `STATE.md`, and `LANGUAGE.md` v1, which landed (9ca3b8f) while I was writing.

### What I verified myself

- **Clock:** machine `06:27:48 CET`, `Date:` header of registry.npmjs.org `05:27:49 GMT` = same time. Machine booted 06:17:05, first commit 06:22:11. The 06:14 start is the lead's statement and fits these. 12 hours end at 18:14, 80 hours end Sat 26th 14:14.
- **User's words:** I saw his follow-ups in the original. The main request I know only from `GOAL.md`. `GOAL.md` leaves out his first follow-up, "No audio", which he corrected one message later. "Can be finished with all sound off" (B9) satisfies both.
- **Machine:** 2 cores, no graphics card, Chromium only (no Firefox, no Safari). A trivial 1080p frame takes 121 ms.
- **My probe works** (`/home/claude/gate/probe.mjs`): it tells a clean page (2.9 KB per frame) from a leaking one (12.8 KB). WebGL2 works and AudioContext exists in a sandboxed iframe while localStorage throws, so A2 can be met.
- **Subagents:** 13 worktrees exist at 06:33. "Max out all subagents" is being followed.

### Top 7 risks to "she loves it on Christmas Eve"

**1. The ending is used up before she gets there.** Four leaks, all in our own documents:
- the Prologue lets her *watch* the letter fold into the fox, yet the last answer on the summit is "the fox is a letter". She has known that since minute one;
- "Write" unfolds the fox for every new word, so "It unfolds" is worn out long before the summit;
- the Leafbook makes the Letter readable as she goes, so she has read it before the last scene;
- the letter draft contains 手紙 twice, and the Letter is on show in the Prologue and the Leafbook, while `LANGUAGE.md` §3 forbids 手 and 紙 side by side before the Elders.
- **Do:** keep the fold in the Prologue, because it gives her a clear goal: catch your letter. Move the secret to two things only: the *word* (everybody was shouting "letter!", she took it for a name) and *who it is for*. The fox never opens before IV-4: brush on tags, leaves, snow. The Leafbook shows the outside of the folded letter and torn corners; the lines with 手紙, 好き and the envelope stay shut.
- **How I will know:** I go through every text and picture before IV-3 looking for anything that gives away those two.

**2. Kanji leaves the stage for half the game, then crowds the end.** The user's hope was that kanji carries the game. By the table in `LANGUAGE.md` §4, Act I brings 29 kanji, the **eight River and Lantern scenes together bring 4**, and the four summit scenes bring 21, with 読 書 思 心 arriving in the very scene where she should be reading her letter.
- **Do:** kanji are *her* tool in the other two lands. She carries the Stone leaves; River and Lantern Folk cannot read them, she can. Every one of those eight scenes gets a lock that only a kanji opens (the pool hears はし and gives chopsticks until she adds the kanji for bridge; the robot's sockets are marked 手 足 目 口 耳). Move about a dozen summit kanji there (大 小 上 下 中 夜 朝 雪 言 読 書 思), so the last act teaches almost nothing and just *flies*. Joining characters, our most original verb, works in all four acts, with the 30-odd real combinations in `LANGUAGE.md` §5, needed or not.
- **How I will know:** B6: 60% of puzzles, at least one in every scene, new kanji in every act.

**3. A beautiful matching quiz with writing homework.**
- One leaf, one thing, and the wind points at the first wrong leaf. I simulated a player who understands nothing: five tags fall in 6 tries on average, 11 at worst. With Sennaar's rule (a whole journal page has to be right, and a wrong page stays silent, [review](https://adventuregamehotspot.com/review/672/chants-of-sennaar)) it is 60 on average. Its makers also set themselves a floor of two situations per word, and they steer difficulty by how many words are still untranslated: roughly 3 early on, 12 by level 3 ([interview](https://gamedeveloper.com/design/immersing-players-in-the-culture-of-a-people-with-language-puzzler-chants-of-sennaar)).
- Well over 100 signs, each with a brush exercise when first confirmed, is a course, not a game.
- **Do:** judge the set as a whole; let the wind point only from the third miss, as help. Two or more situations before each confirmation. Choose the *required* kana backwards from the letter and the puzzles; everything else is optional treasure. Brushing is asked for only where writing is the action. One hover shows any sign she already knows, so memory is never tested.
- **How I will know:** B4, B5, B11: random-guess bot, sign ledger, time per activity.

**4. Our own tests will flatter us.** Our playtesters read Japanese, so "I worked it out" proves nothing. Nobody here has ears or a graphics card, and we look at still pictures. "Godlike" is unmeasured until the game runs on his computer. And VISION §6 has no budget for what actually costs time on a laptop with a paper-and-ink look: full-screen passes, texture reads per pixel, internal resolution.
- **Do:** blindfold build (GATE §5) before the first partial. Film strips, not only stills. Add the pixel budget from B8 to §6 today, before the art bake-off picks a renderer that cannot afford itself. Get the first partial to him **today by about 17:00**, while he is awake: he is our only ears, our only graphics card, and our only eyes at full speed.
- **How I will know:** his postcard line is in this log.

**5. Eighteen places, no finished game.** From now to noon on the 24th is 29 hours for 18 places: 1.6 hours each, on 2 cores. A hurried ending is a complaint about Sennaar itself ([player review summary](https://vaporlens.app/app/1931770/chants_of_sennaar.md)).
- **Do:** after the first partial, build **the spine**: the 10 places that carry the twist and the letter (Prologue, I-1, I-2, I-3, I-5, II-1, II-2, III-4, IV-3, IV-4). Then add the other 8 between them. A place is finished (art, puzzle, language, sound, saving) or it is not in the build. So from the moment the spine stands there is always a complete game that only grows, and on the 24th he can give a GIFT-READY PARTIAL while we go on to the 26th. The letter's words from places that are not there yet need a home on the spine until they are. The spine is a build order, **not** permission to cut the other 8.
- **How I will know:** the scope ledger in every request; I walk each place.

**6. It works here and fails under her tree.** We do not know her device. If it is an iPhone, our file would show her an empty picture: the preview that opens it runs no code ([test on iOS 27](https://hostsmith.net/blog/open-html-file-on-iphone/)); expect the same on an iPad. A name typed on his computer does not travel to hers. And the letter speaks in *his* voice and says 好きです: he must not learn from her what he "wrote".
- **Do:** ask him now, without waiting: her name and how it is said, her device, when she opens it, how much Japanese she knows, one line from him. Names and line live inside the file. A link as well as a file. Click-only and touch-only play. He sees letter and translation, marked as spoiler; nothing in it proposes, promises or assumes. アナタへ for the no-name version (`LANGUAGE.md` rules it acceptable) needs a second opinion from a reviewer who did not write it.
- **How I will know:** B7 and B13, playing both him and her.

**7. She is lost, or not impressed, in the first fifteen minutes.** Eight verbs, three scripts, tags, wind, pools, for someone who may not play games, on an evening when she gives it 20 minutes with him watching. The first place after the Prologue is white with lines: with one weak drawing it looks unfinished, not poetic.
- **Do:** Prologue in full night colour, the best picture in the game. The ink state is judged as a finished drawing of its own. One new verb at a time, taught by doing, at most three in use in any place, no text longer than 12 words at once in the first ten minutes. The fox looks at the next useful thing after 45 seconds of nothing. One laugh and one tender moment inside the first fifteen minutes, named in the design. A natural stopping point every 15–20 minutes.
- **How I will know:** A4, minute by minute, played by me first.

### Smaller, cheap to fix today

- **Echo Pools, "100+ words":** each one needs a thing that rises from the water. Fix the number by what art can finish at final quality (I would guess about 40 folded-paper cut-outs from one system); every other word gets one funny answer.
- **男 and 好** ("field + plough = man", "woman + child = like"): play with them, do not preach them.
- **This container is temporary, and work here can stop minutes after the lead's turn ends.** Save a `git bundle` and the build outside at every milestone; schedule a wake-up before every message that ends a turn (A10).
- **Our guesses, not his words:** gift on the evening of the 24th, a modest laptop, no Japanese at all, not a native English speaker. If she already knows kana, Acts II and III must still be fun.

### Closed by `LANGUAGE.md` v1, good work

水は高い is wrong as VISION uses it (it means "water is expensive") and is corrected there. Kanji get their sounds in Act II, and かみ → がみ is rehearsed with はなび, so 手紙 = てがみ is fair. Ugly combinations are blocked. Truth labels stop invented history.

### Do not lose while fixing

The colour flood from the named thing, the gate that *is* 門, the homophone pools as the reason why kanji exist, the control panel you learn by pressing, the letter draft in `LANGUAGE.md` §8.

### Before the first request I need

The blindfold build · scene/state/time from the address · both ledgers printed from game data · the list of all strings · the postcard · the pixel budget in §6 · STATE.md with the next milestone.
