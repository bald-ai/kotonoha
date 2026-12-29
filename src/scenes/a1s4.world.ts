/**
 * I-4, the place and everybody in it, without the rules: what the play code (a1s4.play.ts) can move, fill, plough and colour.
 */
import { Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import type { MoodSpec } from '../core/mood';
import { MOODS } from '../core/mood';
import { Child, Father, Mother, type Courier } from '../chars';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { lerp, type V3 } from '../kit/geo';
import { buildLand, floorAt, type Valley, type Words } from './a1s4.land';
import { AT, CROSS, HER, HOME, POND, STACKS, Y, rim } from './a1s4.plan';
import { Furrows, Mist, Through, soil } from './a1s4.plough';
import { green } from './a1s4.green';
import { Band, Kite, Plug, buildThings, racks, strawBoot, tie, type Things } from './a1s4.props';
import { Water } from './a1s4.water';

/** Late in the day, and then the evening that comes while he wades uphill. */
export const DAY: Partial<MoodSpec> = { ...MOODS.goldenHour, sunYaw: -80, sunPitch: 24, cast: 0.9, wind: 0.35, leaves: 0, fogNear: 10, fogFar: 60, mist: 0.8, mistTop: -1.5, horizon: 0.80, discX: 0.72, discY: 0.90, discR: 0.05 };
/** The morning before anything has a name: paper like straw, blue shadows of a low sun, and mist on the terraces, so that the three people, the rope and the plough stand clear before it. The rice field drinks it (DAY). */
export const MORNING: Partial<MoodSpec> = { ...DAY, paper: '#fcefd8', ink: '#25204a', sunPitch: 15, cast: 1, fogNear: 7, fogFar: 64, mist: 0.62, mistTop: 2.6 };
export const EVENING: Partial<MoodSpec> = { ...DAY, sunYaw: -64, sunPitch: 15, skyLow: '#ffb38a', skyHigh: '#8fbfb9', fog: '#f8cdb4', light: '#ffd6a6', shade: '#8f83bb', discY: 0.845, wind: 0.16 };
export const GOLD: Partial<MoodSpec> = { ...EVENING, skyLow: '#ffc069', skyHigh: '#c99a86', fog: '#ffdba0', light: '#ffe0a0', shade: '#a48bb4', glow: 1, wind: 0.05 };

const SKIN = 0.30;
/** The child faces us when it opens its arms, only its head turns to her: a round head, two arms, that is 子. */
export const OPEN = -0.28;
/** She sits in the tub half turned to us, half to the child. */
export const FACE = 0.98;
/** With the child in her arms one sees her face. */
export const NEAR = 0.42;

export class Terraces {
  w!: Words; v!: Valley & { things: Things };
  mother!: Mother; father!: Father; child!: Child;
  kite!: Kite; water!: Water; furrows!: Furrows; through!: Through; band!: Band; plug!: Plug; boot!: ReturnType<typeof strawBoot>; tie!: ReturnType<typeof tie>;
  private haze!: Mist;
  mist(at: V3, size: number, seconds: number): void { void this.haze.at(at, size, seconds); }
  /** Where the string is tied: round the child's middle. */
  private readonly hand = new Vector3();
  /** His open hand, and her teeth: leaves hang there. */
  readonly palm = { pos: new Vector3() }; readonly teeth = { pos: new Vector3() };
  /** Where the leaf lies that came out of the wall. */
  readonly fallen = { pos: new Vector3() };
  /** The child's own place, at its shoulder. */
  readonly slip = { pos: new Vector3() };
  /** Bucket in its arms (1) or beside it (0). */
  hugging = 1; private hug = 1;
  /** The tub rocks: how much, and it settles by itself. */
  rock = 0; private rockT = 0;
  /** She sits in the tub and goes where it goes. */
  aboard = false;
  /** The boot floats. */
  afloat = false;
  constructor(readonly ctx: SceneCtx) {}
  get her(): Courier { return this.ctx.player as Courier; }

  async build(): Promise<this> {
    const { ctx } = this, w = (this.w = { field: ctx.ch('田'), strength: ctx.ch('力'), man: ctx.ch('男'), woman: ctx.ch('女'), child: ctx.ch('子'), fond: ctx.ch('好') });
    // people first: while there is no floor plan yet, nobody has to look for a place on it
    this.mother = ctx.actor(new Mother({ word: w.woman }), [...AT.mother], HER.yaw); await ctx.breathe();
    this.father = ctx.actor(new Father({ word: w.man }), [...AT.father], 0.16); await ctx.breathe();
    this.child = ctx.actor(new Child({ word: w.child }), [...AT.child], HOME); await ctx.breathe();
    for (const a of [this.mother, this.father, this.child]) a.nav = null; // they stand where we say, floor or no floor
    this.mother.pos.set(...AT.mother); this.father.pos.set(...AT.father); this.child.pos.set(...AT.child);
    this.mother.settle('dam'); this.father.settle('stuck'); this.child.settle('hug'); this.child.grip = 0.15;
    this.v = await buildLand(ctx, w, (st) => buildThings(ctx, w, st)); await ctx.breathe();
    this.kite = new Kite(ctx, w); await ctx.breathe();
    this.furrows = new Furrows(ctx, w); await ctx.breathe();
    this.through = new Through(ctx); this.haze = new Mist(ctx); this.band = new Band(ctx, this.her); this.plug = new Plug(ctx, w); this.boot = strawBoot(ctx, w); this.tie = tie(ctx, 0.30); await ctx.breathe();
    this.water = new Water(ctx, w); await ctx.breathe();
    for (const p of [this.mother.body, this.child.body, this.her.body]) this.water.person(p);
    this.water.thing(this.v.things.tub); await ctx.breathe();
    // two racks, far apart, and between them straw in ones, twos and threes
    racks(ctx, w, [{ at: [-4.9, 1.5, -13.6], yaw: 0.10, n: 13 }, { at: [-20.4, 3.15, -14.6], yaw: 0.86, n: 9 }],
      STACKS);
    await green(ctx, w, this.v); await ctx.breathe();
    ctx.onUpdate((dt) => this.update(dt));
    return this;
  }

  private update(dt: number): void {
    const { child, kite, father, mother } = this, th = this.v.things;
    child.body.point('chest', WAIST, this.hand); kite.update(dt, this.hand, this.ctx.mood.num('wind')); this.plug.update(dt); this.water.update(); this.through.update(dt);
    // its place hangs at its shoulder and not on the string: one sees who gets the word, and it keeps still while the kite pulls
    this.slip.pos.set(child.pos.x + 1.10, child.pos.y + 1.50, child.pos.z + 0.34);
    // the bucket is in its arms, or stands where it was put down
    this.hug += (this.hugging - this.hug) * Math.min(1, dt * 7); const b = th.bucket, s = Math.sin(child.yaw), c = Math.cos(child.yaw), k = this.hug;
    if (this.keepBucket) { b.position.set(lerp(AT.bucket[0], child.pos.x + s * SKIN, k), lerp(0, child.pos.y + 0.10, k), lerp(AT.bucket[2], child.pos.z + c * SKIN, k)); b.rotation.y = child.yaw * k; }
    father.body.point('handR', PALM, this.palm.pos); this.palm.pos.y += 0.16; mother.body.point('head', LIPS, this.teeth.pos);
    // the tub
    this.rockT += dt; this.rock *= Math.exp(-dt * 1.6); const tub = th.tub; tub.rotation.x = 0.16 * this.rock * Math.sin(this.rockT * 7); tub.rotation.z = 0.16 * this.rock * Math.sin(this.rockT * 8.3 + 1); if (this.aboard) { tub.rotation.z += 0.03 * Math.sin(this.rockT * 1.3); tub.position.y = this.tubY + 0.025 * Math.sin(this.rockT * 1.7); mother.pos.set(tub.position.x, tub.position.y + 0.09, tub.position.z); }
    if (this.afloat) { const m = this.boot, t = this.rockT; m.position.set(2.75 + 0.35 * Math.sin(t * 0.11), Y.water - 0.04 + 0.012 * Math.sin(t * 1.5), -2.95 + 0.18 * Math.cos(t * 0.13)); m.rotation.set(-0.12 + 0.05 * Math.sin(t * 1.2), 0.7 + t * 0.05, 0.07 * Math.sin(t * 0.9)); }
  }
  /** False while the bucket has better things to do. */
  keepBucket = true;
  tubY: number = AT.tub[1];

  // ─────────────────────────────────────────── small things that happen

  /** The slab falls from the warm stone, turning, onto the ledge. */
  async drop(): Promise<void> {
    const a = this.v.things.carved.at, p = rim(115, POND.r + 0.80), q = this.fallen.pos;
    fx.puff([a[0], a[1], a[2]], { size: 0.35, n: 5, quiet: true });
    await this.ctx.tween(1.1, (k) => { q.set(lerp(a[0], p[0], k) + 0.16 * Math.sin(k * 9) * (1 - k), lerp(a[1] + 0.2, Y.ledge + 0.36, k * k * (3 - 2 * k)), lerp(a[2], p[1], k)); }, ease.linear);
  }
  dropped(): void { const p = rim(115, POND.r + 0.80); this.fallen.pos.set(p[0], Y.ledge + 0.36, p[1]); }
  /** All stones in the valley hop: whoever is not held down by something. */
  hopAll(h = 0.16): void { const { child, plug } = this; if (!child.air) child.hop(h * 1.5); this.rock = Math.max(this.rock, 0.8); plug.shake(); this.kite.nod(); }

  /** Where he and the plough are while the brush moves. */
  furrow(n: number, k: number, speed: number, out: { x: number; z: number; yaw: number }): void {
    const { furrows, v } = this, p = furrows.at(n, k, out), pl = v.things.plough, s = Math.sin(p.yaw), c = Math.cos(p.yaw), her = this.her;
    pl.position.set(p.x - s * 0.55, floorAt(p.x, p.z) * 0.4 + 0.02 + (speed > 0.3 ? 0.03 * Math.sin(this.ctx.time * 31) : 0), p.z - c * 0.55); pl.rotation.y = p.yaw;
    const x = p.x + s * 2.05, z = p.z + c * 2.05; her.pos.set(x, floorAt(x, z), z); her.yaw = p.yaw; her.scarf.pull[0] = -s; her.scarf.pull[1] = -0.30; her.scarf.pull[2] = -c;
    if (speed > 0.5) soil(p.x, p.z, p.yaw, speed);
  }

  /** The tub on its way: from the terrace, over the edge, onto the field, across the new bank. k 0..1 over the whole ride. */
  ride(k: number, out: { x: number; y: number; z: number }): void {
    const P = RIDE; let i = 0; while (i < P.length - 2 && P[i + 1][0] < k) i++;
    const a = P[i], b = P[i + 1], t = Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0]))), hop = b[4] * 4 * t * (1 - t); out.x = lerp(a[1], b[1], t); out.y = lerp(a[2], b[2], b[4] < 0 ? t * t : t) + Math.max(0, hop); out.z = lerp(a[3], b[3], t);
  }

  /** Everything as it is after these things have happened. For coming back, and for pictures. */
  apply(s: { ploughed: boolean; family: boolean; water: boolean; dear: boolean; strong: boolean }): void {
    const { mother, father, child, water, plug, v, ctx } = this, tub = v.things.tub;
    this.band.wear(s.strong); this.furrows.set(s.ploughed ? 1 : 0); ctx.mood.set(s.ploughed || ctx.named('田') ? DAY : MORNING);
    if (s.ploughed) { this.boot.visible = true; father.boots = false; v.things.plough.position.set(7.4, 0.02, -1.6); v.things.plough.rotation.y = 0.5; }
    if (s.ploughed && !s.family) { father.settle('stand'); father.stop(); father.pos.set(CROSS[0], Y.ridge, CROSS[1]); father.yaw = 0.16; }
    if (s.family) { const p = rim(HER.deg, POND.r + 0.44); father.pos.set(p[0], Y.ledge, p[1]); father.yaw = HER.yaw; father.settle('dam'); ctx.mood.set(EVENING); mother.pos.set(...AT.wait); mother.yaw = HER.yaw - 0.3; mother.settle('stand'); if (!s.water) plug.loose(1); }
    if (s.water) {
      water.full(); water.mirror(true); water.wet(0, 0); v.mud.visible = false; plug.lie([...AT.cork]); this.afloat = true; mother.settle(s.dear ? 'tub' : 'armsTo'); mother.yaw = s.dear ? NEAR : FACE; this.aboard = true;
      const at: V3 = s.dear ? AT.there : AT.gap; tub.position.set(...at); this.tubY = at[1]; this.keepBucket = false; v.things.bucket.position.set(...AT.bucket);
      child.pos.set(...AT.arms); child.yaw = OPEN; child.settle('armsOut'); child.lookAt(mother); this.kite.home.set(AT.arms[0] + 2.2, 7.4, AT.arms[2] - 9.5); this.kite.pos.copy(this.kite.home);
    }
    if (s.dear) { this.embrace(); ctx.mood.set(GOLD); }
  }
  /** The child has its arms round as much of her as it can reach. */
  embrace(): void { const { child } = this, B = AT.there; child.stop(); child.pos.set(B[0] + 0.66, Y.ridge, B[2] + 0.50); child.yaw = -1.75; child.lookAt(null); child.grip = 0.3; child.settle('hug'); }
  /** One foot on the new bank after the other. */
  sound(at: V3, name: Parameters<typeof audio.sfx>[0], o: Parameters<typeof audio.sfx>[1] = {}): void { fx.sound(name, at, o); }
}
const WAIST: V3 = [0, 0.20, 0.02], PALM: V3 = [-0.545, 0.375, 0.06], LIPS: V3 = [0.02, 1.02, 0.42];
/** k, x, y, z, how high the hop towards this point is (below 0: it falls). */
const RIDE: readonly (readonly [number, number, number, number, number])[] = [
  [0, AT.tub[0], AT.tub[1], AT.tub[2], 0], [0.10, 9.1, AT.tub[1], -7.55, 0.22], [0.26, 7.95, AT.tub[1] + 0.02, -7.35, 0.05], [0.40, 6.0, Y.water - 0.13, -6.95, -1],
  [0.50, 4.6, Y.water - 0.13, -6.75, 0.45], [0.62, 1.9, Y.water - 0.13, -6.35, 0.08], [0.76, -0.6, Y.water - 0.13, -6.1, 0.62], [1, AT.gap[0], AT.gap[1], AT.gap[2], 0],
];
