// Both voices of every kanji (src/lang/voices.ts): complete, in step with kanji.ts, spelled right, away from every puzzle, and silent about the secret.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { L, root } from './lang-load.mjs';

const plain = (r) => r.replace(/[[\]'’-]/g, '').toLowerCase(), part = (r) => /\[(.+?)\]/.exec(r)?.[1].toLowerCase();
const all = L.KANJI.flatMap((k) => L.voicesOf(k.char).map((v) => ({ k, v }))), words = all.flatMap(({ k, v }) => v.words.map((w) => ({ k, v, w })));

/** src/ui/voices.ts, bundled once: what the card and the page really show. */
let loaded; const ui = () => (loaded ??= (async () => { const dir = mkdtempSync(path.join(tmpdir(), 'kotonoha-voices-')), file = path.join(dir, 'v.mjs'); await build({ entryPoints: [path.join(root, 'src/ui/voices.ts')], bundle: true, format: 'esm', outfile: file, logLevel: 'silent', charset: 'utf8' }); const V = await import(pathToFileURL(file).href); rmSync(dir, { recursive: true, force: true }); return V; })());
const BARE = '岩月火水炎晶林森仙土金雷羽光心読星今氷竹枚匹冊';

/** THE sound of every sign, as it was before the second voice came. Puzzles take readings[0]: if this list changes, a riddle has changed. */
const FIRST = '山やま 川かわ 木き 人ひと 一ひと.つ 二ふた.つ 三みっ.つ 十とお 四よっ.つ 大おお.きい 書か.く 石いし 岩いわ 日ひ 月つき 火ひ 水みず 明あか.るい 炎ほのお 晶しょう 杲こう 杳よう 東ひがし 林はやし 森もり 休やす.む 本ほん 仙せん 田た 力ちから 男おとこ 女おんな 子こ 好す.き 畑はたけ 犬いぬ 太ふと.い 門もん 口くち 耳みみ 手て 問と.う 聞き.く 間あいだ 開あ.ける 閂かんぬき 閉し.める 閃ひらめ.く 閑かん 閊つか.える 土つち 金きん 上うえ 下した 島しま 橋はし 紙かみ 花はな 雨あめ 雲くも 雫しずく 雷かみなり 朝あさ 夜よる 雪ゆき 来き.ました 庭にわ 羽わ 鳥とり 鳴な.く 光ひかり 灯ひ 中なか 小ちい.さい 目め 足あし 心こころ 見み.る 兄あに 売う.る 言こと 読よ.む 夕ゆう 名な 前まえ 星ほし 春はる 夏なつ 秋あき 冬ふゆ 今いま 氷こおり 椛もみじ 椿つばき 榎えのき 楸ひさぎ 柊ひいらぎ 高たか.い 低ひく.い 天てん 峠とうげ 旦たん 風かぜ 嵐あらし 凩こがらし 凪なぎ 凧たこ 箸はし 葉は 思おも.う 竹たけ 電でん 枚まい 杯はい 匹ひき 傘かさ 台だい 冊さつ 頭とう 車くるま 茶ちゃ';

test('the first reading of every sign, which puzzles take, has not moved', () => {
  assert.equal(L.KANJI.map((k) => k.char + k.readings[0].kana + (k.readings[0].tail ? `.${k.readings[0].tail}` : '')).join(' '), FIRST);
});

test('every kanji has one voice or two (四 three), and all of them stand in its readings', () => {
  for (const k of L.KANJI) {
    const v = L.voicesOf(k.char); assert.ok(v.length >= 1 && v.length <= (k.char === '四' ? 3 : 2), k.char);
    for (const x of v) assert.ok(k.readings.some((r) => r.kana === L.toHira(x.kana) && (r.tail ?? '') === x.tail && r.kind === x.kind), `${k.char}: ${x.kana} is not among its readings`);
    if (k.tier === 'core') assert.ok(v.some((x) => x.where !== 'company') || k.char === '夕', `${k.char} says nothing alone`);
  }
  assert.deepEqual(L.voicesOf('鬱'), []);
});

test('hiragana is the Japanese word, katakana the sound that came from China', () => {
  for (const { k, v } of all) { assert.match(v.kana, v.kind === 'on' ? /^[ァ-ヶ]+$/ : /^[ぁ-ん]+$/, k.char); if (v.tail) assert.match(v.tail, /^[ぁ-ん]+$/); assert.equal(v.romaji, L.toRomaji(v.kana + v.tail)); }
  // what never stands alone does not say that it does
  for (const c of '電仙晶閑旦杲杳枚冊杯匹') assert.deepEqual(L.voicesOf(c).map((v) => v.where), ['company'], c);
  // these sounds from China stand alone, too
  for (const c of '本門天茶金台') assert.equal(L.voicesOf(c)[0].where, 'both', c);
  // a bare number is counted ichi, ni, san; with its tail it is a number of things
  assert.deepEqual([...'一二三十'].map((c) => L.voicesOf(c).map((v) => `${v.where} ${v.romaji}`).join(', ')), ['alone ichi, things hitotsu', 'alone ni, things futatsu', 'alone san, things mittsu', 'alone juu, things too']);
});

test('every example is spelled right, has its sign in it, and says exactly this voice, or tells what happens to it', () => {
  for (const { k, v, w } of words) {
    if (!w.word) { assert.ok(w.meaning, k.char); continue; }
    assert.ok(w.word.includes(k.char), `${k.char}: ${w.word}`); assert.ok(w.meaning.length > 2, w.word);
    assert.equal(plain(w.romaji), plain(L.toRomaji(w.kana)), `${w.word}: ${w.kana}`);
    if (part(w.romaji) !== v.romaji) assert.ok(w.note?.includes(`*${part(w.romaji)}*`), `${w.word} says ${part(w.romaji)}, not ${v.romaji}, and does not explain it`);
    if (w.note) assert.equal((w.note.match(/\*/g) ?? []).length % 2, 0, w.note);
  }
  for (const { k, v } of all) if (v.kind === 'on') assert.ok(v.words.length > 0, `${k.char}: no word for ${v.kana}`);
});

test('where the game knows the same word, both say the same', () => {
  for (const { w } of words) { const x = L.WORDS.find((q) => q.kanji === w.word && !w.word.match(/^.$/)); if (x) assert.equal(w.kana, x.kana, w.word); }
});

test('the secret: nothing here says or explains tegami and daisuki', () => {
  for (const { w } of words) { assert.ok(!(w.word.includes('手') && w.word.includes('紙')) && !(w.word.includes('大') && w.word.includes('好')), w.word); assert.doesNotMatch(`${w.kana} ${w.romaji} ${w.meaning} ${w.note ?? ''}`, /てがみ|だいすき|tegami|daisuki|\bletter\b|\blove\b/i); }
});

test('the card: both voices, the one reading of a word, and nothing twice', async () => {
  const V = await ui(), said = (...a) => V.sayings(...a).map((s) => `${s.where} ${s.romaji} ${s.kana}${s.tail}`.trim());
  assert.deepEqual(said('山'), ['alone yama やま', 'company san サン']); assert.deepEqual(said('山', 'やま'), ['alone yama やま', 'company san サン']);
  assert.deepEqual(said('峠'), ['touge とうげ']); /* one voice: nothing it could be compared with */ assert.deepEqual(said('火山'), ['kazan かざん']); assert.deepEqual(said('天の川'), ['amanogawa あまのがわ']); assert.deepEqual(said(undefined, 'かに'), ['kani']);
  assert.deepEqual(said('茶', 'ちゃ'), ['cha チャ']); assert.deepEqual(said('門', 'もん'), ['mon モン']); assert.deepEqual(said('電'), ['company den デン']); assert.deepEqual(said('来ました'), ['kimashita きました', 'alone kuru くる', 'company rai ライ']); assert.deepEqual(said('山', 'ヤマ'), ['yama ヤマ']);
  // the secret has no voice of its own, and says one only when the game itself gives it
  assert.deepEqual(said('手紙'), []); assert.deepEqual(said('大好き'), []); assert.deepEqual(said('手紙', 'てがみ'), ['tegami てがみ']);
  for (const k of L.KANJI) { const e = L.WORDS.find((w) => w.kanji === k.char || (w.kanji?.startsWith(k.char) && ![...w.kanji].slice(1).some(L.isKanji))); const s = V.sayings(k.char, e?.kana); assert.ok(s.length <= 3, k.char); assert.equal(new Set(s.map((x) => x.romaji)).size, s.length, `${k.char} says the same twice: ${s.map((x) => x.romaji)}`); }
});

test('no example gives a riddle away: a word of the game only when she knows it, another sign of the game only when she knows that one', async () => {
  const V = await ui(), now = (sign, known) => L.voicesOf(sign).flatMap((v) => V.wordsNow(sign, v, (t) => known.includes(t))).filter((w) => [...w.word].filter(L.isKanji).length > 1 || !w.word).map((w) => w.word || w.meaning);
  // 山 in I-1 shows Mount Fuji, 火 in I-2 Tuesday; the volcano comes when she has made it in I-3, on both pages
  assert.deepEqual(now('山', ['山', '川']), ['富士山']); assert.deepEqual(now('山', ['山', '日', '火', '林']), ['富士山']); assert.deepEqual(now('山', ['山', '火', '火山']), ['富士山', '火山']);
  assert.deepEqual(now('火', ['火', '日', '山']), ['火曜日']); assert.deepEqual(now('火', ['火', '日', '山', '火山']), ['火山', '火曜日']);
  assert.deepEqual(now('門', ['門', '水']), ['正門']); assert.deepEqual(now('門', ['門', '水', '水門']), ['水門', '正門']); assert.deepEqual(now('口', ['口', '人', '火']), ['口語']);
  assert.deepEqual(now('春', ['春', '夏', '秋']), ['青春']); assert.deepEqual(now('春', [...'春夏秋冬']), ['春夏秋冬', '青春']); assert.deepEqual(now('木', ['木', '山']), ['材木']); assert.deepEqual(now('羽', ['羽', '二', '庭']), []);
  // the same for every sign, for somebody who knows nothing but this one
  const bare = []; for (const k of L.KANJI) { const l = now(k.char, [k.char]); for (const w of l) { assert.ok(!L.WORDS.some((x) => x.kanji === w), `${k.char} shows ${w}`); for (const c of w) assert.ok(c === k.char || !L.isKanji(c) || !L.kanji(c), `${k.char} shows ${c} in ${w}`); } if (!l.length && L.voicesOf(k.char).some((v) => v.where !== 'alone')) bare.push(k.char); }
  // whose words are all made with signs of the game: they get theirs as soon as she knows 日 (or 一, 人, 石, 水 …), which comes before them or with them
  assert.equal(bare.join(''), BARE);
  // and with everything known every sign has at most two beside itself, the page has room for no more
  const all = [...L.KANJI.map((k) => k.char), ...L.WORDS.filter((w) => !w.secret).map((w) => w.kanji)]; for (const k of L.KANJI) for (const v of L.voicesOf(k.char)) assert.ok(V.wordsNow(k.char, v, (t) => all.includes(t)).length <= 3, k.char);
  assert.deepEqual(now('山', all), ['富士山', '火山']);
});

test('no place and no rule of the game asks for a voice: only the card and the notebook read them', () => {
  const files = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });
  const users = files(path.join(root, 'src')).filter((f) => f.endsWith('.ts') && /\b(voicesOf|VOICE_WORDS)\b/.test(readFileSync(f, 'utf8'))).map((f) => path.relative(root, f)).sort();
  assert.deepEqual(users, ['src/lang/voices.ts', 'src/ui/voices.ts']);
  // and whoever takes a sound from kanji.ts takes the first one
  for (const f of files(path.join(root, 'src')).filter((x) => x.endsWith('.ts') && !x.includes('/lang/kanji.ts') && !x.includes('/lang/voices.ts'))) for (const m of readFileSync(f, 'utf8').matchAll(/kanji\([^)]*\)\?*\.readings(.{0,4})/g)) assert.match(m[1], /^\[0\]/, `${path.relative(root, f)}: ${m[0]}`);
});

