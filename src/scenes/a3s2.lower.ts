/**
 * III-2, the lower street (docs/acts/act3.md §4.4, T0 to T1b): a sled full of parcels and not one sign on the houses; four signs in the snow and four
 * shops with a picture in the window; and a very tall lantern who falls asleep in the middle of what he sells.
 */
import type { Mesh } from 'three';
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { store } from '../core/store';
import { PIGMENT as Q } from '../core/look-palette';
import { fx } from '../fx';
import { game } from '../game/game';
import { newSet, WordSet, type SetSave } from '../game/sets';
import { curve, Geo, lerp, type V2, type V3 } from '../kit/geo';
import { knife, sled } from '../kit/arch';
import { PAL } from '../kit/stage/palette';
import type { Town, Who } from './a3s2.crew';
import type { Parcel } from './a3s2.goods';
import { C, G, LOWER, onShop, P, SHOPS } from './a3s2.plan';
import { MIRROR } from './a3s2.street';
import type { Place, Sign, Signs } from './a3s2.signs';

const STAMP = ['film', 'notes', 'bean', 'pillow'] as const;
/** The four of them, as they lie in the snow: like cards in a hand. */
const HEAP: readonly { word: number; at: V3; yaw: number; lean: number; roll: number }[] = [
  { word: 3, at: [-13.72, 0.41, 4.55], yaw: 0.16, lean: 0.34, roll: 0.06 }, { word: 2, at: [-11.62, 0.38, 5.5], yaw: 0.05, lean: 0.36, roll: -0.05 }, { word: 0, at: [-9.2, 0.41, 4.5], yaw: -0.07, lean: 0.33, roll: 0.05 }, { word: 1, at: [-7.1, 0.39, 5.35], yaw: -0.16, lean: 0.36, roll: -0.07 },
];
/** Height of the small parcels: the big ones stand on them. */
export const LAYER = 0.46;
export const saves = (): Record<string, SetSave> => store.section('sets', () => ({}) as Record<string, SetSave>);
/** Where the knife of a switch stands: 1 = up, no current. */
export function makeKnife(t: Town, at: V3, yaw: number): (k: number) => void { const g = new Geo(71); knife(g, { word: C.box, pal: PAL.shops, line: 'use' }); const m = t.ctx.prop(g, { shadow: false }); m.position.set(at[0] + Math.sin(yaw) * 0.15, at[1] + 1.13, at[2] + Math.cos(yaw) * 0.15); m.rotation.y = yaw; const set = (k: number): void => { m.rotation.x = lerp(1.75, 0.12, k); }; set(1); return set; }

export class Lower {
  readonly set: WordSet; readonly signs: Sign[] = []; readonly labels: Parcel[] = [];
  private lever!: (k: number) => void; private tool!: Mesh; private sled!: Mesh; private cup!: Mesh; private letter!: Mesh; private readonly v = new Vector3();
  /** What lies on the sled besides the four labelled ones; they travel with it. */ load: { p: Parcel; at: V3 }[] = [];
  /** She may go up now. */ done: () => void = () => { /* set by the scene */ };
  constructor(readonly t: Town, readonly s: Signs) { const all = saves(), key = 'a3s2/lower'; all[key] ??= newSet(); this.set = new WordSet(LOWER.map((w, i) => ({ id: String(i), is: [w] })), (l) => l, all[key], () => store.touch()); }
  get solved(): boolean { return this.t.is('lower'); }

