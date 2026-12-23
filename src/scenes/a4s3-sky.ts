/**
 * The sky of the summit: a painted backdrop with a sea of clouds, one day long. The hour is a number, 0 to 5, and everything in it is a blend:
 *
 *   0 last dark · 1 first light: the sun stands in the clouds behind the three · 2 morning · 3 gold of the afternoon · 4 rose · 5 blue hour, the moon rises
 *
 *   const sky = new Sky(ctx);  sky.at(1);              // now it is dawn (light and air of the scene go along: MOOD_AT)
 *   await sky.go(5, 6);                                // six seconds later it is evening: the shadows walk round like the hand of a clock
 *   sky.wet(k)                                         // 0 = still an ink drawing, 1 = painted; the front runs out from the sun
 *
 * It is not a dome but a sheet: x = picture heights to the right of the point behind the three friends, y = above the far edge of the clouds.
 * When the camera looks down, the edge of the clouds climbs more slowly than it should (`lift`), so that every picture keeps some sky. Printmakers
 * did the same. The moon is real: on the evening of 24 December 2026 it is full, and a full moon rises where the sun came up.
 */
import { BufferAttribute, BufferGeometry, GLSL3, Mesh, NoBlending, RawShaderMaterial, Vector3, Vector4, type IUniform } from 'three';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import { ease } from '../core/ease';
import type { MoodSpec } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { rgb } from '../kit/geo';

const VERT = /* glsl */ `
in vec3 position; out vec2 vUv;
void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, .99999, 1.); }`;

