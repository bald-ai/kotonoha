/**
 * 人文字, "letters of people": on sports days in Japan a whole school climbs on each other and is a sign. Twenty-one tanuki can do it, too.
 * All evening he could not write one word without his own name getting into it. With friends he can.
 *
 *   places('た', 21)                          where 21 of them have to be, in the square of the sign; null = nobody could read that
 *   await writers.film()                       み つ け た before the moon, on the first beats; the last hole is his
 *   await writers.hold('山')                   whatever she holds up to them: one sign after the other, or they fall down the hill
 */
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { glyph, hasGlyph } from '../ink/strokes';
import type { V2, V3 } from '../kit/geo';
import { HILL, land, SEATS, sizeOf } from './a2d.plan';
import type { Play } from './a2d.play';

type P3 = [number, number, number];
/** With more strokes than this nobody can tell any more what it is, and they know it. */
export const MOST = 6;
/** Fewer than this are not enough for any sign. */
export const LEAST = 10;

/** A stroke as many points close together. */
function dense(c: Float32Array): V2[] { const m = (c.length / 2 - 1) / 3, out: V2[] = []; for (let i = 0; i < m; i++) for (let k = i ? 1 : 0; k <= 24; k++) { const t = k / 24, u = 1 - t, b = i * 6, f = (d: number): number => u * u * u * c[b + d] + 3 * u * u * t * c[b + 2 + d] + 3 * u * t * t * c[b + 4 + d] + t * t * t * c[b + 6 + d]; out.push([f(0), f(1)]); } return out; }
/** x to the right, y down, 0..1, stroke after stroke. At least two in every stroke, the rest where it is longest. rough: also for signs that cannot work out. */
export function places(char: string, n: number, rough = false): V2[] | null {
  if (!hasGlyph(char)) return null; const st = glyph(char).strokes.map((s) => dense(s.curve)); if (!rough && (st.length > MOST || n < LEAST || n < st.length * 2)) return null;
  const run = st.map((p) => { let l = 0; return p.map((q, i) => (i ? (l += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1])) : 0)); }), len = run.map((r) => r[r.length - 1]), all = len.reduce((a, b) => a + b, 0) || 1, few = len.map((l) => (rough || l < 0.13 ? 1 : 2)), num = len.map((l, i) => Math.max(few[i], Math.round((l / all) * n)));
  const sum = (): number => num.reduce((a, b) => a + b, 0); while (sum() > n) { const i = num.indexOf(Math.max(...num)); if (num[i] <= few[i]) break; num[i]--; } while (sum() < n) { let i = 0, b = -1; num.forEach((q, j) => { if (len[j] / q > b) { b = len[j] / q; i = j; } }); num[i]++; }
  const out: V2[] = []; st.forEach((p, i) => { for (let q = 0; q < num[i]; q++) { const d = len[i] * (num[i] === 1 ? 0.5 : q / (num[i] - 1)); let j = run[i].findIndex((v) => v >= d - 1e-6); if (j < 0) j = p.length - 1; const a = Math.max(0, j - 1), f = j === a ? 0 : (d - run[i][a]) / (run[i][j] - run[i][a] || 1); out.push([p[a][0] + (p[j][0] - p[a][0]) * f, p[a][1] + (p[j][1] - p[a][1]) * f]); } });
  return out.slice(0, n);
}
/** As many of these n as one needs to read it: ー is a row, not a heap. The others keep their seats and look on. */
export function crew(char: string, n: number): number { if (!hasGlyph(char)) return n; const st = glyph(char).strokes; let all = 0; for (const s of st) { const p = dense(s.curve); for (let i = 1; i < p.length; i++) all += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); } return Math.min(n, Math.max(LEAST, st.length * 2, Math.round(all / 0.082) + st.length)); }
/** The place in た that stays empty until he sees it: in the long stroke, below the crossing, where everybody misses it. */
export function gapIn(p: readonly V2[]): number { let best = 0, d = 9; p.forEach(([x, y], i) => { const q = Math.hypot(x - 0.37, y - 0.60); if (q < d) { d = q; best = i; } }); return best; }

