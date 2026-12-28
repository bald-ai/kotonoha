# ARCH: how the game is built

Owner: engine lead. If something here is wrong or missing, say so; the code comments are the second place to look (every file starts with one).

## 1. Five minutes to your first scene

```bash
tools/tree.sh myname && cd /home/claude/wt/myname
cp src/scenes/_example.ts src/scenes/a1s1.ts        # change id: 'a1s1'. It is registered automatically, there is no list to edit
node tools/shot.mjs --scene a1s1                    # builds, waits its turn, draws ink + colour side by side -> shots/a1s1.png
node tools/perf.mjs a1s1                            # is it within budget?
tools/land.sh                                       # type-check, build, tests, onto main
```

`src/scenes/_example.ts` shows terrain, water, instanced trees, a bridge, a lantern, nav, clickable things, naming a word and a cutscene. Read it first.

## 2. Map

| File | What it is |
|---|---|
| `src/main.ts` | plugs modules in, opens the first scene. One line per module |
| `src/kit/geo.ts` | `Geo`: the mesh builder, seeded random, noise, curves, scatter |
| `src/core/scene.ts` | `defineScene`, `SceneCtx` (everything a scene can do) |
| `src/core/app.ts` | the loop, player control, scene changes, `app.state()` |
| `src/core/look.ts` | **all shaders that decide the look** (art lead) |
| `src/core/materials.ts` | world, instanced, puppet and fx materials; `worldMaterial({...})` for special surfaces |
| `src/core/lean.ts` | the drawing code (plain WebGL 2, no garbage) · `pipeline.ts` passes and targets · `shadow.ts` · `governor.ts` dynamic resolution |
| `src/core/order.ts` | what stands in front is painted first: drawings by distance, and the triangles inside large still drawings in packets of 48. Whatever is laid over others (blending, no depth) comes last. Nothing to call. Two surfaces in exactly the same place: do not count on which of them wins |
| `src/core/reveal.ts` | 64 word channels, floods · `mood.ts` light, sky, season, weather · `fx.ts` halos, snow, rain, petals |
| `src/core/camera.ts` | shots, glides, follow, `project()` · `nav.ts` floors, A*, sliding · `input.ts` |
| `src/core/actor.ts` | people who walk · `puppet.ts` joints · `interact.ts` clickable things |
| `src/core/script.ts` | wait / tween / until · `ease.ts` · `events.ts` the bus · `store.ts` flags and save |
| `src/core/params.ts` | switches in the address · `debug.ts` `window.__k` · `postcard.ts` · `blind.ts` blindfold build |

Order inside a frame: input, player, scripts, scene, actors, camera, colour and mood, hover, `app.late` hooks, shadows, picture.

**Why a quiet frame is nearly free.** The camera stops computing once it has settled (`cam.version` stays the same). A program is told a camera or a shared uniform (`U` in materials.ts) only when that has changed; write into `U.x.value`, into its fields or into its array as you like, changes are found by comparing. Meshes that never move are tested for being in view once per camera change. The shadow map of still things is drawn when one of them moves, never otherwise.

**Why there is a rehearsal.** Browsers run new code slowly, and with 10 times the garbage, until it has been called hundreds to thousands of times. `App.drill()` therefore runs the frame code with a stopped clock (dt = 0) while shaders compile, behind the closed ink, and in the pauses between frames during the first four seconds. Your `update(0)` is called more often than there are frames: never count calls, use dt. Code that a stopped clock doesn't reach (someone's walk) gets a double that nobody sees: `app.understudies.push({ update(dt) {...} })`, see `src/chars/index.ts`.

## 3. A scene

