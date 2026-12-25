/**
 * a1d, "One Line Short", numbers: where everything stands and what the camera shows. Design: docs/EXPANSION.md §3.
 * Metres, +x right, +z towards the viewer.
 *
 * ONE DIAGONAL. Three steps of an old quarry climb from the lower left to the right: yard, workshop, ledge. Behind the ledge a gorge full of mist, behind that
 * one long round hill that fills the upper half of the picture. The hill has always been a dog asleep, its head on the right, its nose on its paws.
 */
import type { Shot } from '../core/camera';
import { MOODS, type MoodSpec } from '../core/mood';
import type { V2, V3 } from '../kit/geo';

/** Heights of the three floors. */
export const Y = { yard: 0, shop: 1.4, ledge: 2.9, water: -0.42 } as const;

/** Middle line of the brook. She has two stones to cross it on, when the sign says so. */
export const BROOK: readonly V2[] = [[-7.4, -3.2], [-7.7, -0.6], [-7.2, 2.0], [-7.9, 4.6], [-7.5, 8.4]];
export const WET = 1.9;
/** The two stepping stones, and where she stands before and after. */
export const HOPS = { a: [-8.15, 2.35] as V2, b: [-6.95, 2.2] as V2, west: [-9.0, 2.5] as V2, east: [-6.0, 2.1] as V2, y: 0.06 } as const;

/** The stairs up to the workshop: three steps, the third one lives in the wall. */
export const STAIRS = { x: -2.9, w: 2.3, z: 0.95, tread: 0.62, rise: 0.35 } as const;
export const stepZ = (i: number): number => STAIRS.z - (i + 0.5) * STAIRS.tread;

export const AT = {
  spawn: [-12.3, 0, 4.4],
  /** Slabs: middle of the foot. */
  one: [-9.9, 0, 0.5], two: [-0.2, 0, 1.2], sun: [0.2, Y.shop, -3.7], big: [6.0, Y.ledge, -8.3], pine: [-12.6, 0, 1.1], ice: [-5.35, Y.shop, -3.1],
  /** The small stone: on his seat at the brook, on the bench at the workshop, at the edge of the ledge. One never sees him go. */
  koishi: [[-10.1, 0.36, 3.7], [-1.75, Y.shop + 0.43, -4.1], [-0.95, Y.ledge, -11.3]] as readonly V3[],
  tree: [-13.6, 0, 0.2],
  shed: [-3.3, Y.shop, -6.1],
  /** From the workshop up to the ledge. */
  steps: [[-0.35, -7.4], [-0.55, -10.3]] as readonly V2[],
  block: [9.9, Y.ledge, -8.4],
  /** Behind the slab, at the edge: from here it can see the hill, and wait for the line. */
  ready: [8.1, Y.ledge, -11.0],
  /** A small stone lamp beside the sign: at night one has to be able to read it. */
  lamp: [4.55, Y.ledge, -7.25],
  torch: [-2.35, Y.ledge, -11.2],
  /** From here she throws. */
  throw: [4.0, Y.ledge, -11.2],
  /** Over the paw and away. */
  paw: [13.0, 2.84, -16.2], exit: [13.3, 3.2, -20.4],
} as const;

/** The sign on the hill: 人, waiting for its line. A square of `size` metres in a plane that stands across the slope; the strokes are laid onto the hill from where one looks. */
export const HILL = { at: [-5.2, 7.0, -33] as V3, size: 17.6, eye: [3.4, 5.0, -1.2] as V3 } as const;

