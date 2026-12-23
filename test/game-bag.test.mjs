import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Bag } = await load('src/game/bag.ts');
const { Store } = await load('src/core/store.ts');

test('leaves are never used up, things exist once', () => {
  const b = new Bag(new Store());
  assert.equal(b.add('山', 'a1.trailhead'), true); assert.equal(b.add('山', 'a1.trailhead'), false);
  b.add({ id: 'soup', pic: 'soup', label: 'hot soup', here: true }, 'a3.cablecar');
  const on = (id) => (id === '山' ? 'hill' : undefined);
  let v = b.view('a3.cablecar', on, () => true);
  assert.deepEqual(v.map((x) => x.id), ['山', 'soup']);
  assert.equal(v[0].on, 'hill'); assert.equal(v[0].here, undefined); assert.equal(v[1].here, true); assert.equal(v[1].kind, 'thing');
  b.lay('soup', 'table'); b.lay('山', 'x');
  assert.deepEqual(b.view('a3.cablecar', on, () => true).map((x) => x.id), ['山'], 'the bowl is on the table now');
  assert.deepEqual(b.view('a3.cablecar', on, () => true, { at: 'table' }).map((x) => x.id), ['山', 'soup'], 'but it can be taken from there');
  b.lay('soup', null); b.look('山');
  assert.equal(b.view('a1.trailhead', on, () => false)[0].isNew, undefined);
  b.leave('a3.cablecar');
  assert.deepEqual(b.view('a1.trailhead', () => undefined, () => false).map((x) => [x.id, x.here]), [['山', true]]);
});
test('a puzzle can take only some of them', () => {
  const b = new Bag(new Store());
  for (const g of ['山', '川', '春', '冬']) b.add(g, 'a4.seasons');
  assert.deepEqual(b.view('a4.seasons', () => undefined, () => true, { only: ['春', '夏', '冬'] }).map((x) => x.id), ['春', '冬']);
});
