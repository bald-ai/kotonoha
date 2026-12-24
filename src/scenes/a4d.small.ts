/**
 * IV-D: everything that answers when one touches it, for nothing. Four tins of tea with a season in each, a lamp, a flag, a hare that must not look down.
 */
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { fx as magic } from '../fx';
import type { Stage } from '../game';
import type { V3 } from '../kit/geo';
import { HOUSE } from './a4d.plan';
import { ICE, inHouse, LAMP, TINS, type Place } from './a4d.place';
import type { State } from './a4d.rules';
import type { Verbs } from './a4d.verbs';

const SEASONS = ['春', '夏', '秋', '冬'] as const, tin = (i: number): V3 => inHouse(TINS.x + i * TINS.dx, HOUSE.floor + TINS.y + 0.55, -HOUSE.d / 2 + 0.55);
/** The lid of one tin hops, and out comes what is in it. */
function season(i: number, delay = 0): void {
  const at = tin(i); audio.sfx('cork', { gain: 0.5, pan: -0.5, pitch: i * 2, delay });
  if (i === 0) magic.petals(at, { n: 12, size: 0.6, floor: HOUSE.floor, delay }); else if (i === 3) { magic.dust(at, 'snow', { n: 9, size: 0.26, delay }); magic.sparkle(at, { size: 0.5, n: 4, quiet: true, color: '#7fb4d6', delay }); } else magic.leaves(at, { n: 11, size: 0.55, floor: HOUSE.floor, green: i === 1, quiet: true, delay });
}
/** What the signs do when one clicks them. */
export function touched(g: Stage): (id: string) => void {
  const open = new Set<string>();
  return (id) => {
    const i = SEASONS.findIndex((s) => id === `tin.${s}`);
    if (i >= 0) { season(i); open.add(id); if (open.size === 4) { open.clear(); open.add('done'); void g.ctx.wait(0.9).then(() => { if (g.ctx.gone) return; for (let k = 0; k < 4; k++) season(k, k * 0.14); audio.cue('secret'); void g.tell('d4.tins'); }); } return; }
    if (id === 'cha') { const p = inHouse(LAMP[0], LAMP[1] - 0.4, LAMP[2] + 0.2); audio.sfx('rin', { gain: 0.5, pan: -0.3 }); magic.sparkle(p, { size: 0.45, n: 6, quiet: true, color: '#e9a441' }); }
    else if (id === 'koori') { const p = inHouse(ICE[0], ICE[1], ICE[2] + 0.2); audio.sfx('freeze', { gain: 0.45, pan: -0.7, pitch: 5 }); magic.sparkle(p, { size: 0.6, n: 7, quiet: true, color: '#7fb4d6' }); }
    else if (id === 'yunomi') { for (let k = 0; k < 3; k++) audio.sfx('glass', { gain: 0.35, pan: -0.5, pitch: k * 3, delay: k * 0.09 }); }
  };
}
export function small(ctx: SceneCtx, g: Stage, p: Place, verbs: Verbs, s: State): void {
  ctx.interact({ id: 'hare', at: { position: p.hare.position }, lift: 0.35, r: 0.5, remote: true, quiet: true, priority: -0.1, when: () => s.how.ochi !== 'done', use: () => { audio.sfx('boing', { gain: 0.35, pitch: 4, pan: 0.4 }); verbs.fright = 1; if (s.how.ochi === 'held') void g.tell('d4.hare'); } });
  ctx.interact({ id: 'bird', at: { position: p.bird.position }, lift: 0, r: 0.4, remote: true, quiet: true, priority: -0.1, when: () => p.bird.visible, use: () => { audio.sfx('flutter', { gain: 0.35, pan: -0.4, pitch: 5 }); void g.tell('d4.bird'); } });
  ctx.interact({ id: 'nest', at: { position: p.nest.position }, lift: 0.1, r: 0.34, remote: true, quiet: true, priority: -0.05, when: () => p.nest.visible, use: () => { const n = p.nest.position; for (let k = 0; k < 3; k++) { audio.sfx('say', { who: 'river', gain: 0.3, pan: -0.5, pitch: 17 + ((k * 5) % 4), delay: k * 0.11 }); magic.note([n.x - 0.15 + k * 0.15, n.y + 0.3, n.z + 0.1], k * 2, { size: 0.10, quiet: true, delay: k * 0.11 }); } } });
}
