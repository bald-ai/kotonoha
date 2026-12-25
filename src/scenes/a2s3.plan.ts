/**
 * II-3 "The Cat Loves the Fish": where everything is. Metres, x to the right, z towards the viewer, y up. The middle of the stage is the origin.
 * Spec: docs/acts/act2.md §4. The theatre stands on posts at the edge of the river; the audience sits in the water, as river people do.
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

/** Height of the river. The deck where she walks is at 0. */
export const WATER = -0.62;

/** Inside of the stage: the opening the puppets play in. */
export const OPEN = { x0: -4.7, x1: 4.7, y0: 1.72, y1: 5.95, z: 0, back: -3.1 } as const;

export const DECK: readonly V2[] = [[-10.4, -2.6], [10.6, -2.6], [10.6, 4.1], [-10.4, 4.1]];

export const AT = {
  spawn: [-13.6, 0.1, 3.4], /** beside the stage, and inside the picture of the rail (its right edge is at 8.1 down there) */ her: [7.85, 0, 2.5], /** in front of the drawers, lower than the lowest of them */ fox: [4.75, 0, 3.8], kachi: [-7.4, 0, 1.6], hand: [-5.75, 0, 1.75],
  cord: [6.45, 2.5, 0.75], rail: [0, 0.62, 1.05], stand: [7.0, 2.6, 0.55],
  /** か え る: they sit in the wrong order, え る か */
  frogs: [[2.05, -0.60, 5.75], [-1.75, -0.60, 5.75], [0.15, -0.60, 5.75]],
  /** where the frogs sit when they look at her: on the edge of the boards */
  edge: [[3.05, 0, 3.55], [-0.95, 0, 3.55], [0.65, 0, 3.5]],
  /** where the moon hangs, far behind everything */
  moon: [27.4, 13.6, -70],
  /** where she steps onto the road of the moon, and where it leads */
  road: [11.6, WATER, -4.8], away: [17.2, WATER, -27],
  /** the one lantern that stays */
  lamp: [-8.7, 1.02, 1.0], /** the small lantern on the last post: hers */ corner: [9.78, 1.30, 3.78], bench: [0.15, WATER, 5.75],
} as const satisfies Record<string, V3 | readonly V3[]>;

export const SHOTS = {
  main: { look: [0.9, 4.15, 0], yaw: 3, pitch: 4.6, fov: 28, frame: [30, 16.9], parallax: 0.8 },
  rail: { look: [0.2, 3.95, 0], yaw: 0, pitch: 1.8, fov: 22, frame: [17.6, 9.9], parallax: 0.5, near: false },
  /** the free show: rail, door, and the beginning of the road on the water */
  free: { look: [2.0, 4.15, 0], yaw: 0, pitch: 2.7, fov: 23, frame: [21.4, 12], parallax: 0.5 },
  play: { look: [0, 3.52, -0.6], yaw: 0, pitch: 2.4, fov: 22, frame: [13.6, 7.66], parallax: 0.5, near: false },
  sky: { look: [9.5, 11.5, -20], yaw: -5, pitch: -1.5, fov: 30, frame: [31, 17.4], parallax: 0.6 },
  /** the dark minute: closer and closer while they leave */
  quiet: { look: [-0.2, 3.0, 1], yaw: 1.5, pitch: 5.6, fov: 26, frame: [22, 12.4], parallax: 0.6 },
  /** K5: the rail with its three empty hooks, and three bellies in front of it */
  home: { look: [-0.2, 2.42, 2.6], yaw: 0, pitch: 5, fov: 24, frame: [15.8, 8.9], parallax: 0.6 },
  /** her, when the puppet has bowed */
  her: { look: [8.75, 0.92, 2.3], yaw: 6, pitch: 5, fov: 22, frame: [4.9, 2.76], parallax: 0.5 },
  /** the end of the evening: two on the bank */
  bank: { look: [-8.2, 2.6, 2.2], yaw: 6, pitch: 5, fov: 24, frame: [15, 8.4], parallax: 0.6 },
  faces: { look: [0.2, 0.25, 5.8], yaw: 180, pitch: 9, fov: 24, frame: [10.6, 6], parallax: 0.6 },
} as const satisfies Record<string, Shot>;
