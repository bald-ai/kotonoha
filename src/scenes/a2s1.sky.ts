/**
 * The night over the river: one big curved sheet far behind everything, painted as the `main` camera sees it (p = picture heights from the
 * bottom left, so x runs 0..1.78). Two things change on it:
 *
 *   sky.night   0..1   the un-named sky is an ink drawing; the night comes up from the river like damp through paper
 *   sky.moon    0..1   the moon is an empty ring; it fills with pale gold from below, and then it lights everything
 *
 * The rabbit in the moon is really there. Nobody mentions it.
 */
import { GLSL3, NoBlending, RawShaderMaterial, Vector2, Vector3, Vector4, type IUniform, type Mesh } from 'three';
import type { Shot } from '../core/camera';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';

/** Middle and radius of the moon in the main picture. */
export const MOON = { x: 0.52, y: 0.868, r: 0.062 } as const;
/** Where the water ends in the main picture. */
const HORIZON = 0.648;
const R = 170;

const VERT = GLOBALS + /* glsl */ `
in vec3 position; out vec3 vQ; out float vDep;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec3 uLe; uniform vec3 uLf; uniform vec3 uLr; uniform vec3 uLu; uniform vec2 uLt;   // the main camera: eye, forward, right, up, tangents
void main() {
  vec3 d = position - uLe; float z = dot(d, uLf);
  vQ = vec3(dot(d, uLr) / uLt.x, dot(d, uLu) / uLt.y, z);
  vDep = dot(position - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}`;

