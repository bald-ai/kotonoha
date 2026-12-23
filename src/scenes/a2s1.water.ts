/**
 * The lagoon. One plane; before it has a name it is a river of paper with a few still lines, afterwards deep indigo that runs.
 *
 *   const water = new Lagoon(ctx, word channel, islets, main shot, moon direction)
 *   water.moon = 1                    a path of light, laid down in short brush strokes from the moon to the viewer
 *   water.ring(x, z, strength)        something touched the water (or somebody said something)
 *   water.shine(i, x, y, z, k)        light i hangs at x, y, z: a column of its light trembles below it. k > 0 amber, k < 0 blue
 *   water.mirror(mesh)                draws this mesh once more, upside down on the surface, cut into strips by the ripples
 *
 * HOW THE MIRROR WORKS. No second camera and no texture: every vertex is turned upside down and then slid along the line of sight until it lies
 * on the surface, so the reflection is a flat drawing exactly where a mirror would show it. Things standing in the water cover it by themselves,
 * and between the strips of the ripples the pigment of the water stays. Lettering is never mirrored: it is not part of these meshes.
 */
import {
  BackSide, BufferAttribute, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Mesh, RawShaderMaterial, Vector2, Vector3, Vector4, type IUniform,
} from 'three';
import type { Shot } from '../core/camera';
import { JOINTS_MAX, live, paintMaterial, U, worldMaterial } from '../core/materials';
import type { Puppet } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import { fbm2 } from '../kit/geo';

/** Half axes and middle of something that stands in the water: ripples lie around it. */
export interface Islet { x: number; z: number; rx: number; rz: number }
const ISL = 14, MARKS = 80, RINGS = 18;

const HEAD = /* glsl */ `
uniform vec4 uMain;            // eye of the main camera; lines are spaced as it sees them and stay where they are
uniform vec4 uPath;            // direction of the moon (x, z), strength, spare
uniform vec4 uIsl[${ISL}];     // x, z, 1 / rx, 1 / rz
uniform vec4 uBoat;            // x, z, heading (sin, cos)
uniform vec4 uRun;             // clock of the current, speed of the boat, light of the moon, how far the flood has gone
float hsh(float n) { return fract(sin(n * 91.345) * 47453.5453); }
`;
/** Shared by the water and by everything that lies on it: which strips of the surface are open (1 = mirror, 0 = pigment). q = line coordinate. */
const STRIPS = /* glsl */ `
float lineAt(vec2 P, float n) { return -31. * log(distance(P, uMain.xz)) + (n - .5) * 2.0; }
float strips(vec2 P, float q, float t) {
  float i = floor(q), f = abs(fract(q) - .5) * 2., h = hsh(i);
  float a = .5 + .5 * sin(P.x * (.55 + .5 * h) + h * 40. + t * (.55 + .5 * h)) , b = .5 + .5 * sin(P.x * 1.9 - h * 90. - t * .8);
  return smoothstep(.0, .22, .92 - f - .60 * a * b - .10 * h);
}
`;

