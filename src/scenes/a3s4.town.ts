/**
 * III-4, the market: everything that stands still. Poured into a few big meshes: ground, near (arch and yard), square, terrace, far.
 * What glows is painted with kind 'emissive'; what can be switched off goes into the lamp mesh (a3s4.lamps.ts).
 */
import { Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { MAT } from '../core/materials';
import { INK, PALETTE, PIGMENT as Q } from '../core/look-palette';
import { circle, clamp, curve, fbm2, Geo, inPoly, lerp, noise2, rect, rng, smoothstep, TAU, type Part, type V2, type V3 } from '../kit/geo';
import { ARCH, ARCH_YAW, byArch, C, P } from './a3s4.plan';

const PAL = PALETTE.market;
export const WOOD = '#8a5c3c', WOOD_D = '#5c3b2a', WOOD_L = '#b98556', SNOW = '#f7f8f4', IRON = '#3d3f4a';

/** Height of the ground everywhere. */
export function land(x: number, z: number): number {
  const t = smoothstep(P.terraceZ + 0.05, P.terraceZ - 0.05, z) * P.terrace;
  return t + noise2(x * 0.32, z * 0.32, 3) * 0.05;
}

/** A soft slab of old snow: rounded, a little lumpy, hanging over the edge. */
export function snowSlab(g: Geo, w: number, d: number, h: number, o: { seed?: number; round?: number; sag?: number } = {}): Part {
  const s = o.seed ?? 1, sag = o.sag ?? h * 0.5;
  return g.extrude(rect(w, d, o.round ?? Math.min(w, d) * 0.16, 3), h, { bevel: h * 0.42, color: SNOW, kind: 'snow', crease: 80 }).warp((p) => {
    const e = Math.max(Math.abs(p[0]) / (w / 2), Math.abs(p[2]) / (d / 2)), n = noise2(p[0] * 1.7 + s * 3.1, p[2] * 1.7 - s, 5);
    if (p[1] > h * 0.3) p[1] += n * h * 0.22; else p[1] -= smoothstep(0.86, 1, e) * sag * (0.45 + 0.55 * noise2(p[0] * 2.6 + s, p[2] * 2.6 + s * 2, 9));
  }).smooth(70);
}
/** A round cap of snow on a post, a barrel, a lamp. */
export const snowCap = (g: Geo, r: number, h = r * 0.6): Part => g.lathe([[r * 0.7, -0.02], [r * 1.04, 0.02], [r * 0.98, h * 0.45], [r * 0.6, h * 0.86], [0, h]], { sides: 12, color: SNOW, kind: 'snow', crease: 80 });

/** Boards side by side, each a little different. */
function planks(g: Geo, w: number, h: number, n: number, d: number, color: string, vertical = true): Part {
  return g.group(() => {
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n - 0.5;
      if (vertical) g.box((w / n) * 0.965, h, d, { bevel: 0.012 }).move(k * w, 0, 0).vary(0.16); else g.box(w, (h / n) * 0.965, d, { bevel: 0.012 }).move(0, (i / n) * h, 0).vary(0.16);
    }
  }, { color, kind: 'wood', line: 'thin' });
}
/** A roll of cloth over a counter or a roof edge, cut into scallops. */
function valance(g: Geo, w: number, h: number, a: string, b: string, n: number): Part {
  return g.group(() => {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w, q = w / n, o: V2[] = [[-q / 2, 0], [-q / 2, -h * 0.62]];
      for (let k = 0; k <= 5; k++) { const t = k / 5; o.push([(-0.5 + t) * q, -h * 0.62 - Math.sin(t * Math.PI) * h * 0.38]); }
      o.push([q / 2, 0]);
      g.plate(o, 0.02, { color: i % 2 ? b : a, kind: 'cloth', line: 'thin' }).move(x, 0, 0);
    }
  });
}

// ───────────────────────────────────────────────────────────── ground

export async function ground(ctx: SceneCtx): Promise<void> {
  const g = ctx.geo(3);
  const trod = (x: number, z: number): number => { // where many feet have gone
    const a = Math.hypot(x - P.tree[0], (z - P.tree[2]) * 1.05), ring = Math.exp(-(((a - 4.6) / 1.5) ** 2)), way = Math.exp(-(((x * 0.6 + z * 0.8 + 3.6 + Math.sin(x * 0.5) * 0.7) / 1.3) ** 2)) * smoothstep(4, -8, x);
    return clamp(ring * 0.8 + way * 0.9 + fbm2(x * 0.5, z * 0.5, 3, 7) * 0.35, 0, 1);
  };
  /** Moonlight lies before the gate and round the tree; towards us, and towards the edges, the snow sinks into the night. */
  const deep = (x: number, z: number): number => {
    const [o, , q] = byArch(0, 1), dx = o - ARCH[0], dz = q - ARCH[2], out = (x - ARCH[0]) * dx + (z - ARCH[2]) * dz, side = (x - ARCH[0]) * dz - (z - ARCH[2]) * dx;
    const yard = 0.82 + 0.20 * Math.exp(-((side / 4.8) ** 2 + ((out - 1.8) / 2.6) ** 2)) - 0.26 * smoothstep(4.0, 9.0, out) - 0.08 * smoothstep(5, 11, Math.abs(side)), square = 0.84 + 0.18 * Math.exp(-((x / 7.5) ** 2 + ((z - 0.4) / 3.8) ** 2)) - 0.22 * smoothstep(4.6, 9.4, z) - 0.08 * smoothstep(8, 14, Math.abs(x));
    return clamp(lerp(square, yard, smoothstep(-1.2, 0.8, out)), 0.46, 1);
  };
  const tint = (x: number, z: number) => { const k = trod(x, z) * smoothstep(-6.2, -5.2, z), d = deep(x, z); return [lerp(0.975, 0.80, k) * d ** 1.35, lerp(0.975, 0.85, k) * d ** 1.12, lerp(0.970, 0.90, k) * d ** 0.86] as const; };
  g.paint({ kind: 'snow', word: C.ground, line: 'thin' });
  g.terrain(64, 34, 96, 60, (x, z) => land(x - 8, z + 9.6), { tint: (x, z) => tint(x - 8, z + 9.6), keep: (x, z) => z + 9.6 > -7.4 && (x - 8 < 17 || z + 9.6 > -4) }).move(-8, 0, 9.6);
  await ctx.breathe();

  // the terrace, its wall and three low steps of trodden snow
  const t = ctx.geo(4);
  t.paint({ word: C.ground });
  t.terrain(32, 3.9, 40, 6, (x, z) => P.terrace + noise2(x * 0.5, z, 6) * 0.04 + smoothstep(-1.5, -1.95, z) * -0.02, { kind: 'snow', color: SNOW, line: 'thin' }).move(0, 0, P.terraceZ - 1.95);
  const r = rng(5);
  for (let x = -16; x < 16; ) { const w = r.range(0.5, 1.05); t.box(w * 0.97, P.terrace - 0.05, 0.4, { bevel: 0.035, color: r.pick([Q.stone, Q.stoneDeep, '#bdb6a6']), kind: 'stone', line: 'thin' }).jitter(0.015).move(x + w / 2, 0, P.terraceZ + 0.02); x += w; }
  snowSlab(t, 32.4, 0.62, 0.17, { seed: 4, sag: 0.1, round: 0.08 }).move(0, P.terrace - 0.06, P.terraceZ + 0.06);
  // heaps of swept snow along the edges
  for (const [x, z, s] of [[-12.8, -5.4, 1.1], [13.2, -5.5, 1.2], [-13.4, 0.6, 0.9], [13.9, 0.2, 0.9], [-6.8, 8.6, 1.0], [6.4, 8.9, 1.1], [0.6, 9.3, 0.7], [12.8, 7.2, 1.2]] as const) t.ico(0.8 * s, 2, { color: SNOW, kind: 'snow', line: 'thin' }).noise(0.25, 1.2, x).scale(1.7, 0.62, 1).move(x, -0.06, z);
  await ctx.breathe(); g.merge(t); ctx.add(g); // (one mesh with the square: the picture of the arch had 81 of them)
}

