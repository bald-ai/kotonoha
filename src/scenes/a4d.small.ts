/**
 * IV-D: everything that answers when one touches it, for nothing. Four tins of tea with a season in each, a lamp, a flag, a hare that must not look down.
 */
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { fx as magic } from '../fx';
import type { Stage } from '../game';
import type { StrId } from '../game/strings';
import type { V3 } from '../kit/geo';
import { EXIT, HOUSE, PARASOL, SPRING, STONES, TABLE, TILL } from './a4d.plan';
import { TALL } from './a4d.air';
import { ICE, inHouse, LAMP, TINS } from './a4d.place';
import type { Play } from './a4d.play';
import { bridge } from './a4d.rules';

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
    if (id === 'cha') { const p = inHouse(LAMP[0], LAMP[1] - 0.4, LAMP[2] + 0.2); audio.sfx('rin', { gain: 0.5, pan: -0.3 }); magic.sparkle(p, { size: 0.7, n: 9, quiet: true, color: '#e9a441' }); magic.rays(p, { size: 0.42, n: 9, quiet: true }); }
    else if (id === 'koori') { const p = inHouse(ICE[0], ICE[1], ICE[2] + 0.2); audio.sfx('freeze', { gain: 0.45, pan: -0.7, pitch: 5 }); magic.sparkle(p, { size: 0.6, n: 7, quiet: true, color: '#7fb4d6' }); }
    else if (id === 'yunomi') { for (let k = 0; k < 3; k++) audio.sfx('glass', { gain: 0.35, pan: -0.5, pitch: k * 3, delay: k * 0.09 }); }
  };
}
/** One thing that answers. `line`: said once, the first time; after that it is only the sound and the gesture. */
interface Answer { id: string; at: V3 | { readonly position: { x: number; y: number; z: number } } | { readonly pos: { x: number; y: number; z: number } }; r: number; lift?: number; when?: () => boolean; line?: () => StrId | null; act: () => void; low?: number }
const PAN = (x: number): number => Math.max(-0.8, Math.min(0.8, (x - 1) / 11));
/** Everything that looks as if one could touch it. She looks at it, the fox looks at it, it makes its sound, and if there is a reason why nothing happens one hears it. */
export function small(ctx: SceneCtx, g: Stage, play: Play): void {
  const { p, verbs, s, guests } = play, sfx = (n: Parameters<typeof audio.sfx>[0], x: number, gain = 0.4, pitch = 0, delay = 0): void => { audio.sfx(n, { gain, pan: PAN(x), pitch, delay }); };
  let mine = 0; const F = HOUSE.floor, calm = (): boolean => !play.busy;
  const says = (a: Answer): void => {
    const q = 'position' in a.at ? a.at.position : 'pos' in a.at ? a.at.pos : null, at: [number, number, number] = q ? [q.x, q.y + (a.lift ?? 0), q.z] : [...(a.at as V3)];
    ctx.interact({ id: a.id, at: a.at as V3, lift: a.lift ?? 0, r: a.r, remote: true, quiet: true, priority: -(a.low ?? 0.3), not: false, when: () => calm() && (a.when?.() ?? true), use: () => {
      if (q) { at[0] = q.x; at[1] = q.y + (a.lift ?? 0); at[2] = q.z; } a.act(); const h = ctx.player, m = ++mine; if (!h.walking) h.lookAt(at); g.fox.look(at); void ctx.wait(1.8).then(() => { if (m === mine && !ctx.gone) h.lookAt(null); }); const l = a.line?.(); if (l) void g.tell(l);
    } });
  };
  says({ id: 'hare', at: { position: p.hare.position }, lift: 0.35, r: 0.5, low: 0.1, when: () => s.how.ochi !== 'done', line: () => (s.how.ochi === 'held' ? 'd4.hare' : s.how.ochi === 'now' || s.how.ochi === 'both' ? 'd4.k.hare' : null), act: () => { sfx('boing', 8, 0.35, 4); verbs.fright = 1; } });
  says({ id: 'bird', at: { position: p.bird.position }, r: 0.4, low: 0.1, when: () => p.bird.visible, line: () => 'd4.bird', act: () => { sfx('flutter', -5, 0.35, 5); } });
  says({ id: 'nest', at: { position: p.nest.position }, lift: 0.1, r: 0.34, low: 0.05, when: () => p.nest.visible, act: () => { const n = p.nest.position; for (let k = 0; k < 3; k++) { audio.sfx('say', { who: 'river', gain: 0.3, pan: -0.5, pitch: 17 + ((k * 5) % 4), delay: k * 0.11 }); magic.note([n.x - 0.15 + k * 0.15, n.y + 0.3, n.z + 0.1], k * 2, { size: 0.10, quiet: true, delay: k * 0.11 }); } } });
  // the house
  says({ id: 'shutters', at: inHouse(-0.4, F + 1.25, HOUSE.d / 2 + 0.25), r: 1.15, when: () => !s.open, line: () => 'd4.k.shut', act: () => { sfx('knock', -6, 0.6, -3); verbs.rattle(); } });
  says({ id: 'hearth', at: inHouse(-1.15, F + 0.35, 0.4), r: 0.55, when: () => s.how.ake === 'done' || s.how.ake === 'both', line: () => (s.how.waki === 'done' || s.how.waki === 'now' || s.how.waki === 'both' ? null : 'd4.k.hearth'), act: () => { const q = inHouse(-1.15, F + 0.55, 0.45); if (verbs.heat > 0.1) { sfx('fire', -7, 0.6); magic.gold(q, { n: 7, size: 0.4, quiet: true, floor: F }); } else { sfx('hush', -7, 0.5); magic.smoke(q, { n: 3, size: 0.3 }); } } });
  says({ id: 'window', at: inHouse(0.98, F + 1.28, -HOUSE.d / 2 + 0.1), r: 0.6, low: 0.35, when: () => s.how.ake === 'done' || s.how.ake === 'both', act: () => { sfx('rin', -5, 0.4, 7); magic.sparkle(inHouse(0.98, F + 1.3, -HOUSE.d / 2 + 0.3), { size: 0.6, n: 5, quiet: true }); } });
  says({ id: 'roof', at: inHouse(-0.6, F + HOUSE.wall + 1.1, 1.6), r: 1.5, low: 0.45, act: () => { sfx('snowfall', -6, 0.6); for (let i = 0; i < 4; i++) magic.dust(inHouse(-2.2 + i * 1.3, F + HOUSE.wall - 0.1, HOUSE.d / 2 + 1.05), 'snow', { size: 0.20, n: 4, delay: i * 0.09 }); } });
  says({ id: 'pine', at: [-9.6, 4.8, -3.0], r: 1.3, low: 0.45, act: () => { sfx('snowfall', -9, 0.6, 3); for (let i = 0; i < 3; i++) magic.dust([-9.9 + i * 0.9, 4.6 - i * 0.3, -2.4], 'snow', { size: 0.24, n: 5, delay: i * 0.1 }); } });
  says({ id: 'pot', at: { position: p.pot.position }, lift: 0.2, r: 0.32, low: -0.15, when: () => p.pot.visible, line: () => 'd4.k.pot', act: () => { sfx('kettle', -7, 0.25, 12); void play.kettle.play('nod'); } });
  let hops = 0; says({ id: 'rabbits', at: [-3.95, 0.25, 5.05], r: 0.62, low: -0.1, line: () => 'd4.k.rabbit', act: () => { // they are made of snow. One of them forgets it for a moment
    const me = ++hops, R = p.rabbits; sfx('pof', -4, 0.4, 5); sfx('pof', -4, 0.3, 9, 0.34); for (const [x, z] of [[-4.30, 5.0], [-3.86, 5.2], [-3.55, 5.05]] as const) magic.dust([x, 0.1, z + 0.2], 'snow', { size: 0.12, n: 3 });
    void ctx.tween(0.72, (k) => { if (me !== hops) return; const u = Math.min(1, k * 1.5), v = Math.max(0, k * 3 - 2); R.position.y = 0.26 * Math.sin(u * Math.PI) + 0.09 * Math.sin(v * Math.PI); R.rotation.y = 0.10 * Math.sin(k * Math.PI * 2); R.scale.y = 1 + 0.12 * Math.sin(k * Math.PI * 3); }); } });
  // the table and what belongs to it
  says({ id: 'table', at: { position: p.table.position }, lift: TABLE.h, r: 0.9, low: 0.4, when: () => !s.here && (s.open || s.out), line: () => (s.how.hakobi === 'done' || s.how.hakobi === 'both' ? 'd4.k.cups' : null), act: () => { const x = p.table.position.x; for (let k = 0; k < 4; k++) sfx('glass', x, 0.3, [0, 4, -3, 2][k], k * 0.07); verbs.jolt(0.05, 6); } });
  says({ id: 'cushion', at: { position: p.cushion.position }, lift: 0.1, r: 0.42, low: 0.05, when: () => p.cushion.visible && !s.cheers, line: () => 'd4.k.seat', act: () => { const c = p.cushion.position; sfx('pof', 0, 0.35, 3); magic.puff([c.x, c.y + 0.2, c.z + 0.1], { size: 0.22, n: 5, quiet: true }); } });
  says({ id: 'furled', at: { position: p.furled.position }, lift: 1.6, r: 0.55, when: () => p.furled.visible, act: () => { sfx('flutter', -3, 0.5, -4); } });
  says({ id: 'shade', at: [PARASOL[0], 3.2, PARASOL[2]], r: 1.0, low: 0.35, when: () => p.parasol.visible && !play.toy, act: () => { sfx('flutter', -2, 0.45, -2); magic.dust([PARASOL[0] + 1.2, 2.7, PARASOL[2] + 1.6], 'snow', { size: 0.12, n: 3 }); } });
  for (const x of guests.list) if (x.id !== 'karel') says({ id: `sleeper:${x.id}`, at: { pos: x.body.pos }, lift: Math.max(0.55, (TALL[x.id] ?? 1.2) * 0.58), r: Math.max(0.4, (TALL[x.id] ?? 1.2) * 0.42), low: 0.1 + (TALL[x.id] ?? 1.2) * 0.05, // (the small ones sit in front of the tall ones)
    when: () => guests.shown && !play.toy, line: () => (guests.asleep() ? 'd4.k.sleep' : s.how.yasumi === 'done' ? 'd4.k.guest' : null), act: () => { if (guests.asleep()) { audio.sfx('snore', { gain: 0.5, pitch: x.pitch * 0.5, pan: PAN(x.at[0]) }); x.body.hop(0.03); } else { guests.deed(x, 'wave'); play.hello(x.id); } } });
  // on the right: the slope, the spring, the way up
  says({ id: 'pile', at: [STONES.top[0], STONES.top[1] + 0.5, STONES.top[2] + 1], r: 1.3, low: 0.35, when: () => s.how.ochi === 'rest' || s.how.ochi === 'not', line: () => 'd4.k.pile', act: () => { sfx('gravel', 10, 0.5, 3); magic.dust([STONES.top[0] - 0.8, STONES.top[1] - 0.2, STONES.top[2] + 1.8], 'snow', { size: 0.22, n: 6 }); } });
  says({ id: 'rain', at: [9.6, 4.2, -0.6], r: 2.3, low: 0.38, when: () => s.how.ochi === 'now' || s.how.ochi === 'both', line: () => 'd4.k.hare', act: () => { sfx('whoosh', 9, 0.3, 3); verbs.fright = 1; } });
  says({ id: 'gap', at: [8.7, 0.8, 0.4], r: 1.5, low: 0.35, when: () => !s.over && !bridge(s), line: () => (s.how.ochi === 'now' || s.how.ochi === 'both' ? 'd4.k.fall' : 'd4.k.gap'), act: () => { sfx('whoosh', 8, 0.3, -4); } });
  says({ id: 'pool', at: [SPRING[0], SPRING[1] + 0.35, SPRING[2]], r: 0.9, low: 0.1, when: () => (!s.over && !bridge(s) && !play.far) || s.over, line: () => (s.over ? null : 'd4.k.gap'), act: () => { sfx('plip', 12, 0.5); magic.ring([SPRING[0], SPRING[1] + 0.46, SPRING[2]], { size: 0.4, quiet: true }); } });
  says({ id: 'walker', at: { position: p.walker.position }, lift: 0.5, r: 1.5, low: 0.05, when: () => p.walker.visible, line: () => 'd4.k.far', act: () => { sfx('say', 12, 0.18, 9); } });
  says({ id: 'crag', at: [17.2, 3.4, -42], r: 3.4, low: 0.5, when: () => s.how.ki !== 'done', line: () => (s.two ? null : 'd4.k.way'), act: () => { for (let i = 0; i < 5; i++) { const l = p.bends[1 + i * 3]; if (l) magic.sparkle([l[0], l[1] + 0.8, l[2] + 0.4], { size: 0.5, n: 2, quiet: true, color: '#e9a441', delay: i * 0.12 }); } sfx('rin', 12, 0.3, -2); } });
  // the mountain far away: it says the same thing, only later
  says({ id: 'mountain', at: [-2.6, 6.2, -71], r: 9, low: 0.6, line: () => 'd4.k.echo', act: () => { for (let k = 0; k < 4; k++) audio.sfx('tok', { gain: 0.5 * 0.5 ** k, pan: (k % 2 ? 0.4 : -0.3) * (k ? 1 : 0), pitch: -5, delay: k * 0.42 + (k ? 0.25 : 0) }); } });
  says({ id: 'drawer', at: [TILL.at[0], 0.22, TILL.at[2] + 0.6], r: 0.42, low: 0.2, line: () => 'd4.k.drawer', act: () => { sfx('clank', 0, 0.35, 2); sfx('coin', 0, 0.2, -6, 0.12); } });
  says({ id: 'onward', at: [EXIT[0] - 0.7, 0.8, EXIT[2] - 0.6], r: 0.8, low: 0.4, when: () => !s.cheers, line: () => (s.here ? 'd4.k.on2' : 'd4.k.on'), act: () => { sfx('step', -5, 0.4); } });
}
