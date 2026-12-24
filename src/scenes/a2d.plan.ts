/**
 * a2d "Nobody Came Looking": where everything is. Metres, x to the right, z towards the viewer, y up. Spec: docs/EXPANSION.md §5.1.
 *
 *              the moon, as big as a house                        z -30
 *            the hill, twenty seats along its back                z -15
 *      ||  ||  ||  thirteen stems with plates  ||  ||             z  -9.4   (twelve of them are not what they say)
 *   umbrella        things with names, a small bridge             z  -5
 *        moss, fireflies, a chest               counting stem     z   0
 *  ====== the curtain of bamboo: it opens like one ======         z   3.6
 *   noodle stall, three frogs, a crab      stone 竹, a ring       z   6
 */
import type { Shot } from '../core/camera';
import type { V2, V3 } from '../kit/geo';

export const SHOTS = {
  /** The clearing: the picture of the whole evening. */
  main: { look: [1.6, 2.9, -4.5], yaw: 0, pitch: 12, fov: 24, frame: [23, 12.94], parallax: 0.5, tall: { look: [1.6, 4.6, -4.5], frame: [18, 27] } },
  /** Outside: a wall of lines, and one warm thing in front of it. */
  front: { look: [-1.7, 3.15, 5.2], yaw: 0, pitch: 7, fov: 26, frame: [19.4, 10.9], parallax: 0.5, tall: { look: [-2.4, 4.8, 5.2], frame: [15.5, 23] } },
  stall: { look: [-7.55, 1.72, 6.4], yaw: 0, pitch: 7.5, fov: 24, frame: [9.9, 5.57], parallax: 0.4, tall: { look: [-7.6, 2.6, 6.4], frame: [8.6, 12.4] } },
  /** He closes the wood behind him. */
  gap: { look: [2.4, 2.3, 4.2], yaw: 0, pitch: 6, fov: 24, frame: [12.6, 7.1], parallax: 0.4 },
  /** Her forehead on the stem, and what he has written. */
  note: { look: [6.5, 1.75, 0.6], yaw: 0, pitch: 9, fov: 24, frame: [10.2, 5.74], parallax: 0.4, tall: { look: [6.5, 2.4, 0.6], frame: [8.6, 12.4] } },
  umbrella: { look: [-3.3, 2.15, -4.6], yaw: 0, pitch: 8, fov: 24, frame: [11.6, 6.5], parallax: 0.4 },
  bridge: { look: [2.7, 1.55, -4.6], yaw: 0, pitch: 11, fov: 24, frame: [14.8, 8.33], parallax: 0.4, tall: { look: [2.7, 2.6, -4.6], frame: [13.4, 18] } },
  stems: { look: [1.6, 2.35, -8.6], yaw: 0, pitch: 7, fov: 24, frame: [17.6, 9.9], parallax: 0.4, tall: { look: [1.6, 3.4, -8.6], frame: [16.6, 23] } },
  chest: { look: [-2.2, 1.35, 0.1], yaw: 0, pitch: 11, fov: 24, frame: [8.8, 4.95], parallax: 0.4, tall: { look: [-2.3, 1.9, 0.1], frame: [7.4, 10.4] } },
  /** Two of her, side by side, and the fox between them. */
  twins: { look: [3.35, 1.02, -1.2], yaw: 0, pitch: 8, fov: 24, frame: [6.6, 3.72], parallax: 0.3, tall: { look: [3.35, 1.4, -1.2], frame: [4.6, 6.6] } },
  /** For the game that never ends: the clearing, the hill and the moon in one. */
  play: { look: [1.6, 3.9, -4.5], yaw: 0, pitch: 10, fov: 24, frame: [24.4, 13.7], parallax: 0.5, tall: { look: [1.6, 5.4, -4.5], frame: [18.6, 28] } },
  /** The picture for the wall. */
  moon: { look: [1.6, 5.2, -13], yaw: 0, pitch: 2, fov: 26, frame: [21.6, 12.15], parallax: 0.5, tall: { look: [1.6, 6.4, -13], frame: [18, 27] } },
} satisfies Record<string, Shot> & { main: Shot };
export type ShotName = keyof typeof SHOTS;

