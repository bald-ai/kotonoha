/** Small helpers for building the interface. No framework: elements are made once and moved with transform and opacity. */
import { isBlind, shownText } from '../core/blind';
import { isComposed } from '../ink/blindfold';
import { inkGlyph } from './brush';

type Kid = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls;
  for (const k of kids) if (k) e.append(k);
  return e;
}
/** Quotes as a printer sets them: “ ” ‘ ’. The texts of the dictionary are typed with straight ones. */
export const curly = (text: string): string => (/['"]/.test(text) ? text.replace(/(^|[\s([“])'(?=\S)/g, '$1‘').replace(/'/g, '’').replace(/(^|[\s([‘])"(?=\S)/g, '$1“').replace(/"/g, '”') : text);
/** English text that may contain **strong** Japanese: kana and kanji runs are wrapped so that they get the right font and language. */
export function words(text: string, cls = ''): HTMLSpanElement {
  const s = el('span', cls);
  for (const part of curly(text).split(/([\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+)/)) { if (!part) continue; if (/[\u3000-\u9fff\uff00-\uffef]/.test(part)) s.append(ja(part)); else s.append(part); }
  return s;
}
/** The sentences of a text. (No look-behind: older Safaris would refuse the whole file.) */
export const sentencesOf = (text: string): string[] => (text.match(/.*?[.!?…]["”’']?(?=\s|$)|.+$/g) ?? [text]).map((s) => s.trim()).filter(Boolean);
/** English lines break between sentences first: every sentence is a box of its own and only breaks inside when it must. */
export function sentences(text: string, cls = ''): HTMLSpanElement {
  const s = el('span', cls); sentencesOf(text).forEach((t, i) => { if (i) s.append(' '); const w = words(t); w.className = 'sent'; s.append(w); }); return s;
}
/** Like a verse: whole sentences, packed into lines of about `most` letters, so that the paper around them can be exactly as wide as the longest line. */
export function verse(text: string, cls = '', most = 34): HTMLSpanElement {
  const lines: string[] = []; for (const s of sentencesOf(text)) { const last = lines.length - 1; if (last >= 0 && lines[last].length + s.length < most) lines[last] += ` ${s}`; else lines.push(s); }
  const box = el('span', cls); for (const l of lines) { const w = words(l); w.className = 'line'; box.append(w); } return box;
}
/** Japanese text, set in the pencil hand (shapes for learners). Goes through the blindfold table. */
export function ja(text: string, cls = '', tag: 'span' | 'div' | 'b' = 'span'): HTMLElement { const e = el(tag, `ja ${cls}`.trim()); if (isBlind() && [...text].some(isComposed)) for (const c of text) e.append(isComposed(c) ? painted(c) : shownText(c)); else e.append(shownText(text)); e.lang = 'ja'; return e; }
/** Blindfold only: a sign that no font has, as large as the letters beside it. */
const painted = (c: string): HTMLElement => { const g = inkGlyph(c, 48); g.style.width = g.style.height = '1.24em'; g.style.margin = '-.12em'; return g; };

const NS = 'http://www.w3.org/2000/svg';
export function svg(viewBox: string, inner: string, cls = ''): SVGSVGElement {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', viewBox); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); if (cls.includes('stretch')) s.setAttribute('preserveAspectRatio', 'none'); s.innerHTML = inner; return s;
}
/** The button the pointer went down on. A finger that opens something right under itself sends its click there (the browser aims it when the finger has left): that click was never meant. */
let pressed: Element | null = null;
if (typeof window !== 'undefined') window.addEventListener('pointerdown', (e) => { pressed = e.target instanceof Element ? e.target.closest('button') : null; }, { capture: true, passive: true });
/** A real button without any browser look. `name` is what a screen reader says and what shows as a tooltip. */
export function button(cls: string, name: string, onClick: (e: MouseEvent) => void, ...kids: Kid[]): HTMLButtonElement {
  const b = el('button', cls, ...kids); b.type = 'button'; if (!b.textContent || kids.some((k) => k instanceof SVGElement || k instanceof HTMLCanvasElement)) b.setAttribute('aria-label', name);
  b.addEventListener('click', (e) => { if (e.detail > 0 && pressed !== b) return; onClick(e); }); return b; // (detail 0: a key, or a click() from code)
}
/** Leave without a trace: play the closing animation, then take the element off the page. */
export function leave(e: HTMLElement, cls = 'out', ms = 420): void {
  if (!e.isConnected) return;
  e.classList.add(cls); let gone = false; const end = () => { if (!gone) { gone = true; e.remove(); } };
  setTimeout(end, ms);
}
export const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** Her own note, as a question: 'tree' and 'tree?' both show as tree? */
export const asked = (note: string): string => (/[?？]\s*$/.test(note) ? note : `${note}?`);
/** One rem in CSS pixels: 16 at 1280 x 720, 24 at 1080p. Ask when something is built, never per frame. */
export const rem = (): number => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
