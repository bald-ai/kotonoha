import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { front, bus, HOME, LETTER } = await load('test/_front.ts');
const tick = () => new Promise((r) => setTimeout(r, 0));
/** An app and a game that only write down what is asked of them. */
function world(have, climb, where) {
  const log = [], app = {
    sceneIds: have, ctx: null, locks: 0, waiting: false, hasten() {}, settled: Promise.resolve(),
    input: { lock: () => { app.locks++; return () => { app.locks--; }; } },
    go: async (id, _s, how = {}) => { log.push(`go ${id}${how.backdrop ? ' behind the cover' : ''}`); app.ctx = { id }; app.waiting = !!how.backdrop; },
    begin: () => { if (app.waiting) { app.waiting = false; log.push('begin'); } },
  };
  const game = { climb: () => climb.now, get where() { return where.now; }, visit: async (id) => { log.push(`visit ${id}`); app.ctx = { id }; }, begin: async (fresh) => { log.push(`fresh ${fresh}`); app.ctx = { id: have[0] }; } };
  let answer; const covers = [];
  const ui = { cover: (o) => { covers.push(o); return new Promise((r) => { answer = r; }); } };
  return { app, game, ui, log, covers, choose: async (c) => { answer(c); await tick(); await tick(); } };
}

test('the cover opens over the first page, "Open" begins it', async () => {
  const w = world(['prologue', 'a1s1'], { now: 'new' }, { now: 'prologue' });
  await front(w.app, w.game, w.ui);
  assert.deepEqual(w.log, ['go prologue behind the cover']);
  await w.choose({ go: 'begin' });
  assert.deepEqual(w.log, ['go prologue behind the cover', 'begin']);
});
test('back to the cover keeps the running place, nothing is built again', async () => {
  const w = world(['prologue', 'a1s1'], { now: 'going' }, { now: 'a1s1' });
  await front(w.app, w.game, w.ui); await w.choose({ go: 'begin' });
  bus.emit('cover:wanted'); await tick();
  assert.equal(w.covers.length, 2); assert.equal(w.app.locks, 1, 'she does not walk behind the cover');
  await w.choose({ go: 'begin' });
  assert.equal(w.app.locks, 0); assert.deepEqual(w.log, ['go a1s1 behind the cover', 'begin']);
});
test('visit, walk up again, and a scene from the address', async () => {
  const w = world(['prologue', 'a1s1', 'a1s2'], { now: 'going' }, { now: 'a1s2' });
  await front(w.app, w.game, w.ui); await w.choose({ visit: 'a1s1' });
  bus.emit('cover:wanted'); await tick(); await w.choose({ go: 'fresh' });
  assert.deepEqual(w.log.filter((l) => !l.startsWith('go')), ['visit a1s1', 'fresh true']);
  const v = world(['a1s1'], { now: 'going' }, { now: 'a1s1' }); v.app.ctx = { id: 'a1s1' };
  await front(v.app, v.game, v.ui, true); assert.equal(v.covers.length, 0, 'no cover before somebody asks');
  bus.emit('cover:wanted'); await tick(); assert.equal(v.covers.length, 1);
});
test('a climb from an older copy is taken in when the first page has opened, not before', async () => {
  const w = world(['prologue', 'a1s1'], { now: 'new' }, { now: 'prologue' }); let open; w.app.go = async (id) => { w.log.push(`go ${id}`); w.app.ctx = { id }; await new Promise((r) => { open = r; }); w.log.push('open'); };
  w.game.load = async (c) => { w.log.push(`load ${c.title}`); }; void front(w.app, w.game, w.ui); await tick(); bus.emit('scene:ready', { id: 'prologue' }); await tick(); await w.choose({ climb: { title: 'x' } }); assert.deepEqual(w.log, ['go prologue']);
  open(); await tick(); await tick(); assert.deepEqual(w.log, ['go prologue', 'open', 'load x']);
});
test('after the end the window lies behind the cover', async () => {
  const w = world(['prologue', 'a4s4', HOME, LETTER], { now: 'done' }, { now: 'a4s4' });
  await front(w.app, w.game, w.ui);
  assert.deepEqual(w.log, [`go ${HOME} behind the cover`]); assert.equal(w.covers[0].extras, true);
  const asked = []; bus.on('cover:letter', (e) => { asked.push(e.how); });
  await w.choose({ go: 'answer' }); assert.deepEqual(asked, ['answer']);
  bus.emit('cover:wanted'); await tick(); await w.choose({ go: 'read' });
  assert.equal(w.log.at(-1), `go ${LETTER}`); assert.deepEqual(asked, ['answer', 'read']);
});
