/**
 * Pins: pieces of the page that hang on a point of the world. Placed once per frame in app.late, written only when they moved,
 * never reading layout (sizes come from a ResizeObserver) and, where the browser can, without building strings.
 */
import type { Anchor } from '../game/ports';
import { begin, Boxes, DOWN, found, hides, LEFT, RIGHT, spot, UP } from './room';
import type { Stage } from './desk';

export interface PinOptions {
  /** Where the anchor sits on the element: 0 = left / top edge, 1 = right / bottom edge. Default: bottom middle. */
  ax?: number; ay?: number;
  /** Extra distance in rem. */
  dx?: number; dy?: number;
  /** Stay inside the window by this many rem. Default 1.2. false: may leave it. */
  keep?: number | false;
  /** It is about something that one sees: when the picture moves on and its place is this many rem outside, it is gone, too, instead of sticking to the edge. */
  leave?: number;
  /** It looks for room of its own (room.ts). How big the thing is that it belongs to, in metres around the anchor. */
  about?: number;
  /** Where it likes to lie: below its thing (a label), or above it (a bubble). */
  likes?: 'below' | 'above';
  /** Who gives way to whom: what somebody says 3, a question 3, a word that has come back 2, a hint 1, the slip under the pointer 0. Among equals the older one stays. */
  rank?: number;
}
interface Pos { readonly x: number; readonly y: number; readonly z: number }
const out = { x: 0, y: 0 };
const TYPED = typeof CSSTranslate !== 'undefined' && typeof HTMLElement !== 'undefined' && 'attributeStyleMap' in HTMLElement.prototype;

export class Pin {
  w = 0; h = 0;
  /** Where it lies now. */ x = -1e9; y = -1e9;
  private readonly tx?: CSSUnitValue; private readonly ty?: CSSUnitValue; private readonly t?: CSSTransformValue;
  hidden = false; private away = false;
  constructor(readonly el: HTMLElement, public at: Anchor, readonly o: PinOptions) {
    if (TYPED) { this.tx = CSS.px(0); this.ty = CSS.px(0); this.t = new CSSTransformValue([new CSSTranslate(this.tx, this.ty)]); }
  }
  place(s: Stage, rem: number, all: Pins, i: number, dt = 0): void {
    const a = this.at, moving = 'pos' in a, p = moving ? (a.pos as Pos) : null;
    const seen = p ? s.cam.project(p.x, p.y + ((a as { lift?: number }).lift ?? 0), p.z, out) : s.cam.project((a as readonly number[])[0], (a as readonly number[])[1], (a as readonly number[])[2], out);
    if (seen === this.hidden) { this.hidden = !seen; this.el.style.visibility = seen ? '' : 'hidden'; }
    if (!seen) return;
    const o = this.o, k = o.keep === false ? -1e6 : (o.keep ?? 1.2) * rem;
    if (o.leave !== undefined) { const m = o.leave * rem, gone = out.x < -m || out.x > s.width + m || out.y < -m || out.y > s.height + m; if (gone !== this.away) { this.away = gone; this.el.classList.toggle('away', gone); } }
    if (o.about !== undefined) { this.settle(s, rem, all, o.about * s.cam.pixelsPerMetre(moving ? p!.x : (a as readonly number[])[0], moving ? p!.y : (a as readonly number[])[1], moving ? p!.z : (a as readonly number[])[2]), k, dt); return; }
    let x = out.x + (o.dx ?? 0) * rem - this.w * (o.ax ?? 0.5), y = out.y + (o.dy ?? 0) * rem - this.h * (o.ay ?? 1);
    if (o.keep !== false) {
      const w = this.w, h = this.h, foot = s.height - Math.max(k, all.foot * rem) - h, head = Math.max(k, all.head * rem);
      x = Math.max(k, Math.min(s.width - w - k, x)); y = Math.max(head, Math.min(foot, y));
      if (all.marks) { // notebook and bag at the lower left, the rest mark at the upper right
        if (all.ribbon.b && x < all.ribbon.r + 0.4 * rem && y < all.ribbon.b + 0.4 * rem) y = all.ribbon.b + 0.4 * rem;
        const tall = s.width < 40 * rem, away = tall ? 5.4 : all.close ? 20.8 : 8.6, deep = tall ? (all.close ? 20.3 : 8.6) : 5.2;
        if (!all.close && x < 11.6 * rem && y + h > s.height - 6.4 * rem) y = s.height - 6.4 * rem - h;
        if (x + w > s.width - away * rem && y < deep * rem) y = deep * rem;
      }
      for (let j = 0; j < i; j++) { // what was there first stays; the newer one goes above it, or below when there is no room
        const p = all.list[j]; if (p.hidden || !p.w || p.o.keep === false || p.o.about !== undefined || x >= p.x + p.w || x + w <= p.x || y >= p.y + p.h || y + h <= p.y) continue;
        const up = p.y - h - 0.35 * rem; y = up >= head ? up : p.y + p.h + 0.35 * rem;
      }
    }
    this.move(x, y);
  }
  private move(x: number, y: number): void {
    if (Math.abs(x - this.x) < 0.25 && Math.abs(y - this.y) < 0.25) return;
    this.x = x; this.y = y;
    if (this.t) { this.tx!.value = x; this.ty!.value = y; this.el.attributeStyleMap.set('transform', this.t); } else this.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }

  /** Which of its spots it has (room.ts), -1 = none yet; how it lies from its anchor, and how it should. */
  private way = -1; private readonly off = new Float64Array(4); private turn = 0;
  /**
   * Straight below its thing (or above, or beside it), or moved to one side, and as far away as it must. It stays on its side as long as that is any good, and where it has to move while it is
   * to be seen (she walks past), it glides.
   */
  private settle(s: Stage, rem: number, all: Pins, r: number, k: number, dt: number): void {
    const w = this.w, h = this.h, f = this.off, X = out.x, Y = out.y, L = Math.max(k, 0), T = Math.max(L, all.head * rem), D = s.height - Math.max(L, all.foot * rem); if (!w) return;
    if (!dt || this.way < 0 || !(this.turn++ & 3)) {
      const gap = 0.45 * rem, up = this.o.likes === 'above', R = Math.max((up ? 0.1 : 0.9) * rem, Math.min(6 * rem, r)), first = this.way < 0; begin(all.boxes(s, rem, this), w, h, gap, L, T, s.width - L, D);
      for (let q = 0; q < 12; q++) {
        const d = q & 3, m = q >> 2, side = m === 1 ? 1 : m === 2 ? -1 : 0, flat = d === DOWN || d === UP;
        const x = flat ? X - w / 2 + side * (w / 2 + R) : d === RIGHT ? X + R + gap : X - R - gap - w, y = flat ? (d === DOWN ? Y + R + gap : Y - R - gap - h) : Y - h / 2 + side * (h / 2 + R);
        spot(q, x, y, d, (d === (up ? UP : DOWN) ? 0 : flat ? 5 : 2) * rem + (m ? 1.5 * rem : 0) + (Math.abs(x + w / 2 - X) + Math.abs(y + h / 2 - Y)) * 0.25 - (q === this.way ? 3 * rem : 0));
      }
      this.way = found.way; f[2] = found.x - X; f[3] = found.y - Y; if (first) { f[0] = f[2]; f[1] = f[3]; }
    }
    const e = 1 - Math.exp(-11 * dt); f[0] = Math.abs(f[2] - f[0]) < 0.5 ? f[2] : f[0] + (f[2] - f[0]) * e; f[1] = Math.abs(f[3] - f[1]) < 0.5 ? f[3] : f[1] + (f[3] - f[1]) * e;
    this.move(Math.max(L, Math.min(s.width - L - w, X + f[0])), Math.max(T, Math.min(D - h, Y + f[1])));
  }
}

