/**
 * Everything that stands about in and in front of the wood. What never moves is in three drawings; what is somebody else in truth has one of its own.
 *
 *   Stall      そば: bowls, eggs, leeks. stall.top(i, 'egg' | 'leek') moves; stall.lit
 *   Parasol    three metres, a hundred colours. parasol.open 0..1
 *   Lot        the things with names round the bridge: lot.squash(id, k), lot.hide(id)
 *   Chest      comes out of the moss: chest.up, chest.lid, chest.light
 */
import { Vector3, type InstancedMesh, type Mesh } from 'three';
import { INK, PIGMENT as P } from '../core/look-palette';
import { depthMaterial, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { paperLantern, place, signStone, stoneLantern } from '../kit/arch';
import { CH_ALWAYS, circle, curve, Geo, mix, noise2, rng, smoothstep, TAU, type Brush, type Col, type V2, type V3 } from '../kit/geo';
import { Nature, Water } from '../kit/nature';
import { steppingStones } from '../kit/stage/steps';
import { AT, BRIDGE, deck, HILL, land, OWL, SHOOT, THINGS, type ThingId } from './a2d.plan';

// ─────────────────────────────────────────────────────────── the ground
export async function buildGround(ctx: SceneCtx, W: { wood: number; soba: number }): Promise<void> {
  const g = ctx.geo(320), path: readonly V2[] = [[-3.5, 8.2], [2.4, 5.4], [2.9, 2.6], [5.8, 1.4], [8.6, 1.6]], near = (x: number, z: number): number => { let d = 9; for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); d = Math.min(d, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)); } return d; };
  g.terrain(46, 46, 62, 62, (x, z) => land(x + 1, z - 8), { kind: 'ground', color: P.moss, word: W.wood, tint: (x0, z0) => { const x = x0 + 1, z = z0 - 8, n = noise2(x * 0.22, z * 0.22, 5), d = near(x, z) + noise2(x * 0.9, z * 0.9, 3) * 0.5; if (d < 0.75) return n > 0 ? '#a9b795' : '#9cb092'; if (z > 5.2 && x < -0.5) return n > 0 ? '#a3a98a' : '#93a78c'; const q = Math.hypot((x - HILL.x) / HILL.rx, (z - HILL.z) / HILL.rz); const wash = smoothstep(-0.45, 0.45, n), crest = smoothstep(0.95, 0.15, q), field = mix('#4b8b78', '#6cab82', wash); /* washes that run into each other: a hard step leaves lonely spots */ return mix(field, mix('#3f7f70', '#6dab84', Math.min(1, wash * 0.45 + crest * 0.65)), smoothstep(1.15, 0.85, q)); } }).move(1, 0, -8);
  // bamboo drops its leaves in early summer, and nobody has swept here for a hundred years
  { const R = rng(41); for (let i = 0; i < 230; i++) { const x = R.range(-9.5, 12.5), z = R.range(-12, 9.5), a = R.range(0, TAU), l = R.range(0.13, 0.25), w = l * 0.17, y = land(x, z) + 0.022, c = Math.cos(a), q = Math.sin(a); g.quad([x - c * l, y, z - q * l], [x + q * w, y + 0.012, z - c * w], [x + c * l, y, z + q * l], [x - q * w, y + 0.012, z + c * w], { double: true, kind: 'matte', color: ['#d8cf8e', '#bcc77c', '#e6dca6', '#a9b86a'][i % 4], word: W.wood, line: 'thin', id: 0 }); } }
  // flat stones: they say where to go long before there is a light
  steppingStones(g, [[2.9, 4.6], [2.9, 2.4], [4.2, 1.7], [6.4, 1.5], [8.3, 1.5]], land, { size: 0.62, gap: 0.95, word: W.wood, color: P.stone, seed: 4, proud: 0.05 }); steppingStones(g, [[9.9, 1.9], [11.0, 2.9], [12.8, 4.0]], land, { size: 0.62, gap: 0.95, word: W.wood, color: P.stone, seed: 9, proud: 0.05 });
  // ── the bridge: long, low and red, planks across, and so many feet that it could stand by itself
  const [bx, , bz] = AT.bridge, L = BRIDGE.half, V = BRIDGE.wide; g.group(() => { const n = 23, x = (t: number): number => (t - 0.5) * 2 * L, y = (t: number): number => deck(bx + x(t)); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 0.88) / n; g.beam([x(t0), y(t0) - 0.035, 0], [x(t1), y(t1) - 0.035, 0], V * 2 - 0.05 * (i % 3), 0.07, { bevel: 0.012 }); }
    for (const e of [-1, 1]) g.tube(Array.from({ length: 13 }, (_, i): V3 => [x(i / 12), y(i / 12) - 0.10, e * (V - 0.06)]), 0.065, { sides: 6, color: '#7c4a34' }); for (const t of [0.24, 0.5, 0.76]) for (const e of [-1, 1]) g.cyl(0.055, 0.06, y(t) - 0.08, { sides: 7, color: '#7c4a34' }).move(x(t), 0, e * (V - 0.08)); }, { kind: 'wood', color: '#b0583a', word: W.wood }).move(bx, 0, bz);
  ctx.add(g); await ctx.breathe();
  // the meadow goes on towards us: a phone held upright sees fifty metres of it. No shadows there, or the shadow map would have to cover it
  { const f = ctx.geo(322); f.terrain(150, 56, 16, 7, (x) => land(x + 1, 15), { kind: 'ground', color: P.moss, word: W.wood, tint: (x, z) => mix('#4b8b78', '#6cab82', smoothstep(-0.45, 0.45, noise2(x * 0.12, z * 0.12, 5))) }).move(1, -0.02, 42.8); ctx.add(f, { shadow: false }); }
  const w = new Water(ctx, { word: W.wood, color: '#4f8fb8', deep: '#1f4a74' }); w.river(AT.runnel.map(([x, z]): V3 => [x, land(x, Math.min(z, 15)) + 0.035, z]), (t) => 0.72 + 0.25 * Math.sin(t * 9), { speed: 0.6, steps: 40 }); w.done(); await ctx.breathe();
  const n = new Nature(ctx, { word: W.wood, season: 'summer', ground: land, seed: 8 }), R = rng(12);
  for (const [x, z, r, s] of [[5.85, -0.30, 0.30, 1], [5.45, -0.72, 0.20, 2], [-5.2, -7.6, 0.55, 3], [11.0, -4.8, 0.85, 4], [-8.9, -1.7, 0.8, 5], [-7.7, -0.7, 0.36, 6], [10.7, -2.6, 0.3, 7], [-5.9, -6.9, 0.26, 8], [11.4, -0.6, 0.55, 9]] as const) { n.rock([x, z], { r, seed: s, moss: 0.6 }); await ctx.breathe(); }
  n.meadow([[-7.5, -7], [10, -7], [11, 1], [-6, 2.4]], 60, { seed: 3, h: 0.30, where: (x, z) => (near(x, z) < 1 ? 0 : Math.hypot(x - AT.moss[0], z - AT.moss[2]) < 1.8 ? 0 : 0.75) }); await ctx.breathe();
  n.meadow([[HILL.x - 10, -18], [HILL.x + 10, -18], [HILL.x + 11, -11.4], [HILL.x - 11, -11.4]], 70, { seed: 5, h: 0.34, where: (x, z) => (Math.abs(x - HILL.x) < 1.6 && z > -15 ? 0 : 1) }); await ctx.breathe(); // (nothing grows behind his head)
  for (let i = 0; i < 9; i++) { const x = R.range(-10, 13), z = R.range(5.6, 9.6); if (Math.abs(x + 7.9) < 4.4 || near(x, z) < 0.9) continue; n.tuft([x, z], { h: R.range(0.28, 0.5), seed: i }); }
  n.done(); await ctx.breathe();
}

