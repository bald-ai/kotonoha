/**
 * IV-1, the garden of four seasons: where everything is. Metres, x right, z towards the viewer, y up. She is about 1.1 m tall.
 *
 *     W rocks        N ledge (2.2) with the fall · mesa (4.9) with the screen of four panels
 *     W bank ~~~~~~~ pond with the islet ~~~~~~~ E bank, mound and bed
 *                 S bank (she comes in here)
 *
 * act4.md §1.1 laid the garden out 40 x 30 m. Here it is drawn together to about 29 x 22 m, so that all four quarters stand in ONE picture
 * and she stays big enough to be somebody. The order of the distances between the four trees is the same as there: the model depends on it.
 */
import { clamp, curve, fbm2, inPoly, lerp, noise2, smoothstep, type V2, type V3 } from '../kit/geo';

export const LEDGE = 2.2, TOP = 4.9, WATER = -0.32;
export type Quarter = 'S' | 'E' | 'W' | 'N';
export const QUARTERS: readonly Quarter[] = ['S', 'E', 'W', 'N'];

export const AT = {
  spawn: [0.35, 0, 8.95] as V3,
  /** the four season trees */
  S: [1.8, 0, 7.2] as V3, E: [10.7, 0, 4.5] as V3, W: [-10.85, 0, 6.5] as V3, N: [4.6, LEDGE, -6.2] as V3,
  /** old gate stone with one line of the letter */ old: [-1.45, 0, 9.05] as V3,
  /** the stone that will sweep, and his plate */ gardener: [-5.1, 0, 7.25] as V3, plate: [-3.8, 0, 8.3] as V3,
  /** the stone that writes down what time of year it is */ writer: [8.1, 0, 9.3] as V3,
  /** the pond's own tag */ tag: [0.2, 0, 5.8] as V3,
  islet: [-2.2, 0, 0.5] as V3, plum: [-2.6, 0.4, 0.2] as V3,
  bed: [8.6, 1.35, -1.3] as V3, box: [7.6, 0, 3.1] as V3, board: [5.35, 0, -2.95] as V3, poles: [12.2, 0, -1.6] as V3,
  /** where the persimmon goes over the edge */ slide: [5.1, 0, 0.7] as V3,
  cave: [-9.95, 0, -3.65] as V3, hole: [-7.9, LEDGE, -6.4] as V3, bear: [-9.95, 0, -2.85] as V3, bearSun: [-9.3, 0, 2.1] as V3,
  vines: [-1.5, LEDGE, -8.35] as V3, screen: [0.9, TOP, -10.2] as V3, falls: [-4.3, LEDGE, -5.0] as V3,
  snowman: [-5.5, 0, 9.9] as V3,
} as const;

const plan = (p: readonly V2[], n: number, closed = false): V2[] => curve(p.map(([x, z]) => [x, 0, z] as V3), n, closed).map((q) => [q[0], q[2]] as V2);
/** The pond, from the wall at the back round to the stream that leaves the picture at the front left. */
export const POND: readonly V2[] = plan([
  [-7.6, -5.4], [-4, -5.8], [0, -5.8], [3.4, -5.4], [4.7, -3.6], [5.1, -1.4], [5.0, 0.9], [4.4, 2.9], [2.9, 4.6], [0.8, 5.25], [-1.6, 5.15], [-3.8, 4.85], [-5.4, 5.4], [-6.3, 6.9], [-7.0, 9], [-7.4, 12], [-7.8, 18],
  [-12.6, 18], [-11.6, 12], [-10.6, 8.6], [-9.6, 6.0], [-8.9, 3.9], [-8.6, 1.4], [-8.7, -1], [-8.4, -3.4],
], 130, true);
/** Foot of the rock wall under the ledge, left to right. */
export const WALL: readonly V2[] = plan([[-8.5, -4.6], [-7.2, -4.9], [-5.2, -5.15], [-3, -4.95], [0, -5.25], [2.8, -5.0], [5.4, -4.65], [8, -4.3], [11, -3.7], [14.5, -2.6], [19, -1.0], [26, 1.2]], 90);
/** Foot of the mesa that carries the screen. */
export const MESA: readonly V2[] = plan([[-3.6, -13], [-4.9, -11.4], [-4.6, -9.6], [-3.2, -8.6], [-1.2, -8.75], [0.8, -8.25], [2.6, -8.5], [4.2, -8.1], [6.0, -8.3], [7.3, -9.3], [7.6, -11], [6.4, -13]], 74);
/** Foot of the rocks in the west, right to left: past the hole to the ledge, past the cave, out of the picture. */
export const ROCKS: readonly V2[] = plan([[-8.6, -9.2], [-8.0, -7.6], [-8.15, -5.9], [-8.7, -4.5], [-9.7, -3.75], [-11.0, -3.55], [-12.3, -3.5], [-13.5, -2.9], [-15.2, -1.6], [-18, -0.4], [-24, 1.5]], 70);

