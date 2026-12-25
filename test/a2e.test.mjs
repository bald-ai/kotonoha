// The valley under glass (src/scenes/a2e.valley.ts): it can go on for ever, whatever she pours in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const V = await load('src/scenes/a2e.valley.ts');
const every = (v) => JSON.stringify(V.load(V.save(v)));

test('a2e valley: from every state that can be reached there are two or three wishes, and one jar grants each of them', () => {
  const seen = new Map(), todo = [V.fresh()], key = (v) => V.save({ ...v, given: Math.min(v.given, 13) }); seen.set(key(todo[0]), 1);
  while (todo.length) {
    const v = todo.pop();
    for (const has of [() => true, (s) => s !== '風' && s !== '花']) { const w = V.wishes(v, has); assert.ok(w.length >= 2 && w.length <= 3, `${V.save(v)}: ${w}`); assert.equal(new Set(w).size, w.length); for (const x of w) { const c = { ...v }; assert.ok(V.pour(c, V.GRANTS[x], has).includes(x)); assert.equal(c.given, v.given + 1); } }
    if (seen.size > 40000) break;
    for (const j of V.JARS) { const c = { ...v, given: Math.min(v.given, 13) }; V.pour(c, j); c.given = Math.min(c.given, 13); const k = key(c); if (!seen.has(k)) { seen.set(k, 1); todo.push(c); } }
  }
  assert.ok(seen.size > 500);
});
test('a2e valley: order counts', () => {
  const a = V.fresh(); V.pour(a, '雨'); V.pour(a, '日'); assert.equal(a.field, 2); const b = V.fresh(); V.pour(b, '日'); V.pour(b, '雨'); assert.equal(b.field, 1);
  V.pour(a, '雨'); assert.ok(V.pour(a, '日').includes('gold')); assert.ok(V.pour(a, '日').includes('harvest'));
});
test('a2e valley: snow, moon and blossom together, two moons, and a house that swims', () => {
  const v = V.fresh(); V.pour(v, '雪'); V.pour(v, '花'); assert.ok(V.pour(v, '月').includes('three'));
  const w = V.fresh(); assert.ok(V.pour(w, '雫').includes('float')); assert.ok(V.pour(w, '月').includes('twomoons'));
});
test('a2e valley: when she comes back it is winter, then spring, and they have built something', () => { const v = V.fresh(); const w = V.later(v, 3); assert.equal(w.snow, 2); assert.equal(V.built(w), 1); const s = V.later(w, 4); assert.equal(s.tree, 2); assert.equal(s.snow, 0); for (const x of [w, s]) { assert.ok(V.wishes(x, () => true).length >= 2); assert.deepEqual(V.load(V.save(x)), x); } });
test('a2e valley: what is saved is what comes back', () => { const v = V.fresh(); for (const j of [...V.JARS, ...V.JARS]) { V.pour(v, j); assert.equal(every(v), JSON.stringify(v)); } assert.deepEqual(V.load(''), V.fresh()); assert.deepEqual(V.load('x,y'), V.fresh()); });
