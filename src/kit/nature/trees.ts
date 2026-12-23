/** Trees. Each function builds one around the origin; Nature stands it in the landscape. */
import { clamp, curve, deg, lerp, noise2, smoothstep, TAU, type Rng, type V3 } from '../geo';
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
export function pad(n: N, c: V3, rx: number, ry: number, rz: number, o: { color: string; id: number; lobes?: number; seed?: number; sway?: number; low?: number; amp?: number; nu?: number }): void {
  const L = o.lobes ?? 5, s = (o.seed ?? 1) * 1.7, amp = o.amp ?? 0.16;
  n.g.sheet(o.nu ?? 18, 5, (u, v) => {
    const a = u * TAU, dome = v < 0.8, t = dome ? v / 0.8 : 1, q = dome ? Math.sin(t * Math.PI / 2) : lerp(1, 0.35, (v - 0.8) / 0.2);
    const e = 1 + amp * Math.sin(a * L + s) * q + amp * 0.5 * Math.sin(a * (L * 2 - 1) + s * 2.3) * q;
    return P(c[0] + Math.cos(a) * rx * q * e, c[1] + (dome ? Math.cos(t * Math.PI / 2) * ry * (1 + 0.12 * Math.sin(a * 3 + s)) : -ry * 0.16) + ry * 0.12 * Math.sin(a * L + s) * q, c[2] + Math.sin(a) * rz * q * e);
  }, { closedU: true, color: o.color, kind: 'foliage', id: o.id, sway: o.sway ?? 0.12 }).shade(o.low ?? 0.35, 1);
}

// ------------------------------------------------------------------ pine

