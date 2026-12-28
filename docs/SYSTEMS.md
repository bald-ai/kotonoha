# SYSTEMS: how to build puzzles

Owner: puzzle systems lead. Code: `src/game`. Working examples: `src/scenes/_systems.ts` (`#scene=systems`: leaves, signs, tags, looking stone, ring) and `src/scenes/_voices.ts` (`#scene=voices`: speech, sentence stone, plate, slip, somebody who takes a leaf, brush).
Rules of play come from `docs/acts/act1.md` §0; what she may be told from GATE B5, B11, B19. Missing something? Write to `/home/claude/mail/systems.md`.

## 1. Five minutes

```ts
import { stage } from '../game';

export default defineScene({
  id: 'a1s1', words: ['山', '川', '木', '人'], shots: {...}, spawns: {...}, mood: {...},
  async build(ctx) {
    const g = stage(ctx, { warm: '山川木人大' });      // warm: signs that will appear later. Painted now, so nothing hitches in play
    // … ground, props, nav …
    g.sign({ id: 'signpost', text: '山', at: [-13.6, 2.1, 7.7], size: 0.4, style: 'carved' });       // a clue
    g.leaf({ sign: '川', at: [-2.4, 0.9, 8.8], thing: 'reeds' });                                    // a leaf to find
    const valley = g.set({ id: 'valley', tags: [
      { id: 'falls', is: '川', at: [2.75, 2.35, 1], thing: 'broken bridge', from: [3, 2, -12] },
      { id: 'tree',  is: '木', at: [-5.6, 1.55, -2.7], thing: 'dead twig' },
      { id: 'me',    is: '人', at: { pos: ctx.player.pos, lift: 1.5, offset: [0.35, 0, 0] }, thing: 'end of your scarf' },
    ] });
    g.look({ id: 'B', at: [2.2, 1.4, 3], shot: { eye: [2.2, 2.85, 3], look: [3, 2.6, -12], fov: 34 }, spells: '川', fit: { at: [3.3, 2.6, -11.7], size: 6 }, tag: valley.tag('falls') });
  },
  async start(ctx) { const g = stage(ctx); await ctx.opened; void g.tell('s11.arrive'); },
});
```

Opened straight from the address (`#scene=a1s3`) a place starts as if she had walked there: she has the core signs of every place before it. `#bare` switches that off.

Then write `test/play/a1s1.txt` (one step per line) and run `node tools/dry.mjs a1s1` (no browser, seconds). A scene counts as playable when `--reload` passes too, and `node tools/bot.mjs a1s1 --shots /tmp/a1s1` once at the end.

**Everything here saves itself**: found leaves, what hangs where, misses, rings, given words, where she stands. For your own facts use `g.mark('river')` / `g.is('river')`.
`start()` runs again after a reload, so begin it with `if (g.is('river')) { …put things as they are now… }`.
After a reload she already stands at her last checkpoint when `start()` runs. If that spot is on ground that `start()` still has to open, she is put there right afterwards. Place her yourself in `start()` and yours wins.
Is she not in the picture of your shot when a place opens again? Then the camera takes the shot of your list that has her in it, or turns to her, and gives yours back when she walks in (`core/found.ts`). `node tools/twin.mjs a1s1` closes the game before every step and says where it opens without her.

