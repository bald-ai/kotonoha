/** II-3: the river, the bank with the old willow, reeds, the far hills. What moves by itself: a2s3.sky.ts, a2s3.crowd.ts. */
import type { SceneCtx } from '../core/scene';
import type { Mesh } from 'three';
import { paperLantern } from '../kit/arch';
import { fbm2, rng, smoothstep, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { AT, WATER } from './a2s3.plan';

/** Height of the left bank. */
export const land = (x: number, z: number): number => { const edge = shore(z); return 0.08 + 0.9 * smoothstep(edge - 6, edge - 20, x) + 0.10 * fbm2(x * 0.16, z * 0.16, 3, 8) - 1.5 * smoothstep(edge - 1.0, edge + 0.7, x); };
const shore = (z: number): number => -9.9 - 2.4 * smoothstep(5, 13, z) - 2.2 * smoothstep(-3, -16, z) + fbm2(z * 0.18, 3, 2, 5) * 1.3;
/** Things that stand in the water, for the ripples: x, z, half axes. */
export const ISLETS: readonly (readonly [number, number, number, number])[] = [[AT.bench[0] - 2.2, AT.bench[2], 0.4, 0.4], [AT.bench[0] + 2.2, AT.bench[2], 0.4, 0.4], [15.5, -9.5, 1.5, 0.9], [18.4, -14, 2.2, 1.0]];

export interface Place { solids: Mesh[]; lantern: V3 }
export async function buildPlace(ctx: SceneCtx, o: { lamp: number }): Promise<Place> {
  const night = ctx.ch('夜'), solids: Mesh[] = [];
  const g = ctx.geo(1);
  g.paint({ kind: 'ground', color: '#a9bf6a', word: night, line: 'thin' });
  g.sheet(30, 34, (u, v) => { const z = -26 + v * 48, e = shore(z) + 0.9, x = -52 + (e + 52) * Math.pow(u, 0.55); return [x, land(x, z), z]; }).flip();
  solids.push(ctx.add(g)); await ctx.breathe();

  const n = new Nature(ctx, { word: night, season: 'summer', ground: land }), r = rng(5);
  n.willow([-13.6, -5.4], { h: 10.8, lean: 0.12, strands: 150, seed: 3 }); await ctx.breathe();
  for (const [x, z, q, s] of [[-10.6, -2.9, 0.62, 1], [-11.5, 5.0, 0.55, 2], [-11.0, 6.4, 0.34, 3], [15.4, -9.5, 0.95, 4], [16.9, -9.0, 0.5, 5], [18.4, -14, 1.3, 6]] as const) { n.rock([x, x > 0 ? WATER - 0.15 : -0.2, z], { r: Math.min(q, 0.9), scale: Math.max(1, q / 0.9), seed: s, moss: 0.4 }); await ctx.breathe(); }
  for (const [x, z, h] of [[-10.3, 4.9, 1.5], [-11.3, 7.4, 1.7], [-12.3, 9.4, 1.6], [-10.6, -4.4, 1.5], [16.1, -9.6, 1.6], [19.2, -13.6, 1.9]] as const) n.reeds([x, WATER, z], { h });
  await ctx.breathe();
  for (let i = 0; i < 16; i++) { const z = r.range(-9, 10), x = shore(z) - r.range(1.2, 7); n.tuft([x, z], { h: r.range(0.35, 0.7), seed: i }); }
  await ctx.breathe();
  // three rows of hills, each paler. Low where the moon hangs, so that it nearly sits on them
  n.ridge([-34, WATER - 1, -64], { w: 70, h: 13, color: '#5f86ae', seed: 4 }); n.ridge([24, WATER - 1.5, -66], { w: 74, h: 6.5, color: '#5f86ae', seed: 8 });
  n.ridge([6, WATER - 1, -80], { w: 120, h: 12, color: '#8fb0d2', seed: 11 }); await ctx.breathe();
  const p = n.done(); if (p.solid) solids.push(p.solid);
  await ctx.breathe();

  // the bench of the front row, and Kachi's own lantern on its pole
  const b = ctx.geo(5); b.paint({ word: night, kind: 'wood', color: '#a9805a' });
  b.box(5.4, 0.12, 0.62, { bevel: 0.03 }).move(AT.bench[0], WATER - 0.02, AT.bench[2]); for (const s of [-1, 1]) b.lathe([[0.26, -0.55], [0.34, -0.3], [0.36, -0.05], [0.32, 0.12], [0, 0.12]], { sides: 12, color: '#7a5a42' }).move(AT.bench[0] + s * 2.2, WATER - 0.13, AT.bench[2]);
  const [lx, ly, lz] = AT.lamp;
  b.tube([[lx - 0.30, 0, lz], [lx - 0.30, 0.9, lz], [lx - 0.27, ly + 0.50, lz], [lx - 0.10, ly + 0.62, lz], [lx, ly + 0.52, lz]], 0.04, { sides: 6, color: '#5f3d2c' }); b.box(0.42, 0.08, 0.34, { color: '#5f3d2c', bevel: 0.02 }).move(lx - 0.30, 0, lz);
  b.group(() => { paperLantern(b, { r: 0.31, word: o.lamp, lit: true, cord: 0.12 }); }).at([lx, ly + 0.52, lz]);
  // the bucket the little Hand lives in tonight
  const [hx, , hz] = AT.hand; b.lathe([[0.30, 0], [0.36, 0.44], [0.33, 0.44], [0.28, 0.06], [0, 0.06]], { sides: 14, color: '#b08a5c', kind: 'wood', line: 'normal' }).move(hx, 0, hz); for (const y of [0.09, 0.33]) b.lathe([[0.318 + y * 0.13, y], [0.332 + y * 0.13, y + 0.03], [0.32 + y * 0.13, y + 0.06]], { sides: 14, color: '#5f3d2c', line: 'thin' }).move(hx, 0, hz); b.lathe([[0.31, 0.36], [0, 0.365]], { sides: 14, color: '#4f8fb8', kind: 'matte', line: 'thin' }).move(hx, 0, hz);
  solids.push(ctx.add(b)); ctx.light([lx, ly + 0.12, lz], { r: 2.3, word: o.lamp });
  return { solids, lantern: [lx, ly + 0.12, lz] };
}
