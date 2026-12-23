// The workshop, played from the first leaf to the last ring without a browser (tools/dry.mjs): tags, wind, ring, fox, save and load.
import test from 'node:test';
import assert from 'node:assert/strict';
import { player } from '../tools/dry.mjs';
import { errors, play, reload } from '../tools/player.mjs';

const open = await player();
test('the workshop can be played, and a reload in the middle loses nothing', { timeout: 240000 }, async () => {
  const b = await open('systems');
  await play(b, 'systems', { until: 11 }); // one refused arrangement, a leaf taken down again
  await reload(b);
  const s = await b.st(); assert.equal(s.game.sets[0].misses, 1); assert.deepEqual(Object.keys(s.game.sets[0].on).sort(), ['me', 'peak', 'tree']);
  await b.do('hang 川 valley/brook'); await b.do('hang 木 valley/tree'); await b.do('put 人 rest/0');
  await reload(b); // the other half of the ring still waits
  await b.do('put 木 rest/1');
  const e = await b.st(); assert.equal(e.game.sets[0].done, true); assert.deepEqual(e.game.rings[0].made, ['休']); assert.ok(e.flags['systems.rested']);
  assert.deepEqual(errors(b), []); await b.close();
  assert.ok(b.read.some((l) => /label\s+木\s+tree/.test(l)), 'the label of 木 was shown'); assert.ok(b.read.some((l) => /narrator/.test(l)), 'somebody said something about the wrong answer');
});
test('the mark that leads out of a close view leads out at once, and the leaf goes with her; Esc goes one step at a time', { timeout: 240000 }, async () => {
  const at = async (b) => { const g = (await b.st()).game; return [!!g.looking, g.hand]; };
  const b = await open('a1s1');
  await play(b, 'a1s1', { until: 2 }); // the first leaf: she stands on the looking stone and holds it
  assert.deepEqual(await at(b), [true, '山']);
  await b.dom('leave'); await b.step(1.2);
  assert.deepEqual(await at(b), [false, '山']);
  await b.do('hang 山 mountain/peak'); // and it hangs without a question
  assert.deepEqual((await b.st()).game.sets.find((s) => s.id === 'mountain').on, { peak: '山' });
  assert.deepEqual(errors(b), []); await b.close();
  const c = await open('a1s1');
  await play(c, 'a1s1', { until: 2 });
  await c.key('Escape'); await c.step(0.5); assert.deepEqual(await at(c), [true, null]);
  await c.key('Escape'); await c.step(1.2); assert.deepEqual(await at(c), [false, null]);
  assert.deepEqual(errors(c), []); await c.close();
});