// ───────────────────────────────────────────────────────────── one small stall

export interface StallLook { cloth: string; cloth2: string; roof: 0 | 1 | 2; wood: string }
export const STALL_LOOKS: readonly StallLook[] = [
  { cloth: '#b5452a', cloth2: '#f1e6cf', roof: 0, wood: WOOD }, { cloth: '#2f7d68', cloth2: '#f1e6cf', roof: 1, wood: WOOD_D },
  { cloth: '#33538a', cloth2: '#f3c65a', roof: 2, wood: WOOD_L }, { cloth: '#c65a78', cloth2: '#f1e6cf', roof: 0, wood: WOOD_D },
  { cloth: '#dba14a', cloth2: '#8c3b2a', roof: 1, wood: WOOD }, { cloth: '#6d5a96', cloth2: '#f1e6cf', roof: 2, wood: WOOD_L },
];
/** Local places on a small stall, facing +Z. */
export const STALL = { w: 1.98, sign: [0, 2.98, 0.98] as V3, screen: [0, 1.52, -0.28] as V3, screenW: 1.5, screenH: 1.16, sale: [0.7, 1.02, 0.74] as V3 };

export function smallStall(g: Geo, look: StallLook, seed: number): void {
  const W = STALL.w, r = rng(seed * 7 + 1);
  // deck, counter, back
  g.box(W + 0.2, 0.09, 1.7, { color: look.wood, kind: 'wood', bevel: 0.02 });
  planks(g, W, 0.86, 7, 0.09, look.wood).move(0, 0.09, 0.66);
  g.box(W + 0.16, 0.075, 0.56, { color: WOOD_L, kind: 'wood', bevel: 0.02, line: 'normal' }).move(0, 0.95, 0.62);
  planks(g, W, 2.05, 6, 0.07, WOOD_D).move(0, 0.09, -0.62);
  // posts
  for (const s of [-1, 1]) { g.box(0.12, 2.42, 0.12, { color: look.wood, kind: 'wood', bevel: 0.015 }).move(s * (W / 2 - 0.02), 0.09, 0.78); g.box(0.11, 2.2, 0.11, { color: look.wood, kind: 'wood', bevel: 0.015 }).move(s * (W / 2 - 0.02), 0.09, -0.62); }
  // roof
  const zf = 1.02, zb = -0.86, yf = 2.42, yb = 2.28;
  if (look.roof === 0) { // lean-to
    g.beam([-W / 2 - 0.2, yf + 0.02, zf], [W / 2 + 0.2, yf + 0.02, zf], 0.09, 0.09, { color: look.wood, kind: 'wood' });
    g.sheet(8, 4, (u, v) => [(u - 0.5) * (W + 0.44), lerp(yb + 0.42, yf + 0.06, v), lerp(zb, zf, v)], { color: look.cloth, kind: 'cloth', double: true });
    snowSlab(g, W + 0.5, 1.98, 0.24, { seed, sag: 0.16 }).rotX(0.16).move(0, 2.58, 0.06);
  } else if (look.roof === 1) { // round
    const R = (u: number, k: number): V3 => { const a = (u - 0.5) * 2.0; return [Math.sin(a) * (W / 2 + 0.24) * 1.12, 2.14 + Math.cos(a) * 0.62 + k, 0]; };
    g.sheet(12, 2, (u, v) => { const p = R(u, 0); return [p[0], p[1], lerp(zf, zb, v)]; }, { color: look.cloth, kind: 'cloth', double: true });
    g.sheet(14, 5, (u, v) => { const p = R(lerp(0.04, 0.96, u), 0.05 + 0.20 * Math.sin(Math.min(1, Math.min(u, 1 - u) * 5) * 1.57) * Math.sin(Math.min(1, Math.min(v, 1 - v) * 6 + 0.12) * 1.57) + noise2(u * 5 + seed, v * 3, 2) * 0.03); return [p[0] * 1.02, p[1], lerp(zf + 0.08, zb - 0.04, v)]; }, { color: SNOW, kind: 'snow', double: true });
  } else { // gable
    for (const s of [-1, 1]) { g.sheet(3, 3, (u, v) => [s * lerp(0, W / 2 + 0.3, u), lerp(2.98, 2.26, u), s > 0 ? lerp(zf, zb, v) : lerp(zb, zf, v)], { color: look.cloth, kind: 'cloth', double: true }); snowSlab(g, 1.62, 1.98, 0.2, { seed: seed + s, sag: 0.13 }).rotZ(-s * 0.46).move(s * 0.72, 2.66, 0.06); }
    g.plate([[-W / 2 - 0.12, 2.3], [W / 2 + 0.12, 2.3], [0, 2.94]], 0.05, { color: look.wood, kind: 'wood' }).move(0, 0, 0.8);
  }
  valance(g, W + 0.34, 0.34, look.cloth, look.cloth2, 8).move(0, yf + 0.02, zf + 0.03);
  // the rail for the sign
  for (const s of [-1, 1]) { g.rod([s * 0.8, 2.4, 0.95], [s * 0.8, 3.24, 0.95], 0.028, { color: IRON, kind: 'metal' }); }
  g.rod([-1.06, 3.24, 0.95], [1.06, 3.24, 0.95], 0.034, { color: IRON, kind: 'metal' });
  // goods on the counter: boxes, jars, a folded cloth
  for (let i = 0; i < 4; i++) { const x = -0.76 + i * 0.4 + r.range(-0.05, 0.05), k = r.int(0, 2); if (i === 3) break; if (k === 0) g.box(r.range(0.2, 0.3), r.range(0.1, 0.2), 0.2, { bevel: 0.015, color: r.pick([look.cloth2, WOOD_L, look.cloth]), kind: 'wood', line: 'thin' }).rotY(r.range(-0.3, 0.3)).move(x, 1.025, 0.6); else if (k === 1) { g.cyl(0.07, 0.075, 0.17, { sides: 9, color: r.pick(['#dfe6ea', look.cloth, '#e2b765']), line: 'thin' }).move(x, 1.025, 0.58); g.cyl(0.05, 0.05, 0.035, { sides: 8, color: WOOD_D, line: 'thin' }).move(x, 1.195, 0.58); } else g.sphere(0.1, { seg: 9, color: r.pick(['#cf4c28', '#e67c35', '#4f9d7e']), line: 'thin' }).move(x, 1.115, 0.58); }
}

