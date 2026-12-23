# CHARS: everybody who lives in the game

Code in `src/chars`, gallery `#scene=chars` (click someone: next act). Owner: character artist. Who they are: STORY.md §2.

## Use

```ts
import { Courier, Fox } from '../chars';
const her = ctx.player as Courier;                 // already in the game (installChars)
const fox = new Fox(); ctx.app.addCompanion(fox);  // travels with her; or ctx.actor(fox, [2, 0, 1]) for one scene

await fox.play('sneeze');            // once. true = finished, false = something else took over
fox.settle('sit');                   // from now on, when nothing else is asked of it. Walking stands it up again
fox.lookAt(her); fox.lookAt(null);   // head and eyes (from Actor)
await fox.shy(her);                  // the hand joke: freezes, one ear, and it is a metre further away
fox.wag = 1;                         // tail: 0 still .. 1 pleased
fox.noseAt(v);                       // world position of its nose (leaf in its mouth, a drop of rain)

her.scarf.mood = 'dance';            // free · up (surprise) · shy · sad (drags) · dance · flag (set her.scarf.pull = direction). With mood.wind 0 it sinks and hangs still
her.hand.add(mesh);                  // follows her right mitten
her.nose = 1;                        // the fox looks out of her bag
her.wearing('hat' | 'back' | 'hood' | 'none');     // 'back' from III-4 on: hat on her back, hair free
her.wearing('hood'); her.dark = true;              // the prologue: a dark shape. Drain CH.dress and she is white paper; then her.dark = false
her.dress({ hair: '#5a3a22', coat: '#4a7a9a', boots: '#333' });   // from the giver's page, at any time
her.hold.add(page); her.span = 0.15; her.twist = 0;               // between both mittens: half its width, turned like a steering wheel
her.badge = true;  her.bare = true;                // the badge on her coat · her right hand without the mitten
await gain(ctx.reveal, 'skin', [x, y, z]);         // 人 on herself. Then 'cheeks' (Act II), 'dress' (III-4), 'fox' (IV-3)
```

Acts without an end (poses) can be settled into; the others play once.

- **Fox, poses:** stand · sit · lie · sleep (curled) · sulk (back to you, one ear listening: turn it round yourself) · innocent (studies the sky) · flat (plays dead) · proud (may walk) · point (nose at lookAt() target) · wary (comes nearer, not sure: walk it with speed 0.35) · palm (its forehead in a hand) · small (folded to an envelope).
  **Once:** sniff · tilt · sneeze · cough · eat · shiver · shake (wet) · joy (spins) · leap · push (a leaf, looks the other way) · paw · paws (looks at one, then the other) · offended · listen · yawn · bow · scratch · back · nod · look · peep · draw (with the wet tip of its tail; `fox.tipAt(v)` is on the ground from 0.5 to 2.9 s).
  Forehead in her palm: both `settle('palm')`, `her.bare = true`, and `fox.palmSpot(her, away)` says where it stands (x, z, yaw).
  `await fox.into(x, y, z)` hops into the envelope and is gone, `await fox.outOf(x, y, z)` peeps, jumps out, is offended.
- **Courier, poses:** stand · sit · sleep · holdOut (both hands) · carry · write (kneels) · hug · shy · sad · think · read (a page, head down) · show (up against the light) · lookup (how high is that?) · slapped (a page in the face, arms out) · warm (an envelope before her face) · point · plough (pulls; boots run on the spot when nothing moves) · palm (kneels, one open hand).
  **Once:** look · shiver · tug · pat (the bag) · bow · reach · hang · surprise · delight · give (both hands, small bow) · wave · knock · mitten (takes the right one off: bare from 1.0 s) · nod · shake · peek · stumble · upside (turns the page round, `her.twist` ends at PI) · grab (jumps after something, misses) · empty (the mitten closes on nothing) · hands (whose are these? turns them over) · check (envelope, badge, twice) · take (from the ground, has it at 1.0 s) · around (after her own back, like a dog after its tail) · boot (shakes a wet one) · breath (into her mittens)

Left alone for a while she looks about, shivers, tugs the scarf, pats the bag. The fox turns one ear, never both. Its paws never go below the ground (pos.y), so put it at the height of the ground; the blank tag hangs, or rests on the ground while it sits. Something that hangs on the tag: `fox.body.point('tag', [0, 0.10, -0.16], out)`.

## The villagers

```ts
import { Cat, Child, DayKeeper, NightKeeper, SmallStone } from '../chars';
const k = ctx.actor(new DayKeeper({ word: ctx.ch('日') }), [-6.4, 1.2, -11]);   // word = the reveal channel that gives him his colours
k.settle('sleep');  await k.play('wake');  k.lookAt(her);  await k.play('pat');
k.hold.add(cup);                      // Object3D between both hands (k.hand = right hand only); k.twist / k.flip turn it  With nothing in them their places are not worked out (this.busyHands = true in a class that reads hand.position itself)
k.side = -1;  k.settle('offer');      // hold it out sideways. side also steers pat, tip, peek, listen
k.beat = 0.5; k.settle('groove');     // hops in time (also 'jump', 'dance'); k.phase shifts it
```

