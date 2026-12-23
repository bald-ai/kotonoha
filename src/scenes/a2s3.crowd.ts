/**
 * The audience: river folk, up to the chest in the water, each with a paper lantern on a stick. Seen from behind nearly all evening, so they act
 * with their whole bodies: lean, jump, hide their eyes, sleep, go home one light after the other. One draw call for all of them, one for the glow.
 *
 *   const crowd = new Crowd(ctx, { word, river });   crowd.react('laugh', 1);   crowd.sleep(true);   await crowd.goHome(9);   crowd.comeBack()
 */
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, type InstancedMesh } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import type { River } from '../game/theatre/river';
import type { Reaction } from '../game/theatre/show';
import { rng, type Geo, type V3 } from '../kit/geo';

/** x, z, size, which body. Left and right of the frogs, so that the stage stays free. */
const SEATS: readonly (readonly [x: number, z: number, size: number, body: number])[] = [
  [-8.6, 6.6, 0.95, 0], [-6.4, 7.6, 0.82, 2], [-4.4, 6.7, 0.90, 3], [-5.6, 9.6, 1.05, 1], [-2.9, 8.7, 0.80, 4], [-10.6, 8.6, 1.0, 3], [-8.2, 10.4, 0.9, 4],
  [4.6, 7.0, 0.92, 4], [6.6, 8.0, 0.98, 0], [8.9, 7.2, 0.84, 2], [4.0, 9.4, 0.86, 1], [10.9, 9.0, 1.05, 3], [7.4, 10.3, 0.9, 2], [1.0, 9.6, 0.78, 0],
];
const N = SEATS.length, HOP = 0, LEAN = 1, NOD = 2, PAWS = 3, SHUT = 4, TURN = 5, SQ = 6, K = 7;
const FREQ = [15, 9, 12, 16, 22, 9, 14], DAMP = [0.5, 0.6, 0.6, 0.55, 1, 0.8, 0.45];

