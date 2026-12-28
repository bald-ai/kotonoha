# ACT II, River Folk: puzzle design

Owner: Act II designer. Built on VISION v2.1, STORY v1.4, LANGUAGE v3, GATE (B4, B5, B6, B11, B19). Spoilers.
**Exact positions, shots, walking areas and boat paths:** `docs/acts/act2/layout.json`. The maps below are printed from the same numbers, and `docs/acts/act2/view-*.png` show what each main shot sees: rough blocks, but a real camera and real sign sizes. All of this is a start: whoever builds a scene may move everything. Only the line **Must hold** under each map has to stay true, because the puzzles need it.
**Build order: II-1, II-2, II-3 (spine), then II-F, then II-4.** II-F is small, reuses II-1, and carries the rehearsal of the twist, so it goes first.
Captions are given by their id in `docs/STORY.md`; there is no other English on screen. Lines of this act that are not in STORY.md are listed in §11 with their beats.

§0 the act on one page · §1 rules for all scenes · §2 II-1 · §3 II-2 and the pool as a toy · §4 II-3 and the theatre as a machine · §5 II-4 · §6 II-F · §7 walked through as a beginner · §8 ledgers · §9 what to build · §10 curve and cuts · §11 Japanese of this act · §12 for the others

---

## 0. The act on one page

**The idea: everybody on this river has half of what they need, and you carry the other half.** River people write what they hear, and a sound can be several things. You carry pictures, and a picture is one thing. Put your picture on their sound and the world does exactly what was meant.

| | She learns to | The new move | Its twist | The picture people remember |
|---|---|---|---|---|
| II-1 Do Not Mention the Bridge | hear a word and find its signs | hang a **heard** word on a board | one board is not a place, it is somebody's name | A turtle the size of an island swims up a moonlit river with the ferry on its back. The ferrywoman is still rowing |
| II-2 Ask the Water Nicely | spell | put signs into the water, take out a thing | the same word is three things, until you add the picture | A hand of water as big as a house lays two red lacquered chopsticks across a ravine, as carefully as you lay yours on a plate |
| II-3 The Cat Loves the Fish | say who does what to whom | build a sentence, the puppets obey | they obey **outside** the theatre, too | A dark river, and a cat with the moon shining in its belly |
| II-4 Where to Breathe | hear where words end | give a man a place to breathe | cutting is not enough, one *niwa* needs its picture | A crocodile, a clay man and one puzzled chicken in a raked gravel garden, all because of where you made him breathe |
| II-F Loud, Then Quiet | – | – | two words touch, and the second one catches two drops | The smoke clears. Two old neighbours look at the moon, not at each other |

**One long joke holds it together: はし.** II-1: the thing Nagi will not talk about. II-2: chopsticks, then a bridge, then the edge you must not walk on. The answer is always the same word.

**One cast.** Everybody in the act steps onto the ferry in II-1 and comes back: Nagi (all scenes), Gama (II-1, II-4, II-F), Kachi (II-1, II-2, II-3), the three frogs か え る (everywhere), the crab, the crocodiles, the turtle. One more joins in II-2: **the Hand**, て, which lives in the water and is the best friend the player makes in this act.

**What I added to the story, for the story writer to veto:** the Hand (§3) · the giant turtle · the bridge sign broken in two halves, one on each bank (§3) · Nagi putting up the "do not cross this *hashi*" sign herself, out of spite · the cat eating the moon, and the three frogs spelling it back into the sky (§4) · Gama's own sign at the gate, breath in the wrong place (§5). Everything else follows STORY.md.

**What changes the world:** each scene has one flood larger than all others: the river (II-1), the rain (II-2), the moon coming home (II-3), the first breath (II-4), the fireworks (II-F).

---

## 1. Rules all scenes share

Coordinates: metres, x left to right, z towards the viewer, y up, scene centre at 0,0. Maps: one character is 1 m across and 2 m deep.
Scene ids: `a2s1` `a2s2` `a2s3` `a2s4` `a2f`. Reveal words are listed with each scene. Every state in the flow tables (F0, F1 …) is a save point: a reload starts that state again, with everything before it done.

**1.1 What she hears.** When River Folk speak, a ring opens on the water or the wet ground in front of them for every sound, with a small paper light in its middle and the sound in romaji inside it. 0.28 s per sound, 0.5 s between words. Letters at least 20 px on a 1080p screen. If she already knows the sign for that sound, the sign stands in the ring too, above the romaji. Rings fade after 4 s. Romaji comes from `toBeatRomaji`, particles from `particleRomaji` (wa, o, e).
Words a puzzle needs do not fade. They stay with the speaker as a **string of lights**, dim, and glow again when she points at or taps the speaker. All evidence of a puzzle is visible in one picture. She never has to remember.

**1.2 Hanging a heard word** (the core verb "hang", with a sound instead of a leaf). Tap a string, tap a board. The lights hang under the signs, left to right, one each. Blue means: her guess. The same signs on every other board show the same light, smaller. If two different sounds meet under one sign, both hang there and knock together, *tok, tok*. Nothing is said and nothing is called wrong. Tap a hung string to take it back. One string to a board: a second one changes places with the first. A string with more or fewer lights than the board has signs finds no hold and slides off again: one light for every sign.

**1.3 The judge.** When every string of a set hangs, the night wind passes. All right: blue turns to amber, board after board, on a rising phrase, and colour floods. Not right: the lights sway, that is all. From the third miss on, the first wrong string goes back to its speaker. (`WordSet` in `src/game/sets.ts`: the *speakers* are the tags, the *boards* are the leaves, so there may be more boards than words.)

**1.4 A sign she knows** shows its sound when she points at it or taps it, everywhere, for ever. It also drops into her bag as a smooth river stone. The stones are her letters in II-2.
*Leafbook:* the page of sounds is the turtle's shell seen from above: 46 plates, five in a row, narrower towards the tail (や ゆ よ, わ を ん), exactly the kana table. It fills up as she goes, and it is a page people will want to print.

**1.5 Old stones** (stone with a picture sign, wooden River board nailed below) stand where the peoples once worked together. River Folk see scratches. She reads them. Every old stone fills the empty sound slot of a leaf she already owns: 木 き, 川 かわ, 月 つき, 手 て.

**1.6 Little words** (が を に は と の) always sit on **round** tags. All other words sit on rectangular boards. The round は is heard "wa". II-4 takes this help away, and that is its puzzle.

**1.7 Help.** After 45 s without progress, or when she sits down, the fox does one of three things, in this order, 30 s or one more sitting-down apart: **look** (nose out of the bag, one ear at the thing), **think** (jumps out, walks from the one thing to the other and back), **show** (does the next step itself, by accident). Lines: STORY `hint.*`. Each scene lists what it does.

**1.8 Hands.** Everything works by tapping: tap a thing to take it, tap where it goes. Dragging works too, never needed. Tapping during a trip or a performance runs it at triple speed.

**1.9 Every word has its own little tune.** The vowel gives the note (low to high: u, o, a, e, i, on the five notes of the scene), the consonant gives the touch (k wood, t tap, s brush, n and m soft bell, h breath, r a quick double, w and y a slide, none: pure). So *te-ga-mi* is always the same three notes, as STORY asks, *ni-wa* is *wa-ni* backwards, and the gardener's line is a riff. It is decoration, like a music box: never needed, never explained, never called pronunciation. Request to audio: `audio.beat(kana, gain, pan)`.

**1.10 Writing** is asked for twice in this act, each time because the stroke itself does something: め on a stone eyelid (II-1) and 雨 on a sheet of washi that lies in the open palm of the Hand (II-2). Everywhere else it is offered. In II-3 she may paint the last card of the play herself, freely, with nobody checking.

**1.11 The fox** rides in the bag, nose out, because everything here is wet. It climbs out where it is dry. If she lays 手 beside 紙, or spells てがみ, nothing happens, no label, no sound; the fox looks at the sky (STORY §1.4).

---

## 2. II-1 · Do Not Mention the Bridge (the ferry) · `a2s1`

**In one line:** you give a blank river its voice back, and the last island turns out to be listening.
**The picture:** a white island in a coloured night opens one amber eye.

Reveal words: `き かわ つき にわ かに かさ わに かめ`. Shots: `main` (43 m wide, looking down only 19°, so that the mountain and the moon are in the picture: the moon over the moon rock, the peak behind the two red posts), `pier` (18.5 m wide), `eye` (8 m wide on the boulder). Until F2 everything beyond the pier is white mist.

**Rebuilt on 28 December (stage 6: a real player got lost here).** A staircase: one thing is new at a time, and only what is asked for now is awake. A board is **blank** until somebody has said what stands on it; then the brush writes it (`Heard.wake`), and an **empty light, a dashed outline in gold**, hangs under every sign that waits (a sound she knows already glows small inside it). **Every word is answered the moment it hangs** (`judge: 'each'`): right, and it stays, amber, the place has its colour, whoever it was rides there at once; wrong, and the place has its joke while the lights fly home. What is done burns low and steps back (`Heard.rest`). Nothing waits for a set of four any more; the trip once round the island (F4x) and the tour as one long film (F5) are gone. The white of the far shore thins out when the moon comes back (`veil`): from then on one sees where the river goes.
Shots of today: `tree` (11 m, the first picture), `pier`, `board` (everybody jumps in), `ask`, `ask3`, `ask4` (the questions), one for each landing. What a map or table below says about older shots is history.

### Map

