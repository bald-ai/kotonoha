// The garden of four seasons: every reachable state is walked, and from every one the end can be reached.
import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './_load.mjs';

const M = await load('src/scenes/a4s1.model.ts'), D = await load('src/scenes/a4s1.data.ts');
const seen = new Map([[M.key(M.start()), M.start()]]), back = new Map(), goals = [], from = new Map();
for (const [k, s] of seen) { if (M.goal(s)) goals.push(k); for (const m of M.moves(s)) { const n = M.apply(s, m), nk = M.key(n); if (!seen.has(nk)) { seen.set(nk, n); from.set(nk, [k, m]); } if (!back.has(nk)) back.set(nk, []); back.get(nk).push(k); } }

test('as many states as the design counted, and no dead end', () => {
  const ok = new Set(goals), todo = [...goals];
  while (todo.length) for (const p of back.get(todo.pop()) ?? []) if (!ok.has(p)) { ok.add(p); todo.push(p); }
  assert.equal(seen.size, 1109); assert.equal(goals.length, 4); assert.equal(seen.size - ok.size, 0);
});
test('the shortest way is 18 moves', () => { let n = 0; for (let k = goals[0]; from.has(k); k = from.get(k)[0]) n++; assert.equal(n, 18); });
test('the ice never melts under her: whoever stands on the islet or the west bank has a way back', () => {
  for (const s of seen.values()) if (s.at === 'I' || (s.at === 'W')) assert.ok(M.ways(s).some(([a, b]) => a === s.at || b === s.at), M.key(s));
});
test('the fox always has something useful to say, and it leads on', () => {
  for (const s of seen.values()) if (!M.goal(s)) assert.ok(M.need(s));
});
test('the trees stand where the rule of the nearest dressed tree says they do', () => {
  for (const q of 'SEWN') { const d = [...'SEWN'].map((z) => [Math.hypot(D.AT[q][0] - D.AT[z][0], D.AT[q][2] - D.AT[z][2]), z]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(''); assert.equal(d, D.NEAR[q]); }
});
test('what the stone writes', () => {
  assert.equal(M.sentence({ S: '冬', E: '', W: '', N: '' }), '今は 冬です。'); assert.equal(M.sentence({ S: '冬', E: '春', W: '', N: '' }), '春も 冬も ある。'); assert.equal(M.sentence({ S: '冬', E: '秋', W: '春', N: '夏' }), '春も 夏も 秋も 冬も ある。');
});
