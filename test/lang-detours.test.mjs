// The Japanese of the long ways round: hiding places, counters, しりとり, the till. Rules and reasons: docs/REVIEW-JA-3.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { L } from './lang-load.mjs';

test('bamboo: a た is always one too many, and nothing is true by accident', () => {
  assert.equal(L.HIDEOUTS.length, 48);
  const names = new Set(L.HIDEOUTS.map((h) => h.kana));
  assert.equal(names.size, 48);
  for (const h of L.HIDEOUTS) {
    assert.equal(L.toRomaji(h.kana), h.romaji, h.kana);
    assert.doesNotMatch(h.kana, /た/, `${h.kana} has a た of its own`);
    for (const t of h.ta) {
      assert.equal([...t].filter((c) => c === 'た').length, 1, t);
      assert.equal(L.withoutTa(t), h.kana, `${t} without た`);
      assert.ok(!names.has(t) && !L.echoWord(t), `${t} is the name of another thing`);
    }
    assert.notEqual(h.ta[0], h.ta[1]);
    if (h.drops) {
      assert.notEqual(h.drops, h.kana);
      assert.equal([...h.drops].map(L.plainOf).join(''), [...h.kana].map(L.plainOf).join(''), `${h.drops} differs from ${h.kana} only in drops`);
      assert.equal([...h.drops].filter((c, i) => c !== [...h.kana][i]).length, 1, h.drops);
      assert.ok(!(h.also ?? []).includes(h.drops), h.drops);
    }
  }
  const jar = L.HIDEOUTS.find((h) => h.id === 'jar'), stone = L.HIDEOUTS.find((h) => h.id === 'stone');
  assert.equal(L.mayWear('かめ', jar), false, 'かめ is a jar, too');
  assert.equal(L.mayWear('しろ', stone), false, 'しろ is white');
  assert.equal(L.mayWear('かさ', stone), true);
  assert.equal(L.mayWear('いし', stone), false);
  const of = (id) => L.HIDEOUTS.find((h) => h.id === id);
  assert.equal(L.mayWear('うさぎ', of('moon')), false, 'a rabbit lives in the moon');
  for (const id of ['cow', 'horse', 'deer', 'bear', 'rabbit', 'chick']) assert.equal(L.mayWear('もも', of(id)), false, 'the sign at the butcher');
  assert.equal(L.mayWear('ばら', of('cow')), false);
  const all = new Set(L.HIDEOUTS.flatMap((h) => h.ta));
  for (const k of Object.keys(L.TA_JOKES)) assert.ok(all.has(k), `${k} is a disguise`);
});

test('bamboo: the notes say what they should when every た is gone', () => {
  for (const n of L.TANUKI_NOTES) {
    assert.equal(L.withoutTa(n.plates), n.keep, n.id);
    assert.equal(L.toRomaji(n.keep.replace(' ', '')), n.romaji.replace(/ /g, ''), n.id);
  }
  assert.equal(L.withoutTa('たぬき'), 'ぬき');
  for (const k of L.KATA_HIDEOUTS) { assert.doesNotMatch(k.kata, /タ/); assert.equal(L.withoutTa(k.ta), k.kata); }
  assert.equal(L.COUNT_TO_TEN.at(-1), 'とお');
});

test('counting: sound changes, and every lost thing can be counted', () => {
  const says = Object.fromEntries(L.COUNTERS.map((c) => [c.sign, c.says.slice(0, 3).join(' ')]));
  assert.deepEqual(says, {
    枚: 'いちまい にまい さんまい', 本: 'いっぽん にほん さんぼん', 羽: 'いちわ にわ さんわ', 杯: 'いっぱい にはい さんばい', 匹: 'いっぴき にひき さんびき',
    人: 'ひとり ふたり さんにん', 台: 'いちだい にだい さんだい', 冊: 'いっさつ にさつ さんさつ', 足: 'いっそく にそく さんぞく', 頭: 'いっとう にとう さんとう',
  });
  assert.deepEqual(L.counted('本'), { kata: 'イッポン', romaji: 'ippon' });
  assert.equal(L.counted('本', 4), undefined);
  for (const c of L.COUNTERS) assert.ok(L.kanji(c.sign), c.sign);
  assert.equal(L.LOST_THINGS.length, 40);
  const signs = new Set(L.COUNTERS.map((c) => c.sign));
  for (const t of L.LOST_THINGS) {
    assert.equal(L.toRomaji(t.kata), t.romaji, t.kata);
    assert.ok(t.right.length > 0 && t.right.every((s) => signs.has(s)), t.id);
    assert.ok(!t.right.includes('人'), t.id);
  }
  for (const s of signs) if (s !== '人') assert.ok(L.LOST_THINGS.filter((t) => t.right.includes(s)).length >= 2, `${s} has work to do`);
  // what Beru calls in lines.ts is what the table says
  const lines = L.LINES.filter((l) => l.scene === 'a3.office').map((l) => l.text.replace(/[。！…]/g, ''));
  for (const c of L.COUNTERS) assert.ok(lines.includes(L.counted(c.sign).kata), c.sign);
});

