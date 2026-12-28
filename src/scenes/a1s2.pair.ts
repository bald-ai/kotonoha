/**
 * The two who live at the shrine, and what they do for each other. He is awake by day, she by night (or the other way round, nobody has asked).
 * In the last light of every day he fills the cup for whoever sleeps over there; in the last dark of every night she lights the fire for whoever
 * sleeps over there. Then they are asleep before they have straightened up. Neither has ever seen the other one awake.
 *
 * Everything here is an errand: send(w, 'gift') walks there, a newer errand takes over from wherever he happens to be. The scene decides when.
 */
import { audio } from '../audio/index.ts';
import { Cat, DayKeeper, NightKeeper } from '../chars';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import type { Stage } from '../game';
import type { InkGlyphs } from '../ink';
import { ink } from '../ink/app';
import { lerp, type V3 } from '../kit/geo';
import { AT, BACK, CUP_SIZE, TERRACE } from './a1s2.data';
import type { Place } from './a1s2.place';

export type Who = 'day' | 'night';
export type Keeper = DayKeeper | NightKeeper;
/** On the seat · at what the other one has left · at what he prepares himself · at the door. */
export type Post = 'seat' | 'gift' | 'work' | 'door';
export const other = (w: Who): Who => (w === 'day' ? 'night' : 'day'), sideOf = (w: Who): 1 | -1 => (w === 'day' ? -1 : 1);

export const SILL = TERRACE + 0.3, SEAT = TERRACE + 0.36;
/** Everybody walks along the front edge of the step, in front of cup and bowl. */
const LANE = BACK + 3.52;
/** Where, and which way he looks there: turned a little towards us, like people on a stage. */
const POST: Record<Who, Record<Post, readonly [V3, number]>> = {
  day: { seat: [[AT.day[0], SEAT, AT.day[2] + 0.1], 0], gift: [[4.98, TERRACE, BACK + 3.3], -1.2], work: [[-4.85, TERRACE, BACK + 3.35], 1.2], door: [[-1.2, SILL, BACK + 0.72], Math.PI] },
  night: { seat: [[AT.night[0], SEAT, AT.night[2] + 0.1], 0], gift: [[-4.5, TERRACE, BACK + 3.25], 1.2], work: [[4.5, TERRACE, BACK + 3.25], -1.2], door: [[1.2, SILL, BACK + 0.72], Math.PI] },
};
export const seatOf = (w: Who): V3 => POST[w].seat[0];
/** What each of them asks about the other one is cut into the wall beside the door: 人？ (The first three places, in the front of the step, are from before.) */
const FACE = BACK + 4.04, NOTE: Record<Who, readonly V3[]> = {
  day: [[5.05, 0.56, FACE], [6.12, 0.56, FACE], [7.12, 0.56, FACE], [-3.14, 2.9, BACK - 0.33]],
  night: [[-5.05, 0.56, FACE], [-6.12, 0.56, FACE], [-7.12, 0.56, FACE], [3.14, 2.9, BACK - 0.33]],
};
const CUP: V3 = [AT.cup[0], TERRACE + 0.18, AT.cup[2]], RIM = 0.74 * CUP_SIZE, WIDE = 0.46 * CUP_SIZE;

/** The two and the cat. Made one after the other, so that the picture can move in between. */
export interface Cast { day: DayKeeper; night: NightKeeper; cat: Cat }
export async function cast(ctx: SceneCtx): Promise<Cast> {
  const day = new DayKeeper({ word: ctx.ch('日'), scale: 1.45 }); await ctx.breathe();
  const night = new NightKeeper({ word: ctx.ch('月'), scale: 1.4 }); await ctx.breathe();
  const cat = new Cat({ scale: 1.9 }); await ctx.breathe();
  return { day, night, cat };
}

export class Pair {
  readonly keeper: Record<Who, Keeper>;
  readonly at: Record<Who, Post> = { day: 'seat', night: 'seat' };
  private readonly errand: Record<Who, number> = { day: 0, night: 0 };
  private readonly marks: InkGlyphs;
  private readonly asked = new Map<string, number>();
  /** The cup stands on its foot, full to the brim. Otherwise it stands upside down: nothing in it. */
  full = false;
  private drip = 1; private drops = 0; // one drop in three is heard: she stays here for a while

