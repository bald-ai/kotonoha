/**
 * The rest page: a sheet of washi folded in three. Folded it only says "go on"; the settings, the save, the credits and the postcard are
 * on the two panels that open to the right. The world stands still meanwhile and costs nothing.
 */
import type { App } from '../core/app';
import { bus } from '../core/events';
import { store } from '../core/store';
import type { GamePort } from '../game/ports';
import { str, type StrId } from '../game/strings';
import { STROKE_CREDIT } from '../ink';
import { onKeys, typing, type Desk } from './desk';
import { button, el, leave, rem, sentences, svg, words } from './dom';
import { FONT_CREDIT, loadFonts } from './fonts';
import { gift, isPersonal } from './gift';
import { step } from './hand';
import { knows } from './learn';
import { beforeHer, keepClimb } from './old';
import { makePaper } from './paper';
import { settings, type Settings } from './settings';
import { inkGlyph } from './brush';
import { roadDraw, roadText } from './road';

type Page = 'settings' | 'letter' | 'save' | 'credits' | 'postcard' | 'again';
export interface MenuHooks { how(): void; book(): void; cover(): void; /** The page for a climb from an older copy of the game. */ old(): void; postcard(): string; quality(q: Settings['picture']): void }

/** A choice in a row: the one that counts is circled with the brush, as on a Japanese form. */
export function circled<T>(name: string, options: readonly { value: T; text: string }[], now: () => T, set: (v: T) => void, sfx: () => void = () => {}): HTMLElement {
  const row = el('div', 'pick'); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', name);
  const all = options.map((o) => { const b = button('pick-o', o.text, () => { set(o.value); sfx(); mark(); }, svg('0 0 120 60', '<path d="M62 5C100 4 117 16 114 32S88 56 56 55 5 46 6 29 30 6 70 8"/>', 'pick-ring stretch'), words(o.text)); b.setAttribute('role', 'radio'); row.append(b); return b; });
  const mark = () => all.forEach((b, i) => b.setAttribute('aria-checked', String(options[i].value === now())));
  mark(); return row;
}

export class Menu {
  private root: HTMLElement | null = null;
  private close: (() => void) | null = null;
  constructor(private readonly desk: Desk, private readonly game: GamePort, private readonly hooks: MenuHooks) {}
  get open(): boolean { return this.root !== null; }
  toggle(page?: Page): void { if (this.close) this.close(); else this.show(page); }

