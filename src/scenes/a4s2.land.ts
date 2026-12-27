/**
 * IV-2, the plateau: two banks of old snow over dark rock, a river bed between them, the tarn at the edge, needle, fir, and the stone corner
 * where she is ten centimetres tall (everything there is modelled in centimetres: moss, pebbles, blades of grass, a feather, the print of a boot).
 */
import { land as landMass } from '../kit/stage/land';
import { clamp, curve, fbm2, hash3, mix, noise3, rng, scatter, smoothstep, TAU, type Col, type Part, type V2, type V3 } from '../kit/geo';
import { PIGMENT as P } from '../core/look-palette';
import { PAL } from '../kit/stage/palette';
import { Nature } from '../kit/nature';
import type { SceneCtx } from '../core/scene';
import { GROUP, LGeo } from './a4s2.light';
import { BED, FIR, ground, NEEDLE, riverX, SPAWN, STONES, TARN } from './a4s2.plan';

export const SNOW = '#f1f4f8', SNOW2 = '#dde6ef', ROCK = '#6a7079', ROCK2 = '#4a4f59';
const pal = PAL.steles;
const H = (a: number, b: number, s = 7) => hash3(a, b, 3, s);

/** Outline of a bank: the edge of the plateau cut along the river, and the bay where the tarn lies. */
function bank(side: 'west' | 'east'): V2[] {
  const zs = [-12.6, -10, -7.6, -5.2, -3, -1, 0.8, 2.6, 4.4, 6.4, 8.4, 10.6, 12.8, 15.0, 17.2], k = side === 'west' ? -1 : 1, shore: V2[] = zs.map((z) => [riverX(z) + (k * BED) / 2, z]);
  if (side === 'west') return [[-34, -11], [-22, -12.4], ...shore, [-20, 17.4], [-34, 16]];
  return [...shore.reverse(), [-2, -13.6], [6, -12.4], [13, -13.2], [19.6, -10.6], [23.8, -5.4], [24.8, 1.1], [20.4, 1.25], [16.8, 1.2], [14.0, 1.9], [12.75, 3.6], [13.5, 5.4], [16.4, 6.2], [20.6, 6.1], [24.8, 6.4], [23.6, 13.8], [10, 17.6], [-1, 17.2]];
}
/** One bank after the other, so that no picture waits for both. */
export function buildLand(g: LGeo, ch: { ground: number; river: number; water: number }, side: 'west' | 'east'): void {
  const tint = (x: number, z: number, c: Col): Col => { const w = 0.5 + 0.5 * fbm2(x * 0.23 + 9, z * 0.31, 3, 11); return mix(mix(SNOW, SNOW2, smoothstep(0.35, 0.8, w)), c, 0); };
  g.on(GROUP[side], () => {
    const l = landMass(g, bank(side), { y: 0, pal, color: SNOW, color2: SNOW2, relief: 0, bump: ground, tint, word: ch.ground, seed: side === 'west' ? 4 : 9, drop: 7, cell: 1.0, step: 0.42, view: [0, 1], sideColor: ROCK, line: true, side: (x, z) => (Math.abs(x - riverX(z)) < 0.75 || (x > 12.3 && x < 25.2 && z > 0.9 && z < 6.6) ? 'cut' : 'rock') });
    hare(g, side, l.id, ch.ground);
  });
  if (side === 'west') return;
  // the bed of the tarn. While it is full nobody can see it: it is a tea bowl, as big as a lake, that somebody has mended with gold
  g.on(GROUP.east, () => {
    const [cx, cz] = TARN.at, wob = (a: number): number => 1 + 0.06 * fbm2(Math.cos(a) * 2, Math.sin(a) * 2, 3, 4);
    /** a = round it, r = 0 the middle .. 1 the rim */
    const at = (a: number, r: number, up = 0): V3 => { const w = wob(a); return [cx + Math.cos(a) * (TARN.rx + 0.7) * r * w, -1.25 * smoothstep(1.02, 0.55, r) - 0.10 + up, cz + Math.sin(a) * (TARN.rz + 0.55) * r * w]; };
    g.sheet(44, 12, (u, v) => at(u * TAU, 1 - v), { closedU: true, color: '#2c5f55', kind: 'paper', word: ch.water, line: 'thin' }).tint((x, y, z) => { const r = Math.hypot((x - cx) / (TARN.rx + 0.7), (z - cz) / (TARN.rz + 0.55)), drip = 0.05 * Math.sin(Math.atan2(z - cz, x - cx) * 11) + 0.03 * Math.sin(Math.atan2(z - cz, x - cx) * 27 + 1); return r > 0.93 ? '#7a6444' : r > 0.80 + drip ? '#5b8a76' : y < -1.30 ? '#173b46' : r < 0.60 ? '#1f4c50' : undefined; }).flip();
    // its lip. It has been round the lake all the time, and nobody has thought of a cup
    g.tube(Array.from({ length: 56 }, (_, i): V3 => { const p = at((i / 56) * TAU, 0.985); return [p[0], 0.035, p[2]]; }), 0.085, { closed: true, sides: 6, color: '#8d7450', kind: 'paper', word: ch.water, line: 'normal' });
    // waves painted on the wall that one sees: two rows of scales, as on old tea bowls
    for (const [row, r0, h] of [[0, 0.74, 0.115], [1, 0.655, 0.085]] as const) for (let i = 0; i < 9; i++) { const m = Math.PI * (1.09 + 0.82 * ((i + (row ? 0.5 : 0)) / 9 + 0.05)); if (m > Math.PI * 1.95) continue; for (const k of [1, 0.55]) g.tube(Array.from({ length: 9 }, (_, j): V3 => { const q = (j / 8) * Math.PI; return at(m - Math.cos(q) * 0.128 * k, r0 + Math.sin(q) * h * k, 0.02); }), 0.024, { sides: 4, color: '#9fb8ae', kind: 'paper', word: ch.water, line: 'thin' }); }
    // the seam: from the rim right through the middle, with two small ones
    const seam = (p: readonly (readonly [number, number])[], w: number): void => { g.tube(p.map(([a, r]) => at(a * Math.PI, r, 0.03)), (t) => w * (1 - 0.35 * t), { sides: 5, color: '#c98208', kind: 'paper', word: ch.water, line: 'normal' }); };
    seam([[1.40, 1.0], [1.43, 0.90], [1.385, 0.80], [1.42, 0.71], [1.37, 0.60], [1.40, 0.44], [1.30, 0.26], [1.42, 0.10], [0.30, 0.10], [0.36, 0.30], [0.29, 0.50], [0.33, 0.68]], 0.10); seam([[1.385, 0.80], [1.49, 0.75], [1.52, 0.67], [1.60, 0.62], [1.62, 0.52]], 0.07); seam([[1.37, 0.60], [1.26, 0.57], [1.21, 0.64], [1.13, 0.66]], 0.06);
  });
}

