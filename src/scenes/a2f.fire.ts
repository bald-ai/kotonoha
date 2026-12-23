/**
 * Fireworks. The whole evening is one buffer: every spark knows when it is born, where it goes and what colour it burns in. Playing it means turning
 * one clock (`show.clock`), so it can run faster, stand still or be taken back, and nothing is made while it plays.
 *
 *   const s = new Show(ctx, muzzle);
 *   s.flower([0, 12, -26], 2.4, { r: 13, rays: 420, kind: 'willow' });      // bursts at second 2.4
 *   s.sign('か', [4, 11, -24], 9.2, { size: 4.8, known: true });              // points along the strokes of the sign: gold if she knows it, white if it is new
 *   s.done();
 *
 * Sparks are strokes of a dry brush: a ray is drawn from where it was a moment ago to where it is now. Drawn a second time upside down and torn into
 * strips they lie on the water; what is written in the sky is shaken there until nobody can read it (no mirrored writing on screen).
 */
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector3, Vector4, type IUniform } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { glyph } from '../ink';
import { rng, type V3 } from '../kit/geo';

/** gold, silver white, vermilion, teal, plum, ember */
export const HUES = [[1, 0.76, 0.34], [1, 0.965, 0.90], [1, 0.47, 0.24], [0.42, 0.88, 0.86], [0.98, 0.56, 0.78], [1, 0.60, 0.20]] as const;
export type Hue = 0 | 1 | 2 | 3 | 4 | 5;

