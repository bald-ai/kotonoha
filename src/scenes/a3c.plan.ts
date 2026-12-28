/**
 * One Cat, Flat (a3c, the lost property office): where everything stands. docs/EXPANSION.md §5.2. All other files (a3c.*.ts) read their places from here.
 *
 * One picture: a room as high as a church, cut open towards us, full of what everybody has ever forgotten; in the middle of it, across five metres of nothing,
 * a cat. Behind the cat a round window with the moon in it.
 *
 *   outside   x -46..-30   a ledge in the snow, a door in the rock, a bench
 *   the hall  x -10..10    floor 0, two galleries at 3.8, the ledge of the big cupboard at 7.6, skylight at 12
 *   the moon  y 13 and up  over the roof of the rock
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** Reveal channels. The stamps are the words of the place; everything else takes its colour in groups. */
export const WORDS = ['枚', '本', '羽', '杯', '匹', '人', '傘'] as const;
export const C = {
  ground: 0, /** the ledge outside, door, bench */ out: 10, /** the room, shelf by shelf from the floor up */ low: 11, mid: 12, high: 13, top: 14, stove: 15, cat: 16, beru: 17, rabbit: 18, birds: 19, cupboard: 20, glass: 21, pipe: 22,
  /** one for each thing on the shelves */ thing0: 24, /** the umbrella and the mat in front of the door */ porch0: 44, /** 24 + 22 */ last: 46,
  litStove: 47, litLow: 48, litMid: 49, litHigh: 50, litTop: 51, litOut: 52, litDesk: 53, litSky: 54, valley: 55, /** the four birds, wherever there is room: 57 to 60 are HERS and the fox's (chars/channels.ts) */ bird: [56, 8, 9, 23],
} as const;

/** The gallery floors, the ledge under the roof. */
export const G1 = 3.8, LEDGE = 7.6, ROOF = 12;
export const P = {
  // ── outside
  door: [-33, 0, -1.6] as V3, doorW: 1.5, doorH: 2.3, window: [-30.9, 1.55, -1.6] as V3,
  bench: [-37.2, 0, 0.1] as V3, benchTop: 0.46, stand: [-34.6, 0, -0.9] as V3, beruOut: [-31.6, 0, -0.1] as V3, step: [-34.9, 0, 0.9] as V3, lampOut: [-39.6, 0, -0.9] as V3,
  // ── the hall
  inDoor: [-9.55, 0, 0.6] as V3, outDoor: [9.6, 0, 0.6] as V3, enter: [-8.7, 0, 0.7] as V3,
  desk: [-5.6, 0, -1.5] as V3, /** on the right of the stove: on the left things come out of the pipe */ beru: [1.65, 0, -0.5] as V3, beruDesk: [-6.7, 0, -1.2] as V3, /** while things come down the chute */ beruCounter: [8.55, 0, 0.1] as V3,
  stove: [0, 0, -2.7] as V3, stoveH: 2.9, /** where the handle goes */ crank: [-0.98, 0.95, -1.62] as V3,
  ladder: [-9.3, 0, -1.15] as V3, rope: [9.28, 0, -1.15] as V3,
  /** The five metres of nothing. */ gapL: [-2.75, G1, -1.7] as V3, gapR: [2.75, G1, -1.7] as V3,
  mouth: [3.75, G1 + 0.92, -2.35] as V3, /** where one sees it go by */ glass: [2.35, 2.35, -2.25] as V3, out: [-2.55, 0.42, -1.75] as V3,
  perch: [7.0, G1 + 1.18, -2.5] as V3, rabbit: [6.55, G1 + 1.21, -2.45] as V3,
  cupboard: { x0: -5.4, x1: 5.4, y0: LEDGE, y1: 10.25, z: -4.55 }, ledgeZ: -3.55, rack: [4.2, LEDGE + 1.75, -4.42] as V3,
  skylight: [0, ROOF, -2.6] as V3, /** where the ropes of the boat are tied */ boat: [-6.3, 11.6, -0.88] as V3, round: [0, 5.45, -4.9] as V3, roundR: 1.85,
  /** A tear-off calendar on the post beside the stove: in the picture in which she needs its number. */ calendar: [-2.35, 2.12, -4.48] as V3,
  // ── the counter under the right gallery
  counter: [6.1, 0, -1.3] as V3, counterH: 0.92, flap: [3.65, 1.5, -2.6] as V3, view: { x0: 4.62, x1: 9.0, y0: 1.2, y1: 3.25, z: -4.86 },
  // ── over the roof
  hatch: [-7.5, 14.6, -8] as V3, moon: [3.5, 26.5, -70] as V3, moonR: 9.2,
};

