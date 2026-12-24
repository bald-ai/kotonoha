/**
 * The mountain page: the scroll (scroll.ts) with everything on it that answers. Used twice, in the open notebook and over the cover ("Places you know").
 *
 *   a window        a touch shows a slip: its name, a small print if she has kept one, what she learned there, and "Walk there"
 *   the courier     stands where she is, and walks along the red thread before the page closes
 *   just finished   a place that has got its words back since she last looked takes its colour before her eyes
 *
 * What it knows comes from game.map(); it never says anything about what lies ahead.
 */
import { keep } from '../../core/keep';
import { store } from '../../core/store';
import type { GamePort, MapPlace, MapView } from '../../game/ports';
import { hasStr, str } from '../../game/strings';
import { drawInk, inkGlyph } from '../brush';
import type { Desk } from '../desk';
import { button, el, leave, rem, sentences, svg, words } from '../dom';
import { inkLater } from '../later';
import { settings } from '../settings';
import { snaps } from '../snaps';
import { verticalForm } from '../../lang/kana';
import { gift } from '../gift';
import { handOut } from '../copy';
import { karel, knot, lamp, paintScroll, TALL, VH, VW, walker, WIDE, window1, type Layout, type Sign } from './scroll';

interface Memory { /** places that have taken their colour before her eyes */ seen: string[]; /** she has been told about lamps that were not there before */ told: boolean }
const memory0 = (): Memory => ({ seen: [], told: false }), memory = (): Memory => store.section('mountain', memory0);
/** One sign of a vignette in ink. */
export const sign: Sign = (g, c, x, y, z, color, down) => { const form = down ? verticalForm(c) : 'plain', bar = form === 'bar'; g.save(); if (form === 'small') g.translate(z * 0.13, z * -0.12); /* ャ ッ stand in the upper right of their cell */ g.translate(x, y); if (bar) { g.rotate(Math.PI / 2); g.scale(1, -1); } drawInk(g, c, -z / 2, -z / 2, z, { color, weight: 1.15, hairs: false, seed: 3 }); g.restore(); };
/** Whose mountain it is, once she has read the letter: from her own copy, or what the giver has typed. */
const owner = (game: GamePort): string => (game.climb() === 'done' ? gift().kana : '');
/** The last scroll, so that it lies there at once when she opens the notebook again and nothing has changed. */
let kept: { key: string; c: HTMLCanvasElement } | null = null;

/** What she points at is circled, as on a Japanese form: one turn of the brush round the window. */
const RING = 'M30 5C60 1 98 2 113 9C123 15 119 27 115 32C124 40 124 54 115 61C120 72 117 84 102 88C72 92 34 91 16 87C3 82 5 68 9 61C0 53 1 40 9 33C3 22 7 11 22 6';

