/**
 * The sky over the garden, and what can be seen from up here: a sea of cloud with a few peaks standing in it. Four hours of four seasons
 * (morning, noon, evening, dusk), the empty drawing, and at the end gold leaf. It belongs to the quarter she stands in and changes with the
 * same fronts as the garden (zone 'sky', state 5 = gold).
 *
 * One curved sheet far away. Everything is placed in the picture of the `main` camera: p = x in picture heights from the left (0..1.78), y from
 * the bottom; the ledge ends at about y .55, the mesa with the screen stands between x .72 and 1.28.
 */
import { GLSL3, NoBlending, RawShaderMaterial, Vector2, Vector3, type IUniform, type Mesh } from 'three';
import type { Shot } from '../core/camera';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { SEA_FRAG, type Seasons } from './a4s1.season';

export const GOLD = 5;

const VERT = GLOBALS + /* glsl */ `
in vec3 position; out vec3 vW; out vec3 vQ; out float vDep;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec3 uLe; uniform vec3 uLf; uniform vec3 uLr; uniform vec3 uLu; uniform vec2 uLt;   // the main camera: eye, forward, right, up, tangents
void main() {
  vec3 d = position - uLe; vQ = vec3(dot(d, uLr) / uLt.x, dot(d, uLu) / uLt.y, dot(d, uLf));
  vW = position; vDep = dot(position - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}`;

