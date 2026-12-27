/** Everything that grows in the garden, each plant with its four seasons in it. */
import { clamp, curve, lerp, noise2, rng, scatter, smoothstep, TAU, type Rng, type V2, type V3 } from '../kit/geo';
import type { Nature } from '../kit/nature';
import { limb, pad } from '../kit/nature/trees';
import { AT, LEDGE, TOP, WATER, inPond, isle, land, shore, wear, type Quarter } from './a4s1.data';
import { HALF_L, HALF_R, PAPER_L, PAPER_R, type Cards, type S4, type SeaShape as Shape, type SGeo, type SStrokes, type Zone } from './a4s1.season';
import { HALF } from './a4s1.signs';

export interface Kit { g: SGeo; s: SStrokes; c: Cards; n: Nature }
type Cols = readonly string[] | null;
const P = (x: number, y: number, z: number): V3 => [x, y, z];
const BARK = '#5b4038', BARK2 = '#6e5145';

/** Colours of a crown from its shaded foot to its lit top. */
export const LEAF = {
  cherry: [['#e79bb0', '#f0b6c4', '#f7ccd5', '#fbe1e4', '#fdf0ee'], ['#2f7d5a', '#418d60', '#5aa06a', '#78b478', '#9ac98a'], ['#a63d20', '#c65229', '#dc6d30', '#ea8c3c', '#f4ae52'], null] as S4<Cols>,
  maple: [['#e58fa8', '#efabbd', '#f7c6d1', '#fcdfe3', '#fff1ef'], ['#2c7a52', '#3f8f5e', '#62a769', '#88bd78'], ['#a8371e', '#ca4c26', '#de672c', '#ec8638', '#f5aa4a'], null] as S4<Cols>,
  gold: [['#eab4bf', '#f6d0d5', '#fce6e6', '#fff5f1', '#fffdf9'], ['#3f8a55', '#5b9f60', '#84b872'], ['#d58a26', '#e6a233', '#f0ba4a', '#f7d472', '#fbe6a0'], null] as S4<Cols>,
  plum: [['#f1dccf', '#f8ebe2', '#fdf6f0', '#fffdf9'], ['#4a9260', '#68a96e', '#8cbf80'], ['#d99a34', '#e8b24a', '#f3cb6c'], null] as S4<Cols>,
  bush: [['#c4506e', '#dd6f8a', '#ec93a6', '#f6bcc4'], ['#2a6d50', '#3d8458', '#5b9c66'], ['#8f3a28', '#b1522e', '#cc7038'], null] as S4<Cols>,
};

interface ClumpOpts { cols: S4<Cols>; shape: Shape | S4<Shape>; size: number; sizes?: S4<number>; count: number; id: number; zone: Zone; heart?: S4<string | null>; sway?: number; loose?: number; wait?: number }
/** One cloud of leaves: a dark heart that throws the shadow, leaves in depth over it, light ones on top, a few standing off the edge. */
export function clump(k: Kit, r: Rng, c: V3, rx: number, ry: number, rz: number, o: ClumpOpts): void {
  const tone = r(), w = o.wait ?? 0, heart = o.heart ?? (o.cols.map((x) => (x ? x[0] : null)) as unknown as S4<string | null>), any = heart.find((x) => x !== null) ?? '#777777';
  k.g.sea(k.g.group(() => pad(k.n, P(c[0], c[1] - ry * 0.12, c[2] - rz * 0.05), rx * 0.78, ry * 0.76, rz * 0.72, { color: any, id: o.id, lobes: r.int(5, 8), seed: r() * 9, amp: 0.24, low: 0.3, nu: 12 })), { c: heart, zone: o.zone, root: P(c[0], c[1] - ry * 0.4, c[2]), wait: clamp(w * 0.8, 0, 0.9), bare: false });
  for (let i = 0; i < o.count; i++) {
    const a = r() * TAU, y = r.range(-0.55, 1), e = Math.sqrt(Math.max(0, 1 - y * y)), far = r.chance(o.loose ?? 0.14), q = far ? r.range(1.02, 1.30) : Math.pow(r.range(0.45, 1), 0.45) * 1.03, x = Math.cos(a) * e, z = Math.sin(a) * e; if (z < -0.5) continue;
    const lift = Math.sin(a * 3 + tone * 20) * 0.10, hi = clamp((y * 0.5 + 0.5) * 0.66 + tone * 0.34 + r.bell() * 0.20, 0, 0.999), pick = (cs: Cols) => (cs ? cs[Math.floor(hi * cs.length)] : null);
    k.c.add(P(c[0] + x * rx * q, c[1] + (y + lift) * ry * q, c[2] + z * rz * q + 0.02), o.size * r.range(0.72, 1.28), { c: [pick(o.cols[0]), pick(o.cols[1]), pick(o.cols[2]), pick(o.cols[3])], shape: o.shape, ...(o.sizes ? { size: o.sizes } : {}), shade: clamp(0.42 + y * 0.42 + r.bell() * 0.25, 0.10, 1), rot: r() * TAU, thin: r() * 0.4, normal: P(x * 0.8, y * 0.8 + 0.45, z * 0.6 + 0.4), sway: o.sway ?? 0.35, id: o.id, zone: o.zone, wait: clamp(w + r() * 0.16, 0, 1) });
  }
}
/** Fine twigs, drawn with the brush; snow lies on them in winter. */
function twigs(k: Kit, r: Rng, at: V3, dir: V3, len: number, count: number): void {
  const l = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = P(dir[0] / l, dir[1] / l, dir[2] / l);
  for (let i = 0; i < count; i++) {
    const a = r.range(-0.9, 0.9), b = r.range(-0.4, 0.5), c = Math.cos(a), s = Math.sin(a), q = len * r.range(0.6, 1.15), e = P(d[0] * c - d[1] * s, d[1] * c + d[0] * s + 0.12, d[2] + b * 0.5);
    const p1 = P(at[0] + e[0] * q * 0.5, at[1] + e[1] * q * 0.5, at[2] + e[2] * q * 0.5), p2 = P(at[0] + e[0] * q + r.bell() * q * 0.12, at[1] + e[1] * q + q * 0.08, at[2] + e[2] * q);
    k.s.line([at, p1, p2], len * 0.055, { dark: 0.9, taper0: 0.02, taper1: 0.9, color: BARK, sway: 0.1 });
    k.s.line([p1, P(p1[0] + (p2[0] - p1[0]) * 0.4 + e[1] * q * 0.22 * r.sign(), p1[1] + q * 0.28, p1[2])], len * 0.032, { dark: 0.85, taper1: 0.9, color: BARK, sway: 0.1 });
    k.s.line([at, p1, p2].map((p) => P(p[0], p[1] + len * 0.03, p[2] + 0.02)), len * 0.055, { dark: 0.95, taper1: 0.5, taper0: 0.2, color: '#f6f9ff', tint: 1, sway: 0.1, sea: { c: [null, null, null, '#f6f9ff'], root: at } });
  }
}

