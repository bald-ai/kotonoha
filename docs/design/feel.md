# FEEL: what the hand, the eye and the ear get back

Owner: feel. In order of joy per hour. [x] = on main, [~] = written, not proven, not on main, [ ] = wanted. Rule for all: nothing makes her wait, nothing costs a frame.

1. [x] **She is always seen** (`core/sight.ts`, `beside`): she stops beside a thing, towards the camera, when the usual end of her way would be hidden. Test: `test/core-sight.test.mjs`.
2. [x] **Everybody answers** (`game/greet.ts`): click anyone, she bows, he looks, nods, says again what he said last. Pointed at, people look up. Left alone, she follows the pointer with her eyes.
3. [x] **The world feels the pointer** (`core/touch.ts`), and every surface answers a click with what it is made of (`fx/knock.ts`). Never seen yet at full size: is the swelling strong enough?
4. [x] **Grass makes room** (`room()` in `core/look.ts`). Never looked at in a picture yet.
5. [x] **Small life** (`fx/life.ts`): sparrows, snow birds, fireflies. One bird sits down on her hat.
6. [x] **The fox plays** (`game/fox.ts`): hunts a leaf, copies her, runs round her, runs ahead, hunts the pointer. It sits beside what it shows (`perch`, tested in a made-up place). Its games were never seen, and I do not know that any run waited long enough for one.
7. [x] **Right and wrong**: the thing jumps, the picture breathes in, people nod; wrong is a puff of paper and a tug at the scarf. Never filmed.
8. [x] **Between two places**: the white runs together towards her, footprints cross the empty sheet (`ui/tracks.ts`), the next place soaks out of the paper from where she stands.
9. [x] **The leaf in the hand has weight** (`ui/dangle.ts`). Never tried in a browser: my one test did not get hold of a leaf.
10. [~] **THE WORD IN THE HAND WORKS ON EVERYTHING** (`game/obey.ts`; bigger.md 1 to 4). Branch `feel`. One film (I-4) looked at. To do before it may land: all leaves on everything (`tools/sweep.mjs`, through the dry queue of `tools/slot.sh`), `dry --all`, `--first hand`, `--first drag`, `--wild`, `--garbage`, and films of at least ten pairs.
11. [ ] **A name that is called** (Act III) and **a sentence**: two leaves on one thing within three seconds, 石 then 大 (Act IV). After the end: the whole mountain.
12. [ ] **Traces**: puddle rings, leaves that whirl up behind her when she runs.
13. [ ] Frame cost of 2 to 5 measured with and without, in a browser. Only the triangles and draw calls are known (one call more per place).

**For scene builders.** While a word is at work the mood *dreams* (`mood.dream`): `mood.num()` is what one sees, `mood.real()` what the place has set. Whoever keeps a value to put it back later must take `real()`, or call `mood.wake()` first.
