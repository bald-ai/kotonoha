# INK: the brush

Everything written in KOTONOHA is written by one brush: leaves, tags, steles, lantern signs, the letter, the writing moment.
Code in `src/ink`, public API in `src/ink/index.ts`. Depends on three.js only.

## 1. Glyphs in the world (ready)

```ts
import { InkPainter, InkAtlas, InkGlyphs } from '../ink';

const painter = new InkPainter(renderer);            // one per WebGLRenderer
const atlas = new InkAtlas(painter);                 // 2048 px, 144 tiles of 160 px: good up to about 200 px on screen
const big = new InkAtlas(painter, { tile: 512 });    // for banners and steles: 16 tiles

const signs = new InkGlyphs(atlas, 300);             // up to 300 characters, ONE draw call
fxScene.add(signs.mesh);                             // see-through layer: blends, never writes depth
const i = signs.add('木', { position: [0, 1.2, 0], size: 0.4 });
signs.text('メリークリスマス', { position: [0, 3, 0], size: 0.5, vertical: true, style: 'paint', color: [1, 0.95, 0.85] });

signs.setProgress(i, 0.5);                           // half written. Animate 0..1 and it writes itself, stroke by stroke
signs.setChar(i, '林'); signs.setOpacity(i, 0.3); signs.setColor(i, 0.8, 0.2, 0.1);

const lights = new InkGlyphs(atlas, 64, { glow: true });   // luminous writing: adds a halo and fills the engine's glow channel
```

- `style`: `ink` (sumi soaked into the surface), `paint` (flat colour, for signs), `carved` (cut into stone; use the stone's colour).
- Colours are display-space 0..1. Unrotated glyphs stand upright facing +Z; `rotation` is a quaternion.
- `hand: 1` gives the same character written another time. Use it when two 木 stand side by side.
- The first use of a character paints its tile: one small draw call. Ahead of time: `for (const _ of atlas.warm('木林森')) await nextFrame()`.
- `setProgress` & co. only touch a number in a buffer; nothing is uploaded when nothing changed.

### Ink on your own material

`import { NOISE, INK_READ, INK_TILE } from '../ink'`, add the atlas' uniforms (`...atlas.uniforms`) and in the fragment shader:

```glsl
vec4 g = texture(tInk, inkUv(box, slot));              // box: 0..1 in the character's square, y DOWN; slot: atlas.slot('木')
Ink k = readInk(g, px, progress, 0.5, 0.0);            // px: box units per screen pixel, e.g. fwidth(box.x)
base = mix(base, inkColour, k.cover * (1.0 - exp(-2.7 * k.load)));
```

A tile holds: r = ink left on the paper (bristles, dry streaks), g = 1 - time the brush got there, b = distance to the edge (0.5 = edge, ±0.05 box), a = wetness.
That is why one tile serves every size and every moment of writing.

## 2. Shapes

- `glyph('休')` gives strokes in order (curve, width, turns, how the brush lands and leaves) and `components` (亻=人 strokes 0-1, 木 strokes 2-5, with boxes).
- **Blindfold mode:** `setGlyphSwap(blindGlyph)`. Every shape is looked up through `glyph()`, so this one call swaps all of them; caches repaint themselves.
- **New characters:** anything used in `src/lang/*.ts` is picked up automatically. Run `node tools/strokes.mjs` and commit `assets/strokes/strokes.ts`. Characters needed elsewhere go into `src/ink/glyphs.txt`. A test fails if one is missing.
- **Credit** (required): show `STROKE_CREDIT` in the credits. Licence text: `assets/strokes/LICENSE` (KanjiVG, CC BY-SA 3.0).
