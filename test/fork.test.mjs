// The long ways round in the real game, without a browser: forks, visits, old climbs. The detours are empty places here (test/_detour-stub.ts), so that
// the rules of the forks are tested and not the riddles; the last test goes to the real ones. The rules without a game: test/game-forks.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { player } from '../tools/dry.mjs';
import { climbTable } from '../tools/climb.mjs';
import { errors, reload } from '../tools/player.mjs';

const DETOURS = climbTable(true).detours;
const open = await player({ stubs: 'all' }), saved = (dir, name) => Object.entries(JSON.parse(fs.readFileSync(new URL(`./${dir}/${name}.json`, import.meta.url), 'utf8')));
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
test('from the last act she visits every real place off the road and is back with all she had', { timeout: 300000 }, async () => {
  const real = await player({}), b = await real(null, {}); await b.load(saved('saves-whole', 'a4s1')); await b.settle(); const s0 = await b.st(); assert.equal(s0.scene, 'a4s1');
  for (const id of ['a1d', 'a2d', 'a2e', 'a3c', 'a3d', 'a1s5', 'a2s3']) {
    await b.do(`visit ${id}`); await b.settle(); assert.equal(await here(b), id); await b.do('home'); await until(b, 'a4s1'); await b.settle();
    const s = await b.st(); assert.deepEqual(s0.game.bag.filter((x) => !s.game.bag.includes(x)), [], id); assert.equal((await b.call('map')).back, null, id);
  }
  assert.deepEqual(errors(b), []); await b.close();
});
