/**
 * Things on the summit that do something: the stand with three fittings, fire, kettle and cups, the two tins, the small stone's mother,
 * the framed bill, the long plank, steam. Everything here is a shape plus a few numbers to move it; who does what is in a4s3-flow.ts.
 */
import { Mesh, Vector3, Vector4, type Object3D } from 'three';
import { INK, PIGMENT as P } from '../core/look-palette';
import { FX_HIDE } from '../core/look';
import { depthMaterial, fxMaterial, U, worldMaterial } from '../core/materials';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { curve, Geo, lerp, mix, rng, TAU, CH_ALWAYS, type Part, type V2, type V3 } from '../kit/geo';
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry } from 'three';
import { Skin, SUMI } from '../chars/clay';
import { HEARTH, POST, RACK } from './a4s3-place';
import type { Pose } from './a4s3-pieces';

const rot = (p: V3, yaw: number): V3 => { const c = Math.cos(yaw), s = Math.sin(yaw); return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]; };
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ───────────────────────────────────────────────────────────── the stand

/** Heights of the three fittings: hollow for stones, groove for slats, hooks for lamps. */
const FIT = { stone: 0.34, slat: 0.83, lamp: 1.24 } as const;
/** A place in the stand: which fitting, how many stand there, which one this is. */
export function fitting(kind: keyof typeof FIT, i = 0, of = 1): Pose {
  const step = kind === 'stone' ? 0.47 : kind === 'slat' ? 0.325 : 0.33, x = (i - (of - 1) / 2) * step;
  return { at: add(RACK.at, rot([x, FIT[kind], kind === 'lamp' ? 0.02 : kind === 'slat' ? 0.05 : 0.09], RACK.yaw)), yaw: RACK.yaw, lean: kind === 'lamp' ? 0 : -0.05 };
}
/** Where she stands to use it. */
export const RACK_STAND: V3 = add(RACK.at, rot([1.02, 0, 0.98], RACK.yaw));

/** Snow on a small roof: thick on the ridge, a round lip that hangs over the lower third of the shingles. */
function snowCap(g: Geo, half: number, z0: number, y0: number, run: number, drop: number, word: number): void {
  const r = rng(17), lip = Array.from({ length: 13 }, () => 0.52 + 0.30 * r());
  g.sheet(24, 12, (u, v) => { const t = v * 2 - 1, k = Math.abs(t), i = u * 12, a = Math.floor(Math.min(11, i)), e = lerp(lip[a], lip[a + 1], i - a), q = k * e, end = 1 - Math.pow(Math.abs(u * 2 - 1), 10), thick = (0.085 + 0.018 * Math.sin(u * 17)) * Math.sqrt(Math.max(0, 1 - Math.pow(k, 5))) * end;
    return [lerp(-half * 0.985, half * 0.985, u), y0 - q * drop - 0.03 * Math.sin(q * Math.PI) + thick + 0.012, z0 + Math.sign(t) * q * run * 1.02]; }, { double: true, color: P.gofun, kind: 'snow', word });
}

export function rack(g: Geo, word: number): Part {
  return g.group(() => {
    const st = { kind: 'stone' as const, word }, wd = { kind: 'wood' as const, word };
    g.box(1.42, 0.15, 0.56, { ...st, bevel: 0.04, color: P.stoneDeep, shade: 0.8 }); g.box(1.24, 0.20, 0.40, { ...st, bevel: 0.035, color: P.stone }).move(0, 0.14, 0.02);
    g.box(1.06, 0.022, 0.235, { ...st, color: '#5d5a5c', shade: 0.6, line: 'use' }).move(0, 0.327, 0.075);                        // the hollow
    for (const s of [-1, 1]) { g.box(0.105, 1.36, 0.105, { ...wd, bevel: 0.014, color: P.wood }).cuts(3).jitter(0.004, s + 2).move(s * 0.605, 0.32, -0.075); g.box(0.15, 0.10, 0.15, { ...wd, bevel: 0.02, color: P.woodDeep }).move(s * 0.605, 0.32, -0.075); }
    g.box(1.13, 0.045, 0.165, { ...wd, bevel: 0.010, color: P.woodDeep }).move(0, 0.782, 0.01); g.box(1.13, 0.036, 0.026, { ...wd, bevel: 0.006, color: P.wood, line: 'use' }).move(0, 0.824, 0.090); // the groove
    g.box(1.36, 0.080, 0.095, { ...wd, bevel: 0.012, color: P.woodDeep }).move(0, 1.615, -0.075);
    for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.33; g.tube([[x, 1.62, -0.02], [x, 1.60, 0.02], [x, 1.565, 0.034], [x, 1.552, 0.016], [x, 1.566, 0.0]], 0.0085, { sides: 5, color: '#3b3a42', kind: 'metal', word, line: 'use' }); }       // the hooks
    // a small roof: whoever built this thought that words should not stand in the rain
    for (const s of [-1, 1]) g.sheet(1, 4, (u, v) => [lerp(-0.86, 0.86, u), 1.86 - v * 0.20 - 0.05 * Math.sin(v * Math.PI) + 0.03 * Math.abs(u - 0.5), -0.075 + s * v * 0.36], { double: true, color: '#7c6a58', kind: 'letter', word });
    g.box(1.80, 0.07, 0.11, { ...wd, bevel: 0.015, color: P.barkDeep }).move(0, 1.845, -0.075);
    snowCap(g, 0.90, -0.075, 1.86, 0.36, 0.20, word);
    for (const s of [-1, 1]) g.plate([[-0.30, 1.675], [0.30, 1.675], [0, 1.855]], 0.035, { ...wd, color: P.wood }).rotY(Math.PI / 2).move(s * 0.605, 0, -0.075);
  }).rotY(RACK.yaw).at(RACK.at);
}

