/**
 * A new rule is shown, not told (docs/acts/rules.md): a pale ghost does once what her hand should do, while the strip says the sentence. A ghost of the leaf goes from where the leaf lies to
 * the place where it belongs, two ghosts glide together, a finger presses somewhere, steps run to a point, or a hand holds the button and draws a stroke.
 *
 *   ghost.set({ how: 'put', leaf: ['山'], from: her hand, to: [the place], size: 0.5 })      it comes, again after six seconds, three times at most
 *   ghost.set(null)                                                                          she has done it: gone at once
 *
 * It steps aside while a film, a page or the writing has the picture and while a leaf is in her hand, and it never takes a click. One loop, and nothing in it while there is nothing to show.
 */
import type { Anchor, GamePort, Shown } from '../game/ports';
import type { Desk } from './desk';
import { inkGlyph } from './brush';
import { LEAF_BOX, leafShape } from './cut';
import { el, rem, svg } from './dom';
import { leafFace } from './hand';
import { settings } from './settings';

/** A pointing hand, cut from paper; the tip of its finger is at 24.5, 11. */
const PALM = 'M22 43c-5-6-9-11-7-13s5 0 7 3V14c0-4 5-4 5 0v9c1-3 5-3 5 0 1-2 5-2 5 1 1-2 5-1 5 2v9c0 4-2 6-3 8z';
export const HAND = `<path class="gh-edge" d="${PALM}"/><path class="gh-skin" d="${PALM}"/>`;
const STEP = '<path d="M9 21c-3-5-2-14 3-15s7 6 6 13-1 9-4 9-4-3-5-7zM10 32c1-2 6-2 7 0s0 6-3 6-5-4-4-6z"/>';
/** Seconds from the end of one showing to the next, and how often at most. */
export const AGAIN = 6, TIMES = 3;

const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const soft = (t: number, a: number, b: number): number => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Quick at the beginning, and it arrives softly. */
const glide = (t: number, a: number, b: number): number => { const k = clamp((t - a) / (b - a)); return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; };
interface P { x: number; y: number }
type Place = Shown['to'][number];
interface Part { readonly e: HTMLElement; readonly from: P; s0: number }

export class Ghost {
  private readonly root = el('div', 'ghost');
  private readonly hand = el('div', 'gh-hand', svg('0 0 56 56', HAND));
  private readonly ring = el('i', 'gh-ring');
  private readonly aim = el('div', 'gh-aim', svg(LEAF_BOX, `<path class="gh-rim" d="${leafShape(2).rim}"/><circle class="gh-round" r="78" cy="-6"/>`));
  private ask: Shown | null = null;
  private leaves: Part[] = []; private steps: HTMLElement[] = [];
  /** Seconds into this showing; below 0 = it waits. */ private t = 0;
  private times = 0; /** the last arrival that has been heard */ private heard = -1; private on = false; private lit = false; /** seconds until her pointer has been still for long enough */ private stir = 0; private S = 80; private R = 16;
  private readonly a: P = { x: 0, y: 0 }; private readonly b: P = { x: 0, y: 0 };
  /** `busy`: something else has the picture now. `pen`: the stroke she is asked for, as points on the page (src/ink/pad.ts). */
  constructor(private readonly desk: Desk, private readonly game: GamePort, private readonly busy: () => boolean, private readonly pen: () => number[] | null = () => null) {
    this.root.setAttribute('aria-hidden', 'true'); this.root.append(this.aim, this.ring, this.hand); desk.play.append(this.root);
    desk.stage.late.push((dt) => { if (this.ask) this.step(dt); });
    // The moment she does something herself there is only her own hand to be seen. It comes back a little later when it was something else.
    window.addEventListener('pointermove', () => { this.stir = 0.9; }, { passive: true });
    window.addEventListener('pointerdown', () => { if (this.on && this.ask?.how !== 'write') { this.end(); this.t = -3.5; } }, { capture: true, passive: true });
  }
  /** What is being shown, for tests. */
  get now(): string | null { return this.on ? this.cur!.how : null; }
  set(s: Shown | null): void { this.end(); this.ask = s; this.times = 0; this.heard = -1; this.late = 0; this.t = s ? -0.05 : 0; }

