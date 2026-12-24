/**
 * "I have climbed before": the one page on which a climb from an older copy of the game comes into this one. For somebody who does not like settings.
 *
 *   in this browser      the climb is found by itself (store.others()): a slip with a picture she knows, "Go on from here"
 *                        (Firefox: only when this file lies in the place of the old one)
 *   anywhere else        three steps; the long word is pasted, or the small file dropped on the page or chosen. Then the same slip lies there.
 *
 * Nothing is lost: the old copy keeps its climb, and the one that was in this copy is put aside and lies here as well.
 */
import type { GamePort, OldClimb } from '../game/ports';
import { str } from '../game/strings';
import { store } from '../core/store';
import { inkGlyph } from './brush';
import { handOut } from './copy';
import { onKeys, typing, type Desk } from './desk';
import { button, el, leave, rem, svg, words } from './dom';
import { loadFonts } from './fonts';
import { gift } from './gift';
import { step } from './hand';
import { sign } from './mountain/page';
import { VH, VW, window1 } from './mountain/scroll';
import { makePaper } from './paper';
import { snaps } from './snaps';

const PRINT = /^:print:([\w.-]{1,40}):(data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,600000})$/gm;
/** The climb as a file: the long word, and the small prints of the notebook, one to a line. An older game can read it, too: it stops at the first colon. */
export const climbFile = (): string => [store.export(), ...snaps.all().map(([id, src]) => `:print:${id}:${src}`), ''].join('\n');
export const keepClimb = (): Promise<boolean> => handOut('kotonoha-climb.txt', climbFile(), 'text/plain;charset=utf-8');
export const printsIn = (text: string): [string, string][] => [...text.matchAll(PRINT)].map((m) => [m[1], m[2]]);

