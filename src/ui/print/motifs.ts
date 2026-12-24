/** The things the carver knows by heart: cedars, pines, mountains, water, houses, a traveller, a paper fox. Each gives an outline, its colours and its lines. */
import type { Piece } from './engine';
import { SUMI, area, curve, ink, oval, rand, rim, trace, wipe, type G, type P, type Poly } from './pen';

const S = Math.sin, C = Math.cos;
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const flat = (g: G, c: string): void => { g.fillStyle = c; g.fillRect(-60, -60, 1320, 920); };
/** From top to bottom of a piece. */
export const down = (g: G, y0: number, y1: number, ...c: string[]): void => wipe(g, 0, y0, 0, y1, ...c.map((x, i) => [i / Math.max(1, c.length - 1), x] as const));
export const mix = (a: string, b: string, k: number): string => { const n = (s: string, i: number): number => parseInt(s.slice(i, i + 2), 16), h = (i: number): string => Math.round(lerp(n(a, i), n(b, i), k)).toString(16).padStart(2, '0'); return `#${h(1)}${h(3)}${h(5)}`; };

/** A cedar: tiers of hanging branches. */
export function cedar(f: string | undefined, x: number, y: number, h: number, seed: number, tone: [string, string]): Piece {
  const r = rand(seed), n = Math.max(4, Math.round(h / 15)), w = h * (0.2 + r() * 0.05), L: P[] = [], R: P[] = [], tips: [number, number, number][] = [], bend = (r() - 0.5) * h * 0.04;
  for (let i = 1; i <= n; i++) { const k = i / n, yy = y - h + h * 0.94 * k, half = w * Math.pow(k, 0.82) * (0.86 + r() * 0.3), half2 = w * Math.pow(k, 0.82) * (0.86 + r() * 0.3), o = bend * S(k * 3); L.push([x + o - half * 0.42, yy - h * 0.045, 1], [x + o - half, yy + h * 0.02, 1]); R.push([x + o + half2 * 0.42, yy - h * 0.04, 1], [x + o + half2, yy + h * 0.024, 1]); tips.push([x + o, yy, half]); }
  const out: P[] = [[x, y - h, 1], ...R, [x + w * 0.16, y - h * 0.02, 1], [x + w * 0.1, y + 2, 1], [x - w * 0.1, y + 2, 1], [x - w * 0.16, y - h * 0.02, 1], ...L.reverse()], q = curve(out, true, 6);
  return { f, shape: [q],
    right: (g) => { down(g, y - h, y, tone[0], tone[0], tone[1]); const d = mix(tone[0], '#16241c', 0.45); for (const [cx, cy, half] of tips) area(g, curve([[cx - half * 0.1, cy - h * 0.05], [cx + half * 0.9, cy + h * 0.02, 1], [cx + half * 0.25, cy + h * 0.012], [cx - half * 0.2, cy + h * 0.03, 1]], true, 5), d); },
    lines: (g) => { rim(g, q, { w: Math.max(1.6, h * 0.024), seed }); for (const [cx, cy, half] of tips) { ink(g, [[cx - half * 0.1, cy - h * 0.02], [cx - half * 0.62, cy + h * 0.012]], { w: 1.6, seed }); if (h > 90) ink(g, [[cx + half * 0.12, cy - h * 0.012], [cx + half * 0.66, cy + h * 0.014]], { w: 1.6, seed: seed + 3 }); } } };
}

/** One cloud of pine needles. */
export function pad(f: string | undefined, x: number, y: number, w: number, h: number, seed: number, tone: [string, string] = ['#2f5b45', '#7d9a5c']): Piece {
  const r = rand(seed), n = Math.max(4, Math.round(w / 34)), top: P[] = [], fans: [number, number, number, number][] = [];
  for (let i = 0; i <= n; i++) { const k = i / n, yy = y - h * Math.pow(S(Math.PI * lerp(0.06, 0.94, k)), 0.7) * (0.82 + r() * 0.3), xx = x - w / 2 + w * k; if (i) { const p = top[top.length - 1]; const m = (p[0] + xx) / 2, up = Math.min(p[1], yy) - h * 0.17 - 4, d = xx - p[0]; top.push([m - d * 0.36, lerp(p[1], up, 0.7)], [m, up], [m + d * 0.36, lerp(yy, up, 0.7)]); } top.push([xx, yy, 1]); fans.push([xx, yy, (k - 0.5) * 1.5, 1]); }
  const low: P[] = [[x + w * 0.47, y + h * 0.04], [x + w * 0.38, y + h * 0.16], [x + w * 0.24, y + h * 0.12, 1], [x + w * 0.1, y + h * 0.24], [x - w * 0.06, y + h * 0.13, 1], [x - w * 0.2, y + h * 0.23], [x - w * 0.34, y + h * 0.13, 1], [x - w * 0.44, y + h * 0.13]], q = curve([...top, ...low], true, 6);
  const rowsN = Math.max(1, Math.round(h / 24)); for (let j = 0; j < rowsN; j++) for (let i = 0; i < n; i++) fans.push([x - w * 0.42 + (w * 0.84 * (i + 0.5 + (r() - 0.5) * 0.5)) / n, y - h * (0.1 + (0.62 * j) / rowsN) + r() * 5, ((i + 0.5) / n - 0.5) * 1.1, 0.9]);
  return { f, shape: [q], right: (g) => down(g, y - h * 1.15, y + h * 0.15, tone[0], mix(tone[0], tone[1], 0.35), tone[1]),
    lines: (g, t, a) => { rim(g, q, { w: 2.6, seed }); g.strokeStyle = SUMI; g.lineCap = 'round'; g.lineWidth = 1.5; g.beginPath(); fans.forEach(([fx, fy, lean, z], i) => { const len = 17 * z, wob = a * S(t * 1.7 + i) * 0.06; for (let k = -4; k <= 4; k++) { const an = lean * 0.5 + k * 0.27 + wob, l = len * (1 - Math.abs(k) * 0.05); g.moveTo(fx, fy + 12); g.lineTo(fx + S(an) * l, fy + 12 - C(an) * l); } }); g.stroke(); },
    sway: (g, t, a) => g.translate(S(t * 0.9 + seed) * 2.4 * a, S(t * 1.3 + seed) * 1.2 * a) };
}

