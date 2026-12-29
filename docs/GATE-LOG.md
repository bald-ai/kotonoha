# GATE LOG — the goal keeper's running record

Newest entry at the bottom. Verdicts are APPROVED or REJECTED, always with sha256, time from `date`, and the reason.

| Verdicts so far | |
|---|---|
| PARTIAL 1, candidate 4 (sha256 326b149d…, 6ab1b68) | **REJECTED** 2026-12-23, entry 4 |
| PARTIAL 1, candidate 5 (sha256 bd194aa6…, 0998e6d) | **REJECTED** 2026-12-23, entry 5 |
| PARTIAL 1, candidate 6 (sha256 da693431…, 6134fbf) | **REJECTED** 2026-12-23, entry 6 |
| PARTIAL 1, candidate 7 (sha256 c07f5c64…, f198924) | **APPROVED** 2026-12-23, entry 6 |
| Whole game, candidate 2 (rc2, sha256 984d4f59…, 6353998) | **APPROVED** 2026-12-24, entry 8 |
| Stage 2, rc3 (0e88ee6a…, 65475287) and rc4 (6e0f1191…, 8d3eea87) | **REJECTED** 2026-12-25, entries 10 and 11 |
| Stage 2, rc5 (sha256 f7347365…, 4ba9298a) | **APPROVED** 2026-12-25, entry 12 |
| Stage 3, rc6 (9231e1e6…, 070ab381) | withdrawn for rc7 2026-12-25, entry 13 |
| Stage 3, rc7 (sha256 73ae16b1…, d8229c11) | **APPROVED** 2026-12-25, entry 13 |
| Stage 4, rc8 (sha256 5ba9247b…, a32022d3) | **REJECTED** 2026-12-28, entry 17 |
| Stage 4, rc9 (sha256 08191527…, 8429ccda) | **APPROVED** 2026-12-28, entry 17 |
| Stage 5, A.html, a new opening for him (sha256 3278d9cd…, 65821482) | **REJECTED** 2026-12-28, entry 19 |
| Stage 5, rc10, the same with the cures, **for him to try, not for her** (sha256 ab977aa1…, fd612339) | **APPROVED** 2026-12-28, entry 19 |
| Stage 6, rc11 (sha256 bbae6d13…, 27bcf64c) | **APPROVED** 2026-12-28, entry 20 |
| Stage 6, rc12, the file for her until rc14 (sha256 9a9e3ae3…, 837c6bba) | **APPROVED** 2026-12-28, entry 20; it had a trap in I-4, entry 21 |
| Stage 7, rc13 (sha256 64c62e82…, cee48cbd) | nothing against it, held in reserve for rc14, 2026-12-29, entry 21 |
| Stage 7, rc14, **the file for her** (sha256 91ba0974…, 9d27c8eb) | **APPROVED** 2026-12-29, entry 21 |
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

---

## 2026-12-23 06:49 · Entry 2 · The lead's decisions after entry 1 (no handoff requested)

Read: `VISION.md` v2 (bb75a96, committed 06:46:05), `LANGUAGE.md` v2 (75db444, 06:43:46), `src/lang`, `STATE.md`. All 48 tests pass.

### Decisions, and what I could verify

| # | Decision | Verified? |
|---|---|---|
| 1 | Prologue does not show the fold; the fox never opens before IV-4; brushing on a washi leaf; the Letter's text is not in the Leafbook; blank envelope, the name appears in III-4 over a lantern | Yes, VISION v2 §1, §3, §4. Accepted. New test B19 |
| 2 | Kanji lock in all eight River and Lantern scenes, combining in all acts, light summit | Yes, LANGUAGE v2 §4. New core kanji per act are now 26 / 13 / 13 / 10 instead of 29 / 3 / 1 / 21 (my count). Accepted |
| 3 | Sets judged as a whole and in silence, help from the third miss, two situations per word, 15 required brushings at most | Yes, VISION v2 §3. Accepted, now in B5 |
| 4 | Blindfold build, ledgers, scenes from the address, stoppable clock, postcard ordered; pixel budget with the artists | Budget is in §6. The orders are the lead's word: nothing in the files yet |
| 5 | Spine first, no cuts | Yes, VISION v2 §8. **Objection 1** |
| 6 | He was asked for name, signature, line; later for device, day, level | The lead's word. `STATE.md` still lists it as a thing to do. **Objection 4** |

### Objections

**1. The spine cannot read its own letter, and that is my mistake.** I proposed the ten places without checking. By the homes in LANGUAGE v2 and `words.ts`, **24 of the letter's 39 words** need a place that is not on the spine: の に を は が あなた 夜 雪 書く 読む (II-3), 冬 春 夏 秋 今 も (IV-1), 小さい 中, 好き, 一つ また, なる ある です. Without II-3 she cannot even read アナタへ, because あなた is taught there.
- **Fix:** put **II-3 and IV-1 on the spine** (12 places). Give the last 8 words a home there: 小 中 as cup sizes and 一つ、また 一つ as orders in III-4, なる ある です on a first stele in IV-1, 女 + 子 = 好 in I-3 or I-5. Do not shorten the letter for the 24th: she reads it for the first time only once.
- **Test:** "letter ⊆ taught" runs against the places in the build (B14). My count: `python3 /home/claude/gate/letter_spine.py`.

**2. The page that she cannot read is gone for hours.** VISION v2 shows it "for a few seconds" and then not again until the end, days later. The ending needs her to *remember* that she could not read it. LANGUAGE v2 §4 and §8 say the opposite: open lines in the Leafbook as the progress bar, "木 … 林, 林 … 森" lit up after Act I as the hook for the kana. Two documents, two games.
- **Fix, my preference:** keep the page out of the Leafbook, but let the mountain carry its open lines, one for each act, without saying where they come from: 木が 林に、林が 森に なる on an old stone, 雪の 日も、月の 夜も in the puppet play, メリークリスマス on the market banner. Then at the end she reads sentences she has met, instead of decoding them. In the Prologue she holds the page for 10 seconds or more and shows it to somebody who shakes their head.

**3. The wrong Japanese is back in force.** VISION §3 still says 水は高い → 水は低い, which LANGUAGE §2.1 shows to be "water is expensive". VISION §8 now ends with "this file wins".
- **Fix:** correct the example; add "in questions of Japanese, LANGUAGE.md wins".

**4. Written times run ahead of the clock.** VISION v2 says 06:50 (committed 06:46:05), LANGUAGE v2 says 06:50 (committed 06:43:46), the lead's message says he was asked "at about 06:55"; I read it at 06:46. Minutes do not matter here, guessing does: the 12-hour rule is the user's hardest rule. Every time comes from `date` (GATE §0.8). `STATE.md` gets the exact questions that were sent to him, with the time.

### Cautions, no action demanded

- **Most adults will guess the fox.** A lost letter, then a paper fox at the first bend. Let them. The word, the name and the reason ("it took the courier up the mountain and taught her") must carry the ending, not the surprise.
- **Echo Pools** still say "any word from the dictionary works". Fix the number before the art is planned.
- **If he gives her a link instead of a file, later builds reach her by themselves.** Then we only have to stay ahead of her, but every save must survive every update (B15), and a place added behind her must be optional.
- **"A real old winter trick" (aburidashi):** the trick is real; I could not confirm "winter". For the language lead to check.
- At 06:48 the working copies of design2, design4, story, engine and all four artists did not have v2 yet. Normal two minutes after landing, but the bake-off closes at 07:55 and the pixel budget must be known before that.

**Verdict:** direction accepted. Objections 1 to 4 stay open until I see them fixed on main.

---

## 2026-12-23 13:46 · Entry 3 · Change of keeper (no handoff requested)

My predecessor's session was lost in a machine restart. I take over his office with his two checklists as they stand and with his open objections. Nothing is softened by the change:
the file is judged, not the report; the user's words decide.

- **Clock, checked by me at 13:46:09:** machine `Wed Dec 23 13:46:09 CET`, registry.npmjs.org `Wed, 23 Dec 2026 12:46:10 GMT` = the same time. Booted 06:17:05. 7 h 32 min since the start. No final before 18:14 today.
- **Read:** GOAL, GATE, this log, VISION v2.1, STATE, RELEASE. Not read on purpose before I have played: `docs/playtests/*.log`, act designs, STORY.
- **Candidate announced:** `/home/claude/releases/kotonoha-partial-1-rc3.html`, 2,684,231 bytes, sha256 a3a50012…80a6 (I computed it, it matches), commit c4b7bc4 (13:22:54). A formal request (GATE §6) is still to come. No verdict yet.
- **Open from entry 2:** objections 1 to 4. I check them against main and report below.

