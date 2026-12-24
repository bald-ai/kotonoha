/**
 * Reveal — the world gives its colour back when it is named.
 *
 * Every vertex belongs to one of 64 word channels (Geo brush field `word`). A channel is blank paper until its colour floods
 * outwards from a point. Channel 0 is the unnamed world (ground, sky, everything without a word); channel 63 is always in colour.
 *
 *   reveal.flood(ch, [x, y, z]);           // the signature moment; resolves when everything is reached
 *   reveal.set(ch, 1);                     // instantly named (coming back to a scene)
 *   reveal.drain(ch, [x, y, z]);           // the wind takes the colour away again
 *   reveal.glow(ch, 1);                    // hint: things of this channel breathe softly; 0 = off
 *
 * Scenes normally don't call this directly: ctx.name('木', at) does it, remembers it and tells everyone.
 * A flood only changes uniforms: no uploads, no compiles, no extra draw calls.
 */
import { len3, type V3 } from '../kit/geo';
import { damp } from './ease';

export const CHANNELS = 64;
const FAR = 1e4;

export class Reveal {
  /** Shader data: xyz = origin, w = radius in metres. */
  readonly a = new Float32Array(CHANNELS * 4);
  /** Shader data, two per channel: strength (negative = colour is OUTSIDE the radius) and floor(lift * 100) + glow. */
  readonly b = new Float32Array(CHANNELS * 2);
  private t = new Float32Array(CHANNELS).fill(-1);
  private dur = new Float32Array(CHANNELS);
  private reach = new Float32Array(CHANNELS);
  private r0 = new Float32Array(CHANNELS);
  private lift = new Float32Array(CHANNELS);
  private glowNow = new Float32Array(CHANNELS);
  private glowTo = new Float32Array(CHANNELS);
  private tintTo = new Float32Array(CHANNELS).fill(-1);
  private done: ((() => void) | null)[] = new Array(CHANNELS).fill(null);

  constructor() { this.reset(); }

  /** Everything blank except the always-on channel. */
  reset(): void { for (let c = 0; c < CHANNELS; c++) this.set(c, c === CHANNELS - 1 ? 1 : 0); }
  /** Everything named (or nothing). For pictures and tests. */
  all(on: boolean): void { for (let c = 0; c < CHANNELS - 1; c++) this.set(c, on ? 1 : 0); }

  /** Jump to a state: 0 = blank, 1 = full colour, in between = a faint tint. */
  set(ch: number, amount: number): void {
    this.a[ch * 4 + 3] = amount > 0 ? FAR : -FAR;
    this.b[ch * 2] = amount > 0 ? amount : 1;
    this.lift[ch] = 0; this.tintTo[ch] = -1;
    this.pack(ch);
    this.finish(ch);
  }
  /** Named, or being named right now. */
  isOpen(ch: number): boolean { return this.b[ch * 2] > 0 && (this.a[ch * 4 + 3] >= FAR || this.t[ch] >= 0); }
  /** Has the colour of a channel arrived at this point? 0..1 */
  reached(ch: number, x: number, y: number, z: number): number {
    const i = ch * 4, r = this.a[i + 3];
    if (r <= -FAR) return 0;
    const k = r >= FAR ? 1 : Math.max(0, Math.min(1, (r - len3(this.a[i] - x, this.a[i + 1] - y, this.a[i + 2] - z)) / 2));
    return this.b[ch * 2] < 0 ? 1 - k : k;
  }
  /** Every channel fully named: the shader can skip the wet front. */
  get allNamed(): boolean { for (let c = 0; c < CHANNELS; c++) if (this.a[c * 4 + 3] < FAR || this.b[c * 2] < 0) return false; return true; }
  /** Tint strength of an open channel, 0..1. */
  strength(ch: number): number { return this.a[ch * 4 + 3] >= FAR || this.t[ch] >= 0 ? Math.abs(this.b[ch * 2]) : 0; }
  /** 0 = blank, 1 = everything reached; for things that should follow the flood (a river starting to run). */
  progress(ch: number): number { const open = this.b[ch * 2] > 0; if (this.t[ch] < 0) return this.a[ch * 4 + 3] >= FAR ? 1 : 0; const u = this.t[ch] / this.dur[ch]; return open ? u : 1 - u; }

