/**
 * The small brush for the mountain page: every shape is a flat field of colour with a carved line round it (pen.ts of the prints).
 * Units: a view is 124 wide and 92 high, its middle is 0, 0.
 */
import { area, curve, ink, oval, rand, type G, type P, type Poly } from '../print/pen';

export type { G, P };
export const PAPER = '#f6eedc', SUMI = '#2b2428';
const rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const hex = (r: number, g: number, b: number): string => `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a: string, b: string, k: number): string => { const p = rgb(a), q = rgb(b); return hex(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k); };

export class Brush {
  constructor(readonly g: G) {}
  /** A soft closed shape. line: width of its outline, 0 = none. */
  blob(p: readonly P[], fill: string, line = 1.1, tone = SUMI): void { const q = curve(p, true, 2.4); area(this.g, q, (fill)); if (line) ink(this.g, [...q, q[0], q[1]], { w: line, a: 0.8, b: 0.8, wob: 0.12, seed: p.length, color: tone }); }
  /** A shape with corners. */
  poly(p: readonly P[], fill: string, line = 1.1, tone = SUMI): void { const q: Poly = [...p]; area(this.g, q, (fill)); if (line) { const e: Poly = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 0; k < n; k++) e.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); } ink(this.g, [...e, e[0], e[1] ?? e[0]], { w: line, a: 0.85, b: 0.85, wob: 0.1, seed: 3, color: tone }); } }
  box(x: number, y: number, w: number, h: number, fill: string, line = 1.1): void { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, line); }
  dot(x: number, y: number, rx: number, fill: string, line = 1.1, ry = rx): void { const q = oval(x, y, rx, ry, 28); area(this.g, q, (fill)); if (line) ink(this.g, [...q, q[1]], { w: line, a: 0.85, b: 0.85, wob: 0.08, seed: 2 }); }
  line(p: readonly P[], w = 1.2, color = SUMI): void { ink(this.g, curve(p, false, 2.4), { w, color: color === SUMI ? SUMI : (color), a: 0.5, b: 0.3, wob: 0.12, seed: p.length + w }); }
  /** Colour wiped from the top to the bottom of the view. */
  sky(...c: string[]): void { const q = this.g.createLinearGradient(0, -46, 0, 46); c.forEach((x, i) => q.addColorStop(i / Math.max(1, c.length - 1), (x))); this.g.fillStyle = q; this.g.fillRect(-70, -52, 140, 104); }
  /** Light round something. */
  glow(x: number, y: number, r: number, color: string, a = 0.8): void { const q = this.g.createRadialGradient(x, y, 0, x, y, r), [R, G_, B] = rgb(color); q.addColorStop(0, `rgba(${R},${G_},${B},${a})`); q.addColorStop(1, `rgba(${R},${G_},${B},0)`); this.g.fillStyle = q; this.g.fillRect(x - r, y - r, r * 2, r * 2); }
  hill(p: readonly P[], fill: string, line = 1): void { const q = curve(p, false, 3); area(this.g, [...q, [80, 60], [-80, 60]], (fill)); if (line) ink(this.g, q, { w: line, a: 0.6, b: 0.6, wob: 0.15, seed: 5 }); }
  snow(n: number, seed = 3): void { const r = rand(seed); this.g.fillStyle = '#ffffff'; for (let i = 0; i < n; i++) { this.g.beginPath(); this.g.arc(-62 + r() * 124, -46 + r() * 92, 0.5 + r() * 0.9, 0, 7); this.g.fill(); } }
  /** A crown of leaves: many small dabs. */
  crown(x: number, y: number, w: number, h: number, tones: readonly string[], n = 46, seed = 1): void { const r = rand(seed * 17 + 3); this.blob([[x - w, y + h * 0.25], [x - w * 0.6, y - h * 0.7], [x, y - h], [x + w * 0.7, y - h * 0.65], [x + w, y + h * 0.2], [x + w * 0.3, y + h * 0.7], [x - w * 0.5, y + h * 0.65]], tones[0], 1); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()); this.g.fillStyle = (tones[1 + Math.floor(r() * (tones.length - 1))] ?? tones[0]); this.g.beginPath(); this.g.ellipse(x + Math.cos(a) * d * w * 0.95, y + Math.sin(a) * d * h * 0.85, 1.7, 1.2, a, 0, 7); this.g.fill(); } }
  fir(x: number, y: number, h: number, green = '#2f5d50', white = true): void { for (let i = 0; i < 3; i++) { const t = y - h * 0.18 - (h * i) / 3.7, w = h * (0.3 - i * 0.07); this.poly([[x - w, t], [x, t - h * 0.44], [x + w, t]], green, 0.9); if (white) this.poly([[x - w * 0.55, t - h * 0.2], [x, t - h * 0.44], [x + w * 0.5, t - h * 0.22], [x + w * 0.1, t - h * 0.15]], '#f7f7fb', 0); } }
  /** Two dots. That is all it takes to be somebody. */
  eyes(x: number, y: number, d: number, s = 0.8): void { this.g.fillStyle = SUMI; for (const k of [-1, 1]) { this.g.beginPath(); this.g.arc(x + k * d, y, s, 0, 7); this.g.fill(); } }
  gold(x: number, y: number, r: number): void { this.dot(x, y, r, '#f2c14e', 0.9); }
}
