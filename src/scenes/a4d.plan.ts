/**
 * IV-D, Already Here (the tea house): where everything stands. All other files of the place (a4d.*.ts) read their places from here.
 * docs/EXPANSION.md §5.3.
 *
 * One eye for nearly everything: it stands behind the till and only turns its head. The till is always in the front of the picture, and what the
 * wheels say happens behind it: the house on the left, the table in the middle, the slope and the way up on the right.
 *
 * Differences from the design, and why: the till stands in the middle of the terrace, not in the house, and is as big as a piano (one has to see what
 * one turns, and what it does, at the same time). ません holds what is just happening: so the stones have to fall first. The way up is not below the
 * edge but on the ridge behind the gap: it is in the picture from the first moment.
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';
import type { Tail } from '../lang/till';

/** Colours come back by verbs. The numbers are reveal channels, in the order of `words`. */
export const WORDS = ['開', '石', '水', '茶', '来', '山'] as const;
export const C = { ground: 0, house: 1, slope: 2, hearth: 3, table: 4, people: 5, hills: 6, till: 7 } as const;

/** The terrace is flat and ends in the clouds. */
export const EDGE: readonly V2[] = [[-15, -3.2], [-10, -4.6], [-5, -5.1], [-1, -4.4], [3.2, -3.6], [5.2, -1.6], [5.6, 0.6], [5.0, 2.8], [6.4, 5.4], [9, 8], [9, 14], [-15, 14]];
/** Where she may walk: nowhere where no picture shows her. */
export const FLOOR: readonly V2[] = [[-9.2, -3.0], [-5, -4.7], [-1, -4.0], [3.0, -3.2], [4.9, -1.4], [5.35, 0.7], [4.8, 2.9], [5.9, 5.4], [6.5, 7.6], [6.4, 9.6], [-5.0, 9.6], [-7.4, 5.6], [-9.2, 2.6]];
export const TILL = { at: [0.1, 0, 8.0] as V3, w: 3.5, r: 0.5, cy: 0.86, cz: 0.12, stem: -0.76, tail: 0.88, who: -2.86, size: 0.36, step: Math.PI / 4 } as const;
/** … and where it stands when everybody is here: small, on the ground before the table. x3: with the third wheel. */
export const NEAR = { x: -1.00, x3: -0.02, z: 4.2, k: 0.46 } as const;
/** On a tall screen there is much ground under the table: it comes nearer to the eye, so that its signs are large enough for a finger. */
export const NEAR_TALL = { x: 0.62, x3: 1.12, z: 6.8, k: 0.46 } as const;
/** She stands here when she turns the wheels: beside the crank. */
export const HER: V3 = [2.95, 0, 7.75];

export const HOUSE = { at: [-6.1, 0, -1.6] as V3, yaw: 0.16, w: 5.8, d: 4.0, wall: 2.35, floor: 0.32 } as const;
export const HEARTH: V3 = [-7.4, HOUSE.floor, -1.5];
/** The wooden deck in front of the house: everybody sits on it. */
export const DECK = { x0: -3.75, x1: 4.75, z0: -1.72, z1: 2.05, y: 0.15 } as const;
/** The kettle has three places: at the shutters, on the fire, and beside the table. */
export const KETTLE = { start: [-3.4, 0, 1.6] as V3, push: [-5.0, HOUSE.floor, 0.95] as V3, fire: [-7.15, HOUSE.floor + 0.30, -1.35] as V3, table: [-3.25, DECK.y, 1.15] as V3, edge: [4.0, 0, -0.9] as V3, seat: [2.72, DECK.y, 1.52] as V3 } as const;
export const TABLE = { in: [-5.15, HOUSE.floor, -0.75] as V3, out: [0.45, DECK.y, 0.35] as V3, w: 6.6, d: 0.95, h: 0.44 } as const;
export const PARASOL: V3 = [-1.75, 0, -1.30];

/** The gap in the path. The far side is a ledge with the spring. */
export const GAP = { from: [5.1, 0, 0.9] as V3, to: [12.4, 0.8, -0.6] as V3 } as const;
export const LEDGE: readonly V2[] = [[11.9, 1.2], [11.7, -1.6], [13.0, -3.6], [18, -4.2], [19, 2.4], [14.5, 2.6]];
export const SPRING: V3 = [14.6, 0.8, -1.4];
/** Where the stones hang when they hold: a long flat curve. t = 0..1 from her side to the other. */
export const stair = (t: number, o: [number, number, number] = [0, 0, 0]): [number, number, number] => {
  const a = GAP.from, b = GAP.to; o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t - 0.55 * Math.sin(t * Math.PI) + 0.02; o[2] = a[2] + (b[2] - a[2]) * t + 0.75 * Math.sin(t * Math.PI); return o;
};
/** Things that fall: the first eleven are steps. */
export const STONES = { n: 18, steps: 11, top: [13.9, 6.25, -6.7] as V3, gone: -9 } as const;

