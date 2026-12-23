/**
 * Blindfold build (docs/GATE.md §5): #blind=1 swaps the drawn SHAPES of the signs, so testers who can read Japanese have to use the
 * game's clues like everyone else. Sounds, meanings and behaviour stay the same.
 *
 * The shuffle itself lives in src/lang/blind.ts: one table for ink, canvas and DOM, so a sign looks the same everywhere. It keeps what a real
 * player can see: か and が stay "the same sign with and without drops", small signs follow big ones, 林 still shows its two parts.
 *
 * Whoever draws Japanese, on canvas, in the DOM or as strokes, must draw shown(ch) instead of ch:
 *   ctx2d.fillText(shown('川'), x, y)        el.textContent = shownText('かわ')
 */
import { blindGlyph } from '../lang/blind';
import { params } from './params';

/** Kept for callers of the first version: the table no longer needs to be told which kanji the game uses. */
export function setBlindKanji(_list: readonly string[]): void { /* see src/lang/blind.ts */ }
export const isBlind = (): boolean => params.blind > 0;
/** The sign to draw for this sign. */
export const shown = (ch: string): string => (params.blind ? blindGlyph(ch) : ch);
export const shownText = (s: string): string => (params.blind ? [...s].map((c) => blindGlyph(c)).join('') : s);
