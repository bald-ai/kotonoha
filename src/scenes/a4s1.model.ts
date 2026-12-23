/**
 * The puzzle of the garden as a plain state machine (docs/acts/act4.md §10). The world is drawn from this, never the other way round, so a reload
 * in any state just draws it again, and a test can walk through every state there is (test/a4s1-model.test.mjs: no dead ends).
 *
 * Places: A south and east bank · I islet · W west bank · N ledge · T the terrace with the screen.
 */
import { NEAR, type Quarter } from './a4s1.data';

export type Sign = '春' | '夏' | '秋' | '冬';
export const YEAR: readonly Sign[] = ['春', '夏', '秋', '冬'];
export type PlaceId = 'A' | 'I' | 'W' | 'N' | 'T';
export type Trees = Readonly<Record<Quarter, Sign | ''>>;
export interface Garden {
  readonly t: Trees;
  /** Season leaves in her bag. */
  readonly hand: string;
  readonly at: PlaceId;
  /** いる: the stone is awake. */
  readonly awake: boolean;
  /** The crystal has made 水 into 氷. From then on every winter freezes the pond. */
  readonly mark: boolean;
  readonly planted: boolean;
  readonly fruit: 'tree' | 'atBear' | 'eaten';
  /** Season leaves she has found so far. */
  readonly got: string;
}
export const start = (): Garden => ({ t: { S: '', E: '', W: '', N: '' }, hand: '', at: 'A', awake: false, mark: false, planted: false, fruit: 'tree', got: '' });

/** A tree gives its season to its quarter; a quarter whose tree is bare takes that of the nearest dressed one. */
export function seasonOf(t: Trees, q: Quarter): Sign | '' { for (const z of NEAR[q]) { const s = t[z as Quarter]; if (s) return s; } return ''; }
export const seasonsOf = (t: Trees): Record<Quarter, Sign | ''> => ({ S: seasonOf(t, 'S'), E: seasonOf(t, 'E'), W: seasonOf(t, 'W'), N: seasonOf(t, 'N') });
/** Seasons that are somewhere in the garden, in the order of the year. */
export const present = (t: Trees): Sign[] => { const s = seasonsOf(t), all = new Set([s.S, s.E, s.W, s.N]); return YEAR.filter((x) => all.has(x)); };
export const ice = (g: Garden): boolean => g.mark && seasonOf(g.t, 'S') === '冬';
/** What the stone writes. */
export function sentence(t: Trees): string { const p = present(t); return p.length === 0 ? '今は 　です。' : p.length === 1 ? `今は ${p[0]}です。` : `${p.map((x) => x + 'も').join(' ')} ある。`; }
/** Which places are joined right now. */
export const ways = (g: Garden): readonly (readonly [PlaceId, PlaceId])[] => { const i = ice(g), out: [PlaceId, PlaceId][] = []; if (i) out.push(['A', 'I'], ['A', 'W'], ['I', 'W']); if (g.fruit === 'eaten') out.push(['W', 'N']); if (seasonOf(g.t, 'N') === '夏') out.push(['N', 'T']); return out; };
/** Which trees she can reach from where. */
export const TREES: Readonly<Record<PlaceId, string>> = { A: 'SE', I: '', W: 'W', N: 'N', T: '' };
export const solved = (g: Garden): boolean => present(g.t).length === 4;

export type Move =
  | { readonly do: 'plate' } | { readonly do: 'hang'; readonly on: Quarter; readonly leaf: Sign } | { readonly do: 'take'; readonly from: Quarter } | { readonly do: 'mark' } | { readonly do: 'go'; readonly to: PlaceId }
  | { readonly do: 'pick'; readonly leaf: Sign } | { readonly do: 'sow' } | { readonly do: 'fruit' };