  async build(): Promise<void> {
    const { t, s } = this, { ctx } = t;
    LOWER.forEach((w, i) => { const h = HEAP.find((x) => x.word === i)!; this.signs.push(s.make(w, w.length > 3 ? 0.56 : 0.60, SHOPS[i].word, { at: h.at, yaw: h.yaw, lean: h.lean, roll: h.roll })); });
    this.lever = makeKnife(t, P.switch1, 0.35);
    const g = new Geo(72); sled(g, { length: 3.3, word: 63, pal: PAL.shops }); this.sled = ctx.prop(g, { shadow: 'live' }); this.putSled(P.sled1);
    LOWER.forEach((w, i) => { const p = t.goods.parcel(w, STAMP[i], true, { w: 0.76, h: 0.54, d: 0.54 }); this.labels.push(p); });
    await ctx.breathe();
    // his cup, and the envelope with nothing on it
    const c = new Geo(73); c.paint({ word: 63 }); c.lathe([[0, 0], [0.12, 0], [0.13, 0.015], [0.06, 0.02], [0.085, 0.05], [0.105, 0.12], [0.11, 0.2], [0.098, 0.2], [0.092, 0.165], [0, 0.165]], { sides: 14, color: '#f7f2e8' }); c.lathe([[0.094, 0.17], [0, 0.171]], { sides: 12, color: '#3a2016' }); c.tube(curve([[0.1, 0.17, 0], [0.16, 0.16, 0], [0.16, 0.08, 0], [0.095, 0.07, 0]], 8), 0.013, { sides: 6, color: '#f7f2e8' }); this.cup = ctx.prop(c, { shadow: false }); this.cup.visible = false;
    const e = new Geo(74); e.paint({ word: 63 }); e.box(0.44, 0.30, 0.022, { color: '#fbf4e4', kind: 'paper', bevel: 0.006, line: 'bold' }).move(0, -0.15, 0); e.plate([[-0.21, 0.145], [0, -0.01], [0.21, 0.145]], 0.006, { color: '#f0e4ca', kind: 'paper', line: 'thin' }).move(0, 0, 0.014); e.cyl(0.024, 0.026, 0.01, { sides: 10, color: Q.bengara }).rotX(Math.PI / 2).move(0, -0.01, 0.018); this.letter = ctx.prop(e, { shadow: false }); this.letter.visible = false;
    const w = new Geo(75); w.paint({ word: 63, kind: 'metal', color: '#c9d2dc' }); w.box(0.05, 0.46, 0.03, { bevel: 0.01 }).move(0, 0, 0); for (const e of [-1, 1]) w.box(0.05, 0.13, 0.035, { bevel: 0.01 }).rotZ(-e * 0.35).move(e * 0.055, 0.42, 0); this.tool = ctx.prop(w, { shadow: false }); this.tool.visible = false;
    await ctx.breathe();
    // three sizes on Moka's window sill, each with a gold sign under it
    const k = ctx.geo(76), m = SHOPS[2], sx = m.at[0] + m.win.x, sy = m.win.y, sz = m.at[2] + 0.19; k.paint({ word: C.coffee }); for (const [i, x, h] of [[0, -0.70, 0.30], [1, 0.0, 0.22], [2, 0.62, 0.15]] as const) {
      const r = h * 0.46; k.group(() => { k.lathe([[0, 0], [r * 0.62, 0], [r * 0.98, h * 0.42], [r, h], [r * 0.90, h], [r * 0.86, h * 0.45], [0, h * 0.2]], { sides: 14, color: '#fbf6ea', kind: 'paper', line: 'bold' }); k.lathe([[r * 1.005, h * 0.62], [r * 1.02, h * 0.62], [r * 1.02, h * 0.76], [r * 1.005, h * 0.76]], { sides: 14, color: Q.pine }); k.tube(curve([[r * 0.95, h * 0.82, 0], [r * 1.6, h * 0.76, 0], [r * 1.6, h * 0.34, 0], [r * 0.9, h * 0.28, 0]], 7), h * 0.055, { sides: 5, color: '#fbf6ea', kind: 'paper' }); }).move(sx + x, sy + 0.02, sz);
      k.box(0.31, 0.31, 0.035, { color: '#2c2f35', kind: 'matte', bevel: 0.01, line: 'use' }).move(sx + x, 0.235, sz + 0.075); for (const e of [-1, 1]) k.rod([sx + x + e * 0.1, 0.54, sz + 0.075], [sx + x + e * 0.1, 0.62, sz + 0.05], 0.008, { color: Q.goldLeaf, kind: 'metal', line: 'thin' }); t.g.sign({ id: `size${i}`, text: '大中小'[i], at: [sx + x, 0.39, sz + 0.097], size: 0.25, style: 'paint', color: '#f0c65c', notice: 2.5, use: () => { audio.sfx('ding', { pitch: [-9, -2, 7][i], gain: 0.5 }); t.ctx.after(0.35, () => { audio.sfx('ding', { pitch: [-9, -2, 7][i], gain: 0.3 }); }); } }); // a big cup sounds deep, a small one high
    } ctx.add(k, { shadow: false });
    // ── hands on
    for (const b of this.signs) ctx.interact({ id: `board:${b.word}`, at: { pos: b.board.pos }, lift: 0, r: 0.62, near: 1.15, sign: b.word, priority: 0.2, when: () => b.where === 'home' && !this.solved && !t.busy, use: () => this.lift(b) });
    SHOPS.slice(0, 4).forEach((p, i) => ctx.interact({ id: `shop:${['camera', 'piano', 'coffee', 'hotel'][i]}`, at: onShop(i, p.win.x * 0.4, 1.95, 0.2), r: 1.38, /* the window and the beam over it, where the sign will hang */ stand: [p.at[0], 0.85], when: () => !t.busy && t.hand?.kind !== 'parcel' && t.hand?.kind !== 'lamp', use: () => this.at(i) }));
    ctx.interact({ id: 'switch1', at: [P.switch1[0] + 0.05, 1.2, P.switch1[2] + 0.15], r: 0.5, stand: [P.switch1[0] + 0.35, P.switch1[2] + 0.85], when: () => !t.busy && !this.solved, use: () => this.judge() });
    this.labels.forEach((p, i) => ctx.interact({ id: `label:${i}`, at: { pos: p.pos }, lift: 0.3, r: 0.42, stand: [P.sled1[0] - 1.2 + i * 0.8, 4.72], sign: p.word, priority: 0.1, when: () => !t.busy && !this.solved, use: () => this.look(i) }));
    // ── what helps
    t.g.hint({ id: 'lower', about: { verb: 'hang a word', needs: 'letters from the cable car; the same word on a parcel, with a stamp of what goes with it; a picture in each window', funny: 'the pianist drinks his piano' }, open: () => t.is('arrived') && !this.solved && !t.busy, goal: () => (this.set.full ? 'goal.3-2.b' : 'goal.3-2.a'),
      look: () => { const b = this.missing(); return b ? { at: { pos: b.board.pos }, thing: 'signs in the snow' } : { at: [P.switch1[0], 1.2, P.switch1[2]], thing: 'big switch' }; },
      think: () => { const b = this.missing(); if (!b) return null; const i = LOWER.indexOf(b.word as never); return { a: { pos: this.labels[i].pos, lift: 0.3 }, aName: 'parcel', b: onShop(i, 0, 1.4, 0.3), bName: ['window with three legs', 'window with a lid', 'steaming window', 'window with a moon'][i] }; },
      show: async () => { const b = this.missing(); if (!b) { await t.goTo([P.switch1[0] + 0.35, P.switch1[2] + 0.85]); await this.judge(); return; } const i = LOWER.indexOf(b.word as never); if (t.hand?.id !== b.word) { if (t.hand) t.back(); if (typeof b.where === 'number') { this.set.take(String(b.where)); } await this.lift(b); } await t.goTo([SHOPS[i].at[0], 0.85]); await this.at(i); } });
  }
  private missing(): Sign | null { for (let i = 0; i < 4; i++) if (!this.set.isRight(String(i))) return this.signs[i]; return null; }

