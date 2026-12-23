/**
 * Pigments for ground and buildings. Everything comes from the game's paint box (src/core/look-palette.ts): no hex values here.
 *   PAL.autumn, river, town, summit   one set per act
 *   PAL.trailhead, PAL.ferry ...      one set per place, made from PALETTE.<place>: its ground, its built, its accent
 */
import { INK, PALETTE, PIGMENT as P, type PlaceName, type Palette as Paints } from '../../core/look-palette';
import { mix, type Col } from '../geo';

export interface Ground { /** top of the ground */ turf: Col; /** patches in it */ turf2: Col; /** worn, bare */ path: Col; earth: Col; rock: Col; rock2: Col; moss: Col; /** cut stone: steps, walls, lanterns */ stone: Col; stone2: Col; sand: Col; bed: Col }
export interface Built { wood: Col; wood2: Col; /** old, silver wood */ grey: Col; /** gates, railings */ red: Col; black: Col; roof: Col; roof2: Col; /** thatch and mats */ straw: Col; plaster: Col; paper: Col; rope: Col; gold: Col; iron: Col; glow: Col; cloth: Col; tile: Col; /** the dark face a sign stands on */ slate: Col }
export interface Palette { ground: Ground; built: Built }

const built: Built = {
  wood: P.wood, wood2: P.woodDeep, grey: mix(P.clay, P.stoneDeep, 0.55), red: P.vermilion, black: INK.sumi, roof: P.roof, roof2: mix(P.roof, P.indigo, 0.45), straw: P.straw, plaster: P.gofun, paper: INK.paper,
  rope: P.straw, gold: P.goldLeaf, iron: INK.slate, glow: P.lantern, cloth: P.gentian, tile: mix(P.roof, P.slate, 0.4), slate: INK.slate,
};
const ground = (turf: Col, turf2: Col, o: Partial<Ground> = {}): Ground => ({ turf, turf2, path: mix(P.sand, P.gofun, 0.35), earth: P.earth, rock: mix(P.stoneDeep, P.slate, 0.25), rock2: P.slate, moss: P.moss, stone: P.stone, stone2: P.stoneDeep, sand: P.sand, bed: mix(P.slate, P.clay, 0.35), ...o });
const snow = { path: mix(P.gofun, P.sand, 0.4), earth: mix(P.earth, P.slate, 0.4), moss: mix(P.moss, P.mist, 0.4), stone: mix(P.stone, P.mist, 0.4), sand: P.mist };

const acts = {
  /** Act I: sand, moss, blue shadows. */
  autumn: { ground: ground(mix(P.sand, P.willow, 0.3), mix(P.moss, P.willow, 0.45)), built },
  /** Act II: wet greens, indigo stone. */
  river: { ground: ground(P.malachitePale, mix(P.moss, P.malachite, 0.4), { rock: mix(P.slate, P.azuritePale, 0.35), rock2: mix(P.slate, P.indigo, 0.35), stone: mix(P.stone, P.azuritePale, 0.25), stone2: mix(P.stoneDeep, P.slate, 0.35) }), built: { ...built, wood: mix(P.wood, P.stoneDeep, 0.3), wood2: mix(P.woodDeep, P.slate, 0.25), roof: mix(P.straw, P.stoneDeep, 0.25), roof2: mix(P.ochre, P.woodDeep, 0.4) } },
  /** Act III: snow over dark wood, warm light. */
  town: { ground: ground(P.gofun, P.mist, { ...snow, rock: mix(P.slate, P.mist, 0.3), rock2: mix(P.slate, P.indigo, 0.4) }), built: { ...built, wood: mix(P.wood, P.woodDeep, 0.4), wood2: P.barkDeep, roof: mix(P.roof, P.indigo, 0.5), roof2: P.indigo } },
  /** Act IV: high, bare, dawn. */
  summit: { ground: ground(P.gofun, P.mist, { ...snow, rock: mix(P.stoneDeep, P.azuritePale, 0.35) }), built },
} satisfies Record<string, Palette>;

/** A set made from the paint box of one place. */
export function placePal(name: PlaceName): Palette {
  const q: Paints = PALETTE[name], act = q.ground === P.gofun ? (q.accent === P.ember || q.accent === P.lantern ? acts.town : acts.summit) : q.water === P.azurite || q.water === P.lapis || q.water === P.azuritePale ? acts.river : acts.autumn;
  return { ground: { ...act.ground, turf: q.ground, turf2: q.ground2 }, built: act.built };
}
type Names = keyof typeof acts | PlaceName;
export const PAL: Record<Names, Palette> = { ...acts, ...(Object.fromEntries((Object.keys(PALETTE) as PlaceName[]).map((n) => [n, placePal(n)])) as Record<PlaceName, Palette>) };
export type PaletteName = keyof typeof PAL;
