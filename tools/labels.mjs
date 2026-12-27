#!/usr/bin/env node
// Does a label lie over a sign, over her or over a face? Points at everything that can be pointed at and measures, in the real browser (labels are HTML).
//
//   node tools/labels.mjs a1d                     from the start of the place             --until 6,12,20   also after so many steps of its play file (one run)
//   node tools/labels.mjs a1d --shots dir         a picture of every label               --bad   only of those that cover something      --only hollow:two
//   --file x.html   an older build: there only the pictures are of use, the places of signs are asked from the game
// Every line: the thing, what its label would have covered above the thing (the old rule), and what it covers now, in square pixels.
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args } from './chrome.mjs';
import { build, root } from './build.mjs';

const o = args(), me = fileURLToPath(import.meta.url);
if (!process.env.KOTONOHA_SLOT) {
  if (!o.file) await build({ quiet: true });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } }); process.exit(r.status ?? 1);
}
const { session, stepsOf } = await import('./bot.mjs');
let bad = 0, all = 0, was = 0;
for (const place of o._) {
  const b = await session(place), steps = stepsOf(place), stops = String(o.until ?? '').split(',').filter(Boolean).map(Number); let n = 0;
  const look = async () => {
    await b.step(1.5); const ids = await b.page.evaluate(() => { const a = window.__k.app, p = { x: 0, y: 0 }; return a.ctx.items.list.filter((i) => i.active && (i.def.label || i.def.sign || /^(sign|tag|read|slip|ring):/.test(i.id)) && a.cam.project(i.pos.x, i.pos.y, i.pos.z, p) && p.x > 4 && p.y > 4 && p.x < a.width - 4 && p.y < a.height - 4).map((i) => i.id); });
    for (const id of ids) {
      if (o.only && !String(o.only).split(',').includes(id)) continue;
      const at = await b.page.evaluate((x) => { const a = window.__k.app, i = a.ctx.items.get(x), p = { x: 0, y: 0 }; return i && a.cam.project(i.pos.x, i.pos.y, i.pos.z, p) ? p : null; }, id); if (!at) continue;
      await b.page.mouse.move(at.x, at.y); await b.step(0.35); await b.page.waitForTimeout(60); await b.step(0.1);
      const m = await b.page.evaluate((x) => {
        const g = window.__k.game, a = window.__k.app, e = [...document.querySelectorAll('.slip')].find((q) => !q.classList.contains('out')); if (!e) return null; const r = e.getBoundingClientRect(), P = g.ui.desk.pins, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        if (!P.eyes) return { over: a.hover?.id, now: -1, old: -1 }; const B = { a: [], n: 0, add(...q) { this.a.push(q); this.n++; } }; P.eyes(B);
        const cover = (l, t) => B.a.reduce((s, q) => s + Math.max(0, Math.min(l + r.width, q[2]) - Math.max(l, q[0])) * Math.max(0, Math.min(t + r.height, q[3]) - Math.max(t, q[1])), 0), i = a.ctx.items.get(x), p = { x: 0, y: 0 }; a.cam.project(i.pos.x, i.pos.y, i.pos.z, p);
        const ox = Math.max(0.8 * rem, Math.min(a.width - r.width - 0.8 * rem, p.x - r.width / 2)), oy = Math.max(0.8 * rem, p.y - r.height - 1.1 * rem); return { over: a.hover?.id, text: e.innerText.replace(/\s+/g, ' ').slice(0, 40), now: Math.round(cover(r.left, r.top)), old: Math.round(cover(ox, oy)), away: Math.round(Math.hypot(r.left + r.width / 2 - p.x, r.top + r.height / 2 - p.y)), boxes: B.n };
      }, id);
      if (!m) continue; all++; if (m.now > 0) bad++; if (m.old > 0) was++; console.log(`${place} ${n} ${id}${m.over === id ? '' : ` (${m.over})`} "${m.text ?? ''}": before ${m.old}, now ${m.now}, ${m.away} px from it, ${m.boxes} boxes`);
      if (o.shots && (!o.bad || m.now > 0 || m.old > 0)) { b.shotName = `${place}-${n}-${id.replace(/[^\w-]/g, '_')}`; fs.mkdirSync(o.shots, { recursive: true }); await b.page.evaluate(() => { window.__k.app.frame(0, true); }); await b.page.waitForTimeout(250); await b.page.screenshot({ path: path.join(o.shots, `${b.shotName}.png`) }); }
    }
  };
  try { if (!stops.length || o.start) await look(); for (const s of stops) { while (n < s && n < steps.length) { await b.do(steps[n++]); await b.settle?.(); } await look(); } } catch (e) { console.log(`${place}: ${e.message}`.slice(0, 300)); }
  await b.close();
}
console.log(`${all} labels, ${was} would have covered something above their thing, ${bad} do now`);
