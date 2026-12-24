/** III-D: the two places on the way up. A tunnel, where there is only the searchlight and somebody's shadow; and the viaduct above the clouds. */
import { Mesh, Vector4 } from 'three';
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { INK } from '../core/look-palette';
import { curve, Geo, lerp, rng, type V2, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';
import { bank } from './a3s1.land';
import { BAY, C, MAIN } from './a3d.plan';
import type { Sky } from './a3d.sky';
import { bay } from './a3d.vale';
import { rails } from './a3d.yard';

/** Above the clouds: middle of that stretch. */ export const CLOUDS = -2400;
/** The tunnel: where the end wall stands. The train comes from the right. */ export const TUNNEL = { x: -900, y: 0, z: 0, far: 15 } as const;

export async function clouds(ctx: SceneCtx, sky: Sky): Promise<void> {
  const n = 24, x0 = CLOUDS + (n / 2) * BAY.w; ctx.instances(bay(), Array.from({ length: n }, (_, i) => ({ at: [x0 - BAY.w * (i + 0.5), MAIN.y, MAIN.z] as V3 })), { shadow: false }); await ctx.breathe();
  const g = ctx.geo(51); g.paint({ word: C.ground }); rails(g, x0 - n * BAY.w, x0, MAIN.y, MAIN.z, { sleepers: 0 }); ctx.add(g, { shadow: false }); const f = ctx.geo(52); f.paint({ word: C.ground });
  await sea(ctx, f, CLOUDS, [11, 8.4, 1.5, -5, -11, -17.5, -25, -34, -45, -58, -73, -90, -108], 62, -8.6); ctx.add(f, { material: sky.far, shadow: false });
}
/** Row behind row of clouds, cut from paper, and a floor under them. */
export async function sea(ctx: SceneCtx, f: Geo, cx: number, rows: readonly number[], w: number, y: number): Promise<void> {
  const r = rng(41); for (const [k, z] of rows.entries()) { const near = Math.min(0, z), half = 5.4 - near * 0.085, a = cx - w + near * 0.85, b = cx + w - near * 0.85; for (let x = a + (k % 2) * half * 0.8, i = 0; x < b; x += half * r.range(1.45, 2.05), i++) bank(f, x, (z > 6 ? y - 1.6 : y) + r.range(-0.7, 0.7) + near * 0.020, z + r.range(-0.6, 0.6), half * r.range(2.2, 3.4), half * r.range(0.62, 0.95), 5 + (i % 3), i % 2 > 0, 100 * k + i, z < -20 ? 3 : 5); if (k % 3 === 2) await ctx.breathe(); }
  f.quad([cx - 260, y - 4.4, 40], [cx + 260, y - 4.4, 40], [cx + 260, y - 4.4, -138], [cx - 260, y - 4.4, -138], { kind: 'matte', color: '#2a3868', line: 'thin' });
}

/** Outline of the fox as it sits, seen from the side, looking to the left. One metre tall, feet at 0. */
const FOX: readonly V2[] = [[-0.02, 0], [-0.10, 0.30], [-0.16, 0.44], [-0.30, 0.50], [-0.47, 0.54], [-0.50, 0.58], [-0.34, 0.66], [-0.22, 0.74], [-0.20, 0.98], [-0.09, 0.80], [-0.02, 0.80], [0.04, 0.99], [0.09, 0.72], [0.12, 0.56], [0.26, 0.38], [0.33, 0.18], [0.32, 0]];
const TAIL: readonly V2[] = [[0, 0], [0.10, 0.02], [0.30, 0.10], [0.46, 0.28], [0.50, 0.50], [0.42, 0.66], [0.36, 0.44], [0.24, 0.26], [0.06, 0.14]];

export interface Tunnel { /** x: how far the wall has gone by, y: light 0..1, zw: middle of the round of light */ u: Vector4; shade: Mesh; tail: Mesh; ribs: Mesh[] }
export async function tunnel(ctx: SceneCtx): Promise<Tunnel> {
  const u = new Vector4(0, 0, TUNNEL.y + 3.1, TUNNEL.z), T = TUNNEL, xw = T.x - T.far;
  // the end wall: courses of stone that one only sees where the light falls
  const g = new Geo(61); g.paint({ word: 63, kind: 'matte', color: '#8d93a8', line: 'thin' }); g.quad([xw, -3, 16], [xw, -3, -16], [xw, 15, -16], [xw, 15, 16]);
  const mat = ctx.own(perStage(worldMaterial({ head: '//#TUN', uniforms: { uTun: { value: u } }, frag: `{ vec2 q = vec2(W.z + uTun.x, W.y); float row = floor(q.y / .62), sx = q.x / 1.25 + mod(row, 2.) * .5; vec2 b = vec2(fract(sx), fract(q.y / .62)); float h = fract(sin(dot(vec2(floor(sx), row), vec2(12.98, 78.2))) * 437.5), gap = min(min(b.x, 1. - b.x) * 1.25, min(b.y, 1. - b.y) * .62);
    vec2 d = vec2(W.z - uTun.w, W.y - uTun.z); float r = length(d) + (nz.r - .5) * .22, lit = smoothstep(4.35, 4.15, r) * uTun.y, rim = smoothstep(4.35, 3.6, r) * (1. - .35 * smoothstep(3.4, .2, r)), spill = exp(-max(r - 4.2, 0.) * .55) * .16 * uTun.y;
    C = mix(vec3(.98, .80, .50), vec3(1., .93, .74), smoothstep(4., 1.2, r)) * (.86 + .16 * h) * (1. - .42 * smoothstep(.045, .015, gap)); C = mix(vec3(.030, .036, .075) + vec3(.30, .20, .09) * spill * (.7 + .6 * h), C * (.72 + .28 * rim), lit); C /= max(uAmb + uKey * .5, vec3(.05)); shadeOf = 0.; tone = 0.; fog = 0.; line = 0.; }` }), '//#TUN', '', 'uniform vec4 uTun;')); ctx.add(g, { material: mat, shadow: false }).frustumCulled = false;
  // what the light throws on it: a fox, for once as big as it feels
  const dark = (o: readonly V2[]): Geo => { const s = new Geo(62); s.paint({ word: 63, kind: 'ink', color: '#120f1c', line: 'thin' }); s.poly(o.map(([a, b]) => [0, b, a] as V3), { double: true }); return s; }, shade = ctx.prop(dark(curve(FOX.map(([a, b]) => [a, b, 0] as V3), 17, true).length ? FOX : FOX), { shadow: false }), tail = ctx.prop(dark(TAIL), { shadow: false }); for (const m of [shade, tail]) { m.position.set(xw + 0.12, T.y, T.z); m.visible = false; }
  // the bed, and ribs of stone that come towards us
  const b = new Geo(63); b.paint({ word: 63 }); b.box(T.far + 14, 0.1, 34, { color: '#0c0f1c', kind: 'matte', line: 'thin' }).move(T.x - T.far / 2 + 6, T.y - 0.42, T.z); b.box(T.far + 13, 0.1, 3.4, { color: '#1b2036', kind: 'matte', line: 'thin' }).move(T.x - T.far / 2 + 6, T.y - 0.28, T.z); rails(b, xw, T.x + 12, T.y, T.z, { word: 63, sleepers: 0 }); ctx.add(b, { shadow: false }); await ctx.breathe();
  const ribs: Mesh[] = []; for (let i = 0; i < 4; i++) { const q = new Geo(64); q.paint({ word: 63, kind: 'stone', color: '#2c3148', line: 'normal' }); const N = 15; q.sheet(N, 2, (s, t) => { const a = lerp(-0.12, 1.12, s) * Math.PI, R = 4.6 + (t > 0.5 ? 1.8 : 0), w = t < 0.25 ? 0.5 : 0; return [w, 1.3 + Math.sin(a) * R, Math.cos(a) * R]; }, { double: true }); const m = ctx.prop(q, { shadow: false }); m.position.set(T.x - i * 5, T.y, T.z); m.visible = false; ribs.push(m); }
  void INK; return { u, shade, tail, ribs };
}
