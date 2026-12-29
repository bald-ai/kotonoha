/**
 * III-2, the lower street (docs/acts/act3.md §4.4, T0 to T1b): four signs in the snow and four dark shops with a picture in the window. EVERY SIGN IS ANSWERED AT ONCE:
 * over its own shop it lights up, the window, the colours, the keeper who stretches; over another one the keeper does with his thing whatever is written over his door, and
 * the sign comes back into her hands. After the fourth the whole street shines, and a very tall lantern falls asleep in the middle of what he sells.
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
import { toBeatRomaji } from '../lang';
import { str } from '../game/strings';
import type { Asked, Town } from './a3s2.crew';
import type { Parcel } from './a3s2.goods';
import { Places } from './a3s2.places';
import { C, G, LOWER, onShop, P, SHOPS, UP } from './a3s2.plan';
import { MIRROR } from './a3s2.street';
import type { Place, Sign, Signs } from './a3s2.signs';

/** The four of them, as they lie in the snow: like cards in a hand, none of them in front of its own shop. */
const HEAP: readonly { word: number; at: V3; yaw: number; lean: number; roll: number }[] = [
  { word: 0, at: [-14.2, 0.41, 4.55], yaw: 0.16, lean: 0.34, roll: 0.06 }, { word: 2, at: [-12.1, 0.38, 5.5], yaw: 0.05, lean: 0.36, roll: -0.05 }, { word: 3, at: [-9.75, 0.41, 4.5], yaw: -0.07, lean: 0.33, roll: 0.05 }, { word: 1, at: [-7.75, 0.39, 5.35], yaw: -0.16, lean: 0.36, roll: -0.07 },
];
/** Height of the small parcels: the big ones stand on them. */
export const LAYER = 0.46;
export const saves = (): Record<string, SetSave> => store.section('sets', () => ({}) as Record<string, SetSave>);
/** Where the knife of a switch stands: 1 = up, no current. */
export function makeKnife(t: Town, at: V3, yaw: number): (k: number) => void { const g = new Geo(71); knife(g, { word: C.box, pal: PAL.shops, line: 'use' }); const m = t.ctx.prop(g, { shadow: false }); m.position.set(at[0] + Math.sin(yaw) * 0.15, at[1] + 1.13, at[2] + Math.cos(yaw) * 0.15); m.rotation.y = yaw; const set = (k: number): void => { m.rotation.x = lerp(1.75, 0.12, k); }; set(1); return set; }

export class Lower {
  readonly set: WordSet; readonly signs: Sign[] = [];
  private lever!: (k: number) => void; private sled!: Mesh; private cup!: Mesh; /** Shops in which somebody is reading a wrong sign just now. */ private readonly trying = new Set<number>();
  /** What lies on the sled. It waits at the upper end of the street, in front of the shops it is for. */ load: { p: Parcel; at: V3 }[] = [];
  constructor(readonly t: Town, readonly s: Signs) { const all = saves(), key = 'a3s2/lower'; all[key] ??= newSet(); this.set = new WordSet(LOWER.map((w, i) => ({ id: String(i), is: [w] })), (l) => l, all[key], () => store.touch()); this.set.each = true; }
  get solved(): boolean { return this.t.is('lower'); }

