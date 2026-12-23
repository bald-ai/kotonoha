/** 1-1: the things she meets on the way. Bridge, looking stones, signpost, milestones, rocks that hold the dead wood, steps and gate. */
import type { Mesh } from 'three';
import { circle, clamp, curve, hash3, lerp, mix, rng, TAU, type Geo, type V3 } from '../kit/geo';
import { INK } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { bar, milestone, place, stoneLantern, torii, type Footprint } from '../kit/arch';
import { PAL as P, steppingStones, steps, type Way } from '../kit/stage';
import { stage, type Stage } from '../game';
import { ground, HIGH } from './a1s1.land';
import { AT, SECRET, secretAt } from './a1s1.plan';

const G = P.autumn.ground, B = P.autumn.built;
export const GOLD = '#edbd57';

/** Height of the bridge deck at x: the left half of an arch. */
export const deck = (x: number): number => { const t = clamp((x + 1.75) / 10.1, 0, 1); return 1.42 * Math.pow(Math.sin(Math.PI * t), 0.86); };

export interface Made { pebbles: Mesh[][]; block: Footprint[]; steps: Way }
export async function props(ctx: SceneCtx, W: { yama: number; kawa: number; ki: number }): Promise<Made> {
  const g = ctx.geo(51), S = stage(ctx), pebbles: Mesh[][] = [], block: Footprint[] = [];
  // ── milestones 一 二 三, each with as many pebbles on its head
  for (const [i, p] of [AT.mile1, AT.mile2, AT.mile3].entries()) {
    const at: V3 = [p[0], ground(p[0], p[2]), p[2]], yaw = [0.18, -0.1, -0.22][i], m = place(milestone(g, { height: 1.12, width: 0.40, seed: 3 + i, word: W.yama }), at, yaw), f = m.faces.front;
    S.sign({ id: `mile.${i + 1}`, text: '一二三'[i], at: [f.at[0] + f.normal[0] * 0.006, f.at[1], f.at[2] + f.normal[2] * 0.006], size: Math.min(f.w, f.h) * 0.98, yaw, style: 'paint', color: GOLD, notice: 4 });
    block.push(...m.block);
    const top = at[1] + 1.13, list: Mesh[] = [];
    for (let k = 0; k <= i; k++) {      // each pebble is a thing of its own: they hop
      const q = ctx.geo(70 + i * 4 + k); q.ico(0.064, 2, { color: ['#efe8d8', '#d8cfba', '#c9c2b0'][k], kind: 'stone', word: W.yama, line: 'normal' }).scale(1.1, 0.72, 1);
      const m = ctx.prop(q, { shadow: 'live' }); m.position.set(at[0] + (k - i / 2) * 0.13, top, at[2] + (k % 2) * 0.05); list.push(m);
    }
    pebbles.push(list);
  }
  await ctx.breathe();
  signpost(S, g, W.yama); block.push({ x: AT.signpost[0], z: AT.signpost[2], r: 0.35 });
  lookingStone(S, g, 'A', [AT.lookA[0], ground(AT.lookA[0], AT.lookA[2]), AT.lookA[2]], W.yama);
  lookingStone(S, g, 'C', [AT.lookC[0], ground(AT.lookC[0], AT.lookC[2]), AT.lookC[2]], W.yama);
  lookingStone(S, g, 'B', [AT.lookB[0], deck(AT.lookB[0]) + 0.02, AT.lookB[2]], W.yama, 0.44);
  await ctx.breathe();
  bridge(S, g, W.ki); await ctx.breathe();
  // stones to walk on: to the second view, and a few forgotten ones to a third that nobody mentions
  steppingStones(g, [[-8.7, 5.4], [-9.0, 3.6], [-8.7, 1.4], [-8.0, -0.9], [-7.6, -2.5]], ground, { size: 0.72, gap: 1.5, word: W.yama, seed: 4, proud: 0.04 });
  steppingStones(g, [[-16.6, 3.4], [-17.1, 0.4], [-16.9, -2.8], [-17.0, -6.2]], ground, { size: 0.42, gap: 1.75, word: W.yama, seed: 9, proud: 0.02 });
  lookingStone(S, g, 'S', [SECRET.at[0], ground(SECRET.at[0], SECRET.at[2]), SECRET.at[2]], W.yama, 0.56, true);
  dolmen(g, W.yama); block.push(tally(S, g, W.yama)); await ctx.breathe();
  // ── a stake and a dead twig, each with a string for a tag
  const a = AT.tagA, ya = ground(a[0], a[2]); g.rod([a[0] + 0.20, ya - 0.1, a[2] - 0.02], [a[0] + 0.17, a[1] + 0.10, a[2]], 0.022, { sides: 6, r1: 0.016, color: B.wood2, kind: 'wood', word: W.ki }); g.tube([[a[0] + 0.17, a[1] + 0.06, a[2]], [a[0] + 0.08, a[1] + 0.045, a[2] + 0.005], [a[0], a[1], a[2]]], 0.0035, { sides: 4, color: B.rope, kind: 'cloth', word: W.ki, line: 'thin' });
  const c = AT.tagC, yc = ground(c[0], c[2]); g.tube(curve([[c[0] + 0.12, yc - 0.1, c[2] + 0.32], [c[0] + 0.16, yc + 0.7, c[2] + 0.30], [c[0] + 0.05, yc + 1.4, c[2] + 0.25], [c[0], c[1] + 0.16, c[2]]], 10), (t) => lerp(0.032, 0.012, t), { sides: 6, color: B.wood2, kind: 'wood', word: W.ki }); g.tube([[c[0] + 0.10, yc + 1.1, c[2] + 0.28], [c[0] + 0.22, yc + 1.32, c[2] + 0.5], [c[0] + 0.20, yc + 1.55, c[2] + 0.62]], (t) => lerp(0.017, 0.006, t), { sides: 5, color: B.wood2, kind: 'wood', word: W.ki });
  // ── the way on: steps, gate, lantern
  await ctx.breathe();
  const st = steps(g, [[14.8, -0.2], [15.6, -1.9], [16.5, -3.6]], ground(14.8, -0.2), HIGH, { width: 2.0, word: W.yama, rise: 0.145 });
  const t = place(torii(g, { height: 4.3, word: W.ki, rope: true }), [17.2, 1.98, -5.7], -0.16); block.push(...t.block);
  const l = place(stoneLantern(g, { height: 1.7, word: W.yama, lit: false }), [13.2, ground(13.2, -0.2), -0.4], 0.2); block.push(...l.block);
  await ctx.breathe();
  ctx.add(g);
  return { pebbles, block, steps: st };
}

