# GATE-GIFT: what must be true before he may give it to her

Owner: the goal keeper. Written 2026-12-23 21:06 (`date`) against main 8b51fd7, by reading only: no browser, nothing measured by me. This is the working list for GIFT-READY. The full wording of every item stands in
`GATE.md`; what I changed and why is in `GATE-LOG.md`, entry 7.

- **GIFT** = blocks the gift. **FINAL** = blocks only the final. **–** = known, blocks nothing.
- I want files and pictures that I can open, with the sha256 of the game in the first line, no summaries.
- **From the file you ask for:** A1, A2, sound, one climb with pictures, her copy (b) to the end. **Everything else may come from the candidate of tonight,** if the difference between the two is a list of repairs that I can read in ten minutes. Otherwise one night is not enough.
- A run that the kernel killed is no failure of the game. Show the `dmesg` line and run it again.
- `act2.log:438` means that line of the log in `/home/claude/wt/release/docs/playtests/`.

## 1. What blocks the gift today, dearest first

| # | What | Where I saw it | Smallest cure | How I will know |
|---|---|---|---|---|
| 1 | **After a graphics reset every sign on leaves, notebook and pause button is blank until the page is opened again.** Nobody has this on a list. A laptop that wakes up or changes its graphics card can do the same | `act2.log:438` to 475, pictures 312, 325, 328 in `playtests/act2`. The world came back, the signs did not. My reading, not proven: `inkGlyph()` in `src/ui/brush.ts` keeps signs in small 2D canvases, and only the big canvas is restored | draw them again after `webglcontextrestored`, or keep these canvases in main memory (`willReadFrequently`) | item G3 |
| 2 | **The browser may offer to translate the page.** One click can write the meaning of the Japanese on the screen, perhaps even in the letter, and changes texts under our program. Nothing in the file forbids it | `<html lang="en">` in `src/index.html` and once more in `src/ui/copy.ts:21`; no `notranslate` anywhere | `translate="no"` on both `<html>` lines, `<meta name="google" content="notranslate">` in the head | both files searched: the game and her copy |
| 3 | **The fox solves puzzles without being asked,** after about two minutes without progress. A hint that it gave by itself also counts as her first question, so her second question already solves it. Both testers felt robbed | `src/game/ladder.ts` (45, 80, 120 s); `act3.log:490`, `act2.log:398` | by itself never more than step 2 (except with the setting "It cannot keep a secret"); the solution only at her third question of her own | unit test, and no "solved by the fox, not asked" in the testers' tables |
| 4 | **Two places where people get stuck:** II-3, the beginning (282 s, 2 hints), III-3, every noise twice (375 s, 6 hints) | `play.mjs report act2` and `act3` | with the finisher, your notes of 21:00 are right | two players who have never seen the place solve it without step 3 |
| 5 | **Hints that do not fit the picture:** "the red thing", "the red umbrella", while both are white paper; step 2 in III-3 describes what she has just done, and never says *twice* | `act2.log:371`, `:391`, `act3.log:490` | name the shape or the place, never a colour that is not there yet | every hint of the game read against the ink picture, one list |
| 6 | **She walks into others and is gone:** II-2 the woman on the bridge, III-1 the conductor, III-2 the closed gate, III-3 the robot | `act2.log:409`, `act3.log:77`, `:276`, `:357` | they step aside, or she stops before them | the step pictures of these four places |
| 7 | **An instruction lies on the picture for minutes,** also on the red bridge, the best moment of II-2 | `act2.log:285`, `:304`; `nud.rain` in `a2s2.play.ts:252` has no `seconds` | 10 seconds, like the others | the film of the bridge |
| 8 | **Never done:** her copy played to the end · a save from PARTIAL 1 in the whole game · Firefox and WebKit beyond the first four places · a browser really closed between two evenings | your message, `giftcheck.mjs`, `other.mjs` | do it | G1, B15, B7, G2 |
| 9 | **IV-1 and IV-2 are not finished** | STATE, 20:52 | finished with the second candidate, or not in it and named in the message. A word of the letter that lives there then needs another home | a row in ART-REVIEW, the B14 test |

## 2. Gate A for the gift

