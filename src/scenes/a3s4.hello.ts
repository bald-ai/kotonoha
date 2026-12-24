/**
 * III-4: everybody on the square answers when one clicks them, with one word she knows, or with something they do. What they say follows the evening:
 * cold and hungry, then what is in their cup, then メリークリスマス, then their own name if they have one, and at the very end hers.
 */
import { audio } from '../audio/index.ts';
import { toRomaji } from '../lang';
import type { V3 } from '../kit/geo';
import { P } from './a3s4.plan';
import type { FolkId, LanternAct } from './a3s4.folk';
import type { Good, Goods, Item } from './a3s4.goods';
import type { Market } from './a3s4.market';
import { land, onWords, WORDSTALL } from './a3s4.town';

const EATS: Partial<Record<FolkId, readonly [table: string, word: string, act: LanternAct]>> = { she: ['A', 'コーヒー！', 'drink'], he: ['A', 'ケーキ！', 'eat'], kidA: ['B', 'ココア！', 'drink'], kidB: ['B', 'ココア！', 'jump'], kidC: ['B', 'ココア！', 'drink'], big: ['C', 'スープ！', 'eat'], snowman: ['D', '', 'laugh'] };
/** What a tin dog fetches when nobody has thrown anything. */
const FOUND: readonly Good[] = ['orange', 'toast', 'ice', 'cake'];
export class Hello {
  private busy = false; private n = 0; private readonly gifts: Item[] = [];
  /** Her name is known: everybody uses it. */ private get known(): boolean { return this.m.is('name'); }
  constructor(readonly m: Market, readonly goods: Goods) {}
  build(): void {
    const { ctx } = this.m, m = this.m;
    for (const id of ['chika', 'taro', 'moka', 'seller', 'kidA', 'kidB', 'kidC', 'she', 'he', 'big', 'girl', 'boy', 'snowman', 'noel'] as const) ctx.interact({
      id: `hi:${id}`, at: { pos: m.cast[id].pos }, lift: Math.min(1.3, m.cast[id].top * 0.62), r: Math.max(0.32, Math.min(0.62, 0.34 * m.cast[id].scale)), near: id === 'moka' || id === 'seller' ? 2.6 : 1.25, priority: -0.4, quiet: true, under: true, get sign() { return m.called.sign(id) && (id !== 'noel' || m.is('noel.tag')) ? m.called.sign(id) : undefined; },
      when: () => m.is('arch') && !this.busy && !m.carries('gift') && !(m.is('ask') && !m.is('name')) && (this.known || ((id !== 'moka' && id !== 'seller' && id !== 'noel') && (id !== 'chika' || m.is('tree')))), use: () => this.hi(id),
    });
    const k = m.giant; if (k) ctx.interact({ id: 'hi:karel', at: { pos: k.k.pos }, lift: 6.2, r: 1.8, remote: true, quiet: true, priority: -0.5, under: true, get sign() { return 'カレル'; }, when: () => m.is('arch') && !this.busy && !(m.is('ask') && !m.is('name')), use: async () => { this.busy = true; k.look(null); if (this.known) k.say(`${m.env.name}！`); else k.say(m.is('tree') ? 'ピカピカ！' : 'ガタガタ…'); k.cheer(); await ctx.wait(2.4); this.busy = false; } });
  }
  private async hi(id: FolkId): Promise<void> {
    const { m } = this, { ctx } = m, w = m.cast[id], own = m.called.sign(id), pick = this.n++; this.busy = true; w.lookAt(m.her);
    const say = (text: string, act: LanternAct, o: { romaji?: string; words?: readonly string[] } = {}): void => { m.voice(id).hush(); void m.say(id, text, { act, hold: 1.8, ...o }); };
    try {
      if (id === 'taro') { await this.fetch(); return; }
      if (this.known && id !== 'snowman') { say(`${m.env.name}！`, (['wave', 'jump', 'bow', 'clap'] as const)[pick % 4], { romaji: `${toRomaji(m.env.name)}!`, words: [] }); await ctx.wait(1.4); return; }
      if (id === 'boy' && m.is('kids')) { await this.again(); return; }
      if (id === 'girl' && m.is('kids')) { say('スキ…', 'nod'); w.flame = 1.5; await ctx.wait(1.6); w.flame = 1; return; }
      if (own) { say(`${own}！`, 'yoshi'); await ctx.wait(1.5); if (id === 'chika') await this.next(); return; }
      if (id === 'snowman') { void w.play(m.is('order.D') ? 'laugh' : 'shiver'); audio.sfx(m.is('order.D') ? 'boing' : 'snowfall', { gain: 0.5 }); await ctx.wait(1.3); return; }
      const e = EATS[id]; if (m.is('tree') && (pick % 2 === 0 || !e)) { say('メリークリスマス！', 'cheer' as LanternAct); await m.pose(id, 'cheer', 1.6); return; }
      if (e && m.is(`order.${e[0]}`)) { say(e[1], e[2]); if (id.startsWith('kid')) for (const o of ['kidA', 'kidB', 'kidC'] as const) if (o !== id) void ctx.wait(0.3).then(() => m.cast[o].play('jump')); if (id === 'big') audio.sfx('drum', { gain: 0.5, pitch: -9 }); await ctx.wait(1.6); return; }
      say('サムイ…', 'shiver'); await ctx.wait(1.6);
    } finally { this.busy = false; void ctx.wait(1.2).then(() => { if (!ctx.gone) w.lookAt(null); }); }
  }
  /** Chika: this one has not been given away yet. */
  private async next(): Promise<void> { const { m } = this, i = (['chika', 'taro', 'tegami', 'noel'] as const).findIndex((x) => !m.is(`gift.${x}`)); if (i < 0 || !m.is('bells')) return; const p = P.gifts[i]; await m.chika.turnTo([p[0], p[1]] as never); void m.chika.play('point'); await m.ctx.wait(1.0); }
  /** キス？ It still works. */
  private async again(): Promise<void> { const { m } = this, { ctx } = m, b = m.cast.boy, g = m.cast.girl; b.lookAt(g); b.flame = 1.8; void m.say('boy', 'キス？', { act: 'huh', hold: 1.4 }); await ctx.wait(1.1); audio.sfx('boing'); void b.play('fall').then(() => { b.settle('lie'); }); await ctx.wait(0.85); audio.sfx('pof'); void g.play('laugh'); await ctx.wait(1.6); b.flame = 1; b.settle('shy'); b.lookAt(null); }
  /** He brings back what nobody has thrown. */
  private async fetch(): Promise<void> {
    const { m } = this, { ctx } = m, d = m.cast.taro, x = d.pos.x, z = d.pos.z, yaw = d.yaw; audio.sfx('bark'); void d.play('jump'); void m.voice('taro').say({ text: 'ワン！', romaji: 'wan!', words: [] }, { now: true, hold: 1.4 }); await ctx.wait(0.8); if (this.gifts.length >= 4) return;
    const from = this.gifts.length % 2 ? ([-6.6, 0.6] as const) : (() => { const q = onWords(WORDSTALL.crate); return [q[0] - 0.9, q[2] + 0.9] as const; })(); d.nav = null; await d.walkTo([from[0], land(...from), from[1]], { free: true, speed: 5.4 }); audio.sfx('dig', { gain: 0.5 }); await ctx.wait(0.35);
    const it = this.goods.add(FOUND[this.gifts.length], [d.pos.x, d.pos.y + 0.3, d.pos.z], { size: 0.8 }), off = ctx.onUpdate(() => { it.pos.set(d.pos.x + Math.sin(d.yaw) * 0.5 * d.scale, d.pos.y + 0.24 * d.scale, d.pos.z + Math.cos(d.yaw) * 0.5 * d.scale); it.touch(); }); this.gifts.push(it);
    const h = m.her.pos, a = Math.atan2(x - h.x, z - h.z), at: V3 = [h.x + Math.sin(a) * 0.95, land(h.x, h.z), h.z + Math.cos(a) * 0.95]; await d.walkTo(at, { free: true, speed: 4.6, face: m.her as never }); off(); const k = this.gifts.length; void it.hop([at[0] + (h.x - at[0]) * 0.35 + (k - 2) * 0.22, land(at[0], at[2]) + 0.02, at[2] + 0.28], 0.4, 0.25); audio.sfx('bark', { pitch: 3 }); void d.play('jump'); void m.her.play(k % 2 ? 'surprise' : 'nod'); await ctx.wait(0.9); await d.walkTo([x, land(x, z), z], { free: true, speed: 3, face: yaw });
  }
}
