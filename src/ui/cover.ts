/**
 * The cover. First time: the title, one word, "Open", over the picture of two mittens and a blank envelope. No menu.
 * With a saved climb: "Go on" and the places she knows. After the end: おかえり, read it again, walk up again, write back.
 * The scene behind it is live (app.go(..., { backdrop: true })); its first click also wakes the sound.
 */
import { keep } from '../core/keep';
import { bus } from '../core/events';
import type { GamePort } from '../game/ports';
import { hasStr, str } from '../game/strings';
import { InkWriter, inkGlyph } from './brush';
import { sealPath } from './cut';
import { onKeys, type Desk } from './desk';
import { button, el, ja, leave, rem, svg, words } from './dom';
import { step } from './hand';
import { isPersonal } from './gift';
import { settings } from './settings';

export type CoverChoice = { go: 'begin' | 'fresh' | 'read' | 'answer' } | { visit: string };

export class Cover {
  private root: HTMLElement | null = null;
  constructor(private readonly desk: Desk, private readonly game: GamePort, private readonly rest: () => void, private readonly giver: () => void = () => {}) {}
  get open(): boolean { return this.root !== null; }

  /** Shows the cover and waits for her choice. It fades as soon as she has chosen; what happens then is the caller's business. */
  show(o: { extras?: boolean } = {}): Promise<CoverChoice> {
    const d = this.desk, state = this.game.climb(), day = d.stage.mood.num('night') < 0.5, root = el('div', `cover ${state}${day ? ' day' : ''}`), name = el('h1', 'cover-name'), brush = el('canvas', 'cover-brush'), px = Math.min(rem() * 8.2, d.stage.height * 0.205), k = Math.min(3, Math.max(1, devicePixelRatio || 1));
    this.root = root;
    brush.width = Math.round(px * 1.3 * k); brush.height = Math.round(px * 3.15 * k); brush.style.width = `${px * 1.3}px`; brush.style.height = `${px * 3.15}px`; brush.setAttribute('aria-hidden', 'true');
    const seal = el('div', 'cover-seal seal', svg('0 0 100 100', `<path d="${sealPath(8, 10, 1.6)}" fill="var(--shu)"/>`)); for (const c of 'ことのは') seal.append(inkGlyph(c, rem() * 1.12, { color: '#fff4e0', weight: 1.5, hairs: false }));
    name.append(el('span', 'sr', str('cover.title')), brush, seal);
    const title = str('cover.title'), latin = el('div', 'cover-latin it', title[0] + title.slice(1).toLowerCase()); latin.setAttribute('aria-hidden', 'true');
    const menu = state === 'new' ? el('nav', 'cover-menu') : el('nav', 'cover-menu paper m', el('i', 'shade')); // the first time one word over a calm picture; later a slip of paper, the picture may be anything
    root.append(el('div', 'cover-title', name, latin), menu);
    d.full.append(root); d.show(root);
    void this.write(brush.getContext('2d', { willReadFrequently: true })!, px * k, seal, day ? '#241f26' : '#fdf4e2');

    return new Promise((done) => {
      let over = false;
      const go = (c: CoverChoice) => { if (over) return; over = true; off(); bus.emit('gesture'); d.sfx('click'); this.root = null; root.classList.remove('on'); leave(root, 'out', 1300); done(c); };
      const item = (id: 'cover.open' | 'cover.go' | 'cover.read' | 'cover.walk' | 'cover.answer', c: CoverChoice, cls = '') => { const b = button(`btn ${cls}`, str(id), () => go(c), words(str(id))); b.dataset.k = `option:${'go' in c ? c.go : 'visit'}`; menu.append(b); return b; };
      if (state === 'new') item('cover.open', { go: 'begin' }, 'first');
      else if (state === 'going') item('cover.go', { go: 'begin' }, 'first');
      else {
        const home = button('cover-home', str('cover.home'), () => { hello.hidden = !hello.hidden; }, ja(str('cover.home'))), hello = el('span', 'cover-hello it', str('cover.home.en')); hello.hidden = true;
        menu.append(el('div', 'cover-hi', home, hello)); if (o.extras !== false) item('cover.read', { go: 'read' }, 'first'); item('cover.walk', { go: 'fresh' }); if (o.extras !== false) item('cover.answer', { go: 'answer' });
      }
      const places = this.game.places();
      if (state !== 'new' && places.length > 1) { const b = button('btn small', str('cover.places'), () => this.places((id) => go({ visit: id })), words(str('cover.places'))); b.dataset.k = 'option:places'; menu.append(b); }
      root.append(el('div', 'cover-small paper s', el('i', 'shade'), svg('0 0 64 48', '<path d="M10 8h15v30H10z" class="k"/><path d="M32 24h27v14H32z" class="p"/><path d="M32 24h27v14H32z" class="k"/><path d="M31 9c8-4 15-1 17 7M52 11l-4 6-6-4" class="v line"/>', 'tell-draw'), words(str('sys.small'))));
      const foot = el('div', 'cover-foot'), sound = button('cover-sound', str('set.mute'), () => { settings.set({ muted: !settings.get().muted }); paint(); }, svg('0 0 40 24', '<path class="bell" d="M4 9h5l7-6v18l-7-6H4z"/><path class="wave" d="M21 8c2 2 2 6 0 8M26 5c4 4 4 10 0 14M31 2c6 6 6 14 0 20"/><path class="x" d="M22 7l9 10M31 7l-9 10"/>'), state === 'new' ? words(str('cover.sound'), 'cover-hint') : null), paint = () => sound.setAttribute('aria-pressed', String(settings.get().muted));
      sound.dataset.k = 'mute'; paint(); foot.append(sound); root.append(foot);
      const mark = button('mark mark-menu cover-rest', str('hud.menu'), () => this.rest(), svg('0 0 100 100', '<path class="mn-paper" d="M50 5C78 3 97 24 95 51S77 97 49 95 4 77 6 48 22 7 50 5z"/>')); mark.dataset.k = 'menu'; mark.append(el('span', 'mn-sign', svg('0 0 40 40', '<path d="M8 11h24M8 20h24M8 29h24" fill="none" stroke="var(--sumi)" stroke-width="3.600" stroke-linecap="round"/><circle cx="15" cy="11" r="4" fill="var(--shu)"/><circle cx="25" cy="20" r="4" fill="var(--shu)"/><circle cx="13" cy="29" r="4" fill="var(--shu)"/>'))); root.append(mark);
      // The giver's way in, which nobody finds by accident: the word "giver" typed here, or a finger held on the red seal for four seconds.
      // In her own copy only #giver is left.
      let typed = '', held = 0; const letGo = () => { clearTimeout(held); };
      if (!isPersonal()) seal.addEventListener('pointerdown', () => { letGo(); held = setTimeout(() => this.giver(), 4000) as unknown as number; }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) seal.addEventListener(t, letGo);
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

  /** The places she has been to, along the path up the mountain. */
  private places(pick: (id: string) => void): void {
    const d = this.desk, list = this.game.places(), page = el('div', 'places'), sheet = el('div', 'places-sheet paper l', el('i', 'shade')), way = el('ol', 'places-way');
    const shut = () => { off(); page.classList.remove('on'); leave(page, 'out', 420); };
    let act = -1;
    for (const p of list) { if (p.act !== act) { act = p.act; const t = `act${act}.name`; way.append(el('li', 'places-act it', hasStr(t) ? words(str(t)) : '')); } const b = button('btn small', p.title, () => { shut(); pick(p.id); }, words(p.title)); b.dataset.k = `option:${p.id}`; way.append(el('li', 'places-one', b)); }
    const close = button('btn small', str('close'), shut, words(str('close'))); close.dataset.k = 'close';
    sheet.append(svg('0 0 300 420', '<path class="pl-m" d="M6 412C40 390 52 330 84 300s34-70 58-96c10-12 14-62 26-84 8-14 14-40 24-62 8 26 12 44 20 58 14 26 14 60 24 74 22 30 14 62 30 84s8 70 26 138"/><path class="pl-i" d="M192 58c-6 34-2 60-14 92M198 78c8 30 6 44 16 70M150 214c-8 30-22 44-30 78M226 200c4 34 16 50 20 90"/><path class="pl-s" d="M176 104c6 8 10-2 16 6s10-4 18 4"/><path class="pl-w" d="M60 408c60-20 150-12 170-40s-128-20-122-52 110-10 116-40-78-14-74-42 60-10 60-36-30-22-18-50"/>', 'places-hill'), way, close);
    page.append(sheet); d.full.append(page); d.show(page); d.sfx('unfold');
    page.addEventListener('pointerdown', (e) => { if (e.target === page) shut(); });
    const off = onKeys((e) => { if (e.code === 'Escape') { shut(); return true; } if (e.code.startsWith('Arrow')) return step(e, [...page.querySelectorAll('button')]); return e.code === 'KeyB' || e.code === 'KeyH'; });
    void d.wait(0.1).then(() => page.querySelector('button')?.focus({ preventScroll: true }));
  }
}
