// Tests for everything that forms sentences: the Letter, the envelope, the Paper Theatre, the Steles, phrases, blindfold mode.
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { L, SOURCES } from './lang-load.mjs';

// ───────────────────────── The Letter

test('letter: she has met every word, picture and sound before she reads it, in the full game and on the spine', () => {
  for (const [name, places] of [['full game', L.ALL_PLACES], ['spine', L.SPINE]]) {
    for (const p of L.letterProof(places)) {
      if (p.word === 'daisuki') continue; // the one word nobody teaches: checked below
      assert.ok(p.ok, `${name}: ${p.line} ${p.text} (${p.word}) is not taught`);
    }
  }
  // 大好き: she has met both halves, and no table ever lists the whole
  assert.deepEqual(L.BIG_LIKE.parts.join(''), L.word('daisuki').kanji);
  for (const id of L.BIG_LIKE.from) assert.ok(L.kanaHome(L.word(id), L.SPINE) && L.kanjiHome(L.word(id), L.SPINE), id);
  for (const w of L.newIn('a4.tree').words) if (w.id === 'daisuki') assert.match(w.note, /SPOILER/);
});

test('letter: tokens are spelled like their words, furigana covers every kanji and only kanji', () => {
  for (const l of L.LETTER) for (const t of l.tokens) {
    if (t.word === undefined) {
      assert.match(t.text, /^[、。]$/);
      continue;
    }
    const w = L.word(t.word);
    assert.ok([w.kanji, w.kana].includes(t.text), `${t.text} is how ${w.id} is written`);
    assert.equal(t.kana, w.kana, t.text);
    assert.equal(t.romaji, w.romaji.replace(/ /g, ''), t.text);
    const kanji = [...t.text].filter(L.isKanji).join('');
    assert.equal((t.ruby ?? []).map(([b]) => b).join(''), kanji, `${t.text}: furigana bases`);
    // put the furigana in place of the kanji: that must give the reading
    let read = t.text;
    for (const [b, small] of t.ruby ?? []) read = read.replace(b, small);
    assert.equal(read, t.kana, `${t.text}: furigana reads ${read}`);
  }
});

test('letter: the page, word for word', () => {
  assert.deepEqual(L.LETTER.map((l) => L.lineText(l)), [
    '冬の夜に、この手紙を書く。',
    '山は高い。川は大きい。',
    'でも、あなたは来ました。',
    '言葉は小さい葉。一つ、また一つ。',
    '木が林に、林が森になる。',
    '今、あなたの中に森がある。',
    '月がきれいですね。',
    'この手紙を読む人は、あなたです。',
    'だから、言います。',
    'あなたが大好きです。',
    'さむいですね。コーヒーをのみましょう。',
    'メリークリスマス。',
  ]);
  assert.deepEqual(L.LETTER.filter((l) => l.fold).map((l) => l.id), ['l8', 'l9', 'l10'], 'the fold hides the confession');
  assert.equal(L.lineText(L.LETTER[4], true), '木が 林に、林が 森に なる。');
});

test('letter: one echo in every act, and none of them gives anything away', () => {
  const echoes = L.LETTER.filter((l) => l.echo);
  assert.deepEqual(echoes.map((l) => l.echo.act).sort(), [1, 2, 3, 4]);
  for (const l of echoes) {
    assert.ok(L.SPINE.includes(l.echo.scene), `${l.id} stands on the spine`);
    assert.ok(!l.fold, l.id);
    assert.doesNotMatch(L.lineText(l), /手|紙|てがみ|好|あなた|読|書/, 'an echo is innocent');
  }
});