  async build(): Promise<void> {
    const { t, s } = this, { ctx } = t;
    LOWER.forEach((w, i) => { const h = HEAP.find((x) => x.word === i)!; this.signs.push(s.make(w, w.length > 3 ? 0.56 : 0.60, SHOPS[i].word, { at: h.at, yaw: h.yaw, lean: h.lean, roll: h.roll })); });
    this.lever = makeKnife(t, P.switch1, 0.35);
    const g = new Geo(72); sled(g, { length: 3.3, word: 63, pal: PAL.shops }); this.sled = ctx.prop(g, { shadow: 'live' }); this.putSled(P.sled2);
    await ctx.breathe();
    // his cup
    const c = new Geo(73); c.paint({ word: 63 }); c.lathe([[0, 0], [0.12, 0], [0.13, 0.015], [0.06, 0.02], [0.085, 0.05], [0.105, 0.12], [0.11, 0.2], [0.098, 0.2], [0.092, 0.165], [0, 0.165]], { sides: 14, color: '#f7f2e8' }); c.lathe([[0.094, 0.17], [0, 0.171]], { sides: 12, color: '#3a2016' }); c.tube(curve([[0.1, 0.17, 0], [0.16, 0.16, 0], [0.16, 0.08, 0], [0.095, 0.07, 0]], 8), 0.013, { sides: 6, color: '#f7f2e8' }); this.cup = ctx.prop(c, { shadow: false }); this.cup.visible = false;
    await ctx.breathe();
    // three sizes on Moka's window sill, each with a gold sign under it
    const k = ctx.geo(76), m = SHOPS[2], sx = m.at[0] + m.win.x, sy = m.win.y, sz = m.at[2] + 0.19; k.paint({ word: C.coffee }); for (const [i, x, h] of [[0, -0.70, 0.30], [1, 0.0, 0.22], [2, 0.62, 0.15]] as const) {
      const r = h * 0.46; k.group(() => { k.lathe([[0, 0], [r * 0.62, 0], [r * 0.98, h * 0.42], [r, h], [r * 0.90, h], [r * 0.86, h * 0.45], [0, h * 0.2]], { sides: 14, color: '#fbf6ea', kind: 'paper', line: 'bold' }); k.lathe([[r * 1.005, h * 0.62], [r * 1.02, h * 0.62], [r * 1.02, h * 0.76], [r * 1.005, h * 0.76]], { sides: 14, color: Q.pine }); k.tube(curve([[r * 0.95, h * 0.82, 0], [r * 1.6, h * 0.76, 0], [r * 1.6, h * 0.34, 0], [r * 0.9, h * 0.28, 0]], 7), h * 0.055, { sides: 5, color: '#fbf6ea', kind: 'paper' }); }).move(sx + x, sy + 0.02, sz);
      k.box(0.31, 0.31, 0.035, { color: '#2c2f35', kind: 'matte', bevel: 0.01, line: 'use' }).move(sx + x, 0.235, sz + 0.075); for (const e of [-1, 1]) k.rod([sx + x + e * 0.1, 0.54, sz + 0.075], [sx + x + e * 0.1, 0.62, sz + 0.05], 0.008, { color: Q.goldLeaf, kind: 'metal', line: 'thin' }); t.g.sign({ id: `size${i}`, text: '大中小'[i], at: [sx + x, 0.39, sz + 0.097], size: 0.25, style: 'paint', color: '#f0c65c', notice: 2.5, use: () => { audio.sfx('ding', { pitch: [-9, -2, 7][i], gain: 0.5 }); t.ctx.after(0.35, () => { audio.sfx('ding', { pitch: [-9, -2, 7][i], gain: 0.3 }); }); } }); // a big cup sounds deep, a small one high
    } ctx.add(k, { shadow: false });
    // where a sign is missing
    { const pl = new Places(t, 'board', 0.92); for (let i = 0; i < 4; i++) pl.add(s.hook(i).at, () => !this.solved && !s.at(i)); }
    // ── hands on
    for (const b of this.signs) ctx.interact({ id: `board:${b.word}`, at: { pos: b.board.pos }, lift: 0, r: 0.62, near: 1.15, sign: b.word, priority: 0.2, when: () => b.where === 'home' && !this.solved && !t.busy, use: () => { void this.lift(b); } });
    SHOPS.slice(0, 4).forEach((p, i) => ctx.interact({ id: `shop:${['camera', 'piano', 'coffee', 'hotel'][i]}`, at: onShop(i, p.win.x * 0.4, 1.95, 0.2), r: 1.56, /* the window and the beam over it, and all of the golden leaf that waits up there for a sign */ stand: [p.at[0], 0.85], when: () => !t.busy && t.hand?.kind !== 'parcel' && t.hand?.kind !== 'lamp' && !this.trying.has(i) && !(this.solved && !t.is('out')), not: () => (this.solved ? (this.greet(i), true) : null), use: () => this.at(i) }));
    ctx.interact({ id: 'switch1', at: [P.switch1[0] + 0.05, 1.2, P.switch1[2] + 0.15], r: 0.5, stand: [P.switch1[0] + 0.35, P.switch1[2] + 0.85], when: () => false, use: () => { /* it falls by itself when the fourth sign burns; what it says to a click: answers.ts */ } });
    // ── what helps
    t.g.hint({ id: 'lower', about: { verb: 'hang a word', needs: 'letters from the cable car, read out loud; a picture in each window', funny: 'the pianist drinks his piano' }, open: () => t.is('arrived') && !this.solved && !t.busy, count: () => ({ of: 4, done: LOWER.filter((_, i) => this.set.isRight(String(i))).length }),
      look: () => { const h = this.inHand(), b = h ?? this.missing(); return b ? { at: { pos: b.board.pos }, thing: h ? 'sign in your hands' : 'signs in the snow' } : null; },
      think: () => { const b = this.inHand() ?? this.missing(); if (!b) return null; const i = LOWER.indexOf(b.word as never), bName = ['window with three legs', 'window with a lid', 'steaming window', 'window with a moon'][i]; return { a: { pos: b.board.pos }, aName: 'sign', b: onShop(i, 0, 1.4, 0.3), bName, line: str('s32.window', { word: b.word, sound: toBeatRomaji(b.word), window: bName }) }; },
      show: async () => { const b = this.missing(); if (!b) return; const i = LOWER.indexOf(b.word as never); if (t.hand?.id !== b.word) { if (t.hand) t.back(); await this.lift(b); } await t.goTo([SHOPS[i].at[0], 0.85]); await this.at(i); } });
  }
  /** What she would like to have read to her now: the sign in her hands, else the next one that lies in the snow. */
  asked(): Asked | null { const b = this.solved ? null : this.inHand() ?? this.missing(), p = b?.board.pos; return b && p ? { word: b.word, at: [p.x, p.y, p.z], lamps: b.lamps } : null; }
  /** He pulls at the first sign with both hands. */ get tugs(): boolean { return this.tugging; }
  /** The sign she holds. */ private inHand(): Sign | null { const h = this.t.hand; return (h?.kind === 'board' ? this.signs.find((x) => x.word === h.id) : undefined) ?? null; }
  private missing(): Sign | null { for (let i = 0; i < 4; i++) if (!this.set.isRight(String(i))) return this.signs[i]; return null; }

