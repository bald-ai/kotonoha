/**
 * What the picture cards do: every card unfolds one layer of paper behind the actors. 木 is a tree, 森 a whole wood four layers deep, 夜 is dark.
 * Cut out like the puppets, one sheet for the land and one for the sky, so all of it together is two draw calls and the things that fall.
 *
 *   const set = await Scenery.cut(material, onCut);  set.show(['森', '夜']);  set.update(dt);
 */
import type { WorldMaterialOptions } from '../../core/materials';
import type { V2 } from '../../kit/geo';
import { C } from './cast';
import { Cut, type CutDef, type Deco, type Piece } from './cut';
import { arc, brush, burst, flipX, open, oval, shift, smooth, type Pt } from './paper';

const S = Math.sin, z = (m: number): number => Math.round(m / 0.014);
const GREEN = '#3f8a6c', GREEN2 = '#5ea77f', DARKGREEN = '#2c6457', FARGREEN = '#7fb0a4', SNOW = '#f7f9fb', NIGHTBLUE = '#7fa0c6';

/** A cloud of leaves: a bumpy oval with three strokes on it. */
const crown = (cx: number, cy: number, rx: number, ry: number, n: number, seed: number): V2[] => smooth(Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * Math.PI * 2, r = 1 + 0.10 * S(i * 2.4 + seed) + (i & 1 ? 0.05 : -0.05); return [cx + Math.cos(a) * rx * r, cy + S(a) * ry * r]; }), 0.10);
const tufts = (cx: number, cy: number, rx: number, ry: number, c: string): Deco[] => [[-0.45, 0.25, 0.34], [0.25, 0.42, 0.40], [0.05, -0.12, 0.46], [-0.35, -0.42, 0.28], [0.52, -0.28, 0.28]].map(([x, y, w]) => ({ p: arc(cx + x * rx, cy + y * ry, w * rx, 25, 155, 0.045, w * ry * 0.7), c }));
/** One tree, about 3.3 m high, standing like the sign 木: a trunk, one long arm to each side. */
function tree(id: string, at: V2, depth: number, k: number, flip: boolean, cols: readonly [string, string, string]): Piece[] {
  const f = (p: V2[]): V2[] => (flip ? flipX(p) : p).map(([a, b]) => [at[0] + a * k, at[1] + b * k] as const), d = (p: V2[], c: string): Deco => ({ p: f(p), c });
  const trunk = smooth([[-0.30, 0, 1], [-0.17, 0.35], [-0.12, 1.0], [-0.55, 1.45], [-0.95, 1.62, 1], [-0.50, 1.62], [-0.10, 1.42], [-0.04, 2.1, 1], [0.12, 2.1, 1], [0.13, 1.30], [0.52, 1.60], [0.98, 1.88, 1], [0.60, 1.46], [0.16, 0.98], [0.20, 0.35], [0.36, 0, 1]], 0.12);
  return [
    { id, z: z(depth), at, p: f(trunk), c: C.brown, part: 0, deco: [d(brush([[0.02, 0.2], [0.05, 0.7], [0.0, 1.2]], 0.04), C.barkPale)] },
    { id: `${id}L`, on: id, z: z(depth) + 1, at: [at[0] + (flip ? 1 : -1) * 0.85 * k, at[1] + 1.7 * k], p: f(crown(-1.0, 1.86, 0.78, 0.44, 10, 1)), c: cols[1], part: 1, deco: tufts(-1.0, 1.86, 0.78, 0.44, cols[2]).map((q) => ({ p: f(q.p as V2[]), c: q.c })) },
    { id: `${id}R`, on: id, z: z(depth) + 2, at: [at[0] + (flip ? -1 : 1) * 0.9 * k, at[1] + 1.9 * k], p: f(crown(1.02, 2.10, 0.80, 0.46, 10, 2.2)), c: cols[1], part: 2, deco: tufts(1.02, 2.10, 0.80, 0.46, cols[2]).map((q) => ({ p: f(q.p as V2[]), c: q.c })) },
    { id: `${id}T`, on: id, z: z(depth) + 3, at: [at[0], at[1] + 2.0 * k], p: f(crown(0.05, 2.66, 1.06, 0.66, 13, 0.4)), c: cols[0], part: 3, deco: tufts(0.05, 2.66, 1.06, 0.66, cols[2]).map((q) => ({ p: f(q.p as V2[]), c: q.c })) },
  ];
}
/** Where a tree belongs: only its outline, in dashes, pencilled on the back wall. `at` and `k` as in tree(). */
function planned(id: string, at: V2, k: number, flip: boolean, part: 0 | 1 | 2): Piece {
  const oval3 = [[-1.0, 1.86, 0.78, 0.44], [1.02, 2.10, 0.80, 0.46], [0.05, 2.66, 1.06, 0.66]] as const, within = (x: number, y: number, not: number): boolean => oval3.some(([cx, cy, rx, ry], i) => i !== not && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.98);
  const dashes: V2[][] = [], f = (p: V2[]): V2[] => (flip ? flipX(p) : p).map(([a, b]) => [at[0] + a * k, at[1] + b * k] as const);
  const walk = (line: readonly V2[], hidden: (x: number, y: number) => boolean): void => { let run: V2[] = [], l = 0; const end = (): void => { if (run.length > 1) dashes.push(f(brush([run[0], run[run.length >> 1], run[run.length - 1]], 0.055 / k, { blunt: 0.85, n: 5 }))); run = []; }; for (let i = 1; i < line.length; i++) { const [a, b] = line[i], [c, d] = line[i - 1]; l += Math.hypot(a - c, b - d); if (l % 0.36 < 0.22 && !hidden(a, b)) run.push([a, b]); else end(); } end(); };
  oval3.forEach(([cx, cy, rx, ry], i) => { walk(Array.from({ length: 91 }, (_, j): V2 => { const a = (j / 90) * Math.PI * 2, r = 1 + 0.05 * S(a * 5 + i); return [cx + Math.cos(a) * rx * r, cy + S(a) * ry * r]; }), (x, y) => within(x, y, i)); });
  for (const line of [[[-0.30, 0], [-0.17, 0.35], [-0.12, 1.0], [-0.55, 1.45]], [[0.36, 0], [0.20, 0.35], [0.16, 0.98], [0.60, 1.46]]] as const) walk(open(line, 40), (x, y) => within(x, y, -1));
  const [p, ...rest] = dashes; return { id, z: z(-2.86), at, p, c: PENCIL, part, deco: rest.map((q) => ({ p: q, c: PENCIL })) };
}
const PENCIL = '#8593a6';
/** Treetops in a row, from wall to wall. */
function canopy(y: number, h: number, n: number, seed: number): V2[] {
  const p: Pt[] = [[-5.0, 0, 1], [-5.0, y * 0.9, 1]];
  for (let i = 0; i < n; i++) { const x = -5 + (10 * (i + 0.5)) / n, t = y + h * (0.35 + 0.65 * Math.abs(S(i * 1.7 + seed))); p.push([x - 3.2 / n, t - 0.08], [x, t + 0.18], [x + 3.2 / n, t - 0.06], [x + 5 / n, y - 0.10, 1]); }
  p[p.length - 1] = [5.0, y * 0.9, 1]; p.push([5.0, 0, 1]); return smooth(p, 0.16);
}
const trunks = (n: number, y: number, c: string, seed: number): Deco[] => Array.from({ length: n }, (_, i) => { const x = -4.6 + (9.2 * (i + 0.5)) / n + 0.2 * S(i * 3 + seed); return { p: brush([[x + 0.06, 0], [x, y * 0.5], [x - 0.04, y]], 0.13, { blunt: 0.7 }), c }; });

