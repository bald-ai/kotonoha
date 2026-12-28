# ACT I · STONE: the Prologue and scenes 1-1 to 1-5

Owner: Act I designer. Wed 23 Dec 2026, 07:25. In step with VISION v2.1, STORY v1.4, LANGUAGE v2, ART-DECISION, GATE B4 B5 B6 B11 B19.
Coordinates, cameras, walkable areas, timbers and pebbles are also in [`act1/layout.json`](act1/layout.json). Import them, don't retype.
Every perspective trick was projected from its real camera before it went in here. Grey-box pictures: [1-1](act1/s1.png) · [1-2](act1/s2.png) · [1-3](act1/s3.png) · [1-4](act1/s4.png) · [1-5](act1/s5.png). `s11.arrive` and the like are line ids in STORY §3.

| Here | engine | lang | audio | Spine |
|---|---|---|---|---|
| P One Letter Left | `prologue` | `prologue` | `prologue` | yes |
| 1-1 The Smallest Stone (trailhead), sign on the card 山 | `a1s1` | `a1.trailhead` | `trailhead` | yes |
| 1-2 Two Who Never Met (shrine), 明 | `a1s2` | `a1.shrine` | `shrine` | yes |
| 1-3 The Guard Is Not Tired (grove), 森 | `a1s3` | `a1.grove` | `grove` | yes |
| 1-4 Somebody Has to Hold the Wall (terraces), 田 | `a1s4` | `a1.terraces` | `terraces` | later |
| 1-5 The Gate Has a Question (gate), 門 | `a1s5` | `a1.gate` | `gate` | yes; needs nothing from 1-4 |

**The act in one thought.** Stone people don't talk, they look. *From the right place, everything spells its own name.* First she finds that place (1-1). Then a name is a switch (1-2), a building block (1-3), somebody in a family (1-4), and at last the part that makes a machine run (1-5).
One autumn day goes by: morning, noon and midnight, afternoon, gold, dusk. Behind the gate it is night and rain, and Act II.

---

## 0. Rules for the whole act

### 0.1 Units
Metres. +x right, +z toward the viewer, y up, yaw 0 faces the viewer. `main` shots are in the engine's Shot format. Art may move anything as long as the **Must hold** lines of a scene stay true.

### 0.2 Leaves, and the places where one is missing
| | **Tag** (`sets.ts`) | **Ring** (`hollows.ts`) |
|---|---|---|
| Looks like | a leaf that is missing: dashed outline, warm gold inside, on a string | the same outline, in a ring, a mirror, a frame |
| Asks | *What is this?* | *What should this be?* |
| Answers | at once, every single leaf: right, or not this one | at once: the world obeys |

- **A leaf is never used up.** Putting, planting and joining use copies. `seen → known`. Before that no meaning is shown, only her own guess.
- **Look first.** An empty place clicked with nothing in her hand shows the thing that has lost its word, with the sign lying over it in grey where there is a round stone for it.
- **Right:** 0.35 s after the leaf hangs. It stays for good, gold runs once round its edge, two warm notes, the thing gets its colour, the card says what it means. The last one opens the finale of the place.
- **Wrong:** the thing answers (`no`, per scene), a word she knows does its best to be what she called it (§0.7), the leaf shakes its head and flies back into her hand by itself. Nobody ever says "neither yes nor no", nobody waits until everything is full (stage 6: a real player lost three minutes to that).
- **Who confirms a word?** If it has a place in the scene, that place does. If it has none (明 休 林 森 力 田 好 問 聞 間 開 and compounds), its first real effect does.
- **A sign in a ring that has no use for it:** the same joke, and the leaf pops out at once.
- **Drag, or click the leaf and click the place.** Both always work, wherever she stands: the leaf flies ahead, she follows. In a looking view a leaf dropped on the sign lands in the one place of that view.

### 0.3 The looking stone
A flat stone with **人** carved in it and two worn footprints. Click it: she steps on it and the camera glides to that eye point in 1.2 s. A leaf she holds now grows to the size of the picture and turns see-through, so she can lay the sign over the world. Any walking key, Esc or a click on the edge leaves (0.8 s).
It is also the first clue for 人: *a person stands here*. It can mark "look from here" in all four acts.
Use `Shot.eye` (fixed camera, the lens widens on narrow windows, no parallax) and, for the crack in 1-5, `Shot.slide`. Both are in `src/core/camera.ts`. Never move the camera to fit a window, or the picture falls apart.

### 0.4 How stone people talk
One sign at a time, cut into the ground in front of them, *tok*. It stays there for good. **A word the wind has taken leaves an empty square instead.** They stamp it, look at it, are sad. When she confirms the word, every empty square of that word in the scene fills with its sign at once. So she gives them their speech back, and at the end the ground is written full.
The wind takes only words that nobody is holding. Whoever held on tight still has one, and it is the only spot of colour in a white scene (力 and 好 in 1-4, 好 in 1-5). The small stone never lost 大: he uses both arms for it.
No sounds in this act, no readings, no names. On waking, each of them makes the same gesture: one arm to the fox, then to her. She waves at the fox.

### 0.5 The brush: four times in this act (since 28 December 日 and 月 paint themselves in the sky of 1-2)
On a see-through, leaf-shaped sheet of washi held in front of the world. Every stroke wakes its own piece of the world. That is why it is asked for.

| # | Where | Stroke → what it wakes |
|---|---|---|
| 1 | 山, look A | 1 middle peak · 2 left peak and the foot of the mountain · 3 right peak |
| 2 | 木, look C | 1 the log becomes a bough · 2 the trunk lives · 3 left root · 4 right root |
| 3 | 日, on the sky-mirror | 1 gold along the left of the sky · 2 along top and right · 3 a band of cloud · 4 the horizon, and the sun comes up through it |
| 4 | 月, on the sky-mirror | 1 dusk from the left · 2 stars · 3, 4 two thin clouds, and the moon |
| 5 | 田, with a plough (1-4) | only the two missing strokes, 3 and 4: two paths across a field |
| 6 | 好 (1-4) | only the last stroke: the child's arms |

Any other word can be brushed from its notebook page, never on demand. Skippable.

### 0.6 Joining
Open from the moment 休 is made (1-3): one leaf dropped on another in the hand. `fuse()` knows the pair: the parts slide together and the new leaf is hers. It does not: *tok*, they spring apart (`fuse.no*`). Tags with two slips use `joinKanji()`.
Joins nobody needs, each with a five-second event wherever she is (`fuse.extra`): 山+石 岩 a boulder lands beside her, politely · 火+火 炎 her staff lamp becomes a torch · 人+山 仙 a tiny bearded sage drifts by on a cloud, nods · 火+田 畑 a radish with two legs climbs out of the ground and walks off · 日+木 東 a small sun rises behind the nearest tree.

### 0.7 Word gags
One small effect per word, usable on anything and anyone, her included (≤ 2 s: one mesh, one tween, one sound). For two seconds the thing does its best to be what she called it, then gives up.

| Word | The thing … | Word | The thing … |
|---|---|---|---|
| 山 | grows three peaks and a ring of cloud | 林 森 | gets two trees / too many trees and a bird |
| 川 | squirts three thin jets | 田 | gets a square haircut of young rice |
| 木 | sprouts a sapling; one leaf opens, falls | 力 | grows two stone arms and flexes |
| 人 | gets two legs in straw sandals, runs on the spot, trips | 男 / 女 | gets a moustache / a flower comb |
| 一 二 三 | is hit by one, two, three pebbles: *tok* | 子 | shrinks to half its size, with a rattle |
| 日 | squints: a thumb-sized sun rises behind it | 好 | blushes and leans on whoever is nearest |
| 月 | wears a crescent as a hat | 門 | opens a small door; somebody looks out, shuts it |
| 火 | has a tuft of flame, blows itself out | 口 / 耳 | opens a mouth, *AAA* / unfolds two ears |
| 水 | gets a bucketful from nowhere | 手 | puts out a hand and waves |
| 明 | goes off like a flashbulb | 開 / 間 | opens like a lid / splits in two, light between |
| 休 | sags, snores, wakes up embarrassed | 問 / 聞 | leans in, one eyebrow up / cups an ear |

The fox's own tag takes none of them: it shakes the leaf off (`fox.tag`).

### 0.8 Help from the fox
She sits down, or 45 s pass without progress. **Look:** it trots to the next useful thing, sits, looks at it and back at her. **Think** (click the fox or H): with the inky tip of its tail it draws one small picture on the ground that turns into the sign. **Show** (again): it does the step itself, by accident. Lines: `hint.*`. Progress is a leaf found, a leaf moved, a new view, a ring used, any state change.

### 0.9 Threads
- **She stays paper**, all act. In 1-1, 人 warms only her face and hands (`name.1`). The rest comes with her name in III-4.
- **The lost page** (B19): in 1-1 she shows her blank envelope to the small stone; he turns it over and gives it back upside down. Twice something white makes her run, and it is not the page: a heron (1-1), a sheet stuck to the gate's back (1-5).
- **The cat** (1-2, 1-5) tries to sit on the fox. Cats sit on paper. Nobody comments. *(New, for the story writer: one more fair seed.)*
- **The stone tune.** Every stone person who gets a word back adds one struck note to the music of the act. At the gate they all come, and the tune is complete.
- **Saving:** each numbered state below is a flag; coming back restores the last finished one. Every order of play works.

---

## 1. P · One Letter Left

**Fantasy.** Your last delivery of the night is a letter that nobody can read. Then the wind takes it, and the whole world with it.
**The image.** Fourteen lanterns on the black mountain go out one after another, from the summit down toward you.
**Time.** 1½ to 2 minutes. In full night colour, the best picture in the game.

```
z\x  -17     -12     -7      -2      3       8       13
  -7 |
  -6 |                                             PI
  -4 |        ############         PA
  -2 |        #####H1#####
  -1 |        ############                ##########
   0 |        #########LW#            ML  #####SH###
   2 |#########             BA            ##########
   4 |####H2###                                         H3
   5 |
   6 |                           YO
   8 |
```
| | id | x, y, z | what |
|---|---|---|---|
| YO | `you` | 0, 0, 7 | courier, seen from behind, a dark shape with a red scarf |
| LW | `window` | -6.2, 1.6, 0.8 | the last lit window; a bowl of mandarins and a curl of peel on the sill |
| H1 | `house.last` | -8.6, 0, -1.8 | the last house, 7 x 5, deep snow on the roof |
| H2 | `house.dark` | -14.4, 0, 3 | dark house; curtain with ようこそ |
| BA | `barrel` | -3, 0, 1.8 | rain barrel: 水 |
| SH | `shop` | 8.4, 0, 0.6 | shop front, shutters down; board: コーヒー |
| H3 | `house.right` | 14, 0, 3.4 | dark house, edge of the picture |
| ML | `milestone` | 3.2, 0, 1 | old milestone: 山 |
| PA | `path` | 1.2, 0.2, -4.6 | the mountain path; 14 lanterns zigzag up the backdrop |
| PI | `pine` | 11.4, 0, -5.4 | old pine under snow |