  constructor(private readonly ctx: SceneCtx, private readonly g: Stage, private readonly place: Place, who: Cast) {
    this.keeper = { day: ctx.actor(who.day, seatOf('day'), 0), night: ctx.actor(who.night, seatOf('night'), 0) };
    for (const w of ['day', 'night'] as const) { const k = this.keeper[w]; k.surface = 'stone'; g.speaker({ id: w, name: w === 'day' ? 'the round stone' : 'the thin stone', folk: 'stone', at: { pos: k.pos, lift: 1.5 }, stamps: NOTE[w], stampSize: 0.84, stampLean: Math.PI / 2 }); }
    this.marks = ink.signs(ctx, 4);
    ctx.onUpdate((dt) => { // a cup that is really full drips
      this.leap(dt); if (!this.full || (this.drip -= dt) > 0) return; this.drip = this.high > 0.5 ? 0.9 : 2.4;
      const c = place.cup; if (c.position.y > CUP[1] + 0.05 || Math.abs(c.position.x - CUP[0]) > 0.05) return; const e = this.drops % 2 ? 1 : -1, quiet = this.drops++ % 3 > 0;
      fx?.drip([CUP[0] + e * WIDE * 0.95, CUP[1] + RIM * (this.high > 0.5 ? 1.05 : 1), CUP[2] + WIDE * 0.4], { floor: TERRACE + 0.02, size: 0.13, color: '#4f8fc4', quiet, gain: 0.3 });
    });
  }

  // ───────────────────────────────────────────────────────────── errands

  /** Whatever he was doing: he is free for something else. */
  free(w: Who): void { this.errand[w]++; const k = this.keeper[w]; k.stop(); k.relax(); }

  /** Goes there. false = something else came up on the way. */
  async send(w: Who, to: Post, speed = 2.2): Promise<boolean> {
    const { ctx } = this, k = this.keeper[w], e = sideOf(w), [goal, yaw] = POST[w][to]; if (this.at[w] === to && !k.walking) return true;
    const job = ++this.errand[w], ok = () => job === this.errand[w] && !ctx.gone, up = k.pos.y - TERRACE, way: V3[] = [], seat = seatOf(w), off: V3 = [seat[0] - e * 1.15, TERRACE, LANE];
    if (up > 0.33) way.push(off); else if (up > 0.2) way.push([goal[0], TERRACE, POST[w].door[0][2] + 0.9]);
    if (to === 'seat') { if (up <= 0.33) way.push(off); } else if (to === 'door') { if (Math.abs(k.pos.x - goal[0]) > 0.8) way.push([goal[0], TERRACE, LANE]); way.push([goal[0], TERRACE, goal[2] + 0.9]); }
    way.push(goal);
    this.at[w] = to; k.lookAt(null); k.relax(); k.settle('stand');
    if (up > 0.33) { await ctx.wait(Math.min(0.3, 0.7 / speed)); if (!ok()) return false; k.hop(0.25); }
    for (let i = 0; i < way.length; i++) {
      const last = i === way.length - 1; if (last && to === 'seat') k.hop(0.3);
      if (!(await k.walkTo(way[i], { free: true, speed: last && to === 'door' ? Math.min(speed, 1.6) : speed, ...(last ? { face: yaw } : {}) })) || !ok()) return false;
    }
    await ctx.until(() => k.gait < 0.03 || !ok()); if (!ok()) return false;       // legs that are still moving would stand him up again
    if (to === 'seat') k.settle('sit');
    return true;
  }
  /** Put somebody somewhere, at once. */
  set(w: Who, to: Post, asleep: boolean): void {
    const k = this.keeper[w], [p, yaw] = POST[w][to]; this.errand[w]++; this.at[w] = to; k.stop(); k.relax(); k.lookAt(null); this.stand(k, p, yaw);
    k.settle(asleep ? (to === 'door' ? 'doorsleep' : 'sleep') : to === 'seat' ? 'sit' : 'stand');
  }
  /** Not on the floor plan: seats and sills are not for walking. */
  stand(k: Keeper, p: V3, yaw: number): void { k.nav = null; k.place(p, yaw); k.nav = this.ctx.nav; }