  /** Takes the ghost off the page. */
  private end(): void {
    if (!this.on) return; this.on = false; this.root.classList.remove('on', 'still'); this.light(false);
    for (const l of this.leaves) l.e.remove(); for (const s of this.steps) s.remove(); this.leaves = []; this.steps = [];
  }
  private idOf(sign: string): string { return this.game.leaves().find((l) => l.glyph === sign)?.id ?? sign; }
  private light(on: boolean): void { if (this.lit !== on) { this.lit = on; this.root.classList.toggle('down', on); } }

  /** Where the leaf with this sign lies on the page, if it does: at her pointer when it is in her hand, else at the lower edge. */
  private lying(sign: string): DOMRect | null {
    const id = this.idOf(sign); if (this.game.held() === id) { const r = this.desk.play.querySelector('.in-hand.on')?.firstElementChild?.getBoundingClientRect(); if (r && r.width > 8) return r; }
    for (const e of this.desk.play.querySelectorAll<HTMLElement>(`[data-k="leaf:${CSS.escape(id)}"]`)) { const r = e.getBoundingClientRect(); if (r.width > 8 && r.top < innerHeight - 8 && getComputedStyle(e).visibility !== 'hidden') return r; }
    return null;
  }
  /** The leaves at the lower edge are away for a moment (a film, a page): the ghost waits until they lie there again, four seconds at most. It starts where HER leaf lies, not somewhere in the picture. */
  private late = 0;
  private away(s: Shown): boolean { return this.late < 4 && !!s.leaf?.some((x) => !this.lying(x) && this.desk.play.querySelector(`.fan.row [data-k="leaf:${CSS.escape(this.idOf(x))}"]`)); }
  private begin(s: Shown): boolean {
    const d = this.desk, R = (this.R = rem()); this.S = R * 5.2; if (this.away(s)) { this.late += 0.5; return false; } this.late = 0;
    if (s.how === 'write') { if (!this.pen()) return false; } else if (!this.where(s.to[0], this.b) || !this.seen(this.b)) return false;
    this.on = true; this.times++;
    (s.leaf ?? []).forEach((sign, i) => {
      const view = this.game.leaves().find((l) => l.glyph === sign) ?? { id: sign, kind: 'leaf' as const, glyph: sign, script: 'kanji' as const }, e = el('div', 'gh-leaf', el('i', 'gh-glow'), leafFace({ ...view, isNew: false }, this.game.lookup(sign), this.S)), from = { x: 0, y: 0 };
      e.style.width = `${this.S}px`; e.style.height = `${this.S * 1.14}px`; e.style.margin = `${-this.S * 0.57}px ${-this.S * 0.5}px`;
      const lies = this.lying(sign); let s0 = 0.72;
      if (lies) { from.x = lies.left + lies.width / 2; from.y = lies.top + lies.height / 2; s0 = lies.width / this.S; } else if (!s.from || !d.pins.where(s.from, from)) { from.x = d.stage.width * (0.46 + i * 0.08); from.y = d.stage.height - R * 4; s0 = 1; }
      if (s.how === 'lay') { const big = Math.max(R * 4, Math.min(d.stage.height * 0.62, (s.size ?? 1.6) * this.ppm(s.to[0]))); e.replaceChildren(inkGlyph(sign, big, { color: '#c1301f', weight: 1.05 })); e.className = 'gh-sign'; e.style.width = e.style.height = `${big}px`; e.style.margin = `${-big / 2}px`; s0 = (this.S * s0 * 0.5) / big; }
      this.root.insertBefore(e, this.ring); this.leaves.push({ e, from, s0 });
    });
    if (s.how === 'walk' && s.from) for (let i = 0; i < 7; i++) { const e = el('div', 'gh-step', svg('0 0 26 40', STEP)); this.root.insertBefore(e, this.ring); this.steps.push(e); }
    this.root.dataset.how = s.how; this.root.classList.toggle('still', settings.calm); void this.root.offsetWidth; this.root.classList.add('on'); return true;
  }

