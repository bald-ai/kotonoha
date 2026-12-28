/**
 * Fireworks. The whole evening is one buffer: every spark knows when it is born, where it goes and what colour it burns in. Playing it means turning
 * one clock (`show.clock`), so it can run faster, stand still or be taken back, and nothing is made while it plays.
 *
 *   const s = new Show(ctx, muzzle);
 *   s.flower([0, 12, -26], 2.4, { r: 13, rays: 420, kind: 'willow' });      // bursts at second 2.4
 *   s.sign('か', [4, 11, -24], 9.2, { size: 4.8, known: true });              // points along the strokes of the sign: gold if she knows it, white if it is new
 *   s.done();
 *
 * Sparks are strokes of a dry brush: a ray is drawn from where it was a moment ago to where it is now. Drawn a second time upside down and torn into
 * strips they lie on the water; what is written in the sky is shaken there until nobody can read it (no mirrored writing on screen).
 */
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector3, Vector4, type IUniform } from 'three';
import { FX_HIDE } from '../core/look';
import { fxMaterial, U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { glyph } from '../ink';
import { curve, rng, type V2, type V3 } from '../kit/geo';
import { toRomaji } from '../lang/romaji';

/** gold, silver white, vermilion, teal, plum, ember */
export const HUES = [[1, 0.72, 0.26], [0.90, 0.95, 1], [1, 0.47, 0.24], [0.42, 0.88, 0.86], [0.98, 0.56, 0.78], [1, 0.60, 0.20]] as const;
export type Hue = 0 | 1 | 2 | 3 | 4 | 5;

const COMMON = /* glsl */ `
precision highp float; precision highp int;
uniform vec4 uShow;     // clock, mirror 0/1, strength, how far the mirror is squeezed
uniform vec3 uMuz;
`;
const VERT = COMMON + /* glsl */ `
in vec3 position; in vec4 iP; in vec4 iD; in vec4 iE; in vec4 iC;    // centre, birth · way it goes, kind · life, width, seed, angle · hue, brightness, hold, length
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uEye; uniform float uTime; uniform vec2 uOut;
out vec2 vP; out vec4 vC; out vec4 vK; out float vDep; out vec3 vW;
float fit;                                                    // on an upright screen the evening moves together, so that all five of a row are in the picture
vec3 ride(float t) {
  float k = iD.w; vec3 p = vec3(iP.x * fit, iP.yz);
  if (k < .5) { p += iD.xyz * (1. - exp(-t * 2.1)); p.y -= (.30 + .55 * iC.z) * t * t; p.x += .10 * sin(t * 2. + iE.z * 40.) * t; }                        // a ray: thrown, held by the air, then only heavy
  else if (k < 1.5) { float u = min(t / .46, 1.), e = 1. - (1. - u) * (1. - u) * (1. - u), h = max(t - iC.z - iE.z * .5, 0.); p += iD.xyz * e * fit; p.y += .10 * min(t, iC.z) - (.30 + .55 * iE.z) * h * h * 1.6; p.x += h * (iE.z - .5) * .5; }   // a piece of a sign
  else if (k < 2.5) { float u = clamp(1. + t / iC.z, 0., 1.), e = 1. - (1. - u) * (1. - u); p = mix(uMuz, p, vec3(e)); p.x += .22 * sin(u * 9. + iE.z * 6.) * u * (1. - u) * 2.; }        // on its way up
  else if (k < 3.5) { p += iD.xyz * (1. - exp(-t * 1.6)); p.y -= .42 * t * t * .5; p.x += .3 * sin(t * 1.3 + iE.z * 30.); }                                    // glitter
  return p;
}
vec3 lay(vec3 m) {                                                                                                                                             // upside down, and slid along the line of sight onto the water
  m.y = -m.y * uShow.w; m.x += (iE.z - .5) * 1.1 + sin(m.y * 3.1 + uTime * 1.7 + m.z) * .22; m.y += (fract(iE.z * 57.) - .5) * .9;
  m.y = min(m.y, -.05); return uEye + (m - uEye) * (uEye.y / (uEye.y - m.y)) + vec3(0., .06, 0.);
}
void main() {
  fit = clamp((uEye.z - iP.z) / projectionMatrix[0][0] / 24.2, .45, 1.); float t = uShow.x - iP.w, k = iD.w, life = iE.x, from = k > 1.5 && k < 2.5 ? -iC.z : 0.; vP = position.xy; vK = vec4(k, iE.z, t, iC.x); vC = vec4(0.); vW = vec3(0.); vDep = 1.;
  if (t < from || t > life || uShow.z < .002) { gl_Position = vec4(2., 2., 2., 1.); return; }
  bool mir = uShow.y > .5; vec3 A, B; float w = iE.y, a = iC.y;
  if (k > 3.5) { A = B = vec3(iP.x * fit, iP.yz); a *= exp(-t * 2.4) * smoothstep(0., .05, t); w *= 1. + t * .8; }
  else if (k > .5 && k < 1.5) { vec3 q = ride(t), d = vec3(cos(iE.w), sin(iE.w), 0.) * iC.w * fit; float u = min(t / .46, 1.); d = mix(iD.xyz * .10, d, u * u); float h = max(t - iC.z, 0.); d = mix(d, vec3(0., .16, 0.), min(h * 1.2, 1.)); A = q - d; B = q + d; a *= smoothstep(0., .08, t) * (1. - smoothstep(iC.z, life, t)) * (.80 + .20 * sin(uTime * 11. + iE.z * 90.)); }
  else { float tail = k < .5 ? min(t, iC.w * (1. + t * .25)) : k < 2.5 ? .22 : .05; A = ride(max(t - tail, from)); B = ride(t); float u = t / life; a *= k < .5 ? smoothstep(1., .35, u) : k < 2.5 ? 1. - smoothstep(-.12, .0, t) : (1. - u) * step(.35, fract(iE.z * 7. + uTime * (3. + 4. * iE.z))); if (k < .5) w *= mix(1.15, .55, u); }
  if (mir) { A = lay(A); B = lay(B); a *= k > 3.5 ? .30 : .62; w *= k > 3.5 ? 1. : 1.5; }
  vec4 va = viewMatrix * vec4(A, 1.), vb = viewMatrix * vec4(B, 1.); vec2 d = vb.xy / -vb.z - va.xy / -va.z; float L = length(d); d = L > 1e-6 ? d / L : vec2(0., 1.); vec2 n = vec2(-d.y, d.x);
  float dep = mix(-va.z, -vb.z, position.y * .5 + .5), px = 2. * dep / (projectionMatrix[1][1] * uOut.y), wide = max(w, px * .85); a *= min(1., w / wide + .25);
  vec4 q = mix(va, vb, position.y * .5 + .5); if (k > 3.5) q.xy += position.xy * w * vec2(1., mir ? .25 : 1.); else q.xy += (n * position.x + d * position.y * .8) * wide;
  vW = mir ? mix(A, B, position.y * .5 + .5) : vec3(0.); vC = vec4(a * uShow.z); vDep = dep - .2; gl_Position = projectionMatrix * q;
}`;
const FRAG = COMMON + FX_HIDE + /* glsl */ `
in vec2 vP; in vec4 vC; in vec4 vK; in float vDep; in vec3 vW; uniform sampler2D uPaperT; uniform vec3 uHue[6]; uniform float uTime; layout(location = 0) out vec4 o;
void main() {
  if (hiddenAt(vDep)) discard; float k = vK.x, a = vC.x, y = vP.y * .5 + .5, seed = vK.y; vec3 hue = uHue[int(vK.w + .5)]; float s;
  if (k > 3.5) { float r = length(vP); if (r > 1.) discard; s = (1. - r) * (1. - r); o = vec4(hue * s * a, 0.); return; }
  float hair = textureLod(uPaperT, vec2(y * .22 + seed * 3.1, vP.x * .11 + seed * 7.7), 1.).a, x = abs(vP.x);
  if (k < .5) { float w = mix(.16, 1., smoothstep(0., .85, y)) * smoothstep(1.02, .90, y); s = smoothstep(1., .30, x / max(w, .02)) * smoothstep(.0, .25, y) * mix(1., smoothstep(.30, .62, hair + y * .35), .65); float old = clamp(vK.z / 4.5, 0., 1.); vec3 c = mix(uHue[5] * vec3(.95, .55, .40), hue, smoothstep(.15, .8, y) * (1. - old * .7)); c = mix(c, vec3(1., .97, .88), smoothstep(.78, .98, y) * (1. - old)); o = vec4(c * s * a, s * a * .10); }
  else if (k < 1.5) { s = smoothstep(1., .35, x) * smoothstep(1.05, .75, abs(vP.y)); s *= mix(1., smoothstep(.26, .55, hair), .45); vec3 c = mix(hue, vec3(1., .96, .84), .22 * smoothstep(.6, .0, x)); o = vec4(c * s * a, s * a * .25); }
  else { s = smoothstep(1., .2, x) * smoothstep(0., .5, y); o = vec4(mix(uHue[5], vec3(1., .95, .8), y) * s * a, 0.); }
  if (uShow.y > .5) { float q = vW.z * 1.9 + sin(vW.x * .8 + uTime * .7) * .5, f = abs(fract(q) - .5) * 2.; o *= smoothstep(.18, .55, f) * (k > .5 && k < 1.5 ? .38 : .85); o.a = 0.; }
}`;

/** Sixteen small letters, one line wide: enough to say every sound of the table. */
const O = (x: number, y: number, r: number, a0 = 0, a1 = 6.2832, n = 9): V2[] => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const LATIN: Readonly<Record<string, readonly (readonly V2[])[]>> = {
  a: [O(0.46, 0.67, 0.29), [[0.77, 0.36], [0.77, 0.98]]], i: [[[0.5, 0.38], [0.5, 0.98]], [[0.5, 0.10], [0.5, 0.17]]], u: [[[0.20, 0.36], [0.20, 0.70], [0.30, 0.92], [0.52, 0.96], [0.76, 0.76]], [[0.79, 0.36], [0.79, 0.98]]],
  e: [[[0.20, 0.66], [0.80, 0.66]], O(0.5, 0.67, 0.30, 0, -5.4, 9)], o: [O(0.5, 0.67, 0.31)], k: [[[0.24, 0.02], [0.24, 0.98]], [[0.76, 0.36], [0.26, 0.72]], [[0.44, 0.60], [0.80, 0.98]]],
  s: [[[0.76, 0.44], [0.52, 0.35], [0.28, 0.45], [0.36, 0.60], [0.64, 0.70], [0.74, 0.84], [0.50, 0.98], [0.22, 0.89]]], h: [[[0.22, 0.02], [0.22, 0.98]], [[0.22, 0.62], [0.40, 0.38], [0.66, 0.38], [0.78, 0.60], [0.78, 0.98]]],
  t: [[[0.46, 0.10], [0.46, 0.80], [0.56, 0.96], [0.74, 0.93]], [[0.20, 0.37], [0.74, 0.37]]], c: [O(0.52, 0.67, 0.31, -0.75, -5.5, 8)], n: [[[0.22, 0.36], [0.22, 0.98]], [[0.22, 0.62], [0.40, 0.38], [0.66, 0.38], [0.78, 0.60], [0.78, 0.98]]],
  f: [[[0.76, 0.08], [0.56, 0.04], [0.44, 0.22], [0.44, 0.98]], [[0.20, 0.38], [0.72, 0.38]]], m: [[[0.10, 0.36], [0.10, 0.98]], [[0.10, 0.58], [0.24, 0.38], [0.42, 0.40], [0.50, 0.60], [0.50, 0.98]], [[0.50, 0.58], [0.64, 0.38], [0.82, 0.40], [0.90, 0.60], [0.90, 0.98]]],
  y: [[[0.20, 0.36], [0.51, 0.94]], [[0.82, 0.36], [0.34, 1.24]]], r: [[[0.28, 0.36], [0.28, 0.98]], [[0.28, 0.64], [0.44, 0.42], [0.74, 0.39]]], w: [[[0.08, 0.36], [0.28, 0.98]], [[0.28, 0.98], [0.50, 0.46]], [[0.50, 0.46], [0.72, 0.98]], [[0.72, 0.98], [0.92, 0.36]]],
};

/** Every spark of the evening. */
export class Show {
  private readonly rows: number[] = []; private readonly r = rng(41); readonly events: { t: number; do: () => void }[] = []; private readonly uni: Record<string, IUniform>; private readonly unm: Record<string, IUniform>;
  private readonly v = new Vector4(0, 0, 1, 0.42); private readonly m = new Vector4(0, 1, 1, 0.42); private next = 0; private meshes: Mesh[] = [];
  /** Seconds into the evening. */
  clock = -1; running = false; pace = 1; end = 0; /** … and when everything stands there at once (evening) */ table = 0;
  constructor(readonly ctx: SceneCtx, readonly muzzle: V3) {
    const hue = new Float32Array(HUES.flat()), base = { ...U, ...ctx.app.pipe.fxUniforms, uMuz: { value: new Vector3(...muzzle) }, uHue: { value: hue } }; this.uni = { ...base, uShow: { value: this.v } }; this.unm = { ...base, uShow: { value: this.m } };
  }
  get count(): number { return this.rows.length / 16; }
  private put(c: V3, t0: number, d: V3, kind: number, life: number, w: number, hue: number, bright: number, hold: number, len: number, angle = 0): void { this.rows.push(c[0], c[1], c[2], t0, d[0], d[1], d[2], kind, life, w, this.r(), angle, hue, bright, hold, len); }
  /** On its way up: a thin line of light, `rise` seconds before it bursts. */
  private rocket(at: V3, t: number, rise: number, hue: Hue): void { if (rise > 0) for (let i = 0; i < 3; i++) this.put(at, t - i * 0.02, [0, 0, 0], 2, 0.02, 0.055 - i * 0.012, hue, 0.9 - i * 0.2, rise, 0); }
  /** A flower. 'kiku' opens round, 'willow' hangs down to the water, 'ring' is one circle. */
  flower(at: V3, t: number, o: { r?: number; rays?: number; hue?: Hue; hue2?: Hue; kind?: 'kiku' | 'willow' | 'ring'; rise?: number; w?: number; life?: number } = {}): void {
    const { r } = this, R = o.r ?? 4, n = o.rays ?? 90, kind = o.kind ?? 'kiku', willow = kind === 'willow', life = o.life ?? (willow ? 6.2 : 2.6), w = o.w ?? 0.05 + R * 0.006; this.rocket(at, t, o.rise ?? 0.9, o.hue ?? 0);
    for (let i = 0; i < n; i++) { const g = i * 2.39996, y = kind === 'ring' ? 0 : 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), k = R * (kind === 'ring' ? 1 : r.range(0.80, 1.04)), d: V3 = kind === 'ring' ? [Math.cos((i / n) * 6.2832) * k, Math.sin((i / n) * 6.2832) * k * 0.92, 0] : [Math.cos(g) * q * k, y * k, Math.sin(g) * q * k * 0.55]; this.put(at, t, d, 0, life * r.range(0.78, 1), w * r.range(0.7, 1.25), o.hue2 !== undefined && i % 3 === 0 ? o.hue2 : (o.hue ?? 0), r.range(0.65, 1), willow ? 0.55 : 0.25, willow ? 1.15 : 0.55); }
    for (let i = 0; i < n * 0.45; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), k = R * r.range(0.55, 1.05); this.put([at[0], at[1], at[2]], t + r.range(0.7, 1.6), [Math.cos(a) * Math.sin(b) * k, Math.cos(b) * k, Math.sin(a) * Math.sin(b) * k * 0.5], 3, r.range(1.2, willow ? 4 : 2), w * 0.9, 1, 0.8, 0, 0); }
    this.put(at, t, [0, 0, 0], 4, 1.6, R * 1.5, o.hue ?? 0, 0.55, 0, 0);
  }
  /** A sign written in sparks. Middle, second, edge of its square in metres. */
  sign(ch: string, at: V3, t: number, o: { size: number; known: boolean; hold: number; rise?: number; w?: number; life?: number; /** instead of gold or white */ hue?: Hue } ): void {
    const S = o.size, hue: Hue = o.hue ?? (o.known ? 0 : 1); if (o.rise) this.rocket(at, t, o.rise, hue);
    for (const s of glyph(ch).strokes) { const c = s.curve, n = (c.length / 2 - 1) / 3; for (let i = 0; i < n; i++) { const q = i * 6, P = (u: number): readonly [number, number] => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u; return [a * c[q] + b * c[q + 2] + d * c[q + 4] + e * c[q + 6], a * c[q + 1] + b * c[q + 3] + d * c[q + 5] + e * c[q + 7]]; };
      let L = 0; for (let k = 0, p = P(0); k < 8; k++) { const p2 = P((k + 1) / 8); L += Math.hypot(p2[0] - p[0], p2[1] - p[1]); p = p2; } const m = Math.max(1, Math.round(L / 0.046)); for (let k = 0; k < m; k++) { const [x0, y0] = P(k / m), [x1, y1] = P((k + 1) / m), x = (x0 + x1) / 2 - 0.5, y = 0.5 - (y0 + y1) / 2, j = 0.004; this.put(at, t, [(x + this.r.range(-j, j)) * S, (y + this.r.range(-j, j)) * S, 0], 1, o.hold + (o.life ?? 1.5), (o.w ?? 0.030) * S * this.r.range(0.8, 1.2), hue, this.r.range(0.85, 1.1), o.hold, S * 0.030, Math.atan2(y0 - y1, x1 - x0)); } } }
    this.put(at, t, [0, 0, 0], 4, 1.2, S * 0.95, hue, 0.34, 0, 0);
  }
  /** How it is said, in small sparks below the sign. */
  letters(text: string, at: V3, t: number, o: { size: number; hue: Hue; hold: number; delay?: number; life?: number }): void {
    const S = o.size, w = 0.80, n = text.length, x0 = -((n - 1) * w) / 2; [...text].forEach((c, i) => { for (const pts of LATIN[c] ?? []) { const p = pts.length > 2 ? curve(pts.map(([x, y]): V3 => [x, y, 0]), pts.length * 6) : pts.map(([x, y]): V3 => [x, y, 0]); let L = 0; for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); const m = Math.max(1, Math.round(L / 0.13)), step = L / m; let k = 1, left = step, from = p[0]; const q: V3[] = [p[0]];
      while (k < p.length && q.length <= m) { const d = Math.hypot(p[k][0] - from[0], p[k][1] - from[1]); if (d >= left) { const f = left / d; from = [from[0] + (p[k][0] - from[0]) * f, from[1] + (p[k][1] - from[1]) * f, 0]; q.push(from); left = step; } else { left -= d; from = p[k]; k++; } } while (q.length < 2) q.push(p[p.length - 1]);
      for (let j = 1; j < q.length; j++) { const [ax, ay] = q[j - 1], [bx, by] = q[j]; this.put(at, t + (o.delay ?? 0.12), [((ax + bx) / 2 - 0.5 + x0 + i * w) * S, (0.62 - (ay + by) / 2) * S, 0], 1, o.hold + (o.life ?? 1.2), S * 0.062, o.hue, 0.95, o.hold, S * 0.080, Math.atan2(ay - by, bx - ax)); } } });
  }
  /** Half a circle that grows from the left to the right, like somebody drawing it: a bridge. */
  bow(at: V3, t: number, o: { r: number; hold: number; hue: Hue; seconds?: number; w?: number }): void {
    const n = Math.round(o.r * 6.5), sec = o.seconds ?? 1.1; for (let i = 0; i < n; i++) { const a = Math.PI * (1 - (i + 0.5) / n), late = sec * (i / n); this.put([at[0] + Math.cos(a) * o.r, at[1] + Math.sin(a) * o.r * 0.62, at[2]], t + late, [0, 0, 0], 1, o.hold - late + 1.5, (o.w ?? 0.2) * this.r.range(0.7, 1.2), o.hue, this.r.range(0.8, 1.1), o.hold - late, 0.30, Math.atan2(-Math.cos(a) * 0.62, Math.sin(a))); }
  }
  /** What falls: heavy = lines of rain, light = snow that takes its time. */
  fall(at: V3, t: number, o: { wide: number; n: number; seconds: number; hue: Hue; light?: boolean }): void {
    const { r } = this; for (let i = 0; i < o.n; i++) { const p: V3 = [at[0] + r.range(-0.5, 0.5) * o.wide, at[1] + r.range(-1.2, 1.2), at[2] + r.range(-1, 1)], t0 = t + r() * o.seconds; if (o.light) this.put(p, t0, [r.range(-1, 1), -r.range(2.6, 4.2), 0], 3, r.range(3.4, 4.8), r.range(0.10, 0.17), o.hue, 1, 0, 0); else this.put(p, t0, [0, -7, 0], 0, 1.7, 0.085, o.hue, r.range(0.6, 1), 5.5, 0.26); }
  }
  /** A stone that was meant to be a rocket: from here it only knows one way. */
  drop(at: V3, t: number, hue: Hue): void { for (let i = 0; i < 9; i++) this.put([at[0] + this.r.range(-0.3, 0.3), at[1] + this.r.range(-0.3, 0.3), at[2]], t, [0, 0.4, 0], 0, 1.7, 0.16, hue, 0.9, 7, 0.12); }
  /** Something happens at this second: a drum, a flash in the sky. */
  at(t: number, fn: () => void): void { this.events.push({ t, do: fn }); }
  /** room = 0: the whole evening, once and for all. Else a list with this many places that is written on while it plays: see more(). */
  done(room = 0): void {
    const n = room || this.count, d = room ? new Float32Array(n * 16) : new Float32Array(this.rows); this.events.sort((a, b) => a.t - b.t); this.room = room; if (room) for (let i = 0; i < n; i++) d[i * 16 + 3] = -99; // born long ago, and over
    const quad = (): InstancedBufferGeometry => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; return g; }, col = (k: number) => { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) a[i * 4 + c] = d[i * 16 + k * 4 + c]; const b = new InstancedBufferAttribute(a, 4); if (room) { b.setUsage(DynamicDrawUsage); this.live.push(b); } return b; }, at = ['iP', 'iD', 'iE', 'iC'].map((name, i) => [name, col(i)] as const);
    for (const u of [this.unm, this.uni]) { const g = quad(); for (const [name, b] of at) g.setAttribute(name, b); const m = new Mesh(g, this.ctx.own(fxMaterial(VERT, FRAG, u))); m.frustumCulled = false; m.visible = false; m.name = u === this.uni ? 'fireworks' : 'fireworks on the water'; this.ctx.mesh(m, 'fx'); this.meshes.push(m); }
    this.rows.length = 0; this.ctx.onUpdate((dt) => this.update(dt));
  }
  private room = 0; private head = 0; private readonly live: InstancedBufferAttribute[] = []; private until = 0;
  /** What was written since the last time goes up now; the oldest sparks make room for it. Returns which ones, for let(). */
  more(): V2 {
    const n = Math.min(this.count, this.room), from = this.head, R = this.rows; for (let i = 0; i < n; i++) { const q = (from + i) % this.room; for (let k = 0; k < 4; k++) { const a = this.live[k].array as Float32Array; for (let c = 0; c < 4; c++) a[q * 4 + c] = R[i * 16 + k * 4 + c]; } this.until = Math.max(this.until, R[i * 16 + 3] + R[i * 16 + 8]); }
    for (const b of this.live) b.needsUpdate = true; this.head = (from + n) % this.room; R.length = 0; return [from, n];
  }
  /** These let go now: what stood still in the sky begins to fall. */
  let([from, n]: V2): void { const [P, D, E, C] = this.live.map((b) => b.array as Float32Array); for (let i = 0; i < n; i++) { const q = ((from + i) % this.room) * 4; if (D[q + 3] !== 1) continue; const age = Math.max(0.1, this.clock - P[q + 3]); if (age < C[q + 2]) { C[q + 2] = age; E[q] = age + 1.1; } } this.live[2].needsUpdate = this.live[3].needsUpdate = true; }
  /** These stay up for so many more seconds, if they are still there. */
  stay([from, n]: V2, seconds: number): void { const [P, D, E, C] = this.live.map((b) => b.array as Float32Array); for (let i = 0; i < n; i++) { const q = ((from + i) % this.room) * 4, age = this.clock - P[q + 3]; if (D[q + 3] !== 1 || C[q + 2] < 2.5 || age > C[q + 2]) continue; const more = Math.max(C[q + 2], age + seconds); E[q] += more - C[q + 2]; C[q + 2] = more; this.until = Math.max(this.until, P[q + 3] + E[q]); } this.live[2].needsUpdate = this.live[3].needsUpdate = true; }
  start(at = 0): void { this.clock = at; this.running = true; this.next = 0; while (this.next < this.events.length && this.events[this.next].t < at) this.next++; }
  stop(): void { this.running = false; this.clock = -1; }
  get over(): boolean { return this.clock >= this.end; }
  private update(dt: number): void {
    if (this.running) { this.clock += dt * this.pace; while (this.next < this.events.length && this.events[this.next].t <= this.clock) this.events[this.next++].do(); if (!this.room && this.clock > this.end + 8) this.running = false; }
    const on = this.running && (!this.room || this.clock < this.until); for (const m of this.meshes) m.visible = on; this.v.x = this.m.x = this.clock;
  }
}