| Item | Evidence I want, and its form | Not good enough today | I check |
|---|---|---|---|
| **A1** honest | `docs/releases/gift.message.md`, the exact text (§6 says what must be in it) | the draft of 20:58 is good. Still missing: try it ten minutes on her computer · one fixed place for the file, same browser · leave it alone once she has begun · where a good break is · tablet and phone. **GIFT** | every sentence against the file, 10 min |
| **A2** one file | `release.mjs gift`, all lines, for the game **and** for her copy | 5.0 MB: **–** (limit 8, 4 is a wish) | my `a2.mjs` and `csp.mjs`, 8 min of machine |
| **A3** stable | `fullrun.mjs --release gift --runs 3 --shots`: cover to window, sound on, closed and opened once in every place. `dry.mjs --all` with `--first hand` and with `--first drag`. `gate/wild.mjs`, 5 minutes in **each** of the 19 places (II-F counts as one) from the saves of `dry.mjs --all --saves` | your soak stays in the prologue and proves little. In I-3 a leaf taken from the bag first did not go in: cured in 41e4c32, the other places are not tested both ways. Any exception: **GIFT** | my random player in four places of my choice, 15 min of machine |
| **A4, A5** | replaced by B11, B12 and B16 below | | |
| **A6** fast | §5 | §5 | `gate/count.mjs`, all places, both states, 10 min of machine |
| **A7** sound | the loudness line that `fullrun` prints for every place, and a table with LUFS and peak of all places, two of them measured again in Chrome | the offline sound tool was 6 dB wrong once this evening (cured in 5297bef). A place that is silent by accident, or a peak above −1 dB: **GIFT**. Silence on purpose (III-3 …): name it in the table | `sound.mjs`, `mute.mjs`, 5 min |
| **A8** | see B14 | | |
| **A9** secret, questions | the message; her name and device asked again if he has not answered | he has not answered. **–**: the gift must work without his answer | with A1 |
| **A10** work goes on | STATE with the next milestone, wake-ups until the evening of the 24th, a bundle that contains the commit of the file | the last wake-up is 09:05 on the 24th. **GIFT** (two minutes of work) | 3 min |
| **A11** called what it is | the message says: you can give it to her now, and I keep working on it until the 26th | | with A1 |

## 3. Gate B for the gift

| Item | Evidence I want, and its form | Not good enough today | I check |
|---|---|---|---|
| **B7** in her browser | One climb with the mouse alone and one by touch alone in Chrome. One climb each in Firefox and WebKit. `uicheck` at all its sizes. One picture of every place at 1366×625, 1536×730 and 1440×790 (real windows are flatter than screens), at 2560×1440, 3840×2160 and on a tablet both ways. Phone: what she sees | Firefox and WebKit: four places. An error or a dead end there: **GIFT**, because on a Mac a double click opens Safari. A picture that is only less beautiful: **FINAL** | 20 pictures, and her copy in WebKit for 5 minutes, 15 min |
| **B9** no listening | one climb without any sound system (`dry.mjs --all` is one); the search for voice functions and audio files | known to be fine | 2 min |
| **B10** music is ours | the table of A7; for every place: how many seconds until the same bars come again | nobody has ears: **–**, the message says so | I read the table, 3 min |
| **B11** gentle | one table from `play.mjs report` of **all** testers: puzzle, seconds, hints asked, hints not asked, who solved it. Limits: half of the puzzles within 3 minutes, none over 8, none solved by the fox without being asked | section 1, rows 3 to 5: **GIFT** | the two slowest, by hand, 20 min |
| **B12** AMAZING | ART-REVIEW with a row for all 19 places, cover, notebook, letter and ending, every line 4 or more. The step pictures of one climb. Three fresh agents who see 24 pictures and nothing else: their own words in `docs/playtests/pictures-1.md` to `-3.md`, and the three weakest places looked at once more | six rows are there, III-2, III-3, II-4 and II-F in work. No row for the prologue, I-1 to I-3, III-4 and Act IV. A place without a row, or with a 3: **GIFT** | all step pictures as sheets, eight in full size, 25 min |
| **B13** a gift from him | G1 | G1 | G1 |
| **B14** Japanese right | `release-ja.mjs` for the gift build: every string with reading, meaning and place. Every change since 770f5b4 (19:56, the end of the second review) of a Japanese string, of an explanation of a sign or of the letter's English, signed by somebody who did not write it. The output of "letter ⊆ taught" for the places in **this** build: word, where it was met | two good reviews exist. After that explanations of signs (閉, 炎, 秋 …) and the first line of the letter in English were changed, unsigned: **GIFT**, small. The two torn labels in IV-3: **–** | I read the whole list tonight, 15 min; in the morning only the changes, 5 min |
| **B15** start to end | the climbs of A3. Saves from PARTIAL 1 (in the prologue, in I-2, after the closing card) opened in the whole game and played on to II-1 | never tried: **GIFT**, he may have started today | I open one, 5 min |
| **B16** played by outsiders | Four testers, one per act, each starting from the **true save** of the act before, with a full notebook, on the file of tonight. Raw logs. Act IV: she says what every line of the letter means **before** the English appears | The testers of Acts II and III began with an empty notebook, so nobody knows how the second evening feels. **GIFT**: Act IV and II-3/III-3 again. A whole game by one person: **FINAL** | I read the logs, 15 min |
| **B19** the secret holds, the ending lands *(new for the gift)* | One table: every text and picture before IV-3 that touches the fox, the envelope or "Tegami", **with tonight's new lines in it** (the goals of all places, `s42.hill`, `s42.moon`). The page of the prologue in a copy **with names**, both ways up: not her name, not his, not 大好き. A film strip of the prologue beside one of the ending. After every act the testers' answer to "what is the fox?" | five slips were found and cured (REVIEW-EN §1). The prologue shows the real letter with his settings (`prologue.hold.ts:98`): with names nobody has looked. A tester guessed it in II-2; that is allowed, a statement by the game is not | the ending by hand, minute by minute: §6 |

