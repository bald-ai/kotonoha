/**
 * Nagi's ferry: seven metres of old cedar, a bench for everybody, an anchor she has never managed to understand, and a sail she never sets.
 * Built with the bow towards +Z; `yaw` turns it like a person. Everything that rides on it asks for a seat: boat.seat(actor, 'bow').
 *
 *   boat.moor([-1.7, 0, 9], Math.PI / 2);
 *   await boat.go(points, { speed: 2.4 });        // along a smooth line through points [x, z]; tap = boat.haste = 3
 *   boat.sail(k)                                  // 0 rolled up, 1 set
 */
import { Quaternion, Vector3, type Mesh, type Object3D } from 'three';
import { audio } from '../audio/index.ts';
import type { Actor } from '../core/actor';
import { angleDiff, damp } from '../core/ease';
import { PIGMENT } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import type { InkGlyphs } from '../ink';
import { ink } from '../ink/app';
import type { Light } from '../core/fx';
import { curve, lerp, mix, rng, smoothstep, type Col, type Geo, type V2, type V3 } from '../kit/geo';

const CEDAR = '#a87c56', DARK = '#6d4d3a', LIGHT = '#c9a27a';
const L0 = -3.55, L1 = 3.85;
/** Half width, edge height and bottom at s = 0 stern .. 1 bow. */
const half = (s: number): number => lerp(0.70, 1.06, smoothstep(0, 0.42, s)) * lerp(1, 0.44, smoothstep(0.62, 1, s) ** 1.4);
const edge = (s: number): number => 0.52 + 0.20 * (1 - smoothstep(0, 0.34, s)) + 0.52 * smoothstep(0.60, 1, s) ** 1.6;
const keel = (s: number): number => -0.24 + 0.16 * (1 - smoothstep(0, 0.2, s)) + 0.62 * smoothstep(0.72, 1, s) ** 1.8;
const zAt = (s: number): number => lerp(L0, L1, s);

/** Seats in the boat's own metres: where the feet are, and which way somebody looks (0 = to the bow). */
export const SEATS = {
  stern: { at: [0, 0.40, -2.72], yaw: 0 }, her: { at: [-0.10, 0.30, -1.25], yaw: 0 }, ka: { at: [-0.50, 0.42, 0.16], yaw: -0.15 }, eh: { at: [0.18, 0.42, 0.10], yaw: 0 }, ru: { at: [0.62, 0.42, 0.16], yaw: 0.12 }, kachi: { at: [0.02, 0.34, 1.40], yaw: 0 },
  gama: { at: [0, 0.12, 2.50], yaw: Math.PI }, crab: { at: [-0.98, 0.62, -0.55], yaw: -Math.PI / 2 }, heron: { at: [0, 0.40, -2.95], yaw: 0 }, floor: { at: [0.30, 0.10, -1.95], yaw: 0.5 }, bow: { at: [0, 0.86, 3.22], yaw: 0 },
} as const satisfies Record<string, { at: V3; yaw: number }>;
export type SeatId = keyof typeof SEATS;

/** Where the lamp hangs: over Nagi's shoulder. It is the one warm light on the water, and it goes wherever the story goes. */
export const LAMP: V3 = [0.42, 2.98, -2.20];

