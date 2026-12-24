/**
 * The small prints in the notebook: the picture on screen, cut out and kept. Taken right after a frame was drawn, once per place
 * (bus.emit('picture', { id })), 480 pixels wide, each in its own drawer of localStorage so that the climb itself stays light.
 */
import type { App } from '../core/app';
import { bus } from '../core/events';

declare module '../core/events' { interface Events { /** Keep the picture that is on screen as a small print for the notebook. `id` as in GamePort.pictures(). */ picture: { id: string; /** a detail of it: middle and half its height, in pixels of the page */ near?: { x: number; y: number; r: number } }; /** The print is ready. */ print: { id: string; src: string } } }
const KEY = 'kotonoha.print.', have = new Map<string, string>();
export const snaps = {
  get(id: string): string | undefined { let s = have.get(id); if (!s) { try { s = localStorage.getItem(KEY + id) ?? undefined; } catch { /* sandbox */ } if (s) have.set(id, s); } return s; },
  all(): [string, string][] { const out = new Map(have); try { for (const k of Object.keys(localStorage)) if (k.startsWith(KEY)) out.set(k.slice(KEY.length), localStorage.getItem(k) ?? ''); } catch { /* sandbox */ } return [...out].filter(([, s]) => s); },
  put(id: string, src: string): void { have.set(id, src); try { localStorage.setItem(KEY + id, src); } catch { /* full or forbidden: it lives until the page is closed */ } },
  clear(): void { have.clear(); try { for (const k of Object.keys(localStorage)) if (k.startsWith(KEY)) localStorage.removeItem(k); } catch { /* nothing to clear */ } },
};
export function installSnaps(app: App): void {
  bus.on('picture', ({ id, near }) => {
    const c = document.createElement('canvas'), w = 480, a = Math.min(1.62, Math.max(1.2, app.width / Math.max(1, app.height))); c.width = w; c.height = Math.round(w / a);
    // The drawing buffer is only valid right after drawing, so draw once more and copy in the same breath.
    const src = app.canvas; app.draw(); const sw = src.width, sh = src.height, k = sw / Math.max(1, app.width), cw = Math.min(sw, sh * a, near ? Math.max(sw * 0.24, near.r * 2 * k * a) : Infinity), ch = cw / a, clamp = (v: number, m: number): number => Math.max(0, Math.min(m, v));
    c.getContext('2d', { willReadFrequently: true })!.drawImage(src, near ? clamp(near.x * k - cw / 2, sw - cw) : (sw - cw) / 2, near ? clamp(near.y * k - ch / 2, sh - ch) : (sh - ch) / 2, cw, ch, 0, 0, c.width, c.height);
    c.toBlob((b) => { if (!b) return; const r = new FileReader(); r.onload = () => { const s = String(r.result); snaps.put(id, s); bus.emit('print', { id, src: s }); }; r.readAsDataURL(b); }, 'image/jpeg', 0.82);
  });
}
