/**
 * What the snow keeps on the last evening: paw prints that lead somewhere and stop, the small hollow where it sat, and the rings of a heart.
 * All of it is a handful of quads whose numbers live in uniforms: nothing is uploaded, nothing is made while it runs.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4 } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, paintMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';

const quad = (n: number): InstancedBufferGeometry => { const g = new InstancedBufferGeometry(); g.setAttribute('corner', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iId', new InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)); g.instanceCount = n; return g; };
const lay = (ctx: SceneCtx, g: InstancedBufferGeometry, m: ReturnType<typeof paintMaterial>, layer: 'paint' | 'fx'): Mesh => { const o = new Mesh(g, ctx.own(m)); o.frustumCulled = false; o.matrixAutoUpdate = false; ctx.own(g); return ctx.mesh(o, layer) as Mesh; };

const N = 48;
const PAW_VERT = /* glsl */ `precision highp float; in vec2 corner; in float iId; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uPaw[${N}]; uniform vec4 uHow[${N / 4}]; out vec2 vP; out float vA; flat out float vI;
void main() { int i = int(iId + .5); vec4 s = uPaw[i]; float k = uHow[i / 4][i % 4], c = cos(s.w), n = sin(s.w); vec2 q = corner * .058; vec3 w = s.xyz + vec3(q.x * c + q.y * n, .012, q.y * c - q.x * n); vP = corner; vA = k; vI = iId; vec4 v = viewMatrix * vec4(w, 1.); gl_Position = k < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * vec4(v.xyz * .996, 1.); }`;
const PAW_FRAG = /* glsl */ `precision highp float; in vec2 vP; in float vA; flat in float vI; uniform sampler2D uNoise; uniform vec4 uTone; layout(location = 0) out vec4 o;
void main() { vec2 p = vP + (texture(uNoise, vP * .13 + vI * .37).rg - .5) * .16; float d = length((p - vec2(0., -.30)) * vec2(1.55, 1.9)) - .62; d = min(d, length((p - vec2(-.52, .16)) * vec2(1.5, 1.)) - .22); d = min(d, length((p - vec2(-.20, .52)) * vec2(1.4, 1.)) - .23); d = min(d, length((p - vec2(.20, .52)) * vec2(1.4, 1.)) - .23); d = min(d, length((p - vec2(.52, .16)) * vec2(1.5, 1.)) - .22);
  float a = smoothstep(.07, -.06, d) * vA * uTone.a; if (a < .01) discard; o = vec4(uTone.rgb * a, a); }`;

/** Paw prints. A ring of 48, the oldest disappear. */
export class Paws {
  private readonly at = { value: new Float32Array(N * 4) }; private readonly how = { value: new Float32Array(N) }; readonly tone = new Vector4(0.15, 0.21, 0.42, 0.74); private i = 0;
  constructor(ctx: SceneCtx) { lay(ctx, quad(N), paintMaterial(PAW_VERT, PAW_FRAG, { uPaw: this.at, uHow: this.how, uNoise: U.uNoise, uTone: { value: this.tone } }), 'paint'); }
  /** One print. yaw = the way it walks. */
  add(x: number, y: number, z: number, yaw: number, strength = 1): void { const i = this.i, a = this.at.value, o = i * 4; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw + Math.PI; this.how.value[i] = strength; this.i = (i + 1) % N; }
  /** A walk from a to b: left, right, left. */
  walk(from: readonly [number, number], to: readonly [number, number], y: (x: number, z: number) => number, step = 0.155): void { const dx = to[0] - from[0], dz = to[1] - from[1], L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), n = Math.floor(L / step), sx = Math.cos(yaw), sz = -Math.sin(yaw); for (let k = 0; k <= n; k++) { const t = k / Math.max(1, n), s = (k % 2 ? 1 : -1) * 0.038, x = from[0] + dx * t + sx * s, z = from[1] + dz * t + sz * s; this.add(x, y(x, z), z, yaw); } }
  clear(): void { this.how.value.fill(0); this.i = 0; }
}

