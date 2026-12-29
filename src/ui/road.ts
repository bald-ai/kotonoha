/**
 * HOW FAR IS IT? He asked how long the game is, so the game had not told him. The road of lamps from the first evening, once more, as a small drawing: one lamp for every place of the road, those she has reached are lit.
 *   between two places   it lies on the white paper that is there anyway while the next place is made. One lamp more goes on, with its note from the first evening, and it is gone as the next picture opens: it never costs a moment
 *   the pause page       the same drawing, and the number in plain words: "Place 4 of 18"
 * A long way round has no lamp of its own (nobody needs it), and whoever walks back to a place sees nothing of this.
 */
import { bus } from '../core/events';
import type { GamePort } from '../game/ports';
import { str } from '../game/strings';
import type { Desk } from './desk';
import { el, svg, words } from './dom';

/** From the foot of the mountain in bends up to the summit, `n` points, equally far from one another. */
function bends(n: number): readonly (readonly [number, number, number])[] {
  const at = (t: number): [number, number] => [120 + (47 * (1 - t) ** 0.85 + 1.5) * Math.sin(Math.PI * (0.62 + 3.55 * t)), 135 - 107 * t ** 0.94], fine: [number, number][] = [], far = [0];
  for (let i = 0; i <= 240; i++) { fine.push(at(i / 240)); if (i) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1])); }
  let k = 0; return Array.from({ length: n }, (_, i) => { const want = (far[240] * i) / Math.max(1, n - 1); while (k < 240 && far[k] < want) k++; return [fine[k][0], fine[k][1], k / 240] as const; });
}
/** The mountain and its road, `at` of `of` lamps lit. fresh: the last of them goes on when the element gets the class `go`. */
export function roadDraw(at: number, of: number, o: { readonly fresh?: boolean; readonly small?: boolean } = {}): SVGElement {
  const f = (x: number): string => x.toFixed(1), way = bends(60).map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join(''), big = o.small ? 1.32 : 1;
  const lamps = bends(of).map(([x, y, t], i) => { const r = (4.7 - 1.7 * t) * big, on = i < at, last = i === at - 1; return `<g transform="translate(${f(x)} ${f(y)})"><circle class="rd-off" r="${f(r)}"/>${on ? `<g class="rd-on${last ? ' rd-here' : ''}${last && o.fresh ? ' rd-new' : ''}"><circle class="rd-halo" r="${f(r * 2.5)}"/><circle class="rd-lamp" r="${f(r)}"/></g>` : ''}</g>`; }).join('');
  return svg('0 0 240 152', `<path class="rd-hill" d="M6 141C40 136 62 113 84 79S107 28 119 15c13 12 21 38 41 66s43 51 74 59"/><path class="rd-way" d="${way}"/><path class="rd-star" d="M120 2.500l1.700 5.300 5.300 1.700-5.300 1.700-1.700 5.300-1.700-5.300-5.300-1.700 5.300-1.700z"/>${lamps}`, 'rd');
}
/** The number in plain words. */
export const roadText = (at: number, of: number): string => (at > 0 ? str('way.at', { n: String(at), of: String(of) }) : str('way.start', { of: String(of) }));

/** The notes of the lanterns on the first evening, from below upwards (scenes/prologue.ts, UP): every place has its own. */
const NOTE = [-12, -8, -5, -3, 0, 4, 7, 9, 12, 16, 19, 21, 24] as const;

export class Road {
  private e: HTMLElement | null = null; private at = 0;
  constructor(private readonly desk: Desk, private readonly game: GamePort, private readonly night: () => boolean) {
    bus.on('scene:leave', (e) => { const w = e.cut ? undefined : this.game.way?.(e.to); if (w?.fresh) this.cross(w.at, w.of); });
    bus.on('scene:enter', () => this.away());
  }
  private cross(at: number, of: number): void {
    const d = this.desk, e = el('div', this.night() ? 'road dark' : 'road', roadDraw(at, of, { fresh: true }), words(roadText(at, of), 'rd-text')); e.setAttribute('aria-hidden', 'true');
    this.e?.remove(); this.e = e; this.at = performance.now(); d.full.append(e);
    setTimeout(() => { if (this.e === e) e.classList.add('on'); }, 520); setTimeout(() => { if (this.e === e) this.light(e, at, of); }, 900);
  }
  private light(e: HTMLElement, at: number, of: number): void { if (e.classList.contains('go')) return; e.classList.add('go'); this.desk.sfx('ding', { pitch: NOTE[Math.round(((at - 1) / Math.max(1, of - 1)) * (NOTE.length - 1))], gain: 0.42 }); }
  /** The next picture opens (it takes a second and a quarter for that): the drawing goes with the paper. */
  private away(): void {
    const e = this.e; if (!e) return; this.e = null; if (performance.now() - this.at < 900) e.classList.add('on', 'go');
    e.classList.add('off'); setTimeout(() => e.remove(), 900);
  }
}
