/**
 * ONE CARD AT A TIME, AND AFTER THE WORLD. A word that has come back is told by a large card (tell.ts), the moment in which she learns. First the world answers: while the colour runs and the camera
 * goes, the card waits, two seconds at most ("I looked at the world, I read mountain and yama, not the rest", tereza). Then it comes, and it stays until she has had time for it: as long as a
 * beginner needs to read it aloud once, counted, not felt, and only seconds in which the picture is calm count. It is never queued behind the action: when words come faster than anybody can read (one, two, three, big in three seconds), the newest one may
 * wait a moment; what would come too late is not shown at all. It stands in the notebook, whose golden mark says so. Whoever looks at a card may keep it: the pointer on it holds its time, a click
 * pins it to the picture until the next click. No page and no camera in here: the dry climb asks the same questions (test/_papers.ts).
 */
import { beats } from '../lang';
import { str } from '../game/strings';
import type { WordLabel } from '../game/ports';
import { sayings } from './voices';

/** Somebody whose first language is another one, reading aloud: words of English in a second, beats of Japanese in a second (yo-m-u are three), and what her eyes need to find the card and its sign. */
export const WORDS = 2.2, BEATS = 3, EYES = 0.8;
const LEAST = 3, MOST = 7;
/** Nobody waits and nothing hurries: a breath longer. */ const BREATH = 0.5;
/** Its flight into the notebook, before the next one comes. */ const FLIGHT = 0.5;
/** So long the world gets to begin its answer; so long the picture must have been calm; and when it goes on and on: after so many seconds the card comes all the same. */
const BEGIN = 0.3, CALM = 0.2, FIRST = 2.2;
/** She does something else already, or another card is being read: so long a card may wait, then it is too late for it. */ export const LATE = 5;
/** Another word has come back while she reads this one: so long it stays at least, and then it makes room. (Fire was given two seconds after water: "a FIRE card never came, so I do not know how fire is said", Lucie. It is the moment of learning: a word is lost only when many come at once.) */ const YIELD = 2.4;
/** The picture may never come to rest under a card: so much longer than its reading time it stays at most. */ const RESTLESS = 8;
/** She has the next leaf in her hand: she has gone on, and the card with her, but nobody loses it in the moment in which it comes. */ const GLANCE = 2.5;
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
  /** Its thing was in the picture when the word came, and is not there any more: she has gone on, and the card would lie over another place. */ gone?(): boolean;
  /** Puts it on the picture. What comes back takes it away again: into the notebook, or (quick) at once. */ show(): (quick: boolean) => void;
}
/** How the picture is: a page or a title covers it; the world is changing (colour, camera); she is in the middle of something (a leaf in her hand, the brush). */
export interface Look { readonly covered?: boolean; readonly moving?: boolean; readonly busy?: boolean; /** clicks into the picture so far */ readonly clicks?: number }
interface Now { readonly turn: Turn; readonly away: (quick: boolean) => void; /** calm seconds */ t: number; all: number; over: boolean; pinned: boolean; kept: number; /** she has left its place */ left: boolean; readonly clicks: number }
interface Next { readonly turn: Turn; all: number; calm: number; late: number }
export class Turns {
  private wait: Next | null = null; private now: Now | null = null; private rest = 0; private told = '';
  /** This word gets no card, it would come too late: only the notebook has it. */ lost: (key: string) => void = () => { /* the golden mark says it */ };
  add(t: Turn): void {
    if (this.now?.turn.key === t.key || this.wait?.turn.key === t.key || (this.told === t.key && this.rest > -4)) return;
    if (this.wait) this.lost(this.wait.turn.key); this.wait = { turn: t, all: 0, calm: 0, late: 0 };
  }
  /** Once per frame, by the clock of the game. */
  update(dt: number, o: Look = {}): void {
    const n = this.now, w = this.wait; this.rest -= dt;
    if (o.covered) { if (n) { const again = !n.left && !w && n.t < n.turn.seconds * 0.7; this.end(true); if (again) { this.told = ''; this.wait = { turn: n.turn, all: 0, calm: 0, late: 0 }; } } if (w) w.late += dt * 0.5; this.rest = 0.6; return; } // (whoever has not read it yet gets it once more after that)
    if (w) {
      w.all += dt; w.calm = o.moving ? 0 : w.calm + dt; const free = !n && this.rest <= 0 && !o.busy && !w.turn.gone?.(); if (!free) w.late += dt;
      if (w.late > LATE) { this.lost(w.turn.key); this.wait = null; } else if (free && w.all > BEGIN && (w.calm > CALM || w.all > FIRST)) { this.wait = null; this.told = w.turn.key; this.now = { turn: w.turn, away: w.turn.show(), t: 0, all: 0, over: false, pinned: false, kept: 0, left: false, clicks: o.clicks ?? 0 }; return; }
    }
    if (!n) return; if (!o.moving) n.t += dt; n.all += dt;
    if (n.pinned) { n.kept += dt; if (this.wait && n.kept > NEXT && n.t > n.turn.seconds + NEXT) n.pinned = false; else if (n.kept < PINNED) return; n.pinned = false; }
    if (n.over && n.kept < HOVER) { n.kept += dt; if (n.t > n.turn.seconds) return; } else if ((o.busy && n.all > GLANCE) || ((o.clicks ?? 0) !== n.clicks && n.all > n.turn.seconds)) { this.end(false); return; } // (or she has clicked on, and it has had its time, calm or not)
    const time = this.wait ? Math.min(n.turn.seconds, YIELD) : n.turn.seconds; if (n.t >= time + (this.wait ? 0 : BREATH) || n.all > time + (this.wait ? 0.6 : RESTLESS)) this.end(false); // (a film that tells one word after the other: each has its time, calm or not)
  }
  /** The pointer has come onto the card, or has left it. */
  over(on: boolean): void { const n = this.now; if (!n) return; n.over = on; if (!on && n.t > n.turn.seconds - 0.8) n.t = n.turn.seconds - 0.8; }
  /** A click on the card: it stays until the next one. Returns whether it is pinned now. */
  pin(): boolean { const n = this.now; if (!n) return false; n.pinned = !n.pinned; n.kept = 0; if (!n.pinned) { n.over = false; n.t = n.turn.seconds + BREATH - 0.25; } return n.pinned; }
  /** She has left the place: what still waits is in the notebook. The card that she is reading stays until its time is over. */
  leave(): void { if (this.wait) this.lost(this.wait.turn.key); this.wait = null; if (this.now) this.now.left = true; }
  /** She opens the notebook, where all of it stands: nothing is told any more. */
  clear(): void { this.wait = null; if (this.now) this.end(true); }
  private end(quick: boolean): void { const n = this.now!; this.now = null; this.rest = quick ? 0.1 : FLIGHT; n.away(quick); }
  /** What is told now, and whether one waits. */
  get state(): { key: string | null; t: number; waits: string | null; pinned: boolean } { return { key: this.now?.turn.key ?? null, t: this.now?.t ?? 0, waits: this.wait?.turn.key ?? null, pinned: !!this.now?.pinned }; }
}