// ─────────────────────────────────────────────────────────── the noodle stall
export type Top = 'egg' | 'leek';
const HIDE = 0.0001; export const BOWL = 1.72;
export class Stall {
  readonly bowls: InstancedMesh; readonly eggs: InstancedMesh; readonly leeks: InstancedMesh; readonly pot: Mesh; readonly tofu: Mesh;
  /** Where things lie at home: in the bowl, or in the basket and the bucket. */
  readonly spot = { egg: new Vector3(AT.eggs[0] + 0.05, AT.eggs[1] + 0.33, AT.eggs[2]), leek: new Vector3(AT.leeks[0] + 0.02, 0.86, AT.leeks[2] + 0.02) };
  constructor(readonly ctx: SceneCtx, readonly word: number) {
    const X = AT.stall[0], Z = AT.stall[2], g = ctx.geo(330), wood: Brush = { kind: 'wood', word, color: '#b07c50' }, dark: Brush = { kind: 'wood', word, color: '#6d4a35' };
    // a counter, four posts, a roof of cloth in two blues, wheels: tomorrow it will stand somewhere else
    g.box(4.9, 0.10, 1.10, { ...wood, color: '#c69663', bevel: 0.02 }).move(X, 0.94, Z); g.box(4.6, 0.62, 0.92, { ...wood, bevel: 0.02 }).move(X, 0.32, Z).shade(0.7, 1); for (let i = 1; i < 6; i++) g.box(0.03, 0.60, 0.02, { ...dark, line: 'thin' }).move(X - 2.3 + i * 0.766, 0.33, Z + 0.465);
    for (const e of [-1, 1]) for (const q of [-1, 1]) g.box(0.10, q < 0 ? 3.0 : 2.82, 0.10, { ...dark, bevel: 0.015 }).move(X + e * 2.45, 0, Z + q * 0.62 + (q > 0 ? 0.75 : 0));
    g.beam([X - 2.75, 2.80, Z + 1.55], [X + 2.75, 2.80, Z + 1.55], 0.09, 0.10, dark); g.beam([X - 2.75, 3.04, Z - 0.7], [X + 2.75, 3.04, Z - 0.7], 0.09, 0.10, dark);
    const roof = (u: number, v: number): V3 => [X + (u - 0.5) * 5.9, 3.12 - 0.26 * v - 0.10 * Math.sin(v * Math.PI) - 0.02 * Math.sin(u * 44) * v, Z - 0.95 + v * 2.75], N = 12; for (let i = 0; i < N; i++) { const col = i % 2 ? '#e9e2cd' : '#35568f'; g.sheet(1, 6, (u, v) => roof((i + u) / N, 1 - v), { double: true, kind: 'cloth', word, color: col, line: 'thin' }); const a = roof(i / N, 1), b = roof((i + 1) / N, 1), m = (a[0] + b[0]) / 2; g.poly([[a[0], a[1], a[2]], [a[0], a[1] - 0.17, a[2] + 0.02], [m, a[1] - 0.26, a[2] + 0.02], [b[0], b[1] - 0.17, b[2] + 0.02], [b[0], b[1], b[2]]], { double: true, kind: 'cloth', word, color: col, line: 'thin' }); }
    for (const e of [-1, 1]) { const x = X + e * 2.62; g.tube(circle(0.42, 20).map(([a, b]): V3 => [x, 0.44 + a, Z + b]), 0.045, { ...dark, closed: true, sides: 6 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.2; g.rod([x, 0.44 + Math.cos(a) * 0.40, Z + Math.sin(a) * 0.40], [x, 0.44 - Math.cos(a) * 0.40, Z - Math.sin(a) * 0.40], 0.022, dark); } }
    // the bench in front of it, and stools of three heights
    const bz = AT.bench[2]; g.box(6.9, 0.075, 0.52, { ...wood, color: '#d2a56e', bevel: 0.018 }).move(X + 0.35, 0.725, bz); for (const x of [-2.9, 0.05, 2.62]) g.box(0.12, 0.73, 0.38, { ...dark, bevel: 0.015 }).move(X + x, 0, bz); g.box(6.5, 0.05, 0.05, dark).move(X + 0.35, 0.26, bz);
    for (const [i, x] of AT.seats.entries()) { const h = STOOL[i]; g.cyl(0.24, 0.27, h, { ...wood, sides: 12, color: '#9a6b48', bevel: 0.015 }).move(x, 0, AT.seatZ); }
    // a basket of eggs, a bucket of leeks, and what cooks need
    g.group(() => { g.lathe([[0, 0], [0.24, 0], [0.33, 0.20], [0.30, 0.21], [0.21, 0.04], [0, 0.05]], { kind: 'straw', word, color: '#d8b06a', sides: 16 }); for (const [x, z, y] of [[-0.17, 0.05, 0.21], [0.17, 0.05, 0.21], [0.0, -0.10, 0.22], [0.0, 0.08, 0.33]] as const) g.sphere(1, { kind: 'matte', word: CH_ALWAYS, color: '#e9b57c', seg: 12, line: 'normal' }).scale(0.112, 0.142, 0.112).rotZ(x * 3).move(x, y + 0.04, z); }).move(AT.eggs[0], AT.eggs[1], AT.eggs[2]);
    g.group(() => { g.lathe([[0, 0], [0.24, 0], [0.29, 0.42], [0.26, 0.42], [0.22, 0.05], [0, 0.05]], { ...wood, sides: 14 }); for (const y of [0.08, 0.33]) g.lathe([[0.255 + y * 0.10, y], [0.270 + y * 0.10, y + 0.025], [0.258 + y * 0.10, y + 0.05]], { ...dark, sides: 14, line: 'thin' }); const r = rng(5); for (let i = 0; i < 9; i++) { const a = i * 0.7, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12, l = r.range(-0.12, 0.12); g.tube([[x, 0.1, z], [x * 1.3 + l * 0.4, 0.62, z * 1.3], [x * 1.9 + l, 1.02 + r.range(0, 0.12), z * 1.7]], (t) => 0.036 - 0.012 * t, { kind: 'matte', word: CH_ALWAYS, color: '#f3efdc', sides: 6, line: 'thin' }).tint((_x, y) => (y > 0.52 ? '#6fae3e' : undefined)); } }).move(AT.leeks[0], AT.leeks[1], AT.leeks[2]);
    g.lathe([[0, 0.02], [0.34, 0.02], [0.36, 0.20], [0.33, 0.21], [0, 0.20]], { kind: 'stone', word, color: '#8f7a68', sides: 16 }).move(AT.pot[0], AT.pot[1] - 0.02, AT.pot[2]); for (let i = 0; i < 3; i++) g.group(() => { g.lathe([[0, 0], [0.09, 0], [0.17, 0.10], [0.15, 0.10], [0, 0.03]], { kind: 'matte', word, color: '#36588e', sides: 12 }); }).move(X + 0.95, 0.99 + i * 0.05, Z + 0.1);
    // a red lantern, and what there is
    g.group(() => { paperLantern(g, { r: 0.36, word, color: '#f0803c', cord: 0.16, line: 'bold' }); }).move(AT.lantern[0], AT.lantern[1] + 0.50, AT.lantern[2]);
    ctx.add(g);
    // four bowls. Three of them look alike, and that is the trouble
    const b = ctx.geo(331); b.group(() => { b.lathe([[0, 0], [0.095, 0], [0.10, 0.03], [0.20, 0.13], [0.225, 0.20], [0.205, 0.20], [0.185, 0.165], [0, 0.165]], { kind: 'matte', color: '#2f4f86', sides: 18, crease: 50 }).tint((_x, y) => (y > 0.185 ? '#e9dfc6' : undefined)); b.sphere(1, { kind: 'matte', color: '#b98a52', seg: 14, line: 'thin' }).scale(0.185, 0.018, 0.185).move(0, 0.168, 0); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.05 + 0.016 * i; b.tube(curve([[Math.cos(a) * r, 0.180, Math.sin(a) * r], [Math.cos(a + 0.9) * r, 0.192, Math.sin(a + 0.9) * r], [Math.cos(a + 1.8) * r, 0.178, Math.sin(a + 1.8) * r]], 6), 0.011, { sides: 4, kind: 'matte', color: '#e8d5ae', line: 'thin' }); } }, { word });
    const away = (n: number) => ({ shadow: false as const, live: true as const, n }), list = (n: number) => Array.from({ length: n }, () => ({ at: [0, -30, 0] as V3 })); void away;
    this.bowls = ctx.instances(b, list(4), { live: true, shadow: false }); const e = ctx.geo(332); e.sphere(1, { kind: 'paper', color: '#fffaf0', word, seg: 12 }).scale(0.088, 0.026, 0.078).move(0, 0, 0); e.sphere(0.047, { kind: 'letter', color: '#f59a1e', word: CH_ALWAYS, seg: 10 }).scale(1, 0.80, 1).move(0.004, 0.026, 0.004); this.eggs = ctx.instances(e, list(3), { live: true, shadow: false });
    const l = ctx.geo(333), r = rng(9); for (let i = 0; i < 15; i++) { const a = r() * TAU, q = r() * 0.062; l.lathe([[0.012, 0], [0.022, 0], [0.022, 0.020], [0.012, 0.020]], { kind: 'matte', color: i % 3 ? '#6fae3e' : '#c5e08e', word: CH_ALWAYS, sides: 7, line: 'thin', id: 9 }).rotX(r.range(-0.7, 0.7)).rotY(a).move(Math.cos(a) * q, 0.05 * (1 - q / 0.07) + r.range(0, 0.014), Math.sin(a) * q); } this.leeks = ctx.instances(l, list(3), { live: true, shadow: false });
    for (const m of [this.bowls, this.eggs, this.leeks]) m.frustumCulled = false;
    const t = ctx.geo(334); for (const [x, a] of [[-0.04, 0.3], [0.06, -0.4]] as const) t.extrude([[-0.075, -0.05], [0.075, -0.05], [0, 0.085]], 0.026, { kind: 'matte', color: '#e39a3c', word: CH_ALWAYS, bevel: 0.008 }).rotX(-0.12).rotY(a).move(x, 0.185, 0); this.tofu = ctx.prop(t, { shadow: false }); this.tofu.visible = false;
    // a pot. For the time being
    const p = ctx.geo(335); p.group(() => { p.lathe([[0, 0.02], [0.22, 0.04], [0.36, 0.18], [0.38, 0.32], [0.33, 0.46], [0.35, 0.49], [0.30, 0.50], [0, 0.50]], { kind: 'metal', color: '#4b4a52', sides: 20 }); p.lathe([[0.335, 0.49], [0.31, 0.545], [0.10, 0.60], [0, 0.61]], { kind: 'wood', color: '#a8774c', sides: 20 }); p.sphere(0.045, { seg: 8, kind: 'wood', color: '#6d4a35' }).move(0, 0.64, 0); for (const s of [-1, 1]) p.tube([[s * 0.36, 0.38, -0.05], [s * 0.45, 0.40, 0], [s * 0.36, 0.38, 0.05]], 0.022, { sides: 5, kind: 'metal', color: '#4b4a52' }); }, { word, line: 'bold' }); this.pot = ctx.prop(p); this.pot.position.set(AT.pot[0], AT.pot[1] + 0.16, AT.pot[2]);
  }
  private lay(m: InstancedMesh, i: number, x: number, y: number, z: number, s: number, tilt = 0): void { const a = m.instanceMatrix.array as Float32Array, o = i * 16, c = Math.cos(tilt) * s, q = Math.sin(tilt) * s; a[o] = c; a[o + 1] = q; a[o + 2] = 0; a[o + 4] = -q; a[o + 5] = c; a[o + 6] = 0; a[o + 8] = a[o + 9] = 0; a[o + 10] = s; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; }
  bowl(i: number, x: number, y: number, z: number, tilt = 0, s = 1): void { this.lay(this.bowls, i, x, y, z, BOWL * s, tilt); }
  put(what: Top, i: number, x: number, y: number, z: number, s = 1, tilt = 0): void { this.lay(what === 'egg' ? this.eggs : this.leeks, i, x, y, z, BOWL * Math.max(HIDE, s), tilt); }
}
export const STOOL = [0.96, 0.68, 0.42] as const;