  // ───────────────────────────────────────── the sled

  /** The sled and everything on it stands here (middle of its foot). */
  putSled(at: V3, lean = 0): void {
    this.sled.position.set(at[0], at[1], at[2]); this.sled.rotation.z = lean; const s = Math.sin(lean), c = Math.cos(lean), set = (p: Parcel, x: number, y: number, z: number): void => { p.at(at[0] + x * c - y * s, at[1] + x * s + y * c, at[2] + z); p.roll = lean; p.show(); };
    for (const l of this.load) if (this.loaded(l.p)) set(l.p, l.at[0], l.at[1], l.at[2]);
  }
    /** Is this small one still on it? Asked by putSled(). */ loaded: (p: Parcel) => boolean = () => true;

  // ───────────────────────────────────────── somebody who is too small for this

  /** Chika has found the first sign and pulls at it with all her might. It does not move. That is how one sees that somebody has to pick it up. */
  private async tug(): Promise<void> {
    const { t } = this, { ctx } = t, c = t.chika, b = this.signs[HEAP[0].word], x = HEAP[0].at[0] - 1.42, z = HEAP[0].at[2] + 0.30, on = (): boolean => !this.solved && !t.busy && b.where === 'home' && !this.set.save.tries; if (this.tugging) return; this.tugging = true;
    try {
      await c.walkTo([x, 0, z], { speed: 2.6 }); await c.turnTo([HEAP[0].at[0], z - 0.4] as never); while (on()) { c.settle('aim'); for (let i = 0; i < 2 && on(); i++) { audio.sfx('creak', { gain: 0.22, pitch: 6 + i, pan: t.pan(x) }); await ctx.tween(0.45, (k) => { const q = Math.sin(k * Math.PI); c.pos.x = x - 0.12 * q; if (b.where === 'home') { b.board.roll = b.home.roll! + 0.06 * q; this.s.show(b); } }); } c.settle('stand'); void c.play('sigh'); await ctx.wait(1.4); c.lookAt(t.her); void t.say('chika', 'カメラ…', { romaji: 'kamera…', hold: 1.6, act: 'point' }); await ctx.wait(3.6); c.lookAt(null); }
    } finally { c.settle('stand'); this.tugging = false; }
    void c.play('jump');
  }
  private tugging = false;
  /** Chika goes on ahead, up the stairs, to where the parcels wait. */
  private async ahead(): Promise<void> { const c = this.t.chika; c.nav = this.t.ctx.nav; for (const p of [[-5.6, 0, 3.4], [-1.4, UP, 3.4], P.chika2] as V3[]) await c.walkTo(p, { speed: 3.6 }); if (this.t.is('upper')) return; await c.turnTo([P.sled2[0], P.sled2[2]] as never); void c.play('cheer'); audio.sfx('whistle', { gain: 0.3, pan: this.t.pan(c.pos.x) }); }

