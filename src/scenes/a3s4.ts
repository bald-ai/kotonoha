/** III-4 Say It in the Dark: the Christmas market. docs/acts/act3.md §6 and §7, docs/STORY.md. Layout: a3s4.plan.ts. */
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { NavPiece } from '../core/nav';
import { defineScene, type SceneCtx } from '../core/scene';
import { MOODS } from '../core/mood';
import { smoothstep, type V2 } from '../kit/geo';
import * as town from './a3s4.town';
import { G, LampLetters, Lights } from './a3s4.lamps';
import { lanterns, strings } from './a3s4.lanterns';
import { Fir } from './a3s4.tree';
import { makeCast } from './a3s4.cast';
import { CLOSE, CloseUp } from './a3s4.close';
import { flame } from './a3s4.flame';
import { Goods } from './a3s4.goods';
import { gift } from './a3s4.gift';
import { Market } from './a3s4.market';
import { NIGHT_AIR, Opening, WHITE_AIR } from './a3s4.opening';
import { Toy } from './a3s4.toy';
import { Giant } from './a3s4.karel';
import { Gate } from './a3s4.gate';
import { Stalls } from './a3s4.stalls';
import { Orders } from './a3s4.orders';
import { Words } from './a3s4.words';
import { Hub } from './a3s4.hub';
import { Gifts } from './a3s4.gifts';
import { Hello } from './a3s4.hello';
import { Slips } from './a3s4.slips';
import { Name } from './a3s4.name';
import { byArch, C, P, shots, SQUARE, WORDS, YARD } from './a3s4.plan';

interface Here { m: Market; opening: Opening; gate: Gate; stalls: Stalls; orders: Orders; words: Words; hub: Hub; gifts: Gifts; name: Name; peaks: Mesh }
const here = new WeakMap<SceneCtx, Here>();
const flat = (l: readonly (readonly [number, number, number])[]): V2[] => l.map((p) => [p[0], p[2]]);

