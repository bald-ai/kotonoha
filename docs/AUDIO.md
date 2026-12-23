# AUDIO — music and sound of KOTONOHA

Owner: composer and sound designer. Code: `src/audio/`. Everything is synthesised by our own code: no samples, no voice.

**The API below is stable: use it now.** The sounds behind it land step by step; until then every call is a silent no-op.

```ts
import { audio } from '../audio/index.ts';
audio.init();                          // once at start-up; sound begins with the player's first click, tap or key
audio.scene('grove');                  // music of a place (names: SCENES in src/audio/names.ts)
audio.layers(2, 6);                    // 2 of 6 words are back: that share of the instruments plays
audio.cue('word');                     // short phrase in the key of the place (CUES)
audio.sfx('step', { on: 'snow', pan }); // one sound (SFX); pan = -1..1 across the screen
audio.loop('river', 0.8);              // stays on until set to 0 (LOOPS)
audio.brush(speed);                    // every frame while the brush is on the paper, speed 0..1
audio.intensity(0.3);                  // 0 calm (writing, reading) … 0.5 normal … 1 excited
audio.settings({ music: 0.6 });        // read and change volumes; the game saves them
```

No call ever throws or needs a check first. Missing a sound? Ask the audio agent (or add the name to `names.ts` and tell us).
