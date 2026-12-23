/**
 * The page of the letter, set in the DOM: upright columns from right to left (or lying lines for small windows), brushed signs, small kana
 * beside the kanji, every word can be touched, and the pleat that hides three lines. The last scene draws its own page in the world; this one
 * is for the giver, who reads the letter before she does, and for anybody who needs the page flat.
 *
 *   const page = new LetterPage({ gift: gift(), fold: 'open', furigana: true, word: (t, el) => … });  host.append(page.root)
 */
import { keep } from '../core/keep';
import { LETTER, lineText, signature, type LetterLine, type LetterToken } from '../lang/letter';
import { verticalForm } from '../lang/kana';
import { drawNote, noteHeight } from './pad';
import { el, svg, words } from './dom';
import type { Gift } from './gift';
import { inkLater } from './later';

export interface LetterOptions {
  gift: Gift;
  /** shut: one dark line between "the moon is beautiful" and "it's cold". */ fold?: 'shut' | 'open';
  /** lying lines instead of upright columns */ lying?: boolean;
  furigana?: boolean; english?: boolean;
  /** She touches a word. */ word?: (t: LetterToken, line: LetterLine, box: HTMLElement) => void;
  /** Edge of one sign in CSS pixels. */ size?: number;
}
/** What the letter can invite her to: as it stands in the letter, and in English. */
export const DRINK: Record<string, readonly [string, string]> = { コーヒー: ['コーヒー', 'coffee'], ココア: ['ココア', 'cocoa'], おちゃ: ['おちゃ', 'tea'], ワイン: ['ワイン', 'wine'], ビール: ['ビール', 'beer'] };
/** Line 11 with the drink he has chosen. */
export function letterLines(g: Gift): readonly LetterLine[] { const d = DRINK[g.drink]; if (!d || g.drink === 'コーヒー') return LETTER; return LETTER.map((l) => (l.id !== 'l11' ? l : { ...l, english: l.english.replace('some coffee', g.drink === 'ビール' ? 'a beer' : `some ${d[1]}`), tokens: l.tokens.map((t) => (t.word === 'koohii' || t.text === 'コーヒー' ? { ...t, text: d[0], kana: d[0], romaji: '', gloss: d[1] } : t)) })); }

export class LetterPage {
  readonly root: HTMLElement;
  private readonly size: number;
  constructor(private readonly o: LetterOptions) {
    this.size = o.size ?? 30; const page = el('div', `lt${o.lying ? ' lying' : ''}${o.furigana ? ' furi' : ''}`), sheet = el('div', 'lt-sheet paper l', el('i', 'shade')), cols = el('div', 'lt-cols'); this.root = page; page.style.setProperty('--px', `${this.size}px`);
    for (const l of letterLines(o.gift)) { const c = this.line(l); if (l.fold) c.classList.add('lt-in'); if (l.id === 'l8') cols.append(this.pleat()); cols.append(c); }
    const s = signature(o.gift.from, o.gift.fromKana ? { override: o.gift.fromKana } : {}), foot = el('div', 'lt-line lt-foot'); foot.append(this.signs(s.text, this.size * 0.92)); cols.append(foot); if (o.english) foot.append(el('span', 'lt-en it', s.english[0]));
    sheet.append(cols); page.append(sheet); this.fold(o.fold ?? 'shut');
  }
  fold(how: 'shut' | 'open'): void { this.root.classList.toggle('open', how === 'open'); }
  get isOpen(): boolean { return this.root.classList.contains('open'); }
  /** The dark line of the pleat. She opens it herself. */
  private pleat(): HTMLElement { const b = el('button', 'lt-pleat'); b.type = 'button'; b.setAttribute('aria-label', '…'); b.dataset.k = 'option:fold'; b.addEventListener('click', () => this.fold(this.isOpen ? 'shut' : 'open')); return b; }
  private signs(text: string, px: number, seed = 1): HTMLElement { const w = el('span', 'lt-signs'); w.lang = 'ja'; for (const c of text) { const k = inkLater(c, px, { seed: (seed = (seed * 7 + 3) % 97), thirst: 0.45 }); const v = verticalForm(c); if (v !== 'plain') k.classList.add(`v-${v}`); w.append(k); } return w; }
  private line(l: LetterLine): HTMLElement {
    const c = el('div', 'lt-line'); let n = l.id.charCodeAt(1) * 3; c.dataset.line = l.id; const row = el('span', 'lt-row'); row.setAttribute('aria-label', lineText(l));
    for (const t of l.tokens) {
      if (!t.word) { row.append(this.signs(t.text, this.size, n++)); continue; }
      const b = el(this.o.word ? 'button' : 'span', 'lt-word'); if (b instanceof HTMLButtonElement) { b.type = 'button'; b.dataset.k = `word:${t.word}`; b.setAttribute('aria-label', `${t.text}, ${t.gloss}`); b.addEventListener('click', () => this.o.word!(t, l, b)); }
      // Small kana sit beside exactly the signs they belong to: 読(よ)む.
      let rest = t.text; for (const [base, small] of t.ruby ?? []) { const i = rest.indexOf(base); if (i > 0) b.append(this.signs(rest.slice(0, i), this.size, n++)); const r = el('span', 'lt-ruby', this.signs(base, this.size, n++)); const rt = el('span', 'lt-rt ja', small); rt.lang = 'ja'; r.append(rt); b.append(r); rest = rest.slice(i + base.length); }
      if (rest) b.append(this.signs(rest, this.size, n++)); row.append(b);
    }
    c.append(row); if (this.o.english) c.append(el('span', 'lt-en it', l.english)); return c;
  }
}
/** The back of the page: his words, by hand or typed, or one red paw print. */
export function letterBack(g: Gift, width: number): HTMLElement {
  const page = el('div', 'lt lt-back'), sheet = el('div', 'lt-sheet paper l', el('i', 'shade')); page.append(sheet);
  if (g.drawing.length) { const h = Math.max(0.3, noteHeight(g.drawing) + 0.04), k = Math.min(3, Math.max(1, devicePixelRatio || 1)), c = el('canvas', 'lt-note'); c.width = Math.round(width * k); c.height = Math.round(width * h * k); c.style.width = `${width}px`; c.style.height = `${width * h}px`; const paint = (): void => drawNote(c.getContext('2d', { willReadFrequently: true })!, g.drawing, 0, 0, width * k); paint(); keep(c, paint); sheet.append(c); }
  if (g.note) sheet.append(el('p', 'lt-typed pencil', words(g.note)));
  if (!g.drawing.length && !g.note) sheet.append(svg('0 0 100 100', '<path class="paw" d="M50 47c14 0 27 13 27 26 0 9-7 13-15 11-5-1-8-2-12-2s-7 1-12 2c-8 2-15-2-15-11 0-13 13-26 27-26zM22 33c6-1 11 5 12 12s-2 13-8 13-12-6-12-13 3-11 8-12zM40 14c7-1 11 6 11 14s-4 14-10 14-10-6-10-14 4-13 9-14zM60 14c-7-1-11 6-11 14s4 14 10 14 10-6 10-14-4-13-9-14zM78 33c-6-1-11 5-12 12s2 13 8 13 12-6 12-13-3-11-8-12z"/>', 'lt-paw'));
  return page;
}
