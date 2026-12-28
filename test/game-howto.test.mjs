// The rules of the game (src/game/rules.ts, docs/acts/rules.md): one plain sentence each, in the order in which she meets them, and what stands on the page HOW TO PLAY.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
globalThis.localStorage ??= { m: new Map(), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } }; globalThis.location ??= { hash: '' };
const { RULES, ruleText, rulesMet, knowsRule, doneRule, learnRule } = await load('src/game/rules.ts');
const { placesAll } = await load('src/game/climb.ts');
const ids = (l) => l.map((r) => r.id);

test('every rule has one plain sentence of at most twelve words, with a mouse and with a finger', () => {
  for (const r of RULES) for (const finger of [false, true]) {
    const t = ruleText(r.id, finger); assert.ok(t.split(/\s+/).length <= 12, `${r.id}: ${t}`); assert.match(t, /[.?]$/); if (finger) assert.doesNotMatch(t, /\bclick\b|button/i, `${r.id}: a finger does not click`);
    assert.doesNotMatch(t, /\btag|slip|card\b|\bhang|kanji|character|letter/i, `${r.id}: one word for one thing`);
  }
});
test('they stand in the order of the climb, and every place exists', () => {
  const order = placesAll().map((p) => p.id), at = RULES.filter((r) => !r.basic).map((r) => order.indexOf(r.place));
  assert.ok(at.every((i) => i >= 0)); assert.equal(new Set(ids(RULES)).size, RULES.length); assert.ok(RULES.every((r, i) => !i || r.act >= RULES[i - 1].act));
  assert.ok(Math.max(...[1, 2, 3, 4].map((a) => RULES.filter((r) => r.act === a && !r.basic).length)) <= 15, 'one sheet holds fifteen');
});
test('a rule comes onto the page when it is shown, and a place that has only been entered teaches nothing', () => {
  assert.deepEqual(ids(rulesMet(['prologue', 'a1s1'], 'a1s1')), []);
  learnRule('put'); assert.equal(knowsRule('put'), true); assert.equal(doneRule('put'), false); assert.deepEqual(ids(rulesMet(['prologue', 'a1s1'], 'a1s1')), ['put']);
  learnRule('put', true); learnRule('put'); assert.equal(doneRule('put'), true, 'what is done stays done');
});
test('a climb from an older copy of the game knows everything of the places behind her, and nothing of what is ahead', () => {
  const got = ids(rulesMet(['prologue', 'a1s1', 'a1s2', 'a1s3'], 'a1s3')); for (const id of ['take', 'look', 'ring', 'two']) assert.ok(got.includes(id), id); for (const id of ['order', 'join', 'gate', 'carry', 'line']) assert.ok(!got.includes(id), id);
  assert.ok(ids(rulesMet(['prologue', 'a1s1', 'a1s2', 'a1s3'], 'a1s2')).includes('ring'), 'back in a place she has been through');
  assert.ok(!ids(rulesMet(['prologue', 'a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a2s1'], 'a2s1')).includes('line'), 'a detour she has not walked');
});