  // ───────────────────────────────────────── the sled

  /** The sled and everything on it stands here (middle of its foot). */
  putSled(at: V3, lean = 0): void {
    this.sled.position.set(at[0], at[1], at[2]); this.sled.rotation.z = lean; const s = Math.sin(lean), c = Math.cos(lean), set = (p: Parcel, x: number, y: number, z: number): void => { p.at(at[0] + x * c - y * s, at[1] + x * s + y * c, at[2] + z); p.roll = lean; p.show(); };
    this.labels.forEach((p, i) => { if (this.onSled(p)) set(p, -1.2 + i * 0.8, 0.315 + LAYER, 0.0); }); for (const l of this.load) if (this.loaded(l.p)) set(l.p, l.at[0], l.at[1], l.at[2]);
  }
  private readonly gone = new Set<Parcel>(); private onSled(p: Parcel): boolean { return !this.gone.has(p); }
  /** Is this small one still on it? Asked by putSled(). */ loaded: (p: Parcel) => boolean = () => true;
  /** Chika pulls it up the stairs, all by herself, while nobody has to wait for her. */
  async haul(): Promise<void> {
    const { t } = this, { ctx } = t, c = t.chika, way: V3[] = [[-13.6, 0, 3.4], [-6.4, 0, 3.4], [-4.9, 0, 3.4], [-1.4, P.sled2[1], 3.4], [3.0, P.sled2[1], 3.9], [P.sled2[0] + 2.35, P.sled2[1], P.sled2[2]]];
    await this.wrench(); const pos = this.sled.position, off = ctx.onUpdate(() => { const p = c.pos, dx = p.x - pos.x, dz = p.z - pos.z, d = Math.sqrt(dx * dx + dz * dz), L = 2.35; if (d <= L) return; const k = (d - L) / d, x = pos.x + dx * k, z = pos.z + dz * k, a = this.high(x - 1.4), b = this.high(x + 1.4); this.putSled([x, (a + b) / 2, z], Math.atan2(b - a, 2.8)); });
    c.settle('aim'); audio.sfx('sweep', { gain: 0.4 }); for (const p of way) { await c.walkTo(p, { speed: 2.7 }); } off(); c.settle('stand'); t.mark('sled'); await ctx.tween(0.4, (k) => { this.putSled([lerp(pos.x, P.sled2[0], k), P.sled2[1], lerp(pos.z, P.sled2[2], k)]); }); audio.sfx('thud', { gain: 0.3 }); ctx.app.shadows.dirty = true; void c.play('sigh'); this.done();
  }
  private high(x: number): number { const s = P.stairs; return lerp(0, P.sled2[1], Math.min(1, Math.max(0, (x - s.x0) / (s.x1 - s.x0)))); }

