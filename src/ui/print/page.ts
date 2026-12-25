/** The prints as pages of the notebook: each hangs from a clip, moves a little when she points at it, and leads to the printer's table. */
import { keep } from '../../core/keep';
import { str } from '../../game/strings';
import { button, el, sentences, words } from '../dom';
import type { Desk } from '../desk';
import { settings } from '../settings';
import type { Sheet } from './engine';
import { again, front, hung, other, small, table, written } from './prints';
import { SHEETS } from './sheets';
import { paintPrint, PrintTable } from './table';

export function printPage(d: Desk, sheet: Sheet, back: () => void): HTMLElement {
  const s = written(d.game, sheet);
  const box = el('div', 'nb-in nb-prints'), done = hung(s.id), on = done ?? table(s.id), c = el('canvas'), any = Object.keys(on).length > 0; c.width = 900; c.height = 600;
  const whole = !!done, go = (): void => { stop(); new PrintTable(d).show(sheet, back); }, anew = (): void => { again(s.id); go(); };
  let t = 0, raf = 0; const paint = (): void => paintPrint(c, s, on, { t, alive: whole ? 1 : 0, seal: done ? 1 : 0, signs: !done }); paint(); keep(c, paint);
  const pic = button('nb-print', `${str(done ? 'prt.look' : 'prt.open')}: ${str(`prt.t.${s.id}` as 'prt.t.morning')}`, go, c); pic.dataset.k = `option:print.${s.id}`;
  const stop = (): void => { cancelAnimationFrame(raf); raf = 0; }, start = (): void => { if (!whole || raf || settings.calm) return; let last = 0; const run = (now: number): void => { if (!c.isConnected) { stop(); return; } raf = requestAnimationFrame(run); if (now - last < 42) return; t += last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; paint(); }; raf = requestAnimationFrame(run); };
  pic.addEventListener('pointerenter', start); pic.addEventListener('focus', start); pic.addEventListener('pointerleave', stop); pic.addEventListener('blur', stop);
  const minis = done ? small(s.id).map((o, i) => { const m = el('canvas'); m.width = 360; m.height = 240; const draw = (): void => paintPrint(m, s, o, { t: 0, alive: 1, seal: 1, signs: false }); draw(); keep(m, draw); const b = button('nb-mini', str('prt.look'), () => { stop(); front(s.id, i); d.sfx('page'); back(); }, m); b.dataset.k = `option:mini.${s.id}.${i}`; return b; }) : [];
  box.append(pic, el('p', 'nb-ptitle', words(str(`prt.t.${s.id}` as 'prt.t.morning'))), ...(done ? (other(d.game, sheet) ? [el('p', 'it', sentences(str('prt.other'))), button('btn', str('prt.again'), anew, words(str('prt.again')))] : []) : [...(any || sheet !== SHEETS[0] ? [] : [el('p', 'it', sentences(str('prt.new')))]), button('btn', str('prt.open'), go, words(str('prt.open')))]), ...(minis.length ? [el('div', 'nb-minis', ...minis)] : []));
  return box;
}
export function nextPage(): HTMLElement { return el('div', 'nb-in nb-prints', el('div', 'nb-print blank'), el('p', 'it', sentences(str('prt.wait')))); }