**Shots.** `cover`: close on two mittens and a blank envelope, snow, lantern light. `main` `{ look: [0, 5.2, -4], yaw: 0.0, pitch: 3.4, fov: 30, frame: [27.1, 15.2] }`: she stands small in the middle, seen from behind, hood up; the mountain fills the sky behind the roofs; the lantern path zigzags up it; one window is lit. **Must hold:** all 14 lanterns, the window and she are in one picture.
**Paths.** The street, left and right; the mountain path refuses her until P7.
**Words.** None. The page is unreadable. The signs in the street use only words she will learn: 山 水 ようこそ コーヒー. *Idea for the credits:* this street again. She can read all of it.

### Flow
| State | Trigger | What happens |
|---|---|---|
| P1 cover | start | Mittens, envelope, `cover.title`, `cover.open`. Click: sound may start, the camera draws back behind her: `main`. `pro.1`, `pro.2`. |
| P2 the flap | 3 s | The flap lifts a little by itself. `pro.3`. Click: the page slides out and fills the view, brushed, vertical, a fold across the middle, her thumb on the bottom corner. `pro.4`. Click the page: she turns it upside down, `pro.5`. Touch the fold: `pro.6`. It stays up at least 10 s and one click; at 16 s it sinks by itself. |
| P3 the window | control for the first time | `nud.walk`. Click the lit window: she walks 8 m through the snow, knocks. A shadow leans over the page for a long time (3 s). It shakes its head. The light goes out. |
| P4 lights | 1 s later | At the summit of the mountain a lantern goes out. Then the next one down. Fourteen in 3.5 s, each a little faster. She looks up. |
| P5 the page | wind reaches the street | It stands up in her hands like a flag. Click (or 5 s): she grabs, has it, slap, it is flat on her own face; it peels off and goes up into the dark. The mitten closes on nothing. |
| P6 the wave | page gone | the wow, below |
| P7 white | | 2 s. `pro.7`. `pro.8`. `pro.9`: the wind pulls the scarf uphill like a flag. `pro.10`. She puts the empty envelope into her bag and walks. Footprints of ink. → 1-1 |

**Wow, second by second.** 0.0 the last lantern dies; all music stops on one breath. 0.3 the wind hits: snow flies level, curtains stand straight out. 0.6 the written signs come off curtain, barrel, board and milestone, black like leaves against the sky, and stream up the mountain. 1.0–3.4 the colour goes after them: `drain` from the mountain side across the picture, one clean edge, wet ink running backwards; behind it only paper and line. 3.4 the edge reaches her and breaks around her: the scarf stays red. 3.6 stillness. **Sound:** cue `wind` with a slow drum from P4 on; at 3.6 one high glass note, then nothing until `pro.7`.

**What she thinks.** "An envelope with nothing on it. I'm not supposed to … it opened by itself! — All Japanese. No idea. Upside down? No idea either. — One light left. Even he can't read it. — The lights. They're coming *down*. — No. No, that's my letter!"
**Wrong turns.** She heads for the mountain first: she stops at the milestone, looks at the page, shakes her head, looks back at the window. Dark houses: she knocks, snow falls off the roof onto her hood.
**Help.** The lit window flickers; after 12 s somebody moves behind it.
**Mechanic.** Click a thing and she goes and does what is natural. **Twist:** the thing you look after is taken away.

---

## 2. 1-1 · The Smallest Stone

**Fantasy.** You find out that the landscape is writing.
**The image.** Four black timbers lying about a valley swing into line and are the character 木; and then they really are a tree.
**Time.** 6–8 min. First flood under one minute into the scene, under three minutes from the start of the game.
**Who.** One stone person: the small stone, an egg under a mop of moss, 40 cm. **She never sees him move.** Whenever the camera comes back he is simply in the next place, in a new pose.

```
z\x  -20     -15     -10     -5      0       5       10      15      20
 -16 |                      ###############################
 -14 |                      ###############################
 -13 |                      ###############################
 -12 |                      ###############k2##############
 -10 |                            ~~~~~~~~~~~~~~~~~~~
  -8 |                            ~~~~~~~~~~~~~~~~~~~
  -7 |     SE                     ~~~~~~~~~~~~~~~~~~~
  -6 |                            ~k3~~~~~~~~~~~~~~~
  -4 |                    LC       ~~~~~~~~~~~~~~~~~    TR
  -2 |             k1        t3    ~~~~~~~~~~~~~~~~~              EX
  -1 |             l3              ~~~~~~~~~~~~~~~~~
   0 |                             ~~~~~~~t2~~~~~~~~
   2 |                t1           ~~~~~~~~~~~~~~~~~ HE
   4 |                             ~~~~BR~LB~~~~~~~
   5 |                              ~~~~~~~~~~~~~~~        m3
   6 |               LA          m2 ~~~~~~~~~~~~~~~
   8 |          SP                  ~~~~~~~~~~~~~~~
  10 |  IN   m1                   l2~~~~~~~~~~~~~~~
  11 |                              ~~~~~~~~~~~~~~~
  12 |                               ~~~~~~~~~~~~~~
  14 |                               ~~~~~~~~~~~~~
```
| | id | x, y, z | what |
|---|---|---|---|
| IN | `spawn` | -18.5, 0, 10 | arrival |
| m1 | `mile.1` | -15.5, 0, 9.2 | milestone 一 |
| SP | `signpost` | -13.6, 0, 7.6 | stone signpost, three carved arms: 山 up, 川 right, 木 far right |
| LA | `look.A` | -10.5, 0, 6 | looking stone (人 carved in it); the fox sits here at first |
| k1 | `small.A` | -11.9, 1.2, -3 | the small stone, on a boulder, looking at the mountain, three points: head and two arms |
| t1 | `tag.A` | -9.9, 1.15, 2 | tag on a stake |
| m2 | `mile.2` | -3.2, 0, 6.6 | milestone 二 |
| l2 | `leaf.kawa` | -2.4, 0, 8.8 | leaf 川, caught in the reeds |
| BR | `bridge` | 0.4, 0.7, 3 | red bridge, broken: planks from x -1.6 (y 0) to 2.6 (y 1.4). 川 carved in its first post |
| LB | `look.B` | 2.2, 1.4, 3 | looking stone on the broken end |
| t2 | `tag.B` | 2.75, 2.35, 1 | tag on the last railing post |
| k2 | `small.B` | 3.1, 5, -11.6 | the small stone, sitting IN the notch of the dry middle fall, enjoying the view |
| LC | `look.C` | -7.5, 0, -3.5 | looking stone, faces east |
| t3 | `tag.C` | -5.6, 1.55, -2.7 | tag on a dead twig |
| k3 | `small.C` | -1.9, 1.55, -5 | the small stone, on a white rock, stiff as a tree, arms slightly down |
| l3 | `leaf.ki` | -12, 0, -0.4 | leaf 木, carried round a 2 m circle by a beetle |
| TR | `tree` | 11.5, 0.6, -3.5 | black dead trunk, later the maple |
| HE | `heron` | 9.4, 0.4, 2.6 | white heron, folded on one leg |
| m3 | `mile.3` | 13.4, 0.8, 4.4 | milestone 三; at the end the small stone stands on it: 大 |
| EX | `exit` | 17.5, 2, -2.6 | eight steps and a torii |
| SE | `secret` | -17, 0, -7.5 | mossy looking stone: dolmen seen end-on = 石 |

**Shots.** `main` `{ look: [0, 4.6, -6], yaw: 0.0, pitch: 8.7, fov: 31, frame: [41.9, 23.6] }` · `falls` `{ look: [3, 2.6, -12], yaw: 0, pitch: 4, frame: [15, 8.4] }`
look A: eye (-10.5, 1.45, 6) → (-11, 14.9, -194), fov 13 · look B: eye (2.2, 2.85, 3) → (3, 2.6, -12), fov 34 · look C: eye (-7.5, 1.45, -3.5) → (2.5, 3.85, -3.5), fov 34

**Paths.** The left bank, up to x -5 until 山 is back; the broken bridge; a side path to look C. The right bank only over the mended bridge (木).

**The three pictures**
- **山:** the far mountain has three peaks at (-27, 18), (-11.4, 34), (7.2, 20), all at z -194. In front, on a boulder, the small stone: head and two arms, three points as well. *Must hold:* the whole mountain is visible in `main`, too; the cliff stays under 0.8 m left of x -7, or it hides the right peak from look A.
- **川:** three notches in the cliff (z -11.8, lip y 5.5), shaped by the strokes of 川: left fall (1.0, 4.7) → (0.2, 0.3), middle (3.1, 4.9) → (3.2, 0.9), right (5.6, 5.5) → (5.8, -0.5). The middle one is dry: the small stone sits in the notch like a plug in a bath, enjoying the view.
- **木:** four pieces of dead wood, solid black in a white world. They are cut from the strokes of 木 along the lines of sight from look C: take the full-size tree on the plane x = 11.5 (8.4 m tall, foot at y 0.6, trunk at z -3.5) and pull each stroke toward the eye, `P = E + (G − E) · d / 19`.

| Timber | stroke | d | lies at | thick | from the main camera it looks like |
|---|---|---|---|---|---|
| T1 | 1 bough | 5.6 | x -1.9, y 2.9, z -4.5 to -2.6, on two white rocks | 0.25 | a stub, end-on |
| T2 | 2 trunk | 19 | x 11.5, y 0.6 to 9 | 0.84 | a dead tree without a crown |
| T3 | 3 left root | 14.5 | x 7, y 5.1 → 2.1, z -3.7 → -6.2, a drifted mast on a gravel bar | 0.64 | a leaning pole |
| T4 | 4 right root | 3.4 | x -4.1, y 2.3 → 1.6, z -3.5 → -2.8, across a white rock | 0.15 | a twig |

*Must hold:* nothing white in front of a timber as seen from look C; in look B the timbers may touch the edge of the picture but never cover a fall.

### Words
| Word | Situation 1 | Situation 2 | Confirmed |
|---|---|---|---|
| 山 | signpost arm pointing up; the small stone makes three points at the mountain | look A: the sign lies exactly on three peaks | 1-1, alone |
| 川 | arm pointing at the water; first post of the bridge | look B: three falls | 1-1, set |
| 木 | arm pointing at the dead trunk; the small stone, stiff, arms slightly down | look C: the timbers | 1-1, set |
| 人 | on every looking stone, under her own feet | the small stone points at her; the leaf is on her own back | 1-1, set |
| 一 二 三 | milestones along the path | one, two, three pebbles on top of them | by walking past |
| 大 | the small stone, both arms wide, looking *down the river*. He never let go of this word | | not here: stays a riddle until II-2 |

