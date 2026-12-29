# ACT III: THE LANTERN FOLK (katakana)

Owner: designer of Act III. In step with VISION v2.1, STORY v1.3, LANGUAGE v2, GATE (B4 B5 B6 B11 B19), ART, ART-DECISION, AUDIO, CHARS and the engine on main (scene ids `a3s1`…`a3s4`, shots, nav, `ctx.interact`, reveal channels, `src/game/ports.ts`).
Voice lines are quoted by their id from STORY.md, never retyped. Coordinates, shots and floors are also in [`act3/layout.json`](act3/layout.json): import them, don't retype. Every shot was projected through the engine's camera formula before it went in here, and the play cameras were tested with rays: she does not vanish behind anything wider than a post (§1.9). Grey-box pictures: [III-1](act3/s1.png) · [III-2](act3/s2.png) · [III-3](act3/s3.png) · [III-4](act3/s4.png).
If something here is not clear enough to build without asking, that is a bug in this file: tell me.

0 The act in one page · 1 Rules of the act · 2 Any name · 3 III-1 One Passenger · 4 III-2 Strong Coffee · 5 III-3 It Used to Know Everybody · 6 III-4 Say It in the Dark · 7 III-4 without III-1 to III-3 (spine build) · 8 Ledgers · 9 Difficulty curve · 10 Systems, props, people, what to cut first · 11 Japanese needed · 12 Sound · 13 Facts · 14 Risks

---

## 0. The act in one page

**Act I was looking. Act II was listening. Act III is switching things on.** In the lantern town every written sign is a row of lamps, and *what the sign says is what the thing becomes*.

**The reversal.** On the river she heard a word and searched for its sign. Here she sees the thing, she has known the word all her life, and the sign says it with an accent: ko-o-hi-i … *coffee!* The click belongs to her. The game never says "it is English". She finds that out when a door closes and a small person shouts "doa!".

**The through-line: somebody who has a name for everything, except for you.** Chika, a small lantern girl, conducts the cable car. She does what Japanese train crews really do: she points at each thing with a white glove, says what it is, and adds "yoshi!" (good!). In the first minutes of the act she points at the player: アナタ… ヨシ！ (you… good), because there is no name to call. At the end she points at the player and calls her name.

| Scene | What is wrong | What the player does | What it gives the next scene |
|---|---|---|---|
| **III-1 One Passenger** · cable car | The conductor has gone out, the line is dead, the world is white | Lights her (火 on 人 = 光), learns the panel by pressing, thaws the stationmaster | Night, and a way up to the town |
| **III-2 Strong Coffee** · lamp street | The wind took the signs. Nothing can be delivered, one shop never opens | Hangs the signs, steals letters, takes the person out of 休 | A giant fir for the Christmas market. Nobody can lift it |
| **III-3 It Used to Know Everybody** · the robot | The old lamplighter has been silent for years | Gives it sounds, a heartbeat, an eye, its name | Karel carries the tree to the square |
| **III-4 Say It in the Dark** · the market | Everybody has the wrong order, the tree is dark | Feeds, repairs, lights, delivers | The blank envelope speaks: her own name |

**Four pictures people will remember**
1. A headlamp cuts into a white nothing, and *the night* pours out of the beam.
2. A steep street of paper windows lighting one after another, and a turtle looking out of the camera shop.
3. Letters three metres high that spell the sound of silence, cracking and falling as snow while a red heartbeat starts in a robot's chest.
4. A paper-white girl over the smallest lamp in town, brown signs blooming on an envelope, and her colour coming.

**Kanji are the player's own tool.** The town was built before the quarrel. Its oldest parts still carry stone marks that no lantern can read. She can. 12 of the act's 22 puzzles turn on a kanji (§8), and every scene joins or splits one: 光 (III-1), 休 → 木 (III-2), 見 (III-3), 読 and 名 (III-4).

**Length** 8½ + 11 + 11½ + 14 = 45 minutes. The end of every scene is a good place to stop for the evening.

**State handed to Act IV:** the envelope carries her name + へ and is *empty* ("You have lost your own letter."). She is in full colour. The fox is the last white thing in the world.

---

## 1. Rules of the act

### 1.1 Lamp letters (`LampSign`)
- A sign is a frame with one **socket per beat** (`beats()`; ティ is one socket). In a socket sits a **lamp**: one katakana, glass in a brass ring, or nothing (a dark hollow).
- Lamp states: `paper` (unnamed: ink outline) · `dark` (named, no current) · `lit` · `loose` (lit, flickers every 2 to 4 s, wobbles) · `out` (in her hand).
- **Take a lamp out:** click a letter of a *lit* sign. It unscrews (0.3 s) and hops into her hand; the fan shows it like a leaf. Dark signs are frozen: the letter only creaks.
- **Put a lamp in:** click an empty socket with a lamp in hand (`purpose: 'set'`). A lamp she put in herself never freezes: lit or dark, she can always take it out again.
- After every change the sign is read again. If the lit letters spell a word in `SIGN_WORDS` (§11), the thing it belongs to **becomes that word** (1.2 s, a paper-cut turning over). If not, the letters buzz and go dim. Lamps she no longer needs fly home when she leaves the scene, and a sign that gave a lamp away for good (ト for the switch in III-4) grows a new one. Nothing can be lost.
- She learns this from one lamp that flickers by itself (III-2; on the spine III-4).

### 1.2 Hooks and hollows (same grammar as Act I's tags and rings)
- A **hook** asks *"what is this?"* (`hang`): a shop's sign hook, a shop door waiting for a parcel. Hooks belong to a set. The set is judged **as a whole, silently**; from the third miss on, the first wrong one drops, as help.
- A **hollow** asks *"what belongs here?"* (`set`): a lamp socket, a stone frame, a socket on the robot. A hollow acts at once and shows what it did. That is not judging, that is a machine working.