  // ───────────────────────────────────────── hang, swap, take down

  private async lift(b: Sign): Promise<void> { const { t, s } = this; if (t.hand) t.back(); audio.sfx('take', { pan: t.pan(b.board.pos.x) }); if (b.word.includes('ー')) t.g.met('bar'); void t.her.play('reach'); b.where = 'air'; const p = t.her.pos; await s.move(b, { at: [p.x, p.y + 1.66, p.z] }, 0.42, 0.3, 0); if (b.where !== 'air') return; s.carry(b, () => this.away(b)); void s.read(b, 'snow'); void t.spell(b.lamps); void t.say('chika', b.word, { hold: 1.4 }); /* he reads it to her: she hears the word, and then she looks for the shop */ t.g.progress(); }
  /** Back into the snow. */
  private away(b: Sign): void { b.where = 'home'; audio.sfx('pof', { gain: 0.4, delay: 0.7 }); void this.s.move(b, b.home, 0.8, 1.0); }
  /** A shop with its own sign over it: somebody lives there now, and is pleased. */
  private greet(i: number): void { const { t, s } = this; t.her.lookAt(onShop(i, SHOPS[i].win.x, 1.5, 0)); s.obey(i); audio.sfx('say', { who: 'lantern', pitch: [2, 5, -7, -2][i], gain: 0.35, pan: t.pan(SHOPS[i].at[0]) }); void t.ctx.wait(1.4).then(() => t.her.lookAt(null)); }
  private async at(i: number): Promise<void> {
    const { t, s } = this, pan = t.pan(SHOPS[i].at[0]); if (this.solved) return this.toy(i); const h = t.hand;
    if (this.set.isRight(String(i))) { this.greet(i); return; } // it has its sign
    if (!h) { audio.sfx('knock', { pan }); void t.her.play('knock'); await t.ctx.wait(0.5); if (i === 2) audio.sfx('snore', { pan }); else { void this.glance(i); } return; }
    const b = this.signs.find((x) => x.word === h.id); if (!b) return; t.drop(); this.trying.add(i); b.where = i; void t.her.play('hang'); void this.hung(i, b);
  }
  /** The sign hangs, and the shop answers. She is free all the while. */
  private async hung(i: number, b: Sign): Promise<void> {
    const { t, s } = this, { ctx } = t, x = SHOPS[i].at[0], pan = t.pan(x); this.set.put(String(i), b.word); await s.move(b, s.hook(i), 0.5, 0.35, 0); audio.sfx('tok', { gain: 0.45, pan }); void this.swing(b); t.g.saw(b.word, 'hook'); store.save();
    if (this.set.answer(String(i))) { this.trying.delete(i); this.wake(i); const n = LOWER.filter((_, k) => this.set.isRight(String(k))).length; audio.yes(n, 4, { pan }); t.g.confirm(b.word, `works.${b.word}`, { at: onShop(i, SHOPS[i].win.x * 0.4, 1.0, 1.0) }); if (n < 4) { void this.cheer(i, b); return; } void this.street(); return; }
    // his thing, and another word over his door: he does what is written there
    const w = t.windows; t.lit(b.lamps, 0.9); w.light(i, 0.95, 0.2); w.sign(i, 0.9); audio.sfx('light', { pan }); s.shops[i].open = true; s.obey(i); void this.doubt(i); await ctx.wait(2.5); s.shops[i].open = false; if (this.solved) return;
    audio.sfx('no', { pan }); w.act(i, 'gone'); w.thing(i, s.shops[i].it); w.light(i, 0, 0.3); w.sign(i, 0); t.lit(b.lamps, 0); this.set.take(String(i)); t.g.met('wrong'); this.trying.delete(i); if (i === 2) this.nap();
    if (t.hand || t.busy) { this.away(b); return; } b.where = 'air'; const p = t.her.pos; await s.move(b, { at: [p.x, p.y + 1.66, p.z] }, 0.55, 0.5, 0.2); if (b.where !== 'air') return; if (t.hand || t.busy) { this.away(b); return; } s.carry(b, () => this.away(b)); t.g.progress();
  }
  /** Chika sees it from where she stands. */
  private async cheer(i: number, b: Sign): Promise<void> { const { t } = this, c = t.chika, at = onShop(i, SHOPS[i].win.x, 1.5, 0); await t.ctx.wait(0.7); if (t.busy || c.walking) return; await t.call(at, b.word, { yoshi: true, quick: true, lamps: b.lamps }); }
  private async doubt(i: number): Promise<void> { const { t } = this, c = t.chika; await t.ctx.wait(0.9); if (t.busy || c.walking) return; await c.turnTo([SHOPS[i].at[0], SHOPS[i].at[2]] as never); void t.say('chika', 'アレ？', { act: this.set.save.tries % 2 ? 'laugh' : 'huh' }); }
  /** Somebody lives behind that window. He comes up, looks, and goes back to bed. */
  private async glance(i: number): Promise<void> { const { t } = this, w = t.windows; w.act(i, 'glance'); w.light(i, 0.42, 0.3); audio.sfx('say', { who: 'lantern', pitch: [2, 5, -7, -2][i], gain: 0.35, delay: 0.55, pan: t.pan(SHOPS[i].at[0]) }); await t.ctx.wait(2.2); if (this.solved || t.busy || this.trying.has(i) || this.set.isRight(String(i))) return; w.light(i, 0, 0.3); await t.ctx.wait(0.35); if (this.solved || t.busy || this.trying.has(i) || this.set.isRight(String(i))) return; w.act(i, 'gone'); }
  /** It swings a little on its chains. */
  async swing(b: Sign, k = 1): Promise<void> { const w = b.where; await this.t.ctx.tween(1.1, (q) => { if (b.where !== w) return; b.board.roll = Math.sin(q * 15) * 0.07 * k * (1 - q); this.s.show(b); }, ease.linear); }
  /** A lit street is a toy: she takes a sign down, hangs it over another door, and the two change places. */
  toy: (i: number) => Promise<void> = async () => { /* set by the upper street */ };
  /** One light is never quite out: his. */
  nap(): void { const w = this.t.windows; if (this.solved || this.set.isRight('2')) return; w.thing(2, 'coffee'); w.act(2, 'nap'); w.light(2, 0.34, 1.2); }