const FRAG = GLOBALS + PIGMENT + /* glsl */ `
in vec2 vUv;
uniform float uAspect;
uniform vec4 uView;      // x shift, height of the cloud edge, scale, drift
uniform vec4 uOrb;       // sun: x, y, radius, strength
uniform vec4 uMoon;      // moon: x, y, radius, strength
uniform vec4 uHour;      // stars, lamps in the valley, warm rim on the clouds, blue of the shadows
uniform vec4 uFront;     // wet front: x, y, radius, tint
uniform float uPeep;     // 1 = the sun has eyes, and they look into the bowl
uniform vec3 uS0; uniform vec3 uS1; uniform vec3 uS2; uniform vec3 uS3;   // sky from the clouds upwards
uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2;                      // clouds: lit crown, body, foot
uniform vec3 uR0; uniform vec3 uR1;                                        // ridges: far, near
float h11(float n) { return fract(sin(n * 91.345) * 47453.5453); }
// Crowns of one bank of clouds: arcs that lean on each other. 0..1
float crowns(float x, float s) {
  float c = floor(x), h = 0.;
  for (int i = -1; i <= 1; i++) { float k = c + float(i), a = h11(k + s), b = h11(k + s + 37.), R = .52 + .26 * a, d = x - k - .5 - (b - .5) * .46; h = max(h, sqrt(max(R * R - d * d, 0.)) * (.62 + .5 * b)); }
  return h;
}
// The large noise along one row, mixed here and not by the card: some cards round what they mix to 1/255, and on the banks near by that made stairs of eight pixels.
float smoothRow(float u, float v) { float x = u * 512. - .5, i = floor(x); int y = int(v * 512.) & 511; return mix(texelFetch(uNoise, ivec2(int(i) & 511, y), 0).r, texelFetch(uNoise, ivec2((int(i) + 1) & 511, y), 0).r, x - i); }
float bar(vec2 p, float x0, float x1, float y, float h) { return length(vec2(p.x - clamp(p.x, x0, x1), p.y - y)) - h; }
void main() {
  vec2 p = vec2((vUv.x - .5) * uAspect, vUv.y), q = vec2(p.x - uView.x, p.y - uView.y) * uView.z;
  vec4 nz = texture(uNoise, q * vec2(.42, .80) + .13), ng = texture(uNoise, q * vec2(1.6, 2.3) + .57), pp = texture(uPaperT, q * vec2(.62, 1.9) + .2);
  float n = nz.r - .5, m = nz.g - .5, y = q.y, tone, line = 0.;
  // the wiped sky: four pigments, pulled sideways with a wide brush
  float w = y + n * .16 + (pp.a - .5) * .035;
  vec3 C = mix(uS0, uS1, smoothstep(.0, .13, w)); C = mix(C, uS2, smoothstep(.10, .34, w)); C = mix(C, uS3, smoothstep(.30, .74, w));
  tone = smoothstep(.36, .92, w + m * .1) * .20;
  // stars: a dust of cut silver
  if (uHour.x > 0.) for (int i = 0; i < 2; i++) {
    float k = i == 0 ? 44. : 21.; vec2 g = q * k, c = floor(g), f = fract(g) - .5; float r = fract(sin(dot(c, vec2(12.98, 78.23)) + float(i) * 3.) * 43758.5), r2 = fract(r * 57.31), r3 = fract(r * 917.7); vec2 d = abs(f - (vec2(r2, r3) - .5) * .7);
    float sz = (i == 0 ? .055 : .042) * (.5 + r2), st = smoothstep(sz * 1.5, sz * .5, max(d.x, d.y) + min(d.x, d.y) * .5) + .5 * smoothstep(sz * 3.4, 0., d.x + d.y) * step(.6, r3);
    C += step(.885, r) * st * smoothstep(.06, .42, y + r2 * .1) * uHour.x * (.65 + .35 * sin(uTime * (1. + r2 * 2.) + r * 60.)) * vec3(1., .95, .82);
  }
  // the sun: vermilion wiped into gold at its foot, a hair of bare paper around it
  float halo = 0.;
  if (uOrb.w > 0.) {
    vec2 s = q - uOrb.xy; float R = uOrb.z, d = length(s) / R, e = m * .022;
    halo = exp(-max(d - 1., 0.) * 1.35) * uOrb.w; C = mix(C, mix(C, vec3(1., .86, .58), .75), halo * .8); tone += (1. - uOrb.w * .3) * exp(-max(d - 1., 0.) * 1.6) * .10 * smoothstep(1., 1.06, d + e) * uOrb.w;
    C = mix(C, vec3(1., .97, .88), smoothstep(1.052, 1.030, d + e) * .9 * uOrb.w);
    float o = smoothstep(1.004, .992, d + e) * uOrb.w; C = mix(C, mix(vec3(.995, .74, .34), vec3(.885, .27, .13), smoothstep(-.85, .75, s.y / R + n * .7)), o); tone = mix(tone, .0, o); line += .5 * smoothstep(.016, .004, abs(d + e - 1.)) * uOrb.w;
    if (uPeep > .01) { vec2 r = s / R; float k = 0.; for (int i = -1; i <= 1; i += 2) { vec2 z = r - vec2(float(i) * .27 - .16, -.02); k = max(k, smoothstep(1.12, .95, length(z / vec2(.074, .125 * uPeep)))); vec2 bl = r - vec2(float(i) * .47 - .15, -.25); C = mix(C, vec3(1., .62, .42), smoothstep(1.2, .4, length(bl / vec2(.13, .075))) * .6 * uPeep); }
      vec2 mo = r - vec2(-.16, -.20); k = max(k, smoothstep(.028, .012, abs(mo.y - mo.x * mo.x * 3.2)) * smoothstep(.115, .095, abs(mo.x)) * uPeep); C = mix(C, vec3(.13, .09, .10), k * smoothstep(0., .25, uPeep)); }
  }
  // the moon: old silver, with the hare that lives in it hardly to be seen
  if (uMoon.w > 0.) {
    vec2 s = q - uMoon.xy; float R = uMoon.z, d = length(s) / R, e = m * .02, a = exp(-max(d - 1., 0.) * 1.15) * uMoon.w; halo = max(halo, a * .7);
    C += vec3(.50, .42, .36) * a * .42 * (.6 + .8 * nz.g) + vec3(.20, .16, .12) * exp(-abs(d - 1.9) * 9.) * .5 * uMoon.w;
    float o = smoothstep(1.004, .990, d + e) * uMoon.w, mare = smoothstep(.50, .66, texture(uNoise, s / R * .11 + .71).r) * .13; C = mix(C, vec3(1.02, .985, .90) * (1. - mare) * (.97 + .10 * n), o); tone = mix(tone, .0, o); line += .4 * smoothstep(.016, .004, abs(d + e - 1.)) * uMoon.w;
  }
  // thin bars of mist across the disc
  { vec2 b = vec2(q.x + uView.w * .25, q.y + n * .012); float d = min(min(bar(b, -.31, .10, .135, .0085), bar(b, .02, .36, .172, .0070)), min(bar(b, -.66, -.40, .235, .0060), bar(b, .52, .93, .115, .0080))); float k = smoothstep(.0016, -.0016, d) * uHour.z, kk = smoothstep(.75, .35, abs(ng.r - .5) * 2.); C = mix(C, mix(uC0, uS1, .30), k * .9); tone *= 1. - k; line = line * (1. - k * .85) + .34 * smoothstep(.0030, .0010, abs(d)) * uHour.z * kk; }
  // ridges: the far world stands in the mist, painted in one pull and wiped out downwards
  for (int i = 0; i < 3; i++) {
    float f = float(i), x = q.x * (1. + f * .25) + f * 3.7, r = texture(uNoise, vec2(x * .30 + f * .37, .21 + f * .29)).r - .5, r2 = texture(uNoise, vec2(x * 1.15 + f * .13, .43 + f * .11)).g - .5, h = .062 - f * .020 + r * (.17 - .03 * f) + r2 * .030 + .030 * smoothstep(.2, .9, abs(q.x)), snow = -1.;
    if (i == 1) { float dx = q.x + .605, s = abs(dx) / .33, c = .238 * pow(max(1. - s, 0.), 1.75); c = min(c, .194 + r2 * .010 + abs(dx) * .05); h = max(h, c - .010); snow = smoothstep(.122 + .038 * abs(fract(dx * 31. + r2 * 1.4) - .5) * 2. + r * .06, .128 + .038 * abs(fract(dx * 31. + r2 * 1.4) - .5) * 2. + r * .06, y) * step(abs(dx), .16); }
    float d = h - y, e = smoothstep(.0, .0022, d), g = e * exp(-max(d, 0.) * (13. + 5. * f));
    vec3 rc = mix(uR0, uR1, f * .5); C = mix(mix(C, mix(uS0, uC0, .35), e * .92), rc, g * (.74 + .14 * f)); tone = mix(tone, .0, e * .9) + g * (.17 + .10 * f) * (.65 + .8 * nz.g);
    if (snow > 0.) { float sh = smoothstep(-.02, .05, q.x + .605 + r2 * .06); C = mix(C, mix(vec3(1., .985, .96), uR0 * .55 + .45, sh * .55), snow * e); tone = mix(tone, .05 + .10 * sh, snow * e); }
    line *= 1. - e;   // what stands in front covers the lines behind it: the ring of the sun, the farther range
    line += e * smoothstep(.0040, .0012, d) * (.30 + .10 * f) * smoothstep(.30, .55, ng.r + .10) * (i == 1 ? 1.3 : 1.);
  }
  // the three countries, far below: red forest, river, lantern town
  if (y < .05 && y > -.09) {
    float a = smoothstep(.10, .0, abs(q.x + .98)) * smoothstep(.018, .0, abs(y - .006)), b = 0.; a *= smoothstep(.42, .62, ng.g); C = mix(C, vec3(.80, .33, .16), a * .75);
    if (uHour.y > 0.) { vec2 g = vec2(q.x - .80, y - .004) * vec2(95., 130.), c = floor(g), f = fract(g) - .5; float r = h11(c.x * 7. + c.y * 31.); b = step(.55, r) * smoothstep(.30, .05, length(f - (vec2(fract(r * 7.), fract(r * 13.)) - .5) * .5)) * smoothstep(.15, .06, abs(q.x - .80)) * smoothstep(.022, .008, abs(y - .006)); C += b * uHour.y * vec3(1., .66, .26) * 1.4; }
  }
  // the sea of clouds: near banks first, stop at the first one that covers this spot
  for (int i = 6; i >= 0; i--) {
    float f = float(i), s = .052 * pow(1.56, f), y0 = -.006 - f * .0150 - f * f * .0118, dx = uView.w * (1.7 - f * .15), t = smoothRow((q.x + dx * s) * (.66 / (1. + f * .42)) + f * .213, .31 + f * .13);
    float u = q.x / s + f * 5.3 + dx, hi = crowns(u, f * 17.), lo = crowns(u * 2.6 + 3., f * 17. + 5.), sm = crowns(u * 6.1 + 1.7, f * 11. + 2.), rise = smoothstep(.36, .66, t), top = y0 + s * (.10 + 1.30 * rise) * (hi * .74 + lo * .26 + sm * .055 * (.4 + .12 * f)), d = top - y;
    if (d < -.0022) continue;
    float deep = d / (s * 1.10), sun = exp(-abs(q.x - uOrb.x) * 1.7) * uHour.z, side = (lo - .55) * .5 + (hi - .6) * .35;
    // the body of a cloud: lit crown, blue belly, and the belly dissolves into the bank in front of it
    vec3 K = mix(uC0, uC1, smoothstep(.06, .62, deep + n * .35 - side * .35)); K = mix(K, uC2, smoothstep(.50, 1.45, deep + n * .5) * .80); K = mix(K, mix(uC0, uS0, .35), smoothstep(1.35, 2.6, deep + m * .4) * .75);
    K = mix(K, vec3(1., .78, .46), sun * exp(-deep * 8.) * .90); K = mix(K, mix(uS0, uC0, .5), smoothstep(4.5, 0., f) * .42);
    float in_ = smoothstep(-.0018, .0004, d), T = (smoothstep(.10, .80, deep + n * .4 - side * .3) * .15 + smoothstep(.60, 1.3, deep + n * .5) * .10) * smoothstep(3.2, 1.5, deep) * (.45 + .10 * f) * uHour.w;
    float br = smoothstep(.20, .50, ng.g + .10 + .06 * f), ln = smoothstep(.0014 + .00045 * f + .0020 * ng.r, .0002, abs(d)) * br;
    // a second, thinner line inside the crown, as if the brush had come back once
    float in2 = d - s * (.13 + .30 * (1. - lo) * rise + .05 * sm), arc = smoothstep(.0012 + .00028 * f, .0002, abs(in2)) * smoothstep(.50, .64, ng.r + .04 * f) * smoothstep(1.5, 3.5, f) * rise;
    C = mix(C, K, in_); tone = mix(tone, T, in_); line = line * (1. - in_) + ln * (.52 + .08 * f) + arc * .38; break;
  }
  tone = 1. - (1. - tone) * (1. - .80 * clamp(line, 0., 1.)); C *= mix(vec3(1.), vec3(.40, .42, .56), clamp(line, 0., 1.) * .62);
  C *= 1. + (pp.b - .5) * .10;
  float flood = clamp((uFront.z - length((q - uFront.xy) * vec2(1., 1.1))) * 900., -900., 900.);
  oA = vec4(mix(vec3(1.), C, uFront.w), tone); oB = vec4(24. / 400., 0., flood, 0.);
}`;