/** The two beside the hole stand apart, and whoever is behind them makes room, too: a hole that nobody sees is no hole. */
export function apart(p: readonly V2[], hole: number, by = 0.055): V2[] { const [hx, hy] = p[hole]; return p.map(([x, y], i) => { const d = Math.hypot(x - hx, y - hy); if (i === hole || d > 0.26 || Math.abs((x - hx) * 0.93 + (y - hy) * 0.36) > 0.07) return [x, y]; const k = (by * (1 - d / 0.30)) / (d || 1); return [x + (x - hx) * k, y + (y - hy) * k]; }); }

/** Before the moon, a little in front of the back of the hill. Middle, how large, how deep; and how large one of them is up there. */
const SKY = { x: 1.9, y: 5.45, z: -14.2, size: 5.4, body: 0.84 } as const, HIM = 10;

export class Writers {
  /** Where everybody stands who is part of a sign. */
  private readonly at: P3[] = SEATS.map(([x, , z]) => [x, land(x, z), z]); private readonly big: number[] = SEATS.map((_, i) => sizeOf(i)); private him0 = 1;
  busy = false;
  constructor(readonly p: Play) {}
  /** Who sits on the hill now, without him. */
  private get friends(): number[] { return this.p.band.here.map((h, i) => (h && i !== HIM ? i : -1)).filter((i) => i >= 0); }
  private put(i: number, x: number, y: number, z: number, size: number, q = 0, a = 0): void { const s = this.at[i]; s[0] = x; s[1] = y; s[2] = z; this.big[i] = size; if (i === HIM) { const h = this.p.him; h.pos.set(x, y, z); h.scale = size; } else this.p.troop.put(i, x, y, z, size, 0, q, a); }
  private ink(k: number): void { this.p.troop.ink.value = this.p.him.ink.value = k; }
  /** Everybody goes where the sign needs him: from below upwards, each to the nearest place, so that nobody runs through anybody. */
  private async climb(char: V2[], who: readonly number[], T: number): Promise<void> {
    /* whoever has his seat under the moon goes; who stays down sits at the sides, where he is no part of the sign */ const { p } = this, near = [...who].sort((a, b) => Math.abs(a - HIM) - Math.abs(b - HIM)), left = new Set(near.slice(0, char.length)), S = SKY.size, goal = char.map(([x, y]): V3 => [SKY.x + (x - 0.5) * S, SKY.y + (0.5 - y) * S - 0.35, SKY.z]), order = goal.map((_, i) => i).sort((a, b) => goal[a][1] - goal[b][1]), pairs: [number, V3, V3, number, number][] = [];
    for (const g of order) { let best = -1, d = 1e9; for (const i of left) { const a = this.at[i], q = Math.abs(a[0] - goal[g][0]) + 0.6 * Math.abs(a[1] - goal[g][1]); if (q < d) { d = q; best = i; } } if (best < 0) break; left.delete(best); pairs.push([best, [...this.at[best]] as P3, goal[g], this.big[best], SKY.body]); }
    for (const i of [...left, ...near.slice(char.length)]) { const a = this.at[i], b = this.seatOf(i); if (Math.abs(a[1] - b[1]) > 0.02) pairs.push([i, [...a] as P3, b, this.big[i], i === HIM ? this.him0 : sizeOf(i)]); }
    await p.ctx.tween(T, (k) => { pairs.forEach(([i, a, b, s0, s1], j) => { const late = 0.30 * (j / pairs.length), u = Math.max(0, Math.min(1, (k - late) / (1 - 0.30))), e = u * u * (3 - 2 * u), h = Math.sin(u * Math.PI) * (0.5 + 0.10 * Math.abs(b[1] - a[1])); this.put(i, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + h, a[2] + (b[2] - a[2]) * e, s0 + (s1 - s0) * e, u > 0 && u < 1 ? 0.14 * (Math.sin(u * Math.PI) - 0.4) : 0); }); }, ease.linear);
    p.ctx.app.shadows.dirty = true;
  }
  /** It stands: everybody squashes a little, the wood and the moon feel it. */
  private thump(k = 1): void { const { p } = this; p.wood.beat(1.2 * k); p.sky.beat(k); void p.ctx.tween(0.28, (t) => { const q = 0.16 * Math.sin(t * Math.PI) * k; this.at.forEach((s, i) => { if (i !== HIM && this.p.band.here[i] && s[1] > 2.6) this.p.troop.put(i, s[0], s[1], s[2], this.big[i], 0, -q); }); }, ease.linear); }

