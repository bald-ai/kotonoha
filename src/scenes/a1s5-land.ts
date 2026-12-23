/** The place around the Great Gate (scene 1-5): meadow, road, and the rock it stands in. Coordinates: docs/acts/act1/layout.json. */
import { PALETTE, PIGMENT } from '../core/look-palette';
import { Geo, clamp, fbm2, hash3, lerp, mix, noise2, rng, smoothstep, type Col, type V2, type V3 } from '../kit/geo';
import type { SceneCtx } from '../core/scene';

const P = PALETTE.gate;

/** Height of the meadow. Flat where people and gates walk, rolling towards the edges. */
export const land = (x: number, z: number): number => {
  const far = Math.hypot(x * 0.8, z + 1);
  const river = smoothstep(-9, -11, z) * smoothstep(9, 6.5, Math.abs(x)); // level behind the gate: three arms of water lie there
  return fbm2(x * 0.13, z * 0.13, 3, 5) * 0.55 * smoothstep(11, 19, far) * (1 - river) + smoothstep(18, 34, Math.abs(x)) * 1.6 - smoothstep(14, 22, z) * 1.0;
};

/** One pillar of the rock: the place on top where a tree can stand, and its face (u 0..1 across, k 0..1 up). */
export interface Ledge { at: V3; w: number; h: number; face: (u: number, k: number) => V3 }
export interface Ledges { left: Ledge[]; leftHigh: Ledge[]; right: Ledge[]; rightHigh: Ledge[] }

interface Crag { /** Foot line seen from above, left to right as seen from the front. */ path: readonly V2[]; /** Height of the brow, u 0..1 along the path. */ top: (u: number) => number; foot?: number; seed: number; color: Col; /** Widest and narrowest pillar. */ pillar?: readonly [number, number]; /** How far pillars stand out. */ rib?: number; /** Depth of the ledge on top. */ cap?: number; lean?: number; /** Darker towards this end, 0..1: near things frame the picture. */ dark?: (u: number) => number }
const onPath = (p: readonly V2[], u: number): V2 => { const k = clamp(u, 0, 1) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k)), t = k - i; return [lerp(p[i][0], p[i + 1][0], t), lerp(p[i][1], p[i + 1][1], t)]; };

/** A rock wall that follows a line on the ground: split into tall pillars like cut with an axe, a mossy ledge on top. Few big faces, not many small ones. */
export function crag(g: Geo, o: Crag): Ledge[] {
  const { path, seed } = o, foot = o.foot ?? -0.8, rib = o.rib ?? 1.3, cap = o.cap ?? 4, lean = o.lean ?? 1.4, r = rng(seed * 97 + 5), [w0, w1] = o.pillar ?? [2.2, 5.6];
  let L = 0; for (let i = 1; i < path.length; i++) L += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  const tops: Ledge[] = [];
  g.group(() => {
    for (let s0 = 0; s0 < L - 0.4;) {
      const w = Math.min(r.range(w0, w1), L - s0), s1 = s0 + w, u0 = s0 / L, u1 = s1 / L, um = (u0 + u1) / 2, h = o.top(um) + r.range(-0.8, 0.9), out = r.range(0, rib), slope = r.range(-0.5, 0.5), tilt = r.range(-0.25, 0.35);
      const p0 = onPath(path, u0 - 0.012), p1 = onPath(path, u1 + 0.012), dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      const breaks = [0.24 + r() * 0.16, 0.56 + r() * 0.2], steps = [0, -r.range(0.1, 0.5), -r.range(0.4, 1.1)], cut = r.range(0.12, 0.3);
      const at = (u: number, k: number): V3 => { // u 0..1 across, k 0..1 up
        const lv = k < breaks[0] ? 0 : k < breaks[1] ? 1 : 2, side = u < cut ? (u / cut) : u > 1 - cut ? (1 - u) / cut : 1, q = out + (u - 0.5) * slope + steps[lv] - lean * k - (1 - side) * 1.1 + 0.22 * noise2(u * 3 + s0, k * 6 + seed), y = lerp(foot, h + tilt * (u - 0.5) * w * 0.5, k);
        return [lerp(p0[0], p1[0], u) + nx * q, y, lerp(p0[1], p1[1], u) + nz * q];
      };
      const n = Math.max(4, Math.round(w * 1.1)), dk = clamp(o.dark?.(um) ?? 0, 0, 1), tone = mix(mix(o.color, '#5d5750', 0.10 + 0.22 * r()), '#37342f', dk * 0.75);
      const rows = [0, breaks[0] * 0.5, breaks[0], breaks[0] + 0.012, (breaks[0] + breaks[1]) / 2, breaks[1], breaks[1] + 0.012, (breaks[1] + 1) / 2, 0.93, 1];
      // painted from the brow downwards: the brush is full up there and runs dry on the way, so the foot is nearly bare paper. In front of it stand small things that must be seen
      const pale = (y: number): number => smoothstep(0.62, 0.02, (y - foot) / (h - foot)) * (1 - 0.6 * dk);
      g.sheet(n, rows.length - 1, (u, v) => at(u, rows[Math.round(v * (rows.length - 1))]), { color: tone, kind: 'rock', line: 'thin' }).smooth(24).shade(1, 0.70).tint((x, y) => { const m = noise2(x * 0.45 + seed, y * 0.3) * 0.5 + 0.5; return mix(mix(tone, P.ground2, 0.5 * smoothstep(0.55, 0.78, m) * (1 - dk)), '#e6dfd2', 0.62 * pale(y)); });
      // moss on top, a soft pillow that hangs over the edge a little
      g.sheet(n, 3, (u, v) => { const p = at(u, 1), b = v * cap; return [p[0] - nx * (b - 0.22), p[1] + 0.3 * Math.sin(Math.min(1, v * 1.5) * Math.PI * 0.5) + (v < 0.05 ? -0.35 - 0.3 * hash3(Math.round(u * n), 3, seed) : 0) + b * 0.12, p[2] - nz * (b - 0.22)]; }, { color: mix(P.ground2, '#4c7a62', 0.25 + dk * 0.4), kind: 'ground', line: 'thin' });
      { const p = at(0.5, 1); tops.push({ at: [p[0] - nx * 1.5, p[1] + 0.25, p[2] - nz * 1.5], w, h, face: at }); }
      s0 = s1;
    }
  });
  return tops;
}

