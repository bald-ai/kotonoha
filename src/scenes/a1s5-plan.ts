/** Where everything stands in scene 1-5, and its three hours of the day. One place for both, so that the puzzle, the walk and the pictures agree. */
import { MOODS } from '../core/mood';
import type { V3 } from '../kit/geo';
import { M } from './a1s5-gate';

export const HOME = {
  gate: [0, 0, -8] as V3,
  bar: [0, M.bar, -8 + 1.72] as V3,
  handL: [-13.6, 0, 5] as V3, handR: [13.6, 0, 5] as V3,
  /** The door stone that shouts, the one that listens. */
  mouthStone: [-10.4, 0, 0.5] as V3, earStone: [10.4, 0, 0.5] as V3,
  cat: [4.6, 0, -1.6] as V3,
  hornMouth: [-5, 0, 7.6] as V3, hornEar: [5, 0, 7.6] as V3,
  signpost: [-3, 0, 12.6] as V3,
  /** Flat stone in the road: from here the gate is the sign 門. */
  look: [0, 0, 10.4] as V3,
} as const;
/** Flagstones that tip up when somebody speaks. */
export const SLABS = [{ at: [-3.3, 0, 1.6] as V3, size: 2.3 }, { at: [3.3, 0, 3.2] as V3, size: 2.3 }, { at: [-3.4, 0, 5.4] as V3, size: 2.3 }, { at: [3.3, 0, -1.2] as V3, size: 2.1 }, { at: [-10.3, 0.02, -4.2] as V3, size: 1.3 }] as const;

/** She arrives in the last sun: long shadows run to the rock. */
export const DUSK = { ...MOODS.goldenHour, sunYaw: -34, sunPitch: 24, disc: 1 };
/** The gate is awake: the sun is nearly gone, its windows glow. */
export const LATE = { ...DUSK, night: 0.38, glow: 1, skyLow: '#e79a72', skyHigh: '#4a4a86', fog: '#c9a3a6', light: '#f0c6a6', shade: '#6d6aa8', sunYaw: -44, sunPitch: 19 };
/** Behind the gate it is always night. When it opens, the moon shines through it, towards us. */
export const NIGHT = { ...MOODS.moonNight, disc: 1, sunYaw: 176, sunPitch: 27, light: '#7fa0cf', shade: '#1f2c4a', skyLow: '#37507f', fog: '#3a5078' };
