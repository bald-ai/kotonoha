/**
 * II-1 "Do Not Mention the Bridge", the ferry: where everything stands and how it is looked at. Metres, x to the right, z towards the viewer,
 * the water lies at y = 0. Checked against the camera with a small projection script: every landing board and every string of lights is in
 * the `main` picture at once, one sign is about 56 pixels high at 900.
 *
 *        moon rock つき            red post   red post                garden にわ
 *   bank わに   four logs     (the turtle's head)  ISLAND かめ               crab rock かに
 *   willow き    stone 川 かわ                        umbrella raft かさ
 *   ======== pier ========= ferry                                       fish stall
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** Height of the pier's planks. */
export const DECK = 0.7;

export const SHOTS = {
  main: { look: [0, 1.6, -1.5], yaw: 0, pitch: 13, fov: 26, frame: [34.4, 19.35], parallax: 0.5 },
  pier: { look: [-8.4, 2.5, 5], yaw: -5, pitch: 9.5, fov: 25, frame: [18.6, 10.46], parallax: 0.7 },
  eye: { look: [-1.3, 1.1, -1.2], yaw: -12, pitch: 9, fov: 24, frame: [7.2, 4.05], parallax: 0.4 },
} satisfies Record<string, Shot> & { main: Shot };

/** Landings: centre of the islet, half axes, height; the board (middle of the signs, edge of one sign); where the ferry stops. */
export interface Landing { word: string; at: V2; rx: number; rz: number; h: number; board: V3; sign: number; yaw?: number; stop: V3 }
export const LAND = {
  moon: { word: 'つき', at: [-8.8, -13], rx: 3.3, rz: 2.1, h: 1.7, board: [-7.4, 2.15, -10.6], sign: 1.5, stop: [-4.2, 0, -10.6] },
  garden: { word: 'にわ', at: [14, -13], rx: 3.9, rz: 2.3, h: 1.3, board: [14.9, 2.05, -10.3], sign: 1.5, stop: [9.8, 0, -10.2] },
  crab: { word: 'かに', at: [14.2, 0.2], rx: 2.3, rz: 1.6, h: 1.2, board: [13.9, 1.75, 2.2], sign: 1.1, stop: [10.6, 0, 2.6] },
  raft: { word: 'かさ', at: [6.4, 6.2], rx: 2.6, rz: 1.5, h: 0.3, board: [8.3, 1.55, 8.0], sign: 1, stop: [3.4, 0, 8.2] },
  wani: { word: 'わに', at: [-13.6, -4.2], rx: 2.9, rz: 1.5, h: 0.9, board: [-11.5, 1.8, -3], sign: 1.25, stop: [-8.4, 0, -1.4] },
  kame: { word: 'かめ', at: [4.8, -4.8], rx: 5.2, rz: 4.1, h: 2.9, board: [8.9, 2.5, -1.7], sign: 1.25, stop: [-1.6, 0, 0.9] },
} satisfies Record<string, Landing>;
export type LandingId = keyof typeof LAND;

/** The two old stones at the pier, each with a sign she can read and a board she can't. */
export const STONES = {
  ki: { stone: [-13.5, DECK, 5.5] as V3, sign: '木', board: [-12.1, 1.62, 5.7] as V3, kana: 'き', size: 0.85 },
  kawa: { stone: [-4.9, 0, 4.5] as V3, sign: '川', board: [-3.4, 1.5, 4.9] as V3, kana: 'かわ', size: 0.9 },
} as const;

/** Things and people. */
export const AT = {
  willow: [-16.2, DECK, 3.4] as V3,
  crank: [-6.1, DECK, 8.5] as V3,
  stand: [-10.4, DECK, 7.75] as V3,
  boat: [-1.7, 0, 9.0] as V3,
  head: [-1.0, 0, -1.9] as V3,
  me: [-3.3, 0.75, 0.1] as V3,
  up: [-1.4, 0, -17] as V3,
  down: [16.6, 0, 5.8] as V3,
  stall: [12.7, 0, 10.4] as V3,
  posts: [[-0.4, 0, -27], [7.6, 0, -27]] as V3[],
} as const;

/** Where the passengers wait on the pier, and the courier. */
export const QUEUE = { frogs: [-12.9, DECK, 8.7], kachi: [-10.6, DECK, 8.75], gama: [-8.4, DECK, 8.5], crab: [-6.1, DECK + 0.9, 8.5] } as const satisfies Record<string, V3>;

/** The pier and the bank under the willow: where feet may go. */
export const WALK = {
  pier: [[-15, 7.75], [-5.7, 7.75], [-5.7, 9.75], [-15, 9.75]] as V2[],
  bank: [[-19, 4.4], [-12.4, 4.4], [-12.4, 6.6], [-13.4, 8], [-19, 9.4]] as V2[],
} as const;
