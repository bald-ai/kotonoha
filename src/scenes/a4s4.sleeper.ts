/**
 * The fox, asleep on the end of the scarf, covered in handwriting. This one is folded for a single picture, the last one of the game: a round back, the
 * tail once round everything, the chin on it, two ears that listen a little even now. Every facet carries a piece of the real page.
 *
 *   const s = new Sleeper(ctx, ink, frag); s.place([x, y, z], yaw, size);
 *   s.eye = 1                      it opens one eye      s.ear = 1   one ear stands up      s.visible = false
 */
import { Vector4, type Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { CH_ALWAYS, hash3, type Geo, type V3 } from '../kit/geo';
import type { LetterInk } from './a4s4.page';
import { candle, ROOM, ROOM_HEAD } from './a4s4.sill';

/** Reads the page on any facet: uv = metres in the plane of the facet, seen from outside, so nothing is ever mirrored. */
export const PAGE_HEAD = /* glsl */ `uniform sampler2D tPage; uniform vec4 uPg2;`;
export const PAGE_SURFACE = /* glsl */ `
  if (kind == 4 && uPg2.w > 0.) {
    float k = floor((floor(vAux.x + .5)) * .25); vec2 q = uv / uPg2.z; float a = (fract(k * .273 + .11) - .5) * .7; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
    vec2 pg = vec2(fract(k * .371 + .13), fract(k * .619 + .37)) * (uPg2.xy - vec2(12., 9.)) + 5. - q; vec2 pu = vec2(1. - pg.x / uPg2.x, 1. - pg.y / uPg2.y), gx = dFdx(q) / uPg2.xy, gy = dFdy(q) / uPg2.xy;
    vec4 i4 = textureGrad(tPage, pu, gx * .75, gy * .75); wrote_ = min(1., smoothstep(.46, .54, i4.b) * i4.r * 1.3) * uPg2.w * step(0., pu.x) * step(pu.x, 1.) * step(0., pu.y) * step(pu.y, 1.);
  }`;

const PAPER = '#f6efdf', DIM = '#ddd3c2', INK = '#17151b', EAR = '#cdb9ad';
type Ring = readonly V3[];

function model(g: Geo): void {
  const on = { word: CH_ALWAYS, line: 'thin', kind: 'paper' } as const, f = (color: string, ...p: V3[]): void => { g.poly(p, { ...on, color, id: g.newId(), shade: 0.97 + 0.03 * hash3(p[0][0], p[0][1], p[0][2], 4) }); };
  /** Facets between two rings of points, wound so that they look outwards. */
  const wall = (a: Ring, b: Ring, color = PAPER, closed = true): void => { const n = a.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; if ((i + a.length) % 2) { f(color, a[i], a[j], b[j]); f(color, a[i], b[j], b[i]); } else f(color, a[i], a[j], b[j], b[i]); } };

  // the back: a loaf of ten folds with a ridge along the spine
  const C: V3 = [0.32, 0, -0.42], ring = (y: number, rx: number, rz: number, turn: number, dx = 0): Ring => Array.from({ length: 11 }, (_, i): V3 => { const a = ((i + turn) / 11) * Math.PI * 2, k = 1 + 0.07 * (hash3(i, y * 10, 3, 7) - 0.5); return [C[0] + dx + Math.sin(a) * rx * k, y + 0.05 * (hash3(i, 2, y * 7, 3) - 0.5), C[2] + Math.cos(a) * rz * k]; });
  const r0 = ring(0.0, 2.02, 1.16, 0), r1 = ring(0.66, 2.12, 1.20, 0.35, 0.02), r2 = ring(1.24, 1.60, 0.86, 0.1, 0.06), r3 = ring(1.60, 0.86, 0.36, 0.3, 0.12);
  wall(r0, r1); wall(r1, r2); wall(r2, r3); f(PAPER, ...r3);

  // the haunch, one big fold on the right
  const h: V3[] = [[0.98, 0.10, 1.02], [2.10, 0.04, 0.72], [2.42, 0.62, 0.30], [2.02, 1.16, 0.18], [1.30, 1.12, 0.52], [0.92, 0.66, 0.86]], m: V3 = [1.68, 0.62, 0.92]; for (let i = 0; i < 6; i++) f(i === 3 || i === 4 ? PAPER : i === 1 ? DIM : PAPER, h[i], h[(i + 1) % 6], m);

  // the tail: from behind on the right, round the front, to the chin. The last third has been in the ink
  const way: V3[] = [[2.52, 0.34, 0.10], [2.56, 0.32, 0.86], [1.92, 0.33, 1.42], [0.96, 0.34, 1.64], [-0.04, 0.33, 1.66], [-0.92, 0.29, 1.56], [-1.62, 0.20, 1.34], [-2.24, 0.06, 1.02]], wide = [0.16, 0.34, 0.45, 0.50, 0.47, 0.38, 0.23, 0.0];
  const cut = way.map((p, i): Ring => { const a = way[Math.max(0, i - 1)], b = way[Math.min(7, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, w = wide[i], up = Math.min(p[1], w * 0.80), s = nz > 0 ? 1 : -1; return [[p[0] + nx * w * s, p[1] - up, p[2] + nz * w * s], [p[0] + nx * w * 0.92 * s, p[1] + w * 0.10, p[2] + nz * w * 0.92 * s], [p[0] + nx * w * 0.15 * s, p[1] + w * 0.82, p[2] + nz * w * 0.15 * s], [p[0] - nx * w * 0.86 * s, p[1] + w * 0.20, p[2] - nz * w * 0.86 * s], [p[0] - nx * w * 0.86 * s, p[1] - up, p[2] - nz * w * 0.86 * s]]; });
  for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) { const a = cut[i], b = cut[i + 1], black = i >= 5; const q: V3[] = i === 6 ? [a[k], a[k + 1], b[0]] : [a[k], a[k + 1], b[k + 1], b[k]]; if (black || i !== 4) f(black ? INK : k === 0 ? DIM : PAPER, ...q); else { const e = (u: V3, v: V3, t: number): V3 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t], t0 = k % 2 ? 0.86 : 0.38, t1 = k % 2 ? 0.38 : 0.86, p0 = e(a[k], b[k], t0), p1 = e(a[k + 1], b[k + 1], t1); f(k === 0 ? DIM : PAPER, a[k], a[k + 1], p1, p0); f(INK, p0, p1, b[k + 1], b[k]); } }

  // the head: a wedge, chin on the tail, looking towards the cups
  const yaw = -0.74, c = Math.cos(yaw), s = Math.sin(yaw), tilt = 0.13, roll = -0.10, at: V3 = [-1.02, 0.80, 1.02], K = 1.12, P = (x: number, y: number, z: number): V3 => { let X = x * K, Y = y * K, Z = z * K; { const a = X * Math.cos(roll) - Y * Math.sin(roll), b = X * Math.sin(roll) + Y * Math.cos(roll); X = a; Y = b; } { const a = Y * Math.cos(tilt) - Z * Math.sin(tilt), b = Y * Math.sin(tilt) + Z * Math.cos(tilt); Y = a; Z = b; } return [at[0] + X * c + Z * s, at[1] + Y, at[2] - X * s + Z * c]; };
  const N = P(0, 0.0, 1.16), B = P(0, 0.25, 0.60), T = P(0, 0.54, 0.10), O = P(0, 0.50, -0.36);
  for (const e of [1, -1]) {
    const w = (color: string, ...p: V3[]): void => f(color, ...(e > 0 ? p : [...p].reverse())), M = P(e * 0.21, 0.0, 0.62), Q = P(e * 0.60, 0.02, 0.10), R = P(e * 0.86, -0.10, -0.26), U = P(e * 0.36, 0.44, 0.02), V = P(e * 0.46, 0.34, -0.36), J = P(e * 0.10, -0.20, 0.72), G = P(e * 0.42, -0.26, 0.02);
    w(PAPER, N, M, B); w(PAPER, B, M, Q, U); w(PAPER, B, U, T); w(PAPER, U, Q, R); w(DIM, U, R, V); w(PAPER, T, U, V, O); w(DIM, N, J, M); w(DIM, M, J, G, Q); w(DIM, Q, G, R);
    // ears: long, laid back a little, folded along the middle, the darker side inside
    const i0 = P(e * 0.10, 0.52, -0.02), i1 = P(e * 0.50, 0.40, -0.10), i2 = P(e * 0.30, 0.44, -0.40), tip = e > 0 ? P(0.66, 1.10, -0.92) : P(-0.50, 1.26, -0.72), mid = P(e * 0.34, 0.62, 0.02);
    w(PAPER, i0, mid, tip); w(PAPER, mid, i1, tip); w(DIM, i1, i2, tip); w(PAPER, i2, i0, tip); const n0 = P(e * 0.20, 0.60, 0.012), n1 = P(e * 0.42, 0.52, -0.015), n2 = e > 0 ? P(0.55, 0.95, -0.62) : P(-0.45, 1.04, -0.48), n3 = P(e * 0.33, 0.655, 0.045); w(EAR, n0, n3, n2); w(EAR, n3, n1, n2);
  }
  // nose
  const n = 0.082; g.poly([P(-n, 0.055, 1.12), P(n, 0.055, 1.12), P(n * 0.5, -0.05, 1.19), P(-n * 0.5, -0.05, 1.19)].reverse() as V3[], { color: INK, kind: 'matte', word: CH_ALWAYS, double: true }); f(INK, P(-n, 0.055, 1.125), P(0, 0.09, 1.02), P(n, 0.055, 1.125)); f(INK, P(-n, 0.05, 1.13), P(n, 0.05, 1.13), P(0, -0.06, 1.20));
}
/** Where the lids are, for the closed and the open eye: middle, then its left and right end, on the two sides of the head. */
function eyes(g: Geo, open: boolean): void {
  const yaw = -0.74, c = Math.cos(yaw), s = Math.sin(yaw), tilt = 0.13, roll = -0.10, at: V3 = [-1.02, 0.80, 1.02], K = 1.12, P = (x: number, y: number, z: number): V3 => { let X = x * K, Y = y * K, Z = z * K; { const a = X * Math.cos(roll) - Y * Math.sin(roll), b = X * Math.sin(roll) + Y * Math.cos(roll); X = a; Y = b; } { const a = Y * Math.cos(tilt) - Z * Math.sin(tilt), b = Y * Math.sin(tilt) + Z * Math.cos(tilt); Y = a; Z = b; } return [at[0] + X * c + Z * s, at[1] + Y, at[2] - X * s + Z * c]; };
  const on = { word: CH_ALWAYS, kind: 'matte', line: 'thin' } as const;
  for (const e of [1, -1]) {
    if (open && e > 0) { const mid = P(e * 0.315, 0.252, 0.365), ax = P(e * 0.315 + e * 0.062, 0.252, 0.365 - 0.066), ay = P(e * 0.315 - e * 0.045, 0.252 + 0.108, 0.365 - 0.02), d = (a: V3): V3 => [a[0] - mid[0], a[1] - mid[1], a[2] - mid[2]], u = d(ax), v = d(ay), ring = (k: number, off: number, ox = 0, oy = 0): V3[] => Array.from({ length: 14 }, (_, i): V3 => { const a = (i / 14) * Math.PI * 2, p = Math.cos(a) * k + ox, q = Math.sin(a) * k + oy; return [mid[0] + u[0] * p + v[0] * q - 0.012 * off, mid[1] + u[1] * p + v[1] * q + 0.012 * off, mid[2] + u[2] * p + v[2] * q + 0.022 * off]; }); g.poly(ring(1, 1.0), { color: INK, double: true, ...on }); g.poly(ring(0.30, 1.6, 0.25, 0.38), { color: '#fffdf4', double: true, ...on }); continue; }
    const pts = Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8, x = 0.205 + 0.205 * t, z = 0.500 - 0.255 * t, y = 0.262 - 0.052 * Math.sin(t * Math.PI) + 0.012 * t, p = P(e * x, y, z); return [p[0] - (e < 0 ? 0.012 : -0.004), p[1] + 0.012, p[2] + 0.016]; });
    g.tube(pts, (t) => 0.012 + 0.017 * Math.sin(t * Math.PI), { sides: 5, color: INK, ...on });
  }
}

