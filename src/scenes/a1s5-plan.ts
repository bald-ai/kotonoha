/** Where everything stands in scene 1-5, and its three hours of the day. One place for both, so that the puzzle, the walk and the pictures agree. */
import { MOODS } from '../core/mood';
import { clamp, lerp, type V3 } from '../kit/geo';
import { M, type Gate } from './a1s5-gate';

export const HOME = {
  gate: [0, 0, -8] as V3,
  bar: [0, M.bar, -8 + 1.72] as V3,
  handL: [-13.6, 0, 5] as V3, handR: [13.6, 0, 5] as V3,
  /** The door stone that shouts, the one that listens. */
  mouthStone: [-10.4, 0, 0.5] as V3, earStone: [10.4, 0, 0.5] as V3,
  cat: [4.6, 0, -1.6] as V3,
  signpost: [-3, 0, 11.6] as V3, toy: [5.0, 0, 12.8] as V3,
  /** Flat stone in the road: from here the gate is the sign 門. */
  look: [0, 0, 10.4] as V3,
} as const;
/** Where they stand when the gate has turned: out of the way of its doors, nobody in front of anybody. */
export const AFTER = { handL: [-15.6, 0, 3.4] as V3, handR: [15.6, 0, 3.4] as V3, mouthStone: [-11.4, 0, -0.2] as V3, earStone: [11.4, 0, -0.2] as V3 } as const;
/** Flagstones that tip up when somebody speaks. */
export const SLABS = [{ at: [-3.3, 0, 1.6] as V3, size: 2.3 }, { at: [3.3, 0, 3.2] as V3, size: 2.3 }, { at: [-6.7, 0, 1.0] as V3, size: 2.1 }, { at: [3.3, 0, -1.2] as V3, size: 2.1 }, { at: [-9.0, 0.02, -2.6] as V3, size: 1.3 }] as const;

/** The moon. It rises beside the roof while she is busy; when the gate has turned it stands behind it, exactly in the open door as seen from the stone in the road, and nowhere else. */
export const MOON = { rise: [36, 28.2, -60] as V3, door: [0, 26, -60] as V3, r: 5 };

/** She arrives in the last sun: long shadows run to the rock. */
export const DUSK = { ...MOODS.goldenHour, sunYaw: -34, sunPitch: 24, disc: 2 };
/** The gate is awake: the sun is nearly gone, its windows glow. */
export const LATE = { ...DUSK, night: 0.38, glow: 1, skyLow: '#e8a07c', skyHigh: '#46498a', fog: '#c6a6ae', light: '#efcfb8', shade: '#6468ab', sunYaw: -31, sunPitch: 21 };
/** Behind the gate it is always night. When it opens, the moon shines through it, towards us. */
export const NIGHT = { ...MOODS.moonNight, disc: 2, sunYaw: 176, sunPitch: 27, light: '#93b3df', shade: '#1b2744', skyLow: '#37507f', fog: '#33486f', fogFar: 150 };
/** And when it stands open for good: the moon is over the valley, and nothing in front of the gate is black any more. Its two windows are lit (LAMPS in a1s5-flow.ts). */
export const OPEN = { ...NIGHT, light: '#a9c6f2', shade: '#31477c', skyLow: '#4f74b4', fog: '#46639a', stars: 1.2 };

/** Where it sits down. */
export const END: readonly [number, number] = [-0.09, -2.88];
interface Step { t0: number; t1: number; a: number; b: number; left: boolean; foot: readonly [number, number]; lift: number }
/** Six steps on alternating feet. The angles were searched so that the standing foot never slides and the gate ends in front of its hole. */
export const STEPS: readonly Step[] = (() => {
  const angle = [0, 0.4, -0.4, -1, -1.9, -2.6, -Math.PI], at = [[0.12, 0.8], [1.05, 2.0], [2.5, 3.6], [3.85, 4.8], [5.05, 6.0], [6.3, 7.2]], out: Step[] = []; let x: number = HOME.gate[0], z: number = HOME.gate[2];
  for (let i = 0; i < 6; i++) {
    const left = i % 2 === 1, a = angle[i], b = angle[i + 1], P = left ? -M.post : M.post, foot: [number, number] = [x + P * Math.cos(a), z - P * Math.sin(a)];
    out.push({ t0: at[i][0], t1: at[i][1], a, b, left, foot, lift: 0.115 - i * 0.012 }); x = foot[0] - P * Math.cos(b); z = foot[1] + P * Math.sin(b);
  }
  return out;
})();

const now = { step: 0, down: false, x: 0, z: 0 };
/** The gate, t seconds into its walk (beats: audio cue 'steps'). It turns around the foot that stands, which never slides. Says which step it is, whether the other foot is down, and where. */
export function walk(t: number, gate: Pick<Gate, 'pos' | 'yaw' | 'roll'>): typeof now {
  let i = 0; while (i < STEPS.length - 1 && t > STEPS[i].t1 + 0.02) i++;
  const s = STEPS[i], u = clamp((t - s.t0) / (s.t1 - s.t0), 0, 1), th = lerp(s.a, s.b, u * u * (3 - 2 * u)), P = s.left ? -M.post : M.post, c = Math.cos(th), n = Math.sin(th);
  gate.yaw = th; gate.pos.set(s.foot[0] - P * c, 0, s.foot[1] + P * n); gate.roll = u >= 1 ? 0 : (s.left ? 1 : -1) * Math.sin(u * Math.PI) * s.lift;
  now.step = i; now.down = u >= 1; now.x = gate.pos.x - P * c; now.z = gate.pos.z + P * n;
  return now;
}
