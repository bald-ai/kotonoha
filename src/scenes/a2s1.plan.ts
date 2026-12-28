/**
 * II-1 "Do Not Mention the Bridge", the ferry: where everything stands and how it is looked at. Metres, x to the right, z towards the viewer,
 * the water lies at y = 0. Checked against the camera with a small projection script: every landing board and every string of lights is in
 * the `main` picture at once, one sign is about 56 pixels high at 900.
 *
 *        moon rock つき            red post   red post                garden にわ
 *   bank わに   four logs     (the turtle's head)  ISLAND かめ               crab rock かに
 *   willow き    stone 川 かわ                        umbrella raft かさ
 *   ===== pier ===== crank  ferry
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** Height of the pier's planks. */
export const DECK = 0.7;

export const SHOTS = {
  main: { look: [0, 1.6, -1.5], yaw: 0, pitch: 13, fov: 26, frame: [34.4, 19.35], parallax: 0.5, tall: { look: [0, 3.2, -1.5], frame: [33, 40] } },
  /** The first picture: a tree, a stone she can read, one board, and she. */
  tree: { look: [-13.7, 2.4, 5.6], yaw: 5, pitch: 7, fov: 27, frame: [11.4, 6.42], parallax: 0.6 },
  pier: { look: [-7.2, 2.6, 5.4], yaw: -4, pitch: 9.5, fov: 25, frame: [19.8, 11.15], parallax: 0.7 },
  crank: { look: [-1.9, 1.75, 8.0], yaw: -3, pitch: 9, fov: 25, frame: [12.6, 7.1], parallax: 0.6 },
  /** The end of the pier and the boat, while everybody jumps in. */
  board: { look: [-1.4, 1.9, 8.4], yaw: 0, pitch: 11, fov: 26, frame: [17, 9.56], parallax: 0.6 },
  /** Boat, raft, slate rock, garden: the boards of the first two questions. */
  ask: { look: [7.0, 2.2, 3.0], yaw: -9, pitch: 12, fov: 27, frame: [23, 12.94], parallax: 0.5 },
  /** From the slate rock: the garden, and the board on the island. */
  ask3: { look: [11, 2.2, -3], yaw: 8, pitch: 12, fov: 30, frame: [21, 11.8], parallax: 0.5 },
  /** Over the island to the moon rock. From up here it looks like something, and the empty ring that the frogs miss hangs over it. */
  ask4: { look: [3.2, 3.9, -9.5], yaw: 8, pitch: 13, fov: 30, frame: [32.6, 18.4], parallax: 0.4 },
  // closer pictures of the landings stand between the things in front, so that no board hides what is meant
  raft: { look: [4.6, 1.8, 7.2], yaw: 4, pitch: 12, fov: 27, frame: [15, 8.44], parallax: 0.6 },
  crab: { look: [12.6, 1.6, 1.0], yaw: 22, pitch: 13, fov: 38, frame: [14.4, 8.1], parallax: 0.5 },
  garden: { look: [12.6, 2.1, -10.6], yaw: 16, pitch: 11, fov: 38, frame: [15.5, 8.7], parallax: 0.5 },
  moon: { look: [-5.2, 3.6, -12], yaw: 4, pitch: 7, fov: 38, frame: [18.5, 10.4], parallax: 0.4 },
  wani: { look: [-7.3, 1.05, -3.2], yaw: -9, pitch: 12, fov: 38, frame: [14.4, 8.1], parallax: 0.5 },
  /** Close to the four of them and to her, for whoever wants to know who is the most polite. */
  bows: { look: [-6.2, 0.9, -4.0], yaw: -12, pitch: 20, fov: 36, frame: [10.5, 5.91], parallax: 0.5 },
  kame: { look: [3.0, 1.8, -1.5], yaw: -17, pitch: 13, fov: 40, frame: [16.8, 9.45], parallax: 0.5 },
  /** On the way from the garden to the moon the eye rises over the island, or a board would fly into its face. */
  over: { look: [5.0, 2.4, -11.4], yaw: 3, pitch: 27, fov: 38, frame: [24, 13.5], parallax: 0.3 },
  eye: { look: [-1.05, 1.22, -0.7], yaw: 12, pitch: 7, fov: 52, frame: [7.6, 4.28], parallax: 0.4 },
  rise: { look: [3.0, 3.4, -4.4], yaw: 6, pitch: 10, fov: 40, frame: [24, 13.5], parallax: 0.4 },
  leave: { look: [3.0, 4.6, -10], yaw: 0, pitch: 9, fov: 30, frame: [31, 17.4], parallax: 0.4 },
} satisfies Record<string, Shot> & { main: Shot };

/** Landings: centre of the islet, half axes, height; the board (middle of the signs, edge of one sign). */
export interface Landing { word: string; at: V2; rx: number; rz: number; h: number; board: V3; sign: number; /** size of a light under it, share of the sign */ light?: number; yaw?: number }
export const LAND = {
  moon: { word: 'つき', at: [-8.2, -13], rx: 4.1, rz: 2.3, h: 1.6, board: [-9.5, 2.5, -10.55], sign: 1.12, light: 0.94 },
  garden: { word: 'にわ', at: [14, -13], rx: 3.9, rz: 2.3, h: 1.3, board: [16.0, 2.5, -10.1], sign: 1.12, light: 0.94 },
  crab: { word: 'かに', at: [14.2, 0.2], rx: 2.3, rz: 1.6, h: 1.2, board: [13.9, 1.92, 2.2], sign: 0.95, light: 0.86 },
  raft: { word: 'かさ', at: [5.7, 6.2], rx: 2.6, rz: 1.5, h: 0.3, board: [8.65, 1.85, 7.7], sign: 0.95, light: 0.8 },
  wani: { word: 'わに', at: [-13.6, -4.2], rx: 2.9, rz: 1.5, h: 0.9, board: [-12.0, 2.1, -3], sign: 1.0, light: 0.9 },
} satisfies Record<string, Landing>;
export type LandingId = keyof typeof LAND | 'kame';