export interface TreeOpts { h: number; cols: S4<Cols>; shape: S4<Shape>; leaf?: number; wide?: number; lean?: number; seed: number; layers?: number; count?: number; zone: Zone; fallen?: number; low?: number }
/** A garden tree: a few slender stems, foliage in floating layers, bare in winter. `at` = its foot. */
export function tree(k: Kit, at: V3, o: TreeOpts): void {
  const { g, s, c, n } = k, r = rng(o.seed * 131 + 7), h = o.h, wide = o.wide ?? 1, id = g.newId(), crown = g.newId(), R = h * 0.036, lean = o.lean ?? 0, sv = s.nv, cv = c.n;
  const put = (fn: () => void) => { const a = s.nv, b = c.n, part = g.group(fn); part.at(at); s.place(a, at, 0, 1); c.place(b, at, 0, 1); return part; };
  void sv; void cv;
  const S: V3[][] = [], tips: { p: V3; q: number }[] = []; let fork: V3 = P(0, 0, 0);
  g.sea(put(() => {
    const foot = limb(n, [P(0, -0.1, 0), P(h * 0.02, h * 0.10, 0), P(h * lean * 0.25, h * 0.24, 0)], R * 1.1, R * 0.84, { sides: 7, flare: 0.6, id, color: BARK, seg: 6 }); fork = foot[foot.length - 1];
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + r() * 0.8, l = R * r.range(2.2, 3.4); limb(n, [P(Math.cos(a) * R * 0.4, R * 1.4, Math.sin(a) * R * 0.4), P(Math.cos(a) * l, -R * 0.4, Math.sin(a) * l)], R * 0.5, R * 0.16, { sides: 5, color: BARK, id, ink: 0, seg: 3 }); }
    for (let i = 0; i < 3; i++) { const q = (i - 1) * 0.9 + r.bell() * 0.2, z = [-0.10, 0.12, -0.02][i] * h, top = P(fork[0] + (q * 0.20 * wide + lean * 0.6) * h, h * r.range(0.68, 0.80), z); S.push(limb(n, [fork, P(lerp(fork[0], top[0], 0.55) + q * h * 0.05, h * 0.42, z * 0.5), P(top[0] - q * h * 0.03, h * 0.58, z * 0.8), top], R * 0.64, R * 0.16, { sides: 6, id, color: BARK, seg: 8 })); }
    const M = o.layers ?? 13;
    for (let i = 0; i < M; i++) {
      const a = i * 2.39996 + r() * 0.6, e = Math.sqrt((i + 0.4) / M), y = 0.95 - 0.38 * e * e - 0.10 * (i % 3) * e + r.bell() * 0.04 - (o.low ?? 0) * e, p = P(fork[0] + lean * h * 0.55 + Math.cos(a) * e * h * 0.48 * wide, h * y, Math.sin(a) * e * h * 0.30), q = h * r.range(0.115, 0.17);
      let best = 1e9, from: V3 = fork; for (const l of S) { const w = l[Math.round(clamp((p[1] - h * 0.3) / (h * 0.55), 0.25, 0.9) * (l.length - 1))], d = Math.hypot(w[0] - p[0], w[2] - p[2]); if (d < best) { best = d; from = w; } }
      const tip = P(p[0], p[1] - q * 0.10, p[2]); limb(n, [from, P(lerp(from[0], p[0], 0.5), lerp(from[1], p[1], 0.7), lerp(from[2], p[2], 0.5)), tip], R * 0.27, R * 0.05, { sides: 4, id, color: BARK, seg: 4, ink: 0.5 });
      twigs(k, r, tip, P(p[0] - from[0], h * 0.1, p[2] - from[2]), q * 1.05, 4); tips.push({ p, q });
    }
  }), {});
  // leaves: placed after the wood so that they carry their own season
  for (const t of tips) clump(k, r, P(t.p[0] + at[0], t.p[1] + at[1], t.p[2] + at[2]), t.q * 1.5, t.q * 0.52, t.q * 1.1, { cols: o.cols, shape: o.shape, size: (o.leaf ?? 0.026) * h, count: o.count ?? 54, id: crown, zone: o.zone, sway: 0.4 });
  for (let i = 0; i < (o.fallen ?? 40); i++) { const a = r() * TAU, d = Math.sqrt(r()) * h * 0.62, x = at[0] + Math.cos(a) * d, z = at[2] + Math.sin(a) * d * 0.8, y = at[1] > 1 ? at[1] : land(x, z); if (at[1] < 1 && shore(x, z) < 0.2) continue; const C = o.cols, col = (q: number) => (C[q] ? r.pick(C[q]!) : null); c.add(P(x, y + 0.04, z), h * 0.019 * r.range(0.8, 1.3), { c: [col(0), null, col(2), null], shape: o.shape, rot: r() * TAU, flat: 1, normal: P(0, 1, 0.1), sway: 0, zone: o.zone, wait: 0.35 + r() * 0.5 }); }
}