// ---------------------------------------------------------------- the evening

/** First row of the table, seconds from row to row, from sign to sign, and when everything comes at once. */
export const SONG = 8.2, ROW = 2.25, STEP = 0.35;
export interface Heard { /** something whistles on its way up: 1.15 s before it bursts */ fly(at: V3, r: number): void; /** a big or a small one bursts */ burst(at: V3, r: number, hue: Hue): void; /** somebody sings a sign */ sing(c: string, row: number, i: number, at: V3): void; /** the row n begins */ row(n: number): void; /** the whole table */ all(): void; /** the last and biggest */ last(): void }
/** The frogs' song runs in one line over the water, small, like words under a picture: the sky above it is hers (a2f.own.ts). x of its middle, y, from sign to sign, how large. */
const LINE = [-2.6, 7.7, 5.3, 2.8] as const, LANES = [17.4, 13.4, 10.4] as const, Z = -24;
/** One golden flower for everybody. Then the table of sounds, five to a row. Then all of it at once. */
export async function evening(s: Show, rows: readonly string[], known: (c: string) => boolean, on: Heard): Promise<void> {
  const boom = (at: V3, t: number, o: Parameters<Show['flower']>[2]) => { s.flower(at, t, o); s.at(Math.max(0, t - 1.15), () => on.fly(at, o?.r ?? 4)); s.at(t, () => on.burst(at, o?.r ?? 4, o?.hue ?? 0)); };
  boom([0.5, 12.6, -27], 2.7, { r: 13.5, rays: 440, kind: 'willow', rise: 1.8, w: 0.135, life: 6.6 }); s.flower([0.5, 12.6, -27], 2.7, { r: 6, rays: 110, hue: 5, rise: 0, w: 0.11, life: 2.4 }); s.flower([0.5, 12.6, -27], 2.95, { r: 2.6, rays: 40, hue: 1, rise: 0, w: 0.09, life: 1.6 });
  boom([-15.5, 10.4, -31], 5.3, { r: 5.0, hue: 2, hue2: 0, rays: 100 }); boom([15.8, 12.2, -31], 6.0, { r: 5.6, hue: 3, hue2: 1, rays: 110 }); boom([-6.5, 16.2, -33], 6.8, { r: 4.2, hue: 4, hue2: 1, rays: 84 });
  for (const [n, row] of rows.entries()) {
    await s.ctx.breathe(); const t0 = SONG + n * ROW; s.at(t0 - 0.05, () => on.row(n));
    [...row].forEach((c, i) => { if (!c.trim()) return; const at: V3 = [LINE[0] + (i - 2) * LINE[2], LINE[1] + (i % 2 ? 0.15 : -0.1), Z], t = t0 + i * STEP, k = known(c); s.sign(c, at, t, { size: LINE[3], known: k, hold: ROW - 0.34, rise: i ? undefined : 0.5, w: 0.042, life: 0.3 }); /* the next row takes the same places, sign for sign */ s.letters(toRomaji(c), [at[0], at[1] - 1.95, Z + 0.1], t, { size: 0.8, hue: k ? 5 : 1, hold: ROW - 0.62, life: 0.3 }); s.at(t, () => on.sing(c, n, i, at)); });
    const q = (n + 2) % 3, x = [18.6, -18.2, 13.5, -14.6, 19.4, -19.2, 8.5, -9.0, 17, -17][n % 10]; if (n < 10) boom([x, LANES[q] + 0.6, -35], t0 + 1.2, { r: 3.4 + (n % 3) * 0.7, hue: ([2, 3, 4, 5] as const)[n % 4], hue2: 1, rays: 56, kind: n % 4 === 3 ? 'ring' : 'kiku', rise: 0.8, life: 2.2 });
  }
  // everything she can read now. The old way round: from the right to the left, each row from the top to the bottom
  const T = SONG + rows.length * ROW + 1.5; s.table = T; s.at(T - 0.1, () => on.all()); await s.ctx.breathe(); rows.forEach((row, n) => { [...row].forEach((c, i) => { if (c.trim()) s.sign(c, [2.55 + (5 - n) * 3.72, 19.4 - i * 3.5, Z], T + n * 0.13 + i * 0.045, { size: 2.85, known: true, hold: 5.0 - n * 0.13, w: 0.040, life: 2.2 }); }); });
  for (const [i, x] of [-20, 20, -11, 11, 0].entries()) boom([x, 13 + (i % 2) * 2, -30], T + 3.6 + i * 0.42, { r: i === 4 ? 13 : 8.5, rays: i === 4 ? 300 : 130, kind: 'willow', w: 0.12, rise: 1.0, hue: i % 2 ? 1 : 0, life: 6.4 }); s.at(T + 5.3, () => on.last()); s.end = T + 10.5;
}