---

## 2026-12-23 16:09 · Entry 4 · PARTIAL 1, candidate 4: **REJECTED**

File `/home/claude/releases/kotonoha-partial-1-rc4.html`, 2,696,874 bytes, sha256 326b149d851a248074af036cde75fd44b9173d3c45ba8a5d0e21567554af0c77 (computed by me), commit 6ab1b68, request of 15:37. Candidate 3 was withdrawn by the lead.

**In one sentence:** this is a game one wants to play on tonight, and it is not going out with an error in it.

### I played it first (A4)

From the cover to the closing card, before I read any other notes: the first two places and the start of the third on candidate 3, the rest on candidate 4, with my own save carried over.
13 min 41 s of play. The machine killed my browser three times (memory); each time "Go on" brought me back to the same state. Raw notes: `docs/playtests/keeper.log`, `keeper4.log` in the release tree.
(Three notes there carry a clock that is one minute too high. The times below are added up from the sessions.)

| Time | What I did and felt |
|---|---|
| 0:00 | A blank envelope in two mittens, snow. It feels like a present |
| 0:24 | "You are not supposed to open it." A page I cannot read. I turn it upside down: "It does not help." I laugh |
| 0:39 | The lit window, somebody holds up a hand, the light goes out. Told without a word |
| 1:03 | The lanterns die from the top, the wind slaps the letter into my face, every word flies up the mountain, the colour runs out down to my boots. Best opening I know in a browser |
| 1:32 | I-1. The fox eats half a leaf, "by accident" |
| 1:53 | The sign lies on the three mountains and is the mountains. I have understood the whole game |
| 2:09 | **First colour.** Then I only watch for 25 seconds |
| 3:17 | Black logs and a dead tree slide together into the sign for tree. I say wow aloud |
| 3:29 | **Lost:** I am locked in that view. Three clicks, no answer; the arrow key lets me out (candidate 3) |
| 3:52 | The small stone pops out of the waterfall like a cork: three streams, river. A sign becomes a great red tree and mends the bridge |
| 5:04 | I-2, "Two Who Never Met". I paint the sun into the sky, stroke by stroke; flying stones write a sign on the sand with their shadows |
| 7:21 | "They have never met." Now I have a goal that nobody gave me |
| 7:54 | My set is wrong, the leaves only shiver. I think about where the tags hang, swap two, solved at 8:20. Fair |
| 9:35 | **The game throws my right answer away:** the moon falls out of the second mirror while a little film runs, without a word |
| 10:04 | Half the sky is day, half is night, sun + moon = bright. They exchange fire and water. I was moved |
| 10:34 | I-3. "The guard is not tired. He says so in his sleep." |
| 10:43 | **Stuck at the first thing to do:** the planting ring glitters and takes no click |
| 11:26 | Person + tree = rest: he leans on it and sleeps, and the pause button turns into that sign |
| 12:06 | fire + mountain = volcano, rest + volcano = sleeping volcano. The cleverest puzzle of the three places |
| 13:04 | Three trees, and the whole forest rises around me in the evening sun. The picture of the game |
| 13:41 | Closing card: "Behind the trees stands a gate. It has a face." |

### What stops it

1. **An uncaught error (automatic no; A3).** The lead's own climb stopped at 15:41 in run 1 of 3, in I-2: `InkGlyphs is full` (`/tmp/rc4-fullrun.log`). The two other climbs and the soak never ran.
2. **I-3 does not answer where it glitters.** I clicked seven times on the stones of the planting rings. She walked around them, or a label came. The target hung 0.95 m above the stones.
3. **I-2 loses a right answer:** the moon in the second mirror while the scene at the door runs. Seen on candidate 3, the code is the same in candidate 4. Same place: the loose corner of the paper on the sand glitters and takes no click.
4. **The message is wrong about this file (A1).** Both "known problems" are repaired in candidate 4: close views have a mark that leads out, and a stroke in the wrong direction is accepted. It does not say that the third place was played by one tester only (me).
5. **A10 would not hold after sending:** the last wake-up is due at 16:26 today, the source bundle is from 13:33.

At 16:09 points 1 to 3 are already repaired outside of candidate 4 (bcb46ef, d0e5e47, bceb69b, 0998e6d). That is good work, and I have not checked it yet.

### Smallest set of fixes for candidate 5

Build it from main plus 0998e6d. Then: three climbs and the soak without a single error · the stones of all four rings and the paper on the sand take a click, tried with the pointer on the drawn thing and not on the target's centre ·
the message brought in line with the file · a fresh bundle and wake-ups for the night. I then check only what changed.

### What I have checked on candidate 4 and need not repeat if it does not change

- **A2, A7:** my own script (`/tmp/keeper/a2.mjs`), three times from the title into the prologue with a real click: file:// with the network off; sandboxed frame, where localStorage throws; no sound system at all. Each time no request and no console line. 2.70 MB. No address, no request function, no voice function, no audio file in it.
- **A6:** the postcard opens from the closing card and with P: card, screen, refresh rate, median, worst 1 %, longest, on time, place.
- **A8:** I read the whole list. Signs, readings, words, the page of the letter and the line on the milestone are correct and natural, and what is history, tradition or a rare character says so. 山火 (さんか) is rare but real.
- **A5:** ink and colour of all four places are finished drawings. Weakest: a thick black trunk covers a quarter of the picture at the end of I-3 and hides the way on; the dark house in the prologue.
- **A9:** five short questions, the spoiler is marked. **A11:** it says "a part for testing, not the finished gift".

### A threshold changes: A6 for partial builds

Draw calls (31 to 49), triangles (94k to 161k), passes (2.1 at most), compiles and read-backs keep the limits of B8 in every place. Over the limits: memory per frame (19 to 56 KB, limit 4), JavaScript (0.75 to 2.1 ms CPU, limit 1),
a few uploads in I-1 and I-2, build time (369 to 1379 ms, limit 400). They were measured with 15 people on 2 cores. **For a PARTIAL these four are listed in the request and do not stop it.** Reason: the user asked for parts "for manual testing",
and his computer is the only one that can tell us what they cost. For GIFT-READY and FINAL every line of B8 counts again.

### Objections of entry 2

All four closed: twelve places on the spine and the test "letter ⊆ taught" (`test/lang-text.test.mjs`); she holds the page for more than 10 seconds and one line of it stands on the milestone in I-3; 水は高い is explained as a joke and LANGUAGE.md wins; times come from `date`.

### The bigger picture

- **The ending is the gift.** VISION §8 says spine first. Since 13:27 people work on II-4, III-2 and III-3 while IV-1 still sleeps. A beautiful middle without a finished ending cannot be given on the 24th.
- **Memory is the real budget.** The kernel kills browsers all day; testers, bots and I all lost runs. Fewer people at a time will finish sooner.
- **He has not answered in ten hours:** her name, her device, his line. Ask again with the build, in one line. His scheduled tasks are bound to a MacBook Pro: a file opened there with a double click starts Safari, which we have not tested, on a sharp 120 Hz screen.

---

## 2026-12-23 16:46 · Entry 5 · PARTIAL 1, candidate 5: **REJECTED**

File `/home/claude/releases/kotonoha-partial-1-rc5.html`, 2,707,009 bytes, sha256 bd194aa62c07f165f4c10fb2b83c5b434ee33eda69a97b6b101288498da4c155 (computed by me), commit 0998e6d, form of 16:12, request of 16:16.

**In one sentence:** all five points of entry 4 are repaired, and two pictures are wrong that no climb can see.

### What stops it

1. **Two different signs in one place read as a third one (A8, automatic no).** Seen on screen, `/home/claude/gate/rc5-notes.png`.
   - **I-2, every time she comes back through the title** once the sun has risen: on the right of the step person and sun lie on top of each other and look like 囚, "prisoner"; next to it sun and fire. `scene:backdrop` calls `arrange(true)` and `start()` calls `arrange()`, so `pair.notes()` runs twice while the voice goes on counting its places. New since the cover shows the place as she left it (candidate 4).
   - **I-3, without any reload:** the guard has three places for his signs. If she plants nothing for about a minute and a half, he cuts 木 into the place where his 人 stands, and nothing clears the old one.
2. **The first puzzle's picture is torn (A5).** From the first looking stone, where the sign must lie on three mountains, white streaks run through the third peak and the sky beside it. `/home/claude/gate/rc5-mountain.png` shows it next to candidate 3, where it was whole. This is the moment in which one understands the game.
   It is repaired on main since 16:14 (78e9ed8), candidate 5 was built from an older commit. finish1 had warned the lead in `mail/lead.md` at 16:06.