/** A trunk or bough from point to point, w0 thick at the start, w1 at the end, with bark like scales. */
export function bough(f: string | undefined, p: readonly P[], w0: number, w1: number, seed: number, tone: [string, string] = ['#6a4a35', '#a5764c']): Piece {
  const c = curve(p, false, 9), L: P[] = [], R: P[] = [], r = rand(seed); let box = [1e9, -1e9];
  c.forEach((q, i) => { const u = c[Math.max(0, i - 1)], v = c[Math.min(c.length - 1, i + 1)], m = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, w = (lerp(w0, w1, i / (c.length - 1)) / 2) * (0.93 + 0.14 * S(i * 0.8 + seed)) , nx = -(v[1] - u[1]) / m, ny = (v[0] - u[0]) / m; L.push([q[0] + nx * w, q[1] + ny * w]); R.push([q[0] - nx * w, q[1] - ny * w]); box = [Math.min(box[0], q[0] - w), Math.max(box[1], q[0] + w)]; });
  const q = [...L, ...R.slice().reverse()].map(([x, y]) => [x, y] as const), bark: Poly[] = [];
  for (let i = 2; i < c.length - 2; i += 2) { const k = i / (c.length - 1), w = lerp(w0, w1, k) / 2; if (w < 7) break; const u = c[i - 1], v = c[i + 1], m = Math.hypot(v[0] - u[0], v[1] - u[1]), dx = (v[0] - u[0]) / m, dy = (v[1] - u[1]) / m, n = Math.max(1, Math.round(w / 9)); for (let j = 0; j < n; j++) { const o = ((j + 0.5 + (r() - 0.5) * 0.6) / n - 0.5) * 1.5 * w, z = 6 + r() * 4, X = c[i][0] - dy * o + dx * r() * 9, Y = c[i][1] + dx * o + dy * r() * 9; bark.push(curve([[X + dy * z, Y - dx * z], [X + dx * z * 0.9, Y + dy * z * 0.9], [X - dy * z, Y + dx * z]], false, 4)); } }
  return { f, shape: [q], right: (g) => wipe(g, box[0], 0, box[1], 0, [0, tone[1]], [0.45, tone[1]], [1, tone[0]]), lines: (g) => { ink(g, L.map(([x, y]) => [x, y] as const), { w: 3.6, seed, a: 0.8 }); ink(g, R.map(([x, y]) => [x, y] as const), { w: 4.4, seed: seed + 2, a: 0.8 }); bark.forEach((b, i) => ink(g, b, { w: 2, seed: seed + i })); } };
}

/** A mountain like in the old prints: long hollow slopes, spines running down, snow in teeth. */
export function mountain(f: string | undefined, x: number, top: number, base: number, wl: number, wr: number, seed: number, tone: [string, string, string], snow = 0): Piece {
  const r = rand(seed), H = base - top, fall = (k: number, e = 1.7): number => (1 - Math.exp(-e * k)) / (1 - Math.exp(-e)), flat0 = Math.min(wl, wr) * 0.045, out: Poly = [];
  const jag = (k: number): number => (r() - 0.5) * 5 * Math.min(1, k * 8);
  for (let i = 44; i >= 0; i--) { const k = i / 44; out.push([x - flat0 - (wl - flat0) * k, top + H * fall(k) + jag(k)]); } out.push([x - flat0 * 0.3, top + 5], [x + flat0 * 0.3, top - 1]);
  for (let i = 0; i <= 44; i++) { const k = i / 44; out.push([x + flat0 + (wr - flat0) * k, top + 3 + (H - 3) * fall(k) + jag(k)]); }
  // spines: they start high and spread like the ribs of an umbrella
  const ribs: Poly[] = []; for (let i = 0; i < 9; i++) { const side = (i + 0.5) / 9 - 0.5, W = side < 0 ? wl : wr, k0 = 0.02 + r() * 0.1 + (i % 2) * 0.12, k1 = 0.55 + r() * 0.32, p: Poly = []; for (let j = 0; j <= 16; j++) { const k = lerp(k0, k1, j / 16); p.push([x + side * 2 * W * k * 0.86 + (r() - 0.5) * 6, top + H * lerp(fall(k), k, 0.25) + 10 + (r() - 0.5) * 5]); } ribs.push(p); }
  const line = snow ? Array.from({ length: 19 }, (_, i) => { const k = i / 18 - 0.5, W = k < 0 ? wl : wr; return [x + k * 2 * W * 0.42, top + H * snow * (0.66 + Math.abs(k) * 0.9) + (i % 2 ? H * snow * 0.42 * (0.6 + r() * 0.8) : -H * snow * 0.1 * r())] as const; }) : [];
  return { f, shape: [out], right: (g) => {
      down(g, top, base, tone[0], tone[0], tone[1], tone[2]);
      for (const p of ribs) { const w = 9 + H * 0.045; area(g, [...p, ...p.slice().reverse().map(([a, b], i) => { const k = 1 - i / 16; return [a + w * S(k * Math.PI) * 1.15 + 1, b + w * 0.35 * S(k * Math.PI)] as const; })], mix(tone[0], '#1c2c40', 0.42)); }
      if (snow) { area(g, [[x - wl * 0.5, top - 20], [x + wr * 0.5, top - 20], ...line.slice().reverse()], '#fbf8ee'); for (const p of ribs) { const q = p.filter(([, b]) => b < top + H * snow * 0.8); if (q.length > 2) area(g, [...q, ...q.slice().reverse().map(([a, b], i) => [a + 5 * S((i / q.length) * 3), b] as const)], '#c3cfd2'); } }
      wipe(g, 0, lerp(top, base, 0.62), 0, base, [0, 'rgba(245,238,221,0)'], [1, 'rgba(245,238,221,0.95)']); },
    lines: (g) => { if (snow) { g.save(); g.beginPath(); trace(g, out); g.clip(); ink(g, line, { w: 1.7, seed: seed + 5, a: 0.3 }); g.restore(); } ink(g, out, { w: 4.6, seed, a: 0.2, b: 0.2, wob: 0.6 }); ribs.forEach((p, i) => { ink(g, p, { w: 2.4, seed: seed + i, a: 0.6, b: 0.05 }); for (let j = 4; j < 15; j += 3) { const [a, b] = p[j], d = i < 4.5 ? -1 : 1; ink(g, [[a, b], [a + d * (8 + (j * 7 + i * 5) % 9), b + 9 + (i * 3 + j) % 7]], { w: 1.6, seed: i + j }); } }); } };
}

