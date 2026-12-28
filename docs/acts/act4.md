# ACT IV: THE SUMMIT, and the ending

Owner: puzzle designer of Act IV. Built on VISION v2.1, STORY v1.4, LANGUAGE v2, ART-DECISION, GATE. **Spoilers for everything.**
Words of the story are STORY.md's (I quote string ids). Japanese is LANGUAGE.md's and `src/lang`'s. This file owns: places, mechanics, states, staging.
Coordinates and cameras are also in [`act4/layout.json`](act4/layout.json): import them, don't retype. Drawn from the same numbers, to check that everything is in the picture: `act4/iv1.png`, `iv2.png`, `iv34.png`.
Play times are design estimates, nobody has played this yet. State counts are real: they come from the models in §10, which I ran over every reachable state.

---

## 0. The act on one page

**What the act is.** In Acts I to III she learned to read. Here reading turns into power, power into kindness, and then she reads the one thing that is hers.

| Scene | Fantasy in one line | The picture people remember | What sentences do | Min |
|---|---|---|---|---|
| **IV-1** Four Kinds of Weather | You hold the year in your hands and hang it on trees. | One garden, four seasons at once, on gold leaf, and a persimmon the size of a cart sliding from autumn over ice into spring. | The world changes, **the stone writes it down**. | 10-13 |
| **IV-2** Careful What You Write | What the stone says is true, so you change what it says. | A mountain rising into the night with the moon inside it, and one red dot on top. | She changes the stone, **the world obeys**. | 14-17 |
| **IV-3** Three People Not Speaking | You are the only one who can read all three, so you deliver what they never said. | One plank, the word はし, lying across two stones: a bridge and a pair of chopsticks. | Three scripts, **one word**. | 11-13 |
| **IV-4** *(title appears late)* A Letter | You read it yourself. | Leaves of light hang in the dark. One brush stroke goes up between them, and they were a tree all along. | She reads, and **what she reads comes true**. | 9-12 |

**The arc of one mechanic.** Mirror (IV-1) → lever (IV-2) → bridge (IV-3) → letter (IV-4). Every scene uses the sentence the other way round from the one before.

**Little is new, much is joined.** New to learn: 春 夏 秋 冬 今 氷 低い (IV-1, IV-2), 葉 言葉 言います (IV-3). Everything else is an old friend in a new job.

### What I changed against the vision, and why
1. **Seasons hang on trees.** 木 + 春 = 椿, 木 + 夏 = 榎, 木 + 秋 = 楸, 木 + 冬 = 柊: camellia, hackberry, catalpa, holly. Four real characters, a fact people in Japan enjoy too. She has been able to join things to 木 since I-3. *Tree + winter = holly* is our Christmas present to ourselves.
2. **Two seasons at the same time.** A tree gives its season to its own quarter of the garden. So "plant in spring, stands in autumn" becomes a chain through space as well as time.
3. **高い is only high for a mountain.** On everything else it drops a price tag. The mistake is a running joke, and it is true Japanese.
4. **You are only small because it says so.** An empty recess frees a thing: it goes back to what it is by itself. That one rule carries the best moment of IV-2.
5. **The steles end up saying line 2 of the Letter**: 山は 高い。川は 大きい。 She makes both sentences true with her own hands, and an hour later reads them in his: *But you came.*
6. **ある and いる are the two sides of one little plate.** She turns it once in IV-1 and a stone opens its eyes. At the very end she turns it once more.

### Rules shared by all stones in this act (tell the player nothing, show it in IV-2's first minute)
| | Rule |
|---|---|
| S1 | Some words are cut into the stone, some are **tiles** in a recess. Three shapes: *thing* = round (山), *how* = long (大きい), *where* = square (上). A recess takes only its own shape. So **every finished sentence is grammatical**. |
| S2 | Click a tile in a stone: it comes out and lies in her tray. Click an empty recess: the fitting tiles rise under it, click one; if only one fits, that one click places it. Dropping a tile on a full recess swaps the two. So between two words a thing always takes one breath as itself (S4). |
| S3 | A finished sentence is **true at once, everywhere in the place**. 0.35 s after the *tok* the world starts to move. Every change can be interrupted by the next one; it always continues from where it is. |
| S4 | A stone with an empty recess says nothing. **The thing goes back to what it is by itself.** |
| S5 | One stone speaks of one property of one thing, and no other stone does. **So two stones can never contradict each other.** |
| S6 | Whatever she changed she can change back **from the spot where she stands**. Together with S4 this means: no dead ends. Proved by trying every reachable state (§10). |
| S7 | ある / いる is one plate on a pin. Click it: it turns over. Front ある, back いる. It never goes into the tray. |
| S8 | *Reset for the nervous:* gone since 28 December. A wind bell in IV-2 took every word home; every move can be undone where she stands and the fox knows the way from every state, and what the bell did to a player was to take five minutes of work from her. The rule stays in the model (old saves, tests). |

**The strip.** When she stands within 2.2 times her own height of a stone (or has clicked it), its sentence unrolls along the lower edge of the screen: horizontal, words apart by a thin space, 64 px signs at 1080p, tray underneath. The stone itself carries the same text cut vertically (looks right, need not be read from afar). Reason: big targets, no camera move, and **the thing that changes stays in the picture**. Walking away rolls it up. It never locks walking. Known words show sound and meaning on hover, as everywhere.

**The fox** (STORY §2): it is the hint system, it denies it, it cannot be touched, it is white with an inky tail tip, and in this act it walks beside her. Hints always come as look → sit → do (`hint.look*`, `hint.sit*`, `hint.do*`), after 45 s without progress or when she sits down.

**The brush** is offered with each new sign, as everywhere. Nothing in this act *requires* writing. The one time she writes because she wants to is the answer at the very end (§4.8).

**The courier** is in full colour from III-4 on. In IV-1 she walks as a coloured figure into a white garden: the reverse of every scene before.

Coordinates: metres, x to the right, z towards the viewer, y up, origin in the middle, she is 1 m tall. She walks 2.3 m/s. Shots are in the format of `src/core/camera.ts`.

---

## 1. IV-1 · Four Kinds of Weather (`a4.seasons`, spine)

**Fantasy:** You hold the year in your hands and hang it on trees.
**The picture:** gold leaf sky, one garden, four seasons side by side, a giant orange persimmon on blue ice between them.
**In one breath:** The garden at the gate of the summit has forgotten what time of year it is. A folding screen with four empty panels bars the way on. Give the garden all four seasons at once and the screen opens.

### 1.1 Layout
```
 z\x -20       -10         0        10        20
 -15 |                                         |     G  gate in the wall, she enters here
 -13 |                [4 panels]               |     e  gate stone (echo of the Letter)
 -11 |  ===========================V=======    |     g  sleeping gardener, h his stone 石が ある
  -9 |                                         |     R  the stone that writes (今は 冬です)
  -7 |      t                  N               |     S E W N  the four season trees
  -5 |####T#########################           |     ~  pond, w its tag 水, i islet with the old plum
  -3 |    b                                    |     B  raised bed, x seed box, l its board
  -1 |            ~~~~~~~~~~~            ppp   |     p  poles with bindweed
   1 |         ~~~~~~~~~~~~~~~~~     x B       |     b  bear, T tunnel mouth, t tunnel end
   3 |         ~~~~~~~i~~~~~~~~~         l     |     #  rock wall, 2.6 m
   5 |      W  ~~~~~~~~~~~~~~~~~               |     =  cliff, another 3.8 m, V trellis with dry vines
   7 |           ~~~~~~~~~~~~~     E           |     [4 panels]  folding screen, 9.6 x 3.8 m
   9 |                   w                     |
  11 |           g           S                 |
  13 |             h  e          RRRRRRR       |
  15 |                   G                     |
```
| Thing | x, z (y) | Notes |
|---|---|---|
| Gate / spawn | -1, 14.2 | she walks in from the front edge |
| Gate stone `e` | -4.4, 13.2 | mossy, in the page's handwriting: **言葉は 小さい 葉。一つ、また 一つ。** Readable, never commented. Not a puzzle |
| Gardener `g`, his stone `h` | -9, 11.4 and -7.2, 12.4 | round stone, 0.9 m, a broom lies in front of it. Stone: 石が ［ある］。 (plate, S7) |
| Stone that writes `R` | 10, 12.6 | 7.4 m wide, 1.2 m high, polished, empty. Text appears stroke by stroke |
| Season trees | S 3, 11 · E 8.6, 6.2 · W -14.5, 4.5 · N 4.5, -8 (2.6) | all alike: 2.2 m, bare, straw rope round the trunk, a hanging plate cut in two halves: left half 木, right half **empty** |
| Pond, its tag `w` | ellipse -3, 3.2, radii 9 x 5.4; tag -0.6, 9.4 | islet -4, 3.6, radius 1.7, old plum 3.2 m |
| Bed `B` | 12.5, 0.5 (1.4) | ring of stones on a mound; a smooth slope runs down west to the pond edge at 6.4, 2.6. Seed box 10.9, 1.7. Board `l` 15.6, 3.4. Poles 15.7, -1.6 |
| Bear | -15.6, -3.9 | lies in the mouth of a tunnel, 1.6 m wide. The tunnel comes out at -14, -7 (2.6) |
| Ledge | z -5.4..-10.4, y 2.6 | reached only through the tunnel |
| Trellis, screen | 9, -10.3 and 1, -12.6 (6.4) | screen: four panels, right to left 春 夏 秋 冬 (the way Japanese screens are read) |

![IV-1](act4/iv1.png)

**What the camera sees.** One fixed picture with everything in it: `main: { look: [-0.4, 3, 0], yaw: 0, pitch: 22, fov: 28, frame: [41, 23] }`. From the first second the white four-panel screen stands at the top, the brightest spot: **four empty panels are the goal, and they count for her.** Short glides to `pond`, `bed`, `tunnel`, `ledge` (layout.json) while something happens there, `all` (47 m) for the last picture. *Must hold:* no tree in front of the ice writing; all four plates and the four panels visible in `main`.
**Paths:** gate → south bank ↔ east bank (always open, around the right end of the pond). West bank only over ice. Ledge only through the tunnel. Screen only up the vines.

**The four quarters** (each a zone of its own, borders along the shore line and the rock wall): **S** south bank + pond + islet · **E** east bank · **W** west bank + tunnel · **N** ledge, cliff, screen.

**Colour script**
| State | Light and colour |
|---|---|
| nothing hung | paper, ink lines, soft grey wash. She is the only coloured thing |
| 春 | morning. Milk-white sky wiped with pink at the bottom, young green, petals drift |
| 夏 | noon. Ultramarine, white cloud towers, deep green, short black shadows |
| 秋 | late afternoon from the left. Vermilion, ochre, violet shadows, long light |
| 冬 | blue dusk. Indigo, snow, one red: the berries of the holly |
| two or three | each quarter keeps its own light. Along every border lies a low band of **gold mist**, as on old painted screens. It hides the seam and it is the right quotation. The sky belongs to the quarter she stands in (2 s cross-fade) |
| all four | the sky turns to **gold leaf**, cloud bands between the quarters |

### 1.2 Words
| Word | State | Evidence that makes it solvable |
|---|---|---|
| 冬 春 夏 秋 | new, a set of four | (a) hang it and it is there; (b) each is confirmed by the other three: after two she knows the set; (c) known parts: 日 sun under 春, 火 fire in 秋, two drops of ice under 冬; (d) the screen paints a picture per word |
| 今, です, は | 今 new | the stone R: 今は ［冬］です。 Four versions of the same sentence, one word changes |
| ある / いる | ある new, いる known (chickens; てがみが いる) | plate on the gardener's stone: ある, he is a stone; いる, he looks at her. Then ある again on the seed box and on R |
| 中 | known as a cup size, here *inside* | seed box: 中に たねが ある。 She opens it: one seed inside |
| なる | new | the pond writes it in its own ice: 水が 氷に なる。 And back: 氷が 水に なる。 Board at the bed: たねが 木に なる。 Three times, each while it happens |
| 氷 | new, **she makes it** | the pond's tag says 水 (I-2). A snow crystal settles on the tag. One mark more, and water is ice (true: `history`) |
| 高い | sign new on the spine | board, when the young tree stands: 木は 高い。 |
| も | seen, not taught | R with several seasons: 春も 冬も ある。 |
| 葉 | first meeting, taught in IV-3 | the gardener in autumn: 葉。葉。葉。, one for each leaf that lands on his clean path. 葉 is also on the gate stone, twice |
| 椿 榎 楸 柊 | bonus, never asked | the plates fuse by themselves when she hangs a season |
| used | 木 水 日 火 石 雪 花 人 休 | |

