// The Echo Pools: what the water answers. No pictures here, only that it always has an answer and always the right one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const W = await load('src/game/pool/words.ts'), { ECHO } = await load('src/lang/echo.ts'), { MODELS } = await load('src/game/pool/models/index.ts'), { buildModel, Thing } = await load('src/game/pool/thing.ts');
const never = () => 0, results = new Set(ECHO.flatMap((e) => e.results.map((r) => r.id)));

test('every entry of the table belongs to a word and has its paper', () => {
  for (const [id, w] of Object.entries(W.WAYS)) { assert.ok(results.has(id), `no word gives "${id}"`); for (const m of [w.model ?? []].flat()) assert.ok(MODELS[m], `${id}: no model ${m}`); if (w.two) assert.ok(MODELS[w.two]); assert.ok(w.model || w.hand || w.world, `${id} does nothing`); }
  const own = [...results].filter((r) => W.WAYS[r]).length; assert.ok(own >= 100, `only ${own} results have a show of their own`);
});
test('homophones come in turn, and the picture settles it', () => {
  const ask = (t, leaf = null, n = 0) => { const r = W.reply(t, leaf, () => n); return r.kind === 'answer' ? r.result.id : r.kind; };
  assert.equal(ask('あめ'), 'candy'); assert.equal(ask('あめ', null, 1), 'candy'); assert.equal(ask('あめ', '雨'), 'rain');
  assert.deepEqual([0, 1, 2].map((n) => ask('かみ', null, n)), ['hair', 'god', 'hair']); assert.equal(ask('かみ', '紙'), 'paper');
  assert.deepEqual([0, 1].map((n) => ask('はし', null, n)), ['chopsticks', 'edge']); assert.equal(ask('はし', '橋'), 'bridge');
  assert.equal(ask('はな'), 'nose'); assert.equal(ask('はな', '花'), 'flower'); assert.equal(ask('かさ'), 'umbrella'); assert.equal(ask('て'), 'hand');
});
test('half a picture is half right', () => { const r = W.reply('はし', '木', never); assert.equal(r.kind, 'answer'); assert.ok(r.stoneIgnored); });
test('the fox is never mentioned', () => { for (const t of ['てがみ', 'てかみ']) assert.equal(W.reply(t, null, never).kind, 'silent'); assert.equal(W.reply('おりかみ', null, never).kind, 'nothing'); assert.equal(W.reply('おりがみ', null, never).kind, 'answer'); });
test('two for the polite, small signs for free', () => {
  const p = W.reply('ねこをください', null, never); assert.ok(p.kind === 'answer' && p.polite && p.result.id === 'cat'); assert.equal(W.reply('をください', null, never).kind, 'nothing');
  for (const e of ECHO) { const big = e.kana.replace(/[っゃゅょ]/g, (c) => ({ っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' })[c]); if (big === e.kana) continue; const r = W.reply(big, null, never); assert.ok(r.kind === 'answer' && r.kana === e.kana, `${big} should give ${e.kana}`); }
});
test('it counts the sounds of a picture on its fingers', () => { for (const [k, n] of [['雨', 2], ['紙', 2], ['橋', 2], ['花', 2], ['木', 1], ['手', 1], ['山', 2]]) assert.equal(W.soundsOf(k), n, k); assert.equal(W.soundsOf('喬'), 0); });
test('bubbles only for words that can still become one', () => { const have = new Set('あめかみ'); assert.equal(W.promising('', have), 0); assert.equal(W.promising('あ', have), 1); assert.equal(W.promising('あめ', have), 2); assert.equal(W.promising('ぬぬ', have), 0); });
test('two thousand random spellings: always an answer', () => {
  const s = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ']; let x = 7; const r = (n) => (x = (x * 1103515245 + 12345) % 2147483648) % n, leaves = [null, '雨', '紙', '橋', '木', '山', '喬'];
  for (let i = 0; i < 2000; i++) { const t = Array.from({ length: 1 + r(10) }, () => s[r(s.length)]).join(''), a = W.reply(t, leaves[r(7)], () => r(4), i); assert.ok(['silent', 'nothing', 'answer'].includes(a.kind)); if (a.kind === 'nothing') { assert.ok(a.line.length > 3); if (a.rocks !== null) assert.ok(a.rocks >= 0 && a.rocks < t.length); } }
});
test('every paper thing can be folded, moved and put away', () => {
  let tris = 0; for (const [id, m] of Object.entries(MODELS)) {
    const b = buildModel(m); tris += b.geometry.index.count / 3; assert.ok(b.geometry.index.count / 3 < 900, `${id} has too many facets`); assert.ok(m.joints.length <= 24, `${id} has too many joints`);
    const t = new Thing(m, 1); for (const pose of ['stand', 'sit', 'lie', 'swim', 'air', 'hang', 'worn', 'soggy']) { t.pose = pose; t.unfolded = pose === 'stand' ? 0.4 : 1; t.gait = 0.7; t.walked += 0.3; for (const act of ['shake', 'bow', 'eat', 'cheer', 'startle', 'dance', 'stretch', 'peek']) { void t.do(act); for (let i = 0; i < 5; i++) t.update(0.05); } for (const j of t.body.list) for (const k of ['rx', 'ry', 'rz', 'x', 'y', 'z', 'sx', 'sy', 'sz']) assert.ok(Number.isFinite(j[k]), `${id} ${pose}: ${k}`); }
  }
  assert.ok(tris < 25000, `${Math.round(tris)} triangles`);
});
