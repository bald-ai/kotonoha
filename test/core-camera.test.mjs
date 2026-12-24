// Looking stones: the landscape spells a sign from ONE spot. The rig must put the eye exactly there, in any window, whatever happened before.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { CameraRig } = await load('src/core/camera.ts');
const MAIN = { look: [0, 4.6, -6], yaw: 0, pitch: 8.7, fov: 31, frame: [41.9, 23.6], follow: 0.6 };
const C = { eye: [-7.5, 1.45, -3.5], look: [2.5, 3.85, -3.5], fov: 34 };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
function rig(w, h) { const r = new CameraRig(); r.shots = { main: MAIN, C }; r.resize(w, h); r.target = { pos: { x: -12, y: 0, z: 9 } }; r.cut('main'); r.px = 0.9; r.py = -0.7; r.zoom = 1.4; for (let i = 0; i < 60; i++) r.update(1 / 60); return r; }

for (const [w, h] of [[1920, 1080], [1024, 768], [390, 844], [2560, 1080]]) {
  test(`a fixed eye is exact on arrival at ${w}x${h}`, () => {
    const r = rig(w, h);
    void r.play('C', 1.2);
    for (let i = 0; i < 80; i++) r.update(1 / 60);
    near(r.cam.position.x, C.eye[0]); near(r.cam.position.y, C.eye[1]); near(r.cam.position.z, C.eye[2]);
    const p = { x: 0, y: 0 };
    assert.ok(r.project(...C.look, p)); near(p.x, w / 2, 1e-3); near(p.y, h / 2, 1e-3);
    // The width of the 16:9 picture is always in view.
    const half = Math.tan((r.cam.fov * Math.PI) / 360) * (w / h);
    assert.ok(half >= Math.tan((34 * Math.PI) / 360) * (16 / 9) - 1e-9);
  });
}
test('turning the phone while looking keeps the eye in place', () => {
  const r = rig(844, 390); r.cut('C'); r.resize(390, 844); r.update(1 / 60);
  near(r.cam.position.x, C.eye[0]); near(r.cam.position.z, C.eye[2]);
});
test('and back again: main follows and zooms as before', () => {
  const r = rig(1280, 720), a = r.cam.position.clone();
  r.cut('C'); r.cut('main'); for (let i = 0; i < 400; i++) r.update(1 / 60);
  near(r.cam.position.distanceTo(a), 0, 0.3);
});
test('from following her to a close-up and back: straight there, never past it', () => {
  const r = new CameraRig(); r.resize(1600, 900); r.target = { pos: { x: 12.6, y: 0.8, z: 3.6 } };
  r.shots = { play: { look: [-4, 3.5, -1], yaw: 0, pitch: 8, fov: 31, frame: [29, 16.3], follow: 0.85, dead: [0.22, 0.2], limit: [-9.5, -4, 8.5, 2.5] }, big: { look: [13.6, 1.4, 4.7], yaw: -6, pitch: 9, fov: 26, frame: [5.7, 3.2] } };
  r.cut('play'); for (let i = 0; i < 200; i++) r.update(1 / 60);
  let last = r.look.x; near(last, 8.5, 0.05);
  void r.play('big', 1.7); for (let i = 0; i < 110; i++) { r.update(1 / 60); assert.ok(r.look.x >= last - 1e-3 && r.look.x < 13.61, `${r.look.x} after ${last}`); last = r.look.x; }
  near(last, 13.6, 0.01);
  void r.play('play', 1.8); let low = 99; for (let i = 0; i < 240; i++) { r.update(1 / 60); low = Math.min(low, r.look.x); }
  near(r.look.x, 8.5, 0.05); assert.ok(low > 8.2, `swings out to ${low}`);
});
test('holds() says of a shot what the picture itself would show', () => {
  const S = { look: [2, 1.5, -1], yaw: 25, pitch: 18, fov: 22, frame: [14, 8], tall: { frame: [9, 13] } };
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    const r = new CameraRig(), q = { x: 0, y: 0 }; r.shots = { main: S, C }; r.resize(w, h); r.cut('main'); let yes = 0, no = 0;
    for (let i = 0; i < 400; i++) {
      const p = { x: 2 + Math.sin(i * 12.9) * 9, y: 1.5 + Math.sin(i * 7.7) * 6, z: Math.cos(i * 3.1) * 9 }, inside = r.project(p.x, p.y, p.z, q) && q.x >= w * 0.05 && q.x <= w * 0.95 && q.y >= h * 0.05 && q.y <= h * 0.95;
      assert.equal(r.holds(S, [p]), inside, `${p.x} ${p.y} ${p.z} at ${q.x} ${q.y}`); if (inside) yes++; else no++;
    }
    assert.ok(yes > 20 && no > 20, `${yes} ${no}`); assert.equal(r.holds(C, [{ x: 2.5, y: 3.85, z: -3.5 }]), false, 'a fixed eye is a view of its own');
  }
});
