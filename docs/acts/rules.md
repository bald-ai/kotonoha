# RULES: what a player has to know, one sentence each

A real player, 28 December: "I do not understand the mechanics, they are not explained well." So every rule of the game is written down here, in the order in which she meets them.
**One rule at a time, shown once, and from then on it stands on the page HOW TO PLAY** (pause page, key `?`, the small ? at the upper right).

- The list with place and act is `src/game/rules.ts`; the drawings are `src/ui/howto.draw.ts`, the page is `src/ui/howto.ts`, the ghost that shows a rule is `src/ui/show.ts`.
- A place says `g.show('put', { leaf: '山', to: 'mountain/peak' })` (docs/SYSTEMS.md). A rule that needs no showing: `g.met('wrong')`.
- The sentence and its small scene come at once. The scene has other signs than the riddle. The ghost, which shows which leaf and where, comes at once only in the first two places; later after 40 s without anything useful, or when she asks the fox.
- **The words.** *leaf* = what she takes and puts, never tag, slip, card. *sign* = what is written on it. *put* = what she does with a leaf, everywhere. *golden place* = the dashed golden leaf that waits for one.
  *round stone* = the stone with two footprints. *light* = one sound (Act II). *lamp* = one sign that can be unscrewed (Act III).
- At most twelve words, a verb and a thing, no joke. `….touch` = the same for a finger.

```strings
how.title | How to play
how.game | Everything here has lost its word. Find the leaf with the right sign and put it where it belongs.
how.first | That is all you need for now. A new rule comes when you need it.
how.bag | Bag
how.book | Notebook
how.keys.walk | Click to walk
how.keys.walk.touch | Touch to walk
how.keys.drag | Drag a leaf
how.keys.fox | Click the fox for help
how.keys.fox.touch | Touch the fox for help
how.keys.hurry | Click twice to skip a scene
how.keys.hurry.touch | Touch twice to skip a scene
how.keys.book | Notebook
how.keys.menu | Pause
how.act1 | Stone
how.act2 | River
how.act3 | Lantern
how.act4 | Summit
rule.walk | Click where you want to go.
rule.walk.touch | Touch where you want to go.
rule.use | Click a thing to look at it.
rule.use.touch | Touch a thing to look at it.
rule.take | Click a leaf to take it.
rule.take.touch | Touch a leaf to take it.
rule.picture | Every sign is a small picture. Find the thing it shows.
rule.put | Drag the leaf to the golden place, or click there.
rule.put.touch | Drag the leaf to the golden place, or touch it.
rule.write | Hold the button and follow the light.
rule.write.touch | Follow the light with your finger.
rule.wrong | A wrong leaf comes back. Try another one.
rule.look | Stand on the round stone to see the hidden sign.
rule.self | You can put a leaf on yourself, too.
rule.fox | Stuck? Click the fox.
rule.fox.touch | Stuck? Touch the fox.
rule.ring | Nothing there yet? Put a leaf there, and it appears.
rule.again | A leaf is never used up. Use it again.
rule.two | Two signs side by side make a new one.
rule.order | Two leaves can make one word. The order counts.
rule.join | Put one leaf on another to join them.
rule.word | Put a leaf on anything. It obeys for a moment.
rule.gate | A sign in the gate changes what the gate can do.
rule.line | Move one line to another sign. It becomes a new one.
rule.carry | Take the word you hear to its board.
rule.count | Count the lights: one light for every sign.
rule.same | The same sound is always the same sign.
rule.spell | Spell a word, and the water gives you the thing.
rule.which | One word, two things? Add the leaf you mean.
rule.drops | Two drops on a sign make its sound heavier.
rule.stage | Put a leaf over the stage, and it appears.
rule.cord | Pull the cord, and they play it.
rule.who | が marks who does it, を who it happens to.
rule.out | Click a sign that is too many. It falls out.
rule.out.touch | Touch a sign that is too many. It falls out.
rule.cut | Click between two signs to begin a new word there.
rule.cut.touch | Touch between two signs to begin a new word there.
rule.throw | Put any leaf on the sky.
rule.rain | Put a sign under the rain. It makes other weather.
rule.loud | Read the lamps out loud. You know these words.
rule.press | Click a sign, and the thing it names starts.
rule.press.touch | Touch a sign, and the thing it names starts.
rule.stamp | Put a counting sign on the cat. It takes that shape.
rule.shop | Take the sign to the shop it names.
rule.bar | A bar makes the sound before it longer.
rule.lamp | Take a lamp out of one sign, put it into another.
rule.part | Put a sound into its mouth, its hand or its eye.
rule.double | The same sound twice goes on and on.
rule.swap | Click two lamps, and they change places.
rule.swap.touch | Touch two lamps, and they change places.
rule.paper | Hold the paper over the fire.
rule.chain | The next word begins with the last sign.
rule.turn | Click the word to turn it: いる lives, ある does not.
rule.turn.touch | Touch the word to turn it: いる lives, ある does not.
rule.season | Put a season on a tree. Its corner of the garden changes.
rule.true | What the stone says is true. Change a word.
rule.empty | Without a word a thing is itself again.
rule.three | One word can be written in three ways.
rule.tail | Pull a wheel, then turn the crank. It happens.
```
