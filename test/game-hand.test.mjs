// What a click on an empty place does with nothing in the hand: it never opens a close picture or a question without the leaf for it, one leaf in the hand goes there by itself, and
// letting go beside a place counts. Played without a browser in I-3 and I-4, from a fresh start (stage 6: a real player, and the judge, got stuck exactly there).
import test from 'node:test';
import assert from 'node:assert/strict';
import { player } from '../tools/dry.mjs';
import { errors } from '../tools/player.mjs';

const open = await player();
/** Clicks the place with empty hands; what the game asks then. */
const ask = async (b, id) => { const p = await b.spot(id); await b.tap(p.x, p.y); await b.step(2.6); const g = (await b.st()).game; return { asked: g.asked, looking: g.looking, lying: g.lying, on: g.sets.flatMap((s) => Object.entries(s.on).map(([t, l]) => `${s.id}/${t}=${l}`)) }; };
const places = async (b) => (await b.st()).items.filter((i) => /^(tag|ring):/.test(i.id) && !i.id.endsWith(':foot') && i.active).map((i) => i.id);

test('I-4 from a fresh start: no empty place without its leaf, and one leaf goes where it belongs by itself', { timeout: 240000 }, async () => {
  const b = await open('a1s4'); await b.do('wait 6'); assert.deepEqual(await places(b), [], 'nothing waits for a leaf that she cannot have yet');
  await b.do('use father'); await b.do('wait 4'); await b.do('take 女'); await b.settle();
  assert.deepEqual(await places(b), ['tag:family/mother']); assert.deepEqual((await b.st()).game.lying, ['女']);
  await ask(b, 'tag:family/mother'); await b.settle(); const a = (await b.st()).game; assert.equal(a.asked, null, 'no question stays: there is only one leaf, and it has flown there by itself'); assert.equal(a.sets.find((s) => s.id === 'family').on.mother, '女'); // (from the wide picture the flight ends three seconds after the click)
  await b.do('leave'); await b.do('use plough'); await b.do('until heavy'); await b.settle();
  const l = await places(b); if (l.includes('ring:scarf')) { const q = await ask(b, 'ring:scarf'); assert.equal(q.asked, null); assert.equal(q.looking, null); } // the strong leaf cannot be had yet: the picture shows where it comes from
  assert.deepEqual(errors(b), []); await b.close();
});
test('I-3 from a fresh start: every empty place answers a click with empty hands', { timeout: 240000 }, async () => {
  const b = await open('a1s3'); await b.do('wait 11'); const g = await ask(b, 'ring:guard'); assert.equal(g.asked, 'ring:guard'); assert.ok(g.lying.includes('木') && g.lying.length > 3, `the right one is not alone: ${g.lying}`);
  await b.dom('leaf:木'); await b.do('until rest'); await b.settle(90); await b.do('walk 0,-1.9'); const h = await ask(b, 'tag:hill/left'); assert.equal(h.asked, 'tag:hill/left'); assert.ok(h.lying.includes('火') && h.lying.includes('山'));
  await b.dom('leaf:火'); await b.settle(); assert.equal((await b.st()).game.sets.find((s) => s.id === 'hill').on.left, '火'); assert.deepEqual(errors(b), []); await b.close();
});
/** Presses there, pulls through the picture without letting go, and lets go here. */
const pull = async (b, from, to) => { const p = await b.spot(from), q = await b.spot(to); await b.trace([p.x, p.y, p.x + 8, p.y - 30, (p.x + q.x) / 2, (p.y + q.y) / 2, q.x, q.y]); };
test('a leaf pulled straight out of the world is in its place where it is let go (Tomas, 28 December), and falls into the row where nothing takes it', { timeout: 240000 }, async () => {
  const b = await open('a1s2'); await b.do('wait 6'); await b.settle(); const sky = (await places(b)).find((i) => i.startsWith('ring:')); assert.ok(sky, 'the sun has an empty place');
  const p = await b.spot('leaf:日'); await b.trace([p.x, p.y, p.x + 40, p.y + 8, p.x + 90, p.y + 10]); await b.step(0.6); let g = (await b.st()).game; assert.ok(g.lying.includes('日'), 'it lies in the row'); assert.equal(g.held ?? null, null);
  await b.close();
  const c = await open('a1s2'); await c.do('wait 6'); await c.settle(); await pull(c, 'leaf:日', sky); await c.settle(60); g = (await c.st()).game; assert.equal(g.held ?? null, null); assert.ok((await c.st()).flags?.['named.a1s2.日'] ?? (await c.call('knows', '日')), 'and it is day'); assert.deepEqual(errors(c), []); await c.close();
});
test('the right leaf let go on the thing itself, not on the golden place beside it, is in (Lukas, 28 December); while it is only held over it nothing says so', { timeout: 240000 }, async () => {
  const b = await open('a1s4'); await b.do('wait 6'); await b.do('use father'); await b.do('wait 4'); await b.do('take 女'); await b.settle();
  const p = await b.spot('mother'), q = (await b.st()).items.find((i) => i.id === 'tag:family/mother'); assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30, 'her place hangs beside her');
  await b.drag('女', () => b.spot('mother')); await b.settle(60); const g = (await b.st()).game; assert.equal(g.sets.find((s) => s.id === 'family').on.mother, '女'); assert.deepEqual(errors(b), []); await b.close();
});
