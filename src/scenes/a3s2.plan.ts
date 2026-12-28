/**
 * III-2, Strong Coffee (the lamp street): where everything stands. All other files of the scene (a3s2.*.ts) read their places from here.
 *
 * One picture: a steep street in two steps that climbs from the lower left to the upper right, white paper houses under a navy sky, a low moon
 * behind the gate at its end. Every sign that finds its shop lights a window, and the wet snow in front of it carries the light down to us.
 *
 * Differences from docs/acts/act3/layout.json, and why: the looking stone stands at the foot of the stairs (on them it was in the way), the post
 * box on the upper street beside them; the sled waits at x 8.7 when it has been pulled up, clear of both carts. New: a hill of dark houses behind
 * the street (its panes wake in one wave when the upper street has current: the river of light), low at the right so that the fir and the moon have
 * the sky for themselves; the robot of III-3 sits in the yard at x 18.3, where the sight lines of `gate` and `yard` put its head before the moon.
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** Words of the scene in the order in which she gets them back. The theme of the place gains an instrument with each. */
export const WORDS = ['カメラ', 'ピアノ', 'コーヒー', 'ホテル', 'トマト', '木', 'スライド', 'トイレ'] as const;
/** Reveal channels. 1..8 are the words (ctx.ch), the rest are groups that take their colour together. */
export const C = {
  ground: 0, camera: 1, piano: 2, coffee: 3, hotel: 4, upper: 5, fir: 6, gate: 7, hut: 8,
  g0: 9, g1: 10, g2: 11, g3: 12, g4: 13, g5: 14, rest: 15, box: 16, post: 17, flies: 18,
  /** light without a surface of its own (ctx.light): one for each shop, then the rest */
  lit: 40, litGate: 50, litHut: 51, litFir: 52, litMoka: 53, litPosts: 54,
} as const;

/** Groups of light in this scene (src/game/lamps.ts). */
export const G = { heart: 0, moon: 1, posts: 2, yard: 3, /** the panes of the whole hill, in the order in which they wake */ far: 4, /** lanterns along the lower street */ low: 5 } as const;
/** Height of the upper street. */
export const UP = 2;
export interface ShopPlan {
  /** Middle of its front, on the ground. */ at: V3; w: number;
  /** The paper window: middle (from the middle of the shop), size, height of its sill above the ground. */ win: { x: number; w: number; h: number; y: number };
  /** Middle of the door, from the middle of the shop. */ door: number;
  /** Middle of the hanging sign: height above the ground, metres in front of the wall. */ sign: { y: number; z: number };
  /** Reveal channel. */ word: number;
  cart?: boolean;
}
const low = (x: number, side: 1 | -1, word: number): ShopPlan => ({ at: [x, 0, -0.5], w: 3.42, win: { x: -side * 0.45, w: 2.24, h: 1.72, y: 0.7 }, door: side * 1.18, sign: { y: 2.99, z: 0.46 }, word });
const high = (x: number, side: 1 | -1, word: number): ShopPlan => ({ at: [x, UP, -1.6], w: 2.9, win: { x: -side * 0.39, w: 1.84, h: 1.6, y: 0.66 }, door: side * 0.98, sign: { y: 2.8, z: 0.44 }, word });
/** Low, and close to the parapet: seen from our camera its roof ends below the window sills of the shops behind it. */
const cart = (x: number, word: number): ShopPlan => ({ at: [x, UP, 5.6], w: 2.1, win: { x: 0, w: 1.6, h: 1.02, y: 0.46 }, door: 0, sign: { y: 1.80, z: 0.16 }, word, cart: true });
/** 0..3 the lower street: camera, piano, coffee, hotel (from the left: hotel, piano, coffee, camera, so that the lamp that flickers hangs beside the stairs, in sight from above). 4..9 the upper street; 8 and 9 are carts, only there for sets of five and six. */
export const SHOPS: readonly ShopPlan[] = [
  low(-7, -1, C.camera), low(-14.2, -1, C.piano), low(-10.6, 1, C.coffee), low(-17.8, 1, C.hotel),
  high(0, -1, C.g0), high(3, 1, C.g1), high(6, -1, C.g2), high(13, 1, C.g3), cart(1.8, C.g4), cart(5.4, C.g5),
];
/** What stands in the four windows of the lower street, and the sign that belongs there. */
export const LOWER = ['カメラ', 'ピアノ', 'コーヒー', 'ホテル'] as const;