/** Beru's lamps wait on a small railway signal: a post, an arm, two hooks, a ball on top. It is fixed for eternity at "please wait". */
export function signal(g: Geo, word: number): Part {
  const y = POST.arm;
  return g.group(() => {
    g.cyl(0.13, 0.15, 0.16, { sides: 10, bevel: 0.02, color: P.stoneDeep, kind: 'stone' }); g.cyl(0.034, 0.042, 2.02, { sides: 8, color: '#3f4552', kind: 'metal' }).move(0, 0.10, 0);
    for (let i = 0; i < 3; i++) g.cyl(0.043, 0.043, 0.17, { sides: 8, color: i % 2 ? P.gofun : P.vermilion, kind: 'metal' }).move(0, 0.62 + i * 0.17, 0);
    g.sphere(0.066, { seg: 10, color: P.goldLeaf, kind: 'metal' }).move(0, 2.16, 0);
    g.rod([-0.46, y + 0.14, 0], [0.46, y + 0.14, 0], 0.019, { sides: 6, color: '#3f4552', kind: 'metal' });
    for (const s of [-1, 1]) { g.rod([0, y + 0.50, 0], [s * 0.40, y + 0.15, 0], 0.011, { sides: 5, color: '#3f4552', kind: 'metal' }); g.tube([[s * 0.28, y + 0.125, 0], [s * 0.28, y + 0.05, 0.02], [s * 0.28, y - 0.005, 0.030], [s * 0.28, y - 0.018, 0.012], [s * 0.28, y - 0.002, -0.004]], 0.0085, { sides: 5, color: '#3b3a42', kind: 'metal' }); }
    g.plate([[0.06, 1.80], [0.50, 1.86], [0.44, 1.93], [0.50, 2.00], [0.06, 1.95]], 0.018, { bevel: 0.004, color: P.vermilion, kind: 'metal' });
  }, { word });
}
/** A lamp on it: 0 = left, 1 = right. */
export const onSignal = (i: 0 | 1): Pose => ({ at: [POST.at[0] + (i ? 0.28 : -0.28), POST.arm - 0.018 - 0.364, POST.at[2] + 0.014], yaw: 0 });

