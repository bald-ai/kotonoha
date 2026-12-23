// What the stone folk cut into the ground: one place, one sign. Two on top of each other read as a third one (人 on 日 is 囚, prisoner).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Signs } = await load('src/game/signs.ts');

/** The real stamp() over a ground without pictures: `chars` and `ink` are what one would see. `late` = the carving tweens wait until they are let go. */
function ground(late = null) {
  const chars = [], ink = [], s = Object.create(Signs.prototype), tween = async (t, f) => { if (late && t > 0.3) await new Promise((r) => { late.push(r); }); f(1); };
  s.stage = { ctx: { id: 'x', time: 0, tween }, signs: { seenStamp() {} }, place: 'x' };
  s.plain = { add: (c) => { chars.push(c); ink.push(0); return chars.length - 1; }, setChar: (i, c) => { chars[i] = c; }, setProgress: (i, k) => { ink[i] = k; }, place() {} };
  s.stamps = []; s.slabs = { count: 8, instanceMatrix: { array: new Float32Array(16 * 8) } };
  return { s, chars, ink };
}
const A = [5, 0.5, -6], B = [6, 0.5, -6];

test('a sign takes over the place it is cut into, whatever stood there', async () => {
  const { s, chars, ink } = ground();
  await s.stamp('人？', A, { size: 0.84 }); await s.stamp('日', B, { size: 0.84 }); await s.stamp('日', A, { size: 0.84 });
  assert.equal(s.stamps.length, 2); assert.deepEqual(chars, ['日', '日']); assert.deepEqual(ink, [1, 1]);
  await s.stamp('木', [A[0] + 0.2, A[1], A[2] + 0.1], { size: 0.84 });
  assert.equal(s.stamps.length, 2, 'half a slab beside it is the same place, too'); assert.deepEqual(chars, ['木', '日']);
});
test('put back twice, nothing changes', async () => {
  const { s, chars } = ground();
  for (let i = 0; i < 2; i++) { await s.stamp('人？', A, { size: 0.84 }); await s.stamp('日', B, { size: 0.84 }); }
  assert.equal(s.stamps.length, 2); assert.deepEqual(chars, ['人', '日']);
});
test('an empty square stays empty, although the sign before it is still being cut', async () => {
  const late = [], { s, chars, ink } = ground(late), first = s.stamp('人', A);
  await new Promise((r) => { setTimeout(r, 0); }); await s.stamp('水', A, { taken: true });
  for (const f of late) f(); await first;
  assert.deepEqual([chars[0], ink[0], s.stamps[0].full], ['水', 0, false]);
  s.fill('水'); await new Promise((r) => { setTimeout(r, 0); }); late.at(-1)(); await new Promise((r) => { setTimeout(r, 0); }); assert.equal(ink[0], 1);
});
