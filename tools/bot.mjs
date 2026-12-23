#!/usr/bin/env node
// Plays scenes with real mouse clicks. Builds first, waits for a browser slot by itself, turns the clock by hand (a scene takes seconds).
//
//   node tools/bot.mjs a1s1                 plays test/play/a1s1.txt, says what happened, exit code 1 when it gets stuck
//   node tools/bot.mjs a1s1 --reload        the same, but the page is reloaded after every step: nothing may be lost
//   node tools/bot.mjs a1s1 --touch         with a finger instead of a mouse
//   node tools/bot.mjs a1s1 --size 1280x720 window size (default 1280x720)
//   node tools/bot.mjs a1s1 --shots dir     a picture after every step   --film: also one every second in between
//   node tools/bot.mjs a1s1 --random 20     hangs leaves blindly, 20 times from the start: how many tries does each set of tags take?
//   node tools/bot.mjs a1s1 --help-only     never thinks: calls the fox until everything is solved (hints must lead to the end)
//   node tools/bot.mjs a1s1 --wild 120      120 seconds of random clicks, keys and drags: errors? stuck?
//   node tools/bot.mjs --all                the whole climb in one save, place after place, then both ledgers (docs/GATE.md §5)
//   --ledger   print both ledgers at the end        --json file   write the full result
//   --no-build --file x.html --keep (print state at the end) --until n (stop after step n) --verbose
//
// A play file has one step per line, # starts a comment:
//   take 山                 click the leaf 山 in the world
//   hang 山 valley/peak     click the tag (or slip), pick the leaf         put 木 guard      the same with a ring (guard/1 = its second hollow)
//   drag 山 valley/peak     from the bag onto the tag                      give 火 chika     a leaf for somebody
//   back valley/peak        take a leaf down again                         join 田 力         drop leaves on each other
//   look A   leave          onto a looking stone, and back                 use bell          click a thing and wait until it is done
//   walk 3,-2               click the ground there                         write             hold Space until the brush is done
//   say                     click the speech bubble                        option yes        press an answer
//   spell かわ              put sounds in the water                         slot 2  tile ある  the sentence strip
//   wait 2                  seconds                                        until named       until the flag <scene>.named is set (or a full flag)
//   help                    call the fox                                   expect set:valley | ring:rest=休 | flag | scene:a1s2 | known:山
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { args, boot, open } from './chrome.mjs';
import { build, root } from './build.mjs';
import { load } from '../test/_load.mjs';

const o = args();
if (!process.env.KOTONOHA_SLOT) {
  if (!o['no-build'] && !o.file) await build({ quiet: true });
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
const [W, H] = String(o.size ?? '1280x720').split('x').map(Number), touch = !!o.touch;
const say = (...a) => console.log(...a), vsay = (...a) => { if (o.verbose) console.log(...a); };
const playFile = (id) => path.join(root, 'test/play', `${id}.txt`);
const stepsOf = (id) => fs.readFileSync(playFile(id), 'utf8').split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);
class Stuck extends Error {}

