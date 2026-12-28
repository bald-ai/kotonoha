// A climb from an older copy of the game: found in its drawer, looked at, taken in; nothing is lost on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './_load.mjs';

/** One browser: a cupboard that all pages from the disk share. */
const cupboard = {}; const disk = { getItem: (k) => cupboard[k] ?? null, setItem: (k, v) => { cupboard[k] = String(v); }, removeItem: (k) => { delete cupboard[k]; }, key: (i) => Object.keys(cupboard)[i] ?? null, get length() { return Object.keys(cupboard).length; } };
const page = (id) => { globalThis.localStorage = disk; globalThis.document = { getElementById: (x) => (x === 'gift' && id ? { textContent: JSON.stringify({ id }) } : null) }; };
const save = (f) => { const j = JSON.parse(fs.readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')); return typeof j['kotonoha.save'] === 'string' ? JSON.parse(j['kotonoha.save']) : j; };

page('new1');
const { Store } = await load('src/core/store.ts'), { lookAt, inOrder } = await load('src/game/old.ts');
const mid = save('saves-whole/a3s1.json'), early = save('saves-whole/a2s1.json'), whole = save('saves-whole/a4s4.json');

test('a new copy finds the climb of the old one, and says where it stands', () => {
  cupboard['kotonoha.her.old1'] = JSON.stringify(mid); cupboard['kotonoha.save'] = JSON.stringify(early); cupboard['kotonoha.gift'] = '{"v":1}'; cupboard['kotonoha.print.x'] = 'data:'; cupboard['kotonoha.her.torn'] = '{"v":1,';
  const s = new Store(); assert.equal(s.open(), false, 'her present begins with the envelope');
  const all = inOrder(s.others().map((d) => lookAt(d.save, d)).filter(Boolean)); assert.deepEqual(all.map((c) => c.key), ['kotonoha.her.old1', 'kotonoha.save'], 'the one that came furthest first');
  assert.ok(all[0].title.length > 3); assert.ok(all[0].words > 20, `${all[0].words} words`); assert.ok(all[0].view.whole); assert.equal(all[0].when, 0);
});
test('it is taken in; the old drawer stays; the same climb is not offered twice; the one that was here is put aside', () => {
  const s = new Store(); s.open(); s.set('fresh.start'); s.save(); const before = cupboard['kotonoha.her.old1'], d = s.others().find((x) => x.key === 'kotonoha.her.old1');
  assert.ok(s.take(d.save, d.key)); assert.equal(s.scene, mid.scene); assert.deepEqual(s.flags(), mid.flags); assert.equal(cupboard['kotonoha.her.old1'], before);
  const left = s.others(); assert.ok(!left.some((x) => x.key === 'kotonoha.her.old1')); assert.ok(left.find((x) => x.aside)?.save.flags['fresh.start']);
  s.set('further'); s.save(); const again = new Store(); assert.ok(again.open()); assert.ok(again.is('further')); assert.ok(!d.save.flags.further, 'they no longer share anything');
  cupboard['kotonoha.her.old1'] = JSON.stringify({ ...mid, flags: { ...mid.flags, more: true } }); assert.ok(again.others().some((x) => x.key === 'kotonoha.her.old1'), 'she has played on in the old one: then it is another climb');
  const back = again.others().find((x) => x.aside); assert.ok(again.take(back.save, back.key)); assert.ok(again.is('fresh.start')); assert.ok(again.others().find((x) => x.aside)?.save.flags.further, 'and there and back');
});
test('from the beginning: the climb that was here lies beside the new one, and there and back again', () => {
  const s = new Store(); s.open(); s.take(early); s.putAside(); s.reset(); assert.equal(s.scene, ''); assert.equal(Object.keys(s.flags()).length, 0);
  const kept = s.others().find((x) => x.aside); assert.equal(kept.save.scene, early.scene); s.set('new.one'); s.save();
  assert.ok(s.take(kept.save, kept.key)); assert.equal(s.scene, early.scene); assert.ok(s.others().find((x) => x.aside)?.save.flags['new.one']);
  s.putAside(); s.reset(); s.set('third'); s.save(); const both = s.others().filter((x) => x.aside); assert.equal(both.length, 2, 'two are kept'); assert.ok(both.some((x) => x.save.scene === early.scene)); assert.ok(both.some((x) => x.save.flags['new.one']));
});
test('what may be said about a climb', () => {
  assert.equal(lookAt({ v: 1, scene: 'prologue', spawn: '', flags: {}, sec: { here: { been: ['prologue'], scene: 'prologue' } } }), null, 'the first page alone is no climb');
  assert.equal(lookAt({ v: 1, scene: '', spawn: '', flags: {}, sec: {} }), null); assert.equal(lookAt({ v: 1, scene: '', spawn: '', flags: {}, sec: { here: { been: 'x', over: 4 } } }), null);
  const c = lookAt({ ...whole, sec: { ...whole.sec, here: { ...whole.sec.here, done: true } } }); assert.equal(c.view.id, 'a1s1', 'the slip tells nothing about the summit'); assert.doesNotMatch(c.title, /letter|elder|summit/i);
  const last = lookAt(whole); assert.notEqual(last.view.id, 'a4s4'); assert.ok(last.title);
  const one = lookAt({ v: 1, scene: 'a1s1', spawn: '', flags: {}, sec: { here: { been: ['prologue', 'a1s1'], scene: 'a1s1' } } }); assert.equal(one.view.whole, false, 'nothing finished yet: bare rock');
});
test('a word or a file from another computer; an old game reads the file, too', () => {
  const s = new Store(); s.open(); s.take(mid); const word = s.export(), file = `${word}\n:print:a1s1:data:image/jpeg;base64,AAAA\n`;
  assert.equal(s.read(file).scene, mid.scene); assert.equal(s.read(` ${word.slice(0, 40)}\n${word.slice(40)} `).scene, mid.scene); assert.equal(s.read('hello'), null); assert.equal(s.read(word.slice(0, 90)), null); assert.equal(s.read('KOTONOHA1-e30'), null);
  const old = /KOTONOHA\d+-([A-Za-z0-9+/]+)/.exec(file.replace(/\s+/g, ''))[1]; assert.equal(JSON.parse(Buffer.from(old, 'base64').toString()).scene, mid.scene, 'the reading of the copies that are out there');
});
test('whose climb it is, and the newest first', () => {
  const at = Date.UTC(2026, 11, 24, 17, 31), key = `kotonoha.her.${at.toString(36)}`; const c = lookAt(mid, { key }); assert.equal(c.made, at, 'the drawer says when the copy was made'); assert.equal(c.when, 0);
  assert.equal(lookAt({ ...mid, who: 'テレザ', t: at + 5 }, { key }).who, 'テレザ'); assert.equal(lookAt({ ...mid, flags: { ...mid.flags, envelope: 'テレザへ' } }).who, 'テレザ'); assert.equal(lookAt({ ...mid, flags: { ...mid.flags, envelope: 'アナタへ' } }).who, ''); assert.equal(lookAt(mid, { key: 'kotonoha.save' }).made, 0);
  const played = lookAt({ ...early, t: at + 1000 }, { key: 'kotonoha.her.x' }), aside = lookAt({ ...early, t: at + 9000 }, { aside: true }); assert.deepEqual(inOrder([aside, c, played]), [played, c, aside]);
});
