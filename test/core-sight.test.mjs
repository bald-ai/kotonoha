import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Scene, Mesh, MeshBasicMaterial, Vector3, Geo, CameraRig, Nav, sight, Courier, SmallStone, Fox } = await load('test/_sight-entry.ts');
const { hidden, beside, perch, met, covered } = sight, sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** A floor of 20 x 20 m, a camera in front of it (+Z), and what is asked for. */
function place({ rock = null, pitch = 16, people = [] } = {}) {
  const scene = new Scene(), nav = new Nav(), cam = new CameraRig(), her = new Courier(), ctx = { scene, nav, cam, actors: [her], only: null, player: her };
  nav.area(sq(-10, -10, 10, 10)); if (rock) { const [w, h, d, x, z] = rock, g = new Geo(1); g.box(w, h, d).move(x, 0, z); const m = new Mesh(g.bake(), new MeshBasicMaterial()); m.updateMatrixWorld(); scene.add(m); nav.block(sq(x - w / 2, z - d / 2, x + w / 2, z + d / 2)); }
  cam.resize(1280, 720); cam.shots = { main: { look: [0, 1, 0], frame: [16, 9], yaw: 0, pitch } }; cam.cut('main'); cam.update(0);
  her.nav = nav; her.place([0, 0, -6]); her.update(0);
  for (const [x, z, who] of people) { const a = who ?? new SmallStone({}); a.nav = nav; a.place([x, 0, z], 0); a.update(0); ctx.actors.push(a); }
  return { ctx, her, cam, nav, scene };
}
const angle = (cam, at, p) => { const e = cam.cam.position, a = Math.atan2(e.x - at.x, e.z - at.z) - Math.atan2(p.x - at.x, p.z - at.z); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI; };

test('in the open she is in full view, behind a rock she is not, and in front of it she is', () => {
  const { ctx, her } = place({ rock: [2, 2, 1, 0, 0] });
  assert.equal(hidden(ctx, 5, 0, 0, her), 0); assert.ok(hidden(ctx, 0, 0, -1.2, her) > 0.9); assert.equal(hidden(ctx, 0, 0, 1.2, her), 0);
});
test('a low stone hides her knees only: nothing changes', () => {
  const { ctx, her } = place({ rock: [1.4, 0.35, 0.6, 0, 0] }), at = new Vector3(0, 0.3, 0);
  assert.ok(hidden(ctx, 0, 0, -1.1, her) < 0.45); assert.equal(beside(ctx, her, at, 1.1), null);
});
test('she comes from behind and stops beside the thing, a little towards the camera', () => {
  const { ctx, her, cam, nav } = place({ rock: [1.6, 2, 0.8, 0, 0] }), at = new Vector3(0, 1, -0.25), s = beside(ctx, her, at, 1.4);
  assert.ok(s, 'another place'); const a = angle(cam, at, s); assert.ok(a >= 37 && a <= 96, `angle ${a}`); assert.ok(Math.abs(Math.hypot(s.x, s.z + 0.25) - 1.4) < 0.4); assert.ok(nav.free(s.x, s.z, 0)); assert.ok(hidden(ctx, s.x, s.y, s.z, her) < 0.3);
  her.place([0, 0, 6]); assert.equal(beside(ctx, her, new Vector3(0, 1, 0.25), 1.4), null, 'from the front the usual way is fine');
});
test('nobody stands in somebody else, and somebody in front hides her, too', () => {
  const { ctx, her } = place({ people: [[0, 0]] }), at = ctx.actors[1].pos.clone().setY(0.3), free = beside(ctx, her, at, 0.9); // a very small stone hides little
  assert.equal(free, null);
  const crowd = place({ people: [[0, 0], [0, -1.05]] }), s = beside(crowd.ctx, crowd.her, crowd.ctx.actors[1].pos.clone().setY(0.3), 1); assert.ok(s, 'the place behind him is taken'); for (const a of crowd.ctx.actors.slice(1)) assert.ok(Math.hypot(a.pos.x - s.x, a.pos.z - s.z) > 0.4);
});
test('never over a jump that the usual way does not take', () => {
  const nav = new Nav(), { ctx, her } = place({ rock: [1.6, 2, 0.8, 0, 0] }); nav.area(sq(-10, -10, 10, -0.9)); nav.area(sq(-10, 0.6, 10, 10)); nav.link([4, 0, -1], [4, 0, 0.9], { kind: 'hop', oneWay: true }); ctx.nav = nav; her.nav = nav; her.place([0, 0, -6]);
  const s = beside(ctx, her, new Vector3(0, 1, 0), 1.4); assert.ok(!s || s.z < -0.8, JSON.stringify(s));
});
test('the fox sits beside what it shows: it covers nothing, one can see it, and nobody is near', () => {
  const { ctx, cam } = place({ rock: [0.8, 0.8, 0.8, 0, 0], people: [[1.6, 0.4]] }), fox = new Fox(); fox.nav = ctx.nav; fox.place([-6, 0, 4]); fox.update(0); ctx.actors.push(fox);
  const at = new Vector3(0, 0.5, 0), s = perch(ctx, fox, at, 0.5), a = { x: 0, y: 0 }, b = { x: 0, y: 0 }; assert.ok(s); cam.project(0, 0.5, 0, a); cam.project(s.x, s.y + 0.35, s.z, b);
  assert.ok(Math.abs(a.x - b.x) > 0.5 * cam.pixelsPerMetre(0, 0.5, 0), 'beside it in the picture'); assert.ok(hidden(ctx, s.x, s.y, s.z, fox, 0.75, 0.22) < 0.3); assert.ok(Math.hypot(s.x - 1.6, s.z - 0.4) > 0.7);
});
test('the pointer meets a body where it is, and not behind a wall', () => {
  const { ctx, cam } = place({ people: [[3, 0]] }), o = new Vector3(), d = new Vector3(), p = { x: 0, y: 0 }, a = ctx.actors[1]; cam.project(3, 0.25, 0, p); cam.ray(p.x, p.y, o, d); const t = met(a, o, d, 0.03); assert.ok(t < 1e3); assert.ok(!covered(ctx, o, d, t));
  cam.ray(p.x + 120, p.y, o, d); assert.equal(met(a, o, d, 0.03), Infinity);
  const w = place({ rock: [2, 2, 0.5, 3, 2], people: [[3, 0]] }); w.cam.project(3, 0.25, 0, p); w.cam.ray(p.x, p.y, o, d); const u = met(w.ctx.actors[1], o, d, 0.03); assert.ok(covered(w.ctx, o, d, u));
});
