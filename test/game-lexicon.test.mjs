import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';

const { Lexicon } = await load('src/game/lexicon.ts');
const D = await load('src/game/dict.ts');
const { Store } = await load('src/core/store.ts');
const make = () => { const store = new Store(); let n = 0; return { store, lex: new Lexicon(store, () => { n++; }), changes: () => n }; };
const PLACES = [{ place: 'a1.trailhead', title: 'T', act: 1 }, { place: 'a2.ferry', title: 'F', act: 2 }, { place: 'a3.street', title: 'S', act: 3 }];

test('dictionary: finds words by writing, takes particles off, knows scripts', () => {
  assert.equal(D.entryOf('山').id, 'yama');
  assert.equal(D.entryOf('休').id, 'yasumu');
  assert.equal(D.entryOf('ホテル').id, 'k.hotel');
  assert.equal(D.entry('hotel').id, 'k.hotel');
  assert.equal(D.entryOf('コーヒー'), D.entry('k.coffee'), 'a core word that is also a foreign word is one word');
  assert.throws(() => D.entry('nonsense'));
  assert.deepEqual(D.wordsIn('かわは おおきい。'), ['kawa', 'p.wa', 'ookii']);
  assert.deepEqual(D.signsIn('かに、かわ！'), ['か', 'に', 'わ']);
  assert.equal(D.scriptOfText('読む'), 'kanji');
  assert.equal(D.scriptOfText('ホテル'), 'kata');
  assert.equal(D.twinOf('か'), 'カ');
});

test('Act I: seen, guessed, known; no sound for a kanji before the River', () => {
  const { lex, changes } = make();
  assert.equal(lex.lookup('山'), null);
  lex.see('山', 'a1.trailhead:milestone');
  assert.deepEqual(lex.lookup('山'), { glyph: '山', script: 'kanji', state: 'seen' });
  lex.guess('山', '  crown ');
  assert.equal(lex.lookup('山').state, 'guessed');
  assert.equal(lex.lookup('山').guess, 'crown');
  assert.equal(lex.guessOf('yama'), 'crown', 'a note on the page and a note on the sign are one note');
  const got = lex.confirm(['山'], 'a1.trailhead:valley');
  assert.equal(got.length, 1);
  assert.equal(got[0].meaning, 'mountain');
  assert.equal(got[0].romaji, undefined);
  const v = lex.lookup('山');
  assert.equal(v.state, 'known'); assert.equal(v.meaning, 'mountain'); assert.equal(v.sound, undefined); assert.ok(v.story);
  assert.equal(lex.confirm(['山'], 'a1.trailhead:valley').length, 0, 'nothing new the second time');
  assert.equal(lex.book(PLACES).flatMap((p) => p.words).filter((w) => w.state === 'known').length, 1, 'one leaf on the tree');
  assert.ok(changes() >= 3);
});

test('two faces: hearing "yama" gives nothing away, linking them joins the pages', () => {
  const { lex } = make();
  lex.confirm(['山'], 'a1.trailhead:valley');
  lex.see('やま', 'a2.ferry:nagi', { heard: true });
  assert.equal(lex.lookup('山').sound, undefined);
  assert.equal(lex.lookup('やま').meaning, undefined);
  assert.equal(lex.lookup('やま').sound, 'yama');
  const before = lex.book(PLACES).flatMap((p) => p.words);
  assert.deepEqual(before.map((w) => [w.id, w.glyph, w.state]), [['yama', '山', 'known'], ['yama~', 'やま', 'seen']]);
  lex.guess('yama~', 'boat?');
  assert.equal(lex.lookup('やま').guess, 'boat?');
  assert.equal(lex.guessOf('yama'), '', 'the other face keeps its own note');
  const got = lex.confirm(['やま'], 'a2.ferry:stones');
  assert.equal(got[0].kanji, '山'); assert.equal(got[0].kana, 'やま'); assert.equal(got[0].romaji, 'yama');
  assert.equal(lex.lookup('山').sound, 'yama');
  assert.deepEqual(lex.lookup('やま').links, ['山']);
  assert.equal(lex.book(PLACES).flatMap((p) => p.words).length, 1, 'still one leaf on the tree');
});

test('kana: a confirmed word teaches the sound of each sign, but a loose sign is no word', () => {
  const { lex } = make();
  lex.see('き', 'a2.ferry:stone');
  assert.equal(lex.lookup('き').state, 'seen');
  lex.confirm(['かわ', 'にわ', 'かに'], 'a2.ferry:signs');
  assert.deepEqual([...lex.kana().hira].sort(), ['か', 'に', 'わ'].sort());
  assert.equal(lex.lookup('か').sound, 'ka');
  assert.ok(lex.canRead('わに')); assert.ok(!lex.canRead('いか'));
  lex.see('わに', 'a2.ferry:extra');
  assert.equal(lex.lookup('わに').sound, 'wani', 'she can read it, so she may hear it');
  assert.equal(lex.lookup('わに').meaning, undefined);
  lex.confirm(['カ'], 'a3.street:sign');
  assert.deepEqual(lex.lookup('カ').links, ['か']);
  assert.deepEqual(lex.lookup('か').links, ['カ']);
});

