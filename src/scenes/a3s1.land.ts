/**
 * III-1: everything that stands still. The lower ledge with its dead station, the rock of the Moon Station, the sea of clouds, the valley under
 * it with a river that is already 川, the mountain that is already 山, and a town without a light on its shoulder.
 * All of it wears the night's surface (a3s1.sky.ts).
 */
import type { Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { INK, PALETTE, PIGMENT as Q } from '../core/look-palette';
import { farTown, place, stationSign, vending, type Built } from '../kit/arch';
import { CH_ALWAYS, circle, clamp, curve, fbm2, Geo, lerp, mix, noise2, noise3, rng, smoothstep, TAU, type V2, type V3 } from '../kit/geo';
import { Nature, Strokes } from '../kit/nature';
import { C, CAR, DOCK, DOCK2, P } from './a3s1.plan';
import type { Night } from './a3s1.sky';
import { IRON, SNOW, snowCap, snowSlab } from './a3s4.town';

const PAL = PALETTE.cableCar, TIMBER = '#6b4a37', TIMBER2 = '#513629', ROCK = '#56607a', BRASS = { color: Q.goldLeaf, kind: 'metal' as const };
export interface Land { /** the rope across, 0..1 of it */ rope: (k: number) => void; /** the big wheels: turn them with the ride */ wheel1: Mesh; wheel2: Mesh; /** what only exists once there is a night: ink strokes, writing. `far` first, `late` when the beam has closed over the station */ far: (Mesh | null)[]; late: ((on: boolean) => void)[]; /** the three strands of the river in light, each grows with scale.z from its spring */ strands: Mesh[]; sign1: Built; sign2: Built; machine: Built }

/** The rope of the first car, sagging a little: height over x. */
export const rope1 = (x: number): number => { const a = DOCK.low, b = DOCK.high, t = (x - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], t) + CAR.hang - (t > 0 && t < 1 ? 0.0 : 0); };