/** Five bodies in one mesh. uv.x = which body, uv.y = part: 0 body, 1 head, 2 paws, 3 eyes, 4 lantern. */
function bodies(g: Geo, word: number): void {
  g.paint({ word, kind: 'matte', line: 'bold' });
  const tag = (body: number, part: number, fn: () => void): void => { const a = g.nv; fn(); for (let i = a; i < g.nv; i++) { g.uvs[i * 2] = body; g.uvs[i * 2 + 1] = part; } };
  const eyes = (b: number, y: number, z: number, d: number, r: number): void => { tag(b, 3, () => { for (const s of [-1, 1]) g.sphere(r, { seg: 7, color: '#1b191d', line: 'thin' }).scale(1, 1.2, 0.5).move(s * d, y, z); }); };
  const paws = (b: number, y: number, x: number, c: string): void => { tag(b, 2, () => { for (const s of [-1, 1]) g.sphere(0.085, { seg: 8, color: c }).scale(1, 1.1, 0.8).move(s * x, y, -0.30); }); };
  // 0: straw cape and hat
  tag(0, 0, () => { g.lathe([[0.50, -0.3], [0.50, 0.12], [0.40, 0.44], [0.20, 0.66], [0, 0.70]], { sides: 12, color: '#c79a4c', kind: 'straw' }); g.lathe([[0.36, 0.30], [0.43, 0.26], [0.30, 0.52], [0.18, 0.62]], { sides: 12, color: '#e2b765', kind: 'straw' }); });
  tag(0, 1, () => { g.sphere(0.23, { seg: 12, color: '#6b4c3e' }).move(0, 0.84, 0); g.lathe([[0.50, 0.90], [0.30, 1.00], [0.10, 1.14], [0, 1.18], [0.0, 1.05], [0.46, 0.885]], { sides: 14, color: '#e2b765', kind: 'straw' }); }); eyes(0, 0.84, -0.21, 0.08, 0.03); paws(0, 0.30, 0.34, '#6b4c3e');
  // 1: a frog aunt with a shawl
  tag(1, 0, () => { g.sphere(0.5, { seg: 14, color: '#5f9d6a' }).scale(1.05, 0.92, 0.9).move(0, 0.18, 0); g.lathe([[0.50, 0.24], [0.52, 0.16], [0.40, 0.46], [0.22, 0.56]], { sides: 12, color: '#b0506a', kind: 'cloth' }); });
  tag(1, 1, () => { g.sphere(0.33, { seg: 12, color: '#74b088' }).scale(1.2, 0.72, 0.95).move(0, 0.66, 0); for (const s of [-1, 1]) g.sphere(0.12, { seg: 9, color: '#8cc49b' }).move(s * 0.19, 0.89, -0.04); }); eyes(1, 0.91, -0.15, 0.19, 0.045); paws(1, 0.22, 0.42, '#74b088');
  // 2: a child with a topknot
  tag(2, 0, () => { g.lathe([[0.36, -0.3], [0.38, 0.05], [0.30, 0.36], [0.13, 0.50], [0, 0.52]], { sides: 11, color: '#33538a', kind: 'cloth' }); });
  tag(2, 1, () => { g.sphere(0.27, { seg: 12, color: '#d9b58d' }).move(0, 0.70, 0); g.sphere(0.285, { seg: 12, color: '#3a2b2f' }).scale(1, 0.86, 0.9).move(0, 0.77, 0.05); g.sphere(0.09, { seg: 8, color: '#3a2b2f' }).move(0, 1.05, 0.02); g.sphere(0.05, { seg: 6, color: '#d8432e' }).move(0, 0.985, 0.03); }); eyes(2, 0.68, -0.25, 0.09, 0.034); paws(2, 0.24, 0.30, '#d9b58d');
  // 3: a turtle with a night cap
  tag(3, 0, () => { g.sphere(0.56, { seg: 14, color: '#4d7a5e' }).scale(1, 0.92, 0.74).move(0, 0.16, 0.14); g.lathe([[0.57, 0.06], [0.60, 0.02], [0.57, -0.04]], { sides: 14, color: '#c9b06a' }).scale(1, 1, 0.8).move(0, 0.1, 0.12); for (const [x, y] of [[0, 0.42], [-0.26, 0.22], [0.26, 0.22]] as const) g.sphere(0.13, { seg: 6, color: '#6d9a72', line: 'thin' }).scale(1, 1, 0.35).move(x, y, 0.50); });
  tag(3, 1, () => { g.sphere(0.21, { seg: 11, color: '#9db57e' }).move(0, 0.80, -0.06); g.lathe([[0.22, 0.86], [0.20, 0.98], [0.10, 1.12], [0.02, 1.20], [0, 1.2]], { sides: 10, color: '#8d4a6b', kind: 'cloth' }); g.sphere(0.055, { seg: 6, color: '#fbf7ee' }).move(0.03, 1.22, 0.02); }); eyes(3, 0.80, -0.25, 0.08, 0.03); paws(3, 0.26, 0.40, '#9db57e');
  // 4: a heron lady, long neck, hair pin
  tag(4, 0, () => { g.lathe([[0.36, -0.3], [0.40, 0.08], [0.28, 0.40], [0.12, 0.56], [0.07, 0.62]], { sides: 11, color: '#7f8fb8', kind: 'cloth' }); g.lathe([[0.39, 0.16], [0.40, 0.08], [0.37, 0.02]], { sides: 11, color: '#e3b653', kind: 'cloth' }); });
  tag(4, 1, () => { g.tube([[0, 0.56, 0.02], [0.02, 0.80, 0.05], [0, 1.04, 0]], 0.062, { sides: 7, color: '#e9edf2' }); g.sphere(0.155, { seg: 10, color: '#f4f6f8' }).move(0, 1.14, -0.02); g.sphere(0.13, { seg: 9, color: '#2a2424' }).move(0, 1.22, 0.08); g.box(0.42, 0.025, 0.025, { color: '#d8432e', line: 'thin' }).rotZ(0.3).move(0, 1.23, 0.10); g.cone(0.035, 0.28, { sides: 6, color: '#e3b653' }).rotX(-Math.PI / 2).move(0, 1.12, -0.16); }); eyes(4, 1.16, -0.15, 0.06, 0.025); paws(4, 0.26, 0.32, '#e9edf2');
  // the lantern on its stick, for each of them
  for (let b = 0; b < 5; b++) tag(b, 4, () => { g.tube([[0.52, -0.4, 0.05], [0.56, 0.6, 0.05], [0.60, 1.30, 0.03], [0.70, 1.42, 0.0], [0.80, 1.36, -0.02]], 0.018, { sides: 5, color: '#5a4233', line: 'normal' }); g.lathe([[0.05, 1.30], [0.12, 1.26], [0.145, 1.13], [0.12, 1.0], [0.05, 0.96]], { sides: 10, color: '#ffce7a', kind: 'emissive', line: 'normal' }).move(0.80, 0, -0.02); for (const y of [0.945, 1.29]) g.cyl(0.055, 0.055, 0.03, { sides: 8, color: '#2a2024', line: 'thin' }).move(0.80, y, -0.02); });
}
const VERT = /* glsl */ `
{ float who = floor(iaux.z / 128. + .001); float me = mod(float(gl_InstanceID) * 1., 64.); vec4 X0 = instanceMatrix[0], X1 = instanceMatrix[1], X2 = instanceMatrix[2]; float body = floor(uv.x + .5), part = floor(uv.y + .5);
  vec3 q = position; float paws = X0.w, nod = X1.w, shut = X2.w; if (abs(body - uBody[gl_InstanceID]) > .5) q = vec3(0., -60., 0.);
  else {
    if (part > .5 && part < 1.5 || part > 2.5 && part < 3.5) { if (part > 2.) q.y += (position.y > 0. ? 0. : 0.); float c = cos(nod), s = sin(nod); vec3 r = q - vec3(0., .56, 0.); q = vec3(r.x, r.y * c + r.z * s, -r.y * s + r.z * c) + vec3(0., .56, 0.); }
    if (part > 1.5 && part < 2.5) { q.y += paws * .62; q.x *= 1. - .35 * clamp(paws, 0., 1.); q.z -= .10 * paws; }
    if (part > 2.5 && part < 3.5) q = mix(q, vec3(q.x, .60, 0.), step(.5, shut));
    if (part > 3.5) q = uLan1 > .5 ? q : vec3(0., -60., 0.);
  }
  wp = (instanceMatrix * vec4(q, 1.)).xyz; n = normalize(mat3(instanceMatrix) * normal); col = color; (void)0; }`.replace('(void)0;', '');

