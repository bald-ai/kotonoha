/**
 * The rules of the game, in the order in which she meets them (docs/acts/rules.md has the sentences: rule.<id>). One at a time: a place shows a rule when it is needed for the first time
 * (Stage.show), and from then on it stands on the page HOW TO PLAY. What she has met is saved; a climb from before there was this list has met everything of the places behind her.
 */
import { bus } from '../core/events';
import { store } from '../core/store';
import { placesAll } from './climb';
import { hasStr, str } from './strings';

declare module '../core/events' { interface Events { /** She has done something that is a rule of the game, for the first time in this climb: from now on it stands on the page HOW TO PLAY. */ 'rule:learned': { id: string } } }
/** [rule, act, the place where it is needed first, basic = it stands in the line at the foot of the page, not among the rules] */
/* prettier-ignore */
const LIST = [
  ['walk', 1, 'prologue', true], ['use', 1, 'prologue', true], ['fox', 1, 'a1s1', true],
  ['take', 1, 'a1s1'], ['put', 1, 'a1s1'], ['picture', 1, 'a1s1'], ['write', 1, 'a1s1'], ['wrong', 1, 'a1s1'], ['look', 1, 'a1s1'], ['self', 1, 'a1s1'],
  ['again', 1, 'a1s2'], ['two', 1, 'a1s2'],
  ['ring', 1, 'a1s3'], ['order', 1, 'a1s3'], ['join', 1, 'a1s4'], ['word', 1, 'a1s4'], ['line', 1, 'a1d'], ['gate', 1, 'a1s5'],
  ['carry', 2, 'a2s1'], ['count', 2, 'a2s1'], ['same', 2, 'a2s1'],
  ['spell', 2, 'a2s2'], ['which', 2, 'a2s2'], ['drops', 2, 'a2s2'],
  ['stage', 2, 'a2s3'], ['cord', 2, 'a2s3'], ['who', 2, 'a2s3'], ['out', 2, 'a2d'],
  ['cut', 2, 'a2s4'], ['throw', 2, 'a2f'], ['rain', 2, 'a2e'],
  ['loud', 3, 'a3s1'], ['press', 3, 'a3s1'], ['stamp', 3, 'a3c'],
  ['shop', 3, 'a3s2'], ['bar', 3, 'a3s2'], ['lamp', 3, 'a3s2'],
  ['part', 3, 'a3s3'], ['double', 3, 'a3s3'], ['swap', 3, 'a3s4'], ['paper', 3, 'a3s4'], ['chain', 3, 'a3d'],
  ['turn', 4, 'a4s1'], ['season', 4, 'a4s1'], ['true', 4, 'a4s2'], ['empty', 4, 'a4s2'], ['three', 4, 'a4s3'], ['tail', 4, 'a4d'],
] as const;
export type RuleId = (typeof LIST)[number][0];
export interface Rule { readonly id: RuleId; readonly act: 1 | 2 | 3 | 4; readonly place: string; readonly basic: boolean }
const BASIC = new Set<string>(LIST.filter((r) => r[3]).map((r) => r[0]));
export const RULES: readonly Rule[] = LIST.map(([id, act, place, basic]) => ({ id, act, place, basic: !!basic }));

/** The sentence, for a mouse or for a finger. */
export function ruleText(id: RuleId, finger = false): string { const t = `rule.${id}.touch`; return finger && hasStr(t) ? str(t) : str(`rule.${id}`); }

/** Saved with the climb: 1 = it has been shown (it stands on the page), 2 = she has done it (it is never shown again). Closed in between, the game shows it once more. */
const flag = (id: RuleId): string => `rule.${id}`;
export const knowsRule = (id: RuleId): boolean => store.num(flag(id)) > 0;
export const doneRule = (id: RuleId): boolean => store.num(flag(id)) > 1;
export function learnRule(id: RuleId, done = false): void { const n = done ? 2 : 1, had = store.num(flag(id)); if (had >= n) return; store.set(flag(id), n); if (done && !BASIC.has(id)) bus.emit('rule:learned', { id }); }

const HEART = new Set<RuleId>(['take', 'put', 'picture']);
/**
 * What stands on the page: everything she has met, and everything that belongs to a place she has left behind. `been` = the places she has been to, `at` = where she is: a place she has only just
 * entered teaches nothing yet, one she has come back to does. The heart of the game is there from the first moment: take a leaf, look at its sign, put it where it belongs.
 */
export function rulesMet(been: readonly string[], at: string | null): readonly Rule[] {
  const order = placesAll().map((p) => p.id), last = Math.max(-1, ...been.map((id) => order.indexOf(id)));
  return RULES.filter((r) => !r.basic && (HEART.has(r.id) || knowsRule(r.id) || (been.includes(r.place) && r.place !== at) || (r.place === at && order.indexOf(r.place) < last)));
}
