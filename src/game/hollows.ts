/**
 * The rules of joining signs, without pictures. A hollow is a place that takes a sign: half of an inkstone, the opening of the Great Gate,
 * a socket on a machine. Hollows act at once: whatever real character the pieces make, the world shows it. Only real ones exist (src/lang fuse()).
 *
 *   const h = new Hollows({ slots: 2 }, save);              // an inkstone: 木 | 木
 *   const g = new Hollows({ slots: 1, fixed: ['門'] }, save); // the gate is the outer part, she puts something inside
 *   h.put(0, '日'); h.put(1, '月'); h.result()              // { char: '明', … }
 */
import { fuse, fusionsUsing, type Fusion, type Layout } from '../lang';

export interface HollowRule {
  readonly slots: number;
  /** Parts that are there already and can't be taken out. They come first: ['門']. */
  readonly fixed?: readonly string[];
  /** Only this arrangement counts, e.g. 'tb' when the slots stand on top of each other (杲 and 杳 differ only in that). */
  readonly layout?: Layout;
  /** Signs that do something here without joining anything: a lamp socket that takes 火. */
  readonly alone?: readonly string[];
}
export interface HollowSave { in: (string | null)[]; /** every character ever made here, in order */ made: string[] }
export const newHollow = (slots: number): HollowSave => ({ in: new Array<string | null>(slots).fill(null), made: [] });
export interface Made { readonly char: string; readonly parts: readonly string[]; readonly layout: Layout; readonly first: boolean }

export class Hollows {
  constructor(readonly rule: HollowRule, readonly save: HollowSave, private readonly changed: () => void = () => { /* nobody listens */ }) {
    while (save.in.length < rule.slots) save.in.push(null);
    save.in.length = rule.slots;
  }
  get empty(): boolean { return this.save.in.every((x) => x === null); }
  get full(): boolean { return this.save.in.every((x) => x !== null); }
  get parts(): string[] { return [...(this.rule.fixed ?? []), ...this.save.in.filter((x): x is string => x !== null)]; }
  put(slot: number, sign: string): string | null { const old = this.save.in[slot]; this.save.in[slot] = sign; this.changed(); return old; }
  take(slot: number): string | null { const old = this.save.in[slot]; if (old !== null) { this.save.in[slot] = null; this.changed(); } return old; }
  clear(): void { this.save.in.fill(null); this.changed(); }
  /** What the pieces make right now, or null. Looks only: call made() when the world has shown it. */
  result(): Made | null {
    const { rule, save } = this, p = this.parts;
    if (rule.alone && save.in.length === 1 && save.in[0] !== null && rule.alone.includes(save.in[0])) return { char: save.in[0], parts: p, layout: 'single', first: !save.made.includes(save.in[0]) };
    const f = p.length > 1 ? find(p, rule.layout) : undefined;
    return f ? { char: f.result, parts: p, layout: f.layout, first: !save.made.includes(f.result) } : null;
  }
  made(char: string): void { if (!this.save.made.includes(char)) { this.save.made.push(char); this.changed(); } }
  /** Could one more piece still make something? If not, the pieces may as well drift apart. */
  get promising(): boolean { return !this.full && fusionsUsing(this.parts).some((f) => f.parts.length > this.parts.length && (!this.rule.layout || f.layout === this.rule.layout)); }
}
/** fuse(), but a wrong arrangement doesn't count when the hollow has one. */
function find(parts: readonly string[], layout?: Layout): Fusion | undefined {
  const f = fuse(parts, layout);
  return f && (layout === undefined || f.layout === layout) ? f : undefined;
}
