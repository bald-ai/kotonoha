/**
 * a3c: hundreds of lost umbrellas. One shape, one draw call; where each of them is, how far it is open and how it beats is worked out in the vertex shader from one
 * clock. Closed they lie in the cupboard, wall to wall. Counted as birds they open, one, then the next, go twice round the hall and out through the skylight, and
 * then they cross the moon.
 *
 *   uK.x  seconds of the flight (0 = lying there)       uK.y  which picture: 0 the hall, 1 over the roof       uK.z  another way of lying there (本 枚 杯 匹)       uK.w  how strong that is
 *   uO    the clearing in the swarm (x, y, radius): nobody flies in front of her while she reaches for the rabbit. The others make room, and stand round her like a wreath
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
/**
 * The way over the roof, drawn like a brush stroke: up out of the hatch behind the two who lean out of it, large past the front of the picture, round on the right, and small across the moon and away to
 * the upper left. In groups of eight, each a wedge like cranes. (Sketched on paper first: three curves, where each ends 0..1, seconds for all of it, seconds between groups.)
 */
const LEGS: V3[][] = [[[H[0] + 0.1, H[1] - 0.2, H[2] - 1.2], [-7.3, 21.5, -9.5], [-3, 15.2, 9], [5.5, 15.6, 9]], [[5.5, 15.6, 9], [14.5, 16.1, 9], [33, 23, -40], [13, 26.5, -52]], [[13, 26.5, -52], [-3, 29.3, -61.6], [-20, 29, -66], [-46, 47, -68]]], END = [0.18, 0.47, 1], LONG = 19, GAP = 0.40;
const v3 = (p: V3): string => `vec3(${p.map((x) => x.toFixed(2)).join(', ')})`;
/** ibro: x order of taking off 0..1, y side/lane -1..1, z height/lane 0..1, w stripes. The canopy is made of (uv.x = 0 stick .. 1 rim, uv.y = rib). */
const DECL = /* glsl */ `
in vec4 ibro; uniform vec4 uK, uO;
const float TAU2 = 6.2831853;
vec2 rot2(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
/** Where it hangs in the cupboard: by its handle. Twenty big ones in front, as tall as the cupboard; behind them the others, two rows, three deep. */
vec3 lies(vec4 b, float i) { if (i < 19.5) return vec3(${(K.x0 + 0.42).toFixed(2)} + i * .519 + .06 * b.y, ${(K.y1 - 0.16).toFixed(2)}, ${(K.z - 0.02).toFixed(2)}); float j = i - 20., row = mod(j, 2.), deep = mod(floor(j * .5), 3.), col = floor(j / 6.); return vec3(${(K.x0 + 0.30).toFixed(2)} + (col + .33 * deep + .10 * b.y) * .171, ${(K.y0 + 1.16).toFixed(2)} + row * 1.12, ${(K.z - 0.40).toFixed(2)} + deep * .10); }
float big(float i) { return i < 19.5 ? 2.35 : 1.15; }
/** The hall: out of the cupboard, round the stove, up and out. t = seconds since it took off. */
vec3 hallWay(vec4 b, float i, float t) {
  vec3 a = lies(b, i); float u = clamp(t / 6.2, 0., 1.), an = 1.9 + b.y * .6 + u * 10.5 * (i - 2. * floor(i * .5) < .5 ? 1. : -1.), R = mix(5.6, 1.1, smoothstep(.45, 1., u)) * (.72 + .5 * b.z);
  vec3 c = vec3(sin(an) * R, mix(8.4, 2.6 + 3.4 * b.z, smoothstep(0., .38, u)) + 9.8 * smoothstep(.42, 1., u), ${S[2].toFixed(2)} + cos(an) * R * .34 + .9);
  vec3 p = mix(a + vec3(0., 0., 1.6 * min(t, 1.)), c, smoothstep(.0, .22, u)); p.x *= 1. - smoothstep(.75, 1., u) * .55; p.y += 6. * max(0., t - 6.2);
  { vec2 o = p.xy - uO.xy; float l = max(length(o), .02); p.xy = uO.xy + o / l * sqrt(l * l + uO.z * uO.z); } return p;
}
/** Over the roof. t = seconds since its group left the hatch. */
vec3 bz(vec3 a, vec3 b, vec3 c, vec3 d, float u) { float v = 1. - u; return v * v * v * a + 3. * v * v * u * b + 3. * v * u * u * c + u * u * u * d; }
vec3 way(float u) { return ${LEGS.map((l, i) => `${i < 2 ? `u < ${END[i].toFixed(3)} ? ` : ''}bz(${l.map(v3).join(', ')}, (u - ${(i ? END[i - 1] : 0).toFixed(3)}) / ${(END[i] - (i ? END[i - 1] : 0)).toFixed(3)})${i < 2 ? ' : ' : ''}`).join('')}; }
vec3 moonWay(vec4 b, float i, float t) {
  float u = clamp(t / ${LONG.toFixed(1)}, 0., 1.), g = floor(i / 8.), k = i - g * 8. - 3.5, far = smoothstep(.20, .52, u), w = smoothstep(0., .12, u), lane = sin(g * 2.4), high = cos(g * 1.7);
  vec3 c = way(u), d = way(min(u + .01, 1.001)) - c; vec2 n = vec2(-d.y, d.x) / max(length(d.xy), 1e-4);
  return c + vec3(n * (k * (.85 + .75 * far) + lane * (.9 + 6.2 * far)) * w + vec2(0., .6 * high * (.5 + 1.7 * far) * w + .18 * b.y), (high * 3. + k * .3) * w);
}
float leaves(vec4 b, float i, float T) { float g = floor(i / 8.); return T + 3. - g * ${GAP.toFixed(2)} - abs(i - g * 8. - 3.5) * .23 - b.z * .12; }`;
const VERT = /* glsl */ `
{ float i = float(gl_InstanceID), t = uK.y < .5 ? uK.x - ibro.x * 8.5 : leaves(ibro, i, uK.x); bool up = uK.x > 0. && t > 0.; float ph = ibro.x * 40. + i;
  float beat = .5 + .5 * sin(uTime * (5.2 + 1.6 * ibro.z) + ph * 6.), open = up ? smoothstep(0., .45, t) * (.80 + .20 * beat) : 0.; float mode = uK.z, m = up || uK.y > .5 ? 0. : uK.w;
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
    float tt = t, e = .12; vec3 a0 = uK.y < .5 ? hallWay(ibro, i, tt) : moonWay(ibro, i, tt), a1 = uK.y < .5 ? hallWay(ibro, i, tt + e) : moonWay(ibro, i, tt + e); at = a0; vec3 v = (a1 - a0) / e; at.y += .12 * sin(uTime * 5.2 + ph * 6.);
    { float tip = 3.14159 * (1. - smoothstep(0., .5, t)) * step(uK.y, .5); q.y -= .5; q.xy = rot2(q.xy, tip); nn.xy = rot2(nn.xy, tip); q.y -= .05; } float bank = clamp(-v.x * .055, -.5, .5) + .16 * sin(uTime * 1.7 + ph); q.xy = rot2(q.xy, bank); nn.xy = rot2(nn.xy, bank); q.yz = rot2(q.yz, .25 * sin(uTime * 1.3 + ph * 2.)); q.xz = rot2(q.xz, ph + uTime * .3); nn.xz = rot2(nn.xz, ph + uTime * .3);
    size = uK.y < .5 ? mix(big(i), 1.30 + .45 * ibro.z, smoothstep(.1, 1.2, t)) * smoothstep(6.9, 6.3, t) : 2.3 * smoothstep(0., .8, t) * (.65 + .45 * ibro.z) * (1. + .25 * smoothstep(4., 10., t)) * step(t, 18.9);
    if (uK.y > .5) size *= 1. - uK.w * smoothstep(-26., -44., at.z); // the sky in front of the moon clears: somebody comes home (clear())
    if (uK.y > .5) weight *= mix(1.1, .55, smoothstep(45., 100., distance(at, uEye)));
  }
  wp = at + q * size * .82; n = normalize(nn); }`;
