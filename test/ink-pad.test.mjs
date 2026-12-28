// The writing moment, by hand and without a picture: when is the guide on the paper?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
import { world } from './_stage.mjs';

const at = world(), { InkGpu, InkPainter, WritePad, shapeGlyph, glyph, SAMPLES, STRIDE } = await load('test/_pad-entry.ts');
Object.assign(at.canvas, { width: 1280, height: 720 });
const pad = new WritePad(new InkPainter(InkGpu.on(at.canvas)), at.canvas);

const guide = () => pad.sheet.u.uGuide.value.w;
const run = async (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) { pad.update(1 / 60); pad.render(); } await at.settle(1); };
let now = 1;
/** She draws stroke k of the character, or something else instead. */
const draw = async (char, k, wild = false) => {
  const s = shapeGlyph(glyph(char), { seed: (char.codePointAt(0) % 89) + 3, thirst: 0.5 }), p = pad.place;
  const spot = (i) => ({ clientX: p.x + ((wild ? 0.9 - i / 60 : s.data[(k * SAMPLES + i) * STRIDE]) - 0.5) * p.size, clientY: p.y + ((wild ? 0.95 - i / 50 : s.data[(k * SAMPLES + i) * STRIDE + 1]) - 0.5) * p.size, pointerId: 1, pointerType: 'mouse', button: 0, timeStamp: (now += 16) });
  at.fire(at.canvas, 'pointerdown', spot(0)); for (let i = 1; i < SAMPLES; i += 2) { at.fire(at.canvas, 'pointermove', spot(i)); pad.update(1 / 60); } at.fire(at.canvas, 'pointerup', spot(SAMPLES - 1));
  await run(0.6);
};

test('guided: the guide is there for every stroke', async () => {
  pad.free = false; const done = pad.write('木', { leave: false }); await run(1.6);
  for (let k = 0; k < 4; k++) { assert.ok(guide() > 0.9, `stroke ${k + 1}`); await draw('木', k); }
  await run(2); const r = await done; void pad.close(); await run(1.5);
  assert.deepEqual([r.misses, r.helped, r.skipped], [0, false, false]);
});
test('free: clean paper from the first stroke to the last', async () => {
  pad.free = true; const done = pad.write('木', { leave: false }); await run(1.6);
  for (let k = 0; k < 4; k++) { assert.equal(guide(), 0, `stroke ${k + 1}`); await draw('木', k); }
  await run(2); const r = await done; void pad.close(); await run(1.5);
  assert.deepEqual([r.misses, r.helped, r.skipped], [0, false, false]);
});
test('free: after a miss the guide of this stroke comes back, and leaves again with it', async () => {
  pad.free = true; const done = pad.write('木', { leave: false }); await run(1.6);
  await draw('木', 0); assert.equal(guide(), 0);
  await draw('木', 1, true); assert.ok(guide() > 0.9, 'back after a miss'); assert.equal(pad.current, 1);
  await draw('木', 1); assert.equal(guide(), 0, 'gone with the next stroke');
  await draw('木', 2); await draw('木', 3); await run(2); assert.equal((await done).misses, 1); void pad.close(); await run(1.5);
});
test('free: who thinks for a long time gets the guide, too', async () => {
  pad.free = true; void pad.write('木', { leave: false }); await run(1.6 + 6); assert.equal(guide(), 0);
  await run(5); assert.ok(guide() > 0.9);
  await draw('木', 0); assert.equal(guide(), 0); pad.skip(); await run(3); void pad.close(); await run(1.5); assert.equal(pad.active, false);
});
const tap = async () => { const p = pad.place, e = { clientX: p.x, clientY: p.y, pointerId: 1, pointerType: 'mouse', button: 0, timeStamp: (now += 40) }; at.fire(at.canvas, 'pointerdown', e); pad.update(1 / 60); at.fire(at.canvas, 'pointerup', { ...e, timeStamp: (now += 60) }); await run(0.3); };
test('guided: who only taps is not left alone: the third tap writes the stroke, and from then on every tap', async () => {
  pad.free = false; const done = pad.write('木', { leave: false }); await run(1.6);
  await tap(); await tap(); await run(2); assert.equal(pad.current, 0, 'two taps: nothing yet');
  await tap(); await run(1.6); assert.equal(pad.current, 1);
  await tap(); await run(1.6); assert.equal(pad.current, 2);
  await draw('木', 2); assert.equal(pad.current, 3, 'her own stroke still counts');
  await tap(); await run(1.6); assert.equal(pad.current, 3, 'she can do it herself: one tap means nothing again');
  await draw('木', 3); await run(2); const r = await done; void pad.close(); await run(1.5); assert.deepEqual([r.misses, r.helped], [0, true]);
});
test('free: three taps bring the guide, not the stroke', async () => {
  pad.free = true; void pad.write('木', { leave: false }); await run(1.6);
  await tap(); await tap(); assert.equal(guide(), 0); await tap(); assert.ok(guide() > 0.9); await run(2); assert.equal(pad.current, 0);
  pad.skip(); await run(3); void pad.close(); await run(1.5); pad.free = false;
});
test('nobody touches it: after a while it is written for her, stroke by stroke, and she can still take over', async () => {
  pad.free = false; const done = pad.write('木', { leave: false }); await run(24); assert.equal(pad.current, 0, 'not yet');
  await run(5); assert.equal(pad.current, 1, 'the first stroke'); await run(9); assert.equal(pad.current, 2, 'the next one comes sooner');
  await draw('木', 2); assert.equal(pad.current, 3); await run(15); assert.equal(pad.current, 3, 'she has begun: patience again');
  await draw('木', 3); await run(2); const r = await done; void pad.close(); await run(1.5); assert.equal(r.helped, true); assert.equal(r.skipped, false);
});
test('from memory the patience is three times as long', async () => {
  pad.free = true; const done = pad.write('木', { leave: false }); await run(60); assert.equal(pad.current, 0); await run(25); assert.ok(pad.current >= 1);
  pad.skip(); await run(6); await done; void pad.close(); await run(1.5);
});
test('guided: who only holds the button, on the leaf or beside it, sees the brush go by itself, stroke after stroke', async () => { // "Hold the button and follow the light": somebody does exactly the first half of that
  for (const beside of [false, true]) {
    pad.free = false; const done = pad.write('山', { leave: false }); await run(1.6); const p = pad.place, e = { clientX: beside ? p.x + p.size * 1.2 : p.x, clientY: p.y, pointerId: 1, pointerType: 'mouse', button: 0, timeStamp: (now += 40) };
    at.fire(at.canvas, 'pointerdown', e); await run(6); assert.equal(pad.current, 3, 'all three'); at.fire(at.canvas, 'pointerup', { ...e, timeStamp: (now += 40) });
    await run(2); assert.equal((await done).helped, true); void pad.close(); await run(1.5);
  }
  const done = pad.write('山', { leave: false }); await run(1.6); const p = pad.place, e = { clientX: p.x, clientY: p.y, pointerId: 1, pointerType: 'mouse', button: 0, timeStamp: (now += 40) };
  at.fire(at.canvas, 'pointerdown', e); await run(0.9); at.fire(at.canvas, 'pointerup', { ...e, timeStamp: (now += 40) }); await run(3); assert.equal(pad.current, 1, 'let go: the stroke that has begun is finished, and then it is her turn again');
  await draw('山', 1); await draw('山', 2); await run(2); await done; void pad.close(); await run(1.5);
});
