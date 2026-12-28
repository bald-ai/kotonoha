/**
 * The quiet voices: the narrator's line, nudges with a small ink drawing, what the fox is up to, the label of a word that has come back,
 * and the slip that appears next to whatever the pointer is on. None of them ever blocks her.
 */
import type { Anchor, HoverCard, Nudge, ReadCard, SignView, WordLabel } from '../game/ports';
import { str } from '../game/strings';
import { inkGlyph } from './brush';
import { readingTime, type Desk } from './desk';
import { asked, curly, el, ja, leave, rem, sentencesOf, svg, verse, words } from './dom';
import type { Pin } from './pins';
import { verticalForm } from '../lang/kana';
import { verbSign } from './learn';
import { settings } from './settings';


/** Little drawings, all in one hand: ink line, one touch of vermilion where the finger goes. Box 0 0 64 48. */
const DRAW: Record<NonNullable<Nudge['draw']>, string> = {
  walk: '<path d="M7 40C18 34 25 41 34 34S52 25 58 27" class="k thin dash"/><path d="M41 24c1-6 3-10 7-10s7 4 7 9c0 3-2 6-7 11-5-5-7-7-7-10z" class="v"/><path d="M13 37c-2-4-1-8 1-9s4 1 4 5-1 6-2 7zM22 30c-2-3-2-7 0-9s4 0 4 4-1 6-2 7z" class="k fill"/>',
  keys: '<path d="M24 6h15v14H24zM8 24h15v15H8zM25 24h15v15H25zM42 24h15v15H42z" class="k"/><path d="M31.500 10v6M29 12.500l2.500-3 2.500 3M19 31.500h-7M14.500 29l-3 2.500 3 2.500M32.500 28v7M30 32.500l2.500 3 2.500-3M46 31.500h7M50.500 29l3 2.500-3 2.500" class="k thin"/>',
  click: '<path d="M27 9c9-1 13 5 13 15s-5 17-13 17-13-7-13-17 4-15 13-15z" class="k"/><path d="M27 9c-7 0-12 4-13 12h13z" class="v"/><path d="M27 9v12M14 21.500c8 1 18 1 26 0" class="k thin"/><path d="M47 9l5-4M49 17h7M47 25l5 3" class="k thin"/>',
  drag: '<path d="M10 31c2-9 7-15 15-19 3 9 1 16-6 21-3 1-6 1-9-2z" class="v"/><path d="M29 26c8-5 16-5 24 1M47 21l7 7-9 3" class="k thin"/><path d="M12 33c3-7 6-11 11-16" class="k thin"/><path d="M22 41c-2-5 0-7 3-6l3 3 1-9c0-3 4-3 4 0v7l7 1c3 1 4 3 3 6l-1 4" class="k"/>',
  hold: '<path d="M22 43c-5-6-9-11-7-13s5 0 7 3V14c0-4 5-4 5 0v9c1-3 5-3 5 0 1-2 5-2 5 1 1-2 5-1 5 2v9c0 4-2 6-3 8" class="k"/><path d="M24.500 4c6 0 10 4 10 9M24.500 9c3 0 5 2 5 4" class="v line"/>',
  book: '<path d="M9 9h30c2 0 3 1 3 3v28H12c-2 0-3-1-3-3z" class="i"/><path d="M9 9h30c2 0 3 1 3 3v28H12c-2 0-3-1-3-3z" class="k"/><path d="M15 9v31M9 15h6M9 22h6M9 29h6M9 35h6" class="v line"/><path d="M27 14h7v14h-7z" class="p"/><path d="M46 38L58 18l3 2-12 20-4 2z" class="k"/>',
  hint: '<path d="M14 40l4-18-4-15 12 9h10l12-9-4 15 4 9-17 13z" class="p"/><path d="M14 40l4-18-4-15 12 9h10l12-9-4 15 4 9-17 13zM18 22l13 21 13-21M26 16l5 27 5-27" class="k thin"/><path d="M25.500 25.500h2.200M35 25.500h2.200" class="k"/><path d="M31 41l-2.400-3.200h4.800z" class="k fill"/>',
};
const BOX: Partial<Record<NonNullable<Nudge['draw']>, string>> = { walk: '5 11 54 32', hint: '10 4 42 42', click: '12 5 46 40' };
export const picture = (k: NonNullable<Nudge['draw']>): SVGSVGElement => svg(BOX[k] ?? '4 2 56 44', DRAW[k], 'tell-draw');

