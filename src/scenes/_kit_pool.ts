/**
 * POOL GALLERY: the paper things of the Echo Pools on a page. Not part of the game.
 *   #scene=kit_pool&items=cat,dog&open=0.4&yaw=40        pictures: node src/game/pool/demo/sheet.mjs cat,dog
 */
import { MOODS } from '../core/mood';
import { params } from '../core/params';
import { defineScene } from '../core/scene';
import { hasModel, MODELS, type ModelId } from '../game/pool/models';
import { Thing } from '../game/pool/thing';

const names = (params.get('items') ?? '').split(',').filter(hasModel), list = names.length ? names : (Object.keys(MODELS) as ModelId[]), cols = Number(params.get('cols') ?? Math.ceil(Math.sqrt(list.length * 1.7))), rows = Math.ceil(list.length / cols), S = Number(params.get('cell') ?? 1.2), H = Number(params.get('row') ?? 0.95);

export default defineScene({
  id: 'kit_pool', title: 'Pool gallery', words: ['て'],
  mood: { ...(params.has('night') ? MOODS.moonNight : MOODS.day), leaves: 0, fogNear: 80, fogFar: 300 },
  shots: { main: { look: [0, (rows - 1) * H / 2 + 0.36, 0], yaw: 0, pitch: Number(params.get('pitch') ?? 14), frame: [cols * S, Math.max(rows * H, 1.0)], parallax: 0 } },
  spawns: { start: { at: [60, 0, 60] } },
  async build(ctx) {
    const g = ctx.geo(1); for (let r = 0; r < rows; r++) g.box(cols * S, 0.03, 0.9, { color: '#d9ccb0', kind: 'wood', word: ctx.ch('て'), line: 'thin' }).move(0, r * H - 0.03, 0); ctx.add(g);
    ctx.nav.area([[58, 58], [62, 58], [62, 62], [58, 62]], 0);
    const all: Thing[] = [];
    list.forEach((n, i) => {
      const m = MODELS[n], t = new Thing(m), c = i % cols, r = rows - 1 - Math.floor(i / cols);
      t.unfolded = Number(params.get('open') ?? 1); t.fx.uFx.value.x = Number(params.get('soak') ?? 1);
      ctx.actor(t, [(c - (cols - 1) / 2) * S, r * H, 0], params.get('yaw') ? (Number(params.get('yaw')) * Math.PI) / 180 : (m.pose ?? 0));
      t.nav = null; all.push(t);
    });
    await ctx.breathe();
    (window as unknown as { THINGS: Thing[] }).THINGS = all;
  },
});