// ─────────────────────────────────────────────────────────── a parasol for a whole tea party
const HUES: readonly Col[] = ['#e9a04a', '#5f8fc0', '#c86a8e', '#7fb06a', '#f0cf6a', '#6a69ab', '#d9704a', '#57a79a', '#e8b3b9', '#8b5a8c'];
export class Parasol {
  readonly u = { value: 0.11 }; readonly mesh: Mesh; private readonly ctx: SceneCtx; /** Its foot. It can be carried. */ readonly at = new Vector3(...AT.umbrella);
  constructor(ctx: SceneCtx, readonly word: number, readonly first: number) {
    this.ctx = ctx; const g = ctx.geo(340), n = 20, T = [0.02, 0.22, 0.40, 0.56, 0.70, 0.82, 0.92, 1.0], R = rng(4);
    // paper in rings and patches, every one another colour: uv = around, out. The shader opens it
    for (let q = 0; q < T.length - 1; q++) for (let i = 0; i < n; i++) { const hue = HUES[(i * 3 + q * 7 + (R() < 0.3 ? 1 : 0)) % HUES.length], c = q === T.length - 2 ? '#f6ecd2' : q === 5 ? '#cf4a34' : hue, s = g.begin({ color: c, kind: 'paper', word: q === 5 ? this.first : this.word, line: 'normal' }); const v = (a: number, t: number): number => { const k = g.v(0, 0, 0, a, t); return k; }, a0 = v(i, T[q]), a1 = v(i + 0.5, T[q]), a2 = v(i + 1, T[q]), b0 = v(i, T[q + 1]), b1 = v(i + 0.5, T[q + 1]), b2 = v(i + 1, T[q + 1]); g.q(b0, b1, a1, a0); g.q(b1, b2, a2, a1); g.q(a0, a1, b1, b0); g.q(a1, a2, b2, b1); g.end(s); }
    const nv = g.nv; void nv; g.rod([0, 0, 0], [0, 3.12, 0], 0.045, { sides: 8, kind: 'wood', color: '#8c5a3c', word: this.word }); g.cyl(0.07, 0.05, 0.16, { sides: 9, kind: 'wood', color: '#33231f', word: this.word }).move(0, 3.02, 0); g.lathe([[0, 0], [0.34, 0], [0.30, 0.12], [0.09, 0.18], [0, 0.18]], { sides: 14, kind: 'stone', color: '#8b8a86', word: this.word }); for (let v = nv; v < g.nv; v++) { g.uvs[v * 2] = -1; g.uvs[v * 2 + 1] = 0; }
    const vert = /* glsl */ `if (uv.x > -.5) { float a = uv.x * ${(TAU / n).toFixed(5)}, t = uv.y, k = uOpen, half_ = abs(fract(uv.x) - .5) * 2.; float th = mix(.135, 1.12, k) * (.93 + .12 * t), L = 2.62 * t, r = sin(th) * L, y = 3.06 - cos(th) * L;
      float pleat = (1. - half_) * (1. - k) * .38 + (1. - half_) * k * .022; r *= 1. - pleat; r += .05 * step(.01, t); wp = vec3(sin(a) * r, y, cos(a) * r) + uFoot; n = normalize(vec3(sin(a) * cos(th), sin(th), cos(a) * cos(th))); wp.x += sin(uTime * 1.1 + wp.z) * .012 * k; } else wp += uFoot;`;
    const o = { uniforms: { uOpen: this.u, uFoot: { value: this.at } }, head: 'uniform float uOpen; uniform vec3 uFoot;', vert };
    this.mesh = ctx.add(g, { material: ctx.own(worldMaterial(o)), depth: ctx.own(depthMaterial(o)) }); this.mesh.frustumCulled = false; this.mesh.name = 'parasol';
  }
  /** Even when it is shut it is not a pole: 0 = as shut as an old umbrella gets. */
  private k = 0; get open(): number { return this.k; } set open(k: number) { this.k = k; this.u.value = 0.11 + 0.89 * k; this.ctx.app.shadows.dirty = true; }
}

