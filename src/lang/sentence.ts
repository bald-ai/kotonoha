/**
 * The sentence engine behind the Paper Theatre (Act II) and the Steles (Act IV).
 *
 * Give it a row of tiles, get back either what happens (who does what to whom, and a natural English line),
 * or the one thing that keeps it from being Japanese, said kindly.
 *
 * What it knows is a small, honest piece of real grammar:
 * - the action comes last, everything before it may stand in any order: the particle gives a word its job, not its place
 * - が does it, を gets it done to it, に is where it is aimed, と is together with, は sets the topic and stands in for が or を,
 *   も does the same and adds "too", の joins two nouns. も twice or more is "both … and …": 春も 冬も ある
 * - anything may be left out. たべる。 alone is a whole sentence: somebody eats
 * - silly is not wrong: りんごが ねこを たべる is perfect Japanese
 * - things ある, living beings いる. The other way round is grammatical and means something: see `twist`
 */
import { toRomaji, particleRomaji } from './romaji';

export type ParticleId = 'ga' | 'o' | 'ni' | 'wa' | 'mo' | 'to' | 'no';

export interface NounTile {
  kind: 'noun';
  id: string;
  /** hiragana */
  kana: string;
  /** how the Steles write it */
  kanji?: string;
  en: string;
  /** a cat → "a"; water → "some"; spring, you → "" ; the moon → "the" */
  article: 'a' | 'some' | '' | 'the';
  /** living beings: いる. Everything else: ある */
  alive: boolean;
  /** how you are at it: in the box, on the mountain */
  at?: 'in' | 'on' | 'at';
  /** hangs in the sky: 山の 上 is "above the mountain", not on it */
  sky?: true;
  /** a place word that needs の before it: はこの なか */
  spot?: 'in' | 'on' | 'under';
  /** seasons, times of day, now */
  time?: true;
  /** what 高い and 低い mean for it. No entry: 高い can only mean expensive, and 低い means nothing */
  height?: 'tall' | 'high';
  /** things that have no size: 水は 大きい is not something people say */
  sizeless?: true;
}

export interface ParticleTile {
  kind: 'particle';
  id: ParticleId;
  kana: string;
}

export interface VerbTile {
  kind: 'verb';
  id: string;
  kana: string;
  kanji?: string;
  /** "eats", "eat": third person first */
  en: readonly [string, string];
  /** takes を */
  object?: true;
  /** takes に, and how English says it: rides ON, gives TO, hides IN */
  goal?: 'on' | 'to' | 'in' | 'into' | 'become' | 'be';
  /** may be done together with somebody: と */
  together?: true;
  /** what English says when the object is left out ("something"), if it needs one at all */
  objectless?: string;
  /** a better English verb for certain objects: かく is "draws", but with a book or a name it is "writes" */
  enFor?: Readonly<Record<string, readonly [string, string]>>;
}

export interface AdjTile {
  kind: 'adj';
  id: string;
  kana: string;
  kanji?: string;
  en: string;
}

/** すき. Grammatically "is dear": the one who is liked takes が */
export interface LikeTile {
  kind: 'like';
  id: 'suki';
  kana: string;
  kanji?: string;
}

export interface CopulaTile {
  kind: 'copula';
  id: 'desu';
  kana: string;
}

export type Tile = NounTile | ParticleTile | VerbTile | AdjTile | LikeTile | CopulaTile;

export const PARTICLES: Readonly<Record<ParticleId, ParticleTile>> = {
  ga: { kind: 'particle', id: 'ga', kana: 'が' },
  o: { kind: 'particle', id: 'o', kana: 'を' },
  ni: { kind: 'particle', id: 'ni', kana: 'に' },
  wa: { kind: 'particle', id: 'wa', kana: 'は' },
  mo: { kind: 'particle', id: 'mo', kana: 'も' },
  to: { kind: 'particle', id: 'to', kana: 'と' },
  no: { kind: 'particle', id: 'no', kana: 'の' },
};

/** A noun with everything that hangs on it: the small cat, the cat's umbrella, the inside of the box, the cat and the dog. */
export interface Phrase {
  noun: NounTile;
  adjs: readonly AdjTile[];
  of?: Phrase;
  and?: Phrase;
}

