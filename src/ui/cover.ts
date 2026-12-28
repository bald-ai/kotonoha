/**
 * The cover. First time: the title, one word, "Open", over the picture of two mittens and a blank envelope. No menu.
 * In a copy for somebody who has begun already (gift().begun): "I have climbed before" comes first (old.ts).
 * With a saved climb: "Go on" and the places she knows. After the end: おかえり, read it again, breakfast above the clouds (a4d, the morning after), walk up again, write back; and a touch beside the slip only
 * takes the title away, so that she can sit at her window (the sky brings it back).
 * The scene behind it is live (app.go(..., { backdrop: true })); its first click also wakes the sound.
 */
import { keep } from '../core/keep';
import { bus } from '../core/events';
import type { GamePort, OldClimb } from '../game/ports';
import { str } from '../game/strings';
import { InkWriter, inkGlyph } from './brush';
import { sealPath } from './cut';
import { onKeys, type Desk } from './desk';
import { button, el, ja, leave, rem, svg, words } from './dom';
import { step } from './hand';
import { gift, isPersonal } from './gift';
import { Mountain } from './mountain/page';
import { beforeHer, OldPage, whose } from './old';
import { settings } from './settings';

export type CoverChoice = { go: 'begin' | 'fresh' | 'read' | 'answer' | 'look' } | { visit: string } | { climb: OldClimb };

export class Cover {
  private root: HTMLElement | null = null;
  constructor(private readonly desk: Desk, private readonly game: GamePort, private readonly rest: () => void, private readonly giver: () => void = () => {}) {}
  get open(): boolean { return this.root !== null; }
  /** While it is up: the page for a climb from an older copy. */
  old: (() => void) | null = null;

