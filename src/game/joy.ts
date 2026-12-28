/**
 * THE JOY OF A RIGHT LEAF, and the small no of a wrong one. It happens about three hundred times on the way up, so it is one thing, the same in every place, and never in her way: she can go on at once.
 *
 *   0.00 s   the leaf is in: it gives way a little and springs back (Sheet.land)
 *   0.28 s   yes: gold runs once round its edge and light through the paper (Sheet.gild); a soft ring of light goes out from it, a few flecks in the colour of the word fly up, the thing swells once,
 *            the picture breathes in by two per cent; and the colour of the thing sets out from the leaf itself (hang.ts, give)
 *   no:      it shakes its head, a crumb of paper falls, and on its way home it turns over once
 *
 * No draw call of its own (rings and flecks lie in the two lists of src/fx, one drawing each for the whole game). With "less movement": gold and colour, nothing else.
 */
import { Vector3 } from 'three';
import { fx } from '../fx';
import type { Col, V3 } from '../kit/geo';
import type { Stage } from './stage';

const GOLD = '#f2b743', last = new Vector3(0, -1e4, 0);
let when = -9;

/** size: how high the leaf is, in metres. color: of the word (game.tint). thing: what has got its word, and how big it is about. */
export function joy(stage: Stage, at: V3, o: { readonly size?: number; readonly color?: Col; readonly thing?: { readonly x: number; readonly y: number; readonly z: number }; readonly r?: number } = {}): void {
  const c = stage.ctx, a = c.app, cam = c.cam; if (c.gone || (a.time - when < 0.6 && Math.hypot(last.x - at[0], last.y - at[1], last.z - at[2]) < 1.5)) return; when = a.time; last.set(at[0], at[1], at[2]);
  if (!a.lens.on) return;
  // On the screen it is never smaller than one can enjoy: a leaf far away in a wide picture has its ring, too.
  const s = Math.max(o.size ?? 0.5, 46 / Math.max(1, cam.pixelsPerMetre(at[0], at[1], at[2])));
  fx?.halo(at, { size: s * 1.75 }); fx?.halo(at, { size: s * 2.5, delay: 0.10, gain: 0.5 });
  fx?.flecks(at, { size: s, n: 9, color: o.color ?? GOLD, floor: at[1] - s * 2.6 }); fx?.gold(at, { size: s * 0.8, n: 5, quiet: true, floor: at[1] - s * 2.6 });
  if (o.thing) a.touch.pop(o.thing, o.r ?? 1.4, cam);
  cam.breathe(1);
}
/** Not this one: a crumb of the paper falls. */
export function crumb(stage: Stage, at: V3, size: number): void { if (stage.ctx.app.lens.on) fx?.scraps([at[0], at[1] - size * 0.35, at[2]], { size: size * 0.32, n: 3, quiet: true, floor: at[1] - size * 3 }); }
