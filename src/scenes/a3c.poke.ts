/**
 * a3c: every click gets an answer. Whatever is large enough to be clicked and has nothing to do with the way answers once with a line and always with a gesture: the
 * cold stove, the pipe, the keys, the boat, the piano that did not go through the door. And the wall of drawers: each of them can be pulled out, and there is something
 * in it that somebody has lost. Tags always win (priority), the use key never means any of this (pointer).
 */
import { Vector3, type Mesh } from 'three';
import { audio, type Sfx } from '../audio/index.ts';
import { ease } from '../core/ease';
import { fx } from '../fx';
import type { StrId } from '../game/strings';
import type { V2, V3 } from '../kit/geo';
import { CHESTS, drawerFront } from './a3c.hall';
import { DRAWER, drawerFlame } from './a3c.flame';
import { G1, LEDGE, P } from './a3c.plan';
import type { Parts, Play } from './a3c.play';

const from = new Vector3(), dir = new Vector3();
/** What is in a drawer: a line (once in a climb), what comes out of it, and its sound. */
const FOUND: readonly (readonly [StrId, (at: V3) => void, Sfx])[] = [
  ['d3c.dr.buttons', (at) => fx?.sparkle(at, { size: 0.3, n: 5, quiet: true }), 'coin'],
  ['d3c.dr.spring', (at) => fx?.petals(at, { size: 0.5, n: 14, quiet: true }), 'flutter'],
  ['d3c.dr.tune', (at) => { for (let i = 0; i < 4; i++) fx?.note([at[0] + i * 0.12 - 0.2, at[1], at[2]], i * 2, { delay: i * 0.16 }); }, 'xylo'],
  ['d3c.dr.dust', (at) => fx?.puff(at, { size: 0.45, n: 8, quiet: true, up: 0.5 }), 'cough'],
  ['d3c.dr.autumn', (at) => fx?.leaves(at, { size: 0.5, n: 10, quiet: true }), 'leaves'],
  ['d3c.dr.idea', (at) => fx?.gold(at, { size: 0.45, n: 12, quiet: true }), 'rin'],
  ['d3c.dr.bird', (at) => fx?.feathers(at, { size: 0.5, n: 6, quiet: true }), 'wings'],
  ['d3c.dr.breath', (at) => fx?.smoke(at, { size: 0.35, n: 4 }), 'breathe'],
];

