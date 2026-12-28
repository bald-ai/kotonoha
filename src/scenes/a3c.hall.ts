/**
 * a3c: the hall. A room as high as a church, cut open like a doll's house: rock around it, drawers and shelves from the floor to the roof, two galleries, a stove, a pipe
 * that goes everywhere, a round window with the moon in it, a cupboard as wide as the room, a skylight full of snow. Everything still is drawn here; what moves is at the end.
 */
import type { Mesh } from 'three';
import { INK, PIGMENT as Q } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import type { Lights } from '../game/lamps';
import { circle, curve, Geo, mix, rng, TAU, type Brush, type Part, type V2, type V3 } from '../kit/geo';
import { C, G1, LEDGE, P } from './a3c.plan';

export const OAK = '#8d6242', OAK_D = '#5d3f2f', OAK_L = '#b88a5c', WALL = '#e0b57a', IRON = '#3b3a44', LABEL = '#f3e8cd', ROPE = '#a08a62';
const BRASS: Brush = { color: Q.goldLeaf, kind: 'metal' };
const wood = (color = OAK, line: Brush['line'] = 'normal'): Brush => ({ color, kind: 'wood', line });

/** Where a thing stands on a shelf: feet, and the middle of its tag. */
export interface Slot { at: V3; tag: V3 }
export const SLOTS: Slot[] = [];
const slot = (x: number, y: number, z: number): void => { SLOTS.push({ at: [x, y, z], tag: [x, y - 0.32, z + 0.38] }); };
const SHELF_Z = -4.35;
// left gallery: two boards · right gallery: two boards · the ground: one on either side · under the roof
for (const x of [-3.55, -4.85, -6.15, -7.45, -8.8]) slot(x, G1 + 1.35, SHELF_Z); slot(-8.75, G1 + 2.8, SHELF_Z);
for (const x of [3.5, 4.75]) slot(x, G1 + 2.75, SHELF_Z); for (const x of [6.0, 7.25, 8.5]) slot(x, G1 + 2.75, SHELF_Z);
for (const x of [-8.7, -7.4]) slot(x, 1.55, SHELF_Z); slot(-6.0, 1.55, SHELF_Z); slot(-3.2, 1.55, SHELF_Z); slot(-4.6, 1.55, SHELF_Z);
for (const x of [-8.9, -7.2]) slot(x, LEDGE + 0.75, SHELF_Z); for (const x of [7.0, 8.7]) slot(x, LEDGE + 0.75, SHELF_Z);

/** A few fronts were painted once, each by somebody else. */
const PAINTED = ['#6f9a86', '#7f9fb5', '#b4664a', '#d0a04a', '#94708c', '#5f8f9a'];
/** All chests of the hall, for whoever wants to pull one out (a3c.poke.ts). */
export const CHESTS: { x0: number; x1: number; y0: number; y1: number; z: number; n: number; m: number; seed: number }[] = [];
/** One drawer of its own, one metre wide and high: a front with a label and a knob, and behind it the dark box. Scale it. */
export function drawerFront(ctx: SceneCtx): Mesh { const g = ctx.geo(228); g.paint({ word: C.mid }); g.box(1, 1, 0.07, { ...wood(OAK_L, 'bold'), bevel: 0.01 }).move(0, -0.5, 0); g.box(0.92, 0.86, 0.46, { color: '#4a332a', kind: 'wood', line: 'thin' }).move(0, -0.46, -0.27); g.quad([-0.25, 0.02, 0.045], [0.25, 0.02, 0.045], [0.25, 0.30, 0.045], [-0.25, 0.30, 0.045], { color: LABEL, kind: 'matte', line: 'thin' }); g.box(0.07, 0.14, 0.05, { ...BRASS, line: 'thin' }).move(0, -0.28, 0.05); return ctx.prop(g, { shadow: false }); }
/** A chest of drawers in the wall: a label on every one, a knob under it. Some stand open, some are gone. */
function drawers(g: Geo, x0: number, x1: number, y0: number, y1: number, z: number, n: number, m: number, word: number, seed: number, under = 0): void {
  CHESTS.push({ x0, x1, y0, y1, z, n, m, seed }); const r = rng(seed), dx = (x1 - x0) / n, dy = (y1 - y0) / m; g.box(x1 - x0 + 0.12, y1 - y0 + 0.12, 0.10, { ...wood(OAK_D), word }).move((x0 + x1) / 2, y0 - 0.06, z - 0.05);
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const x = x0 + (i + 0.5) * dx, y = y0 + k * dy, a = r(), dim = (c: string): string => (under ? mix(c, '#3f2a2c', under * Math.pow((k + 1) / m, 1.6)) as unknown as string : c); // dark under a floor
    if (a < 0.035) { g.box(dx * 0.86, dy * 0.80, 0.02, { color: '#2a2027', word, line: 'thin' }).move(x, y + dy * 0.1, z + 0.055); continue; }
    const out = a > 0.95 ? 0.16 + 0.2 * r() : a > 0.88 ? 0.05 : 0; g.group(() => { g.box(dx * 0.92, dy * 0.88, 0.07 + out, { color: dim(((i * 7 + k * 5 + seed * 3) % 11 < 2 ? mix(PAINTED[(i * 3 + k + seed) % 6], OAK_L, 0.28) : mix(OAK, OAK_L, r())) as unknown as string), kind: 'wood', word, line: 'thin' }).move(x, y + dy * 0.06, z + 0.05 + out / 2);
    const f = z + 0.088 + out; g.quad([-dx * 0.24, 0, 0], [dx * 0.24, 0, 0], [dx * 0.24, dy * 0.26, 0], [-dx * 0.24, dy * 0.26, 0], { color: dim(LABEL), kind: 'matte', word, line: 'thin' }).move(x, y + dy * 0.54, f); g.box(0.045, 0.045, 0.04, { ...BRASS, word, line: 'thin' }).move(x, y + dy * 0.24, f + 0.01); }, { oneId: true }); // one line round the whole front: label and knob come with the colour. 132 of them in ink were a wall of noise
  }
}
const lampAt: V3[] = [];
/** A hanging lamp: a paper globe under a tin hat, on its own cord. Group = shelf. */
function lamp(g: Geo, L: Lights, at: V3, group: number, up: number, word: number, s = 1): void {
  g.rod([at[0], at[1] + 0.24 * s, at[2]], [at[0], at[1] + up, at[2]], 0.012, { color: IRON, sides: 4, line: 'thin', word }); g.lathe([[0.25 * s, 0], [0.26 * s, 0.01], [0.06 * s, 0.15 * s], [0, 0.17 * s]], { sides: 14, color: Q.pine, kind: 'metal', word, crease: 60 }).move(at[0], at[1] + 0.10 * s, at[2]);
  L.mark(L.paper.sphere(0.155 * s, { seg: 12, color: '#ffc873', word: CH.on }), group).move(at[0], at[1], at[2]); L.glow([at[0], at[1], at[2] + 0.1], 1.9 * s, '#ffb455', group); L.glow([at[0], at[1], at[2] + 0.1], 0.55 * s, '#ffe3a8', group); lampAt.push(at);
}
const CH = { on: 63 } as const;
/** Lamp groups of Lights. */
export const LG = { out: 0, low: 1, mid: 2, high: 3, top: 4, stove: 5, desk: 6, valley: 7, counter: 8 } as const;

