/** The nature kit. Scenes import from here. See nature.ts for how to use it. */
import type { Part, V2, V3 } from '../geo';
import { NatureBase, type PlantOpts } from './nature';
import * as T from './trees';
import * as D from './ground';

export class Nature extends NatureBase {
  /** 松 */ pine(at: V2 | V3, o: PlantOpts & T.PineOpts = {}): Part { return this.stand(at, o, (r) => T.pine(this, r, o)); }
  /** 紅葉 */ maple(at: V2 | V3, o: PlantOpts & T.MapleOpts = {}): Part { return this.stand(at, o, (r) => T.maple(this, r, o)); }
  /** 杉 */ cedar(at: V2 | V3, o: PlantOpts & T.CedarOpts = {}): Part { return this.stand(at, o, (r) => T.cedar(this, r, o)); }
  /** The tree that stands like 木. Face it to the camera with yaw. */ ki(at: V2 | V3, o: PlantOpts & T.KiOpts = {}): Part { return this.stand(at, o, (r) => T.ki(this, r, o)); }
  /** 林 (2) or 森 (3), read from the camera side. */ kiGroup(at: V2 | V3, count: 2 | 3, o: PlantOpts & T.KiOpts = {}): Part { return this.stand(at, o, () => { for (const [i, t] of T.kiGroup(count, o.h ?? 5).entries()) { const { seed, yaw, scale, ...rest } = o; void yaw; void scale; this.ki(t.at, { ...rest, seed: (seed ?? 1) * 7 + i, h: t.h, width: t.width, dot: t.dot }); } }); }
  /** 石 */ rock(at: V2 | V3, o: PlantOpts & D.RockOpts = {}): Part { return this.stand(at, o, (r) => D.rock(this, r, o)); }
  /** 薄 */ pampas(at: V2 | V3, o: PlantOpts & D.PampasOpts = {}): Part { return this.stand(at, o, (r) => D.pampas(this, r, o)); }
  tuft(at: V2 | V3, o: PlantOpts & D.TuftOpts = {}): Part { return this.stand(at, o, (r) => D.tuft(this, r, [0, 0, 0], o)); }
  /** Grass over an area (outline in x, z). */
  meadow(poly: readonly V2[], count: number, o: PlantOpts & Parameters<typeof D.meadow>[4] = {}): Part { return this.stand([0, 0, 0], o, (r) => D.meadow(this, r, poly, count, o)); }
}
export { Strokes, type StrokeOpts } from './strokes';
export { Leaves, SHAPE, type LeafOpts, type Shape } from './leaves';
export { PAL, SEASONS, type Season } from './pal';
export type { NatureOpts, Planted, PlantOpts } from './nature';
