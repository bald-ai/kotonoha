/**
 * IV-2, the rules without pictures (docs/acts/act4.md §2.3 and §10). One plain state; the world is drawn from it, never the other way round.
 *
 *   const s = start();  apply(s, 'A-') -> next state or null when she cannot do that where she is      ops(s) -> everything she can do now
 *
 * Moves: 'A-' take the word out of stone A · 'A+大' put one in (what was there goes into the tray) · the same for B C W M (how), N (the thing of L),
 * L (the where of L), T (the where of the sun's stone) · 'roll' push the two round stones of T · 'cross' over the river · 'bell' · 'shake' the fir.
 * An empty recess frees the thing: it goes back to what it is by itself. One stone speaks of one property of one thing, so stones never contradict.
 */
export type How = '' | '小' | '大' | '低' | '高';
export type Where = '' | '上' | '中' | '下';
export type Thing = '' | '山' | '木';
export type Place = 'west' | 'east' | 'top';
export type Size = 'tiny' | 'low' | 'normal' | 'giant';
export interface State {
  /** 石は · 人は · 川は · 水は · 山は */
  A: How; B: How; C: How; W: How; M: How;
  /** how-words in the tray */
  how: string;
  /** [N] の [L] に 月が ある */
  N: Thing; L: Where;
  /** order 0: 山の [T] に 日が ある · 1: 日の [T] に 山が ある */
  T: Where; order: 0 | 1;
  /** where-words and thing-words in the tray */
  where: string; thing: string;
  at: Place;
  /** the small stone's minute: 0 before · 1 he is a giant and has handed her 高い · 2 small again, 中 was in his fist */
  k: 0 | 1 | 2;
  /** 木 has fallen out of the fir */
  fir: 0 | 1;
  /** The sun has been on the last stone while she stands there: it stays warm and can be read in the dark, so that this can be taken back, too */
  warm: 0 | 1;
}
export type HowStone = 'A' | 'B' | 'C' | 'W' | 'M';
export type Slot = HowStone | 'N' | 'L' | 'T';
export const HOW: readonly HowStone[] = ['A', 'B', 'C', 'W', 'M'];

export const start = (): State => ({ A: '小', B: '小', C: '大', W: '', M: '低', how: '', N: '山', L: '上', T: '下', order: 0, where: '', thing: '', at: 'west', k: 0, fir: 0, warm: 0 });
/** Trays are kept in one fixed order, so that equal states look equal. */
const ORDER = '小大低高上中下山木';
const more = (tray: string, w: string): string => { if (!w) return tray; const r = ORDER.indexOf(w); let i = 0; while (i < tray.length && ORDER.indexOf(tray[i]) <= r) i++; return tray.slice(0, i) + w + tray.slice(i); };
export const keyOf = (s: State): string => `${s.A || '-'}${s.B || '-'}${s.C || '-'}${s.W || '-'}${s.M || '-'}${s.N || '-'}${s.L || '-'}${s.T || '-'}${s.order}${s.at[0]}${s.k}${s.fir}${s.warm}${s.how}|${s.where}|${s.thing}`;

export const sizeOf = (s: State): Size => (s.B === '小' ? 'tiny' : s.B === '大' ? 'giant' : s.B === '低' ? 'low' : 'normal');
/** The world of a small one: she cannot walk to the big stones, and only a thread of water lets her across. */
export const small = (s: State): boolean => s.B === '小';
export const moonSet = (s: State): boolean => s.N !== '' && s.L !== '';
export const moonOnTop = (s: State): boolean => s.N === '山' && s.L === '上';
export const sunUp = (s: State): boolean => (s.order === 0 ? s.T === '上' : s.T === '下');
/** The sun's stone stands on the summit: high mountain, light to read by, and no moon sitting on it. */
export const sunStone = (s: State): boolean => s.M === '高' && !moonOnTop(s) && (moonSet(s) || sunUp(s) || s.warm === 1);
export const goal = (s: State): boolean => s.at === 'top' && sunUp(s) && s.C === '大';
export const canCross = (s: State): boolean => s.at !== 'top' && s.B !== '大' && (small(s) ? s.C === '小' : s.C !== '大');
/** Stones she can read and change where she is. */
export function reach(s: State): readonly Slot[] {
  if (s.B === '大') return s.at === 'east' ? ['B'] : [];
  if (s.at === 'west') return ['A', 'C'];
  if (s.at === 'top') return sunStone(s) ? (sunUp(s) ? ['M', 'T', 'C'] : ['M', 'T']) : sunUp(s) ? ['M', 'C'] : ['M'];      // by day the whole country lies at her feet, and the river is part of it
  return small(s) ? ['B', 'C'] : ['B', 'C', 'W', 'M', 'N', 'L'];
}
/** Nothing has been done yet. Until the river's word has come out the other stone on this bank sleeps: one stone, one word, one rule. */
export const fresh = (s: State): boolean => s.at === 'west' && s.A === '小' && s.B === '小' && s.C === '大' && s.k === 0 && !s.how;
/** The tray a slot takes its words from. */
export const trayOf = (slot: Slot): 'how' | 'where' | 'thing' => (slot === 'N' ? 'thing' : slot === 'L' || slot === 'T' ? 'where' : 'how');