/** One ear, the one that lies back: it turns about its root until it stands. Everything within a hand's breadth of the line from root to tip goes with it, the tip most of all. */
const LISTEN = ((): string => {
  const yaw = -0.74, c = Math.cos(yaw), s = Math.sin(yaw), tilt = 0.13, roll = -0.10, at: V3 = [-1.02, 0.80, 1.02], K = 1.12, P = (x: number, y: number, z: number): V3 => { let X = x * K, Y = y * K, Z = z * K; { const a = X * Math.cos(roll) - Y * Math.sin(roll), b = X * Math.sin(roll) + Y * Math.cos(roll); X = a; Y = b; } { const a = Y * Math.cos(tilt) - Z * Math.sin(tilt), b = Y * Math.sin(tilt) + Z * Math.cos(tilt); Y = a; Z = b; } return [at[0] + X * c + Z * s, at[1] + Y, at[2] - X * s + Z * c]; };
  const root = P(0.30, 0.45, -0.16), tip = P(0.66, 1.10, -0.92), up = P(0.52, 1.36, -0.34), v = (p: V3): string => `vec3(${p.map((q) => q.toFixed(4)).join(', ')})`;
  return `{ vec3 r = ${v(root)}, d = ${v(tip)} - r, u = ${v(up)} - r; float l = dot(d, d), k = clamp(dot(position - r, d) / l, 0., 1.), off = length(position - r - d * k); wp += uHow.y * smoothstep(.34, .20, off) * k * (u - d); }`;
})();