/** Bands of mist, the oldest trick of the trade: they hide what the painter does not want to draw. */
export function mist(x: number, y: number, w: number, h: number, seed: number, color = '#f7f1e1', drift = 10): Piece {
  const r = rand(seed), n = Math.max(3, Math.round(h / 11)), bars: Poly[] = []; for (let i = 0; i < n; i++) { const low = i / (n - 1), bw = w * (0.42 + 0.5 * low + r() * 0.16), bx = x + (w - bw) * (0.15 + r() * 0.7), by = y + (h * i) / n, bh = h / n + 3, k = bh / 2; bars.push([...oval(bx + bw - k, by + k, k, k, 12, -Math.PI / 2, Math.PI / 2), ...oval(bx + k, by + k, k, k, 12, Math.PI / 2, Math.PI * 1.5)]); }
  return { bare: true, shape: bars, lines: (g, t, a) => { g.fillStyle = mix('#f5eedd', color, a); g.beginPath(); for (const b of bars) trace(g, b); g.fill(); }, sway: (g, t, a) => g.translate(S(t * 0.25 + seed) * drift * a, 0) };
}

/** A farmhouse with a deep thatched roof. */
export function hut(x: number, y: number, s: number, seed: number, right = 1): Piece[] {
  const X = (a: number): number => x + a * s * right, Y = (b: number): number => y + b * s, wall: Poly = [[X(-34), Y(0)], [X(-34), Y(-24)], [X(36), Y(-24)], [X(36), Y(0)]];
  const roof = curve([[X(-50), Y(-20), 1], [X(-30), Y(-48)], [X(-19), Y(-60), 1], [X(20), Y(-60), 1], [X(33), Y(-46)], [X(50), Y(-20), 1], [X(0), Y(-24)]], true, 5);
  return [{ shape: [wall], right: (g) => { flat(g, '#d9c7a0'); g.fillStyle = '#5b4636'; g.fillRect(X(right > 0 ? -8 : 10), Y(-20), 18 * s, 20 * s); }, lines: (g) => { rim(g, wall, { w: 2, seed }); ink(g, [[X(-8), Y(0)], [X(-8), Y(-20)]], { w: 2 }); ink(g, [[X(10), Y(0)], [X(10), Y(-20)]], { w: 2 }); ink(g, [[X(16), Y(-12)], [X(32), Y(-12)]], { w: 1.4 }); } },
    { shape: [roof], right: (g) => { down(g, Y(-60), Y(-20), '#8a6a44', '#b8935c'); }, lines: (g) => { rim(g, roof, { w: 2.6, seed }); for (let i = -4; i <= 4; i++) ink(g, [[X(i * 4.6), Y(-55)], [X(i * 9), Y(-28)]], { w: 1.3, seed: i + 9 }); ink(g, [[X(-22), Y(-57)], [X(22), Y(-57)]], { w: 3.4, seed: 3 }); } }];
}

