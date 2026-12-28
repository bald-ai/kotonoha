/**
 * Long ways. For anything more than a few steps away she runs, and when a key is held down she gets faster: nobody watches her walk for eleven seconds to do what he has already clicked
 * (I-4 had this first). One line in build() of a place:
 *
 *   legs(ctx)                       farther than 5 m: 4.3 m/s instead of 2.3
 *   legs(ctx, { far: 4, run: 5, when: () => !carrying })
 *
 * Whoever sends her somewhere with a speed of his own ({ speed }) or in a straight line ({ free }) has the last word. Nothing of it is saved, and nothing is left when the place is over.
 */
import { Vector3 } from 'three';
import type { Courier } from '../chars';
import { spotOf } from '../core/actor';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';

const goal = new Vector3();
export function legs(ctx: SceneCtx, o: { far?: number; run?: number; when?: () => boolean } = {}): void {
  const her = ctx.player as Courier, own = her as { walkTo?: Courier['walkTo'] }, walk = her.walkTo.bind(her), far = o.far ?? 5, run = o.run ?? 4.3, may = (): boolean => !o.when || o.when(); let fast = false, held = 0, keyed = false, v0 = her.speed;
  her.walkTo = (to, w = {}) => { spotOf(to, her.pos.y, goal); fast = w.speed === undefined && !w.free && may() && goal.distanceTo(her.pos) + 2 * Math.abs(goal.y - her.pos.y) > far; return walk(to, fast ? { ...w, speed: Math.max(run, her.speed) } : w); };
  ctx.onUpdate((dt) => {
    const a = ctx.app.input.axis, on = !ctx.app.input.locked && (a.x !== 0 || a.y !== 0) && may(); held = on ? Math.min(1.6, held + dt) : 0;
    if (held > 0.6) { if (!keyed) { keyed = true; v0 = her.speed; } her.speed = v0 + (run - 2.5) * ease.soft(held - 0.6); } else if (keyed) { keyed = false; her.speed = v0; }
    her.running = (fast && her.walking) || held > 1.1;
  });
  ctx.own({ dispose: () => { delete own.walkTo; if (keyed) her.speed = v0; her.running = false; } });
}
