// The long ways round (docs/EXPANSION.md §1): the table, and what the road may count on. In the real game: test/fork.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
import { climbTable } from '../tools/climb.mjs';

const { CLIMB, DETOURS: LONG, forkId, morningOf, forkOf, nextPlace, onward, passed, placeDef, placesAll, roadOf } = await load('src/game/climb.ts');
const L = await load('src/lang/index.ts');
/** The morning after hangs behind the last place: no road leads there, only the cover of the window. */
const DETOURS = LONG.filter((d) => d.after !== CLIMB.at(-1).id), MORNING = LONG.filter((d) => d.after === CLIMB.at(-1).id);
const ROAD = CLIMB.map((p) => p.id), ALL = [...placesAll().map((p) => p.id), ...DETOURS.map((d) => forkId(d.id))];

test('detours hang on the road, behind a place that has a next one, never where nothing may come between', () => {
  assert.equal(new Set(placesAll().map((p) => p.id)).size, CLIMB.length + LONG.length);
  for (const d of DETOURS) {
    const i = ROAD.indexOf(d.after); assert.ok(i >= 0 && i < ROAD.length - 1, d.id);
    assert.ok(!['a3s3', 'a4s3', 'prologue'].includes(d.after), `${d.id}: no fork behind ${d.after}`);
    assert.equal(placesAll()[placesAll().findIndex((p) => p.id === d.id) - 1].id === d.after || placeDef(placesAll()[placesAll().findIndex((p) => p.id === d.id) - 1].id).after === d.after, true);
    assert.equal(forkOf(forkId(d.id)).id, d.id); assert.equal(roadOf(forkId(d.id)), d.after); assert.equal(roadOf(d.id), d.after);
  }
  assert.equal(forkOf('a1s1'), undefined); assert.equal(roadOf('a1s1'), 'a1s1');
  assert.deepEqual(climbTable(true).road, ROAD); assert.deepEqual(climbTable(true).detours.map((d) => [d.id, d.after]), LONG.map((d) => [d.id, d.after]), 'the tools read the same table');
});
test('what follows: a fork while there is a way she has not been, else the road; nothing at all changes without a detour in the build', () => {
  for (const id of ROAD) assert.equal(onward(id, ROAD, []), nextPlace(id, ROAD)?.id ?? null);
  for (const d of DETOURS) {
    const next = ROAD[ROAD.indexOf(d.after) + 1];
    assert.equal(onward(d.after, ALL, []), forkId(d.id)); assert.equal(onward(d.after, ALL, [d.id]), next, 'she has been there');
    assert.equal(onward(d.after, [...ROAD, forkId(d.id)], []), next, 'the fork is in the file, the detour is not: no sign, no fork'); assert.equal(onward(d.after, [...ROAD, d.id], []), next);
    for (const x of [d.id, forkId(d.id)]) assert.equal(onward(x, ALL, [d.id]), next, `${x} leads back to the road`);
  }
  assert.equal(onward(ROAD.at(-1), ALL, []), null);
});
test('the morning after: one place, no fork, nothing on the road changes, and nobody sees it on the map before the end', () => {
  assert.deepEqual(MORNING.map((d) => d.id), ['a4d']); const all = [...ROAD, 'a4d'];
  assert.equal(morningOf(all), 'a4d'); assert.equal(morningOf(ROAD), null, 'not in this file: no line on the cover');
  for (const id of ROAD) assert.equal(onward(id, all, []), nextPlace(id, ROAD)?.id ?? null, id);
  assert.equal(onward('a4d', all, []), null); assert.equal(passed(MORNING[0], ROAD), false); assert.equal(passed(MORNING[0], ['a4d']), true);
});
test('a climb from before there were detours: they are on her map as soon as she is past them', () => {
  const d = placeDef('a1d');
  assert.equal(passed(d, ['prologue', 'a1s1', 'a1s4']), false, 'she is still in front of it'); assert.equal(passed(d, ['prologue', 'a1s4', 'a1s5']), true); assert.equal(passed(d, ['a1d']), true); assert.equal(passed(d, ['a4s1']), true);
});
test('nobody needs a detour: the Letter and every place of the road are taught on the road alone', () => {
  const road = CLIMB.map((p) => p.place); assert.deepEqual([...L.ROAD], road); assert.deepEqual(LONG.map((d) => [d.place, placeDef(d.after).place]).sort(), L.PLACES.filter((p) => p.after).map((p) => [p.id, p.after]).sort());
  assert.deepEqual([...L.ALL_PLACES].slice(0, road.length), road, 'detours stand behind the road: no word of theirs counts as known before');
  for (const p of L.letterProof(L.ROAD)) if (p.word !== 'daisuki') assert.ok(p.ok, `${p.line} ${p.text} (${p.word}) is not taught on the road`);
  // every place of the road brings the same new pictures, sounds and words whether there are detours or not
  for (const p of road) { const f = (n) => ({ kanji: n.kanji, signs: n.signs, words: n.words.map((w) => w.id) }); assert.deepEqual(f(L.newIn(p, L.ROAD)), f(L.newIn(p, L.ALL_PLACES)), p); }
  for (const w of L.WORDS) if (w.kanjiAt || w.kanaAt) { const extra = [w.kanjiAt, w.kanaAt].filter((x) => x && !road.includes(x)); if (extra.length) assert.notEqual(w.tier, 'core', `${w.id} is a core word and has a home in the detour ${extra}`); }
  for (const k of L.KANJI) if (!road.includes(k.scene)) assert.notEqual(k.tier, 'core', `${k.char} is a core sign and lives in the detour ${k.scene}`);
});
