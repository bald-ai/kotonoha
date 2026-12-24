/** III-D: everything at the small station that stands still: snow, tracks, platform, the engine's house, the signal, the viaduct, what lies far below. */
import type { Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { clamp, Geo, lerp, noise2, smoothstep, type V3 } from '../kit/geo';
import { IRON, slab, SNOW, WOOD, WOOD_D, WOOD_L } from './a3d.cars';
import { BACK, C, FRONT, MAIN, P, SIGNAL, TOP } from './a3d.plan';

export interface Yard { lever: Mesh; arm: Mesh; green: Mesh }

/** Height of the snow. The main track lies in a cutting, the sidings on two terraces; west of the edge there is only air. */
export function land(x: number, z: number): number {
  const bank = lerp(-0.98, 0.24, smoothstep(3.7, 2.0, z)), up = lerp(0, BACK.y - FRONT.y, smoothstep(-4.1, -5.5, z)), hill = Math.max(0, -z - 9) * 0.34;
  return (z > 6.2 ? -1.0 : bank) + up + hill + noise2(x * 0.35, z * 0.35, 3) * 0.07;
}
/** Two rails and what lies under them, along x. */
export function rails(g: Geo, x0: number, x1: number, y: number, z: number, o: { word?: number; sleepers?: boolean } = {}): void {
  const word = o.word ?? C.ground; if (o.sleepers !== false) for (let x = Math.ceil(x0 / 0.62) * 0.62; x < x1; x += 0.62) g.box(0.24, 0.1, 1.9, { color: WOOD_D, kind: 'wood', word, line: 'thin' }).move(x, y - 0.17, z);
  for (const s of [-0.62, 0.62]) g.box(x1 - x0, 0.08, 0.075, { color: '#4a4c5c', kind: 'metal', word, line: 'normal' }).move((x0 + x1) / 2, y - 0.08, z + s);
}

export async function yard(ctx: SceneCtx): Promise<Yard> {
  const g = ctx.geo(3); g.paint({ word: C.ground, kind: 'snow', color: SNOW, line: 'thin' });
  g.terrain(46, 40, 92, 80, (x, z) => land(x + 9, z - 10), { keep: (x) => x + 9 > P.edge }).move(9, 0, -10); await ctx.breathe();
  rails(g, P.edge, 24, MAIN.y, MAIN.z); rails(g, -20, 24, FRONT.y, FRONT.z); rails(g, -6, 24, BACK.y, BACK.z); await ctx.breathe();
  // the platform
  const F = P.platform, w = F.x1 - F.x0; for (let i = 0; i < 30; i++) g.box(w / 30 - 0.02, 0.10, F.z1 - F.z0, { color: WOOD, kind: 'wood', line: 'thin', bevel: 0.01 }).vary(0.14).move(F.x0 + (i + 0.5) * (w / 30), F.y - 0.10, (F.z0 + F.z1) / 2);
  ctx.add(g); await ctx.breathe();
  // the engine's house, the lever, the signal
  const h = ctx.geo(5), [sx, sy, sz] = P.shed; h.paint({ word: C.shed });
  h.box(6.4, 3.9, 3.0, { color: WOOD_D, kind: 'wood', bevel: 0.03 }).move(sx, sy, sz); h.box(7.0, 0.16, 4.0, { color: IRON, kind: 'roof' }).rotX(0.16).move(sx, sy + 4.05, sz + 0.1); slab(h, 7.1, 4.0, 0.34, 3).rotX(0.16).move(sx, sy + 4.2, sz + 0.1);
  h.box(2.7, 2.5, 0.08, { color: INK.slate, kind: 'stone', bevel: 0.02, line: 'bold' }).move(P.list[0], P.list[1] - 1.25, P.list[2] - 0.05);
  const [lx, ly, lz] = P.lever; h.plate([[-0.34, 0], [0.34, 0], [0.34, 1.5], [0.2, 1.75], [-0.2, 1.75], [-0.34, 1.5]], 0.2, { color: '#6b7078', kind: 'stone', bevel: 0.035, line: 'bold' }).move(lx, ly, lz); ctx.add(h);
  const v = ctx.geo(7); v.paint({ word: C.signal }); const [x, y, z] = P.signal; v.box(0.16, 4.0, 0.16, { color: IRON, kind: 'metal', bevel: 0.02, line: 'bold' }).move(x, y, z); v.box(0.60, 2.0, 0.08, { color: INK.slate, kind: 'matte', bevel: 0.03 }).move(x, y + SIGNAL.y0 - 1.70, z + 0.08); ctx.add(v);
  const arm = new Geo(8); arm.paint({ word: C.signal }); arm.box(1.25, 0.24, 0.05, { color: Q.vermilion, kind: 'wood', line: 'bold' }).move(0.72, -0.12, 0); arm.box(0.14, 0.24, 0.055, { color: Q.gofun, kind: 'wood', line: 'thin' }).move(1.05, -0.12, 0); const a = ctx.prop(arm); a.position.set(x, y + SIGNAL.arm, z + 0.14);
  const gr = new Geo(9); gr.paint({ word: 63 }); gr.sphere(0.13, { seg: 12, color: '#7fe08a', kind: 'emissive' }); const green = ctx.prop(gr, { shadow: false }); green.position.set(x, y + SIGNAL.arm, z + 0.2); green.visible = false;
  const le = new Geo(10); le.paint({ word: C.shed }); le.rod([0, 0, 0], [0, 0, 0.62], 0.035, { color: Q.goldLeaf, kind: 'metal' }); le.sphere(0.10, { seg: 12, color: Q.vermilion, kind: 'wood', line: 'use' }).move(0, 0, 0.66); const lever = ctx.prop(le); lever.position.set(lx, ly + 0.86, lz + 0.1);
  await ctx.breathe(); void WOOD_L; void clamp;
  return { lever, arm: a, green };
}

/** The viaduct: arches of stone from the edge to the west. */
export async function viaduct(ctx: SceneCtx): Promise<void> {
  const g = ctx.geo(21); g.paint({ word: C.ground, color: Q.stoneDeep, kind: 'stone' }); const W = 9.4;
  for (let i = 0; i < 10; i++) { const x0 = P.edge - i * W, xm = x0 - W / 2; g.box(1.5, 30, 2.6, { bevel: 0.05 }).move(x0, MAIN.y - 31.2, MAIN.z); const o: [number, number][] = [[-W / 2, 0], [-W / 2 + 0.7, -3.4]]; for (let k = 0; k <= 10; k++) { const a = Math.PI - (k / 10) * Math.PI; o.push([Math.cos(a) * (W / 2 - 0.75), -3.4 + Math.sin(a) * 2.6]); } o.push([W / 2 - 0.7, -3.4], [W / 2, 0]); g.plate(o.slice().reverse(), 2.4, { line: 'normal' }).move(xm, MAIN.y - 0.45, MAIN.z); if (i % 3 === 2) await ctx.breathe(); }
  g.box(10 * W, 0.3, 3.0, { color: SNOW, kind: 'snow' }).move(P.edge - 5 * W, MAIN.y - 0.45, MAIN.z); for (const s of [-1.45, 1.45]) g.box(10 * W, 0.28, 0.2, { color: Q.stoneDeep, kind: 'stone' }).move(P.edge - 5 * W, MAIN.y - 0.2, MAIN.z + s); rails(g, P.edge - 10 * W, P.edge, MAIN.y, MAIN.z, { sleepers: false }); ctx.add(g);
}

/** The top: a buffer, a lamp, snow, a side track that ends in a heap, a path. */
export async function top(ctx: SceneCtx): Promise<void> {
  const g = ctx.geo(31), { x, z } = TOP; g.paint({ word: C.ground, kind: 'snow', color: SNOW, line: 'thin' }); g.terrain(60, 26, 50, 24, (a, b) => -0.16 + smoothstep(-3, -9, b) * 1.4 + noise2(a * 0.3, b * 0.3, 4) * 0.1).move(x, 0, z); rails(g, x - 30, x + 16, 0, z); ctx.add(g); await ctx.breathe();
}
export const V: V3 = [0, 0, 0];