// ───────────────────────────────────────────────────────────── the six stalls on the terrace

/** World place of a point on stall i. */
export function onStall(i: number, p: V3): V3 {
  const [x, z] = P.stalls[i], a = stallYaw(i), c = Math.cos(a), s = Math.sin(a);
  return [x + p[0] * c + p[2] * s, stallY(i) + p[1], z - p[0] * s + p[2] * c];
}
export const stallYaw = (i: number): number => -P.stalls[i][0] * 0.03;
export const stallY = (_i: number): number => P.terrace;
export async function stalls(ctx: SceneCtx, n: number): Promise<void> {
  const g = ctx.geo(21);
  for (let i = 0; i < n; i++) { g.paint({ word: C.stall0 + i }); g.group(() => smallStall(g, STALL_LOOKS[i], i + 1)).rotY(stallYaw(i)).move(P.stalls[i][0], stallY(i), P.stalls[i][1]); await ctx.breathe(); }
  ctx.add(g);
}

// ───────────────────────────────────────────────────────────── Moka

/** Local places on Moka's stall, facing +Z. Shelf: three rows (coffee, cocoa, soup), three columns (large, medium, small). */
export const MOKA = {
  w: 5.6, shelfX: [-1.5, -0.72, 0.0], shelfY: [1.80, 1.39, 0.98], shelfZ: -0.62, marksY: 2.34, up: 0.5, banner: [0, 3.0, 1.86] as V3, counterY: 1.02, counterZ: 0.62,
  cake: [1.02, 1.02, 0.55] as V3, toast: [1.62, 1.02, 0.55] as V3, ice: [2.28, 1.02, 0.5] as V3, stand: [-0.4, 0, 1.75] as V3, board: [4.35, 0, 0.35] as V3, boardYaw: -0.12, tray: [-0.55, 1.045, 0.72] as V3, keeper: [1.05, 0, -0.1] as V3,
};
export function toWorld(at: V3, yaw: number, p: V3): V3 { const c = Math.cos(yaw), s = Math.sin(yaw); return [at[0] + p[0] * c + p[2] * s, at[1] + p[1], at[2] - p[0] * s + p[2] * c]; }
export const onMoka = (p: V3): V3 => toWorld(P.moka, P.mokaYaw, p);

