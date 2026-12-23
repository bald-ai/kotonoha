/**
 * Things of scene 1-5 that move: the bar across the gate, the flagstones that tip up when somebody speaks, dust, the blade of light, the two stone horns.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Quaternion, Euler, Vector3, type RawShaderMaterial } from 'three';
import { audio } from '../audio/index.ts';
import { INK, PALETTE, PIGMENT } from '../core/look-palette';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import { Puppet, Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { Geo, TAU, hash3, lerp, mix, noise2, type V3 } from '../kit/geo';
import { birds } from '../kit/nature';
import { GATE, M } from './a1s5-gate';

const P = PALETTE.gate, SLAB = mix(P.ground, '#ffffff', 0.25);

// ------------------------------------------------------------------ the bar

/** 閂: one trunk, twenty metres long, hooked into the rock on both sides. */
export function barModel(word: number): Geo {
  const g = new Geo(101), L = M.barHalf; g.paint({ word, kind: 'wood', color: GATE.bar, line: 'normal' });
  const pts: V3[] = Array.from({ length: 23 }, (_, i) => { const u = i / 22; return [lerp(-L, L, u), 0.10 * Math.sin(u * 7 + 1), 0.05 * Math.sin(u * 5)]; });
  g.tube(pts, (t) => 0.42 + 0.05 * Math.sin(t * 19) + 0.05 * (1 - t), { sides: 11 }).tint((x, y) => mix(GATE.bar, y > 0.15 ? '#b08d63' : '#6a4d35', 0.35 + 0.2 * noise2(x * 0.7, y * 3)));
  for (const s of [-1, 1]) { g.lathe([[0, 0], [0.36, 0.0], [0.4, -0.06]], { sides: 11, color: '#d9bb8c', line: 'thin' }).rotZ((-s * Math.PI) / 2).move(s * (L + 0.02), pts[s < 0 ? 0 : 22][1], 0); }
  // rope, where hands would take it
  for (const x of [-8.1, -3.4, 3.4, 8.1]) for (let i = 0; i < 4; i++) g.tube(Array.from({ length: 11 }, (_, k) => { const a = (k / 10) * TAU; return [x + (i - 1.5) * 0.17 + 0.03 * Math.sin(a), Math.cos(a) * 0.52, Math.sin(a) * 0.52] as V3; }), 0.085, { sides: 5, color: '#e0cfa2', kind: 'straw', line: 'thin' });
  return g;
}
/** Iron hooks in the rock that carry it. */
export function hooks(g: Geo): void {
  for (const s of [-1, 1]) { const x = s * 9.75; g.tube([[x, M.bar - 0.1, -8.3], [x, M.bar - 0.75, -7.0], [x, M.bar - 0.8, -5.9], [x, M.bar - 0.2, -5.55]], 0.16, { sides: 7, color: GATE.iron, kind: 'metal', line: 'normal' }); g.box(0.8, 1.3, 0.3, { bevel: 0.06, color: GATE.iron, kind: 'metal' }).move(x, M.bar - 0.9, -8.1); }
}

// ------------------------------------------------------------------ speech: flagstones that tip up

export interface SlabPlace { at: V3; size: number; yaw?: number; tilt?: number }
const e = new Euler(0, 0, 0, 'YXZ'), q = new Quaternion(), v = new Vector3();
/**
 * Stone people say one sign at a time. Here a whole flagstone of the ground tips up for it, *tok*, and stays: from far away a sign on flat ground could not be read.
 * All of them are one puppet: slab i = joint i.
 */