/** The way up: a ridge that comes out of the clouds, and fourteen lamps on it. */
export const RIDGE: V3 = [16.6, -9, -45];
export const BENDS = 14;
/** Fifteen cups. */
export const CUPS = 15;
/** The second cup slides to this seat: beside her in the picture, not behind her. */
export const SECOND = 5;

const eye: V3 = [0.5, 3.65, 18.6];
const from = (yaw: number, pitch: number, fov: number, o: Partial<Shot> = {}, at: V3 = eye): Shot => {
  const a = (yaw * Math.PI) / 180, p = (pitch * Math.PI) / 180, L = 18;
  return { eye: at, look: [at[0] + Math.sin(a) * Math.cos(p) * L, at[1] - Math.sin(p) * L, at[2] - Math.cos(a) * Math.cos(p) * L], fov, parallax: 0.25, ...o };
};
const tallEye: V3 = [0.4, 3.8, 15.4];
const tall = (yaw: number, pitch: number, fov: number): Partial<Shot> => { const s = from(yaw, pitch, fov, {}, tallEye); return { eye: s.eye!, look: s.look, fov }; };
export const SHOTS = {
  /** Everything: the house, the long table, the stones on the slope. */
  main: from(1.5, 4.2, 32, { tall: tall(-1.5, 3, 25) }),
  house: from(-6.6, 5.0, 28.5, { tall: tall(-5, 4, 25) }),
  /** (the wheels stand to the right of her bag, the spring is still in the picture) */
  gap: from(11.5, 4.6, 33, { tall: tall(11.4, 4, 36) }),
  /** On the other side, at the spring. */
  spring: from(27, 4.6, 21.5, { tall: tall(33, 4, 26) }),
  path: from(8.2, 5.2, 28, { tall: tall(4.6, 4, 25) }),
  table: from(-0.4, 5.4, 27.5, { tall: tall(-5, 4, 35) }),
  /** Out there. Nobody can see the table from here. */
  way: from(15.4, -0.55, 13, { parallax: 0.5, tall: tall(14.5, -1, 10) }),
  /** When they are here: near enough for every face, the till small at the lower edge. */
  wall: { eye: [0.75, 1.95, 10.3], look: [0.42, 1.27, 0], fov: 32, parallax: 0.3, tall: { eye: [0.75, 2.0, 11.0], look: [0.5, 1.5, 0], fov: 28 } },
  /** The first look at them: from one end of the table to the other. */
  left: { eye: [-0.45, 1.75, 4.5], look: [-2.75, 1.22, -0.75], fov: 31, parallax: 0.2 },
  right: { eye: [1.7, 1.70, 4.7], look: [3.75, 1.12, -0.65], fov: 31, parallax: 0.2 },
  /** The picture for the wall: low, close, the sun behind the steam. */
  toast: { eye: [0.75, 1.72, 9.6], look: [0.42, 1.52, 0], fov: 32, parallax: 0.3, tall: { eye: [0.75, 1.9, 10.6], look: [0.5, 1.6, 0], fov: 26 } },
  /** Goodbye: the whole table, small, and she in front of it on the way out. */
  bye: { eye: [-1.6, 2.7, 17.6], look: [-0.9, 2.25, 0], fov: 31, parallax: 0.3, tall: { eye: [-1.6, 3.0, 20], look: [-1.0, 2.5, 0], fov: 32 } },
  vista: { eye: [5.5, 5.4, 31], look: [-0.6, 3.4, 0], fov: 27, parallax: 0.4, tall: { eye: [2, 5.6, 34], look: [-1.2, 3.6, 0], fov: 24 } },
} satisfies Record<string, Shot>;
export type ShotId = keyof typeof SHOTS;

export type StemId = 'ake' | 'ochi' | 'waki' | 'hakobi' | 'nomi' | 'ki' | 'yasumi';
/** In the order in which they come onto the wheel, and the picture in which one sees what they mean. */
export const STEM_SHOT: Readonly<Record<StemId, ShotId>> = { ake: 'house', ochi: 'gap', waki: 'house', hakobi: 'main', nomi: 'table', ki: 'path', yasumi: 'table' };
export const TAILS: readonly Tail[] = ['ます', 'ました', 'ません', 'ましょう'];
export const spawns = { south: { at: [6.2, 0, 9.3] as V3, yaw: 235 } };
/** The way on: past the house, on the left. A lamp on the corner of the deck shows it, one of those from the way up. */
export const GUIDE: V3 = [-3.38, DECK.y, 1.86];
export const EXIT: V3 = [-4.75, 0, 5.3];
export const BACK: V3 = [5.3, 0, 5.4];