/** Her, from behind: a small bell with a hood, a round bag, a scarf twice as long as the body. The feet stand at (x, y). */
export function traveller(f: string | undefined, x: number, y: number, s: number, wind = 1): Piece[] {
  const p = (a: number, b: number, c?: number): P => [x + a * s, y + b * s, c], coat = curve([p(-13, -47), p(-19, -30), p(-25, -9, 1), p(-12, -5), p(4, -6), p(25, -10, 1), p(19, -30), p(13, -47)], true, 4), head = oval(x, y - 55 * s, 12 * s, 11 * s, 22), hat = curve([p(0, -82, 1), p(13, -71), p(33, -56, 1), p(0, -51), p(-33, -56, 1), p(-13, -71)], true, 4);
  const legs: Poly[] = [curve([p(-11, -9), p(-12, 0, 1), p(-2, 0, 1), p(-2, -9)], true, 4), curve([p(4, -9), p(5, -2, 1), p(14, -2, 1), p(12, -9)], true, 4)], bag = oval(x - 1 * s, y - 27 * s, 13 * s, 12.5 * s, 26), blue = '#3b5476';
  const scarf = (t: number, a: number): Poly => { const top: P[] = [], low: P[] = []; for (let i = 0; i <= 9; i++) { const k = i / 9, wv = S(k * 5.4 - 0.6 - t * 4.4 * (a ? 1 : 0)) * (3 + 8 * k); top.push(p(wind * (10 + 88 * k), -49 + 15 * k * k + wv)); low.push(p(wind * (9 + 86 * k), -40 + 16 * k * k + wv + 2.5 * k)); } return curve([...top.map((q, i) => (i === 9 ? [q[0], q[1], 1] as P : q)), ...low.reverse().map((q, i) => (i === 0 ? [q[0], q[1], 1] as P : q))], true, 5); };
  return [{ f, shape: legs, right: (g) => flat(g, '#4a3a33'), lines: (g) => legs.forEach((l) => rim(g, l, { w: 1.9 * s ** 0.5 })) },
    { f, shape: [coat], right: (g) => { down(g, y - 47 * s, y - 5 * s, blue, '#6b88a5'); area(g, curve([p(6, -47), p(13, -28), p(16, -8), p(27, -8), p(16, -47)], true, 5), '#2c4160'); }, lines: (g) => { rim(g, coat, { w: 2.6 * s ** 0.5, seed: 4 }); ink(g, curve([p(-22, -17), p(0, -12), p(23, -17)], false, 5), { w: 1.6 * s ** 0.5 }); } },
    { f, shape: [bag], right: (g) => { flat(g, '#a9844f'); area(g, oval(x + 5 * s, y - 22 * s, 11 * s), '#8a673c'); }, lines: (g) => { rim(g, bag, { w: 2.2 * s ** 0.5, seed: 2 }); ink(g, oval(x - s, y - 31 * s, 11.5 * s, 7 * s, 16, 0.15, Math.PI - 0.15), { w: 1.6 * s ** 0.5 }); ink(g, [[x - 11 * s, y - 34 * s], [x - 13 * s, y - 44 * s]], { w: 1.8 }); ink(g, [[x + 9 * s, y - 34 * s], [x + 12 * s, y - 44 * s]], { w: 1.8 }); } },
    { f, shape: [head], right: (g) => flat(g, '#e9c9a4'), lines: (g) => rim(g, head, { w: 2 * s ** 0.5, seed: 6 }) },
    // the scarf is red in the drawing already, as everywhere
    { shape: [curve([p(-15, -50), p(0, -43), p(15, -50), p(16, -41), p(0, -34), p(-16, -41)], true, 4)], bare: true, lines: (g, t, a) => { const q = scarf(t, a), z = curve([p(-15, -50), p(0, -45), p(15, -50), p(16, -41), p(0, -35), p(-16, -41)], true, 4); for (const m of [q, z]) { area(g, m, '#cf3a24'); rim(g, m, { w: 2 * s ** 0.5, seed: 3 }); } } },
    { f, shape: [hat], right: (g) => { down(g, y - 82 * s, y - 50 * s, '#c79a52', '#ecd093'); area(g, curve([p(1, -81), p(14, -70), p(32, -56), p(8, -52)], true, 5), '#b1803f'); }, lines: (g) => { rim(g, hat, { w: 2.6 * s ** 0.5, seed: 6 }); for (const k of [-24, -14, -5, 5, 14, 24]) ink(g, [p(k * 0.12, -79), p(k, -54.5 + Math.abs(k) * 0.04)], { w: 1.2 * s ** 0.5, seed: k }); } }];
}

/** The fox: folded paper, no curves, the tip of the tail dipped in ink. It looks to the left with d = 1. */
export function fox(x: number, y: number, s: number, d = 1): Piece {
  const p = (a: number, b: number): readonly [number, number] => [x + a * s * d, y + b * s], body: Poly = [p(-22, 0), p(-19, -17), p(-24, -23), p(-36, -20), p(-24, -31), p(-22, -42), p(-15, -34), p(-9, -40), p(-9, -28), p(10, -20), p(19, -21), p(40, -40), p(34, -16), p(20, -8), p(16, 0), p(12, 0), p(8, -9), p(-9, -9), p(-13, 0)], tip: Poly = [p(40, -40), p(36.6, -26), p(30, -31.5)];
  return { shape: [body], lines: (g) => { rim(g, body, { w: 2.2 * s ** 0.5, wob: 0.1 }); area(g, tip, SUMI); for (const [a, b] of [[p(-19, -17), p(-9, -28)], [p(-24, -23), p(-22, -32)], [p(10, -20), p(8, -9)], [p(19, -21), p(20, -8)], [p(20, -14), p(31, -31)]]) ink(g, [a, b], { w: 1.5 }); area(g, oval(p(-25, -26)[0], p(-25, -26)[1], 1.7 * s, 2 * s, 10), SUMI); } };
}

/** Geese on their way. */
export const geese = (x: number, y: number, n: number, s: number): Piece => ({ bare: true, shape: [[[x, y], [x + n * 26 * s, y], [x + n * 26 * s, y + 60 * s]]], sway: (g, t, a) => g.translate(-t * 26 * a, S(t) * 3 * a), lines: (g, t, a) => { for (let i = 0; i < n; i++) { const X = x + i * 27 * s, Y = y + Math.abs(i - (n - 1) * 0.35) * 11 * s, f = a ? S(t * 7 + i) * 5 : 0; ink(g, curve([[X - 13 * s, Y - 5 * s - f], [X - 5 * s, Y - 5 * s], [X, Y, 1], [X + 6 * s, Y - 6 * s], [X + 14 * s, Y - 4 * s - f]], false, 4), { w: 2.6 * s, seed: i, a: 0.1, b: 0.1 }); } } });
export { S, C };

