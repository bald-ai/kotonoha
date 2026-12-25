// The fourteen lights in the real game, without a browser: found from an old climb, by way of the mountain page; kept; and gone for good. (Heavy: it walks through places.)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { player } from '../tools/dry.mjs';
import { errors, reload } from '../tools/player.mjs';

const open = await player({ scenes: ['a1s1', 'a1s2', 'a4s1'] }), saved = Object.entries(JSON.parse(fs.readFileSync(new URL('./saves-whole-1/a4s1.json', import.meta.url), 'utf8')));
const start = async () => { const b = await open(null, {}); await b.load(saved); await b.settle(); return b; };

test('an old climb that is past a place finds its light there when she comes back; it is kept, and it does not come back', { timeout: 300000 }, async () => {
  const b = await start(); assert.equal((await b.st()).scene, 'a4s1'); assert.equal((await b.st()).game.flame, undefined, 'nothing hides in the garden');
  await b.do('visit a1s1'); await b.settle(); const f0 = (await b.st()).game.flame; assert.equal(f0.mode, 'hides');
  await reload(b); assert.equal((await b.st()).game.flame.mode, 'hides', 'still there after F5');
  await b.do('flame'); await b.step(2); /* its lantern burns again first, then she is told */ const s = await b.st(); assert.equal(s.flags['flame.a1s1'], true); assert.equal(s.game.flame.mode, 'gone'); assert.equal(s.flags['told.lamp.first'], true); assert.ok(!s.flags['told.lamp.last']);
  await reload(b); assert.equal((await b.st()).game.flame.mode, 'gone'); await b.do('home'); await b.settle(); assert.equal((await b.st()).scene, 'a4s1');
  await b.do('flame a1s2'); assert.equal((await b.st()).scene, 'a4s1', 'there and back'); assert.equal((await b.st()).flags['flame.a1s2'], true);
  assert.deepEqual(errors(b), []); await b.close();
});
test('F5 in the middle of its little scene: it has been found', { timeout: 300000 }, async () => {
  const b = await start(); await b.do('visit a1s1'); await b.settle(); const p = await b.spot('flame'); await b.tap(p.x, p.y); await b.step(0.3); assert.equal((await b.st()).game.flame.mode, 'found');
  await reload(b); assert.equal((await b.st()).game.flame.mode, 'gone'); assert.equal((await b.st()).flags['flame.a1s1'], true); assert.deepEqual(errors(b), []); await b.close();
});