const COMMON = /* glsl */ `
precision highp float; precision highp int;
uniform vec4 uShow;     // clock, mirror 0/1, strength, how far the mirror is squeezed
uniform vec3 uMuz;
`;
const VERT = COMMON + /* glsl */ `
in vec3 position; in vec4 iP; in vec4 iD; in vec4 iE; in vec4 iC;    // centre, birth · way it goes, kind · life, width, seed, angle · hue, brightness, hold, length
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye; uniform float uTime; uniform vec2 uOut;
out vec2 vP; out vec4 vC; out vec4 vK; out float vDep; out vec3 vW;
vec3 ride(float t) {
  float k = iD.w; vec3 p = iP.xyz;
  if (k < .5) { p += iD.xyz * (1. - exp(-t * 2.1)); p.y -= (.30 + .55 * iC.z) * t * t; p.x += .10 * sin(t * 2. + iE.z * 40.) * t; }                        // a ray: thrown, held by the air, then only heavy
  else if (k < 1.5) { float u = min(t / .46, 1.), e = 1. - (1. - u) * (1. - u) * (1. - u), h = max(t - iC.z - iE.z * .5, 0.); p += iD.xyz * e; p.y += .10 * min(t, iC.z) - (.30 + .55 * iE.z) * h * h * 1.6; p.x += h * (iE.z - .5) * .5; }   // a piece of a sign
  else if (k < 2.5) { float u = clamp(1. + t / iC.z, 0., 1.), e = 1. - (1. - u) * (1. - u); p = mix(uMuz, iP.xyz, vec3(e)); p.x += .22 * sin(u * 9. + iE.z * 6.) * u * (1. - u) * 2.; }        // on its way up
  else if (k < 3.5) { p += iD.xyz * (1. - exp(-t * 1.6)); p.y -= .42 * t * t * .5; p.x += .3 * sin(t * 1.3 + iE.z * 30.); }                                    // glitter
  return p;
}
vec3 lay(vec3 m) {                                                                                                                                             // upside down, and slid along the line of sight onto the water
  m.y = -m.y * uShow.w; m.x += (iE.z - .5) * 1.1 + sin(m.y * 3.1 + uTime * 1.7 + m.z) * .22; m.y += (fract(iE.z * 57.) - .5) * .9;
  m.y = min(m.y, -.05); return uEye + (m - uEye) * (uEye.y / (uEye.y - m.y)) + vec3(0., .06, 0.);
}
void main() {
  float t = uShow.x - iP.w, k = iD.w, life = iE.x, from = k > 1.5 && k < 2.5 ? -iC.z : 0.; vP = position.xy; vK = vec4(k, iE.z, t, iC.x); vC = vec4(0.); vW = vec3(0.); vDep = 1.;
  if (t < from || t > life || uShow.z < .002) { gl_Position = vec4(2., 2., 2., 1.); return; }
  bool mir = uShow.y > .5; vec3 A, B; float w = iE.y, a = iC.y;
  if (k > 3.5) { A = B = iP.xyz; a *= exp(-t * 2.4) * smoothstep(0., .05, t); w *= 1. + t * .8; }
  else if (k > .5 && k < 1.5) { vec3 q = ride(t), d = vec3(cos(iE.w), sin(iE.w), 0.) * iC.w; float u = min(t / .46, 1.); d = mix(iD.xyz * .10, d, u * u); float h = max(t - iC.z, 0.); d = mix(d, vec3(0., .16, 0.), min(h * 1.2, 1.)); A = q - d; B = q + d; a *= smoothstep(0., .08, t) * (1. - smoothstep(iC.z, life, t)) * (.80 + .20 * sin(uTime * 11. + iE.z * 90.)); }
  else { float tail = k < .5 ? min(t, iC.w * (1. + t * .25)) : k < 2.5 ? .22 : .05; A = ride(max(t - tail, from)); B = ride(t); float u = t / life; a *= k < .5 ? smoothstep(1., .35, u) : k < 2.5 ? 1. - smoothstep(-.12, .0, t) : (1. - u) * step(.35, fract(iE.z * 7. + uTime * (3. + 4. * iE.z))); if (k < .5) w *= mix(1.15, .55, u); }
  if (mir) { A = lay(A); B = lay(B); a *= k > 3.5 ? .30 : .62; w *= k > 3.5 ? 1. : 1.5; }
  vec4 va = viewMatrix * vec4(A, 1.), vb = viewMatrix * vec4(B, 1.); vec2 d = vb.xy / -vb.z - va.xy / -va.z; float L = length(d); d = L > 1e-6 ? d / L : vec2(0., 1.); vec2 n = vec2(-d.y, d.x);
  float dep = mix(-va.z, -vb.z, position.y * .5 + .5), px = 2. * dep / (projectionMatrix[1][1] * uOut.y), wide = max(w, px * .85); a *= min(1., w / wide + .25);
  vec4 q = mix(va, vb, position.y * .5 + .5); if (k > 3.5) q.xy += position.xy * w * vec2(1., mir ? .25 : 1.); else q.xy += (n * position.x + d * position.y * .8) * wide;
  vW = mir ? mix(A, B, position.y * .5 + .5) : vec3(0.); vC = vec4(a * uShow.z); vDep = dep - .2; gl_Position = projectionMatrix * q;
}`;
const FRAG = COMMON + FX_HIDE + /* glsl */ `
in vec2 vP; in vec4 vC; in vec4 vK; in float vDep; in vec3 vW; uniform sampler2D uPaperT; uniform vec3 uHue[6]; uniform float uTime; layout(location = 0) out vec4 o;
void main() {
  if (hiddenAt(vDep)) discard; float k = vK.x, a = vC.x, y = vP.y * .5 + .5, seed = vK.y; vec3 hue = uHue[int(vK.w + .5)]; float s;
  if (k > 3.5) { float r = length(vP); if (r > 1.) discard; s = (1. - r) * (1. - r); o = vec4(hue * s * a, 0.); return; }
  float hair = textureLod(uPaperT, vec2(y * .22 + seed * 3.1, vP.x * .11 + seed * 7.7), 1.).a, x = abs(vP.x);
  if (k < .5) { float w = mix(.16, 1., smoothstep(0., .85, y)) * smoothstep(1.02, .90, y); s = smoothstep(1., .30, x / max(w, .02)) * smoothstep(.0, .25, y) * mix(1., smoothstep(.30, .62, hair + y * .35), .65); float old = clamp(vK.z / 4.5, 0., 1.); vec3 c = mix(uHue[5] * vec3(.95, .55, .40), hue, smoothstep(.15, .8, y) * (1. - old * .7)); c = mix(c, vec3(1., .97, .88), smoothstep(.78, .98, y) * (1. - old)); o = vec4(c * s * a, s * a * .10); }
  else if (k < 1.5) { s = smoothstep(1., .35, x) * smoothstep(1.05, .75, abs(vP.y)); s *= mix(1., smoothstep(.26, .55, hair), .45); vec3 c = mix(hue, vec3(1., .98, .92), .45 * smoothstep(.7, .0, x)); o = vec4(c * s * a, s * a * .25); }
  else { s = smoothstep(1., .2, x) * smoothstep(0., .5, y); o = vec4(mix(uHue[5], vec3(1., .95, .8), y) * s * a, 0.); }
  if (uShow.y > .5) { float q = vW.z * 1.9 + sin(vW.x * .8 + uTime * .7) * .5, f = abs(fract(q) - .5) * 2.; o *= smoothstep(.18, .55, f) * .85; o.a = 0.; }
}`;

