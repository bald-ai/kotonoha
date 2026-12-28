// The whole engine at work, without a browser (see _stage.mjs): what a frame costs, whether programs know the truth, clicks, cutscenes, leaving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from 'node:inspector/promises';
import { stage } from './_stage.mjs';

const s = await stage(), { app, gl, bus } = s, heard = [];
for (const k of ['scene:leave', 'scene:enter', 'use:start', 'walk:click', 'word:named', 'cutscene', 'hover', 'pause', 'resume']) bus.on(k, (e) => heard.push([k, e]));
const said = (k) => heard.filter((h) => h[0] === k).map((h) => h[1]);
const errors = []; const real = console.error; console.error = (...a) => { errors.push(a.map(String).join(' ')); real(...a); };
const item = (id) => app.state().items.find((i) => i.id === id);

// A small second scene with a long cutscene and a few things of every sort.
let watched = 0;
app.register([s.defineScene({
  id: 'small', words: ['火'], mood: { ...s.MOODS.moonNight, snowfall: 0.5 }, shots: { main: { look: [0, 1, 0], frame: [12, 7] }, near: { look: [1, 1, 0], frame: [5, 3] } }, spawns: { door: { at: [0, 0, 2] } },
  build(ctx) {
    const g = ctx.geo(1); g.box(12, 0.2, 9, { kind: 'ground' }); ctx.add(g); const p = ctx.geo(2); p.sphere(0.4, { kind: 'stone', word: ctx.ch('火') }); ctx.prop(p).position.set(2, 0.2, 0); ctx.light([1, 1, 1], { word: ctx.ch('火') });
    ctx.instances(ctx.geo(3).box(0.1, 0.4, 0.1).g ?? ctx.geo(3), [{ at: [1, 0.2, 1] }]);
    ctx.nav.area([[-5, 4], [5, 4], [5, -4], [-5, -4]], 0.2);
    ctx.interact({ id: 'film', at: [2, 0.6, 0], use: () => ctx.cutscene(async () => { void ctx.cam.play('near', 3); for (let i = 0; i < 20; i++) { await ctx.wait(1); watched++; } await ctx.name('火', [2, 0, 0]); ctx.flags.set('film.done'); }, { skip: true }) });
  },
})]);

test('the example scene opens, and is drawn', async () => {
  await s.go('example');
  assert.equal(app.state().scene, 'example'); assert.equal(app.cover, 0); assert.deepEqual(app.state().locked, []); assert.equal(said('scene:enter').length, 1);
  const c = await s.count(() => s.run(1)); assert.ok(c.draws >= 60 * 8, `${c.draws} draw calls in a second`); assert.ok(c.tris / c.draws > 1000);
});

test('a quiet frame sends almost nothing and makes nothing new', async () => {
  await s.walk(4); for (let i = 0; i < 60 && !app.quiet; i++) await s.walk(1); // on a busy machine the rehearsals between the frames take longer, and they send things, too
  const c = await s.count(() => s.run(1)), per = (x) => x / 60;
  assert.equal(c.uploads, 0); assert.equal(c.links, 0); assert.equal(c.reads, 0);
  assert.ok(per(c.draws) <= 30, `${per(c.draws)} draw calls`); assert.ok(per(c.uniforms) <= 90, `${per(c.uniforms)} uniforms sent per frame`);
});

test('programs always know the present light, colours, camera and wind', async () => {
  gl.check = true; gl.stale.length = 0;
  void app.mood.to({ night: 1, snow: 1, wind: 0.9, sunYaw: 40 }, 1.5); void app.ctx.name('川', [2, 0, 2]); void app.cam.play('tree', 1); s.run(0.6);
  s.click(300, 500); await s.walk(1.5); s.fire(s.window, 'resize', {}); s.window.innerWidth = 900; s.window.innerHeight = 1200; s.fire(s.window, 'resize'); await s.walk(0.5); s.window.innerWidth = 1280; s.window.innerHeight = 720; s.fire(s.window, 'resize'); await s.walk(1);
  void app.cam.play('main', 0.5); app.cam.shake(0.3); app.ctx.reveal.a[4 * 3 + 3] = 5; /* a scene may write into the arrays itself */ await s.walk(1.5); await app.ctx.reveal.set(3, 0.4); s.run(0.1);
  gl.check = false; assert.deepEqual(gl.stale, []);
});

