// Hide and seek in the bamboo: thirty evenings are dealt, and every one of them has to be fair.
import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './_load.mjs';

const R = await load('src/scenes/a2d.rounds.ts'), L = await load('src/lang/bamboo.ts'), P = await load('src/scenes/a2d.plan.ts');
const of = new Map(L.HIDEOUTS.map((h) => [h.id, h])), deals = [];
for (let seed = 1; seed <= 24; seed++) { let last = []; const seen = new Set(); for (let n = 1; n <= 30; n++) { const r = R.round(n, seed + n, last, seen); deals.push(Object.assign(r, { seen: new Set(seen) })); last = r.things.map((t) => t.id); for (const id of R.honest(r)) seen.add(id); } }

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
  for (let i = 1; i < deals.length; i++) if (deals[i].n === deals[i - 1].n + 1) { const a = new Set(deals[i - 1].things.map((t) => t.id)); assert.ok(deals[i].things.filter((t) => a.has(t.id)).length <= 8, `round ${deals[i].n}: ${deals[i].things.filter((t) => a.has(t.id)).length} again`); }
});
test('nobody is asked about a name she has never seen: a false name hangs only on what has stood there honestly, and is borrowed from somebody she knows', () => {
  const by = new Map(L.HIDEOUTS.map((h) => [h.kana, h.id]));
  for (const r of deals) for (const t of r.things) if (t.trick === 'wrong' || t.trick === 'drops') { assert.ok(r.seen.has(t.id), `round ${r.n}: ${t.says} on ${t.id}, never seen`); if (t.trick === 'wrong') assert.ok(r.seen.has(by.get(t.says)), `round ${r.n}: ${t.says} belongs to somebody she does not know`); }
});
test('she reads whole notes in the fourth round, and after the sixth all twenty have been found', () => {
  assert.equal(R.kindOf(4), 'note'); let n = 0; for (let i = 1; i <= 6; i++) n += R.falseIn(i); assert.equal(n, 20); for (const r of deals) if (r.n > 5) assert.ok(r.notes.length >= 1, `round ${r.n}`);
});
test('no heap of eggs, no loose horn, and nobody stares in the first four rounds', () => {
  for (const r of deals) for (const t of r.things) { assert.ok(!['cloud', 'cow'].includes(t.id)); if (r.n < 5) assert.ok(!['moon', 'chair', 'mushroom'].includes(t.id)); }
});
const W = await load('src/scenes/a2d.write.ts');
test('twenty-one bodies are a sign: everybody has a place in the square, no stroke is left out, nobody stands on another one\'s head', () => {
  for (const c of 'みつけた山木人犬月火川水日口大中竹カテジナアン') { const p = W.places(c, 21); assert.ok(p, c); assert.equal(p.length, 21, c); for (const [x, y] of p) assert.ok(x > 0 && x < 1 && y > 0 && y < 1, `${c} ${x} ${y}`); }
  for (const c of 'みつけ') assert.equal(W.places(c, 20).length, 20);
});
test('the hole in た lies in the middle of a stroke, not at its end, and he fits into it', () => {
  const p0 = W.places('た', 21), h = W.gapIn(p0), p = W.apart(p0, h), near = (i) => p.map((q, j) => (j === i ? 9 : Math.hypot(q[0] - p[i][0], q[1] - p[i][1]))).sort((a, b) => a - b); assert.ok(near(h)[0] > 0.11 && near(h)[1] < 0.24, String(near(h).slice(0, 3))); assert.equal(p.length, 21);
});
test('too many strokes, too few friends, or no sign at all: they know it before they try', () => {
  for (const c of '明森猫') { assert.equal(W.places(c, 21), null); assert.ok(W.places(c, 21, true).length > 0); } assert.equal(W.places('木', 5), null); assert.equal(W.places('竹', 11), null); assert.equal(W.places('\u2603', 21), null); assert.equal(W.places('\u2603', 21, true), null);
});
test('twenty-one seats: he is the small one in the middle, and nobody sits on anybody', () => {
  assert.equal(P.SEATS.length, 21); P.SEATS.forEach((a, i) => P.SEATS.forEach((b, j) => { if (i < j) assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.8, `${i} and ${j}`); }));
});
