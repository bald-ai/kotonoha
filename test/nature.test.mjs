import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Nature, SEASONS } = await load('src/kit/nature/index.ts');

const make = (fn, season = 'autumn') => { const n = new Nature({}, { season, word: 3 }); fn(n); return n; };
// [name, build, most triangles one of them may cost]
const PLANTS = [
  ['pine', (n) => n.pine([0, 0], { seed: 2 }), 11000], ['ki', (n) => n.ki([0, 0], { seed: 2 }), 4500], ['maple', (n) => n.maple([0, 0], { seed: 2 }), 7500],
  ['cedar', (n) => n.cedar([0, 0], { seed: 2 }), 2200], ['far cedar', (n) => n.cedar([0, 0], { seed: 2, far: true }), 420], ['rock', (n) => n.rock([0, 0], { seed: 2 }), 1500], ['pampas', (n) => n.pampas([0, 0], { seed: 2 }), 1400], ['reeds', (n) => n.reeds([0, 0], { seed: 2 }), 400],
  ['bamboo', (n) => n.bamboo([0, 0], { seed: 2 }), 4500], ['willow', (n) => n.willow([0, 0], { seed: 2 }), 7500], ['cherry', (n) => n.cherry([0, 0], { seed: 2 }), 8500], ['plum', (n) => n.plum([0, 0], { seed: 2 }), 2600], ['persimmon', (n) => n.persimmon([0, 0], { seed: 2 }), 7000],
  ['fir', (n) => n.fir([0, 0], { seed: 2 }), 1700], ['far fir', (n) => n.fir([0, 0], { seed: 2, far: true }), 330],
  ['terraces', (n) => n.terraces([0, 0], { seed: 2 }), 16000],
  ['森', (n) => n.kiGroup([0, 0], 3, { seed: 2 }), 13000], ['timber', (n) => n.timber([0, 0, 0], [4, 1, 0], 0.3, { seed: 2 }), 700], ['stump', (n) => n.stump([0, 0], { seed: 2 }), 500],
  ['山', (n) => n.yama([0, 0], { seed: 2 }), 6500], ['ridge', (n) => n.ridge([0, 0], { seed: 2, trees: 30 }), 1300], ['cliff', (n) => n.cliff([0, 0], { seed: 2 }), 1500], ['cloud', (n) => n.cloud([0, 0], { seed: 2 }), 80],
];
const farOf = (n) => n.farG;
const sum = (n) => { const h = (a, k) => { let s = 0; for (let i = 0; i < k; i++) s = (s * 31 + Math.round(a[i] * 1000)) | 0; return s; }; return [h(farOf(n).pos, farOf(n).nv * 3), h(n.g.pos, n.g.nv * 3), h(n.ink.pos, n.ink.nv * 4), h(n.leaf.pos, n.leaf.n * 4), h(n.needle.pos, n.needle.n * 4)].join(); };

for (const [name, fn, cap] of PLANTS) for (const season of SEASONS) test(`${name} in ${season}: finite, within budget, repeatable`, () => {
  const a = make(fn, season);
  for (const [arr, k] of [[a.farG.pos, a.farG.nv * 3], [a.g.pos, a.g.nv * 3], [a.ink.pos, a.ink.nv * 4], [a.leaf.pos, a.leaf.n * 4], [a.needle.pos, a.needle.n * 4]]) for (let i = 0; i < k; i++) assert.ok(Number.isFinite(arr[i]), `${name}: broken vertex ${i}`);
  assert.ok(a.tris > 0 && a.tris <= cap, `${name}: ${a.tris} triangles, cap ${cap}`);
  assert.equal(sum(a), sum(make(fn, season)));
});
test('maples are bare in winter', () => { const n = make((k) => k.maple([0, 0], { seed: 1 }), 'winter'); assert.equal(n.leaf.n, 0); assert.ok(n.ink.nv > 0); });
test('stand() places solids, strokes and leaves together', () => {
  const at = make((n) => n.maple([10, 2, -5], { seed: 1, yaw: 1, scale: 2 })), o = make((n) => n.maple([0, 0, 0], { seed: 1 }));
  const c = Math.cos(1), s = Math.sin(1); for (const [p, q, w] of [[at.leaf.pos, o.leaf.pos, 4], [at.ink.pos, o.ink.pos, 4], [at.g.pos, o.g.pos, 3]]) for (const i of [0, 7 * w, 50 * w]) { const x = q[i] * 2, y = q[i + 1] * 2, z = q[i + 2] * 2; assert.ok(Math.abs(p[i] - (x * c + z * s + 10)) < 1e-3 && Math.abs(p[i + 1] - (y + 2)) < 1e-3 && Math.abs(p[i + 2] - (z * c - x * s - 5)) < 1e-3); }
});
