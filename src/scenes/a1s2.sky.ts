/**
 * The sky of the shrine: a painted backdrop that a written word can change. Not a photograph of a sky: a folding screen. By day gold leaf,
 * by night indigo with silver; both at once when 日 and 月 stand side by side.
 *
 * It is one big curved sheet far behind the wall. Everything on it is placed in the picture of the `main` camera: p = (x in picture heights
 * from the left, y from the bottom), so x 0..1.78 and the wall ends at about y .53. Other cameras simply see the same sheet from elsewhere.
 *
 *   sky.jump('day')                    how it looks right now
 *   await sky.turn('night', 2.2)       the old sky gives way to the new one: a wet front with a band of dusk in it
 *   sky.stroke(i, k) … sky.soak(k)     the first 日 and 月: four brush strokes the size of the sky, then the colour runs together
 *   sky.sun / sky.moon                 where the two are (x, y); they may stand below the wall
 */
import { GLSL3, Mesh, NoBlending, RawShaderMaterial, Vector2, Vector3, Vector4, type IUniform } from 'three';
import type { Shot } from '../core/camera';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import type { V3 } from '../kit/geo';

export type SkyKind = 'none' | 'day' | 'night' | 'both' | 'fire' | 'sea' | 'stars';
const N: Record<SkyKind, number> = { none: 0, day: 1, night: 2, both: 3, fire: 4, sea: 5, stars: 6 };
/** Where sun and moon stand when they have risen, and where they wait: left and right of the roof, close enough to be seen together, and below the ribbon in the upper left corner (its second line, too). */
export const SUN = { x: 0.535, y: 0.75, low: 0.40 } as const, MOON = { x: 1.243, y: 0.75, low: 0.40 } as const;

const VERT = GLOBALS + /* glsl */ `
in vec3 position; out vec3 vW; out vec3 vQ; out float vDep;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec3 uLe; uniform vec3 uLf; uniform vec3 uLr; uniform vec3 uLu; uniform vec2 uLt;   // the main camera: eye, forward, right, up, tangents
void main() {
  vec3 d = position - uLe; float z = dot(d, uLf);
  vQ = vec3(dot(d, uLr) / uLt.x, dot(d, uLu) / uLt.y, z);
  vW = position; vDep = dot(position - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}`;

