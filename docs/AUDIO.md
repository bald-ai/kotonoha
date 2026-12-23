# AUDIO — music and sound of KOTONOHA

Owner: composer and sound designer. Code: `src/audio/`. Everything is synthesised by our own code: no samples, no voice.

**The API is stable and everything below it is real now: use it.** Names live in `src/audio/names.ts`; a wrong one is a type error.

```ts
import { audio } from '../audio/index.ts';
audio.init(savedVolumes);              // once at start-up; sound begins with the player's first click, tap or key
audio.scene('grove', { layers: 0, of: 5 });  // music of a place; the old one fades out. scene(null) = no music
audio.layers(2, 5);                    // 2 of 5 words are back: that share of the instruments plays. 0 = wind and one lonely line
audio.mood('night');                   // shrine: day night both · seasons: spring summer autumn winter
audio.cue('word');                     // short phrase in the key of the place; the theme steps back for it
audio.sfx('step', { on: 'snow', pan }); // one sound; pan = -1..1 across the screen, pitch in semitones, gain 0..1, delay in s
audio.sfx('say', { who: 'river' });    // little voices without words
audio.loop('river', 0.8);              // stays on until set to 0
audio.brush(speed, pan);               // every frame while the brush is on the paper, speed 0..1; brush(0) lifts it
audio.intensity(0.3);                  // 0 calm (writing, reading) … 0.5 normal … 1 excited
audio.hush(0, 0.4);                    // "the wind stops": music and loops go silent, effects stay. hush(1) brings them back
audio.settings({ music: 0.6 });        // read and change volumes; the game saves them
```

No call ever throws or needs a check first; without sound they do nothing. Hidden tab: the audio clock is stopped, nothing is computed.
Missing a sound? Ask the audio agent.
