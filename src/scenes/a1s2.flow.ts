/**
 * I-2, what happens: a sky that does as it is told, two people who have never met, a cat on the wrong leaf.
 * docs/acts/act1.md §3 has the plan; the numbers in brackets are its states.
 *
 * One rule carries everything: `real` is the last sky she wrote (none, day, night, both). Whoever is awake, what stands on the step, where the cat
 * lies and what the sand says all follow from it. So any order of play works, and arrange() can put the place back after a reload.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { Cat, DayKeeper, NightKeeper } from '../chars';
import { ease } from '../core/ease';
import type { MoodSpec } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { game, stage, type Stage } from '../game';
import { clamp, lerp, smoothstep, type V3 } from '../kit/geo';
import { APART, AT, BACK, LIGHT, SAND, SHADOW, STAKES, TERRACE } from './a1s2.data';
import type { Place } from './a1s2.place';
import type { Sky, SkyKind } from './a1s2.sky';
import { discU, discX, rayU, runU } from './a1s2.stuff';

type Real = 'none' | 'day' | 'night' | 'both';
type Who = 'day' | 'night';
type Keeper = DayKeeper | NightKeeper;

const SILL = TERRACE + 0.3, SEAT = TERRACE + 0.36;
/** Where the two sit, and where they stand to push the door. */
const HOME: Record<Who, V3> = { day: [AT.day[0], SEAT, AT.day[2] + 0.1], night: [AT.night[0], SEAT, AT.night[2] + 0.1] };
const DOOR: Record<Who, V3> = { day: [-1.25, SILL, BACK + 0.62], night: [1.25, SILL, BACK + 0.62] };
/** On the step in front of the seats: room for what they say. */
const SAY: Record<Who, readonly V3[]> = {
  day: [[-6.3, TERRACE + 0.01, BACK + 3.55], [-7.35, TERRACE + 0.01, BACK + 3.5], [-5.25, TERRACE + 0.01, BACK + 3.5]],
  night: [[6.3, TERRACE + 0.01, BACK + 3.55], [5.25, TERRACE + 0.01, BACK + 3.5], [7.35, TERRACE + 0.01, BACK + 3.5]],
};
const CAT = { seat: AT.cat as V3, rock: [AT.rock[0] - 0.1, 0.62, AT.rock[2]] as V3, wall: [-11.2, 3.66, BACK - 0.5] as V3 };
const VISIT: Partial<Record<string, SkyKind>> = { 火: 'fire', 水: 'sea', 川: 'stars' };
const other = (w: Who): Who => (w === 'day' ? 'night' : 'day');

export class Shrine {
  readonly g: Stage;
  readonly keeper: Record<Who, Keeper>;
  readonly cat: Cat;
  real: Real = 'none';
  /** A short visit of another sky: fire, sea, stars. */
  visit: SkyKind | null = null;
  /** The sky is changing right now. */
  busy = false;
  private swinging = 0;
  private visits = 0;
  private catJob = 0;
  private doorJob = 0;
  private atDoor: Who | null = null;
  private readonly m: Partial<MoodSpec> = { sunYaw: 0, sunPitch: 58, cast: 0, night: 0, split: 0 };
  private readonly words: Record<Who, readonly string[]> = { day: ['日', '火'], night: ['月', '水'] };

  constructor(readonly ctx: SceneCtx, readonly sky: Sky, readonly place: Place) {
    const g = (this.g = stage(ctx));
    this.keeper = {
      day: ctx.actor(new DayKeeper({ word: ctx.ch('日'), scale: 1.45 }), HOME.day, 0),
      night: ctx.actor(new NightKeeper({ word: ctx.ch('月'), scale: 1.4 }), HOME.night, 0),
    };
    this.cat = ctx.actor(new Cat({ scale: 1.9 }), CAT.seat, 0.5);
    for (const w of ['day', 'night'] as const) { this.keeper[w].surface = 'stone'; g.speaker({ id: w, name: w === 'day' ? 'the round stone' : 'the thin stone', folk: 'stone', at: { pos: this.keeper[w].pos, lift: 1.4 }, stamps: SAY[w], stampSize: 0.86 }); }
    this.puzzles();
    this.toys();
  }
  private get voice() { return { day: this.g.voices[0], night: this.g.voices[1] }; }

  // ───────────────────────────────────────────────────────────── what she can do