/** `into`: both big stalls are one mesh. */
export function moka(ctx: SceneCtx, into?: Geo): void {
  const g = ctx.geo(31), W = MOKA.w, up = MOKA.up;
  g.paint({ word: C.stand });
  g.group(() => {
    g.box(W + 0.3, 0.1, 2.5, { color: WOOD_D, kind: 'wood', bevel: 0.03 });
    planks(g, W, 0.86, 13, 0.1, WOOD).move(0, 0.1, 0.84);
    g.box(W + 0.24, 0.09, 0.74, { color: WOOD_L, kind: 'wood', bevel: 0.025 }).move(0, 0.95, 0.72);
    planks(g, W, 2.9 + up, 12, 0.08, WOOD_D).shade(0.45, 0.8).move(0, 0.1, -0.92);
    for (const s of [-1, 1]) { for (const z of [0.95, -0.9]) g.box(0.17, 3.05 + up, 0.17, { color: WOOD, kind: 'wood', bevel: 0.02, line: 'bold' }).move(s * (W / 2 - 0.02), 0.08, z); g.beam([s * (W / 2), 2.95 + up, -1.15], [s * (W / 2), 2.95 + up, 1.35], 0.12, 0.16, { color: WOOD, kind: 'wood' }); }
    g.beam([-W / 2 - 0.35, 3.05 + up, 1.02], [W / 2 + 0.35, 3.05 + up, 1.02], 0.14, 0.18, { color: WOOD, kind: 'wood' });
    // shelf: three boards, two uprights
    const [x0, , x2] = MOKA.shelfX;
    for (const y of MOKA.shelfY) g.box(x2 - x0 + 0.84, 0.05, 0.36, { color: WOOD_L, kind: 'wood', bevel: 0.012 }).move((x0 + x2) / 2, y - 0.05, MOKA.shelfZ);
    for (const x of [x0 - 0.42, (x0 + MOKA.shelfX[1]) / 2, (MOKA.shelfX[1] + x2) / 2, x2 + 0.42]) g.box(0.05, 1.24, 0.34, { color: WOOD, kind: 'wood', bevel: 0.01 }).move(x, 0.92, MOKA.shelfZ);
    // the size plates above the columns: dark stone, gold leaf goes on it
    for (const x of MOKA.shelfX) g.box(0.44, 0.42, 0.06, { color: INK.slate, kind: 'stone', bevel: 0.02, line: 'bold' }).move(x, MOKA.marksY - 0.21, MOKA.shelfZ + 0.12);
    // coffee machine: a brass onion on a box
    g.box(0.62, 0.36, 0.44, { color: IRON, kind: 'metal', bevel: 0.04 }).move(-2.32, 1.04, 0.5);
    g.lathe([[0.2, 0], [0.27, 0.1], [0.26, 0.28], [0.17, 0.42], [0.1, 0.48], [0.13, 0.54], [0.05, 0.62], [0, 0.72]], { sides: 14, color: '#d59a44', kind: 'metal', line: 'bold' }).move(-2.32, 1.4, 0.5);
    g.tube(curve([[-2.06, 1.56, 0.52], [-1.9, 1.62, 0.56], [-1.86, 1.46, 0.6], [-1.86, 1.34, 0.6]], 8), 0.03, { sides: 6, color: '#d59a44', kind: 'metal' });
    g.box(0.5, 0.05, 0.36, { color: '#e9e2d2', bevel: 0.015 }).move(1.02, 1.04, 0.55); // cake board
    // bread basket and ice box
    g.box(0.52, 0.09, 0.36, { color: WOOD_L, kind: 'straw', bevel: 0.03 }).move(1.62, 1.04, 0.55);
    g.box(0.6, 0.44, 0.46, { color: '#c9dbe6', bevel: 0.05, line: 'normal' }).move(2.3, 1.04, 0.5); g.box(0.64, 0.07, 0.5, { color: '#f4f6f4', bevel: 0.03 }).move(2.3, 1.48, 0.5);
    // roof: broad, sagging, a metre of snow
    g.group(() => {
    for (const s of [-1, 1]) g.sheet(10, 3, (u, v) => { const z = lerp(0, s * 1.75, v); return [(s > 0 ? u - 0.5 : 0.5 - u) * (W + 0.9), lerp(3.86, 3.02, v ** 1.15) - Math.sin(u * Math.PI) * 0.08, z]; }, { color: '#4d6f86', kind: 'roof', double: true });
    for (const s of [-1, 1]) g.plate([[-1.6, 3.02], [1.6, 3.02], [0, 3.84]], 0.06, { color: WOOD, kind: 'wood' }).rotY(Math.PI / 2).move(s * (W / 2 + 0.18), 0, 0);
    g.sheet(26, 14, (u, v) => {
      const x = (u - 0.5) * (W + 1.15), t = (v - 0.5) * 2, q = Math.abs(t), e = Math.min(1, Math.min(u, 1 - u) * 14) * Math.min(1, (1 - q) * 9), th = 0.36 * Math.sin(Math.min(1, e + 0.15) * 1.57);
      return [x, lerp(3.88, 3.02, q ** 1.15) - Math.sin(u * Math.PI) * 0.08 + th + noise2(x * 1.1, t * 2.4, 4) * 0.06 - (q > 0.95 ? 0.22 + 0.10 * noise2(x * 2.2, 3, 8) : 0), t * 1.95];
    }, { color: SNOW, kind: 'snow' }).flip();
    g.box(0.36, 0.7, 0.36, { color: '#9c5a44', kind: 'stone', bevel: 0.03 }).move(1.9, 3.7, -0.5); snowCap(g, 0.24, 0.16).move(1.9, 4.4, -0.5);
    }).move(0, up, 0);
    // the banner: gold and cream on dark stone, and a short row of scallops above it
    { const [bx, by, bz] = MOKA.banner; g.box(W + 0.3, 0.44, 0.06, { color: INK.slate, kind: 'stone', bevel: 0.02, line: 'bold' }).move(bx, by - 0.22, bz - 0.05); for (const s of [-1, 1]) g.rod([s * (W / 2 - 0.3), by + 0.2, bz - 0.05], [s * (W / 2 - 0.3), 3.05 + up, bz - 0.35], 0.018, { color: IRON, kind: 'metal' }); }
  }).rotY(P.mokaYaw).at(P.moka);
  if (into) into.merge(g); else ctx.add(g);
}

/** The order board: four rows. Frame of old wood, dark slate inside. Rows are written by a3s4.orders.ts. */
export const BOARD = { w: 3.4, h: 1.74, rowY: [1.93, 1.51, 1.09, 0.67], at: [-6.15, 0, -2.75] as V3, yaw: 0.16 };
export const onBoard = (p: V3): V3 => toWorld(BOARD.at, BOARD.yaw, p);
export function board(g: Geo): void {
  g.group(() => {
    for (const s of [-1, 1]) { g.box(0.14, 2.2, 0.14, { color: WOOD_D, kind: 'wood', bevel: 0.02 }).move(s * (BOARD.w / 2 + 0.1), 0, 0); }
    g.box(BOARD.w + 0.12, BOARD.h, 0.1, { color: INK.slate, kind: 'stone', bevel: 0.02, line: 'bold' }).move(0, 0.42, 0);
    for (const y of [0.36, 2.12]) g.box(BOARD.w + 0.36, 0.11, 0.18, { color: WOOD, kind: 'wood', bevel: 0.025 }).move(0, y, 0.01);
    for (const y of [1.72, 1.3, 0.88]) g.box(BOARD.w - 0.1, 0.02, 0.02, { color: '#8d9298', line: 'thin' }).move(0, y - 0.01, 0.055);
    snowSlab(g, BOARD.w + 0.6, 0.42, 0.16, { seed: 9 }).move(0, 2.22, 0);
  }).rotY(BOARD.yaw).at(BOARD.at);
}

