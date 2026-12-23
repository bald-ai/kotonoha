/** 1-1: the things she meets on the way. Bridge, looking stones, signpost, milestones, rocks that hold the dead wood, steps and gate. */
import { CH_ALWAYS, circle, clamp, curve, hash3, lerp, mix, rng, TAU, type Geo, type V3 } from '../kit/geo';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { bar, faceQuat, milestone, place, stoneLantern, torii, type Face } from '../kit/arch';
import { PAL as P, steps } from '../kit/stage';
import { ground, HIGH } from './a1s1.land';
import { AT, timber } from './a1s1.plan';

const G = P.autumn.ground, B = P.autumn.built;
export const GOLD: readonly [number, number, number] = [0.93, 0.74, 0.34];

/** Height of the bridge deck at x: the left half of an arch. */
export const deck = (x: number): number => { const t = clamp((x + 1.75) / 10.1, 0, 1); return 1.42 * Math.pow(Math.sin(Math.PI * t), 0.86); };

/** A sign on a face. */
export const write = (s: InkGlyphs, char: string, f: Face, k = 0.86, color: readonly [number, number, number] = GOLD): number => {
  const z = Math.min(f.w, f.h) * k; return s.add(char, { position: [f.at[0] + f.normal[0] * 0.006, f.at[1] + f.normal[1] * 0.006, f.at[2] + f.normal[2] * 0.006], size: z, rotation: faceQuat(f), style: 'paint', color });
};

export function props(ctx: SceneCtx, W: { yama: number; kawa: number; ki: number }): { signs: InkGlyphs; pebbles: V3[][] } {
  const g = ctx.geo(51), signs = ink.signs(ctx, 24), pebbles: V3[][] = [];
  // ── milestones 一 二 三, each with as many pebbles on its head
  for (const [i, p] of [AT.mile1, AT.mile2, AT.mile3].entries()) {
    const at: V3 = [p[0], ground(p[0], p[2]), p[2]], m = place(milestone(g, { height: 1.12, width: 0.40, seed: 3 + i, word: W.yama }), at, [0.18, -0.1, -0.22][i]);
    write(signs, '一二三'[i], m.faces.front, 0.95);
    const top = at[1] + 1.1, list: V3[] = [];
    for (let k = 0; k <= i; k++) { const x = at[0] + (k - i / 2) * 0.13, z = at[2] + (k % 2) * 0.05; g.ico(0.062, 2, { color: ['#efe8d8', '#d8cfba', '#c9c2b0'][k], kind: 'stone', word: W.yama }).scale(1.1, 0.72, 1).move(x, top + 0.03, z); list.push([x, top + 0.05, z]); }
    pebbles.push(list);
  }
  signpost(ctx, g, signs, W.yama);
  for (const p of [AT.lookA, AT.lookC]) lookingStone(g, signs, [p[0], ground(p[0], p[2]), p[2]], W.yama);
  lookingStone(g, signs, [AT.lookB[0], deck(AT.lookB[0]) + 0.02, AT.lookB[2]], W.yama, 0.44);
  bridge(g, signs, W.ki);
  holders(g, W.yama);
  // ── the way on: steps, gate, lantern
  const s = steps(g, [[14.7, -0.3], [15.1, -1.9], [15.7, -3.5]], ground(14.7, -0.3), HIGH, { width: 2.0, word: W.yama, rise: 0.145 });
  void s;
  place(torii(g, { height: 4.3, word: W.ki, rope: true }), [15.9, 1.98, -4.9], -0.1);
  place(stoneLantern(g, { height: 1.7, word: W.ki, lit: false }), [13.2, ground(13.2, -0.2), -0.4], 0.2);
  ctx.add(g);
  return { signs, pebbles };
}

/** 人 cut into a flat round stone, two worn footprints below it. */
export function lookingStone(g: Geo, signs: InkGlyphs, at: V3, word: number, r = 0.62): void {
  const n = 18, seed = Math.round(at[0] * 7 + at[2] * 3 + 60), rim = circle(r, n).map(([x, z], i) => { const k = 1 + 0.05 * (hash3(i, 1, 2, seed) - 0.5) * 2; return [x * k, z * k] as const; });
  g.group(() => {
    g.extrude(rim, 0.17, { bevel: 0.035, color: mix(G.stone, '#ffffff', 0.25), kind: 'stone', word, crease: 30 }).move(0, -0.05, 0);
    g.extrude(rim.map(([x, z]) => [x * 0.86, z * 0.86] as const), 0.012, { color: mix(G.rock2, '#1f2a44', 0.72), kind: 'stone', word }).move(0, 0.115, 0);
    for (const s of [-1, 1]) g.extrude(circle(0.055, 9, 0.105).map(([x, z]) => [x + s * 0.082, z + r * 0.44] as const), 0.008, { color: '#c9c2b0', kind: 'stone', word }).move(0, 0.125, 0);
  }).move(at[0], at[1], at[2]);
  signs.add('人', { position: [at[0], at[1] + 0.136, at[2] - r * 0.16], size: r * 1.05, rotation: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2], style: 'paint', color: GOLD });
}