```ts
export default defineScene({
  id: 'a1s2', title: 'Shrine of Sun and Moon',
  words: ['日', '月', '火', '水', '明'],          // one colour channel each
  mood: { ...MOODS.autumnDay, wind: 0.5 },        // light, sky, season, weather when it opens
  shots: { main: { look: [0, 1.6, 0], yaw: 24, pitch: 25, frame: [19, 10.5], follow: 0.7, limit: [-5, -4, 5, 4] }, altar: {...} },
  spawns: { south: { at: [0, 0, 6], yaw: 180 }, gate: {...} },   // first one is the default
  next: ['a1s3'],
  async build(ctx) { ... await ctx.breathe(); ... },   // geometry, nav, clickable things. breathe() between big pieces
  async start(ctx, spawn) { await ctx.opened; ... },   // cutscene, or put things as the saved flags say
  update(dt, ctx) { },                                 // rarely needed; never create objects here
});
```

**Making things**
| Call | For | Cost |
|---|---|---|
| `ctx.add(geo)` | what never moves. Pour a whole region into one Geo | 1 draw call |
| `ctx.instances(geo, [{ at, yaw, scale, tilt, word, bright }])` | many copies: trees, grass, stones | 1 draw call |
| `ctx.prop(geo)` | what you will move: doors, levers, boats. Set position / rotation / scale / visible, the rest follows | 1 draw call; the still shadow map is redrawn while it moves |
| `ctx.prop(geo, { shadow: 'live' })` | what always moves (a swinging lantern) near the player | 1 draw call |
| `ctx.actor(new Fox(), at, yaw)` | characters | 1 draw call per puppet + 1 for its shadow |
| `ctx.light(at, { r, color, word })` | painted light around a lantern | all lights together 1 draw call |

**Words and colour.** Paint with `word: ctx.ch('日')`. `await ctx.name('日', where)` floods its colour from that place, remembers it (`ctx.named('日')`), sends `word:named`.
The ground (channel 0) gains some colour with every word; `base: 'manual'` if you want to drive it yourself with `ctx.reveal`.
`ctx.reveal.drain(ch, at)` takes colour away again; `ctx.reveal.glow(ch, 1)` lets a channel breathe as a hint; channel 63 (`CH_ALWAYS`) is always in colour.

**Clicking.** `ctx.interact({ id, at, r, stand: [x, z], label, sign: '日', when: () => bool, use: async () => {...} })`. The engine answers the click in the same frame, walks the courier to `stand`, turns her, then runs `use()`. `at` may be an actor or a prop that moves. `remote: true` = no walking there.

**Floors.** `ctx.nav.area(outline, y or (x,z)=>y)`, `.ramp(a, b, width)`, `.path(points, width)`, `.block({x, z, r})` or `.block(outline)`, `.link(a, b, { kind: 'hop' | 'climb' })`. All return a handle with `.on` to switch it. Draw the area where the FEET may be, about 0.3 m inside walls. Clicks anywhere go to the nearest reachable spot, so nobody gets stuck.

**Time.** `await ctx.wait(s)`, `ctx.tween(s, k => ..., ease.back)`, `ctx.until(() => ...)`, `ctx.every`, `ctx.after`, `ctx.cutscene(async () => {...})` (no clicks meanwhile). Every film can be hurried on, nobody has to do anything for it: while a lock is held that is not hers (`Input.film`: 'cutscene', 'use', 'ride' …; not 'ui', 'title', 'scene', 'write', 'letter', 'page') a click or Space makes the world and the papers go three times as fast until the next thing there is to read or to see (`app.beat()`: a line, a bubble, a card, `word:named`), and a second one flies to the end of the film (`app.skip()`). Same script, same result; `node tools/hurry.mjs a1s3` compares. So a film waits for `ctx.wait`, `ctx.tween`, `g.tell`, never for the real clock. A scene that listens to clicks itself while her hands are tied says `const mine = ctx.app.input.answers(); … mine();`. How long a film ties her: `node tools/pace.mjs a1s3`. When the player leaves, everything still waiting is dropped: code after the `await` never runs, nothing to clean up.

**Camera.** `ctx.cam.play('altar', 2)` glides, `.cut('main')` jumps, `.play({ frame: [7, 4] }, 1.5)` same shot closer, `.shake(0.3)`. A shot says what must be IN the picture (`frame`: metres around `look`); the distance follows from the window shape. `tall: {...}` changes it for upright phones. `ctx.shotZone(outline, 'altar')` switches when the player walks in.