export class Slabs {
  readonly body: Puppet<string>;
  private readonly glyphs: InkGlyphs;
  private readonly up: Float32Array;
  private readonly text: string[];
  private night = -1;
  constructor(readonly ctx: SceneCtx, readonly places: readonly SlabPlace[], word: number) {
    const n = places.length, rig = new Rig<string>(places.map((p, i) => [`s${i}`, null, p.at] as const)), g = new Geo(111);
    places.forEach((p, i) => {
      const s = p.size; g.group(() => {
        g.box(s, 0.34, s, { bevel: 0.07, color: SLAB, kind: 'stone', word, joint: i, line: 'normal' }).jitter(0.03, i).move(0, -0.3, -s / 2);
        g.box(s * 0.86, 0.03, s * 0.86, { bevel: 0.012, color: mix(SLAB, '#ffffff', 0.35), kind: 'stone', word, joint: i, line: 'thin' }).move(0, 0.03, -s / 2);
      }).move(p.at[0], p.at[1], p.at[2]);
    });
    this.body = new Puppet(rig, g.bake(), { frag: 'C *= mix(1., .36, smoothstep(.55, .95, uNight.x));' }); /* by moonlight pale stone under pale writing was 2:1 */ this.up = new Float32Array(n); this.text = places.map(() => '');
    ctx.scene.add(this.body.mesh); ctx.castStill.add(this.body.shadow); ctx.own(this.body);
    this.glyphs = ink.signs(ctx, n * 2);
    for (let i = 0; i < n * 2; i++) this.glyphs.add('一', { position: [0, -90, 0], size: 1, progress: 0, style: 'carved', color: [0.16, 0.15, 0.17] });
    for (let i = 0; i < n; i++) this.pose(i);
  }
  private pose(i: number): void {
    const p = this.places[i], j = this.body.j[`s${i}`], k = this.up[i], tilt = (p.tilt ?? 0.82) * k, s = p.size, yaw = p.yaw ?? 0;
    j.rx = tilt; j.ry = yaw; j.y = 0.02 * k; this.body.place(ZERO, 0, 1); this.ctx.app.shadows.dirty = true;
    // the writing lies on the face
    e.set(tilt - Math.PI / 2, yaw, 0); q.setFromEuler(e);
    const t = this.text[i], two = t.length > 1;
    for (let c = 0; c < 2; c++) {
      const sz = two ? (c ? s * 0.42 : s * 0.7) : s * 0.76, dx = two ? (c ? s * 0.29 : -s * 0.12) : 0, dz = -s / 2 + (two && c ? 0.02 : 0);
      v.set(dx, 0.095, dz).applyEuler(e.set(tilt, 0, 0)); const cy = Math.cos(yaw), sy = Math.sin(yaw), x = v.x * cy + v.z * sy, z = v.z * cy - v.x * sy;
      this.glyphs.place(i * 2 + c, [p.at[0] + x, p.at[1] + 0.02 * k + v.y, p.at[2] + z], [q.x, q.y, q.z, q.w], sz);
    }
  }
  /** Tips up, *tok*, and the sign is cut. Resolves when it can be read. text = one sign, with or without ？ or 。 */
  async say(i: number, text: string, o: { quick?: boolean; quiet?: boolean } = {}): Promise<void> {
    const same = this.text[i] === text && this.up[i] > 0.9;
    this.text[i] = text; const a = i * 2, cs = [...text];
    for (let c = 0; c < 2; c++) { if (cs[c]) this.glyphs.setChar(a + c, cs[c]); this.glyphs.setProgress(a + c, 0); }
    if (o.quick) { this.up[i] = 1; this.pose(i); for (let c = 0; c < cs.length; c++) this.glyphs.setProgress(a + c, 1); return; }
    const from = same ? 0.86 : this.up[i];
    if (!o.quiet) audio.sfx('stamp', { pitch: -7 + (i % 3) * 2 });
    await this.ctx.tween(0.2, (k) => { this.up[i] = lerp(from, 1, k); this.pose(i); }, ease.back);
    if (!o.quiet) audio.sfx('knock', { pitch: -5, gain: 0.6 });
    await this.ctx.tween(0.32, (k) => { for (let c = 0; c < cs.length; c++) this.glyphs.setProgress(a + c, Math.max(0.0001, k * 1.6 - c * 0.6)); }, ease.linear);
  }
  /** Lies down again and is a flagstone. */
  async shut(i: number, seconds = 0.25): Promise<void> {
    if (this.up[i] <= 0) return; const a = this.up[i];
    this.glyphs.setProgress(i * 2, 0); this.glyphs.setProgress(i * 2 + 1, 0); this.text[i] = '';
    await this.ctx.tween(Math.max(0.01, seconds), (k) => { this.up[i] = a * (1 - k); this.pose(i); }, ease.in); audio.sfx('stamp', { gain: 0.4, pitch: -9 });
  }
  shutAll(): void { for (let i = 0; i < this.up.length; i++) void this.shut(i, 0.2 + 0.05 * i); }
  isUp(i: number): boolean { return this.up[i] > 0.5; }
  /** Dark strokes by day, pale ones at night: always readable. */
  light(night: number): void { const n = night > 0.55 ? 1 : 0; if (n === this.night) return; this.night = n; for (let i = 0; i < this.places.length * 2; i++) if (n) this.glyphs.setColor(i, 0.86, 0.9, 0.98); else this.glyphs.setColor(i, 0.16, 0.15, 0.17); }
}
const ZERO = { x: 0, y: 0, z: 0 };

