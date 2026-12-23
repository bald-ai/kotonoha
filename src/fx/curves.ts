/** Timing. A joke is mostly this file: anticipation, pop, hold, collapse. All of it is plain functions of time, nothing is ever stored. */
export const TAU = Math.PI * 2;
export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** 0 before a, 1 after b, soft in between. */
export const ramp = (t: number, a: number, b: number): number => { const x = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return x * x * (3 - 2 * x); };
/** 0 before a, 1 after b, straight. */
export const line = (t: number, a: number, b: number): number => clamp01((t - a) / (b - a));
/** Up between a and b, down again between c and d. */
export const hold = (t: number, a: number, b: number, c: number, d: number): number => ramp(t, a, b) * (1 - ramp(t, c, d));
/** One soft hill between a and b. */
export const bump = (t: number, a: number, b: number): number => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));
export const wave = (t: number, hz: number, phase = 0): number => Math.sin((t * hz + phase) * TAU);
/** Repeatable "random" 0..1. */
export const dice = (n: number, salt = 0): number => { const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Springs out of nothing at `a`: 0, a little too much, 1. */
export const pop = (t: number, a: number, speed = 1): number => { const u = (t - a) * speed; return u <= 0 ? 0 : 1 - Math.exp(-13 * u) * Math.cos(21 * u); };
/** Takes a breath and is gone at `b`: 1, a little more, 0. */
export const gone = (t: number, b: number, quick = 0.16): number => { const u = (t - b) / quick; return u <= 0 ? 1 : u >= 1 ? 0 : (1 + 0.9 * u * (1 - u)) * (1 - u * u); };
/** Pops in at a, leaves at b. */
export const show = (t: number, a: number, b: number): number => pop(t, a) * gone(t, b);
/** Something hits at `at`: one strong push that rings out like jelly. Positive first. */
export const hit = (t: number, at: number, amp = 1, hz = 3.7, decay = 6.5): number => { const u = t - at; return u <= 0 ? 0 : amp * Math.min(1, u / 0.035) * Math.exp(-decay * u) * Math.cos(u * hz * TAU); };
/** Falls faster and faster: 0 at a, 1 at b. */
export const fall = (t: number, a: number, b: number): number => { const u = clamp01((t - a) / (b - a)); return u * u; };
/** Thrown up at a, back down at b, 1 at the top. */
export const toss = (t: number, a: number, b: number): number => { const u = (t - a) / (b - a); return u <= 0 || u >= 1 ? 0 : 4 * u * (1 - u); };
/** Falls at a, lands at b, bounces twice: height 1 .. 0. */
export const plop = (t: number, a: number, b: number, bounce = 0.28): number => {
  if (t <= a) return 1; const d = b - a, u = (t - a) / d; if (u < 1) return 1 - u * u;
  const w = Math.sqrt(bounce) * 2, v = u - 1; if (v < w) return bounce * 4 * (v / w) * (1 - v / w);
  const w2 = w * 0.5, z = v - w; return z < w2 ? bounce * 0.25 * 4 * (z / w2) * (1 - z / w2) : 0;
};
/** A quick tremble. */
export const shake = (t: number, hz = 14): number => Math.sin(t * hz * TAU) * 0.7 + Math.sin(t * hz * 1.7 * TAU + 1) * 0.3;
/** Steps instead of flowing: things that are thinking, or stuck. */
export const steps = (t: number, n: number): number => Math.floor(t * n) / n;
