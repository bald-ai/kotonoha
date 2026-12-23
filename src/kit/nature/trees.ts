/** Trees. Each function builds one around the origin; Nature stands it in the landscape. */
import { clamp, curve, dist, lerp, TAU, type Rng, type V3 } from '../geo';
import type { NatureBase } from './nature';
import { PAL } from './pal';
import type { Shape } from './leaves';

type N = NatureBase;
const P = (x: number, y: number, z: number): V3 => [x, y, z];
const mid = (a: V3, b: V3, t = 0.5): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** Point at t on a dense path. */
const on = (p: readonly V3[], t: number): V3 => { const f = clamp(t, 0, 1) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)); return mid(p[i], p[i + 1], f - i); };

/** Trunk or bough: a tube that swells at the foot, with ink running down its shaded side. */
export function limb(n: N, pts: readonly V3[], r0: number, r1: number, o: { sides?: number; color?: string; seg?: number; flare?: number; id?: number; ink?: number; sway?: number } = {}): V3[] {
  const path = curve(pts, o.seg ?? Math.max(5, pts.length * 3)), fl = o.flare ?? 0;
  const R = (t: number) => lerp(r0, r1, Math.pow(t, 0.85)) * (1 + fl * Math.pow(1 - Math.min(1, t * 5), 2)) * (1 + 0.07 * Math.sin(t * 21 + r0 * 90));
  n.g.tube(path, R, { sides: o.sides ?? 7, color: o.color ?? PAL.bark, kind: 'wood', shade: 0.8, sway: o.sway ?? 0, ...(o.id !== undefined ? { id: o.id } : {}) });
  const k = o.ink ?? 0.7;
  if (k > 0) {
    n.ink.line(path.map((p, i) => { const r = R(i / (path.length - 1)); return P(p[0] + r * 0.62, p[1] - r * 0.25, p[2] + r * 0.55); }), r0 * 0.75, { dark: k, dry: 0.65, taper0: 0.05, taper1: 0.6, word: n.word, w: (u) => R(u) / r0 * (0.55 + 0.45 * Math.sin(u * 17 + r0 * 50)) });
  }
  return path;
}
/** Roots that grip the ground. */
function roots(n: N, r: Rng, R: number, count: number, color: string, id: number): void {
  for (let i = 0; i < count; i++) { const a = (i / count) * TAU + r() * 0.8, l = R * r.range(2.2, 3.8); limb(n, [P(Math.cos(a) * R * 0.4, R * 1.5, Math.sin(a) * R * 0.4), P(Math.cos(a) * R * 1.2, R * 0.45, Math.sin(a) * R * 1.2), P(Math.cos(a + 0.25) * l, -R * 0.35, Math.sin(a + 0.25) * l)], R * 0.5, R * 0.16, { sides: 5, color, id, ink: 0, seg: 5 }); }
}
/** A cushion of foliage: domed top, scalloped rim, nearly flat underneath. */
export function pad(n: N, c: V3, rx: number, ry: number, rz: number, o: { color: string; id: number; lobes?: number; seed?: number; sway?: number; low?: number; amp?: number; nu?: number; snow?: boolean }): void {
  const L = o.lobes ?? 5, s = (o.seed ?? 1) * 1.7, amp = o.amp ?? 0.16;
  n.g.sheet(o.nu ?? 18, 5, (u, v) => {
    const a = u * TAU, dome = v < 0.8, t = dome ? v / 0.8 : 1, q = dome ? Math.sin(t * Math.PI / 2) : lerp(1, 0.35, (v - 0.8) / 0.2);
    const e = 1 + amp * Math.sin(a * L + s) * q + amp * 0.5 * Math.sin(a * (L * 2 - 1) + s * 2.3) * q;
    return P(c[0] + Math.cos(a) * rx * q * e, c[1] + (dome ? Math.cos(t * Math.PI / 2) * ry * (1 + 0.12 * Math.sin(a * 3 + s)) : -ry * 0.16) + ry * 0.12 * Math.sin(a * L + s) * q, c[2] + Math.sin(a) * rz * q * e);
  }, { closedU: true, color: o.color, kind: o.snow ? 'snow' : 'foliage', id: o.id, sway: o.sway ?? 0.12 }).shade(o.low ?? 0.35, 1);
}

// ------------------------------------------------------------------ pine

