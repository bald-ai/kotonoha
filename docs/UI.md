# UI: the interface

Everything in the DOM: `src/ui/**`, `src/index.html`, `assets/fonts/**`, `tools/fonts.py`, `tools/uishot.mjs`. The border to the game is `src/game/ports.ts`:
the game says **what and when**, the interface decides **how**. Scenes never touch the DOM; they call `game.ui.…` (or the shorter `stage(ctx).tell()` of docs/SYSTEMS.md).

## 1. The idea

The interface is cut from the same paper as the world. Three voices, and no fourth:

| Voice | What it says | How |
|---|---|---|
| **Print** | the narrator, buttons, titles | IM Fell Double Pica, roman and italic: metal type pressed into paper |
| **Pencil** | small Japanese, and everything *she* writes | Klee One SemiBold: letter shapes for learners |
| **Brush** | every sign that matters | our own strokes (`src/ink`), drawn once on a small canvas. A sign in the notebook is the same hand as on the stone |

- **Vermilion** (`--shu`) only for the seal, the thread and what is chosen. Never for decoration.
- Two materials: `.paper` (torn washi: pale fibres outside, the sheet inside) and `.block` (a printed field with a carved key line). No rounded boxes, no glass, no borders.
- A button is a **word with a brush line under it** (`.btn`). The line grows when she points at it. A choice among several is **circled**, as on a Japanese form (`circled()` in `menu.ts`).
- Quiet: while she plays there are three marks on the picture (notebook seal, bag, a rest). They step back for cutscenes, the brush and any question. Bag and
  notebook only appear with the first leaf and the first word. Something new in one of them: a small golden leaf has landed on it.
- The mouse pointer is cut from the same paper (`--cur-default`), and vermilion over something she can use (`--cur-pointer`). The canvas uses the same two.
- Lines break between sentences first (`verse()`, `sentences()` in `dom.ts`), and the paper is as wide as the longest line.
- **It learns with her** (`learn.ts`): once she knows 休 the rest mark carries it as a small red seal on its rim (the two bars always stay), 閉 closes the notebook, 上 下 turn its pages, 小 中 大 are the sizes of the text, 見 読 書 開 聞 stand beside what a click will do.
- Everything scales like a print: `1rem` = 16 px at 1280 x 720, 24 px at 1080p, 48 px at 4K. Text is never under 16 px, targets never under 44 px. "Bigger text" multiplies `--t1 --t2 --t3`.

## 1c. HOW FAR IS IT (`src/ui/road.ts`, `44-road.css`)

He asked how long the game is. So the road of lamps from the first evening comes back as a small drawing: one lamp for each of the eighteen places of the road, those she has reached are lit, the one where she is has a red rim.
On the white (or black) paper between two places one lamp more goes on, with its note from the first evening, and "Place 4 of 18" stands under it. It fades in while the paper closes and goes with it: it never costs a moment.
The pause page has the same drawing and the same words. A long way round has no lamp of its own, and whoever walks back to a place sees none of it (`Game.way()`, `test/game-way.test.mjs`).

## 1b. WHAT TO DO: the ribbon (`src/ui/todo.ts`, `25-todo.css`)

The first real player: “I legit dont get this game, what do I do?” So one plain line always says it: a printed ribbon that comes out of the left edge at the top. **That corner belongs to it, on every
picture and in every close view, and nothing else ever looks like it.** It is gone in films, on pages and on the cover, and comes back by itself.

| Line | What it says | Who says it |
|---|---|---|
| **what** | the goal of the open puzzle, a vermilion box in front of it: a verb and a thing, at most 44 letters. Several things of one kind: small leaves behind it that fill | rows in `src/game/goals.ts`, or `g.goal('goal.1-2.c', { of: 4, done: () => n })`; a set with two tags or more, or a puzzle with `count()`, fills its leaves by itself |
| **how** | a narrower ribbon under it with a small drawing. It stays until it has been done, and never comes again in the same climb | `g.nudge(id, { draw, until, after, at, shown })`, a new rule of the game: `g.show(…)` |

- Done: the box is ticked with one stroke of the brush, 0.7 s later the ribbon goes back into the edge and comes out with the next line, which writes itself. A line that has stood there before comes back
  without a tick. What happens behind a film is told when the picture is hers again. `g.rule(id, 7)` puts a rule of the game (no instruction) on the second line, with a gold leaf: for seven seconds, or until she has done something useful.
