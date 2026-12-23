/**
 * III-1, the cable car. We look into it as into a doll's house: the near wall is not there. One mesh with joints for everything (cabin, two
 * doors, every control, straps, lamp, wheels, the snow on its roof): one draw call, one more for its shadow. Both cars share the mesh; car 2 has
 * its controls in another order, which is only a matter of shifting joints.
 *
 *   const car = ctx.actor(new Car(ORDER1), DOCK.low);
 *   car.door('L', 1);            0 shut .. 1 open              car.swing = 0.05;      leans from the rope
 *   car.to([x, y, z], out)       a point of its own frame in the world           car.matrix     the same for whole panels of letters
 *   car.press('stop', k)         0 .. 1                         car.lamp = 1           the lamp under the ceiling
 */
import { Matrix4, Vector3, Vector4, type BufferGeometry } from 'three';
import { Actor } from '../core/actor';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { Puppet, Rig } from '../core/puppet';
import { circle, curve, Geo, lerp, mix, TAU, type V2, type V3 } from '../kit/geo';
import { C, CAR, cells, ORDER1, type Knob } from './a3s1.plan';
import { SNOW } from './a3s4.town';

const { L, D, floor: Y0, back: ZB, hang: HANG, board: B } = CAR, X = L / 2, ZF = D / 2, X1 = cells(ORDER1);
const HINGE = -0.52, DOORW = 1.2, DOORH = 2.08, RAIL = 2.62, STRAPS = [-1.45, -0.55, 0.42], WHEELS = [-0.55, 0, 0.55], LAMP: V3 = [1.26, 2.98, 0.05];
const KZ = B.z + 0.075;
const RIG = new Rig([
  ['root', null, [0, HANG, 0]], ['doorL', 'root', [-X, Y0, HINGE]], ['doorR', 'root', [X, Y0, HINGE]],
  ['cDoor', 'root', [X1.door, B.knobs, KZ]], ['paper', 'cDoor', [X1.door, B.y1 - 0.02, KZ + 0.075]], ['open', 'cDoor', [X1.door - 0.105, B.knobs, KZ]], ['shut', 'cDoor', [X1.door + 0.105, B.knobs, KZ]],
  ['cLight', 'root', [X1.light, B.knobs, KZ]], ['knife', 'cLight', [X1.light, B.knobs - 0.14, KZ + 0.05]],
  ['cBell', 'root', [X1.bell, B.ledge, KZ]], ['dome', 'cBell', [X1.bell, B.ledge + 0.03, KZ + 0.13]],
  ['cStart', 'root', [X1.start, B.knobs, KZ]], ['crank', 'cStart', [X1.start - 0.16, B.knobs, KZ + 0.05]], ['needle', 'cStart', [X1.start + 0.24, B.knobs - 0.05, KZ + 0.05]],
  ['cStop', 'root', [X1.stop, B.knobs, KZ]], ['mush', 'cStop', [X1.stop, B.knobs, KZ]],
  ['lamp', 'root', LAMP], ['s0', 'root', [STRAPS[0], RAIL, -0.3]], ['s1', 'root', [STRAPS[1], RAIL, -0.3]], ['s2', 'root', [STRAPS[2], RAIL, -0.3]],
  ['w0', 'root', [WHEELS[0], HANG + 0.1, 0]], ['w1', 'root', [WHEELS[1], HANG + 0.1, 0]], ['w2', 'root', [WHEELS[2], HANG + 0.1, 0]], ['snow', 'root', [0, 3.3, -0.5]],
]);
type J = (typeof RIG.names)[number];
const j = RIG.id;
const RED = Q.vermilionDeep, RED2 = mix(Q.vermilionDeep, INK.sumi, 0.22), WOOD = '#a4683f', WOOD2 = '#7d4d31', WOOD3 = '#5b3728', PINE = mix(Q.pine, INK.sumi, 0.30), FLOORW = '#8d7a68', BRASS = Q.goldLeaf, IRON = '#33343f', PAPER = INK.paper;
/** Height of the roof over z, from its cut edge in the middle to the eaves behind. */
const roofY = (t: number): number => 3.14 + 0.32 * Math.cos(t * Math.PI * 0.5) ** 0.9;

