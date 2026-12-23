import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const K = await load('src/kit/stage/_test.ts');
const { Geo, Nav, Path, Stage, Lens, arch } = K;

const sane = (g, name) => { for (let i = 0; i < g.nv * 3; i++) if (!Number.isFinite(g.pos[i])) throw new Error(`${name}: broken vertex ${(i / 3) | 0}`); };
const unit = (v) => Math.abs(Math.hypot(...v) - 1) < 1e-3;

// name -> [make, most triangles]
const PROPS = {
  torii: [(g) => arch.torii(g), 3200], toriiStone: [(g) => arch.torii(g, { style: 'stone', rope: false }), 1600],
  kasuga: [(g) => arch.stoneLantern(g), 1600], yukimi: [(g) => arch.stoneLantern(g, { kind: 'yukimi' }), 1600], paperLantern: [(g) => arch.paperLantern(g), 500],
  archBridge: [(g) => arch.archBridge(g), 3400], plankBridge: [(g) => arch.plankBridge(g), 1800], slabBridge: [(g) => arch.slabBridge(g), 200],
  signStone: [(g) => arch.signStone(g), 900], milestone: [(g) => arch.milestone(g, { old: true }), 900], seat: [(g) => arch.seat(g, { mark: 'moon' }), 500], stele: [(g) => arch.stele(g), 400],
  shrine: [(g) => arch.shrine(g), 3600], skyMirror: [(g) => arch.skyMirror(g), 2200], basin: [(g) => arch.basin(g), 900], fire: [(g) => arch.fire(g), 1800], inkstone: [(g) => arch.inkstone(g, { slots: 3 }), 600],
  pier: [(g) => arch.pier(g), 3200], bridgePost: [(g) => arch.bridgePost(g, { rail: 1 }), 700], mooringStone: [(g) => arch.mooringStone(g), 1700], hull: [(g) => arch.hull(g), 900], punt: [(g) => arch.punt(g), 1500], raft: [(g) => arch.raft(g), 1100],
  umbrella: [(g) => arch.umbrella(g), 650], umbrellaStand: [(g) => arch.umbrellaStand(g, { n: 3 }), 1900], hookLamp: [(g) => arch.poleLantern(g), 900], boxLamp: [(g) => arch.poleLantern(g, { style: 'box' }), 900], twinLamp: [(g) => arch.poleLantern(g, { style: 'twin' }), 1500],
  notice: [(g) => arch.noticePost(g), 500], noticePlain: [(g) => arch.noticePost(g, { style: 'plain' }), 400], signpost: [(g) => arch.signpost(g, { arms: [{ to: 'up' }, { to: 0.3 }, { to: 2.8 }] }), 700], postBox: [(g) => arch.postBox(g), 900], stake: [(g) => arch.stake(g), 200],
  bench: [(g) => arch.bench(g), 500], benchWood: [(g) => arch.bench(g, { style: 'wood' }), 500], stump: [(g) => arch.stump(g), 350], plantingRing: [(g) => arch.plantingRing(g), 1100], lookingStone: [(g) => arch.lookingStone(g, { mossy: true }), 700],
  ropeLine: [(g) => arch.ropeLine(g, [[-4, 0, 0], [0, 0, 1], [4, 0, 0]], { boards: [0.2, 0.8] }), 1800], farStage: [(g) => arch.farStage(g), 1500],
  shop: [(g) => arch.house(g), 1100], shopSnow: [(g) => arch.house(g, { floors: 2, snow: 0.34 }), 2000], gableSnow: [(g) => arch.house(g, { floors: 2, snow: 0.34, roof: 'gable' }), 2000], farm: [(g) => arch.house(g, { front: 'home', cover: 'straw' }), 1100], stiltHouse: [(g) => arch.house(g, { stilts: 1.4, front: 'home', roof: 'gable' }), 1600], farTown: [(g) => arch.farTown(g), 1700],
  cableCar: [(g) => arch.cableCar(g), 4200], cableDoor: [(g) => arch.cableDoor(g), 300], bigButton: [(g) => arch.bigButton(g), 200], pylon: [(g) => arch.pylon(g), 600], stationSign: [(g) => arch.stationSign(g), 500], buffer: [(g) => arch.buffer(g), 1400], vending: [(g) => arch.vending(g), 1800],
  tiledWall: [(g) => arch.tiledWall(g, { length: 12 }), 500], tiledWallLong: [(g) => arch.tiledWall(g, { path: [[-8, 0], [0, 1], [6, -4]] }), 2600], fence: [(g) => arch.fence(g), 900], boards: [(g) => arch.fence(g, { style: 'boards' }), 900], brush: [(g) => arch.fence(g, { style: 'brush' }), 700], gardenGate: [(g) => arch.gardenGate(g), 700], gateLeaf: [(g) => arch.gateLeaf(g), 500], henhouse: [(g) => arch.henhouse(g), 1100], nest: [(g) => arch.nest(g), 500], rack: [(g) => arch.rack(g), 250], shoeShelf: [(g) => arch.shoeShelf(g), 450],
  scarecrow: [(g) => arch.scarecrow(g), 1500], plough: [(g) => arch.plough(g), 700], heightPost: [(g) => arch.heightPost(g), 250], tub: [(g) => arch.tub(g), 700], bathHouse: [(g) => arch.bathHouse(g), 1000], bigRope: [(g) => arch.bigRope(g, [[-3, 0, 0], [0, 0, 1], [3, 0, 0]]), 1200],
  lampBoard: [(g) => arch.lampBoard(g, { hang: true, snow: 0.1 }), 700], knifeSwitch: [(g) => arch.knifeSwitch(g), 500], knife: [(g) => arch.knife(g), 250], slideGate: [(g) => arch.slideGate(g, { snow: 0.2 }), 1100], slideLeaf: [(g) => arch.slideLeaf(g), 500], outhouse: [(g) => arch.outhouse(g, { snow: 0.2 }), 700], parcel: [(g) => arch.parcel(g), 220], sled: [(g) => arch.sled(g), 700], cart: [(g) => arch.cart(g, { snow: 0.1 }), 2000],
  sentenceStone: [(g) => arch.sentenceStone(g, { parts: [{ slot: 'round' }, { text: 1 }, { slot: 'long' }] }), 1250], tile: [(g) => arch.tileFor(g, 'long'), 200],
  tag: [(g) => arch.tag(g), 120], tagLine: [(g) => arch.tagLine(g, [0, 2, 0], [3, 2, 0]), 900],
};
for (const [name, [make, budget]] of Object.entries(PROPS)) test(`prop ${name}`, () => {
  const g = new Geo(1), b = make(g); sane(g, name);
  assert.ok(g.tris > 0 && g.tris <= budget, `${g.tris} triangles, budget ${budget}`);
  for (const [k, f] of Object.entries(b.faces)) { assert.ok(unit(f.normal) && unit(f.up), `face ${k} is not square`); assert.ok(Math.abs(f.normal[0] * f.up[0] + f.normal[1] * f.up[1] + f.normal[2] * f.up[2]) < 0.02, `face ${k}: up leans out`); assert.ok(f.w > 0 && f.h > 0); }
  // Placing moves everything together: turned by 90 degrees, what was in front is now at +X.
  const c = make(new Geo(1)), p = arch.place(c, [10, 1, -5], Math.PI / 2);
  for (const k in b.at) { const a = b.at[k], q = p.at[k]; assert.ok(Math.hypot(q[0] - (10 + a[2]), q[1] - (1 + a[1]), q[2] - (-5 - a[0])) < 1e-6, `at.${k}`); }
});