// ───────────────────────────────────────────────────────────── the word-seller

export const WORDSTALL = { w: 3.7, up: 0.45, frame: [-0.35, 2.32, 0.86] as V3, half: 0.62, tray: [-0.35, 1.05, 0.74] as V3, trayX: [-0.96, -0.55, -0.14, 0.27], slips: [0, 2.0, -0.5] as V3, keeper: [0.95, 0, -0.05] as V3, crate: [2.25, 0, 0.85] as V3 };
export const onWords = (p: V3): V3 => toWorld(P.words, P.wordsYaw, p);
export function wordStall(ctx: SceneCtx, into?: Geo): void {
  const g = ctx.geo(41), W = WORDSTALL.w;
  g.paint({ word: C.words });
  g.group(() => {
    g.box(W + 0.24, 0.1, 2.2, { color: WOOD_D, kind: 'wood', bevel: 0.03 });
    planks(g, W, 0.84, 9, 0.1, '#7a4a3c').move(0, 0.1, 0.8);
    g.box(W + 0.2, 0.08, 0.7, { color: WOOD_L, kind: 'wood', bevel: 0.02 }).move(0, 0.94, 0.68);
    planks(g, W, 2.5 + WORDSTALL.up, 8, 0.08, '#6a3f36').shade(0.4, 0.75).move(0, 0.1, -0.88);
    for (const s of [-1, 1]) for (const z of [0.86, -0.86]) g.box(0.14, 2.86 + WORDSTALL.up, 0.14, { color: '#7a4a3c', kind: 'wood', bevel: 0.02 }).move(s * (W / 2), 0.1, z);
    g.beam([-W / 2 - 0.3, 2.86 + WORDSTALL.up, 0.9], [W / 2 + 0.3, 2.86 + WORDSTALL.up, 0.9], 0.13, 0.15, { color: '#7a4a3c', kind: 'wood' });
    // the stone frame over the counter: two halves
    const [fx, fy, fz] = WORDSTALL.frame, h = WORDSTALL.half;
    g.box(h * 2 + 0.34, h * 1.16 + 0.32, 0.14, { color: Q.stoneDeep, kind: 'stone', bevel: 0.04, line: 'bold' }).move(fx, fy - (h * 1.16 + 0.32) / 2, fz);
    for (const s of [-1, 1]) g.box(h - 0.02, h * 1.16, 0.05, { color: INK.slate, kind: 'stone', bevel: 0.015 }).move(fx + s * (h / 2 + 0.012), fy - h * 0.58, fz + 0.065);
    // a tray with four stones
    g.box(1.86, 0.05, 0.52, { color: WOOD_D, kind: 'wood', bevel: 0.015 }).move(WORDSTALL.tray[0], 1.02, WORDSTALL.tray[2]);
    // brush pot, half a mandarin
    g.cyl(0.07, 0.08, 0.16, { sides: 9, color: '#8fb0d2' }).move(1.45, 1.02, 0.72); g.rod([1.45, 1.1, 0.72], [1.52, 1.42, 0.7], 0.012, { color: WOOD_D }); g.sphere(0.085, { seg: 10, color: '#f08a2c' }).scale(1, 0.6, 1).move(1.18, 1.05, 0.8);
    // roof: one long lean of old paper-lacquer cloth and snow
    g.group(() => {
      g.sheet(8, 4, (u, v) => [(u - 0.5) * (W + 0.66), lerp(3.42, 2.96, v) - Math.sin(u * Math.PI) * 0.05, lerp(-1.2, 1.42, v)], { color: '#6d4a7a', kind: 'cloth', double: true });
      snowSlab(g, W + 0.72, 2.7, 0.32, { seed: 12, sag: 0.24 }).rotX(0.175).move(0, 3.24, 0.08);
      valance(g, W + 0.54, 0.26, '#6d4a7a', '#f1e6cf', 14).move(0, 2.94, 1.42);
    }).move(0, WORDSTALL.up, 0);
  }).rotY(P.wordsYaw).at(P.words);
  // crate of mandarins in front
  g.group(() => {
    const r = rng(8);
    for (const [y, w] of [[0, 0.8], [0.2, 0.8]] as const) { for (const s of [-1, 1]) { g.box(w, 0.15, 0.04, { color: WOOD_L, kind: 'wood', bevel: 0.01 }).move(0, y, s * 0.27); g.box(0.04, 0.15, 0.54, { color: WOOD_L, kind: 'wood', bevel: 0.01 }).move(s * 0.39, y, 0); } }
    for (let i = 0; i < 22; i++) { const a = i % 6, b = Math.floor(i / 6); g.sphere(0.075, { seg: 8, color: r.pick(['#f08a2c', '#e87a24', '#f39c3a']), line: 'thin' }).scale(1, 0.88, 1).move(-0.31 + a * 0.125 + (b % 2) * 0.05, 0.36 + (b > 2 ? 0.07 : 0) + r() * 0.03, -0.19 + (b % 4) * 0.125); }
  }).rotY(P.wordsYaw + 0.3).at(onWords(WORDSTALL.crate));
  if (into) into.merge(g); else ctx.add(g);
}

// ───────────────────────────────────────────────────────────── tables, switch, hut, fire

