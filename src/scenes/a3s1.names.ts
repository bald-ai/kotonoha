/**
 * III-1: the board on both stations, the best explanation of the three scripts in the whole game. Three names, each written three times: as a picture (Act I), in round
 * signs (Act II), in signs with corners. The last row is new: on the lower board it is only chalk dust until she clicks a word. Then the round signs slide down one after the
 * other, each with its sound, and get corners on the way: か is カ. And the thing they are the name of says so: river.
 */
import type { SceneCtx } from '../core/scene';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { game } from '../game/game';
import type { WrittenSign } from '../game/signs';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { rgb, type V3 } from '../kit/geo';
import type { Crew } from './a3s1.crew';
import type { Land } from './a3s1.land';
import { C, P } from './a3s1.plan';

const T = [['川', 'かわ', 'カワ'], ['月', 'つき', 'ツキ'], ['山', 'やま', 'ヤマ']] as const, WHITE = '#f3e9d2', BLUE = '#9fc4e8', GOLD = '#ffc46a', SIZE = [0.50, 0.34, 0.34] as const;
/** How much of the third row can be seen before she has read it. */
const DUST = 0.13;

export class Names {
  /** [board][column][row] */ private readonly at: V3[][][] = []; private readonly rows: WrittenSign[][][] = [];
  private readonly slide: InkGlyphs; private busy = false; /** clicked while another one was still sliding: its turn comes */ private then: [number, number] | null = null; private readonly yaw = [0.06, 0.1];
  constructor(readonly ctx: SceneCtx, readonly m: Crew, l: Land) {
    const { g } = m; this.slide = ink.signs(ctx, 2); for (let i = 0; i < 2; i++) this.slide.add('か', { position: [0, -60, 0], size: SIZE[1], style: 'paint', color: [1, 1, 1], opacity: 0, wet: 0 }); this.slide.mesh.visible = false;
    ([['sign1', l.sign1], ['sign2', l.sign2]] as const).forEach(([id, b], n) => {
      this.at.push(T.map((col, c) => col.map((_, r) => { const f = b.faces[`r${r}c${c}`]; return [f.at[0], f.at[1], f.at[2] + 0.02] as V3; })));
      this.rows.push(T.map((col, c) => col.map((t, r) => { const w = g.sign({ id: `${id}.${c}${r}`, where: `${id}.${c}`, text: t, at: this.at[n][c][r], size: SIZE[r], yaw: this.yaw[n], style: 'paint', color: [WHITE, BLUE, GOLD][r] }); if (n) (l.late ??= []).push((on) => w.opacity(on ? 1 : 0)); return w; })));
      T.forEach((col, c) => { const f = this.at[n][c][1]; ctx.interact({ id: `${id}:${c}`, at: [f[0], f[1], f[2] + 0.03], r: 0.66, stand: [f[0], f[2] + 1.55], ...(n ? { quiet: true } : {}), under: true, sign: col[2], priority: 0.1, when: () => (n === 0 ? !m.is('go') : m.is('out')) && !m.busy, use: () => { void this.read(n, c); } }); });
    });
    g.hint({ id: 'sign', open: () => !m.is('sign') && !m.is('lit') && !m.busy && m.her.pos.x < P.deck.x1 - 0.4, look: () => ({ at: this.at[0][0][1], thing: 'big board' }), think: () => null, show: () => this.read(0, 0), about: { verb: 'click and see', needs: '川 from the valley, かわ from the river', kanji: '川 = かわ = カワ', funny: 'round signs get corners' } });
  }
  private known(n: number, c: number): boolean { return n > 0 || this.m.is(`sg${c}`); }
  /** As the save says. Whoever has been further than this knows the third row. */
  restore(): void { const all = this.m.is('lit') && !this.m.is('sign'); T.forEach((_, c) => { if (all && !this.m.is(`sg${c}`)) this.m.mark(`sg${c}`); this.rows[0][c][2].opacity(this.known(0, c) ? 1 : DUST); }); }