const BED_VERT = /* glsl */ `precision highp float; in vec2 corner; in float iId; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uBed, uBed2; out vec2 vP; void main() { vP = corner; vec3 w = uBed.xyz + vec3(corner.x * uBed2.x, .005, corner.y * uBed2.y); vec4 v = viewMatrix * vec4(w, 1.); gl_Position = uBed.w < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * vec4(v.xyz * .9995, 1.); }`;
const BED_FRAG = /* glsl */ `precision highp float; in vec2 vP; uniform sampler2D uNoise; uniform vec4 uBed, uTone; layout(location = 0) out vec4 o;
void main() { vec2 p = vP * (1. + .12 * (texture(uNoise, vP * .16 + .3).r - .5)); float r = length(p), wall = smoothstep(1., .78, r) * smoothstep(.30, .95, r), side = dot(normalize(p + 1e-4), normalize(vec2(-.55, -.83)));
  float dark = wall * smoothstep(-.35, .9, side) * .95 + smoothstep(.92, .2, r) * .20, lit = wall * smoothstep(.1, .95, -side) * .55; vec3 c = mix(uTone.rgb, vec3(.70, .78, 1.), lit / max(lit + dark, .001)); float a = (dark + lit) * uBed.w; if (a < .01) discard; o = vec4(c * a, a); }`;
/** A small hollow in the snow, with its shaded side. */
export class Hollow { private readonly v = new Vector4(0, 0, 0, 0); private readonly s = new Vector4(0.2, 0.16, 0, 0); constructor(ctx: SceneCtx, tone: Vector4) { lay(ctx, quad(1), paintMaterial(BED_VERT, BED_FRAG, { uBed: { value: this.v }, uBed2: { value: this.s }, uNoise: U.uNoise, uTone: { value: tone } }), 'paint'); } put(x: number, y: number, z: number, rx: number, rz: number): void { this.v.set(x, y, z, this.v.w); this.s.set(rx, rz, 0, 0); } set show(k: number) { this.v.w = k; } get show(): number { return this.v.w; } }

const R = 5;
const RING_VERT = /* glsl */ `precision highp float; in vec2 corner; in float iId; uniform mat4 viewMatrix, projectionMatrix; uniform vec4 uRing[${R}]; uniform vec4 uAt4; out vec2 vP; out float vA; out float vDep; out float vR;
void main() { vec4 g = uRing[int(iId + .5)]; vR = .10 + 1.75 * (1. - pow(1. - clamp(g.x, 0., 1.), 1.7)); vA = g.y * smoothstep(0., .05, g.x) * pow(1. - clamp(g.x, 0., 1.), 1.5); vP = corner * (vR + .05); vec3 w = uAt4.xyz + vec3(vP.x, .014, vP.y); vec4 v = viewMatrix * vec4(w, 1.); vDep = -v.z; gl_Position = vA < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * v; }`;
const RING_FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `in vec2 vP; in float vA; in float vDep; in float vR; uniform sampler2D uNoise; layout(location = 0) out vec4 o;
void main() { if (hiddenAt(vDep - .10)) discard; float r = length(vP), n = texture(uNoise, vP * .31 + vR).r - .5, d = abs(r - vR + n * .03), w = .017 + .012 * n, a = (smoothstep(w, w * .25, d) + .30 * exp(-d * d * 420.)) * vA * 1.35; if (a < .004) discard; o = vec4(vec3(.98, .23, .16) * a, a * .62); }`;
/** Her heart, seen: small red rings that run out over the snow. */
export class Heart {
  private readonly ring = { value: new Float32Array(R * 4) }; private readonly at = new Vector4(); private i = 0;
  constructor(ctx: SceneCtx) { lay(ctx, quad(R), fxMaterial(RING_VERT, RING_FRAG, { ...ctx.app.pipe.fxUniforms, uRing: this.ring, uAt4: { value: this.at }, uNoise: U.uNoise }) as ReturnType<typeof paintMaterial>, 'fx'); ctx.onUpdate((dt) => { const a = this.ring.value; for (let i = 0; i < R; i++) if (a[i * 4 + 1] > 0) { a[i * 4] += dt / 1.9; if (a[i * 4] >= 1) a[i * 4 + 1] = 0; } }); }
  put(x: number, y: number, z: number): void { this.at.set(x, y, z, 0); }
  beat(strength = 1): void { const o = this.i * 4, a = this.ring.value; a[o] = 0; a[o + 1] = strength; this.i = (this.i + 1) % R; }
  stop(): void { const a = this.ring.value; for (let i = 0; i < R; i++) a[i * 4 + 1] *= 0.4; }
}