/** Height of the four table tops. */
export const TABLE_Y = { A: 0.62, B: 0.5, C: 0.6, D: 0.62 } as const;
export function square(ctx: SceneCtx): void {
  const g = ctx.geo(51);
  const barrel = (at: V3, r: number, h: number, word: number, color: string): void => {
    g.group(() => {
      g.lathe([[r * 0.62, 0], [r * 0.74, h * 0.3], [r * 0.76, h * 0.55], [r * 0.66, h - 0.06]], { sides: 14, color: WOOD, kind: 'wood', word });
      for (const y of [h * 0.2, h * 0.74]) g.tube(circle(r * 0.735, 14).map((p) => [p[0], y, p[1]] as V3), 0.022, { closed: true, sides: 5, color: IRON, kind: 'metal', word, line: 'thin' });
      g.lathe([[0, h - 0.06], [r, h - 0.06], [r + 0.015, h - 0.03], [r, h], [0, h]], { sides: 20, color, kind: 'wood', word });
    }).at([at[0], land(at[0], at[2]), at[2]]);
  };
  const stool = (x: number, z: number, h: number, r: number, word: number): void => { g.group(() => { g.cyl(r, r * 0.92, 0.07, { sides: 10, color: WOOD_L, kind: 'wood', word, bevel: 0.015 }).move(0, h - 0.07, 0); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; g.rod([Math.cos(a) * r * 0.9, 0, Math.sin(a) * r * 0.9], [Math.cos(a) * r * 0.55, h - 0.05, Math.sin(a) * r * 0.55], 0.024, { color: WOOD_D, kind: 'wood', word }); } }, { line: 'thin' }).move(x, land(x, z), z); };
  barrel(P.A, 0.62, TABLE_Y.A, C.tabA, '#f1e6cf'); stool(P.A[0] - 0.95, P.A[2] - 0.15, 0.36, 0.23, C.tabA); stool(P.A[0] + 0.95, P.A[2] - 0.15, 0.36, 0.23, C.tabA);
  barrel(P.B, 0.72, TABLE_Y.B, C.tabB, '#f3c65a'); for (const [x, z] of [[-0.98, -0.2], [0.02, -0.98], [0.98, -0.16]] as const) stool(P.B[0] + x, P.B[2] + z, 0.24, 0.16, C.tabB);
  barrel(P.C, 0.66, TABLE_Y.C, C.tabC, '#e9e2d2'); stool(P.C[0], P.C[2] - 1.15, 0.2, 0.17, C.tabC);
  barrel(P.D, 0.5, TABLE_Y.D, C.tabD, '#c9dbe6');
  // a candle in a glass on each table is drawn by the lamp mesh

  // the switch: a red box on a post with one fat button, cables running to the tree
  g.group(() => {
    const word = C.switch;
    g.box(0.16, 0.8, 0.16, { color: IRON, kind: 'metal', word, bevel: 0.02 });
    g.box(1.0, 0.62, 0.42, { color: Q.vermilionDeep, kind: 'wood', word, bevel: 0.05, line: 'use' }).move(0, 0.72, 0);
    g.box(1.76, 0.58, 0.2, { color: WOOD_D, kind: 'wood', word, bevel: 0.03, line: 'bold' }).move(0, 1.44, -0.05);
    snowSlab(g, 1.94, 0.44, 0.17, { seed: 3 }).paint({ word }).move(0, 2.02, -0.05);
    g.lathe([[0.24, 0], [0.25, 0.05], [0.2, 0.06]], { sides: 18, color: '#d59a44', kind: 'metal', word }).rotX(Math.PI / 2).move(0, 1.02, 0.2);
  }).at(P.switch);
  g.tube(curve([[0.35, 0.5, 0.2], [0.7, 0.04, 0.1], [0.9, 0.05, -1.0], [0.4, 0.05, -1.9], [0.2, 0.34, -2.7]], 14), 0.035, { sides: 5, color: IRON, kind: 'metal', word: C.switch });

  // ring around the tree, fence, and the old plate
  g.group(() => {
    const word = C.tree, R = P.ring;
    g.lathe([[R - 0.24, 0], [R, 0], [R + 0.02, 0.26], [R - 0.22, 0.3]], { sides: 26, color: Q.stoneDeep, kind: 'stone', word });
    g.lathe([[R - 0.32, 0.26], [R + 0.06, 0.27], [R + 0.05, 0.36], [R - 0.16, 0.42], [R - 0.36, 0.36]], { sides: 26, color: SNOW, kind: 'snow', word: C.ground });
    g.lathe([[0, 0.34], [R * 0.6, 0.30], [R - 0.2, 0.28]], { sides: 20, color: SNOW, kind: 'snow', word: C.ground });
  }).at(P.tree);

  // toilet hut: heart-shaped hole in the door
  g.group(() => {
    const word = C.hut;
    g.paint({ word });
    g.box(1.36, 0.1, 1.3, { color: WOOD_D, kind: 'wood' });
    for (const s of [-1, 1]) planks(g, 1.2, 2.15, 5, 0.06, WOOD).rotY(Math.PI / 2).move(s * 0.62, 0.1, 0);
    planks(g, 1.24, 2.15, 5, 0.06, WOOD).move(0, 0.1, -0.58);
    const heart: V2[] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); heart.push([x * 0.0088, 1.5 + y * 0.0088]); }
    g.plate([[-0.5, 0], [0.5, 0], [0.5, 1.94], [-0.5, 1.94]], 0.05, { color: WOOD_L, kind: 'wood', holes: [heart], line: 'normal' }).move(0, 0.12, 0.6);
    for (const s of [-1, 1]) g.box(0.13, 2.15, 0.13, { color: WOOD_D, kind: 'wood' }).move(s * 0.58, 0.1, 0.6);
    g.box(1.3, 0.16, 0.13, { color: WOOD_D, kind: 'wood' }).move(0, 2.1, 0.6);
    g.box(1.5, 0.07, 1.6, { color: WOOD_D, kind: 'wood' }).rotX(0.12).move(0, 2.36, 0.04);
    snowSlab(g, 1.72, 1.8, 0.3, { seed: 6 }).rotX(0.12).move(0, 2.44, 0.05);
    g.box(0.1, 0.1, 0.06, { color: IRON, kind: 'metal' }).move(0.36, 1.05, 0.66);
    g.paint({ word: 0 });
  }).rotY(P.hutYaw).at([P.hut[0], land(P.hut[0], P.hut[2]), P.hut[2]]);

  // brazier: an iron basket on three legs. The flame is a separate thing
  g.group(() => {
    const word = C.words;
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.3; g.rod([Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36], [Math.cos(a) * 0.2, 0.55, Math.sin(a) * 0.2], 0.03, { color: IRON, kind: 'metal', word }); }
    g.lathe([[0.16, 0.46], [0.3, 0.52], [0.4, 0.8], [0.43, 0.82], [0.41, 0.85], [0.3, 0.62], [0, 0.58]], { sides: 14, color: IRON, kind: 'metal', word, line: 'normal' });
    for (let i = 0; i < 6; i++) { const a = i * 1.1; g.rod([Math.cos(a) * 0.22, 0.62, Math.sin(a) * 0.22], [Math.cos(a + 2.4) * 0.16, 0.82, Math.sin(a + 2.4) * 0.16], 0.04, { color: Q.barkDeep, kind: 'wood', word }); }
  }).at([P.fire[0], land(P.fire[0], P.fire[2]), P.fire[2]]);
  board(g.paint({ word: C.stand }));
  ctx.add(g);
}

