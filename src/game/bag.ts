/**
 * The bag: what she carries. Pure logic, saved in the engine's store.
 *
 * A LEAF is a sign. It is never used up: hanging, planting and joining use copies, and she keeps it for the whole climb. Its id is the sign itself.
 * A THING exists once (a season leaf, a parcel, a bowl of soup): while it hangs or lies somewhere it is not in the bag. `here: true` things stay
 * behind when she leaves the place.
 */
import type { SceneId } from '../lang/types';
import type { Store } from '../core/store';
import { scriptOfText } from './dict';
import type { LeafView } from './ports';

export interface Item {
  readonly id: string;
  readonly kind?: 'leaf' | 'lamp' | 'tile' | 'thing';
  readonly glyph?: string;
  readonly pic?: string;
  readonly label?: string;
  /** Exists only once. Default: true for things without a glyph, false for leaves. */
  readonly once?: boolean;
  /** Belongs to the place where it was found and stays there. */
  readonly here?: boolean;
}
export interface Rec { i: string; k?: Item['kind']; g?: string; p?: string; l?: string; o?: 1; h?: 1; at: SceneId; n?: 1; on?: string }
interface Save { v: number; items: Rec[] }
const init = (): Save => ({ v: 1, items: [] });

export class Bag {
  constructor(private readonly store: Pick<Store, 'section' | 'touch'>, private readonly changed: () => void = () => { /* nobody listens */ }) {}
  private get list(): Rec[] { return this.store.section('bag', init).items; }
  private touch(): void { this.store.touch(); this.changed(); }
  private rec(id: string): Rec | undefined { const l = this.list; for (let k = 0; k < l.length; k++) if (l[k].i === id) return l[k]; return undefined; } // asked every frame

  /** '川' for a leaf, or a described item. Returns false when she has it already. */
  add(item: string | Item, place: SceneId): boolean {
    const it: Item = typeof item === 'string' ? { id: item, glyph: item } : item;
    if (this.rec(it.id)) return false;
    const r: Rec = { i: it.id, at: place, n: 1 };
    if (it.kind) r.k = it.kind;
    if (it.glyph) r.g = it.glyph;
    if (it.pic) r.p = it.pic;
    if (it.label) r.l = it.label;
    if (it.once ?? !it.glyph) r.o = 1;
    if (it.here) r.h = 1;
    this.list.push(r); this.touch();
    return true;
  }
  remove(id: string): void { const l = this.list, i = l.findIndex((r) => r.i === id); if (i >= 0) { l.splice(i, 1); this.touch(); } }
  has(id: string): boolean { return !!this.rec(id); }
  /** The sign on it, '' for plain things. */
  glyph(id: string): string { return this.rec(id)?.g ?? ''; }
  isOnce(id: string): boolean { return !!this.rec(id)?.o; }
  /** A thing that exists once lies somewhere now (null = back in the bag). Leaves don't care. */
  lay(id: string, spot: string | null): void { const r = this.rec(id); if (!r?.o || r.on === (spot ?? undefined)) return; if (spot) r.on = spot; else delete r.on; this.touch(); }
  /** She has looked at it. */
  look(id: string): void { const r = this.rec(id); if (r?.n) { delete r.n; this.touch(); } }
  /** Leaving a place: its own things stay there. Returns them: whoever only goes to see another place finds them again when she comes back (bring). */
  leave(place: SceneId): readonly Rec[] { const l = this.list, own = l.filter((r) => r.h && r.at === place); if (own.length) { const keep = l.filter((r) => !own.includes(r)); l.length = 0; l.push(...keep); this.touch(); } return own; }
  /** Back in the place where they belong: what leave() has kept there. */
  bring(things: readonly Rec[]): void { const l = this.list, more = things.filter((r) => !this.rec(r.i)); if (more.length) { l.push(...more); this.touch(); } }

  /** The same leaves in the order in which she found them. */
  order(l: readonly LeafView[]): LeafView[] { const at = new Map(this.list.map((r, i) => [r.i, i])); return [...l].sort((a, b) => (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0)); }
  /**
   * What she can choose from right now, in the order she found it. `on` tells where a sign hangs at the moment, `known` whether the wind has agreed.
   * only: ids or signs this puzzle takes (a recess that only takes seasons). Things that lie somewhere are left out unless they lie on `at`.
   */
  view(place: SceneId, on: (id: string) => string | undefined, known: (glyph: string) => boolean, o: { only?: readonly string[]; at?: string } = {}): LeafView[] {
    const out: LeafView[] = [];
    for (const r of this.list) {
      if (o.only && !o.only.includes(r.i) && !(r.g && o.only.includes(r.g))) continue;
      if (r.o && r.on && r.on !== o.at) continue;
      const g = r.g ?? '', where = r.o ? r.on : on(r.i);
      out.push({ id: r.i, kind: r.k ?? (g ? 'leaf' : 'thing'), glyph: g, script: scriptOfText(g), ...(r.p ? { pic: r.p } : {}), ...(r.l ? { label: r.l } : {}), ...(r.at === place || (g && !known(g)) ? { here: true } : {}), ...(r.at === place ? { found: true } : {}), ...(r.n ? { isNew: true } : {}), ...(where ? { on: where } : {}) });
    }
    return out;
  }
  get size(): number { return this.list.length; }
}
