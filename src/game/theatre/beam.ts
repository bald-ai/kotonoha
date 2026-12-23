/** Light you can see: the two cones under the lamps of が, laid over the finished print. Puppets stand in front of them. */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh } from 'three';
import { FX_HIDE } from '../../core/look';
import { fxMaterial, U } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import type { Jobs } from './tools';

const VERT = /* glsl */ `
precision highp float;
in vec3 position; in float iN; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec4 uBeam[2]; uniform vec3 uBase;
out vec2 vP; out float vK; out float vDep;
void main() { vec4 b = uBeam[int(iN + .5)]; float v = position.y, w = mix(.17, 1.12, v); vec3 p = uBase + vec3(b.x + position.x * w + b.w * v * 3., b.y * (1. - v) + .02, -1.72); vP = vec2(position.x, v); vK = b.z; vec4 e = viewMatrix * vec4(p, 1.); vDep = -e.z; gl_Position = projectionMatrix * e * step(.01, b.z); }`;
const FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in float vK; in float vDep; uniform vec4 uNight; layout(location = 0) out vec4 o;
void main() { if (hiddenAt(vDep)) discard; float e = smoothstep(1., .72, abs(vP.x)), a = vK * e * mix(.52, .20, vP.y); vec3 c = mix(vec3(1., .95, .80), vec3(1., .82, .48), uNight.x); o = vec4(c * a, a * mix(.75, .18, uNight.x)); }`;
/** One draw call for both, nothing when nobody has the lamp. */
export function beams(ctx: SceneCtx, tags: Jobs, base: { x: number; y: number; z: number }): Mesh {
  const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iN', new InstancedBufferAttribute(new Float32Array([0, 1]), 1)); g.instanceCount = 2;
  const m = new Mesh(g, ctx.own(fxMaterial(VERT, FRAG, { uBeam: { value: tags.beam }, uBase: { value: base }, uNight: U.uNight, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); m.frustumCulled = false;
  ctx.mesh(m, 'fx'); ctx.onUpdate(() => { m.visible = tags.beam[2] > 0.01 || tags.beam[6] > 0.01; });
  return m;
}