test('the answer to her letter is known to the last window and to nobody else', () => {
  const root = new URL('../src/', import.meta.url), all = fs.readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('.ts') && /lang\/replies'|\.\/replies'/.test(fs.readFileSync(new URL(f, root), 'utf8')));
  assert.deepEqual(all.sort(), ['game/post.ts', 'scenes/a4s4-home.ts', 'scenes/a4s4.gift.ts', 'scenes/a4s4.reply.ts']);
});
test('the secret: only spoiler-marked data puts 手 next to 紙 or 大 next to 好き', () => {
  for (const [file, text] of Object.entries(SOURCES)) {
    if (file === 'letter.ts' || file === 'replies.ts') continue; // the letter, and the answer to hers: nobody sees them before the end (next test)
    text.split('\n').forEach((lineOfCode, i) => {
      const code = lineOfCode.replace(/^\s*(\/\/|\*|\/\*).*$/, '').replace(/\/\/ .*$/, '');
      if (/手紙|手 紙|大好き/.test(code)) assert.match(code, /spoiler|SPOILER|'tegami'/, `${file}:${i + 1}`);
    });
  }
  assert.equal(L.word('tegami').kanjiAt, 'a4.elders');
  assert.equal(L.word('tegami').kanaAt, 'a4.elders');
  assert.equal(L.echoWord('てがみ'), undefined, 'the pool does not know this word');
  for (const p of L.STELE_PAIRS) if ([...p.from, ...p.to].includes('tegami')) assert.equal(p.spoiler, true);
  // before the Elders every line that contains the word glosses it as a name; the other reading is kept apart
  for (const l of L.LINES) if (/てがみ|テガミ/.test(l.text)) {
    assert.match(l.meaning, /Tegami/, l.id);
    assert.doesNotMatch(l.meaning, /letter/i, l.id);
    assert.match(l.double, /letter/i, l.id);
  }
});

// ───────────────────────── The envelope

test('envelope: name + へ, for no name, for short names and for eight kana', () => {
  assert.equal(L.envelope().text, 'アナタへ');
  assert.equal(L.envelope('  ').text, 'アナタへ');
  assert.equal(L.envelope('Tereza').text, 'テレザへ');
  assert.equal(L.envelope('Tereza').romaji, 'tereza e');
  assert.equal(L.envelope('Tereza').english, 'To Tereza');
  assert.equal(L.envelope('Kristýna').text, 'クリスティーナへ');
  assert.equal(L.envelope('Tereza', { override: 'テレーザ' }).text, 'テレーザへ');
  assert.equal(L.envelope(undefined, { override: 'ミーシャ' }).text, 'ミーシャへ');
  for (const n of ['Eva', 'Anna Marie', 'Alexandra', 'Magdaléna', 'Štěpánka', 'Małgorzata', 'Clémentine']) {
    const e = L.envelope(n);
    assert.equal(e.glyphs.map((g) => g.char).join(''), e.text);
    assert.ok(e.glyphs.at(-1).to && e.glyphs.at(-1).char === 'へ');
    assert.ok(e.glyphs.every((g, i, a) => i === 0 || g.beat >= a[i - 1].beat));
  }
  const k = L.envelope('Kristýna').glyphs;
  assert.equal(k.find((g) => g.char === 'ィ').beat, k.find((g) => g.char === 'テ').beat, 'ティ is one beat');
  assert.equal(k.find((g) => g.char === 'ー').vertical, 'bar');
  assert.equal(k.find((g) => g.char === 'ィ').vertical, 'small');
});

test('signature: name + より, or the sentence with two readings', () => {
  assert.equal(L.signature().text, 'あなたが好きな人より');
  assert.deepEqual(L.signature().english, ['From someone who loves you', 'From someone you love']);
  assert.equal(L.signature('Jiří').text, 'イジーより');
  assert.deepEqual(L.signature('Tom').english, ['From Tom']);
});

// ───────────────────────── The Paper Theatre and the Steles

const english = (play, ids) => {
  const r = play(ids.split(' '));
  return r.ok ? r.english : `✗ ${r.problem}`;
};

test('theatre: particles give the jobs, order does not matter', () => {
  const p = (ids) => english(L.play, ids);
  assert.equal(p('neko ga sakana o taberu'), 'The cat eats the fish.');
  assert.equal(p('sakana o neko ga taberu'), 'The cat eats the fish.');
  assert.equal(p('neko o sakana ga taberu'), 'The fish eats the cat.');
  assert.equal(p('sakana wa neko ga taberu'), 'The fish? The cat eats it.');
  assert.equal(p('ringo ga neko o taberu'), 'The apple eats the cat.');
  assert.equal(p('ringo wa taberu'), 'Somebody eats the apple.');
  assert.equal(p('taberu'), 'Somebody eats.');
  assert.equal(p('neko ga inu ni sakana o ageru'), 'The cat gives the fish to the dog.');
  assert.equal(p('chiisai neko ga ookii sakana o taberu'), 'The small cat eats the big fish.');
  assert.equal(p('neko to inu ga odoru'), 'The cat and the dog dance.');
  assert.equal(p('neko ga inu to odoru'), 'The cat dances with the dog.');
  assert.equal(p('neko no kasa o miru'), "Somebody looks at the cat's umbrella.");
  assert.equal(p('anata ga kitsune o miru'), 'You look at the fox.');
  assert.equal(p('neko mo sakana o taberu'), 'The cat eats the fish, too.');
  assert.equal(p('neko mo inu mo odoru'), 'Both the cat and the dog dance.');
  assert.equal(p('kitsune wa anata ga suki'), 'The fox likes you.');
  assert.equal(p('neko wa chiisai'), 'The cat is small.');
});

