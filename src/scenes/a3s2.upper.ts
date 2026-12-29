/**
 * III-2, the upper street (docs/acts/act3.md §4.4, T2): the same game the other way round. The signs of her name's set hang over dark, empty windows;
 * what belongs there is on the sled, wrapped, with nothing but a picture on it. Every parcel is answered at once: the right keeper lights his lamps, the wrong one
 * tries it on and gives it back into her hands. When the gate is open at last, a lit street is a toy: signs change places, and two keepers find out what they sell now.
 */
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { store } from '../core/store';
import { fx } from '../fx';
import { newSet, WordSet } from '../game/sets';
import { rng, type V2, type V3 } from '../kit/geo';
import { toBeatRomaji } from '../lang';
import { str } from '../game/strings';
import type { Asked, Town } from './a3s2.crew';
import { markOf } from './a3s2.cuts';
import type { Parcel } from './a3s2.goods';
import { LAYER, makeKnife, saves, type Lower } from './a3s2.lower';
import { C, G, onShop, P, SHOPS, UP } from './a3s2.plan';
import { Places } from './a3s2.places';
import type { Sign, Signs } from './a3s2.signs';

/** The small parcels stand on the sled in one row, however many her name needs; the four big ones ride on top of them (a3s2.lower.ts). */
const STEP = [0, 0, 0, 0, 0.78, 0.635, 0.535], deck = (i: number, n: number): V3 => [(i - (n - 1) / 2) * STEP[n], 0.315, 0.02 * ((i * 7) % 3)];
/** Her name decides which sign hangs where, and it stays like that for good. */
export function shuffled(n: number, name: string, salt: number): number[] { const r = rng([...name].reduce((a, c) => (a * 31 + (c.codePointAt(0) ?? 0)) | 0, 7 + salt)), o = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }

export class Upper {
  readonly set: WordSet; readonly n: number; readonly signs: Sign[] = []; readonly boxes: { p: Parcel; id: string; word: string; where: number | 'sled' | 'hand' | 'air' }[] = [];
  private lever!: (k: number) => void; private from = -1; private moving = false; /** Shops in which somebody is trying something on. */ private readonly trying = new Set<number>(); private laughs = 0;
  /** Everything up here shines. */ done: () => void = () => { /* set by the scene */ };
  /** order[k]: which word of the set hangs over shop 4 + k. */ readonly order: number[];
  constructor(readonly t: Town, readonly s: Signs, readonly low: Lower) {
    const w = t.goodsOf.words; this.n = Math.min(6, w.length); this.order = shuffled(this.n, t.env.name, 3); const all = saves(), key = `a3s2/upper/${this.order.map((i) => w[i].kata).join('')}`; all[key] ??= newSet();
    this.set = new WordSet(this.order.map((i, k) => ({ id: String(4 + k), is: [w[i].kata] })), (l) => l, all[key], () => store.touch()); this.set.each = true; (P.sled2 as [number, number, number])[0] = this.n > 4 ? 8.7 : 5.4; // in the middle of its shops, unless a cart stands there
  }
  get solved(): boolean { return this.t.is('upper'); }
  private get open(): boolean { return this.t.is('sled') && !this.solved; }
  /** In front of this shop. */ private door(i: number): V3 { const p = SHOPS[i]; return p.cart ? onShop(i, 0.0, 0, 0.42) : onShop(i, p.door * 0.86, 0, 0.98); }
  private stand(i: number): V2 { const p = SHOPS[i]; return p.cart ? [p.at[0] + 1.42, 5.55] : [p.at[0] + p.door * 0.4, p.at[2] + 2.05]; }

