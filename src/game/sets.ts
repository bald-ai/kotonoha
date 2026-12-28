/**
 * The rules of "hang a word", without pictures. A set is a handful of tags. Every leaf is answered as soon as it hangs:
 *
 *   put(tag, leaf)      it hangs there now
 *   answer(tag)         right: it stays for good, nobody takes it down any more. Wrong: a miss, and the caller sends it home
 *   complete            every tag has its right leaf: the finale, then told()
 *
 * Some places read their own sets as a whole (a switch that is thrown in the lantern town, the raft): judge(). Then she puts, moves and takes back as often
 * as she likes, all tags filled → all right, or not all right and nothing is said; from the third miss on the first wrong leaf falls down, as help.
 * Leaves have ids. A loose leaf hangs in one place at a time. Leaves of signs she already knows never run out: their id starts with '*'.
 */
export interface SetTag { readonly id: string; /** Any of these is right. */ readonly is: readonly string[] }
export interface SetSave {
  on: Record<string, string>; misses: number; done: boolean;
  /** How many answers she has had, for the ledger. */
  tries: number;
  /** The arrangement it read last, so that a reload neither forgets to read a full set nor reads the same one twice. */
  last?: string;
  /** The words have been given back to the end. A reload in the middle of that shows it again. */
  told?: boolean;
  /** Tags whose word she has been given back, one by one. */
  gave?: string[];
}
export const newSet = (): SetSave => ({ on: {}, misses: 0, done: false, tries: 0 });
export type Verdict = { readonly right: true } | { readonly right: false; readonly misses: number; /** tag whose leaf falls, from the third miss on */ readonly drop: string | null };
export const HELP_FROM = 3;
export const endless = (leaf: string): boolean => leaf.startsWith('*');

export class WordSet {
  constructor(readonly tags: readonly SetTag[], private readonly glyphOf: (leaf: string) => string, readonly save: SetSave, private readonly changed: () => void = () => { /* nobody listens */ }) {
    // A place may have been redesigned since the save was made: forget leaves on tags that are gone.
    for (const t in save.on) if (!tags.some((x) => x.id === t)) delete save.on[t];
    if (save.done && !save.told) { save.done = false; delete save.last; }
  }
  leafOn(tag: string): string | null { return this.save.on[tag] ?? null; }
  tagOf(leaf: string): string | null { for (const t in this.save.on) if (this.save.on[t] === leaf) return t; return null; }
  get full(): boolean { return this.tags.every((t) => this.save.on[t.id] !== undefined); }
  get done(): boolean { return this.save.done; }
  isRight(tag: string): boolean { const t = this.tags.find((x) => x.id === tag), l = this.save.on[tag]; return !!t && l !== undefined && t.is.includes(this.glyphOf(l)); }
  /** Hang a leaf. from = the tag it was on until now, out = the leaf that had to go back into the bag. */
  put(tag: string, leaf: string): { from: string | null; out: string | null } {
    const on = this.save.on;
    if (this.done || on[tag] === leaf) return { from: null, out: null };
    const was = endless(leaf) ? null : this.tagOf(leaf), from = was && this.each && this.isRight(was) ? null : was, out = on[tag] ?? null; // (a leaf that is right stays: she uses another one like it)
    if (from) delete on[from];
    on[tag] = leaf;
    this.changed();
    return { from, out };
  }
  /** Every leaf is answered by itself (hang.ts). */
  each = false;
  /** One leaf is answered. Right: it stays. */
  answer(tag: string): boolean { const s = this.save, ok = this.isRight(tag); s.tries++; if (!ok) s.misses++; this.changed(); return ok; }
  /** Every tag has its right leaf. */
  get complete(): boolean { return this.tags.every((t) => this.isRight(t.id)); }
  /** The last one was right: what follows is the finale. */
  finish(): void { this.save.done = true; this.changed(); }
  /** She has been given this word back. */
  gave(tag: string): void { const g = (this.save.gave ??= []); if (!g.includes(tag)) { g.push(tag); this.changed(); } }
  hasGiven(tag: string): boolean { return this.save.gave?.includes(tag) ?? false; }
  /** Take a leaf down. */
  take(tag: string): string | null {
    const l = this.save.on[tag];
    if (this.done || l === undefined || (this.each && this.isRight(tag))) return null;
    delete this.save.on[tag]; this.changed();
    return l;
  }
  private get now(): string { return this.tags.map((t) => this.save.on[t.id] ?? '').join('|'); }
  /** Full, and nobody has read it like this yet. */
  get unread(): boolean { return !this.done && this.full && this.save.last !== this.now; }
  /** Everything that belongs to the right answer has happened. */
  told(): void { this.save.told = true; this.changed(); }
  judge(): Verdict {
    const s = this.save;
    s.tries++; s.last = this.now;
    if (this.tags.every((t) => this.isRight(t.id))) { s.done = true; this.changed(); return { right: true }; }
    s.misses++; this.changed();
    return { right: false, misses: s.misses, drop: s.misses >= HELP_FROM ? this.firstWrong() : null };
  }
  firstWrong(): string | null { for (const t of this.tags) if (this.save.on[t.id] !== undefined && !this.isRight(t.id)) return t.id; return null; }
  /** Next tag that still needs its right leaf, for the fox. */
  firstOpen(): string | null { for (const t of this.tags) if (!this.isRight(t.id)) return t.id; return null; }
}

/**
 * How many times must a machine ask the wind that understands nothing, but remembers everything? It keeps every arrangement that is still
 * possible after all answers so far and picks one of them blindly. Thinking must beat this by far (GATE B5: 3 times).
 */
export function guessTries(tags: readonly SetTag[], leaves: readonly string[], runs = 400, rand: () => number = Math.random): number {
  const n = tags.length;
  let all: number[][] = [[]];
  for (let i = 0; i < n; i++) { const next: number[][] = []; for (const a of all) for (let k = 0; k < leaves.length; k++) if (!a.includes(k)) next.push([...a, k]); all = next; if (all.length > 60000) throw new Error('guessTries: set too large'); }
  const ok = (a: readonly number[], i: number) => tags[i].is.includes(leaves[a[i]]);
  let sum = 0;
  for (let r = 0; r < runs; r++) {
    let left = all, tries = 0;
    for (;;) {
      const a = left[Math.floor(rand() * left.length)];
      tries++;
      let wrong = -1; for (let i = 0; i < n; i++) if (!ok(a, i)) { wrong = i; break; }
      if (wrong < 0) break;
      const w = wrong;
      // From the third miss on it learns: everything before the fallen leaf is right, this one is wrong here.
      left = tries >= HELP_FROM ? left.filter((b) => b[w] !== a[w] && b.slice(0, w).every((x, i) => leaves[x] === leaves[a[i]])) : left.filter((b) => b.some((x, i) => leaves[x] !== leaves[a[i]]));
    }
    sum += tries;
  }
  return sum / runs;
}