const FRAG = GLOBALS + PIGMENT + /* glsl */ `
in vec3 vQ; in float vDep;
uniform vec4 uMoon;      // x, y, radius, how full
uniform vec4 uAct;       // x = night, y = mist, z = extra light from the moon, w = spare
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cap(vec2 p, vec2 a, vec2 b, float r) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t) - r; }
// the rabbit and its mortar, in units of the moon's radius; below 0 = inside
float rabbit(vec2 q) {
  float d = length((q - vec2(.16, -.16)) * vec2(.95, 1.)) - .31; d = min(d, length(q - vec2(-.16, .16)) - .185);
  d = min(d, cap(q, vec2(-.10, .30), vec2(.02, .66), .065)); d = min(d, cap(q, vec2(-.20, .31), vec2(-.26, .68), .06)); d = min(d, cap(q, vec2(.0, -.02), vec2(-.40, .06), .055));
  d = min(d, max(abs(q.x + .47) - .15 - .10 * (q.y + .42), abs(q.y + .42) - .17)); return d;
}
float bar(vec2 p, float x0, float x1, float y, float h) { vec2 q = vec2(p.x - clamp(p.x, x0, x1), p.y - y); return length(q) - h; }
void main() {
  vec2 p = vec2((vQ.x / vQ.z * .5 + .5) * 1.7778, vQ.y / vQ.z * .5 + .5);
  float Y = (p.y - ${HORIZON.toFixed(3)}) / ${(1 - HORIZON).toFixed(3)};
  vec4 nz = texture(uNoise, p * vec2(.40, .95) + .13), ng = texture(uNoise, p * vec2(1.05, 1.5) + vec2(uTime * .0016, .4)), pp = texture(uPaperT, p * vec2(.55, 2.1));
  float n = nz.r - .5, m = nz.g - .5;

  // ---- the night, wiped on with a wide brush: every stroke a little different
  float st = (pp.a - .5) * .16;
  vec3 C = mix(vec3(.40, .53, .70), vec3(.150, .245, .475), smoothstep(-.12, .42, Y + n * .30 + st * .5));
  C = mix(C, vec3(.052, .088, .235), smoothstep(.26, 1.02, Y + n * .30 + st)); C *= 1. + st * .9 + (pp.b - .5) * .16;
  // stars: cut silver, a few of gold, thin near the moon
  vec2 s = p - uMoon.xy; float d = length(s) / uMoon.z, w = m * .05;
  for (int i = 0; i < 2; i++) {
    float k = i == 0 ? 44. : 19.; vec2 q = p * k + float(i) * 7.3, c = floor(q), f = fract(q) - .5; float r = h1(c + float(i) * 17.), r2 = h1(c + 31.), r3 = h1(c + 57.);
    float lit = step(i == 0 ? .84 : .86, r) * smoothstep(.10, .45, Y + r2 * .25) * smoothstep(1.4, 4.2 - 1.6 * uMoon.w, d); vec2 o = (vec2(r2, r3) - .5) * .7, e = abs(f - o); float sz = (i == 0 ? .052 : .040) * (.6 + r2);
    float t = smoothstep(sz * 1.5, sz * .6, max(e.x, e.y) + min(e.x, e.y) * .5) + .5 * smoothstep(sz * 3.4, 0., e.x + e.y) * step(.55, r3);
    C += lit * t * mix(vec3(1., .90, .62), vec3(.86, .93, 1.), step(.25, r3)) * (.62 + .38 * sin(uTime * (1. + r2 * 2.4) + r * 60.)) * (1. - .45 * uMoon.w);
  }
  // ---- far hills, painted in one pull and wiped out downwards
  float tone = smoothstep(.55, 1.25, Y + n * .5) * .13;
  for (int i = 0; i < 3; i++) {
    float fi = float(i), side = abs(p.x - .97); vec2 ab = texture(uNoise, vec2(p.x * (.30 + .12 * fi) + fi * .37 + .52, .21 + fi * .31)).rg;
    float h = ${HORIZON.toFixed(3)} + .012 + .020 * (2. - fi) + smoothstep(.12, .85, side) * (.080 - .020 * fi) + (ab.x - .5) * (.17 - .035 * fi) * smoothstep(.0, .35, side) + (ab.y - .5) * .030, e = h - p.y;
    float ink = smoothstep(0., .0020, e), g = ink * exp(-max(e, 0.) * (17. + 7. * fi));
    vec3 pale = mix(vec3(.50, .62, .77), vec3(.42, .54, .70), fi * .5), dark = mix(vec3(.17, .27, .48), vec3(.075, .135, .285), fi * .5);
    C = mix(mix(C, pale, ink * .62), dark, g * (.72 + .10 * fi)); tone = mix(tone, 0., ink * .85) + g * (.10 + .07 * fi) * (.55 + .9 * nz.g);
  }
  // ---- the moon
  float full = uMoon.w, lvl = -1.25 + 2.5 * full + .05 * sin(s.x / uMoon.z * 5. + uTime * 1.6) * (1. - full) * step(.001, full) + m * .12, gold = smoothstep(.03, -.03, s.y / uMoon.z - lvl) * step(.001, full);
  float disc = smoothstep(1.012, .985, d + w), ring = smoothstep(.052, .022, abs(d - .99 + w)) * (.60 + .75 * smoothstep(.25, .75, nz.r + .25 * sin(atan(s.y, s.x) * 1.5 + .7)));
  float glow = exp(-max(d - 1., 0.) * .62) * uAct.z, kasa = exp(-abs(d - 3.1 + m * .3) * 5.) * uAct.z;
  C += (vec3(.32, .37, .42) * glow * (.55 + .7 * nz.g) + vec3(.15, .16, .15) * kasa * .45) * (1. - disc);
  C = mix(C, C * 1.10 + vec3(.02, .03, .05), disc * (1. - gold));
  float rb = smoothstep(.05, -.03, rabbit(s / uMoon.z) + (ng.r - .5) * .10);
  vec3 G = mix(vec3(1., .945, .74), vec3(1., .985, .90), smoothstep(-.9, .8, s.y / uMoon.z + n)); G = mix(G, vec3(.93, .80, .52), rb * .42 + smoothstep(.62, 1., d) * .16);
  C = mix(C, G, disc * gold); C = mix(C, vec3(.86, .91, .97), ring * (1. - gold) * .92);
  tone *= 1. - disc; tone = max(tone, ring * .62);
  // ---- bands of cloud in front of it: left as paper, silver at night
  vec2 q = p; q.x -= uTime * .0011; q.y += n * .010;
  float b = min(bar(q, .27, .565, .835, .0095), bar(q, .40, .70, .815, .0095)); b = min(b, min(bar(q, 1.28, 1.62, .795, .010), bar(q, 1.42, 1.86, .817, .010))); b = min(b, bar(q, 1.18, 1.36, .775, .0075)); b = min(b, bar(q, -.10, .16, .742, .008));
  float inb = smoothstep(.0014, -.0014, b); vec3 cl = mix(vec3(.46, .58, .76), vec3(.70, .79, .90), smoothstep(-.012, .0, b)) * (1. + .22 * uAct.z * exp(-abs(p.x - uMoon.x) * 2.));
  C = mix(C, cl, inb * .86); C = mix(C, vec3(.84, .90, .97), smoothstep(.0026, .0006, abs(b)) * .55); tone = mix(tone, .0, inb) + smoothstep(.0026, .0008, abs(b)) * .40;
  // ---- mist on the water
  float mist = smoothstep(.17 + max(uAct.y - 1., 0.) * 1.5, -.06 + max(uAct.y - 1., 0.) * 1.1, Y + n * .16 + m * .10) * min(uAct.y, 1.); C = mix(C, vec3(.55, .67, .80), mist * .80); tone *= 1. - mist * mix(.9, 1., max(uAct.y - 1., 0.));

  // before she has a word for the river: white mist, and in it the mountain she is going to, without a foot, and the ring where a moon will be
  float shut = clamp(uAct.y - 1., 0., 1.); if (shut > 0. && uAct.x < 1.) {
    float ax = p.x - .965, sd = abs(ax) * (ax > 0. ? 1.12 : .92), hm = .93 - .92 * sd + .85 * sd * sd + (texture(uNoise, vec2(p.x * 1.3 + .2, .37)).g - .5) * .030 * smoothstep(.0, .08, sd), e = hm - p.y;
    float wisp = texture(uNoise, vec2(p.x * .55 - uTime * .0045, p.y * 1.9 + .3)).r - .5, side = smoothstep(-.010, .022, ax + (nz.g - .5) * .16 + e * .10), fan = ax / (.96 - min(p.y, .94)), hemp = textureLod(uPaperT, vec2(e * .55 + .13, fan * .34 + .4), 2.).a - .5;
    float rock = smoothstep(0., .0022, e) * smoothstep(-.03, .19, p.y - .715 + wisp * .24) * (.060 + .125 * side + .15 * exp(-max(e, 0.) * 22.) + (.10 + .24 * side) * smoothstep(.02, .22, hemp));
    tone = max(tone, shut * max(max(rock, 0.), ring * (.34 + .5 * wisp)));
  }

  // the night rises like damp in paper
  float f = uAct.x, flood = f <= 0. ? -900. : f >= 1. ? 900. : (f * 1.75 - .28 - Y - m * .35 - abs(p.x - .65) * .22) * 460.;
  oA = vec4(C, tone); oB = vec4(24. / vDep, 0., clamp(flood, -900., 900.), 0.);
}`;