const at = (p: { readonly x: number; readonly y: number }): string => `vec2(${p.x.toFixed(3)}, ${p.y.toFixed(3)})`;
const FRAG = GLOBALS + PIGMENT + /* glsl */ `
in vec3 vW; in vec3 vQ; in float vDep;
uniform vec4 uKind;      // from, to, how far (0..1), way (0 = from the right, 1 = from the left, 2 = from the middle, 3 = out of the mirror)
uniform vec4 uOrb;       // sun x y, moon x y
uniform vec4 uStroke;    // the four strokes, 0..1 each
uniform vec4 uSoak;      // x = colour has run together, y = which strokes (1 = 日, 2 = 月), z = seam glow, w = seconds since the last change
uniform vec4 uBig;       // how big the sun is (x) and the moon (y), 1 = as usual
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 nz, ng, pp;         // noise read once: soft, soft at another scale, paper fibres
float Y;                 // 0 at the wall, 1 at the top edge

// Far ridges, painted in one pull and wiped out downwards. Returns how much of a ridge is here; e = above its line (0) or not (1).
float ridge(vec2 p, float i, out float e) {
  float s = i * 7.3, side = abs(p.x - .889);
  vec2 ab = texture(uNoise, vec2(p.x * (.34 + .13 * i) + i * .37 + .11, .21 + i * .31)).rg;
  float h = .535 + .028 * (2. - i) + side * (.050 - .012 * i) + (ab.x - .5) * (.20 - .04 * i) + (ab.y - .5) * .035;
  float d = h - p.y; e = smoothstep(0., .0022, d);
  return e * exp(-max(d, 0.) * (19. + 6. * i));
}
float disc(vec2 q, float r, float w) { return 1. - smoothstep(r - .0010, r + .0012, length(q) + w * r); }
float bar(vec2 p, float x0, float x1, float y, float h) { vec2 q = vec2(p.x - clamp(p.x, x0, x1), p.y - y); return length(q) - h; }
// Three groups of cloud bands. Below 0 = inside.
float bands(vec2 p) {
  p.x += uTime * .0012; p.y += (nz.r - .5) * .010;
  float a = min(bar(p, .02, .30, .655, .0125), bar(p, .13, .49, .629, .0125)); a = min(a, bar(p, .24, .37, .681, .0095));
  float b = min(bar(p, 1.32, 1.68, .640, .0125), bar(p, 1.45, 1.90, .666, .0125)); b = min(b, bar(p, 1.22, 1.45, .614, .0095));
  float c = min(bar(p, .60, .74, .742, .0075), bar(p, 1.01, 1.19, .772, .0075));
  return min(min(a, b), c);
}

vec4 dayAt(vec2 p) {
  float n = nz.r - .5, m = nz.g - .5;
  vec3 C = mix(vec3(1., .955, .84), vec3(1., .80, .40), smoothstep(-.02, .50, Y + n * .30));
  C = mix(C, vec3(.965, .62, .27), smoothstep(.58, 1.18, Y + n * .36));
  // gold leaf, laid in squares that overlap a little and are worn off towards the horizon
  vec2 q = p * 14.5 + vec2(m, n) * .16, c = floor(q), f = fract(q); float r = h1(c + 3.), e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y));
  float leaf = smoothstep(.02, .30, Y + m * .7), seam = (1. - smoothstep(.0, .030, e)) * (.25 + .75 * h1(c + floor(f * 2.) + 9.)) * smoothstep(.30, .62, nz.r * .6 + ng.r * .4 + .12);
  C *= 1. + leaf * ((r - .5) * .040 + (pp.b - .5) * .10); C = mix(C, C * vec3(.84, .68, .46), seam * leaf * .34); C += leaf * smoothstep(.62, .80, pp.r) * .05;
  float tone = smoothstep(.62, 1.2, Y + n * .3) * .10;
  float e0, e1, r0 = ridge(p, 0., e0), r1 = ridge(p, 1., e1);
  C = mix(mix(C, vec3(1., .93, .78), e0 * .75), vec3(.52, .60, .80), r0 * .62); C = mix(mix(C, vec3(1., .94, .82), e1 * .8), vec3(.36, .50, .70), r1 * .72);
  tone = mix(tone, 0., e0 * .8) + (r0 * .07 + r1 * .11) * (.6 + .8 * nz.g);
  float b = bands(p); C = mix(C, vec3(1., .985, .95), smoothstep(.0012, -.0012, b)); tone *= smoothstep(-.001, .001, b); C = mix(C, vec3(.80, .52, .20), smoothstep(.0030, .0008, abs(b)) * .75);
  // the sun: vermilion, wiped lighter towards its foot, a hair of bare paper around it
  vec2 s = p - uOrb.xy; float R = .083 * uBig.x, d = length(s) / R, w = m * .035;
  C = mix(C, vec3(1., .97, .86), smoothstep(1.075, 1.045, d + w) * .9); C += vec3(.10, .06, .0) * exp(-max(d - 1., 0.) * 1.5);
  float o = smoothstep(1.006, .990, d + w); C = mix(C, mix(vec3(.985, .56, .20), vec3(.84, .17, .09), smoothstep(-.95, .55, s.y / R + n * .8)), o); tone = mix(tone, .03, o);
  return vec4(C, tone);
}
vec4 nightAt(vec2 p, float milky) {
  float n = nz.r - .5, m = nz.g - .5;
  vec3 C = mix(vec3(.42, .55, .76), vec3(.135, .21, .45), smoothstep(-.10, .45, Y + n * .32)); C = mix(C, vec3(.045, .075, .21), smoothstep(.35, 1.05, Y + n * .32));
  C *= 1. + (pp.b - .5) * .30;
  // stars: cut gold and silver dust, denser along a slanting river
  float riv = 0.;
  { vec2 q = p - vec2(.889, .80); q = vec2(dot(q, vec2(.90, .43)), dot(q, vec2(-.43, .90))); float bend = q.y - .045 * sin(q.x * 5.) + (ng.r - .5) * .10, dust = texture(uNoise, q * vec2(2.1, 3.4) + .27).r, dark_ = smoothstep(.40, .60, texture(uNoise, q * vec2(1.2, 4.2) + .61).g);
    riv = exp(-bend * bend * 170.) * (.55 + .9 * ng.g); C += milky * riv * vec3(.40, .46, .58) * (.45 + 1.1 * dust) * (1. - .55 * dark_ * exp(-bend * bend * 900.)); }
  for (int i = 0; i < 2; i++) {
    float k = i == 0 ? 46. : 21.; vec2 q = p * k, c = floor(q), f = fract(q) - .5; float r = h1(c + float(i) * 17.), r2 = h1(c + 31.), r3 = h1(c + 57.);
    float lit = step(i == 0 ? .86 - milky * riv * .62 : .90 - milky * riv * .12, r) * smoothstep(.12, .42, Y + r2 * .2); vec2 o = (vec2(r2, r3) - .5) * .7, d = abs(f - o); float sz = (i == 0 ? .055 : .040) * (.6 + r2);
    float st = smoothstep(sz * 1.5, sz * .6, max(d.x, d.y) + min(d.x, d.y) * .5) + .5 * smoothstep(sz * 3.4, 0., d.x + d.y) * step(.55, r3);
    C += lit * st * mix(vec3(1., .90, .62), vec3(.86, .93, 1.), r3) * (.70 + .30 * sin(uTime * (1. + r2 * 2.4) + r * 60.));
  }
  // now and then one of them falls
  { float q = uTime / 16. + .43, id = floor(q), t = fract(q) * 16.; if (t < 1.4) {
    vec2 a = vec2(mix(.60, 1.25, h1(vec2(id, 3.))), mix(.90, .985, h1(vec2(id, 8.)))), v = normalize(vec2(h1(vec2(id, 5.)) < .55 ? -1. : .9, -.44)), d = p - a; float s = t * .50, L = .17 * smoothstep(0., .4, t), u = dot(d, v), w = abs(dot(d, vec2(-v.y, v.x))), g = clamp((u - s + L) / max(L, .001), 0., 1.) * step(u, s);
    C += vec3(1., .95, .80) * smoothstep(0., .12, t) * smoothstep(1.4, .75, t) * (g * g * smoothstep(.0024, .0004, w) + smoothstep(.007, .0005, length(d - v * s))); } }
  float tone = 0.;
  float e0, e1, r0 = ridge(p, 0., e0), r1 = ridge(p, 1., e1);
  C = mix(mix(C, vec3(.50, .63, .84), e0 * .55), vec3(.15, .24, .46), r0 * .85); C = mix(mix(C, vec3(.55, .68, .88), e1 * .55), vec3(.085, .14, .31), r1 * .92);
  // the moon: a thick crescent, the rest of it just visible
  vec2 s = p - uOrb.zw; float R = .072 * uBig.y, d = length(s) / R, w = m * .03, h = exp(-max(d - 1., 0.) * 1.05);
  C += vec3(.34, .42, .56) * h * (.55 + .5 * nz.g) + vec3(.20, .24, .30) * exp(-abs(d - 2.1) * 9.) * .35;
  float o = smoothstep(1.006, .990, d + w), cut = smoothstep(.985, 1.010, length(s - vec2(-.030, .016) * uBig.y) / (R * .86) + w);
  C = mix(C, vec3(.34, .43, .62) * (.92 + .3 * m), o); C = mix(C, vec3(1., .985, .94) * (.95 + .14 * n), o * cut);
  float b = bands(p); C = mix(C, mix(vec3(.62, .72, .90), vec3(.36, .47, .70), smoothstep(-.012, .0, b)), smoothstep(.0012, -.0012, b) * .88); C = mix(C, vec3(.80, .88, 1.), smoothstep(.0028, .0006, abs(b)) * .55);
  return vec4(C, tone);
}
vec4 fireAt(vec2 p) {
  float t = uTime * .55; vec2 q = vec2(p.x * 1.15, p.y * .72 - t * .22); vec4 a = texture(uNoise, q * .62), b = texture(uNoise, q * vec2(1.5, .9) + a.rg * .16 + vec2(.0, -t * .10));
  float f = 1.12 - Y * 1.05 + (a.r - .5) * 1.25 + (b.r - .5) * .95 + sin(p.x * 9. + a.g * 7. + t * 2.) * .10;
  vec3 C = mix(vec3(.30, .05, .07), vec3(.62, .10, .07), smoothstep(-.5, .35, f)); 
  C = mix(C, vec3(.87, .22, .09), smoothstep(.36, .385, f)); C = mix(C, vec3(.97, .48, .13), smoothstep(.62, .645, f)); C = mix(C, vec3(1., .74, .27), smoothstep(.86, .885, f)); C = mix(C, vec3(1., .93, .66), smoothstep(1.12, 1.15, f));
  float l = smoothstep(.030, .0, abs(f - .372)) + smoothstep(.022, .0, abs(f - .632)) * .8 + smoothstep(.018, .0, abs(f - .872)) * .6; C = mix(C, vec3(.28, .03, .04), l * .8);
  float e0, r0 = ridge(p, 1., e0); C = mix(C, vec3(.22, .05, .09), r0);
  return vec4(C, .06 * (1. - smoothstep(.0, .5, f)));
}
vec4 seaAt(vec2 p) {
  float t = uTime; vec2 q = p * vec2(1.5, 2.1); vec4 a = texture(uNoise, q * .5 + vec2(t * .010, t * .006)), b = texture(uNoise, q * .47 + vec2(-t * .009, .3 + t * .007) + a.rg * .05);
  vec3 C = mix(vec3(.07, .26, .44), vec3(.12, .46, .60), smoothstep(-.1, .55, Y + (nz.r - .5) * .3)); C = mix(C, vec3(.50, .80, .78), smoothstep(.50, 1.05, Y + (nz.r - .5) * .35));
  float net = smoothstep(.30, .06, min(a.b, b.b) + .10 * (a.b + b.b)); C = mix(C, vec3(.93, 1., .93), net * smoothstep(.30, 1.0, Y) * .75);
  float ray = smoothstep(.50, .80, texture(uNoise, vec2((p.x + p.y * .55) * .8, .37 + t * .008)).r) * smoothstep(-.1, .9, Y); C = mix(C, vec3(.80, .95, .88), ray * .33);
  // long swells, drawn with a brush
  float v = (p.y + .012 * sin(p.x * 14. + t * .7) + (a.r - .5) * .05) * 26., l = abs(fract(v) - .5) * 2.; C = mix(C, vec3(.86, .97, .92), smoothstep(.10, .02, l) * smoothstep(.45, .62, texture(uNoise, vec2(p.x * .7 + floor(v) * .37, floor(v) * .13 + t * .01)).g) * .55);
  float e0, r0 = ridge(p, 1., e0); C = mix(C, vec3(.05, .17, .32), r0 * .9);
  return vec4(C, .05 * (1. - Y));
}
vec4 skyAt(float k, vec2 p) {
  int i = int(k + .5);
  if (i == 1) return dayAt(p);
  if (i == 2 || i == 6) return nightAt(p, i == 6 ? 1. : 0.);
  if (i == 3) { float x = p.x - .889 + (ng.r - .5) * .020 * (.3 + Y); return x < 0. ? dayAt(p) : nightAt(p, 0.); }
  if (i == 4) return fireAt(p);
  if (i == 5) return seaAt(p);
  // nothing: an ink drawing of an empty sky. One wide wet wash from the top, and in it two round holes that nobody has painted: this is where two are missing
  float e0, e1, r0 = ridge(p, 0., e0), r1 = ridge(p, 1., e1), n = nz.r - .5, m = nz.g - .5, b = bands(p);
  float pulls = texture(uNoise, vec2(p.x * .42 + .2, p.y * 3.6 + p.x * .22)).r - .5, dry = texture(uPaperT, vec2(p.x * .5, p.y * 2.6)).a;                 // the brush went across, from left to right, and ran dry towards the mountains
  float t = smoothstep(.02, .95, Y + n * .30 + pulls * .30) * (.24 + .16 * ng.g) * (.70 + .60 * dry), d = min(length(p - ${at(SUN)}), length(p - ${at(MOON)})) / .086 + m * .05;
  t += (.05 + .12 * smoothstep(.1, .7, Y)) * smoothstep(1.30, 1.01, d) * (.6 + .8 * nz.g); t *= smoothstep(.985, 1.010, d);                                    // where the wash meets the bare paper it has collected
  t = mix(t, 0., max(e0, e1) * .8) + (r0 * .20 + r1 * .30) * (.55 + .9 * nz.g); t *= smoothstep(-.001, .001, b); t += smoothstep(.0026, .0008, abs(b)) * .42;
  return vec4(vec3(1., .985, .95), t);
}
// distance to a brush stroke that has got as far as k; negative inside
float pull(vec2 p, vec2 a, vec2 b, vec2 c, float k, float w) {
  float la = length(b - a), lb = length(c - b), L = la + lb, s = k * L; vec2 d1 = (b - a) / la; float t = clamp(dot(p - a, d1), 0., min(s, la)); float d = length(p - a - d1 * t), at = t;
  if (s > la && lb > .001) { vec2 d2 = (c - b) / lb; float u = clamp(dot(p - b, d2), 0., s - la), e = length(p - b - d2 * u); if (e < d) { d = e; at = la + u; } }
  float dry = texture(uPaperT, vec2(at * .9, d * 3.1 + a.x)).a; return d - w * (1. - .30 * at / L) - (dry - .5) * w * .7 * smoothstep(.0, 1., at / L + .25) + (k <= 0. ? 9. : 0.);
}
void main() {
  vec2 p = vec2(vQ.x / vQ.z * .5 + .5, vQ.y / vQ.z * .5 + .5); p.x *= 1.7778;
  Y = (p.y - .53) / .47;
  nz = texture(uNoise, p * vec2(.45, .9) + .13); ng = texture(uNoise, p * vec2(1.1, 1.3) + vec2(uTime * .002, .4)); pp = texture(uPaperT, p * vec2(1.7, 1.7));
  float k = uKind.z, way = uKind.w, wob = (nz.r - .5) * .55 + (ng.g - .5) * .16, x; vec2 e = vec2(clamp(p.x, 0., 1.78), clamp(p.y, .4, 1.1)); float ey = (e.y - .53) / .47;     // beyond the edge of the main picture the front moves as at its edge
  if (way < .5) x = (1.78 - e.x) * .62 + (1. - ey) * .12; else if (way < 1.5) x = e.x * .62 + (1. - ey) * .12; else if (way < 2.5) x = abs(p.x - .889) * 1.25; else x = length((p - vec2(.889, .72)) * vec2(1., 1.15)) * 1.05;
  float soft = way < 1.5 ? .46 : .10, f = k * (1.12 + soft + .3) - soft * .5 - .15 - x + wob * (way < 1.5 ? .5 : .35), m = k >= 1. ? 1. : smoothstep(-soft * .5, soft * .5, f);
  vec4 A = m < .999 ? skyAt(uKind.x, p) : vec4(0.), B = m > .001 ? skyAt(uKind.y, p) : A; if (m >= .999) A = B;
  // Dusk lives in the seam between the two: gold runs through vermilion and plum into indigo.
  vec4 S = mix(A, B, m); float dusk = 4. * m * (1. - m);
  if (way < 1.5) { vec3 du = mix(vec3(.96, .47, .22), vec3(.45, .22, .47), smoothstep(.25, .8, uKind.y > 1.5 ? m : 1. - m)); S.rgb = mix(S.rgb, du, dusk * .72); } else S.a += dusk * .10;
  float flood = 900.;
  if (uKind.x < .5 || uKind.y < .5) flood = mix(uKind.x < .5 ? -900. : 900., uKind.y < .5 ? -900. : 900., m);
  if (uSoak.x < 1.) {                                              // the first time: painted with four strokes the size of the sky
    float d;
    if (uSoak.y < 1.5) { d = pull(p, vec2(.13, 1.02), vec2(.10, .52), vec2(.10, .519), uStroke.x, .135); d = min(d, pull(p, vec2(.10, .985), vec2(1.66, .985), vec2(1.70, .52), uStroke.y, .115)); d = min(d, pull(p, vec2(.16, .765), vec2(1.62, .775), vec2(1.62, .776), uStroke.z, .085)); d = min(d, pull(p, vec2(.05, .575), vec2(1.74, .565), vec2(1.74, .566), uStroke.w, .10)); }
    else { d = pull(p, vec2(.20, 1.02), vec2(.16, .70), vec2(.02, .50), uStroke.x, .135); d = min(d, pull(p, vec2(.16, .985), vec2(1.62, .985), vec2(1.66, .52), uStroke.y, .115)); d = min(d, pull(p, vec2(.20, .82), vec2(1.60, .83), vec2(1.60, .831), uStroke.z, .075)); d = min(d, pull(p, vec2(.18, .665), vec2(1.62, .675), vec2(1.62, .676), uStroke.w, .085)); }
    float in_ = -d * 900. + uSoak.x * 520. * (.55 + .9 * nz.g); float wet = clamp(in_, -900., 900.);
    if (uSoak.y < 1.5 || uKind.x < .5) flood = min(flood, wet); else { vec4 O = skyAt(uKind.x, p); S = mix(O, S, smoothstep(-6., 10., wet)); S.a += .12 * smoothstep(26., 0., abs(wet - 8.)); flood = 900.; }
  }
  S.rgb += uSoak.z * vec3(1., .93, .74) * exp(-abs(p.x - .889 + (ng.r - .5) * .02) * 60.) * .8;
  oA = vec4(S.rgb, S.a); oB = vec4(24. / vDep, 0., flood, 0.);
}`;

