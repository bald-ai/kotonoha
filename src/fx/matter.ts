/**
 * A word on any thing. She may call everything in the picture by any word she knows, not only what is a riddle: the thing does its best for two seconds
 * (the joke of the word, src/fx/gags), and what it is made of has something to say as well: fire on a lamp, water on a fire, the moon on a pond, a tree on
 * old wood. It never solves anything, it says never "wrong", and nothing of it is saved. The ground is left out: a click there puts the leaf away.
 */
import { Vector3 } from 'three';
import { audio, type Sfx } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { strike } from '../core/sight';
import { KIND, type Kind, type V3 } from '../kit/geo';
import type { Magic } from './magic';

const NAME = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [v, k])) as Record<number, Kind>, o = new Vector3(), d = new Vector3();
export interface Thing { readonly at: V3; readonly size: number; readonly kind: Kind }
/** What lies under this point of the picture, if one can call it by a word. */
export function under(ctx: SceneCtx, x: number, y: number): Thing | null {
  ctx.cam.ray(x, y, o, d); const h = strike(ctx, o, d); if (!h) return null; const kind = NAME[h.kind] ?? 'matte'; if (kind === 'ground' || kind === 'sky') return null;
  const px = ctx.cam.pixelsPerMetre(h.x, h.y, h.z); if (px < 11) return null; /* the far mountains only look on */ return { at: [h.x, h.y, h.z], size: Math.min(3.2, Math.max(0.35, 62 / Math.max(1, px))), kind };
}

type Say = (fx: Magic, at: V3, s: number, ctx: SceneCtx) => void;
const sfx = (name: Sfx, gain = 0.5, pitch = 0, delay = 0): void => { audio.sfx(name, { gain, pitch, delay }); };
/** Steam: fire and water have met. */
const hiss: Say = (fx, at, s) => { sfx('snuff', 0.7, 3); fx.puff([at[0], at[1] + s * 0.4, at[2]], { size: s * 1.2, up: 1 }); };
const burn: Say = (fx, at, s) => { sfx('fire', 0.5); fx.smoke([at[0], at[1] + s * 0.5, at[2]], { size: s, n: 4 }); fx.sparkle(at, { size: s, n: 5, quiet: true }); };
const flare: Say = (fx, at, s) => { sfx('light', 0.8, 4); fx.sparkle(at, { size: s * 1.6, n: 12, quiet: true }); fx.rays(at, { size: s * 0.9, n: 9, quiet: true }); };
const rings: Say = (fx, at, s) => { sfx('plip', 0.6); for (let i = 0; i < 3; i++) fx.ring([at[0], at[1] + 0.01, at[2]], { size: s * (0.7 + i * 0.6), n: 1, quiet: true }); };
const thaw: Say = (fx, at, s) => { sfx('melt', 0.6); for (let i = 0; i < 4; i++) fx.drip([at[0] + (i - 1.5) * s * 0.25, at[1], at[2]], { size: 0.05 + s * 0.03 }); };
const sprout: Say = (fx, at, s) => { sfx('creak', 0.4, 5); sfx('leaves', 0.4, 4, 0.2); fx.leaves([at[0], at[1] + s * 0.4, at[2]], { n: 7, size: s * 0.8, green: true, quiet: true }); };
/** Words that mean something to a material. */
const MEET: Readonly<Record<string, Partial<Record<Kind, Say>>>> = {
  火: { emissive: flare, water: hiss, waterfall: hiss, snow: thaw, wood: burn, straw: burn, paper: burn, foliage: burn, glass: flare }, 炎: { emissive: flare, water: hiss, snow: thaw, wood: burn, straw: burn, foliage: burn },
  水: { emissive: hiss, water: rings, foliage: sprout, wood: thaw, stone: thaw, rock: thaw, roof: thaw }, 雨: { emissive: hiss, water: rings, foliage: sprout, roof: thaw, stone: thaw, rock: thaw },
  日: { snow: thaw, water: (fx, at, s) => { rings(fx, at, s, null as never); fx.sparkle(at, { size: s * 1.5, n: 10, quiet: true }); }, foliage: sprout, glass: flare }, 明: { emissive: flare, glass: flare, water: (fx, at, s) => { fx.sparkle(at, { size: s * 1.5, n: 10, quiet: true }); } },
  月: { water: (fx, at, s) => { rings(fx, at, s * 1.3, null as never); sfx('chime', 0.4, 7); fx.sparkle(at, { size: s, n: 6, quiet: true }); } },
  木: { wood: sprout, straw: sprout, foliage: sprout }, 林: { wood: sprout, foliage: sprout }, 森: { wood: sprout, foliage: sprout, roof: sprout },
  花: { foliage: (fx, at, s) => { sfx('sparkle', 0.4, 5); fx.petals([at[0], at[1] + s * 0.4, at[2]], { n: 14, size: s, quiet: true }); }, wood: (fx, at, s) => { fx.petals([at[0], at[1] + s * 0.4, at[2]], { n: 9, size: s * 0.8, quiet: true }); }, water: (fx, at, s) => { rings(fx, at, s, null as never); fx.petals([at[0], at[1] + s * 0.5, at[2]], { n: 8, size: s * 0.8, quiet: true }); } },
  雪: { foliage: (fx, at, s) => { sfx('snowfall', 0.5); fx.dust([at[0], at[1] + s * 0.5, at[2]], 'snow', { size: s * 1.5, n: 9 }); }, roof: (fx, at, s) => { sfx('snowfall', 0.6); fx.dust(at, 'snow', { size: s * 1.8, n: 10 }); }, emissive: hiss, water: rings },
  石: { water: (fx, at, s) => { sfx('splash', 0.7, -3); fx.splash(at, { size: s * 1.4 }); }, glass: (fx, at, s) => { sfx('glass', 0.7); fx.sparkle(at, { size: s, n: 6, quiet: true }); } }, 岩: { water: (fx, at, s) => { sfx('splash', 0.9, -7); fx.splash(at, { size: s * 2.2 }); } },
  鳥: { foliage: (fx, at, s) => { sfx('wings', 0.5); fx.feathers([at[0], at[1] + s * 0.4, at[2]], { n: 5, size: s * 0.7 }); }, roof: (fx, at, s) => { sfx('wings', 0.5); fx.feathers([at[0], at[1] + s * 0.4, at[2]], { n: 4, size: s * 0.7 }); } },
  金: { stone: (fx, at, s) => { sfx('coin', 0.5); fx.gold([at[0], at[1] + s * 0.3, at[2]], { n: 10, size: s * 0.7 }); }, rock: (fx, at, s) => { sfx('coin', 0.5); fx.gold([at[0], at[1] + s * 0.3, at[2]], { n: 10, size: s * 0.7 }); } },
};
/** What the thing is made of has met the word. Comes a moment after the joke has begun. */
export function meet(fx: Magic, sign: string, t: Thing, ctx: SceneCtx): void { const say = MEET[sign]?.[t.kind]; if (say) ctx.after(0.45, () => { if (!ctx.gone) say(fx, t.at, t.size, ctx); }); }
