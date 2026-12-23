import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Board, newStones, shapeOf, textOf } = await load('src/game/stones.ts');
const STONES = { A: ['ishi', 'wa', { how: 'chiisai' }], C: ['kawa', 'wa', { how: 'ookii' }], M: ['yama', 'wa', { how: 'hikui' }], L: [{ thing: 'yama' }, 'no', { where: 'ue' }, 'ni', 'tsuki', 'ga', 'aru'], G: ['ishi', 'ga', { plate: ['aru', 'iru'] }] };

test('shapes come from the kind of word', () => {
  assert.equal(shapeOf('takai'), 'how'); assert.equal(shapeOf('ue'), 'where'); assert.equal(shapeOf('yama'), 'thing'); assert.equal(shapeOf('chiisai#2'), 'how');
  assert.equal(textOf('takai'), '高い'); assert.equal(textOf('wa'), 'は');
});
test('take out, put in, trade places, and always back again', () => {
  const b = new Board(STONES, [], newStones());
  assert.deepEqual(b.words('A'), ['ishi', 'wa', 'chiisai']);
  assert.equal(b.slot('A', 2), true); assert.deepEqual(b.words('A'), ['ishi', 'wa', null]); assert.deepEqual([...b.tray], ['chiisai']);
  assert.equal(b.slot('A', 0), false, 'cut words stay');
  assert.equal(b.slot('C', 2), true, 'the only other one that fits trades places');
  assert.deepEqual(b.words('C'), ['kawa', 'wa', 'chiisai']); assert.deepEqual([...b.tray], ['ookii']);
  assert.equal(b.slot('A', 2), true); assert.deepEqual(b.words('A')[2], 'ookii');
  assert.equal(b.slot('L', 2), true); assert.equal(b.slot('L', 0), true);
  assert.equal(b.put('ue', 'L', 0), false, 'a square tile does not fit into a round recess');
  assert.equal(b.put('yama', 'L'), true); assert.deepEqual(b.words('L').slice(0, 3), ['yama', 'no', null]);
});
test('several fit: ask', () => {
  const b = new Board(STONES, ['takai', 'chiisai#2'], newStones());
  assert.equal(b.slot('M', 2), true, 'two others fit, so the tile just comes out');
  assert.equal(b.slot('M', 2), 'ask'); assert.equal(b.fitting('M', 2).length, 3);
  assert.equal(b.put('takai', 'M'), true); assert.equal(b.words('M')[2], 'takai');
});
test('the plate turns, the bell brings everything home, finds are kept, saves survive', () => {
  const save = newStones(), b = new Board(STONES, [], save);
  assert.equal(b.words('G')[2], 'aru'); b.slot('G', 2); assert.equal(b.words('G')[2], 'iru');
  b.gain('takai'); assert.equal(b.gain('takai'), false); b.slot('M', 2);
  const again = new Board(STONES, [], JSON.parse(JSON.stringify(save)));
  assert.equal(again.words('M')[2], 'takai'); assert.equal(again.words('G')[2], 'iru');
  again.reset(); assert.equal(again.words('M')[2], 'hikui'); assert.deepEqual([...again.tray], ['takai']); assert.equal(again.words('G')[2], 'aru');
});
