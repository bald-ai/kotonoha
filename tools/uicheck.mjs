#!/usr/bin/env node
// Measures the interface instead of looking at it (docs/GATE.md B7): every page of the lab, at every size of window.
//
//   tools/slot.sh node tools/uicheck.mjs              all pages, all sizes, then a run by keyboard alone and one by touch alone
//   … --pages book,fan --sizes 1280x720,390x844       only these      --html /tmp/lab.html   a lab page that is built already
//
// Fails when something to press is smaller than 44 px (words inside a text excepted), text smaller than 16 px, or when either is cut off by the window or by its sheet.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { build, root } from './build.mjs';
import { args } from './chrome.mjs';

const a = args(), html = path.resolve(a.html ?? `/tmp/uicheck.${process.pid}.html`);
if (!a.html) await build({ dev: true, quiet: true, entry: path.join(root, 'src/ui/demo/lab.ts'), out: html });
const SIZES = (a.sizes ?? '1280x720,1366x768,1920x1080,2560x1440,3840x2160,820x1180,1180x820,390x844,844x390,640x360').split(',').map((s) => s.split('x').map(Number));
const ALL = ['marks', 'talk', 'talk2', 'todo', 'todo of=4&done=1&how=Drag the leaf to the place where it belongs.&line=Four things have lost their words.', 'act', 'end', 'fan', 'bag', 'many', 'kinds', 'slips', 'spell2', 'read', 'plate', 'strip', 'choose', 'menu', 'how far=a1s1&seen=take,put,write', 'how far=a1s3', 'how far=a1s5', 'how far=a4s3&act=1', 'how far=a4s3&act=2', 'how far=a4s3&act=3', 'how far=a4s3&act=4', 'settings', 'letterset', 'save', 'credits', 'postcard', 'cover climb=new', 'cover climb=new&found=1', 'cover climb=new&found=2', 'old found=2', 'old found=0', 'cover climb=going', 'cover climb=done', 'book tab=mountain', 'book tab=mountain&at=a2s3&dark=a1d', 'book tab=tree', 'book tab=words', 'book tab=sounds', 'book tab=pictures', 'book tab=envelope', 'book full=1&tab=pictures', 'print', 'print sheet=lamps&on=all', 'print sheet=window&on=all&sealed=1', 'giver', 'letter', 'letter fold=open&furi=1'];
const PAGES = a.pages ? ALL.filter((p) => a.pages.split(',').some((q) => p.split(' ')[0] === q)) : ALL;

