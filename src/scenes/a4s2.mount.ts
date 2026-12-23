/**
 * IV-2, the hill that is the mountain. One mesh with two shapes: a molehill with three humps (the sign 山, lying about) and the real thing, thirty-two metres,
 * three summits. uHill blends them, so every word of the stone is only four numbers. The moon can sit inside: light comes out of every crack and cave.
 */
import { BufferAttribute, BufferGeometry, Vector4, type IUniform } from 'three';
import { KIND, LINE, TAU, clamp, curve, fbm2, lerp, mix, noise2, noise3, rgb, rng, smoothstep, type V3 } from '../kit/geo';
import { PIGMENT as P } from '../core/look-palette';
import type { Nature } from '../kit/nature';
import { GROUP, LGeo, lampMaterial } from './a4s2.light';
import { HILL, LEDGE, MOUNT, PEAK } from './a4s2.plan';

export const M = {
  /** width, height, depth of the low shape, and how far it has become the mountain (0..1) */
  uHill: { value: new Vector4(MOUNT['低'].rx, MOUNT['低'].h, MOUNT['低'].rz, 0) },
  /** x: lifted by this much (hat on a ball) y: light from inside 0..1  z: volcano 0..1  w: snores */
  uInner: { value: new Vector4(0, 0, 0, 0) },
} satisfies Record<string, IUniform>;

/** Height of the low shape, 0..1, at x, z in -1..1: three humps, the middle one highest. */
export const humps = (x: number, z: number): number => {
  const r2 = x * x + z * z, rim = Math.max(0, 1 - r2 * r2), q = (c: number, w: number, d: number) => Math.exp(-(((x - c) / w) ** 2) - (z / d) ** 2);
  return rim * Math.min(1.02, 0.42 * (1 - r2) + 0.60 * q(0, 0.23, 0.55) + 0.40 * q(-0.58, 0.16, 0.42) + 0.42 * q(0.57, 0.17, 0.42));
};
const FOOT = (a: number): number => { const c = Math.cos(a), s = Math.sin(a), rx = c > 0 ? 12 : 10.5, rz = s > 0 ? 6.4 : 15; return 1 / Math.hypot(c / rx, s / rz); };
const BROW = (a: number): number => { const c = Math.cos(a), s = Math.sin(a), rx = c > 0 ? 4.5 : 2.0, rz = s > 0 ? 4.1 : 1.3; return 1 / Math.pow(Math.pow(Math.abs(c) / rx, 3) + Math.pow(Math.abs(s) / rz, 3), 1 / 3); };
const PEAKS: readonly (readonly [number, number, number, number])[] = [[-5.9, 1.6, 15.2, 4.6], [6.9, 1.9, 18.0, 4.9], [-3.4, 2.9, 7.5, 3.2], [3.6, 4.2, 9.5, 3.0]];
/** The mountain itself, metres from the middle of the hill. t 0 = summit .. 1 = foot, a = angle (0 right, PI / 2 towards the viewer). */
export function peakAt(t: number, a: number): V3 {
  const B = BROW(a), F = FOOT(a), k = 0.16; let rho: number, y: number;
  if (t < k) { rho = (B * t) / k; y = PEAK - 1; } else {
    const u = (t - k) / (1 - k), rib = 0.10 * Math.sin(a * 5 + 1) + 0.11 * Math.sin(a * 9 + 3 + u * 2) + 0.05 * Math.sin(a * 17 + u * 3);
    rho = B + (F - B) * Math.pow(u, 1.08) * (1 + rib * smoothstep(0, 0.25, u) * (1 - 0.6 * u)); y = (PEAK - 1) * Math.pow(1 - u, 1.42) * (1 + 0.05 * Math.sin(a * 7 + u * 9) * (1 - u));
  }
  const x = Math.cos(a) * rho, z = Math.sin(a) * rho;
  for (const [px, pz, h, w] of PEAKS) { const d = Math.hypot((x - px) / w, (z - pz) / (w * 0.8)), q = h * Math.pow(Math.max(0, 1 - d), 1.25) * (1 + 0.08 * Math.sin(a * 23)); if (q > y) y = q; }
  return [x, y + (t > k && t < 0.98 ? 0.55 * noise3(x * 0.55, y * 0.3, z * 0.55, 5) : 0), z];
}
/** Local height of the ground she stands on while the hill has these numbers. */
export function hillY(x: number, z: number, h: { rx: number; h: number; rz: number; k: number }): number {
  const dx = x - HILL[0], dz = z - HILL[1], lo = Math.hypot(dx / h.rx, dz / h.rz) < 1 ? h.h * humps(dx / h.rx, dz / h.rz) : 0;
  const on = x > LEDGE.x0 - 0.6 && x < LEDGE.x1 + 0.6 && z > LEDGE.z0 - 0.8 && z < LEDGE.z1 + 0.5 ? LEDGE.y : (PEAK - 1) * Math.pow(Math.max(0, 1 - Math.hypot(dx / (dx > 0 ? 12 : 10.5), dz / 6.4)), 1.42);
  return lerp(lo, on, h.k);
}