/** Every spark of the evening. */
export class Show {
  private readonly rows: number[] = []; private readonly r = rng(41); readonly events: { t: number; do: () => void }[] = []; private readonly uni: Record<string, IUniform>; private readonly unm: Record<string, IUniform>;
  private readonly v = new Vector4(0, 0, 1, 0.42); private readonly m = new Vector4(0, 1, 1, 0.42); private next = 0; private meshes: Mesh[] = [];
  /** Seconds into the evening. */
  clock = -1; running = false; pace = 1; end = 0;
  constructor(readonly ctx: SceneCtx, readonly muzzle: V3) {
    const hue = new Float32Array(HUES.flat()), base = { ...U, ...ctx.app.pipe.fxUniforms, uMuz: { value: new Vector3(...muzzle) }, uHue: { value: hue } }; this.uni = { ...base, uShow: { value: this.v } }; this.unm = { ...base, uShow: { value: this.m } };
  }
  get count(): number { return this.rows.length / 16; }
  private put(c: V3, t0: number, d: V3, kind: number, life: number, w: number, hue: number, bright: number, hold: number, len: number, angle = 0): void { this.rows.push(c[0], c[1], c[2], t0, d[0], d[1], d[2], kind, life, w, this.r(), angle, hue, bright, hold, len); }
  /** On its way up: a thin line of light, `rise` seconds before it bursts. */
  private rocket(at: V3, t: number, rise: number, hue: Hue): void { for (let i = 0; i < 3; i++) this.put(at, t - i * 0.02, [0, 0, 0], 2, 0.02, 0.055 - i * 0.012, hue, 0.9 - i * 0.2, rise, 0); }
  /** A flower. 'kiku' opens round, 'willow' hangs down to the water, 'ring' is one circle. */
  flower(at: V3, t: number, o: { r?: number; rays?: number; hue?: Hue; hue2?: Hue; kind?: 'kiku' | 'willow' | 'ring'; rise?: number; w?: number; life?: number } = {}): void {
    const { r } = this, R = o.r ?? 4, n = o.rays ?? 90, kind = o.kind ?? 'kiku', willow = kind === 'willow', life = o.life ?? (willow ? 6.2 : 2.6), w = o.w ?? 0.05 + R * 0.006; this.rocket(at, t, o.rise ?? 0.9, o.hue ?? 0);
    for (let i = 0; i < n; i++) { const g = i * 2.39996, y = kind === 'ring' ? 0 : 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), k = R * (kind === 'ring' ? 1 : r.range(0.80, 1.04)), d: V3 = kind === 'ring' ? [Math.cos((i / n) * 6.2832) * k, Math.sin((i / n) * 6.2832) * k * 0.92, 0] : [Math.cos(g) * q * k, y * k, Math.sin(g) * q * k * 0.55]; this.put(at, t, d, 0, life * r.range(0.78, 1), w * r.range(0.7, 1.25), o.hue2 !== undefined && i % 3 === 0 ? o.hue2 : (o.hue ?? 0), r.range(0.65, 1), willow ? 0.55 : 0.25, willow ? 1.15 : 0.55); }
    for (let i = 0; i < n * 0.45; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), k = R * r.range(0.55, 1.05); this.put([at[0], at[1], at[2]], t + r.range(0.7, 1.6), [Math.cos(a) * Math.sin(b) * k, Math.cos(b) * k, Math.sin(a) * Math.sin(b) * k * 0.5], 3, r.range(1.2, willow ? 4 : 2), w * 0.9, 1, 0.8, 0, 0); }
    this.put(at, t, [0, 0, 0], 4, 1.6, R * 1.5, o.hue ?? 0, 0.55, 0, 0);
  }
  /** A sign written in sparks. Middle, second, edge of its square in metres. */
  sign(ch: string, at: V3, t: number, o: { size: number; known: boolean; hold: number; rise?: number; w?: number; life?: number } ): void {
    const S = o.size, hue: Hue = o.known ? 0 : 1; if (o.rise) this.rocket(at, t, o.rise, hue);
    for (const s of glyph(ch).strokes) { const c = s.curve, n = (c.length / 2 - 1) / 3; for (let i = 0; i < n; i++) { const q = i * 6, P = (u: number): readonly [number, number] => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u; return [a * c[q] + b * c[q + 2] + d * c[q + 4] + e * c[q + 6], a * c[q + 1] + b * c[q + 3] + d * c[q + 5] + e * c[q + 7]]; };
      let L = 0; for (let k = 0, p = P(0); k < 8; k++) { const p2 = P((k + 1) / 8); L += Math.hypot(p2[0] - p[0], p2[1] - p[1]); p = p2; } const m = Math.max(1, Math.round(L / 0.046)); for (let k = 0; k < m; k++) { const [x0, y0] = P(k / m), [x1, y1] = P((k + 1) / m), x = (x0 + x1) / 2 - 0.5, y = 0.5 - (y0 + y1) / 2, j = 0.004; this.put(at, t, [(x + this.r.range(-j, j)) * S, (y + this.r.range(-j, j)) * S, 0], 1, o.hold + (o.life ?? 1.5), (o.w ?? 0.030) * S * this.r.range(0.8, 1.2), hue, this.r.range(0.85, 1.1), o.hold, S * 0.030, Math.atan2(y0 - y1, x1 - x0)); } } }
    this.put(at, t, [0, 0, 0], 4, 1.2, S * 0.95, hue, 0.34, 0, 0);
  }
  /** Something happens at this second: a drum, a flash in the sky. */
  at(t: number, fn: () => void): void { this.events.push({ t, do: fn }); }
  done(): void {
    const n = this.count, d = new Float32Array(this.rows); this.events.sort((a, b) => a.t - b.t);
    const quad = (): InstancedBufferGeometry => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; }, col = (k: number) => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) a[i * 4 + c] = d[i * 16 + k * 4 + c]; const b = new InstancedBufferAttribute(a, 4); return b; }, at = ['iP', 'iD', 'iE', 'iC'].map((name, i) => [name, col(i)] as const);
    for (const u of [this.unm, this.uni]) { const g = quad(); for (const [name, b] of at) g.setAttribute(name, b); const m = new Mesh(g, this.ctx.own(fxMaterial(VERT, FRAG, u))); m.frustumCulled = false; m.visible = false; m.name = u === this.uni ? 'fireworks' : 'fireworks on the water'; this.ctx.mesh(m, 'fx'); this.meshes.push(m); }
    this.rows.length = 0; this.ctx.onUpdate((dt) => this.update(dt)); void DynamicDrawUsage;
  }
  start(at = 0): void { this.clock = at; this.running = true; this.next = 0; while (this.next < this.events.length && this.events[this.next].t < at) this.next++; }
  stop(): void { this.running = false; this.clock = -1; }
  get over(): boolean { return this.clock >= this.end; }
  private update(dt: number): void {
    if (this.running) { this.clock += dt * this.pace; while (this.next < this.events.length && this.events[this.next].t <= this.clock) this.events[this.next++].do(); if (this.clock > this.end + 8) this.running = false; }
    const on = this.running; for (const m of this.meshes) m.visible = on; this.v.x = this.m.x = this.clock;
  }
}