function hull(g: Geo, word: number): void {
  const r = rng(9), T = 0.055;
  g.group(() => {
    const side = (sg: number, inn: number, y0: (s: number) => number, y1: (s: number) => number, color: Col) => g.sheet(22, 3, (u, v) => { const s = sg * inn > 0 ? u : 1 - u, k = y0(s) + (y1(s) - y0(s)) * v, f = (k - keel(s)) / (edge(s) - keel(s)), w = (half(s) - (inn < 0 ? T : 0)) * lerp(0.80, 1, Math.pow(Math.max(0, f), 0.7)); return [sg * w, k, zAt(s)]; }, { color, kind: 'wood' }).tint((_x, y, z) => (y > edge((z - L0) / (L1 - L0)) - 0.17 ? mix(color, DARK, 0.45) : undefined)).shade(0.5, 1);
    for (const sg of [-1, 1]) { side(sg, 1, keel, edge, CEDAR); side(sg, -1, (s) => Math.max(0.02, keel(s) + 0.05), edge, mix(CEDAR, DARK, 0.25)); }
    g.sheet(4, 22, (u, v) => { const s = v, w = half(s) * 0.80; return [lerp(w, -w, u), keel(s), zAt(s)]; }, { color: DARK, kind: 'wood', shade: 0.4 });
    // the bow is a blunt plank that leans forward, the stern a straight board
    for (const [s, dz] of [[1, 0.05], [0, -0.04]] as const) { const w = half(s), k = keel(s), e = edge(s); g.plate([[-w * 0.80, k], [w * 0.80, k], [w, e], [-w, e]], 0.09, { color: mix(CEDAR, DARK, 0.35), kind: 'wood', bevel: 0.01 }).move(0, 0, zAt(s) + dz); }
    // floor boards
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.255; g.sheet(1, 10, (u, v) => { const s = 0.05 + v * 0.80, w = Math.max(0.05, half(s) - T - 0.05), a = x - 0.118, b = x + 0.118; return [Math.max(-w, Math.min(w, lerp(a, b, u))), Math.max(0.05, keel(s) + 0.10), zAt(s)]; }, { color: mix(LIGHT, CEDAR, r()), kind: 'wood', line: 'thin' }).flip(); }
    // gunwales
    for (const sg of [-1, 1]) g.tube(Array.from({ length: 24 }, (_, i) => { const s = i / 23; return [sg * (half(s) + 0.005), edge(s) + 0.02, zAt(s)] as V3; }), 0.055, { sides: 5, color: DARK, kind: 'wood' });
    // benches, the little deck she stands on, and one at the bow
    for (const z of [-1.25, 0.12, 1.36]) { const s = (z - L0) / (L1 - L0), w = half(s) - 0.03; g.box(w * 2, 0.06, 0.34, { color: LIGHT, kind: 'wood', bevel: 0.012 }).move(0, 0.36, z); }
    for (let i = 0; i < 5; i++) { const z = -3.38 + i * 0.25, s = (z - L0) / (L1 - L0); g.box((half(s) - 0.02) * 2, 0.055, 0.225, { color: mix(LIGHT, CEDAR, r()), kind: 'wood', bevel: 0.01, line: 'thin' }).move(0, 0.36, z); }
    for (let i = 0; i < 3; i++) { const z = 3.0 + i * 0.25, s = (z - L0) / (L1 - L0); g.box((half(s) - 0.02) * 2, 0.05, 0.225, { color: mix(LIGHT, CEDAR, r()), kind: 'wood', bevel: 0.01, line: 'thin' }).move(0, edge(s) - 0.16, z); }
    // rowlock at the stern, a bucket, a coil of rope
    g.box(0.10, 0.34, 0.14, { color: DARK, kind: 'wood', bevel: 0.02 }).move(0.62, 0.62, -3.05);
    g.lathe([[0, 0], [0.15, 0], [0.18, 0.26], [0.16, 0.26], [0.13, 0.04]], { sides: 10, color: '#8a6a4c', kind: 'wood' }).move(0.52, 0.42, -2.35);
    // the lamp, on a bent bamboo
    g.tube(curve([[0.60, 0.42, -3.16], [0.67, 1.5, -3.22], [0.67, 2.65, -3.12], [0.58, 3.32, -2.76], [LAMP[0], 3.48, LAMP[2]]], 14), (t) => 0.040 - 0.018 * t, { sides: 6, color: '#8f8a55', kind: 'wood' });
    g.group(() => {
      g.lathe([[0.11, -0.33], [0.25, -0.265], [0.315, -0.10], [0.315, 0.10], [0.25, 0.265], [0.11, 0.33]], { sides: 14, crease: 180, color: PIGMENT.lantern, kind: 'emissive' });
      for (const y of [-0.375, 0.325]) g.cyl(0.125, 0.125, 0.05, { sides: 10, color: '#1b191d', kind: 'wood' }).move(0, y, 0); g.rod([0, 0.37, 0], [0, 0.52, 0], 0.012, { sides: 4, color: '#1b191d', kind: 'wood', line: 'thin' });
    }).at(LAMP);
    for (let i = 0; i < 3; i++) g.tube(curve(Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * 6.283; return [Math.cos(a) * (0.20 - i * 0.02), 0.43 + i * 0.05, Math.sin(a) * (0.20 - i * 0.02)] as V3; }), 14, true), 0.03, { sides: 4, closed: true, color: PIGMENT.straw, kind: 'straw', line: 'thin' }).move(-0.42, 0, -2.45);
  }, { word });
}