/** Three stone arms on a post: 山 points up, 川 to the water, 木 to the far bank. */
function signpost(ctx: SceneCtx, g: Geo, signs: InkGlyphs, word: number): void {
  const p = AT.signpost, y0 = ground(p[0], p[2]), dark = mix(G.rock2, '#1f2a44', 0.72), stone = G.stone;
  void ctx;
  const board = (pts: [number, number][], at: V3, rz: number, glyph: string, gx: number, size: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), cr = Math.cos(rz), sr = Math.sin(rz);
    g.group(() => {
      g.plate(pts, 0.13, { bevel: 0.022, color: stone, kind: 'stone', word, crease: 30 });
      g.plate(pts.map(([x, y]) => { const mx = pts.reduce((q, a) => q + a[0], 0) / pts.length, my = pts.reduce((q, a) => q + a[1], 0) / pts.length; return [mx + (x - mx) * 0.86, my + (y - my) * 0.80] as [number, number]; }), 0.02, { color: dark, kind: 'stone', word }).move(0, 0, 0.068);
    }).rotZ(rz).rotY(yaw).move(at[0], at[1], at[2]);
    const lx = gx * cr, ly = gx * sr, q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], z = [0, 0, Math.sin(rz / 2), Math.cos(rz / 2)];
    signs.add(glyph, { position: [at[0] + lx * c + 0.088 * s, at[1] + ly, at[2] - lx * s + 0.088 * c], size, rotation: [q[1] * z[2], q[1] * z[3], q[3] * z[2], q[3] * z[3]], style: 'paint', color: GOLD });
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
function bridge(g: Geo, signs: InkGlyphs, word: number): void {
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
  const f = at(X0 + 0.08, 0.5, half + 0.088); signs.add('川', { position: [f[0], f[1], f[2] + 0.004], size: 0.17, style: 'paint', color: GOLD });
  // the far end: two posts and nothing between them
  for (const s of [-1, 1]) { g.box(0.17, 0.9, 0.17, { ...w, color: red, bevel: 0.012 }).rotZ(s * 0.05).move(8.55, 0.35, z0 + s * half); g.box(0.2, 0.05, 0.2, { ...w, color: B.black }).move(8.55 - s * 0.04, 1.22, z0 + s * half); }
  // the last railing post leans out over the water and holds the tag
  const q = AT.tagB; g.rod([q[0] - 0.08, deck(2.55) - 0.1, z0 - half], [q[0], q[1] + 0.42, q[2] + 0.05], 0.05, { ...w, sides: 6, r1: 0.032, color: red });
}

/** White rocks that carry the dead wood. None of them may stand in front of a piece as seen from look C. */
function holders(g: Geo, word: number): void {
  const c = { kind: 'stone' as const, word }, light = mix(G.stone, '#ffffff', 0.35);
  /** A crag through a few cross-sections: [y, middle x, middle z, half x, half z]. */
  const crag = (rows: [number, number, number, number, number][], seed: number) => {
    g.sheet(14, rows.length * 2, (u, v) => { const f = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(f)), t = f - i, q = rows[i].map((a, k) => lerp(a, rows[i + 1][k], t)), a = -u * TAU, k = 1 + 0.10 * (hash3(Math.round(u * 14) % 14, Math.round(v * 5), 1, seed) - 0.5); return [q[1] + Math.cos(a) * q[3] * k, q[0], q[2] + Math.sin(a) * q[4] * k]; }, { ...c, color: light, closedU: true }).smooth(22).shade(0.55, 1);
    const top = rows[rows.length - 1]; g.ico(1, 1, { ...c, color: light }).scale(top[3], 0.12, top[4]).move(top[1], top[0], top[2]);
  };
  const t1 = timber(0), l = t1[0], r = t1[t1.length - 1];
  crag([[-1.4, l[0], l[2] - 0.95, 0.75, 0.62], [0.2, l[0], l[2] - 0.80, 0.55, 0.46], [1.7, l[0], l[2] - 0.62, 0.42, 0.36], [l[1] - 0.14, l[0], l[2] - 0.28, 0.40, 0.36]], 3);
  crag([[-1.4, r[0] + 0.1, r[2] + 0.55, 0.8, 0.66], [0.4, r[0], r[2] + 0.42, 0.55, 0.48], [1.9, r[0], r[2] + 0.30, 0.42, 0.40], [r[1] - 0.14, r[0], r[2] + 0.18, 0.38, 0.36]], 7);
  const t4 = timber(3), e = t4[t4.length - 1]; // the twig lies across a boulder on the bank
  crag([[-0.3, e[0] + 0.05, e[2] + 0.22, 0.60, 0.52], [0.7, e[0], e[2] + 0.18, 0.52, 0.44], [e[1] - 0.09, e[0], e[2] + 0.06, 0.34, 0.27]], 11);
  const t3 = timber(2), f = t3[t3.length - 1]; // the mast is jammed between rocks on a gravel bar
  crag([[-1.4, f[0], f[2] - 0.6, 1.3, 1.0], [0.3, f[0], f[2] - 0.5, 0.95, 0.7], [1.5, f[0], f[2] - 0.38, 0.62, 0.46], [f[1] - 0.05, f[0], f[2] - 0.22, 0.40, 0.30]], 15);
}
void curve; void CH_ALWAYS;
