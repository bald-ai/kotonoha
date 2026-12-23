/**
 * Floor-plan helpers for the stage kit. Everything here is [x, z] in metres, seen from above.
 *
 *   outline([[-6, 4], [2, 5], [7, 1, '!'], [0, -3]])      a smooth closed shore line; '!' keeps that point a sharp corner
 *   inset(line, 0.35)                                     the same line, further in: where feet may go
 *
 * Outlines are always returned counter-clockwise seen from above, evenly spaced, so that walls, lips and stones come out regular.
 */
import { clamp, inPoly, len2, lerp, type V2, type V3 } from '../geo';

/** A control point. A third value '!' makes a sharp corner. */
export type Pt = readonly [number, number] | readonly [number, number, '!'];

export const area = (p: readonly V2[]): number => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
/** Counter-clockwise seen from above (which is a negative area in x, z). */
export const ccw = (p: readonly V2[]): V2[] => (area(p) > 0 ? [...p].reverse() : [...p]);
const dist2 = (a: V2, b: V2) => len2(a[0] - b[0], a[1] - b[1]);

/** Centripetal Catmull-Rom: never overshoots, however unevenly the points are placed. */
function span(p0: V2, p1: V2, p2: V2, p3: V2, t: number): V2 {
  const k = (a: V2, b: V2) => Math.max(1e-4, Math.sqrt(dist2(a, b))), t1 = k(p0, p1), t2 = t1 + k(p1, p2), t3 = t2 + k(p2, p3), u = lerp(t1, t2, t);
  const m = (a: V2, b: V2, ta: number, tb: number): V2 => { const f = (u - ta) / (tb - ta || 1); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; };
  const a1 = m(p0, p1, 0, t1), a2 = m(p1, p2, t1, t2), a3 = m(p2, p3, t2, t3), b1 = m(a1, a2, 0, t2), b2 = m(a2, a3, t1, t3);
  return m(b1, b2, t1, t2);
}
function dense(pts: readonly Pt[], closed: boolean): V2[] {
  const n = pts.length, P = (i: number): V2 => { const q = pts[closed ? ((i % n) + n) % n : clamp(i, 0, n - 1)]; return [q[0], q[1]]; }, sharp = (i: number) => pts[closed ? ((i % n) + n) % n : clamp(i, 0, n - 1)][2] === '!';
  const out: V2[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const b = P(i), c = P(i + 1), mirror = (o: V2, q: V2): V2 => [2 * o[0] - q[0], 2 * o[1] - q[1]];
    const a = sharp(i) || (!closed && i === 0) ? mirror(b, c) : P(i - 1), d = sharp(i + 1) || (!closed && i === n - 2) ? mirror(c, b) : P(i + 2);
    const m = Math.max(4, Math.ceil(dist2(b, c) / 0.15));
    for (let k = 0; k < m; k++) out.push(span(a, b, c, d, k / m));
  }
  if (!closed) out.push(P(n - 1));
  return out;
}
/** Evenly spaced points along a line; sharp corners of the input survive. */
function respace(line: readonly V2[], step: number, closed: boolean, keep: readonly V2[] = []): V2[] {
  const L: number[] = [0], n = line.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) L.push(L[i] + dist2(line[i], line[(i + 1) % n]));
  const total = L[m], count = Math.max(closed ? 6 : 1, Math.round(total / step)), out: V2[] = [];
  let j = 0;
  for (let k = 0; k < count + (closed ? 0 : 1); k++) {
    const s = (k / count) * total;
    while (j < m - 1 && L[j + 1] < s) j++;
    const a = line[j], b = line[(j + 1) % n], f = L[j + 1] > L[j] ? (s - L[j]) / (L[j + 1] - L[j]) : 0;
    out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
  }
  for (const c of keep) { let best = 0, bd = 1e9; out.forEach((p, i) => { const d = dist2(p, c); if (d < bd) { bd = d; best = i; } }); out[best] = [c[0], c[1]]; }
  return out;
}
const corners = (pts: readonly Pt[]): V2[] => pts.filter((p) => p[2] === '!').map((p) => [p[0], p[1]] as const);

/** Closed line through a few points. step = distance between the points that come back. */
export function outline(pts: readonly Pt[], step = 0.5): V2[] { return ccw(respace(dense(pts, true), step, true, corners(pts))); }
/** Open line through a few points. */
export function line(pts: readonly Pt[], step = 0.5): V2[] { return respace(dense(pts, false), step, false, corners(pts)); }