test('every pass looks from the right place: camera for the picture, sun for the shadows', async () => {
  const P = app.pipe, sh = P.shadows, c = app.cam.cam, seen = new Set(), wrong = [], bind = gl.bindFramebuffer, drawn = gl.drawn; let fbo = null;
  gl.bindFramebuffer = (t, f) => { fbo = f; }; gl.drawn = function (...a) {
    const from = fbo === sh.stat.fbo ? ['still shadows', sh.statView.v, sh.statView.p] : fbo === sh.dyn.fbo ? ['live shadows', sh.dynView.v, sh.dynView.p] : ['picture', c.matrixWorldInverse.elements, c.projectionMatrix.elements];
    for (const [name, want] of [['viewMatrix', from[1]], ['projectionMatrix', from[2]]]) { const u = this.prog.uniforms.find((x) => x.name === name); if (!u) continue; seen.add(from[0]); if (!u.loc.value || [...want].some((x, i) => Math.fround(x) !== u.loc.value[i])) wrong.push(`${from[0]}: ${name}`); }
    return drawn.apply(this, a);
  };
  try { s.click(500, 560); await s.walk(1); sh.dirty = true; await s.walk(0.2); void app.cam.play('tree', 0.5); await s.walk(1); void app.cam.play('main', 0.5); await s.walk(3); sh.dirty = true; s.run(0.1); } finally { delete gl.bindFramebuffer; delete gl.drawn; }
  void bind; assert.deepEqual([...new Set(wrong)], []); assert.deepEqual([...seen].sort(), ['live shadows', 'picture', 'still shadows']);
});

test('a flood of colour uploads and compiles nothing', async () => {
  const c = await s.count(async () => { void app.ctx.name('山', [0, 0, 0]); await s.walk(4); }); assert.equal(c.uploads + c.links + c.reads, 0); assert.ok(app.ctx.named('山')); assert.equal(said('word:named').at(-1).word, '山');
});

test('a click is answered in the next picture, then she goes there and uses it', async () => {
  const i = item('stone'); assert.ok(i.onScreen && i.active, JSON.stringify(i)); const from = [...app.state().player.at];
  s.click(i.x, i.y); s.frame();
  assert.ok(app.drops.mesh.visible, 'a drop of ink'); assert.equal(said('use:start').at(-1).id, 'stone'); assert.equal(app.state().using, 'stone');
  await s.walk(9); assert.equal(app.state().using, null); assert.notDeepEqual(app.state().player.at, from); assert.deepEqual(app.state().locked, []);
});

test('a double click, or three, still means: go there and use it', async () => {
  const it = app.ctx.items.get('stone'), use = it.def.use; let used = 0; it.def.use = async () => { used++; };
  app.player.place([app.player.pos.x + 3, 0, app.player.pos.z + 2]); await s.walk(0.2); const i = item('stone'); assert.ok(i.onScreen, JSON.stringify(i));
  s.click(i.x, i.y); await s.walk(0.12); s.click(i.x, i.y); await s.walk(0.3); s.click(i.x, i.y); await s.walk(9);
  it.def.use = use; assert.equal(used, 1); assert.equal(app.state().using, null); assert.deepEqual(app.state().locked, []);
});

test('a click on the ground makes her walk there; the pointer over a thing is noticed', async () => {
  s.click(640, 600); s.frame(); const to = said('walk:click').at(-1); assert.ok(to); await s.walk(8);
  const p = app.player.pos; assert.ok(Math.hypot(p.x - to.x, p.z - to.z) < 0.6, `${p.x},${p.z} instead of ${to.x},${to.z}`);
  const i = item('stone'); s.fire(s.canvas, 'pointermove', { clientX: i.x, clientY: i.y, pointerId: 1, pointerType: 'mouse' }); await s.walk(0.3); assert.equal(app.state().hover, 'stone'); assert.match(s.canvas.style.cursor, /pointer/);
});

test('a page in front holds the world; releasing it goes on', async () => {
  const release = app.hold('book'), t = app.time, c = await s.count(() => s.run(1)); assert.equal(app.time, t); assert.equal(c.draws, 0); release(); s.run(0.5); assert.ok(app.time > t + 0.4);
});

test('a hidden tab does nothing at all', async () => {
  s.document.hidden = true; s.fire(s.document, 'visibilitychange'); assert.equal(s.waiting, 0, 'no frame is asked for'); assert.ok(s.saved.size >= 0);
  s.document.hidden = false; s.fire(s.document, 'visibilitychange'); assert.equal(s.waiting, 1); s.run(0.2); assert.equal(said('pause').length, 1); assert.equal(said('resume').length, 1);
});

test('a lost graphics card: nothing is drawn, then everything is made again', async () => {
  const e = s.fire(s.canvas, 'webglcontextlost'); assert.ok(e.defaultPrevented); gl.lost = true; assert.equal((await s.count(() => s.run(0.5))).draws, 0);
  gl.lost = false; s.fire(s.canvas, 'webglcontextrestored'); gl.check = true; gl.stale.length = 0; const c = await s.count(() => s.run(0.5)); gl.check = false;
  assert.ok(c.links >= 5 && c.uploads > 10 && c.draws > 200, JSON.stringify(c)); assert.deepEqual(gl.stale, []);
});