test('theatre: things ある, living beings いる, and what happens when you mix them up', () => {
  const r = (ids) => L.play(ids.split(' '));
  assert.equal(r('hako no naka ni neko ga iru').english, 'There is a cat in the box.');
  assert.equal(r('neko wa hako no naka ni iru').english, 'The cat is in the box.');
  assert.equal(r('hako no naka ni ringo ga aru').twist, undefined);
  assert.equal(r('ringo ga iru').twist, 'comes-alive');
  assert.equal(r('neko ga aru').twist, 'goes-stiff');
});

test('theatre: what is not Japanese gets one kind hint', () => {
  const p = (ids) => english(L.play, ids);
  assert.equal(p('neko sakana o taberu'), '✗ jobless');
  assert.equal(p('neko ga taberu sakana o'), '✗ action-last');
  assert.equal(p('ga neko taberu'), '✗ loose-particle');
  assert.equal(p('neko ga inu ga taberu'), '✗ twice');
  assert.equal(p('neko ga sakana o odoru'), '✗ no-room');
  assert.equal(p('neko o suki'), '✗ no-room');
  assert.equal(p('naka ga neko o taberu'), '✗ needs-place');
  assert.equal(p('naka ni neko ga iru'), 'There is a cat inside.');
  assert.equal(p('neko no kasa'), '✗ no-action');
  assert.equal(p('neko ga taberu inu ga miru'), '✗ two-actions');
});

test('theatre: the two tender sentences', () => {
  for (const t of L.TENDER) {
    const r = L.play(t.tiles);
    assert.ok(r.ok);
    assert.equal(r.text, t.japanese);
    assert.equal(r.english, t.english);
  }
});

/** Every row of tiles up to a length, from a small hand of tiles. */
function* rows(hand, max, row = []) {
  if (row.length > 0) yield row;
  if (row.length === max) return;
  for (const t of hand) yield* rows(hand, max, [...row, t]);
}

test('theatre: whatever she lays down, the answer is a clean English sentence or a hint', () => {
  let ok = 0, no = 0;
  const check = (play, ids) => {
    const r = play(ids);
    if (r.ok) {
      ok++;
      assert.match(r.english, /^[A-Z][^<>{}[\]]*[.?…]$/, `${ids}: ${r.english}`);
      assert.doesNotMatch(r.english, /undefined|null|  | ,|\.\.|the the|a a |\bis are\b/, `${ids}: ${r.english}`);
      assert.equal(r.romaji.split(' ').length, ids.length);
    } else {
      no++;
      assert.ok(r.hint.length > 10 && r.hint.length < 130, `${ids}: ${r.hint}`);
      assert.ok(r.at === undefined || (r.at >= 0 && r.at < ids.length), `${ids}: at ${r.at}`);
    }
  };
  for (const ids of rows(['neko', 'anata', 'ringo', 'ga', 'o', 'wa', 'chiisai', 'taberu', 'suki'], 5)) check(L.play, ids);
  for (const ids of rows(['hako', 'naka', 'neko', 'no', 'ni', 'ga', 'to', 'mo', 'iru', 'aru', 'noru'], 4)) check(L.play, ids);
  for (const ids of rows(['ishi', 'fuyu', 'ima', 'mizu', 'wa', 'ga', 'ni', 'takai', 'naru', 'desu', 'aru'], 4)) check(L.carve, ids);
  // full sentences with every puppet and prop
  const nouns = [...L.PUPPETS, ...L.PROPS].map((n) => n.id);
  for (const v of L.ACTIONS) for (const a of nouns) for (const b of nouns) for (const [x, y] of [['ga', 'o'], ['wa', 'o'], ['o', 'ga'], ['ga', 'ni'], ['ni', 'ga'], ['wa', 'mo'], ['ga', 'to']]) check(L.play, [a, x, b, y, v.id]);
  assert.ok(ok > 1000 && no > 1000, `${ok} sentences, ${no} hints`);
});

