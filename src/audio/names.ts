/** Every name the rest of the game can ask for. Adding one here without making it is a type error in the module that makes it. */

/** One theme per place. Places of one act are movements of the same piece: same instruments and key, different tune, order and pace. */
export const SCENES = [
  'title', 'prologue',
  'trailhead', 'shrine', 'grove', 'terraces', 'gate',
  'ferry', 'pools', 'theatre', 'garden',
  'cablecar', 'shops', 'robot', 'market',
  'seasons', 'steles', 'elders', 'tree',
  'letter', 'credits',
] as const;
export type SceneMusic = (typeof SCENES)[number];

/** Short pieces of music in the key of the place, over the running theme (which steps back for them). */
export const CUES = [
  'found',      // picked up a leaf / a first clue
  'word',       // a word is restored: the next note of a rising phrase, every time one higher
  'solved',     // the whole set is right: the phrase lands, bell, koto run
  'fox',        // the fox shows itself: three notes, never finished
  'act',        // title card of an act: clappers, drum
  'wind',       // the prologue: the wind takes the letter and the colours
  'secret',     // a hidden extra, a joke found
  'colour',     // a big flood of colour
  'fold',       // the letter folds itself into a fox
  'unfold',     // the fox opens and is a letter again
  'twist',      // 手紙 = てがみ
  'treelight',  // the Christmas tree lights up
] as const;
export type Cue = (typeof CUES)[number];

export const SFX = [
  // feet: opts.on = 'stone' | 'wood' | 'grass' | 'snow' | 'water' | 'leaves' | 'paper'
  'step', 'land',
  // paper and fox
  'fold', 'unfold', 'flutter', 'foxstep', 'foxhop', 'fox', 'page', 'leaf',
  // ink
  'brushdown', 'brushup', 'inkdrop', 'flood', 'stamp',
  // words and puzzles
  'hang', 'unhang', 'windtest', 'right', 'wrong', 'fuse', 'split', 'grow',
  // interface
  'hover', 'click', 'open', 'close', 'tick',
  // little voices without words: opts.who = 'stone' | 'river' | 'lantern' | 'robot' | 'frog' | 'fox'
  'say',
  // water
  'plip', 'splash', 'pool', 'rise', 'sink',
  // fire, wood, metal
  'light', 'snuff', 'fire', 'gate', 'bolt', 'thud', 'bell', 'rin', 'chime', 'drum', 'clap',
  // snow
  'snowfall', 'hush',
  // Lantern town
  'switch', 'lever', 'ding', 'cabledoor', 'beep', 'whirr', 'clank', 'coin', 'sparkle', 'rocket', 'ornament',
  // jokes
  'pof', 'boing', 'pon', 'quack',
] as const;
export type Sfx = (typeof SFX)[number];
export type Ground = 'stone' | 'wood' | 'grass' | 'snow' | 'water' | 'leaves' | 'paper';
export type Voice = 'stone' | 'river' | 'lantern' | 'robot' | 'frog' | 'fox';

/** Sounds that stay on until they are turned down again. */
export const LOOPS = ['wind', 'river', 'rain', 'fire', 'insects', 'crowd', 'cablecar', 'snow', 'waterfall'] as const;
export type Loop = (typeof LOOPS)[number];

export interface SfxOpts {
  on?: Ground; who?: Voice;
  /** 0..1, default 1. */ gain?: number;
  /** -1 left … 1 right: where the thing is on the screen. */ pan?: number;
  /** Semitones up or down, e.g. to make big things sound big. */ pitch?: number;
  /** Seconds from now. */ delay?: number;
}
export interface AudioSettings { music: number; sfx: number; muted: boolean }