  build(): void {
    const { t, s } = this, { ctx } = t, w = t.goodsOf.words; this.lever = makeKnife(t, P.switch2, 0.1);
    this.order.forEach((k, i) => { const cs = [...w[k].kata].length, p = SHOPS[4 + i], room = (p.cart ? 2.1 : 2.86) - 0.2, size = Math.min(p.cart ? 0.44 : 0.52, room / (cs * 1.04 + 0.92)); const b = s.make(w[k].kata, size, p.word, { at: s.hook(4 + i).at }, { mark: markOf(w[k].tags), hue: ['#ffb45e', '#ff9ab4', '#ffc46a', '#f7a0c8', '#ffb45e', '#ff9ab4'][i] }); b.where = 4 + i; this.signs.push(b); });
    // where a parcel is missing
    { const pl = new Places(t, 'parcel', 0.8); for (let k = 0; k < this.n; k++) { const i = 4 + k, p = SHOPS[i]; pl.add(onShop(i, p.win.x, p.win.y + p.win.h * 0.5, p.cart ? 0.3 : 0.22), () => this.open && !this.set.isRight(String(i)) && !this.trying.has(i)); } }
    // the parcels in another order: nobody carries them past in the right one
    const pack = shuffled(this.n, t.env.name, 11); pack.forEach((k, i) => { const p = t.goods.parcel(w[k].kata, w[k].id, false, { w: Math.min(0.68, STEP[this.n] - 0.045), h: LAYER, d: 0.5 }); this.boxes.push({ p, id: w[k].id, word: w[k].kata, where: 'sled' }); this.low.load.push({ p, at: deck(i, this.n) }); });
    this.low.loaded = (p) => this.boxes.find((b) => b.p === p)?.where === 'sled';
    for (const b of this.boxes) ctx.interact({ id: `parcel:${b.id}`, at: { pos: b.p.pos }, lift: 0.26, r: 0.38, near: 1.2, priority: 0.25, when: () => this.open && b.where !== 'hand' && b.where !== 'air' && b.p.grow > 0.5 && !(typeof b.where === 'number' && this.trying.has(b.where)) && !t.busy, use: () => { void this.lift(b); } });
    this.signs.forEach((_, k) => { const i = 4 + k, p = SHOPS[i]; ctx.interact({ id: `shop:${w[this.order[k]].id}`, at: onShop(i, p.win.x * 0.4, p.cart ? 1.0 : 1.4, 0.2), r: p.cart ? 0.8 : 0.95, stand: this.stand(i), when: () => !t.busy && t.hand?.kind !== 'lamp' && !this.trying.has(i) && (this.solved ? t.is('out') && t.hand?.kind !== 'parcel' : this.open && t.hand?.kind !== 'board'), not: () => (this.solved || this.set.isRight(String(i)) ? (this.greet(i), true) : null), use: () => (this.solved ? this.toy(i) : this.at(i)) });
      ctx.interact({ id: `over:${w[this.order[k]].id}`, at: s.hook(i).at, r: 0.75, stand: this.stand(i), quiet: true, priority: 0.5, when: () => !t.busy && this.open && !this.solved && t.hand?.kind === 'parcel' && !this.trying.has(i) && !this.set.isRight(String(i)), use: () => this.at(i) }); }); // (with a parcel in her arms the sign is the shop, too)
    ctx.interact({ id: 'switch2', at: [P.switch2[0], UP + 1.2, P.switch2[2] + 0.15], r: 0.5, stand: [P.switch2[0] + 0.5, P.switch2[2] + 0.8], when: () => false, use: () => { /* by itself, like the one below */ } }); this.low.toy = (i) => this.toy(i);
    t.g.hint({ id: 'upper', about: { verb: 'give a thing to its word', needs: 'two signs she can read completely; a trade mark on each; a picture on each parcel; the little advertisements of the cable car', funny: 'somebody wears his tomatoes' }, open: () => this.open && !t.busy, count: () => ({ of: this.n, done: this.signs.filter((_, k) => this.set.isRight(String(4 + k))).length }),
      look: () => { const h = this.inHand(), b = h ?? this.missing(); return b ? { at: { pos: b.p.pos, lift: 0.3 }, thing: h ? 'parcel in your hands' : 'parcel with a picture' } : null; },
      think: () => { const h = this.inHand(), b = h ?? this.missing(); if (!b) return null; const i = this.shopOf(b.word); return { a: { pos: b.p.pos, lift: 0.3 }, aName: 'parcel', b: onShop(i, 0, 1.4, 0.4), bName: 'empty window', line: h ? str('s32.parcel', { word: h.word, sound: toBeatRomaji(h.word), first: [...h.word][0] }) : str('s32.parcel0') }; },
      show: async () => { const b = this.missing(); if (!b) return; const i = this.shopOf(b.word); if (t.hand?.id !== b.word) { if (t.hand) t.back(); await this.lift(b); } await t.goTo(this.stand(i)); await this.at(i); } });
  }
  /** What is on the parcel in her hands, else on the next one. That word stands over a shop. */
  asked(): Asked | null { const b = this.solved ? null : this.inHand() ?? this.missing(), p = b?.p.pos; return b && p ? { word: b.word, at: [p.x, p.y + 0.3, p.z] } : null; }
  private shopOf(word: string): number { return 4 + this.signs.findIndex((x) => x.word === word); }
  /** The parcel she holds. */ private inHand(): (typeof this.boxes)[number] | null { const h = this.t.hand; return (h?.kind === 'parcel' ? this.boxes.find((x) => x.word === h.id) : undefined) ?? null; }
  private missing(): (typeof this.boxes)[number] | null { for (let k = 0; k < this.n; k++) if (!this.set.isRight(String(4 + k))) return this.boxes.find((b) => b.word === this.signs[k].word) ?? null; return null; }

