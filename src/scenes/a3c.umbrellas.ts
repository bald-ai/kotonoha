/**
 * a3c: hundreds of lost umbrellas. One shape, one draw call; where each of them is, how far it is open and how it beats is worked out in the vertex shader from one
 * clock. Closed they lie in the cupboard, wall to wall. Counted as birds they open, one, then the next, go twice round the hall and out through the skylight, and
 * then they cross the moon.
 *
 *   uK.x  seconds of the flight (0 = lying there)       uK.y  which picture: 0 the hall, 1 over the roof       uK.z  another way of lying there (本 枚 杯 匹)       uK.w  how strong that is
 */
import { InstancedBufferAttribute, type InstancedMesh } from 'three';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { depthMaterial, worldMaterial } from '../core/materials';
import type { Placement, SceneCtx } from '../core/scene';
import { CH_ALWAYS, Geo, rgb, rng, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';
import { P } from './a3c.plan';

export const N_UMB = 380;
const RIBS = 8, HEAD = '//BROLLY';
const K = P.cupboard, S = P.skylight, H = P.hatch;
/** ibro: x order of taking off 0..1, y side/lane -1..1, z height/lane 0..1, w stripes. The canopy is made of (uv.x = 0 stick .. 1 rim, uv.y = rib). */
const DECL = /* glsl */ `
in vec4 ibro; uniform vec4 uK;
const float TAU2 = 6.2831853;
vec2 rot2(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
/** Where it hangs in the cupboard: by its handle. Twenty big ones in front, as tall as the cupboard; behind them the others, two rows, three deep. */
vec3 lies(vec4 b, float i) { if (i < 19.5) return vec3(${(K.x0 + 0.42).toFixed(2)} + i * .519 + .06 * b.y, ${(K.y1 - 0.16).toFixed(2)}, ${(K.z - 0.02).toFixed(2)}); float j = i - 20., row = mod(j, 2.), deep = mod(floor(j * .5), 3.), col = floor(j / 6.); return vec3(${(K.x0 + 0.30).toFixed(2)} + (col + .33 * deep + .10 * b.y) * .171, ${(K.y0 + 1.16).toFixed(2)} + row * 1.12, ${(K.z - 0.40).toFixed(2)} + deep * .10); }
float big(float i) { return i < 19.5 ? 2.35 : 1.15; }
/** The hall: out of the cupboard, round the stove, up and out. t = seconds since it took off. */
vec3 hallWay(vec4 b, float i, float t) {
  vec3 a = lies(b, i); float u = clamp(t / 6.2, 0., 1.), an = 1.9 + b.y * .6 + u * 10.5 * (i - 2. * floor(i * .5) < .5 ? 1. : -1.), R = mix(5.6, 1.1, smoothstep(.45, 1., u)) * (.72 + .5 * b.z);
  vec3 c = vec3(sin(an) * R, mix(8.4, 2.6 + 3.4 * b.z, smoothstep(0., .38, u)) + 9.8 * smoothstep(.42, 1., u), ${S[2].toFixed(2)} + cos(an) * R * .34 + .9);
  vec3 p = mix(a + vec3(0., 0., 1.6 * min(t, 1.)), c, smoothstep(.0, .22, u)); p.x *= 1. - smoothstep(.75, 1., u) * .55; return p + vec3(0., 6. * max(0., t - 6.2), 0.);
}
/** Over the roof: out of the hatch, a long loose S under the moon and up on the right, in small groups like cranes. */
vec3 moonWay(vec4 b, float i, float t) {
  float u = t / 15., w = smoothstep(.02, .42, u); vec3 h = vec3(${H[0].toFixed(2)}, ${(H[1] + 0.2).toFixed(2)}, ${H[2].toFixed(2)});
  vec3 q = h + vec3(-3.4 * sin(u * 4.2) + u * u * 41., 15.5 * u - 9. * u * u * (1. - u) + 1.7 * sin(u * 6.5), -30. * u * (b.z * 1.15 - .1));
  float g = floor(i / 7.), k = mod(i, 7.) - 3.; q += (vec3(sin(g * 2.4) * 4.6, cos(g * 1.7) * 3.9 + 1.2, 0.) + vec3(-abs(k) * 1.25, k * .95 + .5 * b.y, k * .8)) * w;
  if (i > 27.5 && i < 37.5) q += vec3(-9. + 13. * u, -8. + 9. * u + b.y * 2., 38. - 10. * u) * smoothstep(.02, .10, u); return mix(h, q, smoothstep(0., .06, u));
}`;
const VERT = /* glsl */ `
{ float i = float(gl_InstanceID), t = uK.y < .5 ? uK.x - ibro.x * 8.5 : uK.x + 2.2 - ibro.x * 13.5; bool up = uK.x > 0. && t > 0.; float ph = ibro.x * 40. + i;
  float beat = .5 + .5 * sin(uTime * (5.2 + 1.6 * ibro.z) + ph * 6.), open = up ? smoothstep(0., .45, t) * (.80 + .20 * beat) : 0.; float mode = uK.z, m = up ? 0. : uK.w;
  if (mode == 4.) open = m * (.52 + .1 * sin(uTime * 3. + ph)); if (mode == 3.) open = m * .9;
  vec3 q = position, nn = normal; float r = uv.x;
  if (ax.y < .5 && r >= 0.) { col.rgb = instanceMatrix[3].xyz; float a = uv.y * TAU2 / ${RIBS}.; float R = mix(.075 + .045 * sin(r * 3.14), .50 * sin(min(r, 1.) * 1.38) / .98, open), y = mix(.92 - r * .62, .92 - .26 * r * r, open); R *= 1. + .10 * open * r * (abs(fract(uv.y) - .5) * 2. - .5); q = vec3(sin(a) * R, y, cos(a) * R); nn = normalize(vec3(sin(a) * (.35 + .4 * r), 1.1 - r * .4, cos(a) * (.35 + .4 * r))) * (normal.y < 0. ? -1. : 1.); }
  vec3 at, dir; float lean = 0., size = 1.;
  if (!up) {
    at = lies(ibro, i); float sw = .05 * sin(uTime * 1.1 + ph) + .03 * ibro.y; size = big(i); vec3 lay = vec3(q.x, -q.y, -q.z); lay.xz = rot2(lay.xz, ph * 2.); lay.xy = rot2(lay.xy, sw); nn = vec3(nn.x, -nn.y, -nn.z); nn.xz = rot2(nn.xz, ph * 2.);
    vec3 stand = q; if (mode == 4.) { float hop = abs(sin(uTime * 4.2 + ph)); stand = vec3(q.x, q.y + .22 * hop, q.z); stand.xy = rot2(stand.xy, .16 * sin(uTime * 4.2 + ph)); at = mix(at, vec3(at.x, ${K.y0.toFixed(2)} + .05, ${(P.ledgeZ - 0.5).toFixed(2)} + ibro.y * .35 + 1.0), m); }
    q = mix(lay, stand, mode == 4. ? m : 0.);
    if (mode == 1.) { q.x += 0.; at.y += .02 * sin(uTime * 26. + ph) * m; } if (mode == 2.) { q.y *= mix(1., .05, m); q.x *= 1. + .8 * m; float f = m * m; at = mix(at, vec3(at.x * .9, at.y, at.z), f); vec3 slide = vec3(at.x * .55, ${(K.y0 + 0.1).toFixed(2)} - 7.5 * f * fract(ibro.z * 3.1 + .2), ${(K.z + 1.5).toFixed(2)} + 1.6 * ibro.z); at = mix(at, slide, f * .92); }
  } else {
    float tt = uK.y < .5 ? t : t, e = .12; vec3 a0 = uK.y < .5 ? hallWay(ibro, i, tt) : moonWay(ibro, i, tt), a1 = uK.y < .5 ? hallWay(ibro, i, tt + e) : moonWay(ibro, i, tt + e); at = a0; vec3 v = (a1 - a0) / e; at.y += .12 * sin(uTime * 5.2 + ph * 6.);
    { float tip = 3.14159 * (1. - smoothstep(0., .5, t)) * step(uK.y, .5); q.y -= .5; q.xy = rot2(q.xy, tip); nn.xy = rot2(nn.xy, tip); q.y -= .05; } float bank = clamp(-v.x * .055, -.5, .5) + .16 * sin(uTime * 1.7 + ph); q.xy = rot2(q.xy, bank); nn.xy = rot2(nn.xy, bank); q.yz = rot2(q.yz, .25 * sin(uTime * 1.3 + ph * 2.)); q.xz = rot2(q.xz, ph + uTime * .3); nn.xz = rot2(nn.xz, ph + uTime * .3);
    size = uK.y < .5 ? mix(big(i), 1.15 + .35 * ibro.z, smoothstep(.1, 1.2, t)) * smoothstep(6.9, 6.3, t) : 1.75 * smoothstep(0., .8, t) * (.70 + .60 * ibro.z);
  }
  wp = at + q * size * .82; n = normalize(nn); }`;
const FRAG_COL = /* glsl */ `if (vUv.x >= 0.  && vAux.y < .002) { float st = vBro.w, r = vUv.x, a = vUv.y; if (st > .5 && st < 1.5) C = mix(C, vec3(.98, .95, .88), step(.5, fract(r * 2.5))); else if (st > 1.5 && st < 2.5) C = mix(C, vec3(.98, .95, .88), step(.5, fract(a * .5))); else if (st > 2.5 && st < 3.5) C = mix(C, vec3(.98, .95, .88), step(.80, r)); else if (st > 3.5) { vec2 q = vec2(fract(a) - .5, (r - .62) * 2.2); C = mix(C, vec3(.42, .62, .33), step(length(q * vec2(1., 1.3)), .28)); C = mix(C, vec3(.98), step(length(vec2(abs(q.x) - .13, q.y - .20)), .10)); C = mix(C, vec3(.08), step(length(vec2(abs(q.x) - .13, q.y - .20)), .05)); } } vBroC = C;`;

export class Umbrellas {
  readonly u = { uK: { value: new Float32Array([0, 0, 0, 0]) } };
  readonly mesh: InstancedMesh;
  constructor(ctx: SceneCtx) {
    const g = new Geo(240); g.paint({ kind: 'cloth', word: CH_ALWAYS, line: 'normal', color: '#ffffff' });
    // canopy: apex to rim in four rings, uv says where; then the stick and its hook (uv.x = -1)
    const id = g.newId(); for (const up of [1, -1]) { const s = g.begin({ id }); const rows = [0, 0.55, 1], cols = RIBS * 2; const ix: number[][] = rows.map((q) => Array.from({ length: cols + 1 }, (_, k) => { const a = (k / cols) * Math.PI * 2; return g.v(Math.sin(a) * q * 0.5, 0.92 - 0.26 * q * q, Math.cos(a) * q * 0.5, q, (k / cols) * RIBS); })); for (let i = 0; i < 2; i++) for (let k = 0; k < cols; k++) { const a = ix[i][k], b = ix[i][k + 1], c = ix[i + 1][k + 1], d = ix[i + 1][k]; if (up > 0) { if (i) g.q(a, d, c, b); else g.t(a, d, c); } else if (i) g.q(a, b, c, d); else g.t(a, c, d); } g.end(s); }
    const st = g.nv; g.rod([0, 0.10, 0], [0, 0.99, 0], 0.013, { color: '#8a5c3c', sides: 4, caps: false, line: 'thin' }); g.tube([[0, 0.11, 0], [0.03, 0.01, 0], [0.09, 0.01, 0], [0.105, 0.07, 0]], 0.016, { color: '#8a5c3c', sides: 4, caps: false, line: 'thin' }); g.quad([0.03, 0.10, 0.02], [0.13, 0.08, 0.02], [0.13, 0.14, 0.02], [0.03, 0.16, 0.02], { color: '#f7efdc', kind: 'paper', double: true, line: 'thin' }); for (let v = st; v < g.nv; v++) { g.uvs[v * 2] = -1; g.uvs[v * 2 + 1] = 0; }
    const r = rng(5), hues = [Q.vermilion, Q.persimmon, Q.gentian, Q.azurite, Q.ginkgo, Q.malachite, Q.wisteria, Q.peony, Q.azuritePale, Q.moss, '#e6dcc8', Q.magenta], list: Placement[] = Array.from({ length: N_UMB }, () => ({ at: [0, 9, -4] as V3, word: 63 }));
    const o = { inst: true, head: HEAD, uniforms: this.u, vert: VERT.replace('wp = at', 'vBro = ibro; wp = at'), surface: FRAG_COL, frag: 'if (vUv.x >= 0.) { vec3 own = C; own = mix(own, shine(vBroC, N, W), .72); C = own; shadeOf *= .35; }' }, m = worldMaterial(o); ctx.own(perStage(m, HEAD, `out vec4 vBro;${DECL}`, 'in vec4 vBro; vec3 vBroC;'));
    this.mesh = ctx.instances(g, list, { material: m, shadow: false }); const b = new Float32Array(N_UMB * 4), hue = new Float32Array(N_UMB * 3); void hue;
    for (let i = 0; i < N_UMB; i++) { const first = i < 3 ? i * 0.055 : 0.16 + 0.84 * Math.pow(i / N_UMB, 0.8); b[i * 4] = first; b[i * 4 + 1] = r() * 2 - 1; b[i * 4 + 2] = r(); b[i * 4 + 3] = i === 7 || i === 120 ? 4 : r() < 0.45 ? 0 : 1 + Math.floor(r() * 3); }
    this.data = b; this.mesh.geometry.setAttribute('ibro', new InstancedBufferAttribute(b, 4)); this.mesh.frustumCulled = false; this.paint(hues, r);
  }
  /** Every umbrella its colour: it travels in the instance matrix, whose place nobody uses here. */
  private paint(hues: readonly string[], r: () => number): void { const a = this.mesh.instanceMatrix.array as Float32Array; for (let i = 0; i < N_UMB; i++) { const c = rgb(hues[Math.floor(r() * hues.length)]); a[i * 16 + 12] = c[0]; a[i * 16 + 13] = c[1]; a[i * 16 + 14] = c[2]; } this.mesh.instanceMatrix.needsUpdate = true; }
  /** The same way as in the shader, for whatever hangs on umbrella i: its handle, t seconds into the picture over the roof. False: it has not taken off yet. */
  moonPath(i: number, t: number, out: { set(x: number, y: number, z: number): unknown }): boolean {
    const b = this.data, o = i * 4, by = b[o + 1], bz = b[o + 2], s = t + 2.2 - b[o] * 13.5; if (s <= 0) return false; const u = s / 15, S1 = (a: number, c: number, x: number): number => { const q = Math.max(0, Math.min(1, (x - a) / (c - a))); return q * q * (3 - 2 * q); }, w = S1(0.02, 0.42, u), m = S1(0, 0.06, u), g = Math.floor(i / 7), k = (i % 7) - 3;
    const X = -3.4 * Math.sin(u * 4.2) + u * u * 41 + (Math.sin(g * 2.4) * 4.6 - Math.abs(k) * 1.25) * w, Y = -0.2 + 15.5 * u - 9 * u * u * (1 - u) + 1.7 * Math.sin(u * 6.5) + (Math.cos(g * 1.7) * 3.9 + 1.2 + k * 0.95 + 0.5 * by) * w, Z = -30 * u * (bz * 1.15 - 0.1) + k * 0.8 * w; out.set(H[0] + X * m, H[1] + 0.2 + Y * m - 0.75, H[2] + Z * m); return true;
  }
  private data!: Float32Array;
  /** 0 as they lie; 1 本, 2 枚, 3 杯, 4 匹 */
  mode(n: number, k: number): void { this.u.uK.value[2] = n; this.u.uK.value[3] = k; }
  fly(t: number, over: boolean): void { this.u.uK.value[0] = t; this.u.uK.value[1] = over ? 1 : 0; }
  set visible(on: boolean) { this.mesh.visible = on; }
}
export { depthMaterial, INK };
