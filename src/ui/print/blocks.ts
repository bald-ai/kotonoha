/**
 * The colour blocks: a piece of cherry wood with a carved picture. Each prints its own colour and its own old pattern (waves, scales, hemp leaves,
 * plovers …), wherever she presses it. The proper colour of a field is drawn by its sheet; this is what comes when she wants it otherwise.
 */
import { area, curve, oval, rand, rgba, trace, wipe, type G, type Poly } from './pen';

export type BlockId = '山' | '川' | '木' | '日' | '月' | '火' | '人' | '石' | '花' | '雪' | '夜' | '鳥' | '雨' | '紙' | '手' | 'umbrella' | 'turtle' | 'bridge' | 'cat' | 'coffee' | 'piano' | 'hotel';
export interface Box { x: number; y: number; w: number; h: number }
export interface Block { /** Ink on the wood. */ tint: string; print(g: G, b: Box, t: number): void }
const rows = (b: Box, dx: number, dy: number, fn: (x: number, y: number, i: number, j: number) => void): void => { const x0 = Math.floor(b.x / dx) - 1, y0 = Math.floor(b.y / dy) - 1; for (let j = y0; j * dy < b.y + b.h + dy; j++) for (let i = x0; i * dx < b.x + b.w + dx; i++) fn(i * dx + (j & 1 ? dx / 2 : 0), j * dy, i, j); };
const hair = (g: G, p: Poly, w: number, c: string): void => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); trace(g, p, false); g.stroke(); };
const wash = (g: G, b: Box, a: string, c: string): void => wipe(g, 0, b.y, 0, b.y + b.h, [0, a], [0.55, c], [1, c]);
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2;

