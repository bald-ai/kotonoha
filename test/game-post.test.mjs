// What the game remembers of the letter she writes at the end (src/game/post.ts), and that it survives "Walk up again".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './_load.mjs';
globalThis.localStorage ??= { m: new Map(), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } }; globalThis.location ??= { hash: '' };
const { post, dayOf } = await load('src/game/post.ts');
test('day, words and strokes are kept, rounded', () => {
  assert.equal(post.d.sent, ''); post.sent(['月', 'きれい'], [[0.123456, 0.5, 0.013], [0.2, 0.3, 0.01]], '2026-12-25');
  assert.equal(post.d.sent, '2026-12-25'); assert.deepEqual(post.d.said, ['月', 'きれい']); assert.deepEqual(post.d.sheet, [[0.1235, 0.5, 0.013], [0.2, 0.3, 0.01]]); assert.deepEqual(post.d.seen, []);
});
test('a sheet that is too large is thinned out, day and words are kept', () => { post.sent(['好き'], [new Array(12000).fill(0.5)], '2026-12-26'); assert.equal(post.d.sheet.length, 1); assert.ok(post.d.sheet[0].length > 3000 && post.d.sheet[0].length <= 9003); assert.equal(post.d.sent, '2026-12-26'); assert.deepEqual(post.d.said, ['好き']); });
test('the day is her own calendar day', () => { assert.equal(dayOf(new Date(2026, 11, 25, 23, 59)), '2026-12-25'); assert.equal(dayOf(new Date(2027, 0, 3, 0, 1)), '2027-01-03'); });
test('"Walk up again" does not forget it', () => { assert.match(fs.readFileSync(new URL('../src/game/game.ts', import.meta.url), 'utf8'), /const KEEP = \[[^\]]*'post'/); });