const lens = { yaw: 5, fov: 30 } as const;
export const SHOTS = {
  /** Everything: the yard at the lower left, the ledge on the right, the hill behind. */
  main: { ...lens, look: [0.4, 5.5, -7], pitch: 10, frame: [42, 23.6], parallax: 0.7, tall: { look: [-1, 7, -7], frame: [30, 50] } },
  /** The brook, one slab, somebody with a line on his knees. */
  brook: { ...lens, fov: 26, look: [-8.6, 1.35, 1.6], pitch: 15, frame: [14.2, 8.0], follow: 0.5, dead: [0.25, 0.3], limit: [-10.5, -1, -5, 4], tall: { frame: [9, 15] } },
  /** Both signs of the yard in one picture: the one she comes from and the one that is short. */
  yard: { ...lens, fov: 26, look: [-4.6, 2.1, -0.4], pitch: 14, frame: [16.8, 9.45], follow: 0.7, dead: [0.32, 0.3], limit: [-5.4, -2, 7, 2], tall: { look: [-4.6, 3.2, -0.4], frame: [12.4, 21] } },
  /** The disc, the crow and the block in one picture. */
  shop: { ...lens, fov: 26, look: [3.6, 4.1, -6.0], pitch: 9, frame: [20.6, 11.6], follow: 0.35, dead: [0.3, 0.35], limit: [2.2, -7, 5.4, -5], tall: { frame: [15, 25] } },
  ledge: { ...lens, fov: 27, yaw: 8, look: [7.2, 5.1, -8.6], pitch: 8, frame: [19.4, 10.9], follow: 0.3, dead: [0.34, 0.35], limit: [5.6, -9, 9.5, -7], tall: { frame: [13, 22] } },
  /** The picture for the wall: from behind the small stone, low, and the hill above everything. */
  hill: { eye: [3.4, 5.0, -1.2], look: [-0.4, 8.1, -33], fov: 41, parallax: 0.3, tall: { look: [-2.5, 8.1, -33], fov: 22 } },
  /** The same, a step back and further to the right: the whole dog, and the paw that is a bridge. */
  end: { eye: [3.0, 5.5, -2.3], look: [-1.4, 9.0, -33], fov: 52, parallax: 0.3, tall: { look: [6.4, 9.0, -33], fov: 37 } },
  /** The hill has seen her. */
  nose: { eye: [1.6, 4.0, -6.0], look: [2.9, 7.75, -21], fov: 57, parallax: 0.3, tall: { look: [7.6, 7.75, -21], fov: 29 } },
  /** Over there it goes on: from above along the paw, and the face asleep behind it. */
  paw: { eye: [8.8, 11.4, -0.8], look: [11.0, 2.9, -17], fov: 48, parallax: 0.3, tall: { look: [12.4, 2.9, -17], fov: 28 } },
  /** Down to the river: a lamp. */
  river: { eye: [-44, 8, -34], look: [-92, -13, -96], fov: 32, parallax: 0.2, tall: { fov: 18 } },
  /** She stands on the paw, high above the gorge, and it looks at her with half an eye. */
  lift: { eye: [-1.5, 10.4, -5.5], look: [11.2, 6.8, -20], fov: 50, parallax: 0.3, tall: { fov: 32 } },
  /** From up there: a field by the river, and somebody has brought lamps. */
  answer: { eye: [-44, 8, -34], look: [-97.6, -21.6, -87.2], fov: 22, parallax: 0.2, tall: { fov: 14 } },
  pine: { ...lens, fov: 26, look: [-12.4, 1.9, 0.6], pitch: 10, frame: [9.6, 5.4], parallax: 0.4, tall: { frame: [6, 10] } },
} as const satisfies Record<string, Shot>;

/** Late sun from the left, low. */
export const DAY: Partial<MoodSpec> = { ...MOODS.goldenHour, sunYaw: -62, sunPitch: 24, skyLow: '#ffbd78', skyHigh: '#9fb3cf', fog: '#fbdcb6', light: '#ffe6bd', shade: '#8f93c9', fogNear: 14, fogFar: 95, mist: 0.9, mistTop: 0.2, horizon: 0.62, disc: 0, wind: 0.3, leaves: 0.12 };
/** The sun has gone, the sky turns blue from the top. */
export const DUSK: Partial<MoodSpec> = { ...DAY, night: 0.7, glow: 1, skyLow: '#c98a80', skyHigh: '#1b2d6a', fog: '#6d6d9c', light: '#a79bb8', shade: '#3b4a86', sunYaw: -108, sunPitch: 20, cast: 0.55, wind: 0.16, leaves: 0, ink: '#0d1122', horizon: 0.60 };
/** The fire is all the light there is. */
export const NIGHT: Partial<MoodSpec> = { ...DUSK, night: 1, skyLow: '#87607f', skyHigh: '#0f1c52', fog: '#3f477a', light: '#7a7fb4', shade: '#1f2a5c', cast: 0.3 };
/** Down at the river the air is clear. */
export const CLEAR: Partial<MoodSpec> = { fogNear: 60, fogFar: 330, mist: 0.35 };
