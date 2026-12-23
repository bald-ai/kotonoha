/**
 * What the water does with a word. Data only: which paper thing answers which result of src/lang/echo.ts, how it comes, and what it is like.
 * Results without a line here come as a wet parcel with the word on its label; words that do not exist get a line of ECHO_NOTHING and a shadow animal.
 */
import { echo, ECHO_NOTHING, echoAlmost, echoWord, ECHO, type EchoResult } from '../../lang/echo';
import { entryOf } from '../dict';
import type { HandAct } from './hand';
import type { ModelId } from './models';

/** palm: the fist opens · up: lifted out · worn: lands on the nearest head · held: the Hand keeps it · the rest speaks for itself */
export type Comes = 'palm' | 'up' | 'worn' | 'held' | 'swim' | 'leap' | 'sky' | 'down' | 'grow';
export type Tag = 'food' | 'fish' | 'bird' | 'bug' | 'hunter' | 'small' | 'big' | 'scary' | 'light' | 'wear' | 'hat' | 'ride' | 'water' | 'sky' | 'pinch' | 'nose' | 'flower' | 'box' | 'key' | 'thief' | 'eatsPaper' | 'paper' | 'god' | 'tool' | 'string' | 'shelter' | 'lid' | 'friend' | 'round' | 'plant';
export type World = 'rain' | 'snow' | 'wind' | 'sneeze' | 'love' | 'dawn' | 'night' | 'petals' | 'star' | 'white' | 'ink' | 'glow' | 'wave' | 'cute' | 'thanks' | 'bye' | 'sleep' | 'song' | 'dream' | 'edge' | 'paper' | 'bubbles' | 'splash' | 'rainbow' | 'nod' | 'no' | 'dark' | 'heart' | 'warm' | 'plop' | 'wait' | 'bloom';
export interface Way {
  /** Several: a different one every time. */
  model?: ModelId | readonly ModelId[];
  comes?: Comes;
  tags?: readonly Tag[];
  /** The Hand does it itself. Several: one after another, each time the next. */
  hand?: HandAct | readonly HandAct[];
  world?: World;
  /** Another copy comes along. */
  two?: ModelId;
}
const t = (model: Way['model'], comes: Comes, ...tags: Tag[]): Way => ({ ...(model ? { model } : {}), comes, tags });
const h = (...hand: HandAct[]): Way => ({ hand }), w = (world: World, hand?: HandAct): Way => ({ world, ...(hand ? { hand } : {}) });

