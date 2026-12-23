import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Geo, rng, circle, rect, curve, scatter, noise3, inPoly } = await load('src/kit/geo.ts');

/** Signed volume, plus how many edges lack a matching opposite edge (0 = watertight). */
function check(g) {
  const p = g.pos, idx = g.idx, key = (v) => [0, 1, 2].map((k) => Math.round(p[v * 3 + k] * 5000)).join(',');
  let vol = 0; const edges = new Map();
  for (let i = 0; i < g.ni; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    vol += (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6;
    for (let e = 0; e < 3; e++) {
      const u = key(idx[i + e]), v = key(idx[i + ((e + 1) % 3)]); if (u === v) continue;
      const f = `${u}|${v}`, r = `${v}|${u}`;
      if (edges.get(r)) edges.set(r, edges.get(r) - 1); else edges.set(f, (edges.get(f) ?? 0) + 1);
    }
  }
  return { vol, open: [...edges.values()].reduce((a, b) => a + b, 0) };
}
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

const solids = {
  box: [(g) => g.box(2, 3, 4), 24, 1e-3],
  bevelled: [(g) => g.box(2, 3, 4, { bevel: 0.1 }), 24, 0.4],
  puffy: [(g) => g.box(2, 3, 4, { bevel: 0.1, smooth: true }), 24, 0.4],
  cyl: [(g) => g.cyl(1, 1, 2, { sides: 64 }), Math.PI * 2, 0.02],
  cylBevel: [(g) => g.cyl(1, 0.5, 2, { sides: 24, bevel: 0.05, rings: 4 }), 3.6, 0.2],
  cone: [(g) => g.cone(1, 3, { sides: 64 }), Math.PI, 0.01],
  coneDown: [(g) => g.cyl(0, 1, 3, { sides: 64 }), Math.PI, 0.01],
  prism: [(g) => g.prism(4, Math.SQRT1_2, 1), 1, 1e-3],
  flatCyl: [(g) => g.cyl(1, 1, 2, { sides: 32, flat: true }), Math.PI * 2, 0.05],
  sphere: [(g) => g.sphere(1, { seg: 48 }), 4.18879, 0.03],
  ico: [(g) => g.ico(1, 4), 4.18879, 0.03],
  icoFlat: [(g) => g.ico(1, 1, { flat: true }), 3.66, 0.02],
  bowl: [(g) => g.lathe([[0, 0], [1, 0.2], [1.2, 1], [1.1, 1], [0.9, 0.3], [0, 0.1]], { sides: 24 }), 0.8, 0.5],
  extrude: [(g) => g.extrude(rect(2, 3), 2), 12, 1e-3],
  extrudeRound: [(g) => g.extrude(circle(1, 64), 2, { bevel: 0.02 }), Math.PI * 2, 0.05],
  extrudeCW: [(g) => g.extrude([...rect(2, 3)].reverse(), 2), 12, 1e-3],
  extrudeHole: [(g) => g.extrude(rect(4, 4), 1, { holes: [rect(2, 2)] }), 12, 1e-3],
  extrudeHoleBevel: [(g) => g.extrude(rect(4, 4), 1, { holes: [rect(2, 2)], bevel: 0.05 }), 12, 0.2],
  extrudeL: [(g) => g.extrude([[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]], 1), 3, 1e-3],
  plate: [(g) => g.plate([[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]], 0.5), 1.5, 1e-3],
  tube: [(g) => g.tube(curve([[0, 0, 0], [1, 1, 0], [2, 0, 1]], 20), 0.2, { sides: 12 }), 0.33, 0.06],
  tubeUp: [(g) => g.tube([[0, 0, 0], [0, 1, 0], [0, 2, 0]], 0.5, { sides: 32 }), Math.PI / 2, 0.02],
  torus: [(g) => g.tube(circle(2, 48).map(([x, z]) => [x, 0, z]), 0.3, { sides: 24, closed: true }), 2 * Math.PI ** 2 * 2 * 0.09, 0.1],
  terrain: [(g) => { g.terrain(4, 4, 8, 8, () => 1, { skirt: 0 }); g.quad([-2, 0, -2], [2, 0, -2], [2, 0, 2], [-2, 0, 2]).cuts(8, 'x').cuts(8, 'z'); return g.all(); }, 16, 1e-3],
  rod: [(g) => g.rod([1, 2, 3], [4, 6, 3], 0.5, { sides: 48 }), Math.PI * 0.25 * 5, 0.03],
  beam: [(g) => g.beam([1, 2, 3], [1, 2, 9], 0.5, 0.25), 0.75, 1e-3],
  cuts: [(g) => g.box(1, 4, 1).cuts(7), 4, 1e-3],
  smoothed: [(g) => g.box(1, 1, 1, { bevel: 0.1 }).smooth(50), 1, 0.1],
};
for (const [name, [make, vol, tol]] of Object.entries(solids)) {
  test(`${name}: right volume, faces outward, watertight`, () => {
    const g = new Geo(3); make(g);
    const r = check(g);
    near(r.vol, vol, tol, 'volume'); assert.equal(r.open, 0, 'open edges');
    for (const x of g.normals()) assert.ok(Number.isFinite(x));
  });
}
test('deformers keep solids closed and the right way out', () => {
  const g = new Geo(5);
  g.box(0.6, 4, 0.6, { bevel: 0.05 }).cuts(12).taper(0.4).twist(1.2).bend(1.1, 0.7).jitter(0.02).noise(0.05, 2).rotX(0.4).rotY(1).rotZ(-0.3).move(4, 1, 2);
  const r = check(g); assert.equal(r.open, 0); assert.ok(r.vol > 0.5 && r.vol < 1.3, String(r.vol));
  const h = new Geo(5); h.cyl(0.3, 0.2, 2, { rings: 8 }).mirror('x').scale(1, 2, 1); assert.ok(check(h).vol > 0);
});
test('bend leans towards dir and keeps the foot in place', () => {
  const g = new Geo(1), p = g.cyl(0.1, 0.1, 2, { rings: 16 }).bend(Math.PI / 2), b = p.bounds();
  near(b.max[0], 2 / (Math.PI / 2), 0.11, 'reach'); near(b.min[0], -0.1, 0.02, 'foot'); near(b.max[1], 1.27 + 0.1, 0.05, 'height');
});
test('normals: smooth sphere points outward, box is hard, 24 vertices', () => {
  const g = new Geo(1); g.sphere(1, { seg: 16 }); const n = g.normals();
  for (let i = 0; i < g.nv; i++) { const d = n[i * 3] * g.pos[i * 3] + n[i * 3 + 1] * g.pos[i * 3 + 1] + n[i * 3 + 2] * g.pos[i * 3 + 2]; assert.ok(d > 0.98, String(d)); }
  const b = new Geo(1); b.box(1, 1, 1); assert.equal(b.nv, 24);
  const bn = b.normals(); for (let i = 0; i < 24; i++) near(Math.max(Math.abs(bn[i * 3]), Math.abs(bn[i * 3 + 1]), Math.abs(bn[i * 3 + 2])), 1, 1e-6, 'axis normal');
});
test('smooth(crease) keeps 90 degree edges hard and joins soft ones', () => {
  const g = new Geo(1); g.box(1, 1, 1).smooth(40); assert.equal(g.nv, 24);
  const h = new Geo(1); h.cyl(1, 1, 1, { sides: 24, flat: true }).smooth(40); const nn = h.normals(); for (let i = 0; i < h.nv; i++) { const y = Math.abs(nn[i * 3 + 1]); assert.ok(y < 1e-3 || y > 0.999); } assert.ok(h.nv < 24 * 7);
});
test('cone faces up: poly, terrain, ribbon and sheet show their upper side', () => {
  const up = (f) => { const g = new Geo(1); f(g); const n = g.normals(); return n[1]; };
  near(up((g) => g.quad([0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0])), 1, 1e-6, 'quad');
  near(up((g) => g.terrain(2, 2, 2, 2, () => 0)), 1, 1e-6, 'terrain');
  near(up((g) => g.ribbon([[0, 0, 0], [1, 0, 0], [2, 0, 0]], 1, { double: false })), 1, 1e-6, 'ribbon');
  near(up((g) => g.sheet(2, 2, (u, v) => [v, 0, u])), 1, 1e-6, 'sheet');
});
test('brush, ids, groups, copies and bake', () => {
  const g = new Geo(9); g.paint({ color: '#ff8000', word: 5, kind: 'wood', sway: 0.5, shade: 0.5 });
  const a = g.box(1, 1, 1), b = g.box(1, 1, 1, { color: 0x0000ff, id: 77 }), c = g.group(() => { g.box(1, 1, 1); g.box(1, 1, 1); }, { oneId: true, word: 6 });
  assert.deepEqual([...g.col.slice(0, 4)], [255, 128, 0, 128]); assert.deepEqual([...g.aux.slice(0, 3)], [5 + 64, 128, 7]);
  assert.equal(g.aux[b.v0 * 4 + 3], 77); assert.notEqual(g.aux[a.v0 * 4 + 3], g.aux[c.v0 * 4 + 3]); assert.equal(g.aux[c.v0 * 4 + 3], g.aux[(c.v1 - 1) * 4 + 3]); assert.equal(g.aux[c.v0 * 4] & 63, 6); assert.equal(g.aux[c.v0 * 4] >> 6, 1);
  g.box(1, 1, 1); assert.equal(g.aux[(g.nv - 1) * 4] & 63, 5);
  const e = g.group(() => { g.box(1, 1, 1); g.box(1, 1, 1); }, { line: 'bold' }); assert.equal(g.aux[e.v0 * 4 + 3] >> 2, g.aux[(e.v1 - 1) * 4 + 3] >> 2); assert.notEqual(g.aux[e.v0 * 4 + 3], g.aux[(e.v1 - 1) * 4 + 3]); assert.equal(g.aux[e.v0 * 4] >> 6, 2);
  e.paint({ word: 9 }); assert.equal(g.aux[e.v0 * 4], 9 + 128);
  const d = a.copy().move(5, 0, 0); assert.equal(d.bounds().min[0], 4.5); assert.equal(a.bounds().min[0], -0.5);
  const h = new Geo(2); h.merge(g).move(0, 3, 0); const geo = h.bake();
  assert.equal(geo.getAttribute('position').count, g.nv); assert.equal(geo.index.count, g.ni); assert.equal(geo.getAttribute('color').normalized, true); assert.equal(geo.getAttribute('aux').normalized, false);
  assert.ok(geo.boundingSphere.radius > 1);
});
test('same seed, same mesh; different seed, different mesh', () => {
  const make = (s) => { const g = new Geo(s); g.ico(1, 3).noise(0.3, 1.2).jitter(0.05); g.box(g.rnd.range(1, 2), 1, 1); return [...g.pos.slice(0, g.nv * 3)].join(); };
  assert.equal(make(4), make(4)); assert.notEqual(make(4), make(5));
  const r = rng(1), q = rng(1); assert.equal(r(), q()); assert.equal(r.fork(2)(), q.fork(2)());
});
test('uv: along and across', () => {
  const g = new Geo(1); const p = g.ribbon([[0, 0, 0], [2, 0, 0], [5, 0, 0]], 1, { double: false }); assert.deepEqual([...g.uvs.slice(0, 12)], [0, 0, 0, 1, 2, 0, 2, 1, 5, 0, 5, 1]); assert.equal(p.v1, 6);
  const c = new Geo(1); c.cone(1, 2, { sides: 8, caps: false }); let lo = 9, hi = -9; for (let i = 0; i < c.nv; i++) { lo = Math.min(lo, c.uvs[i * 2]); hi = Math.max(hi, c.uvs[i * 2]); } assert.equal(lo, 0); assert.equal(hi, 1);
  const e = new Geo(1); e.extrude(rect(2, 3), 1); let far = 0; for (let i = 0; i < e.ni; i += 3) { const u = [0, 1, 2].map((k) => e.uvs[e.idx[i + k] * 2]); far = Math.max(far, Math.max(...u) - Math.min(...u)); } assert.ok(far <= 3.0001, `one wall spans ${far} m of uv`);
});
test('scatter keeps its distance and stays inside', () => {
  const poly = circle(5, 24), pts = scatter(poly, 150, 0.6, rng(3)); assert.ok(pts.length > 100);
  for (let i = 0; i < pts.length; i++) { assert.ok(inPoly(poly, ...pts[i])); for (let j = 0; j < i; j++) assert.ok(Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) >= 0.6); }
});
test('noise is smooth, bounded and seeded', () => {
  let lo = 1, hi = -1; for (let i = 0; i < 5000; i++) { const n = noise3(i * 0.37, i * 0.11, i * 0.07, 3); lo = Math.min(lo, n); hi = Math.max(hi, n); assert.ok(Math.abs(noise3(i * 0.37 + 1e-4, i * 0.11, i * 0.07, 3) - n) < 1e-3); }
  assert.ok(lo > -1.001 && hi < 1.001 && hi - lo > 1.2);
});
test('150k triangles in one mesh', () => {
  const g = new Geo(1); for (let i = 0; i < 118; i++) g.ico(1, 3).noise(0.2, 1).move(i, 0, 0); const m = g.bake();
  assert.ok(g.tris > 150000); assert.equal(m.index.count, g.ni); assert.ok(m.index.array instanceof Uint32Array); // how long it takes is measured by tools/perf.mjs, not here: this machine is shared
});
test('bounds: the same numbers as three computes', () => {
  const g = new Geo(4); g.ico(1.3, 2).noise(0.3, 1.1).move(3, -2, 0.5); g.box(0.2, 4, 0.3).rotZ(0.4).move(-1, 0.5, 2); const m = g.bake(), c = m.clone(); c.boundingBox = c.boundingSphere = null; c.computeBoundingBox(); c.computeBoundingSphere();
  assert.deepEqual([...m.boundingBox.min, ...m.boundingBox.max, ...m.boundingSphere.center, m.boundingSphere.radius], [...c.boundingBox.min, ...c.boundingBox.max, ...c.boundingSphere.center, c.boundingSphere.radius]);
});
