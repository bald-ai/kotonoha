/**
 * III-1: the board of controls in a car, everything on it that is written, and where a hand goes. It knows nothing about the story: it reports
 * what was pressed. Letters are lamps. ONE AT A TIME: only the word she is asked for glows and can be pressed (`want`), what she has read already
 * stays warm (`warm`), all others are grey glass and asleep until their turn. All of it is laid out in the car's own frame and travels with it.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { LampLetters, type Lamp } from '../game/lamps';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { V2, V3 } from '../kit/geo';
import type { Car } from './a3s1.car';
import { C, CAR, LABEL, type Knob } from './a3s1.plan';
import type { Crew } from './a3s1.crew';

/** 'door' = the word: the door does what it is not. 'open' and 'shut' = the two old stones under it, for whoever knows them from the gate of the Stone Folk. */
export type Key = 'door' | 'open' | 'shut' | 'light' | 'bell' | 'start' | 'stop';
const GOLD: V3 = [0.95, 0.78, 0.40], B = CAR.board, SIZE = 0.192, HUE: Record<Knob, string> = { door: '#ffd070', light: '#ffe08a', bell: '#ffc46a', start: '#9fe0a0', stop: '#ff8a6a' };

export interface BoardUse {
  press: (k: Key) => void | Promise<void>;
  /** She is in there, and nothing else is going on. */ when: () => boolean;
  /** Is it this word's turn, or has she read it already? */ awake: (k: Knob) => boolean;
  /** A grey one was pressed. */ dull: (k: Knob) => void;
}
export class Board {
  readonly letters: LampLetters; readonly marks: InkGlyphs;
  readonly lamps = {} as Record<Knob, Lamp[]>;
  /** The word that is asked for now: it breathes. */ want: Knob | null = null;
  /** Those she has read stay warm. */ warm: (k: Knob) => boolean = () => false;
  private readonly spots: { p: V3; v: Vector3 }[] = []; private readonly flash = {} as Record<Knob, number[]>; private stones: number[] = []; private readonly big = [0, 0, 0, 0, 0]; private ads: number[] = []; private worn = -1; private t = 0; private adsOn = 1;
  constructor(readonly m: Crew, readonly car: Car, readonly id: 'car' | 'car2', private readonly use: BoardUse) {
    const { ctx } = m, word = id === 'car' ? C.desk : C.car2, words = m.goods.words.map((w) => w.kata), L = (this.letters = new LampLetters(ctx, 24, { halo: 1.9 })), M = (this.marks = ink.signs(ctx, 14 + words.join('').length));
    for (const k of car.order) { this.lamps[k] = L.text(LABEL[k], { at: [car.x[k], B.letters, B.z + 0.022], size: SIZE, gap: 1.04, word, color: HUE[k], lit: 0, tag: k }); this.flash[k] = this.lamps[k].map(() => 0); }
    const Y = B.knobs, stone = (s: number): V3 => [car.x.door + s * 0.105, Y, B.z + 0.137];
    for (const [c, s] of [['開', -1], ['閉', 1]] as const) this.stones.push(M.add(c, { position: stone(s), size: 0.155, style: 'paint', color: GOLD, wet: 0 }));
    this.worn = M.add('光', { position: [CAR.boss, CAR.ads, CAR.back + 0.150], size: 0.27, style: 'paint', color: GOLD, opacity: 0.8, wet: 0 });
    // what is left of a poster: a tree with lights, and the beginning of a word
    ['ク', 'リ', 'ス'].forEach((c, i) => M.add(c, { position: [1.755 + i * 0.082, 1.405, CAR.back + 0.098], size: 0.085, style: 'paint', color: [0.96, 0.92, 0.80], wet: 0 }));
    // advertisements over the windows. For the ride: before that the plates are empty (advertise())
    const [x0, x1] = CAR.adsX, w = (x1 - x0) / words.length, when = (): boolean => use.when() && this.adsOn > 0.5;
    words.forEach((t, i) => { const n = [...t].length, size = Math.min(0.155, (w - 0.24) / n), x = x0 + (i + 0.5) * w, a = M.text(t, { position: [x + 0.055, CAR.ads, CAR.back + 0.112], size, style: 'ink', color: [0.045, 0.055, 0.13], wet: 0 }); for (let k = 0; k < n; k++) this.ads.push(a + k); this.read(`${id}.ad${i}`, [x, CAR.ads, CAR.back + 0.12], w * 0.42, t, when); });
    if (id === 'car') this.read('car.poster', [1.9, 1.62, CAR.back + 0.1], 0.3, 'クリス', use.when);

    // a click on the word or on the thing under it: both mean the same
    const key = (k: Key, knob: Knob, p: V3, r: number, sign: string, extra: { quiet?: boolean; priority?: number; when?: () => boolean } = {}): void => {
      const at = this.spot(p), car = this.car, x = p[0]; ctx.interact({ id: `${id}:${k}`, at: { pos: at }, lift: 0, r, get stand(): V2 { return [car.pos.x + Math.max(-1.7, Math.min(0.62, x)), car.pos.z - 0.42]; } /* never behind the conductor: there nobody sees her */, sign, priority: extra.priority ?? 0.2, ...(extra.quiet ? { quiet: true } : {}),
        when: () => use.when() && use.awake(knob) && (extra.when?.() ?? true), not: () => (use.when() && !use.awake(knob) ? (use.dull(knob), true) : null), use: () => { void this.hand(k); } });
    };
    for (const k of car.order) key(k, k, [car.x[k], (B.letters + Y) / 2, B.z + 0.14], Math.max(0.27, LABEL[k].length * 0.1 + 0.05), LABEL[k]);
    const old = { quiet: true, priority: 0.24, when: () => this.warm('door') }; key('open', 'door', stone(-1), 0.1, '開', old); key('shut', 'door', stone(1), 0.1, '閉', old);
  }
  /** Writing that can only be read: the letters say themselves when she clicks. */
  private read(id: string, p: V3, r: number, text: string, when: () => boolean): void {
    this.m.ctx.interact({ id, at: { pos: this.spot(p) }, lift: 0, r, remote: true, quiet: true, sign: text, priority: -0.2, when, use: () => { this.m.g.saw(text, this.id); [...text].forEach((c, i) => { void this.m.ctx.after(i * 0.15, () => audio.beat(c, 0.7)); }); } });
  }
  /** A place of the car that travels. */
  spot(p: V3): Vector3 { const v = new Vector3(); this.spots.push({ p, v }); this.car.to(p, v); return v; }