**Going on.** `ctx.go('a1s3', 'south')`. `ctx.flags.set('gate.open')`, `.is()`, `.num()`, `.add()`. `ctx.sfx('door', [x, y, z])` only names a sound; the audio module plays it.

**Mood.** `ctx.mood.to(MOODS.moonNight, 3)`, `ctx.mood.to({ snowfall: 1, wind: 0.8 }, 5)`.

## 4. Geo cookbook

Metres, +Y up, the courier is about 1.1 m tall, models face +Z. Solids stand on the ground with their base centre at the origin; spheres and plates are centred.
**Make → shape → place.** Every call returns a `Part` that chains.

```ts
const g = new Geo(7);                                              // seed: same number, same result
g.paint({ color: '#6b4a36', kind: 'wood', word: W.tree });         // brush for all that follows; any call can override it
g.cyl(0.25, 0.12, 2.6, { sides: 8, rings: 6 }).bend(0.35).jitter(0.03).move(3, 0, -2);   // rings: bend needs loops
g.box(2, 0.3, 1, { bevel: 0.03 }).rotY(0.2).move(0, 1, 0);          // bevels make it look hand-made
g.beam([0, 0, 0], [0, 2, 1], 0.12); g.rod(a, b, 0.04);              // from point to point
g.lathe([[0, 0], [0.4, 0.05], [0.5, 0.4], [0.2, 0.7], [0, 0.72]]);  // bowls, bells, lanterns: [radius, height]
g.extrude(rect(4, 3, 0.2), 0.3, { holes: [circle(0.6)] });          // floor plan pulled up
g.plate([[-1, 0], [1, 0], [0, 1.4]], 0.08);                         // upright silhouette: signs, gables, waves, clouds
g.tube(curve([[0, 0, 0], [1, 1, 0], [2, 0, 1]], 20), t => 0.1 * (1 - t));     // ropes, branches, tails
g.ribbon(points, 0.8);  g.sheet(8, 8, (u, v) => [u, Math.sin(u * 6) * 0.1, v], { double: true });       // paths, cloth
g.terrain(30, 20, 60, 40, (x, z) => height(x, z), { skirt: -2, tint: (x, z, y) => '#c2b06f' });
g.ico(1, 3, { kind: 'stone' }).noise(0.25, 1.2).smooth(35);         // rock: smooth(degrees) keeps sharper edges hard
g.box(0.2, 3, 0.2).cuts(8).twist(1).bend(0.6, Math.PI / 2);         // cuts(): loops for any shape. Call it right after making the part
g.group(() => { ...many parts... }, { kind: 'foliage', oneId: true }).shade(0.4, 1).move(0, 2, 0);
g.merge(otherGeo).rotY(1).move(4, 0, 2);   part.copy().mirror('x');
part.gradient('#2f5', '#fc5').swayUp(0.6).vary(0.1).tint((x, y, z) => y > 2 ? '#fff' : undefined);
```

- **Ink lines** are drawn where the object id changes, where depth jumps, and at sharp creases. Each primitive gets its own id. `oneId: true` in a group melts the pieces into one outline (tree crowns, rocks made of several lumps).
- **`kind`** picks the treatment: matte, foliage (season tint), water (flows), emissive (glows at night), paper, cloth, stone, wood, snow, ground, metal, ink, skin, glass, sky, cloud.
- **`sway`** 0..1: how much the wind moves it. **`shade`** 0..1: baked darkness in creases. Colours are what you want to SEE.
- `r = rng(5)`: `r.range(a, b)`, `r.pick([...])`, `r.int`, `r.bell()`. `scatter(outline, count, minDist, r, reject)`. `fbm2(x, z)`, `noise3`. Never `Math.random()`.

## 5. Characters

