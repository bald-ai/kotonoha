/**
 * III-2: everything that stands still. Two terraces of trodden snow with stairs between them, four shops below, four and two carts above, the shop
 * that never opens, dark roofs below us and behind, a moon behind the gate.
 *
 * The snow of the street is wet: what shines on the fronts (windows, signs) lies in it again, upside down and torn. No second picture is drawn for
 * that: the ground works out where its mirrored ray meets the row of fronts and asks a small table which window is there (GROUND below).
 */
import type { Mesh, RawShaderMaterial } from 'three';
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { circle, curve, Geo, lerp, mix, noise2, rng, smoothstep, type Col, type V2, type V3 } from '../kit/geo';
import { knifeSwitch, outhouse, place, postBox, slideGate, slideLeaf, snowOn, sweptRoof, type Built } from '../kit/arch';
import { PAL } from '../kit/stage/palette';
import { perStage } from '../kit/shine';
import type { Lights } from '../game/lamps';
import { IRON, SNOW, snowCap, snowSlab } from './a3s4.town';
import { C, P, SHOPS, UP, type ShopPlan } from './a3s2.plan';

const pal = PAL.shops, wood = (color: Col) => ({ color, kind: 'wood' as const });

// ───────────────────────────────────────────────────────────── the light that lies in the snow

/** One row for each shop: middle x, height of the sill, half width, z of the front | height of the window, how bright, height of the sign, how bright. */
export const MIRROR = { uWin: { value: new Float32Array(80) }, uHue: { value: new Float32Array(40) }, /** how much of it there is in all: low while the street sleeps */ uWet: { value: 1 } };
export function mirror(i: number, window: number, sign: number, hue?: readonly [number, number, number]): void {
  const s = SHOPS[i], w = MIRROR.uWin.value, h = MIRROR.uHue.value, o = i * 8;
  w[o] = s.at[0] + s.win.x; w[o + 1] = s.at[1] + s.win.y; w[o + 2] = s.win.w / 2; w[o + 3] = s.at[2]; w[o + 4] = s.win.h; w[o + 5] = window; w[o + 6] = s.at[1] + s.sign.y; w[o + 7] = sign;
  if (hue) { h[i * 4] = hue[0]; h[i * 4 + 1] = hue[1]; h[i * 4 + 2] = hue[2]; }
}
const GROUND = /* glsl */ `
if (N.y > .55) {
  bool up = W.y > 1.; float mid = up ? 2.3 : 3.0, lane = smoothstep(3.1, .7, abs(W.z - mid + (nz.r - .5) * 2.2));
  if (W.x > -5.2 && W.x < -1.3) lane = 0.;
  vec4 rut = textureLod(uNoise, W.xz * vec2(.16, .62) + .31, lodN(.6, dep)), rip = textureLod(uNoise, W.xz * vec2(.42, 1.45) + .77, lodN(1.4, dep));
  float wet = smoothstep(.40, .56, lane * .62 + (rut.r - .5) * .95 + (nz.g - .5) * .55) * uWet;
  vec3 V = normalize(W - uEye), M = normalize(vec3((rip.r - .5) * .11, 1., (rip.g - .5) * .30 + (rut.g - .5) * .10)), R = reflect(V, M), light = vec3(0.);
  if (R.z < -.05) for (int i = up ? 4 : 0; i < (up ? 10 : 4); i++) {
    vec4 a = uWin[i * 2], b = uWin[i * 2 + 1]; float t = (a.w - W.z) / R.z; if (t < 0. || b.y + b.w < .01) continue;
    vec2 H = W.xy + R.xy * t; float s = .07 + t * .045, mx = smoothstep(a.z + s, a.z - s, abs(H.x - a.x)), my = smoothstep(a.y - s, a.y + s, H.y) * smoothstep(a.y + b.x + s, a.y + b.x - s, H.y);
    light += uHue[i].rgb * mx * my * b.y * 1.05 + vec3(1., .45, .56) * smoothstep(a.z * .95 + s, a.z * .95 - s, abs(H.x - a.x)) * smoothstep(.42 + s * .6, .10, abs(H.y - b.z)) * b.w * .95;
  }
  float glare = max(light.r, max(light.g, light.b)), k = clamp(glare * 1.25, 0., 1.) * mix(.10, .90, wet);
  C = mix(C, C * vec3(.40, .47, .66) + vec3(.02, .035, .07), wet * .72);                         // slush: the dark of the street shows through
  C += vec3(.10, .13, .17) * wet * smoothstep(.60, .74, rip.g) * (1. - k);                      // and the night lies on it
  if (k > .003) { C = mix(C, shine(light / max(glare, .001) * (.62 + .50 * min(glare, 1.)), N, W), k); tone *= 1. - .75 * k; line *= 1. - .6 * k; }
}`;
export function groundMaterial(ctx: SceneCtx): RawShaderMaterial {
  return ctx.own(perStage(worldMaterial({ head: '//WET', uniforms: MIRROR, frag: GROUND }), '//WET', '', 'uniform vec4 uWin[20]; uniform vec4 uHue[10]; uniform float uWet;'));
}

/** Fronts stand with their backs to the moon: as long as a house has no name they are one thin wash of dusk under bright snow, and its panes are dark. So the first window that is lit is a light. */
const BARE = /* glsl */ `{ float front_ = smoothstep(.30, .75, N.z) * (kind == 8 ? 0. : 1.), bare_ = tone * mix(.34, 1., smoothstep(.46, .80, tone));
  bare_ = 1. - (1. - bare_) * (1. - front_ * (kind == 3 ? .46 : .17 + .14 * (1. - ao) + .16 * (nz.g - .5))); tone = mix(bare_, tone, smoothstep(-300., -170., flood)); }`;
const bare = new WeakMap<SceneCtx, RawShaderMaterial>();
export function paperHouse(ctx: SceneCtx): RawShaderMaterial { let m = bare.get(ctx); if (!m) bare.set(ctx, (m = ctx.own(worldMaterial({ frag: BARE })))); return m; }

// ───────────────────────────────────────────────────────────── ground