/* prettier-ignore */
export const WAYS: Readonly<Record<string, Way>> = {
  chopsticks: t('chopsticks', 'up', 'tool'), edge: w('edge'), bridge: t('toybridge', 'up', 'ride'),
  hair: t(['hair', 'hair2', 'hair3', 'hair4'], 'worn', 'wear', 'light'), god: t('god', 'palm', 'god', 'small'), paper: w('paper'),
  nose: t('nose', 'up', 'nose'), flower: t('flower', 'grow', 'flower', 'plant'), candy: t(['candy', 'candy2', 'candy3', 'candy4'], 'palm', 'food', 'round'), rain: w('rain'),
  spider: t('spider', 'down', 'bug', 'string'), carp: t('carp', 'swim', 'fish', 'water'), love: w('love'), like: w('love'), nothing: h('empty'), pear: t('pear', 'palm', 'food', 'round'),
  cold: w('sneeze'), wind: w('wind'), white: w('white'), persimmon: t('persimmon', 'palm', 'food', 'round'), octopus: t('octopus', 'up', 'water'), kite: t('kite', 'sky', 'string', 'light', 'sky'),
  salmon: t('salmon', 'swim', 'fish', 'food', 'water'), frog: t('frog', 'up', 'small'), gohome: w('bye', 'wave'), crane: t('crane', 'up', 'bird'), bullfinch: t('bullfinch', 'palm', 'bird'), lie: h('empty'), wait: w('wait', 'tap'), beside: h('tap'),
  river: w('wave'), garden: t('garden', 'up', 'small'), twobirds: { ...t('bird', 'palm', 'bird'), two: 'bird2' }, eye: h('ring'), sun: t('sun', 'up', 'light', 'round'), umbrella: t('umbrella', 'held', 'wear', 'shelter', 'light'), strawhat: t('strawhat', 'worn', 'wear', 'hat', 'light'),
  peach: t('peach', 'palm', 'food', 'round'), thigh: t('peach', 'palm', 'food', 'round'), luck: w('nod', 'thumb'), belly: w('song', 'fist'), yellow: w('glow'), now: h('tap'), ink: w('ink'), corner: h('shrug'),
  key: t('key', 'up', 'key'), lid: t('lid', 'up', 'lid', 'round'), pig: t('pig', 'up', 'big'), monkey: t('monkey', 'up', 'thief'), sieve: t('sieve', 'worn', 'wear'), pufferfish: t('pufferfish', 'swim', 'fish', 'water'), electricity: w('glow'), weather: h('shrug'),
  crab: t('crab', 'up', 'small', 'pinch'), crocodile: t('crocodile', 'swim', 'big', 'scary', 'ride', 'water'), squid: t('squid', 'swim', 'fish', 'water'), seabream: t('seabream', 'leap', 'fish', 'food', 'water'), water: w('splash'), moon: t('moon', 'swim', 'light', 'round'), snow: w('snow'), ear: h('scissors'), sea: w('wave'),
  turtle: t('turtle', 'up', 'small'), shark: t('shark', 'swim', 'big', 'scary', 'water'), claw: h('fist'), dream: w('dream'), nogood: w('no', 'wag'), squirrel: t('squirrel', 'leap', 'small'), cat: t('cat', 'up', 'hunter'), goldfish: t('goldfish', 'swim', 'fish', 'water'), courage: w('glow', 'fist'), no: w('no', 'wag'),
  dog: t('dog', 'up', 'hunter', 'friend'), bird: t('bird', 'palm', 'bird', 'sky'), chick: t('chick', 'palm', 'bird', 'small'), fish: t('fish', 'leap', 'fish', 'food', 'water'), cow: t('cow', 'up', 'big'), horse: t('horse', 'up', 'big', 'ride'), bear: t('bear', 'up', 'big', 'scary'), deer: t('deer', 'up', 'big', 'eatsPaper'),
  rabbit: t('rabbit', 'leap', 'small'), tanuki: t('tanuki', 'up', 'hunter'), fox: t('fox', 'up', 'hunter'), owl: t('owl', 'palm', 'bird'), elephant: t('elephant', 'up', 'big'), ogre: t('ogre', 'up', 'big', 'scary'), ghost: t('ghost', 'sky', 'scary', 'light'), woodpecker: t('woodpecker', 'palm', 'bird'),
  scissors: h('snip'), stone: h('fist'), star: t('star', 'up', 'light'), box: t('box', 'up', 'box'), boat: t('boat', 'swim', 'ride', 'water'), egg: t('egg', 'palm', 'food', 'round'), chestnut: t('chestnut', 'palm', 'food', 'round'), mandarin: t('mandarin', 'palm', 'food', 'round'), strawberry: t('strawberry', 'palm', 'food', 'round'),
  origami: t('cat', 'palm', 'paper', 'light'), wave: w('wave'), rainbow: w('rainbow'), hanami: w('petals'), cherry: w('petals'), night: w('night'), morning: w('dawn'), oldpond: w('plop'), sky: w('star'), red: w('warm'), blue: w('glow'), black: w('dark'), you: h('point'), indigo: w('night'), 'ai-love': w('heart', 'heart'), leg: h('legs'),
  hand: h('wave', 'five', 'fist', 'scissors', 'open'), mouth: h('beak'), voice: h('listen'), song: w('song'), sound: w('plop'), strength: h('fist'), person: h('point'), face: h('point'), shadow: h('wave'), sushi: t(['sushi', 'sushi2', 'sushi3'], 'swim', 'food', 'water'), karate: h('chop'),
  tsunami: w('no', 'wag'), haiku: w('plop'), karaoke: w('song'), cute: w('cute'), idiot: w('splash'), goodmorning: w('dawn', 'wave'), goodnight: w('sleep', 'wave'), thanks: w('thanks'), goodbye: w('bye', 'wave'), yes: w('nod', 'thumb'), miso: w('warm'), wasabi: w('bubbles'),
  tree: t('tree', 'up', 'plant', 'shelter'), leaf: t('leaf', 'swim', 'light', 'water'), rose: t('rose', 'grow', 'flower', 'plant'), shell: t('shell', 'up', 'small', 'water'), riceball: t('riceball', 'palm', 'food'), mushroom: t('mushroom', 'up', 'plant', 'small'), fire: t('fire', 'grow', 'light'), mountain: t('mountain', 'up', 'big'), house: t('house', 'up', 'shelter'), castle: t('castle', 'up', 'shelter', 'big'),
  feather: t('feather', 'sky', 'light'), spring: t('spring', 'up', 'tool'), clothes: t('shirt', 'up', 'wear', 'light'), kimono: t('kimono', 'up', 'wear', 'light'), snake: t('snake', 'up', 'scary'), book: t('book', 'up', 'paper'), manga: t('book', 'up', 'paper'), stamp: t('stamp', 'palm', 'paper', 'light'), ticket: t('stamp', 'palm', 'paper', 'light'), shoes: t('shoes', 'up', 'wear'), socks: t('socks', 'up', 'wear'),
  tooth: t('tooth', 'palm', 'small'), cloud: t('cloud', 'sky', 'light', 'sky'), bread: t('bread', 'palm', 'food'), dumplings: t('dumplings', 'palm', 'food'), mochi: t('dumplings', 'palm', 'food'), noodles: t('noodles', 'palm', 'food'), tea: t('tea', 'palm', 'food'), ricewine: t('tea', 'palm', 'food'), bonsai: t('bonsai', 'up', 'plant'), pine: t('bonsai', 'up', 'plant'), chair: t('chair', 'up', 'ride'),
  bug: t('bug', 'palm', 'bug', 'small'), ant: t('ant', 'palm', 'bug', 'small'), cicada: t('bug', 'palm', 'bug', 'small'), kotatsu: t('kotatsu', 'up', 'shelter'), bamboo: t('bamboo', 'grow', 'plant'), bambooshoot: t('bamboo', 'grow', 'plant'), clock: t('clock', 'up', 'tool'), train: t('train', 'up', 'ride'), gold: t('gold', 'palm', 'round'), treasure: t('gold', 'palm', 'round'), plum: t('plum', 'palm', 'food', 'round'), otter: t('otter', 'up', 'friend'), forest: { ...t('tree', 'up', 'plant'), two: 'tree' },
};