/** A mass of rock with ribs and ledges: outline at the top, drop in metres, `waist` how much narrower it gets half way down. Snow lies on its ledges, and a dry brush has gone over the edges that face us. */
async function crag(ctx: SceneCtx, g: Geo, ink: Strokes, top: readonly V2[], y: number, drop: number, waist: number, seed: number, cols = 46, snows = 26): Promise<void> {
  const pts = curve(top.map((p) => [p[0], 0, p[1]] as V3), cols, true), n = pts.length, cx = top.reduce((s, p) => s + p[0], 0) / top.length, cz = top.reduce((s, p) => s + p[1], 0) / top.length, r = rng(seed * 7 + 3);
  const at = (u: number, v: number, out = 0): V3 => {
    const i = (((1 - u) % 1) + 1) % 1 * cols, a = pts[Math.floor(i) % n], b = pts[(Math.floor(i) + 1) % n], f = i % 1, x = lerp(a[0], b[0], f), z = lerp(a[2], b[2], f), t = Math.pow(1 - v, 1.1), yy = y - drop * t;
    const ang = Math.atan2(z - cz, x - cx), step = Math.floor(t * 6.5 + 1.2 * noise2(ang * 1.3 + seed, 3)), rib = Math.abs(((ang * 3.4 + 0.8 * noise2(step * 1.7, ang * 2 + seed)) % 1 + 1) % 1 - 0.5) * 2;
    const k = 1 + 0.02 - waist * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.62) + (rib - 0.5) * 0.10 * smoothstep(0, 0.12, t) + (noise3(ang * 2.1, step * 0.9, seed) - 0.5) * 0.16 * smoothstep(0, 0.10, t) + 0.05 * noise2(ang * 7, t * 9) + out / Math.hypot(x - cx, z - cz);
    return [cx + (x - cx) * k, yy, cz + (z - cz) * k];
  };
  g.sheet(cols, 15, (u, v) => (u >= 1 ? at(0, v) : at(u, v)), { closedU: true, kind: 'rock', color: ROCK, line: 'normal' }).smooth(34).shade(0.35, 1);
  await ctx.breathe();
  const edge = (u: number): V3 => pts[Math.round((((1 - u) % 1) + 1) % 1 * cols) % n], front = (): number => { for (;;) { const u = r(); if (edge(u)[2] > cz + 0.9) return u; } };
  const ledge = (u: number, j: number): number => { const i = (((1 - u) % 1) + 1) % 1 * cols, a = pts[Math.floor(i) % n], b = pts[(Math.floor(i) + 1) % n], f = i % 1, t = (j - 1.2 * noise2(Math.atan2(lerp(a[2], b[2], f) - cz, lerp(a[0], b[0], f) - cx) * 1.3 + seed, 3)) / 6.5; return 1 - Math.pow(Math.max(0.02, Math.min(0.98, t)), 1 / 1.1); }; // where the rock steps back: snow stays there
  for (let i = 0; i < snows; i++) {
    const u0 = front(), j = 1 + (i % 3) + (i % 7 === 0 ? 1 : 0), du = r.range(0.014, 0.070), h = r.range(0.35, 0.8) / drop, s = i * 3.7 + seed;
    g.sheet(12, 2, (a, b) => { const q = Math.pow(Math.sin(Math.min(0.999, Math.max(0.001, a)) * Math.PI), 0.45), u = u0 + (a - 0.5) * du; return at(u, ledge(u, j) + h * (0.55 - (1 - b) * q * (0.9 + 0.9 * noise2(a * 7 + s, 2))), 0.10 + 0.22 * (1 - Math.abs(b - 0.5) * 2) * q + 0.12 * b); }, { kind: 'snow', color: SNOW, line: 'thin', double: true }).smooth(70);
  }
  for (let i = 0; i < snows * 3; i++) { // the moon stands on the left: pale strokes there, dark cracks everywhere
    const u0 = front(), v0 = 0.97 - 0.62 * Math.pow(r(), 1.3), l = r.range(0.04, 0.15), bend = r.range(-0.012, 0.012), moon = edge(u0)[0] < cx - 1 ? i % 3 > 0 : i % 5 === 0;
    ink.line([0, 0.3, 0.65, 1].map((e) => at(u0 + bend * e * e, v0 - l * e, 0.09)), moon ? r.range(0.10, 0.26) : r.range(0.05, 0.13), { dark: moon ? 0.25 : 0.7, dry: 0.75, taper0: 0.25, taper1: 0.7, word: C.ground, color: moon ? '#8398d2' : '#0d1636', tint: moon ? 1 : 0.6 });
  }
}
/** Snow the wind has left against something: a long back with a sharp lee side, never an egg. */
function drift(g: Geo, x: number, y: number, z: number, w: number, d: number, h: number): void {
  const s = x * 1.7 + z; g.sheet(16, 5, (u, v) => { const a = u * 2 - 1, e = Math.pow(Math.max(0, 1 - Math.abs(a) ** 2.2), 0.62) * (0.72 + 0.5 * noise2(a * 2.3 + s, 4)), b = v * 2 - 1, k = Math.cos(b * Math.PI * 0.5); return [x + a * w * 0.5, y - 0.04 + h * e * Math.pow(k, 0.7) * (0.8 + 0.35 * noise2(a * 3 + s, 9)), z + d * 0.5 * -b * e * (b > 0 ? 0.75 : 1.15)]; }, { color: SNOW, kind: 'snow', line: 'thin' }).smooth(60);
}
/** A lid of old snow over an outline: round lip, a few tongues that hang over the edge. */
function lid(g: Geo, top: readonly V2[], y: number, h: number, over: number, seed: number): void {
  const cx = top.reduce((s, p) => s + p[0], 0) / top.length, cz = top.reduce((s, p) => s + p[1], 0) / top.length, big = curve(top.map((p) => { const dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz); return [p[0] + (dx / l) * over, 0, p[1] + (dz / l) * over] as V3; }), 52, true).map((p) => [p[0], p[2]] as V2);
  g.extrude(big, h, { bevel: h * 0.40, color: SNOW, kind: 'snow', crease: 80, noBase: true, line: 'normal' }).warp((p) => {
    if (p[1] < h * 0.35) { const a = Math.atan2(p[2] - cz, p[0] - cx); p[1] -= h * (0.25 + 1.5 * Math.max(0, noise2(a * 3.1 + seed, 2) - 0.36) * 1.4 + 0.5 * Math.max(0, noise2(a * 9 + seed, 5) - 0.5)); }
  }).smooth(70).move(0, y - h, 0);
}
/** Four legs of squared timber and a yoke for a big spoked wheel (the wheel itself is a prop). x, z = middle of the wheel, top = where the rope runs. */
function gantry(g: Geo, x: number, y: number, z: number, top: number, R: number, dz: number): void {
  const w = { color: TIMBER, kind: 'wood' as const, bevel: 0.02 }, cy = top - R;
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) { g.beam([x + e * 1.05, y - 0.1, z + s * dz], [x + e * 0.16, cy + 0.5, z + s * 0.36], 0.19, 0.17, w); snowCap(g, 0.14, 0.09).move(x + e * 0.12, cy + 0.56, z + s * 0.36); }
    g.beam([x - 0.82, y + 1.35, z + s * dz * 0.86], [x + 0.82, y + 1.35, z + s * dz * 0.86], 0.12, 0.1, { ...w, color: TIMBER2 }); g.cyl(0.13, 0.13, 0.12, { ...BRASS, sides: 12, bevel: 0.015 }).rotX(Math.PI / 2).move(x, cy, z + s * 0.44 - (s > 0 ? 0 : 0.12));
  }
  g.beam([x, cy, z - 0.5], [x, cy, z + 0.5], 0.1, 0.1, { color: IRON, kind: 'metal' });
}
function wheel(R: number): Geo {
  const g = new Geo(9); g.paint({ word: C.ground });
  g.group(() => {
    g.lathe([[R - 0.12, -0.09], [R + 0.05, -0.09], [R + 0.05, -0.055], [R - 0.02, 0], [R + 0.05, 0.055], [R + 0.05, 0.09], [R - 0.12, 0.09], [R - 0.12, -0.09]], { sides: 40, color: PAL.built, kind: 'metal', crease: 30, line: 'bold' }).rotX(Math.PI / 2);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beam([Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0], [Math.cos(a) * (R - 0.1), Math.sin(a) * (R - 0.1), 0], 0.075, 0.06, { color: mix(PAL.built, INK.sumi, 0.15), kind: 'metal' }); }
    g.cyl(0.2, 0.2, 0.22, { ...BRASS, sides: 16, bevel: 0.03 }).rotX(Math.PI / 2).move(0, 0, -0.11); g.box(0.16, 0.10, 0.03, { color: Q.gofun, kind: 'paper', line: 'thin' }).move(R - 0.32, -0.05, 0.05);
  });
  return g;
}

