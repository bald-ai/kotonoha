/**
 * IV-4, home (docs/STORY.md §1.6, 6; docs/acts/act4.md §4.8). A window. Snow behind it, and far away the mountain with every lamp lit. Two cups. One red
 * scarf round both: it is exactly long enough. The fox, covered in handwriting, sleeps on the loose end.
 *
 * The last picture of the game, and from then on the first one, every time she opens it. Nothing here asks for anything.
 *
 *   coming from the fire    the lens leaves the summit, goes back over every lamp, through the snow and through the glass · two lines · the credits
 *   afterwards              the quiet screen. Everything answers a touch: the fox, the lamps (her places), the tree (her words), cups, candle, orange,
 *                           envelope, scarf. The sky brings the title. The fox brings a blank sheet, and she can write back
 *   the morning after       a small house on the shoulder of the mountain has its lights on: breakfast (a4d)
 *   another day             the small fox sits there again, with her sheet, and somebody has answered (docs/acts/post.md)
 * This side of the glass: a4s4.sill.ts · the other side: a4s4.far.ts (the village and the mountain of the very first picture)
 */
import { type Mesh, type RawShaderMaterial, type Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { CH, Fox, unfolded } from '../chars';
import type { Shot } from '../core/camera';
import { ease } from '../core/ease';
import { bus } from '../core/events';
import { MOODS } from '../core/mood';
import { store } from '../core/store';
import { defineScene, type SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { game } from '../game';
import { placeDef } from '../game/climb';
import { flames, lampOf } from '../game/flames';
import { hasStr, str, type StrId } from '../game/strings';
import { CH_ALWAYS, clamp, lerp, smoothstep, type V3 } from '../kit/geo';
import { WORDS } from '../lang/words';
import { worldMaterial } from '../core/materials';
import { el } from '../ui/dom';
import { FONT_CREDIT } from '../ui/fonts';
import { replyTo } from '../lang/replies';
import { onKeys } from '../ui/desk';
import { inkWord } from '../ui/later';
import { AnswerSheet } from './a4s4.answer';
import { post } from '../game/post';
import { farVillage, TOP, type Far } from './a4s4.far';
import { gift, names, toHer } from './a4s4.gift';
import { Guest, knock } from './a4s4.guest';
import { layoutLetter } from './a4s4.layout';
import { Mail, SHEET_W, smallFox } from './a4s4.mail';
import { Morning } from './a4s4.morning';
import { Night, Snow } from './a4s4.night';
import { LetterInk } from './a4s4.page';
import { ReplySheet } from './a4s4.reply';
import { BED, candle, CANDLE, CUPS, ENV, FLAME_CH, ORANGE, ROOM, ROOM_HEAD, sill, underLamp, type Sill } from './a4s4.sill';
import { Sleeper } from './a4s4.sleeper';
import { here, jump, last, SHEET_RATIO } from './a4s4.state';
import { calm, Overlay } from './a4s4.ui';
import { forAnswer, herWords, type HerWord } from './a4s4.words';

/** Reveal channels of the lanterns on the mountain, so that each can go out and on by itself. */
const LAMP_CH = 20;
/** The little tree on the summit: metres per sign. */
const TREE = 0.70;
/** The living fox is as big as the sleeping one. */
const BIG = 7.4;
/** Where the fox lays the blank sheet. */
const SHEET: V3 = [1.62, 0.035, 1.34];
/** The credits. Each of them: whose name stands there in its own script, and the line. */
const PEOPLE: readonly StrId[] = ['cred.guard', 'cred.keepers', 'cred.she', 'cred.he', 'cred.child', 'cred.gate', 'cred.nagi', 'cred.gama', 'cred.frogs', 'cred.kachi', 'cred.hens', 'cred.chika', 'cred.beru', 'cred.moka', 'cred.karel', 'cred.noel', 'cred.koishi', 'cred.her', 'cred.fox'];

interface Parts { deep: Snow; far: Far; guest: Guest; tree: Night; words: HerWord[]; sill: Sill; ink: LetterInk; sleeper: Sleeper; fox: Fox; sheet: Mesh; /** the small one, when it has come back */ mail: Mail | null; /** the tea house, from the morning after on */ morning: Morning | null }
/** Which window that is: the house to the right of the cups, the only one that can be seen whole. */ const READS = 9;
const MORNING = (): string | null => game.morning;
const p14 = Array.from({ length: 14 }, (_, i) => i);
interface Hot { id: string; at: () => V3 | { readonly x: number; readonly y: number; readonly z: number }; r: number; min?: number; when?: () => boolean; use: () => void | Promise<void>; near?: (on: boolean) => void }
interface Key { t: number; eye: V3; look: V3; fov: number }

class Home {
  now = 'quiet'; private readonly over: Overlay; private busy = 0; private zoomed = false; private cred: HTMLElement | null = null; private next: (() => void) | null = null; private readonly hot: Hot[] = []; private hover: Hot | null = null; private x = -1; private y = -1; private moved = false; private started = false;
  private readonly o = { x: 0, y: 0 }; private readonly v = { x: 0, y: 0, z: 0 }; private readonly shot: { eye: [number, number, number]; look: [number, number, number]; fov: number; parallax: number } = { eye: [0, 0, 0], look: [0, 0, 0], fov: 25, parallax: 0 };
  private line: number | null = null; private foxTaps = 0; private foxAt = -9; private sheetHere = false; private answerSheet: AnswerSheet | null = null; private lampPicked = -1; private leafPicked = -1;
  /** The window of the village where somebody sits over her letter, from the evening on which it left. */ private readonly reads: { power: number };
  constructor(readonly ctx: SceneCtx, readonly p: Parts) {
    this.over = new Overlay(ctx); this.spots(); this.listen();
    this.reads = ctx.light(p.far.windows[READS], { r: 4.6, color: '#ffdf9a' }); this.reads.power = post.d.sent ? 1 : 0;
    ctx.app.report('home', () => ({ now: this.now, zoomed: this.zoomed, credit: this.line, at: this.now === 'sheet' ? this.px([SHEET[0], 0.1, SHEET[2]]) : null, hot: this.hot.filter((h) => h.when?.() ?? true).map((h) => ({ id: h.id, ...this.px(h.at()) })) }));
    ctx.on('scene:backdrop', () => this.settle()); ctx.on('cover:letter', (e) => { if (e.how === 'answer') void this.write(); });
    if (typeof document !== 'undefined' && document.addEventListener) { const f = (): void => { if (document.visibilityState === 'visible' && post.waits && !this.p.mail && this.now === 'quiet' && !this.busy && !this.zoomed && !ctx.app.input.holds('title')) void ctx.go('a4s4-home'); }; document.addEventListener('visibilitychange', f); ctx.own({ dispose: () => document.removeEventListener('visibilitychange', f) }); } // she has left the window open overnight
  }
  private px(p: V3 | { readonly x: number; readonly y: number; readonly z: number }): { x: number; y: number } { const v = 'x' in p; this.ctx.cam.project(v ? p.x : p[0], v ? p.y : p[1], v ? p.z : p[2], this.o); return { x: Math.round(this.o.x), y: Math.round(this.o.y) }; }

  // ───────────────────────────────────────── coming home
  async run(): Promise<void> {
    const { ctx } = this; ctx.player.visible = false; ctx.own({ dispose: () => { ctx.player.visible = true; } }); here(ctx, 'a4s4-home', 'home'); ctx.app.input.lock('cutscene'); ctx.app.input.answers();
    if (last.phase !== 'window') { this.settle(); return; }
    this.now = 'window'; this.p.sleeper.visible = false; this.p.fox.visible = false; ctx.cam.cut(this.frame(0));
    audio.scene('letter'); // it began on the summit and never stops: over the world with her, behind the window while the fox lies down, and then for all the names
    await ctx.opened; await this.back(); await this.lies(); game.finished(); last.d.times = Math.max(1, last.d.times); last.phase = 'home'; this.p.guest.come(); await this.credits(); this.now = 'quiet'; await this.visitor(); audio.hush(1, 0.5); audio.scene('home', { fade: 4 } as never);
    if (!last.d.answered) { await ctx.wait(9); if (!this.busy) await this.bring(); }
  }
  /** The title picture: everything has long been in its place. */
  settle(): void {
    if (this.started) return; this.started = true; const { ctx, p } = this; ctx.player.visible = false; if (this.now === 'window') return;
    this.now = 'quiet'; p.fox.visible = false; p.sleeper.visible = true; ctx.cam.cut('main'); audio.hush(1, 0.2); audio.scene(p.mail && post.waits ? null : 'home'); if (p.mail && post.waits) audio.soon('home', false); /* no music, but what the small fox needs is made now */ audio.loop('clock', 0.55); audio.loop('snow', 0.7); /* somebody sits there: only the clock, and the snow */
    if (!p.mail || !post.waits) this.evening();
  }
  /** With more lights than last time he comes down again. Never while a letter waits: one visitor at a time. */
  private evening(): void { if (store.num('home.came') <= this.burning) { this.p.guest.come(); void this.visitor().then(() => { audio.scene('home', { fade: 4 } as never); }); } }

  /** He is down, and nothing else is going on: he comes to the house. (With more lights than last time he walks again, also on another evening: it is a better way now.) */
  private async visitor(): Promise<void> {
    const { ctx, p } = this, free = (): boolean => !this.busy && !this.zoomed && !ctx.app.input.holds('title'); await p.guest.there; await ctx.until(free); audio.scene(null, { fade: 2.6 } as never); audio.alone(); /* no branch lets go of its snow now */ audio.loop('snow', 0.4, 2.5); audio.loop('clock', 0.3, 2.5); await p.guest.home(); await ctx.wait(0.8); await ctx.until(free);
    this.busy++; await knock(ctx, { ear: (k) => { p.sleeper.ear = k; }, steam: (k) => { p.sill.steam.value[1] = k; } }); store.set('home.came', 1 + this.burning); await ctx.wait(4.5); audio.loop('snow', 0.7, 3); audio.loop('clock', 0.55, 3); this.busy--; // only the clock, and snow at the window
  }
  private get burning(): number { return p14.filter((i) => flames.burns(i)).length; }

  /** From the tree on the summit back over every lamp, through the snow and through the glass. */
  private keys: Key[] = [
    { t: 0, eye: [TOP[0] - 1.6, TOP[1] + 5.0, TOP[2] + 19], look: [TOP[0], TOP[1] + 5.1, TOP[2]], fov: 40 }, { t: 0.13, eye: [TOP[0] - 1.8, TOP[1] + 6.0, TOP[2] + 26], look: [TOP[0], TOP[1] + 5.0, TOP[2]], fov: 38 }, { t: 0.46, eye: [3.6, 12.0, -96], look: [6.4, 7.6, TOP[2]], fov: 33 },
    { t: 0.76, eye: [0.9, 6.6, -26], look: [2.8, 5.2, -110], fov: 29 }, { t: 0.88, eye: [0.2, 5.4, 1.0], look: [0.5, 4.1, -40], fov: 27 }, { t: 1, eye: [0, 2.95 + 20.29 * Math.sin(0.096), 20.29 * Math.cos(0.096)], look: [0, 2.95, 0], fov: 25 },
  ];
  private frame(k: number): Shot {
    const K = this.keys, n = K.length, s = this.shot; let i = 0; while (i < n - 2 && K[i + 1].t < k) i++; const a = K[i], b = K[i + 1], h = b.t - a.t, t = clamp((k - a.t) / h, 0, 1), m = (j: number, f: 'eye' | 'look', c: number): number => { const p = K[Math.max(0, j - 1)], q = K[Math.min(n - 1, j + 1)]; return (q[f][c] - p[f][c]) / (q.t - p.t || 1); }, t2 = t * t, t3 = t2 * t, A = 2 * t3 - 3 * t2 + 1, B = t3 - 2 * t2 + t, C = -2 * t3 + 3 * t2, E = t3 - t2;
    for (let c = 0; c < 3; c++) { s.eye[c] = A * a.eye[c] + B * h * m(i, 'eye', c) + C * b.eye[c] + E * h * m(i + 1, 'eye', c); s.look[c] = A * a.look[c] + B * h * m(i, 'look', c) + C * b.look[c] + E * h * m(i + 1, 'look', c); } s.fov = lerp(a.fov, b.fov, t); return s as unknown as Shot;
  }
  private async back(): Promise<void> {
    const { ctx } = this; if (calm()) { ctx.cam.cut('main'); audio.hush(0.36, 1, 1); audio.loop('wind', 0, 1); audio.loop('snow', 0.55, 1); audio.loop('clock', 0.5, 1); await ctx.wait(1); return; }
    this.p.deep.mesh.visible = true; await ctx.wait(1.4); ctx.after(3.6, () => { audio.loop('wind', 0, 3); audio.loop('fire', 0, 1); }); ctx.after(7.6, () => { audio.hush(0.36, 2, 1); }); ctx.after(5.4, () => { audio.loop('snow', 0.55, 2.5); audio.loop('clock', 0.5, 2.5); });
    await ctx.tween(8.2, (k) => { ctx.cam.cut(this.frame(k)); }, ease.inOut); ctx.cam.cut('main'); await ctx.tween(1.2, (k) => { this.p.deep.amount = 1 - k; }); this.p.deep.mesh.visible = false;
  }
  /** It comes along the sill, turns three times on the loose end, and goes to sleep. Then two lines. */
  private async lies(): Promise<void> {
    const { ctx, p } = this, { fox } = p; await this.bed([9.6, 0.02, 0.9]); await ctx.wait(1.9);
    await this.over.narrate(str('end.1'), 3); await ctx.wait(3); await this.over.narrate(str('end.2'), 3.4); await ctx.wait(2.6); void fox;
  }
  private async bed(from: V3): Promise<void> {
    const { ctx, p } = this, { fox, sleeper } = p; fox.visible = true; fox.place(from, -Math.PI / 2); fox.settle('stand'); fox.cutNow = true; fox.speed = 4.6; await fox.walkTo([BED[0] + 0.5, 0.02, BED[2] + 0.12], { near: 0.1 }); audio.sfx('foxstep', { gain: 0.4 });
    for (let i = 0; i < 3; i++) { audio.sfx('foxstep', { gain: 0.3, pitch: -i }); const y0 = fox.yaw; await ctx.tween(0.52 + i * 0.07, (k) => { fox.yaw = y0 - k * Math.PI * 2; const a = fox.yaw; fox.pos.x = BED[0] + 0.25 + Math.sin(a) * 0.34; fox.pos.z = BED[2] + 0.1 + Math.cos(a) * 0.22; }, ease.linear); }
    fox.settle('lie'); await ctx.wait(0.16); fox.visible = false; sleeper.eye = false; sleeper.visible = true; audio.sfx('snowfall', { gain: 0.35 }); await ctx.tween(0.55, (k) => sleeper.squash(1 + 0.16 * Math.cos(k * 9) * (1 - k) * (k < 0.02 ? 1.6 : 1) - 0.10 * (1 - k)), ease.linear); sleeper.squash(1);
  }

  // ───────────────────────────────────────── the credits, written into the night
  private async credits(): Promise<void> {
    const { ctx, p } = this, g = gift(), you = g.kana ?? g.name ?? 'アナタ', all: (readonly [string, string, number])[] = PEOPLE.map((id) => { const [n, ...t] = str(id, { name: you } as never).split(' — '); return [n, t.join(' — '), 3.0] as const; }); this.now = 'credits'; audio.scene('letter'); if (flames.all) audio.mood('guest'); /* every lantern burns: he whistles it along, far away, and nearer */ audio.hush(1, 3);
   
    all.push(['', str('cred.told', { from: g.from ?? g.fromKana ?? str('cred.someone') } as never), 4.4], ['', str('cred.kanjivg'), 3.2], ['', str('cred.tech', { fonts: FONT_CREDIT } as never), 3.2], ['', str('cred.rest'), 3.6]);
    await ctx.wait(1.2); for (let i = 0; i < all.length; i++) {
      const [n, t, s] = all[i]; this.line = i; this.write_(n, t, i === PEOPLE.length); const j = p.far.lamps.length - 1 - Math.round((i / (all.length - 1)) * (p.far.lamps.length - 1)); void ctx.tween(1.8, (k) => p.far.lamp(j, 1 + 0.9 * Math.sin(k * Math.PI)));
      await Promise.race([ctx.wait(s + 0.5), new Promise<void>((r) => { this.next = () => { p.guest.hurry(); r(); }; })]); this.next = null; this.write_(null); await ctx.wait(0.22);
    }
    this.line = null; await ctx.wait(1.5);
  }
  /** One line in the dark sky beside the summit: a name in its own script, and what became of it. */
  private write_(name: string | null, text = '', big = false): void {
    const { ctx } = this; if (this.cred) { const e = this.cred; this.cred = null; e.classList.remove('on'); ctx.app.script.after(0.7, () => e.remove()); } if (name === null) return;
    const W = ctx.app.width, H = ctx.app.height, a = this.px([-5.3, 6.6, -2.3]), b = this.px([-0.70, 3.6, -2.3]), narrow = W < H * 1.05 || W < 620, w = narrow ? W * 0.86 : b.x - a.x, x = narrow ? W * 0.07 : a.x, y = narrow ? H * 0.06 : a.y, unit = w / 4.6, n = [...name].length, size = Math.min(unit * 1.02, (w * 0.94) / Math.max(1, n));
    const e = el('div', `fin-cred${big ? ' big' : ''}`); e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;font-size:${Math.max(16, unit * 0.36)}px`; if (name) { const q = el('div', 'fin-cred-name'); q.append(inkWord(name.replace(/ /g, ''), size, { color: '#fff2d2', thirst: 0.35, seed: 5 + (this.line ?? 0) * 3 })); e.append(q); } e.append(el('div', 'fin-cred-text it', text)); ctx.app.ui.append(e); this.cred = e; ctx.app.script.after(0.04, () => e.classList.add('on'));
  }

  // ───────────────────────────────────────── the quiet screen: what answers a touch
  private spots(): void {
    const { ctx, p } = this, free = (): boolean => !this.busy && !this.zoomed && this.now !== 'window' && this.now !== 'credits', add = (h: Hot): void => { this.hot.push({ when: free, ...h }); };
    const { sleeper, far } = p; add({ id: 'mail', at: () => p.mail!.at, r: 0.95, when: () => free() && !!p.mail, near: (on) => { if (on) p.mail?.near(); }, use: () => this.read() }); add({ id: 'sheet', at: () => p.sheet.position, r: 1.15, when: () => free() && this.sheetHere, use: () => this.write() });
    add({ id: 'fox', at: () => [BED[0] - 0.2, 0.95, BED[2] + 0.6], r: 1.75, near: (on) => { if (on && sleeper.visible) { audio.sfx('ear', { gain: 0.3 }); void ctx.tween(0.5, (k) => { sleeper.lift = 0.05 * Math.sin(k * Math.PI); }); } }, use: () => this.fox() });
    CUPS.forEach((c, i) => add({ id: `cup:${i}`, at: () => [c.x, 1.45, c.z + 0.5], r: 0.86, use: () => this.cup(i) }));
    add({ id: 'candle', at: () => [CANDLE[0], 1.25, CANDLE[2]], r: 0.85, use: () => this.flame() }); add({ id: 'orange', at: () => p.sill.orange.position, r: 0.55, use: () => this.orange() });
    add({ id: 'envelope', at: () => [ENV.at[0] - 0.3, 1.35, ENV.at[2]], r: 1.15, use: () => this.note('re.envelope') }); add({ id: 'scarf', at: () => [-2.1, 0.50, 1.35], r: 0.75, use: () => this.note('re.scarf') }); add({ id: 'scarf2', at: () => [6.75, -0.45, 2.4], r: 0.7, use: () => this.note('re.scarf') });
    if (p.morning) add({ id: 'morning', at: () => p.morning!.at, r: 3.4, min: 24, near: (on) => { p.morning!.near = on; if (!on || !ctx.app.input.holds('title')) this.steams(on); }, use: () => this.breakfast() }); add({ id: 'tree', at: () => [TOP[0], TOP[1] + 5.6, TOP[2]], r: 5.2, min: 34, use: () => this.toTree() });
    const places = this.places(), order = places.map((_, i) => i).sort((a, b) => Number(lampOf(places[b].id) >= 0) - Number(lampOf(places[a].id) >= 0)); order.forEach((i) => { const q = places[i], j = this.lampOf(i, places.length); add({ id: `lamp:${q.id}`, at: () => far.lamps[j], r: 2.2, min: 17, near: (on) => { far.lamp(j, on ? 1.9 : 1); if (!on || !ctx.app.input.holds('title')) this.lampName(on ? i : null); }, use: () => this.go(i) }); });
  }
  private places(): readonly { id: string; title: string }[] { try { return game.places().filter((q) => q.id !== 'prologue' && q.id !== 'a4s4'); } catch { return []; } }
  /** Her way goes up: the first place is the lowest lamp. (Places without a lamp of their own share the nearest one.) */
  private lampOf(i: number, n: number): number { const m = this.p.far.lamps.length, own = lampOf(this.places()[i]?.id ?? ''); if (own >= 0) return own; return n <= 1 ? m - 1 : Math.round(m - 1 - (i / (n - 1)) * (m - 1)); }
  private lampName(i: number | null): void { if (i === null) { if (!this.busy) this.write_(null); return; } const q = this.places()[i]; if (!q) return; const d = placeDef(q.id); this.line = i; this.write_(d?.sign ?? '', q.title); this.line = null; }
  private async go(i: number): Promise<void> {
    if (this.lampPicked !== i) { this.lampPicked = i; this.p.far.lamp(this.lampOf(i, this.places().length), 1.9); this.lampName(i); audio.sfx('light', { gain: 0.5 }); this.ctx.after(4, () => { if (this.lampPicked === i) { this.lampPicked = -1; if (this.hover?.id !== `lamp:${this.places()[i]?.id}`) { this.p.far.lamp(this.lampOf(i, this.places().length), 1); this.write_(null); } } }); return; }
    this.busy++; this.write_(null); audio.sfx('light'); await game.visit(this.places()[i].id);
  }
  private steams(on: boolean): void { this.write_(on ? placeDef(MORNING() ?? '')?.sign ?? '茶' : null, on ? str('cover.breakfast') : ''); }
  /** The first touch says what it is, the second one goes there. */
  private async breakfast(): Promise<void> {
    const id = MORNING(); if (!id) return; if (this.ctx.time - this.asked > 5) { this.asked = this.ctx.time; const t = this.asked; this.p.morning!.near = true; this.steams(true); audio.sfx('light', { gain: 0.5 }); this.ctx.after(4.6, () => { if (this.asked !== t || this.hover?.id === 'morning') return; this.p.morning!.near = false; if (!this.busy) this.write_(null); }); return; }
    this.busy++; this.write_(null); audio.sfx('light'); await game.visit(id);
  }
  private asked = -9;
  private async note(id: StrId): Promise<void> { audio.sfx('leaf', { gain: 0.4 }); if (hasStr(id)) await this.over.narrate(str(id)); }
  private async cup(i: number): Promise<void> {
    const { ctx, p } = this, s = p.sill.steam.value; audio.sfx('breathe', { gain: 0.35, pitch: i * -2 }); void ctx.tween(3.4, (k) => { s[i] = 1 + 1.6 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) * (1 - smoothstep(0.35, 1, k)); }, ease.linear);
    if (i === 1 && p.sleeper.visible) { await ctx.wait(0.5); p.sleeper.eye = true; audio.sfx('ear', { gain: 0.4 }); await ctx.wait(1.5); p.sleeper.eye = false; } // the other one is his
  }
  private lit = true;
  private async flame(): Promise<void> {
    const { ctx, p } = this; this.lit = !this.lit; const a = candle.value, on = this.lit; audio.sfx(on ? 'light' : 'snuff', { gain: 0.7 }); if (!on) fx.smoke([CANDLE[0] + 0.03, 1.72, CANDLE[2]], { size: 1.6, quiet: true } as never); p.sill.flame.visible = on; ctx.reveal.set(FLAME_CH, on ? 1 : 0); await ctx.tween(on ? 0.7 : 0.45, (k) => { candle.value = lerp(a, on ? 1 : 0, k); });
  }
  private async orange(): Promise<void> { const { ctx, p } = this, m = p.sill.orange, x = ORANGE[0]; audio.sfx('roll', { gain: 0.4 }); await ctx.tween(1.5, (k) => { const q = Math.sin(k * Math.PI * 2) * (1 - k) * 0.42; m.position.x = x + q; m.rotation.z = -q / 0.44; }, ease.linear); m.position.x = x; m.rotation.z = 0; }

  /** It opens an eye, and there is a line on its back. Twice: it wants to be read again. */
  private async fox(): Promise<void> {
    const { ctx, p } = this, { sleeper, ink } = p; if (!sleeper.visible) return; if (ctx.time - this.foxAt < 7 && this.foxTaps > 0) { this.busy++; audio.sfx('unfold'); this.write_(null); last.d.again = true; last.words = 0; last.phase = 'envelope'; sleeper.eye = true; await ctx.tween(0.5, (k) => { sleeper.lift = 0.14 * Math.sin(k * Math.PI); }); await ctx.go('a4s4-letter'); return; }
    this.foxAt = ctx.time; this.foxTaps++; const L = ink.layout.lines, i = (this.foxTaps * 5 + 1) % L.length, l = L[i]; sleeper.eye = true; audio.sfx('fox', { gain: 0.35 }); void ctx.tween(0.6, (k) => { sleeper.lift = 0.07 * Math.sin(k * Math.PI); }); this.line = i; this.write_(ink.layout.words.slice(l.first, l.first + l.count).map((w) => w.text).join(''), l.english); this.line = null; const n = this.foxTaps; await ctx.wait(3.4); if (n === this.foxTaps) { sleeper.eye = false; await ctx.wait(2.6); if (n === this.foxTaps && !this.busy) this.write_(null); }
  }

  /** The tree from close by: every word she has found. */
  private async toTree(): Promise<void> { this.zoomed = true; this.now = 'tree'; audio.sfx('leaves', { gain: 0.4 }); await this.zoom(1); }
  private async zoom(to: 0 | 1): Promise<void> {
    const { ctx } = this, s = this.shot, a = ctx.cam.cam.fov, b = to ? 4.9 : 25, E: V3 = [0, 2.95 + 20.29 * Math.sin(0.096), 20.29 * Math.cos(0.096)], f0: V3 = [0, 2.95, 0], f1: V3 = [TOP[0], TOP[1] + 5.9, TOP[2]], d0 = this.dir(E, f0), d1 = this.dir(E, f1), [p, q] = to ? [d0, d1] : [d1, d0];
    const set = (k: number): void => { s.eye = [...E]; s.fov = Math.exp(lerp(Math.log(a), Math.log(b), k)); const w = to ? 1 - Math.pow(1 - k, 1.6) : Math.pow(k, 1.6), D = lerp(to ? 20 : 188, to ? 188 : 20, k); for (let c = 0; c < 3; c++) s.look[c] = E[c] + lerp(p[c], q[c], w) * D; s.parallax = 0; ctx.cam.cut(s as unknown as Shot); };
    if (calm()) set(1); else await ctx.tween(2.2, set, ease.inOut); if (!to) { ctx.cam.cut('main'); this.zoomed = false; this.now = 'quiet'; this.over.card(null); this.leafPicked = -1; }
  }
  private dir(a: V3, b: V3): V3 { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return [d[0] / l, d[1] / l, d[2] / l]; }
  /** The word under the pointer. */
  private leaf(x: number, y: number): number { const { tree } = this.p; let best = -1, d = 34 * 34; for (let i = 0; i < tree.count; i++) { tree.leafAt(i, this.v); this.ctx.cam.project(this.v.x, this.v.y, this.v.z, this.o); const q = (this.o.x - x) ** 2 + (this.o.y - y) ** 2; if (q < d) { d = q; best = i; } } return best; }
  private card(i: number): void {
    if (i === this.leafPicked) return; this.leafPicked = i; if (i < 0) { this.over.card(null); return; } const { tree, words } = this.p, w = words[i]; if (!w) return; const d = WORDS.find((q) => (q.kanji ?? q.kana) === w.text) ?? WORDS.find((q) => q.kana === w.text); tree.leafAt(i, this.v); this.ctx.cam.project(this.v.x, this.v.y, this.v.z, this.o); audio.sfx('hover', { gain: 0.4 });
    this.over.card({ at: { x: this.o.x + 26, y: this.o.y }, base: w.text, kana: d?.kana ?? w.text, romaji: d?.romaji ?? '', meaning: w.meaning || d?.meaning || '', ...(d?.kanji && d.kanji === w.text ? { ruby: [[d.kanji, d.kana]] } : {}) } as never);
  }

  // ───────────────────────────────────────── a letter likes an answer
  /** The fox wakes up, goes off, and comes back pushing a blank sheet and the brush. */
  private async bring(): Promise<void> {
    const { ctx, p } = this, { fox, sleeper, sheet } = p; this.busy++; this.now = 'fetch';
    sleeper.eye = true; audio.sfx('ear'); await ctx.wait(0.9); sleeper.visible = false; sleeper.eye = false; fox.visible = true; fox.place([BED[0], 0.02, BED[2]], 0.6); fox.settle('stand'); fox.cutNow = true; await fox.play('shake'); fox.speed = 5.2; await fox.walkTo([9.8, 0.02, 0.8]); await ctx.wait(1.3);
    sheet.visible = true; sheet.rotation.y = 0.05; const off = ctx.onUpdate(() => { sheet.position.set(fox.pos.x - 2.5, SHEET[1], lerp(SHEET[2], 0.9, 0.2)); }); fox.place([11.4, 0.02, 1.15], -Math.PI / 2); fox.speed = 3.4; audio.sfx('scrape', { gain: 0.35 }); await fox.walkTo([SHEET[0] + 2.5, 0.02, 1.15], { near: 0.05 }); off(); void fox.play('push'); const x0 = sheet.position.x, z0 = sheet.position.z; await ctx.tween(0.4, (k) => { sheet.position.x = lerp(x0, SHEET[0], k); sheet.position.z = lerp(z0, SHEET[2], k); sheet.rotation.y = 0.05 - 0.11 * k; }, ease.out);
    fox.lookAt([0, 6, 20]); void fox.play('tilt'); this.sheetHere = true; await this.over.narrate(str('after.1'), 4); await ctx.wait(0.6); fox.lookAt(null); await this.bed([fox.pos.x, 0.02, fox.pos.z]); this.busy--; this.now = 'sheet';
  }
  /** Somebody has answered. It unfolds, she reads, it folds itself up again. */
  private async read(): Promise<void> {
    const { ctx, p } = this, m = p.mail; if (!m || this.busy) return; this.busy++; const first = !post.read, new_ = post.waits, was = this.now; this.now = 'mail'; this.write_(null); audio.scene(null, { fade: 2 }); audio.alone(); /* no branch lets go of its snow while she reads */
    const reply = replyTo(post.d.said, names(), { more: post.more, before: post.before }), { at, w } = m.lying; await m.unfold(); const a = this.px([at[0] - w / 2, at[1], at[2]]), b = this.px([at[0] + w / 2, at[1], at[2]]), sheet = new ReplySheet(ctx, post.d.sheet, reply), done = sheet.open({ from: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: b.x - a.x }, read: () => post.open(reply.from) }); ctx.after(0.12, () => m.lifted());
    await done; await m.fold(); if (new_ && !post.waits) { const lies = m.rest(reply.from === 'two'); await ctx.wait(0.8); await Promise.all([lies, first ? this.over.narrate(str('post.back'), 3) : null]); }
    audio.scene('home', { fade: 5 }); this.now = was; this.busy--; if (new_ && !post.waits) ctx.after(6, () => this.evening());
  }
  /** The brush. */
  private async write(): Promise<void> {
    if (this.busy) return; if (this.p.mail && post.waits) await this.read(); /* one reads before one writes again */ const { ctx, p } = this; this.busy++; const was = this.now; this.now = 'write'; this.write_(null); this.answerSheet ??= new AnswerSheet(ctx, forAnswer(p.words)); const s = await this.answerSheet.open(); this.now = was === 'sheet' ? 'sheet' : 'quiet'; if (s && s.length) { post.sent(this.answerSheet.said, s); await this.sent(s); } this.busy--;
  }
  /** The sheet sneezes, folds itself into a second, smaller fox, and trots off along the sill towards whoever is sitting next to her. */
  private async sent(strokes: number[][]): Promise<void> {
    const { ctx, p } = this; this.now = 'sent'; last.d.answered = true; last.touch(); const { sheet, sleeper } = p; if (p.mail) { void p.mail.leave(); p.mail = null; await ctx.wait(1.3); } /* yesterday's gets up and goes ahead */ sheet.visible = true; sheet.position.set(...SHEET); sheet.rotation.y = -0.06; this.sheetHere = false;
    const { page, kit } = smallFox(ctx, strokes, [SHEET[0], 0.02, SHEET[2]]);
    await ctx.wait(0.5); sheet.visible = false; page.visible = true; await ctx.wait(1.4); audio.sfx('ear'); await ctx.tween(0.4, (k) => { page.open = 5 - 0.18 * Math.sin(k * Math.PI); }); await ctx.wait(0.45); audio.cue('refold'); await page.fold(true); page.visible = false; kit.visible = true; kit.settle('sit'); kit.cutNow = true; await ctx.wait(0.35); audio.sfx('sneeze', { pitch: 4 }); void kit.play('sneeze'); sleeper.eye = true; await ctx.wait(1.5);
    kit.lookAt([0, 6, 20]); void kit.play('nod'); await ctx.wait(1.3); kit.lookAt(null); kit.settle('stand'); kit.speed = 3.6; void this.over.narrate(str('after.done'), 3.4); await kit.walkTo([-10.2, 0.02, 1.75]); kit.visible = false; sleeper.eye = false; this.now = 'quiet';
    await ctx.wait(2.2); audio.sfx('light', { gain: 0.35, pitch: -3 }); void ctx.tween(2.6, (k) => { this.reads.power = k; }, ease.soft); // far away a window grows bright, and stays so. Nobody says anything about it
  }

  // ───────────────────────────────────────── the pointer
  private listen(): void {
    const { ctx } = this, cv = ctx.app.canvas, on = (k: 'pointermove' | 'pointerdown', f: (e: PointerEvent) => void): void => { cv.addEventListener(k, f, { passive: true }); ctx.own({ dispose: () => cv.removeEventListener(k, f) }); };
    on('pointermove', (e) => { this.x = e.clientX; this.y = e.clientY; this.moved = true; });
    on('pointerdown', (e) => { if (e.button > 0) return; this.x = e.clientX; this.y = e.clientY; this.moved = true; this.press(this.x, this.y); });
    const back = onKeys((e) => { if (e.code !== 'Escape' || !this.zoomed) return false; void this.zoom(0); return true; }), keys = (e: KeyboardEvent): void => { if (/^(Space|Enter|NumpadEnter|KeyE|ArrowRight)$/.test(e.code) && !e.repeat && this.next) this.next(); }; window.addEventListener('keydown', keys); ctx.own({ dispose: () => { back(); window.removeEventListener('keydown', keys); cv.classList.remove('fin-touch'); this.write_(null); } });
    ctx.onUpdate(() => { if (!this.moved) return; this.moved = false; if (this.zoomed) { this.card(this.leaf(this.x, this.y)); cv.classList.add('fin-touch'); return; } const h = this.pick(this.x, this.y); if (h !== this.hover) { this.hover?.near?.(false); this.hover = h; h?.near?.(true); } cv.classList.toggle('fin-touch', !!h || !!this.next); });
  }
  private pick(x: number, y: number): Hot | null {
    let best: Hot | null = null, d = 1; const c = this.ctx.cam; for (const h of this.hot) { if (h.when && !h.when()) continue; const p = h.at(), v = 'x' in p, X = v ? p.x : p[0], Y = v ? p.y : p[1], Z = v ? p.z : p[2]; c.project(X, Y, Z, this.o); const x0 = this.o.x, y0 = this.o.y; c.project(X + c.right.x * h.r, Y + c.right.y * h.r, Z + c.right.z * h.r, this.o); const r = Math.max(h.min ?? 24, Math.hypot(this.o.x - x0, this.o.y - y0)), q = Math.hypot(x - x0, y - y0) / r; if (q < d) { d = q; best = h; } } return best;
  }
  private press(x: number, y: number): void {
    if (this.next) { this.next(); return; } if (this.now === 'window' || this.busy) return;
    const title = this.ctx.app.input.holds('title'); if (title) bus.emit('cover:look');
    if (this.zoomed) { const i = this.leaf(x, y); if (i >= 0 && i !== this.leafPicked) this.card(i); else void this.zoom(0); return; }
    const h = this.pick(x, y); if (h) { void h.use(); return; } if (!title && (this.now === 'quiet' || this.now === 'sheet')) this.title();
  }
  /** The night sky brings the title, and the few things that can be chosen. */
  private title(): void { if (this.ctx.app.input.locked && document.querySelector?.('.cover')) return; this.write_(null); bus.emit('cover:wanted'); }
}

/** The blank sheet, with the brush lying across it. */
function blank(ctx: SceneCtx): Mesh {
  const g = ctx.geo(141), on = { word: CH_ALWAYS } as const, w = SHEET_W / 2, h = SHEET_W / SHEET_RATIO / 2; g.plate([[-w, -h], [w, -h], [w, h], [-w, h]], 0.03, { color: '#fbf6ea', kind: 'paper', bevel: 0.008, ...on }).jitter(0.01).rotX(-Math.PI / 2);
  g.tube([[0.62, 0.075, 0.52], [0.86, 0.08, -0.02], [1.08, 0.085, -0.52]], (t) => 0.050 - 0.012 * t, { sides: 8, color: '#8a4a30', kind: 'wood', ...on }); g.lathe([[0, 0], [0.055, 0.02], [0.066, 0.10], [0.040, 0.22], [0, 0.34]], { sides: 9, color: '#2a2226', kind: 'cloth', ...on }).rotX(Math.PI / 2).rotY(-0.42).move(0.60, 0.075, 0.56);
  const m = ctx.prop(g, { material: ctx.own(worldMaterial({ uniforms: { uCandle: candle }, head: ROOM_HEAD, frag: ROOM })) }); m.position.set(...SHEET); m.visible = false; return m;
}

const live = new WeakMap<SceneCtx, Home>();
export default defineScene({
  id: 'a4s4-home', base: 'manual',
  mood: { ...MOODS.snowNight, snow: 0, snowfall: 0, disc: 0, fogNear: 90, fogFar: 420, mist: 0, wind: 0.12, sunYaw: -62, sunPitch: 27, margin: 9 },
  shots: {
    // the eye never moves: in a window of another shape there is more wall around it, and the mountain stays behind the glass where it belongs
    main: { eye: [0, 4.895, 20.196], look: [0, 2.95, 0], fov: 25, parallax: 0.25 },
    near: { eye: [-0.2, 3.884, 13.79], look: [-0.2, 1.7, 0], fov: 25, parallax: 0.25 },
    fox: { eye: [3.7, 2.688, 8.34], look: [3.7, 1.0, 0.4], fov: 25, parallax: 0.2 },
    tree: { eye: [0, 4.89, 20.2], look: [TOP[0], TOP[1] + 5.9, TOP[2]], fov: 4.9, parallax: 0 },
  },
  spawns: { sill: { at: [0, -60, 0] } },
  async build(ctx) {
    jump('a4s4-home'); if (!store.get('her.fox')) store.set('her.fox', true); ctx.reveal.set(0, 1); ctx.reveal.set(CH.fox, 1);
    await unfolded(ctx); const far = await farVillage(ctx, (i) => LAMP_CH + i); await ctx.breathe();
    const tree = new Night(ctx, { only: true, at: [TOP[0], TOP[1] + 7.1 * TREE - 0.4, TOP[2] + 1.5], size: TREE, capacity: 180 }), words = herWords(178);
    await tree.warm(words.map((w) => w.text), () => ctx.breathe()); for (const w of words) tree.rise(w.text, [0, 0, 0], -1000, 1); tree.set({ tree: 1, feast: 1, light: 0.8 });
    new Snow(ctx, { from: [-22, -4, -46], to: [22, 14, -4.5], n: 340, size: 0.10 }); const deep = new Snow(ctx, { from: [-26, -8, -168], to: [36, 26, -46], n: 300, size: 0.17 }); deep.mesh.visible = false;
    const g = gift(), room = await sill(ctx, toHer(g).glyphs.map((q) => q.char)); await ctx.breathe();
    const page = new LetterInk(layoutLetter(g)); await page.paint(() => ctx.breathe()); ctx.own(page);
    const sleeper = new Sleeper(ctx, page).place(BED, 0.06, 1.0), fox = ctx.actor(new Fox(), [BED[0], -40, 0], 0).letter(page.uniforms.tPage.value); underLamp(fox.body.mesh.material as RawShaderMaterial); fox.scale = BIG; fox.nav = null; fox.ink = 1; fox.visible = false;
    live.set(ctx, new Home(ctx, { deep, far, guest: new Guest(ctx, far), tree, words, sill: room, ink: page, sleeper, fox, sheet: blank(ctx), mail: post.back && last.phase !== 'window' ? new Mail(ctx, post.d.sheet, !post.waits) : null, morning: MORNING() && last.phase !== 'window' ? new Morning(ctx, far) : null })); ctx.expose('__home', live.get(ctx));
  },
  async start(ctx) { await live.get(ctx)!.run(); },
});
export type { Vector3 };
