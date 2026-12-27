/**
 * The weather house: a rock over the river, a crooked house with one huge chimney, open towards us like a doll's house. Everything here stands still.
 * What moves is in a2e.things.ts. Wood, paper, soot; the sky does the rest.
 */
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, circle, Geo, mix, noise2, rng, smoothstep, TAU, type Brush, type Col, type Part, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { Stage as Ground } from '../kit/stage';
import { AT, CEIL, ground, HOUSE, LEAN, LINE_AT, POLES, SHOTS, UNDER, UP } from './a2e.plan';

export interface Words { yard: number; cloud: number; snow: number; cat: number; light: number }
/** It leans, but its floors are level: every metre of height moves things a little to the left. */
export const leaning = (p: Part): Part => p.warp((q) => { q[0] += LEAN * Math.max(0, q[1]); });

const WOOD = '#8a5f45', DARK = '#543a33', BEAM = '#6d4a3a', PALE = '#b48a62', ROOF = '#465a78', CLAY = '#a4705a', SOOT = '#4a3f45';

/** Boards beside each other, each a little different. u along x, from the foot up. */
function boards(g: Geo, x0: number, x1: number, y0: number, y1: number, z: number, o: Brush, seed: number, wide = 0.42): void {
  const r = rng(seed), n = Math.max(1, Math.round((x1 - x0) / wide)); for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, d = r.range(0, 0.035); g.box(b - a - 0.018, y1 - y0 + r.range(-0.03, 0.03), 0.06, { ...o, color: mix(o.color ?? WOOD, r.chance(0.5) ? '#2c2430' : '#d0a27c', r.range(0, 0.18)), line: 'thin' }).move((a + b) / 2, y0, z + d); }
}

export async function buildRock(ctx: SceneCtx, W: Words): Promise<void> {
  const st = new Ground(ctx, { shot: SHOTS.main, pal: 'ferry', seed: 5 }), way: readonly V2[] = [[-12.5, 4.0], [-7.4, 3.9], [-3.4, 3.4], [0.6, 3.1], [6.6, 3.0], [9.6, 2.0], [11.8, -0.4]];
  const near = (x: number, z: number): number => { let d = 9; for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)); } return d; };
  st.land([[-15, 6.6], [-8, 7.0], [0, 6.7], [8, 7.0], [16, 6.6], [16, -2.0], [7.2, -4.4], [-1, -4.6], [-5.4, -2.6], [-9.2, -1.3], [-15, -1.0]], {
    y: 0, drop: 6, side: 'rock', relief: 0, bump: ground, walk: false, word: W.yard, color: '#6f8f86', color2: '#5b7d7c', sideColor: '#5d6a80',
    tint: (x, z) => { const n = noise2(x * 0.32, z * 0.42, 5), d = near(x, z) + noise2(x * 0.9, z * 0.9, 3) * 0.55; if (d < 0.8) return n > 0 ? '#a7a99b' : '#979d95'; return mix('#557a78', '#7fa08a', smoothstep(-0.4, 0.5, n)); },
  });
  st.done(); await ctx.breathe();
  // the slope behind the house: a low dark back, on which the road begins
  const g = ctx.geo(421); g.terrain(46, 64, 34, 44, (x, z) => { const X = x + 24, Z = z - 33; return ground(X, Z) - 0.10 - 5 * smoothstep(7.4, 4.6, X) - 7 * smoothstep(-3, -40, Z) * smoothstep(17 - Z * 0.28, 8 - Z * 0.10, X) - 5.5 * smoothstep(15 - Z * 0.20, 27 - Z * 0.42, X); }, { kind: 'ground', color: '#4d6a7c', word: W.yard, line: 'thin', tint: (x, z) => { const X = x + 24, Z = z - 33, n = noise2(X * 0.2, Z * 0.2, 8); return mix('#2c3e58', '#46617a', smoothstep(-0.4, 0.5, n) * 0.8 + 0.2 * smoothstep(-30, 0, Z)); } }).move(24, 0, -33);
  ctx.add(g, { shadow: false }); await ctx.breathe();
  const n = new Nature(ctx, { word: W.yard, season: 'summer', ground, seed: 6 });
  n.pine([13.0, 1.2], { h: 5.0, lean: 0.36, seed: 5 }); await ctx.breathe();
  for (const [x, z, r, s] of [[-9.6, 0.2, 0.55, 3], [-8.7, -0.4, 0.34, 4], [8.9, -1.0, 0.5, 11], [11.6, 3.6, 0.6, 7], [-11.9, 5.7, 0.7, 6], [6.4, -0.5, 0.42, 9]] as const) { n.rock([x, z], { r, seed: s, moss: 0.4 }); await ctx.breathe(); }
  n.meadow([[-11, 5.0], [11, 5.0], [11, 6.4], [-11, 6.4]], 46, { seed: 3, h: 0.34 }); n.meadow([[-11.5, -0.4], [-6.4, -0.4], [-6.4, 1.6], [-11.5, 1.6]], 26, { seed: 9, h: 0.36 }); n.done(); await ctx.breathe();
}

