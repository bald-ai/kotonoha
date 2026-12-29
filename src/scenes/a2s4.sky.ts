/**
 * The sky of the two last places of Act II, one big curved sheet far behind everything, painted as the `main` camera of the place sees it
 * (p = picture heights from the bottom left, x runs 0..1.78). A child of the ferry's sky (a2s1.sky.ts), with other weather:
 *
 *   II-4   the rain has just gone: torn clouds with silver edges, and the moon between them
 *   II-F   fireworks: `flash()` lights the sky and the smoke from below, `smoke` is what is left of all that noise. Then it opens
 *
 *   sky.night  0..1  the un-named sky is an ink drawing; the night comes up like damp through paper
 *   sky.moon   0..1  the moon is an empty ring; it fills with pale gold
 *   sky.veil   0..1  clouds (II-4) or smoke (II-F) in front of the moon
 *   sky.lamps  0..1  somebody switches on the night, far up on the mountain
 */
import { GLSL3, NoBlending, RawShaderMaterial, Vector2, Vector3, Vector4, type IUniform, type Mesh } from 'three';
import type { Shot } from '../core/camera';
import { GLOBALS, PIGMENT } from '../core/look';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';

const R = 170;
export const FLASHES = 5;

const VERT = GLOBALS + /* glsl */ `
in vec3 position; out vec3 vQ; out float vDep;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform vec3 uLe; uniform vec3 uLf; uniform vec3 uLr; uniform vec3 uLu; uniform vec2 uLt;
void main() {
  vec3 d = position - uLe; float z = dot(d, uLf);
  vQ = vec3(dot(d, uLr) / uLt.x, dot(d, uLu) / uLt.y, z);
  vDep = dot(position - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}`;