const baked = new Map<number, BufferGeometry>();
function model(ads: number): BufferGeometry {
  const old = baked.get(ads); if (old) return old;
  const g = new Geo(31), W = C.car, brass = { color: BRASS, kind: 'metal' as const }, wood = { color: WOOD, kind: 'wood' as const }, lac = { color: RED, kind: 'metal' as const }, cut = { color: PAPER, kind: 'paper' as const, line: 'bold' as const };
  g.paint({ word: W, joint: j.root });
  // ── floor, the edge where the near wall was sawn off, the red belly
  g.group(() => {
    g.box(L, 0.1, D, { color: WOOD3, kind: 'wood' }).move(0, 0.01, 0);
    for (let i = 0; i < 7; i++) g.box(L - 0.08, 0.02, D / 7 - 0.018, { color: FLOORW, kind: 'wood', line: 'thin' }).vary(0.12).move(0, Y0 - 0.012, ZB + (i + 0.5) * (D / 7));
    g.box(L + 0.02, 0.13, 0.05, cut).move(0, 0, ZF);
    const belly: V2[] = [[-X - 0.03, 0], [-X - 0.05, -0.12], [-X + 0.1, -0.33], [-X + 0.42, -0.40], [X - 0.42, -0.40], [X - 0.1, -0.33], [X + 0.05, -0.12], [X + 0.03, 0]];
    g.plate(belly, D - 0.02, { ...lac, bevel: 0.03, line: 'bold' });
    g.box(L + 0.08, 0.04, D + 0.05, { ...brass, bevel: 0.01 }).move(0, -0.04, 0);
    for (const x of [-1.5, -0.5, 0.5, 1.5]) g.cyl(0.05, 0.05, 0.03, { ...brass, sides: 12, line: 'thin' }).rotX(Math.PI / 2).move(x, -0.22, ZF - 0.02);
  });
  // ── back wall: boards below, the panel, windows without glass (one sees the sky go by), the rail with the plates
  g.group(() => {
    g.box(L - 0.02, B.ledge - Y0, 0.03, { color: WOOD3, kind: 'wood', line: 'thin' }).move(0, Y0, ZB + 0.005);
    const n = 11; for (let i = 0; i < n; i++) g.box(L / n - 0.016, B.ledge - Y0 - 0.02, 0.06, { color: PINE, kind: 'wood', line: 'thin' }).vary(0.14).move(-X + (i + 0.5) * (L / n), Y0, ZB + 0.03);
    g.box(L, 0.1, 0.09, { color: WOOD3, kind: 'wood', bevel: 0.015 }).move(0, Y0, ZB + 0.05);
    g.box(L - 0.02, CAR.window.y0 - B.ledge, 0.06, { color: WOOD2, kind: 'wood' }).move(0, B.ledge, ZB + 0.03);
    for (const x of [-X + 0.06, -0.735, 0.735, X - 0.06]) g.box(0.12, CAR.window.y1 - CAR.window.y0 + 0.06, 0.1, { ...wood, bevel: 0.015 }).move(x, CAR.window.y0 - 0.03, ZB + 0.05);
    for (const y of [CAR.window.y0 - 0.05, CAR.window.y1]) g.box(L - 0.02, 0.06, 0.15, { color: WOOD2, kind: 'wood', bevel: 0.012 }).move(0, y, ZB + 0.07);
    g.box(L - 0.02, 0.44, 0.06, { color: mix(WOOD, '#e2b765', 0.25), kind: 'wood' }).move(0, CAR.window.y1 + 0.05, ZB + 0.03);
    g.box(L - 0.1, 0.025, 0.05, { ...brass, line: 'thin' }).move(0, CAR.ads - 0.145, ZB + 0.085);
  });
  // ── the panel: dark board, brass frame, a ledge just wide enough for a fox
  g.group(() => {
    const w = B.x1 - B.x0 + 0.24, x = (B.x0 + B.x1) / 2;
    g.box(w + 0.08, B.y1 - B.y0 + 0.08, 0.05, { ...brass, bevel: 0.02, line: 'bold' }).move(x, B.y0 - 0.04, B.z - 0.045);
    g.box(w, B.y1 - B.y0, 0.05, { color: '#262231', kind: 'matte', bevel: 0.012 }).move(x, B.y0, B.z - 0.015);
    g.box(w + 0.16, 0.05, 0.3, { color: WOOD3, kind: 'wood', bevel: 0.015 }).move(x, B.ledge - 0.05, B.z + 0.05); g.box(w + 0.18, 0.03, 0.02, { ...brass, line: 'thin' }).move(x, B.ledge - 0.04, B.z + 0.205);
    for (const s of [-1, 1]) g.beam([x + s * (w / 2 - 0.1), B.ledge - 0.05, B.z + 0.14], [x + s * (w / 2 - 0.1), B.ledge - 0.26, ZB + 0.08], 0.045, 0.05, { color: WOOD3, kind: 'wood' });
  }, { word: C.desk });
  // ── the ends: a doorway each, rail and glass above, a gold boss for the old mark
  for (const s of [-1, 1]) g.group(() => {
    const x = s * (X - 0.05), z0 = HINGE - 0.02, z1 = HINGE + DOORW + 0.02;
    g.box(0.1, 1.0, z0 - ZB, { color: RED2, kind: 'metal' }).move(x, Y0, (ZB + z0) / 2); g.box(0.1, 3.1 - Y0 - 1.95, z0 - ZB, lac).move(x, Y0 + 1.95, (ZB + z0) / 2); g.box(0.09, 0.97, 0.05, { ...brass, line: 'thin' }).move(x, Y0 + 0.99, z0 - 0.02); g.box(0.09, 0.97, 0.05, { ...brass, line: 'thin' }).move(x, Y0 + 0.99, ZB + 0.06);
    g.box(0.1, 3.02 - Y0 - DOORH, z1 - z0, lac).move(x, Y0 + DOORH + 0.02, (z0 + z1) / 2); g.box(0.15, 0.05, z1 - z0 + 0.06, { ...brass, bevel: 0.01 }).move(x, Y0 + DOORH, (z0 + z1) / 2);
    g.box(0.1, 2.9, ZF - z1, lac).move(x, Y0, (ZF + z1) / 2); g.box(0.11, 2.92, 0.04, cut).move(x, Y0, ZF);
    g.rod([x - s * 0.09, Y0 + 0.75, z1 + 0.06], [x - s * 0.09, Y0 + 1.55, z1 + 0.06], 0.02, { ...brass, sides: 7 });
  });
  g.cyl(0.2, 0.2, 0.05, { ...brass, sides: 22, bevel: 0.012 }).rotX(Math.PI / 2).move(CAR.boss, CAR.ads, ZB + 0.08); g.cyl(0.168, 0.168, 0.012, { color: INK.slate, kind: 'matte', sides: 22, line: 'thin' }).rotX(Math.PI / 2).move(CAR.boss, CAR.ads, ZB + 0.122);
  // the bracket outside where the lamp should be: a ring with nothing in it
  g.group(() => { g.beam([X, 2.52, 0.1], [X + 0.26, 2.52, 0.1], 0.05, 0.05); g.tube(circle(0.15, 16).map((p) => [X + 0.3, 2.52 + p[1], 0.1 + p[0]] as V3), 0.026, { closed: true, sides: 6 }); }, { color: IRON, kind: 'metal' });
  // ── roof: only the far half of it
  { const N = 8, z = (t: number): number => lerp(0.22, ZB - 0.16, t), s = g.begin({ ...lac, line: 'bold' }), top = [-1, 1].map((k) => Array.from({ length: N + 1 }, (_, i) => g.v(k * (X + 0.16), roofY(i / N), z(i / N)))), low = [-1, 1].map((k) => Array.from({ length: N + 1 }, (_, i) => g.v(k * (X + 0.16), roofY(i / N) - 0.1, z(i / N))));
    for (let i = 0; i < N; i++) { g.q(top[0][i], top[1][i], top[1][i + 1], top[0][i + 1]); g.q(low[0][i + 1], low[1][i + 1], low[1][i], low[0][i]); for (const [e, a] of [[0, 1], [1, 0]] as const) { const v = a ? [top[e][i + 1], low[e][i + 1], low[e][i], top[e][i]] : [top[e][i], low[e][i], low[e][i + 1], top[e][i + 1]]; g.q(v[0], v[1], v[2], v[3]); } } g.end(s).smooth(30); }
  g.box(L + 0.32, 0.11, 0.045, cut).move(0, roofY(0) - 0.105, 0.225); g.box(L + 0.34, 0.05, 0.07, { ...brass, bevel: 0.01 }).move(0, 3.05, ZB - 0.15);
  // ── a rail for the straps, the straps, the lamp
  g.rod([-X + 0.08, RAIL, -0.3], [X - 0.08, RAIL, -0.3], 0.018, { ...brass, sides: 6, line: 'thin' });
  STRAPS.forEach((x, i) => g.group(() => { g.box(0.034, 0.2, 0.012, { color: WOOD3, kind: 'cloth', line: 'thin' }).move(x, RAIL - 0.2, -0.3); g.tube(circle(0.075, 12).map((p) => [x + p[0], RAIL - 0.265 + p[1], -0.3] as V3), 0.013, { closed: true, sides: 5, color: Q.gofun, kind: 'paper' }); }, { joint: [j.s0, j.s1, j.s2][i] }));
  g.group(() => { const [x, y, z] = LAMP; g.cyl(0.012, 0.012, 0.18, { ...brass, sides: 5 }).move(x, y - 0.16, z); g.lathe([[0.03, 0], [0.15, -0.05], [0.17, -0.09], [0.16, -0.10], [0.13, -0.05], [0.02, -0.02]], { color: IRON, kind: 'metal', sides: 16 }).move(x, y - 0.15, z); g.lathe([[0, -0.2], [0.06, -0.19], [0.1, -0.13], [0.09, -0.06], [0, -0.05]], { sides: 14, color: '#ffd98c', kind: 'emissive' }).move(x, y - 0.15, z); }, { joint: j.lamp });
  // ── a bench beside the panel, and what is left of a poster above it
  g.group(() => {
    const [x, y, z] = CAR.bench; g.box(0.92, 0.1, 0.5, { color: mix(Q.bengara, Q.magenta, 0.15), kind: 'cloth', bevel: 0.035 }).move(x, y + 0.4, z); for (const s of [-1, 1]) for (const q of [-0.16, 0.16]) g.box(0.06, 0.4, 0.06, { color: WOOD3, kind: 'wood' }).move(x + s * 0.38, y, z + q);
  });
  g.group(() => {
    const x0 = 1.68, y0 = 1.34, w = 0.44, h = 0.62, z = ZB + 0.075, o: V2[] = [[x0, y0 + h], [x0, y0 + 0.02], [x0 + 0.14, y0], [x0 + 0.2, y0 + 0.05], [x0 + 0.27, y0 + 0.03], [x0 + 0.31, y0 + 0.13], [x0 + 0.38, y0 + 0.16], [x0 + w, y0 + 0.29], [x0 + w, y0 + h]];
    g.plate(o, 0.012, { color: '#23335f', kind: 'matte', line: 'normal' }).move(0, 0, z);
    for (let i = 0; i < 3; i++) { const r = 0.07 + i * 0.045, y = y0 + 0.44 - i * 0.095; g.plate([[-r, 0], [r, 0], [0, 0.15]], 0.01, { color: Q.pine, kind: 'paper', line: 'thin' }).move(x0 + 0.17, y, z + 0.012 + i * 0.003); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.21 + (i / 9) * 0.32, r = (0.56 - y) * 0.27; g.sphere(0.011, { seg: 6, color: ['#ffd98c', '#e67c35', '#e9a6b4'][i % 3], line: 'thin' }).move(x0 + 0.17 + Math.sin(a) * r, y0 + y, z + 0.024); }
    g.plate(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU, r = i % 2 ? 0.014 : 0.034; return [Math.sin(a) * r, Math.cos(a) * r] as V2; }), 0.01, { color: '#ffd98c', kind: 'gold', line: 'thin' }).move(x0 + 0.17, y0 + 0.605, z + 0.02);
  });
  // ── the arm, the carriage, its wheels
  g.group(() => {
    g.tube(curve([[0, 3.3, -0.42], [0, 3.75, -0.5], [0, 4.3, -0.3], [0, HANG - 0.14, 0]], 10), 0.075, { sides: 7 }); for (const s of [-1, 1]) g.beam([s * X * 0.72, 3.36, -0.42], [0, 3.92, -0.47], 0.06, 0.06);
    g.box(1.56, 0.13, 0.1, { bevel: 0.02 }).move(0, HANG - 0.2, 0.085); g.box(1.56, 0.13, 0.03, {}).move(0, HANG - 0.2, -0.085); for (const x of WHEELS) g.box(0.08, 0.3, 0.03, {}).move(x, HANG - 0.18, 0.085);
  }, { color: IRON, kind: 'metal' });
  WHEELS.forEach((x, i) => g.group(() => { g.lathe([[0, -0.035], [0.13, -0.035], [0.13, -0.022], [0.095, 0], [0.13, 0.022], [0.13, 0.035], [0, 0.035]], { sides: 14, crease: 30 }).rotX(Math.PI / 2).move(x, HANG + 0.1, 0); for (const a of [0, 2.1, 4.2]) g.box(0.03, 0.1, 0.02, { color: IRON }).move(0, 0.03, 0.04).rotZ(a).move(x, HANG + 0.1, 0); }, { ...brass, joint: [j.w0, j.w1, j.w2][i], line: 'thin' }));
  // ── snow on the roof, thick, a little too far over the edge. Not of the car's colour: it belongs to the night
  g.sheet(20, 7, (u, v) => { const e = Math.min(1, Math.min(u, 1 - u) * 16) ** 0.5, t = lerp(0.03, 1.05, v), th = 0.15 * e * Math.min(1, (0.05 + v) * 9) * (0.92 + 0.10 * Math.sin(u * 7 + v * 2) + 0.05 * Math.sin(u * 17)); return [(u - 0.5) * (L + 0.36), roofY(Math.min(1, t)) + th - (v > 0.93 ? 0.12 : 0), lerp(0.25, ZB - 0.24, v)]; }, { color: SNOW, kind: 'snow', word: C.ground, joint: j.snow, line: 'normal', double: true }).flip();

  // small enamel plates over the windows, one for each thing they sell up there
  { const [x0, x1] = CAR.adsX, w = (x1 - x0) / Math.max(1, ads); for (let i = 0; i < ads; i++) { const x = x0 + (i + 0.5) * w; g.box(w - 0.05, 0.27, 0.022, { color: ['#fffaf0', '#f0f8ff', '#fff3e2', '#f7fbea'][i % 4], kind: 'paper', bevel: 0.01, line: 'thin' }).move(x, CAR.ads - 0.135, ZB + 0.08); g.cyl(0.036, 0.036, 0.008, { sides: 12, color: ['#b5452a', '#33538a', '#8c3b2a', '#2f7d68'][i % 4], line: 'thin' }).rotX(Math.PI / 2).move(x - w * 0.5 + 0.095, CAR.ads, ZB + 0.104); } }
  doors(g, W); controls(g);
  const out = g.bake(); baked.set(ads, out); return out;
}