async function session(scene, { hash = '', fresh = false } = {}) {
  const s = await open({ file: o.file ?? path.join(root, 'dist/index.html'), w: W, h: H, touch, hash: [scene ? `scene=${scene}` : 'cover', 'cut', fresh ? 'fresh' : '', hash].filter(Boolean).join('&') });
  await boot(s.page);
  const page = s.page, st = () => page.evaluate(() => window.__k.state());
  const step = (sec, draw = false) => page.evaluate(([a, d]) => window.__k.step(a, { dt: 1 / 30, draw: d }), [sec, draw]);
  const b = { page, st, step, shots: 0, clicks: 0, close: s.close };
  b.shot = async (name) => { if (!o.shots) return; fs.mkdirSync(o.shots, { recursive: true }); await page.evaluate(() => { window.__k.app.frame(0, true); }); await page.screenshot({ path: path.join(o.shots, `${String(b.shots++).padStart(3, '0')}-${name.replace(/[^\p{L}\p{N}]+/gu, '_')}.png`) }); };
  b.tap = async (x, y) => { b.clicks++; if (touch) await page.touchscreen.tap(x, y); else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.up(); } };
  /** Turn the clock until nothing is going on any more. */
  b.settle = async (limit = 45) => {
    let calm = 0, t = 0, s0;
    for (; t < limit; t += 0.25) {
      await step(0.25); s0 = await st(); if (o.film && t % 1 === 0.5) await b.shot('film');
      const g = s0.game ?? {}, busy = s0.player.walking || s0.using || s0.locked.length || s0.busy || g.flying > 0 || [...(g.sets ?? []), ...(g.stones ?? [])].some((x) => x.busy) || (g.rings ?? []).some((x) => !x.usable && x.busy);
      calm = busy ? 0 : calm + 1; if (calm >= 3) return s0;
      if (t > 1.5 && s0.locked.includes('write')) return s0; // a leaf wants to be written on: that is the next step
    }
    throw new Stuck(`still busy after ${limit} s: ${JSON.stringify({ walking: s0.player.walking, using: s0.using, locked: s0.locked, busy: s0.busy, sets: s0.game?.sets?.map((x) => [x.id, x.busy]) })}`);
  };
  /** A point on the screen where the pointer really is on this thing. */
  b.spot = async (id) => {
    for (let tries = 0; tries < 14; tries++) {
      const s0 = await st(), i = s0.items.find((x) => x.id === id);
      if (!i) throw new Stuck(`there is no "${id}" here. Things: ${s0.items.filter((x) => x.active).map((x) => x.id).join(' ')}`);
      if (!i.active) { await step(1); if (tries > 8) throw new Stuck(`"${id}" is not active`); continue; }
      if (i.onScreen) {
        for (const [dx, dy] of [[0, 0], [0, -9], [9, 0], [-9, 0], [0, 9], [15, -12], [-15, -12], [15, 12], [-15, 12], [22, 0], [-22, 0], [0, 22], [0, -22]]) {
          const x = Math.max(2, Math.min(W - 2, i.x + dx)), y = Math.max(2, Math.min(H - 2, i.y + dy));
          const hit = await page.evaluate(([x2, y2, t]) => { const a = window.__k.app, top = document.elementFromPoint(x2, y2); return { id: a.ctx.items.pick(x2, y2, a.cam, t)?.id ?? null, dom: top === a.canvas ? null : ((top?.dataset?.k ?? top?.className) || top?.tagName || 'nothing') }; }, [x, y, touch]);
          if (hit.id === id && !hit.dom) return { x, y };
        }
        throw new Stuck(`"${id}" is at ${i.x},${i.y} but something else is in front of it`);
      }
      // not in the picture: walk in that direction
      await b.tap(Math.max(40, Math.min(W - 40, i.x)), Math.max(60, Math.min(H - 60, i.y))); await step(1.2);
    }
    throw new Stuck(`"${id}" never came into the picture`);
  };
  b.click = async (id) => { const p = await b.spot(id); await b.tap(p.x, p.y); };
  /** A button of the interface: waits until it lies still (its paper flies in on the real clock) and nothing is in front of it. */
  b.dom = async (k, wait = 8) => {
    let last = null;
    for (let t = 0; t < wait; t += 0.1) {
      const p = await page.evaluate((name) => { for (const e of document.querySelectorAll('[data-k]')) { if (e.dataset.k !== name) continue; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width > 1 && top && e.contains(top)) return { x, y }; } return null; }, k);
      if (p && last && Math.hypot(p.x - last.x, p.y - last.y) < 0.6) { await b.tap(p.x, p.y); return; }
      last = p; await step(0.1); await page.waitForTimeout(40);
    }
    const have = await page.evaluate(() => [...document.querySelectorAll('[data-k]')].filter((e) => e.offsetParent !== null || e.getClientRects().length).map((e) => e.dataset.k));
    throw new Stuck(`no button "${k}" on the screen. Buttons: ${have.join(' ')}`);
  };
  b.target = (name) => { const [a, n] = name.split('/'); return { tag: `tag:${name}`, slip: `slip:${name}`, ring: `ring:${n === undefined ? a : `${a}/${n}`}`, give: `give:${name}` }; };
  /** The thing this name means here: a tag or a slip for `hang`, a ring for `put`, somebody for `give`. */
  b.find = async (name, kinds) => { const t = b.target(name), s0 = await st(); return kinds.map((k) => t[k]).find((x) => s0.items.some((i) => i.id === x)) ?? t[kinds[0]]; };
  b.do = async (line) => {
    const [verb, ...a] = line.split(/\s+/);
    switch (verb) {
      case 'take': await b.click(`leaf:${a[0]}`); break;
      case 'use': await b.click(a[0]); break;
      case 'hang': case 'put': case 'give': { await b.click(await b.find(a[1], verb === 'hang' ? ['tag', 'slip'] : verb === 'put' ? ['ring'] : ['give'])); await step(0.2); await b.dom(`leaf:${a[0]}`); break; }
      case 'back': await b.click(await b.find(a[0], ['tag', 'slip', 'ring'])); await step(0.2); await b.dom('back'); break;
      case 'drag': { const id = await b.find(a[1], ['tag', 'slip', 'ring', 'give']); if (!(await page.locator(`[data-k="bag:${a[0]}"], [data-k="leaf:${a[0]}"]`).count())) { await b.dom('bag'); await page.waitForTimeout(700); } const from = await page.locator(`[data-k="bag:${a[0]}"], [data-k="leaf:${a[0]}"]`).first().boundingBox(); if (!from) throw new Stuck(`cannot drag ${line}`); const to = await b.spot(id); await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await page.mouse.down(); await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 }); await page.mouse.move(to.x, to.y, { steps: 4 }); await page.mouse.up(); break; }
      case 'join': { const r = await page.evaluate((ids) => window.__k.game.join(ids), a); if (!r || r.reason) throw new Stuck(`${a.join(' + ')}: ${r?.reason ?? 'nothing'}`); break; }
      case 'look': await b.click(`look:${a[0]}`); break;
      case 'leave': await page.keyboard.press('Escape'); break;
      case 'walk': { const [x, z] = a[0].split(',').map(Number); await page.evaluate(([x2, z2]) => { void window.__k.app.player.walkTo([x2, z2]); }, [x, z]); break; }
      case 'write': { for (let t = 0; t < 40; t++) { const open = await page.evaluate(() => window.__k.app.input.lockNames.includes('write')); if (!open && t > 2) break; if (t === 0) { await step(1.5); await page.keyboard.down('Space'); } await step(0.5); if (o.film && t % 2 === 1) await b.shot('write'); } await page.keyboard.up('Space'); break; }
      case 'say': await b.dom('say'); break;
      case 'option': await b.dom(`option:${a[0]}`); break;
      case 'spell': for (const c of a[0]) { await b.dom(`spell:${c}`); await step(0.1); } await b.dom('spell:go'); break;
      case 'slot': await b.dom(`slot:${a[0]}`); break;
      case 'tile': await b.dom(`tile:${a[0]}`); break;
      case 'press': await page.keyboard.press(a[0]); break;
      case 'help': await page.keyboard.press('h'); await step(3); break;
      case 'wait': await step(Number(a[0])); return st();
      case 'until': { for (let t = 0; t < 60; t += 0.5) { const s0 = await st(); if (s0.flags[a[0]] || s0.flags[`${s0.scene}.${a[0]}`]) return s0; await step(0.5); } throw new Stuck(`"${a[0]}" never happened`); }
      case 'expect': {
        const s0 = await st(), [k, v] = a[0].split(/:(.*)/), g = s0.game ?? {};
        const ok = k === 'set' ? g.sets?.find((x) => x.id === v)?.done : k === 'ring' ? (() => { const [id, val] = v.split('='), r = g.rings?.find((x) => x.id === id); return val ? r?.value === val || r?.made.includes(val) : r?.made.length > 0; })() : k === 'scene' ? s0.scene === v : k === 'known' ? await page.evaluate((x) => window.__k.game.lex.knows(x), v) : s0.flags[a[0]] || s0.flags[`${s0.scene}.${a[0]}`];
        if (!ok) throw new Stuck(`expected ${a[0]}. ${JSON.stringify({ sets: g.sets, rings: g.rings })}`);
        return s0;
      }
      default: throw new Error(`unknown step "${line}"`);
    }
    return b.settle();
  };
  /** The cover is up: press its first button. */
  b.enter = async () => { if (await page.evaluate(() => window.__k.app.input.lockNames.includes('title'))) { await step(1); await b.dom('option:begin'); await step(2); } };
  if (!scene) await b.enter();
  return b;
}
const errors = (b) => b.page.problems.filter((x) => !/^warning/.test(x));

