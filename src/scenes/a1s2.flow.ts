/**
 * I-2, what happens: a sky that does as it is told, two people who have never met, a cat on the wrong leaf.
 * docs/acts/act1.md §3 has the plan; the numbers in brackets are its states.
 *
 * One rule carries everything: `real` is the last sky she wrote (none, day, night, both). Who is awake, what stands on the step, where the cat
 * lies and what the sand says all follow from it. So any order of play works, and arrange() can put the place back after a reload.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Cat } from '../chars';
import { ease } from '../core/ease';
import type { MoodSpec } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { game, stage, type Stage } from '../game';
import type { InkGlyphs } from '../ink';
import { ink } from '../ink/app';
import { lerp, rgb, smoothstep, type V2, type V3 } from '../kit/geo';
import { APART, AT, BACK, LIGHT, SHADOW, STAKES, TERRACE } from './a1s2.data';
import { NAMES, other, Pair, seatOf, sideOf, SILL, type Cast, type Who } from './a1s2.pair';
import type { Place } from './a1s2.place';
import type { Sky, SkyKind } from './a1s2.sky';
import { discU, discX, rayU, rayWho, runU, sandU } from './a1s2.stuff';

/** The whole bronze disc of a mirror (1.72 m to its rim) takes the click and the leaf, not only the hollow in its middle: whoever hits its rim means it, and not the door behind it. */
const disc = (x: number): { at: V3; r: number } => ({ at: [x, AT.mirror[1], AT.mirror[2] + 0.55], r: 1.8 });
type Real = 'none' | 'day' | 'night' | 'both';
type RGB = [number, number, number];

/** Where she stands when she writes on the sky: beyond the sand, beside the steps. In front of the sand the leaves in her hand would cover her, in the middle the stones that rise. */
const STAND: [number, number] = [-3.2, -2];
/** Where the two stand in front of the door plates. */
const DOORSTEP = 1.45;
/** Behind this line (z) she is at the step, not on the sand. */
export const PORCH = -2.4;
/** In the end cup and fire stand in front of the other one, and between them there is a way into the light. */
const GIFT = { cup: [0.98, TERRACE, BACK + 3.42] as V3, bowl: [-0.98, TERRACE, BACK + 3.42] as V3 };
const CAT = { seat: AT.cat as V3, rock: [AT.rock[0] - 0.1, 0.62, AT.rock[2]] as V3, wall: [-11.2, 3.66, BACK - 0.5] as V3 };

/** Light, shade, mist and ink of each sky. `dusk` is only passed through, on the way from one to the other. */
type Air = Pick<MoodSpec, 'light' | 'shade' | 'fog' | 'ink'>;
export const AIR = {
  day: { light: '#fffaf0', shade: '#d3cbd8', fog: '#fbe9c8', ink: '#1b191d' },
  dusk: { light: '#f5a77f', shade: '#6a5a99', fog: '#d99a8e', ink: '#1a1424' },
  night: { light: '#5b7aae', shade: '#22334f', fog: '#51689a', ink: '#090d18' },
  fire: { light: '#f0843c', shade: '#6a2a24', fog: '#b0482a', ink: '#1d0a0c' },
  sea: { light: '#7fc6c4', shade: '#2c6a80', fog: '#5fb0b8', ink: '#08202c' },
} satisfies Record<string, Air>;
const TINTS = ['light', 'shade', 'fog', 'ink'] as const;
const airOf = (k: Real): Air => AIR[k === 'night' ? 'night' : 'day'];

export class Shrine {
  readonly g: Stage;
  readonly pair: Pair;
  readonly cat: Cat;
  real: Real = 'none';
  /** A short visit of another sky: fire, sea, stars. */
  visit: SkyKind | null = null;
  /** The sky, the mirror or the door is changing right now: no leaf goes in. */
  busy = false;
  /** Writing over the whole picture. */
  private readonly over: InkGlyphs;
  /** The same, but it belongs to the print: nothing hides it. */
  private readonly vast: InkGlyphs;
  private light_ = 0;
  private visits = 0;
  private doorJob = 0;
  private catJob = 0;
  private idle = 6;
  private still = 0;
  private spot: 'seat' | 'rock' | 'wall' | 'away' | 'fox' = 'seat';
  /** What has happened, as plain fields: conditions ask every frame. The truth is in the save (g.mark / g.is). */
  private readonly did = { sun: false, moon: false, named: false, apart: false, met: false };
  private readonly m: Partial<MoodSpec> = { sunYaw: 0, sunPitch: 58, cast: 0, night: 0, dusk: 0, split: 0 };
  private readonly tint = { light: [0, 0, 0] as RGB, shade: [0, 0, 0] as RGB, fog: [0, 0, 0] as RGB, ink: [0, 0, 0] as RGB };
  /** The four that sit in the light at the end: nobody walks through them. */
  private readonly sitting: { on: boolean }[] = [];
  /** Set by the scene: the floor behind the door; koi for the time when the sky is the sea. */
  way: { on: boolean } = { on: false };
  fish: ((on: boolean) => void) | null = null;

  constructor(readonly ctx: SceneCtx, readonly sky: Sky, readonly place: Place, who: Cast) {
    const g = (this.g = stage(ctx));
    this.pair = new Pair(ctx, g, place, who);
    this.cat = ctx.actor(who.cat, CAT.seat, 0.6); this.cat.nav = null;      // it lies on roofs and stones: whenever a floor opens or closes, everybody with a floor is put back on one
    this.over = ink.signs(ctx, 2, { big: true }); this.vast = ink.signs(ctx, 1, { big: true, layer: 'fx' });
    for (const e of [-1, 1]) this.sitting.push(ctx.nav.block({ x: e * 1.8, z: BACK + 2.45, r: 0.6 }, { on: false }), ctx.nav.block({ x: e * GIFT.cup[0], z: GIFT.cup[2], r: 0.4 }, { on: false }));
    this.recall();
    ctx.onUpdate((dt) => { this.life(dt); this.wink(dt); if (place.rays.visible) this.shade(); const lies = this.spot === 'seat' && !g.has('月'); if (place.under.visible !== lies) place.under.visible = lies; });
    ctx.on('scene:leave', () => audio.loop('river', 0, 1));       // a loop would follow her to the next place
  }
  /** Everything there is to do here, in small bites. */
  async furnish(): Promise<this> { const { ctx } = this; await ctx.breathe(); this.leaves(); await ctx.breathe(); this.puzzles(); await ctx.breathe(); this.ways(); this.toys(); await ctx.breathe(); return this; }
  /** The picture for where she is: near the step the camera comes closer, the sand needs room. */
  home(seconds = 1.7): Promise<void> { const p = this.ctx.player.pos; return this.ctx.cam.play(p.z < PORCH && Math.abs(p.x) < 10.6 ? 'porch' : 'main', seconds); }
  private mark(name: string, value: string | boolean = true): void { this.g.mark(name, value); this.recall(); this.goal_(); }
  /** One line for the book. It says what she sees, never what a sign means. */
  private goal_(): void { const d = this.did; this.g.goal(d.met ? 'goal.1-2.f' : d.apart ? 'goal.1-2.e' : d.named ? 'goal.1-2.d' : d.sun && d.moon ? 'goal.1-2.c' : d.sun || d.moon ? 'goal.1-2.b' : 'goal.1-2.a'); }
  private recall(): void { const d = this.did, { g } = this; d.sun = g.is('sun'); d.moon = g.is('moon'); d.named = g.is('named'); d.apart = g.is('apart'); d.met = g.is('met'); }
  get keeper(): Pair['keeper'] { return this.pair.keeper; }
  /** The stones hang in the air while the sand still has something to tell. */
  private get aloft(): boolean { return (this.did.sun || this.did.moon) && !this.did.named; }

  // ───────────────────────────────────────────────────────────── what she can do

