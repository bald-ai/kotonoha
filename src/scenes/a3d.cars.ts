/**
 * III-D: the cars. Nine words on wheels, and each car IS its word: a searchlight, a hut with a heart in its door, a record player, a door, an ice lolly,
 * a kettle, a pudding, a lever. One mesh with joints for each of them, all on the same truck: wheels, a dark board along the side for the lamps, buffers.
 *
 * Own frame: x along the track (the train goes to -x), y = 0 on the rails, z towards the viewer. The word stands on the +z side.
 */
import type { BufferGeometry } from 'three';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { Rig, type JointDef } from '../core/puppet';
import { circle, curve, Geo, lerp, mix, noise2, rect, TAU, type Part, type V2, type V3 } from '../kit/geo';
import { C, LONG, ROW } from './a3d.plan';
import type { CarId } from './a3d.rule';

export type RollId = Exclude<CarId, 'engine'> | 'far';
/** The same names in every car; what they move is the car's own business. */
export type J = 'root' | 'w0' | 'w1' | 'body' | 'a' | 'b' | 'c' | 'd' | 'e' | 'p' | 'open' | 'shut' | 'q' | 'open2' | 'shut2' | 'hood';
type Pivots = Partial<Record<J, V3>> & { readonly pa?: J; readonly pb?: J; readonly pc?: J; readonly pd?: J; readonly pe?: J };

export const SNOW = '#f7f8f4', IRON = '#33343f', IRON2 = '#4a4c5c', WOOD = '#8a5c3c', WOOD_D = '#5c3b2a', WOOD_L = '#b98556';
const BRASS = { color: Q.goldLeaf, kind: 'metal' as const };
export const WHEEL = 0.29, AX = 0.98, DECK = 1.04, SIDE = 0.86;

function rigOf(p: Pivots): Rig<J> {
  const at = (n: J, d: V3): V3 => p[n] ?? d, list: JointDef<J>[] = [
    ['root', null, [0, 0, 0]], ['w0', 'root', [-AX, WHEEL, 0]], ['w1', 'root', [AX, WHEEL, 0]], ['body', 'root', at('body', [0, 0.4, 0])],
    ['a', p.pa ?? 'body', at('a', [0, DECK, 0])], ['b', p.pb ?? 'body', at('b', [0, DECK, 0])], ['c', p.pc ?? 'body', at('c', [0, DECK, 0])], ['d', p.pd ?? 'body', at('d', [0, DECK, 0])], ['e', p.pe ?? 'body', at('e', [0, DECK, 0])],
    ['p', 'body', at('p', [0, DECK, 0])], ['open', 'p', at('p', [0, DECK, 0])], ['shut', 'p', at('p', [0, DECK, 0])], ['q', 'body', at('q', [0, DECK, 0])], ['open2', 'q', at('q', [0, DECK, 0])], ['shut2', 'q', at('q', [0, DECK, 0])], ['hood', 'root', [0, 0, 0]],
  ];
  return new Rig<J>(list);
}

// ───────────────────────────────────────────────────────────── what they have in common

