/**
 * Between two places the sheet is empty for as long as the next one is being drawn. She and the fox walk across it: a row of boots, a row of paws beside it,
 * from where she was towards the middle. Only opacity moves, so the browser's compositor runs it, also while the page is busy building; and it holds up nobody:
 * when the next place is ready, the prints are left behind and gone, however far they have got.
 */
import type { App } from '../core/app';
import { bus } from '../core/events';
import { el } from './dom';
import { settings } from './settings';

const BOOT = '<svg viewBox="-10 -14 20 28"><path d="M-4.2-9.5C-3.6-13 3.6-13 4.4-9 5-5.4 3.4-2.4 3-.6 0 .8-2.6.2-3.2-.8-3.8-3.4-4.8-6-4.2-9.5ZM-2.9 3.2C-.8 2.2 1.6 2.4 2.8 3.4 3.6 6.4 3.2 10.4 0 10.8-3.2 10.4-3.6 6.6-2.9 3.2Z"/></svg>';
const PAW = '<svg viewBox="-10 -10 20 20"><path d="M0 0C2.8 0 4.4 2.4 3.8 4.6 3 7 -3 7-3.8 4.6-4.4 2.4-2.8 0 0 0Z"/><circle cx="-4.6" cy="-1.6" r="1.7"/><circle cx="-1.7" cy="-4" r="1.8"/><circle cx="1.8" cy="-4" r="1.8"/><circle cx="4.7" cy="-1.5" r="1.7"/></svg>';
const STEP = 0.10, STEPS = 16;

export function installTracks(app: App): void {
  let now: HTMLElement | null = null; const over = (): void => { const e = now; now = null; if (!e) return; e.classList.add('gone'); setTimeout(() => e.remove(), 420); };
  bus.on('scene:leave', (e) => {
    over(); if (e.cut || settings.calm) return; const p = app.player.pos, q = { x: 0, y: 0 }, W = app.width, H = app.height, m = Math.min(W, H);
    if (!app.cam.project(p.x, p.y, p.z, q)) { q.x = W / 2; q.y = H * 0.7; }
    const x0 = Math.max(W * 0.1, Math.min(W * 0.9, q.x)), y0 = Math.max(H * 0.2, Math.min(H * 0.88, q.y)), side = x0 < W / 2 ? 1 : -1, len = m * 0.075, bend = ((app.frames % 7) - 3) * 0.02, root = el('div', `tracks${app.mood.num('night') > 0.5 ? ' night' : ''}`), size = m * 0.034;
    let x = x0, y = y0, a = side * 1.15 + bend; // the direction, from straight up
    for (let i = 0; i < STEPS; i++) {
      a += Math.sin(i * 0.55 + app.frames) * 0.16; x += Math.sin(a) * len; y -= Math.cos(a) * len * 0.62; if (x < 0 || x > W || y < H * 0.08) break; const deg = (a * 180) / Math.PI, foot = i % 2 ? 1 : -1, cx = Math.cos(a), sy = Math.sin(a) * 0.62;
      const put = (svg: string, off: number, k: number, late: number): void => { const s = el('i'), z = size * k; s.innerHTML = svg; s.style.cssText = `left:${(x + cx * off - z / 2).toFixed(1)}px;top:${(y + sy * off - z / 2).toFixed(1)}px;width:${z.toFixed(1)}px;height:${z.toFixed(1)}px;rotate:${deg.toFixed(0)}deg;animation-delay:${(0.66 + i * STEP + late).toFixed(2)}s`; root.append(s); };
      put(BOOT, foot * size * 0.42, 1, 0); if (i) put(PAW, size * 1.9 + foot * size * 0.2, 0.55, 0.05);
    }
    app.ui.prepend(root); now = root;
  });
  bus.on('scene:enter', over); bus.on('scene:backdrop', over);
}