test('steles: every ready-made pair changes one word and stays natural', () => {
  for (const p of L.STELE_PAIRS) {
    const [a, b] = [L.carve(p.from), L.carve(p.to)];
    assert.ok(a.ok && b.ok, p.id);
    assert.ok(![a.twist, b.twist].includes('odd') && ![a.twist, b.twist].includes('price-tag'), p.id);
    if (p.id !== 'where' && p.id !== 'winterspring') assert.equal(p.from.filter((t, i) => t !== p.to[i]).length, 1, p.id);
  }
  assert.equal(L.carve(['mizu', 'wa', 'takai']).twist, 'price-tag');
  assert.equal(L.carve(['mizu', 'wa', 'takai']).english, 'The water is expensive.');
  assert.equal(L.carve(['kitsune', 'wa', 'tegami', 'desu']).english, 'The fox is a letter.');
  assert.equal(L.steleText(['kawa', 'wa', 'ookii']), '川は 大きい');
  assert.equal(L.carve(['tsuki', 'wa', 'yama', 'no', 'ue', 'ni', 'aru']).english, 'The moon is above the mountain.');
  assert.deepEqual(L.GARDEN_SENTENCES.map((g) => [L.steleText(g), L.carve(g).english]), [
    ['春も 冬も ある', 'There is spring, and winter too.'], ['春も 夏も 秋も 冬も ある', 'There is spring, and summer, and autumn, and winter.'],
    ['中に たねが ある', 'There is a seed inside.'], ['水が 氷に なる', 'The water becomes ice.'], ['氷が 水に なる', 'The ice becomes water.'], ['たねが 木に なる', 'The seed becomes a tree.'], ['木は 高い', 'The tree is tall.'],
  ]);
  // the last stele of the game
  assert.equal(L.carve(L.LAST_STELE.before).english, 'There is a letter.');
  assert.equal(L.carve(L.LAST_STELE.after).twist, 'comes-alive');
});

// ───────────────────────── Phrases, lines and sound words

const strip = (s) => s.replace(/[！。？…、\s!.?,]/g, '');
/** は and へ as particles, and the greetings that end in one, are heard differently */
const heard = (kana) => L.toRomaji(strip(kana.replace(/こんばんは/g, 'こんばんわ').replace(/これは /g, 'これわ ').replace(/ねこは /g, 'ねこわ ').replace(/てがみは /g, 'てがみわ ').replace(/ことばは /g, 'ことばわ ').replace(/にわには/g, 'にわにわ').replace(/やまへ /g, 'やまえ ').replace(/ワタシハ /g, 'ワタシワ ').replace(/アナタハ/g, 'アナタワ').replace(/ここでは /g, 'ここでわ ')));

test('phrases and lines: romaji agrees with the kana, each people keeps to its script', () => {
  assert.equal(new Set(L.PHRASES.map((p) => p.id)).size, L.PHRASES.length);
  assert.equal(new Set(L.LINES.map((p) => p.id)).size, L.LINES.length);
  for (const p of L.PHRASES) {
    if (p.id === 'iroha' || p.id.startsWith('st.')) continue; // old spelling; station signs say the same name three times
    assert.equal(heard(p.text), strip(p.romaji), p.id);
    for (const c of strip(p.text)) {
      if (p.who === 'river') assert.ok(L.isHira(c) || c === 'ー', `${p.text}: ${c}`);
      if (p.who === 'lantern') assert.ok(L.isKata(c), `${p.text}: ${c}`);
    }
  }
  for (const l of L.LINES) {
    const act = L.sceneAct(l.scene);
    const signs = [...strip(l.text)];
    if (l.romaji !== '') assert.equal(heard(l.kana ?? l.text).replace(/oo+/g, 'oo'), strip(l.romaji).replace(/oo+/g, 'oo'), l.id);
    if (act === 1) {
      assert.equal(signs.length, 1, `${l.id}: Stone Folk say one sign`);
      assert.equal(l.romaji, '', `${l.id}: Stone Folk have no sounds`);
      assert.ok(L.kanji(signs[0]), l.id);
    }
    if (act === 2) assert.ok(signs.every((c) => L.isHira(c) || c === 'ー'), l.id);
    if (act === 3) assert.ok(signs.every((c) => L.isKata(c)), l.id);
  }
  for (const s of L.SOUNDS) assert.equal(L.toRomaji(s.kata), s.romaji, s.kata);
});