/** A crown of leaves, printed with many small dabs: maple in autumn, cherry in spring, a bush in summer. */
export function crown(f: string | undefined, x: number, y: number, w: number, h: number, seed: number, tone: [string, string, string]): Piece {
  const r = rand(seed), n = Math.max(7, Math.round((w + h) / 26)), out: P[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2, b = ((i + 0.5) / n) * Math.PI * 2 - Math.PI / 2, k = 0.9 + r() * 0.13; out.push([x + C(a) * w * 0.44 * k, y + S(a) * h * 0.43 * k, 1], [x + C(b - 0.09) * w * 0.52 * k, y + S(b - 0.09) * h * 0.53 * k], [x + C(b + 0.09) * w * 0.52 * k, y + S(b + 0.09) * h * 0.53 * k]); }
  const q = curve(out, true, 5), dabs = Array.from({ length: Math.round((w * h) / 210) }, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 0.46; return [x + C(a) * w * d, y + S(a) * h * d, r() * 3.1, 3 + r() * 3.4, r()] as const; });
  return { f, shape: [q], right: (g) => { down(g, y - h / 2, y + h / 2, tone[0], tone[0], tone[1]); for (const [a, b, c, z, k] of dabs) { g.fillStyle = k < 0.55 ? tone[2] : mix(tone[0], '#fff2c8', 0.35); g.beginPath(); trace(g, [[a - C(c) * z, b - S(c) * z], [a + S(c) * z * 0.6, b - C(c) * z * 0.6], [a + C(c) * z, b + S(c) * z], [a - S(c) * z * 0.6, b + C(c) * z * 0.6]]); g.fill(); } },
    lines: (g) => { rim(g, q, { w: Math.max(1.8, Math.min(2.8, w * 0.02)), seed }); g.strokeStyle = SUMI; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); dabs.forEach(([a, b, c, z, k], i) => { if (i % 3) return; g.moveTo(a - C(c) * z, b - S(c) * z); g.quadraticCurveTo(a + k * 3, b - 3, a + C(c) * z, b + S(c) * z); }); g.stroke(); }, sway: (g, t, a) => g.translate(S(t * 0.8 + seed) * 2 * a, S(t * 1.1 + seed * 2) * 1.2 * a) };
}
/** Leaves, petals or flakes on their way down, only when the picture lives. */
export const falling = (box: readonly [number, number, number, number], n: number, colors: readonly string[], seed: number, z = 5, speed = 38, kind: 'leaf' | 'flake' = 'leaf', still = false): Piece => { const r = rand(seed), all = Array.from({ length: n }, () => [r(), r(), r(), r()] as const); return { bare: true, shape: [[[box[0], box[1]], [box[0] + box[2], box[1]], [box[0] + box[2], box[1] + box[3]]]], lines: (g, t, a) => { if (!a && !still) return; g.save(); if (!still) g.globalAlpha = a; all.forEach(([u, v, w, q], i) => { const y = box[1] + ((v * box[3] + t * speed * (0.6 + w * 0.8)) % box[3]), x = box[0] + ((u * box[2] + S(t * (0.7 + q) + i) * 16 + (kind === 'leaf' ? t * 9 : t * -7)) % box[2] + box[2]) % box[2], c = kind === 'leaf' ? t * (0.8 + q) + i : 0, k = z * (0.7 + w * 0.6); g.fillStyle = colors[i % colors.length]; if (kind === 'flake') { g.beginPath(); trace(g, oval(x, y, k * 0.62, k * 0.62, 9)); g.fill(); } else area(g, [[x - C(c) * k, y - S(c) * k], [x + S(c) * k * 0.5, y - C(c) * k * 0.5], [x + C(c) * k, y + S(c) * k], [x - S(c) * k * 0.5, y + C(c) * k * 0.5]], colors[i % colors.length]); }); g.restore(); } }; };
/** A closed eye, a mouth: enough for a stone, a mountain or the moon. */
export const asleep = (g: G, x: number, y: number, s: number, seed = 1): void => { for (const d of [-1, 1]) { ink(g, curve([[x + d * 20 * s, y - 3 * s], [x + d * 13 * s, y + 3 * s], [x + d * 6 * s, y - 2 * s]], false, 3), { w: 3 * s ** 0.5, seed, a: 0.4, b: 0.4 }); ink(g, curve([[x + d * 22 * s, y - 14 * s], [x + d * 13 * s, y - 18 * s], [x + d * 6 * s, y - 14 * s]], false, 3), { w: 2.2 * s ** 0.5, seed }); } ink(g, curve([[x - 7 * s, y + 18 * s], [x, y + 21 * s], [x + 8 * s, y + 17 * s]], false, 3), { w: 2.6 * s ** 0.5, seed }); };
/** A boulder with flat faces, light from the upper left. */
export function rock(f: string | undefined, p: readonly P[], seed: number, tone: [string, string] = ['#b7ad9b', '#7f776c'], face?: (g: G) => void): Piece {
  const q = curve(p, true, 7), xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0, r = rand(seed);
  const shade = curve([[x0 + w * 0.62, y0 - 5], [x0 + w * 0.7, y0 + h * 0.3], [x0 + w * 0.6, y0 + h * 0.62], [x0 + w * 0.66, y1 + 5], [x1 + 9, y1 + 5], [x1 + 9, y0 - 5]], true, 8), marks = Array.from({ length: 5 }, () => [x0 + w * (0.12 + r() * 0.7), y0 + h * (0.55 + r() * 0.36), r()] as const);
  return { f, shape: [q], right: (g) => { down(g, y0, y1, tone[0], mix(tone[0], tone[1], 0.4)); area(g, shade, tone[1]); }, lines: (g) => { rim(g, q, { w: 3.4, seed }); for (const [a, b, k] of marks) ink(g, [[a, b], [a + 8 + k * 10, b - 3 - k * 5]], { w: 1.8, seed: seed + k * 9 }); face?.(g); } };
}
/** Smoke rings of somebody who sleeps well. */
export const rings = (x: number, y: number, s: number): Piece => ({ bare: true, shape: [[[x - 60, y - 200], [x + 60, y - 200], [x, y]]], lines: (g, t, a) => { for (let i = 0; i < 4; i++) { const k = (i / 4 + (a ? t * 0.09 : 0)) % 1, z = (12 + 26 * k) * s, X = x + S(k * 5) * 12 * s, Y = y - k * 190 * s; g.save(); g.globalAlpha = Math.min(1, (1 - k) * 2.2, k * 9 + 0.15); area(g, [...oval(X, Y, z, z * 0.42, 34), ...oval(X, Y + 1, z * 0.66, z * 0.2, 34).reverse()], '#f7f1e2'); rim(g, oval(X, Y, z, z * 0.42, 34), { w: 2.2, seed: i }); rim(g, oval(X, Y + 1, z * 0.66, z * 0.2, 30), { w: 1.7, seed: i + 4 }); g.restore(); } } });