/** Beru's tent. The wind has taken the first sign of it: ［　］ント. Origin on the ground, the open side looks along +Z. */
export const TENT = { w: 1.9, h: 1.42, d: 1.9, board: { y: 1.10, w: 0.86, h: 0.30, z: 0.99 } } as const;
export function tent(g: Geo, word: number): Part {
  const { w, h, d, board: b } = TENT, H = h, side = (s: number) => g.sheet(5, 7, (u, v) => { const x = s * (0.02 + v * w * 0.5), sag = Math.sin(v * Math.PI) * 0.055 * (0.6 + 0.4 * Math.sin(u * Math.PI)); return [x - s * sag, (H - 0.04) * (1 - v) + 0.02 - sag * 0.5, lerp(-d / 2, d / 2, u)]; }, { double: true, color: '#e3b266', kind: 'pattern', word }).tint((_x, y) => (y < 0.20 ? '#33508a' : y < 0.26 ? '#f3e6c6' : undefined));
  return g.group(() => {
    side(1); side(-1);
    g.poly([[-w * 0.5, 0.02, -d / 2 + 0.01], [w * 0.5, 0.02, -d / 2 + 0.01], [0, H - 0.03, -d / 2 + 0.01]], { double: true, color: '#c8934c', kind: 'cloth', word });
    g.poly([[-w * 0.5 + 0.06, 0.02, d / 2 - 0.16], [w * 0.5 - 0.06, 0.02, d / 2 - 0.16], [0, H - 0.10, d / 2 - 0.16]], { double: true, color: '#2c2630', kind: 'matte', word });     // dark inside
    for (const s of [-1, 1]) { g.poly([[s * w * 0.49, 0.02, d / 2], [s * w * 0.20, 0.02, d / 2 + 0.05], [s * 0.015, H - 0.06, d / 2 + 0.01]], { double: true, color: '#edc27a', kind: 'cloth', word }); g.rod([s * 0.02, H - 0.05, d / 2], [s * 1.35, 0.02, d / 2 + 0.50], 0.006, { sides: 4, color: '#8c7a58', kind: 'cloth', word, line: 'thin' }); }
    for (const z of [-d / 2 - 0.03, d / 2 + 0.03]) g.rod([0, 0, z], [0, H + 0.24, z], 0.021, { sides: 6, color: P.woodDeep, kind: 'wood', word });
    g.rod([0, H - 0.03, -d / 2 - 0.05], [0, H - 0.03, d / 2 + 0.05], 0.018, { sides: 6, color: P.woodDeep, kind: 'wood', word });
    g.plate([[0.0, H + 0.08], [0.34, H + 0.14], [0.26, H + 0.17], [0.34, H + 0.21], [0.0, H + 0.21]], 0.010, { color: '#33508a', kind: 'cloth', word }).move(0, 0, d / 2 + 0.03);
    g.box(b.w, b.h, 0.030, { bevel: 0.008, color: '#f7edd6', kind: 'letter', word, line: 'use' }).move(0, b.y - b.h / 2, b.z); g.box(b.w + 0.05, 0.030, 0.045, { bevel: 0.008, color: P.woodDeep, kind: 'wood', word }).move(0, b.y + b.h / 2, b.z);
  });
}
/** Nagi's pole, five metres long, most of it in the snow. A pair of mittens hangs on it to dry, with a label that has lost its first sign: ［　］ぶくろ. */
export const POLE = { h: 2.35, hook: 1.62, board: { y: 1.02, w: 0.86, h: 0.27, z: 0.055 } } as const;
export function pole(g: Geo, word: number): Part {
  const { h, hook, board: b } = POLE;
  return g.group(() => {
    g.rod([0, -0.1, 0], [0.10, h, -0.05], 0.027, { sides: 7, color: '#b08a4a', kind: 'wood' }); for (let y = 0.35; y < h; y += 0.52) g.cyl(0.032, 0.032, 0.020, { sides: 7, color: '#8d6a34', kind: 'wood' }).move((0.10 * y) / h, y, (-0.05 * y) / h);
    g.sphere(0.13, { seg: 9, color: P.gofun, kind: 'snow' }).scale(1.5, 0.45, 1.4).move(0, 0.01, 0);
    g.box(b.w, b.h, 0.026, { bevel: 0.007, color: '#f7edd6', kind: 'letter', line: 'use' }).move(0.03, b.y - b.h / 2, b.z); for (const s of [-1, 1]) g.rod([0.03 + s * 0.34, b.y + b.h / 2, b.z], [0.045, b.y + 0.34, 0.02], 0.005, { sides: 3, color: '#8c7a58', kind: 'cloth', line: 'thin' });
    void hook;
  }, { word });
}
export function mittens(g: Geo, word: number): Part {
  return g.group(() => { for (const s of [-1, 1]) { g.rod([0, 0, 0], [s * 0.115, -0.13, 0.03], 0.0055, { sides: 3, color: '#efe2c4', kind: 'cloth', line: 'thin' }); g.cyl(0.050, 0.056, 0.060, { sides: 9, bevel: 0.01, color: P.gofun, kind: 'cloth' }).move(s * 0.115, -0.19, 0.03); g.sphere(0.072, { seg: 11, color: '#5f9a9c', kind: 'pattern' }).scale(0.92, 1.30, 0.62).move(s * 0.115, -0.275, 0.03); g.sphere(0.030, { seg: 8, color: '#5f9a9c', kind: 'pattern' }).scale(0.8, 1.35, 0.7).rotZ(s * 0.7).move(s * 0.052, -0.250, 0.035); } }, { word });
}
/** Footprints, one after another along a way: [x, z, yaw, size]. */
export const track = (way: readonly (readonly [number, number])[], step: number, size: number, wide: number, seed: number): { x: number; z: number; yaw: number; s: number }[] => {
  const o: { x: number; z: number; yaw: number; s: number }[] = [], r = rng(seed); let left = 0, k = 0;
  for (let i = 1; i < way.length; i++) { const [ax, az] = way[i - 1], [bx, bz] = way[i], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; for (let d = left; d < l; d += step) { const s = k++ % 2 ? 1 : -1; o.push({ x: ax + dx * d + dz * s * wide + r.bell() * 0.02, z: az + dz * d - dx * s * wide + r.bell() * 0.02, yaw: Math.atan2(dx, dz) + s * 0.12, s: size }); } left = (left + step * Math.ceil((l - left) / step)) - l; }
  return o;
};
/** A twig of pine right in front of the lens, with snow on it: only the arrival sees it. */
export function twig(g: Geo): Part {
  const r = rng(5), way: V3[] = curve([[-1.6, 0.75, 0.1], [-0.9, 0.42, 0.05], [-0.2, 0.22, 0], [0.55, 0.13, 0.04], [1.25, -0.10, 0]], 22), dark = '#2f5a45';
  return g.group(() => {
    g.tube(way, (t) => 0.050 * (1 - t) + 0.012, { sides: 6, color: '#4a352b', kind: 'wood' });
    const tuft = (p: V3, n: number, len: number, dir: number) => { for (let i = 0; i < n; i++) { const a = dir + r.bell() * 1.25, b = r.bell() * 0.7, l = len * r.range(0.75, 1.1), t: V3 = [p[0] + Math.cos(a) * Math.cos(b) * l, p[1] + Math.sin(a) * l * 0.9 - 0.10 * l, p[2] + Math.sin(b) * l * 0.6]; g.rod(p, t, 0.0050, { sides: 3, color: i % 3 ? dark : '#467a58', kind: 'matte', line: 'thin' }); } };
    for (const [i, n, l, d] of [[3, 26, 0.40, 1.9], [6, 28, 0.42, 0.9], [9, 30, 0.44, 1.7], [12, 28, 0.42, 0.4], [15, 30, 0.42, 1.5], [18, 28, 0.40, 0.2], [21, 34, 0.42, -0.1], [8, 20, 0.36, -1.3], [14, 20, 0.36, -1.5], [19, 20, 0.34, -1.1]] as const) tuft(way[i], n, l, d);
    for (const [i, w] of [[4, 0.20], [8, 0.26], [11, 0.17], [16, 0.24], [20, 0.18]] as const) g.sphere(w, { seg: 10, color: P.gofun, kind: 'letter' }).scale(1.25, 0.34, 0.7).noise(0.02, 6, i).move(way[i][0], way[i][1] + 0.12, way[i][2]);
  }, { word: 0 });
}

// ───────────────────────────────────────────────────────────── the fire

