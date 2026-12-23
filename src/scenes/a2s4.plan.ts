/**
 * II-4 "Where to Breathe": Gama's garden, the islet from the ferry, now from close by. Metres, x to the right, z towards the viewer, water at 0.
 *
 *                       moon
 *      pine ==ribbon, thirteen cloths============= pole
 *        big lantern           rocks      羽     henhouse
 *   庭   Gama   gravel, raked like water    一  二   鳥      | water, and the raft with the tube
 *        gate (in the front wall, which folds away once she is in)
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** Height of the garden over the water. */
export const G = 0.55;

export const SHOTS = {
  main: { look: [0.2, 2.75, -0.6], yaw: 0, pitch: 13, fov: 24, frame: [22.6, 12.7], parallax: 0.6, tall: { look: [0.2, 4.2, -0.6], frame: [19, 26] } },
  gate: { look: [-4.3, 2.95, 9.6], yaw: 0, pitch: 6.5, fov: 24, frame: [17.4, 9.8], parallax: 0.6, tall: { look: [-4.3, 4.0, 9.6], frame: [16.4, 22] } },
  /** The greengrocer's own ribbon. */
  stall: { look: [1.95, 1.85, 10.4], yaw: 3, pitch: 6, fov: 24, frame: [6.2, 3.49], parallax: 0.3 },
  /** Gama speaks. */
  gama: { look: [-3.7, 2.0, 0.8], yaw: 9, pitch: 9, fov: 24, frame: [11, 6.2], parallax: 0.5 },
  /** Two nests, and what lies in them. */
  nests: { look: [6.0, 1.9, -2.8], yaw: -7, pitch: 11, fov: 24, frame: [11.6, 6.5], parallax: 0.5 },
  /** The sentence on the water. */
  out: { look: [13.0, 1.9, -2.0], yaw: -10, pitch: 12, fov: 26, frame: [21, 11.8], parallax: 0.4 },
} satisfies Record<string, Shot> & { main: Shot };

/** Where the water ends in the main picture; the moon there; the mountain. */
export const SKY = { horizon: 0.60, moon: [1.235, 0.872, 0.074], peak: [0.50, 0.175, 0.30, 0.55] } as const;

export const AT = {
  /** The front wall with its gate stands on z = 9. */
  wall: 9, gate: [-4.6, G, 9] as V3,
  /** Gama's sign: a rope from pole to pole, over the gate. */
  signA: [-11.95, 4.75, 9.75] as V3, signB: [3.45, 4.75, 9.75] as V3,
  shelf: [-0.9, G, 9.75] as V3, rack: [-10.9, G, 10.2] as V3,
  /** Who waits, from the left. */
  guests: { ka: [-9.35, G, 11.75], e: [-8.1, G, 11.45], ru: [-7.05, G, 11.8], kachi: [-2.6, G, 11.7], god: [-1.55, G, 12.1] } as const satisfies Record<string, V3>,
  her: [-5.0, G, 13.4] as V3,
  /** Outside, right of the shoe shelf: x, z */ stall: [2.05, 10.5] as V2,
  pine: [-8.6, G, -3.9] as V3, pole: [9.0, G, -4.0] as V3,
  ribbonA: [-7.35, 5.15, -3.4] as V3, ribbonB: [8.55, 4.95, -3.5] as V3,
  lantern: [-9.75, 2.75, -2.3] as V3,
  gama: [-5.1, G + 0.16, 1.6] as V3,
  /** He always falls the same way. Somebody has put a pillow there. */ pillow: [-6.72, G, 0.62] as V3, /** what the hens eat */ sack: [3.70, G, -3.0] as V3,
  house: [7.75, G, -5.7] as V3, nest1: [5.35, G, -2.55] as V3, nest2: [7.75, G, -2.2] as V3,
  stoneNiwa: [-8.55, G, 3.35] as V3, stoneWa: [2.75, G, -5.25] as V3, stoneTori: [10.05, G, -3.3] as V3,
  rocks: [[-1.9, -2.6, 0.95], [-0.75, -3.35, 0.62], [2.9, 0.75, 0.80], [3.75, 1.25, 0.45], [0.35, 3.45, 0.42]] as readonly (readonly [number, number, number])[],
  yukimi: [8.35, G, 3.0] as V3,
  /** Where things come up out of the gravel. */
  croc: [0.75, 1.95] as V2, croc2: [2.3, -2.1] as V2, haniwa: [1.6, -1.15] as V2, door: [-0.4, -0.7] as V2, shell: [4.4, 2.9] as V2,
  /** The way out: the edge, and the raft with the tube. */
  shore: [9.6, G, 1.4] as V3, /** where she waits while the ribbon lies down on the water */ quay: [9.75, G, 3.9] as V3, raft: [21.4, 0.28, -4.6] as V3,
} as const;

/** Where feet may go. Nobody walks on raked gravel. */
export const WALK = {
  street: [[-13, 10.3], [4.4, 10.3], [4.4, 15.4], [-13, 15.4]] as V2[],
  front: [[-9.2, 4.9], [9.3, 4.9], [9.6, 7.6], [-9.4, 7.6]] as V2[],
  left: [[-9.3, -2.2], [-6.7, -2.2], [-6.5, 5.2], [-9.3, 5.2]] as V2[],
  right: [[4.6, -4.2], [10.4, -4.2], [10.4, 5.2], [7.0, 5.2], [6.4, -0.9], [4.6, -1.2]] as V2[],
} as const;

/** Where the ribbon lies in the end: it reads from the shore to the raft. */
export const AFLOAT: readonly V3[] = [[8.6, 0.10, 1.9], [11.2, 0.08, 1.2], [14.0, 0.07, -0.3], [16.8, 0.07, -1.2], [19.8, 0.10, -3.0]];