const fake = () => ({ nav: new Nav(), light() {}, add() {} });
const walk = (ctx, a, b) => { const p = new Path(); const v = (q) => ({ x: q[0], y: q[1], z: q[2] }); const ok = ctx.nav.find(v(a), v(b), p); const e = [p.pts[p.n * 3 - 3], p.pts[p.n * 3 - 2], p.pts[p.n * 3 - 1]]; return ok ? Math.hypot(e[0] - b[0], e[1] - b[1], e[2] - b[2]) : Infinity; };

test('feet get up every kind of stairs and over every bridge', () => {
  for (const kind of ['slabs', 'blocks', 'logs']) for (const side of ['rock', 'wall', 'bank']) {
    const ctx = fake(), st = new Stage(ctx), low = st.land([[-8, 9], [8, 9], [8, 0], [-8, 0]], { y: 0 }), high = st.land([[-8, 0], [8, 0], [8, -8], [-8, -8]], { y: 1.6, side });
    st.steps([[0, 5.6], [0.4, -0.3]], low, high, { kind }); st.done();
    assert.ok(walk(ctx, [0, 0, 7], [0, 1.6, -5]) < 0.4, `${kind} stairs on ${side}`);
    assert.ok(walk(ctx, [0, 0, 7], [-6, 0, 3]) < 0.6, 'lower ground stays walkable');
  }
  for (const make of ['archBridge', 'plankBridge', 'slabBridge']) {
    const ctx = fake(), st = new Stage(ctx), gap = make === 'slabBridge' ? 2.6 : 4.4; st.land([[-9, 4], [-gap / 2 - 1, 4], [-gap / 2 - 1, -4], [-9, -4]], { y: 0 }); st.land([[gap / 2 + 1, 4], [9, 4], [9, -4], [gap / 2 + 1, -4]], { y: 0.25 });
    st.bridge(arch[make], {}, [-6, 0], [6, 0.4]); st.done();
    assert.ok(walk(ctx, [-6, 0, 0], [6, 0.25, 0]) < 0.4, make);
  }
});
test('nobody walks under a higher ground, or through a gate post', () => {
  const ctx = fake(), st = new Stage(ctx); st.land([[-8, 8], [8, 8], [8, -8], [-8, -8]], { y: 0 }); st.land([[-3, 3], [3, 3], [3, -3], [-3, -3]], { y: 1.5 }); const gate = st.put(arch.torii, {}, [0, 6]); st.done();
  assert.ok(walk(ctx, [-6, 0, 0], [0, 0, 0]) > 1);
  assert.ok(walk(ctx, [0, 0, 7.4], gate.at.back) < 0.3, 'through the gate'); assert.ok(walk(ctx, [0, 0, 7.4], gate.at.left) > 0.2, 'not into the post');
});
test('outlines: smooth, evenly spaced, counter-clockwise from above, walkable part inside', () => {
  const o = K.outline([[-6, 4], [2, 5], [7, 1, '!'], [0, -3]], 0.5); assert.ok(K.area(o) < 0);
  assert.ok(o.some(([x, z]) => Math.hypot(x - 7, z - 1) < 1e-6), 'the sharp corner survived');
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], d = Math.hypot(a[0] - b[0], a[1] - b[1]); assert.ok(d > 0.1 && d < 0.95, `gap ${d}`); }
  for (const [x, z] of K.inset(o, 0.4)) assert.ok(K.distTo(o, x, z) > 0.38);
});
test('lens: picture to world and back', () => {
  for (const L of [new Lens({ look: [1, 2, 3], yaw: 20, pitch: 12, fov: 22, frame: [20, 11.25] }), new Lens({ eye: [-7.5, 6.45, 13.5], look: [2.5, 1.85, -3.5], fov: 34 })]) {
  for (const [sx, sy, d] of [[0.2, 0.3, 40], [0.9, 0.8, -6], [0.5, 0.5, 0]]) { const p = L.project(L.at(sx, sy, d)); assert.ok(Math.abs(p[0] - sx) + Math.abs(p[1] - sy) < 1e-6 && Math.abs(p[2] - d) < 1e-6); }
  const q = L.ground(0.7, 0.8, 1.5), p = L.project(q); assert.ok(Math.abs(q[1] - 1.5) < 1e-9 && Math.abs(p[0] - 0.7) + Math.abs(p[1] - 0.8) < 1e-6);
  }
});
test('ground stays cheap, even as a full ring of 60 m', () => {
  const g = new Geo(1); for (const side of ['rock', 'wall', 'bank', 'shore', 'cut']) { const n = g.tris; K.land(g, [[-9, 6], [9, 6], [9, -6], [-9, -6]], { side, y: 1.5, drop: 2.5 }); sane(g, side); assert.ok(g.tris - n < (side === 'wall' ? 13500 : 3000), `${side}: ${g.tris - n}`); }
});