export interface Hall { door: Mesh; exit: Mesh; stoveDoor: Mesh; handle: Mesh; cup: Mesh[]; hatch: Mesh[]; flap: Mesh; rope: Mesh; fire: Mesh; /** the two needles in the dials of the stove: its pupils */ needles: Mesh[]; /** under the roof, a swing */ boat: Mesh }

export async function hall(ctx: SceneCtx, L: Lights): Promise<Hall> {
  CHESTS.length = 0; const g = ctx.geo(201), r = rng(77), low = C.low, mid = C.mid, high = C.high;
  // ── the back wall, plaster between posts
  { const V = P.view; /* the seam lies under the round window, not across it */ g.plate([[-10, 0], [10, 0], [10, G1 - 0.32], [-10, G1 - 0.32]], 0.1, { color: WALL, kind: 'matte', word: low, line: 'thin', holes: [[[V.x0, V.y0], [V.x1, V.y0], [V.x1, V.y1], [V.x0, V.y1]]] }).move(0, 0, -5.05).shade(0.86, 0.55); } { const [cx, cy] = P.round, R = P.roundR; g.plate([[-10, G1 - 0.32], [10, G1 - 0.32], [10, LEDGE], [-10, LEDGE]], 0.1, { color: WALL, kind: 'matte', word: mid, line: 'thin', holes: [circle(R, 40).map(([x, y]) => [cx + x, cy + y] as V2)] }).move(0, 0, -5.05).shade(1, 0.72); }
  g.plate([[-10, LEDGE], [10, LEDGE], [10, 10.3], [1.6, 12.1], [-1.6, 12.1], [-10, 10.3]], 0.1, { color: '#cf9f66', kind: 'matte', word: high, line: 'thin' }).move(0, 0, -5.05).shade(1, 0.62);
  // floor: broad boards, worn in the middle
  for (let i = 0; i < 15; i++) { const z = -4.75 + i * 0.5; g.box(20, 0.1, 0.48, { color: mix('#a5764e', '#8a5f40', r()), kind: 'wood', word: low, line: 'thin' }).move(0, -0.1, z); }
  await ctx.breathe();
  // the way in, on the left: a frame, night behind it, snow that has blown over the step. And the calendar on the post beside the stove
  for (const z of [-0.12, 1.32]) g.box(0.24, 2.35, 0.16, { ...wood(OAK_D, 'bold'), word: low, bevel: 0.02 }).move(-9.9, 0, z); g.box(0.26, 0.18, 1.75, { ...wood(OAK_D, 'bold'), word: low, bevel: 0.02 }).move(-9.9, 2.3, 0.6); g.quad([-9.99, 0, 1.24], [-9.99, 0, -0.04], [-9.99, 2.3, -0.04], [-9.99, 2.3, 1.24], { color: '#2a3564', kind: 'matte', word: 63, line: 'thin' }); g.sphere(0.42, { seg: 12, color: '#f7f8f4', kind: 'snow', word: low }).scale(1.1, 0.16, 1.5).move(-9.8, 0.0, 0.55);
  { const [cx, cy, cz] = P.calendar; g.box(0.58, 0.74, 0.03, { color: LABEL, kind: 'matte', word: low, line: 'normal' }).move(cx, cy - 0.38, cz - 0.10); g.box(0.58, 0.12, 0.035, { color: Q.bengara, word: low, line: 'thin' }).move(cx, cy + 0.28, cz - 0.098); g.rod([cx, cy + 0.40, cz - 0.1], [cx, cy + 0.50, cz - 0.16], 0.012, { ...BRASS, word: low, line: 'thin' }); }
  // ── posts and beams: what carries it
  for (const x of [-9.85, -2.35, 2.35, 9.85]) { g.box(0.30, 10.4, 0.30, { ...wood(OAK_D, 'bold'), word: mid, bevel: 0.03 }).move(x, 0, -4.8); } for (const x of [-9.85, 9.85]) g.box(0.32, 10.4, 0.32, { ...wood(OAK_D, 'bold'), word: mid, bevel: 0.03 }).move(x, 0, 1.4);
  for (const s of [-1, 1]) { g.beam([s * 10, 10.45, 1.4], [s * 1.5, 12.2, 1.4], 0.3, 0.3, { ...wood(OAK_D, 'bold'), word: high }); g.beam([s * 10, 10.45, -4.8], [s * 1.5, 12.2, -4.8], 0.3, 0.3, { ...wood(OAK_D), word: high }); for (let i = 1; i < 5; i++) { const t = i / 5, x = s * (10 - 8.5 * t), y = 10.55 + 1.75 * t; g.beam([x, y, -4.9], [x, y, 1.6], 0.16, 0.2, { ...wood(OAK_D, 'thin'), word: high }); } }
  // ── the galleries
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -10 : 2.55, x1 = s < 0 ? -2.55 : 10, w = x1 - x0, cx = (x0 + x1) / 2; g.box(w, 0.16, 3.75, { ...wood(OAK, 'normal'), word: mid, bevel: 0.02 }).move(cx, G1 - 0.16, -3.0); g.box(w, 0.26, 0.16, { ...wood(OAK_D, 'normal'), word: mid, bevel: 0.02 }).move(cx, G1 - 0.36, -1.18);
    for (let i = 1; i < 5; i++) { const x = x0 + (i * w) / 5; g.beam([x, G1 - 0.2, -4.8], [x, G1 - 0.2, -1.2], 0.12, 0.16, { ...wood(OAK_D, 'thin'), word: mid }); } const inner = s < 0 ? -2.62 : 2.62; g.beam([inner, G1 - 1.0, -4.7], [inner, G1 - 0.25, -3.9], 0.14, 0.14, { ...wood(OAK_D), word: mid });
    // a rope between a few turned posts, open where the ladders come up and where the five metres of nothing begin: nobody who stands up here may hide behind bars
    const posts = s < 0 ? [-9.88, -8.7, -7.25, -5.8, -4.35, -2.66] : [2.66, 4.2, 5.7, 7.2, 8.65, 9.85]; for (const x of posts) g.lathe([[0.045, 0], [0.045, 0.06], [0.026, 0.12], [0.036, 0.34], [0.022, 0.50], [0.042, 0.55], [0, 0.60]], { sides: 7, ...wood(OAK_D, 'normal'), word: mid }).move(x, G1, -1.16);
    for (let i = 0; i + 1 < posts.length; i++) { const a = posts[i], c = posts[i + 1]; if ((s < 0 && i === 0) || (s > 0 && i === 4)) continue; g.tube(Array.from({ length: 7 }, (_, k): V3 => { const t = k / 6; return [a + (c - a) * t, G1 + 0.50 - 0.13 * (c - a) * 4 * t * (1 - t) * 0.6, -1.16]; }), 0.018, { sides: 5, color: ROPE, line: 'thin', word: mid, caps: false }); }
  }
  await ctx.breathe();
  // ── the ladder on the left; the round window; the wall of drawers
  { const x = P.ladder[0]; for (const s of [-1, 1]) g.beam([x + s * 0.30, 0, -0.72], [x + s * 0.30, G1 + 0.85, -1.22], 0.075, 0.10, { ...wood(OAK_L, 'use'), word: low }); for (let i = 1; i < 12; i++) { const t = i / 12; g.rod([x - 0.3, t * (G1 + 0.7), -0.72 - t * 0.48], [x + 0.3, t * (G1 + 0.7), -0.72 - t * 0.48], 0.026, { ...wood(OAK_L, 'use'), sides: 6, word: low }); } }
  { const [cx, cy, cz] = P.round, R = P.roundR; g.tube(circle(R, 48).map(([x, y]) => [cx + x, cy + y, cz + 0.02] as V3), 0.15, { closed: true, sides: 8, ...wood(OAK_D, 'bold'), word: mid }); for (const a of [0, Math.PI / 2]) g.beam([cx - Math.cos(a) * R, cy - Math.sin(a) * R, cz], [cx + Math.cos(a) * R, cy + Math.sin(a) * R, cz], 0.06, 0.06, { ...wood(OAK_D, 'thin'), word: mid }); g.tube(circle(R * 0.52, 30).map(([x, y]) => [cx + x, cy + y, cz] as V3), 0.035, { closed: true, sides: 5, ...wood(OAK_D, 'thin'), word: mid }); }
  const shelfY = [G1 + 1.35, G1 + 2.75]; // where things stand, there are no drawers
  drawers(g, -9.6, -2.6, 2.35, 3.45, -4.95, 12, 3, low, 5, 0.6); drawers(g, -9.6, -2.6, 0.10, 0.92, -4.95, 10, 2, low, 6);
  drawers(g, -9.6, -2.6, G1 + 0.08, G1 + 0.74, -4.95, 10, 2, mid, 7); drawers(g, -7.4, -2.6, G1 + 2.45, G1 + 3.6, -4.95, 8, 3, mid, 8, 0.4); drawers(g, 2.6, 8.2, G1 + 0.08, G1 + 0.56, -4.95, 8, 1, mid, 9);
  drawers(g, -9.6, -5.7, LEDGE + 1.85, 10.1, -4.95, 6, 2, high, 10); drawers(g, 5.7, 9.6, LEDGE + 1.85, 10.1, -4.95, 6, 2, high, 11);
  await ctx.breathe();
  // shelves
  const board = (x0: number, x1: number, y: number, word: number): void => { g.box(x1 - x0, 0.07, 0.72, { ...wood(OAK_L), word, bevel: 0.012 }).move((x0 + x1) / 2, y - 0.07, SHELF_Z); for (const x of [x0 + 0.3, x1 - 0.3]) g.beam([x, y - 0.42, -4.95], [x, y - 0.08, -4.4], 0.05, 0.07, { ...wood(OAK_D, 'thin'), word }); };
  board(-9.75, -2.7, shelfY[0], mid); board(-9.75, -7.75, G1 + 2.8, mid); board(2.7, 9.75, shelfY[1], mid); board(8.35, 9.75, shelfY[0], mid); board(-9.6, -2.6, 1.55, low); board(-9.7, -5.8, LEDGE + 0.75, high); board(5.8, 9.7, LEDGE + 0.75, high);
  // ── the stove: as big as a carriage
  stove(g); pipe(g);
  // ── the cupboard under the roof, its ledge, a rack with one cap
  const K = P.cupboard; g.box(K.x1 - K.x0 + 0.5, 0.18, 1.75, { ...wood(OAK, 'normal'), word: C.cupboard, bevel: 0.02 }).move(0, LEDGE - 0.18, -4.1); g.box(K.x1 - K.x0 + 0.5, 0.22, 0.14, { ...wood(OAK_D), word: C.cupboard, bevel: 0.02 }).move(0, LEDGE - 0.32, -3.22); for (const x of [-4.6, -2.2, 2.2, 4.6]) g.beam([x, LEDGE - 0.95, -4.8], [x, LEDGE - 0.2, -3.5], 0.13, 0.13, { ...wood(OAK_D), word: C.cupboard });
  g.box(K.x1 - K.x0, K.y1 - K.y0, 0.08, { color: '#2b2230', word: C.cupboard, line: 'thin' }).move(0, K.y0, K.z - 0.42); for (const y of [K.y0, K.y1]) g.box(K.x1 - K.x0 + 0.3, 0.16, 0.62, { ...wood(OAK_D, 'bold'), word: C.cupboard, bevel: 0.02 }).move(0, y - (y > K.y0 ? 0 : 0.02), K.z - 0.18); for (const x of [K.x0, K.x1]) g.box(0.18, K.y1 - K.y0 + 0.1, 0.62, { ...wood(OAK_D, 'bold'), word: C.cupboard, bevel: 0.02 }).move(x, K.y0, K.z - 0.18);
  g.box(2.75, 0.44, 0.05, { color: '#22305c', kind: 'metal', word: C.cupboard, line: 'bold', bevel: 0.015 }).move(0, K.y1 - 0.10, K.z + 0.17); for (const s of [-1, 1]) for (const y of [K.y1 - 0.04, K.y1 + 0.28]) g.sphere(0.018, { ...BRASS, seg: 6, word: C.cupboard, line: 'thin' }).move(s * 1.31, y, K.z + 0.23);
  for (let k = 0; k < 4; k++) for (const y of [K.y0 + 1.16, K.y1 - 0.06]) g.rod([K.x0 + 0.1, y, K.z - 0.36 + k * 0.10], [K.x1 - 0.1, y, K.z - 0.36 + k * 0.10], 0.014, { ...BRASS, sides: 5, word: C.cupboard, line: 'thin' });
  // ── under the right gallery: the counter, the big window with the valley in it, the chute
  counter(g); await ctx.breathe();
  // ── the desk with the ledger
  { const [x, , z] = P.desk; g.box(1.9, 0.10, 0.85, { ...wood(OAK_D, 'bold'), word: low, bevel: 0.02 }).move(x, 0.86, z); for (const s of [-1, 1]) g.box(0.5, 0.86, 0.72, { ...wood(OAK), word: low, bevel: 0.02 }).move(x + s * 0.62, 0, z); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(0.42, 0.22, 0.03, { ...wood(OAK_L, 'thin'), word: low }).move(x + s * 0.62, 0.08 + i * 0.255, z + 0.37); for (const s of [-1, 1]) g.box(0.46, 0.035, 0.52, { color: '#f4ecd8', kind: 'matte', word: low, bevel: 0.01 }).rotZ(s * 0.05).move(x + s * 0.235, 0.975, z + 0.05); g.box(1.02, 0.03, 0.58, { color: Q.lapis, word: low, bevel: 0.006 }).move(x, 0.955, z + 0.05); for (let i = 0; i < 7; i++) g.box(0.34, 0.003, 0.012, { color: INK.grey, word: low, line: 'thin' }).move(x - 0.24, 1.02, z - 0.12 + i * 0.055); }
  // a worn carpet in front of the stove
  { const n = 40, at = (r: number, a: number, y: number): V3 => [0.5 + Math.cos(a) * r * 2.75, y, 0.55 + Math.sin(a) * r * 0.92]; for (const [r, y, c] of [[1, 0.012, Q.bengara], [0.90, 0.018, '#c9a35c'], [0.84, 0.024, '#2f5a5e'], [0.56, 0.030, '#c9a35c'], [0.52, 0.036, '#27494f']] as const) g.poly(Array.from({ length: n }, (_, i) => at(r, -(i / n) * TAU, y)), { color: c, kind: 'cloth', word: low, line: r === 1 ? 'normal' : 'thin' }); for (const [x, d] of [[-2.2, -1], [3.2, 1]] as const) for (let i = 0; i < 9; i++) g.rod([x, 0.015, 0.23 + i * 0.08], [x + d * 0.14, 0.012, 0.22 + i * 0.082], 0.008, { color: '#c9a35c', sides: 4, word: low, line: 'thin' }); }
  await ctx.breathe(); hanging(g);
  L.glow([P.stove[0], 1.0, P.stove[2] + 1.5], 2.5, '#ff8a3c', LG.stove); L.glow([P.stove[0], 0.95, P.stove[2] + 1.45], 0.9, '#ffc36a', LG.stove);
  // hanging lamps, shelf by shelf
  for (const x of [-8.0, -5.6, -3.3]) lamp(g, L, [x, 3.05, -1.7], LG.low, 0.5, low); for (const x of [4.3, 6.9, 9.2]) lamp(g, L, [x, 3.02, -1.5], LG.low, 0.5, low);
  for (const [x, y] of [[-9.2, 7.05], [-6.6, 7.0], [-3.9, 7.0], [3.9, 7.0], [6.6, 7.05], [9.2, 7.0]]) lamp(g, L, [x, y, -2.1], LG.mid, y > 7.02 ? 3.6 : 3.8, mid); for (const [x, y] of [[-8.0, 10.0], [-1.7, 11.0], [1.7, 11.0], [8.0, 10.0]]) lamp(g, L, [x, y, -2.0], LG.high, 0.9, high, 1.15);
  lamp(g, L, [P.desk[0] + 0.72, 1.45, P.desk[2] + 0.1], LG.desk, 1.8, low, 0.9);
  ctx.add(g, { shadow: false }); await ctx.breathe();
  await rock(ctx);
  return moving(ctx);
}

