# AUDIO — music and sound of KOTONOHA

Owner: composer and sound designer. Code: `src/audio/`. Everything is synthesised by our own code: no samples, no voice.

**The API is stable and real: use it.** Names live in `src/audio/names.ts`, each with a comment; a wrong name is a type error.

```ts
import { audio } from '../audio/index.ts';
audio.init(savedVolumes);              // once at start-up; sound begins with the player's first click, tap or key
audio.scene('grove', { layers: 0, of: 5 });  // music of a place; the old one fades out. scene(null) = no music
audio.layers(2, 5);                    // 2 of 5 words are back: that share of the instruments plays. 0 = wind and one lonely line
audio.mood('night');                   // see the table below
audio.mix({ winter: 1, spring: 0.25 }); // the same with a loudness 0..1 for each (garden of the four seasons)
audio.folk(3);                         // Act I: three of the eight stone people have their word back; each brings one note of the stone tune
audio.cue('word');                     // a piece in the key of the place; the theme steps back or stops for it. CUES says what happens at which second
audio.cue('reply', { by: 'river', delay: 1 }); // the same with somebody else's players (here: whoever answers her letter), asked for a second early so that it cannot come late. cue(null): the piece that is playing fades away in a third of a second
audio.yes(2, 3, { pan });              // a leaf has found its place, the second of three: tok, and two notes, one step higher with every right leaf of the place, whichever puzzle it belongs to; the last one stays open and leads into the finale. A single leaf: audio.yes(). See "The language of yes and no"
audio.sfx('no', { pan });              // it has not: a wobble, a shrug, and the leaf is back in the hand
audio.beat('か', gain, pan, delay);     // the note of one kana, for the whole game the same one. A word is a small tune, te-ga-mi is D A B
audio.tune('アナタへ', 'all');           // a word or a name as music: 'box' = music box, 'all' = everybody, about 0.6 s per sound
audio.read(i);                         // word i (0..68) of the letter. The letter is one melody, one note per word, at her speed. 'dai' 'suki' 'from' 'over' are extra; read(i, who, gain): the third number for a note that only hangs in the air (prologue: 0.4)
audio.star(false); audio.star();       // the prologue: everything holds its breath for 0.9 s, and out of the silence comes the star, the chord of her first click
audio.sfx('step', { on: 'snow', pan }); // one sound; pan = -1..1 across the screen, pitch in semitones, gain 0..1, delay in s, take = a certain variant
audio.sfx('say', { who: 'river' });    // little voices without words
audio.sfx('bell', { far: 0.7, pan: -1, to: 1 }); // far = 0 beside her … 1 at the horizon (duller, softer, more room); to = it moves from pan to there
audio.touch('wood', pan);              // a thing she clicks. The game does it for every ctx.interact(); say `touch: 'metal'` in the definition if the name does not tell, `touch: false` for silence
audio.sfx('answer', { why: 'dark', pan }); // a click on something that has nothing to give just now: 'asleep' 'dark' 'full' (her hands) 'later' 'no'. Four of each, never the same twice in a row
audio.loop('river', 0.8);              // stays on until set to 0 (or until the place ends). It brings its animals along: see "Who lives around her"
audio.brush(speed, pan);               // every frame while the brush is on the paper, speed 0..1; brush(0) lifts it
audio.intensity(0.3);                  // 0 calm (writing, reading) … 0.5 normal … 1 excited
audio.hush(0, 0.4);                    // "the wind stops": music and loops go silent in 0.4 s, effects stay. hush(1) brings them back; hush(0.4, 2, 1) turns only the music down. First number = loudness 0..1, never more; fx.hush(2) = silence for two seconds
audio.flames(mask, now);               // the fourteen hiding lights: bit 0 = the first; those that burn play one note each (together the first two lines of the letter), `now` = the one just lit, a little louder. At most 5 s
audio.hurry(3);                        // a click hurries a film on (3 = three times as fast), hurry(1) = it is over: delays shrink with it, a long piece that belongs to it fades out when it ends. From 10 on the film is skipped: nobody makes a sound, and only a cue that was asked for in its last two seconds still comes
audio.writing(true); audio.stroke(i, last, pan); // while she writes (ink/app.ts does it): orchestra and wind step back, every stroke lands as one note of the chord of the act, after the last one the hand strums the whole chord
audio.cut('fill');                     // an effect that is still sounding stops ('cork' does that to 'fill' by itself)
audio.hold(true);                      // the music stops in the middle of a bar; hold(false): it goes on from exactly there (somebody hides, and the tune hides with him). Everything else sounds on
audio.alone();                         // nobody but her: no bird, no ember, no branch that lets go of its snow, until the next scene(name). For a moment in which one small sound has to be heard (the knock at the very end)
audio.deaf = true;                       // nothing new is heard at all, not even a step or a button (III-3, between two heartbeats). Take it back: ctx.own({ dispose: () => { audio.deaf = false; } })
audio.learn('アナタ', 'all');            // make a tune ahead of time, a few seconds before tune()
audio.over('title');                   // a guest: this music instead of the music of the place, over(null) lets the place come back. cue('act') does it by itself between the acts
audio.settings({ music: 0.6 });        // read and change volumes; the game saves them
```

No call ever throws or needs a check first; without sound they do nothing. Hidden tab: the audio clock is stopped, nothing is computed.

**What to rely on** (since the evening of the 23rd, when everything was measured in play for the first time):
- `gain: 1` is a sound that lies a little behind the music. Steps, tags and paper are soft by themselves; don't make them softer still, and don't use more than 1.
- The same sound again and again moves into the background by itself (−2 dB when it comes every two seconds, −10 when it comes twice a second, −20 after minutes). The same sound at changing `pitch` is a tune and stays.
- A sound that is used for the first time has to be made first. The list `src/audio/needs.ts` says what each place uses, and the engine makes one take of each while the place is built. After adding sounds: `node tools/audio-hear.mjs a2s2 && node tools/audio-needs.mjs`. A word that is sung by everybody (`tune(…, 'all')`): `audio.learn(word, 'all')` some seconds before.
- `scene()`, `layers()` and `mood()` said in the same breath belong together; a mood named in `start()` is kept.
- One reward at a time, the engine sees to it: a small cue that is asked for while a greater one has only just begun is not played (`found` `fox` < `word` `tegami` `secret` < `colour` `solved` < the great moments; a great one is "just beginning" for 70 % of the time for which the music steps back). A `word` still counts as a word. After two signs have joined (`sfx 'fuse'`) the reward waits until the wood has closed. So ask for what happens, not for what might be too much.
- `ink.fuse()` plays `sfx 'fuse'` itself, so that the wood closes exactly when the parts touch. Don't play it beside it.
- `hush(0)` silences the loops, too: a cricket in a silence is an effect (`sfx 'cricket'`), not a loop.
- `pebbles` is a hundred stones that race over the sand and write a sign, 5 s. One stone that hops is `pebble`, a handful that trickles down is `gravel`.
- `knock` is somebody at a door, three knuckles in 0.4 s: call it once. One stroke of wood on wood (a hammer, a lid, a door that falls shut) is `rap`.

| place (`scene`) | moods | layers |
|---|---|---|
| `title` `prologue` | | prologue: play it with everything, then `cue('wind')` when the star goes out: lamps 0 s, page 2.0, storm 4.0, white 7.2. Whoever has clicked her way up to the storm gets `cue('wave')` with it: the storm itself is never hurried. The letter before it: see "The first minute" |
| `trailhead` `grove` `terraces` `gate` | | words, plus `folk(n)` |
| `shrine` | `day` (flute) · `night` (koto) · `both` (the two are one tune) | words, plus `folk(n)` |
| `ferry` `pools` `theatre` `garden` | | words |
| `finale` | `loud` (fireworks) · `quiet` (two neighbours and the moon) | |
| `cablecar` `shops` `market` | | words; in `shops` each named shop brings its instrument |
| `robot` | | 0 = no sound at all, on purpose. 1 = the heart starts and is the drum |
| `seasons` | `spring` `summer` `autumn` `winter`, several with `+`; second argument = the quarter she stands in, e.g. `mood('winter+spring', 'spring')` | 1 or more |
| `steles` | | words |
| `elders` | `apart` · `nearer` · `together` (or let `layers` 1-2, 3-5, 6-7 do it): three tunes that ignore each other, then fit | links |
| `tree` | | before the reveal |
| `letter` | | the full theme, "at last", when the fox is back: everybody comes in on the turn (31 s: the flight over the world, the last note when the fox lies down), then te-ga-mi three times, then the whole tune for all the names of the credits. `mood('guest')`: somebody comes down the mountain and whistles it along, nearer and nearer. While she reads there is no scene music, only `read(i)` |
| `home` (`credits`) | | the quiet room, with `loop('clock')` (one koto, not used at the moment) |
| `nighttrain` | `wait` (default: steam, and the engine hums the leading note) · `ride` (wheels) · `ring` (after `cue('endless')`: the tune as a round of three voices whose last note leads into its first) | cars, `layers(n, 9)`: every car brings a player |
| `lostfound` | `waltz` (default) · `cold` (the drawers tick, single notes) · `empty` (ticking and one note) · what the cat is: `flat` brushes, `long` one long note, `wings` plucked, `cup` glass | errands, `layers(n, 7)`: one more player with every errand that is done |
| `weather` | (`cue('lampline')`: the lamps run up the mountain, 9 s, and land on the first note of `cablecar`) `storm` (default) · `clear` (the same drops in A, the key of Act III) | dolls, `layers(n, 8)` |
| `teahouse` | `now` (default, ます: the tune) · `done` (ました: only its end) · `held` (ません: one note) · `both` (ましょう: two voices). They change at the next bar | words |
| `title` `act1` … `act4` | | guests: the letter's tune on the cover and between the acts, one line longer each time |
| `band` | | everybody plays the letter and the three tunes together; free to use |

Missing a sound? Write to `/home/claude/mail/audio.md`. Files to listen to: `nice -n 19 node tools/audio-render.mjs --only ferry,word`, one process at a time, it is heavy work.

---

## A new place: good sound in ten lines

1. **A tune first.** Copy the theme that is nearest (`src/audio/themes/stone.ts`, `river.ts`, `lantern.ts`, `summit.ts`), keep its chords, patterns and players, and write a new `mel` of eight bars. The first four bars are what she will hum: at most ten notes, one leap, one rest, the third bar like the first. Give the section a name and say so: `tune: ['A1', 'mel']`.
2. **Enter it** in `themes/index.ts` (`myplace: own(theme, tune, turn, front)`), in `SCENES` (names.ts), with `act: 'river'` in the theme (whose players give its cues), and in the row of the place in `src/game/climb.ts`: then the game starts it by itself. `front` = dB the tune stands before the band, 2 to 4.
3. **Nothing in `start()`:** the game calls `scene()` and `layers()` with the words of the place. Only a place that counts something else says `audio.layers(n, of)` itself (I-D, II-E, III-C, IV-D). **A place in which no word is ever named has to do it, or its orchestra stays at nobody** (III-C did, until 29 December: the lonely line at -28 LUFS from the first step to the last, between neighbours at -20 and -17). That is all for the music: the white world tries to remember your tune by itself, every word lets more people play, and the orchestra begins again with the tune.
4. **When a word comes back:** `audio.yes(n, of)` is the answer to the leaf (the core does it), and the reward follows: `audio.cue('word')` plays a little more of your tune each time. The flood of colour: `audio.cue('colour')` with `audio.sfx('flood')`. All done: `audio.cue('solved')`. One of them at a time, two seconds apart.
5. **The air:** two or three `audio.loop(name, 0.2 … 0.6)`: river, waterfall, rain, wind, snow, fire, birds, insects, crickets, cicadas, frogs, crowd. Animals, drops and people come with them, left and right, near and far. Wind and snow in the white world, the rest with the colour.
6. **Touching** needs nothing. If a thing sounds wrong, `touch: 'wood'` in its `ctx.interact({ … })`.
7. **Effects:** `audio.sfx(name, { pan, gain, pitch, far })`; pan from where it stands on the screen, `gain` 0.4 to 1, `far` for what is behind the houses. A row of notes = the same sound with another `pitch`.
8. **One silence:** `audio.hush(0, 0.4)` right before the great moment and `audio.hush(1, 1)` after it. More than one or two in a place, and none of them counts.
9. **Hear it without ears:** `nice -n 15 node tools/audio-hear.mjs myplace`, look at `/tmp/hear/myplace.png`: the blue line in or below the green band, peak under −1 dB, `LOST` empty, `gaps 0`. Then `node tools/audio-needs.mjs` (what must be ready in time) and `node tools/audio-score.mjs` (the score below).
10. **Test:** `node --test test/audio.test.mjs`. It counts the beats of every bar, makes sure that somebody always has the tune, and looks for carols that nobody wanted to quote. Questions, wishes, a tune you would rather not write yourself: `/home/claude/mail/audio.md`.

## The language of yes and no

Every leaf she hangs is answered at once, everywhere, several hundred times in the game (stage 6). `src/audio/yesno.ts`; the core calls all of it for tags, rings and hollows, a scene only where it answers by itself.

| call | what one hears | how loud (LUFS, 0.4 s) |
|---|---|---|
| `sfx('take', { pan })` · `sfx('caught')` | the stalk lets go, and air · it lies in the hand: called when it is there | −31.5 · −36 |
| `sfx('lift')` · `sfx('near')` | she takes one out of the hand · it snaps into the empty place as a preview: once, when it snaps in, a small knock on the very note with which the yes would begin, an octave higher | −34 · −33.5 |
| `yes(n, of, { pan })` | a go stone on a board of kaya wood (`lock`, six of them), then two notes of a string plucked with the finger, a third or a fourth upwards, with the light of the act on top: ringing stone, jar of water, music box, celesta. **One stair for the whole place:** every right leaf begins one step higher on the ladder of the act than the one before it, eight steps, then to and fro on the two highest. `n` and `of` only say which one closes a puzzle: that is three notes over the dominant and does not come to rest, the finale walks in, and the next puzzle begins two steps lower than this one ended. A place that is opened again begins as high as it has words, at most on step 4 | −24, the last one −22.5 |
| `yes()` | a leaf that has a puzzle to itself: the next step of the same stair | |
| `sfx('no', { pan })` | four small jokes along the film of the leaf (it shakes its head, flies home from 0.55 s, lies in the hand at 1.17 s = `caught`, which the game plays): a whistle climbs, hangs and falls all the way home · a hollow wooden head says no, no · a ruler over the edge of a table · somebody has stepped on it, meep, and it fills up again as a question. In all of them the leaf has the last word, at 1.5 s, very small | −28 |
| `sfx('card')` · `sfx('keep', { pan, to })` | the large card: a breath of paper and one low string (the string is left out while a cue is playing) · it flies into the notebook | −35, string −28 · −35 |
| `sfx('strike')` · `sfx('line')` | the strip ticks off what is done, short and long · the next line writes itself | −35 · −46 |
| `sfx('glow', { pan, delay: i * 0.1 })` | a place that waits for the leaf in her hand: one glint from where it stands, D E A B in this order | −35 |

In a place where no word is back yet, music and wind hold their breath for the first yes: the stone falls into silence, and the reward waits a little longer (0.75 s).

The order in time is kept by the engine, whoever calls first: 0 s the stone, 0.1 and 0.24 s the notes, from 0.35 s the colour (`flood`) and what the thing itself answers (a flame, a splash), from 0.64 s the reward (`cue('word')`, `'colour'`, `'solved'`; after the last answer from 1 s), the card and the stroke of the strip. The orchestra lifts its bows for a yes and a no (−7.5 and −5 dB for 0.7 s). `yes` replaces `hang`, `right` (which with a `pitch` is one single note, as it rises from people who sing) and `windtest`, `no` replaces `wrong`; a leaf that hangs without yes or no (the first half of a pair) keeps `hang`.

## The first minute

Until the star there is no music, only the first line of the letter, one note for every word she looks at: `read(i, undefined, 0.4)` when the flap opens, while the page unfolds, and then one after another for as long as it lies open. Nobody can read it yet, and at the end of the game she plays the same notes herself. Upside down the notes stand on their heads, too (`read('over')`, the line as it sounds when the sheet is turned by 180°). A breath, a far bell from the village, thirteen lanterns up a stair, each a little louder and sooner than the last. Before the last lantern `star(false)`: half a second of real silence, and out of it the star. Measured at the loudspeaker (rms per 0.1 s, rendered, not heard): letter open 0.02 to 0.07, on average 0.04; silence 0.002 to 0.008; star 0.10 to 0.18; the music after it 0.04 to 0.08.

## Who lives around her

With headphones every small sound has a place (`src/audio/life.ts`). A loop is the air of a place and the same on both sides; in front of it sit the ones who make a noise now and then: small birds and a bush warbler (`birds`), bell crickets and an owl (`crickets`), an evening cicada (`cicadas`), frogs that answer each other (`frogs`), gurgling water and a fish (`river`), drops from the eaves (`rain`), a gust that goes past (`wind`), snow that slides from a branch (`snow`), embers (`fire`), somebody murmuring, clogs that walk past and a stall bell (`crowd`), the joints of the rail (`cablecar`). Three seats for each of them; now and then somebody sits down somewhere else. The ear that is turned away hears it 0.6 ms later and duller, and what is far away is mostly room. They are 15 to 25 dB below the music, so they are heard when it rests.

Whatever she clicks answers in the same moment, before she has walked there: with what it is made of, and with the next note of the tune of the place. Who clicks through a place hums it.

---

# The music

## One melody

The whole game hides one tune, the **letter theme**: 3/4, D major, four phrases in the order of a Japanese letter (ki, shō, ten, ketsu: begin, go on, turn, tie the knot). Its first three notes are the word てがみ: low, HIGH, HIGH, as the word is said.

```
ki      D | A . B | F# . E | B . D | E .                                te-ga-mi = D A B
shō     D | A . B | D' . B | A F# E | F# .
ten     F#| F#' . E' | D' . C# | B . A | F# .     then  G . F# | E .
ketsu   D | A . B | F# . E | D                                         the last note
```

| | key | hidden phrase | how |
|---|---|---|---|
| title, prologue | B minor | the first three notes, asked again and again | music box in the snow |
| I Stone | G, five notes | ki | on ringing stones. It has eight notes and the act has eight stone people: whoever gets a word back brings one note (`folk`) |
| II River | E dorian | shō | in bells, while its mirror image, note for note upside down, lies in the water below |
| III Lantern | A | ten | falls like snow above the tune |
| IV Summit | D over a bass that stays on A | ketsu | in bells. It always stops one note before the end |
| the letter | D | all four | read by her, one word one note; then by everybody |