// ------------------------------------------------------------------ dust and crumbs of earth

const PUFFS = 6, BITS = 22;
/** What flies up when something heavy comes down: soft clouds of wash and dark crumbs. One draw call, moves on the graphics card. */
export class Dust {
  private readonly at = new InstancedBufferAttribute(new Float32Array(PUFFS * BITS * 4).fill(-999), 4);
  private readonly mesh: Mesh;
  private next = 0; private until = -1;
  constructor(ctx: SceneCtx) {
    const g = new InstancedBufferGeometry(), n = PUFFS * BITS, sd = new Float32Array(n * 4);
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) sd[i * 4 + k] = hash3(i, k, 7);
    g.setAttribute('iAt', this.at); g.setAttribute('seed', new InstancedBufferAttribute(sd, 4)); g.instanceCount = n;
    const m = fxMaterial(/* glsl */ `
      precision highp float; in vec3 position; in vec4 iAt; in vec4 seed; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime;
      out vec2 vP; out float vA; out float vDep; out float vBit; out float vSd;
      void main() {
        float t = uTime - iAt.w, bit = step(.62, seed.w), life = mix(1.1 + seed.z * .9, .5 + .5 * seed.z, bit), u = t / life; gl_Position = vec4(2., 2., 2., 1.); vP = position.xy; vA = 0.; vDep = 0.; vBit = bit; vSd = seed.x * 50.;
        if (t < 0. || u >= 1. || iAt.w < -900.) return;
        float a = seed.x * 6.2832, k = 1. - pow(1. - u, 2.4), s = 1.;
        vec3 p = iAt.xyz;
        if (bit > .5) { float v0 = 3. + 5. * seed.y; p += vec3(cos(a) * (1. + 2.6 * seed.z) * t * 1.6, v0 * t - 9.5 * t * t, sin(a) * (1. + 2. * seed.z) * t * 1.6); p.y = max(p.y, .05); s = .05 + .10 * seed.z; vA = 1. - u * u * u; }
        else { p += vec3(cos(a) * (.6 + 2.6 * seed.y) * k * 1.5, .25 + (.5 + 1.4 * seed.z) * k, sin(a) * (.5 + 1.6 * seed.y) * k); s = (.45 + 1.15 * seed.y) * (.45 + .85 * k); vA = smoothstep(0., .08, u) * pow(1. - u, 1.5) * .85; }
        vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z - .3; e.xy += position.xy * s; gl_Position = projectionMatrix * e;
      }`, 'precision highp float;' + FX_HIDE + /* glsl */ `
      in vec2 vP; in float vA; in float vDep; in float vBit; in float vSd; uniform sampler2D uNoise; uniform vec4 uNight; uniform vec3 uPaper; layout(location = 0) out vec4 o;
      void main() {
        float r = length(vP), a; if (vA <= 0. || hiddenAt(vDep)) discard;
        vec3 c;
        if (vBit > .5) { a = smoothstep(1., .7, r) * vA; c = vec3(.20, .16, .14); }
        else { vec2 n = texture(uNoise, vP * .16 + vSd).rg; float e = r + (n.r - .5) * .9; a = smoothstep(1., .45, e) * vA; float rim = smoothstep(.35, .8, e); c = mix(uPaper * .99, vec3(.74, .69, .62), .30 + .5 * rim * n.g); }
        c = mix(c, c * vec3(.42, .50, .68), uNight.x); if (a < .01) discard; o = vec4(c * a, a);
      }`, { uTime: U.uTime, uNoise: U.uNoise, uNight: U.uNight, uPaper: U.uPaper, ...ctx.app.pipe.fxUniforms });
    this.mesh = new Mesh(g, ctx.own(m)); this.mesh.frustumCulled = false; this.mesh.visible = false; ctx.mesh(this.mesh, 'fx'); ctx.own(g);
    ctx.onUpdate(() => { if (this.mesh.visible && U.uTime.value > this.until) this.mesh.visible = false; });
  }
  puff(x: number, y: number, z: number): void {
    const a = this.at.array as Float32Array, t = U.uTime.value; for (let i = 0; i < BITS; i++) { const k = (this.next * BITS + i) * 4; a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = t + 0.02 * hash3(i, 5, 1); }
    this.at.needsUpdate = true; this.next = (this.next + 1) % PUFFS; this.until = t + 2.2; this.mesh.visible = true;
  }
}

