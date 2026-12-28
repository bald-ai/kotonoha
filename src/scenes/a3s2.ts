/** III-2 Strong Coffee: the lamp street. docs/acts/act3.md §4, docs/STORY.md. Layout: a3s2.plan.ts. */
import { audio } from '../audio/index.ts';
import type { Light } from '../core/fx';
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { LampLetters, Lights } from '../game/lamps';
import type { V2, V3 } from '../kit/geo';
import { envelope, marketSet } from '../lang';
import { gift } from '../ui/gift';
import { Town } from './a3s2.crew';
import { markOf, Sheet } from './a3s2.cuts';
import { flame } from './a3s2.flame';
import { Gate, Urgent } from './a3s2.gate';
import { Goods } from './a3s2.goods';
import { Lower } from './a3s2.lower';
import { C, flat, G, HIGH, LOW, LOWER, onShop, P, SHOPS, shots, spawns, UP, WORDS } from './a3s2.plan';
import { Signs } from './a3s2.signs';
import * as street from './a3s2.street';
import { Upper } from './a3s2.upper';
import { Windows } from './a3s2.windows';

/** A clear night with a low moon behind the gate; teal where it is far away. */
export const NIGHT = { ...MOODS.snowNight, dusk: 0.85, fogNear: 4, fogFar: 84, mist: 0.85, mistTop: 4.0, snowfall: 0.42, wind: 0.12, sunYaw: 152, sunPitch: 41, skyLow: '#3f5f8c', skyHigh: '#111b42', fog: '#4a6790', light: '#98abcd', shade: '#2b3c66', melt: 1, disc: 0, horizon: 0.42 } as const;
interface Here { lamp: Light; lampAt: [number, number, number]; t: Town; s: Signs; low: Lower; up: Upper; gate: Gate; now: string }
const here = new WeakMap<SceneCtx, Here>();