const LAND: CutDef = {
  id: 'land', w: 9.4, h: 4.2, mass: 0, gait: 'float', speed: 1, stride: 1, spots: {},
  pieces: [
    ...tree('tree1', [2.55, 0], -1.95, 1.0, false, [GREEN, GREEN2, DARKGREEN]),
    ...tree('tree2', [-2.75, 0], -2.05, 0.92, true, [GREEN2, GREEN, DARKGREEN]),
    { id: 'wood', z: z(-2.35), at: [0, 0], p: canopy(2.35, 0.75, 6, 0.3), c: '#4f9880', part: 0, deco: [...trunks(7, 2.2, C.brown, 1), ...[-3.6, -2.0, -0.35, 1.2, 2.8, 4.2].map((x, i) => ({ p: arc(x, 2.55 + 0.25 * Math.abs(S(i * 1.7 + 0.3)), 0.52, 30, 150, 0.05, 0.26), c: DARKGREEN }))] },
    { id: 'far', z: z(-2.65), at: [0, 0], p: canopy(3.05, 0.75, 8, 1.4), c: FARGREEN, part: 1, deco: trunks(11, 2.6, '#5d8f8a', 4) },
    { id: 'sideL', z: z(-0.22), at: [-4.75, 0], c: C.woodDeep, part: 0, p: smooth([[-5.1, 0, 1], [-5.1, 4.4, 1], [-4.42, 4.4, 1], [-4.36, 3.4], [-4.05, 3.75], [-3.6, 3.95, 1], [-3.98, 3.45], [-4.32, 3.0], [-4.42, 1.6], [-4.30, 0.5], [-4.0, 0, 1]], 0.16), deco: [{ p: brush([[-4.66, 0.3], [-4.6, 1.8], [-4.72, 3.4]], 0.07), c: C.barkPale }, { p: brush([[-4.48, 0.9], [-4.5, 1.6]], 0.05), c: C.dark }] },
    { id: 'sideR', z: z(-0.22), at: [4.75, 0], c: C.woodDeep, part: 1, p: flipX(smooth([[-5.1, 0, 1], [-5.1, 4.4, 1], [-4.42, 4.4, 1], [-4.40, 2.6], [-4.0, 2.95], [-3.7, 3.1, 1], [-3.95, 2.6], [-4.36, 2.2], [-4.42, 1.2], [-4.30, 0.4], [-4.05, 0, 1]], 0.16)), deco: [{ p: brush([[4.66, 0.3], [4.6, 1.8], [4.72, 3.4]], 0.07), c: C.barkPale }] },
    // three peaks, the way the sign has three strokes
    { id: 'peaks', z: z(-2.85), at: [0, 0], c: '#6f97bd', part: 2, p: smooth([[-4.9, 0, 1], [-4.9, 0.55], [-4.0, 1.05], [-2.95, 2.55, 1], [-2.75, 2.55, 1], [-1.75, 1.35, 1], [-0.32, 3.75, 1], [0.30, 3.75, 1], [1.80, 1.30, 1], [2.85, 2.35, 1], [3.10, 2.35, 1], [4.1, 0.95], [4.9, 0.6], [4.9, 0, 1]], 0.3), deco: [
      { p: smooth([[-0.32, 3.75, 1], [0.30, 3.75, 1], [0.86, 2.86, 1], [0.52, 3.02, 1], [0.30, 2.66, 1], [0.05, 3.0, 1], [-0.22, 2.60, 1], [-0.44, 3.0, 1], [-0.86, 2.86, 1]], 0.4), c: SNOW }, { p: smooth([[-2.95, 2.55, 1], [-2.75, 2.55, 1], [-2.38, 2.08, 1], [-2.62, 2.16, 1], [-2.82, 1.92, 1], [-3.05, 2.14, 1], [-3.28, 2.06, 1]], 0.4), c: SNOW }, { p: smooth([[2.85, 2.35, 1], [3.10, 2.35, 1], [3.48, 1.82, 1], [3.18, 1.96, 1], [2.98, 1.70, 1], [2.74, 1.94, 1], [2.42, 1.86, 1]], 0.4), c: SNOW },
      { p: brush([[-1.3, 1.9], [-1.0, 1.3], [-1.1, 0.6]], 0.05), c: '#4a7094' }, { p: brush([[0.9, 2.3], [1.0, 1.4], [0.7, 0.7]], 0.05), c: '#4a7094' }, { p: brush([[-3.2, 1.6], [-3.1, 1.0]], 0.045), c: '#4a7094' }, { p: brush([[3.2, 1.5], [3.4, 0.9]], 0.045), c: '#4a7094' }] },
    // the river, one ribbon behind them and one round their feet
    { id: 'river', z: z(-1.75), at: [0, 0], c: C.stream, part: 3, p: waves(0.42, 0.10, 9, 0), deco: [{ p: waveLine(0.24, 0.07, 9, 0.5), c: '#a9cbe8' }, { p: waveLine(0.10, 0.05, 9, 1.2), c: '#cfe3f2' }] },
    { id: 'river2', z: z(-0.30), at: [0, 0], c: '#5a8fcb', part: 0, p: waves(0.17, 0.07, 11, 1), deco: [{ p: waveLine(0.09, 0.045, 11, 1.4), c: '#d8eaf6' }] },
    { id: 'fire', z: z(-1.7), at: [3.1, 0], c: C.woodDeep, part: 0, p: smooth([[2.45, 0, 1], [2.40, 0.14, 1], [3.05, 0.24], [3.80, 0.14, 1], [3.75, 0, 1]], 0.2), deco: [{ p: brush([[2.5, 0.06], [3.1, 0.16], [3.7, 0.06]], 0.05), c: C.barkPale }] },
    { id: 'flame', on: 'fire', z: z(-1.68), at: [3.1, 0.12], c: C.vermilion, part: 1, p: flame(3.1, 0.10, 0.62, 1.25), deco: [{ p: flame(3.12, 0.14, 0.40, 0.86), c: C.gold, kind: 'emissive' }, { p: flame(3.10, 0.16, 0.20, 0.48), c: '#fff3c8', kind: 'emissive' }] },
    { id: 'bridge', z: z(-2.2), at: [0, 0], c: C.vermilion, part: 1, p: bridge(), deco: [{ p: brush([[-4.1, 0.95], [-2.2, 1.62], [0, 1.86], [2.2, 1.62], [4.1, 0.95]], 0.09, { blunt: 0.9, n: 16 }), c: '#8c2f22' }, ...[-3.2, -1.65, 0, 1.65, 3.2].flatMap((x): Deco[] => { const y = 1.50 - 0.052 * x * x; return [{ p: [[x - 0.05, y + 0.02], [x + 0.05, y + 0.02], [x + 0.05, y + 0.55], [x - 0.05, y + 0.55]] as V2[], c: '#8c2f22' }, { p: oval(x, y + 0.60, 0.09, 0.12), c: C.gold }]; })] },
    { id: 'gate', z: z(-2.25), at: [0, 0], c: '#a9432f', part: 2, p: gate(), deco: [{ p: smooth([[-0.96, 0, 1], [-0.96, 2.05, 1], [-0.04, 2.05, 1], [-0.04, 0, 1]], 9), c: C.woodDeep }, { p: smooth([[0.96, 0, 1], [0.96, 2.05, 1], [0.04, 2.05, 1], [0.04, 0, 1]], 9), c: C.woodDeep }, ...[-0.5, 0.5].map((x) => ({ p: smooth([[x - 0.30, 1.15, 1], [x - 0.30, 1.85, 1], [x + 0.30, 1.85, 1], [x + 0.30, 1.15, 1]], 9), c: C.barkPale })), { p: oval(-0.14, 0.95, 0.045), c: C.gold }, { p: oval(0.14, 0.95, 0.045), c: C.gold }, { p: smooth([[-1.75, 2.95, 1], [0, 3.22], [1.75, 2.95, 1], [1.62, 2.82, 1], [0, 3.06], [-1.62, 2.82, 1]], 0.3), c: C.gold }] },
    { id: 'field', z: z(-2.3), at: [0, 0], c: '#c3cf72', part: 3, p: smooth([[-4.9, 0, 1], [-4.9, 0.7], [-3.0, 1.35], [-0.6, 1.75], [2.0, 1.45], [4.9, 0.8, 1], [4.9, 0, 1]], 0.4), deco: [...[-3.0, -1.0, 1.0, 3.0].map((x) => ({ p: brush([[x * 1.35, 0], [x * 0.92, 0.8], [x * 0.62, 1.55]], 0.09, { blunt: 0.7 }), c: '#8a9b3f' })), { p: brush([[-4.8, 0.52], [-1.5, 0.98], [2, 0.95], [4.8, 0.55]], 0.09, { blunt: 0.7, n: 14 }), c: '#8a9b3f' }, { p: brush([[-3.4, 1.2], [-0.8, 1.50], [2.4, 1.28]], 0.07, { blunt: 0.7, n: 12 }), c: '#8a9b3f' }] },
    { id: 'drift', z: z(-0.26), at: [0, 0], c: SNOW, part: 2, p: smooth([[-4.9, 0, 1], [-4.8, 0.36], [-4.1, 0.30], [-3.3, 0.12], [-2.2, 0.20], [-1.2, 0.09], [0.2, 0.17], [1.4, 0.08], [2.6, 0.19], [3.5, 0.13], [4.2, 0.36], [4.8, 0.42], [4.9, 0, 1]], 0.2), deco: [{ p: arc(-4.2, 0.02, 0.5, 40, 130, 0.04, 0.24), c: '#c9d8ea' }, { p: arc(4.2, 0.05, 0.5, 45, 140, 0.04, 0.24), c: '#c9d8ea' }, { p: arc(0.2, -0.02, 0.6, 60, 120, 0.035, 0.16), c: '#c9d8ea' }] },
    { id: 'branch', z: z(-1.6), at: [-4.9, 4.4], c: C.brown, part: 0, p: smooth([[-5.1, 4.5, 1], [-4.2, 4.12], [-3.2, 3.86], [-2.1, 3.92, 1], [-3.0, 3.68], [-3.5, 3.62], [-3.1, 3.18], [-2.75, 2.86, 1], [-3.4, 3.24], [-3.95, 3.70], [-5.1, 3.98, 1]], 0.16), deco: blossoms([[-2.15, 3.95], [-2.62, 3.82], [-3.12, 3.98], [-2.72, 2.86], [-3.02, 3.2], [-3.42, 3.42], [-3.75, 3.95], [-4.3, 4.05], [-4.05, 3.66], [-2.3, 3.72], [-3.2, 3.6], [-4.6, 3.95]]) },
    { id: 'stone', z: z(-1.7), at: [-3.1, 0], c: C.stone, part: 1, p: smooth([[-3.95, 0, 1], [-4.0, 0.45], [-3.6, 0.88], [-2.95, 0.96], [-2.4, 0.62], [-2.25, 0, 1]], 0.14), deco: [{ p: arc(-3.2, 0.42, 0.42, 50, 150, 0.05, 0.34), c: '#d8d2c2' }, { p: smooth([[-3.7, 0.72], [-3.2, 0.98], [-2.7, 0.84], [-3.2, 0.80]], 0.1), c: C.moss }] },
  ],
};
function waves(y: number, a: number, n: number, ph: number): V2[] { const p: Pt[] = [[-5.6, -0.02, 1]]; for (let i = 0; i <= n * 2; i++) p.push([-5.6 + (11.2 * i) / (n * 2), y + (i & 1 ? a : -a) * (1 + 0.3 * S(i + ph))]); p.push([5.6, -0.02, 1]); return smooth(p, 0.14); }
function waveLine(y: number, a: number, n: number, ph: number): V2[] { return brush(open(Array.from({ length: n * 2 + 1 }, (_, i): V2 => [-5.4 + (10.8 * i) / (n * 2), y + (i & 1 ? a : -a) * (1 + 0.3 * S(i + ph))]), 44), 0.05, { blunt: 0.7, n: 44 }); }
function flame(x: number, y: number, w: number, h: number): V2[] { return smooth([[x - w * 0.35, y, 1], [x - w * 0.62, y + h * 0.30], [x - w * 0.36, y + h * 0.62], [x - w * 0.30, y + h * 0.44], [x, y + h, 1], [x + w * 0.16, y + h * 0.56], [x + w * 0.38, y + h * 0.72, 1], [x + w * 0.62, y + h * 0.30], [x + w * 0.35, y, 1]], 0.09); }
function bridge(): V2[] { const top = (x: number): number => 1.50 - 0.052 * x * x, out: Pt[] = [[-4.6, 0, 1], [-4.6, 0.52, 1]]; for (let i = 0; i <= 8; i++) { const x = -4.2 + (8.4 * i) / 8; out.push([x, top(x) + 0.10]); } out.push([4.6, 0.52, 1], [4.6, 0, 1], [4.15, 0, 1]); for (let i = 0; i <= 6; i++) { const x = 3.9 - (7.8 * i) / 6; out.push([x, top(x) - 0.42]); } out.push([-4.15, 0, 1]); return smooth(out, 0.25); }
function gate(): V2[] { return smooth([[-1.45, 0, 1], [-1.45, 2.42, 1], [-2.25, 2.42, 1], [-2.45, 2.62, 1], [-1.95, 2.72], [-1.2, 3.12], [0, 3.42], [1.2, 3.12], [1.95, 2.72], [2.45, 2.62, 1], [2.25, 2.42, 1], [1.45, 2.42, 1], [1.45, 0, 1], [1.0, 0, 1], [1.0, 2.1, 1], [-1.0, 2.1, 1], [-1.0, 0, 1]], 0.3); }
function blossoms(at: readonly V2[]): Deco[] { return at.flatMap(([x, y], i): Deco[] => { const r = 0.15 + 0.03 * (i % 3), a = i * 0.7; return [{ p: smooth(Array.from({ length: 10 }, (_, k): Pt => { const b = a + (k / 10) * Math.PI * 2, q = k & 1 ? r * 0.72 : r * 1.12; return [x + Math.cos(b) * q, y + S(b) * q]; }), 0.05), c: i % 4 === 1 ? '#fbf0ee' : C.pink }, { p: oval(x, y, 0.035), c: C.peony }]; }); }
export const cloudShape = (x: number, y: number, s: number): V2[] => smooth(([[-1.5, 0.0], [-1.34, 0.26], [-0.98, 0.24], [-0.72, 0.56], [-0.18, 0.60], [0.16, 0.34], [0.52, 0.50], [0.96, 0.34], [1.06, 0.10], [1.5, 0.08], [1.46, -0.14], [0.9, -0.22], [0.1, -0.18], [-0.8, -0.24]] as Pt[]).map(([a, b]) => [x + a * s, y + b * s] as Pt), 0.12);
export const curls = (x: number, y: number, s: number, c: string): Deco[] => [{ p: arc(x - 0.62 * s, y + 0.16 * s, 0.24 * s, 20, 250, 0.045 * s), c }, { p: arc(x + 0.34 * s, y + 0.14 * s, 0.20 * s, -20, 220, 0.045 * s), c }, { p: arc(x - 0.1 * s, y - 0.02 * s, 0.6 * s, 215, 325, 0.035 * s, 0.10 * s), c }];
const SKY: CutDef = {
  id: 'heaven', w: 9.4, h: 4.2, mass: 0, gait: 'float', speed: 1, stride: 1, spots: {},
  pieces: [
    // (on the sheet of the sky because the one of the land has no joint left)
    planned('plan1', [2.55, 0], 1.0, false, 0), planned('plan2', [-2.75, 0], 0.92, true, 1), planned('plan3', [-0.10, 0], 0.80, false, 2),
    { id: 'burst', z: z(-2.93), at: [0.1, 2.5], c: '#ffe9a6', kind: 'emissive', part: 0, p: burst(0.1, 2.5, 1.5, 4.2, 18), deco: [{ p: burst(0.1, 2.5, 1.0, 2.6, 18, 0.17), c: '#fff6d2', kind: 'emissive' }] },
    { id: 'rays', z: z(-2.94), at: [0, -0.1], c: '#ffdf9a', kind: 'emissive', part: 1, p: smooth([[-0.4, -0.1, 1], [-0.4, 0, 1], [0.4, 0, 1], [0.4, -0.1, 1]], 9), deco: Array.from({ length: 9 }, (_, i) => { const a = ((12 + i * 19.5) * Math.PI) / 180, w = 0.075; return { p: [[Math.cos(a - w) * 1.3, -0.1 + S(a - w) * 1.3], [Math.cos(a - w) * 5.4, -0.1 + S(a - w) * 5.4], [Math.cos(a + w) * 5.4, -0.1 + S(a + w) * 5.4], [Math.cos(a + w) * 1.3, -0.1 + S(a + w) * 1.3]] as V2[], c: '#ffd98c' }; }) },
    { id: 'half', z: z(-2.90), at: [0, 0], c: '#f0713f', kind: 'emissive', part: 2, p: smooth([[-1.25, 0, 1], [-1.08, 0.62], [-0.62, 1.08], [0, 1.25], [0.62, 1.08], [1.08, 0.62], [1.25, 0, 1]], 0.12) },
    { id: 'sun', z: z(-2.72), at: [2.75, 2.95], c: '#e4502c', part: 3, p: [...ring(2.75, 2.95, 0.66)], deco: [{ p: ring(2.75, 2.95, 0.54), c: '#f0713f' }, { p: arc(2.75, 2.95, 0.40, 100, 170, 0.05), c: '#ffd9a0' }] },
    { id: 'pole', on: 'sun', z: z(-2.74), at: [2.75, 2.95], c: C.woodDeep, part: 0, p: [[2.70, -1.6], [2.80, -1.6], [2.80, 2.5], [2.70, 2.5]] },
    { id: 'crescent', z: z(-2.70), at: [-2.55, 4.3], c: '#fbeeb8', kind: 'emissive', part: 1, p: smooth([[-2.38, 3.72, 1], [-2.86, 3.60], [-3.16, 3.12], [-2.98, 2.56], [-2.42, 2.36], [-1.96, 2.62, 1], [-2.40, 2.68], [-2.68, 3.06], [-2.62, 3.46]], 0.08), deco: [{ p: brush([[-2.55, 4.35], [-2.56, 4.0], [-2.58, 3.66]], 0.028, { blunt: 0.9 }), c: C.woodDeep }] },
    { id: 'cloudL', z: z(-1.85), at: [-1.9, 4.2], c: '#8ea2b8', part: 2, p: cloudShape(-1.9, 3.72, 1.35), deco: curls(-1.9, 3.72, 1.35, '#5d7490') },
    { id: 'cloudR', z: z(-1.92), at: [2.1, 4.2], c: '#a9b9ca', part: 3, p: cloudShape(2.1, 3.62, 1.2), deco: curls(2.1, 3.62, 1.2, '#6d84a0') },
    { id: 'whiteL', z: z(-1.87), at: [-2.3, 4.2], c: '#e8eef6', part: 0, p: cloudShape(-2.3, 3.74, 1.25), deco: curls(-2.3, 3.74, 1.25, '#a9bcd4') },
    { id: 'whiteR', z: z(-1.94), at: [1.7, 4.2], c: '#dfe8f3', part: 1, p: cloudShape(1.7, 3.66, 1.4), deco: curls(1.7, 3.66, 1.4, '#a9bcd4') },
    { id: 'mist1', z: z(-2.10), at: [0, 1.3], c: '#fbeede', part: 2, p: bar(-4.6, 0.6, 1.25, 0.15) }, { id: 'mist2', z: z(-2.16), at: [0, 1.9], c: '#fdf3e6', part: 3, p: bar(-1.2, 4.7, 1.92, 0.13) },
    { id: 'hillL', z: z(-2.80), at: [-3, 0], c: '#2f4576', part: 0, p: smooth([[-5, 0, 1], [-5, 1.1], [-3.9, 1.65], [-2.6, 1.30], [-1.0, 0.72], [0.8, 0.30], [1.6, 0, 1]], 0.25), deco: windows([[-4.2, 0.92], [-3.75, 0.85], [-3.1, 0.62], [-2.6, 0.72], [-1.6, 0.36]]) },
    { id: 'hillR', z: z(-2.83), at: [3, 0], c: '#3b5388', part: 1, p: smooth([[-0.6, 0, 1], [0.8, 0.42], [2.2, 1.05], [3.6, 1.42], [5, 1.22], [5, 0, 1]], 0.25), deco: windows([[2.4, 0.52], [3.3, 0.78], [3.8, 0.70], [4.4, 0.92]]) },
  ],
};
function ring(x: number, y: number, r: number): V2[] { return oval(x, y, r, r, 0, 26); }
function bar(x0: number, x1: number, y: number, h: number): V2[] { return smooth([[x0, y], [x0 + 0.3, y + h], [(x0 + x1) / 2, y + h * 0.8], [x1 - 0.3, y + h], [x1, y], [x1 - 0.3, y - h], [(x0 + x1) / 2, y - h * 0.9], [x0 + 0.3, y - h]], 0.25); }
function windows(at: readonly V2[]): Deco[] { return at.map(([x, y]) => ({ p: [[x - 0.05, y - 0.06], [x + 0.05, y - 0.06], [x + 0.05, y + 0.06], [x - 0.05, y + 0.06]] as V2[], c: C.lantern, kind: 'emissive' as const })); }

