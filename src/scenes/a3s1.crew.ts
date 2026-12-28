/**
 * III-1: the thread that runs through the scene. Who is there, what they all do (speak, point and call, light letters), and who travels with
 * the car: while it moves its passengers leave the floor plan of the world and are carried along, walking freely between its walls.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Beru } from '../chars/beru';
import type { Courier } from '../chars';
import type { LanternAct, LanternOne } from '../chars/lantern';
import type { Actor, Spot } from '../core/actor';
import type { SceneCtx } from '../core/scene';
import { game, stage, type Stage, type Voice } from '../game';
import type { Lamp } from '../game/lamps';
import type { V2, V3 } from '../kit/geo';
import { envelope, marketSet, toRomaji, type Envelope, type MarketSet } from '../lang';
import { gift } from '../ui/gift';
import type { Car } from './a3s1.car';
import { C, FLOOR } from './a3s1.plan';
import type { Night } from './a3s1.sky';

/** Before the night: nine metres of world, then paper. After it: a clear night, far mountains in the haze. */
export const WHITE_AIR = { dusk: 0, fogNear: 0, fogFar: 9, mist: 0, mistTop: 0, snowfall: 0.55 } as const, NIGHT_AIR = { dusk: 0.7, fogNear: 26, fogFar: 190, mist: 0, mistTop: 0, snowfall: 0.42 } as const;
export type Who = 'chika' | 'beru';

export class Crew {
  readonly g: Stage; readonly env: Envelope; readonly goods: MarketSet;
  chika!: LanternOne; beru!: Beru; night!: Night; car!: Car; car2!: Car;
  /** A cutscene or a machine is at work: nobody presses anything now. */
  busy = false;
  private voices: Partial<Record<Who, Voice>> = {};
  constructor(readonly ctx: SceneCtx) {
    const me = gift(); this.env = envelope(me.name, { override: me.kana }); this.goods = marketSet(this.env.name, 'full');
    this.g = stage(ctx, { card: 'later', fox: 'later', sheets: 16, signs: 60, warm: '光火人水木山口休仙兄川月開閉ワン' });
  }
  get her(): Courier { return this.ctx.player as Courier; }
  is(k: string): boolean { return this.g.is(k); }
  mark(k: string, v: boolean | number | string = true): void { this.g.mark(k, v); }

  // ───────────────────────────────────────── speaking and pointing

  voice(id: Who): Voice {
    return (this.voices[id] ??= this.g.speaker(id === 'chika' ? { id, name: 'Chika', folk: 'lantern', at: { pos: this.chika.pos, lift: this.chika.top + 0.2 }, pitch: 4 } : { id, name: 'Beru', folk: 'lantern', at: { pos: this.beru.pos, lift: 1.78 }, pitch: -8 }));
  }
  /** A line. `act` goes with it. Resolves when it has been read. */
  say(id: Who, text: string, o: { act?: LanternAct; romaji?: string; hold?: number } = {}): Promise<void> {
    if (o.act && id === 'chika') void this.chika.play(o.act);
    return this.voice(id).say(/^[a-z]/.test(text) ? text : { text, ...(o.romaji !== undefined ? { romaji: o.romaji } : {}) }, { now: true, ...(o.hold !== undefined ? { hold: o.hold } : {}) });
  }
  pan(x: number): number { return Math.max(-0.8, Math.min(0.8, (x - this.ctx.cam.cam.position.x) / 9)); }
  /** Chika stops, points at the thing (never at its sign) and says what it is. With yoshi: a second time, and it is in order. */
  async call(at: V3, word: string, o: { yoshi?: boolean; lamps?: readonly Lamp[]; hold?: number; quick?: boolean } = {}): Promise<void> {
    const c = this.chika, k = o.quick ? 0.75 : 1;
    c.lookAt([at[0], at[1], at[2]]); await c.turnTo([at[0], at[2]] as unknown as Spot); void c.play('point', { speed: 1 / k });
    if (o.lamps) void this.spell(o.lamps, { stay: this.is('lit') });
    void this.say('chika', word, { hold: o.hold ?? 0.7 }); await this.ctx.wait(0.95 * k);
    if (o.yoshi) await this.good(word, k);
    c.lookAt(this.her);
  }
  async good(word: string, k = 1): Promise<void> { audio.sfx('whistle', { gain: 0.3 }); void this.chika.play('yoshi'); void this.say('chika', `${word}、ヨシ！`, { hold: 0.7, romaji: `${toRomaji(word)}, yoshi!` }); await this.ctx.wait(1.0 * k); }
  /** Letters light one after the other, each with its own note. */
  async spell(l: readonly Lamp[], o: { stay?: boolean; gain?: number } = {}): Promise<void> {
    for (const x of l) { audio.beat(x.char, o.gain ?? 0.8, this.pan(x.pos.x + this.car.pos.x)); void this.glow(x, 1.35, 0.07).then(() => this.glow(x, o.stay === false ? 0.06 : 0.86, 0.4)); await this.ctx.wait(0.17); }
  }
  async glow(l: Lamp, to: number, s = 0.4): Promise<void> { const a = l.lit; await this.ctx.tween(s, (k) => { l.lit = a + (to - a) * k; l.touch(); }); }