```ts
const RIG = new Rig([['hips', null, [0, .4, 0]], ['chest', 'hips', [0, .6, 0]], ['head', 'chest', [0, .9, 0]]]);   // up to 24 joints
g.sphere(0.2, { joint: RIG.id.head }).move(0, 1.08, 0);              // model the whole body in its rest pose
g.cyl(0.05, 0.02, 0.6, { rings: 5 }).skin(RIG.id.hips, RIG.id.tail)  // soft joint: blend along the part
class Fox extends Actor {
  body = new Puppet(RIG, geometry);
  constructor() { super('fox'); this.speed = 3; this.stride = 0.4; this.wear(this.body); }
  protected override animate(dt: number) {                            // after moving, every frame
    const s = this.walked / this.stride * Math.PI, w = this.gait;     // walked = metres: feet never slide. gait 0..1 blends
    this.body.j.legL.rx = Math.sin(s) * 0.7 * w; this.body.j.head.ry = this.lookYaw;
  }
}
```
`await fox.walkTo([3, 0, 1], { near: 0.5, face: ctx.player })`, `fox.turnTo(x)`, `fox.lookAt(ctx.player)`, `fox.hop()`, `fox.place(at, yaw)`, `body.point('hand', [x, y, z], out)` for things in a hand.
Someone who travels along: `app.addCompanion(fox)`. The courier: `app.setPlayer(new Courier())` in main.ts. `src/core/standin.ts` is a small working example.

## 6. Interface, systems, audio

- DOM lives in `#ui`. Pins: `app.late.push(dt => { app.cam.project(x, y, z, out); el.style.transform = ... })`, and write only when it moved by more than a quarter pixel. Never read layout in a frame.
- `const release = app.hold('book')`: nothing is updated or drawn while a full page is open. `const unlock = app.input.lock('ui')`: the world lives on but ignores clicks.
- `bus.on('hover' | 'use:start' | 'walk:click' | 'word:named' | 'scene:enter' | 'step' | 'sfx' | 'action' | 'gesture', ...)`. Add your own event types by module augmentation (see `events.ts`).
- Title screen: `await app.go(id, spawn, { backdrop: true })` runs a live scene without input, music events, start() or save. `app.begin()` turns it into the game (start() and `scene:enter` happen then).
- Save: `store.section('book', () => ({...defaults}))` returns your own saved object; call `store.touch()` after changing it. `store.export()` / `import()` make a text the player can keep.
- Picture quality: `app.setQuality('auto')` (default) or `0 | 1 | 2` (2.1 / 3.8 / 8.3 million pixels), taken over behind the next ink, or at once with `app.setQuality(1, true)`. 'auto' starts at 0, goes up a tier when the measured frame time leaves room and comes back when it was too much. Inside a tier the governor lowers the resolution in steps when frames come late.
- Writing in the world, the writing sheet, fusions: `import { ink } from '../ink/app'` (docs/INK.md). Textures you paint yourself: `InkGpu.target()` in `src/ink/gpu.ts`; meshes that use them go into `ctx.fx` (see-through layer), `pipe.letters`, or use `worldMaterial`.
- `app.report('puzzles', () => [...])` makes your state visible to bots and to the keeper through `__k.state()`.
- Whoever draws Japanese draws `shown(ch)` / `shownText(s)` from `core/blind.ts` (blindfold build), or goes through src/ink, which does it.
- Who takes a click first: `app.onClick = (item, x, y) => boolean` (she holds something), `app.rooted = true` (she stands and looks: things can be clicked, the ground not).
- Every click gets a drop of ink in the very next picture by itself. More of them: `app.drops.add(x, y, z, radius, strong)`.
- P shows the performance postcard; `installPostcard(app, line => ...)` presents it your own way.

## 7. Performance rules (docs/GATE.md B8 is the law; `node tools/perf.mjs` checks it)

