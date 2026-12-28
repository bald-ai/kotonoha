/** Every name the rest of the game can ask for. Adding one here without making it is a type error in the module that makes it. */

/** One theme per place. Places of one act are movements of the same piece: same instruments and key, different tune, order and pace. */
export const SCENES = [
  'title', 'prologue',
  'trailhead', 'shrine', 'grove', 'terraces', 'gate', 'quarry',
  'ferry', 'pools', 'theatre', 'garden', 'finale', 'bamboo',
  'cablecar', 'shops', 'robot', 'market',
  'seasons', 'steles', 'elders', 'tree',
  'letter', 'credits', 'home', 'band',
  'lostfound', 'nighttrain', 'weather', 'teahouse', // the long way round (themes/detours.ts)
  'act1', 'act2', 'act3', 'act4', // the tune of the letter between the acts; cue('act') plays them
] as const;
export type SceneMusic = (typeof SCENES)[number];

/** Short pieces of music in the key of the place, over the running theme (which steps back for them). */
export const CUES = [
  // ---- everywhere, in the key and the instruments of the act ----
  'found',      // picked up a leaf / a first clue
  'word',       // a word is restored: the next note of a rising phrase, every time one higher (starts again after 'solved' and in a new place)
  'solved',     // the whole set is right: the phrase lands, bell, koto run
  'tegami',     // somebody says "te-ga-mi": three notes, always the same three, in the instruments of the act
  'fox',        // the same three notes, small and quick: the fox shows itself
  'act',        // title card of an act: clappers, drum, the act's tune in a nutshell (10 to 17 s)
  'secret',     // a hidden extra, a joke found
  'colour',     // a big flood of colour, 6 s (use with sfx 'flood')
  // ---- the great moments, timed second by second as in docs/acts ----
  'wind',       // prologue, one piece: bar 1 (0 s) the lanterns go out, bar 2 (3.2 s) the page, bar 3 (6.4 s) the wave, 9.6 s white, nothing
  'gather',     // … or in two: slow drum and wind rising, up to 11 s, until 'wave' cuts it off
  'wave',       // 0.3 it hits, 0.6 signs fly, 1.0-3.4 the colour goes, 3.6 stillness and one glass note, then nothing
  'fold',       // the page folds itself: ear, ear, nose, tail (0, 0.5, 1.0, 1.55 s)
  'onetree',    // I-1: creak, climbing plucked notes, 2.0 the first full chord, 2.6 the root, 4.5 leaves
  'warm',       // I-1: 人 on her own chest: 0 s a heart, 1.0 (the mitten) a flute sings the tune of the place, 4.1 (red leaves) a run upwards; it stays open at 5.5, for 'solved'
  'nightfall',  // I-2: the first moon: 0 s a bowl, 0.5 s the tune of the night on one string, stars from 1.8 s, the night stands at 4.5 s (7 s)
  'eyes',       // I-2, in the great silence: two people see each other. He begins the tune of the place on his flute (0 s), she ends it on her string (0.75 s)
  'forest',     // I-3: 0.5 three struck notes, 1.2 the biggest drum, every string climbs, 4.2 one long chord
  'ride',       // I-4: drums for the tub, 3 s
  'almost',     // I-4: one flute, small water; the tune stops one note before its end (9 s)
  'dear',       // I-4: 好, the note that was missing
  'steps',      // I-5: the gate walks; booms at 0.8 2.0 3.6 4.8 6.0 7.2, the stone tune whole, stops at 11
  'deep',       // II-1: the eye of the turtle, one very low note, bell and breath
  'moon',       // II-F: "tsuki ga kirei desu ne", five notes on a flute
  'scale',      // III-4: a scale that forgets to stop, 6 s, for the bulbs running up the tree
  'treelight',  // III-4: the star: everybody on the first beat, 12 s and a long end
  'name',       // her name rises: the first line of the letter, slowly, with the light on (15 s)
  'shrink',     // IV-2: the world shrinks, a gong slides up into a plink at 2.5 s
  'climb',      // IV-2: rumble and one long bowed note rising, 3.2 s the lantern mountain
  'sunrise',    // IV-2: 0.8 s nothing, the big bell, then a bar of stone (4 s), river (6.4 s), lanterns (9.5 s) as they light up
  'twist',      // 手紙 てがみ テガミ: all three peoples say it together for the first time
  'unfold',     // tail, nose, ear, ear (0, 0.8, 1.6, 2.4 s): the fox is a letter again
  'refold',     // ear, ear, nose, tail, quickly (0, 0.28, 0.56, 0.9 s): it is back
  'delivered',  // the three notes, and at last the fourth
  'signs',      // II-d, 112 a minute: every 2.14 s one sign of み つ け, 6.43 s た with a hole in it (nearly silent), 8.57 s he hops in: everybody, over at 17 s
  'lampline',   // II-e: a hundred lamps run up the mountain, 0 to 9.0 s, and the last one is the first note of Act III (C sharp); over at 12.5 s
  'endless',    // III-d: clink, and the leading note that hummed all evening goes home (5 s). Then mood('ring')
  'breakfast',  // IV-d: 0 s fifteen cups clink, 1.5 s one long warm chord, everybody in it, ends on the open fifth (12 s)
  'umbrellas',  // III-c: 0 s one pair of wings, 1 to 7 s a wood of them, 9 s the skylight opens, 10.5 s the waltz over the moon, 22.5 s one held note (26 s)
  'blossom',    // IV-4: the tree of words and its forest open: 0 s stone, 2.6 s river, 5.1 s lantern call te-ga-mi, 7.7 s everybody, stands open from 12.9 s, over at 16
  'reply',      // the day after the letter: cue('reply', { by: 'stone' | 'river' | 'lantern' | 'summit' | 'home' }): her question, a breath, and somebody brings it home (4.3 to 6.1 s, over at 10); 'home' = nobody opened it, the small fox
  'whole',      // the light walks over all twelve lines: the whole letter in five seconds
] as const;
export type Cue = (typeof CUES)[number];

