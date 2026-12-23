/**
 * IV-2, the plateau: two banks of old snow over dark rock, a river bed between them, the tarn at the edge, needle, fir, wind bell, and the stone corner
 * where she is ten centimetres tall (everything there is modelled in centimetres: moss, pebbles, blades of grass, a feather, the print of a boot).
 */
import { land as landMass } from '../kit/stage/land';
import { clamp, curve, fbm2, hash3, lerp, mix, noise2, noise3, rng, scatter, smoothstep, TAU, type Col, type Part, type V2, type V3 } from '../kit/geo';
import { INK, PALETTE, PIGMENT as P } from '../core/look-palette';
import { PAL } from '../kit/stage/palette';
import { Nature } from '../kit/nature';
import type { SceneCtx } from '../core/scene';
import { GROUP, LGeo } from './a4s2.light';
import { BED, BELL, EDGE, FIR, ground, HILL, NEEDLE, PIVOT, riverX, STONES, TARN } from './a4s2.plan';

export const SNOW = '#f1f4f8', SNOW2 = '#dde6ef', ROCK = '#6a7079', ROCK2 = '#4a4f59';
const pal = PAL.steles;
const H = (a: number, b: number, s = 7) => hash3(a, b, 3, s);

/** Outline of a bank: the edge of the plateau cut along the river, and the bay where the tarn lies. */
function bank(side: 'west' | 'east'): V2[] {
  const zs = [-12.6, -10, -7.6, -5.2, -3, -1, 0.8, 2.6, 4.4, 6.4, 8.4, 10.6, 12.8], k = side === 'west' ? -1 : 1, shore: V2[] = zs.map((z) => [riverX(z) + (k * BED) / 2, z]);
  if (side === 'west') return [[-34, -11], [-22, -12.4], ...shore, [-20, 12.6], [-34, 11]];
  return [...shore.reverse(), [-2, -13.6], [6, -12.4], [13, -13.2], [18.6, -9.8], [20.6, -4], [20, 1.4], [15.6, 1.55], [12, 1.5], [9.2, 2.2], [7.95, 3.9], [8.7, 5.7], [11.6, 6.5], [15.8, 6.4], [20, 6.7], [18.4, 10.6], [8, 13], [-1, 12.4]];
}
export function buildLand(g: LGeo, ch: { ground: number; river: number; water: number }): void {
  const tint = (x: number, z: number, c: Col): Col => { const w = 0.5 + 0.5 * fbm2(x * 0.23 + 9, z * 0.31, 3, 11); return mix(mix(SNOW, SNOW2, smoothstep(0.35, 0.8, w)), c, 0); };
  for (const side of ['west', 'east'] as const) g.on(GROUP[side], () => {
    landMass(g, bank(side), { y: 0, pal, color: SNOW, color2: SNOW2, relief: 0, bump: ground, tint, word: ch.ground, seed: side === 'west' ? 4 : 9, drop: 7, cell: 1.0, step: 0.42, view: [0, 1], sideColor: ROCK, line: true, side: (x, z) => (Math.abs(x - riverX(z)) < 0.75 || (x > 7.5 && x < 20.4 && z > 1.2 && z < 6.8) ? 'cut' : 'rock') });
  });
  // the bed of the tarn: a dark bowl with mud at the bottom
  g.on(GROUP.east, () => {
    const [cx, cz] = TARN.at;
    g.sheet(28, 7, (u, v) => { const a = u * TAU, r = 1 - v, w = 1 + 0.06 * fbm2(Math.cos(a) * 2, Math.sin(a) * 2, 3, 4); return [cx + Math.cos(a) * (TARN.rx + 0.7) * r * w, -1.25 * smoothstep(1.02, 0.55, r) - 0.10, cz + Math.sin(a) * (TARN.rz + 0.55) * r * w]; }, { closedU: true, color: '#59606a', kind: 'ground', word: ch.water, line: 'thin' }).tint((x, y) => (y < -1.05 ? '#5a4a3e' : y < -0.6 ? '#646b70' : undefined));
  });
}

