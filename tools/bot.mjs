#!/usr/bin/env node
// Plays scenes in a real browser with real mouse clicks. Builds first, waits for a browser slot by itself, turns the clock by hand.
// In a hurry? node tools/dry.mjs plays the same files in seconds without a browser (no pictures, no interface).
//
//   node tools/bot.mjs a1s1                 plays test/play/a1s1.txt, says what happened, exit code 1 when it gets stuck
//   node tools/bot.mjs a1s1 --reload        the same, but the page is reloaded after every step: nothing may be lost
//   node tools/bot.mjs a1s1 --touch         with a finger instead of a mouse (and without any key: she traces the strokes, walks by taps)
//   node tools/bot.mjs a1s1 --no-keys       the same with a mouse: nothing but the left button
//   node tools/bot.mjs a1s1 --first hand    every leaf comes out of the bag before the thing is clicked; --first drag: she drags it there
//   node tools/bot.mjs a1s1 --size 1280x720 window size (default 1280x720)
//   node tools/bot.mjs a1s1 --shots dir     a picture after every step   --film: also one every second in between
//   node tools/bot.mjs a1s1 --random 20     hangs leaves blindly, 20 times from the start: how many tries does each set of tags take?
//   node tools/bot.mjs a1s1 --help-only     never thinks: calls the fox until everything is solved (hints must lead to the end)
//   node tools/bot.mjs a1s1 --wild 120      120 seconds of random clicks, keys and drags: errors? stuck?
//   node tools/bot.mjs --all                the whole climb in one save, place after place, then both ledgers (docs/GATE.md §5)
//   node tools/bot.mjs a1s2 --until 12 --do "help; help" --shots dir     your own steps after step 12 of the play file (without --until: only yours)
//   node tools/bot.mjs --all --load dir/a1s5.json --places 2      begins the climb with that save (made by: tools/dry.mjs --all --saves dir)
//   --ledger   print both ledgers at the end        --json file   write the full result
//   --no-build --file x.html --keep (print state at the end) --until n (stop after step n) --verbose
//
// The steps of a play file: tools/player.mjs. Importable: import { session, stepsOf, reload, Stuck } from './bot.mjs'.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, boot, ear, open } from './chrome.mjs';
import { build, root } from './build.mjs';
import { doubles } from './doubles.mjs';
import { command, errors, playFile, reload, steps, stepsOf, Stuck } from './player.mjs';