/** It hangs on two ropes, and whatever hangs on two ropes is a swing. Drawn round the point it swings about (P.boat). */
function boat(g: Geo): void {
  const w = C.high, rope = { color: ROPE, sides: 4, word: w, line: 'thin' } as const, [bx, by, bz] = P.boat;
  g.group(() => {
    g.group(() => { const f = (u: number, v: number, k: number): V3 => { const x = (u - 0.5) * 3.1, b = 1 - Math.pow(Math.abs(u - 0.5) * 2, 2.6), a = (v - 0.5) * Math.PI; return [x, 0.62 - Math.cos(a) * 0.55 * (0.35 + 0.65 * b) * k + 0.16 * Math.pow(Math.abs(u - 0.5) * 2, 3), Math.sin(a) * 0.46 * b * k]; }; g.sheet(18, 8, (u, v) => f(u, v, 1), { color: Q.malachite, kind: 'wood', double: true, line: 'bold' }); for (const v of [0, 1]) g.tube(Array.from({ length: 15 }, (_, i) => f(i / 14, v, 1.01)), 0.035, { sides: 5, color: OAK_L, kind: 'wood' }); for (const x of [-0.6, 0.45]) g.box(0.22, 0.04, 0.78, { ...wood(OAK_L) }).move(x, 0.42, 0); g.beam([-1.3, 0.70, 0.5], [1.5, 0.62, 0.42], 0.05, 0.05, wood(OAK_L)); g.box(0.4, 0.03, 0.14, wood(OAK_L)).move(1.62, 0.61, 0.42); for (const y of [0.16, 0.30]) g.tube(Array.from({ length: 15 }, (_, i): V3 => { const u = 0.06 + (i / 14) * 0.88, a = Math.acos(Math.min(1, (0.62 - y) / 0.6)), q = f(u, 0.5 + a / Math.PI, 1.0); return [q[0], q[1], q[2] + 0.012]; }), 0.012, { sides: 4, color: '#f2e6c9', line: 'thin' }); }, { word: w }).rotZ(-0.06).rotY(0.16).move(-6.35, 9.42, -0.9);
    for (const x of [-7.3, -5.4]) for (const z of [-1.25, -0.5]) g.rod([x, 10.02, z], [x + 0.1, 11.6, z], 0.016, rope);
  }).move(-bx, -by, -bz);
}
/** Too big for any shelf: a bicycle under the roof. */
function hanging(g: Geo): void {
  const w = C.high, rope = { color: ROPE, sides: 4, word: w, line: 'thin' } as const;
  g.group(() => { const I = { color: '#2d3f66', kind: 'metal', sides: 6 } as const; for (const x of [-0.62, 0.62]) { g.tube(circle(0.44, 26).map(([a, b]) => [x + a, 0.44 + b, 0] as V3), 0.026, { closed: true, sides: 6, color: INK.sumi, line: 'bold' }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; g.rod([x, 0.44, 0], [x + Math.cos(a) * 0.42, 0.44 + Math.sin(a) * 0.42, 0], 0.005, { ...BRASS, sides: 3, line: 'thin' }); } } for (const [a, b] of [[[-0.62, 0.44], [-0.28, 0.98]], [[-0.62, 0.44], [-0.10, 0.46]], [[-0.10, 0.46], [-0.30, 1.04]], [[-0.10, 0.46], [0.42, 0.98]], [[-0.27, 0.95], [0.42, 0.98]], [[0.62, 0.44], [0.38, 1.18]]] as const) g.rod([a[0], a[1], 0], [b[0], b[1], 0], 0.022, I); g.box(0.30, 0.05, 0.14, { color: '#6d4a35', bevel: 0.02 }).move(-0.32, 1.04, 0); g.tube([[0.52, 1.24, 0.26], [0.36, 1.20, 0.20], [0.36, 1.20, -0.20], [0.52, 1.24, -0.26]], 0.018, { ...BRASS, sides: 5 }); g.box(0.34, 0.22, 0.30, { color: Q.straw, kind: 'straw', bevel: 0.02 }).move(0.66, 0.98, 0); g.cyl(0.07, 0.07, 0.03, { sides: 12, ...BRASS }).rotX(Math.PI / 2).move(-0.10, 0.46, 0.02); }, { word: w }).rotZ(0.12).rotY(-0.12).move(6.1, 9.72, -0.9);
  // keys. Everybody loses keys. They hang on the beam under the ledge, over the round window, and nobody has ever tried them all
  { const r = rng(41); for (let i = 0; i < 23; i++) { const x = -5.35 + i * 0.487 + (r() - 0.5) * 0.12, l = 0.10 + 0.13 * r(), k = 0.85 + 0.5 * r(), old = i % 5 === 2; g.group(() => { const c: Brush = old ? { color: IRON, kind: 'metal' } : i % 7 === 3 ? { color: '#a9b4bd', kind: 'metal' } : BRASS; g.rod([0, 0, 0], [0, -l, 0], 0.005, { color: ROPE, sides: 3, line: 'thin' }); g.tube(circle(0.045 * k, 10).map(([a, b]) => [a, -l - 0.045 * k + b, 0] as V3), 0.011, { closed: true, sides: 4, ...c, line: 'thin' }); g.rod([0, -l - 0.09 * k, 0], [0, -l - 0.27 * k, 0], 0.011, { ...c, sides: 5, line: 'thin' }); for (const q of [0.20, 0.25]) g.box(0.05 * k, 0.02, 0.014, { ...c, line: 'thin' }).move(0.028 * k, -l - q * k, 0); }, { word: C.cupboard }).rotZ((r() - 0.5) * 0.10).rotY((r() - 0.5) * 0.9).move(x, LEDGE - 0.31, -3.18); } }
  for (const [x, y] of [[5.5, 10.6], [6.62, 10.95]]) g.rod([x, y, -0.9], [x, 11.55, -0.9], 0.016, rope);
}
function stove(g: Geo): void {
  const [x, , z] = P.stove, I: Brush = { color: IRON, kind: 'metal', word: C.stove, line: 'bold' };
  g.group(() => {
    g.lathe([[0, 0.30], [1.02, 0.30], [1.18, 0.42], [1.24, 0.9], [1.20, 1.5], [1.02, 2.0], [0.70, 2.32], [0.46, 2.42], [0.42, 2.62], [0.56, 2.70], [0.52, 2.78], [0, 2.80]], { sides: 30, ...I, crease: 36 }); for (const [y, R] of [[0.46, 1.21], [1.52, 1.21], [2.34, 0.68]]) g.tube(circle(R, 30).map(([a, b]) => [a, y, b] as V3), 0.045, { closed: true, sides: 6, ...BRASS, word: C.stove });
    for (const [a, b] of [[-0.75, 0.62], [0.75, 0.62], [-0.75, -0.62], [0.75, -0.62]]) g.lathe([[0.10, 0], [0.13, 0.03], [0.06, 0.14], [0.10, 0.34]], { sides: 9, ...BRASS, word: C.stove }).move(a, 0, b);
    // the face of it: a door with a grate, two dials above, a square pin where a handle was
    g.tube(circle(0.52, 26).map(([a, b]) => [a * 0.95, 0.98 + b * 0.82, 1.20 - Math.abs(a) * 0.22] as V3), 0.05, { closed: true, sides: 6, ...BRASS, word: C.stove }); for (const s of [-1, 1]) { g.cyl(0.16, 0.16, 0.05, { sides: 16, color: '#f2e6c9', word: C.stove }).rotX(Math.PI / 2 - 0.35).move(s * 0.34, 1.78, 1.02); g.tube(circle(0.165, 16).map(([a, b]) => [s * 0.34 + a, 1.78 + b * 0.94, 1.07 - b * 0.34] as V3), 0.022, { closed: true, sides: 5, ...BRASS, word: C.stove, line: 'thin' }); }
    g.box(0.12, 0.12, 0.24, { ...BRASS, word: C.stove, line: 'use' }).move(P.crank[0] - x, P.crank[1] - 0.06, P.crank[2] - z - 0.1);
  }).move(x, 0, z);
  // the chimney goes up behind the cupboard
  g.tube(curve([[0, 2.74, z], [0, 3.02, z], [0.5, 3.18, z - 0.5], [1.9, 3.22, z - 1.2], [2.06, 3.6, z - 1.35], [2.06, LEDGE, z - 1.35]], 24), 0.20, { sides: 12, ...I, line: 'normal' }); for (const y of [4.2, 5.6, 7.0]) g.tube(circle(0.215, 14).map(([a, b]) => [2.06 + a, y, z - 1.35 + b] as V3), 0.03, { closed: true, sides: 5, ...BRASS, word: C.stove, line: 'thin' });
}
/** The way of the pipe, from its mouth on the right gallery to the floor on the left of the stove. */
export const PIPE: V3[] = [[3.75, 4.72, -2.35], [3.75, 4.35, -2.35], [3.62, 3.55, -2.35], [3.05, 2.95, -2.3], [2.35, 2.35, -2.25], [1.95, 1.75, -2.6], [1.7, 1.25, -3.4], [1.1, 0.95, -4.05], [-0.4, 0.9, -4.2], [-1.6, 0.86, -3.8], [-2.15, 0.75, -2.8], [-2.45, 0.5, -1.95], [-2.55, 0.42, -1.75]];
function pipe(g: Geo): void {
  const B: Brush = { color: '#b5793f', kind: 'metal', word: C.pipe, line: 'normal' }, path = curve(PIPE, 64); const cut0 = 21, cut1 = 27; // where the glass is
  g.tube(path.slice(0, cut0 + 1), 0.21, { sides: 13, ...B, caps: false }); g.tube(path.slice(cut1), 0.21, { sides: 13, ...B, caps: false });
  const [mx, my, mz] = P.mouth; g.lathe([[0.20, -0.22], [0.22, 0], [0.30, 0.16], [0.46, 0.30], [0.50, 0.31], [0.44, 0.27], [0.27, 0.12], [0.19, 0]], { sides: 20, ...B, line: 'use', crease: 50 }).rotX(0.35).move(mx, my - 0.05, mz);
  const [ox, oy, oz] = P.out; g.lathe([[0.20, -0.10], [0.22, 0], [0.32, 0.14], [0.35, 0.15], [0.20, 0.02]], { sides: 18, ...B, crease: 50 }).rotX(Math.PI / 2).rotY(-0.25).move(ox, oy, oz);
  for (const i of [6, 14, cut0, cut1, 36, 46, 56]) { const p = path[i], a = path[Math.min(path.length - 1, i + 1)], s = 0.065, d = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], l = Math.hypot(d[0], d[1], d[2]); g.cyl(0.245, 0.245, s, { sides: 14, ...BRASS, word: C.pipe }).along([p[0], p[1], p[2]], [p[0] + (d[0] / l) * s, p[1] + (d[1] / l) * s, p[2] + (d[2] / l) * s]); }
}
function counter(g: Geo): void {
  const [x, , z] = P.counter, w: Brush = { word: C.low }, V = P.view, h = P.counterH; g.box(5.4, 0.09, 1.0, { ...wood(OAK_D, 'bold'), ...w, bevel: 0.02 }).move(x + 0.3, h - 0.09, z); g.box(5.2, h - 0.1, 0.8, { ...wood(OAK), ...w, bevel: 0.02 }).move(x + 0.3, 0, z - 0.05); for (let i = 0; i < 5; i++) g.box(0.92, 0.62, 0.03, { ...wood(OAK_L, 'thin'), ...w, bevel: 0.01 }).move(x - 1.78 + i * 1.04, 0.1, z + 0.36);
  // the window: the wall stops there; a frame with four bars
  const cx = (V.x0 + V.x1) / 2, cy = (V.y0 + V.y1) / 2, W = V.x1 - V.x0, H = V.y1 - V.y0; void cy; for (const y of [V.y0, V.y1]) g.box(W + 0.3, 0.14, 0.2, { ...wood(OAK_D, 'bold'), ...w, bevel: 0.02 }).move(cx, y - 0.07, V.z + 0.05); for (let i = 0; i <= 3; i++) g.box(i % 3 ? 0.07 : 0.14, H, 0.16, { ...wood(OAK_D), ...w, bevel: 0.015 }).move(V.x0 + (i * W) / 3, V.y0, V.z + 0.05); g.box(W, 0.05, 0.1, { ...wood(OAK_D, 'thin'), ...w }).move(cx, V.y0 + H * 0.68, V.z + 0.05);
  // the chute: a tin slide out of the wall
  const [fx, fy, fz] = P.flap; g.box(1.1, 1.15, 0.5, { color: '#7d8792', kind: 'metal', ...w, bevel: 0.03, line: 'bold' }).move(fx, fy - 0.55, fz - 0.4); g.quad([fx - 0.42, h + 0.02, z + 0.25], [fx + 0.42, h + 0.02, z + 0.25], [fx + 0.42, fy - 0.42, fz - 0.14], [fx - 0.42, fy - 0.42, fz - 0.14], { color: '#a9b4bd', kind: 'metal', ...w, double: true }); for (const s of [-1, 1]) g.beam([fx + s * 0.44, h, z + 0.25], [fx + s * 0.44, fy - 0.40, fz - 0.14], 0.05, 0.14, { color: '#7d8792', kind: 'metal', ...w });
}
/** The rock the room is cut out of, snow on top of it, and the roof. */
async function rock(ctx: SceneCtx): Promise<void> {
  const g = ctx.geo(202), S = '#3d4152', w = C.top, seg = (pts: V2[], z: number, d: number, seed: number): Part => { void seed; return g.plate(pts, d, { color: S, kind: 'rock', word: w, line: 'bold' }).move(0, 0, z); };
  seg([[-19, -4], [19, -4], [19, -0.05], [10.05, -0.05], [-10.05, -0.05], [-19, -0.05]], 2.0, 1.2, 1); for (const s of [-1, 1]) seg((s > 0 ? [[10.0, -0.1], [19, -0.1], [19, 11.2], [15, 12.0], [10.0, 10.6]] : [[-19, -0.1], [-10.0, -0.1], [-10.0, 10.6], [-15, 12.0], [-19, 11.2]]) as V2[], 2.0, 1.2, 2);
  seg([[-15, 12.05], [-10.0, 10.55], [-1.55, 12.25], [-1.55, 13.1], [-6, 12.9], [-10, 12.7]], 2.0, 1.2, 3); seg([[1.55, 12.25], [10.0, 10.55], [15, 12.05], [10, 12.7], [6, 12.9], [1.55, 13.1]], 2.0, 1.2, 4);
  for (const s of [-1, 1]) { g.box(0.16, 10.4, 7, { color: '#5a5262', kind: 'rock', word: w, line: 'thin' }).move(s * 10.08, 0, -1.6); }
  ctx.add(g, { shadow: false }); await ctx.breathe();
}
function moving(ctx: SceneCtx): Hall {
  const mk = (seed: number, word: number, f: (g: Geo) => void): Mesh => { const g = ctx.geo(seed); g.paint({ word }); f(g); return ctx.prop(g, { shadow: false }); };
  const leaf = (w: number, h: number) => (g: Geo): void => { g.box(w, h, 0.09, { ...wood(OAK, 'use'), bevel: 0.02 }).move(w / 2, 0, 0); for (let i = 1; i < 4; i++) g.box(0.012, h - 0.1, 0.004, { color: OAK_D, line: 'thin' }).move((w * i) / 4, 0.05, 0.047); g.sphere(0.05, { seg: 8, ...BRASS }).move(w - 0.14, h * 0.48, 0.09); };
  const door = mk(210, C.out, leaf(P.doorW, P.doorH)); door.position.set(P.door[0] - P.doorW / 2, 0.07, P.door[2] + 0.05);
  const exit = mk(211, C.low, leaf(1.3, 2.2)); exit.position.set(P.outDoor[0] + 0.15, 0.02, P.outDoor[2] + 0.65); exit.rotation.y = Math.PI / 2;
  const stoveDoor = mk(212, C.stove, (g) => { g.lathe([[0, 0], [0.45, 0], [0.47, 0.03], [0.40, 0.07], [0, 0.10]], { sides: 22, color: '#4a4852', kind: 'metal' }).scale(1, 1, 0.84).rotX(Math.PI / 2); for (let i = -2; i <= 2; i++) g.box(0.045, 0.5 - Math.abs(i) * 0.09, 0.03, { color: '#241f29' }).move(i * 0.13, -0.25 + Math.abs(i) * 0.045, 0.09); }); stoveDoor.position.set(P.stove[0], 0.98, P.stove[2] + 1.20);
  const fire = mk(213, 63, (g) => { for (let i = -2; i <= 2; i++) g.box(0.05, 0.46 - Math.abs(i) * 0.09, 0.02, { color: '#ffb040', kind: 'emissive' }).move(i * 0.13, -0.23 + Math.abs(i) * 0.045, 0); }); fire.position.set(P.stove[0], 0.98, P.stove[2] + 1.315); fire.visible = false;
  const handle = mk(214, 63, (g) => { g.cyl(0.075, 0.075, 0.10, { sides: 10, ...BRASS }).rotX(Math.PI / 2); g.rod([0, 0, 0.06], [0, 0.34, 0.06], 0.035, { ...BRASS, sides: 7 }); g.cyl(0.045, 0.045, 0.20, { sides: 9, color: Q.vermilionDeep, kind: 'wood' }).rotX(Math.PI / 2).move(0, 0.34, 0.05); }); handle.visible = false;
  // a shutter of thin boards that rolls up under the beam: it is drawn hanging down from there, so that one number opens it
  const K = P.cupboard, cup = [mk(215, C.cupboard, (g) => { const w = K.x1 - K.x0 - 0.18, h = K.y1 - K.y0 - 0.14, n = 13; for (let i = 0; i < n; i++) g.box(w, h / n - 0.018, 0.07, { color: i % 2 ? OAK : mix(OAK, OAK_L, 0.45), kind: 'wood', bevel: 0.012, line: 'thin' }).move(0, -h + (i * h) / n, 0); for (const x of [-0.55, 0.55]) g.tube([[x - 0.12, -h + 0.16, 0.05], [x - 0.10, -h + 0.16, 0.12], [x + 0.10, -h + 0.16, 0.12], [x + 0.12, -h + 0.16, 0.05]], 0.024, { ...BRASS, sides: 6, line: 'use' }); g.box(w, 0.09, 0.09, { ...wood(OAK_D, 'use'), bevel: 0.012 }).move(0, -h - 0.005, 0); })]; cup[0].position.set(0, K.y1 - 0.02, K.z + 0.10);
  const hatch = [-1, 1].map((s, i) => { const m = mk(220 + i, C.high, (g) => { g.box(1.5, 0.05, 2.6, { color: '#cfe0ea', kind: 'glass', line: 'normal' }).move(s * -0.75, 0, 0); for (const x of [0, 0.75, 1.5]) g.box(0.07, 0.09, 2.6, wood(OAK_D)).move(s * -x, -0.01, 0); for (const z of [-1.3, 0, 1.3]) g.box(1.5, 0.09, 0.07, wood(OAK_D)).move(s * -0.75, -0.01, z); }); m.position.set(s * 1.52, 12.25, P.skylight[2]); return m; });
  const flap = mk(223, C.low, (g) => { g.box(0.9, 0.62, 0.04, { color: '#a9b4bd', kind: 'metal', line: 'use', bevel: 0.01 }).move(0, -0.62, 0); g.rod([-0.2, -0.5, 0.05], [0.2, -0.5, 0.05], 0.02, BRASS); }); flap.position.set(P.flap[0], P.flap[1] + 0.32, P.flap[2] - 0.13);
  const rope = mk(224, C.mid, (g) => { for (const s of [-1, 1]) g.tube([[s * 0.24, 0, 0], [s * 0.25, -1.9, 0.03], [s * 0.24, -G1 + 0.1, 0]], 0.02, { sides: 5, color: ROPE, line: 'use' }); for (let i = 1; i < 11; i++) g.rod([-0.26, -i * 0.35, 0], [0.26, -i * 0.35, 0], 0.024, { ...wood(OAK_L, 'use'), sides: 6 }); }); rope.position.set(P.rope[0], G1 + 0.05, -1.02); rope.scale.y = 0.04;
  const needle = (g: Geo): void => { g.plate([[-0.022, -0.02], [0.022, -0.02], [0.011, 0.125], [0, 0.14], [-0.011, 0.125]], 0.012, { color: INK.sumi, kind: 'ink', line: 'thin' }); g.cyl(0.03, 0.03, 0.02, { sides: 9, ...BRASS, line: 'thin' }).rotX(Math.PI / 2).move(0, 0, 0.0); };
  const needles = [-1, 1].map((q, i) => { const m = mk(225 + i, C.stove, needle); m.position.set(P.stove[0] + q * 0.34, 1.78, P.stove[2] + 1.085); m.rotation.set(-0.35, 0, Math.PI - q * 0.5); return m; });
  const swing = mk(227, C.high, boat); swing.position.set(...P.boat);
  return { door, exit, stoveDoor, handle, cup, hatch, flap, rope, fire, needles, boat: swing };
}
export { TAU };