/** Metres to a line of points. */
export function near(line: readonly V2[], x: number, z: number, closed = false): number {
  let d = 1e18, a = closed ? line[line.length - 1] : line[0];
  for (let i = closed ? 0 : 1; i < line.length; i++) { const b = line[i], ux = b[0] - a[0], uz = b[1] - a[1], wx = x - a[0], wz = z - a[1]; let t = (wx * ux + wz * uz) / (ux * ux + uz * uz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; const px = ux * t - wx, pz = uz * t - wz, q = px * px + pz * pz; if (q < d) d = q; a = b; }
  return Math.sqrt(d);
}
/** A slow function of the plan, looked up instead of worked out again: nodes are filled when somebody asks. */
export function field(f: (x: number, z: number) => number, cell = 0.25): (x: number, z: number) => number {
  const X0 = -28, Z0 = -18, W = Math.ceil(58 / cell) + 1, H = Math.ceil(42 / cell) + 1, a = new Float32Array(W * H).fill(NaN);
  const at = (i: number, j: number): number => { const k = j * W + i, v = a[k]; return v === v ? v : (a[k] = f(X0 + i * cell, Z0 + j * cell)); };
  return (x, z) => { const u = clamp((x - X0) / cell, 0, W - 1.001), v = clamp((z - Z0) / cell, 0, H - 1.001), i = u | 0, j = v | 0, s = u - i, t = v - j, p = at(i, j), q = at(i, j + 1); return p + (at(i + 1, j) - p) * s + (q + (at(i + 1, j + 1) - q) * s - p - (at(i + 1, j) - p) * s) * t; };
}
/** Metres to the shore line, > 0 on land. */
export const shore = field((x, z) => (inPoly(POND, x, z) ? -1 : 1) * near(POND, x, z, true), 0.35);
export const inPond = (x: number, z: number): boolean => shore(x, z) < 0;
export const isle = (x: number, z: number): number => Math.hypot((x - AT.islet[0]) / 1.55, (z - AT.islet[2]) / 1.15);

/** Trodden ways. */
export const WAYS: readonly (readonly V2[])[] = [
  plan([[0.1, 13], [0.25, 9.6], [1.1, 8.5], [3.4, 7.7], [6.2, 6.6], [8.2, 5.2], [8.6, 3.4], [7.4, 1.6], [6.4, 0.6], [7.0, -0.2]], 40), plan([[8.6, 3.2], [10.4, 2.6], [11.9, 1.4], [12.0, -0.3]], 14), plan([[0.0, 9.6], [-2.2, 7.9], [-4.4, 7.7]], 10),
  plan([[-9.75, 5.4], [-10.1, 3.4], [-10.4, 0.8], [-9.95, -2.6]], 12),
];
const way = field((x, z) => { let d = 9; for (const l of WAYS) d = Math.min(d, near(l, x, z)); return d; }, 0.3);
/** 0 grass .. 1 bare earth. */
export function wear(x: number, z: number): number {
  let w = smoothstep(0.95, 0.35, way(x, z));
  return Math.max(w, smoothstep(0.55, 0.15, Math.abs(shore(x, z))), smoothstep(1.5, 1.25, Math.hypot((x - AT.bed[0]) / 1.12, z - AT.bed[2])));
}
/** Height of the lower garden. */
export function land(x: number, z: number): number {
  const s = shore(x, z), soft = fbm2(x * 0.14 + 3, z * 0.14, 3, 5) * 0.28;
  let y = lerp(-1.1, 0, smoothstep(-0.9, 0.4, s)) + smoothstep(0.4, 3, s) * (0.10 + soft) + 0.5 * smoothstep(10.5, 15, x) * smoothstep(3, -3, z);
  const i = isle(x, z); if (i < 1.3) y = Math.max(y, lerp(0.42, -1.2, smoothstep(0.5, 1.28, i)));
  const b = Math.hypot((x - AT.bed[0]) / 2.7, (z - AT.bed[2]) / 2.15), up = AT.bed[1] * smoothstep(1.35, 0.6, b); // the mound of the bed, with a long slope to the west
  const slope = AT.bed[1] * 0.98 * smoothstep(4.9, 7.6, x) * smoothstep(1.7, 0.5, Math.abs(z - lerp(0.7, -0.9, smoothstep(4.9, 7.8, x)))) * smoothstep(11, 9, x);
  return Math.max(y, y + (up - Math.max(y, 0)) * smoothstep(0, 0.2, up), slope > 0.02 ? slope : -9);
}

/** Which quarter of the garden a spot belongs to. The shader has the same rule (a4s1.season.ts). */
export function quarterOf(x: number, y: number, z: number): Quarter {
  if (x < -8.25 - smoothstep(3.6, 9, z) * 2.2 + smoothstep(-5.2, -6.2, z) * 0.4) return 'W';
  if (z < -4.35 || (y > 1.5 && z < -3.3)) return 'N';
  return x > lerp(5.05, 6.4, smoothstep(2.6, 9, z)) ? 'E' : 'S';
}
/** act4.md §1.3: a tree gives its season to its quarter; a quarter whose tree is bare takes that of the nearest dressed one. */
export const NEAR: Readonly<Record<Quarter, string>> = { S: 'SEWN', E: 'ESNW', W: 'WSNE', N: 'NESW' };
void noise2;
