#!/usr/bin/env node
// Makes a file that may leave the house, and checks everything about it that a machine can check. The goal keeper decides (docs/GATE.md).
//
//   node tools/release.mjs partial-1               build it from this tree (clean, on main), check it, copy it to /home/claude/releases/ as the next candidate
//   node tools/release.mjs partial-1 --draft       from whatever is here now, into dist/, without copying: does it hold together?
//   node tools/release.mjs --check file.html       only the checks, for any file
//   node tools/release.mjs --evidence file.html --release partial-1      pictures of every place in both states at 1920x1080, film strip of the first
//                                                  flood, numbers of every place (docs/PERF.md and the keeper's probe), all next to the file. Takes a while
//   options: --scenes a,b   other scenes than in tools/releases.json     --detours a1d,a3d | all | none   other long ways round than there     --no-request   don't write the request form
//
// What is in a release: tools/releases.json (scenes, closing card). The full run of the bot is tools/fullrun.mjs, numbers are tools/perf.mjs.
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { args, ear, heard, open } from './chrome.mjs';
import { build, root } from './build.mjs';
import { climbTable } from './climb.mjs';

const o = args(), OUT = '/home/claude/releases', me = fileURLToPath(import.meta.url);
/** Every place of the road, in the order of src/game/climb.ts, and the detours that have a scene in this tree. */
const TABLE = climbTable(), CLIMB = TABLE.road;
/** The detours of a release: tools/releases.json "detours": a list or "all", or --detours a1d,a3d (all, none). Only what is finished belongs there: a detour that is not in the file has no sign on the road either. */
const detoursOf = (def) => { const w = o.detours === true ? 'all' : o.detours === 'none' ? [] : o.detours ? (o.detours === 'all' ? 'all' : String(o.detours).split(',')) : (def.detours ?? []); return TABLE.detours.map((d) => d.id).filter((id) => w === 'all' || w.includes(id)); };
const placesOf = (def) => (def.scenes === 'all' ? TABLE.with(detoursOf(def)) : def.scenes);
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim();
const now = () => execFileSync('date', { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } }).trim();
const day = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

