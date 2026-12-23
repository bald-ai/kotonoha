/** The interface without the game: every screen over a still picture, for looking at. tools/uishot.mjs builds and photographs it. Not part of the shipped file. */
import { makePaper } from '../paper';
import { loadFonts } from '../fonts';
import { inkGlyph, drawInk, InkWriter } from '../brush';
import { leafArt } from '../leaf';
import { el, ja, svg, words } from '../dom';
import { sealPath } from '../cut';

const q = new Map(location.hash.slice(1).split('&').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), decodeURIComponent(p.slice(i + 1))] as const; }));
const ui = document.getElementById('ui')!, view = document.getElementById('view')!;
view.style.display = 'none';
const bg = q.get('bg'); if (bg) document.body.style.background = `center/cover url("${bg}")`;
if (q.has('night')) ui.classList.add('night');

async function materials(): Promise<void> {
  const at = (x: number, y: number, w: number, h: number, ...kids: HTMLElement[]) => { for (const k of kids) { k.style.position = 'absolute'; k.style.left = x + 'rem'; k.style.top = y + 'rem'; if (w) k.style.width = w + 'rem'; if (h) k.style.height = h + 'rem'; ui.append(k); } };
  const sh = (c: string, ...k: (Node | string)[]) => { const e = el('div', c, el('i', 'shade'), ...k); return e; };
  const s1 = sh('paper s', words('A very small stone. It has waited a long time for company.')); s1.style.padding = '.62rem 1.5rem .7rem'; s1.style.fontSize = 'var(--t3)'; at(18, 37, 0, 0, s1);
  const s2 = sh('paper l'); at(3, 3, 32, 24, s2);
  const g = el('div', ''); g.style.cssText = 'position:absolute;inset:2rem;display:flex;flex-wrap:wrap;gap:1rem;align-content:start'; s2.append(g);
  let i = 0; for (const c of '山川木日月火水明林森休本人') g.append(inkGlyph(c, 74, { seed: ++i }));
  const g2 = el('div', ''); g2.style.cssText = 'position:absolute;left:2rem;right:2rem;bottom:1.6rem;display:flex;flex-wrap:wrap;gap:.5rem'; s2.append(g2);
  for (const c of 'てがみがいるにわとりコーヒースタート') g2.append(inkGlyph(c, 34, { seed: ++i }));
  const b1 = el('div', 'block'); b1.style.setProperty('--field', 'var(--shu)'); at(38, 3, 5, 16, b1); b1.classList.add('v');
  const col = el('div', ''); col.style.cssText = 'position:absolute;inset:1rem 0;display:grid;justify-items:center;align-content:space-around'; for (const c of '言ノ葉') col.append(inkGlyph(c, 66, { color: '#fdf6e6', seed: ++i })); b1.append(col);
  const b2 = el('div', 'block'); b2.style.setProperty('--field', 'var(--ai)'); at(45, 3, 14, 5, b2);
  const b3 = el('div', 'block s'); at(45, 10, 14, 3.4, b3); b3.append('Go on'); b3.style.display = 'grid'; b3.style.placeItems = 'center';
  for (let k = 0; k < 5; k++) { const l = el('div'); l.append(leafArt(k, [undefined, undefined, '#c4512d', '#5a9fbd', '#e0903f'][k])); const o = el('div'); o.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;padding-bottom:3%'; o.append(inkGlyph('木水火川光'[k], 62, { seed: k + 1, color: k > 1 ? '#fff8ea' : undefined })); l.append(o); at(37 + k * 8, 21, 8.4, 9.6, l); }
  const se = el('div', 'seal'); se.append(svg('0 0 100 100', `<path d="${sealPath(3)}" fill="var(--shu)"/>`), inkGlyph('葉', 46, { color: '#fdf6e6', weight: 1.15 })); at(63, 3, 4.4, 4.4, se);
  const wr = el('canvas'); wr.width = wr.height = 500; at(62, 8, 14, 14, wr); const cx = wr.getContext('2d')!; const w = new InkWriter(cx, '森', 50, 50, 400); w.to(0.62);
  const big = el('canvas'); big.width = big.height = 500; at(66, 23, 12, 12, big); drawInk(big.getContext('2d')!, '休', 50, 50, 400);
  void ja;
}
const pages: Record<string, () => void | Promise<void>> = { materials };
void (async () => { await loadFonts(); await makePaper(); await pages[q.get('page') ?? 'materials'](); (window as unknown as { __ready: boolean }).__ready = true; })();