/** What she knows about one sign, small: the sign, and under it its sound and meaning, or her own note, or an empty line. */
export function signGloss(s: SignView, px: number, seed = 1): HTMLElement {
  const e = el('span', `gloss ${s.state}`), g = el('span', 'gloss-sign');
  for (const c of s.glyph) g.append(inkGlyph(c, px, { seed: seed++ }));
  e.append(g);
  const t = el('span', 'gloss-text');
  if (s.state === 'known') { if (s.sound) t.append(el('span', 'gloss-sound it', s.sound)); if (s.meaning) t.append(el('span', 'gloss-mean', curly(s.meaning))); }
  else if (s.guess) { if (s.sound) t.append(el('span', 'gloss-sound it', s.sound)); t.append(el('span', 'gloss-guess pencil', asked(s.guess))); }
  else { if (s.sound) t.append(el('span', 'gloss-sound it', s.sound)); t.append(el('span', 'gloss-none', '')); }
  e.append(t);
  return e;
}

/** A sentence that has to break is balanced, and leaves its sheet half empty: the sheet gets as wide as its lines. */
function snug(sheet: HTMLElement, text: HTMLElement): void {
  let a = Infinity, b = -Infinity; for (const w of text.querySelectorAll('.w')) { const r = w.getBoundingClientRect(); if (r.left < a) a = r.left; if (r.right > b) b = r.right; }
  const spare = text.getBoundingClientRect().width - (b - a); if (spare > rem()) sheet.style.maxWidth = `${Math.ceil(sheet.offsetWidth - spare + 3)}px`;
}

