/**
 * IV-D, what stays: the longest breakfast in the world. The till has a third wheel now, who, and every sentence she cranks is played from then on, once in
 * every bar, until she sets another one for the same guest. She reads her score as sentences.
 *
 *   ます     on the beat                          ました    he has done it already: an echo, half a bar later and softer
 *   ません   he sits there with crossed arms, and where he would have been the music has a hole
 *   ましょう for one bar everybody does it, then each goes on with his own
 *
 * 88 beats a minute, sixteen steps a bar, five notes (D E F# A B): whatever stands together fits. The sound is laid one step ahead of the picture's clock,
 * so a late frame is not heard.
 */
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import { flag, type Tail } from '../lang/till';
import type { Deed, Guests, Seated } from './a4d.guests';
import type { Kettle } from './a4d.kettle';

export const BAR = 60 / 88 * 4, STEP = BAR / 16;
export type VerbId = 'nomi' | 'tabe' | 'warai' | 'utai' | 'odori' | 'kiki' | 'mi' | 'tataki' | 'yasumi' | 'ake' | 'otoshi' | 'ii';
export const VERBS: readonly VerbId[] = ['utai', 'tataki', 'odori', 'nomi', 'tabe', 'warai', 'mi', 'ake', 'otoshi', 'kiki', 'yasumi', 'ii'];
/** What it sounds like: steps of the bar, and a number for each (degree of the scale, or loudness). */
interface Part { at: readonly number[]; v: readonly number[]; deed: Deed; /** seconds the act takes when nobody hurries it */ d: number; times?: number }
/* prettier-ignore */
const PARTS: Readonly<Record<VerbId, Part>> = {
  utai:   { at: [0, 4, 8, 12],          v: [0, 1, 2, 3],          deed: 'sing',   d: 2.0 },
  tataki: { at: [0, 3, 6, 8, 11, 14],   v: [0, 2, 1, 0, 3, 2],    deed: 'knock',  d: 1.5, times: 2 },
  odori:  { at: [0, 2, 4, 6, 8, 10, 12, 14], v: [1, .4, .8, .4, 1, .4, .8, .5], deed: 'dance', d: 0 },
  nomi:   { at: [4, 12],                v: [0, 1],                deed: 'sip',    d: 3.4 },
  tabe:   { at: [0, 3, 6, 10, 13],      v: [1, .6, .8, .9, .6],   deed: 'chew',   d: 1.4, times: 2 },
  warai:  { at: [8],                    v: [0],                   deed: 'laugh',  d: 2.6 },
  mi:     { at: [6, 14],                v: [0, 2],                deed: 'look',   d: 3.0 },
  ake:    { at: [4, 10, 12],            v: [1, .5, .9],           deed: 'surprise', d: 1.6, times: 2 },
  otoshi: { at: [7, 15],                v: [0, 1],                deed: 'nod',    d: 1.0, times: 2 },
  kiki:   { at: [13],                   v: [0],                   deed: 'listen', d: 2.4 },
  yasumi: { at: [0],                    v: [0],                   deed: 'sleep',  d: 0 },
  ii:     { at: [0],                    v: [0],                   deed: 'call',   d: 1.9 },
};
const SCALE = [0, 2, 4, 7, 9] as const, tone = (n: number): number => SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
/** The one who plucks the bass is not at the table (it is the table): D, B, G, A, a bar each. step · how loud · how far over the ground */
const GROUND = [0, -3, -7, -5] as const, BASS = [[0, 0.62, 0], [6, 0.34, 0], [8, 0.5, 7], [14, 0.3, 12]] as const;
/** Everybody at the table, in the order of the wheel: which seats they are, where their voice lies (degrees above D4), what they sing. */
export interface Player { readonly who: string; readonly ids: readonly string[]; readonly low: number; readonly sings: string }
/* prettier-ignore */
export const PLAYERS: readonly Player[] = [
  { who: 'frog', ids: ['ka', 'e', 'ru'], low: 3, sings: 'かえる' }, { who: 'guard', ids: ['guard'], low: -8, sings: 'いし' }, { who: 'cat', ids: ['cat'], low: 6, sings: 'ねこ' },
  { who: 'moka', ids: ['moka'], low: -4, sings: 'モカ' }, { who: 'kachi', ids: ['kachi'], low: 0, sings: 'かち' }, { who: 'child', ids: ['child'], low: 7, sings: 'こ' }, { who: 'chika', ids: ['chika'], low: 5, sings: 'チカ' },
  { who: 'night', ids: ['night'], low: -5, sings: 'つき' }, { who: 'day', ids: ['day'], low: -2, sings: 'ひ' }, { who: 'gama', ids: ['gama'], low: -6, sings: 'がま' }, { who: 'karel', ids: ['karel'], low: -10, sings: 'カレル' }, { who: 'tanuki', ids: ['tanuki'], low: 1, sings: 'たぬき' }, { who: 'dog', ids: ['dog'], low: -7, sings: 'いぬ' }, { who: 'kettle', ids: ['kettle'], low: 4, sings: 'やかん' }, { who: 'you', ids: ['you'], low: 2, sings: 'あなた' }, { who: 'all', ids: [], low: 0, sings: 'みんな' },
];
/** Short names leave room in every other bar. */ const sings = (p: Player, k: number, bar: number): boolean => k < Math.max(2, p.sings.length) || bar % 2 === 1;
/** His own word, when 言い is set: lines they have said before (src/lang/lines.ts), or the sign that a stone cuts. */
export const WORD: Readonly<Record<string, string>> = { frog: 'fr.ame', moka: 'mo.coffee', kachi: 'ka.begin', chika: 'ch.self', gama: 'ga.eggs', kettle: 'd4.good', guard: '人', child: '好', night: '月', day: '日' };

