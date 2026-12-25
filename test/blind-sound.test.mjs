// The blindfold for sounds (tools/blindsound.mjs): nobody who knows Japanese may recognise a word, and what a real player can hear stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { language, NAMES, sounds } from '../tools/blindsound.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { WORDS, KANA, LINES, LOANWORDS, blindGlyph } = await language(root);
const plain = KANA.filter((k) => k.romaji && k.mark !== 'small'), TRUE = new Set(KANA.map((k) => k.romaji).filter(Boolean));

test('no blind syllable exists in Japanese, and no two sounds become one', () => {
  const seen = new Map();
  for (const k of plain) { const to = sounds.encode(k.romaji); if (to !== 'x') assert.ok(!TRUE.has(to) && sounds.run(to) === null, `${k.romaji} -> ${to} can be read as Japanese`); if (seen.has(to)) assert.equal(seen.get(to), k.romaji, `${to} is two sounds`); seen.set(to, k.romaji); }
  assert.ok(seen.size > 60);
});
test('no word of the game becomes another word, or stays itself, and what is typed finds the way back', () => {
  const all = new Set([...WORDS, ...LOANWORDS].map((w) => w.romaji.toLowerCase())), to = new Map();
  for (const w of WORDS) { const r = w.romaji.toLowerCase(), e = sounds.encode(r); assert.ok(!all.has(e), `${r} -> ${e}`); assert.equal(sounds.run(e.replace(/[^a-zāīūēō]/g, '')), null, `${e} can be read as Japanese`); assert.equal(sounds.decode(e), r); if (to.has(e)) assert.equal(to.get(e), r); to.set(e, r); }
});
test('the swapped sign and the swapped sound never meet as a true pair', () => {
  for (const k of plain) { const shown = KANA.find((x) => x.char === blindGlyph(k.char)); assert.notEqual(sounds.encode(k.romaji), shown?.romaji, `${k.char} is drawn as ${shown?.char} and sounds like it`); }
});
test('what one can hear stays: pairs with drops, rows, beats, doubles', () => {
  for (const [a, b, c] of [['ka', 'ga', 'l'], ['sa', 'za', 'r'], ['ta', 'da', 'l'], ['ha', 'ba', 'r']]) assert.equal(sounds.encode(a).slice(1), sounds.encode(b).slice(1), `${a} ${b} ${c}`);
  assert.equal(sounds.encode('kaki')[0], sounds.encode('ku')[0]); assert.match(sounds.encode('kitte'), /ccr/);
  assert.equal(sounds.encode('Tegami ga iru!'), `${sounds.encode('Tegami')} ${sounds.encode('ga')} ${sounds.encode('iru')}!`);
});
test('English lines keep their words and lose the names', () => {
  const t = 'She asks if Tegami has read it. No one came to me here.', e = sounds.prose(t); assert.ok(!/tegami/i.test(e)); assert.equal(e.replace(sounds.encode('Tegami'), 'Tegami'), t);
  for (const n of NAMES) assert.notEqual(sounds.prose(n), n); assert.equal(sounds.prose('A well-known one, so-so.'), 'A well-known one, so-so.'.replace('so-so', sounds.encode('so') + '-' + sounds.encode('so')));
});
test('every line somebody says can be swapped as a whole', () => { for (const l of LINES) if (l.romaji) for (const w of l.romaji.split(/[^A-Za-zāīūēō'-]+/)) for (const p of w.split('-')) if (p && !/^[wh]$|^r+$|z+/i.test(p)) assert.ok(sounds.run(p) || TRUE.has(p), `${l.romaji}: ${p}`); });
test('the blindfold in a page: sounds are swapped, English words that look like sounds are not', async () => {
  // a page of a few boxes, without a browser: just enough of the DOM for blindfold()
  const box = (cls, up) => ({ nodeType: 1, className: cls, tagName: 'SPAN', closest: (sel) => (sel.split(',').some((x) => cls.split(' ').includes(x.slice(1))) ? {} : up?.closest(sel) ?? null) });
  const line = box('narr'), texts = [['to', box('w', line)], ['so', box('w', line)], ['Tegami', box('w', line)], ['me', box('w', line)], ['te', box('say-sound')], ['to', box('leaf-gloss')], ['mountain', box('leaf-gloss')], ['ga', box('nb-ro it')], ['Kotonoha', box('cover-latin it')]].map(([data, p]) => ({ nodeType: 3, data, parentElement: p }));
  let hear; const was = {}; for (const [k, v] of Object.entries({ MutationObserver: class { constructor(f) { hear = f; } observe() {} }, document: {}, NodeFilter: { SHOW_TEXT: 4 } })) { was[k] = globalThis[k]; globalThis[k] = v; }
  try { const { blindfold, forPage } = await import('../tools/blindsound.mjs'); blindfold(await forPage(root)); hear([{ type: 'childList', addedNodes: texts }]); } finally { for (const k in was) globalThis[k] = was[k]; }
  assert.deepEqual(texts.map((t) => t.data), ['to', 'so', sounds.encode('Tegami'), 'me', sounds.encode('te'), sounds.encode('to'), 'mountain', sounds.encode('ga'), 'Kotonoha']);
});
test('signs made of two show the blind shapes of their parts, in the seats of the true ones', async () => {
  const was = globalThis.location; globalThis.location = { hash: '#blind=7', search: '', href: 'file:///x#blind=7' };
  try {
    const { load } = await import('./_load.mjs'), { blindfoldInk, isComposed, glyph, blindPicture } = await load('test/_blind-entry.ts'), n = (c) => glyph(c).strokes.length, real = n('休');
    assert.equal(real, 6); const parts = Object.fromEntries([...'人木日月女子門口耳田力'].map((c) => [c, glyph(blindPicture(c)).strokes.length])); blindfoldInk();
    for (const [c, ...p] of ['休人木', '林木木', '森木木木', '明日月', '好女子', '男田力', '問門口', '聞門耳'].map((x) => [...x])) { assert.ok(isComposed(c), c); assert.equal(n(c), p.reduce((k, x) => k + parts[x], 0), `${c} is drawn from ${p.join(' and ')}`); assert.deepEqual(glyph(c).components.map((x) => (p.includes(x.orig) ? x.orig : x.el)), p); for (const x of glyph(c).components) assert.ok(x.box.every((v) => v > -0.05 && v < 1.05)); }
    for (const c of '山川木人花言') assert.ok(!isComposed(c), c);
  } finally { if (was === undefined) delete globalThis.location; else globalThis.location = was; }
});
