// Hide and seek in the bamboo: thirty evenings are dealt, and every one of them has to be fair.
import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './_load.mjs';

const R = await load('src/scenes/a2d.rounds.ts'), L = await load('src/lang/bamboo.ts'), P = await load('src/scenes/a2d.plan.ts');
const of = new Map(L.HIDEOUTS.map((h) => [h.id, h])), deals = [];
for (let seed = 1; seed <= 12; seed++) { let last = []; for (let n = 1; n <= 30; n++) { const r = R.round(n, seed + n, last); deals.push(r); last = r.things.map((t) => t.id); } }

test('twelve different things, and the promised number of them is somebody else', () => {
  for (const r of deals) { assert.equal(r.things.length, R.COUNT); assert.equal(new Set(r.things.map((t) => t.id)).size, R.COUNT); assert.equal(r.things.filter((t) => t.trick).length, R.falseIn(r.n), `round ${r.n}`); }
});
test('what is real says its name, and what is false says something else', () => {
  for (const r of deals) for (const t of r.things) { if (!t.trick || t.trick === 'note') assert.equal(t.says, t.kana); else assert.notEqual(t.says, t.kana); }
});
test('taking the た out gives the name back; nothing real has a た', () => {
  for (const r of deals) for (const t of r.things) { if (t.trick === 'ta') assert.equal(t.says.replace('た', ''), t.kana); else if (!t.trick) assert.ok(!t.says.includes('た'), t.says); }
});
test('a wrong name is wrong in every sense, and the thing it belongs to is not standing there', () => {
  for (const r of deals) for (const t of r.things) if (t.trick === 'wrong') { assert.ok(L.mayWear(t.says, of.get(t.id)), `${t.says} on ${t.id}`); assert.ok(!r.things.some((x) => x !== t && x.kana === t.says), t.says); }
});
test('every note names a thing that is there, and no two notes the same', () => {
  for (const r of deals) { assert.equal(r.notes.length, r.things.filter((t) => t.trick === 'note').length); assert.equal(new Set(r.notes).size, r.notes.length); for (const n of r.notes) assert.ok(r.things.some((t) => t.note === n && n.startsWith(`${t.kana}の `)), n); }
});
test('no evening is like the one before', () => {
  for (let i = 1; i < deals.length; i++) if (deals[i].n === deals[i - 1].n + 1) { const a = new Set(deals[i - 1].things.map((t) => t.id)); assert.ok(deals[i].things.filter((t) => a.has(t.id)).length <= 7, `round ${deals[i].n}`); }
});
test('twenty-one seats: he is the small one in the middle, and nobody sits on anybody', () => {
  assert.equal(P.SEATS.length, 21); P.SEATS.forEach((a, i) => P.SEATS.forEach((b, j) => { if (i < j) assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.8, `${i} and ${j}`); }));
});
