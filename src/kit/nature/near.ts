/**
 * Something near: a branch, a few reeds, large and dark at the edge of the picture, as Hiroshige put them there. It gives a wide picture its depth: it
 * moves more than the rest when the camera does, and close views fly past it. One draw call each, no shadow, cut out of paper with one clear outline.
 *
 *   near(ctx, SHOTS.main, { kind: 'maple', corner: 'tr', reach: 0.5, word: ch('木') });
 *
 * It hangs where a corner of that shot is, `share` of the way from the eye to what the shot looks at. Its foot lies well outside, so that squarer
 * windows show no end. Keep it away from everything she can click, and from the leaves and the bag (lower left).
 */
import { Matrix4, type Mesh, type Vector3Tuple } from 'three';
import type { Shot } from '../../core/camera';
import type { SceneCtx } from '../../core/scene';
import { clamp, curve, Geo, lerp, rng, TAU, type Rng, type V3 } from '../geo';

export interface NearOpts {
  kind: 'maple' | 'pine' | 'fir' | 'plum' | 'willow' | 'reeds';
  corner: 'tl' | 'tr' | 'bl' | 'br';
  /** How far it comes into the picture, in picture heights (default .42). */ reach?: number;
  /** Where on the way from the eye to the look point, 0..1 (default .4). */ share?: number;
  /** Moves the foot along the edge, picture heights: + = towards the middle, + = away from the edge into the picture. */ shift?: readonly [number, number];
  /** Snow lies on it. */ snow?: boolean;
  colors?: readonly string[]; bark?: string; word?: number; seed?: number;
}
const D = Math.PI / 180;
const WOOD = '#3a2723', LOOKS: Record<NearOpts['kind'], readonly string[]> = {
  maple: ['#c5412a', '#b5331f', '#d8592c', '#e07a34', '#a62c22'], pine: ['#24524a', '#2f6656', '#1d443f', '#38735c'], fir: ['#1f4f4a', '#2a6156', '#183f40', '#356f5e'],
  plum: ['#f3dfe2', '#fbeef0', '#efc9d2', '#f7e2e6'], willow: ['#7fa06a', '#6c8f5e', '#93b077'], reeds: ['#5f6f4a', '#74804f', '#4c5c42', '#8a8a5a'],
};

/** World matrix of a corner: x runs into the picture, y up, z towards the eye, 1 = the height of the picture there. */
function seat(s: Shot, corner: NearOpts['corner'], share: number, shift: readonly [number, number]): Matrix4 {
  const yaw = (s.yaw ?? 25) * D, pitch = (s.pitch ?? 24) * D, half = Math.tan(((s.fov ?? 20) * D) / 2), [w, h] = s.frame ?? [16, 9], dist = Math.max(h / 2 / half, w / 2 / ((half * 16) / 9)), d = dist * share, H = 2 * half * d;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), R: Vector3Tuple = [cy, 0, -sy], F: Vector3Tuple = [-sy * cp, -sp, -cy * cp], U: Vector3Tuple = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
  const right = corner[1] === 'r', top = corner[0] === 't', X = (right ? 1 : -1) * (8 / 9 - shift[0]), Y = (top ? 1 : -1) * (0.5 - shift[1]), o = [0, 1, 2].map((i) => s.look![i] - F[i] * (dist - d) + (R[i] * X + U[i] * Y) * H), k = right ? -H : H;
  return new Matrix4().set(R[0] * k, U[0] * H, -F[0] * H, o[0], R[1] * k, U[1] * H, -F[1] * H, o[1], R[2] * k, U[2] * H, -F[2] * H, o[2], 0, 0, 0, 1);
}
/** A star of points around a middle, seen from the front and from behind: a leaf, a flower, a burst of needles. */
function star(g: Geo, c: V3, ring: readonly (readonly [number, number])[], size: number, rot: number, tilt: readonly [number, number], color: string, o: { shade?: number; id?: number; sway?: number; kind?: 'foliage' | 'matte' | 'snow' } = {}): void {
  const cs = Math.cos(rot), sn = Math.sin(rot), s = g.begin({ color, kind: o.kind ?? 'matte', shade: o.shade ?? 1, id: o.id ?? g.newId(), sway: o.sway ?? 0.10 }), at = (x: number, y: number): V3 => { const X = (x * cs - y * sn) * size, Y = (x * sn + y * cs) * size; return [c[0] + X, c[1] + Y, c[2] + X * tilt[0] + Y * tilt[1]]; };
  const m = g.v(...c, 0.5, 0.5), v = ring.map(([a, r]) => { const p = at(Math.sin(a) * r, Math.cos(a) * r); return g.v(...p, 0.5 + Math.sin(a) * r * 0.5, 0.5 + Math.cos(a) * r * 0.5); });
  for (let i = 0; i < v.length; i++) { const b = v[(i + 1) % v.length]; g.t(m, b, v[i]); } g.end(s);
}
const MAPLE: (readonly [number, number])[] = []; for (let i = -3; i <= 3; i++) { const L = [1, 0.94, 0.72, 0.38][Math.abs(i)]; if (i > -3) MAPLE.push([(i - 0.5) * 0.80, 0.26]); MAPLE.push([i * 0.80 - 0.10, L * 0.80], [i * 0.80, L], [i * 0.80 + 0.10, L * 0.80]); } MAPLE.push([Math.PI - 0.16, 0.10], [Math.PI, 0.55], [Math.PI + 0.16, 0.10]);
const PLUM: (readonly [number, number])[] = Array.from({ length: 20 }, (_, i) => [(i / 20) * TAU, 0.62 + 0.38 * Math.pow(Math.abs(Math.cos((i / 20) * TAU * 2.5)), 0.6)] as const);

