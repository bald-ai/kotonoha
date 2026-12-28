// Every click gets an answer: a thing that is not its turn (src/game/asleep.ts), in the workshop, without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { player } from '../tools/dry.mjs';
import { errors } from '../tools/player.mjs';

const open = await player(), play = async (f) => { const b = await open('systems'); try { await b.settle(); await b.step(14); /* what the place says by itself is over */ await f(b); } finally { await b.close(); } };
const lines = async (b) => (await b.said()).filter((l) => /narrator/.test(l)).map((l) => l.replace(/.*narrator\s+/, ''));
test('a thing that is asleep: she goes there, it says why, and never the same twice', { timeout: 240000 }, async () => {
  await play(async (b) => { const box = async () => (await b.st()).items.find((i) => i.id === 'box'), was = await lines(b);
  let i = await box(); assert.equal(i.active, false); await b.tap(i.x, i.y); await b.step(0.1);
  assert.deepEqual((await lines(b)).slice(was.length), ['It is shut. It looks pleased about it.'], 'at once, before she has gone there');
  await b.settle(); const p = (await b.st()).player.at; assert.ok(Math.hypot(p[0] - 1.2, p[2] - 4.6) < 1.6, `she stands in front of it: ${p}`);
  for (let k = 0; k < 4; k++) { i = await box(); await b.tap(i.x, i.y); await b.step(1.5); }
  assert.deepEqual((await lines(b)).slice(was.length), ['It is shut. It looks pleased about it.', 'Still shut.'], 'the second one, and then no line any more');
  await b.step(150); // (the fox has something to say after 70 s and after 130 s, and nobody talks while it does)
  i = await box(); await b.tap(i.x, i.y); await b.step(0.1); assert.equal((await lines(b)).length, was.length + 3, 'later it may be said again');
  assert.deepEqual(errors(b), []); });
});
test('the ground beside it is the ground, and what is asleep and not to be seen is not there', { timeout: 240000 }, async () => {
  await play(async (b) => { const was = (await lines(b)).length;
  const g = await b.call('ground', [2.6, 5.6]); await b.tap(g.x, g.y); await b.settle(); const p = (await b.st()).player.at;
  assert.ok(Math.hypot(p[0] - 2.6, p[2] - 5.6) < 0.4, `she went where the click was: ${p}`); assert.equal((await lines(b)).length, was);
  const e = (await b.st()).items.find((i) => i.id === 'exit'); await b.tap(e.x, e.y); await b.settle(); assert.equal((await lines(b)).length, was);
  assert.deepEqual(errors(b), []); });
});
test('something without words of its own: she goes where a click there always sent her, and at the third click it is said that nothing is broken', { timeout: 240000 }, async () => {
  await play(async (b) => { const was = (await lines(b)).length, i = (await b.st()).items.find((x) => x.id === 'crate'); assert.equal(i.active, false);
  await b.tap(i.x, i.y); await b.settle(); const p = (await b.st()).player.at; assert.ok(Math.hypot(p[0] - 4.8, p[2] - 5.4) < 1.8, `she went there: ${p}`); assert.equal((await lines(b)).length, was);
  for (let k = 0; k < 2; k++) { const j = (await b.st()).items.find((x) => x.id === 'crate'); await b.tap(j.x, j.y); await b.step(1.6); }
  assert.deepEqual((await lines(b)).slice(was), ['It is not broken. It is just not its turn.']); assert.deepEqual(errors(b), []); });
});