function settle(s: State, mountain: boolean): State {
  if (s.A === '大' && s.k === 0 && !small(s)) { s.k = 1; s.how = more(s.how, '高'); }
  if (s.A !== '大' && s.k === 1) { s.k = 2; s.where = more(s.where, '中'); }
  if (mountain || s.at === 'top') s.at = s.M === '高' ? 'top' : 'east';
  s.warm = s.at === 'top' && !moonSet(s) && (s.warm || sunUp(s)) ? 1 : 0;
  return s;
}
/** The state after a move, or null when it is not possible now. */
export function apply(s: State, op: string): State | null {
  const n: State = { ...s };
  if (op === 'cross') { if (!canCross(s)) return null; n.at = s.at === 'west' ? 'east' : 'west'; return settle(n, false); }
  if (op === 'roll') { if (s.at !== 'top' || !sunStone(s)) return null; n.order = s.order ? 0 : 1; if (sunUp(s) && !moonSet(s)) n.warm = 1; return settle(n, false); }
  if (op === 'shake') { if (s.fir || s.at !== 'east' || small(s) || s.B === '大') return null; n.fir = 1; n.thing = more(n.thing, '木'); return n; }
  if (op === 'bell') return s.at === 'east' && !small(s) && s.B !== '大' ? bell(s) : null;
  const slot = op[0] as Slot, word = op.slice(2);
  if (!reach(s).includes(slot)) return null;
  const now = s[slot], bag = trayOf(slot);
  if (op[1] === '-') { if (!now) return null; (n as unknown as Record<string, string>)[slot] = ''; n[bag] = more(n[bag], now); }
  else { if (!word || !s[bag].includes(word) || word === now) return null; (n as unknown as Record<string, string>)[slot] = word; n[bag] = more(n[bag].replace(word, ''), now); }
  if (slot === 'T' && sunUp(s) && !moonSet(s)) n.warm = 1;
  return settle(n, slot === 'M');
}
/** A gust takes the first words of the moon, the mountain, the lake and the sun home, wherever they are. Her size, the river and the small stone keep theirs. */
function bell(s: State): State | null {
  const n: State = { ...s };
  const free = (slot: Slot): void => { const w = n[slot]; if (w) { const b = trayOf(slot); n[b] = more(n[b], w); (n as unknown as Record<string, string>)[slot] = ''; } };
  for (const x of ['M', 'W', 'N', 'L', 'T'] as const) free(x);
  if (!n.how.includes('低')) for (const x of ['A', 'B', 'C'] as const) if (n[x] === '低') free(x);
  const home = (slot: Slot, w: string): void => { const b = trayOf(slot); n[b] = n[b].replace(w, ''); (n as unknown as Record<string, string>)[slot] = w; };
  home('M', '低'); home('N', '山'); home('L', '上'); home('T', '下'); n.order = 0;
  settle(n, true);
  return keyOf(n) === keyOf(s) ? null : n;
}
/** Everything she can do now. */
export function ops(s: State): string[] {
  const out: string[] = [];
  for (const slot of reach(s)) { if (s[slot]) out.push(`${slot}-`); for (const w of new Set(s[trayOf(slot)])) if (w !== s[slot]) out.push(`${slot}+${w}`); }
  for (const x of ['cross', 'roll', 'shake', 'bell']) if (apply(s, x)) out.push(x);
  return out;
}

/**
 * What the fox would do next. From every state she can get into, following it leads to the morning (the test walks all of them), so the third step
 * of help always works, whatever she has written before.
 */
export function advice(s: State): string | null {
  if (goal(s)) return null;
  const has = (w: string): boolean => s.how.includes(w), at = s.at, over = (): string => (canCross(s) ? 'cross' : 'C-');
  if (s.B === '大') return 'B-';
  if (small(s)) return at === 'east' ? 'B-' : s.C === '小' ? 'cross' : has('小') ? 'C+小' : s.C === '大' ? 'C-' /* the river first: one word out, and the sea is a brook */ : 'A-';
  /** a how-word she needs in her tray: go and take it out of wherever it sits */
  const fetch = (w: string, not: string): string | null => { if (has(w)) return null; for (const x of HOW) if (s[x] === w && x !== not) { if (at === 'top') return 'M-'; if (x === 'C') return 'C-'; return x === 'A' ? (at === 'west' ? 'A-' : over()) : at === 'east' ? `${x}-` : over(); } return null; };
  if (s.k === 0) { if (s.A === '大') return at === 'west' ? 'A-' : over(); const f = fetch('大', 'A'); if (f) return f; return at === 'top' ? 'M-' : at === 'west' ? 'A+大' : over(); }
  if (s.k === 1) return at === 'top' ? 'M-' : at === 'west' ? 'A-' : over();
  if (at === 'top') {
    if (sunUp(s) && s.how.includes('大')) return 'C+大';
    if (!sunStone(s) || sunUp(s)) return 'M-';
    const want = s.order === 0 ? '上' : '下', other = s.order === 0 ? '下' : '上';
    return s.where.includes(want) ? `T+${want}` : s.T === other ? 'roll' : `T+${other}`;
  }
  if (s.M !== '高') { const f = fetch('高', 'M'); if (f) return f; }
  if (s.C !== '大') { const f = fetch('大', 'C'); if (f) return f; return at === 'west' ? over() : 'C+大'; }
  if (at === 'west') return 'C-';
  if (s.N === '') return 'N+山';
  if (s.L === '' || moonOnTop(s)) return `L+${s.where.includes('中') ? '中' : s.where.includes('下') ? '下' : '上'}`;
  return 'M+高';
}