/** Mast and yard: below deck until somebody needs them. Foot at the origin. */
function mast(g: Geo, word: number): void {
  g.group(() => {
    g.cyl(0.075, 0.05, 5.0, { sides: 8, color: CEDAR, kind: 'wood', rings: 3 });
    g.rod([0.07, 4.57, -1.91], [0.07, 4.75, 1.89], 0.045, { color: DARK, kind: 'wood' });
    for (const z of [-3.3, 3.5]) g.rod([0, 4.95, 0], [0, edge((z - L0) / (L1 - L0)) - 0.03, z - 0.86], 0.011, { sides: 3, color: DARK, kind: 'straw', line: 'thin' });
  }, { word });
}

const v = new Vector3();

export class Boat {
  readonly pos = new Vector3(); yaw = 0;
  /** Metres per second now, and how much faster than asked (tapping hurries Nagi). */
  speed = 0; haste = 1;
  /** Height of the water under it: the turtle lifts this. */
  lift = 0; pitch = 0; roll = 0;
  readonly hull: Mesh; readonly cloth: Mesh; readonly mast: Mesh; private up = 0;
  private readonly riders = new Map<SeatId, Actor>(); private readonly crew: { who: Actor; seat: { readonly at: V3; readonly yaw: number } }[] = [];
  private readonly letters: InkGlyphs; private readonly n0: number; private k = 0;
  private t = 0; private rock = 0; private rockV = 0; private dip = 0; private dipV = 0;
  readonly quat = new Quaternion(); private readonly light: Light; readonly lamp = new Vector3();
  /** Set while it follows something else (the turtle). */
  carrier: ((p: Vector3) => void) | null = null;

