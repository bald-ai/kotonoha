// Consistency tests for the tables in src/lang: kana, romaji, kanji, words, echo pool, loanwords, names.
import test from 'node:test';
import assert from 'node:assert/strict';
import { L, KVG } from './lang-load.mjs';

test('kana: 46 plain signs per script, twins point at each other, strokes match KanjiVG', () => {
  assert.equal(L.HIRAGANA.filter((k) => k.mark === 'plain').length, 46);
  assert.equal(L.KATAKANA.filter((k) => k.mark === 'plain' && k.char !== 'ー').length, 46);
  assert.equal(new Set(L.KANA.map((k) => k.char)).size, L.KANA.length, 'no duplicates');
  for (const k of L.KANA) {
    assert.equal(KVG[k.char]?.[0], k.strokes, `strokes of ${k.char}`);
    if (k.char === 'ー' || k.char === 'ヴ') continue;
    const t = L.kana(k.twin);
    assert.ok(t, `twin of ${k.char}`);
    assert.equal(t.twin, k.char);
    assert.equal(t.romaji, k.romaji);
    assert.notEqual(t.script, k.script);
  }
});

test('kana: raindrops and bubbles go on and come off', () => {
  assert.equal(L.withRaindrops('か'), 'が');
  assert.equal(L.withRaindrops('は'), 'ば');
  assert.equal(L.withBubble('は'), 'ぱ');
  assert.equal(L.withBubble('ば'), 'ぱ');
  assert.equal(L.withRaindrops('な'), 'な');
  assert.equal(L.plainOf('が'), 'か');
  assert.equal(L.plainOf('っ'), 'っ');
  assert.equal(L.withRaindrops('ウ'), 'ヴ');
});

test('kana: charts, look-alikes and twin lists only use real signs', () => {
  for (const r of L.CHART_ROWS) for (const c of [...r.hira, ...r.kata]) if (c) assert.ok(L.kana(c), c);
  for (const g of L.LOOK_ALIKES) for (const c of g.group) assert.equal(L.kana(c)?.script, g.script, c);
  for (const t of L.TWIN_SHAPES) assert.equal(L.kana(t.hira)?.twin, t.kata);
  for (const o of L.ONE_STONE) {
    assert.equal(L.kana(o.hira)?.from, o.kanji);
    assert.equal(L.kana(o.kata)?.from, o.kanji);
    assert.equal(L.kana(o.hira)?.twin, o.kata);
  }
});

test('romaji: Hepburn with every kana recoverable', () => {
  const cases = {
    かわ: 'kawa', コーヒー: 'koohii', おおきい: 'ookii', きって: 'kitte', マッチ: 'matchi', こんや: "kon'ya", ゆうき: 'yuuki',
    きんぎょ: 'kingyo', おちゃ: 'ocha', クリスマス: 'kurisumasu', パーティー: 'paatii', ヴァイオリン: 'vaiorin', ソファ: 'sofa',
    ジュース: 'juusu', ルツィエ: 'rutsie', カフェ: 'kafe', ロボット: 'robotto', しんぶん: 'shinbun', はっぱ: 'happa', チェス: 'chesu',
  };
  for (const [k, r] of Object.entries(cases)) assert.equal(L.toRomaji(k), r, k);
  assert.equal(L.toBeatRomaji('かわ'), 'ka-wa');
  assert.equal(L.toBeatRomaji('きって'), 'ki-t-te');
  assert.equal(L.toBeatRomaji('コーヒー'), 'ko-o-hi-i');
  assert.equal(L.toBeatRomaji('おりがみ'), 'o-ri-ga-mi');
  assert.equal(L.toBeatRomaji('きんぎょ'), 'ki-n-gyo');
});

test('words: ids are unique, romaji agrees with the kana', () => {
  assert.equal(new Set(L.WORDS.map((w) => w.id)).size, L.WORDS.length);
  for (const w of L.WORDS) {
    const heard = w.pos === 'particle' ? L.particleRomaji(w.kana) : L.toRomaji(w.kana);
    assert.equal(w.romaji.replace(/ /g, ''), heard, w.id);
    assert.ok(L.isKanaOnly(w.kana), w.id);
  }
});

