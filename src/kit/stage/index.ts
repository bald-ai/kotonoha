/**
 * STAGE — compose a place from a few curves, with floors, blockers and lamps wired up for you.
 *
 *   const st = new Stage(ctx, { shot: shots.main, pal: 'trailhead' });
 *   const low  = st.land([[-12, 9], [8, 10], [6, 1], [-11, 2]], { y: 0 });
 *   const high = st.land([[1, 2], [12, 1], [12, -9], [2, -8]], { y: 1.4, side: 'wall' });
 *   st.steps([[0, 5], [2.4, 1]], low, high, { width: 2.4 });     // finds the edge of the upper ground by itself
 *   st.bridge(archBridge, { word: W.river }, [-6, 2], [6, 3]);   // so does a bridge, on both banks
 *   const gate = st.put(torii, { height: 4.6, word: W.gate }, [5, -4], -0.4);
 *   st.done();                                                  // meshes into the scene, nav, lights
 *
 * RULES OF THE PICTURE (docs/STAGE.md has the long version)
 *   one light, one goal: the brightest spot is behind the goal, nothing else stands there
 *   three depths: something dark against the lens, the place itself, mist
 *   heights differ by 0.6 m or more, so that every mass has an edge
 *   look at it 240 px wide: what do you see first?
 */
import { Geo, type V2, type V3 } from '../geo';
import type { NavPiece } from '../../core/nav';
import type { AddOptions, SceneCtx } from '../../core/scene';
import { place, type Built } from '../arch/common';
import { landShape, type Land, type LandOpts } from './land';
import { PAL, type Palette, type PaletteName } from './palette';
import { steps, steppingStones, trail, type StepsOpts, type StonesOpts, type TrailOpts, type Way } from './steps';
import { distTo, lengthOf, line as openLine, type Pt } from './shape';
import { Lens } from './lens';
import type { Shot } from '../../core/camera';
import type { BridgeOpts } from '../arch/bridges';

export * from './shape';
export * from './lens';
export * from './land';
export * from './steps';
export * from './water';
export * from './palette';

type Height = Land | number;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Maker = (g: Geo, o?: any) => Built;
export interface StageOpts { /** A set of pigments or its name: 'trailhead', 'ferry', ... (docs/ART.md §3) */ pal?: Palette | PaletteName; seed?: number; /** The shot the place is composed for: gives st.lens, and edges that face away from it are not built */ shot?: Shot }
export interface PutOpts { /** Height; default: the highest ground at that place. */ y?: number; scale?: number; /** Which mesh it goes into. Default 'built'. */ into?: string; /** Feet cannot pass. Default true. */ block?: boolean; /** Its floors (bridge decks) become walkable. Default true. */ walk?: boolean; /** Its lamps glow. Default true. */ light?: boolean; lightWord?: number }

export class Stage {
  readonly pal: Palette;
  readonly lands: Land[] = [];
  private geos = new Map<string, Geo>();
  /** Compose by eye: st.lens.xz(0.7, 0.6, 1.2). Only there when the stage knows its shot. */
  readonly lens: Lens;
  private readonly view: V2 | undefined;
  private late: (() => void)[] = [];
  private done_ = false;
  private readonly seed: number;
  constructor(readonly ctx: SceneCtx, o: StageOpts = {}) { this.pal = typeof o.pal === 'string' ? PAL[o.pal] : o.pal ?? PAL.autumn; this.seed = o.seed ?? 1; const s = o.shot ?? ctx.def?.shots.main; this.lens = new Lens(s ?? { look: [0, 0, 0], frame: [16, 9] }); if (o.shot) this.view = [Math.sin(this.lens.facing), Math.cos(this.lens.facing)]; }

  /** The mesh called `name` (one draw call each). 'ground' and 'built' exist by default; use others to split far or hidden regions. */
  geo(name = 'built'): Geo { let g = this.geos.get(name); if (!g) this.geos.set(name, (g = new Geo(this.seed + this.geos.size * 17))); return g; }

