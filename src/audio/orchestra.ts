/**
 * The players and the conductor. Reads a theme (score.ts notation), performs it like people would (they breathe, they are never exactly together,
 * they lean into a phrase), and renders it in small blocks. Knows nothing about browsers: the worker streams it, node renders the same samples to WAV.
 */
import { Biquad, Rng, clamp, db, smooth } from './dsp.ts';
import { FLUTES, Flute, type FluteArt } from './flute.ts';
import { BELLS, ModalVoice, type BellName } from './modal.ts';
import { Pad, type PadKind } from './pad.ts';
import { HITS } from './perc.ts';
import { PluckVoice, TONES, type PluckArt, type PluckTone } from './pluck.ts';
import { changes, chord, drums, held, length, parse, pattern, pitch, type Chord, type Ev } from './score.ts';
import type { SpaceId } from './space.ts';
import { Studio } from './studio.ts';
import { Wind, type WindTone } from './wind.ts';

export const BLOCK = 128;
/** Louder than this no sample of the music gets (before the page's faders). */
const PEAK = 0.37, TUNE = ['solo', 'mel', 'day', 'night', 'tree1', 'riff', 'sing', 'hi'];
export type PartIn = keyof typeof TONES | keyof typeof FLUTES | BellName | PadKind | `drum:${string}`;
export interface PartDef {
  in: PartIn;
  lay: number;        // plays when at least this many layers are on
  until?: number;     // … and at most this many
  vol: number;        // dB, on top of the instrument's reference level
  pan?: number;
  send?: number;      // dB into the room, default -10
  tr?: number;        // transpose
  soft?: number;      // 0..1 rounder pick for the whole part
  late?: number;      // ms behind the beat
  swell?: number;     // pads: seconds to fade in
  bright?: number;    // pads and strings 0..1
  damp?: number;      // bells: shorten
  hot?: number;       // dB more or less at full intensity
  tag?: string;       // plays only when the mood names it: 'spring+winter'
  folk?: boolean;     // a tune that people bring note by note: only the first n of every eight notes sound (see Orchestra.folk)
}
export interface Section {
  bars?: number; ch?: string; tempo?: number; rit?: number; p: Record<string, string>;
  own?: Record<string, [lag: number, pace: number]>; // players who are not listening to the others: how many beats late, how much slower
}
export interface Theme {
  bpm: number; beats: number; key: string; scale: string; space: SpaceId; gain: number;
  wind: WindTone & { void: number; full: number };
  chords: Record<string, string>; pats: Record<string, string[]>; parts: Record<string, PartDef>;
  sec: Record<string, Section>;
  form: string;                      // the order of sections, for ever. '? A B C': A first, then by lot, never one of the last few again
  front?: [dB: number, who?: string]; // by how much the tune comes forward from the band, so that one can hum it; who carries it here besides solo and mel
  tune?: [section: string, part: string, bars?: number]; // the bars one can hum (tunes.ts); found by itself if it is not named
  void?: string;                     // what is played while no word has come back (themes/white.ts)
  act?: 'home' | 'stone' | 'river' | 'lantern' | 'summit'; // whose players give the cues here (cues.ts)
  mood?: string;                     // the mood when nobody names one (players with a `tag` are silent unless it is theirs)
  moods?: Record<string, string>;    // other forms that a scene can ask for (day/night)
  stages?: [layers: number, form: string][]; // the form itself may change with what has come back; ascending
  steady?: boolean;                  // always everybody, always in this order: pieces that tell something from beginning to end
  swing?: number;                    // 0 straight … 0.33 triplets: how late the off-beat half comes
  human?: number;                    // 1 people, 0 machines
  grow?: readonly number[];          // dB for 1 to 7 layers: so that a place grows evenly with its words, not only at the moment when the flute comes in (measured, themes/index.ts)
}

/** Drum hits are rendered once and shared by everybody. */
export class Rack {
  private m = new Map<string, Float32Array[]>(); private sr: number;
  constructor(sr: number) { this.sr = sr; }
  get(name: string): Float32Array[] {
    let a = this.m.get(name); if (!a) { const h = HITS[name]; if (!h) throw new Error(`no drum ${name}`); a = Array.from({ length: h[1] }, (_, i) => h[2](new Studio(this.sr, h[0], i * 31 + name.length * 7 + 1)).l); this.m.set(name, a); }
    return a;
  }
}