  private leaves(): void {
    const { g } = this;
    // written on the two door plates, long ago
    g.sign({ id: 'door.left', text: '日', at: [-0.66, 4.05, BACK + 0.16], size: 0.72, style: 'paint', color: '#f3d58a', notice: 11 });
    g.sign({ id: 'door.right', text: '月', at: [0.66, 4.05, BACK + 0.16], size: 0.72, style: 'paint', color: '#dfe6f2', notice: 11 });
    // and on two old things at the ends of the step: a lantern nobody has lit, a basin nothing runs into
    g.sign({ id: 'lantern', text: '火', at: [AT.lamp[0], 0.66, AT.lamp[2] + 0.61], size: 0.68, style: 'paint', color: '#efe3c2', notice: 6 });
    g.sign({ id: 'basin', text: '水', at: [AT.basin[0], 0.66, AT.basin[2] + 0.66], size: 0.68, style: 'paint', color: '#efe3c2', notice: 6 });

    // [1, 2] a leaf in the ring of stones
    g.leaf({ sign: '日', at: [AT.leaf[0], 1.15, AT.leaf[2]], size: 0.95, lean: 0.35, thing: 'leaf in the sand' });
    // [4] the cat keeps the second one warm until there is a better place to lie
    g.leaf({ sign: '月', at: [AT.cat[0], 1.45, AT.cat[2] + 0.25], size: 0.9, lean: 0.75, thing: 'warm place under the little roof', when: () => this.did.sun && this.spot !== 'seat' });
    // [5, 6] what the shadows write can be pulled off the ground
    this.peel('火', 'day', SHADOW.fire as V3); this.peel('水', 'night', SHADOW.water as V3);

  }
  private puzzles(): void {
    const { g, ctx } = this, up = AT.mirror;
    // [3 to 7] the mirror. One hollow that takes any leaf, as often as she likes
    g.ring({
      id: 'sky', at: [up[0], up[1], up[2] + 0.55], r: 0.86, foot: disc(0), drawn: false, stand: STAND, thing: 'big round mirror', when: () => !this.did.apart && !this.busy, soon: () => !this.did.apart && this.busy,
      wants: () => (!this.did.sun ? (g.has('日') ? ['日'] : null) : !this.did.moon ? (g.has('月') ? ['月'] : null) : !g.has('水') && this.real !== 'night' ? ['月'] : !g.has('火') && this.real !== 'day' ? ['日'] : null),
      signs: { 日: () => this.write('day'), 月: () => this.write('night'), 火: () => this.show('fire'), 水: () => this.show('sea'), 川: () => this.show('stars') },
      // anything else she knows: the disc does its best to be that for two seconds
      other: async (sign, made) => { if (made || !g.knows(sign) || !game.gag) return false; await game.gag(sign, { at: [up[0], up[1], up[2] + 0.5], size: 1.8, ctx }); return true; },
      about: { verb: 'write on the sky', needs: '日, 月', kanji: 'a word is a switch: 日 makes it day, 月 makes it night', funny: '火 sets the sky on fire, 水 floods it' },
    });

    // [8, 9] who is who, and what is what
    const [sd, sn, sc, sf] = STAKES, tag = { size: 0.95, cord: 0.12 };
    g.set({
      id: 'step', flood: { seconds: 2.6, reach: 30 },
      about: { verb: 'say what the two keep doing for each other', needs: '日, 月, 火, 水', kanji: 'the sand writes 火 by day, when a fire burns there, and 水 by night, when the cup is full', funny: 'the cat yawns, a stone turns over' },
      tags: [
        { id: 'fire', is: '火', ...tag, at: [sf[0], sf[2], sf[1]], thing: 'bowl on the step', joke: [AT.fire[0], TERRACE + 0.7, AT.fire[2] + 0.8], from: [AT.fire[0], TERRACE + 1, AT.fire[2]], stand: [4.55, BACK + 5.75], clue: { at: SHADOW.fire as V3, name: 'sand' } },
        { id: 'cup', is: '水', ...tag, at: [sc[0], sc[2], sc[1]], thing: 'cup on the step', joke: [AT.cup[0], TERRACE + 0.6, AT.cup[2] + 0.3], from: [AT.cup[0], TERRACE + 0.8, AT.cup[2]], stand: [-4.55, BACK + 5.75], clue: { at: SHADOW.water as V3, name: 'sand' } },
        { id: 'round', is: '日', ...tag, at: [sd[0], sd[2], sd[1]], thing: 'round stone', joke: { pos: this.keeper.day.pos, lift: 1 }, from: [AT.day[0], TERRACE + 1, AT.day[2]], stand: [-7.1, BACK + 5.4], clue: { at: AT.mirror as V3, name: 'mirror' } },
        { id: 'thin', is: '月', ...tag, at: [sn[0], sn[2], sn[1]], thing: 'thin stone', joke: { pos: this.keeper.night.pos, lift: 1 }, from: [AT.night[0], TERRACE + 1, AT.night[2]], stand: [7.1, BACK + 5.4], clue: { at: AT.mirror as V3, name: 'mirror' } },
      ],
      wrong: (miss) => { if (miss & 1) void this.cat.play('yawn'); else void this.turnStone(); },
      right: (s) => ctx.cutscene(async () => {
        void ctx.cam.play('main', 1.6); await ctx.wait(0.4);
        void this.flare(); await s.give('fire'); await ctx.wait(0.15);
        void this.spill(true); await s.give('cup');
        void s.give('round'); if (this.real === 'day') void this.keeper.day.play('joy'); await ctx.wait(1.3);
        void s.give('thin'); if (this.real === 'night') void this.keeper.night.play('joy'); await ctx.wait(1.5);
        audio.folk(3);
      }),
      // [10] the stones have said everything: they come down and are a path to the door
      done: () => { this.mark('named'); audio.sfx('pebbles', { gain: 0.7 }); void this.swarm(false, 3); void this.tryDoor(); },
    });
    g.hint({
      id: 'door', open: () => this.did.named && !this.did.apart && !this.busy, about: { verb: 'let the other one try, too', needs: '日 / 月 in the mirror', kanji: 'each pushes under his own sign', funny: 'asleep with the forehead on the door' },
      look: () => ({ at: [0, SILL, BACK + 1], thing: 'door' }), think: () => ({ a: seatOf('day'), aName: 'round stone', b: seatOf('night'), bName: 'thin stone' }),
      show: () => { const r = g.rings[0]; if (!this.busy) void g.bring(r.slots[0], this.real === 'day' ? '月' : '日'); },
    });

  }
  private ways(): void {
    const { g, ctx } = this, up = AT.mirror;
    // [11, 12] two hollows side by side
    g.ring({
      id: 'both', slots: [[-APART, up[1], up[2] + 0.55], [APART, up[1], up[2] + 0.55]], r: 0.86, foot: [disc(-APART), disc(APART)], drawn: false, stand: STAND, thing: 'pair of mirrors', when: () => this.did.apart && !this.did.met && !this.busy, soon: () => this.did.apart && !this.did.met && this.busy,
      wants: ['日', '月'], melt: 'ink', clue: { at: [0, SILL, BACK + 1], name: 'door' },
      makes: { 明: async (a) => { await this.bright(); a.ring.solved(); } },
      put: (sign, ring) => { const [a, b] = ring.hollows.save.in; if (a && b) return; if (sign === '日' && this.real !== 'day') void this.turn('day'); else if (sign === '月' && this.real !== 'night') void this.turn('night'); },
      other: (sign, made) => (made ? false : this.twice(sign)),
      about: { verb: 'write two words into one sky', needs: '日 + 月', kanji: 'sun and moon side by side are one character: 明, bright', funny: 'two suns: very hot for two seconds' },
    });

    // While the sky is changing no leaf goes in. A click on a mirror is not lost, and it does not send her to the door behind it: her turn comes when the light is there.
    const later = (id: string, dx: number, when: () => boolean): void => {
      ctx.interact({ id: `later:${id}`, ...disc(dx), remote: true, quiet: true, priority: -0.4, when: () => this.busy && !this.did.met && when(), use: async () => { await ctx.until(() => !this.busy); const i = ctx.items.get(id); if (i?.active && !ctx.gone) void ctx.app.use(i); } });
      const t = g.targets.find((x) => x.id === id); if (t) g.alias(`later:${id}`, t);
    };
    later('ring:sky', 0, () => !this.did.apart); later('ring:both/0', -APART, () => this.did.apart); later('ring:both/1', APART, () => this.did.apart);

    // The door is open, and the two halves of the mirror still do as they are told: a sea, a river of stars, a sky on fire. Nobody needs that any more, so now it is a toy
    const SKIES: Readonly<Record<string, SkyKind>> = { 火: 'fire', 水: 'sea', 川: 'stars' };
    for (const [i, dx] of [-APART, APART].entries()) {
      const at: V3 = [dx, up[1], up[2] + 0.55], on = (): boolean => this.did.met && !this.busy && !this.visit && !this.gone;
      g.addTarget({ id: `tag:toy/${i}`, pos: new Vector3(...at), r: 1.1, foot: { pos: new Vector3(...disc(dx).at), r: disc(dx).r }, size: 0.95, cord: 0, purpose: 'set', stand: [Math.sign(dx) * 3.2, STAND[1]], knot: () => [at[0], at[1] + 0.35, at[2] + 0.1], active: on, soon: () => this.did.met && !this.gone, text: () => '', current: () => null,
        take: async (item, sheet) => { const c = game.bag.glyph(item), kind = SKIES[c]; sheet.free(); if (kind) await this.show(kind); else if (c && game.lex.knows(c) && game.gag) await game.gag(c, { at, size: 1, ctx }); else g.fox.shrug(); } });
    }

    // a secret: from the mossy stone the sun stands in the middle of the pine
    let there = 0;
    const eye: V3 = [AT.look[0], 1.5, AT.look[2]], heart: V3 = [AT.pine[0] + 0.9, 6.4, AT.pine[2]], east = g.look({
      id: 'east', at: [AT.look[0], 0.12, AT.look[2]], mossy: true, when: () => (this.real === 'day' || this.did.met) && !this.visit && !this.busy, shot: { eye, look: heart, fov: 50 }, fit: { at: [lerp(eye[0], heart[0], 0.8), lerp(eye[1], heart[1], 0.8), lerp(eye[2], heart[2], 0.8)], size: 8.4 }, seconds: 1.6,
      enter: async () => { await ctx.wait(1.2); if (g.looking !== east) return; east.lay('東'); await ctx.wait(1.6); if (g.looking !== east) return; g.saw('東', 'look.east'); g.confirm('東', 'look.east', { quiet: true }); audio.cue('secret'); ctx.after(0.9, () => { if (g.looking === east) g.keep('east'); }); },
      // half way there the painted sun takes its place behind the tree, on the way back it goes home
      update: (_x, _y, dt) => { if (there >= 0 && (there += dt) > 0.8) { there = -1; this.sky.sunBehind(eye, heart, 3.3); } },
      leave: () => { east.lay(''); there = 0; ctx.after(0.4, () => this.sky.sunBehind()); },
    });

    // [13] on
    ctx.interact({ id: 'exit', at: [0, SILL + 1.5, BACK - 0.2], r: 1.7, stand: [0, BACK - 2.4], label: 'Into the light', when: () => this.did.met && !this.busy, use: () => { this.leave(); } });
    ctx.zone([[-3.4, BACK + 6.4], [3.4, BACK + 6.4], [3.4, BACK + 3], [-3.4, BACK + 3]], { enter: () => { void this.farewell(); } });
    ctx.zone([[-1.5, BACK - 1.6], [1.5, BACK - 1.6], [1.5, BACK - 4], [-1.5, BACK - 4]], { enter: () => { if (this.did.met) this.leave(); } });
  }

