/**
 * IV-D: the rules of the till, without pictures (test/a4d.test.mjs). One table, no exceptions:
 *
 *   ます       it happens, in its own time            now
 *   ました     it has happened                        done
 *   ません     whatever is happening stops where it is. Nothing was happening? Then it does not happen
 *                                                     held (stopped in the middle) · not
 *   ましょう   two of them do it, together            both
 *
 * Whatever has been cranked can be cranked into anything else, from everywhere: there is no dead end, and nothing can break.
 */
import type { Tail } from '../lang/till';
import type { StemId } from './a4d.plan';

export type How = 'rest' | 'now' | 'done' | 'held' | 'not' | 'both';
export interface State {
  how: Record<StemId, How>;
  open: boolean; over: boolean; boiled: boolean; out: boolean; sip: boolean; two: boolean; here: boolean; rested: boolean; cheers: boolean;
  /** She has seen the stones fall: the third tail springs loose. */
  fell: boolean;
  /** … and has seen them stop in the air. */ hung: boolean;
}
export const FACTS = ['open', 'over', 'boiled', 'out', 'sip', 'two', 'here', 'rested', 'cheers', 'fell', 'hung'] as const;
export type Fact = (typeof FACTS)[number];
export const begin = (): State => ({ how: { ake: 'rest', ochi: 'rest', waki: 'rest', hakobi: 'rest', nomi: 'rest', ki: 'rest', yasumi: 'rest' }, open: false, over: false, boiled: false, out: false, sip: false, two: false, here: false, rested: false, cheers: false, fell: false, hung: false });

/** Which verbs are on the left wheel. */
export function stems(s: State): StemId[] {
  const l: StemId[] = ['ake', 'ochi'];
  if (s.open && s.over) l.push('waki');
  if (s.boiled) l.push('hakobi');
  if (s.out) l.push('nomi');
  if (s.two) l.push('ki');
  if (s.here) return ['ake', 'ochi', 'waki', 'hakobi', 'ki', 'yasumi', 'nomi']; // after the rest comes the tea: one step of the wheel
  return l;
}
/** Which tails are loose. */
export function tails(s: State): Tail[] { return s.sip ? ['ます', 'ました', 'ません', 'ましょう'] : s.fell || s.over ? ['ます', 'ました', 'ません'] : ['ます', 'ました']; }

const HOW: Readonly<Record<Tail, How>> = { ます: 'now', ました: 'done', ません: 'not', ましょう: 'both' };
/** Turns the crank. Returns the facts that are new. */
export function turn(s: State, stem: StemId, tail: Tail): Fact[] {
  if (stem === 'ki' && tail === 'ましょう' && s.here && s.how.ki === 'done') return []; // they are here: they come one seat further, and that is all
  const was = s.how[stem], how = tail === 'ません' ? (was === 'now' || was === 'both' || was === 'held' ? 'held' : 'not') : HOW[tail], got: Fact[] = [], win = (f: Fact, x: boolean) => { if (x && !s[f]) { s[f] = true; got.push(f); } };
  s.how[stem] = how;
  switch (stem) {
    case 'ake': win('open', how === 'done' || how === 'both'); break;
    case 'ochi': win('fell', how === 'now' || how === 'done' || how === 'both'); win('hung', how === 'held'); break;
    case 'waki': win('boiled', how === 'done' || how === 'both'); break;
    case 'hakobi': win('out', how === 'done' || how === 'both'); break;
    case 'nomi': win('sip', !s.here && (how === 'now' || how === 'done')); win('two', s.sip && !s.here && how === 'both'); if (s.here && s.how.ki === 'done' && s.how.yasumi === 'done' && how === 'both') win('cheers', true); break;
    case 'ki': win('here', how === 'done'); break;
    case 'yasumi': win('rested', s.here && how === 'done'); break;
  }
  return got;
}
/** Can one walk over the gap? Only over what hangs there. */
export const bridge = (s: State): boolean => s.how.ochi === 'held';
/** What is the next thing to do, for the fox. null = nothing left to solve. */
export function advice(s: State): { stem: StemId; tail: Tail } | 'cross' | null {
  if (!s.open) return { stem: 'ake', tail: 'ました' };
  if (!s.over) return bridge(s) ? 'cross' : s.how.ochi === 'now' || s.how.ochi === 'both' ? { stem: 'ochi', tail: 'ません' } : { stem: 'ochi', tail: 'ます' };
  if (!s.boiled) return { stem: 'waki', tail: 'ました' };
  if (!s.out) return { stem: 'hakobi', tail: 'ました' };
  if (!s.sip) return { stem: 'nomi', tail: 'ます' };
  if (!s.two) return { stem: 'nomi', tail: 'ましょう' };
  if (!s.here || (!s.cheers && s.how.ki !== 'done')) return { stem: 'ki', tail: 'ました' };
  if (!s.rested || (!s.cheers && s.how.yasumi !== 'done')) return { stem: 'yasumi', tail: 'ました' };
  if (!s.cheers) return { stem: 'nomi', tail: 'ましょう' };
  return null;
}
