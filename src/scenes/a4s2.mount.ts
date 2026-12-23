/**
 * IV-2, the hill that is the mountain. Two shapes: a molehill with three humps (the sign 山, lying about), one mesh whose size is four numbers, and the real
 * thing, forty metres, three summits, that comes up through it and carries whoever stands there. The moon can sit inside either of them: light comes out of
 * every crack and cave.
 */
import { BufferAttribute, BufferGeometry, Vector4, type IUniform } from 'three';
import { KIND, LINE, TAU, clamp, curve, len2, lerp, mix, noise2, noise3, rgb, rng, smoothstep, type V2, type V3 } from '../kit/geo';
import { PIGMENT as P } from '../core/look-palette';
import { GROUP, LGeo, lampMaterial } from './a4s2.light';
import { HILL, LEDGE, MOUNT, PEAK, STONES, T_UP } from './a4s2.plan';

export const M = {
  /** width, height, depth of the hill, and how far the mountain has come up (0..1) */
  uHill: { value: new Vector4(MOUNT['低'].rx, MOUNT['低'].h, MOUNT['低'].rz, 0) },
  /** x: lifted by this much (hat on a ball) y: light from inside 0..1  z: volcano 0..1  w: snores */
  uInner: { value: new Vector4(0, 0, 0, 0) },
} satisfies Record<string, IUniform>;

/** Height of the low shape, 0..1, at x, z in -1..1: three humps, the middle one highest. */
export const humps = (x: number, z: number): number => {
  const r2 = x * x + z * z, rim = Math.max(0, 1 - r2 * r2), q = (c: number, w: number, d: number) => Math.exp(-(((x - c) / w) ** 2) - (z / d) ** 2);
  return rim * Math.min(1.02, 0.24 * (1 - r2) + 0.78 * q(0, 0.19, 0.62) + 0.54 * q(-0.58, 0.145, 0.46) + 0.57 * q(0.57, 0.15, 0.46));
};
/** Local height of the ground she stands on while the hill has these numbers. */
export function hillY(x: number, z: number, h: { rx: number; h: number; rz: number; k: number }): number {
  const dx = x - HILL[0], dz = z - HILL[1], lo = len2(dx / h.rx, dz / h.rz) < 1 ? h.h * humps(dx / h.rx, dz / h.rz) : 0;
  const on = x > LEDGE.x0 - 0.6 && x < LEDGE.x1 + 0.6 && z > LEDGE.z0 - 0.8 && z < LEDGE.z1 + 0.5 ? LEDGE.y : 0;
  return lerp(lo, on, h.k);
}

export function hillGeometry(ch: number): BufferGeometry {
  const R = 26, N = 84, n = (R + 1) * (N + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Uint8Array(n * 4), aux = new Uint8Array(n * 4), uv = new Float32Array(n * 2), at = new Float32Array(n * 4), idx: number[] = [];
  const lowP = (t: number, a: number): V3 => { const x = Math.cos(a) * t, z = Math.sin(a) * t; return [x, humps(x, z), z]; };
  const normal = (t: number, a: number): V3 => { const x = Math.cos(a) * t, z = Math.sin(a) * t, e = 0.012, dx = (humps(x + e, z) - humps(x - e, z)) / (2 * e) * (1.6 / 5.0), dz = (humps(x, z + e) - humps(x, z - e)) / (2 * e) * (1.6 / 3.3), l = Math.hypot(dx, 1, dz); return [-dx / l, 1 / l, -dz / l]; };
  const rock = rgb('#5d6f78'), moss = rgb('#4b6656');
  for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) {
    const v = i * (N + 1) + j, t = Math.pow(i / R, 0.9), a = (j / N) * TAU, p = lowP(t, a); pos.set(p, v * 3); nor.set(normal(t, a), v * 3); uv.set([t, 0], v * 2);
    const c = mix(moss, rock, clamp(p[1] * 1.2, 0, 1)); col.set([c[0] * 255, c[1] * 255, c[2] * 255, 255 * lerp(0.55, 1, smoothstep(0, 0.4, p[1]))], v * 4);
    aux.set([ch + (LINE.normal << 6), 0, KIND.rock, 200], v * 4); at.set([0, 0, 0, GROUP.east], v * 4);
    if (i < R && j < N) { const b = v + N + 1; idx.push(v, v + 1, b, v + 1, b + 1, b); }
  }
  const g = new BufferGeometry(), put = (name: string, x: Float32Array | Uint8Array, k: number, norm = false) => g.setAttribute(name, new BufferAttribute(x, k, norm));
  put('position', pos, 3); put('normal', nor, 3); put('color', col, 4, true); put('aux', aux, 4); put('uv', uv, 2); put('aT', at, 4); g.setIndex(new BufferAttribute(new Uint16Array(idx), 1));
  return g;
}

