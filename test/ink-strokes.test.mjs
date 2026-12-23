import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { load } from './_load.mjs';
import { parsePath, readGlyphList } from '../tools/strokes.mjs';

const root = path.resolve(import.meta.dirname, '..');
const { allGlyphs, glyph, hasGlyph, setGlyphSwap, onGlyphSwap, STROKE_CREDIT } = await load('src/ink/strokes.ts');
const { shapeGlyph, SAMPLES, STRIDE } = await load('src/ink/shape.ts');

/** Stroke counts as taught in Japanese schools. */
const COUNTS = '山3川3木4日4月4火4水4明8林8森12休6本5人2口3門8耳6目5手4田5力2男7女3子3好6間12聞14問11石5岩8土3上3下3中4大3小3高10低7新13古5長8雨8雪11風9空8星9雲12花7草9竹6米6魚11鳥11犬4猫11虫6馬10貝7車7舟6道12橋16家10村7春9夏10秋9冬5朝12夜8光6音9心4言7葉12紙10書10読14行6来7見7食9飲12一1二2三3四5五4六4七2八2九2十2百6千3円4年6今4私7友4父4母5名6元4気6白5黒11赤7青8'
  + '開12閉11氷5島10兄5売7思9庭10羽6足7字6東8畑9炎8峠9'
  + 'あ3い2う2え2お3か3き4く1け3こ2さ3し1す2せ3そ1た4ち2つ1て1と2な4に3ぬ2ね2の1は3ひ1ふ4へ1ほ4ま3み2む3め2も3や3ゆ2よ2ら2り2る1れ2ろ1わ2を3ん1が5ぱ4'
  + 'ア2イ2ウ3エ3オ3カ2キ3ク2ケ3コ2サ3シ3ス2セ2ソ2タ3チ3ツ3テ3ト2ナ2ニ2ヌ2ネ4ノ1ハ2ヒ2フ1ヘ1ホ4マ2ミ3ム2メ2モ3ヤ2ユ2ヨ3ラ2リ2ル2レ1ロ3ワ2ヲ3ン2ー1ガ4ポ5';

test('every character the game uses can be brushed', () => {
  const missing = readGlyphList(root).filter((c) => !hasGlyph(c));
  assert.equal(missing.join(''), '', 'no strokes for these. Run: node tools/strokes.mjs');
});

test('stroke counts match the school standard', () => {
  for (const [, c, n] of COUNTS.matchAll(/(\D)(\d+)/gu)) assert.equal(glyph(c).strokes.length, Number(n), c);
});

test('curves stay in the box and decode sanely', () => {
  for (const c of allGlyphs()) for (const s of glyph(c).strokes) {
    assert.ok(s.curve.length >= 8 && (s.curve.length - 2) % 6 === 0, c);
    assert.ok(s.width > 0.02 && s.width < 0.125, `${c} width ${s.width}`);
    for (const v of s.curve) assert.ok(v > -0.1 && v < 1.1, `${c} ${v}`);
    for (const k of s.corners) assert.ok(k.u > 0 && k.u < 1 && k.turn > 0.6, c);
  }
});

test('components point at real strokes, and the ones the puzzles fuse are there', () => {
  for (const c of allGlyphs()) for (const p of glyph(c).components) {
    assert.ok(p.strokes.length > 0 && p.strokes.every((i) => i < glyph(c).strokes.length), c + p.el);
    assert.ok(p.box[2] >= p.box[0] && p.box[3] >= p.box[1]);
  }
  const has = (c, ...parts) => { for (const e of parts) assert.ok(glyph(c).components.some((p) => p.el === e || p.orig === e), `${c} has no ${e}`); };
  has('休', '人', '木'); has('明', '日', '月'); has('間', '門', '日'); has('聞', '門', '耳'); has('問', '門', '口'); has('好', '女', '子'); has('男', '田', '力'); has('林', '木');
  assert.equal(glyph('森').components.filter((p) => p.el === '木').length, 3);
});

test('the asset is small and credited', () => {
  const file = path.join(root, 'assets/strokes/strokes.ts');
  assert.ok(fs.statSync(file).size < 150 * 1024, 'stroke asset over 150 KB');
  const licence = fs.readFileSync(path.join(root, 'assets/strokes/LICENSE'), 'utf8');
  assert.match(licence, /Ulrich Apel/); assert.match(licence, /kanjivg\.tagaini\.net/); assert.match(licence, /Share Alike/);
  assert.match(STROKE_CREDIT, /KanjiVG/); assert.match(STROKE_CREDIT, /CC BY-SA 3\.0/);
});

test('svg paths: relative, absolute and smooth curves', () => {
  assert.deepEqual(parsePath('M1,2c1,0,2,1,3,1S7,4,8,5'), [1, 2, 2, 2, 3, 3, 4, 3, 5, 3, 7, 4, 8, 5]);
  assert.deepEqual(parsePath('M10.5-3c-.5.5-1 1-1.5 1.5'), [10.5, -3, 10, -2.5, 9.5, -2, 9, -1.5]);
});

test('brush samples are finite, ordered in time and deterministic', () => {
  for (const c of allGlyphs()) {
    const s = shapeGlyph(glyph(c));
    assert.equal(s.data.length, glyph(c).strokes.length * SAMPLES * STRIDE);
    let last = -1;
    for (let i = 0; i < s.data.length; i += STRIDE) {
      const [x, y, r, u, dry, pool, t, id] = s.data.subarray(i, i + STRIDE);
      assert.ok([x, y, r, u, dry, pool, t, id].every(Number.isFinite), c);
      assert.ok(x > -0.12 && x < 1.12 && y > -0.12 && y < 1.12, `${c} leaves its tile: ${x} ${y}`);
      assert.ok(r > 0 && r < 0.13 && dry >= 0 && dry <= 1 && pool >= 0 && pool <= 1, c);
      assert.ok(t >= last - 1e-5, `${c}: time runs backwards`); last = t;
      assert.equal(Math.floor(id), Math.floor(i / STRIDE / SAMPLES), c);
    }
    assert.ok(s.duration > 0.1 && s.duration < 16, `${c} takes ${s.duration} s`);
  }
  assert.deepEqual(shapeGlyph(glyph('森')).data, shapeGlyph(glyph('森')).data);
});

test('blindfold mode swaps every shape through one lookup', () => {
  let told = 0; const off = onGlyphSwap(() => told++);
  const plain = glyph('か');
  setGlyphSwap((c) => (c === 'か' ? 'め' : c));
  assert.equal(glyph('か').char, 'め'); assert.equal(glyph('さ').char, 'さ');
  setGlyphSwap(null); off(); setGlyphSwap(null);
  assert.equal(glyph('か'), plain); assert.equal(told, 2);
});