  async read(n: number, c: number): Promise<void> {
    if (this.busy) { this.then = [n, c]; return; } this.busy = true; this.then = null; const { m, ctx } = this, [kan, hira, kata] = T[c], at = this.at[n][c], rows = this.rows[n], G = this.slide, news = !this.known(n, c), top: V3 = [at[0][0], at[0][1], at[0][2] + 0.1];
    const dim = (k: number): void => { rows.forEach((col, i) => { if (i !== c) col.forEach((w, r) => w.opacity((r === 2 && !this.known(n, i) ? DUST : 1) * (1 - 0.75 * k))); }); };
    try {
      m.her.lookAt(at[0]); void ctx.tween(0.2, dim); audio.sfx('rin', { gain: 0.35, pitch: c * 4 }); fx.sparkle(top, { size: 0.5, n: 6, quiet: true }); if (news) rows[c][2].opacity(0); m.g.saw(kan, `board${n}`); await ctx.wait(0.24);
      // か slides down and gets corners, and わ after it
      const from = rgb(BLUE), to = rgb(GOLD), q: [number, number, number, number] = [0, Math.sin(this.yaw[n] / 2), 0, Math.cos(this.yaw[n] / 2)], cs = Math.cos(this.yaw[n]), sn = Math.sin(this.yaw[n]); G.mesh.visible = true;
      await Promise.all([...hira].map(async (h, i) => {
        const d = (i - ([...hira].length - 1) / 2) * SIZE[1]; await ctx.wait(i * 0.36); audio.beat([...kata][i], 0.9); let turned = false; G.setChar(i, h); G.setOpacity(i, 1);
        await ctx.tween(0.55, (k) => { const e = k; G.place(i, [at[1][0] + d * cs, at[1][1] + (at[2][1] - at[1][1]) * e, at[1][2] - d * sn + 0.03 + 0.10 * Math.sin(k * Math.PI)], q, SIZE[1] * (1 + 0.35 * Math.sin(k * Math.PI))); G.setColor(i, from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k); if (!turned && k > 0.5) { turned = true; G.setChar(i, [...kata][i]); } }, ease.inOut);
        fx.sparkle([at[2][0] + d, at[2][1], at[2][2] + 0.1], { size: 0.3, n: 4, quiet: true });
      }));
      rows[c][2].opacity(1); for (let i = 0; i < 2; i++) G.setOpacity(i, 0); G.mesh.visible = false; m.g.saw(kata, `board${n}`);
      if (news) { m.mark(`sg${c}`); audio.yes([0, 1, 2].filter((i) => this.known(0, i)).length, 3); } else audio.sfx('tok', { gain: 0.6 });
      m.confirm(kata, n ? 'sign2' : 'sign1'); game.ui.label({ at: [at[0][0] + (c < 2 ? 0.1 : -0.1), at[0][1] + 0.55, at[0][2] + 0.1], kanji: kan, kana: kata, meaning: game.lookup(kan)?.meaning ?? '', seconds: 3 }); if (!m.is('sign')) { m.mark('sign'); void m.g.tell('s31.three'); }
      if (m.is('night')) void ctx.reveal.flood(n === 0 ? C.sign1 : C.sign2, at[1], { seconds: 1.6, reach: 5 }); await ctx.wait(0.25); void ctx.tween(0.4, (k) => dim(1 - k));
    } finally { m.her.lookAt(null); this.busy = false; } if (!this.then && news && n === 0 && [0, 1, 2].every((i) => this.known(0, i))) void ctx.wait(1.5).then(() => { if (!this.busy && !m.is('go') && ctx.cam.shot === ctx.cam.shots.sign) void ctx.cam.play('main', 1.8); }); /* the ribbon asks for the girl in the car now: she must be in the picture */ if (this.then) { const [a, b] = this.then as [number, number]; void this.read(a, b); }
  }
}
