// III-4, the Christmas market. Landing runs only the quick part. `LONG=1 node --test test/a3s4.test.mjs` plays it in Node (test/_play.mjs): from the arch to
// the summit stairs with real clicks, twelve names, a reload in the middle of the big moments (about two minutes on a quiet machine).
import assert from 'node:assert/strict';
import test from 'node:test';
import { load } from './_load.mjs';
import { L } from './lang-load.mjs';
import { playground } from './_play.mjs';

const OPENING = ['card', 'lit', 'badge', 'peel', 'door', 'night', 'turn', 'stop'], SQUARE = [...OPENING, 'arch', 'stalls', 'str.0', 'moka.met', 'order.A', 'order.B', 'order.C', 'orders', 'str.1', 'read', 'kids', 'words', 'str.2'], PRESENTS = [...SQUARE, 'star', 'to', 'tree', 'bells', 'gift.chika', 'gift.taro', 'gift.noel', 'gift.tegami', 'noel.tag', 'ask'];
const LONG = { skip: process.env.LONG ? false : 'only with LONG=1' };
const at = (l) => Object.fromEntries(l.map((k) => [`a3s4.${k}`, true]));
const clean = (p) => assert.deepEqual(p.errors, [], p.errors[0]);
/** A click anywhere in the picture. */
async function tap(p) { p.pointer('down', 0.5, 0.7); await p.step(0.1); p.pointer('up', 0.5, 0.7); await p.step(0.1); }
/** Moves the flame over the paper until every sign has come out. */
async function warm(p, done, limit = 90) { for (let t = 0; t < limit && !done(); t += 0.25) { p.pointer('move', 0.5 + 0.08 * Math.sin(t * 3), 0.25 + 0.5 * ((t % 9) / 9)); await p.step(0.25); } assert.ok(done(), 'the signs never came out'); await p.calm(90); }

test('every letter of every known name hangs on a lamp of the market', async () => {
  const { homeSign } = await load('src/scenes/a3s4.home.ts'); let alone = 0;
  for (const n of L.knownNames()) {
    const e = L.envelope(n.name, { override: n.kana }), set = L.marketSet(e.name, 'spine'), goods = set.words.map((w) => w.kata);
    for (const g of e.glyphs) if (!g.to && g.char !== '・') { const h = homeSign(g.char, goods); assert.notEqual(h.word, 'トイレ'); assert.equal([...h.word][h.pick], g.char, `${n.kana}: ${g.char}`); if (h.word === g.char) { alone++; assert.ok(set.missing.includes(g.char), `${n.kana}: nobody shows ${g.char}`); } }
  }
  assert.ok(alone < 20, `${alone} letters without a sign`);
});

/** Beside the envelope: in this window no lamp is cut by the edge and none hides behind the paper. */
function fits(p, w, h, name) {
  const { close, name: N } = p.ctx.market, cam = p.app.cam, s = { x: 0, y: 0 }, at = (q) => { assert.ok(cam.project(q.x, q.y, q.z, s)); return { ...s }; }, W = p.app.width, H = p.app.height;
  N.toClose('name'); close.arrange(w / h); cam.resize(w, h); cam.cut('warm'); const m = close.paper.mesh, sx = m.scale.x / 2, sy = m.scale.y / 2, a = at({ x: m.position.x - sx, y: m.position.y + sy, z: m.position.z }), b = at({ x: m.position.x + sx, y: m.position.y - sy, z: m.position.z });
  for (const row of close.homes) for (const l of row) { const c = at(l.pos), r = (l.size / 2) * cam.pixelsPerMetre(l.pos.x, l.pos.y, l.pos.z), say = `${name} in ${w} x ${h}: ${row.map((q) => q.char).join('')}`; assert.ok(c.x - r > 4 && c.x + r < w - 4 && c.y - r > 4 && c.y + r < h - 4, `${say} is cut (${c.x.toFixed(0)}, ${c.y.toFixed(0)})`); assert.ok(c.x + r < a.x || c.x - r > b.x || c.y + r < a.y, `${say} hides behind the paper`); }
  N.toSquare('walk'); cam.resize(W, H); cam.cut('walk');
}

