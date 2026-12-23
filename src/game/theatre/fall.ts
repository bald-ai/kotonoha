/** Snow, rain and petals on the stage itself, behind the actors: one draw call, everything happens in the vertex shader. */
import { Vector3, type Mesh } from 'three';
import { worldMaterial } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { stageLit } from './light';

const N = 150;
export class Fall {
  /** snow, rain, petals: 0..1 */
  readonly k = new Vector3();
  readonly mesh: Mesh;
  constructor(ctx: SceneCtx, base: { x: number; y: number; z: number }, word: number) {
    const g = ctx.geo(61); g.poly(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [Math.cos(a), Math.sin(a), 0] as const; }), { color: '#ffffff', kind: 'paper', word, line: 'thin' });
    this.mesh = ctx.instances(g, Array.from({ length: N }, () => ({ at: [0, 0, 0] as const })), { shadow: false, material: ctx.own(worldMaterial(stageLit({
      inst: true, double: true, head: 'uniform vec3 uFallK; uniform vec3 uFallB;', uniforms: { uFallK: { value: this.k }, uFallB: { value: new Vector3(base.x, base.y, base.z) } },
      vert: /* glsl */ `
      { float id = float(gl_InstanceID), a = fract(sin(id * 12.9898 + 1.) * 43758.5453), b = fract(a * 91.7 + .37), c = fract(b * 57.3 + .11), kd = id < 70. ? 0. : id < 112. ? 1. : 2., on = kd < .5 ? uFallK.x : kd < 1.5 ? uFallK.y : uFallK.z;
        float sp = kd < .5 ? .62 : kd < 1.5 ? 6.5 : .8, T = uTime * sp * (.75 + .5 * a) + b * 40., y = 4.4 - mod(T, 4.6), sway = kd < .5 ? .22 : kd < 1.5 ? 0. : .5;
        vec3 at = uFallB + vec3((c - .5) * 9.5 + sin(uTime * (.8 + a) + b * 6.3) * sway + (kd > .5 && kd < 1.5 ? (4.4 - y) * -.10 : 0.), y, mix(-2.55, -.35, fract(c * 37.)));
        vec2 s = kd < .5 ? vec2(.045 + .05 * a) : kd < 1.5 ? vec2(.011, .20) : vec2(.105, .062) * (.8 + .5 * b); float r = kd < .5 ? 0. : kd < 1.5 ? -.10 : uTime * (1. + a) + b * 6.3; float flat_ = kd > 1.5 ? .35 + .65 * abs(sin(uTime * (1.3 + c) + a * 6.3)) : 1.;
        vec2 q = position.xy * s * vec2(1., flat_); q = vec2(q.x * cos(r) - q.y * sin(r), q.x * sin(r) + q.y * cos(r));
        wp = a < on ? at + vec3(q, 0.) : vec3(0., -80., 0.); n = vec3(0., 0., 1.); col.rgb = kd < .5 ? vec3(.97, .98, 1.) : kd < 1.5 ? vec3(.44, .58, .76) : mix(vec3(.95, .72, .78), vec3(.99, .93, .93), b); }`,
    }))) });
    this.mesh.frustumCulled = false;
    ctx.onUpdate(() => { this.mesh.visible = this.k.x + this.k.y + this.k.z > 0.01; });
  }
}
