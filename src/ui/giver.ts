/**
 * The giver's page. He fills in her name, her colours, his name and a few words, reads the letter if he wants to, and gets her copy of the file.
 *
 * How he gets here (she must not stumble on it): #giver at the end of the address, or the word "giver" typed on the cover, or a finger held on
 * the red seal of the cover for four seconds. A closed door comes first and says that this page spoils the best part.
 */
import type { GamePort } from '../game/ports';
import { str, strs, type StrId } from '../game/strings';
import { envelope } from '../lang/letter';
import { nameReadings, toRomaji, beats } from '../lang';
import { giveFile, viewerHands } from './copy';
import { onKeys, typing, type Desk } from './desk';
import { button, el, ja, leave, rem, svg, words } from './dom';
import { loadFonts } from './fonts';
import { cleanGift, COAT, DRINKS, draft, gift, HAIR, saveDraft, type Gift } from './gift';
import { inkLater } from './later';
import { DRINK, letterBack, LetterPage } from './letter';
import { circled } from './menu';
import { BrushPad } from './pad';
import { makePaper } from './paper';


/** クラーラ → 'ku · raa · ra', アレックス → 'a · re · k · ku · su': beat by beat, a long sound written long, for somebody who reads no Japanese. */
function spoken(kana: string): string {
  const all = beats(kana), out: string[] = [];
  all.forEach((b, i) => { if (b === 'ー' && out.length) out[out.length - 1] += out[out.length - 1].slice(-1); else out.push(b === 'ッ' ? toRomaji(b + (all[i + 1] ?? '')).slice(0, 1) : b === '・' ? '–' : toRomaji(b)); }); // ッ is the first letter of the sound after it
  return out.filter(Boolean).join(' · ').replace(/ · – · /g, ' – ');
}

export class Giver {
  private root: HTMLElement | null = null;
  constructor(private readonly desk: Desk, _game: GamePort) {}
  get open(): boolean { return this.root !== null; }

  /** The door. Resolves when the page is closed again. */
  show(): Promise<void> {
    if (this.root) return Promise.resolve();
    void loadFonts(); void makePaper(); // opened by its address it comes before the first picture, and what usually follows behind the title would wait for ever
    const d = this.desk, root = el('div', 'gv'); this.root = root; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', str('gp.title'));
    const free = d.stage.hold('giver'), unlock = d.stage.input.lock('ui');
    return new Promise((done) => {
      const shut = () => { if (this.root !== root) return; this.root = null; off(); free(); unlock(); root.classList.remove('on'); leave(root, 'out', 500); done(); };
      const door = el('div', 'gv-door paper l', el('i', 'shade'), svg('0 0 120 76', '<path class="dv-p" d="M6 8h108v62H6z"/><path class="dv-l" d="M6 8l54 38L114 8M6 70l40-34M114 70L74 36"/><circle cx="60" cy="45" r="11" class="dv-s"/>', 'gv-seal'), el('p', '', words(str('gp.gate'))));
      const no = button('btn', str('gp.gate.no'), shut, words(str('gp.gate.no'))), yes = button('btn', str('gp.gate.yes'), () => { door.classList.add('gone'); void d.wait(0.25).then(() => { door.remove(); this.page(root, shut); }); d.sfx('unfold'); }, words(str('gp.gate.yes')));
      no.dataset.k = 'close'; yes.dataset.k = 'option:giver'; door.append(el('div', 'gv-row', no, yes)); root.append(door); d.full.append(root); d.show(root);
      const off = onKeys((e) => { if (typing(e)) return false; if (e.code === 'Escape') { shut(); return true; } return !(e.code === 'Tab' || e.code === 'Space' || e.code === 'Enter' || e.code.startsWith('Arrow') || e.code.startsWith('Page')); });
      void d.wait(0.1).then(() => no.focus({ preventScroll: true }));
    });
  }

