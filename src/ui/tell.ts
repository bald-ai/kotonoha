/**
 * The quiet voices: the narrator's line, what the fox is up to, the label of a word that has come back, and the slip that appears next to whatever the pointer is on. None of them ever
 * blocks her. What she is to do stands somewhere else, and looks like nothing else: the ribbon (todo.ts).
 */
import type { Anchor, HoverCard, Nudge, ReadCard, SignView, WordLabel } from '../game/ports';
import { inkGlyph } from './brush';
import { readingTime, type Desk } from './desk';
import { asked, curly, el, ja, leave, rem, sentencesOf, svg, words } from './dom';
import type { Pin } from './pins';
import { verticalForm } from '../lang/kana';
import { verbSign } from './learn';
import { settings } from './settings';
import { carded } from './news';
import { cardSeconds, Turns } from './turns';
import { cardSays } from './voices';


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
    this.thread.removeAttribute('viewBox'); desk.world.prepend(this.thread); desk.stage.late.push((dt) => this.tick?.(Math.min(0.1, dt / (desk.stage.pace || 1)))); desk.stage.late.push((dt) => this.turns.update(Math.min(0.1, dt / (desk.stage.pace || 1)), { covered: desk.full.childElementCount > 0, moving: desk.moving(), busy: desk.doing(), clicks: desk.stage.input.presses ?? 0 })); // (a film that somebody hurries on runs three times as fast; nobody reads three times as fast)
    window.addEventListener('keydown', (e) => { if (/^(Arrow|Key[WASD]$)/.test(e.code)) this.keys = true; }, { capture: true, passive: true });
    window.addEventListener('pointermove', (e) => { if (this.keys && (e.pointerType !== 'mouse' || e.movementX || e.movementY)) this.keys = false; }, { passive: true });
  }

  /**
   * One line at a time. The sheet stays until it can have been read, and only calm seconds count (the best sentence of the opening stood there while the camera moved and signs flew: "I nearly missed
   * it"). No film gets longer by it: the promise is kept after `hold`, as the scene has asked; only the paper stays, and a line that follows at once waits for it, three seconds at most. Whoever has
   * clicked meanwhile is answered at once.
   */
  narrate(text: string, o: Parameters<Teller['line_']>[1] = {}): Promise<void> {
    const i = this.desk.stage.input, t = this.desk.stage.script.time; if (!this.stop || this.unread <= 0 || (i.presses ?? 0) !== this.pressed) return this.line_(text, o);
    return (async () => { while (this.stop && this.unread > 0 && (i.presses ?? 0) === this.pressed && this.desk.stage.script.time - t < 3) await this.desk.wait(0.1); await this.line_(text, o); })();
  }
  /** Calm seconds she still needs for the line that stands there; what it does every frame. */ private unread = 0; private pressed = 0; private tick: ((dt: number) => void) | null = null;
  /** A new one takes the place of the old one. high: at the upper edge, because something happens below. */
  private line_(text: string, o: { hold?: number; draw?: NonNullable<Nudge['draw']>; cls?: string; high?: boolean; /** a small line above it: what it is all about */ aim?: string } = {}): Promise<void> {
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
      const hold = o.hold ?? readingTime(text); let over = false, due = false, late = 0;
      const end = () => { if (over) return; over = true; cancel(); free(); if (this.stop === end) { this.stop = null; this.tick = null; this.unread = 0; if (!this.held) d.lined(false); } strip.classList.remove('on'); leave(strip, 'out', 700); done(); };
      const cancel = d.after(hold, () => { due = true; done(); if (this.unread <= 0) end(); });
      this.stop = end; this.since = d.stage.script.time; this.pressed = d.stage.input.presses ?? 0; this.unread = Math.min(hold, 60) === hold ? readingTime(text) * 0.85 : 0; this.tick = (dt) => { if (!d.moving()) this.unread -= dt; if (due && (late += dt) && (this.unread <= 0 || late > 4)) end(); };
    });
  }
  hush(): void { this.stop?.(); }
  /** Somebody tells something. */
  get talking(): boolean { return !!this.stop || !!this.held; }
  private since = -99;
  /** For so many seconds somebody has been telling her this line; long ago = nobody does. */
  get told(): number { return this.stop ? this.desk.stage.script.time - this.since : 99; }

  /** The fox shows something: its line goes to the upper edge when that is where the line would lie. */
  hint(text: string, at: readonly Anchor[] = [], aim?: string): void {
    const { stage, pins } = this.desk, on = { x: 0, y: 0 }, low = at.some((a) => pins.where(a, on) && on.y > stage.height * 0.62), top = at.some((a) => pins.where(a, on) && on.y < stage.height * 0.2);
    void this.narrate(text, { draw: 'hint', cls: 'fox', hold: readingTime(aim ? `${aim} ${text}` : text) + 1.2, high: low && !top, ...(aim ? { aim } : {}) });
  }

  // ───────────────────────── a word has come back
  /**
   * THE CARD, the moment in which she learns: the sign large, what it means, and small below it what it says, alone and in company (voices.ts), calm, near the thing and never on it. ONE AT A TIME,
   * and after the world has answered (turns.ts); a word that would be told too late is only in the notebook. It lies on nothing that matters and nothing lies on it; when there is no room beside its thing it takes the nearest free place, and a thread leads to the thing
   * (pins.ts, stays). It stays as long as it takes to read it aloud once, also when a film begins; the pointer on it keeps it, a click pins it, the next click lets it go. Then it flies into the
   * notebook: that is how one understands what the notebook is, and the notebook opens at this very word (news.ts).
   */
  label(l: WordLabel): void { carded(l); const p = this.desk.pins, seen = p.sees(l.at); this.turns.add({ key: `${l.kanji ?? ''} ${l.kana ?? ''} ${l.meaning}`, seconds: cardSeconds(l), gone: () => seen && !p.sees(l.at), show: () => this.card(l) }); }
  private readonly turns = new Turns();
  /** She walks on to another place: what has not been told yet stands in the notebook. */
  left(): void { this.turns.leave(); this.mine?.drift(); }
  /** She looks into the notebook. */
  read(): void { this.turns.clear(); }
  private mine: Pin | null = null;
  private readonly thread = svg('0 0 1 1', '<path class="th-halo"/><path class="th-line"/><circle class="th-knot" r="3.4"/>', 'card-thread');
  private readonly tied = [0, 0, 0, 0];
  private tie(on: boolean, x = 0, y = 0, tx = 0, ty = 0): void {
    this.thread.classList.toggle('on', on); const t = this.tied; if (!on || (Math.abs(t[0] - x) + Math.abs(t[1] - y) + Math.abs(t[2] - tx) + Math.abs(t[3] - ty) < 0.8)) return; t[0] = x; t[1] = y; t[2] = tx; t[3] = ty;
    const n = (v: number): string => v.toFixed(1), d = `M${n(x)} ${n(y)}Q${n((x + tx) / 2)} ${n((y + ty) / 2 + Math.hypot(tx - x, ty - y) * 0.12)} ${n(tx)} ${n(ty)}`, [halo, line, knot] = this.thread.children; // (it hangs a little, as threads do)
    halo.setAttribute('d', d); line.setAttribute('d', d); knot.setAttribute('cx', n(tx)); knot.setAttribute('cy', n(ty));
  }
  private card(l: WordLabel): (quick: boolean) => void {
    const d = this.desk, r = rem(), k = innerHeight <= 480 ? 0.72 : innerWidth <= 560 ? 0.8 : 1, e = el('div', 'label'), card = el('div', 'card paper s', el('i', 'shade')), sign = el('span', 'label-sign'), text = el('span', 'label-text'), big = l.kanji ?? l.kana ?? '';
    for (const [i, c] of [...big].entries()) sign.append(inkGlyph(c, r * k * (big.length > 3 ? 3 : big.length > 1 ? 4 : 5), { seed: i + 3 }));
    const says = cardSays(l.kanji, l.kana); text.append(el('span', `label-mean${l.meaning.length > 15 ? ' long' : ''}`, curly(l.meaning)), ...(says ? [says] : []));
    card.append(sign, text, svg('0 0 24 34', '<path d="M12 12L14.500 32" class="ld-steel"/><circle cx="11.500" cy="8.500" r="7" class="ld-head"/><path d="M8 6.500c1-1.800 2.600-2.400 4.200-2.300" class="ld-glint"/>', 'label-pin')); e.append(card);
    let gone = false; const p = d.pins.add(e, l.at, { about: 0.35, leave: 2, rank: 3, stays: true, tie: (on, x, y, tx, ty) => { if (!gone) this.tie(on, x, y, tx, ty); } }); this.mine = p; d.show(e); d.sfx('card');
    card.addEventListener('pointerenter', (x) => { if (x.pointerType !== 'touch') this.turns.over(true); }); card.addEventListener('pointerleave', () => this.turns.over(false));
    card.addEventListener('click', () => { const on = this.turns.pin(); e.classList.toggle('held', on); d.sfx(on ? 'tick' : 'leaf', { gain: 0.5 }); });
    return (quick) => {
      const book = d.play.querySelector('.mark-book'), a = card.getBoundingClientRect(), b = book?.getBoundingClientRect(), end = (): void => { d.pins.free(p); e.remove(); d.kept?.(); }; e.classList.remove('held'); e.classList.add('going'); gone = true; this.tie(false); /* (the thread goes first: it hung there alone until the next card came) */
      if (quick || !b || settings.calm || !a.width) { e.classList.remove('on'); setTimeout(end, 320); return; }
      const x = b.left + b.width / 2 - (a.left + a.width / 2), y = b.top + b.height / 2 - (a.top + a.height / 2); d.sfx('keep', { pan: ((a.left + a.width / 2) / d.stage.width) * 1.4 - 0.7, to: -0.7 });
      const m = card.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(x * 0.45).toFixed(1)}px,${(y * 0.45 - r * 5).toFixed(1)}px) rotate(-7deg) scale(.62)`, opacity: 1, offset: 0.5 }, { transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(4deg) scale(.1)`, opacity: 0.5 }], { duration: 640, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
      let over = false; const done = (): void => { if (!over) { over = true; end(); } }; m.onfinish = done; setTimeout(done, 900);
    };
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