### Flow
| State | Trigger | What happens |
|---|---|---|
| 1 arrive | scene opens | She walks in to (-14.6, 9). Paper, ink lines, one red scarf (`act1.open`). Milestone 一. At the first bend, on a flat stone, sits a paper fox and looks at her as if she were late (`fox.meet`). East of x -5 no path is drawn yet: her staff pokes into blank white and she stops. |
| 2 two leaves | she is within 6 m of the fox | A leaf comes down between them. It has **two** signs; it turns, we never see which. She reaches for it. The fox snaps it out of the air and eats it (`fox.leaf`). Pause. With its nose it pushes another leaf across to her boots and looks away (`acc.1`): **山**. |
| 3 look A | click leaf or stone | The fox makes room. She steps onto the looking stone, picks the leaf up. The mountain fills the view. On a boulder in front of it sits something small and mossy (`s11.arrive`). She bows; it opens one eye (`s11.bow`), looks up at the mountain, lifts its two arms: three points. It stamps, *tok*: an empty square. It looks at the square. A blank tag flutters on a stake (`nud.tag`, `nud.hang`). |
| 4 hang | 山 dropped anywhere | One tag, one leaf: the wind comes, content. |
| 5 brush 山 | at once | Three strokes on the washi leaf, right over the peaks. The last one lets go of the colour: `name 山` from the middle summit. The ground is drawn, an ochre path runs to the bridge, a thin one to look C. |
| 6 he has it back | flood done | The empty square fills: 山. He opens the second eye. *Tok*: 山. *Tok*: 山. He is beside himself. One arm to the fox, one to her. Then he wants to cut what the fox *is*: lifts his arm, stops, looks under every leaf, has nothing. She shows him the envelope: he turns it over twice and gives it back upside down. Act card (idea: number the acts 一 二 三 四; she can already read three). |
| 7 free | | Leaves: **川** in the reeds; **木** walks about on a beetle (click: it stops, lets go, looks at her, walks on with an empty back); **人** has been stuck to her own bag since state 1 (click herself: she turns round after it like a dog after its tail). Tags at look B and look C. When one of them has a leaf, the breeze runs to **her**: the end of her scarf is a blank tag, too. The small stone is wherever she looks: in the notch at look B, on a white rock at look C. |
| 8 judged | three tags full | `nud.wind`. Not right: the heron tucks its head under its wing · the beetle falls on its back, gets up · then help. |
| 9 river | right | Shot `falls`. The left fall runs. The right fall runs. In the middle the water rises behind the small stone. His cheeks fill, he holds. One long chord waits with him. Click (or 5 s): she throws a pebble, *tok*, and he flies out like a cork, 1.6 s through the air, lands in the pool, a jet of water from the top of the moss, and stays there on his side with three fingers in the stream. *Tok*: 川. The middle fall comes down. `name 川` from there. |
| 10 tree | after 9 | Camera to look C. **Brush 木** over the timbers. Then the wow. `name 木` from the crown. A root grows out of the bank and closes the gap in the bridge (x 2.6 → 8.2, z 3). |
| 11 her | after 10 | The wind turns round and brings a few hundred red leaves across the water. They circle her twice. Where they touch, her face and hands grow warm. The rest stays paper. She looks at her hands. `name 人`, `name.1`. |
| 12 on | free | The heron: something white, folded, by the water. She runs. It unfolds its neck, looks at her, flies. On milestone 三 stands the small stone, both arms wide, looking down the river: **大** (`s11.big`). A copy of it goes into her bag. Steps, torii → 1-2 |

**Wow (state 10).** 0.0 last stroke: the four pieces are swapped for the one real tree. From look C the picture does not change at all, so nobody notices. 0.5 the camera starts to walk round to `main` (4 s). She waits for the pieces to slide apart, as they did before. They don't. It is one tree, from everywhere. 1.5 buds. 2.0 the crown bursts open, vermilion, from the middle out. 2.6 the root. 4.5 red runs through every tree and all the grass; leaf storm. **Sound:** a deep creak of wood at 0.0, then a rising row of single plucked notes with the camera, and at 2.0 the first full chord of the game (cue `colour`).
**Laugh:** the eaten leaf; the cork. **Tender:** 人.

**What she thinks.** "White. Only my scarf … A paper fox. It *ate* that! — Three lines, tall one in the middle … oh! It *is* the mountain. And that little one is doing it, too. — A broken bridge. Two waterfalls and somebody sitting where the third should be. — Junk wood. I step on the stone and … no way. — One tag left, and it's on *me*? — I have a leaf on my back! How long … — That sign was on every stone I stood on. It's me. A person."
**Wrong turns.** *木 on herself* (it does look like a person with arms): it waits like any leaf, the set shivers. The stones under her feet say 人. *山 where 川 should go* (three strokes each): 山 is known, so the post grows three peaks and a cloud for two seconds. *Looks for a way across first:* the water is blank paper; her boot goes in, she shakes it.

**Help**
| Stuck at | Look | Think | Show |
|---|---|---|---|
| no view found | sits on the nearest looking stone | draws two boots, then an eye | steps on it, she follows |
| a leaf missing | next to the reeds / behind the beetle / paws at her bag | draws a leaf on that thing | brings it |
| set not right | looks from a tag to what is in its view | draws the thing; it turns into the sign | hangs one right leaf |
| plug in the notch | flicks a tiny pebble with its tail | a cork in a bottle | he sneezes and flies by himself |

**New:** stand in the right place, hold the sign against the world. Taught by a leaf that lies on the stone: picking it up *is* the lesson. **Twist:** first the sign is simply there (山), then a stroke is missing (川), then it is only true from one place (木), then it is on you (人).
**Colour.** Paper → blue mountain, pale gold sky → deep blue water → vermilion and moss everywhere. Morning.
**Secret.** Mossy looking stone at (-17, -7.5): what looks like a heap of rubble from `main` is, seen end-on, a slab, a slanting leg and a square boulder: **石**. Later 山 + 石 = 岩.

---

## 3. 1-2 · Two Who Never Met

> **Rebuilt on 28 December 2026**, after the first real player got lost here (`/home/claude/mail/stage6.md`). What stands below is the first plan; the image, the two keepers, the pebbles and the door are still the same, the flow is this one. Code: `a1s2.flow.ts`, one getter `step` decides everything.
>
> | step | ribbon | what is open | what happens |
> |---|---|---|---|
> | sun | Put the leaf into the sky. | **the sun's place in the sky**, left of the gate: leaf-shaped, as large as the sun; in it stands for a moment, in grey, a drawn sun that becomes 日 | 日 anywhere into the sky: the sign paints itself over the whole sky in four strokes, the leaf itself becomes the sun, colour, the round one wakes, the cat gets up |
> | moon | There is another leaf. Take it. / Put it into the sky, too. | the moon's place, right of the gate | night, stroke by stroke; the round one fills the cup and falls asleep, the thin one wakes: they never see each other |
> | sand | Take the big sign off the sand. | the sign that the pebbles write with their shadows: 水 by night, 火 by day | one click pulls it off, as tall as the gate; the sand is empty |
> | hour | Keep it. Now make it day again. | the sun's place once more (or the moon's) | 日 a second time: a word is a switch |
> | four | Give the four things on the step their leaves. + rule: Every sign is a small picture. Find the thing it shows. | over cup, bowl and both stones, after each of them has stirred once | **the first real riddle: the rule is said, the answer never.** The things themselves look like their signs: the round one has one rope around his belly (日), the thin one is a crescent with two (月), the flame has a spark on either side (火), the cup runs over in the middle and to both sides (水). Every leaf is answered at once; twelve wrong pairs have a joke of their own (`sulk`); after two wrong leaves at the same thing its own sign shimmers there, in grey, for two seconds |
> | push | The door needs two. Wake the other stone. | the place of the other light | whoever is awake pushes: a hand's breadth, light behind it; the other one sleeps with the forehead on the door |
> | two | Wake both stones at the same time. + rule: Two signs side by side make a new one. | **both places at once**; nobody puts the leaves for her | the two leaves cross the sky towards each other, become 明, and the picture itself is the sign: day on the left, night on the right |
> | door | Go through the door. | nothing | the mirrors are a toy (川, 火, 水), 東 waits on the mossy stone |
>
> No brush in this place any more, no looking stone before the end, nothing on the mirror until the door is open. Old climbs (rc9) open at the right step: `test/saves-open/i2-rc9-*.json`.

**Fantasy.** You hold day and night in your hands like two coins.
**The image.** The sky parted down the middle: day on the left, night on the right, sun and moon looking at each other. The whole sky is the character 明.
**Time.** 8–10 min.
**Who.** The day keeper, round and squat, wakes with the sun. The night keeper, tall and thin, wakes with the moon. They share a doorstep and have never met. In the last moment of every night she lights a small fire on it, for whoever sits over there by day. In the last moment of every day he fills a cup with water. Neither knows who the other is. **So all day long a fire stands on the step, and all night long a cup of water.** That is the clue; keep it clean.

```
z\x  -20     -15     -10     -5      0       5       10      15      20
 -16 |#################################################################
 -14 |#################################################################
 -13 |#############################DO#MI###############################
 -12 |                      KS                  KM
 -10 |                           CU        FI
  -8 |      PI                        ST
  -7 |
  -6 |
  -4 |
  -2 |
  -1 |                  SE     ...............
   0 |           CA        .......................         SU
   2 |                   .............FS............
   4 |                  .............................
   5 |                  ..............l1.............
   6 |                  .............................
   8 |                   ...........................
  10 |                     .......................
  11 |    IN                   ...............
  12 |
  14 |
```
| | id | x, y, z | what |
|---|---|---|---|
| IN | `spawn` | -17.5, 0, 10.5 | arrival under the torii |
| l1 | `leaf.hi` | 0, 0, 5 | leaf 日, in the middle of the raked sand; paw prints lead to it |
| FS | `stones` | 0, 4.2, 2.3 | 59 floating pebbles |
| MI | `mirror` | 0, 9.4, -12.6 | sky-mirror, 3.4 m, bronze, a ring in its centre; click from anywhere, she lifts the leaf from ST |
| ST | `steps` | 0, 0.6, -8.4 | six steps up to the terrace (y 1.2) in front of the door |
| DO | `door` | 0, 1.2, -12.9 | stone door, two leaves 3.6 x 5 m; left handle carved 日, right handle 月 |
| KS | `keeper.day` | -6.4, 1.2, -11 | day keeper on his seat: round, squat, 1.3 m; tag on a cord |
| KM | `keeper.night` | 6.4, 1.2, -11 | night keeper on her seat: tall, thin, leaning back like a crescent, 1.9 m; tag on a cord |
| CU | `cup` | -3.4, 1.2, -9.9 | stone cup, 0.6 m; tag |
| FI | `fire` | 3.4, 1.2, -9.9 | fire bowl, 0.8 m; tag |
| CA | `cat` | -13, 0.6, 1 | the cat, under a little roof, sitting on leaf 月 |
| SU | `sunspot` | 13, 0.5, 1 | flat warm rock: where the cat goes by day |
| SE | `secret` | -9, 0, -1 | mossy looking stone, looks north-west: the sun behind the pine = 東 (only by day) |
| PI | `pine` | -16.4, 0, -8.4 | the pine |

