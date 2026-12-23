/**
 * IV-4, the reading (docs/acts/act4.md §4.5 to §4.6, docs/STORY.md §5). Two hands, one page, and the night above it.
 *
 * She reads it herself. She touches a word: its ink turns wet, takes the colour of the people who gave it to her, its note sounds, and the same word
 * goes up into the dark as a leaf of light. What she reads comes true. Nothing goes on without her.
 */
import { Mesh, Object3D, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { DEFAULT_LOOK } from '../chars';
import { ease } from '../core/ease';
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { game } from '../game';
import { str } from '../game/strings';
import type { InkGlyphs } from '../ink';
import { ink as brush } from '../ink/app';
import { CH_ALWAYS, Geo, type V3 } from '../kit/geo';
import { gift, toHer } from './a4s4.gift';
import { Hands } from './a4s4.hands';
import { layoutLetter, type Box, type Word } from './a4s4.layout';
import { Night, Snow } from './a4s4.night';
import { backOfPage } from './a4s4.back';
import { LetterPage } from './a4s4.page';
import { Reader } from './a4s4.reader';
import { here, last } from './a4s4.state';
import { Overlay, calm, englishOnTap } from './a4s4.ui';
import { herWords } from './a4s4.words';

/** The page as she holds it while she reads: middle, lean. */
const REST: V3 = [0, -0.95, 0], LEAN = -0.10, SCALE = 0.37, LONG_AGO = -1000;

/** Everything on stage, made in build(). One visit at a time. */
interface Set { page: LetterPage; hands: Hands; night: Night; snow: Snow; envelope: Envelope; words: string[] }
const sets = new WeakMap<SceneCtx, Set>();

export default defineScene({
  id: 'a4s4-letter', base: 'manual',
  mood: { ...MOODS.moonNight, disc: 0, horizon: -0.4, snowfall: 0, wind: 0.2, skyLow: '#2b3f6b', skyHigh: '#0f1a3c', light: '#7d6349', shade: '#1f2a47', sunYaw: -38, sunPitch: 24 },
  shots: {
    main: { look: [0, -0.35, 0], yaw: 0, pitch: 4, fov: 24, frame: [14.6, 9.2], parallax: 0.35 },
    far: { look: [0, 1.25, 0], yaw: 0, pitch: 2, fov: 28, frame: [15, 13.2], parallax: 0.35 },
    bloom: { look: [0, 2.1, 0], yaw: 0, pitch: 1.5, fov: 28, frame: [16, 14.6], parallax: 0.35 },
    close: { look: [0, -0.62, 0], yaw: 0, pitch: 4, fov: 24, frame: [14.6, 8.5], parallax: 0.3 },
  },
  spawns: { envelope: { at: [0, -40, 0] } },
  async build(ctx) {
    ctx.reveal.set(0, 1);
    const g = gift(), layout = layoutLetter(g), words = herWords();
    const night = new Night(ctx); await ctx.breathe();
    const snow = new Snow(ctx, { from: [-17, -9, -36], to: [17, 13, -2], n: 460 });
    const page = new LetterPage(ctx, { layout, scale: SCALE });
    await page.paint();
    page.at.position.set(...REST); page.at.rotation.x = LEAN; page.lamp([-6, -3, 5], 9, [0.26, 0.19, 0.07]); page.sky(0.68, 0.70, 0.76);
    const hands = new Hands(ctx, page, { coat: g.coat ?? DEFAULT_LOOK.coat });
    await ctx.breathe();
    const envelope = new Envelope(ctx, toHer(g).glyphs.map((q) => q.char));
    await night.warm([...layout.words.map((w) => w.text), ...words.map((w) => w.text)], () => ctx.breathe());
    page.note(await backOfPage(ctx, layout, g));
    sets.set(ctx, { page, hands, night, snow, envelope, words: words.map((w) => w.text) });
    (window as unknown as Record<string, unknown>).__letter = sets.get(ctx);
  },
  async start(ctx) {
    ctx.player.visible = false;
    here(ctx, 'a4s4-letter', 'envelope');
    await new Reading(ctx, sets.get(ctx)!).run();
  },
});

/** The envelope of the first picture. It was never blank. */
class Envelope {
  readonly at = new Object3D(); readonly body: Mesh; readonly flap: Mesh; private readonly name: InkGlyphs; private readonly n: number; private readonly v = new Vector3();
  static readonly W = 4.9; static readonly H = 7.2;
  constructor(ctx: SceneCtx, chars: string[]) {
    const { W, H } = Envelope, b = new Geo(41), f = new Geo(42), P = { kind: 'paper', word: CH_ALWAYS, line: 'bold' } as const;
    b.group(() => { b.plate([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]], 0.10, { ...P, color: '#efe2c4', bevel: 0.03 }).jitter(0.03).move(0, 0, 0.22); }, { oneId: true });
    b.plate([[-W / 2 + 0.05, -H / 2 + 0.05], [W / 2 - 0.05, -H / 2 + 0.05], [W / 2 - 0.05, H / 2 + 0.02], [-W / 2 + 0.05, H / 2 + 0.02]], 0.05, { ...P, color: '#d9c8a4' }).move(0, 0, -0.18);
    f.plate([[-W / 2 + 0.02, 0], [W / 2 - 0.02, 0], [W / 2 - 0.7, -1.55], [0.35, -1.95], [-0.35, -1.95], [-W / 2 + 0.7, -1.55]], 0.05, { ...P, color: '#e8d8b6', bevel: 0.02 });
    this.body = ctx.prop(b); this.flap = ctx.prop(f);
    this.name = brush.signs(ctx, 12, { big: true }); this.n = chars.length;
    const size = Math.min(0.98, (H - 1.9) / chars.length / 1.02);
    chars.forEach((c) => this.name.add(c, { position: [0, 0, 0], size, color: [0.44, 0.255, 0.115], style: 'ink', wet: 0 }));
    this.size = size; ctx.onUpdate(() => { if (this.visible) this.pose(); }); this.pose();
  }
  private readonly size: number; visible = true; lift = 0; private ghost = 1;
  set fade(k: number) { this.ghost = k; for (let i = 0; i < this.n; i++) this.name.setOpacity(i, k); }
  show(v: boolean): void { this.visible = this.body.visible = this.flap.visible = v; if (!v) this.fade = 0; else this.fade = 1; }
  private pose(): void {
    const { at, body, flap, v } = this; at.updateMatrixWorld(); body.position.copy(at.position); body.quaternion.copy(at.quaternion);
    flap.position.set(0, Envelope.H / 2 + 0.01, 0.30).applyMatrix4(at.matrixWorld); flap.quaternion.copy(at.quaternion); flap.rotateX(-this.lift);
    const q = at.quaternion; if (this.ghost <= 0) return;
    for (let i = 0; i < this.n; i++) { v.set(0, (this.n / 2 - 0.5 - i) * this.size * 1.02 - 0.45, 0.34).applyMatrix4(at.matrixWorld); this.name.place(i, [v.x, v.y, v.z], [q.x, q.y, q.z, q.w], this.size); }
  }
}

