/** Everything the water knows how to fold. */
import type { Model } from '../thing';
import { BEASTS } from './beasts';
import { BIRDS } from './birds';
import { THINGS } from './things';
import { SWIMMERS } from './water';

const ALL = { ...BEASTS, ...SWIMMERS, ...BIRDS, ...THINGS };
export type ModelId = keyof typeof ALL;
export const MODELS: Readonly<Record<ModelId, Model>> = ALL;
export const hasModel = (id: string): id is ModelId => id in ALL;