/** The resonances of the body, each a little more to the left or to the right: one string in, a wide wooden instrument out. */
class Body {
  private a: Biquad[]; private gl: number[]; private gr: number[]; private e: Biquad[]; private dry: number; private kick = 0; private kp = 0; private kn: number; private x = new Float32Array(BLOCK); private t = new Float32Array(BLOCK);
  constructor(t: PluckTone, sr: number) {
    this.a = t.body.map(([f, q]) => new Biquad('bp', f, q, sr)); this.dry = t.dry; this.kn = Math.round(0.0016 * sr); this.kp = this.kn;
    const side = (i: number): number => (Math.PI / 4) * (1 + [0.62, -0.62, -0.3, 0.45][i % 4]); this.gl = t.body.map((x, i) => db(x[2]) * 0.707 * Math.cos(side(i))); this.gr = t.body.map((x, i) => db(x[2]) * 0.707 * Math.sin(side(i)));
    this.e = [new Biquad('hp', t.hp, 0.7, sr), new Biquad('lp', t.lp, 0.6, sr)];
  }
  hit(x: number): void { this.kick = x; this.kp = 0; }
  run(m: Float32Array, l: Float32Array, r: Float32Array, n: number): void {
    const { x, t } = this; x.set(m); for (let i = 0; i < n && this.kp < this.kn; i++) x[i] += this.kick * 0.5 * Math.sin((Math.PI * this.kp++) / this.kn);
    this.e[0].run(x, 0, n); this.e[1].run(x, 0, n); for (let i = 0; i < n; i++) l[i] = r[i] = x[i] * this.dry; // (the kick is so short that it may be heard directly, too)
    for (let k = 0; k < this.a.length; k++) { const p = this.gl[k], q = this.gr[k]; t.set(x); this.a[k].run(t, 0, n); for (let i = 0; i < n; i++) { const y = t[i]; l[i] += y * p; r[i] += y * q; } }
  }
}

/** Levels that make every instrument about equally loud when its part says 0 dB (measured: tools/audio-check.mjs --ref). */
const REF: Record<string, number> = {
  koto: -3.5, finger: -4, bass: -3.8, shami: 1.4, shaku: -9.8, bue: -9.8, lips: -9.8, bonsho: 7, rin: 3.4, furin: 3.2, celesta: 2.5, box: 1.5, wood: 7, ishi: 4, jar: 4.9, kane: 6.5, sho: 4.3, paper: -4.6, warm: 0.6, bow: -5,
  taiko: 0, taikoSoft: 0.5, rim: 5, shime: 4.5, tsuzumi: -1, mokugyo: 2.5, mokuHi: 3, block: 4, hyoshigi: 1, suzu: 2.5, suzuLong: 2, brush: 5, drop: 1, frog: 5,
};

interface Shot { buf: Float32Array; pos: number; rate: number; g: number; wait: number }
interface Go { t: number; s: Strip; m: number; v: number; d: number; a: string; tie: boolean; end: boolean; ring: number; g: number }