  /** A ground mass. walk: false = scenery only. */
  land(pts: readonly Pt[], o: LandOpts & { walk?: boolean; into?: string } = {}): Land & { nav: NavPiece | null } {
    const l = landShape(pts, { pal: this.pal, ...(this.view ? { view: this.view } : {}), ...o }, 1 + ((this.lands.length * 37 + 90) % 254)), nav = o.walk === false ? null : this.ctx.nav.area(l.walk, l.height), g = this.geo(o.into ?? 'ground');
    this.lands.push(l); this.late.push(() => { l.draw(g); });
    return Object.assign(l, { nav });
  }
  /** Height of the highest ground at a place (0 where there is none). */
  height(x: number, z: number): number { let y = -Infinity; for (const l of this.lands) if (l.y > y - 1 && l.contains(x, z)) y = Math.max(y, l.height(x, z)); return y === -Infinity ? 0 : y; }
  /** The highest ground at a place. */
  landAt(x: number, z: number): Land | undefined { let r: Land | undefined; for (const l of this.lands) if ((!r || l.y > r.y) && l.contains(x, z)) r = l; return r; }
  on(x: number, z: number): V3 { return [x, this.height(x, z), z]; }

  /**
   * Stairs between two grounds, walkable. Draw the line roughly from inside the one to inside the other, in either direction:
   * they end exactly where the higher ground begins.
   */
  steps(pts: readonly Pt[], from: Height, to: Height, o: StepsOpts & { into?: string } = {}): Way & { piece: NavPiece } {
    const y = (h: Height, p: V2) => (typeof h === 'number' ? h : h.height(p[0], p[1])), up = (typeof to === 'number' ? to : to.y) >= (typeof from === 'number' ? from : from.y), lo = up ? from : to, hi = up ? to : from;
    let p: V2[] = openLine(up ? pts : [...pts].reverse(), 0.12);
    if (typeof hi !== 'number') {
      let k = p.findIndex((q) => hi.contains(q[0], q[1]));
      if (k < 0) { const a = p[p.length - 2], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let s = 0.12; s < 5; s += 0.12) { const q: V2 = [b[0] + ((b[0] - a[0]) / l) * s, b[1] + ((b[1] - a[1]) / l) * s]; p.push(q); if (hi.contains(q[0], q[1])) { k = p.length - 1; break; } } }
      if (k === 0) throw new Error('Stage.steps: the line starts inside the higher ground. Begin it on the lower one.');
      if (k > 0) p = p.slice(0, Math.min(p.length, k + 2));
    }
    const rough: Pt[] = p.filter((_, i) => i % 6 === 0 || i === p.length - 1), a = p[0], b = p[p.length - 1], w = steps(this.geo(o.into ?? 'built'), rough, y(lo, a), y(hi, b), { pal: this.pal, ...o });
    if (lengthOf(p) < Math.abs(w.top[1] - w.foot[1]) * 1.05) console.warn(`Stage.steps: very steep (${lengthOf(p).toFixed(1)} m long, ${(w.top[1] - w.foot[1]).toFixed(1)} m high). Start further away from the edge.`);
    for (const h of [from, to]) if (typeof h !== 'number') this.notch(h, p, (o.width ?? 2) / 2);
    return Object.assign(w, { piece: this.ctx.nav.path(w.nav, w.width) });
  }
  /** A bridge from ground to ground: a and b lie anywhere on the two banks, the span is measured between their edges. */
  bridge<F extends (g: Geo, o?: BridgeOpts) => Built>(make: F, o: NonNullable<Parameters<F>[1]>, a: V2, b: V2, p: PutOpts & { /** how far each end reaches onto the bank. Default 0.3 */ over?: number } = {}): ReturnType<F> & { nav: NavPiece[]; floors: NavPiece[] } {
    const A = this.landAt(a[0], a[1]), B = this.landAt(b[0], b[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], over = (p.over ?? 0.3) / L;
    let t0 = 0, t1 = 1; if (A) while (t0 < 0.95 && A.contains(...at(t0))) t0 += 0.01; if (B) while (t1 > t0 + 0.02 && B.contains(...at(t1))) t1 -= 0.01;
    t0 -= over; t1 += over;
    const m = at((t0 + t1) / 2), e0 = at(t0), e1 = at(t1), y = p.y ?? Math.max(A ? A.height(...e0) : 0, B ? B.height(...e1) : 0);
    return this.put(make, { ...o, span: (t1 - t0) * L }, [m[0], y, m[1]], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), p);
  }
  /** A worn path on the ground. Only paint: the ground is walkable already. */
  trail(pts: readonly Pt[], o: TrailOpts & { into?: string } = {}) { const l = this.landAt(pts[0][0], pts[0][1]) ?? this.landAt(pts[pts.length - 1][0], pts[pts.length - 1][1]); return trail(this.geo(o.into ?? 'ground'), pts, (x, z) => this.height(x, z), { pal: this.pal, ...(l ? { id: l.id } : {}), ...o }); }
  /** Stepping stones. walk: true when they cross water. */
  stones(pts: readonly Pt[], o: StonesOpts & { y?: number; walk?: boolean; into?: string } = {}): Way & { piece: NavPiece | null } {
    const w = steppingStones(this.geo(o.into ?? 'built'), pts, o.y ?? ((x, z) => this.height(x, z)), { pal: this.pal, ...o });
    return Object.assign(w, { piece: o.walk ? this.ctx.nav.path(w.nav, w.width) : null });
  }
  /** Any builder from src/kit/arch, put on the ground at [x, z]. Returns what it handed back, in world coordinates. */
  put<F extends Maker>(make: F, o: NonNullable<Parameters<F>[1]>, at: V2 | V3, yaw = 0, p: PutOpts = {}): ReturnType<F> & { nav: NavPiece[]; floors: NavPiece[] } {
    const pos: V3 = at.length === 3 ? (at as V3) : [at[0], p.y ?? this.height(at[0], at[1]), at[1]], b = place(make(this.geo(p.into), { pal: this.pal, ...o }) as ReturnType<F>, pos, yaw, p.scale ?? 1), nav: NavPiece[] = [], floors: NavPiece[] = [];
    if (p.block !== false) for (const f of b.block) nav.push(this.ctx.nav.block(f, { y: [pos[1] - 1.2, pos[1] + 1.2] }));
    if (p.walk !== false) for (const w of b.walk) { floors.push(this.ctx.nav.path(w.nav, w.width)); for (const l of this.lands) this.notch(l, w.nav.map((q) => [q[0], q[2]] as const), w.width / 2 + 0.2); }
    if (p.light !== false) for (const l of b.lights) this.ctx.light(l.at, { r: l.r, ...(l.color ? { color: l.color } : {}), ...(p.lightWord !== undefined ? { word: p.lightWord } : o.word !== undefined ? { word: o.word } : {}) });
    return Object.assign(b, { nav, floors });
  }
  /** Keeps the side of a ground plain wherever a way crosses its edge. */
  private notch(l: Land, way: readonly V2[], half: number): void {
    for (let i = 1; i < way.length; i++) for (let k = 0; k <= 6; k++) { const x = way[i - 1][0] + ((way[i][0] - way[i - 1][0]) * k) / 6, z = way[i - 1][1] + ((way[i][1] - way[i - 1][1]) * k) / 6; if (distTo(l.outline, x, z) < 0.5) l.notches.push({ x, z, r: half + 0.35 }); }
  }
  /**
   * done() in slices: `await st.finish()` pauses between the pieces (ground masses, then meshes), so that no block of the build gets long.
   * `with_` gives a mesh a material of its own, by name: { ground: { material: worldMaterial({ … }) } }.
   */
  async finish(with_: Readonly<Record<string, AddOptions>> = {}): Promise<void> {
    for (const f of this.late.splice(0)) { f(); await this.ctx.breathe(); }
    for (const [name, g] of [...this.geos]) if (g.tris) { this.ctx.add(g, { shadow: !name.startsWith('far'), ...with_[name] }); this.geos.delete(name); await this.ctx.breathe(); }
    this.done();
  }
  /** Hands everything to the scene. Call once, at the end. Meshes named 'far...' cast no shadow. */
  done(): void {
    if (this.done_) throw new Error('Stage.done() was called twice');
    this.done_ = true;
    for (const f of this.late) f();
    // Nobody walks underneath a higher mass.
    for (const l of this.lands) this.ctx.nav.block(l.outline, { y: [-1e9, l.y - 0.5] });
    for (const [name, g] of this.geos) if (g.tris) this.ctx.add(g, { shadow: !name.startsWith('far') });
  }
}
