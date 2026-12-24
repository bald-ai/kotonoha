#!/usr/bin/env node
// The prints of the notebook in a FINISHED file, as she meets them: opens the file with a save, goes on from the cover, opens the notebook, prints the first
// sheet by reading it, seals it, keeps the picture. Real clicks (or real touches), the game's own clock, production code.
//
//   node tools/build.mjs --out /tmp/k.html;  tools/slot.sh node tools/printcheck.mjs --file /tmp/k.html --save save.json [--sheet morning] [--touch --w 1180 --h 820] [--out /tmp/x]
//   --crank   the game's clock is turned by hand between the clicks, as tools/bot.mjs does it: for a machine that is too busy to run the game in time
//   save.json: what localStorage holds, as tools/play.mjs writes it. Prints one line per step, ends with FINE or with the step that failed.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { args, boot, open } from './chrome.mjs';

const a = args(), W = +(a.w ?? 1280), H = +(a.h ?? 720), touch = !!a.touch, crank = !!a.crank, out = path.resolve(a.out ?? '/tmp/printcheck'), id = a.sheet ?? 'morning'; fs.mkdirSync(out, { recursive: true });
/** What is written on the sheet, and the pictures that belong to it. */
const READS = { morning: { 日: '日', 山: '山', 川: '川', 林: '木木', 木: '木', 人: '人' } }[id]; if (!READS) throw new Error(`printcheck knows no way to print "${id}"`);
const save = JSON.parse(fs.readFileSync(a.save, 'utf8')), t0 = Date.now(), say = (x) => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s  ${x}`);
const s = await open({ file: a.file ?? 'dist/index.html', w: W, h: H, touch, manual: crank, hash: crank ? 'cover&cut' : '', init: `for (const [k, v] of Object.entries(${JSON.stringify(save)})) if (!sessionStorage.getItem('put')) localStorage.setItem(k, v); sessionStorage.setItem('put', '1');` });
const p = s.page, turn = (sec) => (crank ? p.evaluate((q) => window.__k.step(q, { dt: 1 / 30, draw: false }), sec) : null);
/** Lets time pass: the game's own, or some of it by hand and enough of the real one for the page (its ink runs on the real clock). */
const rest = async (ms) => { await turn(ms / 1000); await p.waitForTimeout(ms); }, seen = async (l) => { const t = Date.now(); while (!(await l.isVisible())) { if (Date.now() - t > 300000) throw new Error(`never came: ${l}`); await rest(200); } };
if (crank) await boot(p);
const press = async (sel, o = {}) => { const l = p.locator(sel).first(); await seen(l); await turn(0.7); if (touch) await l.tap({ timeout: 300000, ...o }); else await l.click({ timeout: 300000, ...o }); };
const shot = async (n) => { if (crank) await p.evaluate(() => { window.__k.app.frame(0, true); }); await p.screenshot({ path: `${out}/${n}.png`, timeout: 420000 }); };
let ok = false;
try {
  await press('.cover [data-k="option:begin"], .cover .btn.first'); say('the cover says "go on", and goes on');
  await seen(p.locator('.marks.on .mark-book, .mark-book').first()); await rest(6000); say(`the notebook mark is there, and it ${await p.evaluate(() => document.querySelector('.mark-book')?.classList.contains('new')) ? 'stirs' : 'does NOT stir'}`); await shot('1-place');
  await press('.mark-book'); await seen(p.locator('.nb-print').first()); await rest(1500); say('the notebook opens where the new sheet hangs'); await shot('2-notebook');
  await press(`[data-k="option:print.${id}"]`); await seen(p.locator('.prt-sheet canvas').first()); await rest(1200); say('the sheet lies on the table'); await shot('3-table');
  const box = async () => p.locator('.prt-sheet canvas').boundingBox(), at = async (sign) => { const f = await p.locator(`[data-k="field:${sign}"]`).boundingBox(); return [f.x + f.width / 2, f.y + f.height / 2]; };
  let first = true;
  for (const [sign, blocks] of Object.entries(READS)) for (const b of blocks) {
    const [x, y] = await at(sign), e = `.prt-block[data-b="${b}"]`;
    if (first && touch) { // the first one is dragged there with a finger, as she would try it
      const r = await p.locator(e).boundingBox(), c = await p.context().newCDPSession(p), rem = await p.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize)), from = [r.x + r.width / 2, r.y + r.height / 2], to = [x, y + 3.2 * rem];
      const send = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] }); await send('touchStart', from); for (let i = 1; i <= 12; i++) { await send('touchMove', [from[0] + ((to[0] - from[0]) * i) / 12, from[1] + ((to[1] - from[1]) * i) / 12]); await p.waitForTimeout(30); } await shot('4-drag'); await send('touchEnd');
      await rest(1500); await press(e); if (await p.locator(`${e}.held`).count() === 0) await press(e); say(`${b} dragged onto ${sign}`);
    } else { if (await p.locator(`${e}.held`).count() === 0) await press(e); if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await rest(1300); say(`${b} pressed on ${sign}`); }
    first = false;
  }
  await box(); await seen(p.locator('.prt-seal').first()); await rest(4500); await shot('5-alive'); say('every sign has its colour, the picture moves, the seal lies there');
  await press('.prt-seal'); await rest(1500); await shot('6-sealed'); say('sealed');
  const [file] = await Promise.all([p.waitForEvent('download', { timeout: 120000 }), press('[data-k="option:keep"]')]); const f = `${out}/${file.suggestedFilename()}`; await file.saveAs(f);
  const m = await createRequire('/opt/npm-tools/node_modules/')('sharp')(f).metadata(); say(`kept: ${path.basename(f)}, ${m.format} ${m.width}x${m.height}, ${(fs.statSync(f).size / 1024).toFixed(0)} KB`); if (m.format !== 'jpeg' || m.width < 2000) throw new Error('that is no picture for a wall');
  await press('[data-k="option:hang"]'); await rest(1500); await shot('7-hangs'); say('it hangs in the notebook');
  await p.reload({ timeout: 180000 }); if (crank) await boot(p); await press('.cover [data-k="option:begin"], .cover .btn.first'); await seen(p.locator('.mark-book').first()); await rest(5000); await press('.mark-book'); await rest(1500); await press('.nb-tab.t-pictures'); await rest(1500); await shot('8-later'); say('closed and opened again: it still hangs there');
  if (p.problems.length) throw new Error(`the page complained: ${p.problems.slice(0, 4).join(' | ')}`); ok = true;
} catch (e) { say(`FAILED: ${e.message.split('\n')[0]}`); console.log(e.message.slice(0, 900)); await shot('failed').catch(() => {}); if (p.problems.length) console.log('page:', p.problems.slice(0, 5).join('\n')); } finally { await s.close(); }
console.log(ok ? `FINE  (${W}x${H}${touch ? ', by touch' : ''})` : 'NOT FINE'); process.exitCode = ok ? 0 : 1;