/** Stones, drifts, dwarf pine and grass. Returns the Nature that holds the strokes. */
export function buildScenery(ctx: SceneCtx, g: LGeo, ch: { ground: number; stone: number; tree: number }): Nature {
  const n = new Nature(ctx, { seed: 5, season: 'winter', ground, word: ch.ground }); n.g = g; const r = rng(12);
  // the needle: slabs leaning on each other, thinner and thinner
  g.on(GROUP.east, () => {
    const [x, h, z] = NEEDLE;
    g.group(() => {
      g.lathe([[1.25, -0.2], [1.05, 0.5], [0.86, 1.6], [0.80, 2.6], [0.62, 3.7], [0.60, 4.6], [0.42, 5.7], [0.40, 6.6], [0.22, 7.7], [0.10, h], [0, h]], { sides: 9, color: ROCK, kind: 'rock', word: ch.stone, crease: 20 }).warp((p) => { const t = p[1] / h; p[0] += 0.35 * Math.sin(t * 3.1) + 0.16 * noise3(p[0] * 1.3, p[1] * 0.8, p[2] * 1.3, 4); p[2] += 0.18 * noise3(p[0] * 1.2 + 9, p[1] * 0.7, p[2], 5); }).smooth(22).shade(0.55, 1);
      for (const [dx, dz, hh, w] of [[-0.95, 0.35, 2.6, 0.55], [0.9, 0.45, 1.7, 0.6], [0.35, 0.75, 1.0, 0.7]] as const) g.lathe([[w, -0.2], [w * 0.9, hh * 0.4], [w * 0.55, hh * 0.85], [0.05, hh]], { sides: 7, color: ROCK2, kind: 'rock', word: ch.stone }).noise(0.14, 1.4, hh).smooth(24).move(dx, 0, dz).shade(0.5, 1);
    }, { line: 'normal' }).move(x, ground(x, z), z);
  });
  // the fir
  g.on(GROUP.east, () => { n.fir([FIR[0], FIR[2]], { h: FIR[1], snow: 0.9, seed: 3, word: ch.tree }); });
  // boulders along the edges, and blank old stones: nobody remembers what they said
  g.on(GROUP.east, () => {
    for (const [x, z, s, f] of [[-7.8, -11.4, 1.0, 'crag'], [2.6, -12.2, 0.9, 'boulder'], [12.8, -11.6, 1.3, 'crag'], [17.2, -8.4, 1.1, 'boulder'], [18.4, -1.6, 1.2, 'crag'], [16.6, 1.7, 0.7, 'boulder'], [17.4, 6.3, 0.9, 'boulder'], [15.4, 6.9, 0.45, 'boulder'], [8.0, 2.3, 0.42, 'boulder'], [8.9, 6.4, 0.5, 'boulder'], [11.4, 7.1, 0.34, 'slab'], [-1.6, 8.7, 0.7, 'boulder'], [3.4, 9.2, 1.0, 'crag'], [-6.6, 8.9, 0.9, 'boulder']] as const) n.rock([x, z], { r: s, form: f, moss: 0, color: ROCK, word: ch.ground });
    for (const [x, z, h, w, t] of [[-0.6, -11.6, 3.2, 0.5, 0.05], [10.6, -11.2, 2.4, 0.55, -0.08], [14.8, -9.4, 3.5, 0.6, 0.04], [17.6, -5.2, 2.7, 0.55, -0.05], [-6.9, 6.4, 1.5, 0.4, 0.09]] as const) menhir(g, [x, ground(x, z), z], h, w, t, ch.stone, x + z);
  });
  g.on(GROUP.west, () => {
    for (const [x, z, s, f] of [[-13.4, -10.8, 1.2, 'crag'], [-16.5, -7.6, 0.9, 'boulder'], [-14.4, 7.8, 1.1, 'crag'], [-18, 3.2, 0.8, 'boulder'], [-21, -4, 1.4, 'crag'], [-19.5, 7.6, 1.2, 'crag']] as const) n.rock([x, z], { r: s, form: f, moss: 0, color: ROCK, word: ch.ground });
    menhir(g, [-13.2, 0, -4.6], 2.9, 0.55, 0.06, ch.stone, 3); menhir(g, [-17.4, 0, -1.6], 2.0, 0.5, -0.1, ch.stone, 8);
  });
  // drifts: long soft backs of snow where the wind drops it
  const drift = (x: number, z: number, w: number, d: number, h: number, yaw: number, grp: number) => g.on(grp, () => { g.sheet(14, 7, (u, v) => { const a = (u - 0.5) * 2, b = (v - 0.5) * 2, q = Math.max(0, 1 - a * a) * Math.max(0, 1 - b * b); return [a * w, h * Math.pow(q, 0.8) * (1 + 0.25 * noise2(a * 2 + x, b)) - 0.05, b * d + 0.35 * d * Math.sin(a * 2)]; }, { color: SNOW, kind: 'snow', word: ch.ground, line: 'thin' }).flip().rotY(yaw).move(x, ground(x, z), z); });
  for (const [x, z, w, d, h, y] of [[-4.6, 7.6, 2.6, 0.9, 0.4, 0.2], [4.4, 7.3, 3.0, 0.8, 0.36, -0.15], [-3.2, -9.9, 2.8, 0.8, 0.5, 0.1], [13.6, -8.2, 2.4, 0.8, 0.5, -0.3], [16.2, -3.4, 1.7, 0.7, 0.4, 0.5], [0.2, 4.6, 1.8, 0.5, 0.18, 0.1]] as const) drift(x, z, w, d, h, y, GROUP.east);
  for (const [x, z, w, d, h, y] of [[-13.6, 5.2, 2.2, 0.8, 0.4, 0.2], [-16.4, -4.2, 2.6, 0.9, 0.5, -0.2]] as const) drift(x, z, w, d, h, y, GROUP.west);
  void clamp; void curve; void lerp; void H; void PIVOT; void HILL; void P; void INK; void PALETTE; void scatter; void EDGE;
  for (const [x, z] of scatter([[-6, 8.6], [15, 8.6], [15, 7], [6, 6.6], [0, 5], [-6, 6]], 14, 1.2, r)) n.tuft([x, z], { h: 0.34, blades: 6, colors: ['#8a8468', '#a59d7c'], word: ch.ground });
  for (const [x, z] of scatter([[-7.6, -4], [-7.6, -10.5], [16, -10], [16, -6], [12, -7], [-1, -7]], 16, 1.4, r)) n.tuft([x, z], { h: 0.4, blades: 6, colors: ['#8a8468', '#a59d7c'], word: ch.ground });
  bell(g, ch.ground);
  return n;
}
/** A blank standing stone, older than the others. */
export function menhir(g: LGeo, at: V3, h: number, w: number, lean: number, word: number, seed: number): Part {
  return g.lathe([[w * 1.02, -0.2], [w, h * 0.12], [w * 0.92, h * 0.5], [w * 0.78, h * 0.82], [w * 0.46, h * 0.97], [0, h]], { sides: 10, color: ROCK, kind: 'rock', word, crease: 26 }).scale(1, 1, 0.55).noise(0.13 * w * 2, 1.6 / Math.max(w, 0.2), seed).smooth(26).shade(0.55, 1).rotZ(lean).rotY(H(seed, 1) * 0.8 - 0.4).at(at);
}
/** The wind bell on its bent post (S8). The bell itself swings: a prop, made in the scene. */
function bell(g: LGeo, word: number): void {
  const [x, z] = BELL;
  g.on(GROUP.east, () => {
    g.group(() => { g.tube(curve([[0, -0.2, 0], [0.02, 0.9, 0], [0.06, 1.55, 0], [0.24, 1.82, 0], [0.52, 1.80, 0]], 14), (t) => 0.055 * (1 - 0.45 * t), { sides: 7, color: P.barkDeep, kind: 'wood', word, line: 'normal' }); }).move(x, ground(x, z), z);
    g.ico(0.3, 2, { color: ROCK, kind: 'stone', word }).noise(0.08, 4).scale(1.1, 0.5, 0.9).move(x, ground(x, z), z);
  });
}

