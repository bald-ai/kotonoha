/**
 * a2d "Nobody Came Looking": where everything is. Metres, x to the right, z towards the viewer, y up. Spec: docs/EXPANSION.md §5.1.
 *
 *              the moon, as big as a house                        z -30
 *            the hill, twenty seats along its back                z -15
 *      ||  ||  ||  thirteen stems with plates  ||  ||             z  -9.4   (twelve of them are not what they say)
 *   umbrella     a long low bridge, three on it, three beside it   z  -4
 *        moss, fireflies, a chest               counting stem     z   0
 *  ====== the curtain of bamboo: it opens like one ======         z   3.6
 *   noodle stall, three frogs, a crab      stone 竹, a ring       z   6
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

export const SHOTS = {
  /** The clearing: the picture of the whole evening. */
  main: { look: [1.6, 2.9, -4.5], yaw: 0, pitch: 12, fov: 24, frame: [23, 12.94], parallax: 0.5, tall: { look: [1.6, 8.4, -4.5], frame: [18, 27] } },
  /** Outside: a wall of lines, and one warm thing in front of it. */
  front: { look: [-1.7, 3.15, 5.2], yaw: 0, pitch: 7, fov: 26, frame: [19.4, 10.9], parallax: 0.5, tall: { look: [-1.9, 4.8, 5.2], frame: [17.6, 23] } },
  /** The first picture: a shut umbrella, a note of three plates beside it, she before them. On the left the noodle stall, for later. */
  hello: { look: [-2.05, 2.05, 6.0], yaw: 0, pitch: 6, fov: 24, frame: [12.4, 6.98], parallax: 0.35, near: false, tall: { look: [-0.7, 3.0, 6.0], frame: [7.4, 11.4] } },
  /** He is in there: the ring between the stems, the leaf in the grass, the old stone. */
  ring: { look: [2.2, 2.25, 5.0], yaw: 0, pitch: 6, fov: 24, frame: [12.8, 7.2], parallax: 0.4, tall: { look: [2.6, 3.4, 5.0], frame: [8.4, 13] } },
  /** His note, and the bridge it speaks of, side by side. */
  hunt: { look: [1.35, 1.95, -3.6], yaw: 0, pitch: 8.5, fov: 24, frame: [15.2, 8.55], parallax: 0.4, near: false, tall: { look: [0.6, 3.0, -3.6], frame: [9.6, 14.6] } },
  /** Her forehead on the stem, and what he has written. */
  note: { look: [6.5, 1.75, 0.6], yaw: 0, pitch: 9, fov: 24, frame: [10.2, 5.74], parallax: 0.4, tall: { look: [6.5, 2.4, 0.6], frame: [8.6, 12.4] } },
  stems: { look: [2.95, 1.35, -8.2], yaw: 0, pitch: 7, fov: 24, frame: [13.8, 7.76], parallax: 0.4, near: false, tall: { look: [2.95, 2.6, -8.2], frame: [11.4, 16.4] } },
  chest: { look: [-2.2, 1.35, 0.1], yaw: 0, pitch: 11, fov: 24, frame: [8.8, 4.95], parallax: 0.4, tall: { look: [-2.3, 1.9, 0.1], frame: [7.4, 10.4] } },
  /** What they write: nearer than `moon`, so that a sign is half as high as the picture; she stands below it. */
  write: { look: [1.9, 4.2, -13], yaw: 0, pitch: 2, fov: 26, frame: [17.4, 9.79], parallax: 0.4, near: false, tall: { look: [1.9, 9.4, -13], frame: [15, 24] } },
  /** He is on the bridge, and he has been found. */
  caught: { look: [3.0, 1.35, -3.6], yaw: 0, pitch: 8, fov: 24, frame: [7.6, 4.28], parallax: 0.3, tall: { look: [2.9, 1.8, -3.6], frame: [5.6, 8] } },
  /** Two of her, side by side, and the fox between them. */
  twins: { look: [3.75, 1.02, -1.2], yaw: 0, pitch: 8, fov: 24, frame: [6.6, 3.72], parallax: 0.3, tall: { look: [3.75, 1.4, -1.2], frame: [4.6, 6.6] } },
  /** For the game that never ends: the clearing, the hill and the moon in one. */
  play: { look: [1.6, 3.9, -4.5], yaw: 0, pitch: 10, fov: 24, frame: [24.4, 13.7], parallax: 0.5, near: false, tall: { look: [2.6, 9.0, -4.5], frame: [18.6, 28] } },
  /** The picture for the wall. */
  moon: { look: [1.6, 5.2, -13], yaw: 0, pitch: 2, fov: 26, frame: [21.6, 12.15], parallax: 0.5, near: false, tall: { look: [1.6, 10.6, -13], frame: [17.6, 27] } },
} satisfies Record<string, Shot> & { main: Shot };
export type ShotName = keyof typeof SHOTS;

