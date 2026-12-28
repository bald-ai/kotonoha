// II-1, the ferry: a staircase. One light and one board, two lights and two signs, then the first real questions: each has an answer that can be thought out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { LAND, ROUND, STOP, WAY } = await load('src/scenes/a2s1.plan.ts'), { toBeatRomaji } = await load('src/lang/index.ts');
const beats = (w) => toBeatRomaji(w).split('-'), BOARD = { ...Object.fromEntries(Object.entries(LAND).map(([id, l]) => [id, l.word])), kame: 'かめ' };
/** What she knows when the first of the four asks: the two boards on the pier gave her three signs. */
const KNOWN = { か: 'ka', わ: 'wa', き: 'ki' };
/** Can this word stand on that board? One sign has one sound, one sound has one sign. That is all the ear can say. */
const fits = (word, board, known) => { const s = beats(word), back = Object.fromEntries(Object.entries(known).map(([a, b]) => [b, a])); return s.length === board.length && [...board].every((c, i) => (known[c] ?? s[i]) === s[i] && (back[s[i]] ?? c) === c); };
/** Every question: the word, the boards that wait then, and which of them sound right. */
const questions = () => { const known = { ...KNOWN }, wait = [], out = []; for (const r of ROUND) { wait.push(...r.wakes.filter((b) => !wait.includes(b))); const word = BOARD[r.board]; out.push({ id: r.id, word, wait: [...wait], ok: wait.filter((b) => fits(word, BOARD[b], known)) }); [...word].forEach((c, i) => { known[c] = beats(word)[i]; }); wait.splice(wait.indexOf(r.board), 1); } return out; };

test('six landings, and none of them says what another one says', () => { const l = Object.values(BOARD); assert.equal(l.length, 6); assert.equal(new Set(l).size, 6); });
test('two or three boards wait at every question, never more, and the right one is always among them', () => {
  for (const q of questions()) { assert.ok(q.wait.length >= 2 && q.wait.length <= 3, `${q.id}: ${q.wait}`); assert.ok(q.wait.includes(ROUND.find((r) => r.id === q.id).board), q.id); assert.equal(new Set(q.wait).size, q.wait.length); }
});
test('what the ear says: one answer, then two (and seven crabs round one of them), then one, then one', () => {
  assert.deepEqual(questions().map((q) => [q.id, q.ok]), [['kachi', ['raft']], ['crab', ['crab', 'kame']], ['gama', ['garden']], ['frogs', ['moon']]]);
});
test('the first of them has a sound she knows: the same sound is always the same sign', () => { const w = BOARD[ROUND[0].board]; assert.equal([...w].filter((c) => KNOWN[c]).length, 1, w); for (const b of ROUND[0].wakes) if (b !== ROUND[0].board) assert.ok([...BOARD[b]].some((c) => KNOWN[c]), 'the other board has a known sound, too: it can be told apart'); });
test('after the four of them she can read the logs by herself', () => { const known = { ...KNOWN }; for (const r of ROUND) [...BOARD[r.board]].forEach((c, i) => { known[c] = beats(BOARD[r.board])[i]; }); assert.deepEqual([...BOARD.wani].map((c) => known[c]), ['wa', 'ni']); });
test('the ferry ends every ride where a loaded game would put it', () => { ROUND.forEach((r, i) => { const w = WAY[r.board], [x, z] = w[w.length - 1]; assert.ok(Math.hypot(x - STOP[i][0], z - STOP[i][1]) < 0.01, r.board); }); });
