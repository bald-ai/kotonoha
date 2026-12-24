import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const M = await load('src/scenes/a4s2.model.ts');
const { steleText, carve, STELE_TILES } = await load('src/lang/steles.ts');
const all = []; let proof = null; const every = () => (proof ??= M.prove(M.start(), (s) => { all.push(s); })); // one walk over every state for all tests
// Every state is always visited. Taking each move back is tried in every 8th state, so that landing stays quick; EVERY=1 node --test test/a4s2.test.mjs tries all.
const STEP = process.env.EVERY ? 1 : 8;
const run = (list, s = M.start()) => { for (const op of list) { const n = M.apply(s, op); assert.ok(n, `cannot do ${op} in ${M.keyOf(s)}`); s = n; } return s; };

test(`every reachable state: no dead end, everything can be taken back on the spot${STEP > 1 ? ' (every 8th state)' : ''}, every sentence is Japanese`, () => {
  let bad = 0, n = 0; const seen = new Set();
  const p = every(); all.forEach((s, i) => {
    for (const st of ['A', 'B', 'C', 'W', 'M', 'L', 'T']) { const l = M.line(s, st); if (l.every((x) => x.text)) seen.add(l.map((x) => x.id.replace('p.', '').replace('hi.sun', 'hi')).join(' ')); }
    if (i % STEP === 0) for (const op of M.ops(s)) {
      if (op === 'bell' || op === 'shake') continue;                      // the bell has its own way back, a gift stays a gift
      const t = M.apply(s, op); if (t.k !== s.k) continue;
      const was = s[op[0]], undo = op === 'cross' || op === 'roll' ? op : op[1] === '-' ? `${op[0]}+${was}` : was ? `${op[0]}+${was}` : `${op[0]}-`, u = M.apply(t, undo);
      n++; if (!u || M.keyOf({ ...u, warm: 0 }) !== M.keyOf({ ...s, warm: 0 })) bad++; // (the stone cools down while she is away: that is all that may differ)
    }
  });
  console.log(JSON.stringify(p), `${n} moves tried and taken back`);
  assert.equal(p.deadEnds, 0); assert.ok(p.goals > 0); assert.equal(bad, 0);
  assert.equal(seen.size, 20 + 6 + 6);
  for (const x of seen) { const ids = x.split(' '); for (const i of ids) assert.ok(STELE_TILES.has(i), i); const r = carve(ids); assert.ok(r.ok ?? r.scene, `${steleText(ids)}: ${JSON.stringify(r)}`); }
});
test('the fox always knows a next step, and following it always ends in the morning', () => {
  const left = new Map(); let most = 0, from = '';
  const walk = (s0) => { const trail = []; let s = s0, k = M.keyOf(s), n = 0; for (;;) { if (left.has(k)) { n = left.get(k); break; } const op = M.advice(s); if (!op) { n = 0; left.set(k, 0); break; } trail.push(k); if (trail.length > 60) throw new Error(`goes round in circles from ${M.keyOf(s0)}: ${trail.slice(-6).join('  ')}`); const t = M.apply(s, op); assert.ok(t, `advice ${op} is impossible in ${k}`); s = t; k = M.keyOf(s); } for (const q of trail.reverse()) left.set(q, ++n); return n; };
  every(); all.forEach((s) => { const n = walk(s); if (n > most) { most = n; from = M.keyOf(s); } });
  console.log(`longest way home ${most} moves, from ${from}; from the start ${left.get(M.keyOf(M.start()))}`);
  assert.ok(most < 40);
});
test('the way through, as the story tells it', () => {
  let s = run(['A-', 'C-', 'C+小', 'cross', 'B-']); assert.equal(M.sizeOf(s), 'normal'); assert.equal(s.k, 0);
  s = run(['cross', 'A+大'], s); assert.equal(s.k, 1); assert.ok(s.how.includes('高'));
  s = run(['A-'], s); assert.equal(s.k, 2); assert.equal(s.where, '中');
  s = run(['cross', 'M-', 'M+高'], s); assert.equal(s.at, 'top'); assert.equal(M.sunStone(s), false, 'the moon sits on the last stone');
  s = run(['M-', 'L-', 'L+中', 'M+高'], s); assert.equal(M.sunStone(s), true); assert.equal(M.sunUp(s), false);
  const a = run(['T-', 'T+上'], s); assert.equal(M.sunUp(a), true); assert.equal(M.goal(a), false);
  assert.equal(M.goal(run(['C+大'], a)), true, 'from the summit, over the whole country'); assert.ok(!M.reach(s).includes('C'), 'but not by night');
  const b = run(['M-', 'C-', 'C+大', 'M+高'], a); assert.equal(M.goal(b), true, 'or on foot'); assert.equal(M.sentence(b, 'M'), '山は 高い。'); assert.equal(M.sentence(b, 'C'), '川は 大きい。');
  const r = run(['roll'], s); assert.equal(M.sunUp(r), true, 'the same words the other way round'); assert.equal(M.sentence(r, 'T'), '日の 下に 山が ある。');
});
test('small ones cannot cross a street of water, the giant reaches only his own stone, the bell brings the words home', () => {
  assert.equal(M.apply(run(['C-']), 'cross'), null); assert.equal(M.apply(M.start(), 'cross'), null);
  let s = run(['A-', 'C-', 'C+小', 'cross', 'B-', 'C-', 'B+大']); assert.deepEqual([...M.reach(s)], ['B']);
  s = run(['B-', 'shake', 'L-', 'N-', 'N+木', 'L+上', 'M-', 'B+低', 'bell'], s); assert.equal(s.B, ''); assert.equal(s.M, '低'); assert.equal(s.N, '山'); assert.equal(s.L, '上'); assert.equal(s.thing, '木');
});