- She arrives: the name of the place comes first and alone (3 s), then what to do, then how, then the narrator.
- Narrator and ribbon never say something new in the same moment: the narrator waits (`Todo.busy`), and a new line waits until his has been out for two seconds.
- A click on it looks at the thing it is about (`Stage.seek`: `at` of the instruction, `at` of the goal, or what the fox would look at). A click on the small drawing of a rule opens HOW TO PLAY.
- In a close view the way out stands beside the rest mark, and notebook and bag are gone. While she writes, only the instruction stands there. Settings: “What to do: always / on the pause page”.
- Pictures without a browser: `node tools/photo.mjs a1s2 --until 2 --cam as-is --papers`. In the lab: `uishot.mjs todo --hash "line=…&of=4&done=1&how=…&next=…"`.

## 1c. How to play: every rule of the game, shown once, and then on one sheet

The words are in `docs/acts/rules.md` (one plain sentence each, at most twelve words), the list with act and place in `src/game/rules.ts`.
- **Shown** (`src/ui/show.ts`): a place says `g.show('put', { leaf: '山', to: 'mountain/peak' })`. The ribbon writes the sentence with the moving scene of the rule beside it, and a ghost does it in the picture: a golden leaf goes from her hand (or from where it lies) to its place, a paper hand presses, steps run, the sign rises from its leaf and lies down on the thing it shows, a hand draws the stroke. Again after 6 s, three times at most; gone when she presses anywhere, and for good when she has done it (of two leaves: when the first one is right). In the first two places it comes with the sentence. From the third place on it would give the answer away: there it comes after 40 s without anything useful, or when she asks the fox (`ShowOptions.late`).
- **The sheet** (`src/ui/howto.ts`): the pause page, the key `?`, the small ? beside the pause, a click on the small drawing in the ribbon. Take a leaf, look at its sign, put it there: these three stand there from the first second, with 1, 2, 3; everything else when she has met it, with a gold leaf the first time. The scenes play one after the other in the order in which one reads (`inTurn`), the others stand still at the moment that says most; the one she points at plays at once. Up to fifteen rules of an act fit on 1280 x 720 without scrolling (`layout()`, tested); a phone scrolls.
- **The scenes** (`src/ui/howto.draw.ts`): `ruleDrawing(id, width)` is a canvas that plays as long as it is on the page. Each is one function of time in a box of 160 x 120, from the same few parts (leaf, golden place, paper hand, girl, lamp, board …). Leaves point down, as they hang in the world. **A scene never shows a sign or a thing of the riddle it stands beside** (`spell` spells a star, not the sweet that the frogs want): whoever changes a riddle looks at the scene of its rule, too. All of them as film strips: `uishot.mjs draws --hash "only=put,wrong&w=200"`; the page for somebody far along: `uishot.mjs how --hash "far=a4s3&act=2"`; the ghost: `uishot.mjs show --hash "how=put|two|press|walk|write|lay"`.
- **Bag, Notebook**: their names stand under the two buttons until each has been opened three times (`opened.*` in the save), after that when she points at them.

## 1d. The hand: the leaves of this place, always to be seen (`src/ui/hand.ts`, `30-hand.css`)

