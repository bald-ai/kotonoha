// What the drawing code relies on: views, the light's view, a camera that rests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Frustum, Matrix4, OrthographicCamera, PerspectiveCamera, Sphere, Vector3 } from 'three';
import { load } from './_load.mjs';

const { View } = await load('src/core/lean.ts');
const { LightView } = await load('src/core/shadow.ts');
const { CameraRig } = await load('src/core/camera.ts');
const rnd = (() => { let s = 7; return (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); }; })();
const close = (a, b, eps, what) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} should be ${b}`);

test('a view knows what is outside, like three does', () => {
  const cam = new PerspectiveCamera(20, 16 / 9, 1, 300); cam.position.set(12, 14, 30); cam.lookAt(0, 1, 0); cam.updateMatrixWorld();
  const v = new View(); v.set(cam.matrixWorldInverse.elements, cam.projectionMatrix.elements);
  assert.equal(v.ver, 1);
  const f = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  let inside = 0;
  for (let i = 0; i < 2000; i++) {
    const c = new Vector3(rnd(-30, 30), rnd(-10, 25), rnd(-40, 40)), r = rnd(0.1, 3), p = v.planes; let out = false;
    for (let k = 0; k < 24; k += 4) if (p[k] * c.x + p[k + 1] * c.y + p[k + 2] * c.z + p[k + 3] < -r) out = true;
    const want = !f.intersectsSphere(new Sphere(c, r));
    assert.equal(out, want); if (!out) inside++;
  }
  assert.ok(inside > 50 && inside < 1900);
});

test('looking down the light gives the same picture as a camera of three', () => {
  for (const s of [[0.5, 0.7, 0.4], [-0.9, 0.3, -0.2], [0.02, 0.999, 0.03], [0, 1, 0], [0, 0.4, -1]]) {
    const f = new Vector3(...s).normalize(), r = Math.abs(f.y) > 0.99 ? new Vector3(f.y, -f.x, 0) : new Vector3(f.z, 0, -f.x); r.normalize();
    const u = new Vector3().crossVectors(f, r); close(r.dot(f), 0, 1e-9, 'square'); close(u.length(), 1, 1e-9, 'unit');
    const at = new Vector3(3, 1, -2), w = 9, h = 7, d = 40, cam = new OrthographicCamera(-w, w, h, -h, 0, d);
    cam.position.copy(at).addScaledVector(f, 20); cam.up.copy(u); cam.lookAt(at); cam.updateMatrixWorld();
    const m = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), v = new LightView(), out = new Matrix4();
    v.turn(r, u, f); v.aim(r.dot(at), u.dot(at), f.dot(at) + 20, w, h, d, out);
    const mine = new Matrix4().multiplyMatrices(new Matrix4().fromArray(v.p), new Matrix4().fromArray(v.v));
    for (let i = 0; i < 40; i++) {
      const p = new Vector3(rnd(-10, 10), rnd(-4, 9), rnd(-10, 10)), a = p.clone().applyMatrix4(m), b = p.clone().applyMatrix4(mine), c = p.clone().applyMatrix4(out);
      for (const k of ['x', 'y', 'z']) { close(b[k], a[k], 1e-5, `${s} ${k}`); close(c[k], a[k] * 0.5 + 0.5, 1e-5, `${s} map ${k}`); }
    }
  }
});

test('nothing is recomputed for a light that follows someone who stands still', () => {
  const v = new LightView(), out = new Matrix4(); v.turn(new Vector3(1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, 1, 0));
  v.aim(1, 2, 3, 9, 9, 54, out); const n = v.ver; v.aim(1, 2, 3, 9, 9, 54, out); assert.equal(v.ver, n);
  v.aim(1.1, 2, 3, 9, 9, 54, out); assert.equal(v.ver, n + 1);
});

test('the camera comes to rest, and wakes up for everything it answers to', () => {
  const c = new CameraRig(), t = { pos: new Vector3(0, 0, 0) }, run = (s) => { for (let i = 0; i < s * 60; i++) c.update(1 / 60); return c.version; };
  c.target = t; c.shots = { main: { look: [0, 1, 0], yaw: 20, frame: [16, 9], follow: 0.8 }, gate: { look: [4, 1, 0], frame: [8, 5] } }; c.resize(1280, 720); c.cut('main');
  const rests = (why) => { const a = run(8), b = run(1); assert.equal(b, a, `still moving after ${why}`); };
  const wakes = (why, fn) => { const a = c.version; fn(); assert.ok(run(0.1) > a, `${why} should move the picture`); rests(why); };
  rests('a cut');
  wakes('the player', () => { t.pos.x = 9; }); wakes('the pointer', () => { c.px = 0.8; }); wakes('the zoom', () => { c.zoom = 1.4; }); wakes('a shake', () => c.shake(0.4)); wakes('the window', () => c.resize(700, 900));
  wakes('a move', () => { void c.play('gate', 1); }); wakes('the floor', () => { c.cut('main'); c.floorY = 2; });
  // At rest it is where it would have been without the rest: 9 m to the right, outside the dead zone.
  const p = { x: 0, y: 0 }; assert.ok(c.project(t.pos.x, 0.5, t.pos.z, p)); assert.ok(p.x > 0 && p.x < 700, `she is in the picture (${p.x})`);
});

test('a texture read that only some pixels need carries its own level (textureLod with lodN / lodP)', async () => {
  // Direct3D pulls plain texture() reads out of their branch and makes every pixel on the screen pay for every material.
  const { WORLD_FRAG } = await load('src/core/look.ts'), bad = []; let depth = 0;
  for (const line of WORLD_FRAG.slice(WORLD_FRAG.lastIndexOf('void main()')).split('\n')) {
    if ((depth > 1 || /^\s*(?:\}?\s*else\s+)?if\s*\(/.test(line)) && /\btexture\(/.test(line)) bad.push(line.trim().slice(0, 140));
    depth += line.split('{').length - line.split('}').length;
  }
  assert.deepEqual(bad, []);
});

test('somebody with joints is left out only when nothing of them can be seen', async () => {
  const { Puppet, Rig } = await load('src/core/puppet.ts'), { Geo } = await load('src/kit/geo.ts'), { Lean } = await load('src/core/lean.ts');
  const rig = new Rig([['hips', null, [0, 0.5, 0]], ['chest', 'hips', [0, 0.8, 0]], ['arm', 'chest', [0.2, 1.1, 0]], ['hand', 'arm', [0.7, 1.1, 0]]]), g = new Geo(3), id = rig.id;
  g.box(0.4, 0.5, 0.3, { joint: id.hips }).move(0, 0.3, 0); g.sphere(0.25, { joint: id.chest }).move(0, 1.2, 0); g.cyl(0.06, 0.04, 0.6, { rings: 4 }).skin(id.arm, id.hand).rotZ(-1.5).move(0.4, 1.1, 0);
  const who = new Puppet(rig, g.bake()), P = g.bake().getAttribute('position').array, B = who.mesh.geometry.getAttribute('bone').array, J = who.joints, v = new View(), cam = new PerspectiveCamera(20, 16 / 9, 1, 300);
  cam.position.set(12, 14, 30); cam.lookAt(0, 1, 0); cam.updateMatrixWorld(); v.set(cam.matrixWorldInverse.elements, cam.projectionMatrix.elements);
  const out = (m) => Lean.prototype.outside.call({ view: v }, m, { still: false }), at = (j, i, r) => J[j * 12 + r * 4] * P[i * 3] + J[j * 12 + r * 4 + 1] * P[i * 3 + 1] + J[j * 12 + r * 4 + 2] * P[i * 3 + 2] + J[j * 12 + r * 4 + 3];
  let gone = 0, there = 0, close = 0; const p = v.planes;
  for (let n = 0; n < 1500; n++) {
    for (const j of who.list) { j.rx = rnd(-2, 2); j.ry = rnd(-3, 3); j.rz = rnd(-2, 2); j.x = rnd(-0.2, 0.2); j.sx = rnd(0.4, 1.8); j.sy = rnd(0.4, 1.8); j.sz = rnd(0.4, 1.8); }
    who.place({ x: rnd(-24, 24), y: rnd(-6, 12), z: rnd(-25, 30) }, rnd(-3, 3), rnd(0.5, 1.6));
    const sides = [1, 1, 1, 1, 1, 1]; for (let i = 0; i < B.length / 4; i++) { const w = B[i * 4 + 2] / 255, q = [0, 1, 2].map((r) => at(B[i * 4], i, r) * (1 - w) + at(B[i * 4 + 1], i, r) * w); for (let k = 0; k < 6; k++) if (p[k * 4] * q[0] + p[k * 4 + 1] * q[1] + p[k * 4 + 2] * q[2] + p[k * 4 + 3] >= 0) sides[k] = 0; }
    const hidden = sides.some((s) => s === 1), left = out(who.mesh); assert.equal(out(who.shadow), left);
    if (left) { gone++; assert.ok(hidden, 'left out although a part of them is in the picture'); } else if (hidden) close++; else there++;
  }
  assert.ok(gone > 200 && there > 200 && close < gone, `${gone} left out, ${there} in the picture, ${close} drawn for nothing`);
  who.place({ x: 500, y: 0, z: 0 }, 0, 1); assert.equal(out(who.mesh), true); who.mesh.material = who.shadow.material; assert.equal(out(who.mesh), false, 'another skin may move points: always drawn');
  const wild = new Puppet(rig, g.bake(), { vert: 'wp.y += 9.;' }); wild.place({ x: 500, y: 0, z: 0 }, 0, 1); assert.equal(out(wild.mesh), false); assert.equal(out(wild.shadow), true);
});