// ───────────────────────────────────────────────────────────── the arch and the yard in front of it

export const GATE = { half: 2.45, signY: 4.74, lamp: 0.92, gap: 1.02, openH: 3.9 };
/** A point given in the arch's own directions (r, y, d) in the world. */
export const onArch = (r: number, y: number, d: number): V3 => byArch(r, d, y);
export function arch(ctx: SceneCtx, into?: Geo): void {
  const g = ctx.geo(61), H = GATE.half;
  g.paint({ word: C.arch });
  g.group(() => {
    for (const s of [-1, 1]) {
      g.box(0.62, 0.42, 0.62, { color: Q.stoneDeep, kind: 'stone', bevel: 0.05 }).move(s * (H + 0.22), 0, 0); snowSlab(g, 0.72, 0.72, 0.12, { seed: s + 3, sag: 0.03 }).move(s * (H + 0.22), 0.4, 0);
      g.box(0.36, 5.2, 0.36, { color: Q.vermilionDeep, kind: 'wood', bevel: 0.03, line: 'bold' }).move(s * (H + 0.22), 0.4, 0);
      g.beam([s * (H + 0.05), 3.4, 0], [s * (H - 0.9), 4.2, 0], 0.13, 0.13, { color: Q.vermilionDeep, kind: 'wood' });
      snowCap(g, 0.3, 0.26).move(s * (H + 0.22), 5.6, 0);
      // a wreath on each post
      g.tube(circle(0.34, 14).map((p) => [p[0], p[1], 0] as V3), 0.085, { closed: true, sides: 6, color: '#2f6b52', kind: 'foliage' }).jitter(0.03).move(s * (H + 0.22), 2.72, 0.26);
      for (let i = 0; i < 6; i++) { const a = i * 1.05; g.sphere(0.04, { seg: 6, color: Q.vermilion }).move(s * (H + 0.22) + Math.cos(a) * 0.34, 2.72 + Math.sin(a) * 0.34, 0.35); }
      g.plate([[-0.16, 0.12], [0, 0], [0.16, 0.12], [0.2, -0.3], [0.06, -0.12], [-0.06, -0.12], [-0.2, -0.3]], 0.03, { color: '#c0468a', kind: 'cloth' }).move(s * (H + 0.22), 2.36, 0.33);
    }
    // the beam over the way in, thick snow on it; the letters hang on a wire below
    const top = (x: number) => 5.62 + 0.34 * Math.cos((x / (H + 0.6)) * 1.5);
    g.sheet(24, 4, (u, v) => { const x = (u - 0.5) * 2 * (H + 0.62), a = v * TAU; return [x, top(x) + Math.sin(a) * 0.13, Math.cos(a) * 0.15]; }, { color: Q.vermilionDeep, kind: 'wood', closedU: false, line: 'bold' }).flip();
    g.sheet(24, 5, (u, v) => { const x = (u - 0.5) * 2 * (H + 0.7), a = v * Math.PI, e = Math.min(1, Math.min(u, 1 - u) * 16); return [x, top(x) + 0.06 + Math.sin(a) * 0.27 * e + noise2(x * 1.4, v * 2, 6) * 0.05, Math.cos(a) * 0.24]; }, { color: SNOW, kind: 'snow', double: true });
    g.rod([-H - 0.1, 5.42, 0.12], [H + 0.1, 5.42, 0.12], 0.022, { color: IRON, kind: 'metal' }); for (let i = 0; i < 5; i++) g.rod([(i - 2) * 1.02, 5.42, 0.12], [(i - 2) * 1.02, 5.24, 0.12], 0.014, { color: IRON, kind: 'metal' });
    g.box(H * 2 + 0.4, 0.13, 0.2, { color: Q.vermilionDeep, kind: 'wood', bevel: 0.02 }).move(0, 4.12, 0);
    // the box the paper screens roll into
    g.cyl(0.17, 0.17, H * 2 + 0.1, { sides: 10, color: WOOD_L, kind: 'wood' }).rotZ(Math.PI / 2).move(H + 0.05, 3.94, 0.02);
    // low wall left and right, so that one sees where the market begins
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (H + 1.0 + i * 0.95); g.box(0.1, 1.0, 0.1, { color: WOOD_D, kind: 'wood' }).move(x, 0, -0.1); g.box(0.98, 0.1, 0.07, { color: WOOD, kind: 'wood' }).move(x, 0.72, -0.1); g.box(0.98, 0.1, 0.07, { color: WOOD, kind: 'wood' }).move(x, 0.36, -0.1); snowCap(g, 0.1, 0.1).move(x, 1.0, -0.1); }
  }).rotY(ARCH_YAW).at(ARCH);
  if (into) into.merge(g); else ctx.add(g);

}

// ───────────────────────────────────────────────────────────── behind: balustrade, town, mountains, stairs

