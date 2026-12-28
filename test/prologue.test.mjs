// The picture of the prologue, checked without a browser: what must hold in it, and what must never be seen in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './_load.mjs';

globalThis.window ??= { addEventListener() {}, removeEventListener() {}, location: { hash: '' }, devicePixelRatio: 1, innerWidth: 800, innerHeight: 450 };
globalThis.location ??= { hash: '', pathname: '' }; globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }), addEventListener() {}, documentElement: { style: {} } };
const set = await load('src/scenes/prologue.set.ts'), text = fs.readFileSync(new URL('../src/scenes/prologue.ts', import.meta.url), 'utf8');
const v = new set.View(), inside = (p, m = 0.02) => p[0] > m && p[0] < 1 - m && p[1] > m && p[1] < 1 - m;

test('all fourteen lanterns, the last window and she are in one picture', () => {
  const spots = set.lampSpots(); assert.equal(spots.length, set.LAMPS);
  for (const [i, p] of spots.entries()) assert.ok(inside(v.project(p)), `lantern ${i} at ${v.project(p).map((x) => x.toFixed(3))}`);
  assert.ok(inside(v.project([set.HER[0], 1, set.HER[2]])) && inside(v.project(set.HER)), 'she');
  assert.ok(inside(v.project(set.inHouse(set.LAST, set.PANE.x, set.PANE.y, set.LAST.d / 2))), 'window');
});
test('the lanterns come down the mountain one after another, and stand on the snow', () => {
  const spots = set.lampSpots(), y = spots.map((p) => v.project(p)[1]);
  for (let i = 1; i < y.length; i++) assert.ok(y[i] > y[i - 1] + 0.01, `lantern ${i} is below lantern ${i - 1}`);
  for (const [x, h, z] of spots) assert.ok(Math.abs(set.ground(x, z) - h) < 0.6);
  assert.ok(y[13] < v.project(set.HER)[1], 'the last one stands behind her');
});
test('her feet stay above the strip where the narrator speaks', () => { const y = v.project(set.HER)[1]; assert.ok(y < 0.875, `feet at ${y.toFixed(3)}`); });
test('the narrator says every line once', () => { // (pro.9 and pro.10 are not said any more: what to do is on the strip, 28 December)
  const said = [...text.matchAll(/'(pro\.\d+)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(said)].length, said.length); assert.equal(said.length, 8);
});
test('no word is given away: neither the sign for hand nor the one for paper flies past', () => {
  const wind = fs.readFileSync(new URL('../src/scenes/prologue.wind.ts', import.meta.url), 'utf8'); assert.match(wind, /!'手紙好/);
});