Everybody (class `Folk`, one skeleton) knows:
- **poses (settle):** stand · sit · sleep · doze (fights it, snaps upright) · sad · warm (hands to a fire) · holdOut · offer · carry · hug · push · pull · doorsleep (forehead on a door) · cross · think · groove · jump · dance · weep · down (on its back) · read · point (at what is in front)
- **once (play):** wake (one eye, then the other) · look · nod · shake · bow · stamp (the blow lands at 0.45 s) · clap · wave · give · pat · sip · laugh · joy · surprise · yawn · shiver · angry · salute · tip (falls asleep sideways, catches itself) · peek · call · listen · talk · faint · scratch · knock

And their own:
- **Everybody:** `who.timeScale` below 1 = slow and heavy (a giant is not a big small one, it is a slow one)
- **SmallStone** (`{ giant: true }`: his moss is a wood, for the evening when he is eight metres tall)**:** 山 川 木 人 大 小 (says the sign with his body: `stone.play('山')`) · search · letter (turns it over twice, gives it back upside down) · almost (has no sign for this) · plug (pose, `strain` 0..1) · pop · proud
- **DayKeeper, NightKeeper:** light (fire is there at 1.5 s) · pour · miss (looks at the empty seat) · see (so that is who you are)
- **Child:** `settle('hug')` with `grip` = half the width of the thing in front of it · 好 (squeezes it) · reachUp · armsOut · legs
- **Cat:** poses loaf sit lie sleep knead stand; once stretch yawn blink wash look one (opens one eye) shove (pushes something off an edge) pounce miss; `shine` = eyes in the dark; `await cat.sitOn(fox)`, `cat.getUp()`

### River Folk (src/chars/river.ts)

```ts
import { Frog, Gama, Kachi, Nagi } from '../chars';
const nagi = ctx.actor(new Nagi({ word }), at, yaw);
nagi.settle('nap'); await nagi.play('emerge');                     // a haystack, and then it is somebody
nagi.settle('row'); nagi.tempo = 2; nagi.fury = 1; nagi.hush = 1;  // strokes per 2.4 s · angry · without breathing; nagi.onStroke = (0 in | 1 out)
nagi.aim = vector; nagi.settle('pole'); void nagi.play('tap');     // points at a place in the world; the tap lands at once: call it on the beat
nagi.staff = 'hands' | 'stuck' | 'none';                           // the pole (5 m): held, upright at nagi.stick, or gone
const ka = new Frog('か', { word }); ka.belly.add(sign);            // belly: an Object3D on the belly facing out, frog.signSize metres; frog.signAt(pos, quat) for signs drawn with ink.signs
kachi.cupboard = false; kachi.sticks = false;                      // cupboard off his back, clappers away
gama.wind = 1; gama.can = false;                                   // the balloon 0..1, his watering can
```

- **Nagi:** poses nap ride row pole hatdown innocent cold; once emerge tap toFox toHer kick sitHard splash oar sniff count me hatup
- **Frog** か え る: poses moon (`voice` 0..1 opens the mouth) handOut gape hangOn cheer friends snooze; once sing gulp highfive roll gasp turn belly argue
- **Kachi:** poses scrap despair happyTears drip longing; once clack (contacts at 0.30 and 0.62 s) proclaim drawer foldBall begin
- **Gama:** pose blue; once breath ribbon water relief

- **Gardener:** poses asleep (just a stone) rest sweep kneel; once seek dig (a leaf out of his moss, yours from 2.0 s) shrug snip corners; `broom` = false puts it away
- **Mother** (I-4): dam (pose: her back holds the pond, `strain` 0..1) 力 (lifts it a hand higher) down (looks far down, `side`) over (hands the wall over like a baby) leapIn (into the tub) tub armsTo teeth
- **Father** (I-4): stuck (pose, `deep` metres in the mud) heave (pulls at his own leg) fist (opens it: something in it from 1.1 s) 田 (all this is mine) plop (out, `boots` = false) dam breathIn (makes himself thin) wavesUp boot
- **Hen({ look: 'white' | 'brown' }), Duck, Sparrow, Crow, Heron:** poses stand sit sleep swim oneleg; once peck look tilt call flap preen startle shake lay (the egg is there at 1.5 s) bow hop. `bird.beakAt(v)`
- **Koi({ look: 'red' | 'gold' | 'ink' })** (y = 0 is the water): swim rest; leap gulp dart turn. **Crab** (walks sideways by itself): stand threat hide dance; snip wave look. **Beetle:** stand fly; lift wings feel tip
- **Karel** (III-3, 8 m, sits 5 m): poses off (nobody in) sit stand bend; once getUp jerk (ドキッ) snow pat lamp (lit at 1.6 s) spell (カ レ ル) me you wag wave nod happy. The three sockets run at the same time and over everything else: `k.sound('口' | '手' | '目', 'ワン' | 'ゴロ' | 'グル' | 'キラ' | null, once)`. `k.heart` 0..1, `k.beat()`, `k.rattle`, `k.beam` (0..1 for your light), `k.eyeAt(v)`, `k.grip` (in the long hand), `k.pole` III-3 added: poses poke (the pole low before him, blind) offer (the long hand as a step) raise ride; once kick dig; fields `aim` (where キラ shines) `crank` (what グル turns) `lean` `blind` `squint` (-1 = as he likes); `new Karel({ scale: 1.14 })` is his size in III-3 and III-4. `pat` lands on a head 1.15 m high when he stands 5.3 m before her.
- **Nagi, Frog('か' | 'え' | 'る'), Kachi, Gama:** river.ts, by a2s1. Lantern people: src/scenes/a3s4.folk.ts. Beru: beru.ts, by a4s3 (own acts: feed, tock, proudly; beru.flame, beru.hammer). Guard and hill: a1s3.