const FRAG = (horizon: number, finale: boolean) => GLOBALS + PIGMENT + /* glsl */ `
in vec3 vQ; in float vDep;
uniform vec4 uMoon;      // x, y, radius, how full
uniform vec4 uAct;       // x = night, y = veil, z = light of the moon, w = lamps on the mountain
uniform vec4 uPeak;      // the mountain she is going to: x, height, half width, how far the hills reach up
uniform vec4 uFlash[${FLASHES}];   // where something has just burst: x, y, strength, size
uniform vec4 uTint[${FLASHES}];
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cap(vec2 p, vec2 a, vec2 b, float r) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t) - r; }
float rabbit(vec2 q) {
  float d = length((q - vec2(.16, -.16)) * vec2(.95, 1.)) - .31; d = min(d, length(q - vec2(-.16, .16)) - .185);
  d = min(d, cap(q, vec2(-.10, .30), vec2(.02, .66), .065)); d = min(d, cap(q, vec2(-.20, .31), vec2(-.26, .68), .06)); d = min(d, cap(q, vec2(.0, -.02), vec2(-.40, .06), .055));
  d = min(d, max(abs(q.x + .47) - .15 - .10 * (q.y + .42), abs(q.y + .42) - .17)); return d;
}
void main() {
  const float H = ${horizon.toFixed(3)};
  vec2 p = vec2((vQ.x / vQ.z * .5 + .5) * 1.7778, vQ.y / vQ.z * .5 + .5);
  float Y = (p.y - H) / (1. - H), veil = uAct.y;
  vec4 nz = texture(uNoise, p * vec2(.40, .95) + .13), ng = texture(uNoise, p * vec2(1.05, 1.5) + vec2(uTime * .0016, .4)), pp = texture(uPaperT, p * vec2(.55, 2.1));
  float n = nz.r - .5, m = nz.g - .5, st = (pp.a - .5) * .16;
  // ---- the night, wiped on with a wide brush
  ${finale ? 'vec3 C = mix(vec3(.225, .330, .540), vec3(.085, .140, .330), smoothstep(-.10, .36, Y + n * .26 + st * .5)); C = mix(C, vec3(.026, .042, .135), smoothstep(.22, .90, Y + n * .26 + st));'
    : 'vec3 C = mix(vec3(.40, .54, .71), vec3(.165, .265, .495), smoothstep(-.10, .46, Y + n * .28 + st * .5)); C = mix(C, vec3(.050, .086, .225), smoothstep(.30, 1.05, Y + n * .28 + st));'}
  C *= 1. + st * .9 + (pp.b - .5) * .16;
  vec2 s = p - uMoon.xy; float d = length(s) / uMoon.z, w = m * .05;
  // stars: cut silver, a few of gold, thin near the moon
  float open = 1. - veil * ${finale ? '.92' : '.35'};
  for (int i = 0; i < 2; i++) {
    float k = i == 0 ? 44. : 19.; vec2 q = p * k + float(i) * 7.3, c = floor(q), f = fract(q) - .5; float r = h1(c + float(i) * 17.), r2 = h1(c + 31.), r3 = h1(c + 57.);
    float lit = step(i == 0 ? .84 : .86, r) * smoothstep(.12, .45, Y + r2 * .25) * smoothstep(1.4, 4.2 - 1.6 * uMoon.w, d); vec2 o = (vec2(r2, r3) - .5) * .7, e = abs(f - o); float sz = (i == 0 ? .052 : .040) * (.6 + r2);
    float t = smoothstep(sz * 1.5, sz * .6, max(e.x, e.y) + min(e.x, e.y) * .5) + .5 * smoothstep(sz * 3.4, 0., e.x + e.y) * step(.55, r3);
    C += lit * t * open * mix(vec3(1., .90, .62), vec3(.86, .93, 1.), step(.25, r3)) * (.62 + .38 * sin(uTime * (1. + r2 * 2.4) + r * 60.)) * (1. - .45 * uMoon.w);
  }
  float tone = smoothstep(.55, 1.25, Y + n * .5) * .12;
${finale ? /* glsl */ `  // ---- the river goes on: while the lamps come on, the River of Heaven rises out of the mountain, over the whole sky
  { float riv = smoothstep(.10, .95, uAct.w) * open; if (riv > .004) {
    vec2 ax = vec2(-.788, .616), q = p - vec2(uPeak.x + .02, H + uPeak.y * .62); float al = dot(q, ax), k1 = texture(uNoise, vec2(al * .62 + .31, .47)).r - .5, ac = dot(q, vec2(.616, .788)) - .035 + k1 * .20 - al * al * .10, wd = .060 + .055 * smoothstep(.0, .9, al);
    float body = exp(-ac * ac / (wd * wd)) * smoothstep(-.10, .20, al), c1 = texture(uNoise, vec2(al * 1.15 + .2, ac * 2.6 + .6)).g, c2 = texture(uNoise, vec2(al * 3.4 + .1, ac * 5.2)).r, rift = smoothstep(.040, .004, abs(ac + .010 + (c1 - .5) * .10)) * smoothstep(.35, .62, c2);
    C += riv * body * (.30 + 1.15 * smoothstep(.34, .72, c1 * .7 + c2 * .3)) * (1. - .62 * rift) * mix(vec3(.20, .26, .44), vec3(.48, .40, .38), smoothstep(.42, .72, c2)) * (1. + st * 2.);
    vec2 g = p * 104. + 3.7, gc = floor(g), gf = fract(g) - .5; float r1 = h1(gc + 5.), r2 = h1(gc + 41.); vec2 go = (vec2(r2, h1(gc + 73.)) - .5) * .7;
    C += riv * step(.62, r1) * smoothstep(.02, .55, body) * smoothstep(.20 + .10 * r2, .04, length(gf - go)) * mix(vec3(1., .88, .66), vec3(.82, .90, 1.), step(.3, r2)) * (.45 + .55 * r2) * (.75 + .25 * sin(uTime * (1. + 2. * r2) + r1 * 50.));
  } }
