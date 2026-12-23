/**
 * II-4, for whoever looks around: outside the gate stands a greengrocer with a ribbon of her own, すもももももももものうち, the other famous one.
 * Cut it right and the fruit it speaks of hops onto a plate. Nobody has to: it is not on the way.
 */
import { Vector3, type InstancedMesh, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import type { Stage } from '../game';
import { game } from '../game/game';
import type { Voice } from '../game/speech';
import type { InkGlyphs } from '../ink';
import type { V3 } from '../kit/geo';
import { cutRibbon, PLUMS, ribbonSolved } from '../lang/ribbon';
import { toRomaji } from '../lang/romaji';
import { guest } from './a2s3.crowd';
import type { Lamps } from './a2s4.lamps';
import { AT, G } from './a2s4.plan';
import { Ribbon } from './a2s4.ribbon';

const [X, Z] = AT.stall, N = 14, /** her own colour */ CH = 47;
/** Seven of each. Then where they lie on the plate: two plums, two peaches, and one more. */
const HEAP: readonly V3[] = [[-0.16, 0, 0.08], [0.02, 0, 0.12], [0.19, 0, 0.06], [-0.08, 0, -0.10], [0.11, 0, -0.10], [-0.05, 0.13, 0.02], [0.09, 0.13, 0.01]], PLATE: readonly V3[] = [[-0.17, 0, 0.05], [0.02, 0, 0.12], [0.18, 0, 0.0], [-0.02, 0, -0.10]];

export class Plums {
  readonly ribbon: Ribbon; private readonly stall: Mesh; private readonly fruit: readonly [InstancedMesh, InstancedMesh]; private readonly hop = new Float32Array(N); private readonly on = new Float32Array(N); private readonly gaps: Vector3[] = [];
  near = false; private run = 0; private won = false; private busy = false; private there = true; private t = 0; private says: Voice;
  constructor(private readonly ctx: SceneCtx, private readonly g: Stage, signs: InkGlyphs, lamps: Lamps, private readonly free: () => boolean) {
    const w = CH, b = ctx.geo(61), wood = '#a87c56', dark = '#6b4a38';
    b.group(() => {
      b.box(2.9, 0.07, 0.86, { color: '#c39c6d', kind: 'wood', bevel: 0.015 }).move(X, G + 0.66, Z); for (const s of [-1, 1]) { b.rod([X + s * 1.62, G, Z - 0.28], [X + s * 1.62, G + 2.42, Z - 0.28], 0.032, { sides: 6, color: '#a9bf6a', kind: 'wood' }); b.rod([X + s * 1.2, G + 0.7, Z - 0.34], [X + s * 1.2, G, Z - 0.34], 0.04, { sides: 6, color: dark, kind: 'wood' }); }
      b.lathe([[0.10, -0.03], [0.36, -0.03], [0.36, 0.03], [0.10, 0.03]], { sides: 18, color: wood, kind: 'wood' }).rotX(Math.PI / 2).move(X - 0.9, G + 0.36, Z + 0.46); b.lathe([[0.10, -0.03], [0.36, -0.03], [0.36, 0.03], [0.10, 0.03]], { sides: 18, color: wood, kind: 'wood' }).rotX(Math.PI / 2).move(X + 0.9, G + 0.36, Z + 0.46);
      for (const x of [-0.88, 0.05]) b.lathe([[0, 0.02], [0.27, 0], [0.36, 0.20], [0.32, 0.20], [0.24, 0.05], [0, 0.05]], { sides: 14, color: '#c9a45c', kind: 'straw' }).move(X + x, G + 0.73, Z + 0.02); b.lathe([[0, 0], [0.20, 0], [0.34, 0.05], [0.33, 0.075], [0.19, 0.03], [0, 0.03]], { sides: 16, color: '#dfe6e8', kind: 'matte' }).move(X + 0.93, G + 0.73, Z + 0.06);
    }, { word: w, line: 'normal' }); b.group(() => guest(b, w, 1)).rotY(Math.PI).scale(1.28).move(X + 0.62, G + 0.42, Z - 0.92); this.stall = ctx.prop(b); this.stall.name = 'greengrocer';
    const heap = (seed: number, peach: boolean) => { const q = ctx.geo(seed); q.group(() => { q.sphere(peach ? 0.105 : 0.082, { seg: 10, color: peach ? '#f0a58c' : '#a3324e', kind: 'skin' }).scale(1, 0.94, 1).tint((x, y) => (peach && x + y > 0.05 ? '#f6cf9a' : undefined)); if (peach) q.sheet(2, 1, (u, v) => [0.02 + 0.13 * u, 0.10 + 0.03 * Math.sin(u * 3), (v - 0.5) * 0.06 * Math.sin(u * 3)], { double: true, color: '#6f9a4e' }); else q.rod([0, 0.07, 0], [0.02, 0.13, 0], 0.008, { sides: 4, color: '#5d6b3a', line: 'thin' }); }, { word: w, line: 'normal' }); const m = ctx.instances(q, HEAP.map(() => ({ at: [0, -60, 0] as V3 })), { shadow: false }); m.frustumCulled = false; return m; }; this.fruit = [heap(62, false), heap(63, true)];
    this.ribbon = new Ribbon(ctx, { text: PLUMS.text, word: w, cell: 0.243, half: 0.130, size: 0.205, a: [X - 1.60, G + 2.26, Z - 0.26], b: [X + 1.60, G + 2.26, Z - 0.26], sag: 0.09, signs, lamps, sounds: [...PLUMS.text].map(toRomaji), lamp: 0.168, slack: 0.045 });
    this.says = g.speaker({ id: 'grocer', name: 'the greengrocer', folk: 'river', at: [X + 0.62, G + 2.0, Z - 0.8], pitch: 1 });
    const R = this.ribbon; for (let i = 0; i <= R.n; i++) this.gaps.push(new Vector3()); const st = (): boolean => this.there && this.free() && !this.busy;
    ctx.interact({ id: 'stall', at: [X, G + 1.5, Z], r: 1.15, stand: [X - 1.3, Z + 1.5], priority: -0.1, when: () => st() && !this.near, use: async () => { audio.sfx('say', { who: 'river', gain: 0.5, pitch: 2 }); if (this.won) await this.says.say('fr.plums'); } });
    for (let i = 1; i < R.n; i++) ctx.interact({ id: `plum:${i}`, at: { pos: this.gaps[i] }, lift: 0, r: 0.15, remote: true, priority: 0.4, quiet: true, when: () => st() && this.near && !this.won, use: () => { R.knot(i, !R.isKnot(i)); audio.sfx(R.isKnot(i) ? 'hang' : 'unhang', { gain: 0.6 }); g.mark('plums', R.knotList().join(',')); void this.read(); } });
    ctx.nav.block({ x: X - 0.6, z: Z, r: 0.85 }); ctx.nav.block({ x: X + 0.7, z: Z, r: 0.85 });
    ctx.onUpdate((dt) => this.update(dt));
  }
  /** As it was when she closed the page. */
  restore(): void { const R = this.ribbon, s = String(this.ctx.flags.get(`${this.ctx.id}.plums`) ?? ''); for (const i of R.knotList()) R.knot(i, false); for (const q of s.split(',').filter(Boolean)) R.knot(Number(q), true); this.won = this.g.is('fruit'); this.on.fill(0); if (this.won) { for (const k of [0, 1, 7, 8]) this.on[k] = 1; this.ctx.reveal.set(CH, 1); } this.show(true); R.settle(); }
  show(on: boolean): void { this.there = on; this.stall.visible = on; this.ribbon.hidden = !on; for (const m of this.fruit) m.visible = on; if (!on) this.away(); }
  /** What leads out of the close view, while there is one. */
  private out: (() => void) | null = null;
  private away(): void { this.near = false; this.out?.(); this.out = null; }

  /** She says it the way it is cut. Whatever is a fruit, hops. */
  private async read(): Promise<void> {
    const { ctx, ribbon: R, g } = this, run = ++this.run, p = cutRibbon(PLUMS, R.knotList()), right = ribbonSolved(PLUMS, p); R.lit.fill(0); R.limp.fill(0); for (const l of R.lamps) { l.hueTo = 0; l.litTo = 0.05; } await ctx.wait(0.3); let plum = 0, peach = 0;
    for (const x of p) { const ok = !!x.what; for (let i = 0; i < x.kana.length; i++) { if (this.run !== run || ctx.gone || !this.there) return; const c = x.at + i, l = R.lamps[c]; l.hueTo = ok ? 1 : 0; l.litTo = ok ? 1 : 0.2; l.lit = 1.2; R.lit[c] = ok ? 1 : 0.2; R.limp[c] = ok ? 0 : 1; audio.beat(R.text[c], ok ? 0.7 : 0.4, 0.2); await ctx.wait(0.10); } if (x.what === 'plum') this.jump(0, plum++); if (x.what === 'peach') this.jump(1, peach++); await ctx.wait(0.10); }
    if (!right || this.won || this.run !== run) return; this.won = this.busy = true; g.mark('fruit'); g.saw('もも', 'grocer'); audio.cue('secret'); void ctx.reveal.flood(CH, [X - 0.9, G + 1.0, Z], { seconds: 1.8, reach: 4.5 }); audio.sfx('flood', { gain: 0.5 }); for (let i = 0; i < 4; i++) { const k = i & 1 ? 7 + (i >> 1) : i >> 1; this.on[k] = 0.001; audio.sfx('pop', { pitch: 3 + i * 2, gain: 0.6 }); await ctx.wait(0.22); } fx?.gold([X + 0.93, G + 1.1, Z + 0.1], { n: 10 }); (ctx.player as unknown as { nose: number }).nose = 1; audio.sfx('sniff', { gain: 0.5 }); await this.says.say('fr.plums'); (ctx.player as unknown as { nose: number }).nose = 0.6; this.busy = false;
  }
  private jump(kind: 0 | 1, n: number): void { for (let i = 0; i < 7; i++) if ((i + n) % 2 === 0 || n === 0) this.hop[kind * 7 + i] = 0.55 + 0.05 * i; audio.sfx('boing', { gain: 0.25, pitch: kind * 4 + n * 2 }); }
  /** Is she standing at the stall? Asked anew all the time: after a reload she may be there from the first moment on. */
  private look(): void {
    const { ctx } = this, p = ctx.player.pos, here = p.x > X - 1.7 && p.x < X + 1.9 && p.z > Z + 0.8 && p.z < Z + 2.5;
    if (here && !this.near && this.free()) { this.near = true; this.out = game.closeUp(() => { void ctx.player.walkTo([X - 3.4, G, Z + 2.2]); }); void ctx.cam.play('stall', 1.5); void this.read(); }
    else if (!here && this.near) { this.away(); if (this.free()) void ctx.cam.play('gate', 1.5); }
  }
  private update(dt: number): void {
    if (!this.there) return; this.look(); this.t += dt; const R = this.ribbon; for (let i = 1; i < R.n; i++) R.gap(i, this.gaps[i]); const h = this.ctx.app.hover?.id ?? ''; R.hover = h.startsWith('plum:') ? Number(h.slice(5)) : 0;
    for (let k = 0; k < N; k++) {
      const kind = k < 7 ? 0 : 1, i = k % 7, m = this.fruit[kind].instanceMatrix.array as Float32Array, q = HEAP[i], bx = X + (kind ? 0.05 : -0.88), o = i * 16; if (this.hop[k] > 0) this.hop[k] = Math.max(0, this.hop[k] - dt); const u = Math.min(1, this.hop[k] / 0.5), y = this.hop[k] > 0 && this.hop[k] <= 0.5 ? Math.sin(u * Math.PI) * 0.26 : 0; let x = bx + q[0], z = Z + 0.02 + q[2], yy = G + (kind ? 0.95 : 0.985) + q[1] + y;
      if (this.on[k] > 0) { this.on[k] = Math.min(1, this.on[k] + dt / 0.7); const e = this.on[k], w = e * e * (3 - 2 * e), t = PLATE[(kind * 2 + i) % 4]; x += (X + 0.93 + t[0] - x) * w; z += (Z + 0.06 + t[2] - z) * w; yy += (G + 0.87 - yy) * w + Math.sin(e * Math.PI) * 0.55; } m[o + 12] = x; m[o + 13] = yy; m[o + 14] = z;
    }
    this.fruit[0].instanceMatrix.needsUpdate = this.fruit[1].instanceMatrix.needsUpdate = true;
  }
}