/** The ledge below: rock, a wooden deck under snow, the sign, a clock that has stopped, the wheel. */
export async function lower(ctx: SceneCtx, night: Night, out: Partial<Land>): Promise<Strokes> {
  const g = ctx.geo(3), D = P.deck, r = rng(7); g.paint({ word: C.ground });
  const o: V2[] = [[-20.9, 5.0], [-21.0, 0.5], [-21.3, -3.4], [-24.5, -5.8], [-32, -7.4], [-41, -7.6], [-46, -2], [-45, 4.5], [-39, 7.0], [-31, 6.6], [-25, 5.9]];
  const own = new Strokes(); await crag(ctx, g, own, o, -0.55, 24, 0.13, 4, 60, 18); await ctx.breathe(); lid(g, o, -0.16, 0.62, 0.22, 2); await ctx.breathe();
  // the deck, trodden where people used to wait
  const n = 19, W = (D.x1 - D.x0) / n; for (let i = 0; i < n; i++) g.box(W * 0.95, 0.09, D.z1 - D.z0 - r() * 0.12, { color: mix(TIMBER, Q.wood, r() * 0.45), kind: 'wood', bevel: 0.012, line: 'thin' }).move(D.x0 + (i + 0.5) * W, -0.09, (D.z0 + D.z1) / 2);
  for (const z of [D.z0 + 0.3, D.z1 - 0.18]) g.box(D.x1 - D.x0 + 0.1, 0.18, 0.2, { color: TIMBER2, kind: 'wood', bevel: 0.02 }).move((D.x0 + D.x1) / 2, -0.26, z);
  // drifts that nobody has swept
  for (const [x, z, w, d, h] of [[-29.6, -1.9, 3.0, 1.2, 0.30], [-25.2, -2.1, 4.6, 0.9, 0.24], [-30.2, 3.9, 1.5, 1.0, 0.22], [-22.6, -2.0, 1.6, 0.9, 0.34], [-22.7, 4.25, 2.0, 0.55, 0.16]] as const) drift(g, x, 0, z, w, d, h);
  // a rail along the back, open towards us and towards the car
  for (let x = D.x0 + 0.3; x <= D.x1; x += 1.52) { g.box(0.11, 0.98, 0.11, { color: TIMBER, kind: 'wood', bevel: 0.012 }).move(x, 0, D.z0 + 0.12); snowCap(g, 0.10, 0.09).move(x, 0.98, D.z0 + 0.12); }
  for (const y of [0.46, 0.84]) g.box(D.x1 - D.x0 - 0.4, 0.075, 0.06, { color: TIMBER2, kind: 'wood', line: 'thin' }).move((D.x0 + D.x1) / 2 - 0.1, y, D.z0 + 0.12); snowSlab(g, D.x1 - D.x0 - 0.5, 0.13, 0.07, { seed: 9, sag: 0.03, round: 0.04 }).move((D.x0 + D.x1) / 2 - 0.1, 0.915, D.z0 + 0.12);
  // the wheel's scaffold and the stone that keeps the rope tight
  const [wx, , wz] = P.wheel1, top = DOCK.low[1] + CAR.hang, R = 1.25; gantry(g, wx, 0, wz, top, R, 1.5);
  g.rod([wx - R, top - R, wz], [wx - R, 2.05, wz], 0.022, { color: INK.sumi, kind: 'metal', line: 'thin' });
  g.group(() => { g.box(0.62, 0.72, 0.62, { color: Q.stoneDeep, kind: 'stone', bevel: 0.05 }).jitter(0.02).move(0, 0, 0); for (const y of [0.16, 0.5]) g.box(0.66, 0.06, 0.66, { color: IRON, kind: 'metal', bevel: 0.008 }).move(0, y, 0); g.tube(circle(0.1, 10).map((p) => [p[0], 0.8 + p[1], 0] as V3), 0.024, { closed: true, sides: 5, color: IRON, kind: 'metal' }); snowSlab(g, 0.64, 0.64, 0.13, { seed: 3, sag: 0.05 }).move(0, 0.70, 0); }).move(wx - R, 1.17, wz);
  // an iron rail under the first metres of the rope: the car waits on it, and leaves it uphill
  { const y = top - 0.075, i = { color: IRON, kind: 'metal' as const }, k = (DOCK.high[1] - DOCK.low[1]) / (DOCK.high[0] - DOCK.low[0]), x0 = DOCK.low[0]; g.beam([wx, y, wz], [x0 + 0.05, y, wz], 0.08, 0.07, i); g.beam([x0, y, wz], [x0 + 2.7, y + 2.7 * k, wz], 0.08, 0.07, i); }
  // a lamp post with the station's clock. Its hands stand at ten to four
  const [cx, , cz] = P.clock; g.group(() => {
    g.lathe([[0.16, 0], [0.17, 0.1], [0.09, 0.2], [0.065, 0.5], [0.06, 2.7], [0.09, 2.78]], { sides: 12, color: IRON, kind: 'metal' }); snowCap(g, 0.16, 0.08).move(0, 0.09, 0);
    g.cyl(0.42, 0.42, 0.18, { sides: 26, color: IRON, kind: 'metal', bevel: 0.03 }).rotX(Math.PI / 2).move(0, 3.05, -0.09); g.cyl(0.36, 0.36, 0.02, { sides: 26, color: Q.gofun, kind: 'paper' }).rotX(Math.PI / 2).move(0, 3.05, 0.09);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, l = i % 3 ? 0.035 : 0.065; g.box(0.018, l, 0.012, { color: INK.sumi, line: 'thin' }).move(0, 0.32 - l, 0).rotZ(-a).move(0, 3.05, 0.115); }
    for (const [a, l, w] of [[-1.05, 0.25, 0.022], [1.99, 0.17, 0.032]] as const) g.box(w, l, 0.012, { color: INK.sumi, line: 'thin' }).rotZ(-a).move(0, 3.05, 0.125);
    snowCap(g, 0.34, 0.2).scale(1, 1, 0.5).move(0, 3.44, 0); g.beam([0.05, 2.45, 0], [0.62, 2.62, 0], 0.045, 0.045, { color: IRON, kind: 'metal' });
  }).move(cx, 0, cz);
  // the sign: three names, each written three times
  out.sign1 = place(stationSign(g, { width: 3.2, height: 1.9, word: C.sign1, line: 'normal' }), P.sign1, 0.06); g.paint({ word: C.ground }); snowSlab(g, 3.7, 0.62, 0.17, { seed: 6, sag: 0.09 }).rotY(0.06).move(P.sign1[0], 3.02, P.sign1[2]);
  await ctx.breathe();
  // firs behind it, and one that leans over the edge
  const t = new Nature(ctx, { season: 'winter', seed: 4, word: C.ground }); for (const [x, z, h, s] of [[-30.6, -4.6, 5.4, 1], [-33.2, -3.2, 4.2, 2], [-26.3, -5.0, 2.7, 3], [-35.6, -4.6, 6.4, 5], [-23.9, -4.4, 2.6, 6], [-34.4, 1.4, 3.4, 8]] as const) t.fir([x, -0.18, z], { h, seed: s, snow: 0.9 });
  g.merge(t.g); ctx.add(g, { material: night.mat }); t.ink.mesh(ctx);
  out.wheel1 = ctx.prop(wheel(R), { material: night.mat, shadow: false }); out.wheel1.position.set(wx, top - R, wz); return own; // (the ropes are drawn with the same brush)
}

