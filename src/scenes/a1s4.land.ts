/**
 * I-4, the valley: floor, the big field with its banks (the strokes of 田), terraces like a blank staircase all round, and on the right the wall that
 * somebody has to hold. The straw rope in front is 力.
 */
import type { Mesh } from 'three';
import type { NavPiece } from '../core/nav';
import type { SceneCtx } from '../core/scene';
import { PALETTE, PIGMENT } from '../core/look-palette';
import { bigRope } from '../kit/arch';
import { CH_ALWAYS, clamp, curve, fbm2, hash3, inPoly, lerp, mix, noise2, rng, smoothstep, type Geo, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { PAL, Stage, distTo, wallFace, type Land } from '../kit/stage';
import { POND, SHOTS, STEPS, WAYOUT, Y, rim, stroke } from './a1s4.plan';

const P = PALETTE.terraces, EARTH = '#8d6238', MUD = '#7a5338', GRASS = '#86ad6a', BANKTOP = '#dcb264';
export interface Words { field: number; strength: number; man: number; woman: number; child: number; fond: number }

/** The three old banks, seen from above: strokes 1, 2 and 5. */
export const BANKS: readonly (readonly V2[])[] = [stroke(1, 24), stroke(2, 44), stroke(5, 26)];
/** Strokes 3 and 4, which are missing. */
export const NEW: readonly (readonly V2[])[] = [stroke(3, 40), stroke(4, 56)];
/** The rope: strokes 6 and 7. */
export const ROPE: readonly (readonly V2[])[] = [stroke(6, 44), stroke(7, 34)];
const BANK_W = 0.52, ROPE_R = 0.36;
const thin = (l: readonly V2[], k: number): V2[] => l.filter((_, i) => i % k === 0 || i === l.length - 1), T = { banks: BANKS.map((l) => thin(l, 4)), rope: ROPE.map((l) => thin(l, 4)) };
const far = (ls: readonly (readonly V2[])[], x: number, z: number): number => { let d = 1e9; for (const l of ls) d = Math.min(d, distTo(l, x, z, false)); return d; };
/** Inside of the big field: a line down the middle of the banks. */
export const FIELD: readonly V2[] = [...stroke(1, 10), ...stroke(5, 10), ...stroke(2, 24).reverse()].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 0.25);

const plain = (x: number, z: number): number => fbm2(x * 0.17, z * 0.17, 2, 7) * 0.16 * smoothstep(7.5, 12, Math.max(Math.abs(x), z - 1));
/** Height of what one walks on down here: grass, mud, over the banks and over the rope. Asked for in every frame, so it is worked out once per hand's breadth. */
const GX = -17, GZ = -12, GS = 0.25, GW = 140, GH = 100, seen = new Float32Array(GW * GH).fill(NaN);
function cell(i: number, j: number): number { const k = j * GW + i, h = seen[k]; return h === h ? h : (seen[k] = floorOf(GX + i * GS, GZ + j * GS)); }
export function floorAt(x: number, z: number): number {
  const u = (x - GX) / GS, v = (z - GZ) / GS; if (!(u >= 0 && v >= 0 && u < GW - 1 && v < GH - 1)) return floorOf(x, z); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  return (cell(i, j) * (1 - a) + cell(i + 1, j) * a) * (1 - b) + (cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a) * b;
}
function floorOf(x: number, z: number): number {
  const b = far(T.banks, x, z), up = Y.bank * smoothstep(BANK_W + 0.1, BANK_W * 0.42, b);
  if (inPoly(FIELD, x, z)) return Math.max(Y.mud, up);
  const r = far(T.rope, x, z); return Math.max(plain(x, z), up, r < 0.75 ? ROPE_R * 1.55 * smoothstep(0.72, 0.12, r) : 0);
}

