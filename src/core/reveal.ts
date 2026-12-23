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
 */
import type { V3 } from '../kit/geo';
import { damp } from './ease';

export const CHANNELS = 64;
const FAR = 1e4;

export class Reveal {
  /** xyz = origin, w = radius in metres. */
  readonly a = new Float32Array(CHANNELS * 4);
  /** x = softness of the front in metres (negative = colour OUTSIDE the radius), y = strength 0..1, z = glow, w = lift of the wave front. */
  readonly b = new Float32Array(CHANNELS * 4);
  private t = new Float32Array(CHANNELS).fill(-1);
  private dur = new Float32Array(CHANNELS);
  private reach = new Float32Array(CHANNELS);
  private glowTo = new Float32Array(CHANNELS);
  private done: ((() => void) | null)[] = new Array(CHANNELS).fill(null);

  constructor() { this.reset(); }

  /** Everything blank except the always-on channel. */
  reset(): void { for (let c = 0; c < CHANNELS; c++) this.set(c, c === CHANNELS - 1 ? 1 : 0); }

  /** Jump to a state: 0 = blank, 1 = full colour, in between = a faint tint. */
  set(ch: number, amount: number): void {
    const i = ch * 4;
    this.a[i + 3] = amount > 0 ? FAR : -FAR;
    this.b[i] = 1; this.b[i + 1] = amount > 0 ? amount : 1; this.b[i + 2] = 0; this.b[i + 3] = 0;
    this.glowTo[ch] = 0;
    this.finish(ch);
  }
  isOpen(ch: number): boolean { return this.b[ch * 4] > 0 && (this.a[ch * 4 + 3] >= FAR || this.t[ch] >= 0); }

  /** Colour spreads out from `at` until it is `reach` metres wide. */
  flood(ch: number, at: V3, o: { seconds?: number; reach?: number; strength?: number } = {}): Promise<void> {
    return this.run(ch, at, 1.4, o.seconds ?? 3.4, o.reach ?? 45, o.strength ?? 1);
  }
  /** Colour is blown away, starting at `at`. */
  drain(ch: number, at: V3, o: { seconds?: number; reach?: number } = {}): Promise<void> {
    return this.run(ch, at, -2.2, o.seconds ?? 3, o.reach ?? 45, this.b[ch * 4 + 1]);
  }
  private run(ch: number, at: V3, soft: number, seconds: number, reach: number, strength: number): Promise<void> {
    const i = ch * 4;
    this.finish(ch);
    this.a[i] = at[0]; this.a[i + 1] = at[1]; this.a[i + 2] = at[2]; this.a[i + 3] = 0;
    this.b[i] = soft; this.b[i + 1] = strength; this.b[i + 3] = 1;
    this.t[ch] = 0; this.dur[ch] = seconds; this.reach[ch] = reach;
    return new Promise((r) => { this.done[ch] = r; });
  }
  private finish(ch: number): void {
    this.t[ch] = -1;
    const f = this.done[ch]; this.done[ch] = null;
    if (f) f();
  }
  /** Gently pulse everything in a channel (what is this tag about?). */
  glow(ch: number, amount: number): void { this.glowTo[ch] = amount; }

  update(dt: number): void {
    const { a, b, t } = this;
    for (let c = 0; c < CHANNELS; c++) {
      const i = c * 4;
      if (b[i + 2] !== this.glowTo[c]) { b[i + 2] = damp(b[i + 2], this.glowTo[c], 8, dt); if (Math.abs(b[i + 2] - this.glowTo[c]) < 0.004) b[i + 2] = this.glowTo[c]; }
      if (t[c] < 0) continue;
      t[c] += dt;
      const u = t[c] / this.dur[c];
      if (u >= 1) {
        const open = b[i] > 0;
        a[i + 3] = open ? FAR : -FAR; b[i] = 1; b[i + 3] = 0;
        if (!open) b[i + 1] = 1;
        this.finish(c);
        continue;
      }
      // A quick splash, then the long flow outwards.
      const splash = 1 - Math.pow(1 - Math.min(1, u * 5), 3);
      a[i + 3] = this.reach[c] * (0.045 * splash + 0.955 * u * u * (0.6 + 0.4 * u));
      b[i] = Math.sign(b[i]) * (0.9 + a[i + 3] * 0.07);
      b[i + 3] = Math.min(1, u * 12) * (1 - u);
    }
  }
}