// ───────────────────────────────────────────────────────────────── asking

/** つ や ゆ よ count as small ones wherever a word needs it. */
const BIG: Readonly<Record<string, string>> = { っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お' };
const loud = (s: string): string => [...s].map((c) => BIG[c] ?? c).join('');
const BY_LOUD = new Map(ECHO.map((e) => [loud(e.kana), e.kana]));
/** The spelling the dictionary has for these stones, or null. */
export const spelled = (text: string): string | null => (echoWord(text) ? text : (BY_LOUD.get(loud(text)) ?? null));

/** Politeness pays: any word with をください behind it gives two. */
export const PLEASE = 'をください';
/** Words the water keeps to itself (docs/STORY.md, "If she tries it early"). おりかみ is not a word: it needs its two drops. */
export const SILENT: ReadonlySet<string> = new Set(['てがみ', 'てかみ']);

export type Reply =
  | { readonly kind: 'silent'; readonly text: string }
  | { readonly kind: 'nothing'; readonly text: string; readonly line: string; /** the one stone that is wrong, if she nearly had it */ readonly rocks: number | null }
  | { readonly kind: 'answer'; readonly text: string; readonly kana: string; readonly result: EchoResult; readonly way: Way | null; readonly polite: boolean; /** the picture she laid beside it did not fit */ readonly stoneIgnored: boolean };

/** What rises? `times(kana)` = how often this pool has been asked for the word before (without a picture). */
export function reply(text: string, leaf: string | null, times: (kana: string) => number, asked = 0): Reply {
  if (SILENT.has(text)) return { kind: 'silent', text };
  const polite = text.length > PLEASE.length && text.endsWith(PLEASE), word = polite ? text.slice(0, -PLEASE.length) : text, kana = spelled(word);
  if (!kana) {
    const near = echoAlmost(word).find((e) => e.kana.length === word.length), a = [...word];
    return { kind: 'nothing', text, line: ECHO_NOTHING[asked % ECHO_NOTHING.length], rocks: near ? a.findIndex((c, i) => c !== [...near.kana][i]) : null };
  }
  const e = echo(kana, leaf ?? undefined, times(kana))!;
  return { kind: 'answer', text, kana, result: e.result, way: WAYS[e.result.id] ?? null, polite, stoneIgnored: e.stoneIgnored };
}
/** How many sounds does the word have that this picture means here? The Hand counts them on its fingers. 0 = it cannot say. */
export function soundsOf(leaf: string): number { for (const e of ECHO) for (const r of e.results) if (r.kanji === leaf) return [...e.kana].length; return [...(entryOf(leaf)?.kana ?? '')].length; }
/** Is there still a word that begins like this, with the signs she has? For the bubbles. */
export function promising(text: string, have: ReadonlySet<string>): 0 | 1 | 2 { if (!text) return 0; if (spelled(text)) return 2; const l = loud(text); for (const [k, kana] of BY_LOUD) if (k.startsWith(l) && [...loud(kana)].every((c) => have.has(c))) return 1; return 0; }