// ───────────────────────────────────────── light in the cracks

/** One crack: x, y, half width, and on. */
type Crack = readonly (readonly [number, number, number])[];
/** Cracks and caves of the mountain, metres from its middle, seen from the front. Left peak, right peak, upper and lower half of the middle. */
const LEFT: readonly Crack[] = [[[-23.6, 18.8, 0.03], [-24.3, 15.8, 0.16], [-22.8, 13.0, 0.20], [-23.9, 10.0, 0.52], [-22.2, 6.8, 0.18], [-23.4, 2.6, 0.36]], [[-19.4, 11.8, 0.03], [-20.2, 9.0, 0.18], [-18.9, 6.0, 0.10]], [[-28.6, 7.0, 0.03], [-27.4, 4.6, 0.20], [-28.8, 1.6, 0.08]]];
const RIGHT: readonly Crack[] = [[[25.0, 24.0, 0.03], [24.2, 20.8, 0.16], [25.8, 17.4, 0.21], [24.5, 13.8, 0.56], [26.4, 10.4, 0.18], [24.8, 6.0, 0.42]], [[19.6, 13.0, 0.03], [18.7, 10.0, 0.20], [19.9, 6.6, 0.10]], [[30.2, 10.0, 0.03], [29.3, 7.0, 0.20], [30.8, 3.8, 0.08]]];
const HIGH: readonly Crack[] = [[[1.7, 37.4, 0.02], [0.4, 34.8, 0.12], [2.1, 32.0, 0.17], [0.5, 28.8, 0.26], [2.7, 25.8, 0.28], [1.2, 22.4, 0.92], [3.3, 19.0, 0.22], [1.8, 15.4, 0.15]], [[0.5, 28.8, 0.15], [-2.4, 26.8, 0.14], [-3.8, 23.6, 0.42], [-6.4, 21.0, 0.15], [-7.2, 17.6, 0.04]], [[2.7, 25.8, 0.16], [5.8, 23.8, 0.16], [6.9, 20.6, 0.46], [9.6, 18.0, 0.12], [10.2, 15.0, 0.03]], [[-3.8, 23.6, 0.14], [-3.0, 20.2, 0.12], [-4.2, 17.0, 0.04]]];
const LOW: readonly Crack[] = [[[1.8, 15.4, 0.15], [0.0, 13.0, 0.22], [1.2, 9.4, 1.04], [-1.2, 6.0, 0.22], [0.6, 2.4, 0.60]], [[-6.8, 14.6, 0.03], [-8.6, 11.6, 0.20], [-7.2, 8.4, 0.70], [-10.2, 5.2, 0.18], [-9.0, 1.8, 0.50]], [[8.6, 13.4, 0.03], [7.4, 10.2, 0.52], [10.2, 7.0, 0.18], [8.8, 3.2, 0.66], [11.4, 0.6, 0.15]], [[-14.8, 10.4, 0.03], [-13.8, 7.0, 0.24], [-15.4, 3.6, 0.10]], [[15.0, 13.8, 0.03], [14.1, 10.4, 0.18], [15.7, 7.0, 0.30], [14.5, 3.0, 0.10]]];
/** The same in the hill, seen from above (-1..1 across, 0..1 towards the viewer). */
const SMALL: readonly Crack[] = [[[0.0, 0.08, 0.004], [-0.05, 0.28, 0.022], [0.04, 0.46, 0.030], [-0.02, 0.70, 0.044], [0.05, 0.90, 0.008]], [[-0.59, 0.06, 0.004], [-0.65, 0.26, 0.022], [-0.54, 0.46, 0.034], [-0.60, 0.66, 0.010]], [[0.57, 0.06, 0.004], [0.51, 0.28, 0.022], [0.62, 0.48, 0.034], [0.55, 0.68, 0.010]], [[-0.30, 0.22, 0.006], [-0.26, 0.46, 0.028], [-0.35, 0.74, 0.010]], [[0.29, 0.20, 0.006], [0.33, 0.44, 0.026], [0.23, 0.74, 0.012]], [[-0.04, 0.46, 0.012], [-0.16, 0.60, 0.020], [-0.14, 0.80, 0.006]]];
const f2 = (x: number): string => x.toFixed(3);
const cracks = (l: readonly Crack[]): string => l.map((c) => c.slice(1).map((b, i) => { const a = c[i]; return `d = min(d, sg(p, vec4(${f2(a[0])}, ${f2(a[1])}, ${f2(b[0])}, ${f2(b[1])}), vec2(${f2(a[2])}, ${f2(b[2])})));`; }).join(' ')).join('\n    ');
const SEG = 'float sg(vec2 p, vec4 s, vec2 w) { vec2 d = s.zw - s.xy; float t = clamp(dot(p - s.xy, d) / dot(d, d), 0., 1.); return length(p - s.xy - d * t) - mix(w.x, w.y, t); }';
/** Light that comes out: d = distance to the edge of the crack (negative inside), k = how wide one unit is. */
const GLOW = /* glsl */ `
vec3 inside(float d, float red) { float c = smoothstep(.0, -.55, d); return mix(mix(vec3(1., .69, .30), vec3(1., .95, .76), c), mix(vec3(.96, .18, .04), vec3(1., .72, .26), c * .9), red); }`;