/** The corner seen by somebody ten centimetres tall. Its own mesh: it is only looked at while the world is big. */
export function buildCorner(g: LGeo, n: Nature, ch: { ground: number; stone: number; green: number }): void {
  const r = rng(31), free = (x: number, z: number, m: number) => Math.abs(x - riverX(z)) > BED / 2 + 0.03 && !Object.values(STONES).some((s) => Math.hypot(s.at[0] - x, s.at[1] - z) < s.w * 0.62 + m) && Math.hypot(x + 11.2, z - 3.42) > 0.35;
  const side = (x: number) => (x < riverX(2.6) ? GROUP.west : GROUP.east), area: V2[] = [[-12.9, 0.9], [-6.6, 0.9], [-6.6, 4.3], [-12.9, 4.3]];
  // pebbles and gravel along the bed, thicker towards the water
  for (const [x, z] of scatter(area, 90, 0.10, r, (a, b) => !free(a, b, 0.02) || (Math.abs(a - riverX(b)) > 0.62 && r() > 0.22))) { const s = r.range(0.012, 0.045); g.on(side(x), () => { g.ico(s, 1, { color: r.pick(['#a7a294', '#8d9099', '#c1bcae']), kind: 'stone', word: ch.stone }).noise(s * 0.35, 9 / s * 0.05, z).scale(1.25, 0.72, 1).move(x, s * 0.3, z); }); }
  // cushions of moss, as big as hills
  for (const [x, z, s] of [[-11.62, 1.45, 0.17], [-11.2, 1.28, 0.12], [-10.35, 1.75, 0.13], [-12.45, 1.9, 0.2], [-12.3, 3.6, 0.15], [-10.35, 3.75, 0.09], [-8.2, 1.5, 0.14], [-7.3, 1.55, 0.2], [-8.0, 3.55, 0.12], [-7.1, 3.3, 0.16], [-8.85, 1.2, 0.1]] as const) g.on(side(x), () => { g.group(() => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + z, q = s * (i ? 0.55 : 0.8); g.sphere(q, { seg: 10 }).scale(1.15, 0.62, 1).noise(q * 0.16, 1.4 / q).move(i ? Math.cos(a) * s * 0.6 : 0, q * 0.12, i ? Math.sin(a) * s * 0.42 : 0); } }, { color: mix(P.moss, P.malachite, r()), kind: 'cloth', word: ch.green, oneId: true, line: 'thin' }).tint((_x, y) => mix(P.pine, P.willow, clamp(y / (s * 0.6), 0, 1))).move(x, 0, z); });
  // blades of grass as high as houses
  for (const [x, z, h, m] of [[-12.62, 3.2, 0.5, 6], [-11.75, 1.12, 0.42, 7], [-10.25, 1.3, 0.34, 5], [-12.0, 4.05, 0.3, 6], [-7.35, 3.9, 0.4, 6], [-7.0, 1.2, 0.46, 7], [-8.45, 1.05, 0.3, 4], [-10.62, 4.1, 0.26, 5]] as const) n.tuft([x, z], { h, blades: m, spread: h * 0.4, colors: ['#9a9468', '#b3a878', '#7d8a5c'], word: ch.green });
  // the leaf she comes in under, a feather, a twig: big as a roof, a boat, a fallen tree
  g.on(GROUP.west, () => { leafRoof(g, [-11.42, 0.0, 3.78], ch.green); feather(g, [-10.55, 0.012, 3.62], 0.62, ch.ground); });
  g.on(GROUP.east, () => { g.group(() => { g.tube(curve([[-0.42, 0.03, 0], [-0.12, 0.05, 0.03], [0.2, 0.035, -0.02], [0.46, 0.05, 0.04]], 14), (t) => 0.022 * (1 - 0.6 * t), { sides: 7 }).jitter(0.003); g.tube(curve([[0.05, 0.045, 0], [0.18, 0.09, 0.05], [0.24, 0.13, 0.08]], 6), (t) => 0.011 * (1 - 0.6 * t), { sides: 5 }); }, { color: P.bark, kind: 'wood', word: ch.ground }).rotY(-0.5).move(-7.35, 0, 3.0); });
  // the print of a boot in the snow: the same sole as hers, ten times as long
  g.on(GROUP.west, () => { bootPrint(g, [-10.55, 0.004, 3.32], 0.44, -0.5, ch.ground); });
}
function leafRoof(g: LGeo, at: V3, word: number): void {
  // a ginkgo leaf that has come a long way, standing on its edge like a lean-to
  const pts: V2[] = [[0.012, -0.02]], R = 0.36, n = 26; for (let i = 0; i <= n; i++) { const t = i / n, a = 1.18 - t * 2.36, r = R * (1 - 0.30 * Math.exp(-(((t - 0.5) / 0.035) ** 2)) + 0.022 * Math.sin(t * 41) - 0.05 * Math.abs(t - 0.5)); pts.push([Math.sin(a) * r, Math.cos(a) * r]); } pts.push([-0.012, -0.02]);
  g.group(() => {
    g.plate(pts, 0.005, { color: '#d9b45e', kind: 'cloth', line: 'normal' }).cuts(6, 'x').warp((p) => { p[2] += 0.9 * p[0] * p[0] + 0.03 * Math.sin(p[1] * 11 + p[0] * 5); }).tint((_x, y) => mix('#b98a3e', '#ecca7a', smoothstep(0.05, 0.36, y)));
    for (let i = -4; i <= 4; i++) { const a = i * 0.25; g.tube(curve([[0, 0, 0.006], [Math.sin(a) * 0.16, Math.cos(a) * 0.16, 0.9 * (Math.sin(a) * 0.16) ** 2 + 0.008], [Math.sin(a) * 0.32, Math.cos(a) * 0.32, 0.9 * (Math.sin(a) * 0.32) ** 2 + 0.008]], 8), 0.0022, { sides: 4, color: '#a87c3a', line: 'thin' }); }
    g.tube(curve([[0, 0, 0.002], [0.012, -0.13, 0.02], [0.05, -0.24, 0.06]], 8), 0.007, { sides: 5, color: '#a87c3a' });
  }, { word }).rotX(-0.86).rotY(0.62).move(at[0], at[1] + 0.13, at[2]);
}
function feather(g: LGeo, at: V3, len: number, word: number): void {
  g.group(() => {
    g.sheet(14, 4, (u, v) => { const t = u, w = (v - 0.5) * 2, half = len * 0.11 * Math.pow(Math.sin(Math.PI * clamp(t * 0.92 + 0.06, 0, 1)), 0.7) * (1 - 0.10 * Math.abs(Math.sin(t * 23)) * Math.abs(w)); return [(t - 0.5) * len, 0.02 + 0.05 * t * t * len + 0.018 * (1 - Math.abs(w)), w * half + 0.06 * len * Math.sin(t * 2.2)]; }, { color: '#e6ebf0', kind: 'cloth', double: true, line: 'normal' });
    g.tube(curve([[-0.62 * len, 0.012, -0.012], [-0.4 * len, 0.03, 0.03 * len], [0, 0.05, 0.05 * len], [0.46 * len, 0.055 + 0.04 * len, 0.055 * len]], 12), (t) => 0.007 * (1 - 0.7 * t), { sides: 5, color: '#cfc7b4' });
  }, { word }).rotY(0.42).at(at);
}
function bootPrint(g: LGeo, at: V3, len: number, yaw: number, word: number): void {
  const sole = (k: number): V2[] => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU, y = Math.cos(a), x = Math.sin(a), w = y > 0.1 ? 0.46 : y < -0.35 ? 0.36 : 0.32; return [x * w * len * 0.5 * k, y * len * 0.5 * k] as const; });
  g.group(() => {
    g.extrude(sole(1.06), 0.003, { color: '#c4d2e2', kind: 'matte', line: 'thin' }); g.extrude(sole(0.96), 0.005, { color: '#a9bbd3', kind: 'matte', line: 'thin' });
    for (let i = 0; i < 4; i++) g.extrude([[-0.15 * len, 0.30 * len - i * 0.075 * len], [0.15 * len, 0.30 * len - i * 0.075 * len], [0.15 * len, 0.27 * len - i * 0.075 * len], [-0.15 * len, 0.27 * len - i * 0.075 * len]], 0.008, { color: '#dbe5ef', kind: 'matte', line: 'thin' });
    g.extrude([[-0.10 * len, -0.26 * len], [0.10 * len, -0.26 * len], [0.10 * len, -0.38 * len], [-0.10 * len, -0.38 * len]], 0.008, { color: '#dbe5ef', kind: 'matte', line: 'thin' });
  }, { word }).rotY(yaw).at(at);
}