/**
 * A hare has come over the snow, over the brook and up to the hill, and there the tracks end. Whoever looks at the moon knows where he is.
 * Prints as a hare really leaves them: two short ones behind each other, then the two long ones side by side in front.
 */
const HARE: readonly V3[] = [[-16.4, 0, 3.9], [-14.2, 0, 5.0], [-11.6, 0, 5.45], [-9.6, 0, 5.35], [-7.6, 0, 5.2], [-5.4, 0, 4.7], [-3.2, 0, 3.7], [-1.2, 0, 2.3], [0.8, 0, 1.2], [2.6, 0, 0.5], [4.4, 0, -0.4]];
function hare(g: LGeo, side: 'west' | 'east', id: number, word: number): void {
  const p = curve(HARE, 160); let way = 0, next = 0.2, n = 0;
  const print = (x: number, z: number, a: number, l: number, w: number): void => { const c = Math.cos(a), s = Math.sin(a), y = ground(x, z) + 0.014; g.sheet(9, 1, (u, v) => { const t = u * TAU, r = 1 - v, q = Math.cos(t) * l * r, o = Math.sin(t) * w * r; return [x + q * c - o * s, y, z + q * s + o * c]; }, { closedU: true, color: '#6d84b8', kind: 'cloth', word, line: 'thin', id }).flip(); };
  for (let i = 1; i < p.length; i++) {
    const dx = p[i][0] - p[i - 1][0], dz = p[i][2] - p[i - 1][2], d = Math.hypot(dx, dz); way += d; if (way < next) continue;
    next = way + 1.02 + 0.22 * H(n, 1); const [x, , z] = p[i], a = Math.atan2(dz, dx) + 0.12 * (H(n++, 2) - 0.5), c = Math.cos(a), s = Math.sin(a), at = (f: number, o: number): [number, number] => [x + f * c - o * s, z + f * s + o * c];
    if (Math.abs(x - riverX(z)) < BED / 2 + 0.34 || (x < riverX(z)) !== (side === 'west')) continue; // over the brook he jumps
    print(...at(0.24, 0.17), a + 0.12, 0.150, 0.075); print(...at(0.20, -0.17), a - 0.12, 0.150, 0.075); print(...at(-0.10, 0.03), a, 0.072, 0.066); print(...at(-0.34, -0.03), a, 0.072, 0.066); // broad: from here everything on the ground looks flat
  }
}

