/**
 * IV-1, the garden of four seasons: where everything is. Metres, x right, z towards the viewer, y up. She is about 1.1 m tall.
 *
 *            N ledge (2.2) · cliff · terrace (4.7) with the screen of four panels
 *   W bank ~~~~~~~ pond with the islet ~~~~~~~ E bank with the bed
 *                  S bank (she comes in here)
 *
 * act4.md §1.1 laid the garden out 40 x 30 m. Here it is drawn together to 29 x 22 m, so that all four quarters stand in one picture and she stays
 * big enough to be somebody. Order of the distances between the four trees is the same as there: the model depends on it.
 */
import { clamp, curve, fbm2, inPoly, lerp, noise2, smoothstep, type V2, type V3 } from '../kit/geo';

export const LEDGE = 2.2, TOP = 4.7, WATER = -0.3;
export type Quarter = 'S' | 'E' | 'W' | 'N';
export const QUARTERS: readonly Quarter[] = ['S', 'E', 'W', 'N'];

export const AT = {
  spawn: [-0.4, 0, 10.3] as V3,
  /** the four season trees */
  S: [1.7, 0, 7.9] as V3, E: [8.6, 0, 4.8] as V3, W: [-10.8, 0, 3.3] as V3, N: [0.9, LEDGE, -5.9] as V3,
  /** old gate stone with one line of the letter */ old: [-3.4, 0, 9.6] as V3,
  /** the stone that will sweep, and his plate */ gardener: [-5.0, 0, 7.4] as V3, plate: [-4.3, 0, 8.6] as V3,
  /** the stone that writes down what time of year it is */ writer: [5.0, 0, 9.0] as V3,
  /** the pond's own tag */ tag: [-0.6, 0, 6.35] as V3,
  islet: [-2.4, 0, 1.7] as V3, plum: [-2.7, 0.3, 1.3] as V3,
  bed: [9.7, 1.35, -0.9] as V3, box: [12.0, 0, 1.1] as V3, board: [7.2, 0, 2.3] as V3, poles: [12.7, 0, -2.2] as V3,
  /** where the persimmon goes over the edge */ slide: [5.0, 0, 1.3] as V3,
  cave: [-11.9, 0, -3.9] as V3, hole: [-9.6, LEDGE, -6.4] as V3, bear: [-11.9, 0, -3.3] as V3, bearSun: [-10.2, 0, 0.6] as V3,
  vines: [4.0, LEDGE, -7.75] as V3, screen: [0.5, TOP, -10.0] as V3, falls: [-3.2, LEDGE, -4.0] as V3,
  snowman: [-8.9, 0, 5.0] as V3,
} as const;

/** The pond, from the wall at the back round to the stream that leaves the picture at the front left. */
export const POND: readonly V2[] = curve(([
  [-7.4, -4.6], [-3.5, -4.7], [0.5, -4.7], [3.4, -4.5], [4.5, -2.6], [5.0, -0.2], [4.95, 2.0], [4.0, 4.1], [2.0, 5.5], [-0.6, 5.95], [-3.4, 5.6], [-5.2, 5.9], [-6.3, 7.4], [-6.9, 9.8], [-7.2, 13], [-7.4, 18],
  [-11.8, 18], [-10.9, 13], [-10.0, 9.4], [-9.0, 6.6], [-8.5, 4.2], [-8.3, 1.4], [-8.5, -1.2], [-8.3, -3.4],
] as V2[]).map(([x, z]) => [x, 0, z] as V3), 120, true).map((p) => [p[0], p[2]] as V2);
export const inPond = (x: number, z: number): boolean => inPoly(POND, x, z);
/** Metres to the shore line, > 0 on land. */
export function shore(x: number, z: number): number {
  let d = 1e9;
  for (let i = 0, j = POND.length - 1; i < POND.length; j = i++) { const a = POND[j], b = POND[i], ux = b[0] - a[0], uz = b[1] - a[1], t = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); d = Math.min(d, Math.hypot(a[0] + ux * t - x, a[1] + uz * t - z)); }
  return inPond(x, z) ? -d : d;
}
const isle = (x: number, z: number) => Math.hypot((x - AT.islet[0]) / 1.5, (z - AT.islet[2]) / 1.15);
/** Height of the lower garden. */
export function land(x: number, z: number): number {
  const s = shore(x, z), soft = fbm2(x * 0.14 + 3, z * 0.14, 3, 5) * 0.28;
  let y = lerp(-1.1, 0, smoothstep(-0.9, 0.35, s)) + smoothstep(0.4, 3, s) * (0.10 + soft);
  y = Math.max(y, lerp(0.42, -1.2, smoothstep(0.55, 1.25, isle(x, z))));
  const b = Math.hypot((x - AT.bed[0]) / 2.6, (z - AT.bed[2]) / 2.2); // the mound of the bed, with a long slope to the west
  const slope = smoothstep(4.9, 8.4, x) * smoothstep(1.6, 0.5, Math.abs(z - lerp(1.3, -0.5, smoothstep(5, 8.6, x))));
  y = Math.max(y, AT.bed[1] * smoothstep(1.35, 0.62, b), AT.bed[1] * slope * 0.98);
  return y;
}
/** Line of the rock wall (z of its foot) and its height. */
export const wallZ = (x: number): number => -4.05 + 0.25 * noise2(x * 0.45, 3) + (Math.abs(x) > 10.5 ? (Math.abs(x) - 10.5) * 0.12 : 0);
export const ledge = (x: number, z: number): number => LEDGE + 0.08 * fbm2(x * 0.3, z * 0.3, 2, 9);
export const cliffZ = (x: number): number => -7.9 + 0.35 * noise2(x * 0.33 + 7, 2);

/** Which quarter of the garden a spot belongs to. The shader has the same rule (a4s1.season.ts). */
export function quarterOf(x: number, y: number, z: number): Quarter {
  if (z < -3.95 || (y > 1.7 && z < -3.2)) return 'N';
  if (x > lerp(5.15, 6.3, smoothstep(3, 10, z))) return 'E';
  if (x < -8.15 - smoothstep(4, 10, z) * 2.2) return 'W';
  return 'S';
}
