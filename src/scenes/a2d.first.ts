/**
 * The first minute, in front of the wood. A shut umbrella, beside it a note of three plates, か た さ, and one of them is too many. She clicks it, it falls out,
 * the umbrella opens in a hundred colours, and there he sits: that is the whole rule of this place, and he is the reason for it. Then he runs into the bamboo,
 * umbrella and all, while her hands are free already.
 *   n1, umbrella   the note is right and the umbrella open        served   the noodle stall has its colour        met   he is in there
 */
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { AT, GAP_X } from './a2d.plan';
import type { Play } from './a2d.play';

export class First {
  /** He holds the umbrella: it goes where he goes. */ private held = false; private calls = 0; private wobbling = false;
  constructor(readonly p: Play) {}

  /** Her hands are free from the first moment. Somebody in the umbrella thinks that he has been hiding for a very long time. */
  begin(): void {
    const { p } = this, { ctx, g } = p; g.mark('came'); void ctx.wait(0.9).then(() => this.call()); void ctx.wait(2.2).then(() => { if (!ctx.gone && p.step === 'kasa') void g.tell('d2.arrive'); });
    g.show('out', { to: { pos: p.rows.kasa.slots[1].pos }, after: 1.2, until: () => p.is('n1') });
    ctx.every(6.5, () => { if (p.hands && p.step === 'kasa' && !ctx.app.input.locked) this.call(); });
  }
  private call(): void { const { p } = this; if (p.ctx.gone || p.step !== 'kasa') return; this.wobble(); if (this.calls++ % 3 === 0) void p.says.kasa.say('d2.come'); }
  /** It cannot open like this, and it tries. The plate that is too many shivers with it. */
  wobble(k = 1): void {
    const { p } = this, { ctx, plates, rows } = p; if (this.wobbling) return; this.wobbling = true; audio.sfx('creak', { gain: 0.3, pitch: 5, pan: p.g.pan(AT.kasa) }); const s = rows.kasa.slots[1]; if (s.on) { s.w += 7; rows.kasa.wake(); } void plates;
    void ctx.tween(0.8, (q) => { if (p.step === 'kasa') p.parasol.open = 0.08 * k * Math.abs(Math.sin(q * 15)) * (1 - q); }).then(() => { this.wobbling = false; if (p.step === 'kasa') p.parasol.open = 0; });
  }
  /** A click on the umbrella itself. */
  async knock(): Promise<void> { const { p } = this; audio.sfx('knock', { gain: 0.4, pitch: 4 }); this.wobble(1.4); await p.ctx.wait(0.35); void p.says.kasa.say('d2.come', { now: true }); await p.ctx.wait(0.5); }

  /** か さ. */
  async opens(): Promise<void> {
    const { p } = this, { ctx, g, him, her, parasol, rows } = p, [x, , z] = AT.kasa; p.hands = false; p.busy = true; g.mark('n1');
    await ctx.cutscene(async () => {
      void her.turnTo([x, z]); await ctx.wait(0.32); audio.sfx('unfold'); audio.sfx('flood', { gain: 0.6 }); audio.cue('word'); void ctx.name('かさ', [x, 2.2, z], { seconds: 1.5, reach: 9 }); p.card('かさ', 'kasa', [x - 0.1, 3.75, z]);
      void ctx.tween(1.0, (k) => { parasol.open = k; }, ease.back); await ctx.wait(0.42); audio.sfx('pof', { pitch: -4 }); fx?.petals([x, 2.6, z + 0.4], { n: 14, size: 1.8 });
      him.visible = true; him.place([x + 0.05, 0, z + 0.45], 0); p.pon([x, 0.7, z + 0.7], 1.0); void him.play('caught'); void her.play('surprise'); await ctx.wait(0.75);
    }, { skip: true });
    parasol.open = 1; him.visible = true; g.mark('umbrella'); rows.kasa.show = 0; p.hands = true; p.busy = false; void this.goes();
  }
  /** Everybody has seen him. He does not mind: he has only been waiting for somebody to run away from. */
  private async goes(): Promise<void> {
    const { p } = this, { ctx, g, him, crab, frogs, wood } = p; void p.say('ru', 'd2.tanuki'); for (const f of frogs) void f.play('gasp'); void crab.play('look'); await ctx.wait(0.45); p.stallOn(); him.hop(0.3); await him.walkTo([him.pos.x - 0.25, 0, AT.kasa[2] + 1.75], { free: true, speed: 3.2 }); void him.turnTo(-0.15); p.card('たぬき', 'him', [him.pos.x - 1.7, 1.9, him.pos.z]);
    void him.play('tease'); audio.sfx('laugh', { pitch: 4 }); await ctx.wait(1.3); him.hop(0.25); await him.walkTo([AT.kasa[0] - 0.05, 0, AT.kasa[2] + 0.2], { free: true, speed: 3.8 }); this.held = true; await him.walkTo([GAP_X - 0.5, 0, 5.35], { free: true, speed: 3.4 });
    // an umbrella for a whole tea party does not fit between two stems
    audio.sfx('boing', { gain: 0.6 }); this.rattle(1.0); him.hop(0.35); await ctx.wait(0.32); audio.sfx('pof', { pitch: 3 }); await ctx.tween(0.26, (k) => { p.parasol.open = 1 - 0.99 * k; }); await him.walkTo([GAP_X, 0, 2.3], { free: true, speed: 4.2 });
    for (let i = 0; i < 5; i++) audio.sfx('xylo', { pitch: 12 - i * 2, delay: i * 0.07, gain: 0.6 }); this.rattle(1.2); him.visible = false; this.held = false; p.umbrellaHome(); g.mark('met'); void ctx.cam.play('ring', 1.5); g.progress(); fx?.sparkle([AT.leaf[0], 0.3, AT.leaf[2]], { n: 10, size: 0.7 }); audio.sfx('glow', { pan: 0.3 });
    await ctx.wait(1.3); if (!ctx.gone && p.step === 'ring') { void crab.play('wave'); void p.say('crab', 'd2.one'); } // he has heard an order
  }
  private rattle(k: number): void { const { wood, ctx } = this.p; audio.sfx('leaves', { gain: 0.6 }); wood.gust = k; void ctx.tween(1.2, (q) => { wood.gust = k * (1 - q); }); }
  update(): void { if (!this.held) return; const { him, parasol, ctx } = this.p; parasol.at.set(him.pos.x + 0.20, him.pos.y + 0.16, him.pos.z + 0.10); ctx.app.shadows.dirty = true; }
}