/** The rock of the Moon Station and everything on it that is not a person. */
export async function upper(ctx: SceneCtx, night: Night, out: Partial<Land>, own: Strokes): Promise<void> {
  const g = ctx.geo(5), Y = P.top, r = rng(17); g.paint({ word: C.ground });
  const o: V2[] = [[2.75, 2.55], [2.7, -1.2], [2.9, -4.2], [4.8, -5.5], [8.6, -6.1], [12.6, -5.9], [15.0, -4.6], [15.5, -1.4], [15.3, 1.5], [13.8, 2.9], [9.4, 3.25], [5.2, 3.0]];
  const c = new Strokes(); await crag(ctx, g, c, o, Y - 0.5, 25, 0.26, 11, 58, 30); await ctx.breathe(); lid(g, o, Y - 0.0, 0.60, 0.20, 7); await ctx.breathe();
  // boards where the car comes in, buffers on both sides of the way
  for (let i = 0; i < 8; i++) g.box(0.27, 0.07, 2.5, { color: mix(TIMBER, Q.wood, r() * 0.5), kind: 'wood', bevel: 0.01, line: 'thin' }).move(3.0 + i * 0.285, Y - 0.02, 1.2);
  for (const z of [-0.45, 2.85]) { // a stout post, a brace behind it, a round pad on a spring: boing
    g.box(0.24, 0.92, 0.24, { color: TIMBER, kind: 'wood', bevel: 0.03 }).move(3.95, Y - 0.1, z); g.beam([4.02, Y + 0.62, z], [4.62, Y - 0.05, z], 0.13, 0.12, { color: TIMBER2, kind: 'wood' }); snowCap(g, 0.17, 0.12).move(3.95, Y + 0.82, z);
    g.cyl(0.045, 0.045, 0.34, { color: IRON, kind: 'metal', sides: 8 }).rotZ(Math.PI / 2).move(3.90, Y + 0.52, z); g.tube(Array.from({ length: 22 }, (_, i) => { const a = (i / 21) * TAU * 4; return [3.84 - (i / 21) * 0.22, Y + 0.52 + Math.cos(a) * 0.095, z + Math.sin(a) * 0.095] as V3; }), 0.018, { sides: 5, color: Q.goldLeaf, kind: 'metal', line: 'thin' }); g.cyl(0.19, 0.17, 0.07, { color: Q.vermilionDeep, kind: 'metal', sides: 16, bevel: 0.02 }).rotZ(Math.PI / 2).move(3.60, Y + 0.52, z);
  }
  // the wheel at the upper end of the rope
  const top = DOCK.high[1] + CAR.hang, R = 1.25; gantry(g, P.wheel2[0], Y, DOCK.high[2], top, R, 1.5);
  // rails for the last metres of the first rope and the first of the second
  { const i = { color: IRON, kind: 'metal' as const }, k = (DOCK.high[1] - DOCK.low[1]) / (DOCK.high[0] - DOCK.low[0]), y = top - 0.075, z = DOCK.high[2], x = DOCK.high[0]; g.beam([P.wheel2[0], y, z], [x - 0.05, y, z], 0.08, 0.07, i); g.beam([x, y, z], [x - 2.4, y - 2.4 * k, z], 0.08, 0.07, i); const a = DOCK2.at, b = DOCK2.end, u = 0.05, q: V3 = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + CAR.hang - 0.075, lerp(a[2], b[2], u)]; g.beam([13.9, a[1] + CAR.hang - 0.09, a[2]], [a[0] + 0.05, a[1] + CAR.hang - 0.075, a[2]], 0.09, 0.08, i); g.beam([a[0], a[1] + CAR.hang - 0.075, a[2]], q, 0.09, 0.08, i); }
  // a mast for the second rope
  { const [x, y, z] = DOCK2.at, mx = 13.9; g.lathe([[0.2, 0], [0.21, 0.12], [0.12, 0.26], [0.09, 0.8], [0.075, 5.2]], { sides: 10, color: IRON, kind: 'metal' }).move(mx, Y, -5.1); g.beam([mx, y + CAR.hang + 0.1, -5.15], [mx, y + CAR.hang + 0.1, z + 0.1], 0.11, 0.11, { color: IRON, kind: 'metal' }); g.beam([mx, y + CAR.hang - 1.3, -5.1], [mx, y + CAR.hang + 0.05, -3.0], 0.07, 0.07, { color: IRON, kind: 'metal' }); snowCap(g, 0.14, 0.12).move(mx, y + CAR.hang + 0.16, -5.12); void x; }
  // drifts, and steps trodden from the car to the machine
  for (const [x, z, w, d, h] of [[4.4, -4.1, 2.2, 1.2, 0.34], [7.4, -5.0, 2.4, 0.9, 0.30], [14.6, -3.2, 1.3, 1.8, 0.36], [11.6, -5.2, 1.4, 0.8, 0.34]] as const) drift(g, x, Y, z, w, d, h);
  out.sign2 = place(stationSign(g, { width: 3.2, height: 1.9, word: C.sign2, line: 'normal' }), P.sign2, 0.10); g.paint({ word: C.ground }); snowSlab(g, 3.7, 0.62, 0.17, { seed: 8, sag: 0.09 }).rotY(0.10).move(P.sign2[0], Y + 3.02, P.sign2[2]);
  // the machine; its stone lever stands beside it, older than all the brass
  out.machine = place(vending(g, { word: C.machine, glow: C.machine, lit: false, line: 'normal' }), P.machine, 0); snowSlab(g, 2.0, 1.02, 0.2, { seed: 12, sag: 0.12, round: 0.3 }).move(P.machine[0], Y + 2.45, P.machine[2]);
  await ctx.breathe(); hut(g); const t = new Nature(ctx, { season: 'winter', seed: 9, word: C.ground }); P.firs.forEach((p, i) => t.fir([p[0], p[1] - 0.05, p[2]], { h: [3.6, 2.7, 2.3][i], seed: 11 + i, snow: 0.95 })); t.fir([15.0, Y - 0.05, -4.3], { h: 3.2, seed: 21, snow: 0.9 });
  g.merge(t.g); ctx.add(g, { material: night.mat }); out.far = [];
  out.wheel2 = ctx.prop(wheel(R), { material: night.mat, shadow: false }); out.wheel2.position.set(P.wheel2[0], top - R, DOCK.high[2]);
  // the ropes, drawn with a brush: a mesh this thin would break into dashes
  const k = { dark: 0.95, dry: 0, word: C.ground, tint: 0.2, taper0: 0, taper1: 0 }, y0 = DOCK.low[1] + CAR.hang, sag = (a: V3, b: V3, s: number, n = 24): V3[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - s * 4 * u * (1 - u), lerp(a[2], b[2], u)] as V3; });
  const x0 = DOCK.low[0], x1 = x0 + 2.4, cut = (x: number, up: number): V3 => [x, y0 + up + (top - y0) * (x - x0) / (DOCK.high[0] - x0), DOCK.low[2]]; // the first metres belong to the ledge and run dry in the white; the rest comes out of the night
  for (const [w, up, up1, from, to] of [[0.075, 0, 0, 2.5, 6.0], [0.036, 0.03, 0.42, 1.8, 7.2]] as const) { // wet as far as the rail, then the brush runs dry
    own.line([[P.wheel1[0], y0 + up, DOCK.low[2]], cut(x0, up1), cut(x0 + from, up1)], w, { ...k, w: () => 1 });
    own.line(Array.from({ length: 13 }, (_, i) => cut(x0 + lerp(from - 0.05, to, i / 12), up1)), w, { ...k, dry: 0.62, w: (u) => Math.max(0.10, 1 - u ** 1.6) * (0.9 + 0.1 * Math.sin(u * 47)) });
  }
  own.mesh(ctx);
  // the rope that crosses the white: it shoots out of the car's lamp, first the strong one, then the thin one
  const rope = new Strokes(), end: V3 = [DOCK.high[0], top, DOCK.high[2]], along = (n: number, f: (u: number) => V3): V3[] => Array.from({ length: n + 1 }, (_, i) => f(i / n)), from = cut(x1, 0);
  rope.line([...along(46, (u) => [lerp(from[0], end[0], u), lerp(from[1], end[1], u), end[2]] as V3), [P.wheel2[0], top, end[2]]], 0.075, { ...k, w: () => 1 }); rope.line(sag(cut(x1, 0.42), [P.wheel2[0], top + 0.02, end[2]], 0.25, 46), 0.036, { ...k, w: () => 1 });
  const line = rope.mesh(ctx), all = rope.ni; out.rope = (q) => { if (!line) return; line.visible = q > 0.01; line.geometry.setDrawRange(0, q >= 1 ? Infinity : Math.floor((all / 6) * q) * 6); };
  const a = DOCK2.at, b = DOCK2.end, u = 1.35, far: V3 = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + CAR.hang, lerp(a[2], b[2], u)], near: V3 = [13.9, a[1] + CAR.hang - 0.02, a[2]];
  t.ink.line([near, [a[0], a[1] + CAR.hang, a[2]], [b[0], b[1] + CAR.hang, b[2]], far], 0.075, { ...k, w: () => 1 }); t.ink.line(sag([near[0], near[1] + 0.5, near[2]], [far[0], far[1] + 0.5, far[2]], 0.6), 0.036, { ...k, w: () => 1 }); out.far.push(c.mesh(ctx)); const inkUp = t.ink.mesh(ctx); out.late = [(on) => { if (inkUp) inkUp.visible = on; }]; // the second rope waits until the beam has closed over it
}