  private puzzles(): void {
    const { g, ctx } = this, up = AT.mirror;
    // written on the two door plates, long ago
    g.sign({ id: 'door.left', text: '日', at: [-0.66, 4.05, BACK + 0.15], size: 0.72, style: 'paint', color: '#f3d58a', notice: 7 });
    g.sign({ id: 'door.right', text: '月', at: [0.66, 4.05, BACK + 0.15], size: 0.72, style: 'paint', color: '#dfe6f2', notice: 7 });

    // 1, 2: a leaf in the middle of the raked sand
    g.leaf({ sign: '日', at: [AT.leaf[0], 0.62, AT.leaf[2]], size: 0.6, lean: 0.5, thing: 'leaf in the sand' });

    // 5, 6: what the shadows write can be peeled off the ground
    this.peel('火', 'day', SHADOW.fire as V3); this.peel('水', 'night', SHADOW.water as V3);

    // 3 to 7: the mirror. One hollow that takes any leaf, as often as she likes
    g.ring({
      id: 'sky', at: [up[0], up[1], up[2] + 0.55], r: 0.86, drawn: false, stand: [0, BACK + 3.1], thing: 'big round mirror', when: () => !g.is('apart') && !this.busy,
      wants: () => (!g.is('sun') ? ['日'] : !g.is('moon') ? (g.has('月') && g.has('火') ? ['月'] : null) : !g.has('水') && this.real !== 'night' ? ['月'] : !g.has('火') && this.real !== 'day' ? ['日'] : null),
      signs: { 日: () => this.write('day'), 月: () => this.write('night'), 火: () => this.show('fire'), 水: () => this.show('sea'), 川: () => this.show('stars') },
    });
    // the cat keeps the second leaf warm until there is a better place to lie
    g.leaf({ sign: '月', at: [AT.cat[0], 1.12, AT.cat[2] + 0.1], size: 0.6, lean: 0.9, thing: 'warm place under the little roof', when: () => g.is('sun') && !this.catOn('seat') });

    // 8, 9: who is who, and what is what
    const [sd, sn, sc, sf] = STAKES, step = g.set({
      id: 'step', flood: { seconds: 2.6, reach: 30 },
      tags: [
        { id: 'fire', is: '火', at: [sf[0], sf[2], sf[1]], thing: 'bowl on the step', from: [AT.fire[0], TERRACE + 1, AT.fire[2]], stand: [3.6, BACK + 5.4], clue: { at: SHADOW.fire as V3, name: 'sand' } },
        { id: 'cup', is: '水', at: [sc[0], sc[2], sc[1]], thing: 'cup on the step', from: [AT.cup[0], TERRACE + 0.8, AT.cup[2]], stand: [-3.6, BACK + 5.4], clue: { at: SHADOW.water as V3, name: 'sand' } },
        { id: 'round', is: '日', at: [sd[0], sd[2], sd[1]], thing: 'round stone', from: [AT.day[0], TERRACE + 1, AT.day[2]], stand: [-7.6, BACK + 5.4], clue: { at: [-0.66, TERRACE, BACK + 1.2], name: 'door' } },
        { id: 'thin', is: '月', at: [sn[0], sn[2], sn[1]], thing: 'thin stone', from: [AT.night[0], TERRACE + 1, AT.night[2]], stand: [7.6, BACK + 5.4], clue: { at: [0.66, TERRACE, BACK + 1.2], name: 'door' } },
      ],
      wrong: (miss) => { if (miss & 1) { this.catJob++; void this.cat.play('yawn'); } else void this.turnPebble(); },
      right: (s) => ctx.cutscene(async () => {
        void ctx.cam.play('step', 1.4); await ctx.wait(0.9);
        void this.flare(); await s.give('fire'); await ctx.wait(0.2);
        void ctx.cam.play('main', 1.6); void this.spill(true); await s.give('cup');
        void s.give('round'); void this.keeper.day.play(this.real === 'day' ? 'joy' : 'nod'); await ctx.wait(1.5);
        void s.give('thin'); void this.keeper.night.play(this.real === 'night' ? 'joy' : 'nod'); await ctx.wait(1.6);
        audio.folk(3);
      }),
      done: () => { g.mark('named'); void this.tryDoor(); },
    });
    void step;

    // 11, 12: two hollows side by side
    const both = g.ring({
      id: 'both', slots: [[-APART, up[1], up[2] + 0.55], [APART, up[1], up[2] + 0.55]], r: 0.86, drawn: false, stand: [0, BACK + 3.1], thing: 'pair of mirrors', when: () => g.is('apart') && !g.is('met') && !this.busy,
      wants: ['日', '月'], clue: { at: [0, TERRACE, BACK + 1.4], name: 'door' },
      makes: { 明: async (a) => { await this.bright(); a.ring.solved(); } },
      other: (sign, made) => this.twice(sign, made),
    });
    let seen = '';
    ctx.onUpdate(() => { // one of the two alone: already the sky follows
      const i = both.hollows.save.in, key = (i[0] ?? '') + '|' + (i[1] ?? '');
      if (key === seen) return; seen = key;
      if (!g.is('apart') || g.is('met') || this.busy) return;
      const one = i[0] && !i[1] ? i[0] : i[1] && !i[0] ? i[1] : null;
      if (one === '日' && this.real !== 'day') void this.turn('day'); else if (one === '月' && this.real !== 'night') void this.turn('night');
    });

    // 13: on
    ctx.interact({ id: 'exit', at: [0, SILL + 1.5, BACK - 0.2], r: 1.7, stand: [0, BACK - 2.2], when: () => g.is('met'), use: () => { audio.sfx('gate'); return g.next(); } });
  }

  /** Something the shadows have written: she takes a corner and pulls it off the ground. */
  private peel(sign: string, when: Who, at: V3): void {
    const { g, ctx } = this, there = () => this.real === when && !this.visit && !this.busy && !g.has(sign);
    ctx.interact({
      id: `leaf:${sign}`, at: [at[0], 0.1, at[2]], r: 2.7, near: 2.3, priority: 0.1, when: there,
      use: async () => {
        if (!there()) return;
        const s = g.sheets.add({ at: [at[0], 0.14, at[2] - 3.6], glyph: sign, size: 6.4, lean: 1.52, face: false });
        s.shiver = 0.25; s.touch(); audio.sfx('peel');
        await ctx.tween(0.55, (k) => { s.lean = lerp(1.52, 0.95, k); s.pos.y = lerp(0.14, 1.5, k); s.touch(); }, ease.inOut);
        g.take(sign, [at[0], 1, at[2]]);
        await s.fly(g.hand(), 0.75, { size: 0.3, up: 0.7, lean: 0.1 }); s.free();
        void ctx.player.hop(0.18);
      },
    });
    g.hint({ id: `leaf:${sign}`, open: there, look: () => ({ at, thing: 'writing on the sand' }), show: () => { const i = ctx.items.get(`leaf:${sign}`); if (i) void ctx.app.use(i); } });
  }