` : ''}  // ---- the mountain she is going to, behind the hills
  { float a = abs(p.x - uPeak.x) / uPeak.z, rough = (texture(uNoise, vec2(p.x * 1.7, .31)).r - .5) * .050 + (texture(uNoise, vec2(p.x * 5.1, .77)).r - .5) * .018, e = H + uPeak.y * (1. - pow(a, .80)) + rough * (.35 + a) - p.y;
    float in_ = smoothstep(0., .0022, e) * step(a, 1.6), hh = (p.y - H) / uPeak.y + (texture(uNoise, vec2(p.x * 3.4, p.y * .9)).g - .5) * .55 + (texture(uNoise, vec2(p.x * 11., p.y * 2.3)).r - .5) * .16, cap_ = smoothstep(.60, .68, hh), fade = exp(-max(e, 0.) * 6.5);
    vec3 rock = ${finale ? 'mix(C * .58, vec3(.10, .17, .33), smoothstep(.0, .9, 1. - hh) * .55)' : 'mix(C * .80, vec3(.12, .20, .40), .72 * fade)'}; rock = mix(rock, vec3(.62, .72, .86) * ${finale ? '.72' : '1.'}, cap_ * .80 * smoothstep(-.25, .25, .5 + (p.x - uPeak.x) * sign(uMoon.x - uPeak.x) / uPeak.z * 2.2 + (nz.g - .5) * 2.)); C = mix(C, rock, in_ * ${finale ? '.90' : '.86'}); tone = mix(tone, .16 * fade * (1. - cap_), in_);
    // lamps along the rope of a cable car nobody has met yet: they come on one after another, from the foot to the top
    for (int i = 0; i < ${finale ? 13 : 9}; i++) { float f = float(i) / ${finale ? '12.' : '8.'}; vec2 l = vec2(uPeak.x - uPeak.z * .46 * (1. - f) + .012 * sin(f * 9.), H + uPeak.y * ${finale ? '(.12 + .82 * f)' : '(.12 + .60 * f)'}); float on = smoothstep(f * .8, f * .8 + .12, uAct.w), q = length(p - l); C += on * (vec3(1., .80, .42) * smoothstep(${finale ? '.0068' : '.0052'}, .0016, q) * 1.5 + vec3(1., .54, .18) * exp(-q * ${finale ? '96.' : '95.'}) * ${finale ? '.62' : '.55'}${finale ? ' + vec3(1., .60, .26) * exp(-q * 24.) * .040 * (.4 + in_)' : ''}); } }
  // ---- far hills, painted in one pull and wiped out downwards
  for (int i = 0; i < 3; i++) {
    float fi = float(i), side = abs(p.x - .97); vec2 ab = texture(uNoise, vec2(p.x * (.30 + .12 * fi) + fi * .37 + ${finale ? '.18' : '.62'}, .21 + fi * .31)).rg;
    float h = H + .010 + .018 * (2. - fi) + smoothstep(.12, .85, side) * (.080 - .020 * fi) * uPeak.w + (ab.x - .5) * (.17 - .035 * fi) * smoothstep(.0, .35, side) * uPeak.w + (ab.y - .5) * .030, e = h - p.y;
    float ink = smoothstep(0., .0020, e), g = ink * exp(-max(e, 0.) * (17. + 7. * fi));
    vec3 pale = mix(vec3(.50, .62, .77), vec3(.42, .54, .70), fi * .5) * ${finale ? '.50' : '1.'}, dark = mix(vec3(.17, .27, .48), vec3(.075, .135, .285), fi * .5) * ${finale ? '.62' : '1.'};
    C = mix(mix(C, pale, ink * .62), dark, g * (.72 + .10 * fi)); tone = mix(tone, 0., ink * .85) + g * (.10 + .07 * fi) * (.55 + .9 * nz.g);
  }
  // ---- the moon
  float full = uMoon.w, lvl = -1.25 + 2.5 * full + .05 * sin(s.x / uMoon.z * 5. + uTime * 1.6) * (1. - full) * step(.001, full) + m * .12, gold = smoothstep(.03, -.03, s.y / uMoon.z - lvl) * step(.001, full);
  float disc = smoothstep(1.012, .985, d + w), ring = smoothstep(.052, .022, abs(d - .99 + w)) * (.60 + .75 * smoothstep(.25, .75, nz.r + .25 * sin(atan(s.y, s.x) * 1.5 + .7)));
  float seen0 = step(.001, full), glow = exp(-max(d - 1., 0.) * .62) * uAct.z, kasa = exp(-abs(d - 3.1 + m * .3) * 5.) * uAct.z;
  C += (vec3(.32, .37, .42) * glow * (.55 + .7 * nz.g) + vec3(.15, .16, .15) * kasa * .45) * (1. - disc * seen0) * ${finale ? '(1. - .8 * veil)' : '1.'};
  C = mix(C, C * 1.10 + vec3(.02, .03, .05), disc * (1. - gold)${finale ? ' * step(.001, full)' : ''});
  float rb = smoothstep(.05, -.03, rabbit(s / uMoon.z) + (ng.r - .5) * .10);
  vec3 G = mix(vec3(1., .945, .74), vec3(1., .985, .90), smoothstep(-.9, .8, s.y / uMoon.z + n)); G = mix(G, vec3(.93, .80, .52), rb * .42 + smoothstep(.62, 1., d) * .16);
  float seen = ${finale ? '(1. - smoothstep(.15, .85, veil)) * step(.001, full)' : '1.'};
  C = mix(C, G, disc * gold * seen); C = mix(C, vec3(.86, .91, .97), ring * (1. - gold) * .92 * seen); tone *= 1. - disc * seen; tone = max(tone, ring * .62 * seen);
${finale ? /* glsl */ `
  // ---- light from below: every burst tints the air around it, and the smoke more than the air
  vec3 fl = vec3(0.), wide = vec3(0.); for (int i = 0; i < ${FLASHES}; i++) { vec4 f = uFlash[i]; if (f.z <= .001) continue; float q = length((p - f.xy) * vec2(1., 1.12)) / f.w; fl += uTint[i].rgb * f.z * exp(-q * q * 1.1); wide += uTint[i].rgb * f.z * exp(-q * .9); }
  fl /= 1. + .62 * max(fl.r, max(fl.g, fl.b)); wide /= 1. + .5 * max(wide.r, max(wide.g, wide.b));
  C += fl * (.10 + .16 * nz.g) + wide * .040;
  // ---- smoke: big soft rolls that climb and drift, ink in water
  if (veil > .001) {
    vec2 q = p * vec2(1.05, 1.35) + vec2(uTime * .0050, -uTime * .0062), k = texture(uNoise, q * .62 + 3.1).rg - .5; float a = texture(uNoise, q * .80 + k * .20).r, b = texture(uNoise, q * 2.2 + k * .34 + .3).g, c = texture(uNoise, q * 5.0 + k * .5).r;
    float body = a * .60 + b * .28 + c * .12, rise = smoothstep(-.12, .10, Y) * smoothstep(1.55, .25, Y), dens = smoothstep(.62 - .34 * veil, .86 - .26 * veil, body + .10 * rise) * rise * veil, edge = smoothstep(.0, .5, dens) * (1. - smoothstep(.5, 1., dens));
    vec3 sm = mix(vec3(.085, .110, .205), vec3(.27, .33, .46), smoothstep(.40, .75, body)) * (.85 + .3 * c); vec3 hot = fl * fl / (.18 + max(fl.r, max(fl.g, fl.b))); sm += (hot * .86 + wide * .13) * (.22 + .84 * smoothstep(.42, .72, body)) + vec3(.55, .60, .66) * edge * uAct.z * exp(-max(d - 1., 0.) * .38) * .6;
    C = mix(C, sm, dens * .74); tone = max(tone, dens * .10); // (thin enough for the stars, and it keeps the colour of the burst that lights it)
  }` : /* glsl */ `
  // ---- the rain has gone: torn clouds, dark in the middle, silver where the moon is behind them
  { vec2 q = p * vec2(.40, 1.90) + vec2(uTime * .0017, .07), k = texture(uNoise, q * .8 + 2.7).rg - .5; float a = texture(uNoise, q * .50 + k * .12 + .21).r, b = texture(uNoise, q * 1.45 + k * .22).g, body = a * .66 + b * .34 + (pp.a - .5) * .10;
    float high = smoothstep(.10, .45, Y) * mix(1., smoothstep(1.0, 2.6, d), .75), dens = smoothstep(.57 - .16 * veil, .76 - .10 * veil, body) * high * (1. - disc * clamp(1.5 - veil * 1.5, 0., 1.)), rim = smoothstep(.0, .35, dens) * (1. - smoothstep(.35, .95, dens));
    vec3 cl = mix(vec3(.105, .165, .335), vec3(.30, .40, .60), smoothstep(.50, .74, b)); C = mix(C, cl, dens * .78); C += vec3(.62, .70, .80) * rim * (.10 + .52 * uAct.z * exp(-max(d - 1., 0.) * .42)); tone = mix(tone, .055 + .05 * smoothstep(.55, .8, a), dens * .75); }
  // four bands of haze as printers pull them: hard along the top, wiped out downwards. Before the night they are bare paper with one line on them
  { vec4 B[4] = vec4[4](vec4(.62, 1.02, .205, .0115), vec4(.80, 1.30, .182, .0100), vec4(1.44, 1.84, .232, .0120), vec4(-.06, .20, .150, .0105));
    for (int i = 0; i < 4; i++) { vec4 r = B[i]; vec2 q = vec2(p.x - uTime * .0011, p.y + n * .010 - H - r.z); q.x -= clamp(q.x, r.x, r.y); float sd = length(q) - r.w, in_ = smoothstep(.0014, -.0014, sd), up = smoothstep(-r.w, r.w * .8, q.y);
      C = mix(C, mix(vec3(.40, .52, .72), vec3(.76, .84, .93), up) * (1. + .22 * uAct.z * exp(-abs(p.x - uMoon.x) * 2.)), in_ * mix(.04, .74, up * up)); tone = mix(tone, 0., in_) + smoothstep(.0026, .0008, abs(sd)) * smoothstep(-.4, .6, q.y / r.w) * .38; } }`}
  // ---- mist on the water
  float mist = smoothstep(.17, -.06, Y + n * .16 + m * .10); C = mix(C, ${finale ? 'vec3(.20, .29, .47) + wide * .10' : 'vec3(.55, .67, .80)'}, mist * .80); tone *= 1. - mist * .9;
  float f = uAct.x, flood = f <= 0. ? -900. : f >= 1. ? 900. : (f * 1.75 - .28 - Y - m * .35 - abs(p.x - .65) * .22) * 460.;
  oA = vec4(C, tone); oB = vec4(24. / vDep, 0., clamp(flood, -900., 900.), 0.);
}`;