  constructor(readonly ctx: SceneCtx, word: number, group: Object3D | null = null) {
    this.light = ctx.light([0, 3, 0], { r: 3.6, color: '#ffb04e', word });
    const g = ctx.geo(31); hull(g, word); this.hull = ctx.prop(g, { shadow: false }); this.hull.name = 'ferry';
    const m = ctx.geo(33); mast(m, word); this.mast = ctx.prop(m, { shadow: false }); this.mast.name = 'mast';
    // The sail hangs from y = 0 downwards; rolled up it is a thick sausage on the yard.
    const s = ctx.geo(32), W = 3.3, H = 3.55;
    s.group(() => {
      for (const sd of [1, -1]) s.sheet(10, 12, (a, b) => { const u = sd > 0 ? a : 1 - a, y = -b * H, belly = Math.sin(u * Math.PI) * Math.sin(Math.min(1, b * 1.15) * Math.PI * 0.62) * 0.32; return [-belly - sd * 0.006, y + 0.03 * Math.sin(u * 9) * b, (u - 0.5) * W * (1 - 0.05 * b) + 0.85]; }, { color: '#e9dcbd', kind: 'cloth', sway: 0.05 }).tint((_x, y, z) => { const p = Math.floor((z + 1.2) / 1.05) + Math.floor(-y / 1.2) * 3; return p % 5 === 2 ? '#d9c39a' : p % 7 === 3 ? '#dfd0ae' : undefined; });
      for (let i = 1; i < 4; i++) s.rod([-0.30 * Math.sin((i / 4) * 2) - 0.02, (-H * i) / 4, -0.72], [-0.30 * Math.sin((i / 4) * 2) - 0.02, (-H * i) / 4 + 0.02, 2.42], 0.022, { sides: 4, color: DARK, kind: 'wood', line: 'thin' });
    }, { word });
    this.cloth = ctx.prop(s, { shadow: false }); this.cloth.name = 'sail';
    if (group) { group.add(this.hull, this.cloth); }
    // painted in the days when they still wrote together (src/lang/letter.ts, line 2); two columns, read from the right
    this.letters = ink.signs(ctx, 12, { big: false }); this.n0 = 0;
    for (const c of '山は高い。川は大きい。') this.letters.add(c, { position: [0, -50, 0], size: 0.5, opacity: 0, style: 'ink', wet: 0 });
    this.sail(0);
    ctx.onUpdate((dt) => this.update(dt));
  }
  moor(at: V3, yaw: number): void { this.stop(); this.pos.set(at[0], at[1], at[2]); this.yaw = yaw; this.speed = 0; }
  seat(a: Actor, id: SeatId): void { this.riders.set(id, a); this.muster(); a.nav = null; a.stop(); }
  unseat(id: SeatId): Actor | null { const a = this.riders.get(id) ?? null; this.riders.delete(id); this.muster(); return a; }
  private muster(): void { this.crew.length = 0; for (const [id, who] of this.riders) this.crew.push({ who, seat: SEATS[id] }); }
  who(id: SeatId): Actor | null { return this.riders.get(id) ?? null; }
  /** World position of a point given in the boat's metres. */
  point(x: number, y: number, z: number, out: Vector3): Vector3 { return out.set(x, y, z).applyQuaternion(this.quat).add(this.hull.position); }
  /** A bump: somebody jumps in, the turtle wakes. */
  bump(roll = 0.12, down = 0.1): void { this.rockV += roll * 5; this.dipV -= down * 5; }
  /** The first third of k puts up the mast, the rest lets down the sail. */
  sail(k: number): void { this.up = Math.min(1, k * 3); this.k = Math.max(0, (k - 0.33) / 0.67); }
  get sailing(): number { return this.k; }

  // ---------------------------------------------------------------- on its way