**Shots.** `main` `{ look: [0, 4.4, -5], yaw: 0.0, pitch: 11.3, fov: 31, frame: [43.2, 24.3] }` · `crane` `{ look: [0, 0, 4], yaw: 0, pitch: 46, fov: 30, frame: [31.6, 17.8] }` · `mirror` `{ look: [0, 8.6, -12.6], yaw: 0, pitch: 2, frame: [16, 9] }` · `step` `{ look: [0, 3, -11], yaw: 34, pitch: 9, frame: [22, 12.4] }` (from the side, past the pebbles)
**Must hold:** at least a quarter of `main` is sky; both keepers, cup, fire, door, mirror and cat are visible in it; the sun rises top left, the moon top right, the order in 明.

**Paths.** The whole court, sand included (footprints stay); steps and terrace; the passage behind the door at 明.

**The floating pebbles.** 59 flat pebbles (radius 0.36, thickness 0.14, one instanced mesh, still) hang in the air over the raked sand. They look like nothing. Under the sun their shadows lie on the sand as **火**. Under the moon the same pebbles write **水**. This is real geometry with one shadow-casting light, not a decal. It was calculated, and checked from `main` and `crane`. Positions are in `layout.json`.
Light: `sunPitch` 38 for both; `sunYaw` -134 for the sun, +134 for the moon. At any other angle the shadows are a loose swarm. *Must hold:* the sand is flat from x -8 to 8, z 0 to 11, with at least one shadow texel per 3 cm there.

### Words
| Word | Situation 1 | Situation 2 | Confirmed |
|---|---|---|---|
| 日 | in the mirror: the sun comes up | carved on the left door handle, where the day keeper pushes | set |
| 月 | in the mirror: the moon comes up | carved on the right handle, where the night keeper pushes | set |
| 火 | the sand writes it only by day, and all day a *fire* burns on the step, the cup is dry | in the mirror: the sky burns | set |
| 水 | the sand writes it only by night, and all night a full *cup of water* stands there, the bowl is cold | in the mirror: the sky is the sea | set |
| 人 (known) | each of them, to the other's empty seat: 人？ | | |
| 明 | made of 日 and 月 | bright, no shadow anywhere | by its effect |

### Flow
`sky` = none · day · night · both (and short visits: fire, sea, stars). `cat` = seat · sunspot · wall.
| State | Trigger | What happens |
|---|---|---|
| 1 arrive | | No sun, no shadows, everything flat. Both keepers asleep, a dry cup and a fire bowl on the step. The fox trots straight across the perfectly raked sand, sits down in the middle next to a leaf and notices its own paw prints. |
| 2 日 | click leaf | She has to cross the sand as well. *Krsh, krsh.* Leaf 日. The ring in the mirror glints. |
| 3 mirror | a leaf dropped on the mirror | She climbs the steps and lifts it up on her staff. 日 and 月 the first time: **brush** on the disc, each stroke paints the sky. After that a change of sky takes 2 s and can be repeated as often as she likes. |
| 4 day | 日 | The wow, first half. Then shot `step`: the day keeper wakes, pats the warm stone. A small fire is burning on the step. He warms his hands, looks at the other seat: somebody there, fast asleep. He cuts **人？** (`s12.arrive`). Stamps two empty squares: his word, and whatever that warm thing is called. The cat gets up, walks across the sand, right through the sign, and lies down on the warm rock. On its old seat lies leaf 月 with a dent in it. |
| 5 peel | click the sign on the sand | She takes one corner and pulls it off like a sticker: leaf 火. |
| 6 night | 月 | Shadows swing across: 水. In the last light the day keeper quickly fills the cup, and is asleep before he has straightened up. The fire sinks and goes out. The night keeper wakes, finds the cup, takes one sip, looks at his seat. **人？** (`s12.miss`) Two empty squares. Peel: leaf 水. The cat is a pair of eyes on the wall. Whenever it turns day again, she lights the fire first and drops off over it, and the cup is dry. |
| 7 play | other leaves in the mirror, 6 s each, then the last real sky returns | **火** flames for clouds, the cat fans itself. **水** the sky is the sea seen from below, koi glide over the roof. **川** the Milky Way: in Japan it is called the river of heaven (secret). Anything else: a word gag on the disc. |
| 8 judged | four tags: both keepers, cup, fire | Not right: the cat yawns · one pebble turns over in the air · then help. |
| 9 given back | right | 火: the bowl flares, then twelve lanterns along the wall light one by one. 水: the cup runs over, down the steps, a blue ring round the sand. 日, 月: gold and silver on the two. All empty squares fill. |
| 10 the door | from now on | Whoever is awake goes to their handle and pushes. A finger's width. It needs two. They look over at the other handle, at the heap snoring in the other seat, give a little push at the air in that direction. **人？** Change the sky: the pusher falls asleep with the forehead on the door; now the other one gets up and tries. |
| 11 two rings | both have tried, or 20 s | A line of light runs down the mirror. It opens like a folding altar: two halves, two rings. |
| 12 明 | 日 and 月 in the two rings (in the wrong order they hop over each other) | The wow, second half. |
| 13 out | door open | A passage full of light. Behind her two people share a fire and a cup of water. → 1-3 |

**Wow, first half (state 4).** 0.0 last stroke, the disc turns gold. 0.4 the sun comes up over the wall, and in the same instant everything has a shadow, long and thin. 0.4–2.9 `sunPitch` 8 → 38, `sunYaw` -160 → -134; the camera cranes up; 59 shadows race over the sand like starlings, thicken, turn … 2.9 and lock: 火. Hold. **Sound:** dry rattle of pebbles following the swarm, ending in one struck stone (`chime`); then the day tune starts, flute.
**Wow, second half (state 12).** 0.0 day and night run into the sky from the middle outward, one to each side. 1.2 sun left, moon right. The pebbles have no shadow at all. 1.8 both keepers open their eyes, and each sees that the other seat is awake. One second of nothing. He looks at the fire. She looks at the cup. He picks up the cup and holds it out. She picks up the fire and holds it out. **人.** No question mark. (`s12.meet`) They bow, both at once, both too deep: heads together, *tok*. 7.0 they go to their handles. 8.0 light. **Sound:** the day tune (flute) and the night tune (koto) were two halves of one tune all along; here they play together for the first time.
**Laugh:** the cat; the forehead on the door; *tok*. **Tender:** cup and fire.

**What she thinks.** "Pebbles. In the air. Sure. — There's a leaf under that cat. She won't move. — A big dull mirror, one leaf … THE SUN. — Look at the shadows! — She's gone to lie in the sun. Of course she has. — So I can make it night? — There's a fire when the sun comes up, and water when the moon does. He leaves it for her. She leaves it for him. They don't *know*? — The door needs two, and there's only ever one. *Both.* Can I have both?"
**Wrong turns.** *Clicks the cat* again and again: it blinks slowly, purrs, kneads the leaf. *Hangs 日 on a keeper first:* fine, it waits; the mirror still wants something. *Swaps 火 and 水:* silence. In the mirror each one shows what it is. *Two suns in the two rings:* very hot for two seconds, everybody fans, one leaf drops.

**Help**
| Stuck at | Look | Think | Show |
|---|---|---|---|
| mirror | sits on the steps, looks up | draws a disc with a leaf in it | puts 日 in |
| the cat | sits down next to her; she tries to sit on it | sun, warm rock, cat | puts 日 in |
| 火 / 水 | looks from the sand to the step | flame → 火 / drop → 水 | hangs one |
| the door | looks from one keeper to the other | sun and moon side by side, an eye open under each | puts 日 in the left ring |

**New:** the ring. *What should this be?* Taught by a huge dull disc, one leaf, and a sunrise. **Twist:** two words in one frame.
**Colour.** Paper without shadows → gold, long blue-violet shadows → indigo and silver → both at once.
**Secrets.** 東: the mossy stone at (-9, -1), by day only: the sun stands exactly behind the pine (*tradition*, not history). The Milky Way. Small comedy: whenever the fox sits still for 8 s the cat comes and tries to sit on it.

---

## 4. 1-3 · The Guard Is Not Tired

**Fantasy.** You plant words and a forest comes up.
**The image.** You ride a stone up through a forest that is growing under your feet, and in the middle of it a tiny volcano is asleep, snoring smoke rings.
**Time.** 8–10 min.
**Who.** The guard: a slab, 2.8 m, tiny feet, a groove down his back exactly as wide as a tree. And a hill with a short temper.

```
z\x  -20     -15     -10     -5      0       5       10      15      20
 -22 |#################################################################
 -20 |                                       EX
 -19 |
 -18 |                                            EC
 -16 |
 -14 |############################b3###################################
 -13 |
 -12 |                                R3
 -10 |
  -8 |
  -7 |                                VO
  -6 |
  -4 |                     R1                    R2
  -2 |                                LS
  -1 |                            b2
   0 |==============================  SR ==============================
   2 |
   4 |                                GU    RG
   5 |
   6 |
   8 |  IN         BE
  10 |
  11 |
  12 |                                      SE
  14 |
```
| | id | x, y, z | what |
|---|---|---|---|
| IN | `spawn` | -18.8, 0, 8 | mouth of the tunnel |
| BE | `bench` | -12, 0, 8.6 | stone bench, 休 carved in its back |
| GU | `guard` | 0, 0, 3 | guard, a slab 2.8 m high, tiny feet, a groove down his back as wide as a trunk; fills the foot of the stairs |
| RG | `ring.guard` | 3.9, 0, 3 | planting ring beside him |
| SR | `stairs` | 0, 1.2, 1 | stairs, 2.8 wide, up to the terrace (y 2.4) |
| b2 | `stone.hayashi` | -2.6, 2.4, -0.6 | edge stone: 林 |
| LS | `lift` | 0, 2.4, -2.4 | looking stone, 1.1 m radius: later it goes up |
| VO | `volcano` | 0, 2.4, -6.4 | the little volcano, 3.4 m radius, 3.2 high; tag with two slips |
| R1 | `ring.1` | -7, 2.4, -4.6 | planting ring, kerb stone 一 |
| R2 | `ring.2` | 7, 2.4, -4.6 | planting ring, kerb stone 二 |
| R3 | `ring.3` | 0, 2.4, -11.2 | planting ring, kerb stone 三 |
| b3 | `stone.mori` | -2.4, 11, -14.6 | edge stone on the cliff, seen from below: 森 |
| EC | `echo` | 7.4, 11, -17.6 | old milestone with one line of the letter |
| EX | `exit` | 4.3, 11, -21 | path on the cliff top |
| SE | `secret` | 3.9, 0, 12.6 | mossy looking stone: tree + fallen staff = 本 |

