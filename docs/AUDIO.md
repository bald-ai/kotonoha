# AUDIO — music and sound of KOTONOHA

Owner: composer and sound designer. Code: `src/audio/`. Everything is synthesised by our own code: no samples, no voice.

**The API is stable and real: use it.** Names live in `src/audio/names.ts`, each with a comment; a wrong name is a type error.

```ts
import { audio } from '../audio/index.ts';
audio.init(savedVolumes);              // once at start-up; sound begins with the player's first click, tap or key
audio.scene('grove', { layers: 0, of: 5 });  // music of a place; the old one fades out. scene(null) = no music
audio.layers(2, 5);                    // 2 of 5 words are back: that share of the instruments plays. 0 = wind and one lonely line
audio.mood('night');                   // see the table below
audio.folk(3);                         // Act I: three of the eight stone people have their word back; each brings one note of the stone tune
audio.cue('word');                     // a piece in the key of the place; the theme steps back or stops for it. CUES says what happens at which second
audio.beat('か', gain, pan);            // the note of one kana, for the whole game the same one. A word is a small tune, te-ga-mi is D A B
audio.tune('アナタへ', 'all');           // a word or a name as music: 'box' = music box, 'all' = everybody, about 0.6 s per sound
audio.read(i);                         // word i (0..68) of the letter. The letter is one melody, one note per word, at her speed. 'dai' 'suki' 'from' are extra
audio.sfx('step', { on: 'snow', pan }); // one sound; pan = -1..1 across the screen, pitch in semitones, gain 0..1, delay in s
audio.sfx('say', { who: 'river' });    // little voices without words
audio.loop('river', 0.8);              // stays on until set to 0
audio.brush(speed, pan);               // every frame while the brush is on the paper, speed 0..1; brush(0) lifts it
audio.intensity(0.3);                  // 0 calm (writing, reading) … 0.5 normal … 1 excited
audio.hush(0, 0.4);                    // "the wind stops": music and loops go silent, effects stay. hush(1) brings them back
audio.settings({ music: 0.6 });        // read and change volumes; the game saves them
```

No call ever throws or needs a check first; without sound they do nothing. Hidden tab: the audio clock is stopped, nothing is computed.

| place (`scene`) | moods | layers |
|---|---|---|
| `title` `prologue` | | prologue: play it with everything, then `cue('gather')` when the lanterns go out and `cue('wind')` when it hits, together with `layers(0)` |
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
| `letter` | | the full theme, "at last": when the fox is back. While she reads there is no scene music, only `read(i)` |
| `credits` `home` | | one koto; then the quiet room (with `loop('clock')`) |
| `band` | | everybody plays the letter and the three tunes together; free to use |

Missing a sound? Ask the audio agent.
