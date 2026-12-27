/**
 * III-D: what lies beyond the station. The viaduct that carries the line out to the left, high over the valley; the valley itself with everything she has
 * done, small and lit; ridges; and far behind the other viaduct, on which the line climbs on to the summit. Also the place at the top.
 */
import type { Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { PIGMENT as Q } from '../core/look-palette';
import type { Lights } from '../game/lamps';
import { clamp, curve, fbm2, Geo, lerp, mix, noise2, rng, smoothstep, type V2, type V3 } from '../kit/geo';
import { SNOW, WOOD_D } from './a3d.cars';
import { BAY, C, MAIN, P, RING, TOP } from './a3d.plan';
import type { Sky } from './a3d.sky';
import { sea } from './a3d.away';
import { G, rails } from './a3d.yard';

const STONE = '#6f7690', STONE_D = '#4d5470', FLOOR = -36;

/** One arch: half a pier on each side, the ring of cut stones, the wall above it, a parapet with snow. */
export function bay(): Geo {
  const g = new Geo(21), W = BAY.w, R = W / 2 - 0.62, spring = -4.0, D = 1.32; g.paint({ word: C.ground, kind: 'stone', color: STONE });
  const arch = (r: number, n = 16): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [Math.cos(a) * r, spring + Math.sin(a) * r * 1.02] as V2; });
  // the wall with its hole, front only: nobody ever sees the back
  { const o: V2[] = [[-W / 2, spring - 0.4], [-R, spring - 0.4], ...arch(R), [R, spring - 0.4], [W / 2, spring - 0.4], [W / 2, -0.32], [-W / 2, -0.32]]; g.plate(o, 0.1, { line: 'normal' }).move(0, 0, D - 0.05); }
  // under the arch: dark
  g.sheet(16, 1, (u, v) => { const a = u * Math.PI, z = lerp(-D, D, v); return [Math.cos(a) * R, spring + Math.sin(a) * R * 1.02, z]; }, { color: STONE_D, double: true, line: 'thin' }).shade(0.25, 0.55);
  // cut stones around it
  for (let i = 0; i < 15; i++) { const a = Math.PI - ((i + 0.5) / 15) * Math.PI, k = i === 7 ? 1.25 : 1; g.box(0.62, 0.42 * k, 0.12, { color: i % 2 ? '#7f879f' : '#737b94', line: 'thin' }).move(0, R + 0.02, 0).rotZ(a - Math.PI / 2).move(0, spring * 1 + 0, D + 0.03); }
  // piers, wider towards the foot; a course every three metres with snow on it
  for (const s of [-1, 1]) { const x = s * W / 2; g.sheet(1, 6, (u, v) => { const y = lerp(-BAY.deep, spring - 0.3, v), w = 0.62 + 0.035 * (spring - y) * 0.5; return [x + (s < 0 ? lerp(0, w, u) : lerp(-w, 0, u)), y, D + 0.03 * (spring - y) * 0.5]; }, { line: 'normal' }); g.sheet(1, 6, (u, v) => { const y = lerp(-BAY.deep, spring - 0.3, v), w = 0.62 + 0.035 * (spring - y) * 0.5, z = D + 0.03 * (spring - y) * 0.5; return [x - s * w, y, s > 0 ? lerp(-z, z, u) : lerp(z, -z, u)]; }, { color: STONE_D, line: 'thin' }).shade(0.4, 0.6);
    for (let y = spring - 0.55, k = 0; y > -26; y -= 3.4 + k * 0.4, k++) { const w = 0.62 + 0.035 * (spring - y) * 0.5, z = D + 0.03 * (spring - y) * 0.5; g.box(w + 0.12, 0.2, z * 2 + 0.24, { color: '#7f879f', line: 'thin' }).move(x - s * (w - 0.12) / 2, y, 0); g.box(w + 0.12, 0.09, 0.30, { color: SNOW, kind: 'snow', line: 'thin' }).move(x - s * (w - 0.12) / 2, y + 0.19, z + 0.03); } }
  // course under the parapet, the parapet, a long back of snow with tongues
  g.box(W, 0.18, 0.26, { color: '#7f879f', line: 'thin' }).move(0, -0.50, D + 0.05); g.box(W, 0.52, 0.24, { line: 'normal' }).move(0, -0.32, D + 0.02); for (let i = 0; i < 4; i++) g.box(0.03, 0.4, 0.02, { color: STONE_D, line: 'thin' }).move((i - 1.5) * W / 4 + 0.3, -0.28, D + 0.15);
  g.sheet(12, 4, (u, v) => { const x = (u - 0.5) * W, a = v * Math.PI, q = Math.sin(u * Math.PI * 2) ; return [x, 0.19 + Math.sin(a) * 0.11 - (v > 0.9 || v < 0.1 ? 0.10 + 0.07 * q * q : 0), D + 0.02 + Math.cos(a) * -0.21]; }, { color: SNOW, kind: 'snow', double: true, line: 'thin' }).smooth(70);
  g.box(W, 0.12, D * 2, { color: SNOW, kind: 'snow', line: 'thin' }).move(0, -0.30, -0.1);
  return g;
}

