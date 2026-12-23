# INK: the brush

Everything written in KOTONOHA is written by one brush: leaves, tags, steles, lantern signs, the letter, the writing moment.
Code: `src/ink`. In the game: `import { ink } from '../ink/app'` (created by `installInk(app)` in main.ts). Everything below `app.ts` depends on three.js' containers and `core/lean.ts` only.
See it: `#scene=ink` (source: `src/scenes/_ink.ts`).

## 1. Characters in the world

```ts
async build(ctx) {
  const signs = ink.signs(ctx, 40);                    // up to 40 characters, ONE draw call, gone with the scene
  const i = signs.add('木', { position: [0, 1.4, 0.03], size: 0.5 });
  signs.text('ことのは', { position: [-1, 2, 0.03], size: 0.6, vertical: true, style: 'paint', color: [0.98, 0.94, 0.84] });
  signs.setProgress(i, k);                             // 0..1: it writes itself, stroke by stroke, in the right order
  signs.setChar(i, '林'); signs.setOpacity(i, 0.3); signs.setColor(i, 0.8, 0.2, 0.1); signs.place(i, [x, y, z], quat, size);

  const lamps = ink.signs(ctx, 12, { glow: true });    // luminous writing with a halo
  const stele = ink.signs(ctx, 4, { big: true });      // taller than about 200 px on screen
}
```

- Put a character 2 to 3 cm in front of its surface. `position` is the middle of its square, `size` the edge of the square in metres. Unrotated it stands upright facing +Z; `rotation` is a quaternion.
- `style`: `ink` (sumi soaked into the surface), `paint` (flat opaque: signs, gold leaf `[0.93, 0.76, 0.38]`), `carved` (cut into stone, use a darker tone of the stone).
- `layer: 'sharp'` (default) is drawn last at the screen's own sharpness and hides behind things. `layer: 'fx'` belongs to the painted world: paper grain and the ink wipe go over it.
- Two equal characters side by side: give the second `hand: 1`, so that it was written another time.
- Make them in `build()`: then the shader compiles while the ink still covers the picture, and the signs come out with the rest of the scene.
- The first use of a character paints its tile (one small draw call). Ahead of time: `for (const _ of ink.atlas.warm('木林森')) await ctx.breathe()`.
- Changing something touches a few numbers; nothing is uploaded when nothing changed.

**Ink on your own material** (a leaf that bends, water, cloth): `import { NOISE, INK_READ, INK_TILE } from '../ink'`, add `...ink.atlas.uniforms`, and in the fragment shader

```glsl
vec4 g = texture(tInk, inkUv(box, slot));              // box: 0..1 in the character's square, y DOWN; slot: ink.atlas.slot('木')
Ink k = readInk(g, px, progress, 0.5, 0.0);            // px: box units per screen pixel, e.g. fwidth(box.x)
base = mix(base, inkColour, k.cover * (1.0 - exp(-2.7 * k.load)));
```

A tile holds r = ink left on the paper (bristles, dry streaks), g = 1 - time the brush got there, b = distance to the edge (0.5 = edge, ±0.05 box), a = wetness.
One tile serves every size and every moment of writing.

## 2. The writing moment

```ts
const { helped, skipped, misses, seconds } = await ink.write('木', { at: treeAnchor, size: 0.6, color: '#c4512d' });
```

A leaf of washi drifts in. A pale guide shows the character, the stroke to write now is vermilion and a brighter spot runs along it. While nobody holds the brush
(touch screens, or before the mouse moves) it shows the stroke in the air: no words needed.
She brushes stroke by stroke. After each stroke the ink slides into its best shape but keeps a quarter of her own line. After the last one the word's
colour bleeds through the leaf, the ink glistens once more, gold leaf flies, and the leaf flutters to `at` (a point or something that moves, followed every frame).
About 1.2 s to arrive, 0.5 s per stroke, 2.5 s to finish and land.

- **Lenient:** right direction and right place are enough. Stopping early is fine, the ink runs on by itself; going too far is fine, the rest sinks into the paper. A wild stroke sinks into the paper, the guide shows the way again, and every miss makes the next try easier. After three misses any honest stroke will do.
- **Hold Space or Enter:** the brush writes by itself. **Esc:** finishes in a flash. Buttons: `ink.pad.hold(true / false)`, `ink.pad.skip()`. Pen pressure is used when there is one.
- The world is frozen meanwhile (`app.hold`) and costs one print pass per changed frame; it wakes up when the leaf takes off. `live: true` keeps it moving.
- `leave: false` keeps the leaf on screen after the last stroke; `ink.pad.close({ x, y, size })` sends it off later.
- `hooks`: arrive, ready, strokeStart, strokeMove(speed, pressure, x, y), strokeEnd(ok), settle(i, last), finish, leave, land. Sound is already connected.
- Reduced motion (system setting or `ink.pad.reducedMotion = true`): no flight, no gold, soft fades.
- Written from memory (setting "Brush: Free", `ink.pad.free = true`, set by `g.brush()`): no guide and nobody shows the way. The guide of a stroke comes back after a miss on it or after 9 s without a stroke, and leaves again with it.
- The leaf is baked and its shaders compiled at start-up, so the first one does not hitch. (With `#manual` nothing is baked ahead: the first leaf pays for it.)

