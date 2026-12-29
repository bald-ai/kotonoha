// The large card of a word (src/ui/tell.ts, turns.ts, pins.ts "stays", room.ts): one at a time, long enough to be read aloud once, still, and on nothing that matters.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { load } from './_load.mjs';

globalThis.window ??= { addEventListener() {} };
globalThis.document ??= { documentElement: {} };
globalThis.getComputedStyle = (e) => (e?.fake ? { translate: e.style.translate || 'none' } : { fontSize: '16px' });
const { Pins } = await load('src/ui/pins.ts'), { cardSeconds, Turns, WORDS, BEATS, EYES } = await load('src/ui/turns.ts'), { pagesOf } = await load('src/ui/news.ts');
const W = 1280, H = 720, REM = 16;
function desk() {
  const late = [], stage = { width: W, height: H, late, cam: { project: (x, y, z, o) => { o.x = x; o.y = y; return z >= 0; }, pixelsPerMetre: () => 60 } }, pins = new Pins(stage, { append() {} });
  const put = (at, w, h, o) => { const p = pins.add({ classList: { add() {}, toggle() {} }, style: {} }, at, o); p.w = w; p.h = h; p.place(stage, REM, pins, pins.list.length - 1); return p; };
  const strip = (w, h) => { const style = { translate: '', transitionProperty: '' }, e = { fake: true, style, getBoundingClientRect: () => { const [a, b] = (style.translate || '0 0').split(' ').map(parseFloat), x = (W - w) / 2, y = H - 37 - h; return { left: x + a, top: y + b, right: x + a + w, bottom: y + b + h, width: w, height: h }; } }; pins.loose(e); return pins.papers.at(-1); };
  const ties = [], card = (at, w = 357, h = 130) => put(at, w, h, { about: 0.35, leave: 2, rank: 3, stays: true, tie: (on, ...l) => { ties[0] = on ? l : null; } });
  return { pins, put, card, strip, ties, frame: (n = 1) => { for (let i = 0; i < n; i++) late.forEach((f) => f(1 / 60)); } };
}
const hit = (a, b) => a.x + 1 < b.x + b.w && a.x + a.w - 1 > b.x && a.y + 1 < b.y + b.h && a.y + a.h - 1 > b.y, box = (l, t, r, b) => ({ x: l, y: t, w: r - l, h: b - t });

