/**
 * Nature — everything that grows, flows or lies about. Collects a whole landscape and turns it into a handful of draw calls:
 * one solid mesh, one of leaf cards, one of brush strokes, one of needles.
 *
 *   const n = new Nature(ctx, { word: ctx.ch('木'), season: 'autumn', ground: land });
 *   n.pine([3, -2], { h: 6, lean: 0.3 });
 *   n.maple([-4, 1], { h: 4, seed: 2 });
 *   n.rock([2, 3], { r: 0.6, word: ctx.ch('石') });
 *   n.done();
 *
 * Positions are [x, z] (stands on `ground`) or [x, y, z]. Every plant takes seed, yaw, scale, word, season. Same seed, same plant.
 * For something that must move, hide or grow by itself, give it its own Nature and keep what done() returns.
 */
import { type Mesh } from 'three';
import { Geo, rng, type Part, type Rng, type V2, type V3 } from '../geo';
import type { SceneCtx } from '../../core/scene';
import { Leaves } from './leaves';
import { Strokes } from './strokes';
import type { Season } from './pal';

export interface NatureOpts { seed?: number; word?: number; season?: Season; /** Height of the ground, so that plants can be placed by [x, z]. */ ground?: (x: number, z: number) => number }
export interface PlantOpts { seed?: number; yaw?: number; scale?: number; word?: number; season?: Season }
export interface Planted { solid: Mesh | null; leaves: Mesh | null; strokes: Mesh | null; needles: Mesh | null; tris: number }

export class NatureBase {
  readonly g: Geo;
  readonly ink = new Strokes();
  readonly leaf = new Leaves();
  readonly needle = new Leaves('ink');
  /** Channel and season of the plant being built. */
  word: number; season: Season;
  readonly ground: (x: number, z: number) => number;
  private count = 0;
  constructor(readonly ctx: SceneCtx, readonly o: NatureOpts = {}) {
    this.g = new Geo(o.seed ?? 1); this.word = o.word ?? 0; this.season = o.season ?? 'autumn'; this.ground = o.ground ?? (() => 0);
  }
  /** Build something around the origin, then stand it where it belongs. */
  stand(at: V2 | V3, o: PlantOpts, fn: (r: Rng, seed: number) => void): Part {
    const seed = o.seed ?? ++this.count, w = this.word, s = this.season, a = this.ink.nv, b = this.leaf.n, c = this.needle.n;
    this.word = o.word ?? w; this.season = o.season ?? s;
    const part = this.g.group(() => fn(rng(seed * 131 + 7), seed), { word: this.word });
    const p: V3 = at.length === 3 ? at : [at[0], this.ground(at[0], at[1]), at[1]], k = o.scale ?? 1, yaw = o.yaw ?? 0;
    part.scale(k).rotY(yaw).at(p); this.ink.place(a, p, yaw, k); this.leaf.place(b, p, yaw, k); this.needle.place(c, p, yaw, k);
    this.word = w; this.season = s;
    return part;
  }
  get tris(): number { return this.g.tris + this.ink.tris + this.leaf.tris + this.needle.tris; }
  /** Put it all into the scene. */
  done(o: { shadow?: boolean } = {}): Planted {
    const tris = this.tris;
    return { solid: this.g.nv ? this.ctx.add(this.g, o.shadow === undefined ? {} : { shadow: o.shadow }) : null, leaves: this.leaf.mesh(this.ctx), strokes: this.ink.mesh(this.ctx), needles: this.needle.mesh(this.ctx), tris };
  }
}