  // ───────────────────────────────────────── the whole street

  /** The fourth sign. The current runs through the row, the lanterns climb, the wet snow carries the light, and somebody comes out with a cup. */
  private async street(): Promise<void> {
    const { t } = this, { ctx } = t; t.mark('lower'); t.busy = true; if (t.hand) t.back(); this.set.finish(); this.set.told(); await this.cupOf(async () => {
      await ctx.wait(0.5); void ctx.cam.play('lower', 1.2); audio.sfx('relay'); void ctx.tween(0.25, (k) => this.lever(1 - k)); audio.loop('neon', 0.18); void t.flood(C.box, P.switch1, 1.6, 40); void ctx.tween(4, (k) => { MIRROR.uWet.value = lerp(DRY, 1, k); }); audio.cue('solved'); void t.L.fade(G.low, 1, 1.8, 'climb'); t.g.confirm([...LOWER], 'lower', { quiet: true }); await ctx.wait(1.3);
    });
  }
  /** One shop: the light comes from its window, the colour from its light, and somebody stretches. */
  private wake(i: number): void {
    const { t, s } = this, w = t.windows, at = onShop(i, SHOPS[i].win.x, 1.5, 0.1), b = this.signs[i]; audio.sfx('light', { pan: t.pan(at[0]) }); audio.cue('word'); b.on = true; w.thing(i, s.shops[i].it); w.named(i, 1); w.act(i, 'wake'); w.light(i, 1, 0.45); w.sign(i, 1); void t.give(b.word, at, { seconds: 1.7, reach: 8 }); t.lamp(C.lit + i, true, at); fx.sparkle([at[0], at[1] + 0.2, at[2] + 0.3], { size: 1.2, quiet: true });
    void t.ctx.wait(1.4).then(() => { s.open(i); s.obey(i, true); });
  }
  /** He sells coffee. It keeps him awake as long as he drinks it himself. He gives her the last cup. */
  private async cupOf(first?: () => Promise<void>): Promise<void> {
    const { t } = this, { ctx, her, g } = t; if (t.is('cup') || this.pouring) return; this.pouring = true; const m = t.cast.moka, d = onShop(2, SHOPS[2].door, 0, 0.6), here: V3 = [d[0] - 0.55, 0, 1.6], hers: V3 = [d[0] - 1.95, 0, 1.6], w = t.windows, mug = this.cup; t.busy = true;
    try {
      await ctx.cutscene(async () => {
        await first?.(); void ctx.cam.play('cup', 1.5); this.s.shops[2].open = false; w.act(2, 'gone'); m.place(d, 0); m.visible = true; m.flame = 0.8; void her.walkTo(hers, { speed: 3.6, face: 0.95 }); void t.chika.walkTo([here[0] + 1.35, 0, 1.45], { speed: 3.8 }).then(() => t.chika.turnTo(-0.85)); await m.walkTo(here, { speed: 1.9, free: true }); await m.turnTo(-0.9);
        // コーーー… and he is gone. ヒー。
        m.gape = 0.2; void t.say('moka', 'コーーー…', { romaji: 'koooo…', hold: 1.4, words: [] }); await ctx.wait(0.45); m.settle('lean'); void ctx.tween(1.0, (k) => { m.shut = k; m.gape = 0.5 * (1 - k); m.flame = 0.8 - 0.4 * k; }); await ctx.wait(0.9); audio.sfx('snore'); t.chika.lookAt(m); await ctx.wait(0.85); m.settle('stand'); m.shut = 0; m.flame = 1; void m.play('surprise'); audio.sfx('pop', { pitch: -5, gain: 0.5 }); void t.say('moka', 'ヒー。', { romaji: 'hii.', hold: 0.7, words: [] }); g.saw('コーヒー', 'moka'); await ctx.wait(0.7);
        // she is cold. He sees it
        void her.play('shiver'); audio.sfx('sniff'); m.lookAt(her); void t.say('moka', 'mo.cold', { hold: 1.0 }); g.confirm(['サムイ', 'ノム'], 'moka', { quiet: true }); mug.visible = true; m.settle('hold'); const from: V3 = [m.pos.x - 0.38, 1.02, m.pos.z + 0.22], q = her.pos, to = (): V3 => [q.x + Math.sin(her.yaw) * 0.30, q.y + 0.56, q.z + Math.cos(her.yaw) * 0.30]; mug.position.set(...from); fx.smoke([from[0], from[1] + 0.25, from[2]], { size: 0.5, quiet: true }); await ctx.wait(0.7); void g.tell('s32.cup');
        void m.play('reach'); await ctx.tween(0.7, (k) => { const b = to(); mug.position.set(lerp(from[0], b[0], k), lerp(from[1], b[1], k) + Math.sin(k * Math.PI) * 0.12, lerp(from[2], b[2], k)); }); her.settle('holdOut'); audio.sfx('tray', { gain: 0.3 }); m.settle('stand'); void ctx.tween(2, (k) => { m.flame = 1 - 0.35 * k; }); void her.play('delight'); fx.smoke([mug.position.x, mug.position.y + 0.25, mug.position.z], { size: 0.6, quiet: true }); audio.sfx('breathe', { gain: 0.4 }); await ctx.wait(1.0); mug.visible = false; void her.play('bow'); await ctx.wait(0.15);
      }, { skip: true });
    } finally { this.after(); t.busy = false; this.pouring = false; }
    void m.walkTo(d, { speed: 1.1, free: true }).then(() => { m.visible = false; m.shut = 0; const s = this.s.shops[2]; s.open = true; this.s.obey(2, true); audio.sfx('rap', { gain: 0.25, pitch: -6 }); });
    void ctx.cam.play('lower', 1.4); void this.ahead(); t.g.progress();
  }
  private pouring = false;
  /** Whatever was skipped: he has given it away, and the upper street is next. */
  private after(): void { const { t } = this, m = t.cast.moka; t.mark('cup'); t.mark('sled'); this.cup.visible = false; m.stop(); m.settle('lean'); m.gape = 0; m.shut = 0.6; m.flame = 0.65; t.her.settle('stand'); t.g.confirm(['サムイ', 'ノム'], 'moka', { quiet: true }); t.g.fox.follow(); t.chika.stop(); }

