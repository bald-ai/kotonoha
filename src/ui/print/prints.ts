/** What she has printed so far, and which sheets she has the words for. Saved are only the blocks that lie on every field, never a picture. */
import { store } from '../../core/store';
import type { GamePort } from '../../game/ports';
import { knows } from '../learn';
import type { BlockId } from './blocks';
import type { Field, Sheet } from './engine';
import { SHEETS } from './sheets';

export type On = Record<string, BlockId[]>;
interface Memory { /** The sheet on the table: field -> blocks. */ table: Record<string, On>; /** Sealed prints: the one that hangs large. */ hung: Record<string, On>; /** … and the others of the same lines, small below it, oldest first. */ small: Record<string, On[]>; /** Sheets she has opened. */ seen: string[]; /** How often each was pulled anew. */ pull: Record<string, number>; /** Everything she has read on a sealed print: 'morning かわ'. */ read: string[] }
const memory = (): Memory => store.section('prints', (): Memory => ({ table: {}, hung: {}, small: {}, seen: [], pull: {}, read: [] }));

/** Every sheet lies there as soon as she can read all of it. (One by one: a place may be passed by, and one missing word must never hold back the rest.) */
export const ready = (game: GamePort): Sheet[] => SHEETS.filter((s) => s.needs.every((n) => (n === '!done' ? game.climb() === 'done' : knows(game, n))));
export const more = (game: GamePort): boolean => ready(game).length < SHEETS.length;
export const table = (id: string): On => (memory().table[id] ??= {});
export const hung = (id: string): On | null => memory().hung[id] ?? null;
export const fresh = (id: string): boolean => !memory().seen.includes(id);
export function see(id: string): void { if (fresh(id)) { memory().seen.push(id); store.touch(); } }
export function press(id: string, field: string, block: BlockId): void { const t = table(id); (t[field] ??= []).push(block); store.touch(); }
export function wipe(id: string, field: string): void { delete table(id)[field]; store.touch(); }
/**
 * Every sheet has only one set of black lines, but the artist can write on it as he likes: 川, かわ, カワ. The first pull is as it stands in the sheet; with every new
 * one each field takes the next way of writing that she can read by now.
 */
const faces = (game: GamePort, f: Field): string[] => [f.sign, ...(f.also ?? []).filter((t) => knows(game, t) || (game.lookup(t) !== null && [...t].every((c) => knows(game, c))))]; // (known, or met before and written in sounds she has)
export function written(game: GamePort, s: Sheet): Sheet { const n = memory().pull[s.id] ?? 0; return n ? { ...s, fields: s.fields.map((f) => { const all = faces(game, f), sign = all[n % all.length], k = [...sign].length; return sign === f.sign ? f : { ...f, sign, size: (f.size ?? 54) * (k > 2 ? 0.7 : k > 1 ? 0.8 : 1) }; }) } : s; }
/** There is a way of writing on it that she can read and has not printed yet. */
export const other = (game: GamePort, s: Sheet): boolean => s.fields.some((f) => faces(game, f).some((t) => !memory().read.includes(`${s.id} ${t}`)));
const same = (a: On | undefined, b: On | undefined): boolean => { const k = (o: On = {}): string => JSON.stringify(Object.entries(o).map(([f, l]) => [f, [...l].sort()]).sort()); return k(a) === k(b); }, copy = (o: On | undefined): On => JSON.parse(JSON.stringify(o ?? {})) as On;
/** What she has sealed stays: a print that looks different moves below the new one (the four latest). */
export const small = (id: string): readonly On[] => memory().small[id] ?? [];
/** Takes a small one up and hangs it large. */
export function front(id: string, i: number): void { const m = memory(), l = m.small[id] ?? [], on = l[i]; if (!on) return; l[i] = m.hung[id]!; m.hung[id] = on; m.table[id] = copy(on); store.touch(); }
export function seal(s: Sheet): void { const m = memory(), now = copy(m.table[s.id]), was = m.hung[s.id]; const l = (m.small[s.id] ?? []).filter((o) => !same(o, now)); if (was && !same(was, now)) l.push(was); m.small[s.id] = l.slice(-4); m.hung[s.id] = now; for (const f of s.fields) { const k = `${s.id} ${f.sign}`; if (!m.read.includes(k)) m.read.push(k); } store.touch(); }
/** A new sheet from the same black lines. The sealed one keeps hanging until she seals another. */
export function again(id: string): void { const m = memory(); m.table[id] = {}; m.pull[id] = (m.pull[id] ?? 0) + 1; store.touch(); }
