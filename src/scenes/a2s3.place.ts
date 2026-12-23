/** II-3: the river, the banks, the far hills. Blockout: simple shapes in the right places. */
import type { SceneCtx } from '../core/scene';
import { fbm2, rng, smoothstep } from '../kit/geo';
import { AT, WATER } from './a2s3.plan';

export async function buildPlace(ctx: SceneCtx): Promise<void> {
  const g = ctx.geo(1);
  // left bank with the willow
  g.paint({ kind: 'ground', color: '#a9bf6a', line: 'thin' });
  g.sheet(24, 30, (u, v) => {
    const z = -20 + v * 44, edge = -9.6 - 2.6 * smoothstep(4, 14, z) - 3 * smoothstep(-3, -16, z) + fbm2(z * 0.18, 3, 2, 5) * 1.6, x = -46 + (edge + 46) * u;
    return [x, 0.1 + 1.2 * smoothstep(0.55, 0, u) + fbm2(x * 0.1, z * 0.1, 3, 8) * 0.5 * (1 - u) - 1.4 * smoothstep(0.965, 1, u), z];
  }).flip();
  // right landing, across the water
  g.sheet(16, 12, (u, v) => { const x = 17 + u * 26, z = -26 + v * 16; return [x, 0.1 - 1.4 * (smoothstep(0.1, 0, u) + smoothstep(0.88, 1, v)) + 1.4 * smoothstep(0.3, 1, u), z]; }).flip();
  ctx.add(g);

  const w = ctx.geo(2);
  w.sheet(1, 1, (u, v) => [-60 + u * 130, WATER, -46 + v * 80], { kind: 'water', color: '#3f74b8', word: ctx.ch('夜') }).flip();
  ctx.add(w, { shadow: false });
  await ctx.breathe();

  // willow
  const t = ctx.geo(3), r = rng(5);
  t.paint({ word: ctx.ch('夜') });
  t.cyl(0.55, 0.3, 6.2, { sides: 8, rings: 8, color: '#7a4f3a', kind: 'wood' }).bend(0.5, 0).move(-15, 0, -4);
  for (let i = 0; i < 5; i++) t.ico(r.range(1.8, 2.8), 2, { color: '#95ae5a', kind: 'foliage', oneId: true } as never).noise(0.4, 0.8, i).scale(1.2, 0.8, 1).move(-13.4 + r.range(-3, 3), 7.4 + r.range(-1, 1.2), -4 + r.range(-1.5, 1.5));
  ctx.add(t);

  // hills
  const f = ctx.geo(4);
  f.paint({ kind: 'rock', word: ctx.ch('夜'), line: 'thin' });
  for (const [x, z, rr, h, c] of [[-34, -62, 24, 15, '#8fb0d2'], [-6, -72, 26, 19, '#7fa0c6'], [30, -76, 34, 12, '#8fb0d2'], [58, -66, 22, 15, '#7fa0c6']] as const) f.cone(rr, h, { sides: 12, rings: 5, color: c }).noise(1.6, 0.09, x).move(x, -2, z);
  ctx.add(f, { shadow: false });

  // audience stand-ins
  const a = ctx.geo(5);
  a.paint({ color: '#6d7479', line: 'bold' });
  for (const p of AT.frogs) { a.sphere(0.5).scale(1, 0.9, 0.9).move(p[0], p[1] + 0.55, p[2]); for (const s of [-1, 1]) a.sphere(0.15).move(p[0] + s * 0.24, p[1] + 1.02, p[2]); }
  const rr = rng(9);
  for (let i = 0; i < 16; i++) { const x = rr.range(-9, 12), z = rr.range(7.5, 12.5); a.sphere(rr.range(0.3, 0.5)).move(x, WATER + 0.3, z); }
  a.sphere(0.6, { color: '#74b088' }).scale(1.2, 1, 1).move(AT.kachi[0], 0.9, AT.kachi[2]);
  a.sphere(0.4, { color: '#74b088' }).move(AT.kachi[0], 1.7, AT.kachi[2]);
  ctx.add(a);
}
