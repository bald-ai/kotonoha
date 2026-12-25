// Whoever opens the game finds her in the picture, wherever she was when it was closed (src/core/found.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { CameraRig } = await load('src/core/camera.ts'), { Found } = await load('src/core/found.ts'), { Vector3 } = await import('three');
const SHOTS = { main: { look: [0, 1.6, 0], yaw: 0, pitch: 15, fov: 20, frame: [26.6, 14.96], parallax: 0 }, stage: { look: [0, 3, 0], yaw: 0, pitch: 3, fov: 22, frame: [12, 6.75], parallax: 0 }, eye: { eye: [0, 2, 3], look: [0, 2, 0], fov: 40 } };
function world(shot, her) {
  const cam = new CameraRig(); cam.shots = SHOTS; cam.resize(1280, 720); cam.cut(shot); cam.update(1 / 60);
  const found = new Found(), s = { cam, her: { pos: new Vector3(...her), walking: false, visible: true, eyeLevel: 0.9, scale: 1 }, presses: 0, keys: false, scripted: false, free: true, only: false, width: 1280, height: 720 };
  const run = (t) => { for (let i = 0; i < t * 60; i++) { found.update(1 / 60, s); cam.update(1 / 60); } }, sees = () => { const q = { x: 0, y: 0 }; return cam.project(s.her.pos.x, s.her.pos.y + 0.5, s.her.pos.z, q) && q.x > 0 && q.x < 1280 && q.y > 0 && q.y < 720; };
  return { cam, found, s, run, sees };
}
test('she stands beside the picture: the view of this place that has her in it, at once', () => { const o = world('stage', [9, 0, 2]); assert.ok(!o.sees()); o.found.arrive(true); o.run(0.05); assert.ok(o.sees()); assert.equal(o.cam.shot, SHOTS.main); });
test('no view has her: the camera turns to her', () => { const o = world('main', [60, 8, -30]); o.found.arrive(true); o.run(0.05); assert.ok(o.sees()); });
test('she is in the picture, she has just arrived, or the scene is the director: nothing moves', () => {
  let o = world('main', [2, 0, 1]); o.found.arrive(true); o.run(4); assert.equal(o.found.helped, 0);
  o = world('stage', [9, 0, 2]); o.found.arrive(false); o.run(4); assert.equal(o.found.helped, 0);
  o = world('stage', [9, 0, 2]); o.s.scripted = true; o.found.arrive(true); o.run(4); assert.equal(o.found.helped, 0);
});
test('the scene takes its picture again a moment later: once more, gliding', () => { const o = world('stage', [9, 0, 2]); o.found.arrive(true); o.run(0.05); o.run(0.6); o.cam.cut('stage'); o.run(2.2); assert.ok(o.sees()); });
test('when she walks back into the picture of the scene it is given back', () => { const o = world('stage', [9, 0, 2]); o.found.arrive(true); o.run(1); o.s.her.pos.set(1, 0, 0.5); o.s.her.pos.y = 0.6; o.s.her.walking = true; o.run(3); assert.equal(o.cam.shot, SHOTS.stage); });
test('the scene sends her to her place first: then it looks; whoever plays herself is left alone', () => {
  let o = world('stage', [6, 0, 2]); o.found.arrive(true); o.s.her.walking = true; for (let x = 6; x < 9; x += 0.05) { o.s.her.pos.x = x; o.run(0.02); } o.run(3); assert.equal(o.found.helped, 0); o.s.her.walking = false; o.run(1.6); assert.ok(o.sees());
  o = world('stage', [6, 0, 2]); o.found.arrive(true); o.s.presses = 1; o.run(0.1); o.s.her.pos.x = 9; o.run(3); assert.equal(o.found.helped, 0);
});
