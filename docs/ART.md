# ART: how to make a place look like the game

Owner: art lead. Judged against `docs/ART-DECISION.md`. Shaders: `src/core/look.ts`. Paint box: `src/core/look-palette.ts`. Moods: `src/core/mood.ts`.
**Reference scene:** `node tools/shot.mjs --scene look` (`src/scenes/_look.ts`): every kind, every mood. If something looks right there and wrong in your scene, the scene is wrong. If it looks wrong there, tell me.

## 0. The idea in five lines

The game is an ink painting on a sheet of washi. Un-named, it is a **finished ink drawing**: paper, line, grey wash, one red scarf.
Naming a thing lets mineral pigment soak into it. The drawing never changes, only what fills it.
So every place is designed **twice at once**: as a drawing (dark and light) and as a painting (warm and cold). Design the drawing first.
What you don't draw matters as much as what you draw: at least a third of the white picture stays bare paper.
Nothing is ever explained with a marker, arrow or glow: weight of line, bare paper and one touch of gold do that.

## 1. Compose the picture before you build it

1. **Say it in one sentence**: "a small person under a huge gate". That sentence is the picture. If you need "and", make two shots.
2. **One focus.** Usually the courier or the goal. It gets the strongest contrast of dark against light, the only bold line nearby, and calm around it.
3. **Three depths.** Near: something dark that frames (branch, rock, post), cut by the edge. Middle: where the feet are. Far: one big quiet shape. Leave a band of mist between middle and far.
4. **Big calm masses against small detail.** About 70 % calm, 20 % medium, 10 % busy. Detail sits at the focus and nowhere else.
5. **The goal is lit from behind** and stands in front of the brightest spot of the picture.
6. **A diagonal or an S** leads from the feet to the goal: path, river, wall, row of lanterns.
7. **No tangents.** Two outlines may cross or stay apart, never just touch. Check the courier's hat, the gate's ends, the peaks.
8. **Scenery is shaped like its sign** where the scene teaches it: three falls for 川, three peaks for 山, a bare tree standing like 木. A little, not a rebus.

**Camera.** `fov` 18 to 24. Pitch 8 to 14 for a place with a view (keep the sky in the picture), 18 to 26 for a puzzle floor, never above 32. Yaw between -35 and 35.
Frame height 8 to 12 m in play, so the courier is 9 to 13 % of the picture; 4 to 5 m for a talk; 14 to 18 m for an arrival. She must never be smaller than 60 px at 900.

## 2. Value: the drawing

Before a word is named only **darkness** counts. The shader reads it from your colour: pale and middle colours stay paper, dark colours take grey ink.

| Value | Luminance | Use it for | Share of the white picture |
|---|---|---|---|
| Paper | above .5 | ground, sky, mist, water, people, paper things | 45 to 65 % |
| Light wash | .35 to .5 | crowns, roofs, far hills, shaded sides | 20 to 35 % |
| Dark ink | below .3 | trunks, the near frame, one mass behind the focus | 8 to 15 % |

- A pale figure needs a dark place behind it, a dark one a pale place. **White fox: put grey behind it.** This is the most common mistake.
- `shade` (0 to 1) is baked darkness: use it under eaves, at the foot of walls, in crowns. On the ground, low `shade` makes pigment pool there.
- Look at the white state first. If it is not a picture you would hang up, colour will not save it.
- While words are being found, the ground takes a faint tint and keeps its drawing. Check this half-way state too (`--named`): most of the game is played in it.

## 3. Colour: the painting

Use `PALETTE.<place>` from `look-palette.ts`: `ground`, `ground2`, `mass`, `mass2`, `far`, `built`, `built2`, `water`, `accent`, `spare`. No hex values of your own; if a pigment is missing, tell me.

- **Calm masses carry the picture** (ground, mass, far). `accent` appears once, at the goal. `spare` appears in one or two tiny places.
- **Red belongs to the scarf.** Vermilion things lean to orange, and never stand directly behind her.
- Warm against cold: light is warm paper, shade is thin azurite. Gold only as leaf: clouds, bells, signs, the accent.
- Crowns run from dark foot to light top with `CROWN.*`; colour by height and clump, never at random per leaf.

| Act | Mood to start from | Masses | Light | Accent |
|---|---|---|---|---|
| Prologue | `snowNight` | indigo, snow | amber windows, moon | the letter: the only pure white |
| I Stone | `autumnDay`, `goldenHour` | sand, moss, pine, maple | low sun from the side or behind | gold leaf |
| II River | `dusk`, `moonNight`, `rain` | teal, willow, azurite | moon on water, floating lights | lantern yellow, plum |
| III Lantern | `lanternNight` + snow | navy, snow | many small ambers, a little magenta | the lit sign |
| IV Summit | `dawn`, `snowDay`, seasons | snow, pale azurite, cherry | sunrise behind the goal | gold leaf |

## 4. Light and shadow

