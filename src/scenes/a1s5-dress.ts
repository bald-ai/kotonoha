/**
 * Everything that grows at the Great Gate (scene 1-5), and what a hundred winters of travellers have left there.
 * Pictures only: nothing here is needed for the puzzle, and nothing here says anything.
 */
import { PIGMENT } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { house, place } from '../kit/arch';
import { TAU, clamp, fbm2, lerp, mix, rng, smoothstep, type Geo, type V2, type V3 } from '../kit/geo';
import { Nature, PAL } from '../kit/nature';
import { crag, land, type Ledges } from './a1s5-land';

/** Two straw sandals on a string: who arrived left his here, and stayed. */
function sandals(g: Geo, at: V3, k: number, turn: number): void {
  g.group(() => {
    g.group(() => {
      for (const s of [-1, 1]) {
        const x = s * 0.11 * k, sole: V2[] = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return [x + Math.sin(a) * (0.075 + 0.02 * Math.cos(a)) * k, Math.cos(a) * 0.2 * k] as V2; });
        g.plate(sole, 0.04 * k, { color: PIGMENT.ochre, kind: 'straw', line: 'normal' }).move(0, -0.3 * k, s * 0.02 * k);
        g.tube([[x - 0.055 * k, -0.33 * k, 0.03 * k], [x, -0.2 * k, 0.06 * k], [x + 0.055 * k, -0.33 * k, 0.03 * k]], 0.012 * k, { sides: 4, color: '#b4472e', line: 'thin' });
        g.tube([[x, -0.1 * k, 0], [x * 0.5, 0, 0]], 0.008 * k, { sides: 3, color: '#cfb98a', line: 'thin' });
      }
    }).rotY(turn);
  }).move(at[0], at[1], at[2]);
}