// ─────────────────────────────────────────────────────────── things with names
export class Lot {
  readonly of = {} as Record<ThingId | 'post1' | 'post2', Mesh>; private readonly k: Record<string, { q: number; v: number; turn: number; to: number }> = {};
  constructor(readonly ctx: SceneCtx, readonly word: number) {
    const stone = (seed: number, s: V3, c: Col) => (g: Geo): void => { g.group(() => { g.ico(1, 3, { kind: 'stone', color: c, line: 'bold' }).noise(0.13, 1.5, seed).scale(...s).warp((p) => { if (p[1] < -s[1] * 0.62) p[1] = -s[1] * 0.62; }).move(0, s[1] * 0.58, 0); g.ico(1, 2, { kind: 'ground', color: '#7fae6a', line: 'thin' }).noise(0.2, 2.2, seed + 3).scale(s[0] * 0.62, s[1] * 0.22, s[2] * 0.6).move(-s[0] * 0.12, s[1] * 1.42, 0); }, { word }); };
    const make: Record<string, (g: Geo) => void> = {
      stone1: stone(3, [0.72, 0.56, 0.52], '#8d9698'), stone2: stone(8, [0.62, 0.62, 0.5], '#7f8a90'), false: stone(12, [0.66, 0.58, 0.52], '#8f9493'),
      jar: (g) => { g.group(() => { g.lathe([[0, 0], [0.25, 0], [0.42, 0.22], [0.47, 0.48], [0.38, 0.76], [0.25, 0.88], [0.30, 0.98], [0.33, 1.0], [0.29, 1.0], [0.22, 0.90], [0, 0.86]], { kind: 'matte', color: '#9a6a4b', sides: 22, crease: 60 }).tint((x, y, z) => (y > 0.60 + 0.10 * Math.sin(Math.atan2(x, z) * 5) ? '#54707c' : undefined)); }, { word, line: 'bold' }); },
      lantern: (g) => { place(stoneLantern(g, { height: 1.75, word, line: 'bold' }), [0, 0, 0], 0.1); },
      tortoise: (g) => { g.group(() => { g.sphere(1, { seg: 16, kind: 'matte', color: '#6b8f5c' }).scale(0.46, 0.30, 0.40).warp((p) => { if (p[1] < -0.02) p[1] = -0.02; }).move(0, 0.12, 0).tint((x, _y, z) => ((Math.floor((x + 5) * 4.6) + Math.floor((z + 5) * 4.6)) % 2 ? '#587a4c' : undefined)); g.lathe([[0.42, 0.06], [0.50, 0.10], [0.44, 0.15]], { sides: 18, kind: 'matte', color: '#b9a35e' }); g.sphere(1, { seg: 11, kind: 'skin', color: '#a9b978' }).scale(0.13, 0.115, 0.15).move(0.02, 0.23, 0.50); for (const e of [-1, 1]) { g.sphere(0.019, { seg: 7, kind: 'ink', color: INK.sumi, word: CH_ALWAYS }).move(0.02 + e * 0.062, 0.265, 0.62); for (const z of [-0.26, 0.26]) g.sphere(1, { seg: 8, kind: 'skin', color: '#a9b978' }).scale(0.12, 0.07, 0.13).move(e * 0.40, 0.06, z); } }, { word, line: 'bold' }); },
      post1: post, post2: post,
    };
    function post(g: Geo): void { g.group(() => { g.cyl(0.10, 0.09, 0.95, { sides: 10, kind: 'wood', color: '#a8573c', bevel: 0.02 }); g.lathe([[0.06, 0.95], [0.12, 1.0], [0.12, 1.08], [0.05, 1.20], [0, 1.26]], { sides: 12, kind: 'metal', color: '#4d5a55' }); }, { word }); }
    let s = 350; const yaw: Record<string, number> = { stone1: 0.4, stone2: -0.5, false: 0.2, tortoise: 0.45, jar: 0, lantern: 0, post1: 0, post2: 0 };
    for (const id of Object.keys(make) as (ThingId | 'post1' | 'post2')[]) { const g = ctx.geo(s++); make[id](g); const m = ctx.prop(g), t = THINGS.find((x) => x.id === id), [bx, , bz] = AT.bridge, e = id === 'post1' ? -1 : 1, x = t ? t.x : bx + e * (BRIDGE.half + 0.02), z = t ? t.z : bz + BRIDGE.wide + 0.08; m.position.set(x, t?.on ? deck(x) : land(x, z) - 0.02, z); m.rotation.y = yaw[id]; m.name = id; this.of[id] = m; this.k[id] = { q: 0, v: 0, turn: yaw[id], to: yaw[id] }; }
    ctx.onUpdate((dt) => { const h = Math.min(dt, 0.033); for (const id in this.k) { const k = this.k[id], m = this.of[id as ThingId]; if (Math.abs(k.q) + Math.abs(k.v) > 0.002) { k.v += (-k.q * 210 - k.v * 8) * h; k.q += k.v * h; m.scale.set(1 - k.q * 0.45, 1 + k.q, 1 - k.q * 0.45); } else if (k.q) { k.q = k.v = 0; m.scale.setScalar(1); } if (Math.abs(k.to - k.turn) > 0.003) { k.turn += (k.to - k.turn) * (1 - Math.exp(-7 * dt)); m.rotation.y = k.turn; } } });
  }
  at(id: string): Vector3 { return this.of[id as ThingId].position; }
  poke(id: string, k = 1): void { const q = this.k[id]; if (q) q.v -= 2.6 * k; }
  turn(id: string, by: number): void { this.k[id].to += by; }
  hide(id: string, on = true): void { this.of[id as ThingId].visible = !on; }
}

