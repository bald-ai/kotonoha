/** What every joke needs: the face that comes and goes, and the few expressions that come back all the time. */
import type { Act } from '../act';
import { gone, hold, pop } from '../curves';

/** Eyes open on it right away, and close again just before the end. */
export const here = (a: Act, t: number, end = 1.93): void => { a.face.on = pop(t, 0.06) * gone(t, end, 0.07); };
/** > < between b and c. */
export const ouch = (a: Act, t: number, b: number, c: number): void => { if (t > b && t < c) { a.face.eyes(0); a.face.tight = true; a.face.happy = false; } };
/** ^ ^ between b and c. */
export const bliss = (a: Act, t: number, b: number, c: number): void => { if (t > b && t < c) { a.face.eyes(0); a.face.happy = true; a.face.tight = false; } };
export const asleep = (a: Act, t: number, b: number, c: number): void => { if (t > b && t < c) { a.face.eyes(0); a.face.happy = false; a.face.tight = false; } };
/** Startled between b and c: big eyes, small pupils, brows up. */
export const startled = (a: Act, t: number, b: number, c: number, k = 1): void => { const q = hold(t, b, b + 0.05, c - 0.06, c) * k, f = a.face; f.wide += 0.28 * q; f.dot -= 0.3 * q; f.brows = Math.max(f.brows, q > 0.05 ? 1 : 0); f.up += 0.9 * q; };