test('a twin that has her shape goes with its place, and she is still there afterwards', async () => {
  await s.go('small'); const { Mesh } = s.three ?? (await import('three')), body = app.player.puppets[0].mesh, twin = new Mesh(body.geometry, body.material); twin.frustumCulled = false; app.ctx.scene.add(twin);
  s.run(0.1); gl.ghosts.length = 0; await s.go('example'); await s.walk(0.3); assert.deepEqual(gl.ghosts, []);
});

test('leaving a scene gives everything back', async () => {
  await s.go('small'); const a = { ...gl.alive }, m = { ...app.pipe.lean.alive };
  for (let i = 0; i < 3; i++) { await s.go('example'); await s.go('small'); }
  const now = { ...app.pipe.lean.alive }, there = { ...gl.alive }; assert.ok(now.programs <= m.programs && there.programs <= a.programs, 'programs are kept for a while, never more of them'); m.programs = now.programs; a.programs = there.programs;
  assert.deepEqual(now, m); assert.deepEqual(there, a); assert.equal(said('scene:leave').at(-1).to, 'small');
});

test('work that waits goes with its place: a computer that never has a pause must not keep every place she has seen', async () => {
  const from = app.ctx, before = app.jobs.length, job = function* () { for (;;) yield 'wait'; }; app.params.manual = false; // (nothing waits in a test otherwise)
  try { app.chore(job(), from); app.chore(job()); } finally { app.params.manual = true; } assert.equal(app.jobs.length, before + 2);
  await s.go(from.id === 'small' ? 'example' : 'small'); assert.equal(app.ctx === from, false);
  assert.equal(app.jobs.some((j) => j.of === from), false, 'its work is gone'); assert.equal(app.jobs.length, before + 1, 'the work of the game itself stays');
  app.params.manual = false; try { app.chore(job(), from); } finally { app.params.manual = true; } assert.equal(app.jobs.length, before + 1, 'a place that is over gets none any more');
  app.jobs.length = before; await s.go(from.id);
});

test('programs that nobody uses are given back after some places, the others stay', async () => {
  const lean = app.pipe.lean, { RawShaderMaterial, Mesh, BufferGeometry, BufferAttribute, GLSL3 } = await import('three');
  const make = (n) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(9), 3)); g.setIndex([0, 1, 2]); const m = new Mesh(g, new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: `in vec3 position; void main() { gl_Position = vec4(position, ${n}.); }`, fragmentShader: 'precision highp float; out vec4 o; void main() { o = vec4(1.); }' })); m.frustumCulled = false; return m; };
  await s.go('small'); const mine = make(1), kept = make(2); app.ctx.scene.add(mine); app.ctx.own(mine.material); s.run(0.1); const n0 = lean.alive.programs; kept.material.dispatchEvent; lean.compile(kept); assert.equal(lean.alive.programs, n0 + 1);
  await s.go('example'); await s.go('small'); assert.equal(lean.alive.programs, n0 + 1, 'she may go back'); for (let i = 0; i < 4; i++) { await s.go('example'); await s.go('small'); }
  assert.equal(lean.alive.programs, n0, 'only the one that is over has gone'); kept.material.dispose(); gl.ghosts.length = 0; await s.walk(0.2); assert.deepEqual(gl.ghosts, []);
});

test('a cutscene locks the clicks, and can be skipped with the same result', async () => {
  watched = 0; const i = item('film'); assert.ok(i.onScreen, JSON.stringify(i)); s.click(i.x, i.y); for (let k = 0; k < 600 && !app.input.lockNames.includes('cutscene'); k++) { s.frame(); await s.settle(1); }
  assert.ok(app.input.lockNames.includes('cutscene')); await s.walk(2.2); assert.ok(watched >= 1 && watched < 5, `${watched}`); assert.ok(!s.store.is('film.done'));
  const t = app.time; await s.until(app.skip()); await s.walk(0.5);
  assert.equal(watched, 20); assert.ok(s.store.is('film.done')); assert.ok(app.ctx.named('火')); assert.ok(app.time > t + 15); assert.deepEqual(app.state().locked, []); assert.deepEqual(said('cutscene').map((e) => e.on), [true, false]);
});

test('a place that is left in the middle of a cutscene: skipping does nothing in the next one', async () => {
  await s.go('small'); s.store.set('film.done', false); void app.ctx.cutscene(async () => { await app.ctx.wait(900); }, { skip: true }); await s.walk(0.2);
  await s.go('example'); await s.walk(0.2); const t = app.time, n = said('cutscene').length; await app.skip(); assert.ok(app.time - t < 0.5, `${app.time - t} s passed`); assert.equal(said('cutscene').at(-1).on, false); assert.equal(said('cutscene').length, n); assert.deepEqual(app.state().locked, []);
});