const table = () => { const t = new Turns(), log = [], lost = []; t.lost = (k) => lost.push(k); return { t, log, lost, turn: (key, seconds = 3) => ({ key, seconds, show: () => { log.push(`+${key}`); return (quick) => { log.push(`${quick ? '!' : '-'}${key}`); }; } }), run: (s, look) => { for (let i = 0; i < Math.round(s * 60); i++) t.update(1 / 60, look); } }; };
test('one card at a time: never two, and never queued behind the action', () => {
  const { t, log, lost, turn, run } = table(); t.add(turn('one')); run(0.5); assert.deepEqual(log, ['+one']); run(0.4); t.add(turn('two')); run(0.4); t.add(turn('three')); run(0.4); t.add(turn('big')); assert.deepEqual(lost, ['two', 'three'], 'the newest one waits'); run(1.2); assert.deepEqual(log, ['+one', '-one'], 'one has had 2.4 s and makes room'); run(0.8); assert.deepEqual(log, ['+one', '-one', '+big'], 'it did not have to wait long'); run(4); assert.equal(log.at(-1), '-big');
  t.add(turn('sun', 4)); run(0.5); t.add(turn('water')); run(6); assert.deepEqual(log.slice(4), ['+sun', '-sun', '+water'], 'the sun has had 2.4 s and makes room: both are read'); assert.deepEqual(lost.slice(2), [], 'nothing is lost');
});
test('first the world answers, then the card comes; and only calm seconds count as reading time', () => {
  const { t, log, lost, turn, run } = table(), world = { moving: true }; t.add(turn('mountain')); run(2, world); assert.deepEqual(log, [], 'the valley folds open: no paper on it'); run(0.4, world); assert.deepEqual(log, ['+mountain'], 'the first two seconds are for the world'); run(4, world); run(2.9); assert.deepEqual(log, ['+mountain'], 'three calm seconds from the moment the camera stands'); run(0.7); assert.deepEqual(log, ['+mountain', '-mountain']);
  run(5); t.add(turn('small')); run(0.6); assert.equal(log.at(-1), '+small', 'nothing big happens: at once'); run(5); t.add(turn('restless')); run(0.5); run(20, world); assert.equal(log.at(-1), '-restless', 'a picture that never rests does not hold it for ever');
  run(5); t.add(turn('next', 6)); run(1); run(1.4, { busy: true }); assert.equal(log.at(-1), '+next', 'a glance at least'); run(0.5, { busy: true }); assert.equal(log.at(-1), '-next', 'the next leaf is in her hand: she has gone on');
  run(5); t.add(turn('click')); run(0.5, { clicks: 7 }); run(2.5, { moving: true, clicks: 8 }); assert.equal(log.at(-1), '+click'); run(1, { moving: true, clicks: 8 }); assert.equal(log.at(-1), '-click', 'she has clicked on, and it has had its time');
  run(5); t.add(turn('hand')); run(5.4, { busy: true }); assert.deepEqual(lost, ['hand'], 'she does something else already'); run(1); t.add(turn('a')); run(3, world); t.add(turn('b')); run(3, world); assert.deepEqual(log.slice(-3), ['+a', '-a', '+b'], 'a film that tells one word after the other: each has its time');
});
test('she has gone through the gate before the card came: no card over another place, only the notebook has the word', () => {
  const { t, log, lost, turn, run } = table(); let gone = false; const word = (key) => Object.assign(turn(key), { gone: () => gone });
  t.add(word('shoes')); run(0.2); gone = true; run(3); assert.deepEqual([log, lost], [[], []], 'it waits: the picture may come back'); run(2.4); assert.deepEqual([log, lost], [[], ['shoes']]);
  gone = false; t.add(word('gate')); run(0.2); gone = true; run(1.5); gone = false; run(0.3); assert.deepEqual(log, ['+gate'], 'the camera had only looked away'); gone = true; run(2); assert.deepEqual(log, ['+gate'], 'and whoever is reading reads on');
});
test('whoever looks at it may keep it: the pointer holds its time, a click pins it, the next click lets it go', () => {
  const { t, log, turn, run } = table(), on = () => log.at(-1)?.[0] === '+'; t.add(turn('a')); run(1.4); t.over(true); run(5); assert.ok(on(), 'the pointer lies on it'); t.over(false); run(0.6); assert.ok(on(), 'and a moment longer'); run(1); assert.ok(!on());
  run(5); t.add(turn('b')); run(1); t.over(true); run(30); assert.ok(!on(), 'a hand that lies still is no wish: not for ever'); run(5); t.add(turn('c')); run(1); assert.equal(t.pin(), true); run(40); assert.ok(on(), 'pinned'); assert.equal(t.pin(), false); run(0.4); assert.ok(!on(), 'let go');
  run(5); t.add(turn('d')); run(1); t.pin(); run(10); assert.ok(on()); t.add(turn('e')); run(1); assert.deepEqual(log.slice(-2), ['-d', '+e'], 'the next word has come back: she has gone on');
});
test('a new place: the card she is reading stays until it is read; a page or a title over the picture: whoever has not read it gets it once more', () => {
  const a = table(); a.t.add(a.turn('a')); a.run(1); a.t.leave(); a.run(1); assert.deepEqual(a.log, ['+a']); a.run(3); assert.deepEqual(a.log, ['+a', '-a']);
  const b = table(); b.t.add(b.turn('a')); b.run(1); b.run(4, { covered: true }); assert.deepEqual(b.log, ['+a', '!a']); b.run(1); assert.deepEqual(b.log, ['+a', '!a', '+a']); b.run(2.4); b.run(0.1, { covered: true }); b.run(3); assert.deepEqual(b.log.slice(3), ['!a'], 'read: once is enough');
  const c = table(); c.t.add(c.turn('a')); c.run(1); c.t.leave(); c.run(1, { covered: true }); c.run(3); assert.deepEqual(c.log, ['+a', '!a'], 'it belongs to the place before: not in the next one'); const d = table(); d.t.add(d.turn('a')); d.run(1); d.t.add(d.turn('b')); d.t.clear(); d.run(5); assert.deepEqual(d.log, ['+a', '!a'], 'she looks into the notebook: all of it stands there');
});
test('reading time: counted for a beginner who reads the card aloud once', () => {
  const near = (l, s) => assert.ok(Math.abs(cardSeconds(l) - s) < 0.02, `${l.kanji ?? l.kana}: ${cardSeconds(l).toFixed(2)} s, not ${s}`);
  near({ kanji: '山', meaning: 'mountain' }, EYES + 4 / WORDS + 4 / BEATS); /* mountain, alone, with, others · ya-ma, sa-n */ near({ kanji: '大', meaning: 'big' }, EYES + 4 / WORDS + 6 / BEATS); /* o-o-ki-i, da-i */ near({ kanji: '峠', meaning: 'mountain pass' }, 3); /* one voice, no "alone": short, but never under three seconds */
  near({ kana: 'かに', meaning: 'crab' }, 3); assert.ok(cardSeconds({ kanji: '四', meaning: 'four' }) > 5, 'three voices'); for (const l of [{ kana: 'は', meaning: 'as for' }, { kana: 'いる', meaning: 'be there (living things)' }]) assert.ok(cardSeconds(l) >= 3 && cardSeconds(l) <= 7);
});

