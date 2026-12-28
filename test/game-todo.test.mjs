// WHAT TO DO and SILENCE (docs/UI.md §1b), played without a browser: the ribbon always says what to do, nobody helps unasked, and whoever is stuck gets one quiet line, once per puzzle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { player } from '../tools/dry.mjs';
import { stepsOf } from '../tools/player.mjs';

const of = (log, r) => log.filter((l) => r.test(l.slice(8)));
test('whoever stands about gets one quiet line after 45 s and no hint; whoever clicks the fox gets one', { timeout: 240000 }, async () => {
  const make = await player({ scenes: ['a1s3'] }), b = await make('a1s3'); await b.settle(); await b.step(12);
  let log = await b.said(); assert.ok(of(log, /^goal/).length >= 1, 'a line from the first moment'); assert.equal(of(log, /Stuck\?/).length, 0);
  await b.step(45); log = await b.said(); assert.equal(of(log, /^how .*Stuck\?/).length, 1, 'she has not clicked anything for 45 s');
  await b.step(240); log = await b.said(); assert.equal(of(log, /^how .*Stuck\?/).length, 1, 'once per puzzle'); assert.equal(of(log, /^fox \d/).length, 0, 'the fox says nothing by itself'); assert.equal(of(log, /^nudge/).length, 0);
  assert.equal((await b.st()).game.strip.how !== null, true, 'the line stays until something happens');
  await b.do('help'); await b.step(2); log = await b.said(); const said = of(log, /^fox 1/); assert.equal(said.length, 1); assert.doesNotMatch(said[0], /^\s*[\d.]+\s+fox 1\s+Look at the [\w ]+\.$/, 'the first hint says more than where');
  assert.equal((await b.st()).game.strip.how, null, 'she has asked: the quiet line has done its work');
  const before = (await b.st()).game.goal; await b.close(); assert.ok(before);
});
test('a rule of the game stands under the goal and never in its place, once, and goes when she has done something useful', { timeout: 240000 }, async () => {
  const make = await player({ scenes: ['a1s1'] }), b = await make('a1s1'), steps = stepsOf('a1s1'), rule = /^how .*Everything here has lost its word/; await b.settle(); let n = 0; while (n < steps.length && !of(await b.said(), rule).length) await b.do(steps[n++]);
  await b.step(1.5); let s = (await b.st()).game.strip; assert.match(s.how ?? '', /lost its word/); assert.ok(s.line && !/lost its word/.test(s.line), `what she is to do stands above it: ${s.line}`);
  await b.step(9); s = (await b.st()).game.strip; assert.ok(!/lost its word/.test(s.how ?? ''), 'after some seconds it is gone'); assert.equal(of(await b.said(), rule).length, 1); await b.close();
});
// (After F5 the same line stands there at once: node tools/dry.mjs a1s3 --goals --reload.)
