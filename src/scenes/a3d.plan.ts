/**
 * III-D, Nothing Begins with N (the night train): where everything stands. All other files of the place (a3d.*.ts) read their places from here.
 * docs/EXPANSION.md §4.
 *
 * One picture: a small station in the snow high above the town. In front the main track, in a cutting; the train grows on it to the left, out over a
 * viaduct, and its open end is always in the same spot. Behind it two rows of cars on the bank, each with its first sign on the left, like dominoes that
 * lie face up. On the left the house of the small engine, which watches everything.
 *
 * Differences from the design, and why: the engine lives in the picture (left, behind the train), so that one sees it hope at every joint; its lever and
 * Beru's list are there, too. There is no turntable: the lever only says whether its track goes to the upper end of the train or to the lower one.
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** The words of the place in the order in which the train holds hands. Nine cars, nine layers of the music, and one from far away. */
export const WORDS = ['ライト', 'トイレ', 'レコード', 'ドア', 'アイス', 'スープ', 'プリンス', 'スタート', 'トレイン', 'ンジャメナ'] as const;
export type Word = (typeof WORDS)[number];
/** Reveal channels. 1..10 are the words (ctx.ch). */
export const C = {
  ground: 0, light: 1, toilet: 2, record: 3, door: 4, ice: 5, soup: 6, pudding: 7, start: 8, engine: 9, far: 10,
  signal: 11, shed: 12, beru: 13,
} as const;

/** One car and the gap behind it. */
export const LONG = 3.1, PITCH = 3.42;
/** Main track: rails at this height, in this depth. The open end of the train is always at x = OPEN. */
export const MAIN = { y: -0.8, z: 5, open: 2.0 } as const;
/** Where a car leaves the picture on its siding, and where it comes back on the main track. */
export const AWAY = { siding: 17.5, main: 15.5 } as const;
/** Height of the row of lamps above the rails. */
export const ROW = 0.72;

export const FRONT = { y: 0.4, z: -2.2 }, BACK = { y: 1.45, z: -6.4 };
const f = (x: number): V3 => [x, FRONT.y, FRONT.z], b = (x: number): V3 => [x, BACK.y, BACK.z];
/** Middle of every car on its siding, at rail height. */
export const HOME = { toilet: f(1.05), door: f(5.05), soup: f(9.9), pudding: b(-1.5), record: b(2.7), ice: b(8.05), start: b(12.0) } as const;

export const P = {
  platform: { x0: -9.5, x1: 15, z0: 6.5, z1: 9.4, y: -1.2 },
  /* right of the line that the narrator speaks, on every screen */ her: [6.75, -1.2, 7.3] as V3, beru: [7.95, -1.2, 7.25] as V3, back: [-4.2, -1.2, 7.15] as V3,
  engine: [-6.5, FRONT.y, FRONT.z] as V3, shed: [-9.4, 0.24, -6.2] as V3, list: [-6.45, 3.95, -4.42] as V3, lever: [-2.15, 0.24, 0.5] as V3,
  signal: [-3.95, 1.25, -5.0] as V3,
  /** at the top, measured from TOP: a post with two arms */ ways: [7.55, 0, 4.35] as V3,
  /** a hand cart that somebody has stood on its end, and the plate above the door */ cart: [-8.42, 0.24, -4.05] as V3, plate: [-9.95, 3.32, -4.29] as V3,
  /** where the ground ends and the viaduct begins */ edge: -13.5,
  /** the wire on which the whole train hangs once more, as one word */ wire: { x0: -3.75, y: 4.95, z: -8.3, step: 0.70, size: 0.60 },
} as const;
/** One arch of the viaduct, and how many of them. */
export const BAY = { w: 6.8, n: 18, deep: 34 } as const;
/** Lamps on the post of the signal, from top to bottom. */
export const SIGNAL = { size: 0.46, y0: 2.45, step: 0.49, z: 0.13, arm: 3.02 } as const;

