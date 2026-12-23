/**
 * I-4, what grows. Rice on every terrace: it is not there until 田 has its name, then it opens, row after row, as the flood runs up the hill. Grass along
 * the banks and the rope, silver grass, a crooked pine, cedars behind the pond, a persimmon tree beside the bath house.
 */
import type { SceneCtx } from '../core/scene';
import { clamp, lerp, mix, noise2, rng, smoothstep, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import type { Valley, Words } from './a1s4.land';
import { BANKS, ROPE } from './a1s4.land';
import { distTo } from '../kit/stage';
import { STACKS, WAYOUT, Y } from './a1s4.plan';

const GOLDS = ['#eab846', '#f2ca62', '#dca238', '#e6b04a', '#f6d67c'];
/**
 * How much evening light a place on the hillside gets, 0..1: the left shoulder lies in the shade of the hill already, the light rests on the slope over the field.
 * Colour goes by place, not by plant (docs/ART.md §3), so that the hill is one big mass: a bright lip in front, the foot of the next step in the shade behind.
 */
const lightAt = (x: number, z: number, q: number): number => { const n = noise2(x * 0.09, z * 0.12, 31); return clamp(0.30 + 0.50 * smoothstep(-23, -7, x - 0.25 * z + 6 * n) + 0.20 * n - 0.30 * smoothstep(0.55, 1, q) + 0.18 * smoothstep(0.30, 0, q), 0, 1); };

export async function green(ctx: SceneCtx, w: Words, v: Valley): Promise<void> {
  const n = new Nature(ctx, { word: w.field, season: 'autumn', seed: 14, ground: v.height }), r = rng(21);
  // ── rice, in rows that follow the edge of each terrace
  for (const [k, s] of v.paddies.entries()) {
    const f = s.front, b = s.back; if (k > 6) break;
    for (let i = 0; i < f.length - 1; i++) {
      const L = Math.hypot(f[i + 1][0] - f[i][0], f[i + 1][1] - f[i][1]), D = Math.hypot(b[i][0] - f[i][0], b[i][1] - f[i][1]), step = 0.40 + 0.05 * k, m = Math.max(1, Math.round(L / step));
      if (f[i][0] < -27 || f[i][1] < -27) continue;
      for (let d = 0.42; d < D - 0.3; d += 0.46 + 0.07 * k) for (let j = 0; j < m; j++) {
        const t = (j + 0.5 * (Math.round(d * 10) % 2)) / m, x0 = f[i][0] + (f[i + 1][0] - f[i][0]) * t, z0 = f[i][1] + (f[i + 1][1] - f[i][1]) * t, x1 = b[i][0] + (b[i + 1][0] - b[i][0]) * t, z1 = b[i][1] + (b[i + 1][1] - b[i][1]) * t, q = d / D, x = x0 + (x1 - x0) * q + r.bell() * 0.05, z = z0 + (z1 - z0) * q + r.bell() * 0.04;
        if (r.chance(0.04) || (k > 1 && distTo(WAYOUT, x, z, false) < 1.45) || STACKS.some((t) => t[1] === s.y && Math.hypot(t[0] - x, t[2] - z) < 0.62 * t[3])) continue; const h = r.range(0.38, 0.52);
        const l = lightAt(x, z, q);
        n.leaf.add([x, s.y + h * 0.86, z], h, { shape: 'ears', color: mix(mix('#bd8733', '#f6d680', l), r.pick(GOLDS), 0.16), shade: lerp(0.55, 1, l) * r.range(0.92, 1), rot: r.bell() * 0.14, normal: [0, 0.75, 0.6], sway: 0.4, word: w.field, grow: true });
      }
    }
    if (k % 2) await ctx.breathe();
  }
  // ── the banks of the field: grass on both sides, straw on top. Nobody has ever measured them
  for (const [k, l] of BANKS.entries()) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
    for (let j = 0; j < Math.max(1, Math.round(L / 0.16)); j++) for (const s of [-1, 1]) {
      const t = r(), q = s * r.range(0.30, 0.66), x = a[0] + (b[0] - a[0]) * t + nx * q, z = a[1] + (b[1] - a[1]) * t + nz * q, h = r.range(0.15, 0.27) * (Math.abs(q) > 0.5 ? 1.15 : 0.8);
      n.leaf.add([x, v.height(x, z) + h * 0.7, z], h, { shape: 'hill', color: r.pick(k === 1 ? ['#9aa84e', '#b9b355', '#c9ab4e'] : ['#8fa24a', '#aeb052', '#d0b45a']), shade: r.range(0.6, 1), rot: r.bell() * 0.3, normal: [0, 0.8, 0.5], sway: 0.35, word: w.field, grow: true });
    }
    if (i % 3 === 0) { const s = (i + k) % 2 ? 1 : -1, x = a[0] + nx * 0.62 * s, z = a[1] + nz * 0.62 * s; n.tuft([x, v.height(x, z), z], { h: r.range(0.2, 0.34), blades: 6 } as never); }
  }
  await ctx.breathe();
  // ── grass that has found a place
  const tuft = (x: number, z: number, h: number, more: Record<string, unknown> = {}): void => { n.tuft([x, v.height(x, z), z], { h, blades: 5, ...more } as never); };
  for (const [i, l] of ROPE.entries()) for (let k = 3; k < l.length - 1; k += 5) { const [x, z] = l[k], s = (k + i) % 2 ? 1 : -1; tuft(x + 0.55 * s + r.bell() * 0.1, z + 0.45 + r.bell() * 0.15, r.range(0.20, 0.34)); }
  const edge: readonly V2[] = [[-5.7, -1.9], [-5.9, -4.4], [-5.5, -6.7], [-3.4, -0.4], [-1.1, -0.9], [2.2, -1.1], [4.1, -1.0], [6.7, -2.3], [7.1, -4.7], [6.9, -0.6], [-12.9, 1.5], [-13.2, -1.6], [-12.4, -5.6], [-8.6, -6.3], [-7.9, 0.6], [-13.6, 5.1], [-8.2, 6.6], [-4.6, 8.3], [2.6, 8.5], [9.2, 7.6], [9.6, 1.4], [8.4, -2.2], [-12.9, 9.0], [12.4, -2.4], [-10.6, -7.0]];
  for (const [x, z] of edge) { tuft(x, z, r.range(0.24, 0.42)); if (r.chance(0.55)) tuft(x + r.range(-0.4, 0.4), z + r.range(0.12, 0.3), r.range(0.16, 0.28)); }
  await ctx.breathe();
  // ── tall grass on both sides of the way out
  for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const [x, z] = WAYOUT[i], [a, b] = WAYOUT[i + 1], L = Math.hypot(a - x, b - z); for (const t of [0.1, 0.6]) n.tuft([x + (a - x) * t + (-(b - z) / L) * 0.95 * s, Y.ledge - 0.05, z + (b - z) * t + ((a - x) / L) * 0.95 * s], { h: r.range(0.3, 0.5), blades: 6 } as never); }
  // ── silver grass at the ends of the picture
  for (const [x, y, z, h, s] of [[-15.2, 0, -1.9, 1.75, 1], [-14.4, 0, -0.6, 1.35, 2], [12.5, 0, -3.5, 1.5, 3], [-15.9, 0, 8.7, 1.8, 4], [21.0, Y.low, -5.6, 1.7, 5]] as const) n.pampas([x, y, z], { h, seed: s } as never);
  await ctx.breathe();
  // ── dark against so much light: a pine that has leaned into the wind all its life, and cedars behind the water
  n.pine([-20.6, 1.5, -4.6], { h: 7.2, lean: 0.34, arm: 1, seed: 5, word: w.strength } as never); await ctx.breathe();
  // one tall, one small at its side, and one at the edge of the picture
  for (const [x, z, h, s] of [[23.0, -20.6, 11.6, 1], [20.9, -22.8, 6.6, 2], [27.2, -22.6, 9.4, 4]] as const) n.cedar([x, Y.ledge - 0.2, z], { h, seed: s, word: w.strength } as never);
  await ctx.breathe();
  // small suns on bare branches; the few leaves that are left are the colour of tea, because red belongs to somebody else
  const L = n.leaf, add = L.add; L.add = (at, size, o = {}) => add.call(L, at, size, { ...o, color: r.pick(['#c98a3a', '#b5772f', '#d9a24a']) }); n.persimmon([14.9, 0, 0.9], { h: 5.6, yaw: 2.6, seed: 2, fruit: 48 }); L.add = add;
  n.done();
}
export type { V3 };