export default defineScene({
  id: 'a3s2', title: 'Strong Coffee', words: WORDS, base: 'manual', mood: NIGHT, shots, spawns, next: ['a3s3', 'a3s4'],
  async build(ctx) {
    const who = envelope(gift().name, { override: gift().kana }), set = marketSet(who.name, 'full'); await ctx.breathe(); const t = new Town(ctx, who, set), words = set.words, n = Math.min(6, words.length), L = (t.L = new Lights(ctx)); await ctx.breathe();
    await street.ground(ctx); await ctx.breathe(); await street.shops(ctx, Math.max(0, n - 4)); const rest = street.rest(ctx); await ctx.breathe(); const st = street.things(ctx); await ctx.breathe(); await street.far(ctx, L, G.far); await ctx.breathe(); street.lanterns(ctx, L, G.low, G.posts); await ctx.breathe();
    // pictures, windows, lamps, parcels
    const sheet = new Sheet(['camera', 'piano', 'coffee', 'bed', 'turtle', 'target', 'heart', 'loaf', ...words.map((w) => w.id), ...words.map((w) => markOf(w.tags))]); ctx.own(sheet.tex); await ctx.breathe();
    t.goods = new Goods(ctx, sheet); t.windows = new Windows(ctx, sheet, 4 + n); t.windows.build(); t.letters = new LampLetters(ctx, 64); await ctx.breathe();
    await t.people(); const old = t.cast.keeper; ctx.dismiss(old); t.cast.keeper = ctx.actor(new Urgent(old.look, 'keeper'), P.keeper, -0.35); old.dispose(); await ctx.breathe();
    const own = LOWER.map((w, i) => ({ own: w as string, it: ['camera', 'piano', 'coffee', 'bed'][i] })), s = new Signs(t, own), low = new Lower(t, s); await low.build(); await ctx.breathe(); const up = new Upper(t, s, low); up.build(); for (const b of up.signs) s.add(b.word, words.find((w) => w.kata === b.word)!.id); await ctx.breathe();
    const gate = new Gate(t, s, st, rest); await gate.build(); flame(ctx, gate.kame, () => t.is('kame') && !t.busy); t.watch(t.cast.photo, t.cast.pianist, t.cast.host, t.cast.sleeper, t.cast.moka, gate.kame); s.remember(); s.changed = (i, text) => gate.shop(i, text); t.windows.key = (i, verb) => s.key(i, verb); await ctx.breathe();
    for (let i = 0; i < 4 + n; i++) { const p = SHOPS[i]; ctx.light(onShop(i, p.win.x, 1.5, p.cart ? 0.5 : 1.05), { r: p.cart ? 1.5 : 2.3, color: '#ffb35a', word: C.lit + i }); }
    L.glow([P.moon[0], P.moon[1], P.moon[2] - 0.9], P.moonR * 3.6, '#b9c4dc', G.moon); L.glow([P.gate[0] - 0.9, UP + 0.5, P.gate[2] - 1.9], 1.3, '#ffdca0', G.yard); L.build();
    // where feet may go
    const nav = ctx.nav, box = (x: number, z: number, w: number, d: number): V2[] => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]; nav.area(LOW, street.land); nav.area(HIGH, street.land); nav.ramp([P.stairs.x0 - 0.15, 0, 3.4], [P.stairs.x1 + 0.15, UP, 3.4], 4.4);
    nav.block(box(P.sled2[0], P.sled2[2], 3.7, 0.95)); for (let i = 8; i < 4 + n; i++) nav.block(box(SHOPS[i].at[0], SHOPS[i].at[2] - 0.45, 2.5, 1.2)); for (const p of [P.switch1, P.switch2]) nav.block({ x: p[0], z: p[2], r: 0.24 });
    for (const f of [...st.hut.block, ...st.post.block, ...st.gate.block]) nav.block(f as never); nav.block([[16.75, -0.95], [19, -0.95], [19, 4.4], [18.6, 4.4], [18.4, 2.2], [16.75, 0.2]]); // behind the hut nobody can see her
    // The boy with the lantern is the one here who can read. Whoever clicks him hears what is needed NOW, from wherever he stands, and never what he has said a while ago ("ka me ra, yoshi!" to the second sign: Eva, 28 December)
    ctx.interact({ id: 'chika', at: t.chika, lift: 0.75, r: 0.5, remote: true, quiet: true, priority: 0.12, when: () => !t.busy && t.chika.visible && t.is('arrived') && (!t.is('lower') || t.is('sled')), use: () => { const k = low.asked() ?? (t.is('upper') ? gate.asked() : up.asked()); if (k) t.answer(k, low.tugs); } });
    // the whole street at a glance
    t.g.look({ id: 'S', at: P.look, shot: { ...shots.main, frame: [41, 23] } });
    ctx.app.report('street', () => (ctx.gone ? null : { busy: t.busy, hand: t.hand?.id ?? null, lost: s.lost, over: s.list.map((x) => [s.text(x), x.where]), boxes: up.boxes.map((b) => [b.word, b.where]) }));
    here.set(ctx, { lamp: ctx.light([0, -50, 0], { r: 1.7, color: '#ffb455', word: C.ground }), lampAt: [0, -99, 0], t, s, low, up, gate, now: '' }); Object.defineProperty(ctx, 'street', { value: { t, s, low, up, gate }, configurable: true }); // for tests and pictures
  },
  early: true,
  async start(ctx) {
    const h = here.get(ctx)!, { t, low, up, gate } = h; ctx.reveal.set(C.ground, 1); t.L.set(G.moon, 1); audio.loop('snow', 0.35); if (t.is('lower')) audio.loop('neon', 0.18); if (store0(ctx)) t.her.badge = true;
    t.cast.moka.place([-9, 0, -3], 0); t.cast.moka.visible = false; low.restore(); up.restore(); gate.restore();
    if (!t.is('arrived')) ctx.cam.cut('main'); else { h.now = zone(t.her.pos); ctx.cam.cut(h.now); }
    await ctx.opened; if (!t.is('card')) { t.mark('card'); void t.g.card(); } if (!t.is('arrived')) await low.arrive();
  },
  update(dt, ctx) {
    const h = here.get(ctx); if (!h) return; const { t, s, gate } = h; t.present(); { const c = t.chika, lampAt = h.lampAt, y = c.visible ? c.pos.y + c.top * 0.8 : -50; if (Math.abs(c.pos.x - lampAt[0]) + Math.abs(y - lampAt[1]) + Math.abs(c.pos.z - lampAt[2]) > 0.12) { lampAt[0] = c.pos.x; lampAt[1] = y; lampAt[2] = c.pos.z; h.lamp.move(c.pos.x, y, c.pos.z + 0.3); } } /* she carries the light that she got back in III-1 */ t.windows.update(dt); s.update(dt); gate.update(dt); t.place();
    if (!t.is('arrived') || t.busy || ctx.app.input.locked || t.g.looking) return; const p = t.her.pos;
    const z = zone(p); if (z !== h.now) { if (z === 'lower' && t.is('upper') && !t.is('nightcap')) void ctx.wait(1.6).then(() => h.up.nightcap()); h.now = z; void ctx.cam.play(z, 1.9); }
  },
});
/** Which picture belongs to where she stands. */
const zone = (p: { x: number; y: number }): string => (p.x < -3.6 ? 'lower' : p.x < 10.6 ? 'upper' : 'gate');
const store0 = (ctx: SceneCtx): boolean => ctx.flags.is('cabinDone');
export { flat, type V3 };