  /** Chika sits on her parcels, with her boots over the end of the sled, until there is something to do. */
  private seat(): void { const c = this.t.chika; if (this.solved) return; c.stop(); c.nav = null; c.place(SEAT, 1.2); c.settle('sit'); this.seated = true; }
  private seated = false; private cold = 7;
  /** It is cold up there. She says so now and then, long before anybody asks. */
  update(dt: number): void { const { t } = this; if (!this.seated || t.busy || this.solved || t.ctx.app.input.locked) return; this.cold -= dt; if (this.cold > 0) return; this.cold = 27; void t.say('chika', 'サムイ…', { act: 'shiver', romaji: 'samui…', hold: 1.2 }); }
  private async down(): Promise<void> {
    if (!this.seated) return; this.seated = false; const { ctx } = this.t, c = this.t.chika, to: V3 = [SEAT[0] + 1.35, 0, SEAT[2] - 0.15]; c.settle('stand'); await ctx.tween(0.3, (k) => { c.pos.set(lerp(SEAT[0], to[0], k), lerp(SEAT[1], 0, k * k) + Math.sin(k * Math.PI) * 0.22, lerp(SEAT[2], to[2], k)); }, ease.linear); audio.sfx('pof', { gain: 0.25 }); c.nav = ctx.nav; c.place(to, 1.2);
  }
  /** One lamp up there sits badly. She has a wrench for that. The lamp does not mind. */
  private async wrench(): Promise<void> {
    const { t, s } = this, { ctx } = t, c = t.chika, b = this.signs[0], x = SHOPS[0].at[0], l = b.lamps[2]; if (t.busy || b.where !== 0 || !l) return; await c.walkTo([x + 0.62, 0, 0.75], { speed: 4.6 }); if (t.busy || b.where !== 0) return; await c.turnTo([x + 0.62, -1] as never); this.tool.visible = true; const v = this.v, off = ctx.onUpdate(() => { c.hand(1, v); this.tool.position.copy(v); this.tool.rotation.set(-0.5, c.yaw, 0.2); });
    c.lookAt([l.pos.x, l.pos.y, l.pos.z]); await ctx.wait(0.5); for (let i = 0; i < 2; i++) { void c.play('jump'); audio.sfx('foxhop', { gain: 0.2 }); await ctx.wait(0.24); audio.sfx('clank', { pitch: 5 + i * 3, gain: 0.6, pan: t.pan(x) }); fx.sparkle([l.pos.x, l.pos.y - 0.2, l.pos.z + 0.2], { size: 0.7, quiet: true }); void this.swing(b, 1.5); s.steady(1.5); await ctx.wait(0.42); }
    c.lookAt(t.her); void c.play('yoshi'); await ctx.wait(1.05); c.lookAt([l.pos.x, l.pos.y, l.pos.z]); await ctx.wait(0.55); void c.play('sigh'); await ctx.wait(0.7); off(); this.tool.visible = false; c.lookAt(null);
  }

  // ───────────────────────────────────────── hang, swap, take down

  private async lift(b: Sign): Promise<void> { const { t, s } = this; if (t.hand) t.back(); audio.sfx('tray', { gain: 0.6 }); void t.her.play('reach'); b.where = 'air'; const p = t.her.pos; await s.move(b, { at: [p.x, p.y + 1.66, p.z] }, 0.42, 0.3, 0); if (b.where !== 'air') return; s.carry(b, () => this.away(b)); void s.read(b, 'snow'); t.g.progress(); }
  /** Back into the snow. */
  private away(b: Sign): void { b.where = 'home'; audio.sfx('pof', { gain: 0.4, delay: 0.7 }); void this.s.move(b, b.home, 0.8, 1.0); }
  private async at(i: number): Promise<void> {
    const { t, s } = this; if (this.solved) return this.toy(i); const h = t.hand, here = s.at(i);
    if (!h) { if (!here) { audio.sfx('knock', { pan: t.pan(SHOPS[i].at[0]) }); void t.her.play('knock'); await t.ctx.wait(0.7); if (i === 2) { audio.sfx('snore'); } return; } this.set.take(String(i)); await this.lift(here); return; }
    const b = this.signs.find((x) => x.word === h.id); if (!b) return; t.drop(); if (here) { this.set.take(String(i)); this.away(here); }
    this.set.put(String(i), b.word); b.where = i; void t.her.play('hang'); await s.move(b, s.hook(i), 0.55, 0.35, 0); audio.sfx('hang', { pan: t.pan(SHOPS[i].at[0]) }); void this.swing(b); void this.glance(i); t.g.saw(b.word, 'hook'); t.g.progress(); if (this.set.full) void this.ready();
  }
  /** Somebody lives behind that window. He comes up, looks at what hangs over his door now, and goes back to bed: no yes, no no, but there is somebody. */
  private async glance(i: number): Promise<void> { const { t } = this, w = t.windows; if (this.solved || t.busy) return; w.act(i, 'glance'); w.light(i, 0.42, 0.3); audio.sfx('say', { who: 'lantern', pitch: [2, 5, -7, -2][i], gain: 0.35, delay: 0.55, pan: t.pan(SHOPS[i].at[0]) }); await t.ctx.wait(2.5); if (this.solved || t.busy) return; w.light(i, 0, 0.3); await t.ctx.wait(0.35); if (this.solved || t.busy) return; if (i === 2) this.nap(); else w.act(i, 'gone'); }
  /** It swings a little on its chains. */
  async swing(b: Sign, k = 1): Promise<void> { const w = b.where; await this.t.ctx.tween(1.1, (q) => { if (b.where !== w) return; b.board.roll = Math.sin(q * 15) * 0.07 * k * (1 - q); this.s.show(b); }, ease.linear); }
  /** All four hang: Chika puts her hand on the switch and looks at her. */
  private async ready(): Promise<void> { const { t } = this, c = t.chika; if (t.busy) return; await this.down(); c.settle('stand'); await c.walkTo([P.switch1[0] + 0.62, 0, P.switch1[2] + 0.5], { speed: 3 }); if (t.busy) return; await c.turnTo([P.switch1[0], P.switch1[2]] as never); void c.play('reach'); await t.ctx.wait(0.8); c.lookAt(t.her); }
  /** A lit street is a toy: she takes a sign down, hangs it over another door, and the two change places. */
  toy: (i: number) => Promise<void> = async () => { /* set by the upper street */ };
  /** A parcel from close by: the word on it, and what goes with it. */
  private async look(i: number): Promise<void> { const { t } = this, p = this.labels[i]; void t.ctx.cam.play('sled', 1.2); this.near = true; this.out ??= game.closeUp(() => { void t.ctx.cam.play('lower', 1.6); this.far(); }); t.her.lookAt([p.pos.x, p.pos.y + 0.2, p.pos.z]); t.g.saw(p.word, `label.${i}`); for (const c of p.word) { audio.beat(c, 0.45, t.pan(p.pos.x)); await t.ctx.wait(0.14); } p.grow = 1; await t.ctx.tween(0.3, (k) => { p.grow = 1 + 0.08 * Math.sin(k * Math.PI); p.show(); }); await t.ctx.wait(0.4); t.her.lookAt(null); }
  /** The camera is at the parcels. */ near = false;
  /** What leads out of that view (the mark at the edge, Esc), while there is one. */ private out: (() => void) | null = null;
  far(): void { this.near = false; this.out?.(); this.out = null; }