export interface PineOpts { /** height in metres */ h?: number; /** leans this share of its height, + = right */ lean?: number; /** length of one long low arm, share of the height; sign = side */ arm?: number; boughs?: number; /** 0 = young and upright, 1 = old and crooked */ age?: number }
/** 松. A crooked trunk, level clouds of needles. No two seeds alike. */
export function pine(n: N, r: Rng, o: PineOpts = {}): void {
  const h = o.h ?? 5, age = o.age ?? 0.7, lean = o.lean ?? r.range(-0.18, 0.18), id = n.g.newId(), crown = n.g.newId(), R = h * 0.042, side = r.sign(), B = o.boughs ?? 6, white = n.season === 'winter' ? n.g.newId() : 0;
  const T: V3[] = [P(0, -0.1, 0)];
  for (let i = 1; i <= 6; i++) { const t = i / 6; T.push(P(h * (lean * t * t + age * 0.075 * side * Math.sin(t * 7.2) * (1 - t * 0.35)), h * t * 0.94, h * age * 0.05 * Math.cos(t * 5.3 + 1) - h * age * 0.03)); }
  const trunk = limb(n, T, R, R * 0.2, { sides: 8, seg: 18, flare: 0.55, id, ink: 0.85 });
  roots(n, r, R * 1.1, 5, PAL.bark, id);
  // bark: short curved cuts, thick on the shaded side
  for (let i = 0; i < 34; i++) { const t = r() * 0.62, p = on(trunk, t), q = R * (1.1 - t), a = r.range(-1.2, 1.3), x = p[0] + Math.sin(a) * q, z = p[2] + Math.cos(a) * q, w = q * r.range(0.35, 0.7); n.ink.line([P(x - w * 0.5, p[1] + w * 0.35, z), P(x, p[1] - w * 0.15, z + 0.01), P(x + w * 0.5, p[1] + w * 0.4, z)], R * 0.16, { dark: 0.7, taper0: 0.2, taper1: 0.4, word: n.word }); }
  const cloud = (c: V3, w: number, k: number) => { // several cushions that read as one cloud
    const m = k > 0 ? 3 : 4; for (let i = 0; i < m; i++) { const t = (i / (m - 1)) * 2 - 1, q = w * (0.60 - 0.18 * Math.abs(t)) * r.range(0.9, 1.15), p = P(c[0] + t * w * 0.72, c[1] + (1 - t * t) * w * 0.12 + r.bell() * w * 0.03, c[2] + r.bell() * w * 0.22); pad(n, p, q, q * 0.36, q * 0.72, { color: r.pick(PAL.pine), id: crown, lobes: r.int(4, 6), seed: r() * 9, low: 0.3, nu: 14 }); if (white) pad(n, P(p[0], p[1] + q * 0.12, p[2] + q * 0.03), q * 0.86, q * 0.33, q * 0.62, { color: PAL.snow, id: white, lobes: r.int(3, 5), seed: r() * 9, low: 0.7, amp: 0.13, snow: true, nu: 10 }); burst(p, q); }
  };
  const burst = (c: V3, q: number) => {
    const m = white ? 7 : 15; for (let i = 0; i < m; i++) { const a = r() * TAU, e = white ? r.range(0.9, 1.05) : Math.sqrt(r()), x = Math.cos(a) * e, z = Math.sin(a) * e; if (z < -0.45) continue; const up = Math.sqrt(Math.max(0, 1 - e * e)); n.needle.add(P(c[0] + x * q * 0.96, c[1] + up * q * 0.33 - q * 0.02, c[2] + z * q * 0.7 + 0.03), q * r.range(0.26, 0.42), { shape: 'needles', rot: -x * 0.95 + r.bell() * 0.35, color: r.chance(0.3) ? '#1f5a4a' : '#2a4a3c', shade: r.range(0.35, 0.85), normal: P(x, up + 0.3, z), sway: 0.12, word: n.word }); }
    for (let i = 0; i < 6; i++) { const t = (i + r()) / 6 * 2 - 1; n.needle.add(P(c[0] + t * q * 1.02, c[1] - q * 0.10, c[2] + q * 0.62 * Math.sqrt(1 - t * t * 0.9) + 0.04), q * r.range(0.22, 0.32), { shape: 'needles', rot: -t * 1.35 + r.bell() * 0.3, color: '#244438', shade: r.range(0.45, 0.8), normal: P(t, 0.1, 1), sway: 0.12, word: n.word }); }
  };
  const bough = (t: number, s: number, len: number, w: number, drop = 0) => {
    const p = on(trunk, t), z = r.bell() * h * 0.07, e = P(p[0] + s * len, p[1] + len * (0.10 - drop), p[2] + z);
    limb(n, [p, P(p[0] + s * len * 0.3, p[1] + len * (0.13 - drop * 0.2), p[2] + z * 0.3), P(p[0] + s * len * 0.68, p[1] + len * (0.02 - drop * 0.8), p[2] + z * 0.8), e], R * lerp(0.62, 0.30, t), R * 0.12, { sides: 5, id, seg: 7, ink: 0.6, sway: 0.03 });
    cloud(P(e[0], e[1] + w * 0.06, e[2]), w, 1);
    if (len > h * 0.26) cloud(P(p[0] + s * len * 0.52, p[1] + len * (0.14 - drop * 0.5), p[2] + z * 0.5 + h * 0.03), w * 0.66, 1);
  };
  for (let i = 0; i < B; i++) { const t = lerp(0.42, 0.90, i / (B - 1)), s = (i % 2 ? 1 : -1) * side * (r.chance(0.12) ? -1 : 1); bough(t, s, h * lerp(0.34, 0.14, (t - 0.42) / 0.48) * r.range(0.85, 1.2), h * lerp(0.20, 0.13, (t - 0.42) / 0.48)); }
  if (o.arm) bough(0.34, Math.sign(o.arm), Math.abs(o.arm) * h, h * 0.19, 0.12);
  const top = trunk[trunk.length - 1]; cloud(P(top[0], top[1] - h * 0.01, top[2]), h * 0.17, 0);
  if (age > 0.5) { const p = on(trunk, r.range(0.2, 0.32)), s = -side; limb(n, [p, P(p[0] + s * h * 0.07, p[1] + h * 0.02, p[2] + h * 0.02), P(p[0] + s * h * 0.11, p[1] + h * 0.055, p[2] + h * 0.03)], R * 0.3, R * 0.05, { sides: 4, id, seg: 4 }); }
}

// ------------------------------------------------------------------ broad crowns