test('しりとり: only words nobody can argue about, and a hand always has exactly one card that fits', () => {
  assert.ok(L.CHAIN.length > 80, `${L.CHAIN.length} words`);
  for (const w of L.CHAIN) assert.match(w.kata, /[^ァィゥェォッャュョヮー・]$/, w.kata);
  assert.ok(L.near('ト', 'ド') && L.near('ハ', 'パ') && L.near('ジ', 'ヂ') && !L.near('ト', 'タ'));
  for (const w of ['ポスト', 'ヴェネツィア', 'モーツァルト', 'ヤク']) assert.ok(!L.CHAIN.some((x) => x.kata === w), w);
  assert.ok(L.OPENERS.length >= 10);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let longest = 0;
  for (let game = 0; game < 300; game++) {
    let word = L.OPENERS[game % L.OPENERS.length].kata; const said = [word];
    for (;;) {
      const hand = L.dealCards(word, said, rnd);
      if (!hand) break;
      assert.equal(L.headOf(hand.fits.kata), L.tailOf(word));
      assert.equal(new Set([hand.fits, ...hand.others]).size, 3);
      for (const o of hand.others) assert.ok(!L.near(L.headOf(o.kata), L.tailOf(word)), `${word} → ${o.kata}`);
      assert.ok(!said.includes(hand.fits.kata));
      word = hand.fits.kata; said.push(word);
      if (L.loses(word)) break;
      assert.ok(said.length < 200);
    }
    longest = Math.max(longest, said.length);
  }
  assert.ok(longest >= 6, `the longest game had ${longest} words`);
});

test('till: every flag that can come up is a sentence', () => {
  assert.equal(L.flag('nomi', 'ましょう').text, 'のみましょう');
  assert.deepEqual(L.flag('utai', 'ます', 'frog'), { text: 'かえるが うたいます。', kana: 'かえるが うたいます。', romaji: 'kaeru ga utaimasu.', english: 'The frog sings.' });
  assert.equal(L.flag('utai', 'ましょう', 'frog').text, 'かえると うたいましょう。');
  assert.deepEqual(L.flag('ii', 'ません', 'chika'), { text: 'チカは 言いません。', kana: 'チカは いいません。', romaji: 'chika wa iimasen.', english: 'Chika does not say it.' });
  assert.equal(L.flag('nomi', 'ましょう', 'all').text, 'みんなで のみましょう。');
  assert.equal(L.flag('nomi', 'ましょう', 'you').text, 'いっしょに のみましょう。');
  assert.equal(L.flag('yasumi', 'ません', 'all').text, 'みんな 休みません。');
  assert.equal(L.flag('ki', 'ました').kana, 'きました');
  assert.equal(L.flag('ake', 'ました').kana, 'あけました');
  assert.throws(() => L.flag('nope', 'ます'));
  assert.equal(L.flag('otoshi', 'ません', 'frog').english, 'The frog does not drop anything.');
  assert.equal(L.flag('otoshi', 'ません', 'all').english, 'Nobody drops anything.');
  assert.equal(L.flag('otoshi', 'ます', 'frog').english, 'The frog drops something.');
  const seen = new Set();
  for (const st of L.STEMS) for (const t of L.TILL_TAILS) {
    const f = L.flag(st.id, t); assert.ok(f.romaji.length > 5 && f.english, f.text);
    if (st.use === 'puzzle') continue;
    for (const g of L.GUESTS) {
      const x = L.flag(st.id, t, g.id);
      assert.doesNotMatch(x.text, /が .*ましょう/, x.text);
      assert.match(x.english, /^[A-Z].*\.$/, x.english); assert.doesNotMatch(x.english, /\b(I|me|my)\b/);
      seen.add(x.text);
      for (const c of x.text) if (L.isKanji(c)) assert.ok(L.kanji(c), c);
    }
  }
  assert.equal(seen.size, L.STEMS.filter((x) => x.use !== 'puzzle').length * 4 * L.GUESTS.length);
  assert.equal(L.STEMS.filter((x) => x.use !== 'puzzle').length, 12);
});