class Strip {
  on = false; level = 0; readonly kind: 'pluck' | 'flute' | 'bell' | 'pad' | 'drum';
  private pv: PluckVoice[] = []; private bv: ModalVoice[] = []; private fl?: Flute; private pd?: Pad; private shots: Shot[] = []; private take = 0; private body?: Body; readonly name: string;
  private m = new Float32Array(BLOCK); private l = new Float32Array(BLOCK); private r = new Float32Array(BLOCK); private gl: number; private gr: number; private sd: number; private base: number; private idle = 9e9;
  readonly def: PartDef; private sr: number; private rng: Rng; private rack: Rack; heat = 1; private now = 1; private hpL: Biquad; private hpR: Biquad;
  constructor(def: PartDef, sr: number, rng: Rng, rack: Rack) {
    this.def = def; this.sr = sr; this.rng = new Rng(rng.i(1e9)); this.rack = rack; const id = def.in; this.name = id;
    this.kind = id.startsWith('drum:') ? 'drum' : id in TONES ? 'pluck' : id in FLUTES ? 'flute' : id in BELLS ? 'bell' : 'pad';
    if (this.kind === 'drum') { this.name = id.slice(5); rack.get(this.name); }
    if (this.kind === 'pluck') this.body = new Body(TONES[id as 'koto'], sr);
    if (this.kind === 'flute') this.fl = new Flute(sr, rng.i(1e9), FLUTES[id as 'shaku']);
    if (this.kind === 'pad') this.pd = new Pad(sr, rng.i(1e9));
    this.base = db(def.vol + (REF[this.name] ?? 0)); const p = ((def.pan ?? 0) + 1) * Math.PI * 0.25; this.gl = Math.cos(p) * 1.414; this.gr = Math.sin(p) * 1.414; this.sd = db(def.send ?? -10);
    const hp = this.kind === 'flute' ? 190 : this.kind === 'pad' ? (id === 'bow' ? 60 : 110) : 30; this.hpL = new Biquad('hp', hp, 0.7, sr); this.hpR = new Biquad('hp', hp, 0.7, sr);
  }

  play(e: Go, wait: number): void {
    const { a, m, v } = e, has = (c: string): boolean => a.includes(c), vel = clamp(v + (has('>') ? 0.16 : 0), 0.08, 1); this.idle = 0;
    if (this.kind === 'pluck') {
      const art: PluckArt = { soft: has('o') ? 0.9 : this.def.soft ?? 0 }; if (has("'")) art.damp = Math.max(0.1, e.d * 0.45); else if (e.ring < 90) art.damp = e.ring;
      if (has('%')) art.vib = 32; if (has('^')) art.bend = 2; if (has('v')) art.release = 2; if (has('_')) art.release = -2; if (has('*')) art.harm = true;
      let q: PluckVoice | undefined; for (const x of this.pv) { if (x.midi === m && x.on) x.stop(wait, 0.05); if (!x.on) q = x; }
      if (!q) { if (this.pv.length < 16) { q = new PluckVoice(this.sr, this.rng.i(1e9)); this.pv.push(q); } else q = this.pv.reduce((b, x) => (x.level < b.level ? x : b)); }
      q.start(m, vel, TONES[this.def.in as 'koto'], art, wait); this.body!.hit(q.slap);
    } else if (this.kind === 'flute') {
      const art: FluteArt = { tie: e.tie, end: e.end }; if (has('_')) art.slide = -2; if (has('=')) art.slide = 2; if (has('&')) art.grace = 2; if (has('\\')) art.fall = 1.6; if (has('!')) art.breath = 0.8; if (has('%')) art.vib = 1.5;
      this.fl!.note(m, vel, e.d * (has("'") ? 0.45 : e.end ? 0.96 : 0.985), art, wait);
    } else if (this.kind === 'bell') {
      let q = this.bv.find((x) => !x.on); if (!q) { if (this.bv.length < 12) { q = new ModalVoice(this.sr, this.rng.i(1e9)); this.bv.push(q); } else q = this.bv.reduce((b, x) => (x.level < b.level ? x : b)); }
      q.start(m, vel, BELLS[this.def.in as BellName], wait, 0, has("'") ? 0.25 : this.def.damp ?? 99);
    } else if (this.kind === 'pad') this.pd!.note(this.def.in as PadKind, m, vel, e.d, Math.min(this.def.swell ?? 1.6, e.d * 0.7), 1.1 * (this.def.swell ?? 1.6) + 0.3, wait, this.def.bright ?? 0.5);
    else { const b = this.rack.get(this.name); let k = this.rng.i(b.length); if (k === this.take) k = (k + 1) % b.length; this.take = k; this.shots.push({ buf: b[k], pos: 0, rate: Math.exp(this.rng.g() * 0.018 + (m - 60) * 0.05776), g: vel ** 1.5, wait }); }
  }
  /** Leave the music without a bump. */
  leave(): void { this.pd?.release(1.8); }

