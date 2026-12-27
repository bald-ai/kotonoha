/**
 * III-D: everything at the small station that stands still. A ledge on the mountain in three steps: the platform and the main track in its cutting, a
 * terrace with a siding, a second one above it, and behind that nothing but air. On the left the engine's house.
 */
import type { Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { INK, PIGMENT as Q } from '../core/look-palette';
import type { Lights } from '../game/lamps';
import { circle, clamp, curve, Geo, lerp, mix, noise2, rng, smoothstep, TAU, type Part, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { IRON, IRON2, slab, SNOW, WOOD, WOOD_D, WOOD_L } from './a3d.cars';
import { BACK, C, FRONT, MAIN, P, SIGNAL } from './a3d.plan';
import type { Sky } from './a3d.sky';

export interface Yard { lever: Mesh; arm: Mesh; green: Mesh }
/** Groups of light (game/lamps.ts). */
export const G = { station: 0, points: 1, house: 2, vale: 3, river: 4, tree: 5, eyes: 6, pole: 7, top: 8, tunnel: 9, bridge: 10, ring: 11, star: 12, near: 13, aside: 14 } as const;
const BRASS = { color: Q.goldLeaf, kind: 'metal' as const }, STONE = '#7d8494', STONE2 = '#646b80', EDGE = -8.9;

/** Height of the snow. */
export function land(x: number, z: number): number {
  const cut = lerp(-0.98, FRONT.y - 0.17, smoothstep(3.36, 3.30, z)), up = lerp(0, BACK.y - FRONT.y, smoothstep(-4.36, -4.42, z)), lip = 0.35 * smoothstep(-7.6, -8.3, z) - 9 * smoothstep(EDGE + 0.1, EDGE - 1.6, z);
  return (z > 6.3 ? -1.06 : cut) + up + lip + noise2(x * 0.35, z * 0.35, 3) * 0.06 * (z > 3.3 ? 0.4 : 1) - 0.05 * Math.max(0, 1 - Math.abs(Math.abs(z - (z > 3.3 ? MAIN.z : z > -4.4 ? FRONT.z : BACK.z)) - 1.4) * 1.6) + 1.7 * smoothstep(14.5, 19, x) * smoothstep(3, -3, z);
}
export const snowCap = (g: Geo, r: number, h = r * 0.6): Part => g.lathe([[r * 0.7, -0.02], [r * 1.04, 0.02], [r * 0.98, h * 0.45], [r * 0.6, h * 0.86], [0, h]], { sides: 10, color: SNOW, kind: 'snow', crease: 80 });
/** Two rails and what lies under them, along x. */
export function rails(g: Geo, x0: number, x1: number, y: number, z: number, o: { word?: number; sleepers?: number } = {}): void {
  const word = o.word ?? C.ground, st = o.sleepers ?? 0.72, r = rng(Math.round(z * 10) + 3); if (st > 0) for (let x = Math.ceil(x0 / st) * st; x < x1; x += st) g.box(0.24, 0.1, 1.86 + r() * 0.14, { color: WOOD_D, kind: 'wood', word, line: 'thin' }).vary(0.2).move(x, y - 0.17, z + (r() - 0.5) * 0.06);
  for (const s of [-0.62, 0.62]) { g.box(x1 - x0, 0.085, 0.07, { color: '#3b3d4c', kind: 'metal', word, line: 'normal' }).move((x0 + x1) / 2, y - 0.085, z + s); g.box(x1 - x0, 0.012, 0.045, { color: '#aeb6cc', kind: 'metal', word, line: 'thin' }).move((x0 + x1) / 2, y, z + s); }
}
/** A wall of rough stones with snow on it, along x. */
function wall(g: Geo, x0: number, x1: number, y: number, h: number, z: number, seed: number): void {
  const r = rng(seed), rows = Math.max(2, Math.round(h / 0.42)); for (let k = 0; k < rows; k++) for (let x = x0 - r() * 0.5; x < x1; ) { const w = r.range(0.55, 1.15); g.box(w * 0.97, h / rows - 0.02, 0.5, { color: r.pick([STONE, STONE2, '#707890']), kind: 'stone', line: 'thin', bevel: 0.035 }).jitter(0.012).move(x + w / 2, y + (k * h) / rows, z + r.range(-0.03, 0.03)); x += w; }
  const n = Math.round((x1 - x0) / 0.55); g.sheet(n, 4, (u, v) => { const x = lerp(x0 - 0.1, x1 + 0.1, u), a = v * Math.PI * 0.62, d = noise2(x * 0.9, seed) * 0.12 + 0.10 * Math.max(0, noise2(x * 2.4, seed + 3)); return [x, y + h + 0.05 - (v > 0.9 ? 0.16 + d : 0.02) + Math.sin(Math.min(1, v * 1.5) * Math.PI) * 0.10, z - 0.25 + Math.sin(a) * (0.56 + d * 0.5)]; }, { color: SNOW, kind: 'snow', line: 'normal', double: true }).smooth(70);
}
/** A telegraph pole with four cups. Returns where the wires sit. */
function pole(g: Geo, x: number, y: number, z: number, h: number): V3[] {
  g.cyl(0.10, 0.07, h, { sides: 8, color: WOOD_D, kind: 'wood', line: 'normal' }).move(x, y, z); snowCap(g, 0.09, 0.09).move(x, y + h, z); const at: V3[] = [];
  for (const [k, w] of [[0.35, 1.05], [0.85, 0.8]] as const) { g.box(w, 0.07, 0.07, { color: WOOD_D, kind: 'wood' }).move(x, y + h - k, z + 0.06); slab(g, w, 0.09, 0.05, x).move(x, y + h - k + 0.07, z + 0.06); for (const s of [-1, 1]) { g.cyl(0.032, 0.026, 0.10, { sides: 7, color: Q.gofun, kind: 'paper', line: 'thin' }).move(x + s * w * 0.42, y + h - k + 0.07, z + 0.06); at.push([x + s * w * 0.42, y + h - k + 0.18, z + 0.06]); } }
  return at;
}

export async function yard(ctx: SceneCtx, sky: Sky, L: Lights): Promise<Yard> {
  const g = ctx.geo(3), F = P.platform, r = rng(11); g.paint({ word: C.ground, kind: 'snow', color: SNOW, line: 'thin' });
  // snow: trodden between the tracks, blue where nobody goes
  const trod = (x: number, z: number): number => Math.max(Math.exp(-(((z - 0.9 + 0.3 * Math.sin(x * 0.6)) / 0.5) ** 2)) * 0.7, Math.exp(-(((z + 4.0) / 0.4) ** 2)) * 0.5) * (0.5 + 0.5 * noise2(x * 0.7, z)); const tint = (x: number, z: number): V3 => { const k = clamp(trod(x, z), 0, 1); return [lerp(0.975, 0.78, k), lerp(0.975, 0.83, k), lerp(0.955, 0.90, k)]; };
  for (const [z0, z1, n] of [[3.2, 6.35, 5], [-4.4, 3.31, 12], [-10.6, -4.4, 12]] as const) { g.terrain(37, z1 - z0, 74, n, (x, z) => land(x + 5, z === (z1 - z0) / 2 ? z1 - 0.002 : z + (z0 + z1) / 2), { tint: (x, z) => tint(x + 5, z + (z0 + z1) / 2), keep: (x) => x + 5 > P.edge + 0.1 }).move(5, 0, (z0 + z1) / 2); await ctx.breathe(); }
  wall(g, P.edge, 21, -1.0, 1.22, 3.18, 4); await ctx.breathe(); wall(g, P.edge + 1, 21, FRONT.y - 0.18, BACK.y - FRONT.y + 0.04, -4.55, 9); await ctx.breathe();
  rails(g, P.edge, 23.5, MAIN.y, MAIN.z); rails(g, P.edge + 0.6, 23.5, FRONT.y, FRONT.z); rails(g, -5.0, 23.5, BACK.y, BACK.z); await ctx.breathe();
  // a buffer at the end of the upper siding, two small ones in front of the edge
  for (const [x, y, z] of [[-4.9, BACK.y, BACK.z]] as const) { for (const s of [-0.5, 0.5]) { g.beam([x, y - 0.1, z + s], [x, y + 0.95, z + s], 0.16, 0.16, { color: WOOD_D, kind: 'wood' }); g.beam([x - 0.7, y - 0.1, z + s], [x, y + 0.6, z + s], 0.12, 0.12, { color: WOOD_D, kind: 'wood' }); } g.box(0.2, 0.3, 1.7, { color: Q.vermilionDeep, kind: 'wood', bevel: 0.02 }).move(x + 0.05, y + 0.55, z); slab(g, 0.34, 1.7, 0.14, 3).move(x + 0.02, y + 0.85, z); }
  // the platform: boards under trodden snow, a hem of snow along the edge that nobody sweeps
  const w = F.x1 - F.x0, n = 34; for (let i = 0; i < n; i++) g.box(w / n - 0.02, 0.10, F.z1 - F.z0, { color: WOOD, kind: 'wood', line: 'thin', bevel: 0.01 }).vary(0.18).move(F.x0 + (i + 0.5) * (w / n), F.y - 0.10, (F.z0 + F.z1) / 2); g.box(w, 0.22, 0.14, { color: WOOD_D, kind: 'wood', bevel: 0.02 }).move((F.x0 + F.x1) / 2, F.y - 0.32, F.z0 + 0.1);
  for (let i = 0; i < 13; i++) { const x = lerp(F.x0 + 0.5, F.x1 - 0.5, (i + r() * 0.8) / 13), q = r.range(0.7, 1.7); g.ico(0.5, 1, { color: SNOW, kind: 'snow', line: 'thin' }).noise(0.12, 1.4, i).scale(q * 1.3, 0.14, 0.5 + r() * 0.3).move(x, F.y, F.z1 - 0.25 - r() * 0.5); }
  ctx.add(g); await ctx.breathe();

  await house(ctx, L); await ctx.breathe(); const y = signal(ctx, L); await ctx.breathe();
  // poles and wires along the edge, towards the mountain
  const t = ctx.geo(7), ends = [-10.2, -5.2, 2.0, 8.9, 15.2].map((x) => pole(t.paint({ word: C.ground }), x, land(x, -8.3) - 0.1, -8.42, 4.75)); for (let i = 0; i + 1 < ends.length; i++) for (let k = 0; k < 4; k++) { const a = ends[i][k], b = ends[i + 1][k]; t.tube(Array.from({ length: 9 }, (_, q) => { const u = q / 8; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 0.34 * 4 * u * (1 - u), lerp(a[2], b[2], u)] as V3; }), 0.013, { sides: 3, color: '#1a1c28', kind: 'ink', line: 'thin' }); }
  // the wire for the word hangs a little in front of them
  { const W = P.wire; t.tube(Array.from({ length: 30 }, (_, i) => { const u = i / 29, x = lerp(W.x0 - 0.9, W.x0 + 22 * W.step + 0.2, u); return [x, wireY(x) + W.size * 0.62, W.z + 0.14] as V3; }), 0.017, { sides: 4, color: '#1a1c28', kind: 'ink', line: 'thin' }); }
  // point lamps along the tracks: violet and amber, knee high
  for (const [x, z, c] of [[-1.0, 1.7, '#ff9a4a'], [3.4, -0.6, '#9a8cff'], [8.0, 1.5, '#9a8cff'], [13.4, -0.5, '#ff9a4a'], [1.3, -4.95, '#9a8cff'], [11.0, -8.0, '#ff9a4a'], [-10.6, 0.9, '#9a8cff']] as const) { const gy = land(x, z); t.cyl(0.05, 0.06, 0.34, { sides: 8, color: IRON, kind: 'metal' }).move(x, gy - 0.03, z); t.box(0.17, 0.17, 0.17, { color: IRON2, kind: 'metal', bevel: 0.02 }).move(x, gy + 0.30, z); L.bulb([x, gy + 0.39, z + 0.10], G.points, { color: c, size: 0.075, glow: 0.62 }); snowCap(t, 0.12, 0.07).move(x, gy + 0.47, z); }
  // two tall lamps on the platform, at its ends; Beru's clock
  for (const [x, z] of [[-8.7, 9.1], [14.0, 7.2]] as const) { t.lathe([[0.17, 0], [0.18, 0.12], [0.08, 0.26], [0.055, 0.6], [0.05, 3.1]], { sides: 10, color: IRON, kind: 'metal' }).move(x, F.y, z); t.tube(curve([[x, F.y + 3.05, z], [x + 0.1, F.y + 3.35, z], [x + 0.42, F.y + 3.38, z], [x + 0.5, F.y + 3.18, z]], 9), 0.03, { sides: 6, color: IRON, kind: 'metal' }); t.lathe([[0.03, 0.10], [0.24, -0.02], [0.27, -0.08], [0.20, -0.07]], { sides: 14, color: IRON, kind: 'metal' }).move(x + 0.5, F.y + 3.12, z); L.mark(L.paper.lathe([[0, -0.34], [0.11, -0.32], [0.17, -0.20], [0.15, -0.06], [0, -0.05]], { sides: 12, color: '#ffd48a', word: 63 }).move(x + 0.5, F.y + 3.12, z), G.station); L.glow([x + 0.5, F.y + 2.95, z + 0.1], 1.9, '#ffb050', G.station); ctx.light([x + 0.5, F.y + 2.7, z], { r: 2.6, color: '#ffb455', word: C.ground }); snowCap(t, 0.27, 0.12).move(x + 0.5, F.y + 3.14, z); }
  // the way back: a small arrow on a post, at the end of the platform
  { const [x, y, z] = P.back; t.box(0.11, 0.92, 0.11, { color: WOOD_D, kind: 'wood', bevel: 0.01 }).move(x, y, z); t.plate([[-0.22, 0], [0.30, 0], [0.30, 0.28], [-0.22, 0.28], [-0.40, 0.14]], 0.05, { color: WOOD_L, kind: 'wood', line: 'normal' }).move(x + 0.06, y + 0.58, z + 0.07); slab(t, 0.62, 0.15, 0.09, 7).move(x + 0.04, y + 0.86, z + 0.06); }
  ctx.add(t, { shadow: false }); await ctx.breathe();
  // firs: one large and dark in the corner of the picture, smaller ones where the ground ends
  const N = new Nature(ctx, { seed: 4, word: C.ground, season: 'winter', ground: land }); for (const [x, z, h, s] of [[17.2, -1.6, 7.8, 1], [15.4, -6.6, 5.6, 2], [18.9, -7.6, 7.0, 3], [-12.4, -7.2, 5.2, 4], [-13.0, 0.9, 3.2, 5]] as const) { N.fir([x, land(x, z) - 0.1, z], { h, seed: s }); await ctx.breathe(); } N.done(); void sky; void TAU; void circle; void WOOD_L;
  return y;
}
/** Height of the wire at x: it hangs from pole to pole. */
export const wireY = (x: number): number => P.wire.y - 0.30 * Math.abs(Math.sin(((x + 4.6) / 6.75) * Math.PI)) ** 0.8;

/** The engine's house: stone below, boards above, a door that is always open, a stove. Beru's list on the wall beside it. */
async function house(ctx: SceneCtx, L: Lights): Promise<void> {
  const h = ctx.geo(5), [sx, sy, sz] = P.shed, W = 8.0, D = 3.3, H = 5.0, zf = sz + D / 2, r = rng(3), wood = { color: '#6d4636', kind: 'wood' as const }; h.paint({ word: C.shed });
  h.box(W - 0.2, H, D - 0.3, { color: '#4a3230', kind: 'wood' }).move(sx, sy, sz - 0.1); for (let i = 0; i < 26; i++) { const x = sx - W / 2 + (i + 0.5) * (W / 26); if (x > -11.6 && x < -8.3) continue; h.box(W / 26 - 0.02, H, 0.08, { ...wood, line: 'thin', bevel: 0.01 }).vary(0.18).move(x, sy, zf); }
  for (let x = sx - W / 2; x < sx + W / 2 - 0.2; ) { const q = r.range(0.5, 0.95); if (x + q < -11.5 || x > -8.4) h.box(q * 0.96, 0.62, 0.26, { color: r.pick([STONE, STONE2]), kind: 'stone', bevel: 0.04, line: 'thin' }).jitter(0.015).move(x + q / 2, sy - 0.05, zf + 0.06); x += q; }
  // the way in: warm inside, a workbench with a lamp, a wheel that is too few
  h.box(3.2, 2.72, 0.04, { color: '#ffb95e', kind: 'emissive', line: 'thin' }).move(-9.95, sy, zf - 0.55); for (const s of [-1, 1]) h.box(0.2, 2.9, 0.34, { color: WOOD_D, kind: 'wood', bevel: 0.02 }).move(-9.95 + s * 1.68, sy, zf - 0.02); h.box(3.7, 0.26, 0.34, { color: WOOD_D, kind: 'wood', bevel: 0.02 }).move(-9.95, sy + 2.74, zf - 0.02);
  h.box(1.55, 2.66, 0.09, { color: '#7d4a3a', kind: 'wood', bevel: 0.012 }).move(-0.775, 0, 0).rotY(1.15).move(-9.95 - 1.62, sy + 0.02, zf + 0.06);
  // the picture above the door: a wheel, an axle, a wheel. A hand cart stands on its end beside it, and looks exactly like the sign
  h.box(1.0, 0.92, 0.07, { color: INK.slate, kind: 'stone', bevel: 0.015, line: 'normal' }).move(-9.95, sy + 2.62, zf + 0.20);
  { const w = { color: WOOD_L, kind: 'wood' as const, bevel: 0.012, line: 'normal' as const }, iron = { color: IRON, kind: 'metal' as const, line: 'normal' as const }; h.group(() => { h.box(0.86, 0.86, 0.10, { ...w, color: '#8a5a40' }).move(0, 0.62, 0); for (const y of [0.60, 1.00, 1.40]) h.box(0.98, 0.09, 0.16, w).move(0, y, 0.02); for (const s of [-1, 0, 1]) h.box(0.09, 0.90, 0.17, w).move(s * 0.45, 0.60, 0.03); h.box(0.10, 2.06, 0.10, iron).move(0, 0.02, 0.12); for (const y of [0.24, 1.80]) { h.cyl(0.10, 0.10, 1.24, { sides: 10, ...iron }).rotZ(Math.PI / 2).move(0.62, y + 0.02, 0.05); h.box(0.20, 0.17, 0.24, w).move(0, y - 0.06, 0.05); } }).rotX(-0.13).move(P.cart[0], P.cart[1], P.cart[2]); }
  // roof, a metre of snow, a stove pipe
  h.sheet(10, 6, (u, v) => { const x = lerp(-W / 2 - 0.45, W / 2 + 0.45, u), t = v * 2 - 1; return [sx + x, sy + H + 1.05 - 0.95 * Math.abs(t) ** 1.15, sz + t * (D / 2 + 0.55)]; }, { color: '#4d5f7a', kind: 'roof', double: true }).flip(); for (const s of [-1, 1]) h.plate([[-D / 2, 0], [D / 2, 0], [0, 1.0]], 0.06, { ...wood }).rotY(Math.PI / 2).move(sx + s * (W / 2 - 0.05), sy + H, sz);
  h.sheet(34, 14, (u, v) => { const x = lerp(-W / 2 - 0.55, W / 2 + 0.55, u), t = v * 2 - 1, q = Math.abs(t), e = Math.min(1, Math.min(u, 1 - u) * 16) * Math.min(1, (1 - q) * 9), th = 0.44 * Math.sin(Math.min(1, e + 0.15) * 1.57); return [sx + x, sy + H + 1.08 - 0.95 * q ** 1.15 + th + noise2(x * 0.9, t * 2.4, 4) * 0.08 - (q > 0.95 ? 0.26 + 0.14 * noise2(x * 1.9, 3, 8) : 0), sz + t * (D / 2 + 0.72)]; }, { color: SNOW, kind: 'snow' }).flip().smooth(70);
  h.cyl(0.14, 0.14, 1.0, { sides: 10, color: IRON, kind: 'metal' }).move(-7.2, sy + H + 0.7, sz - 0.3); h.cone(0.27, 0.2, { sides: 10, color: IRON, kind: 'metal' }).move(-7.2, sy + H + 1.72, sz - 0.3); snowCap(h, 0.2, 0.12).move(-7.2, sy + H + 1.86, sz - 0.3);
  // the list
  const [lx, ly, lz] = P.list; h.box(2.44, 2.34, 0.07, { color: INK.slate, kind: 'stone', bevel: 0.02, line: 'bold' }).move(lx, ly - 1.17, lz); for (const s of [-1, 1]) { h.box(0.12, 2.52, 0.14, { color: WOOD_L, kind: 'wood', bevel: 0.02 }).move(lx + s * 1.26, ly - 1.26, lz + 0.02); h.box(2.64, 0.12, 0.14, { color: WOOD_L, kind: 'wood', bevel: 0.02 }).move(lx, ly - 0.06 + s * 1.22, lz + 0.02); } slab(h, 2.7, 0.3, 0.14, 4).move(lx, ly + 1.24, lz + 0.04);
  for (let i = 1; i < 5; i++) h.box(2.3, 0.012, 0.01, { color: '#5b6070', kind: 'paper', line: 'thin' }).move(lx, ly + 1.10 - i * 0.36, lz + 0.045);
  for (let i = 0; i < 4; i++) for (const k of [0, 1]) h.beam([lx - 0.43 + i * 0.405, ly - 0.80 - 0.07 + k * 0.05, lz + 0.085], [lx - 0.05 + i * 0.405, ly - 0.80 + 0.07 - k * 0.02 + (i % 2) * 0.04, lz + 0.085], 0.034, 0.006, { color: '#d9d2c0', kind: 'paper', line: 'thin' });
  // the lever: a stone with a slope cut into it. 上 stands on its upper end, 下 on its lower one
  const [ax, ay, az] = P.lever; h.plate([[-0.86, 0], [0.86, 0], [0.86, 0.62], [0.78, 0.78], [-0.72, 1.24], [-0.86, 1.14]], 0.24, { color: '#6b7088', kind: 'stone', bevel: 0.035, line: 'bold' }).jitter(0.008).move(ax, ay - 0.04, az); h.sheet(8, 3, (u, v) => { const x = lerp(-0.84, 0.90, u); return [ax + x, ay + (x < -0.72 ? 1.18 : lerp(1.24, 0.76, (x + 0.72) / 1.5)) + Math.sin(v * Math.PI) * 0.09 - 0.04, az + (0.5 - v) * 0.36]; }, { color: SNOW, kind: 'snow', word: C.ground, double: true }).smooth(70);
  h.beam([ax - 0.36, ay + 0.60, az + 0.13], [ax + 0.36, ay + 0.44, az + 0.13], 0.09, 0.04, { color: '#20222c', kind: 'ink', line: 'thin' });
  ctx.add(h); ctx.light([-9.95, sy + 1.6, zf + 0.5], { r: 2.8, color: '#ffa84a', word: C.ground }); L.glow([-9.95, sy + 1.5, zf + 0.35], 2.5, '#ffa040', G.house); await ctx.breathe();
}

/** The signal at the end of the upper siding: a post with an arm, and what it says written down it in four lamps. */
function signal(ctx: SceneCtx, L: Lights): Yard {
  const v = ctx.geo(6), [x, y, z] = P.signal; v.paint({ word: C.signal });
  v.box(0.52, 0.3, 0.52, { color: STONE2, kind: 'stone', bevel: 0.04 }).move(x, y, z); v.box(0.15, 3.2, 0.15, { color: '#d9dde6', kind: 'wood', bevel: 0.02, line: 'bold' }).move(x, y + 0.2, z); v.box(0.56, 2.08, 0.08, { color: INK.slate, kind: 'matte', bevel: 0.03, line: 'normal' }).move(x, y + SIGNAL.y0 - 1.78, z + 0.075); v.lathe([[0.10, 0], [0.06, 0.12], [0.09, 0.2], [0, 0.32]], { sides: 10, ...BRASS }).move(x, y + 3.4, z);
  for (let i = 0; i < 6; i++) v.box(0.34, 0.03, 0.04, { color: IRON, kind: 'metal', line: 'thin' }).move(x, y + 0.42 + i * 0.22, z - 0.09); ctx.add(v);
  const a = new Geo(8); a.paint({ word: C.signal }); a.plate([[0.06, -0.13], [1.18, -0.13], [1.08, 0], [1.18, 0.13], [0.06, 0.13]], 0.05, { color: Q.vermilion, kind: 'wood', line: 'bold' }); a.box(0.13, 0.25, 0.058, { color: Q.gofun, kind: 'wood', line: 'thin' }).move(0.86, -0.125, 0); a.cyl(0.10, 0.10, 0.08, { sides: 14, ...BRASS }).rotX(Math.PI / 2).move(0, 0, -0.02); a.box(0.32, 0.30, 0.04, { color: IRON, kind: 'metal', bevel: 0.02 }).move(-0.20, -0.15, 0); const arm = ctx.prop(a); arm.position.set(x, y + SIGNAL.arm, z + 0.14);
  const gr = new Geo(9); gr.paint({ word: 63 }); gr.sphere(0.12, { seg: 12, color: '#7fe08a', kind: 'emissive' }); const green = ctx.prop(gr, { shadow: false }); green.position.set(x - 0.2, y + SIGNAL.arm, z + 0.2); green.visible = false;
  const le = new Geo(10); le.paint({ word: C.shed }); le.rod([0, 0, 0], [0, 0.66, 0.10], 0.036, BRASS); le.sphere(0.115, { seg: 12, color: Q.vermilion, kind: 'wood', line: 'use' }).move(0, 0.72, 0.11); le.cyl(0.09, 0.09, 0.08, { sides: 12, ...BRASS }).rotX(Math.PI / 2).move(0, 0, -0.02); const lever = ctx.prop(le), [lx, ly, lz] = P.lever; lever.position.set(lx, ly + 0.55, lz + 0.18); void L; void mix; void curve;
  return { lever, arm, green };
}
export type { V2 };