// ─────────────────────────────────────────────────────────── the chest, and what is in it
export class Chest {
  readonly box: Mesh; readonly lid_: Mesh; readonly board: Mesh; readonly glow: Mesh; private u = 0; private l = 0;
  constructor(readonly ctx: SceneCtx, readonly word: number) {
    const wood: Brush = { kind: 'wood', word, color: '#94603c' }, iron: Brush = { kind: 'metal', word, color: '#53575c' }, W = 2.0, D = 1.05, H = 0.68, g = ctx.geo(360);
    g.group(() => { for (const [w, d, x, z] of [[W, 0.09, 0, D / 2 - 0.045], [W, 0.09, 0, -D / 2 + 0.045], [0.09, D - 0.18, -W / 2 + 0.045, 0], [0.09, D - 0.18, W / 2 - 0.045, 0]] as const) g.box(w, H, d, { ...wood, bevel: 0.012 }).move(x, 0, z).shade(0.65, 1); g.box(W - 0.1, 0.05, D - 0.1, { ...wood, color: '#4d3325' }).move(0, 0.02, 0); for (const e of [-1, 1]) for (const z of [-1, 1]) { g.box(0.20, H + 0.02, 0.03, { ...iron, bevel: 0.006 }).move(e * (W / 2 - 0.09), -0.005, z * (D / 2 + 0.006)); g.box(0.03, H + 0.02, 0.20, { ...iron, bevel: 0.006 }).move(e * (W / 2 + 0.006), -0.005, z * (D / 2 - 0.09)); } g.box(W + 0.02, 0.055, D + 0.03, iron).move(0, 0.0, 0); }, { line: 'bold' }); this.box = ctx.prop(g);
    const t = ctx.geo(361); t.group(() => { const n = 8, r = D / 2, cap = (u: number, v: number): V3 => { const a = v * Math.PI; return [(u - 0.5) * W, 0.02 + Math.sin(a) * 0.36, r - Math.cos(a) * r]; }; for (const k of [0, 1]) { void k; } t.sheet(1, n, (u, v) => cap(u, 1 - v), { ...wood, color: '#a56c44' }); t.sheet(1, n, (u, v) => { const p = cap(u, v); return [p[0] * 0.97, p[1] - 0.05, p[2]]; }, { ...wood, color: '#4d3325' }); for (const e of [-1, 1]) { t.poly(Array.from({ length: n + 1 }, (_, i): V3 => cap(e < 0 ? 0 : 1, e < 0 ? 1 - i / n : i / n)), { ...wood, double: true }); t.tube(Array.from({ length: n + 1 }, (_, i): V3 => { const p = cap(e < 0 ? 0.06 : 0.94, i / n); return [p[0], p[1] + 0.012, p[2]]; }), 0.05, { ...iron, sides: 4 }); } t.box(W + 0.02, 0.05, 0.04, iron).move(0, -0.005, D + 0.005); }, { line: 'bold' }); this.lid_ = ctx.prop(t);
    // the board the game was played with, older than the chest
    const b = ctx.geo(362); b.group(() => { b.plate([[-1.55, -0.44], [1.55, -0.44], [1.60, 0.30], [1.30, 0.44], [0, 0.56], [-1.30, 0.44], [-1.60, 0.30]], 0.09, { ...wood, color: '#7f5537', bevel: 0.02 }); for (const e of [-1, 1]) b.sphere(0.055, { ...iron, seg: 8 }).move(e * 1.42, 0.12, 0.05); }, { line: 'bold' }); this.board = ctx.prop(b); this.board.visible = false;
    const q = ctx.geo(363); q.box(W - 0.16, 0.02, D - 0.16, { kind: 'emissive', word, color: '#ffd77a', line: 'thin' }); this.glow = ctx.prop(q, { shadow: false }); this.glow.visible = false; this.up = 0; this.lid = 0;
  }
  /** 0 = under the moss .. 1 = it stands there. */
  get up(): number { return this.u; } set up(k: number) { this.u = k; this.place(); }
  /** 0 = shut .. 1 = open. */
  get lid(): number { return this.l; } set lid(k: number) { this.l = k; this.place(); }
  get y(): number { return -1.35 + 1.42 * this.u; }
  private place(): void { const [x, , z] = AT.chest, y = this.y; this.box.position.set(x, y, z); this.lid_.position.set(x, y + 0.68, z - 0.525); this.lid_.rotation.x = -1.95 * this.l; this.glow.position.set(x, y + 0.40, z); this.box.visible = this.lid_.visible = this.u > 0.01; }
}