  render(dl: Float32Array, dr: Float32Array, sl: Float32Array, sr: Float32Array, n: number): void {
    if (this.idle > 40) return;
    const { m, l, r } = this; let live = false; l.fill(0); r.fill(0);
    if (this.kind === 'pluck') { m.fill(0); for (const v of this.pv) if (v.on) { v.render(m, n); live = true; } this.body!.run(m, l, r, n); }
    else if (this.kind === 'flute') { live = this.fl!.on; this.fl!.render(l, n); r.set(l); }
    else if (this.kind === 'bell') { for (const v of this.bv) if (v.on) { v.render(l, r, n); live = true; } }
    else if (this.kind === 'pad') { live = this.pd!.on; this.pd!.render(l, r, n); }
    else {
      for (let k = this.shots.length - 1; k >= 0; k--) {
        const s = this.shots[k]; live = true; let i = 0; if (s.wait > 0) { i = Math.min(s.wait, n); s.wait -= i; }
        const { buf, rate, g } = s; let p = s.pos; const end = buf.length - 1; for (; i < n && p < end; i++) { const j = p | 0, y = (buf[j] + (buf[j + 1] - buf[j]) * (p - j)) * g; l[i] += y; r[i] += y; p += rate; } s.pos = p; if (p >= end) this.shots.splice(k, 1);
      }
    }
    this.idle = live ? 0 : this.idle + 1; this.hpL.run(l, 0, n); this.hpR.run(r, 0, n);
    const h0 = this.now, h1 = (this.now += (this.heat - h0) * 0.012), dh = (h1 - h0) / n, a = this.gl * this.base, b = this.gr * this.base, s = this.sd; let pk = 0, h = h0;
    for (let i = 0; i < n; i++) { h += dh; const x = l[i] * a * h, y = r[i] * b * h; dl[i] += x; dr[i] += y; sl[i] += x * s; sr[i] += y * s; if (x > pk) pk = x; }
    this.level = pk;
  }
}

export class Orchestra {
  readonly theme: Theme; private sr: number; private rng: Rng; private strips: Record<string, Strip> = {}; private chords: Record<string, Chord> = {}; private scale: number[];
  private q: Go[] = []; private qi = 0; private pos = 0; private secStart = 0; private secName = ''; private nextBar = 0; private bars: number[] = []; private bar = 0; private form: string[] = []; private fi = -1; private lot = false; private been: number[] = []; private mode = ''; private want = ''; private near = ''; private tags = new Map<string, number>(); private nFolk = 8; private nLay: number; private heat = 0.5; private wind: Wind; private wl = new Float32Array(BLOCK); private wr = new Float32Array(BLOCK); private wg = 0; private passes: Record<string, number> = {};
  /** What is playing, for tools and tests. */
  log?: (t: number, what: string) => void;
  onNote?: (t: number, part: string, m: number, d: number, v: number) => void;

  constructor(theme: Theme, sr: number, rack: Rack, o: { seed?: number; layers?: number; mood?: string; start?: number; folk?: number; /** never more players than this at a time */ most?: number } = {}) {
    this.most = o.most ?? 99;
    this.theme = theme; this.sr = sr; this.rng = new Rng((o.seed ?? 1) * 7919 + 17); this.nLay = o.layers ?? 99; this.mood(o.mood ?? ''); this.nFolk = o.folk ?? 8;
    this.scale = theme.scale.split(' ').map((x) => pitch(x + '4')[0] % 12);
    for (const [k, v] of Object.entries(theme.chords)) this.chords[k] = chord(v);
    const who = players(theme); for (const [k, d] of Object.entries(theme.parts)) if (who.has(k)) this.strips[k] = new Strip(d, sr, this.rng, rack);
    this.wind = new Wind(sr, 11, theme.wind); this.secStart = Math.round((o.start ?? 0.05) * sr); this.begin();
  }

