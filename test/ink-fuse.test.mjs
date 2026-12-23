import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { planFuse, FuseMotion, seatStrokes } = await load('src/ink/fuse.ts');
const { glyph, hasGlyph } = await load('src/ink/strokes.ts');
const { SAMPLES, STRIDE } = await load('src/ink/shape.ts');
const lang = await load('src/lang/index.ts');

const RECIPES = [['休', '人木'], ['林', '木木'], ['森', '木木木'], ['森', '木林'], ['明', '日月'], ['間', '門日'], ['聞', '門耳'], ['問', '門口'], ['好', '女子'], ['男', '田力'], ['岩', '山石'], ['光', '火人'], ['見', '目人'], ['秋', '禾火'],
  ['読', '言売'], ['花', '艹化'], ['雪', '雨ヨ'], ['氷', '水丶'], ['本', '木一'], ['橋', '木喬'], ['島', '鳥山'], ['名', '夕口'], ['星', '日生'], ['紙', '糸氏'], ['開', '門廾'], ['炎', '火火'], ['畑', '火田'], ['思', '田心'], ['峠', '山上下']];
const all = [...RECIPES.map(([r, p]) => [r, [...p]])];
for (const f of lang.FUSIONS ?? []) { const parts = [...(f.parts ?? f.of ?? [])], r = f.char ?? f.result; if (r && parts.length && [r, ...parts].every((c) => hasGlyph(c))) all.push([r, parts]); }

test('every stroke of the parts travels, every stroke of the result is reached', () => {
  assert.ok(all.length >= RECIPES.length);
  for (const [result, parts] of all) {
    const plan = planFuse(parts, result), n = glyph(result).strokes.length;
    assert.deepEqual([...new Set(plan.threads.map((t) => t.to))].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i), `${parts}→${result}`);
    parts.forEach((p, i) => assert.equal(new Set(plan.threads.filter((t) => t.part === i).map((t) => t.from)).size, glyph(p).strokes.length, `${p} in ${result}`));
    assert.ok(plan.threads.length <= 33, `${result}: ${plan.threads.length} threads`);
  }
});
test('the game’s own recipes are in this list', () => assert.ok(all.length > RECIPES.length + 20, `${all.length}`));
test('parts go where they are in the real character', () => {
  assert.deepEqual(seatStrokes(['人', '木'], glyph('休')), [[0, 1], [2, 3, 4, 5]]);
  assert.deepEqual(seatStrokes(['門', '日'], glyph('間')), [[0, 1, 2, 3, 4, 5, 6, 7], [8, 9, 10, 11]]);
  const trees = seatStrokes(['木', '木', '木'], glyph('森')); assert.deepEqual(trees.flat().sort((a, b) => a - b), Array.from({ length: 12 }, (_, i) => i));
  assert.deepEqual(seatStrokes(['林', '木'], glyph('森')).map((l) => l.length), [8, 4]);
});
test('the motion starts at the parts and ends exactly at the character', () => {
  for (const [result, parts] of all) {
    const m = new FuseMotion(planFuse(parts, result)), d = m.shape.data;
    m.frame(0); assert.ok(d.every(Number.isFinite), result);
    for (let t = 0; t < FuseMotion.SECONDS + 0.3; t += 0.05) { m.frame(t); for (let i = 0; i < d.length; i += STRIDE) { assert.ok(Number.isFinite(d[i]) && d[i + 2] > 0, `${result} at ${t}`); if (d[i + 7] >= 0) assert.ok(Math.abs(d[i] - 0.5) < 1.25 && Math.abs(d[i + 1] - 0.5) < 1.25, `${result} flies out of its buffer`); } }
    assert.equal(m.frame(9), false);
    m.plan.threads.forEach((th, k) => { const c = glyph(result).strokes[th.to].curve, p = (k * SAMPLES + 36) * STRIDE; let near = 9; for (let j = 0; j + 1 < c.length; j += 2) near = Math.min(near, Math.hypot(c[j] - d[p], c[j + 1] - d[p + 1])); assert.ok(near < 0.35, `${result} stroke ${th.to}`); });
  }
});
