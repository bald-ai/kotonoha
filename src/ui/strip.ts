/**
 * The sentence strip: one line of a stele or of the paper theatre, large, along the lower edge of the picture, the loose words under it.
 * Recesses and tiles have shapes, and only equal shapes fit, so she can see what may go where before she can read it.
 */
import type { LeafView, Strip, StripPart } from '../game/ports';
import { inkGlyph } from './brush';
import { onKeys, typing, type Desk } from './desk';
import { button, el, leave, rem } from './dom';
import { step } from './hand';
import { signGloss } from './tell';

type Tile = Strip['tray'][number];

export class StripView {
  private root: HTMLElement | null = null;
  private now: Strip | null = null;
  private offKeys: (() => void) | null = null;
  private seen = '';
  constructor(private readonly desk: Desk) {}
  get open(): boolean { return this.root !== null; }

  set(s: Strip | null): void {
    if (!s) { if (this.root) { this.root.classList.remove('on'); leave(this.root, 'out', 520); this.offKeys?.(); } this.root = this.now = this.offKeys = null; this.seen = ''; this.desk.play.classList.remove('stripped'); this.desk.reserve('strip', 0); return; }
    const first = !this.root || this.now?.id !== s.id;
    if (first && this.root) this.root.remove();
    this.now = s;
    if (first) { this.root = el('div', 'strip', el('div', 'strip-stone'), el('div', 'strip-tray')); this.root.dataset.id = s.id; this.desk.play.append(this.root); this.desk.play.classList.add('stripped'); this.desk.reserve('strip', 14.6); this.desk.show(this.root); this.offKeys?.(); this.offKeys = onKeys((e) => (!typing(e) && e.code.startsWith('Arrow') && !!this.root ? (this.root.contains(document.activeElement) ? step(e, [...this.root.querySelectorAll('button')]) : false) : false)); }
    const turn = () => { s.parts.forEach((p, n) => { if (p.kind === 'plate') this.root?.querySelector<HTMLElement>(`[data-k="slot:${n}"]`)?.style.setProperty('--turn', String(p.turn ?? 0)); }); };
    // A plate that only turns keeps its element, so that it can be seen turning.
    const look = JSON.stringify([s.parts.map((p) => ({ ...p, turn: 0 })), s.tray]); if (look === this.seen) { turn(); return; } this.seen = look;
    const focus = (document.activeElement as HTMLElement | null)?.dataset?.k;
    const stone = this.root!.querySelector('.strip-stone')!, tray = this.root!.querySelector('.strip-tray')!;
    const total = s.parts.reduce((n, p) => n + Math.max(1.4, [...p.text].length), 0) + s.parts.length * 0.35, px = Math.min(rem() * 3.4, (this.desk.stage.width - rem() * 9) / total);
    stone.replaceChildren(el('i', 'strip-plate'), ...s.parts.map((p, n) => this.part(p, n, px)));
    tray.replaceChildren(...s.tray.map((t) => this.tile(t, Math.min(rem() * 2.3, px * 0.9))));
    turn(); if (focus) this.root!.querySelector<HTMLElement>(`[data-k="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  }
  private glyphs(text: string, px: number, color?: string): HTMLElement { const g = el('span', 'strip-glyphs'); let i = 0; for (const c of text) g.append(inkGlyph(c, px, { seed: ++i, ...(color ? { color } : {}), thirst: 0.2 })); return g; }
  private part(p: StripPart, n: number, px: number): HTMLElement {
    if (p.kind === 'cut') { const e = el('span', 'strip-cut', this.glyphs(p.text, px, '#f3ead3')); this.help(e, p, px); return e; }
    const b = button(`strip-slot sh-${p.shape ?? 'thing'} ${p.kind}${p.text ? ' full' : ''}`, p.text || '…', () => { this.desk.sfx(p.kind === 'plate' ? 'switch' : 'click'); this.now?.slot(n); }, el('i', 'sh-hole'));
    b.dataset.k = `slot:${n}`; b.dataset.slot = String(n); b.style.setProperty('--h', `${px * 1.42}px`);
    if (p.kind === 'plate') { // hangs on a pin and turns over
      const face = (t: string, cls: string) => el('span', `plate-face ${cls}`, el('i', 'sh-hole'), el('i', 'sh-tile'), this.glyphs(t, px * 0.94)); b.classList.add('pinned'); b.replaceChildren(el('span', 'plate-body', face(p.text, 'front'), face(p.back ?? p.text, 'back')), el('i', 'plate-pin')); b.style.minWidth = `${Math.max([...p.text].length, [...(p.back ?? '')].length) * px * 0.94 + px * 0.6}px`; this.help(b, p, px); return b;
    }
    if (p.text) { b.append(el('i', 'sh-tile'), this.glyphs(p.text, px * 0.94)); this.help(b, p, px); }
    return b;
  }
  private tile(t: Tile, px: number): HTMLElement {
    const b = button(`strip-slot tile sh-${t.shape ?? 'thing'} full`, t.glyph, (e) => { if (!this.moved) { this.desk.sfx('click'); this.now?.tile(t.id); } else e.preventDefault(); }, el('i', 'sh-hole'), el('i', 'sh-tile'), this.glyphs(t.glyph, px));
    b.dataset.k = `tile:${t.id}`; b.style.setProperty('--h', `${px * 1.5}px`); if (t.isNew) b.classList.add('new');
    if (t.sign) { const g = signGloss({ ...t.sign, glyph: '' }, px * 0.1); g.classList.add('tile-gloss'); b.classList.add('glossed'); b.append(g); }
    this.drag(b, t); return b;
  }
  /** What she knows about a word, small under it, always there: memory is never tested. */
  private help(e: HTMLElement, p: StripPart, px: number): void {
    if (!p.sign) return; const g = signGloss({ ...p.sign, glyph: '' }, px * 0.1); g.classList.add('strip-gloss'); e.append(g);
  }
  private moved = false;
  private drag(b: HTMLButtonElement, t: LeafView): void {
    let id = -1, x0 = 0, y0 = 0, on = false;
    b.addEventListener('pointerdown', (e) => { if (!e.button) { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; on = false; } });
    b.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; if (!on && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) { on = true; b.classList.add('held'); try { b.setPointerCapture(id); } catch { /* synthetic */ } } if (on) b.style.transform = `translate(${e.clientX - x0}px,${e.clientY - y0}px)`; });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return; id = -1; if (!on) return;
      this.moved = true; setTimeout(() => { this.moved = false; }, 60); b.classList.remove('held'); b.style.transform = '';
      if (e.type === 'pointercancel') return;
      let best = -1, near = rem() * 4; for (const s of this.root?.querySelectorAll<HTMLElement>('.strip-stone .strip-slot') ?? []) { const r = s.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < near) { near = d; best = Number(s.dataset.slot); } }
      if (best >= 0) this.now?.tile(t.id, best); else this.now?.drop?.(t.id, e.clientX, e.clientY);
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  }
}