test('the week: seven days, in order, readings agree', () => {
  assert.deepEqual(L.WEEK.map((d) => d.day), [0, 1, 2, 3, 4, 5, 6]);
  for (const d of L.WEEK) {
    assert.equal(L.toRomaji(d.kana), d.romaji);
    assert.equal(d.word, `${d.kanji}曜日`);
    assert.ok(L.kanji(d.kanji), d.kanji);
  }
  assert.equal(L.WEEK[new Date(2026, 11, 24).getDay()].is, 'tree day', 'Christmas Eve 2026 is a Thursday');
});

test('words: every kanji they use has an entry', () => {
  for (const w of L.WORDS) for (const c of w.kanji ?? '') if (L.isKanji(c)) assert.ok(L.kanji(c), `${w.id}: ${c}`);
});

test('kanji: strokes match KanjiVG, and the parts add up to the whole', () => {
  const comp = new Map(L.COMPONENTS.map((c) => [c.char, c]));
  assert.equal(new Set(L.KANJI.map((k) => k.char)).size, L.KANJI.length, 'no duplicates');
  for (const k of L.KANJI) {
    assert.equal(KVG[k.char]?.[0], k.strokes, `strokes of ${k.char}`);
    if (k.parts.length === 0) {
      assert.equal(k.layout, 'single', k.char);
      continue;
    }
    assert.notEqual(k.layout, 'single', k.char);
    let sum = 0;
    for (const q of k.parts) {
      const shape = q.as ?? q.part;
      const n = comp.get(shape)?.strokes ?? L.kanji(shape)?.strokes;
      assert.ok(n, `${k.char}: unknown part ${shape}`);
      sum += n;
      if (q.as) assert.equal(comp.get(q.as)?.is, q.part, `${q.as} is a form of ${q.part}`);
    }
    assert.equal(sum, k.strokes, `parts of ${k.char} add up`);
  }
});

test('kanji: KanjiVG finds the same parts inside', () => {
  // Where KanjiVG draws the line differently. Each one checked by eye against the strokes.
  const known = {
    開: '一廾', // KanjiVG treats 开 as one piece; it is the bar 一 over two hands 廾
    雪: 'ヨ', // KanjiVG calls it ⺕, a hand
    本: '一', // KanjiVG has the mark as a loose stroke
    東: '日',
    言: '亖', // our name for the four strokes above the mouth
    低: '氐', // KanjiVG: 氏 and a line
    書: '曰', // same shape as 日
    島: 'bird-top', // KanjiVG: 鳥, partial
    箸: '⺮', // KanjiVG: 竹, as a variant
    光: 'fire-top', // KanjiVG splits the crossbar off
    電: 'bolt', // KanjiVG: 日 and a loose hook. It is the old lightning, 申, squeezed under the rain
  };
  for (const k of L.KANJI) {
    const inside = KVG[k.char][1];
    for (const q of k.parts) {
      const shape = q.as ?? q.part;
      if ((known[k.char] ?? '').includes(shape)) continue;
      assert.ok(inside.includes(shape) || inside.includes(q.part), `${k.char} contains ${shape} (KanjiVG: ${inside})`);
    }
  }
});

test('kanji: partStrokes covers every stroke once, in order', () => {
  for (const k of L.KANJI) {
    const ps = L.partStrokes(k.char);
    if (!ps) continue;
    assert.equal(ps[0].from, 0);
    assert.equal(ps.at(-1).to, k.strokes, k.char);
    for (let i = 1; i < ps.length; i++) assert.equal(ps[i].from, ps[i - 1].to);
  }
});

test('kanji: stories are labelled honestly', () => {
  for (const k of L.KANJI) {
    assert.ok(k.story.text.length > 0 && k.story.text.length <= 110, `${k.char}: story length ${k.story.text.length}`);
    if (k.story.truth === 'playful') assert.match(k.story.text, /^(Think of|Looks like)/, `${k.char} must sound playful`);
    else assert.doesNotMatch(k.story.text, /^(Think of|Looks like)/, k.char);
  }
});