/** The man from the card 人: a straw hat, a stick, and very tired feet. */
export const HITO: CutDef = {
  id: 'hito', w: 1.0, h: 1.95, mass: 1, gait: 'walk', speed: 1.5, stride: 0.55, spots: { crown: ['hat', 0, 1.95], mouth: ['head', 0.14, 1.45], eyes: ['head', 0.1, 1.55], belly: ['root', 0, 0.9], seat: ['root', 0, 1.2] },
  pieces: [
    { id: 'legB', at: [-0.06, 0.72], z: 0, p: smooth([[-0.20, 0.74, 1], [0.06, 0.74, 1], [0.04, 0.12], [0.20, 0.02, 1], [-0.12, 0.02, 1], [-0.12, 0.2]], 0.12), c: '#33538a', part: 0 },
    { id: 'legF', at: [0.08, 0.72], z: 2, p: smooth([[-0.04, 0.74, 1], [0.22, 0.74, 1], [0.19, 0.12], [0.36, 0.02, 1], [0.02, 0.02, 1], [0.03, 0.2]], 0.12), c: '#3f64a0', part: 1 },
    { id: 'body', at: [0, 0.7], z: 3, p: smooth([[-0.28, 0.62, 1], [-0.24, 1.18], [-0.10, 1.34], [0.16, 1.32], [0.26, 1.10], [0.30, 0.62, 1]], 0.12), c: '#c98a3f', part: 0, deco: [{ p: brush([[-0.26, 0.84], [0.02, 0.80], [0.28, 0.86]], 0.09, { blunt: 0.9 }), c: C.white }, { p: brush([[-0.02, 1.28], [0.08, 1.05], [0.02, 0.86]], 0.035), c: C.woodDeep }] },
    { id: 'head', on: 'body', at: [0.02, 1.32], z: 5, p: oval(0.04, 1.52, 0.23, 0.22), c: '#f1cfa6', part: 2, deco: [{ p: oval(0.06, 1.53, 0.022, 0.03), c: C.ink }, { p: oval(0.19, 1.53, 0.020, 0.028), c: C.ink }, { p: arc(0.12, 1.44, 0.05, 200, 340, 0.022), c: C.ink }, { p: oval(-0.02, 1.46, 0.04, 0.025), c: C.pink }] },
    { id: 'hat', on: 'head', at: [0.02, 1.62], z: 7, p: smooth([[-0.46, 1.58, 1], [-0.12, 1.86], [0.04, 1.96, 1], [0.20, 1.86], [0.54, 1.58, 1], [0.04, 1.64]], 0.1), c: C.straw, part: 3, deco: [{ p: brush([[-0.30, 1.66], [0.02, 1.84]], 0.025), c: C.ochre }, { p: brush([[0.36, 1.66], [0.10, 1.84]], 0.025), c: C.ochre }], swing: [16, 5, 0.3, 0.2] },
    { id: 'arm', on: 'body', at: [0.14, 1.18], z: 8, p: smooth([[0.04, 1.22], [0.20, 1.24], [0.30, 0.86], [0.28, 0.66], [0.16, 0.68], [0.12, 0.9]], 0.1), c: '#b8762f', part: 1, deco: [{ p: oval(0.23, 0.66, 0.06), c: '#f1cfa6' }] },
  ],
  live(c) { const a = Math.sin(c.ph * Math.PI) * 0.55 * c.go; c.j.legF.rz += a; c.j.legB.rz -= a; c.j.arm.rz += -a * 0.8; },
};

