/**
 * III-2: the empty places. Over every dark shop of the lower street hangs a frame of dashes, as large as a sign (all four alike: how long the right one is it does not say); in front of every
 * dark shop of the upper street stands one, as large as a parcel; in the hole of the sign that has lost a lamp (one at a time: first the little house, then the gate) there is a ring. With the
 * right kind of thing in her hands they turn golden and breathe: there it can go. Everywhere else in the game an empty place is a leaf made of dashes; in this street nobody hangs leaves.
 */
import type { Mesh } from 'three';
import { Geo, type V3 } from '../kit/geo';
import type { Held, Town } from './a3s2.crew';

/** A rectangle of dashes, or a ring of them (h = 0), middle in 0, seen from the front. */
function dashes(id: number, w: number, h: number, color: string, thick: number): Geo {
  const g = new Geo(id), side = (a: [number, number], b: [number, number]): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / 0.24)), at = (k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0]; for (let i = 0; i < n; i++) g.rod(at((i + 0.2) / n), at((i + 0.8) / n), thick, { color, kind: 'paper', sides: 4, line: 'thin' }); };
  g.paint({ word: 63 }); const x = w / 2, y = h / 2; if (!h) { const n = 10, p = (k: number): V3 => [x * Math.sin((k / n) * Math.PI * 2), x * Math.cos((k / n) * Math.PI * 2), 0]; for (let i = 0; i < n; i++) g.tube([p(i + 0.2), p(i + 0.5), p(i + 0.8)], thick, { color, kind: 'paper', sides: 4, line: 'thin' }); return g; } side([-x, y], [x, y]); side([x, y], [x, -y]); side([x, -y], [-x, -y]); side([-x, -y], [-x, y]); return g;
}

export class Places {
  private readonly list: { quiet: Mesh; calls: Mesh; empty: () => boolean }[] = []; private k = 0;
  private readonly baked: [ReturnType<Geo['bake']>, ReturnType<Geo['bake']>];
  /** `kind`: what she must have in her hands for them to call. */
  constructor(private readonly t: Town, private readonly kind: Held['kind'], id: number, w: number, h: number) { this.baked = [dashes(id, w, h, '#c9d3e4', 0.014).bake(), dashes(id + 1, w, h, '#ffd277', 0.024).bake()]; t.ctx.onUpdate((dt) => this.update(dt)); }
  add(at: V3, empty: () => boolean, yaw = 0): void { const [quiet, calls] = this.baked.map((b) => { const m = this.t.ctx.prop(b, { shadow: false }); m.position.set(at[0], at[1], at[2]); m.rotation.y = yaw; m.visible = false; return m; }); this.list.push({ quiet, calls, empty }); }
  private update(dt: number): void {
    const { t } = this, up = !t.busy && t.hand?.kind === this.kind; this.k = up ? this.k + dt : 0; const s = 1 + 0.03 * Math.sin(this.k * 4.4);
    for (const p of this.list) { const e = p.empty(); p.quiet.visible = e && !up; p.calls.visible = e && up; if (p.calls.visible) p.calls.scale.setScalar(s); }
  }
}
