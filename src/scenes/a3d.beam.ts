/** III-D: the searchlight's light in the air: a long golden wedge, with the snow that falls through it. */
import { BufferAttribute, BufferGeometry, Mesh, Vector4 } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';

export class Beam {
  private readonly a = new Vector4(0, -90, 0, 0); private readonly d = new Vector4(-1, 0.2, 0, 26); private readonly mesh: Mesh;
  constructor(ctx: SceneCtx) {
    const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    this.mesh = ctx.mesh(new Mesh(q, ctx.own(fxMaterial(/* glsl */ `precision highp float; in vec3 position; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uRayA; uniform vec4 uRayD; uniform vec3 uEye; out vec2 vP; out float vDep;
void main() { vec3 p = uRayA.xyz + uRayD.xyz * (position.x * uRayD.w), s = normalize(cross(uRayD.xyz, uEye - uRayA.xyz)); p += s * position.y * (.44 + position.x * uRayD.w * .115); vP = position.xy; vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z - .7; gl_Position = projectionMatrix * e; }`,
    `precision highp float;${FX_HIDE}` + /* glsl */ `in vec2 vP; in float vDep; uniform vec4 uRayA; uniform vec4 uRayD; uniform float uTime; layout(location = 0) out vec4 o;
float h2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  if (hiddenAt(vDep)) discard; float l = vP.x * uRayD.w, e = abs(vP.y), a = smoothstep(1., .50, e) * exp(-l * .055) * smoothstep(1., .55, vP.x) * (.72 + .28 * smoothstep(.8, 0., e)), w = .44 + l * .115; if (a < .003) discard;
  vec2 q = vec2(l, vP.y * w) * 2.6 + vec2(uTime * -.35, uTime * 1.7), c = floor(q), f = fract(q) - .5; float h = h2(c); vec2 k = f - (vec2(h2(c + 3.1), h2(c + 9.7)) - .5) * .6; float s = smoothstep(.15, .04, length(k)) * step(.72, h);
  vec3 C = vec3(1., .86, .56) * a * .62 + vec3(1., .97, .88) * s * a * .8; C *= uRayA.w; o = vec4(C, a * uRayA.w * .30); }`, { uRayA: { value: this.a }, uRayD: { value: this.d }, uEye: U.uEye, uTime: U.uTime, ...ctx.app.pipe.fxUniforms }))), 'fx'); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** Lens, direction (unit), brightness 0..1, metres. */
  shine(x: number, y: number, z: number, dx: number, dy: number, dz: number, power: number, length = 26): void { this.a.set(x, y, z, power); this.d.set(dx, dy, dz, length); this.mesh.visible = power > 0.004; }
}