/** Rocks, the needle, the fir, grass. Returns the Nature that holds the strokes. Little of it: the moon needs room. */
export function buildScenery(ctx: SceneCtx, g: LGeo, ch: { ground: number; stone: number; tree: number }): Nature {
  const n = new Nature(ctx, { seed: 5, season: 'winter', ground, word: ch.ground }); n.g = g; const r = rng(12);
  // the needle: shards of rock that lean on each other, the longest one alone against the stars
  g.on(GROUP.east, () => {
    const [x, h, z] = NEEDLE;
    g.group(() => {
      const shard = (dx: number, dz: number, hh: number, w: number, lx: number, seed: number, col: Col): Part => g.lathe([[w * 1.05, -0.4], [w, hh * 0.10], [w * 0.86, hh * 0.38], [w * 0.64, hh * 0.62], [w * 0.40, hh * 0.82], [w * 0.13, hh * 0.965], [0, hh]], { sides: 7, color: col, kind: 'rock', word: ch.stone, crease: 16 })
        .warp((p) => { const t = Math.max(0, p[1] / hh); p[0] += lx * t * t * hh * 0.12 + 0.17 * w * noise3(p[0] * 0.9 / w, p[1] * 0.75, p[2] * 0.9 / w, seed); p[2] += 0.17 * w * noise3(p[0] / w + 9, p[1] * 0.7, p[2] / w, seed + 1); }).smooth(14).rotY(seed * 1.3).move(dx, 0, dz).shade(0.45, 1);
      shard(0.12, -0.05, h, 1.02, 0.25, 3, ROCK); shard(-0.78, 0.18, h * 0.66, 0.78, -0.55, 5, ROCK2); shard(0.86, 0.10, h * 0.47, 0.74, 0.60, 7, ROCK2); shard(0.18, 0.72, h * 0.31, 0.72, 0.1, 9, ROCK); shard(-1.42, 0.45, h * 0.27, 0.55, -0.9, 11, ROCK); shard(1.52, 0.42, h * 0.19, 0.52, 0.9, 13, ROCK2);
    }, { line: 'normal' }).move(x, ground(x, z), z);
  });
  // the fir
  g.on(GROUP.east, () => { n.fir([FIR[0], FIR[2]], { h: FIR[1], snow: 0.9, seed: 3, word: ch.tree }); });
  // three rocks far, three near, and two old stones that nobody can read any more: they lean towards each other, like friends
  g.on(GROUP.east, () => {
    for (const [x, z, s, f] of [[13.4, -11.4, 1.5, 'crag'], [15.6, -11.0, 0.7, 'boulder'], [-1.4, -12.2, 0.8, 'boulder'], [21.6, -5.6, 1.4, 'crag'], [6.2, 8.4, 0.95, 'boulder'], [7.7, 8.9, 0.45, 'boulder'], [14.2, 0.6, 0.62, 'boulder'], [15.0, 0.9, 0.3, 'boulder'], [13.2, 6.9, 0.36, 'slab'], [21.0, 7.3, 0.8, 'boulder']] as const) n.rock([x, z], { r: s, form: f, moss: 0, color: ROCK, word: ch.stone });
    for (const [x, z, h, w, t] of [[17.6, -9.3, 3.3, 0.62, -0.13], [19.2, -8.7, 2.5, 0.60, 0.17]] as const) menhir(g, [x, ground(x, z), z], h, w, t, ch.stone, x + z);
  });
  g.on(GROUP.west, () => {
    for (const [x, z, s, f] of [[-17.6, -10.4, 1.25, 'crag'], [-15.9, -9.7, 0.55, 'boulder'], [-15.4, 6.4, 1.0, 'crag'], [-22, -4, 1.4, 'crag'], [-19.5, 7.6, 1.2, 'crag']] as const) boulder(g, x, z, s, f === 'crag' ? 1.35 : 0.85, ch.stone, x + z);
    menhir(g, [-20.4, 0, -6.6], 2.9, 0.6, 0.08, ch.stone, 3);
  });
  // dry grass looks out of the snow, in families
  for (const [x, z, k] of [[-5.2, 6.6, 3], [5.2, 7.7, 3], [0.6, 7.6, 2], [12.2, 7.6, 3], [16.2, 0.2, 2], [-6.9, -4.2, 3], [13.6, -8.6, 3], [0.8, -10.2, 3], [7.8, -10.6, 2]] as const) for (let i = 0; i < k; i++) n.tuft([x + r.range(-0.7, 0.7), z + r.range(-0.4, 0.4)], { h: r.range(0.34, 0.62), blades: 7, colors: ['#7d775a', '#9a9270'], word: ch.ground });
  return n;
}
/** A rock that rides with its bank: no loose brush strokes on it. */
function boulder(g: LGeo, x: number, z: number, r: number, tall: number, word: number, seed: number): Part {
  return g.lathe([[r * 1.0, -0.3], [r * 1.06, r * 0.18 * tall], [r * 0.98, r * 0.62 * tall], [r * 0.74, r * 1.05 * tall], [r * 0.34, r * 1.30 * tall], [0, r * 1.36 * tall]], { sides: 9, color: ROCK, kind: 'rock', word, crease: 20 }).scale(1.12, 1, 0.8).noise(0.24 * r, 0.9 / r, seed).smooth(20).rotY(H(seed, 2) * 6).move(x, ground(x, z), z).shade(0.45, 1);
}
/** A blank standing stone, older than the others. */
export function menhir(g: LGeo, at: V3, h: number, w: number, lean: number, word: number, seed: number): Part {
  return g.lathe([[w * 1.02, -0.2], [w, h * 0.12], [w * 0.92, h * 0.5], [w * 0.78, h * 0.82], [w * 0.46, h * 0.97], [0, h]], { sides: 10, color: ROCK, kind: 'rock', word, crease: 26 }).scale(1, 1, 0.55).noise(0.13 * w * 2, 1.6 / Math.max(w, 0.2), seed).smooth(26).shade(0.55, 1).rotZ(lean).rotY(H(seed, 1) * 0.8 - 0.4).at(at);
}
/** Blades of dry grass, solid, so that they ride with their bank: x, z, height, how many, colour. */
function grass(g: LGeo, x: number, z: number, h: number, n: number, col: Col, word: number, seed: number, wide = 0.022, line: 'thin' | 'normal' = 'thin'): void {
  g.group(() => {
    for (let i = 0; i < n; i++) {
      const a = H(i, seed) * TAU, k = 0.55 + 0.45 * H(i, seed + 3), L = h * k, bend = (H(i, seed + 5) - 0.42) * L * 0.95, dir = Math.cos(a) * 0.35, x0 = (H(i, seed + 7) - 0.5) * h * 0.30, z0 = (H(i, seed + 9) - 0.5) * h * 0.12;
      g.sheet(1, 7, (u, v) => { const w = wide * h * 2.2 * (1 - v) ** 0.7 * (0.55 + 0.45 * Math.min(1, v * 5)); return [x0 + bend * v * v + (u - 0.5) * w, L * v * (1 - 0.10 * v * v * Math.abs(bend / L)), z0 + dir * L * 0.4 * v * v]; }, { double: true, color: mix(col, '#c9bd8c', 0.35 * H(i, seed + 11)), kind: 'straw', line }).shade(0.55, 1);
    }
  }, { word }).move(x, 0, z);
}
/** The corner seen by somebody ten centimetres tall: moss like hills, grass like trees. Later it is what stands round her boots. */
export function buildCorner(g: LGeo, ch: { ground: number; stone: number; green: number }): void {
  const r = rng(31), free = (x: number, z: number, m: number) => Math.abs(x - riverX(z)) > BED / 2 + 0.03 && !Object.values(STONES).some((s) => Math.hypot(s.at[0] - x, s.at[1] - z) < s.w * 0.62 + m) && Math.hypot(x - SPAWN[0], z - SPAWN[1]) > 0.35;
  const side = (x: number) => (x < riverX(2.6) ? GROUP.west : GROUP.east), area: V2[] = [[-12.9, 0.9], [-6.4, 0.9], [-6.4, 4.0], [-12.9, 4.0]];
  // pebbles along the water, and only a few elsewhere
  for (const [x, z] of scatter(area, 46, 0.12, r, (a, b) => !free(a, b, 0.02) || (Math.abs(a - riverX(b)) > 0.60 && r() > 0.10))) { const s = r.range(0.014, 0.048); g.on(side(x), () => { g.ico(s, 1, { color: r.pick(['#a7a294', '#8d9099', '#c1bcae']), kind: 'stone', word: ch.stone }).noise(s * 0.35, 9 / s * 0.05, z).scale(1.25, 0.72, 1).move(x, s * 0.3, z); }); }
  // cushions of moss, as big as hills
  for (const [x, z, s] of [[-11.95, 1.40, 0.19], [-11.62, 1.22, 0.12], [-10.30, 1.55, 0.15], [-10.02, 1.40, 0.08], [-8.35, 1.42, 0.15], [-7.15, 1.40, 0.20], [-6.75, 3.55, 0.13], [-12.45, 3.62, 0.17]] as const) g.on(side(x), () => { g.group(() => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + z, q = s * (i ? 0.55 : 0.8); g.sphere(q, { seg: 10 }).scale(1.15, 0.62, 1).noise(q * 0.16, 1.4 / q).move(i ? Math.cos(a) * s * 0.6 : 0, q * 0.12, i ? Math.sin(a) * s * 0.42 : 0); } }, { color: mix(P.moss, P.malachite, r()), kind: 'cloth', word: ch.green, oneId: true, line: 'thin' }).tint((_x, y) => mix(P.pine, P.willow, clamp(y / (s * 0.6), 0, 1))).move(x, 0, z); });
  // grass as high as houses
  g.on(GROUP.west, () => { grass(g, -11.72, 1.18, 0.60, 5, '#5f5a38', ch.green, 1); grass(g, -10.36, 1.32, 0.44, 4, '#5f5a38', ch.green, 2); });
  g.on(GROUP.east, () => { grass(g, -8.55, 1.15, 0.40, 4, '#5f5a38', ch.green, 5); grass(g, -6.55, 1.05, 0.70, 6, '#5f5a38', ch.green, 6); });
  // the leaf she came in under hangs over the corner of the picture like the eaves of a house
  g.on(GROUP.corner, () => { canopy(g, [-11.86, 1.10, 2.95], 0.62, ch.green); });
}
/** A maple leaf on its stalk, seen from below by somebody very small. */
function canopy(g: LGeo, at: V3, R: number, word: number): void {
  const LOBE = [1, 0.93, 0.70, 0.40], pts: V2[] = [[0.02 * R, -0.10 * R]], add = (a: number, r: number) => { pts.push([Math.sin(a) * r * R, Math.cos(a) * r * R]); };
  for (let i = 3; i >= -3; i--) { const L = LOBE[Math.abs(i)], a = i * 0.80; add(a + 0.38, 0.30); add(a + 0.20, 0.52 * L + 0.05); add(a + 0.24, 0.64 * L); add(a + 0.08, 0.80 * L); add(a + 0.10, 0.88 * L); add(a, 1.0 * L); add(a - 0.10, 0.88 * L); add(a - 0.08, 0.80 * L); add(a - 0.24, 0.64 * L); add(a - 0.20, 0.52 * L + 0.05); }
  add(-3 * 0.80 - 0.38, 0.30); pts.push([-0.02 * R, -0.10 * R]);
  g.group(() => {
    g.plate(pts, 0.006, { color: '#b0602c', kind: 'cloth', line: 'bold' }).cuts(7, 'x').cuts(7, 'y').warp((p) => { const d = Math.hypot(p[0], p[1]) / R; p[2] += 0.16 * R * d * d - 0.05 * R * Math.sin(p[0] / R * 5 + 1) * d; }).tint((x, y) => mix('#93481f', '#dd9443', smoothstep(0.1, 0.95, Math.hypot(x, y) / R)));
    for (let i = -3; i <= 3; i++) { const L = LOBE[Math.abs(i)] * 0.90 * R, a = i * 0.80, q = (k: number): V3 => { const x = Math.sin(a) * L * k, y = Math.cos(a) * L * k, d = Math.hypot(x, y) / R; return [x, y, 0.16 * R * d * d - 0.05 * R * Math.sin((x / R) * 5 + 1) * d + 0.008]; }; g.tube([q(0), q(0.25), q(0.5), q(0.75), q(1)], (t) => 0.0062 * (1 - 0.7 * t), { sides: 4, color: '#f0c882', line: 'thin' }); }
    g.tube(curve([[0, 0, 0.004], [0.03 * R, -0.35 * R, 0.02], [-0.05 * R, -0.8 * R, 0.05], [-0.25 * R, -1.3 * R, 0.05]], 10), (t) => 0.010 + 0.004 * t, { sides: 6, color: '#7a3a22' });
  }, { word }).rotZ(-2.62).rotX(0.30).rotY(0.18).at(at);
}