export class Fire {
  /** x = how high it burns, y = how wild, z = lean, w = seed. */
  readonly u = new Vector4(0, 1, 0, 0);
  readonly mesh: Mesh;
  /** Rest height of the flames; the kettle hangs just above. */
  /** Warmth on the snow and the stones around it: the place reads it. */
  constructor(readonly ctx: SceneCtx, readonly glow: { value: number }, readonly at: V3 = [0, HEARTH.h - 0.04, 0]) {
    const g = ctx.geo(61), r = rng(12), tongue = (x: number, z: number, h: number, w: number, c0: string, c1: string, id: number) => {
      const p = g.lathe([[0, 0], [w * 0.62, h * 0.04], [w, h * 0.17], [w * 0.90, h * 0.33], [w * 0.60, h * 0.53], [w * 0.29, h * 0.76], [0, h]], { sides: 9, crease: 80, color: c0, kind: 'matte', word: CH_ALWAYS, line: 'thin' }).gradient(c0, c1, 'y', 0.12, 0.80).move(x, 0, z);
      for (let v = p.v0; v < p.v1; v++) { g.uvs[v * 2] = id; g.uvs[v * 2 + 1] = g.pos[v * 3 + 1] / 1.4; }
    };
    // vermilion outside, orange inside it, and in the middle almost paper
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3, q = r.range(0.24, 0.40); tongue(Math.sin(a) * q, Math.cos(a) * q, r.range(0.66, 1.02), r.range(0.15, 0.20), '#ffa638', '#d93a1c', i); }
    // the big ones go round the kettle: one from behind, one on either side; the one in the middle only reaches its bottom
    tongue(0.03, -0.34, 1.42, 0.24, '#ffb03a', '#e24a20', 8); tongue(-0.30, -0.10, 1.20, 0.20, '#ffa638', '#df4420', 12); tongue(0.31, -0.06, 1.10, 0.19, '#ffa638', '#df4420', 13); tongue(0, 0, 0.84, 0.28, '#ffb03a', '#ee6a26', 14); tongue(-0.13, 0.17, 0.98, 0.19, '#ffd152', '#f58a2a', 9); tongue(0.16, 0.18, 0.86, 0.17, '#ffd152', '#f58a2a', 10); tongue(0.02, 0.27, 0.62, 0.15, '#fff3bd', '#ffc944', 11);
    const o = { uniforms: { uFire: { value: this.u }, uFireAt: { value: new Vector3(...at) } }, head: 'uniform vec4 uFire; uniform vec3 uFireAt;', vert: `{ float h = uv.y, id = uv.x, a = sin(uTime * (5.1 + id * .83) + id * 7.1) * .6 + sin(uTime * (9.7 + id * .37) + id * 3.3) * .4, b = sin(uTime * (6.3 + id * .5) + id * 5.7);
      vec3 l = wp - uFireAt; l.y *= uFire.x * (1. + a * .26 * uFire.y); l.xz *= smoothstep(0., .35, uFire.x) * (1. - .18 * h); l.x += (a * .17 * h * h + b * .07 * h + uFire.z * h * h) * uFire.y * uFire.x; l.z += b * .06 * h * uFire.x; wp = uFireAt + l; }`, surface: 'emit = mix(.95, .16, uNight.x); ao = 1.; line *= .5;', frag: 'tone *= .12; shadeOf = 0.; C *= 1.05;' };
    this.mesh = ctx.add(g.all().at(at).g, { shadow: false, material: ctx.own(worldMaterial(o)) });
    this.mesh.visible = false;
    ctx.onUpdate(() => { this.mesh.visible = this.u.x > 0.02; this.glow.value = Math.min(1, this.u.x) * (0.92 + 0.08 * Math.sin(ctx.time * 7.3) * Math.sin(ctx.time * 3.1)); });
  }
  get high(): number { return this.u.x; }
  to(high: number, seconds = 0.8, wild = 1): Promise<void> { const a = this.u.x, b = this.u.y; return this.ctx.tween(seconds, (k) => { this.u.x = a + (high - a) * k; this.u.y = b + (wild - b) * k; }, high > a ? ease.back : ease.inOut); }
  set(high: number): void { this.u.x = high; this.u.y = 1; }
}

// ───────────────────────────────────────────────────────────── steam: soft brush curls that rise and thin out

const STEAM_V = /* glsl */ `
precision highp float;
in vec3 position; in vec4 iA; in vec4 iB;   // iA: xyz of the source, size; iB: seed, speed, height, strength slot
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; uniform vec4 uWind; uniform vec4 uOn[2];
out vec2 vP; out float vK; out float vDep; out float vS;
void main() {
  int s = int(iB.w + .5); float on = uOn[s >> 2][s & 3], t = fract(uTime * iB.y + iB.x), h = t * iB.z;
  vec3 p = iA.xyz + vec3(sin(t * 5. + iB.x * 31.) * .10 * t, h, cos(t * 4. + iB.x * 17.) * .05 * t); p.x += uWind.x * uWind.y * t * t * iB.z * .7;
  float z = iA.w * (.35 + 1.05 * t); vK = on * smoothstep(0., .14, t) * (1. - smoothstep(.35, 1., t)); vP = position.xy; vS = iB.x;
  vec4 v = viewMatrix * vec4(p, 1.); vDep = -v.z - .1; v.xy += position.xy * z * step(.002, vK); gl_Position = projectionMatrix * v;
}`;
const STEAM_F = `precision highp float;` + FX_HIDE + /* glsl */ `
in vec2 vP; in float vK; in float vDep; in float vS; uniform sampler2D uNoise; uniform vec4 uNight; uniform float uTime; layout(location = 0) out vec4 o;
void main() { float r = length(vP); if (r > 1. || hiddenAt(vDep)) discard; vec4 n = texture(uNoise, vP * .16 + vS * 3.7 + vec2(0., -uTime * .03)); float a = smoothstep(1., .15, r + (n.r - .5) * 1.3) * smoothstep(1., .58, r) * smoothstep(.30, .62, n.g + .22 * (1. - r)) * vK * .56;   /* the second term: no puff may end in the rim of its disc */ vec3 c = mix(vec3(.985, .975, .95), vec3(.62, .70, .90), uNight.x * .6); o = vec4(c * a, a); }`;

