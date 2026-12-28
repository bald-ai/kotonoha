/** 1-1: ground, river, cliff, falls, far mountain, plants. What the ground is made of; the things on it are in a1s1.props.ts. */
import { clamp, fbm2, inPoly, lerp, noise2, noise3, rng, smoothstep, TAU, type V2, type V3 } from '../kit/geo';
import { land, trail, type Pt } from '../kit/stage';
import { PALETTE } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { Nature, PAL, Water } from '../kit/nature';
import { clump } from '../kit/nature/trees';
import { waterMaterial } from '../kit/nature/water';
import type { Mesh } from 'three';
import { AT, FALLS, PEAKS, shoreL, shoreR, timber, WATER } from './a1s1.plan';

/** Where the left bank ends at the back: behind it there is only mist. */
export const backEdge = (x: number): number => -13.6 + 0.9 * noise2(x * 0.23, 2, 3) - 2.4 * smoothstep(-13, -22, x);

/** Height of the ground on both banks (the river bed is lower). */
export function ground(x: number, z: number): number {
  const mid = (shoreL(z) + shoreR(z)) / 2;
  if (x < mid) { const d = shoreL(z) - x; return fbm2(x * 0.16, z * 0.16, 2, 4) * 0.12 * smoothstep(0.2, 3, d) + smoothstep(-14.5, -21, x) * smoothstep(1, -9, z) * 1.5; }
  const d = x - shoreR(z);
  return 0.5 + smoothstep(0.5, 5, d) * 0.35 + fbm2(x * 0.2, z * 0.2, 2, 9) * 0.08 * smoothstep(0.2, 2.5, d);
}
/** The trodden way: left bank to the bridge, a thin one to look C, right bank to the steps. */
export const PATHS: readonly { pts: readonly V2[]; w: number }[] = [
  { pts: [[-24, 11], [-18.5, 10], [-14.6, 8.9], [-11.2, 7.3], [-8, 6.7], [-5, 6.0], [-3, 4.6], [-1.7, 3.2]], w: 1.5 },
  { pts: [[-8.4, 6.7], [-8.9, 4], [-8.4, 0.6], [-7.6, -3]], w: 0.62 },
  { pts: [[8.4, 3.0], [10, 3.3], [12.2, 2.6], [13.9, 1.2], [14.6, -0.2]], w: 1.4 },
];
export function onPath(x: number, z: number): number { // 0 beside, 1 in the middle
  let k = 0;
  for (const p of PATHS) for (let i = 1; i < p.pts.length; i++) {
    const a = p.pts[i - 1], b = p.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    k = Math.max(k, 1 - smoothstep(p.w * 0.34, p.w * 0.62, d + 0.18 * noise2(x * 1.3, z * 1.3, 5)));
  }
  return k;
}

/** The terrace with the gate. */
export const TERRACE: readonly Pt[] = [[12.9, -3.5, '!'], [15, -3.35], [17.6, -3.0], [21, -1.4], [29, -1.6], [29, -17], [12.4, -16], [12.0, -9]];
const TERR: V2[] = TERRACE.map((p) => [p[0], p[1]]);
export const HIGH = 2.0;
/** Height of whatever is on top at a place. */
export const floor = (x: number, z: number): number => (inPoly(TERR, x, z) ? HIGH : ground(x, z));