Colours: `tintOf('木')` in `src/ink/app.ts` has a first set per word; pass `color` to override.

## 3. Characters that melt together

```ts
const shown = await ink.fuse(ctx, { parts: ['人', '木'], result: '休', place: { position: [0, 2, 0], size: 1 }, contact: () => shake() });
shown.remove();                                        // when the sign on the wall has taken over
```

Every stroke of the parts slides, squeezes and settles into its place in the new character: the same ink all the way, 1.35 s, contact at 0.52 s.
`seats` says where the parts wait, in squares of the new character: `[{ x: -0.1, y: 0.5, size: 0.9 }, …]` (x, y = middle, y down, 0.5 = its middle).
On the screen instead of in the world: `new Fusion(painter)` with `new InkGlyphs(fusion, 1)` in your own scene; `prepare()` shows the parts at rest, `play()` starts, `update(dt)` every frame.
Tested with every recipe in `src/lang` (`FUSIONS`).

## 4. Shapes

- `glyph('休')`: strokes in order (curve, width, turns, how the brush lands and leaves) and `components` (亻=人 strokes 0-1, 木 strokes 2-5, with boxes).
- **Blindfold build:** connected. Every shape is looked up through `glyph()`; `setGlyphSwap(fn)` swaps them all and caches repaint themselves.
- **New characters:** everything used in `src/lang/*.ts` is picked up by itself. Run `node tools/strokes.mjs` and commit `assets/strokes/strokes.ts`. Characters needed elsewhere: `src/ink/glyphs.txt`. A test fails if one is missing.
- **Credit** (required by the licence): show `STROKE_CREDIT` in the credits. Text: `assets/strokes/LICENSE` (KanjiVG, CC BY-SA 3.0).

## 5. How it works

`tools/strokes.mjs` compiles KanjiVG into `assets/strokes`. `strokes.ts` reads it. `shape.ts` turns centre lines into brush movement: 72 samples per stroke with position, width, dryness, wetness and time.
`painter.ts` draws samples on the GPU, one instanced draw call per character, into an "ink buffer"; `gpu.ts` makes such buffers and draws with the engine's `core/lean.ts`. `atlas.ts` keeps such buffers for the world, `pad.ts` + `pen.ts` + `leaf.ts` + `fude.ts` are the writing moment, `match.ts` judges strokes, `fuse.ts` moves samples from parts to result.
Looking at it: `tools/slot.sh node src/ink/demo/shoot.mjs src/ink/demo/lab.ts <dir> "({a: sheet('永木', 700, 2)})"` (also `world`, `film`, `strip`, `fusion`, `leaf`), or `src/ink/demo/ingame.mjs`.

## 6. What it costs

Measured in Chrome 159 with software graphics (this machine has no GPU), so JavaScript times are real and GPU times are not known yet.

| | |
|---|---|
| Download | strokes 109 KB (474 characters), code about 60 KB |
| Writing moment, JavaScript per frame | median under 0.1 ms, 95 % about 0.2 ms |
| Writing moment, short-lived memory per frame | 1st leaf 3.2 KB while the brush writes, 2.2 KB while it waits; 4th leaf 0.9 KB; 9th leaf 0.4 to 0.7 KB. Not zero: these are numbers that the browser boxes until it has compiled the code (`moveFude`, `writeForHer`, `update`, `write1`). Measured with "write it for me", not with a real hand |
| Writing moment, GPU per frame | world: one print pass (it is held); leaf: 6 draw calls, up to 8 texture reads on wet ink, 4 elsewhere on the leaf; ink buffer: 1 to 3 small draw calls, only when the ink changes |
| Waiting for her | drawn only while the hint moves (`pad.needsRender`) |
| Characters in the world | 1 draw call per `signs()`, 1 texture read (2 with `sharp`) per pixel |
| First use of a character | 1 draw call into a 160 px tile |
| Memory on the GPU | atlas 22 MB, leaf 28 MB (at 1080p), ink of the pad 8 to 21 MB |