/** The hill: middle, half axes, height. */
export const HILL = { x: 1.6, z: -15.2, rx: 12.5, rz: 5.5, h: 2.3 } as const; // (steeper than this, and the steepest spot gets a shade of its own)
export const MOON = { x: 2.1, z: -31, r: 5.7, up: 5.3, down: -8.5 } as const;
/** Middle of the opening in the curtain. */
export const GAP_X = 2.9;
export const CURTAIN_Z = 3.6;

export const AT = {
  stall: [-7.9, 0, 5.0] as V3, bench: [-7.9, 0, 6.95] as V3,
  /** か え る behind the bench, facing us: x of each */
  seats: [-9.55, -7.9, -6.25] as const, seatZ: 6.32, bowlY: 0.80, bowlZ: 6.95,
  /** the order boards under the edge of the roof */ boardY: 2.36, boardZ: 6.56,
  crab: [-7.9, 1.34, 5.0] as V3, pot: [-5.22, 1.0, 5.35] as V3, eggs: [-10.62, 0.80, 6.95] as V3, leeks: [-11.42, 0.0, 7.0] as V3, lantern: [-4.95, 2.42, 6.35] as V3,
  /** her own bowl, at the end of the bench */ mine: [-4.5, 0.80, 6.95] as V3,
  her: [-3.55, 0, 7.55] as V3,
  /** the umbrella before the wood, and the first note beside it */ kasa: [1.25, 0, 5.9] as V3, kasaNote: [-1.3, 1.34, 6.5] as V3,
  stone: [5.15, 0, 5.0] as V3, /** where it has hopped to when the wood is open */ stoneOff: [11.9, 0, 4.3] as V3, leaf: [4.1, 0.02, 6.7] as V3, ring: [GAP_X, 1.72, 4.05] as V3, ringStand: [GAP_X, 5.5] as V2,
  /** the old stem with the worn place */ count: [9.25, 0, 0.7] as V3, countHer: [8.95, 0, 1.28] as V3,
  /** the rack with the first note */ note: [5.75, 0, 0.1] as V3, noteHer: [5.6, 1.35] as V2,
  umbrella: [-6.9, 0, -4.6] as V3, umbrellaHer: [-5.2, -2.9] as V2, note2: [-2.3, 0, -2.6] as V3,
  runnel: [[13.5, -9.0], [8.6, -7.9], [5.4, -6.9], [3.4, -5.6], [2.7, -4.1], [2.5, -2.8], [2.0, -1.3], [0.95, 0.4], [0.45, 3.0], [0.95, 6.2], [0.35, 8.6], [0.9, 12.5], [1.6, 17], [0.6, 24], [2.0, 33], [0.4, 46]] as readonly V2[],
  /** a long low bridge, straight across the picture: whoever stands on it stands in a row */ bridge: [2.65, 0, -4.1] as V3,
  moss: [-2.7, 0, -0.5] as V3, chest: [-2.7, 0, -0.55] as V3, chestHer: [-0.95, 0.95] as V2, chestHim: [-4.5, 0, 0.15] as V3,
  /** where she stands, and where she stands as well */ twinA: [3.1, 0, -1.2] as V3, twinB: [4.4, 0, -1.2] as V3,
  /** where the path goes on: what one clicks has to lie in the pictures `main` and `play` (their right edge is at x = 10.9 here) */ exit: [10.0, 0.9, 2.9] as V3, exitHer: [10.5, 2.9] as V2,
  /** the way she came: an arrow on a post beside the stall */ back: [-2.36, 0, 6.35] as V3, backHer: [-2.3, 7.1] as V2,
  /** on the hill: he sits in the middle of them */ top: [1.6, HILL.h, -15.2] as V3,
  /** where she looks at it all */ audience: [3.0, 0, -10.9] as V3,
  /** the ring in the grass beside her: whatever she holds up to them, they write */ held: [1.7, 0.78, -10.5] as V3, heldHer: [2.9, -10.7] as V2,
} as const;