// ---------------------------------------------------------------- the four season trees

/** Where the plate hangs, seen from the foot of the tree. */
const PLATE: V3 = [0, 1.32, 0.62];
/** Where the plate hangs, from the foot of its tree. The one in the west hangs a little higher: below it lie the buttons of the game. */
export const plateOf = (q: Quarter): V3 => [PLATE[0], PLATE[1] + (q === 'W' ? 0.22 : 0), PLATE[2]];
/** Always there: a small bare tree with a straw rope, and a plate cut in two halves (drawn by the puzzle). */
export function seasonTree(k: Kit, at: V3, zone: 'S' | 'E' | 'W' | 'N', seed: number): void {
  const { g, s, c, n } = k, r = rng(seed * 77 + 3), h = 2.75, crownZone = ('crown' + zone) as Zone, id = g.newId(), R = 0.115;
  const a0 = s.nv, tips: V3[] = [];
  const wood = g.group(() => {
    const T = limb(n, [P(0, -0.1, 0), P(0.05, 0.55, 0), P(-0.04, 1.2, 0), P(0.03, 1.75, -0.02)], R * 1.15, R * 0.72, { sides: 8, flare: 0.7, id, color: BARK2, seg: 9, ink: 0.9 }), top = T[T.length - 1];
    for (let i = 0; i < 5; i++) { const q = (i / 5) * TAU + r() * 0.6, l = R * r.range(2.4, 3.6); limb(n, [P(Math.cos(q) * R * 0.4, R * 1.5, Math.sin(q) * R * 0.4), P(Math.cos(q) * l, -R * 0.4, Math.sin(q) * l)], R * 0.5, R * 0.15, { sides: 5, color: BARK2, id, ink: 0, seg: 3 }); }
    for (const [x, y, z, f] of [[-0.95, 2.35, 0.05, 0.55], [0.92, 2.45, 0.0, 0.62], [-0.38, 2.85, -0.15, 0.85], [0.42, 2.95, 0.12, 0.92], [0.02, 2.55, 0.35, 0.80]] as const) { const from = T[Math.round(f * (T.length - 1))], e = P(x, y, z); limb(n, [from, P(lerp(from[0], x, 0.45), lerp(from[1], y, 0.42) - 0.04, z * 0.5), e], R * 0.42, R * 0.10, { sides: 5, id, color: BARK2, seg: 6, ink: 0.7 }); twigs(k, r, e, P(x - from[0] * 0.5, 0.55, z), 0.42, 5); tips.push(e); }
    void top;
  });
  wood.at(at); s.place(a0, at, 0, 1); g.sea(wood, {});
  // straw rope and paper: this tree is somebody
  const rope = g.group(() => { for (const [y, t] of [[0.60, 0.050], [0.67, 0.042]] as const) g.tube(Array.from({ length: 12 }, (_, i): V3 => { const q = (i / 12) * TAU; return P(Math.cos(q) * 0.155 + 0.03, y + 0.02 * Math.sin(q), Math.sin(q) * 0.155); }), t, { closed: true, sides: 6, kind: 'straw', color: '#e6c06c' }); for (const x of [-0.10, 0.04, 0.15]) g.poly([P(x - 0.035, 0.60, 0.20), P(x + 0.035, 0.60, 0.20), P(x + 0.055, 0.50, 0.215), P(x + 0.01, 0.50, 0.21), P(x + 0.045, 0.38, 0.225), P(x - 0.03, 0.38, 0.22), P(x - 0.045, 0.48, 0.215), P(x - 0.005, 0.50, 0.21)].reverse(), { kind: 'paper', color: '#fbf7ee', double: true }); });
  rope.at(at); g.sea(rope, {});
  // two halves of a plate: 木 on the left one, nothing on the right one yet
  for (const sd of [-1, 1]) {
    let pv = 0, pw = 0; const cx = (sd * HALF.w) / 2, y0 = plateOf(zone)[1] - HALF.h / 2, half = g.group(() => {
      g.box(HALF.w, HALF.h, 0.045, { kind: 'matte', color: '#5b3b2c' }).move(cx, y0, PLATE[2]); const q = g.box(HALF.w - 0.045, HALF.h - 0.10, 0.02, { kind: 'matte', color: '#fbf3de' }).move(cx - sd * 0.0225, y0 + 0.05, PLATE[2] + 0.022); pv = q.v0; pw = q.v1;
      g.rod(P(cx + sd * 0.08, y0 + HALF.h, PLATE[2]), P(cx + sd * 0.22, 2.28, 0.16), 0.014, { sides: 4, kind: 'matte', color: '#8a5a3c' });
    }, { line: 'normal' });
    half.at(at); for (let v = half.v0; v < half.v1; v++) g.aux[v * 4 + 2] = v >= pv && v < pw ? (sd < 0 ? PAPER_L : PAPER_R) : sd < 0 ? HALF_L : HALF_R;
    g.sea(half, { zone: crownZone, bare: true });
  }
  // four crowns, one for each season; only the one that has been hung is there
  const on = (p: V3): V3 => P(p[0] + at[0], p[1] + at[1], p[2] + at[2]), only = (i: number, v: Cols): S4<Cols> => [0, 1, 2, 3].map((q) => (q === i ? v : null)) as unknown as S4<Cols>, id4 = [0, 1, 2, 3].map(() => g.newId());
  { // 椿 round and glossy, red flowers
    for (const [x, y, z, q] of [[-0.72, 2.32, 0.05, 0.62], [0.70, 2.40, 0.02, 0.62], [-0.30, 2.86, -0.10, 0.66], [0.38, 2.94, 0.05, 0.64], [0.02, 2.50, 0.42, 0.60], [0.02, 3.26, -0.02, 0.50]] as const) clump(k, r, on(P(x, y, z)), q * 0.98, q * 0.74, q * 0.86, { cols: only(0, ['#1f5a44', '#2b6e4f', '#3f8559', '#6aa870']), shape: 'oval', size: 0.115, count: 48, id: id4[0], zone: crownZone, sway: 0.2, wait: (y - 2) * 0.16 });
    for (let i = 0; i < 40; i++) { const a = r() * TAU, e = Math.sqrt(r()), y = r(); c.add(on(P(Math.cos(a) * 1.18 * e * (1.1 - y * 0.35), 2.12 + y * 1.38, 0.34 + (1 - e) * 0.52)), r.range(0.095, 0.135), { c: [r.pick(['#d3263a', '#c21c33', '#e04a52']), null, null, null], shape: 'plum', normal: P(0, 0.4, 1), rot: r() * TAU, thin: r() * 0.35, sway: 0.2, zone: crownZone, wait: 0.26 + r() * 0.22 }); }
    for (let i = 0; i < 14; i++) { const a = r() * TAU, d = r.range(0.4, 1.3); const x = at[0] + Math.cos(a) * d, z = at[2] + 0.2 + Math.sin(a) * d * 0.7; c.add(P(x, (at[1] > 1 ? at[1] : land(x, z)) + 0.05, z), 0.10, { c: [r.pick(['#d3263a', '#c21c33']), null, null, null], shape: 'plum', flat: 0.8, normal: P(0, 1, 0.2), rot: r() * TAU, sway: 0, zone: crownZone, wait: 0.5 + r() * 0.4 }); }
  }
  // 榎 a wide roof of green shade
  for (const [x, y, z, q] of [[-1.25, 2.55, 0.0, 0.62], [1.28, 2.62, 0.02, 0.62], [-0.60, 3.02, -0.1, 0.72], [0.62, 3.10, -0.05, 0.72], [0.0, 2.72, 0.40, 0.66], [0.0, 3.36, -0.1, 0.62], [-1.75, 2.36, 0.15, 0.38], [1.80, 2.42, 0.1, 0.40]] as const) clump(k, r, on(P(x, y, z)), q * 1.22, q * 0.58, q * 0.95, { cols: only(1, ['#1d6347', '#2d7d54', '#459764', '#6db274', '#9fcd86']), shape: 'oval', size: 0.10, count: 50, id: id4[1], zone: crownZone, sway: 0.32, wait: Math.abs(x) * 0.10 });
  // 楸 big leaves, yellow and red, half of them on the ground
  for (const [x, y, z, q] of [[-0.95, 2.36, 0.05, 0.50], [0.95, 2.46, 0.0, 0.52], [-0.38, 2.86, -0.12, 0.56], [0.42, 2.97, 0.1, 0.58], [0.02, 2.56, 0.38, 0.50], [0.05, 3.28, 0.0, 0.42]] as const) clump(k, r, on(P(x, y, z)), q * 1.15, q * 0.66, q * 0.95, { cols: only(2, ['#b5381f', '#d4592a', '#e98a31', '#f2b044', '#f8d271']), shape: 'heart', size: 0.15, count: 38, id: id4[2], zone: crownZone, sway: 0.5, loose: 0.3, wait: (3.3 - y) * 0.14 });
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.75, x = at[0] + Math.cos(a) * d, z = at[2] + 0.1 + Math.sin(a) * d * 0.72; if (at[1] < 1 && shore(x, z) < 0.2) continue; c.add(P(x, (at[1] > 1 ? at[1] : land(x, z)) + 0.05, z), r.range(0.09, 0.14), { c: [null, null, r.pick(['#c9492a', '#e98a31', '#f2b044', '#f8d271']), null], shape: 'heart', flat: 0.85, normal: P(0, 1, 0.2), rot: r() * TAU, sway: 0, zone: crownZone, wait: 0.35 + r() * 0.55 }); }
  { // 柊 spiky and dark, white stars, red berries, snow on top
    for (const [x, y, z, q] of [[-0.62, 2.20, 0.08, 0.60], [0.62, 2.26, 0.05, 0.60], [-0.26, 2.72, -0.05, 0.62], [0.30, 2.78, 0.05, 0.60], [0.02, 2.36, 0.42, 0.58], [0.02, 3.14, 0.0, 0.46], [0.02, 3.48, 0.0, 0.28]] as const) clump(k, r, on(P(x, y, z)), q * 0.92, q * 0.80, q * 0.82, { cols: only(3, ['#173f38', '#1f5145', '#2c6652', '#437e63']), shape: 'holly', size: 0.125, count: 46, id: id4[3], zone: crownZone, sway: 0.12, loose: 0.22, wait: (y - 2) * 0.15 });
    for (let i = 0; i < 26; i++) { const a = r() * TAU, e = Math.sqrt(r()), y = r(), p = on(P(Math.cos(a) * 1.02 * e * (1.15 - y * 0.55), 2.0 + y * 1.45, 0.38 + (1 - e) * 0.46)); for (let q = 0; q < 3; q++) c.add(P(p[0] + [0, 0.055, -0.03][q], p[1] + [0, 0.02, 0.05][q], p[2] + 0.02 * q), 0.040, { c: [null, null, null, r.pick(['#d3141a', '#e2362c', '#c0121c'])], shape: 'dab', normal: P(-0.3, 0.5, 1), zone: crownZone, sway: 0.12, wait: 0.30 + r() * 0.2, kind: 'matte' }); }
    for (let i = 0; i < 16; i++) { const a = r() * TAU, e = Math.sqrt(r()), y = r(); c.add(on(P(Math.cos(a) * 0.95 * e * (1.1 - y * 0.5), 2.15 + y * 1.3, 0.36 + (1 - e) * 0.45)), 0.055, { c: [null, null, null, '#fffaf0'], shape: 'blossom', normal: P(0, 0.4, 1), zone: crownZone, sway: 0.12, wait: 0.34 + r() * 0.2, kind: 'matte' }); }
  }
  void h;
}

