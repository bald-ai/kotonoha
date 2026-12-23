/**
 * The river in front of the theatre: one sheet of water that shows the lit stage upside down, columns of lantern light, rings, and the road the
 * moon lays across it. The idea of the flat mirror (turn a mesh upside down, slide every vertex along the line of sight onto the surface, cut it
 * into strips) is the ferry's, src/scenes/a2s1.water.ts; the numbers here are for a low camera and one very bright house.
 *
 *   const r = new River(ctx, { word, level: -0.62, shot: SHOTS.main, moon: [x, z], deck: [x0, z0, x1, z1], islets });
 *   r.flow = 1;  r.road = 1;  r.shine(0, x, y, z, 1);  r.ring(x, z);  r.mirror(mesh)
 */
import { BackSide, BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector2, Vector4, type IUniform, type RawShaderMaterial } from 'three';
import type { Shot } from '../../core/camera';
import { JOINTS_MAX, paintMaterial, U, worldMaterial } from '../../core/materials';
import type { Puppet } from '../../core/puppet';
import type { SceneCtx } from '../../core/scene';
import { STAGE } from './light';

const ISL = 12, SHINE = 30, RINGS = 12;
const HEAD = /* glsl */ `
uniform vec4 uMain;            // eye of the main camera, w = height of the water
uniform vec4 uPath;            // direction of the moon (x, z), how far the road has rolled (0..1), strength
uniform vec4 uIsl[${ISL}];     // x, z, 1 / rx, 1 / rz
uniform vec4 uDeck;            // middle and half size of the boards
uniform vec4 uRun;             // clock, warmth in front of the stage, -, -
float hsh(float n) { return fract(sin(n * 91.345) * 47453.5453); }
`;
const STRIPS = /* glsl */ `
float lineAt(vec2 P, float n) { return -27. * log(distance(P, uMain.xz)) + (n - .5) * 1.6; }
float strips(vec2 P, float q, float t) { float i = floor(q), f = abs(fract(q) - .5) * 2., h = hsh(i); float a = .5 + .5 * sin(P.x * (.55 + .5 * h) + h * 40. + t * (.55 + .5 * h)), b = .5 + .5 * sin(P.x * 1.9 - h * 90. - t * .8); return smoothstep(.0, .22, .94 - f - .56 * a * b - .10 * h); }
`;
const WATER = /* glsl */ `
{
  vec2 P = W.xz, a = P - uMain.xz; float L = length(a), t = uRun.x;
  float fl = floodAt(W, vRev, vRevX.x);
  vec4 n1 = texture(uNoise, P * vec2(.017, .050) + vec2(-t * .0040, t * .0012)), n2 = texture(uNoise, vec2(P.x * .085 - t * .012, P.y * .16));
  float shore = 9.; for (int i = 0; i < ${ISL}; i++) { vec4 s = uIsl[i]; if (s.z <= 0.) break; vec2 d = P - s.xy; float e = length(d * s.zw); shore = min(shore, (e - 1.) / max(length(d * s.zw * s.zw) / max(e, .001), .001)); }
  { vec2 d = abs(P - uDeck.xy) - uDeck.zw; shore = min(shore, length(max(d, 0.)) + min(max(d.x, d.y), 0.)); }
  shore += (n2.r - .5) * .28;
  float near = exp(-max(shore, 0.) * .8), q = lineAt(P, n1.r) + near * 1.1, i = floor(q), f = abs(fract(q) - .5) * 2., h = hsh(i), aa = fwidth(q) * 1.2;
  float pr = texture(uNoise, vec2(P.x * (.034 + .02 * h) - t * (.0065 + .008 * h), i * .137 + .07)).r, on = smoothstep(.535, .66, pr) * (1. - smoothstep(.2, .9, near));
  float strand = (1. - smoothstep(.10 * on, .10 * on + .10 + aa, f)) * on * smoothstep(1.6, .7, aa);
  float rq = shore * 2.4 - t * .16 + (n1.g - .5) * .9, rr = abs(fract(rq) - .5) * 2., rh = hsh(floor(rq) + 3.), arcs = texture(uNoise, vec2(atan(P.y, P.x) * .9 + rh * 7., rh)).g;
  float ripple = (1. - smoothstep(.10, .26 + fwidth(rq) * 1.5, rr)) * smoothstep(.42, .56, arcs) * step(.02, shore) * smoothstep(1.7, .4, shore) * smoothstep(1.4, .5, fwidth(rq));
  float foot = smoothstep(.13, .04, abs(shore - .08));
  float z = P.y + (nz.r - .5) * 5. + (n1.g - .5) * 3.; float gr = texture(uPaperT, vec2(P.x * .035, q * .031)).a - .5;
  float nt = uNight.x;
  vec3 deep = mix(vec3(.23, .46, .66), vec3(.035, .070, .185), nt), mid = mix(vec3(.38, .62, .76), vec3(.070, .150, .320), nt), far_ = mix(vec3(.74, .85, .88), vec3(.20, .33, .52), nt);
  vec3 w = mix(deep, mid, smoothstep(13., -6., z)); w = mix(w, far_, smoothstep(-9., -42., z)); w *= 1. + gr * .30 + (n2.g - .5) * .14;
  w = mix(w, w * 1.55 + vec3(.03, .05, .07), strand * .75); w = mix(w, w * 1.7 + vec3(.05, .08, .10), ripple * .8); w = mix(w, mix(vec3(.93, .96, .95), vec3(.62, .74, .84), nt), foot * .55 * smoothstep(.45, .6, n2.g + .1)); w *= 1. - .34 * smoothstep(.9, 0., shore) * (1. - foot);
  // the house lights the water in front of it
  { float hx = P.x / 9.5, hz = (P.y - 4.) / 8.5; float g = exp(-hx * hx * 1.6) * smoothstep(1., .0, hz) * step(0., hz + .4); w += vec3(.36, .19, .06) * g * uRun.y * (.55 + .8 * n1.r) * nt; }
  // the road of the moon: short strokes, one under the other, wider the closer they come. It rolls out from the far side
  if (uPath.z > .001) {
    vec2 u = uPath.xy; float al = dot(a, u), ac = dot(a, vec2(-u.y, u.x)) / al * 40., pq = q * 1.5 + (n2.r - .5) * .5, pi = floor(pq), pf = abs(fract(pq) - .5) * 2., ph = hsh(pi + 11.), tw = sin(t * (1.1 + ph * 1.6) + ph * 40.);
    float come = smoothstep(0., 8., al - mix(110., 14., uPath.z)), grow = mix(.75, 2.3, smoothstep(80., 26., L)), len = grow * (.42 + .52 * ph + .14 * tw), off = (hsh(pi + 5.) - .5) * grow * .60, x = abs(ac - off) / len, body = (1. - smoothstep(.55, .62 + aa * 1.6, pf / max(1. - x * x, .001) * .72)) * step(x, 1.);
    float off2 = off + (ph - .5) * grow * 2.6, x2 = abs(ac - off2) / (len * .30), chip = (1. - smoothstep(.4, .5 + aa * 1.6, pf / max(1. - x2 * x2, .001) * .8)) * step(x2, 1.) * step(.35, ph);
    float gl = exp(-ac * ac / (grow * grow * 3.4)), lit = max(body, chip * .8) * smoothstep(-.05, .30, shore) * come * uPath.w;
    w += vec3(.20, .23, .21) * gl * come * uPath.w * (.7 + .5 * n1.g); w = mix(w, mix(vec3(.98, .87, .56), vec3(1., .97, .84), smoothstep(1.2, .2, abs(ac - off) / grow)), lit * (.80 + .18 * tw));
  }
  float ink = strand * .34 + ripple * .30 + foot * .42 + .07 * smoothstep(1.6, 0., shore) + .030 * smoothstep(3., 14., P.y + (n1.r - .5) * 10.);
  vec3 mist_ = uFog.rgb; float fo = clamp(smoothstep(-22., -52., P.y + (n1.r - .5) * 12.) * .85, 0., 1.);
  w = mix(w, mist_, fo); ink *= 1. - fo;
  float iz = 24. / dep, sl = max(abs(dFdx(iz)), abs(dFdy(iz))) / iz;
  oA = vec4(w, ink); oB = vec4(iz, 4., fl, min(sl * 12., .96));
  return;
}`;
const MIR_VERT = /* glsl */ `
{ float lv = uMain.w; vec3 m = wp; m.y = 2. * lv - m.y; float dm = max(lv - m.y, 0.); m.x += (sin(m.y * 4.6 + uRun.x * 1.5 + m.z) * .045 + sin(m.y * 9.7 - uRun.x * 2.3) * .018) * min(dm * 1.2 + .2, 3.); vMir = m;
  float ey = uEye.y - lv; vec3 s = uEye + (m - uEye) * (ey / max(uEye.y - m.y, .5)); s.y = lv + .050 - .00045 * min(distance(m, uEye), 100.); wp = s; n.y = -n.y; ax.w = 0.; }`;