/** Everything west of the edge and below it. */
export async function vale(ctx: SceneCtx, sky: Sky, L: Lights): Promise<void> {
  ctx.instances(bay(), Array.from({ length: BAY.n }, (_, i) => ({ at: [P.edge - BAY.w * (i + 0.5), MAIN.y, MAIN.z] as V3 })), { shadow: false }); await ctx.breathe();
  const g = ctx.geo(22); g.paint({ word: C.ground }); rails(g, P.edge - BAY.w * BAY.n, P.edge, MAIN.y, MAIN.z, { sleepers: 0 });
  // the rock on which the station stands: what one sees of it from the bridge
  const rock = (x: number, z: number, k: number): number => 1.2 * noise2(x * 0.35 + z * 0.4, k * 3.1) + 0.5 * noise2(x * 0.9 + z, k * 7.3); g.sheet(30, 12, (u, v) => { const t = 1 - v, a = u * 26, x = a < 13 ? P.edge - 0.2 : P.edge - 0.2 + (a - 13) * 2.2, z = a < 13 ? lerp(-9, 9.8, a / 13) : 9.8; return [x - (a < 14 ? 1 : 0.2) * (t * 5 + rock(a, 0, t) * Math.min(1, t * 6)), lerp(land0(z), -34, t ** 1.1), z + (a >= 12 ? 1 : 0) * (t * 4 + rock(a, 5, t) * Math.min(1, t * 6))]; }, { kind: 'rock', color: '#4c567a', line: 'normal', double: true }).smooth(34); ctx.add(g, { shadow: false }); await ctx.breathe();

  const f = ctx.geo(23), r = rng(8); f.paint({ word: C.ground });
  // the floor of the valley, a river that is already 川 on it
  const mid = (z: number): number => -56 + 5 * Math.sin((z + 40) * 0.05), h = (x: number, z: number): number => FLOOR + 5 * smoothstep(9, 30, Math.abs(x - mid(z))) + 10 * smoothstep(-92, -135, z) + 2.4 * fbm2(x * 0.06, z * 0.07, 3, 4) * smoothstep(5, 12, Math.abs(x - mid(z)));
  f.terrain(190, 118, 60, 40, (x, z) => h(x - 40, z - 76), { kind: 'matte', color: '#4a5a92', line: 'thin', tint: (x, z, y) => mix(mix('#7f90c6', '#5566a4', clamp((y - FLOOR) / 8, 0, 1)), '#a9b9e4', 0.9 * smoothstep(0.45, 0.68, noise2(x * 0.12, z * 0.15, 3))) }).move(-40, 0, -76); await ctx.breathe();
  f.ribbon(Array.from({ length: 30 }, (_, i) => { const z = lerp(-132, -18, i / 29); return [mid(z), FLOOR + 0.4 + (z < -92 ? h(mid(z), z) - FLOOR : 0), z] as V3; }), (t) => 3.0 + 2.6 * t, { kind: 'water', color: '#16224c', line: 'normal', double: false });
  for (let i = 0; i < 420; i++) { const z = r.range(-128, -26), x = r.range(-128, 46), q = r.range(1.0, 2.2); if (Math.abs(x - mid(z)) < 7 || noise2(x * 0.09, z * 0.11, 8) < 0.47) continue; f.cone(q * 0.46, q * 1.7, { sides: 5, color: mix('#1d3052', '#2f4a68', r()), kind: 'foliage', line: 'thin' }).move(x, h(x, z) - 0.2, z); if (i % 3 === 0) f.cone(q * 0.36, q * 0.8, { sides: 5, color: '#c9d6f0', kind: 'snow', line: 'thin' }).move(x + 0.04, h(x, z) + q * 0.78, z); }
  await ctx.breathe(); town(f, L, h); await ctx.breathe();
  // ridges, each paler
  for (const [z, x0, x1, H, col, s, foot] of [[-112, -150, 90, 21, '#2f3f70', 3, -26], [-128, -160, 110, 30, '#3d4f84', 7, -24], [-138, -170, 130, 38, '#5266a0', 12, -22]] as const) {
    const top = (x: number): number => foot + H * (0.42 + 0.62 * fbm2(x * 0.028 + s, s, 4, 5)) * (0.75 + 0.35 * Math.sin(x * 0.021 + s)); f.sheet(74, 5, (u, v) => { const x = lerp(x0, x1, u), y = top(x), t = 1 - v; return [x, y - (y - foot + 12) * t ** 1.3, z + 9 * t + 2 * noise2(x * 0.12, t * 4 + s) * t]; }, { kind: 'rock', color: col }).smooth(36); f.sheet(74, 2, (u, v) => { const x = lerp(x0, x1, u), y = top(x), t = 1 - v; return [x, y + 0.15 - t * (1.6 + 4.6 * noise2(x * 0.16, s + 2)), z + 0.5 + t * 1.6]; }, { kind: 'snow', color: '#cfdaf2', line: 'thin' }).smooth(60);
  }
  await ctx.breathe(); beyond(f, L); ctx.add(f, { material: sky.far, shadow: false });
}
const land0 = (z: number): number => (z > 3.3 ? -1.0 : z > -4.4 ? 0.2 : 1.25);

