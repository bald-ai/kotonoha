/** III-4: how the letters of the stalls have got mixed up, and how they come home again. Only numbers, no picture: a3s4.mixed.ts plays it, test/play/a3s4-names.mjs, too. */
import { rng } from '../kit/geo';
import { LOANWORDS } from '../lang/loanwords';

const SMALL = 'ァィゥェォッャュョヮー';
/** Never on a stall, and never read aloud by the robot: what a Japanese would blush at, or hear as an insult (language lead). */
const BLUSH = /バカ|アホ|ボケ|クソ|デブ|ブス|カス|ハゲ|フン|ゲリ|ゲロ|ハメ|マラ|シャブ|パンツ|ウンコ|ウンチ|チンコ|チンチ|マンコ|シリ|ケツ|エロ|シネ|オナ|ペニ|ヤリ|クズ|チビ|キンタ|アナル|ホモ|レズ|オカマ|ヌード|キモ|ゴミ|ブタ/;
export const decent = (text: string): boolean => !BLUSH.test(text);
/** A wrong sign must not say something she knows: ツリー on a stall without a tree would be right and wrong at once. */
const KNOWN = new Set(LOANWORDS.map((w) => w.kata));
/** One place in every word: from there a letter goes one word on, in a ring. The one that leaves is never the same as the one that comes. */
export function mix(words: readonly string[], seed: number): number[] {
  const r = rng(seed), n = words.length; let best = words.map((w) => Math.max(0, [...w].findIndex((c) => !SMALL.includes(c))));
  for (let t = 0; t < 400; t++) {
    const p = words.map((w) => { const c = [...w]; let i = 0; do i = Math.floor(r() * c.length); while (SMALL.includes(c[i])); return i; }), ch = p.map((i, k) => [...words[k]][i]);
    if (ch.some((c, k) => c === ch[(k + n - 1) % n])) continue;
    if (words.map((w, k) => [...w].map((c, i) => (i === p[k] ? ch[(k + n - 1) % n] : c)).join('')).some((t) => !decent(t) || KNOWN.has(t))) continue; best = p; if (p.filter((i) => i === 0).length <= 1) break; // (a wrong beginning is funny now and then, not four times)
  }
  return best;
}
/** Lamp q[k] sits in place k; places are counted through all words. */
export function arrange(words: readonly string[], name: string): number[] {
  const n = words.length, len = words.map((w) => [...w].length), from = len.map((_, s) => len.slice(0, s).reduce((a, x) => a + x, 0)), q = Array.from({ length: len.reduce((a, x) => a + x, 0) }, (_, k) => k), p = mix(words, [...name].reduce((a, c) => a * 33 + (c.codePointAt(0) ?? 0), 11) | 0), old = q.slice();
  p.forEach((i, s) => { const b = (s + n - 1) % n; q[from[s] + i] = old[from[b] + p[b]]; }); return q;
}
/** What a player who can read clicks: place, place, place, place … until two words are right (then the others go home by themselves: a3s4.mixed.ts). */
export function steps(words: readonly string[], name: string): number[] {
  const want = words.flatMap((w) => [...w]), have = arrange(words, name).map((k) => want[k]), out: number[] = [], right = (): number => { let k = 0; return words.filter((w) => { const n = [...w].length, a = k; k += n; return have.slice(a, k).join('') === w; }).length; };
  for (let k = 0; k < want.length && right() < 2; k++) { if (have[k] === want[k]) continue; const h = have.findIndex((c, i) => c === want[k] && c !== want[i]); if (h < 0) break; out.push(h, k); [have[h], have[k]] = [have[k], have[h]]; }
  return out;
}