export async function far(ctx: SceneCtx): Promise<{ peaks: Mesh }> {
  const g = ctx.geo(71);
  g.paint({ word: C.town });
  // balustrade
  g.group(() => {
    for (let x = -17; x <= 12.4; x += 1.47) { g.box(0.2, 0.92, 0.2, { color: Q.stoneDeep, kind: 'stone', bevel: 0.02, line: 'thin' }).move(x, P.terrace, -10.4); snowCap(g, 0.17, 0.12).move(x, P.terrace + 0.92, -10.4); }
    for (const y of [0.34, 0.68]) g.box(29.6, 0.12, 0.12, { color: Q.stoneDeep, kind: 'stone', line: 'thin' }).move(-2.3, P.terrace + y, -10.4);
    snowSlab(g, 29.6, 0.24, 0.09, { seed: 21, sag: 0.03, round: 0.05 }).move(-2.3, P.terrace + 0.79, -10.4);
  });
  // summit stairs, right behind: up into the dark
  g.paint({ word: C.stairs });
  g.group(() => {
    for (let i = 0; i < 15; i++) { const w = 2.7 - i * 0.03; g.box(w, 0.3, 0.6, { color: Q.stone, kind: 'stone', bevel: 0.03, line: 'thin' }).jitter(0.012, i).move(i * 0.16, i * 0.27 - 0.04, -i * 0.5); snowSlab(g, w * 0.98, 0.56, 0.09, { seed: 30 + i, sag: 0.02, round: 0.08 }).move(i * 0.16, i * 0.27 + 0.25, -i * 0.5); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const k = i * 2.8; g.box(0.16, 1.2, 0.16, { color: Q.vermilionDeep, kind: 'wood' }).move(s * 1.5 + k * 0.16, k * 0.27, -k * 0.5); snowCap(g, 0.14, 0.12).move(s * 1.5 + k * 0.16, k * 0.27 + 1.2, -k * 0.5); }
    // the rock the stairs climb
    g.ico(4.4, 3, { color: Q.slate, kind: 'rock', line: 'thin' }).noise(0.9, 0.5).scale(1.2, 1.15, 1).move(4.9, 0.4, -6.6);
    g.ico(3.0, 3, { color: Q.slate, kind: 'rock', line: 'thin' }).noise(0.7, 0.6, 3).scale(1, 1.0, 0.8).move(-3.0, -1.6, -4.4);
  }).rotY(-0.2).at(P.stairs);
  await ctx.breathe(); ctx.add(g, { shadow: true }); await ctx.breathe();

  // the town: roofs falling away into the valley
  const h = ctx.geo(72);
  h.paint({ word: C.town });
  h.box(3.2, 2.2, 2.6, { color: '#5a4a52', kind: 'wood', line: 'thin' });
  h.group(() => { for (const s of [-1, 1]) h.sheet(4, 3, (u, v) => { const z = (s > 0 ? v - 0.5 : 0.5 - v) * 3.3, e = u > 0.98 ? -0.12 : 0.12; return [s * u * 2.15, 3.65 - u * 1.62 + e, z]; }, { color: SNOW, kind: 'snow', line: 'thin' }); h.plate([[-1.7, 2.1], [1.7, 2.1], [0, 3.5]], 0.1, { color: '#5a4a52', kind: 'wood', line: 'thin' }).move(0, 0, 1.36); }, { oneId: true });
  h.box(0.42, 1.0, 0.42, { color: '#7c6a64', kind: 'stone', line: 'thin' }).move(0.8, 2.9, -0.5);
  const r = rng(77), list: { at: V3; yaw: number; scale: V3; bright: number }[] = [], pts: House[] = [];
  for (let row = 0; row < 7; row++) { const z = -14.5 - row * 5.2, n = 9 + row * 2; for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (38 + row * 11) + r.range(-1.2, 1.2), zz = z + r.range(-1.3, 1.3), s = r.range(0.8, 1.2) * (1 - row * 0.03); if (x > 11 && row < 3) continue; const yaw = r.range(-0.5, 0.5), side = r.chance(0.3), sy = s * r.range(0.8, 1.25); pts.push({ at: [x, slope(zz) - 0.5, zz], yaw, side, s, sy, row }); list.push({ at: [x, slope(zz) - 0.5, zz], yaw: yaw + (side ? 1.57 : 0), scale: [s, sy, s], bright: r.range(0.85, 1.1) }); } }
  ctx.instances(h, list, { shadow: false });
  TOWN.length = 0; TOWN.push(...pts);
  // the slope the town stands on
  const m = ctx.geo(73);
  m.paint({ word: C.town });
  m.terrain(120, 42, 30, 14, (x, z) => slope(z - 31) + fbm2(x * 0.08, z * 0.12, 3, 5) * 1.2 - smoothstep(-13, -21, z) * 3, { kind: 'snow', color: SNOW, line: 'thin' }).move(0, 0, -31);
  ctx.add(m, { shadow: false }); await ctx.breathe();
  // the summit: a set piece for the low pictures, where it can be seen
  const q = new Geo(74);
  q.paint({ word: C.ground }); // the mountain is night from the first picture on, like the sky: as white paper it was the brightest thing of the market
  const peak = (x: number, z: number, w: number, hh: number, seed: number): void => {
    q.cone(w, hh, { sides: 26, rings: 12, kind: 'rock', color: '#6f86ad', line: 'normal' }).noise(w * 0.09, 3.2 / w, seed).warp((p) => { p[1] *= 1 + 0.06 * Math.sin(p[0] * 0.4 + seed); }).tint((px, y) => (y > hh * (0.30 + 0.13 * noise2(px * 0.35, y * 0.25, seed)) ? '#f4f6f6' : undefined)).move(x, -14, z);
  };
  peak(30, -96, 34, 44, 3); peak(-46, -124, 34, 30, 7); peak(66, -120, 34, 34, 5);
  const mesh = new Mesh(q.bake(), MAT.world); ctx.mesh(mesh, 'world');
  return { peaks: mesh };
}
const slope = (z: number): number => -3.0 + (z + 14) * 0.095;
/** Where the houses of the town stand, for their windows. `side`: it shows us its long side. */
export interface House { at: V3; yaw: number; side: boolean; s: number; sy: number; row: number }
export const TOWN: House[] = [];
void clamp; void inPoly;