/** Water at night or in rain: short level strokes, longer and thicker towards us. */
export const ripples = (x0: number, x1: number, y0: number, y1: number, n: number, seed: number): readonly (readonly [number, number, number, number])[] => { const r = rand(seed); return Array.from({ length: n }, () => { const k = Math.pow(r(), 0.8), y = lerp(y0, y1, k); return [lerp(x0, x1, r()), y, lerp(14, 74, k) * (0.6 + r() * 0.7), r() * 9] as const; }); };
export const drawRipples = (g: G, all: ReturnType<typeof ripples>, t: number, a: number, color: string, w: number, off = 0, drift = 14): void => all.forEach(([x, y, l, s], i) => { const X = x + (a ? S(t * 0.7 + s) * drift * a : 0) + off, d = 1.6 + l * 0.03; ink(g, curve([[X - l / 2, y + d * 0.4], [X - l * 0.27, y - d * 0.8], [X, y + d * 0.35], [X + l * 0.25, y - d * 0.7], [X + l / 2, y + d * 0.3]], false, 3.5), { w: w * (0.6 + l * 0.012), seed: i, color, a: 0.05, b: 0.05 }); });
/** A paper umbrella seen from the side and a little from above: open, ribs, a red ring. */
export function umbrella(f: string | undefined, x: number, y: number, w: number, tilt: number, tone: [string, string, string] = ['#c0392b', '#f3e3c0', '#8f2a1f'], stick = 0): Piece[] {
  const R0 = (a: number, b: number, c?: number): P => [x + a * w * C(tilt) - b * w * S(tilt), y + a * w * S(tilt) + b * w * C(tilt), c], n = 9, edge: P[] = [], top = curve([R0(-0.5, 0.05, 1), R0(-0.36, -0.13), R0(-0.16, -0.24), R0(0, -0.29, 1), R0(0.16, -0.24), R0(0.36, -0.13), R0(0.5, 0.05, 1)], false, 7);
  for (let i = n; i >= 0; i--) { const k = i / n - 0.5; edge.push(R0(k, 0.05 + 0.055 * C(k * Math.PI), 1)); if (i) { const m = (i - 0.5) / n - 0.5; edge.push(R0(m, 0.03 + 0.055 * C(m * Math.PI))); } }
  const q: Poly = [...top, ...curve(edge, false, 6)], band = (a: number, b: number): Poly => { const at = (k: number, v: number): readonly [number, number] => { const e = R0(k, 0.05 + 0.055 * C(k * Math.PI)), t = R0(0, -0.29), u = 1 - v, bow = S(v * Math.PI) * 0.05 * w; return [lerp(t[0], e[0], v), lerp(t[1], e[1], v) - bow * (1 - u * 0.2)]; }; const o: Poly = []; for (let i = 0; i <= 20; i++) o.push(at(i / 20 - 0.5, a)); for (let i = 20; i >= 0; i--) o.push(at(i / 20 - 0.5, b)); return o; };
  const parts: Piece[] = []; if (stick) { const a = R0(0, 0.05), b = R0(0, 0.05 + stick); parts.push({ ...(f ? { f } : {}), shape: [[[a[0] - 3, a[1]], [a[0] + 3, a[1]], [b[0] + 3, b[1]], [b[0] - 3, b[1]]]], right: (g) => flat(g, '#8a6238'), lines: (g) => { ink(g, [[a[0] - 3, a[1]], [b[0] - 3, b[1]]], { w: 2.2 }); ink(g, [[a[0] + 3, a[1]], [b[0] + 3, b[1]]], { w: 2.2 }); } }); }
  parts.push({ ...(f ? { f } : {}), shape: [q], right: (g) => { flat(g, tone[0]); area(g, band(0.5, 0.74), tone[1]); area(g, band(0, 0.16), tone[2]); g.save(); g.globalAlpha = 0.28; area(g, [R0(0.1, -0.4), R0(0.6, -0.3), R0(0.6, 0.2), R0(0.22, 0.2)].map(([a, b]) => [a, b] as const), '#3a1c22'); g.restore(); },
    lines: (g) => { rim(g, q, { w: Math.max(1.8, w * 0.013), seed: x }); for (let i = 1; i < n; i++) { const k = i / n - 0.5, e = R0(k, 0.05 + 0.055 * C(k * Math.PI)), m = R0(k * 0.62, -0.14 + Math.abs(k) * 0.02), t = R0(0, -0.29); ink(g, curve([[t[0], t[1]], [m[0], m[1]], [e[0], e[1]]], false, 8), { w: Math.max(1.2, w * 0.007), seed: i, a: 0.5, b: 0.8 }); } const t = R0(0, -0.29), u = R0(0, -0.34); ink(g, [[t[0], t[1]], [u[0], u[1]]], { w: Math.max(3, w * 0.03), a: 0.9, b: 0.9 }); } });
  return parts;
}
/** Somebody in a straw coat and hat, seen from the side: the ferryman, or anybody in the rain. */
export function strawman(f: string | undefined, x: number, y: number, s: number, d = 1): Piece[] {
  const p = (a: number, b: number, c?: number): P => [x + a * s * d, y + b * s, c], coat = curve([p(-9, -62), p(-20, -40), p(-28, -14, 1), p(-20, -17), p(-15, -11, 1), p(-6, -16), p(0, -10, 1), p(8, -16), p(15, -10, 1), p(20, -16), p(27, -14, 1), p(20, -40), p(10, -62)], true, 4), hat = curve([p(0, -92, 1), p(16, -80), p(34, -63, 1), p(0, -58), p(-34, -63, 1), p(-16, -80)], true, 4), legs: Poly[] = [curve([p(-10, -14), p(-10, 0, 1), p(-1, 0, 1), p(-2, -14)], true, 4), curve([p(4, -14), p(5, 0, 1), p(14, 0, 1), p(13, -14)], true, 4)], head = oval(x + 1 * s * d, y - 62 * s, 10 * s, 10 * s, 18);
  const F = f ? { f } : {}; return [{ ...F, shape: legs, right: (g) => flat(g, '#3f5a78'), lines: (g) => legs.forEach((l) => rim(g, l, { w: 1.8 * s ** 0.5 })) }, { ...F, shape: [head], right: (g) => flat(g, '#dfb78c'), lines: (g) => rim(g, head, { w: 1.8 * s ** 0.5 }) },
    { ...F, shape: [coat], right: (g) => down(g, y - 62 * s, y - 10 * s, '#c99a4c', '#e3c077'), lines: (g) => { rim(g, coat, { w: 2.4 * s ** 0.5, seed: 3 }); for (let i = -4; i <= 4; i++) for (const k of [0, 1, 2]) ink(g, [p(i * (2.4 + k * 1.5), -56 + k * 14), p(i * (3.2 + k * 1.6), -46 + k * 14)], { w: 1.4 * s ** 0.5, seed: i + k }); } },
    { ...F, shape: [hat], right: (g) => down(g, y - 92 * s, y - 58 * s, '#a97c3c', '#dfc07a'), lines: (g) => { rim(g, hat, { w: 2.4 * s ** 0.5, seed: 8 }); for (const k of [-22, -11, 0, 11, 22]) ink(g, [p(k * 0.1, -88), p(k, -61)], { w: 1.2 * s ** 0.5, seed: k }); } }];
}
/** Stars, made with the back of the knife. */
export const stars = (g: G, x0: number, y0: number, w: number, h: number, n: number, seed: number, t: number, color = '#f6ecc9'): void => { const r = rand(seed); for (let i = 0; i < n; i++) { const z = 0.9 + r() * r() * 2.6, x = x0 + r() * w, y = y0 + r() * h, k = 0.6 + 0.4 * S(t * (1 + r() * 2) + i); g.fillStyle = color; g.globalAlpha = Math.max(0.2, k); g.beginPath(); trace(g, oval(x, y, z, z, 8)); g.fill(); } g.globalAlpha = 1; };