export const SFX = [
  // a finger on a thing: audio.touch('wood', pan) is better, it knows the next note of the tune of the place. opts.of = what it is made of
  'touch',
  // feet: opts.on = 'stone' | 'wood' | 'grass' | 'snow' | 'water' | 'leaves' | 'paper'
  'step', 'land',
  // paper and fox. 'unfoldstep' has four takes: { take: 0..3 } = tail, nose, ear, ear
  'fold', 'unfold', 'unfoldstep', 'flutter', 'foxstep', 'foxhop', 'fox', 'ear', 'cough', 'sneeze', 'sniff', 'page', 'leaf',
  // ink
  'brushdown', 'brushup', 'inkdrop', 'flood', 'stamp',
  // words and puzzles
  'hang', 'unhang', 'windtest', /* the old words for yes() and 'no', they sound like these */ 'right', 'wrong', 'fuse', 'split', 'grow',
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
  // big and small things the acts asked for
  'purr', /* a hundred stones race over the sand and write a sign, 5 s. One stone that hops is 'pebble' */ 'pebbles', 'cork', 'giantstep', 'heart', 'tok', 'knock', 'slap', 'glass', 'row', 'ribbit', 'lacquer', 'xylo', 'wring', 'honk', 'breathe', 'hiccup', 'crow', 'screw', 'buzz', 'relay', 'bump', 'peel', 'freeze', 'crack', 'roll', 'pop', 'snip', 'sweep', 'scrape', 'dig', 'tray', 'scorch',
  'whistle', 'letters', 'melt', 'chip', 'laugh', 'pen', 'gong', 'creak', 'tub', 'leaves', 'wings',
  // jokes
  'pof', 'boing', 'pon', 'quack', 'whoosh',
  // the long way round (detours.ts): the lost property office, the tea house
  'catpour', 'brolly', 'chute', 'slurp', 'crunch', 'spoon', 'hm', 'string', 'ching', 'ratchet', 'kettle', 'stack', 'tumble', 'zap',
  // far and round, 3 s; with pitch 24 it is the purr of a small cloud
  'thunder',
  // a click on something that has nothing to give just now: opts.why = 'asleep' | 'dark' | 'full' (her hands) | 'later' | 'no'
  'answer',
  // I-5, the gate becomes the sign that is laid in it: 問 three shouts (take 0, 1, 2) · 聞 both ears, 1.05 s · 間 light, at her boots after 1.3 s · 閃 · 閑 one cricket, 5 s, in silence · 手 too early: three pulls (take 0, 1, 2) · 閊 its mouth is full (take 0, 1, 2), and out
  'shout', 'barndoor', 'sunbeam', 'flash', 'cricket', 'heave', 'mumble', 'bigcork',
  // one small stone hops · a handful of small stones trickles down ('pebbles' is a swarm of a hundred that writes a sign, 5 s)
  'pebble', 'gravel',
  // wood on wood, once (a hammer, a lid, a door that falls shut). 'knock' is somebody at a door: three knuckles, 0, 0.19, 0.39 s
  'rap',
  // the day after the letter: the small fox shakes the snow off its ears; one sheet is turned over
  'shakesnow', 'turnover',
  // THE LANGUAGE OF YES AND NO, the same everywhere (yesno.ts). A leaf comes off and flies · it lies in the hand (call it when it is there) · she takes one out of the hand · it snaps into the empty place as a preview (once, not per frame)
  'take', 'caught', 'lift', 'near',
  // no: four small jokes along the film of the leaf (it shakes its head, flies home at 0.55, lies in the hand at 1.17), and at 1.5 s the leaf has the last word. A yes is audio.yes(n, of, { pan }); 'lock' is its first half, the "tok", and hardly ever wanted alone
  'no', 'lock',
  // the large card 山 mountain appears (a breath, and one string if no music of a moment is playing) · it flies into the notebook: { pan, to }
  'card', 'keep',
  // the strip: what is done is ticked off with one stroke of the brush · the next line writes itself · a place that waits for the leaf in her hand: one glint from where it stands, { pan, delay: i * 0.1 }
  'strike', 'line', 'glow',
  // II-F: a firework that she throws herself: 0.4 s of whistle, the burst exactly at 0.42 s, sparks for 1.5 s; soft enough for twenty in half a minute ('rocket' is the great one: 1.15 s of whistle)
  'shot',
  // I-1: water rises behind a very small stone, higher and higher, 2.7 s; 'cork' cuts it off · a leaf sticks to her back: paper on wool
  'fill', 'stick',
] as const;
export type Sfx = (typeof SFX)[number];
export type Ground = 'stone' | 'wood' | 'grass' | 'snow' | 'water' | 'leaves' | 'paper';
export type Touch = 'paper' | 'wood' | 'stone' | 'metal' | 'glass' | 'water' | 'cloth' | 'leaf' | 'snow';
export type Voice = 'stone' | 'river' | 'lantern' | 'robot' | 'frog' | 'fox' | 'gate' | 'child';