function doors(g: Geo, _w: number): void {
  // a door hangs on its rear edge and swings out, towards us. Rest pose: shut
  for (const s of [-1, 1]) g.group(() => {
    const x = s * X, hole: V2[] = [[0.2, 0.98], [DOORW - 0.2, 0.98], [DOORW - 0.2, 1.72], [DOORW * 0.5, 1.84], [0.2, 1.72]];
    g.plate([[0, 0], [DOORW, 0], [DOORW, DOORH - 0.02], [0, DOORH - 0.02]], 0.055, { color: RED, kind: 'metal', holes: [hole], bevel: 0.01, line: 'bold' }).rotY(-Math.PI / 2).move(x, Y0, HINGE);
    g.tube(hole.map(([z, y]) => [x + s * 0.03, Y0 + y, HINGE + z] as V3), 0.022, { closed: true, sides: 5, color: BRASS, kind: 'metal', line: 'thin' }); g.tube(hole.map(([z, y]) => [x - s * 0.03, Y0 + y, HINGE + z] as V3), 0.022, { closed: true, sides: 5, color: BRASS, kind: 'metal', line: 'thin' });
    g.box(0.07, 0.03, DOORW - 0.4, { color: BRASS, kind: 'metal', line: 'thin' }).move(x, Y0 + 1.33, HINGE + DOORW / 2);
    for (const k of [-1, 1]) { g.box(0.02, 0.2, DOORW - 0.16, { color: BRASS, kind: 'metal', bevel: 0.006 }).move(x + k * 0.035, Y0 + 0.06, HINGE + DOORW / 2); g.box(0.022, 0.42, DOORW - 0.34, { color: RED2, kind: 'metal', bevel: 0.006, line: 'thin' }).move(x + k * 0.034, Y0 + 0.4, HINGE + DOORW / 2); g.rod([x + k * 0.075, Y0 + 0.86, HINGE + DOORW - 0.1], [x + k * 0.075, Y0 + 1.16, HINGE + DOORW - 0.1], 0.018, { color: BRASS, kind: 'metal', sides: 7 }); }
  }, { joint: s < 0 ? j.doorL : j.doorR, word: C.door, line: 'normal' });
}

