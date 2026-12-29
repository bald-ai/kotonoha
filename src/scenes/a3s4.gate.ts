/**
 * III-4, M1: クリス▢ス (docs/acts/act3.md §6.4). Three lamps lie in the snow: ト ラ マ. She screws one in, Chika reads it aloud. Wrong ones pop out
 * again and roll home. With マ the screens and the cloth roll up, and the market lies behind them.
 */
import { audio } from '../audio/index.ts';
import type { NavPiece } from '../core/nav';
import { byArch, ARCH_YAW, C, P } from './a3s4.plan';
import { G, type Lamp } from './a3s4.lamps';
import type { Market } from './a3s4.market';
import type { Opening } from './a3s4.opening';
import { GATE, land, onArch } from './a3s4.town';

const LOOSE = ['ト', 'ラ', 'マ'] as const, SAYS = { ト: ['クリストス？', 'kurisutosu?'], ラ: ['クリスラス？', 'kurisurasu?'] } as const;
export class Gate {
  private readonly loose: Lamp[] = [];
  private busy = false; /** A wrong lamp on its way home. */ private readonly rolls = new Set<number>();
  /** Keeps her out while the screens are down. */
  bar: NavPiece | null = null;
  constructor(readonly m: Market, readonly opening: Opening) {}
  get open(): boolean { return this.m.is('arch'); }
  /** The square lies open and she has run in: what is next there. */
  opened: (() => void) | null = null;
  private get ready(): boolean { return !this.open && !this.busy && (this.m.full || this.m.is('stop')); }
  private home(i: number): readonly [number, number, number] { const p = P.lamps[i]; return [p[0], land(p[0], p[2]) + 0.38, p[2]]; }

