// Plays the last chapter with real clicks, clock turned by hand. Pictures on the way: shot(name).
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { boot, open } from '../../tools/chrome.mjs';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export async function start({ hash = '', scene = 'a4s4-letter', w = 1000, h = 562, out = '/tmp/a4', file, fresh = true, flags = '' } = {}) {
  const s = await open({ file: file ?? path.join(root, 'dist/index.html'), hash: [`scene=${scene}`, 'cut', fresh ? 'fresh' : '', flags ? `flags=${encodeURIComponent(flags)}` : '', hash].filter(Boolean).join('&'), w, h });
  await boot(s.page); fs.mkdirSync(out, { recursive: true });
  const p = s.page, api = {
    page: p, close: s.close,
    step: (t, dt = 1 / 30) => p.evaluate(([t, dt]) => window.__k.step(t, { dt, draw: false }), [t, dt]),
    state: () => p.evaluate(() => { const s = window.__k.state(); return { ...(s.letter ?? {}), scene: s.scene, fire: s.last, busy: s.busy, locked: s.locked, items: s.items }; }),
    shot: async (name) => { await p.evaluate(() => window.__k.draw()); const f = path.join(out, `${name}.png`); await p.screenshot({ path: f }); return f; },
    click: async (x, y) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.up(); },
    /** One word: wait until it waits, touch it. */
    async word(max = 25) { for (let t = 0; t < max; t += 0.2) { const s = await api.state(); if (s.waiting && s.at) { await api.click(s.at[0], s.at[1]); await api.step(0.2); return s.next; } await api.step(0.2); } throw new Error('no word is waiting: ' + JSON.stringify(await api.state())); },
    async words(n) { const l = []; for (let i = 0; i < n; i++) l.push(await api.word()); return l; },
  };
  return api;
}