/** Returns the outline id of the left bank. */
export async function terrain(ctx: SceneCtx): Promise<number> {
  const g = ctx.geo(3), left: Pt[] = [], right: Pt[] = [];
  for (let z = 25; z > -13; z -= 2.3) left.push([shoreL(z) + 0.12 * noise2(z * 0.9, 1, 8), z]);
  for (let x = -5.6; x > -36; x -= 5) left.push([x, backEdge(x)]);
  left.push([-36, 25]);
  for (let z = -13.4; z < 25; z += 2.3) right.push([shoreR(z) + 0.12 * noise2(z * 0.8, 4, 8), z]);
  right.push([31, 25], [31, -20], [11, -20]);
  const river = (x: number, z: number): 'rock' | 'none' => (z > -13.2 && z < 24.6 && x > -12 && x < 14 ? 'rock' : 'none');
  const a = land(g, left, { y: 0, relief: 0, bump: ground, drop: 1.5, side: river, seed: 4, cell: 1.35 }); await ctx.breathe();
  trail(g, PATHS[0].pts, ground, { width: 1.5, id: a.id, seed: 3 });
  trail(g, PATHS[1].pts, ground, { width: 0.7, id: a.id, seed: 5 }); await ctx.breathe();
  ctx.add(g); await ctx.breathe();
  const h = ctx.geo(4), b = land(h, right, { y: 0, relief: 0, bump: ground, drop: 1.9, side: river, seed: 9, cell: 1.35 }); await ctx.breathe();      // the other bank by itself: often out of the picture
  land(h, TERRACE, { y: HIGH, relief: 0.04, drop: 1.6, side: 'wall', view: [0, 1], seed: 6 }); await ctx.breathe();
  trail(h, PATHS[2].pts, ground, { width: 1.5, id: b.id, seed: 7 });
  ctx.add(h);
  return a.id;
}

// ------------------------------------------------------------------ river and falls

export function river(ctx: SceneCtx, word: number): Mesh {
  const w = new Water(ctx, { word }), pts: V3[] = [];
  for (let i = 0; i <= 14; i++) { const z = lerp(-11.4, 25, i / 14); pts.push([(shoreL(z) + shoreR(z)) / 2, WATER, z]); }
  w.river(pts, (t) => { const z = lerp(-11.4, 25, t); return shoreR(z) - shoreL(z) + 0.5; }, { steps: 40, speed: 0.9 });
  return w.done()!;
}

const along = (p: readonly V2[], y: number): number => {
  for (let i = 1; i < p.length; i++) if (y >= p[i][1]) { const a = p[i - 1], b = p[i], t = clamp((a[1] - y) / (a[1] - b[1]), 0, 1); return lerp(a[0], b[0], t); }
  return p[p.length - 1][0];
};
const LINES = [FALLS.left, FALLS.middle, FALLS.right] as const;
export const fallX = (n: 0 | 1 | 2, y: number): number => along(LINES[n], y);
/** Half width of a fall at height y: the pressure of the brush in 川. */
export const fallW = (n: 0 | 1 | 2, y: number): number => (n === 0 ? lerp(0.26, 0.50, clamp(y / 4.7, 0, 1)) : n === 1 ? lerp(0.40, 0.47, clamp(y / 4.9, 0, 1)) : lerp(0.52, 0.48, clamp(y / 5.5, 0, 1)));
/** Lip of a fall. */
export const fallTop = (n: 0 | 1 | 2): V3 => [LINES[n][0][0], LINES[n][0][1], FALLS.z - 0.7];

/** Three falls, each with its own channel so that each can start to run by itself. Origin at the lip: scale.y 0..1 lets the water come down.
 *  The first rows of the sheet are the brook on the plateau behind the lip. */
