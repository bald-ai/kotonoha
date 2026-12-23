# Performance, measured 2026-12-23 09:51 UTC at e42522a

Command: `node tools/perf.mjs --md docs/PERF.md`. Work per frame in the worst of three states (ink, during a colour flood, everything named), counted on a machine without a graphics card; JavaScript time at 320x180. The machine was busy (load up to 19.1 on 2 cores): median, 95% and build times are too high; counts, bytes and CPU time are right.
Limits (docs/GATE.md B8): 80 draw calls, 300,000 triangles, 3 full-screen passes, JavaScript 1 ms (median) and 2 ms (95%), 4096 bytes, 0 uploads, 0 compiles, 0 read-backs, 400 ms to build, no block over 50 ms.

| scene | draw calls | triangles | full-screen passes | JS median ms | JS 95% ms | JS CPU ms | bytes/frame | uniforms sent | style+layout ms | uploads | compiles | read-backs | build ms | longest block ms | leak KB/visit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| prologue | 30 | 160,150 | 1.48 | 1.90 | 10.90 | 0.70 | 17682 | 73 | 0.00 | 0 | 0 | 0 | 549 | 111 | 139 |
| a1s1 | 43 | 161,960 | 1.48 | 1.80 | 9.40 | 0.80 | 18770 | 108 | 0.00 | 4 | 0 | 0 | 190 | 62 | 262 |
| a1s2 | 54 | 121,107 | 1.61 | 4.40 | 15.70 | 0.93 | 36457 | 80 | 0.03 | 13 | 0 | 0 | 184 | 64 | 402 |
| a1s3 | 34 | 94,232 | 1.48 | 7.80 | 18.80 | 1.01 | 55118 | 142 | 0.03 | 0 | 0 | 0 | 649 | 95 | 253 |

File: 2556 KB (limit 8192). Over budget:

- prologue: bytes per frame 17682 is over 4096
- prologue: ms to build 549 is over 400
- prologue: a block of 111 ms while building (limit 50). Blocks between two breathe(): 28, 15, 25, 27, 17, 14, 20, 30, 19, 24, 21, 23, 25, 111, 26, 14, 27, 20, 27, 31, 2, 3 ms on a busy machine
- a1s1: bytes per frame 18770 is over 4096
- a1s1: uploads during play 4.00 is over 0
- a1s1: a block of 62 ms while building (limit 50). Blocks between two breathe(): 62, 25, 15, 23, 16, 43, 4, 2 ms on a busy machine
- a1s2: bytes per frame 36457 is over 4096
- a1s2: uploads during play 13 is over 0
- a1s2: a block of 64 ms while building (limit 50). Blocks between two breathe(): 0, 30, 21, 14, 15, 64, 15, 20, 3, 1 ms on a busy machine
- a1s2: KB of heap kept per visit 402 is over 300
- a1s3: bytes per frame 55118 is over 4096
- a1s3: JavaScript ms (median) 1.01 is over 1
- a1s3: ms to build 649 is over 400
- a1s3: a block of 95 ms while building (limit 50). Blocks between two breathe(): 0, 13, 85, 31, 35, 51, 23, 95, 15, 45, 34, 23, 27, 21, 21, 19, 31, 35, 32, 14, 0, 2 ms on a busy machine