/** The stationmaster's hut: a little wooden house with one window. What hangs beside the window is an unpaid bill. */
export const HUT = { bill: [12.29, 7.62, -3.30] as V3, window: [13.25, 7.3, -3.3] as V3 };
function hut(g: Geo): void {
  const [x, y, z] = P.hut, W = 2.5, D = 1.7, H = 2.15, zf = D / 2; g.paint({ word: C.beruHut });
  g.group(() => {
    g.box(W + 0.1, 0.14, D + 0.1, { color: TIMBER2, kind: 'wood', bevel: 0.02 });
    for (let i = 0; i < 9; i++) g.box(W / 9 - 0.014, H, 0.09, { color: mix('#7d7168', '#968a7c', noise2(i * 3.1, 1)), kind: 'wood', line: 'thin' }).move(-W / 2 + (i + 0.5) * (W / 9), 0.12, zf - 0.05);
    for (const s of [-1, 1]) { g.box(0.09, H, D, { color: TIMBER2, kind: 'wood' }).move(s * (W / 2 - 0.045), 0.12, 0); g.box(0.12, H + 0.05, 0.12, { color: TIMBER2, kind: 'wood', bevel: 0.015 }).move(s * (W / 2 - 0.02), 0.1, zf - 0.02); }
    const wx = 0.1; g.box(0.96, 0.84, 0.05, { color: TIMBER2, kind: 'wood', bevel: 0.012 }).move(wx, 0.92, zf); g.box(0.8, 0.68, 0.03, { color: Q.lantern, kind: 'emissive', word: C.beruHut }).move(wx, 1.0, zf + 0.03); g.box(0.035, 0.7, 0.04, { color: TIMBER2, kind: 'wood', line: 'thin' }).move(wx, 0.99, zf + 0.045); g.box(0.82, 0.035, 0.04, { color: TIMBER2, kind: 'wood', line: 'thin' }).move(wx, 1.32, zf + 0.045); snowSlab(g, 1.02, 0.17, 0.07, { seed: 5, sag: 0.03, round: 0.05 }).move(wx, 0.92, zf + 0.08);
    // the frame for the bill
    g.box(0.40, 0.54, 0.035, { color: Q.goldLeaf, kind: 'metal', bevel: 0.012 }).move(-0.86, 1.29, zf + 0.0); g.box(0.32, 0.46, 0.02, { color: Q.gofun, kind: 'paper', line: 'thin' }).move(-0.86, 1.33, zf + 0.025);
    // a roof that is mostly snow, a stovepipe with a hat
    for (const s of [-1, 1]) g.box(W * 0.62, 0.07, D + 0.7, { color: TIMBER2, kind: 'wood', bevel: 0.01 }).rotZ(-s * 0.42).move(s * W * 0.27, H + 0.42, 0.08);
    g.plate([[-W / 2, H], [W / 2, H], [0, H + 0.62]], 0.08, { color: TIMBER, kind: 'wood' }).move(0, 0.05, zf - 0.08);
    for (const s of [-1, 1]) snowSlab(g, W * 0.66, D + 0.8, 0.24, { seed: 40 + s, sag: 0.13 }).rotZ(-s * 0.42).move(s * W * 0.275, H + 0.47, 0.08);
    g.cyl(0.09, 0.09, 0.75, { color: IRON, kind: 'metal', sides: 10 }).move(0.72, H + 0.35, -0.2); g.cone(0.17, 0.14, { color: IRON, kind: 'metal', sides: 10 }).move(0.72, H + 1.14, -0.2); snowCap(g, 0.13, 0.08).move(0.72, H + 1.24, -0.2);
  }).move(x, y, z); g.paint({ word: C.ground });
}