- **The row** (`Hand.row`): the leaves of this place lie half under the lower edge and come up when the pointer is near; with a finger they always stand up. Same leaf, same way: whatever is picked up comes up large for a moment and goes down into the row (`gained`); a click hurries it. A wrong leaf flies back to its own place there, and so does one that is put away. Never more than seven; everything else is in the bag. What nothing needs now lies in front, lower and paler (`LeafView.rest`); a leaf that hangs and is not answered yet leaves its place empty (`away`).
- **Take**: press and drag, or click and click again. A leaf in her hand follows the mouse; the golden places light up, the rest of the picture steps back. Over a place it snaps in, and letting go beside it counts (1.6 times its size, 2.1 times with a finger).
- **One click, one deed**: with a leaf in her hand a click on a place puts it there at once, wherever she stands. With nothing in her hand: see SYSTEMS.md §2.1.
- **The question** (several leaves could be meant): the row comes up and asks, no window over the picture. The bag answers the same question (`widen`).
- **The card** of a right answer (`label()` in `tell.ts`) is the moment of learning, and nothing covers it:
  - *after the world*: while colour runs or the camera goes it waits, two seconds at most ("I looked at the world");
  - *one at a time, never queued* (`turns.ts`): when words come faster than one can read, the newest may wait 3.2 s; what would come later is only in the notebook, whose golden mark says so. The same when she has gone on before the card came and its thing is not in the picture any more (it would lie over another place). A title or a page over the picture: whoever had not read it gets it once more;
  - *it stands still* (`pins.ts`, `stays`): beside its thing, or, when there is no room, on the nearest free place with a thin red thread to the thing. The picture may pan, a film may begin: the card stays. It gives way only to her, a leaf, a golden place and other paper. Never on the ribbon, the two buttons, notebook and bag, speech, the narrator;
  - *long enough to read it aloud once*: 0.8 s for the eyes, 2.2 English words and 3 Japanese beats in a second, never less than 3 s (山 4.0 s, 大 4.6 s, かに 3 s), half a second more when nobody waits. Only calm seconds count, at the pace of a reader, also when she hurries a film on. The narrator's lines are measured the same way (`tell.ts`, `narrate`): no film gets longer, only the paper stays; The pointer on it holds it (at most 8 s), a click pins it with a needle until the next click;
  - then it flies into the notebook's button, and the notebook opens at this very word (`news.ts`), with a small golden leaf: new. The same for a picture that has flown in, new sounds, the name on the envelope: always the newest thing.
  Proof: `node tools/labels.mjs --cards` (all places of the dry climb), `test/ui-room.test.mjs`.
- The row costs no draw call (HTML), and nothing is laid out while nothing changes (`lay()` runs only when the game says so).

## 2. For scene builders

```ts
game.ui.narrate(str('i1.3'))                    // one line at the lower edge; a new one replaces the old one
game.ui.say(at, { who: 'river', text: 'てがみが いる！', romaji: 'tegami ga iru!', onBeat: (n) => ring(n) })   // await said.done
game.ui.goal('Put the leaf on the mountain.', { of: 3, done: 1 })     // the ribbon, first line. Scenes: g.goal, goals.ts
game.ui.nudge({ text, draw: 'drag' })                         // its second line: walk keys click drag hold book hint; null takes it away. Scenes: g.nudge, g.show
game.ui.hover({ at, label: 'An old bell', action: 'Ring', signs: [game.lookup('山')] })
game.ui.label({ at, kanji: '山', kana: 'やま', meaning: 'mountain' })
await game.ui.chooseLeaf({ leaves, at, current, purpose: 'hang' })        // { leaf } | { takeBack } | null
await game.ui.choose({ at, text: 'She holds out a cup.', options: [{ id: 'a', text: 'Take it' }] })
await game.ui.spell({ signs, marks: ['rain'], max: 5, leaves, rings, start, bare, changed, control })
game.ui.strip({ id, parts, tray, slot, tile })                // the sentence of a stele; parts[].turn 0..1 turns a plate, 0.5 = it hangs half way
game.ui.readCard({ at, base: '手紙', kana: 'てがみ', romaji: 'tegami', meaning: 'letter', giver: 'from the fox' })   // one word of the page
game.ui.caption('…')  /  caption(['first', 'second'])  /  caption(null)          // a line that stays; two texts fade into each other
bus.emit('picture', { id: 'nagi' })                           // keeps a small print of the picture on screen for the notebook (ids: game.pictures())
```

- Anchors are a point `[x, y, z]` or `{ pos: Vector3, lift }`; pins follow them once per frame without reading layout.
- **One rule says where paper lies** (`src/ui/room.ts`, for all places, nobody has to do anything): never on her, a face, a sign, a tag or other paper. A label likes to lie below its
  thing, else beside it, above it last; a bubble above the speaker; the narrator and a hint low in the middle, else further to the side, else at the upper edge; a photograph at the left edge.
  From where it likes to lie it slides until it is free, and the cheapest spot wins; where nothing is free, the one that hides least. What is in the way comes from `src/game/onscreen.ts`: every
  `ink.signs`, every leaf, every `sign({ drawn: false })`, she, the heads of the others. (Signs that are only modelled: give them a `sign({ drawn: false })`.) A word that stands there
  already is not written a second time on the label. Proof: `node tools/labels.mjs a1d` (points at everything), `--play` (watches all paper while the place is played).