export interface PineOpts { /** height in metres */ h?: number; /** leans this share of its height, + = right */ lean?: number; /** length of one long low arm, share of the height; sign = side */ arm?: number; boughs?: number; /** 0 = young and upright, 1 = old and crooked */ age?: number }
/** 松. A crooked trunk, level clouds of needles. No two seeds alike. */
export function pine(n: N, r: Rng, o: PineOpts = {}): void {
  const h = o.h ?? 5, age = o.age ?? 0.7, lean = o.lean ?? r.range(-0.18, 0.18), id = n.g.newId(), crown = n.g.newId(), R = h * 0.042, side = r.sign(), B = o.boughs ?? 6;
  const T: V3[] = [P(0, -0.1, 0)];
  for (let i = 1; i <= 6; i++) { const t = i / 6; T.push(P(h * (lean * t * t + age * 0.075 * side * Math.sin(t * 7.2) * (1 - t * 0.35)), h * t * 0.94, h * age * 0.05 * Math.cos(t * 5.3 + 1) - h * age * 0.03)); }
  const trunk = limb(n, T, R, R * 0.2, { sides: 8, seg: 18, flare: 0.55, id, ink: 0.85 });
  roots(n, r, R * 1.1, 5, PAL.bark, id);
  // bark: short curved cuts, thick on the shaded side
  for (let i = 0; i < 34; i++) { const t = r() * 0.62, p = on(trunk, t), q = R * (1.1 - t), a = r.range(-1.2, 1.3), x = p[0] + Math.sin(a) * q, z = p[2] + Math.cos(a) * q, w = q * r.range(0.35, 0.7); n.ink.line([P(x - w * 0.5, p[1] + w * 0.35, z), P(x, p[1] - w * 0.15, z + 0.01), P(x + w * 0.5, p[1] + w * 0.4, z)], R * 0.16, { dark: 0.7, taper0: 0.2, taper1: 0.4, word: n.word }); }
  const cloud = (c: V3, w: number, k: number) => { // several cushions that read as one cloud
    const m = k > 0 ? 3 : 4; for (let i = 0; i < m; i++) { const t = (i / (m - 1)) * 2 - 1, q = w * (0.60 - 0.18 * Math.abs(t)) * r.range(0.9, 1.15), p = P(c[0] + t * w * 0.72, c[1] + (1 - t * t) * w * 0.12 + r.bell() * w * 0.03, c[2] + r.bell() * w * 0.22); pad(n, p, q, q * 0.36, q * 0.72, { color: r.pick(PAL.pine), id: crown, lobes: r.int(4, 6), seed: r() * 9, low: 0.3 }); burst(p, q); }
  };
  const burst = (c: V3, q: number) => {
    const m = 15; for (let i = 0; i < m; i++) { const a = r() * TAU, e = Math.sqrt(r()), x = Math.cos(a) * e, z = Math.sin(a) * e; if (z < -0.45) continue; const up = Math.sqrt(Math.max(0, 1 - e * e)); n.needle.add(P(c[0] + x * q * 0.96, c[1] + up * q * 0.33 - q * 0.02, c[2] + z * q * 0.7 + 0.03), q * r.range(0.26, 0.42), { shape: 'needles', rot: -x * 0.95 + r.bell() * 0.35, color: r.chance(0.3) ? '#1f5a4a' : '#2a4a3c', shade: r.range(0.35, 0.85), normal: P(x, up + 0.3, z), sway: 0.12, word: n.word }); }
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

export interface CrownOpts { colors: readonly string[]; shape: Shape; /** leaf size in metres */ size: number; count: number; id: number; /** colour of the dark heart; '' = none */ solid?: string; sway?: number; /** share of leaves that stand off the edge */ loose?: number; thin?: number }
/** One cloud of leaves: a dark heart, leaves in three depths over it, light ones on top, a few standing off the edge. */
export function clump(n: N, r: Rng, c: V3, rx: number, ry: number, rz: number, o: CrownOpts): void {
  const C = o.colors; if (!C.length) return;
  const tone = r(), m = C.length;
  if (o.solid !== '') pad(n, P(c[0], c[1] - ry * 0.12, c[2] - rz * 0.05), rx * 0.74, ry * 0.72, rz * 0.7, { color: o.solid ?? C[Math.floor(tone * m * 0.4)], id: o.id, lobes: r.int(5, 8), seed: r() * 9, amp: 0.24, low: 0.25, nu: 14 });
  for (let i = 0; i < o.count; i++) {
    const a = r() * TAU, y = r.range(-0.55, 1), e = Math.sqrt(Math.max(0, 1 - y * y)), far = r.chance(o.loose ?? 0.14), q = far ? r.range(1.02, 1.28) : Math.pow(r.range(0.45, 1), 0.45) * 1.02, x = Math.cos(a) * e, z = Math.sin(a) * e; if (z < -0.55) continue;
    const lift = Math.sin(a * 3 + tone * 20) * 0.10, hi = clamp((y * 0.5 + 0.5) * 0.66 + tone * 0.34 + r.bell() * 0.20, 0, 0.999);
    n.leaf.add(P(c[0] + x * rx * q, c[1] + (y + lift) * ry * q, c[2] + z * rz * q + 0.02), o.size * r.range(0.72, 1.28), { shape: o.shape, color: C[Math.floor(hi * m)], shade: clamp(0.40 + y * 0.42 + r.bell() * 0.25, 0.08, 1), rot: r() * TAU, thin: r() * (o.thin ?? 0.45), normal: P(x * 0.8, y * 0.8 + 0.45, z * 0.6 + 0.4), sway: o.sway ?? 0.35, word: n.word, id: o.id });
  }
}
export interface MapleOpts { h?: number; lean?: number; /** 'red' or 'gold' */ tint?: 'red' | 'gold'; wide?: number; /** fallen leaves around the foot */ carpet?: number; dens?: number }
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
    if (C.length) clump(n, r, P(x, y, z), q * 1.45, q * 0.46, q * 1.05, { colors: C, shape: 'maple', size: h * 0.026, count: Math.round(88 * (o.dens ?? 1)), id: crown, sway: 0.4 }); else twigs(n, r, tip, P(x - near[0], h * 0.1, z - near[2]), q * 1.1, 5, bark);
  }
  if (C.length) for (let i = 0; i < (o.carpet ?? 60); i++) { const a = r() * TAU, d = Math.sqrt(r()) * h * 0.62, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8; n.leaf.add(P(x, 0.03 + r() * 0.02, z), h * 0.019 * r.range(0.8, 1.3), { shape: 'maple', color: r.pick(C), thin: 0.5, rot: r() * TAU, normal: P(0, 1, 0.1), sway: 0, word: n.word }); }
}
/** Fine bare twigs, drawn with the brush. Snow lies on them in winter. */
export function twigs(n: N, r: Rng, at: V3, dir: V3, len: number, count: number, color: string): void {
  const l = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = P(dir[0] / l, dir[1] / l, dir[2] / l);
  for (let i = 0; i < count; i++) {
    const a = r.range(-0.9, 0.9), b = r.range(-0.4, 0.5), c = Math.cos(a), s = Math.sin(a), q = len * r.range(0.6, 1.15), e = P(d[0] * c - d[1] * s, d[1] * c + d[0] * s + 0.12, d[2] + b * 0.5);
    const p1 = P(at[0] + e[0] * q * 0.5, at[1] + e[1] * q * 0.5, at[2] + e[2] * q * 0.5), p2 = P(at[0] + e[0] * q + r.bell() * q * 0.12, at[1] + e[1] * q + q * 0.08, at[2] + e[2] * q);
    n.ink.line([at, p1, p2], len * 0.055, { dark: 0.9, taper0: 0.02, taper1: 0.9, word: n.word, color, sway: 0.1 });
    const f = P(p1[0] + (p2[0] - p1[0]) * 0.4 + (e[1]) * q * 0.22 * r.sign(), p1[1] + q * 0.28, p1[2]); n.ink.line([p1, f], len * 0.032, { dark: 0.85, taper1: 0.9, word: n.word, color, sway: 0.1 });
    if (n.season === 'winter') n.ink.line([at, p1, p2].map((p) => P(p[0], p[1] + len * 0.028, p[2] + 0.02)), len * 0.05, { dark: 0.9, taper1: 0.5, taper0: 0.2, color: PAL.snow, tint: 1, word: n.word, sway: 0.1 });
  }
}