export const P = {
  drift: [-12.4, 0, 4.9] as V3,
  /** in the middle of the shops it is for (a3s2.upper.ts moves it when carts stand there) */ sled2: [5.4, UP, 4.6] as V3,
  switch1: [-19.55, 0, 1.9] as V3, switch2: [-0.75, UP, 1.2] as V3,
  rest: [9.5, UP, -1.6] as V3, restW: 3.7, plate: [9.5, UP + 1.68, -1.29] as V3,
  fir: [9.5, UP, -3.5] as V3, firH: 9.2,
  gate: [15.7, UP, -0.8] as V3, gateSign: [16.65, UP + 3.42, -0.28] as V3,
  keeper: [14.35, UP, 2.3] as V3, cup: [13.2, UP, 3.05] as V3, hut: [17.7, UP, 3.3] as V3, hutYaw: -0.30,
  post: [-0.75, UP, 5.35] as V3, look: [-5.7, 0, 6.15] as V3,
  moon: [19.6, 5.6, -14.5] as V3, moonR: 1.9,
  /** where Chika waits */ chika1: [-15.0, 0, 5.4] as V3, chika2: [0.45, UP, 2.1] as V3, chika3: [12.0, UP, 1.5] as V3,
  stairs: { x0: -5, x1: -1.5, z0: 0.95, z1: 5.85 },
};

export const shots: { main: Shot } & Record<string, Shot> = {
  main: { look: [-0.6, 3.5, 0.5], yaw: -12, pitch: 19, fov: 20, frame: [41, 23], tall: { frame: [31, 42], look: [1.4, 9.0, 0.5] } },
  lower: { look: [-12.4, 2.05, 1.4], yaw: -6, pitch: 14, fov: 20, frame: [17, 9.56], follow: 0.35, limit: [-12.5, 0.9, -10.6, 2.2], tall: { frame: [10, 14.6], follow: 1, limit: [-16.5, 0.6, -7.5, 3] } },
  upper: { look: [5.6, 4.1, 0.6], yaw: -6, pitch: 14, fov: 20, frame: [18.2, 10.24], follow: 0.45, limit: [2.2, 0.2, 7.0, 1.6], /* so far to the left that the stairs do not lie under the marks in the corner */ tall: { frame: [10.5, 15.4], follow: 1, limit: [1, 0, 10.5, 2.4] } },
  gate: { look: [13.5, 4.05, 0.6], yaw: -6, pitch: 12, fov: 20, frame: [15.6, 8.78], follow: 0.25, limit: [12.9, 0.2, 14.2, 1.2], tall: { frame: [9.6, 14], follow: 1, limit: [10.5, 0, 16, 2] } },
  /** Chika's walk along the row: it glides with her. */
  row: { follow: 0, look: [-14.6, 1.95, 0.6], yaw: -6, pitch: 11, fov: 20, frame: [11.6, 6.53], tall: { frame: [6.8, 9.9] } },
  row2: { follow: 0, look: [2.4, UP + 1.95, -0.4], yaw: -6, pitch: 11, fov: 20, frame: [11.6, 6.53], tall: { frame: [6.8, 9.9] } },
  cup: { follow: 0, look: [-10.35, 1.12, 1.5], yaw: -5, pitch: 7, fov: 20, frame: [6.0, 3.38], tall: { frame: [4.2, 6.2] } },
  turtle: { follow: 0, look: [-17.2, 0.85, 1.0], yaw: -4, pitch: 9, fov: 20, frame: [6.2, 3.5], tall: { frame: [4.4, 6.4] } },
  plate: { follow: 0, look: [9.4, UP + 1.5, -0.9], yaw: -4, pitch: 8, fov: 20, frame: [7.2, 4.05], tall: { frame: [4.8, 7] } },
  fir: { follow: 0, look: [9.6, UP + 4.7, -1.6], yaw: -6, pitch: 6, fov: 22, frame: [21, 11.8], tall: { frame: [13, 19] } },
  relief: { follow: 0, look: [16.2, UP + 1.5, 2.9], yaw: -8, pitch: 7, fov: 20, frame: [6.4, 3.6], tall: { frame: [4.6, 6.8] } },
  slide: { follow: 0, look: [15.9, UP + 2.0, 0.1], yaw: -4, pitch: 8, fov: 20, frame: [8.6, 4.84], tall: { frame: [5.6, 8.2] } },
  yard: { follow: 0, look: [13.9, UP + 1.75, -1.4], yaw: -10, pitch: 7, fov: 20, frame: [14.2, 8.0], tall: { frame: [8, 11.8], look: [13.6, UP + 2.35, -1.4] } },
};
export const spawns = { station: { at: [-18.9, 0, 4.0] as V3, yaw: 120 }, gate: { at: [15.4, UP, 1.0] as V3, yaw: 180 } };

/** Where feet may go. */
export const LOW: V2[] = [[-20, 0.35], [-4.9, 0.35], [-4.9, 7], [-20, 7]];
export const HIGH: V2[] = [[-1.6, -0.95], [19, -0.95], [19, 5.95], [-1.6, 5.95]];
/** World place of a point given in a shop's own frame: x along the front, y above the ground, z towards us. */
export const onShop = (i: number, x: number, y: number, z: number): V3 => { const a = SHOPS[i].at; return [a[0] + x, a[1] + y, a[2] + z]; };
export const flat = (p: V3): V2 => [p[0], p[2]];