// ───────────────────────────────────────── what stands on the stones

export const FULL: Readonly<Record<string, string>> = { 小: '小さい', 大: '大きい', 低: '低い', 高: '高い' };
const HOW_ID: Readonly<Record<string, string>> = { 小: 'chiisai', 大: 'ookii', 低: 'hikui', 高: 'takai', 上: 'ue', 中: 'naka', 下: 'shita', 山: 'yama', 木: 'ki' };
/** Words of the dictionary: 小 → chiisai. */
export const idOf = (w: string): string => HOW_ID[w] ?? w;
export const wordOf = (id: string): string => { const i = id.split('#')[0]; for (const k in HOW_ID) if (HOW_ID[k] === i) return k; return ''; };
export type Shape = 'thing' | 'how' | 'where';
export interface Part { readonly text: string; readonly kind: 'cut' | 'slot' | 'roll'; readonly slot?: Slot; readonly shape?: Shape; /** page in the book */ readonly id?: string }
export type Stone = 'A' | 'B' | 'C' | 'W' | 'M' | 'L' | 'T';
const TOPIC: Readonly<Record<HowStone, readonly [string, string]>> = { A: ['石', 'ishi'], B: ['人', 'hito'], C: ['川', 'kawa'], W: ['水', 'mizu'], M: ['山', 'yama'] };
const cut = (text: string, id?: string): Part => ({ text, kind: 'cut', ...(id ? { id } : {}) });
/** The sentence of a stone, word by word. '' in a slot = the recess is empty. */
export function line(s: State, st: Stone): Part[] {
  const where = (slot: 'L' | 'T'): Part => ({ text: s[slot], kind: 'slot', slot, shape: 'where', ...(s[slot] ? { id: idOf(s[slot]) } : {}) });
  if (st === 'L') return [{ text: s.N, kind: 'slot', slot: 'N', shape: 'thing', ...(s.N ? { id: idOf(s.N) } : {}) }, cut('の', 'p.no'), where('L'), cut('に', 'p.ni'), cut('月', 'tsuki'), cut('が', 'p.ga'), cut('ある', 'aru')];
  if (st === 'T') { const m = { text: '山', kind: 'roll', shape: 'thing', id: 'yama' } as const, d = { text: '日', kind: 'roll', shape: 'thing', id: 'hi.sun' } as const; return [s.order ? d : m, cut('の', 'p.no'), where('T'), cut('に', 'p.ni'), s.order ? m : d, cut('が', 'p.ga'), cut('ある', 'aru')]; }
  const t = TOPIC[st], h = s[st];
  return [cut(t[0], t[1]), cut('は', 'p.wa'), { text: h ? FULL[h] : '', kind: 'slot', slot: st, shape: 'how', ...(h ? { id: idOf(h) } : {}) }];
}
/** For captions and the ledger: 山は 高い。 An empty recess stays a gap. */
export function sentence(s: State, st: Stone): string {
  const p = line(s, st).map((x) => x.text || '＿');
  return st === 'L' || st === 'T' ? `${p[0]}${p[1]} ${p[2]}${p[3]} ${p[4]}${p[5]} ${p[6]}。` : `${p[0]}${p[1]} ${p[2]}。`;
}

// ───────────────────────────────────────── proof: every reachable state (also run by test/a4s2.test.mjs)

export interface Proof { states: number; goals: number; deadEnds: number; shortest: number; path: string[] }
/** Tries everything. With `each` the caller sees every state once. */
export function prove(from: State = start(), each?: (s: State) => void): Proof {
  const seen = new Map<string, State>([[keyOf(from), from]]), back = new Map<string, string[]>(), how = new Map<string, [string, string]>(), goals: string[] = [];
  let first = '';
  for (const [k, s] of seen) { // a Map can grow while we walk through it
    each?.(s);
    if (goal(s)) { goals.push(k); first ||= k; }
    for (const op of ops(s)) { const n = apply(s, op)!, nk = keyOf(n); if (!seen.has(nk)) { seen.set(nk, n); how.set(nk, [k, op]); } const b = back.get(nk); if (b) b.push(k); else back.set(nk, [k]); }
  }
  const ok = new Set(goals), todo = [...goals];
  while (todo.length) for (const p of back.get(todo.pop()!) ?? []) if (!ok.has(p)) { ok.add(p); todo.push(p); }
  const path: string[] = []; for (let k = first; how.has(k);) { const [p, op] = how.get(k)!; path.unshift(op); k = p; }
  return { states: seen.size, goals: goals.length, deadEnds: seen.size - ok.size, shortest: path.length, path };
}