/** The bridge: half its length, half its width, and how high its planks are at x. */
export const BRIDGE = { half: 3.1, wide: 0.68 } as const;
export const deck = (x: number): number => 0.12 + 0.44 * Math.cos(Math.max(-1, Math.min(1, (x - AT.bridge[0]) / BRIDGE.half)) * Math.PI / 2);
/** Things with names. Three stand on the bridge, and that is where he says he is; three stand in the grass around it. id, what the plates say, x, z. */
export const THINGS = [
  { id: 'jar', text: 'つぼ', x: 0.78, z: -4.1, on: true },
  { id: 'false', text: 'いたし', x: 2.65, z: -4.1, on: true },
  { id: 'tortoise', text: 'かめ', x: 4.5, z: -4.1, on: true },
  { id: 'stone1', text: 'いし', x: 6.75, z: -2.1, on: false },
  { id: 'lantern', text: 'とうろう', x: 8.55, z: -5.3, on: false },
  { id: 'stone2', text: 'いし', x: -4.95, z: -5.9, on: false }, // (not behind his note)
] as const;
export type ThingId = (typeof THINGS)[number]['id'];

/** The thirteen near stems. One was not there a minute ago. The eight in the middle carry their names, so that one picture holds them and one look is enough. */
export const STEMS: readonly V2[] = [[-7.3, -9.9], [-4.4, -9.2], [-3.06, -9.7], [-1.72, -9.25], [-0.38, -9.75], [0.96, -9.3], [2.3, -9.7], [3.64, -9.2], [4.98, -9.7], [6.32, -9.25], [7.66, -9.75], [9.0, -9.3], [11.4, -9.8]];
export const named = (i: number): boolean => i >= 3 && i <= 10;
/** Which of them is he. In the middle third of the picture. */
export const HIS_STEM = 7;
/** A bamboo child between them, and an owl that really is an owl. */
export const SHOOT: V3 = [-0.66, 0, -8.4], OWL: V3 = [10.0, 0, -8.5];

/** Seats on the hill, from left to right, one behind and one before: he has the middle one, right under the moon. */
export const SEATS: readonly V3[] = Array.from({ length: 21 }, (_, i): V3 => { const a = i - 10, front = i % 2 === 0; return [HILL.x + a * 0.90, 0, HILL.z + (i === 10 ? 2.5 : front ? 1.75 : -0.35)]; });
/** How large friend i is: nearly twice as large as he. */
export const sizeOf = (i: number): number => 1.42 + 0.11 * ((i * 7) % 4);

/** Where feet may go. */
export const WALK = {
  /** two floors that overlap: round the corner of the bench she used to stop */ front: [[-9.8, 7.6], [6.0, 7.6], [6.0, 8.7], [-9.6, 8.7]] as V2[], yard: [[-3.75, 5.2], [6.0, 5.2], [6.0, 8.6], [-3.75, 8.6]] as V2[],
  gap: [[GAP_X - 1.1, 5.6], [GAP_X + 1.1, 5.6], [GAP_X + 1.1, 1.0], [GAP_X - 1.1, 1.0]] as V2[],
  /** not behind the stems on the right: nobody would see her there */ glade: [[-7.2, -7.6], [9.7, -7.6], [10.2, -3.0], [10.3, 2.0], [-5.6, 2.0], [-7.6, -1.6]] as V2[],
  /** open when the stems have gone */ back: [[-6.0, -7.4], [9.6, -7.4], [8.2, -12.2], [-4.6, -12.2]] as V2[],
  exit: [[9.2, 1.9], [10.5, 0.6], [10.75, 1.9], [10.75, 3.5], [9.6, 3.3]] as V2[],
} as const;

/** The right border of the picture `play`, from the ground up: whoever clicks there means the way on, not the bamboo. x, y, z, size. */
export const EDGE: readonly (readonly [number, number, number, number])[] = [[10.9, 0.4, 3.5, 0.95], [11.45, 0.8, 1.4, 1.05], [12.4, 1.0, -1.2, 1.25], [13.5, 1.2, -4.2, 1.4], [11.3, 2.7, 1.9, 1.2], [11.7, 4.9, 1.0, 1.45], [12.1, 7.6, 0, 1.7]];
/** Height of the ground. */
export function land(x: number, z: number): number {
  const dx = (x - HILL.x) / HILL.rx, dz = (z - HILL.z) / HILL.rz, q = dx * dx + dz * dz;
  let y = q < 1 ? HILL.h * (1 - q) * (1 - q) * (1 + 1.1 * q) : 0;
  const mx = (x - AT.moss[0]) / 2.2, mz = (z - AT.moss[2]) / 1.5, m = mx * mx + mz * mz; if (m < 1) y += 0.16 * (1 - m) * (1 - m);
  return y + 0.03 * Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.8 - x * 0.3);
}
