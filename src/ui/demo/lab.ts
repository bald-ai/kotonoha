/** The interface without the game: every screen over a still picture, for looking at. tools/uishot.mjs builds and photographs it. Not part of the shipped file. */
import { makePaper } from '../paper';
import { loadFonts } from '../fonts';
import { inkGlyph, drawInk, InkWriter } from '../brush';
import { leafArt } from '../leaf';
import { el, ja, svg, words } from '../dom';
import { sealPath } from '../cut';
import { Desk, type Stage } from '../desk';
import { Script } from '../../core/script';
import { Speech } from '../say';
import { Teller } from '../tell';
import { card } from '../cards';
import { settings } from '../settings';
import { mockGame } from './mock';
import type { Anchor } from '../../game/ports';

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

// A stage without a world: anchors are given in picture coordinates, [x, y] from 0 to 1.
const script = new Script(), late: ((dt: number) => void)[] = [];
const stage: Stage = {
  ui, get width() { return innerWidth; }, get height() { return innerHeight; }, late, script, frames: 1,
  cam: { project: (x, y, _z, out) => { out.x = x * innerWidth; out.y = y * innerHeight; return true; } },
  input: { lock: () => () => {}, touch: q.has('touch') }, mood: { num: () => (q.has('night') ? 1 : 0) }, hold: () => () => {},
};
let last = 0; const tick = (t: number) => { requestAnimationFrame(tick); const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; script.update(dt); for (const f of late) f(dt); }; requestAnimationFrame(tick);
const game = mockGame(), desk = new Desk(stage, game), speech = new Speech(desk), tell = new Teller(desk);
const P = (x: number, y: number): Anchor => [x, y, 0];
Object.assign(window, { desk, speech, tell, game, settings, card, P });

const pages: Record<string, () => void | Promise<void>> = {
  materials,
  talk: () => {
    speech.say(P(0.72, 0.74), { who: 'stone', text: '人？', hold: 60 });
    speech.say(P(0.45, 0.79), { who: 'river', text: 'てがみが いる！', romaji: 'tegami ga iru!', hold: 60 });
    speech.say(P(0.2, 0.62), { who: 'lantern', text: 'ドア、ヨシ！', romaji: 'doa, yoshi!', hold: 60 });
    void tell.narrate('A very small stone. It has waited a long time for company.', { hold: 60 });
    tell.label({ at: P(0.6, 0.2), kanji: '山', kana: 'やま', meaning: 'mountain', seconds: 60 });
    tell.hover({ at: P(0.86, 0.62), label: 'A stone lantern', action: 'Look', signs: [game.lookup('山')!, game.lookup('木')!, game.lookup('川')!] });
    void card(desk, { kind: 'scene', sign: '山', title: 'The Smallest Stone' });
  },
  talk2: () => {
    speech.say(P(0.3, 0.6), { who: 'river', text: 'ねこは さかなが すきです。だから、たべます。', romaji: 'neko wa sakana ga suki desu. dakara, tabemasu', hold: 60 });
    speech.say(P(0.75, 0.6), { who: 'robot', text: 'ピカピカ', hold: 60 });
    speech.say(P(0.6, 0.35), { who: 'stone', text: '休', hold: 'click' });
    tell.hint('The fox is looking at the tall tree. It is probably nothing.');
    tell.nudge({ text: 'Click where you want to go. Your boots know the rest.', draw: 'walk' });
    tell.hover({ at: P(0.14, 0.3), label: 'An old bell', action: 'Ring' });
  },
  act: () => { void card(desk, { kind: 'act', act: 1, title: 'The Stone Folk', line: 'They write what they see. They are in no hurry.' }); },
  end: () => { void card(desk, { kind: 'end', title: 'The path goes on from here. It is still being drawn.', line: 'Thank you for walking this far.', options: [{ id: 'cover', text: 'Back to the cover' }, { id: 'stay', text: 'Look around a little' }] }); },
  nudges: () => { (['walk', 'keys', 'click', 'drag', 'hold', 'book', 'hint'] as const).forEach((draw, i) => { const e = document.createElement('div'); void e; tell.nudge({ text: ['Click where you want to go. Your boots know the rest.', 'Or use the keys.', 'You can take it down again. Nobody saw.', 'Push two signs together. Some of them know each other.', 'Hold the button and keep still.', 'Your notebook. You can write your own guesses in it.', 'Stuck? Sit down. The fox gets bored and starts to help.'][i], draw, at: P(0.25 + (i % 2) * 0.45, 0.2 + Math.floor(i / 2) * 0.21) }); (tell as unknown as { nudged: null }).nudged = null; }); },
};
void (async () => { settings.apply(); await loadFonts(); await makePaper(); await pages[q.get('page') ?? 'materials'](); (window as unknown as { __ready: boolean }).__ready = true; })();
