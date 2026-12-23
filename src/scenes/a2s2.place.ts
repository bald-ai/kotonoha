/**
 * II-2 Echo Pools: the ground plan and everything that never moves. Metres, x right, z towards the viewer, y up. Map: docs/acts/act2.md §3.
 *
 * A round bowl of rock thirteen metres across, sunk between two banks: the Moon Pool. On the left bank stands its little sister, the Cup.
 * Behind the pool the land falls away, so that whatever rises from it has moonlit mist behind it.
 */
import { curve, fbm2, Geo, lerp, noise2, noise3, smoothstep, TAU, type V2, type V3 } from '../kit/geo';
import { PALETTE, PIGMENT } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { Nature, Water } from '../kit/nature';
import { steppingStones } from '../kit/stage/steps';

export const WATER = -1.7;
export const POOL = { x: 1.5, z: -1, r: 6.4 } as const;
export const CUP = { x: -11.4, z: 4.2, r: 1.08, y: 0.5 } as const;
/** The bridge line: from bank to bank, over the back half of the pool. The big Hand stands behind it. */
export const SPAN = { z: -3.4, x0: -7.2, x1: 10.3 } as const;
/** Where things stand. y is found by land(). */
export const AT = {
  rain: [-15.9, 2.9], willow: [-17.6, 0.4], post: [-18.3, 5.6], note: [-9.0, -0.45], te: [-6.55, 3.5], ki: [-8.7, -5.7], kyo: [12.1, -5.7], /* in front of the way, not between her and us */ shelter: [16.0, 5.5], flowers: [-9.6, 9.0], brella: [-8.3, 4.9], boat: [1.2, 9.8], lamp: [-13.75, 1.75], tray: [-9.45, 1.75], exit: [20.2, 0.4],
} as const satisfies Record<string, V2>;

/** Edges of the two banks, from the back to the front. */
const LEFT: V2[] = [[-4.4, -19], [-4.7, -14], [-5.0, -9.5], [-5.5, -6], [-6.05, -2.8], [-6.0, 0.6], [-5.1, 3.3], [-3.7, 5.1], [-2.7, 6.7], [-2.6, 8.6], [-3.6, 10.8], [-5.2, 13.2], [-6.6, 17], [-7.4, 22]];
const RIGHT: V2[] = [[12.6, -19], [11.0, -14], [9.3, -9.5], [8.7, -6], [9.05, -2.8], [9.0, 0.6], [8.1, 3.3], [6.6, 5.0], [5.6, 6.5], [5.4, 8.6], [6.4, 10.8], [8.0, 13.2], [9.3, 17], [10.2, 22]];
const smooth = (p: readonly V2[], n: number, seed: number): V2[] => curve(p.map(([x, z]) => [x, 0, z] as const), n).map(([x, , z], i) => [x + 0.22 * noise2(i * 0.7, seed) + 0.08 * noise2(i * 2.3, seed + 4), z] as const);
export const RIM_L = smooth(LEFT, 78, 3), RIM_R = smooth(RIGHT, 78, 9);
export const rimX = (rim: readonly V2[], z: number): number => { for (let i = 1; i < rim.length; i++) if (rim[i][1] >= z) { const a = rim[i - 1], b = rim[i]; return lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1] || 1)); } return rim[rim.length - 1][0]; };

/** Height of the ground. The banks are level where she plays and climb towards the back and the sides. */
export function land(x: number, z: number): number {
  const left = x < 1.5, d = left ? rimX(RIM_L, z) - x : x - rimX(RIM_R, z);                    // metres from the edge
  const back = smoothstep(-7.5, -17, z) * smoothstep(0.5, 6, d) * 3.4, side = left ? smoothstep(-17, -24, x) * 2.6 : smoothstep(18, 25, x) * 2.2;
  return back + side + 0.10 * fbm2(x * 0.35, z * 0.35, 3, 5) * smoothstep(0.2, 1.5, d) + 0.05 * smoothstep(0.6, 0, d);
}

export interface Channels { ame: number; rain: number; kami: number; te: number; hashi: number; ki: number; bridge: number; kasa: number; ori: number; hana: number }

