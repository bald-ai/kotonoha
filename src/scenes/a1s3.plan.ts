/**
 * I-3, numbers. Where everything stands and what the camera shows.
 * From docs/acts/act1.md §4 and layout.json, pulled together so that she is bigger in the picture; every "must hold" line stays true.
 * Metres, +x right, +z towards the viewer.
 */
import type { V2, V3 } from '../kit/geo';
import type { Shot } from '../core/camera';

/** Storeys: clearing, terrace, the shoulder with the tunnel, the ledge behind the hill, the top of the cliff (and later of the forest). */
export const Y = { low: 0, terrace: 2.4, shoulder: 4.2, ledge: 4.7, top: 8.4 } as const;

export const AT = {
  tunnel: [-10.1, 0, 1.75], spawn: [-9.3, 0, 3.4], bench: [-5.9, 0, 5.6],
  guard: [0, 0, 3.0], ringG: [3.9, 0, 3.0],
  hayashi: [-2.75, Y.terrace, -1.0], lift: [0, Y.terrace, -2.1], hill: [0, Y.terrace, -6.6],
  r1: [-5.9, Y.terrace, -4.2], r2: [5.9, Y.terrace, -4.2], r3: [0, Y.ledge, -11.3],
  mori: [3.7, Y.top, -13.9], echo: [7.6, Y.top, -16.2], exit: [5.2, Y.top, -20.0],
  secret: [7.9, 0, 7.75], cedar: [11.6, Y.terrace, -4.6],
} as const satisfies Record<string, V3>;

const lens = { fov: 26, yaw: 0 } as const;
export const SHOTS = {
  /** The whole place. It opens here, and the three trees are read from here. */
  main: { ...lens, look: [0.2, 4.7, -3.3], pitch: 15, frame: [32, 18], parallax: 0.7 },
  /** The two lanterns on the cliff, the three rings and she: all of it stays in the picture while the ribbon talks about them (a player read "the two lanterns on the cliff" and saw neither). */
  trees: { ...lens, look: [0.4, 5.1, -3.3], pitch: 15, frame: [32, 18], parallax: 0.7, near: false },
  /** Walking in the clearing. */
  walk: { ...lens, look: [-1.6, 2.5, 2.4], pitch: 15, frame: [19.2, 10.8], follow: 0.8, dead: [0.2, 0.25], limit: [-6.4, 1.6, 3.6, 5] },
  /** High enough that his head stays in front of the pale wall and the looking stone does not sit on it like a hat. */
  guard: { ...lens, look: [2.1, 2.7, 3], pitch: 17, frame: [15.2, 8.55], parallax: 0.6 },
  /** The terrace. It slides along when she walks to one of its ends, or she would stand outside the picture. (She is 2.4 m up; the camera adds 0.8 of that by itself.) */
  hill: { ...lens, look: [0, 3.18, -5.4], pitch: 15, frame: [20.4, 11.5], follow: 1, dead: [0.5, 9], limit: [-3, -5.4, 3.4, -5.4], parallax: 0.7 },
  canopy: { fov: 24, yaw: 16, look: [0.4, 11.0, -6], pitch: 5.5, frame: [25, 14.1] },
  /** The ride up: close to her, trunks rushing down past the lens. The camera rises 0.8 of her height, so this one looks low on paper. */
  ride: { fov: 30, yaw: 9, look: [0.2, 2.2, -2.4], pitch: 7, frame: [14, 7.9], follow: 1, dead: [1, 1] },
  /** In front of the old milestone. */
  echo: { fov: 22, yaw: -4, look: [7.72, 9.36, -16.1], pitch: 5, frame: [5.5, 3.1] }, // (low enough that the wooden disc at its foot stays above the row of leaves: Filip clicked it, and his water leaf came up over it)
  /** After the wood has come: down among the trunks again. */
  deep: { fov: 40, yaw: 0, look: [0, 3.9, -2.2], pitch: 9, frame: [21, 11.8], parallax: 0.7 },
  /** On the cliff. (She is 8.4 m up; the camera adds 0.8 x follow of that by itself.) */
  top: { fov: 24, yaw: 4, look: [5.0, 6.4, -15.4], pitch: 11, frame: [18, 10.1], follow: 0.55, limit: [1.5, -18, 4.9, -8] },      // further to the right the trunk of the great cedar would stand before the lens
} as const satisfies Record<string, Shot>;

/** Outlines of the ground masses. */
export const LAND = {
  low: [[-24, 24], [24, 24], [24, -2], [-24, -2]],
  terrace: [[-9.4, 0.9], [-6.8, -0.1], [-4.2, 0.25], [-1.9, -0.1], [1.9, -0.05], [4.6, 0.35], [7.4, -0.1], [10.6, 0.7], [14.2, 1.9], [20, 2.6], [22, -6], [18, -12.6], [6, -13.4], [-8, -12.4], [-16, -10]],
  shoulder: [[-22, 5.4], [-15.2, 4.9], [-12.6, 3.3], [-11.0, 2.0], [-8.9, 0.7], [-8.3, -1.6], [-9.2, -4.4], [-12, -8.4], [-22, -10]],
  ledge: [[-4.2, -9.1], [-1.4, -8.6], [1.6, -8.9], [4.4, -9.3], [4.8, -12.6], [0, -14], [-4.6, -13]],
  cliff: [[2.6, -13.3], [5.2, -12.4], [8.4, -12.7], [11.6, -11.6], [16.4, -12.2], [22, -10.6], [24, -24], [3.4, -25], [2.0, -18]],
} as const satisfies Record<string, readonly V2[]>;
/** Where feet may go. Only what the camera likes to show: small floors are found faster, too. */
export const FEET = {
  low: [[-10.0, 3.0], [-8.4, 2.4], [-6.9, 1.0], [-4.2, 1.2], [-1.9, 0.9], [1.9, 0.9], [4.6, 1.3], [7.4, 0.9], [10.4, 1.7], [11.6, 3.2], [11.0, 5.6], [10.3, 7.6], [9.4, 9.0], [-6.2, 9.0], [-9.6, 8.0], [-10.4, 5.4]],
  upper: [[-8.6, 0.2], [-6.8, -0.5], [-4.2, -0.2], [-1.9, -0.5], [1.9, -0.4], [4.6, -0.1], [7.4, -0.5], [10.2, 0.2], [10.2, -5.6], [8.2, -8.4], [3.4, -8.2], [-3.4, -8.2], [-7.8, -7.8]],
  top: [[2.9, -13.7], [5.2, -12.9], [8.4, -13.2], [11.2, -12.4], [11.6, -17.5], [9.2, -22.4], [4.0, -22.6], [2.7, -18]],
} as const satisfies Record<string, readonly V2[]>;
/** Outlines for the feet (the kit makes its own for low, terrace and cliff). */
export const STAIRS = { from: [0, 2.7], to: [0, -0.6], w: 2.7 } as const;