export function falls(ctx: SceneCtx, ch: readonly number[]): Mesh[] {
  const BROOK = 3 / 14;
  return ([0, 1, 2] as const).map((n) => {
    const w = new Water(ctx, { word: ch[n] }), top = fallTop(n), foot = WATER - 0.05, lip = mesa(top[0], 0);
    w.falls([0, 0, 0], 1, 1, { speed: 1, seed: 2 + n * 3 });
    const geo = w.bake(), p = geo.getAttribute('position'), f = geo.getAttribute('aFlow'), N = geo.getAttribute('normal');
    for (let i = 0; i < p.count; i++) { // bend the plain fall into the stroke
      const t = -p.getY(i), u = f.getY(i);
      if (t < BROOK - 0.001) {
        const q = 1 - t / BROOK, v = 0.04 + 0.62 * q, m = mesa(top[0], v), hw = fallW(n, top[1]) * (1 - 0.25 * q) * (1 + 0.08 * Math.sin(q * 7 + n * 2 + u));
        p.setXYZ(i, m[0] + u * hw - top[0], lip[1] + 0.05 + (m[1] - lip[1]) - top[1], m[2] - top[2]); N.setXYZ(i, 0, 1, 0);
        f.setX(i, -4 * q); f.setW(i, hw);
      } else {
        const d = (t - BROOK) / (1 - BROOK), y = lerp(top[1] + 0.04, foot, d), hw = fallW(n, y) * (1 + 0.05 * Math.sin(d * 17 + n * 2 + u * 3));
        p.setXYZ(i, fallX(n, y) + u * hw - top[0], y - top[1], -0.05 + 0.46 * Math.pow(d, 0.62) - 0.12 * u * u);
        f.setX(i, d * (top[1] - foot)); f.setW(i, hw);
      }
    }
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const m = ctx.prop(geo, { shadow: false, material: ctx.own(waterMaterial(w.drops)) });
    m.position.set(top[0], top[1], top[2]);
    return m;
  });
}
/** White water at the foot of each fall, cut like a printmaker would: a heap of round puffs with one line around them. Origin at the foot. */
export function foam(ctx: SceneCtx, word: number): Mesh[] {
  return ([0, 1, 2] as const).map((n) => {
    const g = ctx.geo(90 + n), r = rng(17 + n * 5), hw = fallW(n, 0);
    g.group(() => {
      for (let i = 0; i < 9; i++) { const a = (i / 8) * 2 - 1, R = (0.30 - 0.10 * Math.abs(a)) * r.range(0.8, 1.2) * (0.7 + hw); g.ico(1, 2).scale(R, R * r.range(0.62, 0.9), R * 0.8).move(a * (hw + 0.42) + r.bell() * 0.08, R * 0.25, (1 - a * a) * 0.35 + r.bell() * 0.1); }
      for (let i = 0; i < 5; i++) { const a = r.range(-1.3, 1.3), R = r.range(0.07, 0.14); g.ico(1, 1).scale(R * 1.7, R * 0.5, R).move(a * (hw + 0.5), 0.02, r.range(0.6, 1.15)); }
    }, { oneId: true, kind: 'paper', color: '#ffffff', word, line: 'thin' });
    const m = ctx.prop(g, { shadow: false }); m.position.set(fallX(n, 0), WATER, FALLS.z - 0.32);
    return m;
  });
}

// ------------------------------------------------------------------ cliff