export const BLOCKS: Readonly<Record<BlockId, Block>> = {
  // waves, scale upon scale
  川: { tint: '#2c5f86', print(g, b, t) { wash(g, b, '#2c5f86', '#7fa9b8'); rows(b, 44, 15, (x, y) => { const q = y + S(t * 1.6 + x * 0.02) * 2; area(g, oval(x, q, 22, 22, 18, Math.PI, TAU), '#5d90a9'); for (const r of [21, 14.5, 8]) hair(g, oval(x, q, r, r, 14, Math.PI, TAU), 1.7, '#eaf0e6'); }); } },
  // fish scales, three-cornered: a mountain, and a mountain
  山: { tint: '#3f6f8c', print(g, b) { wash(g, b, '#7f9fb0', '#b9c9c6'); rows(b, 36, 31, (x, y) => area(g, [[x - 18, y + 31], [x, y], [x + 18, y + 31]], '#40708c')); } },
  // hemp leaves: six rhombs around every point
  木: { tint: '#5d7a3a', print(g, b) { wash(g, b, '#8a9a4a', '#a9ae62'); const s = 30, h = s * 0.866; rows(b, s * 2, h * 2, (x, y) => { for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + Math.PI / 6, u = a + Math.PI / 6, v = a - Math.PI / 6, X = x + C(a) * s * 1.15, Y = y + S(a) * s * 1.15; hair(g, [[x, y], [X, Y]], 1.6, '#3f5529'); hair(g, [[x + C(u) * s * 0.66, y + S(u) * s * 0.66], [X, Y], [x + C(v) * s * 0.66, y + S(v) * s * 0.66], [x, y]], 1.3, '#3f5529'); } }); } },
  // rays, as on a festival flag
  日: { tint: '#e08a2e', print(g, b) { wash(g, b, '#f0b95a', '#f6d88f'); const x = b.x + b.w / 2, y = b.y + b.h / 2, r = Math.hypot(b.w, b.h); for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, d = Math.PI / 32; area(g, [[x, y], [x + C(a - d) * r, y + S(a - d) * r], [x + C(a + d) * r, y + S(a + d) * r]], '#df7a2c'); } area(g, oval(x, y, Math.min(b.w, b.h, 160) * 0.26), '#cf4a24'); } },
  // the moon on every evening of the month
  月: { tint: '#c9b26a', print(g, b) { wash(g, b, '#51608a', '#8f97b4'); rows(b, 58, 44, (x, y, i, j) => { const k = ((i + j * 2) % 5 + 5) % 5; area(g, oval(x, y, 15), '#f1e3ac'); if (k) area(g, oval(x + (k - 2.5) * 6, y - 2, 14.5), '#6e7a9f'); }); } },
  // flames, one behind the other
  火: { tint: '#cf4a24', print(g, b, t) { wash(g, b, '#f2b04c', '#e2642c'); rows(b, 42, 34, (x, y, i) => { const s = S(t * 5 + i * 2.1) * 3; area(g, curve([[x - 17, y + 40], [x - 16, y + 18], [x - 5 + s, y + 8], [x - 2 + s * 1.6, y - 12, 1], [x + 7 + s, y + 8], [x + 17, y + 20], [x + 16, y + 40]], false, 6), '#d8472a'); area(g, curve([[x - 8, y + 40], [x - 7, y + 26], [x + s * 0.7, y + 12, 1], [x + 8, y + 27], [x + 8, y + 40]], false, 6), '#f6c25b'); }); } },
  // stripes of her coat, with little crosses in the weave
  人: { tint: '#c98a3a', print(g, b) { wash(g, b, '#e3bd78', '#e8cb91'); for (let x = Math.floor(b.x / 26) * 26; x < b.x + b.w; x += 26) { hair(g, [[x, b.y - 5], [x + 1, b.y + b.h + 5]], 4.5, '#8c4a2c'); hair(g, [[x + 7, b.y - 5], [x + 7, b.y + b.h + 5]], 1.4, '#8c4a2c'); } rows(b, 52, 38, (x, y) => { const c = '#f7ecd2'; hair(g, [[x + 12, y], [x + 22, y]], 2.4, c); hair(g, [[x + 17, y - 5], [x + 17, y + 5]], 2.4, c); }); } },
  // paving stones
  石: { tint: '#77706a', print(g, b) { wash(g, b, '#b8b0a2', '#cfc8b8'); rows(b, 56, 28, (x, y) => { g.fillStyle = '#8a8379'; g.fillRect(x, y, 28, 28); }); } },
  花: { tint: '#d77f92', print(g, b, t) { wash(g, b, '#e8a7ae', '#f4d3cd'); const r = rand(5); rows(b, 74, 58, (x, y, i, j) => { const X = x + S(t + i + j) * 3, q = 15 + r() * 5, a0 = r() * 3; for (let k = 0; k < 5; k++) { const a = a0 + (k * TAU) / 5; area(g, curve([[X, y], [X + C(a - 0.42) * q, y + S(a - 0.42) * q], [X + C(a) * q * 1.02, y + S(a) * q * 1.02, 1], [X + C(a + 0.42) * q, y + S(a + 0.42) * q]], true, 5), '#fdf3ea'); } area(g, oval(X, y, 3.2), '#c9566c'); }); } },
  // snow rings
  雪: { tint: '#9db4c0', print(g, b) { wash(g, b, '#8fa9b8', '#cfdadb'); rows(b, 78, 60, (x, y, i, j) => { const q = 15 + (((i * 7 + j * 5) % 4) + 4) % 4 * 3.5; area(g, curve(Array.from({ length: 6 }, (_, k) => { const a = (k * Math.PI) / 3; return [[x + C(a) * q * 1.16, y + S(a) * q * 1.16], [x + C(a + 0.52) * q * 0.86, y + S(a + 0.52) * q * 0.86]] as const; }).flat(), true, 5), '#fbfaf3'); }); } },
  夜: { tint: '#24304f', print(g, b, t) { wash(g, b, '#1d2742', '#3a4a72'); const r = rand(9); rows(b, 46, 40, (x, y, i) => { const X = x + r() * 26, Y = y + r() * 24, q = 1.4 + r() * 2.4; area(g, oval(X, Y, q, q, 10), rgba('#f8ecc4', 0.65 + 0.35 * S(t * 2 + i * 1.3 + Y))); }); } },
  // plovers over the waves
  鳥: { tint: '#5f8f94', print(g, b, t) { wash(g, b, '#7fb0ae', '#c6d9cc'); rows(b, 70, 46, (x, y, i) => { const f = S(t * 6 + i) * 3; area(g, curve([[x - 17, y + 2], [x - 6, y - 7], [x + 8, y - 6], [x + 17, y - 1, 1], [x + 9, y + 6], [x - 5, y + 8]], true, 5), '#fbf6e6'); area(g, curve([[x - 3, y - 4], [x - 9, y - 17 - f, 1], [x + 7, y - 5]], true, 5), '#fbf6e6'); }); } },
  雨: { tint: '#5a7690', print(g, b, t) { wash(g, b, '#6d8aa0', '#a9bcc2'); const r = rand(3), n = Math.min(500, (b.w * b.h) / 900); for (let i = 0; i < n; i++) { const x = b.x + r() * b.w, y = b.y + ((r() * b.h + t * 260) % (b.h + 40)) - 20, l = 26 + r() * 34; hair(g, [[x, y], [x - l * 0.16, y + l]], 1.5, '#eef2ea'); } } },
  紙: { tint: '#efe3c6', print(g, b) { wash(g, b, '#efe0bd', '#f7efda'); rows(b, 60, 60, (x, y) => { area(g, [[x, y], [x + 30, y], [x, y + 30]], '#e2cfa3'); area(g, [[x + 30, y + 30], [x + 60, y + 30], [x + 30, y + 60]], '#e2cfa3'); }); } },
  手: { tint: '#b98a68', print(g, b) { wash(g, b, '#e6cdb0', '#f1dfc6'); rows(b, 64, 58, (x, y) => { for (const [dx, dy, l] of [[-9, 0, 15], [-3, -4, 18], [3, -4, 18], [9, -1, 15]] as const) hair(g, [[x + dx, y], [x + dx * 1.25, y + dy - l]], 5, '#b98a68'); area(g, oval(x, y + 5, 13, 12, 18), '#b98a68'); hair(g, [[x - 11, y + 6], [x - 21, y - 3]], 5, '#b98a68'); }); } },
  // paper umbrellas from above
  umbrella: { tint: '#c0392b', print(g, b) { wash(g, b, '#efe0c0', '#f5ead2'); rows(b, 58, 50, (x, y, i, j) => { const c = ((i + j) % 2 + 2) % 2 ? '#c0392b' : '#3d5f80'; area(g, oval(x, y, 25, 25, 12), c); area(g, [...oval(x, y, 17.5, 17.5, 24), ...oval(x, y, 11, 11, 24).reverse()], '#f5ead2'); for (let k = 0; k < 12; k++) { const a = (k * TAU) / 12; hair(g, [[x, y], [x + C(a) * 25, y + S(a) * 25]], 0.9, '#3a2a28'); } }); } },
  // tortoiseshell: long life, and a hard hat
  turtle: { tint: '#5f7d52', print(g, b) { wash(g, b, '#a9b27a', '#c4c794'); rows(b, 52, 45, (x, y) => { for (const [r, w] of [[28, 2.6], [18, 1.8], [8, 1.4]] as const) { const q = oval(x, y, r, r, 6, Math.PI / 6, TAU + Math.PI / 6); hair(g, q, w, '#55683f'); } }); } },
  bridge: { tint: '#c4452b', print(g, b) { wash(g, b, '#e08a5c', '#ecb184'); rows(b, 86, 40, (x, y) => { hair(g, oval(x, y + 30, 40, 26, 18, Math.PI * 1.08, Math.PI * 1.92), 6, '#c4452b'); hair(g, oval(x, y + 20, 40, 26, 18, Math.PI * 1.08, Math.PI * 1.92), 2.4, '#c4452b'); for (const k of [-24, -8, 8, 24]) hair(g, [[x + k, y + 9 + Math.abs(k) * 0.35 - 14], [x + k, y + 9 + Math.abs(k) * 0.35]], 2.4, '#c4452b'); }); } },
  // paw prints, going everywhere
  cat: { tint: '#4b4048', print(g, b) { wash(g, b, '#e9dcc0', '#f2e8d2'); const r = rand(12); rows(b, 56, 50, (x, y) => { const a = (r() - 0.5) * 1.2, p = (dx: number, dy: number): readonly [number, number] => [x + dx * C(a) - dy * S(a), y + dx * S(a) + dy * C(a)]; const m = p(0, 5); area(g, oval(m[0], m[1], 8, 6.5, 14), '#4b4048'); for (const [dx, dy] of [[-9, -3], [-3.6, -8], [3.6, -8], [9, -3]] as const) { const q = p(dx, dy); area(g, oval(q[0], q[1], 3.1, 3.8, 10), '#4b4048'); } }); } },
  coffee: { tint: '#6f4630', print(g, b) { wash(g, b, '#c79f74', '#dfc29a'); rows(b, 40, 34, (x, y, i, j) => { const a = (((i * 5 + j * 3) % 4) - 1.5) * 0.7, p = (dx: number, dy: number): readonly [number, number] => [x + dx * C(a) - dy * S(a), y + dx * S(a) + dy * C(a)]; area(g, oval(0, 0, 13, 9, 18).map(([u, v]) => p(u, v)), '#6f4630'); hair(g, [p(-12, 0), p(-4, 2), p(4, -2), p(12, 0)], 1.8, '#dfc29a'); }); } },
  piano: { tint: '#33303a', print(g, b) { for (let y = Math.floor(b.y / 96) * 96; y < b.y + b.h; y += 96) for (let x = Math.floor(b.x / 154) * 154; x < b.x + b.w; x += 22) { g.fillStyle = '#f7f1e2'; g.fillRect(x, y, 22, 96); hair(g, [[x, y], [x, y + 96]], 1.6, '#33303a'); const k = ((Math.round(x / 22) % 7) + 7) % 7; if (k !== 0 && k !== 3) { g.fillStyle = '#33303a'; g.fillRect(x - 7, y, 14, 58); } } } },
  // windows, a few with somebody still awake
  hotel: { tint: '#8a5a78', print(g, b, t) { wash(g, b, '#6d5a78', '#8f7a94'); rows(b, 38, 46, (x, y, i, j) => { const on = ((i * 7 + j * 11) % 5 + 5) % 5 < 2; g.fillStyle = on ? rgba('#f7d27a', 0.8 + 0.2 * S(t * 2 + i)) : '#40354f'; g.fillRect(x, y, 20, 28); hair(g, [[x + 10, y], [x + 10, y + 28]], 1.6, '#e9dcc4'); hair(g, [[x, y + 13], [x + 20, y + 13]], 1.6, '#e9dcc4'); }); } },
};