  /** Something has come back: the piece begins again at the next bar, with its tune and with everybody who is there now. */
  layers(n: number): void { if (n > this.nLay) { this.fresh = true; if (this.pos - this.began > 9 * this.sr && !this.theme.steady) this.again = true; } this.nLay = n; }
  private again = false; private began = 0;
  /** One mood, or several joined with +, each with a loudness if you like: 'winter:1+spring:0.25'. near: the one the player stands closest to; the others move into the background. */
  mood(m: string, near = ''): void { this.want = m; this.near = near; this.tags = new Map(m === 'all' ? [] : m.split('+').filter(Boolean).map((x) => { const [k, v] = x.split(':'); return [k, v === undefined ? 1 : +v]; })); this.trim(); }
  /** How many people have given their note to the tune of the act (0..8). */
  folk(n: number): void { this.nFolk = n; }
  intensity(x: number): void { this.heat = clamp(x, 0, 1); this.trim(); }
  private plan(): string { const { theme: t, nLay: n } = this; if (n <= 0 && t.void) return '~void'; if (this.want && t.moods?.[this.want]) return this.want; let k = -1; t.stages?.forEach(([min], i) => { if (n >= min) k = i; }); return k < 0 ? '' : '~' + k; }
  private formOf(plan: string): string { const t = this.theme; return plan === '~void' ? t.void! : plan === '' ? t.form : plan[0] === '~' ? t.stages![+plan.slice(1)][1] : t.moods![plan]; }
  private active(d: PartDef, name = ''): boolean { return !this.rest.has(name) && (name === this.sings || (this.nLay >= d.lay && this.nLay <= (d.until ?? 999))) && (!d.tag || !this.tags.size || this.tags.has(d.tag)); }
  /**
   * Who keeps still for one section. A place is played for ten minutes and its tunes last two or three, so the same tune comes in other clothes every time:
   * 0 everybody · 1 no drums · 2 the koto has the tune and the flute listens · 3 the flute over held chords · 4 a rest: one string, one chord, air.
   * The first section after something has come back is always 0: that is the reward. The more excited it is, the more often everybody plays.
   */
  private dress(sec: Section): void { this.choose(sec); if (this.mode === '~void') return;
    // whatever anybody wears: somebody has the tune
    const can = Object.keys(sec.p).filter((k) => this.sing.has(k) && sec.p[k][0] !== '@'); if (can.length && !can.some((k) => this.active(this.strips[k].def, k))) { const k = can.includes('solo') ? 'solo' : can[0]; this.rest.delete(k); this.sings = k; }
  }
  private choose(sec: Section): void {
    const { rest, rng, heat } = this, was = this.look; rest.clear(); this.sings = ''; this.look = 0;
    if (this.fresh || this.theme.steady || this.nLay < 3 || this.form.length < 3 || heat > 0.85) { this.fresh = false; return; }
    let k: number; do k = rng.pick(heat > 0.6 ? [0, 0, 1, 2] : heat < 0.3 ? [1, 2, 3, 4, 4] : [0, 0, 1, 2, 3, 4]); while (k === was && k > 0); this.look = k; if (!k) return;
    const solo = !!sec.p.solo && !!sec.p.mel;
    for (const p of Object.keys(sec.p)) {
      const drum = this.strips[p].kind === 'drum' && p !== 'heart', extra = p === 'hi' || p === 'bue' || p === 'cel' || p === 'chime' || p === 'low' || p === 'tree3' || p === 'tin';
      if (drum || (k === 2 && solo && p === 'mel') || (k === 3 && (p === 'koto' || p === 'shami' || extra)) || (k === 4 && (p === 'koto' || p === 'shami' || p === 'bass' || extra || (solo && p === 'mel')))) rest.add(p);
    }
    if (solo && (k === 2 || k === 4)) { const bare = (t: string): string => t.replace(/(^|\s)[pmf]+ /g, '$1'); this.sings = 'solo'; for (const p of Object.keys(sec.p)) if (p !== 'solo' && this.theme.parts[p].in === this.theme.parts.solo.in && bare(sec.p[p]) === bare(sec.p.solo)) rest.add(p); } // (two music boxes with one tune would ring twice as loud, or not at all)
  }
  private most: number; private rest = new Set<string>(); private sings = ''; private look = 0; private fresh = true;

