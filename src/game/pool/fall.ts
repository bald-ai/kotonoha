/**
 * Small things in the air, by the dozen: snow that falls upwards, petals, bubbles, hearts, notes. One draw call, all in the shader.
 *   const f = new Fall(ctx);  f.go('petals', [x, y, z], 3, 12);     // around this point, 3 m wide, for 12 seconds
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4 } from 'three';
import { fxMaterial, U } from '../../core/materials';
import { FX_HIDE } from '../../core/look';
import type { SceneCtx } from '../../core/scene';
import { rng, type V3 } from '../../kit/geo';

export type Falling = 'snow' | 'petals' | 'bubbles' | 'hearts' | 'notes' | 'sparks';
const KIND: Record<Falling, number> = { snow: 0, petals: 1, bubbles: 2, hearts: 3, notes: 4, sparks: 5 }, N = 130;
const VERT = /* glsl */ `
precision highp float; in vec3 position; in vec4 iSeed; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; uniform vec3 uFwd; uniform vec3 uEye; uniform vec4 uBox; uniform vec4 uRun;
out vec2 vP; flat out vec4 vS; out float vDep; out float vA;
void main() {
  float k = uRun.x, t = uTime - uRun.y, life = k < .5 ? 5. : k < 1.5 ? 6. : k < 2.5 ? 3.2 : 4., q = t / life - iSeed.x, n = floor(q), f = q - n; vec3 h = fract(iSeed.yzw + n * vec3(.618, .381, .754));
  bool up = !(k > .5 && k < 1.5); float y = up ? f : 1. - f, H = k < .5 ? 1.7 : k < 1.5 ? 1.9 : 1.25; vec3 p = uBox.xyz + vec3((h.x - .5) * 2., y * H, (h.y - .5) * 1.5) * uBox.w; if (k > 1.5 && k < 2.5) p.xz = uBox.xz + (h.xy - .5) * uBox.w * vec2(1.1, .8);
  p.x += sin(uTime * (1.1 + h.z) + h.x * 20.) * .10 * uBox.w * (k < .5 ? .5 : 1.) + (k > .5 && k < 1.5 ? -f * .5 * uBox.w : 0.);
  float on = step(0., q) * step(uTime, uRun.z - (1. - f) * life * .0) * step(n * life + iSeed.x * life, uRun.z - uRun.y - .4), s = (k < .5 ? .020 : k < 1.5 ? .034 : k < 2.5 ? .030 : k < 4.5 ? .055 : .018) * (.6 + .8 * h.z) * sqrt(uBox.w) * 1.15;
  vA = on * smoothstep(0., .08, f) * smoothstep(1., .82, f); vec4 e = viewMatrix * vec4(p, 1.); float a = k > .5 && k < 1.5 ? uTime * (1.5 + h.y * 2.) + h.x * 9. : sin(uTime * 2. + h.x * 9.) * .3, c = cos(a), d = sin(a); vec2 v = position.xy; if (k > .5 && k < 1.5) v.y *= .55 + .45 * sin(uTime * 3. + h.z * 9.);
  e.xy += vec2(v.x * c - v.y * d, v.x * d + v.y * c) * s; vP = position.xy; vS = vec4(k, h); vDep = dot(p - uEye, uFwd); gl_Position = projectionMatrix * e;
}`;
const FRAG = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; flat in vec4 vS; in float vDep; in float vA; layout(location = 0) out vec4 o;
void main() {
  if (vA < .01 || hiddenAt(vDep)) discard; float k = vS.x, r = length(vP), a = 0.; vec3 c = vec3(1.), ink = vec3(.13, .15, .25); float e = 0.;
  if (k < .5) { float q = atan(vP.y, vP.x); a = smoothstep(.95, .75, r * (1. + .22 * cos(q * 6.))); c = vec3(.97, .98, 1.); }
  else if (k < 1.5) { vec2 p = vec2(vP.x, vP.y + .15); float d = length(vec2(p.x * 1.35, p.y)) + .28 * smoothstep(.12, .0, abs(p.x)) * smoothstep(.3, .9, p.y); a = smoothstep(.92, .80, d); c = mix(vec3(1., .83, .86), vec3(.96, .62, .70), smoothstep(.2, -.8, vP.y)); e = smoothstep(.72, .84, d); }
  else if (k < 2.5) { a = smoothstep(1., .92, r); float rim = smoothstep(.66, .84, r); c = mix(vec3(.80, .92, .98), vec3(1.), smoothstep(.30, .14, length(vP - vec2(-.35, .38)))); a *= mix(.32, 1., max(rim, smoothstep(.30, .2, length(vP - vec2(-.35, .38))))); }
  else if (k < 3.5) { vec2 p = vP * 1.15; p.y -= .22; p.x = abs(p.x); float d = p.x * p.x + pow(p.y * 1.15 - .72 * sqrt(p.x + 1e-4) + .28, 2.); a = smoothstep(.62, .50, d); c = mix(vec3(.93, .42, .46), vec3(1., .72, .72), smoothstep(.2, .0, length(vP - vec2(-.35, .3)))); e = smoothstep(.40, .52, d); }
  else if (k < 4.5) { vec2 p = vP; float d = min(length((p - vec2(-.30, -.55)) * vec2(1., 1.35)) - .30, max(abs(p.x - .02) - .065, abs(p.y - .10) - .62)); d = min(d, max(abs(p.x - .22) - .24, abs(p.y - .62 + p.x * .55) - .10)); a = smoothstep(.05, .0, d); c = vec3(.14, .16, .26); }
  else { a = smoothstep(1., .2, r); c = vec3(1., .90, .62); }
  if (a < .02) discard; c = mix(c, ink, e * .8); o = vec4(c * a * vA, a * vA);
}`;
export class Fall {
  private readonly box = { value: new Vector4(0, 0, 0, 1) }; private readonly run = { value: new Vector4(0, -100, -100, 0) }; private readonly mesh: Mesh;
  constructor(ctx: SceneCtx) {
    const g = new InstancedBufferGeometry(), r = rng(4), s = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) s[i] = r();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iSeed', new InstancedBufferAttribute(s, 4)); g.instanceCount = N;
    this.mesh = new Mesh(g, ctx.own(fxMaterial(VERT, FRAG, { uTime: U.uTime, uFwd: U.uFwd, uEye: U.uEye, tB: U.tB, uUse: U.uUse, uOut: U.uOut, uBox: this.box, uRun: this.run }))); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; ctx.fx.add(this.mesh); ctx.own({ dispose: () => g.dispose() });
    ctx.onUpdate(() => { this.mesh.visible = U.uTime.value < this.run.value.z + 7; });
  }
  go(kind: Falling, at: V3, wide: number, seconds: number): void { this.box.value.set(at[0], at[1], at[2], wide); this.run.value.set(KIND[kind], U.uTime.value, U.uTime.value + seconds, 0); }
}
