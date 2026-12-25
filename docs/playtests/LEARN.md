# What does she learn? Two players, Act I and II, from nothing

The goal says "people who want to learn basic Japanese". This test asks only that: **what is in your head afterwards, and how did it get there?** Whether the game is pretty or fair is
asked elsewhere (README.md). Read README.md first, all of it holds here as well. Then this page.

## You know no Japanese
Both blindfolds are on: every sign is drawn as another sign, and **every sound in Latin letters is another sound**, always the same one. So what you know about Japanese is wrong here, all of it,
signs and sounds. If a sign looks to you like one you know, it is NOT that one. Never write what you know from outside. Never work out how the blindfold is made (from the order of
the table of sounds, for instance): the moment you do, the test is worth nothing. If it happens by accident, say so in a note.

```
cd /home/claude/wt/goals
node tools/play.mjs start --name <you> --blind --file /home/claude/releases/kotonoha-gift-rc5.html
node tools/play.mjs help
```
Always with `--name <you>`. The clock of the game only runs while you do something. If the game falls asleep or the machine restarts: the same line with `--go-on`.
Do not read the source, `docs/` (except README.md and this page), or the logs of others.

Signs that are made of others show it (a sign made of "person" and "tree" is drawn from the two shapes that person and tree have here). Files before rc6 can not do that: there a put-together
sign is simply another sign. Believe what happens, not what it looks like, and say in your report which file you played.

## What you write down
1. **While you play**, with `note`, in your own words, when it happens: what a sign or a sound might mean and what made you think so. One sentence.
2. **After every place** (a new title comes up), one note for each sign and each sound you have met there, before you go on. Three words are allowed, choose honestly:
   - `KNOW <sign> = <meaning> because …`   you would bet on it, and the game made you sure. Say what did: something I did, somebody pointed, it was in the notebook, the fox showed it, I tried until it was right
   - `GUESS <sign> = <meaning> because …`   an idea
   - `NO <sign>`   you have seen it and have no idea, or you solved the puzzle without knowing what it says
   For the signs of the second act also the sound: `KNOW <sign> says <sound> because …`.
   Write a sign as you see it. Do not look into the notebook for this. What you can only say with the notebook open is not in your head.
3. **Still there?** After places 3, 5, 7 and 9 look at your list from two places before, cover it, and write one note: which of them you still know without looking (`KEPT …`, `LOST …`).
4. Every time a puzzle was solved without understanding (trying, the fox did it, only one leaf was left): `note "SOLVED WITHOUT UNDERSTANDING: …"`. These are the most valuable notes of all.
5. When you meet a sign again in a later place and can read it: `note "READ AGAIN: …"`.

Play like a person at home. Use the notebook if you feel like it, not because of this test, and say when you did.

## The small exam
At the title of Act II, before you go on: notes closed, look at `/home/claude/playtests/exam1.png`, twelve signs, and write the lines (see below) into your report. Then go on playing. The same signs come again in the
big exam: that shows what stays.

## Stop
At the title of Act III (the cable car), or after 150 minutes of play. `stop`.

## The exam, without the game
Close the game. Do not open your notes. Look at `/home/claude/playtests/exam.png`: twenty signs and words, numbered, drawn as you have seen them. For each number one line:

`7: <meaning> / <sound, if it has one> / sure | think | guess | nothing / where I learned it, in five words`

Write it all down before you look at anything again. Then compare with your notes if you like, but change nothing.

## Your report
`docs/playtests/LEARN-<you>.md` in /home/claude/wt/goals. At most two pages:
1. The exam, as you wrote it.
2. A table: place, new signs, KNOW, GUESS, NO.
3. What taught you best (three moments, with picture numbers), and why.
4. What looked like teaching and did not work (three moments).
5. Did you ever *want* to know a word? Did you ever feel you could read? When was the first time?
6. The five changes that would have taught you most.
7. If you recognised anything of real Japanese in spite of the blindfolds: what, where.