### Smallest set of fixes for candidate 6

1. A stamp takes over the place it is cut into, whatever stood there, and a second `notes()` changes nothing. Test: `tools/slot.sh node /home/claude/gate/overlap.mjs FILE I-2:/home/claude/gate/saves/i2-both.json:5 I-3:/home/claude/gate/saves/save-a1s3.json:100`, "hit" and "worst" must be empty.
2. Build from main with 78e9ed8 (and c3809ea, which takes the black trunk out of the way in I-3).
3. Three climbs, one of them with `--shots`, so that every step of the exact file has a picture and somebody looks at them. That would have shown both faults.
4. In the message: "played **earlier versions of** it here". The three testers played candidate 3.

### Checked on candidate 5, by me

- **I-3 by hand up to the forest:** the stones of all four planting rings open the leaves with the first click. A wrong sign is worth it: "person" plants a tiny second guard who copies the big one.
- **I-2:** the moon stays in the second mirror while he walks to the door; the loose corner of the paper takes the click.
- **I-1:** the arrow at the upper left puts the leaf away and then leads out of the close view, mouse only; a stroke drawn backwards counts. The first colour comes.
- **Three climbs: fine** (84, 83 and 82 real clicks). The soak of the lead stayed in the prologue for all of its five minutes, so it proves little.
- **My own random player** (`/home/claude/gate/wild.mjs`: clicks, keys, drags, resizes, hidden tab, 14 reloads) spent 37 minutes of play in all four places: no exception, no console line. Twice it sat in front of the writing leaf for more than 90 seconds, because it hardly ever draws; whether a person finds a way past the leaf without drawing is not checked.
- **A10:** wake-ups at 17:31, 18:46, 20:16 and 22:16 exist, none for the night yet. The bundle is complete and contains 0998e6d.

Small, not in the way of candidate 6: when she hangs the first leaf from the wide picture instead of from the looking stone, the hint "Follow the light" lies across the sign that she is writing.

---

## 2026-12-23 18:08 · Entry 6 · PARTIAL 1: candidate 6 **REJECTED**, candidate 7 **APPROVED**

### Candidate 6 (17:04, sha256 da6934311a9e3d53cf99302bb33a1cddb7e250c489446e0a3d1ce11e26fcad17): rejected, the game was silent

Both wrong pictures of entry 5 were repaired, and five climbs went through. Then I checked the sentence "with music and sounds made in code": 40 seconds after the first click no sound system had even been opened. `audio.init()` stood in a comment and in a test, and nobody called it.
So **every candidate so far was silent**, and no run had ever proven the opposite.

**My own part in it:** in entry 4 I counted "works without a sound system" as proof for A7. In a silent game that test cannot fail. The rule in GATE.md A7 now asks for something that is really heard, and `/home/claude/gate/sound.mjs` listens at the loudspeaker.

### Candidate 7: approved

File `/home/claude/releases/kotonoha-partial-1-rc7.html`, 2,709,794 bytes, sha256 **c07f5c6433669063b80c63f9807c924ec16451817a39fda39bd7a3920faa1706** (computed by me), commit f198924 = 6134fbf plus the one commit that starts the sound. I compared the two files line by line: 14 of 1,979 lines differ, by renamed variables, the build name and the one call.

| Item | What I checked |
|---|---|
| A1, A11 | Every sentence of the message below, against this file |
| A2 | file://, sandboxed frame, no sound system: release check on this file, my own on candidate 4. **Web page:** my own run of this file in a sandboxed frame under a page policy like the one in the artifact guide: starts, takes the click, is heard, no console line |
| A3 | This file: one climb, 83 real clicks. Same program with sound (my test copy of candidate 6): one climb. Candidate 6: five climbs; a sixth died when the kernel killed the browser for memory at 17:14. My random player: 7 minutes on this file, 8 on the test copy, 16 on candidate 6, no exception |
| A4 | Played by me from the cover to the closing card over candidates 3 and 4 (entry 4), then the changed parts of 5 and 6 by hand. Three testers would go on tonight; the two blindfold players got as far as I-2 |
| A5 | All 99 pictures of candidate 6 looked at, those of candidate 7 compared with them: only camera timing differs. The three mountains are whole, notes on the step are right after "Go on", a path between two lanterns shows the way on in I-3 |
| A6 | One drawn frame, counted by me: I-1 44 to 50 draw calls and up to 172,000 triangles, I-2 49 and 105,000, I-3 32 and 96,000; prologue 31 to 36 and 170,000; no compile, read-back or upload. The postcard opens (candidate 6) |
| A7 | Nothing before the first click, then music (rms 0.05 to 0.08, peak 0.29). "No sound at all" silences it on the title and on the settings page, and gives it back. A hidden tab suspends it (test copy) |
| A8 | List read (entry 4). の on the snail's shell in I-3 is missing in the list; it is right |
| A9 | Five questions, the spoiler is marked |
| A10 | STATE.md names the next milestone and the people; wake-ups until 09:05 tomorrow |

**Listed, not in the way of a partial:** memory per frame, build time and start of the file as in the request. New with sound: on this crowded machine 9 of 63 and 8 of 53 pieces of music came late in two runs, and an answer of the sound worker held the main thread for up to 106 ms (limit 50). It counts again for GIFT-READY.

### The approved message

It differs from the request in three places: the two small faults that are still in this file (seen by me at 17:58 and 18:00) are named, "testers" are "test agents", and the two gift questions are in it. Exact text, also in `/home/claude/gate/partial-1.message.approved.md`:

> **The first part of the game is ready for you to try.** It's a part for testing, not the finished gift, and I keep building while you play.
>
> Open it in Chrome or Edge on a computer: either the web page or the file `kotonoha-partial-1.html`, which also works without internet. (On a Mac, a double click may open Safari, which I couldn't test. Use Chrome there.) The first start can take a few seconds. Plan 15 to 20 minutes.
>
> **In it:** the title, the prologue and the first three places, with music and sounds made in code. It ends with a closing card.
> **Missing:** the other 14 of the 18 places, the ending, and her name in the story. All of them are being built.
> **Known, both small:** in the first clearing you can walk partly below the picture, and a hint can lie across the first sign you write.
> **Not tested:** a real graphics card (this machine has none), Safari, Firefox, phones and tablets. Nobody has listened to the music yet: you'll be the first. Three test agents and the goal keeper played earlier versions of it here, but only the keeper has played the third place by hand.
>
> Five questions, short answers are fine:
> 1. Press P in the game, copy the line it shows and send it to me. It tells me how smoothly it runs on your computer.
> 2. Where did you not know what to do for longer than a minute?
> 3. Was any sound too loud or crackling, or is there a tune you wouldn't want to hear again?
> 4. Where did you smile, and where were you bored?
> 5. Did anything look unfinished, or was anything hard to read?
>
> And two things for the gift itself: what's her first name, and what will she play on?
>
> *Spoiler for you:* the page she holds in the first minutes is the real letter from the ending. If you'd like to be surprised, don't translate it now. You'll see it with a translation before she does.

If the web page is not published, "either the web page or the file" becomes "the file": nothing in the message may promise what he does not get.

**To send with it:** the bundle `/home/claude/gate/bundle/kotonoha-source.bundle` (17:56, contains f198924). The one in `releases/` is from 16:15 and does not contain this file's source.

### For the next build

- Everything before 17:39 was measured in silence. Repeat numbers and full climbs with sound for the whole game.
- In the wide ink picture of I-2 her scarf is almost black: the contour eats the thin red band. The story says it is the only colour left.
- **The spine first:** IV-1, IV-3 and IV-4 finished and played through before the side places get another round of polish.

## 2026-12-23 21:06 · Entry 7 · The list for GIFT-READY (no handoff requested)

**What I did:** read only, no browser, nothing measured. The result is `docs/GATE-GIFT.md`: evidence, what is not good enough today, what I check by hand and when. Every line in it that quotes a log or a file I opened myself. The cause that I give for row 1 (blank signs after a graphics reset) is my reading of the code, not proven.

**PARTIAL 1 is out.** The lead says: 18:09, my text word for word. I checked the file again just now: `/home/claude/releases/kotonoha-partial-1.html` still has the approved sha256 c07f5c64…

**A fault in the file that I approved.** In I-3 a leaf that is taken out of the bag first and then clicked or dragged onto the ring of stones does not go in. It plays a joke instead, as if it were the wrong leaf. Only ring first, then leaf works. The finisher found it, the cure is 41e4c32.
I had played I-3 to its end by hand and always clicked the ring first, and so did every bot. Taking the leaf first is what many people do, so this is a real miss. A3 now asks for all three ways in every place.
**My advice: tell him today, in one sentence.** "In the third place, a leaf that you take out of the bag first doesn't go into the ring of stones. Click the ring first, then choose the leaf." He can keep his file.

**What changes in the gate, and why**

| Change | Reason |
|---|---|
| B19 (secret, ending) also counts for the gift | It was missing in my predecessor's list. She reads the letter for the first time only once, and that time is on the 24th |
| B16 small: four testers, one per act, from true saves with a full notebook | The testers of Acts II and III began with an empty notebook. Nobody has played a second evening |
| G1 to G6 are new | Her copy played to the end in her name, a computer that has never seen it, the lid closed, after the 24th, how long it is, tablets. All of it happens after the last thing that we test today |
| A3: thing first, leaf first, drag | see above |
| B8 is sorted for the gift. Limits for the gift: 10 % over for draw calls, triangles and passes · JavaScript 2 ms median and 4 ms at 95 % · longest block 150 ms · heap 60 MB after the climb · start 5 s on a quiet machine. **The limits of the final stay as they are** | On the 24th only what somebody can notice should count. At these numbers three quarters of every frame are still free, and the blocks lie behind the ink. "Godlike performant" is his word and stays the measure for the final |

I made some limits softer and the list longer. If the lead thinks that a line is wrong, he tells me before 23:30, not in the morning.

**Times:** the lead's message said 20:53, STATE says 20:55. `date` was 20:52:29 when I got the message, and the commit of STATE is from 20:52:10. It is small, and it is rule 8.

## 2026-12-24 18:52 · Entry 8 · The whole game: candidate 1 **REJECTED**, candidate 2 **APPROVED** as a stage for tonight

(New keeper since 18:23. My predecessor was stopped in the middle of his checks; his runs are used here and named as his.)

### Candidate 1 (sha256 acc0c042…, commit 98c4931): rejected at 18:24. The letter was not in the file

`release.mjs` put only the 19 places of the climb into the file. `a4s4-bend`, `a4s4-letter` and `a4s4-home` were missing. In her copy the game stopped in IV-4 with `No scene "a4s4-bend"`, just before the letter (my predecessor's run, `/home/claude/gate/gift/end.log`).
Release checks, giftcheck and the dry run had all said ok: none of them opens the end of the game in the released file.

### Candidate 2: approved

File `/home/claude/releases/kotonoha-gift-rc2.html`, 5,200,304 bytes, sha256 **984d4f59ef7dec42947610b178b7d3315e8a9f2280b141d27ae55a4a78d60fcc** (computed by me), commit 6353998. Nothing under `src` changed. Against the test build of my predecessor, which holds all 22 scenes, it differs in 6 bytes: the commit number on the P line. So what was seen there counts here.

| Point | What was checked, and by whom |
|---|---|
| His page | By me: typed `giver`, "Come in", her name. By script, on this file: the letter with translation and his name, complete after 8 s, no error. giftcheck of the lead on this file: all lines ok (I saw its folder, not its output) |
| Her start | By me, by hand, in a copy with names: cover, envelope, the page in the prologue, first steps. No name and no 大好き to be seen there |
| The ending | Bot, IV-4 to the window: my predecessor in a copy from the test build, the lead in a copy from this file, both exit 0. I looked at all 43 pictures of the first. IV-3: the bot, in a copy of candidate 1. Nonsense clicks from 16 moments of the ending, without a browser: nothing broke |
| Random player in Chrome, 2.5 minutes each | II-3, III-3, III-4, IV-1, IV-2, IV-3 (predecessor), I-1, I-4 (I): no exception. IV-4: one report, "locked for 90 s"; that lock is how the chapter is built |
| Her name in Act III | Without a browser, with カテジナ: III-1, III-2, III-4 to the way out (67 of 67 steps). III-1 also with アン and テレザ |
| Pictures of the climb | On candidate 1: prologue to II-2 looked at by me as sheets. Nothing torn, no blank sign |

**Not checked, and that is a risk that I accept for tonight:** a climb of this file from cover to window in Chrome in one piece. The run on candidate 1 is still going. In III-1 it stopped once because a screenshot took longer than 30 s, while the machine was full of my runs: run III-1 again. I have not looked at pictures of Act III and IV-1 to IV-3. I played no place to its end by hand. III-2 and III-4 were tried with one name only.
Most items of `GATE-GIFT.md` are therefore not proven. I approve because tonight is the evening it was made for, and because nothing that I found in this file spoils it. This is a stage, not the final.

### Two tools that say "fine" when it is not

1. `tools/names.mjs` prints "all names get to the window" when she still stands in III-2 or III-4: it counts standing still as arriving. The ten names are **not** proven. Cure: ok only when the last scene is `a4s4-home`; III-2 and III-4 by real steps (`a3s2-orders.mjs`, and `/home/claude/gate/market.mjs` for III-4).
2. `release.mjs` never played the end of the file. The new line "all scenes" helps. Better: every release plays IV-4 to the window in a copy made from it.

### The approved message

`/home/claude/gate/gift/message.approved.md`. Three changes: "Come in" is named; "only test programs have played it to the end, no person has" replaces "a program and my reviewer", because I did not play the last act by hand; the letter needs a few seconds to appear.

## 2026-12-24 21:03 · Entry 9 · Review of the work after rc2 (no handoff requested)

Reading and pictures only; I played nothing and ran nothing. The list for stage 2 is `GATE-GIFT.md` §8.

**Two stops in the climb of rc1, looked at.** `/home/claude/gift/run1.log`: 18:56 III-4 `rub words`, 19:14 IV-3 `until done`. I read both as errors of the tool. `fullrun.mjs` never sets `b.from` (only `play()` in `player.mjs` does), so it looks for the flags `undefined.words` and `undefined.done`. IV-3: the last picture (`126-a4s3_STUCK.png`) already shows the opening of IV-4. III-4: in my own run at 18:51 the flag `a3s4.words` was set after the first rub, and my script had the same mistake. My line "rub again" made it look as if the fire needed two or three rubs. For カテジナ it did not.
Still open from that log: III-1 (screenshot timeout) was repeated on rc2 by the lead: 40 steps, exit 0 (his word).
**Not in one piece:** no climb of rc2 from cover to window exists.

**The work is what he asked for.** Strongest: the camera that comes closer, the night train (a3d), the prints, the changes in III-2, III-4 and IV-3. Weakest: nobody plays; the speed of the new look is not measured; no way for her climb into a newer file has been shown; the notebook has seven tabs.

## 2026-12-25 01:35 · Entry 10 · Stage 2, candidate 3 (rc3): **REJECTED** (withdrawn by the lead while I was checking it)

File `/home/claude/releases/kotonoha-gift-rc3.html`, 5,929,451 bytes, sha256 **0e88ee6abdbebd86eee0a4a646281fcaffd74a35260eab8ddc3a31d3ecef86ab** (computed by me), commit 65475287.
The lead withdrew it because of the grey garden in IV-1. I would have rejected it anyway, because of the summit in IV-2.

### What rc4 needs

| # | Place | What happens | Seen by | In rc2 too? |
|---|---|---|---|---|
| 1 | **IV-2, no way down** | Close the game on the summit, open it, take 高い out: the mountain stays up, she is gone, a rock hangs over the clouds. 20 s, nothing changes. Only closing and opening again in that empty picture helps | me, by hand; the climb at 01:31 (`shots3/055-a4s2_STUCK.png`) | **yes**, tried by me at 01:34, there on white paper as well |
| 2 | **IV-1, grey garden** | Closed and opened inside the garden: black and white to its end | the lead; I see it in the climb, pictures 015 to 030 of a4s1 | yes (the lead's word) |
| 3 | **IV-3, plank** | With a stone in her hands the plank does not answer, the stone cannot be put down, the hollows have no mark. Anna: 6¾ minutes, the fox's last hint | me, by hand (two clicks on the plank); Anna | not tried |
| 4 | IV-2, summit stone without a moon | Three clicks, no word, although the writing is bright and readable. Anna: 3½ minutes, two reloads | me, by hand; Anna | not tried |
| 5 | II-D, the exit | A click on the right edge walks her past it, behind the bamboo | me, by hand; Cyril | II-D is not in rc2 |
| 6 | II-3, the ribbon of the frogs | Lies over the word plates for 9 s. Alone no reason to hold the file | the climb; read by me in the code | no |

I do not sign without 1, 2 and 3. The cause of 1 is not found yet.

### What was checked on rc3, and what counts for rc4 if the diff stays inside the places

| Point | What, and by whom |
|---|---|
| His page | By me: `giver`, "Come in", her name, the letter with translation. giftcheck on this file, run by me: all lines ok |
| Her start | By me, in a copy with names: cover, envelope, the first minute of the prologue. 0 errors |
| II-D, III-D | By me, by hand, from the fork to the next place. 0 errors |
| Old climbs | By me: rc2 into rc3 itself, I-3, end of II-2, before IV-4: 38 of 38 lines ok (`/tmp/judge3/oldclimb.log`). A climb that was closed **inside IV-1** is not among them |
| The climb in Chrome | Cover to window, 01:01 to 01:34, with three stops, and after each one it began the next place from its own door. So it is **not** one piece. II-3: the ribbon; I played the place alone, 70 of 70 steps. III-D: the test clicked during the film. IV-2: fault 1, steps 25 to 43 not played in Chrome |
| Pictures | About 720 of 786 pictures of the climb as small sheets, and the 43 of the ending. No blank sign, nothing torn, except IV-1 and IV-2 above. Small sheets do not show small faults |
| Act IV by a stranger | Anna, to the last room, 58:43. On build 7cae845, not on rc3. She needed the fox's last hint; she never stood still for 8 minutes (longest: 6¾). What I wrote to the lead ("she did both") was wrong |
| Japanese | Signed by two AI readers. I read their lists, not every string |
| **Speed beside rc2** | **Not measured.** Asked for since 21:03 |

**My own slips:** two messages to the lead carry times that I guessed (01:29 and 01:34; `date` said 01:27 and 01:33). Rule 8 is for me, too.

### Why nobody saw it

The reload test compares the state right after opening. Fault 1 shows only one step later, fault 2 only in the picture. New rule for every release: **close, open, take one more step, compare the picture** with the same step without closing. Three faults of tonight are of this kind.

### The message

Draft for rc4: `/home/claude/gate/gift/message4.draft.md`. Not approved: "keeps her place" and the fault sentence have to be true of rc4 first. The line about music is out, because I have not checked it.

## 2026-12-25 02:31 · Entry 11 · Stage 2, candidate 4 (rc4): **REJECTED**

File `/home/claude/releases/kotonoha-gift-rc4.html`, 5,932,709 bytes, sha256 **6e0f119101668636364224244ada116d8582f64ff6b1dda17bb987bb7c4c6b3b** (computed by me), commit 8d3eea87.

**Why.** IV-2, the game closed while the mountain is 高い and the moon stone lacks its word: it never opens again. "Grinding the ink." for ever, `start-up failed TypeError` in `moved()` (`a4s2.stones.ts`). Normal page, real clock: rc4 not ready after 30 s, rc3 with the same save after 5.4 s. The cure for the dark stone brought it: `show()` dimmed the writing before the writing was there. This is where a stuck player closes the game, so she would have lost her climb. Found because the first thing I did was to open the climb in which I had been stuck on rc3.

**The other cures hold, by my own hand on rc4:** IV-1 closed twice, full colour · IV-2 closed under the moon, 高い out, she stands below · IV-2 the dark stone, played on without closing: dark, and one line says why · IV-3 with the stone over her head: the plank answers, the hollows can be seen · II-D: the click on the right corner that failed on rc3 leaves · II-3 step 24: 月 goes on (the stop of `twin.mjs` was the test's). 0 errors in seven sessions. By the lead's runs on this file, exit 0 each: an rc2 climb closed inside IV-1, IV-1 to IV-3 closed after every step, II-3 to its end, II-D by the edge.

**Two rules from it**
1. A test that plays the right way finds only faults of the right way. She is stuck on the wrong one. So: open the game in every state that can be reached, not only in those of the play file (`tools/states.mjs`, `tools/closings.mjs`, new tonight).
2. Every climb in which a tester was ever stuck is kept as a save, and every release opens it. Five are in `/home/claude/gate/saves/` (iv1-, iv2-, iv3-).

**My slip again:** a message said "02:18 (`date`)", the clock had said 02:17:43.

## 2026-12-25 02:52 · Entry 12 · Stage 2, candidate 5 (rc5): **APPROVED**

File `/home/claude/releases/kotonoha-gift-rc5.html`, 5,932,775 bytes, sha256 **f7347365cabb89f8d7099387bd03375225afbc819f019563975c85b09ccda013** (computed by me), commit 4ba9298a. Against rc4 two source files differ (`a4s2.stones.ts`, `a4s3-set.ts`), read by me line by line. So my checks on rc4 (entry 11) and those on rc3 outside the six places (entry 10) count.

It is also a **repair**. Both traps are in rc2, the file he has; I have seen both there with my own eyes: the grey garden (02:51) and the summit without a way down (01:34).

| Point | What, and by whom |
|---|---|
| The climb that rc4 killed | Me: normal page, real clock, first picture after 5.0 s. Then 高い out: she stands below |
| All 440 states of the summit | Lead's run: opened, 高い out, 0 faults. **The 889 below the summit were not run** |
| Every place closed at random | Lead's run: 22 places, 110 closings. I read the lines that are not ok; the missing `hush` I checked: the real interface has it. The other explanations are the lead's |
| **The way of the message** | Me, real clock, in one browser: `giver`, "Come in", her name, "Yes, in an older copy", "Make the gift", her new copy, "Go on from …", and the climb that was stuck in rc2 is free. 0 errors |
| IV-1 | Me: the same save in rc2 grey, in rc5 in colour |
| Release checks, ending | Lead's log, all ok; the 43 pictures of the ending looked at by me as small sheets |
| Map, prints | Me: opened in rc5 |
| **Pixels beside rc2** | Me, quiet machine, 1920x1080, software drawing, twelve pictures each: I-4 1.14 · II-1 1.09 · II-3 1.19 · III-4 1.18 · IV-1 1.13 times the clock time of rc2. II-3 again with the files in reversed order: 1.23. Limit 1.25. Calls, triangles and script: lead's `night.sh` on rc4, inside the limits |

**Changed in §8, line 5:** texture reads per pixel were not counted. The clock time of a finished picture contains them.

**Not proven, and accepted for this stage:** no climb in one piece on one file · bytes per frame are over the limit of B8 in both files (20 to 39 KB) and I-4 keeps 341 KB per visit · no real person, no real graphics card, nobody who hears · whether a beginner learns the words: every tester reads Japanese.

**Small, seen by me, for stage 3:** the freed climb opens with her outside the picture, the first click brings her · II-3 is the dearest place, no room left there for more look · the cover shows a place in black and white even when she has coloured it (Anna feared she had lost it).

### The approved message

`/home/claude/gate/gift/message4.approved.md`. It names the fault of the first file, because he may already have given it to her.

## 2026-12-25 08:03 · Entry 13 · Stage 3, candidate 7 (rc7): **APPROVED**

File `/home/claude/releases/kotonoha-gift-rc7.html`, 6,210,210 bytes, sha256 **73ae16b1d8c3b5a84327907dcd6c85370ebc0ec740dd6533b05a0e5eb081d658** (computed by me), commit d8229c11. It is rc6 (sha256 9231e1e6…, commit 070ab381) with two source files changed, `a1d.play.ts` and `ui/tell.ts`, read by me line by line. Most of my checks were made on rc6 and count for rc7.

**What I found on rc6, cured in rc7, both tried again by me on rc7:** in I-D the hollow for 十 took clicks before it could be seen, over the golden line of 二 (twice by hand; the same click now gives 二) · two slips of paper at once lay over her and the small stone (now one at a time, and the hint of the fork did not come along into I-D).

| Point | What, and by whom |
|---|---|
| The first minutes | Me, by hand, rc6: cover, prologue, I-1 to the first colour (after about 3 minutes of play) |
| I-D | Me: by hand to the stairs, the rest by script in Chrome, 45 of 45 steps. Without a browser also with 十 instead of 二: she gets to the end |
| Word in the hand, one flame, the ring in the grass, the train round the summit | Me, by hand: all four work |
| The last picture | Me: with fourteen flames and, in the climb's picture, with none. He comes down the mountain in both |
| The climb of rc6 in Chrome | Cover to window, three stops. I-D, II-D: a long film was running; both places alone 45 of 45 and 35 of 35 steps. III-3: by hand into the shed, then 19 of 19 steps. So the stops were the test's. It is still **not** one piece; that run on rc7 is going on |
| Old climbs | Me: rc5 into rc6, 50 of 50 lines. rc2, the stuck one, by exactly the way of the message: free, and now she stands in the picture |
| Closings, twin | Lead's runs on rc6: one line and five lines not ok. Read by me; the explanations are the lead's |
| Speed | Me, processor time, II-3, rc2 beside rc7: 0.96 (medians), 1.04 (least). By the clock I had 1.45 with a load of 12: worthless. The other five places are the lead's numbers (0.81 to 1.02, on main before rc6) |
| Pictures | About 590 of the climb and the 43 of the ending, as small sheets |

**Is it still one game?** Yes. Everything new says the same thing in another way: a word changes the world. The flames, the ring and the train ask for nothing. What was too much was the paper, not the ideas.

**Not proven, accepted:** as in entry 12, and: no real person has ever played it · what a beginner learns is shown by AIs in a blindfold only, for Act I up to the middle of I-4 · bytes per picture over B8 · nobody has heard anything.

**Changed in the message:** "two players who cannot read Japanese" and "three test players" were AIs and are now called that · "every click" is "almost everywhere", because `silent.mjs` still counts silences · "every place" is "fourteen", because the prologue, the long ways round and Act IV have none.

## 2026-12-27 23:31 · Entry 14 · A new goal, a timer, and what I want to see

His words, 27 December 23:28, as the lead gave them to me:
> Continue working on the game, polishing or expanding depending on quality. You can blast it with subagents. You have budget of 6 hours time. Use 1 dedicated subagent whoes role is to be handoff judge and yo uare NOT ALLOWED to stop, until he approves. Send him this goal and timer.

**Timer:** 23:28 to 05:28. It replaces the older goals about time. What the game is has not changed (`GOAL.md`).
**Two different yeses.** "This file may go to him" can come at any time. "You may stop" comes only near the end of the timer. A good file at 03:00 is a stage, and the work goes on.

**Correction to entry 13.** The climb of rc7 never became one piece. Part 1 ends in III-3 at 08:11, a second run ends in the window at 11:44 (`/home/claude/gift/proof7`). No file has ever been climbed from cover to window in one piece.

**For the yes at the end:**
1. One file with sha256, the difference to rc7 place by place, release checks with the ending, and one climb in Chrome in one piece.
2. Climbs of rc2, rc5 and rc7 go on in it. For I-5: closed with 0, 1, 2, 3 and 4 tags hung, opened, one more step. All kept saves open.
3. A stranger with both blindfolds, raw log, for I-5 and for every new place: no last hint, never 8 minutes at a standstill. What has no stranger stays out, and the message does not mention it.
4. Pictures before and after of what was polished; a picture costs at most 1.25 times rc2, on a quiet machine; every new Japanese string signed.
5. The answer to her letter must promise nothing in his name, and the message tells him that it exists. The message: at most 150 words, nothing in it that I can't check.

If the candidate is not good enough at 05:15, rc7 stays his file, and we tell him so.

## 2026-12-28 01:59 · Entry 15 · First look at main (40862fe9), no handoff requested

File `/home/claude/strangers/main-40862fe9.html`, 6,839,527 bytes. The machine had a load of about 20, so I played one place only: I-5, by hand, at 1366x625, from an old save, 154 s of game time plus a second session of 28 s, 0 errors. The rest is from pictures and from the raw notes of Klara, Emil, Ida, Petra, Jonas and Mia.

**The gate in I-5: YES,** with two cures before 03:45.
- Seen by me: she knocks, one word 門 · 人 in her hand stands in gold on the door and 閃 on the board · the first sign wakes it, whichever it is · 口, 耳 and 手 (too early) · closed with 耳 in it and opened: all as before. Not seen by me: 日, the answer, the turning. Klara went to the end without the fox's last hint: 4:51 of game time.
- Must: the open bag hides the place. The raised leaf stands in front of the gold (I clicked the gate and hit the leaf), and after she has laid a sign the leaves cover what it does: the question 人？, the two hands. The bag has to go down while a leaf is in her hand and stay down when it has been laid.
- Must: "Push two signs together" is wrong advice here and lay on the golden sign, on the eyes and on the mouth. `fan-tip` does not follow the paper rule. (It comes three times in a game at most.)

**The answer to her letter:** read (all entries of the table in `replies.ts`) and seen in pictures. It promises nothing in his name. Yes.

**Story, open:** IV-D stands between IV-2 and IV-3. Guests of all three peoples drink tea at one table there, and one place later three of them have not spoken for years. That takes the best moment of IV-3 away.

## 2026-12-28 02:52 · Entry 16 · Second look at main (8a6ba8ed), no handoff requested

File `/home/claude/strangers/main-8a6ba8ed.html`, 6,901,132 bytes. By hand, in short pieces, 0 errors:
- **I-5, the bag:** down while a leaf is in her hand, the gold stands free, closed once it is laid. Cured.
- **I-4, the warm stone:** seen from the first second; one click from the bottom of the picture takes her up and 力 falls out. Cured (Petra had needed 12 clicks).
- **II-D, names: YES.** I typed Honza: ホ, ン, ザ before the moon, twenty shout it, the plates and a picture stay.
- **II-E, Two Drops: YES** for the gift, if the proofs of the candidate hold. By hand only the first dolls; the rest from Nora's report and pictures. She needed no last hint and read three words in the globe from their sounds.
- **III-C, One Cat, Flat: YES** from Emil's report and pictures; the cures after him I have not seen.

**Changed against entry 15:** "at most two new places tonight" now means two on the road (III-C, II-E). IV-D stands behind the end and is not counted; it needs its own proof.

**Still in the way of a good picture:** the slip "Something new lies in your notebook" lay on her in I-4 and across the face of the gate in I-5 while the bag was open; Nora lost the first hole in the sky to it.

**A landing took 30 files back tonight and the tests said nothing.** Before the candidate is built somebody compares the files of every landing since 886bca56 with main, and the list goes into the request.

## 2026-12-28 04:31 · Entry 17 · Stage 4, candidate 8 (rc8): **REJECTED** · candidate 9 (rc9): **APPROVED** 04:54

**rc8**, `/home/claude/releases/kotonoha-gift-rc8.html`, 6,839,798 bytes, sha256 5ba9247b139771d37979e30d8d51662ff04a7149fcaf34fcaaf5fd361ab10416, commit a32022d3.

**Why not:** the game could freeze in III-C. After the end she clicks upstairs, and just before she is at the ladder she clicks the window: `Mine.float()` takes her off the floor while she still walks, `Actor.followPath` asks for the ladders of no floor and throws. The lead's closings found it (seed 332075). I repeated it without a browser and in Chrome on the file itself. The moment is about a quarter of a second long. The freeze itself is read from the code (every later picture would throw too), not watched on a real clock.

**rc9**, `/home/claude/releases/kotonoha-gift-rc9.html`, 6,839,808 bytes, sha256 **08191527f8c319801d6d04fe263e0c2181703abf14e51f14a2f12bab033f9296** (computed by me), commit 8429ccda. It is rc8 with one line changed in `src/core/actor.ts`; I read the diff. What was proven on rc8 and does not touch that line counts for rc9.

| Point | What, and by whom |
|---|---|
| The fault | Me: rc9 in Chrome at the same moment, she flies to the window, 0 errors. Without a browser: the crashing seed, five moments at the ladder, 12 random closings, 0 faults; without the line the same moment crashes. Lead: 4 closings with the seed, 0 faults |
| **One climb in one piece** | Me, in Chrome, all five long ways round, never closed. rc8: 03:56 to 04:20, 1282 clicks, 0 stuck. rc9: 04:35 to 04:54, 1282 clicks, 0 stuck. The first files ever climbed from cover to window in one piece. Two steps (I-3, II-3) use a click on the thing instead of the bot's drag |
| Release checks | Lead, on rc9: all ok, 33 of 33 scenes, 11 kept saves come back in 2.5 to 3.4 s |
| Her climb moves | Into rc9 from rc7 and rc2 in Chrome, closed in I-3, at the end of II-2, in IV-1 and before IV-4. The lead's runs; the end of II-2 also by me, with the old release's own play file. Six climbs of rc7 and rc5 played on to the end: lead, on rc8, without a browser. A climb of rc7 closed in the old gate of I-5 with two tags hung goes on: me, on rc8, the way of the message |
| By hand, rc8 | Me, 0 errors: names before the moon in II-D, IV-1 with the gold and the snowman, the first picture of III-3, 森 in I-3, 林 in II-3, the start of “Breakfast is ready” (**not** to its end; the lead's run went through it) |
| Strangers (AI) | Klara, Petra (I-5), Emil (III-C), Nora (II-E), Ida (IV-D), Vera (II-3), on builds before rc8. The last form of the names in II-D and of the breakfast was seen by no stranger |
| Cost | Lead, beside rc2, on rc8: 0.99 to 1.16 (limit 1.25). New places have nothing to compare with: 163 to 251 ms a picture here, the dearest place of rc2 took 247 |
| Closings, twin | Lead. “She is in the next place” (II-D, II-F): she had walked out of a finished place. “Still busy” (IV-2): only the report says so, I played it on into IV-3. Twin: five steps (three in II-1, two in II-3) after which she or the picture stands a little differently when opened again, no dead end |

**My mistakes tonight:** I told the lead at 03:45 that I-3 stopped because the bot drags too fast. Wrong; a slow drag stops too, and the reason is unknown. By hand it works.

**Not proven, accepted:** real players, real ears, a real graphics card, Windows, Safari. What a beginner learns is shown by AIs only.

**Small faults, after the timer:** the fox in I-2 never solves it when 日 lies in the right mirror (`Ring.show()`, unchanged since rc7; 月 in the free one does) · “Push two signs together” lies on the gold ring in I-3 and on the dotted tree in II-3 · “Something new lies in your notebook” covers a thing in III-3 · the crank in IV-D stands elsewhere in each view · 木 on the dotted tree during Kachi's first scene gives only the joke · II-3 with a finger, the free show after the end: the ledge lies under the drawer (in rc7 too, says the lead) · `report()` of IV-2 stays busy.

**The message:** `/home/claude/gate/gift/message8.approved.md`, 146 words. Taken out: “29 signs after Act I”, because he can't check it.

**The second yes:** the lead may stop at 05:28, not before, when the file and the message are delivered, and the faults above stand in the state document. Nothing built after rc9 goes to him without a new verdict.

## 2026-12-28 05:44 · Entry 18 · The second yes: **THE LEAD MAY STOP**

The six hours ended at 05:28. rc9 (sha256 08191527…) and the message went out at 04:56, says the lead; the file here still has that hash. The small faults stand in `docs/STATE.md`. Seen by me: main clean at 50c117ae, the log of the whole suite (659 tests, 657 pass, 2 skipped, 0 fail), `fork.test.mjs` run again (6 of 6), the fox in I-2 now solves it on main with 日 in either mirror. Four cures made after rc9 are on main only, **not** in his file.

## 2026-12-28 21:13 · Entry 19 · The first human, and a new opening: A.html **REJECTED** 20:41 · rc10 **APPROVED** 21:13, for him to try

**He has played it, and he did not understand it.** His words stand in `GOAL.md`. I had approved this opening three times (rc5, rc7, rc9) and played it by hand on the 25th. I knew the rules, so I noticed nothing; our AI testers read every slip and are patient. On 28 December at 17:40 I played the old file again the way he does: seven minutes, and the goal of the puzzle never once on the screen, a tip lying across the only tag, a right leaf on the river that was answered 90 seconds later.

**What this changes in my work:** before every yes for a first quarter of an hour I play it without reading, I click the most conspicuous thing first, and at least one tester is impatient by rule.

**A.html, no:** the sound check was red (six seconds of silence after "Open", measured by the lead) · whoever clicked the golden place first landed in a picture without the leaf · a leaf dragged from the ground counted only half; both testers had to do it again, four times each.

**rc10**, `/home/claude/releases/kotonoha-gift-rc10.html`, 7,055,178 bytes, sha256 **ab977aa193ad63ed09631abbe7de74250d9149c6aabec8c09d0a032e38453000** (computed by me), commit fd612339. It is A.html with the cures: 28 files; I read the list and the lead's description, not every line.

| Point | What, and by whom |
|---|---|
| His way tonight | Me, by hand, with my rc9 climb of this afternoon: title, "From the beginning", asked once more, prologue without the stray bag. The way back to the old climb I tried in A.html, not in rc10 |
| Every leaf by drag | Me: I-1 three of four, I-2 all, I-3 the ring and the volcano, each in with **one** movement. The fourth of I-1 (person) by click |
| The golden place first | Me: mountain, falls, tree, sky with an empty hand: no harm. In I-1 it is not there yet |
| Wrong leaves | Me: fire on the cup, the volcano the wrong way round: answered at once, and after the first one the rule appears by itself. The sun on the wrong side goes to its own |
| Red gate, big door | One click each |
| Sound | Me, quiet machine: loud from the first second, 17 of 17. Only measured, heard by nobody |
| All together | Me: 157 steps, 6:51, from the title to the volcano, 0 errors |
| Release checks | Lead: all green, 33 of 33 scenes, kept saves of rc9 from I-1 and I-2 come back. Dry climb of everything with all long ways round: 0 stuck |
| Strangers (AI) | Marek and Tomas, impatient, on **A.html**, not on rc10: door open at 4:33 and 4:39, sure 7.4 of 10 on average, both said the rule in their own words after the first right answer |

**Not proven:** a finger · the places after I-2 in the new grammar · whether a human understands it. That is what he is asked for.

**For part B:** a leaf that is dragged skips the best looks: the big 山 over the peaks does not come at all, the timbers are 木 for one second only. Let them stand before the brush comes · from I-3 on the ribbon names the goal, not the solution · the picture slides while she drags near its border · the pause button turns into 休, and Marek looked for his pause.

**The message:** `/home/claude/gate/gift/message9.approved.md`, 145 words.

## 2026-12-28 23:19 · Entry 20 · Stage 6, the file for her: candidate 11 (rc11) **APPROVED** 23:16 · candidate 12 (rc12) **APPROVED** 23:19

His words of 21:35: "Work on polish, work on fun. Close out the game if you did not, its already long enough as it is. 23:32 / Perfect, add it as well as the task above. GL !" ("it" = both readings of a kanji, kun and on.) They stand in `GOAL.md` now.

**rc11**, `/home/claude/releases/kotonoha-gift-rc11.html`, 7,178,009 bytes, sha256 **bbae6d136a2178b3d8209e9645105774b92994e38ee9b0a352078a944f8359a7** (computed by me), commit 27bcf64c.

**rc12, the file that goes to him**, `/home/claude/releases/kotonoha-gift-rc12.html`, 7,178,159 bytes, sha256 **9a9e3ae3e586df550b71dc2b300010804126e17dc1b5d4d56fa41708e7b3777f** (computed by me), commit 837c6bba. It is rc11 with two changes, read by me: I-4, while the man holds the leaf out the ribbon says "Take the leaf." · I-5, with the ear in her bag the golden place beside the mouth sleeps until the gate hears. So what was proven on rc11 counts for rc12. Played by me on rc12 itself: I-4 up to 女 on the woman, I-5 from an old climb up to the answer 人, 0 errors. Lead: release checks green to the last line, both places dry with a reload after every step, 24 climbs of rc10 closed at that gate open.

rc11's difference to rc10 (fd612339): 239 files. I read the list, the new lines on the screen and the lead's description, not every line of code.

**My NOs of this evening, on builds before it, all cured and in it.** They came from playing the way he does: click the gold first, drag straight from where the thing lies, read only the ribbon.
- II-1: the golden ring under the board き could not be clicked. (Now a test asks every golden place in every place: `tools/gold.mjs`.)
- III-1, III-3: the ribbon named something that was not in the picture.
- IV-3: whatever was dragged onto the stand stayed in her hand. Cure by me.
- I-4: an impatient tester (Lukas) got stuck at the woman and wanted to close the game. The leaf 子 had no place in the picture, the child ran away with its place, four stones glittered, the fox said nothing. Cured by the lead; the last reason (the lens leaned in to her) found and cured by me. Played again by me in Chrome to the plough: each leaf with one drag.
- The notebook gave away 火山 before I-3.

| Point | What, and by whom |
|---|---|
| **One climb in one piece** | Me, rc11, in Chrome, cover to window with all five long ways round, never closed: 22:48 to 23:15, 1259 clicks, 0 stops. One step in I-3 uses a click instead of the bot's drag. Its pictures: about 60 of 1028 as small sheets, nothing blank or torn |
| Release checks | Lead: all green, 33 of 33 scenes, kept climbs of rc9 come back, her copy to the last picture |
| By hand, on rc11 itself | Me: his way with my rc10 climb: title, "Go on", the volcano put to sleep. The word `giver` typed on the new title, "Come in", the form (the tool never types it). I-5 from the knock to "Tell the gate who you are", with the wrong leaf first. 0 errors |
| By hand, on builds of this evening | Me: I-4 whole, II-1 to the first passenger, III-1 to the bell, III-3 to the shed, IV-3 to the fire. 0 errors |
| Both readings | Me: all 121 rows read, every reading and every example word right as far as I know; card and page of 山 seen in Chrome, word for word what he approved. Signed by a second AI. No native speaker |
| New lines on the screen | Me: all 231 of them, up to rc12. Every goal is a verb and a thing |
| Strangers (AI), impatient | Lukas I-3 and I-4 (stuck there, on 797d3849), Eva III-2 and III-3 (sure 7.0 of 10, laughed). Nobody has seen I-4 since its cure except the lead and me |
| Loudness beside rc9 | Me, from the climbs: 23 places between -3.7 dB (prologue: its music waits for the star now, on purpose) and +3.7 dB; III-D -3.0 |
| Dry climb, old climbs, Japanese | Lead, `/home/claude/gate/gift/rc11-proof.md`: everything with all long ways round, 0 stuck; climbs of rc10 and rc9 go on in most places (list there); the second reader (an AI) signed all new Japanese |
| Cost beside rc2 | Not measured tonight |

**My mistake tonight:** at 23:04 I sent a NO for I-5 ("the only gold refuses 耳") and asked for a second build. Wrong: as soon as the leaf is in the hand, a golden 耳 as tall as a house stands on the gate. I had only seen the pictures before and after a fast drag. Taken back at 23:06. The lead cured the small rest of it in rc12. Look at the film before you say no.

**Small, for another day:** the fox does not say where the ear goes when it is in the bag already · III-1: the golden place of the girl lies mostly behind her cap · old climbs in II-4, II-F, II-E, III-1, III-3 and III-D not tried on this version.

**Not proven:** no human has played it to the end · nobody has heard it · a finger · Windows, Safari, a real graphics card.

**A riddle solved:** the drag in I-3 at which the bot always stopped (entry 17: "the reason is unknown"). With the bag open the bot grabs the leaf in the row underneath it. The tester, not the game (found by joy).

**The message:** `/home/claude/gate/gift/message11.approved.md`, 147 words.

---

## 2026-12-29 03:26 · Entry 21 · Stage 7, three more hours: candidate 13 (rc13) held in reserve · candidate 14 (rc14) **APPROVED** 03:26

His words of 00:49: "Keep going, keep improving it. 3 more hours." Timer to 03:49.

| File | |
|---|---|
| rc13, `kotonoha-gift-rc13.html`, 7,245,667 bytes, sha256 64c62e82a46cc6754e906f4da34c49a34cc8b5fd760fe061e117e07eb6cca69b, cee48cbd | nothing against it; kept as the fallback |
| rc14, `kotonoha-gift-rc14.html`, 7,246,082 bytes, sha256 91ba09746b061904f706a8c4281250737aed92f0364e9e939d7be64311d4cd6b, 9d27c8eb | rc13 plus 23 lines in IV-4 and one in I-2 (read by me); two of them in the engine, asleep unless a place asks for them, and only IV-4 asks |

**What I did:** I played on as he plays (reads nothing, clicks at once) and sent every point the moment I had it.

| Point | What, and by whom |
|---|---|
| **The climb** | Me, rc13, in Chrome with all five long ways round, in TWO pieces: cover to II-2 (02:55 to 03:03), then II-2 to the window with a save from its door (from 03:06). It stopped once, and not because of the game: a card, which stands still since tonight, lay over the spot in the pool that the bot insisted on; the golden ring beside it was free. At the window at 03:25, 26 places and forks, 0 errors; a card lay over the next thing twice in the second piece, and the bot waited as a person would. 115 of its 1024 pictures looked at as small sheets: nothing blank or torn. (IV-D is not on this way; it was played without a browser) |
| **The ending by hand** | Me, IV-4 on the commit of rc14, first picture to the window, 6:44 of play, 0 errors. The bow half a second after the click; "This one you may open." stays; no slip on the hidden lines; the letter reads itself line by line. The best thing in this game |
| By hand | On rc13: my own rc12 climb goes on from the river to I-2; `giver` on the title up to the form; pause says "Place 2 of 18". On builds of tonight: I-4 to the plough with quick clicks, III-2 to the second street, III-3 to the snow |
| I-2 on rc14 | The bot in Chrome, 28 steps; without a browser with a fresh game after every step |
| Release check | Lead: rc13 green, rc14 green, 33 of 33 scenes. On rc14 also the whole way of the giver: form, "Make the gift", her copy opens, from IV-4 to the last picture, 0 errors; pictures seen by the lead and by me |
| Dry | Lead: all 25 places on cee48cbd, and the climb in one piece with all long ways round: 0 stuck. IV-4 of rc14: 119 steps with a fresh game after each |
| Old climbs of rc12, the file he has | Lead and builders: II-1 8, II-2 22, IV-3 44, III-1 29, III-2 8, I-D 23, I-5 8, I-4 12, and 8 inside IV-4: all go on. rc10 and rc11: hardly tried |
| Japanese | The second reader (an AI) signed everything new since rc12 at 03:01 |
| Unit tests | Lead: 409 pass on fe689f57; what came after was tested where it was touched |
| Pace against rc12 | Me: prologue 60.7 s instead of 74.6, longest time with her hands tied 4.7 s instead of 14.6; I-1 84.6 instead of 97.1; I-4 146.7 instead of 154.2; III-4 297 instead of 305 (so: not shorter) |
| Loudness | Me, first eight places: within 1.1 dB of rc11 |
| Cost | Not measured |

**A TRAP IN THE FILE HE HAD (rc12), found by the tester Karel at 02:22:** in I-4, whoever clicks the man in the mud again while his hand is still opening never gets the leaf, and the ribbon goes on asking what he is holding. I had approved that file; I had played the place by hand and never clicked twice. Cured by the lead, seen by me in Chrome with three quick clicks. The lead told him the way out at 02:33 (close, open again, click once); I tested that on the code of rc12 afterwards: true.
**A second one, found by the helper `prover`:** III-4, whoever closed the game within one second of the last swapped lamp could never go on. Cured.

**My NOs tonight, all cured:** the golden ring on the big pool took no click (II-2) · one click on the way out did not leave I-4 · the new rule of the ribbon gave answers away · two of three clicks on the drawn plough missed.

**The new rule of the ribbon** (what it names and is not in the picture is shown once for three seconds; the testers' worst point): I measured it in 24 places, 3 seconds of rest after every step (not IV-4; of the prologue only the first steps, II-F not to its end). It fired 20 times in all, once in Act I. In III-2 "Find it" went to the very lamp she was to find. Now a line with "Find" shows only what the scene names; what stood in a still picture for four of the last ten seconds is not shown again; a hand that is aiming keeps its picture.

**Patches of mine in it:** the ribbon of I-4 and the cards of 女 and 男, which had never appeared there (the place gave the word before the lexicon had confirmed it) · the rule above · III-2, second street: the boy says what is in the parcel, and the shop sign takes it · the whole plough can be clicked.

**My mistakes tonight**
- My list of 01:00 began with "she walks too slowly, eleven minutes of the game". Wrong: the tool does not see that she runs after a real click (4 to 5.6 metres a second). Taken back within three minutes. "II-2 feels most like work" was wrong, too: by hand it is the funniest place.
- On the 28th I let "Pull the plough" pass although the picture stood at the wall. Filip got lost exactly there tonight.
- At 02:59 I nearly raised a false alarm about the lead's line to him, because my test counted a taken leaf as a missing one. Measured again before I wrote.

**Small, for another day:** the card "手紙 letter" lies on the first corrected line of the diary for about three seconds, in the best moment of the story · the fox's head comes apart for a second and a half while the writing rises (since 23 December, needs a change in the engine) · a click on a card pins it, so a click meant for what lies under it takes three clicks · a click on the upper beam of the red gate in I-1 leads beside it, the second one through it · the drawing of the lamps between two places was not seen with a real clock.

**Not proven:** no human has played it to the end · nobody has heard it · no native speaker · Windows, Safari itself, an iPad, a phone, a real graphics card. Tried and fine: Firefox and WebKitGTK in I-1 and I-2, real touches in Chrome in I-1.

**The message:** `/home/claude/gate/gift/message12.approved.md`.
