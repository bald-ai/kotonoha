/**
 * II-F "Loud, Then Quiet": the lagoon of the ferry once more, seen from the bank, and nearly all of the picture is sky.
 * Metres, x to the right, z towards the viewer, water at 0.
 *
 *                       (the sky: x -20..20, y 3..20, z -24)
 *      hills                                                turtle
 *         boats, lanterns on the water          boats
 *      raft with the bamboo tube
 *         |  a pier of planks
 *   ======== bank: grass, pampas, a bench for two ========
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

export const SHOTS = {
  main: { look: [0, 6.2, 0], yaw: 0, pitch: -4, fov: 28, frame: [30, 16.9], parallax: 0.5, tall: { look: [0, 15.2, 0], frame: [25, 34] } },
  /** The tube, two square holes, and three frogs who all hold the same match. */
  tube: { look: [-2.75, 1.72, -4.4], yaw: 4, pitch: 5, fov: 26, frame: [11.4, 6.42], parallax: 0.5 },
  /** Two old neighbours. */
  bank: { look: [3.35, 3.05, 8.2], yaw: -3, pitch: -1.5, fov: 26, frame: [10.9, 6.13], parallax: 0.4 },
  /** Somebody studies the sky. */
  fox: { look: [5.35, 1.72, 8.6], yaw: -5, pitch: 0, fov: 26, frame: [5.7, 3.2], parallax: 0.3 },
  /** Three frogs go home, in the right order. */
  home: { look: [-2.6, 2.35, 8.4], yaw: 3, pitch: 0.5, fov: 26, frame: [9.4, 5.29], parallax: 0.4 },
  /** Snow, the moon, the two of them in the grass, and the lamps that go on up the mountain: there it goes on. */
  way: { look: [6.1, 4.7, 0], yaw: 0, pitch: -4, fov: 21, frame: [20.4, 11.5], parallax: 0.4, tall: { look: [5.6, 8.2, 0], frame: [14, 19] } },
  /** Above the trees somebody switches on the night. A longer lens from the same place. */
  up: { look: [5.87, 6.8, -3.2], yaw: -9, pitch: -4.5, fov: 17, frame: [20, 11.25], parallax: 0.3 },
} satisfies Record<string, Shot> & { main: Shot };

export const SKY = { horizon: 0.262, moon: [1.02, 0.64, 0.066], peak: [1.36, 0.36, 0.34, 0.55] /* (high enough to stand over the turtle: at the end the way goes up there) */ } as const;

export const DECK = 0.42, BANK = 0.62;
export const AT = {
  raft: [-3.0, 0, -4.6] as V3, tube: [-2.1, DECK, -5.3] as V3, muzzle: [-2.1, DECK + 3.45, -5.3] as V3,
  /** the two square holes, and the three round boards under them */
  holeA: [-2.55, DECK + 2.02, -4.66] as V3, holeB: [-1.65, DECK + 2.02, -4.66] as V3, kana: [-2.1, DECK + 1.12, -4.62] as V3,
  her: [-5.2, DECK, -3.4] as V3, ka: [-4.25, DECK, -4.75] as V3, e: [-3.45, DECK, -4.45] as V3, ru: [-3.75, DECK, -5.4] as V3,
  match: [-3.45, DECK + 0.62, -4.2] as V3,
  nagi: [1.35, BANK, 8.0] as V3, gama: [4.35, BANK, 8.05] as V3, seat: [6.55, BANK, 8.9] as V3,
  turtle: [19.5, 0, -25] as V3,
} as const;
/** The bucket on the raft, in case it goes wrong. */
export const BUCKET: V3 = [-0.8, DECK, -3.65];
/** Planks from the bank to the raft. */
export const PIER: readonly V2[] = [[-5.7, 7.4], [-5.5, -2.6]];
export const WALK = {
  raft: [[-5.7, -5.9], [-1.0, -5.9], [-1.0, -3.0], [-5.7, -3.0]] as V2[],
  pier: [[-6.2, -3.4], [-5.0, -3.4], [-5.05, 0.9], [-6.2, 0.9]] as V2[],
  pier2: [[-6.2, 0.6], [-5.05, 0.6], [-5.1, 7.8], [-6.35, 7.8]] as V2[],
  bank: [[-9.6, 7.0], [9.0, 7.0], [9.0, 12.6], [-9.6, 12.6]] as V2[],
} as const;
/** Boats with people in them: x, z, heading, how many. */
export const BOATS: readonly (readonly [number, number, number, number])[] = [[-11.5, -9.5, 1.9, 3], [6.8, -8.2, -1.3, 3], [13.2, -3.6, 1.75, 2], [-15.5, -16.5, 1.4, 2], [1.5, -17.5, 1.7, 3], [10.8, -17.0, -1.9, 2]];
/** The whole table of sounds, five to a row. */
export const TABLE = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'や ゆ よ', 'らりるれろ', 'わ   を', 'ん'] as const;