/** Up to eight sources, each with its own strength. */
export class Steam {
  readonly on = new Float32Array(8);
  constructor(ctx: SceneCtx, sources: readonly { at: V3; size: number; high: number; puffs: number }[]) {
    const g = new InstancedBufferGeometry(), a: number[] = [], b: number[] = [], r = rng(33);
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    sources.forEach((s, i) => { for (let k = 0; k < s.puffs; k++) { a.push(s.at[0] + r.bell() * s.size * 0.7, s.at[1], s.at[2] + r.bell() * s.size * 0.7, s.size * r.range(0.8, 1.3)); b.push(k / s.puffs + r() * 0.05, r.range(0.16, 0.24), s.high * r.range(0.8, 1.15), i); } });
    g.setAttribute('iA', new InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('iB', new InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = a.length / 4;
    const m = new Mesh(g, ctx.own(fxMaterial(STEAM_V, STEAM_F, { uTime: U.uTime, uWind: U.uWind, uNoise: U.uNoise, uNight: U.uNight, uOn: { value: this.on }, tB: U.tB, uUse: U.uUse, uOut: U.uOut }))); m.frustumCulled = false; ctx.mesh(m, 'fx'); ctx.own(g);
    ctx.onUpdate(() => { let any = 0; for (let i = 0; i < 8; i++) any += this.on[i]; m.visible = any > 0.01; });
  }
}

// ───────────────────────────────────────────────────────────── kettle and cups

/** An iron kettle. Origin at the hook, it hangs down from there; the cord above the hook belongs to the three poles (a4s3-place.ts), so that she can take it off. */
export function kettle(g: Geo, word: number): Part {
  return g.group(() => {
    g.tube([[0, 0.02, 0], [0, -0.02, 0.02], [0, -0.05, 0.02], [0, -0.065, 0]], 0.010, { sides: 5 });
    g.tube(curve([[-0.185, -0.30, 0], [-0.165, -0.14, 0], [0, -0.055, 0], [0.165, -0.14, 0], [0.185, -0.30, 0]], 14), 0.013, { sides: 6 });
    g.lathe([[0, -0.55], [0.135, -0.55], [0.205, -0.50], [0.232, -0.42], [0.212, -0.335], [0.150, -0.295], [0.098, -0.288], [0.098, -0.276], [0.040, -0.262], [0.022, -0.255], [0.026, -0.235], [0, -0.228]], { sides: 22, crease: 34 });
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, y = i % 2 ? -0.40 : -0.445, r = 0.226; g.sphere(0.011, { seg: 5 }).move(Math.sin(a) * r, y, Math.cos(a) * r); }
    g.tube(curve([[0.195, -0.44, 0], [0.275, -0.40, 0], [0.315, -0.315, 0], [0.350, -0.285, 0]], 8), (t) => 0.040 - 0.018 * t, { sides: 8 });
  }, { color: '#3d3f49', kind: 'metal', word });
}
/** A tea bowl; `tea` is a green disc in it. */
export function cup(g: Geo, word: number, color: string, scale = 1): Part {
  return g.group(() => { g.lathe([[0, 0], [0.050, 0], [0.052, 0.014], [0.088, 0.040], [0.104, 0.085], [0.106, 0.128], [0.097, 0.128], [0.094, 0.085], [0, 0.066]], { sides: 18, crease: 40, color, kind: 'stone' }).jitter(0.0015, 3); g.cyl(0.095, 0.095, 0.004, { sides: 18, color: '#9db45f', kind: 'matte' }).move(0, 0.098, 0); }, { word }).scale(scale);
}

// ───────────────────────────────────────────────────────────── what the small stone brought

/** One of his chopsticks: thick end at the origin, along +X. The bands are those of the great pair over the ravine in II-2 (a2s2.bridge.ts): these are its little sisters. */
export const HASHI = { long: 0.66, thick: 0.019, card: { w: 0.25, h: 0.235, lean: 0.24 }, caddy: { r: 0.118, h: 0.225 } } as const;
const LACQUER: readonly (readonly [number, string])[] = [[0.115, '#c4301f'], [0.143, '#eab84c'], [0.300, '#1e1a20'], [0.322, '#eab84c'], [0.900, '#b9271d'], [0.922, '#eab84c'], [1, '#1e1a20']];
export function chopstick(g: Geo, word: number): Part {
  const L = HASHI.long, r = (t: number): number => lerp(HASHI.thick * 1.2, 0.0085, t); let from = 0;
  return g.group(() => { for (const [to, color] of LACQUER) { g.rod([from * L, 0, 0], [to * L, 0, 0], r(from), { r1: r(to), sides: 4, color, kind: 'letter' }); from = to; } }, { word, line: 'use', oneId: true });   // 'letter': no snow lies on lacquer
}
/**
 * His corner of the bench: a pebble for the chopsticks to rest on, a card behind them as in a museum (箸), a tin of tea with a leaf on its lid (葉).
 * Origin on the bench, between the two; the signs are written by the place.
 */
export function table(g: Geo, word: number): Part {
  const { card: c, caddy: t } = HASHI;
  return g.group(() => {
    g.ico(0.050, 1, { color: '#aeb4b0', kind: 'stone' }).noise(0.02, 5, 2).scale(1.25, 0.72, 1.7).smooth(40).move(0.13, 0.030, 0.10);
    g.group(() => { for (const k of [1, -1]) g.plate([[-c.w / 2, 0], [c.w / 2, 0], [c.w / 2, c.h], [-c.w / 2, c.h]], 0.007, { color: '#f8efd9', kind: 'letter' }).rotX(-k * c.lean).move(0, 0, k * Math.sin(c.lean) * c.h); }, { line: 'normal' }).move(-0.14, 0, -0.13);
    g.group(() => {
      g.cyl(t.r, t.r, t.h, { sides: 16, bevel: 0.010, color: '#4f7f5c', kind: 'pattern' }); g.cyl(t.r + 0.005, t.r + 0.005, 0.062, { sides: 16, bevel: 0.012, color: '#33584a', kind: 'metal' }).move(0, t.h - 0.006, 0);
      g.plate([[-0.085, 0], [0.085, 0], [0.085, 0.165], [-0.085, 0.165]], 0.012, { bevel: 0.004, color: '#f8efd9', kind: 'letter', line: 'thin' }).move(0, 0.032, t.r + 0.001);
      // a leaf for a handle
      const w = (v: number): number => 0.062 * Math.pow(Math.sin(Math.min(1, v * 0.95 + 0.05) * Math.PI), 0.7);
      g.sheet(4, 6, (u, v) => { const x = (u - 0.5) * 2; return [x * w(v) + 0.020 * v, v * 0.165, Math.abs(x) * 0.014 + 0.02 * Math.sin(v * 3)]; }, { double: true, color: '#7fb35a', kind: 'matte' }).move(0, t.h + 0.052, 0);
    }).move(0.42, 0, -0.02);
  }, { word });
}
/** Beru has bought his supper at a station: a box in a cloth, and leaning on it the paper sleeve with the chopsticks, which he cannot read (箸). Origin on the snow, looks along +Z. */
export const EKIBEN = { sleeve: [0.255, 0.30, 0.245] as V3, lean: 0.20 } as const;
export function ekiben(g: Geo, word: number): Part {
  return g.group(() => {
    g.box(0.50, 0.15, 0.34, { bevel: 0.012, color: '#9a7247', kind: 'wood' }).cuts(3, 'x').jitter(0.004, 6);
    g.box(0.34, 0.125, 0.25, { bevel: 0.018, color: '#33508a', kind: 'pattern' }).move(-0.03, 0.15, 0); g.box(0.348, 0.030, 0.070, { bevel: 0.008, color: '#f3e6c6', kind: 'cloth' }).move(-0.03, 0.262, 0);
    for (const s of [-1, 1]) g.sphere(0.046, { seg: 8, color: '#f3e6c6', kind: 'cloth' }).scale(1.5, 0.55, 0.8).rotZ(s * 0.55).move(-0.03 + s * 0.055, 0.312, 0);
    g.group(() => { g.plate([[-0.082, 0], [0.082, 0], [0.082, 0.36], [0.040, 0.395], [-0.040, 0.395], [-0.082, 0.36]], 0.016, { bevel: 0.004, color: '#f8efd9', kind: 'letter' }); g.box(0.164, 0.026, 0.020, { color: P.vermilion, kind: 'paper' }).move(0, 0.045, 0); for (const s of [-1, 1]) g.rod([s * 0.016, 0.36, 0], [s * 0.020, 0.47, 0], 0.0085, { sides: 5, color: '#e6c78f', kind: 'wood' }); }).rotX(-EKIBEN.lean).move(EKIBEN.sleeve[0], 0, EKIBEN.sleeve[2]);
  }, { word });
}

// ───────────────────────────────────────────────────────────── the presents

export const TIN = {
  nagi: { w: 0.62, h: 0.34, d: 0.36, color: '#7fb0b4', band: '#4f7f8f', lid: '#a9ccca' },
  beru: { w: 0.98, h: 0.46, d: 0.36, color: '#c9803f', band: '#8a3f2c', lid: '#e0a052' },
} as const;
export type TinName = keyof typeof TIN;
export function tin(g: Geo, who: TinName, word: number): Part {
  const t = TIN[who];
  return g.group(() => {
    g.box(t.w, t.h, t.d, { bevel: 0.035, color: t.color, kind: 'metal' }); for (const y of [0.03, t.h - 0.055]) g.box(t.w + 0.014, 0.028, t.d + 0.014, { bevel: 0.010, color: t.band, kind: 'metal' }).move(0, y, 0);
    g.box(t.w - 0.10, t.h - 0.125, 0.010, { bevel: 0.004, color: '#f7edd6', kind: 'paper', line: 'use' }).move(0, 0.062, t.d / 2);
  }, { word });
}
export function lid(g: Geo, who: TinName, word: number): Part { const t = TIN[who]; return g.group(() => { g.box(t.w + 0.02, 0.050, t.d + 0.02, { bevel: 0.018, color: t.lid, kind: 'metal' }); g.sphere(0.030, { seg: 9, color: t.band, kind: 'metal' }).scale(1, 0.7, 1).move(0, 0.062, 0); }, { word }); }
/** What was in them for a hundred years. */
export function sweets(g: Geo, who: TinName): Part {
  const t = TIN[who], r = rng(who === 'nagi' ? 4 : 9), col = ['#e98aa0', '#f3c65a', '#9dc79c', '#a99acb', '#f0a93f', '#8fb0d2'];
  return g.group(() => {
    for (let i = 0; i < 15; i++) { const x = r.range(-0.4, 0.4) * t.w, z = r.range(-0.36, 0.36) * t.d, y = t.h - 0.02 + r() * 0.035;
      if (who === 'nagi') g.sphere(r.range(0.042, 0.054), { seg: 8, color: col[i % 6], kind: 'matte' }).move(x, y, z);
      else { const s = r.range(0.060, 0.074), pts = Array.from({ length: 10 }, (_, k): [number, number] => { const a = (k / 10) * TAU, q = k % 2 ? s * 0.52 : s; return [Math.sin(a) * q, Math.cos(a) * q]; }); g.plate(pts, 0.022, { bevel: 0.006, color: mix('#e2a75a', '#c98438', r()), kind: 'matte' }).rotX(r.range(-1.3, -0.5)).rotY(r.range(-1, 1)).move(x, y + 0.01, z); } }
  }, { word: CH_ALWAYS });
}

/**
 * His mother. An old, very smooth stone in the shape of somebody who sits on her heels with folded hands. Every year he carries her up,
 * and every year he does not introduce her. On her front stands the sign that is drawn exactly like that.
 */
export function mother(g: Geo, word: number): { part: Part; sign: V3; size: number } {
  const id = g.newId(), skin = P.stone;
  const part = g.group(() => {
    const body = g.lathe([[0, 0], [0.265, 0], [0.315, 0.030], [0.330, 0.090], [0.305, 0.170], [0.250, 0.270], [0.222, 0.390], [0.206, 0.490], [0.170, 0.560], [0.120, 0.592], [0, 0.600]], { sides: 24, color: skin, kind: 'stone', id }).warp((p) => { const k = Math.max(0, 1 - p[1] / 0.24); if (p[2] > 0) p[2] *= 1 + 0.42 * k; p[0] *= 1 - 0.05 * k; }).shade(0.72, 1); void body;
    const head = g.lathe([[0, 0.550], [0.110, 0.560], [0.172, 0.610], [0.192, 0.690], [0.180, 0.775], [0.130, 0.845], [0, 0.872]], { sides: 22, color: skin, kind: 'stone', id }).scale(1.04, 1, 0.96).move(0, 0, 0.012);
    g.sphere(0.066, { seg: 11, color: '#c9c2b2', kind: 'stone' }).scale(1, 0.86, 1).move(0, 0.905, -0.055);   // her bun
    const s = new Skin(g, head), on = (x: number, y: number, u = 0.004): V3 => s.at(x, y, u).p, inkb = { color: SUMI, kind: 'ink' as const, word: CH_ALWAYS, sides: 4 };
    for (const k of [1, -1]) { g.tube([on(k * 0.040, 0.700), on(k * 0.058, 0.713), on(k * 0.078, 0.716), on(k * 0.098, 0.702)], 0.0056, inkb); s.drop(k * 0.108, 0.662, 0.022, 0.014, { color: '#eba08a', kind: 'skin', word, id, up: 0.001, thick: 0.003 }); g.tube([on(k * 0.052, 0.762, 0.002), on(k * 0.075, 0.768, 0.002), on(k * 0.095, 0.760, 0.002)], 0.0022, { ...inkb, color: '#8d877c' }); }
    g.tube([on(-0.030, 0.655), on(-0.014, 0.645), on(0, 0.643), on(0.014, 0.645), on(0.030, 0.655)], 0.0046, inkb);
    // folded hands, two knees
    for (const k of [1, -1]) { g.sphere(0.052, { seg: 9, color: skin, kind: 'stone' }).scale(1.35, 0.78, 0.8).rotZ(k * 0.25).move(k * 0.030, 0.205, 0.345 - (k > 0 ? 0 : 0.01)); g.tube(curve([[k * 0.200, 0.450, 0.080], [k * 0.232, 0.330, 0.190], [k * 0.150, 0.235, 0.300], [k * 0.060, 0.205, 0.335]], 8), (t) => 0.052 - 0.012 * t, { sides: 8, color: skin, kind: 'stone' }); }
    // the shawl: indigo with white dots. Never red: a stone figure with a red bib or cap is Jizo, who stands for children that died (STORY 2)
    g.sheet(26, 3, (u, v) => { const a = u * TAU, f = Math.cos(a) > 0.25 ? 1 : 0, r0 = 0.182 + v * 0.072, y = 0.575 - v * (0.120 + 0.030 * Math.cos(a) + 0.018 * Math.sin(a * 5)); return [Math.sin(a) * r0 * 1.06, y, Math.cos(a) * r0 * (1 + 0.05 * f)]; }, { double: true, closedU: true, color: P.indigo, kind: 'pattern' });
    for (const k of [1, -1]) g.poly([[k * 0.006, 0.515, 0.228], [k * 0.070, 0.492, 0.236], [k * 0.052, 0.415, 0.262], [k * 0.022, 0.430, 0.262]], { double: true, color: P.azurite, kind: 'cloth' });
    g.sphere(0.026, { seg: 8, color: P.azurite, kind: 'cloth' }).move(0, 0.512, 0.236);
  }, { word, kind: 'stone' });
  return { part, sign: [0, 0.335, 0.272], size: 0.235 };
}
/** A folded cloth for the head: nobody goes into a hot spring without one. */
export const towel = (g: Geo): Part => g.group(() => { g.box(0.21, 0.040, 0.13, { bevel: 0.012, color: P.gofun, kind: 'cloth' }); g.box(0.215, 0.012, 0.135, { bevel: 0.004, color: P.azuritePale, kind: 'cloth' }).move(0, 0.014, 0); }, { word: CH_ALWAYS });

/** A hollow in the snow, just right for the foot of a stone: dark in the middle, with a rim. */
export function dent(g: Geo, x0: number, z0: number, snow: (x: number, z: number) => number): void {
  const r = (x: number, z: number): number => Math.hypot((x - x0) / 0.42, (z - z0) / 0.28);
  g.sheet(28, 4, (u, v) => { const x = x0 + Math.cos(u * TAU) * 0.42 * v, z = z0 + Math.sin(u * TAU) * 0.28 * v; return [x, snow(x, z) + 0.056 + 0.03 * v ** 6, z]; }, { double: true, closedU: true, kind: 'emissive', color: '#2a2f78', word: CH_ALWAYS }).tint((x, _y, z) => mix('#1d2168', '#8f96d8', Math.min(1, r(x, z)) ** 3));   // ('emissive': the look lays snow on everything else that faces up)
}
/** At the edge of the warm water: a pair of straw sandals, toes to the water, and a wooden pail. Somebody means to have a bath. */
export function bathing(g: Geo, land: (x: number, z: number) => number): void {
  const w = { word: CH_ALWAYS };
  g.group(() => {
    for (const e of [-1, 1]) {
      g.extrude(Array.from({ length: 14 }, (_, i): V2 => { const a = (i / 14) * TAU; return [e * 0.10 + Math.sin(a) * 0.066, Math.cos(a) * 0.14 * (1 + 0.06 * Math.cos(a))]; }), 0.036, { color: '#dcb468', kind: 'straw', bevel: 0.008 });
      for (const q of [-1, 1]) g.tube([[e * 0.10, 0.045, 0.08], [e * 0.10 + q * 0.034, 0.080, 0.02], [e * 0.10 + q * 0.050, 0.040, -0.05]], 0.014, { sides: 5, color: P.indigo, kind: 'cloth' });
    }
  }, w).scale(1.25).rotY(108 * Math.PI / 180).move(5.98, land(5.98, -2.90) + 0.01, -2.90);
  g.group(() => {
    g.lathe([[0, 0.02], [0.150, 0.02], [0.150, 0], [0.165, 0], [0.190, 0.200], [0.172, 0.200], [0.152, 0.050], [0, 0.050]], { sides: 18, crease: 30, color: '#d9b27a', kind: 'wood' });
    for (const [y, r] of [[0.045, 0.173], [0.150, 0.187]] as const) g.lathe([[r, y - 0.012], [r + 0.010, y - 0.008], [r + 0.010, y + 0.008], [r, y + 0.012]], { sides: 18, crease: 30, color: P.woodDeep, kind: 'metal' });
  }, w).move(5.72, land(5.72, -3.30) - 0.01, -3.30);
}
/** The small stone's sack. Nobody knows how much is in it, he least of all. */
export function sack(g: Geo, word: number): Part {
  return g.group(() => {
    g.lathe([[0, 0], [0.20, 0], [0.255, 0.045], [0.270, 0.130], [0.235, 0.235], [0.180, 0.300], [0.196, 0.345], [0.214, 0.372], [0.150, 0.352], [0, 0.330]], { sides: 16, crease: 40, color: '#b98f5e', kind: 'cloth' }).jitter(0.012, 4);
    g.tube(Array.from({ length: 14 }, (_, i): V3 => { const a = (i / 14) * TAU; return [Math.sin(a) * 0.188, 0.302 + 0.006 * Math.sin(a * 3), Math.cos(a) * 0.188]; }), 0.012, { closed: true, sides: 5, color: P.vermilionDeep, kind: 'cloth' });
    for (const [x, z, r] of [[-0.06, 0.03, 0.085], [0.075, -0.03, 0.075], [0.03, 0.085, 0.062]] as const) g.ico(r, 1, { color: '#5b606c', kind: 'stone' }).noise(0.1, 3, r * 99).scale(1, 0.72, 1).move(x, 0.375, z);
  }, { word });
}

/** Beru's bill, in a frame, for a hundred years. */
export function bill(g: Geo, word: number): Part {
  return g.group(() => { for (const [x, y, w, h] of [[0, 0, 0.50, 0.036], [0, 0.364, 0.50, 0.036], [-0.232, 0.036, 0.036, 0.328], [0.232, 0.036, 0.036, 0.328]] as const) g.box(w, h, 0.034, { bevel: 0.007, color: '#5b3a2c', kind: 'wood' }).move(x, y, 0); g.box(0.44, 0.34, 0.008, { color: '#f4e6c4', kind: 'paper' }).move(0, 0.030, 0); }, { word });
}

/** The long slat: 2.7 m, はし on it. Centred, along x. */
export const PLANK_LONG = 2.7;
export function plank(g: Geo, word: number): Part {
  return g.box(PLANK_LONG, 0.085, 0.46, { bevel: 0.016, color: '#e6c78f', kind: 'wood', word, line: 'use' }).cuts(6, 'x').jitter(0.004, 4).move(0, -0.0425, 0);
}

// ───────────────────────────────────────────────────────────── what the small stone says

/** He says one sign at a time: he cuts it into the slope of a little heap in front of him, where the path can read it. The oldest one is used again. */
export class Cuts {
  private readonly slabs: Mesh[] = []; private readonly signs: number[] = []; private n = 0;
  constructor(readonly ctx: SceneCtx, readonly rider: Rider, readonly spots: readonly V3[], word: number) {
    for (let i = 0; i < spots.length; i++) {
      const g = ctx.geo(90 + i), sq = (a: number): [number, number][] => [[-a, -a], [a, -a], [a, a], [-a, a]];
      g.plate(sq(0.31), 0.07, { bevel: 0.022, color: '#b3aca0', kind: 'stone', word }).jitter(0.006, i + 1); g.plate(sq(0.255), 0.076, { bevel: 0.006, color: '#d9d3c5', kind: 'letter', word });
      const m = ctx.prop(g); m.visible = false; m.rotation.set(-0.98, (i - 1) * -0.10, 0); this.slabs.push(m); this.signs.push(rider.add(m, '火', [0, 0, 0.043], 0.44, { color: [0.16, 0.14, 0.15], hand: i }));
    }
  }
  async say(text: string): Promise<void> {
    const i = this.n++ % this.spots.length, m = this.slabs[i], at = this.spots[i], s = this.rider.signs; s.setChar(this.signs[i], text, i); s.setProgress(this.signs[i], 0.0001);
    m.visible = true; await this.ctx.tween(0.15, (k) => { m.position.set(at[0], at[1] + 0.20 + (1 - k * k) * 0.55, at[2]); }, ease.linear); audio.sfx('stamp', { gain: 0.8 });
    await this.ctx.tween(0.45, (k) => s.setProgress(this.signs[i], Math.max(0.0001, k)), ease.out);
  }
  clear(): void { for (const m of this.slabs) m.visible = false; }
}

// ───────────────────────────────────────────────────────────── writing that belongs to moving things

const qa = new Vector3();
/** Signs that ride on a prop. */
export class Rider {
  private readonly items: { i: number; at: V3; size: number; lean: number; o: Object3D }[] = [];
  constructor(ctx: SceneCtx, readonly signs: InkGlyphs) { ctx.onUpdate(() => this.sync()); }
  add(o: Object3D, char: string, at: V3, size: number, o2: { lean?: number; color?: V3; style?: 'ink' | 'paint' | 'carved'; opacity?: number; hand?: number } = {}): number {
    const i = this.signs.add(char, { position: [0, 0, 0], size, style: o2.style ?? 'ink', color: (o2.color ?? [0.07, 0.065, 0.08]) as [number, number, number], opacity: o2.opacity ?? 1, wet: 0.3, hand: o2.hand ?? 0 });
    this.items.push({ i, at, size, lean: o2.lean ?? 0, o }); return i;
  }
  /** Where every sign's thing stood when the sign was last put there, as one number (a flat list: this runs in every frame and must leave no garbage). */
  private last = new Float64Array(0);
  sync(): void {
    const all = this.items, n = all.length; let last = this.last;
    if (last.length < n) { const more = new Float64Array(n).fill(NaN); more.set(last); last = this.last = more; }
    for (let i = 0; i < n; i++) {
      const t = all[i], o = t.o, p = o.position, r = o.rotation, k = p.x * 3.1 + p.y * 7.3 + p.z * 11.7 + r.y * 13.3 + r.x * 17.9 + r.z * 19.1 + o.scale.x * 23.3 + (o.visible ? 0 : 1000);
      if (last[i] !== k) { last[i] = k; this.put(t); }
    }
  }
  private put(t: Rider['items'][number]): void {
    const o = t.o; o.updateMatrix(); qa.set(t.at[0], t.at[1], t.at[2]).applyMatrix4(o.matrix);
    const c = Math.cos(-t.lean / 2), s = Math.sin(-t.lean / 2), a = o.quaternion; // o then lean about x
    this.signs.place(t.i, [qa.x, qa.y, qa.z], [a.x * c + a.w * s, a.y * c + a.z * s, a.z * c - a.y * s, a.w * c - a.x * s], o.visible ? Math.max(0.0001, t.size * o.scale.x) : 0.0001);
  }
}
export { ink, INK, depthMaterial };