### 1.3 Objects and states
**Season trees.** `tree[S|E|W|N] ∈ {–, 春, 夏, 秋, 冬}`. Each season leaf exists once.
*Which season has a quarter?* Its own tree's; if that one is bare, that of the **nearest dressed tree**: S looks to E, W, N · E to S, N, W · W to S, N, E · N to E, S, W. (These are the true distances.) One dressed tree = the whole garden: that is the on-ramp. Two = the garden splits: that is the puzzle.

*Hang* (click tree, choose leaf; the old leaf returns to the bag): 0.0 leaf flies to the plate, *clack* · 0.25 the halves slide together, 木 + 冬 → 柊 · 0.5 the crown grows in 0.8 s (柊 spiky, white flowers, and the red berries of the Christmas holly: in Japan both go by the name ひいらぎ · 椿 glossy, red flowers · 榎 a wide roof of green shade · 楸 yellow and red) · 0.6 a front runs out from the trunk at 14 m/s with a bleeding ink edge and turns every quarter that changes · 1.2 R wipes itself and writes, and the same line shows as a caption for 3 s.
*Take* (click a dressed tree with nothing chosen): the same backwards, neighbours' seasons flow in.

**R writes:** nothing hung: 今は ＿です。 · one season everywhere: 今は 冬です。 · more: in the order of the year, 春も 冬も ある。 · all: **春も 夏も 秋も 冬も ある。**

| Object (quarter) | bare | 春 | 夏 | 秋 | 冬 |
|---|---|---|---|---|---|
| **Pond** (S). Its tag 水 stands on the south shore at 0, 9.2 | white paper, she stops at the edge | open water, petals | lotus leaves. She may step on one: it holds one second, then sinks. She sits in the shallows, a leaf on her hat | leaves cover it like a carpet. Looks solid. It is not | black water with a skin on it, *almost* ice, until she puts the crystal on the tag: 水 → 氷. From then on every winter: **ice, she can walk and slide.** The cracks write 水が 氷に なる。 across its front half (first sign at -9.5, 5.7, one every 2.05 m, 1.5 m wide, drawn 1.6 times longer in depth so that they look right from the camera) |
| **Plum** (S, islet) | bare | in full white flower | green | yellow | snow, and **one** pink blossom: the leaf 春 |
| **Bed** (E), empty | paper | earth soft, steam rises | cracked, dusty | leaves blow over it | frozen, *tok tok* |
| **Bed**, planted | – | a sprout with two seed leaves; the third leaf is **夏** | a young tree, 4 m; all green, and at the very top **one red leaf: 秋** | the tree stands, bent to the ground by **one persimmon, 1.6 m across** | bare, a cap of snow, one tiny last fruit left for the birds |
| **Bindweed** on the poles (E) | dry | shoots, 0.5 m | climbs up in 1.5 s, blue flowers open one by one | yellow | bare |
| **Bear** (W) | an outline | awake, thin, an empty bowl between his paws. グーグー (his belly) | on his back across the tunnel, fanning himself with a paw | round as a ball, stuck in the tunnel, chestnut shells everywhere | asleep in the tunnel. グーグー (he snores) |
| **Vines** (N) | dry | shoots, 1 m | **up to the top, blue flowers like steps** | hold for 1.5 m, then she comes down in a heap of leaves | bare and icy, she slides off |
| **Gardener** (S) | – | sweeps petals: 花。 | sits in the shade: 休。 | sweeps and sweeps: 葉。葉。葉。 | sweeps snow: 雪。 |
| **Screen** | white | panel 1 painted | panel 2 | panel 3 | panel 4. A panel is painted while its season is somewhere in the garden; when it goes, a pale ghost of the picture stays |

*グーグー is what Japanese writes for a snore and for an empty stomach. Same word in winter and in spring. She will notice.*

**Persistent flags:** `awake` (plate), `mark` (the crystal), `got冬 got春 got夏 got秋`, `seed ∈ {box, planted}`, `fruit ∈ {tree, atBear, eaten}`, `open` (screen). `fruit = eaten` moves the bear to the bank at -12.6, 0.8 for good; the tunnel is free in every season.

### 1.4 Flow, step by step

> **As built since 28 December (a real player had got lost).** The garden begins as one picture: one stone, one word, the fox on it (shot `plate`); everything else is hardly drawn (`uMeant` in a4s1.season.ts) and carries no writing. The leaf comes four seconds after her click. Then one tree and one leaf (shot `first`, a place that waits for a leaf in the empty half). With the first season everything is there. One line of the strip for every deed (17, docs/GOALS.md); an empty half shows the golden place only on the tree whose season is asked for now (`Play.hungry`). She runs (src/game/legs.ts), the persimmon rolls while she walks.
| # | She | Then | Shot, sound |
|---|---|---|---|
| 0 | comes in. `s41.arrive`. White garden. The fox walks past the gate stone to `h`, turns three times and sits down **on the plate** (`acc.4`). Its weight tips the plate: half of いる shows | – | `main`; one flute note, wind |
| 1 | clicks the plate | ある → いる. The stone opens its eyes (`s42.iru`: *One small word, and it is looking at you.*), shakes off paper snow, 人。, picks up the broom, wants to sweep, looks round: nothing to sweep. Looks at the bare trees. Digs in his moss, gives her the leaf **冬** and shrugs | stone rubs on stone, three soft wood blocks |
| | *turns it back* | he stops in mid-sweep, a stone with a broom. Turn again: he goes on as if nothing had happened | |
| 2 | hangs 冬 on S (the first tree on the path) | **First flood of the scene: white to winter.** Snow, indigo, red berries. Panel 4 paints. The pond is black and nearly still. One big snow crystal sails down and settles on the corner of its tag, 水, and glitters there | `all` 2 s, back to `main` |
| 2a | clicks the crystal (or drags it on to 水) | it sticks. **水 → 氷.** The pond freezes from the tag outwards, *crrrack*, and writes 水が 氷に なる。 into itself | ice sings, one long falling note |
| 3 | walks over the ice, takes 春 from the plum | the blossom stays | ice hums under each step |
| 4 | walks back; the next tree is E. Hangs 春 there (S keeps 冬) | **Second wow: spring in the east, winter everywhere else, gold mist between.** The bed steams, the soil is soft | `bed` |
| | *or* takes 冬 off S and hangs 春 there | everything is spring, the ice breaks up, the bear wakes across the water. Nothing is lost | `all` |
| 5 | clicks the box: on its front 中に たねが ある。, inside one seed. Clicks the bed | seed in, sprout out within 2 s. The gardener kneels down to look. Third leaf: 夏 | |
| | *sows in another season* (the box opens at any time) | 夏: the seed bounces off, *tok*. 秋: a gust takes it back into the box. 冬: he knocks on the ice-hard earth and shakes his head. On the box lid is painted **春**: that is when you sow | |
| 6 | takes 夏, hangs it on E | the sprout shoots up. Bindweed races up the poles (she sees what summer does to climbers). Board: たねが 木に なる。, then 木は 高い。 One red leaf at the top | cicadas |
| 7 | clicks the red leaf | she climbs, takes 秋 | |
| 8 | hangs 秋 on E | everything there turns. The fruit swells, *pop*, the branch bows down | |
| 9 | clicks the persimmon | the gardener snips the stem, チョキン. It rolls down the slope: | camera follows it |
| 9a | S is 冬 | over the edge, onto the ice, through the gold mist from autumn into winter, a long shining line behind it, past the islet, onto the west bank, stops at the bear's nose. He sleeps on and smiles. `fruit = atBear` | low rolling drum, ice sings |
| 9b | S is anything else | *plop*. It bobs like an apple, sinks, and four seconds later a new one swells on the tree | |
| 10 | walks over the ice to the west bank, hangs 春 on W | he wakes, hungry, finds breakfast at his nose, looks at her, looks at it, rolls it out into the sun. `fruit = eaten`. **Three seasons at once** | |
| | W is 夏 or 秋 instead | 夏: he pushes it away with one toe, too hot. 秋: he pats his belly, full. It stays where it is | |
| 11 | walks through the tunnel to the ledge, hangs 夏 on N | see wow. The vines run up, flower by flower | |
| 12 | climbs; the screen folds open | if a season is missing its panel is still white, and from up here she sees which quarter could have it | next scene |

**Solution (shortest, 18 actions):** plate · 冬 on S · crystal on 水 · islet · 春 · back · 春 on E · sow · 夏 · 夏 on E · 秋 · 秋 on E · persimmon · west bank · 春 (from the bag) on W · ledge · 夏 on N · up. End state S 冬, E 秋, W 春, N 夏. The other end state (E and W swapped after breakfast) works too.
**No dead ends:** all 1,109 reachable states were tried (§10); the exit can be reached from every one. The ice can never melt behind her, because 冬 can only hang where she can walk to without ice.

### 1.5 What she thinks, and what the game does then
- *"A stone called 石が something. The fox sits on the something."* Click. Eyes. **Laugh, and the most important lesson of the act.**
- *"冬. Never seen it. It fits next to 木."* → winter. *"So it means snow. Or cold."* Good, let her write it down. After 春 she corrects it herself: the set is the clue.
- *"Winter. Then why is there no ice?"* The only thing on the shore that glitters is the crystal on the tag. In I-2 and I-3 she has put signs together; one small mark is the smallest join there is.
- *"Water. No bridge."* (S in another season) She steps on lotus or leaves and gets wet, once each, 2.5 s, funny. The third thing she tries is ice.
- *"I have spring. I'll swap it on the first tree."* → all spring, ice gone. She sees the bear wake, the bowl, the panel. She learns seasons are for the whole garden. *"But I need the ice …"* and there stands a second tree with an empty half. **Aha: two at once.** On the shorter route she meets the same thing by accident at E. Both are fine.
- *"The persimmon fell into the pond."* It bobs up, looks at her, sinks. *"If that were ice …"*
- *"He's asleep."* She has seen him awake in spring, or she knows it from every picture book. If not: snore, belly, same word.
- *"I need the vines."* She saw bindweed on the poles do it in step 6. Same leaves, same blue.
- Bored? The longest walk is the crossing with 春 in step 10, 27 m: 12 s at her 2.3 m/s, so **on ice she slides at 1.7 times her speed**, and it is 9. Every tree gives a new picture of the whole garden. The fox has an opinion on each: 春 a petal on its nose, it squints, it sneezes · 夏 lies flat, limp like wet paper · 秋 jumps into the leaf pile, only an inky tail tip looks out · 冬 stiff and delighted, slides on its belly, and in the snow you see only the tail tip.

### 1.6 Hints (first match wins; look → sit → do)
| When | look | sit | do |
|---|---|---|---|
| plate still ある | at the plate | on it, it tips | turns it |
| nothing hung | at S's empty half | next to S with 冬 in its teeth | holds it at the gap; one click hangs it |
| 冬 on S, tag still 水 | at the crystal | under the tag | breathes on the crystal, it slides towards 水 |
| ice, no 春 | at the one pink dot | on the ice, slides | runs to the islet and waits under it |
| has 春, seed in box | at the lid with 春 on it | on the bed | walks from the box to E and back |
| planted | at the leaf she needs (夏, then 秋) | under it | shakes the tree, it falls |
| fruit on tree, S not 冬 | at the pond | walks a line from bed to bear | brings 冬 to S |
| fruit at bear, W not 春 | at the bear's shut eye | next to W | holds 春 at W's gap |
| tunnel free, N bare | at the dry vines, then at the poles | next to N | holds 夏 at N's gap |
| at the screen, one panel white | at that panel | – | points one ear at a tree with a double season or a bare one |

### 1.7 The wow, and what sound does
**The fourth season.** She hangs 夏 on N. 0.0 *clack.* 0.6 green runs along the ledge. 1.5 the last panel paints. **1.8 the sky turns to gold leaf from the middle outwards; cloud bands roll in between the quarters.** The camera draws back to `all` in 4 s and holds for 5. R writes 春も 夏も 秋も 冬も ある。 The gardener looks at all four corners of his garden, puts down the broom: 休。
*Sound:* each season is one voice of the same eight bars: 冬 glass bell and one low string, 春 koto, 夏 flute with cicadas, 秋 plucked bass with crickets. While she plays, the quarter she stands in is loud, the others faint. Here all four sound together for the first time, and it turns out they were always one piece.
*Then quiet:* she sits down in front of the open screen, the fox beside her. She lifts a hand. `fox.hand4`, `s41.touch1`, `s41.touch2`. Eight seconds. She can leave at once.