export class NightSky {
  readonly mesh: Mesh;
  /** Direction from the main camera to the moon, level: for the path on the water. */
  readonly moonDir = new Vector2();
  private readonly moon_ = new Vector4(MOON.x, MOON.y, MOON.r, 0);
  private readonly act = new Vector4(0, 1, 0, 0);

  constructor(ctx: SceneCtx, main: Shot) {
    const D = Math.PI / 180, yaw = (main.yaw ?? 25) * D, pitch = (main.pitch ?? 24) * D, t = Math.tan(((main.fov ?? 20) * D) / 2), [fw, fh] = main.frame ?? [16, 9], dist = Math.max(fh / 2 / t, fw / 2 / (t * (16 / 9)));
    const fwd = new Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), up = new Vector3().crossVectors(right, fwd), eye = new Vector3(...main.look).addScaledVector(fwd, -dist);
    const g = ctx.geo(90);
    g.sheet(28, 1, (a, b) => { const q = (a - 0.5) * 2.6; return [Math.sin(q) * R, -95 + b * 190, 36 - Math.cos(q) * R]; }, { kind: 'sky', id: 0 });
    const uniforms: Record<string, IUniform> = { ...U, uMoon: { value: this.moon_ }, uAct: { value: this.act }, uLe: { value: eye }, uLf: { value: fwd }, uLr: { value: right }, uLu: { value: up }, uLt: { value: new Vector2(t * (16 / 9), t) } };
    this.mesh = ctx.add(g, { shadow: false, material: ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms, blending: NoBlending, side: 2 })) });
    this.mesh.renderOrder = 99;
    const v = new Vector3().copy(fwd).addScaledVector(right, ((MOON.x / (16 / 9)) * 2 - 1) * t * (16 / 9)).addScaledVector(up, (MOON.y * 2 - 1) * t);
    this.moonDir.set(v.x, v.z).normalize();
  }
  get night(): number { return this.act.x; }
  set night(k: number) { this.act.x = k; }
  /** How full the moon is; its light on the sky follows a little later. */
  get moon(): number { return this.moon_.w; }
  set moon(k: number) { this.moon_.w = k; this.act.z = Math.max(0, (k - 0.35) / 0.65); }
  set mist(k: number) { this.act.y = k; }
}
