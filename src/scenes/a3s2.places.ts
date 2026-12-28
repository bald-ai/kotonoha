/**
 * III-2: the empty places. The same golden leaf-shaped place that waits everywhere in the game hangs over every dark shop of the lower street (a sign is missing) and in every dark window of the
 * upper one (a thing is missing). In the sign that has lost a lamp there is a ring of dashes, one at a time: first the little house, then the gate. With the right kind of thing in her hands
 * they call: there it can go. Which shop is the right one they do not say.
 */
import type { Mesh } from 'three';
import { EMPTY, type Sheet } from '../game/sheets';
import { Geo, type V3 } from '../kit/geo';
import type { Held, Town } from './a3s2.crew';

export class Places {
  private readonly list: { s: Sheet; empty: () => boolean; on: boolean }[] = [];
  /** `kind`: what she must have in her hands for them to call. `size`: height in metres. */
  constructor(private readonly t: Town, private readonly kind: Held['kind'], private readonly size: number) { t.ctx.onUpdate(() => this.update()); }
  add(at: V3, empty: () => boolean): void { const s = this.t.g.sheets.add({ at: [at[0], at[1] + this.size * 0.5, at[2]], shape: EMPTY, glyph: '', size: this.size }); s.grow = 0; s.touch(); this.list.push({ s, empty, on: false }); }
  private update(): void {
    const { t } = this, up = !t.busy && t.hand?.kind === this.kind; let any = false;
    for (const p of this.list) { const e = p.empty(); if (e !== p.on) { p.on = e; if (t.ctx.time < 0.5) { p.s.grow = e ? 1 : 0; p.s.touch(); } else void p.s.growTo(e ? 1 : 0, 0.3); } p.s.beckon(e && up); any ||= e && up; }
    if (any) t.ctx.app.lens.wide(0.4); // she has it in her hands: the picture steps back, so that every place where it could go is in it
  }
}

/** A ring of dashes in the hole of a sign: pale, and golden while she has a lamp. */
export class Hole {
  private readonly m: Mesh[]; private k = 0;
  constructor(private readonly t: Town, id: number, at: V3, yaw: number, r: number, private readonly empty: () => boolean) {
    this.m = ([['#dfe6f2', 0.013], ['#ffcf62', 0.03]] as const).map(([color, thick], j) => {
      const g = new Geo(id + j), n = 9, p = (k: number): V3 => [r * Math.sin((k / n) * Math.PI * 2), r * Math.cos((k / n) * Math.PI * 2), 0]; g.paint({ word: 63 }); for (let i = 0; i < n; i++) g.tube([p(i + 0.18), p(i + 0.5), p(i + 0.82)], thick, { color, kind: 'paper', sides: 5, line: 'thin' });
      const m = t.ctx.prop(g, { shadow: false }); m.position.set(at[0], at[1], at[2]); m.rotation.y = yaw; m.visible = false; m.name = j ? 'gold' : ''; return m;
    }); t.ctx.onUpdate((dt) => this.update(dt));
  }
  private update(dt: number): void { const { t } = this, e = this.empty(), up = e && !t.busy && t.hand?.kind === 'lamp'; this.k = up ? this.k + dt : 0; this.m[0].visible = e && !up; this.m[1].visible = up; if (up) this.m[1].scale.setScalar(1.04 + 0.07 * Math.sin(this.k * 4.4)); }
}
