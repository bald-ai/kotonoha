/**
 * III-D: the word on the wire. Above the station, from pole to pole, hangs the whole train once more, as one string of lamps against the sky: the signs that
 * two cars share are gold. When she points at a car, its word hangs behind the end of the string, faintly, so that she can compare before she sends it.
 */
import type { Lamp, LampLetters } from '../game/lamps';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { GOLD } from './a3d.car';
import { C, P } from './a3d.plan';
import { reads, type CarId, type Loose } from './a3d.rule';
import { wireY } from './a3d.yard';

const N = 22, GHOST = 4, HUE = '#ffe6b0', W = P.wire;
export class Wire {
  private readonly lamps: Lamp[] = []; private readonly ghosts: Lamp[] = []; private readonly joints = new Set<number>(); private len = 0; private seen = '';
  constructor(readonly ctx: SceneCtx, readonly letters: LampLetters) {
    for (let i = 0; i < N + GHOST; i++) { const x = W.x0 + i * W.step + (i >= N ? 0.3 : 0), l = letters.add('ラ', { at: [x, wireY(x), W.z + 0.2], size: W.size, word: C.ground, color: HUE, lit: 0, tag: 'wire' }); l.grow = 0; l.touch(); (i < N ? this.lamps : this.ghosts).push(l); }
  }
  /** Where the last letter hangs. */ get end(): Lamp { return this.lamps[Math.max(0, this.len - 1)]; }
  /** How many signs hang there. */ get length(): number { return this.len; }
  /** The train has changed. */
  set(train: readonly CarId[], plug: Loose | '', live = true): void {
    this.ghost(null); let w = ''; const joints: number[] = []; for (const c of train) { const r = reads(c, plug); if (w) { joints.push([...w].length - 1); w += [...r].slice(1).join(''); } else w = r; } const cs = [...w], from = live ? this.len : cs.length; this.len = cs.length; this.joints.clear(); for (const j of joints) this.joints.add(j); if (w === this.seen && live) return; this.seen = w;
    this.lamps.forEach((l, i) => { const on = i < cs.length; if (on) { this.letters.setChar(l, cs[i]); l.ink = 1; l.color(this.joints.has(i) ? GOLD : HUE); } l.lit = on ? 1 : 0; l.size = W.size * (this.joints.has(i) ? 1.14 : 1); if (!on || i < from) l.grow = on ? 1 : 0; l.touch(); });
    if (!live) return; for (let i = from; i < cs.length; i++) { const l = this.lamps[i]; l.grow = 0.01; void this.ctx.wait((i - from) * 0.13 + 0.25).then(() => this.ctx.tween(0.4, (k) => { if (i < this.len) { l.grow = Math.max(0.01, k); l.touch(); } }, ease.back)); }
  }
  /** The word she points at, behind the end of the string. */
  ghost(word: string | null): void {
    const cs = word ? [...word] : [], n = this.len; this.ghosts.forEach((l, i) => { const on = i < cs.length && n + i < N + 3; if (on) { const x = W.x0 + (n + i) * W.step + 0.34; l.at(x, wireY(x), W.z + 0.2); this.letters.setChar(l, cs[i]); l.lit = i ? 0.10 : 0.34; l.size = W.size * 0.92; } if (l.grow !== (on ? 1 : 0) || on) { l.grow = on ? 1 : 0; l.touch(); } });
  }
  /** The two that want to be compared, in one rhythm: k = 0..1. */
  pulse(k: number): void { const a = this.end, b = this.ghosts[0]; a.size = W.size * (this.joints.has(this.len - 1) ? 1.14 : 1) * (1 + 0.16 * k); a.touch(); if (b.grow > 0) { b.lit = 0.25 + 0.5 * k; b.size = W.size * (0.92 + 0.16 * k); b.touch(); } }
  /** One letter after the other, each with its own light. */
  wave(i: number, k: number): void { const l = this.lamps[i]; if (!l || i >= this.len) return; l.lit = 1 + k * 0.7; l.size = W.size * (this.joints.has(i) ? 1.14 : 1) * (1 + 0.35 * k); l.touch(); }
  hide(): void { this.ghost(null); for (const l of this.lamps) if (l.grow) l.hide(); this.len = 0; this.seen = ''; }
}