  /** Goes over to what the other one has left, uses it, and then there is somebody. */
  async visit(w: Who, speed = 2): Promise<boolean> {
    if (!(await this.send(w, 'gift', speed))) return false;
    const { ctx } = this, k = this.keeper[w], job = this.errand[w], ok = () => job === this.errand[w] && !ctx.gone;
    if (w === 'day') { k.settle('warm'); await ctx.wait(1.5); if (!ok()) return false; k.settle('stand'); } else {
      const c = this.place.cup; k.settle('carry'); await ctx.wait(0.3); if (!ok()) return false;
      k.hold.add(c); c.position.set(0, -0.24, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(0.5); audio.sfx('plip', { gain: 0.5 });
      await k.play('sip', { speed: 1.15 }); if (!ok()) return false;
      this.cup(true); k.settle('stand');
    }
    k.lookAt(this.keeper[other(w)]); await k.turnTo(-sideOf(w) * 1.25); if (!ok()) return false;
    await ctx.wait(0.7);
    return ok();
  }
  /** What whoever is awake does when nobody asks for anything. */
  idle(w: Who, r: number): void {
    const k = this.keeper[w]; if (k.walking || this.at[w] === 'door' || this.at[w] === 'work') return;
    if (this.at[w] === 'gift') { if (r < 0.6) void this.send(w, 'seat', 1.7); else { k.lookAt(this.keeper[other(w)]); void k.play(r < 0.8 ? 'peek' : 'nod'); } return; }
    if (r < 0.42) void this.visit(w, 1.8); else void k.play(r < 0.6 ? 'miss' : r < 0.8 ? 'look' : w === 'day' ? 'scratch' : 'yawn');
  }

  // ───────────────────────────────────────────────────────────── evening and morning

  /** The light is going: across the step as fast as short legs can, the present for whoever sleeps over there, and he is gone before he has straightened up. */
  async goodnight(w: Who, still: () => boolean, named: boolean): Promise<void> {
    const { ctx, place } = this, k = this.keeper[w], ok = () => still() && !ctx.gone;
    k.lookAt(null);
    if (this.at[w] === 'door') { // by now fire and water look after themselves
      if (k.walking) await this.send(w, 'door', 9); else { void k.play('yawn', { speed: 1.8 }); await ctx.wait(0.9); }
      if (ok()) { k.relax(); k.settle('doorsleep'); audio.sfx('rap', { gain: 0.6 }); audio.sfx('snore', { gain: 0.5, delay: 0.8 }); }
      return;
    }
    if (!named) {
      this.cup(this.full, true);
      void k.play('surprise', { speed: 2.4 }); await ctx.wait(0.28); if (!ok()) return;
      if (w === 'day') void this.fire(0, 1.3); else void this.turnCup(false);
      if (!(await this.send(w, 'work', 12)) || !ok()) return;
      if (w === 'day') { void k.play('pour', { speed: 3 }); void this.turnCup(true); await ctx.wait(0.62); fx?.water([CUP[0], CUP[1] + RIM, CUP[2]], { n: 7, size: 0.4 }); audio.sfx('plip'); } else { void k.play('light', { speed: 3 }); await ctx.wait(0.42); void this.fire(1, 0.5); fx?.sparkle([AT.fire[0], TERRACE + 1.5, AT.fire[2]], { size: 0.7 }); audio.sfx('light'); await ctx.wait(0.2); }
      if (!ok()) return;
    }
    if (!(await this.send(w, 'seat', 9)) || !ok()) return;
    k.settle('sleep'); audio.sfx('snore', { gain: 0.5, delay: 0.5 });
  }
  asleep(w: Who): boolean { const b = (this.keeper[w] as unknown as { base?: string }).base; return b === 'sleep' || b === 'doorsleep'; }
  /** One eye, then the other. */
  async wake(w: Who, speed = 1): Promise<void> { const k = this.keeper[w]; k.settle(this.at[w] === 'door' ? 'stand' : 'sit'); await k.play('wake', { speed }); }

  // ───────────────────────────────────────────────────────────── the cup and the fire

  /** Full and on its foot, or empty and upside down. `home` = only bring it back from whoever holds it. */
  cup(full: boolean, home = false): void {
    const c = this.place.cup, up = this.place.doors[0].parent!; if (c.parent !== up) up.add(c); if (home && c.position.x === CUP[0]) return;
    this.full = full; this.tilt(full ? 1 : 0); c.scale.setScalar(1); this.place.water.visible = full; this.place.water.scale.setScalar(1);
  }
  private tilt(k: number): void { const c = this.place.cup; c.position.set(CUP[0], CUP[1] + RIM * (1 - k) + Math.sin(k * Math.PI) * 0.5, CUP[2]); c.rotation.set(0, 0, Math.PI * (1 - k)); }
  private async turnCup(full: boolean): Promise<void> {
    if (this.full === full) return; this.full = full; const { place, ctx } = this; if (!full) place.water.visible = false;
    await ctx.tween(0.38, (k) => { if (this.full === full) this.tilt(full ? k : 1 - k); }, ease.inOut); if (this.full !== full) return;
    audio.sfx('rap', { gain: 0.4 });
    if (full) { place.water.visible = true; await ctx.tween(0.35, (k) => place.water.scale.set(1, Math.max(0.05, ease.back(k)), 1)); }
  }
  /** She lifts one edge of the empty cup and looks: there is nothing under it. */
  async lift(): Promise<void> {
    const c = this.place.cup; if (this.full || c.parent !== this.place.doors[0].parent) return;
    const set = (a: number): void => { if (!this.full) { c.position.set(CUP[0] - WIDE + WIDE * Math.cos(a) - RIM * Math.sin(a), CUP[1] + WIDE * Math.sin(a) + RIM * Math.cos(a), CUP[2]); c.rotation.z = Math.PI + a; } };
    await this.ctx.tween(0.5, (k) => set(0.55 * k), ease.out); await this.ctx.wait(0.8); await this.ctx.tween(0.22, (k) => set(0.55 * (1 - k)), ease.in);
    if (!this.full) { this.tilt(0); audio.sfx('rap', { pitch: 12, gain: 0.7 }); }
  }
  private burning = 0;
  private fireJob = 0;
  get lit(): boolean { return this.burning > 0.03; }
  /** 0 = out, 1 = as it burns all day, 0.6 = by night, once it has its name back. */
  async fire(to: number, seconds = 0): Promise<void> {
    const f = this.place.flames, a = this.burning, job = ++this.fireJob; f.visible = true;
    const set = (s: number): void => { this.burning = s; f.scale.set(lerp(1, s, 0.6), Math.max(0.02, s), lerp(1, s, 0.6)); };
    if (seconds > 0) await this.ctx.tween(seconds, (k) => { if (job === this.fireJob) set(lerp(a, to, k)); }, to > a ? ease.back : ease.inOut); if (job !== this.fireJob) return;
    set(to); f.visible = to > 0.03; if (!to && a > 0.3 && seconds > 0) { audio.sfx('snuff', { gain: 0.5 }); fx?.smoke([AT.fire[0], TERRACE + 0.95, AT.fire[2]], { n: 4, size: 0.9 }); }
  }

  /** The water jumps out of the cup: whoever looks for 水 sees what it is. Set by the scene, at any time. */
  jumps = false;
  private high = 0;
  private leap(dt: number): void {
    const s = this.place.spring, to = this.jumps && this.full ? 1 : 0; if (this.high === to && !to) return;
    this.high += (to - this.high) * Math.min(1, dt * 5); if (!to && this.high < 0.02) this.high = 0;
    s.visible = this.high > 0.02; const t = this.ctx.time, k = CUP_SIZE * this.high; s.scale.set(CUP_SIZE * (0.4 + 0.6 * this.high), k * (1 + 0.06 * Math.sin(t * 5.1) + 0.04 * Math.sin(t * 8.7)), CUP_SIZE * (0.4 + 0.6 * this.high));
  }

  // ───────────────────────────────────────────────────────────── what they write

  private voice(w: Who) { return this.g.voices[w === 'day' ? 0 : 1]; }
  /** He cuts one sign. */
  say(w: Who, text: string, spot = 0): Promise<void> {
    void this.keeper[w].play('stamp');
    this.ctx.after(0.42, () => { this.write(w, text, spot); if (text.endsWith('？')) this.ask(w, spot, true); });
    return this.ctx.wait(1.05);
  }
  /** Every note has its own place in the step, whoever comes back and however often: two signs on one stone would be a third sign (人 and 日: 囚). */
  private write(w: Who, text: string, spot = 0): void { const v = this.voice(w); v.n = spot; void v.say(text, { now: true }); }
  /** The question mark, small, in the free corner of 人. */
  private ask(w: Who, spot: number, live: boolean): void {
    const p = NOTE[w][spot], key = `${w}${spot}`, was = this.asked.get(key); if (was !== undefined && !live) return; // one mark per corner, however often he asks
    const i = was ?? this.marks.add('？', { position: [p[0] + 0.25, p[1] + 0.2, p[2] + 0.055], size: 0.34, style: 'carved', color: [0.2, 0.19, 0.22], progress: live ? 0 : 1 });
    this.asked.set(key, i);
    if (live) { this.marks.setProgress(i, 0); this.ctx.after(0.35, () => { void this.ctx.tween(0.35, (k) => this.marks.setProgress(i, k), ease.out); }); }
  }
  /** After a reload: the question is still there. */
  notes(w: Who): void { this.write(w, '人？', 3); this.ask(w, 3, false); }
}