1. 80 draw calls and 300,000 triangles per frame. Few big Geos, `instances()` for repeats. A tree crown needs 600 triangles, not 6,000.
2. No garbage in anything that runs every frame: no `new`, no arrays, objects, closures, string building, `.map`, spread, destructuring of fresh arrays. Reuse a module-level vector.
3. Nothing new for the GPU during play: no geometry, texture, material or canvas made after build(). Make it in build(), hide it with `visible = false`.
4. All motion of many things belongs in the vertex shader (`sway`, `instances`, weather). CPU only for characters and a few props.
5. `await ctx.breathe()` between pieces of build(): no block over 50 ms, whole build under 400 ms. `perf.mjs` lists the blocks in order, so you see which piece is too long.
   Array literals as arguments make garbage in anything that runs per frame: keep them as constants. (`Math.hypot` is our own since 23 December: a plain square root.)
6. No full-screen effect of your own. Three passes and 16 texture reads per pixel are all we have, and the look uses them.
7. In a shader, a texture read inside `if (...)` must be `textureLod(...)`. A plain `texture()` needs its neighbours' coordinates, so Windows (Direct3D) moves it out of the branch and does it for every pixel on the screen. `lodN(scale, depth)` in look.ts gives the right level for the noise, `lodP` for the paper.
8. A prop that never stops moving gets `shadow: 'live'` or `false`. Otherwise it has the whole still shadow map drawn again in every frame (`perf.mjs` says so).
9. DOM: only `transform` and `opacity` may change per frame. No blur filters, no big box-shadows on moving things.
10. Things that move all the time are told to the shader as uniforms, never as buffers. Instances: `ctx.instances(g, list, { live: true })` (27 at most), then write into `mesh.instanceMatrix.array` and mark nothing. With a material or attributes of your own: `live(material, ['instanceMatrix', 'iLit'])` in `core/materials`. Signs (`InkGlyphs.place / put / setProgress …`) and `ctx.light()` do it by themselves (`core/live.ts`).
11. A number that will ever have a fraction is born with one: `t = -0`, `blinkAt = 2.0000000000000004`. When a whole number gets its first fraction, or a field that was only set once is set again, V8 throws the fast code of everything around it away, in the middle of play. (`loosen()` in `core/actor.ts` does it for the plain fields of every actor.) A class with four or more subclasses keeps its numbers in one object of its own class (`Motion`, `Traits`, `Playing`): read through `this` of many kinds, every number costs 12 bytes.
12. What can wait, waits: `ctx.later(job)` in build() runs behind the first cover once it is up (everywhere else at once), `await app.settled` = the first picture and all that belongs to it is there, `app.chore(generator)` = small steps in the pauses between frames, after the rehearsals. The rehearsals (`App.drill`) run the frame code with a stopped clock until the browser has made it fast; whatever only happens now and then (a flood, a move of the camera, a glance) has a `practise()` of its own.
13. A picture in which something close hides everything (hands before a painted wall): `ctx.only = { world, fx, letters }` draws these alone.

## 8. Pictures and tests

```bash
node tools/shot.mjs --scene a1s1 --state colour --t 3 --size 1920x1080
node tools/shot.mjs --scene a1s1 --cam '{"yaw":60,"frame":[6,3.4]}' --at 3,-2       # any camera, player anywhere
node tools/shot.mjs --scene a1s1 --flood 木 --strip 9 --every 0.4                    # film strip of a flood
node tools/shot.mjs --scene a1s1 --click bell --t 1 --ui                             # use something first, show buttons
node tools/shot.mjs --script shots.json                                              # many pictures in one browser: much faster
```
It builds first, waits for a browser slot, never runs the loop. Look at the picture with the Read tool. Slots are scarce: one `--script` with ten pictures needs a fraction of the time of ten runs, and pictures of the same scene, state and size reuse the running game.

```bash
node tools/perf.mjs a1s1            # budgets, both colour states. Exit code 1 when one is broken
node tools/perf.mjs a1s1 --who      # names the functions that allocate
node tools/lab.mjs a1s1             # the same in Node, without a slot, in processor time: build, frame, garbage, uploads. --who (garbage by function)  --up (which buffers are sent)  --build --who (long blocks)  --all
node tools/start.mjs --runs 3       # what opening the file costs, process by process, until the cover can be clicked
node tools/photo.mjs a1s1 --film 2 --every 0.7 --from 2 --steady --root ../other   # the same sources give the same picture to the last pixel: compare two versions of the engine
node tools/soak.mjs --scene a1s1 --minutes 2 --seed 3     # a cat on the keyboard: clicks, keys, resizing, a lost graphics card. Fails on errors and on dead ends
```

