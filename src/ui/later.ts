/** Ink that dries in its own time: the canvas is there at once, the drawing follows in small portions so that a page full of signs never blocks a frame. */
import { inkGlyph, type BrushOptions } from './brush';

const queue: { box: HTMLElement; char: string; size: number; o: BrushOptions }[] = [];
let running = false;
function drain(): void {
  const t = performance.now();
  while (queue.length && performance.now() - t < 7) { const j = queue.shift()!; if (!j.box.isConnected && queue.length > 60) continue; const c = inkGlyph(j.char, j.size, j.o); j.box.append(c); requestAnimationFrame(() => j.box.classList.add('dry')); }
  if (queue.length) requestAnimationFrame(drain); else running = false;
}
/** A box of `size` CSS pixels; the sign appears in it a moment later. */
export function inkLater(char: string, size: number, o: BrushOptions = {}): HTMLElement {
  const box = document.createElement('span'); box.className = 'wet'; box.style.width = box.style.height = `${size}px`;
  queue.push({ box, char, size, o }); if (!running) { running = true; requestAnimationFrame(drain); }
  return box;
}
/** Several signs in a row. */
export function inkWord(text: string, size: number, o: BrushOptions = {}): HTMLElement {
  const w = document.createElement('span'); w.className = 'ink-word'; w.lang = 'ja'; w.setAttribute('role', 'img'); w.setAttribute('aria-label', text);
  let i = 0; for (const c of text) w.append(inkLater(c, size, { ...o, seed: (o.seed ?? 1) + i++ }));
  return w;
}
/** Nobody will see the rest: the page was closed. */
export function forgetLater(): void { queue.length = 0; }
