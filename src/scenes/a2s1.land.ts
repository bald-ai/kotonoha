/** II-1: everything that stands still: banks, islets, pier, boards, old stones, the far shore. Positions: a2s1.plan.ts. */
import type { InstancedMesh, Mesh } from 'three';
import { PIGMENT, INK } from '../core/look-palette';
import type { Placement, SceneCtx } from '../core/scene';
import { circle, curve, fbm2, Geo, mix, noise2, rng, smoothstep, TAU, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { AT, DECK, LAND, STONES, type Landing } from './a2s1.plan';
import type { Islet } from './a2s1.water';

const P = PIGMENT;
const WOOD = '#a9805a', WOOD_D = '#7a5a42', PALE = '#f1e7cf', BLUE = '#3f6a9a';

/** Ellipses the ripples lie around. */
export const ISLETS: readonly Islet[] = [
  ...Object.values(LAND).filter((l) => l.word !== 'かさ').map((l) => ({ x: l.at[0], z: l.at[1], rx: l.rx, rz: l.rz })),
  { x: LAND.raft.at[0], z: LAND.raft.at[1], rx: 2.5, rz: 1.35 }, { x: AT.head[0], z: AT.head[2], rx: 1.35, rz: 1.1 },
  { x: AT.up[0], z: AT.up[2], rx: 0.9, rz: 0.7 }, { x: AT.down[0], z: AT.down[2], rx: 0.9, rz: 0.7 }, { x: STONES.kawa.stone[0], z: STONES.kawa.stone[2], rx: 0.95, rz: 0.75 },
  { x: AT.stall[0], z: AT.stall[2], rx: 1.9, rz: 1.1 }, { x: -17.4, z: 6.2, rx: 5.4, rz: 3.7 },
];

/** A notice board on two legs, with a little roof, as they stood at every crossing in old Japan. Two hooks under it for every sound. */
export function board(g: Geo, at: V3, signs: number, size: number, o: { word?: number; yaw?: number; foot?: number; roof?: boolean; blue?: boolean } = {}): void {
  const w = signs * size * 1.02 + size * 0.42, h = size * 1.24, x = w / 2, foot = o.foot ?? -0.8, y = -h / 2;
  g.group(() => {
    for (const s of [-1, 1]) g.beam([s * (x + size * 0.03), foot - at[1], -size * 0.05], [s * (x + size * 0.03), h * 0.62, -size * 0.05], size * 0.10, size * 0.10, { color: WOOD_D, kind: 'wood', bevel: 0.01 });
    g.box(w, h, size * 0.07, { color: PALE, kind: 'paper', bevel: size * 0.02, line: 'use' }).move(0, y, 0);
    for (const [yy, t] of [[y + size * 0.03, 0.055], [h / 2 - size * 0.03, 0.055]] as const) g.box(w * 1.005, size * t, size * 0.10, { color: o.blue === false ? WOOD_D : BLUE, kind: 'wood', line: 'thin' }).move(0, yy - (size * t) / 2, 0);
    if (o.roof !== false) { // two sloping boards and a ridge
      const e = size * 0.30, L = w + size * 0.52, r0 = h * 0.60;
      for (const s of [-1, 1]) g.quad([-L / 2, r0, s * e], [L / 2, r0, s * e], [L / 2, r0 + e * 0.62, 0], [-L / 2, r0 + e * 0.62, 0], { color: WOOD_D, kind: 'roof', double: true });
      g.box(L * 1.01, size * 0.06, size * 0.09, { color: WOOD_D, kind: 'wood' }).move(0, r0 + e * 0.56, 0);
    }
    for (let i = 0; i < signs; i++) { const hx = (i - (signs - 1) / 2) * size * 1.02; g.tube(curve([[hx, y + 0.01, 0.02], [hx, y - size * 0.10, 0.03], [hx + size * 0.06, y - size * 0.13, 0.03], [hx + size * 0.08, y - size * 0.07, 0.03]], 6), size * 0.017, { sides: 4, color: INK.slate, kind: 'metal', line: 'thin' }); }
  }, { ...(o.word !== undefined ? { word: o.word } : {}) }).rotY(o.yaw ?? 0).at(at);
}
/** Where hook i of a board is. */
export const hook = (at: V3, signs: number, size: number, i: number, yaw = 0): V3 => { const hx = (i - (signs - 1) / 2) * size * 1.02 + size * 0.06, c = Math.cos(yaw), s = Math.sin(yaw), z = size * 0.03; return [at[0] + hx * c + z * s, at[1] - size * 0.62 - size * 0.13, at[2] + z * c - hx * s]; };

/** An old mooring stone: upright, leaning a little, moss on the weather side. The face for the sign looks at the viewer. */
export function oldStone(n: Nature, at: V3, h: number, seed: number, word: number, lean = 0.05): void {
  const g = n.g, w = h * 0.62, d = h * 0.30;
  g.group(() => {
    g.plate([[-w * 0.46, -0.5], [w * 0.48, -0.5], [w * 0.50, h * 0.55], [w * 0.38, h * 0.90], [w * 0.05, h * 1.02], [-w * 0.32, h * 0.93], [-w * 0.49, h * 0.60]], d, { color: P.stoneDeep, kind: 'stone', bevel: h * 0.05, line: 'normal' }).cuts(5).noise(h * 0.035, 1.6 / h, seed).tint((_x, y, z) => (y > h * 0.80 + 0.12 * h * noise2(_x * 3 / h + seed, z * 4) ? P.moss : undefined)).shade(0.45, 1);
  }, { word }).rotZ(lean).at(at);
}

/** One islet: a ring of rocks half under water, moss or sand on top. */
function islet(n: Nature, L: Landing, word: number, o: { top: string; top2: string; rocks: number; seed: number; r?: number; color?: string }): (x: number, z: number) => number {
  const r = rng(o.seed), [cx, cz] = L.at, edge = (a: number) => 1 + 0.10 * fbm2(Math.cos(a) * 1.7 + o.seed, Math.sin(a) * 1.7, 3);
  const land = (x: number, z: number) => { const a = Math.atan2((z - cz) / L.rz, (x - cx) / L.rx), e = Math.hypot((x - cx) / L.rx, (z - cz) / L.rz) / edge(a); return L.h * (1 - smoothstep(0.35, 1.04, e) * 0.92) + 0.07 * fbm2(x * 0.9 + o.seed, z * 0.9, 3) - Math.max(0, e - 1) * 3; };
  n.g.sheet(26, 7, (u, v) => { const a = u * TAU, e = (1 - v) * 1.05, x = cx + Math.cos(a) * L.rx * e * edge(a), z = cz - Math.sin(a) * L.rz * e * edge(a); return [x, Math.max(-0.5, land(x, z)), z]; }, { closedU: true, kind: 'ground', color: o.top, word, line: 'thin' }).tint((x, y, z) => (y > L.h * 0.55 + 0.25 * noise2(x * 1.1, z * 1.3 + o.seed) ? o.top2 : undefined)).shade(0.45, 1);
  for (let i = 0; i < o.rocks; i++) {
    const a = (i / o.rocks) * TAU + r.range(-0.2, 0.2), k = edge(a) * r.range(0.93, 1.05), q = (o.r ?? 0.75) * r.range(0.6, 1.25) * (Math.sin(a) < -0.2 ? 0.8 : 1);
    n.rock([cx + Math.cos(a) * L.rx * k, -0.30 * q, cz + Math.sin(a) * L.rz * k], { r: q, seed: o.seed * 10 + i, yaw: r() * 6, moss: 0.35, word, ...(o.color ? { color: o.color } : {}) });
  }
  return land;
}

export interface Land { solids: Mesh[]; umbrellas: InstancedMesh; umbrellaAt: { at: V3; yaw: number; s: number; tilt: V2 }[] }

export async function buildLand(ctx: SceneCtx): Promise<Land> {
  const W = { ki: ctx.ch('き'), kawa: ctx.ch('かわ'), tsuki: ctx.ch('つき'), niwa: ctx.ch('にわ'), kani: ctx.ch('かに'), kasa: ctx.ch('かさ'), wani: ctx.ch('わに') };
  const solids: Mesh[] = [];
  const near = new Nature(ctx, { seed: 11, word: W.kawa, season: 'summer' }), g = near.g;

  // ---- the bank under the willow
  const bank: Landing = { word: 'き', at: [-17.4, 6.2], rx: 5.3, rz: 3.5, h: DECK, board: [0, 0, 0], sign: 1, stop: [0, 0, 0] };
  islet(near, bank, W.ki, { top: P.malachitePale, top2: P.moss, rocks: 15, seed: 3, r: 0.62 });
  await ctx.breathe();

  // ---- the pier: old planks, some a little higher than their neighbours, on pairs of posts
  const r = rng(5), x0 = -15.4, x1 = -5.3, zM = 8.75, half = 1.12;
  g.group(() => {
    const m = 27; for (let i = 0; i < m; i++) { const x = x0 + ((i + 0.5) / m) * (x1 - x0), w = ((x1 - x0) / m) * 0.90; g.box(w, 0.085, half * 2 + r.range(-0.10, 0.12), { color: mix(WOOD, '#c9a987', r() * 0.6), kind: 'wood', bevel: 0.014, line: 'thin' }).rotY(r.range(-0.02, 0.02)).rotZ(r.range(-0.012, 0.012)).move(x, DECK - 0.085 + r.range(-0.012, 0.014), zM + r.range(-0.04, 0.04)); }
    for (const z of [zM - half * 0.78, zM + half * 0.78]) g.beam([x0, DECK - 0.17, z], [x1, DECK - 0.17, z], 0.16, 0.15, { color: WOOD_D, kind: 'wood', line: 'thin' });
    for (const x of [-13.6, -10.9, -8.2, -5.65]) for (const z of [zM - half * 0.98, zM + half * 0.98]) g.cyl(0.115, 0.10, DECK + (x > -6 ? 1.35 : 0.95), { sides: 7, color: WOOD_D, kind: 'wood', rings: 3 }).jitter(0.012).rotZ(r.range(-0.03, 0.03)).move(x, -0.65, z);
  }, { word: W.kawa });
  await ctx.breathe();

  // ---- old stones with their boards
  oldStone(near, [STONES.ki.stone[0], STONES.ki.stone[1] - 0.05, STONES.ki.stone[2]], 1.9, 4, W.ki, 0.04);
  board(g, STONES.ki.board, 1, STONES.ki.size, { word: W.ki, foot: 0.2 });
  oldStone(near, STONES.kawa.stone, 1.75, 7, W.kawa, -0.05); near.rock([STONES.kawa.stone[0] - 0.7, -0.25, 4.3], { r: 0.55, seed: 41, word: W.kawa }); near.rock([STONES.kawa.stone[0] + 0.65, -0.3, 4.9], { r: 0.42, seed: 42, word: W.kawa });
  board(g, STONES.kawa.board, 2, STONES.kawa.size, { word: W.kawa });

  // ---- landings
  islet(near, LAND.crab, W.kani, { top: P.slate, top2: '#8a9299', rocks: 11, seed: 21, r: 0.85, color: '#7d868d' });
  board(g, LAND.crab.board, 2, LAND.crab.sign, { word: W.kani });
  islet(near, LAND.wani, W.wani, { top: P.sand, top2: P.malachite, rocks: 8, seed: 31, r: 0.6 });
  board(g, LAND.wani.board, 2, LAND.wani.sign, { word: W.wani });
  await ctx.breathe();
  const back = new Nature(ctx, { seed: 12, word: W.tsuki, season: 'summer' });
  const moon = islet(back, LAND.moon, W.tsuki, { top: P.moss, top2: '#9fb7a4', rocks: 12, seed: 41, r: 0.95 });
  board(back.g, LAND.moon.board, 2, LAND.moon.sign, { word: W.tsuki });
  oldStone(back, [-10.3, moon(-10.3, -12.3) - 0.1, -12.3], 2.3, 9, W.tsuki, 0.07);
  for (const [x, z, h] of [[-8.0, -13.4, 2.1], [-7.2, -12.7, 1.7], [-6.6, -13.6, 1.9], [-9.3, -14.0, 1.8], [-11.3, -13.3, 1.6]] as const) back.pampas([x, moon(x, z) - 0.05, z], { h, stems: 7, seed: Math.round(x * -7) });
  const garden = islet(back, LAND.garden, W.niwa, { top: P.gofun, top2: P.moss, rocks: 13, seed: 51, r: 0.8 });
  board(back.g, LAND.garden.board, 2, LAND.garden.sign, { word: W.niwa });
  back.pine([12.2, garden(12.2, -13.4) - 0.05, -13.4], { h: 3.6, seed: 3, word: W.niwa, lean: 0.2, boughs: 5 });
  await ctx.breathe();
  // a small red gate, and nothing behind it but a garden
  back.g.group(() => { for (const s of [-1, 1]) back.g.beam([s * 0.85, -0.2, 0], [s * 0.80, 2.1, 0], 0.17, 0.17, { kind: 'wood', color: P.vermilionDeep }); back.g.beam([-1.15, 1.72, 0], [1.15, 1.72, 0], 0.13, 0.15, { kind: 'wood', color: P.vermilionDeep }); for (const s of [-1, 1]) back.g.quad([-1.45, 2.05, s * 0.55], [1.45, 2.05, s * 0.55], [1.30, 2.50, 0], [-1.30, 2.50, 0], { kind: 'roof', color: P.roof, double: true }); }, { word: W.niwa }).rotY(-0.12).move(14.7, garden(14.7, -12.6), -12.6);

  // ---- far upstream: two red posts, and between them nothing at all
  for (const p of AT.posts) back.g.group(() => { back.g.cyl(0.30, 0.26, 5.0, { sides: 9, color: P.vermilion, kind: 'wood', line: 'thin' }); back.g.cyl(0.34, 0.32, 0.9, { sides: 9, color: INK.sumi, kind: 'wood' }).move(0, -0.4, 0); back.g.cyl(0.36, 0.30, 0.22, { sides: 9, color: INK.sumi, kind: 'wood' }).move(0, 5.0, 0); back.g.lathe([[0, 0], [0.16, 0.05], [0.20, 0.2], [0.05, 0.42], [0, 0.44]], { sides: 8, color: P.goldLeaf, kind: 'gold' }).move(0, 5.2, 0); }, { word: W.kawa }).at([p[0], -0.4, p[2]]);
  oldStone(back, AT.up, 2.3, 12, W.kawa, 0.08); back.rock([AT.up[0] + 0.9, -0.3, AT.up[2] + 0.2], { r: 0.6, seed: 44, word: W.kawa });
  oldStone(near, AT.down, 2.0, 14, W.kawa, -0.07); near.rock([AT.down[0] - 0.8, -0.3, AT.down[2] + 0.3], { r: 0.55, seed: 45, word: W.kawa });
  await ctx.breathe();

  // ---- the raft of the umbrella maker: six logs tied together, a rack, a tall lantern pole
  const [rx, rz] = LAND.raft.at;
  g.group(() => {
    for (let i = 0; i < 6; i++) g.cyl(0.21, 0.19, 4.9 + r.range(-0.4, 0.4), { sides: 8, color: mix(WOOD, WOOD_D, r()), kind: 'wood', rings: 2 }).jitter(0.02).rotZ(Math.PI / 2).move(2.45, 0.06, -1.05 + i * 0.42);
    for (const x of [-1.7, 0, 1.7]) g.beam([x, 0.27, -1.3], [x, 0.27, 1.3], 0.12, 0.07, { color: WOOD_D, kind: 'wood', line: 'thin' });
    for (const x of [-1.9, 1.9]) g.beam([x, 0.1, -0.95], [x, 1.9, -0.95], 0.09, 0.09, { color: WOOD_D, kind: 'wood', line: 'thin' });
    g.beam([-2.1, 1.75, -0.95], [2.1, 1.75, -0.95], 0.08, 0.08, { color: WOOD_D, kind: 'wood', line: 'thin' });
  }, { word: W.kasa }).move(rx, 0, rz);
  board(g, LAND.raft.board, 2, LAND.raft.sign, { word: W.kasa });
  const ug = new Geo(60); // an umbrella, open: paper on ribs. Closed = the same cone, squeezed
  ug.group(() => { ug.cone(1, 0.42, { sides: 14, color: '#ffffff', kind: 'pattern', caps: false }).flat(); ug.cyl(0.035, 0.03, 0.10, { sides: 6, color: INK.sumi, kind: 'wood' }).move(0, 0.40, 0); }, { word: W.kasa });
  ug.cyl(0.02, 0.02, 0.95, { sides: 5, color: WOOD_D, kind: 'wood', word: W.kasa, line: 'thin' }).move(0, -0.60, 0);
  const cols = [P.vermilion, P.ochre, '#3f8f8a', '#8b5a86', P.azurite, P.persimmon, '#c05a4a', P.goldLeaf, '#4f7fa0', P.plum, P.malachite, P.vermilionDeep];
  const umbrellaAt = Array.from({ length: 12 }, (_, i) => { const row = i % 3, u = Math.floor(i / 3); return { at: [rx - 1.75 + u * 1.12 + row * 0.18 + r.range(-0.1, 0.1), 0.95 + row * 0.42 + r.range(-0.06, 0.06), rz + 0.95 - row * 0.80] as V3, yaw: r() * 6, s: r.range(0.60, 0.78), tilt: [r.range(-0.25, 0.35), r.range(-0.3, 0.3)] as V2 }; });
  const umbrellas = ctx.instances(ug, umbrellaAt.map((q): Placement => ({ at: q.at, yaw: q.yaw, scale: [q.s * 0.15, q.s * 2.6, q.s * 0.15], tilt: q.tilt })), { shadow: false });
  void cols;

  const a = near.done(); if (a.solid) solids.push(a.solid);
  const b = back.done(); if (b.solid) solids.push(b.solid);
  await ctx.breathe();

  // ---- the mountain she is going to, between the two posts, and low hills around the water
  const far = new Nature(ctx, { seed: 13, word: W.kawa, season: 'summer' });
  far.yama([4.6, -19, -118], { w: 46, h: 36, seed: 4, snow: 0.55 });
  far.done({ shadow: false });
  return { solids, umbrellas, umbrellaAt };
}
void circle; void smoothstep;
