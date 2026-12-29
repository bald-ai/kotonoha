/**
 * Reading with one finger: she touches a line, and it reads itself to her. A click, a tap, a stroke down the column, Space: every one of them means the line that
 * glows. (It was one touch for one word, 69 of them: Alena stopped after two lines.) No line begins without her.
 *
 *   const r = new Reader(ctx, page, overlay);
 *   r.next = word; r.row = words;      // the first word of the line that is waiting, and all of its words. null = nothing is
 *   await r.touched();                 // she has touched it
 *   r.other = () => …                  // she has touched a line whose turn has not come: she gets its slip, and the line that waits shines
 *   r.onTouch = (x, y) => …            // any touch while no line is waiting (the pleat, the back, a line that is reading itself)
 */
import type { SceneCtx } from '../core/scene';
import type { Word } from './a4s4.layout';
import type { LetterPage } from './a4s4.page';
import { giverOf, type Overlay } from './a4s4.ui';

export class Reader {
  /** The word that waits for her. */
  next: Word | null = null; /** The words of its line that are still to be read. */ row: readonly Word[] = []; /** A line whose turn has not come. */ other: (() => void) | null = null;
  /** A line is reading itself: its slips come from there, not from where the mouse rests. */ telling = false;
  /** Seconds since a touch that nobody was waiting for: she wants to go on. */ early = 99;
  /** Words that have been read show their card, others too: she may puzzle ahead. Set to false while nothing should answer. */
  cards = true;
  /** Has she read this one? The slip of a word she has not come to yet only comes when she asks for it with a click: under a resting mouse it told her the meaning before she had it (Anna). */
  known: (w: Word) => boolean = () => true;
  /** Any touch on the sheet or a key while no word is waiting. Return true when it did something. */
  onTouch: ((x: number | null, y: number | null) => boolean) | null = null;
  /** The pointer is drawn along: x in signs since it went down. */
  onPull: ((dx: number, x: number) => void) | null = null;
  private waiting: (() => void) | null = null;
  private lastAt = 9; private down = false; private x0 = 0; private hot: Word | null = null; private hotAt = 0; private cardOf: Word | null = null; private pinned = false; private readonly free: () => void;
  constructor(readonly ctx: SceneCtx, readonly page: LetterPage, readonly over: Overlay) {
    const el = ctx.app.canvas, unlock = ctx.app.input.lock('cutscene'), mine = ctx.app.input.answers();
    const on = (k: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', f: (e: PointerEvent) => void) => { el.addEventListener(k, f, { passive: true }); return () => el.removeEventListener(k, f); };
    const offs = [
      on('pointerdown', (e) => { if (e.button !== 0) return; this.down = true; this.press(e.clientX, e.clientY); }),
      on('pointermove', (e) => this.move(e.clientX, e.clientY)), on('pointerup', () => { this.down = false; }), on('pointercancel', () => { this.down = false; }),
    ];
    this.free = () => { for (const f of offs) f(); unlock(); mine(); el.classList.remove('fin-touch'); };
    ctx.on('action', (e) => { if (e.name === 'use') this.go(null, null); });
    ctx.own({ dispose: () => this.free() });
    ctx.onUpdate((dt) => { this.lastAt += dt; this.early += dt; if (this.hot && !this.telling) { this.hotAt += dt; if (this.hotAt > 0.32 && this.cardOf !== this.hot && this.cards && !ctx.app.input.touch && this.known(this.hot)) this.show(this.hot, false); } });
  }
  /** Resolves when she touches the word that is waiting. */
  touched(): Promise<void> { return new Promise((r) => { this.waiting = r; }); }
  get ready(): boolean { return this.waiting !== null; }
  /** While a line is happening in the sky, no slip lies over it. Afterwards one comes back only when she moves her hand again. */
  quiet(on: boolean): void { this.cards = !on; this.hot = null; this.hotAt = 0; if (on) this.hide(); }
  private go(x: number | null, y: number | null): boolean {
    if (this.ctx.app.stopped && !this.ctx.app.params.manual) return false;
    if (this.waiting) { if (this.lastAt < 0.16) return true; this.lastAt = 0; const f = this.waiting; this.waiting = null; this.hide(); f(); return true; }
    return this.onTouch?.(x, y) ?? false;
  }
  /** Any place means the line that glows, also beside the sheet. Only a word of another line speaks for itself. */
  private press(px: number, py: number): void {
    const p = this.page.pick(px, py), w = p?.word ?? null, x = p ? p.x : null, y = p ? p.y : null; if (p) this.x0 = p.x;
    if (this.next && this.waiting) { if (!w || !this.cards || this.row.includes(w)) this.go(x, y); else { this.show(w, true); this.other?.(); } return; }
    if (this.go(x, y)) return;
    this.early = 0; if (w && this.cards) this.show(w, true); else this.hide();
  }
  private move(px: number, py: number): void {
    const p = this.page.pick(px, py), w = p?.word ?? null;
    if (this.down && p && this.onPull) this.onPull(p.x - this.x0, p.x);
    if (this.down && this.waiting && w && this.row.includes(w)) { this.go(p!.x, p!.y); return; }
    if (w !== this.hot) { this.hot = w; this.hotAt = 0; if (this.cardOf && !this.pinned && !this.telling && w !== this.cardOf) this.hide(); }
    this.ctx.app.canvas.classList.toggle('fin-touch', !!p);
  }
  /** Where a place on the sheet is on the screen (for the bot, and for slips). */
  at(b: { x0: number; x1: number; y0: number; y1: number } | null): [number, number] | null { if (!b) return null; const v = this.ctx.player.pos.clone(), o = { x: 0, y: 0 }; this.page.point((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, v); this.ctx.cam.project(v.x, v.y, v.z, o); return [Math.round(o.x), Math.round(o.y)]; }
  /** The slip for one word. */
  show(w: Word, pinned: boolean): void {
    if (this.cardOf === w && this.pinned === pinned) return;
    this.cardOf = w; this.pinned = pinned;
    this.over.card({ at: this.place(w), base: w.text, ruby: w.ruby, kana: w.kana, romaji: w.romaji, meaning: w.gloss, giver: giverOf(w) });
  }
  /** Where the slip stands (middle and foot of it, pixels): over the page, above its column, so that it hides no writing. Where there is no sky above the page, beside the word. */
  private place(w: Word): { x: number; y: number } {
    const { page } = this, em = typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(document.documentElement).fontSize) || 16 : 16, W = this.ctx.app.width, to = (x: number, y: number): readonly [number, number] => { const p = this.at({ x0: x, x1: x, y0: y, y1: y })!; return p; };
    const top = to((w.x0 + w.x1) / 2, 0); if (top[1] > em * 6.4) return { x: top[0], y: top[1] + em * 0.5 };
    const r = to(w.x0, (w.y0 + w.y1) / 2), l = to(w.x1, (w.y0 + w.y1) / 2), half = em * 9; return { x: r[0] + half * 2 < W ? r[0] + half : l[0] - half, y: r[1] + em * 3.4 };
  }
  hide(): void { if (this.cardOf) { this.cardOf = null; this.pinned = false; this.over.card(null); } }
}
