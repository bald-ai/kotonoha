# STAGE: ground, ways and buildings

Owner: stage designer. Code: `src/kit/stage` (ground, ways, composing), `src/kit/arch` (buildings and props). See them all: `#scene=kitprops --cam <name>`, a composed place: `#scene=kitstage`.

## 1. A place in ten lines

```ts
import { Stage } from '../kit/stage';
import { torii, archBridge, stoneLantern, signStone, shrine } from '../kit/arch';

build(ctx) {
  const W = { gate: ctx.ch('門'), river: ctx.ch('川') }, st = new Stage(ctx, { shot: shots.main, pal: 'trailhead' });
  const low  = st.land([[-14, 12], [14, 12], [13, 4], [-13, 3]], { y: 0, side: 'bank' });          // [x, z] points, any order
  const high = st.land([[14, 5], [6, 2], [3.5, -4], [14, -7]], { y: 1.7, side: 'rock' });           // '!' as third value = sharp corner
  st.steps([[1, 7], [5, 0]], low, high, { width: 2.4 });        // rough line; it ends where the high ground begins
  st.bridge(archBridge, { word: W.river }, [-7, -2], [5, -3]);  // any two points on the banks; the span is measured
  const gate = st.put(torii, { style: 'dark', word: W.gate }, [6, -2], -0.3);
  st.put(stoneLantern, {}, [8.7, 0.4]);
  gate.at.front;                                                // named places, in world coordinates
  st.done();                                                    // meshes, floors, blockers, lamps
}
```

`st.height(x, z)`, `st.on(x, z)` give the ground. `land.height`, `land.outline`, `land.walk` are for scattering plants. `land.nav.on = false` closes a floor. `st.geo('far')` is one more mesh (names starting with `far` cast no shadow); everything else goes into two: `ground` and `built`.
`pal` = the name of a place in `look-palette.ts` ('trailhead', 'ferry', 'shops' ...) or of an act ('autumn', 'river', 'town', 'summit').

## 2. How to make it a picture

1. **One light, one goal.** The light stands behind the goal (`mood.sunYaw` about 160 to 195 for a shot with yaw 0, `sunPitch` 30 to 40). Shadows then fall towards the viewer and lie on the ground as shapes. Clear a flat, bright floor for the best one: the gate's.
2. **Nothing behind the goal but mist.** Take hills and trees out of a gate opening. The brightest spot of the picture is there.
3. **Three depths:** something dark against the lens (branch, grass, eaves), the place, pale distance.
4. **Heights differ by 0.6 m or more.** Then every mass has an edge that can be drawn. One big mass beats three small ones.
5. **Dark things stand in front of light ones,** the red scarf in front of neither red nor orange: `style: 'dark'` for gates and bridges near the courier.
6. **Draw the way first.** Stairs and paths are the lightest thing on the ground. The eye walks before the feet.
7. **Look at it 240 px wide.** What do you see first? If it is not the goal, take something away.

Composing by eye: `st.lens.xz(0.78, 0.62, 1.7)` = the place on ground of height 1.7 that appears 78 % across and 62 % down the picture. `st.lens.at(0.4, 0.1, 60)` = a point 60 m behind the middle.
Low shots (`pitch` 9 to 14, `fov` 20 to 24) make things monumental; steep ones (22 to 30) make floors readable for a puzzle. Give a scene one of each.

**A sketch in seconds:** `node tools/sketch.mjs a1s1 --cam main,gate` draws any scene without a browser and without waiting for a slot: framing, silhouettes, cast shadows, both states, a stamp of 240 px, and the share of paper, wash and ink. `--cam all` = every shot on one sheet, `--back` finds parts turned inside out. It has no brush, washes or paper: the last look is always `tools/shot.mjs`.

## 3. Edges of the ground (`side`)

| | for |
|---|---|
| `rock` | cliffs: leaning blocks, cracks, mossy ledges. From 1 m up |
| `wall` | terraces, courtyards: fitted dry stone. The dearest one: about 100 triangles per metre of wall, 1.5 m high |
| `bank` | grass slopes, river banks; no ink line at the top |
| `cut` | plain earth |
| `shore` | flat beach running under the water |
| `none` | nothing to see there |

`side: (x, z) => ...` mixes them on one mass. With `shot` given, edges that look away from the lens are not built.

## 4. What props hand back