const GLOW_V = /* glsl */ `
precision highp float; in vec3 position; in vec4 iP; in vec4 iC; uniform mat4 viewMatrix, projectionMatrix; out vec2 vP; out vec4 vC; out float vDep;
void main() { vec4 v = viewMatrix * vec4(iP.xyz, 1.); vDep = -v.z - iP.w * .4; v.xy += position.xy * iP.w; vP = position.xy; vC = iC; gl_Position = projectionMatrix * v * step(.002, iC.a); }`;
const GLOW_F = `precision highp float;` + FX_HIDE + /* glsl */ `in vec2 vP; in vec4 vC; in float vDep; uniform vec4 uNight; layout(location = 0) out vec4 o;
void main() { float r = length(vP); if (r > 1. || hiddenAt(vDep)) discard; float a = pow(1. - r, 2.6) * vC.a * uNight.x; o = vec4(vC.rgb * a, 0.); }`;
/** Soft lights that move. Set, then they stay until changed. */
export class Glows {
  private readonly p: InstancedBufferAttribute; private readonly c: InstancedBufferAttribute; private n = 0;
  constructor(ctx: SceneCtx, max: number) {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.p = new InstancedBufferAttribute(new Float32Array(max * 4), 4); this.c = new InstancedBufferAttribute(new Float32Array(max * 4), 4); this.p.setUsage(DynamicDrawUsage); this.c.setUsage(DynamicDrawUsage); g.setAttribute('iP', this.p); g.setAttribute('iC', this.c); g.instanceCount = max;
    const m = new Mesh(g, ctx.own(fxMaterial(GLOW_V, GLOW_F, { uNight: U.uNight, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); m.frustumCulled = false; ctx.mesh(m, 'fx');
  }
  add(): number { return this.n++; }
  set(i: number, x: number, y: number, z: number, r: number, k: number, red = 1, green = 0.68, blue = 0.32): void { this.p.setXYZW(i, x, y, z, r); this.c.setXYZW(i, red, green, blue, k); this.p.needsUpdate = this.c.needsUpdate = true; }
}

interface Guest { x: number; z: number; x0: number; z0: number; yaw: number; size: number; g: Float32Array; v: Float32Array; n: Float32Array; ph: number; light: number; gone: boolean; asleep: boolean; swim: number }
export class Crowd {
  readonly mesh: InstancedMesh;
  readonly guests: Guest[] = [];
  /** 0 = nobody's lantern burns, 1 = all of them. */
  lamps = 1;
  readonly glows: Glows;
  private readonly m: Float32Array;
  private readonly glow0: number;
  private t = 0; private awake = 0; private mood: Reaction = 'none'; private moodT = 0; private moodK = 0;
  constructor(private readonly ctx: SceneCtx, readonly o: { word: number; river: River; level: number; glows: Glows }) {
    const g = ctx.geo(71), r = rng(12); bodies(g, o.word); this.glows = o.glows;
    this.mesh = ctx.instances(g, SEATS.map(([x, z, s]) => ({ at: [x, o.level, z] as V3, scale: s })), { shadow: false, material: ctx.own(worldMaterial({ inst: true, head: `uniform float uBody[${N}]; uniform float uLan1;`, uniforms: { uBody: { value: new Float32Array(SEATS.map((s) => s[3])) }, uLan1: { value: 1 } }, vert: VERT })) });
    this.mesh.frustumCulled = false; this.m = this.mesh.instanceMatrix.array as Float32Array; this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.glow0 = SEATS.length ? this.glows.add() : 0; for (let i = 1; i < N; i++) this.glows.add();
    SEATS.forEach(([x, z, size], i) => { this.guests.push({ x, z, x0: x, z0: z, yaw: 0, size, g: new Float32Array(K), v: new Float32Array(K), n: new Float32Array(K), ph: r() * 6.28, light: 1, gone: false, asleep: false, swim: 0 }); void i; });
    ctx.onUpdate((dt) => { this.update(dt); }); this.awake = 1; this.write();
  }
  /** What the stage makes them do. */
  react(r: Reaction, k = 1): void { this.mood = r; this.moodT = 0; this.moodK = k; this.awake = 6; for (const u of this.guests) u.asleep = false; }
  sleep(on: boolean): void { this.mood = 'none'; this.awake = 1; for (const u of this.guests) u.asleep = on; }
  get sleeping(): boolean { return this.guests[0].asleep; }
  /** One light after the other goes home along the banks. Calls `one` as somebody leaves: that is when they say it. */
  async goHome(seconds: number, one: (n: number, at: V3) => void = () => { /* silence */ }): Promise<void> {
    const order = this.guests.map((_, i) => i).sort((a, b) => Math.abs(this.guests[b].x0) - Math.abs(this.guests[a].x0)), c = this.ctx, gap = seconds / N;
    this.awake = seconds + 12;
    await Promise.all(order.map(async (i, n) => { await c.wait(n * gap); const u = this.guests[i]; if (u.gone) return; one(n, [u.x, this.o.level + 1.1 * u.size, u.z]); u.g[NOD] = 0.5; await c.wait(0.45); u.g[NOD] = 0; const s = u.x0 < 0 ? -1 : 1, x0 = u.x, z0 = u.z, t = 7.5 + n * 0.2; u.swim = 1; this.awake = Math.max(this.awake, t + 2); await c.tween(t, (k) => { u.x = x0 + s * (26 + 3 * (n % 3)) * k * k * 0.7 + s * 5 * k; u.z = z0 - 30 * k * k + 2 * Math.sin(k * 3) * (1 - k); u.yaw = -s * (0.4 + 0.9 * Math.min(1, k * 2)); }); u.gone = true; u.swim = 0; }));
  }
  away(): void { for (const u of this.guests) { u.gone = true; } this.awake = 0.5; }
  comeBack(now = false): void { for (const u of this.guests) { u.gone = false; u.yaw = 0; u.asleep = false; if (now) { u.x = u.x0; u.z = u.z0; } else { const x1 = u.x0, z1 = u.z0, x0 = u.x0 + (u.x0 < 0 ? -7 : 7), z0 = u.z0 + 3; u.x = x0; u.z = z0; u.swim = 1; void this.ctx.tween(2.2 + Math.abs(x1) * 0.12, (k) => { const q = 1 - (1 - k) * (1 - k); u.x = x0 + (x1 - x0) * q; u.z = z0 + (z1 - z0) * q; }).then(() => { u.swim = 0; }); } } this.awake = 5; }

  /** A light in the dark: three of them turn round and come back to warm their hands. */
  async fewComeBack(): Promise<void> { this.awake = 8; await Promise.all([7, 2, 9].map(async (i, n) => { const u = this.guests[i]; if (!u.gone) return; await this.ctx.wait(n * 0.6); u.gone = false; const x0 = u.x0 + (u.x0 < 0 ? -9 : 9), z0 = u.z0 + 2; u.swim = 1; await this.ctx.tween(2.8, (k) => { u.x = x0 + (u.x0 - x0) * k; u.z = z0 + (u.z0 - z0) * k; }); u.swim = 0; u.g[PAWS] = 0.4; })); }

  private act(u: Guest, i: number, t: number, k: number): void {
    const g = u.g, s = Math.sin, w = u.ph; g.fill(0); u.yaw += ((u.swim ? u.yaw : 0) - u.yaw) * 0.05;
    const beat = (hz: number, ph = 0): number => Math.abs(s((t * hz + ph) * Math.PI));
    switch (this.mood) {
      case 'laugh': if (t < 1.5) { g[HOP] = 0.10 * beat(4.2, w) * k; g[NOD] = -0.35 * k; g[SQ] = -0.06 * beat(4.2, w); g[LEAN] = 0.12 * s(t * 9 + w); g[SHUT] = 1; } break;
      case 'gasp': if (t < 1.3) { g[HOP] = 0.16 * k * Math.exp(-t * 2); g[SQ] = 0.10 * k; g[NOD] = -0.28; g[PAWS] = 0.55; } break;
      case 'cry': if (t < 2.6) { g[NOD] = 0.42 + 0.06 * s(t * 14 + w); g[HOP] = 0.02 * s(t * 14 + w); g[PAWS] = 0.72; g[SHUT] = 1; } break;
      case 'aww': if (t < 1.9) { g[LEAN] = (i & 1 ? 0.24 : -0.24) * k; g[NOD] = -0.1; } break;
      case 'clap': if (t < 2.4) { g[PAWS] = 0.62 + 0.10 * s(t * 24 + w); g[HOP] = 0.05 * beat(3, w); } break;
      case 'hush': g[NOD] = -0.12; if (t < 0.8) g[SQ] = -0.06; break;
      case 'candy': if (t < 2.6) { g[PAWS] = t < 0.5 ? 0.6 : 0.3; g[NOD] = 0.14 * s(t * 12 + w); } break;
      case 'dance': if (t < 6) { g[LEAN] = 0.26 * s(t * 5.2 + (i % 2) * 3.14); g[HOP] = 0.12 * beat(1.65); g[PAWS] = 0.55 + 0.4 * s(t * 5.2 + (i % 2) * 3.14); } break;
      case 'yawn': { const q = t - (i % 5) * 0.16; if (q > 0 && q < 1.9) { g[NOD] = -0.5 * s((q / 1.9) * Math.PI); g[PAWS] = 0.5 * s((q / 1.9) * Math.PI); g[SHUT] = 1; } break; }
      case 'duck': if (t < 1.4) { g[HOP] = -0.24 * k; g[NOD] = 0.5; g[PAWS] = 0.7; } break;
      case 'moon': if (t < 3.4) { g[TURN] = -0.8; g[NOD] = -0.4; } break;
      case 'lean': if (t < 1.6) { g[NOD] = 0.18; g[HOP] = 0.05; g[LEAN] = 0.08 * s(w); } break;
      case 'what': if (t < 1.5) { g[LEAN] = (i & 1 ? 0.2 : -0.2); g[HOP] = 0.03; } break;
      case 'spoons': if (t < 2.4) { g[NOD] = t < 1.2 ? 0.45 : 0.1; g[PAWS] = t < 1.4 ? 0.5 : 0; } break;
      default: break;
    }
    if (u.asleep) { g[NOD] = 0.42 + 0.05 * s(this.t * 1.1 + w); g[LEAN] = 0.12 * s(w * 3); g[HOP] = 0.015 * s(this.t * 1.1 + w); g[SHUT] = 1; }
  }
  private update(dt: number): void {
    this.t += dt; this.moodT += dt; if (this.awake <= 0) { this.idle(dt); return; }
    this.awake -= dt; const h = Math.min(dt, 0.033);
    for (let i = 0; i < N; i++) {
      const u = this.guests[i], late = Math.max(0, this.moodT - 0.06 * ((i * 7) % 5)); this.act(u, i, late, this.moodK);
      for (let j = 0; j < K; j++) { const w = FREQ[j]; u.v[j] += ((u.g[j] - u.n[j]) * w * w - u.v[j] * 2 * DAMP[j] * w) * h; u.n[j] += u.v[j] * h; }
    }
    this.write(); if (this.awake <= 0 && this.mood === 'hush') this.awake = 0;
  }
  private slow = 0;
  /** Breathing: eight times a second is enough. */
  private idle(dt: number): void { this.slow -= dt; if (this.slow > 0) return; this.slow = 0.12; for (let i = 0; i < N; i++) this.guests[i].n[HOP] = (this.guests[i].asleep ? 0.015 : 0.010) * Math.sin(this.t * 1.3 + this.guests[i].ph); this.write(); }
  private write(): void {
    const m = this.m, L = this.o.level, night = this.lamps;
    for (let i = 0; i < N; i++) {
      const u = this.guests[i], n = u.n, k = i * 16, s = u.gone ? 0.0001 : u.size, bob = u.swim ? 0.05 * Math.sin(this.t * 6 + u.ph) : 0, yaw = u.yaw + n[TURN], c = Math.cos(yaw), q = Math.sin(yaw), sy = s * (1 + n[SQ]), sx = s * (1 - n[SQ] * 0.5), lean = Math.tan(Math.max(-0.7, Math.min(0.7, n[LEAN] + bob)));
      m[k] = c * sx; m[k + 1] = 0; m[k + 2] = -q * sx; m[k + 3] = n[PAWS]; m[k + 4] = lean * sy; m[k + 5] = sy; m[k + 6] = 0; m[k + 7] = n[NOD]; m[k + 8] = q * sx; m[k + 9] = 0; m[k + 10] = c * sx; m[k + 11] = n[SHUT];
      const y = L + n[HOP]; m[k + 12] = u.x; m[k + 13] = y; m[k + 14] = u.z; m[k + 15] = 1;
      const lx = u.x + (0.80 * c) * s + lean * 1.13 * s, ly = y + 1.13 * s, lz = u.z - 0.8 * q * s, on = u.gone ? 0 : u.light * night; this.glows.set(this.glow0 + i, lx, ly, lz, 0.75, 0.62 * on); this.o.river.shine(i, lx, ly, lz, 0.85 * on, 0.26);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
