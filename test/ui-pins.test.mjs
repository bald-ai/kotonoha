import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

// The page, as far as pins need it.
globalThis.window ??= { addEventListener() {} };
globalThis.document ??= { documentElement: {} };
globalThis.getComputedStyle ??= () => ({ fontSize: '16px' });
const { Pins } = await load('src/ui/pins.ts');

const W = 1280, H = 720;
function desk() {
  const late = [], stage = { width: W, height: H, late, cam: { project: (x, y, z, out) => { out.x = x; out.y = y; return z >= 0; } } };
  const pins = new Pins(stage, { append() {} });
  const put = (x, y, w, h, z = 0, o) => { const e = { classList: { add() {} }, style: {} }, p = pins.add(e, [x, y, z], o); p.w = w; p.h = h; return p; };
  return { pins, put, frame: () => late.forEach((f) => f(1 / 60)) };
}
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

test('a pin hangs above its point and stays inside the picture', () => {
  const { put, frame } = desk(), a = put(640, 400, 200, 60), b = put(-50, 20, 200, 60), c = put(W + 90, H + 40, 200, 60); frame();
  assert.deepEqual([a.x, a.y], [540, 340]);
  for (const p of [b, c]) assert.ok(p.x >= 19 && p.y >= 19 && p.x + p.w <= W - 19 && p.y + p.h <= H - 19, `${p.x} ${p.y}`);
});
test('nothing lies on the marks', () => {
  const { pins, put, frame } = desk(); pins.marks = true; const a = put(90, H - 30, 200, 60), b = put(W - 40, 40, 200, 60); frame();
  assert.ok(a.y + a.h <= H - 6.4 * 16 + 0.5, `${a.y}`); assert.ok(b.y >= 5.2 * 16 - 0.5, `${b.y}`);
});
test('the narrator and the fan keep the lower edge', () => {
  const { pins, put, frame } = desk(); pins.foot = 12; const a = put(640, H - 60, 200, 60); frame(); assert.ok(a.y + a.h <= H - 12 * 16 + 0.5, `${a.y}`);
  pins.foot = 0; frame(); assert.equal(a.y, H - 120);
});
test('while a question is open the narrator speaks at the upper edge: labels stay below it, and below it they still keep off each other', () => {
  const { pins, put, frame } = desk(); pins.head = 5.3; const a = put(640, 70, 200, 60), b = put(650, 74, 200, 60); frame();
  assert.ok(a.y >= 5.3 * 16 - 0.5 && b.y >= 5.3 * 16 - 0.5, `${a.y} ${b.y}`); assert.ok(!hit(a, b)); pins.head = 0; frame(); assert.ok(a.y < 5.3 * 16);
});
test('two labels never cover each other: the older one stays', () => {
  const { put, frame } = desk(), a = put(640, 400, 220, 50), b = put(660, 410, 220, 50), top = put(300, 60, 220, 50), t2 = put(310, 62, 220, 50); frame();
  assert.deepEqual([a.x, a.y], [530, 350]); assert.ok(!hit(a, b)); assert.ok(b.y < a.y); assert.ok(!hit(top, t2)); assert.ok(t2.y > top.y, 'no room above: below');
});
test('behind the camera a pin is gone, and it comes back', () => {
  const { put, frame } = desk(), a = put(640, 400, 200, 60, -1); frame(); assert.equal(a.el.style.visibility, 'hidden'); a.at = [640, 400, 1]; frame(); assert.equal(a.el.style.visibility, '');
});
test('a label that belongs to a place goes with it, instead of sticking to the edge', () => {
  const { put, frame } = desk(), a = put(640, 400, 200, 60, 0, { leave: 2 }), seen = []; a.el.classList.toggle = (c, on) => { seen.push([c, on]); };
  a.at = [-20, 400, 0]; frame(); assert.deepEqual(seen, [], 'just outside: it stays at the edge'); a.at = [-90, 400, 0]; frame(); frame(); a.at = [640, 400, 0]; frame(); assert.deepEqual(seen, [['away', true], ['away', false]]);
});