const WATER = /* glsl */ `
{
  vec2 P = W.xz, a = P - uMain.xz; float L = length(a), t = uRun.x;
  float fl = floodAt(W, vRev, vRevX.x), run = smoothstep(-20., 260., fl);
  vec4 n1 = texture(uNoise, P * vec2(.017, .050) + vec2(-t * .0040, t * .0012)), n2 = texture(uNoise, vec2(P.x * .085 - t * .012, P.y * .16));
  // distance to the nearest shore, and lines that lie around it like the grain around a knot
  float shore = 9.; for (int i = 0; i < ${ISL}; i++) { vec4 s = uIsl[i]; if (s.z <= 0.) break; vec2 d = P - s.xy; float e = length(d * s.zw); shore = min(shore, (e - 1.) / max(length(d * s.zw * s.zw) / max(e, .001), .001)); }
  shore += (n2.r - .5) * .28;
  float near = exp(-max(shore, 0.) * .75), q = lineAt(P, n1.r) + near * 1.3, i = floor(q), f = abs(fract(q) - .5) * 2., h = hsh(i), aa = fwidth(q) * 1.2;
  float pr = texture(uNoise, vec2(P.x * (.034 + .02 * h) - t * (.0065 + .008 * h), i * .137 + .07)).r, on = smoothstep(.535, .66, pr) * (1. - smoothstep(.2, .9, near));
  float strand = (1. - smoothstep(.10 * on, .10 * on + .10 + aa, f)) * on * smoothstep(1.6, .7, aa);
  float rq = shore * 2.1 - t * .16 + (n1.g - .5) * .9, rr = abs(fract(rq) - .5) * 2., rh = hsh(floor(rq) + 3.), arc = texture(uNoise, vec2(atan(P.y, P.x) * .9 + rh * 7., rh)).g;
  float ripple = (1. - smoothstep(.10, .26 + fwidth(rq) * 1.5, rr)) * smoothstep(.42, .56, arc) * step(.02, shore) * smoothstep(2.3, .5, shore) * smoothstep(1.4, .5, fwidth(rq));
  float foot = smoothstep(.16, .05, abs(shore - .10));
  // the wake: two lines that open behind the boat, and foam at the bow
  float wake = 0.; if (uRun.y > .01) { vec2 d = P - uBoat.xy; float al = -dot(d, uBoat.zw), ac = abs(dot(d, vec2(uBoat.w, -uBoat.z))); if (al > -3.6 && al < 16. && ac < 6.) { float w = max(al + 3.2, 0.) * .30 + .55, e = ac - w; wake = (smoothstep(.16, .03, abs(e + .10 * sin(al * 3. - t * 6.))) + .6 * smoothstep(.14, .03, abs(e - .42)) * step(0., al)) * smoothstep(16., 4., al) * step(.25, .5 + .5 * sin(al * 2.1 - t * 3. + ac)) * uRun.y; } }

  // pigment: wiped from the mist down to the deep foreground
  float z = P.y + (nz.r - .5) * 5. + (n1.g - .5) * 3.; float gr = texture(uPaperT, vec2(P.x * .035, q * .031)).a - .5;
  vec3 w = mix(vec3(.052, .098, .232), vec3(.082, .185, .365), smoothstep(15., -3., z)); w = mix(w, vec3(.27, .41, .585), smoothstep(-6., -30., z)); w *= 1. + gr * .30 + (n2.g - .5) * .14;
  w = mix(w, w * 1.55 + vec3(.03, .05, .07), strand * .75); w = mix(w, w * 1.7 + vec3(.05, .08, .10), max(ripple * .8, wake)); w = mix(w, vec3(.66, .76, .84), foot * .55 * smoothstep(.45, .6, n2.g + .1)); w *= 1. - .30 * smoothstep(.9, 0., shore) * (1. - foot);

  // the moon's path: short strokes, one under the other, wider the closer they come
  if (uPath.z > .001) {
    vec2 u = uPath.xy; float al = dot(a, u), ac = dot(a, vec2(-u.y, u.x)) / al * 60., pq = q * 1.55 + (n2.r - .5) * .5, pi = floor(pq), pf = abs(fract(pq) - .5) * 2., ph = hsh(pi + 11.), tw = sin(t * (1.1 + ph * 1.6) + ph * 40.);
    float grow = mix(1.15, 3.7, smoothstep(62., 24., L)), len = grow * (.38 + .55 * ph + .16 * tw), off = (hsh(pi + 5.) - .5) * grow * .75, x = abs(ac - off) / len, body = (1. - smoothstep(.55, .62 + aa * 1.6, pf / max(1. - x * x, .001) * .72)) * step(x, 1.);
    float off2 = off + (ph - .5) * grow * 2.6, x2 = abs(ac - off2) / (len * .30), chip = (1. - smoothstep(.4, .5 + aa * 1.6, pf / max(1. - x2 * x2, .001) * .8)) * step(x2, 1.) * step(.35, ph);
    float gl = exp(-ac * ac / (grow * grow * 3.4)), lit = max(body, chip * .8) * smoothstep(.0, .35, shore + .2) * uPath.z;
    w += vec3(.17, .20, .19) * gl * uPath.z * (.7 + .5 * n1.g); w = mix(w, mix(vec3(.98, .87, .56), vec3(1., .97, .84), smoothstep(1.2, .2, abs(ac - off) / grow)), lit * (.80 + .18 * tw));
  }
  // before it has a name: paper, still lines, and a little grey where things stand on it
  float ink = strand * .34 + ripple * .30 + foot * .42 + .07 * smoothstep(1.6, 0., shore) + .035 * smoothstep(4., 18., P.y + (n1.r - .5) * 10.);
  vec3 mist_ = vec3(.55, .67, .80); float fo = clamp(smoothstep(-15., -34., P.y + (n1.r - .5) * 12.) * .85 * uPath.w + 0., 0., 1.);
  w = mix(w, mist_, fo); ink *= 1. - max(fo, sat(fog * 1.05));
  float iz = 24. / dep, sl = max(abs(dFdx(iz)), abs(dFdy(iz))) / iz;
  oA = vec4(w, ink); oB = vec4(iz, 4., fl, min(sl * 12., .96));
  return;
}`;

