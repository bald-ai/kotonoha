import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Nav, Path } = await load('src/core/nav.ts');
const { Actor } = await load('src/core/actor.ts');
const { rng } = await load('src/kit/geo.ts');

const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const at = (x, z, y = 0) => ({ x, y, z });
const walk = (n, p, a, b) => { const ok = n.find(a, b, p); return ok ? Array.from({ length: p.n }, (_, i) => [p.pts[i * 3], p.pts[i * 3 + 1], p.pts[i * 3 + 2]]) : null; };

test('a straight way is a straight line', () => {
  const n = new Nav(); n.area(sq(-5, -5, 5, 5)); const r = walk(n, new Path(), at(-4, -4), at(4, 3));
  assert.equal(r.length, 2); assert.deepEqual(r[1].map((v) => +v.toFixed(3)), [4, 0, 3]);
});
test('walks around a wall and keeps its distance', () => {
  const n = new Nav(), p = new Path(); n.area(sq(-6, -6, 6, 6)); n.block(sq(-0.4, -5, 0.4, 3));
  const r = walk(n, p, at(-3, 0), at(3, 0)); assert.ok(r.length >= 3); assert.ok(p.length() < 13);
  for (let i = 1; i < r.length; i++) for (let k = 0; k <= 40; k++) { const t = k / 40, x = r[i - 1][0] + (r[i][0] - r[i - 1][0]) * t, z = r[i - 1][2] + (r[i][2] - r[i - 1][2]) * t; assert.ok(n.free(x, z, 0), `${x},${z}`); }
});
test('switches: a closed gate sends you round, an open one lets you through, a missing bridge means the nearest shore', () => {
  const n = new Nav(), p = new Path(); n.area(sq(-6, -4, -1, 4)); n.area(sq(1, -4, 6, 4)); const bridge = n.ramp([-1.1, 0, 0], [1.1, 0, 0], 1);
  assert.ok(n.connected(at(-3, 0), at(3, 0))); let r = walk(n, p, at(-3, 0), at(3, 0)); assert.ok(Math.abs(r.at(-1)[0] - 3) < 0.01);
  bridge.on = false; assert.ok(!n.connected(at(-3, 0), at(3, 0))); r = walk(n, p, at(-3, 0), at(3, 0)); assert.ok(r.at(-1)[0] < -0.9 && r.at(-1)[0] > -1.6, String(r.at(-1)));
  bridge.on = true; const gate = n.block(sq(-0.3, -2, 0.3, 2)); assert.ok(!n.connected(at(-3, 0), at(3, 0))); gate.on = false; assert.ok(n.connected(at(-3, 0), at(3, 0)));
});
test('stairs, storeys and bridges over paths', () => {
  const n = new Nav(), p = new Path(); n.area(sq(-8, -2, 8, 2), 0); n.area(sq(3, 4, 8, 8), 2); n.ramp([0, 0, 1.8], [3.2, 2, 5], 1.2); n.ramp([5, 2, 4.2], [5, 2, -6], 1); // the last one crosses over the ground floor at height 2
  const r = walk(n, p, at(-4, 0), at(6, 6, 2)); assert.ok(r); assert.ok(Math.abs(r.at(-1)[1] - 2) < 1e-3);
  assert.ok(Math.abs(n.height(5, 0, 0) - 0) < 1e-6); assert.ok(Math.abs(n.height(5, 0, 2) - 2) < 1e-6);
  const q = walk(n, p, at(5, 0, 2), at(5, 0, 0)); assert.ok(p.length() > 10, 'has to go down the stairs'); assert.ok(q);
});
test('links: jump and one-way', () => {
  const n = new Nav(), p = new Path(); n.area(sq(-4, -2, -1, 2)); n.area(sq(1, -2, 4, 2), 1.5); const l = n.link([-1.2, 0, 0], [1.2, 1.5, 0], { oneWay: true });
  assert.ok(n.find(at(-3, 0), at(3, 0, 1.5), p)); assert.ok([...p.via.slice(0, p.n)].includes(1)); assert.ok(Math.abs(p.pts[(p.n - 1) * 3] - 3) < 0.01);
  n.find(at(3, 0, 1.5), at(-3, 0), p); assert.ok(p.pts[(p.n - 1) * 3] > 0.9, 'no way back');
  l.on = false; n.find(at(-3, 0), at(3, 0, 1.5), p); assert.ok(p.pts[(p.n - 1) * 3] < 0);
});
test('sliding: pushing into walls and corners never leaves the floor and never sticks', () => {
  const n = new Nav(); n.area(sq(-5, -5, 5, 5)); n.block({ x: 0, z: 0, r: 1 }); n.block([[2, 2], [4, 2], [3, 4]]);
  const p = at(-3, 0.3); let far = 0; for (let i = 0; i < 400; i++) { n.move(p, 0.04, 0); assert.ok(n.free(p.x, p.z, 0)); far = Math.max(far, p.x); } assert.ok(far > 3, `slid past the stone to ${far}`);
  const q = at(0, 4.9); for (let i = 0; i < 100; i++) n.move(q, 0.03, 0.03); assert.ok(q.x > 2.5, `slid along the edge to ${q.x}`); assert.ok(q.z <= 5.001);
  const r = rng(5), w = at(-3, -3); let dir = 0; for (let i = 0; i < 6000; i++) { if (i % 40 === 0) dir = r.range(0, 6.28); n.move(w, Math.cos(dir) * 0.05, Math.sin(dir) * 0.05); assert.ok(n.free(w.x, w.z, w.y), `step ${i}`); }
});
test('clicking anywhere gives a reachable spot', () => {
  const n = new Nav(); n.area(sq(-5, -5, 5, 5), (x, z) => x * 0.1); n.area(sq(20, 20, 24, 24)); n.block({ x: 2, z: 0, r: 0.8 }); const o = at(0, 12, 14), out = at(0, 0), me = at(-2, -2, -0.2), r = rng(9);
  const aim = (x, y, z) => { const l = Math.hypot(x - o.x, y - o.y, z - o.z); return { x: (x - o.x) / l, y: (y - o.y) / l, z: (z - o.z) / l }; };
  assert.ok(n.pick(o, aim(1, 0.1, 3), me, out)); assert.ok(Math.hypot(out.x - 1, out.z - 3) < 0.05 && Math.abs(out.y - 0.1) < 0.01);
  assert.ok(n.pick(o, aim(2, 0.2, 0), me, out)); assert.ok(Math.hypot(out.x - 2, out.z) < 1.5 && n.free(out.x, out.z, out.y)); // on a stone: beside it
  for (let i = 0; i < 300; i++) { const d = { x: r.range(-1, 1), y: r.range(-1, 1), z: r.range(-1, 1) }; const l = Math.hypot(d.x, d.y, d.z); d.x /= l; d.y /= l; d.z /= l; assert.ok(n.pick(o, d, me, out)); assert.ok(n.connected(me, out), `${JSON.stringify(out)}`); }
});
test('actors arrive, turn, get interrupted, cross links and are rescued', async () => {
  const n = new Nav(); const left = n.area(sq(-6, -3, 6, 3)); n.area(sq(8, -3, 12, 3)); n.link([5.8, 0, 0], [8.2, 0, 0]); n.block({ x: 0, z: 0, r: 1 });
  const a = new Actor('t'); a.nav = n; a.place([-4, 0], 0); const run = async (p, max = 20) => { let done = null; p.then((v) => { done = v; }); for (let t = 0; t < max && done === null; t += 1 / 60) { a.preUpdate(1 / 60); a.update(1 / 60); await null; } return done; };
  assert.equal(await run(a.walkTo([4, 0], { face: 0 })), true); assert.ok(Math.hypot(a.pos.x - 4, a.pos.z) < 0.03); assert.ok(a.walked > 8 && a.walked < 10);
  const first = a.walkTo([-4, 0]); const second = a.walkTo([4, 2]); assert.equal(await first, false); assert.equal(await run(second), true);
  assert.equal(await run(a.walkTo([10, 1])), true); assert.ok(a.pos.x > 9.9); assert.ok(a.air === 0);
  assert.equal(await run(a.walkTo([4, 0], { near: 1 })), true); assert.ok(Math.abs(Math.hypot(a.pos.x - 4, a.pos.z) - 1) < 0.12, String(a.pos.x));
  await run(a.turnTo([-10, 0]).then(() => true)); assert.ok(Math.abs(Math.sin(a.yaw) + 1) < 0.01);
  left.on = false; a.rescue(); assert.ok(a.pos.x >= 8);
});
test('steering by keys walks at the right speed and slides', () => {
  const n = new Nav(); n.area(sq(-6, -6, 6, 6)); const a = new Actor('k'); a.nav = n; a.speed = 2; a.place([0, 0], 0);
  a.steer(1, 0); for (let i = 0; i < 60; i++) a.update(1 / 60); assert.ok(a.pos.x > 1.4 && a.pos.x < 2.05, String(a.pos.x)); assert.ok(a.gait > 0.95);
  a.steer(1, 1); for (let i = 0; i < 400; i++) a.update(1 / 60); assert.ok(a.pos.x <= 6 && a.pos.z <= 6 && a.pos.z > 5.5); a.steer(0, 0); for (let i = 0; i < 60; i++) a.update(1 / 60); assert.equal(a.gait, 0);
});
test('a big floor plan is quick', () => {
  const n = new Nav(); n.area(sq(-20, -20, 20, 20), (x, z) => Math.sin(x * 0.2) + Math.cos(z * 0.2)); const r = rng(3); for (let i = 0; i < 150; i++) n.block({ x: r.range(-19, 19), z: r.range(-19, 19), r: r.range(0.3, 0.9) });
  let t = performance.now(); n.build(); n.snap(at(0, 0)); const build = performance.now() - t; const p = new Path(); t = performance.now(); for (let i = 0; i < 50; i++) n.find(at(-18, -18), at(18, 18), p); const find = (performance.now() - t) / 50;
  assert.ok(build < 400, `build ${build} ms`); assert.ok(find < 40, `find ${find} ms`);
});