const T = (frame: V2, look?: V3) => ({ frame, ...(look ? { look } : {}) });
/** Upright the picture is too narrow for the room: it goes with her, from x0 to x1. (The camera also rises by 0.8 of her height: `up` = the floor on which this shot is used.) */
const F = (frame: V2, [x, y, z]: V3, x0: number, x1: number, up = 0) => ({ frame, look: [x, y - up * 0.8, z] as V3, follow: 1, dead: [0.3, 9] as const, limit: [x0, z, x1, z] as const });
export const shots: { main: Shot } & Record<string, Shot> = {
  /** The whole room. */
  main: { look: [0, 5.95, -1], yaw: 0, pitch: 4, fov: 18, frame: [24.2, 13.6], parallax: 0.6, tall: F([13, 21], [0, 6.05, -1], -3.4, 3.4) },
  out: { look: [-36.0, 1.78, -0.4], yaw: 3, pitch: 9.5, fov: 20, frame: [13.5, 7.6], tall: F([8.8, 13], [-34.9, 2.3, -0.4], -37.4, -34.6) },
  door: { look: [-33.9, 1.25, -0.6], yaw: 3, pitch: 14, fov: 20, frame: [8.4, 4.73], tall: T([5.6, 8.4]) },
  bench: { look: [-36.6, 1.0, 0.1], yaw: 6, pitch: 15, fov: 20, frame: [6.2, 3.5], tall: T([4.4, 6.6]) },
  /** On the ground: the stove, the desk, the ladder. */
  low: { look: [-3.0, 2.8, -1.4], yaw: 0, pitch: 7, fov: 18, frame: [15.8, 8.89], parallax: 0.7, tall: F([9.8, 14], [-3.0, 2.8, -1.4], -5.2, 1.2) },
  /** Both galleries, the cat, the shelf that says it, the round window. */
  gap: { look: [0, 5.5, -1.6], yaw: 0, pitch: 5, fov: 18, frame: [14, 7.9], parallax: 0.7, tall: F([10, 15], [0, 5.5, -1.6], -4.8, 3.6, G1) },
  /** The way through the pipe: from the mouth on the right gallery down to the floor on the left. */
  pipe: { look: [1.2, 3.1, -1.6], yaw: 0, pitch: 5, fov: 18, frame: [13.6, 7.65], tall: F([9.4, 14], [1.2, 3.1, -1.6], 1.0, 4.8, G1) },
  glass: { look: [2.35, 2.35, -2.2], yaw: 0, pitch: 3, fov: 18, frame: [4.6, 2.6], tall: T([3.4, 5.1]) },
  fire: { look: [-0.7, 1.9, -1.8], yaw: 0, pitch: 7, fov: 18, frame: [9.4, 5.3], tall: T([6.2, 9.3]) },
  right: { look: [6.0, 5.6, -1.8], yaw: 0, pitch: 5, fov: 18, frame: [9.6, 5.4], tall: T([7, 10.5]) },
  /** The cupboard, the skylight, and Beru down there. */
  roof: { look: [0.6, 8.2, -2.4], yaw: 0, pitch: 3, fov: 18, frame: [15.6, 8.8], tall: T([10, 15]) },
  /** She among all the umbrellas, and the rabbit over her. The picture goes up with her. */
  lift: { ...F([10.8, 6.08], [0.4, 9.0, -2.4], -3.2, 3.2, LEDGE), yaw: 0, pitch: 3, fov: 18, parallax: 0.6, tall: F([7.4, 11.1], [0.4, 9.0, -2.4], -3.6, 3.6, LEDGE) },
  staff: { look: [3.0, 8.55, -3.2], yaw: 0, pitch: 4, fov: 18, frame: [6.8, 3.83], tall: T([4.8, 7.2]) },
  /** All of it, for the flight. */
  fly: { look: [0, 6.6, -1.4], yaw: 0, pitch: 1, fov: 18, frame: [24.5, 13.8], tall: T([14, 22]) },
  /** Out of the hatch, close: from whose eyes one sees what comes now. */
  hatch: { look: [-5.7, 16.9, -8.5], yaw: 0, pitch: -3, fov: 20, frame: [12.4, 6.98], parallax: 0.4, tall: T([7.6, 11.4]) },
  moon: { look: [0, 22.6, -10], yaw: 0, pitch: -3, fov: 20, frame: [34, 19.1], parallax: 0.5, tall: T([20, 32]) },
  /** From the same place, only closer: who has come home there. */
  moonnear: { look: [2.47, 23.6, -10], yaw: -2.6, pitch: -4.1, fov: 14, frame: [23.7, 13.3], parallax: 0.4, tall: T([15, 24]) },
  one: { look: [0, 1.35, 0.6], yaw: 0, pitch: 6, fov: 18, frame: [6.4, 3.6], tall: T([6.4, 9.6]) },
  end: { look: [-2.5, 1.95, 0], yaw: 0, pitch: 6, fov: 18, frame: [12, 6.75], tall: T([9.8, 14.7], [-3.0, 1.95, 0]) },
  /** She sits in the round window, and the moon has somebody in it again. */
  sill: { look: [0, 5.35, -3.4], yaw: 0, pitch: 3, fov: 18, frame: [10.4, 5.85], parallax: 0.7, tall: T([6.4, 9.6]) },
  /** Under the roof, in a boat. */
  boat: { look: [-6.2, 10.15, -1.2], yaw: 0, pitch: 3, fov: 18, frame: [6.4, 3.6], tall: T([4.8, 7.2]) },
  /** The counter, the chute, the big window with the valley in it. */
  counter: { look: [5.35, 2.3, -1.6], yaw: 0, pitch: 4, fov: 18, frame: [10.6, 5.96], parallax: 0.6, tall: F([7.4, 11], [5.3, 2.3, -1.6], 5.2, 6.6) },
};
export const spawns = {
  gate: { at: [-40.9, 0, 1.2] as V3, yaw: 95 }, inside: { at: P.enter, yaw: 95 }, left: { at: [-4.4, G1, -1.7] as V3, yaw: 90 }, right: { at: [4.6, G1, -1.7] as V3, yaw: -90 },
  roof: { at: [0.5, LEDGE, P.ledgeZ] as V3, yaw: 0 }, middle: { at: [0.9, 0, 0.9] as V3, yaw: 0 }, counter: { at: [6.9, 0, 0.2] as V3, yaw: 180 },
};

/** Where feet may go. */
export const WALK = {
  ledge: [[-42.4, 2.2], [-42.4, 0.4], [-38.9, -0.7], [-30.0, -0.8], [-30.0, 2.2]] as V2[],
  floor: [[-9.5, 1.7], [-9.5, -1.0], [-4.2, -0.75], [-1.6, -0.75], [1.6, -0.75], [4.4, -0.35], [9.5, -0.35], [9.5, 1.7]] as V2[],
  left: [[-9.6, -1.25], [-2.75, -1.25], [-2.75, -2.7], [-9.6, -2.7]] as V2[],
  right: [[2.75, -1.25], [9.6, -1.25], [9.6, -2.05], [2.75, -2.05]] as V2[],
  top: [[-5.0, -3.2], [5.0, -3.2], [5.0, -3.9], [-5.0, -3.9]] as V2[],
};
