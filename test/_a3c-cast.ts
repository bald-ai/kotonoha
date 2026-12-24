/** Everybody and everything of a3c for tools/pose.mjs: node tools/pose.mjs "lost:upright;flat:rug" --cast test/_a3c-cast.ts   ·   things: "trumpet:one" */
import { Mesh } from 'three';
import { Performer } from '../src/chars/perform';
import { CAST as OLD, U } from '../src/chars/cast';
import { Rig } from '../src/core/puppet';
import { Geo } from '../src/kit/geo';
import { CupCat, FlatCat, LostCat } from '../src/scenes/a3c.cat';
import { CountedBeru } from '../src/scenes/a3c.play';
import { Rabbit } from '../src/scenes/a3c.rabbit';
import { GlassCat } from '../src/scenes/a3c.small';
import { MODELS } from '../src/scenes/a3c.things';
import { formOf } from '../src/scenes/a3c.count';
import { add } from '../src/scenes/a3c.shapes';
import type { V3 } from '../src/kit/geo';
export { U };
const ctx = { own: (x: unknown) => x, prop: () => new Mesh() } as never, RIG = new Rig([['all', null, [0, 0, 0]]]);
class Thing extends Performer<'all', 'one'> {
  constructor(id: string, w: number) { const g = new Geo(3).paint({ word: w, joint: 0 }); g.group(() => MODELS[id](g), { joint: 0 }); super(id, RIG, g.bake(), 'one'); }
  protected readonly clips = { one: { d: 0, f: () => { /* it stands there */ } } } as never;
  protected legs(): void { /* none */ } protected face(): void { /* none */ }
}
/** A thing as it is counted, the shader of a3c.shapes.ts once more in slow: "trumpet-hon:one". */
const NAMES: Record<string, string> = { mai: '枚', hon: '本', wa: '羽', hai: '杯', hiki: '匹', nin: '人', dai: '台', satsu: '冊', soku: '足', tou: '頭' };
class Counted extends Performer<'all', 'one'> {
  constructor(id: string, stamp: string, w: number) {
    const g = new Geo(3), { w: wide, h: high } = add(g, id, 0, w), f = formOf(stamp), K = g.bon.slice(), P0 = g.pos.slice(0, g.nv * 3), n = g.nv; g.boned = true;
    const T = 0.4, turn = (x: number, y: number, a: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)], cl = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));
    const S = f.size, raise = f.legs * 0.27 * S + f.wings * 0.2 + f.wheels * 0.088 * S + f.twin * 0.30 * S;
    for (let v = 0; v < n; v++) {
      const k = K[v * 4 + 1], piv: V3 = k ? [g.uvs[v * 2], g.uvs[v * 2 + 1], K[v * 4 + 3] * 0.004 - 0.5] : [0, 0, 0]; let x = P0[v * 3] - piv[0], y = P0[v * 3 + 1] - piv[1], z = P0[v * 3 + 2] - piv[2]; const m = (q: number): void => { x *= q; y *= q; z *= q; };
      if (k === 0) { if (high > wide * 1.05) { y += f.long * 1.25 * cl((y - high * 0.42) / 0.07 + 0.5, 0, 1); const q = y / (high + f.long * 1.25); x += f.long * 0.1 * q * q; } else x += f.long * 0.95 * cl(x / 0.075, -1, 1); const q = f.flat; z = z * (1 - q) + (z * 0.035 + 0.035 * Math.sin(x * 7 + T) - y * 0.12) * q; x *= 1 + 0.16 * q; y *= 1 + 0.04 * q; const r = Math.hypot(x, z), t = 0.165 * Math.tanh(r / 0.165) / Math.max(r, 1e-3); x *= 1 + (t - 1) * f.cup; z *= 1 + (t - 1) * f.cup; y = y * (1 - f.cup) + (Math.max(0.1, 0.5 - high * 0.74) + y * 0.74) * f.cup; const a = f.book * 0.62; z += Math.abs(x) * Math.sin(a) * 1.1; x *= Math.cos(a) + f.book * 0.12; }
      else if (k <= 2) { const s = k === 1 ? 1 : -1; [x, y] = turn(x, y, s * 0.35); m(f.wings); } else if (k === 3 || k === 10) m(f.paws); else if (k <= 5) { const s = k === 4 ? 1 : -1, b = 0.8 * s; [y, z] = turn(y, z, b * 0.42); m(f.legs); } else if (k === 6) m(f.legs); else if (k === 7) m(f.cup); else if (k === 8) m(f.wheels); else if (k === 11) m(f.twin); else { const a = f.book * 0.62; z += Math.abs(x) * Math.sin(a) * 1.1 + 0.02; x *= Math.cos(a); m(f.book); }
      g.pos[v * 3] = (x + piv[0]) * S; g.pos[v * 3 + 1] = (y + piv[1]) * S + raise; g.pos[v * 3 + 2] = (z + piv[2]) * S; K[v * 4] = K[v * 4 + 1] = K[v * 4 + 2] = 0;
    }
    if (f.twin) { const side = S * (0.10 + 0.5 * Math.min(wide, 1.3)), g2 = new Geo(4); g2.merge(g); for (let v = 0; v < n; v++) g.pos[v * 3] -= side; for (let v = 0; v < n; v++) { g2.pos[v * 3] += side; g2.pos[v * 3 + 1] += 0.14; } g.merge(g2); } g.bon.fill(0); super(id, RIG, g.bake(), 'one');
  }
  protected readonly clips = { one: { d: 0, f: () => { /* it stands there */ } } } as never;
  protected legs(): void { /* none */ } protected face(): void { /* none */ }
}
const make = (w: number, long = 0): LostCat => { const c = new LostCat(ctx, { word: w }); if (long) { c.snapLong(long); c.pose('longst'); } return c; };
export const CAST: Record<string, { make: (w: number) => never; h: number; tris: number }> = {
  ...(OLD as never as Record<string, { make: (w: number) => never; h: number; tris: number }>),
  lost: { make: (w) => make(w) as never, h: 0.8, tris: 4600 }, long: { make: (w) => make(w, 2.4) as never, h: 1.4, tris: 4600 }, flat: { make: (word) => new FlatCat({ word }) as never, h: 0.9, tris: 4000 }, cup: { make: (word) => new CupCat({ word }) as never, h: 0.7, tris: 3600 },
  bunny: { make: (word) => new Rabbit({ word }) as never, h: 1.15, tris: 4200 }, glass: { make: (w) => new GlassCat(w) as never, h: 0.6, tris: 2000 }, cberu: { make: (word) => new CountedBeru({ word }) as never, h: 1.55, tris: 9000 },
  ...Object.fromEntries(Object.keys(MODELS).map((id) => [id, { make: (w: number) => new Thing(id, w) as never, h: 0.78, tris: 900 }])),
  ...Object.fromEntries(Object.keys(MODELS).flatMap((id) => Object.entries(NAMES).map(([n, sign]) => [`${id}-${n}`, { make: (w: number) => new Counted(id, sign, w) as never, h: n === "hon" || n === "tou" ? 2.2 : 1.0, tris: 900 }]))),
};