/** Height of the ground everywhere she can walk. */
export function land(x: number, z: number): number {
  const s = P.stairs; if (x < s.x0) return noise2(x * 0.35, z * 0.35, 3) * 0.03; if (x > s.x1) return UP + noise2(x * 0.35, z * 0.35, 5) * 0.03;
  return lerp(0, UP, Math.min(1, Math.max(0, (x - s.x0) / (s.x1 - s.x0))));
}
export async function ground(ctx: SceneCtx): Promise<void> {
  const g = ctx.geo(3); g.paint({ kind: 'snow', color: SNOW, word: C.ground, line: 'thin' });
  const trod = (x: number, z: number, mid: number): number => Math.exp(-(((z - mid + Math.sin(x * 0.6) * 0.35) / 1.7) ** 2)), tint = (mid: number) => (x: number, z: number): Col => { const k = trod(x, z, mid) * (0.6 + 0.4 * noise2(x * 0.9, z * 1.6, 8)); return [lerp(0.97, 0.80, k), lerp(0.975, 0.84, k), lerp(0.97, 0.90, k)]; };
  g.terrain(25.4, 9.6, 50, 20, (x, z) => land(Math.min(x - 17.7, -5.001), z + 2.9), { tint: (x, z) => tint(3.0)(x - 17.7, z + 2.9) }).move(-17.7, 0, 2.9); await ctx.breathe();
  g.terrain(23.6, 8.9, 48, 18, (x, z) => land(Math.max(x + 10.3, -1.49), z + 2.0), { tint: (x, z) => tint(2.3)(x + 10.3, z + 2.0) }).move(10.3, 0, 2.0); await ctx.breathe();
  // the yard behind the gate: nobody has walked there for a hundred years
  g.terrain(15, 17, 20, 18, (x, z) => UP + 0.06 + noise2(x * 0.3, z * 0.3, 9) * 0.12 + smoothstep(-2, -8, z) * 0.25).move(16.5, 0, -10.9);
  ctx.add(g, { material: groundMaterial(ctx) }); await ctx.breathe();

  const s = ctx.geo(4); s.paint({ word: C.ground });
  // stairs: ten treads, the middle of each trodden dark, snow on both sides
  const { x0, x1, z0, z1 } = P.stairs, n = 10, dx = (x1 - x0) / n, dy = UP / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * dx, y = (i + 1) * dy; s.box(dx * 1.04, y + 1.2, z1 - z0, { color: Q.stoneDeep, kind: 'stone', bevel: 0.018, line: 'thin' }).move(x + dx / 2, -1.2, (z0 + z1) / 2);
    for (const [a, b] of [[z0 + 0.05, z0 + 1.15 + 0.3 * noise2(i, 1)], [z1 - 1.25 - 0.3 * noise2(i, 4), z1 - 0.04]] as const) snowSlab(s, dx * 1.1, b - a, 0.11, { seed: i, sag: 0.05 }).move(x + dx / 2, y - 0.015, (a + b) / 2);
  }
  await ctx.breathe();
  // walls that hold the street, with a lip of snow
  const r = rng(5), wall = (ax: number, bx: number, top: number, z: number, down: number): void => {
    // most stones share one outline; one in three keeps its own: a line that gets lost and is found again
    const H = 0.86, some: (() => void)[] = []; s.group(() => {
      for (let row = 0; row < Math.ceil(down / H); row++) for (let x = ax - (row % 2) * 0.7 - r() * 0.4; x < bx; ) {
        const w = r.range(1.0, 2.3), a = Math.max(ax, x), b = Math.min(bx, x + w), y = top - H * (row + 1), dz = (r() - 0.5) * 0.06, color = mix(Q.stoneDeep, Q.slate, 0.25 + 0.5 * r()), stone = (): void => { s.box(b - a - 0.03, H - 0.03, 0.42, { bevel: 0.07, color, kind: 'stone', line: 'thin' }).jitter(0.03).move((a + b) / 2, y, z + dz); }; if (b - a > 0.2) { if (r() > 0.66) some.push(stone); else stone(); }
        if (r() > 0.80 && row > 0) { const at = x; some.push(() => snowSlab(s, Math.min(1.1, w * 0.7), 0.2, 0.10, { seed: Math.round(at * 7), sag: 0.05, round: 0.05 }).move(at + w * 0.5, top - H * row - 0.03, z + 0.25)); } x += w; }
    }, { oneId: true }); for (const f of some) f();
    snowSlab(s, bx - ax + 0.2, 0.62, 0.24, { seed: Math.round(ax + 40), sag: 0.14, round: 0.08 }).move((ax + bx) / 2, top - 0.05, z + 0.03);
    for (let i = 0; i < (bx - ax) * 0.55; i++) s.cone(r.range(0.025, 0.05), r.range(0.18, 0.62), { sides: 5, color: '#dff1f6', kind: 'glass', line: 'thin' }).rotX(Math.PI).move(r.range(ax, bx), top - 0.02, z + 0.27);
  };
  wall(x1 - 0.05, 22.1, UP, 6.42, 4.4); await ctx.breathe(); wall(-30.4, x0 + 0.1, 0, 7.66, 3.2); await ctx.breathe();
  s.box(0.4, UP + 0.05, z0 + 2.6, { color: Q.stoneDeep, kind: 'stone', bevel: 0.03 }).move(x1 + 0.12, 0, z0 / 2 - 1.3); snowSlab(s, 0.7, z0 + 2.7, 0.16, { seed: 7 }).move(x1 + 0.12, UP + 0.02, z0 / 2 - 1.3);
  // a parapet of posts and iron along the edge of the upper street
  for (let x = x1 + 0.35; x < 21.6; x += 2.05) { s.box(0.22, 0.62, 0.22, { color: Q.stoneDeep, kind: 'stone', bevel: 0.03, line: 'thin' }).move(x, UP, 6.42); snowCap(s, 0.18, 0.13).move(x, UP + 0.62, 6.42); }
  s.rod([x1 + 0.35, UP + 0.42, 6.42], [21.4, UP + 0.42, 6.42], 0.026, { color: IRON, kind: 'metal', line: 'thin' });
  // swept snow in heaps, never two alike
  for (const [x, z, k] of [[-19.7, 7.2, 1.1], [-8.6, 7.25, 0.8], [-5.75, 0.75, 0.75], [-20.3, 0.1, 0.9], [18.7, 6.0, 1.0], [7.5, 6.05, 0.7], [11.5, -0.95, 0.55], [4.5, -0.95, 0.5], [-12.4, 0.05, 0.42]] as const) s.ico(0.8 * k, 2, { color: SNOW, kind: 'snow', line: 'thin' }).noise(0.24, 1.2, x).scale(1.6, 0.6, 0.9).move(x, (x > x1 ? UP : 0) - 0.05, z);
  ctx.add(s);
}

// ───────────────────────────────────────────────────────────── one shop