export function bank(g: Geo, rim: readonly V2[], side: -1 | 1, W: Channels): void {
  const n = rim.length - 1, far = side < 0 ? -30 : 34, P = PALETTE.echoPools;
  const at = (u: number): V2 => rim[Math.min(n, Math.round(u * n))];
  // the top: a ruled surface from the edge to the far side
  const top = (u: number, k: number): V3 => { const [rx, z] = at(u), x = lerp(rx, far, Math.pow(k, 1.6)); return [x, land(x, z), z]; };
  g.sheet(n, 20, (u, v) => top(u, side < 0 ? 1 - v : v), { kind: 'ground', color: P.ground, word: W.rain }).tint((x, y, z) => {
    const c = noise2(x * 0.16, z * 0.16, 8), d = Math.hypot(x - CUP.x, z - CUP.z);
    return y > 1.6 ? '#5d9a7c' : c > 0.25 ? '#8dbb8d' : d < 5 ? '#9cc09a' : undefined;
  });
  // the wall: rock, with ledges
  const wall = (u: number, k: number): V3 => {
    const i = Math.min(n, Math.round(u * n)), [rx, z] = rim[i], a = rim[Math.max(0, i - 1)], b = rim[Math.min(n, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const nx = -side * dz / l, nz = side * dx / l;                                              // towards the water
    const y = lerp(land(rx, z), WATER - 0.9, k), ledge = smoothstep(0.30, 0.38, k) * 0.55 * smoothstep(-0.1, 0.35, noise2(z * 0.42, side * 3)) + smoothstep(0.62, 0.70, k) * 0.45;
    const o = ledge + 0.22 * noise3(rx * 0.9, y * 1.3, z * 0.9, 4) * smoothstep(0, 0.2, k) + 0.35 * k * k;
    return [rx + nx * o, y, z + nz * o];
  };
  g.sheet(n, 9, (u, v) => wall(u, side < 0 ? v : 1 - v), { kind: 'rock', color: PIGMENT.slate, word: W.rain, line: 'normal' }).smooth(38).shade(0.35, 1);
}

/** The stone lip of a bowl with a whirl cut into it. R = radius of the water. Same drawing for the Cup and for the Moon Pool. */
export function lip(g: Geo, R: number, o: { word: number; color: string; wide?: number; from?: number; to?: number }): void {
  const w = o.wide ?? 0.2, a0 = o.from ?? 0, a1 = o.to ?? TAU, seg = 56, whole = a1 - a0 > 6.2;
  g.sheet(seg, 5, (u, v) => {
    const a = a0 + (a1 - a0) * u, k = 1 - v, r = R * (1 - 0.02 + w * k * (1 + 0.05 * noise2(Math.cos(a) * 2, Math.sin(a) * 2, 3)));
    const y = R * w * (0.10 + 0.34 * Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.8 - 0.10 * k * k);
    return [Math.cos(a) * r, y, -Math.sin(a) * r];
  }, { kind: 'stone', color: o.color, word: o.word, closedU: whole });
  // the whirl: one groove that winds inwards twice
  const turns = whole ? 2 : (a1 - a0) / TAU, pts: V3[] = Array.from({ length: 90 }, (_, i) => { const t = i / 89, a = a0 + t * TAU * turns, r = R * (1 + w * lerp(0.86, 0.12, t)); return [Math.cos(a) * r, R * w * 0.47 * Math.sin(Math.min(1, lerp(0.86, 0.12, t) * 1.15) * Math.PI) ** 0.8 + R * w * 0.09, -Math.sin(a) * r]; });
  g.tube(pts, R * 0.012, { sides: 4, color: '#4c5257', kind: 'stone', word: o.word, line: 'thin' });
}

export async function buildPlace(ctx: SceneCtx, W: Channels): Promise<void> {
  // ── the two banks
  const l = ctx.geo(1); bank(l, RIM_L, -1, W); ctx.add(l); await ctx.breathe();
  const r = ctx.geo(2); bank(r, RIM_R, 1, W);
  // flat stones from the bridge to the pines: they say where to go long before there is a light
  steppingStones(r, [[11.0, -2.7], [12.6, -1.5], [14.4, -1.5], [16.3, -0.6], [18.2, -0.5], [20.2, 0.3]], land, { size: 0.92, gap: 1.06, word: W.rain, color: PIGMENT.stone, seed: 12, proud: 0.07 });
  ctx.add(r); await ctx.breathe();

  // ── the bowls
  const b = ctx.geo(3);
  b.group(() => lip(b, POOL.r, { word: W.te, color: PIGMENT.stoneDeep, wide: 0.13, from: 1.5 * Math.PI + 0.52, to: 3.5 * Math.PI - 0.52 })).move(POOL.x, WATER - 0.06, POOL.z);
  b.group(() => {
    b.lathe([[0, 0], [0.62, 0], [0.74, 0.06], [0.80, 0.22], [1.0, 0.40], [CUP.r * 1.2, CUP.y - 0.04]], { sides: 28, kind: 'stone', color: PIGMENT.stone, crease: 50 }).noise(0.03, 2);
    b.group(() => lip(b, CUP.r, { word: W.ame, color: PIGMENT.stone, wide: 0.24 })).move(0, CUP.y, 0);
  }, { word: W.ame, line: 'bold' }).move(CUP.x, 0, CUP.z);
  ctx.add(b); await ctx.breathe();

  const n = new Nature(ctx, { word: W.rain, season: 'summer', ground: land, seed: 5 });
  // ── far: cliffs left and right of the gap, pines on them, the thread of a waterfall
  n.cliff([-14.4, -1.0, -21], { w: 20, h: 11, color: '#5f7a80', seed: 3, yaw: 0.25 });
  await ctx.breathe(); n.cliff([22.5, -1.0, -22], { w: 22, h: 9, color: '#5f7a80', seed: 8, yaw: -0.3 }); await ctx.breathe();
  // the thread of a waterfall behind the pool, and the lower water that runs out of it towards the viewer
  const w = new Water(ctx, { word: W.te, color: '#3a6a9c', deep: '#1f3f74' });
  const f = ctx.geo(4); f.sheet(4, 14, (u, v) => { const t = 1 - v; return [-6.8 + (u - 0.5) * (0.36 + 0.34 * t) + 0.10 * Math.sin(t * 9), 7.4 - 9.3 * t, -18.2 + 0.5 * Math.pow(t, 0.6)]; }, { kind: 'waterfall', color: '#eef3ee', word: W.te, line: 'thin', double: true }); ctx.add(f, { shadow: false });
  w.river([[1.5, WATER - 0.05, 4.4], [1.5, WATER - 0.05, 9], [1.7, WATER - 0.05, 14], [2.2, WATER - 0.05, 24]], (t) => 8.6 + 6 * t, { speed: 0.5, steps: 26 }); w.done(); await ctx.breathe();
  n.ridge([4, -16, -58], { w: 100, h: 13, seed: 2, trees: 30, color: '#6f94ae' }); await ctx.breathe();
  for (const [x, z, h, s, a] of [[-16.8, -9.2, 9.0, 5, 0.5], [-10.4, -11.4, 3.5, 9, 0], [19.6, -9.4, 8.2, 7, -0.45], [14.4, -11.6, 3.6, 11, 0], [23.8, 1.0, 5.4, 13, 0]] as const) { n.pine([x, z], { h, seed: s, ...(a ? { arm: a } : {}) }); await ctx.breathe(); }
  n.willow([AT.willow[0], AT.willow[1]], { h: 5.2, lean: 0.35, seed: 3, word: W.ame });
  await ctx.breathe();
  // ── near: rocks along the edges
  for (const [x, z, q, s] of [[-6.9, 2.2, 0.55, 1], [-4.4, 6.6, 0.7, 2], [-5.6, 11.6, 0.9, 3], [7.3, 5.9, 0.9, 4], [8.4, 11.4, 1.1, 5], [10.4, 0.8, 0.6, 6], [-15.8, 0.4, 0.9, 7], [-8.7, 7.6, 0.45, 8], [20.8, -4.8, 0.9, 9]] as const) { n.rock([x, z], { r: q, seed: s, form: s % 3 ? 'boulder' : 'crag' }); await ctx.breathe(); }
  await ctx.breathe();
  n.meadow([[-20, -6], [-7, -6], [-6.5, 2], [-4.5, 7], [-8, 14], [-20, 14]], 60, { seed: 3, h: 0.36, where: (x, z) => (Math.hypot(x - CUP.x, z - CUP.z) < 2.4 ? 0 : 0.8) });
  await ctx.breathe(); n.meadow([[10, -7], [21, -7], [21, 8], [9, 8]], 40, { seed: 6, h: 0.36 }); n.meadow([[12.4, 7.6], [18.6, 7.2], [19, 10.6], [12, 10.8]], 34, { seed: 11, h: 0.66 });
  await ctx.breathe(); n.done(); await ctx.breathe();
}
