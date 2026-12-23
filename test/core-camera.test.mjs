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
