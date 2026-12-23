/**
 * Blindfold build (docs/GATE.md §5): #blind=7 swaps the drawn SHAPES of the signs, so testers who can read Japanese have to use the
 * game's clues like everyone else. Sounds, meanings and behaviour stay the same.
 *
 * Whoever draws Japanese, on canvas, in the DOM or as strokes, must draw shown(ch) instead of ch:
 *   ctx2d.fillText(shown('川'), x, y)        el.textContent = shownText('かわ')
 */
import { params } from './params';

const HIRA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const KATA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
let map: Map<string, string> | null = null;
let kanji: string[] = [];

/** The language module tells us which kanji the game uses (any order, always the same list). */
export function setBlindKanji(list: readonly string[]): void { kanji = [...new Set(list)].sort(); map = null; }
export const isBlind = (): boolean => params.blind > 0;

function shuffle(list: readonly string[], seed: number, out: Map<string, string>): void {
  // One big cycle: every sign changes, and it can be undone.
  const a = [...list]; let s = seed * 7919 + list.length;
  for (let i = a.length - 1; i > 0; i--) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  a.forEach((c, i) => out.set(c, a[(i + 1) % a.length]));
}
/** The sign to draw for this sign. */
export function shown(ch: string): string {
  if (!params.blind) return ch;
  if (!map) { map = new Map(); shuffle([...HIRA], params.blind, map); shuffle([...KATA], params.blind, map); shuffle(kanji, params.blind, map); }
  return map.get(ch) ?? ch;
}
export const shownText = (s: string): string => (params.blind ? [...s].map(shown).join('') : s);