function controls(g: Geo): void {
  const y = B.knobs, z = KZ, brass = { color: BRASS, kind: 'metal' as const };
  // two stone plates for the door, older than the car, and the paper that somebody stuck over them
  for (const [s, joint] of [[-1, j.open], [1, j.shut]] as const) g.box(0.19, 0.27, 0.07, { color: INK.slate, kind: 'stone', bevel: 0.022, joint, line: 'use', word: C.desk }).move(X1.door + s * 0.105, y - 0.135, z - 0.02);
  g.sheet(7, 6, (u, v) => [X1.door + (u - 0.5) * 0.47, B.y1 - 0.02 - v * 0.63, z + 0.072 + 0.012 * Math.sin(u * 6.2) * Math.sin(v * 3.1) + 0.006 * Math.sin(v * 9 + u * 3)], { color: '#f3ead6', kind: 'paper', joint: j.paper, word: C.door, double: true, line: 'use' });
  // knife switch
  g.group(() => { g.box(0.3, 0.31, 0.035, { color: '#3b2e38', kind: 'wood', bevel: 0.012 }).move(X1.light, y - 0.20, z - 0.015); for (const s of [-1, 1]) { for (const dy of [-0.14, 0.03]) g.box(0.035, 0.05, 0.05, { ...brass, bevel: 0.006, line: 'thin' }).move(X1.light + s * 0.07, y + dy - 0.025, z + 0.035); } }, { joint: j.cLight, word: C.desk });
  g.group(() => { for (const s of [-1, 1]) g.box(0.018, 0.19, 0.034, { color: '#c98452', kind: 'metal' }).move(X1.light + s * 0.07, y - 0.15, z + 0.05); g.box(0.18, 0.035, 0.036, { color: INK.sumi, bevel: 0.008 }).move(X1.light, y + 0.035, z + 0.05); g.cyl(0.028, 0.036, 0.095, { sides: 10, color: Q.vermilion, kind: 'wood', bevel: 0.008 }).move(X1.light, y + 0.06, z + 0.05); }, { joint: j.knife, word: C.desk, line: 'use' });
  // a bell one hits with the flat hand, or with a paw
  g.lathe([[0, 0], [0.15, 0], [0.155, 0.018], [0.13, 0.03], [0, 0.03]], { sides: 20, color: WOOD3, kind: 'wood', joint: j.cBell, word: C.bell }).move(X1.bell, B.ledge, z + 0.13);
  g.group(() => { const o: V3 = [X1.bell, B.ledge + 0.035, z + 0.13]; g.lathe([[0.125, 0], [0.13, 0.012], [0.118, 0.06], [0.08, 0.1], [0.03, 0.118], [0, 0.12]], { sides: 20, ...brass }).at(o); g.cyl(0.024, 0.024, 0.03, { sides: 9, ...brass }).move(o[0], o[1] + 0.115, o[2]); }, { joint: j.dome, word: C.bell, line: 'use' });
  // the driver's crank on its dial, and a gauge that nobody can explain
  g.group(() => {
    const x = X1.start - 0.16; g.lathe([[0, 0], [0.15, 0], [0.155, 0.02], [0.135, 0.032], [0, 0.032]], { sides: 24, ...brass }).rotX(Math.PI / 2).move(x, y, z - 0.005); for (let i = 0; i < 7; i++) { const a = -2.1 + i * 0.7; g.box(0.012, 0.028, 0.01, { color: INK.sumi, line: 'thin' }).move(0, 0.098, 0.034).rotZ(-a).move(x, y, z - 0.005); }
    const q = X1.start + 0.24; g.lathe([[0, 0], [0.115, 0], [0.12, 0.025], [0.1, 0.034], [0, 0.028]], { sides: 20, ...brass }).rotX(Math.PI / 2).move(q, y - 0.02, z - 0.005); g.cyl(0.092, 0.092, 0.006, { sides: 20, color: PAPER, kind: 'paper', line: 'thin' }).rotX(Math.PI / 2).move(q, y - 0.02, z + 0.026); for (let i = 0; i < 6; i++) { const a = -1.3 + i * 0.52; g.box(0.007, 0.018, 0.006, { color: INK.sumi, line: 'thin' }).move(0, 0.066, 0).rotZ(-a).move(q, y - 0.02, z + 0.034); }
  }, { joint: j.cStart, word: C.desk });
  g.group(() => { const x = X1.start - 0.16; g.cyl(0.036, 0.036, 0.05, { sides: 12, ...brass }).rotX(Math.PI / 2).move(x, y, z + 0.025); g.beam([x, y, z + 0.066], [x - 0.13, y, z + 0.066], 0.036, 0.022, { ...brass }); g.cyl(0.026, 0.032, 0.085, { sides: 10, color: '#4f9d7e', kind: 'wood', bevel: 0.01 }).rotX(Math.PI / 2).move(x - 0.13, y, z + 0.075); }, { joint: j.crank, word: C.desk, line: 'use' });
  g.box(0.01, 0.075, 0.008, { color: Q.vermilion, line: 'thin', joint: j.needle, word: C.desk }).move(X1.start + 0.24, y - 0.03, z + 0.036);
  // a mushroom, orange, the biggest thing on the board
  g.lathe([[0, 0], [0.155, 0], [0.16, 0.02], [0.115, 0.03], [0.1, 0.05], [0, 0.05]], { sides: 22, ...brass, joint: j.cStop, word: C.stop }).rotX(Math.PI / 2).move(X1.stop, y, z - 0.005);
  g.lathe([[0.05, 0], [0.055, 0.05], [0.128, 0.055], [0.134, 0.078], [0.11, 0.108], [0.05, 0.126], [0, 0.128]], { sides: 22, color: '#e2622e', kind: 'metal', joint: j.mush, word: C.stop, line: 'use' }).rotX(Math.PI / 2).move(X1.stop, y, z + 0.02);
}