  build(): void {
    const { ctx, letters, g } = this.m, m = this.m;
    LOOSE.forEach((c, i) => {
      const at = this.home(i), l = letters.add(c, { at: [...at], size: 0.82, yaw: ARCH_YAW + (i - 1) * 0.12, lean: 0.62, word: C.arch, color: '#e2589f', tag: `loose${i}` }); l.roll = (i - 1) * -0.16; l.touch(); this.loose.push(l);
      ctx.interact({ id: `loose:${c}`, at: { pos: l.pos }, lift: 0, r: 0.46, near: 0.85, sign: c, when: () => this.ready && !this.rolls.has(i), use: () => this.put(i) });
    });
    // The hole over the entrance is what the ribbon names, and nobody answered there: a finger in it, and the three in the snow stir, one after the other. One of us, please.
    ctx.interact({ id: 'arch:hole', at: [...onArch(GATE.gap, GATE.signY, 0.17)], lift: 0, r: 0.6, remote: true, quiet: true, priority: 0.15, when: () => this.ready, use: () => {
      void m.her.play('point' as never); this.loose.forEach((l, i) => { if (this.rolls.has(i)) return; const roll = (i - 1) * -0.16; ctx.after(0.15 + i * 0.22, () => { audio.sfx('tok', { pitch: i * 2, gain: 0.5, pan: m.pan(l.pos.x) }); void ctx.tween(0.55, (k) => { l.roll = this.busy ? roll : roll + 0.34 * Math.sin(k * Math.PI * 3) * (1 - k); l.touch(); }); }); });
    } });
    this.bar = ctx.nav.block([byArch(-2.4, 0.45), byArch(2.4, 0.45), byArch(2.4, -0.45), byArch(-2.4, -0.45)].map((p) => [p[0], p[2]] as const), { on: !this.open });
    g.hint({ id: 'arch', about: { verb: 'read', needs: 'the first word she drove with has the ト, the signpost has the マ; there is snow, a fir, lights', funny: 'the arch says "kurisurasu" and spits the lamp out' }, open: () => this.ready, look: () => ({ at: this.home(1), thing: 'three lamps in the snow' }),
      think: () => ({ a: [P.post[0], 1.3, P.post[2]], aName: 'signpost', b: onArch(GATE.gap, 1.6, 0.6), bName: 'dark lamp over the entrance' }), show: () => this.put(2) });
  }
  private async put(i: number): Promise<void> {
    if (!this.ready) return; const m = this.m, { ctx } = m, l = this.loose[i], c = LOOSE[i], arch = this.opening.arch, home = this.home(i), yaw0 = l.yaw, lean0 = l.lean; this.busy = true;
    m.g.saw(c, 'loose');
    await m.film(async (free) => {
      void ctx.cam.play('arch', 1.0); void m.her.play('grab'); audio.sfx('dig'); await ctx.wait(0.2);
      await l.fly({ at: onArch(GATE.gap, GATE.signY, 0.17), yaw: ARCH_YAW, lean: 0, size: GATE.lamp }, 0.75, 0.7); audio.sfx('screw');
      const row = [arch[0], arch[1], arch[2], l, arch[4]]; m.chika.lookAt(onArch(0, GATE.signY, 0));
      if (c !== 'マ') {
        const [text, romaji] = SAYS[c]; void m.say('chika', text, { act: 'huh', romaji, words: [], hold: 1.4 }); await m.spell(row, { step: 0.17 }); await ctx.wait(0.3);
        audio.sfx('no', { pan: m.pan(l.pos.x) }); for (const k of [0.2, 0.9, 0.1, 0]) { m.lit(row, k); await ctx.wait(0.06); } m.lit([arch[0], arch[1], arch[2], arch[4]], 1);
        this.rolls.add(i); void m.chika.play('shake'); free(); // it pops out and rolls home. The other two can be tried meanwhile
        await l.fly({ at: [home[0], home[1] + 0.1, home[2] + 0.9], yaw: yaw0, lean: 0.2, size: 0.82 }, 0.8, 0.5); audio.sfx('pof', { gain: 0.6 }); await ctx.tween(0.7, (k) => { l.roll = k * Math.PI * 2; l.pos.set(home[0], home[1], home[2] + 0.9 * (1 - k)); l.lean = 0.2 + (lean0 - 0.2) * k; l.touch(); }); l.roll = (i - 1) * -0.16; l.touch(); this.rolls.delete(i); return;
      }
      await m.spell(row, { step: 0.17, gain: 1 }); await this.solved(l, free);
    });
    this.busy = false; m.g.progress();
  }
  /** The word is whole. Screens and cloth roll up at once, and she walks in under it by herself, while the picture shows her where she is going. */
  private async solved(l: Lamp, free: () => void): Promise<void> {
    const m = this.m, { ctx } = m, arch = this.opening.arch, at = onArch(0, GATE.signY, 0.3);
    m.mark('arch'); l.hide(); arch[3].ink = 1; arch[3].lit = 1.2; arch[3].touch(); audio.yes(1, 1);
    audio.sfx('light'); m.L.set(G.arch, 0); void m.L.fade(G.arch, 1, 1.2, 'climb'); m.lamp(C.litArch, true, at);
    void m.chika.play('yoshi'); void m.say('chika', 'クリスマス、ヨシ！', { hold: 0.9, romaji: 'kurisumasu, yoshi!' }); void m.give('クリスマス', at, { seconds: 2.0, reach: 12 }); m.g.confirm('クリスマス', 'arch', { at });
    await ctx.wait(0.45); void this.opening.rollUp(1.5); await ctx.wait(0.55); if (this.bar) this.bar.on = false; this.aside(); void ctx.cam.play('main', 2.8); const row = this.opened, there = m.goTo(row ? [-4.7, 0, -4.75] : [-8.4, 0, 3.3], undefined, 4.2); free();
    void this.chikaIn(); void m.g.tell('s34.arrive'); const k = m.giant; if (m.full && k) void ctx.wait(2.6).then(() => { k.look([-5, 3.6, -8]); k.say('ヨシ！'); k.cheer(); void m.g.tell('s34.signs'); });
    const came = await Promise.all([there, ctx.wait(2.8)]).then((r) => r[0]); if (ctx.gone || ctx.app.input.locked || ctx.cam.shot !== ctx.cam.shots.main) return; if (row && came) row(); else void ctx.cam.play(m.picture ?? 'walk', 2.0);
  }
  /** The two lamps nobody needed lean against the posts. */
  private aside(live = true): void { for (const [i, r] of [[0, -2.42], [1, 2.38]] as const) { const p = byArch(r, 0.72), l = this.loose[i], to: [number, number, number] = [p[0], land(p[0], p[2]) + 0.42, p[2]]; if (live) void l.fly({ at: to, yaw: ARCH_YAW, lean: 0.24, size: 0.7 }, 0.9, 0.3); else { l.pos.set(...to); l.lean = 0.24; l.size = 0.7; l.roll = 0; l.touch(); } } }
  private async chikaIn(): Promise<void> {
    const m = this.m, c = m.chika, d = m.cast.taro; await c.walkTo(P.chika2, { speed: 3.4 }); await c.turnTo(d); audio.sfx('whistle', { gain: 0.35 }); void m.say('chika', 'タロ！', { act: 'point', hold: 0.7 }); await m.ctx.wait(0.7); void d.turnTo(c); audio.sfx('bark', { gain: 0.6 }); void d.play('jump'); void m.voice('taro').say({ text: 'ワン！', romaji: 'wan!', words: [] }, { now: true, hold: 0.6 }); await m.ctx.wait(1.2); d.lookAt(m.her); c.lookAt(m.her);
  }

  restore(): void {
    const m = this.m, arch = this.opening.arch; if (this.bar) this.bar.on = !this.open; if (!this.open) { if (m.full) m.lit([arch[0], arch[1], arch[2], arch[4]], 1); return; }
    this.loose[2].hide(); this.aside(false); arch[3].ink = 1; m.lit(arch, 1); void this.opening.rollUp(0); m.ctx.reveal.set(C.arch, 1); m.lamp(C.litArch, true); m.L.set(G.arch, 1); m.chika.place(P.chika2, 0.6); m.chika.settle('stand');
  }
}