  /** Compile the section that starts at secStart into timed notes. */
  private begin(): void {
    const { theme: th, sr, rng } = this, plan = this.plan();
    if (this.fi < 0 || plan !== this.mode || this.again) { this.mode = plan; this.again = false; this.began = this.secStart; this.form = this.formOf(plan).trim().split(/\s+/); this.lot = this.form[0] === '?'; if (this.lot) this.form.shift(); this.fi = this.form[0] === 'O' && this.passes.O ? 1 : 0; this.been = []; }
    else if (!this.lot && this.fi === this.form.length - 1 && !th.steady && new Set(this.form).size > 2) { // once in the order in which it was written, then by lot, and the curtain (O) opens only once
      const was = [...new Set(this.form.reverse())]; this.form = was.filter((x) => x !== 'O').reverse(); this.lot = true; this.been = was.filter((x) => x !== 'O').slice(0, Math.floor((this.form.length * 2) / 3)).map((x) => this.form.indexOf(x)).reverse(); do this.fi = rng.i(this.form.length); while (this.been.includes(this.fi));
    }
    else if (this.lot) do this.fi = rng.i(this.form.length); while (this.been.includes(this.fi)); else this.fi = (this.fi + 1) % this.form.length;
    if (this.lot) { this.been.push(this.fi); if (this.been.length > Math.floor((this.form.length * 2) / 3)) this.been.shift(); } // (nothing comes again before two thirds of the others have been there)
    const name = this.form[this.fi], sec = th.sec[name]; if (!sec) throw new Error(`no section ${name}`); this.secName = name; this.dress(sec);
    const pass = (this.passes[name] = (this.passes[name] ?? 0) + 1), B = th.beats, scored = Object.values(sec.p).filter((t) => t[0] !== '@' && t.includes('|') && !/^[Xxo,.\s|/]+$/.test(t)), bars = sec.bars ?? (sec.ch ? length(sec.ch) : length(scored[0]));
    const spb = 60 / (th.bpm * (sec.tempo ?? 1)), T = bars * B, rit = sec.rit ?? 0.05, rb = Math.min(T, B * 1.5), human = th.human ?? 1, sw = th.swing ?? 0;
    const at = (b: number): number => { // beats -> seconds: a little rubato in every four bars, a little slower at the end
      if (sw) { const w = Math.floor(b), f = b - w; b = w + (f < 0.5 ? f * (1 + sw) : 0.5 * (1 + sw) + (f - 0.5) * (1 - sw)); }
      const x = Math.max(0, b - (T - rb)); return spb * (b + 0.012 * human * B * Math.sin((Math.PI * 2 * b) / (4 * B)) + (rit * x * x) / (2 * rb));
    };
    const ch = sec.ch ? changes(sec.ch, B, this.chords, name) : []; this.log?.(this.secStart / sr, this.look ? `${name}·${this.look}` : name);
    for (const [part, text] of Object.entries(sec.p)) {
      const s = this.strips[part]; if (!s) throw new Error(`${name}: no part ${part}`); const w = `${name}.${part}`, d = s.def; let ev: Ev[], pat = false;
      if (s.kind === 'drum' && text[0] !== '=') ev = drums(text, bars, B);
      else if (text[0] === '@') {
        const [, id, vol] = /^@(\S+)\s*(\S*)$/.exec(text)!, vel = vol ? { pp: 0.32, p: 0.43, mp: 0.55, mf: 0.67, f: 0.8 }[vol]! : 0.55; pat = true;
        if (id === 'pad') ev = held(ch, vel); else { const ps = th.pats[id]; if (!ps) throw new Error(`${w}: no pattern ${id}`); ev = pattern(ps, ch, bars, B, id.startsWith('b_') ? 'bass' : 'str', vel, (b, n) => (n < 3 ? (b + pass) % n : (b % 4 === 3 ? n - 1 : rng.i(n - 1)))); }
      } else ev = parse(text.replace(/^=/, ''), B, this.scale, w);
      const own = sec.own?.[part]; if (own) { ev = ev.map((e) => ({ ...e, b: (e.b * own[1] + own[0]) % T, d: e.d * own[1] })).sort((x, y) => x.b - y.b); }
      ev.forEach((e, i) => {
        if (d.folk && i % 8 >= this.nFolk) return;
        if (plan === '~void' && pass > 1 && !pat && s.kind !== 'pad') { const x = rng.u(); if (x < 0.1) return; if (x < 0.22 && s.kind === 'pluck' && !e.a.includes('*')) e = { ...e, a: e.a + '*' }; } // the lonely one never says it twice the same way
        const j = human * (s.kind === 'drum' ? 0.004 : s.kind === 'pad' ? 0.02 : 0.0075) * rng.g(), strong = e.b % B < 1e-6 ? 0.045 : (e.b * 2) % 1 > 1e-6 ? -0.05 : 0, arch = s.kind === 'drum' || pat ? 0 : 0.05 * Math.sin((Math.PI * (e.b % (4 * B))) / (4 * B));
        const t = Math.max(0, at(e.b) + j + (d.late ?? 0) / 1000 + e.roll * (s.kind === 'pluck' ? 0.017 + 0.006 * rng.u() : s.kind === 'bell' ? 0.012 : 0)), dur = at(Math.min(T, e.b + e.d)) - at(e.b) + Math.max(0, e.b + e.d - T) * spb;
        let ring = 99; // strings ring on, unless what follows would rub against them
        if (s.kind === 'pluck') {
          if (pat || s.def.in === 'bass') { const c = ch.find((q) => { if (q.b <= e.b + 1e-6 || q.b > e.b + 3 * B) return false; const pc = new Set([...q.c.str, ...q.c.pad].map((x) => x % 12)); return !pc.has(e.m % 12) && (pc.has((e.m + 1) % 12) || pc.has((e.m + 11) % 12) || s.def.in === 'bass'); }); if (c) ring = Math.max(0.3, at(c.b) - at(e.b) + 0.05); }
          for (let k = i + 1; k < ev.length && ev[k].b < e.b + 3 * B; k++) if (Math.abs(ev[k].m - e.m) === 1 && ev[k].b > e.b + 0.01) { ring = Math.min(ring, Math.max(0.12, at(ev[k].b) - at(e.b))); break; }
        }
        const go: Go = { t: this.secStart + Math.round(t * sr), s, m: e.m + (d.tr ?? 0), v: clamp(e.v + strong + arch + rng.g() * 0.045 * human, 0.1, 1), d: dur, a: e.a, tie: e.tie, end: e.end, ring, g: 1 };
        if (e.a.includes('&') && s.kind === 'pluck') { let up = e.m + 1; while (!this.scale.includes(up % 12)) up++; const lead = Math.round(0.075 * sr), early = Math.min(lead, go.t - this.secStart); this.q.push({ ...go, t: go.t - early, m: up + (d.tr ?? 0), v: go.v * 0.62, a: '', ring: 0.09 }); go.t += lead - early; }
        this.q.push(go);
      });
    }
    this.q = this.q.slice(this.qi).sort((a, b) => a.t - b.t); this.qi = 0;
    this.bars = []; for (let b = 0; b <= bars; b++) this.bars.push(this.secStart + Math.round(at(b * B) * sr)); this.bar = 0; this.nextBar = this.bars[0];
  }