**What you get for nothing** (docs/design/feel.md): without a `stand` she stops where the camera can see her (`core/sight.ts`); somebody who has no `interact` of his own, or whose `when` is false just now, is greeted, answers and says his last line again (`game/greet.ts`; `who.greets = false` = never); birds or fireflies live in every place (`fx/life.ts`; `ctx.quiet = true` in build() = none). A test step for it: `greet nagi`.
**Wherever she stands she is to be seen** (`App.peek`, `torn()` in `core/look.ts`): whatever hides her gets a hole, as if torn into the paper, for as long as it does. Asked of the real triangles, four times a second at most, no draw call. People are never torn; things with joints (a cabin) are, when they are actors. A material of your own that goes through `WORLD_FRAG` or a `worldMaterial()` has it already.
**A row of thrown words is one picture** (`core/lens.ts`, `joke`): she, the thing and the whole joke, only ever back, never nearer. While she drags a leaf the picture stands still (`lens.still`).
**Every click gets an answer** (`game/asleep.ts`): a thing whose `when` says no, and that can be seen, is not silent. She goes there and leans over to it, the fox looks, there is a soft sound. When it could say why, give it a line or a gesture:
`not: 'not.2-d.umbrella'` · `not: ['not.a', 'not.b']` (they take turns, then only the gesture) · `not: () => (tired ? { say: 'not.x', her: 'shake', why: 'asleep' } : null)` · `not: () => { wobble(); return true; }` · `not: false` = it is not there.
Lines live in `docs/acts/answers.md`; what needs no secret of the scene can stand in `src/game/answers.ts` (place → id). Where it is still silent: `node tools/silent.mjs a2d`.
**Any leaf works on anything** for three seconds (`game/obey.ts`): open tags and rings come first, nothing is solved or saved. `drop()` therefore answers true nearly everywhere: a play file that drops beside the tag is only noticed at its next `expect`. While a word is at work the mood dreams: whoever keeps a value of it to put it back later takes `mood.real()`, not `mood.num()`. All places: `node tools/sweep.mjs`.

## 2. The blocks

