#!/usr/bin/env node
// Does her climb move? She has begun in a copy of an OLD release; a copy of a NEW one is opened in the same browser. Exactly his way: both copies come from the
// giver's page (giftcheck.mjs), lie in two folders, and between the two the browser is closed. (docs/GATE-GIFT.md §8, line 3)
//
//   node tools/oldclimb.mjs old.html new.html --out dir [--saves dir] [--only a1s3] [--play dir: the play files of the old release, git show <commit>:test/play/a2s2.txt]
//
// Four climbs: in the middle of I-3, at the end of II-2, in the garden IV-1 (it lost its colours that way until 25 December: look at the pictures), before the last evening. For each: the old copy plays on from a save and writes its own; then the new copy
// asks on its cover, she clicks "Go on from …", and place, spot, bag, signs, words, colours, sets and every flag must be the same. The old drawer must not change.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { args, boot } from './chrome.mjs';
import { root } from './build.mjs';

const o = args(), me = fileURLToPath(import.meta.url), out = path.resolve(String(o.out ?? '/tmp/oldclimb')), saves = path.resolve(String(o.saves ?? path.join(root, 'test/saves-whole'))), files = { old: path.resolve(o._[0]), new: path.resolve(o._[1]) };
if (!process.env.KOTONOHA_SLOT) { const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } }); process.exit(r.status ?? 1); }
const { driver, stepsOf } = await import('./bot.mjs');
let bad = 0; const ok = (yes, what) => { if (!yes) bad++; console.log(`${yes ? 'ok  ' : 'FAIL'}  ${what}`); return yes; }, id = (f) => String(JSON.parse(/<script id="gift" type="application\/json">([\s\S]*?)<\/script>/.exec(fs.readFileSync(f, 'utf8'))[1]).id).slice(0, 24);
for (const k of ['old', 'new']) {
  const dir = path.join(out, k); fs.mkdirSync(dir, { recursive: true }); console.log(`${k}: ${files[k]}  sha256 ${createHash('sha256').update(fs.readFileSync(files[k])).digest('hex')}`);
  if (!(o.again && fs.existsSync(path.join(dir, 'Kotonoha.html')))) { const g = spawnSync(process.execPath, [path.join(root, 'tools/giftcheck.mjs'), files[k], '--out', dir], { encoding: 'utf8', maxBuffer: 1 << 28, env: process.env }); fs.writeFileSync(path.join(dir, 'giftcheck.log'), g.stdout + g.stderr); ok(fs.existsSync(path.join(dir, 'Kotonoha.html')), `${k}: her copy from the giver's page (${path.join(dir, 'giftcheck.log')})`); }
}
const copy = { old: path.join(out, 'old/Kotonoha.html'), new: path.join(out, 'new/Kotonoha.html') }, drawer = { old: `kotonoha.her.${id(copy.old)}`, new: `kotonoha.her.${id(copy.new)}` };
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
/** The browser of her computer: closed and opened again, it has the same cupboard. */
async function at(profile, file, hash = 'manual&cut&cover') {
  const c = await chromium.launchPersistentContext(profile, { headless: true, viewport: { width: 1280, height: 720 }, offline: true, args: ['--disable-extensions', '--no-first-run'] }), page = await c.newPage(); page.setDefaultTimeout(600000); page.setDefaultNavigationTimeout(600000); /* (a dozen others at work) */ page.problems = []; page.on('console', (m) => { if (m.type() === 'error') page.problems.push(m.text()); }); page.on('pageerror', (e) => page.problems.push(e.message));
  await page.goto(`${pathToFileURL(file).href}#${hash}`); await boot(page, 900000); return { page, close: () => c.close() };
}
const drawn = async (page, name) => { await page.evaluate(() => { window.__k.app.frame(0, true); }); await page.waitForTimeout(400); for (let i = 0; ; i++) { try { await page.screenshot({ path: path.join(out, `${name}.png`), timeout: 120000 }); return; } catch (e) { if (i > 3) throw e; } } }; // (a busy machine needs its time)
const sorted = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x), same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
/** Everything of a is in b. New fields may come (the new copy knows more), and the clock of the diary goes on. */
const within = (a, b, path = '') => (/^diary(\.p\.[^.]*)?\.s$/.test(path) ? b >= a - 1e-6 : a && typeof a === 'object' && !Array.isArray(a) ? !!b && typeof b === 'object' && Object.keys(a).every((k) => within(a[k], b[k], path ? `${path}.${k}` : k)) : same(a, b));
const CLIMBS = [['a1s3', 'in I-3', 16], ['a2s2', 'at the end of II-2', -3], ['a4s1', 'in IV-1, two seasons hung', 11], ['a4s4', 'before IV-4', 0]].filter(([p]) => !o.only || o.only === p);
for (const [place, what, until] of CLIMBS) for (let turn = 1; turn <= 3; turn++) {
  const was_ = bad;
  const profile = fs.mkdtempSync(path.join(out, `profile-${place}-`)); let s = null; // the cupboard of her browser
  try {
    s = await at(profile, copy.old); let b = driver(s); const save = Object.values(JSON.parse(fs.readFileSync(path.join(saves, `${place}.json`), 'utf8')))[0];
    await s.page.evaluate(([k, v]) => { localStorage.setItem(k, v); window.__k.store.open(); }, [drawer.old, save]); await b.reopen(); await b.enter();
    const list = !until ? [] : o.play ? fs.readFileSync(path.join(String(o.play), `${place}.txt`), 'utf8').split('\n').map((l) => l.replace(/\s+#.*$|^#.*$/, '').trim()).filter(Boolean) : stepsOf(place), rest = () => (place === 'a4s4' ? b.step(8) : b.settle(120)), n = until < 0 ? list.length + until : until; await rest(); for (const l of list.slice(0, n)) await b.do(l); await rest(); await b.call('save'); await drawn(s.page, `${place}-1-old`);
    const A = await b.st(), was = (await b.saved()).find(([k]) => k === drawer.old)[1], SA = JSON.parse(was); await s.close();
    s = await at(profile, copy.new); b = driver(s); await b.step(4, true); await s.page.waitForTimeout(1500); await b.step(1, true); await drawn(s.page, `${place}-2-asks`);
    const said = await s.page.evaluate(() => document.querySelector('.cover-menu')?.innerText.replace(/\s*\n+\s*/g, ' | ')), before = (await b.saved()).find(([k]) => k === drawer.new)?.[1] ?? null;
    ok(/before/.test(said ?? ''), `${what}: the new cover says: ${said}`); ok(!before || !JSON.parse(before).sec.here?.been?.some((x) => x !== 'prologue'), 'nothing has been taken over by itself');
    await b.dom('option:climb'); for (let t = 0; t < 60 && (await b.st()).scene !== A.scene; t++) await b.step(0.5); await rest(); await drawn(s.page, `${place}-3-new`);
    const Z = await b.st(); await b.call('save'); const now = await b.saved(), SZ = JSON.parse(now.find(([k]) => k === drawer.new)[1]);
    ok(Z.scene === A.scene, `the place: ${A.scene} -> ${Z.scene}`); const d = Math.hypot(A.player.at[0] - Z.player.at[0], A.player.at[2] - Z.player.at[2]); ok(d < 1.5, `she stands ${d.toFixed(2)} m from where she stood`);
    ok(same([...(A.game?.bag ?? [])].sort(), [...(Z.game?.bag ?? [])].sort()), `the bag: ${(Z.game?.bag ?? []).join(' ')}`); ok([...(A.game?.known ?? '')].every((c) => Z.game.known.includes(c)), `the signs: ${Z.game?.known}`);
    const grey = Object.keys(A.words).filter((w) => A.words[w] && !Z.words[w]); ok(!grey.length, `the colours of ${Object.values(A.words).filter(Boolean).length} words${grey.length ? `, lost: ${grey}` : ''}`);
    const lost = Object.keys(SA.flags).filter((f) => !same(SA.flags[f], SZ.flags[f])), secs = Object.keys(SA.sec).filter((k) => !['here', 'engine', 'mountain'].includes(k) && !within({ [k]: SA.sec[k] }, { [k]: SZ.sec[k] }));
    ok(!lost.length, `${Object.keys(SA.flags).length} flags${lost.length ? `, changed: ${lost.map((f) => `${f} ${JSON.stringify(SA.flags[f])} -> ${JSON.stringify(SZ.flags[f])}`).join(', ')}` : ', all the same'}`);
    ok(!secs.length, `${Object.keys(SA.sec).length} drawers of the save${secs.length ? `, changed: ${secs.map((k) => `${k} ${JSON.stringify(SA.sec[k]).slice(0, 160)} -> ${JSON.stringify(SZ.sec[k]).slice(0, 160)}`).join(' // ')}` : ', nothing missing or changed'}`);
    ok(now.find(([k]) => k === drawer.old)[1] === was, 'the old copy still has its climb, letter by letter');
    await b.reopen(); await b.step(3, true); await drawn(s.page, `${place}-4-again`); ok((await b.st()).scene === A.scene, 'and the next time the new copy just goes on'); ok(!s.page.problems.length, `${s.page.problems.length} console errors ${s.page.problems[0] ?? ''}`); await s.close();
    break;
  } catch (e) {
    await s?.close().catch(() => {});
    if (turn < 3 && /crashed|closed|Timeout/i.test(e.message)) { bad = was_; console.log(`      ${what}: the browser was killed or starved (${e.message.split('\n')[0]}), once more from the beginning`); continue; } // the machine, not the game: memory
    ok(false, `${what}: ${e.stack?.split('\n').slice(0, 2).join(' ')}`); break;
  }
}
console.log(bad ? `NOT RIGHT: ${bad}` : `her climb moves. Pictures: ${out}`); process.exit(bad ? 1 : 0);
