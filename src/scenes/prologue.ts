/**
 * PROLOGUE · One Letter Left. docs/acts/act1.md §1, docs/STORY.md §1.6 and §3.
 *
 *   1 letter   two mittens, a blank envelope. "Open": and it opens. A page she cannot read, also not upside down
 *   2 street   the lens rises back over her head, and up the mountain the lanterns are lit, one by one, to the star on top. One letter left, and no name on it
 *   3 window   the first steps are hers: the last lit window. Somebody leans over the page, shakes his head. The light goes out
 *   4 up       nobody down here can read it. She sets out for the star, and in that moment it goes out
 *   5 dark     fourteen lanterns, from the summit down to her; the wind; the page is gone. Cut to the music (cue 'wind', 7.2 s to the white)
 *   6 wave     every sign flies up the mountain, and the colour runs after them. White. Silence
 *   7 white    "Well." An envelope for the bag, a hat for the way, footprints of ink; and up the path she goes, behind her own scarf
 *
 * (Until 28 December the street came first and the envelope was opened twice, on the title and once more: "the letter again. Open it for real?")
 * Saved in prologue.s: 1 (only in older climbs: she has seen the street, the envelope is shut), 2 the page is out, 3 read, 4 the window is dark, 5 white (and as flags: prologue.out .read .dark .white).
 * Coming back starts at the beginning of the step she was in.
 */
