/** 1-1: ground, river, cliff, falls, far mountain, plants. What the ground is made of; the things on it are in a1s1.props.ts. */
import { clamp, fbm2, inPoly, lerp, noise2, noise3, rng, smoothstep, type V2, type V3 } from '../kit/geo';
import { land, trail, type Pt } from '../kit/stage';
import type { SceneCtx } from '../core/scene';
import { Nature, PAL, Water } from '../kit/nature';
import { clump } from '../kit/nature/trees';
import { waterMaterial } from '../kit/nature/water';
import type { Mesh } from 'three';
import { AT, FALLS, LIP, PEAKS, shoreL, shoreR, WATER } from './a1s1.plan';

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
export const TERRACE: readonly Pt[] = [[12.9, -3.5, '!'], [15, -3.35], [17.6, -3.0], [21, -1.4], [30, -1.6], [30, -17], [12.4, -16], [12.0, -9]];
const TERR: V2[] = TERRACE.map((p) => [p[0], p[1]]);
export const HIGH = 2.0;
/** Height of whatever is on top at a place. */
export const floor = (x: number, z: number): number => (inPoly(TERR, x, z) ? HIGH : ground(x, z));

/** Returns the outline id of the left bank. */
export function terrain(ctx: SceneCtx): number {
  const g = ctx.geo(3), left: Pt[] = [], right: Pt[] = [];
  for (let z = 25; z > -13; z -= 2.3) left.push([shoreL(z) + 0.12 * noise2(z * 0.9, 1, 8), z]);
  for (let x = -5.6; x > -46; x -= 5) left.push([x, backEdge(x)]);
  left.push([-46, 25]);
  for (let z = -13.4; z < 25; z += 2.3) right.push([shoreR(z) + 0.12 * noise2(z * 0.8, 4, 8), z]);
  right.push([42, 25], [42, -20], [11, -20]);
  const river = (x: number, z: number): 'rock' | 'none' => (z > -13.2 && z < 24.6 && x > -12 && x < 14 ? 'rock' : 'none');
  const a = land(g, left, { y: 0, relief: 0, bump: ground, drop: 1.5, side: river, seed: 4, cell: 1.0 });
  const b = land(g, right, { y: 0, relief: 0, bump: ground, drop: 1.9, side: river, seed: 9, cell: 1.0 });
  land(g, TERRACE, { y: HIGH, relief: 0.04, drop: 1.6, side: 'wall', view: [0, 1], seed: 6 });
  trail(g, PATHS[0].pts, ground, { width: 1.5, id: a.id, seed: 3 });
  trail(g, PATHS[1].pts, ground, { width: 0.7, id: a.id, seed: 5 });
  trail(g, PATHS[2].pts, ground, { width: 1.5, id: b.id, seed: 7 });
  ctx.add(g);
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

/** Three falls, each with its own channel so that each can start to run by itself. Origin at the lip: scale.y 0..1 lets the water come down. */
export function falls(ctx: SceneCtx, ch: readonly number[]): Mesh[] {
  return ([0, 1, 2] as const).map((n) => {
    const w = new Water(ctx, { word: ch[n] }), top = fallTop(n), foot = WATER;
    w.falls([0, 0, 0], 1, 1, { speed: 1, seed: 2 + n * 3 });
    const geo = w.bake(), p = geo.getAttribute('position'), f = geo.getAttribute('aFlow');
    for (let i = 0; i < p.count; i++) { // bend the plain fall into the stroke
      const t = -p.getY(i), u = f.getY(i), y = lerp(top[1] + 0.06, foot, t), hw = fallW(n, y) * (1 + 0.05 * Math.sin(t * 17 + n * 2 + u * 3));
      p.setXYZ(i, fallX(n, y) + u * hw - top[0], y - top[1], -0.05 + 0.42 * Math.pow(t, 0.7) - 0.12 * u * u);
      f.setX(i, t * (top[1] - foot)); f.setW(i, hw);
    }
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const m = ctx.prop(geo, { shadow: false, material: ctx.own(waterMaterial(w.drops)) });
    m.position.set(top[0], top[1], top[2]);
    return m;
  });
}

// ------------------------------------------------------------------ cliff

/** Top of the rock wall. It ends left of the river, so that nothing stands in front of the mountain from look A. */
export const brow = (x: number): number => (LIP + 0.1 + 0.35 * noise2(x * 0.42, 3, 5) + 0.14 * noise2(x * 1.3, 7, 5)) * smoothstep(-5.1, -3.5, x) * (1 - 0.42 * smoothstep(10.2, 13.5, x)) * (1 - 0.25 * smoothstep(17, 26, x));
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
  g.sheet(150, 15, (u, v) => { const x = X(u); return cliffAt(x, lerp(low, brow(x), v)); }, { kind: 'stone', color: '#7f8f92', word, id }).shade(0.5, 1)
    .tint((x, y) => { const t = y / Math.max(0.5, brow(x)); return t > 0.93 + 0.08 * noise2(x * 1.9, 6) ? PAL.moss[1] : t < 0.10 + 0.08 * noise2(x * 2.3, 3) ? PAL.moss[0] : undefined; });
  g.sheet(80, 5, (u, v) => { const x = X(u), y = brow(x), p = cliffAt(x, y); return [x, y + 0.22 * Math.sin(v * Math.PI * 0.5) + 0.12 * noise2(x * 0.8, v * 4) * v, lerp(p[2], lerp(-13.9, -21, smoothstep(-4, 1, x)), v * v)]; }, { kind: 'ground', color: PAL.moss[1], word, id });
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
  n.ridge([-40, -4.6, -66], { seed: 11, w: 84, h: 6.4, word, color: PAL.ridge[0], foot: '#cfd8cc', trees: 26 });
  n.ridge([54, -3.0, -60], { seed: 14, w: 84, h: 9.0, word, color: PAL.ridge[0], foot: '#cfd8cc', trees: 22 });
  n.cloud([-31, 6.6, -186], { seed: 4, w: 26, word, bars: 2, h: 1.7 });
  n.cloud([17, 8.0, -184], { seed: 6, w: 30, word, bars: 3, h: 1.8 });
  n.cloud([-70, 26, -188], { seed: 9, w: 44, word, bars: 3, h: 2.6 });
  n.cloud([62, 33, -190], { seed: 12, w: 52, word, bars: 3, h: 2.8 });
  n.geese([22, 25, -150], { seed: 2, count: 9, spread: 2.6, size: 1.7 });
}

