// Somebody answers her letter (docs/acts/post.md): when, once, and who.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from './_load.mjs';
const { post, day, replyTo, gloss, REPLIES, hasGlyph, WORDS } = await load('test/_post-entry.ts');
const letter = [[0.1, 0.1, 0.5, 0.2, 0.2, 0.5]], fresh = () => { Object.assign(post.d, { sent: '', said: [], sheet: [], seen: [], on: '', by: [] }); };

test('nothing on the evening on which she wrote, the answer from the next day on, once', () => {
  fresh(); day('2026-12-27'); assert.equal(post.back, false); post.sent(['月'], letter); assert.equal(post.d.sent, '2026-12-27'); assert.equal(post.back, false);
  day('2026-12-28'); assert.equal(post.waits, true); day('2027-01-04'); assert.equal(post.waits, true); // a week later it still sits there
  post.open(); assert.equal(post.waits, false); assert.equal(post.back, true); post.open(); assert.equal(post.d.seen.length, 1);
  day('2026-12-20'); assert.equal(post.waits, false); assert.equal(post.back, true); // a clock that was turned back takes nothing away
  day('2027-02-01'); post.sent(['雨'], letter); assert.equal(post.back, false); day('2027-02-02'); assert.equal(post.waits, true); // she writes again
});
test('whoever never wrote: nothing. A clock turned back: nothing yet', () => { fresh(); day('2027-01-04'); assert.equal(post.back, false); post.sent([], letter); day('2026-12-01'); assert.equal(post.waits, false); });
test('a very long letter is thinned out, not lost', () => { fresh(); const long = Array.from({ length: 200 }, (_, i) => Array.from({ length: 300 }, (_, k) => (k % 3 === 2 ? 0.5 : (i + k) / 700))); post.sent([], long); const n = post.d.sheet.reduce((a, s) => a + s.length, 0); assert.equal(post.d.sheet.length, 200); assert.ok(n < 10500, String(n)); for (const s of post.d.sheet) { assert.equal(s.length % 3, 0); assert.ok(s.length >= 6); } });
test('who answers', () => {
  const who = (...w) => replyTo(w).from; assert.equal(who('あなた', 'が', '大好き', 'です'), 'two'); assert.equal(who('月', '大好き'), 'two'); assert.equal(who('コーヒー', 'が', '好き'), 'moka'); assert.equal(who('ねこ', 'が', '好き'), 'kachi'); assert.equal(who('あなた', 'が', '好き'), 'two'); assert.equal(who('いっしょに', 'いきましょう'), 'two'); assert.equal(who('ありがとう'), 'two'); assert.equal(who('月', 'が', 'きれい', 'です', 'ね'), 'nagi'); assert.equal(who(), 'karel'); assert.equal(who('手紙'), 'karel');
  const a = replyTo([]), b = replyTo(['手紙']); assert.match(a.lines[0].words.map((w) => w.text).join(''), /ミマシタ/); assert.match(b.lines[0].words.map((w) => w.text).join(''), /ヨミマシタ/);
  const him = replyTo(['大好き'], { from: { kana: 'ペトル', name: 'Petr' } }); assert.match(him.lines[0].english, /is Petr\.$/); assert.match(replyTo(['大好き']).lines[0].english, /the one you love\.$/); assert.equal(him.name, 'きつね');
});
test('every word of hers has somebody, every word of theirs explains itself and can be written', () => {
  for (const w of WORDS) { const r = replyTo([w.kanji ?? w.kana]); assert.ok(r.lines.length, w.id); }
  for (const r of REPLIES) for (const l of r.lines) { assert.ok(l.english); for (const w of l.words) if (w.text !== '|') { if (!/^[、。！？…]+$/.test(w.text)) assert.ok(w.who ?? gloss(w.is), w.text); for (const c of w.text) assert.ok(hasGlyph(c), c); } }
});
test('Moka wakes up two days after she has read him, once; nobody else does', () => {
  fresh(); day('2026-12-27'); post.sent(['コーヒー'], letter); day('2026-12-28'); assert.equal(post.waits, true); post.open(); assert.equal(post.waits, false); day('2026-12-29'); assert.equal(post.waits, false);
  day('2026-12-30'); assert.equal(post.waits, true); assert.equal(post.more, true); post.open(); assert.equal(post.waits, false); assert.equal(post.more, true); assert.equal(replyTo(['コーヒー'], {}, { more: true }).lines.length, 4);
  fresh(); day('2026-12-27'); post.sent(['月'], letter); day('2026-12-28'); post.open(); day('2027-01-20'); assert.equal(post.waits, false);
});
test('whoever has answered once lets somebody else go first; to him it is two, in turn; and an answer she reads again is the same', () => {
  const who = (said, ...before) => replyTo(said, {}, { before }).from, text = (said, ...before) => replyTo(said, {}, { before }).lines.map((l) => l.english).join(' ');
  assert.equal(who(['月', '雨']), 'nagi'); assert.equal(who(['月', '雨'], 'nagi'), 'frogs'); assert.equal(who(['月'], 'nagi'), 'nagi'); assert.equal(who(['大好き'], 'two', 'nagi'), 'two');
  assert.notEqual(text(['大好き']), text(['大好き'], 'two')); assert.equal(text(['大好き']), text(['大好き'], 'two', 'two'));
  fresh(); day('2026-12-27'); post.sent(['大好き'], letter); day('2026-12-28'); const a = text(post.d.said, ...post.before); post.open('two'); assert.equal(text(post.d.said, ...post.before), a);
  post.sent(['大好き'], letter); day('2026-12-29'); const b = text(post.d.said, ...post.before); assert.notEqual(b, a); post.open('two'); assert.equal(text(post.d.said, ...post.before), b);
});