/** A bank of earth along a line: broad foot, trodden top, grass hanging over the sides. */
export function bank(g: Geo, line: readonly V2[], w: number, top: number, foot: number, o: { color: string; grass: string; word: number; round?: number; id?: number; seed?: number; uv?: boolean }): void {
  const prof: readonly (readonly [number, number])[] = [[-1, 0], [-0.80, 0.55], [-0.50, 0.94], [-0.12, 1], [0.30, 0.97], [0.55, 0.88], [0.82, 0.50], [1, 0]], n = line.length, m = prof.length, seed = o.seed ?? 3, end = o.round ?? 0.5;
  let L = 0; const run = line.map((p, i) => (i ? (L += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])) : 0));
  g.sheet(n - 1, m - 1, (u, v) => {
    const i = Math.round(u * (n - 1)), k = Math.round((1 - v) * (m - 1)), p = line[i], a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, s = run[i];
    const e = Math.min(1, Math.sqrt(clamp(Math.min(s, L - s) / end, 0, 1)) * 0.9 + 0.1), wide = w * e * (1 + 0.13 * noise2(s * 0.9 + seed, k * 1.7)), q = prof[k][0] * wide, h = prof[k][1] * (0.35 + 0.65 * e) * (1 + 0.09 * noise2(s * 0.7, seed + 9));
    return [p[0] - (dz / l) * q, foot + (top - foot) * h, p[1] + (dx / l) * q];
  }, { kind: 'ground', color: o.color, word: o.word, line: 'normal', ...(o.id ? { id: o.id } : {}) }).shade(0.55, 1).tint((x, y, z) => mix(o.color, o.grass, smoothstep(0.35, 0.9, (y - foot) / (top - foot)) * (0.35 + 0.65 * smoothstep(-0.2, 0.35, noise2(x * 0.9, z * 0.9, seed)))));
}

export interface Valley {
  st: Stage; low: Land; ledge: Land;
  /** The mud between the banks, hidden once the water has come. */
  mud: Mesh;
  /** Ways that open later. */
  way: { ledge: NavPiece; exit: NavPiece };
  /** Height of the ground down here. */
  height: (x: number, z: number) => number;
  /** The terraces: front and back edge of each paddy, for the rice (a1s4.green.ts). */
  paddies: { y: number; front: V2[]; back: V2[] }[];
}

