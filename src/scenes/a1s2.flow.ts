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
import { pictureOf } from '../game/doodles';
import type { Sheet } from '../game/sheets';
import type { Target } from '../game/stage';
import type { InkGlyphs } from '../ink';
import { ink } from '../ink/app';
import { lerp, rgb, smoothstep, type V2, type V3 } from '../kit/geo';
import { APART, AT, BACK, CUP_SIZE, LIGHT, SHADOW, STAKES, TERRACE } from './a1s2.data';
import { other, Pair, sideOf, SILL, type Cast, type Who } from './a1s2.pair';
import type { Place } from './a1s2.place';
import { MOON, SUN, type Sky, type SkyKind } from './a1s2.sky';
import { discU, discX, rayU, rayWho, runU, sandU } from './a1s2.stuff';

type Real = 'none' | 'day' | 'night' | 'both';
type RGB = [number, number, number];
/**
 * What is asked of her now. Everything follows from it: the line in the strip, what the fox helps with, which place in the sky stands open, which picture shows it.
 *   sun, moon   a leaf into the sky, and its light is there · sand: the stones in the air have written a word with their shadows, she takes it · hour: the other word is only written by the other light
 *   four        four things on the step, four leaves in her hand · push: the door is too heavy for one, so the other one has to try · two: both lights at once · door: on
 */
type Step = 'sun' | 'moon' | 'sand' | 'hour' | 'four' | 'push' | 'two' | 'door';

/** Where she stands when she writes on the sky: beyond the sand, beside the steps. In front of the sand the leaves in her hand would cover her, in the middle the stones that rise. */
const STAND: [number, number] = [-3.2, -2];
/** Behind this line (z) she is at the step, not on the sand. */
export const PORCH = -2.4;
/** The two places in the sky, in this plane: in front of pine and roof. As large as the light that will stand there; a little larger when both are open at once. */
const PALE = 0.1, SKY_Z = -7, PLACE = 2.55, PAIR = 3.05;
/** In the end cup and fire stand in front of the other one, and between them there is a way into the light. */
const GIFT = { cup: [0.98, TERRACE, BACK + 3.42] as V3, bowl: [-0.98, TERRACE, BACK + 3.42] as V3 };
const CAT = { seat: AT.cat as V3, rock: [AT.rock[0] - 0.1, 0.62, AT.rock[2]] as V3, wall: [-11.2, 3.66, BACK - 0.5] as V3 };
/** The four things on the step and their signs. */
const FOUR: Readonly<Record<string, string>> = { round: '日', cup: '水', fire: '火', thin: '月' };
/** Words that change the sky for a moment. */
const VISITS: Readonly<Record<string, SkyKind>> = { 火: 'fire', 水: 'sea', 川: 'stars' };
const v3of = (v: Vector3): V3 => [v.x, v.y, v.z];
/** The whole bronze disc of a mirror (1.72 m to its rim): afterwards, as a toy, it takes the leaf. */
const disc = (x: number): { at: V3; r: number } => ({ at: [x, AT.mirror[1], AT.mirror[2] + 0.55], r: 1.8 });

/** Light, shade, mist and ink of each sky. `dusk` is only passed through, on the way from one to the other. */
type Air = Pick<MoodSpec, 'light' | 'shade' | 'fog' | 'ink' | 'paper'>;
const paper = '#fbf7ed';
export const AIR = {
  /** Before there is a sun: the cold white hour. Only the place of the leaf is warm. */
  none: { light: '#fffaf0', shade: '#d3cbd8', fog: '#fbe9c8', ink: '#1f242e', paper: '#e9eef0' },
  day: { light: '#fffaf0', shade: '#d3cbd8', fog: '#fbe9c8', ink: '#1b191d', paper },
  dusk: { light: '#f5a77f', shade: '#6a5a99', fog: '#d99a8e', ink: '#1a1424', paper },
  night: { light: '#5b7aae', shade: '#22334f', fog: '#51689a', ink: '#090d18', paper },
  fire: { light: '#f0843c', shade: '#6a2a24', fog: '#b0482a', ink: '#1d0a0c', paper },
  sea: { light: '#7fc6c4', shade: '#2c6a80', fog: '#5fb0b8', ink: '#08202c', paper },
} satisfies Record<string, Air>;
const TINTS = ['light', 'shade', 'fog', 'ink', 'paper'] as const;
const airOf = (k: Real): Air => AIR[k === 'night' || k === 'none' ? k : 'day'];
/** And a low mist at the foot of the wall, so that what counts stands clear of it. With the first sunrise it is gone. */
type Haze = Pick<MoodSpec, 'fogNear' | 'fogFar' | 'mist' | 'mistTop' | 'melt'>;
export const WHITE: Haze = { fogNear: 5, fogFar: 40, mist: 1, mistTop: 1.9, melt: 1 }, CLEAR: Haze = { fogNear: 34, fogFar: 190, mist: 0.35, mistTop: 0.6, melt: 0 };
const HAZE = Object.keys(CLEAR) as (keyof Haze)[];

export class Shrine {
  readonly g: Stage;
  readonly pair: Pair;
  readonly cat: Cat;
  real: Real = 'none';
  /** A short visit of another sky: fire, sea, stars. */
  visit: SkyKind | null = null;
  /** The sky or the door is changing right now: no leaf goes in. */
  busy = false;
  /** The places of this step stand open. Until then something is still being shown to her. */
  private ready: Step | null = null;
  /** The two places in the sky: the sun's on the left, the moon's on the right. */
  readonly hole: Record<Who, V3>;
  /** Where the one that is open now stands. */
  private readonly spotNow = new Vector3();
  /** Writing over the whole picture. */
  private readonly over: InkGlyphs;
  /** The same, but it belongs to the print: nothing hides it. */
  private readonly vast: InkGlyphs;
  /** What is missing in an empty place, in grey. */
  private readonly grey: InkGlyphs;
  private light_ = 0;
  private visits = 0;
  private catJob = 0;
  private idle = 6;
  private still = 0;
  private spot: 'seat' | 'rock' | 'wall' | 'away' | 'fox' = 'seat';
  /** What has happened, as plain fields: conditions ask every frame. The truth is in the save (g.mark / g.is). */
  private readonly did = { sun: false, moon: false, named: false, apart: false, met: false, day: false, night: false };
  private readonly m: Partial<MoodSpec> = { sunYaw: 0, sunPitch: 58, cast: 0, night: 0, dusk: 0, split: 0 };
  private readonly tint = { light: [0, 0, 0] as RGB, shade: [0, 0, 0] as RGB, fog: [0, 0, 0] as RGB, ink: [0, 0, 0] as RGB, paper: [0, 0, 0] as RGB };
  /** The four that sit in the light at the end: nobody walks through them. */
  private readonly sitting: { on: boolean }[] = [];
  /** Set by the scene: the floor behind the door; koi for the time when the sky is the sea. */
  way: { on: boolean } = { on: false };
  fish: ((on: boolean) => void) | null = null;

