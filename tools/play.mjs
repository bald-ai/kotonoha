#!/usr/bin/env node
// Play the real game one step at a time and see nothing but pictures. For playtesters: people (or agents) who judge what is on the screen.
//
//   node tools/play.mjs start --name anna [--blind [--true-sounds]] [--scene a1s1] [--size 1280x720] [--touch] [--file game.html] [--go-on]
//
//   node tools/play.mjs click 640 400              press there. Then you watch until things are calm again (at most 8 seconds)
//   node tools/play.mjs click 640 400 3            the same, but watch exactly 3 seconds
//   node tools/play.mjs wait 5                     watch for 5 seconds
//   node tools/play.mjs hover 300 200              put the pointer there and look
//   node tools/play.mjs drag 200 600 640 300       press, move, let go
//   node tools/play.mjs draw 200 200 260 210 330 215     a brush stroke through these points
//   node tools/play.mjs hold 640 400 2             keep the button down for 2 seconds
//   node tools/play.mjs key h          key w 1.5   press a key, or hold it for 1.5 seconds (Escape, Enter, Space, ArrowLeft …)
//   node tools/play.mjs type "a tree?"             write into a field
//   node tools/play.mjs zoom 500 300 200 120       lean closer: this part of the picture, enlarged. No time passes
//   node tools/play.mjs shot                       the picture again. No time passes
//   node tools/play.mjs note "I think it means …"  what you think, feel, expect. Goes into the log with the time
//   node tools/play.mjs reload                     close the page and open it again
//   node tools/play.mjs stop                       the end. Prints how long you have played
//
// Every command prints the path of a picture (and of a film strip when more than a moment has passed): open it with the Read tool. The clock of the
// game only runs while you do something, so take your time. With several sessions at once add --name to every command.
//
// --blind swaps the shapes of the signs AND every Japanese sound in Latin letters (te-ga-mi is three other syllables, always the same). --true-sounds leaves
// the sounds alone: needed from Act III on, where coffee has to sound like coffee.
//
// For the test lead: the log is docs/playtests/<name>.log, pictures and the hidden trace (scene, puzzles, tries) are in /home/claude/playtests/<name>/.
//   node tools/play.mjs report <name>              times per place and puzzle, from the trace
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blindfold, forPage, sounds } from './blindsound.mjs';
import { args, open } from './chrome.mjs';

const me = fileURLToPath(import.meta.url), tree = path.resolve(path.dirname(me), '..');
const HOME = process.env.KOTONOHA_PLAYTESTS ?? '/home/claude/playtests', RELEASES = '/home/claude/releases';
const LOGS = fs.existsSync('/home/claude/wt/release/docs') ? '/home/claude/wt/release/docs/playtests' : path.join(HOME, 'logs');
const sockOf = (n) => `/tmp/kotonoha.play.${n}.sock`, two = (n) => String(Math.floor(n)).padStart(2, '0');
const clock = (s) => `${two(s / 60)}:${two(s % 60)}`;
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

// ───────────────────────────────────────────────────────────────── the command line
const argv = process.argv.slice(2);
if (argv[0] === '__daemon') await daemon(JSON.parse(argv[1]));
else await client();