/**
 * A flower of fire: rays that bend under their own weight and end in sparks. k = 0..1: how far it has opened, 1..1.6: it hangs, sinks and goes out.
 * colors: rays outside, sparks, rays inside. line = only what the carver cut.
 */
export function burst(g: G, x: number, y: number, r: number, n: number, k: number, colors: readonly string[], line: boolean, seed: number): void {
  const q = rand(seed), o = Math.min(1, k), late = Math.max(0, k - 1), fall = r * (0.16 + late * 0.32); g.save(); g.globalAlpha *= Math.max(0, 1 - late * 1.5);
  for (let ring = 0; ring < 3; ring++) { const R0 = r * [1, 0.7, 0.4][ring] * Math.pow(o, 0.42), m = Math.round(n * [1, 0.8, 0.5][ring]);
    for (let i = 0; i < m; i++) {
      const a = ((i + ring * 0.5) / m) * 6.283 + (q() - 0.5) * 0.07, len = R0 * (0.86 + q() * 0.18), c = C(a), s = S(a), at = (u: number): readonly [number, number] => [x + c * len * u, y + s * len * u + fall * u * u * o]; if (line && (ring === 1 || i % 2)) continue;
      const from = ring === 2 ? 0.16 : ring ? 0.5 : 0.62, path: Poly = []; for (let j = 0; j <= 8; j++) path.push(at(lerp(from, 1, j / 8)));
      if (line) { ink(g, path, { w: 1.7, seed: i, a: 0.05, b: 0.7 }); const [u, v] = at(1.05); rim(g, oval(u, v, r * 0.017, r * 0.017, 8), { w: 1.2 }); continue; }
      ink(g, path, { w: ring ? 2.6 : 3.4, seed: i, color: colors[ring === 2 ? 2 : 0], a: 0.02, b: 0.8 }); if (!ring) ink(g, [at(0.2), at(0.38), at(0.54)], { w: 1.5, seed: i, color: colors[2], a: 0.02, b: 0.05 });
      const [u, v] = at(1.05), z = r * (ring ? 0.013 : 0.02) * (0.8 + q() * 0.5); area(g, [[u, v - z * 2], [u + z * 0.55, v - z * 0.55], [u + z * 2, v], [u + z * 0.55, v + z * 0.55], [u, v + z * 2], [u - z * 0.55, v + z * 0.55], [u - z * 2, v], [u - z * 0.55, v - z * 0.55]], colors[1]);
      if (!ring && i % 2) { const [d, e] = at(1.13); area(g, oval(d, e, z * 0.6, z * 0.6, 6), colors[0]); }
    } }
  if (!line) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; ink(g, [[x, y], [x + C(a) * r * 0.1, y + S(a) * r * 0.1]], { w: 3, color: colors[1], a: 0.9, b: 0.05 }); } g.restore();
}
/** A cat from behind, looking up. */
export function cat(f: string | undefined, x: number, y: number, s: number, tone: [string, string] = ['#e9e0cc', '#d9903c'], tail = 1): Piece[] {
  const p = (a: number, b: number, c?: number): P => [x + a * s, y + b * s, c], body = curve([p(-20, 0, 1), p(-25, -18), p(-17, -40), p(0, -48), p(17, -40), p(25, -18), p(20, 0, 1), p(0, 3)], true, 4), head = curve([p(-17, -50), p(-20, -66), p(-19, -80, 1), p(-9, -72), p(9, -72), p(19, -80, 1), p(20, -66), p(17, -50), p(0, -43)], true, 4), F = f ? { f } : {};
  const spots: Poly[] = [curve([p(-14, -44), p(4, -46), p(6, -30), p(-10, -26)], true, 4), curve([p(6, -20), p(24, -22), p(22, -2), p(8, -4)], true, 4), curve([p(2, -72), p(20, -80), p(20, -62), p(6, -60)], true, 4)];
  return [{ ...F, shape: [curve([p(tail * 16, -8), p(tail * 34, -6), p(tail * 46, -20), p(tail * 42, -34), p(tail * 48, -32), p(tail * 54, -18), p(tail * 40, 2), p(tail * 16, 2)], true, 4)], right: (g) => flat(g, tone[1]), lines(g) { rim(g, this.shape[0], { w: 2 * s ** 0.5 }); } },
    { ...F, shape: [body], right: (g) => { flat(g, tone[0]); area(g, spots[0], tone[1]); area(g, spots[1], '#3b3136'); }, lines: (g) => { rim(g, body, { w: 2.4 * s ** 0.5, seed: 2 }); ink(g, curve([p(0, -44), p(1, -24), p(0, -8)], false, 4), { w: 1.2 * s ** 0.5 }); } },
    { ...F, shape: [head], right: (g) => { flat(g, tone[0]); area(g, spots[2], tone[1]); }, lines: (g) => { rim(g, head, { w: 2.4 * s ** 0.5, seed: 5 }); for (const d of [-1, 1]) ink(g, [p(d * 19, -60), p(d * 31, -64)], { w: 1.1 * s ** 0.5 }); for (const d of [-1, 1]) ink(g, [p(d * 19, -57), p(d * 31, -57)], { w: 1.1 * s ** 0.5 }); } }];
}
/** A paper lantern on a stick or a string. */
export function lantern(f: string | undefined, x: number, y: number, s: number, tone: [string, string] = ['#f7dc8c', '#ee9a3f'], glow = 0): Piece {
  const q = curve([[x - 11 * s, y - 16 * s], [x - 16 * s, y], [x - 11 * s, y + 16 * s], [x + 11 * s, y + 16 * s], [x + 16 * s, y], [x + 11 * s, y - 16 * s]], true, 4); return { ...(f ? { f } : {}), shape: [q], right: (g, t) => { down(g, y - 16 * s, y + 16 * s, tone[0], tone[1]); void t; }, lines: (g, t, a) => { if (glow && a) { const h = g.createRadialGradient(x, y, 4, x, y, glow); h.addColorStop(0, `rgba(250,206,110,${0.5 * a})`); h.addColorStop(1, 'rgba(250,206,110,0)'); area(g, oval(x, y, glow, glow, 24), h); } rim(g, q, { w: 2 * s ** 0.5 }); for (const k of [-8, 0, 8]) ink(g, curve([[x - 14 * s, y + k * s - 1], [x, y + k * s + 2 * s], [x + 14 * s, y + k * s - 1]], false, 5), { w: 1.1 * s ** 0.5 }); area(g, [[x - 9 * s, y - 20 * s], [x + 9 * s, y - 20 * s], [x + 9 * s, y - 16 * s], [x - 9 * s, y - 16 * s]], SUMI); area(g, [[x - 9 * s, y + 16 * s], [x + 9 * s, y + 16 * s], [x + 9 * s, y + 20 * s], [x - 9 * s, y + 20 * s]], SUMI); } };
}