| Block | Call | What the player gets |
|---|---|---|
| Clue | `g.sign({ id, text, at, size, style })` | Writing in the world (`vertical: true`: from top to bottom, ー 、 。 and small signs sit as they should). Pointing at it shows what she knows. Painted it yourself? `drawn: false` makes it a clue all the same. Seen from close by it counts as a situation |
| Leaf | `g.leaf({ sign, at, thing, when?, taken? })` | Picks it up, it goes into her bag. Never used up. `at: { pos }` follows something that moves |
| Tags | `g.set({ id, tags, yes?, no?, right?, done? })` | "What is this?" Every leaf is answered as soon as it hangs |
| Ring | `g.ring({ id, at or slots, signs?, makes?, wants? })` | "What should this be?" The world obeys at once |
| A place that waits for a word | nothing to call: tags, rings, slips draw it | A leaf that is missing: dashed outline, warm gold inside that breathes (`sheets.ts`, `EMPTY`). The same everywhere. A target of your own: `const s = g.sheets.add({ at, shape: EMPTY, size }); … beckon: (on) => s.beckon(on)` |
| Somebody takes it | `g.receiver({ id, at, take })` | 火 for the lantern girl, soup for the stationmaster |
| Looking stone | `g.look({ id, at, shot, spells?, fit?, tag? })` | From here the world spells a sign |
| One slip you judge | `g.slip({ id, at, when?, hung: (sign, slip) => … })` | The gate's question. `slip.blow([x, y, z])` blows the leaf off, it goes home by itself |
| Sentence stones | `g.steles({ tray, stones: { M: { line: ['yama', 'wa', { how: 'hikui' }], at, says: (w, live) => … } } })` | Change a word and the world obeys. Recess and tile shapes, one tray, the strip at the lower edge: all done. `st.gain('takai')`, `st.reset()` |
| Plate | `g.plate({ id, at, sides: ['ある', 'いる'], turned: (word, live) => … })` | A word on a pin, a click turns it over |
| Speech | `g.speaker({ id, name, folk, at }).say('n.first')` | Stone: cut into the ground. River, Lantern: bubble, beat by beat |
| Brush | `await g.brush('山', { at, stroke: (i, last) => … })` | The writing moment. `stroke` runs as each stroke comes to rest |
| Voice | `g.tell('s11.arrive')` | One line of the narrator, once per climb, waits its turn |
| How one does it | `g.nudge('rule.put', { draw: 'drag', until: () => …, after: 1, at, shown })` | The second line of the ribbon “what to do” ([UI.md](UI.md) §1b): comes after `after` seconds when it is still needed, stays until `until` is true, never again in this climb. `at` = what a click on the ribbon looks at. A new rule of the game: `g.show('put', { leaf: '山', to: 'mountain/peak' })` |
| A new rule | `g.show('put', { leaf: '山', to: 'mountain/peak' })` | The strip says the sentence of the rule (docs/acts/rules.md), a pale ghost does it: at most three times, gone the moment she has done it (or the first of two), never again in this climb; from then on it stands on the page HOW TO PLAY. **From the third place on the ghost comes late**: after 40 s in which nothing useful has happened, or when she asks the fox, because it shows WHICH leaf and WHERE (`late: 12` when your rule is no riddle, `late: 0` = at once). `to` = a tag, ring, slip, taker, `'leaf:山'`, `'look:B'`, a point, or something that moves; a list = one after the other; `keys: ['spell:か']` = things on the page. `until` when it is not a leaf that goes there. No text and no timing of your own. A rule the world shows by itself: `g.met('wrong')` |
| Joining in the hand | `game.openJoining()`, `g.onJoin((char) => …)` | Drop one leaf on another |
| What she is to do | a row in `src/game/goals.ts`: `['goal.2-1.c', ['crank'], 'named.a2s1.かわ']` | The ribbon at the upper left says it all the time while that puzzle is the open one, the pause page, too, also after a reload. `[null]` as the first row: nothing yet. Words in STORY.md, table in GOALS.md, check with `--goals`. The same puzzle with several lines: `goal: () => …` in `g.hint()`; several things to do: `count: () => ({ of: 3, done: n })` there (a set with two tags or more does it by itself). A place that decides alone: `g.goal('goal.1-2.c', { of: 4, done: () => n })` |
| Picture | `g.keep('nagi')` | A small print of what is on the screen now, in her notebook. Caption `pic.nagi.a` of the story; it corrects itself to `.b` when she knows what Tegami is. Or your own text as second argument |
| Album | `g.keep('koi', 'koi', { at: [2.3, 0.7, 6.7], r: 1.9 })` | The notebook has one page for every place, with up to four pictures: add their names to `src/game/album.ts` and the words to docs/STORY.md, "The album": `pic.koi.a` below the print, `pic.koi.q` in the empty corner until then (half a sentence, never what to do). The third argument is what it is about, when that is small: the print is cut out around it. A new print lies there for a moment and goes into the book by itself. Choose things that are still possible when she walks up again; the album goes along then |
| Footsteps | `stage(ctx, { ground: 'stone' })` or `(x, z) => 'wood'` | Paper until the ground has its colour, snow in snow. People: `gama.surface = 'wood'` |
| One of the fourteen lights | `g.flame({ at, when, act })` | A small gold flame that hides where no lamp belongs ([fourteen-lights](design/fourteen-lights.md), `src/game/flame.ts`). One per place, in `src/scenes/<place>.flame.ts`. Never a goal, a hint or a word; it loses every click against anything else. See it: `node tools/lights.mjs a1s1 --ink --find` |
| Fox | `g.fox.sit(at)`, `.follow()`, `.sleep(at)`, `.do('sneeze')`, `.hide()`, `.show(at)`, `.attend(at)` | `attend` = sit there for a hint, then back to what it did before |
| Own puzzle for the fox | `g.hint({ id, open, look, think?, show? })` | |
| On | `g.next()` | The place is over: the next place that exists, or the fork in front of a detour, or back to where she was if she only came to see it (§2.6b) |
| Out of a detour | `g.turnBack()` | By the way she came, back to the signpost. Only detours; keep it open until your last picture |

Situations are named by the ids you give (`a1.trailhead:signpost`). **Two clues with different ids = two situations**, which is what GATE B5 counts. Use `where: 'milestones'` to let several signs count as one.