/** Top of the rock wall: it dips where the water comes over, and ends left of the river, so that nothing stands in front of the mountain from look A. */
const BROW: readonly V2[] = [[-5.1, 0], [-4.4, 1.7], [-3.7, 4.2], [-2.7, 5.6], [-1.2, 6.2], [0.1, 5.8], [1.0, 5.5], [2.05, 5.85], [3.1, 5.7], [4.4, 6.35], [5.6, 6.1], [6.6, 6.7], [7.9, 7.35], [9.3, 6.8], [10.5, 5.1], [12.2, 3.9], [14.5, 3.5], [18, 4.3], [22, 3.4], [27, 2.8]];
export const brow = (x: number): number => {
  if (x <= BROW[0][0]) return 0;
  let i = 1; while (i < BROW.length - 1 && x > BROW[i][0]) i++;
  const a = BROW[i - 1], b = BROW[i], k = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); let y = lerp(a[1], b[1], k * k * (3 - 2 * k)) + (0.10 * noise2(x * 1.3, 7, 5) + 0.22 * noise2(x * 0.5, 3, 5)) * smoothstep(-5.1, -3.8, x);
  for (let n = 0; n < 3; n++) { const [fx, fy] = LINES[n][0], hw = fallW(n as 0, fy), d = Math.abs(x - fx); if (d < hw + 0.6) y = lerp(y, fy - 0.02, smoothstep(hw + 0.6, hw + 0.12, d)); }      // a channel with a flat bed, as wide as the brook
  return Math.max(0, y);
};
/** The plateau behind the brow. v = 0 at the edge, 1 far back. */
function mesa(x: number, v: number): V3 {
  const y = brow(x), p = cliffAt(x, y);
  return [x, y + 0.22 * Math.sin(v * Math.PI * 0.5) + 0.12 * noise2(x * 0.8, v * 4) * v, lerp(p[2], lerp(-13.9, -21, smoothstep(-4, 1, x)), v * v)];
}
function cliffAt(x: number, y: number): V3 {
  const top = Math.max(0.2, brow(x)), v = clamp(y / top, 0, 1);
  const rib = Math.abs((((x * 0.58 + 0.45 * noise2(y * 0.45, x * 0.3, 4)) % 1) + 1) % 1 - 0.5) * 2;          // folded like paper
  const ledge = 0.35 * Math.abs((((y * 0.55 + 0.5 * noise2(x * 0.6, 1, 6)) % 1) + 1) % 1 - 0.5);
  let z = FALLS.z - 0.35 + 0.75 * (rib - 0.5) + 0.35 * noise3(x * 0.5, y * 0.5, 2, 3) + ledge + (1 - v) * 0.55 - Math.pow(v, 7) * 0.5, cut = 0;
  for (const n of [0, 1, 2] as const) { const w = fallW(n, y); cut = Math.max(cut, 1 - smoothstep(w * 0.92, w + 0.22, Math.abs(x - fallX(n, Math.max(y, LINES[n][2][1]))))); }
  z = lerp(z, FALLS.z - 0.95, cut);
  return [x, y, z];
}
export function cliff(n: Nature, word: number): void {
  const g = n.g, r = rng(41), id = g.newId(), X = (u: number) => lerp(-5.15, 27, Math.pow(u, 1.12)), low = WATER - 0.5;
  g.sheet(170, 15, (u, v) => { const x = X(u); return cliffAt(x, lerp(low, brow(x), v)); }, { kind: 'stone', color: '#7f8f92', word, id }).shade(0.5, 1)
    .tint((x, y) => { const t = y / Math.max(0.5, brow(x)); return t > 0.93 + 0.08 * noise2(x * 1.9, 6) ? PAL.moss[1] : t < 0.10 + 0.08 * noise2(x * 2.3, 3) ? PAL.moss[0] : undefined; });
  g.sheet(170, 6, (u, v) => mesa(X(u), v), { kind: 'ground', color: PAL.moss[1], word, id });      // as many columns as the wall, or the sky shows through the seam
  // brush: hemp-fibre strokes down the ribs
  for (let i = 0; i < 74; i++) {
    const x = X(r()), top = brow(x); if (top < 0.8 || [0, 1, 2].some((k) => Math.abs(x - fallX(k as 0, top * 0.6)) < 0.85)) continue;
    const y0 = top * r.range(0.35, 0.97), l = top * r.range(0.12, 0.38);
    n.ink.line([0, 0.33, 0.66, 1].map((k) => { const p = cliffAt(x + 0.1 * Math.sin(k * 4 + i), Math.max(-0.3, y0 - l * k)); return [p[0], p[1], p[2] + 0.06] as V3; }), r.range(0.045, 0.12), { dark: r.range(0.35, 0.75), dry: 0.6, taper0: 0.12, taper1: 0.75, word });
  }
  // the dark mouth of each notch
  for (const k of [0, 1, 2] as const) for (const s of [-1, 1]) n.ink.line([0.98, 0.8, 0.55, 0.3, 0.05].map((t) => { const y = lerp(0, LINES[k][0][1] + 0.2, t), p = cliffAt(fallX(k, Math.max(y, LINES[k][2][1])) + s * (fallW(k, y) + 0.13), y); return [p[0], p[1], p[2] + 0.12] as V3; }), 0.10, { dark: 0.8, dry: 0.4, taper0: 0.08, taper1: 0.6, word });
}