  // ───────────────────────────────────────── the switch

  private async judge(): Promise<void> {
    const { t, s } = this, { ctx } = t; if (t.busy || this.solved) return; void t.her.play('reach'); audio.sfx('switch', { pan: -0.4 });
    if (!this.set.full) { await ctx.tween(0.35, (k) => this.lever(1 - 0.35 * Math.sin(k * Math.PI))); audio.sfx('clank', { gain: 0.35 }); void t.chika.play('shake'); await ctx.wait(0.8); return; }
    t.busy = true; try {
      await ctx.cutscene(async () => {
        await ctx.tween(0.2, (k) => this.lever(1 - k)); audio.sfx('relay'); const v = this.set.judge(); store.save(); for (const b of this.signs) t.g.saw(b.word, 'hook');
        void ctx.cam.play('lower', 1.0); await ctx.wait(0.25);
        for (const k of [0.8, 0.15, 0.6, 0.05, 0.9]) { this.all(k); await ctx.wait(0.075); }
        if (v.right) { await this.right(); return; }
        this.all(0); audio.sfx('snuff'); audio.sfx('buzz', { gain: 0.5 }); await ctx.tween(0.3, (k) => this.lever(k)); audio.sfx('clank', { gain: 0.4 }); void t.say('chika', 'アレ？', { act: 'huh' }); await ctx.wait(1.4); if (v.drop !== null) await this.help(Number(v.drop));
      });
    } finally { t.busy = false; } t.g.progress();
  }
  /** The current runs through the whole row at once: signs, windows. */
  private all(k: number): void { const { t, s } = this; for (const b of this.signs) t.lit(b.lamps, k); for (let i = 0; i < 4; i++) { t.windows.light(i, k * 0.75 + (i === 2 ? 0.2 : 0), 0); s.t.windows.sign(i, k); } }
  /** From the third miss on: the first wrong keeper does what his sign says, and then the sign falls. */
  private async help(i: number): Promise<void> {
    const { t, s } = this, { ctx } = t, b = s.at(i); if (!b) return; const p = SHOPS[i], w = t.windows, c = t.chika; void this.down().then(() => c.walkTo([p.at[0] + 1.5, 0, 2.2], { speed: 3.6 })); await ctx.cam.play({ ...ctx.cam.shots.row, look: [p.at[0] + 0.3, 1.9, 0.4] }, 1.3); await c.turnTo([p.at[0], p.at[2]] as never);
    t.lit(b.lamps, 0.9); w.light(i, 0.95, 0.25); w.sign(i, 0.9); audio.sfx('light'); s.shops[i].open = true; s.obey(i); void t.say('chika', 'ダメ…', { act: 'shake', romaji: 'dame…' }); await ctx.wait(4.3);
    s.shops[i].open = false; w.act(i, 'gone'); w.thing(i, s.shops[i].it); w.light(i, 0, 0.3); w.sign(i, 0); t.lit(b.lamps, 0); audio.sfx('clank'); this.set.take(String(i)); b.where = 'air'; await s.move(b, { at: [p.at[0], 0.38, 2.6], lean: 1.15, yaw: 0.3, roll: 0.3 }, 0.5, 0.05); audio.sfx('pof'); fx.puff([p.at[0], 0.2, 2.6], { quiet: true }); await ctx.wait(0.5); b.where = 'home'; await s.move(b, b.home, 0.9, 1.2); void ctx.cam.play('lower', 1.4); this.nap();
  }
  /** One light is never quite out: his. */
  nap(): void { const w = this.t.windows; if (this.solved) return; w.thing(2, 'coffee'); w.act(2, 'nap'); w.light(2, 0.34, 1.2); }

