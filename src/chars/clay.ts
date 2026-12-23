/**
 * Clay — the few things every body in this game is made of: a skin you can stick eyes on, limbs that bend, mittens, moss.
 * Models stand at the origin facing +Z, left is +X, arms hang straight down (folk.ts).
 */
import { CH_ALWAYS, type Brush, type Col, type Geo, type Part, type V3 } from '../kit/geo';
import { INK, PIGMENT } from '../core/look-palette';
import type { Rig } from '../core/puppet';
import type { Build, FJ } from './folk';

const TAU = Math.PI * 2;
export const SUMI = INK.sumi, PAPER = INK.paper, P = PIGMENT;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mir = (p: V3): V3 => [-p[0], p[1], p[2]];

/** The surface of what has just been built. Eyes and cheeks lie in it, whatever shape the head has. */
export class Skin {
  constructor(readonly g: Geo, readonly p: Part) {}
  /** What a straight look from the front hits at (x, y), lifted by `up`. `yaw` looks from the side instead. */
  at(x: number, y: number, up = 0, yaw = 0): { p: V3; n: V3 } {
    const { pos, idx } = this.g, c = Math.cos(yaw), s = Math.sin(yaw); let best = -1e9, n: V3 = [0, 0, 1];
    for (let i = this.p.i0; i < this.p.i1; i += 3) {
      const q = [0, 1, 2].map((k): V3 => { const o = idx[i + k] * 3, X = pos[o], Z = pos[o + 2]; return [X * c - Z * s, pos[o + 1], X * s + Z * c]; }), [A, B, C] = q;
      const d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(d) < 1e-12) continue;
      const u = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d, v = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d, w = 1 - u - v;
      if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
      const z = u * A[2] + v * B[2] + w * C[2]; if (z <= best) continue;
      best = z; const e: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f: V3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], k: V3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...k) || 1; n = [k[0] / l, k[1] / l, k[2] / l];
    }
    if (best < -1e8) throw new Error(`Skin: nothing at (${x}, ${y})`);
    const X = x + n[0] * up, Y = y + n[1] * up, Z = best + n[2] * up;
    return { p: [X * c + Z * s, Y, -X * s + Z * c], n: [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c] };
  }
  /** A flat drop on the skin. */
  drop(x: number, y: number, rx: number, ry: number, o: Brush & { up?: number; thick?: number; yaw?: number; seg?: number; tilt?: number }): Part {
    const { up = 0, thick = Math.min(rx, ry) * 0.32, yaw = 0, seg = 10, tilt = 0, ...b } = o, h = this.at(x, y, up, yaw);
    return this.g.sphere(1, { seg, ...b }).scale(rx, ry, thick).rotZ(tilt).rotX(-Math.asin(Math.max(-1, Math.min(1, h.n[1]))) * 0.8).rotY(Math.atan2(h.n[0], h.n[2])).at(h.p);
  }
}

export interface FaceOptions { /** eye half width and height */ rx: number; ry: number; /** mouth half width */ m?: number; ink?: Col; shine?: boolean; /** curve of the smile: 1 friendly, 0 flat, -1 grumpy */ curve?: number; /** cheeks: [x, y, rx, ry] */ cheeks?: readonly [number, number, number, number]; cheek?: Col; word?: number; id?: number; tilt?: number; /** size of the open mouth */ o?: number }
/** Two drops of ink for eyes, a line and a round hole for a mouth: enough for everything. */
export function face(g: Geo, s: Skin, b: Build, j: Record<FJ, number>, o: FaceOptions): void {
  const e = g.newId(), ink: Brush = { color: o.ink ?? SUMI, kind: 'ink', word: CH_ALWAYS, id: e }, eyes: readonly (readonly [V3, number, number])[] = [[b.eye, j.eyeL, 1], [b.eyeR ?? mir(b.eye), j.eyeR, -1]];
  for (const [at, joint, side] of eyes) {
    s.drop(at[0], at[1], o.rx, o.ry, { ...ink, joint, up: o.rx * 0.05, tilt: (o.tilt ?? 0) * side });
    if (o.shine !== false) s.drop(at[0] + o.rx * 0.32, at[1] + o.ry * 0.38, o.rx * 0.32, o.ry * 0.27, { ...ink, color: INK.paper, joint, up: o.rx * 0.36, seg: 6 });
  }
  if (o.m) {
    const m = o.m, c = o.curve ?? 1, [x, y] = b.mouth, pts: V3[] = [-1, -0.55, 0, 0.55, 1].map((t): V3 => s.at(x + t * m, y - (1 - t * t) * m * 0.42 * c + m * 0.2 * c, m * 0.05).p);
    g.tube(pts, m * 0.17, { ...ink, color: o.ink ?? SUMI, sides: 4, joint: j.smile });
    s.drop(x, y - m * 0.15, m * 0.62 * (o.o ?? 1), m * 0.78 * (o.o ?? 1), { ...ink, joint: j.oh, up: m * 0.02, thick: m * 0.2 });
  }
  if (o.cheeks) for (const k of [1, -1]) s.drop(k * o.cheeks[0], o.cheeks[1], o.cheeks[2], o.cheeks[3], { color: o.cheek ?? '#e8a08a', kind: 'skin', word: o.word, joint: j.head, id: o.id, up: 0.001, thick: 0.004 });
}