// ------------------------------------------------------------------ far away

export function distance(n: Nature, word: number): void {
  const B = PEAKS.base;
  n.yama([0, B, PEAKS.centre[2]], { seed: 3, word, snow: 0.55, peaks: [[PEAKS.left[0], PEAKS.left[1] - B], [PEAKS.centre[0], PEAKS.centre[1] - B], [PEAKS.right[0], PEAKS.right[1] - B]] });
  // Ranges in the haze. From look A they stay below the foot of the mountain.
  n.ridge([-34, -1.5, -120], { seed: 5, w: 110, h: 5.2, word, color: PAL.ridge[2], foot: '#dfe3d6' });
  n.ridge([46, -1.5, -112], { seed: 8, w: 100, h: 7.5, word, color: PAL.ridge[2], foot: '#dfe3d6' });
  n.ridge([-58, -3.4, -74], { seed: 21, w: 62, h: 15, word, color: PAL.ridge[1], foot: '#d6ded2', trees: 22 });       // closes the picture on the left; outside of look A
  n.ridge([-30, -4.6, -66], { seed: 11, w: 112, h: 6.4, word, color: PAL.ridge[0], foot: '#cfd8cc', trees: 26 });
  n.ridge([54, -3.0, -60], { seed: 14, w: 84, h: 9.0, word, color: PAL.ridge[0], foot: '#cfd8cc', trees: 22 });
  n.cloud([-31, 6.6, -186], { seed: 4, w: 26, word, bars: 2, h: 1.7 });
  n.cloud([17, 8.0, -184], { seed: 6, w: 30, word, bars: 3, h: 1.8 });
  n.cloud([-70, 26, -188], { seed: 9, w: 44, word, bars: 3, h: 2.6 });
  n.cloud([62, 33, -190], { seed: 12, w: 52, word, bars: 3, h: 2.8 });
  n.geese([22, 25, -150], { seed: 2, count: 9, spread: 2.6, size: 1.7 });
}

/** One cross-section of a rock: height, middle x, middle z, half width x, half width z. */
export type Ring5 = readonly [number, number, number, number, number];
/** A weathered rock through a few cross-sections: cut by planes, moss on its head, dry brush down its flanks. The top is flat enough to carry something. */
export function outcrop(n: Nature, rows: readonly Ring5[], o: { seed: number; word: number; moss?: number; color?: string; /** dry brush: how many strokes, their width in metres and length as a share of the height */ brush?: readonly [number, readonly [number, number], readonly [number, number]] }): void {
  const r = rng(o.seed), s = r() * 60, y0 = rows[0][0], y1 = rows[rows.length - 1][0], cuts: [number, number, number, number][] = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r() * 0.7, y = r.range(-0.22, 0.30), k = Math.sqrt(1 - y * y); cuts.push([Math.cos(a) * k, y, Math.sin(a) * k, r.range(0.80, 0.96)]); }
  const at = (t: number, k: number): number => { let i = 1; while (i < rows.length - 1 && rows[i][0] < lerp(y0, y1, t)) i++; const a = rows[i - 1], b = rows[i], q = clamp((lerp(y0, y1, t) - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[k], b[k], q * q * (3 - 2 * q)); };
  const shape = (p: [number, number, number]): void => {
    const h = Math.hypot(p[0], p[2]) || 1e-6, f = Math.pow(h, 0.26) / h * (1 + 0.13 * noise3(p[0] * 1.8 + s, p[1] * 2.4, p[2] * 1.8, 3)); p[0] *= f; p[2] *= f;       // barrel, not ball
    for (const [a, b, c, d] of cuts) { const e = p[0] * a + p[1] * b * 0.6 + p[2] * c - d; if (e > 0) { p[0] -= a * e * 0.95; p[2] -= c * e * 0.95; } }
    const t = clamp((p[1] + 1) / 2, 0, 1); p[0] = at(t, 1) + p[0] * at(t, 3); p[2] = at(t, 2) + p[2] * at(t, 4); p[1] = lerp(y0, y1, t);
  };
  const m = o.moss ?? 0.5;
  n.g.ico(1, 3, { kind: 'stone', color: o.color ?? PAL.rock[1], word: o.word, line: 'normal' }).warp(shape).smooth(26).tint((x, y, z) => { const k = (y - y0) / (y1 - y0) + noise3(x * 1.7, y * 1.6, z * 1.7, 9) * 0.22; return k > 1.12 - m * 0.42 ? PAL.moss[k > 1.2 - m * 0.4 ? 2 : 0] : y < WATER + 0.22 ? PAL.moss[1] : undefined; }).shade(0.5, 1);
  const [count, wide, long] = o.brush ?? [26, [0.03, 0.07], [0.10, 0.26]];
  for (let i = 0; i < count; i++) { const a = r.range(-2.7, 2.0), v = r.range(0.35, 0.94), l = r.range(long[0], long[1]); n.ink.line([0, 0.4, 0.7, 1].map((k) => { const y = (v - l * k) * 2 - 1, w = Math.sqrt(Math.max(0.04, 1 - y * y)), q: [number, number, number] = [Math.sin(a + k * 0.1) * w, y, Math.cos(a + k * 0.1) * w]; shape(q); return [q[0] + Math.sin(a) * 0.03, q[1], q[2] + 0.04] as V3; }), r.range(wide[0], wide[1]), { dark: r.range(0.35, 0.7), dry: 0.6, taper0: 0.12, taper1: 0.75, word: o.word }); }
}

