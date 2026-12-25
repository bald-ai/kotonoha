/**
 * Hide and seek without end: what stands in the clearing in round n, and who of them is somebody else. Pure, no pictures. Tested in test/a2d.test.mjs.
 *
 *   round(1, seed)  →  { kind: 'ta', things: [{ id: 'jar', says: 'つたぼ', false: true }, { id: 'cat', says: 'ねこ', false: false }, …] }
 *
 *   1 2   a た too many       3   the right word on the wrong thing       4   every name is right; a note says where they are: かめの した
 *   5     two drops too many, or missing                from 6   everything together. After six rounds all twenty have been found
 *
 * One rule keeps it fair for somebody who only knows what she has seen here: a wrong name is only ever hung on a thing whose right name has stood in front of her before.
 */
import { HIDEOUTS, mayWear, type Hideout, type Spot } from '../lang/bamboo';

export type Trick = 'ta' | 'wrong' | 'drops' | 'note';
export interface Standing { readonly id: string; readonly kana: string; /** what hangs on it */ readonly says: string; /** how he gives himself away; null = it is what it says */ readonly trick: Trick | null; /** for notes: かめの した */ readonly note?: string }
export interface Round { readonly n: number; readonly kind: Trick | 'all'; readonly things: readonly Standing[]; /** in the order in which the notes appear */ readonly notes: readonly string[] }

/** Things there is a paper model for (src/game/pool/models). Not the cloud: on a stump it is a heap of eggs, and たまご may have a た. Not the cow, whose second horn is loose. */
export const STANDING: readonly string[] = ['turtle', 'umbrella', 'box', 'chair', 'boat', 'house', 'castle', 'key', 'sieve', 'shoes', 'book', 'clock', 'spring', 'kimono', 'tea', 'riceball', 'persimmon', 'chestnut', 'peach', 'pear', 'mandarin', 'strawberry', 'mushroom', 'rose', 'moon', 'star', 'cat', 'dog', 'monkey', 'horse', 'bear', 'deer', 'rabbit', 'crocodile', 'snake', 'chick'];
/** The first four rounds only have things that everybody can name at a glance, and none with a face: eyes that look at you mean nothing here. */
const EASY = new Set(['turtle', 'umbrella', 'box', 'boat', 'house', 'castle', 'star', 'cat', 'dog', 'horse', 'persimmon', 'chestnut', 'crocodile', 'shoes', 'book', 'peach', 'rabbit', 'key']);
/** How many strangers may stand among them later on. */
const NEW = 3;
export const COUNT = 12;

export function dice(seed: number): () => number { let s = (seed * 2654435761) >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const shuffled = <T>(l: readonly T[], r: () => number): T[] => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const falseIn = (n: number): number => [2, 3, 3, 4, 3][n - 1] ?? 5;
export const kindOf = (n: number): Round['kind'] => (['ta', 'ta', 'wrong', 'note', 'drops'] as const)[n - 1] ?? 'all';

/** last: what stood there the last time. seen: whose right name she has had before her eyes. */
export function round(n: number, seed: number, last: readonly string[] = [], seen: ReadonlySet<string> = new Set()): Round {
  const r = dice(seed * 31 + n * 7 + 1), kind = kindOf(n), pool = HIDEOUTS.filter((h) => STANDING.includes(h.id) && (n > 4 || EASY.has(h.id))), picked: Hideout[] = [];
  const known = (h: Hideout): boolean => seen.has(h.id) || EASY.has(h.id), some = (f: (h: Hideout) => boolean): Hideout[] => shuffled(pool.filter(f), r), fresh = (h: Hideout): boolean => !last.includes(h.id);
  const strangers = some((h) => !known(h)), all = [...some((h) => known(h) && fresh(h)), ...some((h) => known(h) && !fresh(h))]; if (strangers.length) all.splice(COUNT - NEW, 0, ...strangers.slice(0, NEW)); all.push(...strangers.slice(NEW));
  const want = falseIn(n), tricks: Trick[] = kind === 'all' ? shuffled<Trick>(['note', 'note', 'ta', 'wrong', 'drops'], r) : Array.from({ length: want }, () => kind), who = new Map<string, Trick>();
  const fits = (h: Hideout, t: Trick): boolean => (t === 'ta' ? h.kana.length < 4 : t === 'note' ? h.spots.length > 0 : seen.has(h.id) && (t === 'wrong' || h.drops !== undefined));
  for (const t of tricks) { const h = all.find((x) => !who.has(x.id) && fits(x, t)) ?? all.find((x) => !who.has(x.id) && known(x) && (t !== 'drops' || x.drops !== undefined)); if (h) { who.set(h.id, t); picked.push(h); } }
  for (const h of all) { if (picked.length >= COUNT) break; if (!who.has(h.id)) picked.push(h); }
  const notes: string[] = [], out = shuffled(picked, r).map((h): Standing => {
    const t = who.get(h.id) ?? null; let says = h.kana, note: string | undefined;
    // a borrowed name is one she knows, too, and its owner is not there
    if (t === 'ta') says = h.ta[r() < 0.6 ? 0 : 1]; else if (t === 'drops') says = h.drops!; else if (t === 'wrong') { const l = shuffled(pool.filter((x) => mayWear(x.kana, h) && !picked.includes(x)), r); says = (l.find((x) => seen.has(x.id)) ?? l[0] ?? pool.find((x) => mayWear(x.kana, h))!).kana; } else if (t === 'note') { const s: Spot = h.spots[Math.floor(r() * h.spots.length)]; note = `${h.kana}の ${s}`; notes.push(note); }
    return { id: h.id, kana: h.kana, says, trick: t, ...(note ? { note } : {}) };
  });
  return { n, kind, things: out, notes: shuffled(notes, r) };
}
/** Whom she may be asked about from now on: everybody who stood there under his own name. */
export const honest = (r: Round): string[] => r.things.filter((t) => t.says === t.kana).map((t) => t.id);
