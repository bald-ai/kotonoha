/** Title cards: a place, an act, the end of a part. Built like the title slips on a woodblock print: a vermilion field with the sign, a slip of paper with the name. */
import { bus } from '../core/events';
import type { Card } from '../game/ports';
import { inkGlyph } from './brush';
import { onKeys, type Desk } from './desk';
import { button, el, leave, rem, svg, verse, words } from './dom';

/** The sign of each act, for cards that don't bring their own. */
const ACT_SIGN = ['', '石', '川', '光', '山'];

export function card(desk: Desk, c: Card, page: (p: 'postcard') => void = () => {}): Promise<string | void> { return c.kind === 'scene' ? scene(desk, c) : c.kind === 'act' ? act(desk, c) : end(desk, c, page); }

/** Small, once, in the corner of the picture. She cannot read the sign when she arrives. She can when she leaves. */
async function scene(desk: Desk, c: Card): Promise<void> {
  const e = el('div', 'sc-card'), slip = el('div', 'sc-sign block v');
  if (c.sign) { for (const [i, g] of [...c.sign].entries()) slip.append(inkGlyph(g, rem() * 3.5, { color: '#fdf5e3', seed: i + 5, weight: 1.06 })); e.append(slip); }
  e.append(el('div', 'sc-name paper t', el('i', 'shade'), words(c.title)));
  desk.play.append(e); desk.show(e); const free = desk.pins.loose(e);
  await desk.wait(4.6 + c.title.length * 0.03); free();
  e.classList.remove('on'); leave(e, 'out', 1100);
}
async function act(desk: Desk, c: Card): Promise<void> {
  const g = c.sign ?? ACT_SIGN[c.act ?? 0] ?? '', e = el('div', 'act-card'), sheet = el('div', 'act-sheet paper l', el('i', 'shade'));
  if (g) { const b = el('div', 'act-sign block v'); for (const [i, s] of [...g].entries()) b.append(inkGlyph(s, rem() * 5.8, { color: '#fdf5e3', seed: i + 9 })); sheet.append(b); }
  sheet.append(el('div', 'act-text', words(c.title, 'act-title'), c.line ? verse(c.line, 'act-line it') : null));
  e.append(sheet); desk.full.append(e); desk.show(e); desk.sfx('page');
  let go!: () => void; const hurry = new Promise<void>((r) => { go = r; });
  addEventListener('pointerdown', go, true); /* the click means the picture and goes through (20-play.css): the title gets out of its way ("my first click only took the title card away") */ const off = onKeys((k) => { if (k.code === 'Space' || k.code === 'Enter' || k.code === 'Escape') { go(); return true; } return false; });
  await Promise.race([desk.wait(1.9 + `${c.title} ${c.line ?? ''}`.length * 0.045), hurry]);
  off(); removeEventListener('pointerdown', go, true); e.classList.remove('on'); leave(e, 'out', 900);
  await desk.wait(0.35);
}
/** The path goes on from here. A sheet that is still being drawn: its lower half is only a pencil line. */
function end(desk: Desk, c: Card, page: (p: 'postcard') => void): Promise<string | void> {
  return new Promise((done) => {
    const e = el('div', 'end-card'), sheet = el('div', 'end-sheet paper l', el('i', 'shade'));
    sheet.append(svg('0 0 400 150', '<path class="e1" d="M0 118C40 112 52 78 84 66S118 26 136 20c14 14 20 44 44 52s34-30 50-36c18 16 24 40 46 50s30 2 44 10"/><path class="e2" d="M320 96c26 8 40 14 80 14M30 132c60-9 120 6 190-4M250 130c30-5 60-2 92-6"/><path class="e3" d="M196 146c8-14 4-20 14-28s18-12 20-24M300 60c4-8 10-8 14-14M322 40c5-6 9-9 16-10"/>', 'end-draw'), el('div', 'end-title', words(c.title)));
    if (c.line) sheet.append(words(c.line, 'end-line'));
    const row = el('div', 'end-row'), unlock = desk.stage.input.lock('ui');
    const close = (id?: string) => { unlock(); off(); away(); e.classList.remove('on'); leave(e, 'out', 700); done(id); };
    const away = bus.on('cover:wanted', () => close()); // she took the other way back, from the rest page that opened on top
    for (const o of c.options ?? []) { const b = button('btn', o.text, () => { desk.sfx('click'); if (o.page) page(o.page); else close(o.id); }, words(o.text)); b.dataset.k = `option:${o.id}`; row.append(b); }
    const off = onKeys((k) => { if (k.code === 'Escape') { close(c.options?.[c.options.length - 1]?.id); return true; } return false; });
    sheet.append(row); if (c.small) sheet.append(words(c.small, 'end-small it')); e.append(sheet); desk.full.append(e); desk.show(e);
    void desk.wait(0.6).then(() => (row.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true }));
  });
}