// ---------------------------------------------------------------- the rest

export async function scenery(k: Kit, breathe: () => Promise<void>): Promise<void> {
  const B: S4<Shape> = ['blossom', 'dab', 'maple', 'dab'], M: S4<Shape> = ['blossom', 'maple', 'maple', 'dab'];
  tree(k, P(14.3, land(14.3, 2.2), 2.2), { h: 5.8, cols: LEAF.cherry, shape: B, seed: 4, lean: -0.16, wide: 1.1, layers: 17, count: 58, zone: 'E', fallen: 70 });
  await breathe();
  tree(k, P(10.4, LEDGE, -6.3), { h: 4.3, cols: LEAF.cherry, shape: B, seed: 9, lean: 0.05, wide: 1.15, layers: 14, count: 52, zone: 'N', fallen: 30 });
  await breathe();
  tree(k, P(-6.0, LEDGE, -8.2), { h: 3.9, cols: LEAF.maple, shape: M, seed: 12, lean: 0.10, wide: 1.2, layers: 13, count: 54, zone: 'N', fallen: 40 });
  await breathe();
  tree(k, P(-13.5, land(-13.5, -1.2), -1.2), { h: 4.3, cols: LEAF.gold, shape: ['blossom', 'dab', 'ginkgo', 'dab'], seed: 15, lean: -0.08, wide: 0.85, layers: 12, count: 50, zone: 'W', fallen: 60, leaf: 0.030 });
}

