// Consistency tests for src/lang. The TypeScript is bundled in memory with esbuild, nothing is written to disk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = await build({ entryPoints: [path.join(root, 'src/lang/index.ts')], bundle: true, format: 'esm', write: false, logLevel: 'silent' });
const L = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

/** From KanjiVG (CC BY-SA 3.0): stroke counts and the elements inside each character. */
const KVG = JSON.parse(readFileSync(path.join(root, 'test/lang.kanjivg.json'), 'utf8'));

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
    assert.equal(w.romaji, heard, w.id);
    assert.ok(L.isKanaOnly(w.kana), w.id);
  }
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
    晶: '',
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
  assert.equal(is(['日', '木'], 'tb'), '杲');
  assert.equal(is(['木', '日'], 'tb'), '杳');
  assert.equal(is(['木', '日'], 'in'), '東');
  assert.equal(is(['女', '女', '女']), undefined);
  assert.equal(is(['川', '川']), undefined);
  assert.equal(L.joinKanji(['火', '山'])?.id, 'kazan');
  assert.equal(L.joinKanji(['休', '火', '山'])?.id, 'kyuukazan');
  assert.equal(L.joinKanji(['山', '火']), undefined);
});
