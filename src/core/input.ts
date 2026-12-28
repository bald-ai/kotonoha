/**
 * Input — mouse, touch, pen and keyboard as one thing. Other modules rarely need it: the player, the interactables and the UI
 * already listen. Lock it while a dialogue or a page is open:
 *
 *   const unlock = input.lock('dialogue');  ...  unlock();
 */
import { len2 } from '../kit/geo';
import { bus } from './events';

export type Action = 'menu' | 'book' | 'hint' | 'use' | 'skip' | 'how';
/** Locks that do not belong to a place: the ink between two places, the cover, open pages. */
const STAY = new Set(['scene', 'title', 'ui']);
/**
 * While one of these is held she has something to do herself, or nothing of the place is going on at all. Every other lock is a film: the picture plays by itself, and a click makes it play
 * faster (app.ts, `hurryOn`). A scene that answers clicks itself while her hands are tied says so: `answers()`.
 */
const HERS = new Set(['scene', 'title', 'ui', 'write', 'letter', 'page']);
const ACTIONS: Record<string, Action> = { Escape: 'menu', KeyB: 'book', KeyJ: 'book', KeyH: 'hint', Enter: 'use', Space: 'use', KeyE: 'use', NumpadEnter: 'use' };
const MOVES: Record<string, readonly [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

export class Input {
  /** Pointer in CSS pixels inside the canvas. */
  x = 0;
  y = 0;
  /** Pointer -1..1, for parallax. */
  nx = 0;
  ny = 0;
  /** A finger or button is down on the picture. */
  down = false;
  /** How often the picture has been pressed. A quick tap can be over before the next frame: whoever waits for any click compares this. */
  presses = 0;
  /** Seconds it has been down. */
  held = 0;
  /** Last pointer was a finger: targets get bigger, there is no hover. */
  touch = false;
  /** The pointer is over the canvas (and not over a button). */
  over = false;
  /** She plays with the keys: no pointer has moved since. Then the nearest thing is the one that matters, not the one the pointer happens to rest on. */
  byKeys = false;
  /** Walking keys: x right, y up the screen. */
  readonly axis = { x: 0, y: 0 };
  /** Called at once when the picture is pressed / released / dragged. Set by the engine. */
  onPress: ((x: number, y: number) => void) | null = null;
  onRelease: ((x: number, y: number) => void) | null = null;
  /** Pressed while the picture plays by itself (`film`). */
  onFilm: ((x: number, y: number) => void) | null = null;
  /** The picture plays by itself: she can only watch. */
  film = false;
  private keys = new Set<string>();
  private locks = new Set<string>();
  private w = 1;
  private h = 1;
  private first = true;
  private id = -1;

  constructor(private el: HTMLElement) {
    const on = <K extends keyof HTMLElementEventMap>(t: EventTarget, k: K, f: (e: HTMLElementEventMap[K]) => void, passive = true) => t.addEventListener(k, f as EventListener, { passive });
    on(el, 'pointerdown', (e) => {
      this.gesture();
      if (this.id >= 0 && this.id !== e.pointerId) return; // second finger
      this.id = e.pointerId; this.move(e); this.touch = e.pointerType === 'touch'; this.down = true; this.held = 0; this.presses++;
      if (e.button === 0) { if (!this.locked) this.onPress?.(this.x, this.y); else if (this.film) this.onFilm?.(this.x, this.y); }
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
    });
    const end = (e: PointerEvent) => { if (e.pointerId !== this.id) return; this.id = -1; this.down = false; if (!this.locked) this.onRelease?.(this.x, this.y); if (e.pointerType === 'touch') this.over = false; };
    on(el, 'pointerup', end); on(el, 'pointercancel', end);
    on(el, 'pointermove', (e) => { if (this.id >= 0 && e.pointerId !== this.id) return; this.touch = e.pointerType === 'touch'; this.move(e); this.over = true; });
    on(el, 'pointerleave', () => { this.over = false; });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // A touch on the picture is over when the finger leaves it. Browsers send a click after it, to whatever lies there by then: the fan that has just opened, a page, a card.
    el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    on(document.documentElement, 'pointermove', (e) => { if (e.movementX || e.movementY) this.byKeys = false; }); on(document.documentElement, 'pointerdown', () => { this.byKeys = false; }); // (browsers send moves without movement when something appears under a pointer at rest)
    window.addEventListener('keydown', (e) => {
      this.gesture();
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (MOVES[e.code] || ACTIONS[e.code] === 'use') this.byKeys = true;
      if (MOVES[e.code]) { this.keys.add(e.code); this.sum(); if (e.code.startsWith('Arrow')) e.preventDefault(); return; }
      const a = e.key === '?' ? 'how' : ACTIONS[e.code]; // (? lies on another key in every country)
      if (!a || e.repeat) return;
      if (a === 'use' && t && t.tagName === 'BUTTON') return; // let the focused button have it
      if (e.code === 'Space') e.preventDefault();
      bus.emit('action', { name: a });
    });
    window.addEventListener('keyup', (e) => { if (this.keys.delete(e.code)) this.sum(); });
    window.addEventListener('blur', () => { this.keys.clear(); this.sum(); this.down = false; this.id = -1; });
  }
  private gesture(): void { if (this.first) { this.first = false; bus.emit('gesture'); } }
  private move(e: PointerEvent): void {
    // The canvas always fills the frame from (0,0), so client coordinates are canvas coordinates: no layout read needed.
    this.x = e.clientX; this.y = e.clientY; this.nx = (e.clientX / this.w) * 2 - 1; this.ny = (e.clientY / this.h) * 2 - 1;
  }
  private sum(): void {
    let x = 0, y = 0;
    for (const k of this.keys) { x += MOVES[k][0]; y += MOVES[k][1]; }
    x = Math.sign(x); y = Math.sign(y); const l = len2(x, y) || 1;
    this.axis.x = x / l; this.axis.y = y / l;
  }
  resize(w: number, h: number): void { this.w = w; this.h = h; }
  update(dt: number): void { if (this.down) this.held += dt; }
  /** Stop the player from walking and clicking the world. Returns the unlock function. Locks with different names stack. */
  lock(name: string): () => void { this.locks.add(name); this.watch(); const era = STAY.has(name) ? -1 : this.era; return () => { if (era < 0 || era === this.era) { this.locks.delete(name); this.watch(); } }; }
  private watch(): void { let on = this.locks.size > 0 && !this.own; for (const n of this.locks) if (HERS.has(n)) on = false; this.film = on; }
  /** A scene that listens to clicks itself while her hands are tied (words to be touched, four knocks at a door): until the returned function is called no click hurries anything on. */
  answers(): () => void { this.own++; this.watch(); const era = this.era; let on = true; return () => { if (!on) return; on = false; if (era === this.era) { this.own--; this.watch(); } }; }
  private own = 0;
  /** Only this lock is held. */
  only(name: string): boolean { return this.locks.size === 1 && this.locks.has(name); }
  private era = 0;
  /** Engine: a place is over. What it held is free (its scripts never come to the end where they would let go), and it can let go of nothing in the next one. */
  newPlace(): void { this.era++; this.own = 0; for (const n of [...this.locks]) if (!STAY.has(n)) this.locks.delete(n); this.watch(); }
  get locked(): boolean { return this.locks.size > 0; }
  get lockNames(): string[] { return [...this.locks]; }
  /** Is this lock held? For questions asked every frame. */
  holds(name: string): boolean { return this.locks.has(name); }
  cursor(kind: string): void { if (this.cur !== kind) { this.cur = kind; this.el.style.cursor = `var(--cur-${kind}, ${kind})`; } }
  private cur = '';
}
