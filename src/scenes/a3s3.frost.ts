/**
 * III-3: everything that is whole for a long time and then is not. The three letters of silence, the snow on the machine, the heap before the shed.
 * All of it is one mesh cut into pieces; each piece knows its middle, and a group of pieces is one clock in a uniform: -1 = whole, then seconds since it
 * began to go. Cracks open, pieces let go one after the other, tumble and melt on the way down. No work for the processor, one draw call.
 *
 *   const F = new Frost(ctx); F.chunk(part, G.bar, seed); … F.build();      F.go[G.bar] = 0;      F.lift(i, y)
 */
import { BufferAttribute, Vector3, type Mesh } from 'three';
import { depthMaterial, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { Geo, noise2, rng, type Part, type V2, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';
import { P } from './a3s3.plan';
import { strokesOf } from './a3s3.shapes';

/** Groups that go together. */
export const G = { si: 0, bar: 1, n: 2, snowSi: 3, snowBar: 4, snowN: 5, robot: 6, arm: 7, badge: 8, heap: 9, ice: 10, plan: 11 } as const;
const N = 12;
const HEAD = `uniform float uGo[${N}]; uniform vec3 uOff[${N}]; uniform vec4 uWay[${N}]; uniform vec3 uTo;`;
/** way: x = seconds until the last piece lets go, y = how wildly, z = how it falls (metres per second squared), w = seconds until a piece has melted. y < 0: they are gathered at uTo instead. */
const VERT = /* glsl */ `
{ int gi = int(aC.w + .001); float s = fract(aC.w + .001) / .98, T = uGo[gi]; wp += uOff[gi];
  if (T >= 0.) {
    vec4 way = uWay[gi]; vec3 c = aC.xyz + uOff[gi], h = fract(sin(vec3(s * 91.7 + 1., s * 57.3 + 2., s * 33.1 + 3.) + aC.xyz * 3.1) * 437.5), r = wp - c; float w = s * way.x, t = max(T - w, 0.), k;
    if (way.y < 0.) { float g = smoothstep(0., .55, t); c = mix(c, uTo, g) + vec3(0., sin(g * 3.14) * .9, 0.); k = 1. - g * g; }
    else {
      r += (h - .5) * .055 * smoothstep(0., .12, T) * step(.001, way.y); r.x += .02 * sin(T * 70. + s * 40.) * smoothstep(w - .5, w, T) * step(T, w);
      vec3 ax = normalize(h - .5 + vec3(.01)); float a = t * (1. + 3.2 * h.x) * way.y, ca = cos(a), sa = sin(a); r = r * ca + cross(ax, r) * sa + ax * dot(ax, r) * (1. - ca); n = n * ca + cross(ax, n) * sa + ax * dot(ax, n) * (1. - ca);
      c += vec3((h.x - .5) * 2.6, .2 + .9 * h.y, .3 + 1.1 * h.z) * way.y * t; c.y -= .5 * way.z * t * t; c.y = max(c.y, .04); k = 1. - smoothstep(way.w * (.45 + .4 * h.y), way.w * (.8 + .4 * h.y), t);
    }
    wp = c + r * k;
  }
  vK = vec2(smoothstep(0., .7, T), fract(s * 23.7)); }`;
const FRAG = /* glsl */ `
if (kind == 13) { // frost: light caught inside, pale edges, a breath of blue; no two blocks alike, and what has come loose is snow again
  float V = abs(dot(N, normalize(uEye - W))), rim = pow(1. - V, 1.6), vein = smoothstep(.05, .0, abs(texture(uNoise, W.xy * .34 + W.z * .2).g - .5)), top = smoothstep(-.3, .9, N.y);
  vec3 ice = mix(vec3(.40, .50, .70), vec3(.86, .93, 1.), clamp(.30 + .55 * rim + .42 * top + .30 * vein + .35 * (nz.r - .5), 0., 1.));
  C = uNight.x < .02 ? mix(vec3(.93, .95, .97), ice, .5) : shine(ice * mix(vec3(.92), vec3(.34, .46, .74), max(vK.x, vK.y * .75)), N, W); tone = .05 + .16 * (1. - rim) * nz.g + .22 * vein + .25 * vK.y; shadeOf = 0.; lum = 0.;
}`;

export class Frost {
  readonly go = new Float32Array(N).fill(-1);
  private readonly off = new Float32Array(N * 3);
  private readonly way = new Float32Array(N * 4);
  private readonly to = { value: new Vector3() };
  readonly g = new Geo(77);
  private readonly parts: { v0: number; v1: number; c: V3; w: number }[] = [];
  mesh!: Mesh;
  constructor(readonly ctx: SceneCtx) { this.g.paint({ kind: 'snow', color: '#f7f8f4', word: 0, line: 'normal' }); for (let i = 0; i < N; i++) this.how(i, 0.5, 1, 7, 1.4); }
  how(group: number, spread: number, wild: number, fall: number, melt: number): void { this.way.set([spread, wild, fall, melt], group * 4); }
  /** This part of `g` is one piece. seed 0..1 says when it lets go. */
  chunk(part: Part, group: number, seed: number): Part { const b = part.bounds(); this.parts.push({ v0: part.v0, v1: part.v1, c: [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2], w: group + Math.min(0.999, Math.max(0, seed)) * 0.98 }); return part; }
  build(): void {
    const { ctx } = this, geo = this.g.bake(), a = new Float32Array(geo.getAttribute('position').count * 4); for (const p of this.parts) for (let v = p.v0; v < p.v1; v++) { a[v * 4] = p.c[0]; a[v * 4 + 1] = p.c[1]; a[v * 4 + 2] = p.c[2]; a[v * 4 + 3] = p.w; }
    geo.setAttribute('aC', new BufferAttribute(a, 4)); const uniforms = { uGo: { value: this.go }, uOff: { value: this.off }, uWay: { value: this.way }, uTo: this.to };
    const mat = ctx.own(perStage(worldMaterial({ head: '//FROST', vert: VERT, frag: FRAG, uniforms }), '//FROST', `in vec4 aC; out vec2 vK; ${HEAD}`, 'in vec2 vK;')), depth = ctx.own(depthMaterial({ head: `in vec4 aC; ${HEAD}`, vert: VERT.replace('vK = vec2(smoothstep(0., .7, T), fract(s * 23.7));', ''), uniforms }));
    this.mesh = ctx.add(geo, { material: mat, depth }); this.mesh.frustumCulled = false;
  }
  /** Seconds go by for whatever has started. */
  update(dt: number): void { let moving = false; for (let i = 0; i < N; i++) if (this.go[i] >= 0 && this.go[i] < 60) { this.go[i] += dt; if (this.go[i] < this.way[i * 4] + this.way[i * 4 + 3] * 1.4) moving = true; } if (moving) this.ctx.app.shadows.dirty = true; }
  start(...groups: number[]): void { for (const i of groups) if (this.go[i] < 0) this.go[i] = 0; }
  gone(...groups: number[]): void { for (const i of groups) this.go[i] = 90; }
  shift(group: number, x: number, y: number, z: number): void { this.off[group * 3] = x; this.off[group * 3 + 1] = y; this.off[group * 3 + 2] = z; }
  gather(x: number, y: number, z: number): void { this.to.value.set(x, y, z); }
}

/** シーン. Three letters as tall as a house, sawn out of frozen air, old snow lying along their upper edges, icicles below. */
export function silence(F: Frost): void {
  const { g } = F, S = P.shiin.size, r = rng(5);
  [...'シーン'].forEach((char, k) => {
    const ox = P.shiin.x[k], oy = P.shiin.y, oz = P.shiin.z, ice = k, cap = k + 3; let piece = 0;
    for (const [si, s] of strokesOf(char, k === 1 ? 2.2 : 2.05, 4).entries()) {
      const [L, R] = s.side, n = L.length, len = s.mid.reduce((q, p, i) => (i ? q + Math.hypot(p[0] - s.mid[i - 1][0], p[1] - s.mid[i - 1][1]) : 0), 0), cuts = Math.max(2, Math.round(len * 6)), at = (i: number): number => Math.round((i / cuts) * (n - 1));
      // the border between two pieces is a crooked line, the same for both
      const border = (i: number): V2[] => { const a = L[i], b = R[i]; if (i === 0 || i === n - 1) return []; const c = s.mid[Math.min(n - 1, i + 1)], m = s.mid[i], dx = c[0] - m[0], dy = c[1] - m[1]; return [0.33, 0.68].map((t, j) => { const w = (j ? -1 : 1) * r.range(0.25, 0.8); return [a[0] + (b[0] - a[0]) * t + dx * w, a[1] + (b[1] - a[1]) * t + dy * w] as V2; }); };
      const borders = Array.from({ length: cuts + 1 }, (_, i) => border(at(i)));
      for (let c = 0; c < cuts; c++) {
        const a = at(c), b = at(c + 1); if (b <= a) continue; const poly: V2[] = []; for (let i = a; i <= b; i++) poly.push(L[i]); poly.push(...borders[c + 1]); for (let i = b; i >= a; i--) poly.push(R[i]); poly.push(...[...borders[c]].reverse());
        const part = g.plate(poly.map(([x, y]) => [x * S, y * S] as V2), 0.62 + si * 0.02, { color: '#cfe0f0', kind: 'glass', bevel: 0.055, crease: 30, line: 'bold' }).move(ox, oy, oz); F.chunk(part, ice, (piece * 0.37) % 1); piece++;
      }
      // snow on whatever looks up
      for (let i = 0; i + 2 < n; i += 2) {
        const up = L[i + 1][1] > R[i + 1][1] ? L : R, m = s.mid[i + 1], e = up[i + 1], ny = (e[1] - m[1]) / (Math.hypot(e[0] - m[0], e[1] - m[1]) || 1); if (ny < 0.35) continue;
        const a = up[i], b = up[i + 2], h = (0.10 + 0.12 * ny) * (0.7 + 0.6 * noise2(i * 0.7 + k * 5, si)), x = ((a[0] + b[0]) / 2) * S, y = ((a[1] + b[1]) / 2) * S, w = Math.hypot(b[0] - a[0], b[1] - a[1]) * S * 1.45 + 0.12;
        const part = g.ico(0.5, 2, { color: '#f7f8f4', kind: 'snow', line: 'thin' }).noise(0.12, 2.2, i + k * 7).scale(w, h * 1.7, 0.80).rotZ(Math.atan2(b[1] - a[1], b[0] - a[0]) + (b[0] < a[0] ? Math.PI : 0)).move(ox + x, oy + y - h * 0.10, oz); F.chunk(part, cap, r());
      }
      // icicles
      for (let i = 1; i < n - 1; i += 2) { const dn = L[i][1] < R[i][1] ? L : R, e = dn[i], m = s.mid[i]; if ((e[1] - m[1]) / (Math.hypot(e[0] - m[0], e[1] - m[1]) || 1) > -0.4 || r.chance(0.35)) continue; const h = r.range(0.25, 0.85); const part = g.cone(0.045 + h * 0.05, h, { sides: 5, color: '#dcebf6', kind: 'glass', line: 'thin' }).rotX(Math.PI).move(ox + e[0] * S, oy + e[1] * S + 0.05, oz + r.range(-0.15, 0.2)); F.chunk(part, ice, r() * 0.5); }
    }
  });
}

/** What slid off the roof in all those winters and closed the shed: lumps on lumps. */
export function heap(F: Frost, land: (x: number, z: number) => number): void {
  const { g } = F, [hx, , hz] = P.heap, [RX, RZ] = P.heapR, r = rng(19); let n = 0;
  const lump = (x: number, z: number, y: number, R: number): void => { F.chunk(g.ico(R, 2, { color: '#f7f8f4', kind: 'snow', line: 'normal', id: 40 }).noise(R * 0.22, 1.3 / R, n * 1.7).scale(1.25, 0.84, 1).rotY(r() * 6).move(x, y, z), G.heap, 0.10 + 0.80 * (Math.abs(x - 7.6) / 9) + r() * 0.08); n++; };
  for (const [u, v, R] of [[-0.55, 0.1, 1.25], [-0.05, 0.0, 1.55], [0.42, 0.05, 1.25], [0.80, 0.0, 0.85], [-0.90, 0.15, 0.75], [-0.35, 0.62, 0.85], [0.18, 0.66, 0.95], [0.60, 0.60, 0.70], [-0.72, 0.66, 0.55], [-0.15, -0.55, 1.1], [0.55, -0.6, 0.9], [-0.68, -0.5, 0.9]] as const) { const x = hx + u * RX, z = hz + v * RZ; lump(x, z, land(x, z) + R * 0.36, R); }
  for (const [u, v, y, R] of [[-0.30, -0.10, 1.35, 1.02], [0.18, -0.15, 1.45, 0.98], [-0.05, -0.22, 2.12, 0.66], [0.50, -0.1, 1.05, 0.70], [-0.62, -0.1, 0.95, 0.72]] as const) lump(hx + u * RX, hz + v * RZ, y, R);
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, x = hx + Math.cos(a) * RX * 1.12, z = hz + 0.3 + Math.sin(a) * RZ * 1.05; lump(x, z, land(x, z) + 0.08, r.range(0.18, 0.32)); }
}

type At = (joint: 'chest' | 'head' | 'armB' | 'hand' | 'footR' | 'footL' | 'legL' | 'armA' | 'armS' | 'hips', at: V3) => V3;
/** The snow of many winters on somebody who has not moved. `at` = where a point of the standing model is now. */
export function snowOnMachine(F: Frost, at: At): void {
  const S = P.robotS, { g } = F, r = rng(29), blob = (p: V3, w: number, h: number, d: number, group: number, tilt = 0): void => { F.chunk(g.ico(0.5, 2, { color: '#f7f8f4', kind: 'snow', line: 'normal' }).noise(0.10, 2.4, p[0] * 3 + p[1]).scale(w * S, h * S, d * S).rotZ(tilt).move(p[0], p[1], p[2]), group, r()); };
  const cap = (p: V3, R: number, h: number, group: number): void => { F.chunk(g.lathe([[R * 0.72, -0.05], [R * 1.04, 0.0], [R * 1.0, h * 0.40], [R * 0.68, h * 0.80], [R * 0.30, h * 0.98], [0, h]], { sides: 14, color: '#f7f8f4', kind: 'snow', crease: 80, line: 'normal' }).noise(0.05, 1.6, p[0]).scale(S).move(p[0], p[1], p[2]), group, r()); };
  cap(at('head', [0.22, 8.18, -0.10]), 0.50, 0.40, G.robot); // on its hat
  for (const [x, z, w, h, d] of [[-0.42, 0.10, 1.05, 0.55, 1.25], [0.62, 0.15, 0.62, 0.42, 1.0], [0.1, -0.55, 1.3, 0.5, 0.7], [-0.05, 0.80, 0.95, 0.62, 0.42]] as const) blob(at('head', [x, 7.70 + h * 0.18, z]), w, h, d, G.robot); // round the hat
  for (const [x, z, w, h, d] of [[-0.82, 0.25, 0.75, 0.42, 1.0], [0.86, 0.30, 0.7, 0.40, 1.0], [-0.55, 0.72, 0.7, 0.28, 0.42], [0.5, 0.75, 0.66, 0.26, 0.40]] as const) blob(at('chest', [x, 5.42 + h * 0.10, z]), w, h, d, G.robot); // collar
  blob(at('armA', [1.42, 5.30, 0.05]), 1.0, 0.55, 0.95, G.robot, -0.2); blob(at('armS', [-1.36, 5.16, 0.10]), 0.78, 0.45, 0.75, G.robot, 0.2);
  { const a = at('hips', [0.0, 2.75, 1.15]); blob([a[0], a[1] + 0.12, a[2] + 0.35], 1.75, 0.55, 1.25, G.robot); } // in its lap
  for (const f of ['footL', 'footR'] as const) { const s = f === 'footL' ? 1 : -1, p = at(f, [s * 0.58, 0.30, 0.95]); blob([p[0], p[1] + 0.05, p[2] - 0.05], 0.98, 0.36, 0.62, G.robot); }
  // along the arm: this is what hides the word on it
  for (let i = 0; i < 7; i++) { const t = i / 6, p = at('armB', [1.42, 2.25 - t * 2.35, 0.05]); blob([p[0] - 0.06, p[1] + 0.13, p[2] + 0.13], 0.72, 0.48 + 0.12 * Math.sin(i * 2.2), 0.62, G.arm); }
  { const p = at('hand', [1.42, -1.05, 0.05]); blob([p[0] + 0.05, p[1] + 0.20, p[2]], 0.85, 0.42, 0.8, G.arm); }
  { const p = at('chest', [-0.72, 4.64, 1.12]); for (const [x, y, z, w, h, d, t] of [[-0.05, 0.13, 0.03, 0.70, 0.36, 0.30, 0.10], [-0.14, -0.07, 0.04, 0.42, 0.34, 0.26, -0.25], [0.17, 0.05, 0.06, 0.30, 0.24, 0.22, 0.3], [-0.24, -0.24, 0.05, 0.17, 0.26, 0.16, 0.1]] as const) blob([p[0] + x * S, p[1] + y * S, p[2] + z * S], w, h, d, G.badge, t); } // stuck to the plate, not a ball: one corner of the plate looks out
}