  constructor(readonly ctx: SceneCtx, readonly sky: Sky, readonly place: Place, who: Cast) {
    const g = (this.g = stage(ctx));
    this.pair = new Pair(ctx, g, place, who); this.hole = { day: sky.point(SUN, SKY_Z), night: sky.point(MOON, SKY_Z) };
    this.cat = ctx.actor(who.cat, CAT.seat, 0.6); this.cat.nav = null;      // it lies on roofs and stones: whenever a floor opens or closes, everybody with a floor is put back on one
    this.over = ink.signs(ctx, 2, { big: true }); this.vast = ink.signs(ctx, 1, { big: true, layer: 'fx' }); this.grey = ink.signs(ctx, 6, { big: true }); for (let i = 0; i < 6; i++) this.grey.add('日', { position: [0, -50, 0], size: 1, style: 'paint', opacity: 0 }); this.grey.mesh.visible = false;
    for (const e of [-1, 1]) this.sitting.push(ctx.nav.block({ x: e * 1.8, z: BACK + 2.45, r: 0.6 }, { on: false }), ctx.nav.block({ x: e * GIFT.cup[0], z: GIFT.cup[2], r: 0.4 }, { on: false }));
    this.recall();
    ctx.onUpdate((dt) => {
      this.life(dt); this.remind(dt); if (place.rays.visible) this.shade(); this.pair.jumps = this.real !== 'both' && (this.did.named || this.step === 'four' && (this.open4 || this.wet));
      { const v = sandU.uSand.value, to = this.real === 'none' && this.step === 'sun' && !g.has('日') ? 1 : 0; if (v.w !== to) v.w = Math.abs(to - v.w) < 0.01 ? to : v.w + (to - v.w) * Math.min(1, dt * 1.6); }      // (rings run out through the sand from the leaf that waits in the middle)
      if (!this.busy && !g.rings[0]?.slots[0].current()) { const h = this.hole[this.opens ?? (this.real === 'day' ? 'night' : 'day')]; this.spotNow.set(h[0], h[1], h[2]); }      // (while a leaf hangs there its place stays where it is)
    });
    ctx.own({ dispose: () => audio.hold(false) }); ctx.on('scene:leave', () => audio.loop('river', 0, 1));       // a loop would follow her to the next place
  }
  /** Everything there is to do here, in small bites. */
  async furnish(): Promise<this> { const { ctx } = this; await ctx.breathe(); this.leaves(); this.plates(0); await ctx.breathe(); this.puzzles(); await ctx.breathe(); this.ways(); this.toys(); await ctx.breathe(); return this; }
  /** The picture that has the leaf AND its place in it: the whole court, or the four on the step from close by. */
  home(seconds = 1.5): Promise<void> { return this.ctx.cam.play(this.view, seconds); }
  get view(): 'four' | 'main' { const p = this.ctx.player.pos; return this.step === 'four' && this.open4 && p.z < PORCH && Math.abs(p.x) < 9.6 ? 'four' : 'main'; }
  private mark(name: string, value: string | boolean = true): void { this.g.mark(name, value); this.recall(); this.goal_(); }
  get step(): Step {
    const { did: d, g, real } = this;
    if (d.met) return 'door'; if (d.apart) return 'two'; if (d.named) return 'push'; if (!d.sun) return 'sun'; if (!d.moon) return 'moon';
    const water = g.has('水'), fire = g.has('火'); return water && fire ? 'four' : (real === 'night' ? water : fire) ? 'hour' : 'sand';
  }
  /** The place in the sky that stands open: where a leaf is missing now. null: nothing is asked of the sky. (It takes 日 and 月 all the same.) */
  private get opens(): Who | null {
    const s = this.step, r = this.real; if (this.ready !== s) return null;
    return s === 'sun' ? 'day' : s === 'moon' ? 'night' : (s === 'hour' || (s === 'push' && (r === 'day' || r === 'night') && this.did[r])) ? other(r as Who) : null;
  }
  /** One plain line for the ribbon: a verb and a thing. A click on it looks at that thing. */
  private goal_(): void {
    const s = this.step, w = this.real, h = this.hole, moon = this.g.has('月'); if (s === 'door' && this.opening) return;
    const up = (l: string, at: V3): void => this.g.goal(l, { at });
    if (s === 'sun') up('goal.1-2.a', this.g.has('日') ? h.day : AT.leaf as V3); else if (s === 'moon') up(moon ? 'goal.1-2.b2' : 'goal.1-2.b', moon ? h.night : AT.cat as V3);
    else if (s === 'sand') up('goal.1-2.c', (w === 'day' ? SHADOW.fire : SHADOW.water) as V3); else if (s === 'hour') up(w === 'night' ? 'goal.1-2.c2' : 'goal.1-2.c3', w === 'night' ? h.day : h.night);
    else if (s === 'four') this.g.goal('goal.1-2.d'); else if (s === 'push') up('goal.1-2.e', w === 'night' ? h.day : h.night); else if (s === 'two') up('goal.1-2.f', [0, 10.5, SKY_Z]); else up('goal.1-2.g', [0, SILL + 1.5, BACK]);
  }
  /** What is new here is said once: every sign is a small picture (at the four), two signs side by side. (Taking and putting she knows from the first place, unless she comes out of an old climb: then these two show themselves here.) */
  rules(): void {
    const { g } = this, s = this.step;
    if (s === 'sun') { if (!g.has('日')) g.show('take', { to: 'leaf:日' }); else g.show('put', { leaf: '日', to: 'ring:sky' }); } else if (s === 'two') { const [a, b] = g.rings[1].slots; g.show('two', { after: 10, /* first she may find it out by herself (Filip: "tips spoil the ideas") */ until: () => !!a.current() && !!b.current() }); }      // (the rule, and no hand that does it for her)
    // the first real riddle of the game: the rule stands on the ribbon, the answer stands nowhere
    else if (s === 'four') { const set = g.sets[0]; g.show('picture', { after: 4, until: () => set.tags.some((t) => t.fits) }); }
  }
  /** 日 and 月 on the two doors: they are there when it is about the door. */
  private plates(v: number): void { for (const id of ['door.left', 'door.right']) this.g.signs.entry(`sign:${id}`)?.opacity(v); }
  private recall(): void { const d = this.did, { g } = this; d.sun = g.is('sun'); d.moon = g.is('moon'); d.named = g.is('named'); d.apart = g.is('apart'); d.met = g.is('met'); d.day = g.is('push.day'); d.night = g.is('push.night'); }
  get keeper(): Pair['keeper'] { return this.pair.keeper; }
  /** The stones hang in the air while the sand still has something to tell. */
  private get aloft(): boolean { const s = this.step; return s === 'sand' || s === 'hour'; }

  // ───────────────────────────────────────────────────────────── one thing after the other

  private leading = false;
  /** She has seen what the four things are: now their places stand open. */
  private open4 = false;
  /** The water has begun to jump out of its cup. */
  private wet = false;
  /** Something has been solved, or the place has just opened: show what comes next, and only then open its place. */
  async onward(): Promise<void> {
    if (this.leading) return; this.leading = true; const { ctx } = this;
    try {
      while (this.ready !== this.step && !ctx.gone) {
        const s = this.step; this.goal_(); await ctx.until(() => !this.busy && !this.visit); if (this.step !== s || ctx.gone) continue;
        if (s === 'sand') { await this.swarm(true, 2.3); if (this.step !== s) continue; this.write_(); } else if (s === 'four') { if (!this.open4) await this.look4(); this.open4 = true; } else if (s === 'push') { await this.push(); if (this.step !== s || !this.did[this.real as Who]) continue; } else if (s !== 'hour' && this.place.stones.up > 0) void this.swarm(false, 1.8);
        this.ready = s; this.since = s === 'sun' || s === 'moon' ? 0.9 : s === 'hour' ? 3 : 11; this.goal_(); this.rules(); this.g.progress();
      }
    } finally { this.leading = false; }
  }
  /** Seconds until an empty place shows once more what is missing in it. */
  private since = 0;
  /**
   * Something waits in the sky, and nothing happens: what is missing shows itself for a moment, without a word: a drawn sun that becomes its sign; when both places are open, both. At the door only after a
   * while, because who could wake the other one is a thought of her own. At the step never: there the things themselves are the picture.
   */
  private remind(dt: number): void {
    const s = this.step, w = this.opens; if (this.ready !== s || !(w || s === 'two') || this.busy || this.visit || this.ctx.app.input.locked || this.greys > 0 || (this.since -= dt) > 0) return;
    this.since = s === 'sun' || s === 'moon' ? 9 : 16; if (w) void this.why(w); else { const [l, r] = this.g.rings[1].slots; if (!l.current()) void this.why('day'); if (!r.current()) void this.why('night'); }
  }
  private greys = 0;
  /** In grey, for a moment: 0 = a picture, 1 = the sign it becomes; 2 to 5 = the signs of the four things. Nothing of it is drawn while nobody needs it. */
  private lay(i: number, char: string, at: V3, size: number, c: RGB, strong = 0.62): void { const q = this.grey; q.setChar(i, char); q.place(i, at, undefined, size); q.setColor(i, c[0], c[1], c[2]); q.setProgress(i, 0); q.setOpacity(i, strong); q.mesh.visible = true; }
  private unlay(): void { this.grey.mesh.visible = this.greys > 0; }
  /** What is missing in the empty place in the sky. */
  private why(w: Who): Promise<void> {
    const day = w === 'day', both = this.step === 'two', big = both ? PAIR / PLACE : 1;
    return this.sketch(day ? 0 : 2, day ? '日' : '月', this.hole[w], big, () => (both ? this.step === 'two' && !this.g.rings[1].slots[day ? 0 : 1].current() : this.opens === w) && !this.busy);
  }
  /** First the picture of it, then the same strokes are its sign: exactly where the sign on the leaf will be. */
  private async sketch(i: number, sign: string, h: V3, big: number, ok: () => boolean): Promise<void> {
    const { ctx, grey: q } = this, p = pictureOf(sign), at: V3 = [h[0], h[1] + 0.24 * big, h[2] + 0.15], c: RGB = this.real === 'none' ? [0.32, 0.32, 0.35] : this.real === 'day' ? [0.45, 0.25, 0.10] : [0.30, 0.33, 0.45], yes = (): boolean => ok() && !ctx.gone;
    if (!p) return; this.greys++; this.lay(i, p, at, 2.3 * big, c); this.lay(i + 1, sign, at, 2.05 * big, c);
    await ctx.tween(0.75, (k) => q.setProgress(i, k), ease.soft); if (yes()) await ctx.wait(0.45);
    void ctx.tween(0.45, (k) => q.setOpacity(i, 0.62 * (1 - k))); await ctx.tween(0.65, (k) => q.setProgress(i + 1, k), ease.soft); if (yes()) await ctx.wait(1.3);
    await ctx.tween(0.5, (k) => q.setOpacity(i + 1, 0.62 * (1 - k))); this.greys--; this.unlay();
  }
  private readonly wrong: Record<string, number> = {};
  /** Twice wrong at the same thing: its empty place shows for a moment what is missing in it, like the places in the sky. Never before that: to find it is the whole riddle. */
  private async shimmer(id: string): Promise<void> {
    const t = this.g.sets[0].tags.find((x) => x.def.id === id), open = (): boolean => this.step === 'four' && !!t && !t.current(); if (!t || !open() || this.greys > 0) return;
    await this.sketch(4, FOUR[id], v3of(t.pos), t.size / PLACE, open);
  }
  /** Sixty shadows have run together: now it is a word. That is a situation of its own. */
  private write_(): void { const w = this.real; if (w !== 'day' && w !== 'night') return; audio.sfx('chime'); audio.sfx('stamp', { gain: 0.4 }); this.g.saw(w === 'day' ? '火' : '水', 'sand'); }

  // ───────────────────────────────────────────────────────────── what she can do