  /** Shows the cover and waits for her choice. It fades as soon as she has chosen; what happens then is the caller's business. */
  show(o: { extras?: boolean; going?: boolean } = {}): Promise<CoverChoice> {
    const d = this.desk, state = o.going ? 'going' : this.game.climb(), day = d.stage.mood.num('night') < 0.5, root = el('div', `cover ${state}${day ? ' day' : ''}`), name = el('h1', 'cover-name'), brush = el('canvas', 'cover-brush'), px = Math.min(rem() * 8.2, d.stage.height * 0.205), k = Math.min(3, Math.max(1, devicePixelRatio || 1));
    this.root = root;
    brush.width = Math.round(px * 1.3 * k); brush.height = Math.round(px * 3.15 * k); brush.style.width = `${px * 1.3}px`; brush.style.height = `${px * 3.15}px`; brush.setAttribute('aria-hidden', 'true');
    const seal = el('div', 'cover-seal seal', svg('0 0 100 100', `<path d="${sealPath(8, 10, 1.6)}" fill="var(--shu)"/>`)); for (const c of 'ことのは') seal.append(inkGlyph(c, rem() * 1.12, { color: '#fff4e0', weight: 1.5, hairs: false }));
    name.append(el('span', 'sr', str('cover.title')), brush, seal);
    const title = str('cover.title'), latin = el('div', 'cover-latin it', title[0] + title.slice(1).toLowerCase()); latin.setAttribute('aria-hidden', 'true');
    const before = state === 'new' ? beforeHer(this.game) : [], asks = before.length > 0; if (asks) root.classList.add('asks');
    const menu = state === 'new' && !asks ? el('nav', 'cover-menu') : el('nav', 'cover-menu paper m', el('i', 'shade')); // the first time one word over a calm picture; later a slip of paper, the picture may be anything
    root.append(el('div', 'cover-title', name, latin), menu);
    d.full.append(root); d.show(root);
    void this.write(brush.getContext('2d', { willReadFrequently: true })!, px * k, seal, day ? '#241f26' : '#fdf4e2');

    return new Promise((done) => {
      let over = false;
      const go = (c: CoverChoice) => { if (over) return; over = true; off(); away?.(); this.old = null; bus.emit('gesture'); d.sfx('click'); this.root = null; root.classList.remove('on'); leave(root, 'out', 1300); done(c); };
      const item = (id: 'cover.open' | 'old.open' | 'cover.go' | 'cover.read' | 'cover.walk' | 'cover.answer' | 'cover.breakfast' | 'cover.fresh.yes' | 'cover.fresh.no', c: CoverChoice, cls = '') => { const b = button(`btn ${cls}`, str(id), () => go(c), words(str(id))); b.dataset.k = `option:${'go' in c ? c.go : 'visit'}`; menu.append(b); return b; };
      this.old = () => { void new OldPage(d, this.game).show().then((climb) => { if (climb) go({ climb }); }); };
      if (state === 'new') { // one word. Only a copy that finds another climb in this browser asks, and says whose it is; nothing is taken over by itself
        const other = (id: 'old.title' | 'old.mine' | 'old.else', cls: string) => { const b = button(`btn ${cls}`, str(id), () => this.old?.(), words(str(id))); b.dataset.k = 'option:old'; menu.append(b); }, one = before.length === 1 ? before[0] : null;
        if (asks) menu.append(el('p', 'cover-before it', words(str('old.before'))));
        if (one) { const b = button('btn first cover-on', str('old.from', { place: one.title }), () => go({ climb: one }), words(str('old.from', { place: one.title }))); b.dataset.k = 'option:climb'; menu.append(b, el('p', 'cover-whose', words(whose(one)))); }
        else if (asks) other('old.mine', 'first'); else if (gift().begun) other('old.title', 'first');
        item(asks ? 'old.open' : 'cover.open', { go: 'begin' }, menu.querySelector('.first') ? '' : 'first'); if (one) other('old.else', 'small');
      }
      else if (state === 'going') item('cover.go', { go: 'begin' }, 'first');
      else {
        const home = button('cover-home', str('cover.home'), () => { hello.hidden = !hello.hidden; }, ja(str('cover.home'))), hello = el('span', 'cover-hello it', str('cover.home.en')); hello.hidden = true;
        menu.append(el('div', 'cover-hi', home, hello)); if (o.extras !== false) item('cover.read', { go: 'read' }, 'first'); if (this.game.morning) item('cover.breakfast', { visit: this.game.morning }); item('cover.walk', { go: 'fresh' }); if (o.extras !== false) item('cover.answer', { go: 'answer' });
      }
      const places = this.game.places();
      if (state !== 'new' && places.length > 1) { const b = button('btn small', str('cover.places'), () => this.places((id) => go({ visit: id })), words(str('cover.places'))); b.dataset.k = 'option:places'; menu.append(b); }
      if (state === 'going' && this.game.climb() === 'going') { // from the first page again. Asked twice, and the climb that is here is put aside, not thrown away
        const ask = button('btn small', str('cover.fresh'), () => { d.sfx('click'); menu.querySelector<HTMLElement>('[data-k="option:begin"]')!.hidden = true; for (const b of menu.querySelectorAll<HTMLElement>('.btn.small')) b.hidden = true; menu.append(el('p', 'cover-whose cover-kept', words(str('cover.fresh.line')))); item('cover.fresh.yes', { go: 'fresh' }); item('cover.fresh.no', { go: 'begin' }, 'small'); menu.querySelector<HTMLElement>('[data-k="option:fresh"]')?.focus({ preventScroll: true }); }, words(str('cover.fresh')));
        ask.dataset.k = 'option:again'; menu.append(ask);
      }
      root.append(el('div', 'cover-small paper s', el('i', 'shade'), svg('0 0 64 48', '<path d="M10 8h15v30H10z" class="k"/><path d="M32 24h27v14H32z" class="p"/><path d="M32 24h27v14H32z" class="k"/><path d="M31 9c8-4 15-1 17 7M52 11l-4 6-6-4" class="v line"/>', 'tell-draw'), words(str('sys.small'))));
      const foot = el('div', 'cover-foot'), sound = button('cover-sound', str('set.mute'), () => { settings.set({ muted: !settings.get().muted }); paint(); }, svg('0 0 40 24', '<path class="bell" d="M4 9h5l7-6v18l-7-6H4z"/><path class="wave" d="M21 8c2 2 2 6 0 8M26 5c4 4 4 10 0 14M31 2c6 6 6 14 0 20"/><path class="x" d="M22 7l9 10M31 7l-9 10"/>'), state === 'new' ? words(str('cover.sound'), 'cover-hint') : null), paint = () => sound.setAttribute('aria-pressed', String(settings.get().muted));
      sound.dataset.k = 'mute'; paint(); foot.append(sound); root.append(foot);
      const mark = button('mark mark-menu cover-rest', str('hud.menu'), () => this.rest(), svg('0 0 100 100', '<path class="mn-paper" d="M50 5C78 3 97 24 95 51S77 97 49 95 4 77 6 48 22 7 50 5z"/>')); mark.dataset.k = 'menu'; mark.append(el('span', 'mn-sign', svg('0 0 40 40', '<path d="M8 11h24M8 20h24M8 29h24" fill="none" stroke="var(--sumi)" stroke-width="3.600" stroke-linecap="round"/><circle cx="15" cy="11" r="4" fill="var(--shu)"/><circle cx="25" cy="20" r="4" fill="var(--shu)"/><circle cx="13" cy="29" r="4" fill="var(--shu)"/>'))); root.append(mark);
      // The giver's way in, which nobody finds by accident: the word "giver" typed here, or a finger held on the red seal for four seconds.
      // In her own copy only #giver is left.
      let typed = '', held = 0; const letGo = () => { clearTimeout(held); };
      if (!isPersonal()) seal.addEventListener('pointerdown', () => { letGo(); held = setTimeout(() => this.giver(), 4000) as unknown as number; }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) seal.addEventListener(t, letGo);
      // The first time there is one word and one envelope, and whoever sees a big envelope clicks the envelope (a tester did, and nothing happened): the whole picture opens it.
      if (state === 'new' && !asks) { root.classList.add('whole'); root.addEventListener('click', (e) => { if (!(e.target as Element).closest('button,.cover-seal,a')) menu.querySelector<HTMLElement>('.first')?.click(); }); }
      const away = state === 'done' ? bus.on('cover:look', () => { if (d.full.lastElementChild === root) go({ go: 'look' }); }) : null; // she has touched the picture behind it
      const off = onKeys((e) => {
        if (d.full.lastElementChild !== root) return false;
        if (/^[a-z]$/i.test(e.key)) { typed = (typed + e.key.toLowerCase()).slice(-5); if (typed === 'giver' && !isPersonal()) { typed = ''; this.giver(); return true; } }
        if (e.code === 'Escape') { this.rest(); return true; }
        if ((e.code === 'Enter' || e.code === 'Space') && !(document.activeElement instanceof HTMLButtonElement)) { menu.querySelector<HTMLElement>('.first')?.click(); return true; }
        if (e.code.startsWith('Arrow')) return step(e, [...root.querySelectorAll('button')]);
        return e.code === 'KeyB' || e.code === 'KeyJ' || e.code === 'KeyH' || e.code === 'KeyE';
      });
    });
  }