test('no room beside its thing: the nearest free place, wherever it is, and a thread that leads to the thing', () => {
  const d = desk(), wall = []; for (let x = 0; x < 9; x++) for (let y = 0; y < 5; y++) if (x > 2) wall.push([60 + x * 140, 60 + y * 130, 180 + x * 140, 170 + y * 130, 2]); d.pins.eyes = (to) => { for (const b of wall) to.add(...b); };
  const c = d.card([700, 360, 1]); d.frame(5); for (const b of wall) assert.ok(!hit(c, box(...b)), `${c.x},${c.y} lies on ${b}`); assert.ok(d.ties[0], 'it is far away: a thread'); assert.ok(c.x < 330);
  const e = desk(), n = e.card([640, 300, 1]); e.frame(5); assert.equal(e.ties[0], null, 'right beside its thing: none'); assert.ok(n.y > 300 && Math.abs(n.x + 178 - 640) < 2, 'below it');
});
test('it stands still while the picture pans and its thing walks away, and it stays when its thing has left the picture', () => {
  const d = desk(), at = { pos: { x: 640, y: 300, z: 1 } }, c = d.card(at); d.frame(5); const x = c.x, y = c.y; for (let i = 0; i < 90; i++) { at.pos.x += 4; d.frame(); } assert.deepEqual([c.x, c.y], [x, y]); assert.ok(d.ties[0], 'the thread follows');
  at.pos.z = -1; d.frame(30); assert.deepEqual([c.x, c.y], [x, y]); assert.equal(c.hidden, false); assert.equal(d.ties[0], null); at.pos.z = 1; at.pos.x = 5000; d.frame(30); assert.deepEqual([c.x, c.y], [x, y]);
});
test('she walks under it, or a golden place opens there: it makes room at once, and only as far as it must', () => {
  const d = desk(), her = [0, 0, 1, 1, 3]; d.pins.eyes = (to) => to.add(...her); const c = d.card([640, 300, 1]); d.frame(5); const y = c.y, x = c.x; her.splice(0, 4, x + 300, y + 20, x + 360, y + 160); d.frame(40); assert.ok(!hit(c, box(...her)), `${c.x},${c.y} ${her}`); assert.ok(Math.hypot(c.x - x, c.y - y) < 190, 'not across the picture');
});
test('the two buttons, notebook and bag, the ribbon, speech and the narrator: never under a card, and nobody lies on a card', () => {
  const d = desk(); d.pins.marks = true; d.pins.ribbon.r = 480; d.pins.ribbon.b = 72; const s = d.strip(500, 54); d.frame(2); const said = d.put([1100, 200, 1], 270, 88, { about: 0, likes: 'above', rank: 3 }), c = [d.card([1240, 60, 1]), d.card([90, 640, 1]), d.card([200, 60, 1]), d.card([1100, 230, 1])]; d.frame(60);
  const later = d.put([c[0].x + 100, c[0].y + 60, 1], 270, 88, { about: 0, likes: 'above', rank: 3 }); d.frame(60); // somebody speaks right where a card lies
  for (const k of c) for (const [n, b] of Object.entries({ buttons: box(W - 8 * REM, 0, W, 4.7 * REM), notebook: box(0, H - 6 * REM, 11 * REM, H), ribbon: box(0, 0, 480, 72), said, later, narrator: box(s.l, s.t, s.l + s.w, s.t + s.h) })) assert.ok(!hit(k, b), `a card lies on ${n}`);
  for (const a of c) for (const b of c) if (a !== b) assert.ok(!hit(a, b));
});
test('the narrator at the upper edge starts to the right of the ribbon or below it, with a gap, also when the ribbon has just grown longer', () => {
  const d = desk(); d.pins.marks = true; d.pins.eyes = (to) => to.add(150, 420, 1130, 700, 2); d.pins.ribbon.r = 380; d.pins.ribbon.b = 72; const s = d.strip(560, 54), far = () => Math.max(s.l - d.pins.ribbon.r, s.t - d.pins.ribbon.b) / REM; d.frame(2); assert.ok(s.t < 420, 'it has gone up'); assert.ok(far() >= 0.75, `${far()} rem`);
  d.pins.ribbon.r = 620; d.frame(40); assert.ok(far() >= 0.75 || s.t - d.pins.ribbon.b >= 0.3 * REM, `grown: ${far()} rem`); assert.ok(!hit(box(s.l, s.t, s.l + s.w, s.t + s.h), box(0, 0, 620, 72)));
});

