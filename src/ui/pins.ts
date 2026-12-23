/**
 * Pins: pieces of the page that hang on a point of the world. Placed once per frame in app.late, written only when they moved,
 * never reading layout (sizes come from a ResizeObserver) and, where the browser can, without building strings.
 */
import type { Anchor } from '../game/ports';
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
    let x = out.x + (o.dx ?? 0) * rem - this.w * (o.ax ?? 0.5), y = out.y + (o.dy ?? 0) * rem - this.h * (o.ay ?? 1);
    if (o.keep !== false) {
      const w = this.w, h = this.h, foot = s.height - Math.max(k, all.foot * rem) - h, head = Math.max(k, all.head * rem);
      x = Math.max(k, Math.min(s.width - w - k, x)); y = Math.max(head, Math.min(foot, y));
      if (all.marks) { // notebook and bag at the lower left, the rest mark at the upper right
        if (all.close) { if (x < 13.6 * rem && y < 5.4 * rem) y = 5.4 * rem; } else if (x < 11.6 * rem && y + h > s.height - 6.4 * rem) y = s.height - 6.4 * rem - h;
        if (x + w > s.width - 5.4 * rem && y < 5.2 * rem) y = 5.2 * rem;
      }
      for (let j = 0; j < i; j++) { // what was there first stays; the newer one goes above it, or below when there is no room
        const p = all.list[j]; if (p.hidden || !p.w || p.o.keep === false || x >= p.x + p.w || x + w <= p.x || y >= p.y + p.h || y + h <= p.y) continue;
        const up = p.y - h - 0.35 * rem; y = up >= head ? up : p.y + p.h + 0.35 * rem;
      }
    }
    if (Math.abs(x - this.x) < 0.25 && Math.abs(y - this.y) < 0.25) return;
    this.x = x; this.y = y;
    if (this.t) { this.tx!.value = x; this.ty!.value = y; this.el.attributeStyleMap.set('transform', this.t); } else this.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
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
    stage.late.push(() => { for (let i = 0; i < this.list.length; i++) this.list[i].place(this.stage, this.rem, this, i); });
    this.measure(); window.addEventListener('resize', () => this.measure());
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