/** A tube that bends at the elbow. From the shoulder straight down to the palm. */
export function sleeve(g: Geo, b: Build, j: Record<FJ, number>, side: 1 | -1, r: (t: number) => number, o: Brush & { sides?: number }): Part {
  const [S, up, lo] = b.arm, n = 8, x = (b.off ?? 0) + side * S[0], L = up + lo, e = lo / L;
  return g.tube(Array.from({ length: n }, (_, i): V3 => [x, S[1] - (i / (n - 1)) * L, S[2]]), r, { sides: 8, ...o }).skin(side > 0 ? j.handL : j.handR, side > 0 ? j.armL : j.armR, 'y', Math.max(0, e - 0.14), Math.min(1, e + 0.14));
}
/** A mitten: palm and thumb. */
export function mitten(g: Geo, b: Build, j: Record<FJ, number>, side: 1 | -1, r: number, o: Brush): Part {
  const [S, up, lo] = b.arm, x = (b.off ?? 0) + side * S[0], y = S[1] - up - lo;
  return g.group(() => { g.sphere(r, { seg: 9 }).scale(0.86, 1.12, 1).move(x, y - r * 0.3, S[2]); g.sphere(r * 0.44, { seg: 7 }).scale(0.9, 1.4, 1).rotX(-0.6).move(x - side * r * 0.35, y - r * 0.05, S[2] + r * 0.95); }, { ...o, joint: side > 0 ? j.handL : j.handR, oneId: true });
}
/** Stone arms: two long pebbles and a round one, on an invisible string. */
export function pebbleArm(g: Geo, b: Build, j: Record<FJ, number>, side: 1 | -1, r: number, o: Brush & { fist?: number }): void {
  const [S, up, lo] = b.arm, x = (b.off ?? 0) + side * S[0], A = side > 0 ? j.armL : j.armR, H = side > 0 ? j.handL : j.handR, { fist = 1.25, ...p } = o;
  g.sphere(1, { seg: 9, ...p, joint: A }).scale(r * 1.05, up * 0.60, r * 1.0).move(x, S[1] - up * 0.45, S[2]);
  g.sphere(1, { seg: 9, ...p, joint: H }).scale(r * 0.92, lo * 0.50, r * 0.92).move(x, S[1] - up - lo * 0.36, S[2]);
  g.group(() => { g.sphere(r * fist, { seg: 10 }).scale(0.95, 1.05, 1).move(x, S[1] - up - lo * 0.98, S[2]); g.sphere(r * fist * 0.42, { seg: 7 }).scale(0.9, 1.3, 1).rotX(-0.5).move(x - side * r * fist * 0.4, S[1] - up - lo * 0.88, S[2] + r * fist * 0.9); }, { ...p, joint: H, oneId: true });
}