/** Outward unit normal at every point of a counter-clockwise outline. */
export function normals(p: readonly V2[]): V2[] {
  const n = p.length;
  return p.map((_, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = len2(dx, dz) || 1; return [-dz / l, dx / l] as const; });
}
/** Unit normal to the right of the walking direction, along an open line. */
export function sideways(p: readonly V2[]): V2[] {
  const n = p.length;
  return p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = len2(dx, dz) || 1; return [-dz / l, dx / l] as const; });
}
/** Distance from a point to a line of points. The line is laid out flat once: this is asked thousands of times while ground is made. */
export function distTo(p: readonly V2[], x: number, z: number, closed = true): number {
  let f = flat.get(p); if (!f || f.length !== p.length * 4) { f = new Float64Array(p.length * 4); for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; f[i * 4] = a[0]; f[i * 4 + 1] = a[1]; f[i * 4 + 2] = b[0] - a[0]; f[i * 4 + 3] = b[1] - a[1]; } flat.set(p, f); }
  let d = 1e18;
  for (let i = 0, e = f.length - (closed ? 0 : 4); i < e; i += 4) {
    const dx = x - f[i], dz = z - f[i + 1], ux = f[i + 2], uz = f[i + 3], k = (dx * ux + dz * uz) / (ux * ux + uz * uz || 1), t = k < 0 ? 0 : k > 1 ? 1 : k, a = ux * t - dx, b = uz * t - dz, q = a * a + b * b;
    if (q < d) d = q;
  }
  return Math.sqrt(d);
}
const flat = new WeakMap<readonly V2[], Float64Array>();
/** The outline moved inwards by d. Bits that would fold over themselves are dropped. */
export function inset(p: readonly V2[], d: number): V2[] {
  const n = normals(p), q = p.map((a, i) => [a[0] - n[i][0] * d, a[1] - n[i][1] * d] as const).filter((a) => inPoly(p, a[0], a[1]) && distTo(p, a[0], a[1]) > d * 0.97);
  return q.length >= 3 ? q : [...p];
}
/** Move an open line sideways (positive = to the right of the walking direction). */
export const shift = (p: readonly V2[], d: number | ((t: number) => number)): V2[] => { const s = sideways(p), f = typeof d === 'number' ? () => d : d; return p.map((a, i) => { const k = f(i / Math.max(1, p.length - 1)); return [a[0] + s[i][0] * k, a[1] + s[i][1] * k] as const; }); };
/** A strip around an open line, as one closed outline. */
export const strip = (p: readonly V2[], width: number | ((t: number) => number)): V2[] => { const w = typeof width === 'number' ? () => width : width; return ccw([...shift(p, (t) => w(t) / 2), ...shift(p, (t) => -w(t) / 2).reverse()]); };
export const lengthOf = (p: readonly V2[]): number => { let s = 0; for (let i = 1; i < p.length; i++) s += dist2(p[i - 1], p[i]); return s; };
/** Point and direction at t (0..1) along an open line. */
export function pointAt(p: readonly V2[], t: number): { x: number; z: number; dx: number; dz: number } {
  const L = lengthOf(p) * clamp(t, 0, 1); let s = 0;
  for (let i = 1; i < p.length; i++) { const d = dist2(p[i - 1], p[i]); if (s + d >= L || i === p.length - 1) { const f = d ? clamp((L - s) / d, 0, 1) : 0, a = p[i - 1], b = p[i]; return { x: lerp(a[0], b[0], f), z: lerp(a[1], b[1], f), dx: (b[0] - a[0]) / (d || 1), dz: (b[1] - a[1]) / (d || 1) }; } s += d; }
  return { x: p[0][0], z: p[0][1], dx: 1, dz: 0 };
}

/** Cuts an outline into cells, so that a flat piece of ground gets inner points to bend and to colour. */
export function cells(p: readonly V2[], cell: number): V2[][] {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const out: V2[][] = [], nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, r = len2(dx, dz) / 2;
  const cut = (q: V2[], ax: 0 | 1, at: number, s: 1 | -1): V2[] => {
    const o: V2[] = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length], da = (a[ax] - at) * s, db = (b[ax] - at) * s;
      if (da >= 0) o.push(a);
      if (da >= 0 !== db >= 0) { const f = da / (da - db), m: [number, number] = [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; m[ax] = at; o.push(m); }
    }
    return o;
  };
  const cols: V2[][] = []; // what is left of the outline between two x: the same for the whole column
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const ax = x0 + i * dx, bx = i === nx - 1 ? x1 : ax + dx, az = z0 + j * dz, bz = j === nz - 1 ? z1 : az + dz, cx = (ax + bx) / 2, cz = (az + bz) / 2, d = distTo(p, cx, cz), inside = inPoly(p, cx, cz);
    if (d > r) { if (inside) out.push([[ax, az], [ax, bz], [bx, bz], [bx, az]]); continue; }
    let q = cols[i]; if (!q) { q = cut([...p], 0, ax, 1); if (q.length > 2) q = cut(q, 0, bx, -1); cols[i] = q; }
    if (q.length > 2) q = cut(q, 1, az, 1); if (q.length > 2) q = cut(q, 1, bz, -1);
    if (q.length > 2 && Math.abs(area(q)) > 1e-5) out.push(q);
  }
  return out;
}
export const lift = (p: readonly V2[], y: number | ((x: number, z: number) => number)): V3[] => p.map(([x, z]) => [x, typeof y === 'number' ? y : y(x, z), z] as const);