/** The two old stones at the pier, each with a sign she can read and a board she can't. */
export const STONES = {
  ki: { stone: [-16.1, DECK - 0.1, 5.2] as V3, sign: '木', board: [-14.7, 2.25, 5.6] as V3, kana: 'き', size: 0.85 },
  kawa: { stone: [-5.5, 0, 4.5] as V3, sign: '川', board: [-3.65, 2.95, 4.9] as V3, kana: 'かわ', size: 0.9 },
} as const;

/** The island that listens: middle, which way its head lies. */
export const ISLE = { at: [4.8, 0, -4.8] as V3, yaw: -1.10 } as const;

/** Things and people. */
export const AT = {
  willow: [-16.4, DECK - 0.1, 2.9] as V3,
  crank: [-3.85, DECK, 8.35] as V3, davit: [-2.62, 2.35, 7.9] as V3,
  stand: [-10.95, DECK, 7.75] as V3, standBoard: [-10.95, 2.05, 7.66] as V3,
  boat: [1.95, 0, 9.2] as V3,
  head: [-1.17, 0, -1.76] as V3,
  me: [-2.15, 1.58, 0.4] as V3,
  up: [-4.0, 0, -16.5] as V3,
  down: [10.5, 0, 11.9] as V3,
  tsuki: [-6.75, 0, -13.2] as V3,
  posts: [[-1.6, 0, -27], [4.8, 0, -27]] as V3[],
  /** A nest box in the willow, with a door, and a board with a name on it. */
  nest: [-13.15, 3.0, 5.35] as V3,
  /** On the umbrella maker's rack: the best view of the lagoon. */
  heron: [3.52, 2.45, 5.05] as V3,
} as const;

/** The pier and the bank under the willow: where feet may go. */
export const WALK = {
  pier: [[-15, 7.95], [-3.4, 7.95], [-3.4, 9.75], [-15, 9.75]] as V2[],
  bank: [[-19, 4.6], [-12.2, 6.4], [-12.4, 7.2], [-13.4, 8.4], [-19, 9.4]] as V2[],
} as const;

/** The logs: where they drift, and where they lie when they are awake: across the way home. Then aside, like a gate. */
export const LOGS = {
  drift: [[-9.5, -1.2, 1.15], [-8.0, 0.2, 1.85], [-11.4, 0.2, 1.4], [-7.0, -1.7, 1.0]],
  bar: [[-10.2, -2.3, 1.45], [-7.6, -1.9, 1.68], [-3.0, -2.2, -1.50], [-5.4, -1.8, -1.72]],
  /** Round the front of the boat, all four noses towards her. */
  fan: [[-8.7, -3.3, 2.46], [-7.0, -2.7, 2.93], [-5.4, -2.7, -2.93], [-3.8, -3.3, -2.48]],
  aside: [[-10.6, 0.4, 0.5], [-9.2, 1.2, 0.15], [-3.2, -4.9, 0.5], [-8.9, -5.6, 0.2]],
} as const;

export type RiderId = 'frogs' | 'gama' | 'crab' | 'kachi';
/** Who asks when, and once round the lagoon it is, too. `wakes` = boards that remember their signs then: the one he means and others to choose from. */
export const ROUND: readonly { id: RiderId; board: 'raft' | 'crab' | 'garden' | 'moon'; wakes: readonly (LandingId)[]; shot: 'ask' | 'ask3' | 'ask4' }[] = [
  { id: 'kachi', board: 'raft', wakes: ['raft', 'garden'], shot: 'ask' },               // か she knows: one of the two boards has it
  { id: 'crab', board: 'crab', wakes: ['crab', 'kame'], shot: 'ask' },                  // two boards begin with か. Round one of them sit seven crabs
  { id: 'gama', board: 'garden', wakes: [], shot: 'ask3' },                             // に and わ she knows: this one she can read
  { id: 'frogs', board: 'moon', wakes: ['moon'], shot: 'ask4' },
];
/** How the ferry lies at the landings of ROUND: x, z, yaw. */
export const STOP: readonly (readonly [number, number, number])[] = [[2.3, 9.25, Math.PI / 2], [11.0, 2.3, -2.76], [12.0, -9.45, -2.37], [-1.0, -11.6, -1.64]];

/** Ways of the ferry, [x, z]. */
export const WAY = {
  raft: [[2.3, 9.25]], crab: [[5.0, 10.0], [9.2, 10.0], [11.9, 8.2], [12.0, 4.8], [11.0, 2.3]], garden: [[10.9, -1.5], [12.6, -5.2], [13.5, -7.9], [12.0, -9.45]],
  moon: [[8.2, -10.7], [3.6, -11.3], [-1.0, -11.6]], wani: [[-3.8, -10.8], [-5.7, -9.2], [-6.2, -7.4]], kame: [[-6.2, -3.2], [-5.9, -0.2], [-4.4, 2.0], [-1.8, 3.7], [0.9, 3.2], [2.3, 2.3]],
} as const satisfies Record<string, readonly V2[]>;