/** Mirror: see the note at the top. vMir = where the thing really is, upside down. */
const MIR_VERT = /* glsl */ `
{ vec3 m = wp; m.y = -m.y; float dm = max(-m.y, 0.); m.x += (sin(m.y * 4.6 + uRun.x * 1.5 + m.z) * .045 + sin(m.y * 9.7 - uRun.x * 2.3) * .018) * min(dm * 1.4 + .2, 3.); vMir = m;
  vec3 s = uEye + (m - uEye) * (uEye.y / max(uEye.y - m.y, .5)); s.y = .050 - .00045 * min(distance(m, uEye), 100.); wp = s; n.y = -n.y; ax.w = 0.; }`;
const MIR_FRAG = /* glsl */ `
{ if (vMir.y > -.01) discard;
  vec2 P = W.xz; float n = texture(uNoise, P * vec2(.017, .050) + vec2(-uRun.x * .0040, uRun.x * .0012)).r, q = lineAt(P, n), k = strips(P, q * 1.5, uRun.x), far = smoothstep(7., .3, -vMir.y);
  if (k * (.35 + .65 * far) < .42) discard;
  float own = smoothstep(-10., 60., floodAt(vec3(vMir.x, -vMir.y, vMir.z), vRev, vRevX.x)), wf = floodAt(W, uWRev, uWRevX.x); if (wf < 24.) discard;
  vec3 pap = vec3(.74, .80, .86) * (1. - tone * .75), col = C * (uAmb * 1.5 + uKey * .9 + lanterns(vec3(vMir.x, -vMir.y, vMir.z), vec3(0., 0., 1.)) * .8 + lum * vec3(1.5, 1.2, .8)); col = col / (1. + max(max(col.r, col.g), col.b) * .3) * 1.1;
  col = mix(pap, col, own); col = mix(col * vec3(.66, .78, .96), vec3(.085, .18, .34), .20 + .34 * (1. - far));
  col = mix(col, vec3(.55, .67, .80), clamp(smoothstep(-15., -34., P.y) * .85 * uPath.w, 0., 1.));
  float iz = 24. / dep; oA = vec4(col, .10); oB = vec4(iz, 4., wf, .5); return; }`;

// ---------------------------------------------------------------- light and rings on the water: strokes laid over the pigment

