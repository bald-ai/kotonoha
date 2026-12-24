/** What she has printed so far, and which sheets she has the words for. Saved are only the blocks that lie on every field, never a picture. */
import { store } from '../../core/store';
import type { GamePort } from '../../game/ports';
import { knows } from '../learn';
import type { BlockId } from './blocks';
import type { Sheet } from './engine';
import { SHEETS } from './sheets';

export type On = Record<string, BlockId[]>;
interface Memory { /** The sheet on the table: field -> blocks. */ table: Record<string, On>; /** Sealed prints. */ hung: Record<string, On>; /** Sheets she has opened. */ seen: string[] }
const memory = (): Memory => store.section('prints', (): Memory => ({ table: {}, hung: {}, seen: [] }));

/** Every sheet lies there as soon as she can read all of it. (One by one: a place may be passed by, and one missing word must never hold back the rest.) */
export const ready = (game: GamePort): Sheet[] => SHEETS.filter((s) => s.needs.every((n) => (n === '!done' ? game.climb() === 'done' : knows(game, n))));
export const more = (game: GamePort): boolean => ready(game).length < SHEETS.length;
export const table = (id: string): On => (memory().table[id] ??= {});
export const hung = (id: string): On | null => memory().hung[id] ?? null;
export const fresh = (id: string): boolean => !memory().seen.includes(id);
export function see(id: string): void { if (fresh(id)) { memory().seen.push(id); store.touch(); } }
export function press(id: string, field: string, block: BlockId): void { const t = table(id); (t[field] ??= []).push(block); store.touch(); }
export function wipe(id: string, field: string): void { delete table(id)[field]; store.touch(); }
export function seal(id: string): void { const m = memory(); m.hung[id] = JSON.parse(JSON.stringify(m.table[id] ?? {})) as On; store.touch(); }
/** A new sheet from the same black lines. The sealed one keeps hanging until she seals another. */
export function again(id: string): void { memory().table[id] = {}; store.touch(); }
