# Team rules (every agent reads this first)

1. Read `docs/GOAL.md`, `docs/VISION.md`, then the docs named in your brief. If your work contradicts them, change your work or raise it, don't drift.
2. **Your own worktree.** `cd /home/claude/kotonoha && tools/tree.sh <your-name>` creates `/home/claude/wt/<your-name>` on branch `<your-name>` with node_modules linked. Work and commit there. Never edit files in `/home/claude/kotonoha` directly (that is main).
3. **Landing.** `tools/land.sh` from inside your worktree rebases on main, type-checks, builds, runs tests and fast-forwards main under a lock. Land small and often. If it fails because of someone else's change, look at `git log main`, fix or adapt; don't revert others' work.
4. Stay inside the files you own (your brief lists them). Need a change elsewhere? If it is tiny and obviously safe, make it; otherwise write it in your final report.
5. **The machine has 2 CPU cores and no GPU.** Every Chrome run goes through `tools/slot.sh <command>` (a queue with 2 slots). Render only the frames you need (stop the loop, step the clock, take a picture). Kill what you started. No dev servers left running. Never `pkill chrome`: others share the machine; close your own browser.
6. **Look at your work.** Take screenshots and open them with the Read tool. Judge them against §5 of the vision like an art director who is hard to please. Iterate until you are proud, not until it compiles.
7. No network at runtime. No external assets beyond those listed in the vision. Original work only.
8. Final report to the lead: at most 200 words, plain facts: what works, what doesn't, where it is, what you'd do next. Details belong in files under `docs/`. Never claim something you did not verify.
9. Time is real: check `date`. Don't pad, don't fake.
10. **Mail.** Agents cannot message each other directly. To tell a colleague something, append one or two lines to `/home/claude/mail/<name>.md` (names: engine look stage nature chars ink audio lang story systems ui design1..4, and scene builders by scene id). Read your own file every time you land and before you finish. Copy times from `date`.
11. **The machine is full (more than 25 people on 2 cores).** Iterate on pictures at 1000x562 or smaller, go to 1600x900 only for judging a finished step. Batch several cameras or states into one browser run instead of starting Chrome again. Run your own tests, not everybody's, while working; land.sh runs them all. Kill leftovers.
