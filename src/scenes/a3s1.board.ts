/**
 * III-1: the board of controls in a car, everything on it that is written, and where a hand goes. It knows nothing about the story: it reports
 * what was pressed. Letters are lamps (they light as somebody says the word), the two old stones under the paper are gold, the paper is ink.
 * All of it is laid out in the car's own frame and travels with it.
 */
import { Euler, Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { LampLetters, type Lamp } from '../game/lamps';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { Not } from '../core/interact';
import type { V2, V3 } from '../kit/geo';
import type { Car } from './a3s1.car';
import { C, CAR, LABEL, type Knob } from './a3s1.plan';
import type { Crew } from './a3s1.crew';

export type Key = 'paper' | 'open' | 'shut' | 'light' | 'bell' | 'start' | 'stop';
const GOLD: V3 = [0.95, 0.78, 0.40], B = CAR.board, HUE: Record<Knob, string> = { door: '#ffd070', light: '#ffe08a', bell: '#ffc46a', start: '#9fe0a0', stop: '#ff8a6a' };
const qa = new Quaternion(), ea = new Euler(0, 0, 0, 'YXZ'), va = new Vector3();

export class Board {
  readonly letters: LampLetters; readonly marks: InkGlyphs;
  readonly lamps = {} as Record<Knob, Lamp[]>;
  private readonly spots: { p: V3; v: Vector3 }[] = [];
  private paper: { i: number; p: V3 }[] = []; private stones: number[] = []; private worn = -1;
  constructor(readonly m: Crew, readonly car: Car, readonly id: 'car' | 'car2', readonly sticker: boolean, private readonly press: (k: Key) => void | Promise<void>, when: () => boolean) {
    const { ctx, g } = m, word = id === 'car' ? C.desk : C.car2, words = m.goods.words.map((w) => w.kata), L = (this.letters = new LampLetters(ctx, 24)), M = (this.marks = ink.signs(ctx, 14 + words.join('').length));
    for (const k of car.order) this.lamps[k] = k === 'door' && !sticker ? [] : L.text(LABEL[k], { at: [car.x[k], B.letters, B.z + 0.022], size: 0.192, gap: 1.04, word, color: HUE[k], lit: 0, tag: k });
    const Y = B.knobs, stone = (s: number): V3 => [car.x.door + s * 0.105, Y, B.z + 0.137];
    for (const [c, s] of [['開', -1], ['閉', 1]] as const) this.stones.push(M.add(c, { position: stone(s), size: 0.155, style: 'paint', color: GOLD, wet: 0 }));
    this.worn = M.add('光', { position: [CAR.boss, CAR.ads, CAR.back + 0.150], size: 0.27, style: 'paint', color: GOLD, opacity: 0.8, wet: 0 });
    if (sticker) for (const [c, s] of [['ド', -1], ['ア', 1]] as const) { const p: V3 = [car.x.door + s * 0.108, 1.70, B.z + 0.153]; this.paper.push({ i: M.add(c, { position: p, size: 0.225, style: 'ink', wet: 0 }), p }); }
    if (sticker) { for (const l of this.lamps.door) l.hide(); for (const i of this.stones) M.setOpacity(i, 0); }
    // what is left of a poster: a tree with lights, and the beginning of a word
    ['ク', 'リ', 'ス'].forEach((c, i) => M.add(c, { position: [1.755 + i * 0.082, 1.405, CAR.back + 0.098], size: 0.085, style: 'paint', color: [0.96, 0.92, 0.80], wet: 0 }));
    // advertisements over the windows
    const [x0, x1] = CAR.adsX, w = (x1 - x0) / words.length;
    words.forEach((t, i) => { const n = [...t].length, size = Math.min(0.155, (w - 0.24) / n), x = x0 + (i + 0.5) * w; M.text(t, { position: [x + 0.055, CAR.ads, CAR.back + 0.112], size, style: 'ink', color: [0.045, 0.055, 0.13], wet: 0 }); this.read(`${id}.ad${i}`, [x, CAR.ads, CAR.back + 0.12], w * 0.42, t, when); });
    if (id === 'car') this.read('car.poster', [1.9, 1.62, CAR.back + 0.1], 0.3, 'クリス', when);

    const key = (k: Key, p: V3, r: number, sign: string | undefined, on: () => boolean, x = p[0], not?: () => Not): void => {
      const at = this.spot(p), car = this.car; ctx.interact({ id: `${id}:${k}`, at: { pos: at }, lift: 0, r, get stand(): V2 { return [car.pos.x + Math.max(-1.7, Math.min(0.62, x)), car.pos.z - 0.42]; } /* never behind the conductor: there nobody sees her */, ...(sign ? { sign } : {}), priority: 0.2, when: () => when() && on(), ...(not ? { not } : {}), use: () => { void this.hand(k); } });
    };
    const c = (k: Knob): number => car.x[k], peeled = (): boolean => !sticker || m.is('peel');
    if (sticker) key('paper', [c('door'), 1.66, B.z + 0.2], 0.30, 'ドア', () => !peeled(), undefined, () => { if (!when()) return null; this.move('open'); void ctx.wait(0.16).then(() => { this.move('shut'); }); return true; }); /* (under the paper there are two buttons: beside them, both of them stir) */
    key('open', stone(-1), 0.115, '開', peeled, c('door') - 0.1); key('shut', stone(1), 0.115, '閉', peeled, c('door') + 0.1);
    key('light', [c('light'), Y - 0.03, B.z + 0.14], 0.24, 'ライト', () => true); key('bell', [c('bell'), B.ledge + 0.12, B.z + 0.16], 0.22, 'ベル', () => true);
    key('start', [c('start') - 0.06, Y, B.z + 0.14], 0.28, 'スタート', () => true); key('stop', [c('stop'), Y, B.z + 0.14], 0.24, 'ストップ', () => true);
    void g;
  }
  /** Writing that can only be read: the letters say themselves when she clicks. */
  private read(id: string, p: V3, r: number, text: string, when: () => boolean): void {
    this.m.ctx.interact({ id, at: { pos: this.spot(p) }, lift: 0, r, remote: true, quiet: true, sign: text, priority: -0.2, when, use: () => { this.m.g.saw(text, this.id); [...text].forEach((c, i) => { void this.m.ctx.after(i * 0.15, () => audio.beat(c, 0.7)); }); } });
  }
  /** A place of the car that travels. */
  spot(p: V3): Vector3 { const v = new Vector3(); this.spots.push({ p, v }); this.car.to(p, v); return v; }

  /** She reaches up; the thing gives way under her hand; what it does is not our business. */
  private async hand(k: Key): Promise<void> {
    void this.m.her.play('reach'); await this.m.ctx.wait(0.12); this.move(k); await this.press(k);
  }
  /** The control itself, whoever touches it: her, Chika, a fox. */
  move(k: Key): void {
    const { ctx } = this.m, car = this.car, back = (what: Knob | 'open' | 'shut', s = 0.34): void => { void ctx.tween(s, (q) => car.press(what, Math.sin(Math.min(1, q * 1.15) * Math.PI) ** 0.7), ease.linear).then(() => car.press(what, 0)); };
    if (k === 'paper') back('door', 0.3); else if (k === 'open' || k === 'shut') { audio.sfx('switch', { pitch: k === 'open' ? 2 : -1, gain: 0.7 }); back(k); }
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
  /** What was under the paper comes to light. */
  async bare(s: number): Promise<void> { if (s) await this.m.ctx.wait(s * 0.35); for (const l of this.lamps.door) { l.show(); l.lit = 0.7; l.touch(); } if (s) await this.m.ctx.tween(s * 0.5, (k) => { for (const i of this.stones) this.marks.setOpacity(i, k); }); else for (const i of this.stones) this.marks.setOpacity(i, 1); }
  /** Has the paper come off? k runs 0..1 while it does. */
  peel(k: number): void { this.car.peeled = k; }

  private stirred = NaN;
  /** Every frame, after the car has found its place. */
  update(): void {
    const car = this.car, j = car.body.j.paper, X = car.x.door, Y = B.y1 - 0.02, Z = B.z + 0.15;
    for (let i = 0; i < this.spots.length; i++) car.to(this.spots[i].p, this.spots[i].v);
    const stir = j.rx + j.rz * 3 + j.y * 7 + j.z * 11; if (this.paper.length && stir !== this.stirred) { this.stirred = stir; ea.set(j.rx, 0, j.rz); qa.setFromEuler(ea); for (const q of this.paper) { va.set(q.p[0] - X, q.p[1] - Y, q.p[2] - Z).applyQuaternion(qa); this.marks.place(q.i, [X + j.x + va.x, Y + j.y + va.y, Z + j.z + va.z], [qa.x, qa.y, qa.z, qa.w], 0.225); } }
    this.letters.ride(car.matrix); this.marks.mesh.matrixWorldAutoUpdate = true; this.marks.mesh.matrixWorld.copy(car.matrix);
  }
}
