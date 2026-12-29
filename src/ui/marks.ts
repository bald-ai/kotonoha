/**
 * What is always there while she plays: the seal of the notebook and the courier's bag at the lower left, a small mark for a rest at the upper right.
 * They get out of the way in cutscenes, and answer when something goes into them.
 */
import { bus } from '../core/events';
import { store } from '../core/store';
import type { GamePort } from '../game/ports';
import { str } from '../game/strings';
import { inkGlyph } from './brush';
import { leafShape, sealPath } from './cut';
import type { Desk } from './desk';
import { button, el, rem, svg } from './dom';
import { fresh, ready } from './print/prints';
import { knows } from './learn';
import { compare } from './news';
import { settings } from './settings';

const BAG = '<path class="bg-strap" d="M20 34C24 8 60 2 78 30"/><path class="bg-back" d="M12 36c20-8 58-8 78-1l4 46c-22 9-64 9-86 0z"/><path class="bg-peek" d="M34 40C30 22 40 12 52 8c4 12 2 24-6 34z"/><path class="bg-flap" d="M10 35c22-8 60-8 82-1l-3 26c-20 9-56 10-76 1z"/><path class="bg-line" d="M12 36c20-8 58-8 78-1l4 46c-22 9-64 9-86 0zM10 35l3 26c20 9 56 8 76-1l3-26M20 34C24 8 60 2 78 30"/><path class="bg-knot" d="M46 58c2-5 11-5 12 0s-1 11-6 11-8-6-6-11z"/>';

/** How often she has to open the bag or the notebook until its name goes. */
const NAMED = 3;

