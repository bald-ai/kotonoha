/**
 * II-F: what is there besides the sky. A raft with a bamboo tube as thick as a tree, five sounds that drift by, boats full of people who look up,
 * and a bank for two. Numbers: a2f.plan.ts.
 */
import { Group, Quaternion, Vector3, type InstancedMesh, type Mesh } from 'three';
import { PIGMENT as P } from '../core/look-palette';
import { damp } from '../core/ease';
import { worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import type { InkGlyphs } from '../ink';
import { CH_ALWAYS, curve, fbm2, lerp, mix, rng, smoothstep, TAU, type Geo, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { guest } from './a2s3.crowd';
import { AT, BANK, BOATS, DECK } from './a2f.plan';

const CEDAR = '#a87c56', DARK = '#6b4a38', LIGHT = '#cda97c';

// ---------------------------------------------------------------- the tube

/** The tube on its feet, origin at the foot. Two square holes side by side, three round ones below: two sounds belong to the left picture, one to the right. */
function tube(g: Geo, word: number): void {
  g.group(() => {
    // a culm of bamboo nobody could put his arms round
    const R = 0.50, pr: [number, number][] = [[0, 0], [R + 0.03, 0]]; for (const y of [0.92, 1.98, 2.96]) pr.push([R, y - 0.10], [R + 0.035, y - 0.03], [R + 0.055, y], [R + 0.01, y + 0.045], [R - 0.012, y + 0.10]); pr.push([R - 0.02, 3.45], [R - 0.10, 3.45], [R - 0.12, 2.9], [0, 2.9]);
    g.lathe(pr, { sides: 20, color: '#9db35c', kind: 'wood', line: 'bold', crease: 40 }).tint((x, y, z) => { const q = Math.hypot(x, z); return q < R - 0.05 && y > 2.85 ? '#2b2a22' : [0.92, 1.98, 2.96].some((n) => Math.abs(y - n) < 0.05) ? '#d9cf97' : fbm2(Math.atan2(z, x) * 2, y * 0.7, 2, 3) > 0.14 ? '#8aa550' : undefined; }).shade(0.7, 1);
    // rope, and the red and white cloth of a feast
    for (const [y, c, q] of [[0.55, P.straw, 0.05], [0.66, P.straw, 0.05], [2.72, '#d2452f', 0.085], [2.56, '#f3ead6', 0.085], [2.40, '#d2452f', 0.085]] as const) g.lathe([[R + 0.012, y - q], [R + 0.06, y - q * 0.6], [R + 0.06, y + q * 0.6], [R + 0.012, y + q]], { sides: 18, color: c, kind: q > 0.06 ? 'cloth' : 'straw', line: 'normal' });
    for (const a of [2.5, 3.9, 5.3]) g.rod([Math.cos(a) * 0.52, 1.15, Math.sin(a) * 0.52], [Math.cos(a) * 1.25, 0, Math.sin(a) * 1.05], 0.07, { color: DARK, kind: 'wood', sides: 6 });
    // the board
    const z = 0.60; g.group(() => {
      for (let i = 0; i < 3; i++) g.box(0.70, 1.92 + (i === 1 ? 0.10 : 0), 0.09, { color: ['#e6c898', '#edd3a6', '#dfbd8b'][i], kind: 'wood', bevel: 0.02, line: 'normal' }).move((i - 1) * 0.705, 0.72 - (i === 1 ? 0.05 : 0), 0); for (const y of [0.90, 2.50]) g.box(2.20, 0.09, 0.05, { color: DARK, kind: 'wood', bevel: 0.01 }).move(0, y, -0.06);
      const frame = (x: number, y: number, h: number) => { for (const [dx, dy, w, k] of [[0, h, h * 2 + 0.09, 0.09], [0, -h, h * 2 + 0.09, 0.09], [h, 0, 0.09, h * 2], [-h, 0, 0.09, h * 2]] as const) g.box(w, k, 0.10, { color: '#2e2623', kind: 'wood', bevel: 0.012, line: 'normal' }).move(x + dx, y + dy - k / 2, 0.085); g.box(h * 2, h * 2, 0.02, { color: '#efe4cb', kind: 'paper', line: 'thin' }).move(x, y - h, 0.045); };
      frame(-0.45, 2.02, 0.37); frame(0.45, 2.02, 0.37);
      for (const x of KX) { g.lathe([[0.175, -0.03], [0.255, -0.03], [0.262, 0.05], [0.235, 0.075], [0.19, 0.06]], { sides: 22, color: '#2e2623', kind: 'wood', line: 'normal' }).rotX(Math.PI / 2).move(x, 1.12, 0.055); g.cyl(0.20, 0.20, 0.02, { sides: 18, color: '#efe4cb', kind: 'paper', line: 'thin' }).rotX(Math.PI / 2).move(x, 1.12, 0.05); }
      // which sound belongs to which picture: two cords to the left one, one to the right
      for (const [a, b] of [[KX[0], -0.58], [KX[1], -0.32], [KX[2], 0.45]] as const) g.tube([[a, 1.37, 0.07], [lerp(a, b, 0.5), 1.49, 0.085], [b, 1.61, 0.07]], 0.016, { sides: 5, color: '#c8412c', kind: 'cloth', line: 'thin' });
    }, {}).move(0, 0, z);
  }, { word });
}
/** Two passengers from the garden, in a crate that says how many. Middle of its board: [x, y, z]. */
export const CRATE = [-0.62, 8.8] as const;
export const crateFace = (): V3 => [CRATE[0], bankY(CRATE[0], CRATE[1]) + 0.28, CRATE[1] + 0.485];
/** Gama's lantern: the same one as at his gate. */
export const lanternFace = (): V3 => [PICNIC[0] + 0.72, bankY(PICNIC[0], PICNIC[1]) + 0.30, PICNIC[1] + 0.65 + 0.235];
/** The stand with the dumplings, and the jar beside it. */
export const PICNIC = [2.85, 8.35] as const;
/** Where the three round holes sit, across the board. */
export const KX = [-0.74, -0.16, 0.45] as const;

function deck(g: Geo, word: number): void {
  const r = rng(5); g.group(() => {
    for (let i = 0; i < 9; i++) { const z = -1.52 + i * 0.38, l = 2.95 + r.range(-0.18, 0.16); g.rod([-l, 0.20, z], [l + r.range(-0.1, 0.1), 0.20, z], 0.20 + r.range(-0.012, 0.012), { sides: 10, color: mix(CEDAR, LIGHT, r()), kind: 'wood', line: 'normal' }); for (const s of [-1, 1]) g.rod([s * (l - 0.01), 0.20, z], [s * (l + 0.015), 0.20, z], 0.165, { sides: 10, color: '#e2c598', kind: 'wood', line: 'thin' }); }
    for (const x of [-2.35, 0.15, 2.35]) { g.beam([x, 0.42, -1.75], [x, 0.42, 1.75], 0.15, 0.07, { color: DARK, kind: 'wood', bevel: 0.015 }); for (let i = 0; i < 9; i += 2) g.lathe([[0.215, -0.05], [0.24, 0], [0.215, 0.05]], { sides: 9, color: P.straw, kind: 'straw', line: 'thin' }).rotZ(Math.PI / 2).move(x, 0.20, -1.52 + i * 0.38); }
    // in case it goes wrong: a bucket, a ladle, a box of sand
    g.lathe([[0, 0], [0.24, 0], [0.29, 0.40], [0.255, 0.40], [0.22, 0.30], [0, 0.30]], { sides: 14, color: '#b98b5e', kind: 'wood', line: 'normal' }).tint((x, y, z) => (y > 0.28 && y < 0.33 && Math.hypot(x, z) < 0.23 ? '#5f8fb5' : undefined)).move(2.20, 0.40, 0.95); g.lathe([[0.292, 0.30], [0.305, 0.27], [0.27, 0.24]], { sides: 14, color: DARK, kind: 'wood' }).move(2.20, 0.40, 0.95); g.rod([2.28, 0.70, 0.95], [2.62, 1.22, 0.80], 0.022, { sides: 5, color: LIGHT, kind: 'wood', line: 'thin' });
    g.box(0.62, 0.30, 0.46, { color: DARK, kind: 'wood', bevel: 0.02 }).move(2.28, 0.40, -0.55); g.sheet(6, 4, (u, v) => [2.28 + (u - 0.5) * 0.52, 0.70 + 0.09 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI), -0.55 + (0.5 - v) * 0.36], { color: '#d9c493', kind: 'ground', line: 'thin' });
    // a pole with the lantern of the raft
    g.rod([-2.62, 0.3, -1.25], [-2.70, 2.75, -1.25], 0.045, { sides: 6, color: DARK, kind: 'wood' }); g.rod([-2.70, 2.68, -1.25], [-2.24, 2.76, -1.22], 0.028, { sides: 5, color: DARK, kind: 'wood', line: 'thin' }); g.lathe([[0.07, 0], [0.15, 0.05], [0.185, 0.20], [0.15, 0.35], [0.07, 0.40]], { sides: 12, color: '#ffca73', kind: 'emissive', line: 'normal' }).move(-2.24, 2.28, -1.22); for (const y of [2.255, 2.665]) g.cyl(0.075, 0.075, 0.035, { sides: 10, color: '#2a2024', line: 'thin' }).move(-2.24, y, -1.22);
  }, { word });
}

/** A match as long as three frogs. */
function match(g: Geo, word: number): void { g.group(() => { g.rod([-1.15, 0, 0], [0.95, 0, 0], 0.052, { sides: 7, color: '#e6cf9f', kind: 'wood', line: 'normal' }); g.sphere(0.125, { seg: 11, color: '#c23a28', kind: 'matte', line: 'normal' }).scale(1.45, 1, 1).move(1.02, 0, 0); }, { word }); }
/** What comes out of the tube when the word is not finished: a flower of paper on a wire. */
function paperFlower(g: Geo, part: 'wire' | 'head'): void {
  if (part === 'wire') { g.group(() => { g.tube([[0, -0.9, 0], [0.01, 0, 0], [0, 0.55, 0]], 0.022, { sides: 5, color: '#5d6b4a', kind: 'metal' }); }, { word: CH_ALWAYS }); return; }
  g.group(() => { // it is cut out of paper and shows us its face, also when it hangs
    g.tube([[0, 0, 0], [0.02, 0.25, 0], [0, 0.46, 0]], 0.020, { sides: 5, color: '#5d6b4a' }); for (const [n, l0, w0, z, turn] of [[8, 0.42, 0.155, 0.02, 0], [8, 0.27, 0.11, 0.05, 0.39]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * TAU + turn, c = Math.cos(a), q = Math.sin(a); g.sheet(3, 3, (u, v) => { const w = (0.02 + w0 * Math.sin(Math.min(1, v * 0.86 + 0.12) * Math.PI)) * (u - 0.5) * 2, l = 0.05 + v * l0; return [c * l - q * w, 0.52 + q * l + c * w, z + 0.05 * v - 0.03 * Math.abs(u - 0.5)]; }, { double: true, color: (i + (turn ? 1 : 0)) % 2 ? '#e2839a' : '#f3b0ba', kind: 'paper', line: 'normal' }); }
    g.sphere(0.075, { seg: 9, color: '#f0c33f', kind: 'paper' }).scale(1, 1, 0.5).move(0, 0.52, 0.09); for (const s of [-1, 1]) g.sheet(3, 2, (u, v) => [s * (0.02 + 0.26 * u), 0.14 + 0.10 * Math.sin(u * 3) + (v - 0.5) * 0.14 * Math.sin(u * 3), 0.02], { double: true, color: '#7d9a55', kind: 'paper', line: 'thin' }); }, { word: CH_ALWAYS });
}

/** The raft and all that belongs to the big one. */
export class Tube {
  readonly root = new Group(); readonly raft: Mesh; readonly barrel: Mesh; readonly match: Mesh; readonly solids: Mesh[];
  private readonly wire = new Group(); private readonly tip = new Group(); private t = 0; private rock = 0; private rv = 0; private shakeV = 0; private shakeN = 0;
  /** 0 .. 1: the paper flower is out. */
  out = 0; private outN = 0; /** 0 .. 1: it hangs its head */ droop = 0; private droopN = 0;
  /** It has something inside that wants to get out. */
  hum = 0;
  constructor(ctx: SceneCtx, word: number, at: V3 = AT.raft, sc = 1) {
    const { root } = this; root.position.set(at[0], 0, at[2]); root.scale.setScalar(sc); const prop = (seed: number, fn: (g: Geo) => void): Mesh => { const g = ctx.geo(seed); fn(g); const m = ctx.prop(g, { shadow: false }); return m; };
    this.raft = prop(81, (g) => deck(g, word)); this.barrel = prop(82, (g) => tube(g, word)); this.match = prop(83, (g) => match(g, word)); const w = prop(84, (g) => paperFlower(g, 'wire')), h = prop(85, (g) => paperFlower(g, 'head')); this.raft.parent!.add(root); root.add(this.raft, this.barrel, this.wire); // the engine keeps track of whatever stands under its own group of moving things
    this.barrel.position.set(AT.tube[0] - AT.raft[0], DECK, AT.tube[2] - AT.raft[2]); this.wire.position.set(this.barrel.position.x + 0.12, DECK + 3.25, this.barrel.position.z + 0.1); this.wire.add(w, this.tip); this.tip.position.set(0, 0.55, 0); this.tip.add(h); this.solids = [this.raft, this.barrel]; ctx.onUpdate((dt) => this.update(dt));
  }
  /** Somebody jumps, or it coughs. */
  bump(roll = 0.05): void { this.rv += roll * 5; }
  shake(k = 1): void { this.shakeV += k * 5; }
  private update(dt: number): void {
    const t = (this.t += dt), h = Math.min(dt, 0.033); this.rv += (-this.rock * 24 - this.rv * 1.9) * h; this.rock += this.rv * h; this.shakeV += (-this.shakeN * 420 - this.shakeV * 11) * h; this.shakeN += this.shakeV * h;
    this.root.position.y = 0.02 * Math.sin(t * 1.1); this.root.rotation.z = this.rock + 0.006 * Math.sin(t * 0.8); this.root.rotation.x = 0.005 * Math.sin(t * 0.93 + 1); const b = this.barrel, k = this.hum; b.scale.set(1 - this.shakeN * 0.5 + k * 0.006 * Math.sin(t * 61), 1 + this.shakeN, 1 - this.shakeN * 0.5 + k * 0.006 * Math.sin(t * 57)); b.rotation.z = k * 0.008 * Math.sin(t * 49);
    this.outN = damp(this.outN, this.out, 7, dt); this.droopN = damp(this.droopN, this.droop, 3.2, dt); this.wire.visible = this.outN > 0.02; const d = this.droopN; this.wire.scale.setScalar(Math.max(0.02, this.outN)); this.wire.rotation.z = -0.62 * d + 0.05 * Math.sin(t * 2.1) * d; this.tip.rotation.z = -1.75 * d + 0.12 * Math.sin(t * 2.1 + 0.6) * d;
  }
}

// ---------------------------------------------------------------- five sounds on the water

/** The glyph sheet's places, written directly. */
/** Where a sign goes: x, y, z, size, and no turn. */
const SPOT = new Float32Array([0, 0, 0, 0, 0, 0, 0, 1]);
/** Round paper lanterns with one sign on each. They drift beside the raft, and hop into a hole when she wants them there. */
export class Sounds {
  readonly at: Vector3[] = []; private readonly from: Vector3[] = []; private readonly home: Vector3[] = []; private readonly k: Float32Array; private readonly on: (number | null)[]; readonly lit: Float32Array; private readonly litN: Float32Array; readonly mesh: InstancedMesh; private t = 0; private readonly first: number;
  /** Which hole each one sits in, or null. */
  constructor(private readonly ctx: SceneCtx, readonly text: string, private readonly signs: InkGlyphs, homes: readonly V3[], private readonly holes: readonly V3[], private readonly shine: (i: number, x: number, y: number, z: number, k: number) => void) {
    const g = ctx.geo(86), n = [...text].length; g.group(() => { g.lathe([[0.05, -0.27], [0.13, -0.26], [0.225, -0.16], [0.255, 0], [0.225, 0.16], [0.13, 0.26], [0.05, 0.27]], { sides: 16, color: '#ffd68c', kind: 'emissive', line: 'normal' }).scale(1, 1, 0.62); for (const s of [-1, 1]) g.cyl(0.10, 0.10, 0.045, { sides: 12, color: '#2a2024', kind: 'wood', line: 'thin' }).scale(1, 1, 0.7).move(0, s * 0.275 - 0.022, 0); }, { word: CH_ALWAYS });
    this.mesh = ctx.instances(g, Array.from({ length: n }, () => ({ at: [0, -80, 0] as V3 })), { shadow: false, live: true }); this.mesh.frustumCulled = false; this.k = new Float32Array(n).fill(1); this.lit = new Float32Array(n).fill(0.6); this.litN = new Float32Array(n); this.on = Array.from({ length: n }, () => null); this.first = signs.count;
    [...text].forEach((c, i) => { this.home.push(new Vector3(...homes[i])); this.at.push(new Vector3(...homes[i])); this.from.push(new Vector3()); signs.add(c, { position: homes[i], size: 0.37, style: 'ink', wet: 0.2 }); }); ctx.onUpdate((dt) => this.update(dt));
  }
  hole(i: number): number | null { return this.on[i]; }
  inHole(h: number): number { return this.on.indexOf(h); }
  /** Into hole h, or back onto the water (null). */
  put(i: number, h: number | null, now = false): void { this.on[i] = h; this.from[i].copy(this.at[i]); this.k[i] = now ? 1 : 0; }
  /** Two drops, and it is another sound. */
  change(i: number, c: string): void { this.signs.setChar(this.first + i, c); }
  size = 1; private turn = 0; private far = 0; private farN = 0;
  /** Not needed yet: they lie out of the picture, to the right. */
  away(on: boolean): void { this.far = on ? 1 : 0; this.farN = this.far; }
  /** Here they come, five lights on the water. */
  arrive(): void { this.farN = Math.max(this.farN, 0.999); this.far = 0; }
  private update(dt: number): void {
    this.t += dt; const m = this.mesh.instanceMatrix.array as Float32Array, t = this.t, soft = 1 - Math.exp(-5 * dt), n = this.at.length; this.turn = (this.turn + 1) % n; if (this.farN !== this.far) { this.farN += (this.far - this.farN) * (1 - Math.exp(-dt * 2.6)); if (Math.abs(this.farN - this.far) < 0.002) this.farN = this.far; }
    for (let i = 0; i < n; i++) {
      const h = this.on[i], a = this.at[i]; this.k[i] = Math.min(1, this.k[i] + dt / 0.62); this.litN[i] += (this.lit[i] - this.litN[i]) * soft; const u = this.k[i], e = u * u * (3 - 2 * u), q = this.home[i]; let x = q.x + 0.12 * Math.sin(t * 0.4 + i * 2) + this.farN * (9.5 + i * 1.3), y = q.y + 0.045 * Math.sin(t * 1.3 + i * 1.7), z = q.z + 0.06 * Math.sin(t * 0.5 + i), s = 1;
      if (h !== null) { const p = this.holes[h]; x = p[0]; y = p[1]; z = p[2]; s = 0.86; }
      if (u < 1) { const f = this.from[i]; x = f.x + (x - f.x) * e; y = f.y + (y - f.y) * e + Math.sin(u * Math.PI) * 0.75; z = f.z + (z - f.z) * e + Math.sin(u * Math.PI) * 0.25; } a.x = x; a.y = y; a.z = z; s *= h === null && this.farN > 0.98 ? 0 : this.size; const o = i * 16; m[o] = m[o + 5] = m[o + 10] = Math.max(0.001, s); m[o + 12] = x; m[o + 13] = s > 0.02 ? y : -80; m[o + 14] = z;
      SPOT[0] = x; SPOT[1] = s > 0.1 ? y : -80; SPOT[2] = z + 0.185 * s; SPOT[3] = 0.36 * s; this.signs.put(this.first + i, SPOT); if (u < 1 || i === this.turn) this.shine(i, x, y, z, s > 0.1 ? this.litN[i] * (h === null || u < 0.5 ? 1 : 0.001) : 0); // one light a frame is enough while they only bob
    }
  }
}

// ---------------------------------------------------------------- everybody

const VERT = /* glsl */ `
{ float bf = floor(uv.x + .001), me = fract(uv.x + .001) * 8., part = floor(uv.y + .5); vec4 B = uBoat[int(bf)]; float t = uTime, ph = me * 2.1 + bf * 1.7;
  if (part < 5.5) { float up = uCheer.x; wp.y += up * abs(sin(t * 5.4 + ph)) * .17 + .012 * sin(t * 1.4 + ph); if (part > 1.5 && part < 2.5) { wp.y += up * (.46 + .16 * sin(t * 9. + ph)) + uCheer.y * .30; wp.z += -.10 * up; } if (part > .5 && part < 3.5) wp.x += .03 * sin(t * .7 + ph) * (1. - up); }
  float q = B.w * (.022 * sin(t * .92 + bf * 2.) + .05 * uCheer.x * sin(t * 2.7 + bf * 3.)); wp.y += (wp.x - B.x) * q + B.w * .035 * sin(t * 1.1 + bf * 1.3); }`;
export interface Light { x: number; y: number; z: number }
/** Six punts, and some people who came too late for a boat. Everybody looks up. One draw call. */
export class Everybody {
  readonly mesh: Mesh; readonly lights: Light[] = []; private readonly cheer = new Float32Array(4); /** 0 .. 1: jump and shout */ joy = 0; /** paws up in front of the mouth */ awe = 0;
  constructor(ctx: SceneCtx, word: number, late: readonly (readonly [number, number, number, number])[]) {
    const g = ctx.geo(87), r = rng(23), B = new Float32Array(32), mark = (v0: number, b: number, part: number): void => { for (let i = v0; i < g.nv; i++) { g.uvs[i * 2] = b; g.uvs[i * 2 + 1] = part; } };
    BOATS.forEach(([x, z, yaw, n], b) => {
      B.set([x, z, yaw, 1], b * 4); const v0 = g.nv, c = Math.cos(yaw), s = Math.sin(yaw);
      g.group(() => { g.sheet(12, 5, (u, v) => { const l = (u - 0.5) * 4.6, w = 0.62 * Math.pow(Math.sin(Math.min(1, 0.16 + 0.84 * Math.min(1, (1 - Math.abs(u - 0.5) * 2) * 2.2)) * Math.PI * 0.5), 0.8), a = (v - 0.5) * 2; return [a * w * (1 - 0.12 * (1 - Math.abs(a))), 0.36 + 0.24 * Math.pow(Math.abs(u - 0.5) * 2, 3) - 0.40 * (1 - Math.abs(a) ** 3), l]; }, { double: true, color: b % 2 ? '#8a6248' : '#9b7250', kind: 'wood', line: 'normal' }).flip(); for (const q of [-1.2, 0, 1.2]) g.box(1.12, 0.05, 0.26, { color: LIGHT, kind: 'wood', line: 'thin' }).move(0, 0.24, q); g.rod([0.45, 0.3, -2.1], [0.75, 0.52, 1.6], 0.028, { sides: 5, color: DARK, kind: 'wood', line: 'thin' }); }, { word }).rotY(yaw).move(x, 0, z); mark(v0, b, 6);
      for (let i = 0; i < n; i++) { const l = (i - (n - 1) / 2) * 1.35, px = x + s * l, pz = z + c * l, k = r.range(0.80, 0.98), kind = (b * 2 + i * 3) % 5; g.group(() => guest(g, word, kind, b + i / 8)).scale(k).move(px, 0.42, pz); this.lights.push({ x: px + 0.80 * k, y: 0.42 + 1.13 * k, z: pz }); }
    });
    late.forEach(([x, z, k, kind], i) => { B.set([x, z, 0, 0], 28); g.group(() => guest(g, word, kind, 7 + i / 8)).scale(k).move(x, BANK + 0.12, z); this.lights.push({ x: x + 0.80 * k, y: BANK + 0.12 + 1.13 * k, z }); });
    const u = { uBoat: { value: B }, uCheer: { value: this.cheer } }; this.mesh = ctx.add(g, { shadow: false, material: ctx.own(worldMaterial({ head: 'uniform vec4 uBoat[8]; uniform vec4 uCheer;', uniforms: u, vert: VERT })) }); this.mesh.frustumCulled = false; this.mesh.name = 'everybody';
    ctx.onUpdate((dt) => { const c = this.cheer; c[0] = damp(c[0], this.joy, this.joy > c[0] ? 9 : 2.5, dt); c[1] = damp(c[1], this.awe, 3, dt); });
  }
}

// ---------------------------------------------------------------- the bank

export const bankY = (x: number, z: number): number => BANK + 0.10 * fbm2(x * 0.22, z * 0.3, 2, 6) - 0.95 * smoothstep(7.25, 6.35, z + 0.35 * fbm2(x * 0.5, 1.7, 2, 2)) - 1.5 * smoothstep(16.0, 17.6, z);
export async function buildBank(ctx: SceneCtx, word: number): Promise<Mesh[]> {
  const g = ctx.geo(88), nx = 74, nz = 20, X = 34, r = rng(31), solids: Mesh[] = [];
  { const s = g.begin({ kind: 'ground', color: '#5f8a6a', word, line: 'thin' }), rows: number[][] = []; for (let k = 0; k <= nz; k++) { const z = 6.1 + 11.6 * Math.pow(k / nz, 1.25); rows.push(Array.from({ length: nx + 1 }, (_, i) => { const x = -X + (2 * X * i) / nx; return g.v(x, bankY(x, z), z, x, z); })); } for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) g.q(rows[k + 1][i], rows[k + 1][i + 1], rows[k][i + 1], rows[k][i]); g.end(s).tint((x, y, z) => { const n = fbm2(x * 0.5, z * 0.7, 3, 8); return y < BANK - 0.35 && z < 8 ? '#77705c' : mix('#5f8a6a', n > 0 ? '#8aa66a' : '#3f6e60', Math.min(1, Math.abs(n) * 2.2)); }).shade(0.7, 1); }
  // tonight is for looking at the moon: a stand with dumplings, piled up like stars, three stems of pampas grass in a jar, a lantern between two seats
  { const [x, z] = PICNIC, y = bankY(x, z), w = { word: CH_ALWAYS }; g.group(() => {
    g.box(0.56, 0.035, 0.50, { color: '#e6cfa0', kind: 'wood', bevel: 0.008, line: 'normal' }).move(0, 0.26, 0); g.box(0.40, 0.26, 0.36, { color: '#dcc08c', kind: 'wood', bevel: 0.01, line: 'normal' }).move(0, 0, 0); for (const [dx, dz, bw, bd] of [[0, 0.25, 0.60, 0.03], [0, -0.25, 0.60, 0.03], [0.29, 0, 0.03, 0.5], [-0.29, 0, 0.03, 0.5]] as const) g.box(bw, 0.07, bd, { color: '#e6cfa0', kind: 'wood', line: 'thin' }).move(dx, 0.27, dz);
    const R = 0.075; for (const [n, h] of [[3, 0], [2, 1], [1, 2]] as const) for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) g.sphere(R, { seg: 9, color: '#fbf6ea', kind: 'skin', line: 'normal' }).move((i - (n - 1) / 2) * R * 1.95, 0.30 + R + h * R * 1.5, (k - (n - 1) / 2) * R * 1.95);
    g.lathe([[0, 0], [0.09, 0], [0.13, 0.12], [0.10, 0.26], [0.055, 0.32], [0.07, 0.36], [0.05, 0.36], [0.04, 0.30]], { sides: 12, color: '#5d7f9c', kind: 'matte', line: 'normal' }).move(-0.62, 0, -0.05);
    g.lathe([[0.09, 0], [0.17, 0.03], [0.225, 0.14], [0.225, 0.32], [0.17, 0.43], [0.09, 0.46]], { sides: 14, color: '#ffca73', kind: 'emissive', line: 'normal' }).move(0.72, 0.07, 0.65); for (const q of [0.03, 0.52]) g.cyl(0.105, 0.105, 0.045, { sides: 12, color: '#2a2024', line: 'thin' }).move(0.72, q, 0.65);
  }, w).move(x, y, z);
  const [cx, cz] = CRATE, cy = bankY(cx, cz); g.group(() => { // slats with room to look out
    for (const [zz, w2] of [[0.44, 1.56], [-0.44, 1.56]] as const) for (const [yy, h] of [[0.04, 0.12], [0.50, 0.09]] as const) g.box(w2, h, 0.045, { color: '#cfa873', kind: 'wood', bevel: 0.008, line: 'normal' }).move(0, yy, zz); for (const s of [-1, 1]) { for (const yy of [0.06, 0.26, 0.48]) g.box(0.045, 0.10, 0.90, { color: '#c39c6d', kind: 'wood', bevel: 0.008, line: 'thin' }).move(s * 0.76, yy, 0); for (const zz of [-0.41, 0.41]) g.box(0.07, 0.62, 0.07, { color: DARK, kind: 'wood', bevel: 0.01 }).move(s * 0.75, 0, zz); }
    g.box(1.30, 0.42, 0.035, { color: '#33262a', kind: 'wood', bevel: 0.01, line: 'normal' }).move(0, 0.07, 0.455); g.lathe([[0, 0.05], [0.62, 0.05], [0.66, 0.22], [0.40, 0.17], [0, 0.15]], { sides: 16, color: P.straw, kind: 'straw' }).scale(1.08, 1, 0.60); for (const s of [-1, 1]) g.tube(curve([[s * 0.70, 0.55, 0], [s * 0.45, 0.70, 0.02], [s * 0.2, 0.60, 0.44]], 8), 0.018, { sides: 5, color: P.straw, kind: 'straw', line: 'thin' });
  }, w).rotY(0.10).move(cx, cy, cz); }
  // the pier: planks on short posts, a little crooked
  { const [x0, z0, x1, z1] = [-5.72, 7.3, -5.42, -2.75], m = 24; for (let i = 0; i < m; i++) { const t = i / (m - 1), x = lerp(x0, x1, t), z = lerp(z0, z1, t); g.box(1.12 + r.range(-0.08, 0.08), 0.06, 0.36, { color: mix(LIGHT, CEDAR, r()), kind: 'wood', bevel: 0.01, line: 'normal', word: CH_ALWAYS }).rotY(r.range(-0.03, 0.03)).move(x, DECK - 0.03 + (BANK - DECK + 0.02) * smoothstep(0.12, 0, t), z); } for (let i = 0; i < 4; i++) { const t = 0.12 + i * 0.26, z = lerp(z0, z1, t), x = lerp(x0, x1, t); for (const s of [-0.50, 0.50]) g.cyl(0.075, 0.065, 1.35, { sides: 7, color: DARK, kind: 'wood', word: CH_ALWAYS }).move(x + s, -0.65, z); } }
  solids.push(ctx.add(g, { shadow: false })); await ctx.breathe();
  const n = new Nature(ctx, { seed: 12, word, season: 'summer', ground: bankY }); n.willow([-14.3, 9.4], { h: 13.2, lean: 0.20, strands: 170, seed: 3 }); await ctx.breathe();
  for (const [x, z, h] of [[10.4, 8.4, 1.9], [11.3, 9.0, 2.3], [-10.2, 7.8, 1.6]] as const) n.pampas([x, z], { h, stems: 7, seed: Math.round(x * 5) }); for (const [x, z, h] of [[-3.6, 6.5, 1.3], [-7.6, 6.4, 1.5], [8.3, 6.4, 1.4], [3.0, 6.3, 0.9]] as const) n.reeds([x, 0.05, z], { h, count: 11, w: 1.0 });
  for (let i = 0; i < 34; i++) { const x = -11 + i * 0.68 + r.range(-0.3, 0.3); n.tuft([x, 7.05 + r.range(-0.15, 0.35)], { h: r.range(0.35, 0.8), blades: 8, seed: 40 + i }); } for (let i = 0; i < 40; i++) { const x = r.range(-10, 10), z = r.range(9.4, 12); n.tuft([x, z], { h: r.range(0.25, 0.55), blades: 7, seed: 90 + i }); }
  // a fringe of dark blades along the lower edge of the picture
  for (let i = 0; i < 54; i++) { const x = -9.4 + i * 0.355 + r.range(-0.2, 0.2), low = x > 2.9 && x < 6.8, z = low ? r.range(11.3, 12.1) : r.range(13.3, 15.2); n.tuft([x, z], { h: low ? r.range(0.30, 0.46) : r.range(0.55, 1.15), blades: 9, spread: 0.7, dark: 0.9, colors: ['#16342f', '#1f4a3c', '#2c5f4a', '#4f8660'], seed: 140 + i }); } /* low where the lens comes close to look at the fox */ n.pampas([9.0, 12.6], { h: 1.9, stems: 6, seed: 77 }); for (const [x, z, q] of [[-8.6, 6.8, 0.42], [6.9, 6.7, 0.50], [0.2, 6.6, 0.36], [-2.1, 6.75, 0.30]] as const) n.rock([x, 0.1, z], { r: q, moss: 0.5, seed: Math.round(x * 7) });
  n.pampas([PICNIC[0] - 0.62, bankY(PICNIC[0], PICNIC[1]) + 0.30, PICNIC[1] - 0.05], { h: 1.15, stems: 4, seed: 5 });
  await ctx.breathe(); const d = n.done(); if (d.solid) solids.push(d.solid); await ctx.breathe(); return solids;
}
void Quaternion;