export function pokes(p: Parts, play: Play): void {
  const { ctx, g, hall, beru, rabbit } = p, calm = (): boolean => !play.busy, inside = (): boolean => play.inside && calm(), is = (f: string): boolean => play.is(f);
  const poke = (id: string, at: V3 | { readonly pos: Vector3 }, r: number, when: () => boolean, line: () => StrId | null, act: () => void, o: { lift?: number; touch?: 'wood' | 'metal' | 'glass' | 'paper' | 'cloth' | false } = {}): void => {
    ctx.interact({ id: `p:${id}`, at, r, remote: true, pointer: true, quiet: true, priority: -0.4, not: false, when, ...o, use: () => { act(); const s = line(); if (s) void g.tell(s); } });
  };
  const nudge = (m: { rotation: { z: number } }, a: number, hz = 9, d = 0.7): void => { const z = m.rotation.z; void ctx.tween(d, (k) => { m.rotation.z = z + a * Math.sin(k * d * hz * 6.28) * (1 - k); }); };

  // ── outside
  const out = (): boolean => !play.inside && calm();
  poke('window', [P.window[0], P.window[1], P.window[2] + 0.1], 0.55, () => out() && !is('in'), () => 'd3c.p.window', () => { audio.sfx('glass', { gain: 0.5 }); nudge(p.out.key, 0.35, 2, 1.6); }, { touch: 'glass' });
  let key = 0; poke('piano', [-29.75, 0.7, -0.8], 0.7, out, () => 'd3c.p.piano', () => { audio.sfx('xylo', { pitch: [0, 4, 7, 12, 9, 5][key++ % 6] - 5 }); fx?.note([-29.7, 1.1, -0.5], key, { quiet: true }); }, { touch: false });
  poke('horse', [-38.95, 0.6, -0.9], 0.45, out, () => 'd3c.p.horse', () => { audio.sfx('knock', { pitch: 4, gain: 0.6 }); fx?.dust([-38.95, 0.75, -0.7], 'snow', { size: 0.16 }); }, { touch: 'wood' });
  poke('lamp', [P.lampOut[0] + 0.56, 2.2, P.lampOut[2] + 0.1], 0.5, out, () => 'd3c.p.lamp', () => { audio.sfx('rin', { gain: 0.35, pitch: -3 }); fx?.sparkle([P.lampOut[0] + 0.56, 2.15, P.lampOut[2] + 0.2], { size: 0.35, n: 5, quiet: true }); }, { touch: 'metal' });
  poke('locked', { pos: beru.pos }, 0.6, () => out() && !is('in') && is('stamps'), () => 'd3c.p.locked', () => { void beru.play('scratch'); }, { lift: 0.9 });

  poke('after', { pos: beru.pos }, 0.6, () => out() && is('in') && !is('page'), () => 'd3c.p.after', () => { void beru.play('bow'); }, { lift: 0.9 });

  // ── the stove, the pipe, the shutter
  poke('stove', [P.stove[0], 1.75, P.stove[2] + 1.0], 0.85, inside, () => (is('handle') ? 'd3c.p.warm' : 'd3c.p.cold'), () => { if (is('handle')) { play.blink(); audio.sfx('fire', { gain: 0.6 }); fx?.smoke([P.stove[0], 2.9, P.stove[2]], { size: 0.4, n: 3 }); } else { audio.sfx('clank', { gain: 0.6, pitch: -4 }); } }, { touch: 'metal' });
  poke('mouth', [P.mouth[0], P.mouth[1] + 0.15, P.mouth[2] + 0.2], 0.5, () => inside() && !is('handle'), () => (play.small ? null : 'd3c.p.mouth'), () => { if (play.small) void play.tiny(); else void play.rattle(); }, { touch: 'metal' });
  poke('mouse', { pos: p.sm.mouse.position }, 0.28, inside, () => 'd3c.p.mouse', () => { const m = p.sm.mouse, r = m.rotation.y; audio.sfx('whirr', { gain: 0.4, pitch: 6 }); void ctx.tween(1.1, (k) => { m.rotation.y = r + 6.28 * k; }, ease.inOut).then(() => { m.rotation.y = r; }); }, { lift: 0.08, touch: 'metal' });
  poke('out', [P.out[0], P.out[1], P.out[2] + 0.15], 0.45, inside, () => (is('handle') ? 'd3c.p.outwarm' : 'd3c.p.out'), () => { if (is('handle')) { audio.sfx('purr', { gain: 0.5 }); fx?.smoke([P.out[0], P.out[1], P.out[2] + 0.4], { size: 0.24, n: 2 }); } else void play.rattle(); }, { touch: 'metal' });
  poke('shutter', [0, LEDGE + 1.3, P.cupboard.z + 0.3], 1.5, () => inside() && !is('staff'), () => (play.paper && play.her.pos.y > 7 ? null : 'd3c.p.shutter'), () => { if (play.paper && play.her.pos.y > 7) { void play.slit(); return; } const c = hall.cup[0], x = c.position.x; audio.sfx('clank', { gain: 0.6 }); void ctx.tween(0.4, (k) => { c.position.x = x + 0.03 * Math.sin(k * 44) * (1 - k); }).then(() => { c.position.x = x; }); }, { touch: 'wood' });
  poke('cupboard', [0, LEDGE + 1.3, P.cupboard.z + 0.3], 1.5, () => inside() && is('flown') && !is('mine'), () => 'd3c.p.hooks', () => { audio.sfx('clank', { gain: 0.3, pitch: 6 }); }, { touch: 'metal' });
  poke('ropeup', [P.rope[0], G1 + 0.2, -1.0], 0.55, () => inside() && !is('over'), () => 'd3c.p.rope', () => { const r = hall.rope, y = r.scale.y; void ctx.tween(0.5, (k) => { r.scale.y = y + 0.03 * Math.sin(k * Math.PI); }); audio.sfx('flutter', { gain: 0.4 }); }, { touch: 'cloth' });
  poke('exit', [P.outDoor[0], 1.0, P.outDoor[2]], 0.7, () => inside() && !is('end'), () => 'd3c.p.exit', () => { nudge({ get rotation() { return { get z() { return 0; }, set z(v: number) { hall.exit.rotation.y = Math.PI / 2 + v * 0.3; } }; } }, 0.1, 6, 0.5); audio.sfx('creak', { gain: 0.4 }); }, { touch: 'wood' });

  // ── what hangs, stands and lies about
  poke('moon', [P.round[0], P.round[1], P.round[2]], 1.5, () => inside() && !is('mine'), () => (is('flown') ? 'd3c.p.moon1' : 'd3c.p.moon0'), () => { audio.sfx('glass', { gain: 0.3, pitch: -5 }); play.gaze(); }, { touch: 'glass' });
  poke('keys', [0, LEDGE - 0.55, -3.1], 0.7, inside, () => 'd3c.p.keys', () => { audio.sfx('coin', { gain: 0.5 }); fx?.sparkle([0, LEDGE - 0.55, -3.0], { size: 0.9, n: 7, quiet: true }); }, { touch: 'metal' }); for (const s of [-1, 1]) poke(`keys${s}`, [s * 2.7, LEDGE - 0.55, -3.1], 0.7, inside, () => 'd3c.p.keys', () => { audio.sfx('coin', { gain: 0.5, pitch: s * 2 }); fx?.sparkle([s * 2.7, LEDGE - 0.55, -3.0], { size: 0.9, n: 7, quiet: true }); }, { touch: 'metal' });
  poke('boat', [-6.35, 9.7, -0.9], 1.0, () => inside() && !is('mine'), () => 'd3c.p.boat', () => { audio.sfx('creak', { gain: 0.6 }); fx?.dust([-6.35, 9.5, -0.4], 'ground', { size: 0.3 }); }, { touch: 'wood' });
  poke('bike', [6.1, 10.2, -0.9], 0.9, inside, () => 'd3c.p.bike', () => { audio.sfx('rin', { gain: 0.6, pitch: 5 }); fx?.rays([6.5, 10.9, -0.5], { size: 0.3, n: 6 }); }, { touch: 'metal' });
  poke('ledger', [P.desk[0], 1.05, P.desk[2] + 0.05], 0.55, () => inside() && !is('flown'), () => (is('page2') ? 'd3c.p.page2' : 'd3c.p.page1'), () => { audio.sfx('page'); if (beru.act === null) void beru.play('look'); }, { touch: 'paper' });
  poke('calendar', P.calendar, 0.42, () => inside() && !is('one'), () => 'd3c.p.calendar', () => { audio.sfx('page', { gain: 0.6, pitch: 3 }); }, { touch: 'paper' });
  poke('valley', [(P.view.x0 + P.view.x1) / 2 + 0.5, 2.3, P.view.z], 0.95, () => inside() && !is('end'), () => 'd3c.p.valley', () => { audio.sfx('glass', { gain: 0.3 }); }, { touch: 'glass' });
  poke('flap', [P.flap[0], P.flap[1] - 0.1, P.flap[2]], 0.6, () => inside() && !is('end'), () => 'd3c.p.flap', () => { audio.sfx('clank', { gain: 0.5 }); void ctx.tween(0.5, (k) => { hall.flap.rotation.x = -0.5 * Math.sin(k * Math.PI); }, ease.out); }, { touch: 'metal' });
  let turn = 0; poke('beru', { pos: beru.pos }, 0.55, () => inside() && (!is('flown') || is('two')), () => (is('two') ? null : is('handle') ? 'd3c.p.beru1' : 'd3c.p.beru0'), () => { void beru.play((['bow', 'nod', 'salute', 'laugh', 'scratch'] as const)[turn++ % 5]); }, { lift: 0.9 });
  poke('rabbit', { pos: rabbit.pos }, 0.45, () => inside() && is('up') && !is('flown'), () => 'd3c.p.rabbit', () => { void rabbit.play('nod'); audio.sfx('pof', { gain: 0.4, pitch: 6 }); }, { lift: 0.5 });
  for (const [i, at] of ([[-6.2, G1 + 1.6, -4.2], [6.8, G1 + 3.0, -4.2], [-6.2, 1.8, -4.2]] as V3[]).entries()) poke(`shelf${i}`, at, 1.2, () => inside() && is('flown'), () => 'd3c.p.shelf', () => { fx?.dust([at[0], at[1] - 0.2, at[2] + 0.4], 'ground', { size: 0.3 }); }, { touch: 'wood' });

  // ── the wall of drawers. One drawer of flesh and blood (that is: of wood) goes wherever she points
  const box: Mesh = drawerFront(ctx); box.visible = false; let n = 0, going = false, seen = 0;
  type Chest = (typeof CHESTS)[number];
  /** One drawer comes out by half a metre. Where its middle is then. */
  const slide = async (c: Chest, i: number, j: number): Promise<V3> => { const w = (c.x1 - c.x0) / c.n, h = (c.y1 - c.y0) / c.m, X = c.x0 + (i + 0.5) * w, Y = c.y0 + (j + 0.5) * h; box.visible = true; box.position.set(X, Y, c.z + 0.09); box.scale.set(w * 0.94, h * 0.90, 1); audio.sfx('scrape', { gain: 0.5, pitch: 5 }); await ctx.tween(0.32, (k) => { box.position.z = c.z + 0.09 + 0.46 * k; }, ease.back); return [X, Y + h * 0.5, c.z + 0.55]; };
  const shut = async (c: Chest): Promise<void> => { audio.sfx('thud', { gain: 0.25, pitch: 8 }); await ctx.tween(0.22, (k) => { box.position.z = c.z + 0.55 - 0.46 * k; }, ease.in); box.visible = false; };
  const open = async (c: Chest, mid: V2): Promise<void> => {
    if (going) return; going = true; const I = ctx.app.input, w = (c.x1 - c.x0) / c.n, h = (c.y1 - c.y0) / c.m; let x = mid[0], y = mid[1]; ctx.cam.ray(I.x, I.y, from, dir); if (Math.abs(dir.z) > 1e-3) { const k = (c.z + 0.09 - from.z) / dir.z, X = from.x + dir.x * k, Y = from.y + dir.y * k; if (Math.hypot(X - mid[0], Y - mid[1]) < 1.1) { x = X; y = Y; } }
    const i = Math.max(0, Math.min(c.n - 1, Math.floor((x - c.x0) / w))), j = Math.max(0, Math.min(c.m - 1, Math.floor((y - c.y0) / h))), [line, show, sound] = FOUND[(i * 3 + j * 5 + c.seed + n++) % FOUND.length], at = await slide(c, i, j); show(at); audio.sfx(sound, { gain: 0.6 }); if (seen++ < 24) void g.tell(line);
    await ctx.wait(1.5); await shut(c); going = false;
  };
  CHESTS.forEach((c, q) => { const k = Math.max(1, Math.round((c.x1 - c.x0) / 1.25)), w = (c.x1 - c.x0) / k, r = Math.max(0.36, Math.min(0.72, (c.y1 - c.y0) * 0.62)); for (let i = 0; i < k; i++) { const mid: V2 = [c.x0 + (i + 0.5) * w, (c.y0 + c.y1) / 2]; ctx.interact({ id: `p:drawer${q}.${i}`, at: [mid[0], mid[1], c.z + 0.1], r, remote: true, pointer: true, quiet: true, priority: -0.6, touch: 'wood', not: false, when: inside, use: () => open(c, mid) }); } });

  // ── and in one of them somebody is hiding
  drawerFlame(p, play, async () => { going = true; return slide(CHESTS[0], DRAWER.i, DRAWER.j); }, () => { void shut(CHESTS[0]).then(() => { going = false; }); });
}