export async function buildHouse(ctx: SceneCtx, W: Words): Promise<void> {
  const g = ctx.geo(422), H = HOUSE, w: Brush = { kind: 'wood', word: W.yard, color: WOOD }, dark: Brush = { ...w, color: DARK }, beam: Brush = { ...w, color: BEAM };
  // ── below: posts, a dark cellar full of old weather, the veranda
  leaning(g.group(() => {
    boards(g, H.l + 0.1, H.r - 0.1, 0, UP - 0.25, -0.35, { ...dark, color: '#43333a' }, 3, 0.55);
    for (const x of [H.l + 0.1, 0.62, 3.1, H.r - 0.1]) { g.box(0.26, UP - 0.2, 0.26, { ...beam, bevel: 0.03 }).move(x, 0, 1.15); g.lathe([[0, -0.05], [0.30, -0.05], [0.26, 0.10], [0, 0.10]], { sides: 9, kind: 'stone', word: W.yard, color: '#8f98a4' }).move(x, 0, 1.15); }
    g.beam([1.0, 0.25, 1.12], [2.9, 2.7, 1.12], 0.10, 0.10, beam); g.beam([3.5, 2.7, 1.12], [5.2, 0.35, 1.12], 0.10, 0.10, beam);
    // jars, a broken umbrella, a wheel: whatever weather leaves behind
    for (const [x, r, h, c] of [[1.35, 0.34, 0.86, '#6d5a78'], [1.98, 0.25, 0.60, '#7c5a4c'], [4.35, 0.38, 0.98, '#5a6a80']] as const) g.lathe([[0, 0], [r * 0.7, 0], [r, h * 0.35], [r * 0.95, h * 0.62], [r * 0.6, h * 0.86], [r * 0.72, h], [r * 0.6, h], [0, h * 0.86]], { sides: 14, kind: 'matte', word: W.yard, color: c }).move(x, 0, 0.35);
    g.tube(circle(0.52, 20).map(([a, b]): V3 => [3.05 + a, 0.55 + b, 0.05]), 0.045, { ...beam, closed: true, sides: 6 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.3; g.rod([3.05 + Math.cos(a) * 0.5, 0.55 + Math.sin(a) * 0.5, 0.05], [3.05 - Math.cos(a) * 0.5, 0.55 - Math.sin(a) * 0.5, 0.05], 0.022, beam); }
    for (const x of UNDER) { g.rod([x, 2.62, 1.3], [x, 3.0, 1.3], 0.010, { sides: 4, ...dark, line: 'thin' }); g.lathe([[0.07, 0.20], [0.15, 0.15], [0.19, 0], [0.15, -0.15], [0.07, -0.20]], { sides: 14, kind: 'emissive', word: W.light, color: '#ffd894', line: 'normal' }).move(x, 2.42, 1.3); for (const y of [-0.22, 0.19]) g.cyl(0.08, 0.08, 0.035, { sides: 10, ...dark }).move(x, 2.42 + y, 1.3); }
    // floor
    g.box(H.r - H.l + 0.5, 0.2, H.front - H.back, { ...w, color: '#7a543f', bevel: 0.02 }).move((H.l + H.r) / 2, UP - 0.2, (H.front + H.back) / 2);
    for (let i = 0; i < 15; i++) g.box(0.012, 0.21, 0.02, { ...dark, line: 'thin' }).move(H.l - 0.1 + i * 0.54, UP - 0.205, H.front + 0.005);
    g.beam([H.l - 0.3, UP - 0.30, H.front - 0.16], [H.r + 0.3, UP - 0.30, H.front - 0.16], 0.2, 0.2, beam);
    // where the stairs were: two torn ends
    for (const e of [-0.42, 0.42]) { g.beam([0.35 + e, UP - 0.12, H.front], [0.32 + e, UP - 0.72 - 0.2 * (e + 0.5), H.front + 0.42], 0.09, 0.09, beam); g.beam([0.36 + e, 0, 2.02], [0.35 + e, 0.42 + 0.2 * e, 1.82], 0.09, 0.09, beam); } g.box(0.84, 0.05, 0.22, { ...w, color: PALE }).rotZ(0.12).move(0.35, UP - 0.52, H.front + 0.24); g.box(0.9, 0.05, 0.24, { ...w, color: PALE }).rotZ(-0.35).move(1.0, 0.05, 2.35);
  })); await ctx.breathe();
  // ── the shell of the room
  leaning(g.group(() => {
    const wall: Brush = { kind: 'wood', word: W.snow, color: '#a47a58' }, z = H.back, win = { l: 1.18, r: 2.76, b: 4.0, t: 5.38 };
    boards(g, H.l, win.l, UP, CEIL, z, wall, 11); boards(g, win.r, H.r, UP, CEIL, z, wall, 12); boards(g, win.l, win.r, UP, win.b, z, wall, 13); boards(g, win.l, win.r, win.t, CEIL, z, wall, 14);
    for (const y of [win.b - 0.05, win.t - 0.02]) g.box(win.r - win.l + 0.34, 0.09, 0.20, { ...wall, color: BEAM, bevel: 0.015 }).move((win.l + win.r) / 2, y, z + 0.08); for (const x of [win.l - 0.05, win.r + 0.05]) g.box(0.10, win.t - win.b, 0.16, { ...wall, color: BEAM, bevel: 0.015 }).move(x, win.b, z + 0.08);
    // side walls: thin, one sees them from their edge
    for (const [x, c] of [[H.l, '#8f6a50'], [H.r, '#96704f']] as const) { g.box(0.12, CEIL - UP, H.front - z - 0.5, { ...wall, color: c, bevel: 0.02 }).move(x, UP, (H.front + z) / 2 - 0.25); g.box(0.24, CEIL - UP + 0.1, 0.24, { ...beam, word: W.yard, bevel: 0.03 }).move(x, UP, H.front - 0.46); }
    // mats on the floor, with their dark hems
    for (let i = 0; i < 4; i++) { g.box(1.74, 0.035, 2.05, { kind: 'straw', word: W.snow, color: i % 2 ? '#c2b27c' : '#b3a86f', line: 'thin' }).move(H.l + 1.02 + i * 1.80, UP, -1.0); g.box(1.74, 0.04, 0.09, { kind: 'cloth', word: W.snow, color: '#3f4a63', line: 'thin' }).move(H.l + 1.02 + i * 1.80, UP, 0.06); }
    g.box(H.r - H.l, 0.12, 0.16, { ...wall, color: BEAM }).move((H.l + H.r) / 2, CEIL - 0.10, z + 0.14);
  })); await ctx.breathe();
  // ── the roof: shingles in rows, the whole thing pulled down over the ears of the house
  leaning(g.group(() => {
    const l = H.l - 0.72, r = H.r + 0.78, front = H.front + 0.30, ridgeZ = -1.35, y0 = CEIL - 0.04, y1 = 8.15, rows = 8, R = rng(21), at = (u: number, v: number): V3 => { const s = v * v * 0.35 + v * 0.65; return [l + (r - l) * u + (0.5 - u) * v * 0.55, y0 + (y1 - y0) * s + 0.10 * Math.sin(u * 5.2 + 0.6) * (0.3 + v) + 0.16 * (Math.abs(u - 0.5) * 2) ** 3, front + (ridgeZ - front) * v]; };
    g.sheet(16, 6, (u, v) => { const p = at(u, v); return [p[0], p[1] - 0.05, p[2]]; }, { kind: 'roof', word: W.yard, color: '#33425e', double: true, line: 'normal' });
    for (let k = 0; k < rows; k++) { const v0 = k / rows, v1 = Math.min(1, (k + 1.28) / rows), n = 17 + (k % 2); for (let i = 0; i < n; i++) { const a = (i + (k % 2) * -0.5) / 17, u0 = Math.max(0, a), u1 = Math.min(1, a + 1 / 17 - 0.004); if (u1 - u0 < 0.012) continue; const lift = R.range(0.03, 0.09), p0 = at(u0, v0), p1 = at(u1, v0), p2 = at(u1, v1), p3 = at(u0, v1), sag = R.range(-0.03, 0.03);
      g.quad([p0[0], p0[1] + lift + sag, p0[2] + 0.05], [p1[0], p1[1] + lift - sag, p1[2] + 0.05], [p2[0], p2[1] + 0.02, p2[2]], [p3[0], p3[1] + 0.02, p3[2]], { kind: 'roof', word: W.yard, color: mix(ROOF, R.chance(0.45) ? '#2f3c58' : '#7e93ad', R.range(0, 0.4)), line: 'thin', double: true }); } }
    // back slope, ridge, gable boards
    g.sheet(8, 2, (u, v) => { const p = at(u, 1); return [p[0], p[1] - v * 2.2, p[2] - v * 2.1]; }, { kind: 'roof', word: W.yard, color: '#2e3a56', double: true });
    g.tube(Array.from({ length: 12 }, (_, i): V3 => { const p = at(i / 11, 1); return [p[0], p[1] + 0.07, p[2]]; }), 0.13, { kind: 'wood', word: W.yard, color: BEAM, sides: 7 }); for (let i = 0; i < 6; i++) { const p = at(0.08 + i * 0.168, 1); g.beam([p[0] - 0.26, p[1] - 0.05, p[2] + 0.35], [p[0] + 0.10, p[1] + 0.42, p[2] - 0.18], 0.07, 0.07, beam); g.beam([p[0] + 0.26, p[1] - 0.05, p[2] + 0.35], [p[0] - 0.10, p[1] + 0.42, p[2] - 0.18], 0.07, 0.07, beam); }
    for (const u of [0, 1]) g.tube(Array.from({ length: 7 }, (_, i): V3 => { const p = at(u, i / 6); return [p[0], p[1] - 0.02, p[2]]; }), 0.085, { ...beam, sides: 6 });
    // the gutter: half a bamboo that leaks in eight places
    g.tube(Array.from({ length: 10 }, (_, i): V3 => { const p = at(i / 9, 0); return [p[0], p[1] - 0.10, p[2] + 0.07]; }), 0.075, { kind: 'matte', word: W.yard, color: '#7f9a72', sides: 7 });
    // the frame of the sign
    const y = AT.signY - 0.80; g.beam([AT.sign[0] - 0.95, y, 0.86], [AT.sign[2] + 0.95, y + 0.06, 0.86], 0.12, 0.12, beam); g.beam([AT.sign[0] - 0.95, y + 1.62, 0.82], [AT.sign[2] + 0.95, y + 1.68, 0.82], 0.10, 0.10, beam); for (const x of [AT.sign[0] - 0.80, AT.sign[2] + 0.80]) { g.box(0.12, 2.0, 0.12, beam).move(x, y - 0.28, 0.80); g.beam([x, y + 1.4, 0.76], [x + 0.05, y + 0.5, -0.5], 0.07, 0.07, beam); }
  })); await ctx.breathe();
  // ── the chimney, much too big, and the stove at its foot
  leaning(g.group(() => {
    const [x, , z] = AT.chimney, R = rng(31), col = (y: number): Col => mix(CLAY, SOOT, smoothstep(6.4, 9.6, y) * 0.75 + smoothstep(1.2, 0, y) * 0.4), rad = (y: number): number => 0.98 - 0.052 * y + 0.10 * Math.sin(y * 1.3) * 0.5, off = (y: number): number => 0.16 * Math.sin(y * 0.62);
    let y = 0; for (let k = 0; y < 9.0; k++) { const h = R.range(0.40, 0.54), n = 9, r0 = rad(y), r1 = rad(y + h); for (let i = 0; i < n; i++) { const a = ((i + (k % 2) * 0.5) / n) * TAU; if (Math.sin(a) < -0.45) continue; const b = a + (TAU / n) * 0.955, d = R.range(-0.025, 0.045), P = (q: number, r: number, yy: number): V3 => [x + off(yy) + Math.cos(q) * (r + d), yy, z + Math.sin(q) * (r + d)]; const c = mix(col(y), R.chance(0.4) ? '#d49a78' : '#5b4a58', R.range(0, 0.30)); const m = (a + b) / 2;
      const q = [P(a, r0, y), P(m, r0, y), P(b, r0, y), P(b, r1, y + h - 0.02), P(m, r1, y + h - 0.02), P(a, r1, y + h - 0.02)]; g.poly([q[0], q[1], q[4], q[5]].reverse(), { kind: 'stone', word: W.cloud, color: c, line: 'thin' }); g.poly([q[1], q[2], q[3], q[4]].reverse(), { kind: 'stone', word: W.cloud, color: c, line: 'thin', id: 0 }); } y += h; }
    g.lathe([[0.42, 0], [0.62, 0.04], [0.70, 0.18], [0.60, 0.30], [0.72, 0.42], [0.66, 0.50], [0.46, 0.46], [0.40, 0.2]], { sides: 16, kind: 'stone', word: W.cloud, color: SOOT }).move(x + off(9.1), 9.08, z); g.lathe([[0, 0.30], [0.46, 0.34]], { sides: 14, kind: 'ink', word: W.cloud, color: '#1c1722', line: 'thin' }).move(x + off(9.1), 9.08, z);
    // the stove in front of it: clay, a mouth of fire
    const [sx, , sz] = AT.stove; g.lathe([[0, 0], [1.02, 0], [1.05, 0.30], [0.93, 0.72], [0.70, 0.94], [0.56, 0.98], [0.50, 0.90], [0, 0.90]], { sides: 20, kind: 'stone', word: W.cloud, color: '#b98668' }).noise(0.05, 1.6).scale(1, 1, 0.86).move(sx, 0, sz); g.box(1.2, 0.8, 1.2, { kind: 'stone', word: W.cloud, color: '#a4705a', bevel: 0.08 }).move(sx + 0.8, 0, sz - 0.9);
    g.plate([[-0.34, 0], [0.34, 0], [0.34, 0.22], [0.24, 0.40], [0, 0.48], [-0.24, 0.40], [-0.34, 0.22]], 0.05, { kind: 'ink', word: W.cloud, color: '#231a22', line: 'thin' }).rotX(-0.10).move(sx, 0.10, sz + 0.90);
    for (const [dx, a] of [[-0.18, 0.4], [0.05, -0.3], [0.2, 0.2]] as const) g.cyl(0.05, 0.05, 0.5, { sides: 7, kind: 'wood', word: W.cloud, color: DARK }).rotX(Math.PI / 2 - 0.1).rotY(a).move(sx + dx, 0.10, sz + 0.70);
    for (const [dx, h, r, c] of [[-0.12, 0.26, 0.085, '#ff9a3c'], [0.06, 0.34, 0.095, '#ffb84e'], [0.19, 0.20, 0.07, '#ff8a34'], [0.02, 0.18, 0.06, '#ffe9a0']] as const) g.lathe([[0, 0], [r, 0.03], [r * 0.9, h * 0.35], [r * 0.35, h * 0.75], [0, h]], { sides: 8, kind: 'emissive', word: W.cloud, color: c, line: 'thin' }).move(sx + dx, 0.12, sz + 0.90 + r * 0.3);
    // an iron arm that holds the lid
    g.tube([[x + 0.3, 3.55, z + 0.6], [x - 0.4, 3.75, z + 1.2], [AT.lid[0] + 0.1, 3.62, AT.lid[2] - 0.15], [AT.lid[0], 3.40, AT.lid[2] - 0.12]], 0.05, { sides: 6, kind: 'metal', word: W.cloud, color: '#3a3a4a' });
  }).move(0, 0, 0)); await ctx.breathe();
  // ── the big iron pot (open: something goes in there)
  g.lathe([[0, 0], [0.34, 0.03], [0.58, 0.20], [0.66, 0.44], [0.60, 0.54], [0.68, 0.60], [0.70, 0.66], [0.60, 0.66], [0.54, 0.52], [0.40, 0.30], [0, 0.24]], { sides: 22, kind: 'metal', word: W.cloud, color: '#4a4a5c', line: 'bold', crease: 50 }).move(AT.pot[0], AT.pot[1] - 0.12, AT.pot[2]); g.lathe([[0, 0], [0.50, 0.02]], { sides: 20, kind: 'cloud', word: W.cloud, color: '#cfd6ea', line: 'thin' }).move(AT.pot[0], AT.pot[1] + 0.34, AT.pot[2]);
  // the way back: a board with a point, as at the fork
  { const [bx, , bz] = AT.back; g.box(0.11, 1.12, 0.11, { ...beam, bevel: 0.015 }).move(bx, 0, bz); g.plate([[-0.42, 0], [-0.24, -0.15], [0.30, -0.13], [0.30, 0.13], [-0.24, 0.15]], 0.06, { ...w, color: PALE, line: 'use', bevel: 0.01 }).rotZ(0.04).move(bx + 0.02, 0.92, bz + 0.09); }
  // the post of the line, the rope, and the scroll with the pictures
  g.cyl(0.13, 0.10, 5.4, { sides: 9, rings: 5, ...beam }).bend(-0.05).move(AT.post[0], 0, AT.post[2]); g.beam([AT.post[0] - 0.4, 5.2, AT.post[2]], [AT.post[0] + 0.45, 5.05, AT.post[2]], 0.09, 0.09, beam); stakeAt(g, W.yard);
  g.tube(Array.from({ length: 22 }, (_, i) => LINE_AT(i / 21)), 0.028, { sides: 5, kind: 'cloth', word: W.yard, color: '#8a7a68', line: 'thin' }); ctx.add(g); await ctx.breathe();
  await buildRoom(ctx, W); await buildPoles(ctx, W);
}
/** Stones at the foot of the post: it has seen more than one storm. */
function stakeAt(g: Geo, word: number): void { for (const [x, z, r] of [[-0.3, 0.2, 0.22], [0.26, 0.24, 0.28], [0.05, 0.42, 0.18]] as const) g.ico(r, 2, { kind: 'stone', word, color: '#8792a0' }).noise(0.16, 2).scale(1, 0.72, 1).move(AT.post[0] + x, r * 0.35, AT.post[2] + z); }

/** What stands about in the room. */
async function buildRoom(ctx: SceneCtx, W: Words): Promise<void> {
  const g = ctx.geo(423), dark: Brush = { kind: 'wood', word: W.cat, color: '#6d4a3a' };
  leaning(g.group(() => {
    // the belly of the chimney comes through the wall here, and it is hot
    g.group(() => { g.lathe([[0.62, 0], [0.70, 0.3], [0.66, 1.2], [0.72, 2.0], [0.62, 2.75]], { sides: 18, kind: 'stone', word: W.snow, color: '#a06a56' }).noise(0.05, 1.8); for (const y of [0.25, 1.75]) g.lathe([[0.69, y], [0.76, y + 0.04], [0.76, y + 0.14], [0.69, y + 0.18]], { sides: 18, kind: 'metal', word: W.snow, color: '#4a4a5a', line: 'thin' }); }).move(-1.62, UP, -2.05);
    // the bed: a box of old boards with a cloud pattern, 子 on its post
    const [x, , z] = AT.bed; g.box(2.25, 0.34, 1.15, { ...dark, bevel: 0.03 }).move(x, UP, z); g.box(2.1, 0.20, 1.02, { kind: 'cloth', word: W.cat, color: '#e6dcc8', bevel: 0.06 }).move(x, UP + 0.32, z); g.box(0.12, 1.05, 1.18, { ...dark, bevel: 0.03 }).move(x + 1.12, UP, z); g.box(0.10, 0.72, 1.18, { ...dark, bevel: 0.03 }).move(x - 1.12, UP, z); for (const e of [-1, 1]) g.sphere(0.09, { seg: 9, kind: 'wood', word: W.cat, color: '#c99a63' }).move(x + 1.12, UP + 1.12, z + e * 0.5); g.sphere(1, { seg: 12, kind: 'cloth', word: W.cat, color: '#f4ecdc' }).scale(0.36, 0.13, 0.42).move(x + 0.78, UP + 0.60, z);
    // her drawing: the paper only, the cat on it is drawn with a brush
    const [px, py, pz] = AT.picture; g.box(1.36, 1.26, 0.02, { kind: 'paper', word: W.cat, color: '#fff6e0', bevel: 0.004 }).rotZ(0.035).move(px, py - 0.64, pz + 0.02); for (const [e, y] of [[-0.62, 0.55], [0.6, 0.60]] as const) g.sphere(0.035, { seg: 7, kind: 'matte', word: W.cat, color: '#d9704a' }).move(px + e, py + y, pz + 0.05);
    drawnCat(g, [px - 0.02, py + 0.12, pz + 0.045], W.cat);
    // small things: slippers, a cup, a night lamp, three paper clouds on threads
    for (const e of [0, 0.22]) g.sphere(1, { seg: 8, kind: 'cloth', word: W.cat, color: '#e0a24a' }).scale(0.075, 0.05, 0.13).move(2.62 + e, UP + 0.06, -1.05 - e * 0.3); g.box(0.5, 0.42, 0.42, { ...dark, bevel: 0.03 }).move(2.18, UP, -2.7); g.cyl(0.06, 0.08, 0.12, { sides: 10, kind: 'matte', word: W.cat, color: '#7f9fc0' }).move(2.02, UP + 0.42, -2.55); { const [nx, ny, nz] = AT.candle; g.cyl(0.10, 0.10, 0.03, { sides: 4, ...dark }).rotY(0.785).move(nx, UP + 0.42, nz); g.box(0.20, 0.26, 0.20, { kind: 'emissive', word: W.snow, color: '#ffdf9a', line: 'normal' }).move(nx, UP + 0.45, nz); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) g.box(0.018, 0.30, 0.018, { ...dark, line: 'thin' }).move(nx + a * 0.10, UP + 0.44, nz + b * 0.10); g.box(0.24, 0.025, 0.24, dark).move(nx, UP + 0.73, nz); void ny; }
    for (const [cx, cy, s] of [[2.62, 5.60, 0.9], [4.30, 5.62, 1.0], [1.15, 5.62, 0.7]] as const) { g.rod([cx, cy, -1.6], [cx, CEIL, -1.6], 0.006, { sides: 3, kind: 'cloth', word: W.cat, color: '#8a7a68', line: 'thin' }); g.group(() => { for (const [a, b, r] of [[0, 0, 0.12], [0.13, -0.02, 0.09], [-0.13, -0.02, 0.09]] as const) g.sphere(r * s, { seg: 8 }).scale(1, 0.85, 0.35).move(cx + a * s, cy + b, -1.6); }, { kind: 'paper', word: W.cat, color: '#fdf6e6', oneId: true, line: 'thin' }); }
    { const [lx, ly, lz] = AT.lamp; g.rod([lx, ly + 0.2, lz], [lx, CEIL, lz], 0.010, { sides: 4, kind: 'cloth', word: W.snow, color: '#4c3432', line: 'thin' }); g.lathe([[0.09, 0.24], [0.17, 0.20], [0.27, 0.08], [0.29, -0.03], [0.24, -0.16], [0.13, -0.24], [0.08, -0.25]], { sides: 18, kind: 'emissive', word: W.light, color: '#ffe2a0', line: 'normal' }).move(lx, ly, lz); for (const y of [-0.27, 0.23]) g.cyl(0.10, 0.10, 0.04, { sides: 12, kind: 'wood', word: W.snow, color: '#3f2d30' }).move(lx, ly + y, lz); }
    // the low table for the thing she loves most
    const [dx, , dz] = AT.dome; g.cyl(0.42, 0.42, 0.06, { sides: 18, ...dark, color: '#8f6248', bevel: 0.015 }).move(dx, UP + 0.26, dz); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; g.cyl(0.035, 0.045, 0.28, { sides: 7, ...dark }).move(dx + Math.cos(a) * 0.3, UP, dz + Math.sin(a) * 0.3); }
  })); ctx.add(g); await ctx.breathe();
}
/** Three circles, two ears, a tail like a question mark: every child draws it like this. */
function drawnCat(g: Geo, [x, y, z]: V3, word: number): void {
  const line = (pts: readonly V2[], r = 0.016): void => { g.tube(pts.map(([a, b]): V3 => [x + a, y + b, z]), r, { sides: 5, kind: 'ink', color: '#3a2f45', word, line: 'thin', id: 0 }); }, ring = (cx: number, cy: number, rx: number, ry: number): void => line(Array.from({ length: 17 }, (_, i): V2 => { const a = (i / 16) * TAU; return [cx + Math.cos(a) * rx + 0.008 * Math.sin(a * 3), cy + Math.sin(a) * ry]; }));
  ring(-0.02, -0.10, 0.30, 0.17); ring(-0.24, 0.16, 0.15, 0.13); line([[-0.36, 0.24], [-0.34, 0.38], [-0.26, 0.29]]); line([[-0.22, 0.29], [-0.15, 0.39], [-0.12, 0.24]]); for (const e of [-0.29, -0.19]) line([[e, 0.17], [e + 0.004, 0.19]], 0.022); line([[-0.27, 0.10], [-0.24, 0.08], [-0.21, 0.10]], 0.011);
  line([[0.27, -0.08], [0.42, 0.0], [0.45, 0.16], [0.36, 0.26], [0.28, 0.20], [0.33, 0.13]], 0.020); for (const e of [-0.18, -0.06, 0.08, 0.20]) line([[e, -0.25], [e + 0.01, -0.33]], 0.018);
}

