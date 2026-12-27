/** II-1: everything that stands still: banks, islets, pier, boards, old stones, the far shore. Positions: a2s1.plan.ts. */
import type { Mesh } from 'three';
import { PIGMENT, INK } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { curve, fbm2, mix, noise2, rng, smoothstep, TAU, type Geo, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import { place, stoneLantern, umbrellaStand } from '../kit/arch';
import { AT, DECK, ISLE, LAND, STONES, type Landing } from './a2s1.plan';
import type { Islet } from './a2s1.water';

const P = PIGMENT;
/** Old planks, silver from the weather: the only red here is her scarf and the two posts nobody talks about. */
const WOOD = '#8b8278', WOOD_D = '#655b52', PALE = '#f2ead6', BLUE = '#3f6a9a';

/** Ellipses the ripples lie around. */
export const ISLETS: readonly Islet[] = [
  { x: ISLE.at[0], z: ISLE.at[2], rx: 5.3, rz: 4.5 }, { x: AT.head[0], z: AT.head[2], rx: 1.35, rz: 1.1 },
  ...Object.values(LAND).filter((l) => l.word !== 'かさ').map((l) => ({ x: l.at[0], z: l.at[1], rx: l.rx, rz: l.rz })),
  { x: LAND.raft.at[0], z: LAND.raft.at[1], rx: 2.5, rz: 1.35 },
  { x: AT.up[0], z: AT.up[2], rx: 0.9, rz: 0.7 }, { x: AT.down[0], z: AT.down[2], rx: 0.9, rz: 0.7 }, { x: STONES.kawa.stone[0], z: STONES.kawa.stone[2], rx: 0.95, rz: 0.75 },
  { x: -17.0, z: 5.6, rx: 5.2, rz: 4.3 },
];

/** A notice board on two legs, with a little roof, as they stood at every crossing in old Japan. Two hooks under it for every sound. */
export function board(g: Geo, at: V3, signs: number, size: number, o: { word?: number; yaw?: number; foot?: number; roof?: boolean; blue?: boolean; /** Far away: the paper takes the colour of the night, so that the near boards count. */ far?: boolean } = {}): void {
  const w = signs * size * 1.02 + size * 0.30, h = size * 1.16, x = w / 2, foot = o.foot ?? -0.8, y = -h / 2;
  g.group(() => {
    for (const s of [-1, 1]) g.beam([s * (x + size * 0.03), foot - at[1], -size * 0.05], [s * (x + size * 0.03), h * 0.62, -size * 0.05], size * 0.10, size * 0.10, { color: WOOD_D, kind: 'wood', bevel: 0.01 });
    g.box(w, h, size * 0.07, { color: o.far ? '#aab4c8' : PALE, kind: 'skin', bevel: size * 0.02, line: o.far ? 'thin' : 'normal' }).move(0, y, 0);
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
    g.plate([[-w * 0.46, -0.5], [w * 0.48, -0.5], [w * 0.50, h * 0.55], [w * 0.38, h * 0.90], [w * 0.05, h * 1.02], [-w * 0.32, h * 0.93], [-w * 0.49, h * 0.60]], d, { color: '#363b43', kind: 'stone', bevel: h * 0.05, line: 'normal' }).cuts(5).noise(h * 0.035, 1.6 / h, seed).tint((_x, y, z) => (y > h * 0.86 + 0.10 * h * noise2(_x * 3 / h + seed, z * 4) ? P.moss : undefined)).shade(0.6, 1);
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

export interface Land { solids: Mesh[]; /** The far shore and the mountain: not there while the mist is shut (it would be cut out of it in white). */ beyond: { visible: boolean }[]; /** Height of the ground on three islets, for whoever stands there. */ moon: (x: number, z: number) => number; garden: (x: number, z: number) => number; crab: (x: number, z: number) => number }

export async function buildLand(ctx: SceneCtx): Promise<Land> {
  const W = { ki: ctx.ch('き'), kawa: ctx.ch('かわ'), tsuki: ctx.ch('つき'), niwa: ctx.ch('にわ'), kani: ctx.ch('かに'), kasa: ctx.ch('かさ'), wani: ctx.ch('わに') };
  const solids: Mesh[] = [];
  const near = new Nature(ctx, { seed: 11, word: W.kawa, season: 'summer' }), g = near.g;

  // ---- the bank under the willow
  const bank: Landing = { word: 'き', at: [-17.0, 5.6], rx: 5.2, rz: 4.3, h: DECK, board: [0, 0, 0], sign: 1 };
  islet(near, bank, W.ki, { top: P.malachitePale, top2: P.moss, rocks: 16, seed: 3, r: 0.62 });
  near.willow(AT.willow, { h: 7.6, lean: 0.30, seed: 5, word: W.ki, strands: 130 });
  await ctx.breathe();
  // somebody lives in the willow: a box with a door, a little roof, and the name on a plank underneath
  g.group(() => {
    const [x, y, z] = AT.nest; g.box(0.66, 0.72, 0.40, { color: '#8a6a4c', kind: 'wood', bevel: 0.02 }).move(x, y - 0.10, z - 0.22); g.box(0.36, 0.50, 0.02, { color: '#2b2522', kind: 'wood', line: 'thin' }).move(x, y - 0.02, z - 0.015);
    for (const s of [-1, 1]) { g.box(0.52, 0.045, 0.60, { color: P.vermilionDeep, kind: 'roof', bevel: 0.01 }).move(s * 0.21, 0, 0).rotZ(-s * 0.42).move(x, y + 0.76, z - 0.18); g.rod([x + s * 0.27, y + 0.66, z - 0.22], [x + s * 0.10, y + 3.2, z - 0.7], 0.012, { sides: 4, color: '#c9a25c', kind: 'straw', line: 'thin' }); g.rod([x + s * 0.24, y - 0.08, z - 0.05], [x + s * 0.34, y - 0.28, z + 0.02], 0.010, { sides: 4, color: '#c9a25c', kind: 'straw', line: 'thin' }); }
    g.box(1.78, 0.50, 0.045, { color: INK.slate, kind: 'matte', bevel: 0.012 }).move(x, y - 0.75, z + 0.01); g.box(1.82, 0.035, 0.07, { color: BLUE, kind: 'wood', line: 'thin' }).move(x, y - 0.29, z + 0.01);
  }, { word: W.ki });

  // ---- the pier: old planks, some a little higher than their neighbours, on pairs of posts
  const r = rng(5), x0 = -15.4, x1 = -2.95, zM = 8.85, half = 1.12;
  g.group(() => {
    const m = 33; for (let i = 0; i < m; i++) { const x = x0 + ((i + 0.5) / m) * (x1 - x0), w = ((x1 - x0) / m) * 0.90; g.box(w, 0.085, half * 2 + r.range(-0.10, 0.12), { color: mix(WOOD, '#b0a89b', r() * 0.6), kind: 'wood', bevel: 0.014, line: 'thin' }).rotY(r.range(-0.02, 0.02)).rotZ(r.range(-0.012, 0.012)).move(x, DECK - 0.085 + r.range(-0.012, 0.014), zM + r.range(-0.04, 0.04)); }
    for (const z of [zM - half * 0.78, zM + half * 0.78]) g.beam([x0, DECK - 0.17, z], [x1, DECK - 0.17, z], 0.16, 0.15, { color: WOOD_D, kind: 'wood', line: 'thin' });
    for (const x of [-13.6, -11.2, -8.6, -5.9, -3.2]) for (const z of [zM - half * 0.98, zM + half * 0.98]) g.cyl(0.115, 0.10, DECK + (x > -4 ? 1.25 : 0.90), { sides: 7, color: WOOD_D, kind: 'wood', rings: 3 }).jitter(0.012).rotZ(r.range(-0.03, 0.03)).move(x, -0.65, z);
  }, { word: W.kawa });
  place(umbrellaStand(g, { n: 0, word: W.kasa }), AT.stand, 0, 1.15); board(g, AT.standBoard, 2, 0.62, { word: W.kasa, foot: DECK });
  await ctx.breathe();

  // ---- old stones with their boards
  oldStone(near, STONES.ki.stone, 2.0, 4, W.ki, 0.04); board(g, STONES.ki.board, 1, STONES.ki.size, { word: W.ki, foot: 0.4 });
  oldStone(near, STONES.kawa.stone, 1.9, 7, W.kawa, -0.05); near.rock([STONES.kawa.stone[0] - 0.7, -0.25, 4.3], { r: 0.55, seed: 41, word: W.kawa }); near.rock([STONES.kawa.stone[0] + 0.65, -0.3, 4.9], { r: 0.42, seed: 42, word: W.kawa });
  board(g, STONES.kawa.board, 2, STONES.kawa.size, { word: W.kawa });

  // ---- landings
  const crab = islet(near, LAND.crab, W.kani, { top: P.slate, top2: '#8a9299', rocks: 11, seed: 21, r: 0.85, color: '#7d868d' });
  board(g, LAND.crab.board, 2, LAND.crab.sign, { word: W.kani });
  islet(near, LAND.wani, W.wani, { top: P.sand, top2: P.malachite, rocks: 8, seed: 31, r: 0.6 });
  board(g, LAND.wani.board, 2, LAND.wani.sign, { word: W.wani });
  for (const [x, z, h] of [[-15.2, -4.9, 1.5], [-13.0, -5.2, 1.7], [-14.0, -3.4, 1.2]] as const) near.reeds([x, 0.3, z], { h, count: 14, w: 1.2, word: W.wani });
  await ctx.breathe();
  const back = new Nature(ctx, { seed: 12, word: W.tsuki, season: 'summer' });
  const moon = islet(back, LAND.moon, W.tsuki, { top: P.moss, top2: '#9fb7a4', rocks: 12, seed: 41, r: 0.95 });
  board(back.g, LAND.moon.board, 2, LAND.moon.sign, { word: W.tsuki, far: true });
  oldStone(back, [AT.tsuki[0], moon(AT.tsuki[0], AT.tsuki[2]) - 0.1, AT.tsuki[2]], 2.5, 9, W.tsuki, 0.05);
  for (const [x, z, h] of [[-8.6, -13.7, 2.1], [-9.6, -13.2, 1.8], [-10.8, -13.6, 2.0], [-11.6, -12.9, 1.6], [-5.6, -13.7, 1.9], [-4.9, -13.2, 1.5]] as const) back.pampas([x, moon(x, z) - 0.05, z], { h, stems: 7, seed: Math.round(x * -7) });
  const garden = islet(back, LAND.garden, W.niwa, { top: P.gofun, top2: P.moss, rocks: 13, seed: 51, r: 0.8 });
  board(back.g, LAND.garden.board, 2, LAND.garden.sign, { word: W.niwa, far: true });
  back.pine([12.2, garden(12.2, -13.4) - 0.05, -13.4], { h: 3.6, seed: 3, word: W.niwa, lean: 0.2, boughs: 5 });
  { const l = place(stoneLantern(back.g, { word: W.niwa, style: 'yukimi', height: 1.05 } as Parameters<typeof stoneLantern>[1]), [11.1, garden(11.1, -11.9) - 0.05, -11.9], 0.2); for (const q of l.lights) ctx.light(q.at, { r: 1.5, word: W.niwa }); }
  await ctx.breathe();
  // a small red gate, and nothing behind it but a garden
  back.g.group(() => { for (const s of [-1, 1]) back.g.beam([s * 0.85, -0.2, 0], [s * 0.80, 2.1, 0], 0.17, 0.17, { kind: 'wood', color: P.vermilionDeep }); back.g.beam([-1.15, 1.72, 0], [1.15, 1.72, 0], 0.13, 0.15, { kind: 'wood', color: P.vermilionDeep }); for (const s of [-1, 1]) back.g.quad([-1.45, 2.05, s * 0.55], [1.45, 2.05, s * 0.55], [1.30, 2.50, 0], [-1.30, 2.50, 0], { kind: 'roof', color: P.roof, double: true }); }, { word: W.niwa }).rotY(-0.12).move(14.7, garden(14.7, -12.6), -12.6);

  // ---- far upstream: two red posts, and between them nothing at all
  for (const p of AT.posts) back.g.group(() => { back.g.cyl(0.30, 0.26, 5.0, { sides: 9, color: P.vermilion, kind: 'wood', line: 'thin' }); back.g.cyl(0.34, 0.32, 0.9, { sides: 9, color: INK.sumi, kind: 'wood' }).move(0, -0.4, 0); back.g.cyl(0.36, 0.30, 0.22, { sides: 9, color: INK.sumi, kind: 'wood' }).move(0, 5.0, 0); back.g.lathe([[0, 0], [0.16, 0.05], [0.20, 0.2], [0.05, 0.42], [0, 0.44]], { sides: 8, color: P.goldLeaf, kind: 'gold' }).move(0, 5.2, 0); }, { word: W.kawa }).at([p[0], -0.4, p[2]]);
  oldStone(back, AT.up, 3.6, 12, W.kawa, 0.04); back.rock([AT.up[0] + 1.1, -0.3, AT.up[2] + 0.2], { r: 0.6, seed: 44, word: W.kawa });
  oldStone(near, AT.down, 1.62, 14, W.kawa, -0.04); near.rock([AT.down[0] - 0.95, -0.3, AT.down[2] + 0.1], { r: 0.5, seed: 45, word: W.kawa }); near.rock([AT.down[0] + 0.85, -0.32, AT.down[2] + 0.25], { r: 0.4, seed: 46, word: W.kawa });
  await ctx.breathe();

  // ---- the raft of the umbrella maker: logs tied together, a rack, a pole with a lamp
  const [rx, rz] = LAND.raft.at;
  g.group(() => {
    for (let i = 0; i < 7; i++) g.cyl(0.21, 0.19, 5.0 + r.range(-0.4, 0.4), { sides: 8, color: mix(WOOD, WOOD_D, r()), kind: 'wood', rings: 2 }).jitter(0.02).rotZ(Math.PI / 2).move(2.5, 0.06, -1.25 + i * 0.42);
    for (const x of [-1.7, 0, 1.7]) g.beam([x, 0.27, -1.5], [x, 0.27, 1.5], 0.12, 0.07, { color: WOOD_D, kind: 'wood', line: 'thin' });
    for (const x of [-2.2, 2.2]) g.beam([x, 0.1, -1.15], [x, 2.5, -1.15], 0.09, 0.09, { color: WOOD_D, kind: 'wood', line: 'thin' });
    for (const y of [1.25, 2.38]) g.beam([-2.4, y, -1.15], [2.4, y, -1.15], 0.075, 0.075, { color: WOOD_D, kind: 'wood', line: 'thin' });
    g.lathe([[0, 0], [0.20, 0], [0.23, 0.32], [0.20, 0.32], [0.18, 0.05]], { sides: 10, color: '#8a6a4c', kind: 'wood' }).move(1.75, 0.30, 0.35); // paint pots, for the rings
    for (const [x, z, c] of [[1.35, 0.75, P.vermilion], [1.62, 0.95, P.azurite]] as const) g.lathe([[0, 0], [0.09, 0], [0.12, 0.10], [0.10, 0.11], [0, 0.08]], { sides: 9, color: c, kind: 'stone' }).move(x, 0.30, z);
  }, { word: W.kasa }).move(rx, 0, rz);
  board(g, LAND.raft.board, 2, LAND.raft.sign, { word: W.kasa });

  // ---- in front: lily pads and reeds, half out of the picture
  g.group(() => { for (const [x, z, q] of [[8.2, 11.9, 0.55], [7.2, 11.3, 0.40], [6.4, 12.3, 0.46], [5.1, 12.7, 0.36], [8.6, 12.9, 0.5], [3.4, 13.0, 0.34]] as const) g.poly(Array.from({ length: 13 }, (_, i): V3 => { const a = 0.25 + (i / 12) * (TAU - 0.5) + x, k = q * (1 + 0.05 * Math.sin(i * 2.7 + x)); return i === 12 ? [x, 0.045, z] : [x + Math.cos(a) * k, 0.055 + 0.02 * Math.sin(i * 1.9), z + Math.sin(a) * k * 0.92]; }), { double: true, color: x > 9 ? '#6f9a62' : '#7fae6a', kind: 'foliage', line: 'thin', id: 0 }); }, { word: W.kawa });
  for (const [x, z] of [[7.75, 11.55], [5.9, 12.0]] as const) g.group(() => { for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + k * 0.39, L = 0.26 - k * 0.07, u = 0.35 + k * 0.45, c = Math.cos(a), q = Math.sin(a); g.quad([c * 0.03, 0.03, q * 0.03], [c * L * 0.62 - q * 0.07, 0.03 + L * u * 0.55, q * L * 0.62 + c * 0.07], [c * L, 0.03 + L * u, q * L], [c * L * 0.62 + q * 0.07, 0.03 + L * u * 0.55, q * L * 0.62 - c * 0.07], { double: true, color: k ? '#f6d9e0' : '#e9b3c2', kind: 'skin' }); } g.sphere(0.05, { seg: 8, color: P.goldLeaf, kind: 'gold' }).move(0, 0.08, 0); }, { word: W.kawa, line: 'thin', oneId: true }).move(x, 0.05, z);
  near.reeds([12.3, 0, 11.4], { h: 2.2, count: 20, w: 2.0, word: W.kawa, seed: 4 }); near.reeds([-11.6, 0, 11.9], { h: 1.5, count: 12, w: 1.6, word: W.kawa, seed: 9 });

  const a = near.done(); if (a.solid) solids.push(a.solid);
  const b = back.done(); if (b.solid) solids.push(b.solid);
  await ctx.breathe();

  // ---- the mountain she is going to, between the two posts
  const far = new Nature(ctx, { seed: 13, word: W.kawa, season: 'summer' });
  far.yama([5.4, -13, -118], { w: 42, h: 18.2, seed: 4, snow: 0.55 });
  const c = far.done({ shadow: false }), beyond = [b, c].flatMap((q) => Object.values(q).filter((m): m is Mesh => (m as Mesh | null)?.isMesh === true));
  return { solids, beyond, moon, garden, crab };
}
void smoothstep;