export async function dress(ctx: SceneCtx, l: Ledges): Promise<void> {
  const n = new Nature(ctx, { season: 'autumn', ground: land, seed: 5 }), up = (p: V3, dx = 0, dy = 0, dz = 0): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];

  // ---- a big old pine outside the picture: only its long shadow comes in and lies on the meadow
  n.pine([-22.5, 17.5], { h: 13, lean: 0.05, arm: 0.3, age: 0.8, seed: 4, boughs: 5 });
  await ctx.breathe();
  // ---- on the rock
  n.pine(up(l.left[4].at, 0.2, -0.2), { h: 8.5, lean: 0.2, arm: 0.34, age: 0.95, seed: 7 });
  n.maple(up(l.left[8].at, -0.4, -0.3, 0.3), { h: 5.2, tint: 'gold', wide: 1.1, lean: -0.1, seed: 3, carpet: 10 });
  await ctx.breathe();
  n.maple(up(l.right[3].at, 1.2, -0.3, 0.4), { h: 6.6, tint: 'red', wide: 1.25, lean: 0.1, seed: 5, carpet: 10 });
  n.maple(up(l.right[5].at, 0.4, -0.3), { h: 5.0, tint: 'red', seed: 8, carpet: 0, dens: 0.8 });
  await ctx.breathe();
  n.pine(up(l.rightHigh[3].at, 1.0, -0.2), { h: 6.5, lean: -0.22, arm: -0.3, age: 1, seed: 12, boughs: 5 });
  n.pine(up(l.leftHigh[3].at, 0, -0.2), { h: 5.5, lean: 0.15, age: 0.6, seed: 9, boughs: 5 });
  await ctx.breathe();

  // ---- in front: the corners of the picture
  n.rock([-15.8, 11.4], { r: 1.25, form: 'boulder', moss: 0.7, seed: 3 }); n.rock([-14.0, 12.9], { r: 0.6, seed: 6, moss: 0.4 });
  n.rock([16.4, 10.6], { r: 1.4, form: 'crag', moss: 0.6, seed: 9 }); n.rock([14.4, 12.8], { r: 0.55, seed: 2 });
  for (const [x, z, h, s] of [[-13.0, 13.6, 2.0, 1], [-15.0, 13.4, 2.5, 2], [12.4, 13.7, 1.9, 3], [14.0, 14.0, 2.6, 4], [16.2, 12.8, 2.3, 5], [17.6, 8.0, 1.9, 6], [-17.8, 7.4, 2.1, 7]] as const) n.pampas([x, z], { h, stems: 7, seed: 20 + s });
  // along the foot of the rock
  const r = rng(31);
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, x = s * r.range(9.6, 24), z = -5.4 + Math.abs(x) * 0.03 + r.range(-0.6, 0.9); if (Math.abs(Math.abs(x) - 10.4) < 2.2 && z > -4) continue; n.rock([x, z], { r: r.range(0.35, 0.85), moss: 0.7, seed: 40 + i }); }
  n.meadow([[-22, -6], [-2.6, -6], [-2.6, 15], [-22, 15]], 95, { h: 0.42, blades: 5, where: (x, z) => 0.25 + smoothstep(0.0, 0.4, fbm2(x * 0.2, z * 0.2, 2, 4)) });
  n.meadow([[2.6, -6], [22, -6], [22, 15], [2.6, 15]], 95, { h: 0.42, blades: 5, where: (x, z) => 0.25 + smoothstep(0.0, 0.4, fbm2(x * 0.2, z * 0.2, 2, 4)) });
  // leaves that the maples have dropped: under the trees, and a drift against the threshold
  const fall = (x: number, z: number, c: readonly string[]): void => { n.leaf.add([x, land(x, z) + 0.05 + r() * 0.02, z], 0.13 * r.range(0.8, 1.4), { shape: 'maple', color: r.pick(c), thin: 0.5, rot: r() * TAU, normal: [0, 1, 0.1], sway: 0 }); };
  for (let i = 0; i < 90; i++) { const x = 14 + r.bell() * 5.2, z = -3.4 + r.bell() * 3.6; if (z > -6) fall(x, z, PAL.maple.autumn); }
  for (let i = 0; i < 50; i++) { const x = -12 + r.bell() * 4, z = -4.2 + r.bell() * 2.6; if (z > -6) fall(x, z, PAL.gold.autumn); }
  for (let i = 0; i < 46; i++) { const x = r.range(-5.6, 5.6), z = -6.2 + Math.abs(r.bell()) * 0.9; fall(x, z, r.chance(0.5) ? PAL.maple.autumn : PAL.gold.autumn); }
  await ctx.breathe();
  n.done();
  await ctx.breathe();

  // ---- the frame: a dark rock beside the viewer, and a bough that hangs into the corner of the picture. Without a shadow, it would lie on the gate
  const f = ctx.geo(62), m = new Nature(ctx, { season: 'autumn', seed: 6 });
  crag(f, { path: [[-27, 21.5], [-20.5, 20.8], [-16.2, 19.6], [-15.9, 16.5]], top: (u) => lerp(14, 10.6, u), seed: 9, color: '#4d4a47', pillar: [2.2, 3.4], dark: () => 0.8, cap: 3 });
  ctx.add(f, { shadow: false });
  m.pine([-16.8, 10.4, 18.4], { h: 8.2, lean: 0.34, arm: 0.6, age: 1, seed: 11, boughs: 6 });
  m.done({ shadow: false });
  await ctx.breathe();

  // ---- somebody got tired of waiting and moved in: a hut on the ledge, and the way up
  const g = ctx.geo(61), h = l.left[5].at;
  place(house(g, { width: 2.6, depth: 2.3, front: 'home', cover: 'straw', wall: 'wood', stilts: 0.5, cloth: '#3f6b8f' }), [h[0] + 1.9, h[1] - 0.15, h[2] + 1.6], 0.1);
  const a: V3 = [h[0] + 1.0, 0, -5.3], b: V3 = [h[0] + 1.6, h[1] + 0.6, h[2] + 2.9], w = 0.28;
  for (const s of [-1, 1]) g.tube([[a[0] + s * w, a[1] - 0.2, a[2]], [lerp(a[0], b[0], 0.5) + s * w, lerp(a[1], b[1], 0.5) - 0.12, lerp(a[2], b[2], 0.5)], [b[0] + s * w * 0.8, b[1], b[2]]], 0.055, { sides: 5, color: PIGMENT.ochre, kind: 'wood', line: 'thin' });
  for (let i = 1; i < 21; i++) { const t = i / 21, y = lerp(a[1], b[1], t) - 0.12 * Math.sin(t * Math.PI), x = lerp(a[0], b[0], t), z = lerp(a[2], b[2], t); g.rod([x - w * 1.25, y, z], [x + w * 1.25, y + 0.03, z], 0.035, { sides: 4, color: mix(PIGMENT.ochre, '#7a5a34', 0.35), kind: 'wood', line: 'thin' }); }
  // ---- sandals of everybody who came this way and is still here
  const p0: V3 = [17.0, 4.6, -5.7], p1: V3 = [24.4, 4.9, -3.6], sag = (t: number): V3 => [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t) - 0.9 * Math.sin(t * Math.PI), lerp(p0[2], p1[2], t) + 0.2];
  for (const p of [p0, p1]) g.rod([p[0], -0.4, p[2]], [p[0] + 0.1, p[1] + 0.35, p[2]], 0.09, { sides: 6, color: '#6d5138', kind: 'wood', line: 'normal' });
  g.tube(Array.from({ length: 11 }, (_, i) => sag(i / 10)), 0.045, { sides: 4, color: '#cfb98a', kind: 'cloth', line: 'normal' });
  for (const [t, k, y] of [[0.13, 3.4, 0.2], [0.34, 4.2, -0.4], [0.52, 2.4, 0.5], [0.69, 3.8, 0.1], [0.88, 2.9, -0.3]] as const) sandals(g, sag(t), k, y);
  ctx.add(g);
}