/** 人 cut into a flat round stone, two worn footprints below it. */
export function lookingStone(S: Stage, g: Geo, id: string, at: V3, word: number, r = 0.62, mossy = false): void {
  const n = 18, seed = Math.round(at[0] * 7 + at[2] * 3 + 60), rim = circle(r, n).map(([x, z], i) => { const k = 1 + 0.05 * (hash3(i, 1, 2, seed) - 0.5) * 2; return [x * k, z * k] as const; });
  g.group(() => {
    g.extrude(rim, 0.17, { bevel: 0.035, color: mix(G.stone, '#ffffff', 0.25), kind: 'stone', word, crease: 30, line: 'use' }).move(0, -0.05, 0);
    g.extrude(rim.map(([x, z]) => [x * 0.86, z * 0.86] as const), 0.012, { color: INK.slate, kind: 'matte', word }).move(0, 0.115, 0);
    for (const s of [-1, 1]) g.extrude(circle(0.055, 9, 0.105).map(([x, z]) => [x + s * 0.082, z + r * 0.44] as const), 0.008, { color: '#c9c2b0', kind: 'stone', word }).move(0, 0.125, 0);
  }).move(at[0], at[1], at[2]);
  if (mossy) for (let i = 0; i < 9; i++) { const a = 1.6 + i * 0.42, k = r * (0.72 + 0.3 * hash3(i, 2, 1)); g.ico(1, 2, { color: i % 3 ? G.moss : mix(G.moss, '#ffffff', 0.2), kind: 'foliage', word, line: 'thin' }).scale(0.16 + 0.07 * hash3(i, 1, 1), 0.06, 0.13).move(at[0] + Math.cos(a) * k, at[1] + 0.13, at[2] + Math.sin(a) * k); }
  S.sign({ id: `look.${id}`, text: '人', at: [at[0], at[1] + 0.136, at[2] - r * 0.16], size: r * 1.05, lean: Math.PI / 2, style: 'paint', color: GOLD, where: `look.${id}`, touch: false, notice: 3 });
}