interface Look { wall: Col; beam: Col; roof: 'gable' | 'eaves'; /** second floor, metres */ up: number; cloth: Col; cloth2?: Col; rc: Col; chimney?: number; small: 'round' | 'pair' | 'row' | 'none'; planks?: boolean }
/** Four below, four above. Tall and low, pointed and broad: no two alike side by side. */
const LOOKS: readonly Look[] = [
  { wall: '#b9c9c6', beam: Q.barkDeep, roof: 'gable', up: 0.15, cloth: Q.bengara, rc: Q.roof, small: 'round' },
  { wall: '#ecdcb8', beam: Q.woodDeep, roof: 'eaves', up: 1.35, cloth: Q.gentian, rc: Q.indigo, small: 'row' },
  { wall: '#d2a883', beam: Q.barkDeep, roof: 'eaves', up: 0.05, cloth: Q.pine, cloth2: '#efe3c8', rc: Q.roof, chimney: -0.95, small: 'none', planks: true },
  { wall: '#e3b4ae', beam: Q.barkDeep, roof: 'gable', up: 1.65, cloth: Q.azuriteDeep, rc: Q.roof, small: 'pair' },
  { wall: '#c3d3c4', beam: Q.woodDeep, roof: 'eaves', up: 0.1, cloth: Q.ochre, rc: Q.indigo, small: 'none', chimney: 0.8 },
  { wall: '#eccb9c', beam: Q.barkDeep, roof: 'gable', up: 1.15, cloth: Q.pine, rc: Q.roof, small: 'pair' },
  { wall: '#b9c4d6', beam: Q.barkDeep, roof: 'eaves', up: 0.75, cloth: Q.peony, rc: Q.roof, small: 'row' },
  { wall: '#e8dcba', beam: Q.woodDeep, roof: 'gable', up: 0.55, cloth: Q.gentian, rc: Q.indigo, small: 'round', chimney: -0.8 },
];
const DEPTH = 3.5;

