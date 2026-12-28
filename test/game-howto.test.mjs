// The rules of the game (src/game/rules.ts, docs/acts/rules.md): one plain sentence each, in the order in which she meets them, and what stands on the page HOW TO PLAY.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './_load.mjs';
globalThis.localStorage ??= { m: new Map(), getItem(k) { return this.m.get(k) ?? null; }, setItem(k, v) { this.m.set(k, String(v)); }, removeItem(k) { this.m.delete(k); } }; globalThis.location ??= { hash: '' };
const { RULES, ruleText, rulesMet, knowsRule, doneRule, learnRule } = await load('src/game/rules.ts');
const { placesAll } = await load('src/game/climb.ts');
const ids = (l) => l.map((r) => r.id);
/** Their builders have the call in their trees already (28 December, 20:15): take each one off this list when it is on main. */
const SOON = new Set(['carry', 'count', 'same', 'spell', 'which', 'drops', 'out', 'rain', 'loud', 'press', 'stamp', 'shop', 'bar', 'lamp', 'part', 'double', 'swap', 'paper', 'chain', 'turn', 'season', 'true', 'empty', 'three', 'tail']);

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
test('every rule has a drawing, and it is a scene of three to seven seconds with a still that says it', async () => {
  globalThis.Path2D ??= class {}; const { PLAYS } = await load('src/ui/howto.draw.ts');
  assert.deepEqual(Object.keys(PLAYS).sort(), ids(RULES).sort()); for (const [id, p] of Object.entries(PLAYS)) { assert.ok(p.seconds >= 3 && p.seconds <= 7, id); assert.ok(p.still > 0 && p.still < p.seconds, id); }
});
test('the grid of the page: it fits on a screen without scrolling, one column on a phone', async () => {
  const { layout } = await load('src/ui/howto.ts'); for (let n = 1; n <= 15; n++) { const l = layout(n, true, false), rows = Math.ceil(n / l.cols), high = rows * (l.draw * 0.75 + (l.under ? 3.2 : 0.6)); assert.ok(high <= 26.5, `${n}: ${high} rem`); } assert.equal(layout(9, false, false).cols, 1); assert.equal(layout(9, true, true).cols, 2);
});
test('the drawings of a sheet move one after the other: only those that can be seen, from the beginning again after the last', async () => {
  const { nextTurn } = await load('src/ui/howto.draw.ts'); assert.equal(nextTurn(-1, [true, true, true]), 0); assert.equal(nextTurn(0, [true, true, true]), 1); assert.equal(nextTurn(2, [true, true, true]), 0);
  assert.equal(nextTurn(0, [true, false, false, true]), 3); assert.equal(nextTurn(3, [false, false, true, true]), 2); assert.equal(nextTurn(0, [true]), 0, 'a single one plays again'); assert.equal(nextTurn(0, [false, false]), -1);
});
test('every rule is shown (or learned by doing) in the place where the list says that it is needed first', () => {
  const dir = new URL('../src/', import.meta.url), read = (d, ok) => fs.readdirSync(new URL(d, dir)).filter((f) => f.endsWith('.ts') && ok(f)).map((f) => fs.readFileSync(new URL(d + f, dir), 'utf8')).join('\n'), said = (text, id) => new RegExp(`(show|met|learnRule)\\('${id}'`).test(text), core = read('game/', () => true);
  const missing = RULES.filter((r) => !r.basic && !said(core, r.id) && !said(read('scenes/', (f) => f.startsWith(r.place) && !/^-?fork/.test(f.slice(r.place.length))), r.id)).map((r) => `${r.id} (${r.place})`);
  assert.deepEqual(missing.filter((m) => !SOON.has(m.split(' ')[0])), []);
});
test('a rule comes onto the page when it is shown, and a place that has only been entered teaches nothing', () => {
  assert.deepEqual(ids(rulesMet([], 'prologue')), ['take', 'picture', 'put'], 'the heart of the game is there from the first moment'); assert.deepEqual(ids(rulesMet(['prologue', 'a1s1'], 'a1s1')), ['take', 'picture', 'put']);
  learnRule('self'); assert.equal(knowsRule('self'), true); assert.equal(doneRule('self'), false); assert.deepEqual(ids(rulesMet(['prologue', 'a1s1'], 'a1s1')), ['take', 'picture', 'put', 'self']);
  learnRule('self', true); learnRule('self'); assert.equal(doneRule('self'), true, 'what is done stays done');
});
test('a climb from an older copy of the game knows everything of the places behind her, and nothing of what is ahead', () => {
  const got = ids(rulesMet(['prologue', 'a1s1', 'a1s2', 'a1s3'], 'a1s3')); for (const id of ['take', 'wrong', 'self', 'again', 'two']) assert.ok(got.includes(id), id); for (const id of ['ring', 'order', 'look', 'join', 'gate', 'carry', 'line']) assert.ok(!got.includes(id), id);
  assert.ok(ids(rulesMet(['prologue', 'a1s1', 'a1s2', 'a1s3'], 'a1s2')).includes('two'), 'back in a place she has been through');
  assert.ok(!ids(rulesMet(['prologue', 'a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a2s1'], 'a2s1')).includes('line'), 'a detour she has not walked');
});
test('every climb that was saved by an older copy has a page: the heart of the game, the rules behind her, nothing of what is ahead', () => {
  const order = placesAll().map((p) => p.id), saves = []; for (const d of fs.readdirSync(new URL('./', import.meta.url)).filter((x) => /^saves-/.test(x))) for (const f of fs.readdirSync(new URL(`./${d}/`, import.meta.url)).filter((x) => x.endsWith('.json'))) { const j = JSON.parse(fs.readFileSync(new URL(`./${d}/${f}`, import.meta.url), 'utf8')); saves.push([`${d}/${f}`, typeof j['kotonoha.save'] === 'string' ? JSON.parse(j['kotonoha.save']) : j]); }
  assert.ok(saves.length > 20, `${saves.length} saves`);
  for (const [name, s] of saves) {
    if (!s.scene || !order.includes(s.scene)) continue; const been = s.sec?.here?.been ?? [s.scene], far = Math.max(...[...been, s.scene].map((id) => order.indexOf(id))), got = rulesMet(been, s.scene).filter((r) => !doneRule(r.id));
    assert.ok(['take', 'picture', 'put'].every((id) => ids(got).includes(id)), name); assert.ok(got.every((r) => order.indexOf(r.place) <= far), `${name}: ${ids(got).join()}`);
    const act = Math.max(1, ...got.map((r) => r.act)); if (far > order.indexOf('a2s2')) assert.ok(act >= 2, `${name}: act ${act}`);
  }
});