### 2.1 Tags: every leaf is answered at once

```ts
g.set({
  id: 'valley', tags: [{ id: 'falls', is: '川', at, thing: 'broken bridge', from: [3, 2, -12], of: [3, 2, -12] }, …],
  when: () => g.is('path'),                       // the places are there only then
  yes: (tag) => { if (tag === 'falls') void water.runs(); },   // this leaf is right. Card and colour come by themselves
  no: (tag, sign) => heron.tuck(),                // this one is not it: the thing answers. return true = that was the whole joke
  right: async (s) => {                           // the last one was right: your finale
    await ctx.cam.play('falls', 1.2);
    await s.give('falls');                        // gives the word that is still missing; one that is back already: does nothing
    await ctx.cam.play('main', 1.4);
  },                                              // what you did not give is given for you
  done: () => { g.mark('river'); },
});
```
- **An empty place asked with nothing in her hand: first she looks.** With a looking stone whose `tag` it is, the picture goes to that view and the sign lies over the thing in grey for a moment; else the picture goes to the thing itself (`of`, else `joke`) and it stirs. Then: which leaf? When only one lies in her visible hand that could be meant, or the place can mean only one (`sure`), that one goes there by itself: one click, one deed.
- **An empty place whose leaf she does not have yet** never asks and never opens a close picture: the leaf that is needed (`needs`: `is` of a tag, `own` or `wants` of a ring) hops and glitters where it lies, she and the fox look at it, the picture glides there when it is outside. It cannot be had yet: the picture goes to the thing (`of`), or to the ring's `clue`. In a close picture the same click leads out of it. `test/game-hand.test.mjs` plays it.
- `when` of one tag: this place is there only while it is true (I-4: each of the three as soon as she carries its leaf). One that hangs already stays.
- **Right** (0.35 s after the leaf hangs): it stays for good, gold runs once round its edge, `audio.yes(n, of)`, colour (`is`, or `word`), card. In a close view the view closes by itself after the card. **Wrong**: `audio.sfx('no')`, `no` (or `wrong`), and a word she knows does its best to be what she called it; the leaf shakes its head and flies home by itself. She never waits, and nothing she does is without an answer.
- `yes` may call `s.give(tag, { seconds, reach, label })` at once, if you want colour or card otherwise. With `right` the last word comes back in the finale, so that the great moment is not over before it begins.
- `is` may be a word (`'かわ'`) or several right answers (`['日', '月']`). Kana words also teach the sound of each sign in them. The colour channel is `is`; use `word: '川'` for another one, `word: null` for none.
- Two leaves for one word (火 + 山): two tags close together, `confirms: ['火山']`. A single wrong leaf can be a joke of the whole word: 火 on the right of the hill is a wildfire (`no` in a1s3.play.ts).
- `judge: 'hand'`: nobody answers until you call `await set.test()` for the whole set (somebody throws a switch).
- `right` and `done` run once more, from the start, if she reloads the page while they are playing: the set only counts as solved when `done` has finished. The same goes for `hung` of a slip. (`taken` of a leaf is not repeated: hang your story on `g.has('山')`, not on `taken`.) A wrong leaf that hung there when the page was closed comes home when it opens.
- A mistake in your callback is printed and the puzzle goes on; it never stays locked.
- A leaf that is right can be pointed at: the card shows the word. On a touch screen a tap on any writing does the same.

### 2.2 Rings