/** Which layers belong to a card. */
const LAYERS: Readonly<Record<string, readonly string[]>> = {
  木: ['tree1'], 林: ['tree1', 'tree2'], 森: ['tree1', 'tree2', 'wood', 'far', 'sideL', 'sideR'], 山: ['peaks'], 川: ['river', 'river2'], 水: ['river', 'river2'], 火: ['fire'], 雨: ['cloudL', 'cloudR'], 雪: ['whiteL', 'whiteR', 'drift'],
  日: ['sun'], 月: ['crescent'], 明: ['sun', 'crescent', 'burst'], 朝: ['rays', 'half', 'mist1', 'mist2'], 夜: ['hillL', 'hillR'], 花: ['branch'], 橋: ['bridge'], 門: ['gate'], 間: ['gate'], 聞: ['gate'], 問: ['gate'], 開: ['gate'], 閉: ['gate'], 田: ['field'], 男: ['field'], 石: ['stone'], 休: ['tree1'], 人: [],
  火山: ['peaks', 'fire'], 光: ['burst'], 炎: ['fire', 'burst'], 雷: ['cloudL', 'cloudR', 'burst'], 岩: ['stone'], 庭: ['stone', 'tree2'], 竹: ['tree2'],
  '?1': ['plan1'], '?2': ['plan2'], '?3': ['plan3'], // no cards: the pencilled places for trees
};
export const PICTURED: readonly string[] = Object.keys(LAYERS).filter((c) => !c.startsWith('?'));
/** Grows from here: ground things stand up, hanging things come down, bodies swell. */
const HOW: Readonly<Record<string, 'up' | 'down' | 'swell' | 'rise' | 'side'>> = { sun: 'rise', crescent: 'down', cloudL: 'down', cloudR: 'down', whiteL: 'down', whiteR: 'down', burst: 'swell', rays: 'swell', half: 'up', branch: 'side', mist1: 'side', mist2: 'side', sideL: 'side', sideR: 'side' };