  /** Loudness by excitement and by nearness; reaches the players at once, softly. */
  private trim(): void { for (const k in this.strips) { const s = this.strips[k]; s.heat = db((s.def.hot ?? 0) * (this.heat - 0.5) * 2 - (s.def.tag && this.near && s.def.tag !== this.near ? 8 : 0) + (this.sing.has(k) ? 0.45 : -0.55) * (this.theme.front?.[0] ?? 0)) * (s.def.tag && this.tags.size ? this.tags.get(s.def.tag) ?? 0 : 1); } }
  /** Who has the tune in this music. */
  private get sing(): Set<string> { return (this.singers ??= new Set([...TUNE, ...(this.theme.front?.[1] ?? '').split(' ')])); }
  private singers?: Set<string>;
  /** At every bar line: who plays from here on? */
  private atBar(): void {
    const end = this.bar === this.bars.length - 1;
    if (end || (this.bar > 0 && (this.again || this.plan() !== this.mode))) { const t = this.bars[this.bar]; this.q = this.q.slice(this.qi).filter((e) => e.t < t); this.qi = 0; this.secStart = t; this.begin(); }
    const now = this.bars[this.bar]; this.trim(); let n = 0; const tune = this.theme.sec[this.secName].p;
    for (const k in this.strips) {
      const s = this.strips[k], a = this.active(s.def, k) && (this.most > 90 || (k in tune && s.kind !== 'pad' ? n++ < this.most : s.name === 'warm'));
      if (a && !s.on && s.kind === 'pad') for (const e of this.q) if (e.s === s && e.t < now && e.t + e.d * this.sr > now + this.sr) { const c = { ...e, t: now, d: e.d - (now - e.t) / this.sr }; s.play(c, 0); }
      if (!a && s.on) s.leave(); s.on = a;
    }
    this.bar++; this.nextBar = this.bars[this.bar];
  }

