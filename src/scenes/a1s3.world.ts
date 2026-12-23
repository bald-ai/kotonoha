/**
 * I-3, the place and everybody in it, without the rules: what the puzzle code (a1s3.play.ts) can move, grow, burn and colour.
 */
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import type { V3 } from '../kit/geo';
import { buildPlace, type Place, type Words } from './a1s3.place';
import { AT, Y } from './a1s3.plan';
import { carve, Guard, LEAN } from './a1s3.guard';
import { Hill, TIPS } from './a1s3.hill';
import { carpets, GrowTree, treeModel } from './a1s3.trees';
import { Wood } from './a1s3.wood';
import { Breath, Bursts, Flock, Shafts } from './a1s3.fx';
import { Lift, Moss, Mouse, Snores, Soot, Sprouts, Staff } from './a1s3.things';
import { CH_ALWAYS } from '../kit/geo';
import { Vector3 } from 'three';


export const LIGHT = { sunYaw: 146, sunPitch: 27 } as const;
/** How far the colour of each puddle reaches when nothing more has happened. */
const REACH = { rest: 4.4, one: 3.5, two: 3.5, three: 3.0, calm: 4.6 } as const;
/** Where the hill sleeps in the end: in the crown of a tree. */
export const NEST: V3 = [-4.6, 7.9, -8.6];

export class Grove {
  w!: Words; place!: Place; guard!: Guard; hill!: Hill;
  /** His tree, and the three on the terrace. */
  his!: GrowTree; trees!: [GrowTree, GrowTree, GrowTree];
  wood!: Wood; shafts!: Shafts; breath!: Breath; fx!: Bursts; birds!: Flock;
  /** The looking stone at the top of the stairs: it goes up with her on it. */
  lift!: Lift; staff!: Staff; sprouts!: Sprouts; moss!: Moss; mouse!: Mouse;
  /** On her face. */
  dirt!: Soot;
  soot(seconds: number): void { this.dirt.on(seconds); }
  /** 休 休 休 over his head. */
  zGuard!: Snores;
  /** What comes up when she plants 人 beside him. */
  clay!: Guard;
  /** Where things hang on the hill's rope: left slip, right slip, ring. They breathe with it. */
  readonly rope = [new Vector3(), new Vector3(), new Vector3()] as const;

  constructor(readonly ctx: SceneCtx) {}

  async build(): Promise<this> {
    const { ctx } = this, w = (this.w = { rest: ctx.ch('休'), hill: ctx.ch('火山'), calm: ctx.ch('休火山'), one: ctx.ch('一'), two: ctx.ch('二'), three: ctx.ch('三'), grove: ctx.ch('林'), wood: ctx.ch('森') });
    // people first: while there is no floor plan yet, nobody has to look for a place on it
    await carve(() => ctx.breathe()); await ctx.breathe(); this.guard = ctx.actor(new Guard({ word: w.rest }), [...AT.guard], 0); await ctx.breathe();
    this.hill = ctx.actor(new Hill({ word: w.hill }), [...AT.hill], 0); await ctx.breathe();
    this.clay = ctx.actor(new Guard({ word: CH_ALWAYS }), [AT.ringG[0], 0.06, AT.ringG[2]], 0); this.clay.scale = 0.40; this.clay.visible = false; await ctx.breathe();
    for (const a of [this.guard, this.hill, this.clay]) a.nav = null; // they stand where we say, floor or no floor
    const wave = Wood.waveUniform(); this.place = await buildPlace(ctx, w, wave); await ctx.breathe();
    const tree = treeModel(ctx, { h: 5.2, seed: 4 }); await ctx.breathe();
    this.his = new GrowTree(ctx, [...AT.ringG], tree, { scale: 0.98 });
    this.trees = [new GrowTree(ctx, [...AT.r1], tree, { scale: 1.02 }), new GrowTree(ctx, [...AT.r2], tree, { scale: 1.04, yaw: Math.PI }), new GrowTree(ctx, [...AT.r3], tree, { scale: 1.08, yaw: 0.08 })]; await ctx.breathe();
    const { low, terrace, st } = this.place, up = (x: number, z: number) => st.height(x, z);
    carpets(ctx, [{ at: [...AT.ringG], r: 4.4, count: 90, word: w.rest, height: low.height }, { at: [...AT.r1], r: 3.3, count: 60, word: w.one, height: terrace.height }, { at: [...AT.r2], r: 3.3, count: 60, word: w.two, height: terrace.height }, { at: [...AT.r3], r: 2.8, count: 40, word: w.three, height: up }]);
    this.wood = await new Wood(ctx, { word: w.wood, height: up, wave }).build(); await ctx.breathe();
    this.lift = new Lift(ctx, w.wood); this.staff = new Staff(ctx); this.sprouts = new Sprouts(ctx); this.dirt = new Soot(ctx); this.mouse = new Mouse(ctx); await ctx.breathe();
    this.moss = new Moss(ctx, w.grove, up); this.zGuard = new Snores(ctx); await ctx.breathe();
    this.shafts = new Shafts(ctx, LIGHT.sunYaw, LIGHT.sunPitch, [
      { at: [-6.4, 0, 3.4], w: 1.7, a: 0.40, l: 24 }, { at: [-1.6, 1.2, 1.2], w: 0.9, a: 0.30, l: 24 }, { at: [4.6, 2.4, -3.0], w: 1.9, a: 0.40, l: 22 }, { at: [-5.0, 2.4, -7.6], w: 1.3, a: 0.32, l: 22 }, { at: [8.6, 0, 3.6], w: 1.2, a: 0.28, l: 26 }, { at: [-8.0, 2, -16], w: 2.6, a: 0.38, l: 28 }, { at: [-17, 0, -24], w: 3.0, a: 0.34, l: 30 },
    ]);
    this.breath = new Breath(ctx); this.fx = new Bursts(ctx); this.birds = new Flock(ctx);
    const [ra, rb, tc] = TIPS, rc: V3 = [tc[0], tc[1] - 0.44, tc[2] + 0.04];
    ctx.onUpdate((dt) => { const h = this.hill, b = this.breath; h.crater(b.at); this.hang(ra, 0); this.hang(rb, 1); this.hang(rc, 2); b.smoke = h.base === 'sleep' && !h.act ? 0 : h.smoke; b.ring = h.base === 'sleep' && !h.act ? 1 : 0; b.update(dt, ctx.reveal.strength(w.hill)); });
    return this;
  }