async function client() {
  const flags = args(argv.filter((a) => !/^-\d/.test(a))), cmd = argv[0], rest = [];
  for (let i = 1; i < argv.length; i++) { if (argv[i].startsWith('--')) { if (!['--blind', '--touch', '--go-on', '--sound', '--true-sounds'].includes(argv[i])) i++; continue; } rest.push(argv[i]); }
  if (!cmd || cmd === 'help' || cmd === '--help') { console.log(fs.readFileSync(me, 'utf8').split('\n').slice(1, 24).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return; }
  const alive = fs.readdirSync('/tmp').map((f) => /^kotonoha\.play\.(.+)\.sock$/.exec(f)?.[1]).filter(Boolean);
  if (cmd === 'report') { report(rest[0]); return; }
  if (cmd === 'start') {
    const name = String(flags.name ?? 'player').replace(/[^\w-]/g, '_');
    if (alive.includes(name) && (await ask(name, { cmd: 'ping' }).catch(() => null))) fail(`"${name}" is already playing. Take another --name, or stop that one first.`);
    fs.rmSync(sockOf(name), { force: true });
    const dir = path.join(HOME, name); fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(LOGS, { recursive: true });
    const file = path.resolve(String(flags.file ?? newest() ?? path.join(tree, 'dist/index.html')));
    if (!fs.existsSync(file)) fail(`${file} does not exist`);
    const o = { name, dir, file, blind: !!flags.blind, deaf: !!flags.blind && !flags['true-sounds'], scene: flags.scene ?? null, size: String(flags.size ?? '1280x720'), touch: !!flags.touch, goOn: !!flags['go-on'], sound: !!flags.sound };
    const out = fs.openSync(path.join(dir, '.daemon.txt'), 'w');
    spawn('nice', ['-n', '4', process.execPath, me, '__daemon', JSON.stringify(o)], { detached: true, stdio: ['ignore', out, out] }).unref();
    for (let i = 0; i < 1500 && !fs.existsSync(sockOf(name)); i++) { await sleep(100); if (i % 10 === 9 && /Error|failed/.test(fs.readFileSync(path.join(dir, '.daemon.txt'), 'utf8'))) break; }
    if (!fs.existsSync(sockOf(name))) fail(`the game did not start:\n${fs.readFileSync(path.join(dir, '.daemon.txt'), 'utf8').slice(0, 1500)}`);
    const r = await ask(name, { cmd: 'start' });
    console.log(`The game is open, ${o.size.replace('x', ' by ')} pixels${o.touch ? ', and you play with a finger' : ''}. Your name here is "${name}".`); show(r);
    return;
  }
  const name = flags.name ?? (alive.length === 1 ? alive[0] : null);
  if (!name) fail(alive.length ? `Who are you? Add --name (${alive.join(', ')})` : 'Nobody is playing. Begin with: node tools/play.mjs start --name <you>');
  if (!alive.includes(String(name))) fail(`"${name}" is not playing. ${alive.length ? `Playing now: ${alive.join(', ')}` : ''}`);
  const text = cmd === 'note' || cmd === 'type' ? rest.join(' ') : '';
  if (cmd === 'note' && !text) fail('note "what you think"');
  show(await ask(String(name), { cmd, a: rest.map((x) => (Number.isNaN(Number(x)) ? x : Number(x))), text }));
}
function show(r) {
  if (r.error) fail(r.error);
  if (r.said) console.log(r.said);
  if (r.film) console.log(`film of the last ${r.watched.toFixed(1)} seconds: ${r.film}`);
  if (r.picture) console.log(`picture: ${r.picture}`);
  if (r.clock !== undefined) console.log(`you have played ${clock(r.clock)} (minutes:seconds)`);
}
function fail(t) { console.error(t); process.exit(1); }
const newest = () => { try { return fs.readdirSync(RELEASES).filter((f) => f.endsWith('.html')).map((f) => path.join(RELEASES, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]; } catch { return undefined; } };
function ask(name, msg) {
  return new Promise((done, no) => {
    const c = net.connect(sockOf(name)); let buf = '';
    c.on('connect', () => c.write(`${JSON.stringify(msg)}\n`)); c.on('data', (d) => { buf += d; }); c.on('end', () => { try { done(JSON.parse(buf)); } catch { no(new Error('the game has gone away')); } }); c.on('error', no);
  });
}

// ───────────────────────────────────────────────────────────────── the game, alive between two commands

/** Lives in the page: turns the clock by hand, the animations of the page included, so that nothing moves (and nothing costs anything) in between. */
function inPage(sound) {
  if (!sound) { delete globalThis.AudioContext; delete globalThis.webkitAudioContext; }
  const chan = new MessageChannel(), ours = new WeakSet(); let go = null; chan.port1.onmessage = () => { const f = go; go = null; f?.(); };
  const macro = () => new Promise((r) => { go = r; chan.port2.postMessage(0); });
  const css = (ms) => {
    for (const a of document.getAnimations()) {
      if (a.playState === 'finished' || a.playState === 'idle' || (a.playState === 'paused' && !ours.has(a))) continue;
      if (!ours.has(a)) { ours.add(a); a.pause(); }
      const end = Number(a.effect?.getComputedTiming().endTime ?? 0), t = (Number(a.currentTime) || 0) + ms;
      if (t >= end) { try { a.finish(); } catch { /* endless */ } } else a.currentTime = t;
    }
  };
  globalThis.__hand = {
    /** Game time moves on by `sec`. Building a new place behind the closed ink costs real time, not game time. */
    async run(sec) {
      const app = globalThis.__k.app, n = Math.max(1, Math.round(sec * 30)); let wait = 0;
      for (let i = 0; i < n;) {
        const loading = app.cover >= 1 && app.busy && wait < 3000;
        if (loading) { wait++; app.frame(wait > 1500 ? 1 / 30 : 0, false); await new Promise((r) => { setTimeout(r, 2); }); continue; }
        app.frame(1 / 30, false); i++; if (i % 3 === 0) css(100); await macro();
      }
      css(0); return app.time;
    },
    draw(fine) { const a = globalThis.__k.app; css(0); a.pipe.setScale(fine ? 1 : 0.5); a.draw(); },
    calm() {
      const s = globalThis.__k.state(), g = s.game ?? {};
      return !(s.player.walking || s.using || s.busy || s.cover > 0 || s.locked.some((x) => x !== 'ui' && x !== 'title') || g.flying > 0 || (g.sets ?? []).some((x) => x.busy) || (g.rings ?? []).some((x) => x.busy && !x.usable));
    },
    trace() {
      const s = globalThis.__k.state(), g = s.game ?? {}, k = globalThis.__k.game;
      return { scene: s.scene, sceneTime: s.sceneTime, words: s.words, puzzle: g.puzzle ?? null, sets: (g.sets ?? []).map((x) => ({ id: x.id, done: x.done, misses: x.misses, on: x.on })), known: g.known, bag: g.bag, hint: g.hintStep, lock: s.locked, at: s.player.at, rows: (k?.diary?.rows?.() ?? []).map((r) => ({ id: r.id, sec: r.seconds, hints: r.hints, tries: r.tries, solved: r.solved })) };
    },
  };
}
/** Two short actions at a time on this machine, next to the two slots of the builders. */
async function turn() {
  for (;;) {
    for (const i of [1, 2]) {
      const f = `/tmp/kotonoha.play.slot.${i}`;
      try { const h = fs.openSync(f, 'wx'); fs.writeSync(h, String(process.pid)); fs.closeSync(h); return () => fs.rmSync(f, { force: true }); } catch { try { process.kill(Number(fs.readFileSync(f, 'utf8')), 0); } catch (e) { if (e.code === 'ESRCH' || Date.now() - (fs.statSync(f, { throwIfNoEntry: false })?.mtimeMs ?? Date.now()) > 90000) fs.rmSync(f, { force: true }); } }
    }
    await sleep(120 + Math.random() * 120);
  }
}

async function daemon(o) {
  const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp');
  const [W, H] = o.size.split('x').map(Number), saveFile = path.join(o.dir, '.save.json'), logFile = path.join(LOGS, `${o.name}.log`), traceFile = path.join(o.dir, '.trace.jsonl');
  let shots = o.goOn ? fs.readdirSync(o.dir).reduce((m, f) => Math.max(m, Number(/^(\d+)/.exec(f)?.[1] ?? 0)), 0) : 0, last = '', played = 0, steps = 0, reported = 0, said = false;
  if (!o.goOn) for (const f of fs.readdirSync(o.dir)) if (/^\d+.*\.(png|jpg)$|^\.save|^\.trace/.test(f)) fs.rmSync(path.join(o.dir, f));
  const day = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Prague' });
  const log = (line) => fs.appendFileSync(logFile, `${line}\n`);
  const s = await open({ file: o.file, w: W, h: H, manual: true, touch: o.touch, hash: [o.scene ? `scene=${o.scene}` : 'cover', o.blind ? 'blind=7' : ''].filter(Boolean).join('&') });
  const { page, ctx } = s;
  // Before anything of the game runs: the hand that turns the clock, and what was saved last time. (The first page is opened twice, that is cheap.)
  await page.addInitScript(inPage, o.sound);
  // Blindfold, second half: every Japanese sound in Latin letters is another one (tools/blindsound.mjs). What the tester types goes the same way back.
  if (o.deaf) { await page.addInitScript(blindfold, await forPage(tree)); await page.addInitScript(() => { globalThis.__listen = true; }); if (!o.goOn) fs.rmSync(path.join(o.dir, '.heard.jsonl'), { force: true }); }
  /** Every text she has had on the screen, as it was and as she saw it: the proof that the blindfold held (tools/blindcheck.mjs --from). */
  const heard = async () => { if (!o.deaf) return; const l = await page.evaluate(() => globalThis.__heard?.splice(0) ?? []).catch(() => []); if (l.length) fs.appendFileSync(path.join(o.dir, '.heard.jsonl'), l.map(([from, to, kind, box]) => `${JSON.stringify({ from, to, kind, box, where: `step ${steps}` })}\n`).join('')); };
  const keep = async () => { try { fs.writeFileSync(saveFile, await page.evaluate(() => { globalThis.__k?.store.save(); return JSON.stringify({ ...localStorage }); })); } catch { /* no page */ } };
  await page.waitForFunction(() => window.__k, null, { timeout: 120000 }).catch(() => {}); // on a slow machine the game was not there yet, and its empty save won
  await page.evaluate((x) => { localStorage.clear(); if (x) for (const [k, v] of Object.entries(JSON.parse(x))) localStorage.setItem(k, v); globalThis.__k?.store.open(); }, o.goOn && fs.existsSync(saveFile) ? fs.readFileSync(saveFile, 'utf8') : null); // (this first page saves once more when it is left: it must know the climb, too, or it wipes it out)
  page.problems.length = 0;
  const run = (sec) => page.evaluate((x) => globalThis.__hand.run(x), sec), calm = () => page.evaluate(() => globalThis.__hand.calm());
  const wake = async () => {
    await page.reload(); await page.waitForFunction(() => window.__k, null, { timeout: 90000 });
    // Until the first picture stands: real time for loading, hardly any game time.
    const t0 = Date.now();
    for (;;) { await run(0.1); const r = await page.evaluate(() => { const a = globalThis.__k.app; return a.ctx && !a.busy && a.cover === 0; }); if (r) break; if (Date.now() - t0 > 120000) throw new Error('the game did not start'); }
  };
  await wake();
  const cdp = o.touch ? await ctx.newCDPSession(page) : null;
  const picture = async (tag = '') => { const f = path.join(o.dir, `${String(++shots).padStart(3, '0')}${tag}.png`); await page.evaluate(() => globalThis.__hand.draw(true)); await page.screenshot({ path: f }); last = f; return f; };
  /** Look on for a while. Without `exact`: until everything is calm. */
  const watch = async (min, max, exact = false) => {
    const frames = [], every = max > 9 ? max / 8 : 1; let t = 0, quiet = 0, next = every * 0.75;
    while (t < max - 0.01) {
      const d = Math.min(0.25, max - t); await run(d); t += d;
      if (t >= next && t < max - 0.3 && frames.length < 8) { next += every; await page.evaluate(() => globalThis.__hand.draw(false)); frames.push({ t, img: await page.screenshot({ type: 'jpeg', quality: 82 }) }); }
      if (!exact) { quiet = (await calm()) ? quiet + 1 : 0; if (t >= min && quiet >= 2) break; }
    }
    played += t;
    const now = await picture(); let film;
    if (frames.length > 1) {
      const cw = 768, ch = Math.round((cw * H) / W), cols = 2, rows = Math.ceil(frames.length / cols), label = (n) => Buffer.from(`<svg width="86" height="30"><rect width="86" height="30" fill="#fff" fill-opacity=".85"/><text x="8" y="21" font-family="sans-serif" font-size="17" fill="#222">${n.toFixed(1)} s</text></svg>`);
      const tiles = await Promise.all(frames.map(async (f) => sharp(await sharp(f.img).resize(cw, ch).toBuffer()).composite([{ input: label(f.t), left: 0, top: 0 }]).png().toBuffer()));
      film = now.replace('.png', '-film.jpg');
      await sharp({ create: { width: cols * cw + 6, height: rows * ch + (rows - 1) * 6, channels: 3, background: '#777' } }).composite(tiles.map((input, i) => ({ input, left: (i % cols) * (cw + 6), top: Math.floor(i / cols) * (ch + 6) }))).jpeg({ quality: 84 }).toFile(film);
    }
    return { picture: now, film, watched: t };
  };
  const at = (x, y) => { if (typeof x !== 'number' || typeof y !== 'number' || x < 0 || y < 0 || x > W || y > H) throw new Error(`where? x from 0 to ${W}, y from 0 to ${H}`); return [x, y]; };
  const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const down = async (x, y) => { if (cdp) await finger('touchStart', x, y); else { await page.mouse.move(x, y); await run(0.1); await page.mouse.down(); } await run(0.07); };
  const move = async (x, y) => { if (cdp) await finger('touchMove', x, y); else await page.mouse.move(x, y); await run(0.034); };
  const up = async () => { if (cdp) await finger('touchEnd'); else await page.mouse.up(); await run(0.034); };
  const path2 = async (pts) => { await down(...at(pts[0], pts[1])); let [x, y] = pts; for (let i = 2; i + 1 < pts.length; i += 2) { const [x2, y2] = at(pts[i], pts[i + 1]), n = Math.max(3, Math.ceil(Math.hypot(x2 - x, y2 - y) / 24)); for (let k = 1; k <= n; k++) await move(x + ((x2 - x) * k) / n, y + ((y2 - y) * k) / n); x = x2; y = y2; } await up(); };
  const KEYS = { space: 'Space', esc: 'Escape', escape: 'Escape', enter: 'Enter', tab: 'Tab', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };

  const act = {
    ping: async () => ({ said: 'here' }),
    start: async () => { log(`\n# ${o.name} · ${day()} · ${path.basename(o.file)} · ${await page.evaluate(() => globalThis.__k.postcard().split(' |')[0])}${o.blind ? ` · blindfold${o.deaf ? ' (signs and sounds)' : ' (signs)'}` : ''}${o.touch ? ' · finger' : ''} · ${o.size}${o.scene ? ` · from ${o.scene}` : ''}${o.goOn ? ' · goes on' : ''}\n# step, minutes:seconds of play, what`); const r = await watch(2.5, 4); return r; },
    click: async (a) => { const [x, y] = at(a[0], a[1]); await down(x, y); await up(); return a[2] ? watch(a[2], a[2], true) : watch(1.6, 8); },
    dblclick: async (a) => { const [x, y] = at(a[0], a[1]); await down(x, y); await up(); await down(x, y); await up(); return watch(1.6, 8); },
    hover: async (a) => { const [x, y] = at(a[0], a[1]); if (cdp) throw new Error('a finger cannot hover'); await page.mouse.move(x, y); return watch(0.7, 0.7, true); },
    drag: async (a) => { await path2(a.slice(0, 4)); return watch(1.6, 8); },
    draw: async (a) => { if (a.length < 4) throw new Error('draw x1 y1 x2 y2 …'); await path2(a); return watch(0.6, 0.6, true); },
    hold: async (a) => { const [x, y] = at(a[0], a[1]); await down(x, y); const r = await watch(a[2] ?? 1.5, a[2] ?? 1.5, true); await up(); return r; },
    key: async (a) => { const n = String(a[0] ?? ''), k = KEYS[n.toLowerCase()] ?? n; if (!k) throw new Error('which key?'); await page.keyboard.down(k); await run(a[1] ?? 0.08); if (a[1]) played += a[1]; await page.keyboard.up(k); return watch(1, 6); },
    type: async (a, text) => { const field = await page.evaluate(() => /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '')); await page.keyboard.type(o.deaf && !field ? sounds.decode(text) : text); return watch(0.6, 0.6, true); },
    wait: async (a) => { const t = Math.max(0.2, Math.min(60, Number(a[0]) || 2)); return watch(t, t, true); },
    shot: async () => ({ picture: await picture() }),
    zoom: async (a) => { const [x, y] = at(a[0], a[1]), w = Math.max(20, Math.min(W - x, a[2] ?? 320)), h = Math.max(20, Math.min(H - y, a[3] ?? 180)), f = path.join(o.dir, `${String(++shots).padStart(3, '0')}-zoom.png`), k = Math.min(4, 1280 / w, 900 / h); await page.evaluate(() => globalThis.__hand.draw(true)); await sharp(await page.screenshot()).extract({ left: Math.round(x), top: Math.round(y), width: Math.round(w), height: Math.round(h) }).resize(Math.round(w * k), null, { kernel: 'lanczos3' }).png().toFile(f); return { picture: f }; },
    note: async () => ({ said: 'noted' }),
    reload: async () => { await keep(); await wake(); return watch(2, 4); },
    stop: async () => { said = true; await keep(); return { said: `Thank you. Your notes and the times are in ${logFile}` }; },
  };
  const server = net.createServer({ allowHalfOpen: true }, (c) => {
    let buf = '';
    c.on('error', () => {});
    c.on('data', async (d) => {
      buf += d; if (!buf.endsWith('\n')) return;
      const m = JSON.parse(buf); let r;
      if (m.cmd === 'ping') { c.end(JSON.stringify({ said: 'here' })); return; }
      const f = act[m.cmd]; if (!f) { c.end(JSON.stringify({ error: `I don't know "${m.cmd}". node tools/play.mjs help` })); return; }
      clearTimeout(idle); queue = queue.then(async () => {
        const free = await turn(), t0 = played, real = Date.now();
        try { r = await f(m.a ?? [], m.text); } catch (e) { r = { error: e.message.split('\n')[0] }; } finally { free(); }
        const what = m.cmd === 'note' ? `note  ${m.text}` : [m.cmd, ...(m.a ?? [])].join(' ');
        if (m.cmd !== 'start' && !r.error) log(`${String(++steps).padStart(4)}  ${clock(t0)}  ${what}${r.picture ? `   -> ${path.basename(r.picture)}${r.film ? ' +film' : ''}` : ''}`);
        await heard(); let tr = null; try { tr = await page.evaluate(() => globalThis.__hand.trace()); } catch { /* page gone */ }
        for (; reported < page.problems.length; reported++) log(`      !! ${page.problems[reported].split('\n')[0].slice(0, 300)}`);
        fs.appendFileSync(traceFile, `${JSON.stringify({ n: steps, real: day(), ms: Date.now() - real, t: Math.round(played * 10) / 10, cmd: m.cmd, a: m.a, text: m.text || undefined, error: r.error, picture: r.picture && path.basename(r.picture), ...tr, problems: page.problems.length })}\n`);
        if (m.cmd !== 'note' && m.cmd !== 'stop') await keep();
        c.end(JSON.stringify({ ...r, clock: played }));
        if (said) { log(`# stopped after ${clock(played)} of play, ${steps} steps, ${page.problems.length} errors · ${day()}`); server.close(); await s.close(); fs.rmSync(sockOf(o.name), { force: true }); process.exit(0); }
        nap();
      });
    });
  });
  let queue = Promise.resolve(), idle;
  // Nobody there for 25 minutes: the climb is saved, --go-on brings it back.
  const nap = () => { clearTimeout(idle); idle = setTimeout(() => { log(`# fell asleep after ${clock(played)} of play · ${day()} (start --go-on continues)`); fs.rmSync(sockOf(o.name), { force: true }); void s.close().then(() => process.exit(0)); }, 25 * 60000); };
  nap(); server.listen(sockOf(o.name));
}

// ───────────────────────────────────────────────────────────────── for the test lead
function report(name) {
  const f = path.join(HOME, name ?? '', '.trace.jsonl'); if (!name || !fs.existsSync(f)) fail(`no trace of "${name}"`);
  const rows = fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); let scene = null, from = 0; const last = rows[rows.length - 1];
  console.log(`${name}: ${rows.length} steps, ${clock(last.t)} of play, ${last.problems} errors`);
  let words = {};
  for (const r of rows) {
    if (r.scene !== scene) { if (scene) console.log(`  ${scene}  left at ${clock(r.t)}  (${clock(r.t - from)})`); scene = r.scene; from = r.t; words = {}; }
    for (const [w, on] of Object.entries(r.words ?? {})) if (on && !words[w]) { words[w] = 1; console.log(`      ${clock(r.t)}  colour: ${w}`); }
  }
  console.log(`  ${scene}  until ${clock(last.t)}  (${clock(last.t - from)})`);
  for (const r of last.rows ?? []) console.log(`  ${r.solved ? 'solved' : 'open  '}  ${r.id}  ${r.sec} s${r.tries !== null ? `  ${r.tries} tries` : ''}  ${r.hints} hints`);
}
