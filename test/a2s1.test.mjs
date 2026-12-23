// II-1, the ferry: the first cipher of the game has exactly one answer, and thinking beats guessing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { LAND } = await load('src/scenes/a2s1.plan.ts'), { toBeatRomaji } = await load('src/lang/index.ts'), { WordSet, newSet, guessTries } = await load('src/game/sets.ts');
const beats = (w) => toBeatRomaji(w).split('-'), WORDS = ['つき', 'にわ', 'かに', 'かさ'], BOARDS = [...Object.values(LAND).map((l) => l.word), 'かめ'];
/** What she knows when the four of them wait on the pier: the first two boards gave her three signs. */
const KNOWN = { か: 'ka', わ: 'wa', き: 'ki' };

/** Every way to hang four strings on six boards. */
function* ways(n = WORDS.length, left = BOARDS) { if (!n) { yield []; return; } for (const b of left) for (const w of ways(n - 1, left.filter((x) => x !== b))) yield [b, ...w]; }
/** One sign has one sound, one sound has one sign. That is all the ear can say. */
const fits = (way) => { const s = { ...KNOWN }, back = Object.fromEntries(Object.entries(KNOWN).map(([a, b]) => [b, a])); return way.every((board, i) => { const sounds = beats(WORDS[i]); return sounds.length === board.length && [...board].every((c, k) => { if ((s[c] ?? sounds[k]) !== sounds[k] || (back[sounds[k]] ?? c) !== c) return false; s[c] = sounds[k]; back[sounds[k]] = c; return true; }); }); };

test('six boards are there, and none of them says what another one says', () => { assert.equal(BOARDS.length, 6); assert.equal(new Set(BOARDS).size, 6); for (const w of WORDS) assert.ok(BOARDS.includes(w), w); });
test('360 ways to hang them, two that sound right, one with a look at the umbrella stand', () => {
  const all = [...ways()], ok = all.filter(fits); assert.equal(all.length, 360); assert.equal(ok.length, 2);
  assert.deepEqual(ok.map((w) => w[3]).sort(), ['かさ', 'かめ']); assert.ok(ok.every((w) => w[0] === 'つき' && w[1] === 'にわ' && w[2] === 'かに'));
  assert.equal(ok.filter((w) => w[3] === 'かさ').length, 1, 'the empty stand on the pier has the same two signs as the raft');
});
test('without a single sign known the answer is still one of a few: the ear alone carries most of it', () => { const known = { ...KNOWN }; for (const k in KNOWN) delete KNOWN[k]; const n = [...ways()].filter(fits).length; Object.assign(KNOWN, known); assert.ok(n >= 2 && n <= 12, String(n)); });
test('a machine that only guesses needs three times as many trips as somebody who listens', () => { const n = guessTries(WORDS.map((w) => ({ id: w, is: [w] })), BOARDS, 300, (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })()); assert.ok(n >= 6, n.toFixed(1)); });
test('nobody points at a mistake before the third trip', () => {
  const s = new WordSet(WORDS.map((w) => ({ id: w, is: [w] })), (b) => b, newSet()); for (const [w, b] of [['つき', 'つき'], ['にわ', 'にわ'], ['かに', 'かに'], ['かさ', 'かめ']]) s.put(w, b);
  assert.deepEqual([1, 2, 3].map(() => s.judge().drop), [null, null, 'かさ']); s.put('かさ', 'かさ'); assert.equal(s.judge().right, true);
});