/** The post with the socket, and the wooden poles that go up the slope: a wire, and one lamp each. */
async function buildPoles(ctx: SceneCtx, W: Words): Promise<void> {
  const g = ctx.geo(424), wood: Brush = { kind: 'wood', word: W.yard, color: '#6f5548' }, [sx, , sz] = AT.poles, tops: V3[] = [[sx, 4.35, sz]];
  g.cyl(0.15, 0.11, 4.6, { sides: 9, rings: 4, ...wood }).bend(0.03).move(sx, 0, sz); g.beam([sx - 0.45, 4.25, sz], [sx + 0.45, 4.30, sz], 0.08, 0.08, wood); g.box(0.62, 0.72, 0.30, { kind: 'metal', word: W.yard, color: '#5f6d84', bevel: 0.05, line: 'bold' }).move(sx, 0.98, sz + 0.16); g.box(0.82, 0.10, 0.44, { kind: 'metal', word: W.yard, color: '#48556c', bevel: 0.03 }).rotX(0.12).move(sx, 1.70, sz + 0.18);
  g.box(0.36, 0.34, 0.05, { kind: 'paper', word: CH_ALWAYS, color: '#f4eee0', bevel: 0.02 }).move(sx, 1.15, sz + 0.32); for (const e of [-0.07, 0.07]) g.box(0.045, 0.13, 0.03, { kind: 'ink', word: CH_ALWAYS, color: '#1b191d', line: 'thin' }).move(sx + e, 1.26, sz + 0.345);
  g.box(0.98, 1.36, 0.05, { kind: 'metal', word: W.yard, color: '#24406e', bevel: 0.03, line: 'bold' }).move(sx, 1.96, sz + 0.13); g.box(0.90, 1.28, 0.02, { kind: 'metal', word: W.yard, color: '#2f5490', bevel: 0.01, line: 'thin' }).move(sx, 2.0, sz + 0.165);
  POLES.forEach(([x, z], i) => { const y = ground(x, z) - 0.2, h = 4.1 - i * 0.05, a = [0.05, -0.04, 0.03, -0.05, 0.02, 0.04][i]; g.cyl(0.12, 0.085, h, { sides: 7, rings: 3, ...wood }).bend(a).move(x, y, z); g.beam([x - 0.42, y + h - 0.28, z], [x + 0.42, y + h - 0.22, z], 0.07, 0.07, wood); g.beam([x, y + h - 0.65, z], [x - 0.34, y + h - 0.60, z + 0.10], 0.05, 0.05, wood); g.lathe([[0, 0], [0.20, -0.09], [0.21, -0.05], [0.05, 0.08], [0, 0.10]], { sides: 10, kind: 'metal', word: W.yard, color: '#3d4a66' }).move(x - 0.32, y + h - 0.70, z + 0.10); g.sphere(0.10, { seg: 9, kind: 'paper', word: CH_ALWAYS, color: '#dcd6c6', line: 'thin' }).move(x - 0.32, y + h - 0.82, z + 0.10); tops.push([x, y + h - 0.2, z]); });
  for (let i = 1; i < tops.length; i++) for (const e of [-0.36, 0.36]) { const a = tops[i - 1], b = tops[i]; g.tube(Array.from({ length: 9 }, (_, k): V3 => { const t = k / 8; return [a[0] + (b[0] - a[0]) * t + e, a[1] + (b[1] - a[1]) * t - 0.55 * Math.sin(t * Math.PI), a[2] + (b[2] - a[2]) * t]; }), 0.016 + 0.003 * i, { sides: 4, kind: 'ink', word: W.yard, color: '#232334', line: 'thin', id: 0 }); }
  ctx.add(g, { shadow: false }); await ctx.breathe();
}