  /** She goes: both look up, he waves, she bows. And then they have eyes only for each other again. */
  private waved = -1;
  private async farewell(): Promise<void> {
    const { ctx, keeper: { day, night } } = this; if (!this.did.met || this.busy || ctx.time < this.waved) return; this.waved = ctx.time + 14;
    day.lookAt(ctx.player); night.lookAt(ctx.player); await ctx.wait(0.3); void day.play('wave'); await ctx.wait(0.35); void night.play('bow'); await ctx.wait(2.8); day.lookAt(night); night.lookAt(day);
  }
  private gone = false;
  private leave(): void { if (this.gone) return; this.gone = true; audio.sfx('gate'); void this.g.next(); }

  /**
   * Something the shadows have written: the end of its last stroke has come loose and rolls up. She takes it and pulls the whole sign off the ground:
   * for a moment it stands there, as tall as the gate, and the sand is empty. Then the shadows run together again.
   */
  private peel(sign: string, when: Who, at: V3): void {
    const { g, ctx } = this, there = () => this.real === when && !this.visit && !this.busy && this.aloft && !g.has(sign), tip = this.place.tips[when === 'day' ? 0 : 1], end: V3 = [tip.position.x, 0, tip.position.z]; let on = false, t = 0;
    ctx.onUpdate((dt) => {
      const now = there(); if (now !== on) { on = now; tip.visible = on; if (on) { tip.scale.setScalar(0.01); void ctx.tween(0.7, (k) => tip.scale.setScalar(Math.max(0.01, k)), ease.back); } }
      if (on) { t += dt; const gust = Math.max(0, Math.sin(t * 1.15)) ** 4; tip.rotation.z = gust * (0.26 + 0.07 * Math.sin(t * 21)); }
    });
    const pull = async () => {
      if (!there()) return;
      const S = 6.4, foot = at[2] + 2.7, s = g.sheets.add({ at: [at[0], 0.14, foot - S], glyph: sign, size: S, lean: 1.54, face: false }), { mood } = ctx; this.busy = true; tip.visible = on = false;
      // it turns about its lower edge, like a page
      const lay = (a: number): void => { s.lean = a; s.pos.y = 0.12 + S * Math.cos(a); s.pos.z = foot - S * Math.sin(a); s.touch(); };
      lay(1.54); audio.sfx('peel'); ctx.player.lookAt([at[0], 3, at[2]]);
      await ctx.tween(0.8, (k) => { s.shiver = 0.3 * (1 - k); lay(lerp(1.54, 0.12, k)); mood.set({ cast: 1 - 0.9 * k }); }, ease.back);
      g.take(sign, [at[0], 3, at[2]]); await ctx.wait(0.35);
      if (this.aloft) audio.sfx('pebbles', { gain: 0.4 }); void ctx.tween(1.3, (k) => mood.set({ cast: 0.1 + 0.9 * k }));
      await s.fly(g.hand(), 0.7, { size: 0.3, up: 0.9, lean: 0.1 }); s.free(); ctx.player.lookAt(null); ctx.player.hop(0.18);
      await ctx.wait(0.6); this.busy = false;
    };
    ctx.interact({
      id: `leaf:${sign}`, at: [at[0], 0.1, at[2] + 0.2], r: 2.6, stand: [end[0] + (when === 'day' ? 0.55 : -0.2), end[2] + 0.75], priority: 0.1, when: there,
      use: pull,
    });
    // the loose corner is what glitters: a click on it means the same
    ctx.interact({ id: `tip:${sign}`, at: [end[0], 0.25, end[2]], r: 1.0, stand: [end[0] + (when === 'day' ? 0.55 : -0.2), end[2] + 0.75], priority: 0.4, quiet: true, when: there, use: pull });
    g.hint({ id: `leaf:${sign}`, open: there, look: () => ({ at: end, thing: 'writing on the sand' }), show: () => { const i = ctx.items.get(`leaf:${sign}`); if (i) void ctx.app.use(i); } });
  }

  // ───────────────────────────────────────────────────────────── the sky