/** Wheels, frame, buffers, the dark board with a rail of brass along both edges. `trim` = the colour of the car. */
function truck(g: Geo, j: Record<J, number>, trim: string, board: string = INK.slate): void {
  for (const [x, n] of [[-AX, j.w0], [AX, j.w1]] as const) {
    for (const s of [1, -1]) g.group(() => {
      g.lathe([[WHEEL - 0.07, -0.04], [WHEEL + 0.035, -0.04], [WHEEL + 0.035, -0.02], [WHEEL, 0], [WHEEL, 0.045], [WHEEL - 0.07, 0.045], [WHEEL - 0.07, -0.04]], { sides: 22, crease: 30 }).rotX(Math.PI / 2);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.beam([Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], [Math.cos(a) * (WHEEL - 0.05), Math.sin(a) * (WHEEL - 0.05), 0], 0.035, 0.03, { line: 'thin' }); }
      g.cyl(0.07, 0.06, 0.09, { ...BRASS, sides: 10 }).rotX(Math.PI / 2).move(0, 0, -0.03);
    }, { joint: n, color: IRON2, kind: 'metal' }).move(x, WHEEL, s * 0.66);
    g.rod([x, WHEEL, -0.7], [x, WHEEL, 0.7], 0.035, { joint: n, color: IRON, kind: 'metal' });
  }
  g.paint({ joint: j.body });
  g.box(LONG - 0.12, 0.12, 1.5, { color: IRON, kind: 'metal', bevel: 0.02 }).move(0, 0.36, 0);
  for (const x of [-AX, AX]) g.box(0.3, 0.16, 0.12, { color: IRON, kind: 'metal', bevel: 0.02 }).move(x, 0.30, 0.78);
  // the car's own colour: sill and deck
  g.box(LONG, 0.60, SIDE * 2 - 0.06, { color: trim, kind: 'wood', bevel: 0.03, line: 'bold' }).move(0, 0.43, 0);
  g.box(LONG - 0.08, 0.56, 0.05, { color: board, kind: 'matte', bevel: 0.012, line: 'thin' }).move(0, ROW - 0.28, SIDE - 0.01);
  for (const y of [ROW - 0.31, ROW + 0.29]) g.box(LONG - 0.04, 0.03, 0.05, { ...BRASS, line: 'thin' }).move(0, y, SIDE);
  g.box(LONG + 0.04, 0.06, SIDE * 2 + 0.06, { color: mix(trim, INK.sumi, 0.35) as never, kind: 'wood', bevel: 0.015 }).move(0, DECK - 0.05, 0);
  // two buffers at each end, a hook between them
  for (const s of [-1, 1]) for (const z of [-0.5, 0.5]) { g.cyl(0.05, 0.05, 0.14, { color: IRON, kind: 'metal', sides: 8 }).rotZ(-s * Math.PI / 2).move(s * (LONG / 2 - 0.01), 0.56, z); g.cyl(0.115, 0.115, 0.035, { color: IRON2, kind: 'metal', sides: 14, bevel: 0.01 }).rotZ(-s * Math.PI / 2).move(s * (LONG / 2 + 0.12), 0.56, z); }
}
/** A slab of old snow with a soft edge. */
export function slab(g: Geo, w: number, d: number, h: number, seed = 1): Part {
  return g.extrude(rect(w, d, Math.min(w, d) * 0.18, 3), h, { bevel: h * 0.42, color: SNOW, kind: 'snow', crease: 80 }).warp((p) => {
    const e = Math.max(Math.abs(p[0]) / (w / 2), Math.abs(p[2]) / (d / 2)), n = noise2(p[0] * 1.7 + seed * 3.1, p[2] * 1.7 - seed, 5);
    if (p[1] > h * 0.3) p[1] += n * h * 0.2; else p[1] -= Math.max(0, (e - 0.86) / 0.14) * h * 0.4 * (0.45 + 0.55 * noise2(p[0] * 2.6 + seed, p[2] * 2.6 + seed * 2, 9));
  }).smooth(70);
}
/** What a hundred years of snow make of a car: one soft back over everything, with a hint of what stands under it. */
function hood(g: Geo, j: Record<J, number>, top: number, bumps: readonly (readonly [x: number, h: number, w: number])[], round = 0.42): void {
  const W = LONG + 0.32, D = SIDE * 2 + (round < 0.3 ? 0.72 : 0.36), N = 26, M = 14, h = (x: number): number => { let y = DECK + 0.34; for (const [bx, bh, bw] of bumps) y = Math.max(y, DECK + 0.2 + (bh - DECK) * Math.exp(-(((x - bx) / bw) ** 2) * 1.4)); return Math.min(y, top + 0.25); };
  g.sheet(N, M, (u, v) => {
    const x0 = (u - 0.5) * W, a = (v - 0.5) * Math.PI * 1.02, ex = Math.min(1, Math.min(u, 1 - u) * 9), y1 = h(x0) * (0.72 + 0.28 * Math.sqrt(ex)) + noise2(x0 * 1.3, a * 2, 3) * 0.10, c = Math.max(0, Math.cos(a)), flat = Math.sign(a) * Math.min(1, Math.abs(Math.sin(a)) * 1.25);
    const y = 0.30 + (y1 - 0.30) * Math.pow(c, round) - (v < 0.03 || v > 0.97 ? 0.05 + 0.1 * noise2(x0 * 2.1, v * 9, 7) : 0);
    return [x0 * (1 - 0.03 * (1 - ex)), Math.max(0.16 + 0.12 * noise2(x0 * 1.9, 4, 2), y), -flat * D * 0.5 * (1 + 0.05 * noise2(x0 * 1.1, a, 8))];
  }, { color: SNOW, kind: 'snow', word: C.ground, joint: j.hood, line: 'normal', double: true }).smooth(70);
}
/** Somebody asleep, seen as far as the chest: a paper lantern with two eyes, open and shut. */
export function rider(g: Geo, j: Record<J, number>, at: V3, o: { r: number; h?: number; paper: string; coat: string; hat?: 'night' | 'bobble' | 'none'; hatColor?: string; second?: boolean; yaw?: number; tall?: number }): void {
  const [J, O, S] = o.second ? [j.q, j.open2, j.shut2] : [j.p, j.open, j.shut], r = o.r, h = o.h ?? r * 1.75, y0 = o.tall ?? 0.34;
  g.group(() => {
    g.lathe([[0, 0], [r * 1.15, 0], [r * 1.05, y0 * 0.5], [r * 0.62, y0], [0, y0 + 0.01]], { sides: 16, color: o.coat, kind: 'cloth', joint: J, crease: 60 });
    g.lathe([[r * 0.55, 0], [r * 0.86, h * 0.12], [r, h * 0.42], [r * 0.97, h * 0.66], [r * 0.76, h * 0.92], [r * 0.5, h]], { sides: 18, color: o.paper, kind: 'emissive', joint: J, crease: 80, line: 'bold' }).move(0, y0 + 0.02, 0);
    for (const [y, q] of [[0, 0.58], [h, 0.53]] as const) g.cyl(r * q, r * q, 0.035, { sides: 14, color: '#2b2430', kind: 'wood', joint: J }).move(0, y0 + y, 0);
    const fy = y0 + h * 0.5, z = r * 0.99;
    for (const s of [-1, 1]) { g.sphere(1, { seg: 8, color: INK.sumi, kind: 'ink', word: 63, joint: O }).scale(r * 0.075, r * 0.13, 0.012).move(s * r * 0.36, fy, z * 0.94); g.tube(curve([[-r * 0.12, 0.012, 0], [0, -0.012, 0.004], [r * 0.12, 0.012, 0]], 5), 0.0075, { sides: 4, color: INK.sumi, kind: 'ink', word: 63, joint: S }).move(s * r * 0.36, fy, z * 0.95); }
    g.tube(curve([[-r * 0.1, 0, 0], [0, -0.014, 0.003], [r * 0.1, 0, 0]], 5), 0.0065, { sides: 4, color: INK.sumi, kind: 'ink', word: 63, joint: J }).move(0, fy - r * 0.32, z);
    const top = y0 + h;
    if (o.hat === 'night') { g.tube(curve([[0, 0, 0], [0.02, r * 0.6, 0], [r * 0.6, r * 0.9, 0], [r * 1.05, r * 0.3, 0.05]], 8), (t) => r * 0.66 * (1 - t) + 0.012, { sides: 10, color: o.hatColor ?? '#33538a', kind: 'cloth', joint: J }).move(0, top - 0.03, 0); g.ico(r * 0.17, 1, { color: '#f4e7cb', joint: J }).move(r * 1.08, top + r * 0.2, 0.05); }
    if (o.hat === 'bobble') { g.lathe([[r * 0.76, 0], [r * 0.82, 0.03], [r * 0.7, r * 0.45], [r * 0.2, r * 0.8], [0, r * 0.82]], { sides: 14, color: o.hatColor ?? '#cf4c28', kind: 'cloth', joint: J, crease: 60 }).move(0, top - r * 0.16, 0); g.ico(r * 0.2, 1, { color: '#f4e7cb', joint: J }).move(0, top + r * 0.75, 0); }
  }).rotY(o.yaw ?? 0).at(at);
}

// ───────────────────────────────────────────────────────────── the nine

interface Model { rig: Rig<J>; geometry: BufferGeometry }
type Draw = (g: Geo, j: Record<J, number>) => void;
const heart = (k: number): V2[] => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU; return [k * 16 * Math.sin(a) ** 3, k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))] as V2; }).reverse();
/** Boards side by side. */
const boards = (g: Geo, w: number, h: number, n: number, d: number, color: string): Part => g.group(() => { for (let i = 0; i < n; i++) g.box((w / n) * 0.96, h, d, { bevel: 0.01 }).move(((i + 0.5) / n - 0.5) * w, 0, 0).vary(0.14); }, { color, kind: 'wood', line: 'thin' });