/** Runs in the page: everything that is too small, or cut off. */
const measure = () => {
  const W = innerWidth, H = innerHeight, out = [], seen = new Set(), say = (what, e, more) => { const k = `${what} ${e.dataset?.k ?? ''} .${(e.className?.baseVal ?? e.className ?? '').toString().split(' ').slice(0, 2).join('.')} ${more}`; if (!seen.has(k)) { seen.add(k); out.push(k); } };
  const shown = (e) => { for (let x = e; x && x.id !== 'ui'; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.05) return false; } return true; };
  const scrolls = (e) => { for (let x = e.parentElement; x && x.id !== 'ui'; x = x.parentElement) { const o = getComputedStyle(x).overflowY; if (o === 'auto' || o === 'scroll') return x; } return null; };
  const inside = (e, r) => { if (scrolls(e)) return r.right <= W + 2 && r.left >= -2; return r.left >= -2 && r.top >= -2 && r.right <= W + 2 && r.bottom <= H + 2; };
  for (const e of document.querySelectorAll('#ui button,#ui input,#ui textarea')) {
    if (e.disabled || !shown(e) || getComputedStyle(e).pointerEvents === 'none') continue; const r = e.getBoundingClientRect(); if (r.width < 1) continue;
    if (Math.min(r.width, r.height) < 43.4 && !e.matches('.lt-word')) say('small target', e, `${r.width.toFixed(0)}x${r.height.toFixed(0)}`);
    if (!inside(e, r)) say('target outside', e, [r.left, r.top, r.right, r.bottom].map((v) => v.toFixed(0)).join(' '));
    // Whatever lies in the middle of a button must be the button. Only for the page on top; what is under a page is covered on purpose.
    const page = document.querySelector('.full')?.lastElementChild, x = r.left + r.width / 2, y = r.top + r.height / 2; if (page && !page.contains(e)) continue;
    const top = x > 0 && y > 0 && x < W && y < H ? document.elementFromPoint(x, y) : null; if (top && !e.contains(top) && !scrolls(e)) say('covered', e, `by .${(top.className?.baseVal ?? top.className ?? '').toString().split(' ')[0]}`);
  }
  const walk = document.createTreeWalker(document.getElementById('ui'), NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.data.trim()) continue; const e = n.parentElement; if (e.closest('.sr,.tiny,svg') || !shown(e)) continue; range.selectNodeContents(n); const r = range.getBoundingClientRect(); if (r.width < 1) continue;
    const px = parseFloat(getComputedStyle(e).fontSize) * (e.currentCSSZoom ?? 1); if (px < 15.9) say('small text', e, `${px.toFixed(1)}px "${n.data.trim().slice(0, 24)}"`);
    if (!inside(e, r)) say('text outside', e, `"${n.data.trim().slice(0, 24)}" ${[r.left, r.top, r.right, r.bottom].map((v) => v.toFixed(0)).join(' ')}`);
    for (let x = e; x && x.id !== 'ui'; x = x.parentElement) { const c = getComputedStyle(x); if (c.overflowY !== 'hidden' && c.overflowX !== 'hidden') continue; if (c.webkitLineClamp !== 'none') break; const b = x.getBoundingClientRect(); if (b.width < W * 0.98 && (r.bottom > b.bottom + 3 || r.right > b.right + 3 || r.left < b.left - 3)) say('text cut by its sheet', e, `"${n.data.trim().slice(0, 24)}"`); break; }
  }
  return out;
};

const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const b = await chromium.launch({ headless: true, args: ['--allow-file-access-from-files', '--no-first-run', '--disable-background-networking'] });
let bad = 0; const url = pathToFileURL(html).href;
const open = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!o.touch, reducedMotion: o.still ? 'reduce' : 'no-preference', acceptDownloads: true }), p = await c.newPage(); p.said = []; p.on('console', (m) => { if (m.type() === 'log') p.said.push(m.text()); else if (m.type() === 'error') { bad++; console.log('ERROR', m.text().slice(0, 300)); } }); p.on('pageerror', (e) => { bad++; console.log('ERROR', (e.stack ?? e.message).slice(0, 400)); }); await p.goto(`${url}#page=${o.page ?? 'marks'}${o.touch ? '&touch=1' : ''}${o.full ? '&full=1' : ''}`); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 }); return p; };
const go = async (p, page, ms = 800) => { const [n, h] = page.split(' '); await p.evaluate(([n, h]) => window.lab(n, h), [n, h ?? '']); await p.waitForTimeout(ms); };

if (!a.play) for (const [w, h] of SIZES) {
  const small = Math.min(w, h) < 500, p = await open(w, h, { touch: Math.min(w, h) < 1000 && w !== 1280 && w !== 1366, full: true }), t0 = Date.now(); let n = 0;
  for (const page of PAGES) {
    await go(p, page, page.startsWith('book') || page.startsWith('cover') || page.startsWith('act') ? 1500 : 800); if (page === 'giver') { await p.click('[data-k="option:giver"]'); await p.waitForTimeout(900); }
    const list = await p.evaluate(measure); if (list.length) { n += list.length; console.log(`${w}x${h} ${page}: ${list.length}`); for (const l of list.slice(0, a.all ? 99 : 7)) console.log(`   ${l}`); }
  }
  if (!small) bad += n; console.log(`${w}x${h}: ${PAGES.length} pages, ${n} findings${small ? ' (phone: noted, does not fail)' : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s`); await p.context().close();
}