  /** 日 or 月 in the mirror. The first time she writes it stroke by stroke, after that the sky simply does it. */
  private async write(to: Who): Promise<void> {
    const { g } = this;
    if (!g.is(to === 'day' ? 'sun' : 'moon')) return this.first(to);
    if (this.real === to) { // it is so already
      if (this.visit) { await this.comeBack(); return; }
      void this.gleam(to === 'day' ? 1 : 2); if (!this.keeper[to].walking) void this.keeper[to].play('nod'); await this.ctx.wait(0.9); return;
    }
    await this.turn(to);
  }
  /** Day to night and back. */
  async turn(to: Who, seconds = 2.8): Promise<void> {
    const from = this.real; this.busy = true; this.visit = null; this.visits++; this.fish?.(false);
    this.real = to; this.mark('real', to); void this.ctx.cam.play('main', 1.3);
    audio.mood(to); audio.sfx('whoosh', { gain: 0.5 }); if (this.aloft) audio.sfx('pebbles', { gain: 0.8 });
    void this.gleam(to === 'day' ? 1 : 2); void this.sky.turn(to, seconds); void this.catTo(to);
    const last = from === 'day' || from === 'night' ? this.goodnight(from) : null;
    await this.swing(from, to, seconds);
    if (this.aloft) { audio.sfx('chime'); this.written(to); }
    await last;
    this.busy = false;
    void this.morning(to);
  }
  /** The sand says it: that is a situation of its own. */
  private written(w: Who): void { this.g.saw(w === 'day' ? '火' : '水', 'sand'); }
  private goodnight(w: Who): Promise<void> { return this.pair.goodnight(w, () => this.real !== w && this.real !== 'both', this.did.named); }
  /** While she writes 月 the sun goes down, a quarter with every stroke, and the sign on the sand runs away from it. */
  private sink(k: number): void {
    const m = this.m, e = k * k; m.sunPitch = lerp(LIGHT.pitch, 11, e); m.sunYaw = LIGHT.sun - 14 * e; m.cast = 1; m.night = m.dusk = 0; m.split = 0;
    for (const t of TINTS) { const c = this.tint[t], a = rgb(AIR.day[t]), d = rgb(AIR.dusk[t]); for (let i = 0; i < 3; i++) c[i] = lerp(a[i], d[i], k * 0.75); m[t] = c; }
    this.ctx.mood.set(m);
  }
  /** The light: the old one sinks and drags its shadows out, dusk, then the new one rises and they race home. */
  private async swing(from: Real, to: Real, seconds: number, glow = 1): Promise<void> {
    const { mood } = this.ctx, id = ++this.light_, m = this.m, a = from === 'day' ? -1 : from === 'night' ? 1 : 0, b = to === 'day' ? -1 : to === 'night' ? 1 : 0, cut = a ? 0.42 : 0.06;
    mood.wake(); const p0 = mood.num('sunPitch'), y0 = mood.num('sunYaw'), n0 = mood.num('night'), n1 = to === 'night' ? 1 : 0, s1 = to === 'both' ? 1 : 0, s0 = mood.num('split'), goal = airOf(to);
    const read = (k: (typeof TINTS)[number]): RGB => { const o: RGB = [0, 0, 0]; mood.col(k, { set: (x, y, z) => { o[0] = x; o[1] = y; o[2] = z; } }); return o; };
    const old = { light: read('light'), shade: read('shade'), fog: read('fog'), ink: read('ink') };
    await this.ctx.tween(seconds, (k) => {
      if (id !== this.light_) return;
      if (a && k < cut) { const u = k / cut, e = u * u; m.sunPitch = lerp(p0, 5, e); m.sunYaw = lerp(y0, a * (LIGHT.moon + 20), e); m.cast = 1 - smoothstep(0.55, 1, u); }
      else if (b) { const u = (k - cut) / (1 - cut), e = 1 - Math.pow(1 - u, 2.3); m.sunPitch = lerp(5, LIGHT.pitch, e); m.sunYaw = b * (LIGHT.moon + 26 * (1 - e)); m.cast = smoothstep(0, 0.2, u); }
      else { m.sunYaw = 0; m.sunPitch = 58; m.cast = 0; }
      const q = smoothstep(0.12, 0.85, k), dusk = a && b ? 4 * q * (1 - q) * glow : b && from === 'none' ? 0.8 * (1 - smoothstep(0.1, 0.9, k)) : 0;
      m.split = lerp(s0, s1, q); m.night = to === 'both' && n0 > 0.5 ? (k >= 1 ? 0 : n0) : lerp(n0, n1, q); m.dusk = 0.75 * lerp(n0, n1, q); if (to === 'both') sandU.uSand.value.y = q;
      for (const t of TINTS) { const c = this.tint[t], g = rgb(goal[t]), d = rgb(AIR.dusk[t]), o = old[t]; for (let i = 0; i < 3; i++) c[i] = lerp(lerp(o[i], g[i], to === 'both' && n0 > 0.5 ? (k >= 1 ? 1 : 0) : q), d[i], dusk * 0.85); m[t] = c; }
      mood.set(m);
    }, ease.linear);
    if (id === this.light_) this.light(to);
  }
  /** The light of a sky, at once. */
  private light(k: Real): void { STAND[0] = k === 'day' ? 3.2 : -3.2; this.ctx.mood.set(this.goal(k)); sandU.uSand.value.y = k === 'both' ? 1 : 0; sandU.uSand.value.z = 0; }
  private goal(k: Real): Partial<MoodSpec> { const sun = k === 'day' || k === 'night'; return { ...airOf(k), sunYaw: k === 'day' ? LIGHT.sun : k === 'night' ? LIGHT.moon : 0, sunPitch: sun ? LIGHT.pitch : 58, cast: sun ? 1 : 0, night: k === 'night' ? 1 : 0, dusk: k === 'night' ? 0.75 : 0, split: k === 'both' ? 1 : 0, sparks: 0 }; }
  private wink_ = 1.5;
  /** Nothing says that the mirror takes a leaf. So it winks at the one she carries for it: now and then, and oftener when she holds one in her hand. */
  private wink(dt: number): void {
    const { ctx, g, did } = this; if (this.busy || this.visit || ctx.app.input.locked || !(did.sun ? !did.moon && g.has('月') : g.has('日')) || (this.wink_ -= dt) > 0) return;
    this.wink_ = game.held() ? 2.4 : 5.5; const l = discU[0].value, r = discU[1].value, a = l.x; l.y = r.y = did.sun ? 2 : 1; audio.sfx('chime', { gain: 0.14 });
    void ctx.tween(1.5, (k) => { if (!this.busy) l.x = r.x = a + (1 - a) * 0.85 * Math.sin(k * Math.PI); }, ease.linear); fx?.sparkle([AT.mirror[0] + 0.7, AT.mirror[1] + 0.8, AT.mirror[2] + 0.6], { size: 1.2, n: 6 });
  }
  /** The disc lights up and keeps a little of it. */
  private async gleam(kind: number): Promise<void> {
    const l = discU[0].value, r = discU[1].value; l.y = r.y = kind;
    await this.ctx.tween(0.5, (k) => { l.x = r.x = Math.max(l.x, k); }, ease.out);
    await this.ctx.wait(0.8);
    const to = this.rest; await this.ctx.tween(1.4, (k) => { l.x = r.x = lerp(1, to, k); });
  }
  private get rest(): number { return this.real === 'none' ? 0 : 0.5; }
  /** Stones up, or down again. */
  private swarm(up: boolean, seconds: number): Promise<void> { const s = this.place.stones, a = s.up, b = up ? 1 : 0; if (a === b) return Promise.resolve(); return this.ctx.tween(seconds, (k) => s.lift(lerp(a, b, k)), ease.linear); }

