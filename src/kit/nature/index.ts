/** The nature kit. Scenes import from here. See nature.ts for how to use it. */
import type { Part, V2, V3 } from '../geo';
import { NatureBase, type PlantOpts } from './nature';
import * as T from './trees';
import * as D from './ground';
import * as F from './far';
import type { Water } from './water';

export class Nature extends NatureBase {
  /** 松 */ pine(at: V2 | V3, o: PlantOpts & T.PineOpts = {}): Part { return this.stand(at, o, (r) => T.pine(this, r, o)); }
  /** 紅葉 */ maple(at: V2 | V3, o: PlantOpts & T.MapleOpts = {}): Part { return this.stand(at, o, (r) => T.maple(this, r, o)); }
  /** 杉 */ cedar(at: V2 | V3, o: PlantOpts & T.CedarOpts = {}): Part { return this.stand(at, o, (r) => T.cedar(this, r, o)); }
  /** 樅 */ fir(at: V2 | V3, o: PlantOpts & T.FirOpts = {}): Part { return this.stand(at, o, (r) => T.fir(this, r, o)); }
  /** The tree that stands like 木. Face it to the camera with yaw. */ ki(at: V2 | V3, o: PlantOpts & T.KiOpts = {}): Part { return this.stand(at, o, (r) => T.ki(this, r, o)); }
  /** 林 (2) or 森 (3), read from the camera side. */ kiGroup(at: V2 | V3, count: 2 | 3, o: PlantOpts & T.KiOpts = {}): Part { return this.stand(at, o, () => { for (const [i, t] of T.kiGroup(count, o.h ?? 5).entries()) { const { seed, yaw, scale, ...rest } = o; void yaw; void scale; this.ki(t.at, { ...rest, seed: (seed ?? 1) * 7 + i, h: t.h, width: t.width, dot: t.dot }); } }); }
  /** 竹 */ bamboo(at: V2 | V3, o: PlantOpts & T.BambooOpts = {}): Part { return this.stand(at, o, (r) => T.bamboo(this, r, o)); }
  /** 柳 */ willow(at: V2 | V3, o: PlantOpts & T.WillowOpts = {}): Part { return this.stand(at, o, (r) => T.willow(this, r, o)); }
  /** 桜 */ cherry(at: V2 | V3, o: PlantOpts & T.BlossomOpts = {}): Part { return this.stand(at, o, (r) => T.cherry(this, r, o)); }
  /** 梅 */ plum(at: V2 | V3, o: PlantOpts & T.BlossomOpts = {}): Part { return this.stand(at, o, (r) => T.plum(this, r, o)); }
  /** 柿 */ persimmon(at: V2 | V3, o: PlantOpts & { h?: number; fruit?: number } = {}): Part { return this.stand(at, o, (r) => T.persimmon(this, r, o)); }
  /** A dead bough from a to b (world positions), radius in metres. */ timber(a: V3, b: V3, radius: number, o: PlantOpts & T.TimberOpts = {}): Part { return this.stand([0, 0, 0], o, (r) => T.timber(this, r, a, b, radius, o)); }
  stump(at: V2 | V3, o: PlantOpts & { r?: number; h?: number } = {}): Part { return this.stand(at, o, (r) => T.stump(this, r, o)); }
  /** 葦 */ reeds(at: V2 | V3, o: PlantOpts & D.ReedOpts = {}): Part { return this.stand(at, o, (r) => D.reeds(this, r, o)); }
  /** 石 */ rock(at: V2 | V3, o: PlantOpts & D.RockOpts = {}): Part { return this.stand(at, o, (r) => D.rock(this, r, o)); }
  /** 薄 */ pampas(at: V2 | V3, o: PlantOpts & D.PampasOpts = {}): Part { return this.stand(at, o, (r) => D.pampas(this, r, o)); }
  /** 山, a relief that faces +Z: put it far away, turn it to the camera. */ yama(at: V2 | V3, o: PlantOpts & F.YamaOpts = {}): Part { return this.distant(at, o, (r) => F.yama(this, r, o)); }
  /** A hill range facing +Z. */ ridge(at: V2 | V3, o: PlantOpts & F.RidgeOpts = {}): Part { return this.distant(at, o, (r) => F.ridge(this, r, o)); }
  /** A rock wall facing +Z. */ cliff(at: V2 | V3, o: PlantOpts & F.CliffOpts = {}): Part { return this.stand(at, o, (r) => F.cliff(this, r, o)); }
  /** 川: three falls down a cliff, shaped like the three strokes. Water goes into `w`. */ kawa(at: V2 | V3, w: Water, o: PlantOpts & F.KawaOpts & { water?: number } = {}): Part { const p: V3 = at.length === 3 ? at : [at[0], this.ground(at[0], at[1]), at[1]]; return this.stand(p, o, (r) => F.kawa(this, r, w, p, o)); }
  /** A cloud band facing +Z. */ cloud(at: V2 | V3, o: PlantOpts & F.CloudOpts = {}): Part { return this.distant(at, o, (r) => F.cloud(this, r, o)); }
  /** A wedge of geese facing +Z. */ geese(at: V2 | V3, o: PlantOpts & F.BirdOpts = {}): Part { return this.distant(at, o, (r) => F.geese(this, r, o)); }
  /** 棚田 stacked paddies. Returns the levels in world positions (yaw and scale are ignored). */ terraces(at: V2 | V3, o: PlantOpts & D.TerraceOpts = {}): D.TerraceLevel[] { const p: V3 = at.length === 3 ? at : [at[0], this.ground(at[0], at[1]), at[1]]; let L: D.TerraceLevel[] = []; const { yaw: _y, scale: _s, ...rest } = o; this.stand(p, rest, (r) => { L = D.terraces(this, r, rest); }); return L.map((l) => ({ y: l.y + p[1], outline: l.outline.map(([x, z]) => [x + p[0], z + p[2]] as const) })); }
  /** 稲 rows of rice inside an outline [x, z], growing at height y. */ rice(poly: readonly V2[], y: number, o: PlantOpts & D.RiceOpts = {}): Part { return this.stand([0, 0, 0], o, (r) => D.rice(this, r, poly, y, o)); }
  tuft(at: V2 | V3, o: PlantOpts & D.TuftOpts = {}): Part { return this.stand(at, o, (r) => D.tuft(this, r, [0, 0, 0], o)); }
  /** Grass over an area (outline in x, z). */
  meadow(poly: readonly V2[], count: number, o: PlantOpts & Parameters<typeof D.meadow>[4] = {}): Part { return this.stand([0, 0, 0], o, (r) => D.meadow(this, r, poly, count, o)); }
}
export { Strokes, type StrokeOpts } from './strokes';
export { Leaves, leafMaterial, SHAPE, type LeafHooks, type LeafOpts, type Shape } from './leaves';
export { near, type NearOpts } from './near';
export { afloat, birds, fireflies, type AfloatOpts, type BirdsOpts, type FirefliesOpts } from './air';
export { Water, type FlowOpts, type WaterOpts } from './water';
export { PAL, SEASONS, type Season } from './pal';
export type { NatureOpts, Planted, PlantOpts } from './nature';