/** Snow and tiles over a house W wide: `y` = top of the walls. Returns the height of the ridge. */
function roof(g: Geo, W: number, y: number, kind: Look['roof'], rc: Col, beam: Col, word: number, wall: Col, seed: number): number {
  const mid = -DEPTH / 2, over = 0.5;
  if (kind === 'eaves') {
    const H = DEPTH * 0.40, half = DEPTH / 2 + over, prof: V2[] = [-1, -0.72, -0.44, -0.2, 0, 0.2, 0.44, 0.72, 1].map((t) => [-t * half + mid, y - 0.2 + (H + 0.2) * Math.pow(1 - Math.abs(t), 1.22)] as const);
    sweptRoof(g, prof, W / 2 + 0.3, 0.13, { color: rc, edge: beam, word, lift: 0.1 });
    for (const s of [-1, 1]) g.poly(([[s * (W / 2 - 0.03), y - 0.02, -DEPTH + 0.05], [s * (W / 2 - 0.03), y - 0.02, 0], [s * (W / 2 - 0.03), y + H * 0.86, mid]] as V3[]).sort((a, b) => (s > 0 ? b[2] - a[2] : a[2] - b[2])), { kind: 'matte', word, color: wall, shade: 0.75, double: true });
    snowOn(g, (u, v) => { const t = v * 2 - 1, k = Math.abs(t); return [(u - 0.5) * (W + 0.72), y - 0.2 + (H + 0.2) * Math.pow(1 - Math.min(1, k), 1.22) - 0.06 * smoothstep(0.86, 1, k) + 0.1 * Math.abs(2 * u - 1) ** 3, mid - t * half]; }, [0, 0.96, 0], 0.34, { nu: 12, nv: 7, word, seed });
    return y + H + 0.34;
  }
  const H = W * 0.52, hw = W / 2 + 0.36, len = DEPTH / 2 + over, prof: V2[] = [-1, -0.7, -0.4, 0, 0.4, 0.7, 1].map((t) => [-t * hw, y - 0.12 + (H + 0.12) * Math.pow(1 - Math.abs(t), 1.12)] as const);
  g.group(() => { sweptRoof(g, prof, len, 0.13, { color: rc, edge: beam, word, lift: 0.08 }); snowOn(g, (u, v) => { const t = v * 2 - 1, k = Math.abs(t); return [(u - 0.5) * (len * 2 + 0.1), y - 0.12 + (H + 0.12) * Math.pow(1 - Math.min(1, k), 1.12) - 0.05 * smoothstep(0.86, 1, k), -t * hw]; }, [0, 0.97, 0], 0.32, { nu: 7, nv: 8, word, seed }); }).rotY(Math.PI / 2).move(0, 0, mid);
  g.poly([[-W / 2 + 0.05, y - 0.05, 0], [W / 2 - 0.05, y - 0.05, 0], [0, y + H * 0.9, 0]], { kind: 'matte', word, color: wall });
  g.beam([0, y, 0.03], [0, y + H * 0.8, 0.03], 0.09, 0.07, { ...wood(beam), word, line: 'thin' }); g.box(W * 0.56, 0.09, 0.07, { ...wood(beam), word, line: 'thin' }).move(0, y + H * 0.36, 0.03);
  return y + H + 0.32;
}
/** Two short chains with hooks: a sign belongs here. */
function hooks(g: Geo, s: ShopPlan, top: number, z: number, word: number): void {
  for (const e of [-1, 1]) { const x = e * Math.min(0.78, s.w * 0.26); for (let i = 0; i < 3; i++) g.tube(circle(0.034, 6).map(([a, b]) => (i & 1 ? [x + a * 0.6, top - 0.04 - i * 0.055 + b, z] : [x, top - 0.04 - i * 0.055 + b, z + a * 0.6]) as V3), 0.009, { closed: true, sides: 3, color: IRON, kind: 'metal', word, line: 'thin' }); }
}
/** The wooden frame of a paper window; the paper itself is drawn by a3s2.windows.ts. */
function frame(g: Geo, s: ShopPlan, beam: Col, word: number, thick = 0.1): void {
  const { x, w, h, y } = s.win, f = { ...wood(beam), word, bevel: 0.012 };
  g.box(w + 0.02, h + 0.02, 0.04, { color: INK.slate, word, kind: 'matte' }).move(x, y - 0.01, 0);
  for (const e of [-1, 1]) { g.box(thick, h + thick * 2, 0.13, f).move(x + e * (w / 2 + thick / 2), y - thick, 0.05); g.box(w + thick * 2 + 0.04, thick, 0.14, f).move(x, e < 0 ? y - thick : y + h, 0.05); }
  g.box(w + 0.34, 0.07, 0.26, f).move(x, y - thick - 0.05, 0.1); snowSlab(g, w + 0.36, 0.26, 0.10, { seed: Math.round(x * 9 + word), sag: 0.05, round: 0.04 }).paint({ word }).move(x, y - thick + 0.015, 0.11);
}
export function shop(g: Geo, s: ShopPlan, look: Look, seed: number): void {
  const W = s.w, word = s.word, h1 = 3.46, yT = 0.16 + h1 + look.up, B = wood(look.beam), r = rng(seed * 13 + 5);
  g.paint({ word });
  g.box(W + 0.12, 0.24, DEPTH + 0.1, { kind: 'stone', color: Q.stoneDeep, bevel: 0.03 }).move(0, -0.06, -DEPTH / 2);
  g.box(W - 0.06, h1 + look.up + (look.roof === 'eaves' ? 0.2 : 0), DEPTH - 0.06, { kind: look.planks ? 'wood' : 'matte', color: look.wall }).move(0, 0.16, -DEPTH / 2 - 0.03).shade(0.72, 1);
  if (look.planks) for (let i = 1; i < 9; i++) g.box(0.016, h1, 0.014, { ...B, line: 'thin' }).move((i / 9 - 0.5) * W, 0.16, 0.0);
  for (const e of [-1, 1]) g.box(0.15, h1 + look.up, 0.15, { ...B, bevel: 0.015 }).move(e * (W / 2 - 0.06), 0.16, -0.01);
  for (const y of [2.52, 3.46]) g.box(W, 0.12, 0.13, { ...B, bevel: 0.012 }).move(0, y, 0.0);
  frame(g, s, look.beam, word);
  // the door: dark boards below, paper above, a cloth over it, one flat stone in front
  const dx = s.door, dw = 0.76; g.box(dw, 1.86, 0.05, { ...wood(mix(look.beam, INK.sumi, 0.3)) }).move(dx, 0.18, 0); g.box(dw * 0.8, 0.74, 0.03, { kind: 'emissive', color: pal.built.glow, shade: 0.8 }).move(dx, 1.12, 0.022); for (const e of [-1, 0, 1]) g.box(0.05, 1.86, 0.07, B).move(dx + e * dw * 0.5, 0.18, 0.03); g.box(dw + 0.12, 0.09, 0.1, B).move(dx, 2.04, 0.03);
  for (let i = 0; i < 3; i++) g.sheet(1, 4, (u, v) => { const x = (u + i) * (dw / 3) - dw / 2 + (u ? -0.012 : 0.012); return [dx + x, 2.02 - (1 - v) * 0.52, 0.11 + 0.05 * Math.sin((u + i) * 2.4) * (1 - v)]; }, { double: true, kind: 'cloth', color: look.cloth, line: 'thin', sway: 0.12 });
  g.box(dw + 0.3, 0.12, 0.46, { kind: 'stone', color: Q.stone, bevel: 0.03 }).move(dx, -0.03, 0.27);
  // the little roof the sign hangs from. Moka has a striped awning instead
  const py = 3.86, po = 0.92, pent = (u: number, v: number): V3 => [(u - 0.5) * (W + 0.1), py - 0.34 + v * 0.38 + 0.03 * (2 * u - 1) ** 2, po * (1 - v) + 0.02];
  if (look.cloth2) { const n = 9; for (let i = 0; i < n; i++) g.sheet(1, 3, (u, v) => { const q = pent((i + u) / n, v); return [q[0], q[1] - 0.05 * Math.sin(v * Math.PI), q[2]]; }, { double: true, kind: 'cloth', color: i % 2 ? look.cloth2! : look.cloth, line: 'thin' }); }
  else g.sheet(5, 1, pent, { kind: 'roof', color: look.rc });
  g.sheet(4, 1, (u, v) => { const p = pent(u, 1 - v); return [p[0], p[1] - 0.07, p[2]]; }, { ...B, shade: 0.5 }); g.box(W + 0.14, 0.09, 0.05, B).move(0, py - 0.42, po);
  for (const e of [-1, 1]) g.beam([e * W * 0.43, py - 0.82, 0.05], [e * W * 0.43, py - 0.42, po - 0.12], 0.06, 0.07, { ...B, line: 'thin' });
  snowOn(g, pent, [0, 0.93, 0.36], 0.24, { nu: 11, nv: 2, word, seed }); hooks(g, s, py - 0.42, s.sign.z + 0.02, word);
  // icicles, a few, long and short
  for (let i = 0; i < 6; i++) { const x = r.range(-0.48, 0.48) * W; g.cone(0.022, r.range(0.10, 0.28), { sides: 5, color: '#dff1f6', kind: 'glass', line: 'thin' }).rotX(Math.PI).move(x, py - 0.40, po + 0.02); }
  // windows upstairs: somebody lives there
  const uy = 0.16 + h1 + 0.52, small = (x: number, y: number, w: number, h: number, nx: number): void => { g.box(w, h, 0.03, { kind: 'emissive', color: pal.built.glow, line: 'thin' }).move(x, y, 0.0); for (const e of [-1, 1]) { g.box(0.06, h + 0.12, 0.08, B).move(x + e * w / 2, y - 0.06, 0.02); g.box(w + 0.12, 0.06, 0.08, B).move(x, e < 0 ? y - 0.06 : y + h, 0.02); } for (let i = 1; i < nx; i++) g.box(0.026, h, 0.03, { ...B, line: 'thin' }).move(x + (i / nx - 0.5) * w, y, 0.025); };
  if (look.small === 'row') small(0, uy, W * 0.62, Math.max(0.42, look.up - 0.72), 5);
  if (look.small === 'pair') for (const e of [-1, 1]) small(e * W * 0.24, uy, 0.62, 0.72, 2);
  if (look.small === 'pair') small(0, yT + 0.34, 0.5, 0.42, 2);
  if (look.small === 'round') { const y = yT + 0.52; g.cyl(0.25, 0.25, 0.04, { sides: 18, kind: 'emissive', color: pal.built.glow }).rotX(Math.PI / 2).move(0, y, -0.01); g.tube(circle(0.27, 18).map(([a, b]) => [a, y + b, 0.05] as V3), 0.04, { closed: true, sides: 6, ...B }); for (const a of [0, Math.PI / 2]) g.box(0.03, 0.5, 0.03, { ...B, line: 'thin' }).move(0, -0.25, 0).rotZ(a).move(0, y, 0.04); }
  const top = roof(g, W, yT, look.roof, look.rc, mix(look.beam, look.rc, 0.3), word, look.wall, seed);
  if (look.chimney !== undefined) { const x = look.chimney; g.box(0.46, top - yT + 0.75, 0.46, { color: '#8f5b49', kind: 'stone', bevel: 0.03 }).move(x, yT - 0.05, -1.35); for (let i = 0; i < 4; i++) g.box(0.48, 0.02, 0.48, { color: '#6f4438', line: 'thin' }).move(x, yT + 0.25 + i * 0.32, -1.35); g.box(0.58, 0.1, 0.58, { color: '#6f4438', kind: 'stone', bevel: 0.02 }).move(x, top + 0.66, -1.35); snowCap(g, 0.27, 0.16).paint({ word }).move(x, top + 0.75, -1.35); }
}
/** A handcart with a paper screen: the fifth and sixth shop, for long names. */
function stall(g: Geo, s: ShopPlan, cloth: Col, seed: number): void {
  const W = s.w, word = s.word, B = wood(Q.woodDeep); g.paint({ word });
  g.box(W, 0.5, 0.9, { ...wood(Q.wood), bevel: 0.02 }).move(0, 0.3, -0.5); frame(g, s, Q.barkDeep, word, 0.08);
  for (const e of [-1, 1]) { g.box(0.09, 1.63, 0.09, B).move(e * (W / 2 - 0.05), 0.3, -0.02); g.box(0.08, 1.63, 0.08, B).move(e * (W / 2 - 0.05), 0.3, -0.9); g.tube(circle(0.34, 16).map(([a, b]) => [e * (W / 2 + 0.07), 0.36 + a, b - 0.45] as V3), 0.034, { closed: true, sides: 6, ...B }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; g.rod([e * (W / 2 + 0.07), 0.36 + Math.cos(a) * 0.33, Math.sin(a) * 0.33 - 0.45], [e * (W / 2 + 0.07), 0.36 - Math.cos(a) * 0.33, -Math.sin(a) * 0.33 - 0.45], 0.016, { ...B, line: 'thin' }); } }
  const n = 7; for (let i = 0; i < n; i++) { const X = (k: number): number => (k / n - 0.5) * (W + 0.36); g.sheet(1, 3, (u, v) => [X(i + u), 2.25 - 0.30 * Math.abs(v * 2 - 1) ** 1.4, 0.34 - v * 1.6], { double: true, kind: 'cloth', color: i % 2 ? '#efe3c8' : cloth, line: 'thin' }); }
  snowOn(g, (u, v) => [(u - 0.5) * (W + 0.3), 2.30 - 0.30 * Math.abs(v * 2 - 1) ** 1.4, 0.30 - v * 1.5], [0, 1, 0], 0.13, { nu: 8, nv: 4, word, seed }); hooks(g, s, 2.18, s.sign.z + 0.02, word);
}

