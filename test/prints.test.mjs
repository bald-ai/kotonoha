// The prints of the notebook (src/ui/print): what a field asks for, and that every sheet can be finished with the blocks that lie beside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { SHEETS, state, left, finished, covered, fieldAt } = await load('src/ui/print/view.ts');
const strings = (await load('src/game/strings.data.ts')).STRINGS;

test('every sheet can be printed as it is written, with the blocks on the table', () => {
  assert.ok(SHEETS.length >= 8);
  for (const s of SHEETS) {
    const on = {}; for (const f of s.fields) { for (const b of f.want) assert.ok(s.blocks.includes(b), `${s.id}: ${f.id} wants ${b}, which is not on the table`); on[f.id] = [...f.want].reverse(); }
    assert.ok(finished(s, on), s.id); assert.ok(covered(s, on)); assert.ok(s.blocks.length >= new Set(s.fields.flatMap((f) => f.want)).size + 1, `${s.id}: no block too many, so nothing to choose`);
    assert.ok(strings[`prt.t.${s.id}`] && strings[`prt.d.${s.id}`], `${s.id} has a title and a last line`);
  }
});
test('every sign can be pressed where it stands', () => { for (const s of SHEETS) for (const f of s.fields) assert.equal(fieldAt(s, ...f.at), f.id, `${s.id}: ${f.sign}`); });
test('every field has a piece of the picture', () => { for (const s of SHEETS) for (const f of s.fields) assert.ok(s.pieces.some((p) => p.f === f.id && p.right), `${s.id}: ${f.id}`); for (const s of SHEETS) for (const p of s.pieces) if (p.f) assert.ok(s.fields.some((f) => f.id === p.f), `${s.id}: a piece belongs to ${p.f}`); });
test('signs made of two are read piece by piece', () => {
  const wood = { sign: '森', want: ['木', '木', '木'], id: 'x', at: [0, 0] }; let q = state(wood, ['木']); assert.equal(q.k, 1); assert.equal(q.ok, false); assert.equal(q.other, false); assert.equal(left(wood, q.rest), '林'); q = state(wood, ['木', '木']); assert.equal(left(wood, q.rest), '木');
  assert.equal(state(wood, ['木', '火']).other, true); assert.equal(state(wood, ['木', '木', '木', '木']).other, true); assert.equal(left(wood, state(wood, undefined).rest), '森');
});
test('every block has its name and its remark', () => { for (const s of SHEETS) for (const b of s.blocks) { const n = { 山: 'mountain', 川: 'river', 木: 'tree', 日: 'sun', 月: 'moon', 火: 'fire', 人: 'person', 石: 'stone', 花: 'flower', 雪: 'snow', 夜: 'night', 鳥: 'bird', 雨: 'rain', 紙: 'paper', 手: 'hand' }[b] ?? b; assert.ok(strings[`prt.b.${n}`] && strings[`prt.g.${n}`], b); } });
test('only what she can read: every sign of a sheet is among its needs, or put together from them', () => { for (const s of SHEETS) { if (s.needs.includes('!done')) continue; for (const f of s.fields) assert.ok(s.needs.includes(f.sign) || [...f.sign].every((c) => s.needs.includes(c)), `${s.id}: ${f.sign}`); } });
test('when a sheet comes, what a second pull writes, and what is remembered', async () => {
  const { ready, more, written, other, press, seal, again, hung, fresh, see, table, small, front } = await load('src/ui/print/prints.ts');
  const game = (known, climb = 'going') => ({ climb: () => climb, lookup: (t) => (known === '*' || known.includes(t) ? { state: 'known' } : null) }), ids = (g) => ready(g).map((s) => s.id);
  assert.deepEqual(ids(game([])), []); assert.equal(more(game([])), true);
  const needs = (id) => SHEETS.find((s) => s.id === id).needs;
  assert.deepEqual(ids(game(needs('morning'))), ['morning']);
  assert.deepEqual(ids(game(needs('lamps'))), ['lamps'], 'a sheet never waits for the ones before it');
  assert.equal(ids(game('*')).length, 7, 'the last one waits'); assert.ok(!ids(game('*')).includes('window'));
  assert.equal(ids(game('*', 'done')).length, 8, 'after the end it is there'); assert.equal(more(game('*', 'done')), false);

  const early = game([...needs('morning'), 'かわ', 'き']), s = SHEETS[0], signs = (g) => written(g, s).fields.map((f) => f.sign).join(' ');
  assert.equal(signs(early), '日 山 川 林 木 人'); assert.ok(fresh('morning')); see('morning'); assert.ok(!fresh('morning'));
  for (const f of written(early, s).fields) for (const b of f.want) press('morning', f.id, b);
  assert.equal(hung('morning'), null); seal(written(early, s)); assert.deepEqual(hung('morning').林, ['木', '木']);
  assert.ok(other(early, s), 'かわ and き are still to be read'); again('morning'); assert.deepEqual(table('morning'), {}); assert.ok(hung('morning'), 'the sealed one keeps hanging');
  assert.equal(signs(early), '日 山 かわ 林 き 人', 'only what she can read is written another way');
  // the first one is sealed; the second is printed all wrong and sealed: both stay (somebody lost her own print once)
  for (const f of written(early, s).fields) press('morning', f.id, '火'); seal(written(early, s)); assert.deepEqual(hung('morning').川, ['火']); assert.equal(small('morning').length, 1); assert.deepEqual(small('morning')[0].川, ['川']);
  front('morning', 0); assert.deepEqual(hung('morning').川, ['川']); assert.deepEqual(small('morning')[0].川, ['火']); seal(written(early, s)); assert.equal(small('morning').length, 1, 'the same print twice hangs once');
  assert.ok(!other(early, s), 'she has read everything there is'); assert.ok(other(game('*'), s), 'later there is more');
});
test('the seal waits for a sign that has only half of its blocks', () => { const s = SHEETS[0], on = Object.fromEntries(s.fields.map((f) => [f.id, [...f.want]])); assert.ok(covered(s, on)); on.林 = ['木']; assert.ok(!covered(s, on)); on.林 = ['火']; assert.ok(covered(s, on)); });