export interface Scene {
  /** id of the verb or adjective, or 'suki', 'is' */
  action: string;
  /** who does it, who it is about */
  agent?: Phrase;
  /** what it is done to, who is liked */
  object?: Phrase;
  /** where it is aimed: the one ridden, the one given to, the place, the thing it becomes */
  goal?: Phrase;
  with?: Phrase;
  /** which of them was put forward with は or も */
  topic?: 'agent' | 'object';
  too?: 'agent' | 'object';
}

/** Grammatical, with a meaning you may not have expected. The scene can play with it. */
export type SentenceTwist =
  | 'comes-alive' // いしが いる
  | 'goes-stiff' // ねこが ある: a stuffed one
  | 'price-tag' // みずは たかい: expensive
  | 'self' // ねこが ねこを たべる
  | 'odd'; // correct, but nobody would say it: いまは おおきい

export type SentenceProblem = 'empty' | 'no-action' | 'action-last' | 'two-actions' | 'jobless' | 'loose-particle' | 'twice' | 'no-room' | 'needs-place' | 'dangling-no';

export type SentenceResult =
  | { ok: true; text: string; romaji: string; english: string; scene: Scene; twist?: SentenceTwist }
  | { ok: false; problem: SentenceProblem; hint: string; /** index of the tile that is stuck */ at?: number };

const spaced = (tiles: readonly Tile[], kanji: boolean): string => {
  let out = '';
  tiles.forEach((t, i) => {
    const glued = t.kind === 'particle' || t.kind === 'copula';
    const w = kanji && 'kanji' in t && t.kanji !== undefined ? t.kanji : t.kana;
    out += (i > 0 && !glued ? ' ' : '') + w;
  });
  return out;
};

export function sentenceText(tiles: readonly Tile[], kanji = false): string {
  return spaced(tiles, kanji);
}

export function sentenceRomaji(tiles: readonly Tile[]): string {
  return tiles.map((t) => (t.kind === 'particle' ? particleRomaji(t.kana) : toRomaji(t.kana))).join(' ');
}

class Stuck {
  constructor(
    readonly problem: SentenceProblem,
    readonly hint: string,
    readonly at?: number,
  ) {}
}

const isPredicate = (t: Tile | undefined): boolean => t !== undefined && (t.kind === 'verb' || t.kind === 'like' || t.kind === 'copula');

/** adj* noun (の adj* noun)* (と phrase)? Returns the phrase and the index after it. */
function phrase(tiles: readonly Tile[], start: number): { p: Phrase; next: number } {
  let i = start;
  const adjs: AdjTile[] = [];
  let t = tiles[i];
  while (t?.kind === 'adj') {
    adjs.push(t);
    t = tiles[++i];
  }
  if (t?.kind !== 'noun') throw new Stuck('jobless', 'Something is missing here: a word for who, or what.', Math.min(i, tiles.length - 1));
  let p: Phrase = { noun: t, adjs };
  i++;
  while (tiles[i]?.kind === 'particle' && tiles[i]?.id === 'no') {
    const after = tiles[i + 1];
    if (after?.kind !== 'noun' && after?.kind !== 'adj') throw new Stuck('dangling-no', 'の holds two words together, like a small rope. The other end is loose.', i);
    const r = nounOnly(tiles, i + 1);
    p = { noun: r.noun, adjs: r.adjs, of: p };
    i = r.next;
  }
  // なかに alone is fine ("inside"), but the inside cannot eat or be eaten
  if (p.noun.spot !== undefined && p.of === undefined && !(tiles[i]?.kind === 'particle' && tiles[i]?.id === 'ni')) throw new Stuck('needs-place', `${cap(p.noun.en)} of what? Tie it to a thing with の.`, i - 1);
  if (tiles[i]?.kind === 'particle' && tiles[i]?.id === 'to' && (tiles[i + 1]?.kind === 'noun' || tiles[i + 1]?.kind === 'adj')) {
    const r = phrase(tiles, i + 1);
    p = { ...p, and: r.p };
    i = r.next;
  }
  return { p, next: i };
}