  private step(dt: number): void {
    const s = this.on ? this.cur! : this.ask!;
    // Her own hand is at work, or the picture belongs to somebody else: then there is only one leaf to be seen, hers. (The leaf that this is about may be in her hand: then it starts there.)
    const held = this.game.held(); if ((s.how !== 'write' && this.busy()) || (held !== null && !s.leaf?.some((x) => this.idOf(x) === held)) || document.querySelector('.fan-leaf.held,.dragging')) { if (this.on) { this.end(); this.times = Math.max(0, this.times - 1); } this.t = -1.4; return; }
    this.t += dt; if (this.t < 0) return;
    if (!this.on && held !== null && this.stir > 0) { this.stir -= dt; return; } // (she is on her way with it)
    if (!this.on) { if (this.times >= TIMES) { this.ask = null; return; } this.t = 0; this.cur = s; if (!this.begin(s)) { if (this.late > 0 || !this.bagged(s)) { this.t = -0.5; return; } this.cur = { how: 'press', to: [{ k: 'bag' }] }; if (!this.begin(this.cur)) { this.t = -0.5; return; } } }
    const c = this.cur!, over = settings.calm ? this.quiet(c) : c.how === 'put' ? this.put(c) : c.how === 'walk' ? this.walk(c) : c.how === 'write' ? this.write() : c.how === 'lay' ? this.lay(c) : this.press(c);
    if (over) { this.end(); this.t = -AGAIN; }
  }