export interface CrownOpts { colors: readonly string[]; shape: Shape; /** leaf size in metres */ size: number; count: number; /** outline id; 0 (usual) = no contour around the hidden lump */ id: number; /** colour of the dark heart; '' = none */ solid?: string; sway?: number; /** share of leaves that stand off the edge */ loose?: number; thin?: number }
/** One cloud of leaves: a dark heart, leaves in three depths over it, light ones on top, a few standing off the edge. */
export function clump(n: N, r: Rng, c: V3, rx: number, ry: number, rz: number, o: CrownOpts): void {
  const C = o.colors; if (!C.length) return;
  const tone = r(), m = C.length;
  if (o.solid !== '') pad(n, P(c[0], c[1] - ry * 0.12, c[2] - rz * 0.05), rx * 0.74, ry * 0.72, rz * 0.7, { color: o.solid ?? C[Math.floor(tone * m * 0.4)], id: o.id, lobes: r.int(5, 8), seed: r() * 9, amp: 0.24, low: 0.25, nu: 14 }); // id 0 = no contour: a crown is a wash with leaves on it
  for (let i = 0; i < o.count; i++) {
    const a = r() * TAU, y = r.range(-0.55, 1), e = Math.sqrt(Math.max(0, 1 - y * y)), far = r.chance(o.loose ?? 0.14), q = far ? r.range(1.02, 1.28) : Math.pow(r.range(0.45, 1), 0.45) * 1.02, x = Math.cos(a) * e, z = Math.sin(a) * e; if (z < -0.55) continue;
    const lift = Math.sin(a * 3 + tone * 20) * 0.10, hi = clamp((y * 0.5 + 0.5) * 0.66 + tone * 0.34 + r.bell() * 0.20, 0, 0.999);
    n.leaf.add(P(c[0] + x * rx * q, c[1] + (y + lift) * ry * q, c[2] + z * rz * q + 0.02), o.size * r.range(0.72, 1.28), { shape: o.shape, color: C[Math.floor(hi * m)], shade: clamp(0.40 + y * 0.42 + r.bell() * 0.25, 0.08, 1), rot: r() * TAU, thin: r() * (o.thin ?? 0.45), normal: P(x * 0.8, y * 0.8 + 0.45, z * 0.6 + 0.4), sway: o.sway ?? 0.35, word: n.word, id: o.id });
  }
}
export interface MapleOpts { h?: number; lean?: number; /** 'red' or 'gold' */ tint?: 'red' | 'gold'; wide?: number; /** fallen leaves around the foot (default: 60 in autumn, else none) */ carpet?: number; dens?: number }
/** 紅葉. Several slender stems, foliage in floating layers. Bare in winter. */
export function maple(n: N, r: Rng, o: MapleOpts = {}): void {
  const h = o.h ?? 4, id = n.g.newId(), crown = n.g.newId(), R = h * 0.036, lean = o.lean ?? r.range(-0.12, 0.12), wide = o.wide ?? 1, C = (o.tint === 'gold' ? PAL.gold : PAL.maple)[n.season], bark = PAL.barkDark;
  const foot = limb(n, [P(0, -0.08, 0), P(h * 0.02, h * 0.10, 0), P(h * lean * 0.25, h * 0.24, 0)], R, R * 0.8, { sides: 8, flare: 0.5, id, color: bark, seg: 6 }), fork = foot[foot.length - 1];
  roots(n, r, R, 4, bark, id);
  const stems = 3, S: V3[][] = [];
  for (let i = 0; i < stems; i++) { const s = (i - 1) * 0.9 + r.bell() * 0.2, z = [-0.10, 0.12, -0.02][i] * h, top = P(fork[0] + (s * 0.20 * wide + lean * 0.6) * h, h * r.range(0.68, 0.80), z); S.push(limb(n, [fork, P(lerp(fork[0], top[0], 0.55) + s * h * 0.05, h * 0.42, z * 0.5), P(top[0] - s * h * 0.03, h * 0.58, z * 0.8), top], R * 0.62, R * 0.16, { sides: 6, id, color: bark, seg: 9 })); }
  const layers: [number, number, number, number][] = []; // x, y, z, size
  const M = 17; for (let i = 0; i < M; i++) { const a = i * 2.39996 + r() * 0.6, e = Math.sqrt((i + 0.4) / M), y = 0.95 - 0.40 * e * e - 0.10 * (i % 3) * e + r.bell() * 0.04; layers.push([fork[0] + lean * h * 0.55 + Math.cos(a) * e * h * 0.48 * wide, h * y, Math.sin(a) * e * h * 0.30, h * r.range(0.10, 0.16)]); }
  for (const [x, y, z, q] of layers) {
    const near = S.reduce((b, s) => { const p = on(s, clamp((y - h * 0.3) / (h * 0.55), 0.25, 0.9)); const d = Math.hypot(p[0] - x, p[2] - z); return d < b[0] ? ([d, p] as [number, V3]) : b; }, [1e9, fork] as [number, V3])[1];
    const tip = P(x, y - q * 0.10, z); limb(n, [near, P(lerp(near[0], x, 0.5), lerp(near[1], y, 0.7), lerp(near[2], z, 0.5)), tip], R * 0.26, R * 0.05, { sides: 4, id, color: bark, seg: 5, ink: 0.5 });
    if (C.length) clump(n, r, P(x, y, z), q * 1.45, q * 0.46, q * 1.05, { colors: C, shape: 'maple', size: h * 0.026, count: Math.round(88 * (o.dens ?? 1)), id: 0, sway: 0.4 }); else twigs(n, r, tip, P(x - near[0], h * 0.1, z - near[2]), q * 1.1, 5, bark);
  }
  if (C.length) for (let i = 0; i < (o.carpet ?? (n.season === 'autumn' ? 60 : 0)); i++) { const a = r() * TAU, d = Math.sqrt(r()) * h * 0.62, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8; n.leaf.add(P(x, 0.03 + r() * 0.02, z), h * 0.019 * r.range(0.8, 1.3), { shape: 'maple', color: r.pick(C), thin: 0.5, rot: r() * TAU, normal: P(0, 1, 0.1), sway: 0, word: n.word }); }
}
/** Fine bare twigs, drawn with the brush. Snow lies on them in winter. */
export function twigs(n: N, r: Rng, at: V3, dir: V3, len: number, count: number, color: string): void {
  const l = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = P(dir[0] / l, dir[1] / l, dir[2] / l);
  for (let i = 0; i < count; i++) {
    const a = r.range(-0.9, 0.9), b = r.range(-0.4, 0.5), c = Math.cos(a), s = Math.sin(a), q = len * r.range(0.6, 1.15), e = P(d[0] * c - d[1] * s, d[1] * c + d[0] * s + 0.12, d[2] + b * 0.5);
    const p1 = P(at[0] + e[0] * q * 0.5, at[1] + e[1] * q * 0.5, at[2] + e[2] * q * 0.5), p2 = P(at[0] + e[0] * q + r.bell() * q * 0.12, at[1] + e[1] * q + q * 0.08, at[2] + e[2] * q);
    n.ink.line([at, p1, p2], len * 0.075, { dark: 1, taper0: 0.02, taper1: 0.9, word: n.word, color, tint: 0.35, sway: 0.1 });
    const f = P(p1[0] + (p2[0] - p1[0]) * 0.4 + (e[1]) * q * 0.22 * r.sign(), p1[1] + q * 0.28, p1[2]); n.ink.line([p1, f], len * 0.045, { dark: 0.95, taper1: 0.9, word: n.word, color, sway: 0.1 });
    if (n.season === 'winter') n.ink.line([at, p1, p2].map((p) => P(p[0], p[1] + len * 0.028, p[2] + 0.02)), len * 0.05, { dark: 0.9, taper1: 0.5, taper0: 0.2, color: PAL.snow, tint: 1, word: n.word, sway: 0.1 });
  }
}

// ------------------------------------------------------------------ the tree that is already 木