const FRAG_COL = /* glsl */ `if (vUv.x >= 0.  && vAux.y < .002) { float st = vBro.w, r = vUv.x, a = vUv.y; if (st > .5 && st < 1.5) C = mix(C, vec3(.98, .95, .88), step(.5, fract(r * 2.5))); else if (st > 1.5 && st < 2.5) C = mix(C, vec3(.98, .95, .88), step(.5, fract(a * .5))); else if (st > 2.5 && st < 3.5) C = mix(C, vec3(.98, .95, .88), step(.80, r)); else if (st > 3.5) { vec2 q = vec2(fract(a) - .5, (r - .62) * 2.2); C = mix(C, vec3(.42, .62, .33), step(length(q * vec2(1., 1.3)), .28)); C = mix(C, vec3(.98), step(length(vec2(abs(q.x) - .13, q.y - .20)), .10)); C = mix(C, vec3(.08), step(length(vec2(abs(q.x) - .13, q.y - .20)), .05)); } } vBroC = C;`;

export class Umbrellas {
  readonly u = { uK: { value: new Float32Array([0, 0, 0, 0]) }, uO: { value: new Float32Array([0, 0, 0, 0]) } };
  readonly mesh: InstancedMesh;
  constructor(ctx: SceneCtx) {
    const g = new Geo(240); g.paint({ kind: 'cloth', word: CH_ALWAYS, line: 'normal', color: '#ffffff' });
    // canopy: apex to rim in four rings, uv says where; then the stick and its hook (uv.x = -1)
    const id = g.newId(); for (const up of [1, -1]) { const s = g.begin({ id }); const rows = [0, 0.55, 1], cols = RIBS * 2; const ix: number[][] = rows.map((q) => Array.from({ length: cols + 1 }, (_, k) => { const a = (k / cols) * Math.PI * 2; return g.v(Math.sin(a) * q * 0.5, 0.92 - 0.26 * q * q, Math.cos(a) * q * 0.5, q, (k / cols) * RIBS); })); for (let i = 0; i < 2; i++) for (let k = 0; k < cols; k++) { const a = ix[i][k], b = ix[i][k + 1], c = ix[i + 1][k + 1], d = ix[i + 1][k]; if (up > 0) { if (i) g.q(a, d, c, b); else g.t(a, d, c); } else if (i) g.q(a, b, c, d); else g.t(a, c, d); } g.end(s); }
    const st = g.nv; g.rod([0, 0.10, 0], [0, 0.99, 0], 0.013, { color: '#8a5c3c', sides: 4, caps: false, line: 'thin' }); g.tube([[0, 0.11, 0], [0.03, 0.01, 0], [0.09, 0.01, 0], [0.105, 0.07, 0]], 0.016, { color: '#8a5c3c', sides: 4, caps: false, line: 'thin' }); g.quad([0.03, 0.10, 0.02], [0.13, 0.08, 0.02], [0.13, 0.14, 0.02], [0.03, 0.16, 0.02], { color: '#f7efdc', kind: 'paper', double: true, line: 'thin' }); for (let v = st; v < g.nv; v++) { g.uvs[v * 2] = -1; g.uvs[v * 2 + 1] = 0; }
    const r = rng(5), hues = [Q.vermilion, Q.persimmon, Q.ginkgo, Q.vermilion, Q.azurite, Q.gofun, Q.persimmon, Q.malachite, Q.ginkgo, Q.peony, Q.azuritePale, Q.wisteria, Q.gentian], list: Placement[] = Array.from({ length: N_UMB }, () => ({ at: [0, 9, -4] as V3, word: 63 }));
    const o = { inst: true, head: HEAD, uniforms: this.u, vert: VERT.replace('wp = at', 'vBro = vec4(uK.y, up ? 1. : 0., 0., ibro.w); wp = at'), surface: FRAG_COL, frag: 'if (vUv.x >= 0.) { C = mix(C, shine(vBroC, N, W), .72); shadeOf *= .35; if (vBro.x > .5) { C = shine(vBroC * (.98 + .24 * N.y + .10 * nz.r), N, W); shadeOf = 0.; tone *= .3; fog *= .35; } }' }, m = worldMaterial(o); ctx.own(perStage(m, HEAD, `out vec4 vBro;${DECL}`, 'in vec4 vBro; vec3 vBroC;'));
    this.mesh = ctx.instances(g, list, { material: m, shadow: false }); const b = new Float32Array(N_UMB * 4), hue = new Float32Array(N_UMB * 3); void hue;
    for (let i = 0; i < N_UMB; i++) { const first = i < 3 ? i * 0.055 : 0.16 + 0.84 * Math.pow(i / N_UMB, 0.8); b[i * 4] = first; b[i * 4 + 1] = r() * 2 - 1; b[i * 4 + 2] = r(); b[i * 4 + 3] = i === 7 || i === 120 ? 4 : r() < 0.45 ? 0 : 1 + Math.floor(r() * 3); }
    this.data = b; this.mesh.geometry.setAttribute('ibro', new InstancedBufferAttribute(b, 4)); this.mesh.frustumCulled = false; this.paint(hues, r);
  }
  /** Every umbrella its colour: it travels in the instance matrix, whose place nobody uses here. */
  private paint(hues: readonly string[], r: () => number): void { const a = this.mesh.instanceMatrix.array as Float32Array; for (let i = 0; i < N_UMB; i++) { const c = rgb(hues[Math.floor(r() * hues.length)]); a[i * 16 + 12] = c[0]; a[i * 16 + 13] = c[1]; a[i * 16 + 14] = c[2]; } this.mesh.instanceMatrix.needsUpdate = true; }
  /** The same way as in the shader, for whatever hangs on umbrella i: its handle, T seconds into the picture over the roof. False: it has not taken off yet, or is gone. */
  moonPath(i: number, T: number, out: { set(x: number, y: number, z: number): unknown }): boolean {
    const g = Math.floor(i / 8), k = i - g * 8 - 3.5, by = this.data[i * 4 + 1], bz = this.data[i * 4 + 2], t = T + 3 - g * GAP - Math.abs(k) * 0.23 - bz * 0.12; if (t <= 0 || t > LONG - 0.1) return false; const u = t / LONG;
    way(u, A); way(Math.min(u + 0.01, 1.001), B); const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.max(1e-4, Math.hypot(dx, dy)), far = smooth(0.20, 0.52, u), w = smooth(0, 0.12, u), high = Math.cos(g * 1.7), side = (k * (0.85 + 0.75 * far) + Math.sin(g * 2.4) * (0.9 + 6.2 * far)) * w;
    out.set(A[0] - (dy / l) * side, A[1] + (dx / l) * side + 0.6 * high * (0.5 + 1.7 * far) * w + 0.18 * by - 1.02 * (0.65 + 0.45 * bz) * (1 + 0.25 * smooth(4, 10, t)), A[2] + (high * 3 + k * 0.3) * w); return true;
  }
  private data!: Float32Array;
  /** 0 as they lie; 1 本, 2 枚, 3 杯, 4 匹 */
  mode(n: number, k: number): void { this.u.uK.value[2] = n; this.u.uK.value[3] = k; }
  /** Over the roof: 1 = whoever is as far away as the moon has flown on. */
  clear(k: number): void { this.u.uK.value[3] = k; }
  /** The clearing in the swarm: where, and how wide (0 = none). */
  room(x: number, y: number, r: number): void { const o = this.u.uO.value; o[0] = x; o[1] = y; o[2] = r; }
  fly(t: number, over: boolean): void { this.u.uK.value[0] = t; this.u.uK.value[1] = over ? 1 : 0; }
  set visible(on: boolean) { this.mesh.visible = on; }
}
const A: [number, number, number] = [0, 0, 0], B: [number, number, number] = [0, 0, 0];
const smooth = (a: number, b: number, x: number): number => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
function way(u: number, out: [number, number, number]): void { const n = u < END[0] ? 0 : u < END[1] ? 1 : 2, a = n ? END[n - 1] : 0, q = (u - a) / (END[n] - a), v = 1 - q, L = LEGS[n]; for (let c = 0; c < 3; c++) out[c] = v * v * v * L[0][c] + 3 * v * v * q * L[1][c] + 3 * v * q * q * L[2][c] + q * q * q * L[3][c]; }
export { depthMaterial, INK };
