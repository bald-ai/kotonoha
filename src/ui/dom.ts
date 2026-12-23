/** Small helpers for building the interface. No framework: elements are made once and moved with transform and opacity. */
type Kid = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls;
  for (const k of kids) if (k) e.append(k);
  return e;
}
/** English text that may contain **strong** Japanese: kana and kanji runs are wrapped so that they get the right font and language. */
export function words(text: string, cls = ''): HTMLSpanElement {
  const s = el('span', cls);
  for (const part of text.split(/([\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]+)/)) { if (!part) continue; if (/[\u3000-\u9fff\uff00-\uffef]/.test(part)) s.append(ja(part)); else s.append(part); }
  return s;
}
/** Japanese text. */
export function ja(text: string, cls = '', tag: 'span' | 'div' | 'b' = 'span'): HTMLElement { const e = el(tag, `ja ${cls}`.trim(), text); e.lang = 'ja'; return e; }

const NS = 'http://www.w3.org/2000/svg';
export function svg(viewBox: string, inner: string, cls = ''): SVGSVGElement {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', viewBox); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); s.innerHTML = inner; return s;
}
/** A real button without any browser look. `name` is what a screen reader says and what shows as a tooltip. */
export function button(cls: string, name: string, onClick: (e: MouseEvent) => void, ...kids: Kid[]): HTMLButtonElement {
  const b = el('button', cls, ...kids); b.type = 'button'; if (!b.textContent || kids.some((k) => k instanceof SVGElement || k instanceof HTMLCanvasElement)) b.setAttribute('aria-label', name);
  b.addEventListener('click', onClick); return b;
}
/** Leave without a trace: play the closing animation, then take the element off the page. */
export function leave(e: HTMLElement, cls = 'out', ms = 420): void {
  if (!e.isConnected) return;
  e.classList.add(cls); let gone = false; const end = () => { if (!gone) { gone = true; e.remove(); } };
  setTimeout(end, ms);
}
export const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
