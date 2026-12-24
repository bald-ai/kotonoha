// One Cat, Flat (a3c): the counting, without a picture.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './_load.mjs';
const { FIRST, LATER, RULE, SHELVED, evening, lost, right, missing, NEW_AFTER, CALL, formOf, PLAIN } = await load('src/scenes/a3c.count.ts');
const { LOST_THINGS } = await load('src/lang/counting.ts');

test('every stamp does something, and no two do the same', () => {
  const all = [...FIRST, ...LATER], seen = new Set(all.map((s) => JSON.stringify(RULE[s])));
  assert.equal(seen.size, all.length); for (const s of all) { assert.notDeepEqual(RULE[s], PLAIN); assert.ok(CALL[s]); } assert.deepEqual(formOf(null), PLAIN);
});
test('what the clerk counted long ago is right, and every thing on a shelf has a right answer', () => {
  for (const t of SHELVED) { assert.ok(lost(t.id).right.length); if (t.was) assert.ok(right(t.id, t.was), `${t.id} ${t.was}`); }
  assert.equal(new Set(SHELVED.map((t) => t.id)).size, SHELVED.length);
});
test('an evening at the chute: all forty things, never one whose stamp has not come yet', () => {
  for (let seed = 1; seed < 400; seed++) {
    const e = evening(seed); assert.equal(e.length, LOST_THINGS.length); assert.equal(new Set(e).size, e.length);
    e.forEach((id, i) => { const have = [...FIRST, ...LATER.filter((_, k) => i >= NEW_AFTER[k])]; assert.equal(missing(id, have), null, `seed ${seed}, thing ${i}: ${id}`); });
    NEW_AFTER.forEach((n, k) => assert.equal(lost(e[n]).right[0], LATER[k]));
  }
});
