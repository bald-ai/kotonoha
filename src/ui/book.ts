/**
 * The notebook. A stab-bound book of washi: the bare tree that gains a leaf for every word, the words place by place, the two tables of
 * sounds (the turtle's shell and the house with the lit windows), the small prints, the envelope.
 * It is drawn when it is opened and thrown away when it is closed; while it is open the world stands still.
 */
import { keep } from '../core/keep';
import { bus } from '../core/events';
import { store } from '../core/store';
import type { AlbumPage, BookPlace, BookWord, GamePort, SignView } from '../game/ports';
import { climbOf, CLIMB, placeTitle } from '../game/climb';
import { pictureOf } from '../game/doodles';
import { str } from '../game/strings';
import { hasGlyph } from '../ink';
import { CHART_ROWS, FUSIONS, KANA, kana as kanaOf } from '../lang';
import { InkWriter, inkGlyph } from './brush';
import { sealPath } from './cut';
import { onKeys, typing, type Desk } from './desk';
import { asked, button, curly, el, ja, leave, rem, sentences, svg, verse, words } from './dom';
import { forgetLater, inkLater, inkWord } from './later';
import { knows } from './learn';
import { snaps } from './snaps';
import { verticalForm } from '../lang/kana';
import { settings } from './settings';
import { nextPage, printPage } from './print/page';
import { fresh as freshPrint, more, ready } from './print/prints';
import { Mountain } from './mountain/page';
import { signGloss } from './tell';
import { growTree, paintLeaf, paintTree, type TreeShape } from './tree';
import { cards, compare, looked, pagesOf } from './news';
import { pageSays, readingOf, saysItself } from './voices';

type Tab = 'mountain' | 'tree' | 'words' | 'sounds' | 'pictures' | 'envelope';
interface Spread { key: string; tab: Tab; left: () => HTMLElement; right: () => HTMLElement; wide?: boolean }
const TABS: Tab[] = ['mountain', 'tree', 'words', 'sounds', 'pictures', 'envelope'];
const ACT_TONE = ['#8d8379', '#b0442a', '#35697f', '#b9772a', '#8a5a78'];
const LEAF_TONES = [['#8d8379'], ['#c4512d', '#d5762f', '#b8362a', '#d99a3c'], ['#3f7f95', '#5d9a9a', '#35697f', '#7fae9c'], ['#d9942f', '#e0b04a', '#c96a2b', '#b9772a'], ['#c97f95', '#a86a86', '#d9a0a8', '#8a5a78']];
const PER_PAGE = 16;
interface Memory { stamped: string[]; at: string }
const memory = (): Memory => store.section('notebook', () => ({ stamped: [], at: '' }));

let treeShape: TreeShape | null = null;

export class Book {
  private root: HTMLElement | null = null;
  private shut: (() => void) | null = null;
  private list: Spread[] = [];
  private at = 0;
  /** Upright window: there is only room for one page, so every page is a leaf of its own. */
  private narrow = false;
  private busy = false;
  private stage!: HTMLElement;
  private em = 16;
  /** The word on the right-hand page, per place. */
  private readonly picked = new Map<string, string>();
  constructor(private readonly desk: Desk, private readonly game: GamePort) {}
  get open(): boolean { return this.root !== null; }
  close(): void { this.shut?.(); }