## Close up: her hands

One pair for the whole game: `src/scenes/a4s4.hands.ts` (by a4s4; the prologue uses the same ones, so that the first picture and the last but one are the same).

## The fox is a letter

sheet.ts, net.ts; test place `#scene=sheet` (click it). The sheet is made of the same facets as the sitting fox. Every facet turns round the edge it shares with its neighbour until all lie in one plane; the page between them grows out of the petals that have landed. uv = the real place on the page, so the ink on every facet is the ink that is there.

```ts
// in build(): makes shaders and about 0.2 s of numbers
const inside = new FoxSheet({ inside: true }).addTo(ctx).letter(ink.uniforms.tPage.value, { eye: [x, y] });   // writing inside. eye: the comma it turns into, 0..1 from left and top
const outside = new FoxSheet({ inside: false }).addTo(ctx).letter(...);                                      // writing outside: when it comes back
fox.letter(tPage);                                       // the living fox can wear the writing, too: fox.ink = 0.1 shines through .. 1 outside
// play: fox settled in 'sit', then swap (same picture)
inside.at(fox); fox.visible = false; inside.visible = true;
await inside.unfold();                                   // or tween inside.open 0..5 yourself: tail, nose, ear, ear, flat
inside.tip = 0;                                          // the ink at the tail has left the paper as one drop (an open page never shows it: it rises again while the tail folds)
await outside.fold(true); outside.visible = false; fox.visible = true; fox.ink = 1; fox.play('sneeze');
```
`width` (metres) and `yaw` (0 = its top edge points away from the viewer) say how the flat page lies. The tag on its thread is not part of the sheet. Closed, it is lit and shaded exactly like the living fox, so change places at `open` 0; both must be named (or not) alike.

## Colour

Channels 57 to 60 belong to people (`CH` in channels.ts), scenes use 1 to 56. Scarf, eyes, nose and the ink on the tail are always there. The story state is saved as flags `her.skin`, `her.cheeks`, `her.dress`, `her.fox`.

## Hands of the villagers

An act says where a hand goes, in the coordinates of the standing model: `p.reach(1 | -1, x, y, z, k)` (1 = its own left), `p.both(x, y, z, gap, k)`. Use `p.m.lap`, `p.m.mouth`, `p.fx` (middle of the face), `p.mid` (middle of the shoulders) instead of 0: not every body stands straight. Big heads have `clear` in their Build: raised hands then go round the head, and short arms stretch a little to reach the face.

## Make a new character

`new Rig([...])` (24 joints at most) + a `Geo` painted with `joint` + `class X extends Performer`. Write acts as functions of time into `p.g.<joint>` (radians and metres away from the rest pose); springs do the transitions. No objects per frame. Add it to `CAST` in `src/scenes/_kit_chars.ts` and to `test/chars.test.mjs`.

## Look at them

Without a browser, in a second (shape, pose, outlines, both states):
```
node tools/pose.mjs "fox:sit,sneeze@1.3;koishi:山,川" --state ink          # one tile per act
node tools/pose.mjs "cat:wash" --strip 10 --every 0.2                       # film strip
node tools/pose.mjs "courier+fox+koishi:bow+sit+stand" --gap 0.8 --small 1  # a group, at 60 pixels
node tools/pose.mjs "courier:stand" --wind 0.9,90 --strip 12 --pan 0.6      # wind: strength, direction; --ss 1 = hard one-pixel lines as in the game (finds eyes where there are none)
node tools/photo.mjs _kit_chars --id chars --cam main                       # the real look without a browser
node tools/sheetview.mjs in 0,1,2,3,4,4.4,5                                 # the unfolding
```
Do the shaders compile? (Mesa, real GLSL ES 3 errors, no browser, no queue; also for whole scenes)
```
node tools/glsl.mjs                 # the shared materials, everybody in cast.ts, the folding fox
node tools/glsl.mjs a3s4 a1s1       # every material of a built scene
node tools/glsl.mjs src/x.ts --lines 3
```
In the real look, through the browser queue:
```
node tools/chars.mjs sheet fox sit,sniff@0.8,sulk        # one tile per act (@ = seconds into it)
node tools/chars.mjs strip fox sneeze 12 0.15            # film strip
node tools/chars.mjs strip courier walk 8 0.05
node tools/chars.mjs small courier,fox stand,walk        # at 60 pixels
```