/** Only this file's surface: washes and wood grain stay on the car while it travels, car 2 gives all its parts one channel, the lamp goes on and off. */
const HEAD = 'uniform vec4 uGo; uniform vec4 uCab;';
const VERT = /* glsl */ `if (uGo.w > .5 && ch > 0 && ch < 60) { int c2 = int(uGo.w + .5); r2 = revX(c2); vRev = uRev[c2]; vRevX.x = r2.x; vRevX.y = fract(r2.y); }`;
const SURF = /* glsl */ `W -= uGo.xyz; nz = texture(uNoise, W.xz * .070 + W.y * vec2(.043, .064)); nf = texture(uNoise, W.xy * .29 + W.z * vec2(.18, .235));`;
const FRAG = /* glsl */ `W += uGo.xyz; if (kind == 3) { lum *= uCab.x; C = mix(vec3(.62, .64, .70), C, uCab.x); }`;

export type Side = 'L' | 'R';
const v = new Vector3();

export class Car extends Actor {
  readonly body: Puppet<J>;
  /** Own frame to world. Always up to date after update(). */
  readonly matrix = new Matrix4();
  /** Where the cells of its board are. */
  readonly x: Record<Knob, number>;
  /** Radians around the rope. */ swing = 0;
  /** 0 off .. 1 on. */ lamp = 0;
  /** Metres it has run along its rope: the wheels turn. */ run = 0;
  /** Speed for the gauge, 0..1. */ gauge = 0;
  readonly home = new Vector3();
  private readonly go = new Vector4(); private readonly cab = new Vector4();
  private readonly doors = { L: 0, R: 0 }; private readonly down: Record<Knob | 'open' | 'shut', number> = { door: 0, light: 0, bell: 0, start: 0, stop: 0, open: 0, shut: 0 };
  /** The paper over the door buttons: 0 stuck on .. 1 hanging crooked below the board. */ peeled = 0;
  /** The snow on the roof: 0 lies there .. 1 has slid off. */ slid = 0;
  /** The crank: 0 at rest .. 1 turned. */ crank = 0;
  private sway = 0; private swayV = 0; private was = 0; private needle = 0;

