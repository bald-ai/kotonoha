/**
 * What happened at each puzzle: seconds, tries, help. Together with the `about` that a scene gives its puzzles this is the puzzle ledger of docs/GATE.md §5.
 * Seconds count only while the puzzle was the one she was working on and the game was running.
 */
import type { Store } from '../core/store';

/** One line per puzzle, for the ledger. Write it next to the puzzle: g.set({ …, about: { … } }). */
export interface About {
  /** look · hang · put · join · write · spell · say · change · … */
  verb: string;
  /** What she has to put together. */
  needs: string;
  /** What the kanji does in it. Leave it out only if the puzzle would exist without kanji. */
  kanji?: string;
  /** The funny wrong answer. */
  funny?: string;
}
interface Rec { /** seconds */ s: number; /** hint steps taken */ h: number; /** 1 = solved */ d?: 1 }
interface Save { v: number; s: number; p: Record<string, Rec> }
const init = (): Save => ({ v: 1, s: 0, p: {} });
export interface PuzzleRow { id: string; about: About | null; seconds: number; hints: number; solved: boolean; tries: number | null; tags: { id: string; is: readonly string[] }[] | null }

export class Diary {
  private readonly known = new Map<string, { about: About | null; tries: () => number | null; tags: PuzzleRow['tags'] }>();
  constructor(private readonly store: Pick<Store, 'section' | 'touch'>) {}
  private get d(): Save { return this.store.section('diary', init); }
  /** A scene has this puzzle. */
  register(id: string, about: About | null, tries: () => number | null = () => null, tags: PuzzleRow['tags'] = null): void { this.known.set(id, { about, tries, tags }); }
  /** The place is over: keep the numbers, let go of the puzzles (they would hold the whole place in memory). */
  close(): void { for (const k of this.known.values()) { const n = k.tries(); k.tries = () => n; } }
  /** dt seconds of play, at this puzzle (null = none open). */
  spend(id: string | null, dt: number): void { const d = this.d; d.s += dt; if (id) (d.p[id] ??= { s: 0, h: 0 }).s += dt; }
  hint(id: string): void { const r = (this.d.p[id] ??= { s: 0, h: 0 }); r.h++; this.store.touch(); }
  solved(id: string): void { const r = (this.d.p[id] ??= { s: 0, h: 0 }); if (!r.d) { r.d = 1; this.store.touch(); } }
  /** Whole time played, in seconds. */
  get seconds(): number { return Math.round(this.d.s); }
  rows(): PuzzleRow[] {
    const p = this.d.p, ids = [...new Set([...this.known.keys(), ...Object.keys(p)])];
    return ids.map((id) => { const k = this.known.get(id), r = p[id]; return { id, about: k?.about ?? null, seconds: Math.round(r?.s ?? 0), hints: r?.h ?? 0, solved: !!r?.d, tries: k?.tries() ?? null, tags: k?.tags ?? null }; });
  }
}