  // ───────────────────────────────────────────────────────────── the sky

  /** 日 or 月 in the mirror: the first time she writes it, after that the sky simply does it. */
  private async write(to: Who): Promise<void> {
    const { g } = this, first = to === 'day' ? 'sun' : 'moon';
    if (!g.is(first)) { await (to === 'day' ? this.firstSun() : this.firstMoon()); return; }
    if (this.real === to && !this.visit) { void this.gleam(to === 'day' ? 1 : 2); await this.ctx.wait(0.8); return; }
    await this.turn(to);
  }
  /** Day to night and back. */
  async turn(to: Who | 'both', seconds = 2.4): Promise<void> {
    const from = this.real; this.busy = true; this.visit = null; this.visits++;
    this.g.mark('real', to); this.real = to;
    audio.mood(to); audio.sfx('whoosh', { gain: 0.5 }); audio.sfx('pebbles', { gain: 0.8 });
    void this.gleam(to === 'day' ? 1 : 2);
    void this.sky.turn(to, seconds);
    const dusk = from === 'day' || from === 'night' ? this.lastMoment(from as Who, to) : null;
    void this.catTo(to);
    await this.swing(from, to, seconds);
    audio.sfx('chime');
    await dusk;
    this.busy = false;
    if (to !== 'both') void this.morning(to);
  }
  /** The light: the old one sinks and drags its shadows out, the new one rises and they race home. */
  private async swing(from: Real, to: Real, seconds: number): Promise<void> {
    const id = ++this.swinging, m = this.m, a = from === 'day' ? -1 : from === 'night' ? 1 : 0, b = to === 'day' ? -1 : to === 'night' ? 1 : 0, cut = a ? 0.4 : 0.06;
    const n0 = this.ctx.mood.num('night'), n1 = to === 'night' ? 1 : 0, s1 = to === 'both' ? 1 : 0, s0 = this.ctx.mood.num('split');
    await this.ctx.tween(seconds, (k) => {
      if (id !== this.swinging) return;
      if (a && k < cut) { const u = k / cut, e = u * u; m.sunPitch = lerp(LIGHT.pitch, 5, e); m.sunYaw = a * (LIGHT.moon + 20 * e); m.cast = 1 - smoothstep(0.55, 1, u); }
      else if (b) { const u = (k - cut) / (1 - cut), e = 1 - Math.pow(1 - u, 2.3); m.sunPitch = lerp(5, LIGHT.pitch, e); m.sunYaw = b * (LIGHT.moon + 26 * (1 - e)); m.cast = smoothstep(0, 0.2, u); }
      else { m.sunYaw = 0; m.sunPitch = 58; m.cast = 0; }
      const q = smoothstep(0.2, 0.8, k);
      m.split = lerp(s0, s1, q); m.night = to === 'both' && n0 > 0.5 ? (k >= 1 ? 0 : n0) : lerp(n0, n1, q);
      this.ctx.mood.set(m);
    }, ease.linear);
    if (id === this.swinging) this.light(to);
  }
  /** The light of a sky, at once. */
  private light(k: Real): void {
    const m = this.m; m.sunYaw = k === 'day' ? LIGHT.sun : k === 'night' ? LIGHT.moon : 0; m.sunPitch = k === 'day' || k === 'night' ? LIGHT.pitch : 58; m.cast = k === 'day' || k === 'night' ? 1 : 0; m.night = k === 'night' ? 1 : 0; m.split = k === 'both' ? 1 : 0;
    this.ctx.mood.set(m);
  }
  /** The disc lights up and keeps a little of it. */
  private async gleam(kind: number): Promise<void> {
    const l = discU[0].value, r = discU[1].value; l.y = r.y = kind;
    await this.ctx.tween(0.5, (k) => { l.x = r.x = Math.max(l.x, k); }, ease.out);
    await this.ctx.wait(0.8);
    const to = this.rest(); await this.ctx.tween(1.4, (k) => { l.x = r.x = lerp(1, to, k); });
  }
  private rest(): number { return this.real === 'none' ? 0 : 0.5; }