/** Everything she has done, very small. */
function town(f: Geo, L: Lights, h: (x: number, z: number) => number): void {
  const r = rng(31), lit = ['#ffc46a', '#ffb050', '#ffd48a'] as const;
  const housey = (x: number, z: number, k = 1): void => { const w = r.range(2.0, 3.0) * k, y = h(x, z), d = 2.0 * k; f.box(w, 1.8 * k, d, { color: '#5a4048', kind: 'wood', line: 'thin' }).move(x, y - 0.3, z); f.plate([[-w * 0.64, 0], [w * 0.64, 0], [0, 1.25 * k]], d * 1.25, { color: SNOW, kind: 'snow', line: 'thin' }).move(x, y + 1.45 * k, z); f.box(w * 0.5, 0.7 * k, 0.06, { color: r.pick(lit), kind: 'emissive', line: 'thin' }).move(x + r.range(-0.2, 0.2), y + 0.25, z + d / 2 + 0.03); L.glow([x, y + 0.8, z + d / 2 + 0.6], 2.6 * k, '#ff9c3c', G.vale, r()); };
  // the market around its tree, like a golden pin
  for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.283, q = 7.5 + (i % 3) * 3.4; housey(-33 + Math.cos(a) * q * 1.3, -50 + Math.sin(a) * q * 0.7, 0.95); }
  { const x = -33, z = -49, y = h(x, z), H = 11; for (let k = 0; k < 5; k++) f.cone((3.4 - k * 0.58), 3.6 - k * 0.2, { sides: 9, color: '#1f4a44', kind: 'foliage', line: 'thin' }).move(x, y + k * 1.75, z); for (let i = 0; i < 62; i++) { const t = i / 62, a = t * 30, q = 3.3 * (1 - t) + 0.12; L.bulb([x + Math.cos(a) * q, y + 0.8 + t * (H - 0.4), z + Math.sin(a) * q + 0.2], G.tree, { t, size: 0.20, color: i % 4 === 3 ? '#ff9a6a' : '#ffd878', glow: i % 5 ? 0 : 1.5 }); } L.bulb([x, y + H + 0.5, z + 0.2], G.tree, { t: 0.99, size: 0.42, color: '#fff0b0', glow: 4.2 }); }
  // Karel with his burning pole
  { const x = -47, z = -44, y = h(x, z), c = { color: '#8a94aa', kind: 'metal' as const, line: 'thin' as const }; f.box(2.2, 2.6, 1.6, c).move(x, y + 1.7, z); f.box(1.5, 1.3, 1.3, c).move(x, y + 4.5, z); for (const s of [-1, 1]) { f.box(0.6, 1.9, 0.7, c).move(x + s * 0.6, y, z); f.beam([x + s * 1.2, y + 3.8, z], [x + s * 1.9, y + (s > 0 ? 5.4 : 2.4), z], 0.4, 0.4, c); } f.beam([x + 1.9, y + 2.2, z + 0.2], [x + 2.2, y + 9.4, z + 0.2], 0.16, 0.16, { color: WOOD_D, kind: 'wood', line: 'thin' }); for (const s of [-1, 1]) L.bulb([x + s * 0.34, y + 5.2, z + 0.72], G.pole, { size: 0.17, color: '#ffe9a8', glow: 0.7 }); L.bulb([x + 2.2, y + 9.7, z + 0.3], G.pole, { size: 0.36, color: '#ffb040', glow: 4.0 }); }
  // the red bridge, lights on the river, somebody large who sleeps in it
  { const z = -40, x = -56 + 5 * Math.sin(0), y = h(x, z); f.sheet(14, 2, (u, v) => { const a = (u - 0.5) * 2; return [x + a * 5.6, y + 1.0 + 2.6 * (1 - a * a), z + (0.5 - v) * 2]; }, { color: '#c8492c', kind: 'wood', double: true, line: 'normal' }); for (let i = 0; i <= 8; i++) { const a = (i / 8 - 0.5) * 2; f.box(0.2, 1.1, 0.2, { color: '#c8492c', kind: 'wood', line: 'thin' }).move(x + a * 5.4, y + 0.9 + 2.6 * (1 - a * a), z + 1); } for (const s of [-1, 1]) L.glow([x + s * 5.8, y + 2.4, z + 1.4], 2.4, '#ffb050', G.river); for (let i = 0; i < 26; i++) { const zz = lerp(-112, -26, (i + r() * 0.7) / 26), xx = -56 + 5 * Math.sin((zz + 40) * 0.05) + r.range(-1.8, 1.8); L.bulb([xx, h(xx, zz) + 0.75, zz], G.river, { t: i / 26, size: 0.22, color: i % 3 ? '#ffc060' : '#ff9a8a', glow: 1.4 }); } f.ico(1, 2, { color: '#5d7c86', kind: 'stone', line: 'thin' }).scale(3.0, 1.3, 2.2).move(x - 1.0, y + 0.3, z + 11); f.sphere(0.8, { seg: 8, color: '#7d9a96', line: 'thin' }).move(x + 2.4, y + 0.9, z + 12); }
  // the gate with its two eyes, awake
  { const x = -79, z = -50, y = h(x, z), c = { color: '#6d3a34', kind: 'wood' as const, line: 'normal' as const }; for (const s of [-1, 1]) f.box(1.1, 7.2, 1.1, c).move(x + s * 3.4, y - 0.2, z); f.box(10.4, 1.2, 1.6, c).move(x, y + 7.0, z); f.plate([[-6.4, 0], [6.4, 0], [4.4, 2.0], [-4.4, 2.0]], 3.2, { color: SNOW, kind: 'snow', line: 'thin' }).move(x, y + 8.2, z); for (const s of [-1, 1]) L.bulb([x + s * 1.7, y + 7.6, z + 1.0], G.eyes, { size: 0.36, color: '#ffe27a', glow: 2.2 }); }
  // terraces of the stone family
  for (let i = 0; i < 6; i++) { const x = -102 - i * 1.5, z = -52 - i * 3.6, y = h(x, z) + i * 1.5; f.sheet(10, 1, (u, v) => { const a = (u - 0.5) * 2; return [x + a * (9 - i), y + 0.2, z - 1.6 + v * 3.6 + a * a * 2]; }, { color: i % 2 ? '#b9c8ea' : '#a3b4de', kind: 'snow', double: true, line: 'normal' }); } L.glow([-100, h(-100, -48) + 1.2, -46], 2.6, '#ffb050', G.vale, 0.5); housey(-97, -48, 0.9);
}
/** Far behind the station: the line goes on, over a second viaduct, to the mountain. */
function beyond(f: Geo, L: Lights): void {
  // the summit: one big quiet shape on the right
  const X = 41, Z = -104, H = 58, foot = -40; const at = (u: number, t: number): V3 => { const k = 0.30 * t ** 0.72 + 0.70 * t ** 1.3, w = 47, x = X + u * w * k + 0.9 * noise2(t * 8, u * 3), fold = 0.5 + 0.5 * Math.cos(u * 15 + 1.6 * noise2(t * 2.2, u * 2)); return [x, foot + H * (1 - t), Z + 13 * t ** 0.8 * (1 - Math.abs(u) ** 1.2) + 1.9 * t * fold * (1 - Math.abs(u))]; };
  for (const s of [0, 1]) f.sheet(18, 16, (u, v) => at(s ? u : u - 1, Math.max(0.001, (1 - v) ** 1.12)), { kind: 'rock', color: s ? '#2c3c70' : '#3b4e88' }).smooth(75); const low = (u: number): number => clamp(0.50 + 0.20 * Math.abs(((u * 2.4 + 2) % 1 + 1) % 1 * 2 - 1) ** 1.4 + 0.20 * noise2(u * 5 + 2, 4) + 0.10 * noise2(u * 13, 9), 0.42, 0.86); for (const s of [0, 1]) f.sheet(18, 7, (u, v) => { const q = s ? u : u - 1, p = at(q, 0.001 + low(q) * (1 - v)); return [p[0], p[1], p[2] + 0.2]; }, { kind: 'snow', color: s ? '#8fa2cf' : '#e9effa', line: 'thin' }).smooth(50);
  // arches, small as a comb, and one lamp at their end
  const n = 15, x0 = 2, x1 = 38, z = -66, y = (x: number): number => -9.6 + (x - x0) * 0.10; for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, xm = x0 + (i + 0.5) * w, yy = y(xm), o: V2[] = [[-w / 2, -13], [-w / 2 + 0.38, -13]]; for (let k = 0; k <= 8; k++) { const a = Math.PI - (k / 8) * Math.PI; o.push([Math.cos(a) * (w / 2 - 0.38), -2.0 + Math.sin(a) * (w / 2 - 0.38)]); } o.push([w / 2 - 0.38, -13], [w / 2, -13], [w / 2, 0.06], [-w / 2, -0.06]); f.plate(o, 0.5, { color: '#7484ae', kind: 'stone', line: 'thin' }).move(xm, yy, z); } f.sheet(20, 1, (u, v) => { const x = lerp(x0 - 1, x1, u); return [x, y(x) + 0.12, z + 0.4 - v * 0.9]; }, { color: SNOW, kind: 'snow', double: true, line: 'thin' });
  L.glow([X - 1.8, foot + H * 0.80, Z + 6], 0.7, '#fff3cc', G.top); L.glow([X - 1.8, foot + H * 0.80, Z + 6], 3.2, '#ffe6a0', G.top);
  // a ledge round the peak with two rails on it; the star; and the ring itself as it hangs there later, one light for every sign
  { const { x: rx0, y: ry, z: rz0, rx, rz } = RING, q = (a: number, k: number, y = 0): V3 => [rx0 + (rx + k) * Math.cos(a), ry + y, rz0 + (rz + k) * Math.sin(a)]; f.sheet(48, 1, (u, v) => q(-u * 6.2832, v > 0.5 ? 1.25 : -4.0, -0.02), { color: '#c9d6f2', kind: 'snow', double: true, line: 'normal' }); f.sheet(48, 1, (u, v) => q(-u * 6.2832, 1.25 - v * 0.5, v > 0.5 ? -1.1 : -0.02), { color: '#4a5b94', kind: 'stone', double: true, line: 'thin' }); for (const k of [-0.62, 0.62]) f.sheet(48, 1, (u, v) => q(-u * 6.2832, k - 0.05 + v * 0.10, 0.05), { color: '#2c3148', kind: 'metal', double: true, line: 'thin' });
    for (const [r, c] of [[0.75, '#ffffff'], [0.95, '#fff6d8'], [1.7, '#fff0b0'], [6.0, '#ffe08a']] as const) L.glow([X, foot + H + 0.3, Z + 0.8], r, c, G.star); const hue = ['#ffe9a8', '#ffb0a0', '#ff9ab8', '#8fe6c8', '#9fe0f2', '#ffb066', '#ffd66a', '#9fe88a', '#ff9a72', '#ffe070']; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; const c = hue[Math.floor(i / 2.6)]!; if (Math.sin(a) > -0.35) for (const [r, k] of [[0.55, '#fffaf0'], [0.75, c], [1.9, c]] as const) L.glow(q(a, 0.9, 0.7), r, k, G.ring, i / 26); } } void curve;
}