  // ───────────────────────────────────────── a parcel for every door

  private async fly(p: Parcel, to: V3, yaw: number, seconds: number, up: number): Promise<void> { const a = p.pos.clone(), y = p.yaw, r = p.roll; await this.t.ctx.tween(seconds, (k) => { p.pos.set(a.x + (to[0] - a.x) * k, a.y + (to[1] - a.y) * k + Math.sin(k * Math.PI) * up, a.z + (to[2] - a.z) * k); p.yaw = y + (yaw - y) * k; p.roll = r * (1 - k); p.show(); }); this.t.ctx.app.shadows.dirty = true; }
  private async lift(b: (typeof this.boxes)[number]): Promise<void> {
    const { t } = this; if (t.hand) t.back(); if (typeof b.where === 'number') this.set.take(String(b.where)); b.where = 'air'; audio.sfx('take', { pan: t.pan(b.p.pos.x) }); void t.her.play('reach'); const h = t.her.pos; await this.fly(b.p, [h.x, h.y + 0.5, h.z + 0.36], 0, 0.36, 0.25);
    this.hold(b); t.g.progress(); const k = this.asked(); if (k && !t.busy && !t.chika.walking) t.answer(k); // (he reads whatever she lifts, up here, too: his word stands over one of the doors)
  }
  private hold(b: (typeof this.boxes)[number]): void {
    const { t } = this; b.where = 'hand'; t.carry({ kind: 'parcel', id: b.word, up: 0.46, ahead: 0.42, back: () => this.away(b), follow: (x, y, z, a) => { if (b.where !== 'hand') return; b.p.pos.set(x, y, z); b.p.yaw = a; b.p.roll = 0; b.p.show(); } });
  }
  private away(b: (typeof this.boxes)[number]): void { b.where = 'air'; const i = this.boxes.indexOf(b), d = deck(i, this.n); void this.fly(b.p, [P.sled2[0] + d[0], UP + d[1], P.sled2[2] + d[2]], 0, 0.7, 0.9).then(() => { if (b.where === 'air') { b.where = 'sled'; audio.sfx('tray', { gain: 0.4 }); } }); }
  /** Whoever has what he wants shows it again. */
  private greet(i: number): void { const { t } = this, pan = t.pan(SHOPS[i].at[0]); t.her.lookAt(onShop(i, SHOPS[i].win.x, 1.4, 0)); this.s.obey(i); audio.sfx('say', { who: 'lantern', pitch: (i * 5) % 9 - 4, gain: 0.35, pan }); void t.ctx.wait(1.4).then(() => t.her.lookAt(null)); }
  private async at(i: number): Promise<void> {
    const { t } = this, h = t.hand, pan = t.pan(SHOPS[i].at[0]); if (this.trying.has(i)) return; if (this.set.isRight(String(i))) { this.greet(i); return; }
    if (!h) { audio.sfx('knock', { pan }); void t.her.play('knock'); await t.ctx.wait(0.5); return; }
    const b = this.boxes.find((x) => x.word === h.id); if (!b) return; t.drop(); this.trying.add(i); this.set.put(String(i), b.word); b.where = i; void t.her.play('give'); void this.serve(i, b);
  }
  /** The keeper takes it in and does at once what his sign says, with whatever she has brought him. What is right he keeps, and his shop is lit; the rest comes out again, and everybody has had a look at it. */
  private async serve(i: number, b: (typeof this.boxes)[number]): Promise<void> {
    const { t, s } = this, { ctx } = t, w = t.windows, sign = this.signs[i - 4], shop = s.shops[i], own = shop.it, pan = t.pan(SHOPS[i].at[0]);
    try {
      await this.fly(b.p, this.door(i), 0, 0.45, 0.35); audio.sfx('thud', { gain: 0.35, pan }); fx.puff(this.door(i), { quiet: true, size: 0.5 }); const right = this.set.answer(String(i)); await ctx.wait(0.15); audio.sfx('tray', { gain: 0.5, pan }); await ctx.tween(0.25, (q) => { b.p.grow = 1 - q; b.p.show(); }); b.p.grow = 0; b.p.show(); if (right) { this.wake(i, b); return; }
      w.thing(i, ''); w.act(i, 'glance'); w.light(i, 0.5, 0.25); await ctx.wait(0.4); shop.it = b.id; shop.open = true; w.thing(i, b.id); t.lit(sign.lamps, 0.9); audio.sfx('light', { pan }); s.obey(i); t.g.saw(sign.word, 'over');
      await ctx.wait(1.0); if (!t.busy && !t.chika.walking) { t.chika.lookAt([SHOPS[i].at[0], UP + 1.4, SHOPS[i].at[2]]); if (this.laughs++ % 2) void t.chika.play('laugh'); else void t.say('chika', this.laughs === 1 ? 'アレ？' : 'ダメ…', { act: this.laughs === 1 ? 'huh' : 'shake' }); } await ctx.wait(1.6);
      shop.open = false; shop.it = own; audio.sfx('no', { pan }); w.act(i, 'gone'); w.light(i, 0, 0.3); w.sign(i, 0); w.thing(i, ''); t.lit(sign.lamps, 0); this.set.take(String(i)); t.g.met('wrong'); b.p.grow = 1; b.p.show();
      if (t.hand || t.busy || t.her.pos.y < 1) { this.away(b); return; } b.where = 'air'; const h = t.her.pos; await this.fly(b.p, [h.x, h.y + 0.5, h.z + 0.36], 0, 0.55, 0.5); if (t.hand || t.busy) { this.away(b); return; } this.hold(b);
    } finally { this.trying.delete(i); t.g.progress(); }
  }
  /** His own thing. The light comes from his window, the colour from his light, and he stretches. */
  private wake(i: number, b: (typeof this.boxes)[number]): void {
    const { t, s } = this, w = t.windows, p = SHOPS[i], at = onShop(i, p.win.x, 1.4, 0.1), sign = this.signs[i - 4], pan = t.pan(at[0]), n = this.signs.filter((_, k) => this.set.isRight(String(4 + k))).length; s.shops[i].it = b.id; sign.on = true; audio.sfx('light', { pan }); audio.yes(n, this.n, { pan }); w.named(i, 1); w.thing(i, b.id, true); w.act(i, 'wake'); w.light(i, 1, 0.45); w.sign(i, 1);
    if (n === 1) void t.give('トマト', at, { seconds: 1.7, reach: 8 }); void t.flood(p.word, at, 1.7, 8); t.lamp(C.lit + i, true, at); fx.sparkle([at[0], at[1] + 0.2, at[2] + 0.3], { size: 1.2, quiet: true }); void t.spell(sign.lamps); t.g.confirm(sign.word, `works.${sign.word}`, { at: onShop(i, p.win.x * 0.4, 0.9, 0.9) }); void t.ctx.wait(1.4).then(() => { s.open(i); s.obey(i, true); });
    if (this.set.complete) void this.right(); else void t.ctx.wait(0.9).then(async () => { const c = t.chika; if (t.busy || c.walking) return; await t.call(at, sign.word, { yoshi: true, quick: true }); });
  }
  /** Everybody has what he wants: the hill has current, from the top down to the valley. And at the end of the street somebody has a problem. */
  private async right(): Promise<void> {
    const { t } = this, { ctx } = t, cam = ctx.cam; t.mark('upper'); t.busy = true; if (t.hand) t.back(); this.set.finish(); this.set.told(); t.g.confirm(this.signs.map((b) => b.word), 'upper', { quiet: true });
    try { await ctx.cutscene(async () => {
      await ctx.wait(0.7); audio.sfx('relay'); void ctx.tween(0.25, (k) => this.lever(1 - k)); audio.cue('solved'); void t.flood(C.post, P.post, 1.8, 8); void ctx.wait(0.7).then(() => this.river()); await cam.play('main', 1.8); await ctx.wait(1.9);
      void cam.play('gate', 1.8); await ctx.wait(1.3); void t.say('keeper', 'l.toilet', { act: 'panic', hold: 1.2 }); await ctx.wait(0.8);
    }, { skip: true }); } finally { this.lever(0); t.L.set(G.far, 1); t.L.set(G.posts, 1); t.busy = false; } if (t.her.pos.x < 10.6) void cam.play('upper', 1.8); void t.chika.walkTo(P.chika3, { speed: 3.4 }); this.done(); t.g.progress();
  }

