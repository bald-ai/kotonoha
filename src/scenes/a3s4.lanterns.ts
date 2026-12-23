/**
 * III-4, the lamps that belong to places: paper lanterns at the stalls and the arch, candles on the tables, windows of the town, stars, and the
 * three strings of bulbs that run to the tree. All of them hang in the groups of a3s4.lamps.ts, so a whole place comes on with one number.
 */
import { curve, Geo, lerp, rng, TAU, type Col, type Part, type V3 } from '../kit/geo';
import { byArch, C, P } from './a3s4.plan';
import { G, type Lights } from './a3s4.lamps';
import { land, onArch, onMoka, onStall, onWords, stallYaw, TABLE_Y, toWorld, TOWN } from './a3s4.town';
import { skirt } from './a3s4.tree';

/** A paper lantern: ribs, a dark ring above and below, a loop. */
function lantern(g: Geo, L: Lights, at: V3, r: number, h: number, color: Col, group: number, t: number, word: number, o: { box?: boolean; glow?: number } = {}): void {
  const w = L.paper; w.paint({ kind: 'paper', line: 'normal', word });
  const p: Part = o.box ? w.box(r * 1.7, h, r * 1.7, { color, kind: 'paper', word, bevel: 0.01 }).move(0, -h / 2, 0) : w.lathe([[r * 0.55, -h / 2], [r * 0.88, -h * 0.33], [r, 0], [r * 0.88, h * 0.33], [r * 0.55, h / 2]], { sides: 12, color, kind: 'paper', word, crease: 80 });
  L.mark(p, group, t).move(at[0], at[1], at[2]);
  for (const s of [-1, 1]) g.cyl(r * 0.58, r * 0.58, h * 0.09, { sides: 10, color: '#2a211f', kind: 'wood', word }).move(at[0], at[1] + (s * h) / 2 - h * 0.045, at[2]);
  g.rod([at[0], at[1] + h * 0.52, at[2]], [at[0], at[1] + h * 0.52 + 0.16, at[2]], 0.008, { color: '#2a211f', word, line: 'thin' });
  L.glow(at, (o.glow ?? 3.4) * r, color, group, t);
}
const q4 = (w: Geo, a: V3, b: V3, c: V3, d: V3, color: Col, word: number): Part => w.quad(a, b, c, d, { color, kind: 'paper', word, line: 'thin' });

/** `rank[i]` = the place of stall i when one walks the row from the left. */
export function lanterns(g: Geo, L: Lights, n: number, rank: readonly number[]): void {
  const w = L.paper, r = rng(12);
  // ── the arch: two big ones, and a row of small ones along the low wall
  for (const s of [-1, 1]) { lantern(g, L, onArch(s * 2.67, 1.98, 0.50), 0.23, 0.54, '#ff8fb8', G.arch, 0, C.arch); g.rod(onArch(s * 2.67, 2.42, 0.16), onArch(s * 2.67, 2.42, 0.53), 0.02, { color: '#3d3f4a', kind: 'metal', word: C.arch }); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.bulb(onArch(s * (3.45 + i * 0.95), 1.2 - 0.1 * (i % 2), 0.02), G.arch, { t: 0.1 + i * 0.2, size: 0.085, color: i % 2 ? '#ffd98c' : '#ff9ec2', word: C.arch, glow: 0.4 });
  // ── the little stalls
  const hues = ['#ffb45c', '#ffd28a', '#ff9a6a', '#ffc46a', '#ffd9a0', '#ff9f8a'];
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) lantern(g, L, onStall(i, [s * 1.12, 1.98, 1.22]), 0.125, 0.30, hues[(i + (s > 0 ? 3 : 0)) % 6], G.stalls, rank[i] / Math.max(1, n), C.stalls);
  // ── Moka: four under the eaves, one in the kitchen
  for (const [i, x] of [-2.98, 2.98].entries()) lantern(g, L, onMoka([x, 2.52, 1.70]), 0.15, 0.36, i % 2 ? '#ffd28a' : '#ff9e5c', G.moka, i / 2, C.moka);
  for (const [i, x] of [1.75, 2.4].entries()) lantern(g, L, onMoka([x, 2.36, 0.2]), 0.14, 0.34, i ? '#ff9e5c' : '#ffd28a', G.moka, 0.5 + i / 4, C.moka);
  // ── the word stall: long narrow ones, like scrolls
  for (const [i, x] of [-1.98, 1.98].entries()) lantern(g, L, onWords([x, 2.62, 1.46]), 0.105, 0.62, i ? '#ffd9a0' : '#ffb870', G.words, i / 2, C.words, { box: true });
  // ── a candle in a glass on every table
  for (const [t, group, word] of [['A', G.tabA, C.tabA], ['B', G.tabB, C.tabB], ['C', G.tabC, C.tabC], ['D', G.tabD, C.tabD]] as const) {
    const p = P[t], y = land(p[0], p[2]) + TABLE_Y[t], at: V3 = [p[0] + (t === 'C' ? -0.42 : 0.02), y, p[2] + (t === 'C' ? 0.12 : -0.02)];
    w.paint({ kind: 'paper', line: 'thin', word }); L.mark(w.lathe([[0.05, 0], [0.066, 0.02], [0.07, 0.10], [0.06, 0.13]], { sides: 10, color: '#ffcf80', kind: 'paper', word }), group).move(...at); L.glow([at[0], at[1] + 0.08, at[2]], 0.46, '#ffb455', group); L.glow([at[0], at[1] + 0.08, at[2]], 1.5, '#a85a20', group);
  }
  // ── the heart in the door of the hut
  { const k = (x: number, y: number, z: number): V3 => toWorld([P.hut[0], land(P.hut[0], P.hut[2]), P.hut[2]], P.hutYaw, [x, y, z]); w.paint({ kind: 'paper', line: 'thin', word: C.hut }); L.mark(q4(w, k(-0.2, 1.44, 0.565), k(0.2, 1.44, 0.565), k(0.2, 1.82, 0.565), k(-0.2, 1.82, 0.565), '#ffcf80', C.hut), G.hut); L.glow(k(0, 1.64, 0.75), 0.42, '#ffb455', G.hut); }
  // ── lamps on the way up to the summit: they come on one after the other
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const q = i * 2.8, at = toWorld(P.stairs, -0.2, [s * 1.5 + q * 0.16, q * 0.27 + 1.62, -q * 0.5]); lantern(g, L, at, 0.14, 0.32, '#ffd9a0', G.stairs, i / 6, C.stairs, { glow: 5 }); }

  // ── the town: small warm windows, near ones first
  w.paint({ kind: 'paper', line: 'thin', word: C.town });
  const far = Math.max(1, ...TOWN.map((h) => h.row));
  for (const h of TOWN) { // from up here one sees roofs: so the light is in the gables, and in small windows between the snow on the roof
    const c = Math.cos(h.yaw), s = Math.sin(h.yaw), at = (x: number, y: number, d: number): V3 => [h.at[0] + (x * c + d * s) * h.s, h.at[1] + y * h.sy, h.at[2] + (-x * s + d * c) * h.s], col = r.pick(['#ffca70', '#ffb455', '#ffdc9a', '#ff9e5c']), t = (h.row + r()) / (far + 1);
    if (r.chance(0.12)) continue;
    if (h.side) { const n = r.chance(0.4) ? 2 : 1; for (let i = 0; i < n; i++) { const x = n === 2 ? -0.62 + i * 1.24 : r.range(-0.4, 0.4), P0 = (q: number, u: number): V3 => at(x + q * 0.27, 3.65 - u * 1.62 + 0.17, u * 2.15); L.mark(q4(w, P0(-1, 0.66), P0(1, 0.66), P0(1, 0.36), P0(-1, 0.36), col, C.town), G.town, t); } L.glow(at(0, 2.9, 1.7), 1.25 * h.s, '#c8762c', G.town, t); } else {
      for (const x of [-0.24, 0.24]) L.mark(q4(w, at(x - 0.19, 2.22, 1.45), at(x + 0.19, 2.22, 1.45), at(x + 0.19, 2.74, 1.45), at(x - 0.19, 2.74, 1.45), col, C.town), G.town, t); L.glow(at(0, 2.45, 1.7), 1.2 * h.s, '#c8762c', G.town, t); }
  }
  // ── stars
  for (let i = 0; i < 170; i++) { const x = r.range(-78, 78), y = 6 + Math.pow(r(), 0.8) * 56; L.glow([x, y, -138], r.range(0.16, 0.34) * (r.chance(0.08) ? 2.1 : 1), r.pick(['#dfe9ff', '#ffffff', '#ffe9c8', '#c4d4ff']), G.sky, r() * 0.98); }
}