export function mountainGeometry(ch: number): BufferGeometry {
  const R = 40, N = 104, n = (R + 1) * (N + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), hi = new Float32Array(n * 4), hn = new Float32Array(n * 3), col = new Uint8Array(n * 4), aux = new Uint8Array(n * 4), uv = new Float32Array(n * 2), at = new Float32Array(n * 4), idx: number[] = [];
  const lowP = (t: number, a: number): V3 => { const x = Math.cos(a) * t, z = Math.sin(a) * t; return [x, humps(x, z), z]; };
  const normal = (f: (t: number, a: number) => V3, t: number, a: number, s: V3): V3 => { const e = 0.006, p = f(Math.min(1, t + e), a), q = f(Math.max(0, t - e), a), r = f(Math.max(0.02, t), a + 0.02), u = f(Math.max(0.02, t), a - 0.02); const A: V3 = [(p[0] - q[0]) * s[0], (p[1] - q[1]) * s[1], (p[2] - q[2]) * s[2]], B: V3 = [(r[0] - u[0]) * s[0], (r[1] - u[1]) * s[1], (r[2] - u[2]) * s[2]]; const c: V3 = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...c) || 1, w = c[1] < 0 ? -1 : 1; return [(c[0] / l) * w, (c[1] / l) * w, (c[2] / l) * w]; };
  const rock = rgb('#6f8fa0'), deep = rgb('#33538a'), moss = rgb('#7f9f8d');
  for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) {
    const v = i * (N + 1) + j, t = Math.pow(i / R, 0.86), a = (j / N) * TAU, p = lowP(t, a), h = peakAt(t, a), m = normal(lowP, t, a, [5.2, 1.2, 2.7]), q = normal(peakAt, t, a, [1, 1, 1]);
    pos.set(p, v * 3); nor.set(m, v * 3); hi.set([...h, t], v * 4); hn.set(q, v * 3); uv.set([j / N, h[1] / PEAK], v * 2);
    const side = q[0] > 0 ? 1 : 0, c = mix(mix(moss, rock, smoothstep(2, 12, h[1])), deep, 0.35 + 0.4 * side * smoothstep(3, 14, h[1])); col.set([c[0] * 255, c[1] * 255, c[2] * 255, 255 * lerp(0.62, 1, smoothstep(0, 0.10, 1 - t))], v * 4);
    aux.set([ch + (LINE.normal << 6), 0, KIND.rock, 200], v * 4); at.set([0, 0, 0, GROUP.east], v * 4);
    if (i < R && j < N) { const b = v + N + 1; idx.push(v, v + 1, b, v + 1, b + 1, b); }
  }
  const g = new BufferGeometry(); const put = (name: string, x: Float32Array | Uint8Array, k: number, norm = false) => g.setAttribute(name, new BufferAttribute(x, k, norm));
  put('position', pos, 3); put('normal', nor, 3); put('color', col, 4, true); put('aux', aux, 4); put('uv', uv, 2); put('aT', at, 4); put('aHi', hi, 4); put('aHn', hn, 3);
  g.setIndex(new BufferAttribute(new Uint16Array(idx), 1));
  return g;
}
/** Caves and cracks, given on the face of the mountain (metres from its middle): x, y, half width. */
const HOLES: readonly V3[] = [[0.6, 24.6, 0.55], [-1.9, 19.4, 0.8], [2.4, 17.2, 0.62], [-0.2, 12.9, 1.05], [5.6, 11.2, 0.7], [-5.4, 9.4, 0.75], [2.9, 7.0, 0.9], [-3.0, 4.6, 0.85], [7.6, 5.2, 0.7], [-7.6, 3.0, 0.55], [0.4, 2.6, 0.8], [9.6, 2.1, 0.45]];
const HILL_AT = `vec3(${HILL[0].toFixed(3)}, 0., ${HILL[1].toFixed(3)})`;
export const mountainMaterial = () => lampMaterial({
  uniforms: M, head: 'uniform vec4 uHill; uniform vec4 uInner;', vhead: 'in vec4 aHi; in vec3 aHn; out vec4 vHi;', fhead: 'in vec4 vHi;\n' + /* glsl */ `
float holes(vec2 p) { float d = 9.; ${HOLES.map(([x, y, r]) => `{ vec2 q = (p - vec2(${x.toFixed(2)}, ${y.toFixed(2)})) / vec2(${r.toFixed(2)}, ${(r * 1.45).toFixed(2)}); q.y *= q.y > 0. ? 1. : .62; d = min(d, (length(q) - 1.) * ${r.toFixed(2)}); }`).join(' ')} return d; }`,
  vert: /* glsl */ `
  { float k = uHill.w, br = 1. + .035 * sin(uInner.w) * step(.001, uInner.w); vec3 lo = position * vec3(uHill.x, uHill.y * br, uHill.z), hi = aHi.xyz, lp = mix(lo, hi, k) + vec3(0., uInner.x, 0.) + ${HILL_AT};
    wp = (modelMatrix * vec4(lp, 1.)).xyz; vec3 nl = normalize(normal * vec3(5.2, 1.2, 2.7) / max(vec3(uHill.x, uHill.y, uHill.z), .01)); n = normalize(mat3(modelMatrix) * normalize(mix(nl, aHn, k))); vHi = vec4(aHi.xyz, k); }`,
  surface: /* glsl */ `
  float inHole = 0., crack = 0., rimH = 0.;
  { float k = vHi.w; vec4 cn = texture(uNoise, vHi.xy * vec2(.060, .034) + vHi.z * .021 + .4), c2 = texture(uNoise, vHi.xy * vec2(.16, .085) + .13); float w = abs(cn.r + .35 * (c2.g - .5) - .5);
    crack = smoothstep(mix(.030, .020, k), .004, w) * smoothstep(.36, .56, c2.r) * smoothstep(1.2, 4., vHi.y); float d = holes(vHi.xy + (c2.rg - .5) * vec2(.8, .6)); inHole = vHi.z > 0. ? smoothstep(.07, -.05, d) : 0.; rimH = vHi.z > 0. ? smoothstep(.5, .0, d) * (1. - inHole) : 0.;
    float white = smoothstep(.50, .72, vHi.y / 32. + (cn.g - .5) * .5 + .22 * N.y) * smoothstep(.02, .30, N.y + .2 * (c2.b - .3)) * k; C = mix(C, vec3(.95, .97, 1.), white * .85); C = mix(C, C * vec3(.55, .58, .66), max(inHole, crack * .6)); ao *= 1. - .5 * max(inHole, crack * .8); }`,
  frag: /* glsl */ `
  { float open = max(inHole, crack * .85), g = uInner.y, breath = .92 + .08 * sin(uTime * .9 + vHi.y * .3); vec3 kl = max(mix(uKey, uAmb, shadeOf), vec3(.06));
    float halo = rimH * .55 + smoothstep(.12, .0, abs(crack - .5)) * .10; vec3 warm = mix(vec3(1., .93, .74), vec3(1., .30, .08), uInner.z);
    C = mix(C, warm * mix(2.6, 1., uBeam.y) / kl, clamp((open + halo * .5) * max(g, uInner.z) * breath, 0., 1.)); tone *= 1. - .9 * open * max(g, uInner.z);
    C += warm * (.10 + .20 * nz.g) * max(g, uInner.z) * (1. - uBeam.y) * smoothstep(.2, .9, nf.r) / max(kl.b, .1) * .5; }`,
});