const MIR_FRAG = /* glsl */ `
{ float lv = uMain.w, dn = lv - vMir.y; if (dn < .01) discard;
  vec2 P = W.xz; float n = texture(uNoise, P * vec2(.017, .050) + vec2(-uRun.x * .0040, uRun.x * .0012)).r, q = lineAt(P, n), k = strips(P, q * 1.5, uRun.x), far = smoothstep(9., .3, dn);
  if (k * (.40 + .60 * far) < .42) discard;
  vec3 up = vec3(vMir.x, 2. * lv - vMir.y, vMir.z); if (kind == 3) { lum *= uLit * .62; C *= mix(vec3(.16, .20, .34), vec3(1., .80, .52), uLit); }
  float own = smoothstep(-10., 60., floodAt(up, vRev, vRevX.x)), wf = floodAt(W, uWRev, uWRevX.x); if (wf < 24.) discard;
  vec3 pap = vec3(.74, .80, .86) * (1. - tone * .75), col = C * mix(uAmb * 1.5 + uKey * .9 + lanterns(up, vec3(0., 0., 1.)) * .8 + lum * vec3(1.5, 1.2, .8), uStage * 1.15, float(SELF)); col = col / (1. + max(max(col.r, col.g), col.b) * .3) * 1.1;
  col = mix(pap, col, own); col = mix(col * mix(vec3(.86, .92, .98), vec3(.72, .80, .94), uNight.x), mix(vec3(.38, .60, .74), vec3(.06, .13, .28), uNight.x), .22 + .36 * (1. - far));
  float iz = 24. / dep; oA = vec4(col, .08); oB = vec4(iz, 4., wf, .5); return; }`;