  /** There is current everywhere now. From the top of the hill down to the valley the panes light up, one behind the other: a river of light. */
  private async river(): Promise<void> { const { t } = this; for (let i = 0; i < 16; i++) audio.sfx('rin', { gain: 0.10 + 0.05 * Math.sin(i), pitch: 17 - i * 1.4, delay: i * 0.2, pan: 0.7 - i * 0.09 }); void t.L.fade(G.posts, 1, 2.2, 'climb'); await t.L.fade(G.far, 1, 3.5, 'climb'); }

  // ───────────────────────────────────────── the toy

  /** Take a sign down and hang it over another door: the two change places, and both keepers obey. */
  private async toy(i: number): Promise<void> {
    const { t, s } = this, h = t.hand, here = s.at(i); if (this.moving || !s.shops[i].open) return;
    if (!h) { if (!here) return; this.moving = true; try { this.from = i; here.where = 'air'; audio.sfx('unhang', { pan: t.pan(SHOPS[i].at[0]) }); void t.her.play('reach'); s.obey(i); const p = t.her.pos; await s.move(here, { at: [p.x, p.y + 1.66, p.z] }, 0.45, 0.2, 0); s.carry(here, () => { void this.hang(here, this.from); }); } finally { this.moving = false; } return; }
    const b = s.list.find((x) => x.word === h.id && x.where === 'hand'); if (!b) return; this.moving = true; try { t.drop(); void t.her.play('hang'); const other = here && this.from !== i ? this.hang(here, this.from) : null; await this.hang(b, i); await other; } finally { this.moving = false; } t.g.mark('swaps', t.g.num('swaps') + 1);
  }
  /** While she was up there, Moka has looked at his neighbour's sign for a long time. He wants that one. From here on nobody has to tell her that signs can change places. */
  async nightcap(): Promise<void> {
    const { t, s } = this, { ctx } = t, a = s.at(2), b = s.at(3); if (t.is('nightcap') || this.moving || t.busy || t.hand || !a || !b || s.text(a) !== 'コーヒー' || s.text(b) !== 'ホテル') return; t.mark('nightcap'); this.moving = true;
    try { t.windows.act(2, 'wake'); audio.sfx('say', { who: 'lantern', pitch: -7, gain: 0.4, pan: t.pan(SHOPS[2].at[0]) }); await ctx.wait(1.3); audio.sfx('unhang', { pan: t.pan(SHOPS[3].at[0]) }); await Promise.all([this.hang(b, 2), ctx.wait(0.25).then(() => this.hang(a, 3))]); audio.sfx('snore', { delay: 0.8 }); await ctx.wait(1.2); void t.g.tell('s32.sign'); } finally { this.moving = false; }
  }
  private async hang(b: Sign, i: number): Promise<void> { const { t, s } = this; b.where = 'air'; await s.move(b, s.hook(i), 0.7, 0.5, 0.1); b.where = i; audio.sfx('tok', { gain: 0.45, pan: t.pan(SHOPS[i].at[0]) }); void this.low.swing(b); s.obey(i); }