/**
 * A sheet that belongs to no thing: the narrator's, a hint. The style sheet says where it lies by itself (low, in the middle); when that is on her, on a sign or on a face, it lies more to the
 * left or right, or at the upper edge. Looked at when it comes, and again when she has stood under it for a second.
 */
export class Loose {
  l = 0; t = 0; w = 0; h = 0; private dx = 0; private dy = 0; private next = 0; private bad = 0; private way = -1; private was = 0;
  constructor(readonly el: HTMLElement, /** it stays where the style sheet has put it: the others make room for it */ readonly still = false) {}
  look(s: Stage, rem: number, all: Pins, dt: number): void {
    this.next -= dt; if (this.next > 0 && this.way >= 0) return; this.next = 0.25;
    const r = this.el.getBoundingClientRect(); if (!r.width) return; const now = this.way < 0 || this.still ? null : getComputedStyle(this.el).translate.split(' ').map(parseFloat), x = r.left - (now?.[0] || 0), y = r.top - (now?.[1] || 0); this.w = r.width; this.h = r.height;
    if (this.still) { this.way = 0; this.l = r.left; this.t = r.top; return; }
    const m = 1.2 * rem, w = this.w, h = this.h, high = Math.min(y, 1.5 * rem); begin(all.boxes(s, rem, this), w, h, 0.4 * rem, m, high, s.width - m, Math.max(y + h, s.height - m));
    this.l = x + this.dx; this.t = y + this.dy; this.bad = this.way >= 0 && hides(this.l, this.t) > 0.012 * w * h + 40 ? this.bad + 0.25 : 0; const moved = Math.abs(y - this.was) > rem; this.was = y; if (this.way >= 0 && this.bad < 1 && !moved) return; // (moved: a question has opened, and the style sheet has put it elsewhere)
    // (as if it stood in the very middle: whoever slides a little stays near it)
    spot(0, x, y, RIGHT, 0); spot(1, x, y, LEFT, 0); spot(2, x, high, RIGHT, 5 * rem); spot(3, x, high, LEFT, 5 * rem); this.bad = 0;
    const first = this.way < 0; this.way = found.way; const dx = Math.round(found.x - x), dy = Math.round(found.y - y); if (dx === this.dx && dy === this.dy) return;
    this.dx = dx; this.dy = dy; this.l = x + dx; this.t = y + dy; if (!first) this.el.style.transitionProperty = 'opacity,transform,translate'; this.el.style.translate = `${dx}px ${dy}px`;
  }
}