  private path: { p: V3[]; len: Float32Array; at: number; v: number; brake: number; done: (ok: boolean) => void } | null = null;
  /** Follows a smooth line through points [x, z]. Resolves on arrival (false when something else took over). */
  go(points: readonly V2[], o: { speed?: number; /** how late it slows down: .55 glides in, 1.2 arrives */ brake?: number } = {}): Promise<boolean> {
    this.stop();
    const c = curve([[this.pos.x, 0, this.pos.z], ...points.map((p) => [p[0], 0, p[1]] as V3)], Math.max(24, points.length * 16)), len = new Float32Array(c.length); for (let i = 1; i < c.length; i++) len[i] = len[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][2] - c[i - 1][2]);
    return new Promise((done) => { this.path = { p: c, len, at: 0, v: o.speed ?? 2.2, brake: o.brake ?? 0.55, done }; });
  }
  stop(): void { const p = this.path; this.path = null; p?.done(false); }
  get moving(): boolean { return this.path !== null; }
  private along(p: NonNullable<Boat['path']>, d: number, out: Vector3): Vector3 { let i = 1; while (i < p.len.length - 1 && p.len[i] < d) i++; const a = p.p[i - 1], b = p.p[i], k = Math.max(0, Math.min(1, (d - p.len[i - 1]) / Math.max(1e-5, p.len[i] - p.len[i - 1]))); return out.set(lerp(a[0], b[0], k), 0, lerp(a[2], b[2], k)); }

  private update(dt: number): void {
    this.t += dt; const { t } = this, p = this.path;
    if (p) {
      const L = p.len[p.len.length - 1], left = L - p.at, want = p.v * this.haste * Math.min(1, 0.22 + left * p.brake);
      this.speed = damp(this.speed, want, 2.6, dt); p.at = Math.min(L, p.at + this.speed * dt);
      this.along(p, p.at, v); this.pos.x = v.x; this.pos.z = v.z; const x = v.x, z = v.z; this.along(p, Math.min(L, p.at + 0.9), v);
      if (left > 0.25) { const to = Math.atan2(v.x - x, v.z - z), d = angleDiff(this.yaw, to); this.yaw += d * (1 - Math.exp(-(2.4 + this.speed * 0.55) * dt)); this.roll = damp(this.roll, Math.max(-0.10, Math.min(0.10, d * 0.16)), 3, dt); }
      if (left < 0.02) { this.path = null; p.done(true); }
    } else { this.speed = damp(this.speed, 0, 3, dt); this.roll = damp(this.roll, 0, 2, dt); }
    this.carrier?.(this.pos);
    // rocks like something that floats
    this.rockV += (-this.rock * 22 - this.rockV * 1.7) * dt; this.rock += this.rockV * dt; this.dipV += (-this.dip * 26 - this.dipV * 2.4) * dt; this.dip += this.dipV * dt;
    const calm = this.carrier ? 0.25 : 1, h = this.hull;
    h.position.set(this.pos.x, this.pos.y + this.lift + this.dip * calm + Math.sin(t * 1.15) * 0.022 * calm, this.pos.z); h.rotation.set(Math.sin(t * 0.93 + 1) * 0.008 * calm - this.speed * 0.006 + this.pitch, this.yaw, this.roll + this.rock * calm + Math.sin(t * 0.81) * 0.014 * calm);
    this.quat.setFromEuler(h.rotation); this.point(LAMP[0], LAMP[1], LAMP[2], this.lamp); this.light.move(this.lamp.x, this.lamp.y, this.lamp.z); this.light.power = 1 + 0.03 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
    const on = this.up > 0.01; this.mast.visible = this.cloth.visible = on; if (on) { const m = this.mast; this.point(0, 0.05, 0.86, m.position); m.rotation.copy(h.rotation); m.scale.y = Math.max(0.02, this.up); }
    const s = this.cloth, roll = 1 - this.k; this.point(0.07, 0.05 + 4.65 * this.up, 0, s.position); s.rotation.copy(h.rotation); s.scale.set(1 + roll * 0.25, Math.max(0.055, this.k), 1);
    this.write();
    for (let i = 0; i < this.crew.length; i++) { const r = this.crew[i], q = r.seat; this.point(q.at[0], q.at[1], q.at[2], v); r.who.pos.copy(v); r.who.yaw = this.yaw + q.yaw; }
  }
  /** The letters move with the cloth. They face -X of the boat, that is the viewer when it heads to the right. */
  private write(): void {
    const n = this.letters, on = this.k > 0.25; if (!on && !this.shown) return; this.shown = on;
    qy.setFromAxisAngle(up, -Math.PI / 2); q.copy(this.quat).multiply(qy); Q[0] = q.x; Q[1] = q.y; Q[2] = q.z; Q[3] = q.w;
    const S = 0.50;
    for (let i = 0; i < 11; i++) { const col = i < 5 ? 0 : 1, row = i < 5 ? i : i - 5, mark = i === 4 || i === 10, y = -(0.42 + row * S * 1.05) * this.k, z = (col ? 0.18 : 1.42) + (mark ? 0.16 : 0), b = Math.sin(Math.min(1, (-y / 3.55) * 1.15) * Math.PI * 0.62) * 0.30 * Math.sin(((z - 0.85) / 3.3 + 0.5) * Math.PI);
      this.point(0.07 - b - 0.045, 4.70 + y + (mark ? 0.10 : 0), z, v); P[0] = v.x; P[1] = v.y; P[2] = v.z; n.place(this.n0 + i, P, Q, mark ? S * 0.8 : S); n.setOpacity(this.n0 + i, on ? Math.min(0.86, (this.k - 0.25) * 1.6) : 0); }
  }
  private shown = true;
}
const qy = new Quaternion(), q = new Quaternion(), up = new Vector3(0, 1, 0), Q: [number, number, number, number] = [0, 0, 0, 1], P: [number, number, number] = [0, 0, 0];
void audio;
