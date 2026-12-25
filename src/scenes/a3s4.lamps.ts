/** III-4: the groups of light of the market. The lamps themselves are shared by the whole act: src/game/lamps.ts. */
export * from '../game/lamps';

/** Groups of light. */
export const G = {
  strStalls: 0, strMoka: 1, strWords: 2, arch: 3, stalls: 4, moka: 5, words: 6, tree: 7, garland: 8, star: 9, hut: 10, fire: 11, town: 12, stairs: 13,
  tabA: 14, tabB: 15, tabC: 16, tabD: 17, box: 18, ride: 19, ember: 20, button: 21, cage: 22, sky: 23,
  /** The little stalls one by one: stall0 + place in the row. */ stall0: 24,
} as const;
export const STALL_LAMPS = [0, 1, 2, 3, 4, 5].map((i) => G.stall0 + i);
