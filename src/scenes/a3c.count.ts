/**
 * a3c: how one counts, and what that does. Pure numbers, no picture: test/a3c.test.mjs reads it.
 *
 * Six stamps to begin with, four more come down the chute. Everything fits everywhere: 枚 makes flat, 本 long, 羽 gives wings, 杯 fills a cup, 匹 makes a small
 * animal, 人 a person; 台 a machine, 冊 a book, 足 a pair, 頭 something enormous. What is right is another matter (src/lang/counting.ts), and only the chute asks.
 */
import { COUNTERS, countsRight, LOST_THINGS, type LostThing } from '../lang/counting';

export const FIRST = ['枚', '本', '羽', '杯', '匹', '人'] as const;
export const LATER = ['台', '冊', '足', '頭'] as const;
export type Stamp = (typeof FIRST)[number] | (typeof LATER)[number];
export const isStamp = (s: string): s is Stamp => (FIRST as readonly string[]).includes(s) || (LATER as readonly string[]).includes(s);
/** What the stamps mean in this office, short enough for a leaf. (The first meaning of 本 is "root, origin": in front of a cat of five metres that explains nothing.) */
export const MEANS: Readonly<Record<string, string>> = { 枚: 'flat things', 本: 'long things', 羽: 'birds', 杯: 'cupfuls', 匹: 'small animals', 台: 'machines', 冊: 'books', 足: 'pairs of shoes', 頭: 'big animals' };
/** What Beru calls out: ids of src/lang/lines.ts. */
export const CALL: Readonly<Record<Stamp, string>> = { 枚: 'd3c.mai', 本: 'd3c.hon', 羽: 'd3c.wa', 杯: 'd3c.hai', 匹: 'd3c.hiki', 人: 'd3c.one', 台: 'd3c.dai', 冊: 'd3c.satsu', 足: 'd3c.soku', 頭: 'd3c.tou' };

/** What a thing is right now, as numbers for the shader (a3c.shapes.ts). Everything 0 = as it was. */
export interface Form {
  /** 0..1 pressed flat like paper · 0..1 pulled long (a3c.shapes.ts knows how many metres there is room for) · 0..1 poured into a cup · 0..1 opened like a book */
  flat: number; long: number; cup: number; book: number;
  /** size */ size: number;
  /** what is stuck to it: 0..1 each */ wings: number; paws: number; legs: number; wheels: number; twin: number;
}
export const PLAIN: Readonly<Form> = { flat: 0, long: 0, cup: 0, book: 0, size: 1, wings: 0, paws: 0, legs: 0, wheels: 0, twin: 0 };
const F = (o: Partial<Form>): Readonly<Form> => ({ ...PLAIN, ...o });
export const RULE: Readonly<Record<Stamp, Readonly<Form>>> = {
  枚: F({ flat: 1 }), 本: F({ long: 1, size: 0.86 }), 羽: F({ wings: 1, size: 0.8 }), 杯: F({ cup: 1, size: 0.86 }), 匹: F({ paws: 1, size: 0.66 }), 人: F({ legs: 1, size: 0.72 }),
  台: F({ wheels: 1, size: 0.9 }), 冊: F({ book: 1, size: 0.9 }), 足: F({ twin: 1, size: 0.62 }), 頭: F({ size: 2.7 }),
};
export const formOf = (stamp: string | null): Readonly<Form> => (stamp && isStamp(stamp) ? RULE[stamp] : PLAIN);

// ───────────────────────────────────────── the shelves

/** What stands on the shelves when she comes: which thing, and which shelf (a3c.plan: SLOTS). `was` = some clerk has counted it long ago, and rightly. */
export interface Shelved { id: string; was?: Stamp }
/** In the order of the places in a3c.hall.ts. The first six stand at the gap and are the clue for those who read: 一本 一本 一本 · 一杯. */
export const SHELVED: readonly Shelved[] = [
  // left gallery, where one looks when one stands at the gap
  { id: 'ski', was: '本' }, { id: 'bottle', was: '本' }, { id: 'stick', was: '本' }, { id: 'trumpet' }, { id: 'piano' }, { id: 'boots' },
  // right gallery, at the mouth of the pipe
  { id: 'coffee', was: '杯' }, { id: 'soup', was: '杯' }, { id: 'squid' }, { id: 'camera' }, { id: 'sledge' },
  // on the ground
  { id: 'plate', was: '枚' }, { id: 'record', was: '枚' }, { id: 'turtle' }, { id: 'scarf' }, { id: 'candle' },
  // under the roof
  { id: 'elephant' }, { id: 'penguin' }, { id: 'carrot' }, { id: 'horse' },
];

// ───────────────────────────────────────── the chute

const thing = new Map(LOST_THINGS.map((t) => [t.id, t]));
export const lost = (id: string): LostThing => { const t = thing.get(id); if (!t) throw new Error(`nobody has lost a "${id}"`); return t; };
export const right = (id: string, stamp: string): boolean => countsRight(lost(id), stamp);
/** The stamp it needs that she does not have yet, or null. */
export const missing = (id: string, have: readonly string[]): Stamp | null => { const r = lost(id).right; return r.some((s) => have.includes(s)) ? null : (r[0] as Stamp); };

/** mulberry32: the same seed, the same evening. */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** After how many things a new stamp comes down (台 冊 足 頭): soon enough to be a surprise, late enough to have played with the ones before. */
export const NEW_AFTER = [4, 9, 14, 19] as const;
/**
 * The order of the forty things for one evening. Whatever needs one of the four late stamps comes after that stamp, the first one right behind it, so that there is
 * something to try it on that it fits. Never two of the same kind three times in a row.
 */
export function evening(seed: number): string[] {
  const r = dice(seed), pool = LOST_THINGS.map((t) => t.id), out: string[] = []; for (let i = pool.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [pool[i], pool[k]] = [pool[k], pool[i]]; }
  const have: string[] = [...FIRST];
  while (pool.length) {
    const n = out.length, k = NEW_AFTER.indexOf(n as never); let pick = -1;
    if (k >= 0) { have.push(LATER[k]); pick = pool.findIndex((id) => lost(id).right[0] === LATER[k]); }
    const same = (id: string): boolean => n >= 2 && lost(out[n - 1]).right[0] === lost(id).right[0] && lost(out[n - 2]).right[0] === lost(id).right[0];
    if (pick < 0) pick = pool.findIndex((id) => !missing(id, have) && !same(id)); if (pick < 0) pick = pool.findIndex((id) => !missing(id, have)); if (pick < 0) pick = 0;
    out.push(pool.splice(pick, 1)[0]);
  }
  return out;
}
export { COUNTERS };