  /** n must be BLOCK or less. The four buffers are overwritten: dry left/right, and what goes into the room. */
  render(dl: Float32Array, dr: Float32Array, sl: Float32Array, sr: Float32Array, n = BLOCK): void {
    dl.fill(0); dr.fill(0); sl.fill(0); sr.fill(0);
    const end = this.pos + n;
    while (this.nextBar < end) this.atBar();
    while (this.qi < this.q.length && this.q[this.qi].t < end) {
      const e = this.q[this.qi++]; if (!e.s.on) continue;
      e.s.play(e, Math.max(0, e.t - this.pos)); this.onNote?.(e.t / this.sr, Object.keys(this.strips).find((k) => this.strips[k] === e.s)!, e.m, e.d, e.v);
    }
    for (const k in this.strips) this.strips[k].render(dl, dr, sl, sr, n);
    // the wind is loudest when it is alone, and answers the lonely line at the end of its phrases
    const w = this.theme.wind, tgt = this.nLay <= 0 ? w.void : w.full + (w.void - w.full) * Math.max(0, 1 - this.nLay / 4) * 0.5; this.wind.base += (tgt - this.wind.base) * 0.0015;
    if (this.rng.u() < (n / this.sr) * (this.nLay <= 0 ? 0.11 : 0.04)) this.wind.blow(0.35 + 0.5 * this.rng.u());
    const { wl, wr } = this; wl.fill(0); wr.fill(0); this.wind.render(wl, wr, n); this.wg += (1 - this.wg) * 0.002;
    const to = this.nLay > 0 ? this.theme.grow?.[Math.min(7, this.nLay) - 1] ?? 0 : 0; this.arc = Number.isNaN(this.arc) ? to : this.arc + (to - this.arc) * Math.min(1, n / (this.sr * 1.2)); const g = db(this.theme.gain + this.arc), wg = this.wg; for (let i = 0; i < n; i++) { dl[i] = (dl[i] + wl[i] * wg) * g; dr[i] = (dr[i] + wr[i] * wg) * g; sl[i] = (sl[i] + wl[i] * wg * 0.25) * g; sr[i] = (sr[i] + wr[i] * wg * 0.25) * g; }
    this.pos = end; this.spare(dl, dr, sl, sr, n);
  }
  /** One block of foresight: a stroke of the big drum is taken back a moment before it comes, instead of being bent at the page's ceiling. Everything is one block late for it. */
  private spare(dl: Float32Array, dr: Float32Array, sl: Float32Array, sr: Float32Array, n: number): void {
    let p = 0; for (let i = 0; i < n; i++) { const a = Math.abs(dl[i]), b = Math.abs(dr[i]); if (a > p) p = a; if (b > p) p = b; }
    const want = p > PEAK ? PEAK / p : 1, g0 = this.lg, g1 = Math.min(want, this.lw, g0 + (1 - g0) * 0.02), dg = (g1 - g0) / n; this.lw = want; this.lg = g1;
    [dl, dr, sl, sr].forEach((x, k) => { const y = this.late[k]; let g = g0; for (let i = 0; i < n; i++) { const v = y[i]; y[i] = x[i]; x[i] = v * (g += dg); } });
  }
  private arc = NaN; private lg = 1; private lw = 1; private late = [0, 1, 2, 3].map(() => new Float32Array(BLOCK));
  get time(): number { return this.pos / this.sr; }
}
/** Everybody who has something to play in this music. (Acts share a list of players; whoever is not needed does not have to unpack his drums.) */
export function players(t: Theme): Set<string> { const out = new Set<string>(); for (const n of [t.form, t.void ?? '', ...Object.values(t.moods ?? {}), ...(t.stages ?? []).map((x) => x[1])].join(' ').split(/\s+/)) for (const p of Object.keys(t.sec[n]?.p ?? {})) out.add(p); return out; }
export { smooth };