export interface KiOpts { h?: number; tint?: 'red' | 'gold' | 'pine'; /** 1 = full width; the left tree of 林 is narrower */ width?: number; /** short right-hand sweep, as in the left half of 林 */ dot?: boolean; /** how leafy, 0..1.5. Too much and the sign disappears */ leafy?: number; /** the two sweeps come down to the ground as great roots (Act I trees); otherwise they are boughs */ roots?: boolean }
/** A living tree with exactly the four strokes of 木: a level bough, a trunk through it, two boughs sweeping down and out. */
export function ki(n: N, r: Rng, o: KiOpts = {}): void {
  const h = o.h ?? 6, w = (o.width ?? 1) * h, id = n.g.newId(), crown = n.g.newId(), R = h * 0.033, bark = PAL.barkDark, C = o.tint === 'pine' ? PAL.pine : (o.tint === 'gold' ? PAL.gold : PAL.maple)[n.season], b = () => r.bell() * h * 0.012;
  const T = limb(n, [P(b(), -0.1, 0), P(-h * 0.008, h * 0.18, 0), P(h * 0.010, h * 0.42, 0), P(-h * 0.004, h * 0.64, 0), P(h * 0.008, h * 0.82, 0), P(-h * 0.004, h * 0.97, 0)], R * 1.15, R * 0.24, { sides: 9, flare: 0.75, id, color: bark, seg: 18, ink: 0.85 });
  roots(n, r, R * 1.05, 6, bark, id);
  for (let i = 0; i < 14; i++) { const t = r() * 0.55, p = on(T, t), a = r.range(-1.1, 1.2), q = R * (1.12 - t * 0.7); n.ink.line([P(p[0] + Math.sin(a) * q, p[1], p[2] + Math.cos(a) * q), P(p[0] + Math.sin(a) * q * 0.98, p[1] + h * 0.03, p[2] + Math.cos(a) * q), P(p[0] + Math.sin(a + 0.15) * q * 0.94, p[1] + h * r.range(0.045, 0.08), p[2] + Math.cos(a) * q)], R * 0.12, { dark: 0.6, dry: 0.5, word: n.word }); }
  const leafy = o.leafy ?? 1, bare = !C.length;
  const cloud = (p: V3, q: number) => {
    if (bare) { twigs(n, r, p, P(p[0], h * 0.10, 0.1), q * 1.7, 6, bark); return; }
    if (o.tint === 'pine') { pad(n, P(p[0], p[1] + q * 0.1, p[2]), q * 1.3, q * 0.5, q * 0.9, { color: r.pick(PAL.pine), id: crown, seed: r() * 9 }); for (let i = 0; i < 16; i++) { const t = r.range(-1, 1); n.needle.add(P(p[0] + t * q * 1.2, p[1] + q * 0.1 + Math.sqrt(1 - t * t) * q * 0.4, p[2] + q * 0.5), q * r.range(0.32, 0.5), { shape: 'needles', rot: -t, color: '#24483c', shade: 0.75, word: n.word, sway: 0.12 }); } return; }
    clump(n, r, P(p[0], p[1] + q * 0.16, p[2] + 0.02), q * 1.35, q * 0.58, q, { colors: C, shape: 'maple', size: h * 0.019, count: Math.round(62 * leafy), id: 0, sway: 0.4, loose: 0.22 });
  };
  /** A bough that is one brush stroke: swells, thins, forks at the end, with a few leaves on the way. */
  const stroke = (pts: V3[], r0: number, r1: number, tip: number, along: number) => {
    const L = limb(n, pts, r0, r1, { sides: 7, id, color: bark, seg: 11, ink: 0.7 }), e = L[L.length - 1], f = L[L.length - 4], d = P(e[0] - f[0], e[1] - f[1], e[2] - f[2]), l = Math.hypot(d[0], d[1], d[2]) || 1, k = tip * 1.1 / l, c = P(e[0] + d[0] * k, e[1] + d[1] * k + tip * 0.35, e[2]);
    limb(n, [f, P(e[0] + d[0] * k * 0.4, e[1] + d[1] * k * 0.4 + tip * 0.35, e[2] + tip * 0.2), P(e[0] + d[0] * k * 0.7, e[1] + d[1] * k * 0.6 + tip * 0.75, e[2] + tip * 0.25)], r1 * 0.8, r1 * 0.25, { sides: 5, id, color: bark, seg: 4, ink: 0 });
    cloud(mid(e, c, 0.45), tip);
    for (let i = 0; i < along; i++) { const p = on(L, r.range(0.55, 0.85)), up = P(p[0] + r.bell() * h * 0.02, p[1] + h * r.range(0.030, 0.055), p[2] + h * 0.015); n.ink.line([p, mid(p, up), up], R * 0.32, { dark: 0.9, taper1: 0.8, word: n.word, color: bark }); cloud(up, tip * r.range(0.42, 0.56)); }
  };
  const j = on(T, 0.665), y0 = h * 0.655;
  stroke([P(j[0], y0 - h * 0.010, 0), P(-w * 0.13, y0 - h * 0.004, h * 0.012), P(-w * 0.26, y0 + h * 0.006, h * 0.008), P(-w * 0.36, y0 + h * 0.002, 0)], R * 0.80, R * 0.26, h * 0.075, 1);
  stroke([P(j[0], y0 + h * 0.004, 0), P(w * 0.13, y0 + h * 0.012, -h * 0.008), P(w * 0.26, y0 + h * 0.022, 0), P(w * 0.37, y0 + h * 0.036, h * 0.008)], R * 0.84, R * 0.28, h * 0.080, 1);
  if (o.roots) { // the sweeps grip the ground: thick where they land, toes at the end
    for (const sd of [-1, 1]) { const q = sd < 0 ? 0.36 : o.dot ? 0.17 : 0.385, y1 = o.dot && sd > 0 ? 0.36 : 0.02, L = limb(n, [P(j[0], h * 0.60, h * 0.01), P(sd * w * q * 0.26, h * lerp(0.60, y1, 0.36), h * 0.035), P(sd * w * q * 0.60, h * lerp(0.60, y1, 0.74), h * 0.05), P(sd * w * q * 0.88, h * (y1 + 0.028), h * 0.05), P(sd * w * q * 1.04, h * (y1 - 0.02), h * 0.05)], R * 0.62, R * (sd > 0 ? 0.62 : 0.48), { sides: 7, id, color: bark, seg: 11, ink: 0.75 }), e = L[L.length - 2]; if (y1 < 0.1) for (const t of [-0.4, 0.5]) limb(n, [e, P(e[0] + sd * h * 0.035, e[1] - h * 0.006, e[2] + t * h * 0.05), P(e[0] + sd * h * 0.065, -h * 0.02, e[2] + t * h * 0.09)], R * 0.36, R * 0.14, { sides: 5, id, color: bark, seg: 4, ink: 0 }); }
  } else {
  stroke([P(j[0], h * 0.615, h * 0.01), P(-w * 0.075, h * 0.505, h * 0.035), P(-w * 0.185, h * 0.360, h * 0.045), P(-w * 0.315, h * 0.262, h * 0.035), P(-w * 0.375, h * 0.245, h * 0.03)], R * 0.78, R * 0.22, h * 0.070, 0);
  if (o.dot) stroke([P(j[0], h * 0.60, h * 0.01), P(w * 0.07, h * 0.52, h * 0.03), P(w * 0.15, h * 0.44, h * 0.03)], R * 0.55, R * 0.32, h * 0.055, 0);
  else stroke([P(j[0], h * 0.605, h * 0.01), P(w * 0.085, h * 0.500, h * 0.035), P(w * 0.200, h * 0.362, h * 0.045), P(w * 0.330, h * 0.268, h * 0.035), P(w * 0.395, h * 0.256, h * 0.03)], R * 0.60, R * 0.42, h * 0.078, 0);
  }
  const top = T[T.length - 1]; cloud(top, h * 0.085); cloud(P(top[0] - h * 0.055, top[1] - h * 0.075, top[2] + h * 0.02), h * 0.045);
}
/** 林 or 森: two or three standing trees, close enough to touch, placed like the parts of the sign. Offsets in metres, to add to a position. */
export function kiGroup(count: 2 | 3, h: number): { at: V3; h: number; width: number; dot: boolean }[] {
  if (count === 2) return [{ at: [-h * 0.37, 0, 0], h: h * 0.97, width: 0.82, dot: true }, { at: [h * 0.38, 0, h * 0.02], h, width: 0.94, dot: false }];
  return [{ at: [0, 0, -h * 0.42], h: h * 1.55, width: 0.70, dot: false }, { at: [-h * 0.40, 0, h * 0.10], h: h * 0.86, width: 0.84, dot: true }, { at: [h * 0.41, 0, h * 0.12], h: h * 0.88, width: 0.92, dot: false }];
}

// ------------------------------------------------------------------ cedar