type Look = { s: [string, string, string, string]; c: [string, string, string]; r: [string, string]; sun: [number, number, number, number]; moon: [number, number, number, number]; stars: number; lamps: number; rim: number; ink: number };
/** Pigments of the sky, one row for every hour. */
const HOURS: readonly Look[] = [
  /* 0 last dark   */ { s: ['#f0c9a8', '#8f86ad', '#46598f', '#22305f'], c: ['#cfd3e6', '#8f9cc6', '#5d6fa6'], r: ['#6f7fae', '#4a5c90'], sun: [0.0, -0.20, 0.165, 0], moon: [0, -0.3, 0.1, 0], stars: 0.55, lamps: 1, rim: 0.0, ink: 1.0 },
  /* 1 first light */ { s: ['#ffd9a0', '#f7b27c', '#e9b3a6', '#8ea3cd'], c: ['#fff3e0', '#f0c3b4', '#a9a3cc'], r: ['#b3a0c4', '#7a80b4'], sun: [0.0, 0.072, 0.165, 1], moon: [0, -0.3, 0.1, 0], stars: 0, lamps: 0.25, rim: 1.0, ink: 1.0 },
  /* 2 morning     */ { s: ['#fbeed6', '#dbe6ea', '#9fc0de', '#4f86c2'], c: ['#fffdf8', '#dfe8f2', '#a3bbdb'], r: ['#8fb0d2', '#5f8cbc'], sun: [0.62, 0.52, 0.085, 1], moon: [0, -0.3, 0.1, 0], stars: 0, lamps: 0, rim: 0.35, ink: 1.0 },
  /* 3 afternoon   */ { s: ['#ffe9b8', '#ffdf9c', '#f6cf86', '#8fb2cf'], c: ['#fffaea', '#f7ddb0', '#c3a9a8'], r: ['#b39f9c', '#8a82a0'], sun: [1.9, 0.60, 0.085, 0], moon: [0, -0.3, 0.1, 0], stars: 0, lamps: 0, rim: 0.4, ink: 1.0 },
  /* 4 rose        */ { s: ['#8f8fbd', '#e7a7ae', '#f3b9a6', '#8d8fc4'], c: ['#ffe3da', '#dba4b4', '#7f7bae'], r: ['#6f6fa6', '#565c98'], sun: [2.4, 0.2, 0.085, 0], moon: [0.0, -0.10, 0.118, 0], stars: 0.05, lamps: 0.5, rim: 0.0, ink: 1.0 },
  /* 5 blue hour   */ { s: ['#5b6da6', '#9d86b0', '#4d5f9c', '#1f2c5e'], c: ['#b9c1df', '#6f7fb4', '#3c4c86'], r: ['#4d5d96', '#334279'], sun: [2.4, 0.0, 0.085, 0], moon: [0.0, 0.155, 0.118, 1], stars: 0.8, lamps: 1, rim: 0.0, ink: 1.0 },
];
const M = (x: Partial<MoodSpec>): Partial<MoodSpec> => x;
/** Light and air that go with the hours. Yaw 180 = from behind the three, 90 = from the right, 0 = from the viewer. */
export const MOOD_AT: readonly Partial<MoodSpec>[] = [
  M({ sunYaw: 160, sunPitch: 14, night: 0.55, snow: 0.85, fogNear: 40, fogFar: 200, mist: 0, cast: 0.9, windYaw: 60, wind: 0.3, light: '#8f9fd0', shade: '#43507f', fog: '#a9b3d6', ink: '#171a2a', glow: 0.9 }),
  M({ sunYaw: 160, sunPitch: 14, night: 0, snow: 0.85, fogNear: 40, fogFar: 200, mist: 0, cast: 1, windYaw: 60, wind: 0.35, light: '#fff1de', shade: '#a99fd2', fog: '#ffdcb8', ink: '#1f1a22', glow: 0.8 }),
  M({ sunYaw: 118, sunPitch: 26, night: 0, snow: 0.85, fogNear: 40, fogFar: 200, mist: 0, cast: 1, windYaw: 60, wind: 0.3, light: '#fffcf5', shade: '#a2b8e2', fog: '#e4edf4', ink: '#1b191d', glow: 0.8 }),
  M({ sunYaw: 46, sunPitch: 23, night: 0, snow: 0.85, fogNear: 40, fogFar: 200, mist: 0, cast: 1, windYaw: 60, wind: 0.2, light: '#ffedcb', shade: '#a59cce', fog: '#ffe9c0', ink: '#211a1c', glow: 0.8 }),
  M({ sunYaw: -14, sunPitch: 11, night: 0.15, snow: 0.85, fogNear: 40, fogFar: 200, mist: 0, cast: 0.9, windYaw: 60, wind: 0.15, light: '#f7cdc6', shade: '#827bb6', fog: '#d9b0c0', ink: '#1e1a28', glow: 0.9 }),
  M({ sunYaw: 160, sunPitch: 24, night: 0.86, snow: 0.85, fogNear: 40, fogFar: 200, mist: 0, cast: 0.85, windYaw: 60, wind: 0.12, light: '#7488c2', shade: '#2f3e6e', fog: '#7a88bb', ink: '#0f1326', glow: 1 }),
];