export async function shops(ctx: SceneCtx, carts: number): Promise<void> {
  const a = ctx.geo(11); for (let i = 0; i < 4; i++) { const p = SHOPS[i].at; a.group(() => shop(a, SHOPS[i], LOOKS[i], i + 1)).move(p[0], p[1], p[2]); await ctx.breathe(); } ctx.add(a, { material: paperHouse(ctx) }); await ctx.breathe();
  const b = ctx.geo(12); for (let i = 4; i < 8; i++) { const p = SHOPS[i].at; b.group(() => shop(b, SHOPS[i], LOOKS[i], i + 1)).move(p[0], p[1], p[2]); await ctx.breathe(); }
  for (let i = 8; i < 8 + carts; i++) { const p = SHOPS[i].at; b.group(() => stall(b, SHOPS[i], i % 2 ? Q.pine : Q.bengara, i)).move(p[0], p[1], p[2]); } ctx.add(b, { material: paperHouse(ctx) }); await ctx.breathe();
}

// ───────────────────────────────────────────────────────────── the shop that never opens

export interface Rest { /** the two halves of its roof, hinged at the eaves */ lids: [Mesh, Mesh]; /** the boards under them, hinged at their foot */ gable: Mesh; shutter: Mesh }
export function rest(ctx: SceneCtx): Rest {
  const g = ctx.geo(21), W = P.restW, [x, y, z] = P.rest, word = C.rest, B = wood(Q.barkDeep), h = 3.15; g.paint({ word });
  g.group(() => {
    g.box(W + 0.14, 0.26, DEPTH + 0.3, { kind: 'stone', color: Q.stoneDeep, bevel: 0.03 }).move(0, -0.06, -DEPTH / 2);
    for (const e of [-1, 1]) g.box(0.12, h, DEPTH, { ...wood('#77706a') }).move(e * (W / 2 - 0.06), 0.16, -DEPTH / 2); g.box(W - 0.1, h, 0.1, { ...wood('#77706a') }).move(0, 0.16, -DEPTH);
    for (const e of [-1, 1]) g.box(0.24, h + 0.05, 0.24, { ...B, bevel: 0.02 }).move(e * (W / 2 - 0.08), 0.16, 0);
    g.box(W + 0.2, 0.22, 0.24, { ...B, bevel: 0.02 }).move(0, 2.55, 0.02); g.box(W - 0.3, 0.5, 0.08, { ...wood('#77706a') }).move(0, 2.76, 0);
    snowSlab(g, W + 0.34, 0.36, 0.15, { seed: 4 }).paint({ word }).move(0, 2.76, 0.12);
    // weeds of a hundred winters, and snow against the shutter that nobody has pushed away
    g.ico(0.7, 2, { color: SNOW, kind: 'snow', line: 'thin' }).noise(0.2, 1.3, 2).scale(1.9, 0.5, 0.6).move(-0.4, 0.1, 0.24); g.ico(0.5, 2, { color: SNOW, kind: 'snow', line: 'thin' }).noise(0.2, 1.6, 5).scale(1.5, 0.45, 0.6).move(1.25, 0.08, 0.26);
  }).move(x, y, z);
  ctx.add(g, { material: paperHouse(ctx) });
  // the shutter: old boards, two iron bands
  const s = ctx.geo(22); s.paint({ word }); const n = 9, ww = (W - 0.32) / n, r = rng(3); for (let i = 0; i < n; i++) s.box(ww - 0.02, 2.4, 0.07, { ...wood(mix('#8b8378', Q.woodDeep, r() * 0.5)), line: 'thin' }).move((i + 0.5) * ww - (W - 0.32) / 2, 0.14, 0); for (const v of [0.5, 2.1]) s.box(W - 0.34, 0.09, 0.05, { color: IRON, kind: 'metal', bevel: 0.01 }).move(0, v, 0.05);
  const shutter = ctx.prop(s, { material: paperHouse(ctx) }); shutter.position.set(x, y, z + 0.02);
  const lid = (e: 1 | -1): Mesh => { // drawn with its hinge (the eaves) at the origin
    const q = ctx.geo(23 + e), H = W * 0.46, hw = W / 2 + 0.34, z0 = 0.5, z1 = -DEPTH - 0.2; q.paint({ word });
    // t = 0 at the eaves .. 1 at the ridge, which lies towards the middle of the house
    const at = (t: number, k: number, up: number): V3 => [-e * t * hw, (H + 0.1) * Math.pow(t, 1.08) - 0.1 + up, lerp(z0, z1, k)], face = (up: number, o: { kind: 'roof' | 'wood'; color: Col }, flip: boolean): void => { const p = q.sheet(6, 5, (u, v) => at(e > 0 ? 1 - u : u, v, up), o); if (flip) p.flip(); };
    face(0, { kind: 'roof', color: Q.roof }, false); face(-0.12, { kind: 'wood', color: Q.barkDeep }, true); q.beam([0, -0.16, z0], [-e * hw, H - 0.06, z0], 0.13, 0.07, { ...B, bevel: 0.01 });
    snowOn(q, (u, v) => at(e > 0 ? 1 - u : u, v * 1.02 - 0.01, 0.01), [0, 0.98, 0], 0.4, { nu: 7, nv: 7, word, seed: 11 + e });
    const m = ctx.prop(q, { material: paperHouse(ctx) }); m.position.set(x + e * hw, y + 0.16 + h, z); return m;
  };
  const f = ctx.geo(26); f.paint({ word }); f.poly([[-W / 2 + 0.02, -0.02, 0], [W / 2 - 0.02, -0.02, 0], [0, W * 0.43, 0]], { kind: 'wood', color: '#77706a', double: true }); const gable = ctx.prop(f, { material: paperHouse(ctx) }); gable.position.set(x, y + 0.16 + h, z - 0.02);
  return { lids: [lid(-1), lid(1)], gable, shutter };
}

