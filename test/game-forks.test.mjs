// The long ways round (docs/EXPANSION.md §1): the table, what the road may count on, old climbs, forks, visits. The last part plays the real game without a
// browser; detours that nobody has built yet are empty places there (test/_detour-stub.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './_load.mjs';
import { player } from '../tools/dry.mjs';
import { climbTable } from '../tools/build.mjs';
import { errors, play, reload, stepsOf } from '../tools/player.mjs';

const { CLIMB, DETOURS, climbOf, forkId, forkOf, nextPlace, onward, passed, placeDef, placesAll, roadOf } = await load('src/game/climb.ts');
const L = await load('src/lang/index.ts');
const ROAD = CLIMB.map((p) => p.id), ALL = [...placesAll().map((p) => p.id), ...DETOURS.map((d) => forkId(d.id))];

test('detours hang on the road, behind a place that has a next one, never where nothing may come between', () => {
  assert.equal(new Set(placesAll().map((p) => p.id)).size, CLIMB.length + DETOURS.length);
  for (const d of DETOURS) {
    const i = ROAD.indexOf(d.after); assert.ok(i >= 0 && i < ROAD.length - 1, d.id);
    assert.ok(!['a3s3', 'a4s3', 'prologue'].includes(d.after), `${d.id}: no fork behind ${d.after}`);
    assert.equal(placesAll()[placesAll().findIndex((p) => p.id === d.id) - 1].id === d.after || placeDef(placesAll()[placesAll().findIndex((p) => p.id === d.id) - 1].id).after === d.after, true);
    assert.equal(forkOf(forkId(d.id)).id, d.id); assert.equal(roadOf(forkId(d.id)), d.after); assert.equal(roadOf(d.id), d.after);
  }
  assert.equal(forkOf('a1s1'), undefined); assert.equal(roadOf('a1s1'), 'a1s1');
  assert.deepEqual(climbTable(true).road, ROAD); assert.deepEqual(climbTable(true).detours.map((d) => [d.id, d.after]), DETOURS.map((d) => [d.id, d.after]), 'the tools read the same table');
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
test('a climb from before there were detours: they are on her map as soon as she is past them', () => {
  const d = placeDef('a1d');
  assert.equal(passed(d, ['prologue', 'a1s1', 'a1s4']), false, 'she is still in front of it'); assert.equal(passed(d, ['prologue', 'a1s4', 'a1s5']), true); assert.equal(passed(d, ['a1d']), true); assert.equal(passed(d, ['a4s1']), true);
});
test('nobody needs a detour: the Letter and every place of the road are taught on the road alone', () => {
  const road = CLIMB.map((p) => p.place); assert.deepEqual([...L.ROAD], road); assert.deepEqual(DETOURS.map((d) => [d.place, placeDef(d.after).place]).sort(), L.PLACES.filter((p) => p.after).map((p) => [p.id, p.after]).sort());
  assert.deepEqual([...L.ALL_PLACES].slice(0, road.length), road, 'detours stand behind the road: no word of theirs counts as known before');
  for (const p of L.letterProof(L.ROAD)) if (p.word !== 'daisuki') assert.ok(p.ok, `${p.line} ${p.text} (${p.word}) is not taught on the road`);
  // every place of the road brings the same new pictures, sounds and words whether there are detours or not
  for (const p of road) { const f = (n) => ({ kanji: n.kanji, signs: n.signs, words: n.words.map((w) => w.id) }); assert.deepEqual(f(L.newIn(p, L.ROAD)), f(L.newIn(p, L.ALL_PLACES)), p); }
  for (const w of L.WORDS) if (w.kanjiAt || w.kanaAt) { const extra = [w.kanjiAt, w.kanaAt].filter((x) => x && !road.includes(x)); if (extra.length) assert.notEqual(w.tier, 'core', `${w.id} is a core word and has a home in the detour ${extra}`); }
  for (const k of L.KANJI) if (!road.includes(k.scene)) assert.notEqual(k.tier, 'core', `${k.char} is a core sign and lives in the detour ${k.scene}`);
});

// ───────────────────────────────────────── the real game

const open = await player({ stubs: true }), saved = (dir, name) => Object.entries(JSON.parse(fs.readFileSync(new URL(`./${dir}/${name}.json`, import.meta.url), 'utf8')));
const here = async (b) => { const s = await b.st(); return s.scene; };
const until = async (b, id) => { for (let t = 0; (await here(b)) !== id; t++) { if (t > 60) throw new Error(`expected ${id}, the game is in ${await here(b)}`); await b.step(0.5); } };
const with_ = async (dir, name) => { const b = await open(null, {}); await b.load(saved(dir, name)); return b; };

test('an old climb goes on where it stopped and meets the forks that are still ahead; both ways lead on, a closed page loses nothing', { timeout: 300000 }, async () => {
  const b = await with_('saves-whole-1', 'a1s4'); assert.equal(await here(b), 'a1s4');
  assert.deepEqual((await b.call('map')).places.map((p) => [p.id, p.state]), [['prologue', 'colour'], ['a1s1', 'colour'], ['a1s2', 'colour'], ['a1s3', 'colour'], ['a1s4', 'ink']], 'nothing of what lies ahead is on the map');
  await b.call('next'); await until(b, 'a1d-fork'); await reload(b); assert.equal(await here(b), 'a1d-fork');
  const before = (await b.st()).game; assert.ok(before, 'the fox and her bag are there, too');
  await b.do('point sign:detour'); await reload(b); await b.do('use way:detour'); await until(b, 'a1d'); await b.settle();
  await b.do('use back'); await until(b, 'a1d-fork'); // out again by the way she came
  await b.do('use way:detour'); await until(b, 'a1d'); await reload(b);
  assert.equal((await b.call('map')).places.find((p) => p.id === 'a1d').state, 'ink'); await b.do('use on'); await until(b, 'a1s5'); await b.settle(); await reload(b);
  const m = await b.call('map'); assert.equal(m.places.find((p) => p.id === 'a1d').state, 'colour'); assert.equal(m.places.at(-1).id, 'a1s5'); assert.equal(m.back, null);
  assert.deepEqual(errors(b), []); await b.close();
});
test('who has gone past a detour walks there from the map and is back where she stood, with what she had', { timeout: 300000 }, async () => {
  const b = await with_('saves-whole-1', 'a4s1'); assert.equal(await here(b), 'a4s1'); await b.settle();
  const m0 = await b.call('map'), dark = m0.places.filter((p) => p.detour); assert.deepEqual(dark.map((p) => [p.id, p.state]), DETOURS.filter((d) => d.id !== 'a4d').map((d) => [d.id, 'dark']));
  const s0 = await b.st(), at = s0.player.at;
  await b.do('visit a3d'); await b.settle(); assert.equal(await here(b), 'a3d'); assert.equal((await b.call('map')).back.id, 'a4s1');
  await b.do('use thing'); assert.ok((await b.st()).game.bag.includes('a3d-thing'));
  await b.do('visit a1s1'); await b.settle(); assert.equal((await b.call('map')).back.id, 'a4s1', 'the way back stays the same from one visit to the next');
  await reload(b); assert.equal(await here(b), 'a1s1'); assert.equal((await b.call('map')).home, 'a4s1');
  await b.do('visit a3d'); await b.settle(); await b.do('use on'); await until(b, 'a4s1'); await b.settle();
  const s1 = await b.st(); assert.ok(Math.hypot(s1.player.at[0] - at[0], s1.player.at[2] - at[2]) < 0.6, `${at} -> ${s1.player.at}`); assert.deepEqual(s0.game.bag.filter((x) => !s1.game.bag.includes(x)), []);
  const m1 = await b.call('map'); assert.equal(m1.back, null); assert.equal(m1.places.find((p) => p.id === 'a3d').state, 'colour');
  await b.do('visit a1s3'); await b.settle(); await b.do('home'); await until(b, 'a4s1'); assert.equal((await b.call('map')).back, null);
  assert.deepEqual(errors(b), []); await b.close();
});
test('things that stay in a place wait there while she only looks at another one', { timeout: 300000 }, async () => {
  const b = await with_('saves-whole-1', 'a1s4'); await b.call('next'); await until(b, 'a1d-fork'); await b.do('use way:detour'); await until(b, 'a1d'); await b.settle(); await b.do('use thing');
  await b.do('visit a1s1'); await b.settle(); assert.ok(!(await b.st()).game.bag.includes('a1d-thing')); await b.do('home'); await b.settle(); assert.equal(await here(b), 'a1d'); assert.ok((await b.st()).game.bag.includes('a1d-thing'));
  assert.deepEqual(errors(b), []); await b.close();
});
test('PARTIAL 1: the climb that ended at its closing card goes on, and has nothing on its map that it has not seen', { timeout: 300000 }, async () => {
  const b = await with_('saves-partial-1', 'closing-card'); assert.equal(await here(b), 'a1s3'); assert.ok(!(await b.call('map')).places.some((p) => p.detour));
  await b.call('next'); await until(b, 'a1s4'); assert.deepEqual(errors(b), []); await b.close();
});
test('a climb that stopped in a detour which is not in this file goes on with the road', { timeout: 300000 }, async () => {
  const save = saved('saves-whole-1', 'a1s4').map(([k, v]) => { const s = JSON.parse(v); Object.assign(s.sec.here, { scene: 'a1d', been: [...s.sec.here.been, 'a1d'] }); return [k, JSON.stringify(s)]; });
  const bare = await player({ scenes: ['a1s4', 'a1s5', 'a1s1'] }), b = await bare(null, {}); await b.load(save); assert.equal(await here(b), 'a1s5');
  assert.deepEqual((await b.call('map')).places.map((p) => p.id), ['a1s1', 'a1s4', 'a1s5']); assert.deepEqual(errors(b), []); await b.close();
});
void play; void stepsOf; void climbOf;