/** Three strings of paper bulbs, every one of them ends in the tree. */
export function strings(g: Geo, L: Lights): void {
  const foot = (a: number, y: number): V3 => { const q = skirt(y) - 0.05; return [P.tree[0] + Math.sin(a) * q, y, P.tree[2] + Math.cos(a) * q]; }, hues = ['#ffcf7a', '#ff9e63', '#ffe0a0', '#ffb455'];
  const hang = (pts: readonly V3[], sag: number, n: number, group: number, word: number, t0 = 0): void => {
    const line: V3[] = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], last = i + 2 === pts.length, len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = Math.max(4, Math.round(len * 2.2)), sg = last ? sag * Math.min(1, len / 5) : 0.12; for (let k = i ? 1 : 0; k <= m; k++) { const u = k / m; line.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sg, lerp(a[2], b[2], u)]); } }
    g.tube(line, 0.017, { sides: 4, color: '#3d3f4a', word, line: 'thin' });
    const at: number[] = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2])); const total = at[at.length - 1];
    for (let i = 0; i < n; i++) { const d = ((i + 0.5) / n) * total; let j = 1; while (at[j] < d) j++; const u = (d - at[j - 1]) / (at[j] - at[j - 1]), p: V3 = [lerp(line[j - 1][0], line[j][0], u), lerp(line[j - 1][1], line[j][1], u) - 0.115, lerp(line[j - 1][2], line[j][2], u)]; L.bulb(p, group, { t: t0 + ((i + 0.5) / n) * (1 - t0), size: 0.105, color: hues[i % 4], word, glow: 0.62 }); }
  };
  for (const s of [-1, 1]) hang([[s * 10.3, P.terrace + 3.45, -7.2], [s * 7.25, P.terrace + 3.62, -7.35], [s * 4.9, P.terrace + 3.62, -7.4], foot(s * 1.35, 4.75)], 0.55, 14, G.strStalls, C.stalls);
  hang([onMoka([-3.0, 4.02, 1.74]), onMoka([3.0, 4.02, 1.74]), foot(-0.78, 3.15)], 0.62, 18, G.strMoka, C.moka);
  hang([onWords([2.05, 3.66, 1.5]), onWords([-2.0, 3.66, 1.5]), foot(0.78, 3.15)], 0.55, 14, G.strWords, C.words);
}
void curve; void TAU; void byArch; void stallYaw;