function nounOnly(tiles: readonly Tile[], start: number): { noun: NounTile; adjs: AdjTile[]; next: number } {
  let i = start;
  const adjs: AdjTile[] = [];
  let t = tiles[i];
  while (t?.kind === 'adj') {
    adjs.push(t);
    t = tiles[++i];
  }
  if (t?.kind !== 'noun') throw new Stuck('dangling-no', 'の holds two words together, like a small rope. The other end is loose.', Math.min(i, tiles.length - 1));
  return { noun: t, adjs, next: i + 1 };
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

// ───────────────────────── English

const isYou = (p: Phrase): boolean => p.noun.id === 'anata' && !p.and;
const plural = (p: Phrase): boolean => p.and !== undefined || p.noun.id === 'anata';

/** "the small cat", "the cat's umbrella", "you", "the cat and the dog". `first` = introduce it: "a cat" */
function np(p: Phrase, first = false): string {
  // a chain of three or more reads "a, b and c"
  const chain = links(p);
  if (chain.length > 1) {
    const each = chain.map((q) => np(q, first));
    return `${each.slice(0, -1).join(', ')} and ${each[each.length - 1]}`;
  }
  const adjs = p.adjs.map((a) => a.en.split(',')[0]).join(', ');
  let s: string;
  if (p.noun.spot !== undefined && p.of) s = `${{ in: 'inside', on: 'top', under: 'bottom' }[p.noun.spot]} of ${np(p.of)}`;
  else if (p.of) s = `${isYou(p.of) ? 'your' : possessive(np(p.of))} ${adjs ? `${adjs} ` : ''}${p.noun.en}`;
  else {
    const art = p.noun.article === '' ? '' : first ? { a: 'a', some: 'some', the: 'the' }[p.noun.article] : 'the';
    const body = `${adjs ? `${adjs} ` : ''}${p.noun.en}`;
    s = art === '' ? body : `${art === 'a' && /^[aeiou]/.test(body) ? 'an' : art} ${body}`;
  }
  return s;
}
/** The members of "the cat and the dog and …", each on its own. */
function links(p: Phrase): Phrase[] {
  const out: Phrase[] = [];
  for (let q: Phrase | undefined = p; q; q = q.and) {
    const { and: _rest, ...alone } = q;
    out.push(alone);
  }
  return out;
}
const possessive = (s: string): string => (s.endsWith('s') ? `${s}'` : `${s}'s`);

/** where: "in the box", "on the mountain", "under the bridge". Things of the sky are above, not on */
function where(p: Phrase, fallback: 'in' | 'on' | 'at' = 'in', sky = false): string {
  if (p.noun.spot !== undefined && !p.of) return { in: 'inside', on: 'on top', under: 'underneath' }[p.noun.spot];
  if (p.noun.spot !== undefined && p.of) return `${sky && p.noun.spot === 'on' ? 'above' : p.noun.spot} ${np(p.of)}`;
  return `${p.noun.at ?? fallback} ${np(p)}`;
}

const be = (p: Phrase): string => (plural(p) ? 'are' : 'is');

function adjEnglish(a: AdjTile, n: NounTile): string {
  if (a.id === 'takai') return n.height ?? 'expensive';
  return a.en.split(',')[0] ?? a.en;
}

/** What it is, as a predicate: "a letter", "winter", "the moon" */
function asPredicate(p: Phrase): string {
  if (p.noun.article === 'some' && p.adjs.length === 0 && !p.of) return p.noun.en;
  return np(p, true);
}

// ───────────────────────── Reading a row of tiles

export function readSentence(tiles: readonly Tile[]): SentenceResult {
  try {
    return understand(tiles);
  } catch (e) {
    if (e instanceof Stuck) return e.at === undefined ? { ok: false, problem: e.problem, hint: e.hint } : { ok: false, problem: e.problem, hint: e.hint, at: e.at };
    throw e;
  }
}

function understand(tiles: readonly Tile[]): SentenceResult {
  if (tiles.length === 0) throw new Stuck('empty', 'An empty stage. It has its charm.');
  const end = tiles.length - 1;
  const last = tiles[end];

  // です after an adjective is only politeness: みずは おおきいです
  if (last?.kind === 'copula' && tiles[end - 1]?.kind === 'adj') return understandPolite(tiles);

  const early = tiles.findIndex((t, i) => i < end && isPredicate(t));
  if (early >= 0) {
    if (isPredicate(last) || last?.kind === 'adj') throw new Stuck('two-actions', 'Two things happen at once here. One sentence, one action.', early);
    throw new Stuck('action-last', 'In Japanese the action always comes last.', early);
  }
  if (last === undefined || last.kind === 'particle') throw new Stuck('no-action', 'And then? Something has to happen at the end.', end);
  if (last.kind === 'noun') throw new Stuck('no-action', 'And then? Something has to happen at the end.', end);

  /** everything before the action */
  const front = tiles.slice(0, end);
  const jobs = new Map<ParticleId, Phrase>();
  let i = 0;
  let what: Phrase | undefined;
  while (i < end) {
    const t = tiles[i];
    if (t?.kind === 'particle') throw new Stuck('loose-particle', `${t.kana} has nothing to hold on to. It always follows a word.`, i);
    const from = i;
    const r = phrase(front, i);
    const after = tiles[r.next];
    if (last.kind === 'copula' && r.next === end) {
      what = r.p;
      i = r.next;
      continue;
    }
    if (after?.kind !== 'particle' || after.id === 'no') {
      throw new Stuck('jobless', `Nobody has told ${np(r.p)} what to do. It needs a small word after it.`, r.next - 1);
    }
    if (after.id === 'mo' && jobs.has('mo')) {
      // 春も 夏も 秋も: hang the next one on the end of the chain
      const all = [...links(jobs.get('mo') as Phrase), ...links(r.p)];
      jobs.set('mo', all.reduceRight<Phrase | undefined>((rest, q) => (rest ? { ...q, and: rest } : q), undefined) as Phrase);
      i = r.next + 1;
      continue;
    }
    if (jobs.has(after.id)) throw new Stuck('twice', TWICE[after.id] ?? 'Twice the same small word. One of them has to go.', r.next);
    jobs.set(after.id, r.p);
    i = r.next + 1;
    if (i === from) break;
  }
  return assemble(tiles, last, jobs, what);
}

const TWICE: Partial<Record<ParticleId, string>> = {
  ga: 'Two が. Both of them want to do it. Only one can.',
  o: 'Two を. One thing at a time.',
  wa: 'Two は. A sentence can only be about one thing.',
  ni: 'Two に. It cannot go to two places at once.',
};

function understandPolite(tiles: readonly Tile[]): SentenceResult {
  const r = understand(tiles.slice(0, -1));
  return r.ok ? { ...r, text: sentenceText(tiles), romaji: sentenceRomaji(tiles) } : r;
}

function assemble(tiles: readonly Tile[], last: Tile, jobs: ReadonlyMap<ParticleId, Phrase>, what: Phrase | undefined): SentenceResult {
  const ga = jobs.get('ga');
  const o = jobs.get('o');
  const ni = jobs.get('ni');
  const to = jobs.get('to');
  const wa = jobs.get('wa');
  const mo = jobs.get('mo');
  const done = (english: string, scene: Scene, twist?: SentenceTwist): SentenceResult => {
    const base = { ok: true as const, text: sentenceText(tiles), romaji: sentenceRomaji(tiles), english: cap(english) + (/[?.…]$/.test(english) ? '' : '.'), scene };
    return twist ? { ...base, twist } : base;
  };
  const refuse = (p: ParticleId, why: string): never => {
    throw new Stuck('no-room', why, tiles.findIndex((t) => t.kind === 'particle' && t.id === p));
  };

  // ── X は Y です
  if (last.kind === 'copula') {
    if (!what) throw new Stuck('no-action', 'です wants something before it: X は Y です, X is Y.');
    for (const p of ['o', 'ni', 'to'] as const) if (jobs.has(p)) refuse(p, `です only says what something is. It has no use for ${PARTICLES[p].kana}.`);
    const x = wa ?? mo ?? ga;
    if (!x) return done(`it is ${asPredicate(what)}`, { action: 'is', goal: what });
    const scene: Scene = { action: 'is', agent: x, goal: what, ...(wa ? { topic: 'agent' as const } : {}), ...(mo ? { too: 'agent' as const } : {}) };
    if (x.noun.id === 'ima') return done(what.noun.time ? `it is ${asPredicate(what)} now` : `right now it is ${asPredicate(what)}`, scene, what.noun.time ? undefined : 'odd');
    return done(`${np(x)} ${be(x)} ${mo ? 'also ' : ''}${asPredicate(what)}`, scene, x.noun.id === what.noun.id && !what.of && !x.of ? 'self' : undefined);
  }

  // ── X は おおきい
  if (last.kind === 'adj') {
    for (const p of ['o', 'ni', 'to'] as const) if (jobs.has(p)) refuse(p, `${last.kana} only says what something is like. It has no use for ${PARTICLES[p].kana}.`);
    if (ga && (wa ?? mo)) refuse('ga', `${last.kana} is about one thing. Choose which.`);
    const x = wa ?? mo ?? ga;
    if (!x) return done(`it is ${last.en.split(',')[0] ?? last.en}`, { action: last.id });
    const n = x.noun;
    const scene: Scene = { action: last.id, agent: x, ...(wa ? { topic: 'agent' as const } : {}), ...(mo ? { too: 'agent' as const } : {}) };
    const english = `${np(x)} ${be(x)} ${mo ? 'also ' : ''}${adjEnglish(last, n)}`;
    if (last.id === 'takai' && n.height === undefined) return done(english, scene, n.time || n.id === 'anata' ? 'odd' : 'price-tag');
    if (last.id === 'hikui' && n.height === undefined) return done(english, scene, 'odd');
    if ((last.id === 'ookii' || last.id === 'chiisai') && (n.sizeless || n.time)) return done(english, scene, 'odd');
    return done(english, scene);
  }

  // ── X は Y が すき
  if (last.kind === 'like') {
    for (const p of ['o', 'ni', 'to'] as const) if (jobs.has(p)) refuse(p, p === 'o' ? 'すき takes が, not を. The one you like is not something you do. It just is dear to you.' : `すき has no use for ${PARTICLES[p].kana}.`);
    if (ga) {
      const who = wa ?? mo;
      // nobody named: somebody, as with the verbs. Never "I": the first "I" of the game is in the Letter (STORY.md, rule 4)
      if (!who) return done(`somebody likes ${np(ga)}`, { action: 'suki', object: ga });
      return done(`${np(who)} ${plural(who) ? 'like' : 'likes'} ${np(ga)}${mo ? ', too' : ''}`, { action: 'suki', agent: who, object: ga, topic: 'agent', ...(mo ? { too: 'agent' as const } : {}) }, who.noun.id === ga.noun.id ? 'self' : undefined);
    }
    const dear = wa ?? mo;
    if (!dear) return done('somebody likes somebody', { action: 'suki' });
    return done(`somebody likes ${np(dear)}${mo ? ', too' : ''}`, { action: 'suki', object: dear, topic: 'object', ...(mo ? { too: 'object' as const } : {}) });
  }

  // ── verbs
  if (last.kind !== 'verb') throw new Stuck('no-action', 'And then? Something has to happen at the end.');
  const v = last;
  if (o && !v.object) refuse('o', NO_OBJECT[v.id] ?? `${v.kana} is not done to anybody. It has no use for を.`);
  if (ni && !v.goal) refuse('ni', `${v.kana} does not go anywhere. It has no use for に.`);
  if (to && !v.together) refuse('to', `${v.kana} is not something you do together. と has no place here.`);

  let agent = ga;
  let object = o;
  let topic: Scene['topic'];
  let too: Scene['too'];
  /** は and も take over the job that is still free: first the doer, then the thing it is done to */
  const place = (p: Phrase, particle: 'wa' | 'mo'): void => {
    const thingOnly = !p.noun.alive && agent === undefined && object === undefined && v.object && !p.and;
    if (agent === undefined && !thingOnly) {
      agent = p;
      if (particle === 'wa') topic = 'agent';
      else too = 'agent';
    } else if (object === undefined && v.object) {
      object = p;
      if (particle === 'wa') topic = 'object';
      else too = 'object';
    } else refuse(particle, `${PARTICLES[particle].kana} has nothing left to do here. All the jobs are taken.`);
  };
  // は first, whichever stands first in the row: ねこは さかなも たべる = さかなも ねこは たべる
  if (wa) place(wa, 'wa');
  if (mo) place(mo, 'mo');

  const scene: Scene = { action: v.id };
  if (agent) scene.agent = agent;
  if (object) scene.object = object;
  if (ni) scene.goal = ni;
  if (to) scene.with = to;
  if (topic) scene.topic = topic;
  if (too) scene.too = too;

  if (v.goal === 'be') return exists(v, scene, done);
  if (v.goal === 'become') {
    const x = agent ? np(agent) : 'it';
    const verb = agent && plural(agent) ? 'become' : 'becomes';
    if (!ni) return done(`${x} ${verb} … what?`, scene, 'odd');
    return done(`${x} ${too === 'agent' ? 'also ' : ''}${verb} ${asPredicate(ni)}`, scene, agent && agent.noun.id === ni.noun.id ? 'self' : undefined);
  }

  const who = agent ? np(agent) : 'somebody';
  const words = (object && v.enFor?.[object.noun.id]) ?? v.en;
  const verb = agent && plural(agent) ? words[1] : words[0];
  const at = ni && v.goal ? ` ${aim(v.goal, ni)}` : '';
  const mate = to ? ` with ${np(to)}` : '';
  const same = agent !== undefined && object !== undefined && agent.noun.id === object.noun.id && !object.of && !agent.of ? ('self' as const) : undefined;
  if (topic === 'object' && object && agent) {
    const it = plural(object) && !isYou(object) ? 'them' : isYou(object) ? 'you' : 'it';
    return done(`${np(object)}? ${cap(who)} ${verb} ${it}${at}${mate}`, scene, same);
  }
  const obj = object ? ` ${np(object)}` : v.objectless ? ` ${v.objectless}` : '';
  if (too === 'agent' && agent?.and) return done(`${agent.and.and ? 'all of them, ' : 'both '}${who}${agent.and.and ? ',' : ''} ${verb}${obj}${at}${mate}`, scene, same);
  const tail = too === 'object' || too === 'agent' ? ', too' : '';
  return done(`${who} ${verb}${obj}${at}${mate}${tail}`, scene, same);
}

const NO_OBJECT: Readonly<Record<string, string>> = {
  odoru: 'You can dance, but you cannot dance somebody. Here おどる has no use for を.',
  neru: 'You cannot sleep somebody. ねる has no use for を.',
  iru: 'いる only says that somebody is there. It does nothing to anybody.',
  aru: 'ある only says that something is there. It does nothing to anything.',
  noru: 'What you ride on takes に, not を: いぬに のる.',
  naru: 'What you turn into takes に, not を.',
};

function aim(goal: NonNullable<VerbTile['goal']>, p: Phrase): string {
  if (p.noun.spot !== undefined && !p.of) return where(p);
  if (p.noun.spot !== undefined && p.of) return goal === 'to' || goal === 'into' ? `${goal === 'into' && p.noun.spot === 'in' ? 'into' : `to the ${p.noun.spot === 'in' ? 'inside of' : p.noun.spot === 'on' ? 'top of' : 'foot of'}`} ${np(p.of)}` : `${p.noun.spot} ${np(p.of)}`;
  if (goal === 'in') return where(p, 'in');
  return `${goal} ${np(p)}`;
}

function exists(v: VerbTile, scene: Scene, done: (e: string, s: Scene, t?: SentenceTwist) => SentenceResult): SentenceResult {
  const x = scene.agent;
  if (!x) return done(scene.goal ? `there is something ${where(scene.goal)}` : v.id === 'iru' ? 'somebody is there' : 'something is there', scene);
  const wrong: SentenceTwist | undefined = v.id === 'iru' && !x.noun.alive ? (x.noun.time ? 'odd' : 'comes-alive') : v.id === 'aru' && x.noun.alive ? 'goes-stiff' : undefined;
  const mate = scene.with ? ` with ${np(scene.with)}` : '';
  const also = scene.too === 'agent' ? ', too' : '';
  const place = scene.goal ? ` ${where(scene.goal, 'in', x.noun.sky)}` : '';
  const moral = wrong === 'comes-alive' ? ', and it is alive' : wrong === 'goes-stiff' ? ', a stuffed one' : '';
  // は: we already talk about it, "the cat is in the box". が: it is news, "there is a cat in the box"
  // 春も 冬も ある: there is spring, and winter too
  const several = scene.too === 'agent' ? links(x) : [];
  if (several.length > 1) {
    const names = several.map((q) => asPredicate(q));
    const is = several.every((q) => q.noun.time || q.noun.article === 'some') ? 'is' : 'are';
    const list = names.length === 2 ? `${names[0]}, and ${names[1]} too` : names.map((n, k) => (k === 0 ? n : `and ${n}`)).join(', ');
    return done(`there ${is} ${list}${place}`, scene, wrong === 'goes-stiff' ? wrong : undefined);
  }
  const known = scene.topic === 'agent' || scene.too === 'agent' || isYou(x) || (x.noun.article === 'the' && !x.and);
  if (known) return done(`${np(x)} ${be(x)}${place || ' here'}${mate}${also}${moral}`, scene, wrong);
  return done(`there ${be(x)} ${x.and ? np(x, true) : asPredicate(x)}${place}${mate}${moral}`, scene, wrong);
}
