#!/usr/bin/env node
// Plays the game like a cat on the keyboard: real mouse, touch and key events, window resizes, tab hiding, a lost graphics card.
// Fails on any console error, on a frozen loop, and when the courier can no longer walk at the end.
//
//   node tools/soak.mjs --scene a1s1 --minutes 2          one scene
//   node tools/soak.mjs --minutes 10                      from the title on, wherever the clicks lead
//   --seed 7   same clicks again     --touch   fingers instead of a mouse     --size 960x540     --file other.html     --no-build
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, open } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args();
if (!process.env.KOTONOHA_SLOT) {
  if (!o['no-build'] && !o.file) await build({ quiet: true });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
let s = Number(o.seed ?? 1) >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, pick = (a) => a[Math.floor(rnd() * a.length)];
let [w, h] = String(o.size ?? '640x360').split('x').map(Number);
const { page, ctx, close } = await open({ file: o.file ? path.resolve(o.file) : path.join(root, 'dist/index.html'), hash: ['fresh', o.scene ? `scene=${o.scene}` : '', o.hash ?? ''].filter(Boolean).join('&'), w, h, manual: false, touch: !!o.touch });
const cdp = await ctx.newCDPSession(page);
await page.waitForFunction(() => window.__k, null, { timeout: 60000 }); await page.evaluate(() => __k.ready.then(() => 1));
const end = Date.now() + Number(o.minutes ?? 2) * 60000, count = {}; let frames = await page.evaluate(() => __k.app.frames), last = Date.now(), scenes = new Set(), used = new Set();
const KEYS = ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'e', 'Enter', ' ', 'Escape', 'b', 'h', 'p', 'Tab'];
const acts = {
  click: async () => { const x = rnd() * w, y = rnd() * h; if (o.touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); },
  thing: async () => { const it = (await page.evaluate(() => __k.state().items)).filter((i) => i.active && i.onScreen); if (!it.length) return acts.click(); const i = pick(it); used.add(i.id); if (o.touch) await page.touchscreen.tap(i.x, i.y); else await page.mouse.click(i.x, i.y); },
  hold: async () => { if (o.touch) return acts.click(); await page.mouse.move(rnd() * w, rnd() * h); await page.mouse.down(); await page.mouse.move(rnd() * w, rnd() * h, { steps: 4 }); await page.waitForTimeout(300 + rnd() * 500); await page.mouse.up(); },
  key: async () => { const k = pick(KEYS); await page.keyboard.down(k); await page.waitForTimeout(rnd() * 400); await page.keyboard.up(k); },
  button: async () => { const b = await page.$$('#ui button:visible'); if (b.length) await pick(b).click({ timeout: 1500, force: true }).catch(() => {}); else await acts.click(); },
  resize: async () => { [w, h] = pick([[640, 360], [480, 640], [900, 420], [360, 640], [800, 600]]); await page.setViewportSize({ width: w, height: h }); },
  hide: async () => { await cdp.send('Page.setWebLifecycleState', { state: 'frozen' }).catch(() => {}); await new Promise((r) => setTimeout(r, 400)); await cdp.send('Page.setWebLifecycleState', { state: 'active' }).catch(() => {}); },
  blur: async () => { await page.evaluate(() => window.dispatchEvent(new Event('blur'))); },
  lose: async () => { await page.evaluate(async () => { const x = __k.app.pipe.gl.getExtension('WEBGL_lose_context'); if (!x) return; x.loseContext(); await new Promise((r) => setTimeout(r, 200)); x.restoreContext(); }); await page.waitForTimeout(800); },
};
const odds = [['click', 30], ['thing', 26], ['key', 22], ['hold', 8], ['button', 8], ['resize', 3], ['hide', 1.5], ['blur', 1], ['lose', 0.5]], sum = odds.reduce((a, b) => a + b[1], 0);
let bad = null;
while (Date.now() < end && !bad) {
  let r = rnd() * sum, name = 'click'; for (const [n, p] of odds) { if ((r -= p) < 0) { name = n; break; } }
  if (o['no-lose'] && name === 'lose') name = 'click';
  count[name] = (count[name] ?? 0) + 1;
  try { await acts[name](); } catch (e) { bad = `${name}: ${e.message}`; break; }
  await page.waitForTimeout(rnd() * 350);
  if (page.problems.length) bad = 'console: ' + page.problems.slice(0, 4).join('\n  ');
  if (Date.now() - last > 6000) { const f = await page.evaluate(() => [__k.app.frames, __k.app.ctx?.id ?? '-']); if (f[0] === frames) bad = 'the loop has stopped'; frames = f[0]; scenes.add(f[1]); last = Date.now(); }
}
// Still alive? Close whatever is open and take a walk.
if (!bad) {
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  const r = await page.evaluate(async () => {
    const a = __k.app, wait = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 60 && (a.input.locked || a.cover > 0); i++) await wait(500);
    const p = a.player.pos, x = p.x, z = p.z; let far = 0; for (const d of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { void a.player.walkTo([x + d[0], p.y, z + d[1]]); await wait(2500); far = Math.max(far, Math.hypot(p.x - x, p.z - z)); }
    return { far, locks: a.input.lockNames, cover: a.cover, state: __k.state() };
  });
  if (r.locks.length) bad = `input still locked by ${r.locks.join(', ')}`; else if (r.far < 0.3) bad = `the courier is stuck: ${JSON.stringify(r.state).slice(0, 800)}`;
  if (page.problems.length) bad ??= 'console: ' + page.problems.slice(0, 4).join('\n  ');
}
console.log(`${Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', ')}\nscenes: ${[...scenes].join(' ')}   used: ${[...used].join(' ')}`);
if (bad) { console.log('FAILED (seed ' + (o.seed ?? 1) + ')\n  ' + bad + '\n  ' + JSON.stringify(await page.evaluate(() => __k.state()).catch(() => null)).slice(0, 1200)); if (o.shot) await page.screenshot({ path: String(o.shot) }); }
else console.log('survived');
await close();
process.exit(bad ? 1 : 0);