**Shots.** `main` `{ look: [0, 4.4, -4.5], yaw: 0.0, pitch: 21.1, fov: 31, frame: [42.8, 24.1] }` · `guard` `{ look: [1.8, 2, 3], yaw: 0, pitch: 12, frame: [14, 7.9] }` · `hill` `{ look: [0, 4, -5], yaw: 0, pitch: 18, frame: [22, 12.4] }` · `canopy` `{ look: [0, 12, -6], yaw: 18, pitch: 13, frame: [26, 14.6] }` · `top` `{ look: [5, 12, -17.5], yaw: 0, pitch: 13, frame: [21, 11.8] }`
**Must hold:** from `main`, the guard leaning on his tree reads as 休, and the three grown trees stand as in 森, one behind and above two. The back clearing is a terrace (y 2.4) so that nothing hides behind the rock step.
**Paths.** The front clearing; the stairs once the guard sleeps; the terrace; treetops and cliff after 森.
**All trees in this act are built on the character 木:** one trunk, one strong crossing bough, two spreading roots, then the crown.

### Words
| Word | Situation 1 | Situation 2 | Confirmed |
|---|---|---|---|
| 人 (known) | the guard points at her: 人 | | |
| 木 (known) | he looks at the ring, at the groove in his back: 木 | | |
| 休 | carved in the bench: she sits down and breathes out | he looks at that bench as others look at cake | made: person + tree |
| 林 | edge stone of the terrace, where no tree stands any more | two trees lean together | made |
| 森 | edge stone up on the cliff | three | made |
| 火山 | a hill that spits fire | two known words side by side | by the wind |
| 休火山 | 休 on 火山 | it falls asleep | by its effect |

### Flow
| State | Trigger | What happens |
|---|---|---|
| 1 arrive | | Out of the tunnel into a clearing of stumps. White. A bench. A guard in front of the only stairs, asleep on his feet (`s13.arrive`). |
| 2 bench | click, any time | She sits down and breathes out. The fox turns round three times and sleeps on her boots. 4 s. Next to her head, carved in the backrest: **休**. |
| 3 the guard | she comes within 5 m | He wakes with a jolt and points at her as if *she* had been asleep: **人**, *tok*. Crosses his arms: ✕. If she tries to slip past, he hops along with her, left, right, as long as she likes. |
| 4 not tired | loops, 7 s | A huge yawn. The lids sink. He leans to the right, where an empty planting ring is, nearly falls, snaps upright. He looks at the ring, feels along the groove in his back: **木**. Looks at the bench. Shakes his head: on duty. |
| 5 his ring | a word in the ring | **木** → 6. **水** a wave in the face: wide awake, salutes. The opposite. **火** warms his hands, hums, wide awake. **月** his eyes close, he tips, nothing to lean on, catches himself. So close. **人** a small clay guard grows, salutes; both yawn; it crumbles. **山** lifts him a metre; he stands on guard up there. **日 明** he shades his eyes. |
| 6 休 | 木 | A tree, five metres in a second and a half. He looks left. He looks right. He leans. It fits the groove. He sleeps. From here the two of them *are* the character. 人 and 木 drift together over his head: `休`, confirmed, and the leaf is hers. The staff falls to the foot of the tree. Small 休 休 休 rise as he snores (`s13.rest`). `nud.fuse`. The pause button of the game now says 休. Joining in the hand is open (§0.6). |
| 7 the hill | up the stairs | Three planting rings, 一 二 三, and among them a hill no taller than two people, smoking. It is paper like everything, but its embers are orange: fire already has its name. Plant 木: the tree grows, the hill swells, two cracks open and look at it, *pff*, one spark: tree, burnt match, ash. The hill whistles and studies the sky. |
| 8 its name | tag with **two** slips | 火, 山: right. It turns red-brown and very proud, one great *HRRUMPF*, soot all over her face, the guard waves the smoke away in his sleep. **山 火** is a real word, too: *wildfire*. The grass on its slopes burns, it hops about putting itself out, the slips turn over again. (In Japanese the last word says what the thing *is*.) **山 水** is another: a painted landscape. For two seconds it holds perfectly still, with mist, a tiny pine and a waterfall, and looks very noble (extra). Then a ring swings out in front of the two slips. |
| 9 休火山 | **休** in that ring | It yawns, and the crater is the mouth. It settles like a hen. The cracks close. Smoke rings, each smaller than the last. 休火山, resting fire mountain: an old word for a sleeping volcano, and a real one. Others: **水** hiss, steam, it lights itself again, angrier · **月** it looks up, sighs, goes on smoking, almost · **木** wears a tree, burns it. |
| 10 three trees | 木 in the rings, any order | All three rings are served from the looking stone at the top of the stairs: she walks there and lets the leaf sail across. (So she stands on the lift when it goes up.) One: it stays! A puddle of red round it. Two: they lean toward each other, 木 + 木, `林`, moss and mushrooms run between them. Three: the wow. (A leaf 林 planted in one ring counts as two trees.) |
| 11 over the top | | She walks over the treetops, twelve metres of red leaves under her feet, to the cliff. Shot `top`. |
| 12 the old stone | walk up to it | A mossy milestone from the days when everyone wrote together: **木が林に、林が森になる。** (`src/lang/letter.ts`, the line with `echo.act` 1, in the letter's own handwriting.) She can read 木 … 林 … 林 … 森. It says what she has just done (`s13.echo`). Between the pictures sit small curly signs she has never seen. The fox sits up very straight beside it. *(The letter's line for Act I. The game does not say whose it is.)* |
| 13 on | | → 1-4; while that is not built → 1-5 |

**Wow (state 10, third tree).** 0.0 everything holds its breath, even the hill's smoke. 0.5 three 木 rise from the three crowns and slide together, two below, one above. 1.2 a stamp the size of the clearing: **森**. 1.3 the forest: about 240 trees shoot out of the ground in a ring that runs outward from the middle (instances, height in the vertex shader, delay = distance / 20 m/s). 1.5 the looking stone under her feet goes up with them; the camera goes up with her, trunks rushing down past the lens. 4.2 through the leaves: red to the horizon, low sun, a flock of birds. The hill has gone up, too: it lies asleep in a crown with a bird on its rim, and its little rings come up through the leaves. **Sound:** 0.0 silence; 0.5 three struck notes; 1.2 the biggest drum of the act, then every string there is, climbing; 4.2 it opens into one long chord and wind.
**Laugh:** the burnt trees. **Tender:** nobody wakes him.

**What she thinks.** "A bench. I'll sit. — He points at me? *He* was asleep. — No way through. He's dead on his feet. — That's the sign on the bench. *Rest.* The right half is a tree … — He wants to lean on something. It fits his *back*! — A tiny angry mountain. It burnt my tree. It burnt it *again*. — Fire … mountain. They really call it that? — If I could make *it* rest. — One, two … oh, now three!"
**Wrong turns.** States 5, 8, 9: each wrong word is a small scene, and most of them say "warmer" or "colder".

**Help**
| Stuck at | Look | Think | Show |
|---|---|---|---|
| his ring | leans on her leg, falls asleep standing | 人 beside 木, they touch: 休 | plants 木 |
| the hill's name | looks at the smoke, then at the slope | flame + peak | hangs 火 |
| calming it | looks back at the guard, sleeping | 休 above a small mountain | hangs 休 |
| the trees | walks from ring to ring | three dots: one above two | plants one |

**New:** put things together and they become a new word. Taught by a tired man and a tree. **Twist:** the word you made is a thing you can carry away and use on somebody else. And order matters.
**Colour.** Paper → an island of red round one tree → red-brown and ember on the hill → moss green → vermilion and crimson to the horizon. Late afternoon.
**Secret.** Mossy stone at (3.9, 12.6), once the guard sleeps: his staff lies across the foot of the tree. A tree with a line at its foot is **本**, root; today it also means *book*.

---

## 5. 1-4 · Somebody Has to Hold the Wall

**Fantasy.** A family is stuck in three places at once. You bring them together.
**The image.** From a kite, a whole valley is one character. And then: a stone mother in a washtub gliding over the sky into her child's arms.
**Time.** 10–12 min. Built after the spine.
**Who.** The mother holds up the dam of a round pond with her back. The father is stuck to the chest in the exact middle of his field. The child is on the end of a kite string and hugs whatever comes along.
**The idea under it.** When the wind came, each of them could save one more word, and nobody saved their own. The father holds the mother's, the mother holds the child's, and the child has painted the father's on its kite.

