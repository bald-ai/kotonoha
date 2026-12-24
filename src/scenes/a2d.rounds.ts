/**
 * Hide and seek without end: what stands in the clearing in round n, and who of them is somebody else. Pure, no pictures. Tested in test/a2d.test.mjs.
 *
 *   round(1, seed)  →  { kind: 'ta', things: [{ id: 'jar', says: 'つたぼ', false: true }, { id: 'cat', says: 'ねこ', false: false }, …] }
 *
 *   1 2   a た too many          3 4   the right word on the wrong thing          5 6   two drops too many, or missing
 *   7 8   every name is right; a note says where they are: かめの した             from 9   everything together
 */
import { HIDEOUTS, mayWear, type Hideout, type Spot } from '../lang/bamboo';

export type Trick = 'ta' | 'wrong' | 'drops' | 'note';
export interface Standing { readonly id: string; readonly kana: string; /** what hangs on it */ readonly says: string; /** how he gives himself away; null = it is what it says */ readonly trick: Trick | null; /** for notes: かめの した */ readonly note?: string }
export interface Round { readonly n: number; readonly kind: Trick | 'all'; readonly things: readonly Standing[]; /** in the order in which the notes appear */ readonly notes: readonly string[] }

/** Things there is a paper model for (src/game/pool/models). */
export const STANDING: readonly string[] = ['turtle', 'umbrella', 'box', 'chair', 'boat', 'house', 'castle', 'key', 'sieve', 'shoes', 'book', 'clock', 'spring', 'kimono', 'tea', 'riceball', 'persimmon', 'chestnut', 'peach', 'pear', 'mandarin', 'strawberry', 'mushroom', 'rose', 'moon', 'star', 'cloud', 'cat', 'dog', 'monkey', 'horse', 'cow', 'bear', 'deer', 'rabbit', 'crocodile', 'snake', 'chick'];
/** The first evenings only have words of two sounds that she has met on the way. */
const EASY = new Set(['turtle', 'umbrella', 'box', 'boat', 'house', 'moon', 'star', 'cat', 'dog', 'mushroom', 'persimmon', 'crocodile', 'shoes', 'book', 'chair', 'peach', 'cloud', 'rabbit', 'key']);
export const COUNT = 12;

export function dice(seed: number): () => number { let s = (seed * 2654435761) >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const shuffled = <T>(l: readonly T[], r: () => number): T[] => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const falseIn = (n: number): number => (n <= 2 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : 5);
export const kindOf = (n: number): Round['kind'] => (n <= 2 ? 'ta' : n <= 4 ? 'wrong' : n <= 6 ? 'drops' : n <= 8 ? 'note' : 'all');

export function round(n: number, seed: number, last: readonly string[] = []): Round {
  const r = dice(seed * 31 + n * 7 + 1), kind = kindOf(n), pool = HIDEOUTS.filter((h) => STANDING.includes(h.id) && (n > 3 || EASY.has(h.id))), fresh = shuffled(pool.filter((h) => !last.includes(h.id)), r), old = shuffled(pool.filter((h) => last.includes(h.id)), r), picked: Hideout[] = [];
  const want = falseIn(n), tricks: Trick[] = kind === 'all' ? shuffled<Trick>(['ta', 'wrong', 'drops', 'ta', 'drops', 'wrong'], r).slice(0, want) : Array.from({ length: want }, () => kind);
  const fits = (h: Hideout, t: Trick): boolean => (t === 'drops' ? h.drops !== undefined : t === 'note' ? h.spots.length > 0 : true), who = new Map<string, Trick>(), all = [...fresh, ...old];
  for (const t of tricks) { const h = all.find((x) => !who.has(x.id) && fits(x, t)); if (h) { who.set(h.id, t); picked.push(h); } }
  for (const h of all) { if (picked.length >= COUNT) break; if (!who.has(h.id) && !(kind === 'note' && picked.filter((x) => !who.has(x.id)).length >= COUNT - want)) picked.push(h); }
  const notes: string[] = [], out = shuffled(picked, r).map((h): Standing => {
    const t = who.get(h.id) ?? null; let says = h.kana, note: string | undefined;
    if (t === 'ta') says = h.ta[r() < 0.6 ? 0 : 1]; else if (t === 'drops') says = h.drops!; else if (t === 'wrong') { const l = shuffled(pool.filter((x) => mayWear(x.kana, h) && !picked.includes(x)), r); says = (l[0] ?? pool.find((x) => mayWear(x.kana, h))!).kana; } else if (t === 'note') { const s: Spot = h.spots[Math.floor(r() * h.spots.length)]; note = `${h.kana}の ${s}`; notes.push(note); }
    return { id: h.id, kana: h.kana, says, trick: t, ...(note ? { note } : {}) };
  });
  return { n, kind, things: out, notes: shuffled(notes, r) };
}
