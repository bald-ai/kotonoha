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

export const FRONT = { y: 0.4, z: -2.2 }, BACK = { y: 1.95, z: -7.0 };
const f = (x: number): V3 => [x, FRONT.y, FRONT.z], b = (x: number): V3 => [x, BACK.y, BACK.z];
/** Middle of every car on its siding, at rail height. */
export const HOME = { toilet: f(1.4), door: f(5.4), soup: f(9.4), pudding: b(-2.0), record: b(2.2), ice: b(6.4), start: b(10.6) } as const;

export const P = {
  platform: { x0: -9.5, x1: 13.5, z0: 6.45, z1: 9.4, y: -0.75 },
  her: [5.6, -0.75, 7.7] as V3, beru: [1.4, -0.75, 7.5] as V3,
  engine: [-6.4, FRONT.y, FRONT.z] as V3, shed: [-9.2, 0.4, -6.4] as V3, list: [-8.0, 2.75, -4.72] as V3, lever: [-3.2, 0.4, -0.7] as V3,
  signal: [-0.9, 0.4, 0.55] as V3,
  /** where the ground ends and the viaduct begins */ edge: -13.5,
} as const;
/** Lamps on the post of the signal, from top to bottom. */
export const SIGNAL = { size: 0.44, y0: 3.05, step: 0.47, z: 0.13, arm: 3.62 } as const;

/** The place at the top. */
export const TOP = { x: -200, y: 0, z: 0 } as const;

export const shots: { main: Shot } & Record<string, Shot> = {
  main: { look: [1, 1.5, 0], yaw: 0, pitch: 16, fov: 24, frame: [21, 11.8], tall: { look: [2.6, 1.5, 0], frame: [12, 18] } },
  joint: { look: [2.0, 0.4, 5], yaw: 0, pitch: 12, fov: 24, frame: [9.6, 5.4], tall: { frame: [6.4, 9] } },
  shed: { look: [-5.6, 1.9, -2.6], yaw: 0, pitch: 12, fov: 24, frame: [10.4, 5.85], tall: { frame: [6.6, 10] } },
  signal: { look: [-1.2, 2.7, -3.4], yaw: 0, pitch: 12, fov: 24, frame: [8.4, 4.7], tall: { frame: [5.6, 8.4] } },
  head: { look: [-21, 1.0, 5], yaw: 0, pitch: 10, fov: 24, frame: [16, 9], tall: { frame: [10, 15] } },
  bridge: { look: [-34, -1.5, 2], yaw: 0, pitch: 6, fov: 24, frame: [46, 25.9], tall: { frame: [30, 46] } },
  word: { look: [2.0, 0.6, 5], yaw: 0, pitch: 9, fov: 24, frame: [10.6, 6], tall: { frame: [7, 10] } },
  top: { look: [-200, 2, 0], yaw: 0, pitch: 12, fov: 24, frame: [18, 10.1], tall: { frame: [11, 17] } },
  end: { look: [-198, 1.4, 1], yaw: 0, pitch: 9, fov: 24, frame: [12, 6.75], tall: { frame: [8, 12] } },
};
export const spawns = { start: { at: [9.8, P.platform.y, 7.9] as V3, yaw: -90 }, top: { at: [-192, 0, 3] as V3, yaw: -90 } };
export const PLATFORM: V2[] = [[P.platform.x0 + 0.4, P.platform.z0 + 0.45], [P.platform.x1 - 0.4, P.platform.z0 + 0.45], [P.platform.x1 - 0.4, P.platform.z1 - 0.3], [P.platform.x0 + 0.4, P.platform.z1 - 0.3]];