/** A slate against his boulder, scratched by somebody with very short arms: he has counted how long he has been waiting. */
function tally(S: Stage, g: Geo, word: number): Footprint {
  const x = -10.72, z = -1.96, y = ground(x, z) - 0.04, yaw = 0.14, lean = 0.30, c = Math.cos(yaw), s = Math.sin(yaw);
  const rim: [number, number][] = [[-0.55, 0], [0.51, 0], [0.57, 0.20], [0.50, 0.43], [0.12, 0.47], [-0.16, 0.44], [-0.45, 0.49], [-0.58, 0.24]];
  g.group(() => {
    g.plate(rim, 0.09, { bevel: 0.02, color: G.stone, kind: 'stone', word, crease: 30 });
    g.plate(rim.map(([a, b]) => [a * 0.91, 0.235 + (b - 0.235) * 0.84] as [number, number]), 0.015, { color: INK.slate, kind: 'matte', word }).move(0, 0, 0.047);
  }).rotX(-lean).rotY(yaw).move(x, y, z);
  const h = 0.232 * Math.cos(lean) + 0.064 * Math.sin(lean), d = 0.064 * Math.cos(lean) - 0.232 * Math.sin(lean);
  S.sign({ id: 'tally', text: '一二三', at: [x + d * s, y + h, z + d * c], size: 0.28, yaw, lean, advance: 1.15, style: 'paint', color: '#e9e2cf', notice: 5 });
  return { x, z, r: 0.4 };
}

/** Three stone arms on a post: 山 points up, 川 to the water, 木 to the far bank. */
function signpost(S: Stage, g: Geo, word: number): void {
  const p = AT.signpost, y0 = ground(p[0], p[2]), dark = INK.slate, stone = G.stone;
  const board = (pts: [number, number][], at: V3, rz: number, glyph: string, gx: number, size: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), cr = Math.cos(rz), sr = Math.sin(rz);
    g.group(() => {
      g.plate(pts, 0.13, { bevel: 0.022, color: stone, kind: 'stone', word, crease: 30 });
      g.plate(pts.map(([x, y]) => { const mx = pts.reduce((q, a) => q + a[0], 0) / pts.length, my = pts.reduce((q, a) => q + a[1], 0) / pts.length; return [mx + (x - mx) * 0.86, my + (y - my) * 0.80] as [number, number]; }), 0.02, { color: dark, kind: 'matte', word }).move(0, 0, 0.068);
    }).rotZ(rz).rotY(yaw).move(at[0], at[1], at[2]);
    const lx = gx * cr, ly = gx * sr;
    S.sign({ id: `signpost.${glyph}`, text: glyph, at: [at[0] + lx * c + 0.088 * s, at[1] + ly, at[2] - lx * s + 0.088 * c], size, yaw, style: 'paint', color: GOLD, where: 'signpost', notice: 5 });
  };
  g.box(0.24, 1.52, 0.22, { bevel: 0.03, color: stone, kind: 'stone', word }).rotY(0.12).move(p[0], y0 - 0.06, p[2]).shade(0.6, 1);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; g.ico(0.13 + 0.05 * hash3(i, 1, 1), 1, { color: mix(G.stone2, G.moss, hash3(i, 2, 1) * 0.7), kind: 'stone', word }).scale(1.25, 0.6, 1).move(p[0] + Math.sin(a) * 0.27, y0 + 0.02, p[2] + Math.cos(a) * 0.22); }
  // up: the top stone is an arrow head
  board([[-0.25, -0.26], [0.25, -0.26], [0.25, 0.16], [0, 0.46], [-0.25, 0.16]], [p[0], y0 + 1.72, p[2] + 0.02], 0, '山', 0, 0.36, 0.1);
  // right, down to the water
  board([[-0.2, -0.17], [0.5, -0.17], [0.72, 0], [0.5, 0.17], [-0.2, 0.17]], [p[0] + 0.1, y0 + 1.14, p[2] + 0.13], -0.09, '川', 0.2, 0.28, 0.05);
  // further right: the longest one
  board([[-0.2, -0.17], [0.86, -0.17], [1.08, 0], [0.86, 0.17], [-0.2, 0.17]], [p[0] + 0.1, y0 + 0.72, p[2] + 0.13], 0.07, '木', 0.36, 0.29, -0.06);
}

