/**
 * Everything the game can ask of music and sound. All of it is synthesised by our own code; nothing here ever throws, and every call is a
 * no-op while (or if) there is no sound, so callers never need to check.
 *
 *   audio.init()                       once at start-up. Sound begins with the player's first click, tap or key.
 *   audio.scene('grove')               the music of a place; the old one fades out under it
 *   audio.layers(2, 6)                 2 of 6 words are back: that share of the instruments plays. 0 = wind, paper and one lonely line
 *   audio.cue('word')                  a short phrase in the key of the place; the theme steps back for it
 *   audio.sfx('step', { on: 'snow' })  one sound; pan it with { pan: x } where x = -1..1 across the screen
 *   audio.loop('river', 0.8)           a sound that stays until you set it to 0
 *   audio.brush(speed)                 every frame while the brush is on the paper, speed 0..1; brush(0) or a pause lifts it
 *   audio.intensity(0.3)               0 = calm (writing, reading), 0.5 = normal, 1 = excited
 *   audio.settings({ music: 0.6 })     change and/or read volumes; the game saves them
 */
import type { AudioSettings, Cue, Loop, SceneMusic, Sfx, SfxOpts } from './names.ts';
export type { AudioSettings, Cue, Ground, Loop, SceneMusic, Sfx, SfxOpts, Voice } from './names.ts';

const set: AudioSettings = { music: 0.8, sfx: 0.9, muted: false };

export const audio = {
  init(_o?: Partial<AudioSettings>): void {},
  scene(_name: SceneMusic | null, _o?: { layers?: number; of?: number; fade?: number }): void {},
  layers(_n: number, _of?: number): void {},
  intensity(_x: number): void {},
  cue(_name: Cue): void {},
  sfx(_name: Sfx, _o?: SfxOpts): void {},
  loop(_name: Loop, _level: number, _fade?: number): void {},
  brush(_speed: number, _pan?: number): void {},
  settings(s?: Partial<AudioSettings>): AudioSettings { return { ...Object.assign(set, s) }; },
};
