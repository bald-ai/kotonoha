#!/usr/bin/env node
// The way of the giver, in a real browser: opens the giver's page of a finished file, fills it in like a person, takes the file it makes, opens that file and
// looks whether her name, her colours and his words are in it. Then the same inside a frame that hands out files through window.claude (Claude's viewer).
//
//   node tools/giftcheck.mjs file.html [--out dir] [--name Kateřina --kana カテジナ --from Petr --note "Veselé Vánoce!" --drink cocoa]
//   node tools/giftcheck.mjs file.html --blank          he fills in nothing at all
//   KOTONOHA_BROWSER=webkit node tools/giftcheck.mjs …  only the first part (form, file), in Safari's engine or in Firefox
//
// Pictures and the made file lie in --out (default: next to the file, <name>-gift/). Exit code 1 when something is not right.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, open } from './chrome.mjs';
import { root } from './build.mjs';

const o = args(), me = fileURLToPath(import.meta.url), file = path.resolve(o._[0] ?? 'dist/index.html');
if (!process.env.KOTONOHA_SLOT) { const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } }); process.exit(r.status ?? 1); }
const out = path.resolve(o.out ?? file.replace(/\.html$/, '-gift')); fs.mkdirSync(out, { recursive: true });
const other = process.env.KOTONOHA_BROWSER && process.env.KOTONOHA_BROWSER !== 'chrome', blank = !!o.blank, want = { name: blank ? '' : String(o.name ?? 'Kateřina'), from: blank ? '' : String(o.from ?? 'Petr'), note: blank ? '' : String(o.note ?? 'Veselé Vánoce, lásko!'), drink: String(o.drink ?? 'coffee') }, DRINK = { coffee: 'コーヒー', cocoa: 'ココア', tea: 'おちゃ', wine: 'ワイン', beer: 'ビール' };
let bad = 0; const ok = (yes, what) => { if (!yes) bad++; console.log(`${yes ? 'ok  ' : 'FAIL'}  ${what}`); };
const inside = (html) => JSON.parse(/<script id="gift" type="application\/json">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? 'null');

/** From the closed door to the button; returns what the page thinks. */
async function fill(f, page, shots) {
  await f.waitForSelector('[data-k="option:giver"]', { timeout: 240000 }); if (shots) await page.screenshot({ path: path.join(out, '1-door.png') }); await f.click('[data-k="option:giver"]');
  await f.waitForSelector('.gv-form input'); await page.waitForTimeout(1200);
  if (blank) return { guess: 'ア', picks: [] };
  const inputs = await f.$$('.gv-form input'); await inputs[0].fill(want.name); await page.waitForTimeout(300);
  const guess = await inputs[1].inputValue(), picks = await f.$$eval('.gv-pick', (l) => l.map((b) => b.dataset.kana)); if (o.kana) await inputs[1].fill(String(o.kana));
  const hair = await f.$$('.gv-two .gv-field:nth-child(1) .gv-swatch'), coat = await f.$$('.gv-two .gv-field:nth-child(2) .gv-swatch'); await hair[4].click(); await coat[1].click();
  await inputs[2].fill(want.from); await f.fill('.gv-note', want.note); if (shots) await page.screenshot({ path: path.join(out, '2-form.png') });
  const pad = await f.$('.gv-pad'); await pad.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); const b = await pad.boundingBox();
  await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.6); await page.mouse.down(); for (let i = 1; i <= 24; i++) await page.mouse.move(b.x + b.width * (0.2 + i * 0.025), b.y + b.height * (0.6 - 0.25 * Math.sin(i / 3)), { steps: 2 }); await page.mouse.up(); await page.waitForTimeout(400);
  await f.evaluate((d) => { for (const b of document.querySelectorAll('.gv-form [role=radio], .gv-form button')) if (b.textContent.includes(d)) { b.click(); break; } }, want.drink); await page.waitForTimeout(200);
  if (shots) await page.screenshot({ path: path.join(out, '3-by-hand.png') }); return { guess, picks };
}