test('fusions: every result exists, sun and tree depend on the arrangement, ugly ones are refused', () => {
  for (const f of L.FUSIONS) assert.ok(L.kanji(f.result), f.result);
  const is = (parts, layout) => L.fuse(parts, layout)?.result;
  assert.equal(is(['木', '木']), '林');
  assert.equal(is(['木', '木', '木']), '森');
  assert.equal(is(['木', '林']), '森');
  assert.equal(is(['月', '日']), '明');
  assert.equal(is(['木', '人']), '休');
  assert.equal(is(['門', '月']), '間');
  assert.equal(is(['口', '門']), '問');
  assert.equal(is(['山', '下', '上']), '峠');
  assert.equal(is(['人', '火']), '光');
  assert.equal(is(['人', '目']), '見');
  assert.equal(is(['言', '売']), '読');
  assert.equal(is(['夕', '口']), '名');
  assert.equal(is(['日', '木'], 'tb'), '杲');
  assert.equal(is(['木', '日'], 'tb'), '杳');
  assert.equal(is(['木', '日'], 'in'), '東');
  assert.equal(is(['女', '女', '女']), undefined);
  assert.equal(is(['川', '川']), undefined);
  assert.equal(L.joinKanji(['火', '山'])?.id, 'kazan');
  assert.equal(L.joinKanji(['休', '火', '山'])?.id, 'kyuukazan');
  assert.equal(L.joinKanji(['山', '火'])?.id, 'sanka', 'the last sign says what it is');
  assert.equal(L.joinKanji(['川', '火']), undefined);
});

test('echo pool: 80+ words, spellings and romaji agree, homophones are real groups', () => {
  assert.ok(L.ECHO.length >= 80);
  assert.equal(new Set(L.ECHO.map((e) => e.kana)).size, L.ECHO.length, 'one entry per spelling');
  const ids = L.ECHO.flatMap((e) => e.results.map((r) => r.id));
  assert.equal(new Set(ids).size, ids.length, 'result ids are unique');
  for (const e of L.ECHO) {
    assert.equal(L.toRomaji(e.kana), e.romaji, e.kana);
    for (const c of e.kana) assert.equal(L.kana(c)?.script, 'hira', `${e.kana} is hiragana only`);
    assert.ok(e.results.some((r) => !r.needsKanji), `${e.kana} gives something without a kanji`);
    for (const r of e.results) assert.ok(r.appears.length <= 95, `${r.id}: ${r.appears.length} characters is too long`);
  }
  for (const k of ['あめ', 'はし', 'くも', 'はな', 'かみ', 'かき', 'かえる', 'こい', 'たび', 'なし']) assert.ok(L.echoWord(k).results.length >= 2, k);
});

test('echo pool: a kanji settles what the kana cannot', () => {
  assert.equal(L.echo('はし').result.id, 'chopsticks');
  assert.equal(L.echo('はし', undefined, 1).result.id, 'edge');
  assert.equal(L.echo('はし', undefined, 2).result.id, 'chopsticks', 'never the bridge without its kanji');
  assert.equal(L.echo('はし', '橋').result.id, 'bridge');
  assert.equal(L.echo('かみ', '紙').result.id, 'paper');
  assert.deepEqual(L.echo('かみ', '橋'), { result: L.echo('かみ').result, stoneIgnored: true });
  assert.equal(L.echo('ぬぬぬ'), undefined);
  for (const id of ['橋', '紙', '花', '雨']) assert.ok(L.kanji(id)?.scene === 'a2.pools', id);
});

test('echo pool: near misses and tile sets', () => {
  assert.ok(L.echoAlmost('かぬ').some((e) => e.kana === 'かめ'));
  assert.ok(L.echoAlmost('ねっこ').some((e) => e.kana === 'ねこ'));
  const fish = L.echoSpellable([...'たこいか'], true).map((e) => e.kana);
  for (const k of ['たこ', 'いか', 'たい', 'かい', 'こい']) assert.ok(fish.includes(k), k);
  const tri = L.echoSpellable([...'かわに'], true).map((e) => e.kana).sort();
  assert.deepEqual(tri, ['かに', 'かわ', 'にわ', 'わに'].sort());
});

test('loanwords: 60+, romaji agrees, every common katakana occurs in at least two', () => {
  assert.ok(L.LOANWORDS.length >= 60);
  assert.equal(new Set(L.LOANWORDS.map((w) => w.id)).size, L.LOANWORDS.length);
  assert.equal(new Set(L.LOANWORDS.map((w) => w.kata)).size, L.LOANWORDS.length);
  const count = new Map();
  for (const w of L.LOANWORDS) {
    assert.equal(L.toRomaji(w.kata), w.romaji, w.kata);
    for (const c of new Set(w.kata)) {
      assert.equal(L.kana(c)?.script, 'kata', `${w.kata}: ${c}`);
      count.set(c, (count.get(c) ?? 0) + 1);
    }
  }
  const rare = 'ヲヂヅゥ';
  for (const k of L.KATAKANA) if (!rare.includes(k.char)) assert.ok((count.get(k.char) ?? 0) >= 2, `${k.char} occurs ${count.get(k.char) ?? 0} times`);
  assert.ok(count.get('ゥ') >= 1);
});

