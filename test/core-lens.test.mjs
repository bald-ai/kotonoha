// The lens goes nearer, but only inside the picture that the scene has composed, on every way from one near picture to the next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { CameraRig } = await load('src/core/camera.ts'), { Lens } = await load('src/core/lens.ts');
// (parallax: 0, because the picture turns a little with the pointer, the whole one as well)
const SHOTS = { main: { look: [0, 1.6, 0], yaw: 7, pitch: 15, fov: 20, frame: [26.6, 14.96], parallax: 0 }, low: { look: [2, 6, -3], yaw: -20, pitch: 4, fov: 30, frame: [40, 22.5], parallax: 0 }, close: { look: [-2, 1.2, 1], yaw: 0, pitch: 14, fov: 24, frame: [11, 6.2], parallax: 0 }, still: { look: [0, 1.6, 0], yaw: 0, pitch: 12, fov: 24, frame: [26, 14.6], near: false } };
const D = Math.PI / 180, v = (x, y, z) => ({ x, y, z, copy(p) { this.x = p.x; this.y = p.y; this.z = p.z; return this; } });
function world(w = 1280, h = 720) {
  const cam = new CameraRig(); cam.shots = SHOTS; cam.resize(w, h); cam.cut('main'); cam.update(1 / 60);
  const lens = new Lens(), s = { cam, her: { pos: v(-4, 0, 2), walking: false }, using: null, scripted: false, covered: false, free: true, flood: false, act: [0, 0, 0, 0, 0] };
  const run = (t, f) => { for (let i = 0; i < t * 60; i++) { lens.update(1 / 60, s); cam.update(1 / 60); f?.(); } };
  return { cam, lens, s, run, thing: (x, y, z, r = 0.7) => ({ pos: v(x, y, z), def: { r } }) };
}
/** Is everything the camera sees (at any depth in front of the eye) inside the picture of the shot? */
function inside(cam, shot) {
  const W = new CameraRig(); W.shots = SHOTS; W.resize(1280, 720); W.cut(shot); W.update(1 / 60);
  const half = Math.tan((cam.cam.fov * D) / 2), a = 1280 / 720;
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const d of [cam.dist * 0.6, cam.dist, cam.dist * 4]) {
    const p = cam.cam.position.clone().addScaledVector(cam.fwd, d).addScaledVector(cam.right, x * half * a * d).addScaledVector(cam.up, y * half * d).sub(W.cam.position), z = p.dot(W.fwd);
    assert.ok(Math.abs(p.dot(W.right)) <= z * half * a + 1e-6 && Math.abs(p.dot(W.up)) <= z * half + 1e-6, `${shot}: a corner looks out of the picture (${x}, ${y}, ${d.toFixed(1)}): ${(p.dot(W.right) / z / half / a).toFixed(5)}, ${(p.dot(W.up) / z / half).toFixed(5)}, in ${cam.nearness.toFixed(3)}, fwd ${cam.fwd.distanceTo(W.fwd)}`);
  }
}
test('on arrival, and with the setting "less movement", she sees the whole picture', () => {
  const o = world(), a = o.cam.cam.position.clone(); o.run(6); assert.ok(o.cam.cam.position.distanceTo(a) < 1e-9); assert.equal(o.cam.nearness, 0);
  o.lens.on = false; o.s.using = o.thing(-2, 1, 1); o.run(3); assert.ok(o.cam.cam.position.distanceTo(a) < 1e-9);
});
test('while she works she is about a fifth of the picture, and both are in it', () => {
  const o = world(), q = { x: 0, y: 0 }; o.run(1); o.s.using = o.thing(-2.4, 1.2, 1.4); o.run(3);
  const tall = 1.04 * o.cam.pixelsPerMetre(-4, 0.5, 2); assert.ok(tall > 720 / 6.6 && tall < 720 / 4, `she is ${tall.toFixed(0)} px high`);
  for (const p of [[-4, 0, 2], [-4, 1.04, 2], [-2.4, 1.2, 1.4]]) { o.cam.project(...p, q); assert.ok(q.x > 60 && q.x < 1220 && q.y > 40 && q.y < 680, `${p} is at ${q.x.toFixed(0)}, ${q.y.toFixed(0)}`); }
});
test('a strip along the lower edge covers neither her nor her thing', () => {
  const o = world(), q = { x: 0, y: 0 }; o.lens.foot = 0.3; o.run(1); o.s.using = o.thing(-2.4, 1.2, 1.4); o.run(3); assert.ok(o.cam.nearness > 0.3);
  for (const p of [[-4, 0, 2], [-4, 1.04, 2], [-2.4, 1.2, 1.4]]) { o.cam.project(...p, q); assert.ok(q.y > 20 && q.y < 720 * 0.70, `${p} is at ${q.y.toFixed(0)}`); }
});
test('it never looks past the edge of the shot, wherever she is and wherever the player points', () => {
  for (const shot of ['main', 'low']) { const o = world(); o.cam.cut(shot); o.cam.px = 0; o.run(1); let n = 0;
    for (const [x, z, px, py] of [[-13, 5, -1, -1], [12, -4, 1, 1], [0, 7, 0.9, -0.9], [-6, 0, -0.7, 0.8], [30, 9, 1, 0]]) { o.s.her.pos.x = x; o.s.her.pos.z = z; o.s.her.walking = n % 2 === 0; o.s.using = n % 3 === 1 ? o.thing(x + 2, 1, z) : null; o.cam.px = px; o.cam.py = py; o.run(1.5, () => inside(o.cam, shot)); n++; }
    assert.ok(o.cam.nearness > 0.1); }
});
test('colour needs the whole picture, and so do thinking, a hint, and a shot that says so', () => {
  const o = world(), go = () => { o.s.using = o.thing(-2.4, 1.2, 1.4); o.run(3); o.s.using = null; assert.ok(o.cam.nearness > 0.3); };
  o.run(1); go(); o.s.flood = true; o.run(4); assert.ok(o.cam.nearness < 0.02); o.s.flood = false; go(); o.run(17); assert.ok(o.cam.nearness < 0.02); go(); o.lens.wide(8); o.run(4); assert.ok(o.cam.nearness < 0.02); o.run(5);
  o.cam.cut('still'); o.s.using = o.thing(-2.4, 1.2, 1.4); o.run(3); assert.equal(o.cam.nearness, 0);
});
test('what lies in the foreground, behind the near eye, comes back when she points down', () => {
  const o = world(), q = { x: 0, y: 0 }, f = [-1, 0, 7.4]; o.cam.project(...f, q); assert.ok(q.y < 720 && q.y > 500, `${q.y}`); o.run(1); o.s.her.pos.z = -8; o.s.her.walking = true; o.run(1); o.s.her.walking = false; o.run(2);
  assert.ok(!(o.cam.project(...f, q) && q.y < 720)); o.cam.py = 1; o.run(2.5); assert.ok(o.cam.project(...f, q) && q.y < 720 && q.y > 0, `${q.y}`);
});
test('pointing to the side brings the side', () => {
  const o = world(), q = { x: 0, y: 0 }; o.run(1); o.s.her.walking = true; o.run(1); o.s.her.walking = false; o.run(2); o.cam.project(11, 1, 0, q); assert.ok(q.x > 1280, 'it is outside first'); o.cam.px = 1; o.run(2.5); o.cam.project(11, 1, 0, q); assert.ok(q.x < 1280, `${q.x}`);
});
const { Thicket } = await load('src/core/thicket.ts');
/** An upright board, 1.6 m wide and 2 m high, as the world's geometry stores it (aux z = kind). */
function board(x, y, z, kind = 1) {
  const p = new Float32Array([x - 0.8, y, z, x + 0.8, y, z, x + 0.8, y + 2, z, x - 0.8, y + 2, z]), a = new Float32Array(16); for (let i = 0; i < 4; i++) a[i * 4 + 2] = kind;
  const at = { position: { array: p, itemSize: 3, count: 4 }, aux: { array: a, itemSize: 4, count: 4 } };
  return { isMesh: true, userData: {}, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }, geometry: { index: { array: [0, 1, 2, 0, 2, 3] }, getAttribute: (n) => at[n] } };
}
test('it stays back when grass would come between, and does not mind water or ground', () => {
  const at = (kind) => { const o = world(), t = new Thicket(); for (const _ of t.fill({ children: [board(-2.55, 3.4, 14, kind)] }, 0, 0, 0)); o.s.thicket = t; o.run(1); o.s.using = o.thing(-2.4, 1.2, 1.4); o.run(3); return o; };
  const free = at(2), grass = at(1); assert.ok(free.cam.nearness > 0.4, `free ${free.cam.nearness}`); assert.ok(grass.cam.nearness < free.cam.nearness - 0.05, `grass ${grass.cam.nearness}`);
  const e = grass.cam.cam.position; assert.ok([0.35, 0.92].filter((h) => grass.s.thicket.blocks(e.x, e.y, e.z, -4, h, 2, 0.8)).length < 2);
});
test('from a near picture of a wide shot to a close shot: she stays in the picture all the way', () => {
  const o = world(), q = { x: 0, y: 0 }; o.cam.cut('low'); o.s.her.pos.x = -2; o.s.her.pos.z = 1; o.run(1.2); o.s.using = o.thing(-1, 1, 1); o.run(3); assert.ok(o.cam.nearness > 0.5, `${o.cam.nearness}`);
  let worst = 99; void o.cam.play('close', 1.1); o.run(2.5, () => { worst = Math.min(worst, o.cam.dist); assert.ok(o.cam.project(-2, 0.6, 1, q) && q.x > 0 && q.x < 1280 && q.y > 0 && q.y < 720, `${q.x} ${q.y}`); }); assert.ok(worst > 4, `${worst}`);
});