test('Tegami stays a name until it is unlocked', () => {
  const { lex } = make();
  lex.see('てがみが いる', 'a2.ferry:nagi', { heard: true });
  assert.deepEqual(lex.lookup('てがみ'), { glyph: 'てがみ', script: 'hira', state: 'known', sound: 'Tegami' });
  assert.equal(lex.lookup('手紙'), null, 'the two signs side by side say nothing yet');
  assert.ok(!JSON.stringify(lex.book(PLACES)).includes('letter'));
  assert.ok(!lex.book(PLACES).some((p) => p.words.some((w) => w.id.startsWith('tegami'))));
  lex.unlock('tegami');
  lex.confirm(['手紙', 'てがみ'], 'a2.ferry:x');
  assert.equal(lex.lookup('手紙').meaning, 'letter');
});

test('ledger: counts clues before, and places after', () => {
  const { lex } = make();
  lex.see('木', 'a1.trailhead:~leaf'); lex.see('木', 'a1.trailhead:pose'); lex.see('木', 'a1.trailhead:pose');
  lex.confirm(['木'], 'a1.trailhead:valley');
  let r = lex.ledger()[0];
  assert.deepEqual(r.problems.length, 2);
  assert.equal(r.first, 'a1.trailhead:pose');
  lex.see('木', 'a2.ferry:gate');
  r = lex.ledger()[0];
  assert.deepEqual(r.usedLater, ['a2.ferry:gate']);
  assert.equal(r.problems.length, 1);
});
test('ledger: a clue she walked past was still there; a sign she made herself needs none', () => {
  const { lex } = make();
  lex.around = (c) => (c === '川' ? ['a1.trailhead:post', 'a1.trailhead:valley'] : []);
  lex.see('川', 'a1.trailhead:fall'); lex.confirm(['川'], 'a1.trailhead:valley'); lex.see('川', 'a2.ferry:gate');
  let r = lex.ledger()[0]; assert.equal(r.offered, 2); assert.deepEqual(r.problems, []);
  lex.made('明', ['日', '月'], 'a1.shrine:both'); lex.confirm(['明'], 'a1.shrine:both'); lex.see('明', 'a2.ferry:sky');
  r = lex.ledger().find((x) => x.sign === '明'); assert.equal(r.made, '日+月'); assert.deepEqual(r.problems, []);
});

test('reading the letter: what she knows comes back, what she never met stays out of the book', () => {
  const { lex } = make(); lex.see('山', 'a1.trailhead:a'); lex.see('山', 'a1.trailhead:b'); lex.confirm(['山'], 'a1.trailhead:tag');
  lex.use('山', 'a4.tree:letter'); lex.use('高い', 'a4.tree:letter'); const r = lex.ledger();
  assert.deepEqual(r.map((x) => x.sign), ['山']); assert.deepEqual(r[0].usedLater, ['a4.tree:letter']); assert.deepEqual(r[0].problems, []); assert.equal(lex.lookup('高'), null);
});

test('ledger: signs that are told all at once are listed apart, those she had found out stay hers', () => {
  const { lex } = make(); lex.see('か', 'a2.ferry:sign'); lex.see('か', 'a2.ferry:lamp'); lex.confirm(['か'], 'a2.ferry:word'); lex.see('ぬ', 'a2.pools:frogs');
  lex.gift(['か', 'ぬ', 'ん'], 'a2.finale:sky'); const by = Object.fromEntries(lex.ledger().map((r) => [r.sign, r]));
  assert.equal(by['か'].made, ''); assert.equal(by['ぬ'].made, 'given'); assert.equal(by['ん'].made, 'given'); assert.ok(lex.knows('ぬ') && lex.knows('ん')); assert.ok(!by['ん'].problems.some((x) => /needs 2/.test(x)));
});

test('survives export and import', () => {
  const { store, lex } = make();
  lex.see('山', 'a1.trailhead:a'); lex.guess('山', 'hut'); lex.confirm(['川'], 'a1.trailhead:v');
  const text = store.export(), other = new Store(), lex2 = new Lexicon(other);
  assert.ok(other.import(text));
  assert.equal(lex2.lookup('山').guess, 'hut'); assert.equal(lex2.lookup('川').meaning, 'river');
  store.reset();
  assert.equal(lex.lookup('川'), null, 'a reset save is empty at once');
});

test('numbers met in any order stand side by side in the notebook, in their order, where the first of them stood', () => {
  const { lex } = make(), met = [...'山二川人木一三大']; for (const c of met) { lex.see(c, 'a1.trailhead:x'); lex.confirm([c], 'a1.trailhead:x'); }
  const shown = () => lex.book(PLACES)[0].words.map((w) => w.glyph).join('');
  assert.equal(shown(), '山一二三川人木大', 'as Tereza met them, 29 December');
  lex.see('一人', 'a1.trailhead:x'); lex.confirm(['一人'], 'a1.trailhead:x'); assert.equal(shown(), '山一二三川人木大一人', '一人 is a person, not a number');
  lex.see('四', 'a2.ferry:x'); lex.confirm(['四'], 'a2.ferry:x'); assert.equal(shown(), '山一二三川人木大一人', 'every place keeps its own'); assert.equal(lex.book(PLACES)[1].words.map((w) => w.glyph).join(''), '四');
});
