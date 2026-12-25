// What stands in front is painted first (src/core/order.ts), and nothing is lost or painted twice for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { looks, things, triangles } = await load('src/core/order.ts'), { Mesh, Object3D } = await import('three');
const { Geo } = await load('src/kit/geo.ts');
const still = (g) => { const m = new Mesh(g); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; return m; }, at = (z, r = 0.5) => { const g = new Geo(1); g.sphere(r).move(0, r, z); return still(g.bake()); };
const f = looks({ look: [0, 1, 0], yaw: 0, pitch: 20 });

test('the camera looks where the shot says', () => {
  assert.ok(Math.abs(f.length() - 1) < 1e-9 && f.z < -0.9 && f.y < -0.3 && Math.abs(f.x) < 1e-9);
  const e = looks({ look: [0, 2, 0], eye: [10, 2, 0] }); assert.ok(Math.abs(e.x + 1) < 1e-9);
});
test('near things before far ones, the ground they stand on after them, what moves before everything', () => {
  const S = new Object3D(), near = at(5), far = at(-9), ground = still(new Geo(1).box(40, 0.1, 40).g.bake()), moving = new Object3D(), glass = at(8), haze = at(2); glass.material.depthWrite = false; haze.material.blending = 5; S.add(glass, haze, ground, far, near, moving); things(S, f);
  assert.deepEqual(S.children.map((o) => [ground, far, near, moving, glass, haze].indexOf(o)), [3, 2, 1, 0, 4, 5], 'and what is laid over them at the end');
});
test('inside a large drawing: the same triangles, the nearest packets first, once', () => {
  const g = new Geo(2); for (let i = 0; i < 40; i++) g.sphere(0.4).move((i * 7) % 11, 0, ((i * 13) % 40) - 20); const m = still(g.bake()), X = m.geometry.index.array, P = m.geometry.getAttribute('position').array, key = (t) => `${X[t]},${X[t + 1]},${X[t + 2]}`;
  const all = () => { const l = []; for (let t = 0; t < X.length; t += 3) l.push(key(t)); return l; }, was = all().sort(), S = new Object3D(); S.add(m); const v = m.geometry.index.version;
  for (const _ of triangles(S, f)) void _; assert.deepEqual(all().sort(), was); assert.ok(m.geometry.index.version > v);
  const mean = (c) => { let s = 0, n = 0; for (let t = c * 144; t < Math.min(X.length, c * 144 + 144); t++) { s += P[X[t] * 3 + 1] * f.y + P[X[t] * 3 + 2] * f.z; n++; } return s / n; }; let last = -Infinity;
  for (let c = 0; c < Math.floor(X.length / 144) - 1; c++) { const k = mean(c); assert.ok(k >= last - 1.5, `packet ${c}`); last = Math.max(last, k); } assert.ok(mean(0) < mean(Math.floor(X.length / 144) - 2) - 20);
  const again = m.geometry.index.version; for (const _ of triangles(S, f)) void _; assert.equal(m.geometry.index.version, again);
});
test('what grows while she plays, small things and people stay as they are', () => {
  const big = () => { const g = new Geo(3); for (let i = 0; i < 12; i++) g.sphere(0.4).move(0, 0, ((i * 5) % 12) - 6); return still(g.bake()); }, S = new Object3D(), grows = big(), turns = big(), small = at(1); grows.geometry.setDrawRange(0, 30); turns.matrixAutoUpdate = true; S.add(grows, turns, small);
  const v = [grows, turns, small].map((m) => m.geometry.index.version); for (const _ of triangles(S, f)) void _; assert.deepEqual([grows, turns, small].map((m) => m.geometry.index.version), v);
});