export interface CedarOpts { h?: number; /** fewer triangles for the back rows */ far?: boolean; bare?: number }
/** 杉. A ship's mast with drooping skirts: the vertical in every picture. */
export function cedar(n: N, r: Rng, o: CedarOpts = {}): void {
  const h = o.h ?? 9, far = !!o.far, id = n.g.newId(), crown = n.g.newId(), R = h * 0.026, bare = o.bare ?? 0.26, tiers = far ? 6 : 11, wd = h * r.range(0.115, 0.14);
  limb(n, [P(0, -0.1, 0), P(r.bell() * h * 0.006, h * 0.4, 0), P(0, h * 0.94, 0)], R, R * 0.2, { sides: far ? 5 : 8, seg: far ? 3 : 8, flare: 0.7, id, color: PAL.cedarBark, ink: far ? 0 : 0.8 });
  if (!far) for (let i = 0; i < 16; i++) { const a = r.range(-1.1, 1.2), y = r() * h * bare, q = R * 1.08; n.ink.line([P(Math.sin(a) * q, y, Math.cos(a) * q), P(Math.sin(a) * q * 0.96, y + h * 0.05, Math.cos(a) * q), P(Math.sin(a + 0.1) * q * 0.9, y + h * r.range(0.07, 0.12), Math.cos(a) * q)], R * 0.13, { dark: 0.6, dry: 0.6, word: n.word }); }
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = h * lerp(bare, 0.90, t), w = wd * Math.pow(1 - t * 0.94, 0.72) * (i === 0 ? 0.8 : 1) * r.range(0.88, 1.12), d = h * (0.70 / tiers) * 1.75, s = r() * 9, L = far ? 5 : 7;
    n.g.sheet(far ? 9 : 16, far ? 2 : 3, (u, v) => { const a = u * TAU, e = 1 + (0.18 * Math.sin(a * L + s) + 0.10 * Math.sin(a * (L + 4) - s)) * v; return P(Math.cos(a) * w * Math.pow(v, 0.72) * e, y + d * (1 - v) - d * 0.35 * v * v * (1 + 0.6 * Math.sin(a * L + s)), Math.sin(a) * w * Math.pow(v, 0.72) * e); }, { closedU: true, color: r.pick(PAL.cedar), kind: 'foliage', id: crown, sway: 0.06 + 0.08 * t }).shade(0.30, 1);
    if (!far) for (let k = 0; k < 11; k++) { const a = r.range(-0.4, Math.PI + 0.4), x = Math.cos(a) * w * r.range(0.45, 1.05), z = Math.sin(a) * w * 0.95 + 0.03, yy = y + d * r.range(-0.2, 0.35), l = d * r.range(0.28, 0.5), s2 = Math.sign(x) || 1; n.ink.line([P(x * 0.86, yy + l * 0.6, z), P(x, yy + l * 0.15, z + 0.02), P(x * 1.06 + s2 * l * 0.10, yy - l * 0.5, z + 0.02)], h * 0.0085, { dark: r.range(0.35, 0.8), taper0: 0.35, taper1: 0.6, word: n.word, color: '#2a4a3c', sway: 0.1 }); }
  }
}

export interface FirOpts { h?: number; /** background rows: about 200 triangles */ far?: boolean; /** snow lying on the tiers, 0..1; default: some in winter */ snow?: number }
/** 樅. A small broad fir, the winter tree. Snow lies on it in cushions. */
export function fir(n: N, r: Rng, o: FirOpts = {}): void {
  const h = o.h ?? 3, far = !!o.far, id = n.g.newId(), crown = n.g.newId(), white = n.g.newId(), tiers = far ? 4 : 6, W = h * r.range(0.25, 0.30), snow = o.snow ?? (n.season === 'winter' ? 0.8 : 0), nu = far ? 9 : 18;
  limb(n, [P(0, -0.05, 0), P(0, h * 0.3, 0)], h * 0.035, h * 0.03, { sides: 6, seg: 2, id, color: PAL.bark, ink: 0 });
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = h * lerp(0.13, 0.80, t), w = W * Math.pow(1 - t * 0.86, 0.95) * r.range(0.92, 1.08), d = h * lerp(0.26, 0.20, t), s = r() * 9, L = far ? 5 : 8;
    const at = (a: number, v: number, up: number, reach: number): V3 => { const e = 1 + (0.13 * Math.sin(a * L + s) + 0.06 * Math.sin(a * (L + 5) - s)) * v; return P(Math.cos(a) * w * Math.pow(v, 0.8) * e * reach, y + d * (1 - v) - d * 0.30 * v * v * (1 + 0.5 * Math.sin(a * L + s)) + up, Math.sin(a) * w * Math.pow(v, 0.8) * e * reach); };
    n.g.sheet(nu, far ? 2 : 3, (u, v) => at(u * TAU, v, 0, 1), { closedU: true, color: r.pick(PAL.cedar), kind: 'foliage', id: crown, sway: 0.05 + 0.06 * t }).shade(0.30, 1);
    if (snow > 0) n.g.sheet(nu, 2, (u, v) => { const a = u * TAU, q = v * clamp(0.62 + 0.28 * snow + 0.16 * Math.sin(a * 3 + s * 2), 0.3, 0.98); return at(a, q, h * 0.012 * (1 - v * 0.6), 1.03); }, { closedU: true, color: PAL.snow, kind: 'snow', id: white, sway: 0.05 + 0.06 * t });
    if (!far) for (let k = 0; k < 9; k++) { const a = r.range(-0.3, Math.PI + 0.3), v = r.range(0.72, 1), p = at(a, v, 0, 1.01), l = h * r.range(0.035, 0.06), sg = Math.sign(p[0]) || 1; n.ink.line([p, P(p[0] + sg * l * 0.4, p[1] - l * 0.35, p[2] + l * 0.3), P(p[0] + sg * l * 0.8, p[1] - l * 0.45, p[2] + l * 0.4)], h * 0.011, { dark: r.range(0.4, 0.8), taper1: 0.7, word: n.word, color: '#2a4a3c', sway: 0.1 }); }
  }
}

// ------------------------------------------------------------------ dead wood