```
II-1 THE FERRY
  +-----------------------------------------+
-15|                 R     R                 |
-13|          .....     U                    |
-11|         .......               ....      |
 -9|          ...M.               ......     |
 -7|                              ......     |
 -5|   ....            .......    N....      |
 -3|  ......w w  w w ...........             |
 -1|   ...W          .....I.....             |
  1|                H...........             |
  3|              m    .......       ......  |
  5|                                 K.....  |
  7|  T   1                                  |
  9|==========2===            S...           |
 11|=======f=g==== B         ......     D    |
 13|====uk======A=        F    ..            |
 15|                                         |
  +-----------------------------------------+
   -20       -10        0        10        20   x; z on the left
```
| | | | |
|---|---|---|---|
| `T` willow. In its trunk a tiny door with a tiny board: きつつき | `1` old stone 木 with board き | `2` old stone 川 with board かわ | `=` pier |
| `u` umbrella stand, empty, small board かさ | `A` anchor crank, two marks in the stone: 上 above, 下 below | `B` the ferry | `f` three frogs, `g` Gama, `k` Kachi, his cupboard on his back. The willow drips on both |
| `M` moon rock: old stone 月, board つき | `N` garden islet: board にわ (it is Gama's; II-4 happens there) | `K` crab rock: board かに | `S` umbrella maker's raft: board かさ |
| `W` board わに, `w` four "logs" in a row | `I` the island: crooked pine, board かめ, leaning old stone 島 | `H` a boulder at its edge, `m` tiny board め next to it | `R` far upstream two lonely red posts. Nothing between them |
| `U` old stone 川上, `D` old stone 川下 | `F` extra: an unattended fish stall on a raft, five boards | exit: channel past `U` | |

**Must hold.** In `main` all six landing boards, the umbrella stand on the pier, the moon and the two stones 川上 川下 are in one picture, no board covers another, and one sign is at least 45 px high on a 1080p screen (in my layout: signs of 1.2 m, 49 to 62 px, projected and checked). The moon hangs above the moon rock, the mountain behind the red posts. The boulder lies at the head end of the island. The boat can go all the way round.

### Colour

| Moment | Before | After |
|---|---|---|
| start | paper, ink line, grey wash; only the scarf is red; the moon is an empty circle | |
| き | | the willow: old green, blue-black trunk |
| かわ, **the first big flood** | a river of paper: the pole knocks on it like on a door | indigo from the stone outward, the current starts, the boat lifts, reflections appear |
| the tour | six white places in blue water | raft: vermilion, ochre, teal, plum · crabs: vermilion on slate · garden: moss, one red gate, white gravel · moon rock: silver grass, and then **the moon itself fills with pale gold and lights everything else** |
| わに | the last white bank | teal backs, cream bellies |
| かめ | one white hole in a finished picture | amber eye, then moss, then a net of gold lines, plate by plate |

### The signs, and how she can know each one

New signs in the main set: つ に さ. Known when it is judged: き か わ. め comes alone, at the end.

| Sign | Where it stands before it is judged | Why there is only one answer |
|---|---|---|
| き | board on the tree stone · in つき · in きつつき | one light, one board, and the woodpecker sits in that tree. 木 she has read since I-1 |
| か わ | river stone · in かに かさ かめ · in わに にわ | two lights, two hooks, and the pole on the river |
| さ | landing かさ | か is lit on かさ and わ on にわ, the other board that waits: the same sound is always the same sign |
| に | in かに · in にわ · in わに | two boards begin with か now: かに and かめ. Seven crabs sit round one of them and lift their claws when the lost one says it. (Wrong: the island grumbles) |
| つ | in つき · in きつつき | に and わ she can read by now; the board that is left ends in き, and the stone beside it says 月 |
| め | on the island かめ · on the boulder め | the last dark hook and the last new sound |

Checked by test/a2s1.test.mjs: two or three boards wait at every question; the ear alone leaves one, two, one, one of them.

### What happens

| State | She sees | She does | What the game does, and what comes next |
|---|---|---|---|
| **F0** 木 | Shot `tree`: a willow, an old stone she can read, 木, a small door in the tree, a blank board | nothing yet | The door opens, a woodpecker knocks four times and says **"ki"**. The sound flies out as a light with *ki* on it, and on the board the brush writes き. An empty light hangs under it. Ghost and ribbon: *Take the word you hear to its board.* |
| | | hangs it | the willow turns green, `木 き tree`. The picture opens to the pier. A haystack at its end sneezes and is Nagi. She sees the nose in the bag: てがみが いる！ あなたの てがみ？ (`n.first`; it runs on while she already points) → F2 |
| **F2** 川 | The second old stone, 川. The pole knocks on the paper river: two lights, *ka wa*, and かわ writes itself. *Count the lights: one light for every sign.* | hangs them | **Flood: the river**, 3.5 s, the mist goes up, the night comes, `川 かわ river` → F3 |
| **F3** 上 下 | Nagi rows. The boat does not move. She rows harder. The stern rope runs, tight as a string, to a stone crank with two marks; the handle points at 下. She has never been able to read it. She kicks it | turns the crank | 上: the anchor comes up, and on it a crab, holding tight. かに！ The boat shoots forward two metres and Nagi sits down. 下: splash, Nagi is wet. The player may go on doing this for ever → F4 after the first 上 |
| **F4** four passengers, one after the other | They come running along the pier while the anchor still drips, jump in, and so does she. Kachi, seeing the bag: てがみが いる！ (`fox.name`). Then one says where he wants to go: **"ka-sa"**, and two boards out there write themselves; at the next questions **"ka-ni"**, **"ni-wa"**, **"tsu-ki"** (`ROUND` in a2s1.plan.ts: who, which boards wake, which picture) | hangs his word on one of the two or three boards that wait (one word is in the air: a click on a board is enough) | Right: the ferry goes there **at once** (3 s, a tap hurries it), he jumps out, the place blooms: twelve umbrellas · seven crabs clap · the green runs through the garden · **the moon fills with gold**. While it still blooms the next one speaks. Wrong: a wave and seaweed on every head, or the island grumbles, and the lights are back over his head |
| | | | (Four small leaves on the ribbon count who is home.) |
| | | | Kachi's word is on the empty umbrella stand on the pier, too: it writes itself there, and burns low |
| **F6** わに | Four logs come swimming and lie down across the way; a new board writes itself: わに, and both lights burn. Nagi pulls her hat down | clicks the board (or the logs) | She reads it out loud: *wa, ni*. Eight eyes open. The courier bows, the crocodiles bow. Flood: teal. (Whoever clicks again bows deeper.) They swing aside like a gate → F7 |
| **F7** かめ | The island fills the channel, the last white thing. Nagi knocks on it: **"ka-me"**. | hangs it on the board on the island | か she has known for long, so め is *me*. **Its light hops by itself to the tiny board at the boulder: the same sound is always the same sign.** Then every sound stops. A sheet of washi lies on the boulder: she writes め (asked, can be skipped). It is an eye → F8 |
| **F8** it wakes | the moment, below | | the ferry is now on its back → F9 |
| **F9** 川上 川下 | Two old stones in the water. Nagi steers for 川下, home; she does not go upstream, not since. The turtle waits and looks at the player | taps one | 川下: a short trip off the right edge, back in 3 s with a starfish on the turtle's head. 川上: "river, up": やまへ いきましょう。 says Nagi, as if it had been her idea. The old sail goes up, painted in the days when they still wrote together: **山は高い。川は大きい。** (the line of the Letter for this act; open to read, never explained) → exit |

**All the time:** tap one of the red posts far upstream, and Nagi says はし？ ない！ and rows like a madwoman. That is also the fast-forward for trips. Tap the bag: a wet paper nose (`s21.bag`); near Nagi: she sniffs the envelope and looks round for the orange. Tap Gama: he takes a very deep breath and says "ni-wa".

### What she thinks

*A haystack is shouting at me. te, ga, mi … it means the fox. Is that its name?*
*Now it points at the tree. "ki". There is my tree sign, and a squiggle under it. One light, one hook. Oh. That is how they* write *it.*
*"ka-wa". My river sign. So those two are ka and wa … and now there are kas everywhere.*
*(before this: ki. One light, one empty light under a squiggle. In it goes. The tree is green. So the squiggle says ki.)* *Why doesn't it move? She's stuck on something. 上, 下. A thing above a line, a thing below a line. Up?* (laughs) *Up.*
*Four people in the boat. The wet one wants ka-sa. There is my ka! And the other board has my wa. So … that hook sign is sa. Ha, umbrellas. The crab: ka-ni. Two with ka. Who are those seven over there?* (laughs) *ni-wa: I can read that.*
Likely wrong turns: she puts "ka-ni" on かめ: the whole island grumbles, and she remembers it. Or "ka-sa" on にわ: *wa* already burns there, the lights knock together, and a wave comes.
*Those logs have eyes. wa-ni. I can read that. I have never seen that word and I can read it.*
*ka … me. The last one.* (silence) *Oh my god, it's a turtle.*
*Up the river. The mountain is up.*

### Help

| Stuck at | Look | Think | Show |
|---|---|---|---|
| F1, F2 | ear at the floating light | light → hook | carries the light in its teeth and hangs it |
| F3 | ear at the crank | walks along the tight rope from boat to crank | sits down on the handle |
| F4 | ear at whoever is speaking | his lights → his board | takes the lights to the right board |
| F7 | ear at the two lights over the island | the lights → the board on the island | hangs them |
| F9 | looks up at the mountain | mountain → 川上 | – (either stone works in the end) |

### The moment

The stroke ends, the stone opens: one amber eye, wet, as big as a door. Hold 0.8 s, nothing moves. The colour starts in the eye and runs over the head, up the neck, over the shell, one six-sided plate after another; seven of them light up with the signs she knows. Then the island rises two metres, the ferry with it, water falls off the rim, the pine shakes, two sleeping birds complain. The old stone 島 (*island*) slides off and sinks. River Folk were right and Stone Folk were wrong, for once. Nagi goes on rowing. In the air.
**Sound:** after the silence one very low note, bell and breath together, that you feel more than hear. Then the falling water, then the main tune of the act for the first time in full.

**New move:** hang a heard word. Taught by F1: one light, one hook, one sign, and nothing else to do. **Its twist:** a board can be a name. The last place on the map wakes up when it is called.

**Time:** 5 to 6 minutes (tools/pace.mjs: 199 s of play before, 130 s now).

**Extras.** (1) *The fish stall* (`F`, right in front): nobody is there, only a box for coins, as at many roadside stalls in Japan. Nagi reads out her shopping list as you pass: "ta-ko, i-ka, ta-i, ka-i, ko-i". Five boards, five white shapes, three new signs た こ い, exactly one solution (checked; the guessing bot needs 7.8 tries). Reward: the raft in colour, three stones for II-2, and Nagi's supper. (2) 島 = a bird 鳥 on a mountain 山: tap the stone before the turtle wakes and it goes into the Leafbook as "island. This one was not." (3) Splash Nagi five times and she puts up an umbrella.

**Build it cheap.** One water plane, six islets from the same rock and moss kit, boards from one instanced mesh. The tour is one spline with four stops. Four crocodiles are one model, three quarters under water. The turtle is an island until F7: only the boulder's lid, the neck and one lift animation are new; the shell plates are one instanced hexagon that the Leafbook reuses. Passengers sit; no walking on the boat.

---

## 3. II-2 · Ask the Water Nicely (the Echo Pools) · `a2s2`

**In one line:** the water gives you whatever you can spell, and it takes you at your word.
**The picture:** a hand of water as big as a house lays two red lacquered chopsticks across a ravine in the moonlight, as carefully as you lay yours on a plate.

Reveal words: `あめ 雨 かみ て はし 木 橋 かさ おりがみ はな`. Shots: `main` (44 m wide), `cup` (9 m), `moonpool` (27 m wide, only 16° down, so that the Hand stands against sky and moon), `bridge` (20 m). In `moonpool` the picture is symmetrical: 木 on the left bank, 喬 on the right, and between them the place where the bridge should be. The picture *is* the character 橋, with a hole in it.

### Map

```
II-2 ECHO POOLS
  +-----------------------------------------+
-15|                       X                 |
-13|................              ...........|
-11|.......s........              .......s...|
 -9|................              .......O...|
 -7|................     ~~~~     ...........|
 -5|.............a..  ~~~~~~~~~~  ...z.......|
 -3|....s..........B ~~~~~~~~~~~~ .B.........|
 -1|................ ~~~~~~~~~~~~~...........|
  1|...............P ~~~~~~~~~~~~ ..........E|
  3|...........K....  ~~~~~~~~~~  ...........|
  5|..Y.............H    ~~~~    h...........|
  7|........C.......    ~~~~~~~   ...........|
  9|...G..f.f.f.....    ~~~~~~~   ......s....|
 11|................    ~~~~~~~   ...........|
 13|...........l....    ~~~N~~~   ...........|
 15|                    ~~~~~~~              |
  +-----------------------------------------+
   -20       -10        0        10        20   x; z on the left
```
| | | | |
|---|---|---|---|
| `C` **the Cup**: a stone bowl, 2.2 m across, a whirl cut into its rim | `~` **the Moon Pool**: the same bowl, thirteen metres across, the same whirl, water 2 m below the banks | `f` three frogs: か flat like a pancake, え round like a ball, る long like a bottle | `K` Kachi and his cupboard |
| `G` old rain stone under a willow (`Y` = old post box): one line, and under it four hollows with dew in them: 雨. On top sits a small stone frog, holding a leaf over its head | `P` a post with an old note: はしを ください | `B` two red bridge posts, one on each bank, with nothing between them | rope along both rims, every few metres a tiny board: はし ("edge") |
| `H` old stone at the lip of the Moon Pool: 手, board て | `h` far lip, under a leaning rock (dry when it rains) | `a` pale rock on the near bank, `z` pale rock on the far bank: something is carved on each, too dry and faint to read | `s` small dry frogs on ledges, holding out their hands |
| `l` flower bed, board はな, old stone 花 | `X` waterfall, a thread | `N` Nagi's boat in the lower water. She sits in it with her back to the ravine | exit `E`: lights of a theatre between the trees |

**Must hold.** 木 on the left bank, 喬 on the right one, at the same height, the gap between them, all three in one picture. Cup and Moon Pool carry the same whirl and are both seen in `main`. No way to the far bank except over the chopsticks, no way out except from the far bank. On each bank one dry place from which a pool can be opened. Behind the Hand nothing but sky, mist and moon. The bridge is wide enough for three lanes.

### How the water works

**One sentence:** *what is said at the water comes back as signs; what is spelled into it comes back as a thing.*

1. **Signs from speech.** When River Folk talk beside a pool, their rings land on the water, the sign appears in each ring, and a stone with that sign drops onto the rim. It is hers. The more people she makes talk, the more signs she owns. (On the main path: あ め · て · か み · ち い さ · て す · あ り か と う · お り か み · は し を く た さ い · お お き い · さ む い · な い · こ の は し わ た る へ か ら す. With II-1 that makes 29 signs, enough for 88 of the 185 words in `echo.ts`.)
2. **Things from signs.** Tap the bowl: the camera leans in, her river stones lie along the bottom of the screen in the order of the sound table, her picture leaves above them. Tap a stone and it hops onto the water, next in line (ten places: the longest word has five signs, and をください another five). Every stone can be used as often as she likes. Tap a floating stone and it hops back. Tap the water, or Enter: the pool answers. `echo(word, kanji, times)` decides; count `times` for each pool separately, so that the big pool's first はし is the chopsticks. **Small signs:** there are no small stones. つ や ゆ よ count as small ones wherever a word needs it: きつて gives the stamp, きって. (Compare both words with all small signs made big. Nine words need it, no two collide; checked.)
3. **A picture beside the word** says which one she means. Drop a leaf in: the Hand catches it, turns it round, cannot read it, and holds up as many fingers as the word has sounds. That many empty rings open. So the leaf alone already tells her how many signs to look for.
4. **Size.** What the Cup gives is small. What the Moon Pool gives is huge. The frogs comment every time: ちいさい！ or おおきい！
5. **Things go home.** Throw a thing back in, and the pool says its name, sign by sign. At most eight things stand on a bank; the oldest one gets soggy, bows and slides back in.

### The Hand, て

The pool has somebody in it: a hand of water. It lifts out what she asked for, holds it, sets it down, and has opinions. Never a voice, never a face. In the Cup it is 60 cm tall and quick. In the Moon Pool it is nine metres tall and very careful.
Poses (16, all of them reused): rise · offer, palm up · hold between two fingers · set down · open fist · wave · high five · thumb up · one finger wagging · shrug (a turn of the wrist) · counting one, two, three · listening, cupped · fist · scissors · walking on two fingers · squeezing.
**Why it is worth it:** it gives a wishing well a personality; every one of the forty things below appears through it, so none needs an entrance of its own; and *te* is a word she will never forget again.
**Cheap:** the camera never turns, so the Hand is a flat jointed cut-out (palm, five fingers of three pieces, forearm) with drawn water lines, foam at the fingertips, one splash to hide every change of pose. The fox hides from it: wet hands and paper.

### Colour

| Moment | What gets its colour |
|---|---|
| start | white ravine, thin ink; the only dark thing is the Moon Pool |
| あめ + 雨 at the Cup | the bank round the bowl: willow, moss, three green frogs |
| かみ + 紙 | the paper stays white, that is the joke. Kachi's coat turns indigo |
| て | the Moon Pool: night blue, the moon in it |
| はし | two lines of vermilion and gold across a white ravine. Nothing else. Hold it |
| **雨, big** | **the great flood of the scene:** everything the rain touches: wet slate, moss, black pines, a hundred small frogs |
| 橋 | red planks, amber lanterns, a line of umbrellas |

### The three words, and why she can solve them

| | What she hears or sees | What the water gives | What settles it | How she can know |
|---|---|---|---|---|
| **あめ** | か holds out a hand and looks at the sky: "a-me?" え opens his mouth: "a-me?" One word, two wishes | candy, as often as she likes | **雨** from the rain stone | the stone frog on it holds a leaf over its head; the sign shows drops under a line; か's hand is still out; the Hand shows two fingers, and she has two signs left to try |
| **かみ** | Kachi holds up a limp scrap and an empty drawer: "ka-mi …" | hair · a small god · hair | **紙**, an old plate on the empty paper drawer | the plate hangs exactly where the paper should be. Second time she uses the trick |
| **はし** | the note: はしを ください. Kachi reads it, points at the gap: "ha-shi" | chopsticks · (2nd time) the edge | **橋**, broken in two: 木 on this bank, 喬 on the other | she has to *make* the picture. Third time, with a twist |

**Rebuilt on 28 December (stage 6).** One wish at a time. The first three are all at the Cup, in one close picture: **two sounds · the same two sounds and a leaf · two new sounds and a leaf**. Whoever has the wish says it, and brings the leaf when it is needed (`turns()`): か brings 雨 after the first candy, Kachi 紙 after the hair. As many **empty rings** lie on the water as the word has sounds; only the signs that are needed (and a few she knows) lie on the tray, five at first, ten at most, `…` turns over the whole bag (`tray()`); and **when the word is whole the water answers by itself** (`wish()`), no button. What belongs to later is blank and still: the rain stone, the paper tray, 手 and て, the note, the flower bed, and the big pool itself (one slow bubble when she clicks it) (`later()`). An old stone that has not had its turn wears a pale crust; it cracks and falls off when the stone is needed (`crumble()`). The empty rings are gold and lie on the water before she opens anything. At the lower edge lies only the leaf that is asked for now. From the umbrella on the strip has a line of its own for the leaf on the far rock (`goal.2-2.half`). When the drawer is full the picture opens, and there is a second pool, as large as a house. The two drops (E10) come after the umbrella, never while she asks for it.

### What happens

| State | She sees | She does | What the game does, and what comes next |
|---|---|---|---|
| **E0** | The turtle sets the boat down. Nagi stays in it, back to the ravine. `s22.arrive` | walks | → E1 |
| **E1** the Cup | The frogs round the bowl. か and え say "a-me?", each with his own wish. The rings touch the water, あ め appear in them, two stones pop up. る rolls them back in. A small hand of water comes up with a candy; え swallows it. All three high-five the Hand: "te!" か's other hand is still held out to the sky. Repeats every 12 s | taps the bowl | first look at the pool view, `nud.spell` → E2. (She now owns あ め て) |
| **E2** two wishes | | spells あめ: candy, `echo.ts` line. Takes the leaf 雨 from the rain stone, drops it in, adds あめ | A cloud the size of a cushion climbs out of the Cup and rains on か. He closes his eyes. 雨 has its sound → E3 |
| **E3** three presents | Kachi walks up; his cupboard is empty, the wind has taken his play. "ka-mi …" | spells かみ | 1st: hair, on Kachi. 2nd: a small god: かみです。 The frogs: ちいさい！ 3rd: hair again, another style. With 紙: **paper**, forty sheets. Kachi: ありがとう。 He folds one: it comes out as a ball. He tries to say what he wants: "o-ri-ga-mi". The rings land: お り か み. The light says *ga*, the stone says か. The pool cannot write it. If she spells おりかみ: nothing. **This stays open until it rains** → E4 |
| **E4** the note | Kachi leads her to the post. Behind the gap, his theatre. He reads the note aloud over the water: "ha-shi o ku-da-sa-i". (On the way え hops too close to the rim; る pulls him back: "ha-shi! ha-shi!" and points at the little board on the rope) | spells はし at the Cup | a pair to eat with. ちいさい！ Kachi has his supper with it. → she looks at the big pool → E5 |
| **E5** waking it | In the Moon Pool her stones only float. One slow bubble. It is asleep. The frogs run to the old stone at its lip, 手 and て, and call: "te! te!" | drops て into the Moon Pool | **The Hand**, nine metres. Water runs off the fingers. It cracks its knuckles. 手 has its sound. The frogs, very quietly: "te …" → E6 |
| **E6** chopsticks | | spells はし | The Hand goes down to the bottom and comes up with two lacquered chopsticks, sixteen metres long, weed on them, and lays them across the ravine. On each thick end a sign is carved: 大. おおきい！ `s22.sticks`, then `s22.big` when she looks at the sign, `s22.quarrel` when she looks at Nagi, who has pulled her hat over her eyes → E7 |
| **E7** across | Kachi tries one foot, with the cupboard on his back, and turns round. The frogs shake their heads | walks over, arms out, `s22.cross` | far bank. On every ledge small dry frogs hold out their hands: "a-me? a-me? a-me?" → E8 |
| **E8** rain | | spells あめ + 雨 in the big pool | The Hand opens flat. A sheet of washi lies in the palm. She writes 雨 on it (asked, can be skipped); it tickles, the fingers twitch. **On each of the last four strokes, the four drops, one drop falls somewhere:** on a frog's nose, on Kachi, on Nagi's hat, on the pool. Then the Hand closes over the sheet, reaches up past the moon, takes a cloud, and **wrings it out like a cloth** → E9 |
| **E9** wet | Everything has its colour. The pale rocks turn dark, and now the carving shows: 木 on this side, 喬 on the other. The frogs: さむい… The nose is gone from the bag; she holds the bag shut with both hands and runs to the nearest dry place, with a pool in reach: the leaning rock on the far side, Kachi's big umbrella on this one. She will not step out | spells かさ. Nobody tells her to. (Kachi opens the red one from II-1 over his cupboard: "ka-sa!") | The giant Hand holds **one small umbrella between two fingertips over her and the bag**, and follows her until it needs its fingers for the bridge. Then it gives her the umbrella. The nose comes back out |
| **E10** two drops | | opens either pool while it rains | か lies on the rim. `acc.2`: the fox shakes a wet branch, and two drops fall on it: が. `nud.rain`. **From now on, for ever,** a tap on a floating stone that can get heavier gives it two drops, and the next tap sends it home: か → が → home. は → ば → ぱ (one round bubble instead of the drops) → home. All other stones go home at once, as before. She spells おりがみ: a sheet folds itself, corner over corner: **a cat, a fish**. Kachi's actors. The fox has seen this trick before and looks elsewhere |
| **E11** two halves | A rock with half a sign on each bank, with the ravine between them | lifts 喬 (it comes off as a leaf of stone), carries it across under the umbrella, sets it beside 木 | 木 + 喬 = **橋**. The crack closes with a line of gold. *The word for bridge was broken in two, one half on each bank.* Then はし + 橋 in the Moon Pool: the Hand lays red planks across the chopsticks, one by one, *tok, tok, tok*, each a note higher, bends the whole thing up into an arch, and tries it out: it plays the bridge like a xylophone, with two fingers → E12 |
| **E12** this *hashi* | Before anybody can set foot on it, Nagi stamps up the bank, plants a board and reads it out, one knock for every sound: **この はし わたるべからず**. She stands in the middle of the bridge with her arms crossed | tries left: Nagi runs to the left rail, "ha-shi!" Tries right: the right rail, "ha-shi!" Walks **down the middle**, where nobody is standing now | Nagi looks at the feet, at the board, at the rail. The board says *do not walk on the* hashi. The *hashi* is also the edge. She wrote it herself. She turns away. From behind, the straw coat is shaking. The others follow in single file, exactly in the middle, toes together: Kachi with cupboard and umbrella, the frogs, the small god, and last the little Hand from the Cup, on two fingers. Nagi goes back to her boat and rows under the bridge. Twice → exit |

Order: E1–E4 as she likes after E1. E10 any time after E9. E9 before E11, because her hands are on the bag.

**For E12, exactly:** the deck has three lanes (`bridgeLeft`, `bridgeMiddle`, `bridgeRight` in the layout). Nagi starts in the middle. A tap on the middle or on the far bank: the courier walks up to her and stops; the pole knocks on the board. A tap on a side lane: Nagi is there first, and now the middle is empty. After two taps on the middle she cannot bear it and goes to the rail by herself to show what the board means: "ha-shi!"

**The bridge and the old quarrel.** The planks lie *on* the small stone's chopsticks. So it is both, a bridge and chopsticks, and everybody was right. Nobody says so until IV-3.

### What she thinks

*They keep putting those two stones in and a hand – a* hand? *– gives them candy. But the flat one doesn't want candy. He wants … he's looking up.*
*a, me. I can do that. Ha, candy. Again. Pink. OK, he's still sad. That rock looks like rain. What if I put the rock sign in? Two fingers. Two what? Oh, two signs.*
*ka-mi. Hair!* (laughs; it is on Kachi's head) *Again. Who are you. OK, it doesn't know which one I mean. There's a sign on the empty drawer.*
*ga? It says ga but the stone is ka. Broken? Later.*
*ha-shi. That must be a bridge. … Chopsticks. Of course. Small. Hm. There's a bigger pool.* (the Hand rises) *WHAT.*
*There's my "big" sign on it, from the little stone at the start. He* made *these.*
*So if I do the rain in the big one …* (watches a cloud being wrung out) *I did that.* *Oh no. The fox is paper.* *ka-sa! I know that one!*
*木 here. And over there half of something. It's one sign in two pieces.*
*She's guarding the sides. She is literally guarding the sides.*

Likely wrong turns, and what they give her:
- *She spells かわ, き, つき, anything she knows.* All of it works. That is the toy.
- *She drops 雨 into the Cup alone.* Two fingers, two rings: the next step is on the screen.
- *She spells はし five times in the big pool.* Second time the Hand runs a finger along the rim (edge). She will need that at E12.
- *She drops 木 in with はし.* The Hand holds the leaf next to the chopsticks, tilts, almost: half right. It hands the leaf back.
- *She walks the chopsticks before the rain and finds nothing over there.* The dry frogs' wish is the only thing that moves, on both banks.

### Help

| Stuck at | Look | Think | Show |
|---|---|---|---|
| E2 | ear at か's open hand | rain stone → Cup | drops the leaf 雨 in |
| E3 | ear at the empty drawer | plate 紙 → Cup | brings the plate |
| E4–E5 | looks from the Cup to the Moon Pool | whirl on the small rim → the same whirl on the big one | pushes the stone て over the edge |
| E8 | ear at the frogs on the ledges | rain stone → Moon Pool | puts あ and め in |
| E9 | (in the bag) sneezes | Kachi's red umbrella → the pool | か rolls in by accident |
| E11 | ear at the far rock | far rock → near rock | sits down on 喬 |
| E12 | looks along the middle plank | – | walks down the middle, tail up. Nagi lets it pass |

### The moment

Two candidates, and I would spend equally on both. **The chopsticks:** all sound goes, only drops from the lacquer; a low wooden *donnn* as each one touches the far bank; then nothing for two seconds; then one frog, very small: "o-o-ki-i". **The rain:** four single drops, *plip*, each a note, on the last four strokes; a held breath; the squeak of a wrung cloth, enormous; and then rain on every surface at once, and the frogs of the whole valley starting to sing.

**New move:** put signs into the water, take out a thing. Taught by the frogs in E1: letters in, candy out, no text. **Its twist:** the picture that settles the word has to be built first, from two banks (E11).

**Time:** 12 minutes on the main path (E1–E3: 3 · E4–E7: 3 · E8–E10: 3 · E11–E12: 3). Most people will stay longer.

### The pool as a toy

**Forty things worth drawing.** One system: everything the water gives is **folded paper**, a wet sheet that opens into the thing (a flat card with 10 to 25 facets, one mineral colour, ink edge). All in one atlas and one instanced draw call; walking, hopping, swimming and flying are four wobbles in the vertex shader. They go limp after a while and slide back in, which is how the bank tidies itself. 20 are new drawings, 2 are large models, 18 are shared with other scenes. Ids and captions: `src/lang/echo.ts`. *Comes:* `up` the Hand lifts it out · `palm` the fist opens · `worn` it lands on the nearest head · `held` the Hand keeps holding it · `swim`, `leap`, `sky`, `down`, `grow`, `laid` as they say.

| # | Spell | Beats | Result | Comes | Then | Tags | Art | In II-2 |
|---|---|---|---|---|---|---|---|---|
| 1 | はし | ha-shi | `chopsticks` | laid | Cup: a pair to eat with. Moon Pool: the pair Nagi sank. | tool | hero | yes |
| 2 | はし + 橋 | ha-shi | `bridge` | laid | Planks, one by one, on whatever chopsticks are there. Cup: a toy bridge, and frogs queue for it. | ride | hero | yes |
| 3 | あめ | a-me | `candy` | palm | A new colour every time. Rolls to the nearest open mouth. | food | new | yes |
| 4 | かみ | ka-mi | `hair` | worn | Lands on the nearest head and stays. A different hairdo each time. | wear light | new | yes |
| 5 | かみ (2nd) | ka-mi | `god` | palm | Bows, hair over its face. From now on it looks up hopefully whenever anybody says "ka-mi". | god small | new | yes |
| 6 | かみ + 紙 | ka-mi | `paper` | up | Forty sheets go up like a fountain and come down like snow. | paper light | new | yes |
| 7 | おりがみ | o-ri-ga-mi | `origami` | palm | A sheet folds itself into a paper copy of the last thing called. | paper light | reuse | rain |
| 8 | はな | ha-na | `nose` | up | Sniffs its way across the bank. Sneezes at flowers. | body | new | yes |
| 9 | はな + 花 | ha-na | `flower` | grow | Flowers open from the pool outward, over the whole bank. | flower | II-3 | yes |
| 10 | かさ | ka-sa | `umbrella` | held | The Hand holds it over you, two fingers on the handle. | wear shelter light | II-1 | yes |
| 11 | かさ (2nd) | ka-sa | `strawhat` | worn | Spins down onto the nearest head. | wear light | II-1 | yes |
| 12 | かに | ka-ni | `crab` | up | Leaves, sideways. Pinches the first nose, tail or toe on its way. | small pinch | II-1 | yes |
| 13 | わに | wa-ni | `crocodile` | swim | Bows, lies down in the pool with its mouth open, waits. | water big scary ride | II-1 | yes |
| 14 | かめ | ka-me | `turtle` | up | Sets off towards the big one down by the boat. Arrives after four minutes. | small slow | II-1 | yes |
| 15 | たこ | ta-ko | `octopus` | up | Shakes everybody by the hand, all at once. | water hold | II-1 | yes |
| 16 | たこ (2nd) | ta-ko | `kite` | sky | Pulls its string tight. Needs somebody to hold it. | sky string light | new | yes |
| 17 | こい | ko-i | `carp` | swim | Circles. Call it twice and the two of them draw a heart with their wake. | fish water | II-1 | yes |
| 18 | さかな | sa-ka-na | `fish` | leap | Leaps, looks round, leaps back. | fish food water | II-3 | yes |
| 19 | ねこ | ne-ko | `cat` | up | Wet. Furious. Then pushes things off the rim into the pool, one by one, looking at you. | hunter | II-3 | later |
| 20 | いぬ | i-nu | `dog` | up | Shakes itself. Fetches whatever falls into the water. | hunter friend | new | later |
| 21 | とり | to-ri | `bird` | palm | Flies up to the highest thing there is. | bird sky | II-4 | yes |
| 22 | にわ | ni-wa | `garden` | up | A garden on a tray, with a rake for one finger. The Hand rakes it. | small | II-4 | yes |
| 23 | にわ (2nd) | ni-wa | `twobirds` | palm | Two birds. They look at you, then at each other. (She will need this in II-4.) | bird sky | II-4 | yes |
| 24 | かえる | ka-e-ru | `frog` | up | Says it was here first. Our three frogs line up to look at it. | small | cast | later |
| 25 | きつね | ki-tsu-ne | `fox` | up | A real one, orange. Walks once round your bag. Tegami shows only its ears. | hunter | II-3 | later |
| 26 | うさぎ | u-sa-gi | `rabbit` | leap | Out of breath. Hops over whatever lies in its way. | small | new | rain |
| 27 | しか | shi-ka | `deer` | up | Bows to anybody who bows. Eats paper. | big eatsPaper | new | yes |
| 28 | さる | sa-ru | `monkey` | up | Bathing. Takes any fruit it sees and any hat. | thief | new | yes |
| 29 | ざる | za-ru | `sieve` | worn | Lands upside down over the nearest small thing. It walks on, under the basket. | wear | new | rain |
| 30 | ふた | fu-ta | `lid` | up | Rolls, wobbles, lies down with a long ring. | roll | new | later |
| 31 | ぶた | bu-ta | `pig` | up | Sees the lid and is worried. Puts it on. | big | new | later |
| 32 | かき | ka-ki | `persimmon` | up | Ripe. Drops off the finger with a soft sound. | food | new | yes |
| 33 | かぎ | ka-gi | `key` | up | Points at the nearest thing that is shut. | key | new | rain |
| 34 | はこ | ha-ko | `box` | up | Inside is a smaller pool, with a smaller Hand. It waves. | box | new | yes |
| 35 | くも | ku-mo | `spider` | down | Lets itself down from above on a thread. | string bug | new | later |
| 36 | おに | o-ni | `ogre` | up | Stamps, roars, feels about for its glasses. | big scary | new | yes |
| 37 | おばけ | o-ba-ke | `ghost` | sky | Screams, sees you, hides behind the willow. | scary light | new | later |
| 38 | すし | su-shi | `sushi` | swim | Six plates go round and round the pool. Take one as it passes. | food water | new | yes |
| 39 | つき | tsu-ki | `moon` | swim | Bobs up, sees the one in the sky, turns pink. | light | II-3 | yes |
| 40 | ふね | fu-ne | `boat` | swim | Small passengers climb in and sit down. | ride water | II-1 | later |

**Thirty-four more that need no drawing.** *The Hand does it itself:* て waves, next time a high five, next time rock, paper, scissors · はし (2nd) one finger along the rim · なし opens, empty, shows both sides · いし a fist; it opens: one pebble, on the nearest toe · め thumb and finger make a ring and it looks at you through it · みみ rabbit ears behind the nearest head · くち a hand-puppet mouth that talks whenever somebody else does · あし two fingers stroll along the rim and trip (2nd time a reed, the same word) · はさみ snip: cuts any string on the bank, the kite is free · うそ a drum roll, great secrecy, it opens … empty · はい thumb up, everybody nods · いいえ one finger wags, everybody shakes their head · きみ points at you (2nd time an egg yolk, the same word) · からて chops a drop in two.
*The world does it:* あめ + 雨 rain · ゆき snow, upwards · かぜ everybody sneezes, 2nd time wind: everything light blows to the other bank · あさ fifteen seconds of dawn · よる night again · ほし a star falls in and goes on shining on the bottom · さくら twenty seconds of petals, everybody sits down · かわ a brook once round the bank, all swimmers move in · なみ one curled wave washes the bank clean · にじ a rainbow by moonlight, all silver (2nd time far away a clock strikes twice: *ni-ji* is also two o'clock) · しろ (2nd) white paper for two seconds, then every colour back at once · ゆめ everything lifts off the ground and drifts · うた everybody sings a round · すき the water turns pink and everybody comes and sits down around you · あい the night turns its deepest blue and for one second the moon in the water is a heart (*ai*: indigo; love) · かわいい round eyes and pink cheeks on everything for ten seconds, the crocodile included · ありがとう everybody bows, the Hand too · おやすみ everybody lies down · さようなら everybody waves and goes home · ばか the hills answer, one after another, politely.

**Every other word in the dictionary** gets one shared answer: a wet **parcel** tied with string, her word on the label, and the caption from `echo.ts`. It wriggles. Open it: a smaller parcel. **A word that does not exist:** a line from `ECHO_NOTHING`, and the Hand, to cheer her up, makes a shadow animal on the rock wall (five poses). If `echoAlmost` finds a near miss, the one wrong stone rocks.
**Her own name.** Until III-4 the water does not know it: that surprise belongs to the envelope. If she comes back after III-4 and spells it in hiragana, the Hand points at her, and bows. If the giver has set his name and she spells that: it points past her, out of the picture, and makes a small heart with thumb and finger.

**They meet.** Each thing has up to two wishes, a tag and one of six shared actions (*chase, eat, wear, ride, hold, startle*). When a wish stands within four metres it comes true. That gives, among others:
cat chases fish, fish slaps it and swims off · dog chases cat, both asleep after one round · bird eats spider · crab pinches the nose, the nose honks · nose near flowers: a sneeze that blows everything light away · umbrella and wind: whoever holds it takes off · **umbrella and ghost: the umbrella opens one eye, sticks out its tongue and hops on one leg** (a real old Japanese ghost) · rabbit hops across the crocodile (a real old tale) · bird cleans the crocodile's teeth · deer bows when anybody bows, and eats paper; the fox leaves · monkey steals persimmon, and if there is a crab, throws it (another old tale) · monkey and hat, monkey and hair: puts it on and copies you · octopus flies the kite, both are *tako* · chopsticks and any food: they feed the nearest mouth · key and box: click; the smaller Hand waves · lid and pig: hat · cat and box: it gets in and cannot be moved · two carp: a heart · ogre and candy: it sits down and cries, happily · the small god and any food: accepts it as an offering, and rings a bell so small that you only see it · snow on hair: a white wig · anything small and the big cat: they climb on it and sleep.
**Big and small** doubles all of it: a cat from the Moon Pool sits in the pool like in a bath.

**Extras.** *Ask nicely:* any word + を ください (the words of the old note). The Hand bows first, and gives two. The post box (the fox sits on the sign). かさ a second time near the small god: a straw hat; it wears nothing else from now on. The flower bed: はな gives a nose, はな + 花 the flowers (花 is also given in II-3). 雨 + 云 = 雲, the curl 云 lies under the willow after the rain. After the act the pools can be visited again from the Leafbook, with all 46 signs: then every one of the 185 words works.

---

## 4. II-3 · The Cat Loves the Fish (the Paper Theatre) · `a2s3`

> **How it plays since stage 6 (28 December).** What stands below is where the ideas come from; this is what she does. *One thing to do at a time, every deed answered at once, and the theatre itself grows with the evening:* what is not needed yet is not there yet. (1) Only the stage and the beam over it. One tree hangs there, two are only drawn, one golden empty leaf over the stage: 木, 木, a wood. (2) A ray of sun, the **right door** swings open with an empty frame: 来, and cat and fish come, in colour. (3) The words come up, the **cord** falls down: she pulls it, the cat eats the fish. (4) Only が and を are awake: one click, they change places, the lamp goes over to the fish, and it is played at once. (5) Three leaves, 朝 雪 夜: each shows what it is; the night is the flood. (6) The frame is empty again: 月. (7) つき on the shelf: whatever stands before を is eaten (the moon eats the cat, too). (8) Everybody goes home while three frogs climb up: か え る, every frog is answered by its hook. (9) The moon flies home; the **left door** opens, one sign is missing: 好. (10) One word is missing, and it stands in the title: the drawer **かく** has a brush in it, she writes と, it becomes a round word. (11) cat *and* fish. Then the **chest**, and the stage is hers.
> A sentence that says something new is played by itself after a breath (the little Hand pulls the cord); the cord plays it again. Code: `Theatre.grow`, `Rail.only`, `Rail.pair`, `Story.plays`, `Story.gapAt`.

**In one line:** you are the director; the puppets do exactly what is written, and so does the sky.
**The picture:** a dark river, no moon, and on a small stage a paper cat with a light shining in its belly, very sorry.

Reveal words: `来 ねこ さかな 朝 夜 つき かえる 好き あなた 花`. Shots: `main` (32 m wide, 11° down: the stage in the middle, the front row from behind, the real moon at the upper right, close enough to look over the edge of the stage), `rail` (17 m), `sky` (tilts up with the moon), `faces` (the front row, seen from the stage).

### Map

```
II-3 PAPER THEATRE
  +-----------------------------------------+
-15|                                    M    |
-13|                                         |
-11|                                         |
 -9|                      T                X |
 -7|                      B                  |
 -5|                #############            |
 -3|                #############            |
 -1|              S                 D        |
  1|           K ====1o==2=o==V=c=C=         |
  3|               H                         |
  5|          g            Y                 |
  7|                 e rk          q         |
  9|            q              q             |
 11|                                         |
 13|     t                                   |
 15|                                         |
  +-----------------------------------------+
   -20       -10        0        10        20   x; z on the left
```
| | | | |
|---|---|---|---|
| `#` the stage: Kachi's cupboard, unfolded six times, 13 m wide | `T` title board: ねこと さかな | `B` a beam with three hooks: backdrop cards hang here | `S` the script board, two lines |
| `1 o 2 o V` **the rail**: word, round tag, word, round tag, action | `c` the cord: pull it and the puppets play | `C` the card stand: whoever is called next comes on. Such stands exist in real Japanese theatres | `D` two drawers: かく (brush in it), よむ (the script in it) |
| `K` Kachi | `H` a bucket with the little Hand in it. It works the curtain. It is the stagehand | `e r k` the three frogs, front row, in the wrong order: え る か | `Y` you, at the rail |
| `q` audience with lanterns | `g` the small god on a cushion. Stands up and bows whenever somebody says "ka-mi" | `t` the turtle, watching | exit `X` across the water |

**Must hold.** Stage and real moon are in one picture, the moon so near that it could be sitting in the audience. The title with its と can be read from the rail. The front row is seen from behind, but in K5 the three frogs turn round to her, and then their bellies can be read. The three hooks of the beam hang side by side.

Everything the puppets are made of is the folded paper from II-2: a cat, a fish. Actors on sticks, flat, jointed; the same cut-outs as in the pool.

### Two places for words

- **Above the stage, pictures** (kanji, hers): *when and where.* Kachi has a drawer of old cards, 木 人 雪 日 来 朝 夜; he cannot read them and has always put them up by luck. The whole beam is one target: a card goes to the first free hook. Cards side by side join as in Act I (`fuse(cards, 'lr')`: 木 木, 林 木, 人 木, 日 月). 夜 and 朝 take 日 down, and each other; two-sign words do not (花 beside 火 waits for II-F). Every picture leaf she owns works too: 山 川 木 林 森 火 雨 月 花 橋 門 …: each unfolds one paper layer behind the actors. **The audience calls out what it sees** ("mo-ri!", "yo-ru!"), and so every leaf she hangs gets its sound. Nobody has to teach her the readings of Act I: the theatre does it, by applause.
- **In front of the stage, sounds** (kana, theirs): *who does what to whom.* Round tags: が lights a lamp over the one who does it. を lets down a hook on the one it is done to. に pushes a small boat under the place it goes to. と ties two together with a cord. The tag shows its job the moment it hangs, before anybody plays.

The rail has five hooks: word, tag, word, tag, action. In the free show (K7) one more pair unfolds, seven in all: あげる and なかに need them. Whatever is not on it stands on the ledge below. Tap a plate, tap a hook: it goes there, and what hung there comes down or changes places. Round hooks take only round tags. An empty hook is allowed: the stage then shows what is missing (see the end of this chapter).

### The play

Two lines stand on the script board and never change: **ねこは さかなが すきです。だから、…** (*The cat loves the fish. So …*) The rest is on the rail, and the rail is hers.

| State | She sees | She does | What the game does, and what comes next |
|---|---|---|---|
| **K0** | The cupboard unfolds. The fox climbs out of the bag to look at the actors. Front row: きつね？ – いいえ。てがみです。 `s23.arrive` | – | Kachi claps twice: はじめましょう！ → K1 |
| **K1** the wood | On the beam hangs one old card, 木, and on the stage stands one paper tree. "ki!" says the front row. Kachi spreads his arms: it should be a *wood*. He takes the next card from his drawer and hangs it beside the tree: 人. "hi-to!" A paper man walks up and leans against the tree, the two cards slide together, **休**, as with the guard in I-3, and the whole house falls asleep. Kachi, the frogs, the fox. Only she is awake | hangs her 木 on the beam | The sleeper wakes up, takes his hat and leaves. 木 木: **林**, "ha-ya-shi!", a grove unfolds behind the tree. 木 once more: **森**, "mo-ri!", a paper wood four layers deep. (If she hangs her 林 or 森 straight away, the trees still come up one by one, and all the names are called.) → K1b |
| **K1b** 来 | Now Kachi thinks he has understood it. He draws two more cards by luck. 雪, "yu-ki!": it snows, inside, on him; he sneezes and takes it down again. 日, "hi!": a paper sun goes up on a stick, **and one real sunbeam falls through the rain clouds onto the front row.** Nobody thinks anything of it. But the stage is empty, and so is the card stand. He holds out the last three to her: 来 朝 夜 | puts 来 on the stand | A puppet walks on: ねこが きました。 The card swings, ready. Taps it again: さかなが きました。 (Other cards on the stand: nobody comes. Cards on the beam: the scenery changes) → K2 |
| **K2** the old ending | Kachi reads his two lines. The rail fills itself: **ねこが さかなを たべる** | watches, 6 s | Gulp. The cat has a fin now. The front row cries. でも… He looks at the rail, he looks at her. また… Curtain, everybody back to the start. `nud.play` → K3 |
| **K3** the other ending | Two actors, two tags, one action | swaps the actors or swaps the tags (tap one, tap the other: they change places), pulls the cord | さかなが ねこを たべる: the fish swells, gulps, has ears. The river laughs. Then a very round fish stands there alone. でも… また… If she changes only the order (さかなを ねこが …): exactly the old ending. *The tag gives the job, not the place.* Checked: four rows, two stories. By day there is no third → K4 when she has seen both |
| **K4** somebody else to eat | Kachi, head in hands. 来 on the stand: a dry leaf rolls across the stage. By day nobody else is about | hangs **夜** on the beam. (Her own 月 goes up beside the paper sun, and the two join as in I-2: **明**, "a-ka-ru-i!", so bright that the front row holds its hands over its eyes. The right idea, and it tells her what is missing: it has to get *dark*) | The paper sun goes down on its stick. The stage turns dark blue, and so does the sky: the last rain clouds open, and there it is, over the river. "yo-ru!" Now 来: つきが きました。, down on a thread. New word on the rail: つき. (She may hang 夜 earlier than this, even in K1b. Nothing breaks: the third 来 brings the moon, the rail has its third word, and K4 is simply open sooner) |
| | "I can give the cat something else" | ねこが つきを たべる, or the fish does it | **Three bites.** On the stage, and in the sky. At the third one it is dark. (Checked: of the six endings she can now make, two eat no actor, and both of those eat the moon. She gets here by thinking.) → K5 |
| **K5** the dark | One lantern, and a cat that shines. The fox sits as far from the lantern as it can. Kachi lifts the cat's chin: ねこの なかに つきが ある。 The audience gets up, light after light goes home along the banks: **"ka-e-ru … ka-e-ru …"** Kachi hangs his last hope on the rail: **つきが そらに** and three empty hooks | The three frogs are still in the front row. They have turned round and look at her, two eyes each, a sign on every belly. か, え, る: that is all they have ever sung. She taps them onto the hooks | Wrong order ("ru-ka-e"): the cat hiccups, one flash of light, the frogs climb down and argue. か え る: **"ka-e-ru"**, *go home* → **the moment**, below → K6 |
| **K6** the last card | The moon is back, everybody is back. Kachi's last card is blank. おわり？ The old rail again: ねこ が さかな を たべる, a new round tag と, the title board above: ねこと さかな. And on the script board, over すき, an empty square frame, just the size of one of her leaves | hangs **好** in the frame. Changes two small tags: **ねこと さかなが たべる** | 好 first: the cat looks at the picture, a child in somebody's arms, and picks up the fish, and holds it. From now on it cannot eat it: the old ending stops with an open mouth. Tags only, without 好: one table, but the cat never takes its eyes off the fish, and the fish has moved its chair. でも… **Both:** ねこと さかなが いっしょに たべます。 One table, two chairs, dumplings, the moon. `s23.together` → K7. (ねこと さかな**を** たべる: nobody is named, so it is *us* who would eat them both. The front row looks at its spoons and puts them away. ねこと つきが たべる: a lovely evening, and the fish sits outside) |
| **K7** curtain | Kachi weeps. He holds out his brush: かく？ | paints the last card herself, anything she likes, nobody checks. Or lets him do it | おわり。 Flowers fly: "ha-na!" and with them a leaf: 花. Then he hands her a puppet that looks like her: あなた。 Her cheeks get their colour. `name.2`. The rail is hers now, with everything on it (the free show). The moon has laid a road across the water → exit |

**Until II-4 and II-F are built,** this scene also closes the act: Nagi and Kachi on the bank, side by side, not looking at each other: つきが きれいですね。 … そうですね。 Then to her: てがみは よみましたか。 `act2.close`.

### How she can know

| What she needs | Where it comes from |
|---|---|
| 木 beside 木 | she planted exactly this in I-3, and 人 beside 木 was the tired guard |
| 来 *come* | put it up and somebody comes; twice (cat, fish), later a third time (moon) |
| が / を | she swaps them and the fates swap. The lamp and the hook show it before the curtain opens |
| 夜 *night* | she puts it up and it gets dark, the audience says so. 朝 is the only other card left. And 月 beside the sun makes it brighter, not darker |
| かえる *go home* | everyone who leaves says it, with a bow and a lantern, at least six times. The frogs carry their own signs on their bellies |
| と *and* | it has been standing over the stage since the start: ねこ**と** さかな. They are both up there, side by side |
| 好 | the stone child who hugged everything. Nothing else she owns fits: the line is about *su-ki*, and the cat is doing it wrong |

かえる is "to go home" and also "frog". When the three stand in the right order for the first time in their lives, they look at each other's bellies, and understand what they are. Then they go home. Three steps. Then they smell dumplings.
ねこの なかに つきが ある is built exactly like a line of the Letter: 今、あなたの中に森がある. Nobody mentions it.

### What she thinks

*It's called "ne-ko to sa-ka-na". Cat something fish.*
*He wants more trees, and he has put a* person *next to the tree. That's "rest". Oh no. They're all asleep.* (laughs) *Tree. Tree. There is your wood.*
*Which one did the snow? Not that. This one, with arms … somebody comes! It's a "next, please" card.*
*Oh no. It eats it. Every time?* *Swap them.* (laughs out loud) *The fish has* ears.
*So the little round thing with the lamp is who does it, and the hook is who gets it.*
*He needs somebody else to eat. Nobody's there. It's daytime … what's out at night?* *THE MOON. Eat the moon!*
(the sky goes dark) *Oh. Oh no. No, no, no. The real one?*
*They're all saying ka-e-ru and leaving. "Go home"? The moon, to the sky … three hooks. Three frogs. ka, e, ru!*
*Last one. Together. The title has it, "to". Cat* to *fish … and the lamp on both.*
*That empty frame. "su-ki". Love. I have a sign for love. The one with the child.*

Likely wrong turns: she hangs every card on the beam in turn (all scenery works, nothing is wasted). She lets the moon eat the cat (two green eyes look out of the moon in the sky). She tries 来 five times by day (five different leaves roll by). She puts 火 on the beam in the dark: a small paper fire, a few come back to warm their hands; pretty, and it helps her see the frogs.

### Help

| Stuck at | Look | Think | Show |
|---|---|---|---|
| K1 | (asleep; one ear still points at the lonely paper tree) | sleepwalks from her bag to the beam | hangs 木 |
| K1b | ear at the empty stand | drawer → stand | brings 来 |
| K3 | ear at the round tags | が → を | swaps them with its tail |
| K4 | looks at the sky | drawer → beam | hangs 夜 |
| K5 | ear at the front row | lantern going home, "ka-e-ru" → the three hooks | pushes か up |
| K6 | ear at the title board | title board → rail; stone frame → bag | hangs と |

### The moment

The third bite, and the light goes out: on the stage, on the river, on everybody's faces. The music stops in the middle of a bar. For a whole minute there is only water, one lantern, and people going home. This is the quiet place of the act; do not fill it.
Then か え る. The cat hiccups, opens its mouth, and the moon rolls out, no bigger than a melon. It floats up past the top of the stage, over the trees, growing, and the camera goes up with it. The light comes down the hills, over the water, over the front row, one face after another. Then the reflection lands on the river and rolls out, straight to her feet, like a carpet.
**Sound:** the first note is the frogs, three notes in the right order for once; a single low flute takes them over; then everything.

**New move:** build a sentence, pull the cord. Taught by the old ending: the rail is already full, she only has to change one thing. **Its twist:** the sentence is also true outside.

**Time:** 11 minutes (K0–K2: 3 · K3: 1 · K4: 1.5 · K5: 2 · K6: 2 · K7: 1.5).

### The theatre as a machine: few parts, many plays

The free show uses the language lead's engine: `play(tiles)` in `src/lang/theatre.ts` reads any row and returns who does what (`scene`), an English line, and a `twist`. The stage needs **one rule for each action** and a few **parts for each actor**. A picture is rule × actor × other. Nothing is animated by hand for a pair.

**The rules (13).** たべる *you are what you eat*: gulp, and the eater keeps the other's mark until the curtain · のる climbs on; the other moves in its own way · みる turns, a beam of light; the other strikes its pose · おいかける once round, through the front row; small may chase big, and big runs · あげる carries it over, bows, hands it on · かくれる hides in it, the tell-tale still shows · はいる goes in, lid or door shuts, a light goes on · おどる its own dance; with と in pairs · ねる folds up, by day or by night, whichever is its habit; at the wrong time it does something else · よむ puts on glasses · かく draws the thing on the backdrop in one line of ink, and it stays · いる / ある stands there; a *thing* that いる opens its eyes, a *living one* that ある goes stiff and has a price tag · すき leans over and takes its hand.
Small and big (ちいさい, おおきい) halve and double. **の**: the thing wears its owner's mark. **Nobody named? Then it is us:** the audience does it, and so does she.

**The parts.**

| | eaten: the eater gets | ridden: it | looked at: it | dancing: it | hiding: you still see | sleeps |
|---|---|---|---|---|---|---|
| ねこ cat | ears, and "nya-a" | walks until it feels like sitting | looks away | one paw at a time | a tail | by day |
| さかな fish | a fin, and drifts | swims off, the rider gets wet | shows its better side | flips over | bubbles | by night |
| あなた you | a red scarf | carries, very politely | bows | both ends of the scarf | a red end | by night |
| きつね fox | a brush of a tail | trots in a circle | grooms itself | after its own tail | two ear tips | by day |
| とり bird | wings | one loop over the audience | puffs up | hops, both feet | one feather | by night |
| くま bear | a very deep voice | strolls, stops for honey | waves | the stage shakes | all but the nose | when 雪 is up |
| かえる frog | a hop in every step | hops | stares back, nobody wins | better than all others | "ke-ro" | by night |
| おばけ ghost | you can see through it | the rider sinks in | hides its face | falls through its partner | nothing. That is the joke | by day |
| つき moon | a light inside, **and the sky goes dark** | rises, rider and all | blushes, pulls up a cloud | swings on its thread | light through the cracks | by day |

Things leave a mark too: りんご red cheeks · おにぎり a three-cornered belly · はな a blossom behind the ear · かさ opens like one when startled · はこ corners · いえ one lit window · ほん glasses · やま a cap of snow · ふね rocks a little.
**Outside the stage:** whatever happens to つき happens to the moon in the sky; the beam cards change the real hour and weather; the frogs in the front row copy かえる; Tegami, in the bag, copies きつね half a second late.

First build: ねこ さかな つき あなた with たべる みる のる ねる すき. That is all the play needs, and with the round tags it is already 116 different scenes (counted with `play()`; day and night double some of them). Then きつね とり かえる, then the rest.

**What comes out** (every row checked with `play()`):

| On the rail | Heard | `play()` says | On the stage |
|---|---|---|---|
| ねこが さかなを たべる | neko ga sakana o taberu | The cat eats the fish. | The old ending. Gulp. The cat has a fin now and drifts a little. |
| さかなを ねこが たべる | sakana o neko ga taberu | The cat eats the fish. | Order changed, tags not: exactly the same ending. |
| さかなが ねこを たべる | sakana ga neko o taberu | The fish eats the cat. | The fish swells like a balloon, gulps, and has ears. "nya-a", it says. |
| ねこが つきを たべる | neko ga tsuki o taberu | The cat eats the moon. | Three bites, and the real sky goes dark. The cat glows and hiccups light. |
| さかなが つきを たべる | sakana ga tsuki o taberu | The fish eats the moon. | Same darkness. A round light swims about in the fish. |
| つきが ねこを たべる | tsuki ga neko o taberu | The moon eats the cat. | Two green eyes look out of the moon. Out of the real one, too. |
| つきが さかなを たべる | tsuki ga sakana o taberu | The moon eats the fish. | The moon grows a fin and swims once along its own reflection. |
| ねこと さかなが たべる | neko to sakana ga taberu | The cat and the fish eat. | One table, two chairs, three dumplings. The way out. |
| ねこが あなたを たべる | neko ga anata o taberu | The cat eats you. | The cat gets a red scarf, much too long for a cat. |
| あなたが さかなを たべる | anata ga sakana o taberu | You eat the fish. | You get a fin. It suits you. |
| きつねが とりを たべる | kitsune ga tori o taberu | The fox eats the bird. | A fox with wings. Nobody is more surprised than the fox. |
| とりが きつねを たべる | tori ga kitsune o taberu | The bird eats the fox. | A bird with a brush of a tail. It can only fly in circles now. |
| りんごが ねこを たべる | ringo ga neko o taberu | The apple eats the cat. | An apple with whiskers. It rolls off, purring. |
| おばけが おにぎりを たべる | obake ga onigiri o taberu | The ghost eats the rice ball. | You can see the rice ball inside the ghost, going down. |
| たべる | taberu | Somebody eats. | Nobody is named, so it is us: the whole audience eats candy. |
| つきが ねこを みる | tsuki ga neko o miru | The moon looks at the cat. | The real moon opens one eye and looks at the cat. |
| ねこが つきを みる | neko ga tsuki o miru | The cat looks at the moon. | The moon blushes and pulls a cloud across. |
| さかなが ねこを みる | sakana ga neko o miru | The fish looks at the cat. | A long time. The cat looks away first. |
| つきを みる | tsuki o miru | Somebody looks at the moon. | Nobody is named: frogs, Kachi and you all turn round and look at the real moon. Three quiet seconds. |
| ねこが さかなを おいかける | neko ga sakana o oikakeru | The cat chases the fish. | Round the stage, through the front row, back again. The fish is faster and enjoys it. |
| さかなが くまを おいかける | sakana ga kuma o oikakeru | The fish chases the bear. | The bear runs for its life. |
| ねこが さかなに かさを あげる | neko ga sakana ni kasa o ageru | The cat gives the umbrella to the fish. | The fish is touched. It has never needed an umbrella less. |
| きつねが あなたに はなを あげる | kitsune ga anata ni hana o ageru | The fox gives the flower to you. | Your scarf stands straight up. |
| ねこが とりに のる | neko ga tori ni noru | The cat rides on the bird. | One loop over the heads of the audience. |
| とりが ねこに のる | tori ga neko ni noru | The bird rides on the cat. | The cat walks until it feels like sitting down. The bird conducts. |
| くまが ねこに のる | kuma ga neko ni noru | The bear rides on the cat. | The cat is pressed flat as paper and peels itself off the floor. |
| ねこが つきに のる | neko ga tsuki ni noru | The cat rides on the moon. | The moon goes up with a cat in it. Outside, too. |
| くまが はこに かくれる | kuma ga hako ni kakureru | The bear hides in the box. | A box with bear ears. |
| ねこが はこに はいる | neko ga hako ni hairu | The cat goes into the box. | It gets in, turns round, sits down and cannot be moved. For the rest of the show it is a cat in a box. |
| きつねが ほんを よむ | kitsune ga hon o yomu | The fox reads the book. | It turns the pages with its tail. The real Tegami leans out of the bag to read along. |
| ねこが あなたを かく | neko ga anata o kaku | The cat draws you. | The brush draws you, in one line, on the backdrop. It is quite like you. |
| かえるが つきを かく | kaeru ga tsuki o kaku | The frog draws the moon. | A second moon, drawn in ink. It stays in the sky until morning. |
| ねこと おばけが おどる | neko to obake ga odoru | The cat and the ghost dance. | A very old dance. One of them keeps falling through the other. |
| おどる | odoru | Somebody dances. | Nobody is named: everybody dances, Kachi's cupboard included. |
| つきが ねる | tsuki ga neru | The moon sleeps. | It closes its eye. Everybody on the river yawns. |
| ねこの なかに つきが ある | neko no naka ni tsuki ga aru | The moon is in the cat. | True, during the dark minute. The cat opens its mouth and shows you. |
| はこの なかに おばけが いる | hako no naka ni obake ga iru | There is a ghost in the box. | The lid lifts by itself. A pause. It closes again. |
| りんごが いる | ringo ga iru | There is an apple, and it is alive. *(comes-alive)* | A thing with *iru*: the apple opens its eyes and looks at you. |
| ねこが ある | neko ga aru | There is a cat, a stuffed one. *(goes-stiff)* | A living thing with *aru*: the cat goes stiff, with a price tag on its ear. |
| ねこは さかなが すき | neko wa sakana ga suki | The cat likes the fish. | The cat leans over and holds the fish's fin. The fish looks at the exit. |
| さかなは ねこが すき | sakana wa neko ga suki | The fish likes the cat. | The other way round nobody saw it coming, least of all the cat. |
| きつねは あなたが すき | kitsune wa anata ga suki | The fox likes you. | The puppet bows to the puppet in the red scarf. In your bag it is very quiet. |

**When the row is not a sentence,** the engine names the problem and the stage shows it: *jobless*: the actor without a tag stands there and looks at its feet · *twice* (two が): both step into the light and bump heads · *no-room* (を with のる): the hook pulls the bird away just as the cat jumps; (に with たべる): the cat sits down beside the fish with a napkin and waits, and the front row asks なにを？ · *no-action*: everybody holds their breath until somebody has to breathe. The engine's English hint appears only the third time.

**Extras.** (1) 雪 and 月 and 花 on the three hooks of the beam, in any order: snow, moonlight and petals fall together, on the stage and over the whole river. Nobody calls out anything. Kachi looks at the empty place beside him. Nagi, far off, stops rowing. *Snow, moon, flowers* is an old phrase for the moment when you most miss somebody. No caption, ever. (2) 雨 on the beam while 日 or 朝 is up and きつね is on stage: sun and rain together are called "the fox's wedding" in Japan, and a very small procession of paper foxes with lanterns crosses the stage. (3) きつねは あなたが すき: the bag goes very quiet.

**Build it cheap.** One camera, one stage, flat puppets from the pool's atlas with a jaw and a mouth. Backdrop layers are paper cut-outs. The audience is one instanced crowd of lanterns with eyes. The sky is a palette change and one moon with a bite mask.

---

## 5. II-4 · Where to Breathe (two chickens in the garden) · `a2s4`

> **How it plays since stage 6 (28 December).** The gate: "It should say shoes": one click moves the knot, they read again and do what it says; when it is right they are dressed and the gate opens: one click on it, and she goes in. The ribbon: four gaps are right (2, 4, 6, 10), these knots *hold* (two notes, gold, a small leaf in the strip); every other gap is a joke of its own (わに, はにわ, わ, と, とり, とりがい) and slips open again after three seconds, so nothing has to be undone. When all four hold, two golden places open on the second にわ, and all five old stones offer their sign as a leaf: which two of them mean two birds, is hers to find (庭, 鳥 and 一 come back at once). He sings, she runs to the water meanwhile, the wind lays the sentence on it, and it is the way out at once. Eggs, thanks and the hunt for the fox go on behind her; the fox flees over the words to the raft and so shows the way. Code: `RIGHT`, `partner`, `slip`, `party`, `liesDown`.

**In one line:** a man who never learned where to breathe says one long word, and the garden believes whatever you cut out of it.
**The picture:** a raked gravel garden by moonlight, and in it a crocodile, a clay man with one arm up, and one very puzzled chicken.

Place: Gama's garden, the islet にわ from II-1, now from close up. Reveal words: `はきもの にわ わに はにわ とり にわとり いる 庭 二羽 鳥`. Shots: `gate` (17 m wide), `main` (30 m wide; one cloth of the ribbon is about 50 px).

### Map

```
II-4 TWO CHICKENS
  +-----------------------------------------+
-15|                                  ~~~~~~~|
-13|                                  ~~~~~~~|
-11|             =====================~~~~~~~|
 -9|             .....................~~~~~~~|
 -7|             .................H..4~~~~~~~|
 -5|             ..............3.a.b..~~~~~~~|
 -3|             ..P..................~~~~~~~|
 -1|             ....O................~~~~~~~|
  1|             .......r.............X~~~~F~|
  3| K       G   .....................~~~~~~~|
  5|  q        s .1.......r..r........~~~~~~~|
  7|   q qq n    .....................~~~~~~~|
  9|             ....W................~~~~~~~|
 11|                                  ~~~~~~~|
 13|                                  ~~~~~~~|
 15|                                  ~~~~~~~|
  +-----------------------------------------+
   -20       -10        0        10        20   x; z on the left
```
| | | | |
|---|---|---|---|
| `G` garden gate, and over it a long cloth: Gama's sign | `q` guests, wrapped in towels: three frogs, Kachi, the small god in its hair | `K` rack with their best kimonos | `n` their sandals. They are still wearing them |
| `s` shelf for shoes, empty | `1` old stone 庭, board にわ | `P` pine, `H` henhouse. Between them hangs **the ribbon**, 13 cloths. Board on the henhouse: にわとりの いえ, and a faded picture of two fat chickens | `a` `b` two nests, stones 一 and 二 |
| `3` stone 羽, feathers all round it | `4` stone 鳥 | `O` Gama, `r` rocks in the raked gravel | `X` exit over the water to the fireworks raft `F` |

**Must hold.** The ribbon runs across the whole picture, every cloth at least 40 px, and the stones 庭, 羽, 鳥 and both nests are in the same picture. The gate sign is seen together with the guests in towels *and* their sandals.

### Why he needs you

Gama says everything in one breath. While he speaks, a ribbon of cloth comes out of his mouth, one sign on every cloth, and hangs itself up. Then he turns blue and falls over backwards.
**New move: a place to breathe.** Tap the gap between two cloths: the ribbon is pinched there into a small knot, and there he breathes in (the balloon fills, *fuuu*). Tap again: the knot opens. He says each piece by itself. *And the garden takes him at his word.*

### Step 1, the sign at the gate (learning to move one breath)

ここではきものをぬいでください. He wrote the sign, too, and he had to breathe somewhere: there is one knot in it, in the wrong place.

| Knot | The guests read | What happens |
|---|---|---|
| ここで**は** ✂ **きもの**を … (as it hangs) | "ko-ko-de-**wa**, **ki-mo-no** o nu-i-de ku-da-sa-i": *here, please take off your kimono* | they have. They stand there in towels, in sandals, in the cold. *Kimono* she knew before she ever came here |
| ここで ✂ **はきもの**を … | "ko-ko-de, **ha-ki-mo-no** o …": *here, please take off your shoes* | **right.** They get dressed again very fast, step out of their sandals, put them in a row. The gate opens. The courier takes off her boots, too, and walks through this scene in white socks |
| …はき ✂ ものを … | "mo-no o": *things* | everybody takes off a thing: one his moustache |
| anywhere else | nothing that means anything | they look at each other and pull the towels tighter |

Evidence: Gama's voice from behind the wall, all in one breath, and over は his ring says **"ha"**; the guests read the same sign and theirs says **"wa"**. And he stamps his feet: "ha-ki-mo-no!" One sign, two sounds: *ha* inside a word, *wa* when it is a little word by itself. In every other scene the little words sat on round tags. A ribbon has none.

### Step 2, the ribbon

**にわにはにわにわとりがいる**, rings over every cloth: ni wa ni **wa** ni wa ni wa to ri ga i ru. Every cloth can be cut from its neighbour, and four old stones stand about: 庭 二 羽 鳥. A stone laid on the ribbon covers the cloths that spell it and knots both its ends: 庭 fits on any にわ, 鳥 on とり, 二 on any に, 羽 on any わ. Where the cloths do not spell it, it slides off. Tap it to take it back. 二 beside 羽, and 庭 beside 鳥, become one word each.

| Piece | What the garden does with it |
|---|---|
| にわ at the start, or 庭 | the garden gets its colour: moss, pine, white gravel in waves |
| わに | the gravel is a sea; a **crocodile** comes up in it and bows (her old friend from II-1) |
| はにわ | a **haniwa** pops out of the ground, a clay man from an old tomb, round eyes, round mouth, one arm up. It sits down in nest 二, beaming |
| にわとり, or 庭 + 鳥 | **a chicken**, one. It looks at the empty nest beside it |
| とり | a small bird lands on the ribbon |
| にわ in the middle | a second garden, on a tray, set down in nest 二. Not a chicken |
| 二 + 羽 in the middle | nothing yet, but Gama holds up two fingers and flaps his elbows |
| は alone | the big lantern over the garden lights: *as for the garden …* |
| が いる, いる | whatever has been found opens its eyes and is really there. Before that it is only ink |
| わ · と · とりがい | a hoop rolls through · a sliding door stands in the gravel, shut · a shellfish (とりがい is one; hardly anybody will find it) |
| anything else | the cloth hangs limp, and he runs out of air in the middle of it |

**Right:** にわ·に·は·[二 羽]·にわとり·が·いる, where 庭 may stand for にわ and 庭 鳥 for にわとり, and に·は and が·いる may stay together. The chicken gets its companion.

The engine for all of this is `cutRibbon()` and `ribbonSolved()` in `src/lang/ribbon.ts`; `GATE_SIGN` and `PLUMS` are there, too.

**Why there is only one way out** (checked with that engine: of 4,096 ways to cut, 88 leave no dead cloth. Leave out those with a loose わ, whose hoop rolls through and is gone, and only four readings contain the chicken and いる):

| Reading | Garden | |
|---|---|---|
| に · わに · は · にわ … | crocodile | she sees at once that it does not belong here, and *niwa* at the start is what the stone at the gate says |
| に · わに · はにわ · にわとり … | crocodile, clay man | the same, worse |
| にわ · に · **はにわ** · にわとり … | clay man in nest 二, one chicken | the trap. Every piece is a word, and everybody is proud. But he has *said* "ni-wa-ni-**wa**-ni-wa", and the clay man, if you tap it, says its name: "**ha**-ni-wa". She knows since the gate that は alone is "wa" |
| にわ · に · は · にわ · にわとり … | a second garden on a tray, one chicken | cut perfectly, and still wrong. The sound cannot say which *niwa* it is. It is II-2 again: **she needs the picture.** Two nests, numbered 一 and 二. Gama counts them on his fingers: "i-chi-wa … ni-wa …" and flaps. Two. Wings. 二 羽 |

So the cut shows her the words, and the pictures settle them. That is why nobody in Japan ever gave up kanji, and she has found it out herself.

| State | Flow |
|---|---|
| **G0** | `s24.arrive`. The queue, the towels → step 1, `nud.cut` → **G1** gate open |
| **G1** | Gama sees her, bows, breathes in, and says it. The ribbon hangs. He falls over. He says it again every 15 s until he can breathe → step 2, live: after every knot or stone he tries again and the garden answers within half a second |
| **G2** solved | He says it slowly, with all its pauses. Blue turns to green. It is a beautiful voice, deep, like a cello. **Two chickens.** ありがとう。 `s24.breathe` → **G3** |
| **G3** eggs | They lay. Gama collects: ひとつ、また ひとつ。 *One, and then another* (a line of the Letter). Tap an egg and he counts with you: ふたつ、みっつ. Then the chickens discover the fox. They chase it three times round the garden; it ends on your head → **G4** |
| **G4** out | The evening wind takes the ribbon and lays it on the water, all the way to the raft. The cloth floats, the stones stand: 庭, 二, 羽, 庭, 鳥. She crosses on the stones, with the kana streaming between them. *That is what a Japanese sentence looks like: signs like stepping stones in a river of sounds.* → II-F |

### What she thinks

*Why are they all in* towels? *… ki-mo-no. They took off their kimonos.* (laughs) *And he's stamping at their shoes. ha-ki-mo-no. So the knot is one too late.*
*OK. Niwa, that's the garden, it's on the stone. … A crocodile! Ha. No. … What is THAT.* (the clay man) *I like him.*
*to-ri, bird. ni-wa-to-ri. Chicken. It says so on the house, with a picture. One chicken. There should be two.*
*wa-ni-wa. He says wa. The clay guy says ha. Same sign. Then it's the small word, the "wa" by itself.*
*Niwa, again, and I get another garden. The other niwa … he's showing two. Two … wings. The stones!*

### Help

| Look | Think | Show |
|---|---|---|
| gate: ear at the sandals | knot → the gap one to the left | pulls the knot across |
| ribbon: ear at the stone 庭, then at the henhouse board | 庭 → the first two cloths; henhouse board → the end of the ribbon | makes that knot |
| clay man: ear at the fourth cloth | clay man → fourth cloth | bites it off by accident |
| second *niwa*: ear at nest 二 | nest 二 → the middle of the ribbon | carries 二 over |

**The moment:** his first full breath. The balloon fills, and fills, and all sound is drawn in with it; then the line, slowly, over a riff that has been running under the whole scene as a joke, *ni wa ni wa ni wa ni wa*, and that turns out to be a song. **Twist:** cutting is not enough. **Time:** 8 minutes.
**Extras.** 口 (I-5) beside 鳥 = 鳴, *to crow, to sing*: こけこっこー, and for one second the sky turns red. And at the shelf a frog greengrocer holds up his own ribbon, すもももももももものうち (*plums and peaches are both kinds of peach*, the other famous one): cut it right and you get the plate of fruit it says.
**Build it cheap:** 28 identical cloths, two ribbons. All results are cut-outs from the pool's atlas; the crocodile is II-1's. The gravel is a texture with a moving ring.

---

## 6. II-F · Loud, Then Quiet (fireworks) · `a2f`

> **How it plays since stage 6 (28 December).** Nobody only watches. 花 and 火 are answered one by one (another leaf is coughed out; fire first, as in English, is still 火花, sparks). Then five lights drift in; a wrong one hops back at once. The bucket calls for its two drops. **She lights the fuse**, runs over the planks with everybody, one great golden flower, five seconds in all, and **the sky is hers**: her leaves lie open, one click is one rocket, it bursts 0.45 s later where she let it go, as many as she likes; 日 and 月 fall into each other, 花 left of 火 is called はなび. Behind that the frogs sing the table of sounds in one line over the water (faster when she only watches), then all of it stands there at once. Smoke, the moon, the two sentences, the question to the fox: she may go on throwing. One spark does not go out: she can catch it, and it is snow. The lamps go on up the mountain: a click on them is the way on. Code: `a2f.own.ts`, `Play.meanwhile`.

**In one line:** the loudest minute of the act, so that the next one can be quiet.
Place: the lagoon of II-1, everything in colour, everybody on boats, lanterns on the water. No new scenery. Reveal words: `花火`. **Must hold:** the two sockets stand side by side, and most of the picture is sky.

| State | What happens |
|---|---|
| **H0** | On a raft stands a bamboo tube as thick as a tree. The three frogs cannot agree who lights it; all three pull at one match: "hi! hi! hi!" Now 火 has its sound, too |
| **H1** the pictures | Two square sockets on the tube, side by side. She has 火 (I-2) and 花 (II-3). 火 then 花: that is a word, too, 火花 *ひばな, sparks*: pretty, small, and Nagi's eyebrows are gone. **花 then 火: 花火, flower fire.** The tube hums |
| **H2** the sounds | Three rings under the sockets. は な ひ, she has them all. The tube coughs, and a paper flower on a wire comes out and droops. The frogs shake their heads: "ha-na-**bi**!" The raft rocks, two drops of river land on ひ: **び**. (Or she taps them on herself, as in II-2.) *When two words take each other's hand, the second one often catches two drops.* おり·が·み, はな·び. It has now happened twice |
| **H3** who lights it | か え る line up, in the right order, for the second time in their lives, and hold the match together. いっしょに！ |
| **H4** loud | One huge golden flower over the river. たまや！ かぎや！ call the boats (the names of two old firework makers; people in Japan still shout them). Then the small ones: **the whole table of sounds, 46 signs, written in the sky,** five to a row, sung by the frogs, each on its own note: a i u e o, ka ki ku ke ko … Signs she knows burst in gold, new ones in white, and stay in the smoke for a moment. On the turtle's back the plates light up with them. When it is over she has them all. 40 s, tap to go faster. The fox watches from inside the bag, both ears down |
| **H5** quiet | The smoke clears. Nobody says anything. On the bank sit Nagi and Gama, not quite next to each other. つきが きれいですね。 … (a very long time) … そうですね。 `s2f.ne` |
| **H6** | Nagi, with her chin, at the fox: てがみは よみましたか。 `s2f.ask`. The fox studies the sky |
| **H7** | One last spark does not go out. It is snow. か え る go home, in the right order. `act2.close`: above the trees, somebody switches on the night → Act III |

**Time:** 3 minutes, of which 40 s is hers to skip and one minute is almost silent. **Kanji and joining:** 花 + 火, side by side. **Writing:** none.
**Build it cheap:** the scene is II-1's. Fireworks are points placed along the strokes of the signs (the stroke data is there), one buffer, one draw call. Reflection: the same points, mirrored on the water and broken up (points, not legible signs, so that no mirrored writing is on screen).

---

## 7. Walked through as somebody who knows only what Act I taught

She knows: hang, wind, brush, combine, the bag, sitting down for help; the pictures 山 川 木 人 大 一 二 三 日 月 火 水 明 林 森 休 田 力 男 女 子 好 門 口 耳 手 問 聞 間 開. No sound at all, and that words can be *heard* is new.

| Place | Where she would be stuck or bored | What I did about it |
|---|---|---|
| II-1 F0 | Three lines of Japanese at once in the first ten seconds: panic | They fade by themselves, and Nagi shrugs. The first thing that *stays* is one single light |
| II-1 F1 | "What do I do with a floating light?" | It bumps against the only hook, *tink, tink*. There is exactly one light and one hook |
| II-1 F2 | does not see that the lights spread to the other boards | they jump one after another with a note each, and the camera moves only while they do |
| II-1 F3 | 上 下: is she supposed to know these? | No. It is a handle. She pulls it and sees. The two signs come back in F9 |
| II-1 F4 | too many boards, too many people | four words, six boards, all in one picture, nothing to remember. Hanging a word shows its consequences on the other boards at once. No order, no hurry |
| II-1 F4x | a failed trip is boring the second time | three different trips, 5 s each, then the wind starts to help |
| II-1 F5 | sitting in a boat | 25 s, four floods, one instrument more at each. Tap, and Nagi gets angry and rows faster |
| II-2 E1 | "a bowl. So?" | the frogs play the whole trick every 12 s, signs in, candy out, and stop when she comes near, and make room |
| II-2 E2 | tries 雨 alone, or candy for ever | the Hand's two fingers and two empty rings; the flat frog's open hand never goes down |
| II-2 E3 | *ga* is not か: feels like a bug | it is meant as an itch: ring and stone visibly disagree, Kachi shrugs, the story goes on without it. The rain solves it |
| II-2 E5 | stones float in the big pool, nothing happens | one slow bubble, and the frogs run to the old stone and shout the missing word |
| II-2 E7 | crosses, and there is nothing to do over there | the dry frogs on *both* banks hold out their hands. The rock with half a sign is the last thing the rain uncovers |
| II-2 all | twelve minutes at one place | every step is under two minutes and ends in a picture; the toy is always open; the way out is never blocked by the toy |
| II-3 K1 | seven old cards at once, four of them new | Kachi puts up most of them himself, and she sees what each one does. Her own part is a trick she knows from I-3. Three are left in the end, and none of them can go wrong |
| II-3 K2 | must she read all this? | No. Kachi reads, the puppets do it. She changes one thing and looks |
| II-3 K3 | two endings, both bad, a dead end | it is supposed to be one, for ten seconds: Kachi sits down, the card stand is empty, and there is a drawer with three cards she has not tried |
| II-3 K5 | it is too dark to see what to do | the only lit things are the cat, three pairs of eyes in the front row, and three hooks |
| II-3 K6 | changes the tags but not the frame, or the frame but not the tags | each half changes the play visibly, in the right direction |
| II-4 step 1 | fifteen signs in a row | only one knot can be moved, and "ki-mo-no" is a word she brought from home |
| II-4 step 2 | cuts at random | every cut answers. After ten cuts she has met a crocodile and a clay man, knows five words of the line, and the rest is short |
| II-F | a third homophone joke would be one too many | there is none. Two pictures, two drops, and then she may simply watch |

**Places to stop for the evening:** after II-1 (on the turtle's back), after II-2 (theatre lights between the trees), after the act.

---

## 8. Ledgers

### Puzzles, and what the kanji does in each (GATE B6)

| | Puzzle | Verb | What she puts together | Without kanji it would not exist? | The funny wrong answer |
|---|---|---|---|---|---|
| II-1 | 1 き | hang | old stone 木 + one light | yes | – (first contact) |
| | 2 かわ | hang | old stone 川 + two lights | yes | – |
| | 3 the crank | press | 上, 下 | yes | wet Nagi |
| | 4 four passengers | hang | who ends in わ? · 月 on the stone · the umbrella stand | in part (月) | seaweed hats, a heron rowing |
| | 5 かめ | hang, write | the last hook, the last sound | no | – |
| | 6 the fork | choose | 川 + 上 | yes | a starfish |
| II-2 | 1 two wishes | spell | 雨 + あめ | yes | candy |
| | 2 three presents | spell | 紙 + かみ | yes | hair, a god |
| | 3 waking the Hand | spell | 手 on the stone + て | yes | one bubble |
| | 4 the chopsticks | spell | small bowl, big bowl | no | chopsticks |
| | 5 rain for the valley | spell, write | the trick of 1, bigger | yes | a giant candy |
| | 6 the umbrella | spell | a word from II-1, unasked | no | a tiny umbrella on か |
| | 7 おりがみ | spell | two drops on か | no | nothing, politely |
| | 8 the bridge | combine, spell | 木 + 喬 = 橋, then 橋 + はし | yes | the edge |
| | 9 the sign | walk | はし is the edge, too | no (it works *because* the sign is in kana) | Nagi, left, right |
| II-3 | 1 the wood | hang, combine | 木 + 木 + 木 on the beam | yes | 人 + 木: the whole house falls asleep |
| | 2 next, please | hang | 来 | yes | snow on Kachi |
| | 3 the other ending | compose | swap が and を | no | the fish has ears |
| | 4 somebody else to eat | hang, compose | 夜, then 来, then the moon | yes | the moon eats the cat |
| | 5 home | spell | か え る, from people going home | no | hiccups |
| | 6 the last card | hang, compose | 好 in the frame + と from the title | yes | one table, one hungry look |
| II-4 | 1 the gate | cut | one knot one place to the left | no | towels, a moustache |
| | 2 the clay man | cut | は alone is "wa" | no | haniwa |
| | 3 two birds | hang | 二 + 羽 on the middle *niwa* | yes | a garden on a tray |
| II-F | 1 the pictures | combine | 花 + 火, in this order | yes | sparks, eyebrows |
| | 2 the sounds | spell | two drops on ひ | no | a wilted flower |

16 of 26 puzzles need a kanji (62 %; one of the sixteen, the four passengers, needs it only in part), every scene has at least one, and something is joined in II-2 (木 + 喬), II-3 (木 + 木 + 木), II-4 (二 + 羽, 庭 + 鳥) and II-F (花 + 火). New pictures in this act: 上 下 (島) · 雨 紙 橋 花 (雲) · 来 朝 夜 雪 · 庭 羽 鳥 (鳴).

### Signs she has to work out (not simply told)

| Sign | Seen before the judge | Judged | Comes back as a tool |
|---|---|---|---|
| つ に さ | §2, two or three boards each | II-1 F4, as one set, in silence | に: II-4 · さ: かさ, II-2 E9 · つ: つき, II-3 |
| め | two boards | II-1 F7 | あめ, II-2 |
| が (か + two drops) | ring *ga* against stone か, II-2 E3 · every が she has heard since Nagi's first word | II-2 E10 | every sentence from II-3 on |
| は heard "wa" | gate sign, two readings · ribbon, ring over cloth 4 | II-4 | Act IV |
| び | "ha-na-bi" against は な ひ | II-F | IV-3 |

**No puzzle in this act depends on what a sign looks like.** 雨 has the stone frog with its leaf, 紙 hangs on the paper drawer, 橋 stands at the bridge, 来 朝 夜 雪 are tried and seen, 庭 羽 鳥 stand where they belong. So all of them work in the blindfold build.

Everything else she is told by context: the sign appears inside the ring at the moment the word is said (II-2), or the word hangs on the actor it names (II-3). Never more than five unknown signs in a set.

### The Letter: which of its words live here

II-1: が あなた の (Nagi's first words) · へ, ましょう (やまへ いきましょう) · 一つ (ひとつ) · は 高い 大きい (the sail) · 山 川 木 月 get their sounds. II-2: この (the sign) · 大きい 小さい さむい (frogs) · です (the small god). II-3: を に · 夜 よる · 来ました · 好き · だから でも また · 中 なか, ある · 読む よむ, 書く かく · 人 林 森 日 get their sounds on the beam, all four on the main path (K1, K1b: the front row calls them out). 火 gets its sound from the frogs with the match (II-F). End of act: きれい ね よみました.

### The twist, in fair steps

手 is a hand (I-5) → **て** is that hand, it waves at you (II-2 E1, E5) → **かみ** is paper, after hair and a god (E3) → "o-ri-**ga**-mi", and two drops of rain make か into が (E3, E10) → は な **び** (II-F). Always harmless words, and never 手 and 紙 in one picture. One private joke for the second playthrough: in E8 she writes on a sheet of *paper* that lies in a *hand*.

---

## 9. What has to be built

### Systems

| System | Used in | Notes |
|---|---|---|
| Rings and strings of lights (heard words) | all | speaker, beats, sticky or fading, hover and tap |
| Boards with hooks, echo of a sound on equal signs, knocking lights | II-1, II-2 (the note), II-3 (title) | judged with `WordSet` in `src/game/sets.ts` |
| Old stones that fill a leaf's sound slot | II-1, II-2, II-4 | |
| Pool view, spelling line, two fingers and rings, `echo()`; stones from speech | II-2, pools revisited | |
| The Hand (16 poses, two sizes, splash) | II-2, II-3 (bucket) | |
| Paper things: atlas, four wobbles, tags, six shared actions | II-2, II-3 actors and props, II-4 results | one draw call |
| Umbrella that follows her | II-2 | |
| The rail, round tags with lamp, hook, boat and cord; `play()` → stage rules | II-3 | |
| Beam cards → paper layers, real sky, call from the audience → sound slot | II-3 | |
| Ribbon with knots, stones on cloth, live answers | II-4 | `cutRibbon()`, `ribbonSolved()` in `src/lang/ribbon.ts` |
| Fireworks along stroke data, the turtle table | II-F, Leafbook | |

### Characters

| | Build | Scenes |
|---|---|---|
| Nagi | straw coat as one cone, hat, pole; otter head | all |
| Gama | cushion with a balloon | II-1, II-4, II-F |
| Kachi | cupboard on two legs, folds out | II-1, II-2, II-3, II-4 |
| か え る | one frog, three proportions, sign on the belly | all |
| small god | hair with feet, a cloud | II-2, II-3, II-4 |
| crocodiles ×4, turtle, crab ×12 (instanced), heron, woodpecker | mostly under water, or one pose | II-1 (crocodile again in II-4) |
| two chickens, haniwa | cut-outs or small models, one hop | II-4 |
| crowd of frogs with lanterns or umbrellas | instanced, a bob | II-2, II-3, II-F |

### Props

Boards, hooks, old stones, red bridge posts, rope with tiny boards · ferry with anchor and sail · six islets from one kit · umbrella raft · two bowls, one tiny, one huge · chopsticks (16 m), planks · folding stage, beam, card stand, rail, drawers · gate, henhouse, nests, gravel · fireworks tube.

### Sound (names from `src/audio/names.ts` where they exist)

Music: `ferry` `pools` `theatre` `garden`; II-F uses `ferry` with all layers.

`hang` `unhang` `windtest` `right` `flood` `splash` `rise` `sink` `clap` `drum` `bell` `boing` `pof` `rocket` `sparkle` `say` · loops `river` `rain` `insects` `crowd` `waterfall`.
**New, please:** `beat(kana)` (§1.9) · *tok* of two lights knocking · the eye opening (one very low note) · lacquer touching rock, *donnn* · a cloud being wrung out · bridge as a xylophone · honk of a nose · Gama's breath in and his cello voice · hiccup with light · crow of a cock.

---

## 10. Curve, time, and what to cut first

| | II-1 | II-2 | II-3 | II-4 | II-F |
|---|---|---|---|---|---|
| Clues to combine in the hardest step | 3 | 2, one of them must be made | 3 | 3 | 1 |
| Difficulty, 1 to 5 | 1 1 1 **3** 1 1 | 1 2 1 2 1 1 2 **3** 2 | 1 1 2 **3** 2 **4** | 2 **4** 3 | 1 1 |
| Minutes on the main path | 9 | 12 | 11 | 8 | 3 |
| What makes it easier than it looks | everything in one picture | the frogs go first | the play starts complete | every cut answers | she has done it before |

The act climbs in small teeth: each scene starts at 1. The peak is the last card of the play on the spine, the clay man when II-4 is in.

**If time runs out, cut in this order; the scenes stay whole:** fish stall, 島, greengrocer · `F4x` gags 2 and 3 · Ikkyū's sign (E12: Nagi just turns away) · the umbrella (E9) · the free show beyond five actors · H4's table of 46 (keep the one big flower) · things 25 to 40 of the pool.
**Never cut:** one light and one hook (F1) · the tour · the eye · the Hand · かみ three times · two drops on か · the two halves of 橋 · the moon in the cat · か え る · ねこと さかなが.

---

## 11. Japanese of this act that is not in STORY.md

All of it is on record: lines in `src/lang/lines.ts`, pool words in `echo.ts`, both ribbons in `ribbon.ts`. The language lead has read it (LANGUAGE.md §12). は and を as particles are heard *wa* and *o*.

| Place | Japanese | Heard | Who, where | English |
|---|---|---|---|---|
| II-1 | かに！ | ka-ni | Nagi, when the anchor comes up with a crab on it | A crab. |
| II-1 | かさ | ka-sa | umbrella (landing, stand; Kachi) | umbrella |
| II-1 | かめ | ka-me | turtle (the island; Nagi) | turtle |
| II-1 | め | me | eye (the boulder; Nagi) | eye |
| II-1 | きつつき | ki-tsu-tsu-ki | woodpecker (little door on the willow) | woodpecker |
| II-1 | よっつ | yo-t-tsu | four things (Nagi counts landings after みっつ) | four |
| II-1 | たこ いか たい かい こい | ta-ko i-ka ta-i ka-i ko-i | the unattended fish stall (extra); Nagi reads her shopping list | octopus, squid, sea bream, shell, carp |
| II-2 | この はし わたるべからず | ko-no ha-shi wa-ta-ru-be-ka-ra-zu | Nagi's sign. Old-fashioned on purpose: it is the wording of the famous riddle | Do not cross this hashi. |
| II-2 | はし | ha-shi | along the rim ropes ("edge") | edge |
| II-2 | て！ | te | the frogs, whenever the Hand comes up | Hand. |
| II-3 | ねこと さかな | ne-ko-to sa-ka-na | title board of the play | The Cat and the Fish |
| II-3 | ねこが さかなを たべます | ne-ko-ga sa-ka-na-o ta-be-ma-su | the old ending | The cat eats the fish. |
| II-3 | つきが そらに かえる | tsu-ki-ga so-ra-ni ka-e-ru | the frogs finish the sentence | The moon goes home to the sky. |
| II-3 | いっしょに！ | i-s-sho-ni | the three frogs, arm in arm | Together. |
| II-3 | かく | ka-ku | label on Kachi's brush drawer; he says it when he paints a card | to draw, to write |
| II-3 | はな！ | ha-na | the audience throws flowers | Flowers. |
| II-3 | なにを？ | na-ni-o | the audience, when を is missing | What? |
| II-3 | どこに？ | do-ko-ni | the audience, when に is missing | Where to? |
| II-3 | みます のります ねます | mi-ma-su no-ri-ma-su ne-ma-su | verbs of the free show | look at, ride on, sleep |
| II-4 | ここで はきものを ぬいで ください | ko-ko-de **ha**-ki-mo-no-o nu-i-de ku-da-sa-i | Gama's sign at the gate. On screen without spaces: that is the puzzle | Please take off your shoes here. |
| II-4 | ここでは きものを ぬいで ください | ko-ko-de-**wa** ki-mo-no-o nu-i-de ku-da-sa-i | how the guests read it | Here, please take off your kimono. |
| II-4 | にわとりの いえ | ni-wa-to-ri-no i-e | board on the henhouse | the chickens' house |
| II-4 | いちわ | i-chi-wa | one bird, nest 一 | one bird |
| II-4 | にわ | ni-wa | two birds, nest 二 | two birds |
| II-4 | はにわ | ha-ni-wa | what a wrong breath digs up | haniwa, a clay figure from an old tomb |
| II-4 | とりがい | to-ri-ga-i | egg cockle, a shellfish (the rarest wrong cut) | cockle |
| II-4 | ひとつ、 また ひとつ | hi-to-tsu ma-ta hi-to-tsu | Gama collects eggs. The Letter's line 4 | One, and then another. |
| II-4 | こけこっこー | ko-ke-ko-k-ko-o | the cock | cock-a-doodle-doo |
| II-F | ひばな | hi-ba-na | what 火花 is, the other way round | sparks |
| II-F | たまや！ かぎや！ | ta-ma-ya ka-gi-ya | what people in Japan shout at fireworks: names of two old firework makers | (two old firework makers) |

**One new word since then:** やすみ, "ya-su-mi …", a break, a rest: what the front row mumbles while 休 hangs on the beam (II-3, K1).

---

## 12. For the others

- **Story:** §0 lists what I added. In II-2 the three frogs say あめ？ before the rain (two wishes), and さむい… after it, as you have them. Nagi plants the "do not cross" sign herself: it seemed the most Nagi thing in the world. If the bridge must not exist before IV-3, she can roll the planks up again at night: the chopsticks stay.
- **Language:** `echo()` counts `times` for each pool on its own. The best ending is `['neko','to','sakana','ga','taberu']`; the old one `['neko','ga','sakana','o','taberu']`.
- **Characters:** か え る carry their sign on the belly from II-1 on. She will need it in the dark.
- **Interface:** the page of sounds as the turtle's shell (§1.4).
- **Act III** can count on: all 46 signs readable on tap (after II-F), two drops, long pieces of speech in beats, an umbrella, a tired fox. In the snow at the end one light goes on above the trees.
- **Act IV** gets back: 橋 and 箸 on one はし · the sentence pattern Yの なかに Xが ある · は as "wa" · が, を, に, と by their jobs · 雪 月 花.