// ------------------------------------------------------------------ the tree that is already 木

export interface KiOpts { h?: number; tint?: 'red' | 'gold' | 'pine'; /** 1 = full width; the left tree of 林 is narrower */ width?: number; /** short right-hand sweep, as in the left half of 林 */ dot?: boolean; /** how leafy, 0..1.5. Too much and the sign disappears */ leafy?: number }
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
    clump(n, r, P(p[0], p[1] + q * 0.16, p[2] + 0.02), q * 1.35, q * 0.58, q, { colors: C, shape: 'maple', size: h * 0.019, count: Math.round(62 * leafy), id: crown, sway: 0.4, loose: 0.22 });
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
  stroke([P(j[0], h * 0.615, h * 0.01), P(-w * 0.075, h * 0.505, h * 0.035), P(-w * 0.185, h * 0.360, h * 0.045), P(-w * 0.315, h * 0.262, h * 0.035), P(-w * 0.375, h * 0.245, h * 0.03)], R * 0.78, R * 0.22, h * 0.070, 0);
  if (o.dot) stroke([P(j[0], h * 0.60, h * 0.01), P(w * 0.07, h * 0.52, h * 0.03), P(w * 0.15, h * 0.44, h * 0.03)], R * 0.55, R * 0.32, h * 0.055, 0);
  else stroke([P(j[0], h * 0.605, h * 0.01), P(w * 0.085, h * 0.500, h * 0.035), P(w * 0.200, h * 0.362, h * 0.045), P(w * 0.330, h * 0.268, h * 0.035), P(w * 0.395, h * 0.256, h * 0.03)], R * 0.60, R * 0.42, h * 0.078, 0);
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
void deg; void noise2; void smoothstep;
