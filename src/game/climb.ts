/**
 * The climb: every place in the order of the story, in ONE table. A place that has no scene file yet is simply skipped, so the game can always
 * be played from the first to the last place that exists (docs/VISION.md §8: the spine first).
 */
import type { SceneMusic } from '../audio/names.ts';
import type { SceneId } from '../lang/types';
import { hasStr, str } from './strings';

export interface PlaceDef {
  /** File and scene id: src/scenes/a1s1.ts */
  readonly id: string;
  readonly place: SceneId;
  /** Key of its name in the story: scene.1-1 */
  readonly key: string;
  readonly act: 0 | 1 | 2 | 3 | 4;
  readonly music: SceneMusic;
  /** The sign of the place, shown big above its name when she arrives. */
  readonly sign: string;
  readonly spine: boolean;
  /** Its name may not be shown before the end (docs/STORY.md: scene.4-4). */
  readonly secret?: boolean;
}
const P = (id: string, place: SceneId, key: string, act: PlaceDef['act'], music: SceneMusic, sign: string, spine: boolean, secret?: boolean): PlaceDef => ({ id, place, key, act, music, sign, spine, ...(secret ? { secret } : {}) });

/* prettier-ignore */
export const CLIMB: readonly PlaceDef[] = [
  P('prologue', 'prologue',     'p',   0, 'prologue',  '',   true),
  P('a1s1', 'a1.trailhead', '1-1', 1, 'trailhead', '山', true),
  P('a1s2', 'a1.shrine',    '1-2', 1, 'shrine',    '明', true),
  P('a1s3', 'a1.grove',     '1-3', 1, 'grove',     '森', true),
  P('a1s4', 'a1.terraces',  '1-4', 1, 'terraces',  '田', false),
  P('a1s5', 'a1.gate',      '1-5', 1, 'gate',      '門', true),
  P('a2s1', 'a2.ferry',     '2-1', 2, 'ferry',     '川', true),
  P('a2s2', 'a2.pools',     '2-2', 2, 'pools',     '水', true),
  P('a2s3', 'a2.theatre',   '2-3', 2, 'theatre',   '紙', true),
  P('a2s4', 'a2.garden',    '2-4', 2, 'garden',    '庭', false),
  P('a2s5', 'a2.finale',    '2-f', 2, 'garden',    '花', false),
  P('a3s1', 'a3.cablecar',  '3-1', 3, 'cablecar',  '光', false),
  P('a3s2', 'a3.street',    '3-2', 3, 'shops',     '夜', false),
  P('a3s3', 'a3.robot',     '3-3', 3, 'robot',     '心', false),
  P('a3s4', 'a3.market',    '3-4', 3, 'market',    '名', true),
  P('a4s1', 'a4.seasons',   '4-1', 4, 'seasons',   '春', true),
  P('a4s2', 'a4.steles',    '4-2', 4, 'steles',    '石', false),
  P('a4s3', 'a4.elders',    '4-3', 4, 'elders',    '言', true),
  P('a4s4', 'a4.tree',      '4-4', 4, 'tree',      '葉', true, true),
];
const BY_ID = new Map(CLIMB.map((p) => [p.id, p]));
export const placeDef = (id: string): PlaceDef | undefined => BY_ID.get(id);
/** 'The Smallest Stone' */
export const placeTitle = (p: PlaceDef): string => { const id = `scene.${p.key}`; return hasStr(id) ? str(id) : p.place; };

/** Places that exist, in order. `have` = scene ids in the build. */
export const climbOf = (have: readonly string[]): readonly PlaceDef[] => CLIMB.filter((p) => have.includes(p.id));
/** The next place that exists after this one, or null at the end of what is built. */
export function nextPlace(id: string, have: readonly string[]): PlaceDef | null {
  const i = CLIMB.findIndex((p) => p.id === id);
  for (let k = i + 1; i >= 0 && k < CLIMB.length; k++) if (have.includes(CLIMB[k].id)) return CLIMB[k];
  return null;
}
/** Does a new act begin here, given the place she comes from? */
export const opensAct = (p: PlaceDef, from: PlaceDef | null): boolean => p.act > 0 && p.act !== (from?.act ?? 0);