test('signs that say the same word alone: exactly these, and the page says so only of signs that she knows', async () => {
  const groups = new Set(L.KANJI.map((k) => [k.char, ...L.soundsLike(k.char)]).filter((g) => g.length > 1).map((g) => g.sort().join('')));
  // a new pair turns up here: look at it first (would one teach it? is each of them "the ..." in English?), then add it
  assert.deepEqual([...groups].sort(), ['日火灯', '橋箸'].map((g) => [...g].sort().join('')).sort());
  const V = await ui(), says = (sign, known) => V.sameSound(sign, (c) => known.includes(c));
  assert.equal(says('火', '火月'), ''); assert.equal(says('山', '山川日火'), '');
  assert.equal(says('火', '日火'), '日, the sun, says *hi*, too. Same sound, different sign.');
  assert.equal(says('日', '日火灯'), '火, the fire, and 灯, the lamp, say *hi*, too. Same sound, different signs.');
  assert.equal(says('箸', '橋箸'), '橋, the bridge, says *hashi*, too. Same sound, different sign.');
  assert.equal(says('橋', '橋箸'), '箸, the chopsticks, says *hashi*, too. Same sound, different sign.');
});

test('the signs one counts with stand in their order, and four is the only one of them that says a Japanese word alone', () => {
  assert.equal(L.COUNT_SIGNS.join(''), '一二三四十'); for (const c of L.COUNT_SIGNS) { assert.ok(L.kanji(c), c); assert.equal(L.voicesOf(c)[0].kind, c === '四' ? 'kun' : 'on', c); assert.ok(L.voicesOf(c).some((v) => v.where === 'things'), c); }
});