/** The hill: middle, half axes, height. */
export const HILL = { x: 1.6, z: -15.2, rx: 12.5, rz: 4.8, h: 2.3 } as const;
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
  her: [-3.4, 0, 7.75] as V3,
  stone: [5.15, 0, 5.0] as V3, /** where it has hopped to when the wood is open */ stoneOff: [11.9, 0, 4.3] as V3, leaf: [4.1, 0.02, 6.7] as V3, ring: [GAP_X, 1.72, 4.05] as V3, ringStand: [GAP_X, 5.5] as V2,
  /** the old stem with the worn place */ count: [9.25, 0, 0.7] as V3, countHer: [8.95, 0, 1.28] as V3,
  /** the rack with the first note */ note: [5.75, 0, 0.1] as V3, noteHer: [5.6, 1.35] as V2,
  umbrella: [-4.5, 0, -5.0] as V3, umbrellaHer: [-2.6, -3.0] as V2, note2: [-4.3, 0, -2.75] as V3,
  runnel: [[12.5, -9.2], [8.4, -6.6], [4.6, -5.1], [2.0, -3.9], [0.7, -2.4], [0.25, 0.6], [0.45, 3.4], [0.95, 6.2], [0.35, 8.6], [0.9, 12.5]] as readonly V2[],
  bridge: [2.65, 0, -4.55] as V3,
  moss: [-2.7, 0, -0.5] as V3, chest: [-2.7, 0, -0.55] as V3, chestHer: [-0.95, 0.95] as V2, chestHim: [-4.5, 0, 0.15] as V3,
  /** where she stands, and where she stands as well */ twinA: [2.7, 0, -1.2] as V3, twinB: [4.0, 0, -1.2] as V3,
  /** where the path goes on */ exit: [11.4, 0, 3.0] as V3,
  /** on the hill: he sits in the middle of them */ top: [1.6, HILL.h, -15.2] as V3,
  /** where she looks at it all */ audience: [3.0, 0, -10.3] as V3,
} as const;

/** Things with names round the bridge: id, what the plates say, x, z. */
export const THINGS = [
  { id: 'stone1', text: 'いし', x: -0.55, z: -5.3 },
  { id: 'tortoise', text: 'かめ', x: 1.65, z: -2.2 },
  { id: 'false', text: 'いたし', x: 3.75, z: -2.35 },
  { id: 'jar', text: 'つぼ', x: 5.85, z: -3.35 },
  { id: 'lantern', text: 'とうろう', x: 7.7, z: -5.6 },
  { id: 'stone2', text: 'いし', x: 5.0, z: -7.1 },
] as const;
export type ThingId = (typeof THINGS)[number]['id'];

/** The thirteen near stems. One was not there a minute ago. */
export const STEMS: readonly V2[] = [[-7.4, -9.1], [-5.9, -9.7], [-4.45, -9.2], [-2.95, -9.8], [-1.5, -9.3], [0.0, -9.75], [1.5, -9.2], [3.0, -9.7], [4.5, -9.25], [6.0, -9.75], [7.45, -9.2], [8.95, -9.7], [10.4, -9.3]];
/** Which of them is he. In the middle third of the picture. */
export const HIS_STEM = 7;
/** A bamboo child between them, and an owl that really is an owl. */
export const SHOOT: V3 = [0.75, 0, -8.5], OWL: V3 = [9.9, 0, -8.6];

/** Seats on the hill, from left to right, one behind and one before: he has the middle one, right under the moon. */
export const SEATS: readonly V3[] = Array.from({ length: 21 }, (_, i): V3 => { const a = i - 10, front = i % 2 === 0; return [HILL.x + a * 0.90, 0, HILL.z + (i === 10 ? 2.5 : front ? 1.75 : -0.35)]; });
/** How large friend i is: nearly twice as large as he. */
export const sizeOf = (i: number): number => 1.42 + 0.11 * ((i * 7) % 4);

/** Where feet may go. */
export const WALK = {
  front: [[-11.4, 7.6], [-3.9, 7.6], [-3.6, 5.2], [6.6, 5.2], [6.6, 8.7], [-11.4, 8.7]] as V2[],
  gap: [[GAP_X - 1.1, 5.6], [GAP_X + 1.1, 5.6], [GAP_X + 1.1, 1.0], [GAP_X - 1.1, 1.0]] as V2[],
  glade: [[-7.2, -7.6], [9.8, -7.6], [11.0, -3.0], [10.6, 2.0], [-5.6, 2.0], [-7.6, -1.6]] as V2[],
  /** open when the stems have gone */ back: [[-6.0, -7.4], [9.6, -7.4], [8.2, -10.4], [-4.6, -10.4]] as V2[],
  exit: [[9.6, 1.9], [10.6, 0.4], [13.0, 2.6], [12.6, 4.4], [10.4, 3.4]] as V2[],
} as const;

/** Height of the ground. */
export function land(x: number, z: number): number {
  const dx = (x - HILL.x) / HILL.rx, dz = (z - HILL.z) / HILL.rz, q = dx * dx + dz * dz;
  let y = q < 1 ? HILL.h * (1 - q) * (1 - q) * (1 + 1.1 * q) : 0;
  const mx = (x - AT.moss[0]) / 2.2, mz = (z - AT.moss[2]) / 1.5, m = mx * mx + mz * mz; if (m < 1) y += 0.16 * (1 - m) * (1 - m);
  return y + 0.03 * Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.8 - x * 0.3);
}
