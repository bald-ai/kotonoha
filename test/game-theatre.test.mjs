// The Paper Theatre without a browser: every rule plays, every play ends in time and puts everybody back, a wrong row is shrugged off, cards melt as they should.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const T = await load('src/game/theatre/tool.ts');

/** Plays one row with the clock turned by hand; resolves with the seconds it took. */
async function run(tiles, { loves = false, night = true } = {}) {
  const r = T.play(tiles), s = new T.Show({}); s.loves = loves; s.out.night = () => night;
  const plan = r.ok ? T.planOf(r) : null, all = plan ? [...plan.agents, ...plan.objects, ...plan.mates, ...(plan.goal?.at ? [plan.goal.at] : [])] : [];
  s.cast(all.map((q, i) => ({ id: q.id, n: q.n, size: q.size, owner: q.owner, job: null, x: all.length === 1 ? 0 : -2.8 + (5.4 * i) / (all.length - 1) })), true);
  let over = false, err = null, t = 0; const act = plan ? () => T.ACTS[plan.verb](s, plan) : () => T.shrugOf(r.problem)(s, null);
  void s.perform(act).then(() => { over = true; }, (e) => { err = e; over = true; });
  for (; !over && t < 14; t += 1 / 20) { s.update(1 / 20); for (let k = 0; k < 4; k++) await Promise.resolve(); if (Math.round(t * 20) % 20 === 0) await new Promise((q) => setImmediate(q)); }
  if (err) throw err; for (const c of s.cuts.values()) for (const k of ['x', 'y', 'size', 'spin']) assert.ok(Number.isFinite(c[k]), `${tiles.join(' ')}: ${c.def.id}.${k}`);
  s.reset(); return { t, r, s };
}
const N = ['neko', 'sakana', 'tsuki', 'anata', 'obake', 'kuma', 'ringo', 'hako'];
const ROWS = [
  ...['taberu', 'miru', 'oikakeru', 'kaku'].flatMap((v) => N.map((a, i) => [a, 'ga', N[(i + 3) % N.length], 'o', v])),
  ...['noru', 'kakureru', 'hairu'].flatMap((v) => N.slice(0, 6).map((a, i) => [a, 'ga', N[(i + 1) % N.length], 'ni', v])),
  ...['odoru', 'neru', 'iru', 'aru', 'ookii', 'chiisai'].flatMap((v) => N.map((a) => [a, 'ga', v])),
  ...N.map((a, i) => [a, 'wa', N[(i + 2) % N.length], 'ga', 'suki']), ...N.slice(0, 5).map((a, i) => [a, 'wa', N[(i + 1) % N.length], 'desu']), ['neko', 'to', 'obake', 'ga', 'odoru'], ['neko', 'ga', 'sakana', 'ni', 'kasa', 'o', 'ageru'],
  ['neko', 'no', 'naka', 'ni', 'tsuki', 'ga', 'aru'], ['hako', 'no', 'naka', 'ni', 'obake', 'ga', 'iru'], ['kitsune', 'ga', 'hon', 'o', 'yomu'], ['taberu'], ['odoru'], ['tsuki', 'o', 'miru'], ['neko', 'to', 'sakana', 'o', 'taberu'], ['neko', 'to', 'sakana', 'ga', 'taberu'], ['neko', 'no', 'kasa', 'ga', 'odoru'],
];
test('every rule plays, in one to nine seconds', async () => { for (const row of ROWS) for (const night of [true, false]) { const { t, r } = await run(row, { night }); assert.ok(r.ok, `${row.join(' ')}: ${r.ok ? '' : r.hint}`); assert.ok(t > 0.9 && t < 9, `${row.join(' ')} took ${t.toFixed(1)} s`); } });
test('since the picture with the child the cat cannot eat the fish', async () => { const { s, t } = await run(['neko', 'ga', 'sakana', 'o', 'taberu'], { loves: true }); assert.ok(t < 9); assert.ok(s.make('sakana').visible, 'the fish is still there'); });
test('a row that is no sentence is shrugged off, never an error', async () => { for (const row of [[], ['neko'], ['neko', 'ga'], ['neko', 'ga', 'sakana', 'ga', 'taberu'], ['neko', 'ga', 'tori', 'o', 'noru'], ['neko', 'sakana', 'taberu'], ['neko', 'ga', 'sakana', 'ni', 'taberu']]) { const { r, t } = await run(row); assert.ok(!r.ok, row.join(' ')); assert.ok(t > 0.5 && t < 6, `${row.join(' ')} took ${t.toFixed(1)} s`); } });
test('every eater keeps a mark, for every actor there is', () => { for (const id of T.ACTORS) assert.ok(T.MARKS[id]?.pieces.length, id); });
test('cards beside each other melt, hours push each other off the beam', () => {
  assert.deepEqual(T.melt([null, '木', '木']), { at: 1, char: '林', from: [1, 2] }); assert.equal(T.melt(['人', '木', null])?.char, '休'); assert.equal(T.melt([null, '日', '月'])?.char, '明'); assert.equal(T.melt(['雪', '月', '花']), null); assert.deepEqual(T.melt(['木', null, '木']), { at: 1, char: '林', from: [0, 2] }); assert.deepEqual(T.melt(['月', '森', '日']), { at: 0, char: '明', from: [0, 2] });
  assert.deepEqual(T.pushed(['日', '森', null], '夜'), [0]); assert.deepEqual(T.pushed(['山', '森', null], '夜'), []); assert.equal(T.freeHook([null, null, null]), 1); assert.equal(T.freeHook([null, '木', null]), 2); assert.equal(T.freeHook(['a', 'b', 'c']), -1);
});