/** Everything she can do now. */
export function moves(g: Garden): Move[] {
  const out: Move[] = [], win = seasonOf(g.t, 'S') === '冬', E = seasonOf(g.t, 'E'), has = (w: string) => g.got.includes(w);
  if (g.at === 'A') out.push({ do: 'plate' });
  for (const z of TREES[g.at]) { const q = z as Quarter; for (const w of g.hand) out.push({ do: 'hang', on: q, leaf: w as Sign }); if (g.t[q]) out.push({ do: 'take', from: q }); }
  if (g.at === 'A' && win && !g.mark) out.push({ do: 'mark' });
  for (const [a, b] of ways(g)) { if (g.at === a) out.push({ do: 'go', to: b }); if (g.at === b) out.push({ do: 'go', to: a }); }
  if (g.at === 'I' && !has('春')) out.push({ do: 'pick', leaf: '春' });
  if (g.at === 'A' && !g.planted && E === '春') out.push({ do: 'sow' });
  if (g.at === 'A' && g.planted && E === '春' && !has('夏')) out.push({ do: 'pick', leaf: '夏' });
  if (g.at === 'A' && g.planted && E === '夏' && !has('秋')) out.push({ do: 'pick', leaf: '秋' });
  if (g.at === 'A' && g.planted && E === '秋' && g.fruit === 'tree') out.push({ do: 'fruit' });
  return out;
}
/** Do it. Anything that is not possible changes nothing. */
export function apply(g: Garden, m: Move): Garden {
  let n: Garden = g; const less = (h: string, w: string) => h.replace(w, '');
  switch (m.do) {
    case 'plate': n = { ...g, awake: !g.awake, ...(g.got.includes('冬') ? {} : { hand: g.hand + '冬', got: g.got + '冬' }) }; break;
    case 'hang': if (g.hand.includes(m.leaf)) n = { ...g, t: { ...g.t, [m.on]: m.leaf }, hand: less(g.hand, m.leaf) + g.t[m.on] }; break;
    case 'take': if (g.t[m.from]) n = { ...g, t: { ...g.t, [m.from]: '' }, hand: g.hand + g.t[m.from] }; break;
    case 'mark': n = { ...g, mark: true }; break;
    case 'go': n = { ...g, at: m.to }; break;
    case 'pick': if (!g.got.includes(m.leaf)) n = { ...g, hand: g.hand + m.leaf, got: g.got + m.leaf }; break;
    case 'sow': n = { ...g, planted: true }; break;
    case 'fruit': if (ice(g)) n = { ...g, fruit: 'atBear' }; break;
  }
  // He wakes hungry and finds breakfast at his nose; from then on the tunnel is free in every season.
  return n.fruit === 'atBear' && seasonOf(n.t, 'W') === '春' ? { ...n, fruit: 'eaten' } : n;
}
export const goal = (g: Garden): boolean => g.at === 'T' && solved(g);
export const key = (g: Garden): string => JSON.stringify([g.t, [...g.hand].sort(), g.at, g.awake, g.mark, g.planted, g.fruit, [...g.got].sort()]);

/** What the fox should help with now (act4.md §1.6). The first that fits. */
export type Need = 'plate' | 'hang' | 'mark' | 'spring' | 'sow' | 'thaw' | 'summer' | 'warm' | 'autumn' | 'ripen' | 'winter' | 'roll' | 'wake' | 'vines' | 'go' | 'more';
export function need(g: Garden): Need {
  const has = (w: string) => g.got.includes(w), s = seasonsOf(g.t);
  if (!has('冬')) return 'plate';
  if (g.fruit === 'eaten') return s.N !== '夏' ? 'vines' : solved(g) ? 'go' : 'more';
  if (g.fruit === 'atBear') return 'wake';
  if (!present(g.t).length) return 'hang';
  if (!has('春')) return s.S !== '冬' ? 'winter' : !g.mark ? 'mark' : 'spring';
  if (!g.planted) return s.E === '春' ? 'sow' : 'thaw';
  if (!has('夏')) return s.E === '春' ? 'summer' : 'thaw';
  if (!has('秋')) return s.E === '夏' ? 'autumn' : 'warm';
  if (s.E !== '秋') return 'ripen';
  return s.S !== '冬' ? 'winter' : !g.mark ? 'mark' : 'roll';
}