  /** 火, 水, 川 up there: six seconds of another sky, then the last real one comes back. */
  private async show(kind: SkyKind): Promise<void> {
    const { ctx, sky } = this, mine = ++this.visits, back = this.real === 'none' ? 'none' : this.real, id = ++this.swinging, l = discU[0].value, r = discU[1].value;
    if (this.real === 'none') { // she has no sun yet: a flicker, no more
      l.y = r.y = kind === 'fire' ? 3 : kind === 'sea' ? 4 : 5; await ctx.tween(1.2, (k) => { l.x = r.x = Math.sin(k * Math.PI) * 0.7; }); return;
    }
    this.busy = true; this.visit = kind;
    l.y = r.y = kind === 'fire' ? 3 : kind === 'sea' ? 4 : 5; void ctx.tween(0.4, (k) => { l.x = r.x = Math.max(l.x, k); });
    audio.sfx(kind === 'fire' ? 'fire' : kind === 'sea' ? 'pool' : 'sparkle'); if (kind === 'stars') audio.cue('secret');
    const M: Partial<MoodSpec> = kind === 'fire' ? { night: 0.8, cast: 0, split: 0, ambient: '#5e2a22', key: '#e07a3a', sunYaw: 180, sunPitch: 50 } : kind === 'sea' ? { night: 0.75, cast: 0, split: 0, ambient: '#2e6f7c', key: '#a6e2d6', sunYaw: 180, sunPitch: 78 } : { night: 1, cast: 0.6, split: 0 };
    void ctx.mood.to(M, 1.3);
    if (kind === 'fire') { void this.cat.play('wash'); this.sweat(); } else if (kind === 'sea') this.fish?.(true);
    await sky.turn(kind, 1.5);
    this.busy = false;
    void (async () => {
      await ctx.wait(6);
      if (mine !== this.visits) return;
      this.fish?.(false); this.visit = null; this.busy = true;
      void sky.turn(back, 1.6); void ctx.mood.to({ ...COLOURS, ...this.goal(back) }, 1.6); void ctx.tween(1.4, (k) => { l.x = r.x = lerp(1, this.rest(), k); l.y = r.y = back === 'day' ? 1 : 2; });
      await ctx.wait(1.65); this.busy = false; if (id === this.swinging) this.light(back);
    })();
  }
  private goal(k: Real): Partial<MoodSpec> { return { sunYaw: k === 'day' ? LIGHT.sun : LIGHT.moon, sunPitch: LIGHT.pitch, cast: 1, night: k === 'night' ? 1 : 0, split: 0 }; }
  /** Set by the scene: koi for the time when the sky is the sea. */
  fish: ((on: boolean) => void) | null = null;
  private sweat(): void { for (const w of ['day', 'night'] as const) if (w === this.real) void this.keeper[w].play('shake'); }

  // ───────────────────────────────────────────────────────────── the first time (states 3 to 6)

  /** Four strokes the size of the sky. */
  private async paintSky(char: string, to: Who, leave: () => void): Promise<void> {
    const { sky, ctx, g } = this;
    sky.paint(to);
    await g.brush(char, {
      live: true, at: [AT.mirror[0], AT.mirror[1], AT.mirror[2] + 0.6], size: 1.7,
      stroke: (i) => { audio.sfx('flood', { gain: 0.35, pitch: i * 2 }); void ctx.tween(0.75, (k) => sky.stroke(i, k), ease.out); },
      hooks: { leave },
    });
  }
  private firstSun(): Promise<void> {
    const { ctx, sky, g, keeper: { day } } = this;
    return ctx.cutscene(async () => {
      this.busy = true; let up: Promise<void> | null = null;
      await this.paintSky('日', 'day', () => { up = this.sunrise('day'); });
      await (up ?? this.sunrise('day'));
      g.mark('sun'); this.busy = false;
      void sky;
      // hold on the sign, then go and see who has woken up
      await ctx.wait(1.5);
      void ctx.cam.play('step', 1.8); await ctx.wait(0.7);
      day.settle('sit'); void day.play('wake'); await ctx.wait(2.2);
      void this.catTo('day');
      await day.play('pat', { speed: 1.2 });
      day.settle('warm'); await ctx.wait(1.3);
      day.settle('sit'); void day.play('miss', { speed: 1.25 }); await ctx.wait(1.4);
      void g.tell('s12.arrive');
      await this.say('day', '人？'); await ctx.wait(0.35); await this.say('day', '日'); await this.say('day', '火');
      await ctx.wait(0.3);
      await ctx.cam.play('main', 1.7);
    });
  }
  private firstMoon(): Promise<void> {
    const { ctx, g, keeper: { night } } = this;
    return ctx.cutscene(async () => {
      this.busy = true; let up: Promise<void> | null = null;
      await this.paintSky('月', 'night', () => { up = this.sunrise('night'); });
      await (up ?? this.sunrise('night'));
      g.mark('moon'); this.busy = false;
      await ctx.wait(1.4);
      void ctx.cam.play('step', 1.8); await ctx.wait(0.6);
      night.settle('sit'); void night.play('wake'); await ctx.wait(2.2);
      await this.sip();
      void night.play('miss', { speed: 1.25 }); await ctx.wait(1.3);
      void g.tell('s12.miss');
      await this.say('night', '人？'); await ctx.wait(0.35); await this.say('night', '月'); await this.say('night', '水');
      await ctx.wait(0.3);
      await ctx.cam.play('main', 1.7);
    });
  }
  /** The wow: the disc turns gold, the light comes over the wall, and sixty shadows race across the sand until they are a sign. */
  private async sunrise(to: Who): Promise<void> {
    const { ctx, sky, g, place } = this, from = this.real, r = ctx.reveal;
    g.mark('real', to); this.real = to; this.swinging++;
    void this.gleam(to === 'day' ? 1 : 2);
    void ctx.tween(1.6, (k) => sky.soak(k), ease.soft).then(() => sky.jump(to));
    if (from === 'none') { r.set(0, 0); void r.flood(0, [AT.mirror[0], AT.mirror[1] - 4, AT.mirror[2]], { seconds: 3, reach: 64 }); audio.cue('colour'); }
    const old = from === 'day' ? this.lastMoment('day', to) : null;
    if (from === 'day') void this.catTo('night');
    void ctx.tween(1.7, (k) => { const e = ease.out(k), s = 1 - ease.in(k); if (to === 'day') sky.rise(e, 0); else sky.rise(from === 'day' ? s : 0, e); }, ease.linear);
    await ctx.wait(0.35);
    audio.mood(to);
    place.flames.visible = to === 'day' || place.flames.visible;
    if (to === 'day') place.flames.scale.setScalar(1);
    void ctx.cam.play('crane', 2.7, ease.inOut);
    audio.sfx('pebbles');
    await this.swing(from, to, 2.7);
    await old;
    audio.sfx('chime'); audio.sfx('stamp', { gain: 0.5 });
    ctx.cam.shake(0.12, 0.3);
    void this.glint(to);
  }
  /** The finished sign catches the light once: it is not only a shadow, it can be taken. */
  private async glint(_to: Who): Promise<void> { await this.ctx.wait(0); }

