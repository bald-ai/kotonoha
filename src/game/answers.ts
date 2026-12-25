/**
 * What the things of each place answer while it is not their turn, by their id (or the beginning of it: 'lamp:'). The words are in docs/acts/answers.md, the rules in
 * asleep.ts. A thing whose answer needs to know what only its scene knows says it itself: ctx.interact({ not: … }). That one wins.
 *
 * Read it like this: she has clicked it, she stands in front of it, and it does not do anything. What would a kind and slightly bored narrator say, if at all?
 */
import type { Interactable, Not, Why } from '../core/interact';
import type { Stage } from './stage';

export type Answers = Readonly<Record<string, Not | ((g: Stage, i: Interactable) => Not)>>;
/** She has something large in her arms. */
export const FULL: Why = { say: ['not.full1', 'not.full2', 'not.full3'], why: 'full' };
const full = (g: Stage): Not => (g.full?.() ? FULL : null);
/** Not yet: two notes that go down. */
const later = (say: Why['say']): Why => ({ say, why: 'later' } as Why);

export const ANSWERS: Readonly<Record<string, Answers>> = {
  systems: { box: ['not.box1', 'not.box2'] },

  // ── Act I
  a1s1: {
    exit: later(['not.1-1.gate1', 'not.1-1.gate2']),
    'mile1': 'not.1-1.mile', 'mile2': 'not.1-1.mile', 'mile3': (g) => (g.is('met') ? null : 'not.1-1.mile'),
    pine: 'not.1-1.pine',
  },
  a1s2: { 'old.basin': 'not.1-2.basin', 'old.lamp': 'not.1-2.lamp', 'old.cup': 'not.1-2.cup', 'old.bowl': 'not.1-2.fire' }, // (they only sleep when the two have met)
  a1s3: {
    cedar: (g) => (g.is('rest') ? null : later('not.1-3.cedar')), hill: (g) => (g.is('rest') ? null : later('not.1-3.hill')), exit: later('not.1-3.up'),
  },
  a1s4: { plough: (g) => (g.is('ploughed') ? 'not.1-4.plough' : null) },
  a1s5: { bar: later('not.1-5.bar') },

  // ── Act III: her arms are full
  a3s2: { 'lamp:': full, plate: full, 'shop:': full, 'board:': full, 'parcel:': full, keeper: full },
  a3s4: { 'chika:asks': full, crate: full, 'mix:': full, 'to:noel': full, switch: full, machine: full },
};
