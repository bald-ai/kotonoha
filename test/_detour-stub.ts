/** A detour that nobody has built yet, for testing the forks, the map and the tools: a floor, the way on and the way back. tools/dry.mjs --stubs puts one in for every detour without a scene file. */
import { MOODS } from '../src/core/mood';
import { defineScene, type SceneDef } from '../src/core/scene';
import { stage } from '../src/game';

export const stub = (id: string): SceneDef => defineScene({
  id, mood: MOODS.autumnDay, shots: { main: { look: [0, 1, 0], yaw: 0, pitch: 20, frame: [12, 6.8] } }, spawns: { in: { at: [0, 0, 3], yaw: 180 } },
  build(ctx) {
    const g = stage(ctx), m = ctx.geo(1); m.box(14, 0.2, 9, { color: '#c9b27c', kind: 'ground' }).move(0, -0.2, 0); ctx.add(m); ctx.nav.area([[-6.5, 4], [6.5, 4], [6.5, -4], [-6.5, -4]], 0);
    ctx.interact({ id: 'on', at: [4, 0.6, 0], label: 'On', use: () => { g.mark('done'); return g.next(); } }); ctx.interact({ id: 'back', at: [-4, 0.6, 0], label: 'Back', use: () => g.turnBack() });
    ctx.interact({ id: 'thing', at: [0, 0.6, 0], use: () => { g.take({ id: `${id}-thing`, pic: 'soup', label: 'something hot', here: true }); } });
  },
});
