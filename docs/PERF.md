# Performance, measured 2026-12-23 10:26 UTC at 1353134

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

## The same file through the keeper's probe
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