`{ part, block, walk, lights, faces, at }`, all moved together by `st.put` (or `place()` without a Stage).
`faces.front` etc. = a flat place for writing: `{ at, normal, up, w, h }`; `faceQuat(f)` turns it into the rotation `InkGlyphs` wants. Sign faces are dark slate on purpose (contrast 4.5:1).
Every builder takes `word` (reveal channel), `pal`, `seed` and `line` (`'bold'` for the one landmark of a picture, `'use'` for what can be used now, `'thin'` for scenery).

| File | Builders |
|---|---|
| gates | `torii` (red, dark, stone, wood) |
| lanterns | `stoneLantern` (kasuga, yukimi), `paperLantern`, `lanternLine`, `hipRoof` |
| bridges | `archBridge`, `plankBridge`, `slabBridge` |
| stones | `signStone` (slab, tall, round, point), `milestone` (`old: true` = the tall mossy one), `seat` (sun, moon), `stele` |
| shrine | `shrine`, `sweptRoof` |
| things | `skyMirror` + `mirrorDisc`, `basin`, `fire` (basket, bowl), `inkstone` (2 or 3 slots) |
| shore | `pier` (runs out along +Z, brings its floor), `bridgePost` (red, old; `rail` = a broken stub), `mooringStone`, `hull` (any wooden boat: length, width, bow, sheer; `half(t)`, `rim(t, side)` to build on), `punt`, `raft`, `umbrella` (`open` 0..1), `umbrellaStand` |
| posts | `poleLantern` (hook, box, twin), `noticePost` (roof, plain), `signpost` (arms), `postBox` (the same in every act; the fox sits on `at.sit`, on `faces.top`), `stake`, `bench` (stone with `faces.back`, wood), `stump`, `plantingRing` (`faces.kerb`), `lookingStone` (`faces.top`), `farStage` (background) |
| houses | `house` (`floors` 1/2, `roof` eaves/gable, `cover` tile/straw/bark, `front` shop/home/closed, `snow` = thick snow, `stilts` = river house with a veranda you can walk on, `glow` = the windows' own channel; front line at z = 0; `faces.window`, `faces.sign`, `at.hook`, `at.door`), `farTown` (26 roofs in rows, about 1,500 triangles), `snowOn` (thick snow on any surface) |
| garden | `tiledWall` (`path`, `style` plaster/earth/stone), `fence` (bamboo, boards, brush), `sweep` (any cross-section along a line, clean corners), `gardenGate` + `gateLeaf` (a long cloth hangs from `at.clothL`, `at.clothR`), `henhouse` (`faces.board`), `nest`, `rack`, `shoeShelf`, `tub` · fields: `scarecrow` (stands like 大), `plough`, `heightPost` (`faces.n0` ...), `bathHouse` (`faces.left`, `faces.right`), `bigRope` |
| cable | `cableCar` (4.4 x 2.6 x 3 m, near wall cut away; sockets `at.c0` ..., plates `faces.ad0` ..., `faces.mark`, `at.hang`), `cableDoor`, `bigButton`, `cableLine`, `pylon`, `stationSign` (`faces.r0c0` ...), `buffer`, `vending` (`faces.win0` ..., `at.b0` ..., `at.lever`) |
| street | `lampBoard` (dark board with cells for lamp letters, `faces.l0` ..., on chains with `hang: true`), `knifeSwitch` + `knife`, `slideGate` + `slideLeaf`, `outhouse` (heart window with its own channel), `parcel` (`faces.label`), `sled`, `cart` · Act IV: `sentenceStone` (parts top to bottom: `{ text: 2 }` or `{ slot: 'round' / 'long' / 'square' }`; faces `t0` ..., `s0` ...) + `tileFor` |
| paper | `rope`, `shimenawa`, `shide`, `tag`, `tagLine` |

Along a line: `ropeLine(g, points, { every, boards: [0.2, 0.8] })` = low posts, a rope, little boards (`faces.board0` ...); it blocks the way. `ropeRail(g, posts)` = one post at each point you give.
Snow: `mood.snow` whitens roofs and tops by itself; don't model snow on them.

Moving parts: draw them into their own Geo and use `ctx.prop`.

## 5. Who makes what

Stage kit: ground with its top surface, terraces, cliffs, banks, the BED of a stream, steps, paths, bridges, everything built, standing stones.
Nature kit: trees, loose rocks, moss, grass, reeds, WATER surfaces, falls and foam, mountains, clouds, mist, leaves. `stream()` returns `{ mid, width, level, outline }` to lay water into; `sheet()` is only a plain stand-in.