  /** The flood that set out last, for what flies up behind it (Flecks): xyz, reach in metres, seconds since it began, seconds it takes. A drain, or a little patch, is none. */
  readonly front = new Float64Array(6);
  /** Colour spreads out from `at` until it is `reach` metres wide. */
  flood(ch: number, at: V3, o: { seconds?: number; reach?: number; strength?: number } = {}): Promise<void> { return this.run(ch, at, o.seconds ?? 3.4, o.reach ?? 45, o.strength ?? 1); }
  /** Colour is blown away, starting at `at`. */
  drain(ch: number, at: V3, o: { seconds?: number; reach?: number } = {}): Promise<void> { return this.run(ch, at, o.seconds ?? 3, o.reach ?? 45, -Math.abs(this.b[ch * 2])); }

  private run(ch: number, at: V3, seconds: number, reach: number, strength: number): Promise<void> {
    const i = ch * 4, soaked = this.a[i + 3];
    this.r0[ch] = this.t[ch] < 0 && strength > 0 && this.b[ch * 2] > 0 && soaked > 0 && soaked < FAR ? soaked : 0;      // a scene let some colour soak in by hand: go on from there
    this.finish(ch);
    this.a[i] = at[0]; this.a[i + 1] = at[1]; this.a[i + 2] = at[2]; this.a[i + 3] = this.r0[ch];
    this.b[ch * 2] = strength; this.lift[ch] = 1;
    this.t[ch] = 0; this.dur[ch] = seconds; this.reach[ch] = reach;
    this.pack(ch); const f = this.front;
    if (strength > 0 && reach >= 2.5) { f[0] = at[0]; f[1] = at[1]; f[2] = at[2]; f[3] = reach; f[4] = 0; f[5] = seconds; }
    return new Promise((r) => { this.done[ch] = r; });
  }
  private finish(ch: number): void {
    this.t[ch] = -1;
    const f = this.done[ch]; this.done[ch] = null;
    if (f) f();
  }
  /** Slowly deepen (or fade) the tint of a channel that is already open, without a wave. Channel 0 uses this as words are found. */
  tint(ch: number, strength: number): void {
    if (this.a[ch * 4 + 3] < FAR && this.t[ch] < 0) { this.set(ch, 0.001); }
    this.tintTo[ch] = strength;
  }
  /** Gently pulse everything in a channel (what is this tag about?). */
  glow(ch: number, amount: number): void { this.glowTo[ch] = amount; }
  private pack(c: number): void { this.b[c * 2 + 1] = Math.floor(this.lift[c] * 100) + Math.min(0.99, this.glowNow[c]); }

  /** Rehearsal, on a double: a flood, a tint and a hint that never end. When the first word is named in play, this code has run a thousand times. */
  static practise(): void { const r = (Reveal.stage ??= new Reveal()); if (r.t[3] < 0) { void r.flood(3, [0.1, 0.2, 0.3], { seconds: 0.7 }); void r.drain(4, [0.1, 0.2, 0.3], { seconds: 0.9 }); r.tint(0, r.b[0] > 0.4 ? 0.13 : 0.77); r.glow(5, r.glowTo[5] > 0.5 ? 0.01 : 0.93); } r.update(1 / 60); }
  private static stage: Reveal | null = null;
  update(dt: number): void {
    const { a, b, t, glowNow, glowTo, front } = this; if (front[5] > 0) { front[4] += dt; if (front[4] > front[5] + 2.2) front[5] = 0; }
    for (let c = 0; c < CHANNELS; c++) {
      if (glowNow[c] !== glowTo[c]) { glowNow[c] = Math.abs(glowNow[c] - glowTo[c]) < 0.004 ? glowTo[c] : damp(glowNow[c], glowTo[c], 8, dt); this.pack(c); }
      if (this.tintTo[c] >= 0 && t[c] < 0) { const w = this.tintTo[c]; b[c * 2] = Math.abs(b[c * 2] - w) < 0.004 ? w : damp(b[c * 2], w, 1.6, dt); if (b[c * 2] === w) this.tintTo[c] = -1; }
      if (t[c] < 0) continue;
      t[c] += dt;
      const u = t[c] / this.dur[c], i = c * 4;
      if (u >= 1) {
        const open = b[c * 2] > 0;
        a[i + 3] = open ? FAR : -FAR; b[c * 2] = Math.abs(b[c * 2]); this.lift[c] = 0;
        this.pack(c); this.finish(c);
        continue;
      }
      // A quick splash, then the long flow outwards.
      const splash = 1 - Math.pow(1 - Math.min(1, u * 5), 3);
      a[i + 3] = Math.max(this.r0[c], this.reach[c] * (0.045 * splash + 0.955 * u * u * (0.6 + 0.4 * u)));
      this.lift[c] = Math.min(1, u * 12) * (1 - u);
      this.pack(c);
    }
  }
}
