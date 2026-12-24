/** Shared types for the language data. No runtime dependencies, no side effects. */

/** 0 = prologue, 1 = Stone, 2 = River, 3 = Lantern, 4 = Summit. */
export type Act = 0 | 1 | 2 | 3 | 4;

export type Script = 'kanji' | 'hira' | 'kata';

/** core = a puzzle or the Letter needs it. extra = a true bonus, never required. */
export type Tier = 'core' | 'extra';

/**
 * How true a story about a character is. The game must word the story accordingly.
 * history   = what scholars broadly agree on
 * tradition = the classic old explanation, widely told, not certain
 * playful   = a memory trick; must never be presented as where the character comes from
 */
export type Truth = 'history' | 'tradition' | 'playful';

/**
 * How the parts of a character sit together.
 * single = a picture, no parts · lr = left, right · tb = top, bottom · tri = one over two
 * in = second part inside the first · mark = a small mark added to the first part
 */
export type Layout = 'single' | 'lr' | 'tb' | 'tri' | 'in' | 'mark';

export type Pos =
  | 'noun'
  | 'verb'
  | 'adj' // i-adjective: 大きい
  | 'na' // na-adjective: 好き
  | 'adv'
  | 'pron'
  | 'num'
  | 'particle'
  | 'copula'
  | 'det' // この
  | 'interj'
  | 'sound' // ピカピカ
  | 'name';

/** Where something is first met. Order matters: see SCENES in curriculum.ts. */
export type SceneId =
  | 'prologue'
  | 'a1.trailhead'
  | 'a1.shrine'
  | 'a1.grove'
  | 'a1.terraces'
  | 'a1.gate'
  | 'a2.ferry'
  | 'a2.pools'
  | 'a2.theatre'
  | 'a2.garden'
  | 'a2.finale'
  | 'a3.cablecar'
  | 'a3.street'
  | 'a3.robot'
  | 'a3.market'
  | 'a4.seasons'
  | 'a4.steles'
  | 'a4.elders'
  | 'a4.tree'
  // the long ways round (docs/EXPANSION.md): nothing the road or the Letter needs has its only home here
  | 'a1.quarry'
  | 'a2.bamboo'
  | 'a2.weather'
  | 'a3.office'
  | 'a3.nighttrain'
  | 'a4.teahouse';
