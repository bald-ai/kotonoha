/**
 * The climb: every place in the order of the story, in ONE table. A place that has no scene file yet is simply skipped, so the game can always
 * be played from the first to the last place that exists (docs/VISION.md §8: the spine first).
 *
 * CLIMB is the road: what everybody walks, and all that the letter needs. DETOURS are the long ways round (docs/EXPANSION.md §1): each lies behind one
 * place of the road and leads to the next one. Behind that place stands a fork, a scene of its own (src/scenes/<detour>-fork.ts, all built by
 * fork.ts), where she reads two signs and chooses. No detour in the build = no fork: the road is as it always was.
 *
 *   the road            CLIMB, climbOf(have), nextPlace(id, have)
 *   everything          placesAll(have)             notebook, mountain page, releases, `dry --all --detours`
 *   what follows here   onward(id, have, been)      a fork, a place, or null at the end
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
  /** A detour: the place of the road behind which it begins. It ends where the next place of the road begins, and nobody needs it. */
  readonly after?: string;
}
const P = (id: string, place: SceneId, key: string, act: PlaceDef['act'], music: SceneMusic, sign: string, spine: boolean, secret?: boolean): PlaceDef => ({ id, place, key, act, music, sign, spine, ...(secret ? { secret } : {}) });

/* prettier-ignore */
export const CLIMB: readonly PlaceDef[] = [
  P('prologue', 'prologue',  'p',  0, 'prologue',  '',   true),
  P('a1s1', 'a1.trailhead', '1-1', 1, 'trailhead', '山', true),
  P('a1s2', 'a1.shrine',    '1-2', 1, 'shrine',    '明', true),
  P('a1s3', 'a1.grove',     '1-3', 1, 'grove',     '森', true),
  P('a1s4', 'a1.terraces',  '1-4', 1, 'terraces',  '田', false),
  P('a1s5', 'a1.gate',      '1-5', 1, 'gate',      '門', true),
  P('a2s1', 'a2.ferry',     '2-1', 2, 'ferry',     '川', true),
  P('a2s2', 'a2.pools',     '2-2', 2, 'pools',     '水', true),
  P('a2s3', 'a2.theatre',   '2-3', 2, 'theatre',   '紙', true),
  P('a2s4', 'a2.garden',    '2-4', 2, 'garden',    '庭', false),
  P('a2f',  'a2.finale',    '2-f', 2, 'ferry',     '花', false),
  P('a3s1', 'a3.cablecar',  '3-1', 3, 'cablecar',  '光', false),
  P('a3s2', 'a3.street',    '3-2', 3, 'shops',     '夜', false),
  P('a3s3', 'a3.robot',     '3-3', 3, 'robot',     '心', false),
  P('a3s4', 'a3.market',    '3-4', 3, 'market',    '名', true),
  P('a4s1', 'a4.seasons',   '4-1', 4, 'seasons',   '春', true),
  P('a4s2', 'a4.steles',    '4-2', 4, 'steles',    '石', false),
  P('a4s3', 'a4.elders',    '4-3', 4, 'elders',    '言', true),
  P('a4s4', 'a4.tree',      '4-4', 4, 'tree',      '葉', true, true),
];
const D = (id: string, place: SceneId, key: string, act: PlaceDef['act'], music: SceneMusic, sign: string, after: string): PlaceDef => ({ id, place, key, act, music, sign, spine: false, after });
/** The long ways round. The rows are here from the beginning; a detour exists as soon as src/scenes/<id>.ts does. (Music: a tune of the act until its own one is there.) */
/* prettier-ignore */
export const DETOURS: readonly PlaceDef[] = [
  D('a1d', 'a1.quarry',     '1-d', 1, 'quarry',   '一', 'a1s4'), // (what the big thing up there is, nobody says before she has seen it)
  D('a2d', 'a2.bamboo',     '2-d', 2, 'bamboo',   '竹', 'a2s3'),
  D('a2e', 'a2.weather',    '2-e', 2, 'weather',  '雨', 'a2f'),
  D('a3c', 'a3.office',     '3-c', 3, 'lostfound', '本', 'a3s1'),
  D('a3d', 'a3.nighttrain', '3-d', 3, 'nighttrain', '車', 'a3s4'),
  D('a4d', 'a4.teahouse',   '4-d', 4, 'teahouse', '茶', 'a4s4'), // the morning after: behind the last place there is no road and no fork. The cover of the window has a line for it
];
/** The place that opens when the climb is over (src/ui/cover.ts), and closes again onto the window. null: it is not in this file. */
export const morningOf = (have: readonly string[]): string | null => { const last = CLIMB[CLIMB.length - 1].id, d = DETOURS.find((x) => x.after === last); return d && have.includes(d.id) ? d.id : null; };
/** Everything there is, detours behind the place they begin at. */
const ALL: readonly PlaceDef[] = CLIMB.flatMap((p) => [p, ...DETOURS.filter((d) => d.after === p.id)]);
const BY_ID = new Map(ALL.map((p) => [p.id, p]));
export const placeDef = (id: string): PlaceDef | undefined => BY_ID.get(id);
/** 'The Smallest Stone' */
export const placeTitle = (p: PlaceDef): string => { const id = `scene.${p.key}`; return hasStr(id) ? str(id) : p.place; };