export function near(ctx: SceneCtx, shot: Shot, o: NearOpts): Mesh {
  const g = new Geo(o.seed ?? 5), r = rng((o.seed ?? 5) * 77 + 3), L = o.reach ?? 0.42, C = o.colors ?? LOOKS[o.kind];
  g.group(() => { KINDS[o.kind](g, r, L, C, o); }, { word: o.word ?? 0, line: 'normal' }).matrix(seat(shot, o.corner, o.share ?? 0.4, o.shift ?? [0, 0]));
  return ctx.add(g, { shadow: false });
}
type Build = (g: Geo, r: Rng, L: number, C: readonly string[], o: NearOpts) => void;
/** The bough itself, from outside the corner inwards, a little crooked; returns a point on it. */
function bough(g: Geo, r: Rng, L: number, o: NearOpts, drop: number, thick: number): (t: number) => V3 {
  const up = o.corner[0] === 't' ? 1 : -1, id = g.newId(), P: V3[] = [[-0.34, up * 0.24, 0], [-0.16, up * 0.13, 0.02]]; for (let i = 0; i <= 5; i++) { const t = i / 5; P.push([lerp(-0.02, L, t), up * (0.045 - drop * t * L * (0.5 + 0.5 * t)) + 0.022 * Math.sin(t * 8 + r() * 1.4), 0.02 * Math.sin(t * 5)]); }
  const path = curve(P, 34); g.tube(path, (t) => lerp(thick, thick * 0.10, Math.pow(t, 0.8)) * (1 + 0.16 * Math.sin(t * 40)), { sides: 6, color: o.bark ?? WOOD, kind: 'wood', id, sway: 0.05 });
  return (t) => { const f = clamp(t, 0, 1) * 33, i = Math.min(32, Math.floor(f)), k = f - i; return [lerp(path[i][0], path[i + 1][0], k), lerp(path[i][1], path[i + 1][1], k), lerp(path[i][2], path[i + 1][2], k)]; };
}
const twig = (g: Geo, a: V3, b: V3, r: number, o: NearOpts, id: number): void => { g.tube(curve([a, [lerp(a[0], b[0], 0.55), lerp(a[1], b[1], 0.35), lerp(a[2], b[2], 0.5)], b], 6), (t) => r * (1 - 0.8 * t), { sides: 4, color: o.bark ?? WOOD, kind: 'wood', id, sway: 0.07 }); };
/** A cushion of snow along something. */
const snow = (g: Geo, c: V3, rx: number, ry: number, id: number, r: Rng): void => { const s = r() * 9; g.sheet(12, 3, (u, v) => { const a = u * TAU, q = Math.sin((v * Math.PI) / 2); return [c[0] + Math.cos(a) * rx * q * (1 + 0.14 * Math.sin(a * 3 + s)), c[1] + Math.cos((v * Math.PI) / 2) * ry + (Math.sin(a) < 0 ? 0 : 0) - q * ry * 0.35, c[2] + 0.012 + Math.sin(a) * rx * 0.5 * q]; }, { closedU: true, kind: 'snow', color: '#f4f6fa', id, sway: 0.05 }); };