async function play(b, id) {
  const steps = stepsOf(id); let n = 0;
  for (const line of steps) {
    if (o.until && n >= Number(o.until)) break;
    n++;
    const t0 = Date.now();
    try { await b.do(line); } catch (e) { if (o.shots) await b.shot(`${id}-STUCK-${line}`); throw new Stuck(`${id}, step ${n} "${line}": ${e.message.split('\n')[0]}`); }
    vsay(`  ${String(n).padStart(2)} ${line}  (${Date.now() - t0} ms)`);
    if (errors(b).length) throw new Stuck(`${id}, step ${n} "${line}": ${errors(b)[0]}`);
    await b.shot(`${id}-${line}`);
    if (o.reload && !/^(wait|expect|until|look|leave)/.test(line)) await reload(b);
  }
  return n;
}
/** Press F5 in the middle of everything and compare what matters. */
async function reload(b) {
  const pick = (s) => ({ scene: s.scene, bag: s.game?.bag, sets: s.game?.sets?.map((x) => [x.id, x.done, x.on, x.misses]), known: s.game?.known, words: s.words, flags: s.flags });
  await b.page.evaluate(() => window.__k.store.save());
  const before = pick(await b.st());
  // Like a player: the address says nothing about the scene, the save does.
  await b.page.evaluate(() => { history.replaceState(null, '', location.pathname + '#manual&cut&cover'); });
  await b.page.reload(); await boot(b.page); await b.enter(); await b.settle();
  const after = pick(await b.st());
  for (const k of Object.keys(before)) if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) { if (k === 'flags') { const lost = Object.keys(before.flags).filter((f) => before.flags[f] !== after.flags[f] && !/^(n\.|nud|told)/.test(f)); if (!lost.length) continue; throw new Stuck(`reload lost flags ${lost.join(', ')}`); } throw new Stuck(`reload changed ${k}: ${JSON.stringify(before[k])} -> ${JSON.stringify(after[k])}`); }
}
const table = (rows, cols) => { const w = cols.map((c) => Math.max(c.length, ...rows.map((r) => [...String(r[c] ?? '')].reduce((n, x) => n + (x.charCodeAt(0) > 0x2e80 ? 2 : 1), 0)))); const pad = (s, n) => { s = String(s ?? ''); const len = [...s].reduce((k, x) => k + (x.charCodeAt(0) > 0x2e80 ? 2 : 1), 0); return s + ' '.repeat(Math.max(0, n - len)); }; say(cols.map((c, i) => pad(c, w[i])).join('  ')); for (const r of rows) say(cols.map((c, i) => pad(r[c], w[i])).join('  ')); };
async function ledger(b) {
  const L = await b.page.evaluate(() => window.__k.game.lex.ledger());
  say('\nSIGNS'); table(L.map((r) => ({ sign: r.sign, means: r.meaning, first: r.first, 'other clues': r.others.join(' '), confirmed: r.confirmed, 'used later': r.usedLater.join(' '), problem: r.problems.join('; ') })), ['sign', 'means', 'first', 'other clues', 'confirmed', 'used later', 'problem']);
  const P = await b.page.evaluate(() => window.__k.game.diary.rows()), { guessTries } = await load('src/game/sets.ts');
  const guess = (r) => { if (!r.tags) return ''; const pool = [...new Set(r.tags.flatMap((t) => t.is.slice(0, 1)))]; try { return guessTries(r.tags, pool, 400).toFixed(1); } catch { return '> 60000'; } };
  say('\nPUZZLES'); table(P.map((r) => ({ puzzle: r.id, verb: r.about?.verb ?? '?', needs: r.about?.needs ?? '', 'what the kanji does': r.about?.kanji ?? '-', 'funny wrong answer': r.about?.funny ?? '-', solved: r.solved ? 'yes' : 'no', sec: r.seconds, tries: r.tries ?? '', 'blind guesser': guess(r), help: r.hints })), ['puzzle', 'verb', 'needs', 'what the kanji does', 'funny wrong answer', 'solved', 'sec', 'tries', 'blind guesser', 'help']);
  const n = P.length, k = P.filter((r) => r.about?.kanji).length, no = P.filter((r) => !r.about).map((r) => r.id);
  say(`\n${n} puzzles, ${k} turn on a kanji (${n ? Math.round((100 * k) / n) : 0} %, GATE B6 wants 60).${no.length ? ` Without \`about\`: ${no.join(', ')}` : ''}`);
  return { signs: L, puzzles: P };
}

let code = 0; const result = {};
try {
  if (o.all) {
    const b = await session(null); let total = 0;
    for (let guard = 0; guard < 40; guard++) {
      const s = await b.st(); if (!s.scene || !fs.existsSync(playFile(s.scene))) { say(`${s.scene}: no play file, stop here`); break; }
      const t0 = Date.now(); total += await play(b, s.scene); say(`${s.scene}  done  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
      if ((await b.st()).scene === s.scene) break;
    }
    result.ledger = await ledger(b); result.steps = total; await b.close();
  } else {
    const id = o._[0]; if (!id) { console.error('which scene? node tools/bot.mjs a1s1'); process.exit(2); }
    if (o.random) {
      const runs = o.random === true ? 10 : Number(o.random), tries = {};
      for (let r = 0; r < runs; r++) {
        const b = await session(id, { fresh: true });
        // leaves first, then blind hanging; it remembers every arrangement that was refused
        for (let guard = 0; guard < 80; guard++) {
          let s = await b.st(); const leaf = s.items.find((i) => i.active && i.id.startsWith('leaf:')); if (leaf) { try { await b.click(leaf.id); await b.settle(); continue; } catch (e) { if (guard > 60) throw e; } }
          s = await b.st(); const set = s.game.sets.find((x) => x.open && !x.done); if (!set) break;
          const mem = (b.mem ??= {}), seen = (mem[set.id] ??= { no: [], fixed: {} }), bag = s.game.bag, before = set.misses;
          if (bag.length < set.tags.length) break;
          let plan; for (let k = 0; k < 400; k++) { const pool = [...bag].sort(() => Math.random() - 0.5); plan = set.tags.map((t) => seen.fixed[t.id] ?? pool.pop()); if (new Set(plan).size === plan.length && !seen.no.some((x) => x.every((q, i) => q === null || q === plan[i]))) break; }
          for (let i = 0; i < set.tags.length; i++) { const now = (await b.st()).game.sets.find((x) => x.id === set.id); if (now.done || now.on[set.tags[i].id] === plan[i]) continue; await b.do(`hang ${plan[i]} ${set.id}/${set.tags[i].id}`); }
          await b.step(4); const s2 = await b.settle(), after = s2.game.sets.find((x) => x.id === set.id);
          if (after.done) { (tries[set.id] ??= []).push(after.tries); continue; }
          if (after.misses > before) { seen.no.push(plan); const gone = set.tags.findIndex((t) => after.on[t.id] === undefined); if (gone >= 0) { for (let i = 0; i < gone; i++) seen.fixed[set.tags[i].id] = plan[i]; seen.no.push(plan.map((q, i) => (i === gone ? q : null))); } }
        }
        await b.close(); vsay(`run ${r + 1}`, JSON.stringify(tries));
      }
      say(`${id}: blind guessing, ${runs} runs`); for (const [k, v] of Object.entries(tries)) say(`  ${k}: ${(v.reduce((a, x) => a + x, 0) / v.length).toFixed(1)} tries on average (${Math.min(...v)} to ${Math.max(...v)}, ${v.length} solved)`);
      result.random = tries;
    } else if (o.wild) {
      const b = await session(id, { fresh: true }), sec = o.wild === true ? 60 : Number(o.wild); let seed = Number(o.seed ?? 1); const R = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000);
      for (let t = 0; t < sec;) { const r = R(), x = R() * W, y = R() * H; if (r < 0.6) await b.tap(x, y); else if (r < 0.7) await b.page.keyboard.press(['h', 'b', 'Escape', 'e', 'Space'][Math.floor(R() * 5)]); else if (r < 0.85) { const k = ['w', 'a', 's', 'd'][Math.floor(R() * 4)]; await b.page.keyboard.down(k); await b.step(0.6); await b.page.keyboard.up(k); t += 0.6; } else { const items = (await b.st()).items.filter((i) => i.active && i.onScreen); if (items.length) { const i = items[Math.floor(R() * items.length)]; await b.tap(i.x, i.y); } } const btn = R() < 0.3 ? b.page.locator('[data-k]:visible') : null, n = btn ? await btn.count() : 0; if (n) await btn.nth(Math.floor(R() * n)).click({ timeout: 300 }).catch(() => {}); await b.step(0.5); t += 0.5; if (errors(b).length) break; }
      for (let k = 0; k < 4 && (k === 0 || (await b.st()).locked.includes('ui')); k++) { await b.page.keyboard.press('Escape'); await b.step(1); } // out of whatever page is open
      const s = await b.st(); say(`${id}: ${sec} s of nonsense, ${b.clicks} clicks, ${errors(b).length} errors, scene ${s.scene}, locks [${s.locked}]`); for (const e of errors(b).slice(0, 5)) say('  ' + e); if (errors(b).length) code = 1; await b.settle(60); await b.close();
    } else if (o['help-only']) {
      const b = await session(id, { fresh: true }); let n = 0;
      for (; n < 120; n++) { const s = await b.st(); const leaf = s.items.find((i) => i.active && i.id.startsWith('leaf:')); if (leaf && n % 4 === 0) { await b.click(leaf.id); await b.settle(); continue; } if (!s.game.puzzle) break; await b.do('help'); await b.step(6); }
      const s = await b.st(); say(`${id}: only the fox, ${n} calls, left over: ${s.game.puzzle ?? 'nothing'}`); if (s.game.puzzle) code = 1; await b.close();
    } else {
      const b = await session(id); const n = await play(b, id), s = await b.st(); say(`${id}: ${n} steps, ${b.clicks} clicks, ${s.sceneTime} s of play${o.reload ? ', reloaded after every step' : ''}. OK`);
      if (o.ledger) result.ledger = await ledger(b); if (o.keep) say(JSON.stringify(s.game, null, 1)); await b.close();
    }
  }
} catch (e) { say(e instanceof Stuck ? `STUCK  ${e.message}` : e.stack); code = 1; }
if (o.json) fs.writeFileSync(o.json, JSON.stringify(result, null, 1));
process.exit(code);