export class Pins {
  readonly list: Pin[] = [];
  /** How much of the lower edge is taken (fan, sentence strip, spelling board), in rem: pins stay above it. */ foot = 0;
  /** The same for the upper edge. */ head = 0;
  /** The three marks are on the picture. */ marks = false;
  /** A close view: they stand at the upper right, beside the way out. */ close = false;
  /** The ribbon "what to do" (todo.ts) comes out of the left edge at the top: its right and lower edge in pixels, 0 = it is not there. */ readonly ribbon = { r: 0, b: 0 };
  private readonly sizes: ResizeObserver | null;
  private rem = 16;
  constructor(private readonly stage: Stage, private readonly layer: HTMLElement) {
    this.sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((all) => { for (const e of all) { const p = this.list.find((q) => q.el === e.target); if (p) { const b = e.borderBoxSize?.[0]; p.w = b ? b.inlineSize : e.contentRect.width; p.h = b ? b.blockSize : e.contentRect.height; p.place(this.stage, this.rem, this, this.list.indexOf(p)); } } });
    stage.late.push((dt) => { this.asked = false; for (let i = 0; i < this.list.length; i++) this.list[i].place(this.stage, this.rem, this, i, dt); for (let i = 0; i < this.papers.length; i++) this.papers[i].look(this.stage, this.rem, this, dt); });
    this.measure(); window.addEventListener('resize', () => this.measure());
  }
  /** What all paper keeps off: signs, her, faces (set by index.ts), and other paper. */
  eyes: ((to: Boxes) => void) | null = null;
  /** Does this word stand there in the world already, that close to this point (set by index.ts)? */
  stands: (text: string, at: Anchor) => boolean = () => false;
  /** Sheets that belong to no thing. */
  readonly papers: Loose[] = [];
  /** `still`: it stays where it is, the others make room. The function takes it off the list again. */
  loose(el: HTMLElement, still = false): () => void { const p = new Loose(el, still); this.papers.push(p); p.look(this.stage, this.rem, this, 0); return () => { const i = this.papers.indexOf(p); if (i >= 0) this.papers.splice(i, 1); }; }
  /** A photograph that lies there for a moment before it goes into the notebook: here at the left edge, else higher up, else further to the right, else at the other edge. */
  beside(w: number, h: number, x: number, y: number): [number, number] {
    const s = this.stage, m = 1.2 * this.rem, far = s.width - w - x; begin(this.boxes(s, this.rem, new Loose(this.layer)), w, h, 0.5 * this.rem, m, m, s.width - m, s.height - this.foot * this.rem - m);
    spot(0, x, y, UP, 0); spot(1, x, y, RIGHT, 3 * this.rem); spot(2, far, y, UP, 14 * this.rem); spot(3, x, m, RIGHT, 8 * this.rem); return [found.x, found.y];
  }
  private readonly seen = new Boxes(); private asked = false; private world = 0;
  boxes(s: Stage, rem: number, me: Pin | Loose): Boxes {
    const b = this.seen; if (!this.asked) { this.asked = true; b.n = 0; this.eyes?.(b); this.world = b.n; } b.n = this.world;
    const mine = me instanceof Loose ? 2.5 : (me.o.rank ?? 0); let before = true;
    for (const p of this.list) { if (p === me) { before = false; continue; } const q = p.o.rank ?? 3; if (!p.hidden && p.w && p.o.keep !== false && (q > mine || (q === mine && before))) b.add(p.x, p.y, p.x + p.w, p.y + p.h, 1); }
    before = true; for (const p of this.papers) { if (p === me) { before = false; continue; } if (p.w && (before || p.still || !(me instanceof Loose))) b.add(p.l, p.t, p.l + p.w, p.t + p.h, 1); }
    if (this.ribbon.b) b.add(0, 0, this.ribbon.r, this.ribbon.b, 1);
    if (this.marks) { // notebook and bag at the lower left, the rest mark at the upper right; in a close view all of them there, beside the way out (on a narrow screen one under the other)
      if (!this.close) b.add(0, s.height - 6.4 * rem, 11.6 * rem, s.height, 1); const tall = s.width < 40 * rem; b.add(s.width - (tall ? 5.4 : this.close ? 20.8 : 8.6) * rem, 0, s.width, (tall ? (this.close ? 20.3 : 8.6) : 5.2) * rem, 1);
    }
    return b;
  }
  private measure(): void { this.rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16; }
  add(el: HTMLElement, at: Anchor, o: PinOptions = {}): Pin {
    const p = new Pin(el, at, o); el.classList.add('pin');
    this.list.push(p); this.layer.append(el); this.sizes?.observe(el); p.place(this.stage, this.rem, this, this.list.length - 1);
    return p;
  }
  /** The element stays where it is (it may still be fading) but no longer follows. */
  free(p: Pin): void { const i = this.list.indexOf(p); if (i >= 0) this.list.splice(i, 1); this.sizes?.unobserve(p.el); }
  /** Where a point of the world is on the page right now, in CSS pixels. */
  where(at: Anchor, to: { x: number; y: number }): boolean {
    if ('pos' in at) return this.stage.cam.project(at.pos.x, at.pos.y + (at.lift ?? 0), at.pos.z, to);
    return this.stage.cam.project(at[0], at[1], at[2], to);
  }
}