```ts
g.ring({ id: 'guard', at: [3.9, 0.9, 3], thing: 'empty ring', wants: ['木'], signs: {
  木: async (a) => { … tree grows … ; a.ring.solved(); g.mark('asleep'); },
  水: () => wave(), 月: () => nod(),                 // funny answers. Everything else: joke, and the leaf pops out
} });
g.ring({ id: 'sky', slots: [[-0.9, 9.4, -12.4], [0.9, 9.4, -12.4]], makes: { 明: async () => {…} } });     // two hollows: the parts melt together
g.ring({ id: 'gate', at: [0, 2.9, -7.4], fixed: ['門'], keep: true, makes: { 問: (a) => ask(a.live), 聞: …, 間: …, 開: … } });
```
- An empty hollow is drawn while the ring waits for a word: `usable`, and `wants` names one (a function that returns null: she may play with it, but nothing is missing). `r` is its size; `drawn: false` only says that something stands there anyway.
- What `wants` names is a yes. Any other sign with an act of its own is obeyed for the fun of it, and the leaf comes home. A sign that can never fit is spat out at once, from the first of two hollows, too; one that fits stays there and glows, and the other one calls. `own: ['日', '月']`: each hollow has its own sign, and whichever of them she puts it on, the leaf goes to its own; an empty one clicked with nothing in her hand takes its own leaf at once. `sure: () => '日'` says the same for a ring without `own`.
- `g.catch = (sign, x, y, hit) => target | null`: a place where a leaf belongs to something large ("anywhere in the sky").
- `keep: true`: the leaf stays in and is there again after a reload; your handler is then called with `a.live === false` (jump to the end, no show). Without `keep` the ring is free again afterwards, so remember the result with `g.mark()`.
- `wants` (list or function) is what solves it now: for the fox and the bot. `a.ring.solved()` ends its interest.
- Joined signs melt together between the hollows, in front of everything, never smaller than a quarter of the picture, on a patch of white; `melt: 'ink'` leaves the white out.
- Only real characters are made (`src/lang` `fuse()`). One that nobody asked for is still made, and she keeps it.
- Hooks, all optional: `put(sign)` at once, before anything happens · `out(sign)` when it leaves · `ready(sign)` return false and nothing is confirmed, `early(sign)` runs instead (手 before the gate is told) · `other(sign, made)` for any sign without a handler, return true if you used it (then it stays with `keep`, else it pops out) · `tap(sign)` a click on a filled ring, return true to keep the fan shut ("next one, please").
- `ring.pop()` sends the leaf home, `ring.clear()` just empties it, `ring.value` is the character it shows, `only: ['好']` limits the fan.
- Rings lying on the ground: `drawn: false`, the leaf stands upright at `at`. `stand` is where she stands while the leaf sails over (8 m is fine).
- `drawn: false` if you model the ring yourself. `layout: 'tb'` for hollows on top of each other.
- `soon: () => boolean` = "only busy for a moment": a leaf that is on its way waits in front of the ring instead of flying home. `foot: { at, r }`: the stones of a ring on the ground take the click, too, not only the air above them.
- Any thing can answer a leaf that is held out to it: `given: (item) => …` in `ctx.interact()`. Return true when it has answered ("no, not me"), then the leaf stays in her hand.

**A place of your own** (`g.addTarget(t)`, `Target` in `stage.ts`) behaves like all others when it has: `beckon(on)` (it lights up while a leaf is in her hand), `preview(sign)` (the leaf over it snaps in; `''` = gone again), `needs()` (the signs it waits for), `sure()` (the only one it can mean), `idle()` (takes a leaf for the fun of it, waits for none: no glow), `thing()` (what the picture goes to first).

**What lies in her visible hand** is asked of the stage (`lying()`): the leaves she found here, and those that something here waits for. In a place that works with signs from earlier places up to five others lie between them, so that nothing is given away. What nothing needs now lies in front, lower and paler. A place that needs the lower edge for itself: `g.lying = () => []` for that while.

### 2.3 Speech