  /** Paper on the twigs follows the big movements, not every breath: whatever moves has to be sent to the graphics card again. */
  private hang(rest: V3, i: 0 | 1 | 2): void {
    const h = this.hill, p = this.rope[i]; h.body.point('mid', rest, this.now);
    if (this.now.distanceToSquared(p) > (h.act ? 0.0001 : h.base === 'sleep' ? 0.02 : 0.002)) p.copy(this.now);
  }
  private readonly now = new Vector3();

  // ─────────────────────────────────────────── colour
  /** The puddle round a tree: colour that has run out over the ground and stopped. Things that stand in it have their colour, too. */
  private pool(ch: number, at: V3, r: number): void { const w = this.w, n = [w.rest, w.calm, w.one, w.two, w.three].indexOf(ch); if (n >= 0) this.place.pools[n * 4 + 2] = r; const a = this.ctx.reveal.a, i = ch * 4; a[i] = at[0]; a[i + 1] = at[1]; a[i + 2] = at[2]; a[i + 3] = r; this.ctx.reveal.b[ch * 2] = 1; }
  /** Once everything has its colour the pools are only ground like any other. */
  dry(): void { for (let n = 0; n < 5; n++) this.place.pools[n * 4 + 2] = 40; }
  /** It spreads to its full size. */
  async spill(which: 'rest' | 'one' | 'two' | 'three' | 'calm', seconds = 2.4): Promise<void> {
    const ch = this.w[which], at: V3 = which === 'rest' ? AT.ringG : which === 'one' ? AT.r1 : which === 'two' ? AT.r2 : which === 'three' ? AT.r3 : AT.hill, R = REACH[which] + (which === 'calm' ? 0 : 0);
    store.set(`named.${this.ctx.id}.${{ rest: '休', one: '一', two: '二', three: '三', calm: '休火山' }[which]}`);
    await this.ctx.tween(seconds, (k) => { this.pool(ch, at, Math.max(0.05, R * (0.18 * Math.min(1, k * 5) + 0.82 * k))); }, (t) => 1 - (1 - t) ** 2.4);
  }

  // ─────────────────────────────────────────── the guard
  /** His place at the tree, his back in its bark. */
  static bed(): { at: V3; yaw: number } { const yaw = -0.98; return { at: [AT.ringG[0] + Math.sin(yaw) * LEAN.out, 0, AT.ringG[2] + Math.cos(yaw) * LEAN.out + 0.34], yaw }; } // a hand's breadth in front of the trunk: the low bough passes behind his head, not through it
  asleep(): void { const b = Grove.bed(); this.guard.hasStaff = false; this.guard.place(b.at, b.yaw); this.guard.settle('sleep'); this.staff.lie(); this.snore(); }
  /** Small 休 rise from his nose, in front of the pale wall and not in front of his dark tree. */
  snore(): void { const b = Grove.bed(); this.zGuard.over([b.at[0] + 0.1, 2.5, b.at[2] + 0.75], 1, true, [-1.2, 2.3]); }

  /** Everything as it is after these things have happened. For coming back, and for pictures. */
  apply(s: { rest: boolean; named: boolean; calm: boolean; t: readonly [boolean, boolean, boolean]; wood: boolean }): void {
    const { ctx, w } = this, r = ctx.reveal;
    if (s.rest) { this.his.set(1); this.asleep(); this.pool(w.rest, AT.ringG, REACH.rest); }
    if (s.named) { r.set(w.hill, 1); this.hill.settle(s.calm ? 'sleep' : 'proud'); }
    if (s.calm) this.pool(w.calm, AT.hill, REACH.calm);
    ([['one', AT.r1], ['two', AT.r2], ['three', AT.r3]] as const).forEach(([k, at], i) => { if (s.t[i]) { this.trees[i].set(1); this.pool(w[k], at, REACH[k]); } });
    if (s.t[0] && s.t[1]) { r.set(w.grove, 1); this.moss.r = 99; }
    if (s.wood) {
      for (let c = 0; c <= 8; c++) r.set(c, 1); this.dry();
      this.wood.show(true); this.wood.wave = this.wood.waveFront = 400; this.hill.place([...NEST], 0.35); this.breath.size = 0.75; this.shafts.warm = 1; this.lift.y = Y.top;
    }
  }
}
