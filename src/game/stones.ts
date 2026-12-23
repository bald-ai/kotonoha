/**
 * The rules of the sentence stones (docs/acts/act4.md, S1 to S7), without pictures. A stone carries one sentence. Some words are cut in, some are tiles in
 * a recess, one may be a plate that turns over. Recess and tile have shapes, only equal shapes fit, so every finished sentence is grammatical.
 * All stones of a place share one tray.
 *
 *   const b = new Board({ M: ['yama', 'wa', { how: 'hikui' }], L: [{ thing: 'yama' }, 'no', { where: 'ue' }, 'ni', 'tsuki', 'ga', 'aru'] }, ['takai'], save);
 *   b.slot('M', 2)            click a recess: the tile goes into the tray, or trades places with the only other one that fits
 *   b.words('M')              ['yama', 'wa', null]   null = empty: the thing goes back to what it is by itself
 */
import { STELE_TILES } from '../lang';

export type Shape = 'thing' | 'how' | 'where' | 'little' | 'does';
/** 'yama' = cut in · { how: 'hikui' } = a recess with a tile, null = empty · { plate: ['aru', 'iru'] } = turns over */
export type Word = string | { readonly thing: string | null } | { readonly how: string | null } | { readonly where: string | null } | { readonly little: string | null } | { readonly does: string | null } | { readonly plate: readonly [string, string] };
export interface StoneSave { on: Record<string, (string | null)[]>; tray: string[]; flips: Record<string, number> }
export const newStones = (): StoneSave => ({ on: {}, tray: [], flips: {} });
const RECESS: readonly Shape[] = ['thing', 'how', 'where', 'little', 'does'];
const shapeIn = (w: Word): Shape | null => (typeof w === 'string' || 'plate' in w ? null : RECESS.find((s) => s in w)!);
const startOf = (w: Word): string | null => (typeof w === 'string' || 'plate' in w ? null : (w as Record<string, string | null>)[shapeIn(w)!]);
/** Two tiles with the same word are 'chiisai' and 'chiisai#2'. */
export const wordOf = (tile: string): string => tile.split('#')[0];

/** The shape a tile has, from what kind of word it is. */
export function shapeOf(tile: string): Shape {
  const t = STELE_TILES.get(wordOf(tile));
  if (!t) throw new Error(`stones: no word "${tile}" in src/lang/steles.ts`);
  return t.kind === 'noun' ? (t.spot ? 'where' : 'thing') : t.kind === 'adj' ? 'how' : t.kind === 'verb' || t.kind === 'copula' || t.kind === 'like' ? 'does' : 'little';
}
export const textOf = (word: string): string => { const t = STELE_TILES.get(wordOf(word)); if (!t) throw new Error(`stones: no word "${word}"`); return ('kanji' in t && t.kanji) || t.kana; };

export class Board {
  constructor(readonly stones: Readonly<Record<string, readonly Word[]>>, tray: readonly string[], readonly save: StoneSave, private readonly changed: () => void = () => { /* nobody listens */ }) {
    for (const id in stones) if (!save.on[id] || save.on[id].length !== stones[id].length) save.on[id] = stones[id].map(startOf);
    if (!Object.keys(save.flips).length && !save.tray.length) save.tray.push(...tray);
    for (const id in stones) stones[id].forEach((w, i) => { const s = shapeIn(w), t = save.on[id][i]; if (s && t && shapeOf(t) !== s) throw new Error(`stones: ${t} does not fit into recess ${i} of ${id}`); });
  }
  private has(id: string, n: number): Shape | null { return shapeIn(this.stones[id][n]); }
  get tray(): readonly string[] { return this.save.tray; }
  /** Words of the sentence, null where a recess is empty. */
  words(id: string): (string | null)[] { return this.stones[id].map((w, i) => (typeof w === 'string' ? w : 'plate' in w ? w.plate[this.save.flips[`${id}/${i}`] ? 1 : 0] : this.save.on[id][i] ? wordOf(this.save.on[id][i]!) : null)); }
  full(id: string): boolean { return this.words(id).every((w) => w !== null); }
  shape(id: string, n: number): Shape | null { return this.has(id, n); }
  /** Tiles in the tray that fit there. */
  fitting(id: string, n: number): string[] { const s = this.has(id, n); return s ? this.save.tray.filter((t) => shapeOf(t) === s) : []; }

  /** A recess or plate was clicked. Returns true when a sentence changed. 'ask' = several tiles fit, let her choose. */
  slot(id: string, n: number): boolean | 'ask' {
    const w = this.stones[id][n];
    if (typeof w === 'string') return false;
    if ('plate' in w) { const k = `${id}/${n}`; this.save.flips[k] = this.save.flips[k] ? 0 : 1; this.changed(); return true; }
    const now = this.save.on[id][n], fit = this.fitting(id, n);
    if (now === null) { if (!fit.length) return false; if (fit.length > 1) return 'ask'; return this.put(fit[0], id, n); }
    const other = fit.filter((t) => wordOf(t) !== wordOf(now));
    if (other.length === 1 && fit.length === 1) return this.put(other[0], id, n);
    return this.lift(id, n);
  }
  /** Take a tile out, leave the recess empty. */
  lift(id: string, n: number): boolean { const t = this.save.on[id][n]; if (!t) return false; this.save.on[id][n] = null; this.save.tray.push(t); this.changed(); return true; }
  /** Put a tile from the tray into a recess; what was there goes into the tray. Without a place: the first empty one of its shape, else the only one. */
  put(tile: string, id: string, n?: number): boolean {
    const s = shapeOf(tile), k = this.save.tray.indexOf(tile);
    if (k < 0) return false;
    if (n === undefined) { const all = this.stones[id].map((_, i) => i).filter((i) => this.has(id, i) === s); n = all.find((i) => this.save.on[id][i] === null) ?? (all.length === 1 ? all[0] : undefined); }
    if (n === undefined || this.has(id, n) !== s) return false;
    const old = this.save.on[id][n];
    this.save.tray.splice(k, 1); this.save.on[id][n] = tile; if (old) this.save.tray.push(old);
    this.changed();
    return true;
  }
  /** She found a tile. */
  gain(tile: string): boolean { if (this.save.tray.includes(tile) || Object.values(this.save.on).some((l) => l.includes(tile))) return false; this.save.tray.push(tile); this.changed(); return true; }
  /** Everything back to its first place (the wind bell). What she has found stays in the tray. */
  reset(): void {
    const first = new Set<string>();
    const all = [...this.save.tray, ...Object.values(this.save.on).flat().filter((t): t is string => t !== null)];
    for (const id in this.stones) this.save.on[id] = this.stones[id].map((w) => { const t = startOf(w); if (t) first.add(t); return t; });
    this.save.tray.length = 0; for (const t of all) if (!first.has(t)) this.save.tray.push(t);
    for (const k in this.save.flips) this.save.flips[k] = 0;
    this.changed();
  }
}