  /** 言ノ葉 writes itself, from top to bottom, then the seal comes down. */
  private async write(g: CanvasRenderingContext2D, px: number, seal: HTMLElement, color: string): Promise<void> {
    const d = this.desk, chars = ['言', 'ノ', '葉'], sizes = [1, 0.72, 1.06], ys = [0.1, 1.12, 1.82];
    const at = (i: number) => new InkWriter(g, chars[i], px * (0.65 - sizes[i] / 2), px * ys[i], px * sizes[i], { color, seed: 11 + i, weight: 1.12, thirst: 0.5 });
    if (settings.calm) { for (let i = 0; i < 3; i++) at(i).finish(); keep(g.canvas); seal.classList.add('down'); return; }
    await d.wait(0.7);
    for (let i = 0; i < 3 && this.root; i++) { const w = at(i); d.sfx('brushdown', { gain: 0.35 }); await d.stage.script.tween(w.seconds * 0.3, (k) => w.to(k)); w.finish(); await d.wait(0.16); }
    keep(g.canvas);
    await d.wait(0.25); if (this.root) { seal.classList.add('down'); d.sfx('stamp', { gain: 0.6 }); }
  }

  /** The places she knows, on the scroll of the notebook. */
  private places(pick: (id: string) => void): void {
    const d = this.desk, page = el('div', 'mt-over'), W = d.stage.width, H = d.stage.height, tall = W <= H, room = rem() * 1.6, w = Math.floor(tall ? Math.min(W - room, (H - rem() * 6) * 0.62) : Math.min(W - room, ((H - rem() * 5.4) * 1000) / 620));
    const shut = () => { off(); page.classList.remove('on'); leave(page, 'out', 420); };
    const map = new Mountain(d, this.game, tall, w, (id) => { shut(); pick(id ?? this.game.map().back?.id ?? this.game.map().home); }), close = button('btn small mt-shut', str('close'), shut, words(str('close'))); close.dataset.k = 'close';
    page.append(map.root, close); d.full.append(page); d.show(page); d.sfx('unfold');
    page.addEventListener('pointerdown', (e) => { if (e.target === page && !map.hide()) shut(); });
    const off = onKeys((e) => { if (e.code === 'Escape') { if (!map.hide()) shut(); return true; } if (e.code.startsWith('Arrow')) return step(e, [...page.querySelectorAll('button')]); return e.code === 'KeyB' || e.code === 'KeyH'; });
    void d.wait(0.1).then(() => (page.querySelector<HTMLElement>('[aria-current]') ?? close).focus({ preventScroll: true }));
  }
}