test('from the arch to the summit stairs, with real clicks', LONG, async () => {
  const p = await playground('a3s4', { loud: false }), use = (id, o) => p.click(id, o), mk = () => p.ctx.market; await p.step(3);
  await p.put('火', 'chika'); for (const id of ['box:door', 'box:shut', 'box:light', 'box:start']) await use(id); await p.step(3); await use('box:stop'); await use('loose:ト'); await use('loose:マ'); assert.ok(p.is('arch'));
  const s = mk().stalls; for (let i = 0; i < s.n; i++) { await use(`board:${s.wares[i]}`); await use(`stall:${i}`); } assert.ok(p.is('stalls')); await p.calm();
  await use('stand'); await p.calm(); const order = async (l, t) => { if (p.has('stand')) await use('stand'); for (const id of l) await use(`take:${id}`); await use(`table:${t}`); };
  await order(['coffeeS'], 'B'); assert.ok(!p.is('order.B')); await use('stand'); while (p.has('tray:0')) await use('tray:0'); await order(['cocoaS', 'cocoaS', 'cocoaS'], 'B'); await order(['soupL', 'toast', 'toast', 'toast'], 'C'); for (let i = 0; i < 40 && !p.is('orders'); i++) await p.step(0.5); assert.ok(p.is('orders') && p.is('order.A')); /* (the cook serves the third table himself) */ await p.calm();
  await use('stone:火'); await use('stone:言'); assert.ok(p.is('read')); void p.app.use(p.get('brazier')); await p.step(2); await warm(p, () => p.is('words')); await p.calm(); await p.step(12); assert.ok(p.is('kids') && p.is('str.2'));
  await use('switch'); await use('lamp:トイレ:0'); await use('socket'); assert.ok(p.is('to')); await use('switch', { limit: 90 }); assert.ok(p.is('names') && !p.is('tree')); for (let i = 0; i < 4; i++) { await tap(p); await p.step(1.6); } assert.ok(p.is('tree')); await p.calm(90); assert.ok(p.is('bells')); // every press one ring more
  for (const g of ['taro', 'chika', 'noel', 'tegami']) { await use(`gift:${g}`); await use(`to:${g}`); } await p.calm(); assert.ok(p.is('ask'));
  await p.put('口', 'badge'); await use('bag'); await use('hot:fire'); void p.app.use(p.get('warm:noel')); await p.step(6); await warm(p, () => p.is('name')); await p.calm(90); assert.ok(p.told.includes('There you are.')); assert.ok(p.store.is('her.dress'));
  for (let i = 0; i < 80 && !p.is('fly'); i++) await p.step(0.5); assert.ok(p.is('fly')); for (let i = 0; i < 4; i++) { await tap(p); await p.step(0.8); } for (let i = 0; i < 40 && !p.is('stairs'); i++) await p.step(0.5); assert.ok(p.is('flown') && p.is('stairs')); clean(p); p.close(); // (the letters of her name go up, one click each)
});

test('a reload in the middle of anything, and any name on the envelope', LONG, async () => {
  for (const [name, flags] of [['エマ', OPENING.slice(0, 2)], ['アンナ・カロリーナ', [...OPENING, 'arch']], ['クヴィエトスラヴァ', [...SQUARE]], ['ヴァレンティーナ', [...SQUARE, 'star', 'to']], ['シャーロット', [...SQUARE, 'star', 'to', 'tree']], ['ミッシェル', [...PRESENTS, 'mark']]]) {
    let p = await playground('a3s4', { hash: `name=${encodeURIComponent(name)}`, flags: at(flags), spawn: flags.includes('arch') ? 'square' : 'yard', loud: false }); await p.step(4); await p.calm(90); clean(p); p = await p.reload(); await p.step(4); await p.calm(90); clean(p); p.close();
  }
  for (const name of ['アナタ', 'テレザ', 'ヴェロニカ', 'クヴィエトスラヴァ', 'アンナ・カロリーナ', 'リー']) {
    const p = await playground('a3s4', { hash: `name=${encodeURIComponent(name)}`, flags: at([...PRESENTS, 'mark', 'bag']), spawn: 'square', loud: false }); await p.step(3); for (const [w, h] of [[1280, 720], [1180, 820], [1920, 800], [480, 900], [390, 844]]) fits(p, w, h, name); void p.app.use(p.get('warm:noel')); await p.step(6); await warm(p, () => p.is('name'), 120); assert.ok(p.said.some((l) => l.startsWith(name))); clean(p); p.close();
  }
});