/** White rocks that carry the dead wood, and the ledge he stands on. None of them may stand in front of a piece as seen from look C. */
export async function holders(ctx: SceneCtx, n: Nature, word: number): Promise<void> {
  const end = (n: number): V3 => { const t = timber(n); return t[t.length - 1]; }, l = timber(0)[0], r = end(0), e = end(3), f = end(2), base = { word, moss: 0.4 };
  outcrop(n, [[-1.5, l[0] + 0.3, l[2] - 1.9, 1.35, 1.75], [0.2, l[0] + 0.15, l[2] - 1.55, 1.05, 1.35], [1.6, l[0], l[2] - 1.25, 0.74, 0.92], [2.35, l[0], l[2] - 0.62, 0.52, 0.56], [l[1] - 0.13, l[0], l[2] - 0.22, 0.42, 0.42]], { ...base, seed: 3 }); await ctx.breathe();
  outcrop(n, [[-1.5, r[0] + 0.2, r[2] + 1.75, 1.25, 1.65], [0.4, r[0] + 0.1, r[2] + 1.35, 1.0, 1.25], [1.8, r[0], r[2] + 0.78, 0.72, 0.84], [r[1] - 0.13, r[0], r[2] + 0.18, 0.42, 0.42]], { ...base, seed: 7 }); await ctx.breathe();
  outcrop(n, [[-0.4, e[0] + 0.1, e[2] + 0.62, 0.78, 0.86], [0.7, e[0] + 0.05, e[2] + 0.46, 0.62, 0.64], [e[1] - 0.09, e[0], e[2] + 0.10, 0.36, 0.30]], { ...base, seed: 11 }); await ctx.breathe();              // the twig lies across a boulder on the bank
  outcrop(n, [[-1.5, f[0], f[2] - 0.7, 1.55, 1.25], [0.3, f[0], f[2] - 0.55, 1.12, 0.86], [1.4, f[0], f[2] - 0.40, 0.72, 0.52], [f[1] - 0.04, f[0], f[2] - 0.20, 0.42, 0.32]], { ...base, seed: 15 }); await ctx.breathe();   // the mast is jammed in a rock on a gravel bar
  outcrop(n, [[-0.9, -3.15, -5.15, 0.85, 0.80], [0.6, -3.1, -5.0, 0.62, 0.58], [1.33, -3.05, -4.80, 0.40, 0.34]], { ...base, seed: 19 }); await ctx.breathe();                                                                // his ledge
}

