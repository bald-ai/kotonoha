/**
 * ONE CARD AT A TIME. A word that has come back is told by a large card (tell.ts), the moment in which she learns. When two words come back at once (sun and water, I-2), the second card waits for
 * the first. How long a card stays is counted, not felt: as long as a beginner needs to read it aloud once. And whoever looks at it may keep it: the pointer on it holds its time, a click
 * pins it to the picture until the next click. No page and no camera in here: the dry climb asks the same questions (test/_papers.ts).
 */
import { beats } from '../lang';
import { str } from '../game/strings';
import type { WordLabel } from '../game/ports';
import { sayings } from './voices';

/** Somebody whose first language is another one, reading aloud: words of English in a second, beats of Japanese in a second (yo-m-u are three), and what her eyes need to find the card and its sign. */
export const WORDS = 2.2, BEATS = 3, EYES = 0.8;
const LEAST = 2.4, MOST = 7;
/** Nobody waits and nothing hurries: a breath longer. */ const BREATH = 0.5;
/** Its flight into the notebook, before the next one comes. */ const FLIGHT = 0.5;
/** The pointer rests on it: it may stay so much longer, no more (a hand that lies still is no wish). */ const HOVER = 8;
/** Pinned by a click: until the next click, but not for ever; and when the next word has come back, she has gone on. */ const PINNED = 90, NEXT = 2;

const count = (text: string): number => (text.match(/[\p{L}\p{N}’'-]+/gu) ?? []).length;
/** Seconds to read this card aloud once: its meaning, "alone", "in company", and the sounds. */
export function cardSeconds(l: Pick<WordLabel, 'kanji' | 'kana' | 'meaning'>): number {
  let words = count(l.meaning), sounds = 0; for (const s of sayings(l.kanji, l.kana)) { if (s.where) words += count(str(s.where === 'both' ? 'card.alone' : `card.${s.where}`)); sounds += beats(s.kana ? s.kana + s.tail : (l.kana ?? '')).length; }
  return Math.min(MOST, Math.max(LEAST, EYES + words / WORDS + sounds / BEATS));
}

export interface Turn {
  /** Which word: the same one is not told twice in a row. */ readonly key: string; readonly seconds: number;
  /** Puts it on the picture. What comes back takes it away again: into the notebook, or (quick) at once. */ show(): (quick: boolean) => void;
}
interface Now { readonly turn: Turn; readonly away: (quick: boolean) => void; t: number; over: boolean; pinned: boolean; kept: number; /** she has left its place */ left: boolean }
export class Turns {
  private readonly line: Turn[] = []; private now: Now | null = null; private rest = 0;
  add(t: Turn): void { if (this.now?.turn.key === t.key || this.line.some((x) => x.key === t.key)) return; this.line.push(t); this.next(); }
  private next(): void { if (this.now || this.rest > 0 || !this.line.length) return; const turn = this.line.shift()!; this.now = { turn, away: turn.show(), t: 0, over: false, pinned: false, kept: 0, left: false }; }
  /** Once per frame, by the clock of the game. covered: a page or the name of a place takes the whole picture. Then the card is not to be seen; whoever has not read it yet gets it once more after that. */
  update(dt: number, covered = false): void {
    const n = this.now; if (covered) { if (n) { if (!n.left && n.t < n.turn.seconds * 0.7) this.line.unshift(n.turn); this.end(true); } this.rest = 0.6; return; }
    if (this.rest > 0) this.rest -= dt; if (!n) { this.next(); return; }
    n.t += dt; if (n.pinned) { n.kept += dt; if (this.line.length && n.kept > NEXT && n.t > n.turn.seconds + NEXT) n.pinned = false; else if (n.kept < PINNED) return; n.pinned = false; }
    if (n.over && n.kept < HOVER) { n.kept += dt; if (n.t > n.turn.seconds) return; }
    if (n.t >= n.turn.seconds + (this.line.length ? 0 : BREATH)) this.end(false);
  }
  /** The pointer has come onto the card, or has left it. */
  over(on: boolean): void { const n = this.now; if (!n) return; n.over = on; if (!on && n.t > n.turn.seconds - 0.8) n.t = n.turn.seconds - 0.8; }
  /** A click on the card: it stays until the next one. Returns whether it is pinned now. */
  pin(): boolean { const n = this.now; if (!n) return false; n.pinned = !n.pinned; n.kept = 0; if (!n.pinned) { n.over = false; n.t = n.turn.seconds + BREATH - 0.25; } return n.pinned; }
  /** She has left the place: what still waits is in the notebook. The card that she is reading stays until its time is over. */
  leave(): void { this.line.length = 0; if (this.now) this.now.left = true; }
  /** She opens the notebook, where all of it stands: nothing is told any more. */
  clear(): void { this.line.length = 0; if (this.now) this.end(true); }
  private end(quick: boolean): void { const n = this.now!; this.now = null; this.rest = quick ? 0.1 : FLIGHT; n.away(quick); }
  /** What is told now, and how many wait. */
  get state(): { key: string | null; t: number; waits: number; pinned: boolean } { return { key: this.now?.turn.key ?? null, t: this.now?.t ?? 0, waits: this.line.length, pinned: !!this.now?.pinned }; }
}