```
z\x  -20     -15     -10     -5      0       5       10      15      20
 -16 |                                            EX  :oooooooooWAooooo
 -14 |                                                ::ooooooooooooooo
 -13 |                                                ::ooooooooooooooo
 -12 |                                               MO ::oooooooooooo:
 -10 |                                               ---  LM::::::::::
  -8 |                         ~~~~~~~~~~~~~~~~~~~~~ ---TU-----------
  -7 |                         ~~~FI~~~~~~~~~~~~~~~~ -----------------
  -6 |         SC              ~~~~~~~~~~FA~~~~~~~~~              SS
  -4 |                         ~~~~~~~~~~~~LF~~~~~~~
  -2 |                      PL ~~~~~~~~~~~~~~~~~~~~~
  -1 |                         ~~~~~~~~~~~~~~~~~~~~~
   0 |         SE
   2 |
   4 |
   5 |             CH                                          BH
   6 |           LC                    RO
   8 |
  10 |
  11 |  IN
  12 |      PO
  14 |
```
| | id | x, y, z | what |
|---|---|---|---|
| IN | `spawn` | -19, 0, 10.4 | arrival |
| PO | `post` | -16.4, 0, 12 | height post with notches: 子 子 子 子, 女, 男 |
| CH | `child` | -12, 0.4, 5 | child, 0.95 m, all head, arms wide; the kite string is tied to its middle |
| LC | `look.child` | -13.3, 0.4, 5.8 | looking stone |
| PL | `plough` | -6.2, 0.4, -3 | plough, at the edge of the field |
| FI | `field` | -2.6, 0.4, -7.2 | the big field, all mud: x -4.8..8.2, z -9.2..-0.9 |
| FA | `father` | 1.6, 0, -5.2 | father, stuck to the chest in the exact middle of his field; tag on a cord |
| LF | `look.father` | 3.1, 0.45, -4.2 | looking stone, flat in the mud |
| RO | `rope` | 0.8, 0.4, 6 | straw rope 0.8 m thick, lies in the shape of 力 |
| WA | `wall` | 16, 5.2, -15.5 | centre of a round pond. Its dam is an arc of radius 5.4, 2.2 high; a ledge 0.8 wide runs round the outside |
| MO | `mother` | 11.1, 5.2, -12.2 | mother, wide, 1.6 m, back against the dam, both arms spread along it; tag on a cord |
| LM | `look.mother` | 12.5, 5.2, -10.6 | looking stone on the ledge |
| TU | `tub` | 11, 3.2, -8.2 | wooden washtub, one terrace below her |
| SS | `stairs` | 17.6, 2.6, -5 | steps, z -1 (y 0.4) to z -9 (y 5.2) |
| SC | `scarecrow` | -14.2, 0.4, -6 | scarecrow, and a crow |
| SE | `secret` | -14.2, 0.4, 0.5 | mossy looking stone: scarecrow + crow = 犬 |
| BH | `bath` | 15.5, 0.2, 5 | little stone bath house, two doors: 男 | 女 |
| EX | `exit` | 7.4, 5.2, -16.4 | path round the far side of the pond |

**Shots.** `main` `{ look: [0.5, 3, -3], yaw: -4.9, pitch: 21.2, fov: 31, frame: [43.5, 24.5] }` · `wall` `{ look: [12, 5.8, -12], yaw: -30, pitch: 12, frame: [16, 9] }` · `glide` `{ look: [0, 0.8, -4.5], yaw: -20, pitch: 9, frame: [18, 10] }`
look.mother: eye (10.6, 6.5, -11.8) → the child (-12, 1, 5), fov 4.6 · look.father: eye (2.0, 1.6, -4.6) → the mother (11.1, 5.95, -12.2), fov 12 · look.child: first up at the kite, then eye (0.8, 42, 1.2) straight down, fov 30, screen-up = -z
**Must hold:** from the kite, field and rope are the strokes of **男** (`glyph('男')`, 0.228 m per KanjiVG unit, left edge x -6.9, top z -9.2). The field is 田 without strokes 3 and 4, and the father sits where they will cross. The straw rope is 力. From `main` it is only a muddy field and a rope. The two long views are free of obstacles. The mother stands where the round dam faces the father, on a ledge only 0.8 m wide, so that he sees her from head to foot and her spread arms are the crossbar of 女. The lower terrace stays right of x 9.2, or it covers a corner of the field in the kite's view.
**Paths.** Everything is open from the start except the way out: it runs along the ledge behind the mother, and she fills the ledge.

### Words
| Word | Situation 1 | Situation 2 | Confirmed |
|---|---|---|---|
| 好 | the child hugs a bucket: 好 | it hugs the scarecrow, it hugs the fox: 好. One sign, three things, so it is not a thing | made: 女 + 子 |
| 力 | the mother lifts the wall a hand higher: 力 | the father pulls at his own leg: an empty square; she wears it herself | by its effect |
| 田 | upper half of the sign on the kite; carved on the four corner stones | the field, seen from above | by ploughing |
| 男 | on the kite | highest notch of the height post; one door of the bath house | set |
| 女 | the leaf in the father's fist, and where he looks | the notch below; the other door | set |
| 子 | the leaf in the mother's teeth, and where she looks | four low notches on the post | set |

### Flow
| State | Trigger | What happens |
|---|---|---|
| 1 arrive | | Terraces like a blank staircase (`s14.arrive`). Two spots of colour: the wall in the mother's back, **力**, and a child hugging a bucket, **好**. Both held on tight when the wind came. |
| 2 three looks | father, mother, child, any order | **Father:** opens his fist: leaf 女, crumpled. From the flat stone beside him: far up, a broad woman with her arms spread along the dam. The tag in the view is hers. **Mother** (up the stairs): between her teeth leaf 子; she has no hand free. From the stone beside her: far down a child with its arms wide open. The tag in the view is the child's. **Child:** the camera looks up to a kite with a painted 男, stays a moment, runs up the string, turns over, and looks down through it: the valley. The kite's sign lies on it like a pale shadow. Below, the rope fits. Above, two lines are missing from the field. Where they would cross, a small dot waves. |
| 3 too heavy | click the plough | She pushes. Her boots run on the spot. The end of her scarf curls into a **ring**. |
| 4 力 | click the mother | She looks at the plough, at her, and lifts the wall a hand higher: 力. A leaf falls out of the square. On the scarf: it ties itself round the courier's head, she stamps once, all stones in the valley hop. (From now on she can hang any word on herself: gags.) |
| 5 plough | click the plough again | View from the kite. **Brush** the two missing strokes: far below she runs with the plough ahead of the pointer, earth flying. Where the second line crosses the first the mud lets go: *plop*, the father is out, one boot is not. `田`, colour from the crossing outward: brown earth, gold stubble. Leaf 田. (`s14.plough`) |
| 6 男 | after 5 | From up here: field above, rope below, the sign on the kite. In her hand 田 and 力 lean toward each other. Drop one on the other: leaf 男. |
| 7 judged | tags: father, mother, child | Not right: the wall sags a finger · the kite dips · then help. |
| 8 given back | right | They look at each other for the first time in a long while. The child jumps up and down on the spot. The father wades up to the wall: ten minutes. She hands it over the way one hands over a baby. |
| 9 water | 2 s later | One stone pops out next to his ear. The wow. |
| 10 好 | the tub stops 2 m short | In her hand 女 and 子 lean toward each other, trembling. Drop one on the other, then **brush** the last stroke: the child's two arms. The tub comes the last two metres by itself. It is the sign the child has been saying all along: **好**. |
| 11 all | | The father holds the dam with his back, his hands, one bare foot. The child hugs the mother, the tub, the courier's boot, and then the fox (`s14.hug`). He breathes in, she squeezes past him along the ledge, round the pond. → 1-5 |

**Wow (state 9).** 0.0 the stone flies. 1.0 water leaps over the ledge and down two terraces, right past the washtub. 2.5–4.5 the four squares of the field fill, one after another, and each one is a piece of evening sky. 5.0 the mother looks down at the tub. At the child. At the tub. 6.0 she jumps, *boing*, it bobs, it tips over the edge of the terrace, *boing*, 8.5 and it is out on the field. All noise stops. The tub turns slowly over pink clouds. It gets slower. Two metres from the edge it stands still. The child stretches out its arms. She does, too. It isn't enough. **Sound:** four rising notes for the four squares, drums for the ride, and then only one flute and small water. The tune stops one note before its end. The last note is 好.

**What she thinks.** "He's stuck. She can't let go. And the little one … hugs a bucket. — He's holding a leaf and staring up at her. She has one as well, and she's looking at … So nobody has their own. Oh. — Three marks at the bottom, one in the middle, one on top. Child, mother, father. — From above it's … the whole *valley* is the word. And that dot is him! — Too heavy. *She* is strong enough. — 好. That's what it says when it hugs things."
**Wrong turns.** *Hangs a word on the wrong one:* he plays it at once (`cast.tryOn`): the mother is a small child for a second and nobody holds the wall, the father says it in a very high voice, the child takes two very heavy steps. *Calls herself 大* (both beginners did): she grows until she can look the mother in the eye, steps over to the plough and takes it between two fingers. Tall is not strong (`a1s4.giant.ts`). *Touches the warm stone:* the mother shows how one is strong. *Never found 石 in I-1:* the round stone that flew out of the wall lies at the foot of the stairs, and her boot finds it. *Pulls at the father's arms:* he gets longer, then short again. *Wants the kite:* it dodges. *Clicks a door of the bath house:* a wooden bucket flies out; it doesn't matter which door.

**Help**
| Stuck at | Look | Think | Show |
|---|---|---|---|
| who is who | walks along the height post, looks up at each notch | small, middle, tall | hangs one |
| the plough | looks at the mother, at her scarf | an arm, a wall, 力 | puts 力 on her |
| 男 | looks up at the kite, down at the field | 田 above, 力 below | puts the leaves on top of each other |
| 好 | runs to and fro between the two | two hands | brings the leaves together |

**New:** wear a word. **Twist:** in the Grove, joining words changed things; here it brings two people together.
**Colour.** Paper with two warm dots → brown and gold → a mirror of pink and pale green evening sky → full gold. Golden hour.
**Secret.** Mossy stone at (-14.2, 0.5): the scarecrow stands with arms and legs spread, 大, and a crow lands beside its head: **犬**. The scarecrow barks once and is embarrassed (*playful*).
**Careful:** she is the strong one, and she is the bold one. We play with 男 and 好, we don't explain the world with them.

---

## 6. 1-5 · The Gate Has a Question

> **28 December: the beginning is another one.** The four tags, the charcoal drawing and the horns below are gone (they are in the history of the repository, commit d8229c11). Now:
> she knocks, it opens one eye (門, the gate alone gets its colours). Any leaf in her hand stands in gold between its posts and small on its board, always as the sign that comes OUT (手 is 開, 月 is 間).
> Gold only for 口 耳 日 月 人 木 山 手: the list is closed. 水 never stands inside 門; it stands over 門 on the name board (水門). The first sign wakes it in five seconds, whichever it is, then it obeys; the slip with the meaning comes last.
> A leaf lies where its meaning is: 口 in the shouting mouth, 耳 behind the big ear, 手 in the giant palm. From the first 人？ on everything is as below.

**Fantasy.** A gate as big as a temple, and it is a word, and what you put inside it decides what it does.
**The image.** The gate gets up on its two posts, turns round with heavy steps, sits down again and sees, for the first time in its life, what was behind it.
**Time.** 10–12 min.
**Who.** The gate is the character 門: two shuttered windows for eyes, the middle bar is the eyelid, a round ring where a mouth would be. A long beam across it is hooked into the rock on both sides. The stone child hugs its left post and says 好. (In the full game it has followed her from 1-4. On the spine this is where 好 comes from.)