export class Teller {
  private readonly line = el('div', 'narr');
  private readonly high = el('div', 'narr high');
  private stop: (() => void) | null = null;
  /** She walks with the keys: then the slip next to a thing says which key uses it. */
  private keys = false;
  constructor(private readonly desk: Desk) {
    for (const l of [this.line, this.high]) { l.setAttribute('role', 'status'); l.setAttribute('aria-live', 'polite'); desk.play.append(l); }
    window.addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) this.keys = true; }, { capture: true, passive: true });
    window.addEventListener('pointermove', (e) => { if (this.keys && (e.pointerType !== 'mouse' || e.movementX || e.movementY)) this.keys = false; }, { passive: true });
  }

  /** One line at a time. A new one takes the place of the old one. high: at the upper edge, because something happens below. */
  narrate(text: string, o: { hold?: number; draw?: NonNullable<Nudge['draw']>; cls?: string; high?: boolean; /** a small line above it: what it is all about */ aim?: string } = {}): Promise<void> {
    if (this.shown && !this.shown.at && this.nudged) { const n = this.shown; this.nudge(null); this.waiting = n; } // one slip at a time: the hint steps aside while somebody tells something
    const after = !!this.stop; this.stop?.(); if (after) for (const l of [this.line, this.high]) for (const old of l.children) old.classList.add('quick');      // two sheets on top of each other are read by nobody
    const d = this.desk, strip = el('div', `narr-strip paper s ${o.cls ?? ''}${after ? ' next' : ''}`, el('i', 'shade')), t = el('span', 'narr-text');
    if (o.draw) strip.append(picture(o.draw));
    if (o.aim) t.append(words(o.aim, 'aim'));
    // Word after word, as somebody says it.
    let i = 0;
    for (const line of sentencesOf(text)) {
      const one = el('span', 'sent'); if (i) t.append(' '); t.append(one);
      for (const w of words(line).childNodes) {
        const parts = w.nodeType === Node.TEXT_NODE ? (w.textContent ?? '').split(/(\s+)/) : [w as HTMLElement];
        for (const p of parts) { if (typeof p === 'string') { if (!p) continue; if (/^\s+$/.test(p)) { one.append(' '); continue; } const s = el('span', 'w', p); s.style.setProperty('--i', String(i++)); one.append(s); } else { const c = p.cloneNode(true) as HTMLElement; c.classList.add('w'); c.style.setProperty('--i', String(i++)); one.append(c); } }
      }
    }
    strip.append(t); (o.high ? this.high : this.line).append(strip); snug(strip, t); d.show(strip); d.lined(true); const free = d.pins.loose(strip);
    return new Promise((done) => {
      let over = false;
      const end = () => { if (over) return; over = true; cancel(); free(); if (this.stop === end) { this.stop = null; if (!this.held) d.lined(false); if (this.waiting) d.after(0.6, () => { if (this.waiting && !this.stop) this.nudge(this.waiting); }); } strip.classList.remove('on'); leave(strip, 'out', 700); done(); };
      const cancel = d.after(o.hold ?? readingTime(text), end);
      this.stop = end;
    });
  }
  hush(): void { this.stop?.(); }
  /** Somebody tells something, or a hint lies there. */
  get talking(): boolean { return !!this.stop || !!this.nudged || !!this.held; }

  // ───────────────────────── nudges
  private nudged: HTMLElement | null = null;
  private nudgePin: Pin | null = null; private nudgeFree: (() => void) | null = null;
  /** What the hint says, and one that waits until the narrator has finished. */ private shown: Nudge | null = null; private waiting: Nudge | null = null;
  nudge(n: Nudge | null): void {
    if (this.nudged) { this.nudged.classList.remove('on'); leave(this.nudged, 'out', 500); if (this.nudgePin) this.desk.pins.free(this.nudgePin); this.nudgeFree?.(); this.nudged = this.nudgePin = this.nudgeFree = null; }
    this.waiting = null; this.shown = n; if (!n) return; if (!n.at && this.stop) { this.shown = null; this.waiting = n; return; }
    // With a finger nobody clicks, and there are no keys. The story has words for that.
    const finger = this.desk.stage.input.touch || (typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches); if (finger && n.draw === 'keys') return;
    const text = finger && n.text === str('nud.walk') ? str('nud.walk.touch') : n.text, draw = finger && n.draw === 'click' ? 'hold' : n.draw;
    const e = el('div', 'nudge paper s', el('i', 'shade')); if (draw) e.append(picture(draw)); e.append(verse(text, 'nudge-text'));
    this.nudged = e;
    if (n.at) this.nudgePin = this.desk.pins.add(e, n.at, { about: 0.5, rank: 1 }); else { e.classList.add('free'); this.desk.play.append(e); this.nudgeFree = this.desk.pins.loose(e); }
    this.desk.show(e);
  }
  /** The fox shows something: its line goes to the upper edge when that is where the line would lie. */
  hint(text: string, at: readonly Anchor[] = [], aim?: string): void {
    const { stage, pins } = this.desk, on = { x: 0, y: 0 }, low = at.some((a) => pins.where(a, on) && on.y > stage.height * 0.62), top = at.some((a) => pins.where(a, on) && on.y < stage.height * 0.2);
    void this.narrate(text, { draw: 'hint', cls: 'fox', hold: readingTime(aim ? `${aim} ${text}` : text) + 1.2, high: low && !top, ...(aim ? { aim } : {}) });
  }

  // ───────────────────────── a word has come back
  label(l: WordLabel): void {
    const d = this.desk, r = rem(), e = el('div', 'label paper t', el('i', 'shade')), sign = el('span', 'label-sign');
    const twice = !!l.kanji && this.desk.pins.stands(l.kanji, l.at); // it stands there in ink already: then only how it sounds and what it means
    if (l.kanji && !twice) for (const [i, c] of [...l.kanji].entries()) sign.append(inkGlyph(c, r * 2.9, { seed: i + 3 }));
    if (l.kanji && !twice) e.append(sign);
    if (l.kana) e.append(ja(l.kana, 'label-kana'));
    e.append(el('span', 'label-mean', curly(l.meaning)), svg('0 0 40 40', '<circle cx="9" cy="20" r="2.6" class="hole"/><path d="M9 20C2 10-4 4-16-2" class="thread"/>', 'label-string'));
    const p = d.pins.add(e, l.at, { about: 0.35, leave: 2, rank: 2 });
    d.show(e);
    d.after((l.seconds ?? 4) + 0.6, () => { e.classList.remove('on'); leave(e, 'out', 800); d.pins.free(p); });
  }

  // ───────────────────────── what the pointer is on
  private slip: HTMLElement | null = null;
  private slipPin: Pin | null = null;
  hover(c: HoverCard | null): void {
    if (this.slip) { this.slip.classList.remove('on'); leave(this.slip, 'out', 160); if (this.slipPin) this.desk.pins.free(this.slipPin); this.slip = this.slipPin = null; }
    if (!c || (!c.label && !c.action && !c.signs?.length)) return;
    const e = el('div', 'slip paper t', el('i', 'shade'));
    if (c.signs?.length) { const row = el('div', 'slip-signs'), px = rem() * (c.signs.length > 4 ? 1.7 : 2.3); const twice = c.signs.length === 1 && (c.signs[0].state === 'known' || !!c.signs[0].guess) && this.desk.pins.stands(c.signs[0].glyph, c.at); c.signs.slice(0, 12).forEach((s, i) => row.append(signGloss(twice ? { ...s, glyph: '' } : s, px, i + 1))); e.append(row); }
    if (c.label || c.action || this.keys) { const t = el('div', 'slip-text'); if (this.keys) t.append(el('span', 'slip-key', 'E')); if (c.label) t.append(words(c.label, 'slip-label')); if (c.action) { const a = el('span', 'slip-act it'); const sign = verbSign(this.desk.game, c.action); if (sign) a.append(inkGlyph(sign, rem() * 1.25, { color: '#8f1f13', weight: 1.2 })); else if (!this.desk.stage.input.touch && !this.keys) a.append(svg('0 0 20 20', '<path d="M4 3l11 8-5 .8 2.700 5-2.300 1.200L7.800 13 4 16z"/>', 'slip-hand')); a.append(c.action); t.append(a); } e.append(t); }
    this.slip = e; this.slipPin = this.desk.pins.add(e, c.at, { about: c.size ?? 0.4, keep: 0.8 });
    this.desk.show(e);
  }
  // ───────────────────────── reading the letter
  private word: HTMLElement | null = null;
  private wordPin: Pin | null = null;
  /** One word of the page: upright as it stands there, its small kana beside it, then sound, meaning, and who gave it to her. */
  readCard(c: ReadCard | null): void {
    if (this.word) { this.word.classList.remove('on'); leave(this.word, 'out', 260); if (this.wordPin) this.desk.pins.free(this.wordPin); this.word = this.wordPin = null; }
    if (!c) return;
    const n = [...c.base].length, px = rem() * (n < 3 ? 2.7 : n < 5 ? 1.9 : 1.45), e = el('div', 'read paper t', el('i', 'shade')), col = el('span', 'read-word'), sign = el('span', 'read-sign');
    let i = 0; for (const g of c.base) { const k = inkGlyph(g, px, { seed: ++i }); const v = verticalForm(g); if (v !== 'plain') k.classList.add(`v-${v}`); sign.append(k); }
    col.append(sign); if (c.kana && c.kana !== c.base) col.append(ja(c.kana, 'read-kana'));
    const t = el('span', 'read-text'); if (c.romaji) t.append(el('span', 'read-sound it', c.romaji)); t.append(words(c.meaning, 'read-mean')); if (c.giver) t.append(words(c.giver, 'read-giver it'));
    e.append(col, t); this.word = e;
    if ('x' in c.at) { const { x, y } = c.at; e.classList.add('pin'); this.desk.world.append(e); const r = rem(), w = this.desk.stage.width; void this.desk.wait(0).then(() => { const b = e.getBoundingClientRect(); e.style.transform = `translate(${Math.max(r, Math.min(w - b.width - r, x - b.width / 2)).toFixed(1)}px,${Math.max(r, y - b.height - r * 0.8).toFixed(1)}px)`; }); } else this.wordPin = this.desk.pins.add(e, c.at, { dy: -0.8 });
    this.desk.show(e);
    if (c.seconds) { const me = e; this.desk.after(c.seconds, () => { if (this.word === me) this.readCard(null); }); }
  }
  private held: HTMLElement | null = null; private freed: (() => void) | null = null;
  /** A line that stays. */
  caption(text: string | readonly [string, string] | null): void {
    const old = this.held; this.held = null; if (old) { old.classList.remove('on'); leave(old, 'out', 700); }
    this.freed?.(); this.freed = null; if (!text) { if (!this.stop) this.desk.lined(false); return; }
    this.stop?.(); this.desk.lined(true);
    const e = el('div', 'narr-strip paper s stay', el('i', 'shade')), pair = typeof text === 'string' ? [text] : text, box = el('span', 'cap-pair'); pair.forEach((t, i) => box.append(words(t, i ? 'b' : 'a'))); e.append(box);
    this.held = e; this.line.append(e); this.desk.show(e); this.freed = this.desk.pins.loose(e);
    if (pair.length > 1) this.desk.after(3.2, () => e.classList.add('second'));
  }
  get calm(): boolean { return settings.calm; }
}
export type { Anchor };