class Reading {
  private readonly over: Overlay; private readonly r: Reader; private readonly order: Word[]; private readonly v = new Vector3(); private lit: Box | null = null;
  private readonly calm = calm();
  constructor(readonly ctx: SceneCtx, readonly s: Set) {
    const L = s.page.layout; this.over = new Overlay(ctx); this.r = new Reader(ctx, s.page, this.over);
    const inside = L.lines.filter((l) => l.fold).flatMap((l) => L.words.slice(l.first, l.first + l.count)), outside = L.words.filter((w) => !inside.includes(w));
    this.order = [...outside, ...inside];                                                  // first the friendly letter about the weather
    this.outside = outside.length;
    ctx.app.report('letter', () => ({ phase: last.phase, words: last.words, waiting: this.r.ready, next: this.r.next?.text ?? null, at: this.r.at(this.r.next), seam: this.r.at({ x0: L.at, x1: L.at, y0: L.h / 2, y1: L.h / 2 }), caption: this.over.captionText, leaves: s.night.count, open: Math.round(s.page.open * 100) / 100 }));
  }
  private readonly outside: number;
  private get t(): number { return this.ctx.app.time; }

  // ───────────────────────────────────────── the way through it
  async run(): Promise<void> {
    const { ctx } = this;
    this.picture();
    if (last.phase === 'envelope') { audio.scene(null); audio.loop('snow', 0.7); await ctx.opened; await this.envelope(); }
    if (last.phase === 'read') { await this.read(0, this.outside); last.phase = 'fold'; }
    if (last.phase === 'fold') { await this.fold(); last.phase = 'inside'; }
    if (last.phase === 'inside') { await this.read(this.outside, this.order.length); last.phase = 'walk'; }
    if (last.phase === 'walk') { await this.walk(); last.phase = 'back'; }
    if (last.phase === 'back') await this.back();
  }
  /** The picture of the moment she left: everything that has come true is there. */
  private picture(): void {
    const { page, hands, night, envelope, words } = this.s, p = last.phase, n = p === 'envelope' ? 0 : p === 'read' || p === 'inside' ? last.words : p === 'fold' ? this.outside : this.order.length;
    if (p === 'envelope') { last.words = 0; page.visible = false; hands.hold = { half: Envelope.W / 2 + 0.02, y: -0.4, on: envelope.at }; envelope.at.position.set(0, -0.55, 0); envelope.at.rotation.x = LEAN; return; }
    envelope.show(false); page.visible = true;
    for (let i = 0; i < n; i++) this.leaf(this.order[i], LONG_AGO);
    if (n > 0) { const w = this.order[Math.min(n, this.order.length) - 1]; for (const l of page.layout.lines) if (l.first + l.count - 1 < w.i || (this.order.indexOf(page.layout.words[l.first + l.count - 1]) < n)) this.settle(l.i); if (n >= this.word('l4')) for (const t of words) night.rise(t, [0, 0, 0], LONG_AGO, 0.86); }
    const inside = p === 'inside' || p === 'walk' || p === 'back';
    if (inside) { page.open = 1; night.set({ light: p === 'inside' ? 0.10 : 1 }); }
    if (p === 'walk' || p === 'back') { night.set({ bloom: 1, light: 1, feast: 0.3 }); }
    this.ctx.cam.cut(inside ? (p === 'inside' ? 'close' : 'bloom') : n >= this.word('l3') + 1 ? 'far' : 'main');
    audio.scene(null); audio.loop('snow', 0.6);
  }
  /** Place in the reading order after which a line is complete. */
  private word(line: string): number { const l = this.s.page.layout.lines.find((q) => q.id === line)!; return this.order.indexOf(this.s.page.layout.words[l.first + l.count - 1]) + 1; }