export interface MopOptions { /** centre and radii of the head it lies on */ c: V3; r: V3; /** height of the hem in front and behind, metres above the ground */ front: number; back: number; strands?: number; joint: number; word?: number; color?: Col; tip?: Col; seed?: number; /** how fat the locks are */ fat?: number; /** half width of the parting in front, radians */ part?: number }
/** A mop of moss: two layers of thick locks that hang over a head, ragged at the ends. */
export function mop(g: Geo, o: MopOptions): Part {
  const id = g.newId(), R = g.rnd.fork(o.seed ?? 5), fat = o.fat ?? 0.10, w = o.part ?? 1.0, top = o.c[1] + o.r[1];
  const hem = (th: number): number => { const f = Math.abs(((th + Math.PI) % TAU) - Math.PI) / w; return f >= 1 ? o.back : o.front + (o.back - o.front) * f * f * (3 - 2 * f); };
  const layer = (n: number, size: number, reach: number, turn: number, dark: number) => {
    const nu = n * 2, drop = Array.from({ length: nu }, () => R());
    g.sheet(nu, 5, (u, v) => {
      const i = Math.round(u * nu) % nu, th = (i / nu) * TAU + turn, lock = i % 2 === 0, H0 = hem(((th % TAU) + TAU) % TAU), full = top - (top - H0) * reach, H = full + (lock ? -(0.10 + 0.16 * drop[i]) : 0.10) * o.r[1] * (H0 > o.back + 0.3 * (o.front - o.back) ? 0.55 : 1);
      const y0 = top * 1.0 - (top - H) * v, k = (y0 - o.c[1]) / o.r[1], c = k > 0 ? Math.sqrt(Math.max(0, 1 - k * k)) : 1 - 0.10 * k * k, bulge = size * (1 + fat * (lock ? 1 : 0.15) * Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.6));
      const cc = v === 0 ? 0 : Math.max(c, v < 0.25 ? 0.42 : 0) * (lock && v === 1 ? 0.95 : 1);
      return [o.c[0] + Math.sin(th) * cc * o.r[0] * bulge, y0 + (size - 1) * o.r[1] * (1 - v), o.c[2] + Math.cos(th) * cc * o.r[2] * bulge];
    }, { double: true, closedU: true, shade: dark });
  };
  const n = o.strands ?? 11;
  const p = g.group(() => { layer(n, 1, 1, 0, 0.8); layer(Math.max(5, n - 3), 1.045, 0.52, 0.4, 1);
    for (let i = 0; i < 7; i++) { const a = R() * TAU, d = R.range(0.05, 0.8), x = Math.sin(a) * d, z = Math.cos(a) * d, y = o.c[1] + o.r[1] * Math.sqrt(1 - d * d) * 1.0, s = o.r[1] * R.range(0.14, 0.24), t = R() * TAU, bx = Math.cos(t) * s * 0.4, bz = Math.sin(t) * s * 0.4, X = o.c[0] + x * o.r[0], Z = o.c[2] + z * o.r[2]; g.tri([X - bx, y, Z - bz], [X + bx, y, Z + bz], [X + x * s * 1.3, y + s, Z + z * s * 1.3], { double: true }); }
  }, { color: o.color ?? P.moss, kind: 'cloth', word: o.word, joint: o.joint, id });
  return o.tip ? p.gradient(o.color ?? P.moss, o.tip, 'y', 0.35, 1) : p;
}
/** Two leaves on a stalk. They tell how he feels. */
export function sprout(g: Geo, at: V3, h: number, joint: number, o: { word?: number; color?: Col; leaves?: number } = {}): void {
  const top: V3 = [at[0], at[1] + h * 0.55, at[2]], id = g.newId(), b: Brush = { color: o.color ?? '#8dbb6a', kind: 'cloth', word: o.word, joint, id };
  g.tube([at, [at[0] + h * 0.03, at[1] + h * 0.3, at[2]], top], h * 0.035, { ...b, sides: 4 });
  const n = o.leaves ?? 2;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.35, c = Math.cos(a), s = Math.sin(a), q = (u: number, w: number, y: number): V3 => [top[0] + (c * u - s * w) * h, top[1] + y * h, top[2] + (s * u + c * w) * h]; g.poly([q(0, 0, 0), q(0.20, -0.15, 0.20), q(0.46, -0.10, 0.36), q(0.62, 0, 0.40), q(0.46, 0.10, 0.36), q(0.20, 0.15, 0.20)], { ...b, double: true }); }
}
/** Pebble feet that peep out in front. */
export function feet(g: Geo, b: Build, j: Record<FJ, number>, r: V3, o: Brush): void {
  const a = b.leg![1]; for (const s of [1, -1]) g.sphere(1, { seg: 9, ...o, joint: s > 0 ? j.footL : j.footR }).scale(...r).warp((p) => { if (p[1] < -r[1] * 0.45) p[1] = -r[1] * 0.45; }).move(s * a[0], r[1] * 0.45, a[2]);
}
export type RigOf = Rig<FJ>;