export class Band {
  readonly rows = new Map<string, { verb: VerbId; tail: Tail }>(); playing = false; private t = 0; private step = -1; private tutti: VerbId | null = null; private tuttiAt = -1; bar = 0; /** how many bars everybody does the same, the next time */ long = 1; /** They do it now. */ get together(): boolean { return this.tutti !== null && this.bar >= this.tuttiAt; }
  /** Called on every beat (0..3): cups hop, flags swing. */ beat: (n: number, loud: number) => void = () => { /* nobody listens */ }; say: (who: string, text: string) => void = () => { /* nobody speaks */ };
  /** Called for every sound, a sixteenth before one hears it. */ seen: (p: Player, verb: VerbId, v: number, k: number, delay: number) => void = () => { /* nobody looks */ };
  /** Whoever is at the table today. */ readonly players: readonly Player[];
  constructor(readonly guests: Guests, readonly kettle: Kettle, readonly her: () => Courier) { this.players = PLAYERS.filter((p) => (p.who !== 'tanuki' && p.who !== 'dog') || guests.list.some((s) => s.id === p.who)); }
  /** A sentence from the till. */
  set(who: string, verb: VerbId, tail: Tail): void {
    if (tail === 'ましょう') { this.tutti = verb; this.tuttiAt = this.bar + 1; this.start(); return; }
    if (who === 'all') { for (const p of this.players) if (p.who !== 'all') this.rows.set(p.who, { verb, tail }); } else this.rows.set(who, { verb, tail }); this.start(); for (const p of this.players) if (p.who === who || who === 'all') this.pose(p);
  }
  start(): void { if (!this.playing) { this.playing = true; this.t = 0; this.step = -1; this.bar = 0; } }
  clear(): void { this.rows.clear(); this.playing = false; this.tutti = null; for (const p of this.players) this.each(p, (s) => this.guests.deed(s, 'sit', true)); this.kettle.settle('stand'); }
  save(): string { return [...this.rows].map(([w, r]) => `${w}:${r.verb}:${r.tail}`).join(' '); }
  load(s: string): void { for (const x of s.split(' ')) { const [w, v, t] = x.split(':'); if (this.players.some((p) => p.who === w) && v in PARTS) this.rows.set(w, { verb: v as VerbId, tail: t as Tail }); } if (this.rows.size) { this.start(); for (const p of this.players) this.pose(p); } }
  private readonly has = (id: string): boolean => { for (let i = 0; i < this.players.length; i++) if (this.players[i].ids.includes(id)) return this.rows.has(this.players[i].who); return false; };
  /** The sentence that is being played by this one. */
  line(who: string): { romaji: string; english: string } | null { const r = this.rows.get(who); return r ? flag(r.verb, r.tail, who) : null; }
  private each(p: Player, f: (s: Seated) => void): void { for (const s of this.guests.list) if (p.ids.includes(s.id)) f(s); }
  /** Everybody goes back to his own. */ pose_(): void { for (const p of this.players) this.pose(p); }
  /** Who sits there and does nothing, sits there like that. */
  private pose(p: Player): void { const r = this.rows.get(p.who); if (!r) return; const d: Deed = r.tail === 'ません' ? 'cross' : r.verb === 'yasumi' ? 'sleep' : r.verb === 'odori' && r.tail === 'ます' ? 'dance' : p.who === 'tanuki' && r.verb === 'tataki' ? 'drum' : 'sit'; this.each(p, (s) => this.guests.deed(s, d, true)); if (p.who === 'kettle') this.kettle.settle(d === 'cross' ? 'cross' : d === 'sleep' ? 'sleep' : d === 'dance' ? 'dance' : 'stand'); }