  show(first?: Page, o: { fromCover?: boolean } = {}): void {
    if (this.root) return;
    const d = this.desk, free = d.stage.hold('menu'), unlock = d.stage.input.lock('ui');
    void loadFonts(); void makePaper(); // opened from the very first title they may not be there yet, and nothing goes on behind a page
    const root = el('div', 'menu'), sheet = el('div', 'menu-sheet'), a = el('section', 'menu-a paper m', el('i', 'shade')), bc = el('div', 'menu-bc'), b = el('section', 'menu-b paper m', el('i', 'shade')), c = el('section', 'menu-c paper m', el('i', 'shade'));
    this.root = root; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', str('hud.menu'));
    const shut = (then?: () => void) => { if (this.root !== root) return; this.root = this.close = null; off(); free(); unlock(); root.classList.remove('on'); leave(root, 'out', 520); d.sfx('close'); then?.(); };
    this.close = () => shut();
    const item = (id: StrId, run: () => void, k: string) => { const x = button('btn', str(id), run, words(str(id))); x.dataset.k = `option:${k}`; return x; };
    const open = (p: Page | null) => {
      const was = root.dataset.page; if (p) root.dataset.page = p; else delete root.dataset.page;
      if (p) { const [l, r] = this.pages(p, open, shut); b.replaceChildren(el('i', 'shade'), el('i', 'crease'), ...l); c.replaceChildren(el('i', 'shade'), el('i', 'crease'), ...r); if (!was) d.sfx('unfold'); else d.sfx('page', { gain: 0.6 }); } else d.sfx('fold');
      root.classList.toggle('wide', !!p); for (const x of list.querySelectorAll('.btn')) x.classList.toggle('now', (x as HTMLElement).dataset.k === `option:${p}`);
    };
    const list = el('nav', 'menu-list');
    if (!o.fromCover) list.append(item('pause.go', () => shut(), 'go'), item('how.title', () => shut(() => this.hooks.how()), 'how'), item('pause.book', () => shut(() => this.hooks.book()), 'book'));
    if (o.fromCover) list.append(item('how.title', () => shut(() => this.hooks.how()), 'how'));
    list.append(item('pause.settings', () => open(root.dataset.page === 'settings' ? null : 'settings'), 'settings'));
    if (this.game.climb() === 'new' || this.game.oldClimbs().some((c) => c.aside) || (this.game.places().length <= 3 && (gift().begun || beforeHer(this.game).length > 0))) list.append(item('old.title', () => shut(() => this.hooks.old()), 'old')); // not in the settings: whoever needs it does not like settings
    if (!o.fromCover) list.append(item('pause.cover', () => shut(() => this.hooks.cover()), 'cover')); else list.append(item('close', () => shut(), 'close'));
    const goal = o.fromCover ? null : this.game.goal(), how = goal && this.game.how();
    const way = o.fromCover ? undefined : this.game.way?.(), far = way && way.of > 1 ? el('div', way.at > 0 ? 'menu-far on-way' : 'menu-far', roadDraw(way.at, way.of, { small: true }), words(roadText(way.at, way.of), 'rd-text')) : null; // how far is it? (he asked)
    a.append(far ?? svg('0 0 120 60', '<path class="mz-l" d="M6 46c14-3 18-16 30-24 6-4 9 2 14 6 6 4 10-6 16-10 10-6 14 14 24 20 8 5 14 7 24 8"/><path class="mz-w" d="M4 26c20-6 26 6 44 2M60 8c16-4 24 4 42 0M82 22c10-3 18 1 30-2"/>', 'menu-draw'), words(str('pause.title'), 'menu-title'), goal ? el('p', 'menu-goal it', sentences(goal), how ? el('br') : null, how ? el('span', 'menu-how', sentences(how)) : null) : el('span'), list, el('p', 'menu-foot', words(str(store.persistent ? 'pause.saved' : 'sys.nosave'))));
    bc.append(b, c); sheet.append(a, bc); root.append(sheet); d.full.append(root); d.show(root); d.sfx('open');
    root.addEventListener('pointerdown', (e) => { if (e.target === root) shut(); });
    const off = onKeys((e) => {
      if (typing(e)) return e.code === 'Escape' ? ((e.target as HTMLElement).blur(), true) : false;
      if (e.code === 'Escape') { if (root.dataset.page) open(null); else shut(); return true; }
      if ((e.target instanceof HTMLInputElement)) return false;
      if (e.code.startsWith('Arrow')) return step(e, [...root.querySelectorAll<HTMLElement>('button,input,textarea')].filter((x) => x.offsetParent !== null && getComputedStyle(x).visibility !== 'hidden'));
      return e.code === 'KeyB' || e.code === 'KeyJ' || e.code === 'KeyH' || e.code === 'KeyE';
    });
    if (first) open(first);
    void d.wait(0.1).then(() => (list.firstElementChild as HTMLElement).focus({ preventScroll: true }));
  }

