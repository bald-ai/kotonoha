# NATURE.md: everything that grows, flows or lies about

Code: `src/kit/nature/`. Look at the plants: `node src/kit/nature/demo/sheet.mjs --items pine,cherry@spring,plum@winter --looks ink,day,night --out /tmp/x.png` (one browser for the whole sheet) (every name in `ITEMS` of `src/scenes/_kit_nature.ts`).

```ts
import { Nature, Water } from '../kit/nature';
const n = new Nature(ctx, { word: ctx.ch('木'), season: 'autumn', ground: land });   // land(x, z) = height
n.pine([3, -2], { h: 6, lean: 0.3 });                       // [x, z] stands on the ground, [x, y, z] stands there
n.ki([0, -4], { h: 5, seed: 2 });                           // the tree that reads as 木: keep yaw towards the camera
n.rock([2, 3], { r: 0.6, word: ctx.ch('石') });
const all = n.done();                                       // about 4 draw calls for everything above
const w = new Water(ctx, { word: ctx.ch('川') }); w.river(points, 3); w.done();   // 1 draw call
```
One `Nature` for a whole scene is right. Every plant takes `seed, yaw, scale, word, season`; same seed, same plant. Try three seeds before you settle.

| Call | What | Options | Triangles |
|---|---|---|---|
| `pine` 松 | crooked trunk, clouds of needles, cushions of snow in winter | `h lean arm boughs age` (arm: one long low bough, sign = side) | 6,000, winter 9,500 |
| `ki` 木 | stands exactly like the sign | `h tint: red gold pine, width, dot, leafy, roots` | 3,600 |
| `kiGroup(at, 2 or 3)` | 林, 森 | as `ki` | 7,000 / 11,000 |
| `maple` | floating layers, fallen leaves | `h lean tint wide carpet dens` | 6,400 |
| `cedar` 杉 | mast with skirts; `far: true` costs 400 | `h far bare` | 1,900 |
| `fir` 樅 | small broad winter tree, snow cushions; `far: true` costs 200 | `h far snow` | 1,100 |
| `bamboo` 竹 `willow` 柳 | | `h stems spread` / `h lean strands` | 3,500 / 6,200 |
| `cherry` 桜 `plum` 梅 `persimmon` 柿 | blossom in spring (plum also in winter), fruit in autumn and winter | `h lean white dens` / `h fruit` | 7,300 / 1,800 / 5,500 |
| `rock` | | `r form: boulder slab stand crag, moss, color` | 350, 1,300 over r 0.95 |
| `timber(a, b, radius)` `stump` | dead wood | `stubs taper color` | 600 / 350 |
| `tuft` `meadow(outline, count)` `reeds` `pampas` | brush strokes, sway | `h blades where` | 30 / 200 / 1,000 |
| `terraces(at)` 棚田 `rice(outline, y)` 稲 | stacked paddies: seedlings in water, green, gold, stubble. `terraces` returns `{ y, outline }` of each level | `levels w d step back rice gap` | 12,600 / 2 a hill |
| `yama` 山 | far mountain, faces +Z, always lit from the left | `w h snow` or `peaks: [[x, h], [x, h], [x, h]]` | 5,000 |
| `ridge` `cloud` `geese` | far things, face +Z, no shadow | `w h trees` / `w bars h` / `count` | 900 / 60 / 60 |
| `cliff` `kawa(at, water)` 川 | rock wall; three falls with the shape of the sign | `w h grooves` / `falls: [{ from, to, wet }]` | 1,300 / 6,000 |

**Seasons.** Leaf trees: spring, summer, autumn, bare in winter with snow on the twigs. Fallen leaves only in autumn. For seasons that change while she watches, see `src/scenes/a4s1.season.ts`. Snow on everything that faces up comes from `mood.snow`.
**Water.** `river(points, width)`, `falls(lip, width, drop)`, `pool(at, r)` (`drop(x, z)` makes rings), `pool(..., { ice: true })`. Unnamed water stands still as ink lines; its word lets it run. Give water that starts later its own `Water`.
**Opening with the word.** `LeafOpts.grow`: the leaf is not there until its word is named, then opens as the flood passes.
**Growing.** `const p = n.done({ grow: [x, y, z] }); p.grow(0..1)`: shoots up, fills out, opens its leaves; the shadow follows. One `Nature` per growing tree. For something richer, `Leaves.bake()`, `Strokes.bake()` and the materials are public.
**Your own strokes.** `n.ink.line(points, width, { dark, dry, sway, color, tint, word })` costs nothing extra: it joins the same draw call.
**Moving air.** `birds(ctx, { from, to, count, seconds })`, `fireflies(ctx, { at, size, count })` (night only), `afloat(ctx, { path, count, seconds })` paper lanterns on a river, with `rise` in the sky. One draw call each, nothing to update.
**Mist.** The feet of `yama` and `ridge` dissolve into the mist, so let them hang below the horizon and never show their lower edge. Set `mood.fog` close to `skyLow`, or the mist shows as a pale patch against the sky.
**Far things** (`yama ridge cloud geese`) skip the shadow map on purpose. If you add your own horizon with `ctx.add`, it stretches the shadow map and every shadow near the player goes soft.