/** One bank of cloud cut from paper: bumps along the top, softer ones below. u, v run over it: v = 1 is its upper edge. */
export function bank(g: Geo, x: number, y: number, z: number, w: number, h: number, bumps: number, right: boolean, seed: number, fine = 6): void {
  const n = bumps * fine, s = g.begin({ kind: 'cloud', color: '#c9d3ea', shade: right ? 1 : 0.2, line: 'thin' }), r = rng(seed), cut: number[] = [0]; let sum = 0; for (let i = 0; i < bumps; i++) { sum += 0.7 + r() * 0.8 + (i > 0 && i < bumps - 1 ? 0.4 : 0); cut.push(sum); }
  const row: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const b = Math.min(bumps - 1, Math.floor(i / fine)), f = (i - b * fine) / fine, u = lerp(cut[b], cut[b + 1], 0.5 - 0.5 * Math.cos(f * Math.PI)) / sum, dome = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), wd = (cut[b + 1] - cut[b]) / sum, arc = Math.sin(f * Math.PI);
    row.push([x + (u - 0.5) * w, y + h * 0.62 * dome + Math.min(h * (0.20 + wd * 0.9), w * wd * 0.40) * arc - h * 0.1, y - h * (0.30 * dome + 0.10 * Math.abs(Math.sin(u * 9 + seed))) - h * 0.1]);
  }
  const v = row.map(([px, a, b], i) => [g.v(px, b, z, i / n, 0), g.v(px, lerp(b, a, 0.62), z + 0.02, i / n, 0.62), g.v(px, a, z, i / n, 1)]);
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) g.q(v[i][k], v[i + 1][k], v[i + 1][k + 1], v[i][k + 1]);
  g.end(s);
}

/** A level bar of mist with round ends. */
function bar(g: Geo, x: number, y: number, z: number, w: number, h: number, right: boolean): void {
  const s = g.begin({ kind: 'cloud', color: '#c9d3ea', shade: right ? 1 : 0.2, line: 'thin' }), n = 7, v: number[][] = []; const put = (px: number, d: number, u: number): void => { v.push([g.v(px, y - d, z, u, 0.55), g.v(px, y + d, z, u, 1)]); };
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 0.5; put(x - w / 2 - Math.cos(a) * h, Math.max(0.02, Math.sin(a)) * h, 0); } for (let i = 0; i <= n; i++) { const a = (1 - i / n) * Math.PI * 0.5; put(x + w / 2 + Math.cos(a) * h, Math.max(0.02, Math.sin(a)) * h, 1); }
  for (let i = 0; i < v.length - 1; i++) g.q(v[i][0], v[i + 1][0], v[i + 1][1], v[i][1]); g.end(s);
}