  // ───────────────────────────────────────── light, colour, saving

  lamp(ch: number, on: boolean, at?: V3): void { const r = this.ctx.reveal; if (!on) r.set(ch, 0); else if (at) void r.flood(ch, at, { seconds: 1.2, reach: 26 }); else r.set(ch, 1); }
  flood(ch: number, at: V3, seconds = 2.4, reach = 8): Promise<void> { return this.ctx.reveal.flood(ch, at, { seconds, reach }); }
  give(word: string, at: V3, o: { seconds?: number; reach?: number } = {}): Promise<void> { return this.ctx.name(word, at, o); }
  /** The thing itself has answered: a different situation from the writing on it and from her voice. */
  confirm(w: string, where = `works.${w}`): void { this.g.confirm(w, where, { quiet: true }); }
  print(id: string, caption: string): void { game.keep(id, caption); }

  // ───────────────────────────────────────── travelling

  private aboard: { a: Actor; pts: Float32Array | null }[] = [];
  private ship: Car | null = null;
  private readonly foot = new Vector3(); private readonly was = new Vector3();
  /** These people travel with this car from now on. */
  board(car: Car, who: readonly Actor[]): void {
    this.ship = car; this.aboard = who.map((a) => ({ a, pts: (a as unknown as { path?: { pts: Float32Array } }).path?.pts ?? null })); car.to(FOOT, this.was);
    for (const { a } of this.aboard) a.nav = null;
    this.ctx.nav.pick = (o, d, _from, out) => this.pickFloor(o, d, out);
  }
  /** Back on solid ground: the floor plan holds again. */
  land(): void { delete (this.ctx.nav as Partial<typeof this.ctx.nav>).pick; for (const { a } of this.aboard) a.nav = this.ctx.nav; this.aboard = []; this.ship = null; }
  /** Metres they may lean out over the edge of the floor: noses at a window. */ lean = 0;
  get travelling(): boolean { return this.ship !== null; }
  /** Once a frame, when the car has moved: its floor takes them along, also when it swings. */
  carry(): void {
    const car = this.ship; if (!car) return; const f = car.to(FOOT, this.foot), w = this.was, dx = f.x - w.x, dz = f.z - w.z, tilt = Math.sin(car.swing); w.copy(f);
    for (let k = 0; k < this.aboard.length; k++) {
      const { a, pts } = this.aboard[k], p = a.pos, x = Math.min(FLOOR.x1 + this.lean, Math.max(FLOOR.x0, p.x + dx - f.x)), z = Math.min(FLOOR.z1, Math.max(FLOOR.z0 - 0.5, p.z + dz - f.z)); p.set(f.x + x, f.y + x * tilt, f.z + z);
      if (pts) for (let i = 0; i < 24; i += 3) { pts[i] += dx; pts[i + 1] = p.y; pts[i + 2] += dz; }
    }
  }
  /** A click while travelling: where on the floor of the car? */
  private pickFloor(o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, out: { x: number; y: number; z: number }): boolean {
    const car = this.ship; if (!car || d.y > -1e-4) return false; const f = this.foot, t = (f.y - o.y) / d.y; if (t < 0) return false;
    out.x = f.x + Math.min(0.85, Math.max(FLOOR.x0, o.x + d.x * t - f.x)); /* (not behind the conductor) */ out.y = f.y; out.z = f.z + Math.min(FLOOR.z1, Math.max(FLOOR.z0, o.z + d.z * t - f.z)); return true;
  }
}
/** Height of the car's floor over its own origin. */
export const FLOORY = 0.12;
const FOOT: V3 = [0, FLOORY, 0];
export const flat = (p: V3): V2 => [p[0], p[2]];
export { C };