  private readonly lies: Partial<Record<string, Sheet>> = {};
  /** "This one first": the leaf that is asked for lies over there. */
  private beck(sign: string): void { const s = this.lies[sign], { ctx } = this; if (!s?.visible) return; void s.push(1, 1.8); audio.sfx('leaf'); ctx.app.touch.pop(s.pos, 1, ctx.cam); ctx.app.ripple(s.pos.x, s.pos.y - 0.6, s.pos.z, 1.1); void this.g.fox.pointAt(s.pos); }
  private leaves(): void {
    const { g } = this;
    // written on the two door plates, long ago
    g.sign({ id: 'door.left', text: '日', at: [-0.66, 4.05, BACK + 0.16], size: 0.72, style: 'paint', color: '#f3d58a', notice: 11 });
    g.sign({ id: 'door.right', text: '月', at: [0.66, 4.05, BACK + 0.16], size: 0.72, style: 'paint', color: '#dfe6f2', notice: 11 });
    // [1] a leaf in the ring of stones, in the middle of the picture
    this.lies.日 = g.leaf({ sign: '日', at: [AT.leaf[0], 1.6, AT.leaf[2]], size: 1.45, lean: 0.3, next: true, thing: 'ring of stones on the sand' });
    // [2] the cat keeps the second one warm until there is a better place to lie
    this.lies.月 = g.leaf({ sign: '月', at: [AT.cat[0] + 0.05, 1.72, AT.cat[2] + 1.5], size: 1.35, lean: 0.35, next: true, thing: 'warm place under the little roof', when: () => this.did.sun && this.spot !== 'seat', taken: () => this.goal_() });
    // [3] what the shadows write can be pulled off the ground
    this.peel('水', 'night', SHADOW.water as V3); this.peel('火', 'day', SHADOW.fire as V3);
  }
  private puzzles(): void {
    const { g, ctx } = this;
    // [7] the door is too heavy for one: that is a question of its own for the fox, although the answer is a leaf in the sky
    g.hint({ id: 'door', open: () => this.step === 'push' && this.opens !== null && !this.busy, about: { verb: 'let the other one try, too', needs: '日 / 月 in the sky', kanji: 'each pushes under his own sign', funny: 'asleep with the forehead on the door' },
      look: () => ({ at: [0, SILL, BACK + 1], thing: 'door' }), sign: () => (this.opens === 'day' ? '日' : '月'), show: () => { const w = this.opens; if (w) void g.bring(g.rings[0].slots[0], w === 'day' ? '日' : '月'); } });
    // [1 to 5] the sky. One empty place at a time, where the light is missing; let go anywhere in the sky, and the leaf finds it. (It takes 日 and 月 at any time: a switch. The empty place is only drawn while one is waited for)
    g.ring({
      id: 'sky', at: { pos: this.spotNow }, r: PLACE, drawn: false, stand: STAND, thing: 'empty place in the sky', when: () => !this.did.apart && !this.busy && !this.visit, soon: () => !this.did.apart && (this.busy || !!this.visit),
      wants: () => { const w = this.opens; return w ? [w === 'day' ? '日' : '月'] : null; },
      signs: { 日: () => this.write('day'), 月: () => this.write('night'), 火: () => this.show('fire'), 水: () => this.show('sea'), 川: () => this.show('stars') },
      // anything else she knows: the sky does its best to be that for two seconds
      other: async (sign, made) => { if (made || !g.knows(sign) || !game.gag) return false; await game.gag(sign, { at: v3of(this.spotNow), size: 2.4, ctx }); return true; },
      about: { verb: 'write on the sky', needs: '日, 月', kanji: 'a word is a switch: 日 makes it day, 月 makes it night', funny: '火 sets the sky on fire, 水 floods it' },
    });
    // [6] who is who, and what is what
    const [sd, sn, sc, sf] = STAKES, tag = { size: 1.25, cord: 0.1 }, at = ([, x, z, y]: (typeof STAKES)[number]): V3 => [x, y, z];
    g.set({
      id: 'step', flood: { seconds: 2.4, reach: 30 }, when: () => this.did.named || this.open4,
      about: { verb: 'give four things their words', needs: '日, 月, 火, 水', kanji: 'the round one with its stroke, the thin one, the flames, the water', funny: 'the stone sneezes, the fire sulks, the cup wants to rise like the sun' },
      tags: [
        { id: 'cup', is: '水', ...tag, at: at(sc), thing: 'cup on the step', joke: [AT.cup[0], TERRACE + 0.6, AT.cup[2] + 0.3], from: [AT.cup[0], TERRACE + 0.8, AT.cup[2]], stand: [-4.55, BACK + 5.75], clue: { at: [AT.cup[0], TERRACE + 1, AT.cup[2]], name: 'water in it' } },
        { id: 'fire', is: '火', ...tag, at: at(sf), thing: 'bowl on the step', joke: [AT.fire[0], TERRACE + 0.7, AT.fire[2] + 0.8], from: [AT.fire[0], TERRACE + 1, AT.fire[2]], stand: [4.55, BACK + 5.75], clue: { at: [AT.fire[0], TERRACE + 1.4, AT.fire[2]], name: 'flames in it' } },
        { id: 'round', is: '日', ...tag, at: at(sd), thing: 'round one', joke: { pos: this.keeper.day.pos, lift: 1 }, from: [AT.day[0], TERRACE + 1, AT.day[2]], stand: [-7.1, BACK + 5.4], clue: { at: this.hole.day, name: 'place of the sun' } },
        { id: 'thin', is: '月', ...tag, at: at(sn), thing: 'thin one', joke: { pos: this.keeper.night.pos, lift: 1 }, from: [AT.night[0], TERRACE + 1, AT.night[2]], stand: [7.1, BACK + 5.4], clue: { at: this.hole.night, name: 'place of the moon' } },
      ],
      yes: (id) => this.glad(id), no: async (id, sign) => { const own = await this.sulk(id, sign), n = (this.wrong[id] = (this.wrong[id] ?? 0) + 1); if (n > 1 && this.step === 'four' && !this.g.sets[0].set.isRight(id)) void this.shimmer(id); return own; },
      right: async (s) => { for (const t of s.tags) void s.give(t.def.id); await ctx.wait(1.3); audio.folk(3); },
      // [7] the four have their words. The strip goes on, and whoever is awake goes to the door
      done: () => { this.mark('named'); void this.onward(); },
    });
  }
  private ways(): void {
    const { g, ctx } = this, up = AT.mirror;
    // [8, 9] both places at once: the sun's and the moon's. Whichever one she lets go over, each leaf goes to its own
    const both = g.ring({
      id: 'both', slots: [this.hole.day, this.hole.night], r: PAIR, drawn: false, stand: STAND, thing: 'two empty places in the sky', when: () => this.did.apart && !this.did.met && !this.busy && !this.visit, soon: () => this.did.apart && !this.did.met && (this.busy || !!this.visit),
      wants: ['日', '月'], own: ['日', '月'], clue: { at: [0, SILL, BACK + 1], name: 'door' },
      makes: { 明: async (a) => { await this.bright(); a.ring.solved(); } },
      put: (sign, ring) => { const [a, b] = ring.hollows.save.in; if (a && b) return; const w: Who = sign === '日' ? 'day' : 'night'; if (this.real !== w) void this.turn(w).then(() => this.onward()); },
      other: (sign, made) => { if (!made) { const k = VISITS[sign]; if (k) { void this.show(k); return true; } } return false; },
      about: { verb: 'write two words into one sky', needs: '日 + 月', kanji: 'sun and moon side by side are one character: 明, bright', funny: '火 sets the sky on fire, 水 floods it' },
    });
    (both as unknown as { melt: () => Promise<void> }).melt = () => this.glide();                                    // not a small joining between two hollows: they cross the whole sky
    // One click is one deed: whoever clicks an empty place in the sky and has its leaf puts it there. There is only one that can be meant, she has seen it in there. (Not in her hand yet: then the leaf waves)
    for (const [i, s] of [g.rings[0].slots[0], ...both.slots].entries()) { const ask = s.touch.bind(s); s.touch = () => { const c = i === 0 ? (this.opens === 'day' ? '日' : this.opens === 'night' ? '月' : '') : i === 1 ? '日' : '月'; if (c && !s.current()) { if (g.has(c)) void g.bring(s, c); else this.beck(c); } else ask(); }; }

    // Let go anywhere in the sky: on the roof, beside the empty place, on a cloud. All of it means the place that is open.
    const sky = g.rings[0], open = (): Target => { if (!this.did.apart) return sky.slots[0]; const [a, b] = both.slots; return a.current() && !b.current() ? b : a; };
    const air: Target = {
      id: 'sky', pos: this.spotNow, purpose: 'set', cord: 0, stand: STAND, get size() { return open().size; }, knot: () => open().knot(), active: () => !this.did.met && this.step !== 'four' && open().active(), soon: () => !this.did.met && this.step !== 'four' && !!open().soon?.(), text: () => open().text(), current: () => null,
      take: (item, sheet) => open().take(item, sheet), touch: () => { const t = open(); if (t.active()) g.touch(t); }, beckon: () => { /* the places themselves call */ },
    };
    for (const [i, x] of [-17, -10.2, -3.4, 3.4, 10.2, 17].entries()) {
      const id = `sky:${i}`; g.alias(id, air);
      ctx.interact({ id, at: [x, 10.4, SKY_Z], r: 5.2, remote: true, pointer: true, quiet: true, priority: -0.45, not: false, when: () => air.active() || !!air.soon?.(), use: () => { g.touch(air); } });
    }
    // … and of two that are open, each leaf means its own, wherever up there it is. At the step the nearest open place is meant: a little beside it, and also on the thing under it, for whoever gives the leaf to the stone itself
    const p = { x: 0, y: 0 }, thing: Readonly<Record<string, V3>> = { round: [AT.day[0], 2.5, AT.day[2]], thin: [AT.night[0], 2.8, AT.night[2]], cup: [AT.cup[0], 1.8, AT.cup[2]], fire: [AT.fire[0], 2, AT.fire[2]] };
    g.catch = (sign, x, y, hit) => {
      if (this.did.met) return null;
      if (this.step === 'four') { if (hit) return null; let best: Target | null = null, d = ctx.app.height * 0.17; for (const t of g.sets[0].tags) if (t.active()) for (const c of [v3of(t.pos), thing[t.def.id]]) if (ctx.cam.project(c[0], c[1], c[2], p)) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = t; } } return best; }
      if (!hit || (hit !== air && !hit.id.startsWith('ring:'))) return null; const t = !this.did.apart ? sky.slots[0] : both.slots[sign === '日' ? 0 : sign === '月' ? 1 : -1] ?? open(); return t.current() ? null : t;
    };

    // The door is open, and the sky still does as it is told: a sea, a river of stars, a sky on fire. Nobody needs that any more, so now it is a toy, in the two halves of the mirror. Nobody says so
    for (const [i, dx] of [-APART, APART].entries()) {
      const at: V3 = [dx, up[1], up[2] + 0.55], on = (): boolean => this.did.met && !this.busy && !this.visit && !this.gone;
      g.addTarget({ id: `tag:toy/${i}`, pos: new Vector3(...at), r: 1.1, foot: { pos: new Vector3(...disc(dx).at), r: disc(dx).r }, size: 0.95, cord: 0, purpose: 'set', stand: [Math.sign(dx) * 3.2, STAND[1]], knot: () => [at[0], at[1] + 0.35, at[2] + 0.1], active: on, soon: () => this.did.met && !this.gone, text: () => '', current: () => null,
        take: async (item, sheet) => { const c = game.bag.glyph(item), kind = VISITS[c]; sheet.free(); if (kind) await this.show(kind); else if (c && game.lex.knows(c) && game.gag) await game.gag(c, { at, size: 1, ctx }); else g.fox.shrug(); } });
    }

    // a secret, for whoever stays when everything is done: from the mossy stone the sun stands in the middle of the pine
    let there = 0;
    const eye: V3 = [AT.look[0], 1.5, AT.look[2]], heart: V3 = [AT.pine[0] + 0.9, 6.4, AT.pine[2]], east = g.look({
      id: 'east', at: [AT.look[0], 0.12, AT.look[2]], mossy: true, when: () => this.did.met && !this.visit && !this.busy, shot: { eye, look: heart, fov: 50 }, fit: { at: [lerp(eye[0], heart[0], 0.8), lerp(eye[1], heart[1], 0.8), lerp(eye[2], heart[2], 0.8)], size: 8.4 }, seconds: 1.6,
      enter: async () => { await ctx.wait(1.2); if (g.looking !== east) return; east.lay('東'); await ctx.wait(1.6); if (g.looking !== east) return; g.saw('東', 'look.east'); g.confirm('東', 'look.east', { quiet: true }); audio.cue('secret'); ctx.after(0.9, () => { if (g.looking === east) g.keep('east'); }); },
      // half way there the painted sun takes its place behind the tree, on the way back it goes home
      update: (_x, _y, dt) => { if (there >= 0 && (there += dt) > 0.8) { there = -1; this.sky.sunBehind(eye, heart, 3.3); } },
      leave: () => { east.lay(''); there = 0; ctx.after(0.4, () => this.sky.sunBehind()); },
    });

    // [10] on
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
   * for a moment it stands there, as tall as the gate, and the sand is empty. Then it is a leaf in her hand.
   */
  private peel(sign: string, when: Who, at: V3): void {
    const { g, ctx } = this, there = () => this.real === when && !this.visit && !this.busy && this.aloft && this.ready === 'sand' && !g.has(sign), tip = this.place.tips[when === 'day' ? 0 : 1], end: V3 = [tip.position.x, 0, tip.position.z]; let on = false, t = 0;
    ctx.onUpdate((dt) => {
      const now = there(); if (now !== on) { on = now; tip.visible = on; if (on) { t = 1; tip.scale.setScalar(0.01); void ctx.tween(0.7, (k) => tip.scale.setScalar(Math.max(0.01, k)), ease.back); } }
      if (on) { t += dt; const gust = Math.max(0, Math.sin(t * 1.15)) ** 4; tip.rotation.z = gust * (0.26 + 0.07 * Math.sin(t * 21)); }
    });
    const pull = async () => {
      if (!there()) return;
      const S = 6.4, foot = at[2] + 2.7, s = g.sheets.add({ at: [at[0], 0.14, foot - S], glyph: sign, size: S, lean: 1.54, face: false }), { mood } = ctx; this.busy = true; tip.visible = on = false;
      // it turns about its lower edge, like a page
      const lay = (a: number): void => { s.lean = a; s.pos.y = 0.12 + S * Math.cos(a); s.pos.z = foot - S * Math.sin(a); s.touch(); };
      lay(1.54); audio.sfx('peel'); ctx.player.lookAt([at[0], 3, at[2]]);
      await ctx.tween(0.7, (k) => { s.shiver = 0.3 * (1 - k); lay(lerp(1.54, 0.12, k)); mood.set({ cast: lerp(1, PALE, k) }); }, ease.back);
      await ctx.wait(0.45);                                    // there it stands, as tall as the gate: what is it that she has got?
      g.take(sign, [at[0], 3.6, at[2] + 1.9]); await s.growTo(0, 0.14); s.free(); ctx.player.hop(0.18);      // … and then what every leaf does: large for a moment, and down into her hand
      await ctx.wait(0.75); ctx.player.lookAt(null); this.busy = false; void this.onward();
    };
    // one click is one deed, wherever she stands, and wherever on the sign it goes: its middle, its two legs, the loose corner that glitters. A leaf that hangs on the pointer meanwhile does not matter
    const it = { remote: true, quiet: true, when: there, not: false as const, use: pull, given: () => { game.hold(null); const i = ctx.items.get(`leaf:${sign}`); if (i) void ctx.app.use(i); return true; } };
    ctx.interact({ ...it, id: `leaf:${sign}`, at: [at[0], 0.1, at[2]], r: 3.3, quiet: false, priority: 0.1 });
    for (const [i, x] of [-2.3, 2.3].entries()) ctx.interact({ ...it, id: `leg:${sign}/${i}`, at: [at[0] + x, 0.1, at[2] + 2.4], r: 1.7, pointer: true, priority: 0.1 });
    ctx.interact({ ...it, id: `tip:${sign}`, at: [end[0], 0.25, end[2]], r: 1.1, pointer: true, priority: 0.4 });
    g.hint({ id: `leaf:${sign}`, open: there, look: () => ({ at: end, thing: 'big sign on the sand' }), show: () => { const i = ctx.items.get(`leaf:${sign}`); if (i) void ctx.app.use(i); } });
  }

  // ───────────────────────────────────────────────────────────── the sky

  /** 日 or 月 into the sky. The first time the whole world waits for it, after that the sky simply does it. */
  private async write(to: Who): Promise<void> {
    const { g } = this;
    if (!g.is(to === 'day' ? 'sun' : 'moon')) { if (to === 'night' && !this.did.sun) await this.early(); else await this.first(to); void this.onward(); return; }
    if (this.real === to) { // it is so already: the light blinks, and whoever is awake nods
      if (this.visit) { await this.comeBack(); return; }
      void this.gleam(to === 'day' ? 1 : 2); if (!this.keeper[to].walking) void this.keeper[to].play('nod'); await this.ctx.wait(0.7); return;
    }
    g.met('again'); const sheet = g.rings[0].slots[0].sheet; this.ctx.after(0.35, () => { void sheet.growTo(0, 0.6); });
    const turned = this.turn(to); void this.onward(); await turned; void this.onward();
  }
  /** 月 before there was a sun: the cat keeps that leaf until then, so this can only come from an old save. A flicker. */
  private async early(): Promise<void> { void this.gleam(2); await this.ctx.wait(0.8); }
  /** Day to night and back. */
  async turn(to: Who, seconds = 2.3): Promise<void> {
    const { ctx } = this, from = this.real; this.busy = true; this.visit = null; this.visits++; this.fish?.(false);
    this.ready = null; this.real = to; this.mark('real', to); void this.ctx.cam.play('main', 1.2);
    audio.mood(to); audio.sfx('whoosh', { gain: 0.5 }); if (this.aloft) audio.sfx('pebbles', { gain: 0.8 });
    void this.gleam(to === 'day' ? 1 : 2); void this.sky.turn(to, seconds); void this.catTo(to);
    if (from === 'day' || from === 'night') void this.goodnight(from);
    if (this.step === 'push') ctx.after(1.2, () => { if (this.real === to) this.busy = false; });      // (whoever wakes up now is on the way to the door while the light still changes)
    await this.swing(from, to, seconds);
    if (this.step !== 'push') this.busy = false; void this.morning(to);
  }
  private goodnight(w: Who): Promise<void> { return this.pair.goodnight(w, () => this.real !== w && this.real !== 'both', this.did.named || this.step === 'four'); }
  /** While 月 is being painted the sun goes down, a quarter with every stroke. */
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
    const old = { light: read('light'), shade: read('shade'), fog: read('fog'), ink: read('ink'), paper: read('paper') };
    await this.ctx.tween(seconds, (k) => {
      if (id !== this.light_) return;
      if (a && k < cut) { const u = k / cut, e = u * u; m.sunPitch = lerp(p0, 5, e); m.sunYaw = lerp(y0, a * (LIGHT.moon + 20), e); m.cast = 1 - smoothstep(0.55, 1, u); }
      else if (b) { const u = (k - cut) / (1 - cut), e = 1 - Math.pow(1 - u, 2.3); m.sunPitch = lerp(5, LIGHT.pitch, e); m.sunYaw = b * (LIGHT.moon + 26 * (1 - e)); m.cast = smoothstep(0, 0.2, u) * (to !== 'both' && to !== 'none' && this.taken(to) ? PALE : 1); }
      else { m.sunYaw = 0; m.sunPitch = 58; m.cast = 0; }
      const q = smoothstep(0.12, 0.85, k), dusk = a && b ? 4 * q * (1 - q) * glow : b && from === 'none' ? 0.8 * (1 - smoothstep(0.1, 0.9, k)) : 0;
      m.split = lerp(s0, s1, q); m.night = to === 'both' && n0 > 0.5 ? (k >= 1 ? 0 : n0) : lerp(n0, n1, q); m.dusk = 0.75 * lerp(n0, n1, q); if (to === 'both') sandU.uSand.value.y = q;
      if (from === 'none') for (const h of HAZE) m[h] = lerp(WHITE[h], CLEAR[h], q);
      for (const t of TINTS) { const c = this.tint[t], g = rgb(goal[t]), d = rgb(AIR.dusk[t]), o = old[t]; for (let i = 0; i < 3; i++) c[i] = lerp(lerp(o[i], g[i], to === 'both' && n0 > 0.5 ? (k >= 1 ? 1 : 0) : q), d[i], dusk * 0.85); m[t] = c; }
      mood.set(m);
    }, ease.linear);
    if (id === this.light_) this.light(to);
  }
  /** The light of a sky, at once. */
  private light(k: Real): void { STAND[0] = k === 'day' ? 3.2 : -3.2; this.ctx.mood.set(this.goal(k)); sandU.uSand.value.y = k === 'both' ? 1 : 0; sandU.uSand.value.z = 0; }
  /** The word that this light writes on the sand is in her hand already: then only pale shadows lie there, and no word any more. */
  private taken(w: Who): boolean { return this.aloft && this.g.has(w === 'day' ? '火' : '水'); }
  private goal(k: Real): Partial<MoodSpec> { const sun = k === 'day' || k === 'night'; return { ...airOf(k), ...(k === 'none' ? WHITE : CLEAR), sunYaw: k === 'day' ? LIGHT.sun : k === 'night' ? LIGHT.moon : 0, sunPitch: sun ? LIGHT.pitch : 58, cast: sun ? (this.taken(k as Who) ? PALE : 1) : 0, night: k === 'night' ? 1 : 0, dusk: k === 'night' ? 0.75 : 0, split: k === 'both' ? 1 : 0, sparks: 0 }; }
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

  /** 火, 水, 川 up there: some seconds of another sky, then the last real one comes back. A joke while a leaf is missing here (and the right one may come at any time), a toy when everything is done. */
  private async show(kind: SkyKind): Promise<void> {
    const { ctx, sky } = this, l = discU[0].value, r = discU[1].value;
    l.y = r.y = kind === 'fire' ? 3 : kind === 'sea' ? 4 : 5;
        const mine = ++this.visits, back = this.real; this.light_++;
    this.busy = true; this.visit = kind; void ctx.cam.play('main', 1.3);
    void ctx.tween(0.4, (k) => { l.x = r.x = Math.max(l.x, k); });
    audio.sfx(kind === 'fire' ? 'fire' : kind === 'sea' ? 'pool' : 'sparkle'); if (kind === 'stars') { audio.cue('secret'); this.mark('river'); }
    const M: Partial<MoodSpec> = kind === 'fire' ? { ...AIR.fire, night: 0.7, cast: 0, split: 0, sparks: 0.7 } : kind === 'sea' ? { ...AIR.sea, night: 0.6, cast: 0, split: 0 } : { ...AIR.night, night: 1, dusk: 0.75, cast: 0, split: 0 };
    void ctx.mood.to(M, 1.3);
    if (kind === 'sea') void ctx.tween(1.3, (k) => { sandU.uSand.value.z = k; });
    if (kind === 'fire') { void this.cat.play('wash'); if (back === 'day' || back === 'night') void this.keeper[back].play('surprise'); } else if (kind === 'sea') this.fish?.(true);
    await sky.turn(kind, this.did.met ? 1.5 : 1.1);
    this.busy = false; if (kind !== 'fire' && this.did.met) ctx.after(1.6, () => { if (mine === this.visits) this.g.keep(kind); });
    ctx.after(this.did.met ? 6 : 2.6, () => { if (mine === this.visits) void this.comeBack(); });
  }
  /** The last real sky returns. */
  private async comeBack(): Promise<void> {
    const { ctx } = this, back = this.real, id = ++this.light_, l = discU[0].value, r = discU[1].value, wet = sandU.uSand.value.z; this.visits++;
    this.fish?.(false); this.busy = true; if (wet) void ctx.tween(1.4, (k) => { sandU.uSand.value.z = wet * (1 - k); });
    void this.sky.turn(back, 1.6); void ctx.mood.to(this.goal(back), 1.6); void ctx.tween(1.4, (k) => { l.x = r.x = lerp(1, this.rest, k); l.y = r.y = back === 'day' ? 1 : 2; });
    await ctx.wait(1.65); this.visit = null; this.busy = false; if (id === this.light_) this.light(back);
  }

  // ───────────────────────────────────────────────────────────── the first time

  /**
   * A leaf hangs in the empty place, and it is true. Its sign writes itself over the whole sky in four strokes, the leaf itself becomes the light, and the light comes down into the court.
   * All of it in five seconds, and it is saved before one sees it: she may close the game in the middle.
   */
  private first(to: Who): Promise<void> {
    const { ctx, sky, g, pair } = this, from = this.real, r = ctx.reveal, k = pair.keeper[to], leaf = g.rings[0].slots[0].sheet, h = this.hole[to], day = to === 'day';
    return ctx.cutscene(async () => {
      this.busy = true; this.ready = null; void ctx.cam.play('main', 1); sky.paint(to); sky.light(to, 0); this.light_++; this.visits++;
      this.real = to; this.mark('real', to); this.mark(day ? 'sun' : 'moon'); g.confirm(day ? '日' : '月', 'sky', { at: [h[0], h[1] - 2.2, h[2]] });
      // four strokes the size of the sky
      const paint = async (): Promise<void> => { for (let i = 0; i < 4; i++) { if (day) audio.stroke(i, i === 3); else audio.stroke(4 - i); void ctx.tween(0.62, (q) => { sky.stroke(i, q); if (!day) { this.sink((i + q) / 4); sky.rise(1 - ((i + q) / 4) ** 1.6, 1); } }, ease.out); await ctx.wait(0.36); } };
      void paint(); if (!day) void this.goodnight('day');
      // the leaf burns, and where it was stands the light. She looks up, and cannot believe it
      ctx.player.lookAt([h[0], h[1], h[2]]); ctx.after(1.9, () => { ctx.player.lookAt(null); void (ctx.player as unknown as { play?: (a: string) => Promise<boolean> }).play?.('delight'); });
      await ctx.wait(0.65); void leaf.growTo(0, 0.45); fx?.sparkle([h[0], h[1], h[2] + 0.3], { size: 3.4, n: 14 }); ctx.app.ripple(h[0], h[1], h[2], 2.6);
      void ctx.tween(0.95, (q) => sky.light(to, q < 0.45 ? 1.28 * ease.out(q / 0.45) : 1 + 0.28 * Math.cos(((q - 0.45) / 0.55) * Math.PI * 0.5)), ease.linear); void this.gleam(day ? 1 : 2);
      await ctx.wait(0.35); audio.mood(to);
      if (from === 'none') { r.set(0, 0); void r.flood(0, [h[0], h[1], -10], { seconds: 3.2, reach: 64 }); audio.cue('colour'); void this.pair.fire(1, 0.8); } else audio.cue('nightfall');
      const swing = this.swing(from, to, day ? 2.6 : 2.2, day ? 1 : 0.55);
      await ctx.wait(0.55); void ctx.tween(1.2, (q) => sky.soak(q), ease.soft).then(() => sky.jump(to));
      if (day) { // the round one opens his eyes; the cat has seen a better place to lie
        void this.catTo('day'); await ctx.wait(0.35); void pair.wake('day', 1.5).then(() => { k.lookAt([h[0], h[1], h[2] + 6]); void k.play('pat', { speed: 1.4 }); });
        await swing; await ctx.wait(0.55); k.lookAt(null);
      } else { // he has just filled her cup, and is asleep before he has straightened up. And she opens her eyes. They never see each other
        void ctx.cam.play('pair', 1.5); void this.catTo('night'); await swing; void pair.wake('night', 1.35).then(() => k.lookAt(this.keeper.day)); await ctx.wait(1.7); void g.tell('s12.arrive', { high: true }); void k.play('miss', { speed: 1.5 }); await ctx.wait(1.0);
      }
      this.busy = false; void this.home(1.4);
      ctx.after(2.4, () => k.lookAt(null));
    });
  }

  // ───────────────────────────────────────────────────────────── the step

  /** Somebody wakes up on an ordinary day or night. */
  private async morning(w: Who): Promise<void> {
    const { pair } = this, ok = () => this.real === w && !this.ctx.gone && !this.did.met; this.idle = 9;
    if (this.step === 'push' || this.step === 'two') return;                       // (at the door he wakes up in push())
    await pair.wake(w, 1.5); if (ok() && pair.at[w] === 'seat') void this.keeper[w].play('look');
  }
  /**
   * Look first. The stones in the air have said everything and lie down again, the picture goes to the step, and each of the four things stirs once, one after the other: the round one, the water, the
   * fire, the thin one. That is all: what they are called she finds out by herself.
   */
  private look4(): Promise<void> {
    const { ctx, pair, keeper: { day, night } } = this, her = ctx.player, by = this.real === 'night';
    return ctx.cutscene(async () => {
      this.busy = true; void ctx.cam.play('four', 1.6, ease.inOut); audio.sfx('pebbles', { gain: 0.6 }); void this.swarm(false, 1.9);
      void her.walkTo([1.75, 0, -3.35], { speed: 3 } as never); if (!pair.full) pair.cup(true); if (!pair.lit) void pair.fire(1, 0.8);
      await ctx.wait(1.05); if (by) audio.sfx('snore', { gain: 0.35 }); void day.play(by ? 'tip' : 'pat', { speed: 1.3 });
      await ctx.wait(0.32); audio.sfx('plip', { gain: 0.6 }); this.wet = true; fx?.water([AT.cup[0], TERRACE + 1.2, AT.cup[2]], { n: 8, size: 0.45 });
      await ctx.wait(0.32); audio.sfx('fire', { gain: 0.4 }); void pair.fire(1.7, 0.25).then(() => pair.fire(1, 0.6)); fx?.sparkle([AT.fire[0], TERRACE + 1.6, AT.fire[2]], { size: 1.1, n: 8 });
      await ctx.wait(0.32); if (!by) audio.sfx('snore', { gain: 0.35 }); void night.play(by ? 'look' : 'tip', { speed: 1.3 });
      await ctx.wait(0.45); this.open4 = true; this.busy = false;
    });
  }
  /** Right: the thing itself shows it, at once. */
  private async glad(id: string): Promise<void> {
    const { ctx, keeper } = this;
    if (id === 'fire') return this.flare(); if (id === 'cup') return this.spill(true);
    const w: Who = id === 'round' ? 'day' : 'night', k = keeper[w]; if (this.real === w) { k.lookAt(ctx.player); await k.play('joy'); k.lookAt(null); return; }
    // asleep: one eye, a smile, and on he sleeps
    await k.play('wake', { speed: 1.6 }); if (ctx.gone || this.real === w || this.real === 'both') return; k.settle('sleep'); audio.sfx('snore', { gain: 0.35, delay: 0.3 });
  }
  /** Wrong: the thing does its best to be what she has called it. The leaf is back in her hand meanwhile. true = that was the whole joke. */
  private async sulk(id: string, sign: string): Promise<boolean> {
    const { ctx, place, pair, keeper } = this, up = (c: V3, h: number): V3 => [c[0], TERRACE + h, c[2] + 0.2];
    if (id === 'fire') {
      const a = up(AT.fire, 1.35);
      if (sign === '水') { audio.sfx('snuff'); audio.sfx('splash', { gain: 0.35 }); fx?.smoke(a, { n: 7, size: 1.3 }); await pair.fire(0.12, 0.25); await ctx.wait(0.7); audio.sfx('fire', { gain: 0.5 }); await pair.fire(1, 0.6); return true; }   // it sulks
      if (sign === '日') { audio.sfx('fire'); fx?.sparkle(a, { size: 1.8, n: 14 }); await pair.fire(2.1, 0.35); await ctx.wait(0.5); await pair.fire(1, 0.6); return true; }                                                                      // it puffs itself up: me, the sun!
      if (sign === '月') { audio.sfx('snore', { gain: 0.5 }); await pair.fire(0.25, 0.7); await ctx.wait(0.7); await pair.fire(1.25, 0.3); await pair.fire(1, 0.4); return true; }                                                               // it dozes off, and starts up
    }
    if (id === 'cup') {
      const c = place.cup, y = c.position.y, a = up(AT.cup, 1.0);
      if (sign === '火') { audio.sfx('bubble'); for (let i = 0; i < 3; i++) { fx?.smoke(a, { n: 3, size: 0.8 }); void ctx.tween(0.28, (k) => { c.rotation.z = Math.sin(k * Math.PI * 4) * 0.07; }, ease.linear); await ctx.wait(0.42); } c.rotation.z = 0; return true; }   // it boils
      if (sign === '日') { audio.sfx('whoosh', { gain: 0.4 }); await ctx.tween(0.7, (k) => { c.position.y = y + 1.15 * k; }, ease.out); await ctx.wait(0.35); await ctx.tween(0.3, (k) => { c.position.y = y + 1.15 * (1 - k); }, ease.in); c.position.y = y; audio.sfx('rap'); ctx.cam.shake(0.08, 0.2); fx?.water(a, { n: 9, size: 0.5 }); return true; }   // it rises. Not for long
      if (sign === '月') { const m = place.moonlet; audio.sfx('rin', { gain: 0.4 }); fx?.ring(a, { size: 0.8, n: 3 }); fx?.sparkle(a, { size: 1, n: 8 }); m.visible = true; void ctx.tween(0.4, (k) => m.scale.setScalar(CUP_SIZE * Math.max(0.05, k)), ease.back); await ctx.tween(1.5, (k) => { place.water.rotation.y = k * Math.PI * 2; }, ease.soft); place.water.rotation.y = 0; ctx.after(0.7, () => { m.visible = false; }); return true; }   // there is a small moon in it already
    }
    if (id === 'round' || id === 'thin') {
      const w: Who = id === 'round' ? 'day' : 'night', k = keeper[w], head: V3 = [k.pos.x, k.pos.y + (w === 'day' ? 1.9 : 2.5), k.pos.z + 0.3];
      if (this.real !== w) { if (sign === '水') fx?.water(head, { n: 8, size: 0.5 }); else if (sign === '火') fx?.puff(head, { size: 0.6, n: 6 }); audio.sfx('snore', { gain: 0.5 }); await k.play('tip'); return true; }      // asleep: he tips over, and back
      if (sign === '水') { audio.sfx('splash', { gain: 0.5 }); fx?.water(head, { n: 10, size: 0.55 }); await k.play('shake'); return true; }
      if (sign === '火') { audio.sfx('fire', { gain: 0.4 }); fx?.puff([k.pos.x, k.pos.y + 0.2, k.pos.z + 0.5], { size: 0.7, n: 8 }); k.hop(0.5); void k.play('surprise', { speed: 1.4 }); await ctx.wait(0.5); k.hop(0.35); await ctx.wait(0.7); return true; }   // a hot seat
      if (sign === '月' || sign === '日') { audio.sfx('snore', { gain: 0.5 }); await k.play(w === 'day' ? 'yawn' : 'faint', { speed: 1.2 }); return true; }
    }
    return false;
  }
  /** Fire comes back: the bowl flares, whatever the hour. From now on it never goes quite out. */
  private async flare(): Promise<void> { const { pair } = this; audio.sfx('fire'); fx?.sparkle([AT.fire[0], TERRACE + 1.8, AT.fire[2]], { size: 1.6, n: 14 }); await pair.fire(2.2, 0.45); await pair.fire(1, 0.9); }
  /** Water comes back: over the rim, down the step and once around the sand. */
  private async spill(live: boolean): Promise<void> {
    const { place, ctx } = this; this.pair.cup(true); place.spill.visible = place.ring.visible = true; if (live) ctx.after(1.2, () => { place.basin.visible = true; fx?.water([AT.basin[0], 1.2, AT.basin[2]], { n: 8, size: 0.5, quiet: true }); }); else place.basin.visible = true;
    if (!live) { runU.spill.value = runU.ring.value = 1; audio.loop('river', 0.2); return; }
    audio.sfx('splash', { gain: 0.6 }); audio.loop('river', 0.25, 2);
    await ctx.tween(1.1, (k) => { runU.spill.value = k; }, ease.in);
    await ctx.tween(2.6, (k) => { runU.ring.value = k; }, ease.soft);
  }

  // ───────────────────────────────────────────────────────────── the door

  /** Whoever is awake tries the door. He walks there while she may do what she likes; the film is only the push: a hand's breadth, and there is light behind it. It needs two, and the other one sleeps. */
  private async push(): Promise<void> {
    const { ctx, g, place, pair } = this, w = this.real; if (w !== 'day' && w !== 'night') return;
    const k = pair.keeper[w], e = sideOf(w), leaf = place.doors[w === 'day' ? 0 : 1], o = other(w), ok = (): boolean => this.real === w && !ctx.gone; if (g.is(`push.${w}`)) return;
    this.busy = true; if (!this.did.day && !this.did.night) { audio.sfx('rin', { gain: 0.3 }); void ctx.tween(1.2, (q) => this.plates(q)); }
    if (pair.asleep(w)) await pair.wake(w, 2.2); if (pair.at[w] !== 'door' && !(await pair.send(w, 'door', 5.4))) pair.set(w, 'door', false); if (!ok()) { this.busy = false; return; }
    await ctx.cutscene(async () => {
      void ctx.cam.play('door', 1.1); void k.turnTo(Math.PI); k.settle('push'); audio.hold(true); await ctx.wait(0.55); audio.sfx('creak', { gain: 0.6 }); place.light.visible = place.rays.visible = true; place.light.position.z = -1.3;
      await ctx.tween(0.6, (q) => { leaf.rotation.y = -e * 0.44 * q; rayU.value = 0.3 * q; }, ease.out); fx?.sparkle([e * 0.1, SILL + 1.9, BACK + 0.7], { size: 1.1, n: 8 });
      await ctx.tween(0.45, (q) => { leaf.rotation.y = -e * (0.44 + 0.02 * Math.sin(q * 26)); }, ease.linear);      // it trembles; that is all he can do
      await ctx.tween(0.17, (q) => { leaf.rotation.y = -e * 0.44 * (1 - q); rayU.value = 0.3 * (1 - q); }, ease.in); audio.sfx('thud', { gain: 0.6 }); ctx.cam.shake(0.1, 0.22); fx?.dust([e * 0.8, SILL + 0.1, BACK + 0.7], 'ground', { n: 6, size: 0.22 });
      place.light.visible = place.rays.visible = false; place.light.position.z = 0; rayU.value = 0;
      // over there: the other handle, and somebody who snores
      k.settle('stand'); void k.turnTo(-e * Math.PI * 0.62); k.lookAt(this.keeper[o]); audio.sfx('snore', { gain: 0.45, delay: 0.2 }); this.mark(`push.${w}`); if (!g.is(`push.${o}`)) void g.tell('s12.miss'); await ctx.wait(0.9); audio.hold(false);
      if (g.is(`push.${o}`)) { this.busy = false; await this.open(); } else void ctx.cam.play('main', 1.3);
    });
    if (this.busy) { await ctx.wait(1.0); this.busy = false; } // (the golden place in the sky comes when the sky is in the picture: three players saw it cut off at the upper edge, under the "?")
    ctx.after(2.5, () => { if (this.real === w) k.lookAt(null); });
  }
  /** It needs both. Now two places stand open in the sky, one for each light; and the mirror on the roof, which was two all the time, does as they do. */
  private async open(): Promise<void> {
    const { ctx } = this; if (this.did.apart) return; this.busy = true; void ctx.cam.play('main', 1.4); await ctx.wait(0.8);
    const l = discU[0].value, r = discU[1].value; audio.sfx('rin');
    await ctx.tween(0.45, (k) => { l.z = r.z = k; l.x = r.x = Math.max(l.x, k * 0.8); }); audio.sfx('gate', { gain: 0.6 });
    void ctx.tween(1.1, (k) => { this.apart(k); l.z = r.z = 1 - k; }, ease.inOut); await ctx.wait(0.4); audio.sfx('chime'); this.busy = false; this.mark('apart');
  }
  private apart(k: number): void {
    const { discs, clouds } = this.place, z = AT.mirror[2];
    for (const i of [0, 1] as const) { const x = (i ? 1 : -1) * APART * k; discs[i].position.x = clouds[i].position.x = x; discX[i].value = x; }
    discs[0].position.z = z + 0.24 * (1 - 0.5 * k); discs[1].position.z = z + 0.12 * k;
  }
  /** 日 and 月 let go of their places and cross the whole sky towards each other. Above the door they meet, and are one sign. */
  private async glide(): Promise<void> {
    const { ctx, g } = this, slots = g.rings[1].slots, mid: V3 = [0, 10.95, SKY_Z + 0.6], S = 3.1, night = this.real === 'night';
    void ctx.cam.play('main', 0.8); audio.mood('both'); fx?.hush(1.6);
    const two = slots.map((s) => { const a = g.sheets.add({ at: v3of(s.sheet.pos), glyph: s.current() ?? '', size: s.size }); a.gilt = 1; a.touch(); s.sheet.grow = 0; s.sheet.touch(); fx?.trail(a, { kind: 'gold', every: 0.25 }); return a; });
    audio.sfx('flutter'); audio.sfx('rin', { gain: 0.35, delay: 0.1 }); audio.sfx('rin', { gain: 0.35, pitch: 7, delay: 0.7 });
    await Promise.all(two.map((a, i) => a.fly([mid[0] + (i ? 1.36 : -1.36), mid[1] + S * 0.44, mid[2]], 1.5, { size: S, up: 1.2 }))); audio.sfx('tok');
    for (const a of two) void a.growTo(0, 0.3).then(() => a.free()); fx?.sparkle([mid[0], mid[1], mid[2] + 0.5], { size: 3, n: 16 });
    const made = await ink.fuse(ctx, { parts: ['日', '月'], result: '明', glow: night, speed: 1.35, place: { position: [mid[0], mid[1], mid[2] + 0.4], size: 4.5, style: 'paint', color: night ? [1, 0.97, 0.84] : [0.13, 0.07, 0.05] }, seats: [{ x: 0.21, y: 0.5, size: 0.42 }, { x: 0.79, y: 0.5, size: 0.42 }] });
    await ctx.wait(0.45); void ctx.tween(0.5, (k) => made.opacity(1 - k)).then(() => made.remove());
  }
  /** 明: day and night at once, the picture itself is the sign. The one minute this place has been waiting for: twelve seconds of it are a film, the rest happens while she may walk again. */
  private bright(): Promise<void> {
    const { ctx, g, sky, place, pair, keeper: { day, night } } = this, from = this.real;
    return ctx.cutscene(async () => {
      this.busy = true; this.visits++; this.real = 'both'; this.mark('real', 'both'); void ctx.cam.play('main', 1.1);
      const her = ctx.player; void her.walkTo([2.6, 0, 1.6]).then(() => { her.lookAt(day); void her.turnTo(-2.9); }); void g.fox.sit([3.7, 0, 1.4], { look: [0, 2, BACK + 3] });
      discU[0].value.y = 1; discU[1].value.y = 2; void ctx.tween(0.8, (k) => { discU[0].value.x = discU[1].value.x = Math.max(0.5, k); });
      audio.mood('both'); audio.cue('colour'); audio.sfx('whoosh');
      void sky.turn('both', 1.9); void this.swing(from, 'both', 1.7); void this.catTo('both');
      void ctx.name('明', [0, 4, BACK], { seconds: 2.6, reach: 50 }); void this.sign();
      pair.cup(true); void pair.fire(1); await ctx.wait(1.9);
      // four eyes open, and each sees that the other is awake. Music and wind hold their breath; in the silence two notes, one from each of them
      void ctx.cam.play('door', 1.6);
      for (const w of ['day', 'night'] as const) { const k = this.keeper[w]; k.stop(); k.relax(); k.settle(pair.at[w] === 'seat' ? 'sit' : 'stand'); }
      await ctx.wait(0.5); fx?.hush(2.2); await ctx.wait(0.3);
      day.lookAt(night); night.lookAt(day); void day.turnTo(1.0); void night.turnTo(-1.0);
      audio.cue('eyes');
      void day.play('see', { speed: 1.35 }); void night.play('see', { speed: 1.35 }); await ctx.wait(1.9); void g.tell('s12.meet');
      // each has always left something for the other one. Now they bring it
      void ctx.cam.play('meet', 1.9);
      const go = async (w: Who) => {
        const k = this.keeper[w], e = sideOf(w), thing = w === 'day' ? place.cup : place.bowl; pair.free(w);
        k.hold.add(thing); thing.position.set(0, -0.25, 0); thing.scale.setScalar(w === 'day' ? 0.54 : 0.62); audio.sfx(w === 'day' ? 'plip' : 'light', { gain: 0.6 }); k.settle('carry');
        await k.walkTo([e * 1.3, TERRACE, BACK + 2.95], { free: true, speed: 2.6, face: -e * 1.02 }); await ctx.until(() => k.gait < 0.03); k.settle('holdOut');
      };
      await Promise.all([go('day'), go('night')]); pair.at.day = pair.at.night = 'gift'; await ctx.wait(0.55);
      // each puts it down in front of the other, and then both bow, too deep
      this.put(place.cup, GIFT.cup); this.put(place.bowl, GIFT.bowl); day.settle('stand'); night.settle('stand'); await ctx.wait(0.25);
      void day.play('bow'); void night.play('bow'); await ctx.wait(0.46);
      audio.sfx('rap'); ctx.cam.shake(0.18, 0.25); day.hop(0.05); night.hop(0.05); void this.person(); this.g.keep('meet'); await ctx.wait(2.2); // (long enough to see it by herself: two who lean on each other are the sign for person. Tereza: "nobody explained it, I SAW it. I would love to look at it longer")
      void day.play('laugh'); void night.play('laugh'); await ctx.wait(0.8); this.opening = true; this.mark('met');
      void this.both();
    });
  }
  /** The door is on its way: the ribbon says "Go through the door" only when there is a way through it. */
  private opening = false;
  /** Two handles, two people: she may walk again while the door opens. */
  private async both(): Promise<void> {
    const { ctx, g, pair } = this; void ctx.cam.play('main', 2.6); this.busy = true;
    await Promise.all((['day', 'night'] as const).map(async (w) => { const k = this.keeper[w]; k.lookAt(null); await pair.send(w, 'door', 3.6); k.settle('push'); }));
    await ctx.wait(0.15); audio.sfx('gate'); audio.sfx('creak'); audio.folk(3);
    this.busy = false; g.fox.follow(); ctx.after(1.1, () => { this.opening = false; this.goal_(); }); await this.doors(true);
    for (const w of ['day', 'night'] as const) { const k = this.keeper[w], e = sideOf(w); void (async () => { await k.walkTo([e * 1.8, TERRACE, BACK + 2.45], { free: true, speed: 1.6, face: -e * 0.32 }); await ctx.until(() => k.gait < 0.03); k.settle('sit'); k.lookAt(this.keeper[other(w)]); })(); }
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
    audio.sfx('stamp'); await ctx.tween(0.7, (k) => s.setProgress(i, k), ease.out); await ctx.wait(1.7); await ctx.tween(0.9, (k) => s.setOpacity(i, 0.94 * (1 - k))); s.setOpacity(i, 0);
  }
  private put(thing: Place['cup'], at: V3): void { this.place.doors[0].parent!.add(thing); thing.position.set(at[0], at[1], at[2]); thing.rotation.set(0, 0, 0); thing.scale.setScalar(thing === this.place.cup ? 0.7 : 0.8); }
  /** The door swings in and light falls out. */
  private async doors(live: boolean): Promise<void> {
    const { doors: [a, b], light, rays } = this.place, set = (k: number) => { a.rotation.y = 1.45 * k; b.rotation.y = -1.45 * k; rayU.value = k; };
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
    if (this.spot === 'seat') { cat.settle('stand'); await cat.play('stretch', { speed: 1.9 }); if (!ok()) return; this.spot = 'away'; this.g.progress(); cat.hop(0.3); await cat.walkTo([AT.cat[0] + 1.6, 0, AT.cat[2] + 1.3], { free: true, speed: 2.6 }); if (!ok()) return; }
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
      if (w && !this.busy && !this.visit && !this.did.named && (r < 0.72 || this.spot !== 'rock')) this.pair.idle(w, 0.42 + 0.58 * ((r * 7.7) % 1));      // (small things, on his seat)
      else if (this.spot === 'rock') void this.cat.play(r < 0.86 ? 'wash' : 'stretch');
    }
    const f = g.fox, quiet = this.spot === 'rock' && f.here && !f.body.walking && !ctx.player.walking; this.still = quiet ? this.still + dt : Math.min(0, this.still);
    if (this.still > 9 && this.did.met) { this.still = -70; void this.onFox(); }      // (not while she is looking for something: then nothing else moves)
  }
  private async turnStone(): Promise<void> { const p = this.place.stones.loose, y = p.position.y; audio.sfx('tick'); await this.ctx.tween(1.3, (k) => { p.rotation.z = k * Math.PI * 2; p.position.y = y + Math.sin(k * Math.PI) * 0.35; }, ease.soft); p.rotation.z = 0; p.position.y = y; }
  private toys(): void {
    const { ctx, cat, g } = this; let n = 0;
    const act = async (a: string) => { await (ctx.player as unknown as { play?: (a: string) => Promise<boolean> }).play?.(a); };
    // everybody wants to stroke the cat: close enough to see what it thinks of that, and what it is lying on
    const stroke = async () => {
      const seat = this.spot === 'seat', near = this.step === 'door'; n++; if (near) { void ctx.cam.play(seat ? 'hut' : 'rock', 1.1); await ctx.wait(0.75); }      // (while something is asked of her the picture stays where it is)
      if (near) { void act('reach'); await ctx.wait(0.35); } audio.sfx('purr');
      // under its roof it stays down (a yawn would hide its face behind the tiles) and is not going anywhere; in the sun it has room
      if (!seat) await cat.play(n % 2 ? 'yawn' : 'stretch'); else if (n % 2) { cat.settle('knead'); await ctx.wait(1.8); if (this.spot === 'seat') cat.settle('loaf'); } else { void cat.play('one'); await ctx.wait(1.6); }
      if (near) { await ctx.wait(0.5); await this.home(1.3); }
    };
    const here = (): boolean => this.step !== 'door';      // while she is looking for something the cat answers at once, from where it is; afterwards she goes and strokes it
    ctx.interact({ id: 'cat', at: cat, lift: 0.45, r: 0.95, get remote() { return here(); }, stand: [AT.cat[0] + 1.45, AT.cat[2] + 1.5], priority: 0.15, when: () => this.spot === 'seat', use: stroke });
    ctx.interact({ id: 'cat.rock', at: cat, lift: 0.3, r: 0.95, get remote() { return here(); }, stand: [AT.rock[0] - 2.05, AT.rock[2] + 0.9], priority: 0.15, when: () => this.spot === 'rock', use: stroke });
    for (const w of ['day', 'night'] as const) {
      const k = this.keeper[w];
      ctx.interact({ id: w === 'day' ? 'round' : 'thin', at: k, lift: 1.2, r: 0.95, remote: true, priority: -0.1, use: async () => {
        ctx.player.lookAt(k); ctx.after(1.6, () => ctx.player.lookAt(null)); void act('bow'); n++;
        if (this.real !== w && this.real !== 'both') { audio.sfx('snore'); await k.play('tip'); return; }
        k.lookAt(ctx.player); await ctx.wait(0.25); await k.play(n % 3 === 1 ? 'wave' : n % 3 === 2 ? 'bow' : 'nod'); k.lookAt(null);
      } });
    }
    // the door answers at once, from wherever it is clicked: two leaves of stone, two rings, they shiver, and stay shut; and whoever is awake shakes his head
    ctx.interact({ id: 'door', at: [0, SILL + 1.9, BACK + 0.1], r: 2.1, remote: true, priority: -0.2, when: () => !this.did.met && !this.busy, use: async () => {
      const [l, r] = this.place.doors, a = l.rotation.y, b = r.rotation.y; ctx.player.lookAt([0, SILL + 2, BACK]); ctx.after(1.8, () => ctx.player.lookAt(null)); audio.sfx('knock'); audio.sfx('rin', { gain: 0.3 });
      void ctx.tween(0.7, (q) => { const o = Math.sin(q * Math.PI * 9) * (1 - q) * 0.03; l.rotation.y = a + o; r.rotation.y = b - o; }, ease.linear); fx?.dust([0, SILL + 0.1, BACK + 0.7], 'ground', { n: 8, size: 0.24 });
      const w = this.real; if (w === 'day' || w === 'night') { const k = this.keeper[w]; k.lookAt(ctx.player); await k.play('shake'); k.lookAt(null); } else await ctx.wait(0.6);
      g.remark('not.1-2.door');
    } });
    // Four old things that wait for their word. Whoever knocks on one gets an answer: dry, cold, hollow; and later water, fire, a ring on the moon.
    const { cup, bowl } = this.place, full = () => this.did.named, thing = (id: string, at: V3, r: number, stand: V2, use: () => Promise<void>, when: () => boolean = () => true) => ctx.interact({ id, at, r, stand, priority: -0.25, when: () => !this.did.met && when(), use });
    const rock = (m: { rotation: { z: number } }, by: number) => ctx.tween(0.9, (q) => { m.rotation.z = Math.sin(q * Math.PI * 5) * (1 - q) * by; }, ease.linear);
    thing('old.basin', [AT.basin[0] - 0.25, 1.5, AT.basin[2]], 0.95, [AT.basin[0] + 0.15, AT.basin[2] + 1.5], async () => {
      void act('peek'); await ctx.wait(0.5); const y = 1.16, x = AT.basin[0], z = AT.basin[2];
      if (full()) { fx?.water([x, 1.25, z], { n: 9, size: 0.45, quiet: true }); audio.sfx('splash', { gain: 0.4 }); await ctx.wait(0.8); return; }
      audio.sfx('rap', { pitch: 7, gain: 0.6 }); await ctx.wait(0.45); fx?.drip([x - 0.1, 1.6, z - 0.05], { floor: y, size: 0.09 }); await ctx.wait(0.4); audio.sfx('plip', { gain: 0.5 }); fx?.ring([x - 0.05, y, z], { size: 0.4 }); await ctx.wait(0.8);      // the last drop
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
    this.real = r === 'both' && !met ? 'day' : r; const step = this.step; sky.jump(this.real); this.light(this.real); if (!mute) { audio.mood(this.real === 'none' ? 'day' : this.real); audio.folk(named ? 3 : 1); }
    ctx.reveal.set(0, this.real === 'none' ? 0 : 1);
    discU[0].value.set(this.rest, this.real === 'night' ? 2 : 1, 0, 0); discU[1].value.set(this.rest, this.real === 'night' || this.real === 'both' ? 2 : 1, 0, 0);
    this.apart(this.did.apart || met ? 1 : 0); place.stones.lift(this.aloft ? 1 : 0); this.plates(named && !met ? 1 : 0);
    for (const w of ['day', 'night'] as const) pair.set(w, named && !met && this.did[w] ? 'door' : 'seat', this.real !== w && this.real !== 'both');
    const lit = this.real === 'day' || this.real === 'both';
    void pair.fire(lit || named || step === 'four' ? 1 : 0); pair.cup(this.real === 'night' || this.real === 'both' || named || step === 'four');
    // each of the four that has its word already shows it (some of them may have it, from before)
    const has = (id: string): boolean => named || (g.sets[0]?.set.isRight(id) ?? false);
    if (has('cup')) void this.spill(false); else { runU.ring.value = runU.spill.value = 0; }
    if (this.real === 'none') this.catAt('seat'); else this.catAt(this.real === 'night' ? 'wall' : 'rock');
    rayU.value = 0; this.way.on = false; place.light.visible = false;
    // what she was in the middle of stands open at once; only the empty white sky shows once more what is missing in it
    // (nothing hangs on the four yet: then she sees their signs once more, she may have been away for a day)
    this.open4 = named || (step === 'four' && ['cup', 'fire', 'round', 'thin'].some(has)); this.ready = (step === 'four' && !this.open4) || (step === 'push' && this.real !== 'none' && !this.did[this.real as Who]) ? null : step; this.since = step === 'sun' ? 2.2 : 3;
    if (met) {
      this.put(place.cup, GIFT.cup); this.put(place.bowl, GIFT.bowl);
      for (const w of ['day', 'night'] as const) { const e = sideOf(w), k = keeper[w]; pair.stand(k, [e * 1.8, TERRACE, BACK + 2.45], -e * 0.32); k.lookAt(keeper[other(w)]); }
      void this.doors(false);
    }
    this.goal_();
    if (!mute) ctx.cam.cut(this.view);
  }
}