/** Sounds that stay on until they are turned down again. */
export const LOOPS = ['wind', 'river', 'rain', 'fire', 'insects', 'crowd', 'cablecar', 'snow', 'waterfall', 'cicadas', 'crickets', 'birds', 'frogs', 'generator', 'neon', 'clock', 'heart'] as const;
export type Loop = (typeof LOOPS)[number];

/** Why a thing does not answer with more: it sleeps, it is too dark, her hands are full, not yet, or simply no. */
export type Why = 'asleep' | 'dark' | 'full' | 'later' | 'no';
export interface SfxOpts {
  on?: Ground; who?: Voice; of?: Touch; /** for 'answer': why nothing happens */ why?: Why;
  /** 0..1, default 1. */ gain?: number;
  /** -1 left … 1 right: where the thing is on the screen. */ pan?: number;
  /** 0 = beside her … 1 = across the valley: softer, duller, and more of the room. */ far?: number;
  /** It moves: from `pan` to here while it sounds. */ to?: number;
  /** Semitones up or down, e.g. to make big things sound big. */ pitch?: number;
  /** Seconds from now. */ delay?: number;
  /** A certain take instead of a random one. */ take?: number;
  /** Played as an instrument: it does not get quieter by being heard often. */ band?: boolean;
}
export interface AudioSettings { music: number; sfx: number; muted: boolean }
