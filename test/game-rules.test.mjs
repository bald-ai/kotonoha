import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { WordSet, newSet, guessTries } = await load('src/game/sets.ts');
const { Hollows, newHollow } = await load('src/game/hollows.ts');
const { Ladder } = await load('src/game/ladder.ts');
const { CLIMB, climbOf, nextPlace, opensAct, placeDef } = await load('src/game/climb.ts');
const { ROAD, SPINE } = await load('src/lang/index.ts');

const TAGS = [{ id: 'hill', is: ['山'] }, { id: 'brook', is: ['川'] }, { id: 'tree', is: ['木'] }];
const glyph = (l) => l.replace(/^\*/, '').replace(/#\d+$/, '');

test('every leaf is answered as soon as it hangs: a right one stays, a wrong one can go', () => {
  const s = new WordSet(TAGS, glyph, newSet()); s.each = true;
  s.put('hill', '川'); assert.equal(s.answer('hill'), false); assert.equal(s.save.misses, 1);
  assert.equal(s.take('hill'), '川'); assert.equal(s.leafOn('hill'), null);
  s.put('hill', '山'); assert.equal(s.answer('hill'), true); s.gave('hill');
  assert.equal(s.take('hill'), null, 'a right leaf is not taken down any more'); assert.equal(s.complete, false);
  assert.deepEqual(s.put('brook', '山'), { from: null, out: null }, 'the same sign for another tag: the right one stays where it is'); assert.equal(s.answer('brook'), false); s.take('brook');
  const half = new WordSet(TAGS, glyph, structuredClone(s.save)); half.each = true; // closed in the middle
  assert.equal(half.isRight('hill'), true); assert.equal(half.hasGiven('hill'), true); assert.equal(half.done, false);
  half.put('brook', '川'); half.answer('brook'); half.put('tree', '木'); half.answer('tree'); assert.equal(half.complete, true);
  half.finish(); const film = new WordSet(TAGS, glyph, structuredClone(half.save)); assert.equal(film.done, false, 'closed in the finale: it runs once more'); assert.equal(film.complete, true);
  half.told(); assert.equal(new WordSet(TAGS, glyph, structuredClone(half.save)).done, true); assert.equal(half.save.tries, 5); assert.equal(half.save.misses, 2);
});
test('a half-full set of an older version: right leaves count, wrong ones can go', () => {
  const s = new WordSet(TAGS, glyph, { on: { hill: '山', brook: '木' }, misses: 0, done: false, tries: 0 }); s.each = true;
  assert.equal(s.isRight('hill'), true); assert.equal(s.isRight('brook'), false); assert.equal(s.take('brook'), '木'); assert.equal(s.take('hill'), null);
  const full = new WordSet(TAGS, glyph, { on: { hill: '川', brook: '山', tree: '木' }, misses: 2, done: false, tries: 2, last: '川|山|木' }); full.each = true; assert.equal(full.complete, false); assert.equal(full.take('hill'), '川');
});
test('a place that reads its whole set by itself: judged together, nothing said until the third miss', () => {
  const s = new WordSet(TAGS, glyph, newSet());
  s.put('hill', '川'); s.put('brook', '山');
  assert.equal(s.full, false);
  s.put('tree', '木');
  assert.equal(s.full, true);
  assert.deepEqual(s.judge(), { right: false, misses: 1, drop: null });
  assert.deepEqual(s.judge(), { right: false, misses: 2, drop: null });
  assert.deepEqual(s.judge(), { right: false, misses: 3, drop: 'hill' });
  const r = s.put('hill', '山');
  assert.deepEqual(r, { from: 'brook', out: '川' }, 'the leaf moves over, the old one goes back into the bag');
  assert.equal(s.full, false);
  s.put('brook', '川');
  assert.deepEqual(s.judge(), { right: true });
  assert.equal(s.take('hill'), null, 'a solved set is closed');
  assert.equal(s.save.tries, 4);
});
test('known leaves never run out; a save from an older version of the place still loads', () => {
  const s = new WordSet([{ id: 'a', is: ['木'] }, { id: 'b', is: ['木'] }], glyph, { on: { gone: '木', a: '*木' }, misses: 0, done: false, tries: 0 });
  assert.equal(s.leafOn('gone'), null);
  assert.deepEqual(s.put('b', '*木'), { from: null, out: null });
  assert.equal(s.leafOn('a'), '*木');
  assert.deepEqual(s.judge(), { right: true });
});
test('blind guessing is slow: numbers for the ledger', () => {
  let seed = 7; const rand = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000);
  const n4 = [...TAGS, { id: 'me', is: ['人'] }];
  const t3 = guessTries(TAGS, ['山', '川', '木'], 2000, rand), t4 = guessTries(n4, ['山', '川', '木', '人'], 2000, rand), t4x = guessTries(n4, ['山', '川', '木', '人', '大', '石'], 600, rand);
  assert.ok(t3 > 2.8 && t3 < 3.8, String(t3)); assert.ok(t4 > 5 && t4 < 10, String(t4)); assert.ok(t4x > t4, `${t4x} > ${t4}`);
});

