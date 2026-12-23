import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { Script } = await load('src/core/script.ts');
const { Store } = await load('src/core/store.ts');
const { Governor, steadyDt } = await load('src/core/governor.ts');
const { Reveal } = await load('src/core/reveal.ts');
const { Mood, MOODS } = await load('src/core/mood.ts');
const { readParams } = await load('src/core/params.ts');
const { FrameStats } = await load('src/core/stats.ts');
const { CameraRig } = await load('src/core/camera.ts');
const { Rig, Puppet } = await load('src/core/puppet.ts');
const { Geo } = await load('src/kit/geo.ts');

const spin = async (s, seconds, dt = 1 / 60) => { for (let t = 0; t < seconds - 1e-9; t += dt) { s.update(dt); await null; await null; } };

test('script: wait, tween, until, every, after, clear', async () => {
  const s = new Script(), log = []; (async () => { await s.wait(0.5); log.push('a'); let last = 0; await s.tween(0.5, (k) => { assert.ok(k >= last - 1e-9); last = k; }); assert.equal(last, 1); log.push('b'); await s.until(() => s.time > 2); log.push('c'); })();
  let ticks = 0; const off = s.every(0.25, () => ticks++); s.after(0.3, () => log.push('x')); const cancel = s.after(0.3, () => log.push('never')); cancel();
  await spin(s, 0.4); assert.deepEqual(log, ['x']); await spin(s, 0.8); assert.deepEqual(log, ['x', 'a', 'b']); await spin(s, 1); assert.deepEqual(log, ['x', 'a', 'b', 'c']); assert.ok(ticks >= 7 && ticks <= 9); off(); const n = ticks; await spin(s, 1); assert.equal(ticks, n);
  let ran = false; void s.wait(0.1).then(() => { ran = true; }); s.clear(); await spin(s, 1); assert.equal(ran, false); assert.equal(s.busy, false);
});
test('store: flags, sections, export, import, versions, no storage', () => {
  const s = new Store(); assert.equal(s.open(), false); assert.equal(s.persistent, false); s.set('a.b'); s.set('n', 3); assert.equal(s.add('n', 2), 5); s.section('book', () => ({ known: [] })).known.push('木'); s.setScene('a1s2', 'gate');
  const t = s.export(), q = new Store(); assert.match(t, /^KOTONOHA1-/); assert.equal(q.import('  ' + t.slice(0, 20) + '\n' + t.slice(20)), true); assert.equal(q.is('a.b'), true); assert.equal(q.num('n'), 5); assert.deepEqual(q.section('book', () => ({ known: [], extra: 1 })), { known: ['木'], extra: 1 }); assert.equal(q.scene, 'a1s2');
  assert.equal(q.import('nonsense'), false); assert.equal(q.import('KOTONOHA9-' + btoa('{"v":9}')), false); assert.equal(q.is('a.b'), true, 'a bad text changes nothing');
});
test('store: survives a storage that throws and one that is full', () => {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('denied'); } }); const s = new Store(); assert.equal(s.open(), false); s.set('x'); s.save();
  let kept = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; }, removeItem: (k) => { delete kept[k]; } } });
  const a = new Store(); a.open(); a.set('y', 7); a.save(); const b = new Store(); assert.equal(b.open(), true); assert.equal(b.num('y'), 7); globalThis.localStorage.setItem = () => { throw new Error('full'); }; b.set('z'); b.save(); assert.equal(b.persistent, false); delete globalThis.localStorage;
});

