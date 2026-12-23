import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { allGlyphs, glyph } = await load('src/ink/strokes.ts');
const { shapeGlyph, SAMPLES, STRIDE } = await load('src/ink/shape.ts');
const { matchStroke } = await load('src/ink/match.ts');

const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1; })();
/** Someone draws stroke k of a character: shaky, shifted, scaled, maybe only part of it. */
function hand(shape, k, { shake = 0, dx = 0, dy = 0, scale = 1, from = 0, to = 1, back = false, n = 40 } = {}) {
  const at = k * SAMPLES * STRIDE, out = [], cx = shape.data[at], cy = shape.data[at + 1];
  let wx = 0, wy = 0;
  for (let i = 0; i < n; i++) {
    const f = from + (to - from) * (i / (n - 1)), s = Math.min(SAMPLES - 1, Math.round((back ? 1 - f : f) * (SAMPLES - 1)));
    wx = wx * 0.8 + rnd() * shake * 0.6; wy = wy * 0.8 + rnd() * shake * 0.6;
    out.push(cx + (shape.data[at + s * STRIDE] - cx) * scale + dx + wx, cy + (shape.data[at + s * STRIDE + 1] - cy) * scale + dy + wy);
  }
  return [new Float32Array(out), n];
}
// A fixed list, so that these numbers do not move when the language grows.
const CORE = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんアイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンー山川木日月火水明林森休本人口門耳目手田力男女子好間聞問石岩土上下中大小高低新古長雨雪風空星雲花草竹米魚鳥犬猫虫馬貝車舟道橋家村春夏秋冬朝夜光音心言葉紙書読行来見食飲'];
const each = (fn, chars = CORE) => { for (const c of chars) { const s = shapeGlyph(glyph(c)); for (let k = 0; k < s.strokes; k++) fn(c, s, k); } };
const rate = (opts, patience, chars) => { let ok = 0, all = 0; each((c, s, k) => { const [p, n] = hand(s, k, opts); all++; if (matchStroke(p, n, s.data, k * SAMPLES * STRIDE, SAMPLES, patience).ok) ok++; }, chars); return ok / all; };

test('a perfect stroke always passes, for every character', () => each((c, s, k) => {
  const [p, n] = hand(s, k), m = matchStroke(p, n, s.data, k * SAMPLES * STRIDE, SAMPLES);
  assert.ok(m.ok && m.score > 0.8, `${c} stroke ${k + 1}: ${JSON.stringify(m)}`);
}, allGlyphs()));
test('shaky, shifted, too big or too small: fine', () => {
  assert.ok(rate({ shake: 0.02 }) > 0.99, 'shaky');
  assert.ok(rate({ dx: 0.07, dy: -0.06, shake: 0.01 }) > 0.98, 'shifted');
  assert.ok(rate({ scale: 1.25, shake: 0.01 }) > 0.97, 'big');
  assert.ok(rate({ scale: 0.75, shake: 0.01 }) > 0.97, 'small');
});
test('stopping early is accepted and says how far it got', () => {
  const s = shapeGlyph(glyph('口')), [p, n] = hand(s, 1, { to: 0.62 }), m = matchStroke(p, n, s.data, SAMPLES * STRIDE, SAMPLES);
  assert.ok(m.ok && m.reach < 0.85 && m.reach >= 0.5, JSON.stringify(m));
});
test('a square drawn in one line gives the first side of 口', () => {
  const s = shapeGlyph(glyph('口')), sides = [[0.2, 0.25], [0.24, 0.78], [0.76, 0.76], [0.8, 0.24], [0.22, 0.26]], pts = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 14; j++) pts.push(sides[i][0] + (sides[i + 1][0] - sides[i][0]) * (j / 14), sides[i][1] + (sides[i + 1][1] - sides[i][1]) * (j / 14));
  const m = matchStroke(new Float32Array(pts), pts.length / 2, s.data, 0, SAMPLES);
  assert.ok(m.ok && m.used < 0.45, JSON.stringify(m));
});
test('the wrong end shows the way first, then passes', () => {
  const s = shapeGlyph(glyph('一')), [p, n] = hand(s, 0, { back: true });
  const m = matchStroke(p, n, s.data, 0, SAMPLES); assert.ok(!m.ok && m.backwards);
  assert.ok(matchStroke(p, n, s.data, 0, SAMPLES, 1.7).ok);
});
test('a different stroke does not pass at first', () => {
  let wrong = 0, all = 0;
  each((c, s, k) => { // the neighbour stroke, unless it is much the same line
    if (s.strokes < 2) return;
    const j = (k + 1) % s.strokes, A = k * SAMPLES * STRIDE, B = j * SAMPLES * STRIDE, e = (SAMPLES - 1) * STRIDE, d = s.data;
    if (Math.hypot(d[A] - d[B], d[A + 1] - d[B + 1]) < 0.3 && Math.hypot(d[A + e] - d[B + e], d[A + e + 1] - d[B + e + 1]) < 0.3) return;
    const [p, n] = hand(s, j); all++;
    if (matchStroke(p, n, d, A, SAMPLES).ok) wrong++;
  });
  assert.ok(all > 300 && wrong / all < 0.05, `${wrong} of ${all}`);
});
test('scribbles and taps do not pass for long strokes', () => {
  const s = shapeGlyph(glyph('木'));
  const zig = new Float32Array(Array.from({ length: 80 }, (_, i) => (i % 2 ? 0.5 + 0.3 * Math.sin(i * 0.7) : 0.5 + 0.3 * Math.cos(i * 1.3))));
  assert.ok(!matchStroke(zig, 40, s.data, 0, SAMPLES, 1.4).ok);
  assert.ok(!matchStroke(new Float32Array([0.5, 0.5]), 1, s.data, 0, SAMPLES, 1.6).ok);
});
test('a tap makes a dot', () => {
  const s = shapeGlyph(glyph('心')), at = 3 * SAMPLES * STRIDE, mid = at + (SAMPLES / 2) * STRIDE;
  assert.ok(matchStroke(new Float32Array([s.data[mid] + 0.05, s.data[mid + 1] - 0.04]), 1, s.data, at, SAMPLES).ok);
});
test('patience grows', () => {
  const sloppy = { shake: 0.05, dx: 0.12, dy: 0.1, scale: 1.3 };
  assert.ok(rate(sloppy, 1.8) > rate(sloppy, 1)); assert.ok(rate(sloppy, 1.8) > 0.85, `patient ${rate(sloppy, 1.8)}`);
});
