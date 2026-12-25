/**
 * What the things of each place answer while it is not their turn, by their id (or the beginning of it: 'lamp:'). The words are in docs/acts/answers.md, the rules in
 * asleep.ts. A thing whose answer needs to know what only its scene knows says it itself: ctx.interact({ not: … }). That one wins.
 *
 * Read it like this: she has clicked it, she stands in front of it, and it does not do anything. What would a kind and slightly bored narrator say, if at all?
 */
import type { Interactable, Not } from '../core/interact';
import type { Stage } from './stage';

export type Answers = Readonly<Record<string, Not | ((g: Stage, i: Interactable) => Not)>>;
export const ANSWERS: Readonly<Record<string, Answers>> = {
  systems: { box: ['not.box1', 'not.box2'] },
};