/** A display with refresh time T and a GPU that needs base + k * scale² ms. */
function play(gov, T, base, k, frames) {
  let scales = []; for (let i = 0; i < frames; i++) { const s = gov.scale, need = base + k * s * s, iv = Math.max(1, Math.ceil(need / T - 1e-6)) * T; gov.frame(iv + ((i * 7) % 5 - 2) * 0.05); scales.push(gov.scale); } return scales;
}
test('governor: a fast machine stays at full resolution, at 60, 120 and 144 Hz', () => { for (const hz of [60, 120, 144]) { const g = new Governor(), s = play(g, 1000 / hz, 1, 2, 2000); assert.ok(Math.abs(1000 / g.period - hz) < 3, `${hz}: ${1000 / g.period}`); assert.ok(s.every((x) => x === 1)); } });
test('governor: a slow machine settles where it holds the rate and stops trying', () => {
  const g = new Governor(), T = 1000 / 60, s = play(g, T, 3, 22, 6000); const end = s.slice(-1500), changes = end.filter((x, i) => i && x !== end[i - 1]).length; assert.ok(3 + 22 * g.scale ** 2 <= T, `scale ${g.scale}`); assert.ok(g.scale >= 0.67); assert.ok(changes <= 4, `${changes} changes in the last 25 s`);
});
test('governor: hopeless 120 Hz falls back to a clean 60', () => { const g = new Governor(); play(g, 1000 / 120, 1, 1, 60); const T = 1000 / 120; play(g, T, 8.5, 6, 4000); assert.ok(1000 / g.period < 70, `${1000 / g.period}`); assert.ok(g.scale > 0.6); });
test('governor: recovers when the load goes away', () => { const g = new Governor(); play(g, 1000 / 60, 4, 30, 1200); assert.ok(g.scale < 0.7); play(g, 1000 / 60, 2, 5, 9000); assert.equal(g.scale, 1); });
test('governor: a browser that saves battery is no slow machine: back to the full picture within three seconds, and at once where the card can be asked', () => {
  const T = 1000 / 60, held = (g, frames) => { let low = 0, changes = 0, s = g.scale; for (let i = 0; i < frames; i++) { g.frame(2 * T + ((i * 7) % 5 - 2) * 0.05); if (g.scale < 1) low += 2 * T; if (g.scale !== s) { changes++; s = g.scale; } } return { low: low / 1000, changes }; };
  let g = new Governor(), r = held(g, 1800); assert.ok(r.low < 3, `from the start: ${r.low} s`); assert.equal(g.scale, 1); assert.ok(Math.abs(g.period - 2 * T) < 0.5);
  g = new Governor(); play(g, T, 1, 5, 2400); r = held(g, 1800); assert.ok(r.low < 3.5, `in the middle: ${r.low} s`); assert.equal(g.scale, 1); play(g, T, 1, 5, 300); assert.ok(Math.abs(g.period - T) < 0.3, 'and at 60 again when it is over'); assert.equal(g.scale, 1);
  g = new Governor(); g.gpu = 6; play(g, T, 1, 5, 600); r = held(g, 1800); assert.equal(r.low, 0); assert.equal(g.scale, 1);
  g = new Governor(); g.gpu = 24; play(g, T, 2, 22, 3000); assert.ok(g.scale < 1, 'a card that is really busy still gets less to do');
});
test('governor: pauses and tab switches are not slow frames', () => { const g = new Governor(); for (let i = 0; i < 3000; i++) g.frame(i % 50 === 0 ? 900 : 16.67); assert.equal(g.scale, 1); });
test('steadyDt evens out jitter', () => { assert.equal(steadyDt(17.9, 1000 / 60), 1000 / 60); assert.equal(steadyDt(32.1, 1000 / 60), 2000 / 60); assert.equal(steadyDt(25, 1000 / 60), 25); });

test('reveal: flood, drain, tint, glow', async () => {
  const r = new Reveal(); assert.ok(r.isOpen(63)); assert.ok(!r.isOpen(3)); assert.ok(!r.allNamed); let done = false; void r.flood(3, [1, 0, 0], { seconds: 1 }).then(() => { done = true; }); let last = 0;
  for (let i = 0; i < 59; i++) { r.update(1 / 60); assert.ok(r.a[15] >= last); last = r.a[15]; } assert.ok(r.reached(3, 1, 0, 0) === 1); r.update(1 / 30); await null; await null; assert.ok(done); assert.equal(r.reached(3, 500, 0, 0), 1); assert.equal(r.progress(3), 1);
  void r.drain(3, [1, 0, 0], { seconds: 1 }); for (let i = 0; i < 30; i++) r.update(1 / 60); assert.ok(r.b[6] < 0); assert.equal(r.reached(3, 1, 0, 0), 0); assert.equal(r.reached(3, 400, 0, 0), 1); for (let i = 0; i < 40; i++) r.update(1 / 60); assert.equal(r.reached(3, 400, 0, 0), 0); assert.ok(r.b[6] > 0);
  r.tint(0, 0.5); for (let i = 0; i < 300; i++) r.update(1 / 60); assert.ok(Math.abs(r.strength(0) - 0.5) < 0.01); r.all(true); assert.ok(r.allNamed); r.glow(5, 1); for (let i = 0; i < 100; i++) r.update(1 / 60); assert.ok((r.b[11] % 1) > 0.9);
});
test('mood tweens everything and keeps what is not mentioned', async () => { const m = new Mood(); m.set(MOODS.day); let done = false; void m.to({ night: 1, wind: 0.8 }, 1).then(() => { done = true; }); for (let i = 0; i < 30; i++) m.update(1 / 60); assert.ok(m.num('night') > 0.3 && m.num('night') < 0.7); for (let i = 0; i < 40; i++) m.update(1 / 60); await null; assert.ok(done); assert.equal(m.num('night'), 1); assert.ok(Math.abs(m.num('wind') - 0.8) < 1e-6); assert.equal(m.num('sunPitch'), MOODS.day.sunPitch); });
test('address switches', () => { const p = readParams('#scene=1-2&state=ink&t=12&flags=a,b=2,c=x,d=false&blind'); assert.equal(p.scene, 'a1s2'); assert.equal(p.state, 'ink'); assert.equal(p.t, 12); assert.equal(p.blind, 1); assert.deepEqual(p.flags, [['a', true], ['b', 2], ['c', 'x'], ['d', false]]); assert.equal(readParams('').scene, null); assert.equal(readParams('#state=full').state, 'colour'); });
test('frame statistics', () => { const s = new FrameStats(); for (let i = 0; i < 990; i++) s.frame(16.7); for (let i = 0; i < 10; i++) s.frame(50); s.mute(1); s.frame(400); const r = s.summary(16.67); assert.equal(r.frames, 1000); assert.ok(Math.abs(r.median - 16.7) < 0.01); assert.ok(Math.abs(r.worst1 - 50) < 0.01); assert.equal(r.longest, 50); assert.ok(Math.abs(r.onTime - 0.99) < 1e-9); });