```
z\x  -20     -15     -10     -5      0       5       10      15      20
 -10 |
  -8 |^^^^^^^^^^^^^^^^^  #############GA############  ^^^^^^^^^^^^^^^^^
  -7 |                   CH           RI
  -6 |                              ..LG.
  -4 |                              .....
  -2 |                              .....
  -1 |                              .....    CA
   0 |               G1             .....              G2
   2 |                              .....
   4 |                              .....
   5 |          H1                  .....                   H2
   6 |                              .....
   8 |                        h1    .....     h2
  10 |                              .....
  11 |           WE                 ..LR.
  12 |                           SP .....
  14 |                              ..IN.
```
| | id | x, y, z | what |
|---|---|---|---|
| IN | `spawn` | 0, 0, 14 | arrival, the road |
| SP | `signpost` | -3, 0, 12.6 | stone signpost: 門, arm pointing up the road |
| LR | `look.road` | 0, 0, 10.4 | looking stone in the middle of the road |
| GA | `gate` | 0, 0, -8 | the gate, 15.6 wide, 16 high + roof; tag on the name board at y 15 |
| RI | `ring.gate` | 0, 2.9, -7.5 | the ring, where a mouth would be; its question tag swings out below |
| LG | `look.gap` | 0, 0, -5.6 | looking stone right in front of the crack |
| CH | `child` | -8, 0.2, -6.5 | the stone child, hugging the left gatepost, in colour |
| G1 | `doorstone.mouth` | -10.4, 0, 0.5 | door stone, 3.2 m, square mouth wide open; tag on a cord |
| G2 | `doorstone.ear` | 10.4, 0, 0.5 | door stone, 3.2 m, mouth shut, hand behind its ear; tag on a cord |
| H1 | `hand.L` | -13.6, 0, 5 | giant stone hand, 4.6 m, upright in the grass |
| H2 | `hand.R` | 13.6, 0, 5 | its pair; the tag hangs here |
| h1 | `horn.mouth` | -5, 0, 7.6 | stone horn, 口 carved in it |
| h2 | `horn.ear` | 5, 0, 7.6 | stone horn, 耳 carved in it; a pipe joins the two |
| CA | `cat` | 4.6, 0, -1.6 | the cat, asleep on the warm road, exactly where a gate would put its foot |
| WE | `week` | -13, 0, 11.6 | seven small stones in a row (optional) |

**Shots.** `main` `{ look: [0, 7.6, -8], yaw: 0.0, pitch: 1.6, fov: 32, frame: [51.0, 28.7] }` · `face` `{ look: [0, 8, -8], yaw: 0, pitch: -4, frame: [24, 13.5] }` · `valley` `{ look: [0, 7, -30], yaw: 0, pitch: 6, frame: [60, 34] }`
look.road: eye (0, 1.6, 10.4) → (0, 7.6, -8), fov 52 · look.gap: eye (0 ± 0.42, 1.7, -5.6), looking straight along -z, fov 40
**Must hold:** from `main` and look.road the gate *is* the sign 門, 16 m high, and has a face. Behind it lies the real night valley with one river in three arms, shaped like 川, at z -57 (about 14 m wide, 11 m high as seen from the crack), and a moon at (0, 30, -60), 6 m across: it peeks in at the top of the crack (moonlight in a gate, the old way to write 間), and stands exactly in the open gate from look.road afterwards. Free ground in front of the gate, 11.5 m all round (0, 0, -1), or it cannot turn.
**Paths.** Road and meadow in front of the gate. Beyond it only after the turn.

### Words
| Word | Situation 1 | Situation 2 | Confirmed |
|---|---|---|---|
| 門 | signpost with an arm up the road | look.road: the sign lies exactly on the gate | set |
| 口 | door stone with its square mouth wide open | carved in the stone horn you shout into | set |
| 耳 | door stone with a hand behind its ear | carved in the horn where it comes out | set |
| 手 | two giant hands in the grass, fingers spread; the sign has the tallest finger on top and two more on each crossbar | palm prints of travellers on the gateposts, 手 carved beside them | set |
| 問 | 口 in the gate: it asks 人？ 人？ 人？ | it asks again, 水？ | by its effect |
| 聞 | 耳 in the gate: silence, it listens | it repeats what it hears | by its effect |
| 間 | 日 (or 月, the old way) in the gate: light through the crack | she looks through the gap | by its effect |
| 開 | 手 in the gate: two hands lift the bar | the doors stand open | by its effect |
| 好 | the child hugs the gate, a giant thumb, the fox | the gate about the river | by the gate |

### Flow, first half: give it a face
| State | Trigger | What happens |
|---|---|---|
| 1 arrive | | Dusk without colour. `s15.arrive`. One warm spot: a child on the gate's leg. **好**. |
| 2 leaves | | Everybody has somebody else's word: **耳** sticks in the open mouth of the left door stone (*mmmf*). **口** sits behind the ear of the right one like a pencil. **手** is pinned under the thumb of the left hand. **門** peeks out of the crack between the doors. |
| 3 the horns | click one | She shouts into 口. An ink "！" runs along the pipe, the pipe bulges, it comes out at 耳 and blows the fox over. |
| 4 judged | four tags: name board, two door stones, right hand | Not right: a tile slides off the roof · the child changes legs · then help. |
| 5 given back | right | **門:** the shutters open. Two enormous sleepy eyes. **口:** the left stone shuts its mouth for the first time in a hundred years, tries its jaw. **耳:** the right one takes its hand down and shakes it: pins and needles. **手:** both hands stretch, crack their knuckles like thunder. From now on they clap whenever something works, and everything hops. If she reaches for the fox, it jumps back a metre (`fox.hand1`). |

### Second half: one ring, many words
The name board always shows what the gate is at the moment. `asked` = none · 人 · 水. `told` = false.
| In the ring | Board | What the gate does |
|---|---|---|
| nothing | 門 | eyes half shut. Click the beam: 閂, *bolted* (extra) |
| **口** | **問** | A mouth. It asks and does not stop: **人？ 人？ 人？**, each one cut into the road, as big as a cart. A blank tag swings out under the ring: its question. Whatever she hangs there is blown off by its breath. After the first answer it asks **水？** instead. |
| **耳** | **聞** | Two ears unfold. It listens, and reads the tag. Rules below. (Before it has ever asked: it hears the wind, shrugs, waits. There is no tag yet.) |
| **日** or **月** | **間** | The doors part by a hand. A blade of cool light falls on the road. look.gap opens. |
| **手** | **開** | The hands grip the beam. Before `told`: the gate presses its lips together and holds on; the hands shrug. After: state 9. |
| 人 | 閃 | a flash; for a blink she sees her own outline in the doorway (extra) |
| 木 | 閑 | peace and quiet: eyes closed, a cricket, the music hushes for 6 s (extra) |
| 山 | 閊 | stuck: its cheeks bulge, the hands push from behind, *pop* (extra) |
| 水 | 水門 | floodgate: water shoots out at the bottom, everybody lifts their feet (extra) |
| anything else | – | it chews, thinks, spits the leaf out |

| State | Trigger | What happens |
|---|---|---|
| 6 it asks | 口 in | 人？ 人？ 人？ `asked` = 人. It never waits for an answer. |
| 7 it hears | 耳 in, **人** on the tag | The eyes get round. It looks at her, all the way down. **人.** No question mark. It keeps listening (`s15.hear`): **木** … nods at the trees. **人** … nods at her. **水** … It looks left. It looks right. There is no water here. It tries to look over its own shoulder; every beam creaks. **水？** The tag is blank again. `asked` = 水. From now on a hair of cool light lies on the road in front of the crack, and on her boot when she steps there: something shines behind it. |
| 8 she looks | 日 or 月 in, step on look.gap | Her eye is at the crack. Everything is dark wood, one strip is night. **Move the pointer (or drag) and her head moves: the strip slides over a still picture behind.** One silver line … a second … a third. What she has seen stays on the wood as pale ink, until the three lines stand side by side: 川. |
| 8b it knows | 耳 in, **川** on the tag | **川.** Very quietly. `told`. (A lucky guess counts. 水: "yes, water, but *what*?", it leans closer: warm. Any other word: it imagines that behind itself. 火: jumps a hand high. 山: feels pushed. 月: sighs, shakes its head.) Then it pulls. The beam holds it between the rocks. It looks at the two hands. They wiggle their fingers. |
| 9 open | 手 in | **開.** Two hands lift the beam off the hooks and carry it away. |
| 10 it turns | at once | The wow. |
| 11 rain | | First drops. The fox steps out under the open doors, gets one on the nose, comes straight back (`act1.close1`), climbs into her bag, into the empty envelope (`act1.close2`). |
| 12 through | walk | She goes in under the gate. The moon stands in the doorway: the board reads 間. She is a 人. **人間**, *human being*: a person, and what is between people (notebook, extra). → Act II |

**Wow (state 10).** 0.0 the hands take hold of it like two movers with a wardrobe. 0.8 the left post lifts out of the ground, earth falls, **boom**. 2.0 the right one, **boom**: two steps toward us, out of its hole in the rock. The door stones hop aside. The child is still hugging its leg and goes along for the ride. Four more steps, turning, each softer than the one before. The cat does not get up; the gate steps over it. 8.0 it sits down where it is (z -3), with its back to us. On that back sticks a white sheet. *Her letter?* She runs: it is a very old drawing of the gate, asleep, tongue out. 11.0 silence. The doors swing open. Night comes through, cool and blue: a valley, a river in three silver arms, and far below on the water one small light, moving. The gate looks. It has asked 人？ for a hundred years into the wrong direction. **人.** Then, after a long time, the child's word: **好.** It comes loose from the road and is a leaf in her hand. **Sound:** the steps carry the music; all stone people of the act have come up the road and hop in time, each with their one note, and the tune is whole for the first time; at 11.0 it stops, and there is only water, and the first three notes of Act II.
**Laugh:** it talks and never listens; two hands moving a gate. **Tender:** 人.

**What she thinks.** "It has a *face*. — That one shouts with a leaf in his mouth. — Mouth goes … in the gate? It asks! *Is anybody there?* Me! Here! … it doesn't listen. It can't. It has no ears. Give it ears! — 人. I'm a person. Look how it looks at me. — Water? What water? Behind you? You've never looked *behind* you? — The gap. One line. Another one. Three … I know this one. That was the first day."
**Wrong turns.** The ring table is a playground: most of what she tries has an answer, and most answers are real characters. *Hangs 人 while the mouth is in:* blown into the grass, three times, and the hands cover their eyes. *Tries 手 early:* everybody pulls, nothing gives.