export async function buildLand(ctx: SceneCtx, extra?: (g: Geo) => void): Promise<Ledges> {
  const g = ctx.geo(3);
  g.paint({ kind: 'ground', color: P.ground, line: 'thin' });
  g.terrain(84, 40, 72, 40, land, { skirt: -3, tint: (x, z) => { const road = smoothstep(3.4, 1.9, Math.abs(x)), moss = clamp(fbm2(x * 0.16, z * 0.16, 3, 8) * 1.4 + 0.35, 0, 1); return mix(mix(PIGMENT.sand, P.ground2, moss * 0.75), PIGMENT.clay, road * 0.6); } });
  ctx.add(g);
  await ctx.breathe();

  // The rock. Two walls on each side: a low one in front, a high one behind, like curtains drawn back from the gate.
  const rock = mix(mix(mix(P.built2, PIGMENT.stone, 0.6), PIGMENT.stoneDeep, 0.3), '#aab0c0', 0.42), w = ctx.geo(4);
  w.paint({ line: 'normal' });
  const left = crag(w, { path: [[-46, 6], [-37, 0.5], [-29, -4.5], [-23.5, -6.2], [-18, -7.6], [-13, -7.4], [-9.6, -7.7], [-8.6, -10.8]], top: (u) => lerp(16, 8.4, smoothstep(0.1, 0.8, u)), seed: 1, color: rock, dark: (u) => smoothstep(0.5, 0.05, u) });
  const leftHigh = crag(w, { path: [[-46, -6], [-30, -11], [-19, -13.5], [-10.4, -12.4], [-9.0, -15]], top: (u) => lerp(27, 13.2, smoothstep(0.1, 0.95, u)), seed: 2, color: mix(rock, '#b9c4d2', 0.5), rib: 1.8, pillar: [3, 7], dark: (u) => 0.5 * smoothstep(0.5, 0.1, u) });
  await ctx.breathe();
  const right = crag(w, { path: [[8.6, -10.8], [9.6, -7.7], [12.4, -7.2], [17, -7.9], [22, -6.0], [28, -4.6], [36, -0.5], [46, 6]], top: (u) => lerp(9.4, 15.0, smoothstep(0.2, 0.9, u)), seed: 3, color: rock, dark: (u) => smoothstep(0.5, 0.95, u) });
  const rightHigh = crag(w, { path: [[9.0, -15], [10.4, -12.2], [18, -13.2], [29, -11], [46, -6]], top: (u) => lerp(14.4, 23, smoothstep(0, 0.8, u)), seed: 4, color: mix(rock, '#b9c4d2', 0.5), rib: 1.8, pillar: [3, 7], dark: (u) => 0.5 * smoothstep(0.55, 0.95, u) });
  ctx.add(w);
  await ctx.breathe();

  // The road: worn flagstones, big near the viewer.
  const f = ctx.geo(5), r = rng(77);
  f.paint({ kind: 'stone', color: mix(P.ground, '#ffffff', 0.1), line: 'thin' });
  for (let z = 17; z > -9; ) { // it ends in the gate. Behind it the river begins
    const d = r.range(0.95, 1.6); let x = -1.8 + r.range(-0.12, 0.1);
    while (x < 1.6) {
      const w2 = Math.min(r.range(0.95, 2.0), 1.95 - x);
      if (w2 > 0.45) f.extrude([[x + 0.05, z - d + 0.05], [x + w2 - 0.05, z - d + 0.05 + r.range(-0.07, 0.07)], [x + w2 - 0.05, z - 0.05], [x + 0.05, z - 0.05 + r.range(-0.07, 0.07)]] as V2[], 0.13, { bevel: 0.035, color: mix(P.ground, PIGMENT.stoneDeep, 0.1 + r() * 0.35) }).move(0, land(x, z) - 0.055 + r() * 0.02, 0);
      x += w2;
    }
    z -= d;
  }
  extra?.(f);
  ctx.add(f);
  return { left, leftHigh, right, rightHigh };
}
