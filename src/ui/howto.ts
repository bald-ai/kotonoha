/**
 * HOW TO PLAY: one sheet. At the top the sentence that is the whole game, below it every rule she has met so far, each with its small drawing (they move one after the other), at the foot the mouse and the keys.
 * What she has not met yet is not there, and nothing says that there is more. From the second act on the acts are slips along the upper edge; the one she is in lies open.
 * Ways in: the first entry of the rest page, the key ?, the small ? at the upper right, and the small drawing in the strip (bus: 'how:open').
 */
import type { GamePort } from '../game/ports';
import { RULES, rulesMet, ruleText, type RuleId } from '../game/rules';
import { str, type StrId } from '../game/strings';
import { store } from '../core/store';
import { inkGlyph } from './brush';
import { LEAF_BOX, leafShape } from './cut';
import { onKeys, type Desk } from './desk';
import { button, el, leave, rem, svg, words } from './dom';
import { loadFonts } from './fonts';
import { inTurn, ruleDrawing } from './howto.draw';
import { knows } from './learn';
import { makePaper } from './paper';

/** Columns and the width of a drawing (rem) for so many rules on a sheet of this shape; under = the sentence stands below its drawing, not beside it. */
export function layout(n: number, wide: boolean, low: boolean): { cols: number; draw: number; under: boolean } {
  if (!wide) return { cols: 1, draw: 8.4, under: false }; if (low) return { cols: 2, draw: 7.6, under: false };
  const [cols, draw, under] = n <= 2 ? [2, 18, true] : n === 3 ? [3, 17, true] : n === 4 ? [2, 13, false] : n <= 6 ? [3, 11.6, true] : n <= 9 ? [3, 9.4, false] : n <= 12 ? [3, 7.2, false] : [5, 6.9, true];
  return { cols, draw, under } as { cols: number; draw: number; under: boolean };
}

/** The pointer with the two red chevrons, as it looks over a film (--cur-watch). */
const HURRY = '<path class="hh-a" d="M4 3L24.400 18 15.600 19.500 20.800 28.200 16.200 30.800 11.200 21.900 4.800 28.200Z"/><path class="hh-c" d="M28.500 21.500l5 5-5 5M35 21.500l5 5-5 5"/>';

/** What she has seen on this page. A rule that has come since then has a small golden leaf, as everything new has. */
const seen = (): { seen: string[] } => ({ seen: [] });
const leaf = leafShape(2), NEW = `<g transform="rotate(38)"><path d="${leaf.rim}" class="nw-line"/><path d="${leaf.blade}" class="nw-leaf"/><path d="${leaf.rib}" class="nw-rib"/></g>`;

export class HowTo {
  private root: HTMLElement | null = null; private shut: (() => void) | null = null;
  constructor(private readonly desk: Desk, private readonly game: GamePort) {}
  get open(): boolean { return this.root !== null; }
  close(): void { this.shut?.(); }