import { Vector3 } from 'three';
import { CH, type Courier } from '../chars';
import { audio } from '../audio/index.ts';
import { fx } from '../fx';
import { ink } from '../ink/app';
import type { MoodSpec } from '../core/mood';
import type { Shot } from '../core/camera';
import { ease, type Ease } from '../core/ease';
import { defineScene, type SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { game, stage, type Stage } from '../game';
import { clamp, lerp, smoothstep, type V3 } from '../kit/geo';
import { ENVELOPE, Hold, SHEET } from './prologue.hold';
import { BARREL, COVER, DOOR, HANDS, HER, HOLD, LAMPS, LAST, LAST_LAMP, LIGHT_CH, MILESTONE, NEAR, NIGHT, PAGE, PANE, PITCH, SHOP, SHOT, SNOWMAN, SUMMIT, WHITE, buildStreet, ground, inHouse, type Street } from './prologue.set';
import { Footprints, NearSnow, Plop, Smoke, Star, Words, inkWords } from './prologue.wind';

/** Where the mittens hold the page: so that the thumbs lie on the word for 'letter' in line 1, whichever way up it is. */
const GRIP = [SHEET.w / 2 - 0.026, -0.0155] as const;
const D = Math.PI / 180, AT = HER[2];
/** Looking down at her hands: only the paper is bright. */
const DIM: Partial<MoodSpec> = { light: '#2a3f6e', shade: '#101a36' }, UNDIM: Partial<MoodSpec> = { light: NIGHT.light!, shade: NIGHT.shade! };
/** Close to her, while the wind has the page. */
const NEAR_HER: Shot = { ...SHOT, look: [1.05, 1.22, 4.4], frame: [9.0, 5.06], pitch: 4.2, parallax: 0.6 };
/** Where her boots may go: the street, an aisle between the fence and the shop, up to the walls, and a little way into the path. */
const FLOOR: [number, number][] = [[-9.4, 9.4], [10, 9.4], [10, 5.6], [6.3, 5.6], [6.3, 4.5], [10, 4.1], [10, 2.9], [5.8, 2.0], [4.4, 0.5], [2.7, -5.2], [0.2, -5.2], [-1.9, 0.3], [-3.85, 0.62], [-8.4, 2.45], [-8.5, 4.2], [-7.6, 5.7]];
const KNOCK = inHouse(LAST, PANE.x + 0.55, 0, LAST.d / 2 + 0.99);
const DOORSTEP = inHouse(LAST, DOOR + 0.15, 0, LAST.d / 2 + 0.95);
const UNDER_LAMP: V3 = [0.55, 0, 5.75];
/** Seconds of the cue 'wind' (src/audio/cues.ts, the same numbers there): the lamps go out, the page stands up in her hands, the storm. White is 3.3 s after that. */
const PAGE_UP = 2.0, STORM = 4.0;
const STEPS = ['', 'open', 'out', 'read', 'dark', 'white'];
/** How she is in every other place: metres a second, half the width of what she holds. */
const WALK = 2.3, SPAN = 0.085;

interface Key { t: number; eye: V3; look: V3; fov: number }
const eyeOf = (s: Shot): V3 => { const p = (s.pitch ?? 0) * D, y = (s.yaw ?? 0) * D, th = Math.tan(((s.fov ?? 20) * D) / 2), d = Math.max(s.frame![1] / 2 / th, s.frame![0] / 2 / (th * (16 / 9))); return [s.look[0] + Math.sin(y) * Math.cos(p) * d, s.look[1] + Math.sin(p) * d, s.look[2] + Math.cos(y) * Math.cos(p) * d]; };
const key = (t: number, s: Shot): Key => ({ t, eye: eyeOf(s), look: s.look, fov: s.fov ?? 20 });
/**
 * The crane: from her eyes straight up over the envelope, back over the top of her hood, and away until she is small. She may only be seen from OVER on:
 * there the lens looks steeply down in front of her and her hood is just below the picture, so she comes into it from the lower edge and never fills it.
 */
const OVER = 0.13;
const crane = (from: Shot): Key[] => [key(0, from), { t: OVER, eye: [0.06, 1.30, AT - 0.20], look: [0.02, 0.56, HOLD[2]], fov: 31 }, { t: 0.27, eye: [0.22, 1.98, AT + 0.95], look: [0, 0.74, AT - 0.75], fov: 32 }, { t: 0.47, eye: [0.30, 2.40, AT + 4.3], look: [0, 1.05, AT - 1.7], fov: 34 }, { t: 0.73, eye: [0.10, 3.60, 17.4], look: [0, 2.0, 0.3], fov: 32 }, key(1, SHOT)];
const RISE = crane(COVER), AWAY = crane(HANDS), DOWN = AWAY.map((k) => ({ ...k, t: 1 - k.t })).reverse();
/** How softly the letter sounds as long as nobody can read it. */ const LOW = 0.4;
/** Notes for thirteen lanterns, from her up to the summit: the scale of the prologue, as distances from the A of 'ding'. */
const UP = [-10, -8, -7, -3, -2, 2, 4, 5, 9, 10, 14, 16, 17];

class Prologue {
  st!: Street; words!: Words; late!: Words; plop!: Plop; star!: Star; smoke!: Smoke; snow!: NearSnow; feet!: Footprints; hold!: Hold; g!: Stage;
  /** What is going on, for bots and tests. */
  now = 'cover';
  private readonly shot: { eye: [number, number, number]; look: [number, number, number]; fov: number; parallax: number } = { eye: [0, 0, 0], look: [0, 0, 0], fov: 30, parallax: 0 };
  constructor(readonly ctx: SceneCtx) {}
  get her() { return this.ctx.player as unknown as Courier; }

  async build(): Promise<void> {
    const { ctx } = this;
    ctx.reveal.set(0, 1);
    this.g = stage(ctx, { card: 'later', fox: 'none', sheets: 2, signs: 4, ground: 'snow' });
    await ctx.breathe(); this.st = await buildStreet(ctx);
    // Behind the first cover there are two mittens and an envelope: no sign of the street, and the page is still inside. Those are painted when the cover is up.
    const near = !store.num('prologue.s') && ctx.app.hurry, later = (job: () => Promise<void>) => (near ? ctx.later(job) : job()); ink.atlas.lazy = near;
    await inkWords(ctx, this.st.signs);
    this.words = new Words(ctx, this.st.signs, SUMMIT); this.late = new Words(ctx, [], SUMMIT, 8); this.plop = new Plop(ctx); this.star = new Star(ctx, this.st.starAt); this.smoke = new Smoke(ctx, inHouse(LAST, 0, LAST.wall + (LAST.w / 2) * Math.tan(LAST.pitch * D) + 0.62, -LAST.d * 0.22)); this.snow = new NearSnow(ctx); this.feet = new Footprints(ctx); ink.atlas.lazy = false;
    if (near) void ctx.later(async () => { for (const _ of ink.atlas.rest()) await ctx.breathe(); });
    await ctx.breathe();
    this.hold = new Hold(ctx, HOLD, PITCH); await ctx.breathe(); this.hold.page.lamp([LAST_LAMP[0], 1.35, LAST_LAMP[2]], 1.4, [0.95, 0.56, 0.20]);
    await ctx.breathe(); await later(() => this.hold.page.paint());
    ctx.nav.area(FLOOR, ground);
    for (const [x, , z, r] of [[...BARREL, 0.5], [...MILESTONE, 0.4], [...SNOWMAN, 0.42], [...LAST_LAMP, 0.24], [1.35, 0, -4.4, 0.24]] as const) ctx.nav.block({ x, z, r });
    ctx.on('step', (e) => { if (e.who !== 'player' || !this.her.visible) return; this.feet.add(e.x, ground(e.x, e.z), e.z, ctx.player.yaw); });
    ctx.on('scene:backdrop', () => { const s = store.num('prologue.s'); if (s) this.still(s); else this.toCover(); }); ctx.on('scene:enter', () => { if (this.now === 'still') this.still(this.kept); else this.arrive(); const s = store.num('prologue.s'); if (s && s < 5) this.air(2); });
    ctx.on('scene:leave', () => { audio.hold(false); audio.loop('snow', 0, 1); audio.loop('wind', 0, 1); });       // also when she leaves early, by the map
    ctx.own({ dispose: () => { const { her } = this; this.stand(false); her.dark = false; her.wearing('hat'); her.visible = true; her.scarf.mood = 'free'; her.span = SPAN; her.surface = 'ground'; her.prints = true; her.lookAt(null); her.settle('stand'); } }); // the next place wants her by day, on her feet
    ctx.on('action', (e) => { if (e.name === 'hint') this.called = true; });
    ctx.app.report('prologue', () => ({ now: this.now, s: store.num('prologue.s'), want: this.want }));
    this.trail(); this.things();
    ctx.onUpdate((dt) => this.update(dt));
  }
  /** She has come up the road from the lower edge of the picture. */
  private trail(): void { for (let i = 0; i < 17; i++) { const t = i / 16, x = -0.75 * (1 - t) ** 1.6 + 0.05 * Math.sin(i * 1.3), z = 13.8 - (13.5 - AT) * t; this.feet.add(x, ground(x, z), z, Math.PI - 0.12 * (1 - t), 0.9); } }
  private opening = false; private calm = 0;
  private update(dt: number): void {
    const { ctx } = this;
    this.snow.update(dt);
    this.words.update(dt); this.late.update(dt);
    if (this.inHand) this.carry();
    // Whoever stands still in the white is told by the scarf where to go.
    if (this.now === 'leave') { this.calm = ctx.player.walking || ctx.player.gait > 0.15 ? 0 : this.calm + dt; const m = this.calm > 1.2 ? 'flag' : 'free'; if (this.her.scarf.mood !== m) this.her.scarf.mood = m; }
    if (this.her.scarf.mood === 'flag') { const t = ctx.time, p = this.her.scarf.pull; p[0] = 0.40 + 0.10 * Math.sin(t * 1.9); p[1] = 0.76 + 0.10 * Math.sin(t * 2.7 + 1); p[2] = -0.45; }      // up the mountain; the waves in it are the scarf's own
    if (this.now === 'cover' && !this.opening) this.hold.warm = 1 + 0.06 * Math.sin(ctx.time * 7) + 0.04 * Math.sin(ctx.time * 17.3);
  }

  // ───────────────────────────────────────── small tools
  /** A click, a finger, Space or Enter, even while the world is locked. */
  private tap(seconds = 0): { done: Promise<boolean>; off: () => void } {
    const { ctx } = this; let end: (hit: boolean) => void = () => undefined;
    const done = new Promise<boolean>((r) => { end = r; }), down = () => fin(true), off = ctx.on('action', (e) => { if (e.name === 'use') fin(true); });
    const fin = (hit: boolean) => { window.removeEventListener('pointerdown', down, true); off(); end(hit); };
    window.addEventListener('pointerdown', down, true); ctx.own({ dispose: () => fin(false) });
    if (seconds) void ctx.wait(seconds).then(() => fin(false));
    return { done, off: () => fin(false) };
  }
  private mark(n: number): void { if (store.num('prologue.s') < n) { store.set('prologue.s', n); store.set(`prologue.${STEPS[n]}`, true); store.save(); } }
  /** Cubic path through keys. */
  private async fly(keys: readonly Key[], seconds: number, e: Ease = ease.soft, each?: (k: number) => void): Promise<void> {
    const s = this.shot, n = keys.length, m = (i: number, f: 'eye' | 'look', c: number): number => { const a = keys[Math.max(0, i - 1)], b = keys[Math.min(n - 1, i + 1)]; return (b[f][c] - a[f][c]) / (b.t - a.t || 1); };
    await this.ctx.tween(seconds, (k) => {
      let i = 0; while (i < n - 2 && keys[i + 1].t < k) i++;
      const a = keys[i], b = keys[i + 1], h = b.t - a.t, t = clamp((k - a.t) / h, 0, 1), t2 = t * t, t3 = t2 * t, A = 2 * t3 - 3 * t2 + 1, B = t3 - 2 * t2 + t, C = -2 * t3 + 3 * t2, E = t3 - t2;
      for (let c = 0; c < 3; c++) { s.eye[c] = A * a.eye[c] + B * h * m(i, 'eye', c) + C * b.eye[c] + E * h * m(i + 1, 'eye', c); s.look[c] = A * a.look[c] + B * h * m(i, 'look', c) + C * b.look[c] + E * h * m(i + 1, 'look', c); }
      s.fov = lerp(a.fov, b.fov, t); s.parallax = smoothstep(0.3, 1, k); this.ctx.cam.cut(s as unknown as Shot); each?.(k);
    }, e);
  }
  /** (As long as the big hands are there, her own two hang down: nobody has four.) Where the crane is, 0 at her hands .. 1 wide: when she is to be seen, how much of the painted night is left behind her hands, her lantern, the end of her scarf. */
  private rig(k: number): void {
    const { hold } = this; this.ctx.player.visible = k >= OVER; hold.veil(1 - smoothstep(0.07, 0.19, k)); hold.scarf(smoothstep(0.015, 0.085, k)); this.st.lamp(LAMPS - 1, lerp(0.34, 1, smoothstep(0.03, 0.26, k)));
  }
  /** Lines leave by themselves; a click hurries them. */
  private async line(id: Parameters<Stage['tell']>[0], hold: number): Promise<void> { const t = this.tap(); await Promise.race([this.g.tell(id, { hold }), t.done]); t.off(); }
  /** The star on the top: its light on the snow and its rays. */
  private shine(k: number): void { this.st.star(k); this.star.power = k; }
  private look(at: V3 | null): void { this.ctx.player.lookAt(at); }
  /** While we look at her hands no key and no click makes her walk. */
  private stand(still: boolean): void { this.ctx.app.rooted = still; this.her.speed = still ? 0 : WALK; }

  /** Nobody is meant to know yet who she is: a dark shape, hood up, and a red scarf. */
  private arrive(): void { const { ctx, her } = this; her.dark = true; her.wearing('hood'); her.span = SHEET.w / 2; her.surface = 'snow'; her.prints = false; for (const c of [0, CH.dress]) ctx.reveal.set(c, 1); for (const a of ctx.actors) if (a !== ctx.player) a.visible = false; }

  /** The street as it is after a saved step, from the wide lens: under the cover, and when she comes back. */
  private kept = 0;
  private still(s: number): void {
    const { ctx, hold } = this;
    this.now = 'still'; this.kept = s; this.arrive(); hold.close(false); hold.reset(); hold.page.visible = false; ctx.player.visible = true; ctx.cam.cut('main');
    if (s >= 5) { this.words.fly.value = 1e3; this.blank(0); this.her.wearing('hat'); ctx.player.place(UNDER_LAMP, Math.PI); return; }
    ctx.mood.set(NIGHT); this.allLit();
    this.smoke.amount.value = s >= 4 ? 0 : 1; if (s >= 4) { this.st.window(0); ctx.player.place([-3.6, 0, 4.6], Math.PI * 0.9); } else ctx.player.place(HER, Math.PI);
    if (s >= 3) this.take(true);
  }

  // ───────────────────────────────────────── 1 cover
  private toCover(): void {
    const { ctx, st } = this; this.now = 'cover';
    this.arrive(); ctx.player.visible = false;
    this.hold.reset(); this.hold.close(true); this.hold.veil(1); ctx.cam.cut(COVER);
    this.unlit(); st.lamp(LAMPS - 1, 0.34); ctx.mood.set(DIM);
  }
  /** Under the music the snow and the wind of the street are only a breath. */
  private air(fade: number): void { audio.loop('snow', 0.5, fade); audio.loop('wind', 0.16, fade); }
  /** Somebody lights the way up the mountain, bend by bend, while the lens moves back; the last light is a star. Resolves with the star. */
  private async light(after: number): Promise<void> {
    const { ctx, st } = this;
    await ctx.wait(after);
    for (let n = 0; n < LAMPS - 1; n++) {
      const i = LAMPS - 2 - n, top = i === 0; void ctx.tween(top ? 0.9 : 0.42, (k) => st.lamp(i, k < 0.3 ? k * 4.4 : 1.32 - 0.32 * smoothstep(0.3, 1, k)), ease.linear);
      if (n < 2) audio.sfx('light', { gain: 0.7 });
      audio.sfx('ding', { take: 0, pitch: UP[n], gain: top ? 1.1 : 0.34 + 0.034 * n, pan: clamp((st.lights[i][0] - 4) * 0.05, -0.6, 0.6) });
      if (top) { audio.star(); audio.hold(false); this.air(5); audio.sfx('sparkle', { gain: 0.6, delay: 0.1 }); void ctx.tween(1.1, (k) => this.shine(k < 0.25 ? k * 6 : lerp(1.5, 1, smoothstep(0.25, 1, k))), ease.linear); } else if (n < LAMPS - 3) await ctx.wait(0.26 - 0.010 * n); else { await ctx.wait(0.1); audio.star(false); await ctx.wait(0.55); } // (thirteen notes, and before the last one everything holds its breath: the star comes out of a silence)
    }
  }
  private unlit(): void { for (let i = 0; i < LAMPS - 1; i++) this.st.lamp(i, 0); this.shine(0); }
  private allLit(): void { for (let i = 0; i < LAMPS; i++) this.st.lamp(i, 1); this.shine(1); this.ctx.player.visible = true; }

  // ───────────────────────────────────────── 2 letter
  private turns = 0; private up = 0; private since = 0; private touched = 0; private folded = false;
  /** She has tried both ways up and wants to put it away. */
  private enough = false;
  /** What a click means in the close-up. */
  private want: '' | 'flap' | 'page' = '';
  /** Three spots along the pleat, wherever it is now. */
  private readonly foldAt = [new Vector3(), new Vector3(), new Vector3()];
  private async letter(): Promise<void> {
    const { ctx, hold } = this, h = hold.at, pg = hold.page, s = store.num('prologue.s');
    const grip = (b: number, a = 1) => { for (const [p, s] of [[h.left, -1], [h.right, 1]] as const) { p.x = s * lerp(ENVELOPE.w / 2, GRIP[0], b); p.y = lerp(-0.012, GRIP[1], b); p.z = 0.030 * a; } };
    if (s < 2) await ctx.cutscene(async () => {
      if (s < 1) { audio.greet(); await ctx.wait(0.05); this.toCover(); this.opening = true; }      // the game has put her where she stood; the lens stays with the hands. No music yet: it begins with the star
      else { // (a climb from before: she stands in the street, the envelope is shut)
        this.stand(true); this.her.settle('holdOut'); hold.reset(); void ctx.mood.to(DIM, 1.8);
        await this.fly(DOWN, 1.9, ease.inOut, (k) => { if (k > 0.55 && !hold.isClose) { hold.close(true); this.her.settle('stand'); } this.rig(1 - k); });
      }
      this.now = 'flap'; this.stand(true); void ctx.tween(0.9, (k) => { hold.warm = lerp(1, 0.55, k); hold.scarf(Math.max(s < 1 ? 0 : 1, k)); });
      // "Open." It opens. She has been asked once, and once is enough.
      let last = 0; const lift = (to: number, s: number, e: Ease = ease.inOut) => { const from = h.flap.tilt, me = ++last; return ctx.tween(s, (k) => { if (me === last) h.flap.tilt = lerp(from, to, k); }, e); };
      audio.sfx('leaf'); await lift(-0.62, 0.34); await lift(-0.40, 0.24);
      audio.sfx('page', { gain: 1.3 }); this.murmur(); void this.g.tell('pro.3', { hold: 2.2 }); void lift(-3.35, 0.42, ease.out); await ctx.wait(0.22);
      // Out it comes, folded once, on its side; turns upright, opens.
      h.page.on = true; h.page.r = Math.PI / 2; h.page.z = -0.0012; pg.book = 1; hold.stiff(1); hold.size = 0.72;
      await ctx.tween(0.5, (k) => { h.page.y = 0.125 * k; }, ease.inOut);
      audio.sfx('page', { pitch: 2, delay: 0.25, gain: 1.2 }); void ctx.wait(0.4).then(() => this.murmur());
      void ctx.cam.play(PAGE, 1.1);
      await ctx.tween(0.95, (k) => {
        const a = smoothstep(0, 0.55, k), b = smoothstep(0.25, 1, k);
        h.page.y = lerp(0.125, 0, a); hold.size = lerp(0.72, 1, smoothstep(0, 0.7, k)); h.page.z = lerp(-0.0012, 0.030, smoothstep(0, 0.4, k)); h.page.r = (Math.PI / 2) * (1 - smoothstep(0.05, 0.75, k)); pg.book = 1 - b; hold.stiff(1 - smoothstep(0.35, 0.8, k));
        h.env.y = h.flap.y = -0.30 * smoothstep(0.1, 0.9, k); grip(b, a);
        for (const p of [h.left, h.right]) { p.y -= 0.03 * Math.sin(a * Math.PI); p.tilt = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.9; }
      }, ease.linear);
      this.mark(2); void this.g.tell('pro.4', { hold: 2.6 }); this.murmur();
    });
    // The page picture. This is also where a reload brings her back to.
    this.now = 'page'; this.stand(true); hold.warm = 0.55; hold.close(true); hold.veil(1); hold.scarf(1); hold.size = 1; ctx.player.visible = false; h.env.on = h.flap.on = false; Object.assign(h.page, { on: true, x: 0, y: 0, z: 0.030, r: 0 }); pg.book = 0; hold.stiff(0); grip(1); this.st.lamp(LAMPS - 1, 0.34); h.left.tilt = h.right.tilt = 0;
    if (!ctx.cam.moving) ctx.cam.cut(PAGE);
    ctx.mood.set(DIM);
    this.since = this.touched = ctx.time; this.turns = 0; if (this.g.is('turned')) this.g.mark('turned', 0); this.folded = false; this.want = 'page'; this.aim();
    this.enough = false;
    // The page cannot keep still, either: whoever waits sees it begin to turn, and fall back.
    let rest = 1.6; const nod = ctx.every(0.1, () => {
      if (this.want !== 'page' || this.turns || this.up || (rest -= 0.1) > 0) return; rest = 3.6; audio.sfx('page', { pitch: 3, gain: 0.35 });
      void ctx.tween(0.95, (k) => { if (this.turns || this.up || this.want !== 'page') return; const a = 0.17 * Math.sin(Math.min(1, k * 1.35) * Math.PI) * (1 - 0.35 * k) - 0.03 * Math.sin(Math.max(0, k - 0.74) / 0.26 * Math.PI); h.page.r = a; for (const [p, e] of [[h.left, -1], [h.right, 1]] as const) { p.y = GRIP[1] + e * GRIP[0] * a; p.r = a; } }, ease.linear);
    });
    // She hears what she cannot read: note by note the first line goes on, as long as she looks. Her breath; and somewhere down in the village a bell.
    let next = 1.6; const line = ctx.every(0.1, () => { if (this.want !== 'page' || this.turns || (next -= 0.1) > 0) return; next = this.word % 2 ? 2.1 : 1.6; this.murmur(); });
    audio.sfx('breathe', { gain: 0.6, delay: 0.7 }); audio.sfx('bell', { gain: 0.15, pitch: 5, far: 0.75, pan: -0.5, delay: 2.9 });
    // One click: upside down. It does not help, and she puts it away; a second click, and she does that at once. (Whoever only looks is not kept here, either.)
    await ctx.until(() => { const t = ctx.time - this.since; return this.up === 0 && (this.enough || (this.turns > 0 && ctx.time - this.touched > 2.9) || t > 15); });
    nod(); line(); this.want = ''; this.now = 'back';
    game.ui.hush();
    // She lowers it. The lens goes up and back over her head, and up the mountain somebody lights the way, bend by bend; as soon as it is far enough the page is the small one in her mittens.
    await ctx.cutscene(async () => {
      this.unlit(); audio.sfx('page', { pitch: -2 });
      const yl = h.left.y; await ctx.tween(0.5, (k) => { h.page.y = -0.105 * k; h.left.y = yl - 0.105 * k; h.right.y = GRIP[1] - 0.105 * k; }, ease.inOut);
      const lit = this.light(1.0); void ctx.mood.to(UNDIM, 2.4); void ctx.wait(0.4).then(() => { audio.read(7, undefined, LOW * 1.1); }); // (the windows come into view: the last word of the line, with its warm chord, and it stays open)
      void ctx.wait(0.5).then(() => this.g.tell('pro.1', { hold: 1.5 })).then(() => this.g.tell('pro.2', { hold: 2.6 }));
      await this.fly(AWAY, 4.2, ease.inOut, (k) => { this.rig(k); hold.scarf(1); if (k > 0.40 && hold.isClose) { hold.close(false); hold.reset(); this.take(true); } });
      ctx.cam.cut('main'); await lit;
    }, { skip: true });
    this.allLit(); this.mark(3); audio.hold(false); this.air(3); this.stand(false);
  }
  /** The first line of the letter, one note for every word of it, as slowly as somebody tries to read. At the very end she touches the words, and these are the notes (src/audio/read.ts). */
  private murmur(): void { if (this.word < 14) audio.read(this.word++, undefined, LOW); }
  private word = 0;
  private aim(): void { const x = HOLD[0] + (this.turns % 2 ? 0.0666 : -0.0666); this.foldAt.forEach((p, i) => { const up = 0.06 * (1 - i); p.set(x, HOLD[1] + 0.02 + up * Math.cos(PITCH * D), HOLD[2] + 0.03 - up * Math.sin(PITCH * D)); }); }
  /** She turns it round, to be sure. */
  private async turn(): Promise<void> {
    if (this.up) { if (this.turns) return; await this.ctx.until(() => !this.up); if (this.turns || this.want !== 'page') return; } this.up = 1; this.turns++; this.touched = this.ctx.time; // (a click while the fold still trembles counts)
    const h = this.hold.at, from = h.page.r, to = Math.PI * this.turns, y0 = h.left.y, yr = h.right.y, y1 = this.turns % 2 ? 0.012 : GRIP[1]; audio.sfx('page', { pitch: 1, gain: 1.3 }); audio.read('over', undefined, LOW * 1.2); // … and the notes stand on their heads, too
    if (this.turns === 1) void this.ctx.wait(0.7).then(() => { if (this.turns === 1 && this.want === 'page') void this.g.tell('pro.5', { hold: 2.6 }); }); else game.ui.hush();      // the right way up again: the line about upside down goes at once
    // Round it goes with a little too much swing; the hands let go, wait for it, take it again.
    await this.ctx.tween(1.05, (k) => {
      const t = clamp(k / 0.72, 0, 1), a = t * t * (3 - 2 * t), s = Math.sin(clamp(k / 0.80, 0, 1) * Math.PI), over = k > 0.72 ? 0.055 * Math.sin(((k - 0.72) / 0.28) * Math.PI) : 0;
      h.page.r = lerp(from, to, a) + over; h.page.y = 0.006 * s;
      for (const [p, g] of [[h.left, -1], [h.right, 1]] as const) { p.x = g * (GRIP[0] + 0.052 * s); p.y = (g < 0 ? lerp(y0, y1, a) : lerp(yr, GRIP[1], a)) + g * 0.034 * Math.sin(clamp(k / 0.8, 0, 1) * Math.PI * 2) * s; p.r = -g * 0.32 * s + over; p.tilt = 0.85 * s; }
    }, ease.linear);
    h.page.r = to % (Math.PI * 2); this.aim(); this.up = 0; this.touched = this.ctx.time; this.g.mark('turned');
  }
  private async fold(): Promise<void> {
    if (this.up) return; this.up = 1; this.folded = true; this.touched = this.ctx.time; const pg = this.hold.page; audio.sfx('flutter', { gain: 0.6 }); audio.read(47, undefined, LOW); /* the first note of what is in there */ void this.g.tell('pro.6', { hold: 3.2 });
    await this.ctx.tween(1.1, (k) => { pg.tremble = 0.9 * Math.sin(Math.min(1, k * 1.6) * Math.PI) ** 0.7 * (1 - k); }, ease.linear); pg.tremble = 0; this.up = 0;
  }

  // ───────────────────────────────────────── 3 window
  /** The page is in her hands while she walks. */
  /** She has asked for help (H): whatever calls her here does it again, now. */
  private called = false;
  private inHand = false; private lifted = 0;
  /** 0..1: held by its two lower corners, the rest stands up in the wind. */
  private flagged = 0;
  private take(on: boolean): void { const p = this.hold.page; this.inHand = on; p.visible = on; this.flagged = 0; p.flag = 0; p.wrap(0); p.flutter(on ? 0.45 : 0, 5); this.her.settle(on ? 'read' : 'stand'); if (on) this.carry(); }
  /** Between her mittens; `lifted` = held up and turned towards the window. */
  private carry(): void {
    const h = this.her.hold, y = this.ctx.player.yaw, k = this.lifted; h.updateWorldMatrix(true, false); h.getWorldPosition(this.hold.pos);
    const f = this.flagged; this.hold.pos.y += f * (SHEET.h * 0.5 + 0.045); this.hold.rot.set(lerp(-0.42 * (1 - k), 0.14, f), y + Math.PI * (1 - k), 0.05 * f * Math.sin(this.ctx.time * 9));
  }
  private things(): void {
    const { ctx, st } = this, busy = () => this.now === 'window' && !ctx.gone, home = () => busy() || (this.now === 'up' && !ctx.gone);
    ctx.interact({ id: 'flap', at: HOLD, r: 0.5, remote: true, quiet: true, when: () => this.want === 'flap', use: () => { this.want = ''; } });
    // Once round: it does not help. The next click puts it away.
    ctx.interact({ id: 'page', at: HOLD, r: 0.5, remote: true, quiet: true, when: () => this.want === 'page' && !this.enough, use: () => { if (this.turns > 0) this.enough = true; else void this.turn(); } });
    for (const [i, pos] of this.foldAt.entries()) ctx.interact({ id: `fold${i || ''}`, at: { pos } as never, lift: 0, r: 0.032, remote: true, quiet: true, priority: 0.6, when: () => this.want === 'page' && this.up === 0 && !this.folded && this.turns === 0 && ctx.time - this.since > 5, use: () => { void this.fold(); } });
    ctx.interact({ id: 'window', at: st.windowAt, r: 1.05, stand: [KNOCK[0], KNOCK[2]], when: home, use: () => this.knock() });
    // The whole house means the window: whoever clicks the wall or the roof wants the same. (She ran there and stood still: "nothing happens".)
    for (const [i, h] of ([[LAST.w * -0.2, 1.7], [LAST.w * 0.24, 1.7], [0, 3.6]] as const).entries()) ctx.interact({ id: `house${i}`, at: inHouse(LAST, h[0], h[1], LAST.d / 2), r: i === 2 ? 1.9 : 1.6, stand: [KNOCK[0], KNOCK[2]], quiet: true, priority: -0.4, when: home, use: () => this.knock() });
    // Who knocks at the door is heard, too: steps, a shadow, and it is the window where somebody looks out.
    ctx.interact({ id: 'door', at: inHouse(LAST, DOOR, 1.0, LAST.d / 2 + 0.1), r: 0.95, stand: [DOORSTEP[0], DOORSTEP[2]], when: home, use: async () => {
      if (this.now === 'up') { await this.nobody(); return; }
      audio.sfx('knock'); await this.her.play('knock');
      for (let i = 0; i < 4; i++) audio.sfx('step', { on: 'wood', gain: 0.16 + 0.05 * i, pan: -0.5 + 0.05 * i, pitch: -5, delay: 0.05 + i * 0.28 });
      this.look(st.windowAt); await ctx.wait(0.9); await ctx.player.walkTo([KNOCK[0], KNOCK[2]]); await ctx.player.turnTo([st.windowAt[0], st.windowAt[2]]); await this.knock(true);
    } });
    // Everything else answers, too: she is a polite person, in the white as well.
    const about = () => busy() || (this.now === 'leave' && !ctx.gone);
    const dark = (id: string, at: V3, stand: V3) => ctx.interact({ id, at, r: 1.0, stand: [stand[0], stand[2]], when: about, use: async () => { audio.sfx('knock', { pitch: -3 }); await this.her.play('knock'); await ctx.wait(0.45); audio.sfx('snowfall'); await this.plop.fall(ctx.player.pos); audio.sfx('pof'); void this.her.play('surprise'); await ctx.wait(1.5); void this.her.play('shake'); await ctx.wait(0.35); await this.plop.shake(); if (busy()) this.look(st.windowAt); } });
    dark('shop', inHouse(SHOP, -0.4, 1.2, SHOP.d / 2 + 0.2), inHouse(SHOP, -0.6, 0, SHOP.d / 2 + 0.98));
    dark('near', inHouse(NEAR, 2.9, 1.2, NEAR.d / 2), [-7.7, 0, 6.3]);
    ctx.interact({ id: 'barrel', at: [BARREL[0], 0.6, BARREL[2]], r: 0.6, stand: [BARREL[0] + 0.35, BARREL[2] + 0.95], when: about, use: async () => { await this.her.play('peek'); audio.sfx('tok', { pitch: 7 }); await this.her.play('shiver'); } });
    ctx.interact({ id: 'milestone', at: [MILESTONE[0], 0.7, MILESTONE[2]], r: 0.7, stand: [MILESTONE[0] - 0.5, MILESTONE[2] + 0.9], when: about, use: () => this.her.play('bow').then(() => undefined) });
    // She bows to the snowman. He would bow, too, but all he can move is his hat.
    ctx.interact({ id: 'snowman', at: [SNOWMAN[0], 0.6, SNOWMAN[2]], r: 0.62, stand: [SNOWMAN[0] - 0.98, SNOWMAN[2] + 0.42], when: about, use: async () => {
      const h = st.hat, x = h.position.x, y = h.position.y, z = h.position.z, r = h.rotation.z; await this.her.play('bow'); await ctx.wait(0.25);
      audio.sfx('leaf', { pitch: -4 }); await ctx.tween(0.32, (k) => { h.position.set(x - 0.10 * k, y - 0.13 * k, z + 0.12 * k); h.rotation.set(0.62 * k, 0, r + 0.12 * k); }, ease.in); audio.sfx('pof', { gain: 0.35, pitch: 6 });
      await ctx.wait(0.5); void this.her.play('surprise'); await ctx.wait(1.3); void this.her.play('reach'); await ctx.wait(0.42);
      await ctx.tween(0.4, (k) => { h.position.set(x - 0.10 * (1 - k), y - 0.13 * (1 - k) + 0.05 * Math.sin(k * Math.PI), z + 0.12 * (1 - k)); h.rotation.set(0.62 * (1 - k), 0, r + 0.12 * (1 - k)); }, ease.out); audio.sfx('tok', { gain: 0.4, pitch: 5 }); await ctx.wait(0.4); await this.her.play('nod');
    } });
    // The mountain can wait: there is still a light down here.
    ctx.interact({ id: 'path', at: [1.7, 1.5, -5.2], r: 1.6, remote: true, when: busy, use: () => { void this.tryUp(); } });
    // The lanterns on the way up are bells for whoever touches them: the higher, the higher. When five of them have rung, the star up there has heard it.
    const rung = new Set<number>(), TUNE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
    /** One lantern answers: it flares up, and light flies off it. s = metres, larger the farther away it stands. */
    const flare = (n: number, i: number, loud: number): void => { const l = st.lights[n], far = Math.hypot(l[0] - HER[0], l[2] - HER[2]), s = (1.5 + far * 0.055) * (0.6 + 0.4 * loud), at: V3 = [l[0], l[1], l[2]]; audio.sfx('chime', { pitch: TUNE[i] - 7, gain: 0.55 * loud, pan: this.g.pan(at) }); if (fx) { fx.rays(at, { size: s, n: 11, color: '#ffe2a0', quiet: true }); fx.sparkle(at, { size: s * 1.3, n: 9, quiet: true }); fx.note([l[0] + s * 0.5, l[1] + s * 0.4, l[2]], i, { size: s * 0.42, color: '#fff0c4', quiet: true }); } void ctx.tween(0.75, (k) => st.lamp(n, k < 0.2 ? 1 - 4.2 * k : Math.min(1.5, 0.16 + (k - 0.2) * 3.6) - 0.5 * smoothstep(0.6, 1, k)), ease.linear) /* (it cannot be brighter than bright: it ducks, like a bell that swings back, and is there again) */.then(() => { if (this.now === 'window') st.lamp(n, 1); }); };
    for (let i = 0; i < LAMPS - 1; i++) { const l = st.lights[LAMPS - 2 - i], far = Math.hypot(l[0] - HER[0], l[2] - HER[2]), n = LAMPS - 2 - i; ctx.interact({ id: `bell${n}`, at: [l[0], l[1], l[2]], r: 0.9 + far * 0.022, remote: true, quiet: true, priority: 0.1, when: busy, use: async () => {
      flare(n, i, 1); rung.add(n); void this.tryUp();
      if (rung.size === 5) { rung.clear(); await ctx.wait(0.7); /* they pass it on, one after the other, all the way up */ for (let j = 0; j < LAMPS - 1; j++) { if (this.now !== 'window') return; flare(LAMPS - 2 - j, j, 0.5); await ctx.wait(0.11); } if (this.now !== 'window') return; audio.sfx('rin', { pitch: 12, gain: 0.5 }); audio.sfx('sparkle', { gain: 0.4, delay: 0.1 }); void ctx.tween(1.6, (k) => { if (this.now === 'window') this.shine(1 + 1.4 * Math.sin(k * Math.PI)); }, ease.linear); void this.her.play('look'); }
    } }); }
    ctx.interact({ id: 'up', at: [1.4, 1.2, -4.6], r: 1.9, stand: [0.95, -4.9], when: () => this.now === 'leave', use: () => this.leave() });
    // Whoever points at the mountain or at one of its lanterns means "up there".
    for (const [i, p] of ([[SUMMIT[0], SUMMIT[1] - 7, SUMMIT[2] + 12, 13], [st.lights[4][0] - 1, st.lights[4][1], st.lights[4][2], 9], [st.lights[7][0] + 2.5, st.lights[7][1], st.lights[7][2], 7], [st.lights[10][0], st.lights[10][1], st.lights[10][2], 4]] as const).entries()) ctx.interact({ id: `far${i}`, at: [p[0], p[1], p[2]], r: p[3], stand: [0.95, -4.9], priority: -0.5, when: () => this.now === 'leave', use: () => this.leave() });
  }
  /** Whoever clicks the way up, or a lantern on it: she goes, as far as she may with this letter in her hands. There is still a light down here, and it calls. (A click that is not answered means "not allowed" to somebody who has just begun.) */
  private async tryUp(): Promise<void> {
    const { ctx } = this; if (this.now !== 'window') return; const mine = ++this.tries;
    if (!(await ctx.player.walkTo([1.05, -1.9])) || mine !== this.tries || this.now !== 'window') return;
    await this.her.play('look'); if (mine !== this.tries || this.now !== 'window' || ctx.player.walking) return; void this.her.play('shake'); this.calls();
  }
  private tries = 0;
  private async search(): Promise<void> {
    const { ctx, st } = this;
    this.now = 'window'; this.take(true); this.look(st.windowAt);
    this.g.show('walk', { to: [KNOCK[0], 0.05, KNOCK[2]], until: () => ctx.player.walked > 0.6 || this.now !== 'window' });
    // Whoever goes for the mountain first: not with this letter in her hands. There is still a light.
    let no = false;
    ctx.zone([[-1.4, -2.7], [4.4, -2.7], [4.4, -7], [-1.4, -7]], { enter: () => {
      if (no || this.now !== 'window') return; no = true; void ctx.cutscene(async () => { ctx.player.stop(); await this.her.play('shake'); await ctx.player.walkTo([0.9, -1.3], { speed: 1.7 }); this.calls(); await ctx.wait(0.7); }).finally(() => { no = false; });
    } });
    // The window calls: it flickers, and after a while somebody moves behind it.
    let t = 0, seen = 0;
    const off = ctx.every(0.1, () => { if (this.now !== 'window') return; t += 0.1; const f = t % (t > 26 ? 2.6 : 5.2); st.window(f < 0.5 ? 0.82 + 0.18 * Math.cos(f * 25) : 1, 0.8); if (this.called || t > 12 + seen * 11) { if (!this.called) seen++; this.called = false; void this.pass(); } });
    await ctx.until(() => this.now === 'up');
    off();
  }
  /** Not up there yet: the window flickers, somebody moves behind it, she looks, and the first time it is said. */
  private calls(): void { this.called = true; this.look(this.st.windowAt); if (!this.told) { this.told = true; void this.g.tell('pro.light', { hold: 2.8 }); } }
  private told = false;
  /** Somebody crosses the room. */
  private async pass(): Promise<void> { const f = this.st.glass.uFig.value; await this.ctx.tween(3.2, (k) => { if (this.now !== 'window') return; f.set(lerp(-0.35, 2.25, k), 0.60 + 0.02 * Math.abs(Math.sin(k * 16)), 1, 0.42 * Math.sin(k * Math.PI)); }, ease.linear); if (this.now === 'window') f.w = 0; }
  /** It is dark in there now. She knocks once more: the light comes on again for a breath, his whole arm points up, twice, at the star, and out it goes. And the page in her hands shivers: that is the wind already. */
  private async nobody(): Promise<void> {
    const { ctx, st, her, hold } = this, f = st.glass.uFig.value, h = st.glass.uFig2.value; if (this.now !== 'up') return; this.asked = true;
    void ctx.cam.play('window', 0.8); audio.sfx('knock'); await her.play('knock', { speed: 1.5 }); if (this.now !== 'up') return;
    f.set(0.80, 0.66, 1, 1); h.set(0, 1.14, 0.46, 0); audio.sfx('light', { gain: 0.5, pan: -0.4 }); await ctx.tween(0.22, (k) => st.window(k), ease.out); this.look([SUMMIT[0], 16, SUMMIT[2]]);
    await ctx.tween(1.25, (k) => { const up = Math.abs(Math.sin(k * Math.PI * 2)); h.set(-0.10 * up, 1.14, 0.46 + 0.36 * up, smoothstep(0, 0.12, k) * (1 - smoothstep(0.9, 1, k))); f.y = 0.66 + 0.035 * up; }, ease.linear);
    await ctx.tween(0.25, (k) => { st.window(1 - k); f.w = 1 - k; }, ease.in); st.window(0); f.w = h.w = 0; audio.sfx('snuff', { pan: -0.4 });
    audio.sfx('flutter', { gain: 0.6 }); hold.page.flutter(1.3, 11); void her.play('shiver'); await ctx.wait(0.7); hold.page.flutter(0.45, 5); this.called = true;
  }
  private asked = false;
  private async knock(heard = false): Promise<void> {
    if (this.now === 'up') { await this.nobody(); return; }
    const { ctx, st, her } = this, f = st.glass.uFig.value, h = st.glass.uFig2.value;
    this.now = 'knock'; this.look(null);
    // Four seconds. (It was eight, and twenty-five from this click until she could do anything again: "I pressed the house, and then?")
    await ctx.cutscene(async () => {
      void ctx.cam.play('window', 1.0); f.set(-0.2, 0.66, 1, 0); h.set(0, 0, 0, 0);
      if (!heard) { audio.sfx('knock'); void her.play('knock', { speed: 1.6 }); await ctx.wait(0.5); for (let i = 0; i < 3; i++) audio.sfx('step', { on: 'wood', gain: 0.22 + 0.06 * i, pan: -0.5 + 0.08 * i, pitch: -5, delay: i * 0.17 }); }
      await ctx.tween(0.45, (k) => { f.set(lerp(-0.25, 0.78, k), 0.66 + 0.025 * Math.abs(Math.sin(k * 9)), 1, smoothstep(0, 0.9, k)); }, ease.out);
      her.settle('show'); st.window(1, 0.4); void ctx.tween(0.3, (k) => { this.lifted = k; }, ease.out); await ctx.wait(0.12);
      // He leans over it, and tilts his head. One look is enough.
      await ctx.tween(0.4, (k) => { f.x = lerp(0.78, 1.0, k); f.y = 0.66 - 0.10 * k; h.x = 0.36 * k; }, ease.inOut); await ctx.wait(0.35);
      await ctx.tween(0.22, (k) => { h.x = lerp(0.36, 0, k); f.x = lerp(1.0, 0.82, k); f.y = lerp(0.56, 0.66, k); }, ease.inOut);
      // No.
      await ctx.tween(1.0, (k) => { f.z = Math.cos(k * Math.PI * 4); h.set(0.05 * Math.sin(k * 25), 1.16 + 0.05 * Math.sin(k * 30), 0.62, smoothstep(0.05, 0.2, k) * (1 - smoothstep(0.85, 1, k))); }, ease.linear);
      f.z = 1; void ctx.tween(0.3, (k) => { this.lifted = 1 - k; }); her.settle('read');
      await ctx.tween(0.4, (k) => { f.w = 1 - Math.min(1, k * 1.8); f.x = lerp(0.82, 0.45, k); st.window(k < 0.4 ? 1.12 : 1 - (k - 0.4) / 0.6); }, ease.linear); st.window(0); audio.sfx('snuff', { pan: -0.4 }); void ctx.tween(5, (k) => { this.smoke.amount.value = 1 - k; }, ease.linear);
      this.mark(4);
      await ctx.wait(0.1); void ctx.cam.play('main', 1.0); void her.play('tug');
    }, { skip: true });
    this.lifted = 0; f.w = 0; st.window(0); this.mark(4); this.now = 'up';
  }

  // ───────────────────────────────────────── 4 up: nobody down here can read it
  /** The star calls, and her feet are free. Her next step (or a click on whatever it is, or the fox's key) is the one towards the star. Whoever only stands there sets out after a while. */
  private async setOut(): Promise<void> {
    const { ctx } = this, q = ctx.app.input; this.now = 'up'; this.called = false; if (this.g.is('wind')) this.g.mark('wind', 0); if (!this.inHand) this.take(true); this.st.window(0); this.smoke.amount.value = 0;
    const n = q.presses; let t = 0, w = 0.5; const off = ctx.onUpdate((dt) => { t += dt; if ((w -= dt) > 0) return; w = 3.4; this.look([SUMMIT[0], 16, SUMMIT[2]]); audio.sfx('rin', { pitch: 12, gain: 0.35 }); void ctx.tween(1.5, (k) => { if (this.now === 'up') this.shine(1 + 1.1 * Math.sin(k * Math.PI)); }, ease.linear); });
    // (Whoever goes back to the house first: that is answered, too. Nobody.)
    this.asked = false; const house = (): boolean => this.asked || /^(window|house|door)/.test(ctx.app.using?.id ?? '');
    await ctx.until(() => t > 0.25 && (this.called || t > 12 || (!house() && (q.presses > n || ctx.player.walking || ctx.player.gait > 0.15)))); off(); this.called = false; this.now = 'dark';
  }

  // ───────────────────────────────────────── 5 dark: cut to the music. 0 = the summit lantern
  private async dark(): Promise<void> {
    const { ctx, st, her } = this, p = ctx.player;
    this.now = 'dark'; this.lifted = 0; this.g.mark('wind');
    await ctx.cutscene(async () => {
      this.take(true); st.window(0); this.look(null); if (ctx.cam.shot !== ctx.cam.shots.main) void ctx.cam.play('main', 1.0);
      this.g.keep('before'); audio.cue('wind'); this.cued = performance.now() / 1000; const t0 = ctx.time, at = (t: number) => ctx.until(() => ctx.time - t0 >= t);
      audio.loop('snow', 0, 2);
      void ctx.mood.to({ wind: 0.9, snowfall: 0.9 }, 3.6);
      void ctx.tween(3.9, (k) => { this.snow.speed.set(lerp(0.25, -3.2, k), lerp(-0.62, -1.1, k), lerp(0.05, -1.8, k)); }, ease.in);
      // Thirteen of them, from the star down. The last one is hers.
      void at(0.1).then(() => ctx.tween(0.3, (k) => this.shine(1 - k), ease.in));
      for (let i = 0; i < LAMPS - 1; i++) void at(0.15 + 1.85 * (1 - Math.pow(1 - i / (LAMPS - 2), 1.6))).then(() => this.snuff(i));
      // She has set out for the star, and it goes out. She stands and looks; one lamp after the other; and she runs to the only one that still burns.
      void p.walkTo([1.0, -3.3], { speed: 2.7 });
      await at(0.4); p.stop(); her.settle('lookup'); this.look([SUMMIT[0], 16, SUMMIT[2]]);
      await at(0.95); this.look(null); her.settle('read'); her.running = true; await p.walkTo(UNDER_LAMP, { speed: 5.4 }); her.running = false; void p.turnTo([SUMMIT[0], SUMMIT[2]]);
      await at(PAGE_UP); await this.lose(at);
    });
    await this.wave();
  }
  private async snuff(i: number): Promise<void> {
    const { ctx, st } = this, p = st.lights[i]; audio.sfx('snuff', { pitch: 6 - i, pan: clamp(p[0] * 0.03, -1, 1), gain: 0.35 + 0.05 * i });
    await ctx.tween(0.24, (k) => st.lamp(i, k < 0.35 ? 1 + 0.35 * k : Math.max(0, 1 - (k - 0.35) * 1.6)), ease.linear); st.lamp(i, 0);
  }
  /** The page stands up in her hands. She has it. She has it! She has it on her face. */
  private async lose(at: (t: number) => Promise<void>): Promise<void> {
    const { ctx, hold, her, st } = this, p = ctx.player, pg = hold.page;
    void ctx.cam.play(NEAR_HER, 0.9, ease.inOut);
    // It pulls her arms up like a kite: held by two corners, beating over her hood.
    audio.sfx('flutter'); her.settle('show'); pg.flutter(1.6, 12);
    void ctx.tween(0.4, (k) => { this.flagged = k; pg.flag = k; }, ease.back);
    // The lamp beside her is fighting, too.
    void ctx.tween(STORM - PAGE_UP, (k) => st.lamp(LAMPS - 1, 0.72 + 0.28 * Math.sin(k * 40) * Math.sin(k * 15)), ease.linear);
    // Click, or not: the wind does not wait.
    const t = this.tap(0.75); await Promise.race([t.done, at(PAGE_UP + 0.75)]); t.off();
    audio.sfx('page'); her.settle('read');
    await ctx.tween(0.15, (k) => { this.flagged = 1 - k; pg.flag = 1 - k; pg.flutter(1.6 - 1.3 * k, 8); }, ease.out);
    this.inHand = false; const hx = p.pos.x, hz = p.pos.z, hy = p.pos.y, front = (d: number, y: number) => { hold.pos.set(p.pos.x + Math.sin(p.yaw) * d, hy + y, p.pos.z + Math.cos(p.yaw) * d); };
    // Slap. It turns her right round, arms out.
    this.now = 'slap'; audio.sfx('slap'); her.settle('slapped'); ctx.after(0.55, () => { this.g.keep('slap'); });
    const y0 = p.yaw, spin = Math.PI * 0.94;
    await ctx.tween(0.26, (k) => { p.yaw = y0 + spin * k; const q = smoothstep(0, 0.3, k); front(lerp(0.27, 0.175, q), lerp(0.56, 0.80, q)); hold.rot.set(0, p.yaw, 0.12 * k); pg.wrap(q, 0.17); }, ease.out);
    await ctx.tween(0.5, (k) => { p.yaw = y0 + spin + 0.10 * Math.sin(k * 15) * (1 - k); front(0.175, 0.80 + 0.012 * Math.sin(k * 20)); hold.rot.set(0, p.yaw, 0.12 * Math.cos(k * 14)); pg.flutter(0.35, 16); }, ease.linear);
    // Off it peels, and up, and up.
    audio.sfx('flutter'); const s: V3 = [hold.pos.x, hold.pos.y, hold.pos.z], e: V3 = [SUMMIT[0], SUMMIT[1] + 0.6, SUMMIT[2]], c1: V3 = [hx - 1.7, hy + 3.3, hz + 1.3], c2: V3 = [3, 12.5, -34], ry = hold.rot.y;
    void ctx.tween(1.6, (k) => {
      const q = 1 - k; pg.wrap(Math.max(0, 1 - k * 8), 0.17); pg.flag = smoothstep(0.02, 0.15, k) * 0.8; pg.flutter(1.6, 13);
      const f = (i: number) => s[i] * q * q * q + 3 * c1[i] * q * q * k + 3 * c2[i] * q * k * k + e[i] * k * k * k;
      hold.pos.set(f(0) + Math.sin(k * 17) * 0.9 * q * smoothstep(0, 0.2, k), f(1), f(2)); hold.rot.set(Math.sin(k * 11) * 0.8, ry + Math.sin(k * 7) * 0.7, k * 9); hold.size = 1 + 8 * k * k;
    }, ease.in).then(() => { pg.visible = false; hold.size = 1; });
    void ctx.cam.play('main', 1.0, ease.inOut); her.settle('stand'); await ctx.player.turnTo([SUMMIT[0], SUMMIT[2]]);
    void her.play('grab');
    await at(STORM);
  }

  // ───────────────────────────────────────── 6 wave. 0 = STORM of the cue, 3.3 = white
  private async wave(): Promise<void> {
    const { ctx, st } = this;
    this.now = 'wave';
    // Clicks may hurry the way to the storm. The storm itself belongs to nobody's hurry: it is the picture he remembers ("it was gone after two seconds"). From here to the glass note every click means nothing.
    const mine = ctx.app.input.answers(), late = Math.abs(performance.now() / 1000 - this.cued - STORM) > 0.4; ctx.app.beat(); game.ui.dismiss();
    await ctx.cutscene(async () => {
      if (late) { await ctx.wait(0.02); audio.cue(null); audio.cue('wave'); }      // (she has hurried, and the music of the lamps is still at the lamps: the storm has a piece of its own, second by second the same)
      void ctx.tween(0.2, (k) => st.lamp(LAMPS - 1, 1 - k), ease.linear).then(() => st.lamp(LAMPS - 1, 0)); audio.sfx('snuff', { pitch: -9, gain: 1 });
      await ctx.wait(0.3);
      this.smoke.amount.value = 0; void ctx.mood.to({ wind: 2.4, windYaw: 168 }, 0.7); void ctx.tween(0.5, (k) => { this.snow.speed.set(lerp(-3.2, -9, k), lerp(-1.1, -0.4, k), lerp(-1.8, -12, k)); }, ease.out); ctx.cam.shake(0.5, 2.6);
      await ctx.wait(0.3); this.words.fly.value = 0;
      await ctx.wait(0.4);
      await ctx.tween(2.3, (k) => this.drain(k), ease.linear);
      this.blank(1.4); this.mark(5); await this.white();
    }).finally(mine);
    // That is all the white asks of her: from here on her feet are free, and what is said and packed goes on beside her.
    this.leaving(); void this.g.tell('pro.7', { hold: 1.2 }); void this.g.tell('pro.8', { hold: 2.2 }); void this.pack();
  }
  /** When the music of the lamps began, in seconds on the wall. */
  private cued = -99;
  /** How far the white has come, 0..1. In the picture the edge moves evenly: slowly down the mountain, in one leap over the wood behind the roofs, slowly through the street. */
  private drain(k: number): void {
    const { a, b } = this.ctx.reveal, r = k < 0.5 ? lerp(0, 66, Math.pow(k / 0.5, 1.15)) : k < 0.6 ? lerp(66, 94, (k - 0.5) / 0.1) : lerp(94, 124, (k - 0.6) / 0.4);
    for (const c of [0, CH.dress]) { const o = c * 4; a[o] = SUMMIT[0]; a[o + 1] = SUMMIT[1]; a[o + 2] = SUMMIT[2]; a[o + 3] = r; b[c * 2] = -1; }
  }
  /** Paper and line. */
  private blank(seconds: number): void {
    const { ctx, st } = this;
    for (const c of [0, CH.dress]) ctx.reveal.set(c, 0);
    for (let i = 0; i < LAMPS; i++) st.lamp(i, 0); st.window(0); this.shine(0); this.smoke.amount.value = 0;
    this.snow.speed.set(-0.5, -0.4, -0.6); this.snow.amount(0.25, 0.8); this.snow.body.value = 1; this.snow.tint.set(0.62, 0.62, 0.66);
    void ctx.mood.to(WHITE, seconds); audio.loop('wind', 0, 0.2); audio.loop('snow', 0, 0.2); audio.layers(0);   // what is left of the music is one lonely line, and that only after the silence
    this.feet.tone(0.10, 0.09, 0.11, 0.95);
    this.take(false); this.her.surface = 'ground';   // from now on her steps sound like steps on paper
  }

  // ───────────────────────────────────────── 7 white
  private async white(): Promise<void> {
    const { ctx, her } = this; this.now = 'white'; her.settle('lookup');
    await ctx.wait(0.35); audio.sfx('glass'); await ctx.wait(0.85); this.g.keep('after');   // the last sign has just gone
    her.settle('stand');
  }
  /** The envelope is still there. It has done nothing wrong. Into the bag. (Whoever walks on at once has it in the bag at once, and the hat on.) */
  private async pack(): Promise<void> {
    const { ctx, her, hold } = this, p = her.pos, y = her.yaw, c = Math.cos(y), n = Math.sin(y), at = (x: number, h: number, z: number): V3 => [p.x + x * c + z * n, p.y + h, p.z - x * n + z * c]; let off = false;
    const goes = (): boolean => (off ||= her.walking || ctx.player.gait > 0.15 || this.now !== 'leave');
    void her.play('pat'); audio.sfx('page', { pitch: 3, gain: 0.7 });
    await ctx.tween(1.15, (k) => { if (goes()) { hold.loose(null); return; } const a = smoothstep(0, 0.55, k), b = smoothstep(0.55, 1, k); hold.loose(at(lerp(0.10, 0.285, a) - 0.03 * b, lerp(0.50, 0.70, Math.sin(a * Math.PI * 0.62)) - 0.29 * b, lerp(0.22, 0.02, a) - 0.05 * b), y + Math.PI * 0.5 * a + 0.2, 0.25 * (1 - b), 0.66); }, ease.linear);
    hold.loose(null); if (!goes()) { audio.sfx('tok', { gain: 0.5 }); await ctx.wait(0.15); }
    // The wind has torn the hood off her. A hat for the way: she is the same one in the next picture. ("I look different now")
    if (!goes()) { void her.play('grab'); await ctx.wait(0.22); } if (ctx.gone) return; her.wearing('hat'); audio.sfx('leaf', { pitch: -4, gain: 0.7 });
  }
  private leaving(): void {
    const { ctx } = this;
    // Late ones come past her and up the mountain, again and again: that way.
    let t = 2; ctx.every(0.1, () => { if (this.now === 'leave' && ((t -= 0.1) <= 0 || this.called)) { t = 7; this.called = false; this.late.fly.value = 0; audio.sfx('flutter', { gain: 0.35 }); } });
    this.now = 'leave'; this.her.speed = 2.6;
    ctx.zone([[-1.2, -3.2], [4, -3.2], [4, -7], [-1.2, -7]], { enter: () => { void this.leave(); } });
  }
  /** Up the path, behind her own scarf: the lens goes a little way with her, so that one knows how she has come to where she is next. */
  private async leave(): Promise<void> {
    if (this.now !== 'leave') return; this.now = 'gone'; const { ctx, her } = this;
    await ctx.cutscene(async () => {
      this.late.fly.value = 0; audio.sfx('flutter', { gain: 0.35 }); her.scarf.mood = 'flag'; void this.g.tell('pro.9', { hold: 2.6 });      // (the last picture of the game answers it)
      void ctx.cam.play({ ...SHOT, look: [2.0, 4.4, -9], frame: [19.6, 11] }, 3.0, ease.inOut);
      await her.walkTo([1.55, ground(1.55, -8), -8], { free: true, speed: 2.9 }); await her.walkTo([1.9, ground(1.9, -13), -13], { free: true, speed: 2.9 }); await ctx.wait(0.3);
    });
    await this.g.next();
  }

  /** The whole evening, from where she left it. */
  async run(): Promise<void> {
    const { ctx } = this, s = store.num('prologue.s');
    if (ctx.app.params.state === 'ink') { this.still(5); this.now = 'still'; return; }
    if (s) { this.still(s); await ctx.wait(0.05); this.still(s); }   // twice: the game puts her where she stood, one step later
    if (s >= 5) { this.leaving(); return; }
    if (s < 3) await this.letter();
    if (s < 4) await this.search();
    await this.setOut(); await this.dark();
  }
}
const live = new WeakMap<SceneCtx, Prologue>();

export default defineScene({
  id: 'prologue', title: 'One Letter Left', base: 'manual',
  mood: NIGHT,
  shots: { main: SHOT, cover: COVER, hands: HANDS, page: PAGE, close: NEAR_HER, window: { look: [-5.35, 1.45, 1.6], yaw: 12, pitch: 5, fov: 26, frame: [7.4, 4.16], parallax: 0.6 } },
  spawns: { street: { at: HER, yaw: 180 } },
  next: ['a1s1'],
  async build(ctx) { const p = new Prologue(ctx); live.set(ctx, p); await p.build(); ctx.expose('__pro', p); /* for film strips and tests, never in her game */ },
  start: (ctx) => live.get(ctx)!.run(),
});