  constructor(readonly order: readonly Knob[], channel = 0, ads = 5) {
    super('car');
    this.x = cells(order); this.go.w = channel;
    this.body = new Puppet(RIG, model(ads), { uniforms: { uGo: { value: this.go }, uCab: { value: this.cab } }, head: HEAD, vert: VERT, surface: SURF, frag: FRAG });
    this.wear(this.body);
    const jj = this.body.j; jj.cDoor.x = this.x.door - X1.door; jj.cLight.x = this.x.light - X1.light; jj.cBell.x = this.x.bell - X1.bell; jj.cStart.x = this.x.start - X1.start; jj.cStop.x = this.x.stop - X1.stop;
    if (channel) { jj.paper.sx = jj.paper.sy = 0.001; }                      // nobody has stuck paper on the other one
  }
  /** Nobody walks: the floor plan has no say in where a car is. */
  override rescue(): void { /* hangs on a rope */ }
  /** Remembers where it is at home: washes and floods are laid out there. */
  dock(at: V3): this { this.home.set(at[0], at[1], at[2]); this.pos.copy(this.home); this.sync2(); return this; }

  door(side: Side, k: number): void { this.doors[side] = k; }
  doorAt(side: Side): number { return this.doors[side]; }
  press(what: Knob | 'open' | 'shut', k: number): void { this.down[what] = k; }