const MARK_VERT = /* glsl */ `
precision highp float; precision highp int;
in vec3 position; in vec4 iA; in vec4 iB;    // light: x, y, z, strength · size, 0, 0, 0      ring: x, -, z, strength · 0, start, -, 1
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye; uniform vec4 uMain, uRun; uniform float uTime;
out vec2 vP; out vec3 vW; flat out vec4 vA; flat out vec4 vB; out float vDep; uniform vec3 uFwd;
void main() {
  vec3 w; vA = iA; vB = iB; vP = position.xy; float lv = uMain.w, eh = uEye.y - lv;
  if (iB.w < .5) { vec2 e = uEye.xz - iA.xz; float d = length(e); e /= d; float h = max(iA.y - lv, .2), far = d * h * .30 / (eh + h * .30), near = d * h * 3.2 / (eh + h * 3.2);
    float al = mix(far, near, position.y * .5 + .5), wd = iB.x * mix(.85, 1.7, position.y * .5 + .5) * 1.7; w = vec3(iA.x + e.x * al - e.y * position.x * wd, lv + .055, iA.z + e.y * al + e.x * position.x * wd);
  } else { float age = uTime - iB.y, r = .25 + age * .95; w = vec3(iA.x + position.x * (r + .3), lv + .05, iA.z + position.y * (r + .3)); vP *= r + .3; vB.x = r; vB.z = age; if (age < 0. || age > 4.5) w = vec3(0., -500., 0.); }
  if (abs(iA.w) < .004) w = vec3(0., -500., 0.);
  vW = w; vDep = dot(w - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;
const MARK_FRAG = /* glsl */ `
precision highp float; precision highp int;
in vec2 vP; in vec3 vW; flat in vec4 vA; flat in vec4 vB; in float vDep; layout(location = 0) out vec4 o;
uniform sampler2D uNoise; uniform float uTime, uWCh; uniform vec4 uNight; uniform vec4 uRev[64]; uniform vec4 uRevX[32];
${HEAD}
${STRIPS}
void main() {
  vec2 P = vW.xz; float t = uRun.x, n = texture(uNoise, P * vec2(.017, .050) + vec2(-t * .0040, t * .0012)).r, q = lineAt(P, n);
  vec4 rv = uRev[int(uWCh + .5)]; float named = smoothstep(.2, 1.4, rv.w - distance(vW, rv.xyz));
  if (vB.w < .5) {
    float pq = q * 1.9 + 3., i = floor(pq), f = abs(fract(pq) - .5) * 2., h = hsh(i + vA.x), y = vP.y * .5 + .5, tw = sin(t * (1.6 + h * 2.) + h * 40.);
    float len = (.50 + .42 * h + .12 * tw) * mix(1., .80, y), x = abs(vP.x - (h - .5) * .55 * (.3 + y)) / len, aa = fwidth(pq) * 1.3;
    float a = (1. - smoothstep(.52, .62 + aa, f / max(1. - x * x, .001) * .74)) * step(x, 1.) * smoothstep(1., .55, y) * smoothstep(0., .10, y) * abs(vA.w) * named * uNight.x;
    if (a < .02) discard; vec3 c = mix(vec3(1., .82, .46), vec3(.93, .55, .22), smoothstep(.2, 1., x + y * .5));
    a = min(a * .92, 1.); o = vec4(c * a, a * .10);
  } else {
    float r = length(vP), a = 0., px = fwidth(r) + .012; for (int j = 0; j < 3; j++) { float R = vB.x - float(j) * .42; if (R > .06) a = max(a, smoothstep(.050 + px, .022, abs(r - R - (n - .5) * .06)) * (1. - .28 * float(j))); }
    a *= vA.w * exp(-vB.z * .75) * smoothstep(4.4, 2.6, vB.z) * (.55 + .45 * step(.30, fract(sin(floor(atan(vP.y, vP.x) * 5.) * 12.9) * 43.7))); if (a < .02) discard;
    o = vec4(mix(vec3(.45), mix(vec3(.93, .97, .98), vec3(.74, .84, .92), uNight.x), named) * a, a * mix(.62, .10, named));
  }
}`;

export interface RiverOptions { word: number; level: number; shot: Shot; /** Where the moon hangs: x, z */ moon: readonly [number, number]; deck: readonly [number, number, number, number]; /** Things that stand in the water: x, z, rx, rz */ islets?: readonly (readonly [number, number, number, number])[] }
export class River {
  readonly mesh: Mesh;
  private readonly path = new Vector4(); private readonly run = new Vector4(0, 1, 0, 0);
  private readonly uni: Record<string, IUniform>;
  private readonly wrev = new Vector4(); private readonly wrevx = new Vector2();
  private readonly a: InstancedBufferAttribute; private readonly b: InstancedBufferAttribute;
  private next = 0; private dirty = true;
  /** Lit paper of the house, 0..1: what is mirrored goes dark with it. */
  set house(u: { value: number }) { this.uni.uLit = u; }
  /** Speed of the current. */
  flow = 1;
  constructor(private readonly ctx: SceneCtx, readonly o: RiverOptions) {
    const s = o.shot, D = Math.PI / 180, pitch = (s.pitch ?? 24) * D, yaw = (s.yaw ?? 0) * D, t = Math.tan(((s.fov ?? 20) * D) / 2), [fw, fh] = s.frame ?? [16, 9], dist = Math.max(fh / 2 / t, fw / 2 / (t * (16 / 9)));
    const eye = new Vector4(s.look[0] + Math.sin(yaw) * Math.cos(pitch) * dist, s.look[2] + Math.cos(yaw) * Math.cos(pitch) * dist), ex = eye.x, ez = eye.y, m = new Vector2(o.moon[0] - ex, o.moon[1] - ez).normalize();
    eye.set(ex, 0, ez, o.level); this.path.set(m.x, m.y, 0, 1);
    const flat = new Float32Array(ISL * 4); (o.islets ?? []).slice(0, ISL).forEach(([x, z, rx, rz], i) => { flat.set([x, z, 1 / rx, 1 / rz], i * 4); });
    const [x0, z0, x1, z1] = o.deck;
    this.uni = { uMain: { value: eye }, uPath: { value: this.path }, uIsl: { value: flat }, uDeck: { value: new Vector4((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2) }, uRun: { value: this.run }, uWRev: { value: this.wrev }, uWRevX: { value: this.wrevx }, uWCh: { value: o.word }, uLit: { value: 1 } };
    const g = ctx.geo(91); g.sheet(8, 8, (u, v) => [(u - 0.5) * 210, o.level, 26 - (1 - v) * 104], { kind: 'matte', color: '#ffffff', word: o.word, line: 'thin' });
    this.mesh = ctx.add(g, { shadow: false, material: ctx.own(worldMaterial({ head: HEAD + STRIPS, surface: WATER, uniforms: this.uni, double: true })) }); this.mesh.renderOrder = 50;
    const q = new InstancedBufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new InstancedBufferAttribute(new Float32Array((SHINE + RINGS) * 4), 4); this.b = new InstancedBufferAttribute(new Float32Array((SHINE + RINGS) * 4), 4);
    for (let i = SHINE; i < SHINE + RINGS; i++) this.b.setXYZW(i, 0, -99, 0, 1);
    q.setAttribute('iA', this.a); q.setAttribute('iB', this.b); q.instanceCount = SHINE + RINGS;
    const marks = new Mesh(q, ctx.own(paintMaterial(MARK_VERT, MARK_FRAG, { ...U, ...this.uni }))); marks.frustumCulled = false; ctx.mesh(marks, 'paint');
    ctx.onUpdate((dt) => { this.run.x += dt * this.flow; const r = ctx.reveal, i = o.word * 4; this.wrev.set(r.a[i], r.a[i + 1], r.a[i + 2], r.a[i + 3]); this.wrevx.set(r.b[o.word * 2], 0); if (this.dirty) { this.dirty = false; this.a.needsUpdate = this.b.needsUpdate = true; } });
  }
  /** How far the road of the moon has rolled towards her, 0..1. */
  get road(): number { return this.path.z; } set road(k: number) { this.path.z = k; }
  /** Strength of the moonlight on the water. */
  get moon(): number { return this.path.w; } set moon(k: number) { this.path.w = k; }
  /** Light of the house on the water. */
  set warm(k: number) { this.run.y = k; }
  ring(x: number, z: number, strength = 1): void { const i = SHINE + this.next; this.next = (this.next + 1) % RINGS; this.a.setXYZW(i, x, 0, z, strength); this.b.setXYZW(i, 0, U.uTime.value, 0, 1); this.dirty = true; }
  /** Light i hangs at x, y, z: a column of it trembles below. */
  shine(i: number, x: number, y: number, z: number, k: number, size = 0.4): void { if (i >= SHINE) return; this.a.setXYZW(i, x, y, z, k); this.b.setXYZW(i, size, 0, 0, 0); this.dirty = true; }
  private make(o: Parameters<typeof worldMaterial>[0], self = 0): RawShaderMaterial {
    const m = worldMaterial({ ...o, head: `#define SELF ${self}\n` + (o?.head ?? '') + ' uniform vec3 uStage; uniform float uLit; ' + HEAD + 'MIRROR_HEAD', vert: (o?.vert ?? '') + MIR_VERT, surface: o?.surface ? `{ vec3 W = vec3(vMir.x, 2. * uMain.w - vMir.y, vMir.z);\n${o.surface}\n}` : '', frag: MIR_FRAG, uniforms: { ...o?.uniforms, ...this.uni, uStage: STAGE.uStage } });
    m.vertexShader = m.vertexShader.replace('MIRROR_HEAD', 'out vec3 vMir;'); m.fragmentShader = m.fragmentShader.replace('MIRROR_HEAD', 'in vec3 vMir; uniform vec4 uWRev; uniform vec2 uWRevX;' + STRIPS); m.side = BackSide;
    return this.ctx.own(m);
  }
  /** One more drawing of a mesh, upside down. Give the material options again if it has its own shader. */
  mirror(m: Mesh, o: Parameters<typeof worldMaterial>[0] = {}, self = 0): Mesh { return this.follow(new Mesh(m.geometry, this.make(o, self)), m); }
  mirrorPuppet(p: Puppet): Mesh { const src = p.mesh.material as RawShaderMaterial; return this.follow(new Mesh(p.mesh.geometry, this.make({ defines: { PUPPET: 1, JOINTS: JOINTS_MAX }, uniforms: { uJ: src.uniforms.uJ } })), p.mesh); }
  private follow(c: Mesh, m: Mesh): Mesh {
    c.frustumCulled = false; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrixWorld = m.matrixWorld; c.renderOrder = 60; let on = true;
    Object.defineProperty(c, 'visible', { get: () => on && m.visible, set: (v: boolean) => { on = v; } });
    this.ctx.scene.add(c); return c;
  }
}