export default defineScene({
  id: 'a3s4',
  title: 'Say It in the Dark',
  words: WORDS,
  base: 'manual',
  mood: { ...MOODS.snowNight, skyLow: '#2f6f86', skyHigh: '#0d1a42', fog: '#4b7f95' /* a green winter light over the roofs: everything that is lit here is warm, and stands before it */, ...NIGHT_AIR, snowfall: 0.55, wind: 0.12, sunYaw: -128, sunPitch: 34, discX: 0.5, discY: 0.885, discR: 0.052, horizon: 0.5 },
  shots: { ...shots, ...CLOSE },
  spawns: { yard: { at: byArch(-2.35, 6.3), yaw: 150 }, square: { at: [-8.6, 0, 3.6], yaw: 120 } },
  next: ['a4s1'],
  async build(ctx) {
    await town.ground(ctx); await ctx.breathe();
    const m = new Market(ctx), L = new Lights(ctx), letters = new LampLetters(ctx, 200, { halo: 1.35 }), n = m.goods.words.length;
    await ctx.breathe(); await town.stalls(ctx, n);
    const two = ctx.geo(42); town.moka(ctx, two); await ctx.breathe();
    town.wordStall(ctx, two); await ctx.breathe(); ctx.add(two); await ctx.breathe();
    town.square(ctx); await ctx.breathe();
    const front = ctx.geo(62); town.arch(ctx, front); await ctx.breathe(); // arch and yard are one mesh
    const peaks = (await town.far(ctx)).peaks; await ctx.breathe();
    const fir = new Fir(ctx); await fir.build(L, letters, m.small); await ctx.breathe();
    const close = new CloseUp(ctx, L), goods = new Goods(ctx); await ctx.breathe();
    const cast = await makeCast(ctx); await ctx.breathe();
    m.take({ L, letters, fir, close, cast }); const me = gift(); m.her.dress({ hair: me.hair, coat: me.coat }); m.her.badge = true; m.called.build(); if (m.full) m.beside = ctx.light([0, -50, 0], { r: 1.6, color: '#ffb455', word: C.chika });
    flame(ctx, cast.snowman);
    // in the order of play: the fox helps with the first puzzle that is open
    const opening = new Opening(m, front); opening.build(); if (!m.full) opening.ring(); await ctx.breathe();
    const gate = new Gate(m, opening); gate.build(); const toy = new Toy(m, opening); toy.build();
    const stalls = new Stalls(m, goods); stalls.build(); await ctx.breathe();
    const orders = new Orders(m, goods); orders.build(); await ctx.breathe();
    const words = new Words(m, goods); words.build(); await ctx.breathe();
    const hub = new Hub(m); hub.build(); hub.thieves(); await ctx.breathe();
    const gifts = new Gifts(m, goods); gifts.build();
    const name = new Name(m, goods, hub, gifts); name.build(); await ctx.breathe();
    lanterns(m.small, L, n, stalls.rank); strings(m.small, L); ctx.add(m.small, { shadow: false }); await ctx.breathe();
    name.buildHomes(); await ctx.breathe();
    m.giant = Giant.here(m); new Hello(m, goods).build(); new Slips(m, goods, words, hub).build(); L.build();
    stalls.strung = orders.strung = words.strung = (k) => { void hub.strung(k); };
    orders.onEmptyHands = () => stalls.put(); if (stalls.mixed) gate.opened = () => stalls.mixed?.look(); name.quiet = (k) => orders.still(k); words.sheet = name.sheet; words.emptyHands = () => { if (m.carries('tray')) orders.empty(); else stalls.put(); }; hub.after = (free) => gifts.bells(true, free); hub.fire = (k, s) => words.fire(k, s); hub.rings = (k) => name.rings(k); hub.asked = () => m.is('bells') && !gifts.done; gifts.after = () => { void name.almost(); };
    here.set(ctx, { m, opening, gate, stalls, orders, words, hub, gifts, name, peaks });
    Object.defineProperty(ctx, 'market', { value: { m, L, letters, fir, cast, close, name, hub, gifts, stalls, orders, words, opening, gate, toy }, configurable: true }); // for tests and pictures

    // ── where feet may go
    const nav = ctx.nav; nav.area(SQUARE, town.land); nav.area(YARD, town.land); nav.path([byArch(0, 2), byArch(0, 0), byArch(0, -2.6), [-9.6, 0, 3.4]], 3.4);
    const up = (x: number, z: number): number => (x > 12.2 ? P.terrace * smoothstep(-5.2, -7.2, z) : town.land(x, z)); name.stairs = nav.area([[12.0, -4.6], [13.9, -4.2], [16.6, -6.9], [16.7, -8.6], [13.7, -8.6], [12.0, -6.0]], up, { on: false }) as NavPiece;
    for (const [x, z, r] of [[P.tree[0], P.tree[2], 2.4], [P.A[0], P.A[2], 0.75], [P.B[0], P.B[2], 0.9], [P.C[0], P.C[2], 0.8], [P.C[0], P.C[2] - 1.15, 0.7], [P.D[0], P.D[2], 0.62], [P.D[0] + 0.1, P.D[2] - 0.75, 0.45], [P.A[0] - 0.95, P.A[2] - 0.15, 0.4], [P.A[0] + 0.95, P.A[2] - 0.15, 0.4], [P.switch[0], P.switch[2], 0.62], [P.fire[0], P.fire[2], 0.52], [P.noel[0], P.noel[2], 0.3], [P.plate[0], P.plate[2], 0.5]] as const) nav.block({ x, z, r });
    const wall = (at: readonly [number, number, number], yaw: number, w: number, d: number, dz = 0): void => { nav.block(flat([[-w / 2, 0, dz - d / 2], [w / 2, 0, dz - d / 2], [w / 2, 0, dz + d / 2], [-w / 2, 0, dz + d / 2]].map((p) => town.toWorld([at[0], at[1], at[2]], yaw, p as [number, number, number])))); };
    wall(P.moka, P.mokaYaw, 6.6, 2.9, 0); wall(P.words, P.wordsYaw, 4.1, 2.6, -0.1); wall(town.BOARD.at, town.BOARD.yaw, 3.6, 0.35); wall(P.hut, P.hutYaw, 1.5, 1.5); wall(town.onWords(town.WORDSTALL.crate), P.wordsYaw + 0.3, 1.0, 0.8);
    if (!m.full) { nav.block({ x: P.ride[0], z: P.ride[2], r: 2.15 }); wall(P.box, Math.atan2(0, 1) + 0.0, 2.6, 0.7); wall(P.post, 0, 1.9, 0.5); }
    // ── pictures for the places she walks to
    const free = (): boolean => m.is('arch') && !ctx.app.input.locked, zone = (poly: readonly V2[], shot: string, when: () => boolean = () => true): void => { let on = false; ctx.zone(poly, { enter: () => { if (free() && when()) { on = true; m.picture = shot; void ctx.cam.play(shot, 1.7); } }, leave: () => { if (on) m.picture = null; if (on && free()) void ctx.cam.play(m.view, 1.7); on = false; } }); };
    zone(flat([byArch(-8.6, 0.4), byArch(-7.8, 8), byArch(7.2, 8), byArch(7.2, 0.4)]), 'arch');
    const row = (): boolean => !m.is('stalls') || (m.is('star') && !m.is('to')) || (m.is('to') && !m.is('tree')); zone([[-12.4, -6.2], [-1.6, -6.2], [-1.6, -4.85], [-12.4, -4.85]], 'left', row); zone([[1.6, -6.2], [12.4, -6.2], [12.4, -4.85], [1.6, -4.85]], 'right', row);
    zone([[12.3, -4.9], [16.8, -4.9], [16.8, -9], [12.3, -9]], 'stairs', () => m.is('stairs'));
  },
  early: true,
  async start(ctx) {
    const h = here.get(ctx)!, { m } = h, night = m.full || m.is('night'); ctx.reveal.set(C.ground, night ? 1 : 0); if (!night) ctx.mood.set(WHITE_AIR); m.L.set(G.sky, 1); m.L.set(G.hut, 1); if (m.full) ctx.reveal.set(C.chika, 1); // (they have come a long way together, and she shines as she did in the yard)
    h.opening.restore(); h.gate.restore(); h.stalls.restore(); h.orders.restore(); h.words.restore(); h.hub.restore(); h.gifts.restore(); h.name.restore();
    if (!m.is('arch')) ctx.cam.cut('arch'); else ctx.cam.cut(m.view);
    const again = m.is('tree') && !m.is('bells'); audio.loop('snow', 0.35); if (m.is('arch')) audio.loop('crowd', m.is('tree') ? 0.55 : 0.3);
    await ctx.opened;
    if (!m.is('card')) { m.mark('card'); await m.g.card(); if (m.full) void m.g.tell('s34.arrive'); else void m.g.tell('act3.open'); }
    if (again) void h.gifts.bells(); h.stalls.mixed?.resume(); h.orders.resume(); // (closed after her second sign or her second table: the rest goes on by itself)
  },
  update(dt, ctx) {
    const h = here.get(ctx); if (!h) return; h.peaks.visible = ctx.cam.fwd.y > -0.2; h.m.update(); h.m.giant?.update(dt); h.opening.update(dt); h.words.update(dt); h.name.update(dt); h.m.called.update();
  },
});