export interface TimberOpts { /** broken-off side branches */ stubs?: number; color?: string; /** thickness at the far end, share of r */ taper?: number }
/** A dead bough or drifted mast from a to b: black, split, with a few stubs. The pieces that swing into line as 木 in I-1. */
export function timber(n: N, r: Rng, a: V3, b: V3, rad: number, o: TimberOpts = {}): void {
  const col = o.color ?? '#2b2328', L = dist(a, b), id = n.g.newId(), k = o.taper ?? 0.62, d = P((b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L), w = Math.min(rad * 0.8, L * 0.035);
  const m = (t: number): V3 => { const p = mid(a, b, t), e = t > 0 && t < 1 ? w : 0; return P(p[0] + r.bell() * e, p[1] + r.bell() * e, p[2] + r.bell() * e); };
  const path = limb(n, [m(0), m(0.2), m(0.42), m(0.66), m(0.85), m(1)], rad, rad * k, { sides: 8, seg: Math.max(8, Math.round(L / rad / 1.8)), color: col, id, ink: 0.9 });
  const side = (t: number, len: number, thick: number) => { const p = on(path, t), v = r() * TAU, u = Math.abs(d[1]) > 0.8 ? P(Math.cos(v), 0.25, Math.sin(v)) : P(d[2] * Math.cos(v) * 0.5, Math.abs(Math.sin(v)) + 0.35, -d[0] * Math.cos(v) * 0.5 + 0.3), e = P(p[0] + d[0] * len * 0.55 + u[0] * len * 0.8, p[1] + d[1] * len * 0.55 + u[1] * len * 0.8, p[2] + d[2] * len * 0.55 + u[2] * len * 0.8), q = mid(p, e, 0.55); limb(n, [p, P(q[0] + r.bell() * len * 0.08, q[1] + r.bell() * len * 0.08, q[2]), e], thick, thick * 0.22, { sides: 5, seg: 4, color: col, id, ink: 0 }); };
  for (let i = 0; i < (o.stubs ?? 4); i++) side(r.range(0.15, 0.85), rad * r.range(1.6, 4.2), rad * r.range(0.22, 0.38));
  // torn ends: splinters
  for (const [p, s2, q] of [[path[0], -1, rad], [path[path.length - 1], 1, rad * k]] as const) for (let i = 0; i < 4; i++) { const v = (i / 4) * TAU + r(), e = q * 0.55, c = P(p[0] + Math.cos(v) * e * (1 - Math.abs(d[0])), p[1] + Math.sin(v) * e * (1 - Math.abs(d[1])), p[2] + Math.cos(v + 1) * e * (1 - Math.abs(d[2]))), l = q * r.range(0.6, 1.7) * s2; n.g.cone(q * 0.42, Math.abs(l) + q * 0.4, { sides: 5, color: col, kind: 'wood', id }).along(P(c[0] - d[0] * s2 * q * 0.4, c[1] - d[1] * s2 * q * 0.4, c[2] - d[2] * s2 * q * 0.4), P(c[0] + d[0] * l, c[1] + d[1] * l, c[2] + d[2] * l)); }
}
/** What is left of a tree. */
export function stump(n: N, r: Rng, o: { r?: number; h?: number } = {}): void {
  const R = o.r ?? 0.35, h = o.h ?? R * 1.3, id = n.g.newId(), tilt = r.bell() * 0.25;
  n.g.lathe([[R * 1.35, -0.05], [R * 1.08, h * 0.25], [R * 0.96, h * 0.7], [R, h]], { sides: 11, color: PAL.bark, kind: 'wood', id }).warp((p) => { const a = Math.atan2(p[2], p[0]), k = 1 + 0.10 * Math.sin(a * 4 + tilt * 9) + 0.05 * Math.sin(a * 7); p[0] *= k; p[2] *= k; if (p[1] > h * 0.9) p[1] += p[0] * tilt; }).shade(0.5, 1);
  roots(n, r, R * 0.75, 5, PAL.bark, id);
  n.g.lathe([[R * 0.98, h - 0.005], [0, h + 0.005]], { sides: 11, color: '#d9b98a', kind: 'wood' }).warp((p) => { const a = Math.atan2(p[2], p[0]), k = 1 + 0.10 * Math.sin(a * 4 + tilt * 9) + 0.05 * Math.sin(a * 7); p[0] *= k; p[2] *= k; p[1] += p[0] * tilt; });
  for (const q of [0.3, 0.55, 0.78]) n.ink.line(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU, k = R * q * (1 + 0.08 * Math.sin(a * 4)); return P(Math.cos(a) * k, h + 0.012 + Math.cos(a) * k * tilt, Math.sin(a) * k); }), R * 0.05, { dark: 0.55, taper0: 0.02, taper1: 0.05, word: n.word });
}

// ------------------------------------------------------------------ bamboo and willow

export interface BambooOpts { h?: number; stems?: number; spread?: number }
/** 竹. Culms with a pale ring at every joint, leaves laid down in threes the way every student of ink begins. */
export function bamboo(n: N, r: Rng, o: BambooOpts = {}): void {
  const h = o.h ?? 6, m = o.stems ?? 7, sp = o.spread ?? h * 0.42, winter = n.season === 'winter';
  for (let i = 0; i < m; i++) {
    const x = ((i + 0.5) / m * 2 - 1) * sp * 0.8 + r.bell() * sp * 0.18, z = r.bell() * sp * 0.7, H = h * r.range(0.66, 1.08), R = h * r.range(0.0095, 0.0150), a = r() * TAU, arc = (winter ? 0.20 : 0.10) * r.range(0.6, 1.3), C = PAL.bamboo[i % 3], id = n.g.newId();
    const at = (t: number): V3 => P(x + Math.cos(a) * H * arc * t * t * t, H * t * (1 - arc * 0.35 * t * t), z + Math.sin(a) * H * arc * t * t * t * 0.7), joints = 11;
    for (let k = 0; k < joints; k++) { const t0 = Math.pow(k / joints, 0.92), t1 = Math.pow((k + 1) / joints, 0.92), q = 1 - t0 * 0.7; n.g.tube([at(t0), at((t0 + t1) / 2), at(t1)], (t) => R * q * (t < 0.05 || t > 0.95 ? 1.28 : 1), { sides: 6, color: C, kind: 'wood', id, sway: 0.18 * t0 * t0, caps: k === joints - 1 }); const p = at(t1); n.ink.line([P(p[0] - R * q * 1.3, p[1], p[2] + R * q), P(p[0], p[1] - R * 0.4, p[2] + R * q * 1.35), P(p[0] + R * q * 1.3, p[1], p[2] + R * q)], R * 0.7, { dark: 0.75, taper0: 0.2, taper1: 0.2, word: n.word, sway: 0.18 * t1 * t1 }); }
    for (let k = 0; k < 15; k++) { const crown = n.g.newId(); // sprays: a short twig, three to five blades hanging from its end
      const t = Math.pow(r.range(0.16, 1), 0.6), p = at(t), s = r.sign(), l = h * r.range(0.05, 0.12), e = P(p[0] + s * l, p[1] + l * r.range(-0.1, 0.5), p[2] + r.bell() * l), sw = 0.3 + 0.3 * t; n.ink.line([p, P(p[0] + s * l * 0.5, p[1] + l * 0.32, (p[2] + e[2]) / 2), e], R * 0.55, { dark: 0.8, taper1: 0.5, word: n.word, sway: sw, color: C });
      const b = r.int(3, 5); for (let q = 0; q < b; q++) { const v = s * lerp(-0.25, 1.45, (q + r() * 0.5) / b), L = h * r.range(0.030, 0.052); n.leaf.add(P(e[0] + Math.sin(v) * L * 0.8, e[1] - Math.cos(v) * L * 0.8, e[2] + 0.02 * q), L, { shape: 'blade', color: r.pick(PAL.bambooLeaf), rot: Math.PI + v, shade: r.range(0.35, 1), normal: P(s * 0.4, 0.7, 0.5), sway: sw, word: n.word, id: crown }); }
    }
  }
}
export interface WillowOpts { h?: number; lean?: number; strands?: number }
/** 柳. Thick old trunk, strands to the water. Nothing in the kit moves more beautifully. */
export function willow(n: N, r: Rng, o: WillowOpts = {}): void {
  const h = o.h ?? 5.5, lean = o.lean ?? r.range(-0.2, 0.2), id = n.g.newId(), crown = n.g.newId(), R = h * 0.055, bark = PAL.barkGrey, bare = n.season === 'winter', C = n.season === 'autumn' ? ['#d9b94e', '#c9a544', '#e6cb6c'] : n.season === 'spring' ? ['#b5d078', '#a2c168', '#cbdf94'] : PAL.willow;
  const T = limb(n, [P(0, -0.1, 0), P(lean * h * 0.10, h * 0.16, 0), P(lean * h * 0.42, h * 0.36, h * 0.02), P(lean * h * 0.55, h * 0.52, 0)], R, R * 0.62, { sides: 9, seg: 10, flare: 0.5, id, color: bark, ink: 0.85 }); roots(n, r, R, 6, bark, id);
  const f = T[T.length - 1], K = 13;
  for (let i = 0; i < K; i++) {
    const a = i * 2.39996 + r() * 0.4, c = Math.cos(a), s = Math.sin(a) * 0.8, q0 = Math.sqrt((i + 0.6) / K), l = h * 0.36 * q0, top = P(f[0] + c * l, h * (1.02 - 0.22 * q0 * q0) * r.range(0.95, 1.02), f[2] + s * l), L = limb(n, [f, P(f[0] + c * l * 0.35, h * 0.70, f[2] + s * l * 0.35), top, P(f[0] + c * l * 1.35, top[1] - h * 0.05, f[2] + s * l * 1.35)], R * 0.42, R * 0.06, { sides: 5, seg: 8, id, color: bark, ink: 0.5, sway: 0.04 });
    const m = Math.round((o.strands ?? 143) / K);
    for (let k = 0; k < m; k++) { const p = on(L, r.range(0.30, 1)), len = Math.min(p[1] - 0.12, h * r.range(0.30, 0.80)), dx = c * h * r.range(0.02, 0.10) + r.bell() * h * 0.02, dz = s * h * 0.05 + r.bell() * h * 0.02, pt = (t: number): V3 => P(p[0] + dx * Math.pow(t, 0.6), p[1] - len * Math.pow(t, 1.25) + h * 0.015 * Math.sin(t * 3), p[2] + dz * t), sw = 0.75;
      n.ink.line([0, 0.15, 0.4, 0.7, 1].map(pt), h * 0.0048, { dark: 0.75, taper0: 0.05, taper1: 0.6, word: n.word, sway: sw, color: bare ? bark : C[1], tint: 0.6 });
      if (!bare) { const q = 11; for (let j = 1; j <= q; j++) { const t = j / q, w = pt(t); n.leaf.add(P(w[0] + r.bell() * h * 0.008, w[1], w[2] + 0.01), h * r.range(0.020, 0.030), { shape: 'slip', color: C[Math.min(2, Math.floor((1 - t) * 1.4 + r() * 1.6))], rot: Math.PI + r.range(-0.75, 0.75), shade: r.range(0.4, 1), normal: P(c * 0.6, 0.35, 0.7), sway: sw * t * t, word: n.word, id: crown }); } } }
  }
}