test('camera: the frame fits on any window, project and ray agree, following keeps the player in the picture', () => {
  const c = new CameraRig(); c.shots = { main: { look: [0, 1, 0], frame: [16, 9], yaw: 30, pitch: 25, follow: 1 } };
  for (const [w, h] of [[1920, 1080], [1280, 1024], [390, 844], [2560, 1080]]) {
    c.resize(w, h); c.cut('main'); const p = { x: 0, y: 0 }, r = c.right, u = c.up; for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { assert.ok(c.project(r.x * 8 * sx + u.x * 4.5 * sy, 1 + r.y * 8 * sx + u.y * 4.5 * sy, r.z * 8 * sx + u.z * 4.5 * sy, p)); assert.ok(p.x > -1 && p.x < w + 1 && p.y > -1 && p.y < h + 1, `${w}x${h}: ${p.x},${p.y}`); }
    const o = c.fwd.clone(), d = c.fwd.clone(); c.ray(w * 0.3, h * 0.7, o, d); assert.ok(c.project(o.x + d.x * 20, o.y + d.y * 20, o.z + d.z * 20, p)); assert.ok(Math.abs(p.x - w * 0.3) < 0.01 && Math.abs(p.y - h * 0.7) < 0.01);
  }
  c.resize(1600, 900); c.cut('main'); const who = { pos: c.fwd.clone().set(0, 0, 0) }; c.target = who; const p = { x: 0, y: 0 }; for (let i = 0; i < 900; i++) { who.pos.x += 0.04; c.update(1 / 60); } for (let i = 0; i < 200; i++) c.update(1 / 60); c.project(who.pos.x, who.pos.y, who.pos.z, p); assert.ok(p.x > 100 && p.x < 1500, String(p.x));
});
test('puppet: joints turn around their own point and carry their children', () => {
  const R = new Rig([['a', null, [0, 0, 0]], ['b', 'a', [0, 1, 0]], ['c', 'b', [0, 2, 0]]]), g = new Geo(1); g.box(0.1, 3, 0.1, { joint: R.id.a }); const p = new Puppet(R, g.bake()), v = p.mesh.position.clone();
  p.j.b.rz = -Math.PI / 2; p.place({ x: 5, y: 0, z: 0 }, 0, 1); p.point('c', [0, 3, 0], v); assert.ok(Math.hypot(v.x - 7, v.y - 1, v.z) < 1e-5, `${v.x},${v.y},${v.z}`); p.j.b.rz = 0; p.place({ x: 0, y: 0, z: 0 }, Math.PI / 2, 2); p.point('a', [0, 0, 1], v); assert.ok(Math.hypot(v.x - 2, v.y, v.z) < 1e-5);
  assert.throws(() => new Rig([['x', 'y', [0, 0, 0]], ['y', null, [0, 0, 0]]]));
});
test('keys: a ring on a cliff can be used from the stone below, and only from there', async () => {
  const { Interactables } = await load('src/core/interact.ts'), l = new Interactables(), at = { x: 0, y: 0, z: 0 };
  l.add({ id: 'sign', at: [1.4, 1, -1.6], remote: true, use() {} }); l.add({ id: 'ring', at: [0, 6, -9], stand: [0, 0.2], use() {} }); l.add({ id: 'bell', at: [0.4, 1, -0.9], use() {} }); l.update();
  const bell = l.get('bell'); assert.equal(l.nearest(at, Math.PI).id, 'ring'); assert.equal(l.nearest({ x: 3, y: 0, z: 0 }, Math.PI).id, 'sign'); l.remove(l.get('ring')); assert.equal(l.nearest(at, Math.PI), bell);
});