/** The ring round the summit: as long as the train with the yellow car, to the centimetre. */
export const RING = { x: 41, y: 10.6, z: -103.4, rx: 6.3, rz: 4.52 } as const;
/** The place at the top. */
export const TOP = { x: -1500, y: 0, z: 0 } as const;

export const shots: { main: Shot } & Record<string, Shot> = {
  main: { look: [1.4, 0.94, 0], yaw: 0, pitch: 14, fov: 24, frame: [21.4, 12.04], /* upright: from the engine to the lever car, the platform below, and the rest is stars */ tall: { look: [3.3, 17.4, 0], frame: [21, 30] } },
  joint: { look: [2.0, 0.4, 5], yaw: 0, pitch: 12, fov: 24, frame: [9.6, 5.4], tall: { look: [2.0, 3.7, 5], frame: [6.4, 9] } },
  shed: { look: [-5.7, 2.62, -2.6], yaw: 0, pitch: 10, fov: 24, frame: [10.4, 5.85], tall: { frame: [6.6, 10] } },
  signal: { look: [-2.1, 3.0, -5.6], yaw: 0, pitch: 11, fov: 24, frame: [8.4, 4.72], tall: { frame: [5.6, 8.4] } },
  head: { look: [-21, 0.6, 5], yaw: -8, pitch: 7, fov: 24, frame: [16, 9], tall: { frame: [10, 15] } },
  bridge: { look: [-42, -3.4, 5], yaw: -5, pitch: 5, fov: 24, frame: [44, 24.75], tall: { frame: [30, 46] } },
  under: { look: [0, -5.0, 5], yaw: -4, pitch: 19, fov: 24, frame: [34, 19.1], tall: { frame: [22, 34] } },
  door: { look: [0, 1.15, 5], yaw: -10, pitch: 3, fov: 24, frame: [7.0, 3.94], parallax: 0.6, tall: { frame: [4.6, 7] } },
  tunnel: { eye: [-889.6, 3.5, 3.1], look: [-912, 2.55, -0.5], fov: 34, parallax: 0.3 },
  stars: { look: [0, 6.2, 5], yaw: -3, pitch: 1.5, fov: 26, frame: [42, 23.6], tall: { frame: [28, 44] } },
  sit: { look: [0, 2.7, 5], yaw: -6, pitch: 2, fov: 24, frame: [13, 7.3], tall: { frame: [8, 12] } },
  word: { look: [2.0, 0.6, 5], yaw: 0, pitch: 9, fov: 24, frame: [10.6, 6], tall: { frame: [7, 10] } },
  ring: { look: [41, 13.1, -100], yaw: 0, pitch: 5, fov: 24, frame: [21.4, 12.04], tall: { frame: [13, 20] } },
  crest: { look: [36.5, 8.6, -103], yaw: 0, pitch: 3, fov: 24, frame: [42, 23.6], tall: { frame: [26, 40] } },
  words: { look: [2.3, 5.05, -8], yaw: 0, pitch: 1, fov: 24, frame: [15.6, 8.8], tall: { look: [2.3, 9.2, -8], frame: [13.5, 21] } },
  top: { look: [-1498.6, 2.7, 0], yaw: 0, pitch: 8, fov: 24, frame: [18.5, 10.4], follow: 1, dead: [0.5, 9], limit: [-1507, -9, -1498.6, 9], tall: { look: [-1498.6, 7.6, 0], frame: [11, 17] } },
  end: { look: [-1498.0, 1.5, 0], yaw: 0, pitch: 9, fov: 24, frame: [12, 6.75], tall: { frame: [8, 12] } },
};
export const spawns = { start: { at: [6.75, P.platform.y, 7.3] as V3, yaw: 180 } };
/** Where feet may go: never below the picture. */
export const PLATFORM: V2[] = [[P.platform.x0 + 0.4, P.platform.z0 + 0.4], [9.3, P.platform.z0 + 0.4], [9.3, 7.95], [P.platform.x0 + 0.4, 7.95]];