// ───────────────────────────────────────────────────────────── gate, hut, post box, switches, and what lies behind and below

export interface Street { gate: Built; hut: Built; leaf: Mesh; post: Built }
export function things(ctx: SceneCtx): Street {
  const g = ctx.geo(31), gate = place(slideGate(g, { word: C.gate, pal, snow: 0.26 }), P.gate), hut = place(outhouse(g, { word: C.hut, pal, snow: 0.24, lit: false }), P.hut, P.hutYaw), post = place(postBox(g, { word: C.post, pal }), P.post, 0.12);
  for (const at of [P.switch1, P.switch2]) place(knifeSwitch(g, { word: C.box, pal, line: 'use' }), at, at === P.switch1 ? 0.35 : 0.1);
  // the fence that goes on from the gate: nobody walks round it
  g.paint({ word: C.gate });
  for (let i = 0; i < 5; i++) { g.box(0.42, 2.5 - (i % 2) * 0.12, 0.07, { ...wood(mix(Q.woodDeep, Q.stoneDeep, 0.35)), bevel: 0.012, line: 'thin' }).move(19.15 + i * 0.46, UP - 0.05, P.gate[2] - 0.05); snowCap(g, 0.2, 0.1).paint({ word: C.gate }).move(19.15 + i * 0.46, UP + 2.45 - (i % 2) * 0.12, P.gate[2] - 0.05); }
  ctx.add(g, { material: paperHouse(ctx) });
  const l = ctx.geo(32); slideLeaf(l, { word: C.gate, pal, line: 'bold' }); const leaf = ctx.prop(l, { material: paperHouse(ctx) }); leaf.position.set(...gate.at.leaf);
  return { gate, hut, leaf, post };
}

/** Small paper lanterns on iron hooks along the edge of both terraces: the first thing between us and the street. They wake with their street. */
export function lanterns(ctx: SceneCtx, L: Lights, low: number, high: number): void {
  const g = ctx.geo(33); g.paint({ word: C.box });
  const one = (x: number, y: number, z: number, group: number, t: number, post: boolean, side: 1 | -1): void => {
    if (post) { g.box(0.17, 0.62, 0.17, { color: Q.stoneDeep, kind: 'stone', bevel: 0.03, line: 'thin' }).move(x, y, z); snowCap(g, 0.15, 0.11).paint({ word: C.box }).move(x, y + 0.6, z); }
    const top = y + 1.42; g.tube(curve([[x, y + 0.6, z], [x, top - 0.1, z], [x + side * 0.08, top, z], [x + side * 0.24, top - 0.02, z]], 8), 0.018, { sides: 5, color: IRON, kind: 'metal', line: 'thin' }); g.rod([x + side * 0.24, top - 0.02, z], [x + side * 0.24, top - 0.12, z], 0.008, { sides: 4, color: IRON, kind: 'metal', line: 'thin' });
    const X = x + side * 0.24, Y = top - 0.44, w = L.paper; w.paint({ kind: 'paper', word: 63, line: 'normal' }); L.mark(w.lathe([[0.05, 0], [0.105, 0.03], [0.128, 0.12], [0.128, 0.19], [0.105, 0.28], [0.05, 0.31]], { sides: 12, color: '#ffe0b0', kind: 'paper' }).move(X, Y, z), group, t);
    for (const e of [0, 0.3]) g.cyl(0.056, 0.056, 0.024, { sides: 10, color: INK.slate, kind: 'metal', line: 'thin' }).move(X, Y - 0.012 + e, z); snowCap(g, 0.085, 0.06).paint({ word: C.box }).move(X, Y + 0.315, z); L.glow([X, Y + 0.15, z + 0.05], 0.72, '#ffa648', group, t);
  };
  // never in front of a sign in the snow, a parcel, the cup or the man beside it, nor of her when she stands at the little hut
  one(-19.75, 0, 7.3, low, 0.1, true, 1); one(-5.35, 0, 7.3, low, 0.8, true, -1); ([[0, -1], [2, 1], [6, 1], [10, -1]] as const).forEach(([k, side], i) => one(P.stairs.x1 + 0.35 + k * 2.05, UP + 0.02, 6.42, high, 0.05 + i * 0.25, false, side));
  ctx.add(g);
}

