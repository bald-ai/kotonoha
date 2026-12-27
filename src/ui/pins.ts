/**
 * Pins: pieces of the page that hang on a point of the world. Placed once per frame in app.late, written only when they moved,
 * never reading layout (sizes come from a ResizeObserver) and, where the browser can, without building strings.
 */
import type { Anchor } from '../game/ports';
import type { Boxes } from '../game/onscreen';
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
  /** A label: it looks for room of its own (settle). How big the thing is that it belongs to, in metres around the anchor. */
  about?: number;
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
  place(s: Stage, rem: number, all: Pins, i: number): void {
    const a = this.at, moving = 'pos' in a, p = moving ? (a.pos as Pos) : null;
    const seen = p ? s.cam.project(p.x, p.y + ((a as { lift?: number }).lift ?? 0), p.z, out) : s.cam.project((a as readonly number[])[0], (a as readonly number[])[1], (a as readonly number[])[2], out);
    if (seen === this.hidden) { this.hidden = !seen; this.el.style.visibility = seen ? '' : 'hidden'; }
    if (!seen) return;
    const o = this.o, k = o.keep === false ? -1e6 : (o.keep ?? 1.2) * rem;
    if (o.leave !== undefined) { const m = o.leave * rem, gone = out.x < -m || out.x > s.width + m || out.y < -m || out.y > s.height + m; if (gone !== this.away) { this.away = gone; this.el.classList.toggle('away', gone); } }
    if (o.about !== undefined) { this.settle(s, rem, all, o.about * s.cam.pixelsPerMetre(moving ? p!.x : (a as readonly number[])[0], moving ? p!.y : (a as readonly number[])[1], moving ? p!.z : (a as readonly number[])[2]), k); return; }
    let x = out.x + (o.dx ?? 0) * rem - this.w * (o.ax ?? 0.5), y = out.y + (o.dy ?? 0) * rem - this.h * (o.ay ?? 1);
    if (o.keep !== false) {
      const w = this.w, h = this.h, foot = s.height - Math.max(k, all.foot * rem) - h, head = Math.max(k, all.head * rem);
      x = Math.max(k, Math.min(s.width - w - k, x)); y = Math.max(head, Math.min(foot, y));
      if (all.marks) { // notebook and bag at the lower left, the rest mark at the upper right
        if (all.close) { if (x < 13.6 * rem && y < 5.4 * rem) y = 5.4 * rem; } else if (x < 11.6 * rem && y + h > s.height - 6.4 * rem) y = s.height - 6.4 * rem - h;
        if (x + w > s.width - 5.4 * rem && y < 5.2 * rem) y = 5.2 * rem;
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

  /** Which way it lies from its thing now (below, right, left, above; each in the middle or moved to one side), -1 = not yet. */
  private way = -1;
  /**
   * ONE rule for all labels in all places: below the thing, else beside it, above it last; and never on a sign, on her, on a face, on what somebody says or on the marks. In each
   * direction it goes as far from its thing as it must, and of all those spots it takes the nearest one. It stays on its side as long as that is any good.
   */
  private settle(s: Stage, rem: number, all: Pins, r: number, k: number): void {
    const w = this.w, h = this.h; if (!w) return; const B = all.boxes(s, rem, this), b = B.a, n = B.n, gap = 0.45 * rem, X = out.x, Y = out.y, R = Math.max(0.9 * rem, Math.min(6 * rem, r));
    const L = Math.max(k, 0), top = Math.max(L, all.head * rem), right = s.width - L - w, foot = s.height - Math.max(L, all.foot * rem) - h;
    let best = Infinity, bx = 0, by = 0, bw = -1, least = Infinity, lx = 0, ly = 0;
    for (let q = 0; q < 12; q++) {
      const d = q % 4, m = (q / 4) | 0, side = m === 1 ? 1 : m === 2 ? -1 : 0, up = d === 0 || d === 3; // (first all four ways straight, then moved to one side)
      let x = up ? X - w / 2 + side * (w / 2 + R) : d === 1 ? X + R + gap : X - R - gap - w, y = up ? (d === 0 ? Y + R + gap : Y - R - gap - h) : Y - h / 2 + side * (h / 2 + R);
      if (up) x = Math.max(L, Math.min(right, x)); else y = Math.max(top, Math.min(foot, y));
      const x0 = x, y0 = y; let ok = false;
      for (let t = 0; t < 40; t++) {
        if (x < L - 0.5 || x > right + 0.5 || y < top - 0.5 || y > foot + 0.5) break; let hit = false, to = 0;
        for (let j = 0; j < n; j++) { const c = j * 4; if (x >= b[c + 2] + gap || x + w <= b[c] - gap || y >= b[c + 3] + gap || y + h <= b[c + 1] - gap) continue; const v = d === 0 ? b[c + 3] : d === 1 ? b[c + 2] : d === 2 ? -b[c] : -b[c + 1]; if (!hit || v > to) to = v; hit = true; }
        if (!hit) { ok = true; break; }
        if (d === 0) y = to + gap + 0.01; else if (d === 1) x = to + gap + 0.01; else if (d === 2) x = -to - gap - w - 0.01; else y = -to - gap - h - 0.01;
      }
      if (ok) { const cost = Math.abs(x - x0) + Math.abs(y - y0) + (d === 0 ? 0 : d === 3 ? 5 : 2) * rem + (m ? 1.5 * rem : 0) + (Math.abs(x + w / 2 - X) + Math.abs(y + h / 2 - Y)) * 0.25 - (q === this.way ? 3 * rem : 0); if (cost < best) { best = cost; bx = x; by = y; bw = q; } }
      else if (bw < 0) { // nowhere to go this way: how much would it hide where it begins?
        const u = Math.max(L, Math.min(right, x0)), v = Math.max(top, Math.min(foot, y0)); let sum = 0; for (let j = 0; j < n; j++) { const c = j * 4; sum += Math.max(0, Math.min(u + w, b[c + 2]) - Math.max(u, b[c])) * Math.max(0, Math.min(v + h, b[c + 3]) - Math.max(v, b[c + 1])); } if (sum < least) { least = sum; lx = u; ly = v; }
      }
    }
    this.way = bw; this.move(bw < 0 ? lx : bx, bw < 0 ? ly : by);
  }
}

export class Pins {
  readonly list: Pin[] = [];
  /** How much of the lower edge is taken (narrator, fan, sentence strip), in rem: pins stay above it. */ foot = 0;
  /** The same for the upper edge: the narrator speaks up there while a question is open. */ head = 0;
  /** The three marks are on the picture. */ marks = false;
  /** A close view: they stand at the upper left. */ close = false;
  private readonly sizes: ResizeObserver | null;
  private rem = 16;
  constructor(private readonly stage: Stage, private readonly layer: HTMLElement) {
    this.sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((all) => { for (const e of all) { const p = this.list.find((q) => q.el === e.target); if (p) { const b = e.borderBoxSize?.[0]; p.w = b ? b.inlineSize : e.contentRect.width; p.h = b ? b.blockSize : e.contentRect.height; p.place(this.stage, this.rem, this, this.list.indexOf(p)); } } });
    stage.late.push(() => { this.asked = false; for (let i = 0; i < this.list.length; i++) this.list[i].place(this.stage, this.rem, this, i); });
    this.measure(); window.addEventListener('resize', () => this.measure());
  }
  /** What a label keeps off: signs, her, faces (set by index.ts), and everything else that lies on the picture. */
  eyes: ((to: Boxes) => void) | null = null;
  private readonly seen: Boxes = { a: new Float32Array(1000), n: 0, add(l, t, r, b) { if (this.n < 250) { const i = this.n++ * 4; this.a[i] = l; this.a[i + 1] = t; this.a[i + 2] = r; this.a[i + 3] = b; } } };
  private asked = false; private world = 0;
  boxes(s: Stage, rem: number, me: Pin): Boxes {
    const b = this.seen; if (!this.asked) { this.asked = true; b.n = 0; this.eyes?.(b); this.world = b.n; } b.n = this.world;
    let before = true; for (const p of this.list) { if (p === me) { before = false; continue; } if (!p.hidden && p.w && (before || p.o.about === undefined)) b.add(p.x, p.y, p.x + p.w, p.y + p.h); }
    if (this.marks) { if (this.close) b.add(0, 0, 13.6 * rem, 5.4 * rem); else b.add(0, s.height - 6.4 * rem, 11.6 * rem, s.height); b.add(s.width - 5.4 * rem, 0, s.width, 5.2 * rem); }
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