  /** The word she has just made herself, as high as a house. The music counts: a sign on every first beat, 2.143 s apart. */
  async film(): Promise<void> {
    const { p } = this, { ctx, band, him, her } = p, BAR = 60 / 112 * 4, MOVE = 0.85, twenty = this.friends; this.busy = true; band.play = false; this.him0 = him.scale; him.settle('stand'); for (const i of twenty) this.at[i] = this.seatOf(i), this.big[i] = sizeOf(i);
    void ctx.tween(0.9, (k) => { this.ink(k); }); void her.play('lookup');
    // the cue has all of it: a drum and the note of the sign on every first beat
    for (const [n, c] of ['み', 'つ', 'け'].entries()) { await this.climb(places(c, 20)!, twenty, MOVE); if (!n) audio.cue('signs'); this.thump(); him.hop(0.22); await ctx.wait(BAR - MOVE); }
    // た: and there they are one too few
    const all = places('た', 21)!, hole = gapIn(all), [hx, hy] = all[hole], spot: V3 = [SKY.x + (hx - 0.5) * SKY.size, SKY.y + (0.5 - hy) * SKY.size - 0.35, SKY.z]; await this.climb(apart(all, hole).filter((_, i) => i !== hole), twenty, MOVE); this.thump(0.5);
    await ctx.wait(0.53); him.lookAt(spot); void him.turnTo(Math.PI); await ctx.wait(1.08); him.lookAt(her); void him.turnTo(0); void her.play('nod'); 
    // he hops in, and for once it is exactly where it belongs
    const [x, y, z] = [him.pos.x, him.pos.y, him.pos.z], s0 = him.scale; await ctx.tween(0.53, (k) => { this.put(HIM, x + (spot[0] - x) * k, y + (spot[1] - y) * k + Math.sin(k * Math.PI) * 1.3, z + (spot[2] + 0.02 - z) * k, s0 + (SKY.body * 1.04 - s0) * k); }, ease.linear); him.lookAt(null);
    void this.climb(all.filter((_, i) => i !== hole), twenty, 0.22); void ctx.tween(0.5, (k) => { him.ink.value = 1 - k; }); // the others close up. He is the only one who is not ink
    void ctx.wait(0.24).then(() => { this.thump(1.6); }); fx?.gold([SKY.x, SKY.y, SKY.z + 1], { n: 40, size: 4 }); void her.play('delight'); await ctx.wait(1.1);
  }
  private seatOf(i: number): P3 { const [x, , z] = SEATS[i]; return [x, land(x, z), z]; }
  /** Down again, everybody to his seat; and the bellies go on. */
  async home(): Promise<void> {
    const { p } = this, who = [...this.friends, HIM], a = who.map((i) => [...this.at[i]] as P3), s = who.map((i) => this.big[i]), him = p.him; if (this.at[HIM][1] < 0) this.at[HIM] = this.seatOf(HIM); a[a.length - 1] = [him.pos.x, him.pos.y, him.pos.z]; s[s.length - 1] = him.scale; void p.ctx.tween(1.0, (k) => { this.ink(1 - k); });
    await p.ctx.tween(1.25, (k) => { who.forEach((i, j) => { const u = Math.max(0, Math.min(1, (k - 0.25 * (j / who.length)) / 0.75)), b = this.seatOf(i), size = i === HIM ? this.him0 : sizeOf(i); this.put(i, a[j][0] + (b[0] - a[j][0]) * u, a[j][1] + (b[1] - a[j][1]) * u + Math.sin(u * Math.PI) * 0.7, a[j][2] + (b[2] - a[j][2]) * u, s[j] + (size - s[j]) * u, 0.12 * Math.sin(u * Math.PI)); }); }, ease.linear);
    this.reset(); for (const i of this.friends) p.seat(i); him.settle('drum'); p.ctx.app.shadows.dirty = true; this.busy = false;
  }
  /** As if nothing had been (somebody has skipped it, or it is over). */
  reset(): void { this.ink(0); if (this.busy) this.p.him.scale = this.him0; this.busy = false; }