const D: Record<RollId, { p: Pivots; trim: string; top: number; bumps: [number, number, number][]; draw: Draw }> = {
  // ── ライト: a searchlight as big as a barrel. a = its yoke turns, b = the drum nods
  light: { p: { a: [-0.35, DECK, 0], b: [-0.35, DECK + 0.72, 0], pb: 'a', c: [0.95, DECK, 0] }, trim: '#3d5c8a', top: 2.5, bumps: [[-0.35, 2.35, 0.75]], draw: (g, j) => {
    g.cyl(0.5, 0.44, 0.12, { sides: 22, color: IRON, kind: 'metal', bevel: 0.02 }).move(-0.35, DECK, 0);
    g.group(() => { for (const s of [-1, 1]) { g.beam([0, 0.05, s * 0.60], [0, 0.74, s * 0.60], 0.12, 0.07, { color: IRON2, kind: 'metal' }); g.cyl(0.11, 0.11, 0.09, { ...BRASS, sides: 14 }).rotX(Math.PI / 2).move(0, 0.72, s * 0.60 - (s > 0 ? 0.02 : 0.07)); } g.box(0.2, 0.08, 1.26, { color: IRON2, kind: 'metal' }).move(0, 0.05, 0); }, { joint: j.a }).move(-0.35, DECK + 0.05, 0);
    g.group(() => { // the drum lies on its side: the lens looks to -x
      g.lathe([[0, 0.52], [0.18, 0.52], [0.40, 0.44], [0.50, 0.30], [0.53, 0.10], [0.53, -0.34], [0.58, -0.38], [0.60, -0.46], [0.56, -0.50], [0.50, -0.46]], { sides: 28, color: '#4a6a9c', kind: 'metal', crease: 34, line: 'bold' }).rotZ(-Math.PI / 2);
      g.lathe([[0.50, 0], [0.42, -0.07], [0.22, -0.12], [0, -0.14]], { sides: 26, color: '#fff0b8', kind: 'emissive', crease: 80 }).rotZ(-Math.PI / 2).move(-0.46, 0, 0);
      for (const x of [-0.28, 0.02]) g.tube(circle(0.545, 24).map((p) => [x, p[0], p[1]] as V3), 0.022, { closed: true, sides: 5, ...BRASS, line: 'thin' });
      for (let i = 0; i < 3; i++) g.box(0.05, 0.10, 0.34, { color: IRON, kind: 'metal', line: 'thin' }).move(0.10 + i * 0.12, 0.47 - i * 0.03, 0);
      g.rod([0.50, 0, 0.12], [0.72, 0.02, 0.12], 0.02, BRASS); g.rod([0.50, 0, -0.12], [0.72, 0.02, -0.12], 0.02, BRASS); g.rod([0.72, 0.02, -0.14], [0.72, 0.02, 0.14], 0.03, { color: WOOD_D, kind: 'wood' });
    }, { joint: j.b }).move(-0.35, DECK + 0.77, 0);
    // the box it takes its current from, a cable, a stool
    g.box(0.62, 0.52, 0.72, { color: '#6d4a3a', kind: 'wood', bevel: 0.03 }).move(1.0, DECK, -0.1); g.box(0.36, 0.24, 0.03, { color: INK.slate, kind: 'matte' }).move(1.0, DECK + 0.16, 0.27); for (const x of [-0.09, 0.09]) g.cyl(0.05, 0.05, 0.03, { sides: 10, color: x < 0 ? '#e67c35' : Q.gofun, kind: 'paper', line: 'thin' }).rotX(Math.PI / 2).move(1.0 + x, DECK + 0.28, 0.285);
    g.tube(curve([[0.7, DECK + 0.1, 0.1], [0.45, DECK + 0.02, 0.35], [0.2, DECK + 0.02, 0.2], [0.05, DECK + 0.1, 0.1]], 10), 0.03, { sides: 5, color: IRON, kind: 'metal' }); slab(g, 0.6, 0.7, 0.10, 2).move(1.0, DECK + 0.52, -0.1);
  } },
  // ── トイレ: the hut with the heart. a = the door, p = somebody in there
  toilet: { p: { a: [-0.46, DECK, 0.56], p: [0.02, DECK + 0.3, 0.25], c: [0.95, DECK, 0.3] }, trim: '#6b8f7c', top: 2.95, bumps: [[0, 2.75, 0.7]], draw: (g, j) => {
    const w = 1.12, h = 1.62; for (const s of [-1, 1]) { boards(g, 1.02, h, 5, 0.06, WOOD).rotY(Math.PI / 2).move(s * w / 2, DECK, 0); } boards(g, w, h, 6, 0.06, WOOD_D).move(0, DECK, -0.5);
    for (const s of [-1, 1]) g.box(0.11, h, 0.11, { color: WOOD_D, kind: 'wood', bevel: 0.012 }).move(s * w / 2, DECK, 0.52); g.box(w + 0.12, 0.13, 0.12, { color: WOOD_D, kind: 'wood', bevel: 0.012 }).move(0, DECK + h - 0.12, 0.52); g.box(w - 0.1, h - 0.1, 0.02, { color: '#ffc861', kind: 'emissive', line: 'thin' }).move(0, DECK + 0.02, 0.36);
    g.group(() => { const o: V2[] = [[0, 0], [0.92, 0], [0.92, h - 0.16], [0, h - 0.16]]; g.plate(o, 0.05, { color: WOOD_L, kind: 'wood', holes: [heart(0.0125).map(([x, y]) => [x + 0.46, y + 1.06] as V2)], line: 'normal' }); g.box(0.05, 0.12, 0.05, { ...BRASS }).move(0.82, 0.62, 0.04); for (const y of [0.16, 0.52]) g.box(0.92, 0.07, 0.02, { color: WOOD, kind: 'wood', line: 'thin' }).move(0.46, y, 0.035); }, { joint: j.a }).move(-0.46, DECK + 0.02, 0.56);
    // two eyes in the heart, when somebody has woken up
    for (const s of [-1, 1]) { g.sphere(1, { seg: 8, color: INK.sumi, kind: 'ink', word: 63, joint: j.open }).scale(0.024, 0.04, 0.012).move(0.02 + s * 0.075, DECK + 1.10, 0.48); g.box(0.07, 0.014, 0.01, { color: INK.sumi, kind: 'ink', word: 63, joint: j.shut }).move(0.02 + s * 0.075, DECK + 1.09, 0.48); }
    g.box(w + 0.42, 0.08, 1.5, { color: WOOD_D, kind: 'wood', bevel: 0.015 }).rotX(0.13).move(0, DECK + h + 0.02, 0.05); slab(g, w + 0.5, 1.56, 0.26, 6).rotX(0.13).move(0, DECK + h + 0.09, 0.05);
    g.cyl(0.07, 0.07, 0.55, { sides: 10, color: IRON, kind: 'metal' }).move(0.38, DECK + h + 0.1, -0.2); g.cone(0.13, 0.1, { sides: 10, color: IRON, kind: 'metal' }).move(0.38, DECK + h + 0.66, -0.2);
    // a bench for those who wait, a roll on a nail
    g.box(0.66, 0.06, 0.34, { color: WOOD_L, kind: 'wood', bevel: 0.012 }).move(1.06, DECK + 0.36, 0.2); for (const s of [-1, 1]) g.box(0.05, 0.36, 0.3, { color: WOOD_D, kind: 'wood' }).move(1.06 + s * 0.27, DECK, 0.2); slab(g, 0.64, 0.33, 0.08, 9).move(1.06, DECK + 0.42, 0.2);
    g.group(() => { g.cyl(0.13, 0.13, 0.20, { sides: 16, color: Q.gofun, kind: 'paper', line: 'bold' }).rotZ(Math.PI / 2).move(0.1, 0, 0); g.sheet(3, 5, (u, v) => [(u - 0.5) * 0.20, 0.02 - v * 0.34, 0.13 + Math.sin(v * 3) * 0.02], { color: Q.gofun, kind: 'paper', double: true }); }, { joint: j.c }).move(-0.98, DECK + 0.62, 0.3); g.beam([-0.98, DECK, 0.24], [-0.98, DECK + 0.68, 0.24], 0.06, 0.06, { color: WOOD_D, kind: 'wood' });
  } },
  // ── レコード: a record as big as a table, a horn like a flower. a = the disc, b = the arm, c = the horn
  record: { p: { a: [-0.42, DECK + 0.42, 0.02], b: [0.62, DECK + 0.62, 0.46], c: [0.95, DECK + 0.5, -0.25] }, trim: '#8c3b2a', top: 2.9, bumps: [[-0.42, 1.8, 0.9], [0.95, 2.7, 0.55]], draw: (g, j) => {
    g.box(2.3, 0.34, 1.5, { color: '#7a4530', kind: 'wood', bevel: 0.05, line: 'bold' }).move(-0.10, DECK, 0); g.box(2.36, 0.05, 1.56, { color: '#a4683f', kind: 'wood', bevel: 0.02 }).move(-0.10, DECK + 0.32, 0);
    g.group(() => {
      g.cyl(0.86, 0.86, 0.05, { sides: 40, color: '#26222e', kind: 'metal', bevel: 0.012, line: 'bold' }); for (const r of [0.76, 0.66, 0.56, 0.46]) g.lathe([[r - 0.02, 0.052], [r, 0.058], [r + 0.02, 0.052]], { sides: 36, color: '#4b4658', kind: 'metal', line: 'thin' });
      g.cyl(0.30, 0.30, 0.012, { sides: 28, color: Q.persimmon, kind: 'paper' }).move(0, 0.052, 0); g.plate([[-0.2, -0.03], [0.02, -0.03], [0.02, 0.03], [-0.2, 0.03]], 0.004, { color: Q.gofun, kind: 'paper', line: 'thin' }).rotX(-Math.PI / 2).move(0.0, 0.068, 0.12); g.sphere(0.035, { seg: 8, ...BRASS }).move(0, 0.08, 0);
    }, { joint: j.a }).move(-0.42, DECK + 0.38, 0.02);
    g.group(() => { g.cyl(0.10, 0.10, 0.14, { ...BRASS, sides: 12 }); g.tube(curve([[0, 0.16, 0], [-0.25, 0.26, -0.03], [-0.55, 0.22, -0.10], [-0.70, 0.09, -0.14]], 8), 0.028, { sides: 6, ...BRASS }); g.box(0.10, 0.10, 0.09, { color: IRON, kind: 'metal' }).move(-0.70, 0.0, -0.14); }, { joint: j.b }).move(0.62, DECK + 0.38, 0.46);
    // the horn: a morning glory of eight petals
    g.tube(curve([[0.62, DECK + 0.36, -0.42], [0.95, DECK + 0.42, -0.45], [1.10, DECK + 0.72, -0.40], [0.98, DECK + 1.0, -0.24]], 10), (t) => 0.05 + 0.04 * t, { sides: 9, ...BRASS, joint: j.c });
    g.group(() => {
      g.sheet(32, 8, (u, v) => { const a = u * TAU, lob = 1 + 0.10 * v * Math.abs(Math.cos(a * 4)), r = (0.08 + 0.66 * Math.pow(v, 2.1)) * lob; return [Math.cos(a) * r, v * 0.78, Math.sin(a) * r]; }, { closedU: true, color: '#c65a78', kind: 'metal', double: true, line: 'bold' }).tint((_x, y) => mix('#8c3050', '#e58a9c', Math.min(1, y / 0.78) ** 1.4));
      g.sheet(18, 3, (u, v) => { const a = u * TAU, r = 0.03 + 0.24 * v; return [Math.cos(a) * r, 0.34 + v * 0.22, Math.sin(a) * r]; }, { closedU: true, color: '#ffd68a', kind: 'emissive', double: true, line: 'thin' });
    }, { joint: j.c }).rotX(0.95).rotY(-0.62).move(0.98, DECK + 0.98, -0.24);
    g.tube(curve([[1.05, DECK + 0.16, 0.76], [1.20, DECK + 0.16, 0.84], [1.20, DECK + 0.30, 0.86]], 5), 0.022, { sides: 5, ...BRASS, joint: j.d }); g.sphere(0.05, { seg: 7, color: WOOD_D, kind: 'wood', joint: j.d }).move(1.20, DECK + 0.33, 0.86);
  } },
  // ── ドア: a door. Just a door. a = the leaf, p = who lives behind it, q = who waits in front of it
  door: { p: { a: [-0.48, DECK, 0.1], p: [0.05, DECK, -0.42], q: [1.02, DECK, 0.16], c: [-1.05, DECK + 1.55, 0.2] }, trim: '#7a4a66', top: 3.05, bumps: [[0, 2.95, 0.6]], draw: (g, j) => {
    const h = 1.72, w = 1.0; for (const s of [-1, 1]) g.box(0.14, h + 0.12, 0.2, { color: Q.gofun, kind: 'wood', bevel: 0.02, line: 'bold' }).move(s * (w / 2 + 0.06), DECK, 0.06); g.box(w + 0.36, 0.17, 0.24, { color: Q.gofun, kind: 'wood', bevel: 0.03, line: 'bold' }).move(0, DECK + h + 0.02, 0.06);
    g.box(w, h, 0.02, { color: '#ffca68', kind: 'emissive', line: 'thin' }).move(0, DECK, -0.06);
    g.group(() => {
      const o: V2[] = [[0, 0], [w - 0.03, 0], [w - 0.03, h - 0.02], [0, h - 0.02]], q: V2[] = curve([[0.18, 1.12, 0], [0.18, 1.36, 0], [0.48, 1.55, 0], [0.78, 1.36, 0], [0.78, 1.12, 0]], 12).map((p) => [p[0], p[1]] as V2).reverse();
      g.plate(o, 0.07, { color: '#2f7d68', kind: 'wood', holes: [q], bevel: 0.01, line: 'bold' }); g.plate(q.slice().reverse(), 0.02, { color: '#ffdf9a', kind: 'emissive', line: 'thin' }).move(0, 0, 0); g.beam([0.48, 1.12, 0.03], [0.48, 1.54, 0.03], 0.03, 0.03, { color: '#24604f', kind: 'wood', line: 'thin' });
      for (const [x, y] of [[0.28, 0.12], [0.68, 0.12], [0.28, 0.58], [0.68, 0.58]] as const) g.box(0.30, 0.36, 0.02, { color: '#256653', kind: 'wood', bevel: 0.008, line: 'thin' }).move(x, y, 0.045); g.sphere(0.045, { seg: 9, ...BRASS }).move(0.86, 0.98, 0.08); g.box(0.26, 0.05, 0.02, { ...BRASS, line: 'thin' }).move(0.48, 1.0, 0.045);
    }, { joint: j.a }).move(-0.48, DECK + 0.02, 0.12);
    slab(g, w + 0.44, 0.38, 0.17, 4).move(0, DECK + h + 0.18, 0.06); g.box(0.86, 0.03, 0.42, { color: '#9c6a4a', kind: 'straw', line: 'thin' }).move(0, DECK, 0.52);
    rider(g, j, [0.05, DECK, -0.38], { r: 0.20, paper: '#ffd898', coat: '#a9606a', hat: 'night', hatColor: '#33538a', tall: 0.62 });
    rider(g, j, [1.02, DECK, 0.2], { r: 0.17, paper: '#ffd6b0', coat: '#5a86b8', hat: 'bobble', hatColor: '#cf4c28', second: true, yaw: -0.5, tall: 0.42 });
    // a lamp on a bracket, a small fir in a pot
    g.beam([-1.05, DECK, 0.1], [-1.05, DECK + 1.72, 0.1], 0.07, 0.07, { color: IRON, kind: 'metal' }); g.beam([-1.05, DECK + 1.68, 0.1], [-1.05, DECK + 1.68, 0.36], 0.05, 0.05, { color: IRON, kind: 'metal' }); g.lathe([[0.05, 0], [0.13, -0.05], [0.15, -0.18], [0.10, -0.30], [0.04, -0.32]], { sides: 12, color: '#ffd07a', kind: 'emissive', joint: j.c }).move(-1.05, DECK + 1.62, 0.34);
    g.group(() => { g.cyl(0.13, 0.17, 0.24, { sides: 12, color: '#b5452a', kind: 'stone' }); for (const [y, r, q] of [[0.24, 0.30, 0.34], [0.44, 0.23, 0.32], [0.64, 0.15, 0.30]] as const) g.cone(r, q, { sides: 10, color: Q.pine, kind: 'foliage' }).move(0, y, 0); }).move(-0.98, DECK, 0.42);
  } },
  // ── アイス: a lolly, taller than its passenger. a = the lolly, p = the snowman
  ice: { p: { a: [-0.45, DECK, 0], p: [0.85, DECK, 0.15], c: [0.85, DECK + 0.95, 0.15] }, trim: '#5f93b0', top: 3.15, bumps: [[-0.45, 3.0, 0.6], [0.85, 2.1, 0.5]], draw: (g, j) => {
    g.group(() => {
      g.box(0.15, 0.62, 0.09, { color: '#e2c089', kind: 'wood', bevel: 0.03 }); const o: V2[] = [[-0.48, 0], [0.48, 0]]; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI; o.push([Math.cos(a) * 0.48, 1.10 + Math.sin(a) * 0.42]); }
      const bite = (p: V2): V2 => { const dx = p[0] - 0.50, dy = p[1] - 1.42, d = Math.hypot(dx, dy); return d < 0.26 ? [0.50 + (dx / (d || 1)) * 0.26, 1.42 + (dy / (d || 1)) * 0.26] : p; };
      g.plate(o.map(bite), 0.34, { color: '#a8dbe4', kind: 'glass', bevel: 0.09, line: 'bold', crease: 60 }).move(0, 0.42, 0).tint((_x, y) => (y > 1.36 ? '#f2a0ae' : y > 1.26 ? '#f7d9d4' : undefined));
      for (const x of [-0.2, 0.2]) g.box(0.09, 0.86, 0.02, { color: '#c8ecf0', kind: 'glass', bevel: 0.01, line: 'thin' }).move(x, 0.55, 0.18);
    }, { joint: j.a }).move(-0.45, DECK - 0.05, 0);
    // drifts of crushed ice around its foot, icicles on the deck
    for (const [x, z, s] of [[-0.95, 0.35, 0.22], [-0.1, 0.45, 0.20], [-0.8, -0.4, 0.26], [0.15, -0.35, 0.24], [-0.5, 0.5, 0.16]] as const) g.ico(s, 1, { color: '#e4f3f6', kind: 'snow' }).scale(1.3, 0.8, 1).move(x, DECK + s * 0.3, z); for (let i = 0; i < 15; i++) g.cone(0.028, 0.10 + 0.13 * noise2(i * 3.3, 2), { sides: 5, color: '#dff1f6', kind: 'glass', line: 'thin' }).rotX(Math.PI).move(-1.45 + i * 0.207, DECK - 0.04, SIDE + 0.035);
    // the snowman, who has never been so warm
    g.group(() => { g.ico(0.34, 3).noise(0.02, 5).scale(1.05, 0.88, 1).move(0, 0.26, 0); g.ico(0.255, 3).noise(0.016, 6).scale(1, 0.94, 1).move(0, 0.70, 0); g.ico(0.20, 3).noise(0.012, 6).move(0, 1.05, 0); }, { color: '#fbfaf5', kind: 'snow', joint: j.p, line: 'bold' }).move(0.85, DECK, 0.12);
    g.cone(0.035, 0.22, { sides: 7, color: '#e67c35', joint: j.p }).rotX(Math.PI / 2).move(0.85, DECK + 1.04, 0.30); for (const s of [-1, 1]) { g.sphere(0.024, { seg: 7, color: INK.sumi, kind: 'ink', word: 63, joint: j.open }).move(0.85 + s * 0.075, DECK + 1.11, 0.305); g.box(0.06, 0.014, 0.01, { color: INK.sumi, kind: 'ink', word: 63, joint: j.shut }).move(0.85 + s * 0.075, DECK + 1.10, 0.315); } for (const y of [0.62, 0.76]) g.sphere(0.026, { seg: 6, color: INK.sumi, joint: j.p, line: 'thin' }).move(0.85, DECK + y, 0.365);
    g.tube(circle(0.20, 12).map((p) => [0.85 + p[0], DECK + 0.90 + p[1] * 0.08, 0.12 + p[1]] as V3), 0.045, { closed: true, sides: 7, color: '#4f9d9a', kind: 'cloth', joint: j.p }); g.box(0.09, 0.26, 0.03, { color: '#4f9d9a', kind: 'cloth', joint: j.p }).move(0.95, DECK + 0.62, 0.36);
    g.group(() => { g.cyl(0.17, 0.15, 0.22, { sides: 14, color: '#2b2430', kind: 'cloth' }); g.cyl(0.26, 0.26, 0.025, { sides: 16, color: '#2b2430', kind: 'cloth' }); g.cyl(0.172, 0.17, 0.05, { sides: 14, color: '#b5452a', kind: 'cloth' }).move(0, 0.03, 0); }, { joint: j.c }).rotZ(-0.12).move(0.86, DECK + 1.20, 0.12);
  } },
  // ── スープ: a kettle with a chimney. a = the lid, b = the spoon, p = the big round head
  soup: { p: { a: [-0.42, DECK + 1.10, 0], b: [-0.42, DECK + 1.1, 0.1], p: [0.92, DECK, 0], c: [-0.42, DECK + 0.2, 0.5] }, trim: '#7a3f2c', top: 3.3, bumps: [[-0.42, 2.7, 0.95], [0.92, 2.3, 0.5]], draw: (g, j) => {
    g.group(() => {
      g.lathe([[0.34, 0.12], [0.62, 0.22], [0.80, 0.50], [0.82, 0.74], [0.74, 0.98], [0.66, 1.06], [0.72, 1.12], [0.70, 1.16], [0.60, 1.12]], { sides: 30, color: '#c2703a', kind: 'metal', crease: 34, line: 'bold' }); g.tube(circle(0.815, 28).map((p) => [p[0], 0.62, p[1]] as V3), 0.028, { closed: true, sides: 5, ...BRASS, line: 'thin' });
      g.lathe([[0, 1.05], [0.64, 1.05]], { sides: 24, color: '#ffb84a', kind: 'emissive', line: 'thin' }); for (const s of [-1, 1]) g.tube(curve([[s * 0.80, 0.80, 0], [s * 1.0, 0.86, 0], [s * 0.98, 0.66, 0], [s * 0.81, 0.62, 0]], 8), 0.04, { sides: 6, color: IRON, kind: 'metal' });
      // the grate, and fire behind it
      g.box(0.62, 0.26, 0.04, { color: '#ff9238', kind: 'emissive', line: 'thin' }).move(0, 0.04, 0.60); for (let i = 0; i < 6; i++) g.box(0.03, 0.28, 0.05, { color: IRON, kind: 'metal', line: 'thin' }).move(-0.28 + i * 0.112, 0.03, 0.64); g.box(1.36, 0.10, 1.3, { color: IRON, kind: 'metal', bevel: 0.02 }); for (const s of [-1, 1]) g.box(0.10, 0.34, 1.2, { color: IRON, kind: 'metal' }).move(s * 0.56, 0, 0);
    }).move(-0.42, DECK, 0);
    g.group(() => { g.lathe([[0.71, 0], [0.70, 0.05], [0.50, 0.17], [0.20, 0.23], [0, 0.24]], { sides: 28, color: '#a9592c', kind: 'metal', crease: 40, line: 'bold' }); g.sphere(0.08, { seg: 9, ...BRASS }).move(0, 0.30, 0); }, { joint: j.a }).move(-0.42, DECK + 1.13, 0);
    g.tube(curve([[0.18, DECK + 0.72, -0.44], [0.30, DECK + 1.0, -0.5], [0.30, DECK + 1.5, -0.5], [0.30, DECK + 1.98, -0.5]], 8), 0.10, { sides: 11, color: IRON2, kind: 'metal' }); g.lathe([[0.10, 0], [0.17, 0.04], [0.17, 0.10], [0.11, 0.14]], { sides: 12, ...BRASS }).move(0.30, DECK + 1.94, -0.5);
    rider(g, j, [0.92, DECK, 0.06], { r: 0.33, h: 0.56, paper: '#ffcf84', coat: '#8c3b2a', hat: 'none', yaw: -0.25, tall: 0.34 });
    g.group(() => { g.rod([0, 0, 0], [0, 0.66, 0.05], 0.022, {}); g.sphere(0.10, { seg: 10 }).scale(0.85, 1.25, 0.35).move(0, 0.76, 0.06); }, { color: '#c9d2da', kind: 'metal', joint: j.p, oneId: true }).rotZ(-0.2).move(1.30, DECK + 0.24, 0.30);
  } },
  // ── プリン: two spans high, trembling. a = the pudding (stretches), b = its caramel, c = the crown, d = its face, e = the picture of a pudding in a frame
  pudding: { p: { a: [-0.1, DECK + 0.08, 0], b: [-0.1, DECK + 0.6, 0], pb: 'a', c: [-0.1, DECK + 1.35, 0], pc: 'b', d: [-0.1, DECK + 0.72, 0.6], pd: 'b', e: [-0.1, DECK, 0.1] }, trim: '#d99a34', top: 2.85, bumps: [[-0.1, 2.75, 0.95]], draw: (g, j) => {
    g.lathe([[0, 0], [0.98, 0], [1.10, 0.05], [1.14, 0.10], [1.06, 0.09], [0, 0.05]], { sides: 32, color: Q.gofun, kind: 'paper', line: 'bold' }).scale(1, 1, 0.74).move(-0.1, DECK, 0);
    const body = g.lathe([[0, 0], [0.76, 0], [0.80, 0.05], [0.74, 0.55], [0.655, 1.04], [0.62, 1.12], [0.55, 1.16], [0, 1.17]], { sides: 32, color: '#cf9238', kind: 'emissive', crease: 60, line: 'bold' }).scale(1, 1, 0.92).move(-0.1, DECK + 0.08, 0).skin(j.a, j.b, 'y', 0.05, 0.75); void body;
    g.sheet(32, 5, (u, v) => { const a = u * TAU, drip = 0.10 + 0.17 * Math.pow(0.5 + 0.5 * Math.sin(a * 5 + 0.6), 2), y = 1.185 - v * v * (0.06 + drip), r = (v < 0.35 ? (v / 0.35) * 0.60 : lerp(0.60, 0.668 + (1.12 - y) * 0.13, Math.min(1, (v - 0.35) / 0.3))); return [Math.cos(a) * r, y + (v < 0.35 ? 0.005 : 0), Math.sin(a) * r * 0.93]; }, { closedU: true, color: '#8f4418', kind: 'matte', joint: j.b, double: true, line: 'normal' }).move(-0.1, DECK + 0.08, 0);
    for (const s of [-1, 1]) { g.sphere(1, { seg: 9, color: INK.sumi, kind: 'ink', word: 63, joint: j.open }).scale(0.034, 0.055, 0.014).move(-0.1 + s * 0.20, DECK + 0.72, 0.655); g.tube(curve([[-0.05, 0.012, 0], [0, -0.014, 0.006], [0.05, 0.012, 0]], 5), 0.011, { sides: 4, color: INK.sumi, kind: 'ink', word: 63, joint: j.shut }).move(-0.1 + s * 0.20, DECK + 0.72, 0.665); g.sphere(1, { seg: 8, color: '#f0955a', kind: 'paper', joint: j.d, line: 'thin' }).scale(0.055, 0.032, 0.008).move(-0.1 + s * 0.33, DECK + 0.62, 0.63); } g.tube(curve([[-0.05, 0.01, 0], [0, -0.02, 0.006], [0.05, 0.01, 0]], 5), 0.010, { sides: 4, color: INK.sumi, kind: 'ink', word: 63, joint: j.d }).move(-0.1, DECK + 0.60, 0.68);
    // the crown pops out of the caramel
    g.group(() => { const n = 7; g.sheet(n * 4, 2, (u, v) => { const a = u * TAU, k = Math.abs(((u * n) % 1) - 0.5) * 2, r = 0.30 + v * 0.05; return [Math.cos(a) * r, v * (0.16 + 0.20 * k), Math.sin(a) * r]; }, { closedU: true, ...BRASS, double: true, line: 'bold' }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.sphere(0.04, { seg: 7, color: i % 2 ? '#e0506a' : '#5fc0c8', kind: 'glass', line: 'thin' }).move(Math.cos(a) * 0.355, 0.40, Math.sin(a) * 0.355); } g.tube(circle(0.305, 24).map((p) => [p[0], 0.03, p[1]] as V3), 0.032, { closed: true, sides: 5, ...BRASS }); }, { joint: j.c }).move(-0.1, DECK + 1.25, 0);
    // or only a picture of one, in a frame
    g.group(() => { g.box(1.9, 1.5, 0.06, { color: Q.gofun, kind: 'paper' }).move(0, 0.05, 0); for (const s of [-1, 1]) { g.box(0.13, 1.72, 0.12, { ...BRASS, bevel: 0.03 }).move(s * 0.98, -0.02, 0.02); g.box(2.08, 0.13, 0.12, { ...BRASS, bevel: 0.03 }).move(0, 0.75 + s * 0.80, 0.02); } g.plate([[-0.62, 0], [0.62, 0], [0.50, 0.72], [-0.50, 0.72]], 0.02, { color: '#f6cf73', kind: 'paper' }).move(0, 0.36, 0.05); g.plate([[-0.54, 0], [-0.42, -0.14], [-0.30, 0], [-0.12, -0.2], [0.05, 0], [0.22, -0.1], [0.36, 0], [0.54, 0], [0.50, 0.22], [-0.50, 0.22]], 0.02, { color: '#8a3f16', kind: 'paper' }).move(0, 0.90, 0.065); for (const s of [-1, 1]) g.sphere(1, { seg: 8, color: INK.sumi, kind: 'ink', word: 63 }).scale(0.03, 0.05, 0.01).move(s * 0.16, 0.68, 0.085); }, { joint: j.e }).move(-0.1, DECK, 0.1);
  } },
  // ── スタート: nothing but a lever. a = the lever, b = the needle of its clock
  start: { p: { a: [-0.15, DECK + 0.42, 0], b: [0.98, DECK + 0.95, 0.24], p: [0.95, DECK, 0] }, trim: '#3f7d5c', top: 3.2, bumps: [[-0.15, 2.9, 0.55], [0.98, 2.2, 0.5]], draw: (g, j) => {
    g.box(1.5, 0.30, 1.1, { color: IRON, kind: 'metal', bevel: 0.04, line: 'bold' }).move(-0.15, DECK, 0); g.box(1.3, 0.12, 0.9, { color: IRON2, kind: 'metal', bevel: 0.03 }).move(-0.15, DECK + 0.29, 0);
    const arc = (r: number): V3[] => Array.from({ length: 13 }, (_, i) => { const a = lerp(-0.95, 0.95, i / 12); return [Math.sin(a) * r, Math.cos(a) * r, 0] as V3; }); g.group(() => { for (const z of [-0.2, 0.2]) { g.tube(arc(0.86).map((p) => [p[0], p[1], z] as V3), 0.04, { sides: 6, ...BRASS }); for (let i = 0; i < 7; i++) { const a = lerp(-0.9, 0.9, i / 6); g.box(0.05, 0.10, 0.05, { ...BRASS, line: 'thin' }).move(0, 0.84, 0).rotZ(-a).move(0, 0, z); } for (const s of [-1, 1]) g.beam([s * 0.70, 0.50, z], [s * 0.52, 0, z], 0.06, 0.06, { ...BRASS }); } }).move(-0.15, DECK + 0.42, 0);
    g.group(() => { g.beam([0, -0.05, 0], [0, 1.52, 0], 0.13, 0.10, { color: '#4f9d6e', kind: 'metal' }); g.sphere(0.20, { seg: 16, color: '#5fc07c', kind: 'emissive', line: 'bold' }).move(0, 1.64, 0); g.beam([0.10, 0.9, 0], [0.24, 1.36, 0], 0.05, 0.05, { ...BRASS }); g.cyl(0.13, 0.13, 0.30, { sides: 14, ...BRASS }).rotX(Math.PI / 2).move(0, 0, -0.15); }, { joint: j.a }).move(-0.15, DECK + 0.42, 0);
    // a clock face on a post, a stool
    g.beam([0.98, DECK, 0], [0.98, DECK + 0.7, 0], 0.09, 0.09, { color: IRON, kind: 'metal' }); g.cyl(0.36, 0.36, 0.16, { sides: 26, ...BRASS, bevel: 0.03, line: 'bold' }).rotX(Math.PI / 2).move(0.98, DECK + 0.95, 0.02); g.cyl(0.30, 0.30, 0.02, { sides: 26, color: Q.gofun, kind: 'emissive' }).rotX(Math.PI / 2).move(0.98, DECK + 0.95, 0.18); for (let i = 0; i < 9; i++) { const a = lerp(-2.3, 2.3, i / 8); g.box(0.018, 0.05, 0.01, { color: INK.sumi, kind: 'ink', line: 'thin' }).move(0, 0.225, 0).rotZ(-a).move(0.98, DECK + 0.95, 0.205); } g.plate([[-0.02, -0.05], [0.02, -0.05], [0.006, 0.21], [-0.006, 0.21]], 0.012, { color: '#b5452a', kind: 'paper', joint: j.b, line: 'thin' }).move(0.98, DECK + 0.95, 0.215); slab(g, 0.5, 0.2, 0.10, 5).move(0.98, DECK + 1.29, 0.02);
    for (const s of [-1, 1]) g.box(0.06, 0.5, 0.06, { ...BRASS }).move(-0.15 + s * 1.12 - (s > 0 ? 0.3 : 0), DECK, 0.7); g.rod([-1.27, DECK + 0.5, 0.7], [0.67, DECK + 0.5, 0.7], 0.025, { ...BRASS });
  } },
  // ── ンジャメナ: a small yellow railcar with a sun on its side, from very far away. p, q = the family
  far: { p: { p: [-0.55, DECK + 0.32, 0.2], q: [0.45, DECK + 0.32, 0.2], a: [0, DECK, 0] }, trim: '#f0b83a', top: 2.75, bumps: [[-1.0, 2.86, 1.3], [0.35, 2.98, 1.3], [1.2, 2.7, 1.2]], draw: (g, j) => {
    const h = 1.16; g.box(LONG - 0.06, 0.40, 1.62, { color: '#f0b83a', kind: 'wood', bevel: 0.03, line: 'bold' }).move(0, DECK, 0); g.box(LONG - 0.06, 0.24, 1.62, { color: '#f0b83a', kind: 'wood', bevel: 0.02 }).move(0, DECK + h - 0.2, 0);
    g.box(LONG - 0.2, h - 0.5, 0.03, { color: '#ffd98c', kind: 'emissive', line: 'thin' }).move(0, DECK + 0.38, -0.5); for (const x of [-LONG / 2 + 0.09, -0.06, LONG / 2 - 0.09]) for (const z of [-0.76, 0.76]) g.box(0.12, h - 0.4, 0.1, { color: '#f0b83a', kind: 'wood', bevel: 0.012 }).move(x, DECK + 0.38, z);
    const roof = (z: number): number => DECK + h + 0.02 + 0.22 * Math.cos((z / 0.98) * 1.35); g.sheet(3, 12, (u, v) => { const z = (v - 0.5) * 1.92; return [(0.5 - u) * (LONG + 0.18), roof(z), z]; }, { color: Q.gofun, kind: 'metal', double: true, line: 'bold' }); for (const s of [-1, 1]) g.plate([...Array.from({ length: 9 }, (_, i): V2 => { const z = lerp(-0.82, 0.82, i / 8); return [z, roof(z) - DECK - h]; }), [0.82, -0.02], [-0.82, -0.02]], 0.05, { color: '#f0b83a', kind: 'wood' }).rotY(Math.PI / 2).move(s * (LONG / 2 - 0.05), DECK + h, 0);
    // the sun
    g.group(() => { g.cyl(0.17, 0.17, 0.02, { sides: 22, color: '#d9512a', kind: 'paper' }).rotX(Math.PI / 2); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.plate([[-0.035, 0.20], [0.035, 0.20], [0, 0.31]], 0.02, { color: '#d9512a', kind: 'paper', line: 'thin' }).rotZ(a); } }).move(0, DECK + 0.20, 0.83);
    rider(g, j, [-0.55, DECK + 0.10, 0.3], { r: 0.21, paper: '#ffe0a2', coat: '#2f9d8a', hat: 'none', tall: 0.34 }); rider(g, j, [0.45, DECK + 0.10, 0.3], { r: 0.17, paper: '#ffd6a0', coat: '#d9512a', hat: 'none', second: true, tall: 0.30 }); rider(g, j, [0.95, DECK + 0.06, 0.24], { r: 0.13, paper: '#ffe6b8', coat: '#3f74b8', hat: 'none', second: true, tall: 0.26 }); rider(g, j, [-1.05, DECK + 0.10, 0.2], { r: 0.19, paper: '#ffdca0', coat: '#c65a78', hat: 'none', tall: 0.36 });
  } },
};

const baked = new Map<RollId, Model>();
export function model(id: RollId): Model {
  const old = baked.get(id); if (old) return old; const d = D[id], rig = rigOf(d.p), g = new Geo(31 + id.length), j = rig.id;
  g.paint({ word: C[id], joint: j.root }); truck(g, j, d.trim); g.paint({ joint: j.body }); d.draw(g, j); hood(g, j, d.top, d.bumps, id === 'far' ? 0.17 : 0.42);
  const m = { rig, geometry: g.bake() }; baked.set(id, m); return m;
}
/** Height of the car's top, for lights and steam. */
export const topOf = (id: RollId): number => D[id].top;
/** Colour of its lamps, and of the light it gives. */
export const HUE: Readonly<Record<RollId | 'engine', string>> = { light: '#ffe9a8', toilet: '#ffb0a0', record: '#ff9ab8', door: '#8fe6c8', ice: '#9fe0f2', soup: '#ffb066', pudding: '#ffd66a', start: '#9fe88a', far: '#ffe070', engine: '#ff9a72' };