// ------------------------------------------------------------------ light through the crack

/** A blade of moonlight: a thin line between the leaves of the gate, and a long one on the road. `k` 0 none, 0.2 a hair, 1 a hand wide. */
export class Blade {
  readonly k = { value: 0 };
  private readonly mesh: Mesh;
  goal = 0;
  constructor(ctx: SceneCtx, zDoor: number, zEnd: number) {
    const g = new InstancedBufferGeometry(); // two quads: 0 stands in the crack, 1 lies on the road. x -1..1, y 0..1, z = which
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, -1, 0, 1, 1, 0, 1, 1, 1, 1, -1, 1, 1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.instanceCount = 1;
    const m = fxMaterial(/* glsl */ `
      precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform float uK; out vec3 vQ; out float vDep;
      void main() {
        vQ = position; float w = uK < .001 ? 0. : .05 + .10 * uK; vec3 p;
        if (position.z < .5) p = vec3(position.x * (w * 1.0 + .10), position.y * 11.2 + .1, ${zDoor.toFixed(2)});
        else { float v = position.y; p = vec3(position.x * mix(w + .05, w * 3.6 + .12, v), .09, mix(${zDoor.toFixed(2)}, ${zEnd.toFixed(2)}, v)); }
        vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z - .35; gl_Position = projectionMatrix * e;
      }`, 'precision highp float;' + FX_HIDE + /* glsl */ `
      in vec3 vQ; in float vDep; uniform float uK; uniform sampler2D uNoise; uniform float uTime; uniform vec4 uNight; layout(location = 0) out vec4 o;
      void main() {
        if (uK < .001 || hiddenAt(vDep)) discard;
        float n = texture(uNoise, vQ.xy * vec2(.07, .6) + vec2(uTime * .006, 0.)).r, edge = vQ.z < .5 ? smoothstep(1., .25, abs(vQ.x)) : smoothstep(1., .55, abs(vQ.x) + (n - .5) * .5);
        float along = vQ.z < .5 ? 1. : pow(1. - vQ.y, .8) * smoothstep(0., .03, vQ.y), a = edge * along * mix(.55, 1., smoothstep(0., .5, uK)) * mix(.62, 1., uNight.x);
        vec3 c = mix(vec3(.80, .93, 1.), vec3(.66, .84, 1.), vQ.y * vQ.z); o = vec4(c * a * (vQ.z < .5 ? .95 : .74), a * (vQ.z < .5 ? .9 : .35));
      }`, { uK: this.k, uTime: U.uTime, uNoise: U.uNoise, uNight: U.uNight, ...ctx.app.pipe.fxUniforms });
    this.mesh = new Mesh(g, ctx.own(m)); this.mesh.frustumCulled = false; this.mesh.visible = false; ctx.mesh(this.mesh, 'fx'); ctx.own(g);
  }
  update(dt: number): void { const k = this.k; if (k.value !== this.goal) { k.value += (this.goal - k.value) * (1 - Math.exp(-3.4 * dt)); if (Math.abs(k.value - this.goal) < 0.002) k.value = this.goal; } this.mesh.visible = k.value > 0.001 && this.on; }
  on = true;
  settle(): void { this.k.value = this.goal; }
}

