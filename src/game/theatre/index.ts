/** The Paper Theatre: everything on, over and in front of the stage. The scene (src/scenes/a2s3.ts) tells the story with it. */
import type { SceneCtx } from '../../core/scene';
import { Vector3 } from 'three';
import { beams } from './beam';
import { buildBox, FLOOR, type Box } from './box';
import { ACTORS, type ActorId } from './cast';
import { stageLit } from './light';
import { bitten, sketched } from './moon';
import { Show, type Outside } from './show';

/** Channel of the stage lights: not a word, only a switch. */
export const LAMPS = 50;

export class Theatre {
  readonly box: Box;
  readonly show: Show;
  constructor(readonly ctx: SceneCtx, o: { word: number; words: Partial<Record<ActorId, number>>; out?: Outside }) {
    this.box = buildBox(ctx, o.word);
    const late: { show?: Show } = {};
    this.show = late.show = new Show({
      base: { x: 0, y: FLOOR, z: 0 }, word: (id) => o.words[id] ?? 63, ...(o.out ? { out: o.out } : {}),
      material: (id) => (id === 'sketch' ? stageLit(sketched(clip)) : id === 'tsuki' ? stageLit(bitten(bites())) : stageLit()),
      onCut: (c) => { ctx.scene.add(c.puppet.mesh); },
    });
    const clip = this.show.drawing.clip, bites = () => this.show.biting;
    for (const p of [...this.show.wardrobe.sheets, this.show.air.puppet]) ctx.scene.add(p.mesh);
    beams(ctx, this.show.tags, new Vector3(0, FLOOR, 0));
    ctx.onUpdate((dt) => { this.show.update(dt); });
    // the lights of the house: one channel for the stage, so that they can go out together
    for (const x of [-3.2, 0, 3.2]) ctx.light([x, FLOOR + 0.25, 0.1], { r: 1.7, word: LAMPS });
    ctx.light([0, 5.1, -1.3], { r: 3.2, word: LAMPS }); ctx.light([-6.7, 3.6, 1.4], { r: 1.5, word: LAMPS }); ctx.light([0, 7.5, 2.3], { r: 1.3, word: LAMPS });
  }
  /** Cut out the whole company. Between two of them a frame may pass. */
  async company(ids: readonly ActorId[] = ACTORS): Promise<void> { for (const id of ids) { this.show.make(id); await this.ctx.breathe(); this.show.make(id, 1); this.show.makeSketch(id); await this.ctx.breathe(); } }
}
export { Show } from './show';
export { planOf } from './plan';
export { ACTS, shrugOf } from './acts';
export * from './box';
