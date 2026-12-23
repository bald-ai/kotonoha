/** Easing curves and frame-rate independent smoothing. */
export type Ease = (t: number) => number;

export const ease = {
  linear: ((t) => t) as Ease,
  in: ((t) => t * t * t) as Ease,
  out: ((t) => 1 - (1 - t) ** 3) as Ease,
  inOut: ((t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)) as Ease,
  /** gentler than inOut: camera moves, fades */
  soft: ((t) => t * t * (3 - 2 * t)) as Ease,
  /** overshoots a little, then settles: things popping into place */
  back: ((t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2) as Ease,
  elastic: ((t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin(((t * 10 - 0.75) * Math.PI * 2) / 3) + 1)) as Ease,
  bounce: ((t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  }) as Ease,
  expo: ((t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t))) as Ease,
};

/** Move a towards b; the same speed at any frame rate. lambda 4 = lazy, 12 = snappy. */
export const damp = (a: number, b: number, lambda: number, dt: number): number => a + (b - a) * (1 - Math.exp(-lambda * dt));
/** Difference between two angles, -PI..PI. */
export const angleDiff = (a: number, b: number): number => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
export const dampAngle = (a: number, b: number, lambda: number, dt: number): number => a + angleDiff(a, b) * (1 - Math.exp(-lambda * dt));
