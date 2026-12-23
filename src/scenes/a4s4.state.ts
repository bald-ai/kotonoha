/**
 * Where she is in the last chapter. Saved at every step and at every word, so that she can stop anywhere: the picture of that moment is there again
 * when she comes back. Four stages (scenes) share it:
 *   a4s4         the fire: the word, the asking, the unfolding, the delivery, and at the very end the last word
 *   a4s4-bend    the missing scene, and four small prints
 *   a4s4-letter  the reading
 *   a4s4-home    the window. From then on it is the title picture
 */
import type { SceneCtx } from '../core/scene';
import { params } from '../core/params';
import { store } from '../core/store';

export const PHASES = ['word', 'bend', 'ask', 'open', 'doubt', 'deliver1', 'deliver2', 'deliver3', 'envelope', 'read', 'fold', 'inside', 'walk', 'back', 'still', 'alive', 'window', 'home'] as const;
export type Phase = (typeof PHASES)[number];
export const STAGE_OF: Record<Phase, 'a4s4' | 'a4s4-bend' | 'a4s4-letter' | 'a4s4-home'> = {
  word: 'a4s4', bend: 'a4s4-bend', ask: 'a4s4', open: 'a4s4', doubt: 'a4s4', deliver1: 'a4s4', deliver2: 'a4s4', deliver3: 'a4s4',
  envelope: 'a4s4-letter', read: 'a4s4-letter', fold: 'a4s4-letter', inside: 'a4s4-letter', walk: 'a4s4-letter', back: 'a4s4-letter',
  still: 'a4s4', alive: 'a4s4', window: 'a4s4-home', home: 'a4s4-home',
};
/** Width to height of the letter, and of the sheet on which she writes back: both can become a fox. */
export const SHEET_RATIO = 2.05;
interface Save { v: number; phase: Phase; /** words read, 0..69, in reading order */ words: number; /** she has read it to the end so many times */ times: number; /** she wrote back */ answered: boolean; /** she is reading it again, from the window */ again: boolean }
const init = (): Save => ({ v: 1, phase: 'word', words: 0, times: 0, answered: false, again: false });
export const last = {
  get d(): Save { const d = store.section('a4s4', init); if (!PHASES.includes(d.phase)) d.phase = 'word'; return d; },
  get phase(): Phase { return last.d.phase; },
  set phase(p: Phase) { if (last.d.phase !== p) { last.d.phase = p; store.touch(); } },
  get words(): number { return last.d.words; },
  set words(n: number) { last.d.words = n; store.touch(); },
  touch(): void { store.touch(); },
};
let jumped = false;
/** For tests and films: #at=open begins at that moment, #at=read&words=34 after so many words. Call it first thing in build(). Only once, so that the chapter goes on by itself from there. */
export function jump(mine: string): void { const at = params.get('at') as Phase | null; if (jumped || !at || STAGE_OF[at] !== mine) return; jumped = true; last.phase = at; const n = Number(params.get('words')); if (n > 0) last.words = n; }
/** Is this the stage for where she is? If not (an old save, a jump from the outside), go to the right one. Returns false when it has left. */
export function here(ctx: SceneCtx, mine: string, fresh: Phase): boolean {
  if (STAGE_OF[last.phase] === mine) return true;
  // Opened from the outside while the chapter stands somewhere else: a visit starts this stage from its beginning.
  last.phase = fresh; void ctx; return true;
}