interface Layer { id: string; cut: Cut; k: number; v: number; on: boolean; wait: number; how: 'up' | 'down' | 'swell' | 'rise' | 'side'; kids: readonly string[] }
export class Scenery {
  land!: Cut; sky!: Cut; man!: Cut;
  /** Things that fall behind the actors, 0..1 each: the scene draws them (fall.ts). */
  readonly fall = { snow: 0, rain: 0, petals: 0 };
  private readonly list: Layer[] = [];
  cards: readonly string[] = [];
  /** Called when a layer has stood up, for the thump. */
  stood: (id: string) => void = () => { /* silence */ };
  private t = 0;
  private constructor() { /* Scenery.cut() */ }
  /** Three big sheets of paper. Between two of them a frame may pass (`breathe`). */
  static async cut(material: WorldMaterialOptions | undefined, onCut: (c: Cut) => void, base = { x: 0, y: 0, z: 0 }, word?: (part: string) => number, breathe: () => Promise<void> = () => Promise.resolve()): Promise<Scenery> {
    const me = new Scenery();
    const mk = (d: CutDef): Cut => { const words = word ? Object.fromEntries(d.pieces.map((p) => [p.id, word(p.id)])) : undefined; const c = new Cut(d, { kind: d === HITO ? 'paper' : 'matte', line: 'normal', ...(material ? { material } : {}), ...(words ? { words } : {}) }); c.base = base; c.blinks = false; onCut(c); return c; };
    me.land = mk(LAND); await breathe(); me.sky = mk(SKY); await breathe(); me.man = mk(HITO);
    for (const c of [me.land, me.sky]) {
      c.stiff = 1; c.show(); c.set(0, 0, 0); c.snap();
      for (const p of c.def.pieces) if (!p.on) me.list.push({ id: p.id, cut: c, k: -0, v: -0, on: false, wait: -0, how: HOW[p.id] ?? 'up', kids: c.def.pieces.filter((q) => q.on === p.id).map((q) => q.id) });
      c.pose = () => { me.write(c); };
    }
    return me;
  }
  /** These cards hang on the beam now. */
  show(cards: readonly string[], now = false): void {
    this.cards = cards; const want = new Set<string>(); for (const c of cards) for (const l of LAYERS[c] ?? []) want.add(l);
    let n = 0; for (const l of this.list) { const on = want.has(l.id); if (on && !l.on) l.wait = now ? 0 : 0.14 * n++; l.on = on; if (now) { l.k = on ? 1 : 0; l.v = 0; } }
    this.fall.snow = cards.includes('雪') ? 1 : 0; this.fall.rain = cards.includes('雨') ? 1 : 0; this.fall.petals = cards.includes('花') ? 1 : 0;
  }
  has(card: string): boolean { return this.cards.includes(card); }
  /** The pencilled places give a jerk: here, please. */
  beg(): void { let n = 0; for (const l of this.list) if (l.on && l.id.startsWith('plan')) { l.v = 2.6; l.k = Math.max(l.k, 0.999) - 0.002; l.wait = 0.12 * n++; } }
  update(dt: number): void {
    this.t += dt; const h = Math.min(dt, 0.033);
    for (let n = 0; n < this.list.length; n++) {
      const l = this.list[n];
      if (l.wait > 0) { l.wait -= dt; continue; }
      const to = l.on ? 1 : 0, was = l.k; if (l.k === to && l.v === 0) continue;
      l.v += ((to - l.k) * (l.on ? 210 : 160) - l.v * (l.on ? 15 : 24)) * h; l.k += l.v * h;
      if (l.on && was < 1 && l.k >= 1 && l.v > 1) this.stood(l.id);
      if (!l.on && l.k < 0.004) { l.k = 0; l.v = 0; } else if (l.on && Math.abs(l.k - 1) < 0.001 && Math.abs(l.v) < 0.01) { l.k = 1; l.v = 0; }
    }
    this.land.update(dt); this.sky.update(dt); if (this.man.visible) this.man.update(dt);
  }
  private write(c: Cut): void {
    const j = c.j, t = this.t;
    for (let n = 0; n < this.list.length; n++) {
      const l = this.list[n];
      if (l.cut !== c) continue; const q = j[l.id], k = Math.max(0, l.k);
      if (k <= 0) { q.sx = q.sy = 0; continue; }
      q.sx = q.sy = 1; q.x = q.y = q.rz = 0;
      if (l.how === 'up') { q.sy = k; q.sx = 0.86 + 0.14 * k; } else if (l.how === 'down') { q.y = (1 - k) * 2.4; } else if (l.how === 'rise') { q.y = (1 - k) * -4.2; } else if (l.how === 'swell') { q.sx = q.sy = k; } else { q.x = (1 - k) * (l.id === 'sideR' || l.id === 'mist2' ? 2.2 : -3.4); }
    }
    // a little life
    if (c === this.land) {
      j.tree1L.rz += S(t * 1.1) * 0.03; j.tree1R.rz += S(t * 1.2 + 1) * 0.03; j.tree1T.rz += S(t * 0.9 + 2) * 0.022; j.tree2L.rz += S(t * 1.1 + 1.3) * 0.03; j.tree2R.rz += S(t * 1.2 + 2.3) * 0.03; j.tree2T.rz += S(t * 0.9 + 3.3) * 0.022;
      j.river.x += S(t * 0.7) * 0.32; j.river2.x += S(t * 0.8 + 1.5) * -0.28; const f = 1 + 0.10 * S(t * 11) + 0.06 * S(t * 17.3); j.flame.sy *= f; j.flame.sx *= 2 - f; j.flame.rz += 0.05 * S(t * 6.1); j.branch.rz += S(t * 0.8) * 0.012;
    }
    else { j.cloudL.x += S(t * 0.4) * 0.12; j.cloudR.x += S(t * 0.35 + 2) * 0.14; j.whiteL.x += S(t * 0.33) * 0.12; j.whiteR.x += S(t * 0.4 + 1) * 0.12; j.crescent.rz += S(t * 0.9) * 0.06; j.sun.rz += S(t * 0.8) * 0.02; j.burst.rz += t * 0.05; j.mist1.x += S(t * 0.25) * 0.3; j.mist2.x += S(t * 0.22 + 2) * -0.3; }
  }
}
void shift; void NIGHTBLUE;