// ------------------------------------------------------------------ birds

/** The flock that lived on its roof. It leaves all at once, when the roof opens its eyes. */
export class Flock {
  private readonly mesh: Mesh; private readonly from: Float32Array; private readonly to: Float32Array; private until = -1;
  constructor(ctx: SceneCtx, from: V3, to: V3, seconds = 11) {
    this.mesh = birds(ctx, { from, to, count: 11, seconds, size: 0.85, spread: 1.5, seed: 8 }); this.mesh.visible = false;
    const u = (this.mesh.material as RawShaderMaterial).uniforms; this.from = u.uFrom.value as Float32Array; this.to = u.uTo.value as Float32Array;
    ctx.onUpdate(() => { if (this.mesh.visible && U.uTime.value > this.until) this.mesh.visible = false; });
  }
  fly(): void { const s = this.to[3], t = U.uTime.value; this.from[3] = 1 - ((t / s) % 1) + 0.02; this.until = t + s * 0.97; this.mesh.visible = true; audio.sfx('wings'); }
}

// ------------------------------------------------------------------ the horns

/** A small gate somebody has carved and set down beside the road, as people leave a small picture of what they are waiting for. Its name board is written on. Returns the middle of the board. */
export function toyGate(g: Geo, at: V3, yaw: number, word: number): V3 {
  const red = mix(GATE.red, '#a8866a', 0.3), wood = mix(GATE.door, '#a89a86', 0.4), roof = mix(GATE.roof, '#8d8a7c', 0.4), h = 1.72;
  g.group(() => {
    g.box(2.3, 0.2, 1.0, { bevel: 0.04, color: PIGMENT.stoneDeep, kind: 'stone', word }).move(0, -0.06, 0);
    for (const s of [-1, 1]) { g.box(0.2, h, 0.22, { bevel: 0.03, color: red, kind: 'wood', word }).move(s * 0.78, 0.1, 0); g.box(0.14, 0.86, 0.14, { bevel: 0.02, color: red, kind: 'wood', word, line: 'thin' }).move(s * 0.28, 0.98, 0.05); for (const y of [0.98, 1.34, 1.68]) g.box(0.52, 0.11, 0.12, { bevel: 0.02, color: red, kind: 'wood', word, line: 'thin' }).move(s * 0.53, y, 0.06); g.box(0.36, 0.7, 0.03, { color: '#f4e3bd', kind: 'paper', word, line: 'thin' }).move(s * 0.53, 1.04, 0.0); }
    for (let i = 0; i < 4; i++) g.box(0.33, 0.9, 0.05, { color: mix(wood, '#8a7a64', 0.15 * (i % 2)), kind: 'wood', word, line: 'thin' }).move((i - 1.5) * 0.34, 0.1, 0);
    // a hat, a little too big for it
    for (const f of [1, -1]) g.sheet(8, 4, (u, v) => { const x = (f > 0 ? u * 2 - 1 : 1 - u * 2), k = 1 - v; return [x * (1.02 + 0.2 * k), h + 0.16 + 0.46 * Math.pow(1 - k, 1.5) + 0.14 * Math.pow(Math.abs(x), 3), f * (0.62 * k + 0.02)]; }, { color: roof, kind: 'roof', word, double: true });
    g.box(1.9, 0.1, 0.14, { bevel: 0.03, color: GATE.ridge, kind: 'roof', word }).move(0, h + 0.6, 0);
    // the board: much too big, so that nobody can miss it
    g.box(0.72, 0.92, 0.06, { bevel: 0.03, color: GATE.iron, word }).move(0, 0.98, 0.2); g.box(0.6, 0.8, 0.04, { bevel: 0.015, color: '#fbeecb', kind: 'paper', word, line: 'thin' }).move(0, 1.04, 0.24);
    // an offering: one rice ball, half eaten
    g.box(0.34, 0.05, 0.24, { bevel: 0.01, color: wood, kind: 'wood', word, line: 'thin' }).move(0.5, 0.14, 0.42); g.sphere(0.1, { seg: 8, color: '#fbf6e8', kind: 'paper', word }).scale(1.1, 0.95, 0.8).move(0.5, 0.27, 0.42); g.box(0.09, 0.09, 0.02, { color: '#2c2f35', word, line: 'thin' }).move(0.5, 0.19, 0.5);
  }).rotY(yaw).move(at[0], at[1], at[2]);
  return [at[0] + Math.sin(yaw) * 0.3, at[1] + 1.44, at[2] + Math.cos(yaw) * 0.3];
}