test('names: customary spellings', () => {
  const want = {
    Tereza: 'テレザ', Klára: 'クラーラ', Eliška: 'エリシュカ', Kateřina: 'カテジナ', Lucie: 'ルツィエ', Barbora: 'バルボラ', Adéla: 'アデーラ',
    Natálie: 'ナターリエ', Zuzana: 'ズザナ', Anna: 'アンナ', Emma: 'エマ', Sophie: 'ソフィー', Chloe: 'クロエ', Chloé: 'クロエ', Karolína: 'カロリーナ',
    Kristýna: 'クリスティーナ', Markéta: 'マルケータ', Věra: 'ヴィエラ', Šárka: 'シャールカ', Małgorzata: 'マウゴジャタ', Katarzyna: 'カタジナ', Giulia: 'ジュリア',
    Chiara: 'キアラ', Carmen: 'カルメン', Élodie: 'エロディー', Jiří: 'イジー', Ondřej: 'オンドジェイ', Matthias: 'マティアス', Hannah: 'ハンナ',
  };
  for (const [n, k] of Object.entries(want)) assert.equal(L.toKatakana(n), k, n);
  assert.equal(L.toKatakana('tereza'), 'テレザ');
  assert.equal(L.toKatakana('ELIŠKA'), 'エリシュカ');
  assert.equal(L.toKatakana('Eliska'), 'エリシュカ', 'typed without accents');
  assert.equal(L.toKatakana('Lucie', { lang: 'fr' }), 'リュシー');
  assert.equal(L.toKatakana('Anna Marie'), 'アンナ・マリエ');
  assert.equal(L.toKatakana('Tereza', { override: 'てれーざ' }), 'テレーザ');
  assert.equal(L.toKatakana('さくら'), 'サクラ', 'a name typed in kana is kept');
  assert.equal(L.toKatakana('Tereza', { override: 'xyz' }), 'テレザ', 'an override that is not kana is ignored');
  assert.equal(L.toKatakana('  '), '');
});

test('names: 250+ curated, all katakana, all readable with the loanword pool', () => {
  const all = L.knownNames();
  assert.ok(new Set(all.map((e) => e.name)).size >= 250);
  const pool = new Set(L.LOANWORDS.flatMap((w) => [...w.kata]));
  for (const e of all) for (const c of e.kana) {
    assert.equal(L.kana(c)?.script, 'kata', `${e.name} ${e.kana}`);
    assert.ok(pool.has(c), `${e.name}: no loanword teaches ${c}`);
  }
});

test('names: the rules alone come close, and never crash', () => {
  const ok = {};
  for (const e of L.knownNames()) {
    const r = L.nameByRules(e.name, e.lang);
    for (const c of r) assert.equal(L.kana(c)?.script, 'kata', `${e.name} → ${r}`);
    (ok[e.lang] ??= []).push(r === e.kana);
  }
  const rate = (l) => ok[l].filter(Boolean).length / ok[l].length;
  assert.ok(rate('cs') > 0.95 && rate('sk') > 0.95 && rate('pl') > 0.9 && rate('es') > 0.9);
  for (const n of ['Přemysla', 'Yến', 'Żółć', 'O’Neill', 'Björk', 'Zoë', 'Ngọc Anh', 'Xx']) assert.match(L.toKatakana(n), /^[ァ-ヴー・]+$/, n);
});

test('coverWords: every sign of the name is taught, nothing superfluous', () => {
  for (const n of ['アナタ', 'テレザ', 'クラーラ', 'エリシュカ', 'カテジナ', 'ルツィエ', 'バルボラ', 'アデーラ', 'ナターリエ', 'ズザナ', 'クリスティーナ', 'アレクサンドラ', 'シュチェパーンカ', 'エマ']) {
    for (const times of [1, 2]) {
      const c = L.coverWords(n, times);
      const signs = L.katakanaIn(n);
      for (const s of signs) assert.ok(c.filter((x) => x.word.kata.includes(s)).length >= times, `${n} ×${times}: ${s}`);
      for (const x of c) {
        const rest = c.filter((y) => y !== x);
        assert.ok(signs.some((s) => rest.filter((y) => y.word.kata.includes(s)).length < times), `${n}: ${x.word.kata} is superfluous`);
      }
    }
    assert.ok(L.coverWords(n).length <= 6, n);
  }
});