  /** She holds something up: they are it within a bar. */
  async hold(text: string, o: { slow?: number; /** sign number k stands */ each?: (k: number) => void; /** the last one stands, for as long as this takes */ whole?: () => Promise<void> } = {}): Promise<void> {
    const { p } = this, { ctx, band, him, says } = p, signs = [...text].filter((c) => c.trim() && c !== '・').slice(0, 14); if (!signs.length) return; this.busy = true; band.play = false; this.him0 = him.scale; him.settle('stand'); for (const i of this.friends) { this.at[i] = this.seatOf(i); this.big[i] = sizeOf(i); } this.at[HIM] = [him.pos.x, him.pos.y, him.pos.z]; this.big[HIM] = him.scale;
    void ctx.tween(0.7, (k) => { this.ink(k); }); const who = [...this.friends, HIM], n = who.length;
    for (const [k, c] of signs.entries()) {
      const at = places(c, crew(c, n)); audio.sfx('stack');
      if (!at) { await this.fall(places(c, n, true), who); await Promise.race([says.him.say('d2.win', { now: true, hold: 1.4 }), ctx.wait(2.2)]); break; }
      await this.climb(at, who, 1.05); audio.beat(c, 1, 0); this.thump(0.9); o.each?.(k); await ctx.wait(signs.length > 1 ? (k < signs.length - 1 ? o.slow ?? 1.0 : 1.4) : 2.0); if (k === signs.length - 1) { await o.whole?.(); await ctx.wait(1.4); }
    }
    await this.home(); band.start();
  }
  /** Too many strokes. They try all the same, it wobbles, and then everybody rolls down the hill. */
  private async fall(at: V2[] | null, who: readonly number[]): Promise<void> {
    const { p } = this, { ctx } = p; if (at) await this.climb(at, who, 1.05); await ctx.tween(0.9, (k) => { for (const i of who) { const s = this.at[i], q = Math.sin(k * 26 + i) * 0.10 * k; if (i !== HIM) p.troop.put(i, s[0] + q, s[1], s[2], this.big[i], 0, 0, q * 1.6); } }, ease.linear);
    audio.sfx('tumble'); audio.sfx('laugh', { pitch: 4, delay: 0.5 }); ctx.cam.shake(0.06); const a = who.map((i) => [...this.at[i]] as P3); this.ink(0);
    await ctx.tween(1.5, (k) => { who.forEach((i, j) => { const u = Math.min(1, k * (1.1 + 0.5 * ((j * 7) % 5) / 5)), x = a[j][0] + Math.sin(j * 2.4) * 2.6 * u, z = a[j][2] + (2.0 + ((j * 3) % 5) * 0.55) * u, g = land(x, z), y = Math.max(g, a[j][1] + (g - a[j][1]) * Math.min(1, u * u * 1.5)); if (i === HIM) this.put(i, x, y, z, this.big[i]); else { this.at[i][0] = x; this.at[i][1] = y; this.at[i][2] = z; p.troop.put(i, x, y + 0.35 * Math.abs(Math.sin(u * 9)) * (1 - u), z, this.big[i], 0, 0, (j % 2 ? 1 : -1) * u * 6.283); } }); }, ease.linear); fx?.dust([HILL.x, 1, -12], 'grass', { size: 1.2, n: 14 });
  }
}