/** The old plum on the islet: white in spring, and in winter one single blossom (that one is a leaf she can take, drawn by the puzzle). */
export function plum(k: Kit): V3 {
  const { g, s, n } = k, r = rng(41), at = AT.plum, y0 = land(at[0], at[2]), foot = P(at[0], y0, at[2]), a0 = s.nv, id = g.newId(), crown = g.newId(), tips: V3[] = [];
  const w = g.group(() => {
    const T = limb(n, [P(0, -0.1, 0), P(-0.16, 0.42, 0.05), P(0.10, 0.90, 0.08), P(-0.05, 1.35, 0), P(0.24, 1.75, -0.05)], 0.17, 0.07, { sides: 8, flare: 0.8, id, color: '#4c3a39', seg: 12, ink: 0.95 });
    for (const [f, x, y, z] of [[0.42, 0.95, 1.22, 0.15], [0.52, -0.82, 1.52, 0.10], [0.80, 0.98, 2.02, -0.05], [0.86, -0.42, 2.22, 0.06], [1.0, 0.42, 2.45, 0.0]] as const) { const from = T[Math.round(f * (T.length - 1))]; limb(n, [from, P(lerp(from[0], x, 0.5) + r.bell() * 0.08, lerp(from[1], y, 0.35), z), P(x, y, z)], 0.06, 0.018, { sides: 5, id, color: '#4c3a39', seg: 6, ink: 0.8 }); twigs(k, r, P(x, y, z), P(x - from[0], 0.6, z), 0.50, 6); tips.push(P(x, y, z)); }
  });
  w.at(foot); s.place(a0, foot, 0, 1); g.sea(w, {});
  for (const t of tips) for (let i = 0; i < 2; i++) clump(k, r, P(foot[0] + t[0] + (i - 0.5) * 0.42, foot[1] + t[1] + 0.08 + (i - 0.5) * 0.14, foot[2] + t[2] + 0.05 * i), 0.38, 0.20, 0.30, { cols: LEAF.plum, shape: ['plum', 'oval', 'oval', 'dab'], size: 0.085, count: 34, id: crown, zone: 'S', sway: 0.25, loose: 0.35 });
  return P(foot[0] + 0.62, foot[1] + 1.10, foot[2] + 0.42);
}