  /** A point of the car in the world. */
  to(p: V3, out: Vector3): Vector3 { return out.set(p[0], p[1], p[2]).applyMatrix4(this.matrix); }
  to3(p: V3): V3 { this.to(p, v); return [v.x, v.y, v.z]; }
  /** Where a control is, a hand in front of the board. */
  knob(k: Knob | 'open' | 'shut' | 'paper'): V3 { const c = k === 'open' || k === 'shut' || k === 'paper' ? this.x.door : this.x[k]; return [c + (k === 'open' ? -0.105 : k === 'shut' ? 0.105 : k === 'start' ? -0.12 : 0), k === 'bell' ? CAR.board.ledge + 0.12 : k === 'paper' ? 1.66 : CAR.board.knobs, KZ + 0.14]; }

  protected override animate(dt: number): void {
    const q = this.body.j, d = this.down, t = this.t;
    // straps and lamp hang behind every movement
    const acc = dt > 0 ? (this.swing - this.was) / Math.max(dt, 1e-3) : 0; this.was = this.swing;
    this.swayV += (-this.sway * 34 - this.swayV * 2.2 - acc * 9 - this.gauge * Math.sin(t * 2.1) * 0.25) * Math.min(dt, 0.04); this.sway += this.swayV * Math.min(dt, 0.04);
    q.root.rz = this.swing; const s = this.sway; q.s0.rz = s * 1.1 + Math.sin(t * 1.3) * 0.015; q.s1.rz = s + Math.sin(t * 1.17 + 1) * 0.015; q.s2.rz = s * 0.92 + Math.sin(t * 1.41 + 2) * 0.015; q.lamp.rz = s * 0.8 + Math.sin(t * 1.05) * 0.012;
    q.doorL.ry = -1.72 * this.doors.L; q.doorR.ry = 1.72 * this.doors.R;
    q.open.z = -0.035 * d.open; q.shut.z = -0.035 * d.shut; q.knife.rx = 1.95 * d.light; q.dome.y = -0.022 * d.bell; q.crank.rz = -2.5 * this.crank; q.mush.z = -0.055 * d.stop;
    const p = this.peeled; q.paper.y = -0.62 * p; q.paper.x = 0.05 * p; q.paper.rz = -0.2 * p; q.paper.rx = 1.1 * Math.sin(p * Math.PI) - 0.5 * d.door * (1 - p); q.paper.z = 0.10 * Math.sin(p * Math.PI) - 0.03 * d.door - 0.13 * p * p;
    const r = -this.run / 0.13; q.w0.rz = q.w1.rz = q.w2.rz = r;
    this.needle += (this.gauge * 2.1 - 1.1 + Math.sin(t * 17) * 0.05 * this.gauge - this.needle) * (1 - Math.exp(-dt * 5)); q.needle.rz = -this.needle;
    const f = this.slid; q.snow.y = -7 * f * f; q.snow.z = 0.5 * Math.min(1, f * 3); q.snow.rx = 0.5 * f; q.snow.sx = q.snow.sy = q.snow.sz = f >= 1 ? 0.001 : 1;
    this.cab.x = this.lamp; this.go.x = this.pos.x - this.home.x; this.go.y = this.pos.y - this.home.y; this.go.z = this.pos.z - this.home.z;
    this.sync2();
  }
  /** Its matrix for where it is now, before the frame draws it: passengers and letters ask for it earlier than that. */
  settle2(): void { this.sync2(); }
  /** Turned by `swing` around the point where it hangs. Written out: this runs twice a frame for two cars. */
  private sync2(): void { const e = this.matrix.elements, c = Math.cos(this.swing), s = Math.sin(this.swing), p = this.pos; e[0] = c; e[1] = s; e[4] = -s; e[5] = c; e[10] = e[15] = 1; e[12] = p.x + s * HANG; e[13] = p.y + HANG - c * HANG; e[14] = p.z; }
  /** Nobody walks here: only what hangs and turns. */
  override update(dt: number): void { if (!this.visible) return; this.t += dt; this.animate(dt); this.body.place(this.pos, 0, 1); }
}