Not asked for the gift: B1 (passed at 18:14), B2 to B6, B17, B18.

## 4. New items

| Item | Evidence I want, and its form | Not good enough today | I check |
|---|---|---|---|
| **G1 her copy, to the end, in her name** | Three copies made on the giver's page **without internet**, one of them made in WebKit: (a) nothing filled in, (b) Kateřina, Petr, cocoa, a Czech note of 160 characters and a drawing, (c) the hardest name: 12 katakana with ヴ, ッ, ー and a small ィ. Each played from the envelope to the window by the bot. Pictures: envelope, badge and sky in III-4; first and last column of the letter; the back with his note; the credits. **Her name changes the puzzles of Act III** (`marketSet` in III-1 and III-2), so also `dry.mjs`, III-1 to IV-4, with ten names, one of them with two signs (アン) | walked: form, file, cover. Never past the cover. **GIFT** | I am him, then I am her: §6 |
| **G2 a computer that has never seen it, and the second evening** | Her copy in a new profile, network off, from `file://`, at 1440×900 @2 and 1366×768. Browser **process** ended in II-2, started again, file opened again: she is where she was. The same after the file was moved to another folder, in Chrome, Firefox and WebKit | reload is tested hundreds of times, this never. Second evening lost: **GIFT**. Lost only after moving the file: **–**, but the instructions say "put it in one place and leave it there" | one real close and reopen, 5 min |
| **G3 the lid closed and opened** | A test that throws the graphics context away while the bag is open, the notebook is open, in II-3 and on the letter. Pictures before and after, and no console line | section 1, row 1: **GIFT** | the four pairs of pictures, 5 min |
| **G4 after the 24th** | Her copy is a world of its own (`store.ts`: a drawer for every copy), a newer copy starts at the envelope. One sentence for him: once she has begun, leave her file alone. For the final: "Take your climb with you" from an old copy into a new one | the sentence: **GIFT**. The test: **FINAL** | with A1 |
| **G5 how long is it** | Minutes for each act, from the testers | nobody knows. He has to plan an evening, and the page tells him when to be in the room and when to leave it: **GIFT**, one sentence | with A1 |
| **G6 a tablet or a phone** | One sentence that is true. A file does not run there from the mail or the Files app (log entry 1, risk 6): her copy would have to be a web page, and then her name stands on that page | no answer about her device. **GIFT**: the sentence only | with A1 |

## 5. The numbers you named