/** Two stone horns joined by a pipe under the road: shout into one and it comes out of the other. */
export function hornModel(word: number, kind: 'mouth' | 'ear', at: V3): Geo {
  const g = new Geo(kind === 'mouth' ? 121 : 122), s = kind === 'mouth' ? 1 : -1, c = mix(PIGMENT.stone, PIGMENT.stoneDeep, 0.35); g.paint({ word, kind: 'stone', color: c, line: 'normal' });
  g.group(() => {
    g.box(1.1, 0.74, 0.84, { bevel: 0.09, color: mix(c, '#6d675c', 0.3) }).move(0, -0.08, 0); g.box(0.72, 0.52, 0.03, { bevel: 0.012, color: INK.slate, kind: 'matte', line: 'thin' }).move(0, 0.06, 0.42);
    // a neck that rises, bends towards the viewer and opens like a flower
    const path: V3[] = [[0, 0.35, -0.05], [0, 0.85, -0.14], [0, 1.2, 0.0], [0, 1.38, 0.32], [0, 1.44, 0.62]];
    g.tube(path, (t) => [0.17, 0.18, 0.21, 0.33, 0.56][Math.round(t * 4)], { sides: 14, caps: false, color: c });
    g.tube(path.map(([x, y, z]) => [x, y, z] as V3).reverse(), (t) => [0.5, 0.29, 0.17, 0.12, 0.1][Math.round(t * 4)], { sides: 14, caps: false, color: '#3a3232', kind: 'matte', line: 'thin' }).flip();
    g.tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [Math.cos(a) * 0.54, 1.44 + Math.sin(a) * 0.54, 0.63] as V3; }), 0.055, { sides: 5, color: mix(c, '#ffffff', 0.2) });
    // the pipe goes into the ground, towards the other one
    g.tube([[s * 0.4, 0.2, 0], [s * 1.0, 0.24, 0], [s * 1.6, 0.12, 0], [s * 2.2, -0.2, 0]], 0.15, { sides: 9, color: '#8a6a4e', kind: 'metal' });
    for (const x of [0.75, 1.35]) g.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU; return [s * x, 0.21 + Math.cos(a) * 0.18, Math.sin(a) * 0.18] as V3; }), 0.035, { sides: 4, color: GATE.iron, kind: 'metal', line: 'thin' });
  }).move(at[0], at[1], at[2]);
  return g;
}