  private async envelope(): Promise<void> {
    const { ctx } = this, { page, hands, envelope } = this.s, r = this.r; r.cards = false;
    void this.over.narrate(str('let.may'));
    await new Promise<void>((done) => { r.onTouch = () => { done(); return true; }; const el = ctx.app.canvas, f = () => { done(); }; el.addEventListener('pointerdown', f, { once: true }); ctx.own({ dispose: () => el.removeEventListener('pointerdown', f) }); });
    r.onTouch = null; audio.sfx('open'); await ctx.tween(0.55, (k) => { envelope.lift = k * 2.6; }, ease.back);
    // the same page slides out, the same fold in the middle
    page.visible = true; page.book = 1; page.open = 0; page.belly = 0; page.curl = 0; const small = 0.245; page.at.scale.setScalar(small); audio.sfx('page');
    await ctx.tween(1.15, (k) => { page.at.position.set(0, -1.2 + k * 5.4, 0.02); page.at.rotation.x = LEAN; });
    audio.sfx('flutter');
    void ctx.tween(0.9, (k) => { envelope.at.position.y = -0.55 - k * 11; envelope.at.rotation.z = -k * 0.25; envelope.fade = 1 - Math.min(1, k * 2.5); }, ease.in).then(() => envelope.show(false));
    const h0 = hands.hold!.half, y0 = 4.2; let carry = 0;
    await ctx.tween(1.5, (k) => { page.at.scale.setScalar(small + (SCALE - small) * k); page.at.position.set(0, y0 + (REST[1] - y0) * k, 0); page.book = 1 - Math.min(1, k * 1.15); page.belly = 0.9 * k; page.curl = 0.7 * k; carry = k; hands.hold = { half: h0 + (page.halfWidth * page.at.scale.x - h0) * k, y: -0.4 + (page.layout.h * (0.5 - hands.along) * SCALE + 0.4) * k, on: this.dummy(k) }; }, ease.inOut);
    void carry; hands.hold = null; page.book = 0; audio.sfx('page');
    last.phase = 'read'; last.words = 0; r.cards = true;
    void this.over.narrate(str('let.open')); await ctx.wait(1.2);
  }
  private readonly mid = new Object3D();
  private dummy(k: number): Object3D { this.mid.position.set(0, -0.55 + (REST[1] + 0.55) * k, 0); this.mid.rotation.x = LEAN; this.mid.updateMatrixWorld(); return this.mid; }

