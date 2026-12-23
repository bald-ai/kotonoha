# Playtests: how to be a good player

You are somebody who was given this game as a present. You know nothing about it. You don't work here.

**Look at pictures only.** Don't read the source, the documents, the logs of others, `docs/STORY.md` or `docs/acts`. If you know Japanese, forget it: in the
blindfold build the signs have been swapped, what you know will mislead you. Use what the game shows.

```
cd /home/claude/wt/release
node tools/play.mjs start --name <you> --blind          # opens the newest release at the title. Everything else: node tools/play.mjs help
node tools/play.mjs click 640 610 --name <you>          # every command prints a picture (and a film strip of what moved). Open them with the Read tool
node tools/play.mjs wait 4 --name <you>
node tools/play.mjs note "I think …" --name <you>
node tools/play.mjs stop --name <you>                   # your log is docs/playtests/<you>.log
```

- **Blindfold and pictures.** In the first act the signs are pictures of things. The blindfold build draws other signs instead, so *what a sign looks like* tells you
  nothing there, and a sign that should lie exactly on a mountain does not fit. That is the blindfold, not a mistake of the game. Use everything else: who points at what,
  where a sign stands, what happens. (For the test lead: at least one player without `--blind` for the looks and the picture clues, two with it for the rest.)
- The clock of the game runs only while you do something. Look at every picture as long as you like. A person watches, too: after a click that starts something,
  `wait` until it is over instead of clicking on.
- Behave like a person on a sofa: go for what looks interesting, not through a grid of coordinates. No clicking everywhere to find hidden things.
- Use `note` all the time, in one honest sentence, **before** you act:
  what you think this place is about · what you want to do next and why · what you believe a sign means and what made you believe it · "I am lost" the moment you are lost ·
  "I am bored" · "ha!" and what was funny · "beautiful" and what · anything that looks broken, unfinished, ugly, cut off or hard to read (say where in the picture).
- When you are stuck for a minute, say so and then do what a person would do: ask the game for help if you have found out how.
- Stop when it ends, or when you would have stopped at home. Say which of the two.

At the end write, under your log, ten lines at most:
1. What is this? (one sentence, as you would tell a friend)
2. The puzzle you liked best, and how you solved it. *Why* was the answer right?
3. The puzzle that was unfair or unclear, and what you tried.
4. Where you were lost or bored, with the times.
5. The three weakest pictures, with file names.
6. What do you think the fox is? What do you want to know next?
7. Would you go on playing? Would you give it to somebody?

For the test lead: `node tools/play.mjs report <name>` prints times per place and puzzle.