  // ───────────────────────────────────────────────────────────── the two on the step

  private say(w: Who, text: string): Promise<void> { const k = this.keeper[w]; void k.play('stamp'); this.ctx.after(0.42, () => { void this.voice[w].say(text, { now: true }); }); return this.ctx.wait(1.05); }
  /** The last thing one of them does before falling asleep: a present for whoever sits over there. */
  private async lastMoment(w: Who, to: Real): Promise<void> {
    const { ctx, place } = this, k = this.keeper[w], door = this.atDoor === w;
    if (to === 'both') return;
    if (w === 'day') { // fills the cup, and the fire goes out
      if (!door) void k.play('pour', { speed: 2.6 });
      await ctx.wait(0.5); place.water.visible = true; audio.sfx('plip'); void ctx.tween(0.3, (q) => place.water.scale.setScalar(0.4 + 0.6 * q));
      void ctx.tween(1.1, (q) => { place.flames.scale.set(1 - 0.6 * q, 1 - q * 0.98, 1 - 0.6 * q); }).then(() => { if (this.real !== 'day') { place.flames.visible = false; audio.sfx('snuff', { gain: 0.5 }); } });
    } else { // lights the fire, and the cup is dry
      if (!door) void k.play('light', { speed: 2.6 });
      await ctx.wait(0.5); place.flames.visible = true; audio.sfx('light'); void ctx.tween(0.6, (q) => place.flames.scale.setScalar(Math.max(0.02, ease.back(q))));
      place.water.visible = false;
    }
    await ctx.wait(0.4);
    if (this.real !== w) { k.lookAt(null); k.settle(door ? 'doorsleep' : 'sleep'); k.relax(); if (door) audio.sfx('knock', { gain: 0.6 }); audio.sfx('snore', { gain: 0.5, delay: 0.8 }); }
  }
  /** Somebody wakes up on an ordinary day or night. */
  private async morning(w: Who): Promise<void> {
    const { ctx } = this, k = this.keeper[w];
    k.settle(this.atDoor === w ? 'stand' : 'sit'); await k.play('wake', { speed: 1.5 });
    if (this.real !== w) return;
    if (this.g.is('named')) { void this.tryDoor(); return; }
    if (w === 'night') await this.sip(); else { k.settle('warm'); await ctx.wait(2.5); if (this.real === w) k.settle('sit'); }
    if (this.real === w) void k.play('miss');
  }
  private async sip(): Promise<void> {
    const { place, ctx } = this, n = this.keeper.night, cup = place.cup, home = cup.position.clone(), up = cup.parent!;
    void home; void up;
    n.lookAt([AT.cup[0], TERRACE + 0.8, AT.cup[2]]); await ctx.wait(0.7); await n.play('sip', { speed: 1.2 }); n.lookAt(null);
  }
  /** Fire comes back: the bowl flares, whatever the hour. */
  private async flare(): Promise<void> {
    const f = this.place.flames, on = this.real === 'day'; f.visible = true; audio.sfx('fire');
    await this.ctx.tween(1.3, (k) => { const s = (on ? 1 : k < 0.15 ? k / 0.15 : 1) + Math.sin(k * Math.PI) * 0.85; f.scale.set(1 + (s - 1) * 0.5, s, 1 + (s - 1) * 0.5); });
    // from now on it never goes quite out
    f.scale.setScalar(on ? 1 : 0.55); f.visible = true;
  }
  /** Water comes back: over the rim, down the step and once around the sand. */
  private async spill(live: boolean): Promise<void> {
    const { place, ctx } = this; place.water.visible = true; place.spill.visible = place.ring.visible = true;
    if (!live) { runU.spill.value = runU.ring.value = 1; return; }
    audio.sfx('splash', { gain: 0.6 }); audio.loop('river', 0.25, 2);
    await ctx.tween(1.5, (k) => { runU.spill.value = k; }, ease.in);
    await ctx.tween(3, (k) => { runU.ring.value = k; }, ease.soft);
  }

  // ───────────────────────────────────────────────────────────── the door (10 to 13)

