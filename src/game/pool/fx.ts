/**
 * Water that flies: drops, splashes, and forty sheets of paper that go up like a fountain. Everything moves in the shader; an event only
 * writes the few instances it uses.
 */
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4, type RawShaderMaterial } from 'three';
import { fxMaterial, U, worldMaterial, MAT } from '../../core/materials';
import { FX_HIDE } from '../../core/look';
import type { SceneCtx } from '../../core/scene';
import { CH_ALWAYS, rgb, rng, type Col, type V3 } from '../../kit/geo';

const MAX = 220, r = rng(77);

const VERT = /* glsl */ `
precision highp float; precision highp int;
in vec3 position; in vec4 iFrom; in vec4 iMove; in vec4 iTint;   // place, birth · speed, size · colour, height of the water
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; uniform vec3 uFwd; uniform vec3 uEye;
out vec2 vP; out vec4 vC; out float vDep;
void main() {
  float t = uTime - iFrom.w, g = 9.2 * iMove.w * 7. / max(iMove.w * 7., .55); vec3 p = iFrom.xyz + iMove.xyz * t - vec3(0., .5 * 9.4 * t * t, 0.), v = iMove.xyz - vec3(0., 9.4 * t, 0.);
  float on = step(0., t) * step(t, 4.) * step(iTint.w, p.y);
  vec4 e = viewMatrix * vec4(p, 1.); vec2 d = (viewMatrix * vec4(v, 0.)).xy; float sp = length(d); d = sp > .01 ? d / sp : vec2(0., 1.);
  vec2 q = vec2(position.x, position.y * (1. + min(1.6, sp * .16))); q = vec2(q.x * d.y + q.y * d.x, -q.x * d.x + q.y * d.y);
  e.xy += q * iMove.w * on * smoothstep(0., .05, t); vP = position.xy; vC = vec4(iTint.rgb, on); vDep = dot(p - uEye, uFwd); gl_Position = projectionMatrix * e;
}`;
const FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in vec4 vC; in float vDep; layout(location = 0) out vec4 o;
void main() { if (vC.a < .5) discard; float d = length(vP * vec2(1., .92) + vec2(0., .1 * vP.y)); if (d > 1. || hiddenAt(vDep)) discard; float rim = smoothstep(.62, .92, d), sh = smoothstep(.25, .0, length(vP - vec2(-.3, .35))); vec3 c = mix(vC.rgb, vec3(.10, .16, .30), rim * .85); c = mix(c, vec3(1.), sh); o = vec4(c * smoothstep(1., .9, d), smoothstep(1., .9, d)); }`;

export class Drops {
  private readonly from: InstancedBufferAttribute; private readonly move: InstancedBufferAttribute; private readonly tint: InstancedBufferAttribute;
  private next = 0;
  constructor(ctx: SceneCtx) {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = MAX;
    const a = () => { const x = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4); x.setUsage(DynamicDrawUsage); return x; };
    this.from = a(); this.move = a(); this.tint = a(); (this.from.array as Float32Array).fill(-1e6);
    g.setAttribute('iFrom', this.from); g.setAttribute('iMove', this.move); g.setAttribute('iTint', this.tint);
    const p = ctx.app.pipe as unknown as { fxUniforms?: Record<string, { value: unknown }> };
    const m = fxMaterial(VERT, FRAG, { uTime: U.uTime, uFwd: U.uFwd, uEye: U.uEye, tB: U.tB, uUse: U.uUse, uOut: U.uOut }); void p;
    const mesh = new Mesh(g, ctx.own(m)); mesh.frustumCulled = false; mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false; ctx.fx.add(mesh); ctx.own({ dispose: () => g.dispose() });
  }
  /** One drop: from, speed, size in metres; it is gone when it falls below `floor`. */
  drop(at: V3, v: V3, size: number, floor: number, color: Col = '#cfe6f2', late = 0): void {
    const i = this.next; this.next = (i + 1) % MAX; const c = rgb(color), a = this.from.array as Float32Array, b = this.move.array as Float32Array, d = this.tint.array as Float32Array, o = i * 4;
    a[o] = at[0]; a[o + 1] = at[1]; a[o + 2] = at[2]; a[o + 3] = U.uTime.value + late; b[o] = v[0]; b[o + 1] = v[1]; b[o + 2] = v[2]; b[o + 3] = size; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = floor;
    for (const x of [this.from, this.move, this.tint]) { x.addUpdateRange(o, 4); x.needsUpdate = true; }
  }
  /** Something breaks through the surface: a ring of drops outwards and up. k = size of the event in metres. */
  splash(x: number, y: number, z: number, k: number, n = 26): void {
    for (let i = 0; i < n; i++) { const a = r() * 6.283, s = r.range(0.35, 1) * Math.sqrt(k), out = r.range(0.7, 1.9) * s; this.drop([x + Math.cos(a) * k * 0.28, y + 0.02 * k, z + Math.sin(a) * k * 0.28], [Math.cos(a) * out, r.range(2.0, 4.6) * s, Math.sin(a) * out * 0.8], r.range(0.018, 0.05) * Math.pow(k, 0.75), y - 0.01, i % 3 ? '#d6ebf5' : '#7fb2d6', r() * 0.06); }
  }
  /** Water runs off something that has just come up. */
  drip(x: number, y: number, z: number, k: number, floor: number, n = 8, seconds = 1.2): void { for (let i = 0; i < n; i++) this.drop([x + r.bell() * k * 0.5, y + r.bell() * k * 0.2, z + r.bell() * k * 0.3], [r.bell() * 0.15, 0, r.bell() * 0.15], r.range(0.015, 0.034) * Math.pow(k, 0.7), floor, '#cfe6f2', r() * seconds); }
}

/** Forty sheets go up like a fountain and come down like snow, and lie there. */
const SHEETS = 40;
export class Sheets40 {
  private readonly uGo = { value: new Vector4(0, 0, 0, -1e4) }; private readonly uTo = { value: new Vector4(1, 0, 1, 0) };
  private readonly mesh: Mesh;
  constructor(ctx: SceneCtx, o: { color?: Col } = {}) {
    const g = ctx.geo(5); g.box(0.21, 0.004, 0.297, { color: o.color ?? '#fbf7ee', kind: 'paper', word: CH_ALWAYS, line: 'normal' }).cuts(3, 'x'); const rr = rng(9);
    const vert = /* glsl */ `{ float h1 = fract(iaux.y * .6180), h2 = fract(iaux.y * .3819 + .21), h3 = fract(iaux.y * .7548 + .5), t = (uTime - uGo.w) - h1 * .7;
      vec3 c = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz, q = wp - (modelMatrix * vec4(c, 1.)).xyz; float up = clamp(t / .85, 0., 1.), dn = clamp((t - .75) / (2.2 + h2 * 1.4), 0., 1.), S = uTo.w;
      vec3 land = vec3(uTo.x, uTo.y, uTo.z) + vec3(cos(h1 * 6.28) * (.25 + h2) * 1.35, .012 + h3 * .02, sin(h1 * 6.28) * (.25 + h2) * .8) * S; vec3 topP = uGo.xyz + vec3((h2 - .5) * 1.0, 1.9 + h3 * .8, (h1 - .5) * .7) * S;
      float e = 1. - (1. - up) * (1. - up); vec3 at = mix(uGo.xyz, topP, e); float fl = dn * dn * (3. - 2. * dn); at = mix(at, land, dn * .85 + fl * .15); at.x += sin(t * 2.6 + h1 * 9.) * .22 * S * dn * (1. - dn) * 4. * .6; 
      float still = step(.999, dn), a1 = (1. - still) * (t * (3. + 4. * h2) + h1 * 6.), a2 = (1. - still) * sin(t * 3.1 + h2 * 6.) * .8, yaw2 = h3 * 6.28; q *= S * step(0., t) * (.25 + .75 * smoothstep(0., .25, t));
      q.y += sin(q.x * 9. / S + t * 6.) * .02 * S * (1. - still) + abs(q.x) * .12;
      q = vec3(q.x, q.y * cos(a1) - q.z * sin(a1), q.y * sin(a1) + q.z * cos(a1)); q = vec3(q.x * cos(a2) - q.y * sin(a2), q.x * sin(a2) + q.y * cos(a2), q.z); q = vec3(q.x * cos(yaw2) + q.z * sin(yaw2), q.y, q.z * cos(yaw2) - q.x * sin(yaw2)); wp = at + q; }`;
    const m: RawShaderMaterial = ctx.own(worldMaterial({ inst: true, head: 'uniform vec4 uGo; uniform vec4 uTo;', vert, uniforms: { uGo: this.uGo, uTo: this.uTo }, double: true })); void MAT;
    this.mesh = ctx.instances(g, Array.from({ length: SHEETS }, () => ({ at: [0, 0, 0] as V3, yaw: rr() * 0.01 })), { shadow: false, material: m }); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  get visible(): boolean { return this.mesh.visible; }
  /** From the water at `from`, coming down around `to`; size 1 = real paper. `lying`: they are there already (after a reload). */
  go(from: V3, to: V3, size: number, lying = false): void { this.mesh.visible = true; this.uGo.value.set(from[0], from[1], from[2], lying ? -1e3 : U.uTime.value); this.uTo.value.set(to[0], to[1], to[2], size); }
  gone(): void { this.mesh.visible = false; }
}