export class Mountain {
  readonly root = el('div', 'mt');
  private readonly l: Layout; private readonly v: MapView; private readonly s: number; private readonly canvas = el('canvas', 'mt-pic'); private readonly me = el('canvas', 'mt-me');
  private card: HTMLElement | null = null; private going = false; private readonly spots = new Map<string, HTMLButtonElement>();
  /** `width`: how wide the picture is, in CSS pixels. `go`: she wants to walk there (null: back to where she was); called when the courier has arrived on the picture. */
  constructor(private readonly desk: Desk, private readonly game: GamePort, tall: boolean, readonly width: number, private readonly go: (id: string | null) => void) {
    const l = (this.l = tall ? TALL : WIDE), v = (this.v = game.map()), k = Math.min(2.5, Math.max(1, devicePixelRatio || 1)); this.s = (width / l.w) * k;
    const c = this.canvas; c.width = Math.round(l.w * this.s); c.height = Math.round(l.h * this.s); c.setAttribute('role', 'img'); c.setAttribute('aria-label', str('map.title'));
    this.root.style.width = `${width}px`; this.root.style.height = `${(width * l.h) / l.w}px`; this.root.append(c, this.me);
    const pct = (a: number, b: number): string => `${((a / b) * 100).toFixed(3)}%`;
    for (const p of v.places) { // in the order of the climb: that is the order of the keys, too
      const at = l.at[p.id]; if (!at) continue; const [x, y, z] = at, b = button(`mt-spot ${p.state}`, p.title, () => this.show(p), svg('0 0 124 92', `<path class="r2" d="${RING}"/><path d="${RING}"/>`, 'mt-ring stretch')); b.dataset.k = `place:${p.id}`; if (p.id === v.at) b.setAttribute('aria-current', 'location');
      b.style.left = pct(x, l.w); b.style.top = pct(y, l.h); b.style.width = pct(VW * 2 * z, l.w); b.style.height = pct(VH * 2 * z, l.h); this.root.append(b); this.spots.set(p.id, b);
      if (p.lamp === 'lit') { const [u, w] = knot(l, p.id), i = el('i', 'mt-breath'); i.style.left = pct(u, l.w); i.style.top = pct(w, l.h); i.style.animationDelay = `${-((this.spots.size * 1.37) % 6.8).toFixed(2)}s`; this.root.append(i); }
      if (p.state === 'dark') { const [u, w] = knot(l, p.id), i = el('i', 'mt-blink'); i.style.left = pct(u, l.w); i.style.top = pct(w, l.h); this.root.append(i); }
    }
    const tools = el('div', 'mt-tools'); this.root.append(tools);
    if (v.back) { const b = button('btn mt-home', str('map.back'), () => void this.walk(null), words(str('map.back'))); b.dataset.k = 'option:home'; tools.append(b); }
    const file = button('btn mt-keep', str('prt.keep'), () => { file.disabled = true; void this.save().then((ok) => { file.disabled = false; if (this.root.isConnected) this.say(str(ok ? 'prt.kept' : 'prt.nokeep')); }); }, words(str('prt.keep'))); file.dataset.k = 'option:keep'; tools.append(file);
    this.root.addEventListener('pointerdown', (e) => { if (this.card && !(e.target as Element).closest('.mt-card,.mt-spot')) this.hide(); });
    this.stand(v.at); void this.paint(); void this.news();
  }
  get slip(): boolean { return this.card !== null; }