const want = async (name, fn) => { let ok = false, why = ''; try { ok = await fn(); } catch (e) { why = e.message.split('\n')[0]; } if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${why ? ` (${why})` : ''}`); };
const said = async (p, re, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (p.said.some((s) => re.test(s))) return true; await p.waitForTimeout(80); } return false; };
/** The lab's clock runs with its frames: on a busy machine a second takes longer. So wait for the thing itself. */
const until = async (p, fn, arg, ms = 12000) => { try { await p.waitForFunction(fn, arg, { timeout: ms, polling: 120 }); return true; } catch { return false; } };
const gone = (p, sel) => until(p, (s) => !document.querySelector(s), sel);
const text = (p, sel) => p.evaluate((s) => document.querySelector(s)?.textContent ?? '', sel);
{ // by keyboard alone
  const p = await open(1280, 720), key = async (...k) => { for (const x of k) { await p.keyboard.press(x); await p.waitForTimeout(90); } };
  await want('keys: choose a leaf from the fan', async () => { await go(p, 'fan'); await key('ArrowRight', 'ArrowRight', 'Enter'); return said(p, /^chose \{"leaf"/); });
  await want('keys: take the hanging leaf back', async () => { p.said.length = 0; await go(p, 'fan'); await key('Backspace'); return said(p, /takeBack/); });
  await want('keys: Esc closes the fan', async () => { p.said.length = 0; await go(p, 'fan'); await key('Escape'); return said(p, /^chose null/); });
  await want('keys: write a word in romaji and let it go', async () => { p.said.length = 0; await go(p, 'spell2'); await key('k', 'a', 'w', 'a', '1', 'Enter'); return said(p, /^spelled .*かわ.*leaf/); });
  await want('keys: か with rain is が', async () => { p.said.length = 0; await go(p, 'spell2'); await key('g', 'a', 'Enter'); return said(p, /^spelled .*が/); });
  await want('keys: change a setting', async () => { await go(p, 'settings'); await p.focus('[aria-label="Less movement"] button:last-child'); await key('Enter'); const on = await p.evaluate(() => window.settings.calm); await p.evaluate(() => window.settings.set({ calm: null })); return on; });
  await want('keys: Esc folds the settings, Esc closes the page', async () => { await key('Escape'); const folded = await p.evaluate(() => !document.querySelector('.menu')?.dataset.page); await key('Escape'); return folded && gone(p, '.menu'); });
  /** The words open at the place where she is; the same tab once more leads to the first page. */
  const first = async () => { await p.click('[data-k="option:words"]'); await p.waitForTimeout(900); };
  await want('keys: turn a page of the notebook and close it', async () => { await go(p, 'book tab=words', 1500); await first(); const t0 = await text(p, '.nb-title'); await key('ArrowRight'); const turned = await until(p, (t) => { const all = [...document.querySelectorAll('.nb-title')]; return all.length === 1 && all[0].textContent !== t; }, t0); await key('Escape'); return turned && gone(p, '.nb'); });
  await want('keys: write a guess', async () => { await go(p, 'book tab=words', 1500); await first(); await p.click('[data-k="word:kawa"]'); await p.waitForTimeout(400); await p.focus('[data-k="guess"]'); await p.keyboard.type('řeka'); await p.waitForTimeout(200); return (await text(p, '[data-k="word:kawa"] .nb-guess')) === 'řeka?'; });
  await want('keys: how to play: the arrows turn to another act, Esc closes', async () => { await go(p, 'how far=a2s2', 900); const n = await p.evaluate(() => document.querySelectorAll('.how-rule').length); await key('ArrowLeft'); const other = await until(p, (m) => document.querySelectorAll('.how-rule').length !== m && !!document.querySelector('[data-k="option:act1"][aria-pressed=true]'), n); await key('Escape'); return other && gone(p, '.how'); });
  await want('keys: open the cover with Enter', async () => { p.said.length = 0; await go(p, 'cover climb=new', 1500); await key('Enter'); return said(p, /"go":"begin"/); });
  await want('keys: a small choice', async () => { await go(p, 'choose'); await key('ArrowRight', 'Enter'); return gone(p, '.choose'); });
  await want('the giver: the word opens the door, "Turn back" comes first, Esc shuts it', async () => { await go(p, 'cover climb=new', 1500); await p.keyboard.type('giver', { delay: 40 }); const first = await until(p, () => document.querySelector('.gv') && document.activeElement?.dataset.k === 'close'); await key('Escape'); return first && gone(p, '.gv'); });
  await want('the giver: her copy is this very file, only with the gift inside, and opens', async () => {
    await go(p, 'giver name=Klára'); await p.click('[data-k="option:giver"]'); await p.waitForTimeout(700); const file = `/tmp/uicheck.${process.pid}.copy.html`;
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click('[data-k="option:make"]')]); await d.saveAs(file);
    // The browser writes <path/> as <path></path>; everything else must be the same, character by character.
    const plain = (x) => x.replace(/<script id="gift"[^>]*>[\s\S]*?<\/script>/, '<gift/>').replace(/><\/(path|circle)>/g, '/>').replace(/\s+/g, ' '), made = fs.readFileSync(file, 'utf8'), same = plain(made) === plain(fs.readFileSync(html, 'utf8'));
    const q = await p.context().newPage(); await q.goto(`${pathToFileURL(file).href}#page=marks`); await q.waitForFunction(() => window.__ready, null, { timeout: 90000 }); const inside = await q.evaluate(() => JSON.parse(document.getElementById('gift').textContent).name); await q.close(); fs.rmSync(file); return same && inside === 'Klára';
  });
  await p.context().close();
}
{ // by touch alone
  const p = await open(1180, 820, { touch: true }), tap = async (s) => { await p.locator(s).first().tap({ timeout: 6000 }); await p.waitForTimeout(260); }, first = async () => { await tap('[data-k="option:words"]'); await p.waitForTimeout(900); };
  await want('touch: choose a leaf', async () => { await go(p, 'fan'); await tap('[data-k="leaf:*山"]'); return said(p, /^chose \{"leaf":"\*山"/); });
  await want('touch: two leaves become one', async () => { await go(p, 'bag'); await tap('[data-k="leaf:*日"]'); await tap('[data-k="leaf:*月"]'); return until(p, () => document.querySelector('.fuse-say')?.textContent.includes('bright')); });
  await want('touch: point at a word somebody says', async () => { await go(p, 'talk', 2500); await tap('[data-k="sign:人"]'); return p.evaluate(() => !!document.querySelector('.say-word.peek .say-gloss')); });
  await want('touch: the notebook, a word, and out', async () => { await go(p, 'book tab=words', 1500); await first(); await tap('[data-k="word:ki"]'); await tap('[data-k="close"]'); return gone(p, '.nb'); });
  await want('touch: how to play: another act, the last rule, and out', async () => { await go(p, 'how far=a2s2', 900); await tap('[data-k="option:act1"]'); const n = await p.locator('.how-rule').count(); await p.locator('.how-rule').last().scrollIntoViewIfNeeded(); await tap('[data-k="close"]'); return n > 10 && gone(p, '.how'); });
  await want('touch: music lower', async () => { await go(p, 'settings', 1200); const r = await p.locator('.slide').first().boundingBox(); await p.touchscreen.tap(r.x + r.width * 0.25, r.y + r.height / 2); await p.waitForTimeout(200); const v = await p.evaluate(() => window.settings.get().music); return v > 0.1 && v < 0.4; });
  await want('touch: write with a finger on the back of the letter', async () => { await go(p, 'giver', 900); await tap('[data-k="option:giver"]'); await until(p, () => document.querySelector('.gv-pad .pad')); const pad = p.locator('.gv-pad .pad'); await pad.scrollIntoViewIfNeeded(); const r = await pad.boundingBox(), c = await p.context().newCDPSession(p), at = (x, y) => [{ x: r.x + x, y: r.y + y }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(60, 60) }); for (let i = 1; i < 12; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(60 + i * 14, 60 + Math.sin(i) * 20) }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(200); return p.evaluate(() => (JSON.parse(localStorage.getItem('kotonoha.gift') ?? '{}').drawing ?? []).length === 1); });
  await p.context().close();
}
{ // less movement: nothing may slide or spin
  const p = await open(1280, 720, { still: true });
  await want('less movement: pages stand still at once', async () => { await go(p, 'settings', 200); return p.evaluate(() => document.documentElement.classList.contains('calm') && document.getAnimations().filter((x) => (x.effect?.getComputedTiming().duration ?? 0) > 450 && x.playState === 'running').length === 0); });
  await p.context().close();
}
await b.close(); console.log(bad ? `${bad} problems` : 'the interface is fine'); process.exit(bad ? 1 : 0);