  /** 火, 水, 川 up there: six seconds of another sky, then the last real one comes back. */
  private async show(kind: SkyKind): Promise<void> {
    const { ctx, sky } = this, l = discU[0].value, r = discU[1].value;
    l.y = r.y = kind === 'fire' ? 3 : kind === 'sea' ? 4 : 5;
    if (this.real === 'none') { await ctx.tween(1.2, (k) => { l.x = r.x = Math.sin(k * Math.PI) * 0.7; }); return; }       // no sun yet: a flicker, no more
    const mine = ++this.visits, back = this.real; this.light_++;
    this.busy = true; this.visit = kind; void ctx.cam.play('main', 1.3);
    void ctx.tween(0.4, (k) => { l.x = r.x = Math.max(l.x, k); });
    audio.sfx(kind === 'fire' ? 'fire' : kind === 'sea' ? 'pool' : 'sparkle'); if (kind === 'stars') { audio.cue('secret'); this.mark('river'); }
    const M: Partial<MoodSpec> = kind === 'fire' ? { ...AIR.fire, night: 0.7, cast: 0, split: 0, sparks: 0.7 } : kind === 'sea' ? { ...AIR.sea, night: 0.6, cast: 0, split: 0 } : { ...AIR.night, night: 1, dusk: 0.75, cast: 0, split: 0 };
    void ctx.mood.to(M, 1.3);
    if (kind === 'sea') void ctx.tween(1.3, (k) => { sandU.uSand.value.z = k; });
    if (kind === 'fire') { void this.cat.play('wash'); if (back !== 'both') void this.keeper[back].play('surprise'); } else if (kind === 'sea') this.fish?.(true);
    await sky.turn(kind, 1.5);
    this.busy = false; if (kind !== 'fire') ctx.after(1.6, () => { if (mine === this.visits) this.g.keep(kind); });
    ctx.after(6, () => { if (mine === this.visits) void this.comeBack(); });
  }
  /** The last real sky returns. */
  private async comeBack(): Promise<void> {
    const { ctx } = this, back = this.real, id = ++this.light_, l = discU[0].value, r = discU[1].value, wet = sandU.uSand.value.z; this.visits++;
    this.fish?.(false); this.busy = true; if (wet) void ctx.tween(1.4, (k) => { sandU.uSand.value.z = wet * (1 - k); });
    void this.sky.turn(back, 1.6); void ctx.mood.to(this.goal(back), 1.6); void ctx.tween(1.4, (k) => { l.x = r.x = lerp(1, this.rest, k); l.y = r.y = back === 'day' ? 1 : 2; });
    await ctx.wait(1.65); this.visit = null; this.busy = false; if (id === this.light_) this.light(back);
  }

  // ───────────────────────────────────────────────────────────── the first time (states 3 to 6)

  private first(to: Who): Promise<void> {
    const { ctx, sky, g, pair } = this, k = pair.keeper[to];
    return ctx.cutscene(async () => {
      this.busy = true; let up: Promise<void> | null = null;
      void ctx.cam.play('main', 1.2); sky.paint(to);
      // four strokes the size of the sky
      await g.brush(to === 'day' ? '日' : '月', {
        live: true, at: [AT.mirror[0], AT.mirror[1], AT.mirror[2] + 0.6], size: 1.7,
        stroke: (i) => { audio.sfx('flood', { gain: 0.35, pitch: i * 2 }); void ctx.tween(0.75, (q) => { sky.stroke(i, q); if (this.real === 'day' && to === 'night') this.sink((i + q) / 4); }, ease.out); },
        hooks: { leave: () => { up = this.sunrise(to); } },
      });
      await (up ?? this.sunrise(to));
      this.mark(to === 'day' ? 'sun' : 'moon'); this.busy = false;
      // hold on the sign (nobody has ever seen shadows write), then go and see who has woken up
      await ctx.wait(3);
      void ctx.cam.play(to === 'day' ? 'dawn' : 'step', 1.9); await ctx.wait(0.8);
      await pair.wake(to, 1.4); if (to === 'day') { void this.catTo('day'); await k.play('pat', { speed: 1.7 }); }
      // there is something over there that was not there before
      k.lookAt(to === 'day' ? [AT.fire[0], TERRACE + 1, AT.fire[2]] : [AT.cup[0], TERRACE + 0.8, AT.cup[2]]); void k.play('surprise', { speed: 1.5 }); await ctx.wait(0.6);
      void ctx.cam.play(to === 'day' ? 'fire' : 'cup', 1.6); await pair.visit(to, 3.8);
      // and beside it somebody, fast asleep. He leaves a note
      void g.tell(to === 'day' ? 's12.arrive' : 's12.miss'); await pair.say(to, '人？'); await ctx.wait(0.25); for (const n of NAMES[to]) await pair.say(to, n);
      await ctx.wait(0.35); void pair.send(to, 'seat', 2); await this.home();
    });
  }
  /** The wow: the disc turns gold, the light comes over the wall, the stones rise, and sixty shadows race across the sand until they are a sign. */
  private async sunrise(to: Who): Promise<void> {
    const { ctx, sky } = this, from = this.real, r = ctx.reveal;
    this.mark('real', to); this.real = to; this.light_++;
    void this.gleam(to === 'day' ? 1 : 2);
    void ctx.tween(1.5, (k) => sky.soak(k), ease.soft).then(() => sky.jump(to));
    if (from === 'none') { r.set(0, 0); void r.flood(0, [AT.mirror[0], AT.mirror[1] - 4, AT.mirror[2]], { seconds: 3, reach: 64 }); audio.cue('colour'); }
    const last = from === 'day' || from === 'night' ? this.goodnight(from) : null;
    if (from === 'day') void this.catTo('night');
    void ctx.tween(1.9, (k) => { const e = ease.out(k), s = 1 - ease.in(k); if (to === 'day') sky.rise(e, from === 'night' ? s : 0); else sky.rise(from === 'day' ? s : 0, e); }, ease.linear);
    await ctx.wait(0.45);
    audio.mood(to); audio.sfx('pebbles');
    if (from === 'none') { if (to === 'day') void this.pair.fire(1, 0.8); else this.pair.cup(true); }
    void this.swarm(true, 2.5); ctx.after(0.7, () => { void ctx.cam.play('crane', 2.5, ease.inOut); });
    await this.swing(from, to, 3, to === 'night' ? 0.55 : 1);
    await last;
    audio.sfx('chime'); audio.sfx('stamp', { gain: 0.5 }); ctx.cam.shake(0.12, 0.3); this.written(to);
  }

  // ───────────────────────────────────────────────────────────── the step

  /** Somebody wakes up on an ordinary day or night, and goes to see what has been left there. */
  private async morning(w: Who): Promise<void> {
    const { pair } = this, ok = () => this.real === w && !this.ctx.gone && !this.did.met; this.idle = 9;
    await pair.wake(w, 1.5); if (!ok()) return;
    if (this.did.named) void this.tryDoor(); else if (pair.at[w] === 'seat') void pair.visit(w, 2.4);
  }
  /** Fire comes back: the bowl flares, whatever the hour. From now on it never goes quite out. */
  private async flare(): Promise<void> { const { pair } = this, on = this.real === 'day'; audio.sfx('fire'); fx?.sparkle([AT.fire[0], TERRACE + 1.8, AT.fire[2]], { size: 1.3, n: 9 }); await pair.fire(1.9, 0.5); await pair.fire(on ? 1 : 0.6, 0.9); }
  /** Water comes back: over the rim, down the step and once around the sand. */
  private async spill(live: boolean): Promise<void> {
    const { place, ctx } = this; this.pair.cup(true); place.spill.visible = place.ring.visible = true; if (live) ctx.after(1.2, () => { place.basin.visible = true; fx?.water([AT.basin[0], 1.2, AT.basin[2]], { n: 8, size: 0.5, quiet: true }); }); else place.basin.visible = true;
    if (!live) { runU.spill.value = runU.ring.value = 1; audio.loop('river', 0.2); return; }
    audio.sfx('splash', { gain: 0.6 }); audio.loop('river', 0.25, 2);
    await ctx.tween(1.5, (k) => { runU.spill.value = k; }, ease.in);
    await ctx.tween(3, (k) => { runU.ring.value = k; }, ease.soft);
  }

  // ───────────────────────────────────────────────────────────── the door (10 to 13)