const FRAG = GLOBALS + PIGMENT + SEA_FRAG.replace(/(flat )?in (vec3|float) v(Sea|ShA|ColB);/g, '') + /* glsl */ `
in vec3 vW; in vec3 vQ; in float vDep;
uniform vec4 uOrb;       // sun x y, moon x y
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 nz, ng, pp;
struct Pal { vec3 top, mid, low, peak, peakS, snow, sea, seaS; float cap; };
// a peak folded like paper: x = how far inside (picture heights), y = 1 on the shaded face, z = metres below the summit
vec3 peak(vec2 p, vec2 t, float w, float s) {
  float n = texture(uNoise, vec2(p.x * 1.1 + s, s * .37)).r - .5, dx = p.x - t.x, down = abs(dx) / w; float h = t.y - (pow(down, .86) * .34 + down * down * .10) - abs(n) * .035 * smoothstep(0., .35, down);
  float rib = dx + (texture(uNoise, vec2(p.y * 1.5 + s, .3 + s)).r - .5) * .10 + (t.y - p.y) * .12, fold = texture(uNoise, vec2(p.x * 2.1 + p.y * .6 + s, p.y * .55)).g;
  return vec3(h - p.y, smoothstep(-.004, .004, rib + (fold - .5) * .07), t.y - p.y);
}
// the sea of cloud: scalloped crests. > 0 inside
float crest(float x, float y0, float f, float s) { float n = texture(uNoise, vec2(x * .31 + s, s * .71)).r - .5; float a = abs(sin(x * f + n * 5. + s * 9.)), b = abs(sin(x * f * 2.3 + n * 7. + s * 4.)); return y0 + a * .017 + b * .007 + n * .10; }
vec4 paint(vec2 p, Pal P, float ln) {
  float n = nz.r - .5, m = nz.g - .5, Y = (p.y - .55) / .45, tone = 0.;
  vec3 C = mix(P.low, P.mid, smoothstep(.10, .55, Y + n * .30)); C = mix(C, P.top, smoothstep(.45, 1.02, Y + n * .34));
  tone += smoothstep(.70, 1.25, Y + n * .4) * .10;
  return vec4(C, tone);
}
void range(inout vec4 S, vec2 p, Pal P, float ink) {
  for (int i = 0; i < 4; i++) {
    vec2 t = i == 0 ? vec2(.60, .685) : i == 1 ? vec2(1.215, .672) : i == 2 ? vec2(.405, .752) : vec2(1.485, .838); float w = i == 0 ? .30 : i == 1 ? .26 : i == 2 ? .40 : .66;
    vec3 k = peak(p, t, w, float(i) * 3.7 + 1.); float in_ = smoothstep(0., .0022, k.x); if (in_ <= 0.) continue;
    float cap = smoothstep(.012, -.004, k.z - P.cap * (.10 + .10 * float(i / 2)) * (.65 + 1.3 * texture(uNoise, vec2(p.x * 4.2, .13 + float(i))).r)), fade = smoothstep(.60, .70, p.y + float(i == 3) * .02);
    vec3 c = mix(P.peak, P.peakS, k.y * .85); c *= .94 + .16 * nz.g; c = mix(c, mix(P.snow, mix(P.snow, P.peakS, .42), k.y), cap); c = mix(P.sea, c, .35 + .65 * fade);
    float str = smoothstep(.56, .70, texture(uPaperT, vec2(p.y * .9 + p.x * .5 * (k.y * 2. - 1.), p.x * 1.6 - p.y * .6 * (k.y * 2. - 1.))).a) * (1. - cap * .7);
    S.rgb = mix(S.rgb, c, in_); S.a = mix(S.a, (.05 + .20 * k.y * (1. - cap) + str * .16) * fade * (.6 + ink), in_); S.a += smoothstep(.0045, .001, abs(k.x - .0012)) * (.34 + .30 * ink) * fade;
  }
  // cloud sea in front of their feet
  for (int i = 0; i < 3; i++) {
    float f = float(i), h = crest(p.x + uTime * .0016 * (1. + f), .612 - f * .024, 17. - f * 3., f * 2.7 + .4), d = h - p.y, in_ = smoothstep(0., .0022, d);
    S.rgb = mix(S.rgb, mix(P.sea, P.seaS, smoothstep(.0, .05, d + (nz.g - .5) * .03)), in_); S.a = mix(S.a, .03, in_ * .95); S.a += smoothstep(.0040, .0008, abs(d - .001)) * (.20 + .30 * ink) * (.5 + ng.r);
  }
}
void disc(inout vec4 S, vec2 p, vec2 at, float R, vec3 a, vec3 b, float halo, vec3 hc) {
  vec2 s = p - at; float w = (nz.g - .5) * .03, d = length(s) / R; S.rgb = mix(S.rgb, hc, halo * exp(-max(d - 1., 0.) * 1.4)); float o = smoothstep(1.006, .990, d + w); S.rgb = mix(S.rgb, mix(a, b, smoothstep(-.9, .6, s.y / R + (nz.r - .5) * .8)), o); S.a = mix(S.a, .02, o); S.a += smoothstep(.035, .0, abs(d + w - 1.)) * .10;
}
// one bar of haze or gold: round ends
float bar(vec2 p, float x0, float x1, float y, float h) { vec2 q = vec2(p.x - clamp(p.x, x0, x1), p.y - y); return length(q) - h; }
float bands(vec2 p) {
  p.x += uTime * .0011; p.y += (nz.r - .5) * .008;
  float a = min(bar(p, .30, .55, .700, .0095), bar(p, .40, .66, .681, .0095)); a = min(a, bar(p, 1.30, 1.52, .716, .0095)); a = min(a, bar(p, 1.42, 1.80, .695, .0105)); a = min(a, bar(p, .16, .34, .845, .0080)); return min(a, bar(p, 1.62, 1.80, .905, .0080));
}
vec4 skyAt(int s, vec2 p) {
  Pal P; vec4 S; float ink = 0.;
  if (s == 0) { P = Pal(vec3(.66, .80, .90), vec3(.97, .95, .93), vec3(.985, .80, .79), vec3(.66, .74, .86), vec3(.50, .62, .80), vec3(1., .985, .985), vec3(1., .955, .94), vec3(.97, .85, .85), 1.); }
  else if (s == 1) { P = Pal(vec3(.11, .30, .67), vec3(.33, .60, .84), vec3(.84, .95, .95), vec3(.35, .60, .62), vec3(.17, .42, .56), vec3(.98, .99, 1.), vec3(1., 1., .985), vec3(.80, .91, .95), .25); }
  else if (s == 2) { P = Pal(vec3(.46, .40, .62), vec3(.93, .56, .38), vec3(1., .84, .50), vec3(.62, .44, .52), vec3(.38, .30, .50), vec3(1., .92, .80), vec3(1., .90, .68), vec3(.94, .68, .50), .45); }
  else if (s == 3) { P = Pal(vec3(.085, .13, .32), vec3(.22, .32, .56), vec3(.56, .67, .83), vec3(.82, .88, .96), vec3(.36, .47, .70), vec3(.97, .985, 1.), vec3(.76, .84, .94), vec3(.46, .57, .77), 2.4); }
  else if (s == 5) { P = Pal(vec3(.80, .58, .20), vec3(.91, .71, .30), vec3(.97, .83, .48), vec3(.20, .46, .50), vec3(.13, .30, .52), vec3(.99, .97, .90), vec3(.98, .84, .48), vec3(.88, .68, .28), .9); }
  else { P = Pal(vec3(1.), vec3(1.), vec3(1.), vec3(.98), vec3(.95), vec3(1.), vec3(1.), vec3(1.), 1.2); ink = 1.; }
  S = paint(p, P, ink);
  float Y = (p.y - .55) / .45;
  if (s == 5) {                                                     // gold leaf, laid in squares
    vec2 q = p * 11.5 + (nz.rg - .5) * .08, c = floor(q), f = fract(q); float r = h1(c + 3.), e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)), seam = (1. - smoothstep(.0, .045, e)) * step(.18, h1(c + floor(f * 2.) + 9.));
    S.rgb *= .965 + r * .085 + (pp.b - .5) * .10; S.rgb = mix(S.rgb, S.rgb * vec3(.86, .72, .55), seam * .34); S.rgb += smoothstep(.62, .80, pp.r) * .05;
    float gl = exp(-pow((p.x * .8 + p.y * .6 - .15 - mod(uTime * .055, 2.6)) * 5., 2.)); S.rgb += vec3(.16, .13, .06) * gl * (.35 + r);   // now and then the light walks over it, and no two leaves answer alike
    // clouds of gold, as on old screens: a row of round lobes above, nearly straight below
    for (int i = 0; i < 5; i++) { vec4 b = i == 0 ? vec4(.02, .52, .905, .040) : i == 1 ? vec4(1.20, 1.84, .925, .045) : i == 2 ? vec4(-.10, .26, .770, .034) : i == 3 ? vec4(1.36, 1.86, .800, .034) : vec4(.60, 1.14, .968, .030); float fi = float(i), x = p.x + uTime * .0009 * (1. + .4 * fi), w = b.y - b.x, t = clamp((x - b.x) / w, 0., 1.), l = abs(sin((x - b.x) / w * 3.14159 * floor(w * 9. + 2.))), up = b.w * (.30 + .70 * sqrt(l)) * sqrt(max(0., sin(3.14159 * t))) * 1.25, dn = b.w * .34 * sqrt(max(0., sin(3.14159 * t))) * (.6 + .4 * l), y = p.y - b.z, d = y > 0. ? y - up : -y - dn; if (x < b.x || x > b.y) d = 1.;
      float in_ = smoothstep(.0014, -.0014, d); S.rgb = mix(S.rgb, mix(vec3(.88, .66, .26), vec3(1., .935, .70), smoothstep(-.012, b.w, y)), in_); S.a = mix(S.a, .02, in_); S.a += smoothstep(.0040, .0008, abs(d)) * .26; }
  }
  if (s == 0) disc(S, p, vec2(.545, .815), .060, vec3(1., .985, .95), vec3(1., .93, .84), .55, vec3(1., .97, .92));
  if (s == 2) disc(S, p, vec2(.500, .775), .098, vec3(1., .60, .24), vec3(.94, .36, .12), .55, vec3(1., .82, .46));
  if (s == 3) {
    for (int i = 0; i < 2; i++) { float k = i == 0 ? 44. : 23.; vec2 q = p * k, c = floor(q), f = fract(q) - .5; float r = h1(c + float(i) * 17.), r2 = h1(c + 31.), r3 = h1(c + 57.); vec2 o = (vec2(r2, r3) - .5) * .7, d = abs(f - o); float sz = (.045 + .04 * r2); S.rgb += step(.90, r) * smoothstep(.30, .62, Y) * smoothstep(sz * 1.5, sz * .5, max(d.x, d.y) + min(d.x, d.y) * .5) * vec3(.85, .88, .80) * (.65 + .35 * sin(uTime * (1. + r2 * 2.) + r * 60.)); }
    disc(S, p, vec2(.520, .845), .052, vec3(1., .985, .92), vec3(.98, .96, .88), .42, vec3(.62, .72, .90));
  }
  if (s == 4) { vec2 q = p - vec2(.530, .815); S.a += smoothstep(.0035, .0008, abs(length(q) - .066 + (nz.g - .5) * .004)) * .5 * step(.30, nz.b); S.a = mix(S.a, .0, smoothstep(.066, .060, length(q))); }
  if (s == 1) {                                                     // towers of cloud
    float d = 9., lit = 0.; vec2 q = p + (ng.rg - .5) * vec2(.030, .022); vec4 cl;
    for (int i = 0; i < 17; i++) { float f = float(i), a = h1(vec2(f, 3.)), b = h1(vec2(f, 7.)), side = f < 11. ? 0. : 1.; vec2 c = side < .5 ? vec2(1.44 + (a - .5) * .40 * (1.15 - b * .75), .64 + b * .25) : vec2(.40 + (a - .5) * .26 * (1.1 - b * .6), .63 + b * .13); float r = (side < .5 ? .070 : .048) * (.70 + .5 * h1(vec2(f, 11.))) * (1.1 - b * .35), e = length((q - c) * vec2(1., 1.12)) - r; if (e < d) { d = e; lit = dot((q - c) / r, vec2(-.55, .83)); } }
    float in_ = smoothstep(.0018, -.0010, d); S.rgb = mix(S.rgb, mix(vec3(.70, .84, .93), vec3(1., 1., .985), smoothstep(-.55, .25, lit + (nz.g - .5) * .5)), in_); S.a = mix(S.a, .03, in_); S.a += smoothstep(.0045, .0005, abs(d)) * .45 * (.4 + ng.r);
  }
  range(S, p, P, ink);
  float b = s == 5 ? 1. : bands(p); vec3 bc = s == 0 ? vec3(1., .90, .90) : s == 1 ? vec3(1.) : s == 2 ? vec3(1., .88, .62) : s == 3 ? vec3(.40, .50, .72) : s == 5 ? vec3(1., .92, .66) : vec3(1.);
  float in_ = smoothstep(.0012, -.0012, b); S.rgb = mix(S.rgb, bc, in_ * (s == 1 ? .9 : .85)); S.a = mix(S.a, .015, in_); S.a += smoothstep(.0032, .0008, abs(b)) * (.22 + .28 * ink);
  return S;
}
void main() {
  vec2 p = vec2(vQ.x / vQ.z * .5 + .5, vQ.y / vQ.z * .5 + .5); p.x *= 1.7778;
  nz = texture(uNoise, p * vec2(.45, .9) + .13); ng = texture(uNoise, p * vec2(1.7, 1.9) + vec2(uTime * .002, .4)); pp = texture(uPaperT, p * 1.7);
  vec3 V = uEye + (vW - uEye) * ((-15. - uEye.z) / (vW.z - uEye.z)); V.y = V.y * 1.1 + 2.;   // the front reaches the sky right behind the mesa
  int s = seaAt(V + vec3((nz.r - .5) * 5., (nz.g - .5) * 4., 0.), 17); vec4 S = skyAt(s, p);
  oA = vec4(S.rgb, S.a); oB = vec4(24. / vDep, 0., seaFlood(s == 5 ? 0 : s), 0.);
}`;