// ── the word in the hand: a row of throws is one picture
const seen = (o, x, y, z) => { const q = { x: 0, y: 0 }; return o.cam.project(x, y, z, q) && q.x >= 0 && q.x <= 1280 && q.y >= 0 && q.y <= 720; };
/** A thing, how high the joke on it reaches, and she. */
const holds = (o, [x, y, z, high, side]) => { for (const s of [-1, 1]) for (const h of [0, high]) assert.ok(seen(o, x + s * side * 0.99, y + h, z), `(${x}, ${y + h}, ${z}) is not in the picture`); const p = o.s.her.pos; assert.ok(seen(o, p.x, p.y, p.z) && seen(o, p.x, p.y + 1.2, p.z), 'she is not in the picture'); };
const place = (o) => [...o.cam.in_].slice(0, 3).map((x) => Number(x.toFixed(4)));
test('ten throws at one thing end at the framing of the first, with the joke in the picture', () => {
  const o = world(), J = [-2.2, 0, 1.6, 2.9, 0.8]; o.run(2); o.s.using = o.thing(-2.4, 1.2, 1.4); o.run(3); o.s.using = null;
  let first = null; for (let i = 0; i < 10; i++) { o.lens.joke(...J, 3.4); o.run(1); o.lens.joke(...J, 2); o.run(2.4); holds(o, J); first ??= place(o); assert.deepEqual(place(o), first, `throw ${i + 1}`); }
  assert.ok(o.cam.nearness > 0.05); inside(o.cam, 'main');
});
test('throws at many things: it only ever steps back, and all of the last ones are in it', () => {
  const o = world(), all = [[-2.2, 0, 1.6, 2.6, 0.7], [0, 0, 0, 2.2, 0.7], [2.5, 0, -1, 3.4, 1], [-5, 0, 0, 1.6, 0.5]]; o.run(2); let near = Infinity;
  for (let i = 0; i < 12; i++) { const J = all[i % 4]; o.lens.joke(...J, 3.4); o.run(3.2); holds(o, J); if (i) assert.ok(o.cam.nearness <= near + 1e-4, `throw ${i + 1} went nearer: ${near} ${o.cam.nearness}`); near = o.cam.nearness; }
  for (const J of all) holds(o, J); const at = place(o); o.lens.joke(...all[1], 3.4); o.run(3.4); assert.deepEqual(place(o), at);
  o.run(9); assert.ok(o.cam.nearness < near + 1e-6); inside(o.cam, 'main');
});

