/**
 * IV-D: steam. Over every cup it stands like a small mountain: a wide foot, a thin crooked top that breaks off, and the sun behind it. One draw call for all.
 *
 *   const steam = new Steam(ctx, [{ at, size, high }, …]);  steam.on[i] = 0..1  how much comes out of source i
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4 } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { rng, type V3 } from '../kit/geo';

const V = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iA; in vec2 iB; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uOn[5]; uniform vec4 uUp[5]; uniform vec4 uWind; uniform float uTime;
out vec2 vP; out float vK; out float vDep; out vec2 vS;
void main() {
  int i = int(iB.x + .5); float on = uOn[i >> 2][i & 3]; vK = on; vP = vec2(position.x, position.y); vS = vec2(iB.y, iB.y * 7.1);
  vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); float up = position.y * iA.w * (.35 + .65 * on), lean = uWind.x * uWind.y * .22 * position.y * position.y * iA.w;
  vec3 p = iA.xyz; p.y += uUp[i >> 2][i & 3]; vec4 q = viewMatrix * vec4(p + r * (position.x * iA.w * .30 + lean) + vec3(0., up, 0.), 1.); vDep = -q.z; gl_Position = on < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * q;
}`;
const F = /* glsl */ `
precision highp float;
in vec2 vP; in float vK; in float vDep; in vec2 vS; uniform sampler2D uNoise; uniform float uTime; uniform vec4 uSunK;   // colour of the light, how strong the sun stands behind
${FX_HIDE}
layout(location = 0) out vec4 o;
void main() {
  if (hiddenAt(vDep - .25)) discard;
  float y = vP.y, t = uTime * .16, s = vS.x; vec2 n1 = textureLod(uNoise, vec2(s * .37 + vP.x * .10, y * .34 - t * .62 + s), 0.).rg - .5, n2 = textureLod(uNoise, vec2(s * .71 + vP.x * .34, y * .95 - t * 1.35 + s * 3.), 0.).rg - .5;
  float x = vP.x + n1.x * 1.15 * smoothstep(.02, .75, y) + n2.x * .34 * smoothstep(.1, .8, y), w = mix(.23, .09, smoothstep(0., .22, y)) + .20 * smoothstep(.25, .75, y) * (.6 + n1.y);
  float d = 1. - abs(x) / max(w, .02), a = smoothstep(-.05, .62, d) * smoothstep(1., .42, y + n2.y * .30) * smoothstep(0., .05, y), hole = smoothstep(.30, .62, n2.y + .5 + y * .22); a *= mix(1., .45, hole * smoothstep(.2, .6, y));
  float rim = smoothstep(.55, .10, d) * smoothstep(-.02, .12, d); vec3 C = mix(vec3(.985, .965, .95), uSunK.rgb, .30 + .60 * rim * uSunK.a); a *= vK * (.40 + .30 * rim);
  o = vec4(C * a, a);
}`;
export class Steam {
  readonly on = new Float32Array(20); /** how far each cup is off the table: the steam goes with it */ readonly up = new Float32Array(20); readonly sun = new Vector4(1, 0.86, 0.60, 0.5); readonly mesh: Mesh;
  constructor(readonly ctx: SceneCtx, sources: readonly { at: V3; high: number; n?: number }[]) {
    const g = new InstancedBufferGeometry(), a: number[] = [], b: number[] = [], r = rng(33); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    sources.forEach((s, i) => { for (let k = 0; k < (s.n ?? 1); k++) { a.push(s.at[0] + (k ? r.range(-0.1, 0.1) * s.high : 0), s.at[1], s.at[2], s.high * r.range(0.82, 1.22)); b.push(i, r.range(0.1, 9)); } });
    g.setAttribute('iA', new InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('iB', new InstancedBufferAttribute(new Float32Array(b), 2)); g.instanceCount = a.length / 4;
    this.mesh = new Mesh(g, ctx.own(fxMaterial(V, F, { uTime: U.uTime, uWind: U.uWind, uNoise: U.uNoise, uOn: { value: this.on }, uUp: { value: this.up }, uSunK: { value: this.sun }, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); this.mesh.frustumCulled = false; this.mesh.visible = false; ctx.mesh(this.mesh, 'fx'); ctx.own(g);
  }
  private readonly want = new Float32Array(20);
  /** Source i wants this much. It gets there by itself. */ set(i: number, k: number, now = false): void { this.want[i] = k; if (now) this.on[i] = k; }
  update(dt: number): void { let any = 0; for (let i = 0; i < 20; i++) { const d = this.want[i] - this.on[i]; if (d !== 0) this.on[i] = Math.abs(d) < 0.004 ? this.want[i] : this.on[i] + d * Math.min(1, dt * (d > 0 ? 0.9 : 2.2)); any += this.on[i]; } this.mesh.visible = any > 0.01; }
}