  /** Whoever is awake tries the door. It needs two. */
  private async tryDoor(): Promise<void> {
    const { ctx, g, place } = this, w = this.real; if (w !== 'day' && w !== 'night') return;
    if (g.is('met')) return;
    const job = ++this.doorJob, k = this.keeper[w], ok = () => job === this.doorJob && this.real === w && !g.is('met') && !ctx.gone, leaf = place.doors[w === 'day' ? 0 : 1], e = w === 'day' ? -1 : 1;
    await ctx.wait(0.8); if (!ok()) return;
    if (this.atDoor !== w) {
      k.settle('stand'); await ctx.wait(0.4); if (!ok()) return;
      k.hop(0.25); await k.walkTo([HOME[w][0] - e * 0.4, TERRACE, HOME[w][2] + 1.35], { free: true }); if (!ok()) return;
      await k.walkTo([DOOR[w][0], TERRACE, DOOR[w][2] + 0.95], { free: true }); if (!ok()) return;
      await k.walkTo(DOOR[w], { free: true, face: Math.PI }); if (!ok()) return;
      this.atDoor = w;
    }
    void k.turnTo(Math.PI); await ctx.wait(0.4);
    for (let round = 0; round < 3 && ok(); round++) {
      k.settle('push'); await ctx.wait(0.5); if (!ok()) return;
      audio.sfx('creak', { gain: 0.6 });
      await ctx.tween(0.9, (q) => { leaf.rotation.y = e * 0.055 * Math.sin(q * Math.PI * 0.5); }); await ctx.wait(0.5);
      await ctx.tween(0.35, (q) => { leaf.rotation.y = e * 0.055 * (1 - q); }, ease.in); audio.sfx('thud', { gain: 0.5 });
      if (!ok()) return;
      g.mark(`push.${w}`);
      k.settle('stand'); await ctx.wait(0.3); if (!ok()) return;
      if (round === 0) {
        // over there: the other handle, and a heap that snores
        await k.turnTo(-e * Math.PI * 0.62); k.lookAt(this.keeper[other(w)]); await ctx.wait(1); if (!ok()) return;
        await this.say(w, '人？'); await ctx.wait(0.8); k.lookAt(null); if (!ok()) return;
        if (g.is(`push.${other(w)}`)) { void this.open(); return; }
        void k.turnTo(Math.PI);
      }
      await ctx.wait(5);
      if (round > 0 && ok()) { void this.open(); return; }
    }
  }
  /** A line of light runs down the mirror. It was two all the time. */
  private async open(): Promise<void> {
    const { ctx, g } = this; if (g.is('apart') || this.busy) return;
    this.busy = true;
    await ctx.cutscene(async () => {
      void ctx.cam.play('mirror', 1.6); await ctx.wait(1.1);
      const l = discU[0].value, r = discU[1].value; audio.sfx('rin');
      await ctx.tween(0.9, (k) => { l.z = r.z = k; }); await ctx.wait(0.3);
      audio.sfx('gate', { gain: 0.7 });
      await ctx.tween(1.4, (k) => { this.apart(k); l.z = r.z = 1 - k; }, ease.inOut);
      audio.sfx('chime'); g.mark('apart'); await ctx.wait(0.7);
      await ctx.cam.play('main', 1.5);
    });
    this.busy = false;
  }
  private apart(k: number): void { const { discs, clouds } = this.place; for (const i of [0, 1] as const) { const x = (i ? 1 : -1) * APART * k; discs[i].position.x = clouds[i].position.x = x; discX[i].value = x; } discs[0].position.z = AT.mirror[2] + 0.24 * (1 - 0.5 * k); discs[1].position.z = AT.mirror[2] + 0.12 * k; }

  /** Two suns, or two moons. */
  private async twice(sign: string, made: boolean): Promise<boolean> {
    if (made) return false;
    const { ctx } = this;
    if (sign === '日') { // very hot for two seconds
      audio.sfx('fire'); for (const w of ['day', 'night'] as const) if (this.real === w) void this.keeper[w].play('shake');
      void this.cat.play('wash'); await ctx.mood.to({ night: 0.5, ambient: '#8a4a26', key: '#ffb45a' }, 0.4); await ctx.wait(1.2); await ctx.mood.to({ ...COLOURS, ...this.goal(this.real) }, 0.5); this.light(this.real);
    } else if (sign === '月') { audio.sfx('snore'); void this.keeper[this.real === 'day' ? 'day' : 'night'].play('yawn'); await ctx.wait(1.6); } else return false;
    return true;
  }