  private page(root: HTMLElement, shut: () => void): void {
    const d = this.desk, start = cleanGift(draft() ?? gift()); let g: Gift = { ...start };
    const sheet = el('div', 'gv-sheet'), form = el('form', 'gv-form paper l', el('i', 'shade')), side = el('div', 'gv-side'), env = el('div', 'gv-env paper v', el('i', 'shade')), figure = el('div', 'gv-figure');
    form.addEventListener('submit', (e) => e.preventDefault()); form.append(el('h1', 'gv-title', words(str('gp.title'))), el('p', 'gv-small', words(str('gp.intro'))));
    const change = (c: Partial<Gift>) => { g = { ...g, ...c }; saveDraft(g); show(); };
    const show = () => { // the envelope and the figure answer to every letter he types
      const e = envelope(g.name, g.kana ? { override: g.kana } : {}), px = Math.min(rem() * 3.4, (rem() * 17) / e.glyphs.length), col = el('div', 'gv-to'); let i = 0;
      for (const q of e.glyphs) { const k = inkLater(q.char, px, { color: '#7a4a22', seed: ++i, thirst: 0.6 }); if (q.vertical !== 'plain') k.classList.add(`v-${q.vertical}`); col.append(k); }
      env.querySelector('.gv-to')?.remove(); env.append(col); figure.style.setProperty('--hair', g.hair); figure.style.setProperty('--coat', g.coat);
    };
    const field = (id: StrId, ...kids: (Node | string)[]) => { const f = el('div', 'gv-field', words(str(id), 'gv-label'), ...kids); form.append(f); return f; };
    const input = (value: string, max: number, on: (v: string) => void, name: string) => { const i = el('input', 'gv-input pencil'); i.type = 'text'; i.value = value; i.maxLength = max; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', name); i.addEventListener('input', () => on(i.value)); return i; };

    /** A name, and how it may be written in Japanese: our guesses to pick from, and a field to correct by hand. */
    const person = (nameId: StrId, noteId: StrId, noneId: StrId, name: 'name' | 'from', kana: 'kana' | 'fromKana') => {
      const picks = el('div', 'gv-picks'), own = input(g[kana], 12, (v) => { change({ [kana]: v }); read(); mark(); }, str('gp.kata')), sound = el('span', 'gv-sound it'), none = el('p', 'gv-small it', words(str(noneId)));
      own.classList.add('gv-kana'); own.lang = 'ja';
      const read = () => { const e = envelope(g[name], g[kana] ? { override: g[kana] } : {}), t = e.name === 'アナタ' && !g[name] ? '' : e.name; sound.textContent = t ? spoken(t) : ''; };
      const mark = () => { for (const b of picks.querySelectorAll<HTMLElement>('.gv-pick')) b.setAttribute('aria-checked', String(b.dataset.kana === own.value)); };
      const offer = (take: boolean) => { const all = g[name].trim() ? nameReadings(g[name]).slice(0, 5) : []; if (take) { own.value = all[0]?.kana ?? ''; change({ [kana]: own.value }); } picks.replaceChildren(...all.map((r) => { const b = button('gv-pick', r.kana, () => { own.value = r.kana; change({ [kana]: r.kana }); mark(); read(); d.sfx('tick'); }, svg('0 0 120 60', '<path d="M62 5C100 4 117 16 114 32S88 56 56 55 5 46 6 29 30 6 70 8"/>', 'pick-ring stretch'), ja(r.kana)); b.dataset.kana = r.kana; b.setAttribute('role', 'radio'); return b; })); box.hidden = !g[name].trim(); none.hidden = !!g[name].trim(); mark(); read(); };
      const box = el('div', 'gv-read', el('p', 'gv-small', words(str(noteId))), picks, el('div', 'gv-line', own, sound));
      field(nameId, input(g[name], 40, (v) => { change({ [name]: v }); offer(true); }, str(nameId)), box, none); offer(false);
    };
    person('gp.name', 'gp.kata', 'gp.name.none', 'name', 'kana');
    const swatches = (id: StrId, list: readonly string[], key: 'hair' | 'coat') => { const row = el('div', 'gv-swatches'); row.setAttribute('role', 'radiogroup'); const all = list.map((c, i) => { const b = button('gv-swatch', `${str(id)} ${i + 1}`, () => { change({ [key]: c }); all.forEach((x) => x.setAttribute('aria-checked', String(x === b))); d.sfx('tick'); }, svg('0 0 60 60', `<path class="sw-r" d="M31 3C49 3 57 15 57 31S46 57 29 57 3 47 3 29 14 3 34 4"/><path d="M30 9c13 0 21 8 21 21s-9 21-21 21S9 43 9 30 17 9 30 9z" fill="${c}"/>`)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(c === g[key])); return b; }); row.append(...all); return row; };
    const colours = el('div', 'gv-two'); for (const [id, list, key] of [['gp.hair', HAIR, 'hair'], ['gp.coat', COAT, 'coat']] as const) colours.append(el('div', 'gv-field', words(str(id), 'gv-label'), swatches(id, list, key))); form.append(colours);
    person('gp.from', 'gp.kata', 'gp.from.none', 'from', 'fromKana');
    const note = el('textarea', 'gv-input gv-note pencil'); note.rows = 3; note.maxLength = 160; note.value = g.note; note.setAttribute('aria-label', str('gp.note')); note.addEventListener('input', () => change({ note: note.value })); field('gp.note', note);
    const drawn = field('gp.draw'), host = el('div', 'gv-pad paper m'); const pad = new BrushPad(host, { ratio: 1.9, strokes: g.drawing, change: (s) => change({ drawing: s }), speed: (v) => { void v; } }); drawn.append(host, el('div', 'gv-row left', button('btn small', str('gp.undo'), () => pad.undo(), words(str('gp.undo'))), button('btn small', str('gp.clear'), () => pad.clear(), words(str('gp.clear')))));
    field('gp.drink', circled(str('gp.drink'), DRINKS.map((v) => ({ value: v as string, text: DRINK[v][1] })), () => g.drink, (v) => change({ drink: v }), () => d.sfx('tick')));
    field('gp.begun', circled<boolean | null>(str('gp.begun'), [{ value: false, text: str('gp.begun.no') }, { value: true, text: str('gp.begun.yes') }], () => g.begun, (v) => change({ begun: v }), () => d.sfx('tick')));

    // The letter, behind its own small door.
    const spoiler = el('div', 'gv-field gv-spoiler'), lid = button('btn', str('gp.read'), () => { const open = spoiler.classList.toggle('open'); d.sfx(open ? 'unfold' : 'fold'); inside.replaceChildren(); if (open) { const page = new LetterPage({ gift: g, lying: true, english: true, furigana: true, fold: 'open', size: rem() * 1.75 }); inside.append(page.root, letterBack(g, Math.min(rem() * 24, spoiler.clientWidth * 0.8))); inside.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, words(str('gp.read'))), inside = el('div', 'gv-inside'); lid.dataset.k = 'option:letter'; spoiler.append(lid, inside); form.append(spoiler);

    const said = el('p', 'gv-said it'); said.setAttribute('role', 'status');
    void viewerHands(); let making = false;
    const make = button('btn gv-make', str('gp.make'), () => { // the door of the browser, or of the viewer around the page
      saveDraft(g); if (making) return; making = true;
      void (async () => { let ok = false; try { ok = await giveFile(g); } catch { /* no way out of here */ } making = false; if (ok) { d.sfx('stamp'); said.textContent = `${str('gp.done')} ${str(g.begun ? 'gp.newer' : 'gp.again')}`; } else said.textContent = str('gp.web'); })();
    }, words(str('gp.make'))); make.dataset.k = 'option:make';
    form.append(el('div', 'gv-field', make, said));
    const how = el('ol', 'gv-how'); for (const l of strs('give.')) how.append(el('li', '', words(l))); form.append(el('div', 'gv-field', words(str('gp.how'), 'gv-label'), how));
    const back = button('btn small', str('close'), shut, words(str('close'))); back.dataset.k = 'close'; form.append(el('div', 'gv-row left', back));

    env.append(svg('0 0 226 160', '<path d="M2 156L108 78M224 156L118 78" class="seam"/><path d="M2 3L106 96Q113 101 120 96L224 3"/>', 'gv-flap')); // the envelope of the first picture, held upright
    figure.append(svg('0 0 100 150', '<path class="fg-scarf" d="M56 66c18-4 30 8 40 2l2 12c-14 6-26-6-42-3z"/><path class="fg-boot" d="M34 128h12v12H32c-2-6 0-10 2-12zM54 128h12c2 2 4 6 2 12H54z"/><path class="fg-coat" d="M50 62c18 0 24 18 28 42 2 12 3 20 2 27-10 5-50 5-60 0-1-7 0-15 2-27 4-24 10-42 28-42z"/><path class="fg-line" d="M23 104c16 6 38 6 54 0M29 84c12 4 30 4 42 0"/><circle class="fg-skin" cx="50" cy="42" r="21"/><path class="fg-hair" d="M50 14c20 0 28 14 27 32-1 8-3 13-6 16 0-10 1-17-2-24-10 2-22 1-30-5-3 6-9 9-11 11-1 6 0 12 1 18-4-4-6-10-6-17C22 28 30 14 50 14z"/><circle cx="42" cy="46" r="2.300"/><circle cx="58" cy="46" r="2.300"/><path class="fg-line" d="M46.500 53c2 1.800 5 1.800 7 0"/><path class="fg-cheek" d="M35 51.500h4M61 51.500h4"/><path class="fg-scarf" d="M30 60c12 8 28 8 40 0l2 9c-14 8-30 8-44 0z"/><circle class="fg-skin" cx="21" cy="106" r="6"/><circle class="fg-skin" cx="79" cy="106" r="6"/>'));
    side.append(env, figure); sheet.append(side, form); root.append(sheet); show();
    root.scrollTop = 0; void d.wait(0.05).then(() => { sheet.classList.add('on'); (form.querySelector('input') as HTMLElement).focus({ preventScroll: true }); });
  }
}
