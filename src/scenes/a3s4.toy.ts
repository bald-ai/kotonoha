/**
 * III-4, a secret (docs/acts/act3.md §6.10): after the lighting the arch is a toy. Inside クリスマス hide クリ (chestnuts), リス (a squirrel) and
 * クマ (a bear in a red hat). A click switches a lamp off or on; when the lamps that still burn are one of these words, the paper screens come
 * down and its shadow stands on them.
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { Voice } from '../game';
import { curve, Geo, type V2 } from '../kit/geo';
import { ARCH_YAW, C } from './a3s4.plan';
import type { Lamp } from './a3s4.lamps';
import type { Market } from './a3s4.market';
import type { Opening } from './a3s4.opening';
import { GATE, land, onArch } from './a3s4.town';

const DARK = '#2c2230', smooth = (p: readonly V2[], n = 3): V2[] => curve(p.map(([x, y]) => [x, y, 0]), p.length * n, true).map((q) => [q[0], q[1]]);
const twin = (half: readonly V2[]): V2[] => [...half, ...[...half].reverse().filter(([x]) => x > 0.001).map(([x, y]) => [-x, y] as V2)];
const round = (x: number, y: number, r: number, q = 1): V2[] => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r * q]; });
const WORDS = ['クリ', 'リス', 'クマ'] as const; type Word = (typeof WORDS)[number];

export class Toy {
  private readonly shadow = new Map<Word, Mesh>(); private readonly off = [false, false, false, false, false]; private busy = false; private down: Word | null = null; private voice!: Voice;
  constructor(readonly m: Market, readonly opening: Opening) {}
  private get on(): boolean { return this.m.is('bells') && !this.busy; }

  build(): void {
    const { ctx, g } = this.m, D = 0.15, o = { word: 63, kind: 'cloth', line: 'normal' } as const;
    const make = (w: Word, draw: (g: Geo) => void): void => { const q = new Geo(210 + WORDS.indexOf(w)); draw(q); const p = ctx.prop(q, { shadow: false }), at = onArch(0, 0, 0); p.position.set(at[0], land(at[0], at[2]) + 0.2, at[2]); p.rotation.y = ARCH_YAW; p.visible = false; this.shadow.set(w, p); };
    { const [x, y, z] = onArch(GATE.half * 0.75, 3.3, 0.35); this.voice = g.speaker({ id: 'arch', name: 'the arch', folk: 'lantern', at: { pos: new Vector3(x, y, z), lift: 0 }, pitch: -4 }); }
    // three chestnuts in a pan, and what one smells from far away
    make('クリ', (g) => {
      const nut = twin([[0, 1.02], [0.09, 0.84], [0.40, 0.70], [0.58, 0.42], [0.50, 0.12], [0.24, 0.0]]);
      for (const [x, y, r] of [[-0.78, 0.42, 0.18], [0.74, 0.42, -0.2], [-0.02, 0.50, 0.03]] as const) { g.plate(smooth(nut, 2), D, { ...o, color: '#7d3f1c' }).rotZ(r).move(x, y, 0); g.plate(smooth(twin([[0, 0.24], [0.42, 0.22], [0.40, 0.08], [0.2, 0.02]]), 2), D + 0.02, { ...o, color: '#d9a566', line: 'thin' }).rotZ(r).move(x, y, 0); }
      g.plate([[-1.62, 0.62], [1.62, 0.62], [1.62, 0.52], [1.28, 0.08], [-1.28, 0.08], [-1.62, 0.52]], D + 0.05, { ...o, color: DARK });
      for (const x of [-0.72, 0.02, 0.76]) g.tube(curve([[x, 1.75, 0], [x + 0.14, 2.05, 0], [x - 0.10, 2.4, 0], [x + 0.10, 2.75, 0], [x, 3.0, 0]], 14), (t) => 0.055 * (1 - t * 0.7), { ...o, sides: 6, color: DARK });
    });
    // a squirrel, side view, with a nut
    make('リス', (g) => {
      const tail = smooth([[-0.20, 0.55], [-0.50, 0.95], [-0.66, 1.5], [-0.52, 2.05], [-0.36, 2.5], [-0.52, 2.95], [-0.95, 3.10], [-1.34, 2.8], [-1.48, 2.2], [-1.50, 1.5], [-1.34, 0.8], [-0.95, 0.30], [-0.45, 0.10], [-0.10, 0.2]]);
      const body = smooth([[1.02, 2.02], [0.84, 2.30], [0.64, 2.46], [0.60, 2.86], [0.38, 2.52], [0.14, 2.24], [-0.02, 1.86], [-0.26, 1.45], [-0.42, 0.95], [-0.36, 0.40], [-0.10, 0.08], [0.45, 0.02], [0.98, 0.06], [0.92, 0.24], [0.62, 0.34], [0.74, 0.74], [0.68, 1.05], [0.96, 1.18], [1.14, 1.32], [1.04, 1.46], [0.70, 1.52], [0.74, 1.74]]);
      g.plate(tail, D, { ...o, color: '#9c4a22' }); g.plate(body, D + 0.03, { ...o, color: DARK, holes: [round(0.58, 2.16, 0.075)] }); g.plate(smooth([[1.12, 1.70], [1.34, 1.62], [1.36, 1.38], [1.16, 1.26], [1.0, 1.40], [1.0, 1.60]]), D + 0.06, { ...o, color: '#7d3f1c' });
    });
    // a bear who waves with both arms, in a red hat with a bobble
    make('クマ', (g) => {
      const bear = smooth(twin([[0, 2.60], [0.30, 2.56], [0.42, 2.74], [0.60, 2.74], [0.68, 2.56], [0.56, 2.38], [0.62, 2.10], [0.48, 1.86], [0.78, 1.80], [1.10, 2.06], [1.30, 2.42], [1.52, 2.48], [1.62, 2.26], [1.46, 1.84], [1.14, 1.42], [1.04, 0.95], [1.06, 0.45], [0.92, 0.08], [0.52, 0.0], [0.26, 0.10], [0.16, 0.30]]), 2);
      g.plate(bear, D, { ...o, color: DARK, holes: [round(0.21, 2.24, 0.065), round(-0.21, 2.24, 0.065), round(0, 2.04, 0.085, 0.7)] });
      g.plate(smooth([[-0.46, 2.56], [-0.30, 2.86], [0.02, 3.14], [0.42, 3.22], [0.70, 3.02], [0.44, 2.98], [0.40, 2.78], [0.46, 2.56]]), D + 0.05, { ...o, color: '#c8321e' }); g.box(1.04, 0.17, D + 0.09, { ...o, color: '#fbf3e0', bevel: 0.03 }).move(0, 2.46, 0); g.plate(round(0.76, 2.98, 0.13), D + 0.09, { ...o, color: '#fbf3e0' });
    });
    this.opening.arch.forEach((l, i) => ctx.interact({ id: `toy:${i}`, at: { pos: l.pos }, lift: 0, r: 0.42, remote: true, sign: l.char, priority: -0.2, when: () => this.on, use: () => this.flip(i) }));
  }
  private async flip(i: number): Promise<void> {
    if (!this.on) return; this.busy = true; const { m, off } = this, { ctx } = m, arch = this.opening.arch, l = arch[i]; off[i] = !off[i]; audio.sfx('relay', { gain: 0.7 }); if (this.down) void this.away();
    if (!off[i]) audio.beat(l.char, 0.8, m.pan(l.pos.x)); await m.glow(l, off[i] ? 0 : 1, 0.16);
    const left = arch.filter((_, k) => !off[k]).map((x: Lamp) => x.char).join(''), w = WORDS.find((x) => x === left);
    if (w) { await this.show(w); } else if (!left) { await ctx.wait(0.5); await this.all(); }
    this.busy = false;
  }
  private async show(w: Word): Promise<void> {
    const { m } = this, { ctx } = m, p = this.shadow.get(w)!, base = p.position.y; this.down = w;
    await m.spell(this.opening.arch.filter((_, k) => !this.off[k]), { step: 0.26, gain: 1 }); await ctx.wait(0.2); void this.opening.pull(true, 0.7); await ctx.wait(0.45);
    p.visible = true; audio.sfx(w === 'クリ' ? 'fire' : 'pon', { gain: 0.6 }); await ctx.tween(0.55, (k) => { const q = ease.back(k); p.scale.set(1 + 0.12 * (1 - q), Math.max(0.02, q), 1); });
    audio.sfx(w === 'クマ' ? 'snore' : w === 'リス' ? 'foxhop' : 'crack', w === 'クマ' ? { pitch: -7, gain: 0.9 } : { gain: 0.7 }); audio.cue('secret'); void this.voice.say({ text: `${w}！`, words: [] }, { now: true, hold: 1.4 }); // the picture says what it means
    await ctx.tween(2.6, (k) => { p.rotation.z = Math.sin(k * (w === 'リス' ? 34 : 20)) * 0.035 * (1 - k); p.position.y = base + Math.abs(Math.sin(k * (w === 'リス' ? 17 : 10))) * 0.10 * (1 - k); }, ease.linear); p.rotation.z = 0; p.position.y = base;
  }
  /** The screens roll up; the lamps stay as she left them. */
  private async away(): Promise<void> { const p = this.shadow.get(this.down!)!; this.down = null; void this.m.ctx.tween(0.3, (k) => { p.scale.y = Math.max(0.02, 1 - k); }).then(() => { p.visible = false; }); await this.opening.pull(false, 0.7); }
  /** All dark: after a breath they come back by themselves. */
  private async all(): Promise<void> { const arch = this.opening.arch; this.off.fill(false); await this.m.spell(arch, { step: 0.12 }); }
}