**Help**
| Stuck at | Look | Think | Show |
|---|---|---|---|
| the four tags | sits in the open mouth / on the ear / on a thumb | the thing turns into the sign | hangs one |
| it asks, she can't answer | puts its paws over its own ears | mouth, then ear | puts 耳 in |
| 水？ | sits down on the hair of light, follows it to the crack | the gate, a crack, a sun in it: 間 | puts 日 in |
| the answer | looks from the pale lines to her bag | three lines → 川 | hangs 川 |
| the beam | looks at the hands | two hands under a line: 開 | puts 手 in |

A line of this scene that is not in STORY.md (what she is after stands there, `goal.1-5.*`):
```strings
s15.turn | It has never looked the other way.   # its eyes, seen from the valley, when the river writes itself into them
```

**New:** a word inside a word. Taught by a hole that is exactly where a mouth would be. **Twist:** it can ask or listen, but not both at once; so the answer has to be found with a third part. **And the last one:** it doesn't open. It turns round.
**Colour.** Paper → red gate, moss, deep orange dusk → through the doors: indigo, silver, one amber light. The first picture of Act II comes through the last one of Act I.
**Secrets.** After the turn, step once more on the looking stone in the road: the moon stands exactly in the open gate, 月 in 門, the old way to write 間. All six extra settings of the gate. *Optional:* seven small stones in a row, 月 火 水 木 金 土 日, the week in Japanese: moon day, fire day, water day, tree day, gold day, earth day, sun day. The stone of today's real weekday hops. (24 December 2026 is a Thursday: tree day.)

---

## 7. Ledgers (for GATE B5 and B6)

**Signs**
| Sign | First seen | Other situations before it is confirmed | Confirmed | Comes back in |
|---|---|---|---|---|
| 山 | 1-1 signpost | small stone's pose, look A | 1-1 | 火山 (1-3), 閊 (1-5) |
| 川 | 1-1 signpost | bridge post, look B | 1-1 | Milky Way (1-2), **the answer in 1-5** |
| 木 | 1-1 signpost | small stone's pose, look C | 1-1 | 1-3 (three times), 閑 |
| 人 | 1-1 looking stones | small stone points at her, on her back | 1-1 | 人？ (1-2), 休 (1-3), the answer in 1-5, every looking stone |
| 一 二 三 | 1-1 milestones | pebbles on top | 1-1 | rings in 1-3, 閂 |
| 日 月 | 1-2 door handles | mirror, keepers | 1-2 | 明, 間 |
| 火 水 | 1-2 sand | fire and cup on the step, mirror | 1-2 | 火山; 水？ in 1-5 |
| 明 | 1-2 | made, everything bright | 1-2 | gag; settings icon |
| 休 | 1-3 bench | the guard's longing, made | 1-3 | 休火山, pause button |
| 林 森 | 1-3 edge stones | made | 1-3 | the old milestone, the letter |
| 力 田 男 女 子 | 1-4 | see §5 | 1-4 | 1-4 water and tub; 思 and め in Act IV |
| 好 | 1-4 / 1-5 the child | three different things | 1-4 / 1-5 | the gate's last word; 好き |
| 門 口 耳 手 | 1-5 | see §6 | 1-5 | 問 聞 間 開; the robot (III-3); the twist |
| 問 聞 間 開 | 1-5 | the gate acts it out | 1-5 | notebook buttons, lift doors (III-1) |

**Puzzles**
| Scene | Verb | What she has to put together | What the kanji does in it | Funny wrong answer |
|---|---|---|---|---|
| 1-1 a | look, hang | a leaf and a view | its shape *is* the mountain | – |
| 1-1 b | look, hang | three signs, three views, one is herself | shape and place | the tree sign on herself |
| 1-2 a | mirror | what happens when I say *sun*? | a word switches the sky | the sea overhead |
| 1-2 b | hang | when does the sand write it, and what stands on the step then? | meaning from time of day | the cat |
| 1-2 c | join | two people who are never awake together | 日 + 月 = 明 | two suns |
| 1-3 a | plant, join | the bench sign, a tired man, a ring | 人 + 木 = 休 | a wave in the face |
| 1-3 b | hang two | what is a fire mountain? | word order decides what it is | a wildfire |
| 1-3 c | carry | calm the hill with the guard's word | a compound as a command | almost asleep |
| 1-3 d | plant | one, two, three | 木 林 森 | burnt match |
| 1-4 a | look, hang | everybody holds somebody else's word | who is who | bucket |
| 1-4 b | wear, write | complete the valley from the kite's sign | the field is the character | feet on the spot |
| 1-4 c | join | mother and child | 女 + 子 = 好 | – |
| 1-5 a | hang | four parts in four wrong places | mouth, ear, hand, gate | – |
| 1-5 b | set | it can ask or listen | 口 → 問, 耳 → 聞 | answers blown away |
| 1-5 c | set, look | where is the water? | 日 → 間 → 川 | what it imagines behind itself |
| 1-5 d | set | the beam | 手 → 開 | 山: stuck |

Shape alone decides only 1-1 (first scene, exempt) and look.road. Everything else can be solved on the blindfold build.

---

## 8. Difficulty

| | New signs | Unknown at once | Largest set | Ideas to combine | Tries a thinker needs | Minutes |
|---|---|---|---|---|---|---|
| P | 0 | – | – | 0 | – | 2 |
| 1-1 | 4 + 一二三, 大 | 3 | 3 | 1 | 1–2 | 7 |
| 1-2 | 5 | 4 | 4 | 2 | 1–2 | 9 |
| 1-3 | 3 + 2 compounds | 1 | – (rings) | 2 | 2–4 playful ones | 9 |
| 1-4 | 6 | 4 | 3 | 3 | 1–3 | 11 |
| 1-5 | 8 | 4 | 4 | 3 in a row | 1–2, then 3–6 playful ones | 11 |

It climbs by *ideas*, not by number of signs. 1-3 is a breather full of jokes between two scenes that think. Good places to stop: after 1-2, after 1-5. Spine: about 38 minutes. Full act: about 49.

---

## 9. What has to be made

**Systems** (● = first needed here, ○ = used again)
| System | P | 1-1 | 1-2 | 1-3 | 1-4 | 1-5 | Later acts |
|---|---|---|---|---|---|---|---|
| Fixed-eye shots + see-through leaf | | ● | ○ | ○ | ○ | ○ | yes |
| Tag sets judged by the wind | | ● | ○ | ○ | ○ | ○ | yes |
| Stone speech: signs and empty squares in the ground | | ● | ○ | ○ | ○ | ○ | IV |
| Brush on washi with a stroke → world map | | ● | ○ | | ○ | | yes |
| Rings | | | ● | ○ | ○ | ○ | yes (sockets) |
| Sky states: none, day, night, both; fire, sea, stars | | | ● | | | ○ night behind the gate | IV-1 |
| Joining, in the world and in the hand | | | ● world | ● hand | ○ | ○ | yes |
| Word gags (6 props, 28 small effects) | | ● 4 | ○ +5 | ○ +4 | ○ +5 | ○ +8 | yes |
| Fast instanced growth of trees | | ○ crown | | ● | | | IV-1 |
| Water that starts to run, sky mirror on water | | ● run | ○ | | ● mirror | ○ | II |
| Crack view: strip mask + memory of what was seen (one row of 256 values) | | | | | | ● | – |
| Fox help in three steps | | ● | ○ | ○ | ○ | ○ | yes |

**Characters**
| Who | Joints | Where | Note |
|---|---|---|---|
| courier, fox | – | all | character team |
| small stone | 4: body, moss, two arms | 1-1, crowd in 1-5, IV | poses only, never walks on screen |
| day keeper, night keeper | 5 each | 1-2, crowd in 1-5 | shuffle, push, hold out a thing |
| guard | 6 | 1-3, crowd in 1-5 (asleep, carried) | hop, lean |
| the hill | 5: crater, two eyes, body squash, puff | 1-3 | |
| the cat | 10 | 1-2, 1-5 | loaf, walk, lie, sit down on fox; its kin can be the cat of II-3 |
| mother, father, child | 6 / 6 / 5 | 1-4, child also 1-5 | child first (spine) |
| gate | 8: two posts, two shutters, two doors, roof, ears | 1-5 | the posts are the legs |
| giant hand (mirrored) | 16 | 1-5 | one rig, two copies |
| two door stones | 4 | 1-5 | |
| heron, beetle, crow | 3 | 1-1, 1-4 | cards or tiny rigs |

**Props used in more than one scene:** looking stone, tag + stake, gold ring, milestone and signpost, stone stairs, white boulders, planting ring, the 木-shaped tree in four sizes, stumps, lantern, torii, moss, reeds, floating leaves.
**Props for one scene:** P street, page and envelope, 14 lanterns · 1-1 bridge, cliff with three notches, timbers, mountain · 1-2 pebbles, raked sand, mirror, door, cup, fire bowl · 1-3 bench, echo stone · 1-4 field, rope, plough, kite, wall, tub, height post, bath house, scarecrow · 1-5 horns and pipe, beam, name board, drawing, valley.

**If time runs short, drop in this order:** the week stones · sky of fire and sea · needless joins (§0.6) · bath house · horns · heron · secrets. **Never drop:** the three pictures of 1-1, the pebbles, cup and fire, the hill, the gate that turns round.

---

## 10. Requests

- **Engine:** (`Shot.eye` and `Shot.slide` are done) · sky split left/right, two palettes at once, a sun and a moon disc · instanced pebbles in the shadow map at low sun angles · world tint left/right for 明.
- **Language:** nothing open. 山火, 天の川 (a word for the notebook, not a stone sign), 土 金 and `WEEK` are in `src/lang`. 間 with the moon in it has no glyph of its own: show 間, tell it in the note.
- **Story, lines you may want** (at most one each): the hill ("A very small mountain with a very short temper."), the gate's 水？ ("It hears water. There is no water here."), the turn ("It has never looked the other way."). `s14.plough` assumes that she pulls the plough; here the courier pulls it with *her* 力. `act1.close*` fit as they are. The cat that sits on paper is a new seed.
- **Audio:** day and night tune of `shrine` as one counterpoint · one struck note per stone person, tune complete at the gate · sounds that `names.ts` does not have yet: snore, giant step, purr, pebble swarm, cork.
- **Characters:** the child is needed on the spine (1-5) before its parents.
- **Act IV:** while 1-4 is missing, 女 and 子 are met only as the two halves on the notebook page of 好. If 女 → め → メ is wanted in IV-3 on the spine, it needs one more meeting.

## 11. My open worries
1. **1-5 is long and full.** If playtests drag, cut the horns first, then let 耳 be confirmed by the ring instead of a tag.
2. **The looking views are the act's best idea and only work with an exact camera.** Test look C first, before any art is hung on it.
3. **The pebbles** need clean shadows at 1080p on a weak graphics card. Fallback: draw the two signs as sand decals that fade in at the lock.
