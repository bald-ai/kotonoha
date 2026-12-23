# FX: jokes and small magic

Owner: jokes and magic. Code: `src/fx/`. Playground: `#scene=fx`.

A wrong word is never an error. The thing does its best to be what she called it, for two seconds, then gives up. Nothing here is a copy or a swap: the real stone, tree, notice board, crocodile, neighbour or courier is squashed, bent and lifted (in the vertex shader), gets a face, and one or two props.

## 1. For everybody: one line each

```ts
import { fx } from '../fx';                       // there from the first scene on; points are [x, y, z] in the world, sizes in metres
```

| call | what comes | good for |
|---|---|---|
| `fx.splash(at)` · `fx.drip(at)` | ink: a blot and flying drops · one drop that falls and leaves a dot | writing, naming, brushes |
| `fx.water(at)` · `fx.ring(at)` | real drops · rings on water | rivers, buckets, frogs |
| `fx.stamp(at, '木', { size, seconds, lie })` | a vermilion seal with that sign comes down; `lie: 'ground'` = flat on the floor | something is settled |
| `void fx.wind(from, to, { leaves, bend, width })` | a line from a dry brush with a curl, two leaves ride on it; resolves when it arrives | from tag to tag, "look over there" |
| `fx.trail(sheet, { kind: 'leaf' \| 'gold' \| 'ink' \| 'petal' })` | a trail behind anything with a `pos`, until it stops | a leaf flies to its thing |
| `fx.puff(at)` · `fx.dust(at, surface)` · `fx.smoke(at)` | a cloud of paper · what a foot throws up · a curl of steam | landing, vanishing, tea |
| `fx.scraps(at)` · `fx.leaves(at)` · `fx.petals(at)` · `fx.feathers(at)` · `fx.gold(at)` | paper, maple (`green: true` for summer), cherry, feathers, flecks of gold leaf | |
| `fx.rays(at)` · `fx.sparkle(at)` · `fx.note(at, i)` | short strokes all round · small gold glints · note i of the scale rises | bang, "that one!", music |
| `fx.hush(seconds)` | music and wind fall silent and come back by themselves | a held breath |

All take `{ size, n, color, floor, delay, quiet }`; `floor` is the height where things land, `quiet` leaves the sound out. **Footprints and dust under everybody who walks come by themselves** (event `step`); a scene that draws its own sets `actor.prints = false`.

Cost: everything is made once, in the first seconds of the game, and never again. Particles, brush marks, wind and floating signs are one draw call each while they are in the air and none otherwise. No shader, buffer or texture is made while something plays (counted, also in the browser).

## 2. Word gags

The game calls `game.gag(sign, { at, size, ctx })` by itself: known word on a wrong tag, a sign a ring has no use for, a leaf dropped on anything that can be used. `gags.play(sign, on)` is the same by hand; it resolves after 2 s (it is safe not to wait).

- Every kanji of the game has its own joke (`src/fx/gags/`), so have most compounds and the words written in kana (`kana.ts`: かに snaps and walks sideways, ロボット runs down). Borrowed words share a joke by their subject (food is eaten, drinks wake it up). Lookup: the word itself, the word it sounds like (やま → 山), its last sign, its first (大きい → 大), then a shrug.
- Everybody within 13 m turns an eye on it and looks back afterwards.
- **What is there** is found out by `probe.ts`: the person at that point, or the object with the nearest surface, its height and width; of something huge (a cliff, a gate) only that spot takes part. The face goes to the widest free patch that the camera can see, above a paper that hangs there. Things thinner than 25 cm and flat things get no face, only the props.
- **People keep their own face.** Hats, moustaches and mouths go to their real eyes (joints `eyeL`/`eyeR`, `eyes` or `eye`; the head is everything under `head`). Name your joints like that and all jokes fit; ears, horns and combs follow the outline of the head (`a.hx(u)`, `a.hy(u)`, u = -1 left edge … 1 right edge).
- **The fox** refuses every sign, politely (`refuse.ts`): water horrifies it, fire even more, for 山 it tries to look tall.
- Your thing does not move, or something moves with it? The soft body takes one outline block. Group what belongs together with `oneId`/one `newId()`.

## 3. Joins that nobody needs

`game.extra(sign, ctx)`: five seconds beside her, wherever she stands: a boulder lands politely, a radish climbs out and leaves, somebody's youngest does the thunder. She and the fox turn and look. There is one for every sign that can be joined and is not needed for the way (`events1.ts`, `events2.ts`); joined signs that are needed somewhere else play their word gag on herself.

## 4. A new joke

```ts
gag('月', {
  props: [P.crescent],                                             // from props*.ts; { p, front: true } sits on the face, { p, free: true } does not move with the body
  cues: [[0.40, 'pon', { pitch: 4 }]],                             // second, sound
  fx: [[0.40, (a, m) => m.sparkle(a.above(0.2), { quiet: true })]], // second, one of the calls above
  her: 'delight',                                                  // what a person does meanwhile, if they know how
  act(a, t) {                                                      // how everything looks at second t: a plain function of time, nothing is kept
    a.top(0, 0, -0.05 + plop(t, 0.14, 0.40, 0.1) * 1.5, 0.1, 0.95 * pop(t, 0.1), 0.2);   // prop 0 on its head: x, y, z, size, turn. Units: size of the joke
    a.soft.squash(hit(t, 0.40, 0.18));                             // the thing itself: squash, x y z, lean, bow, twist, belly, split, lid, wave
    here(a, t); a.face.ly = 0.9; a.face.mouth = 'smile';           // eyes, brows, mouth, blush, sweat
  },
});
```

Things that shine (moon, stars, fire) are of kind `gold`, so they glow at night; eyes are `letter` and stay white. `face.still = true` keeps the eyes where they are when the body goes away.

Timing (`curves.ts`): anticipation (a breath before), **pop**, **hold** (the joke lives here), collapse. One idea per sign, true to its meaning, readable without sound and without colour. Everything is gone at 2.0 s: `test/fx.test.mjs` plays all jokes on a stone, a post, a tree and a person and says what is left standing about.

```sh
node src/fx/demo/film.mjs 月,火                                    # film strips with the REAL look, no browser, no slot: 5 s and a quarter of a second a picture
node src/fx/demo/film.mjs "花 ; 口@her ; 岩@extra ; fx.gold([-6,1.5,.6])" --state ink --mood moonNight --times 0.2,0.6,1.2
node src/fx/demo/flip.mjs 月,火 [--on stone,post,tree,her]        # pencil sketches of the same, faster still
node src/fx/demo/flipscene.mjs a1s5 口,女 --on horn.ear,child      # pencil sketches in YOUR scene, on your real things; --list says what there is
node src/fx/demo/strips.mjs 月,火 --on stone                       # in Chrome; needs a browser slot
node --test test/fx.test.mjs
```