const mixN = (a: number, b: number, k: number) => a + (b - a) * k;

export class Sky {
  readonly mesh: Mesh;
  hour = 0;
  /** From here (degrees -20) the sun comes up exactly behind the three. */
  static readonly YAW0 = -20 * (Math.PI / 180);
  /** The clouds go on where they were when the next scene shows the same sky. */
  private static drift = 0;
  private readonly u: Record<string, IUniform>;
  private readonly view = new Vector4(0, 0.4, 1, 0);
  private turn = 0;
  /** Picture heights per degree of looking down, and where the edge of the clouds stands when the camera looks straight ahead. */
  lift = { at0: 0.215, per: 0.0300 };
  /** How much the way of the camera since its last cut moves the backdrop. Before the cut to IV-4 it runs to 0: a cut forgets that way, and the moon must not jump. */
  pan = 1;

  constructor(readonly ctx: SceneCtx) {
    const v4 = () => ({ value: new Vector4() }), v3 = () => ({ value: new Vector3() });
    this.u = { ...U, uView: { value: this.view }, uOrb: v4(), uMoon: v4(), uHour: v4(), uFront: { value: new Vector4(0, 0.05, 9, 1) }, uPeep: { value: 0 }, uS0: v3(), uS1: v3(), uS2: v3(), uS3: v3(), uC0: v3(), uC1: v3(), uC2: v3(), uR0: v3(), uR1: v3() };
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setIndex([0, 1, 2]);
    const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, blending: NoBlending, side: 2 });
    this.mesh = new Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 99;
    ctx.mesh(this.mesh, 'world');
    ctx.own({ dispose: () => { m.dispose(); } });
    ctx.app.late.push(this.follow); ctx.own({ dispose: () => { const l = ctx.app.late, i = l.indexOf(this.follow); if (i >= 0) l.splice(i, 1); } });
    this.at(0);
  }
  /** How high in the picture the ground behind the three ends, 0..1 from the bottom. */
  private brink(k: number): number { const c = this.ctx.cam.cam, e = c.matrixWorld.elements, x = 0 - e[12], y = 0 - e[13], z = -5.6 - e[14], d = -(x * e[8] + y * e[9] + z * e[10]); return d > 0.5 ? 0.5 + ((x * e[4] + y * e[5] + z * e[6]) / d) * k : 0; }
  /** The backdrop goes with the camera, a little slower than the world. */
  private follow = (dt: number): void => {
    const c = this.ctx.cam, f = c.fwd, D = 180 / Math.PI, pitch = Math.asin(Math.max(-1, Math.min(1, -f.y))) * D, yaw = Math.atan2(-f.x, -f.z), k = 0.5 / Math.tan((c.cam.fov / D) / 2);
    this.view.x = Math.max(-1.2, Math.min(1.2, (yaw - Sky.YAW0) * k * 0.55)) - c.panX * 0.10 * this.pan; this.view.y = Math.max(this.lift.at0 + this.lift.per * pitch, this.brink(k) + 0.045); this.view.z = Math.max(0.6, Math.min(1.2, c.cam.fov / 28)); this.view.w = Sky.drift += dt * 0.0045;
  };
  /** Paint the front: 0 = ink drawing, 1 = everything has its colour. */
  wet(k: number, tint = 1): void { const f = this.u.uFront.value as Vector4; f.z = k >= 1 ? 9 : k <= 0 ? -3 : k * 2.6 - 0.02; f.w = tint; }
  /** The sun looks round the corner (0..1): two eyes, a small smile. */
  peep(k: number): void { this.u.uPeep.value = Math.max(0, Math.min(1.15, k)); }
  /** Be this hour now. Whole numbers are the painted ones, the rest is mixed. */
  at(hour: number, light = true): void {
    this.hour = hour;
    const i = Math.max(0, Math.min(HOURS.length - 2, Math.floor(hour))), k = Math.max(0, Math.min(1, hour - i)), a = HOURS[i], b = HOURS[i + 1], u = this.u;
    const col = (n: string, x: string, y: string) => { const p = rgb(x), q = rgb(y); (u[n].value as Vector3).set(mixN(p[0], q[0], k), mixN(p[1], q[1], k), mixN(p[2], q[2], k)); };
    for (let j = 0; j < 4; j++) col('uS' + j, a.s[j], b.s[j]);
    for (let j = 0; j < 3; j++) col('uC' + j, a.c[j], b.c[j]);
    for (let j = 0; j < 2; j++) col('uR' + j, a.r[j], b.r[j]);
    (u.uOrb.value as Vector4).set(mixN(a.sun[0], b.sun[0], k), mixN(a.sun[1], b.sun[1], k), mixN(a.sun[2], b.sun[2], k), i === 0 ? Math.min(1, k * 4) : mixN(a.sun[3], b.sun[3], k));
    (u.uMoon.value as Vector4).set(b.moon[0], i === 3 ? -0.3 : mixN(a.moon[1], b.moon[1], k), b.moon[2], i === 4 ? Math.min(1, k * 3) : a.moon[3]);
    (u.uHour.value as Vector4).set(mixN(a.stars, b.stars, k), mixN(a.lamps, b.lamps, k), mixN(a.rim, b.rim, k), mixN(a.ink, b.ink, k));
    if (light) this.light(i, k);
  }
  private readonly mix: Record<string, number | [number, number, number]> = {};
  private light(i: number, k: number): void {
    const a = MOOD_AT[i] as Record<string, number | string>, b = MOOD_AT[i + 1] as Record<string, number | string>, o = this.mix;
    for (const n in a) {
      const x = a[n], y = b[n];
      if (typeof x === 'number') o[n] = mixN(x, y as number, k); else { const p = rgb(x), q = rgb(y as string); o[n] = [mixN(p[0], q[0], k), mixN(p[1], q[1], k), mixN(p[2], q[2], k)]; }
    }
    // from the evening light in front to the moon behind there is no way round: the moon simply takes over when it is dark enough
    if (i === 4) { const s = k < 0.5 ? 0 : 1; o.sunYaw = s ? 160 : MOOD_AT[4].sunYaw!; o.sunPitch = s ? mixN(8, 24, (k - 0.5) * 2) : mixN(MOOD_AT[4].sunPitch!, 5, k * 2); }
    this.ctx.mood.set(o as Partial<MoodSpec>);
  }
  /** Let time pass. */
  async go(hour: number, seconds: number): Promise<void> {
    const from = this.hour, mine = ++this.turn;
    await this.ctx.tween(seconds, (k) => { if (this.turn === mine) this.at(from + (hour - from) * k); }, ease.soft);
  }
}