### 1.3 Say it (`SayIt`)
Hover (or tap) any katakana: the letters light one by one, 0.16 s per beat, each with its own soft note. Under each letter stands what she knows: confirmed sound → ink romaji · her own guess → pencil romaji · unknown → a small empty ring. ー repeats the vowel before it. ッ shows a dot: a held breath. At the end the pieces slide together into one word (`koo○○`) and stay while she looks. **Never English.** Tapping an empty ring lets her pencil in a guess.
- A letter is **confirmed** when somebody says a word that contains it (the letters light on the speaker's face, the sound above them), or when a set that contains it has been judged right.
- Raindrops and bubbles are known from Act II: if カ is confirmed, ガ shows "ga"; プ gives フ and ブ.
- Each kana always has the same note, so every word is a small tune. Her name has one too (§12).

### 1.4 Pointing and calling (`Chika.call(thing, word)`)
She stops, straightens, points with a white glove **at the thing, never at the sign**, says what it is, then ヨシ！ when it is in order. Not in order: head tilted, アレ？ (huh?). 1.1 s per call; the letters of a matching sign nearby light in the same rhythm. This one behaviour is tutor, judge and comedy of the act. When a thing has lost its sign she points, opens her mouth, and **her paper face stays blank**. That hurts her.

### 1.5 Who writes and speaks how
- A lantern's words appear **in katakana, lit from inside on its own paper face**; the sound stands above in romaji (STORY §1.3). Karel's appear on his stove door.
- They read katakana only: no kanji and **no hiragana** (one exception that nobody notices: へ looks the same in both). Mixed writing exists only on things made together before the quarrel: station signs, the order board, the counting plate.
- *Consequence for every puzzle here:* a word she must work out is never spoken before she has. Chika cannot call what has no sign.

### 1.6 The white night: colour script of the act
- Unnamed: a finished ink drawing on washi. In the first minutes even the sky is white.
- `ライト` gives the night back. From then on sky and snow keep their colour (channel 0 open), but every house is still blank paper **under a navy sky**: a white town in a dark world. That contrast is the look of the act.
- Named: snow in blue-violet shadow, and two lights: **amber** (home, food, people) and **magenta** (signs, machines, mischief). One accent per scene: III-1 moon-silver, III-2 teal, III-3 heart-red, III-4 fir-green. Old stone marks are gold leaf and glow softly at night. Paint boxes: `PALETTE.cableCar`, `shops`, `robot`, `market`.
- **True red belongs to the scarf** (ART §3); car, arch and rust lean to orange and brown. The act has one other true red, on purpose: the ドキッ that comes out from under that scarf in III-3, and the heart it starts. (And at the very end two people get a scarf like hers.)
- The player stays white paper with the red scarf (skin since I-1, cheeks since Act II) until the end of III-4.

### 1.7 Help
The fox, same ladder everywhere (`hint.*`). The clock counts only time without progress; sitting down, clicking the fox or H takes the next step at once. **Look** (45 s): it goes and looks at the thing that matters. **Think** (80 s): it connects two things. **Show** (120 s): it does the step, or all but the last click.

### 1.8 Keeping the secret (GATE B19). Everything here that touches the fox, the envelope or "Tegami"
| Where | What is shown | Never said |
|---|---|---|
| III-1 round | Chika's arm goes to the fox, then to her: テガミ？ Then テガミ、ヨシ！ | that it is a word |
| III-1 A3 | the fox walks round the headlamp in a wide curve and gets behind the scarf (`fox.light`) | its reasons |
| III-1 ride | it sleeps in the empty envelope on the bench. It fits exactly | |
| III-1 end | Beru's station stamp lands in the notebook and, because it sits on the page, on the fox | it is still on the paper at the very end |
| III-2 | an old post box; the fox sits on the word. Moka tries to read the envelope by his own light and falls asleep over it. The fox pulls it away from him, fast | what is on the box; why the hurry |
| III-4 word stall | it will not go near the brazier | |
| III-4 スキ slip | writing shows through paper in front of a flame. Somebody else's paper | the connection |
| III-4 tag テガミへ | a present for somebody with a name | a translation |
| III-4 after the name | the fox creeps up to see it; Noel's light shines through it: faint lines inside. It steps back | anything at all |

### 1.9 Cameras
- **She plays in `walk` or closer.** `walk` follows her and is 12 m high: at 900 pixels she is 67 to 88 tall (ART §1 asks for 60). `main` is the postcard: 3 to 4 seconds on arrival, from the looking stone, and for the great floods. In it she is about 40 pixels small, so nothing ever has to be clicked there. (Only in III-1 is `main` close enough to play in.)
- **She never gets lost behind things.** Tested on a half-metre grid through all four scenes: of 5702 reachable spots a post, a pole or a small tree hides her on 36, for one step. What was wider was moved, or the floor behind it is closed (`blocked` in layout.json). If you make something taller or move it to the front, test again: at pitch 18 a thing of height h hides about 3 h of floor behind it.

---

## 2. Any name

The giver sets the name; it arrives here in katakana, up to 8 signs; default **アナタ** (*you*, a word she knows from the river). Everything below is computed when the save is created and never changes.

- `N = beats(name).length`, 2 to 8. A ・ between two names is a small dot and has no socket.
- **`marketSet(name, build)`** (it exists: `src/lang/market.ts`) gives 4 to 6 shop words, the same list in III-1 (little advertisements in the cabin), III-2 (upper street) and III-4 (stalls). Its rules:
  1. Every katakana of the name stands on at least one sign that is in the picture at the end. Many are there anyway (`MARKET_FIXED`: クリスマス, コーヒー, スープ, the people's names …); what is missing is covered by goods from the pool.
  2. Fill up with トマト ブーツ スキー ギター カップ to at least 4 words, at least 2 of them fillers. トマト is always in: III-4 needs its ト. Fillers use only letters from the cabin, so **every set has at least two signs she can read completely**; the rest falls into place.
  3. No word with イ, and ラ only if nothing else works (III-2 hides those two lamps).
  4. **Exactly one solution** when only confirmed letters are visible.
- **`homeSign(letter)`**, the sign that lights up beside each letter of her name at the envelope: the first that has it, in this order: goods of her set · クリスマス コーヒー ココア ケーキ スープ トースト アイス · the street (ホテル カメラ ピアノ ロボット) · people (カレル ノエル モカ チカ タロ テガミ) · スタート. **Never トイレ:** nobody's name is spelled by the toilet.
- **Tested** on the 924 different spellings of the 1116 names in `names.ts`, for both builds: 921 (spine) and 922 (full) get exactly one solution and at least two signs she can read completely. 4 words for 725 / 791 of them, 5 for 145 / 103, 6 for 54 / 30; never an イ. (Spine numbers with トイレ taken off the list, §11.1.) The rest: Zbigniew, Grzegorz and, on the spine, Violet have two solutions: one of their stalls is labelled already. Seven names have a ゥ that no word has (`missing`): **Chika paints that lamp herself** and hangs it on the tree's fence.
- The bot in `src/game/sets.ts` (`guessTries`, it forgets nothing) needs 5.7 tries on average for a set of 4, 8.0 for 5, 10.3 for 6. A person who reads needs 1 or 2.
- **Pictures needed.** Every word needs a paper-cut silhouette (parcel stamp, lit window, Leafbook). The 39 words marked `drawn` in `loanwords.ts` serve everybody; draw them and not all 180. **Once we know her name only 1 to 3 of them matter: polish those.**
- Each word carries a **trade mark** from its tag: fork (food, drink), note (music), hanger (clothes), wheel (travel, machine), paw (animal, myth), ball (play), house (home, place), pen (letter). Small, on the advertisement and on the shop sign: a second clue beside the letters.

| Name | Set (spine) | | Name | Set (spine) |
|---|---|---|---|---|
| アナタ | バナナ トマト ブーツ スキー | | エリシュカ | シュトーレン トマト ブーツ スキー |
| テレザ | シュトーレン ピザ トマト ブーツ | | ヴェロニカ | ヴェネツィア ユニコーン トマト ブーツ |
| カテジナ | ジュース バナナ トマト ブーツ | | エマ | トマト ブーツ スキー ギター |

**Her badge.** In the first minutes Chika pins a badge on her: a round gold stone mark on top and **N empty lamp sockets** below. The mark has lost its lower half: only 夕 is left. Everybody else's badge shows the whole mark 名 and then a name. The sockets stay empty for the whole act (`s31.badge`).

---

## 3. III-1 ONE PASSENGER · `a3s1` · cable car

**Fantasy.** You press a button you cannot read, at the edge of a white nothing, and it switches on the night.
**The image.** The beam, the white, and a navy sky with a thousand stars pouring out of the beam.
**Time** 8½ minutes. Part A (cabin) 4½, Part B (Moon Station) 3½, last ride ½.

### 3.0 As it is played since 28 December (stage 6). Where §3.4 to §3.6 say something else, this holds
- **The board first.** She walks up to it by herself. The third row is only chalk dust until she clicks a word: then the round signs slide down one after the other, each with its sound, and get corners on the way (か becomes カ). `a3s1.names.ts`
- **One word at a time.** In the car only the word that is asked for glows and can be pressed, the others are grey glass: ドア (it shuts), ベル, ライト (the night), スタート. What she has read once stays warm and is a toy. A click on the word or on the thing under it means the same. No paper over the door any more; the two old stones 開 閉 under ドア are toys. The advertisements appear when the car goes.
- **The ride is a game.** Chika calls カワ, ツキ, ヤマ, the three words of the board: click the river under the clouds (light runs down its three strands), the moon, the mountain (the sign is written over it). Whoever does not look gets them shown after a quarter of a minute.
- テガミ、ヨシ！ (seed 12) is her last check before the start, always.
- At the Moon Station the second car is open the moment the stamp is dry; Beru knocks on its wheels while she gets in. In that car nothing glows: she can read it.

### 3.1 Layout
Two ledges over a gorge, joined by a cable; we stand in front (south). In all maps 2 characters are 1 m across and 1 line is 1.25 m deep; empty lines are left out, the tables count.
```
 x   -20                -10                  0                  10                 20
     |                                                   (( full moon, far behind ))  ~
     |                                                                        to town~~
 -10 |                                                                              ~~
  -5 |                                               .......................     ~
     |                                               .[SIGN].[MACHINE]......    ~~
     |                                               .......lever....(heap).   ~~
     |                                               ....................... <CAR 2>
  +0 |                                               ..............Beru.....
     | ..................                     ~~~~~~~..land.................
     | ...[SIGN].........            ~~~~~~~~~~      .......................
     | ..................    ~~~~~~~~~
  +5 | ..in>.............<CAR 1>
     | ..................
 +10 |                      sea of clouds, 20 m below
```
| Id | Where (x, y, z) | What |
|---|---|---|
| lower station | floor x −19.5…−11, z 1…8, y 0 | wooden deck, snow, one lamp post |
| `sign1` | −16.5, 0, 2 | enamel station sign 3.2 × 2.4 m, three rows (below) |
| `car1` | −8.8, 0.2, 4.5, hung from the cable | 4.4 × 2.6 × 3 m. **Near wall cut away**: we look in as into a doll's house. Door on the left end, front window on the right end, over it a worn gold mark: 光 |
| `console` | back wall of the car, x −10.3…−7.1, y 1.15…1.5: above her head, so that she never stands in front of a button | faces us. Letters 0.2 m high |
| `ads` | above the back windows, y 2.7 | 4 to 6 small enamel plates: `marketSet(name)` + trade mark |
| `poster` | left end of the car | half torn: a fir tree with lights, under it クリス… |
| `bench` | right of the console | the empty envelope lies here during the ride |
| cable 1 | (−8.8, 0.2, 4.5) → (2.2, 6.2, 1.2) | 24 s ride |
| Moon Station | top of a rock pillar, floor x 3.4…14.5, z −5…2.5, **y 6** | three small snowy firs, buffer at the left edge |
| `sign2` | 5.3, 6, −3.6 | the same sign, the marker on the middle name |
| `machine` | 9.9, 6, −3.8 | vending machine, brass, wood and paper, 1.9 × 1 × 2.4 m, faces us. Three blank windows, three big buttons, a tray; on its left side, at 8.7, a stone lever with 火 above and 水 below |
| `heap` | 12.8, 6, −2.3 | about 20 frozen soup bowls, a spoon stuck in each |
| `beru` | 11.4, 6, −0.6 | the stationmaster, in ice up to the chest. One hand salutes, the other holds a hand counter |
| `bill` | on the hut wall behind him | framed, unpaid: ハシ |
| `car2`, cable 2 | 17, 6.2, −1.5 → (38, 16, −68) | same car, console in another order |
| moon | 12, 4.6, −45, radius 6.4 | stands exactly behind the Moon Station in `night` and `moon`: the backlit goal |
| town | 34…47, 11…14, −72 | black houses on the shoulder of a black mountain. No light in any of them |

**Shots:** `main` look [−11, 2.4, 3] frame [22, 12.4] yaw −10 pitch 16 · `cabin` look [−8.6, 1.5, 4.2] frame [6.6, 3.7] yaw 0 pitch 7 · `night` look [3, 5, −3] frame [46, 26] yaw −6 pitch 10 · `ride` follows the car, frame [20, 11.2] yaw −10 pitch 12 · `moon` look [9.6, 8.2, −1.4] frame [18, 10.1] yaw 0 pitch 11 · `machine` look [9.7, 7.2, −3.4] frame [5.4, 3] yaw 0 pitch 4 · `up` look [23, 12, −14] frame [46, 26] yaw −10 pitch 5.
**Must hold:** in `night` the dark car, the lit machine under the moon and the black town form one rising line; no person ever covers a button in `cabin`.
**Nav:** two areas (the ledges) and the car floor; ramps between them are on while the car is docked with an open door.

**The station sign: the act's Rosetta stone.** Three rows, made by three peoples together; the first two rows she can read:
```
   川          月          山
  かわ        つき        やま          (red dot = you are here)
  カワ        ツキ        ヤマ
```
Hovering lights the three rows of a column together: "ka-wa". It confirms カ ワ ツ キ ヤ マ without a word. The fox sits on top of it until she comes near. If she walks past, nothing is lost: on the ride Chika calls out the stops (A5), and the same six letters are confirmed there. (They must be: カメラ in III-2 and トマト, ブーツ, スキー on the stalls need them.)

### 3.2 Colour script
Before: white, ink outlines, scarf. **光:** Chika and 1.5 m around her, amber on white. **ライト:** the night floods from the headlamp, 60 m in 3.6 s: navy, violet at the horizon, a silver sea of clouds. The car is red lacquer and brass. Moon Station: silver and blue, one amber box. **Hot soup:** Beru and his hut in amber, the ice bursts blue-green.

### 3.3 Letters and words
| | |
|---|---|
| Assumed | 火 人 水 日 月 山 川 木 口 開, かわ つき やま, raindrops and bubbles, あなた |
| Given by voice and light | ド ア ラ イ ト ベ ル ス タ ー ッ プ (panel) · カ ワ ツ キ ヤ マ (sign, and the stops called out) · チ, ナ, テ ガ ミ, ヨ シ (Chika's round) = **25 letters after the cabin** · ゼ ロ ン (Beru: ゼロ, *zero*, and ワン, *one*: understood at once) |
| Worked out alone | スープ トースト アイス (all letters known by then) · 光 · 閉 (the other one of two) |
| Read for fun | the advertisements. After the panel she can read トマト ブーツ スキー completely, during the ride, like every beginner on a real Japanese train |

**Proof for Part B.** スープ = ス (スタート) ー プ (ストップ). トースト = ト ー ス ト. アイス = ア (ドア) イ (ライト) ス. Beru's teeth chatter ス… ス… スー…: only one of the three begins with ス. The heap is made of soup bowls. 火 and 水 are from I-2.

### 3.4 Part A: the cabin
One rule drives it: `need = atEnd ? (moving ? ストップ : ドア) : doorOpen ? ドア : !lamp ? ライト : !moving ? スタート : none`. Every 7 s Chika points at the *thing* she needs (the open door, the white outside, the way ahead, the buffer) and names it.

| Control (left to right) | What it always does |
|---|---|
| paper sticker **ドア** over two stone buttons | first click: it peels off. Under it, in gold, **開** and **閉**. Chika: アレ？ (She always pressed the middle: both at once, so nothing ever happened) |
| **開** | docked: door opens. Already open: it bangs, and a load of snow falls in on the fox. Moving: ダメ！ |
| **閉** | door closes, thunk |
| **ライト** | her head is the headlamp. Door still open: a 0.4 s flash into your face, she hides behind her gloves, ライト？！ |
| rope **ベル** | ding, always, as often as you like. From the ride on, a very old voice far away answers "hai!" (it is also his name) |
| **スタート** | door open: the car jerks 20 cm, she stamps her foot, ドア！ No lamp: ライト！ Otherwise it goes |
| **ストップ** | moving: it stops and swings. Standing: brake hiss, she nods politely |

Pressing any control lights its letters one by one and she says the word.

| State | Trigger → what happens | Next |
|---|---|---|
| **A0 dark** | `act3.open`. Chika stands at the front window, grey, no flame, snow on a cap too big for her. Console dead: a press gives a dull knock, the snow on her cap slides. **Leaf 火 on Chika** → 光 (3.5). She put a leaf on a person before: 木 on the guard, I-3 | A1 |
| | another leaf on Chika: 木 → 休, she leans on a little pine that pops up and snores louder · 山 → 仙, a long white beard, she floats 10 cm up and meditates for 3 s · 口 → 兄, a moustache, she tells you off in her sleep · 水 → splash, the paper droops, dries again · others slide off her cap. All real characters with 人 | A0 |
| **A1 round** | 12 s, skippable (`s31.check`). She jumps to attention and points, first at herself: チカ、ヨシ！ (it says so on her badge: 名, チカ). Then ドア… ライト… Then her arm goes to the fox, then to you, a question: テガミ？ … テガミ、ヨシ！ Then you: アナタ… She looks for your badge. None. Takes a blank one out of her bag, pins it to your scarf, steps back: アナタ… ヨシ！ (`s31.badge`) | A2 |
| **A2 door** | ドア！ She presses the middle of the sticker. Nothing. While she shakes the console the **fox walks across it and steps on ベル**: ding, two letters light, ベル！ (`acc.3`). *So that is how it works.* Needs 閉 → ドア、ヨシ！ | A3 |
| **A3 light** | needs ライト → **the wow** (3.5) → ライト、ヨシ！ | A4 |
| **A4 go** | needs スタート → スタート、ヨシ！ | A5 |
| **A5 ride** | 24 s, all controls work. First **the stops, as on every Japanese train**. She points at the things themselves: down through a gap in the clouds at the river, a thread of silver, ahead at the moon, up at the black mountain. カワ… ツキ… ヤマ…, letter by letter on her face, and *ka-wa, tsu-ki, ya-ma* are words you brought with you from the river. So the next stop really is the moon. Then free play: advertisements, bell, stopping in mid-air, lamp off (secret). The fox sleeps in the envelope | A6 |
| **A6 bump** | the car nudges the buffer: boing … boing … Needs ストップ. No hurry, it boings until she does | A7 |
| **A7 out** | needs 開 → ドア、ヨシ！ | B0 |

### 3.5 The two big moments
**光 (minute 1).** The leaf 火 sinks into the dark paper head. The wick catches. For 1.2 s the picture *is* the sign: her flame the fire on top, her body with its legs apart the person below, and behind her on the white, huge and soft, the strokes settle into 光. First amber of the act.
**The night (minute 2½), the wow.** She holds on to her cap and leans forward; click, half a second of nothing; her head flares and the beam goes out into the white. Where it passes, the white turns out to be *falling snow*, and from the edges of the beam navy bleeds outward like ink into wet paper. Stars prick on behind it. Below, a sea of clouds. Far up, the black outline of a town without a single light. In the middle distance one tiny lit box on a rock, under the moon: where we are going.
**Sound.** The white has only one sound, a dry hiss of snow. At the click: a relay, a rising hum. When the night opens the hiss opens with it into width: wind, one bell far away, and the act's theme for the first time, on celesta.

### 3.6 Part B: Moon Station
**The joke that is also the lock.** This machine was built before the quarrel. Its stone lever says 火 | 水, hot | cold. It stands on 水. No lantern can read stone, so for a hundred years everything has come out frozen, and Beru, who never leaves his post, orders soup again and again.

| State | Trigger → what happens | Next |
|---|---|---|
| **B0 ice** | `s31.arrive`. His counter clicks: ゼロ。 Another departure without anybody. ゼロ。 His teeth: ス… ス… スー… Chika runs to him and rubs the ice, so she names nothing: **from here on the player reads alone** | |
| lever | click: 水 ⇄ 火; the machine's belly turns blue or red, frost grows or melts on the glass | |
| **トースト** | 火: golden toast hops up. 水: a slab like a roof tile, clonk | |
| **スープ** | 火: a steaming bowl. 水: a frozen cube with a spoon in it | |
| **アイス** | 火: a sad puddle with a stick. 水: an ice lolly | |
| | the first time a button is pressed its blank window fills with a painted picture of the thing. The item is in her hands; press again to swap it | |
| **hot soup → Beru** | he drinks; the ice sings, cracks, bursts; his flame goes up like a chimney fire. スープ… ヨシ！ Then he sees you. He looks at his counter. He looks at you. Click: **ワン！** He presses the red station stamp into her notebook (月 ツキ and *today's date*); the fox is sitting on the page and gets one too | B1 |
| **B1 car 2** | Beru cannot let a car go without a walk round it: with a little hammer on a long handle he taps wheel after wheel, *ting, ting, ting*, holds his ear to it, nods. (Railway people really do this. Act IV needs that hammer.) The door opens. Chika has taken a toast and **her mouth is full**: her words lose their first sound, "…oa!", "…aito!", "…utaato!". Console order here: ストップ, 開/閉, スタート, ライト. Same `need` rule | B2 |
| **B2 up** | 16 s ride through the top of the clouds, stars all around. The town ahead, black. Chika presses her face to the glass and stops chewing | `a3s2` |

What else she may try:
| Given to | Result |
|---|---|
| Beru + frozen soup | clink against his teeth. He puts it on the heap, with a routine that breaks your heart |
| Beru + toast | he nibbles, one corner of the ice melts, his flame grows for 2 s, then ス… ス… again. *Warm helps. Not enough* |
| Beru + frozen toast / lolly | he knocks on it, it answers like a door / his flame turns blue, a new icicle on his nose |
| Chika + toast / lolly | bliss / brain-freeze, her flame blinks |
| Chika + hot soup | she blows on it and carries it to him herself: solved |
| the fox + anything | it backs away from steam and drips |

### 3.7 In her head
"White. Is it broken? A little person with a lamp for a head, off. My leaves … fire! … *oh.* She's awake. She's pointing at the door. 'Doa.' **Door!** It's just *door!* Which button. The fox stepped on one, and … ah. So: this one. 'Raito?!' That was *light*. This one is paper, it peels, there are my old stone signs under it! 'Open', I know that. It *is* open. Then the other one. … **oh wow.** … 'Sutaato' … start."
At the machine: "Nobody tells me anything now. To-o-su-to. Toosuto … **TOAST!** Su-u-pu. Soup! It's frozen. Why is everything … fire and water. On the side. *They can't read it.*"
Likely wrong turns: all buttons before lighting Chika (dull knocks, snow slides off the cap: *look at her*); 開 instead of 閉 (snow on the fox); frozen soup first (almost everybody will; it is the set-up for the lever).

### 3.8 Hints
| | Look | Think | Show |
|---|---|---|---|
| A0 | the fox sits in front of Chika and looks up at her dark head | it sits down on the leaf 火 | 火 floats up; click |
| A2 to A7 | Chika's pointing is the hint | the needed button breathes in the rhythm of her call | Chika takes your finger to it |
| B0 | the fox looks at the lever, then at the frost | it breathes on the lever: 火 glows | ス on the button and Beru's ス… blink together, the lever flips "by accident" |

### 3.9 New mechanic and its twist
**Press and watch.** Taught by a person who needs one thing at a time and points at it. **Twist:** first the voice disappears (Beru's machine) and a second label turns up that its owners cannot read; then the voice comes back with its mouth full.

### 3.10 Secrets
- Lamp off in mid-ride: the Milky Way comes out and six stars join up into a fox. The real one looks at it for a long time.
- Toast five times: a tower. A round snow-bird moves in on top.
- The framed bill ハシ: she crossed those chopsticks (II-2). Beru looks at her. She looks at the moon.

**Accept when:** 光 within the first minute without help in 3 of 4 blind tests · the console cannot get stuck in any order of presses · the night flood runs without a dropped frame · panel, `need`, round and night also work without the car (§7.1).

---

## 4. III-2 STRONG COFFEE · `a3s2` · lamp street

**Fantasy.** You hang a word over a dark door and the shop behind it wakes up.
**The image.** Paper windows lighting one after another up a steep snowy street, shadows moving behind them; a turtle in the camera shop.
**Time** 11 minutes: lower street 4, upper street 2½, the gate 4½, plus secrets.

### 4.0 As it is played since 28 December (stage 6). Where §4.4 says something else, this holds
- **Every sign is answered at once**, no switches: over its own shop the lamps, the window, the colours; over another one the keeper obeys his sign with his own thing (the coffee man takes photographs with his cup), and the sign comes back into her hands. From the left: hotel, piano, coffee, camera, so that the lamp that flickers later hangs beside the stairs. Chika tugs at the first sign: that is how one sees that somebody has to pick them up.
- After the fourth sign the street shines and Moka gives away his last cup (the envelope he falls asleep over is only in §7 now).
- **The parcels** wait on the sled in front of their shops, upstairs. Each one is answered at once in the same way. After the last one the hill lights up, and the picture goes to the man at the gate.
- **A new rule, alone:** first only the hut lacks a lamp, ト_レ, and イ hangs right beside it. When the man comes out he reads his gate aloud, スライド！, and only then its hole wakes up; ラ flickers in カメラ. A wrong lamp flies home by itself.
- **Empty places** (`a3s2.places.ts`): over every dark shop hangs a frame of dashes, as large as a sign and all four alike; at the doors upstairs one as large as a parcel; in the sign that has lost a lamp a ring, one at a time. They turn golden and breathe while she holds the right kind of thing.
- When the gate is open the street is a toy: signs change places, lamps go for a walk.

### 4.1 Layout
The street climbs from left to right in two terraces. All shop fronts face us.
```
 x   -20                -10                  0                  10                 20
  -5 |                                                (the fir comes up here)
     |                                                                          out^
     |                                      [G1]  [G2]  [G3] [ 休  ] [G4]
  +0 |..[F1]....[F2]...[F3]...[F4]...      .................................[=GATE=]
     |.............................../ / / B2...............................
     |.B1............................/ / / /..............................K.
     |.............................../ / / /..........................cup...   [HUT]
  +5 |.......(drift: 4 signs)........      ....(G5)...(G6)..................
     |....SLED.......................      .................................
     |..in^..........................
```
| Id | Where | What |
|---|---|---|
| terraces | lower x −20…−5, z 0.5…7, y 0 · upper x −1.5…19, z −0.5…6, **y 2** · stairs between | thick snow on the roofs, one low light behind the gate, long blue shadows |
| `F1`…`F4` | x −17.8, −14.2, −10.6, −7; z −0.5; each 3.4 m wide | big paper window 2.4 × 1.8 m with the *thing* as an ink drawing: **camera on a tripod · grand piano · steaming cup (Moka's café; in the window three cups under gold marks 大 中 小) · bed under a moon**. Empty sign hook at y 2.6, **hanging from the eaves in front of the snow**: higher up, the thick roof would hide the sign from our camera |
| `drift` | −12.4, 0, 4.9 | four sign boards stuck in the snow like cards in a hand, all readable from `lower`: ホテル コーヒー カメラ ピアノ |
| `sled` | −17, 0, 6.2 | Chika's sled. Four labelled parcels, and 4 to 6 small ones without a label but with a picture stamp |
| `B1`, `B2` | −19.4, 0, 2 and −0.9, 2, 1.3 | big knife switches on poles |
| `G1`…`G6` | see map, y 2; G5 and G6 are carts, used only for sets of 5 and 6 | the signs of `marketSet(name)` hang here already, unlit, with trade mark. Windows empty: blank paper |
| `rest` | 9.5, 2, −1.6, 3.7 m wide | the shop that never opens. Shutter down, on it an old plate: right half **木**, carved, gold; left half **イ**, a brass lantern letter hung on a nail (somebody once mended the broken plate). It swings and squeaks. Together: 休 |
| `gate` | 17, 2, −0.8 | tall sliding gate on rails, frozen sign ス▢イド. It slides to the right: the opening is x 14.8…16.6, left of the hut, where we see her go through |
| `keeper` | 14.6, 2, 2.4 | the gatekeeper, legs crossed, hopping. Beside him an empty cup from Moka, knee high, marked **大** |
| `hut` | 17.6, 2, 3.4 | a wooden hut with a heart-shaped hole in the door and a dark sign ト▢レ |
| post box | −2.2, 1.5, 5.9, at the top of the stairs | old, empty. She bows to it. The fox sits on the word (optional) |
| looking stone | −3.4, 0.9, 6.5 | as in Act I: stand on it, see the whole street |

**Shots:** `main` look [−1, 3.2, 0.5] frame [41, 23] yaw −12 pitch 20 · `lower` look [−12.4, 1.9, 1.4] frame [18, 10.1] yaw −6 pitch 14 · `upper` look [5.6, 4, 0.6] frame [18.5, 10.4] yaw −6 pitch 14 · `gate` look [13.4, 4, 0.6] frame [16, 9] yaw −6 pitch 12. She plays in `lower`, from the stairs on in `upper`, from x 10.5 on in `gate`; `main` is the postcard.

### 4.2 Colour script
Navy sky, white paper houses. Each named shop bleeds amber from its window outward and throws a warm patch on the snow; its sign burns magenta. Upper street the same with teal shadows. `木`: the fir, green-black against the lit street. Last picture: a river of light running downhill.

### 4.3 Letters and words
| | |
|---|---|
| Assumed | the letters from III-1, 休 人 木 from I-3 |
| New, given when judged or spoken | メ ピ ノ コ ヒ ホ (lower street) · サ ム (Moka) · レ (the gatekeeper) · whatever `marketSet` brings |
| Kanji | 休 taken apart. 大 中 小 seen on real things, used in III-4 |

**Evidence, lower street.** Two situations for each word: the loose sign, and a parcel on the sled with the same word as its label and a stamp of something that *goes with* the shop, never the thing itself.
| Sign | She can already read | Parcel stamp | Only one window fits |
|---|---|---|---|
| カメラ | ka ○ ra | film reel | camera |
| ピアノ | p○ a ○ (the bubble says p) | musical notes | piano |
| コーヒー | ○ – ○ – : two long sounds | coffee bean | coffee |
| ホテル | ○ te ru | pillow | hotel |

**Evidence, upper street.** Direction reversed: the signs hang, the windows are blank, the *pictures* are on the parcels. At least two signs can be read completely, the others by known letters + trade mark + elimination. One solution guaranteed (§2). Second situation: the same words were advertisements in the cabin.
**Evidence, gate.** All of ス ラ イ ド and ト イ レ is known from the panel except レ, and the gatekeeper says トイレ！ every few seconds.

### 4.4 Flow
| State | Trigger → what happens | Next |
|---|---|---|
| **T0 arrival** | `s32.arrive` (Moka behind his dark window, leaning). Chika hauls the sled out, takes the first parcel, ピアノ… looks up at the street. No signs. She points at a shop, opens her mouth: her face stays blank. Sits down on the parcel | T1 |
| **T1 lower street** | hang 4 signs on 4 hooks (hang, swap, take down freely). When all hang, Chika puts her hand on `B1` and looks at you; click it. She walks the row, pointing | |
| all right | per shop, 1.3 s: カメラ、ヨシ！ letters light, the window floods, the thing moves, the shopkeeper's shadow wakes and stretches; on to the next, a rising phrase. Four keepers run out and grab their parcels | T1b |
| not all right | lights flicker once, all goes dark, アレ？ Nothing is given away | T1 |
| 3rd miss on | she stops at the first wrong shop: ダメ… The keeper *obeys his sign* (4.5) for 3 s, then the sign drops into the snow. Right ones before it stay | T1 |
| **T1b last cup** | 14 s, skippable. Moka comes out: コーーー… (asleep) …ヒー。 He sees her shiver. サムイ？ コーヒー、ノム？ His last cup (`s32.cup`). She holds out the envelope: he lifts it to his own light, closer, closer, to read it … and falls asleep over it. The fox pulls it away, fast | T2 |
| **T2 upper street** | the sled is pulled up. Put 4 to 6 picture parcels in front of the doors, `B2`. **Nobody waits for the switch:** the keeper takes the parcel in at once and does what his sign says with whatever is in it (a banana on somebody's head: ブーツ). What is right he keeps, in the light of a candle; the rest comes out again and flies back to the sled. When everybody has what he wants, the switch gives the hill its light | T3 |
| after T2 | Moka has looked at his neighbour's sign for a long time. When she comes down, he hangs ホテル over his own door and goes to bed (`s32.sign`): that signs can change places is shown, never said | |
| from T2 on | the **ラ** of カメラ is `loose`. Every 3 s it goes out, and for that instant the camera in the window has a shell and four legs. Chika hits the sign with a wrench. It keeps flickering | |
| **T3 the gate** | needs two things, in any order: **gate sign complete** and **gatekeeper relieved** (he had the large one) | |
| take ラ | the sign reads カメ: カメ？！ The tripod folds into legs; a turtle walks out, sits down in the snow and looks at you. Slow blink | |
| ラ into ス▢イド | "su-ra-i-do", the ice on the rails cracks | |
| ラ into ト▢レ | トラレ. The hut growls like a tiger (トラ). The gatekeeper hops backwards | |
| click `keeper` | トイレ！ He points at the hut, he points at the dark socket | |
| take **イ** from the plate at `rest` | the person has left the tree. 休 is now only **木**. The gold glows. Silence. The shutter bulges … **the wow** (4.6) | |
| イ into ト▢レ | トイレ. The bolt clicks. He is inside before the letters have finished. Through the heart-shaped hole the light grows from sour yellow to deep contented gold. "haaa…". He comes out, bows, a new man | |
| both done | he leans on the gate: it slides, スライド… ヨシ！ | T4 |
| **T4 out** | Chika pulls at the fir. Pushes. Hangs on it. Looks through the open gate at something huge under the snow in the yard beyond. Quietly: ロボット… | `a3s3` |

Lamps can only be taken from *lit* signs; gate and hut are dark and frozen, so their letters stay put. The イ on the plate is not a lamp in a socket, it hangs on a nail.

### 4.5 The keepers obey their signs (wrong answers as theatre)
Behind each window works a shadow puppet with one **thing** (from the shop) and one **verb** (from the sign). When they don't match he does with his thing what the sign says:
| Sign (verb) | camera | piano | cup | bed |
|---|---|---|---|---|
| カメラ look through it, flash | takes your picture | looks through the piano lid | looks into the cup, blinks | photographs his pillow |
| ピアノ play it | plays scales on the tripod | plays | plays the saucer, one finger | plays the mattress, soft pedal |
| コーヒー drink it | tips the camera, a film runs into his mouth | lifts the grand piano and drinks | drinks | dips a corner of the blanket |
| ホテル sleep in it | hangs over the tripod like a coat | closes the lid over himself | climbs into the cup, pulls up the saucer | sleeps |
For pool words the verb comes from the tag: food and drink *eat, drink* · clothes *wear* · music *play* · travel, machine *ride, crank* · animal, myth *stroke, run away* · play *throw* · home, place *sleep in* · letter *write on*. About 8 verb loops × any silhouette: every combination exists without extra work.
She sees this theatre (a) as help from the third miss, (b) **for free afterwards**: once a street is lit, signs can be swapped as often as she likes.

### 4.6 The wow
The person leaves the tree. A creak, snow slides off the shutter, one beat of nothing. Then the shop's roof opens like a box and a **giant fir** stands up through it, nine metres in one second, throwing the snow of a hundred winters into the lamplight. It comes down slowly, glittering, over the whole street. High in the branches sits an old lantern in a nightcap, blinking. Chika, very small: ツリー… Then, not small at all: ツリー！！
**Sound.** Everything stops for the beat of nothing; a deep wooden groan; the crash is *soft* (snow); then a harp-like run downwards, one bell per falling lump.

### 4.7 In her head
"Four signs in the snow, four shops with drawings. Ka-something-ra. There's a camera in the window. Kamera! They're the shops. … This one has two of the long ones. The parcel with that word has a bean on it. Koo-something-ii … **coffee!**" Upper street: "Now the pictures are on the boxes. To-ma-to. TOMATO. I can just *read* that."
At the gate: "He needs the toilet. Poor man, look at that cup. The sign has a hole, it needs his イ. … That lamp keeps turning the camera into a turtle. Ha! Ka-me. So I can take letters. I need ラ there and イ there. Who has an イ? … This closed shop. That's 'rest', from the forest, the person leaning on the tree. The person is … **the person is an イ.**"
Wrong turns: ラ into the hut (tiger); she looks for イ on every lit sign (there is none, by design); she tries to open the shutter (snoring from inside, the イ squeaks); she takes letters everywhere for fun (allowed, that is the point).

### 4.8 Hints
| | Look | Think | Show |
|---|---|---|---|
| T1, T2 | the fox sits between a sign and the parcel (or advertisement) with the same word | it carries a sign to the right window and sits there, sign in its mouth | from the third miss the first wrong one drops |
| gate, ラ | it stares at the flickering lamp | it walks from the empty socket of the gate to the lamp and back | it jumps, ラ falls into the snow |
| hut, イ | it sits under the closed shop's plate | イ on the gate's sign and the left half of the plate glow in the same rhythm | it bats the イ off the nail |

### 4.9 New mechanic and its twist
**Letters are lamps, and the sign decides.** Taught by a lamp that flickers and shows for a blink what would happen. **Twist:** letters also hide inside kanji, because that is where they were broken off (イ is the left side of 伊, a *person*, the same as in 休). One letter moved, two problems solved, and a Christmas tree.

### 4.10 Secrets
- スキー minus ー over the ski shop: スキ, *I like you*. The gatekeeper reads it, looks at the ski lady, and she looks at him. (キス is kept for III-4.)
- ホテル with タ instead of テ: ホタル, fireflies, in the middle of winter. (A タ hangs on every ギター.)
- トマト minus ト: マト, the tomatoes become a target. パンダ minus ダ: パン, the panda becomes a loaf.
- The turtle never goes home. It walks. It arrives in III-4 at the best moment, with the photographer on its back.

**Accept when:** a set can be judged only when complete · swapping any two signs after the solution always gives an animated answer · no lit sign in the street contains イ, whatever the name · every window readable at 1280 × 720.

---

## 5. III-3 IT USED TO KNOW EVERYBODY · `a3s3` · the robot

**Fantasy.** You teach a giant silent machine to make noises, until one of them is a heartbeat.
**The image.** シーン, the sound of silence, three metres high in the frozen air over the robot, shattering into snow as red ドキドキ starts in its chest.
**Time** 11½ minutes.

### 5.1 Layout
The yard behind the gate. Night, no wind, no light. The robot sits against its tower, five metres of snow and rust (`s33.arrive`).
```
 x   -20                -10                  0                  10                 20
     |                S H I I N  (3 letters, 3 m tall, hanging in the air)
 -10 |                                                          |================|
     |                                                          | NOTE COAT HEART|
     |  ..........................WHEEL.........................|                |
  -5 |  ..................................plan..................|       <lift>   |
     |  ......................................( ROBOT ).......c.|                |
     |  .........BARREL.......................................{ snow heap }
     |  ...................ICE LAMP......................hand...
  +0 |  .......................................[BOARD]..........
     |  ....................TARO................................
  +5 |  .in>....................................................                out>
```
| Id | Where | What |
|---|---|---|
| `robot` | 2, 0, −3.5, turned slightly right | sitting 5.2 m high (standing 8). A face like a stove door with one round window for an eye. One arm long enough for a street lamp (it lies to the right), one very short. A lamplighter's pole on its back. ロボット stencilled on the long arm |
| `board` | on its chest at y 2, reached from a snow step at 2, 0.8, 0.5 | three round sockets in a row under gold stone marks: **手 目 口**. Below, a heart-shaped hollow, its mark worn: **心**. Sockets breathe while she holds a sound |
| `plan` | −2, 0, −5 | right beside the robot, so that both are seen at once: a drawing of it on a post, thin lines from the parts to the marks 手 目 口; torn off where the chest is |
| `taro` | −8, 0, 3 | tin dog on wheels, one of them square; collar タロ |
| sources | `barrel` −13, 0, −3 on a little ramp · `wheel` −4.8, 0, −6.4, a wind wheel on a pole · `icelamp` −7.6, 0, −1, a lamp frozen into an icicle | |
| `heap` | 11.2, 0, −1.8, radius 2.5 | snow blocking the shed; now and then a spark of red glimmers behind it, high up in the dark. The long arm's hand rests beside it at 7, 0, −1.3 |
| `crank` | 7.9, 1.25, −3.4, shed wall, in reach of the same hand | an empty square peg: the handle is missing |
| shed | x 9…17.6, z −9.6…−3.6, 7 m high, front open like a doll's house | black inside. `lift` 14.6, 0…4.75, −5.6. High up on the back wall three drawers: ノート 11.4, コート 13.3, ハート 15.2 at y 5.8 |
| `shiin` | x −5.2, 0.6, 6.4, y 8.2, z −9; each 3.6 m high. In `walk` only their lower ends hang into the picture from above, and every sound pushes them out of it | シ ー ン, grey, carved from frost, snow lying on them |
| teapot | −3.4, 0, 4.8, on Chika's sled | for R4 |

**Shots:** `main` look [1, 4, −2.5] frame [37, 21] yaw 8 pitch 13 · `walk` look [1, 3, −1] frame [21.3, 12] yaw 6 pitch 14, follow 1, limit x −9…9, z −4…1 · `board` look [2, 2.2, −1.4] frame [6.8, 3.8] yaw 0 pitch 5 · `shed` look [12.8, 3.2, −6] frame [15.5, 8.7] yaw 0 pitch 8 · `heart` look [2, 3, −1] frame [11, 6.2] yaw 4 pitch 6 · `face` look [2.2, 4.5, −1] frame [7.4, 4.2] yaw 8 pitch 3.
**Must hold:** シーン and the robot are in one picture in `main`; the heap covers the way into the shed completely.

### 5.2 Colour script
Navy, black, white paper, grey frost. Sound-shapes are the first colours: ワン orange, ゴロ earth brown, グル teal, キラ pale gold. The eye throws the first beam. ドキドキ: heart-red pulses out of the chest, one ring per beat, and every ring leaves colour: rust, brass, old blue paint. Last: amber window light from the town, far below.

### 5.3 Letters, sounds, kanji
| | |
|---|---|
| Assumed | 口 手 (I-5), 人 火, all letters so far |
| Given (a sound is *heard* when it pops) | ワン, ゴロ, グル, キラ, ドキ |
| Worked out | **目** (on the plan and on the board; it is what is left) · ロボット, カレル (all letters known) · ノート, コート → **ハ**ート · **心** (the hollow where the heart fits) · **見** |

**A true thing about Japanese that is the whole mechanic:** a sound word with a little stop at the end happens *once*: ドキッ. Said twice it goes on and on: ドキドキ. The small ッ is the hook that waits for a partner.

### 5.4 Sound-shapes
- Click a source: it moves once and its sound jumps out as solid wooden letters with a small ッ at the end: ワンッ. It flies into her hand (the first one lands in the snow, thunk, and she picks it up).
- She has two hands. **Two of the same snap together**: the two ッ hook into each other and vanish, ワンワン. Like 木 and 木 in Act I. Two different ones bounce off each other: boing.
- Click a socket on the board: the sound goes in; what was there flies home. **A single one happens once** and comes back out. **A double one stays and goes on** until it is replaced. All three sockets can run at the same time.
- With every sound シーン is pushed a little higher. When it ends, it sinks back. While anything runs, the stove-door face rattles: ガタガタ.

| | 口 mouth | 手 hand | 目 eye |
|---|---|---|---|
| **ワンワン** (taro) | barks. **Needed**: Taro is beside himself, barks along, digs, brings you the crank handle | makes a shadow dog on the shed wall; the shadow barks | puppy eye: huge, wet, irresistible |
| **ゴロゴロ** (barrel) | thunder. A small cloud comes out of its mouth and is embarrassed | rolls a snowball. **Needed**: rolls the whole heap away, bigger and bigger | the eye rolls about like a marble (*goro goro* is what Japanese eyes do when something is in them) |
| **グルグル** (wheel) | chews round and round like a mixer | the arm turns and turns. **Needed** with the handle on the peg: the lift goes up | the eye spins, it gets dizzy and topples over, sits up again |
| **キラキラ** (icelamp) | a dazzling smile, *ting* | sparkling jazz hands | shines like a headlamp. **Needed**: light in the shed |

Twelve answers, four of them useful, eight of them funny, none wrong.

### 5.5 Flow

> **As it is since stage 6 (28 December).** One thing at a time, and her hands stay free.
> - **The staircase.** At first only the dog is awake. It barks twice, the two halves find each other by themselves, ワンワン lies in her arms, and one hole glows: 口 (rule `part`). Barrel, wind wheel and ice wake up with the first bark; *two of the same* (rule `double`) is new at the barrel, where she does it herself.
> - **Until the first bark the robot sleeps, and says so** (stage 7, `Play.doze`): every click on any part of it is answered at once and from anywhere, in turn by a snore, by one eye half open and shut again, by a sneeze. Each time the boy points at the tin dog, the dog hops, and the picture shows all of them. At a click on one of the three holes an empty speech bubble grows out of it (here a word is missing), and the eye rolls down to the dog. The boy answers every click. A sound may be given to the big mouth, eye or hand as well as to the small hole.
> - **The warm light goes ahead** (`a3s3.guide.ts`). Chika is a lamp: she stands beside whatever is needed now and points at it, and the thing itself lies in a pool of warm light; as soon as the right sound is in her arms, both are at the hole it belongs into.
> - **Four sounds, not four trips** (stage 7). The bark doubles itself, the barrel is doubled by her, from the third sound on one click brings a whole word (`Play.pair`). A word that another one pushes out of the hand (グルグル) lies in the snow and gets up by itself as soon as there is a crank to turn (`Play.recall`). While she runs and the picture slides, a click on a hole means the hole that waits for what she carries.
> - **Up in the shed she reads.** No light shows the drawer, and the heart is heard, not seen. The boy calls ハート！ up to her, with its sound under it. Light lies on the right drawer after two others, or when the fox has helped twice.
> - **光 on the black shed** makes it light for one second; then the big eye blinks and the boy points at what sparkles: it needs a light that stays. 目 let go on the eye itself counts for the empty place above it.
> - **The heart can be seen from the first bark on.** Every few seconds it beats in its drawer, and with every beat its red runs over the boards like a small flood and goes back again (`Shed.ember`), up to the crest of the snow in front.
> - **After the second beat** (8 s) she is free. Karel gets up, blind, and lights a teapot, a snowman and the tail of a dog while she walks about. A click on him calls him: fox before the flame, hand on the hat (she is free as soon as it lies there); he feels his way home, sits down, and the stone on his forehead waits for 目.
> - **The way out is hers:** she sits on his shoulder and points at the lamps of the lane; he lights them and calls them by name (whoever only looks: he does it by himself).
| State | Trigger → what happens | Next |
|---|---|---|
| **R0 silence** | all sound drops out, even footsteps. シーン hangs over the yard. Chika walks on tiptoe | R1 |
| **R1 first sound** | click `taro`: he barks twice, two ワンッ fall into the snow side by side and tremble towards each other | |
| one ワンッ into any socket | that part does it once. Silence sinks back | |
| ワンワン into 口 | the robot barks. Snow falls off it like off a wet dog: arm and ロボット come free. Taro digs up the **handle** and lays it at your feet | R2 |
| **R2 free play** | all sources, all sockets; the locks below, solvable as soon as reachable | |
| 手 = ゴロゴロ for 2.5 s | the heap is rolled into a ball as tall as the robot's knee and pushed aside. Chika gives it eyes and a carrot (the snowman of III-4) → way into the shed | |
| 目 = キラキラ | while it runs, the shed is lit: a lift, a rope, three drawers high up | |
| handle in hand, click `crank` | it sits on the peg | |
| 手 = グルグル + handle | the rope runs. When she stands on the lift it rises to the drawers; step off or click the ground: down again | |
| drawer ノート | a notebook. Three drawings: three small figures (a stone, an otter, a lantern) build a big one together · it goes from lamp to lamp with its pole, everybody waves (`s33.forgot`) · **two hearts side by side, a machine's and a person's, each saying ドキッ** | |
| drawer コート | a lamplighter's coat in the robot's size falls on you and the fox: a coat walks about | |
| drawer ハート | the heart: red paper and brass, dark, big as a pumpkin. She carries it in both arms | R3 |
| **R3 the hollow** | heart into 心 → the robot jerks: **ドキッ**. The eye flickers. And nothing. シーン sinks down until it lies on its shoulders. Every sound in the game is off | |
| any click on the chest | ドキッ, once more, and silence | |
| another sound beside it | one ドキッ, one bark. Silence. (A robot with half a dog's heart) | |
| **in the silence** | from the player's own chest, every 4 s, a tiny **ドキッ**, red as her scarf, rises and fades | |
| click it (or herself) | it lies in her hand, warm | |
| ドキッ to the chest | the hooks catch: **ドキドキ**: the wow (5.6) | R4 |
| **R4 half mended** | it stands up, brushes itself off, takes its pole with the little flame, and does its job. It cannot see. It lights the teapot (which whistles), the snowman's nose, Taro's tail. Then the burning pole comes slowly towards you, and the fox, who is afraid of fire, stands in front of your boots and stays (`s33.fox`). The robot bends down, feels the air, finds your head, pats it. On its forehead a stone plate that was empty has lit up: two legs, 儿, *somebody is in there now*, and a hollow above | |
| 目 on the plate | **見**, *see*. The eye opens, narrows, widens. The first thing it sees is you | R5 |
| 火 on the plate | 光. The head blazes like a lighthouse. Beautiful. It still walks into the tower | |
| 口 on the plate | 兄, *big brother*. It straightens your scarf and wags a finger | |
| **R5 the name** | it points at itself: ロボット デス。 It looks at the badge on its chest: snow. Click: 名, and カレル. Its stove door spells after you: カ… レ… ル… The eye goes wide: カレル！ (`s33.plate`; from now on *he*). ガタガタ stops, ピカピカ. He points at you: アナタハ？ You have a badge with empty sockets. He waits a little. Then he puts the pole over his shoulder | R6 |
| **R6 out** | Chika shows him the fir. One hand is enough. You ride on his other shoulder through the street; he touches every lamp with his pole as he passes, and he knows every one: カメラ… ピアノ… モカ… | `a3s4` |

### 5.6 The wow
The silence is complete: no wind, no music, no steps, for as long as she needs. Then two beats that are not alone. With each beat a ring of red runs out from the chest through the snow and leaves colour behind. First ring: a crack in シ. Second: snow falls from ー. Fourth: ン breaks. Then the three letters burst and come down as slow, glittering snow, and **behind them every sound in the world comes back at once**: wind, the town, Taro, and the act's theme, in time with the heart.
Nobody says it. *It takes two to make* ドキドキ. (In Japanese that is also exactly the word for being in love.)

### 5.7 In her head
"It's so quiet. What are those giant letters? … The dog. Wan! I have a *bark*. Where does it go … hand, eye, mouth. I know mouth. It barked! Only once. Two of them stick together … now it won't stop. Oh no. I love it."
"The heap: something has to shovel. Hand. What do I put in the hand … rolling? *Yes.*"
"Koo-to, coat. Noo-to, notebook. Haa-to … **heart.**" "It beat once. Then nothing. It needs another one, like the bark. But there's only one heart up there. … What's that. That's coming from *me*."
Wrong turns: グルグル in the hand first (the arm sprays snow over her); キラキラ in the mouth (toothpaste smile); she looks for a second heart in the shed (the notebook lies open at the two hearts); she tries barks and wheels beside the heart.

### 5.8 Hints
| | Look | Think | Show |
|---|---|---|---|
| R1 | the fox sits by Taro | it looks from Taro's mouth to 口 on the board | the two ワンッ roll together |
| R2 | it looks at the lock that is reachable now | on the plan the line to the right part glows, and the source trembles | the source drops its pair at the step |
| R3 | it puts its ear to your chest | Chika lays one glove on the robot's chest and one on yours, looks to and fro | your ドキッ hops into your hand |
| R4 | it looks up at the plate | it sits on the leaf 目 | 目 floats up |

### 5.9 New mechanic and its twist
**Catch a sound, double it, give it to a part of the body.** Taught by a dog that barks twice. Every lock needs two clues together: *which sound* and *which kanji*. **Twist:** the last sound is inside the player.

### 5.10 Secrets
- All three sockets at once: a robot that barks, shines and whirls. Chika dances. A leaf for the tree.
- Stand still for 20 seconds: falling snow makes a sound too, シンシン, tiny white letters among the flakes.
- Leafbook, ロボット: the Czech play of 1920 (note is in `loanwords.ts`). The plate explains itself to whoever knows the author's first name.

**Accept when:** all 12 cells animate, alone and layered · the shed can be solved in any order the geometry allows · R3 has *zero* audio until the second beat · without sound the scene is just as clear.

---

## 6. III-4 SAY IT IN THE DARK · `a3s4` · the market (on the spine)

**Fantasy.** On Christmas Eve, in the snow, everybody gets what they asked for, except you. And then there is one letter left.
**The image.** The smallest lamp in town held up under a blank envelope, brown signs coming out of the paper one by one; and colour, at last, running into the girl who holds it.
**Time** 14 minutes: arch 1 · three strings of light 7 · the tree 2 · presents 1½ · the envelope 2½. (Spine build: §7.)

### 6.1 Layout
The square above the street. A big dark fir, stalls all around; behind the balustrade the town falls away into the valley.
**`src/scenes/a3s4.plan.ts` decides positions** (a tighter square, the stalls on a terrace: better than mine). The numbers here are the tested first proposal; what counts are the *Must hold* lines below.
```
 x   -20                -10                  0                  10                 20
     |          (the town below, mountains, sky)                       KAREL leans in
     |-----------------------------------------------------------------summit stairs^
     |   .......................[M2]....................[M3]........................
 -10 |   ................[M1]..................................[M4].................
     |   .....................................................................[HUT].
  -5 |   ...........................................................................
     |   [ MOKA + shelf ].................* TREE *...............[ WORD STALL ].....
     |   ..................[orders]................Noel.............................
     |   .....................................................fire..................
  +0 |   .........................plate.............................................
     |   .................................[SWITCH].............girl boy.......[M5]..
     |   ...............(A) couple...............Taro...............................
  +5 |   ...........................................................................
     |   ....................................................................[M6]...
     |   ...........................................................................
     |   ........................(B) three kids.....................................
 +10 |   ........................................(C) big man......(D) snowman..........
     |   ..[== ARCH ==].............................................................
     |   .......in^.................................................................
```
| Id | Where | What |
|---|---|---|
| square | floor x −17.8…17.8, z −11.8…13.6, y 0 | trodden snow; raised ring 0.3 m around the tree |
| `arch` | posts −17.2 and −12, z 11.2; sign at y 4.4 | lamp sign クリス▢ス on a wire, letters 0.95 m, 1.15 m apart; behind them a dark cloth, under them two paper screens that close the way in. **When it is solved, screens and cloth roll up together** and five letters hang free in the air. (With the cloth the sign would hide her all the way to Moka) |
| `tree` | 0, 0, −4; 13 m high, radius 4.2 at the bottom | up to 400 paper bulbs in a spiral; the banner as two garlands across the front, read from the top: **メリー** (y 8.1) and **クリスマス** (y 4.5), 8 lamps of 1.15 m; a star on top |
| `switch` | 0, 0, 0.8 | box with one fat button, above it lamp sockets ス タ ー ▢ |
| `plate` | −4.6, 0, −0.6 | old wooden plate at the tree's fence: **一つ、また 一つ** |
| `moka` | −14.4, 0, −3.4 (counter), 7 m wide | Moka's stall. Shelf in three rows (coffee, cocoa, soup) and three columns under gold marks **大 中 小**: nine cups, 0.5, 0.36 and 0.24 m high. The roof is high (y 3.6) or it would cover the marks. On the counter cake, toast, an ice box. Banner サムイ？ コーヒー、ノム？ and beside it, at −10.4, a **tall flag, コーヒー written downwards: here the long mark ー stands upright**, as it will on the envelope |
| `orders` | −7.7, 0, −3 | the old order board, 3.9 m wide, **top at 2.2 m** (any higher and it hides her in front of the stalls behind it), four rows (6.4) |
| tables | A −8.4, 3.6 · B −3.2, 8.4 · C 4.2, 10.6 · D 11.4, 10.2 | A a couple, B three children, C one enormous man on a tiny stool, D the snowman, away from the fire. **The enormous man leans away from her when she walks behind him** (x 3.2…5.8, z 2…8.5): he is polite, and he would hide her there |
| `words` | 12.9, 0, −3.2 (counter), 4.4 m wide | the word-seller. On the roof a stone frame, 1.7 m wide: right half **売**, left half empty. Strings of blank paper slips. A crate of mandarins. `fire`, a brazier, at 9, 0, −1.4 |
| `M1`…`M6` | −9.6, −10.2 · −6, −11.2 · 6, −11.2 · 9.6, −10.2 · 17.2, 1.6 · 16.6, 6.6 | stalls of `marketSet(name)`: thing as a lit paper cut-out, lamp sign above, on each counter a small gold **売** |
| `noel` | 3.6, 0, −2 | the smallest lamp, 45 cm, grey, mended with tape, boots too big. Sits under the lowest branch with its back to us and tries to light. Fff. ダメ… |
| `karel` | 12.2, −3.6, −14.9 | (full build) much too big for the market. He stands one street lower and leans on the balustrade as on a garden fence: head, shoulders, arms. The long arm reaches everything. He hides nobody, and half of him need not be drawn |
| `hut` | 17, 0, −7.4 | the hut from III-2, lamp sign トイレ, the ト is `loose`. Occupied |
| strings | Moka → tree, words → tree, stalls → tree | 14 paper bulbs each, dark |
| balustrade | z −12.6 | behind it the roofs of the street, mountains, sky |
| `stairs` | 15.4, 0…3, −12.6 | up to the summit, behind a curtain of snow |
| looking stone | 0, 0, 12.6 | the postcard view |

**Shots:** `main` look [0, 3.4, −1] frame [42, 23.6] yaw 0 pitch 21 · `walk` look [0, 2.4, 1.5] frame [21.3, 12] yaw 0 pitch 18, follow 1, limit x −9…9, z −4…7 · `arch` look [−13.6, 2.7, 9.5] frame [14, 7.9] yaw −8 pitch 10 · `stall` look [−11.4, 1.95, −4.4] frame [12.8, 7.2] yaw 13 pitch 8 · `words` look [11.6, 2.2, −3] frame [11, 6.2] yaw 0 pitch 8 · `tree` look [0, 6.2, −4] frame [26, 14.6] yaw 0 pitch 6 · `foot` look [1.4, 1.2, −1] frame [9, 5] yaw 0 pitch 10 · `crane` look [0, 8, −8] frame [60, 34] yaw 0 pitch 3 · `warm` look [2.4, 1.35, 1] frame [2.6, 1.46] yaw 0 pitch 2 · `sky` look [0, 13, −12] frame [52, 29] yaw 0 pitch −4 · `stairs` look [13.8, 5.4, −10.6] frame [23, 13] yaw −35 pitch 4.
**Must hold:**
- In `main` no stall sign is covered by the tree, and every string of lights can be followed with the eye to the trunk.
- In `stall` the marks 大 中 小, all nine cups and the whole order board are in one picture.
- In `stairs` the lit tree, the white fox and the first lamps to the summit are in one picture, and nothing covers the foot of the stairs.
- She can be seen wherever she can walk and wherever she has to stand, at all six stalls too. The four troublemakers: the cloth behind the arch's letters, the order board, the roofs of the two big stalls, the enormous man.
- Noel is in the picture from the first minute. Nobody points it out.
**Closed floor** (`blocked` in layout.json): behind Moka's stall, the order board, the tree and the word stall. The corner behind the word stall opens with M9.

### 6.2 Colour script
Navy sky, white paper market, grey guests. Arch: magenta on snow, the ground gets its blue. Each string that lights carries amber to the trunk. Each table gets its own warm circle. Word stall: orange and brown. Tree: from the star down, fir-green and gold, then along the ground to everything: roofs, valley, mountains. **The player last:** hair, coat and boots in the colours the giver chose.

### 6.3 Letters and words
| | |
|---|---|
| Assumed in the full build | everything from III-1 to III-3 |
| New | リ (heard: クリ…) · ケ エ · **大 中 小** as sizes · **一つ 二つ 三つ** in real mixed writing · また on the plate · **売 言 読 名** · メリークリスマス, which she reads without help |
| Read for the first time as *Japanese* | the order board: the first lines in the game written by three peoples together, exactly like real Japanese |

### 6.4 Flow

> **As it is since stage 6 (28 December).** Everybody goes on dancing, but SHE walks through it: every film lets go of her hands as soon as the reveal has happened (`Market.film`, `Market.stay`).
> - **M1** the arch: she runs in under the screens while they roll up; the picture goes to the row of small stalls, and two lamps show that they can change places (rule `swap`). Two signs are hers. Then the other lamps have understood it: they wriggle, jump, bump into each other in the air, and land where they belong (stage 7, `Mixed.others`).
> - **M2, M3** whoever points at a table (or goes there with empty hands) sees its row stand out on the board; a table answers at once (lamp, row on the board, small leaf); the string to the tree lights up by itself while she is already on her way. Two tables are hers (the children and the enormous man stand first on the board); then Moka has seen how it goes and serves the third one himself, through the air, at first with a cup of the wrong size (stage 7, `Orders.moka`).
> - **String 2** is one deed now: 言 makes 読, the boy buys the girl a paper, it is blank, she holds it up beside the fire. *She* holds it over the flame and moves the warmth herself: スキ comes out, and the boy reads it from the wrong side. (The seller's own slip for her, ラッキー, is only for climbs that were left with it in the hand.)
> - **M4** the star, politely nothing, ト from another sign (it sits loosely and flickers).
> - **M5** the boxes open, and what somebody does with his present goes on while she fetches the next one.
| State | Trigger → what happens | Next |
|---|---|---|
| **M0 enter** | `s34.arrive`. Karel sets her down at the arch, leans in over the balustrade and plants the tree with his long arm, whump (spine: it stands there). The stalls' string lights at once, because she named those shops in the street: Chika counts, "hitotsu." On the plate the first 一つ lights | M1 |
| **M1 arch** | Chika runs up, points: クリス… and stops at the hole: her face can only show what is there. In the snow lie three lamps: **ト ラ マ**. Each is read aloud when set in: "kurisu**to**su?" "kurisu**ra**su?" the wrong lamp pops out and rolls away; "kurisu**ma**su": クリスマス、ヨシ！ Letters flare, screens and cloth roll up, the five letters stay hanging over the way in, first flood | M2 |
| **M2 hub** | two strings are still dark: Moka's and the word stall's. Any order. For each one that lights: "mata hitotsu!" (and one more), また 一つ glows on the plate | M3 |

**String 1: who ordered what (Moka).** Moka can read コーヒー and ケーキ. He cannot read the stone numbers and sizes, nor the river's little words. So all evening he has guessed: in front of the enormous man stands a thimble of coffee, the three children sit around a bowl they could bathe in, the couple has three cocoas, the snowman stares at hot soup and drips. He ties an apron on you, puts a tray in your hands and falls asleep. Four rows on the board, katakana in enamel, kanji carved, hiragana brushed, three hands:
```
   コーヒー 中 二つと ケーキ 一つ          2 medium coffees and 1 cake
   ココア 小 三つ                          3 small cocoas
   スープ 大 一つと トースト 三つ          1 large soup and 3 toasts
   アイス 一つ                             1 ice cream      (optional)
```
Nothing says who ordered which. That is the deduction:
| Table | What she sees | Row |
|---|---|---|
| A couple | two people, two saucers, one plate with two forks | 1 |
| B children | three of them, tiny stools | 2 |
| C enormous man | one person, a spoon like a shovel, stomach growling | 3. *Three toasts are not for the three children: one LARGE soup* |
| D snowman | fans himself, slides away from the fire | 4 |

- **Tray:** click things on the shelf, they land on her tray (up to 6), Moka half wakes and names each one (コーーー… ヒー). Click a thing on the tray: it goes back. Click a table: serve.
- Click Moka: he reads a row aloud and leaves holes, "koohii, hm, hm… keeki, hm". (Help for the spine build.)
- **Right:** the table eats, flames grow, a warm circle floods, the row on the board turns over. 大 中 小 一つ 二つ 三つ are confirmed the first time a row with them is served.
- **Not right:** they react, then the tray is back in her hands as it was. The first rule that fits:

| Mistake | Reaction |
|---|---|
| coffee to the children | six eyes open wide, three children run round the table at triple speed, then push it back |
| cocoa to the couple | cream moustaches, giggles, pushed back |
| anything small for the enormous man | he balances it on a fingertip, looks at it through his spoon |
| cake or toast to the wrong table | longing eyes, a sigh, pushed back |
| anything hot to the snowman | his nose slips; he slides backwards out of the picture and returns when it is gone |
| right things, wrong size | a child climbs into the big cup and looks out; the enormous man wears the small one as a hat |
| right things, wrong number | they hold up fingers, **sideways**: one, two, three fingers that look exactly like 一 二 三 |

A reaction shows how a guest feels, never which word was misread. (A consequence, not a judged set: the number of possible trays is far beyond guessing.)
**Tables A, B and C done → Moka's string lights.** The snowman is extra: he keeps the lolly for a hat.

**String 2: words for sale.** Every stall has a little gold 売 on the counter: *for sale*. The old word-seller has a frame ▢売 and a tray of four stone half-signs: **木 水 火 言**. He writes on his slips with a brush dipped into half a mandarin; the writing shines for a second and is gone; he hangs up the blank slip and sighs. All the while he talks without a break, and in the cold his breath stands over his mouth in short lines: exactly the picture 言, a mouth with words rising from it.
| Left half | What happens |
|---|---|
| 木 / 水 / 火 | not a character. But the stall obeys 売: he offers a stick / a glass of water / a match, very close to his slips, panic. *So 売 is "for sale"* |
| **言** | *words for sale*: the halves click, **読**, read. The brazier under the strings flares up. From the bottom edge upwards, brown signs bloom on forty blank slips at once: ベル スター ケーキ スキー ココア …, words she knows. People come running |
Then the **two lamp children**. He passes her a blank slip and looks away. She holds it over *her own little flame*. **スキ** (*I like you*). She turns pink. He is standing behind the paper, and her flame shines through it: he reads it from the other side, the other way round, and on his own face appears **キス？** (*kiss?*). He goes magenta and falls over backwards into the snow. *(We stay on her side of the paper: no mirrored writing is ever in the picture.)*
The seller gives the player a blank slip, ドウゾ！ Click slip, click brazier: a small rehearsal of the envelope (6.6): **ラッキー**. *Lucky!* → the string lights. The fox watches all of this from very far away.

| State | Trigger → what happens | Next |
|---|---|---|
| **M3 star** | All strings run to the trunk, the box hums: ス タ ー glow, the last socket is dark. Chika points at the button. **Press:** "su-ta-a": only the star on top lights. Tiny, perfect, far up on a black tree. Everybody says "oh". Then, politely, nothing | |
| | She needs the first word she ever drove with: *start*. A **ト** can come from anywhere: トイレ (flickers): イレ, dark in there, ワッ！ · トマト, first letter: マト, the tomatoes are a target, an arrow hits the middle · トマト, last letter: トマ, the keeper scratches his head · Karel's ロボット: he looks at his arm, puzzled | |
| **M4 the lighting** | ト into the socket: スタート！ Press → 6.5 | M5 |
| **M5 presents** | sleigh bells, a shadow crosses the moon, thump: boxes in the snow under the tree, each with a tag. Every tag ends in へ, *to*: the one letter that looks the same by the river and in the lantern town, so that everybody can read it. She is the courier. Click a box, click a person (`give`) | |
| | チカへ → a brass whistle · タロへ → a ball; he sits up and begs, and タ stands over ロ on his collar like the mark on everybody's badge · カレルへ → four metres of red scarf (the long arm comes over the roofs and takes the box between two fingers) · テガミへ → a tiny red scarf, just like hers; the fox walks past you twice, then gets into the envelope in your bag and sleeps | |
| | **who is who:** in the dark of the lighting everybody has said a name (6.5). Whoever has one says it again when she comes near with a box, and the word on the label and the word she hears stand side by side. The red button brings the dark back for a moment, as often as she likes | |
| | wrong person: they read the tag aloud ("chika e"), shake their head, say their own name. From the second mistake on they point, and the one they mean jumps. The fox sniffs at the label first. Taro takes any box, runs two rounds with it, brings it back | |
| | right person: チカ！, the colour runs out from where he stands, チカ、ヨシ！ | |
| | **ノエルへ.** Nobody knows a Noel. Chika asks around: ノエル？ Shrugs. Under the lowest branch the smallest lamp sits with its back to everybody. ダメ… Click: it turns round. On its string a snowed-up tag. Click: **ノエル** (`s34.noel`). Give it the box: a new wick. Chika stands to attention for somebody half her size: ノエル、ヨシ！ *Fff.* It burns. Very, very small. ノエル！ | M6 |
| **M6 and you?** | Under the tree the snow is empty (`s34.almost`). It gets quiet. Chika points at you: アナタハ？ | |
| the mark | your badge comes close: 夕 with a hollow below it. Everybody else's is 名 (Chika, Beru, Moka, Taro, Karel, Noel). **口 into the hollow → 名**, name. *In the evening dark you say your name.* The lamps of the square sink low, and every *name* in it glows gold: チカ モカ タロ カレル ノエル. And something in your bag | |
| | other leaves in the hollow: refused, the badge shakes its head | |
| the bag | click: the envelope, with a fox in it, fast asleep. It has to get out. It sits in the snow with its back to you, one ear left behind to listen. The envelope is in your hands. Blank. The glow fades. Chika: ナマエ！ (*name!*) | M7 |
| **M7 warm it** | click something warm. **It has smelled of oranges since the first minute of the game** | |
| | brazier, stall lamps, Moka's stove, Chika's head, the tree: too hot. A brown edge curls, ダメ！ she pulls your hand away. *Warm is right. This is too much* | |
| | a person: they turn it over, both sides, shake their head. The word-seller sniffs, looks at his mandarins, looks at you, grins | |
| | **Noel:** the smallest flame in town is the only one gentle enough. Chika lifts it up in both hands → 6.6 | M8 |
| **M8** | the name → 6.6 | M9 |
| **M9 the stairs** | The curtain of snow comes down from the summit stairs. The fox already sits on the third step, the last white thing in the world. Chika salutes: イッテラッシャイ！ (*Go, and come back.*) Then the voice, `act3.close`, and the lamps up to the summit come on, one by one | `a4s1` |

### 6.5 The wow: the lighting (45 s, control comes back after 30)

> **Since stage 6 the lighting is hers.** The first press puts everything out; in the dark they say their names (8 s), and three empty places hang over her. Then only the button glows. 一つ、また 一つ: every press lights one more ring of the tree, the star, メリー, クリスマス, the last branches, and the last one sends the colour over the valley. (In the dark every click is the button, wherever it lands; whoever only looks gets the next ring after five seconds.) While everybody still shouts, the sleigh crosses the moon and four boxes fall into the snow: 9 s from the last press to the next deed. The first press is saved (`names`): opened again, it is dark and the button waits.
The star was already burning, so the light starts there and **pours down**: star, tree, ground, town. (Downwards also lets the garland be read the right way.)
| Second | Picture | Sound |
|---|---|---|
| 0 | she presses; four lamps, four beats: su-ta-a-to | click, relay |
| 1 | **everything goes out.** Strings, stalls, arch, every head down to an ember. Stars. Snow. The one star on top, a red heart in Karel's chest | the hum dies (`hush(0)`). Only snow |
| 2 to 10 | **the roll-call.** In the dark you have to say your name. チカ！ and チカ stands over her in gold; タロ？ ワン！; a very small ノエル… from under the tree that nobody has asked for. Then all of them look at her. Over her head: two empty rings | each name its own beats |
| 11 | one bulb, just under the star. On the plate: 一つ | one note, high |
| 13 | another: また 一つ | the next note |
| from 15 (all the times below: 8 s later) | and another, and another, faster, running down in a spiral; behind them the fir turns green | a scale that forgets to stop |
| 9 to 19 | the garland, one lamp per beat: メ リ ー, and a ring lower ク リ ス マ ス. Every letter known. She reads it as it comes | each kana its own note: a melody she has never heard and knows |
| 19.5 | the light reaches the snow; one breath of nothing | silence |
| 20 | a ring of colour runs out from the foot of the tree over the square, the roofs, down the valley to the cable car, up the mountain | the whole orchestra, bells: `cue('treelight')`, then `hush(1)` and all layers |
| 21 to 32 | shot `crane`. All heads at full flame, on every paper face at once: メリークリスマス！ The turtle arrives, with the photographer on its back. Flash | |
| 32 to 45 | settles into the calm, glowing market | the theme, soft |

メリークリスマス is a line of the letter: this act's echo of it.

### 6.6 The peak: the name (about 2 minutes, at her own speed)

> **Since stage 6** her hands are only busy, never tied, while she warms the paper. As soon as she holds the envelope, the smallest lamp in town holds up its flame. When the name is there: the fox behind the paper, the badge, her colours (10 s), and then she is free: Chika and everybody call her name while she walks about in her new coat, its letters come loose from the signs of the market and gather over her head, and *she* lets them fly, one click each (a long name goes by twos and threes). Nobody waits for a key any more: in the same picture the snow slides off the stairs.
Shot `warm`. Below, Noel's small flame in Chika's two gloves, Chika's eyes shut. Above, the player's hands and the blank envelope, **upright, as Japanese envelopes are**, two thirds of the height of the picture; the name will run downwards. Behind them, dark and still, the market with its signs. Snow. All voices have stopped. One low held note. **No voice line, no hint, no music, no sound written beside anything.**
0. While it is dark, every borrowed lamp flies home, so that all signs are whole. Then move the signs she will need into the picture, 9 m behind the envelope: the home sign of each letter (`homeSign`, §2) stands **beside that letter, at its height**, in turn left and right (see `act3/s4.png`; up to 8 fit). Longer words are drawn smaller. Nobody can see that we do this.
1. **She moves the warmth herself.** Pointer (or finger) = where the flame is under the paper: a soft amber glow through the washi. It works only near the *next* sign, from the top down, so that the name comes in order. Holding still anywhere on the paper is enough: the glow drifts there by itself.
2. After about 1.6 s of warmth the sign is there: brown, a little uneven, from the inside of the paper outward, as scorch does. It locks with one soft note, its own.
3. In the same moment, in the dark behind, **the lamp she knows this letter from** lights up on its sign, only that one: ホ**テ**ル, ピ**ザ**, シュトー**レ**ン. If she rests on the brown sign, or touches it, its sound appears, small, as everywhere in the game. So nothing depends on memory, and nothing is said unless she asks.
4. Next sign. The lamps of the market lean into the picture from both sides, a little further with each one. By the second or third she will know. We do nothing at all to help her know.
5. After the last one へ, *to* (from the presents). The held note ends. She lowers the envelope. The fox has crept up to see; for a second Noel's light shines through it, and there are faint lines inside. It steps back.
6. On her badge the empty sockets light, one, two, three. **Colour runs out of the badge over the player**: coat, hair, boots, 2.4 s. She looks at her own hands. `name.3`.
7. Chika steps back, cap straight, white glove up, and points. Her flame trembles. **{NAME}、ヨシ！** Her name, called out loud for the first time.
8. Then everybody says it, on every paper face in the square; Karel on his stove door. Up on their signs the letters of the name come loose and rise as paper lanterns, over the stalls, over the tree, and gather in the sky side by side. Shot `sky`. Each one rings its own note as it arrives, so her name plays itself once, slowly; with the last one comes `cue('name')`.
9. The picture holds: a snowy mountain town on Christmas Eve, a tree full of light, and over it her name. It stays until she clicks. (It goes into the notebook as a photograph.)

Default アナタ: exactly the same. The envelope says *to you*, and the アナタ… ヨシ！ that was a stopgap in the first minutes turns out to have been right all along.

### 6.7 In her head
Orders: "Everyone has the wrong thing. He can't read the numbers! I can. Three. Small. For the three kids. … Three toasts … also the kids? No, 'big'. The big one."
Star: "Su-ta-a. Star. Only the star. It's pretty. It's … not enough. There's one lamp missing. Sutaa… **sutaato!** START! I need a *to*. … I am going to steal it from the toilet."
Envelope: "There is nothing on it. … Blank. Like those slips. *It smells of oranges.* **Oh!**" … "Te. … Re. … … Za."
Wrong turns: she serves by number only (toasts to the children); she puts 火 into the word frame (panic, funny, and it tells her what 売 does); she looks for a second スタート button; she tries the big flames (brown edge, ダメ！).

### 6.8 Hints
| | Look | Think | Show |
|---|---|---|---|
| arch | the fox by the three lamps | the torn poster (cabin or fuse box) blows past: a fir, クリス… | マ rolls to your feet |
| orders | the fox under a row that is still open | one child holds up three fingers sideways; 三 on the board glows | Moka's shelf glows at the right cups |
| words | the fox (from afar) looks at the seller's mouth | his breath stands still in the air as 言 for 2 s | the stone 言 slides to the frame |
| star | the fox looks at the dark socket | in the fox's breath a small picture of the first panel: ス タ ー ト | the ト of トイレ falls off |
| Noel | Chika says ノエル？ near the tree | the tag and the string under the branch swing in the same rhythm | Noel turns round by itself |
| the mark | Chika taps her own badge | 口 blinks in your fan | 口 floats up |
| envelope | `hint.orange` | the ラッキー slip comes out of your pocket and lies beside the envelope: the same paper | Noel looks up at you and holds its flame a little higher |

In M6 to M8 the fox is no help. It has its back to you. Chika and Noel do it.

### 6.9 New mechanic and its twist
**Hold paper over a warmth and see what it has been hiding.** Taught by the word stall with other people's papers. **Twist:** the paper you have carried since the first minute of the game.

### 6.10 Secrets
- After the lighting the arch is a toy: inside クリスマス hide **クリ** (chestnuts: a roaster starts to smoke), **リス** (a squirrel) and **クマ** (a bear in a red hat). Switch lamps off to find them.
- The snowman's order; hot drinks make him smaller, lollies bigger.
- Santa (サンタ): click the moon when the shadow crosses it.
- A cat tries to sit on the fox. All evening.

**Accept when:** works for アナタ, a 2-beat name (エマ), an 8-beat one, one with ティ, ヴェ, ッ, one with ー (upright on the envelope, lying in the sky) and one with ・ · every letter of the name finds its lamp · the reveal needs no sound, no text, no English · mouse, touch and keyboard can all warm the paper · with "less motion" the lanterns fade in instead of flying · a player who tries the envelope on Noel at once is not made to try the big flames first.

---

## 7. III-4 without III-1 to III-3: the spine build

III-4 comes right after II-3 on the spine, so she arrives without a single katakana. An opening at the arch, one more string and a few introductions make it complete: about 19 minutes. Save at M0.

### 7.1 The opening at the arch (3½ minutes; skipped when `cabinDone` is set)
Part A of III-1 without the cable car: same person, same panel, same rule, same wow. Panel, `need`, 光, the round and the night are built once and used again in the cabin.

**The picture:** white nothing, a dark arch, and a conductor who has gone out.
| Thing | Where | What |
|---|---|---|
| Chika | at the right post, beside the box | grey, no flame, snow on a cap too big for her |
| fuse box | on the right post | the panel of §3.4: sticker **ドア** over two stone buttons · **ライト** · rope **ベル** · **スタート** · **ストップ**. On its side a torn poster: a fir with lights, クリス… |
| merry-go-round | left of the way in | wooden animals under snow, one of them a rabbit, and one little coach, **its door hanging open** (a door, not a gate: a gate would be ゲート); like the old one on Letná in Prague. Round the rim of its roof 4 to 6 enamel advertisements, `marketSet(name)` + trade mark. **It is the dynamo of the arch:** nobody has wound it up, so nothing here has current |
| signpost | left post | the three rows of §3.1: 川 かわ カワ · 月 つき ツキ · 山 やま ヤマ |

`need = foxRiding ? ストップ : doorOpen ? ドア : !lamp ? ライト : !wound ? スタート : none` (`wound` is set by the first スタート and stays). Every 7 s Chika points at the *thing* she needs (the door of the coach, the white all around, the merry-go-round, the fox) and names it.
| State | Trigger → what happens | Next |
|---|---|---|
| **O0 dark** | as A0: `act3.open`, **火 on Chika → 光**, the same answers to 木 山 口 水 | O1 |
| **O1 round** | as A1: チカ、ヨシ！ … テガミ、ヨシ！ … アナタ… ヨシ！ and the badge with empty sockets | O2 |
| **O2 door** | she points at the door of the coach: open, full of snow. ドア！ She presses the middle of the sticker. Nothing. **The fox jumps up on the box and its paw lands on ベル**: ding, two letters light, ベル！ (`acc.3`). Needs 閉 → clack, the snow slides off the animals. ドア、ヨシ！ | O3 |
| **O3 light** | needs ライト → **the night**, the wow of §3.5. Then, very proud, she names what has come back, glove out: **カワ… ツキ… ヤマ…** A thread of silver far below, the moon, the black mountain. The three rows of the signpost light with her: six letters, confirmed for everybody | O4 |
| **O4 go** | needs スタート → the merry-go-round groans, shakes off its snow, turns. With the first round the letters of the arch flicker on: ク リ ス ▢ ス. The advertisements pass like signs from a train: トマト… ブーツ… スキー… (hover or tap one: everything holds its breath until she has read it) | O5 |
| **O5 the fox** | has got on. It sits on the rabbit. First round: chin up. Second: less so. Third: both ears flat. ストップ！ No hurry, it goes round until she presses. ストップ → a long sigh, everything tilts. The fox gets off, walks in a beautiful curve and sits down in a heap of snow. The arch keeps its light, it is wound up now | M1 |

Other presses: 開 swings the door open again (while it turns: ダメ！) · ライト with the door open: a flash in your face, she hides behind her gloves, ライト？！ · スタート with the door open: a jerk, she stamps her foot, ドア！ · スタート in the white: ライト！ · ストップ while it stands: brake hiss, she nods politely · ベル always: ding, and a very old voice far down in the valley answers "hai!". From O5 on everything stays a toy. Hints: §3.8, rows A0 and A2 to A7.

**What she has now:** the same 25 letters as after the cabin; スタート as the first word she ever drove with; every stall word seen once. **What she feels:** everybody has a name, only she has not.

### 7.2 The stalls get their own set
In the full build the signs of `marketSet(name)` are known from the street. Here M2 has a third string: 4 to 6 signs lie in the snow; hang them on the stalls; Chika's walk judges the set as a whole (same component as III-2). Evidence with the letters of the opening only: at least two signs can be read completely, one solution, and she has seen the words go round on the merry-go-round. The three strings count 一つ, また 一つ, また 一つ.

### 7.3 People introduce themselves here
Taro (Chika calls him, collar タロ), Noel, the word-seller. **Moka**: his last cup and the envelope he falls asleep over (T1b) happen at his stall before the orders. No Karel: his place at the balustrade is dark mountains, his present and lines are left out. The couple, the turtle and the hut do not need their history to be funny.

### 7.4 When III-1, III-2 and III-3 land
Three flags, set when she leaves those scenes. `cabinDone` → no opening, straight to M0. `streetDone` → the stalls hang and are lit on arrival, T1b is not repeated, the turtle appears. `robotDone` → Karel plants the tree. A save from the spine build stays valid; new places lie *behind* her and are offered as an optional walk back down (Beru's bell rings from below).

**Letter words with their home here:** コーヒー, ノム (Moka) · 読む, 言 (the word stall) · メリークリスマス · and 小, 中, 一つ, また again.
**Evidence, spine.** Arch: ス ト ラ マ known, ク リ said. Orders: スープ トースト アイス readable; コーヒー ココア ケーキ by Moka's voice, the long marks and the cups in front of him. Words: no kana needed; ラッキー readable. Star: the first word she drove with. Garland: ク リ ス マ from the arch, メ is the only new one, "○rii kurisumasu". Presents: チカ テガミ known, タロ called, ノエル matched by its tag. Name: every letter hangs in the square.

---

## 8. Ledgers

### 8.1 Puzzles
"Kanji" = would not exist without kanji (GATE B6).
| # | Scene | Puzzle | Clues put together | Kanji | The funny wrong answer |
|---|---|---|---|---|---|
| 1 | III-1 | wake the conductor | lamp without fire + 火 + a person | **yes** 光 | 木: she snores louder |
| 2 | | close the door | ドア！ + 開 is already open | **yes** 閉 | snow on the fox |
| 3 | | drive the car | voice + pointing + buttons | | the jerking car |
| 4 | | hot soup | スープ + 火 on the lever | **yes** 火 水 | frozen soup, heap + 1 |
| 5 | III-2 | lower street, set of 4 | letters + parcels + windows | | the pianist drinks his piano |
| 6 | | upper street, set of 4 to 6 | letters + trade mark + pictures | | same |
| 7 | | open the gate | ス▢イド + a loose ラ | | the turtle |
| 8 | | the closed shop and the hut | トイレ！ + イ inside 休 | **yes** 休 木 | the hut growls |
| 9 | III-3 | make it bark | sound + 口 | **yes** | puppy eye |
| 10 | | clear the heap | rolling + 手 | **yes** | arm sprays snow at you |
| 11 | | light the shed | sparkle + 目 | **yes** 目 | toothpaste smile |
| 12 | | raise the lift | turning + 手 + handle | **yes** | dizzy eye |
| 13 | | find the heart | コート, ノート, so ハート | | the walking coat |
| 14 | | start the heart | doubling + whose beat? | | a heart that barks |
| 15 | | let it see | 目 over 儿 | **yes** 見 | big brother 兄 |
| 16 | III-4 | the arch | クリス▢ス + snow, fir, lights | | "kurisurasu?" |
| 17 | | who ordered what | words + 大 中 小 + 一 二 三 + people | **yes** | children on coffee |
| 18 | | words for sale | 売 on every stall + breath like 言 | **yes** 読 | he sells matches |
| 19 | | star → start | スター + the first word she drove with | | dark in the toilet |
| 20 | | a present for nobody | tag ノエルへ + a lamp nobody looked at | | Taro runs off with it |
| 21 | | the mark | all badges + 夕 + 口 | **yes** 名 | the badge shakes its head |
| 22 | | the envelope | blank slips + oranges + the smallest flame | | burnt edge, ダメ！ |

12 of 22.

### 8.2 Signs she must solve
| Sign | First seen | Second situation, before it is confirmed | Confirmed by | Comes back |
|---|---|---|---|---|
| ドア ライト スタート ストップ ベル | console, 5 labels | Chika points at the thing and says it | pressing | car 2; スタート is the key of III-4; ベル is Beru |
| スープ トースト アイス | machine | Beru's ス…, the heap; letters from the panel | the thing comes out | order board III-4 |
| カメラ ピアノ コーヒー ホテル | parcels on the sled | loose signs, windows | set | カメ; コーヒー on the board; lamps of the name |
| `marketSet` (4 to 6) | advertisements in the cabin (spine: on the merry-go-round) | signs in the street (spine: on the square) | set | stalls, ト from トマト, lamps of the name |
| スライド トイレ | their dark signs | rails / the hopping man | the thing works | トイレ in III-4 |
| ロボット カレル | Chika's whisper / his badge | stencil / he spells it himself | R5 | presents |
| ハート (ノート コート) | drawers | the hollow on the board | opening | 心 in Act IV |
| クリスマス | torn poster in the cabin (spine: on the fuse box) | arch, Chika's クリス… | arch | garland, last line of the letter |
| ノエル | present's tag | the lamp's own tag | delivery | warms the envelope |
| 光 | worn mark over the cabin window | the dark lantern person | joining | 見 兄 |
| 閉 | under the sticker | next to 開 from I-5 | the door | notebook button |
| 目 | the plan | the board | キラキラ | 見 |
| 心 | the board | the torn plan, two hearts in the notebook | the heart fits | the seed of IV-4 |
| 大 中 小 | the giant cup, Moka's window (III-2) | shelf and order board | serving | the steles, 大きい 小さい and 中 in the letter |
| 売 | every stall | the frame, "for sale" gags | 読 | |
| 言 | the seller's breath | the stone | 読 | 言葉, 言います |
| 名 | badges of Chika, Beru, Moka, Taro, Karel, Noel | the broken mark on her own | joining | her name |

Exceptions (one situation only): 見 and 読 are results of a joining, not questions.
New signs per set: never more than 6. Unknown signs open at the same time: at most 8.
**Shape clues** (judge separately in the blindfold build): イ in 休, 光, 名 = 夕 + 口, 言 as breath, sideways fingers as 一 二 三.

---

## 9. Difficulty curve
1 = you cannot miss it · 5 = you put it down, make tea, and come back smiling.
```
 5
 4                          ■8                   ■14      ■17
 3            ■4       ■5  ■7          ■10 ■12 ■13        ■18 ■19  ■20    ■22
 2    ■1 ■2            ■6         ■9   ■11       ■15  ■16            ■21
 1       ■3
      III-1            III-2           III-3            III-4            the name: 0
```
Each scene goes up to one real thought and then pays out for a minute or more. The hardest thought of the act is 休 (8). The last thing in the act has no difficulty at all.

---

## 10. Systems, props, people

Size: S under 2 hours, M half a day, L a day of an agent. **Spine** = needed for §7. Names are proposals; the puzzle-systems lead decides.

| System | Spine | Size | Notes |
|---|---|---|---|
| `LampSign` + `SayIt` | yes | M | one instanced batch for all letters of a scene (≤ 160): glyph, brightness, colour per instance. The same letters fly as leaves and rise as lanterns. Ink-atlas glyphs, through `shownText()` for the blindfold build |
| words on a paper face | yes | S | the same batch, on heads |
| `marketSet`, `homeSign` | yes | S | `marketSet` exists (`src/lang/market.ts`), one change asked for (§11.1); `homeSign` is ten lines (§2) |
| hook set with Chika as judge | yes | M | the rules are in `src/game/sets.ts`; new is only who judges and how it looks |
| paper windows and shadow puppets | windows yes, puppets no | M | one atlas of about 45 silhouettes; puppet = 5 quads, 8 verb loops |
| `Chika.call` | yes | S | point, light face and sign |
| leaf on a person / plate (光 休 仙 兄 見) | yes | S | uses `fuse()`; 6 reactions |
| console | yes | S | one `need` function |
| tray and orders | yes | M | 12 things, 4 rows, 7 reactions |
| warm paper | yes | M | small heat map (32 × 64 is enough) driving a scorch threshold with the glyph's mask. Used twice |
| tree lighting | yes | M | 400 instanced bulbs, one uniform runs up the spiral; no per-bulb JavaScript |
| name in the sky, player's own flood | yes | S | one spline per lamp; the courier's reveal channel in the giver's colours |
| hand fan (leaves, lamps, sounds, parcels) | yes | shared | Act I system |
| vending machine | no | S | 3 buttons × lever |
| sound-shapes and robot board | no | M | tokens in two hands, three looping channels |

**With the blocks that exist** (docs/SYSTEMS.md):
| In this act | Call |
|---|---|
| a street or a row of stalls; Chika judges when she touches the switch (or, on the spine, by herself when the last sign hangs) | `g.set({ judge: 'hand', voice: false, only: […the signs of this set], right, wrong })`, then `await set.test()`. Her walk is `right`, the flicker and アレ？ is `wrong` |
| 火 and the others on the dark conductor | `g.ring({ id: 'chika', at: her head, drawn: false, fixed: ['人'], layout: 'tb', wants: ['火'], makes: { 光, 兄 }, signs: { 木, 山, 水 } })`; 休 and 仙 are real, too, but side by side: play them from `signs` |
| ▢売 | `g.ring({ fixed: ['売'], layout: 'lr', wants: ['言'], only: ['木', '水', '火', '言'], makes: { 読 }, signs: { 木, 水, 火 } })` |
| her badge | `g.ring({ fixed: ['夕'], layout: 'tb', wants: ['口'], makes: { 名 } })` |
| the robot's forehead | `g.ring({ fixed: ['人'], layout: 'tb', keep: true, wants: ['目'], makes: { 見, 光, 兄 } })` |
| cups, slips, boxes, sounds, the heart, lamps in her hand | `g.take(…)`; the person or the socket that gets them is a `g.receiver({ take })` that returns `false` when it comes back to her |
| lantern faces, Karel's stove door | `g.speaker({ folk: 'lantern' })`, `'robot'`, with the ids of `src/lang/lines.ts` |
| station signs, advertisements, order board | `g.sign`, every one with its own id: two ids are two situations |
| the postcard view | `g.look` with shot `main` |
| levers, gate, Noel, envelope | `g.hint({ id, open, look, think, show })` with the texts of the hint tables; in M6 to M8 the fox is in `sulk` and Chika and Noel give the hints |

**New for this act:** `LampSign` (a sign whose letters come out and go back, read again after every change), two sounds that click together in the hand, the tray, warm paper, the tree.

| Props | Spine | Reuse |
|---|---|---|
| panel · sign with three rows | yes | on the arch's fuse box and in the cabin · at both stations and on the arch |
| merry-go-round with advertisements on its rim | yes | stays on the square as a toy |
| cable car | no | used twice |
| Moka's stall, word stall, 6 small stalls (one model, six roofs), tables | yes | small stalls = shop fronts of III-2 without the house |
| fir with bulbs, garland, star | yes | same fir in III-2 |
| arch, switch box, plate, brazier, hut, presents, summit stairs | yes | hut in III-2 |
| street houses: one kit, 9 fronts, thick snow roofs | no | the town below the square is the same kit, far away |
| vending machine, ice, heap · robot's yard, shed, lift, drawers | no | |

| People (shapes: STORY §2) | Spine | Build |
|---|---|---|
| **Chika** | yes | one lantern rig for everybody: head shape, size, hat and colour change |
| **Noel**, **Moka**, word-seller (long scroll beard), couple, enormous man (balloon), 3 children, the 2 lamp children | yes | same rig. Keepers behind counters are half figures baked into the stall, swaying in the shader: no draw call each |
| snowman · **Taro** | yes | one mesh · small rig on wheels |
| **Beru**, gatekeeper, man in a nightcap | no | lantern rig |
| **Karel** | no | own rig: head, jaw, eye, long arm, short arm, torso, legs. On the market only the upper half. Every cell of the table in 5.4 is one short loop on one or two joints |
| turtle, photographer | no | the turtle can come from the Echo Pool's paper animals (かめ) |

**Acts that exist already** (CHARS.md): fox `sulk` (M6: its back to you, one ear listening), `sleep` (in the envelope), `sit`, `point`, `push` and `paw` (hints), `shake`; `her.nose = 1` when it looks out of her bag. Courier `carry` (heart, boxes), `give` (presents), `holdOut` (the envelope), `mitten`, `delight`; her own colour at the end is the channel `dress`, afterwards `wearing('back')`.

Draw calls in III-4: at most 14 separate figures on the square (28 with shadows); everybody else is baked. Stay under 80.

**What to cut first, scene by scene, without hurting the design**
III-1: car 2's console → automatic ride; Chika's leaf reactions except 木 and 水. III-2: shadow-puppet theatre after solving; G5/G6 as carts; the post box; secrets. III-3: the coat; teapot and snowman in R4. III-4: the snowman; the hiding animals; Santa; the photograph.
**Never cut:** アナタ… ヨシ！ and the blank badge · Moka's last cup · the word stall's demonstration and the two lamp children · Noel · the warming by hand · the colour in the player · {NAME}、ヨシ！

---

## 11. Japanese needed (for the language lead)

1. `marketSet(name, build)`: thank you, it passes every rule of §2 on all names. **One change, please: take トイレ out of `MARKET_FIXED`** (both builds). On the spine it is the only sign with a レ, so 87 of 924 names (テレザ, レンカ, アレナ, ヘレナ …) would get their レ from the toilet, at the most beautiful moment of the act. Tested without it: シュトーレン steps in, everything stays unique; only Violet then has two solutions on the spine.
2. `SIGN_WORDS` has all of ours. Two more would be nice as answers: トラレ (growls like a トラ) and トマト→トマ (the keeper scratches his head).
3. Sound words, single and double: ワンッ ワンワン · ゴロッ ゴロゴロ · グルッ グルグル · キラッ キラキラ · ドキッ ドキドキ · ガタガタ · ピカピカ · シーン · シンシン.
4. Order board, four rows as in 6.4 (thin spaces, particle on the word before it). Please check スープ 大 一つと as board style.
5. Station sign 川 かわ カワ · 月 つき ツキ · 山 やま ヤマ; Chika calls the stops on the ride: カワ… ツキ… ヤマ…. Stamp 月 ツキ + date.
6. Plate 一つ、また 一つ. Banner メリークリスマス. Moka: コーーー… ヒー。 · サムイ？ コーヒー、ノム？ and コーヒー written downwards.
7. Chika: {thing}、ヨシ！ (also チカ、ヨシ！ at herself) · アレ？ · ダメ！ · テガミ？ · アナタハ？ · ナマエ！ · イッテラッシャイ！ Beru: ゼロ。 ワン！ ハイ！ Karel: ロボット デス。 カレル！ アナタハ？ Others: ドウゾ！ トイレ！ ワッ！ Romaji of ハ as a particle is "wa" here too.
8. Tags {name}へ for チカ タロ カレル テガミ ノエル; heard "chika e".
9. `LAMP_IN_KANJI`: イ in 休 (truth: イ is the left side of 伊, the same 亻 as in 休; history).
10. Not used by this act: ブレーキ, 日 + 生 = 星, and the sockets 耳 and 足. If 足 is needed later, the plan in III-3 can carry it.

## 12. Sound (for the composer)
- **One note per kana**, everywhere in the act. The notes are the lantern ladder of `cues.ts`: A4 B4 C♯5 E5 F♯5 A5 B5 C♯6, in semitones from A4: 0 2 4 7 9 12 14 16.
  Step = (place of the vowel in a i u e o, 0 to 4) + (place of the row in – k s t n h m y r w, 0 to 9), modulo 8. Raindrops and bubbles change nothing (ザ = サ). A beat like ティ takes its row from the big sign and its vowel from the small one. ン = step 0, ー holds the note, ッ is a rest. If two neighbours in a word fall on the same step, the second goes one up.
  | アナタ | テレザ | レンカ | スタート | メリー クリスマス |
  |---|---|---|---|---|
  | A F♯ E | B E C♯ | E A B | F♯ E – C♯ | B C♯ – · E B F♯ B F♯ |

  Pressing, hovering, lighting and warming all use it: `sfx('ding', { pitch })` will do. So the garland is a melody, and **so is her name**: note by note at the envelope, by a music box when her badge lights, once more when the lanterns arrive in the sky. (Composers really did carve tunes out of the vowels of a name; Josquin did it for a duke.) Only テガミ keeps the three notes of STORY §7 (`cue('tegami')`).
- Scenes: `cablecar` (white hiss → wide night), `shops` (each named shop adds its instrument: `layers`), `robot` (**nothing at all** until ドキドキ, then the heart is the drum), `market` (warm, small, then huge, then one held note).
- Cues: `word` for every named shop in Chika's row, `solved` for a set, `treelight` at second 20 of the lighting (6.5), `name` when all lanterns hang in the sky (6.6, 8). `hush(0)`: the white before the night, R0 to R3, seconds 1 to 19 of the lighting, all of the envelope.
- Loops: neon hum, snow hush, brazier, generator. Effects: lamp screw / unscrew / buzz, relay, car bump, peel, ice crack, counter click, stamp, tray, paper scorch, whistle, wooden letters falling into snow.
- Everything is clear without sound. R3 and the envelope are *silent on purpose*.

## 13. Facts used, checked
- Pointing and calling is real. Crews point with white-gloved hands and say the state of a thing ("ATS good, radio good"); in tests the error rate fell to one sixth. Calling is in crew manuals since the 1910s, pointing since the late 1920s ([nippon.com](https://www.nippon.com/en/japan-topics/g02575/pointing-and-calling-japan%E2%80%99s-railway-safety-technique.html)).
- Letters written in mandarin juice that appear with heat (*aburidashi*): Japan Post itself suggests such cards, with an iron ([PDF](https://www.pfc.post.japanpost.jp/web/doc/2013_12_01.pdf)). We hold ours over a lamp because it is a fairy tale; the game shows that a big flame burns the paper.
- ドキッ once, ドキドキ again and again: the standard description of doubled sound words ([grammar note](https://elon.io/grammar/japanese/adverbs/onomatopoeia-giongo-gitaigo)). しーん for silence is an everyday word ([Wikipedia](https://en.wikipedia.org/wiki/Gitaigo)).
- イ is the left half of 伊: `src/lang/kana.ts`. 光, 見, 兄, 名, 読, 売, 言: truth labels in `src/lang/kanji.ts`; 読, 売 and 言 are *playful*.
- *Robot*: Karel Čapek's play R.U.R., 1920; the word was his brother Josef's (`loanwords.ts`).
- From memory, please confirm: カメラ−ラ, パンダ−ダ and スキ/キス are common Japanese word jokes; Japanese stations have ink stamps for visitors' notebooks; railway people tap wheels with a long hammer and listen; trains call out their stops; the old merry-go-round on Letná has horses and little cars.

## 14. Risks
1. **III-4 carries too much.** It is the emotional peak, the market, two joinings and, on the spine, the opening on top. If it feels long in the first playtest, turn the arch into a cutscene and drop row 1's cake, not the envelope.
2. The name lives or dies by two seconds of drawing: brown ink coming out of paper. Prototype *that* first, with テレザ and アナタ, before anything else of the act.
3. イ inside 休 is the hardest idea. If blind players do not get it by the second hint, let the イ hang visibly crooked, in the same brass as the lamps, from the start.
4. Karel's twelve loops are cheap one by one and expensive together. Start with the four that solve something.