export interface SkyOpts { main: Shot; /** where the water ends in the main picture, 0..1 from below */ horizon: number; /** x, y, radius in picture heights */ moon: readonly [number, number, number]; /** the mountain: x, height, half width, how high the hills are */ peak: readonly [number, number, number, number]; finale?: boolean }

export class Sky {
  readonly mesh: Mesh;
  /** Level direction from the main camera to the moon: for its path on the water. */
  readonly moonDir = new Vector2();
  private readonly m: Vector4; private readonly act = new Vector4(0, 0, 0, 0);
  private readonly fl = new Float32Array(FLASHES * 4); private readonly tint = new Float32Array(FLASHES * 4); private next = 0;
  private readonly fwd = new Vector3(); private readonly right = new Vector3(); private readonly up = new Vector3(); private readonly eye = new Vector3(); private readonly t: number;

  constructor(ctx: SceneCtx, o: SkyOpts) {
    const D = Math.PI / 180, s = o.main, yaw = (s.yaw ?? 25) * D, pitch = (s.pitch ?? 24) * D, t = (this.t = Math.tan(((s.fov ?? 20) * D) / 2)), [fw, fh] = s.frame ?? [16, 9], dist = Math.max(fh / 2 / t, fw / 2 / (t * (16 / 9)));
    const { fwd, right, up, eye } = this; fwd.set(-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); right.set(Math.cos(yaw), 0, -Math.sin(yaw)); up.crossVectors(right, fwd); eye.set(...s.look).addScaledVector(fwd, -dist);
    this.m = new Vector4(o.moon[0], o.moon[1], o.moon[2], 0);
    const g = ctx.geo(90); g.sheet(28, 1, (a, b) => { const q = (a - 0.5) * 2.6; return [Math.sin(q) * R, -95 + b * 190, 36 - Math.cos(q) * R]; }, { kind: 'sky', id: 0 });
    const uniforms: Record<string, IUniform> = { ...U, uMoon: { value: this.m }, uAct: { value: this.act }, uPeak: { value: new Vector4(...o.peak) }, uFlash: { value: this.fl }, uTint: { value: this.tint }, uLe: { value: eye }, uLf: { value: fwd }, uLr: { value: right }, uLu: { value: up }, uLt: { value: new Vector2(t * (16 / 9), t) } };
    this.mesh = ctx.add(g, { shadow: false, material: ctx.own(new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG(o.horizon, !!o.finale), uniforms, blending: NoBlending, side: 2 })) }); this.mesh.renderOrder = 99;
    const v = new Vector3().copy(fwd).addScaledVector(right, ((o.moon[0] / (16 / 9)) * 2 - 1) * t * (16 / 9)).addScaledVector(up, (o.moon[1] * 2 - 1) * t); this.moonDir.set(v.x, v.z).normalize();
    for (let i = 0; i < FLASHES; i++) this.fl[i * 4 + 3] = 0.3; if (o.finale) ctx.onUpdate((dt) => { const f = this.fl; for (let i = 2; i < f.length; i += 4) if (f[i] > 0) f[i] = f[i] < 0.004 ? 0 : f[i] * Math.exp(-dt * this.fading); });
  }
  /** How quickly the light of a burst goes. */
  fading = 1.7;
  get night(): number { return this.act.x; } set night(k: number) { this.act.x = k; }
  get moon(): number { return this.m.w; } set moon(k: number) { this.m.w = k; this.act.z = Math.max(0, (k - 0.35) / 0.65); }
  get veil(): number { return this.act.y; } set veil(k: number) { this.act.y = k; }
  get lamps(): number { return this.act.w; } set lamps(k: number) { this.act.w = k; }
  /** A point of the sky (picture heights from the bottom left of the main picture), so far away in the world. */
  point(x: number, y: number, far: number, out: Vector3): Vector3 { const { eye, fwd, right, up, t } = this; return out.copy(eye).addScaledVector(fwd, far).addScaledVector(right, ((x / (16 / 9)) * 2 - 1) * t * (16 / 9) * far).addScaledVector(up, (y * 2 - 1) * t * far); }
  /** Something bursts at a place in the world: the sky behind it answers. `size` in picture heights. */
  flash(x: number, y: number, z: number, strength: number, size = 0.35, r = 1, g = 0.80, b = 0.45): void {
    const { eye, fwd, right, up, t } = this, dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = dx * fwd.x + dy * fwd.y + dz * fwd.z, i = this.next; this.next = (i + 1) % FLASHES;
    const o = i * 4, f = this.fl, c = this.tint; f[o] = ((dx * right.x + dy * right.y + dz * right.z) / d / (t * (16 / 9)) * 0.5 + 0.5) * (16 / 9); f[o + 1] = (dx * up.x + dy * up.y + dz * up.z) / d / t * 0.5 + 0.5; f[o + 2] = strength; f[o + 3] = size; c[o] = r; c[o + 1] = g; c[o + 2] = b;
  }
}