const MARK_VERT = /* glsl */ `
precision highp float; precision highp int;
in vec3 position; in vec4 iA; in vec4 iB;    // light: x, y, z, strength (blue below 0) · size of the light, 0, 0, 0      ring: x, 0, z, strength · 0, start, spare, kind 1
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye; uniform vec4 uMain, uRun; uniform float uTime;
out vec2 vP; out vec3 vW; flat out vec4 vA; flat out vec4 vB; out float vDep; uniform vec3 uFwd;
void main() {
  vec3 w; vA = iA; vB = iB; vP = position.xy;
  if (iB.w < .5) {                                                    // a column of light: from under the lantern towards the viewer
    vec2 e = uEye.xz - iA.xz; float d = length(e); e /= d; float h = max(iA.y, .2), far = d * h * .30 / (uEye.y + h * .30), near = d * h * 3.6 / (uEye.y + h * 3.6);
    float al = mix(far, near, position.y * .5 + .5), wd = iB.x * mix(.85, 1.7, position.y * .5 + .5) * 1.7; w = vec3(iA.x + e.x * al - e.y * position.x * wd, .055, iA.z + e.y * al + e.x * position.x * wd);
  } else { float age = uTime - iB.y, r = .25 + age * .95; w = vec3(iA.x + position.x * (r + .3), .05, iA.z + position.y * (r + .3)); vP *= r + .3; vB.x = r; vB.z = age; if (age < 0. || age > 4.5) w = vec3(0., -500., 0.); }
  if (abs(iA.w) < .004) w = vec3(0., -500., 0.);
  vW = w; vDep = dot(w - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;
const MARK_FRAG = /* glsl */ `
precision highp float; precision highp int;
in vec2 vP; in vec3 vW; flat in vec4 vA; flat in vec4 vB; in float vDep; layout(location = 0) out vec4 o;
uniform sampler2D uNoise; uniform float uTime; uniform vec4 uRev[64]; uniform vec4 uRevX[32];
${HEAD}
${STRIPS}
void main() {
  vec2 P = vW.xz; float t = uRun.x, n = texture(uNoise, P * vec2(.017, .050) + vec2(-t * .0040, t * .0012)).r, q = lineAt(P, n);
  vec4 rv = uRev[int(uWCh + .5)]; float named = smoothstep(.2, 1.4, rv.w - distance(vW, rv.xyz));
  if (vB.w < .5) {
    float pq = q * 1.9 + 3., i = floor(pq), f = abs(fract(pq) - .5) * 2., h = hsh(i + vA.x), y = vP.y * .5 + .5, tw = sin(t * (1.6 + h * 2.) + h * 40.);
    float len = (.50 + .42 * h + .12 * tw) * mix(1., .80, y), x = abs(vP.x - (h - .5) * .55 * (.3 + y)) / len, aa = fwidth(pq) * 1.3;
    float a = (1. - smoothstep(.52, .62 + aa, f / max(1. - x * x, .001) * .74)) * step(x, 1.) * smoothstep(1., .55, y) * smoothstep(0., .10, y) * abs(vA.w) * named;
    if (a < .02) discard; vec3 c = vA.w > 0. ? mix(vec3(1., .82, .46), vec3(.93, .55, .22), smoothstep(.2, 1., x + y * .5)) : mix(vec3(.80, .92, 1.), vec3(.36, .60, .90), smoothstep(.2, 1., x + y * .5));
    a = min(a * .92, 1.); o = vec4(c * a, a * .10);
  } else {
    float r = length(vP), a = 0., px = fwidth(r) + .012; for (int j = 0; j < 3; j++) { float R = vB.x - float(j) * .42; if (R > .06) a = max(a, smoothstep(.050 + px, .022, abs(r - R - (n - .5) * .06)) * (1. - .28 * float(j))); }
    a *= vA.w * exp(-vB.z * .75) * smoothstep(4.4, 2.6, vB.z) * (.55 + .45 * step(.30, fract(sin(floor(atan(vP.y, vP.x) * 5.) * 12.9) * 43.7))); if (a < .02) discard;
    o = vec4(mix(vec3(.55), vec3(.74, .84, .92), named) * a, a * mix(.62, .10, named));
  }
}`;

export class Lagoon {
  readonly mesh: Mesh;
  private readonly path = new Vector4();
  private readonly run = new Vector4(0, 0, 0, 0);
  private readonly boat = new Vector4(0, 0, 0, 1);
  private readonly uni: Record<string, IUniform>;
  private readonly wrev = new Vector4(); private readonly wrevx = new Vector2();
  private readonly a: InstancedBufferAttribute; private readonly b: InstancedBufferAttribute;
  private next = 0;
  private readonly isl: Float32Array;
  /** Something that stood in the water has moved (k = 0: has gone). */
  islet(i: number, x: number, z: number, rx: number, rz: number): void { this.isl[i * 4] = x; this.isl[i * 4 + 1] = z; this.isl[i * 4 + 2] = 1 / Math.max(0.01, rx); this.isl[i * 4 + 3] = 1 / Math.max(0.01, rz); }
  /** How fast the current runs: 0 before the river has its name. */
  speed = 0;

  constructor(private readonly ctx: SceneCtx, private readonly word: number, isl: readonly Islet[], main: Shot, moon: Vector2) {
    const D = Math.PI / 180, pitch = (main.pitch ?? 24) * D, yaw = (main.yaw ?? 0) * D, t = Math.tan(((main.fov ?? 20) * D) / 2), [fw, fh] = main.frame ?? [16, 9], dist = Math.max(fh / 2 / t, fw / 2 / (t * (16 / 9)));
    const eye = new Vector4(main.look[0] + Math.sin(yaw) * Math.cos(pitch) * dist, main.look[1] + Math.sin(pitch) * dist, main.look[2] + Math.cos(yaw) * Math.cos(pitch) * dist, 0);
    this.path.set(moon.x, moon.y, 0, 1);
    const I = Array.from({ length: ISL }, (_, i) => (isl[i] ? new Vector4(isl[i].x, isl[i].z, 1 / isl[i].rx, 1 / isl[i].rz) : new Vector4()));
    const flat = (this.isl = new Float32Array(ISL * 4)); I.forEach((v, i) => v.toArray(flat, i * 4));
    this.uni = { uMain: { value: eye }, uPath: { value: this.path }, uIsl: { value: flat }, uBoat: { value: this.boat }, uRun: { value: this.run }, uWRev: { value: this.wrev }, uWRevX: { value: this.wrevx }, uWCh: { value: word } };

    // The surface: finer near the viewer. A plane needs no more; the shader does the drawing.
    const g = ctx.geo(91);
    g.sheet(8, 6, (u, v) => [(u - 0.5) * 150, 0, 26 - Math.pow(1 - v, 1) * 66], { kind: 'matte', color: '#ffffff', word, line: 'thin' });
    this.mesh = ctx.add(g, { shadow: false, material: ctx.own(worldMaterial({ head: HEAD + STRIPS, surface: WATER, uniforms: this.uni, double: true })) });
    this.mesh.renderOrder = 50;

    const q = new InstancedBufferGeometry();
    q.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new InstancedBufferAttribute(new Float32Array((MARKS + RINGS) * 4), 4); this.b = new InstancedBufferAttribute(new Float32Array((MARKS + RINGS) * 4), 4);
    for (let i = MARKS; i < MARKS + RINGS; i++) this.b.setXYZW(i, 0, -99, 0, 1);
    q.setAttribute('iA', this.a); q.setAttribute('iB', this.b); q.instanceCount = MARKS + RINGS;
    const m = ctx.own(live(paintMaterial(MARK_VERT, MARK_FRAG.replace('uniform vec4 uMain;', 'uniform vec4 uMain; uniform float uWCh;'), { ...U, ...this.uni }), ['iA', 'iB'], 200));
    const marks = new Mesh(q, m); marks.frustumCulled = false; ctx.mesh(marks, 'paint');
    ctx.onUpdate((dt) => this.update(dt));
  }
  private update(dt: number): void {
    this.run.x += dt * this.speed;
    const r = this.ctx.reveal, i = this.word * 4;
    this.wrev.set(r.a[i], r.a[i + 1], r.a[i + 2], r.a[i + 3]); this.wrevx.set(r.b[this.word * 2], 0);
  }
  get moon(): number { return this.path.z; }
  set moon(k: number) { this.path.z = k; }
  /** Mist at the far end, 0..1. */
  set mist(k: number) { this.path.w = k; }
  /** The boat makes a wake: where, which way (radians, 0 = towards the viewer), how fast 0..1. */
  wake(x: number, z: number, yaw: number, speed: number): void { this.boat.set(x, z, Math.sin(yaw), Math.cos(yaw)); this.run.y = speed; }
  ring(x: number, z: number, strength = 1): void { const i = MARKS + this.next; this.next = (this.next + 1) % RINGS; this.a.setXYZW(i, x, 0, z, strength); this.b.setXYZW(i, 0, U.uTime.value, 0, 1); }
  shine(i: number, x: number, y: number, z: number, k: number, size = 0.4): void { const A = this.a.array as Float32Array, B = this.b.array as Float32Array, o = i * 4; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = k; B[o] = size; B[o + 1] = B[o + 2] = B[o + 3] = 0; }

  private readonly mats = new Map<string, RawShaderMaterial>();
  private material(kind: 'plain' | 'inst' | 'live'): RawShaderMaterial {
    let m = this.mats.get(kind);
    if (!m) { m = this.make({ ...(kind === 'plain' ? {} : { inst: true }) }); if (kind === 'live') live(m, ['instanceMatrix', 'iaux']); this.mats.set(kind, m); }
    return m;
  }
  private make(o: Parameters<typeof worldMaterial>[0]): RawShaderMaterial {
    const m = worldMaterial({ ...o, head: HEAD + 'MIRROR_HEAD', vert: MIR_VERT, frag: MIR_FRAG, uniforms: { ...o?.uniforms, ...this.uni } });
    m.vertexShader = m.vertexShader.replace('MIRROR_HEAD', 'out vec3 vMir;'); m.fragmentShader = m.fragmentShader.replace('MIRROR_HEAD', 'in vec3 vMir; uniform vec4 uWRev; uniform vec2 uWRevX;' + STRIPS);
    m.side = BackSide;
    return this.ctx.own(m);
  }
  /** One more drawing of a mesh, upside down. It follows the original when that moves or hides. */
  mirror(m: Mesh): Mesh {
    const inst = (m as InstancedMesh).isInstancedMesh, c = inst ? new InstancedMesh(m.geometry, this.material((m.material as RawShaderMaterial).userData.live ? 'live' : 'inst'), (m as InstancedMesh).count) : new Mesh(m.geometry, this.material('plain'));
    if (inst) (c as unknown as InstancedMesh).instanceMatrix = (m as InstancedMesh).instanceMatrix;
    return this.follow(c, m);
  }
  /** The same for somebody with joints. */
  mirrorPuppet(p: Puppet): Mesh {
    const src = p.mesh.material as RawShaderMaterial;
    return this.follow(new Mesh(p.mesh.geometry, this.make({ defines: { PUPPET: 1, JOINTS: JOINTS_MAX }, uniforms: { uJ: src.uniforms.uJ } })), p.mesh);
  }
  private follow(c: Mesh, m: Mesh): Mesh {
    c.frustumCulled = false; c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.matrixWorld = m.matrixWorld; c.renderOrder = 60;
    let on = true;
    Object.defineProperty(c, 'visible', { get: () => on && m.visible && this.speed > 0 && m.parent?.visible !== false, set: (v: boolean) => { on = v; } });
    this.ctx.scene.add(c);
    return c;
  }
}
/** Little unevenness for shores, so that the drawn ripples and the built rocks agree. */
export const ragged = (a: number, seed: number): number => 1 + 0.10 * fbm2(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7, 3);
export const at3 = new Vector3();
void GLSL3;