/** The top: a buffer, a lamp, snow, a side track that ends in a heap, a white path. */
export async function top(ctx: SceneCtx, sky: Sky, L: Lights): Promise<void> {
  const g = ctx.geo(31), { x, z } = TOP, r = rng(17); g.paint({ word: C.ground, kind: 'snow', color: SNOW, line: 'thin' });
  // a white ledge; behind the track it ends in the air. On the right it goes on, uphill
  const way = (a: number, b: number): number => smoothstep(9.5, 17, a) * smoothstep(5.2, -4, b) * 3.4, h = (a: number, b: number): number => -0.16 + way(a, b) - 14 * smoothstep(-2.6 - smoothstep(6, 13, a) * 9, -5.2 - smoothstep(6, 13, a) * 9, b) + noise2(a * 0.3, b * 0.3, 4) * 0.10 * Math.min(1, Math.abs(b) * 0.5);
  g.terrain(76, 30, 80, 34, (a, b) => h(a - 8, b - 3), { tint: (a0, b) => { const a = a0 - 8, t = Math.exp(-(((b - 3 - pathZ(a)) / 0.6) ** 2)) * smoothstep(4, 7, a) * 0.8; return [lerp(0.975, 0.80, t), lerp(0.975, 0.85, t), lerp(0.955, 0.92, t)] as const; } }).move(x - 8, 0, z - 3); await ctx.breathe(); rails(g, x - 42, x + 8.6, 0, z);
  // the end of the line: a buffer with a lamp; a stone with a sign that she has not seen for a long time
  for (const s of [-0.5, 0.5]) { g.beam([x + 8.7, -0.1, z + s], [x + 8.7, 1.0, z + s], 0.16, 0.16, { color: WOOD_D, kind: 'wood' }); g.beam([x + 9.5, -0.1, z + s], [x + 8.7, 0.7, z + s], 0.12, 0.12, { color: WOOD_D, kind: 'wood' }); } g.box(0.2, 0.32, 1.7, { color: Q.vermilionDeep, kind: 'wood', bevel: 0.02 }).move(x + 8.62, 0.6, z); g.box(0.34, 0.14, 1.8, { color: SNOW, kind: 'snow', bevel: 0.05 }).move(x + 8.64, 0.92, z);
  for (const [a, b, H] of [[9.6, 1.4, 2.5], [13.4, 0.2, 2.3], [16.6, -1.6, 2.2]] as const) { const y = h(a, b); g.lathe([[0.15, 0], [0.16, 0.1], [0.07, 0.22], [0.05, 0.5], [0.045, H]], { sides: 9, color: '#33343f', kind: 'metal' }).move(x + a, y, b); g.lathe([[0.02, 0.16], [0.24, 0.02], [0.26, -0.03], [0.18, -0.03]], { sides: 12, color: '#33343f', kind: 'metal' }).move(x + a, y + H + 0.18, b); g.box(0.34, 0.1, 0.34, { color: SNOW, kind: 'snow', bevel: 0.04 }).move(x + a, y + H + 0.26, b); L.mark(L.paper.lathe([[0, -0.32], [0.10, -0.30], [0.16, -0.18], [0.14, -0.02], [0, 0]], { sides: 12, color: '#ffd48a', word: 63 }).move(x + a, y + H + 0.16, b), G.top); L.glow([x + a, y + H, b + 0.15], 1.9, '#ffb050', G.top); ctx.light([x + a, y + H - 0.2, b + 0.1], { r: 2.5, color: '#ffb455', word: C.ground }); }
  for (const [a, b, q] of [[-9.8, 5.0, 1.0], [3.6, 5.4, 0.8], [-11.5, 5.6, 1.2], [12.0, 4.6, 1.0], [3.2, -2.2, 0.8]] as const) g.ico(0.7 * q, 2, { color: SNOW, kind: 'snow', line: 'thin' }).noise(0.2, 1.2, a).scale(1.9, 0.42, 1).move(x + a, h(a, b) - 0.02, b);
  // a post with two arms: on along the white path, or down again to the yard
  { const [a, , b] = P.ways, y = h(a, b); g.box(0.12, 1.62, 0.12, { color: WOOD_D, kind: 'wood', bevel: 0.012 }).move(x + a, y, b); g.plate([[-0.34, 0], [0.42, 0], [0.62, 0.21], [0.42, 0.42], [-0.34, 0.42]], 0.07, { color: '#7d4a3a', kind: 'wood', line: 'bold' }).move(x + a, y + 1.08, b + 0.09); g.plate([[-0.42, 0], [0.34, 0], [0.34, 0.42], [-0.42, 0.42], [-0.62, 0.21]], 0.07, { color: '#7d4a3a', kind: 'wood', line: 'bold' }).move(x + a, y + 0.56, b + 0.09); g.box(0.36, 0.09, 0.3, { color: SNOW, kind: 'snow', bevel: 0.04 }).move(x + a, y + 1.60, b); }
  ctx.add(g, { shadow: false }); await ctx.breathe();
  const f = ctx.geo(32); f.paint({ word: C.ground }); await sea(ctx, f, x, [-9, -14, -20, -28, -38, -50, -64, -80, -98], 40, -7.5); for (const [a, w, H, zz, c] of [[-34, 34, 15, -88, '#3a4a80'], [22, 26, 10, -106, '#4a5b94'], [58, 40, 21, -112, '#33427a']] as const) { const at = (u: number, t: number): V3 => { const k = 0.32 * t ** 0.72 + 0.68 * t ** 1.3; return [x + a + u * w * 0.5 * k + 0.6 * noise2(t * 8 + a, u * 3), -10 + (H + 4) * (1 - t), zz + 5 * t ** 0.8 * (1 - Math.abs(u) ** 1.2)]; }; for (const s of [0, 1]) f.sheet(8, 10, (u, v) => at(s ? u : u - 1, Math.max(0.001, (1 - v) ** 1.12)), { kind: 'rock', color: s ? mix(c, '#141c3c', 0.35) : c }).smooth(26); for (const s of [0, 1]) f.sheet(12, 4, (u, v) => { const q = s ? u : u - 1, p = at(q, 0.001 + (0.26 + 0.18 * noise2(q * 6 + a, 4)) * (1 - v)); return [p[0], p[1], p[2] + 0.2]; }, { kind: 'snow', color: s ? '#8fa2cf' : '#e9effa', line: 'thin' }).smooth(50); } ctx.add(f, { material: sky.far, shadow: false }); await ctx.breathe(); void r;
}
/** Three who have been waiting for the sun, with their backs to us. One of them is still small. When the deer needs their place, they move up by so many metres. */
export const ASIDE = 2.75;
export function family(ctx: SceneCtx, L: Lights): Mesh {
  const g = ctx.geo(33), { x } = TOP; g.paint({ word: C.ground });
  for (const [i, [a, b, q, col, paper, turn]] of ([[2.72, -1.95, 0.92, '#7a4256', '#ffdca0', 0.25], [3.40, -2.05, 1.06, '#33507e', '#ffd08a', -0.1], [4.02, -1.9, 0.62, '#b5452a', '#ffe6b8', -0.35]] as const).entries()) { const y = 0.02; g.group(() => { g.lathe([[0, 0], [0.30, 0], [0.33, 0.06], [0.27, 0.5], [0.16, 0.86], [0, 0.88]], { sides: 18, color: col, kind: 'cloth', line: 'normal', crease: 60 }); g.lathe([[0.13, 0], [0.22, 0.06], [0.26, 0.2], [0.25, 0.32], [0.19, 0.44], [0.12, 0.48]], { sides: 18, color: paper, kind: 'emissive', line: 'normal', crease: 80 }).move(0, 0.88, 0); for (const [yy, rr] of [[0.87, 0.15], [1.35, 0.14]] as const) g.cyl(rr, rr, 0.04, { sides: 14, color: '#2b2430', kind: 'wood' }).move(0, yy, 0); g.cyl(0.2, 0.17, 0.10, { sides: 14, color: Q.vermilion, kind: 'cloth', bevel: 0.03 }).move(0, 0.80, 0); g.lathe([[0.05, 0.22], [0.2, 0.16], [0.24, 0.04], [0.22, 0]], { sides: 14, color: i === 1 ? '#2f7d6e' : SNOW, kind: 'cloth' }).move(0, 1.36, 0); }).scale(q, q, q).rotY(turn).move(x + a, y, b); for (const [d, k] of [[0, G.near], [ASIDE, G.aside]] as const) L.glow([x + a + d, y + 1.1 * q, b + 0.1], 0.9 * q, '#ffb050', k); }
  return ctx.prop(g, { shadow: false });
}
/** The white path at the top. */ export const pathZ = (a: number): number => 3.0 - smoothstep(9, 17, a) * 4.2;