  /** What is being played: what was asked for, or the way to it (the leaf that it is about lies in the closed bag: a finger presses the bag). */
  private cur: Shown | null = null;
  private bagged(s: Shown): boolean { return s.to.some((p) => 'k' in p && p.k.startsWith('leaf:') && !this.lying(p.k.slice(5))) && !!this.desk.play.querySelector('.marks.on [data-k="bag"]:not(.none)'); }
  /** A place outside of the picture is not shown: the ghost waits until it can be seen. */
  private seen(p: P): boolean { const m = this.R * 0.5, s = this.desk.stage; return p.x > m && p.y > m && p.x < s.width - m && p.y < s.height - m; }
  private where(p: Place, to: P): boolean {
    if (!('k' in p)) return this.desk.pins.where(p, to);
    if (p.k.startsWith('leaf:')) { const l = this.lying(p.k.slice(5)); if (!l) return false; to.x = l.left + l.width / 2; to.y = l.top + l.height / 2; return true; }
    const r = this.desk.play.querySelector<HTMLElement>(`[data-k="${CSS.escape(p.k)}"]`)?.getBoundingClientRect(); if (!r?.width) return false; to.x = r.left + r.width / 2; to.y = r.top + r.height / 2; return true;
  }
  private move(e: HTMLElement, x: number, y: number, k: number, turn: number, o: number): void { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${k.toFixed(3)})`; e.style.opacity = o.toFixed(3); }
  /** The finger, its tip at x, y; `up` = lifted off by so much. */
  private finger(x: number, y: number, up: number, o: number): void { const R = this.R; this.move(this.hand, x + up * R * 1.1, y + up * R * 1.7, 1 + up * 0.08, -14 + up * 6, o); }
  /** A ring runs outwards from where it presses. */
  private wave(e: HTMLElement, x: number, y: number, k: number, size: number): void { this.move(e, x, y, (0.35 + 0.95 * (1 - (1 - k) ** 2)) * size, 0, k <= 0 || k >= 1 ? 0 : 0.95 * (1 - k)); }
  /** How large a leaf is at its place, as a part of its size on the page. */
  private scale(s: Shown, i: number): number { const t = s.to[Math.min(i, s.to.length - 1)]; if ('k' in t) return 0.8; const p = 'pos' in t ? t.pos : { x: t[0], y: t[1], z: t[2] }; return s.size ? Math.max(0.66, Math.min(1.5, (s.size * this.desk.stage.cam.pixelsPerMetre(p.x, p.y, p.z)) / this.S)) : 0.8; }

  private ppm(t: Place): number { if ('k' in t) return 40; const p = 'pos' in t ? t.pos : { x: t[0], y: t[1], z: t[2] }; return this.desk.stage.cam.pixelsPerMetre(p.x, p.y, p.z); }
  /** The sign rises from its leaf, grows, and lies down on the thing it shows. No hand: this one is for the eyes. */
  private lay(s: Shown): boolean {
    const t = this.t, l = this.leaves[0], { b } = this; if (!l || !this.where(s.to[0], b)) return true; const k = soft(t, 0.35, 1.5), x = l.from.x + (b.x - l.from.x) * k, y = l.from.y + (b.y - l.from.y) * k - Math.sin(k * Math.PI) * this.R * 3;
    this.move(l.e, x, y, l.s0 + (1 - l.s0) * k + 0.05 * Math.sin(clamp((t - 1.5) / 0.5) * Math.PI), 0, soft(t, 0, 0.35) * (1 - 0.4 * soft(t, 2, 2.6)) * (1 - soft(t, 3.4, 4))); return t > 4.1;
  }
  /** One leaf goes to its place; two of them go one after the other and lean towards each other. */
  private put(s: Shown): boolean {
    const t = this.t, n = this.leaves.length, { a, b } = this, late = 1.15; let last = 0;
    this.leaves.forEach((l, i) => {
      const t0 = i * late, u = t - t0, k = glide(u, 0.7, 1.95); if (!this.where(s.to[Math.min(i, s.to.length - 1)], b)) return; last = t0;
      if (u < 0.65) { const r = this.lying(s.leaf![i]); if (r) { l.from.x = r.left + r.width / 2; l.from.y = r.top + r.height / 2; } } // (they may still be sliding in)
      a.x = l.from.x; a.y = l.from.y;
      const far = Math.hypot(b.x - a.x, b.y - a.y), s1 = this.scale(s, i), size = l.s0 + (s1 - l.s0) * k, x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * Math.min(far * 0.12, this.R * 5), snap = soft(u, 1.95, 2.1) * (1 - soft(u, 2.1, 2.35));
      this.move(l.e, x, y, size * (1 + 0.12 * snap - 0.06 * soft(u, 0.5, 0.66) * (1 - soft(u, 0.7, 0.9))), Math.sin(k * Math.PI) * (b.x > a.x ? 7 : -7), 0.86 * soft(u, 0.1, 0.45) * (1 - soft(t, (n - 1) * late + 2.7, (n - 1) * late + 3.25)));
      if (u >= 0 && (i === n - 1 || u < late)) { const tipX = x + this.S * size * 0.12, tipY = y + this.S * size * 0.3; this.finger(tipX, tipY, 1 - soft(u, 0.05, 0.5) + soft(u, 2.1, 2.5), soft(u, 0.05, 0.4) * (1 - soft(u, 2.25, 2.6))); this.light(u > 0.5 && u < 2.05); this.wave(this.ring, tipX, tipY, clamp((u - 0.5) / 0.6), 1); }
      if (u > 1.95 && this.heard < this.times * 10 + i) { this.heard = this.times * 10 + i; if (this.times === 1) this.desk.sfx('near', { gain: 0.35, pan: (b.x / this.desk.stage.width) * 1.4 - 0.7 }); }
      if (u > 1.9) this.wave(this.aim, b.x, b.y, clamp((u - 1.95) / 0.9), Math.max(1, (s1 * this.S) / (this.R * 3.4)));
    });
    return t > last + 3.3;
  }
  /** A finger presses one place after the other. */
  private press(s: Shown): boolean {
    const n = s.to.length, i = Math.min(n - 1, Math.floor(this.t / 1.7)), u = this.t - i * 1.7, { a, b } = this; if (!this.where(s.to[i], b)) return this.t > n * 1.7;
    if (i > 0 && this.where(s.to[i - 1], a)) { const k = glide(u, 0, 0.55); this.finger(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 0.8 * (1 - soft(u, 0.4, 0.62)) + soft(u, 0.95, 1.4), i < n - 1 ? 1 : 1 - soft(u, 1.15, 1.5)); } else this.finger(b.x, b.y, 1.5 * (1 - soft(u, 0, 0.6)) + soft(u, 0.95, 1.4), soft(u, 0, 0.35) * (n > 1 ? 1 : 1 - soft(u, 1.15, 1.5)));
    this.light(u > 0.62 && u < 0.95); this.wave(this.ring, b.x, b.y, clamp((u - 0.62) / 0.75), 1.25); this.wave(this.aim, b.x, b.y, clamp((u - 0.78) / 0.8), 1.7);
    return this.t > n * 1.7 + 0.1;
  }
  /** The finger presses, and steps run from her feet to the point. */
  private walk(s: Shown): boolean {
    const t = this.t, { a, b } = this; if (!this.where(s.to[0], b)) return true; const from = !!s.from && this.where(s.from, a);
    this.finger(b.x, b.y, 1.5 * (1 - soft(t, 0, 0.6)) + soft(t, 0.95, 1.4), soft(t, 0, 0.35) * (1 - soft(t, 1.1, 1.5))); this.light(t > 0.62 && t < 0.95); this.wave(this.ring, b.x, b.y, clamp((t - 0.62) / 0.75), 1.25);
    if (from) { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, turn = Math.atan2(dx, -dy) * 57.3, k = Math.max(0.6, Math.min(1.15, l / (this.R * 16))); this.steps.forEach((e, i) => { const q = (i + 0.8) / 7, side = (i % 2 ? 1 : -1) * this.R * 0.62 * k, at = 1.05 + i * 0.16; this.move(e, a.x + dx * q - (dy / l) * side, a.y + dy * q + (dx / l) * side * 0.6, k * (1.25 - 0.25 * soft(t, at, at + 0.12)), turn, 0.8 * soft(t, at, at + 0.1) * (1 - soft(t, 2.7, 3.2))); }); }
    this.wave(this.aim, b.x, b.y, clamp((t - 2.15) / 0.8), 1.7); return t > 3.3;
  }
  /** The finger holds and draws the stroke she is asked for. */
  private write(): boolean {
    const p = this.pen(), t = this.t; if (!p) return true; const n = p.length / 2, k = glide(t, 0.75, 2.1) * (n - 1), i = Math.min(n - 2, Math.floor(k)), f = k - i, x = p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * f, y = p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * f;
    this.finger(x, y, 1.4 * (1 - soft(t, 0, 0.6)) + soft(t, 2.2, 2.6), soft(t, 0, 0.35) * (1 - soft(t, 2.3, 2.7))); this.light(t > 0.6 && t < 2.2); this.wave(this.ring, p[0], p[1], clamp((t - 0.6) / 0.6), 1); this.wave(this.aim, p[n * 2 - 2], p[n * 2 - 1], clamp((t - 2.1) / 0.6), 0.9); return t > 2.9;
  }
  /** Less movement: everything stands where it should be in the end, for three seconds. */
  private quiet(s: Shown): boolean {
    const t = this.t, o = soft(t, 0, 0.3) * (1 - soft(t, 3, 3.4)), { b } = this, p = s.how === 'write' ? this.pen() : null; if (p) { b.x = p[0]; b.y = p[1]; } else if (s.how === 'write' || !this.where(s.to[0], b)) return true;
    this.leaves.forEach((l, i) => { const at = s.to[Math.min(i, s.to.length - 1)], q = { x: 0, y: 0 }; if (this.where(at, q)) this.move(l.e, q.x, q.y, s.how === 'lay' ? 1 : this.scale(s, i), 0, 0.8 * o); });
    if (s.how === 'lay') return t > 3.5; this.finger(b.x + (this.leaves.length ? this.S * 0.1 : 0), b.y + (this.leaves.length ? this.S * 0.28 : 0), 0, o); if (!this.leaves.length) this.move(this.ring, b.x, b.y, 1.2, 0, 0.8 * o); return t > 3.5;
  }
}
