/**
 * Scissors and paper: outlines for flat puppets. Everything here is plain 2D (metres, x right, y up) and runs without a browser.
 *
 *   smooth([[0, 0], [1, 0, 1], [1, 1], [0, 1]])          closed curve through points; a third number 1 = sharp corner
 *   brush([[0, 0], [0.4, 0.1], [0.8, 0]], 0.03)          an ink stroke that swells and tapers, as an outline to fill
 *   oval(0.2, 1.1, 0.1, 0.12)
 */
import type { V2 } from '../../kit/geo';

export type Pt = readonly [number, number] | readonly [number, number, 1];

/** Centripetal-ish Catmull-Rom through closed points; corners marked with 1 stay sharp. `step` = length of one straight piece. */
export function smooth(pts: readonly Pt[], step = 0.07): V2[] {
  const n = pts.length, out: V2[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n], L = Math.hypot(c[0] - b[0], c[1] - b[1]), k = 0.5;
    const t0: V2 = b[2] ? [(c[0] - b[0]) * 0.9, (c[1] - b[1]) * 0.9] : tangent(a, b, c), t1: V2 = c[2] ? [(c[0] - b[0]) * 0.9, (c[1] - b[1]) * 0.9] : tangent(b, c, d), m = b[2] && c[2] ? 1 : Math.max(1, Math.min(9, Math.round(L / step)));
    for (let j = 0; j < m; j++) {
      const t = j / m, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2;
      out.push([h0 * b[0] + h1 * t0[0] * 2 * k + h2 * c[0] + h3 * t1[0] * 2 * k, h0 * b[1] + h1 * t0[1] * 2 * k + h2 * c[1] + h3 * t1[1] * 2 * k]);
    }
  }
  return out;
}
/** Direction at b, as long as the shorter neighbour allows: no loops where points lie close together. */
function tangent(a: Pt, b: Pt, c: Pt): V2 {
  const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1], lu = Math.hypot(ux, uy) || 1e-6, lv = Math.hypot(vx, vy) || 1e-6;
  const x = ux / lu + vx / lv, y = uy / lu + vy / lv, l = Math.hypot(x, y) || 1, m = Math.min(lu, lv);
  return [(x / l) * m, (y / l) * m];
}

/** An ink stroke along points. w = widest place; it starts thin, swells, and runs out. `blunt` keeps the ends thick (0..1). */
export function brush(pts: readonly V2[], w: number, o: { blunt?: number; n?: number } = {}): V2[] {
  const c = open(pts, o.n ?? Math.max(4, Math.min(16, pts.length * 4))), m = c.length, L: V2[] = [], R: V2[] = [], b = o.blunt ?? 0.12;
  for (let i = 0; i < m; i++) {
    const p = c[Math.max(0, i - 1)], q = c[Math.min(m - 1, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, t = i / (m - 1);
    const h = (w / 2) * (b + (1 - b) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.7));
    L.push([c[i][0] - (dy / l) * h, c[i][1] + (dx / l) * h]); R.push([c[i][0] + (dy / l) * h, c[i][1] - (dx / l) * h]);
  }
  return [...L, ...R.reverse()];
}
/** Smooth open curve through points. */
export function open(pts: readonly V2[], n = 10): V2[] {
  const m = pts.length; if (m === 2) return [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]];
  const out: V2[] = [], at = (i: number) => pts[Math.max(0, Math.min(m - 1, i))];
  for (let k = 0; k <= n; k++) {
    const u = (k / n) * (m - 1), i = Math.min(Math.floor(u), m - 2), t = u - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
    out.push([f(0), f(1)]);
  }
  return out;
}
export function oval(cx: number, cy: number, rx: number, ry = rx, rot = 0, n = 0): V2[] {
  const m = n || Math.max(8, Math.min(28, Math.round(10 + 14 * Math.sqrt(Math.max(rx, ry))))), c = Math.cos(rot), s = Math.sin(rot), out: V2[] = [];
  for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; out.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return out;
}
/** Part of a ring: smiles, sleeping eyes, collars. Angles in degrees, counter-clockwise from the right. */
export function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, ry = r): V2[] {
  const n = Math.max(4, Math.round(Math.abs(a1 - a0) / 18)), p: V2[] = [];
  for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]); }
  return brush(p, w, { blunt: 0.35, n: n + 2 });
}
export const flipX = (p: readonly V2[], cx = 0): V2[] => p.map(([x, y]) => [2 * cx - x, y] as const).reverse();
export const shift = (p: readonly V2[], dx: number, dy: number): V2[] => p.map(([x, y]) => [x + dx, y + dy] as const);
export const mirror = (p: readonly Pt[], cx = 0): Pt[] => p.map((q) => (q[2] ? [2 * cx - q[0], q[1], 1] : [2 * cx - q[0], q[1]]) as Pt).reverse();
/** Zigzag along a circle: suns, bursts, frills. */
export function burst(cx: number, cy: number, r0: number, r1: number, n: number, turn = 0): V2[] {
  const out: V2[] = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + turn, r = i & 1 ? r0 : r1; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return out;
}
/** Signed area: > 0 = counter-clockwise. */
export const area = (p: readonly V2[]): number => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
