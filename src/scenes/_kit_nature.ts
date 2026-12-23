/**
 * NATURE GALLERY — every plant, rock and water alone on a page. Not part of the game.
 *   #scene=kit_nature&item=pine&seed=3&season=winter      pictures: node src/kit/nature/demo/sheet.mjs
 */
import { circle } from '../kit/geo';
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { params } from '../core/params';
import { afloat, birds, fireflies, Nature, Water, type Season } from '../kit/nature';
import type { SceneCtx } from '../core/scene';

/** What to show; the sheet tool changes window.NATURE_ITEM and reopens the scene, so one browser does a whole sheet. */
const want = () => (window as unknown as { NATURE_ITEM?: { item: string; seed: number; season: Season } }).NATURE_ITEM ?? { item: params.get('item') ?? 'pine', seed: Number(params.get('seed') ?? 1), season: (params.get('season') ?? 'autumn') as Season };
let seed = 1;
type Item = { frame: [number, number]; look: number; pitch?: number; build: (n: Nature, ctx: SceneCtx, w: Water) => void; bare?: boolean };
const ITEMS: Record<string, Item> = {
  pine: { frame: [8, 7], look: 2.9, build: (n) => { n.pine([0, 0], { h: 5.4, seed }); } },
  pineArm: { frame: [9, 7], look: 2.8, build: (n) => { n.pine([-0.8, 0], { h: 5.0, seed, arm: 0.62, age: 1 }); } },
  ki: { frame: [8, 7], look: 3.0, build: (n) => { n.ki([0, 0], { h: 5.6, seed }); } },
  hayashi: { frame: [9.5, 7], look: 3.0, build: (n) => { n.kiGroup([0, 0], 2, { h: 5.4, seed }); } },
  mori: { frame: [9.5, 8.4], look: 3.8, build: (n) => { n.kiGroup([0, 0], 3, { h: 4.9, seed }); } },
  maple: { frame: [8, 7], look: 2.4, build: (n) => { n.maple([0, 0], { h: 4.6, seed }); } },
  mapleGold: { frame: [8, 7], look: 2.4, build: (n) => { n.maple([0, 0], { h: 4.6, seed, tint: 'gold' }); } },
  cedar: { frame: [9, 11], look: 4.8, build: (n) => { n.cedar([-1.2, 0], { h: 9.5, seed }); n.cedar([1.6, -1.2], { h: 8.2, seed: seed + 1 }); n.cedar([3.4, -3], { h: 7.4, seed: seed + 2, far: true }); } },
  yama: { frame: [44, 27], look: 11, pitch: 5, bare: true, build: (n) => { n.yama([0, 0], { seed }); n.ridge([-10, -1.5, 15], { w: 60, h: 6, seed: 2, trees: 40 }); n.ridge([14, -2.5, 19], { w: 50, h: 5, seed: 5, trees: 30, color: '#5f9a90' }); n.cloud([9, 13.5, 14], { w: 15, seed: 3 }); n.cloud([-13, 7.5, 15], { w: 13, seed: 4 }); n.geese([-9, 17, 6], { seed: 2 }); } },
  river: { frame: [14, 9], look: 0.2, pitch: 24, build: (n, _c, w) => { w.river([[-7.5, 0.03, -3.5], [-3, 0.03, -1.2], [0.5, 0.03, -1.8], [3.5, 0.03, 0.8], [2.2, 0.03, 3.6], [5.5, 0.03, 6.5]], (t) => 1.5 + t * 1.6); for (const [x, z, q, s] of [[-2.6, -0.1, 0.5, 1], [2.2, -1.2, 0.7, 2], [4.9, 1.2, 0.45, 3], [0.4, 2.6, 0.6, 4]] as const) n.rock([x, z], { r: q, seed: s }); n.meadow([[-7, -6], [7, -6], [7, 5], [-7, 5]], 60, { seed, h: 0.4 }); } },
  falls: { frame: [16, 11], look: 4.4, pitch: 8, build: (n, _c, w) => { n.kawa([0, -1.5], w, { seed }); w.pool([0, 0.05, 2.0], 5.6, { rz: 2.2 }); n.rock([-4.4, 2.4], { r: 0.9, seed: 3 }); n.rock([4.6, 2.2], { r: 1.0, seed: 5 }); n.pine([5.6, -0.6], { h: 4.2, seed: 6 }); } },
  pool: { frame: [8, 5.4], look: 0, pitch: 34, build: (n, ctx, w) => { const p = w.pool([-1.7, 0.05, 0], 1.7); w.pool([2.1, 0.05, 0.2], 1.5, { ice: true }); p.drop(-1.9, 0.2); (window as unknown as { DROP: unknown }).DROP = p; void ctx; for (let i = 0; i < 9; i++) { const a = i * 0.72; n.rock([-1.7 + Math.cos(a) * 1.95, Math.sin(a) * 1.95], { r: 0.28 + (i % 3) * 0.09, seed: i + 2 }); } } },
  bamboo: { frame: [8, 7.4], look: 3.2, build: (n) => { n.bamboo([0, 0], { h: 6, seed }); } },
  willow: { frame: [9, 7], look: 2.6, build: (n) => { n.willow([0, 0], { h: 5.4, seed }); } },
  cherry: { frame: [8.4, 7], look: 2.6, build: (n) => { n.cherry([0, 0], { h: 5, seed }); } },
  plum: { frame: [6, 5], look: 1.8, build: (n) => { n.plum([0, 0], { h: 3.6, seed }); } },
  persimmon: { frame: [7, 6.2], look: 2.4, build: (n) => { n.persimmon([0, 0], { h: 4.6, seed }); } },
  wood: { frame: [9, 6], look: 1.4, build: (n) => { n.stump([-2.6, 0.6], { seed }); n.stump([-1.5, 1.5], { r: 0.24, seed: 2 }); n.timber([-3.4, 0.35, -1], [0.4, 0.8, -1.4], 0.25, { seed: 3 }); n.ki([2, 0], { h: 4.2, seed, roots: true }); n.reeds([-0.2, 1.6], { seed }); n.reeds([0.9, 1.9], { seed: 4, h: 1.0 }); } },
  fir: { frame: [8, 5.4], look: 1.9, build: (n) => { n.fir([-1.9, 0], { h: 3.6, seed }); n.fir([0.6, -0.8], { h: 3.0, seed: seed + 1, snow: 0 }); for (let i = 0; i < 5; i++) n.fir([1.6 + i * 0.9, -2.4 - (i % 2)], { h: 2.2 + (i % 3) * 0.4, seed: seed + i, far: true }); } },
  air: { frame: [14, 9], look: 2.6, pitch: 12, build: (n, ctx, w) => { const p = [[-8, 0.05, -2.4], [-2, 0.05, -0.4], [3, 0.05, -0.8], [8, 0.05, 1.8]] as const; w.river(p, 2.6); afloat(ctx, { path: p, count: 9, seconds: 60, width: 0.7 }); afloat(ctx, { path: [[-3, 1, -6], [4, 1.5, -8]], count: 6, rise: 5, seconds: 60, size: 0.2 }); birds(ctx, { from: [-9, 6.2, -5], to: [9, 6.8, -6], seconds: 7, size: 0.45, spread: 0.9 }); fireflies(ctx, { at: [-1, 0.9, 1.6], size: [9, 1.4, 2.5], count: 30 }); n.reeds([-3, 0.9], { seed }); n.reeds([2.2, 1.6], { seed: 3 }); n.willow([4.6, -2.8], { h: 4.6, seed: 2, season: 'summer' }); } },
  terraces: { frame: [17, 9], look: 1.2, pitch: 20, build: (n) => { n.terraces([0, -0.5], { seed }); } },
  rocks: { frame: [7, 4.4], look: 0.8, build: (n) => { n.rock([-1.7, 0], { r: 0.95, seed }); n.rock([0.2, 0.7], { r: 0.45, seed: seed + 1 }); n.rock([0.9, -0.5], { r: 0.8, form: 'stand', seed: seed + 2 }); n.rock([2.5, 0.2], { r: 0.75, form: 'crag', seed: seed + 3 }); n.rock([-0.2, 1.6], { r: 0.7, form: 'slab', seed: seed + 4 }); } },
  grass: { frame: [7, 4.4], look: 0.8, build: (n) => { n.pampas([-1.8, 0], { seed }); n.pampas([-0.9, -0.5], { seed: seed + 1, h: 1.4 }); n.meadow([[-3, -1], [3, -1], [3, 2], [-3, 2]], 40, { seed, h: 0.34 }); n.tuft([1.6, 0], { h: 0.8, blades: 14, seed }); } },
};