test('while she aims with a leaf nothing moves under her hand, not even a move that has begun; at the rim everything is shown', () => {
  const o = world(); o.run(2); o.s.using = o.thing(-2.4, 1.2, 1.4); o.run(3); o.s.using = null; o.run(0.3); o.cam.px = 0.2; o.cam.py = 0.3; o.lens.still = 2; o.run(1 / 60);
  const q = { x: 0, y: 0 }, at = () => { o.cam.project(-2.4, 1.2, 1.4, q); return [q.x, q.y]; }, [x, y] = at(); o.run(2.5, () => { o.lens.still = 2; o.cam.px = Math.sin(o.lens.since * 3) * 0.6; const [a, b] = at(); assert.ok(Math.hypot(a - x, b - y) < 0.01, `${a - x} ${b - y}`); });
  o.cam.px = 0.97; o.run(4, () => { o.lens.still = 2; }); assert.ok(o.cam.nearness < 0.01, String(o.cam.nearness));
});

test('while she pulls a leaf with the button down nothing moves at all: not at the rim over a place that takes it, not with the pointer, not because of a glide that has begun', () => {
  const o = world(); o.cam.shots.main.parallax = 1; o.cam.cut('main'); o.run(2); o.s.using = o.thing(-2.4, 1.2, 1.4); o.run(1); const q = { x: 0, y: 0 }, at = () => { o.cam.project(-2.4, 1.2, 1.4, q); return [q.x, q.y]; };
  void o.cam.play({ ...SHOTS.main, look: [3, 1.6, 0], parallax: 1 }, 2); o.run(0.4); o.lens.grip = o.lens.takes = true; o.lens.still = 0.5; o.run(1 / 60); const [x, y] = at();
  o.run(3, () => { o.lens.still = 0.5; o.cam.px = -0.99; o.cam.py = Math.sin(o.lens.since) * 0.9; const [a, b] = at(); assert.ok(Math.hypot(a - x, b - y) < 0.01, `${a - x} ${b - y}`); });
  o.lens.grip = o.lens.takes = false; o.lens.still = 0; o.s.using = null; o.run(6); const [a, b] = at(); assert.ok(Math.hypot(a - x, b - y) > 20, 'and then it goes on'); assert.equal(o.cam.moving, false);
});
