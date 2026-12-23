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