- Every mood has two colours: `light` for what the light meets and `shade` for what it doesn't. Pigment is multiplied by one or the other, so shade is never grey or black: azurite by day, plum at dusk, indigo at night. Change them together.
- `mist` and `mistTop` dissolve the feet of far things. The mist starts behind the place where people walk and rises with distance. If a mountain or the edge of the ground ends in a hard line, raise `mistTop` (2 to 4). By day far mist takes the colour of the sky (`melt: 1`); a scene with a sky mesh of its own sets `melt: 0` and matches `fog` to its sky.
- `cast` = strength of cast shadows, `split` = moonlight on the right half of the world and daylight on the left.
- **One light per place.** `sunPitch` 20 to 38. `sunYaw` -50 to -70 (from the left) for reading a place, beyond ±110 (from behind) for arrivals and goals.
- **Long shadows are part of the composition.** Let one shadow (gate, tree) lie across the path and point at the focus. Never let one cross a sign.
- Night: 2 to 6 lanterns in view, in two sizes, grouped 1 + 2 + 3, not evenly spaced. Each gets `ctx.light()`; at least one stands next to where the player must go. Moonlight only draws edges.
- **White things at night.** `dusk` (mood, 0 to 1): how much of the night lies on what has no colour yet. .7 to .9 as soon as the sky or the ground has its colour, 0 while everything is paper (II-2 lets it grow with every word). Without it un-named houses and rocks are holes in the dark. She and the fox stay white in every light.
- Snow and rain are moods, not geometry. Roofs and tops whiten by themselves.

## 5. Line

`line:` in the brush sets the rank. The shader does the rest: lines swell, thin out and break, heavier away from the light, fainter with distance.

| Rank | For |
|---|---|
| `bold` | the courier, the fox, people, the one landmark, signs |
| `normal` | things near the path |
| `thin` | scenery, ground, water, steps, grass |
| `use` | what can be used: the line doubles, the paper around it clears, flakes of gold leaf lie in it. Only while it can be used |

- At most three `bold` things in one picture.
- `oneId: true` for crowns, rocks and mountains made of clumps. Without it every clump gets an outline and the thing turns to gravel.
- Thin parts (rails, ropes, bars under 4 cm) take `thin`, or they fill up with ink.

## 6. Surfaces (`kind`)

| kind | Notes |
|---|---|
| `ground` | thins to bare paper in the open, pools where `shade` is low |
| `rock`, `stone` | rock: cliffs, painted with axe-cut strokes and cracks; more than 34 m behind the look point it becomes a mountain with fibres down the slope. Build few big planes: the strokes gather where light turns to shade. stone: worked or lying stones |
| `wood`, `roof`, `straw`, `cloth`, `pattern` | need uv along the grain; the builders set it. Patterned cloth only for special people and places |
| `water` | `g.ribbon` along the flow. Keep the surface at least 0.25 m under the bank |
| `foliage` | takes the season's colour from the mood |
| `emissive` | lamp paper and windows. Always with `ctx.light()` |
| `cloud` | bands with round ends, 2 to 3 bars, three or fewer groups in a picture. Use them to hide the foot of far things |
| `paper` | the courier, the fox, tags, envelopes, everyone not yet named. Stays white in every light |
| `gold` | leaf. One per picture, on what matters |

Real glyphs only, from `src/ink`. Never mirrored, never made up. On signs: gold or bare-paper strokes on dark stone, or sumi on paper; at least 4.5:1 in white, colour and night.
The board behind gold is `INK.slate` itself, never a mix with something lighter: a board only a little paler (luminance .24 instead of .18) fell to 2.2:1 in the white state.

## 7. The courier and the fox

White paper with ink lines; only the scarf has colour. They are the brightest shapes in the picture, so keep pure white away from them: no white walls behind her, no snow heap at head height.
The scarf shows the wind and points away from where she goes. It must have clear space on its lee side.

### Seen most often in the reviews

- **Three things in one grey** (figure, stairs, wall). Make the wall behind a figure paper, or the figure ink.
- **No calm place** in the white state: flecks and dashes everywhere. Water and open ground are bare paper with a few long lines.
- **Rows**: three pines, eight boards, six stones of one size. One big, one middle, one small; the far ones sink into the mist.
- **Moon or sun half behind an edge.** Free, or cut clearly in the middle by a cloud, never just touching.
- **Red or orange ground under the scarf** (planks in lamp light). Grey the wood until she stands out.
- **Lamps at the edge of the picture brighter than the goal.**

## 8. Checks before you ask for a review

`node tools/review.mjs <scene>` puts every shot of your scene on one sheet: white, colour, values, 240 px, with the shares of paper, dark, red and gold under it. Look at it before you send it.

1. **240 px**: shrink the picture to 240 px wide. One clear focus? Do you see her at once?
2. **White state**: `--state ink`. Finished drawing? A third bare paper? Is every sign and every usable thing readable?
3. **Colour state**: is the accent the only gold? Is the scarf the only true red?
4. **Half named**: `--named` with one word. Does that word's thing light up as one clear shape?
5. **Contrast**: signs at 4.5:1 or more in white, colour and the scene's darkest mood.
6. **Pan**: a strip while the camera moves. Grain, washes and lines travel with the world.
7. **Tangents**: walk her to each spot where the player will stand and look at the outlines.
8. **Budget**: `node tools/perf.mjs <scene>`.

Then send me: one sentence that says what the picture is about, the white picture, the colour picture, the 240 px strip.