  show(at?: string, then?: () => void): void {
    if (this.root) return; const d = this.desk, free = d.stage.hold('howto'), unlock = d.stage.input.lock('ui'), finger = d.stage.input.touch || (typeof matchMedia !== 'undefined' && matchMedia('(hover: none)').matches);
    void loadFonts(); void makePaper(); const known = store.section('how', seen), news = new Set<string>();
    const here = this.game.map().at ?? null, home = this.game.map().home, met = rulesMet(this.game.places().map((p) => p.id), here), acts = [...new Set<number>(met.map((r) => r.act))];
    if (known.seen.length) for (const r of met) if (!known.seen.includes(r.id)) news.add(r.id); // (the first time everything is new, and nothing needs a mark)
    known.seen = [...new Set([...known.seen, ...met.map((r) => r.id)])]; store.touch();
    let act: number = (at && RULES.find((r) => r.id === at)?.act) || Math.max(0, ...met.filter((r) => r.place === here || r.place === home).map((r) => r.act)) || acts[acts.length - 1] || 1; if (!acts.includes(act)) act = acts[acts.length - 1] ?? 1;
    const root = el('div', 'how'), sheet = el('section', 'how-sheet paper l', el('i', 'shade')), grid = el('div', 'how-grid'), tabs = el('nav', 'how-tabs'), rest = el('p', 'how-first', words(str('how.first'))); this.root = root; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', str('how.title'));
    const fill = (first = false): void => {
      const list = met.filter((r) => r.act === act), W = d.stage.width, H = d.stage.height, wide = W > H && W >= 640, { cols, draw, under } = layout(list.length, wide, wide && H < 480), px = draw * rem(); root.dataset.n = String(list.length); root.classList.toggle('tall', !wide);
      grid.style.setProperty('--cols', String(cols)); grid.style.setProperty('--draw', `${draw}rem`); grid.classList.toggle('big', under); grid.classList.toggle('many', list.length > 12); grid.classList.toggle('steps', list.length === 3 && act === 1); // (the first sheet: one, two, three, that is the game)
      grid.replaceChildren(...list.map((r) => { const e = el('figure', `how-rule${r.id === at ? ' this' : ''}`, el('div', 'how-draw', ruleDrawing(r.id, px, undefined, 0), news.has(r.id) ? svg(LEAF_BOX, NEW, 'how-new') : null), el('figcaption', '', words(ruleText(r.id, finger)))); e.dataset.rule = r.id; return e; }));
      const asked = list.findIndex((r) => r.id === at), fresh = list.findIndex((r) => news.has(r.id)); inTurn([...grid.querySelectorAll('canvas')], Math.max(0, asked < 0 ? fresh : asked)); // (one after the other; what she asked for, or what is new, first)
      rest.classList.toggle('none', acts.length > 1 || list.length > 6); for (const b of tabs.children) (b as HTMLElement).setAttribute('aria-pressed', String((b as HTMLElement).dataset.k === `option:act${act}`)); if (!first) d.sfx('page', { gain: 0.6 });
      if (at) grid.querySelector('.this')?.scrollIntoView({ block: 'nearest' });
    };
    if (acts.length > 1) for (const a of acts) { const b = button('how-tab', str(`how.act${a}` as StrId), () => { if (act !== a) { act = a; fill(); } }, words(str(`how.act${a}` as StrId))); b.dataset.k = `option:act${a}`; tabs.append(b); }
    const key = (k: string): HTMLElement => el('kbd', 'how-key', k), item = (id: StrId, ...k: (Node | null)[]): HTMLElement => el('span', 'how-do', ...k, words(str(id)));
    const foot = el('footer', 'how-foot', item(finger ? 'how.keys.walk.touch' : 'how.keys.walk'), item('how.keys.drag'), item(finger ? 'how.keys.fox.touch' : 'how.keys.fox'), item(finger ? 'how.keys.hurry.touch' : 'how.keys.hurry', svg('0 0 44 36', HURRY, 'how-hurry')), ...(finger ? [] : [item('how.keys.book', key('B')), item('how.keys.menu', key('Esc'))]));
    const close = button('how-close', str('close'), () => this.close(), knows(this.game, '閉') ? inkGlyph('閉', rem() * 1.8, { weight: 1.1 }) : svg('0 0 40 40', '<path d="M10 9c7 6 13 13 20 22M30 9C23 16 17 23 10 31"/>')); close.dataset.k = 'close';
    const go = button('btn how-go', str('pause.go'), () => this.close(), words(str('pause.go'))); go.dataset.k = 'option:go';
    sheet.append(el('div', 'how-in', el('header', 'how-head', words(str('how.title'), 'how-title'), words(str('how.game'), 'how-game')), grid, rest, el('div', 'how-low', foot, go))); root.append(el('div', 'how-frame', tabs, sheet, close)); fill(true); d.full.append(root); d.show(root); d.sfx('open'); d.sfx('page', { delay: 0.2 });
    const off = onKeys((e) => {
      if (e.code === 'Escape' || e.key === '?' || e.code === 'KeyB') { this.close(); return true; }
      if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { const i = acts.indexOf(act) + (e.code === 'ArrowRight' ? 1 : -1); if (acts[i]) { act = acts[i]; fill(); } return true; }
      return (e.code === 'Enter' || e.code === 'Space') && !(document.activeElement instanceof HTMLButtonElement) ? (this.close(), true) : /^(Key[HJEWASD]|ArrowUp|ArrowDown)$/.test(e.code) && acts.length > 0 && !root.classList.contains('tall');
    });
    const size = (): void => fill(true); window.addEventListener('resize', size);
    this.shut = () => { if (this.root !== root) return; this.root = this.shut = null; off(); window.removeEventListener('resize', size); free(); unlock(); root.classList.remove('on'); leave(root, 'out', 480); d.sfx('close'); then?.(); };
    root.addEventListener('pointerdown', (e) => { if (e.target === root || (e.target as HTMLElement).classList.contains('how-frame')) this.close(); });
    void d.wait(0.1).then(() => go.focus({ preventScroll: true }));
  }
}
