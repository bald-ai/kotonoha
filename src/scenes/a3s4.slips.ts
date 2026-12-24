/**
 * III-4, off the path: forty slips of paper with words on them, and nobody asks her to read a single one. But whoever reads one and touches it finds out what it
 * says: the thing it names answers, somewhere on the square. And a crate of mandarins that smells of something she carries with her.
 */
import { audio } from '../audio/index.ts';
import { fx } from '../fx';
import type { V3 } from '../kit/geo';
import type { LanternAct } from './a3s4.folk';
import { G } from './a3s4.lamps';
import { P } from './a3s4.plan';
import type { Goods } from './a3s4.goods';
import type { Hub } from './a3s4.hub';
import type { Market } from './a3s4.market';
import type { Words } from './a3s4.words';
import { onStall, onWords, WORDSTALL } from './a3s4.town';

export class Slips {
  private busy = false;
  constructor(readonly m: Market, readonly goods: Goods, readonly words: Words, readonly hub: Hub) {}
  build(): void {
    const { ctx } = this.m, m = this.m, free = (): boolean => !this.busy && !m.carries('gift') && !m.carries('tray') && !(m.is('ask') && !m.is('name'));
    this.words.slipAt.forEach((s, i) => ctx.interact({ id: `slip:${i}`, at: [s.p[0], s.p[1] - 0.07 - s.n * 0.06, s.p[2]], r: 0.13, remote: true, quiet: true, pointer: true, under: true, sign: s.word, priority: -0.3, when: () => m.is('kids') && free(), use: () => this.read(s.word, [s.p[0], s.p[1] - 0.2, s.p[2] + 0.05]) }));
    const c = onWords(WORDSTALL.crate); ctx.interact({ id: 'crate', at: [c[0], c[1] + 0.35, c[2]], r: 0.5, near: 1.2, quiet: true, when: () => m.is('arch') && !this.busy && !m.hand, use: () => this.smell(c) });
  }
  private async read(word: string, at: V3): Promise<void> {
    const { m } = this, { ctx } = m; this.busy = true; [...word].forEach((c, i) => audio.beat(c, 0.8, m.pan(at[0]), i * 0.15)); fx.sparkle(at, { size: 0.3, n: 5, quiet: true }); m.g.saw(word, 'slips'); await ctx.wait(0.15 + [...word].length * 0.15);
    try { await this.does(word); } finally { this.busy = false; }
  }
  private all(act: LanternAct, ids: readonly ('kidA' | 'kidB' | 'kidC' | 'she' | 'he' | 'big' | 'girl' | 'chika')[]): void { ids.forEach((id, i) => { void this.m.ctx.wait(i * 0.08).then(() => this.m.cast[id].play(act)); }); }
  private async does(w: string): Promise<void> {
    const { m } = this, { ctx, L, cast, her } = m, everyone = ['chika', 'kidA', 'kidB', 'kidC', 'she', 'he', 'big'] as const;
    const flare = async (g: number, k = 1.8): Promise<void> => { const a = L.on[g]; await ctx.tween(1.4, (q) => { L.on[g] = a + (Math.max(a, 0.2) * k - a) * Math.sin(q * Math.PI); }); L.on[g] = a; };
    switch (w) {
      case 'ベル': for (const i of [0, 1, 2]) audio.sfx('bell', { delay: i * 0.35, gain: 0.7 }); void cast.chika.play('salute' as LanternAct); await ctx.wait(1.2); return;
      case 'スター': fx.rays([P.tree[0], P.treeH + 0.35, P.tree[2]], { size: 2.2, quiet: true }); audio.sfx('sparkle'); await flare(G.star, 2.4); return;
      case 'ツリー': fx.sparkle([P.tree[0], 4.6, P.tree[2] + 2.4], { size: 2.6, n: 16 }); await flare(m.is('tree') ? G.tree : G.star, 1.6); return;
      case 'ライト': audio.sfx('light'); for (const id of everyone) { const a = cast[id], f = a.flame; void ctx.tween(0.9, (q) => { a.flame = f + 1.2 * Math.sin(q * Math.PI); }).then(() => { a.flame = f; }); } await ctx.wait(1.0); return;
      case 'ココア': this.all('drink', ['kidA', 'kidB', 'kidC']); await ctx.wait(1.4); return;
      case 'スープ': audio.sfx('drum', { gain: 0.5, pitch: -8 }); this.all('laugh', ['big']); await ctx.wait(1.4); return;
      case 'ケーキ': this.all('eat', ['he', 'she']); await ctx.wait(1.4); return;
      case 'アイス': void her.play('shiver'); audio.sfx('snowfall', { gain: 0.5 }); void cast.snowman.play('jump'); await ctx.wait(1.4); return;
      case 'スキー': { audio.sfx('whoosh', { gain: 0.7 }); const x = her.pos.x, to = x > 0 ? x - 2.6 : x + 2.6; fx.puff([x, her.pos.y + 0.1, her.pos.z], { quiet: true }); await her.walkTo([to, 0, her.pos.z + 0.4], { speed: 7 }); void her.play('stumble'); fx.puff([her.pos.x, her.pos.y + 0.1, her.pos.z], { quiet: true }); audio.sfx('pof'); await ctx.wait(1.0); return; }
      case 'ブーツ': await her.play('boot'); return;
      case 'トマト': { const i = [...m.signs.keys()].includes('トマト') ? Math.max(0, P.stalls.findIndex((p) => { const l = m.signs.get('トマト')![1]; return Math.abs(p[0] - l.pos.x) < 1.3; })) : 0; fx.sparkle(onStall(i, [0, 1.6, 0.6]), { size: 1.0, n: 10 }); for (const l of m.signs.get('トマト') ?? []) void m.glow(l, 1.6, 0.15).then(() => m.glow(l, m.is('stalls') ? 1 : 0, 0.8)); await ctx.wait(1.0); return; }
      case 'ドア': await this.hub.knock(); return;
      case 'クマ': audio.sfx('snore', { pitch: -9, gain: 0.9 }); this.all('surprise', everyone); void her.play('surprise'); await ctx.wait(1.4); return;
      case 'リス': audio.sfx('foxhop'); void m.g.fox.do('look'); await ctx.wait(0.5); void m.g.fox.do('back'); await ctx.wait(1.0); return;
      case 'モカ': cast.moka.settle('stand'); void cast.moka.play('surprise'); await m.say('moka', m.called.heard ? 'モカ！' : 'コーヒー…', { hold: 1.4 }); cast.moka.settle('lean'); return;
      case 'キス': { const b = cast.boy; b.flame = 1.8; audio.sfx('boing'); void b.play('fall').then(() => { b.settle('lie'); }); await ctx.wait(1.0); audio.sfx('pof'); void cast.girl.play('laugh'); await ctx.wait(1.4); b.flame = 1; b.settle('shy'); return; }
      case 'カメ': await this.hub.photo(true); return;
      case 'ツキ': her.lookAt([-14, 26, -40] as never); m.g.fox.look([-14, 26, -40]); audio.sfx('rin', { gain: 0.6 }); await ctx.wait(1.8); her.lookAt(null); m.g.fox.look(her); return;
      case 'ヤマ': her.lookAt([16, 14, -40] as never); this.all('look', everyone); audio.sfx('rin', { gain: 0.4, pitch: -7 }); await ctx.wait(1.5); her.lookAt(null); return;
      case 'カワ': audio.sfx('splash', { gain: 0.5 }); void her.play('look'); await ctx.wait(1.2); return;
      case 'パン': audio.sfx('crack', { gain: 0.9 }); this.all('jump', everyone); void her.play('surprise'); await ctx.wait(1.1); return; // bread. Said out loud it is also a bang
      case 'ノエル': { const n = cast.noel; void n.play(m.is('gift.noel') ? 'jump' : 'puff'); fx.sparkle([n.pos.x, 0.6, n.pos.z + 0.3], { size: 0.5 }); await ctx.wait(1.4); return; }
      case 'リボン': void cast.girl.play('jump'); fx.sparkle([cast.girl.pos.x, 1.0, cast.girl.pos.z + 0.2], { size: 0.4 }); await ctx.wait(1.0); return;
      case 'ハート': audio.sfx('heart'); audio.sfx('heart', { delay: 0.55 }); for (const id of ['girl', 'boy'] as const) { const a = cast[id], f = a.flame; void ctx.tween(1.2, (q) => { a.flame = f + 0.7 * Math.abs(Math.sin(q * Math.PI * 2)); }).then(() => { a.flame = f; }); } m.giant?.k.beat(); await ctx.wait(1.3); return;
    }
  }
  /** She smells a mandarin. Then she smells her envelope. */
  private async smell(c: V3): Promise<void> {
    const { m } = this, { ctx, her } = m; this.busy = true; m.cast.seller.lookAt(her); void m.say('seller', 'ドウゾ！', { act: 'bow', hold: 1.4 }); const o = this.goods.add('orange', [c[0], c[1] + 0.5, c[2]], { size: 1.1 }), p = her.pos; void her.play('reach'); await o.hop([p.x + Math.sin(her.yaw) * 0.28, p.y + 0.72, p.z + Math.cos(her.yaw) * 0.28], 0.6, 0.4); audio.sfx('sniff'); await ctx.wait(1.0);
    if (!m.is('bag')) { const e = this.goods.add('envelope', [p.x, p.y + 0.5, p.z], { size: 0.8 }); audio.sfx('page', { gain: 0.6 }); await e.hop([p.x + Math.sin(her.yaw) * 0.3 + 0.16, p.y + 0.78, p.z + Math.cos(her.yaw) * 0.3], 0.5, 0.25); await ctx.wait(0.3); audio.sfx('sniff', { pitch: 2 }); void her.play('peek'); await ctx.wait(1.3); m.g.fox.settle('innocent'); await e.hop([p.x, p.y + 0.45, p.z], 0.35, 0.1); this.goods.free(e); }
    await o.hop([c[0], c[1] + 0.35, c[2]], 0.5, 0.4); this.goods.free(o); m.cast.seller.lookAt(null); this.busy = false;
  }
}