const MOON = /* glsl */ `
vec2 q = (vUv - .5) * 2.; float r = length(q), e = min(length((q - vec2(.18, -.16)) / vec2(.36, .30)), length((q + vec2(.26, -.22)) / vec2(.22, .20))); e = min(e, length((q + vec2(.05, .48)) / vec2(.42, .13)));
C = shine(mix(vec3(.98, .945, .85), vec3(.66, .73, .80), smoothstep(1.2, .72, e + (nz.g - .5) * .6) * .62) * (.90 + .14 * nf.g) * (1. - .16 * smoothstep(.55, 1., r)), N, W); tone = 0.; fog = 0.; lum = 0.; line *= .4;`;
/** One house of the hill, seen from far away: a dark front, a heavy white roof, a few panes that belong to the lights. */
function farHouse(g: Geo, L: Lights, x: number, y: number, z: number, w: number, h: number, gable: boolean, t: number, seed: number, group: number): void {
  const r = rng(seed * 31 + 7), X = w / 2, d = 3.2, H = gable ? w * 0.5 : 1.15 + r() * 0.5, wall = mix('#33425f', '#4b5270', r()), yaw = (r() - 0.5) * 0.22, over = 0.36;
  g.group(() => {
    const s = g.begin({ kind: 'matte', color: wall, line: 'thin' }), f = [g.v(-X, -5, 0), g.v(X, -5, 0), g.v(X, h, 0), g.v(-X, h, 0)]; g.q(f[0], f[1], f[2], f[3]); const e0 = [g.v(X, -5, 0), g.v(X, -5, -d), g.v(X, h, -d), g.v(X, h, 0)]; g.q(e0[0], e0[1], e0[2], e0[3]); const e1 = [g.v(-X, -5, -d), g.v(-X, -5, 0), g.v(-X, h, 0), g.v(-X, h, -d)]; g.q(e1[0], e1[1], e1[2], e1[3]);
    if (gable) g.t(g.v(-X, h, 0), g.v(X, h, 0), g.v(0, h + H * 0.94, 0)); g.end(s);
    if (gable) g.sheet(6, 2, (u, v) => { const k = u * 2 - 1; return [k * (X + over), h - over * 0.4 + 0.3 + (H + over * 0.4) * Math.pow(1 - Math.abs(k), 1.1), over - v * (d + over)]; }, { kind: 'snow', color: SNOW, line: 'thin' });
    else g.sheet(3, 5, (u, v) => [(u - 0.5) * (w + over * 2), h - 0.1 + 0.3 + H * Math.pow(1 - Math.abs(v * 1.7 - 1), 1.1), over + 0.05 - v * 1.7 * (d / 2 + over)], { kind: 'snow', color: SNOW, line: 'thin' });
    // the thick edge of the snow, towards us
    if (gable) for (const e of [-1, 1]) g.beam([e * (X + over), h - over * 0.4 + 0.13, over - 0.02], [0, h + H + 0.13, over - 0.02], 0.10, 0.32, { kind: 'snow', color: SNOW, line: 'thin' }); else g.box(w + over * 2, 0.32, 0.1, { kind: 'snow', color: SNOW, line: 'thin', bevel: 0.04 }).move(0, h - 0.12, over + 0.02);
    if (r() > 0.55) { const cx = (r() - 0.5) * w * 0.6; g.box(0.44, 1.2, 0.44, { kind: 'stone', color: '#3c3f55', line: 'thin' }).move(cx, h + H * 0.5, -d * 0.45); snowCap(g, 0.27, 0.2).move(cx, h + H * 0.5 + 1.2, -d * 0.45); }
  }).rotY(yaw).move(x, y, z);
  // panes: warm paper with a cross. t = its place in the wave that runs down the hill
  const c = Math.cos(yaw), sn = Math.sin(yaw), pane = (px: number, py: number, pw: number, ph: number, col: Col): void => { const s = g.begin({ kind: 'matte', color: col, line: 'thin' }), v = (a: number, b: number): number => g.v(a, b, 0.04, 2 + t, 0); g.q(v(px - pw / 2, py), v(px + pw / 2, py), v(px + pw / 2, py + ph), v(px - pw / 2, py + ph)); g.end(s).rotY(yaw).move(x, y, z); L.glow([x + px * c + 0.2 * sn, y + py + ph / 2, z + 0.2 * c - px * sn], 0.95 + pw * 0.6, '#ff9d45', group, t); };
  const n = w > 3.7 ? 3 : 2, warm = (): Col => r.pick(['#ffbe62', '#ffad52', '#ffcf86', '#ff9f63']); for (let i = 0; i < n; i++) { if (r() < 0.16) continue; pane((i - (n - 1) / 2) * (w / n) * 0.86, h - 1.25, 0.62, 0.82, warm()); } if (h > 3.4) for (let i = 0; i < n; i++) if (r() > 0.45) pane((i - (n - 1) / 2) * (w / n) * 0.86, h - 2.75, 0.62, 0.86, warm()); if (gable) pane(0, h + H * 0.18, 0.5, 0.56, warm());
}
/** Dark roofs behind and below, and one big yard with something under the snow. */
export async function far(ctx: SceneCtx, L: Lights, group: number): Promise<void> {
  const g = ctx.geo(41), r = rng(77); g.paint({ word: C.ground });
  // three streets of the hill, each higher and further away. The wave of light starts far up at the right and runs down to the left
  for (const [n, x0, x1, y0, y1, z] of [[6, -23.5, 3.5, 3.4, 7.2, -21.5], [7, -26.5, -1.5, 1.7, 4.6, -15.5], [6, -27.5, -6.2, -0.4, 1.7, -10.2], [3, -1.2, 5.6, 4.1, 2.6, -13.6], [3, 2.2, 8.6, 5.6, 2.4, -21]] as const) for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = lerp(x0, x1, k) + (r() - 0.5) * 0.7, y = lerp(y0, y1, k) + (r() - 0.5) * 0.7; farHouse(g, L, x, y, z + (r() - 0.5) * 1.4, 2.9 + r() * 1.5, 2.7 + r() * 1.7, r() > 0.5, Math.min(0.98, Math.max(0.01, 0.62 - (x + z * 0.35 + 3) / 46)), Math.round(x * 13 + z * 7), group); }
  ctx.add(g, { shadow: false, material: ctx.own(perStage(worldMaterial({ head: '//HILL', uniforms: L.u, frag: `if (vUv.x > 1.5) { float a = uOn[${group}] * smoothstep(-.012, .012, uRun[${group}] - (vUv.x - 2.) + .013) * (.94 + .06 * sin(uTime * 2.3 + W.x * 5.)); C = mix(vec3(.17, .22, .34), shine(C * (.80 + .16 * nf.g), N, W), a); tone = mix(tone, .1, a); fog *= 1. - .85 * a; line *= 1. - .5 * a; }` }), '//HILL', '', 'uniform float uOn[30]; uniform float uRun[30];')) });
  await ctx.breathe();
  // below us: the next street down the hill. Its roofs frame the picture
  const f = ctx.geo(42); f.paint({ word: C.ground });
  for (const [x, y, z, w, s] of [[-21.5, -2.7, 11.4, 6.2, 1], [-14.4, -3.3, 12.2, 5.4, 2], [-8.2, -2.9, 11.6, 5.0, 3], [-1.9, -2.2, 11.9, 6.0, 4], [5.4, -1.3, 11.2, 5.6, 5], [11.9, -1.8, 11.9, 5.2, 6], [18.4, -1.1, 11.3, 6.4, 7]] as const) {
    const H = 1.35 + (s % 3) * 0.18, D = 2.1; f.sheet(6, 6, (u, v) => { const t = v * 2 - 1; return [x + (u - 0.5) * w, y + H * (1 - Math.abs(t) ** 1.15), z + D * t]; }, { kind: 'roof', color: Q.roof, double: true }).flip();
    snowOn(f, (u, v) => { const t = v * 2 - 1; return [x + (u - 0.5) * (w + 0.2), y + H * (1 - Math.abs(t) ** 1.15), z - (D + 0.12) * t]; }, [0, 1, 0], 0.3, { nu: 10, nv: 7, word: C.ground, seed: s });
    if (s % 2) { f.box(0.5, 1.5, 0.5, { color: Q.barkDeep, kind: 'stone', bevel: 0.03 }).move(x + w * 0.22, y + 0.7, z - 0.4); snowCap(f, 0.3, 0.16).move(x + w * 0.22, y + 2.2, z - 0.4); }
  }
  ctx.add(f, { shadow: false }); await ctx.breathe();
  // in the yard: somebody has sat there for a hundred years. Through the open gate one sees a belly like a boiler; its head stands before the moon
  const k = ctx.geo(43), iron: Col = '#46526c', pale: Col = '#6f7c96', snowy = { color: SNOW, kind: 'snow' as const, line: 'normal' as const }; k.paint({ word: C.ground, kind: 'matte', color: iron, line: 'normal' }); k.group(() => {
    k.lathe([[0, 0.1], [1.35, 0.1], [1.52, 0.5], [1.58, 1.6], [1.46, 2.65], [1.02, 3.02], [0, 3.06]], { sides: 20 }); for (const y of [0.62, 1.72, 2.62]) k.lathe([[1.55, y], [1.63, y], [1.63, y + 0.1], [1.5, y + 0.1]], { sides: 20, color: pale, line: 'thin' });
    k.cyl(0.52, 0.56, 0.34, { sides: 14 }).move(0, 2.98, 0); k.lathe([[0, 3.26], [0.9, 3.26], [0.96, 3.36], [0.96, 4.52], [0.84, 4.68], [0, 4.7]], { sides: 18, line: 'bold' }); k.lathe([[0.95, 3.62], [1.0, 3.62], [1.0, 3.7], [0.95, 3.7]], { sides: 18, color: pale, line: 'thin' });
    k.cyl(0.36, 0.36, 0.12, { sides: 18, color: pale }).rotX(Math.PI / 2).move(0, 4.16, 0.9); k.cyl(0.27, 0.27, 0.05, { sides: 18, color: '#1c2436' }).rotX(Math.PI / 2).move(0, 4.16, 1.02); k.box(0.62, 0.13, 0.08, { color: '#1c2436', line: 'thin' }).move(0, 3.38, 0.94);
    k.rod([0.32, 4.7, 0], [0.38, 5.72, 0], 0.035, { color: iron, line: 'thin' }); k.sphere(0.085, { seg: 8, color: pale }).move(0.38, 5.76, 0); for (const e of [-1, 1]) k.sphere(0.5, { seg: 12, line: 'normal' }).move(e * 1.72, 2.5, 0.1);
    k.tube(curve([[1.85, 2.45, 0.2], [2.75, 2.25, 0.9], [3.35, 1.3, 1.5], [3.3, 0.15, 2.0]], 9), 0.24, { sides: 8, line: 'normal' }); for (const [x, y, z] of [[2.75, 2.25, 0.9], [3.35, 1.3, 1.5]] as const) k.sphere(0.33, { seg: 10, color: pale, line: 'thin' }).move(x, y, z);
    // the snow of a hundred winters: a cap, epaulettes, a blanket over the knees
    k.ico(1.02, 3, snowy).noise(0.12, 0.8, 3).scale(1.06, 0.42, 1.06).move(-0.06, 4.74, 0); k.ico(0.56, 2, snowy).noise(0.08, 1.2, 5).scale(1.15, 0.5, 1.1).move(-1.72, 2.92, 0.08); k.ico(0.56, 2, snowy).noise(0.08, 1.2, 6).scale(1.2, 0.5, 1.1).move(1.74, 2.92, 0.12); k.ico(2.4, 3, snowy).noise(0.32, 0.6, 7).scale(1.25, 0.42, 1.0).move(0.2, 0.05, 1.2); k.ico(1.2, 2, snowy).noise(0.25, 0.9, 3).scale(1.8, 0.55, 1).move(-2.6, 0.2, 0.9);
  }).rotY(-0.16).move(18.3, UP, -9.6); ctx.add(k);
  // the moon stands behind the gate: a disc of bare paper
  const m = ctx.geo(44), [x, y, z] = P.moon; m.paint({ word: 63, kind: 'paper', line: 'thin', color: '#fff8e6' }); const R = P.moonR, s = m.begin(), c0 = m.v(0, 0, 0, 0.5, 0.5), ring = circle(R, 48).map(([a, b]) => m.v(a, b, 0, 0.5 + (a / R) * 0.5, 0.5 + (b / R) * 0.5)); ring.forEach((v, i) => m.t(c0, v, ring[(i + 1) % ring.length])); m.end(s).move(x, y, z);
  ctx.add(m, { material: ctx.own(perStage(worldMaterial({ head: '//MOON', frag: MOON }), '//MOON', '', '')), shadow: false }).frustumCulled = false;
}