  /** Whoever is awake tries the door. A finger's width. It needs two. */
  private async tryDoor(): Promise<void> {
    const { ctx, g, place, pair } = this, w = this.real; if ((w !== 'day' && w !== 'night') || this.did.met) return;
    const job = ++this.doorJob, k = pair.keeper[w], e = sideOf(w), leaf = place.doors[w === 'day' ? 0 : 1], ok = () => job === this.doorJob && this.real === w && !this.did.met && !ctx.gone;
    await ctx.wait(0.9); if (!ok()) return;
    if (pair.at[w] !== 'door' || k.walking) { k.lookAt([0, SILL + 2, BACK]); await ctx.wait(0.5); if (!ok() || !(await pair.send(w, 'door', 1.9)) || !ok()) return; }
    void k.turnTo(Math.PI); await ctx.wait(0.3);
    const push = async () => {
      k.settle('push'); await ctx.wait(0.55); audio.sfx('creak', { gain: 0.6 });
      await ctx.tween(0.9, (q) => { leaf.rotation.y = e * 0.055 * Math.sin(q * Math.PI * 0.5); }); await ctx.wait(0.45);
      void ctx.tween(0.3, (q) => { leaf.rotation.y = e * 0.055 * (1 - q); }, ease.in).then(() => audio.sfx('thud', { gain: 0.5 }));
      k.settle('stand'); await ctx.wait(0.55);
    };
    // over there: the other handle, and a heap that snores
    const look = async () => { await k.turnTo(-e * Math.PI * 0.62); k.lookAt(this.keeper[other(w)]); await ctx.wait(0.8); await pair.say(w, '人？', 3); await ctx.wait(0.7); k.lookAt(null); void k.turnTo(Math.PI); };
    if (this.did.apart) { if (ok()) await push(); return; }      // now it is her turn: he tries once, and the picture and the mirrors stay hers
    if (!g.is(`push.${w}`)) {
      if (!ok()) return; this.busy = true;
      await ctx.cutscene(async () => { void ctx.cam.play('door', 1.6); await push(); await look(); });
      this.mark(`push.${w}`); this.busy = false;
      if (g.is(`push.${other(w)}`)) { await this.open(); return; }
      await this.home();
    }
    for (let i = 0; ok() && !this.did.apart; i++) { await ctx.wait(9); if (!ok() || this.did.apart) return; if (i > 0) { await this.open(); return; } await push(); }
  }
  /** A line of light runs down the mirror. It was two all the time. */
  private async open(): Promise<void> {
    const { ctx, g } = this; if (this.did.apart || this.busy) return;
    this.busy = true;
    await ctx.cutscene(async () => {
      void ctx.cam.play('mirror', 1.7); await ctx.wait(1.3);
      const l = discU[0].value, r = discU[1].value; audio.sfx('rin');
      await ctx.tween(0.9, (k) => { l.z = r.z = k; l.x = r.x = Math.max(l.x, k * 0.8); }); await ctx.wait(0.35);
      audio.sfx('gate', { gain: 0.7 });
      await ctx.tween(1.4, (k) => { this.apart(k); l.z = r.z = 1 - k; }, ease.inOut);
      audio.sfx('chime'); this.mark('apart'); await ctx.wait(0.8);
      await this.home();
    });
    this.busy = false;
  }
  private apart(k: number): void {
    const { discs, clouds } = this.place, z = AT.mirror[2];
    for (const i of [0, 1] as const) { const x = (i ? 1 : -1) * APART * k; discs[i].position.x = clouds[i].position.x = x; discX[i].value = x; }
    discs[0].position.z = z + 0.24 * (1 - 0.5 * k); discs[1].position.z = z + 0.12 * k;
  }
  /** Two suns, or two moons. */
  private async twice(sign: string): Promise<boolean> {
    const { ctx } = this, w = this.real; if (w !== 'day' && w !== 'night') return false;
    if (sign === '日') { // very hot for two seconds
      audio.sfx('fire'); void this.keeper[w].play('faint'); void this.cat.play('wash');
      await ctx.mood.to({ ...AIR.fire, night: 0.35 }, 0.4); await ctx.wait(1.4); await ctx.mood.to(this.goal(this.real), 0.5);
    } else if (sign === '月') { audio.sfx('snore'); void this.keeper[w].play('yawn'); void this.cat.play('yawn'); await ctx.wait(1.8); } else return false;
    return true;
  }

  /** 明: day and night at once. The one minute this place has been waiting for. */
  private bright(): Promise<void> {
    const { ctx, g, sky, place, pair, keeper: { day, night } } = this, from = this.real;
    return ctx.cutscene(async () => {
      this.busy = true; this.doorJob++; this.visits++; this.real = 'both'; this.mark('real', 'both'); void ctx.cam.play('main', 1.1);
      const her = ctx.player; void her.walkTo([2.6, 0, 1.6]).then(() => { her.lookAt(day); void her.turnTo(-2.9); }); void g.fox.sit([3.7, 0, 1.4], { look: [0, 2, BACK + 3] });
      discU[0].value.y = 1; discU[1].value.y = 2; void ctx.tween(0.8, (k) => { discU[0].value.x = discU[1].value.x = Math.max(0.5, k); });
      audio.mood('both'); audio.cue('colour'); audio.sfx('whoosh');
      void sky.turn('both', 2.1); void this.swing(from, 'both', 1.9); void this.swarm(false, 1.8); void this.catTo('both');
      void ctx.name('明', [0, 4, BACK], { seconds: 3, reach: 50 });
      await ctx.wait(1.1); await this.sign();
      void ctx.cam.play('door', 2.2);                                    // both of them, each at his own end of the step
      pair.cup(true); void pair.fire(1);
      // four eyes open, and each sees that the other is awake
      for (const w of ['day', 'night'] as const) { const k = this.keeper[w]; k.stop(); k.relax(); k.settle(pair.at[w] === 'seat' ? 'sit' : 'stand'); }
      await ctx.wait(0.7);
      // music and wind hold their breath; in the silence two notes, one from each of them
      fx?.hush(2.7); await ctx.wait(0.35);
      day.lookAt(night); night.lookAt(day); void day.turnTo(1.0); void night.turnTo(-1.0);
      audio.sfx('rin', { gain: 0.4 }); audio.sfx('rin', { gain: 0.32, pitch: 12, delay: 0.62 });
      void day.play('see'); void night.play('see'); await ctx.wait(2.9);
      ctx.after(1.5, () => { void ctx.cam.play('meet', 2.8); });
      // he fetches the cup, she fetches the fire
      const go = async (w: Who) => {
        const k = this.keeper[w], e = sideOf(w), thing = w === 'day' ? place.cup : place.bowl;
        if (pair.at[w] !== 'door') { await pair.send(w, 'work', 2.2); } else { await k.walkTo([DOORSTEP * e, TERRACE, BACK + 1.72], { free: true, speed: 1.9 }); await k.walkTo([e * 2.45, TERRACE, BACK + 3.1], { free: true, speed: 2, face: e * 1.05 }); }
        void k.play('nod'); await ctx.wait(0.45);
        k.hold.add(thing); thing.position.set(0, -0.25, 0); thing.scale.setScalar(0.62); audio.sfx(w === 'day' ? 'plip' : 'light', { gain: 0.6 }); k.settle('carry');
        await k.walkTo([e * 1.3, TERRACE, BACK + 2.95], { free: true, speed: 1.2, face: -e * 1.02 }); await ctx.until(() => k.gait < 0.03); k.settle('holdOut');
      };
      await Promise.all([go('day'), go('night')]); pair.at.day = pair.at.night = 'gift';
      await ctx.wait(0.8);
      void g.tell('s12.meet');
      await ctx.wait(1.3);
      // each puts it down in front of the other, and then both bow, too deep
      this.put(place.cup, GIFT.cup); this.put(place.bowl, GIFT.bowl); day.settle('stand'); night.settle('stand');
      await ctx.wait(0.5);
      void day.play('bow'); void night.play('bow'); await ctx.wait(0.46);
      audio.sfx('knock'); ctx.cam.shake(0.18, 0.25); day.hop(0.05); night.hop(0.05); void this.person(); this.g.keep('meet'); await ctx.wait(1.6);
      void day.play('laugh'); void night.play('laugh'); await ctx.wait(1.4);
      // two handles, two people
      await Promise.all((['day', 'night'] as const).map(async (w) => { const k = this.keeper[w]; k.lookAt(null); await pair.send(w, 'door', 1.9); k.settle('push'); }));
      await ctx.wait(0.5); audio.sfx('gate'); audio.sfx('creak');
      this.mark('met'); audio.folk(3);
      void ctx.cam.play('main', 3.6);
      await this.doors(true);
      for (const w of ['day', 'night'] as const) { const k = this.keeper[w], e = sideOf(w); void (async () => { await k.walkTo([e * 1.8, TERRACE, BACK + 2.45], { free: true, speed: 1.6, face: -e * 0.32 }); await ctx.until(() => k.gait < 0.03); k.settle('sit'); k.lookAt(this.keeper[other(w)]); })(); }
      await ctx.wait(0.6);
      this.busy = false; g.fox.follow();
    });
  }
  /** 明 as large as the picture: its left half lies on the day, its right half on the night. */
  private async sign(): Promise<void> {
    const { ctx } = this, s = this.vast, i = s.add('明', { position: [0.35, 5.3, -3], size: 16.5, style: 'paint', color: [1, 0.975, 0.86], progress: 0, opacity: 0.66 });
    audio.sfx('sparkle'); await ctx.tween(1.6, (k) => s.setProgress(i, k), ease.soft); await ctx.wait(0.55);
    void ctx.tween(0.9, (k) => s.setOpacity(i, 0.66 * (1 - k) * (1 - k)));
  }
  /** 人. No question mark: two backs that lean on each other. For a moment the brush draws it right over them. */
  private async person(): Promise<void> {
    const { ctx } = this, s = this.over, i = s.add('人', { position: [0.05, TERRACE + 1.55, BACK + 3.9], size: 3.5, style: 'paint', color: [1, 0.93, 0.72], progress: 0, opacity: 0.94 });
    audio.sfx('stamp'); await ctx.tween(0.7, (k) => s.setProgress(i, k), ease.out); await ctx.wait(0.9); await ctx.tween(0.9, (k) => s.setOpacity(i, 0.94 * (1 - k))); s.setOpacity(i, 0);
  }
  private put(thing: Place['cup'], at: V3): void { this.place.doors[0].parent!.add(thing); thing.position.set(at[0], at[1], at[2]); thing.rotation.set(0, 0, 0); thing.scale.setScalar(0.8); }
  /** The door swings back and light falls out. */
  private async doors(live: boolean): Promise<void> {
    const { doors: [a, b], light, rays } = this.place, set = (k: number) => { a.rotation.y = -1.45 * k; b.rotation.y = 1.45 * k; rayU.value = k; };
    light.visible = rays.visible = true; this.way.on = true; for (const b of this.sitting) b.on = true;
    for (const id of ['door.left', 'door.right']) this.g.signs.entry(`sign:${id}`)?.opacity(0);
    if (live) await this.ctx.tween(2.6, set, ease.inOut); else set(1);
  }