const KINDS: Record<NearOpts['kind'], Build> = {
  maple: (g, r, L, C, o) => {
    const at = bough(g, r, L, o, 0.42, 0.016), id = g.newId();
    for (let i = 0; i < 9; i++) {
      const t = 0.30 + 0.70 * (i / 8), a = at(t), sd = i % 2 ? 1 : -1, l = L * r.range(0.16, 0.26), b: V3 = [a[0] + l * r.range(0.45, 0.9), a[1] + (sd > 0 ? l * 0.35 : -l * r.range(0.7, 1.1)), a[2] + r.range(0, 0.04)]; twig(g, a, b, 0.0038, o, id);
      const n = r.int(3, 5); for (let k = 0; k < n; k++) { const q = k / n, s = L * r.range(0.075, 0.115); star(g, [lerp(a[0], b[0], 0.45 + 0.6 * q) + r.bell() * 0.02, lerp(a[1], b[1], 0.45 + 0.6 * q) - s * 0.5 + r.bell() * 0.02, a[2] + 0.02 + k * 0.012 + r() * 0.01], MAPLE, s, Math.PI + r.range(-0.9, 0.9), [r.range(-0.7, 0.7), r.range(-0.5, 0.6)], r.pick(C), { shade: r.range(0.72, 1), sway: 0.16 }); }
    }
  },
  plum: (g, r, L, C, o) => {
    const at = bough(g, r, L, o, 0.25, 0.017), id = g.newId();
    for (let i = 0; i < 8; i++) { const t = 0.24 + 0.72 * (i / 7), a = at(t), sd = i % 2 ? 1 : -1, l = L * r.range(0.16, 0.34), b: V3 = [a[0] + l * 0.55, a[1] + sd * l, a[2] + 0.02]; twig(g, a, b, 0.0044, o, id);
      for (let k = 0; k < 4; k++) { const q = (k + 0.6) / 4, s = L * r.range(0.030, 0.046), c: V3 = [lerp(a[0], b[0], q) + r.bell() * 0.014, lerp(a[1], b[1], q) + r.bell() * 0.014, a[2] + 0.02 + k * 0.006]; star(g, c, PLUM, s, r() * TAU, [r.range(-0.4, 0.4), r.range(-0.4, 0.4)], r.pick(C)); star(g, [c[0], c[1], c[2] + 0.006], PLUM, s * 0.24, 0, [0, 0], '#d8a23c'); } }
  },
  pine: (g, r, L, C, o) => {
    const at = bough(g, r, L, o, 0.30, 0.021), id = g.newId(), white = o.snow ? g.newId() : 0;
    const NEEDLES = (n: number): (readonly [number, number])[] => { const q: (readonly [number, number])[] = []; for (let i = 0; i < n; i++) { const a = -1.25 + (2.5 * i) / (n - 1); q.push([a - 0.035, 0.12], [a, r.range(0.86, 1.05)], [a + 0.035, 0.12]); } q.push([Math.PI, 0.10]); return q; };
    for (let i = 0; i < 11; i++) { const t = 0.22 + 0.78 * (i / 10), a = at(t), sd = i % 3 === 1 ? -1 : 1, l = L * r.range(0.07, 0.18), b: V3 = [a[0] + l * 0.7, a[1] + sd * l * 0.7, a[2] + r.range(0, 0.03)]; twig(g, a, b, 0.0055, o, id);
      for (let k = 0; k < 3; k++) star(g, [b[0] + (k - 1) * L * 0.052, b[1] - Math.abs(k - 1) * L * 0.016, b[2] + 0.01 + k * 0.012], NEEDLES(11), L * r.range(0.115, 0.15), (k - 1) * -0.55 + r.bell() * 0.2, [r.range(-0.2, 0.2), r.range(-0.5, 0.1)], r.pick(C), { sway: 0.07 });
      if (white && sd > 0) snow(g, [b[0], b[1] + L * 0.075, b[2] + 0.03], L * r.range(0.075, 0.11), L * 0.035, white, r); }
    if (white) for (let i = 0; i < 7; i++) { const a = at(0.04 + i * 0.13); snow(g, [a[0], a[1] + 0.017, a[2]], 0.05, 0.014, white, r); }
  },
  fir: (g, r, L, C, o) => {
    const at = bough(g, r, L, o, 0.55, 0.014), white = o.snow ? g.newId() : 0;
    // each side shoot is a feather cut with scissors
    for (let i = 0; i < 13; i++) for (const sd of [-1, 1]) {
      const t = 0.12 + 0.86 * (i / 12), a = at(t), l = L * lerp(0.42, 0.13, t) * r.range(0.85, 1.12), an = sd > 0 ? r.range(-0.30, -0.05) : r.range(-1.25, -0.95), dx = Math.cos(an), dy = Math.sin(an), n = 9, s = g.begin({ color: r.pick(C), kind: 'matte', id: g.newId(), sway: 0.08, shade: r.range(0.8, 1) }), z = a[2] + (sd > 0 ? -0.01 : 0.014) + i * 0.0014; let p = -1, q = -1;
      for (let k = 0; k <= n; k++) { const u = k / n, w = l * 0.17 * Math.sin(Math.PI * (0.12 + 0.86 * Math.pow(u, 0.8))) * (k % 2 ? 1.25 : 0.62), x = a[0] + dx * l * u, y = a[1] + dy * l * u - l * 0.16 * u * u, m = g.v(x - dy * w + dx * w * 0.6, y + dx * w + dy * w * 0.6, z, u, 0), v = g.v(x + dy * w + dx * w * 0.6, y - dx * w + dy * w * 0.6, z + 0.004, u, 1); if (p >= 0) g.q(p, q, v, m); p = m; q = v; } g.end(s);
      if (white && r() < 0.8) snow(g, [a[0] + dx * l * 0.45, a[1] + dy * l * 0.45 + l * 0.045, z + 0.012], l * 0.30, l * 0.065, white, r);
    }
    if (white) for (let i = 0; i < 8; i++) { const a = at(0.02 + i * 0.12); snow(g, [a[0], a[1] + 0.012, a[2] + 0.02], 0.045, 0.014, white, r); }
  },
  willow: (g, r, L, C) => {
    for (let i = 0; i < 9; i++) { const x = -0.10 + (i / 8) * L * 0.75, l = L * r.range(0.65, 1.25) * (1 - 0.35 * (i / 8)), id = g.newId(), z = r.range(-0.03, 0.03), c = r.pick(C); g.tube(curve([[x, 0.24, z], [x + 0.01, -l * 0.35, z], [x + 0.03 + r.bell() * 0.02, -l, z]], 9), 0.0016, { sides: 3, color: '#55613f', kind: 'matte', id, sway: 0.3 });
      for (let k = 0; k < 17; k++) { const t = (k + r()) / 17, y = lerp(0.16, -l, t), sd = k % 2 ? 1 : -1, q = L * 0.045, xx = x + 0.02 * t; g.poly([[xx, y, z], [xx + sd * q * 0.30, y - q * 0.55, z + 0.005], [xx + sd * q * 0.34, y - q * 1.25, z + 0.006], [xx + sd * q * 0.08, y - q * 0.7, z]].map((p) => p as unknown as V3), { color: c, kind: 'matte', id, sway: 0.35, double: true }); } }
  },
  reeds: (g, r, L, C) => {
    for (let i = 0; i < 15; i++) { const x = -0.06 + r() * L * 0.62, h = L * r.range(0.45, 1.05) * (1 - 0.35 * (x / L)), lean = r.range(-0.12, 0.30) * h, w = L * r.range(0.008, 0.015), id = g.newId(), z = r.range(-0.05, 0.05), s = g.begin({ color: r.pick(C), kind: 'matte', id, sway: 0.22, shade: r.range(0.75, 1) }); let a = -1, b = -1;
      for (let k = 0; k <= 7; k++) { const t = k / 7, y = -0.22 + (h + 0.22) * t - Math.max(0, t - 0.7) * h * 0.25, X = x + lean * t * t * 1.4, q = w * (1 - t * 0.96), m = g.v(X - q, y, z, 0, t), n = g.v(X + q, y, z, 1, t); if (a >= 0) g.q(a, b, n, m); a = m; b = n; } g.end(s); }
  },
};