  /** 明: day and night at once. The one minute this place has been waiting for. */
  private bright(): Promise<void> {
    const { ctx, g, sky, place, keeper: { day, night } } = this, from = this.real;
    return ctx.cutscene(async () => {
      this.busy = true; this.doorJob++; g.mark('real', 'both'); this.real = 'both'; this.visits++;
      const her = ctx.player; void her.walkTo([1.9, 0, BACK + 7.6]).then(() => { her.lookAt(day); void her.turnTo(Math.PI); }); void g.fox.sit([3.1, 0, BACK + 7.9], { look: [0, 2, BACK + 3] });
      discU[0].value.y = 1; discU[1].value.y = 2; void ctx.tween(0.8, (k) => { discU[0].value.x = discU[1].value.x = Math.max(0.5, k); });
      audio.mood('both'); audio.cue('colour'); audio.sfx('whoosh');
      void sky.turn('both', 1.9); void this.swing(from, 'both', 1.7);
      void ctx.name('明', [0, 4, BACK], { seconds: 3, reach: 50 });
      await ctx.wait(1.9);
      void ctx.cam.play('meet', 2.2);
      place.flames.visible = true; place.flames.scale.setScalar(1); place.water.visible = true;
      // both eyes, both of them
      for (const [k, w] of [[day, 'day'], [night, 'night']] as const) { k.relax(); k.settle(this.atDoor === w ? 'stand' : 'sit'); }
      day.lookAt(night); night.lookAt(day);
      void day.play('see'); void night.play('see'); await ctx.wait(3);
      const go = async (k: Keeper, w: Who, e: number) => {
        if (this.atDoor !== w) { k.settle('stand'); k.hop(0.25); await k.walkTo([HOME[w][0] - e * 0.5, TERRACE, HOME[w][2] + 1.3], { free: true, speed: 2 }); } else await k.walkTo([DOOR[w][0] + e * 0.4, TERRACE, DOOR[w][2] + 1], { free: true, speed: 1.6 });
        await k.walkTo([e * 2.55, TERRACE, BACK + 2.75], { free: true, speed: 1.9, face: e * Math.PI / 2 });
        // his cup, her fire
        const thing = w === 'day' ? place.cup : place.bowl; void k.play('nod'); await ctx.wait(0.45);
        k.hold.add(thing); thing.position.set(0, -0.25, 0); thing.scale.setScalar(0.62); audio.sfx(w === 'day' ? 'plip' : 'light', { gain: 0.6 }); k.settle('carry');
        await k.walkTo([e * 1.28, TERRACE, BACK + 2.95], { free: true, speed: 1.1, face: -e * Math.PI / 2 }); k.settle('holdOut');
      };
      this.atDoor = this.atDoor ?? null;
      await Promise.all([go(day, 'day', -1), go(night, 'night', 1)]); this.atDoor = null;
      await ctx.wait(0.9);
      void g.tell('s12.meet');
      audio.sfx('stamp'); await g.signs.stamp('人', [0, TERRACE + 0.01, BACK + 3.5], { size: 0.86, where: 'day' });
      await ctx.wait(1.1);
      // each puts it down in front of the other, and then both bow, too deep
      for (const [k, thing, x] of [[day, place.cup, 0.42], [night, place.bowl, -0.42]] as const) { ctx.scene.children[0].parent; k.settle('stand'); place.pebbles.parent; this.put(thing, [x, TERRACE, BACK + 2.6]); }
      await ctx.wait(0.5);
      void day.play('bow'); void night.play('bow'); await ctx.wait(0.46);
      audio.sfx('knock'); ctx.cam.shake(0.18, 0.25); day.hop(0.05); night.hop(0.05); await ctx.wait(1.4);
      void day.play('laugh'); void night.play('laugh'); await ctx.wait(1.3);
      // two handles, two people
      await Promise.all(([['day', -1], ['night', 1]] as const).map(async ([w, e]) => { const k = this.keeper[w]; k.lookAt(null); await k.walkTo([e * 1.25, TERRACE, DOOR[w][2] + 0.95], { free: true, speed: 1.7 }); await k.walkTo(DOOR[w], { free: true, face: Math.PI }); k.settle('push'); }));
      await ctx.wait(0.5); audio.sfx('gate'); audio.sfx('creak');
      g.mark('met'); audio.folk(3);
      void ctx.cam.play('main', 3.4);
      await this.doors(true);
      for (const w of ['day', 'night'] as const) { const k = this.keeper[w], e = w === 'day' ? -1 : 1; void k.walkTo([e * 1.7, TERRACE, BACK + 2.4], { free: true, face: -e * 0.9 }).then(() => { k.settle('sit'); k.lookAt(this.keeper[other(w)]); }); }
      await ctx.wait(0.8);
      this.busy = false;
    });
  }
  private put(thing: Place['cup'], at: V3): void { this.place.doors[0].parent!.add(thing); thing.position.set(at[0], at[1], at[2]); thing.rotation.set(0, 0, 0); thing.scale.setScalar(0.8); }
  /** The door swings back and light falls out. */
  private async doors(live: boolean): Promise<void> {
    const { doors: [a, b], light, rays } = this.place, set = (k: number) => { a.rotation.y = -1.45 * k; b.rotation.y = 1.45 * k; rayU.value = k; };
    light.visible = rays.visible = true;
    for (const id of ['door.left', 'door.right']) this.g.signs.entry(`sign:${id}`)?.opacity(0);
    this.way.on = true;
    if (live) await this.ctx.tween(2.6, set, ease.inOut); else set(1);
  }
  /** The floor behind the door. Set by the scene. */
  way: { on: boolean } = { on: false };

  // ───────────────────────────────────────────────────────────── the cat