  // ───────────────────────────────────────── reading
  private async read(from: number, to: number): Promise<void> {
    const { ctx, r, order } = this, { page } = this.s;
    for (let i = Math.max(from, last.words); i < to; i++) {
      const w = order[i]; r.next = w; this.shine(w);
      await r.touched();
      r.next = null; if (this.over.captionText) this.over.caption(null); last.words = i + 1; this.leaf(w, this.t); audio.read(w.i, w.giver);
      await this.word_(w);
      if (w.last) { this.dark(); await this.line(w.line); }
    }
    void ctx; void page;
  }
  /** The soft light slides to the word that is waiting. */
  private shine(b: Box): void {
    const { page } = this.s, a = this.lit; this.lit = b;
    if (!a || this.calm) { page.light(b, 0); void this.ctx.tween(0.7, (k) => page.light(null, k)); } else void this.ctx.tween(0.26, (k) => { if (this.lit === b) { page.slide(a, b, k); page.light(null, 1); } }, ease.soft);
  }
  private dark(): void { const { page } = this.s; if (!this.lit) return; this.lit = null; void this.ctx.tween(0.5, (k) => page.light(null, 1 - k)); }
  /** Its ink turns wet and takes its colour; the word goes up into the dark. */
  private leaf(w: Word, t: number): void {
    const { page, night } = this.s; page.read(w.i, t); page.point((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, this.v, 0.1);
    const little = w.giver === 'river' && w.text.length === 1; night.rise(w.text, [this.v.x, this.v.y, this.v.z], t, little ? 0.74 : 1);
  }

  /** What a single word does. */
  private async word_(w: Word): Promise<void> {
    const { ctx } = this, { night, hands, snow } = this.s, line = this.s.page.layout.lines[w.line].id;
    switch (`${line}:${w.id}`) {
      case 'l1:fuyu': night.set({ breath: 0 }); night.go({ breath: 1 }, 3.4); break;
      case 'l1:yoru': night.go({ stars: 1 }, 2.6); audio.sfx('sparkle', { gain: 0.4 }); break;
      case 'l2:yama': night.go({ hill: 1 }, 2.2, { ease: ease.inOut }); audio.sfx('brushdown'); break;
      case 'l2:kawa': night.go({ river: 1 }, 2.4); audio.sfx('melt', { gain: 0.5 }); break;
      case 'l5:ki': this.cam('far', 2.2); night.go({ tree: 1 }, 3.4, { delay: 0.15, ease: ease.inOut }); audio.sfx('grow'); break;
      case 'l5:hayashi': if (night.state.grove < 0.5) night.go({ grove: 1 }, 2.4, { ease: ease.inOut }); break;
      case 'l5:mori': night.go({ wood: 1 }, 4.2, { ease: ease.soft }); audio.sfx('leaves', { gain: 0.6 }); break;
      case 'l7:tsuki': night.go({ moon: 1 }, 3.2); break;
      case 'l8:anata': night.go({ name: 1 }, 1.6); night.lonely = 1; break;
      case 'l11:samui': night.set({ breath: 0 }); night.go({ breath: 1 }, 3.4); audio.sfx('breathe', { gain: 0.5 }); break;
      case 'l11:koohii': night.go({ steam: 1 }, 3); break;
      case 'l10:daisuki': await this.bigLike(w); break;
      default: break;
    }
    void ctx; void hands; void snow;
  }
  /** What a whole line does, and then its English. Until it has begun, a touch does nothing. */
  private async line(i: number): Promise<void> {
    const { ctx } = this, { page, night, hands, snow, words } = this.s, l = page.layout.lines[i], wait = (s: number) => ctx.wait(s);
    let before = 0.9, after = 0.5;
    switch (l.id) {
      case 'l1': { // the column writes itself once more. Nobody is there
        const n = l.signs; audio.sfx('brushdown'); page.write(0, 0); await ctx.tween(2.5, (k) => { page.write(0, k * n); audio.brush(0.35 + 0.3 * Math.sin(k * 40) ** 2, 0.4); }, ease.linear); page.write(-1, 0); audio.brush(0); audio.sfx('brushup'); before = 0.2; break; }
      case 'l3': night.go({ dot: 1 }, 4.4, { ease: ease.linear }); before = 1.6; after = 1.2; break;
      case 'l4': { // first leaf, second leaf … then all the words of her notebook come up out of the bag at her side
        this.cam('far', 2.6); await wait(0.5); let n = 0; const T = this.t, start: V3 = [6.4, -5.6, 1.5];
        for (const w of words) { const late = n < 2 ? n * 0.55 : 1.1 + 3.6 * (1 - Math.pow(1 - (n - 1) / words.length, 1.6)); night.rise(w, [start[0] + Math.sin(n * 7.1) * 0.7, start[1], start[2] + Math.cos(n * 3.3) * 0.6], T + late, 0.86); n++; if (n % 24 === 0) await ctx.script.frame(); }
        audio.sfx('leaves', { gain: 0.7 }); before = 2.6; after = 1.6; break; }
      case 'l5': before = 1.4; after = 1.4; break;
      case 'l6': { night.set({ pour: 0 }); night.go({ pour: 1 }, 3.6, { ease: ease.linear }); audio.sfx('melt', { gain: 0.35 }); await wait(1.7); void ctx.tween(1.8, (k) => { hands.glow = k * 0.85; }); await wait(1.4); void ctx.tween(4, (k) => { hands.glow = 0.85 - 0.6 * k; }); before = 0.3; break; }
      case 'l7': before = 2.0; break;                                                       // two seconds of just looking
      case 'l12': { audio.sfx('chime', { gain: 0.5 }); night.go({ feast: 1 }, 2.8, { ease: ease.linear }); night.go({ name: 1 }, 1.4, { delay: 2.3 }); before = 1.8; after = 1.5; break; }
      case 'l8': before = 1.0; break;
      case 'l9': snow.freeze(); audio.hush(0, 0.4); audio.loop('snow', 0, 0.4); before = 2.0; after = 0.4; break;           // two seconds of nothing at all
      case 'l10': { // four seconds of nothing at all. Then the English, small. Then every word at once
        await wait(4); this.over.caption(l.english); await wait(1.5);
        this.cam('bloom', 5); night.lonely = 0; night.go({ light: 1 }, 1.6); night.go({ bloom: 1, wood_: 1 }, 4.2, { delay: 0.3, ease: ease.soft }); snow.speed = 1; audio.hush(1, 2.5); audio.scene('letter'); audio.loop('snow', 0.6); await wait(5); return; }
      default: break;
    }
    await wait(before); if (!englishOnTap()) this.over.caption(l.english); await wait(after);
  }
  /** How the night looks once a line is behind her. */
  private settle(i: number): void {
    const { night, hands } = this.s, id = this.s.page.layout.lines[i].id;
    if (id === 'l1') night.set({ stars: 1 }); if (id === 'l2') night.set({ hill: 1, river: 1 }); if (id === 'l3') night.set({ dot: 1 }); if (id === 'l5') night.set({ tree: 1, grove: 1, wood: 1 });
    if (id === 'l6') hands.glow = 0.25; if (id === 'l7') night.set({ moon: 1 }); if (id === 'l11') night.set({ steam: 1 }); if (id === 'l12') night.set({ feast: 1, name: 1 }); if (id === 'l8') night.lonely = 1;
  }
  private cam(shot: string, s: number): void { if (this.calm) this.ctx.cam.cut(shot); else void this.ctx.cam.play(shot, s); }

  // ───────────────────────────────────────── the fold
  private async fold(): Promise<void> {
    const { ctx, r } = this, { page, night, hands } = this.s, L = page.layout, seam: Box = { x0: L.at - 0.25, x1: L.at + 0.25, y0: 2, y1: L.h - 2 };
    await ctx.wait(1.5);
    let done = false, told = false, pull = 0, t = 0; const ear = (dt: number): void => {
      if (done) return; t += dt; const beat = t % 3.4; if (!this.calm) page.tremble = pull * 0.6 + 0.16 * Math.max(0, 1 - Math.abs(beat - 0.5) / 0.5) + (told ? 0.05 : 0);
    };
    const off = ctx.onUpdate(ear); page.light(seam, 0); void ctx.tween(1.4, (k) => page.light(null, k * 0.8)); audio.sfx('ear', { gain: 0.6 });
    const cancel = ctx.after(10, () => { told = true; void this.over.narrate(str('let.fold')); });
    await new Promise<void>((open) => {
      r.onTouch = (x) => { if (x === null || told || (x > L.at - 2.4 && x < L.at + L.wide + 2.4)) { open(); return true; } t = 0; audio.sfx('ear', { gain: 0.5 }); return false; };
      r.onPull = (dx) => { if (Math.abs(dx) > 1.1) open(); else pull = Math.min(1, Math.abs(dx)); };
    });
    done = true; r.onTouch = null; r.onPull = null; off(); cancel(); page.tremble = 0; r.hide(); this.over.caption(null); void ctx.tween(0.4, (k) => page.light(null, 0.8 * (1 - k)));
    // the hands part, three lines come out; above, the light goes, leaf by leaf
    audio.scene(null, { fade: 1.6 } as never); audio.sfx('unfold'); this.cam('close', 2.8); night.go({ light: 0.10, steam: 0 }, 2.6); night.lonely = 0; void ctx.tween(2, (k) => { hands.glow = 0.25 * (1 - k); });
    await ctx.tween(2.5, (k) => { page.open = k; }, ease.inOut); page.open = 1; audio.sfx('page'); await ctx.wait(0.5);
  }

  /** 大 and 好き move apart, wait, slide together: like everything she has ever joined. */
  private async bigLike(w: Word): Promise<void> {
    const { ctx } = this, { page } = this.s; page.part(w, 0); audio.read('dai'); await ctx.tween(0.55, (k) => page.part(w, k), ease.out); audio.read('suki'); await ctx.wait(0.75); await ctx.tween(0.42, (k) => page.part(w, 1 - k), ease.in); page.part(null, 0); audio.sfx('fuse', { gain: 0.35 });
  }

  // ───────────────────────────────────────── after it
  private async walk(): Promise<void> {
    const { ctx } = this, { page, hands } = this.s; this.over.caption(null); audio.cue('whole'); page.light(null, 0);
    await ctx.tween(5.2, (k) => { page.walk(-1 + k * (page.layout.flap + 2), Math.min(1, k * 8) * Math.min(1, (1 - k) * 8)); }, ease.linear); page.walk(-99, 0);
    // she laughs
    if (!this.calm) await ctx.tween(1.5, (k) => { hands.laugh = Math.sin(k * Math.PI); }, ease.linear); hands.laugh = 0;
    void ctx;
  }
  private async back(): Promise<void> {
    const { ctx, r } = this, { page, hands } = this.s, f = page.layout.foot;
    if (page.name < 0.5) { // her thumb moves, and there is his name
      await ctx.tween(0.5, (k) => hands.thumb(0, k)); audio.sfx('page'); audio.read('from'); await ctx.tween(0.9, (k) => { page.name = k; }, ease.inOut); await ctx.tween(0.4, (k) => hands.thumb(0, 1 - k));
      this.over.caption(f.english.length > 1 ? [f.english[0], f.english[1]] : f.english[0]); await ctx.wait(1.4);
    }
    r.next = null; await this.anyTouch(); this.over.caption(null); r.hide(); r.cards = false;
    // over
    audio.sfx('page'); page.backShown = 1; void ctx.tween(0.35, (k) => { hands.away = k * 0.7; hands.thumb(0, k); hands.thumb(1, k); });
    await ctx.tween(1.1, (k) => { page.at.rotation.y = Math.PI * k; page.at.position.z = Math.sin(k * Math.PI) * 1.2; page.belly = 0.9 * (1 - 2 * k); }, ease.inOut);
    await ctx.tween(0.35, (k) => { hands.away = 0.7 * (1 - k); hands.thumb(0, 1 - k); hands.thumb(1, 1 - k); }); await ctx.wait(1.2);
    game.finished?.(); last.d.times++; last.touch();
    await this.anyTouch();
    if (last.d.again) { last.d.again = false; last.phase = 'home'; await ctx.go('a4s4-home'); } else { last.phase = 'still'; await ctx.go('a4s4', 'still'); }
  }
  private anyTouch(): Promise<void> { return new Promise((d) => { this.r.onTouch = () => { this.r.onTouch = null; d(); return true; }; }); }
}
