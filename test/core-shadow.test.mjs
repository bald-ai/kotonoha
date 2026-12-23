// A shadow goes where its thing goes, also when the thing was built at the origin and moved only later (a gate built in place that slides aside).
import test from 'node:test';
import assert from 'node:assert/strict';
import { stage } from './_stage.mjs';

const s = await stage(), { app, gl } = s, it = {};
app.register([s.defineScene({
  id: 'gates', words: ['火'], mood: s.MOODS.day, shots: { main: { look: [0, 1, 0], frame: [12, 7] } }, spawns: { door: { at: [0, 0, 2] } },
  build(ctx) {
    const box = (seed) => { const g = ctx.geo(seed); g.box(1, 2, 0.2); return g; };
    ctx.add(ctx.geo(1).box(12, 0.2, 9, { kind: 'ground' }).g ?? ctx.geo(1)); it.gate = ctx.prop(box(2)); it.lamp = ctx.prop(box(3), { shadow: 'live' }); it.wall = ctx.add(box(4)); ctx.nav.area([[-5, 4], [5, 4], [5, -4], [-5, -4]], 0);
  },
})]);
/** Where the model matrices put things in each pass of the next frame: pass -> list of x. */
const passes = () => {
  const sh = app.pipe.shadows, seen = { still: [], live: [], picture: [] }, drawn = gl.drawn; let fbo = null; gl.bindFramebuffer = (t, f) => { fbo = f; };
  gl.drawn = function (...a) { const u = this.prog.uniforms.find((x) => x.name === 'modelMatrix'); if (u?.loc.value) seen[fbo === sh.stat.fbo ? 'still' : fbo === sh.dyn.fbo ? 'live' : 'picture'].push(u.loc.value[12]); return drawn.apply(this, a); };
  try { s.run(1 / 60); } finally { delete gl.bindFramebuffer; delete gl.drawn; } return seen;
};

test('shadows of things that were built at the origin follow them', async () => {
  await s.go('gates'); await s.walk(0.2);
  it.gate.position.set(3, 0, 0); it.lamp.position.set(-2, 0, 1); const p = passes();
  assert.ok(p.picture.includes(3) && p.picture.includes(-2), `picture ${p.picture}`); assert.ok(p.still.includes(3), `the gate went to 3, its shadow stayed: ${p.still}`); assert.ok(p.live.includes(-2), `the lamp went to -2, its shadow stayed: ${p.live}`);
});
test('and what never moves is still drawn where it is', () => { app.pipe.shadows.dirty = true; const p = passes(); assert.ok(p.still.includes(0) && p.picture.includes(0)); });
