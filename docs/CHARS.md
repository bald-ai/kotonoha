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

her.scarf.mood = 'dance';            // free · up (surprise) · shy · sad (drags) · dance · flag (set her.scarf.pull = direction)
her.hand.add(mesh);                  // follows her right mitten
her.nose = 1;                        // the fox looks out of her bag
her.wearing('hat' | 'back' | 'hood' | 'none');     // 'back' from III-4 on: hat on her back, hair free
new Courier({ dark: true })          // the prologue: dark shape, hood up, meant to be seen from behind
new Courier({ look: { hair: '#5a3a22', coat: '#4a7a9a', boots: '#333' } })   // from the giver's page
await gain(ctx.reveal, 'skin', [x, y, z]);         // 人 on herself. Then 'cheeks' (Act II), 'dress' (III-4), 'fox' (IV-3)
```

Acts without an end (poses) can be settled into; the others play once.

- **Fox, poses:** stand · sit · lie · sleep (curled) · sulk (back to you, one ear listening: turn it round yourself) · innocent (studies the sky) · flat (plays dead) · proud (may walk) · point (nose at lookAt() target).
  **Once:** sniff · tilt · sneeze · cough · eat · shiver · shake (wet) · joy (spins) · leap · push (a leaf, looks the other way) · paw · offended · listen · yawn · bow · scratch · back · nod · look
- **Courier, poses:** stand · sit · sleep · holdOut (both hands) · carry · write (kneels) · hug · shy · sad · think.
  **Once:** look · shiver · tug · pat (the bag) · bow · reach · hang · surprise · delight · give (both hands, small bow) · wave · knock · mitten (takes one off, bare at 1.0 s) · nod · shake · peek · stumble

Left alone for a while she looks about, shivers, tugs the scarf, pats the bag. The fox turns one ear, never both.

## The villagers

```ts
import { Cat, Child, DayKeeper, NightKeeper, SmallStone } from '../chars';
const k = ctx.actor(new DayKeeper({ word: ctx.ch('日') }), [-6.4, 1.2, -11]);   // word = the reveal channel that gives him his colours
k.settle('sleep');  await k.play('wake');  k.lookAt(her);  await k.play('pat');
k.hold.add(cup);                      // Object3D between both hands (k.hand = right hand only); k.twist / k.flip turn it
k.side = -1;  k.settle('offer');      // hold it out sideways. side also steers pat, tip, peek, listen
k.beat = 0.5; k.settle('groove');     // hops in time (also 'jump', 'dance'); k.phase shifts it
```

Everybody (class `Folk`, one skeleton) knows:
- **poses (settle):** stand · sit · sleep · doze (fights it, snaps upright) · sad · warm (hands to a fire) · holdOut · offer · carry · hug · push · pull · doorsleep (forehead on a door) · cross · think · groove · jump · dance · weep · down (on its back) · read · point (at what is in front)
- **once (play):** wake (one eye, then the other) · look · nod · shake · bow · stamp (the blow lands at 0.45 s) · clap · wave · give · pat · sip · laugh · joy · surprise · yawn · shiver · angry · salute · tip (falls asleep sideways, catches itself) · peek · call · listen · talk · faint · scratch · knock

And their own:
- **SmallStone:** 山 川 木 人 大 小 (says the sign with his body: `stone.play('山')`) · search · letter (turns it over twice, gives it back upside down) · almost (has no sign for this) · plug (pose, `strain` 0..1) · pop · proud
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

## Colour

Channels 57 to 60 belong to people (`CH` in channels.ts), scenes use 1 to 56. Scarf, eyes, nose and the ink on the tail are always there. The story state is saved as flags `her.skin`, `her.cheeks`, `her.dress`, `her.fox`.

## Make a new character

`new Rig([...])` (24 joints at most) + a `Geo` painted with `joint` + `class X extends Performer`. Write acts as functions of time into `p.g.<joint>` (radians and metres away from the rest pose); springs do the transitions. No objects per frame. Add it to `CAST` in `src/scenes/_kit_chars.ts` and to `test/chars.test.mjs`.

## Look at them

```
node tools/chars.mjs sheet fox sit,sniff@0.8,sulk        # one tile per act (@ = seconds into it)
node tools/chars.mjs strip fox sneeze 12 0.15            # film strip
node tools/chars.mjs strip courier walk 8 0.05
node tools/chars.mjs small courier,fox stand,walk        # at 60 pixels
```