/** What was in the way whenever a card came, in all places of the dry climb: node tools/labels.mjs --room test/ui-room.jsonl */
const file = new URL('./ui-room.jsonl', import.meta.url), room = existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
test(`every card of the climb (${room.length}) finds a place where it covers nothing that matters`, () => {
  assert.ok(room.length > 90, `${room.length} cards recorded`); const bad = []; let threads = 0;
  for (const r of room) {
    const d = desk(); d.pins.marks = true; [d.pins.ribbon.r, d.pins.ribbon.b] = r.ribbon; d.pins.eyes = (to) => { for (let i = 0; i < r.seen.length; i += 5) to.add(...r.seen.slice(i, i + 5)); };
    const paper = r.paper.map(([kind, l, t, right, b]) => [kind, d.put([(l + right) / 2, b, 1], right - l, b - t, { rank: 3, keep: 0 })]); d.frame(2); const c = d.card([r.x, r.y, r.x < -40 || r.y < -40 || r.x > W + 40 || r.y > H + 40 ? -1 : 1], r.w, r.h); d.frame(8); if (d.ties[0]) threads++; const under = [['ribbon', box(0, 0, ...r.ribbon)], ['buttons', box(W - 8 * REM, 0, W, 4.7 * REM)], ['notebook', box(0, H - 6 * REM, 11 * REM, H)], ...paper]; for (let i = 0; i < r.seen.length; i += 5) if (r.seen[i + 4] >= 3) under.push([r.seen[i + 4] >= 4 ? 'a golden place' : 'her or a leaf', box(...r.seen.slice(i, i + 4))]);
    const on = under.filter(([, b]) => b.w > 0 && hit(c, b)).map(([n]) => n); if (on.length) bad.push(`${r.at} ${r.card}: on ${on.join(', ')}`);
  }
  assert.deepEqual(bad, []); assert.ok(threads < room.length * 0.4, `${threads} of ${room.length} need a thread`);
});

test('the notebook opens at the word on the newest card', () => {
  const w = (id, glyph, kanji, kana, state = 'known') => ({ id, glyph, ...(kanji ? { kanji } : {}), ...(kana ? { kana } : {}), state }), book = [{ words: [w('yama', '山', '山', 'やま'), w('ookii', '大', '大きい')] }, { words: [w('kani', 'かに', '', 'かに'), w('hana', '花', '花')] }];
  assert.deepEqual(pagesOf(['かに', '山'], book), ['kani', 'yama']); assert.deepEqual(pagesOf(['大'], book), ['ookii'], '大 stands on the page of 大きい'); assert.deepEqual(pagesOf(['は', '花'], book), ['hana'], 'a little word has no page'); assert.deepEqual(pagesOf([], book), []); assert.deepEqual(pagesOf(['@pic:a1s1.x', '山'], book), ['yama'], 'pictures and sounds have pages of another kind');
});
