/**
 * Three things on a bench under the house, each with its name on a board. Two drops still hang on the beam above them: whoever presses a thing shakes them
 * down, and it is something else. Once more, and they roll off. The rule of the last riddle (the roof), as a joke, as often as she likes. State: a2e.two0 … two2.
 */
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { Sfx } from '../audio/names';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { MODELS, type ModelId } from '../game/pool/models';
import type { Act } from '../game/pool/moves';
import { Thing } from '../game/pool/thing';
import type { Brush, V2 } from '../kit/geo';
import { AT, BENCH } from './a2e.plan';
import type { Play } from './a2e.play';

interface Side { word: string; model: ModelId; size: number; act: Act; sfx: Sfx; pitch: number; yaw: number }
const S = (word: string, model: ModelId, size: number, act: Act, sfx: Sfx, pitch: number, yaw = 0): Side => ({ word, model, size, act, sfx, pitch, yaw });
/** Before the drops, and with them. */
export const PAIRS: readonly (readonly [Side, Side])[] = [
  [S('ふた', 'lid', 1.9, 'spin', 'clank', -4), S('ぶた', 'pig', 1.7, 'jump', 'honk', -5, 0.55)],
  [S('はね', 'feather', 1.5, 'shake', 'flutter', 4), S('ばね', 'spring', 1.75, 'jump', 'boing', 0)],
  [S('さる', 'monkey', 1.5, 'cheer', 'laugh', 5, 0.35), S('ざる', 'sieve', 2.2, 'wobble', 'tray', 2)],
];
/** Size of a sign on a board, and how far apart. */
const SIZE = 0.36, STEP = 0.40;

export class Two {
  private readonly things: (readonly [Thing, Thing])[] = []; readonly kana: number[][] = []; private readonly text: { set(t: string): void }[] = []; private bench!: Mesh; private busy = false; private shown = false;
  constructor(readonly p: Play, word: number) {
    const { ctx, g } = p, b = ctx.geo(490), wood: Brush = { kind: 'wood', word, color: '#6f5548' }, [z, top] = [BENCH.z, BENCH.top], l = BENCH.x[0] - 0.62, r = BENCH.x[2] + 0.62;
    b.group(() => {
      b.box(r - l, 0.07, 0.62, { ...wood, color: '#8f6248', bevel: 0.015 }).move((l + r) / 2, top - 0.07, z - 0.06); for (const x of [l + 0.22, (l + r) / 2 + 0.72, r - 0.22]) b.box(0.10, top - 0.07, 0.44, { ...wood, bevel: 0.01 }).move(x, 0, z - 0.08);
      for (const x of BENCH.x) { const o: V2[] = [[-0.46, -0.25], [0.47, -0.24], [0.45, 0.24], [-0.47, 0.25]]; b.plate(o, 0.05, { ...wood, color: '#2c2f35', bevel: 0.012, line: 'bold' }).move(x, BENCH.sign, z + 0.27); for (let i = 0; i < 4; i++) { const a = o[i], c = o[(i + 1) % 4]; b.beam([x + a[0], BENCH.sign + a[1], z + 0.30], [x + c[0], BENCH.sign + c[1], z + 0.30], 0.045, 0.045, { ...wood, color: '#a87246' }); } }
    }, { line: 'normal' }); this.bench = ctx.prop(b);
    for (const [k, pair] of PAIRS.entries()) {
      const x = BENCH.x[k], on = g.is(`two${k}`), mk = (s: Side): Thing => { const t = new Thing(MODELS[s.model], s.size); t.fx.uFx.value.x = 1; ctx.actor(t, [x, top, z - 0.06], s.yaw); t.nav = null; t.ground = () => top; t.visible = false; return t; };
      this.things.push([mk(pair[0]), mk(pair[1])]); const w = pair[on ? 1 : 0].word;
      this.kana.push([0, 1].map((i) => p.ink.add(w[i], { position: [x + (i - 0.5) * STEP, BENCH.sign, z + 0.335], size: SIZE, style: 'paint', color: [0.96, 0.80, 0.42] })));
      this.text.push(g.sign({ id: `two.${k}`, text: w, at: [x, BENCH.sign, z + 0.34], size: SIZE, advance: STEP / SIZE, drawn: false, touch: false, where: 'bench under the house', notice: 9 }));
      ctx.interact({ id: `two:${k}`, at: [x, top - 0.02, z + 0.2], r: 0.72, /* the thing and its board (Nora pressed the board twice, and nothing came) */ stand: [x - 0.80, z + 0.95], touch: 'wood', when: () => p.hands && p.is('calm'), not: () => false, use: () => { void this.press(k); } });
    }
    this.show();
  }
  /** What stands there now. Nothing before the storm is over: in ink nobody could see what it is. */
  show(): void { const calm = (this.shown = this.p.is('calm')); for (const [k, two] of this.things.entries()) { const on = this.p.is(`two${k}`); two[0].visible = calm && !on; two[1].visible = calm && on; } }
  update(): void { if (this.shown !== this.p.is('calm')) this.show(); }
  /** The drops come down, or they roll off. */
  private async press(k: number): Promise<void> {
    if (this.busy) return; this.busy = true; const { p } = this, { ctx, g } = p, on = !g.is(`two${k}`), side = PAIRS[k][on ? 1 : 0], [x, y, z] = [BENCH.x[k], BENCH.top, BENCH.z], from = this.things[k][on ? 0 : 1], to = this.things[k][on ? 1 : 0], n = this.kana[k][0], sx = x - 0.5 * STEP + 0.13, sy = BENCH.sign + 0.12, pan = g.pan([x, y, z]);
    if (p.step !== 'sign') { void g.fox.sit([x - 1.62, 0, z + 1.05], { look: from }); const at = p.her.pos.clone(); void ctx.until(() => p.her.walking || p.her.pos.distanceTo(at) > 0.6).then(() => { if (!ctx.gone && p.step !== 'sign') g.fox.follow(); }); } // (it would sit down before the board)
    void p.her.play('reach'); from.poke(-0.12); g.saw(PAIRS[k][on ? 0 : 1].word, 'bench');
    if (on) await p.fall(sx, sy, z + 0.36, 2.72, 1.3); else { audio.sfx('plip', { pan }); fx?.water([sx, sy, z + 0.4], { n: 5, size: 0.3, quiet: true }); await ctx.wait(0.25); }
    p.ink.setChar(n, side.word[0]); this.text[k].set(side.word); g.mark(`two${k}`, on); audio.sfx('fold', { pan, gain: 0.7 });
    await ctx.tween(0.22, (q) => { from.unfolded = 1 - 0.95 * q; from.scale = from.unit * PAIRS[k][on ? 0 : 1].size * (1 - 0.6 * q); }); from.visible = false; from.unfolded = 1; from.scale = from.unit * PAIRS[k][on ? 0 : 1].size;
    to.unfolded = 0.05; to.visible = true; fx?.puff([x, y + 0.35, z + 0.2], { size: 0.45, quiet: true }); audio.sfx('unfold', { pan, gain: 0.7 }); await ctx.tween(0.5, (q) => { to.unfolded = 0.05 + 0.95 * q; }, ease.out); to.unfolded = 1; to.poke(0.25); void to.do(side.act); audio.sfx(side.sfx, { pitch: side.pitch, pan, gain: 0.6 });
    if (on) void p.frog.play('gasp'); g.confirm(side.word, `bench${k}`, { at: [k === 2 ? x - 0.75 : x, y + 1.35, z], quiet: g.knows(side.word) }); await ctx.wait(0.7); if (on) void g.tell('d5.two'); this.busy = false;
  }
}
