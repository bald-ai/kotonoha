/**
 * What is always there while she plays: the seal of the notebook and the courier's bag at the lower left, a small mark for a rest at the upper right.
 * They get out of the way in cutscenes, and answer when something goes into them.
 */
import { bus } from '../core/events';
import type { Anchor, GamePort, LeafView } from '../game/ports';
import { str } from '../game/strings';
import { inkGlyph } from './brush';
import { leafShape, sealPath } from './cut';
import type { Desk } from './desk';
import { button, el, rem, svg } from './dom';
import { flyLeaf, leafFace } from './hand';
import { fresh, ready } from './print/prints';
import { knows } from './learn';

const BAG = '<path class="bg-strap" d="M20 34C24 8 60 2 78 30"/><path class="bg-back" d="M12 36c20-8 58-8 78-1l4 46c-22 9-64 9-86 0z"/><path class="bg-peek" d="M34 40C30 22 40 12 52 8c4 12 2 24-6 34z"/><path class="bg-flap" d="M10 35c22-8 60-8 82-1l-3 26c-20 9-56 10-76 1z"/><path class="bg-line" d="M12 36c20-8 58-8 78-1l4 46c-22 9-64 9-86 0zM10 35l3 26c20 9 56 8 76-1l3-26M20 34C24 8 60 2 78 30"/><path class="bg-knot" d="M46 58c2-5 11-5 12 0s-1 11-6 11-8-6-6-11z"/>';

export class Marks {
  readonly root = el('div', 'marks');
  readonly book: HTMLButtonElement; readonly bag: HTMLButtonElement; readonly menu: HTMLButtonElement;
  /** Out of a close view: a stroke of the brush that turns back. */ readonly out: HTMLButtonElement;
  constructor(private readonly desk: Desk, private readonly game: GamePort, on: { book(): void; bag(): void; menu(): void; out(): void }) {
    const leaf = leafShape(2);
    /** Something new in it: a small golden leaf has landed on it. */
    const fresh = (x: number, y: number, turn: number): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(.215)"><g class="mk-new"><path d="${leaf.rim}" class="nw-line"/><path d="${leaf.blade}" class="nw-leaf"/><path d="${leaf.rib}" class="nw-rib"/></g></g>`;
    this.book = button('mark mark-book', str('book.title'), on.book, svg('0 0 100 100', `<path class="se-shade" d="${sealPath(21, 11)}"/><path class="se-ink" d="${sealPath(21, 11)}"/><path class="se-cut" d="M12 12h76v76H12z"/><g transform="translate(49 53) rotate(18) scale(.36)"><path d="${leaf.blade}" class="se-leaf"/><path d="${leaf.rib}" class="se-rib"/><path d="${leaf.veins}" class="se-vein"/><path d="${leaf.stem}" class="se-stem"/></g>${fresh(90, 10, 38)}`));
    this.bag = button('mark mark-bag', str('hud.bag'), on.bag, svg('0 0 102 92', BAG + fresh(84, 18, 52)));
    this.menu = button('mark mark-menu', str('hud.menu'), on.menu, svg('0 0 100 100', '<path class="mn-paper" d="M50 5C78 3 97 24 95 51S77 97 49 95 4 77 6 48 22 7 50 5z"/>'));
    this.menu.append(el('span', 'mn-sign'));
    this.out = button('mark mark-out none', str('hud.out'), on.out, svg('0 0 100 100', '<path class="mn-paper" d="M50 5C78 3 97 24 95 51S77 97 49 95 4 77 6 48 22 7 50 5z"/><path class="ou-ink" d="M27 47C35 41 41 34 45 26M27 47C34 52 40 58 44 66M29 47.500C45 44 64 43 71 53C76 61 71 72 58 74"/>'));
    this.book.dataset.k = 'book'; this.bag.dataset.k = 'bag'; this.menu.dataset.k = 'menu'; this.out.dataset.k = 'leave';
    this.root.append(this.out, el('div', 'marks-low', this.book, this.bag), this.menu); desk.play.append(this.root);
    bus.on('book:changed', () => this.refresh()); this.refresh();
  }
  private had = false; private readonly told = new Set<string>();
  /** As soon as she knows 休, the button says it (docs/LANGUAGE.md §4: the interface learns with her). */
  refresh(): void {
    const rest = knows(this.game, '休'), s = this.menu.querySelector('.mn-sign')!, want = rest ? '休' : '||';
    if (s.getAttribute('data-now') !== want) { s.setAttribute('data-now', want); s.replaceChildren(rest ? inkGlyph('休', rem() * 1.75, { weight: 1.15 }) : svg('0 0 40 40', '<path d="M13 8c2-1 4 0 4 2l-1 21c0 2-4 2-4 0zM24 8c2-1 4 0 4 2l-1 21c0 2-4 2-4 0z"/>')); }
    const leaves = this.game.leaves(); this.bag.classList.toggle('empty', !leaves.length);
    // The first evening she carries nothing yet: a mark comes when there is something in it.
    this.bag.classList.toggle('none', !leaves.length && !this.had); this.book.classList.toggle('none', !this.game.book().some((p) => p.words.length)); this.had ||= leaves.length > 0; this.bag.classList.toggle('new', leaves.some((l) => l.isNew));
    this.printed();
  }
  /** In a close view all marks stand in one row at the upper left, with the way out. */
  wayOut(on: boolean): void { this.out.classList.toggle('none', !on); this.out.disabled = !on; this.desk.play.classList.toggle('close', on); this.desk.pins.close = on; }
  show(on: boolean): void { this.root.classList.toggle('on', on); this.desk.pins.marks = on; if (on) this.printed(); }
  /** A sheet has come from the printer (src/ui/print): the notebook stirs, once for each. Never in a scene, least of all in the last one: it waits until the marks are back. */
  private printed(): void {
    if (!this.root.classList.contains('on')) return; const come = ready(this.game).filter((x) => fresh(x.id) && !this.told.has(x.id)); if (!come.length) return;
    for (const x of come) this.told.add(x.id); this.bump(this.book); this.book.classList.add('new'); this.desk.sfx('page', { gain: 0.5 });
  }
  private bump(b: HTMLElement): void { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  /** A leaf comes out of the world and goes into the bag. */
  async gained(leaf: LeafView, from?: Anchor): Promise<void> {
    const d = this.desk, p = { x: d.stage.width / 2, y: d.stage.height * 0.45 }, r = this.bag.getBoundingClientRect(), size = rem() * 7.3;
    if (from) d.pins.where(from, p);
    d.sfx('leaf');
    const face = leafFace(leaf, this.game.lookup(leaf.glyph), size);
    await flyLeaf(d, face, size, p.x, p.y, r.left + r.width / 2, r.top + r.height * 0.3, 0.35, 0.34, 980);
    this.bump(this.bag); this.refresh();
  }
  /** The wind has agreed: the word is stamped into the book. */
  confirmed(): void { this.desk.sfx('stamp', { gain: 0.7 }); this.bump(this.book); this.book.classList.add('new'); }
  read(): void { this.book.classList.remove('new'); }
}