```ts
const small = g.speaker({ id: 'small', name: 'the small stone', folk: 'stone', at: stone, stamps: [[-9.6, 0, 3.6], [-8.8, 0, 3.9]], keeps: ['大'] });
g.signs.stampRoom(8, '#9a978d', '山');               // in build(), before anybody stamps: how many, colour of the ground, word channel
await small.say('山');                              // she doesn't know it yet: an empty square. It fills by itself when she gives the word back
const nagi = g.speaker({ id: 'nagi', name: 'Nagi', folk: 'river', at: { pos: otter.pos, lift: 1.9 } });
await nagi.say('n.first');                          // checked lines: src/lang/lines.ts. Lines wait for each other
void nagi.say({ text: 'かわ', romaji: 'kawa' }, { now: true });
```
Speech never locks her. Walk 16 m away and the line closes.

Extras of a speaker: `beat: (n, sign, line) => …` as each sound is heard (rings on your water, stones that pop up) · `pitch` in semitones.

### 2.4 Confirming without tags
`g.confirm('木', 'crown', { at: [x, y, z] })` the thing itself has shown her what it means (or how a kana sounds: `g.confirm(['あ', 'め'], 'pool')`) · `{ gift: true }` for many signs at once that are told and not found out (the table of sounds in the sky, II-F): the ledger lists them apart · `{ quiet: true }` for bonus pages, no stamp, no label.
`g.saw('火', 'shadow')` it was in front of her without a `g.sign`: counts as a situation. · `g.sound('夜', 'crowd')` somebody called the picture by its name: the empty sound slot of the leaf fills.
`game.reveal('tegami', at)` lifts the secret word (IV-3), both faces, ordinary label. · `game.finished()` she has read the letter.

### 2.5 The fox helps

Looks, tags, leaves (with `thing`) and rings (with `wants`) register themselves in the order you make them; the fox always helps with the **first open one**. So build them in the order of play.
70 s without progress (45 s for somebody who has not clicked anything at all) → it looks · 130 s → it walks from the `clue` to the thing, then draws a small picture with its tail that turns into the sign that is needed (`src/game/doodles.ts`; own puzzles: `sign: () => '木'`) · 120 s, or a third call → it does it, "by accident". H, or a click on the fox, takes the next step at once.
To help, the fox leaves whatever it was doing and goes back to it afterwards (as soon as something useful happens, or after some seconds): walks with her again, or sits where you had put it. In your own `act` / `show` send it with `g.fox.attend(at)`, not `.sit(at)`. When she calls it from a looking stone, she first steps back, so that she sees it.
`stage(ctx, { fox: 'bag' })`: it rides in her bag. Where the fox can't walk, give your `g.hint()` an `act(step)` that shows the thing in its own way.
Give tags and rings a `clue: { at, name }` for the second step. `thing` and `name` fill "The fox is looking at the {thing}": say what it *looks like*, never what it *is* ("dead twig", not "tree").

With the pointer the fox is called by a click on it, or on her bag while it rides there. That is built in (`fox` in the list of things); it is never what the use key means.

### 2.5b Close views, and the way out of them
A looking stone and a pool show a small mark at the upper left that leads out; Esc and the edges of the picture do the same. In a looking stone a click on nothing in particular opens the question for its one tag, or steps back when there is nothing to do. A close view of your own: `const over = game.closeUp(() => this.leave());` when it begins, `over()` when it has ended. A picture that does not follow her needs a way out that lies INSIDE it: whoever plays with a mouse cannot walk past the edge.

### 2.6 Things that are not signs
`g.take({ id: 'soup', pic: 'soup', label: 'hot soup', here: true })`: exists once, stays behind when she leaves the place. `game.bag.remove('soup')`, `game.bag.has('soup')`.

### 2.6b The road, the detours, and visits
`src/game/climb.ts`: `CLIMB` is the road, everybody walks it and the letter needs nothing else. `DETOURS` (docs/EXPANSION.md) each lie behind one place of it. A detour exists as soon as
`src/scenes/<id>.ts` does; then `g.next()` of the place before it leads to its fork, `src/scenes/<id>-fork.ts` (`fork.ts`: two signs, two ways, no puzzle), and there she chooses.
From the mountain page she can walk to every place she has been to and to every detour she has passed (`game.visit(id)`), and back (`game.goBack()`, or simply that place's own way out, or F5 in between:
`here.back` is saved). So **every place must open finished and calm when everything in it is done**, with a way out that calls `g.next()`, and must not call it by itself then: look with
`node tools/dry.mjs --visits a1s4` (without a name: all of them, from a climb that stands in IV-3; nobody walks away from the last evening). Things with `here: true` wait for her in their place. `game.visiting` says whether she only looks.