Address switches (`src/core/params.ts`): `#scene=a1s2&state=ink&t=12`, `&spawn=gate`, `&flags=a,b=2`, `&fresh`, `&cut`, `&blind=7`, `&manual`.
In the console or a bot: `__k.state()`, `await __k.goto('a1s2')`, `await __k.click('bell')`, `await __k.walk([3, 0, 1])`, `await __k.name('木')`, `await __k.step(2)`, `__k.stop()`, `__k.perf()`, `__k.app.times` (what happened when during start-up). `tools/chrome.mjs` opens the game for your own scripts.
Unit tests: `test/*.test.mjs` with `const { X } = await load('src/...ts')` from `./_load.mjs`.
**Without a browser**: `test/_stage.mjs` runs the whole engine in Node on a stand-in WebGL 2. `const s = await stage(); await s.go('example'); s.click(x, y); await s.walk(2)`, then look at `s.app.state()` or at `s.gl.n` (draw calls, uploads, uniforms sent). No picture, but everything else is real, and it needs no slot. `test/core-app.test.mjs` shows how. With `s.gl.check = true` every draw call checks that the program knows the present value of every shared uniform.

## 9. The look: "Living ink"

`docs/ART-DECISION.md` says what it is, the comment at the top of `src/core/look.ts` how it works. **Art lead owns `look.ts` (all GLSL) and `mood.ts`; engine lead owns the other files of `src/core`.**

| Pass | Target | Reads |
|---|---|---|
| 1 world | tA RGBA8 (pigment, ink tone; mips) + tB RGBA16F (24 / distance, id, flood distance, line weight + slope) + depth; the sky last | 3 to 5 per surface |
| 2 ink layer | tE RGBA8, shares the depth buffer: contours full screen, then the meshes in `ctx.ink` (needles, strokes: depth test, no depth write) | 3 |
| 3 wash | tW, quarter size, from mips of tA and tE | 2 |
| 4 composite | the screen, or a smaller proof that is stretched to it (more than 2.1 M pixels) | 10 |
| 5 on top | `ctx.fx`: halos, weather, floating lettering, on the finished print. No depth buffer there: use `FX_HIDE` + `app.pipe.fxUniforms` | 1 per fragment |

What scene and kit authors can use:
- **Line weight** `line: 'thin' | 'normal' | 'bold' | 'use'`. 'use' = something the player can use: its line doubles while an interactable next to it is active, and calms down when it is not. You only mark the geometry.
- **Parts of one thing**: primitives made inside one `g.group()` get faint lines between each other and a full line around the group.
- **uv**: rivers (`ribbon`: metres along, 0..1 across), roofs and hats (`lathe`, `cone`: 0..1 around and up), cloth. `kind: 'water'` flows along uv; with `sway: 1` it is a still pond.
- New kinds: rock (cliffs, mountains), straw, roof, waterfall, pattern (checked cloth), gold, letter.
- `ctx.light()` really lights the snow around it at night (the 16 nearest), and only once its word has colour.
- `ctx.mesh(mesh, 'world' | 'paint' | 'ink' | 'fx', depthMaterial?)` for meshes with their own shaders. 'world': solid, ends with `pigment(...)` from `PIGMENT` in look.ts. 'paint': coloured brush strokes laid over the pigment (needles, grass, bark; `paintMaterial()`): grey ink before a thing is named, colour after. 'ink': black strokes on top (`inkMaterial()`). See `src/kit/nature/strokes.ts` for a complete one.
- `uPan` keeps paper and washes with the world when the camera moves. Anything that samples paper by screen position must add it.