| Number today | Limit | The gift | Why |
|---|---|---|---|
| II-1: 16 kana unknown at once | 12 | **FINAL** | the blindfold tester finished II-1 in 3:33 without one question to the fox and was proud of it |
| 7 signs with one clue (下 紙 雨 来 ゴ グ ハ) | 2 | **FINAL** | nobody was lost because of them. If somebody has ten minutes: 紙 first, it is half of the last word |
| about 30 signs that never come back | 10 % | **FINAL** | a loss for learning, not for the evening. Signs of the letter count as coming back |
| 90 of 122 puzzles turn on a kanji (74 %) | 60 % | passed | |
| Garbage 1 to 20 KB per frame in the first seconds, 2.6 to 7 later (*) | 4 KB | **FINAL** | one trace in Chrome, a minute in II-1 and in II-2: it blocks the gift only if a collection holds the page for more than 4 ms of processor time |
| Memory 16 → 37 MB over the climb. Worse: a slow computer kept every place it had shown, with up to 6 MB of buffers each. Cured in 0be3361, on main since 21:02 | × 1.2 | **FINAL**, if the candidate has the cure. Heap and buffers after every place, one climb in Chrome; over 60 MB of heap at the end: **GIFT** | nobody notices 37 MB. Nineteen times 6 MB she might |
| File 5.0 MB | 8, wish 4 | **–** | |
| Build up to 483 ms of processor time, longest block 89 ms (*) | 400, 50 | **FINAL**. Over 150 ms in one block in Chrome: **GIFT** | it happens behind the ink |
| JavaScript up to 0.53 ms median, 1.1 ms at 95 % (*) | 1, 2 | over 1 / 2 in Chrome: **FINAL**. Over 2 / 4: **GIFT** | at 2 and 4 ms three quarters of every frame are still free. In Chrome II-4 and II-F needed 1.2 to 1.55 ms at 19:06 |
| Draw calls, triangles, passes; compiles and read-backs while she plays | 80, 300,000, 3; 0, 0 | more than 10 % over, or a compile or read-back that shows again in a second run: **GIFT** | that is what a weak laptop feels. 82 calls instead of 80 nobody feels. Look at II-4 when the gate opens: three compiles, once (mail of 19:06) |
| Opening the file: 2.4 s of processor time in all, 12 s on the clock at load 22 (Chrome) | 2 s | one run on a quiet machine, 5 s at most: **GIFT** | the first impression. About 100 shader programs have to be translated by her driver; nothing here can show how long that takes on Windows |

(*) Measured **in Node with a graphics card that does nothing**, not in Chrome. For garbage the builder of II-4 found that such numbers don't carry over (4 to 5 KB there, 25 KB in Chrome, mail of 19:06).

**Evidence for this section:** one table of all 19 places from Chrome (`tools/perf.mjs`, processor time, sound worker running), made with the candidate of tonight, date, commit and command on top. `docs/PERF.md` on main is from 10:26 and knows four places: **GIFT**.
The good table of the performance lead is in commit 5d02480 and at 21:03 on no branch (`git show 5d02480:docs/PERF.md`): don't lose it.

## 6. What I do with my own hands, and when I need the machine

**Tonight, on the candidate of 23:30: from 23:45, 2 h 45 min.** One browser slot for me alone, one more for the testers, at most three builders at work. With the load of this afternoon it takes twice as long.

| Minutes | What |
|---|---|
| 15 | I am him: file without internet, word *giver*, names, note by hand, "Make the gift", read the letter |
| 15 | I am her: my own copy in a new profile, envelope, prologue, wind |
| 30 | III-4 from the badge to the name on the envelope |
| 60 | IV-3 from the last word to the last picture of the game, minute by minute, as in entry 4. In between: end the browser, start it again |
| 20 | the two slowest puzzles of the testers' table |
| 25 | step pictures of the whole climb and the Japanese list, while my tools run (`sound`, `mute`, `csp`, `overlap`, `count`, `wild`) |

You get my list of faults at about 02:30.

**In the morning, on the second candidate: 75 min from your request.** 10 the difference to the first candidate, commit by commit · 15 your evidence · 30 her copy again, envelope, name, letter to the end · 10 what was wrong tonight · 10 the message, sentence by sentence.