test('inkstone: real characters only, order free unless the stone has an arrangement', () => {
  const h = new Hollows({ slots: 2 }, newHollow(2));
  h.put(0, '木'); assert.equal(h.result(), null); assert.ok(h.promising);
  h.put(1, '人'); assert.equal(h.result().char, '休'); assert.equal(h.result().first, true);
  h.made('休'); assert.equal(h.result().first, false);
  h.put(1, '火'); assert.equal(h.result(), null);
  const up = new Hollows({ slots: 2, layout: 'tb' }, newHollow(2));
  up.put(0, '日'); up.put(1, '木'); assert.equal(up.result().char, '杲');
  up.put(0, '木'); up.put(1, '日'); assert.equal(up.result().char, '杳');
  up.put(0, '木'); up.put(1, '木'); assert.equal(up.result(), null, '林 stands side by side, not on top');
});
test('the gate: a fixed frame with one opening', () => {
  const g = new Hollows({ slots: 1, fixed: ['門'], alone: [] }, newHollow(1));
  for (const [x, r] of [['口', '問'], ['耳', '聞'], ['日', '間'], ['月', '間'], ['木', '閑'], ['山', '閊'], ['人', '閃'], ['一', '閂']]) { g.put(0, x); assert.equal(g.result()?.char, r, x); }
  g.put(0, '水'); assert.equal(g.result(), null);
  const lamp = new Hollows({ slots: 1, alone: ['火'] }, newHollow(1));
  lamp.put(0, '火'); assert.equal(lamp.result().char, '火');
});
test('ugly combinations stay silent', () => {
  const h = new Hollows({ slots: 3 }, newHollow(3));
  h.put(0, '女'); h.put(1, '女'); h.put(2, '女'); assert.equal(h.result(), null);
});

test('hint ladder: nobody helps unasked, whoever is stuck gets one quiet sign, and the answer comes at her third question', () => {
  const l = new Ladder(2);
  const signs = []; for (let t = 0; t < 900; t++) { const s = l.tick(1); if (s) signs.push([t + 1, s]); }
  assert.deepEqual(signs, [[70, 'stuck']], 'one quiet line after 70 s, and never a hint by itself'); assert.equal(l.step, 0);
  assert.deepEqual([l.ask(), l.ask(), l.ask()], [1, 2, 3], 'where, what to think of, the answer');
  l.progress(); assert.equal(l.step, 0);
  assert.equal(l.ask(), 1); assert.equal(l.tick(1), 0); assert.equal(l.ask(), 2); assert.equal(l.ask(), 3);
  l.progress(); l.idle = 69; l.busy(); assert.equal(l.tick(1), 0, 'trying something buys time');
  l.progress(); let again = 0; for (let t = 1; t < 200 && !again; t++) if (l.tick(1)) again = t; assert.equal(again, 70, 'after something useful it counts from the start');
  const lost = new Ladder(2); let first = 0; for (let t = 1; t < 60 && !first; t++) if (lost.tick(1, 0)) first = t; assert.equal(first, 45, 'whoever has not clicked anything at all gets it after 45 s');
  const plays = new Ladder(2); first = 0; for (let t = 1; t < 90 && !first; t++) if (plays.tick(1, Math.floor(t / 20))) first = t; assert.equal(first, 70, 'whoever tries things is left alone for 70 s');
  const tries = new Ladder(2); first = 0; for (let t = 1; t < 400 && !first; t++) { if (tries.tick(1, t)) first = t; if (t % 5 === 0) tries.busy(12); } assert.ok(first > 70 && first <= 131, `whoever tries something every five seconds is stuck after two minutes, not after ten (${first})`);
  const shy = new Ladder(1), talks = new Ladder(3); const a = [], b = []; for (let t = 1; t < 900; t++) { const x = shy.tick(1), y = talks.tick(1); if (x) a.push([t, x]); if (y) b.push([t, y]); }
  assert.deepEqual(a, [[140, 'stuck']], '"a little" waits twice as long'); assert.deepEqual(b, [[20, 1], [35, 2], [50, 3]], '"it cannot keep a secret" does what it says');
});

test('the climb: one table in story order, missing places are skipped', () => {
  assert.deepEqual(CLIMB.map((p) => p.place), [...ROAD]); // detours: test/game-forks.test.mjs
  assert.equal(new Set(CLIMB.map((p) => p.id)).size, CLIMB.length);
  assert.deepEqual(CLIMB.filter((p) => p.spine).map((p) => p.place), [...SPINE]);
  const have = ['a1s1', 'a1s3', 'a2s1'];
  assert.deepEqual(climbOf(have).map((p) => p.id), have);
  assert.equal(nextPlace('a1s1', have).id, 'a1s3');
  assert.equal(nextPlace('a2s1', have), null);
  assert.equal(opensAct(placeDef('a2s1'), placeDef('a1s3')), true);
  assert.equal(opensAct(placeDef('a1s3'), placeDef('a1s1')), false);
});
test('a reload in the middle: a full set is read again, a refused one is not, the show repeats until it was seen to the end', () => {
  const tags = [{ id: 'a', is: ['山'] }, { id: 'b', is: ['川'] }], save = newSet(), glyph = (l) => l;
  let s = new WordSet(tags, glyph, save);
  s.put('a', '山'); assert.equal(s.unread, false, 'not full yet');
  s.put('b', '川'); assert.equal(s.unread, true, 'the wind has not come yet');
  assert.equal(s.judge().right, true); assert.equal(s.done, true);
  s = new WordSet(tags, glyph, structuredClone(save)); // F5 while the colours were running
  assert.equal(s.done, false); assert.equal(s.unread, true);
  assert.equal(s.judge().right, true); s.told();
  s = new WordSet(tags, glyph, structuredClone(s.save)); assert.equal(s.done, true);
  const other = new WordSet(tags, glyph, newSet());
  other.put('a', '川'); other.put('b', '山'); assert.equal(other.judge().right, false);
  const again = new WordSet(tags, glyph, structuredClone(other.save));
  assert.equal(again.unread, false, 'refused already: no second miss for the same thing');
  again.put('a', '山'); assert.equal(again.unread, false, 'moved away from b: one tag is empty'); again.put('b', '川'); assert.equal(again.unread, true);
});