  private spot: 'seat' | 'rock' | 'wall' | 'away' = 'seat';
  private catOn(s: 'seat' | 'rock' | 'wall'): boolean { return this.spot === s; }
  /** Sun: the warm rock, straight across the raked sand. Moon: a pair of eyes on the wall. */
  private async catTo(k: Real): Promise<void> {
    const { cat, ctx } = this, job = ++this.catJob, ok = () => job === this.catJob && !ctx.gone;
    if (k === 'day' || k === 'both') {
      if (this.spot === 'rock') return;
      if (this.spot === 'wall') { cat.shine = 0; this.catAt('rock'); return; }
      cat.settle('stand'); await cat.play('stretch', { speed: 1.2 }); if (!ok()) return;
      cat.hop(0.3); await cat.walkTo([AT.cat[0] + 1.5, 0, AT.cat[2] + 0.9], { free: true, speed: 2.2 }); if (!ok()) return;
      this.spot = 'away'; this.g.progress();
      // right through the sign, of course
      for (const p of [[-8, 0, 3.4], [SHADOW.fire[0] - 1.6, 0, SHADOW.fire[2] + 0.6], [SHADOW.fire[0] + 2.4, 0, SHADOW.fire[2] - 0.4], [AT.rock[0] - 1.9, 0, AT.rock[2] + 0.2]] as V3[]) { await cat.walkTo(p, { free: true, speed: 2.4 }); if (!ok()) return; }
      cat.hop(0.45); await cat.walkTo(CAT.rock, { free: true, speed: 2.2 }); if (!ok()) return;
      await cat.turnTo(0.9); this.spot = 'rock'; cat.settle('lie');
    } else if (k === 'night') {
      await ctx.wait(1.1); if (!ok()) return;
      this.catAt('wall');
    }
  }
  private catAt(s: 'seat' | 'rock' | 'wall'): void {
    const c = this.cat; this.spot = s; c.stop(); c.relax();
    const p = CAT[s]; c.nav = null; c.pos.set(p[0], p[1], p[2]); c.place(p, s === 'seat' ? 0.5 : s === 'rock' ? 0.9 : 0.15); c.nav = this.ctx.nav;
    c.settle(s === 'rock' ? 'lie' : 'loaf'); c.shine = s === 'wall' ? 1 : 0;
  }

  // ───────────────────────────────────────────────────────────── small things

  private async turnPebble(): Promise<void> { const p = this.place.loose; audio.sfx('tick'); await this.ctx.tween(1.3, (k) => { p.rotation.z = k * Math.PI * 2; p.position.y += Math.sin(k * Math.PI) * 0.0; }, ease.back); p.rotation.z = 0; }
  private toys(): void {
    const { ctx, cat } = this; let n = 0;
    ctx.interact({ id: 'cat', at: cat, lift: 0.45, r: 0.75, near: 1.5, priority: 0.15, when: () => this.spot !== 'wall', use: async () => { audio.sfx('purr'); if (this.spot === 'seat') { cat.settle(n % 3 === 2 ? 'knead' : 'loaf'); await cat.play(n++ % 2 ? 'blink' : 'one'); } else await cat.play(n++ % 2 ? 'yawn' : 'blink'); } });
    for (const w of ['day', 'night'] as const) {
      const k = this.keeper[w];
      ctx.interact({ id: w === 'day' ? 'round' : 'thin', at: k, lift: 1.2, r: 0.95, near: 2, priority: -0.1, use: async () => {
        const her = ctx.player as unknown as { play?: (a: string) => Promise<boolean> }; void her.play?.('bow');
        if (this.real !== w && this.real !== 'both') { audio.sfx('snore'); await k.play('doze'); return; }
        k.lookAt(ctx.player); await ctx.wait(0.4); await k.play(n++ % 3 === 0 ? 'point' as never : 'nod'); void k.play('wave'); await ctx.wait(1); k.lookAt(null);
      } });
    }
  }

  // ───────────────────────────────────────────────────────────── coming back

  /** Put everything the way it was left. Runs on every visit, before she sees it. */
  arrange(): void {
    const { g, ctx, sky, place, keeper } = this, r = (g.is('met') ? 'both' : String(ctx.flags.get(`${ctx.id}.real`) ?? 'none')) as Real;
    this.real = r; sky.jump(r); this.light(r); audio.mood(r === 'none' ? 'day' : r);
    if (r !== 'none') ctx.reveal.set(0, 1);
    discU[0].value.set(this.rest(), r === 'night' ? 2 : 1, 0, 0); discU[1].value.set(this.rest(), r === 'night' || r === 'both' ? 2 : 1, 0, 0);
    this.apart(g.is('apart') || g.is('met') ? 1 : 0);
    for (const w of ['day', 'night'] as const) keeper[w].settle(r === w || r === 'both' ? 'sit' : 'sleep');
    const lit = r === 'day' || r === 'both', named = ctx.named('火');
    place.flames.visible = lit || named; place.flames.scale.setScalar(lit ? 1 : 0.55); place.water.visible = r === 'night' || r === 'both' || ctx.named('水');
    if (ctx.named('水')) void this.spill(false); else { runU.ring.value = runU.spill.value = 0; }
    if (g.is('sun')) this.catAt(r === 'night' ? 'wall' : 'rock'); else this.catAt('seat');
    rayU.value = 0; this.way.on = false;
    if (g.is('met')) {
      this.put(place.cup, [0.42, TERRACE, BACK + 2.6]); this.put(place.bowl, [-0.42, TERRACE, BACK + 2.6]);
      for (const w of ['day', 'night'] as const) { const e = w === 'day' ? -1 : 1, k = keeper[w]; k.nav = null; k.place([e * 1.7, TERRACE, BACK + 2.4], -e * 0.9); k.nav = ctx.nav; k.lookAt(keeper[other(w)]); }
      void this.doors(false); void g.signs.stamp('人', [0, TERRACE + 0.01, BACK + 3.5], { size: 0.86, where: 'day' });
    }
    // what they have said stays in the ground
    if (g.is('sun')) for (const t of ['人？', ...this.words.day]) void this.voice.day.say(t);
    if (g.is('moon')) for (const t of ['人？', ...this.words.night]) void this.voice.night.say(t);
    if (g.is('named') && !g.is('met')) void this.tryDoor();
  }
}
/** Colours of the light that the visits change and the real skies share. */
export const COLOURS = { ambient: '#34486e', key: '#7d92bb' } satisfies Partial<MoodSpec>;
void SAND; void clamp; void Vector3;
void game;