test('iroha: every plain sign exactly once', () => {
  const signs = [...L.say('iroha').text.replace(/\s/g, '')];
  assert.equal(signs.length, 47);
  assert.equal(new Set(signs).size, 47);
  for (const k of L.HIRAGANA) if (k.mark === 'plain' && k.char !== 'ん') assert.ok(signs.includes(k.char), k.char);
});

// ───────────────────────── Blindfold mode

test('blindfold: a clean shuffle inside each script that keeps drops, small signs and parts', () => {
  const seen = new Map();
  for (const k of L.KANA) {
    const b = L.blindGlyph(k.char);
    assert.ok(!seen.has(b), `${k.char} and ${seen.get(b)} both look like ${b}`);
    seen.set(b, k.char);
    if (!'づヅヴー'.includes(k.char)) assert.notEqual(b, k.char);
    if (k.mark === 'dakuten' && !'づヅヴ'.includes(k.char)) assert.equal(b, L.withRaindrops(L.blindGlyph(L.plainOf(k.char))), k.char);
    if (k.mark === 'handakuten') assert.equal(b, L.withBubble(L.blindGlyph(L.plainOf(k.char))), k.char);
  }
  const kanji = new Set();
  for (const k of L.KANJI) {
    const b = L.blindGlyph(k.char);
    assert.ok(L.isKanji(b) && b !== k.char, k.char);
    assert.ok(!kanji.has(b), `${b} twice`);
    kanji.add(b);
    const parts = L.blindParts(k.char);
    if (k.parts.length >= 2) assert.equal(parts.shapes.length, k.parts.length);
  }
  assert.equal(L.blindParts('林').shapes[0], L.blindParts('林').shapes[1]);
  assert.equal(L.blindParts('林').shapes[0], L.blindGlyph('木'));
  assert.equal(L.blindText('かわ, 1!'), `${L.blindGlyph('か')}${L.blindGlyph('わ')}, 1!`);
  assert.equal(L.blindText('山', true), '山');
});

// ───────────────────────── The Lantern act's tools

test('market: 4 to 6 goods for every name we know, every sign standing somewhere, exactly one solution', () => {
  const names = [...new Set(L.knownNames().map((e) => e.kana)), 'アナタ'];
  let twice = 0;
  for (const build of ['spine', 'full']) for (const n of names.filter((_, i) => i % 3 === 0 || i === names.length - 1)) {
    const m = L.marketSet(n, build);
    assert.ok(m.words.length >= 4 && m.words.length <= 6, `${n}: ${m.words.length}`);
    assert.ok(m.missing.every((c) => c === 'ゥ'), `${n}: ${m.missing}`); // Chika paints that lamp herself
    if (!m.unique) twice++;
    const seen = new Set([...L.MARKET_FIXED[build], ...m.words.map((w) => w.kata)].join(''));
    for (const c of L.katakanaIn(n)) assert.ok(seen.has(c) || m.missing.includes(c), `${n}: ${c} is nowhere to be seen`);
  }
  assert.ok(twice <= names.length * 0.01, `${twice} sets with two solutions`);
  assert.ok(L.marketSet('アナタ', 'spine').unique && L.marketSet('テレザ', 'spine').unique);
});

test('lamps out: the words that stay are really in the sign', () => {
  const has = (sign, word) => L.hiddenIn(sign).some((h) => h.kata === word);
  for (const [s, w] of [['カメラ', 'カメ'], ['スタート', 'スター'], ['トマト', 'マト'], ['トイレ', 'トイ'], ['スキー', 'スキ'], ['クリスマス', 'クリ'], ['クリスマス', 'リス'], ['クリスマス', 'クマ'], ['パンダ', 'パン'], ['アイロン', 'アイ'], ['ホットドッグ', 'ドッグ']]) assert.ok(has(s, w), `${s} → ${w}`);
  for (const w of L.LOANWORDS) for (const h of L.hiddenIn(w.kata)) {
    assert.equal(h.lit.map((i) => [...w.kata][i]).join(''), h.kata);
    assert.equal(L.toRomaji(h.kata), h.romaji, h.kata);
  }
});