// ------------------------------------------------------------------ blossom and fruit

export interface BlossomOpts { h?: number; lean?: number; white?: boolean; dens?: number }
/** 桜. Dark ringed trunk, clouds of pale petals. Green in summer, red in autumn, bare in winter. */
export function cherry(n: N, r: Rng, o: BlossomOpts = {}): void {
  const h = o.h ?? 5, lean = o.lean ?? r.range(-0.2, 0.2), id = n.g.newId(), crown = n.g.newId(), R = h * 0.046, bark = PAL.cherryBark, S = n.season, C = S === 'spring' ? PAL.cherry : S === 'summer' ? PAL.maple.summer : S === 'autumn' ? ['#b8412e', '#d0643a', '#e08a4a', '#a8382e'] : [], shape: Shape = S === 'spring' ? 'blossom' : 'oval';
  const T = limb(n, [P(0, -0.1, 0), P(h * 0.03, h * 0.14, 0), P(lean * h * 0.3 - h * 0.02, h * 0.30, h * 0.01), P(lean * h * 0.5, h * 0.42, 0)], R, R * 0.7, { sides: 9, seg: 10, flare: 0.5, id, color: bark, ink: 0.85 }); roots(n, r, R, 5, bark, id);
  for (let i = 0; i < 13; i++) { const t = r.range(0.08, 0.95), p = on(T, t), q = R * (1.05 - t * 0.28), a = r.range(-0.9, 0.9), w = r.range(0.3, 0.75); n.ink.line([-1, 0, 1].map((k) => P(p[0] + Math.sin(a + k * w) * q, p[1] + 0.01 * k, p[2] + Math.cos(a + k * w) * q)), R * 0.13, { dark: 0.7, taper0: 0.3, taper1: 0.3, word: n.word }); }
  const f = T[T.length - 1], B = 7;
  for (let i = 0; i < B; i++) {
    const a = (i / B) * TAU + r() * 0.6, c = Math.cos(a), s = Math.sin(a) * 0.65, l = h * r.range(0.30, 0.52), up = h * r.range(0.16, 0.42) * (1.25 - Math.abs(c) * 0.5), e = P(f[0] + c * l, f[1] + up, f[2] + s * l), L = limb(n, [f, P(f[0] + c * l * 0.30, f[1] + up * 0.50, f[2] + s * l * 0.3), P(f[0] + c * l * 0.62, f[1] + up * 0.72 + h * 0.03 * r.bell(), f[2] + s * l * 0.65), e], R * 0.56, R * 0.12, { sides: 6, seg: 8, id, color: bark, ink: 0.6, sway: 0.03 });
    if (!C.length) { for (const t of [0.55, 0.8, 1]) twigs(n, r, on(L, t), P(c, 0.55, s), h * 0.13, 4, bark); continue; }
    for (const [t, q] of [[1, 0.155], [0.72, 0.125], [0.45, 0.09]] as const) { const p = on(L, t); clump(n, r, P(p[0] + r.bell() * h * 0.03, p[1] + h * q * 0.42, p[2] + r.bell() * h * 0.03), h * q * 1.25, h * q * 0.78, h * q, { colors: C, shape, size: h * (S === 'spring' ? 0.0205 : 0.022), count: Math.round((S === 'spring' ? 92 : 60) * (o.dens ?? 1)), id: 0, solid: S === 'spring' ? '#e6b4bd' : undefined, sway: 0.3, loose: 0.22, thin: 0.3 } as CrownOpts); }
  }
  if (S === 'spring') for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.sqrt(r()) * h * 0.66; n.leaf.add(P(Math.cos(a) * d, 0.03, Math.sin(a) * d * 0.8), h * 0.010, { shape: 'oval', color: r.pick(PAL.cherry), rot: r() * TAU, thin: 0.3, normal: P(0, 1, 0.1), sway: 0, word: n.word }); }
}
/** 梅. Black angular wood, straight young shoots, few round blossoms, sometimes in the snow. The first to flower. */
export function plum(n: N, r: Rng, o: BlossomOpts = {}): void {
  const h = o.h ?? 3.4, id = n.g.newId(), R = h * 0.055, bark = '#4a3a3a', lean = o.lean ?? r.range(-0.3, 0.3), C = o.white ? PAL.plumWhite : PAL.plum, S = n.season, bloom = S === 'spring' || S === 'winter', sd = lean < 0 ? -1 : 1;
  const T = limb(n, [P(0, -0.1, 0), P(-sd * h * 0.05, h * 0.16, 0), P(sd * h * 0.10, h * 0.30, h * 0.02), P(sd * h * 0.05, h * 0.46, 0), P(sd * h * 0.20, h * 0.60, 0)], R, R * 0.4, { sides: 7, seg: 14, flare: 0.5, id, color: bark, ink: 0.9 }); roots(n, r, R, 5, bark, id);
  const shoot = (p: V3, d: V3, l: number) => { // a straight whip with blossoms sitting tight on the wood
    const e = P(p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l); n.ink.line([p, P(p[0] + d[0] * l * 0.5 + r.bell() * l * 0.03, p[1] + d[1] * l * 0.5, p[2] + d[2] * l * 0.5), e], h * 0.011, { dark: 0.95, taper0: 0.02, taper1: 0.75, word: n.word, color: bark, sway: 0.12 });
    if (bloom) for (let k = 0; k < 6; k++) { const t = r.range(0.08, 0.98), q = mid(p, e, t), bud = r.chance(0.3); n.leaf.add(P(q[0] + r.bell() * h * 0.008, q[1] + r.bell() * h * 0.008, q[2] + 0.02), h * (bud ? 0.010 : r.range(0.019, 0.026)), { shape: bud ? 'dab' : 'plum', color: r.pick(C), rot: r() * TAU, thin: r() * 0.35, shade: r.range(0.6, 1), normal: P(0, 0.4, 0.9), sway: 0.12 * t, word: n.word }); }
    else for (let k = 0; k < 7; k++) { const t = r.range(0.1, 1), q = mid(p, e, t); n.leaf.add(P(q[0], q[1], q[2] + 0.02), h * 0.026, { shape: 'oval', color: r.pick(S === 'summer' ? PAL.maple.summer : PAL.gold.autumn), rot: r() * TAU, thin: 0.3, shade: r.range(0.5, 1), sway: 0.2, word: n.word }); }
    if (S === 'winter') n.ink.line([p, e].map((v) => P(v[0], v[1] + h * 0.007, v[2] + 0.02)), h * 0.009, { dark: 0.9, color: PAL.snow, tint: 1, taper0: 0.2, taper1: 0.4, word: n.word, sway: 0.12 });
  };
  const arm = (p: V3, s: number, l: number, up: number, r0: number, depth: number) => { const k1 = P(p[0] + s * l * 0.45, p[1] + up * l * 0.75, p[2] + r.bell() * l * 0.25), k2 = P(p[0] + s * l * 0.75, p[1] + up * l * 0.55, p[2] + r.bell() * l * 0.3), e = P(p[0] + s * l * 1.15, p[1] + up * l * 1.2, p[2] + r.bell() * l * 0.3), L = limb(n, [p, k1, k2, e], r0, r0 * 0.3, { sides: 5, seg: 9, id, color: bark, ink: 0.7 }); for (let i = 0; i < 5; i++) { const q = on(L, r.range(0.3, 1)); shoot(q, P(s * r.range(-0.15, 0.55), 1, r.bell() * 0.3), h * r.range(0.12, 0.26)); } if (depth) arm(on(L, 0.55), -s * 0.6, l * 0.6, 1.0, r0 * 0.5, depth - 1); };
  arm(on(T, 0.42), -sd, h * 0.30, 0.55, R * 0.5, 1); arm(on(T, 0.72), -sd * 0.9, h * 0.26, 0.9, R * 0.42, 0); arm(T[T.length - 1], sd, h * 0.30, 0.40, R * 0.4, 1); arm(on(T, 0.58), sd * 0.8, h * 0.26, 0.15, R * 0.4, 0); for (let i = 0; i < 4; i++) shoot(on(T, r.range(0.7, 1)), P(r.bell() * 0.4, 1, r.bell() * 0.3), h * 0.24);
}
/** 柿. A bare tree hung with small orange suns. Leaves only in summer. */
export function persimmon(n: N, r: Rng, o: { h?: number; fruit?: number } = {}): void {
  const h = o.h ?? 4.4, id = n.g.newId(), crown = n.g.newId(), R = h * 0.040, bark = PAL.barkGrey, S = n.season, C = S === 'summer' || S === 'spring' ? PAL.maple[S] : S === 'autumn' ? ['#a8402a', '#8e3626', '#b8562e'] : [];
  const T = limb(n, [P(0, -0.1, 0), P(h * 0.01, h * 0.2, 0), P(-h * 0.02, h * 0.42, 0), P(h * 0.03, h * 0.66, 0), P(0, h * 0.86, 0)], R, R * 0.22, { sides: 8, seg: 14, flare: 0.4, id, color: bark, ink: 0.85 }); roots(n, r, R, 4, bark, id);
  const fruit = (p: V3) => { const q = h * r.range(0.018, 0.024); n.ink.line([P(p[0], p[1] + q * 1.2, p[2]), P(p[0], p[1] + q * 0.7, p[2])], q * 0.28, { dark: 0.9, taper1: 0.2, word: n.word }); n.g.sphere(q, { seg: 8, color: r.pick(PAL.fruit), kind: 'matte' }).scale(1.08, 0.86, 1.08).at(p); n.g.lathe([[q * 0.62, q * 0.66], [0, q * 0.92]], { sides: 4, color: '#5a6a3c', kind: 'foliage' }).at(p); if (S === 'winter') n.g.sphere(q * 0.86, { seg: 7, color: PAL.snow, kind: 'snow' }).scale(1, 0.42, 1).move(p[0], p[1] + q * 0.78, p[2]); };
  let left = S === 'autumn' || S === 'winter' ? (o.fruit ?? 34) : 0; const B = 9;
  for (let i = 0; i < B; i++) {
    const t = lerp(0.40, 0.97, i / (B - 1)), p = on(T, t), s = i % 2 ? 1 : -1, l = h * lerp(0.42, 0.15, (t - 0.4) / 0.57) * r.range(0.85, 1.15), z = r.bell() * l * 0.5, L = limb(n, [p, P(p[0] + s * l * 0.35, p[1] + l * 0.30, p[2] + z * 0.4), P(p[0] + s * l * 0.72, p[1] + l * 0.32, p[2] + z * 0.8), P(p[0] + s * l, p[1] + l * 0.16, p[2] + z)], R * lerp(0.5, 0.25, t), R * 0.07, { sides: 5, seg: 8, id, color: bark, ink: 0.55 });
    for (const q of [0.5, 0.75, 1]) { const e = on(L, q); twigs(n, r, e, P(s, 0.25, z), h * 0.085, 3, bark); if (C.length) for (let k = 0; k < (S === 'autumn' ? 2 : 22); k++) n.leaf.add(P(e[0] + r.bell() * h * 0.085, e[1] + r.bell() * h * 0.06, e[2] + r.bell() * h * 0.06), h * r.range(0.022, 0.032), { shape: 'oval', color: r.pick(C), rot: r() * TAU, thin: r() * 0.4, shade: r.range(0.4, 1), sway: 0.3, word: n.word, id: crown }); for (let k = 0; k < 2 && left > 0; k++, left--) fruit(P(e[0] + r.bell() * h * 0.05, e[1] - h * r.range(0.035, 0.07), e[2] + 0.02 + r.bell() * h * 0.03)); }
  }
}