  /** Everybody who stands in the light of the open door throws a long shadow. */
  private shade(): void {
    const a = rayWho.value, { keeper: { day, night }, g, ctx } = this;
    a[0] = day.pos.x; a[1] = day.pos.z; a[2] = 0.72; a[3] = 1; a[4] = night.pos.x; a[5] = night.pos.z; a[6] = 0.42; a[7] = 1;
    a[8] = ctx.player.pos.x; a[9] = ctx.player.pos.z; a[10] = 0.3; a[11] = 1; a[12] = g.fox.body.pos.x; a[13] = g.fox.body.pos.z; a[14] = 0.16; a[15] = g.fox.here ? 1 : 0;
  }

  // ───────────────────────────────────────────────────────────── the cat

  /** Sun: the warm rock, straight across the raked sand. Moon: a pair of eyes on the wall. */
  private async catTo(k: Real): Promise<void> {
    const { cat, ctx } = this, job = ++this.catJob, ok = () => job === this.catJob && !ctx.gone;
    if (k === 'night') { await ctx.wait(1.1); if (ok()) this.catAt('wall'); return; }
    if (this.spot === 'rock') return;
    if (this.spot === 'wall') { await ctx.wait(1.1); if (ok()) this.catAt('rock'); return; }
    if (this.spot === 'seat') { cat.settle('stand'); await cat.play('stretch', { speed: 1.2 }); if (!ok()) return; cat.hop(0.3); await cat.walkTo([AT.cat[0] + 1.6, 0, AT.cat[2] + 1.3], { free: true, speed: 2.2 }); if (!ok()) return; }
    this.spot = 'away'; this.g.progress();
    // right through the sign, of course
    for (const p of [[-7.6, 0, 2.4], [SHADOW.fire[0] - 1.6, 0, SHADOW.fire[2] + 0.4], [SHADOW.fire[0] + 2.4, 0, SHADOW.fire[2] - 0.4], [AT.rock[0] - 1.9, 0, AT.rock[2] + 0.2]] as V3[]) { await cat.walkTo(p, { free: true, speed: 2.4 }); if (!ok()) return; }
    cat.hop(0.45); await cat.walkTo(CAT.rock, { free: true, speed: 2.2 }); if (!ok()) return;
    await cat.turnTo(0.9); if (!ok()) return;
    this.spot = 'rock'; cat.settle('lie');
  }
  private catAt(s: 'seat' | 'rock' | 'wall'): void {
    const c = this.cat, p = CAT[s]; this.spot = s; c.stop(); c.relax(); c.place(p, s === 'seat' ? 0.6 : s === 'rock' ? 0.9 : 0.15);
    c.settle(s === 'rock' ? 'lie' : 'loaf'); c.shine = s === 'wall' ? 1 : 0;
  }
  /** Because it is paper. Whenever the fox sits still, the cat has an idea. */
  private async onFox(): Promise<void> {
    const { cat, ctx, g } = this, job = ++this.catJob, fox = g.fox, ok = () => job === this.catJob && !ctx.gone;
    this.spot = 'fox'; cat.settle('stand'); cat.hop(0.3); await cat.walkTo([AT.rock[0] - 1.9, 0, AT.rock[2] + 0.2], { free: true, speed: 2.2 }); if (!ok()) return;
    const sat = !fox.body.walking && (await cat.sitOn(fox.body as never)); if (!ok()) return;
    if (sat) { audio.sfx('purr'); await ctx.wait(3.2); if (ok()) cat.getUp(); void fox.do('shake'); await ctx.wait(0.8); void fox.do('offended'); }
    if (ok()) { this.spot = 'away'; void this.catTo('day'); }
  }

  // ───────────────────────────────────────────────────────────── small things