export class Sleeper {
  readonly body: Mesh; private readonly shut: Mesh; private readonly awake: Mesh; private readonly how = new Vector4(0, 0, 0, 0);
  /** Handwriting on it, 0..1. */ private readonly pg: { value: Vector4 };
  constructor(ctx: SceneCtx, ink: LetterInk, sign = 0.235) {
    const L = ink.layout; this.pg = { value: new Vector4(L.w, L.h, sign, 1) }; const vert = '{ float up = smoothstep(.15, 1.5, position.y); wp.y += up * (.030 * sin(uTime * 1.15) + uHow.x); wp.x += up * .006 * sin(uTime * 1.15 + .8); }' + LISTEN;
    const mat = ctx.own(worldMaterial({ uniforms: { ...ink.uniforms, uPg2: this.pg, uHow: { value: this.how }, uCandle: candle }, head: ROOM_HEAD + PAGE_HEAD, vert, surface: PAGE_SURFACE, frag: ROOM })); mat.vertexShader = mat.vertexShader.replace('void main() {', 'uniform vec4 uHow;\nvoid main() {');
    const g = ctx.geo(131), a = ctx.geo(132), b = ctx.geo(133); model(g); eyes(a, false); eyes(b, true); this.body = ctx.prop(g, { material: mat }); this.shut = ctx.prop(a, { material: mat, shadow: false }); this.awake = ctx.prop(b, { material: mat, shadow: false }); this.awake.visible = false;
  }
  private size = 1;
  place(at: V3, yaw = 0, size = 1): this { this.size = size; for (const m of [this.body, this.shut, this.awake]) { m.position.set(...at); m.rotation.y = yaw; m.scale.setScalar(size); } return this; }
  set visible(on: boolean) { this.body.visible = on; this.shut.visible = on && !this.open; this.awake.visible = on && this.open; }
  get visible(): boolean { return this.body.visible; }
  private open = false;
  /** One eye. */
  set eye(on: boolean) { this.open = on; this.visible = this.body.visible; }
  /** Flat or tall for a moment: it has just let itself fall. */
  squash(k: number): void { const n = this.size; for (const m of [this.body, this.shut, this.awake]) m.scale.set(n * (1 + (1 - k) * 0.16), n * k, n * (1 + (1 - k) * 0.16)); }
  /** It lifts itself a little: a sigh, a shrug. */
  set lift(k: number) { this.how.x = k; }
  /** One ear, 0 as it sleeps .. 1 upright. The eyes stay shut. */
  set ear(k: number) { this.how.y = k; }
  /** How dark the writing is. */
  set ink(k: number) { this.pg.value.w = k; }
}