  restore(): void {
    const { t, s } = this, w = t.windows; this.signs.forEach((b, k) => { s.lay(b, s.hook(4 + k)); });
    if (!this.solved) {
      // a climb from before the parcels were answered at once: what is right burns, the rest is on the sled
      for (const b of this.boxes) { const i = this.set.tagOf(b.word); if (i === null) continue; if (!this.set.isRight(i)) { this.set.take(i); continue; } const k = Number(i), sign = this.signs[k - 4]; b.where = k; b.p.grow = 0; b.p.show(); s.shops[k].it = b.id; sign.on = true; t.lit(sign.lamps, 1); w.thing(k, b.id); w.named(k, 1); w.light(k, 1, 0); w.sign(k, 1); t.ctx.reveal.set(SHOPS[k].word, 1); t.lamp(C.lit + k, true); s.open(k); s.obey(k, true); }
      if (this.set.complete) void t.ctx.opened.then(() => this.right()); return;
    }
    t.L.set(G.far, 1); t.L.set(G.posts, 1); t.ctx.reveal.set(C.post, 1); this.lever(0); for (const b of this.boxes) { b.where = 'air'; b.p.grow = 0; b.p.show(); } this.signs.forEach((b, k) => { const i = 4 + k; b.on = true; t.lit(b.lamps, 1); w.thing(i, s.shops[i].it); w.named(i, 1); w.light(i, 1, 0); w.sign(i, 1); t.ctx.reveal.set(SHOPS[i].word, 1); t.lamp(C.lit + i, true); s.open(i); s.obey(i, true); });
  }
}
