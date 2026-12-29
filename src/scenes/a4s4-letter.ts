/**
 * IV-4, the reading (docs/acts/act4.md §4.5 to §4.6, docs/STORY.md §5). Two hands, one page, and the night above it.
 *
 * She touches a line, and it reads itself to her: word by word the ink turns wet, takes the colour of the people who gave her the word, its note sounds, and the
 * same word goes up into the dark as a leaf of light. What is read comes true. No line begins without her.
 */
import { Euler, Object3D, Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { DEFAULT_LOOK } from '../chars';
import { ease } from '../core/ease';
import { MOODS } from '../core/mood';
import type { Shot } from '../core/camera';
import { defineScene, type SceneCtx } from '../core/scene';
import { game } from '../game';
import { str, type StrId } from '../game/strings';
import type { V3 } from '../kit/geo';
import { gift, toHer } from './a4s4.gift';
import { Cover, ENVELOPE_W, K } from './a4s4.cover';
import { Hands } from './a4s4.hands';
import { layoutLetter, type Box, type Word } from './a4s4.layout';
import { Night, Snow, type NightState } from './a4s4.night';
import { backOfPage } from './a4s4.back';
import { LetterPage } from './a4s4.page';
import { Reader } from './a4s4.reader';
import { here, jump, last } from './a4s4.state';
import { Overlay, calm, englishOnTap } from './a4s4.ui';
import { herWords } from './a4s4.words';

/** The page as she holds it while she reads: middle, lean. */
const REST: V3 = [0, -0.95, 0], HOLD: V3 = [0, -0.55, 0], LEAN = -0.10, SCALE = 0.37, LONG_AGO = -1000;

const CUP = { koohii: 'mug', kokoa: 'mug', ocha: 'bowl', wain: 'wine', biiru: 'beer' } as const;
/** What lights the page: the night (red, green, blue), the lantern below on the left, the leaves above. */
const LIGHT = { night: [0.93, 0.945, 0.985, 0.30, 0.20, 0.07, 0], alone: [0.77, 0.80, 0.90, 0.42, 0.285, 0.10, 0], tree: [0.90, 0.90, 0.92, 0.20, 0.14, 0.06, 0.24] } as const;

const FRAME = { main: [14.6, 9.2], far: [15, 13.2], bloom: [16, 14.6], close: [14.6, 8.5], whole: [41, 23.4] } as const; type Wide = keyof typeof FRAME;
/** What a word has left in the night once it has been read. */
const WORD_IS: Partial<Record<string, Partial<NightState>>> = { 'l1:yoru': { stars: 1 }, 'l2:yama': { hill: 1 }, 'l2:kawa': { river: 1 }, 'l5:ki': { tree: 1 }, 'l5:hayashi': { grove: 1 }, 'l5:mori': { wood: 1 }, 'l7:tsuki': { moon: 1 }, 'l11:koohii': { steam: 1 }, 'l8:anata': { name: 1 } };

/** Everything on stage, made in build(). One visit at a time. */
interface Set { page: LetterPage; hands: Hands; night: Night; snow: Snow; cover: Cover; words: string[] }
const sets = new WeakMap<SceneCtx, Set>();

export default defineScene({
  id: 'a4s4-letter', base: 'manual',
  mood: { ...MOODS.moonNight, disc: 0, horizon: -0.4, snowfall: 0, wind: 0.2, skyLow: '#2b3f6b', skyHigh: '#0f1a3c', light: '#7d6349', shade: '#1f2a47', sunYaw: -38, sunPitch: 24 },
  shots: {
    main: { look: [0, -0.35, 0], yaw: 0, pitch: 4, fov: 24, frame: FRAME.main, parallax: 0.35 },
    far: { look: [0, 1.25, 0], yaw: 0, pitch: 2, fov: 28, frame: FRAME.far, parallax: 0.35 },
    bloom: { look: [0, 2.1, 0], yaw: 0, pitch: 1.5, fov: 28, frame: FRAME.bloom, parallax: 0.35 },
    close: { look: [0, -0.62, 0], yaw: 0, pitch: 4, fov: 24, frame: FRAME.close, parallax: 0.3 },
    // the tree, from its roots to her name, with nothing in front of it
    whole: { look: [0, 1.5, -14], yaw: 0, pitch: 1.5, fov: 28, frame: FRAME.whole, parallax: 0.5 },
  },
  spawns: { envelope: { at: [0, -40, 0] } },
  async build(ctx) {
    jump('a4s4-letter');
    ctx.reveal.set(0, 1);
    const g = gift(), layout = layoutLetter(g), words = herWords();
    const name = toHer(g).glyphs.map((q) => q.char), night = new Night(ctx).drink(CUP[g.drink ?? 'koohii']); await ctx.breathe(); night.blossom().called(name.slice(0, -1)); await ctx.breathe();
    const snow = new Snow(ctx, { from: [-23, -10, -36], to: [23, 14, 2], n: 680 });
    const page = new LetterPage(ctx, { layout, scale: SCALE });
    await page.paint();
    page.at.position.set(...REST); page.at.rotation.x = LEAN; page.exact = true;
    const hands = new Hands(ctx, page, { coat: g.coat ?? DEFAULT_LOOK.coat }); hands.along = 0.745;      // (a little lower than half way: her thumb lay on the last sign of "Merry Christmas")
    await ctx.breathe();
    const cover = new Cover(ctx, name, HOLD); await ctx.breathe();
    await night.warm([...layout.words.map((w) => w.text), ...words.map((w) => w.text)], () => ctx.breathe());
    page.note(await backOfPage(ctx, layout, g));
    sets.set(ctx, { page, hands, night, snow, cover, words: words.map((w) => w.text) });
    ctx.expose('__letter', sets.get(ctx));
  },
  async start(ctx) {
    ctx.player.visible = false; ctx.own({ dispose: () => { ctx.player.visible = true; } }); if (last.d.times > 0 && (last.phase === 'home' || last.phase === 'window')) { last.d.again = true; last.words = 0; last.phase = 'envelope'; }
    if (last.phase === 'still') { await ctx.opened; await ctx.go('a4s4', 'still'); return; }      // she closed the game between the last page and the snow: she has read it, nobody makes her read it again
    here(ctx, 'a4s4-letter', 'envelope');
    await new Reading(ctx, sets.get(ctx)!).run();
  },
});

/** The small words that hold the others together: their note sounds, and no slip comes for them. */
const little = (w: Word): boolean => w.id === 'desu' || w.id.startsWith('p.');
const page_ = (s: Set, w: Word) => s.page.layout.lines[w.line];
class Reading {
  private readonly over: Overlay; private readonly r: Reader; private readonly order: Word[]; private readonly v = new Vector3(); private readonly q = new Quaternion(); private readonly e = new Euler(); private lit: Box | null = null;
  private readonly calm = calm();
  constructor(readonly ctx: SceneCtx, readonly s: Set) {
    const L = s.page.layout; this.over = new Overlay(ctx); this.r = new Reader(ctx, s.page, this.over);
    const inside = L.lines.filter((l) => l.fold).flatMap((l) => L.words.slice(l.first, l.first + l.count)), outside = L.words.filter((w) => !inside.includes(w));
    this.order = [...outside, ...inside];                                                  // first the friendly letter about the weather
    this.outside = outside.length; this.r.known = (w) => this.order.indexOf(w) < last.words;
    ctx.app.report('letter', () => ({ phase: last.phase, words: last.words, waiting: this.r.ready, next: this.r.next?.text ?? null, at: this.r.at(this.r.next), seam: this.r.at({ x0: L.at, x1: L.at, y0: L.h / 2, y1: L.h / 2 }), caption: this.over.captionText, gathered: this.over.gathered, leaves: s.night.count, open: Math.round(s.page.open * 100) / 100 }));
  }
  private readonly outside: number;
  private get t(): number { return this.ctx.app.time; }
  private readonly l = new Float32Array(7); private readonly l0 = new Float32Array(7);
  /** The light on the page glides from one mood to the next. */
  private lights(to: keyof typeof LIGHT, s = 0): void {
    const { page } = this.s, b = LIGHT[to], put = (k: number): void => { for (let i = 0; i < 7; i++) this.l[i] = this.l0[i] + (b[i] - this.l0[i]) * k; const l = this.l; page.sky(l[0], l[1], l[2]); page.lamp([-6, -3, 5], 9, [l[3], l[4], l[5]]); page.above(1, 0.95, 0.95, l[6]); };
    this.l0.set(this.l); if (s <= 0) put(1); else void this.ctx.tween(s, put, ease.soft);
  }

  // ───────────────────────────────────────── the way through it
  async run(): Promise<void> {
    const { ctx } = this;
    if (last.phase === 'inside' && last.words >= this.order.length) last.words = this.order.length - 1;      // she left while the tree was in blossom: the last word waits for her once more, and it all happens again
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
    const { page, hands, night, cover, words } = this.s, p = last.phase, n = p === 'envelope' ? 0 : p === 'read' || p === 'inside' ? last.words : p === 'fold' ? this.outside : this.order.length;
    this.lights(p === 'inside' ? 'alone' : p === 'walk' || p === 'back' ? 'tree' : 'night'); this.table();
    if (p === 'envelope') { last.words = 0; page.visible = false; cover.show(true); hands.hold = { half: ENVELOPE_W / 2, y: -0.012 * K, on: cover.root }; hands.warm = 1; const a = this.ctx.app.width / Math.max(1, this.ctx.app.height), c = cover.shot, f = c.frame!; this.ctx.cam.cut(a >= 1 ? c : { ...c, look: [c.look[0], c.look[1] + (f[0] / a) * 0.36, c.look[2]] }); return; }
    cover.show(false); page.visible = true;
    for (let i = 0; i < n; i++) { const w = this.order[i], s = WORD_IS[`${page.layout.lines[w.line].id}:${w.id}`]; this.leaf(w, LONG_AGO); if (s) night.set(s); }
    if (n > 0) { const w = this.order[Math.min(n, this.order.length) - 1]; for (const l of page.layout.lines) if (l.first + l.count - 1 < w.i || (this.order.indexOf(page.layout.words[l.first + l.count - 1]) < n)) this.settle(l.i); if (n >= this.word('l4')) for (const t of words) night.rise(t, [0, 0, 0], LONG_AGO, 0.86); }
    const inside = p === 'inside' || p === 'walk' || p === 'back';
    page.open = inside ? 1 : 0; /* (closed: a game that was opened again in the middle of the letter showed her the three lines nobody has found yet) */
    if (inside) { hands.glow = 0; night.set({ light: p === 'inside' ? 0.10 : 1, moon: p === 'inside' ? 0 : 1, steam: 0, ...(p === 'inside' && last.words < this.word('l8') ? { name: 0 } : {}) }); }
    if (p === 'walk' || p === 'back') { night.set({ bloom: 1, spring: 1, light: 1, feast: 1 }); this.s.snow.petals = 0.6; } else this.s.snow.petals = 0;
    this.base = inside ? (p === 'inside' ? 'close' : 'bloom') : n >= this.word('l4') ? 'far' : 'main'; this.cam(this.base, 0);
    audio.scene(null); audio.loop('snow', 0.6);
  }
  /** Two cups stand where there is room beside the page, or under it. */
  private table(): void { const a = this.ctx.app.width / Math.max(1, this.ctx.app.height); if (a > 1.62) this.s.night.table(Math.min(8.35, 6.5 * a - 3.2), -3.75, 0.98); else if (a > 1.02) this.s.night.table(0, -5.35, 0.8); else this.s.night.table(0, -5.72, 0.86); this.s.night.moonTo(a < 1 ? 8.5 : 20.5, a < 1 ? 27 : 15.5); }
  /** Place in the reading order after which a line is complete. */
  private word(line: string): number { const l = this.s.page.layout.lines.find((q) => q.id === line)!; return this.order.indexOf(this.s.page.layout.words[l.first + l.count - 1]) + 1; }

  /** Two hands, an envelope, and this time there is a name on it. */
  private async envelope(): Promise<void> {
    const { ctx } = this, { page, hands, cover } = this.s, r = this.r, half = ENVELOPE_W / 2, y0 = -0.012 * K; r.cards = false;
    const touched = this.anyTouch(); let early = false; void touched.then(() => { early = true; }); await ctx.wait(0.7);      // a click counts from the first moment; the sentence stays until it is opened
    this.over.caption(str(last.d.again ? 're.envelope' : 'let.may')); await ctx.wait(early ? 1.8 : 1.0); await touched; this.over.caption(null);
    // it turns over: now it is the very first picture
    audio.sfx('page', { gain: 0.5 }); void ctx.tween(0.95, (k) => { const o = Math.sin(k * Math.PI); hands.away = 0.75 * o; hands.thumb(0, o); hands.thumb(1, o); }, ease.linear); await ctx.tween(0.95, (k) => { cover.turn = k; }, ease.inOut); cover.turn = 1; await ctx.wait(0.45);
    audio.sfx('open'); await ctx.tween(0.7, (k) => { cover.lift = k; }, ease.back); cover.lift = 1;
    // the same page slides out, the same fold in the middle
    page.visible = true; page.book = 1; page.open = 0; page.belly = 0; page.curl = 0; const small = 0.262, on = (y: number, z: number): void => { page.at.position.set(0, y, z).applyQuaternion(cover.root.quaternion).add(cover.root.position); page.at.quaternion.copy(cover.root.quaternion); }; page.at.scale.setScalar(small); audio.sfx('page');
    await ctx.tween(1.2, (k) => on(-0.1 + k * 4.9, -0.034), ease.inOut);
    // the lens looks up, the painted night dissolves, and the page opens on the way to its place
    audio.sfx('flutter'); this.cam('main', 2.3); void ctx.tween(1.1, (k) => { cover.drop = k * 9.5; cover.scarf = k; }, ease.in); const p0 = cover.pitch, q0 = page.at.quaternion.clone(), v0 = page.at.position.clone(), rest = new Vector3(...REST), q1 = new Quaternion().setFromEuler(new Euler(LEAN, 0, 0));
    await ctx.tween(2.3, (k) => {
      cover.pitch = p0 + (-LEAN - p0) * k; cover.veil = 1 - Math.min(1, Math.max(0, (k - 0.12) / 0.62)); const s = small + (SCALE - small) * k; page.at.scale.setScalar(s); page.at.position.lerpVectors(v0, rest, k); page.at.quaternion.slerpQuaternions(q0, q1, k);
      page.book = 1 - Math.min(1, k * 1.15); page.belly = 0.9 * k; page.curl = 0.7 * k; hands.warm = 1 - k; hands.hold = { half: half + (page.halfWidth * SCALE - half) * k, y: y0 + (page.layout.h * (0.5 - hands.along) * SCALE - y0) * k, on: this.between(k) };
    }, ease.inOut);
    hands.hold = null; page.book = 0; cover.show(false); audio.sfx('page', { gain: 0.6 });
    last.phase = 'read'; last.words = 0; r.cards = true;
    void this.over.narrate(str('let.open')); await ctx.wait(1.2);
  }
  /** Where the hands are while they go from the envelope to the page. */
  private between(k: number): Object3D { const { cover } = this.s; this.mid.position.copy(cover.root.position).lerp(this.v.set(...REST), k); this.mid.quaternion.copy(cover.root.quaternion).slerp(this.q.setFromEuler(this.e.set(LEAN, 0, 0)), k); this.mid.updateMatrixWorld(); return this.mid; }
  private readonly mid = new Object3D();

  // ───────────────────────────────────────── reading
  /** The words of the open lines leave their meaning at the lower edge, one after the other, so that she has the sentence before it comes. Behind the fold nobody helps any more: by then she can do it. */
  private gather(w: Word, atOnce = false): void { if (page_(this.s, w).fold || englishOnTap() || w.id === 'desu' || w.id.startsWith('p.')) return; this.over.gather(w.gloss.replace(/\s*\([^)]*\)\s*/g, ' ').trim(), w.giver, atOnce); }
  private async read(from: number, to: number): Promise<void> {
    const { ctx, r, order } = this, { page } = this.s; let i = Math.max(from, last.words), idle = 0, seen = 0; r.early = 99;
    if (i > from && i < to) for (let k = order.indexOf(page.layout.words[page.layout.lines[order[i].line].first]); k < i; k++) this.gather(order[k], true);
    r.other = () => { idle = 99; }; const off = ctx.onUpdate((dt) => { if (!r.ready) { idle = 0; return; } seen += dt; idle += dt; if (!this.calm && this.lit && seen > 0.8) page.light(null, 0.86 + 0.14 * Math.sin(seen * 2.6) + 0.55 * Math.max(0, 1 - Math.abs(idle - 99.35) / 0.35)); if (idle > 99.7) idle = 7; if (idle > 9 && idle < 90) this.asks('goal.4-4.d'); });
    while (i < to) {
      // one line of the letter: all of it glows, and one touch anywhere on it is enough
      let end = i + 1; while (end < to && order[end].line === order[i].line) end++; const row = order.slice(i, end);
      r.next = row[0]; r.row = row; this.shine(this.around(row)); this.approach(row[0]); seen = 0; if (this.told < 2) this.asks('goal.4-4.d');
      await this.wanted(); r.next = null; r.row = []; if (this.over.captionText) this.over.caption(null); if (++this.told >= 2) this.asks(null);
      // it reads itself, sign by sign, with the voice of the people who gave her the words. Another touch only makes it go faster
      this.hurry = 0; r.telling = true; const here_ = this.around(row); r.onTouch = (x) => { this.hurry = Math.min(3, this.hurry + 1); if (x !== null && (x < here_.x0 - 0.4 || x > here_.x1 + 0.4)) this.onward = true; return true; };      // (a click on another line, too: and then the next one begins by itself)
      for (const w of row) {
        this.shine(w, 0.2); this.approach(w); last.words = ++i; this.leaf(w, this.t); this.gather(w); audio.read(w.i, w.giver); game.lex.use(w.text, 'a4.tree:letter');
        const small = little(w), l = page_(this.s, w); if (!small && l.id !== 'l10') r.show(w, true); else if (l.id === 'l10') r.hide();      // (the line nobody has to explain any more: no slip lies over it)
        await Promise.all([this.word_(w), this.breath((small ? 0.36 : 0.74 + 0.07 * w.signs.length) * (l.fold ? 1.3 : 1))]);
      }
      r.telling = false; r.onTouch = null; r.early = 99; this.dark(); r.quiet(true); await this.line(row[0].line); if (!page_(this.s, row[0]).fold) r.quiet(false);      // (inside the fold no slip comes from where the mouse happens to rest)
    }
    off(); r.other = null; this.asks(null);
  }
  /** She has asked for the next line while this one was still being read. */ private onward = false; /** Lines she has touched on this visit; how often she has touched the one that is reading itself. */ private told = 0; private hurry = 0;
  /** Her touch. One that came while the sentence was still happening counts, too: then the next line only waits until the English has been read. */
  private async wanted(): Promise<void> { const { r } = this; if (this.onward || r.early < 60) { this.onward = false; await this.ctx.wait(Math.max(0, 0.9 + 0.035 * this.over.captionText.length - (this.t - this.said))); return; } await r.touched(); }
  /** When the English of the last line came. */ private said = 0;
  /** So long a word has the picture to itself. */
  private breath(s: number): Promise<void> { return new Promise((d) => { let t = 0; const off = this.ctx.onUpdate((dt) => { t += dt * (1 + 1.7 * this.hurry); if (t >= s) { off(); d(); } }); }); }
  /** All that is still to be read of a line, as one place. */
  private around(row: readonly Word[]): Box { return { x0: Math.min(...row.map((w) => w.x0)), x1: Math.max(...row.map((w) => w.x1)), y0: Math.min(...row.map((w) => w.y0)), y1: Math.max(...row.map((w) => w.y1)) }; }
  /** The ribbon says what her hand can do here. She holds the letter, so nothing else of the interface is there. null = she knows. */
  private asks(line: StrId | null): void { if (line === this.asked) return; this.asked = line; if (line) { game.setGoal(str(line)); this.free ??= this.ctx.app.input.lock('asked'); } else { this.free?.(); this.free = null; game.setGoal(null); } }
  private asked: StrId | null = null; private free: (() => void) | null = null;
  /** The soft light slides to the word that is waiting. */
  private shine(b: Box, s = 0.26): void {
    const { page } = this.s, a = this.lit; this.lit = b;
    if (!a || this.calm) { page.light(b, 0); void this.ctx.tween(0.7, (k) => { if (this.lit === b) page.light(null, k); }); } else void this.ctx.tween(s, (k) => { if (this.lit === b) { page.slide(a, b, k); page.light(null, 1); } }, ease.soft);
  }
  private dark(): void { const { page } = this.s; if (!this.lit) return; this.lit = null; void this.ctx.tween(0.5, (k) => page.light(null, 1 - k)); }
  /** Its ink turns wet and takes its colour; the word goes up into the dark. */
  private leaf(w: Word, t: number): void {
    const { page, night } = this.s; page.read(w.i, t); page.point((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, this.v, 0.1);
    const little = w.giver === 'river' && w.text.length === 1; night.rise(w.text, [this.v.x, this.v.y, this.v.z], t, little ? 0.74 : 1);
  }

  /** What a single word does. */
  private async word_(w: Word): Promise<void> {
    const { ctx } = this, { night, hands, snow } = this.s, line = this.s.page.layout.lines[w.line].id, key = `${line}:${w.id}`, look = !!this.near && !w.last && (key in WORD_IS || key === 'l1:fuyu'); if (look) this.cam(this.base, 0.9);
    switch (key) {
      case 'l1:fuyu': night.set({ breath: 0 }); night.go({ breath: 1 }, 3.4); break;
      case 'l1:yoru': night.go({ stars: 1 }, 2.6); audio.sfx('sparkle', { gain: 0.4 }); break;
      case 'l2:yama': night.go({ hill: 1 }, 2.2, { ease: ease.inOut }); audio.sfx('brushdown'); break;
      case 'l2:kawa': night.go({ river: 1 }, 2.4); audio.sfx('melt', { gain: 0.5 }); break;
      case 'l5:ki': this.cam('far', 2.2); night.go({ tree: 1 }, 3.4, { delay: 0.15, ease: ease.inOut }); audio.sfx('grow'); break;
      case 'l5:hayashi': if (night.state.grove < 0.5) night.go({ grove: 1 }, 2.4, { ease: ease.inOut }); break;
      case 'l5:mori': night.go({ wood: 1 }, 4.2, { ease: ease.soft }); audio.sfx('leaves', { gain: 0.6 }); break;
      case 'l7:tsuki': night.go({ moon: 1 }, 3.2); break;
      case 'l8:anata': night.lonely = 1; night.go({ name: 1 }, 2.2, { delay: 0.6 }); break;
      case 'l11:samui': night.set({ breath: 0 }); night.go({ breath: 1 }, 3.4); audio.sfx('breathe', { gain: 0.5 }); break;
      case 'l11:koohii': night.go({ steam: 1 }, 3); break;
      case 'l10:daisuki': await this.bigLike(w); break;
      default: break;
    }
    if (look) await ctx.wait(2.2); void hands; void snow;
  }
  /** What a whole line does, and then its English. Until it has begun, a touch does nothing. */
  private async line(i: number): Promise<void> {
    const { ctx } = this, { page, night, hands, snow, words } = this.s, l = page.layout.lines[i], wait = (s: number) => ctx.wait(s); if (this.near) this.cam(this.base, 1);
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
      case 'l7': before = 2.0; if (last.d.again) ctx.after(4.6, () => { void this.over.narrate(str('re.moon')); }); break;                                                       // two seconds of just looking
      case 'l12': { this.cam('bloom', 3); audio.sfx('chime', { gain: 0.5 }); night.go({ feast: 1 }, 2.8, { ease: ease.linear }); night.go({ name: 1 }, 1.4, { delay: 2.3 }); before = 1.8; after = 1.5; break; }
      case 'l8': { this.cam('bloom', 2.6); await wait(2.9); this.says(l.english); await wait(2.4); this.cam('close', 2.4); await wait(1.2); return; }
      case 'l9': snow.freeze(); audio.hush(0, 0.4); audio.loop('snow', 0, 0.4); before = 2.0; after = 0.4; break;           // two seconds of nothing at all
      case 'l10': { // four seconds of nothing at all. Then the English, small. Then every word at once
        await wait(4); this.over.caption(l.english); await wait(1.5);
        // the hands sink, and there it stands, from its roots to her name. It opens from the heart outwards, and then the forest does, to the horizon. Nobody says a word
        const sink = (k: number): void => { page.at.position.y = REST[1] - 11.5 * k; }; if (this.calm) sink(1); else void ctx.tween(3.4, sink, ease.inOut); ctx.after(3.6, () => this.over.caption(null));
        this.cam('whole', 5.4); this.lights('tree', 3); night.go({ spring: 1 }, 5.2, { delay: 2.8, ease: ease.linear }); night.lonely = 0; night.go({ light: 1, moon: 1 }, 1.6); night.go({ bloom: 1, wood_: 1 }, 4.2, { delay: 0.3, ease: ease.soft }); snow.speed = 1; void ctx.tween(6, (k) => { snow.petals = 0.6 * k; }, ease.linear); audio.hush(1, 1.5); audio.cue('blossom'); audio.sfx('leaves', { gain: 0.5, delay: 0.4 }); audio.loop('snow', 0.6); await wait(12.5); this.cam('bloom', 3.2); if (this.calm) sink(0); else await ctx.tween(2.8, (k) => sink(1 - k), ease.inOut); await wait(1.2); if (last.d.again) { await this.over.narrate(str('re.love')); await wait(0.6); await this.over.narrate(str('re.you')); } return; }
      default: break;
    }
    await wait(before); this.says(l.english); await wait(after);
  }
  private says(english: string): void { if (englishOnTap()) return; this.over.caption(english); this.said = this.t; }
  /** How the night looks once a line is behind her. */
  private settle(i: number): void {
    const { night, hands } = this.s, id = this.s.page.layout.lines[i].id;
    if (id === 'l3') night.set({ dot: 1 }); if (id === 'l6') hands.glow = 0.25; if (id === 'l12') night.set({ feast: 1, name: 1 }); if (id === 'l8') night.lonely = 1;
  }
  private cam(shot: Wide, s: number): void { this.base = shot; this.near = null; const w = this.wide(shot); if (this.calm || s <= 0) this.ctx.cam.cut(w); else void this.ctx.cam.play(w, s); }
  /** The same picture for an upright window: the page low, near her hands, and the whole height above it for the sky. */
  private wide(name: Wide): string | Shot {
    const { ctx } = this, { page } = this.s, a = ctx.app.width / Math.max(1, ctx.app.height), f = FRAME[name]; if (a >= 1.45) return name; if (name === 'whole') { const w = Math.max(29, FRAME.whole[1] * a), p = ctx.cam.shots.whole; return { ...p, look: [0, a < 1 ? 1.5 + (w / a - 23.4) * 0.22 : 1.5, -14], frame: [w, w / a] }; }
    const w = a < 1 && name === 'bloom' ? 21 : a < 1 && name === 'far' ? 17 : f[0], p = ctx.cam.shots[name], low = REST[1] - page.layout.h * SCALE * 0.5 - (a < 1 ? 2.9 : 1.6); return { ...p, look: [0, Math.max(p.look[1], low + w / a / 2), 0], frame: [w, f[1]] };
  }
  private base: Wide = 'main'; private near: readonly [number, number] | null = null;
  /** On a small window the lens comes to the word that is waiting, so that a sign is never smaller than a finger can find. For everything that happens in the sky it goes back. */
  private approach(w: Word): void {
    const { ctx } = this, { page } = this.s, W = ctx.app.width, H = ctx.app.height, b = this.wide(this.base), f = typeof b === 'string' ? FRAME[this.base] : b.frame!, least = ctx.app.input.touch ? 26 : 19 /* (a mouse finds a whole line easily: at 1280 x 720 the lens stays where the moon and both cups are whole) */, now = Math.min(W / f[0], H / f[1]) * SCALE; if (now >= least * 0.92) return;
    const q = least / SCALE, fw = W / q, fh = H / q, fx = page.halfWidth * SCALE + 0.5 - fw / 2, fy = page.layout.h * SCALE * 0.5 + 0.4 - fh / 2, in_ = (v: number, r: number): number => Math.min(r, Math.max(-r, v)); page.point((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, this.v);
    let x = 0, y = REST[1] + Math.max(0, -fy) * (W < H ? 0.74 : 0.36); const old = this.near;
    if (fx > 0) x = old && Math.abs(this.v.x - old[0]) < fw * 0.30 ? old[0] : in_(this.v.x - fw * 0.20, fx); if (fy > 0) y = old && Math.abs(this.v.y - old[1]) < fh * 0.32 ? old[1] : REST[1] + in_(this.v.y - fh * 0.12 - REST[1], fy);
    if (old && Math.abs(x - old[0]) < 0.02 && Math.abs(y - old[1]) < 0.02) return; this.near = [x, y]; const shot = { look: [x, y, 0] as V3, yaw: 0, pitch: 4, fov: 24, frame: [fw, fh] as const, parallax: 0.15 }; if (this.calm) ctx.cam.cut(shot); else void ctx.cam.play(shot, old ? 0.55 : 1.1);
  }

  // ───────────────────────────────────────── the fold
  private async fold(): Promise<void> {
    const { ctx, r } = this, { page, night, hands } = this.s, L = page.layout, seam: Box = { x0: L.at - 0.25, x1: L.at + 0.25, y0: 2, y1: L.h - 2 };
    r.quiet(true); await ctx.wait(1.5);
    let done = false, told = false, pull = 0, t = 0; const ear = (dt: number): void => {
      if (done) return; t += dt; const beat = t % 3.4; if (!this.calm) page.tremble = pull * 0.6 + 0.16 * Math.max(0, 1 - Math.abs(beat - 0.5) / 0.5) + (told ? 0.05 : 0);
    };
    const off = ctx.onUpdate(ear); page.light(seam, 0); void ctx.tween(1.4, (k) => page.light(null, k * 0.8)); audio.sfx('ear', { gain: 0.6 });
    const tell = (): void => { if (done || told) return; told = true; this.asks('goal.4-4.e'); }, cancel = ctx.after(2.6, tell);
    await new Promise<void>((open) => {
      r.onTouch = (x) => { if (x === null || told || (x > L.at - 2.4 && x < L.at + L.wide + 2.4)) { open(); return true; } t = 0; audio.sfx('ear', { gain: 0.5 }); tell(); return false; };
      r.onPull = (dx) => { if (Math.abs(dx) > 1.1) open(); else pull = Math.min(1, Math.abs(dx)); };
    });
    done = true; r.onTouch = null; r.onPull = null; off(); cancel(); this.asks(null); page.tremble = 0; r.hide(); this.over.caption(null); void ctx.tween(0.4, (k) => page.light(null, 0.8 * (1 - k)));
    // the hands part, three lines come out; above, the light goes, leaf by leaf
    audio.scene(null, { fade: 1.6 } as never); audio.sfx('unfold'); this.cam('close', 2.8); this.lights('alone', 2.8); night.go({ light: 0.10, steam: 0, moon: 0, name: 0 }, 2.6); night.lonely = 0; void ctx.tween(2, (k) => { hands.glow = 0.25 * (1 - k); });
    await ctx.tween(2.5, (k) => { page.open = k; }, ease.inOut); page.open = 1; audio.sfx('page'); await ctx.wait(0.5);
  }

  /** 大 and 好き move apart, wait, slide together: like everything she has ever joined. */
  private async bigLike(w: Word): Promise<void> {
    const { ctx } = this, { page } = this.s; page.part(w, 0); audio.read('dai'); await ctx.tween(0.55, (k) => page.part(w, k), ease.out); audio.read('suki'); await ctx.wait(0.75); await ctx.tween(0.42, (k) => page.part(w, 1 - k), ease.in); page.part(null, 0); audio.sfx('fuse', { gain: 0.35 });
  }

  // ───────────────────────────────────────── after it
  private async walk(): Promise<void> {
    const { ctx } = this, { page, hands } = this.s; this.over.caption(null); this.r.quiet(true); audio.cue('whole'); page.light(null, 0);
    await ctx.tween(5.2, (k) => { page.walk(-1 + k * (page.layout.flap + 2), Math.min(1, k * 8) * Math.min(1, (1 - k) * 8)); }, ease.linear); page.walk(-99, 0);
    // she laughs
    if (!this.calm) await ctx.tween(1.5, (k) => { hands.laugh = Math.sin(k * Math.PI); }, ease.linear); hands.laugh = 0;
    void ctx;
  }
  private async back(): Promise<void> {
    const { ctx, r } = this, { page, hands } = this.s, f = page.layout.foot; r.quiet(true);          // nothing lies over the blossom
    if (page.name < 0.5) { // her thumb moves, and there is his name
      await ctx.tween(0.5, (k) => hands.thumb(0, k)); audio.sfx('page'); audio.read('from'); await ctx.tween(0.9, (k) => { page.name = k; }, ease.inOut); await ctx.tween(0.4, (k) => { hands.thumb(0, 1 - k); hands.aside = k; });
      this.over.caption(f.english.length > 1 ? [f.english[0], f.english[1]] : f.english[0]); await ctx.wait(2.4);
    }
    r.next = null; await this.turnMe(); this.over.caption(null); r.hide(); r.cards = false;
    // over
    audio.sfx('page'); page.backShown = 1; void ctx.tween(0.35, (k) => { hands.away = k * 0.7; hands.thumb(0, k); hands.thumb(1, k); hands.aside = 1 - k; });
    await ctx.tween(1.1, (k) => { page.at.rotation.y = Math.PI * k; page.at.position.z = Math.sin(k * Math.PI) * 1.2; page.belly = 0.9 * (1 - 2 * k); }, ease.inOut);
    await ctx.tween(0.35, (k) => { hands.away = 0.7 * (1 - k); hands.thumb(0, 1 - k); hands.thumb(1, 1 - k); });
    // what he wrote himself: nobody clicks that away by accident
    const g = gift(); await ctx.wait(g.note ? 2.6 + Math.min(7, g.note.length / 17) : g.drawing ? 4.5 : 1.6);
    last.d.times++; last.touch();
    await this.turnMe();
    if (last.d.again) { last.d.again = false; last.phase = 'home'; await ctx.go('a4s4-home'); } else { last.phase = 'still'; await ctx.go('a4s4', 'still'); }
  }
  /** Waits for a touch. When none comes the lower corner lifts now and then, as paper does that would like to be turned. */
  private async turnMe(): Promise<void> {
    const { ctx } = this, { page } = this.s; let t = 0, n = 0; const off = ctx.onUpdate((dt) => { t += dt; if (t > 7 && t - dt <= 7) this.asks('goal.p.page'); if (t < 8 + n * 6 || this.calm) return; n++; audio.sfx('ear', { gain: 0.3 }); void ctx.tween(1.1, (k) => { page.curl = 0.7 + 1.5 * Math.sin(k * Math.PI) ** 2; }, ease.linear); });
    await this.anyTouch(); off(); this.asks(null);
  }
  private anyTouch(): Promise<void> { return new Promise((d) => { this.r.onTouch = () => { this.r.onTouch = null; d(); return true; }; }); }
}