// ───────────────────────────────────────────────────────────────── checks. Each returns [ok, what was seen]
/** What must not be in the file. Text is searched after the names of XML spaces are taken out. */
const BAD = [
  ['network address', /\bhttps?:\/\/(?!www\.w3\.org\/)[^\s"'`<>)\\]+/g], ['XMLHttpRequest', /XMLHttpRequest/g], ['WebSocket / EventSource / beacon', /\bnew\s+(WebSocket|EventSource)\b|sendBeacon/g],
  ['external script, style or picture', /<(?:script|img|iframe|source|video)[^>]+src\s*=\s*["']?(?!data:)[^"'\s>]+|<link[^>]+href\s*=\s*["'](?!data:)[^"']+/gi],
  ['voice', /speechSynthesis|SpeechSynthesis|SpeechRecognition/g], ['audio file', /<audio|new Audio\s*\(|data:audio|\.(?:mp3|ogg|wav|m4a)\b/gi], ['eval', /\beval\s*\(|new Function\s*\(/g], ['source map', /sourceMappingURL/g],
];
function looksInside(file) {
  const t = fs.readFileSync(file, 'utf8'), seen = [];
  for (const [name, re] of BAD) { const m = [...new Set([...t.matchAll(re)].map((x) => x[0].slice(0, 80)))]; if (m.length) seen.push(`${name}: ${m.slice(0, 5).join(' , ')}`); }
  // fetch() itself, not a method of ours that has the same name.
  for (const m of t.matchAll(/\bfetch\s*\(/g)) {
    const before = t.slice(Math.max(0, m.index - 14), m.index); if (/[\w$\])]\.$/.test(before) && !/(window|self|globalThis)\.$/.test(before)) continue;
    let d = 0, i = m.index + m[0].length - 1; do { if (t[i] === '(') d++; else if (t[i] === ')') d--; i++; } while (d && i < m.index + 400);
    if (!/^\s*\{/.test(t.slice(i, i + 4))) seen.push(`fetch: ${t.slice(m.index - 10, m.index + 40)}`);
  }
  return [!seen.length, seen.length ? seen.join(' | ') : 'no address, no request function, no voice, no audio file'];
}
const size = (file) => { const b = fs.statSync(file).size; return [b <= 8 * 1048576, `${(b / 1048576).toFixed(2)} MB (${b} bytes; target 4, limit 8)`]; };

/** Opens the title like a player: loop running, from file://, network off. Clicks Open, plays a moment, looks at the errors and at every request. */
async function opens(file) {
  const s = await open({ file, w: 960, h: 540, manual: false, hash: '' }), asked = [];
  s.page.on('request', (r) => { if (!/^(data|blob):/.test(r.url())) asked.push(r.url()); });
  await s.page.reload(); asked.shift();
  const t = await title(s.page), after = await s.page.evaluate(() => ({ scene: __k.state().scene, time: __k.app.times.slice(-1)[0] }));
  const errors = [...s.page.problems]; await s.close();
  return [!errors.length && !asked.length && t.ok, `title after ${t.ms} ms, first click works, scene ${after.scene}; ${errors.length} console errors${errors.length ? `: ${errors[0].slice(0, 200)}` : ''}; ${asked.length} requests${asked.length ? `: ${asked[0]}` : ''}`];
}
/** Saves of moments where she may well close the game (test/saves-open): opened like a person opens it, real clock. Is there a picture? (25 December: one state of IV-2 never opened again.) */
async function comesBack(file) {
  const dir = path.join(root, 'test/saves-open'), said = []; let good = true;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const s = await open({ file, w: 960, h: 540, manual: false, hash: 'cover' }), { page } = s, wait = () => page.waitForFunction(() => window.__k, null, { timeout: 60000 }); await wait();
    await page.evaluate((x) => { localStorage.clear(); for (const [k, v] of Object.entries(JSON.parse(x))) localStorage.setItem(k, v); window.__k.store.open(); }, fs.readFileSync(path.join(dir, f), 'utf8')); await page.reload(); await wait();
    const t0 = Date.now(); let there = false; while (!there && Date.now() - t0 < 40000) { await page.waitForTimeout(500); there = await page.evaluate(() => { const a = window.__k.app; return !!a.ctx && !a.busy && a.cover < 0.01; }); }
    const bad = !there || page.problems.length; if (bad) good = false; said.push(`${f.replace('.json', '')} ${there ? `${((Date.now() - t0) / 1000).toFixed(1)} s` : 'NEVER OPENS'}${page.problems.length ? ` (${page.problems[0].slice(0, 160)})` : ''}`); await s.close();
  }
  return [good, said.join(', ')];
}
async function title(page) {
  const t0 = Date.now(); await page.waitForSelector('[data-k="option:begin"]:visible', { timeout: 90000 }); const ms = Date.now() - t0;
  await page.waitForTimeout(1500); await page.click('[data-k="option:begin"]'); await page.waitForFunction(() => !document.querySelector('.cover'), null, { timeout: 30000 }); await page.waitForTimeout(2500);
  return { ok: true, ms };
}
/** The same inside <iframe sandbox="allow-scripts">, where localStorage throws. */
async function sandboxed(file) {
  const dir = fs.mkdtempSync('/tmp/kotonoha-frame-'), host = path.join(dir, 'host.html'); fs.copyFileSync(file, path.join(dir, 'game.html'));
  fs.writeFileSync(host, '<!DOCTYPE html><title>frame</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style><iframe sandbox="allow-scripts" src="game.html#scale=0.5"></iframe>');
  const s = await open({ file: host, w: 960, h: 540, manual: false, hash: '' });
  const f = await (await s.page.waitForSelector('iframe')).contentFrame(); let r;
  try {
    const throws = await f.evaluate(() => { try { void localStorage.length; return false; } catch { return true; } });
    await title(f); const st = await f.evaluate(() => ({ scene: __k.state().scene, keeps: __k.store.persistent }));
    const errors = [...s.page.problems]; r = [throws && !errors.length && st.keeps === false, `localStorage ${throws ? 'throws there' : 'WORKS, this is no test'}; the game starts (${st.scene}); ${errors.length} console errors${errors.length ? `: ${errors[0].slice(0, 200)}` : ''}`];
  } catch (e) { r = [false, e.message.split('\n')[0]]; }
  await s.close(); fs.rmSync(dir, { recursive: true, force: true }); return r;
}
/** Everything with sound taken out of the browser. */
async function silent(file) {
  const s = await open({ file, w: 960, h: 540, manual: false, hash: 'scale=0.5', init: () => { delete globalThis.AudioContext; delete globalThis.webkitAudioContext; } });
  let r; try { await title(s.page); r = [!s.page.problems.length, `starts without any sound system; ${s.page.problems.length} console errors${s.page.problems.length ? `: ${s.page.problems[0].slice(0, 200)}` : ''}`]; } catch (e) { r = [false, e.message.split('\n')[0]]; }
  await s.close(); return r;
}
/** Nothing before the first click, then music that really reaches the loudspeaker, below the ceiling. */
async function sounds(file) {
  const s = await open({ file, w: 960, h: 540, manual: false, hash: 'scale=0.5', init: ear, args: ['--autoplay-policy=user-gesture-required'] }); let r;
  try {
    await s.page.waitForSelector('[data-k="option:begin"]:visible', { timeout: 90000 }); await s.page.waitForTimeout(1500); const before = await heard(s.page);
    await title(s.page); let rms = 0, peak = 0, loud = 0; const n = 20; for (let i = 0; i < n; i++) { await s.page.waitForTimeout(1000); const h = await heard(s.page); rms = Math.max(rms, h.rms); peak = Math.max(peak, h.peak); if (h.rms > 0.004) loud++; }
    r = [!before.on && loud >= n / 2 && peak < 1 && !s.page.problems.length, `${before.on ? 'SOUND' : 'no sound'} before the first click; then ${loud} of ${n} seconds are heard, loudest second rms ${rms}, peak ${peak}; ${s.page.problems.length} errors`];
  } catch (e) { r = [false, e.message.split('\n')[0]]; }
  await s.close(); return r;
}
/** The closing card stands at the end of the last place, its postcard opens, and the way back to the cover works. */
async function ends(file, scenes, dir) {
  const s = await open({ file, w: 1280, h: 720, hash: `scene=${scenes[scenes.length - 1]}&cut&fresh` }), { page } = s, step = (sec) => page.evaluate((x) => __k.step(x, { dt: 1 / 30 }), sec);
  let r; try {
    await page.waitForFunction(() => window.__k); await page.evaluate(async () => { let d = false; __k.ready.then(() => { d = true; }); while (!d) { __k.app.frame(1 / 30, false); await new Promise((q) => setTimeout(q, 0)); } });
    await step(1); await page.evaluate(() => { void __k.game.next(); }); await step(2); await page.waitForTimeout(1300); await step(0.1);
    const text = await page.locator('.end-sheet').innerText(); if (dir) await page.screenshot({ path: path.join(dir, 'closing-card.png') });
    await page.click('[data-k="option:postcard"]'); await step(1.5); await page.waitForTimeout(900); await step(0.1); const line = await page.locator('.save-text').first().inputValue(); if (dir) await page.screenshot({ path: path.join(dir, 'postcard.png') });
    await page.keyboard.press('Escape'); await step(1); await page.waitForTimeout(700); const still = await page.locator('.end-sheet').count();
    r = [/KOTONOHA/.test(line) && still === 1 && !page.problems.length, `closing card: "${text.replace(/\s*\n\s*/g, ' / ')}"; postcard: "${line}"; ${page.problems.length} errors`];
  } catch (e) { r = [false, e.message.split('\n')[0]]; }
  await s.close(); return r;
}

/** The whole game: every scene of the tree is in the file, also those that no place list names (the letter!). */
function complete(file, scenes) {
  const dir = path.join(root, 'src/scenes'), html = fs.readFileSync(file, 'utf8'), ids = fs.readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.startsWith('_')).map((f) => f.slice(0, -3)).filter((id) => new RegExp(`\\bid: '${id}'`).test(fs.readFileSync(path.join(dir, `${id}.ts`), 'utf8')) && /^export default/m.test(fs.readFileSync(path.join(dir, `${id}.ts`), 'utf8')))
    .filter((id) => !/^a\d[a-z](-fork)?$/.test(id) || id === 'a2f' || !scenes || scenes.includes(id.replace(/-fork$/, ''))); // (a detour that is not in this release: neither it nor its fork)
  const gone = ids.filter((id) => !new RegExp(`\\bid:["'\`]${id}["'\`]`).test(html)), few = ids.length < CLIMB.length + 3;
  return [!gone.length && !few, gone.length ? `missing: ${gone.join(', ')}` : `${ids.length} of ${ids.length}, with ${ids.filter((id) => !CLIMB.includes(id)).join(', ')}`];
}
async function check(file, scenes, dir, whole = null) {
  const rows = [], add = async (name, f) => { let r; try { r = await f(); } catch (e) { r = [false, e.message.split('\n')[0]]; } rows.push([name, ...r]); console.log(`${r[0] ? 'ok  ' : 'FAIL'}  ${name}: ${r[1]}`); };
  await add('size', () => size(file)); await add('one file', () => looksInside(file)); await add('file://, no network', () => opens(file)); await add('sandboxed frame', () => sandboxed(file)); await add('no sound system', () => silent(file)); await add('sound', () => sounds(file)); await add('comes back', () => comesBack(file));
  if (scenes) await add('closing card', () => ends(file, scenes, dir));
  else await add('all scenes', () => complete(file, whole));
  return rows;
}
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

// ───────────────────────────────────────────────────────────────── main
if (o.evidence) evidence(path.resolve(String(o.evidence)), placesOf(JSON.parse(fs.readFileSync(path.join(root, 'tools/releases.json'), 'utf8'))[String(o.release ?? 'partial-1')]));
else if (o.check) {
  if (slot()) { const f = path.resolve(String(o.check)), rows = await check(f, o.scenes ? String(o.scenes).split(',') : null, null); console.log(`sha256 ${sha(f)}`); process.exit(rows.every((r) => r[1]) ? 0 : 1); }
} else {
  const name = o._[0], all = JSON.parse(fs.readFileSync(path.join(root, 'tools/releases.json'), 'utf8')), def = all[name];
  if (!def) { console.error(`which release? ${Object.keys(all).join(', ')}`); process.exit(2); }
  const scenes = o.scenes ? String(o.scenes).split(',') : placesOf(def), whole = def.scenes === 'all' && !o.scenes, draft = !!o.draft;
  if (!draft && !process.env.KOTONOHA_SLOT) {
    if (git('status', '--porcelain')) { console.error('commit first: a release is made from a clean tree'); process.exit(1); }
    if (spawnSync('git', ['-C', root, 'merge-base', '--is-ancestor', 'HEAD', 'main']).status) { console.error('this tree has commits that are not on main: land first'); process.exit(1); }
    const behind = git('rev-list', '--count', 'HEAD..main'); if (behind !== '0') console.log(`note: main is ${behind} commits ahead of this tree (git rebase main)`);
  }
  const release = { name, title: def.title, line: def.line, small: def.small.replace('{date}', day()) };
  const file = path.join(root, 'dist', `${name}.html`), made = process.env.KOTONOHA_SLOT ? { out: file } : await build({ out: file, scenes, release }); // built once, before the wait
  if (slot()) {
    const dir = path.join(OUT, name); fs.mkdirSync(dir, { recursive: true });
    const rows = await check(made.out, whole ? null : scenes, dir, scenes), ok = rows.every((r) => r[1]); // the whole game has a real ending, no closing card
    if (draft || !ok) { console.log(ok ? `draft holds together: ${made.out}` : `NOT a candidate`); process.exit(ok ? 0 : 1); }
    const n = 1 + Math.max(0, ...fs.readdirSync(OUT).map((f) => Number(new RegExp(`^kotonoha-${name}-rc(\\d+)\\.html$`).exec(f)?.[1] ?? 0))), final = path.join(OUT, `kotonoha-${name}-rc${n}.html`);
    fs.copyFileSync(made.out, final); const hash = sha(final);
    fs.appendFileSync(path.join(OUT, 'SHA256SUMS'), `${hash}  ${path.basename(final)}\n`);
    console.log(`\ncandidate ${n}: ${final}\nsha256 ${hash}\ncommit ${git('rev-parse', '--short', 'HEAD')}`);
    if (!o['no-request']) request(final, hash, def, scenes, rows, n);
    if (whole && !o['no-ending']) { // the same slot, the finished file, her copy, the letter, the last picture
      const e = spawnSync(process.execPath, [path.join(root, 'tools/ending.mjs'), final, '--out', path.join(OUT, `kotonoha-${name}-rc${n}`, 'ending')], { encoding: 'utf8' }); console.log(e.stdout.trim());
      if (e.status) { console.log(`candidate ${n} is NOT good: nobody gets to the end of it`); process.exit(1); }
    }
  }
}
/** Everything with a browser waits for its turn, once for the whole run. */
function slot() {
  if (process.env.KOTONOHA_SLOT) return true;
  const r = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_SLOT: '1' } });
  process.exit(r.status ?? 1);
}
/** What the keeper wants to see for A5 and A6. Every step waits for its own turn in the browser queue. */
function evidence(file, scenes) {
  const dir = file.replace(/\.html$/, ''), run = (...a) => { console.log(`\n$ node ${a.map((x) => path.relative(root, x).length < x.length && path.isAbsolute(x) ? path.relative(root, x) : x).join(' ')}`); return spawnSync(process.execPath, a, { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', cwd: root }); };
  fs.mkdirSync(dir, { recursive: true });
  const jobs = [...scenes.flatMap((s) => ['ink', 'colour'].map((state) => ({ scene: s, state, size: '1920x1080', t: 3, out: path.join(dir, `${s}-${state}.png`) }))), ...(scenes.includes('a1s1') ? [{ scene: 'a1s1', flood: '山', strip: 9, every: 0.45, size: '1280x720', out: path.join(dir, 'first-flood.png') }] : [])];
  if (!o['no-pictures']) { fs.writeFileSync(path.join(dir, 'pictures.json'), JSON.stringify(jobs)); console.log(run(path.join(root, 'tools/shot.mjs'), '--script', path.join(dir, 'pictures.json'), '--file', file, '--no-build').stdout); }
  if (!o['no-numbers']) {
    const r = run(path.join(root, 'tools/perf.mjs'), ...scenes, '--file', file, '--no-build', '--md', path.join(root, 'docs/PERF.md')); console.log(r.stdout); fs.writeFileSync(path.join(dir, 'perf.txt'), r.stdout);
    const probe = '/home/claude/gate/probe.mjs', lines = [];
    if (fs.existsSync(probe)) for (const s of scenes) for (const state of ['ink', 'colour']) {
      const p = spawnSync(path.join(root, 'tools/slot.sh'), [process.execPath, probe, file, '--offline', '--w', '320', '--h', '180', '--warm', '8000', '--frames', '600', '--hash', `scene=${s}&state=${state}&fresh`], { encoding: 'utf8' });
      try { const j = JSON.parse(p.stdout); lines.push(`| ${s} | ${state} | ${j.jsMs.p50} | ${j.jsMs.p95} | ${j.drawCalls.max} | ${j.triangles.max} | ${j.texUploads.max + j.bufUploads.max} | ${j.linksInSteady.max} | ${j.syncCalls.max} | ${j.sampledAllocBytesPerFrame} | ${j.errors.length + j.console.length} | ${j.networkRequests.length} |`); } catch { lines.push(`| ${s} | ${state} | probe failed: ${String(p.stderr).split('\n')[0].slice(0, 120)} |`); }
      console.log(lines[lines.length - 1]);
    }
    if (lines.length) fs.appendFileSync(path.join(root, 'docs/PERF.md'), `\n## The same file through the keeper's probe\n\`/home/claude/gate/probe.mjs FILE --offline --w 320 --h 180 --warm 8000 --frames 600 --hash scene=…&state=…&fresh\` · file ${path.basename(file)} · sha256 ${sha(file)} · ${now()}\n\n| place | state | JS median ms | JS 95% ms | draw calls | triangles | uploads | compiles | read-backs | bytes/frame | console lines | requests |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n${lines.join('\n')}\n`);
  }
  console.log(`\neverything is in ${dir}`);
}
/** docs/GATE.md §6, with everything filled in that a machine knows. The rest is marked with ▢. */
function request(file, hash, def, scenes, rows, n) {
  const last = git('log', '-1', '--format=%h %ad', '--date=iso'), prev = path.join(OUT, `${path.basename(file).replace(/-rc\d+\.html$/, '')}-rc${n - 1}.commit`);
  fs.writeFileSync(file.replace(/\.html$/, '.commit'), git('rev-parse', 'HEAD'));
  const since = fs.existsSync(prev) ? git('log', '--oneline', `${fs.readFileSync(prev, 'utf8').trim()}..HEAD`) : 'first request';
  const f = path.join(OUT, path.basename(file).replace('.html', '.request.md'));
  fs.writeFileSync(f, `REQUEST: ${def.kind}        date: ${now()}
file: ${file}     size: ${(fs.statSync(file).size / 1048576).toFixed(2)} MB        sha256: ${hash}        commit: ${last}

message to the user (exact text):
▢ (the lead; draft: docs/releases/${path.basename(file).replace(/^kotonoha-|-rc\d+\.html$/g, '')}.message.md)

scope ledger (§4):
in: ${scenes.join(', ')}
missing: ${CLIMB.filter((p) => !scenes.includes(p)).join(', ') || 'nothing'}${TABLE.detours.some((d) => !scenes.includes(d.id)) ? ` · detours in the tree that are not in the file: ${TABLE.detours.filter((d) => !scenes.includes(d.id)).map((d) => d.id).join(', ')}` : ''}
replaced: see GATE-LOG entry 2

known problems:
▢ docs/RELEASE.md

not tested:
a real graphics card (only this machine without one) · Safari, Firefox, phones · nobody has listened to the sound · nobody who cannot read Japanese has played it

evidence per item:
${rows.map((r) => `- ${r[1] ? 'ok' : 'NOT OK'} · ${r[0]}: ${r[2]}`).join('\n')}
- A3 full runs and soak: ▢ node tools/fullrun.mjs --file ${file} --runs 3 --soak 10
- A4 playtests: ▢ docs/playtests/
- A5 captures: ▢ ${path.join(OUT, path.basename(file).replace('.html', ''))}/
- A6 numbers: ▢ docs/PERF.md · closing card and postcard: ${path.join(OUT, path.basename(file).replace(/^kotonoha-|-rc\d+\.html$/g, ''))}/closing-card.png, postcard.png
- A8 strings: docs/releases/${path.basename(file).replace(/^kotonoha-|-rc\d+\.html$/g, '')}.japanese.md, reviewed in docs/REVIEW-JA.md

changed since the last request:
${since}
`);
  console.log(`request form: ${f}`);
}