/** A low clipped azalea: a dark cushion. Something white looks good in front of it. */
function bush(n: Nature, at: V3, r: number, word: number, seed: number): void {
  n.stand(at, { word, seed }, (q) => { for (let i = 0; i < 3; i++) { const u = i - 1; clump(n, q, [u * r * 0.62, r * (0.42 - 0.08 * Math.abs(u)), q.bell() * r * 0.2], r * 0.62, r * 0.52, r * 0.5, { colors: ['#1f5145', '#24604f', '#2f7d68', '#3f8a6e'], shape: 'dab', size: r * 0.12, count: 64, id: 244, solid: '#1c463c', sway: 0.12 }); } });
}

/** Blue gentians: the one cold spark in the grass. */
function gentians(n: Nature, at: V3, count: number, word: number, seed: number): void {
  n.stand(at, { word, seed }, (r) => {
    for (let i = 0; i < count; i++) {
      const x = r.bell() * 0.42, z = r.bell() * 0.26, h = r.range(0.15, 0.30), l = r.range(-0.35, 0.35), tip: V3 = [x + l * h * 0.6, h, z];
      n.ink.line([[x, -0.03, z], [x + l * h * 0.2, h * 0.55, z], tip], 0.018, { dark: 0.7, taper1: 0.1, sway: 0.25, color: '#5b8a55', tint: 0.8, word });
      for (const s of [-1, 1]) n.ink.line([[x + l * h * 0.1, h * 0.3, z], [x + s * 0.05, h * 0.5, z + 0.01], [x + s * 0.085, h * 0.44, z + 0.015]], 0.022, { dark: 0.55, taper0: 0.15, taper1: 0.8, sway: 0.2, color: '#5b8a55', tint: 0.8, word });
      for (let k = 0; k < 2; k++) n.leaf.add([tip[0] + r.bell() * 0.02, tip[1] - k * 0.045, tip[2] + 0.02 + k * 0.01], 0.046 * r.range(0.8, 1.15), { shape: 'blossom', color: k ? '#2f4f9a' : PALETTE.trailhead.spare, rot: r() * TAU, thin: 0.25, normal: [0, 0.5, 0.8], sway: 0.25, word });
    }
  });
}