  /** Shop by shop, with her finger and her voice. */
  private async right(): Promise<void> {
    const { t, s } = this, { ctx } = t, c = t.chika, w = t.windows, cam = ctx.cam; this.all(0); t.mark('lower'); audio.loop('neon', 0.18); void t.flood(C.box, P.switch1, 1.6, 40); void ctx.tween(6, (k) => { MIRROR.uWet.value = lerp(DRY, 1, k); }); await this.down();
    for (let i = 0; i < 4; i++) {
      const x = SHOPS[i].at[0], b = this.signs[i]; void cam.play({ ...cam.shots.row, look: [Math.max(-14.9, Math.min(-9.7, x + 1.0)), 1.95, 0.6] }, i ? 1.7 : 1.3, i ? ease.inOut : ease.soft); await c.walkTo([x + (i < 3 ? 1.75 : -1.75), 0, 2.35], { speed: 4.2 });
      this.wake(i); await t.call(onShop(i, SHOPS[i].win.x, 1.5, 0), b.word, { yoshi: true, quick: true, lamps: b.lamps });
    }
    audio.cue('solved'); void t.L.fade(G.low, 1, 2.4, 'climb'); void cam.play('lower', 2.2); this.set.told(); t.g.confirm([...LOWER], 'lower', { quiet: true }); await ctx.wait(0.5); await this.parcels(); void this.cupOf();
  }
  /** One shop: the light comes from its window, the colour from its light, and somebody stretches. */
  private wake(i: number): void {
    const { t, s } = this, w = t.windows, at = onShop(i, SHOPS[i].win.x, 1.5, 0.1), b = this.signs[i]; audio.sfx('light', { pan: t.pan(at[0]) }); audio.cue('word'); b.on = true; w.thing(i, s.shops[i].it); w.named(i, 1); w.act(i, 'wake'); w.light(i, 1, 0.45); w.sign(i, 1); void t.give(b.word, at, { seconds: 1.7, reach: 8 }); t.lamp(C.lit + i, true, at); fx.sparkle([at[0], at[1] + 0.2, at[2] + 0.3], { size: 1.2, quiet: true });
    void t.ctx.wait(1.6).then(() => { s.open(i); s.obey(i, true); });
  }
  /** Four parcels, three pairs of quick legs. The fourth is Moka's, and Moka does not run. */
  private async parcels(): Promise<void> {
    const { t } = this, { ctx } = t, run: readonly [Who, number][] = [['photo', 0], ['pianist', 1], ['host', 3]];
    await Promise.all(run.map(async ([id, i], k) => {
      const a = t.cast[id], d = onShop(i, SHOPS[i].door, 0, 0.75), p = this.labels[i], spot: V3 = [P.sled1[0] - 1.2 + i * 0.8, 0, P.sled1[2] - 0.85]; await ctx.wait(k * 0.28); a.place(d, 0); a.visible = true; a.flame = 1.2; audio.sfx('bell', { gain: 0.25, pitch: 5 + k * 3, pan: t.pan(d[0]) }); fx.puff([d[0], 0.3, d[2]], { quiet: true, size: 0.7 }); void a.play('jump'); await ctx.wait(0.25);
      await a.walkTo(spot, { speed: 4.6 }); this.gone.add(p); const hop = p.pos.clone(); audio.sfx('tray', { gain: 0.6, pitch: k * 2 }); a.settle('hold'); void a.play('jump'); let f = 0; const off = ctx.onUpdate((dt) => { f = Math.min(1, f + dt / 0.3); a.body.point('chest', HOLD, this.v); p.pos.set(lerp(hop.x, a.pos.x + Math.sin(a.yaw) * 0.42, f), lerp(hop.y, a.pos.y + a.air + 0.52, f) + Math.sin(f * Math.PI) * 0.4, lerp(hop.z, a.pos.z + Math.cos(a.yaw) * 0.42, f)); p.yaw = a.yaw * f; p.roll = 0; p.show(); });
      await ctx.wait(0.45); await a.walkTo(d, { speed: 4.4 }); off(); audio.sfx('knock', { gain: 0.4, pitch: -5, pan: t.pan(d[0]) }); p.grow = 0; p.show(); a.visible = false;
    }));
  }
  /** He sells coffee. It keeps him awake as long as he drinks it himself. He gives her the last cup. */
  private async cupOf(): Promise<void> {
    const { t } = this, { ctx, her, g } = t; if (t.is('cup') || this.pouring) return; this.pouring = true; const m = t.cast.moka, d = onShop(2, SHOPS[2].door, 0, 0.6), here: V3 = [d[0] - 0.55, 0, 1.6], hers: V3 = [d[0] - 1.95, 0, 1.6], f = g.fox, w = t.windows;
    t.busy = true; const mug = this.cup, env = this.letter;
    try {
      await ctx.cutscene(async () => {
        void ctx.cam.play('cup', 1.9); this.s.shops[2].open = false; w.act(2, 'gone'); m.place(d, 0); m.visible = true; m.flame = 0.8; void her.walkTo(hers, { speed: 3, face: 0.95 }); void t.chika.walkTo([here[0] + 1.35, 0, 1.45], { speed: 3.4 }).then(() => t.chika.turnTo(-0.85)); await m.walkTo(here, { speed: 1.4, free: true }); await m.turnTo(-0.9);
        // コーーー… and he is gone. ヒー。
        const p = this.labels[2]; this.gone.add(p); void t.chika.play('reach'); await this.fly(p, [m.pos.x + 0.45, 0.95, m.pos.z + 0.35], 0.6); p.grow = 0; p.show(); audio.sfx('tray', { gain: 0.5 }); m.gape = 0.2;
        void t.say('moka', 'コーーー…', { romaji: 'koooo…', hold: 2.6, words: [] }); await ctx.wait(0.75); m.settle('lean'); void ctx.tween(1.6, (k) => { m.shut = k; m.gape = 0.5 * (1 - k); m.flame = 0.8 - 0.4 * k; }); await ctx.wait(1.5); audio.sfx('snore'); t.chika.lookAt(m); await ctx.wait(1.25); audio.sfx('snore', { pitch: -2 }); await ctx.wait(0.8); void t.chika.play('huh'); await ctx.wait(0.45);
        m.settle('stand'); m.shut = 0; m.flame = 1; void m.play('surprise'); audio.sfx('pop', { pitch: -5, gain: 0.5 }); await t.say('moka', 'ヒー。', { romaji: 'hii.', hold: 0.9, words: [] }); g.saw('コーヒー', 'moka');
        // she is cold. He sees it
        void her.play('shiver'); audio.sfx('sniff'); m.lookAt(her); await ctx.wait(1.1); m.settle('peer'); await t.say('moka', 'mo.cold', { hold: 1.0 }); g.confirm(['サムイ', 'ノム'], 'moka', { quiet: true });
        void g.tell('s32.cup'); mug.visible = true; m.settle('hold'); const from: V3 = [m.pos.x - 0.38, 1.02, m.pos.z + 0.22], q = her.pos, to = (): V3 => [q.x + Math.sin(her.yaw) * 0.30, q.y + 0.56, q.z + Math.cos(her.yaw) * 0.30]; mug.position.set(...from); fx.smoke([from[0], from[1] + 0.25, from[2]], { size: 0.5, quiet: true }); await ctx.wait(0.8); void m.play('reach'); await ctx.tween(0.9, (k) => { const b = to(); mug.position.set(lerp(from[0], b[0], k), lerp(from[1], b[1], k) + Math.sin(k * Math.PI) * 0.12, lerp(from[2], b[2], k)); }); her.settle('holdOut'); audio.sfx('tray', { gain: 0.3 }); m.settle('stand'); void ctx.tween(2, (k) => { m.flame = 1 - 0.35 * k; });
        void her.play('delight'); fx.smoke([mug.position.x, mug.position.y + 0.25, mug.position.z], { size: 0.6, quiet: true }); audio.sfx('breathe', { gain: 0.4 }); await ctx.wait(1.7); mug.visible = false; void her.play('bow'); await ctx.wait(1.3);
        // and what is that? He holds it to his own light, closer and closer
        env.visible = true; const a = to(); env.position.set(...a); env.rotation.set(-0.3, her.yaw, 0); audio.sfx('page', { gain: 0.5 }); her.settle('holdOut'); await ctx.wait(0.6); void m.play('reach'); await m.turnTo(-0.25); const near = (k: number): V3 => { m.face3(this.v, 0.02); return [this.v.x + Math.sin(m.yaw) * lerp(0.62, 0.12, k), this.v.y - 0.05, this.v.z + Math.cos(m.yaw) * lerp(0.62, 0.12, k)]; };
        her.settle('stand'); await ctx.tween(0.8, (k) => { const b = near(0); env.position.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); env.rotation.set(0.05 * k, lerp(her.yaw, m.yaw, k), 0); }); m.settle('hold'); void f.sit([here[0] - 0.75, 0, here[2] + 0.75], { speed: 3, look: env.position as never }); await ctx.tween(1.9, (k) => { const b = near(k); env.position.set(...b); env.rotation.set(0.05, m.yaw, 0.06 * Math.sin(k * 9)); m.shut = 0.5 * k; }); f.settle('stand');
        m.settle('lean'); audio.sfx('snore'); await ctx.tween(1.5, (k) => { m.shut = 0.5 + 0.5 * k; const b = near(1); env.position.set(b[0], b[1] - 0.04 * k, b[2]); env.rotation.set(0.35 * k, m.yaw, 0.2 * k); });
        // the fox has watched this long enough
        audio.sfx('foxhop'); void f.do('leap'); const b = env.position.clone(); await ctx.tween(0.34, (k) => { env.position.set(lerp(b.x, f.at.x, k), lerp(b.y, f.at.y + 0.35, k) + 0.25 * Math.sin(k * Math.PI), lerp(b.z, f.at.z + 0.15, k)); env.rotation.set(0.6 * k, m.yaw, 1.2 * k); }); audio.sfx('page'); void her.play('surprise'); await f.sit([her.pos.x + 0.45, 0, her.pos.z + 0.35], { speed: 4.2 }); env.visible = false; void her.play('pat'); await ctx.wait(0.8);
      }, { skip: true });
    } finally { this.after(); t.busy = false; }
    void m.walkTo(d, { speed: 0.9, free: true }).then(() => { m.visible = false; m.shut = 0; const s = this.s.shops[2]; s.open = true; this.s.obey(2, true); audio.sfx('knock', { gain: 0.25, pitch: -6 }); });
    void ctx.cam.play('lower', 1.8); this.s.blinks = true; void this.haul(); t.g.progress();
  }
  private pouring = false;
  /** Whatever was skipped. */
  private after(): void { const { t } = this, m = t.cast.moka; t.mark('cup'); this.cup.visible = this.letter.visible = false; m.stop(); m.settle('lean'); m.gape = 0; m.shut = 0.6; m.flame = 0.65; t.her.settle('stand'); t.g.confirm(['サムイ', 'ノム'], 'moka', { quiet: true }); for (const p of this.labels) { this.gone.add(p); p.grow = 0; p.show(); } t.g.fox.follow(); t.chika.stop(); }
  private async fly(p: Parcel, to: V3, seconds: number): Promise<void> { const a = p.pos.clone(); await this.t.ctx.tween(seconds, (k) => { p.pos.set(lerp(a.x, to[0], k), lerp(a.y, to[1], k) + Math.sin(k * Math.PI) * 0.6, lerp(a.z, to[2], k)); p.show(); }); }

  // ───────────────────────────────────────── arriving, and coming back

  /** T0: a sled, four labels, and a street without a word on it. */
  async arrive(): Promise<void> {
    const { t } = this, { ctx } = t, c = t.chika; if (t.is('arrived')) return; const at = P.chika1, unlock = ctx.app.input.lock('arrive'); c.place([-19.2, 0, 5.9], Math.PI / 2); c.settle('aim'); this.putSled([-21.5, 0, 5.8]);
    try {
      void ctx.wait(0.4).then(() => t.g.tell('s32.arrive')); const pull = c.walkTo([at[0] + 0.25, 0, at[2] + 0.2], { speed: 1.75 }), off = ctx.onUpdate(() => { this.putSled([Math.min(P.sled1[0], c.pos.x - 2.35), 0, lerp(5.8, P.sled1[2], Math.min(1, Math.max(0, (c.pos.x + 19) / 4)))]); }); void ctx.wait(1.9).then(() => ctx.cam.play('lower', 3.0)); void ctx.wait(2.4).then(() => t.her.walkTo([-18.3, 0, 2.2], { speed: 1.9, free: true, face: 0.9 })); await pull; off(); this.putSled(P.sled1); ctx.app.shadows.dirty = true; c.settle('stand'); audio.sfx('thud', { gain: 0.3 });
      await c.turnTo([P.sled1[0], P.sled1[2]] as never); void c.play('reach'); await ctx.wait(0.35); const p = this.labels[1]; await ctx.tween(0.3, (k) => { p.grow = 1 + 0.12 * Math.sin(k * Math.PI); p.show(); }); await t.say('chika', 'ピアノ…', { romaji: 'piano…', hold: 0.5, words: [] }); t.g.saw('ピアノ', 'label.1');
      await c.turnTo([-13.6, -0.5] as never); void c.play('point'); await ctx.wait(0.7); await ctx.tween(0.3, (k) => { c.blank = k; }); void c.play('huh'); await ctx.wait(1.4); c.settle('droop'); void ctx.tween(0.5, (k) => { c.blank = 1 - k; }); await ctx.wait(0.8);
    } finally { unlock(); }
    t.mark('arrived'); void c.walkTo([SEAT[0] + 1.3, 0, SEAT[2]], { speed: 2.4 }).then(async () => { if (this.solved || t.busy || this.set.full) return; await c.turnTo(1.2); void c.play('jump'); await ctx.tween(0.32, (k) => { c.pos.set(lerp(SEAT[0] + 1.3, SEAT[0], k), lerp(0, SEAT[1], k) + Math.sin(k * Math.PI) * 0.25, SEAT[2]); }, ease.linear); this.seat(); audio.sfx('tray', { gain: 0.4 }); });
  }
  restore(): void {
    const { t, s } = this, w = t.windows; for (let i = 0; i < 4; i++) { w.thing(i, s.shops[i].it); }
    if (!this.solved) { for (const b of this.signs) { const i = this.set.tagOf(b.word); if (i !== null) { b.where = Number(i); s.lay(b, s.hook(b.where)); } } this.nap(); MIRROR.uWet.value = DRY; if (t.is('arrived')) this.seat(); else t.chika.place([-19.2, 0, 5.9], 2.6); this.putSled(P.sled1); if (this.set.full) void t.ctx.opened.then(() => this.ready()); return; }
    MIRROR.uWet.value = 1; t.L.set(G.low, 1); t.ctx.reveal.set(C.box, 1); this.lever(0); this.signs.forEach((b, i) => { b.where = i; b.on = true; s.lay(b, s.hook(i)); t.lit(b.lamps, 1); w.named(i, 1); w.light(i, 1, 0); w.sign(i, 1); t.ctx.reveal.set(SHOPS[i].word, 1); t.lamp(C.lit + i, true); s.open(i); s.obey(i, true); });
    if (!t.is('cup')) { t.chika.place([-13.4, 0, 2.6], 0); this.putSled(P.sled1); void t.ctx.opened.then(() => t.ctx.wait(0.4)).then(() => this.cupOf()); return; }
    for (const p of this.labels) { this.gone.add(p); p.grow = 0; p.show(); } s.blinks = true;
    if (!t.is('sled')) { t.chika.place([-14.9, 0, 4.6], 1.5); this.putSled(P.sled1); void t.ctx.opened.then(() => this.haul()); } else { this.putSled(P.sled2); t.chika.place(P.chika2, 0); }
  }
}
const HOLD: V3 = [0, 0.4, 0.3];
/** Top of the parcel at the right end of the sled. */
const SEAT: V3 = [P.sled1[0] + 1.24, 0.32 + 0.46 + 0.54, P.sled1[2] + 0.02];
/** How wet the snow is while the street sleeps: nothing shines, so nothing thaws. */
const DRY = 0.4;
export type { Place, V2 };