/** The road: places that exist, in order. `have` = scene ids in the build. */
export const climbOf = (have: readonly string[]): readonly PlaceDef[] => CLIMB.filter((p) => have.includes(p.id));
/** The road and every detour, in the order in which she can meet them. Without `have`: also what is not built yet. */
export const placesAll = (have?: readonly string[]): readonly PlaceDef[] => (have ? ALL.filter((p) => have.includes(p.id)) : ALL);

/** The scene in which she chooses between the road and this detour. */
export const forkId = (detour: string): string => `${detour}-fork`;
/** The detour that begins at this fork: 'a1d-fork' → a1d. undefined when the scene is no fork. */
export const forkOf = (id: string): PlaceDef | undefined => (id.endsWith('-fork') ? DETOURS.find((d) => forkId(d.id) === id) : undefined);
/** Where on the road one is: the place itself, or the one behind which this detour or this fork lies. */
export const roadOf = (id: string): string => placeDef(id)?.after ?? forkOf(id)?.after ?? id;

/** The next place of the road that exists after this one, or null at the end of what is built. Behind a detour and at a fork: the next one of the road. */
export function nextPlace(id: string, have: readonly string[]): PlaceDef | null {
  const at = roadOf(id), i = CLIMB.findIndex((p) => p.id === at);
  for (let k = i + 1; i >= 0 && k < CLIMB.length; k++) if (have.includes(CLIMB[k].id)) return CLIMB[k];
  return null;
}
/** Detours that begin behind this place of the road and can be reached: the place and its fork are both in the build. */
export const detoursAfter = (id: string, have: readonly string[]): readonly PlaceDef[] => DETOURS.filter((d) => d.after === id && have.includes(d.id) && have.includes(forkId(d.id)));
/** The scene that follows when a place is over: a fork as long as there is a way she has not been, else the next place of the road. null = the end of what is built. */
export function onward(id: string, have: readonly string[], been: readonly string[] = []): string | null {
  const d = detoursAfter(id, have).find((x) => !been.includes(x.id)), n = nextPlace(id, have);
  return d && n ? forkId(d.id) : (n?.id ?? null);
}
/**
 * Has she come past the beginning of this detour, whether she saw a fork there or not? Then it is on her map. A climb that began before there were detours has
 * simply been to a later place: nothing has to be converted.
 */
export function passed(detour: PlaceDef, been: readonly string[]): boolean {
  const i = CLIMB.findIndex((p) => p.id === detour.after);
  return been.includes(detour.id) || CLIMB.some((p, k) => k > i && been.includes(p.id));
}
/** Does a new act begin here, given the place she comes from? */
export const opensAct = (p: PlaceDef, from: PlaceDef | null): boolean => p.act > 0 && p.act !== (from?.act ?? 0);