### 2.7 What is saved, and where (don't save it twice)
Store sections `lexicon`, `bag`, `sets`, `hollows`, `slips`, `here`; flags `named.<scene>.<word>` (engine), `<scene>.look.<id>`, `<scene>.<ring>.solved`, `<scene>.plate.<id>`, `told.<line>`, `nud.<line>`. Everything of your own: `g.mark()`.

### 2.8 The ledgers
Give every set, ring, look and `g.hint()` an `about: { verb, needs, kanji, funny }` (docs/GATE.md §5). `node tools/dry.mjs a1s1 --ledger` (or bot.mjs) prints both ledgers: signs with their situations (`on offer` = how many different ones stood there before it was confirmed, looked at or not; `= 日+月`: she made it herself), puzzles with seconds, tries, help, and how many tries a blind guesser needs. Leave `kanji` out only if the puzzle would exist without kanji.

## 3. Rules that keep it a game
1. A meaning is never shown before she has worked it out: no English name on a tag, no `label` that gives it away.
2. A sign with a tag in the scene is confirmed when it hangs there and is right; one without a tag by the first real thing it does in a ring.
3. Every order of play must work. Test yours with `--wild`.
4. Nothing allocates per frame. Everything here obeys that; keep your `update()` clean.
5. The left button alone, or one finger, is enough for everything. Test yours with `--no-keys`.
6. Nothing outlives its place. No scene in a variable of the file (or set it to null in `ctx.own({ dispose() { … } })`; a `WeakMap<SceneCtx, …>` is fine), nothing on `window` by hand: `ctx.expose('__mine', x)` is there for film scripts and goes with the place. Locks, reports, a half-watched cutscene and the puzzle diary are let go by themselves.

