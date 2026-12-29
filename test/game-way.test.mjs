// "How far is it?" (his question, 28 December): the number under the road of lamps, between two places and on the pause page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { Game } = await load('src/game/game.ts'), { CLIMB, DETOURS } = await load('src/game/climb.ts'), have = [...CLIMB, ...DETOURS].map((p) => p.id);
const at = (now, been, more = {}) => ({ have, morning: 'a4d', app: { ctx: now ? { id: now } : null }, here: { scene: now ?? '', been, back: null, before: false, done: false, ...more } }), way = (g, to) => { const w = Game.prototype.way.call(g, to); return `${w.at}/${w.of}${w.fresh ? ' new' : ''}`; };

test('eighteen places behind the first evening; every one of them is one lamp, and a long way round belongs to the place it begins behind', () => {
  const road = CLIMB.filter((p) => p.act > 0).map((p) => p.id); assert.equal(road.length, 18);
  assert.equal(way(at('prologue', ['prologue'])), '0/18'); road.forEach((id, i) => assert.equal(way(at(id, [id])), `${i + 1}/18`));
  assert.equal(way(at('a1d', ['a1s4', 'a1d'])), '4/18'); assert.equal(way(at('a1d-fork', ['a1s4'])), '4/18'); assert.equal(way(at('a2e', ['a2f', 'a2e'])), '10/18'); assert.equal(way(at('a4d', ['a4s4'])), '18/18'); assert.equal(way(at('a4s4-home', ['a4s4'])), '18/18');
});
test('a lamp goes on only on the way to a place of the road where she has never been', () => {
  assert.equal(way(at('prologue', ['prologue']), 'a1s1'), '1/18 new'); assert.equal(way(at('a1s4', ['a1s4']), 'a1s5'), '5/18 new'); assert.equal(way(at('a1d', ['a1s4', 'a1d']), 'a1s5'), '5/18 new'); assert.equal(way(at('a4s3', ['a4s3']), 'a4s4'), '18/18 new');
  assert.equal(way(at('a1s4', ['a1s4']), 'a1d-fork'), '4/18'); assert.equal(way(at('a1d-fork', ['a1s4']), 'a1d'), '4/18'); // a fork, a long way round
  assert.equal(way(at('a1s3', ['a1s2', 'a1s3']), 'a1s2'), '2/18'); assert.equal(way(at('a1s3', ['a1s3'], { back: { scene: 'a2s1' } }), 'a1s4'), '4/18'); assert.equal(way(at('a1s1', ['a1s1'], { before: true }), 'a1s2'), '2/18'); // back, a visit, the whole climb once more
});