  // ───────────────────────────────────────── the picture
  /** Places that are over and have not been seen in colour yet. */
  private fresh(): MapPlace[] { const m = memory().seen; return this.v.places.filter((p) => p.state === 'colour' && !m.includes(p.id) && this.l.at[p.id]); }
  private async paint(): Promise<void> {
    const { l, v, s, canvas: c } = this, new_ = this.fresh(), key = JSON.stringify([l.w, Math.round(s * 1000), v.places.map((p) => [p.id, p.state, p.lamp]), v.karel, owner(this.game)]), g = c.getContext('2d', { willReadFrequently: true }); if (!g) return;
    const all = (gg: CanvasRenderingContext2D, wait: ReadonlySet<string>): Generator<void> => this.whole(gg, l, s, wait);
    const whole = (): void => { for (const _ of all(g, new Set())) { /* at once: the graphics card has forgotten it */ } };
    if (kept?.key === key && kept.c.width === c.width && !new_.length) { g.drawImage(kept.c, 0, 0); keep(c, whole); this.root.classList.add('dry'); return; }
    const calm = settings.calm, wait = new Set(calm ? [] : new_.map((p) => p.id)); // a few pieces of the picture per frame
    for (const it = all(g, wait); ;) { const t = performance.now(); let end = false; while (!end && performance.now() - t < 12) end = !!it.next().done; if (end) break; await this.desk.wait(0); if (!this.root.isConnected) return; }
    for (const p of new_) memory().seen.push(p.id); if (new_.length) store.touch(); this.root.classList.add('dry');
    if (!calm && new_.length) await this.flood(g, new_); if (!this.root.isConnected) return;
    kept = { key, c: el('canvas') }; kept.c.width = c.width; kept.c.height = c.height; kept.c.getContext('2d', { willReadFrequently: true })?.drawImage(c, 0, 0); keep(c, whole);
  }
  /** The scroll, its lanterns, and Karel. */
  private *whole(g: CanvasRenderingContext2D, l: Layout, s: number, wait: ReadonlySet<string>): Generator<void> {
    const v = this.v, name = owner(this.game); yield* paintScroll(g, l, v, s, sign, { wait, ...(name ? { name } : {}) }); g.setTransform(s, 0, 0, s, 0, 0);
    for (const p of v.places) lamp(g, l, p.id, p.lamp); if (v.karel && l.at[v.karel]) { const [x, y] = knot(l, v.karel); karel(g, x - 17, y + 6, 1.05); }
  }
  /** The picture as a file, large enough for a wall: the one she sees, without the courier. */
  private async save(): Promise<boolean> {
    const l = this.l, c = el('canvas'), s = 2400 / Math.max(l.w, l.h); c.width = Math.round(l.w * s); c.height = Math.round(l.h * s); const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return false;
    for (const _ of this.whole(g, l, s, new Set())) await this.desk.wait(0); const b = await new Promise<Blob | null>((r) => { c.toBlob(r, 'image/jpeg', 0.92); }); c.width = c.height = 0; return b ? handOut('kotonoha-mountain.jpg', b, 'image/jpeg') : false;
  }
  /** One line of the page, for a while. */
  private say(text: string): void { this.root.querySelector('.mt-news')?.remove(); const p = el('p', 'mt-news paper t it', el('i', 'shade'), sentences(text)); this.root.append(p); this.desk.show(p); void this.desk.wait(6).then(() => { p.classList.remove('on'); leave(p, 'out', 600); }); }
  /** Colour runs into them, one after another along the thread. */
  private async flood(g: CanvasRenderingContext2D, all: readonly MapPlace[]): Promise<void> {
    const { l, s, desk: d } = this, gap = Math.min(0.42, 3.2 / all.length); await d.wait(0.35);
    await Promise.all(all.map(async (p, i) => {
      await d.wait(i * gap); if (!this.root.isConnected) return; const [x, y, z] = l.at[p.id], w = (VW + 16) * z, h = (VH + 18) * z, o = el('canvas'); o.width = Math.ceil(w * 2 * s); o.height = Math.ceil(h * 2 * s); const og = o.getContext('2d', { willReadFrequently: true }); if (!og) return;
      og.setTransform(s, 0, 0, s, (w - x) * s, (h - y) * s); window1(og, p, x, y, z, sign); d.sfx('inkdrop', { gain: 0.35, pitch: Math.min(12, i) });
      await d.stage.script.tween(0.85, (k) => { if (!this.root.isConnected) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.arc(x * s, y * s, Math.hypot(w, h) * s * k, 0, 7); g.clip(); g.drawImage(o, (x - w) * s, (y - h) * s); g.restore(); g.setTransform(s, 0, 0, s, 0, 0); lamp(g, l, p.id, p.lamp); });
    }));
  }
  /** Some lamps were not there when she last looked at the mountain: said once. */
  private async news(): Promise<void> {
    if (memory().told || !this.v.places.some((p) => p.state === 'dark')) return; memory().told = true; store.touch();
    await this.desk.wait(2.4); if (this.root.isConnected) this.say(str('map.new'));
  }

  // ───────────────────────────────────────── the courier on the picture
  private readonly pos: [number, number] = [0, 0];
  private stand(id: string | null): void {
    const c = this.me, z = 1.3, k = this.s, W = 64, H = 40; if (!id || !this.l.at[id]) { c.hidden = true; return; } c.hidden = false; c.width = Math.round(W * k); c.height = Math.round(H * k); c.style.width = `${(W / this.l.w) * 100}%`; c.style.height = `${(H / this.l.h) * 100}%`;
    const g = c.getContext('2d', { willReadFrequently: true }); if (g) { g.setTransform(k, 0, 0, k, 0, 0); walker(g, 27, 35, z); keep(c); } const [x, y] = knot(this.l, id); this.put(x + 27, y + 5);
  }
  private put(x: number, y: number): void { this.pos[0] = x; this.pos[1] = y; const k = this.width / this.l.w; this.me.style.transform = `translate(${((x - 27) * k).toFixed(1)}px,${((y - 35) * k).toFixed(1)}px)`; }
  /** She walks along the thread, and then the page may close. */
  private async walk(id: string | null): Promise<void> {
    if (this.going) return; this.going = true; this.hide(); this.root.classList.add('going'); const { l, v, desk: d } = this, to = id ?? v.home, way = v.places.filter((p) => l.at[p.id] && (p.state !== 'dark' || p.id === to)).map((p) => p.id), a = way.indexOf(v.at ?? ''), b = way.indexOf(to);
    if (!this.me.hidden && a >= 0 && b >= 0 && !settings.calm) {
      const step = Math.sign(b - a), n = Math.abs(b - a), sec = Math.max(0.07, Math.min(0.3, 1.5 / Math.max(1, n)));
      for (let i = a; i !== b && this.root.isConnected; i += step) { const p = knot(l, way[i]), q = knot(l, way[i + step]); d.sfx('step', { on: 'paper', gain: 0.5, pitch: 3 }); await d.stage.script.tween(sec, (k) => this.put(p[0] + (q[0] - p[0]) * k + 27, p[1] + (q[1] - p[1]) * k + 5 - Math.sin(k * Math.PI) * 9)); }
      await d.wait(0.12);
    }
    if (this.root.isConnected) this.go(id);
  }

