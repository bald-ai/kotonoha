/**
 * NATURE GALLERY — every plant, rock and water alone on a page. Not part of the game.
 *   #scene=kit_nature&item=pine&seed=3&season=winter      pictures: node src/kit/nature/demo/sheet.mjs
 */
import { circle } from '../kit/geo';
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { params } from '../core/params';
import { Nature, type Season } from '../kit/nature';

const item = params.get('item') ?? 'pine', seed = Number(params.get('seed') ?? 1), season = (params.get('season') ?? 'autumn') as Season;
type Item = { frame: [number, number]; look: number; pitch?: number; build: (n: Nature) => void };
const ITEMS: Record<string, Item> = {
  pine: { frame: [8, 7], look: 2.9, build: (n) => { n.pine([0, 0], { h: 5.4, seed }); } },
  pineArm: { frame: [9, 7], look: 2.8, build: (n) => { n.pine([-0.8, 0], { h: 5.0, seed, arm: 0.62, age: 1 }); } },
  ki: { frame: [8, 7], look: 3.0, build: (n) => { n.ki([0, 0], { h: 5.6, seed }); } },
  hayashi: { frame: [9.5, 7], look: 3.0, build: (n) => { n.kiGroup([0, 0], 2, { h: 5.4, seed }); } },
  mori: { frame: [9.5, 8.4], look: 3.8, build: (n) => { n.kiGroup([0, 0], 3, { h: 4.9, seed }); } },
  maple: { frame: [8, 7], look: 2.4, build: (n) => { n.maple([0, 0], { h: 4.6, seed }); } },
  mapleGold: { frame: [8, 7], look: 2.4, build: (n) => { n.maple([0, 0], { h: 4.6, seed, tint: 'gold' }); } },
  cedar: { frame: [9, 11], look: 4.8, build: (n) => { n.cedar([-1.2, 0], { h: 9.5, seed }); n.cedar([1.6, -1.2], { h: 8.2, seed: seed + 1 }); n.cedar([3.4, -3], { h: 7.4, seed: seed + 2, far: true }); } },
  rocks: { frame: [7, 4.4], look: 0.8, build: (n) => { n.rock([-1.7, 0], { r: 0.95, seed }); n.rock([0.2, 0.7], { r: 0.45, seed: seed + 1 }); n.rock([0.9, -0.5], { r: 0.8, form: 'stand', seed: seed + 2 }); n.rock([2.5, 0.2], { r: 0.75, form: 'crag', seed: seed + 3 }); n.rock([-0.2, 1.6], { r: 0.7, form: 'slab', seed: seed + 4 }); } },
  grass: { frame: [7, 4.4], look: 0.8, build: (n) => { n.pampas([-1.8, 0], { seed }); n.pampas([-0.9, -0.5], { seed: seed + 1, h: 1.4 }); n.meadow([[-3, -1], [3, -1], [3, 2], [-3, 2]], 40, { seed, h: 0.34 }); n.tuft([1.6, 0], { h: 0.8, blades: 14, seed }); } },
};

export default defineScene({
  id: 'kit_nature', title: 'Nature kit', words: ['木'],
  mood: { ...MOODS.autumnDay, leaves: 0, fogNear: 60, fogFar: 200, ...(season === 'winter' ? { snow: 0.85 } : {}) },
  shots: { main: { look: [0, ITEMS[item]!.look, 0], yaw: 0, pitch: ITEMS[item]!.pitch ?? 13, frame: ITEMS[item]!.frame, parallax: 0 } },
  spawns: { start: { at: [30, 0, 30] } },
  build(ctx) {
    const g = ctx.geo(1); g.extrude(circle(9, 48), 0.4, { color: '#e6d8b4', kind: 'ground', word: ctx.ch('木') }).move(0, -0.4, 0); ctx.add(g);
    const n = new Nature(ctx, { word: ctx.ch('木'), season, seed: 5 });
    ITEMS[item]!.build(n);
    const p = n.done(); (window as unknown as { NATURE: unknown }).NATURE = { tris: p.tris, solid: n.g.tris, leaf: n.leaf.tris, ink: n.ink.tris, needle: n.needle.tris };
    ctx.nav.area([[28, 28], [32, 28], [32, 32], [28, 32]], () => 0);
  },
});
