import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Mood, MOODS } = await load('src/core/mood.ts');
const run = (m, s) => { for (let t = 0; t < s; t += 1 / 60) m.update(1 / 60); }, near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const light = (m) => { let o; m.col('light', { set: (x, y, z) => { o = [x, y, z]; } }); return o; };

test('a dream comes, stays and goes, and the mood is what it was, to the last bit', () => {
  const m = new Mood(); m.set(MOODS.autumnDay); const n = m.num('night'), l = light(m); m.dream({ night: 1, rain: 0.9, light: '#000000' }, 2, 0.5); near(m.num('night'), n); run(m, 1);
  near(m.num('night'), 1); near(m.num('rain'), 0.9); near(light(m)[0], 0); assert.equal(m.real('night'), n); run(m, 2.2); assert.equal(m.dreaming, false); assert.equal(m.num('night'), n); assert.deepEqual(light(m), l);
});
test('whoever moves the mood meanwhile finds it where he has put it', async () => {
  const m = new Mood(); m.set(MOODS.day); m.dream({ night: 1 }, 1, 0.3); const there = m.to({ wind: 0.9, night: 0.4 }, 1); run(m, 0.8); assert.ok(m.num('night') > 0.9); run(m, 1.2); await there; near(m.num('night'), 0.4); near(m.num('wind'), 0.9);
});
test('a second dream takes the place of the first without a jump', () => {
  const m = new Mood(); m.set(MOODS.day); m.dream({ night: 1 }, 2, 0.5); run(m, 1); const a = m.num('night'); m.dream({ rain: 1 }, 1, 0.5); near(m.num('night'), a, 0.05); run(m, 0.7); near(m.num('night'), 0, 0.05); near(m.num('rain'), 1, 0.05); run(m, 2); assert.equal(m.num('rain'), 0);
});
test('set() and wake() end it at once; the picture is told', () => {
  const m = new Mood(); m.set(MOODS.day); m.dream({ night: 1 }); run(m, 1); const v = m.version; m.wake(); assert.equal(m.num('night'), 0); assert.ok(m.version > v); m.dream({ night: 1 }); run(m, 1); m.set({ wind: 0.1 }); assert.equal(m.num('night'), 0);
});