  update(dt: number): void {
    if (!this.playing || dt <= 0) return; this.t += dt; const s = Math.floor(this.t / STEP); if (s === this.step) return; if (s > this.step + 4) this.step = s - 1; // (the window was hidden)
    while (this.step < s) { this.step++; this.play(this.step + 1, (this.step + 1) * STEP - this.t); }
  }
  /** Everything that sounds at this step, `delay` seconds from now. */
  private play(step: number, delay: number): void {
    const e = step % 16, bar = Math.floor(step / 16); this.bar = bar; const all = this.tutti && bar >= this.tuttiAt && bar < this.tuttiAt + this.long ? this.tutti : null; if (this.tutti && bar >= this.tuttiAt + this.long) { this.tutti = null; this.long = 1; for (const p of this.players) this.pose(p); }
    if (e % 4 === 0) { this.beat(e / 4, this.rows.size); this.guests.bob(e / 4, this.has); } let hole = false; if (!all) for (const r of this.rows.values()) if (r.tail === 'ません') { const a = PARTS[r.verb].at; if (e === a[0] || (a.length > 3 && e === a[3])) { hole = true; break; } }
    if (!hole && this.rows.size >= 3) for (const b of BASS) if (b[0] === e) audio.sfx('string', { gain: b[1], pitch: GROUND[bar % 4] + b[2], pan: 0, delay }); // from three on somebody has to hold them together
    let n = 0; for (const p of this.players) if (all || this.rows.has(p.who)) n++; const thin = 1 / Math.sqrt(Math.max(1, n * 0.5));
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i]; if (p.who === 'all') continue; const r = this.rows.get(p.who), verb = all ?? r?.verb; if (!verb) continue; const tail: Tail = all ? 'ます' : r!.tail; if (tail === 'ません' || hole) continue;
      const echo = tail === 'ました', part = PARTS[verb], q = echo ? (e + 8) % 16 : e; for (let k = 0; k < part.at.length; k++) if (part.at[k] === q) this.note(p, verb, part.v[k], k, delay, thin * (echo ? 0.42 : 0.8), bar);
      if (q === 0 && !echo) this.act(p, part);
    }
  }
  private act(p: Player, part: Part): void { if (part.d <= 0 || (p.who === 'tanuki' && part.deed === 'knock')) return; const speed = (part.d * (part.times ?? 1)) / BAR; this.each(p, (s) => this.guests.perform(s, part.deed, speed, part.times ?? 1)); if (p.who === 'kettle') void this.kettle.play(part.deed === 'laugh' ? 'laugh' : part.deed === 'call' ? 'scream' : 'nod', { speed }); if (p.who === 'you') void this.her().play((part.deed === 'laugh' ? 'delight' : part.deed === 'look' ? 'look' : 'nod') as never, { speed }); }
  private pan(p: Player): number { for (const s of this.guests.list) if (s.id === p.ids[0]) return Math.max(-0.7, Math.min(0.7, s.at[0] / 5)); return p.who === 'kettle' ? -0.4 : 0; }
  private note(p: Player, verb: VerbId, v: number, k: number, delay: number, g: number, bar: number): void {
    if (verb !== 'utai' || sings(p, k, bar)) if (verb !== 'yasumi' || bar % 2 === 0) this.seen(p, verb, v, k, delay); const pan = this.pan(p), pitch = tone(p.low + (verb === 'tataki' ? v : v)), gain = (x: number): number => Math.min(1, x * g);
    switch (verb) {
      case 'tataki': audio.sfx('xylo', { pitch, gain: gain(0.95), pan, delay }); break;
      case 'utai': { const c = p.sings[k % p.sings.length]; if (sings(p, k, bar)) audio.beat(c, gain(0.95), pan, delay); break; }
      case 'odori': audio.sfx('step', { on: 'wood', gain: gain(0.8 * v), pan, pitch: p.low * 0.6, delay }); break;
      case 'nomi': audio.sfx('slurp', { gain: gain(0.85), pan, pitch: p.low * 0.7 + 3 * v, delay }); break;
      case 'tabe': audio.sfx('crunch', { gain: gain(0.9 * v), pan, pitch: p.low * 0.6, delay }); break;
      case 'warai': audio.sfx('laugh', { gain: gain(0.75), pan, pitch: p.low, delay }); break;
      case 'mi': audio.sfx('rin', { gain: gain(0.6), pan, pitch: tone(p.low + v) - 12 * Math.sign(Math.max(0, p.low)), delay }); break;
      case 'ake': audio.sfx('cork', { gain: gain(0.8 * v), pan, pitch: p.low, delay }); break;
      case 'otoshi': audio.sfx('spoon', { gain: gain(0.8), pan, pitch: v ? 0 : -5, delay }); break;
      case 'kiki': audio.sfx('hm', { gain: gain(0.9), pan, pitch: p.low * 0.8, delay }); break;
      case 'yasumi': if (bar % 2 === 0) audio.sfx('snore', { gain: gain(0.7), pan, pitch: p.low * 0.6, delay }); break;
      case 'ii': audio.sfx('say', { who: this.voice(p), gain: gain(0.8), pan, pitch: p.low * 0.8, delay }); if (bar % 4 === 1 && WORD[p.who]) this.say(p.who, WORD[p.who]); break;
    }
  }
  private voice(p: Player): Seated['voice'] { for (const s of this.guests.list) if (s.id === p.ids[0]) return s.voice; return 'river'; }
}