- She can point at (or tap) every word somebody says, and every sign that stands somewhere, and sees what she knows about it: the meaning, or her own pencil note. Where there is nothing to say yet, no paper comes (a slip with dots and no word: “useless”, a tester).
- When she walks with the keys, the slip next to a thing also shows the key that uses it (E).
- **The page of a place says everything that stands there**: its own words with a stamp, and under them, in pencil, up to eight signs from earlier places that she has met here again (`book.ts`, place()), in the rows that are free, never a page more. For whoever opens the game again after three days, and because a beginner looked for つき in II-1 and found nothing: it stood in I-2.
- A known word in the notebook shows its little brush picture (`src/game/doodles.ts`), what it is made of and what it has made with others (人 + 木 = 休, only signs she knows).
- The marks hide by themselves while an input lock named `cutscene`, `scene`, `ink`, `write` or `title` is held.
- `settings.get()` (`src/ui/settings.ts`) can be read by everybody: `help`, `brush`, `furigana`, `english`, `picture`; `settings.calm` = less movement (her choice or the computer's). Event `settings` when something changed.
- `gift()` (`src/ui/gift.ts`) is what the giver filled in; plain data, no DOM.
- Writing by hand: `BrushPad`, `drawNote(ctx, strokes, x, y, width)` in `pad.ts`. The page of the letter flat on the page: `LetterPage` in `letter.ts`.
- Paper, brush and signs for your own DOM: `el('div', 'paper m', el('i', 'shade'))`, sizes `t s m l v`; `inkGlyph('山', px)`, `InkWriter` (writes itself), `verticalForm()` classes `v-bar v-corner v-small` for upright lines.
- **Bots** press real buttons. `data-k`: `leaf:<id>` `back` `close` `say` `book` `bag` `menu` `mute` `option:<id>` `slot:<n>` `tile:<id>` `spell:<sign>` `spell:go` `word:<id>` `sign:<text>`.

## 3. Keys and touch

Everything works by click alone, touch alone and keyboard alone. Arrows walk through whatever is open, Enter takes it, Esc closes it, Backspace takes a leaf back.
B or J opens the notebook, H calls the fox (so does a click on it, or on her bag while it rides there), Esc the rest page. In the spelling board romaji picks the sounds (`ku-da-sa-i`), 1 to 9 the leaves.
`onKeys()` in `desk.ts` is a stack: the thing opened last hears a key first.

## 4. The giver's page

A page for the person who gives the game: her name (with our guesses how it is written in katakana, correctable), her hair and coat, his name, a note typed or written by hand,
the drink in line 11, the whole letter behind a spoiler door, and her own copy of the file.
**Ways in** (none of them is visible anywhere in the game): `#giver` at the end of the address; the word `giver` typed on the cover; a finger held on the red seal of the cover for four seconds.
A door comes first and asks the wrong person to turn back; its first button is "Turn back". In her own copy only `#giver` is left.

The copy is the same single file with the settings inside `<script id="gift" type="application/json">`. In a preview or a sandbox the browser gives out no files; the page then says what to do.
Every copy carries an `id` and keeps its climb in a drawer of its own (`kotonoha.her.<id>`, `src/core/store.ts`): whatever he has tried in the same browser, her present begins with the envelope.
What he types is also kept in this browser (`localStorage` `kotonoha.gift`). Tests: `#name=テレザ&hair=%23d2a75c&coat=…&from=…&note=…`.

## 4b. A newer copy, and the climb she has begun (`src/ui/old.ts`, `src/game/old.ts`, `store.others()`)

She opens the new copy, and the cover asks: "You have been here before. Go on from …, or open the envelope again", with the name, the day and the place of the climb it has found.
Nothing is taken over by itself, no old climb is ever deleted: the old copy keeps its own, and what was in the new copy is put aside (`<drawer>.was`) and lies on the page "I have climbed before".
More than one climb in the browser (the giver plays, too): the cover leads to that page, the newest first. The giver's page asks "Has she begun already?": *No* = the cover of this copy never asks (it is a present);
*Yes* = it asks in any case; not answered = it asks when it finds something. The page is also in the rest page (≡) of the cover, and in the settings.

| Where the old copy was opened | What happens (measured 24 December 2026 with files from the disk) |
|---|---|
| Chrome 159, WebKitGTK | All files on the disk share one cupboard, whatever their name and folder. The new copy finds the climb wherever it lies. (Edge is built like Chrome; Safari on a Mac: not tried.) |
| Firefox 162 | One cupboard for every path. The new file finds the climb only when it lies in the place of the old one, under its name. (Under WebDriver Firefox behaves like Chrome, because geckodriver switches the rule off: measure with `--screenshot`.) |
| Another browser, another computer, a private window | Nothing can be found. The long word from the settings of the old copy, pasted into the page; a newer copy also gives a small file (`kotonoha-climb.txt`, with the small prints), which can be dropped on the page. |

A save from before 24 December says neither whose it is nor when it was played; then the slip says when its copy was made (that is in the name of the drawer), and the name as soon as she has written it on the envelope (III-4).
Proof: `node tools/oldclimb.mjs old.html new.html --out dir --saves dir`: copies from both giver's pages, three climbs, every flag compared.

## 5. Fonts

`python3 tools/fonts.py` reads all strings (`src/game`, `src/ui`, `src/lang`, `src/scenes`, docs with word lists), cuts the three fonts down to them and writes `assets/fonts/*.woff2` (budget 450 KB, now about 322 KB).
Czech, Polish and other Central European letters that Klee lacks are composed there from their parts, so that every name can be typed. `test/ui-fonts.test.mjs` fails when a text needs a letter that is missing: run the script again.
Both families are under the SIL Open Font License (`assets/fonts/OFL.txt`).

## 6. Looking at it without the game

`src/ui/demo/lab.ts` shows every screen over a still picture:

```
tools/slot.sh node tools/uishot.mjs fan --bg /abs/picture.png --out /tmp/fan.png [--w 390 --h 844 --dpr 2 --touch --night --still --hash "tab=words&full=1"]
```
Pages: `materials talk talk2 nudges act end fan bag many kinds marks spell spell2 slips read plate choose strip menu settings letterset save credits postcard cover book giver letter`.
`full=1` = somebody who knows everything, `empty` = no sounds yet, `climb=new|going|done` for the cover, `tab=` for the notebook.

`tools/slot.sh node tools/uicheck.mjs` measures instead of looking: every page at nine sizes of window (nothing to press under 44 px, no text under 16 px, nothing cut off;
phones are noted but don't fail), then a run by keyboard alone, one by touch alone, one with less movement, and the giver's copy (the very same file, only with the gift inside).

## 7. What it costs

Closed pages do not exist: they are built when opened and thrown away when closed. Per frame there is one loop over the pins (Typed OM, writes only when something moved by a quarter pixel) and one look at the input locks.
Signs are painted once and cached; a page full of them dries in portions of 7 ms (`later.ts`). Animations use only `transform` and `opacity`. Time comes from `app.script`, so tests can stop it.

## Words that are not in STORY.md
Compiled into `src/game/strings.data.ts` by `node tools/strings.mjs`, like everything else. Same voice.
```strings
book.title | Notebook
hud.bag | Your bag
hud.out | Step back
hud.fox | Ask the fox
hud.menu | A short rest
fan.back | Take it back
fan.none | The bag is empty. The wind did a good job.
fan.more | More
fan.less | Back
spell.go | Ask the water
spell.undo | Take the last one back
spell.rain | Two drops of rain
spell.bubble | One bubble
say.next | Go on
close | Close
set.yes | Yes
set.no | No
set.mute | No sound at all
set.picture | Picture quality
set.picture.auto | The computer decides
set.picture.light | Fast
set.picture.fine | Fine
set.picture.full | Finest
set.full | Full screen
set.credits | Who made this
set.letter | The letter
set.letter.about | How you would like to read it.
set.furi | The small signs beside the big ones
set.furi.touch | When you touch a word
set.furi.all | Always
set.english | What a line says, in English
set.english.line | After every line
set.english.tap | When you ask
set.todo | What to do
set.todo.always | Always
set.todo.pause | On the pause page
td.how | How this works
nud.stuck.touch | Stuck? Touch the fox.
nud.stuck.here | Stuck? Click here.
hint.tag | The {thing} still needs its leaf. Look at the sign, then at the thing.
hint.ring | The golden place is still empty: {thing}. Try a leaf, any leaf.
hint.leaf | There is a leaf: {thing}. Click it.
hint.stone | Stand on the {thing} and look.
save.title | Take your climb with you
save.about | Everything you know, in one small file. It fits into any pocket and into any newer copy of this game.
save.file | Keep it as a file
save.kept | Kept: kotonoha-climb.txt. Look in your downloads.
save.nofile | This page may not hand out files. The long word does the same.
save.word | Or as one long word
save.copy | Copy it
save.copied | Copied. Keep it somewhere dry.
save.bring | Another climb
save.bring.about | You have begun in an older copy of this game, or on another computer? Bring that climb here. The one you are on is kept.
save.bring.go | Bring it here
save.ok | Welcome back. The snow kept your place.
save.no | This is not a climb from this mountain.
old.title | I have climbed before
old.here | The mountain remembers. Which one is you?
old.none | Nobody has climbed in this browser yet. Then your climb is still at home, in the old game. Three steps:
old.fox | Firefox keeps a cupboard for every file. Give this file the name and the folder of the old one, and your climb is here by itself. Or in three steps:
old.found | There it is.
old.go | Go on from here
old.words | {n} words in the notebook
old.when | last opened {day}
old.made | in the copy made {day}
old.plain | in the game without a name
old.before | You have been here before.
old.from | Go on from “{place}”
old.mine | Go on with my climb
old.open | Open the envelope again
old.top | To the top, and home again
old.aside | You left this one here when you took the other.
old.else | That was somebody else
old.way | My climb is somewhere else
old.step.1 | Open the old game, in the browser where you played it.
old.step.2 | In there: A short rest, Settings, Take your climb with you. Copy the long word. A newer copy can also keep it as a file.
old.step.3 | Come back and paste it here. Or drop the file anywhere on this page.
old.paste | The long word goes here
old.file | Choose the file
post.title | A postcard from this computer
post.about | One line about how smoothly the mountain runs here.
post.copy | Copy it
post.copied | Copied.
cover.places | Places you know
cover.sound | Better with sound. It works without.
cover.home.en | Welcome home.
book.quiet | Nobody has said it out loud yet.
card.alone | alone
card.company | with others
card.things | for things
card.money | as money
book.alone | Alone:
book.company | With others:
book.both | Alone and with others:
book.things | For things:
book.money | As money:
book.kun | kun'yomi, the Japanese word
book.on | on'yomi, the sound that came from China
book.same | {sign}, the {what}, says *{sound}*, too. Same sound, different sign.
book.same2 | {sign}, the {what}, and {sign2}, the {what2}, say *{sound}*, too. Same sound, different signs.
book.count | Numbers count with the sound from China: *ichi, ni, san*.
book.count4 | Numbers count with the sound from China: *ichi, ni, san*. But four is *yon*: *shi* sounds like an unlucky word.
book.rule | Alone, a sign says its Japanese word. With other signs, it says the sound that came from China. Mostly. Numbers often do it the other way round. Where you read ou or oo, say one long o.
book.met | You have met it here:
book.new | new
book.write | See it written
book.next | Next page
book.prev | Previous page
book.back | All the words
book.close | Close the notebook
gp.gate | This page is for the person who gives the game. If somebody gave it to you, please turn back. It spoils the best part.
gp.gate.yes | Come in
gp.gate.no | Turn back
gp.name.none | Without a name, the envelope says “To you”.
gp.from.none | Without a name, the letter ends with “from someone who loves you”.
gp.drink | What the letter invites her to drink
gp.undo | One stroke back
gp.clear | A clean sheet
gp.how | How to give it
gp.begun | Has she begun already?
gp.begun.no | No, this is her present
gp.begun.yes | Yes, in an older copy
gp.newer | She opens it in the browser where she has played, and the first picture finds her climb. In Firefox it must lie in the place of the old file, under the old name.
gp.again | If you try it first, make a fresh one for her after that. Every new copy begins with the closed envelope.
gp.web | This page lies inside another page and cannot save a file. Download the game and open it on your computer. On the first picture, type the word giver, and you are here again.
```