  // ───────────────────────────────────────── the slip of a place
  hide(): boolean { const c = this.card; if (!c) return false; this.card = null; for (const b of this.spots.values()) b.classList.remove('now'); c.classList.remove('on'); leave(c, 'out', 260); return true; }
  private show(p: MapPlace): void {
    if (this.going) return; const again = this.spots.get(p.id)?.classList.contains('now'); this.hide(); if (again) return; const { l, v, desk: d } = this, [x, y, z] = l.at[p.id], here = p.id === v.at, px = rem();
    const c = (this.card = el('div', 'mt-card paper m', el('i', 'shade'))), head = el('div', 'mt-head', p.sign ? inkGlyph(p.sign, px * 2.5, { seed: 3 }) : null, el('h3', 'mt-name', words(p.title)));
    c.append(head); const pic = this.game.pictures().find((q) => q.id.startsWith(`${p.id}.`) || q.id === p.id), src = pic && snaps.get(pic.id); if (src) { const i = el('img', 'mt-photo'); i.src = src; i.alt = pic.caption; c.append(i); }
    const place = this.game.book().find((b) => b.act === p.act && b.title === p.title), known = [...new Set((place?.words ?? []).filter((w) => w.state === 'known').map((w) => w.glyph))].filter((w) => [...w].length < 3).slice(0, 7); if (known.length) c.append(el('div', 'mt-signs', ...known.map((w, i) => { const e = el('span'); for (const ch of w) e.append(inkLater(ch, px * 1.5, { seed: i + 2, color: '#6b6068' })); return e; })));
    const line = here ? 'map.here' : p.state === 'dark' ? 'map.dark' : p.state === 'ink' ? 'map.ink' : ''; if (line && hasStr(line)) c.append(el('p', 'mt-line it', sentences(str(line))));
    if (!here && v.may) { const b = button('btn', str('map.go'), () => void this.walk(v.back && v.home === p.id ? null : p.id), words(str('map.go'))); b.dataset.k = 'option:walk'; c.append(b); }
    this.root.append(c); this.spots.get(p.id)?.classList.add('now'); d.sfx('page', { gain: 0.5, pitch: 4 });
    // beside the window, on the side where there is room, and never outside the scroll
    const k = this.width / l.w, W = this.width, H = (W * l.h) / l.w, cw = c.offsetWidth, ch = c.offsetHeight, X = x * k, Y = y * k, side = X + VW * z * k + 10 + cw < W ? X + VW * z * k + 10 : X - VW * z * k - 10 - cw > 0 ? X - VW * z * k - 10 - cw : Math.max(4, Math.min(W - cw - 4, X - cw / 2)), over = side < X && side + cw > X - VW * z * k && side < X + VW * z * k;
    c.style.left = `${Math.round(side)}px`; c.style.top = `${Math.round(over ? (Y > H / 2 ? Math.max(4, Y - VH * z * k - ch - 8) : Math.min(H - ch - 4, Y + VH * z * k + 8)) : Math.max(4, Math.min(H - ch - 4, Y - ch / 2)))}px`; d.show(c);
    if (document.activeElement === this.spots.get(p.id)) c.querySelector('button')?.focus({ preventScroll: true });
  }
}