/** Everything that grows and lies about. */
export async function plants(ctx: SceneCtx, n: Nature, W: { yama: number; kawa: number; ki: number }): Promise<void> {
  const G = ground;
  // the frame on the left: old pines, dark, leaning in
  const v0 = n.g.nv;
  n.pine([-20.2, G(-20.2, 0.6), 0.6], { seed: 7, h: 12.5, lean: 0.1, yaw: 3.0, word: W.ki }); await ctx.breathe();
  n.pine([-24.6, G(-24.6, -3.6), -3.6], { seed: 3, h: 9, word: W.ki, lean: 0.1 });
  for (let v = v0 * 4; v < n.g.nv * 4; v += 4) { const c = n.g.col, k = c[v + 1] > c[v] ? 0.66 : 0.82; c[v] *= k; c[v + 1] *= k; c[v + 2] *= k; }      // the frame is dark, in ink and in colour
  n.pine([-18.6, G(-18.6, -11.0), -11.0], { seed: 9, h: 3.7, word: W.ki, lean: -0.1 });
  await ctx.breathe();
  // on the brow of the cliff
  for (const [x, z, h] of [[-3.1, -13.0, 2.2], [7.2, -13.6, 3.2], [8.5, -14.6, 4.7], [9.7, -13.7, 3.4], [14.5, -15, 5.0], [16.2, -14, 4.0], [18.6, -15.4, 5.4]] as const) n.cedar([x, brow(x) - 0.1, z], { h, word: W.ki, far: true, seed: Math.round(x * 7 + 60) });
  // maples among them: they burn when the word comes back
  await ctx.breathe();
  n.maple([4.45, brow(4.45) - 0.05, -13.2], { h: 2.5, seed: 5, word: W.ki, lean: 0.15, carpet: 0 }); n.maple([-1.3, brow(-1.3) - 0.05, -13.1], { h: 2.3, seed: 8, word: W.ki, lean: -0.25, carpet: 0 });
  await ctx.breathe();
  // (they get their green with the ground, not with the word for trees: after the first flood everything on this bank has its colour, and what is still white has lost its word: the river, the tree, she herself)
  bush(n, [-19.6, G(-19.6, 4.6), 4.6], 0.66, W.yama, 3); bush(n, [-20.4, G(-20.4, 3.4), 3.4], 0.5, W.yama, 5); bush(n, [-20.0, G(-20.0, -2.4), -2.4], 0.7, W.yama, 7);
  { const [x, y, z] = AT.smallA, g0 = G(x, z); outcrop(n, [[g0 - 0.35, x, z, 1.62, 1.22], [g0 + 0.25, x + 0.03, z, 1.52, 1.12], [y - 0.42, x - 0.05, z, 1.22, 0.92], [y - 0.03, x - 0.02, z - 0.05, 0.70, 0.52]], { seed: 31, word: W.yama, moss: 0.62, brush: [46, [0.014, 0.034], [0.14, 0.36]] }); }
  // rocks: white boulders in the stream and along the shores
  const rocks: readonly [number, number, number, number, ('boulder' | 'slab' | 'stand' | 'crag')?][] = [[-0.2, -9.6, 0.8, 1], [4.4, -9.9, 0.55, 2], [7.4, -9.2, 0.9, 3], [1.9, -7.2, 0.5, 4], [5.4, 5.8, 0.75, 5], [0.9, 8.6, 0.55, 6], [6.4, 9.6, 0.7, 7], [-1.0, 0.2, 0.6, 8], [7.6, -0.6, 0.7, 9], [-4.2, 10.3, 0.8, 10], [-13.2, 3.8, 0.55, 11], [10.4, 6.6, 0.8, 12]];
  for (const [x, z, R, s, form] of rocks) n.rock([x, x > shoreL(z) && x < shoreR(z) ? WATER - R * 0.35 : G(x, z) - R * 0.18, z], { r: R, seed: s, word: W.yama, moss: 0.35, form });
  await ctx.breathe();
  n.meadow([[-20, 12.5], [-1.8, 12.5], [-2.4, 2], [-3.6, -4], [-5, -12.6], [-20, -12]], 150, { seed: 21, h: 0.34, word: W.yama, where: (x, z) => (onPath(x, z) > 0.05 ? 0 : 0.35 + 0.65 * smoothstep(-0.1, 0.4, noise2(x * 0.3, z * 0.3, 7))) });
  await ctx.breathe();
  n.meadow([[8.8, 11], [20, 11], [20, -9], [10.5, -9]], 90, { seed: 22, h: 0.36, word: W.ki, where: (x, z) => (onPath(x, z) > 0.05 ? 0 : 0.8) });
  await ctx.breathe();
  gentians(n, [-18.4, G(-18.4, 6.3), 6.3], 13, W.yama, 5); gentians(n, [12.35, G(12.35, 5.75), 5.75], 11, W.ki, 9); gentians(n, [-16.2, G(-16.2, -4.9), -4.9], 9, W.yama, 14);
  for (const [x, z, h] of [[-5.1, 11.7, 1.35], [-6.0, 12.3, 1.55], [-1.5, 9.8, 1.5], [-2.15, 10.8, 1.7], [8.75, 9.2, 1.5], [9.35, 10.5, 1.8], [8.9, 7.3, 1.2]] as const) n.pampas([x, G(x, z) - 0.1, z], { h, word: W.ki, seed: Math.round(x * 5 + z * 3 + 90) });
}