  private pages(p: Page, open: (p: Page | null) => void, shut: (then?: () => void) => void): [Node[], Node[]] {
    const d = this.desk, s = settings.get(), tick = () => d.sfx('tick');
    const row = (id: StrId, ...x: Node[]) => el('div', 'set-row', words(str(id), 'set-name'), ...x);
    const slide = (id: StrId, key: 'music' | 'sfx') => {
      const i = el('input', 'slide'); i.type = 'range'; i.min = '0'; i.max = '1'; i.step = '0.05'; i.value = String(s[key]); i.setAttribute('aria-label', str(id));
      const paint = () => i.style.setProperty('--v', `${Number(i.value) * 100}%`); paint();
      i.addEventListener('input', () => { paint(); settings.set({ [key]: Number(i.value), ...(Number(i.value) > 0 ? { muted: false } : {}) }); mute.setAttribute('aria-pressed', String(settings.get().muted)); }); i.addEventListener('change', () => d.sfx('drum', { gain: 0.6 }));
      return row(id, i);
    };
    const link = (id: StrId, page: Page) => { const b = button('btn small', str(id), () => open(page), words(str(id))); b.dataset.k = `option:${page}`; return b; };
    const yes = [{ value: false, text: str('set.no') }, { value: true, text: str('set.yes') }];
    const mute = button('btn small mute', str('set.mute'), () => { settings.set({ muted: !settings.get().muted }); mute.setAttribute('aria-pressed', String(settings.get().muted)); }, svg('0 0 24 24', '<path d="M4 9h4l6-5v16l-6-5H4z"/><path class="x" d="M17 8l5 8M22 8l-5 8"/>'), words(str('set.mute'))); mute.setAttribute('aria-pressed', String(s.muted));
    switch (p) {
      case 'settings': return [[
        slide('set.music', 'music'), slide('set.sound', 'sfx'), el('div', 'set-row', mute),
        row('set.text', circled(str('set.text'), ([0, 1, 2] as const).map((v) => ({ value: v, text: knows(this.game, '小', '中', '大') ? '小中大'[v] : 'A' })), () => settings.get().text, (v) => settings.set({ text: v }), tick)),
        row('set.motion', circled(str('set.motion'), yes, () => settings.calm, (v) => settings.set({ calm: v }), tick)),
        el('div', 'set-links', link('save.title', 'save'), link('set.again', 'again'), this.game.climb() === 'done' || store.scene.startsWith('a4s4') ? link('set.letter', 'letter') : null),
      ], [
        row('set.todo', circled(str('set.todo'), (['always', 'pause'] as const).map((v) => ({ value: v, text: str(`set.todo.${v}` as StrId) })), () => settings.get().todo ?? 'always', (v) => settings.set({ todo: v }), tick)),
        row('set.hints', circled(str('set.hints'), ([1, 2, 3] as const).map((v) => ({ value: v, text: str(`set.hints.${v}` as StrId) })), () => settings.get().help, (v) => settings.set({ help: v }), tick)),
        row('set.brush', ...(knows(this.game, '書') ? [inkGlyph('書', rem() * 1.5, { weight: 1.12 })] : []), circled(str('set.brush'), (['guided', 'free', 'skip'] as const).map((v) => ({ value: v, text: str(`set.brush.${v}` as StrId) })), () => settings.get().brush, (v) => settings.set({ brush: v }), tick)),
        row('set.picture', circled(str('set.picture'), (['auto', 'light', 'fine', 'full'] as const).map((v) => ({ value: v, text: str(`set.picture.${v}` as StrId) })), () => settings.get().picture, (v) => { settings.set({ picture: v }); this.hooks.quality(v); }, tick)),
        el('div', 'set-links', document.fullscreenEnabled ? button('btn small', str('set.full'), () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen().catch(() => undefined); }, words(str('set.full'))) : null, link('set.credits', 'credits'), isPersonal() ? null : link('post.title', 'postcard')), // the postcard is a tool for him, not for her
      ]];
      case 'letter': return [[
        words(str('set.letter'), 'page-title'), el('p', 'page-text', words(str('set.letter.about'))),
        row('set.furi', circled(str('set.furi'), [{ value: false, text: str('set.furi.touch') }, { value: true, text: str('set.furi.all') }], () => settings.get().furigana, (v) => settings.set({ furigana: v }), tick)),
      ], [
        row('set.english', circled(str('set.english'), [{ value: 'line' as const, text: str('set.english.line') }, { value: 'tap' as const, text: str('set.english.tap') }], () => settings.get().english, (v) => settings.set({ english: v }), tick)),
        el('div', 'set-links', link('pause.settings', 'settings')),
      ]];
      case 'save': {
        const out = el('textarea', 'save-text'); out.readOnly = true; out.rows = 3; out.value = store.export(); out.setAttribute('aria-label', str('save.word')); const said = el('span', 'save-said it'), said2 = el('span', 'save-said it');
        return [[
          words(str('save.title'), 'page-title'), el('p', 'page-text', words(str('save.about'))),
          el('div', 'set-links', button('btn', str('save.file'), () => { void keepClimb().then((ok) => { said.textContent = str(ok ? 'save.kept' : 'save.nofile'); if (ok) d.sfx('stamp'); }); }, words(str('save.file'))), said),
          words(str('save.word'), 'set-name'), out, el('div', 'set-links', button('btn small', str('save.copy'), () => copy(out, () => { said2.textContent = str('save.copied'); }), words(str('save.copy'))), said2),
        ], [
          words(str('save.bring'), 'page-title'), el('p', 'page-text', words(str('save.bring.about'))),
          el('div', 'set-links', button('btn', str('save.bring.go'), () => shut(() => this.hooks.old()), words(str('save.bring.go')))), el('div', 'set-links', link('pause.settings', 'settings')),
        ]];
      }
      case 'credits': return [[
        words(str('set.credits'), 'page-title'), el('p', 'page-text', words(str('cred.rest'))), el('p', 'page-text', words(str('cred.tech', { fonts: FONT_CREDIT }))),
      ], [
        el('p', 'page-text', words(str('cred.kanjivg'))), el('p', 'page-text fine', STROKE_CREDIT, el('br'), 'creativecommons.org/licenses/by-sa/3.0', el('br'), 'three.js © 2010–2026 three.js authors, MIT', el('br'), 'openfontlicense.org'), el('div', 'set-links', link('pause.settings', 'settings')),
      ]];
      case 'postcard': {
        const t = el('textarea', 'save-text'); t.readOnly = true; t.rows = 11; t.value = this.hooks.postcard(); t.setAttribute('aria-label', str('post.title')); const said = el('span', 'save-said it');
        return [[words(str('post.title'), 'page-title'), el('p', 'page-text', words(str('post.about'))), svg('0 0 200 120', '<path d="M6 8h188v104H6z" class="pc-c"/><path d="M150 18h34v40h-34z" class="pc-s"/><path d="M156 50l9-16 6 8 4-6 5 14z" class="pc-m"/><path d="M104 20v82M116 74h64M116 86h64M116 98h44" class="pc-l"/><path d="M14 92l22-40 12 16 14-30 34 54z" class="pc-m"/><circle cx="132" cy="40" r="15" class="pc-r"/><path d="M122 34h20M122 40h20M122 46h20" class="pc-r"/>', 'pc')], [
          t, el('div', 'set-links', button('btn small', str('post.copy'), () => copy(t, () => { said.textContent = str('post.copied'); }), words(str('post.copy'))), said, link('pause.settings', 'settings')),
        ]];
      }
      case 'again': return [[words(str('set.again'), 'page-title'), el('p', 'page-text', words(str('set.again.ask')))], [el('div', 'set-links tall', button('btn', str('set.again.no'), () => open('settings'), words(str('set.again.no'))), button('btn', str('set.again.yes'), () => shut(() => void this.game.begin(true)), words(str('set.again.yes'))))]];
    }
  }
}

export function copy(t: HTMLTextAreaElement, done: () => void): void {
  const byHand = () => { t.focus(); t.select(); try { if (document.execCommand('copy')) done(); } catch { /* she can press Ctrl+C, the text is selected */ } };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t.value).then(done, byHand); else byHand();
}
/** Picture quality: automatic lets the governor work; the others pin it. */
export function applyQuality(app: App, q: Settings['picture']): void {
  const g = app.governor; g.locked = q !== 'auto';
  if (q === 'auto') { app.resize(app.params.tier ?? 0); return; }
  app.resize(q === 'full' ? 2 : q === 'fine' ? 1 : 0); app.pipe.setScale(q === 'light' ? 0.67 : 1);
}
