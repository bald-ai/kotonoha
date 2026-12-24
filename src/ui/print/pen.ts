/**
 * The carver's knife: smooth outlines, key lines that swell and thin like carved ones, wiped colour (bokashi).
 * Everything is plain paths on a 2D context, so tools/printview.mjs can draw a sheet without a browser.
 */
import { rand, type Rand } from '../cut';

export type G = CanvasRenderingContext2D;
/** A third number 1 = a corner. */
export type P = readonly [x: number, y: number, corner?: number];
export type Poly = P[];
export const SUMI = '#2b2428', PAPER = '#f5eedd', AKA = '#c8321f';
export { rand, type Rand };

/** A smooth line through all points (Catmull-Rom), as many short pieces. Corners stay corners. */
export function curve(p: readonly P[], closed = false, step = 7): Poly {
  const n = p.length, out: Poly = [], at = (i: number): P => p[closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), l = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.max(1, Math.round(l / step));
    const t1x = b[2] ? (c[0] - b[0]) * 0.5 : (c[0] - a[0]) * 0.5, t1y = b[2] ? (c[1] - b[1]) * 0.5 : (c[1] - a[1]) * 0.5, t2x = c[2] ? (c[0] - b[0]) * 0.5 : (d[0] - b[0]) * 0.5, t2y = c[2] ? (c[1] - b[1]) * 0.5 : (d[1] - b[1]) * 0.5;
    for (let j = 0; j < k; j++) { const t = j / k, q = t * t, r = q * t, h1 = 2 * r - 3 * q + 1, h2 = r - 2 * q + t, h3 = -2 * r + 3 * q, h4 = r - q; out.push([h1 * b[0] + h2 * t1x + h3 * c[0] + h4 * t2x, h1 * b[1] + h2 * t1y + h3 * c[1] + h4 * t2y]); }
  }
  if (!closed) out.push([p[n - 1][0], p[n - 1][1]]); return out;
}
export const trace = (g: G, p: Poly, close = true): void => { g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); if (close) g.closePath(); };
export const area = (g: G, p: Poly, color: string | CanvasGradient): void => { g.fillStyle = color; g.beginPath(); trace(g, p); g.fill(); };
export const oval = (x: number, y: number, rx: number, ry = rx, n = 40, from = 0, to = Math.PI * 2): Poly => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as const; });

export interface Ink { /** Width in the middle. */ w?: number; color?: string; seed?: number; /** How thin the ends get, 0..1. */ a?: number; b?: number; /** How much the hand trembles. */ wob?: number }
/** One carved line: it swells, thins, and is never quite straight. */
export function ink(g: G, p: Poly, o: Ink = {}): void {
  const n = p.length; if (n < 2) return;
  const w = o.w ?? 3, s = (o.seed ?? 1) * 1.7, a = o.a ?? 0.35, b = o.b ?? 0.25, L: number[] = [], R: number[] = []; let l = 0, all = 0;
  for (let i = 1; i < n; i++) all += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  for (let i = 0; i < n; i++) {
    const u = p[Math.max(0, i - 1)], v = p[Math.min(n - 1, i + 1)], m = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, nx = -(v[1] - u[1]) / m, ny = (v[0] - u[0]) / m; if (i) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const e = Math.min(14 + w * 5, all * 0.35), k0 = Math.min(1, l / e), k1 = Math.min(1, (all - l) / e), end = (a + (1 - a) * Math.sqrt(k0)) * (b + (1 - b) * Math.sqrt(k1));
    const h = (w / 2) * end * (0.86 + 0.24 * Math.sin(l * 0.031 + s) + 0.14 * Math.sin(l * 0.11 + s * 3)), t = (o.wob ?? 0.35) * (Math.sin(l * 0.07 + s * 2) + 0.6 * Math.sin(l * 0.19 + s));
    L.push(p[i][0] + nx * (h + t), p[i][1] + ny * (h + t)); R.push(p[i][0] - nx * (h - t), p[i][1] - ny * (h - t));
  }
  g.fillStyle = o.color ?? SUMI; g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); for (let i = R.length - 2; i >= 0; i -= 2) g.lineTo(R[i], R[i + 1]); g.closePath(); g.fill();
}
/** The same around something closed. */
export const rim = (g: G, p: Poly, o: Ink = {}): void => ink(g, [...p, p[0], p[1]], { a: 0.8, b: 0.8, ...o });

/** Colour wiped off the block with a wet cloth: from one shade to the next. Fills whatever is clipped. */
export function wipe(g: G, x0: number, y0: number, x1: number, y1: number, ...stops: readonly (readonly [number, string])[]): void {
  const c = g.createLinearGradient(x0, y0, x1, y1); for (const [k, v] of stops) c.addColorStop(k, v); g.fillStyle = c; g.fillRect(-60, -60, 1320, 920);
}
/** '#rrggbb' with an alpha. */
export const rgba = (hex: string, a: number): string => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
/** A ragged ridge from left to right through the points, with small teeth between them. */
export function ridge(p: readonly P[], seed: number, rough = 5, step = 13): Poly {
  const r = rand(seed), out: Poly = [];
  for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / step)); for (let j = 0; j < n; j++) { const t = j / n; out.push([a[0] + (b[0] - a[0]) * t + (r() - 0.5) * rough * 0.8, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * l * 0.05 + (j ? (r() - 0.5) * rough * 2 : 0)]); } }
  const e = p[p.length - 1]; out.push([e[0], e[1]]); return out;
}