/** Clouds, valley, mountain, town. */
export async function away(ctx: SceneCtx, night: Night, out: Partial<Land>): Promise<void> {
  const g = ctx.geo(70), r = rng(41); g.paint({ word: C.ground });
  // the sea of clouds, row behind row: broad backs, and long level bars of mist between them
  [38, 29, 21, 14, 8, 2.5, -3.5, -9, -14, -19.5, -26, -33.5, -42, -51.5, -62, -73.5, -86, -96].forEach((z, k) => { // (the first seven only show in upright windows)
    const near = Math.min(0, z), half = 5.2 - near * 0.075, x0 = -56 + near * 0.35, x1 = 38 - near * 0.72; let i = 0;
    const edge = z < -70 ? 16 : 24; // where the mountain's foot begins in this row
    for (let x = x0 + (k % 2) * half * 0.8; x < x1; x += half * r.range(1.35, 1.95)) {
      const y = P.sea + (k % 2 ? 0.4 : -0.3) + r.range(-0.4, 0.5) - (z > -10 ? 1.4 : 0), w = half * r.range(1.9, 3.0), h = half * r.range(0.30, 0.46), n = r.int(3, 5), left = x - w / 2, hill = z < -56 && left < 92 && x + w / 2 > edge; i++;
      if (hill && edge - left < half * 1.5) continue; // the mountain stands there
      if (hill) bank(g, (left + edge) / 2, y, z, edge - left, h * 0.8, Math.max(3, Math.round((edge - left) / (half * 0.62))), false, 100 * k + i); else bank(g, x, y, z + r.range(-0.6, 0.6), w, h, n, x > -8, 100 * k + i);
      if (r.chance(0.35) && z < -14 && !(z < -50 && x + half * 2.3 > edge) && !(z > -58 && Math.abs(x + 8) < 24)) bar(g, x + half * r.range(-0.8, 0.8), y + half * r.range(0.30, 0.42), z + 1.5 + (i % 9) * 0.13, half * r.range(1.5, 2.6), half * 0.085, x > -8);
    }
  });
  // a few in front of everything, low: they pass under the car
  for (const [x, y, z, w, h] of [[-26, -5.6, 7.5, 11, 2.5], [-14.5, -6.4, 9.5, 12, 2.7], [-3.5, -5.3, 7, 10, 2.3], [7, -5.0, 9, 13, 2.8], [20, -4.4, 6, 12, 2.6], [31, -3.6, 3, 11, 2.4], [-37, -5.2, 9, 11, 2.6]] as const) bank(g, x, y, z, w, h, 5, x > -8, Math.round(x * 7 + 900), 10);
  // under them, mist without an end: a floor with a hole (kind sky)
  g.quad([-190, P.sea - 3, 190], [190, P.sea - 3, 190], [190, P.sea - 3, -98], [-190, P.sea - 3, -98], { kind: 'sky', color: '#8d97c4', line: 'thin' });
  ctx.add(g, { material: night.mat, shadow: false }); await ctx.breathe(); valley(ctx, night, out); await ctx.breathe();

  // the mountain, its shoulder with the town on it, two ranges in the haze
  const f = new Nature(ctx, { seed: 5, word: C.ground, season: 'winter' }), far = new Strokes(); void far;
  const m = f.g; f.stand(P.mount, { seed: 3 }, () => { /* 山 */ peaks(f, [[-20, 23], [0, 46], [20.5, 30]]); });
  // the left summit is flat: that is where the town stands
  const brow = (x: number): number => smoothstep(20, 35.5, x) * 24.4 - smoothstep(51, 66, x) * 26 + 0.8 * fbm2(x * 0.18, 3, 3, 8) - 14;
  m.sheet(30, 7, (u, v) => { const x = lerp(18, 67, u), yy = brow(x), t = 1 - v; return [x, yy - t * t * 26 - t * 3, -72 + t * 13 + 1.8 * noise2(x * 0.4, t * 3)]; }, { kind: 'rock', color: '#36456f' }).smooth(40);
  m.sheet(30, 3, (u, v) => { const x = lerp(20, 65, u), t = 1 - v; return [x, brow(x) + 0.22 - t * (1.6 + 1.9 * noise2(x * 0.55, 7)), -71.6 + t * 2.2]; }, { kind: 'snow', color: SNOW, line: 'thin' }).smooth(60);
  f.stand([-46, P.sea - 1.5, -91], { seed: 7 }, () => { range(f, 60, 15, '#4c5b8c', 7); }); f.stand([2, P.sea - 1.5, -92.5], { seed: 8 }, () => { range(f, 74, 9, '#6673a6', 12); });
  const town = farTown(m, { n: 15, width: 18, rows: 3, rise: 1.5, gap: 2.6, lit: 0, snow: true, word: C.ground, seed: 9, tower: true }); town.part.scale(0.86).move(43.2, 10.4, -69);
  ctx.add(m, { material: night.mat, shadow: false }); (out.far ??= []).push(f.ink.mesh(ctx));
}
/** Three summits joined at the foot, folded like paper, one flank lit by the moon. */
function peaks(n: Nature, at: readonly V2[]): void {
  const order = [1, 0, 2]; for (const i of order) {
    const [ax, H] = at[i], s = i * 7.3 + 2, w = H * 0.74, z0 = i === 1 ? -3 : 0;
    const p = (u: number, t: number, up = 0): V3 => { const k = 0.32 * Math.pow(t, 0.72) + 0.68 * Math.pow(t, 1.3), x = ax + u * w * k + w * 0.02 * Math.sin(t * 9 + s) * smoothstep(0, 0.2, t) + (Math.abs(u) > 0.9 ? w * 0.03 * noise2(t * 9 + s, u * 3) : 0), fold = Math.abs(((u * 2.7 + 0.35 * noise2(t * 2.2 + s, u * 2)) % 1 + 1) % 1 - 0.5) * 2; return [x, H * (1 - t) + up, z0 + 9 * Math.pow(t, 0.8) * (1 - Math.abs(u) ** 1.2) + 3.2 * t * fold * (1 - Math.abs(u))]; };
    for (const sd of [0, 1]) n.g.sheet(11, 14, (u, v) => p(sd ? u : u - 1, Math.max(0.001, Math.pow(1 - v, 1.12))), { kind: 'rock', color: sd ? '#2c3a68' : '#3f5088' }).smooth(26).shade(sd ? 0.7 : 1, 1);
    const low = (u: number): number => clamp(0.26 + 0.30 * Math.abs(((u * 2.4 + s) % 1 + 1) % 1 * 2 - 1) ** 1.4 + 0.24 * noise2(u * 5 + s, 4) + 0.10 * noise2(u * 13 + s, 9), 0.08, 0.72);
    for (const sd of [0, 1]) n.g.sheet(16, 6, (u, v) => { const q = sd ? u : u - 1; return p(q, 0.001 + low(q) * (1 - v), 0.12); }, { kind: 'snow', color: sd ? '#9fb0d6' : '#f2f5fa', line: 'thin' }).smooth(50);
    const r = rng(i * 13 + 5); for (let k = 0; k < 15; k++) { const u = r.range(-0.85, 0.85), t0 = r.range(0.10, 0.6), l = r.range(0.10, 0.3); n.ink.line([0, 0.3, 0.65, 1].map((e) => p(clamp(u * (1 + 0.1 * e), -1, 1), Math.min(0.97, t0 + l * e), 0.25)), H * r.range(0.004, 0.010), { dark: 0.6, dry: 0.5, taper1: 0.8, word: C.ground, color: '#16234a', tint: 0.6 }); }
  }
}
function range(n: Nature, W: number, H: number, col: string, s: number): void {
  const y = (x: number): number => { const e = smoothstep(0, 0.22, x / W + 0.5) * smoothstep(1, 0.72, x / W + 0.5); return H * e * (0.45 + 0.75 * fbm2(x * 0.085 + s, s, 3, 5)) + 0.35 * noise2(x * 0.8, s); };
  n.g.sheet(52, 5, (u, v) => { const x = (u - 0.5) * W, t = 1 - v, h = y(x); return [x, h - t * (h + 3), 3 * t + 1.2 * noise2(x * 0.3 + s, t * 3) * t]; }, { kind: 'rock', color: col }).smooth(40);
  n.g.sheet(52, 2, (u, v) => { const x = (u - 0.5) * W, t = 1 - v, h = y(x); return [x, h + 0.12 - t * h * (0.18 + 0.24 * noise2(x * 0.4, s + 2)), 0.25 + t * 1.1]; }, { kind: 'snow', color: '#e4eaf6', line: 'thin' }).smooth(60);
}

