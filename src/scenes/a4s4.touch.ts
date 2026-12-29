/**
 * Hands on the picture, last chapter. One thing at a time can be touched, with one mouse button, one finger, or Space / Enter / E.
 *
 *   const t = new Touch(ctx);
 *   await t.on(() => tag.pos, 0.3, { near: (k) => … });      // resolves when she touches it. near(true) = the pointer is over it
 *   await t.anywhere();                                      // any click
 *   t.still                                                  // seconds the hand has been down and quiet; t.speed = pixels per second
 */
import type { Vector3 } from 'three';
import type { SceneCtx } from '../core/scene';
import type { V3 } from '../kit/geo';

type At = V3 | { readonly x: number; readonly y: number; readonly z: number };
export interface Spot { at: () => At; /** metres */ r: number; /** other things that mean the same */ or?: readonly { at: () => At; r: number }[]; near?: (on: boolean) => void; done: () => void }

export class Touch {
  x = -1; y = -1; down = false; /** a key is held */ key = false; /** pixels per second, smoothed over 150 ms */ speed = 0; /** last thing she did, seconds of the scene */ last = 0;
  private spot: Spot | null = null; private any: (() => void) | null = null; private over = false; private px = -1; private py = -1; private t = 0; private readonly o = { x: 0, y: 0 };
  /** The pointer's shape: the open hand of the asking, or a finger over what can be touched. */
  cursor: '' | 'open' = '';
  constructor(readonly ctx: SceneCtx) {
    const offs: (() => void)[] = [], cv = ctx.app.canvas, on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void, t: Window | HTMLElement = window): void => { t.addEventListener(k, f as EventListener, { passive: true }); offs.push(() => t.removeEventListener(k, f as EventListener)); };
    on('pointermove', (e) => { this.x = e.clientX; this.y = e.clientY; }, cv);
    on('pointerdown', (e) => { if (e.button > 0) return; this.x = e.clientX; this.y = e.clientY; if (e.pointerType === 'touch') { this.px = this.x; this.py = this.y; } this.down = true; this.last = this.t; this.hit(this.x, this.y); }, cv);
    const up = (): void => { if (this.down) { this.down = false; this.last = this.t; } }; on('pointerup', up); on('pointerup', up, cv); on('pointercancel', up); on('pointercancel', up, cv); on('blur', () => { this.down = this.key = false; });
    on('keydown', (e) => { if (!/^(Space|Enter|NumpadEnter|KeyE)$/.test(e.code) || e.altKey || e.ctrlKey || e.metaKey) return; if (typeof HTMLButtonElement !== 'undefined' && document.activeElement instanceof HTMLButtonElement) return; this.last = this.t; if (e.code === 'Space' || e.code === 'KeyE') this.key = true; if (!e.repeat) this.press(); });
    on('keyup', (e) => { if (e.code === 'Space' || e.code === 'KeyE') this.key = false; });
    ctx.onUpdate((dt) => this.update(dt)); ctx.own({ dispose: () => { for (const f of offs) f(); this.paint(''); this.mine?.(); } });
  }
  get held(): boolean { return this.down || this.key; }
  /** Seconds since she did anything at all. */
  get idle(): number { return this.t - this.last; }
  /** Wait for this one. A second call takes the place of the first. */
  on(at: () => At, r: number, o: Pick<Spot, 'near' | 'or'> = {}): Promise<void> { return new Promise((done) => { this.spot = { at, r, near: o.near, or: o.or, done }; this.last = this.t; this.over = false; this.misses = 0; }); }
  /** She touched something else, for the n-th time since there is something to touch. */
  miss: ((x: number, y: number, n: number) => void) | null = null; private misses = 0;
  /** What could be touched now, in the world. null = nothing, or something without a place. */
  get wanted(): At | null { const s = this.spot; return s && s.r > 0.01 ? s.at() : null; }
  anywhere(): Promise<void> { return new Promise((d) => { this.any = d; }); }
  off(): void { if (this.over) this.spot?.near?.(false); this.spot = null; this.any = null; this.over = false; }
  /** Where she can touch now, in CSS pixels: for the bot. */
  get where(): { x: number; y: number; r: number } | null { const s = this.spot; if (!s) return null; const r = this.pixels(s); return r < 0 ? null : { x: this.o.x, y: this.o.y, r }; }
  private pixels(s: Pick<Spot, 'at' | 'r'>): number { const p = s.at(), v = 'x' in p, X = v ? p.x : p[0], Y = v ? p.y : p[1], Z = v ? p.z : p[2], c = this.ctx.cam; if (!c.project(X, Y, Z, this.o)) return -1; const x = this.o.x, y = this.o.y; c.project(X + c.right.x * s.r, Y + c.right.y * s.r, Z + c.right.z * s.r, this.o); const r = Math.hypot(this.o.x - x, this.o.y - y); this.o.x = x; this.o.y = y; return Math.max(34, r); }
  private inside(x: number, y: number): boolean { const s = this.spot; if (!s) return false; if (s.or) for (const q of s.or) if (this.within(q, x, y)) return true; return this.within(s, x, y); }
  private within(s: Pick<Spot, 'at' | 'r'>, x: number, y: number): boolean { const r = this.pixels(s); return r > 0 && Math.hypot(x - this.o.x, y - this.o.y) < r * 1.12; }
  private take(): void { const s = this.spot; if (!s) return; if (this.over) s.near?.(false); this.spot = null; this.over = false; s.done(); }
  private hit(x: number, y: number): void { if (this.any) { const f = this.any; this.any = null; f(); return; } if (this.inside(x, y)) this.take(); else if (this.spot) this.miss?.(x, y, ++this.misses); }
  private press(): void { if (this.any) { const f = this.any; this.any = null; f(); return; } this.take(); }
  /** Held while there is something to touch: then a click means that. The rest of the time it hurries the evening on, like every film (core/app.ts). */ private mine: (() => void) | null = null;
  private update(dt: number): void {
    this.t += dt; const wants = !!(this.spot || this.any || this.cursor); if (wants && !this.mine) this.mine = this.ctx.app.input.answers(); else if (!wants && this.mine) { this.mine(); this.mine = null; }
    if (this.px >= 0 && dt > 0) { const v = Math.hypot(this.x - this.px, this.y - this.py) / dt; this.speed += (v - this.speed) * (1 - Math.exp(-dt / 0.15)); } this.px = this.x; this.py = this.y;
    // the place is looked for again when the hand moves, and now and then because the thing may have moved
    const s = this.spot; let o = this.over; if (!s) o = false; else if (this.x !== this.lx || this.y !== this.ly || (++this.n & 7) === 0) { this.lx = this.x; this.ly = this.y; o = this.inside(this.x, this.y); } if (o !== this.over) { this.over = o; s?.near?.(o); }
    this.paint(this.cursor || (o || this.any ? 'touch' : ''));
  }
  private painted = ''; private lx = -2; private ly = -2; private n = 0;
  private paint(c: string): void { if (c === this.painted) return; const l = this.ctx.app.canvas.classList; if (this.painted) l.remove(`fin-${this.painted}`); if (c) l.add(`fin-${c}`); this.painted = c; }
}
export const xyz = (v: Vector3): V3 => [v.x, v.y, v.z];