/** The red bridge. It starts well and then it stops. */
function bridge(S: Stage, g: Geo, word: number): void {
  const w = { kind: 'wood' as const, word }, z0 = 3, half = 0.78, red = B.red, X0 = -1.75, X1 = 2.62, at = (x: number, dy = 0, z = 0): V3 => [x, deck(x) + dy, z0 + z], r = rng(6);
  const n = 15;
  for (let i = 0; i < n; i++) {
    const a = lerp(X0, X1, i / n), b = lerp(X0, X1, (i + 1) / n), last = i > n - 3, gap = i === n - 2, c = mix(mix(B.wood, B.grey, 0.45), B.wood2, hash3(i, 1, 1, 6) * 0.35);
    if (gap) continue;
    const len = Math.hypot(b - a, deck(b) - deck(a)) - 0.02, wide = last ? 1.0 : 1.62 + 0.05 * hash3(i, 2, 1, 6);
    g.box(len, 0.07, wide, { ...w, color: c, bevel: 0.012 }).rotY(last ? 0.16 : (hash3(i, 3, 1) - 0.5) * 0.02).rotZ(Math.atan2(deck(b) - deck(a), b - a) - (last ? 0.2 : 0)).move((a + b) / 2, (deck(a) + deck(b)) / 2 - 0.035 - (last ? 0.03 : 0), z0 + (last ? 0.24 : 0));
  }
  for (const s of [-1, 1]) {
    const z = s * half, end = s < 0 ? X1 + 0.35 : X1 - 0.25, line = (dy: number, x1: number, zz = z) => Array.from({ length: 13 }, (_, i) => at(lerp(X0, x1, i / 12), dy, zz));
    bar(g, line(-0.17, end, z * 0.86), 0.13, (t) => 0.24 * (t > 0.95 ? 0.5 : 1), { ...w, color: red });
    bar(g, line(0.09, end - 0.3), 0.09, 0.09, { ...w, color: red });
    const railEnd = s < 0 ? X1 - 0.35 : X1 - 1.25;
    g.tube(line(0.78, railEnd).map((p, i) => [p[0], p[1] - (i === 12 ? 0.05 : 0), p[2]] as V3), (t) => (t > 0.97 ? 0.022 : 0.05), { ...w, sides: 7, color: red });
    bar(g, line(0.46, railEnd - 0.25), 0.045, 0.06, { ...w, color: red });
    for (let i = 0; i <= 3; i++) {
      const x = lerp(X0 + 0.08, X1 - 0.35, i / 3), first = i === 0, h = first ? 0.98 : 0.8; if (s > 0 && i === 3) continue;
      const p = at(x, 0, z); g.box(first ? 0.17 : 0.085, h, first ? 0.17 : 0.085, { ...w, color: red, bevel: 0.012 }).move(p[0], p[1] - 0.02, p[2]);
      if (first) { g.box(0.2, 0.05, 0.2, { ...w, color: B.black }).move(p[0], p[1] + h - 0.03, p[2]); g.lathe([[0.075, 0], [0.085, 0.03], [0.05, 0.06], [0.055, 0.08], [0.085, 0.14], [0.06, 0.21], [0, 0.27]], { sides: 9, crease: 70, color: B.gold, kind: 'metal', word }).move(p[0], p[1] + h + 0.02, p[2]); }
    }
    for (const x of [-0.35, 1.7]) { const p = at(x, 0, z * 0.84); g.rod([p[0], -1.6, p[2] * 1.0 + s * 0.05], [p[0], p[1] - 0.2, p[2]], 0.085, { ...w, sides: 8, color: red }).shade(0.5, 0.9); }
    // splinters
    const e = at(end, -0.17, z * 0.86); for (let i = 0; i < 4; i++) g.rod([e[0] - 0.12, e[1] + (i - 1.5) * 0.05, e[2]], [e[0] + r.range(0.1, 0.32), e[1] + (i - 1.5) * 0.06 + r.range(-0.03, 0.05), e[2] + r.range(-0.03, 0.03)], 0.028, { ...w, sides: 4, r1: 0.004, color: mix(B.wood, '#ffffff', 0.3) });
  }
  for (const x of [-0.35, 1.7]) { const p = at(x); g.box(0.12, 0.12, 1.6, { ...w, color: red }).move(p[0], p[1] - 0.6, z0); }
  // 川 on the first post
  const f = at(X0 + 0.08, 0.5, half + 0.088); S.sign({ id: 'bridge', text: '川', at: [f[0], f[1], f[2] + 0.004], size: 0.19, style: 'paint', color: GOLD, notice: 3 });
  // the far end: two posts and nothing between them
  for (const s of [-1, 1]) { g.box(0.17, 0.9, 0.17, { ...w, color: red, bevel: 0.012 }).rotZ(s * 0.05).move(8.55, 0.35, z0 + s * half); g.box(0.2, 0.05, 0.2, { ...w, color: B.black }).move(8.55 - s * 0.04, 1.22, z0 + s * half); }
  // a fishing rod is tied to the last railing post. It leans out over the water and holds the tag: thin, at the very edge of the view from the looking stone
  const q = AT.tagB, tip: V3 = [q[0] + 0.27, q[1] + 0.35, q[2] - 0.02];
  g.tube(curve([[2.42, deck(2.3) + 0.05, z0 - half + 0.05], [2.72, deck(2.3) + 0.75, z0 - half - 0.30], [q[0] + 0.23, q[1] - 0.25, q[2] + 0.06], tip], 14), (t) => lerp(0.024, 0.011, t), { sides: 6, color: B.wood2, kind: 'wood', word });
  g.tube(curve([tip, [q[0] + 0.15, q[1] + 0.335, q[2]], [q[0] + 0.02, q[1] + 0.27, q[2]], [q[0], q[1] + 0.12, q[2]]], 8), 0.0035, { sides: 4, color: B.rope, kind: 'cloth', word, line: 'thin' });
}