// ─────────────────────────────────────────────────────────── small things
export function buildSmall(ctx: SceneCtx, W: { wood: number; soba: number }): { face: { at: V3; yaw: number; lean: number }; stem: V3; owl: Mesh; shoot: Mesh; note: Mesh; stone: Mesh; arrow: Mesh } {
  const g = ctx.geo(370), sg = ctx.geo(369), s = place(signStone(sg, { shape: 'slab', height: 1.55, width: 1.0, word: W.wood, seed: 6, line: 'bold' }), AT.stone, -0.12), f = s.faces.front, stone = ctx.prop(sg); stone.name = 'old stone'; for (const b of s.block) ctx.nav.block(b);
  // the old stem where one closes one's eyes: thicker than anybody's arms, and worn at the height of a forehead
  const [cx, , cz] = AT.count, id = g.newId(); for (let i = 0; i < 13; i++) { const y0 = i * 1.05, r = 0.235 * (1 - i * 0.03); g.lathe([[r * 0.96, y0 + 0.05], [r * 0.93, y0 + 0.5], [r * 0.96, y0 + 0.96], [r * 1.13, y0 + 1.02], [r * 1.10, y0 + 1.07]], { sides: 18, kind: 'matte', color: '#8a9f57', word: W.wood, id, line: 'bold' }).tint((_x, y) => (y - y0 > 0.99 ? '#4f6637' : y - y0 > 0.90 ? '#dfe6b2' : undefined)).move(cx + 0.012 * i * i * 0.4, 0, cz); }
  g.sphere(1, { seg: 16, kind: 'wood', color: '#f0dcab', word: W.wood, line: 'normal' }).scale(0.15, 0.20, 0.05).move(cx - 0.03, 0.80, cz + 0.205);
  // a stone lamp where the path goes on
  const l = place(stoneLantern(g, { height: 1.55, word: W.wood }), [11.0, land(11.0, 1.1), 1.1], -0.2); for (const q of l.lights) ctx.light(q.at, { r: 2.8, color: q.color, word: W.wood });
  // the way back: an arrow on a post, for whoever has seen enough
  const aw = ctx.geo(375); { const [x, , z] = AT.back; aw.cyl(0.045, 0.05, 1.02, { sides: 7, kind: 'wood', color: '#7a5236', word: W.wood }); aw.group(() => { aw.plate([[0.30, -0.13], [0.30, 0.13], [-0.14, 0.13], [-0.36, 0], [-0.14, -0.13]], 0.05, { kind: 'wood', color: '#d9b27c', word: W.wood, line: 'use', bevel: 0.012 }); }, {}).move(0, 0.95, 0.05); ctx.nav.block({ x, z, r: 0.14 }); } const arrow = ctx.prop(aw); arrow.position.set(...AT.back); arrow.name = 'way back';
  ctx.add(g);
  // a bamboo child, in its first coat
  const t = ctx.geo(371); t.group(() => { for (let i = 0; i < 6; i++) { const y = i * 0.13, r = 0.17 * (1 - i * 0.155); t.lathe([[r * 1.02, y], [r * 0.96, y + 0.10], [r * 0.55, y + 0.235], [0, y + 0.25]], { sides: 11, kind: 'straw', color: i % 2 ? '#a87b4c' : '#8f6540' }); t.cone(r * 0.34, 0.16, { sides: 5, kind: 'matte', color: '#7fae5a' }).rotZ(i % 2 ? -0.7 : 0.7).move((i % 2 ? 1 : -1) * r * 0.72, y + 0.15, r * 0.35); } for (const e of [-1, 1]) t.sphere(0.017, { seg: 7, kind: 'ink', color: INK.sumi, word: CH_ALWAYS }).move(e * 0.055, 0.30, 0.150); }, { word: W.wood, line: 'bold' }); const shoot = ctx.prop(t); shoot.position.set(SHOOT[0], land(SHOOT[0], SHOOT[2]), SHOOT[2]);
  // an owl on a broken stem. It is an owl
  const o = ctx.geo(372); o.group(() => { o.sphere(1, { seg: 14, kind: 'cloth', color: '#8d7358' }).scale(0.24, 0.31, 0.21).move(0, 0.30, 0); o.sphere(1, { seg: 12, kind: 'cloth', color: '#e8d9b8' }).scale(0.16, 0.21, 0.08).move(0, 0.25, 0.155); for (const e of [-1, 1]) { o.sphere(1, { seg: 13, kind: 'paper', color: '#f7ecd2' }).scale(0.105, 0.110, 0.04).move(e * 0.088, 0.46, 0.165); o.sphere(1, { seg: 10, kind: 'ink', color: '#e9a62c', word: W.wood }).scale(0.055, 0.058, 0.02).move(e * 0.084, 0.46, 0.20); o.sphere(1, { seg: 8, kind: 'ink', color: INK.sumi, word: CH_ALWAYS }).scale(0.030, 0.034, 0.012).move(e * 0.080, 0.46, 0.218); o.cone(0.05, 0.13, { sides: 5, kind: 'cloth', color: '#6d5742' }).rotZ(-e * 0.45).move(e * 0.13, 0.57, 0.02); } o.cone(0.03, 0.08, { sides: 5, kind: 'matte', color: '#c98f3a' }).rotX(2.6).move(0, 0.43, 0.22); }, { word: W.wood, line: 'bold' }); const owl = ctx.prop(o); owl.position.set(OWL[0], 1.55, OWL[2]);
  const st = ctx.geo(373); st.cyl(0.13, 0.12, 1.55, { sides: 10, kind: 'matte', color: '#7f9a63', word: W.wood }).move(OWL[0], 0, OWL[2]); ctx.add(st);
  // his portrait, by himself. The likeness is better than the spelling
  const n = ctx.geo(374), ink: Brush = { kind: 'ink', color: INK.sumi, word: CH_ALWAYS, line: 'thin' }; n.group(() => { n.box(0.98, 0.86, 0.035, { kind: 'paper', color: '#fbf3df', bevel: 0.01, word: W.wood }).move(0, 0, 0); const ring = (x: number, y: number, rx: number, ry: number, w: number): void => { n.tube(Array.from({ length: 22 }, (_, i): V3 => { const a = (i / 22) * TAU; return [x + Math.sin(a) * rx * (1 + 0.025 * Math.sin(a * 3)), y + Math.cos(a) * ry, 0.045]; }), w, { ...ink, closed: true, sides: 4 }); }, blot = (x: number, y: number, rx: number, ry: number, t = 0, c: Col = INK.sumi): void => { n.sphere(1, { ...ink, color: c, seg: 12 }).scale(rx, ry, 0.006).rotZ(t).move(x, y, 0.045); };
    // brown, with a band across both eyes and a snout: nobody is to take him for a panda
    const wash = (x: number, y: number, rx: number, ry: number, t: number, c: Col, z: number): void => { n.sphere(1, { kind: 'cloth', color: c, word: W.wood, seg: 16, line: 'thin' }).scale(rx, ry, 0.006).rotZ(t).move(x, y, z); };
    for (const e of [-1, 1]) { wash(e * 0.225, 0.600, 0.078, 0.076, 0, '#8a5f3c', 0.030); blot(e * 0.225, 0.600, 0.036, 0.036); wash(e * 0.27, 0.36, 0.085, 0.13, e * 0.5, '#c08a57', 0.030); }
    wash(0, 0.405, 0.300, 0.228, 0, '#b98250', 0.034); for (const e of [-1, 1]) { wash(e * 0.120, 0.425, 0.118, 0.068, -e * 0.42, '#4d3528', 0.039); wash(e * 0.115, 0.535, 0.066, 0.026, e * 0.22, '#f1dcb4', 0.040); } wash(0, 0.440, 0.075, 0.040, 0, '#4d3528', 0.039); wash(0, 0.315, 0.128, 0.088, 0, '#f6e6c6', 0.043);
    for (const e of [-1, 1]) { blot(e * 0.105, 0.430, 0.033, 0.037, 0, '#fffaf0'); n.sphere(1, { ...ink, seg: 9 }).scale(0.016, 0.021, 0.006).move(e * 0.102, 0.428, 0.050); for (const [y0, y1] of [[0.335, 0.375], [0.315, 0.318], [0.295, 0.262]] as const) n.tube([[e * 0.135, y0, 0.051], [e * 0.30, y1, 0.049]], 0.0062, { ...ink, sides: 4 }); } n.sphere(1, { ...ink, seg: 10 }).scale(0.040, 0.027, 0.006).move(0, 0.352, 0.052);
    n.tube([[-0.055, 0.292, 0.052], [-0.03, 0.268, 0.052], [0, 0.292, 0.052], [0.03, 0.268, 0.052], [0.055, 0.292, 0.052]], 0.008, { ...ink, sides: 4 }); ring(0, 0.40, 0.305, 0.235, 0.0105);
    n.poly([[0, 0.62, 0.046], [0.075, 0.69, 0.046], [0.085, 0.76, 0.046], [0.02, 0.815, 0.046], [-0.045, 0.76, 0.046], [-0.05, 0.69, 0.046]], { kind: 'matte', color: '#7fae5a', word: W.wood, line: 'normal', double: true }); }, {}).move(0, 0, 0);
  const note = ctx.prop(n, { shadow: false }); note.position.set(AT.note2[0] - 0.92, 0.36, AT.note2[2] + 0.02); note.scale.setScalar(1.26); /* large: his name is the rule of the whole place */ void smoothstep; void mix;
  return { face: { at: [f.at[0] + f.normal[0] * 0.02, f.at[1] + f.normal[1] * 0.02, f.at[2] + f.normal[2] * 0.02], yaw: Math.atan2(f.normal[0], f.normal[2]), lean: Math.asin(Math.max(-1, Math.min(1, f.normal[1]))) }, stem: [cx, 0.8, cz + 0.2], owl, shoot, note, stone, arrow };
}