export default defineScene({
  id: 'kit_nature', title: 'Nature kit', words: ['木'],
  mood: { ...MOODS.autumnDay, leaves: 0, fogNear: 60, fogFar: 200 },
  shots: { main: { look: [0, 3, 0], yaw: 0, pitch: 13, frame: [8, 7], parallax: 0 } },
  spawns: { start: { at: [30, 0, 30] } },
  build(ctx) {
    const q = want(), it = ITEMS[q.item]; seed = q.seed;
    if (!it) throw new Error(`no such item: ${q.item}. Have: ${Object.keys(ITEMS).join(' ')}`);
    if (!it.bare) { const g = ctx.geo(1); g.extrude(circle(9, 48), 0.4, { color: '#e6d8b4', kind: 'ground', word: ctx.ch('木') }).move(0, -0.4, 0); ctx.add(g); }
    const w = new Water(ctx, { word: ctx.ch('木') }), n = new Nature(ctx, { word: ctx.ch('木'), season: q.season, seed: 5 });
    it.build(n, ctx, w); w.done();
    const p = n.done(), o = window as unknown as Record<string, unknown>;
    o.NATURE = { tris: p.tris, solid: n.g.tris, leaf: n.leaf.tris, ink: n.ink.tris, needle: n.needle.tris }; o.NATURE_SHOT = { look: [0, it.look, 0], frame: it.frame, pitch: it.pitch ?? 13 };
    ctx.nav.area([[28, 28], [32, 28], [32, 32], [28, 32]], () => 0);
  },
});
