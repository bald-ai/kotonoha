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
  'word',       // a word is restored: the next note of a rising phrase, every time one higher (starts again after 'solved' and in a new place)
  'solved',     // the whole set is right: the phrase lands, bell, koto run
  'tegami',     // somebody says "te-ga-mi": three notes, always the same three, in the instruments of the act
  'fox',        // the same three notes, small and quick: the fox shows itself
  'act',        // title card of an act: clappers, drum, the act's tune in a nutshell
  'wind',       // prologue: the wind takes the letter, then every sign and colour (14 s, then nothing)
  'secret',     // a hidden extra, a joke found
  'colour',     // a big flood of colour (use with sfx 'flood')
  'fold',       // the page folds itself: ear, ear, nose, tail
  'treelight',  // the Christmas tree lights up
  'name',       // her name rises out of the blank envelope
  'twist',      // 手紙 てがみ テガミ: all three peoples say it together for the first time
  'unfold',     // tail, nose, ear, ear: the fox is a letter again
  'delivered',  // the three notes, and at last the fourth
] as const;
export type Cue = (typeof CUES)[number];

export const SFX = [
  // feet: opts.on = 'stone' | 'wood' | 'grass' | 'snow' | 'water' | 'leaves' | 'paper'
  'step', 'land',
  // paper and fox
  'fold', 'unfold', 'flutter', 'foxstep', 'foxhop', 'fox', 'ear', 'cough', 'sneeze', 'sniff', 'page', 'leaf',
  // ink
  'brushdown', 'brushup', 'inkdrop', 'flood', 'stamp',
  // words and puzzles
  'hang', 'unhang', 'windtest', 'right', 'wrong', 'fuse', 'split', 'grow',
  // interface
  'hover', 'click', 'open', 'close', 'tick',
  // little voices without words: opts.who = 'stone' | 'river' | 'lantern' | 'robot' | 'frog' | 'fox' | 'gate' | 'child'
  'say',
  // water
  'plip', 'splash', 'pool', 'rise', 'sink', 'bubble',
  // fire, wood, metal
  'light', 'snuff', 'fire', 'gate', 'bolt', 'thud', 'bell', 'rin', 'chime', 'drum', 'clap', 'pole',
  // snow
  'snowfall', 'hush',
  // Lantern town
  'switch', 'lever', 'ding', 'cabledoor', 'beep', 'whirr', 'clank', 'coin', 'sparkle', 'rocket', 'ornament', 'snore', 'bark',
  // jokes
  'pof', 'boing', 'pon', 'quack', 'whoosh',
] as const;
export type Sfx = (typeof SFX)[number];
export type Ground = 'stone' | 'wood' | 'grass' | 'snow' | 'water' | 'leaves' | 'paper';
export type Voice = 'stone' | 'river' | 'lantern' | 'robot' | 'frog' | 'fox' | 'gate' | 'child';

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