The theme is always at its own pitch, never moved to another key. So the same notes mean something else in every act, like two words that are spelled the same. Read in D major, the keys of the game are vi, IV, ii, V and the six-four chord: the whole game is one long cadence, and it closes on the first bar of the letter. The theme uses only D E F# A B; the two notes missing from D major, G and C#, are kept for its turn. 大好き is the last note.

**Every sign has a note**, the same one in the whole game, so every word is a small tune and a name is a melody. The vowel is the pitch, low to high: え う お あ い = D E G A B (F# instead of G from Act III on); some rows start higher (さ 3 steps, や 2, な は ら 1; わ one lower). The consonant is the touch: k wood, t a tap, s a brush, n and m a soft bell, h breath, r twice, w and y a slide, none: pure. にわにわにわにわとりがいる is D G D G D G D G G D A B G, and that is the riff of the garden.

**White world and colour.** Without words there is wind, one held breath of paper and one lonely line (`void`: themes/white.ts, and in between somebody tries to remember the tune of the place and does not get to its end, `lonely` in tunes.ts): two to four minutes of it, in an order drawn by lot, because a place may stay white for ten minutes. Every word lets more people play; under each title below stands who comes in at which layer. While few are there, one string or music box plays the tune (`solo`), later the flute takes it over (`mel`). One round lasts between one and four and a half minutes. The accompaniment picks another variant of its figure from bar to bar, and timing, touch, breath and gusts of wind are never twice the same. After the first round the sections come in an order drawn by lot, and every section is dressed anew: everybody, without drums, the koto has the tune, the flute over held chords, or a rest with one string and one chord (`dress` in orchestra.ts). When a word has come back, the orchestra begins again with the tune of the place, and the tune stands 2 to 4 dB in front of the band (`tune` and `front` of the theme).

**Three tunes, one piece.** The tunes of Acts I, II and III were written to fit over each other in one key. The three elders play them against each other until they listen (`elders`), and at the end all go home with them (`band`, section CQ).

## How to read the scores

`A4` one beat, `A4:1.5` a beat and a half, `-` silence, `·` an empty bar, `|` bar line, `( )` one breath, `[ ]` a rolled chord, `{D4..D6}` a run through the scale, `pp`…`ff` from here on. After a pitch: `'` short, `%` vibrato, `*` harmonic, `&` grace note, `^` pressed up a tone, `!` breath attack. First line of a section: its chords, one per bar (`Bm:2` = two beats). `with` lists the accompaniment: `@name` is a pattern over the chord (themes/*.ts, `pats`), the others are drums.

<!-- scores: written by tools/audio-score.mjs -->

### Title and prologue

**title** · 3 beats at 66 · B minor / D major · room: snow

order TL T1 T2 TL T3 TS; white world VP VQ  
1: box (box), pad (warm), rin (rin) · 2: air (paper), koto (finger) · 3: bass (bass) · 4: mel (shaku) · 5: suzu, cel (celesta), chime (furin) · 6: bow (bow)

```
VP     (pace x0.86)
    void      mp D5 A5 B5:1 | · | · | · | D5 A5 -:1 | · | · | · | B5:2 F#5
VQ     (pace x0.86)
    void      p D5:1.5 A5:1.5 | · | · | G5:2 F#5 | · | · | C#5:3
TL  B9 | B9 | Fm | G9 | E9 | As | Gt | DF | Fs | F7
    box       mf -:2 D5 | A5:2 B5 | F#5:2 E5 | B4:2 D5 | E5:2 D5 | A5:2 B5 | D6:2 B5 | A5 F#5 E5 | F#5:3
    rin       p · | · | F#5:3 | · | · | · | · | · | C#6:3
    cel       p · | · | · | · | -:1.5 E6:.5 B5:.5 G5:.5 | · | · | · | · | C#6 F#6 A6
    with pad @pad, air @pad, koto @drop, bass @b_w, suzu
T1  B9 | Gt | E9 | Fm | G | A6 | G:2 A:1 | D9
    box       mf D5 A5 B5 | G5:2 F#5 | D5:2 C#5 | F#5:3 | D5 A5 B5 | C#6:2 B5 | F#5:2 E5 | D5:3
    cel       p · | · | · | -:1.5 F#5:.5 A5:.5 C#6:.5 | · | · | · | -:1.5 F#5:.5 A5:.5 E6:.5
    rin       p B5:3 | · | · | · | D6:3
    with pad @pad, air @pad, koto @drop, bass @b_w, suzu
T2  G9 | As | DF | Bm | Et | As | Bm:2 Fs:1 | F7
    mel       mf (B4:2 C#5) | (D5:2 E5) | (F#5:2 D5) | B4%:3 | (G4:2 B4) | (E5:2 D5) | (D5:1.5 C#5:.5 B4) | C#5%:3
    box       p · | · | · | -:1.5 F#5:.5 B5:.5 D6:.5 | · | · | · | -:1.5 E5:.5 F#5:.5 C#6:.5
    chime     p · | · | · | · | D7:3
    with pad @pad, air @pad, koto @lace, bass @b_w, suzu
T3  G9 | As | DF | Bm | G9 | A6 | G:2 Gm:1 | D9
    mel       mf (B4:2 C#5) | (D5:2 E5) | (F#5:2 A5) | F#5%:3 | (B5:2 A5) | (F#5:2 E5) | (D5:2 E5) | D5%:3
    box       mp D5 A5 B5 | C#6:2 E6 | D6 A5 F#5 | D5 F#5 B5 | D5 A5 B5 | C#6:2 B5 | B5:2 Bb5 | A5:3
    cel       p · | · | · | · | · | · | · | A5:.5 D6:.5 E6:.5 F#6:.5 A6
    with pad @pad, air @pad, bow @pad p, koto @lace, bass @b_w, suzu
TS  D9 | D9 | Bm | Bm
    rin       p · | · | B5:3
    koto      p · | · | - D5 A5 | B5%:3
    with pad @pad p
```

**prologue** · 3 beats at 60 · B minor / D major · room: snow

order P0 P1 P0 T2; white world VP VQ  
1: box (box), pad (warm), rin (rin) · 2: air (paper), koto (finger) · 3: bass (bass) · 4: mel (shaku) · 5: suzu, chime (furin)

```
VP  as in title VP
VQ  as in title VQ
P0  B9 | B9 | G | G | Et | Et | Fs | F7
    box       mp D5 A5 B5 | · | D5 A5 B5 | F#5:3 | D5 A5 B5 | G5:2 F#5 | · | C#5:3
    koto      mp · | -:1 F#4 B4 | · | -:1 D5 B4 | · | -:1 B4 G4 | E5:2 C#5 | A#4%:3
    rin       p B5:3
    with pad @pad, air @pad, bass @b_long
P1  B9 | G | A6 | D9 | G | A6 | Fs | Bm
    box       mp · | D5 A5 B5 | C#6:2 A5 | F#5:3 | D5 A5 B5 | C#6:2 E6 | D6 C#6 B5 | B5:3
    mel       mp (F#4:2 B4) | D5%:3 | (E5:2 C#5) | A4%:3 | (B4:2 D5) | (E5:2 F#5) | (B4:2 C#5) | D5%:3
    with pad @pad, air @pad, koto @drop, bass @b_w, suzu
T2  as in title T2
```

Chords (bass : pad): B9 = B2 : B3 D4 F#4 · Fm = F#2 : A3 C#4 E4 · G9 = G2 : B3 D4 F#4 A4 · E9 = E2 : G3 B3 D4 F#4 · As = A2 : A3 D4 E4 · Gt = G2 : B3 D4 G4 · DF = F#2 : A3 D4 F#4 · Fs = F#2 : B3 C#4 E4 · F7 = F#2 : A#3 C#4 E4 · G = G2 : B3 D4 F#4 · A6 = A2 : A3 C#4 E4 F#4 · A = A2 : A3 C#4 E4 · D9 = D2 : A3 D4 E4 F#4 · Bm = B2 : A3 D4 F#4 · Et = E2 : G3 B3 D4 · Gm = G2 : Bb3 D4 E4

### Act I, Stone

**trailhead** · 4 beats at 66 · G major pentatonic / D yo · room: valley

order A A2 B K A C B A2; white world ? H1 V1 H2 V3 H3 V5  
1: pad (paper), rin (rin), letter (ishi) · 2: koto (finger) · 3: bass (bass) · 4: mel (shaku) · 5: moku, taiko · 6: hi (koto)

```
H1  G | G | G | G | G | G | G | G   (pace x0.78)
    void      mf A4 - -:2 | · | · | A4 - B4 A4 | · | · | A4* - B4* A4*
    with vpad @pad
V1  Dv | Dv | Gv | Gv | Ev | Ev | Ev | Dv | Dv   (pace x0.85)
    void      mp A4:2 -:2 | · | B4 A4%:3 | · | G4 E4%:3 | · | · | D4%:4
    with vpad @pad
H2  G | Em | Em | Em | G | G | G | G   (pace x0.78)
    void      mf A4 - B4 A4 | G4 E4:3 | · | · | A4* - B4* A4*
    with vpad @pad
V3  Dv | Gv | Gv | Ev | Ev | Ev | Av | Dv | Dv   (pace x0.85)
    far       mp (A4:3 B4) | D5%:4 | · | (B4:2 A4:2) | G4%:4 | · | (E4:3 G4) | A4%:4
    void      mp · | · | -:1 D4 A4:2 | · | · | -:1 E4 B4:2 | · | · | -:1 D4 A3:2
    with vpad @pad
H3  G | Em | C | Ds | Ds | Ds | G   (pace x0.78)
    void      mf A4 - B4 A4 | G4 E4:3 | G4 - A4 G4 | E4 -:3
    with vpad @pad
V5  Dv | Gv | Gv | Ev | Ev | Ev | Dv | Dv   (pace x0.85)
    void      mp A4*:2 D5*:2 | · | · | B4*:2 E5*:2 | · | -:2 G4:2 | A4%:4
    far       mp · | (D4:2 E4) - | G4%:3 - | · | (E4:2 D4) - | B3%:3 -
    with vpad @pad
A   G | Em | C | Ds | GB | C | Am:2 Ds:2 | G
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    solo      mp A4 - B4 A4 | G4 E4%:3 | G4 - A4 G4 | E4 D4%:3 | D4 G4 A4 B4 | D5:2 B4 A4 | G4 A4:.5 G4:.5 E4:2 | D4%:3 -
    mel       mf (A4:1.5 A4:.5 B4 A4) | (G4 E4:2.5) -:.5 | (G4:1.5 G4:.5 A4 G4) | (E4 D4:2.5) -:.5 | (D4 G4 A4 B4) | D5%:2 (B4 A4) | (G4 A4:.5 G4:.5 E4:2) | D4%:3 -
    hi        mp · | -:1.5 G4:.5 B4 D5 | · | -:1.5 D5&:.5 B4:.5 A4:.5 G4 | · | · | -:2 B4:.5 A4:.5 G4 | - {G4..G5}:1.5 -:1.5
    rin       p A5:4 | · | · | · | D5:4
    with pad @pad, koto @walk, bass @b_step, moku, taiko
A2  G | Bm | Em | C | Am | C | Em:2 Ds:2 | G
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    solo      mp D5 - E5 D5 | B4 A4%:3 | B4 - D5 B4 | A4 G4%:3 | E4 G4 A4 B4 | D5 E5:2 D5 | B4 A4:.5 B4:.5 G4 E4 | G4%:3 -
    mel       mf (D5:1.5 D5:.5 E5 D5) | (B4 A4:2.5) -:.5 | (B4:1.5 B4:.5 D5 B4) | (A4 G4:2.5) -:.5 | (E4 G4 A4 B4) | (D5 E5%:2 D5) | (B4 A4:.5 B4:.5 G4 E4) | G4%:3 -
    hi        mp · | -:1.5 D5:.5 F#5 A5 | · | -:1.5 E5&:.5 D5:.5 B4:.5 G4 | · | -:3 G5 | · | - {D4..D5}:1 {E5..G5}:.5 -:1.5
    rin       p B5:4 | · | · | · | E5:4
    with pad @pad, koto @walk, bass @b_step, moku, taiko
B   G | Bm | C | Ds | Em | Bm | C | Ds:2 D:2   (pace x0.96)
    solo      mp D4 A4:2 B4 | -:2 D5 B4 | A4:3 B4 | A4 G4 A4:2 | · | -:2 B4 D5 | E5:2 D5 B4 | A4%:3 -
    letter    mf D5 A5:2 B5 | F#5:3 E5 | B4:2 D5:2 | E5:4 | D5 A5:2 B5 | F#5:3 E5 | B4:2 D5:2 | E5:4
    mel       mp · | -:2 (D5 B4) | (A4:3 B4) | (A4 G4 A4:2) | · | -:2 (B4 D5) | (E5:2 D5 B4) | A4%:3 -
    hi        p · | · | · | -:3 {D5..A5}:1 | [G3 D4 B4]:2 A4 G4 | F#4 A4 -:2
    with pad @pad, koto @wide, bass @b_long, taiko, moku
K   G | Em | C | D | GB | G | Em | Ds   (pace x0.93)
    solo+hi   mf [G3 D4] [G3 D4]:.5 [G3 D4]:.5 A4 G4 | E4%:2 D4:.5 E4:.5 G4 | {A4..A5} B5:.5 A5:.5 G5 E5 | D5^:3 - | B4:.75 A4:.25 G4 E4 D4 | G4:.5 A4:.5 B4 D5:2 | [E3 B3 E4] D4:.5 E4:.5 G4:2 | [D3 A3 D4]:4
    rin       p · | · | · | A5:4 | · | · | · | D5:4
    with pad @pad p, bass @b_long p
C   Em | F | C | Bm | Em | F | Am | Ds
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    solo      mp B4:3 A4 | A4 G4 A4:2 | E4 G4 B4:2 | A4%:4 | B4:3 A4 | D5:2 B4 A4 | G4 A4:.5 G4:.5 E4:2 | D4 E4 G4 A4
    mel       mp (B4:3 A4) | (A4 G4 A4%:2) | (E4 G4 B4:2) | A4%:3 - | (B4:3 A4) | (D5%:2 B4 A4) | (G4 A4:.5 G4:.5 E4:2) | (D4 E4 G4 A4)
    hi        p -:2 E5:.5 D5:.5 B4 | · | · | -:1 F#5:.5 D5:.5 B4:2 | · | -:2 E5:.5 D5:.5 C5 | · | {D5..D4}:2 -:2
    rin       p E5:4 | · | · | · | · | A5:4
    with pad @pad, koto @still, bass @b_step, moku, taiko
```

**shrine** · 4 beats at 60 · G major pentatonic / D yo · room: valley

order S M SM A2 S2 M2 B SM; white world ? H1 V2 H2 V4 H3 V6; day: S S2 A2, night: M M2 C, both: SM B  
1: pad (paper), rin (rin), letter (ishi), day (bue), night (koto) · 2: koto (finger) · 3: bass (bass) · 4: mel (shaku) · 5: moku, taiko, suzu · 6: hi (koto)

```
H1  G | G | G | G | G | G | G | G   (pace x0.78)
    void      mf D5 G5 -:2 | · | · | D5 G5 A5 B5 | · | · | D5* G5* A5* B5*
    with vpad @pad
V2  Gv | Gv | Dv | Dv | Dv | Ev | Ev | Dv | Dv   (pace x0.85)
    void      mp · | D4 G4 A4%:2 | · | -:2 B4:.5 A4:1.5 | · | E4%:4 | · | p [D3 A3]:4
    with vpad @pad
H2  G | G | G | G | G | G | G | G   (pace x0.78)
    void      mf D5 G5 A5 B5 | D6:3 B5 | · | · | D5* G5* A5* B5*
    with vpad @pad
V4  Gv | Gv | Av | Av | Gv | Gv | Ev | Dv | Gv | Gv   (pace x0.85)
    void      mp D4 E4 G4:2 | · | A4:1.5 G4:.5 E4:2 | · | G4 A4 B4:2 | -:2 D5*:2 | B4:1.5 A4:.5 G4:2 | · | p [G3 D4]:4
    vrin      p · | D5:4 | · | · | · | · | · | A5:4
    with vpad @pad
H3  G | G | C | C | C | C | G   (pace x0.78)
    void      mf D5 G5 A5 B5 | D6:3 B5 | A5 B5 G5:2 | -:3 -
    with vpad @pad
V6  Dv | Dv | Dv | Dv | Ev | Ev | Gv | Gv | Dv | Dv   (pace x0.85)
    void      mp D3 A3 D4:2 | -:2 E4 G4 | A4%:4 | · | E3 B3 E4:2 | -:2 D4 E4 | G4%:4 | · | D3 A3 E4:2
    vrin      p · | · | · | B4:4 | · | · | · | D5:4
    with vpad @pad
S   G | G | C | C | Em | C | Ds | D
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    day       mf (D5 G5 A5 B5) | D6%:3 B5 | (A5 B5 G5:2) | E5%:3 - | (G5 A5 B5 D6) | (E6:3 D6) | (B5:2 A5 G5) | A5%:3 -
    rin       p D5:4 | · | G5:4 | · | · | · | A5:4
    with pad @pad, koto @wide, bass @b_long, taiko, suzu
M   Al | Fl | E | E | Fl | Fl | Al | E   (pace x0.94)
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    night     mf B4:2 C5 B4 | A4%:3 F4 | E4%:4 | -:2 {E4..B4}:1 - | A4:2 B4 A4 | F4:3 E4 | C4:2 B3 C4 | E4%:4
    rin       p E5:4 | · | · | B4:4 | · | · | · | E5:4
    with pad @pad, koto @still p, bass @b_long, taiko
SM  G | Em | C | D | Em | C | Am:2 Ds:2 | G   (pace x1.04)
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    day       mf (D5 G5 A5 B5) | D6%:3 B5 | (A5 B5 G5:2) | F#5%:3 - | (G5 A5 B5 D6) | (E6:3 D6) | (B5:2 A5 G5) | D6%:3 -
    night     mf · | B4:2 D5 B4 | A4:3 G4 | E4:2 F#4:2 | · | G4:2 A4 B4 | E4:3 D4 | [G3 D4 G4]%:4
    hi        p · | · | · | -:2 D5:.5 F#5:.5 A5:.5 -:.5 | · | · | · | {G4..G6}:2 -:2
    rin       mp D5:4 | · | · | A5:4 | · | · | · | G5:4
    with pad @pad, koto @walk, bass @b_step, taiko, moku, suzu
A2  as in trailhead A2
S2  Em | Em | C | G | Am | C | Ds | G
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    day       mf (B5:2 D6 E6) | D6%:3 - | (E6 D6 B5:2) | (A5:2 B5 A5) | (E5 G5 A5 B5) | (A5:2 G5:2) | (D5 E5 G5 A5) | G5%:3 -
    rin       p B5:4 | · | · | D5:4 | · | · | · | G5:4
    with pad @pad, koto @wide, bass @b_long, taiko, suzu
M2  Al | Fl | Al | E | Fl | Al | Fl | E   (pace x0.94)
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    night     mf E5:2 C5 B4 | C5%:3 A4 | A4 B4 E5:2 | B4%:4 | C5:2 B4 A4 | E4%:3 - | F4:2 E4 C4 | E4%:4
    rin       p A5:4 | · | · | E5:4 | · | · | · | B4:4
    with pad @pad, koto @still p, bass @b_long, taiko
B   as in trailhead B
C   as in trailhead C
```

**grove** · 4 beats at 72 · G major pentatonic / D yo · room: valley

order R R A2 R K R B; white world ? H1 V3 H2 V5 H3 V1  
1: pad (paper), rin (rin), letter (ishi) · 2: koto (finger) · 3: bass (bass) · 4: mel (shaku), tree1 (koto) · 5: moku, taiko · 6: hi (koto), tree3 (koto)

```
H1  G | G | G | G | G | G | G | G   (pace x0.78)
    void      mf G4:2 A4 -:1 | · | · | G4:2 A4 B4 | · | · | G4*:2 A4* B4*
    with vpad @pad
V3  as in trailhead V3
H2  G | Em | Em | Em | G | G | G | G   (pace x0.78)
    void      mf G4:2 A4 B4 | D5:3 B4 | · | · | G4*:2 A4* B4*
    with vpad @pad
V5  as in trailhead V5
H3  G | Em | Em | C | C | C | G   (pace x0.78)
    void      mf G4:2 A4 B4 | D5:3 B4 | D5 B4 A4 G4 | E4 G4 -:2
    with vpad @pad
V1  as in trailhead V1
R   G | Em:2 C:2 | Em | C:2 Ds:2 | C | GB:2 Am:2 | Em | Ds
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    solo+tree1 mf G4:2 A4 B4 | D5:3 B4 | D5 B4 A4 G4 | E4 G4 A4:2 | -:.5 B4:.5 D5:.5 E5:.5 D5 B4 | -:.5 G4:.5 A4:.5 B4:.5 A4 - | E5:1.5 D5:.5 B4 A4 | G4%:3 -
    mel       mp (E5:1.5 D5:.5 B4 A4) | G4%:3 - | (G4:2 A4 B4) | (D5%:3 B4) | (D5 B4 A4 G4) | (E4 G4 A4:2) | -:.5 (B4:.5 D5:.5 E5:.5 D5 B4) | -:.5 (G4:.5 A4:.5 B4:.5 A4) -
    tree3     mp -:.5 B5:.5 D6:.5 E6:.5 D6 B5 | -:.5 G5:.5 A5:.5 B5:.5 A5 - | E6:1.5 D6:.5 B5 A5 | G5:3 - | G5:2 A5 B5 | D6:3 B5 | D6 B5 A5 G5 | E5 G5 A5:2
    with pad @pad, koto @leaf, bass @b_step, moku, taiko
A2  as in trailhead A2
K   as in trailhead K
B   as in trailhead B
```

**terraces** · 4 beats at 66 · G major pentatonic / D yo · room: valley

order T T2 T A T2 K; white world ? H1 V4 H2 V6 H3 V2  
1: pad (paper), rin (rin), letter (ishi) · 2: koto (finger) · 3: bass (bass) · 4: mel (shaku) · 5: moku, taiko, shime · 6: hi (koto), low (bass)

```
H1  G | G | G | G | G | G | G | G   (pace x0.78)
    void      mf D5:.5 D5:.5 B4 -:2 | · | · | D5:.5 D5:.5 B4 D5 - | · | · | D5*:.5 D5*:.5 B4* D5* -
    with vpad @pad
V4  as in shrine V4
H2  G | Am | Am | Am | G | G | G | G   (pace x0.78)
    void      mf D5:.5 D5:.5 B4 D5 - | A4:.5 B4:.5 A4 G4 - | · | · | D5*:.5 D5*:.5 B4* D5* -
    with vpad @pad
V6  as in shrine V6
H3  G | Am | Em | Ds | Ds | Ds | G   (pace x0.78)
    void      mf D5:.5 D5:.5 B4 D5 - | A4:.5 B4:.5 A4 G4 - | E4:.5 G4:.5 A4 B4:.5 A4:.5 G4:.5 E4:.5 | -:2 -:2
    with vpad @pad
V2  as in shrine V2
T   G | Am | Em | Ds | G | Em | C:2 Ds:2 | G   (pace x1.18)
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    solo      mf D5:.5 D5:.5 B4 D5 - | A4:.5 B4:.5 A4 G4 - | E4:.5 G4:.5 A4 B4:.5 A4:.5 G4:.5 E4:.5 | D4:2 -:2 | D5 E5 D5:.5 B4:.5 A4 | B4 D5 A4:2 | G4:.5 A4:.5 B4 A4:.5 G4:.5 E4 | G4:2 -:2
    mel       mf (D5:.5 D5:.5 B4) D5' - | (A4:.5 B4:.5 A4) G4' - | (E4:.5 G4:.5 A4) (B4:.5 A4:.5 G4:.5 E4:.5) | D4:2 -:2 | (D5 E5) (D5:.5 B4:.5 A4) | (B4 D5) A4%:2 | (G4:.5 A4:.5 B4) (A4:.5 G4:.5 E4) | G4%:2 -:2
    hi        mp -:3 G5':.5 A5':.5 | -:3 E5':.5 D5':.5 | · | -:1.5 A5':.5 B5':.5 A5':.5 G5' | -:3 B5':.5 D6':.5 | · | · | -:1.5 D5':.5 E5':.5 G5':.5 D6'
    low       mf · | · | · | -:2 A3:.5 G3:.5 E3 | · | · | · | -:2 B3:.5 A3:.5 G3
    with pad @pad p, koto @leaf, bass @b_sing, moku, shime, taiko
T2  C | G | Am | Em | C | GB | Am:2 Ds:2 | G   (pace x1.18)
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    solo      mf E5:.5 D5:.5 B4 A4 - | D5:.5 B4:.5 A4 G4 - | A4 B4:.5 A4:.5 G4:.5 A4:.5 E4 | G4:3 - | E5 D5:.5 E5:.5 G5 E5 | D5 B4 D5:2 | E5:.5 D5:.5 B4 A4:.5 B4:.5 A4 | G4:2 -:2
    mel       mf (E5:.5 D5:.5 B4) A4' - | (D5:.5 B4:.5 A4) G4' - | (A4 B4:.5 A4:.5) (G4:.5 A4:.5 E4) | G4%:3 - | (E5 D5:.5 E5:.5) (G5 E5) | (D5 B4) D5%:2 | (E5:.5 D5:.5 B4) (A4:.5 B4:.5 A4) | G4%:2 -:2
    low       mf -:2.5 E3:.5 G3:.5 A3:.5 | -:2.5 D3:.5 E3:.5 G3:.5 | · | -:1.5 E3:.5 G3 B3 | · | · | · | -:2 D3:.5 E3:.5 G3
    hi        mp · | · | · | · | · | -:3 A5':.5 B5':.5 | · | -:1.5 G5':.5 A5':.5 B5':.5 G5'
    with pad @pad p, koto @leaf, bass @b_sing, moku, shime, taiko
A   as in trailhead A
K   as in trailhead K
```

**gate** · 4 beats at 64 · G major pentatonic / D yo · room: valley

order W1 W B W1 A2 W K; white world ? H1 V5 H2 V1 H3 V3  
1: pad (paper), rin (rin), letter (ishi) · 2: koto (finger) · 3: bass (bass) · 4: mel (shaku) · 5: moku, taiko, big, clap · 6: hi (koto), bell (bonsho)

```
H1  D5 | D5 | D5 | D5 | D5 | D5 | D5 | D5   (pace x0.78)
    void      mf D4:1.5 A4:.5 -:2 | · | · | D4:1.5 A4:.5 A4:2 | · | · | D4*:1.5 A4*:.5 A4*:2
    with vpad @pad
V5  as in trailhead V5
H2  D5 | G | G | G | D5 | D5 | D5 | D5   (pace x0.78)
    void      mf D4:1.5 A4:.5 A4:2 | B4:1.5 A4:.5 G4:2 | · | · | D4*:1.5 A4*:.5 A4*:2
    with vpad @pad
V1  as in trailhead V1
H3  D5 | G | C | D5 | D5 | D5 | D5   (pace x0.78)
    void      mf D4:1.5 A4:.5 A4:2 | B4:1.5 A4:.5 G4:2 | E4 G4 A4 B4
    with vpad @pad
V3  as in trailhead V3
W1  D5 | G | C | D5 | GB | C | Am:2 Ds:2 | D5   (pace x0.94)
    letter    mp D5:4 | A5:4 | B5:4 | F#5:4 | E5:4 | B4:4 | D5:4 | E5:4
    solo      mf D4:1.5 A4:.5 A4:2 | B4:1.5 A4:.5 G4:2 | E4 G4 A4 B4 | A4:4 | B4:1.5 D5:.5 D5:2 | E5:1.5 D5:.5 B4:2 | A4 G4 E4 G4 | D4:3 -
    mel       mf (D4:1.5 A4:.5 A4:2) | (B4:1.5 A4:.5 G4:2) | (E4 G4 A4 B4) | A4%:3 - | (B4:1.5 D5:.5 D5:2) | (E5:1.5 D5:.5 B4:2) | (A4 G4 E4 G4) | D4%:3 -
    hi        mp [D3 A3 D4 A4]:4 | · | · | -:2 {D5..A4}:2 | · | · | · | [D3 A3 D4 A4]:4
    bell      mp D3:4 | · | · | · | D3:4
    with pad @pad mf, koto @wide, bass @b_long, big, taiko
W   D5 | D5 | CD | D5 | D5 | ED | CD | GD   (pace x0.84)
    letter    mf D5:2 A5:2 | B5:2 F#5:2 | E5:2 B4:2 | D5:2 E5:2 | D5:2 A5:2 | B5:2 F#5:2 | E5:2 B4:2 | D5:2 E5:2
    solo      mf [D3 A3 D4]:4 | -:1 A4 G4:.5 A4:.5 E4 | G4%:4 | -:2 [D3 A3]:2 | [D3 A3 D4]:3 D5 | B4:2 A4 B4 | G4 E4 D4:2
    mel       mf · | D4!:2 (E4:.5 G4:.5 A4) | A4%:3 - | · | A4!:2 (B4:.5 D5:.5 E5) | E5%:2 (D5 B4) | (G4 A4:3)
    hi        mf [D3 A3 D4 A4]:4 | · | -:2 {D5..G4}:2 | [D3 A3 D4 E4]:4 | · | · | -:2 {A5..D4}:2 | [D3 G3 B3 D4 G4]:4
    bell      mp D3:4
    with pad @pad mf, bass @b_oct, big, clap
B   as in trailhead B
A2  as in trailhead A2
K   as in trailhead K
```

Chords (bass : pad): G = G2 : B3 D4 A4 · Dv = D3 : D3 A3 · Gv = G2 : G3 D4 · Ev = E3 : E3 B3 · Em = E2 : B3 D4 G4 · Av = A2 : E3 A3 · C = C3 : B3 D4 E4 G4 · Ds = D3 : A3 D4 G4 · GB = B2 : B3 D4 G4 · Am = A2 : C4 E4 G4 · Bm = B2 : A3 D4 F#4 · D = D3 : A3 D4 F#4 · F = F2 : A3 C4 E4 · Al = A2 : E3 A3 E4 · Fl = F2 : F3 A3 C4 · E = E2 : E3 A3 B3 · D5 = D2 : D3 A3 D4 · CD = D2 : C4 E4 G4 · ED = D2 : G3 B3 E4 · GD = D2 : G3 B3 D4

### Act II, River

**ferry** · 6 beats at 138 · E dorian · room: water

order F1 F2 X I F1 D F2 X; white world ? H1 V1 H2 V3 H3 V5  
1: koto (finger), pad (paper) · 2: wat (jar) · 3: bass (bass) · 4: mel (shaku) · 5: drop, taiko · 6: hi (koto) · 7: letter (jar)

```
H1  Em | Em | Em | Em | Em | Em | Em | Em   (pace x0.78)
    void      mf B4:4 A4 -:1 | · | · | B4:4 A4 B4 | · | · | B4*:4 A4* B4*
    with vpad @pad
V1  Ev | Ev | Gv | Gv | Dv | Ev | Ev | Ev   (pace x0.86)
    void      mp (B4%:6) | · | (D5:2 B4 A4%:3) | · | · | (G4:2 A4 E4%:3)
    void2     p · | -:3 E4:3 | · | -:2 A3 D4:3 | · | · | -:3 E3 B3:2
    with vpad @pad
H2  Em | C | C | C | Em | Em | Em | Em   (pace x0.78)
    void      mf B4:4 A4 B4 | D5:3 B4:3 | · | · | B4*:4 A4* B4*
    with vpad @pad
V3  Ev | Ev | Gv | Gv | Av | Av | Dv | Ev | Ev   (pace x0.86)
    void2     mp E4 G4 B4%:4 | · | D5:2 B4%:4 | · | A4 G4 E4%:4 | · | -:3 B3 D4:2 | E4%:6
    vrin      p · | -:4 B5:2 | · | -:2 F#5:4 | · | · | A5:6
    void      p · | · | · | · | · | (B4%:6)
    with vpad @pad
H3  Em | C | Am | Em | Em | Em | Em   (pace x0.78)
    void      mf B4:4 A4 B4 | D5:3 B4:3 | A4:4 G4 A4 | -:5 -
    with vpad @pad
V5  Ev | Ev | Dv | Dv | Cv | Cv | Bv | Ev   (pace x0.86)
    void2     mp E3 B3 E4 F#4 B4:2 | · | D3 A3 D4 E4 A4:2 | · | C4 G4 B4%:4 | · | B3 F#4 A4%:4
    void      p · | (B4:4 A4:2) | · | (A4:4 G4:2) | · | (G4:4 F#4:2) | · | E4%:6
    with vpad @pad
F1  Em | C | Am | Em | G | C | Fl | Em
    solo      mp B4:4 A4 B4 | D5:3 B4%:3 | A4:4 G4 A4 | E4%:5 - | G4:2 A4 B4:2 D5 | E5:4 D5:2 | B4:3 A4:2 G4 | E4%:5 -
    mel       mf (B4:4 A4 B4) | (D5:3 B4:3) | (A4:4 G4 A4) | E4%:5 - | (G4:2 A4) (B4:2 D5) | (E5:4 D5:2) | (B4:3 A4:2 G4) | E4%:5 -
    hi        mp · | · | · | - B4 E5 F#5 B5:2 | · | · | · | - {E5..B5}:2 -:3
    wat       p B5:6 | · | · | · | D6:6
    with pad @pad, koto @wave, bass @b_row, taiko, drop
F2  C | Em | G | A | Em | Bm | G | Em
    solo      mp E5:4 D5 E5 | G5:3 E5%:3 | D5:4 B4 D5 | A4%:5 - | B4:2 D5 E5:2 G5 | F#5:4 E5:2 | D5:3 B4:2 A4 | B4%:5 -
    mel       mf (E5:4 D5 E5) | (G5:3 E5:3) | (D5:4 B4 D5) | A4%:5 - | (B4:2 D5) (E5:2 G5) | (F#5%:4 E5:2) | (D5:3 B4:2 A4) | B4%:5 -
    hi        mp · | · | · | - E5 A5 B5 E6:2 | · | · | · | -:3 F#5 D5 B4
    wat       p E5:6 | · | · | A5:6
    with pad @pad, koto @wave, bass @b_row, taiko, drop
X   Em | G | Cl | Em | C | G | Cl | Em   (pace x0.94)
    solo      mp D5 A5:3 B5:2 | D6:4 B5:2 | A5:2 F#5:2 E5:2 | F#5:6 | D5 A5:3 B5:2 | D6:4 B5:2 | A5:2 F#5:2 E5:2 | F#5:6
    letter    mf D5 A5:3 B5:2 | D6:4 B5:2 | A5:2 F#5:2 E5:2 | F#5:6 | D5 A5:3 B5:2 | D6:4 B5:2 | A5:2 F#5:2 E5:2 | F#5:6
    mel       mp (B4 E4:3 D4:2) | (B3:4 D4:2) | (E4:2 G4:2 A4:2) | G4%:5 - | (B4 E4:3 D4:2) | (B3:4 D4:2) | (E4:2 G4:2 A4:2) | G4%:5 -
    wat       p B5:6 | · | · | · | B5:6
    with pad @pad, koto @ripple, bass @b_long, drop
I   Am | Em | Fl | Em | Am | Bm | C | G
    solo+hi   mf - A4 C5 E5 B5:2 | G5:3 F#5 D5 B4 | - A4 B4 E5 C5:2 | B4%:6 | - A4 C5 E5 A5:2 | F#5:3 D5 B4 A4 | G4 B4 D5 E5:3 | {A5..D4}:3 -:3
    with pad @pad, koto @flow p, bass @b_long, drop
D   Fl | Em | Fl | Em | Am | Fp | B | Em
    solo      mp A4:3 B4 C5:2 | B4:5 - | E5:3 C5 B4:2 | B4%:5 - | C5:3 B4 A4:2 | A4:3 E4 F4:2 | F#4:3 A4 B4:2 | E4%:5 -
    mel       mp (A4:3 B4 C5:2) | B4%:5 - | (E5:3 C5 B4:2) | B4%:5 - | (C5:3 B4 A4:2) | (A4:3 E4 F4:2) | (F#4:3 A4 B4:2) | E4%:5 -
    wat       p E5:6 | · | A5:6
    with pad @pad, koto @ripple, bass @b_row, taiko
```

**pools** · 6 beats at 116 · E dorian · room: water

order E1 E2 E1 X E3 E2; white world ? H1 V3 H2 V5 H3 V2  
1: koto (finger), pad (paper), echo (jar) · 2: wat (jar) · 3: bass (bass) · 4: mel (shaku), call (koto) · 5: drop, moon (sho) · 7: letter (jar)

```
H1  E5 | E5 | E5 | E5 | E5 | E5 | E5 | E5   (pace x0.78)
    void      mf E5:2 B5 -:3 | · | · | E5:2 B5 F#5:3 | · | · | E5*:2 B5* F#5*:3
    with vpad @pad
V3  as in ferry V3
H2  E5 | E5 | E5 | E5 | E5 | E5 | E5 | E5   (pace x0.78)
    void      mf E5:2 B5 F#5:3 | · | · | · | E5*:2 B5* F#5*:3
    with vpad @pad
V5  as in ferry V5
H3  E5 | E5 | D | D | Cp | Cp | Bm | Bm | Bm | Bm | E5   (pace x0.78)
    void      mf E5:2 B5 F#5:3 | · | D5:2 A5 E5:3 | · | C5:2 G5 D5:3 | · | B4:2 F#5 D5:3
    with vpad @pad
V2  Ev | Ev | Av | Av | Av | Fv | Fv | Ev   (pace x0.86)
    void      mp · | (E4:2 B4%:4) | · | (A4:2 G4 E4%:3) | · | · | (F4:2 E4%:4)
    void2     p E3 B3 E4:4 | · | · | · | A3 E4 A4:4 | · | · | -:2 B3 E4:3
    with vpad @pad
E1  E5 | E5 | D | D | Cp | Cp | Bm | Bm
    solo      mf E5:2 B5 F#5:3 | · | D5:2 A5 E5:3 | · | C5:2 G5 D5:3 | · | B4:2 F#5 D5:3
    call      mf E5*:2 B5* F#5*:3 | · | D5*:2 A5* E5*:3 | · | C5*:2 G5* D5*:3 | · | B4*:2 F#5* D5*:3
    echo      mf -:4 E5:2 | B5 F#5:5 | -:4 D5:2 | A5 E5:5 | -:4 C5:2 | G5 D5:5 | -:4 B4:2 | F#5 D5:5
    mel       mp · | -:3 (B4 A4 B4) | A4%:5 - | -:3 (F#4 E4 F#4) | E4%:5 - | -:3 (G4 A4 B4) | (D5:3 B4:3) | A4%:5 -
    moon      p [E5 F#5 B5]:6 | · | [D5 E5 A5]:6 | · | [D5 E5 G5]:6 | · | [D5 F#5 A5]:6
    wat       p B5:6 | · | A5:6 | · | G5:6 | · | F#5:6
    with pad @pad, koto @drip p, bass @b_long, drop
E2  Am | Am | G | G | Fl | Fl | E5 | E5
    solo      mf A4:2 E5 B5:3 | · | G4:2 D5 A5:3 | · | A4:2 E5 C5:3 | · | B4:2 F#5 E5:3
    call      mf A4*:2 E5* B5*:3 | · | G4*:2 D5* A5*:3 | · | A4*:2 E5* C5*:3 | · | B4*:2 F#5* E5*:3
    echo      mf -:4 A5:2 | E5 B5:5 | -:4 G5:2 | D5 A5:5 | -:4 A5:2 | E5 C5:5 | -:4 B5:2 | F#5 E5:5
    mel       mp · | -:3 (E4 G4 A4) | B4%:5 - | -:3 (B4 A4 G4) | (A4:4 C5:2) | A4%:5 - | (F#4:3 E4:3) | E4%:5 -
    moon      p [E5 G5 B5]:6 | · | [D5 A5 B5]:6 | · | [E5 A5]:6 | · | [E5 F#5 B5]:6
    wat       p E5:6 | · | D5:6 | · | C5:6 | · | B4:6
    with pad @pad, koto @drip p, bass @b_long, drop
X   as in ferry X
E3  C | C | G | G | Am | Am | B | E5l
    solo      mf G5:2 E5 B5:3 | · | D5:2 B4 A5:3 | · | E5:2 C5 G5:3 | · | F#5:2 D#5 B4:3 | E5%:6
    call      mf G5*:2 E5* B5*:3 | · | D5*:2 B4* A5*:3 | · | E5*:2 C5* G5*:3 | · | F#5*:2 D#5* B4*:3 | E5*:6
    echo      mf -:4 G5:2 | E5 B5:5 | -:4 D5:2 | B4 A5:5 | -:4 E5:2 | C5 G5:5 | -:4 F#5:2 | D#5 E5:5
    mel       mp (E4:4 G4:2) | (B4%:5) - | (A4:4 B4:2) | D5%:5 - | (C5:4 B4:2) | (A4:3 G4:3) | (F#4:4 A4:2) | G4%:5 -
    moon      p [D5 G5 B5]:6 | · | [D5 A5 B5]:6 | · | [E5 G5 A5]:6 | · | [D#5 F#5 A5]:6 | [E5 G5 B5]:6
    with pad @pad, koto @ripple p, bass @b_long, drop
```

**theatre** · 4 beats at 108 · E dorian · room: room

order O K1 K2 K4 K1 K3 K5 K2; white world ? H1 VT2 H2 VT3 H3  
1: koto (finger), pad (paper), clap · 3: bass (bass) · 4: shami (shami) · 5: frog, pon, block, shime · 6: bue (bue)

```
H1  E5l | E5l | E5l | E5l | E5l | E5l | E5l | E5l   (pace x0.78)
    void      mf E4 G4 A4 -:1 | · | · | E4 G4 A4 B4:.5 A4:.5 | · | · | E4* G4* A4* B4*:.5 A4*:.5
    with vpad @pad
VT2 Ev | Ev | Ev | Ev | Bv | Bv | Av | Ev | Ev   (pace x0.8)
    vsh       p B3:2 B3:2 | E4:3 - | · | B3 E4 F#4:.5 E4:.5 D4 | B3:3 - | · | A3:1.5 B3:.5 D4:2 | E4:4
    void      p · | · | (E5:2 D5:2) | · | · | (B4:2 A4:2)
    with vpad @pad
H2  E5l | E5l | E5l | E5l | E5l | E5l | E5l | E5l   (pace x0.78)
    void      mf E4 G4 A4 B4:.5 A4:.5 | G4 E4 - E4:.5 G4:.5 | · | · | E4* G4* A4* B4*:.5 A4*:.5
    with vpad @pad
VT3 Ev | Ev | Gv | Gv | Av | Av | Fv | Bv | Ev   (pace x0.8)
    void2     mp E4:.5 G4:.5 B4%:3 | · | D5:.5 B4:.5 A4%:3 | · | G4:.5 A4:.5 E4%:3 | · | F4:.5 E4:.5 C4:3 | B3:4
    vsh       pp · | · | · | -:2 G3 G3 | · | · | · | · | -:2 E3 B3
    with vpad @pad
H3  E5l | E5l | G | G | G | G | E5l   (pace x0.78)
    void      mf E4 G4 A4 B4:.5 A4:.5 | G4 E4 - E4:.5 G4:.5 | A4 B4 D5 B4:.5 A4:.5 | -:2 -:2
    with vpad @pad
O   E5 | E5 | E5 | E5
    shami+solo mf · | · | · | -:2 B3:.5 D4:.5 E4
    with clap, pon
K1  E5l | E5l | G | G | C | Am | Fp | E5l
    solo+shami mf E4 G4 A4 B4:.5 A4:.5 | G4 E4 - E4:.5 G4:.5 | A4 B4 D5 B4:.5 A4:.5 | B4:2 -:2 | E5 D5:.5 B4:.5 A4 G4 | A4 B4:.5 A4:.5 G4 E4 | F4 E4 F4 A4 | E4:2 -:2
    bue       mp · | -:2.5 B5':.5 B5':.5 -:.5 | · | -:.5 (D6:.5 E6:.5 D6:.5 B5) - | · | · | · | -:.5 (E6:.5 D6:.5 B5:.5) E5' -
    with pad @pad p, koto @wave, bass @b_walk, pon, block, frog, shime
K2  Am | Em | Am | Em | Cp | G | B | E5l
    solo+shami mf C5 B4:.5 A4:.5 C5 E5 | D5 B4 - B4:.5 D5:.5 | E5 D5:.5 C5:.5 A4 C5 | B4:2 -:2 | G4 E4:.5 G4:.5 C5 E5 | D5 B4 A4 G4 | F#4 A4 B4 D#5 | E5:2 -:2
    bue       mp (E5:2 A5 G5) | F#5%:3 - | (E5:2 D5 E5) | (E5%:2 F#5 G5) | (E5:2 G5 A5) | (B5:2 A5 G5) | (F#5:2 A5 B5) | E5' - E6' -
    with pad @pad p, koto @wave, bass @b_walk, pon, block, shime
K4  Am | D | G | C | Fp | Cp | B | Em   (pace x0.9)
    solo+shami mp E5:2 D5:.5 C5:.5 A4 | F#4:1.5 A4:.5 D5:2 | B4:2 A4:.5 B4:.5 G4 | E4:1.5 G4:.5 C5:2 | A4:2 C5:.5 A4:.5 F4 | E4:1.5 G4:.5 C5:2 | B4 A4:.5 F#4:.5 D#4 F#4 | E4:2 -:2
    bue       mp · | (A5:2 F#5:2) | · | (G5:2 E5:2) | · | (E5:2 G5:2) | (F#5:3 D#5) | E5%:3 -
    with pad @pad, koto @wave p, bass @b_long, pon
K3  E5l | Fl | E5l | Fl | Am | C | B | B   (pace x0.9)
    solo+shami mp E3 -:.5 F3:.5 E3 - | · | E3 -:.5 F3:.5 A3 - | · | A3:.5 B3:.5 C4 E4 - | G3:.5 B3:.5 D4 E4 - | F#4 -:.5 D#4:.5 B3 - | -:2 B3:.5 D#4:.5 F#4
    bue       p · | · | · | · | -:3 (E5:.5 F5:.5) | E5%:3 -
    with pad @pad p, bass @b_long, pon, block
K5  Em | Em | Am | Em | C | G | B | E5l   (pace x1.06)
    solo      mf E4' E4' G4:.5 A4:.5 B4 | p E5' E5' G5:.5 A5:.5 B5 | mf A4' A4' C5:.5 B4:.5 A4 | p B5' B5' A5:.5 G5:.5 E5 | mf E4:.5 G4:.5 C5 B4:.5 A4:.5 G4 | D4:.5 G4:.5 B4 A4:.5 G4:.5 D4 | D#4:.5 F#4:.5 A4 B4:.5 A4:.5 F#4 | E4' - E4' -
    shami     mf E4' E4' G4:.5 A4:.5 B4 | · | A4' A4' C5:.5 B4:.5 A4 | · | E4:.5 G4:.5 C5 B4:.5 A4:.5 G4 | D4:.5 G4:.5 B4 A4:.5 G4:.5 D4 | D#4:.5 F#4:.5 A4 B4:.5 A4:.5 F#4 | E4' - E4' -
    bue       mf · | E5' E5' G5:.5 A5:.5 B5 | · | B5' B5' A5:.5 G5:.5 E5 | · | · | · | - E6' - E6'
    with pad @pad p, koto @wave, bass @b_walk, pon, block, shime
```

**garden** · 13 beats at 208 · G major pentatonic · room: water

order N1 N2 N4 N5 N3 N6 N1 N2; white world ? H1 VG H2 VG3 H3  
1: koto (finger), pad (paper), riff (shami) · 3: bass (bass) · 4: mel (shaku), cluck · 5: pon, block, shime · 6: hi (koto), bue (bue), low (bass)

```
H1  Go | Go | Go | Go   (pace x0.62)
    void      mf D5 G4 D5 G4 D5 G4 D5 -:6 | · | D5 G4 D5 G4 D5 G4 D5 G4 G4 D5 A4 B4 G4
    with vpad @pad
VG  Gw | Gw | Ew | Cw | Gw | Gw
    void      p D5' G4' D5' G4' D5' G4' D5' G4' G4' D5' A4' B4' G4' | · | · | · | D5' G4' D5' G4' -:9
    far       p · | -:2 (B4:5 A4:4) -:2 | G4%:9 -:4 | · | · | -:2 (D5:4 B4:5) -:2
    with vpad @pad
H2  Go | Go | Go | Go   (pace x0.62)
    void      mf D5 G4 D5 G4 D5 G4 D5 G4 G4 D5 A4 B4 G4 | · | D5 G4 D5 G4 D5 G4 D5 -:6
    with vpad @pad
VG3 Gw | Gw | Cw | Cw | Gw | Gw | Ew | Gw
    void      mp D4 G4 B4%:4 -:7 | · | C4 G4 D5%:4 -:7 | · | B3 G4 D5%:4 -:7 | · | p -:8 D5' G4' D5' G4' -
    far       p · | (B4:6 D5:3) -:4 | · | (A4:6 G4:3) -:4 | · | D4%:9 -:4
    vrin      p · | · | · | · | · | · | · | D5:13
    with vpad @pad
H3  Go | Go | Go | Go   (pace x0.62)
    void      mf D5 G4 D5 G4 D5 G4 D5 -:6 | · | · | D5 G4 D5 G4 D5 G4 D5 G4 G4 D5 A4 B4 G4
    with vpad @pad
N1  Go | Em | Co | Do
    riff      mf D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 E5' G4 D5 G4 G4' D5 A4 B4' A4
    mel       mp · | (B4:4 A4:2) (G4:5) -:2 | (E5:4 D5:2) (B4:5) -:2 | (A4:4 B4:2) (A4%:5) -:2
    bue       p -:11 (D6 B5) | · | -:11 (E6 D6)
    with pad @pad p, koto @peck, bass @b_cut, block, pon, cluck, shime
N2  Em | Bo | Co | Do
    riff      mf E5 B4 E5 B4 E5' B4 E5 G4 G4' D5 A4 B4' G4 | D5 B4 D5 B4 D5' B4 D5 G4 G4' D5 A4 B4' A4 | E5 G4 E5 G4 E5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 A4 D5 A4 D5' A4 D5 G4 G4' D5 E5 D5' B4
    mel       mp (E5:4 D5:2) (E5:3 G5:2) E5:2 | (D5:4 B4:2) D5%:5 -:2 | (E5:4 D5:2) (C5:3 B4:2) A4:2 | (B4:4 A4:2) A4%:5 -:2
    bue       p · | -:9 (B5 D6 E6) D6' | · | -:9 (A5 B5 D6) E6'
    with pad @pad p, koto @peck, bass @b_cut, block, pon, cluck, shime
N4  Co | Go | Em | Do
    riff      p · | · | · | -:6 G4 G4' D5 A4 B4' A4 -
    mel       mf (G4:4 A4:2) (B4:5) -:2 | (D5:4 B4:2) (G4:5) -:2 | (B4:4 D5:2) (E5:5) -:2 | (D5:4 B4:2) A4%:5 -:2
    bue       p -:11 (D6 B5) | -:11 (A5 B5) | -:11 (D6 E6)
    hi        p -:6 B4:.5 D5:.5 G5 B5:3 -:2 | · | -:6 B4:.5 E5:.5 G5 B5:3 -:2
    with pad @pad, koto @peck p, bass @b_cut, block, cluck
N5  Em | Co | Go | Do | Em | Bo | Co | Do
    riff      p D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 E5' G4 D5 G4 G4' D5 A4 B4' A4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 E5' G4 D5 G4 G4' D5 A4 B4' A4
    mel       mf (B4:4 D5:2) (E5:5) -:2 | (G5:4 E5:2) (D5:5) -:2 | (B4:4 A4:2) (G4:5) -:2 | (A4:4 B4:2) (D5%:5) -:2 | (E5:4 D5:2) (B4:5) -:2 | (D5:4 B4:2) (G4:5) -:2 | (A4:4 B4:2) (C5:3 B4:2) A4:2 | (B4:4 A4:2) A4%:5 -:2
    hi        p · | -:6 B4:.5 D5:.5 G5 B5:3 -:2 | · | · | · | -:6 B4:.5 D5:.5 G5 D6:3 -:2
    bue       p · | · | -:11 (B5 D6) | E6:2 D6:2 -:9 | · | · | · | -:11 (D6 B5)
    with pad @pad, koto @peck, bass @b_cut, block, pon, cluck
N3  Go | Em | Co | Go
    riff      p D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4 | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4
    mel       mf (D5:2 G4:2 D5:2 G4%:3) -:4 | (D5:3 G4%:4) -:6 | (D5:2 G4:2 G4:2 D5:3 A4%:3) - | (B4:4 G4%:6) -:3
    low       mf (D3:2 G2:2 D3:2 G2:3) -:4 | D3:3 G2:4 -:6 | D3:2 G2:2 G2:2 D3:3 A2:3 - | B2:4 G2:6 -:3
    hi        mp -:10 D5 G5 B5 | -:8 G5:.5 A5:.5 B5 D6 E6:2 | · | -:9 {G4..G5}:2 -:2
    with pad @pad, koto @peck p, block, cluck
N6  Co | Go | Co | Do | Em | Bo | Co | Do
    riff      mp D5 G4 D5 G4 -:9 | · | D5 G4 D5 G4 D5' G4 -:7 | · | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 -:2 | · | D5 G4 D5 G4 D5' G4 D5 G4 G4' D5 A4 B4' G4
    mel       mp (E4:4 G4:2) (A4:5) -:2 | (B4:4 A4:2) (G4:5) -:2 | (E4:4 G4:2) (C5:5) -:2 | (B4:4 G4:2) (A4%:5) -:2 | (G4:4 B4:2) (E5:5) -:2 | (D5:4 B4:2) (G4:5) -:2 | (A4:4 G4:2) (E4:3 G4:2) A4:2 | (B4:4 A4:2) A4%:5 -:2
    with pad @pad, koto @peck p, bass @b_cut p, block, cluck
```

**finale** · 6 beats at 162 · E dorian · room: water

order G1 G2 G1 G3; white world VQ; loud: G1 G2 G1 G3, quiet: Q1 Q2 Q3  
1: koto (finger), pad (paper), mel (shaku), call (koto) · 2: wat (jar), moon (sho), big · 3: bass (bass), shime · 4: bue (bue) · 5: drop · 6: hi (koto) · 7: letter (jar)

```
VQ  
    void      p (D4 A4 B4%:4) | · | · | (F#4:2 E4%:4)
G1  Em | C | G | D | G | C | D | Em
    mel       f (B4:4 A4 B4) | (D5:3 B4:3) | (D5:4 E5 D5) | A4%:5 - | (G4:2 A4) (B4:2 D5) | (E5:4 G5:2) | (F#5:3 E5:2 D5) | E5%:5 -
    bue       mf (B5:4 A5 B5) | (D6:3 B5:3) | (D6:4 E6 D6) | A5%:4 (D6 E6) | (G5:2 A5) (B5:2 D6) | (E6:4 G6:2) | (F#6:3 E6:2 D6) | E6%:5 -
    hi        mp · | · | · | - A5:.5 B5:.5 D6 -:3 | · | · | · | - {E5..E6}:2 -:3
    with pad @pad, koto @flow, bass @b_row, big, shime, drop
G2  C | Em | G | A | Em | Bm | G | Em
    mel       f (E5:4 D5 E5) | (G5:3 E5:3) | (D5:4 B4 D5) | A4%:5 - | (B4:2 D5) (E5:2 G5) | (F#5%:4 E5:2) | (D5:3 B4:2 A4) | B4%:5 -
    bue       mf (E6:4 D6 E6) | (G6:3 E6:3) | (D6:4 B5 D6) | A5%:5 - | (B5:2 D6) (E6:2 G6) | (F#6%:4 E6:2) | (D6:3 B5:2 A5) | B5%:5 -
    letter    mp · | · | · | - A5 B5 E6 A6:2 | · | · | · | - B5 D6 E6 G6:2
    with pad @pad, koto @flow, bass @b_row, big, shime
G3  Am | Em | C | G | Am | Bm | C | D
    mel       mf (C5:3 B4:3) | (G4:3 B4:3) | (E5:4 D5 B4) | D5%:5 - | (C5:3 E5:3) | (F#5:3 D5:3) | (G5:4 E5 D5) | F#5%:5 -
    bue       mp - (A5 C6 E6:3) | - (G5 B5 E6:3) | · | - (B5 D6 G6:3) | - (A5 C6 E6:3) | - (B5 D6 F#6:3) | · | D6 A6 F#6' -:3
    with pad @pad, koto @wave, bass @b_row, big, shime
Q1  G | D | Bm | Em | C | G | Am | D   (pace x0.62)
    mel       mp · | (D4 A4:3 B4:2) | (F#4:4 E4:2) | · | · | (G4:2 A4 B4:3) | (A4:4 E4:2) | D4%:5 -
    call      mp D5 A5:3 B5:2 | · | · | D5 A5:3 B5:2 | E5:3 D5:3 | · | · | A4*:6
    wat       p B5:6 | · | · | · | G5:6
    moon      p [D5 F#5 A5]:6 | · | [D5 F#5 B5]:6 | [D5 G5 B5]:6 | [E5 G5]:6 | · | [E5 A5]:6 | [D5 A5]:6
    with pad @pad, koto @ripple p, bass @b_long
Q2  Em | C | G | D | Em | C | D | G   (pace x0.62)
    mel       mp (B4:4 A4 B4) | (G4:4 E4:2) | (D4 G4 B4:4) | A4%:5 - | (B4:4 D5:2) | (E5:4 D5:2) | (A4:3 B4 A4:2) | G4%:5 -
    wat       p E5:6 | · | · | A5:6 | · | · | · | D6:6
    moon      p [E5 G5 B5]:6 | · | [D5 G5 B5]:6 | [D5 F#5 A5]:6 | [E5 G5 B5]:6 | · | [D5 F#5 A5]:6 | [D5 G5]:6
    with pad @pad, koto @ripple p, bass @b_long
Q3  C | G | Am | Em | C | G | D | G   (pace x0.62)
    call      p · | D5*:3 B4*:3 | · | E5*:6 | · | B4*:3 D5*:3 | A4*:6
    mel       p · | · | · | · | -:3 (G4 A4 B4) | D5%:5 -
    wat       p G5:6 | · | E5:6 | · | G5:6 | · | A5:6 | D6:6
    moon      p [E5 G5 B5]:6 | [D5 G5 B5]:6 | [E5 G5 C6]:6 | · | [E5 G5 B5]:6 | · | [D5 F#5 A5]:6 | [D5 G5 B5]:6
    with pad @pad, koto @ripple p, bass @b_long
```

Chords (bass : pad): Em = E2 : G3 D4 B4 · Ev = E3 : E3 B3 · Gv = G2 : G3 D4 · Dv = D3 : D3 A3 · C = C3 : G3 B3 D4 E4 · Av = A2 : A3 E4 · Am = A2 : G3 C4 E4 · Cv = C3 : G3 C4 · Bv = B2 : F#3 B3 · G = G2 : G3 B3 D4 A4 · Fl = F2 : A3 C4 E4 · A = A2 : A3 C#4 E4 B4 · Bm = B2 : A3 D4 F#4 · Cl = C3 : G3 B3 E4 · Fp = F2 : F3 A3 C4 · B = B2 : A3 D#4 F#4 · E5 = E2 : E4 F#4 B4 · D = D3 : A3 D4 F#4 · Cp = C3 : G3 D4 E4 · Fv = F3 : F3 C4 · E5l = E2 : G3 B3 E4 · Go = G2 : G3 B3 D4 · Gw = G2 : G3 D4 · Ew = E3 : E3 B3 · Cw = C3 : G3 C4 · Co = C3 : G3 D4 E4 · Do = D3 : A3 D4 G4 · Bo = B2 : G3 B3 D4

### Act III, Lantern

**cablecar** · 4 beats at 116 · A major pentatonic · room: snow

order C1 C4 C2 C3 C1 C5 C6 C2; white world ? H1 VL H2 VN H3 VP  
1: pad (warm) · 2: bass (bass) · 3: box (box), shami (shami) · 4: koto (finger) · 5: suzu, block, brush, taiko, tin (kane) · 6: mel (shaku) · 7: letter (celesta)

```
H1  A | A | A | A | A | A | A | A   (pace x0.78)
    void      mf C#5 E5:.5 E5:.5 -:2 | · | · | C#5 E5:.5 E5:.5 E5 C#5 | · | · | C#5* E5*:.5 E5*:.5 E5* C#5*
    with vpad @pad
VL  Aw | Dw | Dw | Dw | Bw | Bw | Ew | Ew | Aw   (pace x0.8)
    void      mp C#5 E5:.5 A5:1.5 - | F#5:2 -:2 | · | · | D5 F#5:.5 B5:1.5 - | · | E5:1.5 C#5:.5 B4:2
    with vpad @pad
H2  A | Bm | Bm | Bm | A | A | A | A   (pace x0.78)
    void      mf C#5 E5:.5 E5:.5 E5 C#5 | D5 F#5:.5 F#5:.5 F#5 D5 | · | · | C#5* E5*:.5 E5*:.5 E5* C#5*
    with vpad @pad
VN  Aw | Aw | Fw | Fw | Dw | Dw | Ew | Ew   (pace x0.78)
    void2     mp A3 E4 A4:2 | · | F#3 C#4 E4:2 | · | D4 A4 C#5:2 | · | E3 B3 F#4:2 | -:2 E4:2
    void      p · | -:2 C#6 E6 | · | -:2 A5 C#6 | · | -:2 F#5 A5
    with vpad @pad
H3  A | Bm | AC | D | D | D | A   (pace x0.78)
    void      mf C#5 E5:.5 E5:.5 E5 C#5 | D5 F#5:.5 F#5:.5 F#5 D5 | E5 A5:.5 A5:.5 A5 E5 | F#5 A5 -:2
    with vpad @pad
VP  Aw | Aw | Fw | Fw | Dw | Ew | Ew | Aw   (pace x0.76)
    void      mp A5:1.5 C#6:.5 B5:2 | · | F#5:1.5 A5:.5 E5:2 | · | D5:1.5 F#5:.5 C#6:2 | B5:4
    void2     p A3:4 | -:2 E4:2 | F#3:4 | -:2 C#4:2 | D4:4 | E3:4 | -:2 B3:2
    with vpad @pad
C1  A | Bm | AC | D | E | Fm | EG | A5
    solo+box  mf C#5 E5:.5 E5:.5 E5 C#5 | D5 F#5:.5 F#5:.5 F#5 D5 | E5 A5:.5 A5:.5 A5 E5 | F#5 A5 B5:2 | G#5 B5:.5 B5:.5 B5 G#5 | A5 C#6:.5 C#6:.5 C#6 A5 | B5 E6:.5 D6:.5 C#6 B5 | A5:3 -
    mel       mp (E4:3 F#4) | (B4:3 A4) | (C#5:3 E5) | D5%:3 - | (B4:3 C#5) | (E5:3 C#5) | (E5:2 G#5:2) | A5%:3 -
    tin       p · | · | · | E6:4 | · | · | · | A5:4
    with shami @gear, pad @pad, bass @b_gear, block, brush, taiko
C4  A5 | EG | FG | E | D | AC | Bm | Es:2 E:2
    solo+box  mf E5:1.5 A5:.5 C#6:2 | B5:1.5 G#5:.5 E5:2 | A5:1.5 C#6:.5 E6:2 | D6:1.5 B5:.5 G#5:2 | F#5:1.5 A5:.5 D6:2 | C#6:1.5 A5:.5 E5:2 | D5:1.5 F#5:.5 B5:2 | A5:2 G#5:2
    mel       mp (C#5:2 E5:2) | (B4:3 D5) | C#5%:3 - | (B4:2 G#4:2) | (A4:3 D5) | E5%:3 - | (D5:2 B4:2) | B4%:3 -
    tin       p A5:4 | · | · | B5:4
    with shami @gear, pad @pad, bass @b_gear, block, brush, taiko
C2  Fm | Es | D | Ax | Bm | B7 | Es | E
    solo      mp C#6:2 A5:2 | B5:2 F#5:2 | A5:2 F#5:2 | E5:3 - | D5:2 F#5:2 | F#5:2 A5:2 | B5:2 A5 F#5 | G#5:3 -
    box       mf C#6:2 A5:2 | B5:2 F#5:2 | A5:2 F#5:2 | E5:3 - | D5:2 F#5:2 | F#5:2 A5:2 | B5:2 A5 F#5 | G#5:3 -
    mel       mp (A4:2 C#5 E5) | (D5:3 B4) | (C#5:2 A4 F#4) | (A4:3 C#5) | (B4 D5 F#5 A5) | (F#5:3 D#5) | (E5:3 F#5) | E5%:3 -
    letter    mp · | · | F#6:2 E6:2 | D6:2 C#6:2 | B5:2 A5:2 | F#5:4
    with shami @gear, pad @pad, bass @b_gear, block, brush, taiko
C3  D | D | AC | AC | D | D | Dm | E
    solo+box  mp F#5:4 | A5:3 C#6 | E5:4 | A5:3 B5 | F#5:4 | A5:2 D6 C#6 | B5:2 A5 F5 | E5:4
    mel       mp (D5:3 E5) | F#5%:3 - | (C#5:3 B4) | A4%:3 - | (D5:3 E5) | (F#5:2 A5:2) | (F5%:3 D5) | B4%:3 -
    with koto @pah, pad @pad, bass @b_long, suzu
C5  DM | FG | Bm | Es | DM | Dd | EG | A5
    solo+box  mp F#5:2 C#6:2 | A5:2 E5:2 | D5:2 B5:2 | A5:3 F#5 | F#5:2 A5:2 | A5:2 C6:2 | B5:2 D6:2 | C#6:3 -
    mel       mp (A4:3 C#5) | (E5%:3 C#5) | (F#4:2 B4:2) | D5%:3 - | (C#5:2 F#5:2) | (F#5:2 D#5:2) | (E5:2 B4:2) | A4%:3 -
    letter    p · | · | · | -:2 E6:2 | · | · | -:2 G#6:2 | E6:2 A6:2
    with koto @lace, pad @pad, bass @b_long, suzu
C6  A | A5 | D | DM | A | FG | Es | E
    solo+box  mf E6' C#6' A5' E5' | F#5' A5' B5' A5' | D6' A5' F#5' A5' | C#6' A5' F#5' E5' | E6' C#6' A5' E5' | F#5' A5' C#6' E6' | D6' B5' A5' F#5' | G#5' B5' E6':2
    mel       p · | (A4:3 E5) | D5%:4 | (C#5:3 F#4) | A4%:4 | · | (D5:2 B4:2) | B4%:3 -
    tin       p · | E6:4 | · | · | · | · | · | B5:4
    with shami @gear, pad @pad p, bass @b_gear, block
```

**shops** · 4 beats at 96 · A major pentatonic · room: snow

order L1 L2 L1 LX LK L1 L2 LX; white world ? H1 VM H2 VO H3 VL  
1: pad (warm) · 2: bass (bass) · 3: box (box) · 4: koto (finger) · 5: suzu, block, brush, taiko · 6: mel (shaku), bue (bue) · 7: letter (celesta)

```
H1  A | A | A | A | A | A | A | A   (pace x0.78)
    void      mf C#5 E5:.5 A5:.5 -:2 | · | · | C#5 E5:.5 A5:.5 - F#5:.5 E5:.5 | · | · | C#5* E5*:.5 A5*:.5 - F#5*:.5 E5*:.5
    with vpad @pad
VM  Aw | Aw | Fw | Fw | Fw | Dw | Dw | Aw   (pace x0.72)
    void      mp C#6:.75 B5:.75 A5:2.5 | · | · | F#5:1.25 E5:.75 C#5:2 | · | · | A5%:4
    void2     p · | -:2 A3 E4 | · | · | -:2 F#3 C#4 | · | · | -:2 A3:2
    with vpad @pad
H2  A | Fm | Fm | Fm | A | A | A | A   (pace x0.78)
    void      mf C#5 E5:.5 A5:.5 - F#5:.5 E5:.5 | C#5:.5 B4:.5 C#5 -:2 | · | · | C#5* E5*:.5 A5*:.5 - F#5*:.5 E5*:.5
    with vpad @pad
VO  Aw | Ew | Ew | Ew | Fw | Fw | Fw | Dw | Dw | Aw | Aw   (pace x0.8)
    far       mp (E5:3 C#5) | B4%:4 | · | · | (A4:3 B4) | C#5%:4 | · | · | (F#4:2 E4:2) | A4%:4
    void      p · | · | -:2 E6 B5 | · | · | · | -:2 C#6 A5 | · | · | · | A5 C#6 E6:2
    with vpad @pad
H3  A | Fm | Bm | Es | Es | Es | A   (pace x0.78)
    void      mf C#5 E5:.5 A5:.5 - F#5:.5 E5:.5 | C#5:.5 B4:.5 C#5 -:2 | D5 F#5:.5 B5:.5 - A5:.5 F#5:.5 | E5:.5 D5:.5 -:1 -:2
    with vpad @pad
VL  as in cablecar VL
L1  A | Fm | Bm | Es:2 E:2 | DM | AC | Bm:2 E:2 | A
    solo+box  mf C#5 E5:.5 A5:.5 - F#5:.5 E5:.5 | C#5:.5 B4:.5 C#5 -:2 | D5 F#5:.5 B5:.5 - A5:.5 F#5:.5 | E5:.5 D5:.5 E5 -:2 | C#6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | A5:.5 F#5:.5 E5 F#5:.5 E5:.5 C#5 | B4 C#5:.5 D5:.5 D#5:.5 E5:.5 F#5 | A5:2 -:2
    bue       mp · | -:2 (E5:.5 F#5:.5) E5' | · | -:2 (F#5:.5 G#5:.5) B5' | · | · | · | -:1.5 (E5:.5 F#5:.5 A5:.5) C#6'
    with pad @pad, koto @pah, bass @b_oom, suzu, block, brush, taiko
L2  DM | Cs | Fm | B7 | Bm | Dm | AC | Es
    solo      mp F#5:1.5 E5:.5 F#5 A5 | G#5:2 F5:2 | F#5:1.5 E5:.5 C#5 E5 | D#5:2 F#5:2 | D5:1.5 E5:.5 F#5 B5 | A5:2 F5:2 | E5:1.5 C#5:.5 E5 A5 | B5:3 -
    mel       mf (F#5:1.5 E5:.5 F#5 A5) | (G#5%:2 F5:2) | (F#5:1.5 E5:.5 C#5 E5) | (D#5%:2 F#5:2) | (D5:1.5 E5:.5 F#5 B5) | (A5%:2 F5:2) | (E5:1.5 C#5:.5 E5 A5) | B5%:3 -
    box       p -:2 A5:.5 F#5:.5 E5 | -:2 B5:.5 G#5:.5 F5 | -:2 A5:.5 F#5:.5 C#5 | -:2 A5:.5 F#5:.5 D#5 | -:2 D6:.5 B5:.5 F#5 | -:2 D6:.5 B5:.5 A5 | -:2 C#6:.5 A5:.5 E5 | E5:.5 F#5:.5 G#5:.5 B5:.5 C#6:.5 D6:.5 E6
    with pad @pad, koto @pah, bass @b_oom, suzu, block, brush, taiko
LX  DM | Ax | Bm | Fm | D | Ax | Bm:2 E:2 | A
    solo      mp A4:2 C#5:2 | E5:3 C#5 | D5:2 E5:2 | C#5:3 - | A4:2 C#5 D5 | E5:3 F#5 | D5:2 B4:2 | A4:3 -
    letter    mf F#6:3 E6 | D6:3 C#6 | B5:3 A5 | F#5:4 | F#6:3 E6 | D6:3 C#6 | B5:3 B5 | C#6:4
    mel       mp (A4:2 C#5:2) | (E5%:3 C#5) | (D5:2 E5:2) | C#5%:3 - | (A4:2 C#5 D5) | (E5%:3 F#5) | (D5:2 B4:2) | A4%:3 -
    box       p -:1.5 C#5':.5 E5' - | -:1.5 E5':.5 A5' - | -:1.5 F#5':.5 B5' - | -:1.5 C#5':.5 A5' - | -:1.5 C#5':.5 E5' - | -:1.5 E5':.5 A5' - | -:1.5 F#5':.5 G#5' -
    with pad @pad, koto @pah, bass @b_oom, suzu, block, brush, taiko
LK  A | EG | Fm | AC | D | AC | Bm | Es   (pace x0.9)
    solo      mp E5 A5 C#6 B5 | E5 G#5 B5:2 | C#5 F#5 A5 G#5 | C#5 E5 A5:2 | F#5 A5 D6 C#6 | E5 A5 C#6:2 | D5 F#5 B5 A5 | A5 F#5 E5:2
    box       mf E5 A5 C#6 B5 | E5 G#5 B5:2 | C#5 F#5 A5 G#5 | C#5 E5 A5:2 | F#5 A5 D6 C#6 | E5 A5 C#6:2 | D5 F#5 B5 A5 | A5 F#5 E5:2
    mel       p · | · | (A4:2 C#5:2) | (E5%:3 D5) | (C#5:3 A4) | (C#5:2 E5:2) | (F#5:2 E5 D5) | B4%:3 -
    with pad @pad, bass @b_long, suzu
```

**robot** · 4 beats at 76 · A major pentatonic · room: room

order R1 R2 R1 R3 R2; white world VR  
1: heart · 2: pad (warm), bass (bass), wood (wood) · 3: box (box), shami (shami) · 5: block, brush, tin (kane), kane · 6: mel (shaku) · 7: letter (celesta)

```
VR  
R1  A | A | D | D | Bm | E | A | A
    wood      mf C#5' E5' - A5' | · | D5' F#5' - A5' | · | B4' D5' - F#5' | E5' G#5' - B5' | A5' E5' - C#5' | A4' -:3
    box       mp · | C#6':.5 C#6':.5 - E6' - | · | D6':.5 D6':.5 - F#6' - | -:3 B5' | -:3 E6' | -:3 A5' | - C#6':.5 E6':.5 A6' -
    tin       mp - E6' - - | - - E6' - | - F#6' - - | - - F#6' - | - D6' - - | - B5' - - | - E6' - - | A5' -:3
    with heart, shami @bot, bass @b_bot, pad @pad p, block, brush, kane
R2  Fm | D | Ax | Bm | Fm | D | Bm:2 E:2 | A
    wood      mp A4' C#5' - F#5' | A4' D5' - F#5' | A4' B4' - E5' | F#4' B4' - D5' | A4' C#5' - F#5' | A4' D5' - F#5' | B4' D5' G#4' B4' | A4' -:3
    mel       mf (C#5:2 E5:2) | F#5%:3 E5 | (B4:2 C#5 E5) | F#5%:3 - | (C#5:2 E5:2) | (F#5:2 A5:2) | (F#5 E5 D5 B4) | A4%:3 -
    box       mp -:3 C#6' | -:3 D6' | -:3 E6' | -:3 B5' | -:3 C#6' | -:3 A5' | · | - C#6':.5 E6':.5 A6' -
    letter    mp F#6:2 E6:2 | · | D6:2 C#6:2 | B5:2 A5:2 | F#5:4
    with heart, shami @bot, bass @b_bot, pad @pad, block, brush, kane
R3  A5 | FG | A5 | FG | D | B7 | Es | E
    wood      p E5' A5' - B5' | · | E5' A5' - C#6' | · | F#5' A5' - D6' | D#5' F#5' - A5' | E5':.5 F#5':.5 A5' B5' - | E5' G#5' - B5'
    box       p · | E6' A6' - B6' | · | E6' A6' - C#7' | · | · | -:2 - B5' | - B5':.5 D6':.5 E6' -
    mel       mp · | · | · | · | (A4:2 D5:2) | (C#5:2 B4:2) | (B4:2 D5:2) | B4%:3 -
    tin       p - B5' - E6' | · | - B5' - E6'
    with heart, pad @pad p, bass @b_long p, brush
```

**market** · 3 beats at 112 · A major pentatonic · room: snow

order X1 X2 X4 X5 X1 X3 X2 X6; white world ? H1 VX H2 VX3 H3  
1: pad (warm) · 2: bass (bass) · 3: box (box) · 4: koto (finger) · 5: suzu, brush, taiko · 6: mel (shaku), bue (bue) · 7: letter (celesta), bow (bow)

```
H1  A | A | A | A | A | A | A | A   (pace x0.78)
    void      mf E5:2 C#5 | · | · | E5:2 C#5 | · | · | E5*:2 C#5*
    with vpad @pad
VX  Aw | Ew | Ew | Ew | Fw | Fw | Fw | Fw | Dw | Aw | Aw | Aw   (pace x0.75)
    void      mp E5:2 C#5 | B4:3 | · | · | A4:2 C#5 | E5:3 | · | · | F#5:2 D5 | E5:3
    with vpad @pad
H2  A | EG | EG | EG | A | A | A | A   (pace x0.78)
    void      mf E5:2 C#5 | B4:2 E5 | · | · | E5*:2 C#5*
    with vpad @pad
VX3 Aw | Aw | Aw | Aw | Fw | Fw | Fw | Fw | Dw | Ew | Ew | Aw   (pace x0.75)
    void2     mp A3 E4 A4 | C#5:3 | · | · | F#3 C#4 E4 | A4:3 | · | · | D4 A4 F#5 | E5:3
    void      p · | · | A5:2 E5 | · | · | · | E5:2 C#5 | · | · | · | B5:2 A5
    with vpad @pad
H3  A | EG | Fm | AC | D | AC | Bm | E | E | E | A   (pace x0.78)
    void      mf E5:2 C#5 | B4:2 E5 | A4:2 C#5 | E5:3 | F#5:2 D5 | E5:2 C#5 | D5 C#5 B4 | G#4:2 -:1
    with vpad @pad
X1  A | EG | Fm | AC | D | AC | Bm | E | A | EG | Fm | Cs | D | Dm | AC | E
    solo+box  mf E5:2 C#5 | B4:2 E5 | A4:2 C#5 | E5:3 | F#5:2 D5 | E5:2 C#5 | D5 C#5 B4 | G#4:2 B4 | E5:2 C#5 | B4:2 E5 | C#5:2 A5 | G#5:3 | F#5:2 A5 | F5:2 A5 | E5:2 C#5 | B4:3
    mel       mp · | · | · | (E4 A4 C#5) | (D5:2 A4) | (C#5:2 A4) | (F#4:2 A4) | G#4%:2 - | · | (B4:2 G#4) | (A4:2 C#5) | F5%:3 | (A5:2 F#5) | (A5:2 F5) | (E5:2 A4) | G#4%:2 -
    with pad @pad, bow @pad p, koto @waltz, bass @b_w, suzu, brush, taiko
X2  DM | Ax | Bm | Fm | Bm | E | A | A | DM | Ax | Bm | Fm | Bm | Dm | A | Es
    solo+box  mf F#5:2 E5 | D5:2 C#5 | B4:2 A4 | F#4:3 | B4 C#5 D5 | E5:2 G#5 | A5:3 | · | F#5:2 E5 | D5:2 C#5 | B4:2 A4 | C#5:3 | D5 E5 F#5 | F5:2 D5 | E5:3
    letter    mf F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:3 | · | · | · | · | F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:3 | · | · | · | E6 A6 B6
    mel       mp (A4:2 C#5) | (E5%:2 A4) | (F#4:2 D5) | C#5%:3 | (F#4:2 B4) | (B4:2 D5) | (C#5:2 B4) | A4%:2 - | (A4:2 F#4) | (E5:2 A4) | (D5:2 F#4) | A4%:3 | (F#4:2 B4) | (A4:2 B4) | C#5%:3 | B4%:2 -
    with pad @pad, bow @pad, koto @lace, bass @b_w, suzu, brush, taiko
X4  D | D | AC | AC | Bm | E | A | A | D | Dm | AC | Fm | Bm | Es | E | A
    solo+box  mf F#5 A5:2 | D6 A5:2 | E5 A5:2 | C#6 B5 A5 | D5 F#5:2 | B5 A5 G#5 | A5:2 E5 | C#5:3 | F#5 A5:2 | F5 A5:2 | E5 C#6:2 | B5 A5 F#5 | D5 F#5:2 | E5 F#5 A5 | G#5 B5:2 | A5:2 -
    mel       mp · | · | · | (E4 A4 C#5) | D5%:3 | (B4:2 D5) | C#5%:3 | · | (A4:2 F#4) | (A4:2 B4) | (A4:2 C#5) | C#5%:3 | (B4:2 D5) | (D5:2 B4) | (B4:2 D5) | C#5%:2 -
    bue       p · | · | · | · | · | · | -:1 (A5:.5 B5:.5) C#6' | -:1 (E6:.5 C#6:.5) A5' | · | · | · | · | · | · | · | -:1 (E6:.5 F#6:.5) A6'
    with pad @pad, bow @pad p, koto @waltz, bass @b_w, suzu, brush, taiko
X5  Fm | Fm | D | D | Bm | Bm | Cs | Cs | Fm | AC | D | Dm | AC | B7 | Es | E
    solo+box  mp C#5:2 F#5 | A5:2 G#5 | F#5:3 | A5 F#5 D5 | B4:2 D5 | F#5:2 E5 | F5:3 | C#5:2 - | C#5:2 F#5 | A5:2 B5 | A5:2 F#5 | F5:2 D5 | E5:2 A5 | D#5:2 F#5 | E5 F#5 A5 | G#5:3
    mel       p · | · | (A4:2 D5) | F#4%:3 | (F#4:2 B4) | D5%:3 | (C#5:2 B4) | G#4%:2 - | (A4:2 C#5) | (C#5:2 E5) | (D5:2 A4) | (A4:2 B4) | (C#5:2 E5) | (B4:2 A4) | (B4:2 D5) | B4%:3
    letter    p · | · | · | · | · | · | · | G#5 B5 C#6 | · | · | · | · | · | · | · | E6 B5 G#5
    with pad @pad, bow @pad, koto @lace, bass @b_w, suzu
X3  Fm | Cs | Fm | B7 | D | A | Bm | Es:1 E:2
    solo+box  mp A5:2 F#5 | G#5:2 F5 | F#5:2 C#5 | D#5:3 | F#5:2 A5 | C#6:2 A5 | B5:2 F#5 | A5 G#5:2
    mel       mp (C#5:2 A4) | (B4:2 G#4) | (A4:2 C#5) | (B4:2 A4) | (A4:2 C#5) | (E5:2 C#5) | (D5:2 B4) | (A4 G#4%:2)
    with pad @pad, koto @waltz, bass @b_w, suzu, taiko
X6  A5 | FG | D | DM | AC | B7 | Es | E | A | Dm | A | A   (pace x0.84)
    solo+box  mf E5 A5 B5 | C#6:2 A5 | F#5 A5 B5 | A5:3 | E5 A5 B5 | A5:2 F#5 | E5 F#5 A5 | B5:3 | C#6 B5 A5 | A5:2 F5 | E5:2 C#5 | A4:3
    mel       p · | · | (A4:2 D5) | C#5%:3 | · | (D#5:2 B4) | (B4:2 D5) | (D5:2 G#4) | (A4:2 E5) | (D5:2 B4) | (C#5:2 A4) | E4%:3
    with pad @pad, bow @pad p, bass @b_w p, suzu
```

Chords (bass : pad): A = A2 : C#4 E4 F#4 B4 · Aw = A2 : A3 E4 · Dw = D3 : D3 A3 · Bw = B2 : F#3 B3 · Ew = E3 : E3 B3 · Bm = B2 : A3 D4 F#4 · Fw = F#2 : F#3 C#4 · AC = C#3 : A3 C#4 E4 · D = D3 : A3 D4 F#4 · E = E2 : G#3 D4 F#4 · Fm = F#2 : A3 C#4 E4 · EG = G#2 : B3 D4 E4 · A5 = A2 : A3 E4 B4 · FG = F#2 : A3 E4 · Es = E2 : A3 D4 F#4 · Ax = A2 : A3 B3 E4 · B7 = B2 : A3 D#4 F#4 · Dm = D3 : B3 D4 F4 · DM = D3 : A3 C#4 F#4 · Dd = D#3 : A3 C4 F#4 · Cs = C#3 : G#3 B3 F4

### Act IV, Summit

**seasons** · 4 beats at 84 · D major pentatonic over A · room: summit

order Y1 Y2 Y1 Y3 Y2 Y3; white world ? H1 VS H2 VT H3 VV  
1: pad (warm), spring (koto), summer (bue), autumn (bass), winter (box), winterS (bow) · 2: sho (sho) · 3: springK (finger), summerD, autumnD, winterD

```
H1  D | D | D | D | D | D | D | D   (pace x0.78)
    void      mf F#5:1.5 E5:.5 -:2 | · | · | F#5:1.5 E5:.5 D5 B4 | · | · | F#5*:1.5 E5*:.5 D5* B4*
    with vpad @pad
VS  Aw | Aw | Dw | Dw | Dw | Ew | Ew | Dw | Aw   (pace x0.85)
    void2     mp A3 E4 A4*:2 | · | D4 F#4 B4*:2 | · | · | E4 B4 E5*:2 | · | D4 A4:3
    vrin      p · | E5:4 | · | · | A5:4 | · | · | · | D5:4
    with vpad @pad
H2  D | Ea | Ea | Ea | D | D | D | D   (pace x0.78)
    void      mf F#5:1.5 E5:.5 D5 B4 | A4:3 B4 | · | · | F#5*:1.5 E5*:.5 D5* B4*
    with vpad @pad
VT  Dw | Bw | Bw | Bw | Aw | Dw | Dw | Dw | Ew | Aw   (pace x0.85)
    void      mp (F#4:2 A4:2) | B4%:4 | · | · | (A4 B4 E5:2) | D5%:4 | · | · | (B4:2 A4:2) | E4%:4
    void2     p · | · | -:1 F#4 B4 D5 | · | · | · | -:1 A4 D5 E5 | · | · | -:2 A3 E4
    with vpad @pad
H3  D | Ea | D | A | A | A | D   (pace x0.78)
    void      mf F#5:1.5 E5:.5 D5 B4 | A4:3 B4 | D5:1.5 E5:.5 F#5 A5 | -:3 -
    with vpad @pad
VV  Dw | Dw | Aw | Aw | Bw | Dw | Ew | Ew | Aw   (pace x0.85)
    vrin      p D5:4 | · | · | A5:4 | · | · | E5:4
    void      mp · | (D4:3 E4) | A4%:4 | · | (B4:3 A4) | F#4%:4 | · | (E4:3 D4) | E4%:4
    with vpad @pad
Y1  D | Ea | D | A | Bm | Bm | Ea | D
    spring    mf F#5:1.5 E5:.5 D5 B4 | A4%:3 B4 | D5:1.5 E5:.5 F#5 A5 | E5%:3 - | F#5:1.5 E5:.5 D5 E5 | B4:2 A4 F#4 | A4 B4 D5 F#5 | D5%:3 -
    summer    mf · | - (A5:.5 B5:.5 D6 B5) | A5%:3 - | - (B5:.5 A5:.5 F#5 A5) | · | - (D6:.5 B5:.5 A5 B5) | F#5%:3 - | - (A5:.5 B5:.5) D6' -
    autumn    mf D3:1.5 A3:.5 F#3 A3 | B3:2 A3 F#3 | D3:1.5 A3:.5 D4 A3 | B3:2 A3 E3 | B2:1.5 F#3:.5 B3 A3 | F#3:2 D3 F#3 | E3:1.5 B3:.5 A3 F#3 | D3%:3 -
    winter    mf A6:2 F#6:2 | E6:4 | D6:2 F#6:2 | E6:4 | F#6:2 D6:2 | B5:4 | E6:2 B5:2 | A5:4
    winterS   mp D3:4 | E3:4 | F#3:4 | E3:4 | D3:4 | D3:4 | E3:4 | D3:4
    with pad @pad, sho @pad p, springK @flow p, summerD, autumnD, winterD
Y2  D | Bm | D | Ea | Bm | Ea | A | D
    spring    mf A5:2 F#5 E5 | F#5:1.5 A5:.5 B5:2 | A5 F#5 E5 D5 | B4%:3 - | D5:1.5 E5:.5 F#5 D5 | E5:2 D5 B4 | A4 B4 D5 E5 | A4%:3 -
    summer    mf (D6:.5 B5:.5 A5:3) | · | - (F#5:.5 A5:.5 B5 D6) | A5%:3 - | · | (B5:.5 A5:.5 B5 D6:2) | · | - (E6:.5 D6:.5 B5 A5)
    autumn    mf D3:1.5 A3:.5 B3 A3 | B2:1.5 F#3:.5 A3 F#3 | D3:1.5 F#3:.5 A3 B3 | E3:2 B3 A3 | B2:1.5 D3:.5 F#3 A3 | E3:2 F#3 A3 | A2:1.5 E3:.5 A3 B3 | D3%:3 -
    winter    mf F#6:4 | D6:2 B5:2 | A5:2 D6:2 | E6:4 | F#6:2 A6:2 | B5:4 | E6:2 D6:2 | A5:4
    winterS   mp D3:4 | D3:4 | D3:4 | E3:4 | D3:4 | E3:4 | E3:4 | D3:4
    with pad @pad, sho @pad p, springK @flow p, summerD, autumnD, winterD
Y3  G | D | Em | Bm | G | D | Ea | A   (pace x0.96)
    spring    mf B4:1.5 D5:.5 G5 A5 | F#5%:3 - | E5:1.5 G5:.5 A5 B5 | F#5%:3 - | B5:1.5 A5:.5 G5 D5 | F#5:2 E5 D5 | B4 D5 E5 B4 | E5%:3 -
    summer    mf · | - (A5:.5 B5:.5 D6 A5) | B5%:3 - | - (D6:.5 B5:.5 F#5 A5) | · | - (D6:.5 E6:.5 D6 A5) | B5%:3 - | - (B5:.5 D6:.5 E6:2)
    autumn    mf D3:1.5 G3:.5 B3 G3 | D3:1.5 A3:.5 F#3 D3 | E3:1.5 B3:.5 G3 B3 | F#3:2 D3 B2 | G3:1.5 D3:.5 B3 G3 | F#3:2 A3 D3 | E3:1.5 A3:.5 B3 D4 | E3%:3 -
    winter    mf B6:2 G6:2 | F#6:4 | G6:2 E6:2 | D6:4 | G6:2 B6:2 | A6:4 | E6:2 B5:2 | E6:4
    winterS   mp D3:4 | D3:4 | E3:4 | D3:4 | D3:4 | D3:4 | E3:4 | E3:4
    with pad @pad, sho @pad p, springK @flow p, summerD, autumnD, winterD
```

**steles** · 4 beats at 60 · D major pentatonic over A · room: summit

order Q1 Q2 U1 Q1 UK Q2 UL; white world ? H1 VS H2 VV H3 VW  
1: pad (warm) · 2: sho (sho), low (bass) · 3: koto (finger), cel (celesta) · 4: mel (shaku) · 5: bass (bass), bell (bonsho), far · 6: echo (celesta), hi (koto), chime (furin) · 7: letter (rin)

```
H1  A | A | A | A | A | A | A | A   (pace x0.78)
    void      mf A5:2 B5:2 | · | · | A5:2 B5:2 | · | · | A5*:2 B5*:2
    with vpad @pad
VS  as in seasons VS
H2  A | D | D | D | A | A | A | A   (pace x0.78)
    void      mf A5:2 B5:2 | D6:4 | · | · | A5*:2 B5*:2
    with vpad @pad
VV  as in seasons VV
H3  A | D | Bm | D | D | D | A   (pace x0.78)
    void      mf A5:2 B5:2 | D6:4 | B5:2 A5:2
    with vpad @pad
VW  Bw | Bw | Bw | Ew | Dw | Dw | Dw | Aw   (pace x0.85)
    void      mp (B4 F#5%:3) | · | · | (E5:2 D5 B4) | A4%:4
    void2     p · | · | -:1 F#4 B4*:2 | · | · | · | -:1 D4 A4*:2
    with vpad @pad
Q1  A | D | Bm | D | Ea | D | Bm | D
    solo+cel  mf A5:2 B5:2 | D6:4 | B5:2 A5:2 | F#5:4 | E5:2 F#5:2 | A5:4 | B5 A5 F#5 E5 | F#5:4
    low       mf B3:2 A3:2 | F#3:4 | A3:2 B3:2 | D4:4 | E4:2 D4:2 | B3:4 | A3 B3 D4 E4 | D4:4
    mel       p · | -:2 (A4 B4) | D5%:3 - | -:2 (B4 A4) | G4%:3 - | -:2 (D5 E5) | (D5:2 B4:2) | A4%:3 -
    bell      p · | · | · | · | A3:4
    with pad @pad, sho @pad p, koto @still p
Q2  Bm | D | Ea | A | D | Bm | Ea | A
    solo+cel  mf F#5 A5 B5:2 | D6:2 B5:2 | A5 B5 E5:2 | A5:4 | F#5 E5 D5:2 | F#5:2 A5:2 | B5 A5 F#5 A5 | E5:4
    low       mf D4 B3 A3:2 | F#3:2 A3:2 | B3 A3 E4:2 | B3:4 | D4 E4 F#4:2 | D4:2 B3:2 | A3 B3 D4 B3 | E4:4
    mel       p -:2 (D5 F#5) | B4%:3 - | -:2 (G4 A4) | B4%:3 - | -:2 (A4 D5) | B4%:3 - | -:2 (D5 B4) | A4%:3 -
    with pad @pad, sho @pad p, koto @still p, far
U1  D | G | D | A | Bm | Ea | G | A
    solo      mf A4 E5%:3 | D5:1.5 E5:.5 B4:2 | A4%:4 | · | B4 F#5%:3 | E5:1.5 F#5:.5 D5:2 | B4:2 E5:2 | A4%:4
    mel       mf (A4 E5%:3) | (D5:1.5 E5:.5 B4:2) | A4%:3 - | · | (B4 F#5%:3) | (E5:1.5 F#5:.5 D5:2) | (B4:2 E5:2) | A4%:3 -
    echo      mp · | · | A5 E6:3 | D6:1.5 E6:.5 B5:2 | · | · | B5 F#6:3 | E6:1.5 F#6:.5 D6:2
    bell      p A3:4
    with pad @pad, sho @pad p, koto @sweep, bass @b_long
UK  A | D | G | Em | C | G | Ea | A   (pace x0.92)
    solo+hi   mf A4* E5*:3 | {D4..A5}:2 F#5:2 | [D4 G4 B4]:2 A4 G4 | E4%:4 | [C4 E4 G4] E5:3 | D5:1.5 B4:.5 A4 G4 | {E6..B4}:2 A4 B4 | E4*:4
    chime     p · | · | · | D7:.5 A6:1.5 B6:2 | · | · | · | E7 B6:3
    with pad @pad p, sho @pad pp, bass @b_long p
UL  D | Bm | Em | Em | D | Bm | Ea | A   (pace x0.95)
    solo      mp · | · | E5:3 D5 | B4%:4 | · | · | E5:2 F#5 E5 | A4%:4
    letter    mf D5 A5:2 B5 | F#5:2 E5:2 | · | · | D5 A5:2 B5 | F#5:2 E5:2
    mel       mp · | · | (E5:3 D5) | B4%:3 - | · | · | (E5:2 F#5 E5) | A4%:3 -
    bell      mp D3:4 | · | · | · | D3:4
    with pad @pad, sho @pad p, koto @still, bass @b_long, far
```

**elders** · 4 beats at 70 · D major pentatonic over A · room: summit

order E3 E4 E2 E1 E3; white world ? H1 VV H2 VW H3 VT; apart: ? EA EA2 EA3 EA4, nearer: ? EB EB2 EB3 EB4, together: E3 E4 E2 E1 E3; from layer 1: ? EA EA2 EA3 EA4, 3: ? EB EB2 EB3 EB4, 6: E3 E4 E2 E1 E3  
1: pad (warm), stone (koto), water (shaku), lamp (box) · 2: sho (sho), stoneB · 4: waterD · 5: koto (finger), bass (bass) · 6: lampS, shami (shami) · 7: letter (rin), bow (bow)

```
H1  D | D | D | D | D | D | D | D   (pace x0.78)
    void      mf E4:1.5 E4:.5 -:2 | · | · | E4:1.5 E4:.5 F#4 E4 | · | · | E4*:1.5 E4*:.5 F#4* E4*
    with vpad @pad
VV  as in seasons VV
H2  D | Bm | Bm | Bm | D | D | D | D   (pace x0.78)
    void      mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | · | · | E4*:1.5 E4*:.5 F#4* E4*
    with vpad @pad
VW  as in steles VW
H3  D | Bm | G | A | A | A | D   (pace x0.78)
    void      mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 -:3
    with vpad @pad
VT  as in seasons VT
E3  D | Bm | G | A | D | Bm | Ea | D   (pace x1.03)
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    lamp      mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | G5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 G5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 G5:.5 G#5:.5 A5:.5 B5 | D6:2 -:2
    letter    mp D4:4 | A4:4 | B4:4 | F#4:4 | E4:4
    with stoneB, waterD, lampS, shami @bon, koto @walk p, pad @pad, sho @pad p, bow @pad p, bass @b_step
E4  Em | D | G | Bm | Em | D | Ea | A   (pace x0.96)
    stone     mf E4:1.5 E4:.5 G4 E4 | D4 A3:3 | · | -:3 B3 | · | · | D4 E4:.5 D4:.5 B3:2 | A3:4
    water     mp · | · | (B4:2 D5 E5) | F#5%:3 - | · | · | (F#5:2 E5 D5) | E5%:3 -
    lamp      mp · | -:3 A5':.5 F#5':.5 | · | · | G5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 F#5:.5 A5 -:2 | B4 D5:.5 E5:.5 F#5:.5 A5:.5 B5 | A5:2 -:2
    with stoneB, koto @walk p, pad @pad, sho @pad p, bow @pad p, bass @b_step, waterD
E2  D | Bm | G | A | D | Bm | Ea | D
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    stone     p · | · | · | -:2 A3' A3' | · | · | · | -:2 A3' E4'
    lamp      p · | · | · | -:2 A5':.5 G5':.5 A5' | · | · | · | -:2 F#5' A5'
    with waterD, koto @walk p, pad @pad, sho @pad p, bass @b_step
E1  D | Bm | G | A | D | Bm | Ea | D
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    water     p · | · | · | · | · | · | · | -:2 (E5 F#5)
    with stoneB, pad @pad, sho @pad p, bass @b_long
EA  A | A | A | A | A | A | A | A
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    lamp      mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | A5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 A5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 A5:.5 A5:.5 A5:.5 B5 | D6:2 -:2
    with pad @pad p
EA2 A | A | A | A | A | A | A | A
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    with pad @pad p
EA3 A | A | A | A | A | A | A | A
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    lamp      mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | A5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 A5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 A5:.5 A5:.5 A5:.5 B5 | D6:2 -:2
    with pad @pad p
EA4 A | A | A | A | A | A | A | A
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    lamp      mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | A5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 A5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 A5:.5 A5:.5 A5:.5 B5 | D6:2 -:2
    stone     p · | · | -:2 A3 A3 | · | · | · | E4:1.5 E4:.5 -:2
    with pad @pad p
EB  D | Bm | G | A | D | Bm | Ea | D
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    lamp      mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | G5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 G5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 G5:.5 G#5:.5 A5:.5 B5 | D6:2 -:2
    with pad @pad, sho @pad p, stoneB
EB2 D | Bm | G | A | D | Bm | Ea | D
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    lamp      p · | · | · | -:1 A5':.5 G5':.5 A5' - | · | · | · | -:1 F#5' A5' -
    with pad @pad, sho @pad p, stoneB
EB3 D | Bm | G | A | D | Bm | Ea | D
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    lamp      mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | G5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 G5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 G5:.5 G#5:.5 A5:.5 B5 | D6:2 -:2
    stone     p · | · | · | -:2.5 A3' A3':.5 | · | · | · | -:2.5 A3' E4':.5
    with pad @pad, sho @pad p
EB4 D | Bm | G | A | D | Bm | Ea | D
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    lamp      mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | G5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 G5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 G5:.5 G#5:.5 A5:.5 B5 | D6:2 -:2
    water     p · | · | (E5:2 D5 E5) | B4%:3 - | · | · | (F#5:2 E5 D5) | B4%:3 -
    with pad @pad, sho @pad p, stoneB
```

**tree** · 3 beats at 63 · D major pentatonic over A · room: summit

order Z1 Z2; white world ? VZ VZ2 VZ3  
1: pad (warm), box (box) · 2: sho (sho), koto (finger) · 3: mel (shaku) · 4: bass (bass) · 5: bell (bonsho), far, bow (bow) · 6: cel (celesta)

```
VZ  Dw | Dw | Dw | Dw | Dw | Bw | Bw | Ew | Ew | Aw
    void      mp (D4 A4 B4) | · | · | · | (D4 A4 B4) | F#4%:3
    with vpad @pad
VZ2 Dw | Dw | Dw | Ew | Ew | Ew | Bw | Bw | Aw | Aw
    void2     p D4 A4 B4 | · | · | E4 B4 D5 | · | · | F#4:2 A4 | · | E4:3
    vrin      p · | · | A5:3 | · | · | · | · | D5:3
    with vpad @pad
VZ3 Aw | Dw | Dw | Dw | Bw | Ew | Ew | Ew | Dw | Aw | Aw | Aw
    void      mp (A4:2 B4) | D5%:3 | · | · | (F#5:2 E5) | B4%:3 | · | · | (D5 B4 A4) | E4%:3
    void2     p · | · | - D4 A4 | · | · | · | - E4 B4 | · | · | · | - A3 E4
    with vpad @pad
Z1  D | D | G | G | Bm | Bm | Em | Em | D | D | G | G | Em | Em | A | A
    box       mp D5 A5 B5 | · | D5 A5 B5 | · | D5 A5 B5 | · | D5 A5 B5 | · | D5 A5 B5 | · | · | · | D5 A5 B5
    mel       mp · | (D4 A4 B4) | · | (D4 A4 B4) | F#4%:3 | (D4 A4 B4) | E4%:3 | (D4 A4 B4) | A4%:3 | (F#4 E4 D4) | (B3 D4 E4) | (G4 A4 B4) | (D5:2 B4) | (A4 G4 E4) | (F#4:2 E4) | E4%:2 -
    cel       p · | · | · | -:1.5 D6:.5 A6:.5 B6:.5 | · | · | · | -:1.5 D6:.5 A6:.5 B6:.5 | · | · | · | -:1.5 D6:.5 A6:.5 B6:.5 | · | · | D6 A6 B6
    bell      p A3:3 | · | · | · | · | · | · | · | A3:3
    with pad @pad, sho @pad p, bow @pad p, koto @lace, bass @b_w
Z2  D | D | Bm | Bm | Ea | Ea | Em | Em | C | C | Bm | Bm | Ea | Ea | A | A
    box       mp D5 A5 B5 | F#5:3 | D5 A5 B5 | F#5:3 | D5 A5 B5 | F#5:2 E5 | · | · | D5 G5 B5 | E5:3 | D5 A5 B5 | F#5:3 | D5 A5 B5 | F#5:2 E5
    mel       mp (F#5:2 E5) | D5%:2 - | (B4 D5 F#5) | E5%:2 - | (A4 D5 E5) | F#5%:2 - | (G5:2 E5) | (E5:2 D5) | (E5:2 G5) | (D5:2 C5) | (D5:2 F#5) | B4%:2 - | (E5:2 D5) | (B4:2 G4) | A4%:3
    cel       p · | -:1.5 D6:.5 A6:.5 B6:.5 | · | · | · | · | · | -:1.5 E6:.5 B6:.5 D7:.5 | · | · | · | -:1.5 D6:.5 A6:.5 B6:.5 | · | · | E6 A6 B6
    with pad @pad, sho @pad, bow @pad, koto @lace, bass @b_w, far
```

Chords (bass : pad): D = A2 : A3 D4 F#4 · Aw = A2 : A3 E4 · Dw = A2 : A3 D4 · Ew = A2 : B3 E4 · Ea = A2 : A3 B3 D4 E4 · Bw = A2 : B3 F#4 · A = A2 : A3 E4 B4 · Bm = A2 : B3 D4 F#4 · G = A2 : B3 D4 G4 · Em = A2 : B3 D4 E4 G4 · C = A2 : C4 E4 G4

### The letter, the credits, the room, everybody together

**letter** · 3 beats at 64 · D major · room: hall

order LT LC LB LA LC; white world LV  
1: box (box), pad (warm), rin (rin), guest (lips) · 2: air (paper), koto (finger) · 3: bass (bass) · 4: mel (shaku) · 5: suzu, chime (furin) · 6: bow (bow), sing (bow), taiko

```
LV  
    void      p D5 A5 B5
LT  Bm | G9 | A9 | Fm | Bm | Et | As | DF | G:2 Gm:1 | D | D9
    mel       mf F#4%:2 (F#4 | F#5%:2 E5) | (D5:2 C#5) | (B4:2 A4) | (F#4:2 D5) | (G5:2 F#5) | (E5:2 A4) | A5%:2 B5 | (F#5%:2 E5) | D5%:3
    sing      mf -:2 F#5 | F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:3 | G5:2 F#5 | E5:2 A5 | A5:2 B5 | F#5:2 E5 | D5:3
    box       mp -:1.5 A5:.5 B5:.5 D6:.5 | · | · | · | -:1.5 F#5:.5 B5:.5 D6:.5 | · | · | · | · | A5 D6 E6 | F#6:3
    chime     p · | D7:3 | · | · | · | · | · | A6:3 | · | · | D7:3
    with pad @pad, bow @pad, air @pad p, koto @lace, bass @b_w, taiko, suzu
LC  G | DF | Et | As | G9 | Gm | D | D9 | G9 | Gm | D9 | D9   (pace x0.9)
    box       mp D5 A5 B5 | F#5:3 | D5 A5 B5 | E5:3 | D5 A5 B5 | D6:3 | · | · | D5 A5 B5 | D6:3 | A5 D6 F#6
    mel       p · | (F#4:2 A4) | · | (B4:2 A4) | · | (Bb4:2 A4) | F#4%:3 | · | · | (D5:2 E5) | D5%:3
    rin       p · | · | · | · | · | · | D6:3 | · | · | · | D6:3
    guest     pp · | · | (D6 A6 B6) | E6:3 | (D6 A6 B6) | D7%:3 | · | · | (D6 A6 B6) | D7%:3
    with pad @pad, bow @pad p, koto @drop p, bass @b_w
LB  D | D | Bm | G | As | DF | G9 | Et:2 A7:1 | Bm | G9 | A9 | Fm | Bm | Et | As | DF | G:2 Gm:1 | D | D9
    mel       mf -:2 (D4 | A4:2 B4) | (F#4:2 E4) | (B3:2 D4) | (E4:2 D4) | (A4:2 B4) | (D5:2 B4) | (A4 F#4 E4) | F#4%:2 (F#4 | F#5%:2 E5) | (D5:2 C#5) | (B4:2 A4) | (F#4:2 D5) | (G5:2 F#5) | (E5:2 A4) | A5%:2 B5 | (F#5%:2 E5) | D5%:3
    sing      mp · | · | · | · | · | · | · | · | -:2 F#5 | F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:3 | G5:2 F#5 | E5:2 A5 | A5:2 B5 | F#5:2 E5 | D5:3
    box       p · | -:1.5 F#5:.5 A5:.5 D6:.5 | · | -:1.5 F#5:.5 B5:.5 D6:.5 | · | -:1.5 A5:.5 D6:.5 F#6:.5 | · | · | -:1.5 A5:.5 B5:.5 D6:.5 | · | · | · | -:1.5 F#5:.5 B5:.5 D6:.5 | · | · | · | · | A5 D6 E6 | F#6:3
    chime     p · | · | · | · | · | · | · | · | · | D7:3 | · | · | · | · | · | A6:3 | · | · | D7:3
    guest     mp -:2 (D6 | A6:2 B6) | (F#6:2 E6) | (B5:2 D6) | (E6:2 D6) | (A6:2 B6) | (D7:2 B6) | (A6 F#6 E6) | F#6%:2 (F#6 | F#7%:2 E7) | (D7:2 C#7) | (B6:2 A6) | (F#6:2 D7) | (G7:2 F#7) | (E7:2 A6) | A7%:2 B7 | (F#7%:2 E7) | D7%:3
    with pad @pad, bow @pad, air @pad p, koto @lace, bass @b_w, taiko
LA  D9 | D | Bm | G | As | DF | G9 | Et:2 A7:1 | D | G9 | A9 | Fm | Bm | Et | As | DF | G:2 Gm:1 | D | D9   (pace x0.94)
    box       mp -:2 D5 | A5:2 B5 | F#5:2 E5 | B4:2 D5 | E5:2 D5 | A5:2 B5 | D6:2 B5 | A5 F#5 E5 | F#5:3 | F#6:2 E6 | D6:2 C#6 | B5:2 A5 | F#5:2 D5 | G5:2 F#5 | E5:2 D5 | A5:2 B5 | F#5:2 E5 | D5:3
    koto      p · | · | · | · | · | - F#4 A4 | - B4 D5 | - B4 -:1 | - A4 D5 | - B4 D5 | - G4 C#5 | - A4 E5 | - B4 F#5 | - G4 D5 | - B4 E5 | - F#4 A4 | - B4 -:1 | - F#4 A4 | {D4..D6}:3
    rin       p D6:3 | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | · | D5:3
    guest     mp -:2 D6 | A6:2 B6 | F#6:2 E6 | B5:2 D6 | E6:2 D6 | A6:2 B6 | D7:2 B6 | A6 F#6 E6 | F#6:3 | F#7:2 E7 | D7:2 C#7 | B6:2 A6 | F#6:2 D6 | G6:2 F#6 | E6:2 D6 | A6:2 B6 | F#6:2 E6 | D6:3
    with pad @pad p
```

**credits** · 3 beats at 62 · D major · room: room

order CS CR  
1: bass (bass), hi (koto), soloA (koto)

```
CS  D9 | D | Bm | G | As | DF | G9 | Et:2 A7:1 | D | G9 | A9 | Fm | Bm | Et | As | DF | G:2 Gm:1 | D | D9   (pace x0.92)
    hi        mf -:2 D4 | A4:2 B4 | F#4:2 E4 | B3:2 D4 | E4%:2 D4 | A4:2 B4 | D5:2 B4 | A4 F#4 E4 | F#4%:2 F#4 | F#5:2 E5 | D5:2 C#5 | B4:2 A4 | F#4:2 D4 | G4%:2 F#4 | E4:2 D4 | A4:2 B4 | F#4:2 E4 | D4%:3 | {D4..D6}:3
    with soloA @drop p, bass @b_w p
CR  D9 | D9 | G9 | G9 | D9 | D9 | As | D9   (pace x0.8)
    hi        p · | - D5 A5 | B5%:3 | · | - A4 D5 | F#5%:3 | E5:2 B4 | D5*:3
    soloA     p D3 A3 -:1 | · | G3 B3 -:1 | · | D3 A3 -:1 | · | A3 E4 -:1
    with bass @b_w pp
```

**home** · 3 beats at 62 · D major · room: room

order HA CR HA CS  
1: box (box), pad (warm), bass (bass), hi (koto), soloA (koto)

```
HA  D9 | D9 | D9 | D9 | G9 | G9 | G9 | G9 | Em | Em | As | As | D9 | D9 | D9 | D9   (pace x0.82)
    hi        p D5 A5 B5 | F#5%:3 | · | · | · | B4:2 D5 | E5%:3 | · | · | · | A4:2 B4 | D5%:3
    box       pp · | · | · | -:1.5 A6:.5 F#6:.5 D6:.5 | · | · | · | · | -:1.5 B6:.5 F#6:.5 D6:.5 | · | · | · | -:1.5 D6:.5 F#6:.5 A6:.5
    with pad @pad pp
CR  as in credits CR
CS  as in credits CS
```

**band** · 4 beats at 80 · D major · room: valley

order CA CB CQ CC CB CQ  
1: box (box), pad (warm), stone (koto) · 2: koto (finger), water (shaku) · 3: bass (bass), stoneB, waterD, lamp (box) · 4: mel (shaku), shami (shami), brush, soft · 5: suzu, cel (celesta) · 6: bow (bow)

```
CA  D | Bm | G | As | DF | G9 | Et:2 A7:2 | D
    mel       mf (D5 A5:2 B5) | (F#5:3 E5) | (B4:2 D5:2) | E5%:3 D5 | (A5:2 B5:2) | (D6:2 B5:2) | (A5 F#5 E5:2) | F#5%:3 -
    box       p · | · | · | -:1.5 E5:.5 A5:.5 B5:.5 E6 | · | · | · | -:1.5 F#5:.5 A5:.5 D6:.5 F#6
    with koto @walk, pad @pad, bass @b_step, stoneB, soft, brush
CB  G9 | A9 | Fm | Bm | Et | A7 | DF:2 G:1 Gm:1 | D
    mel       mf (F#5:3 E5) | (D5:2 C#5:2) | (B4:2 A4:2) | F#4%:3 - | (G4:2 B4 D5) | (E5:2 A4:2) | (A4 B4 F#4 E4) | D4%:3 -
    cel       mp F#6:3 E6 | D6:2 C#6:2 | B5:2 A5:2 | F#5:4 | G5:2 B5 D6 | E6:2 A5:2 | A5 B5 F#5 E5 | D5:4
    with koto @walk, pad @pad, bow @pad p, bass @b_step, shami @bon, stoneB, soft, suzu, brush
CQ  D | Bm | Gt | A9 | DF | G9 | Et:2 As:2 | D
    stone     mf E4:1.5 E4:.5 F#4 E4 | D4 B3:3 | D4:1.5 D4:.5 E4 D4 | B3 A3:3 | A3 D4 E4 F#4 | A4:2 F#4 E4 | D4 E4:.5 D4:.5 B3:2 | A3:4
    water     mf (F#5:2 E5 F#5) | (A5:2 F#5:2) | (E5:2 D5 E5) | B4%:3 - | (D5:1.5 E5:.5 F#5 A5) | (B5:2 A5:2) | (F#5:2 E5 D5) | B4%:3 -
    lamp      mf F#5 A5:.5 D6:.5 - B5:.5 A5:.5 | F#5:.5 E5:.5 F#5 -:2 | G5 B5:.5 E6:.5 - D6:.5 B5:.5 | A5:.5 G5:.5 A5 -:2 | F#6:.5 E6:.5 D6 E6:.5 D6:.5 B5 | D6:.5 B5:.5 A5 B5:.5 A5:.5 F#5 | E5 F#5:.5 G5:.5 G#5:.5 A5:.5 B5 | D6:2 -:2
    with shami @bon, koto @walk p, pad @pad, bow @pad p, bass @b_step, stoneB, soft, waterD, suzu, brush
CC  G9 | DF | Et | Bm | G9 | Gm | D | D9   (pace x0.94)
    box       mp D5 A5 B5:2 | D6 A5 F#5:2 | G5 B5 E6:2 | D6:2 B5:2 | D5 A5 B5:2 | D6:3 E6 | D6:4
    mel       mp (B4:2 D5:2) | (F#5:3 E5) | (D5:2 B4:2) | F#4%:3 - | (B4:2 A4:2) | (Bb4:2 G4:2) | F#4%:3 -
    with koto @walk p, pad @pad, bow @pad p, bass @b_long
```

Chords (bass : pad): Bm = B2 : A3 D4 F#4 · G9 = G2 : B3 D4 F#4 A4 · A9 = A2 : G3 B3 E4 · Fm = F#2 : A3 C#4 E4 · Et = E2 : G3 B3 D4 · As = A2 : A3 D4 E4 · DF = F#2 : A3 D4 F#4 · G = G2 : B3 D4 F#4 · Gm = G2 : Bb3 D4 E4 · D = D2 : A3 D4 F#4 · D9 = D2 : A3 D4 E4 F#4 · A7 = A2 : G3 C#4 E4 · Em = E2 : G3 B3 D4 F#4 · Gt = G2 : B3 D4 G4

### Reading the letter

One word, one note (`=` is the chord that comes in with it):

```
l1   D5=D A5 B5 F#5=Bm E5 B4=G D5 E5=As
l2   F#5=DF A5 D6=G B5=Em F#5 B4
l3   E5=As A5 F#5 D5=Bm
l4   B4=G D5 E5=As F#5 A5=D F#5 A5
l5   D5=DF A5 B5=G D6 B5 A5=Em F#5=D E5=As F#5=Bm
l6   D5=G A5=DF B5 F#5=Bm E5 B4=G D5 E5=As
l7   D5=D A5 B5=Bm F#5=G E5=As
l8   F#5 F#6=G E6 D6=A9 C#6 B5=Fm A5 F#5=Bm
l9   G5=Em E5=As
l10  A5=DF B5 D5=D9 D4
l11  B5=Bm F#5=G E5=As D6=G B5=DF A5
l12  E5=As F#5=D
```

<!-- end of scores -->

# How it is made

**Instruments** (every sample is computed; no recording anywhere)
- *Strings* (`pluck.ts`): a waveguide with two directions of vibration per note, excited with the wave a pick really leaves on a string, then a wooden body. Koto, koto with the finger, bass koto, shamisen with its buzz.
- *Flutes* (`flute.ts`): additive tone in one phase per breath, noise coloured by the bore, vibrato that comes late and grows. Shakuhachi, festival flute.
- *Bells* (`modal.ts`): decaying partials in pairs a fraction of a hertz apart. Temple bell, rin, furin, celesta, music box, wood, ringing stones, water jars, small gongs.
- *Held chords* (`pad.ts`): sho, paper (wind through tuned resonators), warm, and a bowed section for the ending.
- *Drums and effects* (`perc.ts`, `sfx.ts`, `studio.ts`): built once into a buffer in a small offline studio, each set to a measured loudness. *Wind* and *paper* (`wind.ts`) run all the time.
- *Rooms* (`space.ts`): generated impulse responses: valley with the mountain answering, water, snow (dry and soft), wooden room, summit, hall.

**Engine.** A worker computes the music 1.7 seconds ahead (up to 4 while the next place is being built and on a machine that stalls: the pipe grows when it nearly ran dry, and if it did, there is one rest of a second and a soft return, never a stutter) in pieces of a third of a second and keeps effects and cues as buffers; the page only schedules them (`index.ts`). Before the first click nothing is created. The room of the music is laid behind it in the worker (`behind.ts`); only steps, voices and cues go through ConvolverNodes, the first 1.25 s of the same room, set up in pieces of 0.25 s (2 ms each; from 0.28 s on Chrome needs 12 to 100 ms for one). A recipe that breaks costs one silent sound, not the music. Under every piece hangs a net: if the next one is late, the music fades within 50 ms and comes back softly, it never cracks. If a page may not start a worker, the same code runs on the page in slices of 3 ms with half the samples, at most nine players and one small room. At most 72 MB of effects and cues are kept (what this place needs, sounds and notes of signs, goes last), plus six endless sounds. `cues.ts` holds the timed pieces, `kana.ts` the notes of the signs, `read.ts` the reading of the letter, `names.ts` every name.

**Loudness.** One fader for all (`MASTER` in index.ts). With the settings as they come a place measures about −20 to −18 LUFS over its whole length, the white world about −24, everybody −17; the ceiling of the page ends at −1.7 dBFS. The music has a look-ahead of one block that takes back single strokes of the big drum; the ceiling bends softly from −3.3 dB on and is hardly ever touched. Deep sounds get overtones (`overtones` in studio.ts), because a laptop plays nothing below 180 Hz and the heart would be gone there.

**Checking** (`nice -n 15`, one at a time)
```
node --test test/audio.test.mjs          bars add up, letter theme in place, no carol quoted, no clipping, every name makes a sane sound
node tools/audio-hear.mjs a1s1           plays the place without a browser, runs the real sound module over it, measures, draws /tmp/hear/a1s1.png. Look at the picture!
node tools/audio-hear.mjs --table        one line per place out of everything that was measured so far
node tools/audio-needs.mjs               writes src/audio/needs.ts from those play-throughs
node tools/audio-score.mjs               writes the scores above again after a change
node tools/audio-render.mjs --only a,b   WAV files into /home/claude/audio-preview
tools/slot.sh node tools/audio-chrome.mjs --cpu [--tour]   the real engine in Chrome (every name once): gaps, page time, level, hidden tab
```
How to read the picture: blue = what she hears (line: 3 s, thin: 0.4 s), orange = the music alone, green band = −20 to −16 LUFS, red words = cues. Below, every effect as a dot: red = louder than the music around it, blue = far below it. At the bottom the spectrum. `audio-hear` runs `src/audio/index.ts` unchanged on a small Web Audio machine (tools/audio-web.mjs), with a worker that costs what it really costs, so what comes too late there comes too late for her.

## How loud every place is

Measured on 25 December 2026, commit 3efed1a6, with `tools/audio-hear.mjs`: the real sound module plays the diary of a whole play-through, without a browser. The diaries of II-D and III-D are from that morning; those of the other places from the evening of the 24th, so a sound that a scene has got since is not in them. The peak is measured at half the sample rate and is up to 1.5 dB too high: the highest one (III-2) is −2.3 dB at the full rate.

| place | minutes | whole, LUFS | loudest 3 s | peak, dB | gaps | sounds that came too late | silence on purpose |
|---|---|---|---|---|---|---|---|
| Prologue | 2.2 | -21.4 | -14.7 | -5.0 | 0 | 0 | 3 s after the page is gone |
| I-1 | 6.6 | -19.2 | -14.6 | -1.9 | 0 | 0 |  |
| I-2 | 6.6 | -20.9 | -15.5 | -2.4 | 0 | 0 |  |
| I-3 | 7.3 | -19.5 | -14.1 | -1.8 | 0 | 0 |  |
| I-4 | 8.9 | -19.8 | -15.2 | -1.6 | 0 | 0 |  |
| I-5 | 9.8 | -19.2 | -14.7 | -2.3 | 0 | 0 |  |
| II-1 | 8.5 | -19.1 | -15.3 | -2.5 | 0 | 0 |  |
| II-2 | 11.7 | -20.2 | -16.1 | -2.7 | 0 | 0 |  |
| II-3 | 9.9 | -19.9 | -15.1 | -2.2 | 0 | 0 | the dark minute: only water |
| II-D | 8.6 | -20.8 | -15.7 | -2.4 | 0 | 0 | when he hides, the tune stops in the middle of a bar; the empty chest |
| II-4 | 6.8 | -19.6 | -15.7 | -1.5 | 0 | 0 |  |
| II-F | 3.8 | -18.5 | -15.3 | -2.0 | 0 | 0 |  |
| III-1 | 9.0 | -18.5 | -14.4 | -2.2 | 0 | 0 |  |
| III-2 | 9.4 | -18.7 | -14.8 | -0.8 | 0 | 0 |  |
| III-3 | 10.3 | -22.2 | -16.8 | -2.4 | 0 | 0 | no music until the heart beats; nothing at all between its two beats |
| III-4 | 18.7 | -18.6 | -14.7 | -3.1 | 0 | 20 | before her name, and before the lights |
| III-D | 8.7 | -18.6 | -14.8 | -3.4 | 0 | 1 | above the clouds: only the wheels |
| IV-1 | 7.2 | -20.5 | -15.1 | -1.9 | 0 | 0 |  |
| IV-2 | 11.9 | -19.4 | -14.2 | -1.9 | 0 | 0 |  |
| IV-3 | 12.1 | -19.4 | -15.2 | -1.6 | 0 | 0 |  |
| IV-4 | 6.4 | -19.5 | -15.6 | -3.2 | 0 | 1 | between the scenes of the last evening; before 大好き |

The 20 late sounds of III-4 were the notes of signs at their first use. Cured after the table was made (phrases of words that are back leave the memory first now): the same diary loses one, the two-sign note シャ.

**The same in real Chrome** (`tools/audio-chrome.mjs --log`, 48 kHz, with the sound of commit cc46ee55, on a machine with twenty other jobs; its clock of the sound ran slower than the wall there, so a second of these is not quite a second):

| place | Chrome, LUFS / loudest 3 s / peak | without a browser |
|---|---|---|
| I-1, first 120 s | −21.6 / −17.3 / −2.8, 0 gaps | −21.0 / −16.9 / −2.1 |
| III-4, first 120 s | −18.3 / −15.4 / −1.9, 1 rest | −18.9 / −15.5 / −3.7 |
| III-D, first 150 s | −18.7 / −16.2 / −4.2, 1 rest | −18.7 / −16.4 / −3.4 |

## How soon the same music comes again

`tools/audio-repeat.mjs --md`: twenty minutes of the conductor for every place, 25 December 2026, commit 3efed1a6; II-2, III-4, II-D, III-D, III-C, II-E and IV-D (12 minutes each) again on 28 December, after they got more tunes. A "tune" is a section of the score, 8 to 19 bars. In the white world, where she thinks longest, the first line that comes again does so after the number of seconds in the sixth column.

| place | music | state | different tunes | seconds of them | first time again after | soonest later | on average | in the same dress, on average |
|---|---|---|---|---|---|---|---|---|
| prologue | prologue | in colour | 3 | 72 | 48 | 48 | 72 | 72 |
| I-1 | trailhead | white | 6 | 220 | 183 | 182 | 217 | 217 |
| I-1 | trailhead | colour | 5 | 150 | 121 | 118 | 150 | 324 |
| I-2 | shrine | white | 6 | 256 | 215 | 209 | 251 | 251 |
| I-2 | shrine | sun | 3 | 97 | 97 | 97 | 97 | 253 |
| I-2 | shrine | moon | 3 | 101 | 101 | 101 | 101 | 267 |
| I-2 | shrine | both | 2 | 64 | 64 | 64 | 64 | 64 |
| I-3 | grove | white | 6 | 202 | 202 | 166 | 203 | 203 |
| I-3 | grove | colour | 4 | 111 | 54 | 54 | 107 | 275 |
| I-4 | terraces | white | 6 | 233 | 195 | 190 | 221 | 221 |
| I-4 | terraces | colour | 4 | 110 | 79 | 79 | 110 | 323 |
| I-5 | gate | white | 6 | 227 | 227 | 187 | 228 | 228 |
| I-5 | gate | colour | 5 | 163 | 130 | 130 | 156 | 356 |
| II-1, II-F | ferry | white | 6 | 154 | 127 | 127 | 152 | 152 |
| II-1, II-F | ferry | colour | 5 | 106 | 106 | 84 | 106 | 302 |
| II-2 | pools | white | 6 | 199 | 155 | 155 | 191 | 191 |
| II-2 | pools | colour | 6 | 151 | 151 | 126 | 150 | 274 |
| II-3 | theatre | white | 5 | 117 | 117 | 91 | 116 | 116 |
| II-3 | theatre | colour | 5 | 93 | 56 | 56 | 91 | 246 |
| II-4 | garden | white | 5 | 127 | 127 | 97 | 126 | 126 |
| II-4 | garden | colour | 6 | 121 | 121 | 91 | 121 | 347 |
| II-F | finale | fireworks | 3 | 54 | 36 | 36 | 54 | 54 |
| II-F | finale | afterwards | 3 | 87 | 87 | 87 | 87 | 87 |
| III-1 | cablecar | white | 6 | 129 | 129 | 107 | 128 | 128 |
| III-1 | cablecar | colour | 6 | 100 | 83 | 83 | 99 | 289 |
| III-2 | shops | white | 6 | 167 | 141 | 132 | 165 | 165 |
| III-2 | shops | colour | 4 | 83 | 63 | 60 | 83 | 284 |
| III-3 | robot | after the heart | 3 | 76 | 76 | 76 | 76 | 244 |
| III-4 | market | white | 5 | 108 | 82 | 82 | 108 | 108 |
| III-4 | market | colour | 8 | 193 | 170 | 141 | 191 | 266 |
| IV-1 | seasons | white | 6 | 180 | 150 | 149 | 179 | 179 |
| IV-1 | seasons | one season | 3 | 70 | 70 | 47 | 70 | 238 |
| IV-1 | seasons | all four | 3 | 70 | 70 | 47 | 70 | 238 |
| IV-2 | steles | white | 6 | 242 | 200 | 200 | 236 | 236 |
| IV-2 | steles | colour | 5 | 165 | 132 | 130 | 164 | 470 |
| IV-3 | elders | three who do not listen | 4 | 110 | 110 | 83 | 110 | 110 |
| IV-3 | elders | two who do | 4 | 110 | 83 | 83 | 110 | 267 |
| IV-3 | elders | all together | 4 | 111 | 111 | 82 | 111 | 281 |
| II-D | bamboo | white | 5 | 110 | 87 | 85 | 108 | 108 |
| II-D | bamboo | colour | 5 | 87 | 87 | 68 | 86 | 152 |
| III-D | nighttrain | white | 6 | 131 | 111 | 104 | 127 | 127 |
| III-D | nighttrain | the station | 5 | 82 | 66 | 64 | 82 | 182 |
| III-D | nighttrain | the ride | 5 | 82 | 66 | 64 | 82 | 182 |
| III-C | lostfound | the waltz | 4 | 83 | 83 | 58 | 84 | 211 |
| II-E | weather | the storm | 3 | 62 | 62 | 62 | 62 | 176 |
| II-E | weather | the sun | 3 | 62 | 62 | 62 | 62 | 133 |
| IV-D | teahouse | ます | 3 | 66 | 66 | 66 | 66 | 210 |
| IV-4 | letter | the letter theme | 4 | 180 | 149 | 69 | 170 | 170 |
| IV-4 | credits | credits | 2 | 90 | 90 | 90 | 90 | 90 |
| IV-4 | home | the quiet room | 3 | 146 | 117 | 86 | 152 | 152 |

<!-- end of the tables -->

What no test can say: **nobody has listened to it yet.** Notes, timing, levels, spectra, rubbing intervals and every play-through were checked on paper and by measurement. Taste, balance between instruments and whether the end moves anyone need ears; start with `letter`, `reading-the-letter`, `name`, `treelight`, `grove`, `ferry`.