test('a click hurries a film on until the next thing there is to see, a second one goes to its end, and none is lost for the world', async () => {
  await s.go('small'); const c = app.ctx, paces = [], had = app.onPace; app.onPace = (k, over) => { paces.push(over ? 'over' : k); }; let n = 0, lever = 0; app.player.place([0, 0.2, 2.5], 0);
  c.interact({ id: 'lever', at: [-3, 0.6, 0], r: 0.5, remote: true, when: () => !app.input.locked, use: () => { lever++; } });
  const film = (len, beat = -1) => { n = 0; return c.cutscene(async () => { for (let i = 0; i < len; i++) { await c.wait(0.5); n++; if (i === beat) app.beat(); } }); }, sky = () => s.click(640, 30), took = async (sec) => { const t = app.time; await s.walk(sec); return app.time - t; };
  try {
    let p = film(24, 9); await s.walk(0.1); sky(); assert.ok((await took(0.3)) < 0.35, 'the second half of a double click means the thing, not the film'); await s.walk(0.3);
    sky(); const fast = await took(1); assert.ok(fast > 2.2 && fast < 3.2, `${fast}`); await s.walk(0.8); assert.ok(n >= 10); const calm = await took(1); assert.ok(calm < 1.3, `at its own pace again: ${calm}`); assert.deepEqual(paces, [3, 1]);
    sky(); await s.walk(0.4); sky(); await s.until(p); assert.equal(n, 24); assert.ok(app.input.lockNames.length === 0); await s.walk(0.1); assert.deepEqual(paces.slice(2), [3, 30, 'over']); assert.equal(app.player.walking, false, 'a click that went to the end of the film is no wish to walk');
    // the world after the film: a thing that wakes with its end …
    const i = item('lever'); p = film(4); await s.walk(1.2); s.click(i.x, i.y); await s.until(p); await s.walk(0.3); assert.equal(lever, 1);
    // … but not what was clicked long before it ended, and not the ground
    p = film(30); await s.walk(1); s.click(i.x, i.y); await s.walk(2.6); app.beat(); await s.walk(1); await s.until(p, 40); await s.walk(0.3); assert.equal(lever, 1);
    const at = { ...app.state().player }; p = film(9); await s.walk(1); s.click(i.x + 200, i.y + 60); await s.until(p); await s.walk(0.5); assert.deepEqual(app.state().player.at, at.at);
    // somebody who listens to clicks himself is not hurried
    p = film(3); const mine = app.input.answers(); await s.walk(0.6); sky(); assert.ok((await took(0.5)) < 0.6); mine(); await s.until(p); assert.equal(app.input.film, false);
  } finally { app.onPace = had; }
});

test('a cut leaves the last picture on the screen until the next place can be drawn', async () => {
  await s.go('example'); await s.walk(0.3); const f = app.pipe.finish; let closed = 0, open = 0; app.pipe.finish = function (...a) { if (app.cover >= 1) closed++; else open++; return f.apply(this, a); };
  await s.go('small', undefined, { cut: true }); assert.equal(closed, 0); await s.walk(0.1); assert.ok(open > 0); assert.equal(app.cover, 0);
  await s.go('example'); assert.equal(closed, 1); app.pipe.finish = f; // through the ink the closed page is painted, once
});

test('what a place reports ends with the place', async () => {
  await s.go('small'); app.report('here', () => 1); assert.equal(app.state().here, 1); await s.go('example'); assert.equal(app.state().here, undefined);
});

test('hot code makes next to no garbage', async () => {
  await s.go('example'); await s.walk(1); s.run(75); await new Promise((r) => setTimeout(r, 300)); s.run(5);        // the browser's compiler needs a few thousand calls
  const v = new Session(); v.connect(); await v.post('HeapProfiler.enable'); await v.post('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  s.run(5); const { profile } = await v.post('HeapProfiler.stopSampling'), by = {}; let sum = 0;
  const walk = (n) => { const f = `${n.callFrame.functionName}:${n.callFrame.lineNumber}`; by[f] = (by[f] ?? 0) + n.selfSize; sum += n.selfSize; n.children.forEach(walk); }; walk(profile.head); v.disconnect();
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, b]) => `${k} ${Math.round(b / 300)}`).join(', ');
  assert.ok(sum / 300 < 4096, `${Math.round(sum / 300)} bytes per frame: ${top}`); console.log(`# ${Math.round(sum / 300)} bytes per frame: ${top}`);
});

test('nobody complained', () => { assert.deepEqual(errors, []); });
