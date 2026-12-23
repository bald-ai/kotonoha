/** Thin brush lines of wind that run from one place to another. One draw call, all motion on the graphics card; nothing is drawn while there is no wind. */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import { fxMaterial, U } from '../core/materials';
import { rgb, type V3 } from '../kit/geo';

const SEG = 40, MAX = 10;
const VERT = /* glsl */ `
precision highp float;
in vec2 position;            // along 0..1, side -1..1
in vec4 wA; in vec4 wB; in vec4 wC;   // from + start time, to + seconds, bend + width in pixels
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform float uTime; uniform vec3 uEye; uniform vec3 uFwd; uniform float uFocal;
out vec2 vP; out float vA;
vec3 path(float s) {
  vec3 m = (wA.xyz + wB.xyz) * .5 + wC.xyz, p = mix(mix(wA.xyz, m, s), mix(m, wB.xyz, s), s);
  float L = distance(wA.xyz, wB.xyz), e = smoothstep(0., .25, s) * smoothstep(1., .75, s);
  float c = clamp((s - .42) / .22, 0., 1.), r = min(.55, L * .11) * e;          // one small curl on the way
  vec3 side = normalize(cross(uFwd, vec3(0., 1., 0.)));
  p += (side * sin(c * 6.2832) * .9 + vec3(0., 1. - cos(c * 6.2832), 0.)) * r + vec3(0., sin(s * 9. + wA.w) * .10 * e, 0.);
  return p;
}
void main() {
  float t = (uTime - wA.w) / wB.w;
  gl_Position = vec4(2., 2., 2., 1.); vP = vec2(0.); vA = 0.;
  if (t <= 0. || t >= 1.) return;
  float head = t * 1.45, tail = head - .45, s = mix(max(0., tail), min(1., head), position.x);
  vec3 p = path(s), d = path(min(1., s + .012)) - path(max(0., s - .012)), v = normalize(p - uEye);
  float px = uFocal / max(1., dot(p - uEye, uFwd));
  vec3 n = normalize(cross(d + vec3(1e-5), v));
  float w = wC.w * sin(3.1416 * clamp(position.x, .02, .98)) / px;
  p += n * position.y * w * .5;
  vP = position; vA = smoothstep(0., .12, t) * smoothstep(1., .8, t);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FRAG = /* glsl */ `
precision highp float;
in vec2 vP; in float vA; uniform vec3 uCol; layout(location = 0) out vec4 o;
void main() { float a = vA * smoothstep(1., .55, abs(vP.y)) * .85; if (a < .01) discard; o = vec4(uCol * a, a); }`;

export class WindLines {
  readonly mesh: Mesh;
  private readonly a = new InstancedBufferAttribute(new Float32Array(MAX * 4).fill(-99), 4);
  private readonly b = new InstancedBufferAttribute(new Float32Array(MAX * 4).fill(1), 4);
  private readonly c = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private readonly focal = { value: 1000 };
  private readonly col = { value: new Vector3(...rgb('#2b2a33')) };
  private next = 0;
  private until = -1;

  constructor(private readonly ctx: SceneCtx) {
    const g = new InstancedBufferGeometry(), p: number[] = [], idx: number[] = [];
    for (let i = 0; i <= SEG; i++) { p.push(i / SEG, -1, i / SEG, 1); if (i < SEG) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 2)); g.setIndex(idx);
    g.setAttribute('wA', this.a); g.setAttribute('wB', this.b); g.setAttribute('wC', this.c); g.instanceCount = MAX;
    this.mesh = new Mesh(g, ctx.own(fxMaterial(VERT, FRAG, { uTime: U.uTime, uEye: U.uEye, uFwd: U.uFwd, uFocal: this.focal, uCol: this.col })));
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; this.mesh.visible = false;
    ctx.fx.add(this.mesh); ctx.own(g);
    ctx.onUpdate(() => { if (this.mesh.visible && U.uTime.value > this.until) this.mesh.visible = false; });
  }
  /** A line of wind from here to there. Returns after it has arrived. */
  async send(from: V3, to: V3, o: { seconds?: number; bend?: V3; width?: number; delay?: number } = {}): Promise<void> {
    const i = this.next++ % MAX, app = this.ctx.app, d = o.seconds ?? 1.1, t0 = app.time + (o.delay ?? 0), up = o.bend ?? [0, 0.5 + Math.hypot(to[0] - from[0], to[2] - from[2]) * 0.12, 0];
    this.focal.value = app.height / (2 * Math.tan((app.cam.cam.fov * Math.PI) / 360));
    const c = rgb(app.mood.num('night') > 0.5 ? '#e8eef5' : '#2b2a33'); this.col.value.set(c[0], c[1], c[2]);
    this.a.setXYZW(i, from[0], from[1], from[2], t0); this.b.setXYZW(i, to[0], to[1], to[2], d); this.c.setXYZW(i, up[0], up[1], up[2], o.width ?? 3.2);
    this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true;
    this.until = Math.max(this.until, t0 + d + 0.1); this.mesh.visible = true;
    await this.ctx.wait((o.delay ?? 0) + d * 0.72);
  }
}