export { errors, playFile, reload, stepsOf, Stuck };
const o = args(), me = fileURLToPath(import.meta.url), direct = !!process.argv[1] && path.resolve(process.argv[1]) === me;
if (direct && !process.env.KOTONOHA_SLOT) {
  if (!o['no-build'] && !o.file) await build({ quiet: true });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
const [W, H] = String(o.size ?? '1280x720').split('x').map(Number), touch = !!o.touch;

/** A game in a browser. scene null = through the cover, as a player. */
export async function session(scene, { hash = '', fresh = false } = {}) {
  const s = await open({ file: o.file ?? path.join(root, 'dist/index.html'), w: W, h: H, touch, init: ear, hash: [scene ? `scene=${scene}` : 'cover', 'cut', fresh ? 'fresh' : '', hash].filter(Boolean).join('&') });
  await boot(s.page); const b = driver(s);
  if (!scene) await b.enter();
  return b;
}
/** Hands and eyes for a page that is open already. s: { page, close }, page.problems = what the console said. */
export function driver(s) {
  const { page } = s, b = {
    page, size: [W, H], shots: 0, clicks: 0, close: s.close, problems: () => page.problems,
    st: () => page.evaluate(() => window.__k.state()),
    step: (sec, draw = false) => page.evaluate(([a, d]) => window.__k.step(a, { dt: 1 / 30, draw: d }), [sec, draw]),
    shot: async (name) => { if (!o.shots) return; fs.mkdirSync(o.shots, { recursive: true }); await page.evaluate(() => { window.__k.app.frame(0, true); }); await page.screenshot({ path: path.join(o.shots, `${String(b.shots++).padStart(3, '0')}-${name.replace(/[^\p{L}\p{N}]+/gu, '_')}.png`) }); },
    tap: async (x, y) => { b.clicks++; if (touch) await page.touchscreen.tap(x, y); else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.up(); } },
    /** Nothing but the pointer: clicks, a dragging hand, no keys at all (docs/GATE.md B7). A finger never has keys. */
    finger: touch || !!o['no-keys'],
    move: (x, y) => (touch ? undefined : page.mouse.move(x, y)),
    /** Down, and it stays there until lift(). */
    press: async (x, y) => { b.at = [x, y]; if (!touch) { await page.mouse.move(x, y); await page.mouse.down(); } else { const c = (b.cdp ??= await page.context().newCDPSession(page)); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); } },
    lift: async () => { if (!touch) await page.mouse.up(); else await b.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
    /** Down, along the points, up. pause = seconds of play at every point, for things that have to come along. */
    trace: async (l, pause = 0) => {
      const wait = async () => { if (pause) await b.step(pause); };
      if (!touch) { await page.mouse.move(l[0], l[1]); await page.mouse.down(); for (let i = 2; i < l.length; i += 2) { await page.mouse.move(l[i], l[i + 1]); await wait(); } for (let i = 0; i < 6; i++) await wait(); await page.mouse.up(); return; }
      const c = (b.cdp ??= await page.context().newCDPSession(page)), at = (i) => [{ x: l[i], y: l[i + 1] }];
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) }); for (let i = 2; i < l.length; i += 2) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) }); await wait(); } for (let i = 0; i < 6; i++) await wait(); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
    /** A finger that pulls something, at a finger's pace. (Four jumps in no time never told us that the browser took the pull for scrolling and the leaf fell back: 29 December.) */
    glide: async (x, y, x1, y1, n = 16) => {
      const c = (b.cdp ??= await page.context().newCDPSession(page)), send = (type, l) => c.send('Input.dispatchTouchEvent', { type, touchPoints: l });
      await send('touchStart', [{ x, y }]); await page.waitForTimeout(50); await b.step(0.05);
      for (let i = 1; i <= n; i++) { await send('touchMove', [{ x: x + ((x1 - x) * i) / n, y: y + ((y1 - y) * i) / n }]); await page.waitForTimeout(16); await b.step(1 / 30); }
      await send('touchEnd', []); await page.waitForTimeout(30);
    },
    key: async (k, how) => { const n = k.length === 1 ? k : { Space: 'Space', Escape: 'Escape' }[k] ?? k; if (how) await page.keyboard[how](n); else await page.keyboard.press(n); },
    top: (x, y) => page.evaluate(([x2, y2, t]) => { const a = window.__k.app, e = document.elementFromPoint(x2, y2); return { id: a.ctx.items.pick(x2, y2, a.cam, t)?.id ?? null, dom: e === a.canvas ? null : ((e?.dataset?.k ?? e?.className) || e?.tagName || 'nothing') }; }, [x, y, touch]),
    /** Waits until the button lies still (its paper flies in on the real clock) and nothing is in front of it. */
    dom: async (k, wait = 8) => {
      let last = null, bagged = false;
      for (let t = 0; t < wait; t += 0.1) {
        // The row at the lower edge has only what this place needs; any other leaf comes out of the bag, for the same question.
        if (!bagged && t > 0.6 && !last && k.startsWith('leaf:') && (await page.evaluate(() => !!document.querySelector('.fan.row.asked')))) { bagged = true; await b.dom('bag', 3); await b.step(0.4); await page.waitForTimeout(250); }
        const p = await page.evaluate((name) => {
          for (const e of document.querySelectorAll('[data-k]')) {
            if (e.dataset.k !== name) continue; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width > 1 && top && e.contains(top)) return { x, y };
            // More than nine leaves: the one she wants is a turn away.
            if (e.disabled && e.closest('.fan')) return { turn: parseFloat(e.style.getPropertyValue('--x')) > 0 ? 'option:more' : 'option:less' };
          }
          return null;
        }, k);
        if (p?.turn) { last = null; await b.dom(p.turn, 3); await b.step(0.4); await page.waitForTimeout(250); continue; }
        if (p && last && Math.hypot(p.x - last.x, p.y - last.y) < 0.6) { await b.tap(p.x, p.y); return; }
        last = p; await b.step(0.1); await page.waitForTimeout(40);
      }
      const have = await page.evaluate(() => [...document.querySelectorAll('[data-k]')].filter((e) => e.offsetParent !== null || e.getClientRects().length).map((e) => e.dataset.k));
      throw new Stuck(`no button "${k}" on the screen. Buttons: ${have.join(' ')}`);
    },
    type: async (t) => { await page.locator('[data-k="line"]').fill(t); },
    anyDom: async (r) => { const l = page.locator('[data-k]:visible'), n = await l.count(); if (n) await l.nth(Math.floor(r * n)).click({ timeout: 300 }).catch(() => {}); },
    drag: async (leaf, to) => {
      const from = () => page.locator(`[data-k="bag:${leaf}"], [data-k="leaf:${leaf}"]`); if (!(await from().count())) { await b.dom('bag'); await page.waitForTimeout(700); }
      const f = await from().first().boundingBox(); if (!f) throw new Stuck(`no leaf ${leaf} to drag`);
      const p = await to(), x = f.x + f.width / 2, y = f.y + f.height / 2; if (touch) { await b.glide(x, y, p.x, p.y); return; }
      await page.mouse.move(x, y); await page.mouse.down(); for (const [a, c] of [[2, -5], [4, -12], [6, -20]]) await page.mouse.move(x + a, y + c); /* (as a hand begins: with one jump the pointer has left the leaf before it is caught, and WebKit pulls nothing) */ await page.mouse.move((x + p.x) / 2, (y + p.y) / 2, { steps: 4 }); await page.mouse.move(p.x, p.y, { steps: 4 }); await page.mouse.up();
    },
    heap: async () => { const c = (b.cdp ??= await page.context().newCDPSession(page)); await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.collectGarbage'); const h = await c.send('Runtime.getHeapUsage'), l = await page.evaluate(() => window.__k.app.pipe.lean.alive); return `heap ${(h.usedSize / 1e6).toFixed(0)} MB, arrays ${((h.backingStorageSize ?? 0) / 1e6).toFixed(0)} MB, ${l.geometries} shapes, ${l.textures} textures, ${l.programs} programs`; },
    doubles: () => page.evaluate(`(${doubles})({ app: __k.app, stage: __k.game?.stage, ink: __k.ink })`),
    call: (name, a) => page.evaluate(([n, x]) => {
      const k = window.__k, g = k.game;
      switch (n) { case 'join': return g.join(x); case 'hold': g.hold(x); return null; case 'walk': void k.app.player.walkTo(x); return null; case 'knows': return g.lex.knows(x); case 'save': k.store.save(); return null; case 'person': return k.app.person(x); case 'ground': { const a = k.app, y = a.ctx.nav.level(x[0], x[1], a.player.pos.y), s = { x: 0, y: 0 }; a.cam.project(x[0], Number.isNaN(y) ? a.player.pos.y : y, x[1], s); return s; } case 'signs': return g.lex.ledger(); case 'rows': return g.diary.rows(); case 'map': return g.map(); case 'visit': void g.visit(x); return null; case 'home': void g.goBack(); return null; case 'next': void g.next(); return null; default: throw new Error(n); }
    }, [name, a]),
    saved: () => page.evaluate(() => Object.entries(localStorage)),
    /** Another climb: the page opens again with this save, as if she had stopped there. */
    load: async (saved) => { await page.evaluate((l) => { localStorage.clear(); for (const [k, v] of l) localStorage.setItem(k, v); window.__k.store.open(); }, saved); await b.reopen(); await b.enter(); },
    // Like a player: the address says nothing about the scene, the save does.
    reopen: async () => { await page.evaluate(() => { history.replaceState(null, '', location.pathname + '#manual&cut&cover'); }); await page.reload(); await boot(page); },
  };
  steps(b, { film: !!o.film });
  return b;
}
if (direct) process.exit(await command(o, { name: 'bot', session, sets: async () => (await import('../test/_load.mjs')).load('src/game/sets.ts') }));
