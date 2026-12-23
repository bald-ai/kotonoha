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
import { Mesh } from 'three';
import { farMaterial } from './far';
import { clamp, Geo, lerp, rng, smoothstep, type Part, type Rng, type V2, type V3 } from '../geo';
import type { SceneCtx } from '../../core/scene';
import { Leaves } from './leaves';
import { Strokes } from './strokes';
import type { Season } from './pal';

export interface NatureOpts { seed?: number; word?: number; season?: Season; /** Height of the ground, so that plants can be placed by [x, z]. */ ground?: (x: number, z: number) => number }
export interface PlantOpts { seed?: number; yaw?: number; scale?: number; word?: number; season?: Season }
export interface Planted { solid: Mesh | null; /** ridges, mountains, clouds */ far: Mesh | null; leaves: Mesh | null; strokes: Mesh | null; needles: Mesh | null; tris: number;
  /** Only with done({ grow: foot }): 0 = nothing there, 1 = full size. Shoots up first, then fills out, then opens its leaves. Costs nothing while you don't call it. */
  grow: (k: number) => void }

export class NatureBase {
  /** Where solids go. Swapped for `farG` while something far away is being built. */
  g: Geo;
  private readonly farG: Geo;
  private readonly nearG: Geo;
  readonly ink = new Strokes();
  readonly leaf = new Leaves();
  readonly needle = new Leaves('ink');
  /** Channel and season of the plant being built. */
  word: number; season: Season;
  readonly ground: (x: number, z: number) => number;
  private count = 0;
  constructor(readonly ctx: SceneCtx, readonly o: NatureOpts = {}) {
    this.g = this.nearG = new Geo(o.seed ?? 1); this.farG = new Geo((o.seed ?? 1) + 50); this.word = o.word ?? 0; this.season = o.season ?? 'autumn'; this.ground = o.ground ?? (() => 0);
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
  /** Like stand, for scenery beyond the shadows: ridges, mountains, clouds. */
  distant(at: V2 | V3, o: PlantOpts, fn: (r: Rng, seed: number) => void): Part { this.g = this.farG; try { return this.stand(at, o, fn); } finally { this.g = this.nearG; } }
  get tris(): number { return this.nearG.tris + this.farG.tris + this.ink.tris + this.leaf.tris + this.needle.tris; }
  /** Put it all into the scene. */
  done(o: { shadow?: boolean; /** the foot of a plant that will grow: see Planted.grow */ grow?: V3 } = {}): Planted {
    const tris = this.tris; let far: Mesh | null = null;
    if (this.farG.nv) { // not through ctx.add: it would stretch the shadow map over the whole horizon and blur every shadow near the player
      far = new Mesh(this.farG.bake(), farMaterial()); far.matrixAutoUpdate = far.matrixWorldAutoUpdate = false; this.ctx.scene.add(far);
    }
    const p: Planted = { solid: this.g.nv ? this.ctx.add(this.g, o.shadow === undefined ? {} : { shadow: o.shadow }) : null, far, leaves: this.leaf.mesh(this.ctx), strokes: this.ink.mesh(this.ctx), needles: this.needle.mesh(this.ctx), tris, grow: () => { /* not asked for */ } };
    if (o.grow) p.grow = grower(this.ctx, p, o.grow);
    return p;
  }
}

/** Drives the matrices of one plant. The shadow follows, so the still shadow map is redrawn while it grows. */
function grower(ctx: SceneCtx, p: Planted, foot: V3): (k: number) => void {
  const all = [p.solid, p.leaves, p.strokes, p.needles].filter((m): m is Mesh => !!m);
  for (const m of all) { m.matrixWorldAutoUpdate = true; m.frustumCulled = false; for (const c of ctx.castStill.children) if (c.userData.of === m) { c.matrixWorldAutoUpdate = true; c.frustumCulled = false; } }
  const [x, y, z] = foot, back = (t: number) => { const q = t - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; };
  return (k) => {
    k = clamp(k, 0, 1);
    const h = k <= 0 ? 0 : back(clamp(k / 0.72, 0, 1)), w = lerp(0.25, 1, smoothstep(0.05, 0.9, k)) * Math.min(1, h * 3), open = smoothstep(0.42, 1, k);
    for (let i = 0; i < all.length; i++) { const m = all[i]; m.visible = k > 0.001; const e = m.matrixWorld.elements; e[0] = e[10] = w; e[5] = h; e[12] = x * (1 - w); e[13] = y * (1 - h); e[14] = z * (1 - w); e[3] = m === p.leaves || m === p.needles ? 1 - open : 0; }
    ctx.app.shadows.dirty = true;
  };
}