/** 'the 21st of December' would be a riddle in another country: '21 December'. */
const day = (t: number): string => { const d = new Date(t); return `${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'long' })}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** Whose climb it is, as far as it says so itself: name · last opened, or in which copy. The giver has climbs of his own in the same cupboard. */
export const whose = (c: OldClimb): string => [c.who, c.when ? str('old.when', { day: day(c.when) }) : c.made ? str('old.made', { day: day(c.made) }) : c.key === 'kotonoha.save' ? str('old.plain') : ''].filter(Boolean).join(' · ');
/** The climbs the cover of a new copy asks about: those of other copies with a name in them. (The game without one is the giver's own; it lies on the page.) */
export const beforeHer = (game: GamePort): OldClimb[] => (gift().begun === false ? [] : game.oldClimbs().filter((c) => !c.aside && c.key.startsWith('kotonoha.her.')));

/** Firefox gives every file on the disk a cupboard of its own; the others have one for all of them. */
const ownCupboard = (): boolean => location.protocol === 'file:' && /firefox/i.test(navigator.userAgent);

export class OldPage {
  private root: HTMLElement | null = null;
  constructor(private readonly desk: Desk, private readonly game: GamePort) {}
  get open(): boolean { return this.root !== null; }

  /** Resolves with the climb she wants to go on with, or null when she closes the page. What happens then is the caller's business (game.load). */
  show(): Promise<OldClimb | null> {
    if (this.root) return Promise.resolve(null);
    void loadFonts(); void makePaper();
    const d = this.desk, root = el('div', 'ol'), sheet = el('div', 'ol-sheet paper l', el('i', 'shade')), free = d.stage.hold('old'), unlock = d.stage.input.lock('ui'); this.root = root;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', str('old.title'));
    return new Promise((done) => {
      let over = false;
      const shut = (c: OldClimb | null) => { if (this.root !== root) return; this.root = null; off(); for (const [n, f] of drops) root.removeEventListener(n, f); free(); unlock(); root.classList.remove('on'); leave(root, 'out', 500); if (!c) d.sfx('fold'); done(c); };
      const here = this.game.oldClimbs().slice(0, 12), slips = el('div', 'ol-slips'), about = el('p', 'ol-text', words(str(here.length ? 'old.here' : ownCupboard() ? 'old.fox' : 'old.none')));
      /** One climb on a slip. */
      const slip = (c: OldClimb, prints: readonly [string, string][] = []): HTMLElement => {
        const pic = el('canvas', 'ol-pic'), k = Math.min(2.5, Math.max(1, devicePixelRatio || 1)), w = rem() * 11, z = w / (VW * 2 + 10), h = (VH * 2 + 10) * z; pic.width = Math.round(w * k); pic.height = Math.round(h * k); pic.style.width = `${w}px`; pic.style.height = `${h}px`; pic.setAttribute('aria-hidden', 'true');
        const g = pic.getContext('2d', { willReadFrequently: true }); if (g) { g.scale(k * z, k * z); window1(g, { id: c.view.id, title: '', sign: c.view.sign, act: c.view.act, detour: false, state: c.view.whole ? 'colour' : 'ink', lamp: 'none' }, VW + 5, VH + 5, 1, sign); }
        const go = button('btn ol-go', str('old.go'), () => { if (over) return; over = true; for (const [id, src] of prints) snaps.put(id, src); s.classList.add('taken'); said.textContent = str('save.ok'); d.sfx('stamp'); void d.wait(1.15).then(() => shut(c)); }, words(str('old.go'))); go.dataset.k = 'option:climb';
        const s = el('section', 'ol-slip', pic, el('div', 'ol-of', el('h2', 'ol-name', words(c.title)), el('p', 'ol-line', words(str('old.words', { n: String(c.words) }))), whose(c) ? el('p', 'ol-line', words(whose(c))) : null, c.aside ? el('p', 'ol-line it', words(str('old.aside'))) : null, go)); return s;
      };
      const said = el('p', 'ol-said it'); said.setAttribute('role', 'status');
      const found = (text: string) => {
        if (over) return; const c = this.game.readClimb(text); field.value = '';
        if (!c) { said.textContent = str('save.no'); d.sfx('thud'); return; }
        for (const x of slips.querySelectorAll('.brought')) x.remove(); const s = slip(c, printsIn(text)); s.classList.add('brought'); slips.prepend(s); about.replaceChildren(words(str('old.found'))); said.textContent = ''; d.sfx('unfold');
        s.scrollIntoView({ block: 'nearest' }); s.querySelector<HTMLElement>('.ol-go')?.focus({ preventScroll: true });
      };
      const file = (f: File | null | undefined) => { if (!f) return; if (f.size > 4e7) { said.textContent = str('save.no'); return; } void f.text().then(found, () => { said.textContent = str('save.no'); }); };
      const field = el('textarea', 'save-text ol-paste'); field.rows = 2; field.placeholder = str('old.paste'); field.setAttribute('aria-label', str('old.paste')); field.spellcheck = false; field.addEventListener('input', () => { if (field.value.trim().length > 12) found(field.value); });
      const pick = el('input'); pick.type = 'file'; pick.accept = '.txt,text/plain'; pick.hidden = true; pick.addEventListener('change', () => { file(pick.files?.[0]); pick.value = ''; });
      const choose = button('btn small', str('old.file'), () => pick.click(), words(str('old.file'))); choose.dataset.k = 'option:file';
      const steps = el('ol', 'ol-steps'); ['一', '二', '三'].forEach((c, i) => steps.append(el('li', '', inkGlyph(c, rem() * 2.1, { color: '#b0442a', weight: 1.2, hairs: false }), words(str((['old.step.1', 'old.step.2', 'old.step.3'] as const)[i])))));
      const way = el('div', 'ol-way', steps, field, el('div', 'ol-row', choose, pick)); way.hidden = here.length > 0;
      const else_ = button('btn small', str('old.way'), () => { way.hidden = false; else_.hidden = true; d.sfx('unfold'); way.scrollIntoView({ block: 'nearest' }); }, words(str('old.way'))); else_.dataset.k = 'option:else'; else_.hidden = !here.length;
      const close = button('btn small', str('close'), () => { if (!over) shut(null); }, words(str('close'))); close.dataset.k = 'close';
      for (const c of here) slips.append(slip(c));
      sheet.append(svg('0 0 120 60', '<path class="mz-l" d="M6 46c14-3 18-16 30-24 6-4 9 2 14 6 6 4 10-6 16-10 10-6 14 14 24 20 8 5 14 7 24 8"/><path class="mz-w" d="M4 26c20-6 26 6 44 2M60 8c16-4 24 4 42 0M82 22c10-3 18 1 30-2"/>', 'menu-draw'), el('h1', 'ol-title', words(str('old.title'))), about, slips, way, said, el('div', 'ol-row', else_, close));
      root.append(sheet); d.full.append(root); d.show(root); d.sfx('open');
      const drops: [string, (e: Event) => void][] = [['dragover', (e) => { e.preventDefault(); sheet.classList.add('over'); }], ['dragleave', () => sheet.classList.remove('over')], ['drop', (e) => { e.preventDefault(); sheet.classList.remove('over'); const t = (e as DragEvent).dataTransfer; if (t?.files.length) file(t.files[0]); else if (t) found(t.getData('text')); }]];
      for (const [n, f] of drops) root.addEventListener(n, f);
      root.addEventListener('pointerdown', (e) => { if (e.target === root && !over) shut(null); });
      const off = onKeys((e) => { if (e.code === 'Escape') { if (!over) shut(null); return true; } if (typing(e)) return false; if (e.code.startsWith('Arrow')) return step(e, [...sheet.querySelectorAll('button')].filter((b) => b.offsetParent)); return !(e.code === 'Tab' || e.code === 'Space' || e.code === 'Enter' || e.code.startsWith('Page') || e.ctrlKey || e.metaKey); });
      void d.wait(0.1).then(() => (slips.querySelector<HTMLElement>('.ol-go') ?? close).focus({ preventScroll: true }));
    });
  }
}