/** The secret: a slab, a slanting leg and a square boulder with a hole. */
function dolmen(g: Geo, word: number): void {
  const y = ground(...([0, 2].map((i) => secretAt(0.46, 0.9, 0)[i]) as [number, number])), yaw = SECRET.yaw, S = SECRET.size, c = { kind: 'stone' as const, word, color: '#61666a' }, P3 = (u: number, v: number, d = 0): V3 => secretAt(u, v, y, d);
  const slab = (a: V3, b: V3, thick: number, deep: number, seed: number) => {      // a long stone from a to b, cut by a few planes
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz), roll = Math.atan2(dy, Math.hypot(dx, dz)), r = rng(seed), q = Array.from({ length: 6 }, () => [r.range(-1, 1), r.range(-1, 1), r.range(0.72, 1)] as const);
    g.ico(1, 3, c).warp((p) => { for (let i = 0; i < 3; i++) p[i] = Math.sign(p[i]) * Math.pow(Math.abs(p[i]), 0.42); for (const [i, k] of [[0, 0.98], [1, 0.9], [2, 0.92]] as const) p[i] = clamp(p[i], -k, k); for (const [m, n, d] of q) { const e = p[1] * m + p[2] * n - d * 1.15; if (e > 0) { p[1] -= m * e * 0.6; p[2] -= n * e * 0.6; } } p[1] += 0.10 * Math.sin(p[0] * 4 + seed); })
      .smooth(30).scale(l / 2, thick / 2, deep / 2).rotZ(roll).rotY(yaw).move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2).shade(0.55, 1).tint((_x, yy, z) => (yy > Math.max(a[1], b[1]) + thick * 0.30 && Math.sin(z * 9 + yy * 5) > -0.5 ? G.moss : undefined));
  };
  slab(P3(0.06, 0.185), P3(0.90, 0.16), S * 0.115, 1.25, 3);
  slab(P3(0.05, 0.86, -0.5), P3(0.47, 0.20, -0.1), S * 0.115, 0.55, 7);
  for (const [a, b, n] of [[[0.36, 0.50], [0.36, 0.93], 11], [[0.82, 0.50], [0.80, 0.93], 13], [[0.33, 0.52], [0.85, 0.51], 15], [[0.34, 0.87], [0.82, 0.87], 17]] as const) slab(P3(a[0], a[1], 0.35), P3(b[0], b[1], 0.35), S * 0.098, 0.8, n);
  for (const [u, d, R] of [[-0.12, 0.4, 0.3], [1.12, 0.2, 0.36], [1.02, -0.9, 0.2], [0.16, 1.0, 0.24]] as const) { const p = P3(u, 0.9, d); g.ico(R, 2, { ...c, color: G.stone }).noise(0.25, 1.4, u * 9).scale(1.2, 0.7, 1).move(p[0], ground(p[0], p[2]) + R * 0.3, p[2]); }
}