/** Pines keep their colour all year. That is what they are for. */
export function pines(k: Kit): void {
  const { g, n, s } = k, put = (x: number, y: number, z: number, o: Parameters<Nature['pine']>[1]) => { s.brush = {}; g.sea(n.pine([x, y, z], o), {}); };
  put(-11.2, 4.0, -6.4, { h: 4.7, seed: 7, lean: 0.24, arm: 0.42, age: 0.9, boughs: 6 });
  put(6.7, TOP, -10.9, { h: 2.6, seed: 3, lean: -0.30, arm: -0.36, age: 0.9, boughs: 5 });
}

const outline = (x0: number, z0: number, x1: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export async function meadow(k: Kit, breathe: () => Promise<void>): Promise<void> {
  const { s, c, g } = k, r = rng(91);
  // tufts: young green, deep green, straw, and a few stiff blades in the snow
  // (without a season only every third tuft is drawn, with one stroke or two: an empty meadow is paper)
  const tuft = (x: number, y: number, z: number, h: number, m: number) => { const lead = r.chance(0.42); for (let i = 0; i < m; i++) { const a = r.range(-0.8, 0.8) + 0.2, l = h * r.range(0.5, 1.2), drawn = i === 0 && lead, X = x + r.bell() * h * 0.28, Z = z + r.bell() * h * 0.18, w = r() * 0.2; s.line([P(X, y - 0.03, Z), P(X + a * l * 0.12, y + l * 0.45, Z), P(X + a * l * 0.38, y + l * 0.82, Z + 0.02), P(X + a * l * 0.80, y + l * 0.96, Z + 0.03)], h * 0.085, { dark: 0.62 * r.range(0.65, 1.1), taper0: 0.1, taper1: 0.9, sway: 0.3, tint: 0.78, color: '#8d8a74', sea: { c: [r.pick(['#7fb052', '#97c063']), r.pick(['#2f7a4c', '#4c9258']), r.pick(['#b5822f', '#caa044']), '#8d99ab'], size: [0.8, 1.15, 1, 0.42], root: P(X, y, Z), wait: w, bare: drawn } }); } };
  const free = (x: number, z: number) => shore(x, z) < 0.3 || wear(x, z) > 0.35 || Math.hypot(x - AT.writer[0], (z - AT.writer[2]) * 2) < 1.2;
  for (const [x, z] of [...scatter(outline(-7, 5.2, 6.4, 11), 74, 0.42, r, free), ...scatter(outline(5.4, -3.6, 15, 10.5), 120, 0.45, r, free), ...scatter(outline(-15, -3, -8.4, 8), 60, 0.42, r, free)]) tuft(x, land(x, z), z, r.range(0.22, 0.42), r.int(3, 6));
  for (const [x, z] of scatter(outline(-7.5, -7.6, 14, -5.2), 64, 0.4, r, (x, z) => (z > -5.4 && x < 3) || Math.abs(x + 4.4) < 0.7)) tuft(x, LEDGE, z, r.range(0.2, 0.36), r.int(3, 5));
  await breathe();
  // the brow of the ledge: grass hanging over
  for (let i = 0; i < 70; i++) { const x = r.range(-8, 16), z = lerp(-5.05, -4.5, smoothstep(2, 9, x)) + 0.18 + (x > 10 ? (x - 10) * 0.28 : 0); if (Math.abs(x + 4.3) < 0.8) continue; const l = r.range(0.18, 0.4), a = r.range(-0.4, 0.4); s.line([P(x, LEDGE + 0.05, z), P(x + a * l * 0.4, LEDGE + 0.05, z + 0.14), P(x + a * l, LEDGE - l, z + 0.2)], 0.035, { dark: 0.6, taper1: 0.9, sway: 0.2, tint: 0.75, color: '#8d8a74', sea: { c: ['#86b45c', '#2f7a4c', '#b5822f', '#dfe8f4'], root: P(x, LEDGE + 0.05, z), bare: i % 2 === 0 } }); }
  // spring flowers in the grass; in autumn small blue bells
  for (const [x, z] of [...scatter(outline(-7, 5.4, 6.4, 10.6), 90, 0.24, r, free), ...scatter(outline(5.6, -3.4, 14, 10), 110, 0.24, r, free), ...scatter(outline(-14.5, -2, -8.6, 7), 50, 0.24, r, free)]) { const y = land(x, z), q = r(); c.add(P(x, y + r.range(0.08, 0.2), z), r.range(0.045, 0.075), { c: [q < 0.45 ? '#f6cf4d' : q < 0.7 ? '#fffaf0' : q < 0.9 ? '#8f7fc6' : '#ee8fa6', q < 0.3 ? '#fffaf0' : null, q > 0.75 ? '#4f6fc4' : null, null], shape: ['blossom', 'blossom', 'plum', 'dab'], normal: P(0, 0.8, 0.6), rot: r() * TAU, thin: r() * 0.3, sway: 0.3, wait: 0.15 + r() * 0.5 }); }
  await breathe();
  // low round bushes: pink azaleas, dark green, rust, cushions of snow
  for (const [x, z, q] of [[7.6, -3.7, 0.55], [9.0, -3.8, 0.62], [10.6, -3.4, 0.5], [13.3, 0.9, 0.6], [12.6, 6.4, 0.66], [13.6, 6.0, 0.5], [6.9, 6.0, 0.44], [-13.0, 1.6, 0.46], [-13.6, 4.6, 0.52], [-12.9, 9.2, 0.6], [-6.6, 9.3, 0.4], [3.6, 6.3, 0.42], [13.4, -2.9, 0.5], [12.6, 10.8, 0.7], [-3.9, 11.6, 0.6], [4.0, 11.2, 0.55]] as const) bush(k, r, P(x, land(x, z), z), q);
  for (const [x, z, q] of [[-7.0, -5.7, 0.44], [7.7, -5.5, 0.5], [8.5, -5.6, 0.36], [1.0, -7.4, 0.44], [6.0, -7.6, 0.40], [13.2, -4.6, 0.6]] as const) bush(k, r, P(x, LEDGE, z), q);
  await breathe();
  // snow that has slid together
  for (const [x, y, z, a, b] of [[-3.0, -9, 9.9, 1.4, 0.34], [4.4, -9, 9.7, 1.7, 0.36], [9.8, -9, 8.4, 1.5, 0.34], [7.0, -9, -3.6, 1.2, 0.3], [11.8, -9, -3.3, 1.4, 0.4], [-9.4, -9, -2.9, 0.8, 0.3], [-13.0, -9, 2.6, 1.0, 0.3], [-6.4, LEDGE, -7.4, 1.0, 0.26], [0.4, LEDGE, -7.6, 1.3, 0.26], [8.4, LEDGE, -7.0, 1.4, 0.3], [-2.4, TOP, -9.4, 0.9, 0.22], [5.2, TOP, -9.2, 0.9, 0.22]] as const) { const Y = y < -1 ? land(x, z) : y, p = g.ico(1, 2, { kind: 'snow', color: '#f7fafe', line: 'thin' }).noise(0.18, 1.3, x * 7).smooth(60).scale(a, b, a * 0.55).move(x, Y, z); g.sea(p, { c: [null, null, null, '#f7fafe'], root: P(x, Y - b * 0.6, z), wait: 0.1 + r() * 0.2 }); }
}
function bush(k: Kit, r: Rng, at: V3, q: number): void {
  const id = k.g.newId(), z = undefined; void z;
  const zone = (at[0] < -8.25 ? 'W' : at[1] > 1.5 && at[2] < -3.3 ? 'N' : at[0] > 5.6 ? 'E' : 'S') as Zone;
  for (let i = 0; i < 3; i++) { const x = (i - 1) * q * 0.62, h = q * (i === 1 ? 0.95 : 0.72); clump(k, r, P(at[0] + x, at[1] + h * 0.45, at[2] + (i === 1 ? -0.05 : 0.1)), q * 0.72, h * 0.62, q * 0.6, { cols: LEAF.bush, shape: ['blossom', 'oval', 'dab', 'dab'], size: 0.075, count: 40, id, zone, heart: ['#3f7f52', '#24604a', '#7c3324', '#58706e'], sway: 0.12, loose: 0.1 }); }
}

/** On the water: petals, lotus, a carpet of leaves. In winter nothing: that is the point. */
export function floating(k: Kit): void {
  const { c, g } = k, r = rng(17), wet = (x: number, z: number) => !inPond(x, z) || shore(x, z) > -0.25 || isle(x, z) < 1.15 || z > 10;
  for (const [x, z] of scatter(outline(-11.5, -5, 5, 10), 150, 0.28, r, (x, z) => wet(x, z) || noise2(x * 0.42, z * 0.6, 4) < -0.05)) c.add(P(x, WATER + 0.02, z), r.range(0.05, 0.085), { c: [r.pick(['#f7c3ce', '#fbdde1', '#fff1f0']), null, null, null], shape: 'oval', flat: 1, normal: P(0, 1, 0.1), rot: r() * TAU, sway: 0, zone: 'S', wait: 0.3 + r() * 0.6, kind: 'matte' });
  // 花筏: what the wind has blown together lies along the shores like rafts
  for (const [x, z] of scatter(outline(-11.5, -5, 5, 10), 620, 0.14, r, (x, z) => wet(x, z) || noise2(x * 0.55 + 7, z * 0.8, 6) < 0.06 + 0.30 * smoothstep(-0.7, -2.2, shore(x, z)))) c.add(P(x, WATER + 0.022, z), r.range(0.07, 0.12), { c: [r.pick(['#f4afc0', '#f9cdd6', '#fde5e8', '#fff5f3']), null, null, null], shape: 'oval', flat: 1, normal: P(0, 1, 0.1), rot: r() * TAU, sway: 0, zone: 'S', wait: 0.2 + r() * 0.6, kind: 'matte' });
  for (const [x, z] of scatter(outline(-11.5, -5, 5, 10), 1000, 0.15, r, (x, z) => wet(x, z) || noise2(x * 0.42, z * 0.62, 8) < -0.10 - smoothstep(-0.4, -1.8, shore(x, z)) * -0.24)) c.add(P(x, WATER + 0.025, z), r.range(0.11, 0.17), { c: [null, null, r.pick(['#a92c1c', '#c93f24', '#dd5f2b', '#e98734', '#f1b04a', '#d8742e']), null], shape: r.chance(0.7) ? 'maple' : 'ginkgo', flat: 1, normal: P(0, 1, 0.1), rot: r() * TAU, sway: 0, zone: 'S', wait: r() * 0.5, kind: 'matte' });
  // lotus: round leaves on the water, a few held up, pink flowers
  const pads = scatter(outline(-8.8, -4.4, 4.8, 6.4), 40, 0.70, r, (x, z) => wet(x, z) || shore(x, z) < -2.7 || (x > -5.4 && x < 3.6 && z > 1.9));
  for (const [i, [x, z]] of pads.entries()) {
    const R = r.range(0.32, 0.58), up = i % 5 === 0 ? r.range(0.2, 0.42) : 0.015, gap = r() * TAU, w = 0.1 + r() * 0.4;
    const p = g.group(() => { g.sheet(16, 3, (u, v) => { const a = gap + 0.18 + u * (TAU - 0.36); return P(Math.cos(a) * R * v, up + 0.035 * v * v + 0.012 * Math.sin(a * 5) * v, Math.sin(a) * R * v * 0.92); }, { double: true, kind: 'matte', color: '#3f8f66', line: 'thin' }); if (up > 0.1) g.rod(P(0, -0.1, 0), P(0, up, 0), 0.014, { sides: 4, color: '#3d7f55', kind: 'matte' }); }).move(x, WATER + 0.01, z);
    g.sea(p, { c: [null, [r.pick(['#2f7d5a', '#3b8d63', '#4a9c6c']), '#7dbd86'], null, null], zone: 'S', root: P(x, WATER, z), wait: w });
    if (i % 4 === 1) for (let q = 0; q < 7; q++) { const a = (q / 7 - 0.5) * 2.2, h = up + 0.18; c.add(P(x + Math.sin(a) * 0.13, WATER + h + Math.cos(a) * 0.10, z + 0.05), 0.21, { c: [null, q % 2 ? '#f3a3b6' : '#fbd3da', null, null], shape: 'oval', thin: 0.25, rot: -a, normal: P(Math.sin(a), 0.6, 0.8), sway: 0.1, zone: 'S', wait: w + 0.2, kind: 'matte' }); }
  }
}

/** Heaps of leaves in autumn, big enough for a fox. */
export const LEAF_PILES: readonly (readonly [number, number])[] = [[3.7, 9.4], [8.4, 6.6]];
export function piles(k: Kit): void {
  const r = rng(63);
  for (const [x, z] of LEAF_PILES) { const y = land(x, z); for (let i = 0; i < 96; i++) { const a = r() * TAU, e = Math.sqrt(r()), h = (1 - e * e) * 0.52; k.c.add(P(x + Math.cos(a) * e * 0.92, y + 0.04 + h * r.range(0.75, 1.1), z + Math.sin(a) * e * 0.55 + 0.02 * i / 96), r.range(0.12, 0.19), { c: [null, null, r.pick(['#a92c1c', '#c93f24', '#dd5f2b', '#e98734', '#f1b04a', '#d8742e']), null], shape: r.chance(0.6) ? 'maple' : 'ginkgo', rot: r() * TAU, flat: 0.35, thin: r() * 0.3, normal: P(Math.cos(a) * 0.5, 0.9, 0.5), shade: clamp(0.45 + h, 0.2, 1), sway: 0.05, wait: 0.35 + r() * 0.4, id: 7 }); } }
}

/** Climbing bindweed: dry stems all year; shoots in spring, up to the top in summer with blue flowers one after the other, yellow in autumn. `up` = how high in each season. */
export function climber(k: Kit, r: Rng, stems: readonly (readonly V3[])[], zone: Zone, up: S4<number>, foot: number, height: number, leaf = 0.12): void {
  const { s, c } = k;
  for (const st of stems) {
    const path = curve(st, 26), L = path.length - 1;
    for (let i = 0; i < L; i += 2) { const p = [path[i], path[Math.min(L, i + 1)], path[Math.min(L, i + 2)]], t = (p[0][1] - foot) / height, on = (q: number) => t <= up[q] + 0.02; s.line(p, 0.036, { dark: 0.75, taper0: 0, taper1: 0, color: '#7a6248', tint: 0.7, sway: 0.03, sea: { c: ['#86a352', '#3f8a4f', '#a8843a', '#6b5a4c'], root: p[0], wait: clamp(t * 0.6, 0, 0.9), zone } }); if (on(1)) s.line(p, 0.045, { dark: 0.85, taper0: 0, taper1: 0, color: '#3f8a4f', tint: 0.8, sway: 0.03, sea: { c: [on(0) ? '#6fa24a' : null, '#2f7d48', on(2) ? '#b08a34' : null, null], root: p[0], wait: clamp(t * 0.7, 0, 0.9), zone } }); }
    for (let i = 1; i < L; i++) {
      const p = path[i], t = (p[1] - foot) / height, w = clamp(t * 0.72, 0, 0.82);
      for (const sd of [-1, 1]) if (r.chance(0.82)) c.add(P(p[0] + sd * r.range(0.07, 0.17), p[1] + r.range(-0.05, 0.08), p[2] + r.range(0.03, 0.12)), leaf * r.range(0.8, 1.2), { c: [t <= up[0] ? r.pick(['#8fbf58', '#a9cf70']) : null, t <= up[1] ? r.pick(['#2f8050', '#46975c', '#6db06c']) : null, t <= up[2] ? r.pick(['#d9a636', '#c98a2e', '#e6c05a']) : null, null], shape: 'ginkgo', rot: Math.PI + sd * 0.7 + r.bell() * 0.4, normal: P(sd * 0.3, 0.4, 1), sway: 0.25, zone, wait: w + r() * 0.06 });
      if (i % 3 === 1) c.add(P(p[0] + r.range(-0.14, 0.14), p[1] + 0.05, p[2] + 0.17), leaf * 1.02, { c: [null, t <= up[1] ? r.pick(['#3b62c8', '#5279d8', '#2f4fb0']) : null, null, null], shape: 'morning', normal: P(0, 0.3, 1), rot: r() * TAU, sway: 0.2, zone, wait: Math.min(0.98, w + 0.14), kind: 'matte' });
    }
  }
}
void smoothstep;