/** Far below, where the clouds part: a white valley, a river in three strands, the first lamps of people. */
export const VALLEY = { x: -8, y: -39, z0: -46, z1: -150 } as const;
function valley(ctx: SceneCtx, night: Night, out: Partial<Land>): void {
  const g = ctx.geo(80), r = rng(23), V = VALLEY; g.paint({ word: C.ground });
  const GLOW = [[10.2, -70, 6], [-19.6, -67, 5], [12.5, -100, 4]] as const; // where people live
  const mid = (z: number): number => V.x + 1.6 * Math.sin((z + 60) * 0.045) - (z - V.z0) * 0.02, h = (x: number, z: number): number => { const d = Math.abs(x - mid(z)); return V.y + 13 * smoothstep(11, 34, d) + 9 * smoothstep(-118, -150, z) + 2.2 * fbm2(x * 0.09, z * 0.09, 3, 4) * smoothstep(7, 14, d); };
  g.terrain(104, 116, 40, 44, (x, z) => h(x - 8, z - 98), { kind: 'matte', color: '#55619c', line: 'thin', tint: (x, z, y) => mix(mix(mix('#8796cc', '#6574b2', clamp((y - V.y) / 9, 0, 1)), '#b4c3ea', 0.9 * smoothstep(0.42, 0.66, noise2(x * 0.13 + 4, z * 0.17, 3) + 0.10 * noise2(x * 0.6, z * 0.6, 5))), '#ffc27a', Math.min(0.4, 0.5 * GLOW.reduce((q, [cx, cz]) => q + Math.exp(-(((x - 8 - cx) / 4.8) ** 2) - ((z - 98 - cz) / 7) ** 2), 0))) }).move(-8, 0, -98);
  // 川: the left strand swings out, the middle one is short, the right one is long and straight. Written with a full brush
  const water = (from: number, to: number, x: (t: number) => number, w: number, tail: number): void => { const n = 26; g.ribbon(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, z = lerp(from, to, t); return [mid(z) + x(t) + 0.35 * Math.sin(z * 0.21 + w), V.y + 0.35, z] as V3; }), (t) => w * (0.35 + 0.65 * smoothstep(0, 0.12, t)) * (1 + 0.16 * Math.sin(t * 9 + w * 3)) * (0.12 + 0.88 * smoothstep(1, 1 - tail, t)), { kind: 'water', color: '#141c3c', line: 'normal', double: false }); };
  const S = [[-108, -52, (t: number) => -4.6 - 6.0 * t * t * t, 2.3, 0.42], [-98, -64, (t: number) => 0.4 - 0.5 * t, 2.1, 0.24], [-110, -47, () => 4.9, 2.6, 0.12]] as const; for (const q of S) water(q[0], q[1], q[2], q[3], q[4]);
  // the same strands once more, as light: when she has called the river by its name it runs down them
  out.strands = S.map(([from, to, x, w, tail]) => { const q = ctx.geo(84), n = 26; q.paint({ word: CH_ALWAYS }); q.ribbon(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, z = lerp(from, to, t); return [mid(z) + x(t) + 0.35 * Math.sin(z * 0.21 + w), V.y + 0.62, z - from] as V3; }), (t) => 0.86 * w * (0.35 + 0.65 * smoothstep(0, 0.12, t)) * (1 + 0.16 * Math.sin(t * 9 + w * 3)) * (0.12 + 0.88 * smoothstep(1, 1 - tail, t)), { kind: 'emissive', color: '#ffe2a0', line: 'thin', double: false }); const m = ctx.prop(q, { shadow: false }); m.position.z = from; m.visible = false; m.frustumCulled = false; return m; });
  // woods on the slopes
  for (let i = 0; i < 260; i++) { const z = r.range(-140, -54), s = r.sign(), x = mid(z) + s * r.range(10.5, 34), q = r.range(1.1, 2.3); if (noise2(x * 0.14, z * 0.14, 8) < 0.44) continue; g.cone(q * 0.42, q * 1.5, { sides: 5, color: mix('#22365a', '#2f4d6e', r()), kind: 'foliage', line: 'thin' }).move(x, h(x, z) - 0.2, z); }
  for (const [cx, cz, w, d, k] of [[13.5, -86, 5, 6, 34], [-13.0, -88, 4, 7, 30], [9.0, -58, 3, 3, 12]] as const) for (let i = 0; i < k; i++) { const a = r() * TAU, e = Math.sqrt(r()), x = V.x + cx + Math.cos(a) * e * w, z = cz + Math.sin(a) * e * d, q = r.range(0.9, 1.9); g.cone(q * 0.42, q * 1.6, { sides: 5, color: mix('#1d2c52', '#2b4568', r()), kind: 'foliage', line: 'thin' }).move(x, h(x, z) - 0.2, z); }
  // two handfuls of houses, and windows
  for (const [cx, cz, n] of GLOW) for (let i = 0; i < n; i++) {
    const x = mid(cz) - V.x + cx + r.range(-3.6, 3.6), z = cz + r.range(-6, 6), w = r.range(1.5, 2.2), y = h(x, z); g.box(w, 1.25, 1.5, { color: '#4b3a42', kind: 'wood', line: 'thin' }).move(x, y - 0.2, z); g.plate([[-w * 0.66, 0], [w * 0.66, 0], [0, 0.95]], 1.9, { color: SNOW, kind: 'snow', line: 'thin' }).move(x, y + 1.0, z); g.box(w * 0.42, 0.62, 0.05, { color: r.pick([Q.lantern, Q.ember, Q.lantern]), kind: 'emissive', line: 'thin' }).move(x + r.range(-0.2, 0.2), y + 0.2, z + 0.78);
    if (i % 2 === 0) ctx.light([x, y + 0.6, z + 1.4], { r: 2.6, color: '#ffa24a', word: C.ground });
  }
  ctx.add(g, { material: night.mat, shadow: false }); void out;
}