/** A low clipped azalea: a dark cushion. Something white looks good in front of it. */
function bush(n: Nature, at: V3, r: number, word: number, seed: number): void {
  n.stand(at, { word, seed }, (q) => { for (let i = 0; i < 3; i++) { const u = i - 1; clump(n, q, [u * r * 0.62, r * (0.42 - 0.08 * Math.abs(u)), q.bell() * r * 0.2], r * 0.62, r * 0.52, r * 0.5, { colors: ['#1f5145', '#24604f', '#2f7d68', '#3f8a6e'], shape: 'dab', size: r * 0.12, count: 64, id: 244, solid: '#1c463c', sway: 0.12 }); } });
}

/** Everything that grows and lies about. */
export async function plants(ctx: SceneCtx, n: Nature, W: { yama: number; kawa: number; ki: number }): Promise<void> {
  const G = ground;
  // the frame on the left: old pines, dark, leaning in
  n.pine([-20.2, G(-20.2, 0.6), 0.6], { seed: 7, h: 12.5, lean: 0.1, yaw: 3.0, word: W.ki });
  n.pine([-23, G(-23, -7), -7], { seed: 3, h: 9, word: W.ki, lean: 0.1 });
  n.pine([-18.6, G(-18.6, -11.0), -11.0], { seed: 9, h: 3.7, word: W.ki, lean: -0.1 });
  await ctx.breathe();
  // on the brow of the cliff
  for (const [x, z, h] of [[-2.6, -13.4, 3.6], [-1.3, -14.6, 4.6], [7.6, -13.6, 3.4], [8.9, -14.8, 5.0], [10.2, -13.9, 3.9], [14.5, -15, 5.2], [16.2, -14, 4.2], [18.6, -15.4, 5.6]] as const) n.cedar([x, brow(x) - 0.1, z], { h, word: W.ki, far: true, seed: Math.round(x * 7 + 60) });
  await ctx.breathe();
  bush(n, [-10.95, G(-10.95, 4.75), 4.75], 0.62, W.ki, 3); bush(n, [-9.75, G(-9.75, 5.0), 5.0], 0.5, W.ki, 5); bush(n, [-13.6, G(-13.6, 4.2), 4.2], 0.7, W.ki, 7);
  n.rock([AT.smallA[0], G(AT.smallA[0], AT.smallA[2]) - 0.25, AT.smallA[2]], { r: 1.28, seed: 31, word: W.yama, moss: 0.45 });
  // rocks: white boulders in the stream and along the shores
  const rocks: readonly [number, number, number, number, ('boulder' | 'slab' | 'stand' | 'crag')?][] = [[-0.2, -9.6, 0.8, 1], [4.4, -9.9, 0.55, 2], [7.4, -9.2, 0.9, 3], [1.9, -7.2, 0.5, 4], [5.4, 5.8, 0.75, 5], [0.9, 8.6, 0.55, 6], [6.4, 9.6, 0.7, 7], [-1.0, 0.2, 0.6, 8], [7.6, -0.6, 0.7, 9], [-5.2, 9.9, 0.8, 10], [-13.2, 3.8, 0.55, 11], [10.4, 6.6, 0.8, 12]];
  for (const [x, z, R, s, form] of rocks) n.rock([x, x > shoreL(z) && x < shoreR(z) ? WATER - R * 0.35 : G(x, z) - R * 0.18, z], { r: R, seed: s, word: W.yama, moss: 0.35, form });
  await ctx.breathe();
  n.meadow([[-20, 12.5], [-1.8, 12.5], [-2.4, 2], [-3.6, -4], [-5, -12.6], [-20, -12]], 150, { seed: 21, h: 0.34, word: W.ki, where: (x, z) => (onPath(x, z) > 0.05 ? 0 : 0.35 + 0.65 * smoothstep(-0.1, 0.4, noise2(x * 0.3, z * 0.3, 7))) });
  n.meadow([[8.8, 11], [20, 11], [20, -9], [10.5, -9]], 90, { seed: 22, h: 0.36, word: W.ki, where: (x, z) => (onPath(x, z) > 0.05 ? 0 : 0.8) });
  for (const [x, z, h] of [[-2.0, 9.6, 1.5], [-1.7, 7.6, 1.2], [-2.8, 10.8, 1.7], [9.6, 9.4, 1.6], [10.6, 10.4, 1.9], [9.0, 7.4, 1.2]] as const) n.pampas([x, G(x, z) - 0.1, z], { h, word: W.ki, seed: Math.round(x * 5 + z * 3 + 90) });
}