/** Fronts of the terraces all round: one mesh, flowing like contour lines. */
function staircase(g: Geo, w: Words): { y: number; front: V2[]; back: V2[] }[] {
  const N = 72, lines = STEPS.map((s) => curve(s.line.map(([x, z]): V3 => [x, 0, z]), N).map((p, i): V2 => [p[0] + 0.32 * noise2(i * 0.23, s.y * 3), p[2] + 0.42 * noise2(i * 0.19 + 7, s.y * 5)])), out: { y: number; front: V2[]; back: V2[] }[] = [];
  STEPS.forEach((s, k) => {
    const f = lines[k], b = lines[k + 1] ?? f.map(([x, z], i): V2 => [x + (i / N - 0.6) * 3, z - 9]), y0 = k ? STEPS[k - 1].y : 0, H = s.y - y0, id = g.newId(), side = g.newId(), nor = (i: number): V2 => { const a = f[Math.max(0, i - 1)], c = f[Math.min(N, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
    // the bank: earth below, grass that hangs over the edge above
    const rows = [0, 0.45, 0.82, 0.96, 1.06], outs = [0.34, 0.24, 0.12, 0.10, -0.02];
    g.sheet(N, 4, (u, v) => { const i = Math.round(u * N), r = Math.round(v * 4), n = nor(i), q = outs[r] + 0.05 * noise2(i * 0.7, r + k * 3), lip = r === 4 ? 0.05 * noise2(i * 0.5, k + 3) : 0; return [f[i][0] + n[0] * q, y0 - 0.12 + (H + 0.12) * rows[r] + lip, f[i][1] + n[1] * q]; }, { kind: 'ground', color: GRASS, line: 'thin', word: w.field, id: side }).shade(0.62, 1)
      .tint((x, y, z) => mix(mix('#b98a5c', '#9b7450', 0.5 * hash3(Math.round(x), Math.round(z), k)), GRASS, smoothstep(0.06, 0.55, (y - y0) / H + 0.22 * noise2(x * 0.8, z * 0.8, k))));
    // the paddy behind it, flat as water
    g.sheet(N, 3, (u, v) => { const i = Math.round(u * N), t = v * 1.02; return [lerp(f[i][0], b[i][0], t), s.y + (v < 0.01 ? 0.05 : 0), lerp(f[i][1], b[i][1], t)]; }, { kind: 'ground', color: P.ground, line: 'thin', word: w.field, id }).tint((x, _y, z) => mix('#e3b85a', '#cfa04a', smoothstep(-0.3, 0.4, noise2(x * 0.3, z * 0.3, k + 5))));
    out.push({ y: s.y, front: f, back: b });
  });
  return out;
}

const v3 = ([x, z]: V2): V3 => [x, Y.ledge + 0.04, z];

export async function buildLand<T>(ctx: SceneCtx, w: Words, things: (st: Stage) => Promise<T>): Promise<Valley & { things: T }> {
  // walls with pale joints: they are only the background of somebody
  const pal = { ...PAL.terraces, ground: { ...PAL.terraces.ground, rock2: '#d3c7ae' } }, st = new Stage(ctx, { shot: SHOTS.main, pal, seed: 4 }), g = st.geo('ground');
  // ── the floor of the valley: grass, trodden paths, a hole for the field
  const path = (x: number, z: number): number => { let d = 9; for (const [ax, az, bx, bz] of PATHS) { const ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1); d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return smoothstep(1.15, 0.35, d + 0.35 * noise2(x * 0.7, z * 0.7, 3)); };
  g.terrain(64, 30, 60, 30, (x, z) => (inPoly(FIELD, x, z + 1.0) && far(T.banks, x, z + 1.0) > 0.5 ? -0.3 : plain(x, z + 1.0)), { kind: 'ground', line: 'thin', color: P.ground2, skirt: -1.5, tint: (x, z) => { const m = smoothstep(-0.25, 0.35, fbm2(x * 0.14, z * 0.14, 3, 12)); return mix(mix('#a9c48a', '#d9c98c', m), PIGMENT.sand, 0.75 * path(x, z + 1.0)); } }).move(0, 0, 1.0);
  // one more terrace below, for windows that are taller than wide
  g.terrain(90, 34, 18, 6, (x, z) => -1.35 + 0.25 * noise2(x * 0.12, z * 0.12, 6), { kind: 'ground', line: 'thin', color: '#c9b56c', tint: (x, z) => mix('#b9bd78', '#d8c078', smoothstep(-0.3, 0.4, noise2(x * 0.1, z * 0.1, 9))) }).move(0, 0, 32.6);
  await ctx.breathe();
  for (const [i, l] of BANKS.entries()) bank(g, l, BANK_W, Y.bank, -0.05, { color: EARTH, grass: BANKTOP, word: w.field, seed: 3 + i, id: 60 });
  const mg = ctx.geo(9), r = rng(5);
  // ── mud: wet, clods and puddles
  { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of FIELD) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    mg.sheet(26, 16, (u, v) => { const x = lerp(x0, x1, u), z = lerp(z1, z0, v); return [x, Y.mud + 0.05 * noise2(x * 1.3, z * 1.3, 2) + 0.03 * noise2(x * 3.1, z * 2.7, 4) - (inPoly(FIELD, x, z) ? 0 : 0.35), z]; }, { kind: 'ground', color: MUD, line: 'thin', word: w.field }).tint((x, _y, z) => mix(MUD, '#94683f', 0.6 * smoothstep(-0.1, 0.5, noise2(x * 0.8, z * 0.8, 8)))).shade(0.8, 1);
    for (let i = 0; i < 46; i++) { const x = r.range(x0, x1), z = r.range(z0, z1); if (!inPoly(FIELD, x, z) || far(T.banks, x, z) < 0.8) continue; const q = r.range(0.05, 0.13); mg.ico(1, 1, { kind: 'ground', color: mix(MUD, '#5f432e', r() * 0.5), line: 'thin', word: w.field }).scale(q * 1.6, q * 0.8, q).noise(0.05, 5, i).rotY(r() * 3).move(x, Y.mud + 0.02, z); } }
  const mud = ctx.prop(mg);
  await ctx.breathe();
  const paddies = staircase(g, w);
  await ctx.breathe();
  bank(g, curve(WAYOUT.map(([x, z]): V3 => [x, 0, z]), 26).map((p): V2 => [p[0], p[2]]), 1.55, Y.ledge + 0.05, 2.0, { color: '#7f9f5c', grass: '#dcc88e', word: w.field, seed: 7, round: 0.1 });
  // ── the right side: the terrace with the tub, and the round ledge under the dam
  const low = st.land([[7.9, -10.9], [7.75, -8.8], [8.0, -6.9], [9.2, -5.6], [11.4, -4.9], [14.6, -4.6], [18.6, -4.9], [25, -6.2], [34, -7.5], [34, -16], [20, -16], [9, -14]], { y: Y.low, side: 'wall', drop: 2.6, relief: 0.04, walk: false, word: w.strength, color: '#cfc98a', color2: '#a9c48a', sideColor: '#c3b79e', cell: 1.4, calm: true });
  await ctx.breathe();
  const L = POND.r + 1.02, arc = (a0: number, a1: number, n: number, R: number): V2[] => Array.from({ length: n + 1 }, (_, i) => rim(lerp(a0, a1, i / n), R));
  const ledge = st.land([...arc(232, 72, 12, L), [18.4, -8.3], [21.5, -9.4], [28, -11], [36, -13], [36, -24], [16, -26], [9.6, -22]], { y: Y.ledge, side: 'wall', drop: 2.4, relief: 0, walk: false, word: w.strength, color: '#d9d2a4', color2: '#b9c993', sideColor: '#c9bfa8', cell: 1.4, calm: true });
  await ctx.breathe();
  dam(st.geo('built'), w);
  await ctx.breathe();
  st.steps([[10.5, -0.9], [10.9, -5.5]], 0, low, { width: 1.9, word: w.strength }); st.steps([[13.0, -5.2], [13.35, -8.75]], low, ledge, { width: 1.8, word: w.strength });
  await ctx.breathe();
  // ── the rope: 力
  const b = st.geo('built');
  for (const l of ROPE) bigRope(b, thin(l, 3).map(([x, z]): V3 => [x, plain(x, z) - 0.03, z]), { r: ROPE_R, word: w.strength });
  await ctx.breathe();
  horizon(ctx, w);
  const got = await things(st);
  await st.finish();
  await ctx.breathe();
  // ── feet
  const nav = ctx.nav; nav.area([[-15.0, 9.6], [15.6, 9.6], [16.2, 1.0], [15.6, -3.6], [9.6, -4.4], [7.5, -6.2], [7.0, -9.8], [-4.6, -9.6], [-9.6, -7.9], [-13.2, -4.6], [-15.4, 1.4]], floorAt);
  nav.area([[8.5, -8.6], [8.6, -7.2], [9.7, -6.2], [11.8, -5.5], [14.8, -5.2], [18.4, -5.5], [19.2, -7.6], [17.2, -8.2], [15.6, -7.6], [13.0, -7.9], [10.6, -8.9]], Y.low);
  // Nobody walks under the stairs. (The floor went on below them: the way down left the last steps sideways, she could not, slid up along the edge and began again.)
  nav.block([[9.75, -2.0], [11.45, -2.0], [11.75, -5.4], [10.05, -5.4]], { y: [-0.5, 0.3] }); nav.block([[12.3, -6.25], [13.95, -6.25], [14.15, -8.7], [12.6, -8.7]], { y: [2.2, 2.8] });
  nav.block([[10.95, 3.0], [16.6, 3.0], [16.6, -4.6], [12.2, -4.6], [11.75, -0.5], [10.95, 0.5]], { y: [-0.5, 0.3] }); // behind the bath house nobody would see her
  nav.area([...arc(142, 66, 14, POND.r + 0.80), [18.0, -8.9], [18.6, -10.6], ...arc(50, 142, 16, POND.r + 0.22)], Y.ledge);
  const past = nav.area([...arc(196, 138, 12, POND.r + 0.80), ...arc(138, 196, 12, POND.r + 0.22)], Y.ledge, { on: false }), exit = nav.path([v3(rim(186, POND.r + 0.55)), v3(rim(199, POND.r + 0.62)), ...WAYOUT.slice(1, 5).map(v3)], 1.25, { on: false });
  return { st, low, ledge, mud, way: { ledge: past, exit }, height: (x, z) => floorAt(x, z), paddies, things: got };
}

/** Trodden lines in the grass. */
const PATHS: readonly (readonly [number, number, number, number])[] = [[-15, 7.6, -11.4, 3.9], [-11.4, 3.9, -7.2, -1.4], [-7.2, 0.6, 8.0, 0.4], [8.0, 0.4, 10.4, -0.5], [8.0, 0.4, 12.6, 6.4], [-11.4, 3.9, -11.7, -3.2]];

/** A round wall of fitted stone, two metres high, full to the brim. */
function dam(g: Geo, w: Words): void {
  const a0 = 236, a1 = 18, n = 46, H = Y.dam - Y.ledge, pts = Array.from({ length: n + 1 }, (_, i) => rim(lerp(a0, a1, i / n), POND.r)), nor = pts.map(([x, z]): V2 => { const dx = x - POND.at[0], dz = z - POND.at[1], l = Math.hypot(dx, dz); return [dx / l, dz / l]; });
  wallFace(g, { p: pts, n: nor, h: pts.map(() => Y.dam), closed: false, bottom: Y.ledge, drop: H + 0.1, seed: 11, word: w.strength, P: { stone: '#d2c8b2', stone2: '#b9ad95', moss: '#8fae72', rock2: '#d3c7ae', rock: '#a59f90' } as never, turf: '#a9c48a', calm: true });
  // its rim, and the water behind it
  g.sheet(60, 2, (u, v) => { const p = rim(u * 360, POND.r + 0.06 - v * 0.62); return [p[0], Y.dam + (v > 0.9 ? -0.05 : 0.0), p[1]]; }, { closedU: true, kind: 'stone', color: '#d8cfba', word: w.strength, line: 'thin' });
  g.sheet(60, 1, (u, v) => { const p = rim(u * 360, POND.r - 0.56 - v * 0.03); return [p[0], Y.dam - 0.05 - v * 0.6, p[1]]; }, { closedU: true, kind: 'stone', color: '#8e8371', word: w.strength, line: 'thin' });
  g.extrude(Array.from({ length: 40 }, (_, i) => { const p = rim((i / 40) * 360, POND.r - 0.5); return [p[0], p[1]] as V2; }), 0.05, { kind: 'water', sway: 1, color: P.water, word: w.field, noBase: true, line: 'thin' }).move(0, Y.pond, 0).tint((_x, _y, z) => mix('#a4d0dc', '#ffdcb8', clamp((POND.at[1] + 3.6 - z) / 7.2, 0, 1)));
}

/** What stands behind the valley: a mountain with a little snow, hills in the haze. */
function horizon(ctx: SceneCtx, w: Words): void {
  const n = new Nature(ctx, { word: 0, seed: 8, season: 'autumn' }), F = SHOTS.main.yaw * (Math.PI / 180);
  n.yama([-9, -9, -96], { w: 62, h: 26, snow: 0.42, yaw: F, seed: 3 });
  n.ridge([20, -7.5, -74], { w: 80, h: 13, yaw: F, seed: 5, trees: 14 });
  n.ridge([-34, -6.5, -58], { w: 60, h: 12, yaw: F, seed: 9, trees: 12, color: '#7aa39a' });
  n.done({ shadow: false });
  void w; void CH_ALWAYS;
}