/** The shoulder under the summit: rock, old snow, a pine that has held on for a long time, and the place where the last stone stands. */
export function buildSummit(g: LGeo, n: Nature, ch: { stone: number; ground: number; tree: number }): void {
  const y = LEDGE.y, r = rng(17), cx = (LEDGE.x0 + LEDGE.x1) / 2, cz = (LEDGE.z0 + LEDGE.z1) / 2, w = (LEDGE.x1 - LEDGE.x0) / 2 + 0.55, d = (LEDGE.z1 - LEDGE.z0) / 2 + 0.5;
  g.on(GROUP.cap, () => {
    // blocks of rock that carry the snow
    for (let i = 0; i < 17; i++) { const a = -0.35 + (i / 16) * (Math.PI + 0.7), x = cx + Math.cos(a) * w * (0.98 + 0.08 * r()), z = cz + Math.sin(a) * d * (0.96 + 0.10 * r()), s = r.range(0.55, 0.95), h = r.range(1.6, 3.4); g.lathe([[s * 0.55, -h], [s * 0.95, -h * 0.55], [s, -0.35], [s * 0.86, -0.04], [0, 0.0]], { sides: 7, color: mix('#5d6673', '#3f4754', r()), kind: 'rock', word: ch.stone }).scale(1.1, 1, 0.85).noise(0.2, 1.3, i).smooth(24).rotY(r() * 3).move(x, y - 0.02 - 0.10 * r(), z).shade(0.5, 1); }
    g.sheet(26, 14, (u, v) => { const x = (u - 0.5) * 2, z = (v - 0.5) * 2, q = Math.pow(Math.min(1, Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(z), 4)), 0.25), e = smoothstep(0.80, 1, q), a = Math.atan2(z, x), wob = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11); return [cx + x * w * wob, y + 0.06 + 0.05 * noise2(x * 3 + 4, z * 2) - 0.42 * e * e + 0.03 * Math.sin(x * 7), cz + z * d * wob]; }, { color: '#f1f4f8', kind: 'snow', word: ch.ground, line: 'normal' }).flip();
    // the tip: where the last stone grows out of the mountain
    g.group(() => { for (const [dx, dz, s, h] of [[0, 0, 1.15, 1.15], [-0.95, 0.1, 0.8, 0.62], [0.85, -0.2, 0.75, 0.5], [0.2, 0.62, 0.7, 0.28], [-1.5, 0.4, 0.55, 0.34]] as const) g.lathe([[s, -0.8], [s * 0.98, h * 0.3], [s * 0.72, h * 0.8], [s * 0.4, h], [0, h]], { sides: 8, color: '#56606d', kind: 'rock', word: ch.stone }).noise(0.16, 1.5, dx * 9).smooth(24).move(HILL[0] + dx, y, HILL[1] - 0.75 + dz).shade(0.6, 1); }, { oneId: true });
  });
  void n; void fbm2; void curve; void clamp; void P; void ch.tree;
}
/** The way on: flat stones that come up out of the clouds when both sentences are true. The last one carries a little post with an arrow of cloth. */
export const PATH: readonly V3[] = [[10.15, LEDGE.y - 0.06, -0.85], [11.35, LEDGE.y - 0.12, -1.15], [12.6, LEDGE.y - 0.05, -0.75], [13.9, LEDGE.y + 0.02, -1.25], [15.2, LEDGE.y + 0.12, -0.9]];
export function buildPath(g: LGeo, ch: { stone: number; ground: number }): void {
  const r = rng(23);
  g.on(GROUP.path, () => { for (const [i, [x, y, z]] of PATH.entries()) g.group(() => {
    const s = 0.52 + 0.08 * r(); g.lathe([[s * 0.18, -0.9], [s * 0.62, -0.42], [s * 0.98, -0.12], [s, -0.02], [s * 0.9, 0.03], [0, 0.04]], { sides: 9, color: '#646d79', kind: 'rock', word: ch.stone }).noise(0.08, 2, i).smooth(24).move(x, y, z).shade(0.5, 1);
    g.lathe([[s * 0.86, 0.0], [s * 0.78, 0.075], [s * 0.4, 0.10], [0, 0.105]], { sides: 14, color: '#f3f6fa', kind: 'snow', word: ch.ground }).move(x, y + 0.02, z);
  }, { line: 'use' }); });
}