/** The other side, seen through rain or night: roofs, trees and one tower in a single tone. lit = windows. */
export function farBank(f: string | undefined, y: number, base: number, seed: number, tone: [string, string], lit = 0, tower = -1): Piece {
  const r = rand(seed), top: P[] = [[20, y + 6, 1]], win: (readonly [number, number, number])[] = []; let x = 20;
  while (x < 1180) { const k = r(); if (tower > 0 && x > tower && x < tower + 60) { for (let i = 0; i < 4; i++) { const w = 23 - i * 3.6, t = y - 8 - i * 15; top.push([tower + 34 - w, t, 1], [tower + 34 - w * 0.55, t - 6, 1], [tower + 34 - w * 0.55, t - 15, 1]); } top.push([tower + 33, y - 80, 1], [tower + 35, y - 80, 1]); for (let i = 3; i >= 0; i--) { const w = 23 - i * 3.6, t = y - 8 - i * 15; top.push([tower + 34 + w * 0.55, t - 15, 1], [tower + 34 + w * 0.55, t - 6, 1], [tower + 34 + w, t, 1]); } x = tower + 72; continue; }
    if (k < 0.5) { const w = 34 + r() * 40, h = 9 + r() * 9; top.push([x, y + 4, 1], [x + w * 0.2, y - h * 0.8], [x + w * 0.28, y - h, 1], [x + w * 0.72, y - h, 1], [x + w * 0.8, y - h * 0.8], [x + w, y + 4, 1]); if (lit) for (let i = 0; i < 2; i++) win.push([x + w * (0.3 + i * 0.32), y + 7, r()]); x += w + r() * 8; }
    else { const w = 22 + r() * 46, h = 12 + r() * 24, n = Math.max(2, Math.round(w / 13)); for (let i = 0; i <= n; i++) { const u = i / n, v = y - h * Math.sin(Math.PI * lerp(0.08, 0.92, u)) ** 0.7; if (i) top.push([x + w * (u - 0.5 / n), v - 5]); top.push([x + w * u, v, 1]); } x += w + r() * 5; } }
  const q: Poly = [...curve([...top, [1190, y + 6, 1]], false, 5), [1190, base], [20, base]];
  return { ...(f ? { f } : {}), shape: [q], right: (g, t) => { down(g, y - 40, base, tone[0], tone[1]); for (const [a, b, k] of win) { g.fillStyle = `rgba(248,206,116,${0.55 + 0.4 * S(t * 1.2 + k * 9)})`; g.fillRect(a, b, 4.5, 6); } }, lines: (g) => ink(g, q.slice(0, -2), { w: 1.5, seed, wob: 0.2, a: 1, b: 1 }) };
}