**The message must hold, in this order, in at most 250 words:** you can give it to her now · how to make her copy, in three steps · try it for ten minutes on her computer, then make a fresh copy · how long it takes and where a good break is · put the file in one place; the same browser remembers; once she has begun, leave the file alone · what happens on a tablet or phone · what nobody could test: a real graphics card, Windows, Safari on a Mac, ears, somebody who reads no Japanese · what is known to be wrong · spoiler: the letter speaks in his voice and says that he loves her, and he can read it with its translation on the giver's page · two questions: her name, and the line that P shows.

## 7. The clock, with room for one rejection

| Time | What |
|---|---|
| until 23:30 | section 1, rows 1 to 7. Rows 2, 3 and 7 are small |
| 23:30 | candidate one, `release.mjs gift`, from a main that contains 0be3361. Testers for all four acts start on it, from true saves. In the second slot, over night: three climbs, touch, Firefox, WebKit, copies (a) and (c), the ten names |
| 02:30 | my list |
| until 03:00 | art rows may still land. From then on only repairs from my list and the testers' lists, and nothing at all after 05:00. Candidate 5 of PARTIAL 1 failed because of a late improvement |
| 05:00 to 05:30 | a quiet machine: nobody works. Start time, garbage trace |
| 06:00 | candidate two: candidate one plus repairs. The five things from the top of this page |
| 07:30 | request, with everything in this file |
| 08:45 | verdict. If it is no: one repair, a new request by 10:00, a verdict by 10:30 |
| 11:00 | the last moment at which the evening is not in danger: he still has to make her copy and try it for ten minutes |

If something in section 1 is still open at 06:00, tell me then and not at 07:30. We decide together what goes out without it, and the message says so.

## 8. Stage 2 (written 24 December, 21:03): the evidence I want at 00:15

Sections 1 to 7 are from the 23rd; their clock is void. For stage 2 only this list counts.
Every run on the released file or on a copy made from it, sha256 in the first line. A stop in a log is explained with a picture, or it is a fault.

| # | What | The evidence | It blocks when |
|---|---|---|---|
| 1 | The file | `release.mjs gift`, all lines, with the ending; path, sha256, commit | a line fails |
| 2 | One whole climb in Chrome, cover to window, in one piece, one picture per step. Then every detour that is in: from its fork, through, out into the next place | `fullrun` log and the folder of pictures. First set `b.from = id` in `place()` of `fullrun.mjs` | any stop that is the game's |
| 3 | **Her climb moves.** She may be playing rc2 already, and a new copy starts at the envelope (`store.ts`: one drawer per copy) | Three climbs made in a copy of rc2 in Chrome: in I-3, at the end of II-2, before IV-4. Brought into a new copy by exactly the way that the message describes; a picture before and after of each | a word, a colour or the place is lost. If it can't be ready: the message says "if she has begun, she stays with the file she has" |
| 4 | Somebody plays who has never seen it | Act IV from the true save to the window, blindfold, raw log. No stranger has ever played Act IV. The same for every new place that is in | she needs the fox's last hint, or stands still for 8 minutes |
| 5 | Speed, because ART-2 changes the pixels of every place | `perf.mjs` in Chrome, rc2 beside stage 2, same machine, nobody else working: I-4, II-1, II-3, III-4, IV-1. Draw calls, triangles, passes, texture reads, JavaScript median and 95 %, clock time per picture, start of the file | more than 10 % over for calls, triangles or passes · JavaScript over 2 / 4 ms · a picture takes more than 1.25 times the clock time of rc2 |
| 6 | Pictures | One sheet: all 19 places, rc2 and stage 2 side by side, at 1366×625 with the interface. For each new place eight pictures and its row in ART-REVIEW, every line 4 or more | a place looks worse than in rc2; a new place has a 3 |
| 7 | Japanese and the secret | Every string that is new or changed since 6353998, with reading, meaning, place, signed by somebody who did not write it | one is unsigned, or one says what the fox is |
| 8 | The message, at most 150 words | what is new · whether she should change files, and how · what is not tested · the two old questions again if he has not answered | a sentence that I can't check |

**A new place goes in only with 2, 4, 6 and 7.** If one is missing, it waits for stage 3, and the message does not mention it.
**Clock:** 23:30 main is closed. From 23:30 to 00:50 nobody but the release and me uses the machine. 00:15 I begin, 00:50 verdict. If it is no: one repair, or stage 2 goes out in the morning. rc2 is a whole game, so nothing forces us.