if (other) { // no download events over WebDriver: the page keeps the file for us instead of handing it to the browser
  const s = await open({ file, w: 1280, h: 800, manual: false, hash: 'giver&scale=0.5', init: () => { const make = URL.createObjectURL.bind(URL), click = HTMLAnchorElement.prototype.click; URL.createObjectURL = (b) => { if (b?.type?.startsWith('text/html')) window.__made = b; return make(b); }; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__name = this.download; else click.call(this); }; } }), made = path.join(out, 'Kotonoha.html'), { page } = s;
  try {
    await page.waitForSelector('[data-k="option:giver"]', { timeout: 420000 }); await page.waitForTimeout(800); await page.screenshot({ path: path.join(out, '1-door.png') }); await page.click('[data-k="option:giver"]'); await page.waitForSelector('.gv-form input', { timeout: 60000 }); await page.waitForTimeout(1500);
    if (!blank) { const guess = await page.evaluate((w) => { const set = (e, v) => { e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, i = [...document.querySelectorAll('.gv-form input')]; set(i[0], w.name); const g = i[1].value; if (w.kana) set(i[1], w.kana); set(i[2], w.from); set(document.querySelector('.gv-note'), w.note); document.querySelectorAll('.gv-two .gv-field:nth-child(1) .gv-swatch')[4].click(); document.querySelectorAll('.gv-two .gv-field:nth-child(2) .gv-swatch')[1].click(); for (const b of document.querySelectorAll('.gv-form [role=radio], .gv-form button')) if (b.textContent.includes(w.drink)) { b.click(); break; } return g; }, { ...want, kana: o.kana ? String(o.kana) : '' }); console.log(`      ${want.name}: first guess ${guess}`); ok(/^[゠-ヿ]+$/.test(guess), 'her name in katakana is offered'); }
    if (!blank) await page.waitForFunction(() => { const n = document.querySelectorAll('.gv-to .wet').length; return n > 1 && document.querySelectorAll('.gv-to canvas').length === n; }, null, { timeout: 90000 }); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(out, '2-form.png') }); await page.evaluate(() => { document.querySelector('[data-k="option:make"]').scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(400); await page.click('[data-k="option:make"]'); await page.waitForFunction(() => window.__made && window.__name, null, { timeout: 30000 });
    const b = await page.evaluate(() => window.__made.text()), g = inside(b); fs.writeFileSync(made, b); await page.waitForTimeout(600); await page.screenshot({ path: path.join(out, '4-done.png') });
    ok(g?.name === want.name && g.from === want.from && g.note === want.note && g.drink === DRINK[want.drink], `inside ${await page.evaluate(() => window.__name)} (${(b.length / 1048576).toFixed(2)} MB): ${JSON.stringify(g)}`); ok(!page.problems.length, `${page.problems.length} console errors${page.problems.length ? `: ${page.problems[0].slice(0, 200)}` : ''}`);
  } catch (e) { ok(false, `${process.env.KOTONOHA_BROWSER}: ${e.message.split('\n')[0]}`); }
  await s.close(); console.log(bad ? `NOT RIGHT: ${bad}` : `the gift can be made in ${process.env.KOTONOHA_BROWSER}: ${made}`); process.exit(bad ? 1 : 0);
}
// 1. The file from the disk: the browser saves her copy.
const s = await open({ file, w: 1280, h: 800, manual: false, hash: 'giver&scale=0.5' }), made = path.join(out, 'Kotonoha.html');
try {
  const { guess, picks } = await fill(s.page, s.page, true); console.log(`      ${want.name}: first guess ${guess}, also ${picks.slice(1).join(' ')}`); ok(/^[゠-ヿ]+$/.test(guess), 'her name in katakana is offered');
  const [d] = await Promise.all([s.page.waitForEvent('download', { timeout: 30000 }), s.page.click('[data-k="option:make"]')]); await d.saveAs(made); await s.page.waitForTimeout(700); await s.page.screenshot({ path: path.join(out, '4-done.png') });
  const a = fs.readFileSync(file, 'utf8'), b = fs.readFileSync(made, 'utf8'), g = inside(b); ok(d.suggestedFilename() === 'Kotonoha.html', `the browser saves ${d.suggestedFilename()}, ${(b.length / 1048576).toFixed(2)} MB`);
  ok(g?.name === want.name && g.from === want.from && g.note === want.note && g.drink === DRINK[want.drink] && g.drawing.length === (blank ? 0 : 1), `inside: ${JSON.stringify({ ...g, drawing: `${g?.drawing?.length} strokes` })}`);
  const code = (t) => [...t.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('').length, css = (t) => [...t.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('').length; ok(code(a) === code(b) && css(a) === css(b), `the same game: ${code(b)} letters of code, ${css(b)} of style`);
  ok(!s.page.problems.length, `${s.page.problems.length} console errors${s.page.problems.length ? `: ${s.page.problems[0].slice(0, 200)}` : ''}`);
} catch (e) { ok(false, `making the file: ${e.message.split('\n')[0]}`); }
await s.close();

// 2. Her copy: starts at the closed envelope, knows her, and shows nothing of the giver.
if (fs.existsSync(made)) {
  const t = await open({ file: made, w: 1280, h: 800, manual: false, hash: 'scale=0.5' });
  try {
    await t.page.waitForSelector('[data-k="option:begin"]:visible', { timeout: 240000 }); await t.page.waitForTimeout(1500); await t.page.screenshot({ path: path.join(out, '5-her-cover.png') });
    ok(!(await t.page.$('.gv')), 'her copy opens with the cover'); ok(!t.page.problems.length, `${t.page.problems.length} console errors in her copy`);
  } catch (e) { ok(false, `her copy: ${e.message.split('\n')[0]}`); }
  await t.close();
}

// 3. Inside a viewer that gives files out for the page.
const dir = fs.mkdtempSync('/tmp/kotonoha-gift-'), host = path.join(dir, 'host.html'); fs.writeFileSync(path.join(dir, 'game.html'), fs.readFileSync(file, 'utf8').replace('<head>', '<head><script>window.claude={use:async(n)=>n==="downloads"?{save:async(o)=>{window.__got=o;return{status:"saved"}}}:null}</script>'));
fs.writeFileSync(host, '<!DOCTYPE html><title>frame</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style><iframe sandbox="allow-scripts" src="game.html#giver&scale=0.5"></iframe>');
const v = await open({ file: host, w: 1280, h: 800, manual: false });
try {
  const f = await (await v.page.waitForSelector('iframe')).contentFrame(); await fill(f, v.page, false); await f.click('[data-k="option:make"]'); await f.waitForFunction(() => window.__got, null, { timeout: 30000 });
  const got = await f.evaluate(() => ({ name: window.__got.filename, text: window.__got.data })); ok(got.name === 'Kotonoha.html' && inside(got.text)?.name === want.name, `through the viewer: ${got.name}, ${(got.text.length / 1048576).toFixed(2)} MB`); ok(!/window\.claude/.test(got.text.slice(0, 4000)), 'nothing of the viewer in her copy');
} catch (e) { ok(false, `inside a viewer: ${e.message.split('\n')[0]}`); }
await v.close(); fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? `NOT RIGHT: ${bad}` : `the gift can be made. Pictures: ${out}`); process.exit(bad ? 1 : 0);