export class Marks {
  readonly root = el('div', 'marks');
  readonly book: HTMLButtonElement; readonly bag: HTMLButtonElement; readonly menu: HTMLButtonElement; readonly how: HTMLButtonElement;
  /** Out of a close view: a stroke of the brush that turns back. */ readonly out: HTMLButtonElement;
  constructor(private readonly desk: Desk, private readonly game: GamePort, on: { book(): void; bag(): void; menu(): void; how(): void; out(): void }) {
    const leaf = leafShape(2), named = (id: 'hud.bag' | 'book.title', go: () => void): (() => void) => () => { const k = `opened.${id}`; if (store.num(k) < NAMED) store.add(k); go(); this.named(); };
    /** Something new in it: a small golden leaf has landed on it. */
    const fresh = (x: number, y: number, turn: number): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(.215)"><g class="mk-new"><path d="${leaf.rim}" class="nw-line"/><path d="${leaf.blade}" class="nw-leaf"/><path d="${leaf.rib}" class="nw-rib"/></g></g>`;
    this.book = button('mark mark-book', str('book.title'), named('book.title', on.book), svg('0 0 100 100', `<path class="se-shade" d="${sealPath(21, 11)}"/><path class="se-ink" d="${sealPath(21, 11)}"/><path class="se-cut" d="M12 12h76v76H12z"/><g transform="translate(49 53) rotate(18) scale(.36)"><path d="${leaf.blade}" class="se-leaf"/><path d="${leaf.rib}" class="se-rib"/><path d="${leaf.veins}" class="se-vein"/><path d="${leaf.stem}" class="se-stem"/></g>${fresh(90, 10, 38)}`));
    this.bag = button('mark mark-bag', str('hud.bag'), named('hud.bag', on.bag), svg('0 0 102 92', BAG + fresh(84, 18, 52)));
    this.menu = button('mark mark-menu', str('hud.menu'), on.menu, svg('0 0 100 100', '<path class="mn-paper" d="M50 5C78 3 97 24 95 51S77 97 49 95 4 77 6 48 22 7 50 5z"/>'));
    this.menu.append(el('span', 'mn-sign'));
    this.how = button('mark mark-how', str('how.title'), on.how, svg('0 0 100 100', '<path class="mn-paper" d="M50 5C78 3 97 24 95 51S77 97 49 95 4 77 6 48 22 7 50 5z"/><path class="hw-ink" d="M35 38C34 20 67 18 66 37C65 49 51 48 50 62"/><circle class="hw-dot" cx="50" cy="77" r="5.4"/>'));
    this.out = button('mark mark-out none', str('hud.out'), on.out, svg('0 0 100 100', '<path class="mn-paper" d="M50 5C78 3 97 24 95 51S77 97 49 95 4 77 6 48 22 7 50 5z"/><path class="ou-ink" d="M27 47C35 41 41 34 45 26M27 47C34 52 40 58 44 66M29 47.500C45 44 64 43 71 53C76 61 71 72 58 74"/>'));
    this.book.append(this.shine);
    this.book.dataset.k = 'book'; this.bag.dataset.k = 'bag'; this.menu.dataset.k = 'menu'; this.how.dataset.k = 'how'; this.out.dataset.k = 'leave';
    this.book.append(el('span', 'mark-name', str('how.book'))); this.bag.append(el('span', 'mark-name', str('how.bag')));
    this.root.append(this.out, el('div', 'marks-low', this.book, this.bag), this.how, this.menu); desk.play.append(this.root);
    bus.on('book:changed', () => this.refresh()); bus.on('climb:loaded', () => this.named()); bus.on('rule:learned', () => { this.desk.after(1.1, () => { if (this.root.classList.contains('on')) this.bump(this.how); }); }); // (that is where it stands from now on: the small ? nods, once, and says nothing)
    this.refresh(); this.named(); desk.kept = () => this.bump(this.book);
  }
  /** What is it called? It stands under it until she has opened it a few times; after that it is there when she points at it. */
  private named(): void { for (const [b, id] of [[this.book, 'book.title'], [this.bag, 'hud.bag']] as const) b.classList.toggle('named', store.num(`opened.${id}`) < NAMED); }
  private had = false; private readonly told = new Set<string>();
  /** The two bars always stay: somebody who looks for his pause must find it at a glance. As soon as she knows 休, that word sits on the rim as a small red seal (docs/LANGUAGE.md §4: the interface learns with her). */
  refresh(): void {
    compare(this.game);
    const rest = knows(this.game, '休'), s = this.menu.querySelector('.mn-sign')!, want = rest ? '休' : '||';
    if (s.getAttribute('data-now') !== want) { s.setAttribute('data-now', want); s.replaceChildren(svg('0 0 40 40', '<path d="M13 8c2-1 4 0 4 2l-1 21c0 2-4 2-4 0zM24 8c2-1 4 0 4 2l-1 21c0 2-4 2-4 0z"/>'), ...(rest ? [el('span', 'mn-seal', inkGlyph('休', rem() * 1.18, { weight: 1.3, color: '#fdf3e2' }))] : [])); }
    const leaves = this.game.leaves(); this.bag.classList.toggle('empty', !leaves.length);
    // The first evening she carries nothing yet: a mark comes when there is something in it.
    const some = this.game.book().some((p) => p.words.length); if (!leaves.length && !some) this.had = false; // (she has begun from the beginning: the first evening again)
    this.bag.classList.toggle('none', !leaves.length && !this.had); this.book.classList.toggle('none', !some); this.had ||= leaves.length > 0; this.bag.classList.toggle('new', leaves.some((l) => l.isNew));
    this.printed();
  }
  /** In a close view the way out stands beside the rest mark, and notebook and bag are gone. */
  wayOut(on: boolean): void { this.out.classList.toggle('none', !on); this.out.disabled = !on; this.desk.play.classList.toggle('close', on); this.desk.pins.close = on; }
  /**
   * "My person is hidden": in some pictures she stands exactly behind the notebook and the bag. While her body lies there the two are nearly transparent, and at once themselves again when the pointer
   * is on them (30-hand.css: thru). her: left, top, right, bottom on the page, or null.
   */
  behind(her: readonly number[] | null, dt: number): void {
    this.since += dt; if (this.since > 0.5 || !this.low) { this.since = 0; const q = this.root.querySelector('.marks-low')?.getBoundingClientRect(); if (q?.width) this.low = [q.left, q.top, q.right, q.bottom]; }
    const m = this.low; let k = 0; if (her && m) { const w = Math.min(her[2], m[2]) - Math.max(her[0], m[0]), h = Math.min(her[3], m[3]) - Math.max(her[1], m[1]); if (w > 0 && h > 0) k = (w * h) / Math.max(1, (her[2] - her[0]) * (her[3] - her[1])); }
    const on = k > (this.thru ? 0.05 : 0.12); if (on !== this.thru) { this.thru = on; this.root.classList.toggle('thru', on); }
  }
  private since = 9; private low: readonly number[] | null = null; private thru = false;
  show(on: boolean): void { this.root.classList.toggle('on', on); this.desk.pins.marks = on; if (on) this.printed(); }
  /** A sheet has come from the printer (src/ui/print): the notebook stirs, once for each. Never in a scene, least of all in the last one: it waits until the marks are back. */
  private printed(): void {
    if (!this.root.classList.contains('on')) return; const come = ready(this.game).filter((x) => fresh(x.id) && !this.told.has(x.id)); if (!come.length) return;
    for (const x of come) this.told.add(x.id); this.bump(this.book); this.book.classList.add('new'); this.glint(); this.desk.sfx('page', { gain: 0.5 });
  }
  /** One short glint runs over the seal: there is something new in the notebook. No slip of paper says so. */
  private glint(): void { this.shine.classList.remove('go'); void this.shine.offsetWidth; this.shine.classList.add('go'); }
  private readonly shine = el('i', 'mk-shine', el('i'));
  private bump(b: HTMLElement): void { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  /**
   * She has a new picture: the shutter, and a small print of it flies into the notebook. No slip, no words: the caption stands in the album. It comes as soon as the marks are to be seen (most pictures are
   * taken in the middle of a film); when that takes too long, or she has walked on to another place, the notebook only stirs.
   */
  async print(src: string): Promise<void> {
    if (this.book.classList.contains('none')) return; /* the first evening: there is no notebook yet */
    if (!store.num('opened.book.title')) { this.book.classList.add('new'); return; } /* a picture that flies through the first two places raised only questions ("what is that for?"): it flies as soon as she knows what lies in the notebook */ const d = this.desk, from = d.stage.script.time, mine = this.place; this.flying = this.flying.then(async () => {
      for (let calm = 0; calm < 0.5 && d.stage.script.time - from < 25 && mine === this.place; calm = this.root.classList.contains('on') && !d.pins.close ? calm + 0.1 : 0) await d.wait(0.1); if (mine !== this.place || !this.root.classList.contains('on')) { this.book.classList.add('new'); return; }
      const im = el('img'); im.src = src; im.alt = ''; try { await im.decode(); } catch { return; } const f = el('i', 'new-print', im); d.play.append(f);
      const w = f.offsetWidth, h = f.offsetHeight, b = this.book.getBoundingClientRect(), x = d.stage.width / 2 - w / 2, y = d.stage.height * 0.4 - h / 2, x1 = b.left + b.width / 2 - w / 2, y1 = b.top + b.height / 2 - h / 2, at = (p: number, q: number, turn: number, k: number): string => `translate(${p}px,${q}px) rotate(${turn}deg) scale(${k})`, calm = settings.calm; d.sfx('click', { pitch: 5, gain: 0.8 });
      const a = f.animate(calm ? [{ transform: at(x1, y1 - h * 0.4, 0, 0.6), opacity: 0 }, { transform: at(x1, y1 - h * 0.4, 0, 0.6), opacity: 1, offset: 0.3 }, { transform: at(x1, y1 - h * 0.4, 0, 0.6), opacity: 0 }] : [{ transform: at(x, y, -2, 1.22), opacity: 0 }, { transform: at(x, y, -3, 1), opacity: 1, offset: 0.12, easing: 'linear' }, { transform: at(x, y + 2, -3.4, 1), opacity: 1, offset: 0.42, easing: 'cubic-bezier(.45,0,.75,.55)' }, { transform: at(x1, y1, 14, 0.2), opacity: 0.7 }], { duration: 1150, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' });
      await new Promise<void>((done) => { let over = false; const end = (): void => { if (!over) { over = true; f.remove(); done(); } }; a.onfinish = end; setTimeout(end, 1500); }); d.sfx('keep'); this.bump(this.book); this.book.classList.add('new'); });
    await this.flying;
  }
  private flying: Promise<void> = Promise.resolve();
  /** Counts the places: what was taken in the last one does not fly here. */ place = 0;
  /** A word has come back: the notebook has it. Its card flies there (tell.ts, label), and then the mark stirs. */
  confirmed(): void { this.book.classList.add('new'); }
  read(): void { this.book.classList.remove('new'); }
}