  /**
   * Opens at the newest thing: the word whose card has just flown in, a picture, new sounds, the name on the envelope (news.ts). Else where something new has been written, or where she left it; or
   * at a tab.
   */
  show(where?: Tab | { word: string }): void {
    if (this.root) return;
    const d = this.desk, free = d.stage.hold('book'), unlock = d.stage.input.lock('ui');
    const root = el('div', 'nb'), book = el('div', 'nb-book'); this.root = root; this.stage = el('div', 'nb-pages');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', str('book.title'));
    this.narrow = d.stage.width <= d.stage.height; root.classList.toggle('narrow', this.narrow); this.list = this.spreads();
    let to = this.list.findIndex((s) => s.key === memory().at);
    if (typeof where === 'string') to = this.tabAt(where);
    else if (where) { to = this.findWord(where.word); } else if ((to = this.told()) >= 0) { if (this.narrow && this.list[to].tab === 'words') root.classList.add('detail'); /* (one page at a time: the word lies on top) */ } else { to = this.list.findIndex((s) => s.key === memory().at); const sheet = ready(this.game).findIndex((x) => freshPrint(x.id)), fresh = this.news(); if (sheet >= 0) to = this.list.findIndex((x) => x.key === `prints.${this.narrow ? sheet : sheet - (sheet % 2)}`); else if (fresh >= 0) to = fresh; } // a sheet that has just come from the printer lies on top
    this.at = Math.max(0, to);

    const tabs = el('nav', 'nb-tabs');
    const has = new Set(this.list.map((x) => x.tab));
    for (const t of TABS) { if (!has.has(t)) continue; const b = button(`nb-tab t-${t}`, str(`book.${t}`), () => { const i = this.tabAt(t, true); if (i >= 0) this.go(i); }, words(this.narrow ? str(`book.${t}`).replace(/^The (.)/, (_m, c: string) => c.toUpperCase()) : str(`book.${t}`))); b.dataset.k = `option:${t}`; tabs.append(b); }
    const back = button('nb-turn prev', str('book.prev'), () => this.go(this.at - 1), svg('0 0 60 60', '<path class="corner" d="M4 60C6 34 16 16 40 4 34 24 26 44 4 60z"/><path class="corner-l" d="M4 60C6 34 16 16 40 4"/>')), next = button('nb-turn next', str('book.next'), () => this.go(this.at + 1), svg('0 0 60 60', '<path class="corner" d="M56 60C54 34 44 16 20 4 26 24 34 44 56 60z"/><path class="corner-l" d="M56 60C54 34 44 16 20 4"/>'));
    back.dataset.k = 'option:prev'; next.dataset.k = 'option:next';
    const close = button('nb-close', str('book.close'), () => this.close(), knows(this.game, '閉') ? inkGlyph('閉', rem() * 1.9, { color: '#fbf2df', weight: 1.1 }) : svg('0 0 40 40', '<path d="M10 9c7 6 13 13 20 22M30 9C23 16 17 23 10 31"/>')); close.dataset.k = 'close';
    if (knows(this.game, '上', '下')) { back.append(inkGlyph('上', rem() * 1.05, { color: '#8d7a58', weight: 1.2 })); next.append(inkGlyph('下', rem() * 1.05, { color: '#8d7a58', weight: 1.2 })); }
    book.append(el('i', 'nb-under l'), el('i', 'nb-under'), el('i', 'nb-edge l'), el('i', 'nb-edge r'), tabs, this.stage, back, next, this.cover());
    root.append(book, close); d.full.append(root);
    this.em = parseFloat(getComputedStyle(book).fontSize) || 16;
    this.fill(); d.show(root); d.sfx('open'); d.sfx('page', { delay: 0.25 });

    this.shut = () => {
      if (this.root !== root) return; this.root = this.shut = null; this.fresh = []; this.freshAt.clear(); off(); offBook(); free(); unlock(); forgetLater(); this.remember();
      root.classList.remove('on'); leave(root, 'out', 620); d.sfx('close');
    };
    root.addEventListener('pointerdown', (e) => { if (e.target === root) this.close(); });
    const offBook = bus.on('book:changed', () => { this.list = this.spreads(); });
    const off = onKeys((e) => {
      if (typing(e)) { if (e.code === 'Escape' || e.code === 'Enter') { (e.target as HTMLElement).blur(); return true; } return false; }
      if (e.code === 'Escape' && this.map?.root.isConnected && this.map.hide()) return true; // the slip on the map first
      if (e.code === 'Escape' || e.code === 'KeyB' || e.code === 'KeyJ') { this.close(); return true; }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { this.go(this.at + 1); return true; }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this.go(this.at - 1); return true; }
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { const all = [...this.stage.querySelectorAll<HTMLElement>('.nb-page:not(.turning) button')]; const i = all.indexOf(document.activeElement as HTMLElement); all[(i + (e.code === 'ArrowDown' ? 1 : all.length - 1)) % all.length]?.focus({ preventScroll: true }); return true; }
      return e.code === 'KeyH' || e.code === 'KeyE' || e.code === 'KeyW' || e.code === 'KeyS' || ((e.code === 'Space' || e.code === 'Enter') && !(document.activeElement instanceof HTMLButtonElement));
    });
  }

  // ───────────────────────────────────────── order of the pages

  private spreads(): Spread[] {
    const out: Spread[] = [{ key: 'mountain', tab: 'mountain', wide: true, left: () => this.mountain(), right: () => el('div') }, { key: 'tree', tab: 'tree', wide: true, left: () => this.tree(), right: () => el('div') }], book = this.game.book();
    if (!book.length) out.push({ key: 'words', tab: 'words', left: () => this.empty('emp.words'), right: () => el('div', 'nb-in') });
    for (const p of book) for (let k = 0; k * PER_PAGE < p.words.length; k++) out.push({ key: `${p.place}.${k}`, tab: 'words', left: () => this.place(p, k), right: () => this.word(p) });
    const prints = this.printPages(); // what she prints herself comes first, then what the way has kept
    const album = this.game.album(), none = () => el('div'), each = (n: number, fn: (p: AlbumPage, k: number) => Spread): void => { if (!album.length && !prints.length) out.push({ key: 'pictures', tab: 'pictures', left: () => this.empty('emp.pictures'), right: none }); for (const p of album) for (let k = 0; k * n < p.pics.length; k++) out.push(fn(p, k * n)); };
    if (this.narrow) {
      out.push({ key: 'sounds', tab: 'sounds', left: () => this.shell(), right: none }, { key: 'sounds.2', tab: 'sounds', left: () => this.house(), right: none });
      prints.forEach((page, i) => out.push({ key: `prints.${i}`, tab: 'pictures', left: page, right: none }));
      each(2, (p, k) => ({ key: `pictures.${p.id}.${k}`, tab: 'pictures', left: () => this.pictures(p, k, k === 0), right: none }));
      out.push({ key: 'envelope', tab: 'envelope', left: () => this.envelope(), right: none }); return out;
    }
    out.push({ key: 'sounds', tab: 'sounds', left: () => this.shell(), right: () => this.house() });
    for (let i = 0; i < prints.length; i += 2) out.push({ key: `prints.${i}`, tab: 'pictures', left: prints[i], right: prints[i + 1] ?? (() => el('div', 'nb-in')) });
    each(4, (p, k) => ({ key: `pictures.${p.id}.${k}`, tab: 'pictures', left: () => this.pictures(p, k, true), right: () => this.pictures(p, k + 2, false) }));
    out.push({ key: 'envelope', tab: 'envelope', left: () => this.envelopeText(), right: () => this.envelope() });
    return out;
  }
  /** One page for every sheet she can read, and one for the next that is still at the printer's. */
  private printPages(): (() => HTMLElement)[] { const all = ready(this.game); if (!all.length) return []; return [...all.map((s) => () => printPage(this.desk, s, () => { if (this.root) { this.fill(); this.stage.querySelector<HTMLElement>(`[data-k="option:print.${s.id}"]`)?.focus({ preventScroll: true }); } })), ...(more(this.game) ? [() => nextPage()] : [])]; }
  /** Where a tab opens. The pictures and the words: at the page of the place she is in (words: or of the last place that has any; from there the same tab leads to the first page), unless a sheet of the printer's waits to be printed. */
  private tabAt(t: Tab, again = false): number {
    const first = this.list.findIndex((s) => s.tab === t), here = this.game.album().find((p) => p.here)?.id; let to = -1;
    if (t === 'pictures' && !ready(this.game).some((x) => freshPrint(x.id))) to = this.list.findIndex((s) => s.key === `pictures.${here}.0`);
    if (t === 'words') { const book = this.game.book(), p = book.find((x) => x.place === here) ?? book[book.length - 1]; to = p ? this.list.findIndex((s) => s.key === `${p.place}.0`) : -1; if (again && to === this.at) to = first; }
    return to >= 0 ? to : first;
  }
  /** Pages whose cards she has been shown since she last looked in here, newest first: they carry a small golden leaf until she closes it. */
  private fresh: readonly string[] = [];
  private freshAt = new Set<string>();
  /** The spread with the newest thing, -1 = nothing is new. */
  private told(): number {
    compare(this.game); const all = cards(), book = this.game.book(), at = (c: string): number => {
      if (c === '@envelope') return this.list.findIndex((s) => s.tab === 'envelope'); if (c === '@hira') return this.list.findIndex((s) => s.key === 'sounds'); if (c === '@kata') return this.list.findIndex((s) => s.key === (this.narrow ? 'sounds.2' : 'sounds'));
      if (c.startsWith('@pic:')) { const id = c.slice(5), n = this.narrow ? 2 : 4; for (const p of this.game.album()) { const i = p.pics.findIndex((x) => x.id === id && x.taken); if (i >= 0) return this.list.findIndex((s) => s.key === `pictures.${p.id}.${Math.floor(i / n) * n}`); } return -1; }
      const w = pagesOf([c], book)[0]; return w === undefined ? -1 : this.findWord(w);
    };
    let to = -1, first = ''; for (const c of all) { to = at(c); if (to >= 0) { first = c; break; } }
    this.freshAt = new Set(all.filter((c) => c[0] === '@')); this.fresh = pagesOf(all, book); for (const id of [...this.fresh].reverse()) this.findWord(id); /* (each place shows its newest word) */ if (first) at(first); looked(); return to;
  }
  private mark(): HTMLElement { return el('span', 'nb-new it', svg('0 0 24 25', '<path d="M12.300 21.500C12.300 22.800 11.800 23.600 10.900 24.600" class="nn-rib"/><path d="M12.4 1.6C16.600 4.200 21.600 8.300 21.700 13.700C21.800 18.600 16.300 21.500 12.300 18.900C8.200 21.400 2.400 18.500 2.500 13.500C2.600 8.300 8.200 4.400 12.400 1.600Z" class="nn-leaf"/><path d="M12.300 7V18.500M12.300 11.500L8.600 9.800M12.300 15L7.400 13.200M12.300 11.500L16 9.800M12.300 15L17.200 13.200" class="nn-rib"/>'), str('book.new')); }
  private news(): number { const done = new Set(memory().stamped), p = this.game.book().find((x) => x.words.some((w) => w.state === 'known' && !done.has(w.id))); if (!p) return -1; const w = p.words.find((x) => x.state === 'known' && !done.has(x.id))!; this.picked.set(p.place, w.id); return this.findWord(w.id); }
  private findWord(id: string): number { for (const p of this.game.book()) { const i = p.words.findIndex((w) => w.id === id); if (i >= 0) { this.picked.set(p.place, id); return this.list.findIndex((s) => s.key === `${p.place}.${Math.floor(i / PER_PAGE)}`); } } return -1; }
  private remember(): void { memory().at = this.list[this.at]?.key ?? ''; store.touch(); }

  private page(side: 'l' | 'r', kid: HTMLElement, wide = false): HTMLElement { return el('div', `nb-page ${side}${wide ? ' wide' : ''}`, kid); }
  private fill(): void {
    const s = this.list[this.at]; this.stage.replaceChildren(this.page('l', s.left(), s.wide)); if (!s.wide) this.stage.append(this.page('r', s.right()));
    this.marks();
  }
  private marks(): void {
    const s = this.list[this.at], r = this.root!; r.dataset.tab = s.tab;
    for (const b of r.querySelectorAll<HTMLElement>('.nb-tab')) { const on = b.classList.contains(`t-${s.tab}`); b.classList.toggle('now', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
    (r.querySelector('.nb-turn.prev') as HTMLButtonElement).disabled = this.at === 0; (r.querySelector('.nb-turn.next') as HTMLButtonElement).disabled = this.at >= this.list.length - 1;
  }
  /** Turn to a spread. One leaf of paper really turns over. */
  private go(i: number): void {
    if (this.busy || i < 0 || i >= this.list.length || i === this.at || !this.root) return;
    const fwd = i > this.at, was = this.list[this.at], s = this.list[i]; this.at = i; this.desk.sfx('page');
    const old = [...this.stage.children] as HTMLElement[], oldL = old.find((x) => x.classList.contains('l'))!, oldR = old.find((x) => x.classList.contains('r'));
    const L = this.page('l', s.left(), s.wide), R = s.wide ? null : this.page('r', s.right());
    this.root.classList.remove('detail');
    if (settings.calm || was.wide || s.wide || this.narrow) { // the tree goes across the fold: lay one picture over the other
      for (const x of [L, R]) if (x) { x.classList.add('soft'); this.stage.append(x); }
      this.busy = true; void this.desk.wait(0.03).then(() => { for (const x of [L, R]) x?.classList.add('in'); }); void this.desk.wait(settings.calm ? 0.12 : 0.36).then(() => { for (const x of old) x.remove(); for (const x of [L, R]) x?.classList.remove('soft', 'in'); this.busy = false; }); this.marks(); return;
    }
    this.busy = true;
    const front = fwd ? oldR! : oldL, behind = fwd ? L : R!, stay = fwd ? R! : L, leafEl = el('div', `nb-leaf ${fwd ? 'fwd' : 'bwd'}`);
    this.stage.append(stay); front.classList.add('turning', 'face'); behind.classList.add('turning', 'back'); leafEl.append(front, behind, el('i', 'nb-gloom')); this.stage.append(leafEl);
    void this.desk.wait(0.02).then(() => leafEl.classList.add('go'));
    void this.desk.wait(0.64).then(() => { front.remove(); (fwd ? oldL : oldR!).remove(); behind.classList.remove('turning', 'back'); this.stage.append(behind); leafEl.remove(); this.busy = false; });
    this.marks();
  }

  // ───────────────────────────────────────── the pages

  /** Indigo cloth, a slip of paper with the name, a red thread through four holes. Opens and is gone. */
  private cover(): HTMLElement {
    const c = el('div', 'nb-cover'), slip = el('div', 'nb-slip paper v'); for (const [i, g] of [...'言ノ葉'].entries()) slip.append(inkLater(g, this.em * (g === 'ノ' ? 2.2 : 2.9), { seed: 11 + i }));
    const holes = [8, 34, 66, 92]; c.append(el('i', 'nb-cloth'), svg('0 0 100 100', holes.map((y) => `<path d="M0 ${y}H7"/>`).join('') + '<path d="M7 1V99"/>', 'nb-thread stretch'), slip); return c;
  }
  private empty(id: 'emp.words' | 'emp.pictures' | 'emp.envelope'): HTMLElement { return el('div', 'nb-in nb-empty', el('p', 'it', sentences(str(id)))); }

  private map: Mountain | null = null;
  /** The mountain, as far as she knows it. From here she can walk to every place she has been to, and back. */
  private mountain(): HTMLElement {
    const box = el('div', 'nb-in nb-mountain'), h = (this.stage.clientHeight || this.em * 38.6) - this.em * 1.5, w = (this.stage.clientWidth || this.em * (this.narrow ? 31 : 62)) - this.em * 1.7, ratio = this.narrow ? 0.62 : 1000 / 620;
    this.map = new Mountain(this.desk, this.game, this.narrow, Math.floor(Math.min(w, h * ratio)), (id) => { this.close(); void (id === null ? this.game.goBack() : this.game.visit(id)); }); box.append(this.map.root); return box;
  }
  private tree(): HTMLElement {
    const box = el('div', 'nb-in nb-tree'), c = el('canvas', 'nb-canvas'), k = Math.min(2.5, Math.max(1, devicePixelRatio || 1)), W = this.em * 58, s = (W / 1000) * k, all: { w: BookWord; act: number }[] = [];
    for (const p of this.game.book()) for (const w of p.words) if (w.state === 'known') all.push({ w, act: p.act });
    treeShape ??= growTree(); const t = treeShape, n = Math.min(all.length, t.twigs.length), slip = el('div', 'nb-treeslip paper t');
    c.width = Math.round(1000 * s); c.height = Math.round(620 * s); c.style.width = `${W}px`; c.style.height = `${W * 0.62}px`;
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${str('book.tree')}: ${all.length}`);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    const order = [...t.twigs.slice(0, n).keys()].sort((a, b) => t.twigs[a].y - t.twigs[b].y); // upper leaves first, lower ones hang over them
    const paint = (): void => { g.clearRect(0, 0, c.width, c.height); paintTree(g, t, s); for (const i of order) { const tone = LEAF_TONES[all[i].act] ?? LEAF_TONES[1], met = Math.min(3, all[i].w.scenes.length); paintLeaf(g, t.twigs[i], s, tone[(i * 7) % tone.length], [0, 8.5, 12, 15][met]); } }; // a leaf is small when the word is new, and grows with every place where it came back
    paint(); keep(c, paint);
    box.append(c);
    if (!n) box.append(el('p', 'nb-caption it', sentences(str('emp.tree'))));
    // Point at a leaf and it says its word.
    let now = -1;
    const over = (e: PointerEvent) => { const r = W / 1000, x = e.offsetX / r, y = e.offsetY / r; let b = -1, m = 17; for (let i = 0; i < n; i++) { const q = Math.hypot(t.twigs[i].x - x, t.twigs[i].y - 9 - y); if (q < m) { m = q; b = i; } } if (b === now) return; now = b; slip.classList.toggle('on', b >= 0); c.style.cursor = b >= 0 ? 'var(--cur-pointer,pointer)' : ''; if (b >= 0) { const w = all[b].w; slip.replaceChildren(signGloss(asSign(w), this.em * 2.2)); slip.style.transform = `translate(${t.twigs[b].x * r}px,${(t.twigs[b].y - 24) * r}px) translate(-50%,-100%)`; this.desk.sfx('hover', { gain: 0.4 }); } };
    c.addEventListener('pointermove', over); c.addEventListener('pointerdown', over); c.addEventListener('pointerleave', () => { now = -1; slip.classList.remove('on'); });
    c.addEventListener('click', () => { if (now >= 0) { const i = this.findWord(all[now].w.id); if (i >= 0) this.go(i); } });
    box.append(slip); return box;
  }

  private place(p: BookPlace, part: number): HTMLElement {
    const box = el('div', 'nb-in nb-place'), sign = CLIMB.find((c) => c.place === p.place)?.sign ?? '', head = el('header', 'nb-head'), grid = el('div', 'nb-grid'), done = new Set(memory().stamped);
    const known = !!sign && this.game.lookup(sign)?.state === 'known', plate = el('span', 'nb-sign block s'); plate.style.setProperty('--field', ACT_TONE[p.act] ?? ACT_TONE[1]);
    if (sign) { plate.append(inkLater(sign, this.em * 2.5, { color: '#fdf5e3', weight: 1.1 })); if (known) plate.classList.add('known'); head.append(plate); }
    head.append(el('h2', 'nb-title', words(p.title))); box.append(head);
    const show = p.words.slice(part * PER_PAGE, (part + 1) * PER_PAGE), now = this.picked.get(p.place) ?? show[0]?.id; if (now) this.picked.set(p.place, now);
    show.forEach((w, i) => {
      const n = [...w.glyph].length, b = button(`nb-word ${w.state}`, w.glyph, () => { this.picked.set(p.place, w.id); for (const x of grid.children) x.classList.toggle('now', x === b); this.desk.sfx('click', { gain: 0.6 }); this.showWord(p); }, inkWord(w.glyph, this.em * (n === 1 ? 3.7 : n === 2 ? 2.5 : n === 3 ? 1.85 : Math.min(1.5, 6.3 / n)), { seed: i + 2 }));
      b.dataset.k = `word:${w.id}`; b.append(w.state === 'known' ? el('span', 'nb-mean', curly(w.meaning ?? '')) : w.guess ? el('span', 'nb-guess pencil', asked(w.guess)) : el('span', 'nb-none'));
      if (w.state === 'known') { const st = this.stamp(p.act, i); b.append(st); if (!done.has(w.id)) { st.classList.add('fresh'); void this.desk.wait(0.75 + i * 0.05).then(() => { st.classList.add('down'); this.desk.sfx('stamp', { gain: 0.5 }); }); memory().stamped.push(w.id); store.touch(); } }
      if (this.fresh.includes(w.id)) b.append(this.mark());
      if (w.id === now) b.classList.add('now'); grid.append(b);
    });
    // Signs from earlier places that stand here, too: whoever comes back after some days finds everything this place says on one page. In pencil, without a stamp, in the rows that are free: never a page more.
    const free = (part + 1) * PER_PAGE >= p.words.length ? Math.min(8, PER_PAGE - Math.ceil(show.length / 4) * 4) : 0;
    if (free > 0) this.game.book().filter((x) => x.place !== p.place).flatMap((x) => x.words).filter((w) => w.state === 'known' && w.scenes.includes(p.place)).slice(0, free).forEach((w, i) => {
      const n = [...w.glyph].length, b = button('nb-word known again', w.glyph, () => { this.picked.set(p.place, w.id); for (const x of grid.children) x.classList.toggle('now', x === b); this.desk.sfx('click', { gain: 0.6 }); this.showWord(p); }, inkWord(w.glyph, this.em * (n === 1 ? 3.1 : n === 2 ? 2.2 : 1.6), { seed: i + 40 }), el('span', 'nb-mean', curly(w.meaning ?? '')));
      b.dataset.k = `again:${w.id}`; if (!i) b.style.gridColumnStart = '1'; if (w.id === now) b.classList.add('now'); grid.append(b);
    });
    box.append(grid); if (part === 0 && this.game.book()[0]?.place === p.place && p.words.some((w) => w.state === 'known' && w.kanji)) box.append(el('p', 'nb-rule it', words(str('book.rule'))));
    return box;
  }
  /** The mark on a word the wind has agreed with. */
  private stamp(act: number, seed: number): HTMLElement { const s = el('i', 'nb-stamp'); s.append(svg('0 0 100 100', `<path d="${sealPath(30 + (seed % 9), 16, 1.8)}" fill="${ACT_TONE[act] ?? ACT_TONE[1]}"/><path d="M50 14C74 30 82 52 74 68 66 82 52 82 50 76 48 82 34 82 26 68 18 52 26 30 50 14zM50 26V90" class="stamp-leaf"/>`)); s.style.rotate = `${((seed * 37) % 23) - 11}deg`; return s; }

  private showWord(p: BookPlace): void { const old = this.stage.querySelector('.nb-page.r:not(.turning)'); if (!old) return; const now = this.page('r', this.word(p)); now.classList.add('fresh'); old.replaceWith(now); this.root?.classList.add('detail'); }
  private word(p: BookPlace): HTMLElement {
    const id = this.picked.get(p.place), book = this.game.book(), w = book.find((x) => x.place === p.place)?.words.find((x) => x.id === id) ?? book.flatMap((x) => x.words).find((x) => x.id === id) ?? p.words[0], box = el('div', 'nb-in nb-detail'); if (!w) return box;
    const n = [...w.glyph].length, says = w.state === 'known' && w.kanji ? pageSays(w.kanji, (t) => knows(this.game, t)) : null, big = this.em * (n === 1 ? (says ? 7.5 : 11) : n === 2 ? 7.4 : n === 3 ? 5.6 : 19 / n), k = Math.min(2.5, Math.max(1, devicePixelRatio || 1)), sheet = el('div', 'nb-square'), c = el('canvas', 'nb-canvas');
    for (let i = 0; i < n && n < 4; i++) sheet.append(el('i', 'nb-cross')); sheet.style.setProperty('--n', String(Math.min(n, 3))); sheet.classList.toggle('row', n > 3); if (says) box.classList.add('says');
    c.width = Math.round(big * n * 1.12 * k); c.height = Math.round(big * 1.12 * k); c.style.width = `${big * n * 1.12}px`; c.style.height = `${big * 1.12}px`; c.lang = 'ja'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', w.glyph);
    const back = button('nb-back btn small', str('book.back'), () => this.root?.classList.remove('detail'), words(str('book.back'))); back.dataset.k = 'back';
    const play = button('nb-play', str('book.write'), () => { void this.write(c, w.glyph, big, k, true); }, sheet); play.dataset.k = 'option:write'; sheet.append(c); void this.write(c, w.glyph, big, k, false);
    // The page of a sign is laid out like its card: the sign, beside it what it means, below it what it says.
    const top = says ? el('div', 'nb-side') : null; box.append(back, ...(top ? [el('div', 'nb-top', play, top)] : [play]));
    if (this.fresh.includes(w.id)) (top ?? box).append(this.mark());
    // Once it is hers: what it is, in a few strokes. The same picture the fox draws when it helps.
    const one = w.kanji ?? w.glyph, pic = w.state === 'known' && [...one].length === 1 ? pictureOf(one) : null;
    if (pic) { const d = el('span', 'nb-doodle', inkLater(pic, this.em * 5.4, { color: '#9a8d80', weight: 1.15, thirst: 0.5 })); d.setAttribute('aria-hidden', 'true'); (top ?? box).append(d); }
    // Faces and sound. A sign says both its voices under its meaning, and needs no line for one of them (his wish, 28 December); a word of several signs has its one reading, in Act I, too.
    // What she does not know yet has an empty slot: something is missing, and she can see it.
    const joined = w.state === 'known' && w.kanji && !w.romaji ? readingOf(w.kanji) : undefined, kana = w.kana ?? joined?.kana, romaji = w.romaji ?? joined?.romaji;
    if (!says || !saysItself(w.kanji!, romaji)) {
      const faces = el('div', 'nb-faces');
      if (kana && kana !== w.glyph) faces.append(ja(kana, 'nb-kana'));
      if (w.kanji && w.kanji !== w.glyph) faces.append(ja(w.kanji, 'nb-kana'));
      if (romaji) faces.append(el('span', 'nb-sound it', romaji)); else faces.append(el('span', 'nb-slot', svg('0 0 60 34', '<path d="M30 3c17 0 26 5 26 14S47 31 30 31 4 26 4 17 13 3 30 3z"/>')), w.kanji ? words(str('book.quiet'), 'nb-quiet it') : el('span'));
      box.append(faces);
    }
    if (w.state === 'known') { const m = el('div', 'nb-meaning', words(w.meaning ?? ''), w.literal ? words(`“${w.literal}”`, 'nb-literal it') : null); if (top) top.prepend(m); else box.append(m); }
    if (says) box.append(says);
    if (w.story) box.append(el('p', 'nb-story', words(w.story))); if (w.note) box.append(el('p', 'nb-note', words(w.note)));
    const places = w.scenes.map((s) => CLIMB.find((q) => q.place === s)).filter((q) => q && !q.secret).map((q) => placeTitle(q!));
    if (places.length) box.append(el('p', 'nb-met', words(`${str('book.met')} ${says && places.length > 3 ? `${places.slice(0, 3).join(', ')} …` : places.join(', ')}`)));
    if (w.state === 'known') { const all = n === 1 ? this.sums(w.glyph) : []; if (all.length) box.append(el('div', 'nb-sums', ...all)); }
    // Her own words, in pencil. They stay, whatever the wind says later.
    const pencil = svg('0 0 40 40', '<path d="M6 34l5-13L29 4l7 7-18 17zM11 21l7 7M26 7l7 7" /><path d="M6 34l3-8 5 5z" class="tip"/>', 'nb-pencil');
    if (w.state === 'known') { if (w.guess) box.append(el('div', 'nb-line was', pencil, el('span', 'pencil', asked(w.guess)))); return box; }
    const line = el('label', 'nb-line'), i = el('input', 'pencil'); i.type = 'text'; i.maxLength = 40; i.value = w.guess; i.placeholder = str('emp.guess'); i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', str('emp.guess')); i.dataset.k = 'guess';
    let last = w.guess; const save = () => { if (i.value === last) return; last = i.value; const key = [...w.glyph].length === 1 && w.kanji ? w.glyph : w.id; this.game.setGuess(key, i.value); const cell = this.stage.querySelector(`[data-k="${CSS.escape(`word:${w.id}`)}"]`); if (cell && w.state !== 'known') { cell.querySelector('.nb-guess,.nb-none')?.replaceWith(i.value ? el('span', 'nb-guess pencil', asked(i.value)) : el('span', 'nb-none')); } };
    i.addEventListener('input', save); i.addEventListener('change', () => { save(); this.desk.sfx('brushup', { gain: 0.3 }); });
    line.append(pencil, i); box.append(line);
    return box;
  }
  /** 人 + 木 = 休: what this sign is made of and what it has made with others, as far as she knows all of them. A touch turns to the other one. */
  private sums(g: string): HTMLElement[] {
    const px = this.em * 2, sign = (c: string, i: number) => inkLater(c, px, { seed: i + 4, weight: 1.1 }), book = this.game.book();
    return FUSIONS.filter((f) => !f.alt && (f.result === g || f.parts.includes(g)) && knows(this.game, f.result, ...f.parts)).sort((a, b) => Number(b.result === g) - Number(a.result === g)).slice(0, 4).map((f) => {
      const to = f.result === g ? f.parts[0] : f.result, id = book.flatMap((p) => p.words).find((w) => w.glyph === to)?.id, b = button('nb-sum', `${f.parts.join(' + ')} = ${f.result}`, () => { const i = id ? this.findWord(id) : -1; if (i < 0) return; if (i === this.at) this.fill(); else this.go(i); });
      f.parts.forEach((c, i) => { if (i) b.append(el('i', 'nb-op', '+')); b.append(sign(c, i)); }); b.append(el('i', 'nb-op', '='), sign(f.result, 7)); b.dataset.k = `option:${f.result}`; return b;
    });
  }
  /** Writes the word on the square: at once, or stroke by stroke when she touches it. */
  private async write(c: HTMLCanvasElement, text: string, size: number, k: number, slow: boolean): Promise<void> {
    const g = c.getContext('2d', { willReadFrequently: true })!, stamp = String(performance.now()); c.dataset.run = stamp; g.clearRect(0, 0, c.width, c.height); let x = size * 0.06;
    for (const [i, ch] of [...text].entries()) {
      if (!hasGlyph(ch)) { g.fillStyle = '#241f26'; g.font = `600 ${size * 0.92 * k}px Klee`; g.textBaseline = 'middle'; g.fillText(ch, x * k, size * 0.58 * k); x += size * 1.12; continue; }
      const w = new InkWriter(g, ch, x * k, size * 0.06 * k, size * k, { seed: 2 + i, thirst: 0.45 });
      if (slow && !settings.calm) { this.desk.sfx('brushdown', { gain: 0.4 }); await this.desk.stage.script.tween(w.seconds * 0.8, (t) => { if (c.dataset.run === stamp) w.to(t); }); if (c.dataset.run !== stamp || !c.isConnected) return; }
      else await this.desk.wait(0);
      if (c.dataset.run !== stamp) return; w.finish(); x += size * 1.12;
    }
    keep(c, () => { void this.write(c, text, size, k, false); });
  }

  /** The turtle's shell seen from above: forty-six plates, five in a row, narrower towards the tail. A plate is bare until its sound is known. */
  private shell(): HTMLElement {
    const box = el('div', 'nb-in nb-shell'), own = this.game.kana().hira, W = [0.86, 0.945, 0.99, 1.01, 1.01, 0.99, 0.955, 0.9, 0.815, 0.67], H = 30, X = 13.1, art: string[] = [], rows: string[][] = [];
    for (const r of CHART_ROWS) { if (r.row === 'w') rows.push(['わ', 'を', 'ん']); else if (r.row !== 'nn') rows.push(r.hira.filter(Boolean) as string[]); }
    const edge = (y: number) => { const q = Math.max(0, Math.min(rows.length, y)), i = Math.min(rows.length - 1, Math.floor(q)), f = q - i, a = i ? (W[i - 1] + W[i]) / 2 : W[0] * 0.92, b = i < W.length - 1 ? (W[i] + W[i + 1]) / 2 : W[i] * 0.84; return (a + (b - a) * f) * X; };
    const bulge = (x: number) => 0.55 * (1 - (x / X) ** 2), y0 = 4.6, plates = el('div', 'nb-plates');
    rows.forEach((row, i) => row.forEach((c, j) => {
      const n = row.length, h = H / rows.length, yt = y0 + i * h, yb = yt + h, at = (k: number, y: number) => -edge(y) + (2 * edge(y) * k) / n, gap = 0.1;
      const x1 = at(j, i) + gap, x2 = at(j + 1, i) - gap, x3 = at(j + 1, i + 1) - gap, x4 = at(j, i + 1) + gap, m1 = at(j, i + 0.5) + gap - (j ? 0.12 : 0.22), m2 = at(j + 1, i + 0.5) - gap + (j < n - 1 ? 0.12 : 0.22), has = own.has(c);
      const Y = (x: number, y: number) => y - bulge(x) + (y === yt ? gap : -gap), P = (x: number, y: number) => `${(15.5 + x).toFixed(2)} ${Y(x, y).toFixed(2)}`, mid = (yt + yb) / 2;
      art.push(`<path class="plate${has ? ' own' : ''}" d="M${P(x1, yt)}Q${P((x1 + x2) / 2, yt).replace(/ (\S+)$/, (_m, v: string) => ` ${(Number(v) - 0.05).toFixed(2)}`)} ${P(x2, yt)}L${(15.5 + m2).toFixed(2)} ${(mid - bulge(m2)).toFixed(2)}L${P(x3, yb)}Q${P((x3 + x4) / 2, yb)} ${P(x4, yb)}L${(15.5 + m1).toFixed(2)} ${(mid - bulge(m1)).toFixed(2)}Z"/>`);
      if (has) plates.append(this.kanaCell(c, 15.5 + (x1 + x2 + x3 + x4) / 4, mid - bulge((x1 + x2) / 2), Math.min(2, (x2 - x1) * 0.42)));
    }));
    const line = (side: number) => { const p: string[] = []; for (let i = 0; i <= 20; i++) { const y = (i / 20) * rows.length, e = edge(y) + 0.34; p.push(`${(15.5 + side * e).toFixed(2)} ${(y0 + (i / 20) * H - bulge(e)).toFixed(2)}`); } return p; };
    const rim = `M${line(-1).join('L')}C12 ${y0 + H + 1.1} 19 ${y0 + H + 1.1} ${line(1).reverse().join('L')}C21 ${y0 - 1.9} 10 ${y0 - 1.9} ${line(-1)[0]}Z`;
    box.append(svg('0 0 31 39', '<path class="tu-limb" d="M5.200 8.600C2.600 6.200.8 6.800.9 9.400 1 12 3 13.400 4.800 13.800zM25.800 8.600c2.600-2.400 4.400-1.800 4.300.8-.1 2.600-2.100 4-3.900 4.400zM5.400 28.600C3 29.600 2 32.200 3.400 33.900c1.500 1.600 4-.2 5.200-2.200zM25.600 28.600c2.400 1 3.400 3.600 2 5.300-1.500 1.600-4-.2-5.200-2.200zM14.400 35.200c.4 1.400.8 2.300 1.100 3.100.3-.8.7-1.700 1.100-3.100z"/><path class="tu-limb" d="M12.600 4.400C11.700 1.500 13.200.3 15.500.3s3.800 1.200 2.900 4.100z"/>' + (own.size >= 46 ? '<path class="tu-open" d="M14.100 2.200v.01M16.900 2.200v.01"/>' : '<path class="tu-eye" d="M13.500 2.300c.4-.5 1-.5 1.300 0M16.200 2.300c.4-.5 1-.5 1.300 0"/>') + `<path class="tu-shell" d="${rim}"/>` + art.join(''), 'nb-turtle'), plates);
    if (this.freshAt.has('@hira')) box.append(this.mark());
    if (!own.size) box.append(el('p', 'nb-caption it paper s', el('i', 'shade'), verse(str('emp.kana.river'))));
    return box;
  }
  /** A house in the lantern town. A window lights up when its sound is known. */
  private house(): HTMLElement {
    const box = el('div', 'nb-in nb-house'), own = this.game.kana().kata, plates = el('div', 'nb-plates'), art: string[] = [], rows: string[][] = [], y0 = 6.7, h = 2.93;
    for (const r of CHART_ROWS) { if (r.row === 'w') rows.push(['ワ', 'ヲ', 'ン']); else if (r.row !== 'nn') rows.push(r.kata.filter(Boolean) as string[]); }
    rows.forEach((row, i) => row.forEach((c, j) => {
      const n = row.length, w = n === 5 ? 4.62 : 4.62, x = 15.5 + (j - (n - 1) / 2) * (n === 5 ? 4.92 : 7.4), y = y0 + i * h, has = own.has(c), X = x - w / 2;
      art.push(`<path class="win${has ? ' own' : ''}" d="M${X.toFixed(2)} ${y.toFixed(2)}h${w}v${(h - 0.42).toFixed(2)}h${-w}z"/>`, has ? '' : `<path class="bars" d="M${x.toFixed(2)} ${y.toFixed(2)}v${(h - 0.42).toFixed(2)}M${X.toFixed(2)} ${(y + 1.2).toFixed(2)}h${w}"/>`);
      if (has) plates.append(this.kanaCell(c, x, y + (h - 0.42) / 2, 1.9));
    }));
    if (own.has('ー')) { art.push('<path class="win own" d="M13.200 36.100h4.600v2h-4.600z"/>'); plates.append(this.kanaCell('ー', 15.5, 37.1, 1.7)); }
    box.append(svg('0 0 31 39', '<path class="ho-sky" d="M.6.5h29.900v38H.5z"/><path class="ho-star" d="M4 3.200v.01M9 1.900v.01M24.500 2.500v.01M28 4.600v.01M2.600 6v.01M20 1.500v.01"/><path class="ho-wall" d="M2.600 6.200h25.800v32.300H2.600z"/><path class="ho-roof" d="M.7 6.500C5.200 5.700 9.200 4.600 11.900 2.700h7.200c2.700 1.900 6.700 3 11.200 3.800l-.4.95H1.100z"/><path class="ho-snow" d="M5.200 5.050C8 4.300 10.300 3.500 11.900 2.350c2.400-.35 4.800-.35 7.200 0 1.600 1.150 3.900 1.950 6.700 2.700-1.300.35-2.300-.25-3.500.05s-1.900.75-3.300.3-2.400.35-3.700.25-2.100-.6-3.500-.2-2.300-.1-3.300-.25-1.900.2-3.300-.15z"/><path class="ho-top" d="M12.300 2.300c1-.7 5.400-.7 6.400 0l-.2.5h-6z"/><path class="ho-smoke" d="M22.800 3.300c-.5-.7.6-1 .1-1.700s.5-1 .1-1.500"/><path class="ho-roof" d="M22 3.200h1.700v2.200H22z"/><path class="ho-snow" d="M21.800 3.300c.3-.5 1.800-.5 2.100 0z"/>' + art.join(''), 'nb-turtle'), plates);
    if (this.freshAt.has('@kata')) box.append(this.mark());
    if (!own.size) box.append(el('p', 'nb-caption it paper s', el('i', 'shade'), verse(str('emp.kana.lantern'))));
    return box;
  }
  private kanaCell(c: string, x: number, y: number, size: number): HTMLElement {
    const k = kanaOf(c), b = button('nb-kanacell', c, () => {}, inkLater(c, this.em * size, { weight: 1.12, seed: (c.codePointAt(0) ?? 0) % 9 }), el('span', 'nb-ro it', c === 'ー' ? '' : (k?.romaji ?? ''))); b.dataset.k = `sign:${c}`;
    b.style.left = `${x}em`; b.style.top = `${y}em`;
    // Point at it: the heavier sounds it has with rain on it, and its twin in the other table.
    const own = this.game.kana(), more = KANA.filter((q) => (q.base === c && q.char !== c) || q.char === k?.twin).filter((q) => (q.script === 'hira' ? own.hira : own.kata).has(q.char));
    if (more.length) { b.classList.add('more'); const s = el('span', 'nb-kin paper t', el('i', 'shade')); for (const m of more) s.append(signGloss({ glyph: m.char, script: m.script, state: 'known', sound: m.romaji } satisfies SignView, this.em * 1.9)); b.append(s); }
    return b;
  }

  /** Two pictures of a place, or the pencil corners where they belong. */
  private pictures(p: AlbumPage, from: number, head: boolean): HTMLElement {
    const box = el('div', 'nb-in nb-pictures'), sign = CLIMB.find((c) => c.id === p.id)?.sign ?? '';
    if (head) { const h = el('header', 'nb-album'); if (sign) h.append(inkLater(sign, this.em * 1.9, { color: ACT_TONE[p.act] ?? ACT_TONE[1], thirst: 0.5 })); h.append(el('span', 'pencil', words(p.title))); box.append(h); }
    p.pics.slice(from, from + 2).forEach((x, i) => {
      const f = el('figure', 'nb-print'), src = x.taken ? snaps.get(x.id) : undefined, pic = el('div', 'nb-photo'); f.style.rotate = `${[-1.4, 1.1, 0.8, -0.9][(from + i) % 4]}deg`;
      if (!x.taken) { pic.classList.add('want'); pic.append(svg('0 0 226 124', '<path d="M4 26C3 16 4 8 5 4 12 3 20 3 28 4M198 3C206 4 214 3 222 5 223 11 222 20 223 27M223 98C222 106 223 114 221 120 213 121 206 120 199 121M27 121C19 120 12 121 5 120 4 113 5 106 4 97"/>', 'nb-corners'), el('p', 'pencil', words(x.caption))); f.append(pic); box.append(f); return; }
      if (src) { const im = el('img'); im.src = src; im.alt = ''; im.draggable = false; pic.append(im); } else { pic.classList.add('blank'); if (sign) pic.append(inkLater(sign, this.em * 6, { color: '#cbbd9e', thirst: 0.7 })); }
      if (this.freshAt.has(`@pic:${x.id}`)) f.append(this.mark());
      const cap = el('figcaption', 'pencil'); if (x.was) cap.append(el('s', '', x.was), ' '); cap.append(words(x.caption)); f.append(pic, cap); box.append(f);
    });
    return box;
  }

  private envelopeText(): HTMLElement { const n = this.game.envelope(), box = el('div', 'nb-in nb-empty'); if (!n) box.append(el('p', 'it', sentences(str('emp.envelope')))); else if (this.game.climb() === 'done') box.append(el('p', 'it', sentences(str('re.envelope')))); return box; }
  /** The one from the first picture: wide, with a pointed flap on its long side. When there is a name on it, it stands upright, the flap at its side, and is read from top to bottom. */
  private envelope(): HTMLElement {
    const n = this.game.envelope(), box = el('div', 'nb-in nb-env'), e = el('div', 'nb-letter paper v', el('i', 'shade')), col = el('div', 'nb-to'); e.append(svg('0 0 226 160', '<path d="M2 156L108 78M224 156L118 78" class="seam"/><path d="M2 3L106 96Q113 101 120 96L224 3"/>', 'nb-flap')); if (!n) e.classList.add('blank');
    if (n) { const px = Math.min(this.em * 4, (this.em * 22) / [...n].length); for (const [i, c] of [...n].entries()) { const g = inkLater(c, px, { color: '#7a4a22', seed: i + 3, thirst: 0.6 }); const v = verticalForm(c); if (v !== 'plain') g.classList.add(`v-${v}`); col.append(g); } }
    e.append(col); box.append(e); if (this.freshAt.has('@envelope')) box.append(this.mark()); return box;
  }
}
const asSign = (w: BookWord): SignView => ({ glyph: w.glyph, script: w.kanji === w.glyph ? 'kanji' : 'hira', state: w.state, ...(w.meaning ? { meaning: w.meaning } : {}), ...(w.romaji ? { sound: w.romaji } : {}) });