  // ───────────────────────────────────────── arriving, and coming back

  /** T0: a street without a word on it, four signs in the snow. She is free from the third second on. */
  async arrive(): Promise<void> {
    const { t } = this, { ctx } = t, c = t.chika; if (t.is('arrived')) return; const unlock = ctx.app.input.lock('arrive'); c.place([-18.6, 0, 4.5], Math.PI / 2); void this.tug();
    try { void ctx.wait(0.5).then(() => t.g.tell('s32.arrive')); void t.her.walkTo([-17.0, 0, 2.6], { speed: 1.7, free: true, face: 0.9 }); await ctx.wait(1.1); void ctx.cam.play('lower', 2.0); await ctx.wait(1.4); } finally { unlock(); }
    t.mark('arrived'); t.g.show('shop', { how: 'press', to: [`board:${LOWER[0]}`, 'shop:camera'], after: 1.6, until: () => this.signs.some((b) => typeof b.where === 'number') });
  }
  restore(): void {
    const { t, s } = this, w = t.windows; for (let i = 0; i < 4; i++) { w.thing(i, s.shops[i].it); } this.putSled(P.sled2);
    if (!this.solved) {
      MIRROR.uWet.value = DRY; const all = LOWER.every((_, i) => this.set.isRight(String(i))); if (t.is('arrived')) t.chika.place([-15.6, 0, 3.6], 0.6); else t.chika.place([-18.6, 0, 4.5], 1.5);
      // a climb from before the signs answered at once: the right ones burn, the wrong ones lie in the snow again
      for (const b of this.signs) { const i = this.set.tagOf(b.word); if (i === null) continue; if (!this.set.isRight(i)) { this.set.take(i); continue; } this.burns(b, Number(i)); } this.nap(); if (all) void t.ctx.opened.then(() => this.street()); else if (t.is('arrived') && !this.set.save.tries) void t.ctx.opened.then(() => this.tug()); return;
    }
    MIRROR.uWet.value = 1; t.L.set(G.low, 1); t.ctx.reveal.set(C.box, 1); this.lever(0); this.signs.forEach((b, i) => this.burns(b, i));
    if (!t.is('cup')) { t.chika.place([-13.4, 0, 2.6], 0); void t.ctx.opened.then(() => t.ctx.wait(0.4)).then(() => this.cupOf()); return; }
    if (!t.is('sled')) t.mark('sled'); s.blinks = t.is('relief'); t.chika.place(P.chika2, 0);
  }
  /** This shop has its sign and works, without a show. */
  private burns(b: Sign, i: number): void { const { t, s } = this, w = t.windows; b.where = i; b.on = true; s.lay(b, s.hook(i)); t.lit(b.lamps, 1); w.thing(i, s.shops[i].it); w.named(i, 1); w.light(i, 1, 0); w.sign(i, 1); t.ctx.reveal.set(SHOPS[i].word, 1); t.lamp(C.lit + i, true); s.open(i); s.obey(i, true); }
}
/** How wet the snow is while the street sleeps: nothing shines, so nothing thaws. */
const DRY = 0.4;
export type { Place, V2 };