const HILL_AT = `vec3(${HILL[0].toFixed(3)}, 0., ${HILL[1].toFixed(3)})`;
export const hillMaterial = () => lampMaterial({
  uniforms: M, head: 'uniform vec4 uHill; uniform vec4 uInner;', vhead: 'out vec4 vHi;', fhead: `in vec4 vHi; ${SEG} ${GLOW}`,
  vert: /* glsl */ `
  { float br = 1. + .035 * sin(uInner.w) * step(.001, uInner.w); vec3 lp = position * vec3(uHill.x, uHill.y * br, uHill.z) + vec3(0., uInner.x, 0.) + ${HILL_AT};
    wp = (modelMatrix * vec4(lp, 1.)).xyz; n = normalize(mat3(modelMatrix) * normalize(normal * vec3(5.0, 1.6, 3.3) / max(vec3(uHill.x, uHill.y, uHill.z), .01))); vHi = vec4(position, uHill.w); }`,
  surface: /* glsl */ `
  float white, rimW, seam = 9.; vec3 bare;
  { float h = vHi.y, r = vUv.x; vec2 p = vHi.xz + (nf.rg - .5) * .07 + (nz.rg - .5) * .05; if (uInner.y + uInner.z > 0. && vHi.z > -.1) { float d = 9.; ${cracks(SMALL)}
    seam = d * 5.; }
    rimW = smoothstep(.80, .97, r + (nf.g - .5) * .16 + (nz.r - .5) * .10); white = max(rimW, smoothstep(.60, .74, h + (nf.g - .5) * .22 + (nz.g - .5) * .14)); white = max(white, smoothstep(.62, .80, N.y + (nf.r - .5) * .5) * smoothstep(.30, .48, h) * .6);
    C *= .92 + .22 * nz.g; bare = C; }`,
  frag: /* glsl */ `
  { float open = smoothstep(.10, -.08, seam), g = max(uInner.y, uInner.z) * (1. - .88 * uBeam.y), breath = .94 + .06 * sin(uTime * .9 + vHi.x * 3.); vec3 kl = max(mix(uKey, uAmb, max(shadeOf, 0.)), vec3(.06));
    C = mix(bare * mix(vec3(1.), vec3(1.55, 1.40, 1.15), uBeam.y), vec3(.98, .99, 1.), white); tone = mix(max(tone, .50 + .20 * nz.r), tone * .55, white); line *= 1. - rimW;
    { vec2 q = vec2(vHi.x * 1.75, (vHi.y - .30) * 1.6); float lant = min(1., exp(-dot(q, q)) * (.75 + .5 * nz.g)) * g * (1. - uBeam.y); C = mix(C, mix(vec3(1., .56, .34), vec3(1., .20, .08), uInner.z) * (.30 + 1.15 * dot(C, vec3(.3, .5, .2))) * breath / kl, lant * .64 * (1. - rimW)); tone *= 1. - .5 * lant; }      // a paper lantern, like the big one
    C += bare * inside(seam, uInner.z) * exp(-max(seam, 0.) * 1.7) * g * (1. - uBeam.y) * 2.2 / kl * .5;
    C = mix(C, inside(seam, uInner.z) * mix(2.3, 1., uBeam.y) * breath / kl, open * g); tone *= 1. - .92 * open * g; lampK *= 1. - open * g; }`,
});