export class Sky {
  readonly mesh: Mesh;
  /** Middle of the discs, in the picture. */
  readonly sun = new Vector2(SUN.x, SUN.low);
  readonly moon = new Vector2(MOON.x, MOON.low);
  /** What it shows, or is turning into. */
  now: SkyKind = 'none';
  private readonly k = new Vector4(0, 0, 1, 0);
  private readonly orb = new Vector4();
  private readonly strokes = new Vector4();
  private readonly soak_ = new Vector4(1, 1, 0, 0);
  private readonly big = new Vector4(1, 1, 0, 0);
  private readonly lens: { eye: Vector3; fwd: Vector3; right: Vector3; up: Vector3; t: number };
  private turning = 0;

  constructor(private readonly ctx: SceneCtx, main: Shot) {
    // The lens of the main picture (16:9): the sheet is painted as this camera sees it.
    const D = Math.PI / 180, yaw = (main.yaw ?? 25) * D, pitch = (main.pitch ?? 24) * D, t = Math.tan(((main.fov ?? 20) * D) / 2), [fw, fh] = main.frame ?? [16, 9], dist = Math.max(fh / 2 / t, fw / 2 / (t * (16 / 9)));
    const fwd = new Vector3(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), up = new Vector3().crossVectors(right, fwd), eye = new Vector3(...main.look).addScaledVector(fwd, -dist);
    this.lens = { eye, fwd, right, up, t };
    const g = ctx.geo(90), R = 150;
    g.sheet(24, 1, (a, b) => { const q = (a - 0.5) * 2.5; return [Math.sin(q) * R, -75 + b * 340, 24 - Math.cos(q) * R]; }, { kind: 'sky', id: 0 });
    const uniforms: Record<string, IUniform> = { ...U, uKind: { value: this.k }, uOrb: { value: this.orb }, uStroke: { value: this.strokes }, uSoak: { value: this.soak_ }, uBig: { value: this.big },
      uLe: { value: eye }, uLf: { value: fwd }, uLr: { value: right }, uLu: { value: up }, uLt: { value: new Vector2(t * (16 / 9), t) } };
    const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms, blending: NoBlending, side: 2 });
    this.mesh = ctx.add(g, { shadow: false, material: m }); this.mesh.renderOrder = 99;
    this.sync();
  }
  private sync(): void { this.orb.set(this.sun.x, this.sun.y, this.moon.x, this.moon.y); }
  /** Be this sky now. */
  jump(kind: SkyKind): void {
    this.turning++; this.now = kind; this.k.set(N[kind], N[kind], 1, 0); this.soak_.set(1, 1, 0, 0); this.strokes.set(1, 1, 1, 1); this.big.x = this.big.y = 1;
    this.sun.y = kind === 'day' || kind === 'both' ? SUN.y : SUN.low; this.moon.y = kind === 'night' || kind === 'both' || kind === 'stars' ? MOON.y : MOON.low; this.sync();
  }
  /** Turn into another sky. The front comes from the side of the new light, for `both` from the middle, for the short visits out of the mirror. */
  async turn(kind: SkyKind, seconds = 2.2): Promise<void> {
    if (kind === this.now) return;
    const mine = ++this.turning, from = this.now, s0 = this.sun.y, m0 = this.moon.y, up = kind === 'day' || kind === 'both', mo = kind === 'night' || kind === 'both' || kind === 'stars';
    const quick = kind === 'fire' || kind === 'sea' || from === 'fire' || from === 'sea' || kind === 'stars' || from === 'stars';
    this.now = kind; this.k.set(N[from], N[kind], 0, kind === 'both' ? 2 : quick ? 3 : kind === 'day' ? 1 : 0);
    await this.ctx.tween(seconds, (t) => {
      if (this.turning !== mine) return;
      this.k.z = ease.soft(t);
      const rise = ease.out(Math.min(1, Math.max(0, (t - 0.12) / 0.88))), set = ease.in(Math.min(1, t / 0.6));
      this.sun.y = up ? s0 + (SUN.y - s0) * rise : s0 + (SUN.low - s0) * set; this.moon.y = mo ? m0 + (MOON.y - m0) * rise : m0 + (MOON.low - m0) * set;
      this.sync();
    }, ease.linear);
    if (this.turning === mine) this.jump(kind);
  }
  /** Get ready to be painted: 日 or 月. */
  paint(kind: 'day' | 'night'): void { this.turning++; const from = this.now; this.now = kind; this.k.set(N[from], N[kind], 1, 0); this.strokes.set(0, 0, 0, 0); this.soak_.set(0, kind === 'day' ? 1 : 2, 0, 0); if (kind === 'day') this.sun.y = SUN.low; else this.moon.y = MOON.low; this.sync(); }
  stroke(i: number, k: number): void { this.strokes.setComponent(i, k); }
  /** The four strokes run together (0..1). */
  soak(k: number): void { this.soak_.x = k; }
  /** Get ready to be painted by a leaf that has just been put there: the light is not far away behind the wall, it comes out of the leaf itself. size 0..1 and a little more. */
  light(kind: 'day' | 'night', size: number): void { const s = Math.max(0.001, size); if (kind === 'day') { this.big.x = s; this.sun.y = SUN.y; } else { this.big.y = s; this.moon.y = MOON.y; } this.sync(); }
  /** The point in the plane z that stands at p in the main picture (p as in SUN and MOON). */
  point(p: { readonly x: number; readonly y: number }, z: number): V3 {
    const { eye, fwd, right, up, t } = this.lens, a = (p.x * 2 - 16 / 9) * t, b = (p.y * 2 - 1) * t, dx = fwd.x + right.x * a + up.x * b, dy = fwd.y + right.y * a + up.y * b, dz = fwd.z + right.z * a + up.z * b, k = (z - eye.z) / dz;
    return [eye.x + dx * k, eye.y + dy * k, z];
  }
  /** Move the discs: 0 = behind the wall, 1 = high. */
  rise(sun: number, moon: number): void { this.sun.y = SUN.low + (SUN.y - SUN.low) * sun; this.moon.y = MOON.low + (MOON.y - MOON.low) * moon; this.sync(); }
  /** For somebody who stands at `eye`: put the sun right behind the point `at`, `size` times as big. Without arguments it goes home. */
  sunBehind(eye?: V3, at?: V3, size = 1): void {
    this.big.x = size; this.sun.x = SUN.x; this.sun.y = this.now === 'day' || this.now === 'both' ? SUN.y : SUN.low;
    if (eye && at) {
      const { lens } = this, d = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], z = eye[2] - 24, a = d[0] * d[0] + d[2] * d[2], b = eye[0] * d[0] + z * d[2], c = eye[0] * eye[0] + z * z - 150 * 150, t = (-b + Math.sqrt(b * b - a * c)) / a;
      const p = new Vector3(eye[0] + d[0] * t, eye[1] + d[1] * t, eye[2] + d[2] * t).sub(lens.eye), w = p.dot(lens.fwd) * lens.t;
      this.sun.set((p.dot(lens.right) / (w * (16 / 9)) * 0.5 + 0.5) * (16 / 9), p.dot(lens.up) / w * 0.5 + 0.5);
    }
    this.sync();
  }
  /** Light in the seam of 明. */
  seam(x: number): void { this.soak_.z = x; }
}
