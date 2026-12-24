/**
 * What lies behind the clearing: a wood that goes on and on, each row paler than the one before it, and at the very end a moon as large as a house.
 *
 *   sky.night 0..1   the un-named wood is an ink drawing; the night comes up in it like damp in paper
 *   sky.moon  0..1   0 = under the hill .. 1 = it stands on it. Its light runs before it
 *   sky.beat         the disc trembles a little when twenty bellies are hit at once
 */
import { GLSL3, NoBlending, RawShaderMaterial, Vector3, Vector4, type Mesh } from 'three';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { MOON } from './a2d.plan';

const EYE = new Vector3(1.6, 3.4, 13), R = 150;
const VERT = GLOBALS + /* glsl */ `
in vec3 position; out vec3 vD; out float vDep; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 uFrom;
void main() { vD = position - uFrom; vDep = dot(position - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

const FRAG = GLOBALS + PIGMENT + /* glsl */ `
in vec3 vD; in float vDep;
uniform vec4 uMoonAt;   // where the moon stands: around, up, radius, how bright
uniform vec4 uAct;      // night, light behind the hill, -, -
float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
// one row of stems: how much of one is here, and how near we are to its edge
vec2 row(vec2 p, float every, float thick, float seed) {
  float q = p.x / every, i = floor(q), best = 0., rim = 0.;
  for (int k = -1; k <= 1; k++) { float id = i + float(k), r = h1(id + seed), r2 = h1(id * 1.7 + seed + 3.), c = (id + .5 + (r - .5) * .85) * every + (r2 - .5) * every * .5 * p.y, w = thick * (.55 + .9 * r2), d = abs(p.x - c) - w, aa = fwidth(p.x) * .9 + 1e-5;
    float in_ = smoothstep(aa, -aa, d); best = max(best, in_ * (.75 + .25 * r)); rim = max(rim, smoothstep(aa * 2.6, aa * .7, abs(d))); float n = fract(p.y * 7. * (.8 + .5 * r) + r * 5.); rim = max(rim, in_ * smoothstep(.05, .0, min(n, 1. - n)) * .8); }
  return vec2(best, rim);
}
void main() {
  float l = length(vD.xz); vec2 p = vec2(atan(vD.x, -vD.z), vD.y / l);
  vec4 nz = texture(uNoise, p * vec2(1.1, 1.6) + .13), ng = texture(uNoise, p * vec2(3.1, 4.6) + vec2(uTime * .0011, .4)), pp = texture(uPaperT, p * vec2(1.9, 5.));
  float n = nz.r - .5, m = nz.g - .5, y = p.y + n * .10;
  float d = length((p - uMoonAt.xy) * vec2(1., 1.02)) / uMoonAt.z, li = uMoonAt.w, back = uAct.y;
  // air: a pale breath over the ground, then blue, then nearly nothing
  vec3 C = mix(vec3(.205, .395, .450), vec3(.070, .175, .275), smoothstep(-.03, .22, y)); C = mix(C, vec3(.022, .052, .135), smoothstep(.16, .60, y + (pp.a - .5) * .06));
  float q0 = max(d - .92, 0.), glow = exp(-q0 * 2.0) * li, wide = exp(-q0 * 1.05) * li, low = back * exp(-abs(p.x - .02) * 2.6) * smoothstep(.30, -.05, y);
  C += vec3(.17, .25, .26) * low * (1. - .6 * li) + vec3(.62, .46, .20) * glow * (.75 + .5 * nz.g) + vec3(.050, .095, .110) * wide;
  float tone = 0.;
  // four rows, from the mist to us
  vec2 a = row(p + vec2(.31, 0.), .0190, .0021, 11.), b = row(p, .031, .0040, 37.), c = row(p + vec2(.11, 0.), .062, .0078, 71.), e = row(p + vec2(.07, 0.), .150, .0125, 5.);
  float open = mix(1., smoothstep(1.02, 1.42, d), li);                                            // before the moon the wood keeps back
  float up = smoothstep(.0, .42, y);
  C = mix(C, mix(vec3(.155, .320, .385), vec3(.045, .115, .200), up) + vec3(.16, .13, .06) * glow, a.x * .75 * open); C = mix(C, C * 1.25 + vec3(.02, .04, .04), a.y * .25 * open); tone += a.y * .10;
  float mist = smoothstep(.13, -.03, y + m * .08); C = mix(C, vec3(.20, .385, .435) + vec3(.20, .16, .08) * glow + vec3(.06, .09, .09) * low, mist * .60);
  C = mix(C, mix(vec3(.095, .235, .295), vec3(.030, .085, .155), up) + vec3(.13, .10, .05) * glow, b.x * .88 * open); C = mix(C, C * 1.35 + vec3(.015, .03, .03), b.y * .30 * open); tone = max(tone, b.y * .20); tone *= 1. - mist * .7;
  C = mix(C, mix(vec3(.050, .150, .195), vec3(.018, .055, .110), up) + vec3(.09, .07, .03) * glow, c.x * .96 * open); C = mix(C, C * 1.7 + vec3(.02, .045, .045), c.y * .35 * open); tone = max(tone, c.y * .34);
  C = mix(C, vec3(.016, .050, .085), e.x * .97 * open * smoothstep(-.10, .02, p.y)); C = mix(C, vec3(.07, .15, .18), e.y * .30 * open * (1. - smoothstep(.2, .5, p.y))); tone = max(tone, e.y * .46 + e.x * .05);
  // crowns: brush marks that hang down, thick above, single leaves below
  { vec2 q = p * vec2(15., 7.); float lf = texture(uNoise, q * .33 + 5.).r * .55 + texture(uNoise, q * 1.1 + 2.).g * .45, th = smoothstep(.14, .56, p.y + (nz.b - .5) * .10), k = smoothstep(.71 - .40 * th, .75 - .38 * th, lf) * step(.02, th);
    C = mix(C, mix(vec3(.028, .090, .120), vec3(.012, .034, .075), smoothstep(.2, .6, p.y)) + vec3(.12, .10, .05) * glow, k * .92 * mix(1., open, .85)); tone = max(tone, k * (.10 + .16 * lf)); }
  C *= 1. + (pp.b - .5) * .10;
  float under = smoothstep(.0, -.07, p.y + m * .03); C = mix(C, vec3(.140, .305, .335) + vec3(.22, .17, .08) * glow + vec3(.08, .10, .09) * low, under); tone *= 1. - under;
  float f = uAct.x, flood = f <= 0. ? -900. : f >= 1. ? 900. : (f * 1.9 - .35 - p.y * .9 - m * .4 - abs(p.x) * .30) * 460.;
  oA = vec4(C, tone); oB = vec4(24. / vDep, 0., clamp(flood, -900., 900.), 0.);
}`;

const DISC_V = GLOBALS + /* glsl */ `
in vec3 position; in vec2 uv; out vec2 vP; out float vDep; uniform mat4 modelMatrix; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = uv * 2. - 1.; vDep = dot(w.xyz - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * w; }`;
/** Gold leaf that has been touched by many hands, and somebody with long ears in it, as everywhere in this country. */
const DISC_F = GLOBALS + PIGMENT + /* glsl */ `
in vec2 vP; in float vDep; uniform vec4 uDiscA;   // beat, light, -, -
float cap(vec2 p, vec2 a, vec2 b, float r) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t) - r; }
float rabbit(vec2 q) {
  float d = length((q - vec2(.16, -.16)) * vec2(.95, 1.)) - .31; d = min(d, length(q - vec2(-.16, .16)) - .185);
  d = min(d, cap(q, vec2(-.10, .30), vec2(.02, .66), .065)); d = min(d, cap(q, vec2(-.20, .31), vec2(-.26, .68), .06)); d = min(d, cap(q, vec2(.0, -.02), vec2(-.40, .06), .055));
  d = min(d, max(abs(q.x + .47) - .15 - .10 * (q.y + .42), abs(q.y + .42) - .17)); return d;
}
void main() {
  vec2 q = vP * 1.03; vec4 nz = texture(uNoise, q * .22 + .3), nf = texture(uNoise, q * .9 + .1), pp = texture(uPaperT, q * vec2(.35, .8)); float r = length(q), w = (nz.g - .5) * .020; if (r + w > 1.) discard;
  vec3 C = mix(vec3(1., .880, .560), vec3(1., .975, .860), smoothstep(-.95, .75, q.y + (nz.r - .5) * .9)); C = mix(C, vec3(.985, .760, .385), smoothstep(.62, 1., r) * .55);
  float ear = smoothstep(.05, -.05, rabbit(q * .96 + (nf.rg - .5) * .07)), sea = smoothstep(.52, .70, nz.r * .55 + nf.g * .45) * smoothstep(1., .6, r); C = mix(C, vec3(.93, .70, .36), ear * .62 + sea * .16 * (1. - ear));
  C *= 1. + (nf.r - .5) * .10; C *= 1.0 + .06 * uDiscA.x; float rim = smoothstep(.985, .995, r + w);
  oA = vec4(C, rim * .10); oB = vec4(24. / vDep, 7., 900., .3 * rim);
}`;

export class Sky {
  readonly mesh: Mesh; readonly disc: Mesh; private readonly at = new Vector4(0, 0, 0.12, 0); private readonly act = new Vector4(0, 0, 0, 0); private readonly da = new Vector4(0, 1, 0, 0); private m = 0;
  constructor(ctx: SceneCtx) {
    const g = ctx.geo(390); g.sheet(26, 1, (a, b) => { const q = (a - 0.5) * 2.7; return [EYE.x + Math.sin(q) * R, -40 + b * 190, EYE.z - Math.cos(q) * R]; }, { kind: 'sky', id: 0 });
    this.mesh = ctx.add(g, { shadow: false, material: ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uFrom: { value: EYE }, uMoonAt: { value: this.at }, uAct: { value: this.act } }, blending: NoBlending, side: 2 })) }); this.mesh.renderOrder = 99;
    const d = ctx.geo(391); d.sheet(1, 1, (u, v) => [(u - 0.5) * 2 * MOON.r, (v - 0.5) * 2 * MOON.r, 0], { kind: 'sky', id: 0 });
    this.disc = ctx.prop(d, { shadow: false, material: ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: DISC_V, fragmentShader: DISC_F, uniforms: { ...U, uDiscA: { value: this.da } }, blending: NoBlending, side: 2 })) }); this.disc.frustumCulled = false; this.moon = 0;
    ctx.onUpdate((dt) => { this.da.x *= Math.exp(-dt * 6); });
  }
  get night(): number { return this.act.x; } set night(k: number) { this.act.x = k; }
  /** The light that comes before the moon. */ get back(): number { return this.act.y; } set back(k: number) { this.act.y = k; }
  get moon(): number { return this.m; } set moon(k: number) {
    this.m = k; const y = MOON.down + (MOON.up - MOON.down) * k; this.disc.position.set(MOON.x, y, MOON.z); this.disc.visible = k > 0.001;
    const dx = MOON.x - EYE.x, dz = MOON.z - EYE.z, l = Math.hypot(dx, dz); this.at.set(Math.atan2(dx, -dz), (y - EYE.y) / l, MOON.r / l, Math.max(0, Math.min(1, (k - 0.15) / 0.7)));
  }
  beat(k = 1): void { this.da.x = k; }
}