### 1.8 Secrets (each under a minute, none needed)
- **Snowman.** Click the snow heap at -12, 9.8 three times in winter: two balls, two stones, a leaf for a hat (Japanese snowmen have two balls). In other seasons he is a puddle with a hat. Winter comes back, he is back, with a different face. He remembers.
- **Other leaves on 木.** Hang 木: 林, a twin tree pops up. 人: 休, the gardener comes, leans, naps. 花: 椛 (Japan's own sign for red autumn leaves), star-shaped leaves, no season. Anything else slides off.
- **Four real trees.** When all four have been on a plate, the Leafbook gains the page 椿 榎 楸 柊.
- **One foot in summer, one in winter** on a border: one end of the scarf hangs with an icicle, the other flutters.

**If time runs out, cut in this order:** other leaves on 木 · snowman · lotus and carpet gags (she just stops at the shore) · bindweed poles (then the fox shows the vines) · the all-four sky as gold *gradient* instead of leaf. Never cut: two seasons at once, the persimmon, the plate.

---
## 2. IV-2 · Careful What You Write (`a4.steles`)

**Fantasy:** What the stone says is true, so you change what it says.
**The picture:** a mountain rising into the night with the moon inside it, light in every crack, one red dot on top.
**In one breath:** On the plateau at the end of the garden stand old stones, and the world believes them. One says the moon lies on top of the mountain, one says the mountain is low, so a full moon is sitting on a molehill. Put the world right: make the mountain high, give the sun its place, and let the river be big again.

### 2.1 Layout (one place, seen at two sizes)
```
 z\x -20       -10         0        10        20
 -15 |           |                       (sun) |     #  the stone corner, see below
 -13 |~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~|     X  rock needle, 8.5 m, the tile 高い on its tip
 -11 |           |         Y                   |     Y  fir, 6 m, the tile 木 in its snow
  -9 |           |    X                        |     ^  the hill with three humps: 山
  -7 |           |           ^^^^^             |     O  the moon on it; under the moon stone T
  -5 |           |         ^^^^^^^^^           |     M  山は ［低い］。  stands ON the hill
  -3 |           |         ^^^^O^^^^           |     L  ［山］の ［上］に 月が ある。
  -1 |           |          ^^^^^^M            |     W  水は ［　］。  at the tarn
   1 |         ##|#        L                   |     (r: a wind bell, gone)
   3 |        ###|##                ~~~~~      |     |  the river
   5 |           |     r          ~~~~~~~~~    |     ~~ back: edge, sea of clouds
   7 |           |               W  ~~~~~      |
```
The stone corner, ten times larger (one letter = 10 cm, x -11.7 to -7.7, z 1.4 to 3.8). This is where she is 10 cm tall:
```
 1.4 |                       ||                |
 1.8 |       (k)             ||                |     G  she comes in from under a leaf
 2.2 |                       ||        B       |     k  the small stone (Koishi), f  the fox lies here
 2.4 |  f                    ||                |     A  石は ［小さい］。
 2.6 |             A         ||                |     B  人は ［小さい］。
 3.0 |                    c  || C              |     c C  川は ［大きい］。 the same stone on both banks
 3.6 |     G                 ||                |     || the river, here as a thread
```
| Thing | x, z | Notes |
|---|---|---|
| Spawn | -11.2, 3.5 | scale 0.1, 10 cm tall, 0.25 m/s: from stone to stone about 4 s |
| Koishi | -10.9, 1.9 | 40 cm egg with a mop of moss. **Next to her he is a hill with eyes.** As in Act I nobody ever sees him move: whenever she looks again he stands somewhere else, in a new pose |
| A | -10.4, 2.6 | 0.7 m tall. All stones of this corner are knee-high for a grown person, monoliths for her |
| C, twin stones | -9.7, 3.0 and -8.9, 3.0 | like the name posts at both ends of a bridge: **one sentence on two stones**: what she does on one shows on the other |
| B | -8.2, 2.3 | 0.7 m |
| River | along x = -9.3 | the banks can **drift apart**: the west bank with everything on it (k, A, c, x < -9.4) is one group that slides west |
| L, M, W | 0.8, 0.9 · 8.4, -1.9 · 7, 7.4 | man-high stones, 2.4 m |
| T | hilltop 5, -3.5 | a stub of 0.3 m that comes up to 2.8 m when the mountain is high: 山の ［下］に 日が ある。 At its foot a second line: 今は 夜です。 |
| Needle, fir, tarn | -4, -9 · 0.5, -10.6 · 12, 5 (r 4) | |

![IV-2](act4/iv2.png)

**Camera.** `tiny: { look: [-9.72, 0.3, 2.5], pitch: 17, fov: 24, frame: [3.7, 2.08] }`, night haze hides everything beyond 5 m. `main: { look: [1.5, 3.4, -1], pitch: 17, fov: 28, frame: [41, 23] }`, everything in one picture: the stone corner small on the left, needle, fir, **the moon on its molehill in the middle**, tarn on the right. `top` 14 m on the summit, `far` 90 m for the long shot, `giant` 120 m. All yaw 0. Tiny = player scale 0.1 and speed x 0.11, so the engine needs nothing special; while she grows, frame and scale change together and she keeps her size on the screen.
The mountain does not have to move the rest of the world: the summit stays, the plateau with everything on it sinks 32 m and disappears in cloud.

**Colour script.** Night, one light: the moon, wherever it is. Tiny: indigo haze, silver moss, snow crystals **as big as umbrellas** drifting down. Plateau: cream moonlight in a small circle, long blue shadows running outwards from it. Mountain with the moon inside: warm white out of every crack, violet night. Sunrise: vermilion disc, salmon, gold, pale blue, wiped upwards in three pulls like a print. Naming floods as always: each stone's thing takes its pigment at its first change.

### 2.2 Words
| Word | State | Evidence |
|---|---|---|
| 大きい 小さい | known (cups 大 中 小, the frogs' ookii / chiisai) | river sea ↔ thread, she tiny ↔ herself, Koishi |
| 高い | known (Nagi's sail, the board at the bed) | it lies on the highest point there is; mountain: up. **And a price tag on everything else** |
| 低い | new | on a molehill, whose picture is 山; 人 at the side, "a line at the very bottom" (true) |
| 上 中 下 | known (川上 川下, cup size, seed box) | the moon on, in, under |
| ある | known from IV-1 | |
| 夜 → 朝 | known (theatre backdrop) | T's second line changes **by itself** when the sun is up: the world can write on stones too |
| 山 川 石 人 水 木 月 日 | known | |

### 2.3 The model
**Tiles:** how-words 小さい, 小さい, 大きい, 低い, 高い · where-words 上, 中, 下 · thing-words 山 (in L), 木. Everything else on the stones is cut in.

**How-words: what each sentence does.** Empty recess = the thing as it is by itself (S4).
| | empty | 小さい | 大きい | 低い | 高い |
|---|---|---|---|---|---|
| **A 石は** (Koishi) | 40 cm | 40 cm. True anyway. He sighs | **a giant, 8 m** | flat as a pancake with two eyes, 10 cm | a price tag in his moss. He has never been so proud |
| **B 人は** (she) | **herself, 1 m** | 10 cm | 8 m. Everything is a toy | pressed down to half her height, hat on the ground | a price tag on her scarf. She hides it behind her back |
| **C 川は** | a brook, 0.7 m | a thread, 15 cm. **The banks slide together** | 8 m. The banks drift apart | the water lies 5 m down in a crack, it echoes | a price tag on a string across the water. A row of ducks turns round and leaves |
| **M 山は** | a hill, 3.5 m | as big as a rice ball | 4 m high, 12 m wide, fat and happy. It snores | **1.2 m, three humps** (start) | **the mountain, 32 m**, base 32 m across, over the clouds, the silhouette of 山 |
| **W 水は** | a quiet tarn | one single drop, floating, with the fish in it | a dome of water like jelly, the fish looks out at the top | the bottom. The fish sits in the mud | **a price tag drops on the lake.** `s42.lake` |

Price tag: one prop, washi on a red string, a tower of drawn coins on it. No writing, no numbers.

**Where-words and the moon (L).** The moon goes where the sentence says and is the light of the scene. It follows the thing when that thing moves.
| | 上 on | 中 in | 下 under |
|---|---|---|---|
| **山** | start: a full moon on a molehill, like an egg in a cup | it sinks in. The hill glows from inside, through every hole. **When the mountain is high: a lantern the size of a world** | the hill rides on it like a hat on a ball |
| **木** | on the tip of the fir. The best Christmas star there ever was; one sleigh bell, far away | in the branches: stripes of light and needle shadows wander over the snow | under the fir like a present. Three sparrows come and warm their feet |

*Recess empty:* nobody says where the moon is, so it does not know either. It slips behind a cloud. Dark: stars, outlines, glowing tiles.

**The sun (T).** Can only be read when the mountain is high **and** the moon is somewhere but not on the hilltop (there it sits on the stone; behind a cloud it is too dark). 山 and 日 on T are two heavy round stones in a groove: they do not come out, but she can push one and they roll round each other and change places.
| Sentence | World |
|---|---|
| 山の 下に 日が ある | night (start) |
| **山の 上に 日が ある** | **sunrise** |
| **日の 下に 山が ある** | **sunrise.** Other words, the same picture |
| 日の 上に 山が ある | night. Same picture as the start |
| 山の 中に 日が ある | a volcano (she may know 火山). Red cracks, one smoke ring, hot feet: she hops, the fox stands on a snowball. Harmless |
| 日の 中に 山が ある | one enormous red disc fills the sky, the mountain a black cut-out in it. Very beautiful, far too hot. The fox fans itself with its tail |

**Who can go where**
- River: at 10 cm she crosses only 小さい. At normal size everything but 大きい. As a giant always.
- At 10 cm she reaches A and c on the west bank, C and B on the east. As a giant only B ("mittens as big as boats").
- M stands on the hill, so whoever changes it **rides up or down with it**, and M is always in reach at the top.
- A is on the west bank only. C works from both banks.

**Koishi's minute** (flags `k = 0, 1, 2`)
- `k 0 → 1`: A says 大きい and she is not tiny. He grows. He looks round for somebody to show it to. He sees the needle, picks the tile **高い** off its tip with two fingers (*stones don't breathe, so it does not fly away*) and holds it down to her. Tray + 高い.
- While A says 大きい and she is tiny: all she can see of him is one foot. Nothing else happens.
- `k 1 → 2`: A no longer says 大きい. He shrinks, holds out a closed fist, opens it: the tile **中** was inside.

**Start:** A 小さい, B 小さい, C 大きい, M 低い, W empty, L 山 / 上, T 山 / 下. Tray empty.
**Goal:** she stands on the high mountain, the sun is up, and C says 大きい. The stones then read, letter for letter, 山は 高い。 川は 大きい。
**Checked:** 82,724 reachable states, 84 goal states (7 kinds), **0 dead ends, every single move can be undone where she stands** (§10). Shortest solution 12 moves; a player who clicks at random needs about 1,400.

### 2.4 The seven puzzles

> **As built since 28 December.** The first picture is the RIVER's stone alone (shot `first`), with one pale word, and the sea. A click on the word takes it out where it is (`word:C1`): the sea is a brook, at once. Only then the other stone wakes (`StoneSet.sleep`) with 小さい on it. So the two rules come one after the other: what the stone says is true (river), without a word a thing is itself again (her own stone). An empty recess has golden dashes. A word can be taken and put by a click on the stone, by the sentence at the lower edge, or by dragging it out of the tray onto a stone; every word in the tray says what it means. The giant hands down 高い nine seconds after he has become one; the apologies to the fir go on beside whatever she does.

**P1 · "A word that is true anyway"** (2 min)
She steps out from under a leaf. The world is enormous: stones like towers, the fox as big as a house, lying on its paws and studying her. And the small stone from the first day, four times her height. He looks round to be sure they are alone, throws both arms up: 大. Every time she looks back he is standing a little closer, same pose, a little prouder. In front of her a sea with waves.
*Reads:* A: 石は 小さい. *But he is huge.* c: 川は 大きい. *Yes, I can see that.* `s42.arrive`
*Solution:* take 小さい out of A. **Nothing happens** (he is small with or without the word; he pretends not to have noticed). Put it into c in place of 大きい. Out of the haze the other shore comes sailing in, closer, closer, and stops one step away. Between the shores runs a thread of water. She steps over it.
*Aha:* the stones do not describe the world, they run it; and a word that costs nothing here can move a coast over there.
*Side doors:* 大きい out, nothing in: a brook as wide as a street, still too wide. 大きい into A: one gigantic foot. Take it back.

**P2 · "人 is me"** (1.5 min)
On the other shore, alone, B: 人は 小さい. No person anywhere. The fox looks from the stone to her, then puts one paw down next to her, carefully. The paw is bigger than she is.
*Solution:* she clicks 小さい, it comes out. **0.35 s later the world begins to shrink.** She stays the same size on the screen, everything else goes down past her: towers sink to her knees, the sea is a dribble next to her boot, umbrella crystals are snowflakes, the fox comes down past her eyes and sits at her feet, and the dark behind opens into a plateau under stars. 5 s.
*Aha:* **石は 小さい was right all along. He was never big. I was small. And only because it said so.**
*After:* he stands at her knee, both arms still up. He looks up at her. The arms come down slowly.
*Side door:* 大きい into B: she becomes a giant, the plateau is a tray garden; only this one pebble is within her power. Out again.

**P3 · "His minute"** (3 min)
Suddenly he is standing at A, right in front of the empty recess. He looks at it, looks at her, looks at it: 大 (STORY §4). On the needle flutters a tile nobody can reach.
*Solution:* back over the thread, 大きい into A. He grows: past her knee, past her hat, moss like a forest against the stars. **And now everybody can see him move. A giant cannot do it in secret.** Hop, *boom.* Hop, *boom.* He picks 高い for her. He bumps into the fir and **bows to it, twice, to apologise**. He looks at all the mountains. He sits down. It gets very quiet. `s42.giant` From far up, small: 小。 小。
She takes the word back. She looks round, and there he is in front of her, 40 cm of him, one fist held out: 中 was inside.
*Aha:* what he wishes for is what I need. And: big is not what he wanted.
*Side doors:* 高い on A: price tag, bliss. 低い: pancake. She can leave him big as long as she likes; he goes on whispering, once every 12 s.

**P4 · "What is the moon doing down here?"** (2 min)
A full moon sits on a molehill. Three humps, the middle one highest: she has known that shape since the first minute. M: 山は 低い. L: 山の 上に 月が ある.
*Aha:* **two true sentences explain an impossible picture.** This bump is the mountain. The moon lies on it as it should. It is just that the mountain is low. Nothing here is broken; one word is missing.

**P5 · "Up"** (2 min)
*Solution:* 低い out: the hill rises two metres under her feet and stops. *Oh.* It carries her. 高い in. A price tag pops out of the hilltop on its string. Pause. She and the fox look at it. Then a rumble, the tag flies off, **and the hill goes up under her feet**: the plateau falls away, Koishi small, smaller, clouds pass, stars get bigger.
*But:* the moon came along. It sits on top of the summit, on top of the last stone, too bright to look at. The fox scratches at the edge of the stone under it. Down again (高い out), and to L.
*Solution:* 上 out (the moon hides, dark), 中 in: it comes out from behind its cloud and sinks into the hill. Up again: see wow.
*Aha:* the summit is free, **and so is the word 上**.
*Side doors:* 木 in L puts the moon on the fir: works as well, and is lovely; then 上 is still taken, see P6. W: she wants more water, writes 水は 高い: price tag (`s42.lake`).

**P6 · "Why is it still night?"** (1.5 min)
T: 山の 下に 日が ある. 今は 夜です. She reads it without help: *under the mountain is the sun. It is night now.* **So that is why.**
*Solution A:* 下 out, 上 in. The moon had the only 上 on this mountain. Now the sun gets it.
*Solution B, for the one whose moon still holds 上:* push the two round stones: 日の 下に 山が ある. *Under the sun is a mountain.* No new word, only the order. The Leafbook keeps both sentences next to one picture.
*Aha of A:* a word can be handed on, from the moon to the sun, and that is what a morning is. *Aha of B:* turn the sentence round and the world turns with it.

**P7 · "Put it back"** (1.5 min; falls away if C already says 大きい)
Sunrise, the whole country lies at her feet. Everything has its colour, only the river valley is dry. Far down on the sand a boat with a haystack in it, tapping with a pole: ka… wa…?
*Solution (since 24 December):* she does not go down. She clicks the dry river from the summit, the sentence of the river's stone opens up here, and 大きい sails down out of her hand, smaller and smaller, three seconds. Then the water comes, lifts the boat, the haystack shouts something and rows. For the length of the place the words were as big as she was; now she writes on a whole country. Any other word goes down as well and somebody wonders (低い: ひくい？, 高い: たかい！). Down on foot, C: 大きい in, up again: still works.
*Aha:* mastery. No trying, she knows what to write. With power comes tidying up.
Then both sentences appear as captions, one after the other, as if somebody read them aloud: 山は 高い。 川は 大きい。 The path to the meeting place is open. From then on everything can be played with for fun: a stone opens its strip when she clicks it, never by itself, and from wherever she has got to the fox and the pause page know the way up again.

### 2.5 The wows, and what sound does
**The shrinking world (P2).** *Tok.* Everything low and huge, with a long echo: her steps like drums, a drop like a gong. While the world shrinks every sound slides up and the echo gets shorter, until the gong is a *plink* next to her boot. One second of nothing. Then the first normal footstep of the scene.
**The lantern mountain (P5).** 0.0 *tok* · 0.4 the tag, *ding* · 1.3 rumble, one long bowed note rising · 2.5 through the clouds · 3.2 `far`, 2.5 s: **the whole mountain stands in the night, light in every cave and crack, a red dot on top**, the clouds round it lit from inside like paper · 6 back to `top`, wind, stars, no music. Second and later rides take 2.5 s, no long shot.
**Sunrise (P6).** As the tile comes near the recess the line on the horizon brightens; it dims if she takes it away. *Tok.* All sound stops, 0.8 s. One stroke on a big temple bell. The rim of the disc; the sky is wiped in three pulls; the first ray hits T, 夜 crumbles, **朝** writes itself; the light runs down the mountain, over the clouds, and one after another the red forest, the river country and the lantern town light up far below, each with one bar of its own act's music. 10 s, she can walk after 6.

### 2.6 Wrong turns and hints
She cannot break anything, so wrong turns are the entertainment: every cell of the tables above is one. When three changes in a row bring nothing new, the fox starts.
| When | look | sit | do |
|---|---|---|---|
| P1 | from Koishi to 小さい and back | next to A (the ground shakes a little) | breathes on 小さい: it comes loose and slides to her feet |
| P2 | puts its paw beside her | lies down, eye to eye with her | nudges the stone, the tile wobbles out half way |
| P3 | at the needle, then at him | at A's empty recess | looks at him until he points at himself: 大 |
| P4/5, 低い still in M | from the three humps to the sign 山 on M | on the hill | sits on 高い in the tray |
| moon on the summit | scratches at the stone under it | at M: we have to go down | walks to L, sits on 中 |
| L empty, she is on top | holds a paw before its eyes | at M | – |
| P6 | at the glow under the horizon | at the recess | pushes 日 a little, it rolls back |
| P7 | down at the dry valley | at M | sits on 大きい |

### 2.7 Secrets, time, cuts
*Secrets:* the moon on the fir (shake the fir, the tile 木 falls out of the snow) · fuse 山, 上, 下 in the tray (all three free only when L says 木): 峠, *mountain pass*, a sign made in Japan and the courier's own; a signpost rises next to the bell · take 下 down from T and write 山の 下に 月が ある.
*Time:* P1 2 · P2 1.5 · P3 3 · P4 1 · P5 3 · P6 1.5 · P7 1.5, walking and playing 2 = **15 min**. A natural place to stop is after P3 (saved after every move anyway).
*Cut in this order:* 峠 · W and its row (then give the price tag to the river) · giant courier (B 大きい just makes her normal size with very big boots) · P7 as a second trip (the boat calls while she is still on the ground) · the row 低い for A, B, C. Never cut: P2, Koishi's minute, the lantern mountain, 上 from moon to sun.

---
## 3. IV-3 · Three People Not Speaking (`a4.elders`, spine)

**Fantasy:** You are the only one who can read all three, so you deliver what they never said.
**The picture:** one plank with はし on it, lying across two stones. One stone says bridge, the other says chopsticks. The fox walks over it.
**In one breath:** The small stone, Nagi and Beru sit back to back to back round a cold fire. They would like to be warm, they have brought each other presents, and for a hundred years nobody has turned round. Every word she makes whole in all three scripts turns them a little, until they face each other. Then there is one tag left.

### 3.1 Layout
```
 z\x -20       -10         0        10        20
  -9 |                                         |     F  cold fire bowl, a rim with fittings
  -7 |                            ~~           |     K  the small stone   N  Nagi   B  Beru
  -5 |                            ~S           |        on one round stone bench, facing OUT
  -3 |                    .      ~             |     S  spring in the rock, an icicle over it
  -1 |                 .B...N.  ~~             |     ~  its ditch, 0.8 m wide
   1 |                 ...F...  ~              |     o  two hollows in the banks, for a plank
   3 |                    K   o~o    . . . .   |     . . the empty path, uphill to the right
   5 |                        ~~               |     G  she comes in
   7 |                       ~~                |     behind: the plateau's edge, sea of clouds,
   9 |           G          ~~                 |        far below the three countries in colour
  11 |                     ~~                  |
```
F 0, 0 (rim 1.2 m) · bench radius 3 · K 0, 2.4 · N 2.2, -1.4 · B -2.2, -1.4 · S 8.3, -5 (warm spring, an icicle over it) · hollows 4.1, 3.1 and 6.1, 3.5 · G -9, 9 · path from 9, 3 to 20, 1. Shots `main` (20 m, pitch 33), `ring` (11 m), `plank` (8 m), `spring` (7 m) in layout.json. First row and `plank`, `ring` of the picture below. Steep view, so the signs on the ground in front of each of them can be read whichever way they face. The small stone sits in front, he is so low that he never hides the others.

![IV-3 and the page of IV-4](act4/iv34.png)


**Colour script:** clear cold morning, long shadows, everything already in colour. Fire: one warm pool in the middle that grows with every link. Afternoon gold (after E4, 6 s time lapse), rose, then the blue hour with firelight for the last tag. The fox is the only white thing.

**`turn` = 0..180 degrees**, one number for all three: 0 = backs to each other, 180 = face to face. It moves in jerks, *scrape*, each of them pretending it did not happen. Nobody ever sees the small stone do it.

### 3.2 Words
| Word | State | Evidence |
|---|---|---|
| 火 ひ ヒ | known one by one | three people say it at the same moment, for the same reason |
| 女 | known from I-4; without I-4 this is its second meeting after 好 | an old lady of stone who sits exactly the way the sign is drawn |
| め, メ | known (あめ, メリークリスマス) | the two labels have a hole exactly there, and a pale stain in the shape of the lost sign |
| はし ハシ, 橋 | known (II-2, the framed bill) | |
| 箸 | new, extra | the picture of the big chopsticks is cut into the side of his stone, signed 大 |
| 葉 | seen in the garden | on the tea tin, on the tea bush, and as a leaf in her cup |
| 言います | new | each of them announces it, takes a breath, and says nothing. Three times |
| 言葉 / ことば | new, Letter | 言 + 葉, together, and two drops of water |
| 手 紙 てがみ テガミ | known apart | §3.4, E5 |

### 3.3 Pieces
Meaning is **stone**, sound is a **wooden slat**, foreign sound is a **glass lamp**. A word stands when the slat lies on its stone and the lamp hangs over it. *That is how small signs sit above kanji in real Japanese books.* Koishi has a sack of stones, Nagi a bundle of slats, Beru a case of lamps; she may take from all three (they look away). Every set is judged as a whole and in silence; from the third miss on, the first wrong piece rolls out.

### 3.4 Flow

> **As built since 28 December.** Two thirds of this evening her hands had been tied (247 of 370 s). Now there are two kinds of things in a4s3-flow.ts: `show()` = the moment itself, a few seconds; `meanwhile()` = what people do about it, one thing after the other, while she walks and clicks (the wave at the beginning, the presents, 女 and her two children, the laughing over はし, the bill, a hundred years of small talk, the evening, the seven stones). Every piece of the first word is answered at once: 火, ひ and ヒ lock one by one, each with its own spark in the wood; 日 is still a joke of its own. Whatever waits for a sign looks like every other place in the game (`outlines()`). The envelope is shown when she asks somebody (first three clicks), no longer in a film. Before she has said hello only the three people call her: a click on one of them sends her there, and the stones and slats sleep. What she picks up is hers at once and comes up to her while she walks (`Pieces.lift`). She runs when it is far (`legs`), never with the old lady on her back. A plank with only one stone under it ties her hands for one second; the fox's flight and the plank's way home happen beside her, and she can fetch the other stone meanwhile (`Flow.slips`).
**E0 · Arrival** (30 s). `s43.arrive`. Three backs. Each sees her, brightens, waves, notices that the others have waved, stops. `s43.know`. She holds out her envelope to them one by one (STORY 1.2): three shaken heads, separately. *(Spine without IV-2: she comes straight from the garden at the end of the night, and the sun comes up over the clouds by itself while she walks in, 10 s, the sunrise of IV-2 without the stone.)*

**E1 · Fire** (1.5 min, on-ramp)
The bowl is cold. All three hold their hands out in front of them, into nothing, and mutter, every five seconds: Koishi cuts 火 into the ground, Nagi drops ひ… in rings on the wet stone, Beru flickers ヒ….
| State | She does | Result |
|---|---|---|
| rim: 3 empty fittings (hollow, groove, hook) | 火 + ひ + ヒ | **the fire jumps up.** Three startled looks over three shoulders, three heads snap back. `turn = 40` |
| | 日 + ひ + ヒ | same sound, other picture: the sun looks round a cloud straight into the bowl for 3 s. Three faces lift, then it is gone. *Not that hi* |
| | anything else | the pieces shiver, a cold gust |
*Aha:* they have all been saying the same word, to nobody.

**E2 · Three presents** (3 min)
Behind each back, where the others cannot see it, lies a parcel. Nagi: a sweets tin, slat label **あ［　］**. Beru: a biscuit tin, lamp label **［　］リークリスマス**. The wind has taken one sign from each, so nobody can tell what it is, so nobody has given it. The small stone has brought **his mother**: an old smooth stone, 0.9 m, in the shape of somebody sitting on her heels with folded hands, a red shawl, and on her front the sign that is drawn exactly like that: **女**. *Every year he carries her up, and every year he does not introduce her.*
Object `mother`: she can carry her (slowly, both arms) or push her. Places: tin N, tin B, the spring S (it is a warm one, it steams), Beru's little hammer (railway people tap wheels with it to hear whether they are sound), the ground.
| Put 女 | Result | State |
|---|---|---|
| on the hole in あ＿ | right idea, far too heavy: the tin tips over, she sits down in the snow | – |
| on the hole in ＿リークリスマス | does not fit the little socket. *Bonk*, on Beru's toe | – |
| **in the spring** | a bath. A folded cloth on her head, steam. The cut lines go soft, let go of the stone and flow: 女 bends into **め** and swims off as a slat. Fish it out. The old lady comes out as sharp as before, only cleaner | `め` in tray |
| **in front of Beru's hammer** | he cannot help himself. He taps her shoulders, *tok tok tok*, the way children here do it for their mothers. *Ting.* A chip flies off, spins, glows: **メ** | `メ` in tray |
| め on Nagi's tin | あめ. It opens: sweets in all colours. `turn += 25` | |
| メ on Beru's tin | メリークリスマス, letter by letter. It opens: star biscuits. `turn += 25` | |
| both done | she sits on the rim by the warm bowl, め on her left, メ on her right. Nagi points at the old stone, then at herself: *me.* Beru points at the old stone, then at himself: *me!* The small stone looks from one to the other. **`s43.stones`** | |
Then three hands come round three backs, without anyone turning, and take: a sweet, a biscuit. One straightens the shawl.
*Aha:* the river's sign is this stone worn smooth, the lantern's is a chip of it. **All three have the same mother.** (True: `history`, `ONE_STONE` in `src/lang/kana.ts`. め is also an old reading of 女 itself. And "me" reads in English exactly as it should.)
*A toy from now on:* any other kanji she owns may go into the spring or under the hammer. `ONE_STONE` (女 加 己 天 毛 利 世): both work. `ONE_CHIP` (三 八 千 二): only the hammer works. Everything else: spring, a very clean stone; hammer, *clang*, Beru shakes his hand.

**E3 · はし** (2.5 min)
They now sit side on, `turn = 90`. The ditch is between them and the way home. Nagi looks at it and cannot hold it back: はし！ ない！ The small stone pulls out the best thing he ever made a sign for and pushes it forward: **箸**. Beru holds up the framed bill: ハシ. Everybody looks somewhere else.
Objects: a long slat **はし**, 2.4 m; stones **箸** (his) and **橋** (hers, she laid it at the pools); two hollows, one on each bank.
| Stones in the hollows | The slat laid across |
|---|---|
| none | falls into the ditch, *splash*, she pulls it out |
| **橋** only | lies on one end, stands up like a seesaw. The fox steps on it and sails into the snow in a soft curve. Nagi nods: *hashi.* Koishi turns 10 degrees **back** |
| **箸** only | the same from the other side. Koishi nods. Nagi turns back |
| **橋 and 箸** (either side) | **it lies still.** One sound on two stones |
Then without a word: the fox walks across, very straight. Nagi reads one stone. She reads the other. She looks at the plank for a long time. Something starts to shake inside the haystack. She laughs. おおきい はしですね。 The small stone has waited a hundred years for that word: his moss stands up on end. Beru takes the bill out of its frame, writes ゼロ。 on it and feeds it to his own flame. The fox has to look away. `turn = 180`.
*Aha:* everybody was right. (In II-2 she crossed a river on those chopsticks herself.)

**E4 · Somebody has to begin** (2 min)
Face to face at last, and nobody knows how to begin. Nagi: 言います… breath … nothing. Beru: イイマス… breath … nothing. The small stone: 言…, nothing.
1. The kettle on the fire sings. She clicks it: four empty cups (since 24 December). She fills one for each of the three; each drinks and has seen nothing; the cup of the small stone has come a little nearer and nobody saw him do it. Then her own is left, and she lifts the kettle, and three people cough: nobody pours for himself. She waits. A hand goes to the handle, a second, a third, and all three were never there. Then they do it together. The first thing they do together happens one step before they find the word for it, because she left something undone. No line says so. Nagi's tea tin says 葉 with a small は above it.
2. Over her own cup the steam stands still: lines over a round mouth, **言**. In the cup floats a leaf, **葉**. (言 she knows from the market.)
3. She lays the leaf next to the steam. 葉言: three heads tilt. **言葉**: slats settle on top, こと · は. Nagi tries it: *koto… ha?* No.
4. Over the spring hangs an icicle with two drops on its nose. Click it. They fall on は: **ば**. *Kotoba.* (はな + ひ = はなび, above the river: same rain, same rule.)
5. **They all start to talk at once.** Signs in the ground, rings on the stone, light on paper, over each other, six seconds of happy noise. Nagi writes the first thing down and leans it against the bowl: 言葉は 小さい 葉。 It has been standing at the garden gate all the time.
6. Time lapse: shadows go round, cups fill and empty, evening.
*Aha:* words are the leaves of talking. And she has just seen **two stones and two drops make one word.** That is the rehearsal for the next minute, and it also works when Act II's fireworks are not in the build.

**E5 · One tag left** (2 min to the word)
Blue hour. The fox lies at the fire, on the end of her scarf. `s43.tag`. To fill the tag they need its word, so they lay it out on the rim of the bowl, in the three fittings of E1. Nagi says *Tegami* and puts て が み into the groove. Beru says *Tegami* and hangs テガミ on the hook. Both look at the small stone. He lifts his arm, stops, looks at his feet: he has no sign for it (STORY §1.5, 2). The hollow is empty, with room for **two** stones. His sack is open: 手 紙 犬 花 水 心 火.
| State | She does | Result |
|---|---|---|
| slats て が み | any one stone in the hollow | 犬: Taro's kind; the fox turns its back, one ear stays to listen. 花: it looks at itself. 水: it is behind her in one jump. 心: it blinks. All roll out |
| | 紙 under が み | the slats do not sit: *ga-mi?* A drop runs down the stone |
| | **clicks the two drops on が** | they come off and roll away in the snow. か. The slats slide apart: **て · かみ** |
| slats て · かみ | **手** under て, **紙** under かみ | everything fits. The three fittings are full. **The two stones do not join.** They stand next to each other. The small stone looks up |
| | 紙 / 手 the wrong way round | slats hop off |
Here IV-3 ends and IV-4 begins without a cut (§4, beat 4).
*Aha:* I have known both halves of its name since the first evening.
*Before this moment* 手 + 紙 and てがみ stay silent everywhere (`fox.between`, `pool.tegami`, `fox.tag`).

### 3.5 Monologue and wrong turns
- *"They're all saying hi. It's cold. Oh. Fire."* On-ramp done in a minute.
- *"The label says a-something. Sweets? あめ! I need め. There is no め here. But that old stone looks a bit like it."* She tries her on the tin: too heavy. *"Rounder … softer …"* There are only two places on the plateau that do something to a stone, and one of them is running water. If she tries the hammer first, she gets メ and has the idea for the other.
- *"Bridge or chopsticks? He wants this one, she wants that one."* She pleases one of them, the other turns away, the fox flies. **The wrong answers show that there are two ends to hold up.**
- *"koto-ha … koto-ba."* She knows raindrops since Act II. If not: the icicle drips onto the fox's nose every 8 s. It sneezes.
- E5: she will try 犬. She will try かみ on its own. The only thing that looks loose on て が み are the two drops; they tremble when the fire crackles.
- Bored? No walk is longer than 6 s. Three clowns are always on stage.

### 3.6 Hints
| When | look | sit | do |
|---|---|---|---|
| E1 | from mouth to mouth to mouth | next to the bowl | pushes 火 to the hollow |
| E2 | at the pale stain in あ＿, then at 女 | next to the spring | leans against the old lady until she slides into the bath (*by accident*) |
| E3, one stone in | at the empty hollow | in the hollow | walks off the seesaw and pushes the second stone in |
| E4 | at the leaf in her cup; then at the icicle | under the icicle | gets both drops on its nose and shakes them onto は |
| E5 | **it does not help. It hides behind her legs.** Nagi taps the two drops with her pole | Nagi lays her paw over them, takes it away | she wipes them off and looks at 手 on the end of the courier's sleeve |

### 3.7 Wow, sound, time, cuts
**Wow 1:** 女 melting into め: the lines let go of the stone like hair in water. Sound: a stone bell under water, sliding up into Nagi's flute. The chip: Beru's *ting*, one lamp-bell note. The three notes together are a chord nobody has heard before.
**Wow 2:** the plank lies still. All sound stops for a second and a half, then one paper step after another. Nagi's laugh is not a voice: seven quick wooden clicks, faster and faster (`say` river, pitched down).
**From E1 on** the music has three layers that ignore each other: wood blocks, flute, music box, each in its own time. Each link brings them closer; at `turn = 180` they fall into step for the first time.
*Time:* 0.5 + 1.5 + 3 + 2.5 + 2 + 2 = **11.5 min**, then the reveal. *Secrets:* the spring-and-hammer toy; a second stone in the sack, 天, mends two more things: ［　］ント on Beru's tent (テント) and ［　］ぶくろ on Nagi's mittens (てぶくろ), words from the language lead.
*Cut in this order:* the toy beyond 女 · E1's sun joke · E4's time lapse as a fade. Never cut: the presents and the mother, both stones under はし, the drops.

---
## 4. IV-4 · A Letter (`a4.tree`, spine)

**Fantasy:** You read it yourself.
**The picture:** leaves of light hang in the dark above the page; one long brush stroke goes up between them, and they were a tree all along.
STORY §1.5, §1.6, §5 and §6 are the text of this scene. This section is its staging: input, picture, light, sound, silence. *Her inputs are in bold.*
Up to the title (beat 15) about 54 s run without her: 8 before the hand, 29 between the hand and the leaf (beats 7 to 12, the longest stretch; a click there goes on to the next picture), 17 after the leaf. The rest waits for her.

No title and no scene name until beat 15. No fox hints from here on: it is the thing in question. If she is stuck, the three old people help.

### 4.1 Places in this scene
1. **The fire** (set of IV-3, blue hour). `hand: { look: [1.0, 0.45, 3.4], yaw: 0, pitch: 14, fov: 22, frame: [4.4, 2.5] }`.
2. **The first bend**, night, prologue colours: a 6 x 4 m corner of the I-1 set, only page, snow, path.
3. **Four small prints** of the Leafbook that move for a second each (they exist already, STORY `pic.*`).
4. **Two hands and a page**: the opening picture of the game, same pose, same light, same asset. Above the page, the upper third of the picture is **the stage**: night, a far mountain line, snow.
5. **The window**: 4 m wide set, sill, two cups, scarf, mountain far away.

### 4.2 The word (beats 4 to 9)
| Beat | Input | Picture, light | Sound |
|---|---|---|---|
| 4 all three say it | – | small stone throws up both arms. 手紙 in the snow, てがみ in rings, テガミ on paper. Three arms to the fox, three arms to her. 3 s | `cue('twist')`: *te ga mi*, wood, flute and music box together for the first time |
| 5 the wind stops | – | scarf sinks, flames stand straight up, falling snow hangs still. The fox looks up the empty path. At her. 2.5 s. Glide to `hand`, 2 s | **everything to zero in 0.4 s**, fire too: `hush(0, 0.4)`. No music until beat 7 |
| 6 the hand | **press and keep still** | she pulls off a mitten, the cursor is an open hand. Small red rings run out from her wrist over the snow, one per heartbeat, 72 a minute (the rings of III-3); the fox's ears follow them. See below | her heart, so low that it is felt more than heard |
| 7 it touches | – | forehead in the palm. Under the hand **手** lights up, on the paper **紙**, they slide together. Warm light on both faces, the only light in the picture. Behind them, on the stand, the slats close too and the two drops are back: て · かみ is **てがみ** from here on (two words that join, `joined()` in a4s3-set.ts) | the same three notes as one soft chord, held (`touch`, §9) |
| 8 the label | – | 手紙 · てがみ · *letter*, same size and place as for *tree*. 4 s | none |
| 9 the book | – | lies open in the snow, turns back its pages, crosses out "Tegami" four times: 1.6, 1.0, 0.6, 0.4 s | page, pen, page, pen |

**`holdStill`.** `calm` rises by 1 per second while the button (finger, Space) is down and the pointer moves slower than 40 px/s, smoothed over 150 ms. The fox takes a step at 0.9, 1.6, 2.6, 3.2 and lays its head down at 3.8: distances 1.6 → 1.3 → 1.0 (stops, looks) → 0.6 → 0.3 → 0. Letting go or moving faster than 120 px/s: `calm - 0.9`, one step back, ears flat, never further away than 1.6. No failure, no text. After three retreats tolerance doubles. If she touches nothing at all for 5 s it comes too, a little slower: some people hold still that way.

### 4.3 What it did (beats 10, 11)
The book has turned back to its very first page. The camera goes into the picture.
**10. The first bend, 10 s.** 0 a page tumbles out of the dark · 1.6 lands · 3.2 lies there, one corner shivers · 4.0 ear · 4.5 ear · 5.0 nose · 5.55 tail, the tip in ink (these four are the beats of `cue('fold')`) · 6.4 it sneezes · 7.4 crunch, crunch, footsteps from the right · 7.8 it sits down in a hurry, tail round its feet, face: *late* · 9 two boots and the end of a scarf come into the picture. *The first meeting of the game, seen from the other side.* Sound: night, snow, one paper sound per fold; the boots are the boots of the first minute.
**11. Four prints, one second each,** each a little faster: it pushes the leaf 木 on to the path and hurries off · it hits a branch, two drops fall on か · it steps on a button · it sits down on a plate, this morning. Dark. `rev.why`, 2.5 s, no music.
*(Prints come from the places in the build. If III-1 is missing, use III-4: it climbs out of the envelope so that she can warm it.)*

### 4.4 Consent, and the doubt (beats 12 to 15)
| Beat | Input | Picture | Sound |
|---|---|---|---|
| 12 | – | it coughs, and there is a leaf in her hand, crumpled, with tooth marks: 手紙. The small stone claps once. It turns round and shows her the blank tag. It looks back over its shoulder | paper cough |
| 13 it is asking | **hang the leaf** (click the tag) | nothing else on the screen reacts; the three look at the sky, each in a different direction | the fire again, very low |
| | *she waits* | 8 s: it looks round once more. 20 s: one small step back, its back leans against her knee. It would wait for ever | |
| | *she holds the leaf over the tag and takes it away* | ears up, ears down | |
| | hung | the wind comes back, one breath, tries the leaf. **It holds** | wind, a leaf |
| 14 ink | – | the only colour it ever gets: lines of writing rise through the white from inside. It looks at its paws, one after the other. At her. It bows. All three bow back. 5 s | koto, three notes, going down |
| 15 it opens | – | tail 0.0, nose 0.8, ear 1.6, ear 2.4 and that one slowly, flat at 3.9 (the beats of `cue('unfold')`). **The eye is the last thing, and then it is a dot of ink in a line of writing.** From the tail tip one drop falls into the snow and stands there for a moment as **心**, then sinks in | one paper sound each, one note each, then nothing |
| | – | she looks away at once. The page slips into the envelope, the flap closes. 手紙 · *A Letter* | `fold` |

**The doubt.** 2.5 s on the snow where it sat: a small hollow, a line of paw prints that leads into it, **and none that leads out**. No text, no music. This is the one sad picture of the game and it is allowed to be sad.

### 4.5 Delivery
She does it herself, three clicks: **click her** (she checks the name on the envelope against the badge on her coat, twice, then holds it out with both hands and bows, to nobody) · **click the empty place in front of her** (she walks round to the other side and bows back) · **click the envelope** (she takes it; `cue('delivered')`: the three notes, and at last the fourth). `del.1`. The three clap, not at the same time.

### 4.6 The reading
**The page.** Exactly the page of the prologue. Landscape, vertical columns, right to left, 42 px signs at 1080p, no spaces. Columns: 1 · 2 · 3 · 4a 言葉は小さい葉。 · 4b 一つ、また一つ。 · 5 · 6 · 7 · **pleat (8 · 9 · 10)** · 11a さむいですね。 · 11b コーヒーをのみましょう。 · 12 · foot. At 1920 x 1080 the page is 1300 x 724 px with the pleat closed and 1500 x 724 open, 48 px above the lower edge, held by two coloured hands; the stage is the 340 px above it (checked in `act4/iv34.png`: the longest column, line 8, has 16 signs and fits). In the prologue the right thumb lies on 手紙を書く and the left one on the sender; now the right hand holds the edge, so line 1 is whole, and the left thumb moves at the very end.
`let.may` · **tap the envelope** · the page slides out · `let.open`.

**Reading is one gesture: she touches the words.** A soft light lies on the next word. **Click or tap anywhere on the page, or drag down the column, or Space: the next word is read.** Nothing goes on by itself.
- *Read* = its ink turns wet, takes the colour of the people who gave it to her (Stone red, River blue, Lantern amber) and settles; its note sounds; **the same word rises as a leaf of light from the page to the stage and hangs there in the empty dark.**
- Click a word that is read: its card (sound, meaning, who gave it to her). Click one further on: card only, it stays unread. So she can puzzle ahead as long as she likes.
- Last word of a line: **the world answers** (table), then 1.2 s later the English at the bottom of the picture. It stays until she reads on.
- Notes: the whole letter is one melody, one note per word, built on te-ga-mi. **She plays it at her own speed.** Between words only wind and snow. *It fits, counted:* the composer's tune (`BOX` in `src/audio/themes/home.ts`) has 34 notes. Lines 1 to 5 have 34 words. From line 6 on, in the order in which she reads (6, 7, 11, 12, pleat 8, 9, 10), word 68 of 69 is 大好き. **So the tune comes home twice: on なる, when the forest stands, and on 大好き.** です after it has no note. If anyone changes the letter or the tune, count again.

| Line | The stage answers |
|---|---|
| 1 冬の夜に、この手紙を書く。 | 冬 her breath in the air · 夜 the stars come out · 書く: the column writes itself once more, and the shadow of a hand with a brush moves over the paper. Nobody is there |
| 2 山は高い。川は大きい。 | 山 the mountain line is drawn, one stroke · 川 light runs down its side |
| 3 でも、あなたは来ました。 | a tiny red dot goes up the mountain, stops at the top |
| 4 言葉は小さい葉。一つ、また一つ。 | first leaf, second leaf … then all the words of her Leafbook come up out of the bag at her side and hang themselves into the dark, a hundred and more, without any order |
| 5 木が林に、林が森になる。 | **木: from the snow where 心 sank in, one long brush stroke goes up between the leaves, and branches: they were a tree all along.** 林: a second one beside it. 森: trees of light all round, to the horizon |
| 6 今、あなたの中に森がある。 | the light of the whole forest runs down into the two hands on the page, and they glow from inside, the way the mountain did with the moon in it |
| 7 月がきれいですね。 | the moon comes out behind the branches. 2 s of just looking |
| 11 さむいですね。コーヒーをのみましょう。 | a cloud of breath · from under the picture rise two threads of steam. **Two** |
| 12 メリークリスマス。 | small bells, the leaves light up branch by branch, and on the very top hangs the leaf with her name |

So it is over. A friendly letter about the weather.
**The pleat.** 1.5 s later the paper trembles there, like an ear. After 10 s `let.fold`. **She opens it** (click or pull). The hands part, three columns come out. The stage goes dark, leaf by leaf, only the page is lit.
| Line | |
|---|---|
| 8 この手紙を読む人は、あなたです。 | with あなた the leaf with her name lights up again, alone |
| 9 だから、言います。 | the snow stands still in the air. **2 s nothing at all.** (言います: three old people could not do it) |
| 10 あなたが大好きです。 | she touches 大好き: 大 and 好き move apart, wait, slide together. No sound but the last note of the melody. **4 s nothing at all.** Then the English, small. Then the tree breaks into blossom, every word at once, warm white, and the snow goes on falling |
The light walks once over all twelve lines, 5 s. The hands shake a little: she is laughing. Her thumb moves: {FROM}より. **Turn the page over:** his note or the paw, and the station stamp.

*Reading aids:* furigana for every kanji on hover/tap, or always, if she has switched it on. English: after each line (default), or only on tap. *If a word is not known in this build,* its answer on the stage comes with the word and not after the line: the world shows what it means, as it always has. (The proof in `curriculum.ts` says this never happens with 12 places; it is a safety net, not a plan.)

### 4.7 The last word
She lays the page into the hollow in the snow. The fire far behind, three small figures who have stopped talking. The strip rolls out by itself, for the last time: 手紙が ［ある］。 The plate hangs on its pin (S7).
- **She turns it.** いる. *Tok.* 0.35 s nothing. 1.2 s nothing. **A corner moves.** Ear, ear, nose, tail, quick now. It sneezes. **The writing is on the outside.** It looks at itself, front and back. Then it does what it never did: it comes to her hand by itself. From the fire, all three: てがみが いる！, the first words she ever heard here. The full theme, at last.
- She waits: nothing hurries her. 25 s: a breath of wind, the plate swings, the back shows for a moment. 45 s: far away the small stone turns his hand over, palm down, palm up. 75 s: the plate hangs half way. Never a word.
- She turns it back: she can't. The fox is sitting on it.
*Why it works:* she knows this move from the first minute of the act; a stone opened its eyes. Nobody tells her that it is allowed here too. **She brings it back by knowing Japanese.**

### 4.8 Home, credits, the quiet screen
Pull back (3 s) through snow, through glass: the window, STORY §1.6, 6. `end.1`, 3 s, `end.2`. Credits run over it, one line at a time, about 70 s, faster on click. Sound: the letter's melody on one instrument, then the room: a clock, snow against glass.
**Then it stays.** This is the title screen from now on (`cover.home`: おかえり。). Nothing asks for anything. What she can do, each found by touching it:
| Touch | |
|---|---|
| the fox | it opens an eye, turns so that she can read a line on its back, sleeps on. Twice: it unfolds itself, `cover.read` (with the notes `re.*`) |
| the mountain | its lamps are the places. Click one to go there again. On top stands **the tree**: every word she has found is a leaf; missing ones are bare twigs |
| the blank sheet the fox brings (`after.*`) | she writes back. **The tree is her palette:** she can call any leaf from the mountain to the edge of the sheet, and it lies under her brush as a faint guide to trace. Her first own sentence is made of words she earned |
| a cup | steam. The other cup: the fox puts a paw in front of it |
Idle cost: 30 frames a second are enough here, snow in the shader, nothing else moves.

### 4.9 State, tests
`phase ∈ word1..word9, bend, prints, ask, open, deliver1..3, read(cursor), fold, read2(cursor), back, still, alive, window, credits, home`. Saved at every phase and every word; coming back at `ask` or later starts with the picture of that phase. All of it works with one mouse button, one finger, or keyboard. All of it works without sound (the two silences are held by the snow standing still). `less movement`: no page trembling, camera cuts instead of glides, `holdStill` tolerance doubled.
*For testers:* added up from the times above, the fastest possible clicks need about three minutes; I expect a reader to take 9 to 12. Neither is measured.

### 4.10 Lines of the last scenes
Everything else that is said here is in STORY.md. `from.*` stands small on the card of a word she has read: who gave it to her (STORY §5).
```strings
fin.trace | These are your words. Touch one, and paint over it.
fin.down | Put the brush down
cred.someone | someone who loves you   # Told by …, when he has not written his name
from.stone | from the small stone
from.night | from the stone that sleeps all day   # 月, I-2
from.grove | from the guard who is not tired   # 林 森, I-3
from.garden | from the garden
from.nagi | from the woman in the boat   # names of characters are team names: she never hears Nagi, Kachi, Gama, Moka before the credits
from.frogs | from the frogs
from.kachi | from the puppet theatre
from.brush | from your own brush
from.market | from the market
from.moka | from the man with the coffee
from.elders | from three old friends
from.fox | from the fox
from.nobody | from nobody. You found it yourself
```

**If time runs out, cut in this order:** the shadow hand (line 1) · red dot (line 3) · turning round for the delivery (one click instead of three) · 林 and 森 as a cross-fade · tree palette (free writing only). **Never:** the hand, the paw prints that stop, the pleat, the two silences, the brush stroke that turns leaves into a tree, the plate.

---
## 5. Difficulty curve and puzzle ledger

### 5.0 Walking through it as her: where she would have been stuck or bored, and what I changed
| Scene | First version | Now |
|---|---|---|
| IV-1 | she had no way of knowing what the scene wants | four white panels at the back from the first second; each season paints its own |
| | ice came for free, a picture without a thought | she makes it: one crystal on 水 |
| | nothing said *when* to sow | 春 on the lid of the seed box |
| | the vines were a guess | the same bindweed grows up the poles in step 6, right in front of her |
| | the fruit had to be carried round the pond, twice | it is as big as a cart, and it rolls |
| IV-2 | tiles could only be exchanged, so at the first stone she had nothing to exchange with | tiles come out, and an empty recess frees the thing. That became the best rule of the act |
| | the mountain's stone stood at the foot: make it high, and it leaves without her | the stone stands on the mountain |
| | one river stone: put back 大きい and you can never undo it | the same sentence on both banks |
| | as a giant she could fetch 高い herself and never help the small stone | her breath would blow it away; a stone does not breathe |
| | with the moon on the fir, 上 was used up at the last stone | two solutions: go back for it, or turn the sentence round |
| IV-3 | three times "match the word" in a row | one shared wish, one repair, one balance, one join, one taking apart: five different things to do with a word |
| | the raindrops of 手紙 needed Act II's fireworks | 言葉 rehearses them two minutes earlier |
| IV-4 | reading = watching | nothing goes on until she touches the next word |
| | the last move could be missed | she learned it in minute one of the act, and three quiet nudges wait in the background |

### 5.1 Curve and ledger

Two hills with a rest on top of each. The act is hardest in the middle of IV-2, warmest in IV-3, and asks for no thinking at all in IV-4 until the very last move.

| Puzzle | Two clues she puts together | Load 1-5 | Needs a kanji? (GATE B6) | Funny wrong answer |
|---|---|---|---|---|
| IV-1 plate | broom in front of a stone · one word hangs loose | 1 | – | he stops in mid-sweep |
| IV-1 dress a tree | 木 on the plate · empty half | 1 | **yes**, joining | hang 人: 休, the gardener leans on the trunk and naps |
| IV-1 ice | 水 on the tag · one crystal | 1 | **yes**, joining | in summer: a lotus leaf holds her for one second |
| IV-1 when to sow | 春 on the lid · frozen earth | 2 | **yes**, reading | seed goes *tok* |
| IV-1 two seasons at once | ice is needed · spring is needed · a second tree | 3 | partly | the whole garden melts |
| IV-1 the persimmon | fruit in autumn · ice in winter · hunger in spring | 4 | partly | *plop* |
| IV-1 the last panel | bindweed on the poles · dry vines | 2 | partly | down in a heap of leaves |
| IV-2 P1 | 石は 小さい, yet he is huge · 川は 大きい | 3 | – | one gigantic foot |
| IV-2 P2 | 人 is the sign that fits her (I-1) · nobody else here | 3 | partly | giant courier |
| IV-2 P3 | he makes the shape 大 · the tile hangs too high | 3 | **yes**, shape | price tag, bliss |
| IV-2 P4 | three humps · 低い | 3 | **yes**, shape | rice ball |
| IV-2 P5 | moon sits on the last stone · 中 | 4 | partly | the lake is expensive |
| IV-2 P6 | it is night · only one 上, or only the order | 4 | **yes** | volcano |
| IV-2 P7 | dry valley · boat | 2 | – | – |
| IV-3 fire | three people, one word · 火 or 日 | 1 | **yes** | the sun looks in |
| IV-3 presents | the shape of the stain · water, hammer | 3 | **yes** | *bonk* |
| IV-3 はし | seesaw tips to this side, then to that | 3 | **yes** | flying fox |
| IV-3 言葉 | steam over a cup · leaf · two drops | 2 | **yes**, joining | koto-ha |
| IV-3 the tag | drops off · て and かみ are old friends | 3 | **yes**, joining | the fox is not a dog |
| IV-4 大好き | 大 · 好き | 1 | **yes**, joining | – |
| IV-4 the last plate | ある · a stone once opened its eyes | 3 | – | – |

12 of 21 stand or fall with a kanji, 5 more use one as the tool. If the keeper wants more, IV-1's logic puzzles are where to add it.
**A player who only clicks at random** needs about 1,250 moves in the garden and 1,400 on the steles (median of 500 simulated runs each); the shortest solutions are 18 and 12.
**Where to stop for an evening:** after IV-1, after P3, after sunrise. Not after IV-3: it runs into the reveal.

---

## 6. What it takes: systems, places, characters

R = reuse from an earlier act, R+ = reuse with an addition, N = new. Size: S under half a day of an agent's work, M about a day, L more.

**Systems**
| | | Used in |
|---|---|---|
| R | tags and leaves, joining, whole-set judging, colour floods, captions, labels, Leafbook | all |
| R | ground, banks, cliffs, steps (`Stage`), the tablets (`stele`: `width`, `height`, `faces.front`), plank (`plankBridge`), fire bowl (`fire`), spring (`basin`): `src/kit/stage`, `src/kit/arch`, see STAGE.md. All my cameras look straight to the back (yaw 0), so its rule *light behind the goal* fits as it stands: in IV-1 the screen is paper and the light comes through it. Exception: in IV-2 the moon is the only light, wherever it sits | all |
| N M | **stones**: strip + recesses + tray + three tile shapes + plate (S1 to S8). Pure state in one file, world effects as functions of state | IV-1 (plate), IV-2, IV-4 |
| N M | **seasons per quarter**: one of four local moods per reveal channel: `{leaf, leafMix, snow, ground tint, light, shade}` for *before* and *after* plus the running front (origin, radius) that channels already have. No new pass, no new texture. Things that exist only in one season are props that grow in when the front passes them | IV-1 |
| R+ S | sentences that write themselves (`setProgress` of `InkGlyphs`): R, ice, board, T | IV-1, IV-2 |
| N S | `sizeTween(target, scale)` with retarget; two sizes of the player and the camera frame moving together so that she keeps her size on the screen | IV-2 |
| N S | `putAt(moon, host, on/in/under)` + **inner light**: one uniform per host, glow through a mask painted into the vertices (cracks, needles, hands) | IV-2, IV-4 line 6 |
| N S | bank drift (one group slides, nav bridge on/off) | IV-2 |
| N S | glyph melt 女 → め and chip メ: cross-fade of two glyph tiles with a flow offset; spring-and-hammer toy from `ONE_STONE`, `ONE_CHIP` | IV-3 |
| N S | link rack: hollow, groove, hook; seesaw plank | IV-3 |
| R | raindrops on kana (Act II) | IV-3 |
| N S | `holdStill` | IV-4 |
| N L | **the fox that opens**: the fox is one folded sheet. Same grid of vertices and same UVs as the page of the Letter in 6 poses (fox, tail open, nose open, ear, ear, flat), blended pose to pose with a hinge-like path. So the real letter's ink is really on it, faint inside, later outside | IV-4, 3 times |
| R+ M | the page (prologue) with a reading cursor, cards, pleat, back side | IV-4 |
| N M | word tree: up to 200 leaves (one instanced batch + one glyph batch), trunk as a brush stroke with progress, 林 / 森 as copies | IV-4, window |
| R | write on a sheet with the brush, guide from any leaf | IV-4 |

**Places**
| | | |
|---|---|---|
| N L | garden: ground in 4 quarters, wall, cliff, pond (water / ice / leaves / lotus), screen with 4 painted panels, bed, tunnel | IV-1 |
| N S | 4 season trees x 4 crowns, persimmon in 4 stages, giant fruit, bindweed, vines | IV-1 |
| N M | plateau, stone corner in fine detail (the whole picture is 3.7 m wide there: moss, pebbles, a feather, a footprint), needle, fir, tarn, hill that is also the mountain (0.25 to 32 m), cloud sea, view of three countries | IV-2 |
| R+ S | huge snow crystals (8 shapes, instanced), moon, sun disc, price tag | IV-2 |
| N S | meeting place: bench, bowl, spring, ditch | IV-3 |
| R | first bend (I-1), opening close-up (prologue) | IV-4 |
| N M | the window, two cups, scarf for two, mountain with lamps | IV-4 |

**Characters**
| | | |
|---|---|---|
| R | courier in colour, fox, small stone, Nagi, Beru | |
| R+ | small stone at 8 m: same model, needs denser moss and one slow, heavy hop; he bows to a tree | IV-2 |
| R+ | the fox from very close (P2: she stands next to its paw) | IV-2 |
| N S | gardener (a stone from the Stone Folk kit with a broom) | IV-1 |
| N M | bear: 4 poses + eating | IV-1 |
| N S | props with a face: ducks, sparrows, one fish | IV-2 |

Budget check: IV-1 is the heaviest. Estimate 12 static batches, 10 instanced, 24 props (only those of visible seasons), 4 characters, 4 glyph and fx = 54 draw calls, 200k triangles. Measure early.

---

## 7. Building it in pieces

**Order inside the act:** IV-3 → IV-4 → IV-1 → IV-2 (the spine first; IV-3 needs the least new art and carries the twist).

**IV-3 and IV-4 before IV-1 and IV-2 exist**
| What would be missing | What stands in |
|---|---|
| morning after IV-2 | IV-3 opens in the last dark; the sun comes up over the clouds by itself while she walks in, 10 s (same sky keyframes as P6) |
| ある / いる, the plate, 冬 今 中 なる 氷 高い (IV-1) | **a corner of the garden, 6 x 5 m, at IV-3's entrance** (-12, 9): the gardener with 石が ［ある］。, his box 中に たねが ある。, a puddle that writes 水が 氷に なる。 / 氷が 水に なる。 when a cloud passes, and one season tree with the stone 今は 冬です。 90 s of play, all pieces are IV-1's own and move there later |
| how stones with tiles work (IV-2) | not needed: IV-3 uses pieces, the end uses only the plate |
| the memory "the way the mountain glowed" (line 6), red dot (line 3) | still pretty without it |
| 山は 高い。川は 大きい。 as something she has written | she knows both from Nagi's sail |
| prints of beat 11 | take the four newest from the places in the build |

**IV-1 without IV-2:** the screen opens straight on to IV-3's path. Exit is data: `next = built('a4s2') ? 'a4s2' : 'a4s3'`. A player who has already finished IV-3 when IV-2 is added finds it from the window (mountain, lamp).

---

## 8. The Japanese of this act

Read and answered by the language lead: LANGUAGE.md §12, *Act IV*. **Nothing is open.** What came out of it: め is an old reading of 女 itself (乙女, 女神), so "me" is true for the old lady, too · 日 alone is right for the sun on an old stone · も … も takes any number of seasons · 葉言 is not a word and nothing rude hides in it · 水は 小さい, 人は 低い and the like are correct but odd: toys with a joke, never a solution and never cut in ready-made (checked with `carve` and the model of §10: none is on a stone at the start, and the shortest solution never needs one) · the second stone in the sack is 天, for テント and てぶくろ.

| Place | All sentences |
|---|---|
| IV-1 | 石が ある / いる。 · 今は 春・夏・秋・冬です。 · 春も 冬も ある。 (any two or three, in the order of the year) · 春も 夏も 秋も 冬も ある。 · 水が 氷に なる。 · 氷が 水に なる。 · 中に たねが ある。 · たねが 木に なる。 · 木は 高い。 |
| IV-2 | 石 / 人 / 川 / 山 / 水 + は + 小さい / 大きい / 低い / 高い: 20 sentences. Only 山は 高い is meant as "high", the other four 高い as "expensive" · 山 / 木 + の + 上 / 中 / 下 + に 月が ある。 · 山の 下・上・中に 日が ある。 · 日の 下・上・中に 山が ある。 · 今は 夜です。 → 今は 朝です。 |
| IV-3 | はし！ ない！ · おおきい はしですね。 · ゼロ。 · 言います… · イイマス… · 言葉は 小さい 葉。 |
| IV-4 | 手紙が ある。 → 手紙が いる。 · てがみが いる！ |

---

## 9. Requests to others
- **Story:** `s42.iru` is spoken in IV-1 now (that is where the stone opens its eyes). New in E2: the Elders bring **presents** every year and take them home again, and the small stone brings **his mother**. If you like it, one dry line there (*He has brought his mother.*) could replace `s43.know`. The paw prints that stop need no line. `s42.giant` fits word for word.
- **Act I:** 人 on herself (I-1) is the key to IV-2 P2, the pose 大 to P3, and "nobody ever sees him move" pays off when he is 8 m tall. The old lady in E2 is the second meeting of 女 you asked for.
- **Act II:** 橋 is a stone she keeps. The picture of the chopsticks with 大 is cut into his stone 箸 later. Nagi's sail carries 山は高い。川は大きい。 where it can be read at leisure.
- **Act III:** thank you for the envelope and for lending out her heartbeat in III-3; its red rings come back in `holdStill`. One small thing would help E2: in III-1 let Beru tap a wheel of the car with a little hammer, once.
- **Engine:** seasons per reveal channel (§6); `player.scale` that feeds nav speed and camera; `input` event for "pointer still".
- **Interface:** the strip (§0), hand cursor, the label for 手紙 with exactly the look of all others, reading cards.
- **Characters:** all acts I need exist (`mitten`, `holdOut`, `give`, `bow`; fox `sneeze`, `cough`, `bow`, `paw`, `flat`). What is missing: the fox as a folded sheet with the page's UVs, from the start. Everything in IV-4 hangs on this one model. If it turns out too hard: seven hinged flaps over a hidden page, cut under the flash of light of beat 14.
- **Audio:** almost all of it is there: the themes `seasons steles elders letter credits`, the cues `twist fold unfold delivered`, and `hush(0, 0.4)` for every "all sound stops" in this act. Missing, most wanted first:
  1. **One note per word** for the reading (§4.6): a call that plays note *i* (0 to 67) of `BOX`, twice through, always at its exact pitch. (`rin` picks its own note, `cue('word')` stops climbing after eight.)
  2. `touch`: D A B as one soft chord, held 3 s (§4.2, beat 7).
  3. `seasons`: a mood `all`, the four seasons at once (§1.7). Until then: `mood()` = the season of the quarter she stands in, and `mood('')` after the last tree, the whole year in turn.
  4. `elders`: moods `apart` (each tune in its own time) and `together` (your E3). "They always did" is exactly this scene.
  5. Effects: `heart` (one low beat; III-3 needs it too), `shrink` (the world gets smaller, everything slides up), `freeze` (ice running over a pond), `roll` (something heavy on ice), `melt` (lines that let go of a stone in water), `plank` (a seesaw tips). Nagi's laugh needs nothing: seven `say` (river), faster and faster.

---
## 10. The model of IV-1 and IV-2, tested

Plain JavaScript, no dependencies. `init`, `moves(state) → [label, next]`, `goal`. Port it to TypeScript as the truth of the two scenes: the world is drawn from the state, never the other way round, and `tools/bot.mjs` can walk it. I ran a breadth-first search over it (every reachable state, forwards from the start and backwards from the goals).

| | reachable states | goal states | dead ends | shortest | random clicks, median |
|---|---|---|---|---|---|
| garden | 1,109 | 4 | **0** | 18 | about 1,250 |
| steles | 82,724 | 84 (7 kinds) | **0**, and every move that is not a gift can be undone by one move on the spot | 12 | about 1,400 |

To check a change, run this over it (garden: under a second; steles: a few seconds):
```js
function check(m) {                                             // m = garden or steles
  const seen = new Map([[m.key(m.init()), m.init()]]), back = new Map(), goals = [];
  for (const [k, s] of seen) {                                  // a Map can grow while we walk through it
    if (m.goal(s)) goals.push(k);
    for (const [, n] of m.moves(s)) { const nk = m.key(n); if (!seen.has(nk)) seen.set(nk, n); if (!back.has(nk)) back.set(nk, []); back.get(nk).push(k); }
  }
  const ok = new Set(goals), todo = [...goals];
  while (todo.length) for (const p of back.get(todo.pop()) ?? []) if (!ok.has(p)) { ok.add(p); todo.push(p); }
  return { states: seen.size, goals: goals.length, deadEnds: seen.size - ok.size };
}
```

```js model
// IV-1. Places: A south and east bank, I islet, W west bank, N ledge, T screen. One leaf per season.
const NEAR = { S: 'SEWN', E: 'ESNW', W: 'WSNE', N: 'NESW' };
const seasonOf = (t, q) => { for (const z of NEAR[q]) if (t[z]) return t[z]; return ''; };
export const garden = {
  init: () => ({ t: { S: '', E: '', W: '', N: '' }, hand: '', at: 'A', awake: false, mark: false, planted: false, fruit: 'tree', got: '' }),
  key: (s) => JSON.stringify([s.t, [...s.hand].sort(), s.at, s.awake, s.mark, s.planted, s.fruit, [...s.got].sort()]),
  goal: (s) => s.at === 'T' && new Set([...'SEWN'].map((q) => seasonOf(s.t, q))).size === 4,
  moves(s) {
    const out = [], win = seasonOf(s.t, 'S') === '冬', E = seasonOf(s.t, 'E'), has = (w) => s.got.includes(w);
    const add = (label, d) => {
      const n = { ...s, ...d };
      if (n.fruit === 'atBear' && seasonOf(n.t, 'W') === '春') n.fruit = 'eaten';               // he wakes hungry; the tunnel is free for good
      out.push([label, n]);
    };
    const pick = (w) => ({ hand: s.hand + w, got: s.got + w });
    if (s.at === 'A') add('turn the plate', { awake: !s.awake, ...(has('冬') ? {} : pick('冬')) });
    for (const z of { A: 'SE', I: '', W: 'W', N: 'N', T: '' }[s.at]) {
      for (const w of s.hand) add(`hang ${w} on ${z}`, { t: { ...s.t, [z]: w }, hand: s.hand.replace(w, '') + s.t[z] });
      if (s.t[z]) add(`take ${s.t[z]} off ${z}`, { t: { ...s.t, [z]: '' }, hand: s.hand + s.t[z] });
    }
    if (s.at === 'A' && win && !s.mark) add('crystal on 水', { mark: true });                      // 水 → 氷, once; later winters freeze by themselves
    const ice = win && s.mark;
    for (const [a, b, open] of [['A', 'I', ice], ['A', 'W', ice], ['I', 'W', ice], ['W', 'N', s.fruit === 'eaten'], ['N', 'T', seasonOf(s.t, 'N') === '夏']])
      if (open) { if (s.at === a) add(`go to ${b}`, { at: b }); if (s.at === b) add(`go to ${a}`, { at: a }); }
    if (s.at === 'I' && !has('春')) add('pick 春', pick('春'));
    if (s.at === 'A' && !s.planted && E === '春') add('sow', { planted: true });
    if (s.at === 'A' && s.planted && E === '春' && !has('夏')) add('pick 夏', pick('夏'));
    if (s.at === 'A' && s.planted && E === '夏' && !has('秋')) add('pick 秋', pick('秋'));
    if (s.at === 'A' && s.planted && E === '秋' && s.fruit === 'tree') add(ice ? 'persimmon: slides' : 'persimmon: plop', ice ? { fruit: 'atBear' } : {});
    return out;
  },
};

// IV-2. '' = empty recess. how-words 小 小 大 低 高, where-words 上 中 下, thing-words 山 木. order 0: 山の _ に 日が ある, 1: 日の _ に 山が ある
export const steles = {
  init: () => ({ A: '小', B: '小', C: '大', W: '', M: '低', how: '', noun: '山', spare: '木', moon: '上', sun: '下', order: 0, where: '', at: 'west', k: 0 }),
  key: (s) => [s.A, s.B, s.C, s.W, s.M, [...s.how].sort().join(''), s.noun, s.moon, s.sun, s.order, [...s.where].sort().join(''), s.at, s.k].join('|'),
  size: (s) => (s.B === '小' ? 'tiny' : s.B === '大' ? 'giant' : 'normal'),
  sunStone: (s) => s.M === '高' && s.moon !== '' && !(s.noun === '山' && s.moon === '上'),         // readable: moon is somewhere, but not on top of it
  sunUp: (s) => (s.order === 0 && s.sun === '上') || (s.order === 1 && s.sun === '下'),
  goal: (s) => s.at === 'top' && steles.sunStone(s) && steles.sunUp(s) && s.C === '大',
  moves(s) {
    const out = [], size = steles.size(s);
    const add = (label, d) => {
      const n = { ...s, ...d };
      if (n.A === '大' && n.k === 0 && steles.size(n) !== 'tiny') { n.k = 1; n.how += '高'; }      // the small stone is a giant: he hands her 高い
      if (n.A !== '大' && n.k === 1) { n.k = 2; n.where += '中'; }                                 // small again: he opens his fist, 中
      if (d.M !== undefined || s.at === 'top') n.at = n.M === '高' ? 'top' : 'east';               // whoever changes the mountain stands on it
      out.push([label, n]);
    };
    const how = (st) => {
      if (s[st]) add(`${st}: ${s[st]} out`, { [st]: '', how: s.how + s[st] });
      for (const w of new Set(s.how)) add(`${st}: ${w} in`, { [st]: w, how: s.how.replace(w, '') + s[st] });
    };
    const reach = size === 'giant' ? (s.at === 'east' ? 'B' : '') : s.at === 'west' ? 'AC' : s.at === 'top' ? 'M' : size === 'tiny' ? 'BC' : 'BCWM';
    for (const st of reach) how(st);
    if (s.at !== 'top' && (size === 'giant' || (size === 'tiny' ? s.C === '小' : s.C !== '大'))) add('cross the river', { at: s.at === 'west' ? 'east' : 'west' });
    const place = (slot, name) => {
      if (s[slot]) add(`${name}: ${s[slot]} out`, { [slot]: '', where: s.where + s[slot] });
      for (const p of s.where) add(`${name}: ${p} in`, { [slot]: p, where: s.where.replace(p, '') + s[slot] });
    };
    if (s.at === 'east' && size === 'normal') { place('moon', 'moon'); add(`moon: ${s.noun} → ${s.spare}`, { noun: s.spare, spare: s.noun }); }
    if (s.at === 'top' && steles.sunStone(s)) { place('sun', 'sun'); add('sun: roll 山 and 日 round each other', { order: 1 - s.order }); }
    return out;
  },
};
```