  /** What people do when nobody asks them for anything. */
  private life(dt: number): void {
    const { ctx, g } = this; if (ctx.app.input.locked) return;
    const w = this.real === 'day' || this.real === 'night' ? this.real : null;
    if ((this.idle -= dt) < 0) {
      this.idle = 6 + ((ctx.time * 7.3) % 7); const r = (ctx.time * 3.71) % 1;
      if (w && !this.busy && !this.visit && !this.did.named && (r < 0.72 || this.spot !== 'rock')) this.pair.idle(w, (r * 7.7) % 1);
      else if (this.spot === 'rock') void this.cat.play(r < 0.86 ? 'wash' : 'stretch');
    }
    const f = g.fox, quiet = this.spot === 'rock' && f.here && !f.body.walking && !ctx.player.walking; this.still = quiet ? this.still + dt : Math.min(0, this.still);
    if (this.still > 9) { this.still = -70; void this.onFox(); }
  }
  private async turnStone(): Promise<void> { const p = this.place.stones.loose, y = p.position.y; audio.sfx('tick'); await this.ctx.tween(1.3, (k) => { p.rotation.z = k * Math.PI * 2; p.position.y = y + Math.sin(k * Math.PI) * 0.35; }, ease.soft); p.rotation.z = 0; p.position.y = y; }
  private toys(): void {
    const { ctx, cat, g } = this; let n = 0;
    const act = async (a: string) => { await (ctx.player as unknown as { play?: (a: string) => Promise<boolean> }).play?.(a); };
    // everybody wants to stroke the cat: close enough to see what it thinks of that, and what it is lying on
    const stroke = async () => {
      const seat = this.spot === 'seat'; n++; void ctx.cam.play(seat ? 'hut' : 'rock', 1.1); await ctx.wait(0.75);
      void act('reach'); await ctx.wait(0.45); audio.sfx('purr');
      // under its roof it stays down (a yawn would hide its face behind the tiles) and works on the leaf below it; in the sun it has room
      if (!seat) await cat.play(n % 2 ? 'yawn' : 'stretch'); else if (n % 2) { cat.settle('knead'); for (let i = 0; i < 4; i++) { audio.sfx('leaf', { gain: 0.35, pitch: i % 2 ? 2 : -1 }); await ctx.wait(0.6); } if (this.spot === 'seat') cat.settle('loaf'); } else { void cat.play('one'); await ctx.wait(2.1); }
      await ctx.wait(0.5); await this.home(1.3);
    };
    ctx.interact({ id: 'cat', at: cat, lift: 0.45, r: 0.95, stand: [AT.cat[0] + 1.45, AT.cat[2] + 1.5], priority: 0.15, when: () => this.spot === 'seat', use: stroke });
    ctx.interact({ id: 'cat.rock', at: cat, lift: 0.3, r: 0.95, stand: [AT.rock[0] - 2.05, AT.rock[2] + 0.9], priority: 0.15, when: () => this.spot === 'rock', use: stroke });
    for (const w of ['day', 'night'] as const) {
      const k = this.keeper[w];
      ctx.interact({ id: w === 'day' ? 'round' : 'thin', at: k, lift: 1.2, r: 0.95, near: 2, priority: -0.1, use: async () => {
        void act('bow'); n++;
        if (this.real !== w && this.real !== 'both') { audio.sfx('snore'); await k.play('tip'); return; }
        k.lookAt(ctx.player); await ctx.wait(0.5); await k.play(n % 3 === 0 ? 'wave' : n % 3 === 1 ? 'bow' : 'nod'); k.lookAt(null);
      } });
    }
    ctx.interact({ id: 'door', at: [0, SILL + 1.2, BACK + 0.1], r: 0.95, stand: [0, BACK + 1.5], priority: -0.2, when: () => !this.did.met && !this.busy, use: async () => {
      await act('knock'); audio.sfx('knock');
      // two leaves of stone, two rings: they shiver, and stay shut
      const [l, r] = this.place.doors, a = l.rotation.y, b = r.rotation.y; audio.sfx('rin', { gain: 0.25 }); void ctx.tween(0.7, (q) => { const o = Math.sin(q * Math.PI * 9) * (1 - q) * 0.022; l.rotation.y = a - o; r.rotation.y = b + o; }, ease.linear); fx?.dust([0, SILL + 0.1, BACK + 0.7], 'ground', { n: 6, size: 0.22 });
      await ctx.wait(0.7);
      const w = this.real; if (w === 'day' || w === 'night') { const k = this.keeper[w]; k.lookAt(ctx.player); await k.play('shake'); k.lookAt(null); }
    } });
    // Four old things that wait for their word. Whoever knocks on one gets an answer: dry, cold, hollow; and later water, fire, a ring on the moon.
    const { cup, bowl } = this.place, full = () => this.did.named, thing = (id: string, at: V3, r: number, stand: V2, use: () => Promise<void>, when: () => boolean = () => true) => ctx.interact({ id, at, r, stand, priority: -0.25, when: () => !this.did.met && when(), use });
    const rock = (m: { rotation: { z: number } }, by: number) => ctx.tween(0.9, (q) => { m.rotation.z = Math.sin(q * Math.PI * 5) * (1 - q) * by; }, ease.linear);
    thing('old.basin', [AT.basin[0] - 0.25, 1.5, AT.basin[2]], 0.95, [AT.basin[0] + 0.15, AT.basin[2] + 1.5], async () => {
      void act('peek'); await ctx.wait(0.5); const y = 1.16, x = AT.basin[0], z = AT.basin[2];
      if (full()) { fx?.water([x, 1.25, z], { n: 9, size: 0.45, quiet: true }); audio.sfx('splash', { gain: 0.4 }); await ctx.wait(0.8); return; }
      audio.sfx('knock', { pitch: 7, gain: 0.6 }); await ctx.wait(0.45); fx?.drip([x - 0.1, 1.6, z - 0.05], { floor: y, size: 0.09 }); await ctx.wait(0.4); audio.sfx('plip', { gain: 0.5 }); fx?.ring([x - 0.05, y, z], { size: 0.4 }); await ctx.wait(0.8);      // the last drop
    });
    thing('old.lamp', [AT.lamp[0], 2.35, AT.lamp[2]], 0.95, [AT.lamp[0] - 0.15, AT.lamp[2] + 1.5], async () => {
      void act('reach'); await ctx.wait(0.6);
      if (full()) { audio.sfx('light', { gain: 0.5 }); fx?.sparkle([AT.lamp[0], 2.5, AT.lamp[2] + 0.4], { size: 0.8, n: 7 }); await ctx.wait(0.8); return; }
      audio.sfx('snuff', { gain: 0.6 }); fx?.puff([AT.lamp[0], 2.45, AT.lamp[2] + 0.45], { size: 0.5, n: 6, color: '#8d867b' }); await ctx.wait(0.5); await act('shake');      // cold soot
    });
    thing('old.cup', [AT.cup[0], TERRACE + 0.6, AT.cup[2]], 0.6, [AT.cup[0] + 0.95, AT.cup[2] - 0.1], async () => {
      void act('reach'); await ctx.wait(0.5); const at: V3 = [AT.cup[0], TERRACE + 1.02, AT.cup[2]];
      if (this.pair.full) { audio.sfx('plip'); fx?.ring(at, { size: 0.5, n: 3 }); void rock(cup, 0.02); await ctx.wait(0.9); return; }
      await this.pair.lift(); fx?.dust([AT.cup[0] + 0.2, TERRACE + 0.2, AT.cup[2] + 0.3], 'ground', { n: 5, size: 0.18 }); await act('shake');      // it stands upside down, and there is nothing under it
    });
    thing('old.bowl', [AT.fire[0], TERRACE + 0.7, AT.fire[2]], 0.65, [AT.fire[0] - 1.05, AT.fire[2] - 0.1], async () => {
      void act('reach'); await ctx.wait(0.5); const at: V3 = [AT.fire[0], TERRACE + 1.1, AT.fire[2] + 0.1];
      if (this.pair.lit) { audio.sfx('fire', { gain: 0.35 }); fx?.sparkle([at[0], at[1] + 0.5, at[2]], { size: 0.8, n: 6 }); void act('delight'); await ctx.wait(1.4); return; }
      audio.sfx('snuff', { gain: 0.6 }); void rock(bowl, 0.03); fx?.puff(at, { size: 0.45, n: 6, color: '#8d867b' }); await ctx.wait(1.1);      // ash, and cold
    });
  }

  // ───────────────────────────────────────────────────────────── coming back

  /** Put everything the way it was left. Runs on every visit, before she sees it. */
  arrange(mute = false): void {
    this.recall();
    const { g, ctx, sky, place, pair, keeper } = this, met = this.did.met, named = this.did.named, r = (met ? 'both' : String(ctx.flags.get(`${ctx.id}.real`) ?? 'none')) as Real;
    this.real = r === 'both' && !met ? 'day' : r; sky.jump(this.real); this.light(this.real); if (!mute) { audio.mood(this.real === 'none' ? 'day' : this.real); audio.folk(named ? 3 : 1); }
    ctx.reveal.set(0, this.real === 'none' ? 0 : 1);
    discU[0].value.set(this.rest, this.real === 'night' ? 2 : 1, 0, 0); discU[1].value.set(this.rest, this.real === 'night' || this.real === 'both' ? 2 : 1, 0, 0);
    this.apart(this.did.apart || met ? 1 : 0); place.stones.lift(this.aloft ? 1 : 0);
    for (const w of ['day', 'night'] as const) pair.set(w, 'seat', this.real !== w && this.real !== 'both');
    const lit = this.real === 'day' || this.real === 'both';
    void pair.fire(lit ? 1 : named ? 0.6 : 0); pair.cup(this.real === 'night' || this.real === 'both' || named);
    if (named) void this.spill(false); else { runU.ring.value = runU.spill.value = 0; }
    if (this.real === 'none') this.catAt('seat'); else this.catAt(this.real === 'night' ? 'wall' : 'rock');
    rayU.value = 0; this.way.on = false;
    if (met) {
      this.put(place.cup, GIFT.cup); this.put(place.bowl, GIFT.bowl);
      for (const w of ['day', 'night'] as const) { const e = sideOf(w), k = keeper[w]; pair.stand(k, [e * 1.8, TERRACE, BACK + 2.45], -e * 0.32); k.lookAt(keeper[other(w)]); }
      void this.doors(false);
    }
    // what they have said stays in the ground
    for (const w of ['day', 'night'] as const) if (g.is(w === 'day' ? 'sun' : 'moon')) pair.notes(w);
    this.goal_();
    if (named && !met && !mute) void this.tryDoor();
  }
}
