// The rules of the till (IV-D): every order of cranking, and from everywhere the fox knows the way to the end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const R = await load('src/scenes/a4d.rules.ts'), { flag } = await load('src/lang/till.ts');
const key = (s) => JSON.stringify([s.how, R.FACTS.map((f) => s[f])]), copy = (s) => ({ ...s, how: { ...s.how } });

/** What the fox would do until there is nothing left. */
const follow = (s) => { for (let n = 0; n < 40; n++) { const a = R.advice(s); if (!a) return n; if (a === 'cross') { assert.ok(R.bridge(s)); s.over = true; continue; } assert.ok(R.stems(s).includes(a.stem), `${a.stem} is not on the wheel`); assert.ok(R.tails(s).includes(a.tail), `${a.tail} is rusted in`); R.turn(s, a.stem, a.tail); } return -1; };

test('a thinking player: from the beginning to the toast', () => { const s = R.begin(), n = follow(s); assert.ok(s.cheers && n > 8 && n < 16, `${n} steps`); });
test('ません stops what is happening; when nothing happens there is nothing to stop', () => {
  const s = R.begin(); R.turn(s, 'ochi', 'ません'); assert.equal(s.how.ochi, 'not'); assert.equal(R.bridge(s), false);
  R.turn(s, 'ochi', 'ます'); R.turn(s, 'ochi', 'ません'); assert.equal(R.bridge(s), true); R.turn(s, 'ochi', 'ました'); R.turn(s, 'ochi', 'ません'); assert.equal(R.bridge(s), false);
});
test('ました solves everything but the last one', () => { const s = R.begin(); for (const v of ['ake', 'waki', 'hakobi', 'nomi', 'ki', 'yasumi']) { s.over = true; R.turn(s, v, 'ました'); if (v === 'nomi') R.turn(s, 'nomi', 'ましょう'); } assert.ok(s.rested); R.turn(s, 'nomi', 'ました'); assert.equal(s.cheers, false); R.turn(s, 'nomi', 'ましょう'); assert.equal(s.cheers, true); });
test('no order of cranking is a dead end', () => {
  const seen = new Map(), todo = [R.begin()]; let n = 0;
  while (todo.length && n < 5000) {
    const s = todo.splice((n * 7919) % todo.length, 1)[0], k = key(s); if (seen.has(k)) continue; seen.set(k, 1); n++;
    const end = copy(s); assert.ok(follow(end) >= 0, `stuck: ${k}`);
    for (const v of R.stems(s)) for (const t of R.tails(s)) { const c = copy(s); R.turn(c, v, t); assert.ok(flag(v, t).text); if (!seen.has(key(c))) todo.push(c); }
    if (R.bridge(s) && !s.over) { const c = copy(s); c.over = true; todo.push(c); }
  }
  assert.ok(n > 1000, `${n} states`);
});

const B = await load('src/scenes/a4d.band.ts'), W = await load('src/scenes/a4d.wish.ts');
test('every wish can be written with the till', () => { for (const w of W.WISHES) { assert.ok(flag(w.verb, w.tail, w.who).text); assert.ok(B.VERBS.includes(w.verb) && B.PLAYERS.some((p) => p.who === w.who), w.who); } });
/** A table without guests: only the clock and the score. */
const table = () => { const nobody = { list: [], deed() {}, perform() {}, bob() {} }, kettle = { settle() {}, play: async () => true }, b = new B.Band(nobody, kettle, () => ({ play() {} })), got = []; let t = 0; b.seen = (p, verb, v, k, delay) => got.push({ who: p.who, verb, at: t + delay }); return { b, got, run: (sec, dt = () => 1 / 60) => { for (const end = t + sec; t < end;) { const d = dt(); t += d; b.update(d); } } }; };
test('the band plays ten minutes without losing a beat, whatever the frames do', () => {
  const { b, got, run } = table(); b.set('guard', 'tataki', 'ます'); let n = 1; run(600, () => { n = (n * 16807) % 2147483647; return 1 / 144 + ((n % 1000) / 1000) * 0.06; });
  const bars = 600 / B.BAR; assert.ok(Math.abs(got.length - bars * 6) <= 8, `${got.length} strokes in ${bars.toFixed(1)} bars`);
  for (let i = 6; i < got.length; i++) assert.ok(Math.abs(got[i].at - got[i - 6].at - B.BAR) < 1e-6, `stroke ${i} is ${(got[i].at - got[i - 6].at - B.BAR).toFixed(4)} s off`);
});
test('ました is an echo half a bar later, ません a hole, ましょう one bar for everybody', () => {
  let x = table(); x.b.set('gama', 'warai', 'ます'); x.b.set('kachi', 'warai', 'ました'); x.run(B.BAR * 4.5); const a = x.got.filter((q) => q.who === 'gama')[1].at, e = x.got.filter((q) => q.who === 'kachi').map((q) => (q.at - a) / B.BAR); assert.ok(e.some((q) => Math.abs(q - 0.5) < 1e-6), `${e}`);
  x = table(); x.b.set('guard', 'tataki', 'ます'); x.b.set('chika', 'ii', 'ません'); x.run(B.BAR * 4.4); assert.ok(!x.got.some((q) => q.who === 'chika')); assert.equal(x.got.filter((q) => Math.abs((q.at / B.BAR) % 1) < 0.001 || Math.abs((q.at / B.BAR) % 1) > 0.999).length, 0, 'nobody plays where Chika would have been');
  x = table(); x.b.set('guard', 'tataki', 'ます'); x.run(B.BAR * 0.5); x.b.set('all', 'utai', 'ましょう'); x.run(B.BAR * 4); const s = x.got.filter((q) => q.verb === 'utai').map((q) => q.at / B.BAR); assert.ok(s.length > 20 && Math.max(...s) - Math.min(...s) < 1, `${s.length} notes`); assert.ok(x.got.filter((q) => q.verb === 'tataki').some((q) => q.at / B.BAR > Math.max(...s)));
});