export function buildSky(ctx: SceneCtx, sea: Seasons, main: Shot): Mesh {
  // The lens of the main picture (16:9): the sheet is painted as this camera sees it.
  const D = Math.PI / 180, yaw = (main.yaw ?? 25) * D, pitch = (main.pitch ?? 24) * D, t = Math.tan(((main.fov ?? 20) * D) / 2), [fw, fh] = main.frame ?? [16, 9], dist = Math.max(fh / 2 / t, fw / 2 / (t * (16 / 9)));
  const fwd = new Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), up = new Vector3().crossVectors(right, fwd), eye = new Vector3(...main.look).addScaledVector(fwd, -dist);
  const g = ctx.geo(90), R = 150;
  g.sheet(24, 1, (a, b) => { const q = (a - 0.5) * 2.5; return [Math.sin(q) * R, -90 + b * 170, 30 - Math.cos(q) * R]; }, { kind: 'sky', id: 0 });
  const uniforms: Record<string, IUniform> = { ...U, ...sea.uniforms, uOrb: { value: new Float32Array(4) }, uLe: { value: eye }, uLf: { value: fwd }, uLr: { value: right }, uLu: { value: up }, uLt: { value: new Vector2(t * (16 / 9), t) } };
  const m = ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms, blending: NoBlending, side: 2 }));
  return ctx.add(g, { shadow: false, material: m });
}
