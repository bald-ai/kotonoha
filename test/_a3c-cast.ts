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
export { U };
const ctx = { own: (x: unknown) => x, prop: () => new Mesh() } as never, RIG = new Rig([['all', null, [0, 0, 0]]]);
class Thing extends Performer<'all', 'one'> {
  constructor(id: string, w: number) { const g = new Geo(3).paint({ word: w, joint: 0 }); g.group(() => MODELS[id](g), { joint: 0 }); super(id, RIG, g.bake(), 'one'); }
  protected readonly clips = { one: { d: 0, f: () => { /* it stands there */ } } } as never;
  protected legs(): void { /* none */ } protected face(): void { /* none */ }
}
const make = (w: number, long = 0): LostCat => { const c = new LostCat(ctx, { word: w }); if (long) { c.snapLong(long); c.pose('longst'); } return c; };
export const CAST: Record<string, { make: (w: number) => never; h: number; tris: number }> = {
  ...(OLD as never as Record<string, { make: (w: number) => never; h: number; tris: number }>),
  lost: { make: (w) => make(w) as never, h: 0.8, tris: 4600 }, long: { make: (w) => make(w, 2.4) as never, h: 1.4, tris: 4600 }, flat: { make: (word) => new FlatCat({ word }) as never, h: 0.9, tris: 4000 }, cup: { make: (word) => new CupCat({ word }) as never, h: 0.7, tris: 3600 },
  rabbit: { make: (word) => new Rabbit({ word }) as never, h: 1.15, tris: 4200 }, glass: { make: (w) => new GlassCat(w) as never, h: 0.6, tris: 2000 }, cberu: { make: (word) => new CountedBeru({ word }) as never, h: 1.55, tris: 9000 },
  ...Object.fromEntries(Object.keys(MODELS).map((id) => [id, { make: (w: number) => new Thing(id, w) as never, h: 0.78, tris: 900 }])),
};