test('order slips', () => {
  assert.deepEqual(L.orderSlip([{ kata: 'コーヒー', english: 'coffee', size: '中', count: 2 }, { kata: 'ケーキ', english: 'cake', count: 1 }]), {
    text: 'コーヒー 中 二つと ケーキ 一つ', kana: 'コーヒー 中 ふたつと ケーキ ひとつ', english: 'two medium coffees and one cake',
  });
});

test('heard beats: under every sign stands what is really heard, for every line anybody says', () => {
  const letters = (x) => x.toLowerCase().replace(/[^a-z]/g, '');
  const many = new Set(['st.kawa', 'st.tsuki', 'st.yama']); // three scripts, one sound
  for (const l of [...L.LINES, ...L.PHRASES]) {
    if (!l.romaji || l.id === 'iroha') continue;
    const rows = L.heardBeats(l.text, l.romaji);
    assert.equal(rows.flat().map((b) => b.text).join(''), l.text.replace(/[\s\u2009\u3000]/g, ''), `${l.id}: every sign is there once`);
    if (!many.has(l.id)) assert.equal(letters(rows.flat().map((b) => b.sound).join('')), letters(l.romaji), l.id);
    for (const b of rows.flat()) assert.match(b.sound, /^[a-z']+$|^$/, `${l.id}: ${b.text} has no sound in letters`);
  }
  const show = (t, r) => L.heardBeats(t, r).map((w) => w.map((b) => b.sound).join('-')).join(' ');
  assert.equal(show('にわにはにわにわとりがいる', 'niwaniwaniwaniwatorigairu'), 'ni-wa-ni-wa-ni-wa-ni-wa-to-ri-ga-i-ru');
  assert.equal(show('コーーー… ヒー。', 'koooo… hii.'), 'ko-o-o-o hi-i');
  assert.equal(show('言葉は 小さい 葉。'), 'kotoba-wa chii-sa-i ha');
  assert.equal(show('きって'), 'ki-t-te');
  assert.equal(show('はなは はと'), 'ha-na-wa ha-to');
  assert.equal(show('かわへ'), 'ka-wa-e');
  assert.deepEqual(L.heardBeats('…'), [[{ text: '…', sound: '' }]]);
});

test('voice: on-screen English keeps to the style guide of STORY.md §3', () => {
  const teacher = /\b(learn|lesson|study|practise|practice|correct|wrong|well done|good job|try again|vocabulary|kanji|hiragana|katakana|particle|destiny|ancient|whisper)\b/i;
  const check = (where, text) => {
    if (text === undefined) return;
    assert.doesNotMatch(text, /!/, where);
    assert.doesNotMatch(text, teacher, `${where}: ${text}`);
    assert.doesNotMatch(text, /\b(I|me|my|mine)\b/, `${where}: the voice never says "I": ${text}`);
  };
  for (const k of L.KANJI) (check(k.char, k.story.text), check(k.char, k.note));
  for (const e of L.ECHO) for (const r of e.results) check(e.kana, r.appears);
  for (const w of L.LOANWORDS) check(w.id, w.twist);
  for (const s of [...L.ECHO_NOTHING, ...L.ECHO_AGAIN]) check('pool', s);
  for (const w of L.WORDS) if (!w.secret) check(w.id, w.note);
});

test('手 and 紙 stay silent until the word has been found', () => {
  assert.equal(L.joinKanji(['手', '紙']), undefined);
  assert.equal(L.joinKanji(['手', '紙'], true)?.id, 'tegami');
  assert.equal(L.fuse(['手', '紙']), undefined);
  assert.equal(L.echo('てがみ'), undefined);
});

// ───────────────────────── The ribbon

test('ribbon: the chickens have exactly one way out, and the traps are real words', () => {
  const R = L.CHICKENS;
  const n = [...R.text].length;
  const read = (knots, stones) => L.cutRibbon(R, knots, stones);
  // knots: にわ|に|は|にわ|にわとり|が|いる with the stones 二 and 羽 on the middle niwa
  const right = read([2, 3, 4, 6, 10, 11], { 4: '二', 5: '羽' });
  assert.deepEqual(right.map((p) => p.stones || p.kana), ['にわ', 'に', 'は', '二羽', 'にわとり', 'が', 'いる']);
  assert.equal(right[2].romaji, 'wa');
  assert.ok(L.ribbonSolved(R, right));
  assert.ok(L.ribbonSolved(R, read([2, 4, 6, 10], { 4: '二', 5: '羽' })), 'には and がいる may stay together');
  assert.ok(L.ribbonSolved(R, read([2, 3, 4, 6, 10, 11], { 0: '庭', 4: '二', 5: '羽', 6: '庭', 8: '鳥' })), '庭 and 庭鳥 are welcome');
  assert.ok(!L.ribbonSolved(R, read([2, 3, 4, 6, 10, 11])), 'without the picture nobody knows which niwa');
  const clay = read([2, 3, 6, 10, 11]);
  assert.equal(clay[2].what, 'haniwa');
  assert.ok(!L.ribbonSolved(R, clay));
  assert.equal(read([1, 3])[1].what, 'crocodile');
  assert.equal(read([], { 0: '鳥' }).length, 1, 'a stone that does not match does not stick');
  // all ways to cut without stones: count the ones that leave no limp cloth, and what they say
  let alive = 0;
  const say = new Set();
  for (let m = 0; m < 1 << (n - 1); m++) {
    const pieces = read([...Array(n - 1).keys()].filter((i) => m & (1 << i)).map((i) => i + 1));
    // わ (a hoop) and と (a door) are toys: single signs that happen to be words
    if (pieces.some((p) => p.what === undefined || p.what === 'hoop' || p.what === 'door')) continue;
    alive++;
    if (pieces.some((p) => p.what === 'chicken') && pieces.at(-1).what === 'there') say.add(pieces.map((p) => p.what).filter((w) => !['in', 'topic', 'who', 'there'].includes(w)).join(' '));
    assert.ok(!L.ribbonSolved(R, pieces), 'never solved without 二羽');
  }
  assert.ok(alive > 10 && alive < 200, `${alive} ways leave no limp cloth`);
  assert.deepEqual([...say].sort(), ['crocodile garden chicken', 'crocodile haniwa chicken', 'garden garden chicken', 'garden haniwa chicken']);
});

test('ribbon: plums and peaches, and the sign at the gate', () => {
  const P = L.PLUMS;
  assert.ok(L.ribbonSolved(P, L.cutRibbon(P, [3, 4, 6, 7, 9, 10])));
  assert.ok(!L.ribbonSolved(P, L.cutRibbon(P, [1, 3, 4, 6, 7, 9, 10])));
  for (const r of L.GATE_SIGN.readings) {
    const cloths = [...L.GATE_SIGN.text];
    assert.ok(r.text.replace(/ /g, '').endsWith(cloths.slice(r.knot).join('')), r.english);
  }
});

test('every sign the player can see has data behind it', () => {
  // 曜 only ever stands inside a weekday, 事 only in the note on 山火, 枯 and others never appear
  const allowed = new Set(['曜']);
  const texts = [
    ...L.WORDS.flatMap((w) => [w.kanji ?? '', w.kana]),
    ...L.LINES.map((l) => l.text),
    ...L.PHRASES.map((p) => p.text),
    ...L.LETTER.map((l) => L.lineText(l)),
    L.envelope().text,
    L.signature().text,
    ...L.STELE_PAIRS.flatMap((p) => [L.steleText(p.from), L.steleText(p.to)]),
    ...L.GARDEN_SENTENCES.map((g) => L.steleText(g)),
    ...L.WEEK.map((d) => d.word),
    ...L.CAST.map((c) => c.name),
    ...L.SOUNDS.map((x) => x.kata),
    ...L.LOANWORDS.map((w) => w.kata),
    ...L.SIGN_WORDS.flatMap((w) => [w.from, w.to]),
    ...L.ECHO.map((e) => e.kana),
    ...L.FUSIONS.map((f) => f.result),
    ...Object.keys(L.CHICKENS.pieces),
    L.TITLE.text,
  ];
  for (const t of texts) for (const c of t) {
    if (/[\s、。！？…]/.test(c) || c === 'ゐ' || c === 'ゑ') continue;
    if (L.isKanji(c)) assert.ok(allowed.has(c) || L.kanji(c), `${t}: no data for ${c}`);
    else assert.ok(L.kana(c), `${t}: no data for ${c}`);
  }
});