// ───────────────────────────────────────── the mountain

/** Its outline against the sky: metres from the middle, height. The sign 山, drawn by somebody who has looked at mountains for a long time. */
const RIDGE: readonly V2[] = [[-46, -9], [-39, -2], [-34, 2.4], [-30, 6.8], [-27.4, 12.0], [-25.4, 17.2], [-24.0, 20.8], [-22.9, 20.0], [-21.2, 16.6], [-19.2, 13.8], [-17.2, 12.8], [-15.0, 14.6], [-12.6, 18.2], [-10.2, 22.6], [-8.0, 27.2], [-6.1, 31.2], [-4.6, 34.3], [-3.3, 36.6], [-2.2, 37.7], [-1.4, 38.3], [4.3, 38.3], [5.2, 37.7], [6.4, 36.4], [7.8, 33.6], [9.5, 29.7], [11.6, 24.9], [13.8, 20.3], [16.2, 16.6], [18.4, 15.0], [20.2, 16.4], [22.0, 20.2], [23.7, 24.6], [24.8, 26.6], [25.7, 26.0], [27.4, 22.0], [29.8, 15.6], [32.6, 9.6], [36.4, 4.6], [41, 0], [48, -9]];
const along = (l: readonly V2[], x: number): number => { let i = 0; while (i + 2 < l.length && x > l[i + 1][0]) i++; const a = l[i], b = l[i + 1]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
const outlineY = (x: number): number => { const y = along(RIDGE, x), calm = smoothstep(3.6, 6.0, Math.abs(x - 1.45)); return y + calm * (0.75 * noise2(x * 0.62, 3, 4) + 0.42 * noise2(x * 1.55, 8, 4) + 0.20 * noise2(x * 3.7, 1, 4)); };
/** Where its foot stands (z), and how far back its edge against the sky lies: never in the way of what stands on the plateau. */
const FOOT: readonly V2[] = [[-46, -16], [-13, -13], [-9.6, -7.6], [-6.6, -2.4], [-4.2, 0.6], [-1.6, 2.0], [4.4, 2.0], [6.4, 0.4], [8.8, -2.2], [12, -9], [15, -13], [48, -17]], BACK: readonly V2[] = [[-46, -21], [-14, -17], [-5.4, -5.0], [-2.4, 0.3], [-1.4, 0.72], [4.3, 0.72], [5.4, 0.2], [8.4, -4.0], [16, -15], [48, -22]];
/** Ribs that run down from the summits: 1 = on a rib, 0 = in the gully beside it. */
const rib = (x: number, y: number): number => { const sway = 1.7 * noise2(y * 0.10, 5, 2) + 0.7 * noise2(y * 0.27, 9, 2), q = Math.abs(noise2((x + sway) * 0.27, y * 0.045 + 3, 6)), q2 = Math.abs(noise2((x - sway) * 0.66, y * 0.10 + 7, 8)); return (1 - Math.min(1, q * 2.2)) * 0.72 + (1 - Math.min(1, q2 * 2.4)) * 0.28; };
export function mountainGeometry(g: LGeo, ch: number): void {
  const NU = 190, NV = 42, X = (u: number) => { const q = (u - 0.5) * 2; return 1.2 + 46 * (0.62 * q + 0.38 * q * Math.abs(q)); };
  g.on(GROUP.cap, () => {
    g.sheet(NU, NV, (u, v) => {
      const x = X(u), top = outlineY(x), low = -9, k = 1 - (1 - v) ** 1.45, y = low + (top - low) * k, zf = along(FOOT, x), zb = along(BACK, x), on = Math.sin(Math.PI * clamp(k * 1.02, 0, 1)) ** 0.6;
      return [HILL[0] + x, y, lerp(zf, zb, k * k) + (rib(x, y) - 0.5) * 3.4 * on + 0.5 * noise3(x * 0.8, y * 0.5, 2, 5) * on];
    }, { color: '#3c5686', kind: 'rock', word: ch, line: 'bold' }).tint((x, y) => mix(mix('#4a6a76', '#3d5a92', smoothstep(2, 20, y)), '#6a7fb0', 0.35 * smoothstep(24, 40, y) + 0.12 * noise2(x * 0.4, y * 0.3, 3)));
  });
}
/** Clouds in front of its feet, lit from inside like paper. They hide the plateau and leave only the tips of what is highest there. */
export function cloudGeometry(g: LGeo): void {
  const row = (x0: number, x1: number, z: number, y: number, amp: number, f: number, seed: number, n: number) => g.on(GROUP.cap, () => {
    // where a row begins or ends beside the mountain it comes down round, like a cushion
    const end = (x: number) => { const q = clamp(Math.min(x - x0, x1 - x) / 4.2, 0, 1); return 7.5 * (1 - Math.sqrt(1 - (1 - q) * (1 - q))); };
    const crest = (x: number) => { const w = x * f + 2.2 * noise2(x * f * 0.31, seed, 3); return y - end(x) + amp * (0.78 * Math.abs(Math.sin(w)) ** 0.8 + 0.42 * Math.abs(Math.sin(w * 2.3 + seed))) + 1.1 * amp * noise2(x * 0.07, seed + 4, 3); };
    g.sheet(n, 4, (u, v) => { const x = x0 + (x1 - x0) * u, c = crest(x); return [HILL[0] + x, v > 0.99 ? c : c - (1 - v) * (v < 0.01 ? 26 : 5.5), z]; }, { color: '#aebfe0', kind: 'matte', word: 0, line: 'thin', id: g.newId() });
  });
  row(-66, -6, -12.4, 4.4, 2.0, 0.34, 2, 90); row(7, 68, -12.4, 5.0, 2.1, 0.31, 7, 90); row(-68, -13.5, 7.5, 1.3, 1.5, 0.36, 5, 70); row(13, 68, 9.5, 1.0, 1.4, 0.33, 11, 70); row(-68, 68, 18.6, 2.4, 1.6, 0.27, 4, 160); row(-66, 66, 20, -2.6, 2.0, 0.21, 9, 130);
}
export const mountainMaterial = () => lampMaterial({
  uniforms: M, head: 'uniform vec4 uHill; uniform vec4 uInner;', vhead: 'out vec4 vHi;', fhead: `in vec4 vHi; ${SEG} ${GLOW}`,
  vert: `vHi = vec4(position - ${HILL_AT}, uHill.w);`,
  surface: /* glsl */ `
  float seam = 9., snowed = 0.; bool rock = kind == 16;
  { vec3 sky = normalize(mix(vec3(-.60, .52, .60), vec3(.80, .40, .44), uBeam.y)); lampL = sky; lampS = 0.; lampK *= 1. - uInner.y; }
  if (rock) {
    vec2 p = vHi.xy + (nf.rg - .5) * 1.1 + (nz.rg - .5) * 1.9; vec4 cn = texture(uNoise, vHi.xy * vec2(.052, .021) + .4), c2 = texture(uNoise, vHi.xy * vec2(.15, .055) + .13);
    if (uInner.y + uInner.z > 0.) { float d = 9.;
      if (vHi.x < -16.8) { ${cracks(LEFT)} } else if (vHi.x > 17.2) { ${cracks(RIGHT)} } else if (vHi.y > 15.2) { ${cracks(HIGH)} } else { ${cracks(LOW)} }
      seam = d; }
    float h = vHi.y / ${PEAK.toFixed(1)}, side = dot(N, lampL);
    snowed = smoothstep(.46, .58, h * .92 + (cn.r - .5) * .62 + (c2.g - .5) * .40 + .16 * side) * smoothstep(-.30, .20, side + (c2.r - .5) * .7) * smoothstep(36.6, 34.2, vHi.y + (cn.g - .5) * 3.5);
    C = mix(C, C * .74, smoothstep(.1, -.5, side) * .6); C = mix(C, vec3(.93, .96, 1.), snowed * .92); N.y = min(N.y, .45); }`,
  frag: /* glsl */ `
  { float g = max(uInner.y, uInner.z), dayK = uBeam.y; vec3 kl = max(mix(uKey, uAmb, max(shadeOf, 0.)), vec3(.06));
    if (rock) {
      float open = smoothstep(.07, -.07, seam), breath = .93 + .07 * sin(uTime * .8 + vHi.y * .35 + vHi.x * .2); vec3 li = inside(seam, uInner.z);
      C += (C * .8 + .05) * li * (exp(-max(seam, 0.) * 1.0) * 1.9 + exp(-max(seam, 0.) * .30) * .55) * g * (1. - dayK) / kl * .55;
      // the moon shines through the rock as through paper: brightest where it sits, violet at the edges
      g *= 1. - .85 * dayK; vec2 lq = (vHi.xy - vec2(1.4, 14.5)) / vec2(10.5, 13.); vec2 l2 = (vHi.xy - vec2(-24., 8.)) / vec2(5.5, 8.), l3 = (vHi.xy - vec2(25., 11.)) / vec2(6., 10.); float lant = min(1., (exp(-dot(lq, lq)) + .75 * exp(-dot(l2, l2)) + .75 * exp(-dot(l3, l3))) * (.80 + .45 * nz.g)) * g * (1. - dayK); C = mix(C, mix(vec3(1., .54, .33), vec3(1., .20, .08), uInner.z) * (.34 + 1.25 * dot(C, vec3(.3, .5, .2))) * breath / kl, lant * .74); C += li * exp(-max(seam, 0.) * 1.5) * .22 * g * (1. - dayK) / kl; tone *= 1. - .5 * lant;
      C = mix(C, li * mix(2.5, 1., dayK) * breath / kl, open * g); tone *= 1. - .94 * open * g; line *= 1. - .6 * open * g;
      float foot = smoothstep(9., -2., vHi.y + (nz.g - .5) * 6.); C = mix(C, mix(vec3(.50, .60, .82), vec3(1., .78, .66), dayK) / mix(1., 1.2, dayK), foot * .55); tone *= 1. - .5 * foot;
    } else {
      float up = vUv.y, crest = smoothstep(.55, 1., up), d = length((vHi.xy - vec2(1., 5.)) * vec2(.034, .075)); float dn = 1. - up; vec3 lo = mix(mix(vec3(.50, .57, .80), vec3(.36, .43, .69), smoothstep(.1, .9, dn)), vec3(.93, .70, .70), dayK), hi = mix(vec3(.80, .86, .99), vec3(1., .91, .82), dayK);
      C = mix(lo, hi, crest * (.55 + .45 * nz.r)) / kl / mix(1.35, 1., dayK); C += vec3(1., .72, .36) * exp(-d * d) * g * (1. - dayK) * (.35 + 1.1 * crest) * (.7 + .5 * nz.g) / kl * .75; tone = .03 + .05 * (1. - crest); line *= .9; } }`,
});

/** The shoulder under the summit: rock, old snow, a pine that has held on for a long time, and the place where the last stone stands. */
export function buildSummit(g: LGeo, ch: { stone: number; ground: number; tree: number }): void {
  const y = LEDGE.y, r = rng(17), cx = (LEDGE.x0 + LEDGE.x1) / 2, cz = (LEDGE.z0 + LEDGE.z1) / 2, w = (LEDGE.x1 - LEDGE.x0) / 2 + 0.5, d = (LEDGE.z1 - LEDGE.z0) / 2 + 0.66, tx = STONES.T.at[0], tz = STONES.T.at[1];
  const crag = (x: number, y0: number, z: number, s: number, h: number, seed: number, yaw = 0, sz = 0.85, wide = 1) => g.lathe([[s * 0.72, -h], [s * 0.96, -h * 0.55], [s, -h * 0.18], [s * 0.86, -h * 0.03], [s * 0.4, 0.02], [0, 0.04]], { sides: 8, color: mix('#5d6673', '#465062', r()), kind: 'rock', word: ch.stone, crease: 22 }).scale(1.1, 1, sz).noise(0.20 * s, 1.1 / s, seed).smooth(22).rotY(yaw).scale(wide, 1, 1).move(x, y0, z).shade(0.45, 1);
  g.on(GROUP.cap, () => {
    // the front of the shoulder: one big block, a middle one, and small ones towards the ends, each a little lower than the snow
    for (const [x, dy, z, s, h, wide] of [[4.35, -0.16, 0.42, 1.25, 3.2, 1.25], [7.0, -0.10, 0.52, 1.55, 4.0, 1.45], [2.70, -0.42, 0.0, 0.85, 2.3, 1], [5.75, -0.55, 0.95, 0.62, 1.5, 1.1], [9.05, -0.38, 0.05, 0.8, 2.6, 1], [2.25, -0.95, -0.9, 0.75, 1.8, 1], [9.65, -0.95, -1.2, 0.8, 1.9, 1]] as const) crag(x, y + dy, z, s, h, x * 7, x * 1.7, 0.85, wide);
    g.sheet(30, 14, (u, v) => { const x = (u - 0.5) * 2, z = (v - 0.5) * 2, q = Math.pow(Math.min(1, Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(z), 4)), 0.25), e = smoothstep(0.80, 1, q), a = Math.atan2(z, x), wob = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11); return [cx + x * w * wob, y + 0.06 + 0.05 * noise2(x * 3 + 4, z * 2) - 0.40 * e * e - 0.55 * smoothstep(0.93, 1, q) + 0.03 * Math.sin(x * 7), cz + z * d * wob]; }, { color: '#f1f4f8', kind: 'snow', word: ch.ground, line: 'normal' }).flip();
    // the tip: the last stone grows out of the mountain
    g.group(() => { for (const [dx, dz, s, h] of [[0, 0, 1.35, T_UP + 0.05], [-1.15, 0.05, 0.85, 0.70], [1.12, -0.1, 0.85, 0.62], [0.35, 0.72, 0.80, 0.34], [-1.85, 0.25, 0.55, 0.30], [1.75, 0.2, 0.5, 0.26]] as const) g.lathe([[s, -0.8], [s * 0.98, h * 0.35], [s * 0.80, h * 0.82], [s * 0.52, h], [0, h + 0.02]], { sides: 9, color: '#566070', kind: 'rock', word: ch.stone, crease: 22 }).noise(0.13, 1.6, dx * 9).smooth(22).move(tx + dx, y, tz + 0.1 + dz).shade(0.5, 1); }, { oneId: true });
    pine(g, [LEDGE.x0 + 0.25, y - 0.05, -1.5], ch.tree, ch.ground);
    // a cairn: everybody who ever came up has put one stone on it
    let cy = y + 0.05; for (const [s, dx] of [[0.17, 0], [0.13, 0.02], [0.105, -0.02], [0.075, 0.015], [0.05, 0]] as const) { g.ico(s, 1, { color: mix('#8d9099', '#b9b4a6', r()), kind: 'stone', word: ch.stone }).noise(s * 0.2, 2 / s, s * 90).scale(1.15, 0.55, 1).move(8.55 + dx, cy + s * 0.5, -0.35); cy += s * 0.98; }
  });
}
/** A small pine that the wind has bent out over the edge. Solid, so that it rides with the summit. */
function pine(g: LGeo, at: V3, tree: number, ground: number): void {
  g.group(() => {
    const trunk = curve([[0, -0.25, 0], [-0.10, 0.35, 0.02], [0.08, 0.75, 0], [-0.22, 1.18, 0.04], [-0.62, 1.50, 0], [-1.05, 1.62, 0.02]], 18), limb = curve([[-0.02, 0.80, 0], [0.30, 1.05, 0.05], [0.52, 1.42, 0.02]], 8);
    g.tube(trunk, (t) => 0.095 * (1 - 0.72 * t), { sides: 7, color: P.barkDeep, kind: 'wood', word: tree, line: 'normal' }); g.tube(limb, (t) => 0.045 * (1 - 0.6 * t), { sides: 6, color: P.barkDeep, kind: 'wood', word: tree }); g.tube(curve([[-0.18, 1.12, 0], [-0.52, 1.08, 0.12], [-0.86, 1.16, 0.10]], 8), (t) => 0.035 * (1 - 0.6 * t), { sides: 5, color: P.barkDeep, kind: 'wood', word: tree });
    const pad = (x: number, y: number, z: number, w: number, i: number) => { g.sphere(1, { seg: 12, color: '#2f6a58', kind: 'foliage', word: tree, id: 4 }).scale(w, w * 0.30, w * 0.62).noise(w * 0.12, 3.2 / w, i).move(x, y, z).shade(0.35, 1); g.sphere(1, { seg: 11, color: '#f1f4f8', kind: 'snow', word: ground, id: 8 }).scale(w * 0.86, w * 0.17, w * 0.50).noise(w * 0.06, 3 / w, i + 4).move(x + 0.02, y + w * 0.20, z + 0.02); };
    pad(-1.12, 1.74, 0.02, 0.46, 1); pad(-0.58, 1.72, -0.06, 0.40, 2); pad(-0.92, 1.24, 0.14, 0.30, 3); pad(0.56, 1.54, 0.02, 0.40, 4); pad(0.26, 1.18, 0.10, 0.24, 5);
  }).scale(1.42).rotY(0.1).at(at);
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