  /** She reaches up; the thing gives way under her hand; what it does is not our business. */
  private async hand(k: Key): Promise<void> {
    void this.m.her.play('reach'); await this.m.ctx.wait(0.12); this.move(k); await this.use.press(k);
  }
  /** The control itself, whoever touches it: her, Chika, a fox. */
  move(k: Key): void {
    const { ctx } = this.m, car = this.car, back = (what: Knob | 'open' | 'shut', s = 0.34): void => { void ctx.tween(s, (q) => car.press(what, Math.sin(Math.min(1, q * 1.15) * Math.PI) ** 0.7), ease.linear).then(() => car.press(what, 0)); };
    if (k === 'door') { audio.sfx('switch', { gain: 0.7 }); back('open'); back('shut'); } else if (k === 'open' || k === 'shut') { audio.sfx('switch', { pitch: k === 'open' ? 2 : -1, gain: 0.7 }); back(k); }
    else if (k === 'bell') { audio.sfx('ding'); back('bell', 0.22); } else if (k === 'stop') { audio.sfx('switch', { pitch: -5 }); back('stop', 0.45); }
    else if (k === 'start') { audio.sfx('lever'); void ctx.tween(0.3, (q) => { car.crank = q; }).then(() => ctx.wait(0.5)).then(() => ctx.tween(0.7, (q) => { car.crank = 1 - q; })); }
  }
  /** The knife switch stays where it was put. */
  knife(on: boolean, s = 0.2): void { audio.sfx('switch', { pitch: on ? 0 : -3 }); void this.m.ctx.tween(s, (q) => this.car.press('light', on ? q : 1 - q)); }
  /** She stands in front of it and it is as large as a page: she has seen it. The advertisements are for the ride: never more unknown letters at once than she can carry. */
  seen(): void { const g = this.m.g; for (const k of this.car.order) g.saw(LABEL[k], `panel.${k}`); }
  seenAds(): void { const g = this.m.g; this.m.goods.words.forEach((w, i) => g.saw(w.kata, `ad.${i}`)); g.saw('クリス', 'poster'); }
  /** All writing of this car, there or not. */
  show(on: boolean): void { this.marks.mesh.visible = on; for (const l of Object.values(this.lamps).flat()) if (on) l.show(); else l.hide(); }
  /** The gold in the old mark over the front: 0 worn .. 1 as new. */
  gild(k: number): void { this.marks.setOpacity(this.worn, 0.8 + 0.2 * k); }
  /** The advertisements: 0 = empty plates, 1 = as the shops have written them. */
  advertise(k: number): void { this.adsOn = k; for (const i of this.ads) this.marks.setOpacity(i, k); }

  // ───────────────────────────────────────── what glows

  /** Somebody says the word: its lamps answer one after the other, each with its own note. */
  async say(k: Knob, gain = 0.8): Promise<void> { const l = this.lamps[k], f = this.flash[k], { m } = this; for (let i = 0; i < l.length; i++) { audio.beat(l[i].char, gain, m.pan(l[i].pos.x + this.car.pos.x)); f[i] = 1; await m.ctx.wait(0.17); } }
  /** The one she is asked for breathes and comes a little closer, those she has read stay warm, all others are grey. dt = 9: at once. */
  glow(dt: number): void {
    this.t += dt; const o = this.car.order;
    for (let n = 0; n < o.length; n++) {
      const k = o[n], l = this.lamps[k], f = this.flash[k], base = k === this.want ? 1.0 + 0.3 * Math.sin(this.t * 4.4) : this.warm(k) ? 0.26 : 0;
      const big = this.big[n] + ((k === this.want ? 1 : 0) - this.big[n]) * Math.min(1, dt * 6), moved = Math.abs(big - this.big[n]) > 0.002; this.big[n] = big;
      for (let i = 0; i < l.length; i++) {
        const x = l[i]; if (f[i] > 0) f[i] = Math.max(0, f[i] - dt * 1.7); const to = Math.min(1.45, base + 0.9 * f[i]), v = x.lit + (to - x.lit) * Math.min(1, dt * (f[i] > 0.5 ? 20 : 5)); if (!moved && Math.abs(v - x.lit) <= 0.004 && dt < 1) continue;
        const s = 1 + 0.26 * big; x.lit = v; x.size = SIZE * s; x.pos.x = this.car.x[k] + (i - (l.length - 1) / 2) * SIZE * 1.04 * s; x.pos.y = B.letters + 0.012 * big; x.pos.z = B.z + 0.022 + 0.05 * big; x.touch();
      }
    }
  }

  /** Every frame, after the car has found its place. */
  update(dt: number): void {
    const car = this.car; for (let i = 0; i < this.spots.length; i++) car.to(this.spots[i].p, this.spots[i].v);
    this.glow(dt); this.letters.ride(car.matrix); this.marks.mesh.matrixWorldAutoUpdate = true; this.marks.mesh.matrixWorld.copy(car.matrix);
  }
}