## 4. The bot
One play file per scene, `test/play/<scene>.txt`, one step per line (all step words: top of `tools/player.mjs`). Two players for it:
```bash
node tools/dry.mjs a1s1                    # without a browser, in seconds, no waiting for a slot. Use this one while you work
node tools/dry.mjs a1s1 --reload           # a fresh game from the save after every step: nothing may be lost
node tools/dry.mjs a1s1 --read             # also prints everything that is said, shown and stamped, with the time
node tools/dry.mjs a1s1 --help-only        # only the fox: must reach the end
node tools/answers.mjs a1s1 --until 12     # clicks every thing of the place once and prints what was said: does everything answer?
node tools/dry.mjs a1s1 --random 20        # blind guessing: tries per set. GATE B5 wants at least 3 times what a thinking player needs
node tools/dry.mjs a1s1 --wild 600         # ten minutes of nonsense: no error, nothing stuck
node tools/dry.mjs a1s1 --no-keys          # nothing but the pointer: strokes are traced, walks are clicks on the ground, the fox is clicked (GATE B7)
node tools/dry.mjs --all --heap            # after every place: what is still held in memory. It must not grow from place to place
node tools/dry.mjs a1s1 --garbage          # who makes garbage while she stands still, by function and file (GATE B8: 4096 bytes per frame)
node tools/dry.mjs --all --ledger          # the whole climb from the cover to the window (a minute on a quiet machine), then both ledgers
node tools/dry.mjs --all --reload          # the same with F5 after every step
node tools/dry.mjs --all --detours         # … and every long way round that is in the tree. --stubs: planned ones as empty places

node tools/dry.mjs --all --saves /tmp/s    # also writes the save with which she enters every place: /tmp/s/a2s3.json
node tools/bot.mjs --all --load /tmp/s/a2s3.json --places 1 --shots /tmp/x   # … and with one of them the climb begins there, in a real browser, too

node tools/bot.mjs a1s1 --shots /tmp/x     # the same in a real browser with the real interface; a picture after every step, --film: every second
node tools/bot.mjs a1s1 --touch --size 844x390                    # with a finger, on a phone. --no-keys: with the mouse alone
node tools/bot.mjs a1s1 --until 12 --do "help; look B" --shots …  # your own steps after step 12 of the play file (without --until: only yours)
```
`dry` runs the real engine, paths, clicks on the picture, puzzles, story and saving on a stand-in page. At the end of every step it draws one picture for a graphics card that only checks, and complains when something is drawn that has been thrown away (in the browser it would simply be missing).
Both players also look for two different signs in one place after every step (`TWO SIGNS IN ONE PLACE`, tools/doubles.mjs): 人 on 日 reads as 囚. Give every sign its own spot; stamps give way by themselves. It cannot see pictures, fonts or what a page covers, so finish with one `bot` run.
Step words worth knowing: `use lane:left &` belongs together with the next step (no F5 in between: what she only holds in her hand goes back when the page is closed) · `? use box:door` only when it is there (a place that begins differently after another one) · `rub words`, `tap 0.5,0.7`, `fox`, `flame a1s4` (goes there from the mountain page, finds its light, comes back). A place whose story has no list of steps plays itself: `test/play/a4s4.mjs`.
The players wait until nothing is going on. A show of your own that they cannot see: `ctx.app.report('pool', () => (ctx.gone ? null : { busy: … }))`; whatever calls itself `busy` is waited for. When a step leads to the next place, end the file with `expect left`.
It also fails when something gives a meaning away before she knows it. State for your own checks: `__k.state().game`.

## 5. For the interface lead
`src/game/ports.ts` is the border; its header has the rules. main.ts does `game.attach(installUI(app, game))`. `test/_hands.ts` is the same interface without a screen, for playing in Node.
`src/game/front.ts` runs the cover: it opens over the place where she stopped, exactly as she left it. `bus.emit('cover:wanted')` brings it back at any time; if that place is on stage already, nothing is built again. "Walk up again" keeps the settings and the giver's words (store sections `settings`, `gift`).
main.ts passes two settings on: `help` (how patient the fox is) and `brush` (`skip`: the brush writes by itself).
A question (`chooseLeaf`, `spell`, `choose`) may be withdrawn at any time with `dismiss()`: resolve with null.

## 6. For the character artist
The fox's mind is `src/game/fox.ts`; it plays the acts of `src/chars/fox.ts`: `settle` stand, sit, lie, sleep, proud, point; `play` joy, nod, look, push, sniff, tilt, scratch, yawn, sneeze; `shy()`.

## 7. Inside
| File | |
|---|---|
| `lexicon.ts`, `dict.ts` | what she has met, noted, knows. Two faces per word: 山 shows no sound and yama no meaning until both are known |
| `sets.ts`, `hollows.ts`, `ladder.ts`, `bag.ts`, `climb.ts` | the rules, without pictures. Tested in `test/game-*.test.mjs` |
| `stage.ts` + `hang.ts`, `ring.ts`, `look.ts`, `signs.ts`, `speech.ts` | the same in the world |
| `sheets.ts` | all paper in one draw call; the sign is in the paper's shader. Never smaller than 50 px on the screen |
| `goals.ts` | what she wants, puzzle by puzzle (docs/GOALS.md) |
| `strings.ts` | every English line, from the ```` ```strings ```` blocks of the documents: `node tools/strings.mjs` after changing one |
| `game.ts` | what holds it together, and the interface's view of it |

## 8. Lines that belong to the systems
```strings
sys.more | The path goes on from here. It is still being drawn.   # end of a test build
```
