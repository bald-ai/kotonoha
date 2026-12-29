#!/usr/bin/env node
// The rhythm of a place, in seconds of game time, without a browser: how long are her hands tied, and what happens meanwhile? (stage 6, rule G8: never longer
// than 6 s without something wonderful, never longer than 12 s at all, and from a solution to the next thing to do at most 8 s.) It plays the play files.
//
//   node tools/pace.mjs a1s3 [a1s4 …] | --all     one row per place, and every stretch of tied hands longer than 5 s with the lines of the script that made it
//   … --long 8      only stretches longer than that          --brief   only the table            --json f.json   keeps the numbers
//   … --load save.json   begins from the save with which she enters that place in a whole climb (tools/dry.mjs --all --saves dir). Alone, III-4 is played with the beginning nobody sees who comes from III-1
//   … --against f.json   a second table: before and after    --top 10  the worst stretches of everything that was measured
//
// tied      = something else than she herself has the game: a film, a ride, the time a thing needs to answer. Not: a page she has opened, the writing leaf, the title, the letter, four knocks at a door.
// ink       = the white between two places. Counted apart.
// next      = from the moment she does something to the moment when the thing of the next step can be used and her hands are free.
// walks     = how long she is on her way without anything else going on.   picture = how often the camera is sent somewhere by a script.
import fs from 'node:fs';
import path from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { isMainThread } from 'node:worker_threads';

const me = fileURLToPath(import.meta.url), here = path.dirname(me);

// ─────────────────────────────────────────── inside the game: writes down what goes on (tools/dry.mjs calls it before the first promise runs)
const FREE = new Set(['ui', 'title', 'write', 'scene']), HERS = new Set(['ui', 'title', 'write', 'letter', 'page']);
export function install({ app, game, hands }) {
  Error.stackTraceLimit = 30;
  const R = { T: 0, frames: [], calls: [], notes: [], items: new Map(), marks: [], hurry: false }, L = [];
  // Whoever ties her hands leaves his number in everything that is waited for from there on: so a film can be told from the snoring in the background.
  const who = new AsyncLocalStorage(); let tie = 0; { const p = Object.getPrototypeOf(app.input), f = p.lock; p.lock = function (name) { if (!FREE.has(name)) who.enterWith([++tie, R.T]); return f.call(this, name); }; }
  const site = (skip) => { const o = {}; Error.captureStackTrace(o, skip); return [...o.stack.matchAll(/game\.mjs:(\d+):(\d+)/g)].map((m) => `${m[1]}:${m[2]}`).join(' '); };
  const owner = (o, k) => { let p = o; while (p && !Object.prototype.hasOwnProperty.call(p, k)) p = Object.getPrototypeOf(p); return p; };
  const spy = (o, k, make) => { const p = owner(o, k), f = p[k]; p[k] = function spied(...a) { const c = make(this, a); c.t0 = R.T; c.by = who.getStore()?.[1] ?? -1; c.at = site(spied); R.calls.push(c); const r = f.apply(this, a); const end = () => { c.t1 ??= R.T; }; const q = r && typeof r.then === 'function' ? r : r?.done; if (q) q.then(end, end); else end(); return r; }; };
  const short = (x) => (typeof x === 'string' ? x : x && 'pos' in x ? `${x.pos.x.toFixed(1)},${x.pos.z.toFixed(1)}` : Array.isArray(x) ? x.map((v) => Number(v).toFixed(1)).join(',') : x ? JSON.stringify(x).slice(0, 80) : '');
  spy(app.script, 'add', (s, [d, fn, cond]) => ({ k: cond ? 'until' : fn ? 'tween' : 'wait', d, ui: s === app.script }));
  spy(app.cam, 'play', (_, [shot, s = 2]) => ({ k: 'camera', d: s, x: short(shot) }));
  spy(app.cam, 'cut', (_, [shot]) => ({ k: 'cut', d: 0, x: short(shot) }));
  spy(app.player, 'walkTo', (a, [to]) => ({ k: 'walk', d: 0, x: `${a === app.player ? 'she' : a.name} to ${short(to)}` }));
  spy(app.player, 'turnTo', (a) => ({ k: 'turn', d: 0, x: a === app.player ? 'she' : a.name }));
  spy(app.player, 'play', (a, [n]) => ({ k: 'acts', d: 0, x: `${a === app.player ? 'she' : a.name} ${n}` }));
  spy(hands, 'narrate', (_, [t]) => ({ k: 'tells', d: 0, x: t }));
  spy(hands, 'say', (_, [, l]) => ({ k: 'says', d: 0, x: `${l.who}: ${l.text}` }));
  spy(hands, 'card', (_, [c]) => ({ k: 'card', d: 0, x: c.title }));
  const note = (k, x) => R.notes.push([R.T, k, x]);
  for (const k of ['label', 'wordConfirmed', 'nudge', 'hint']) { const f = hands[k].bind(hands); hands[k] = (...a) => { const x = a[0]; if (x) note(k, typeof x === 'string' ? x : x.text ?? x.glyph ?? x.kanji ?? x.kana ?? ''); return f(...a); }; }
  const p = { x: 0, y: 0 }, last = [0, 0, 0]; let bus = null, scene = null;
  const done = new Map();
  app.late.push((dt) => {
    R.T += dt; const c = app.ctx; if (!c) return; const her = app.player.pos, cam = app.cam.cam.position;
    if (!bus) { bus = c.bus; spy(c.reveal, 'flood', (_, [ch, , o]) => ({ k: 'colour', d: o?.seconds ?? 0, x: `channel ${ch}` })); if (game.stage) for (const [k, n] of [['bring', 'leaf'], ['brush', 'writes'], ['home', 'back']]) spy(game.stage, k, (_, a) => ({ k: n, d: 0, x: a.find((x) => typeof x === 'string') ?? '' })); bus.on('word:named', (e) => note('flood', e.word)); bus.on('use:start', (e) => note('use', e.id)); bus.on('walk:click', () => note('go', '')); }
    if (c.id !== scene) { scene = c.id; R.items.clear(); done.clear(); note('scene', scene); }
    // (what is hers: a page, the brush, the letter, and scenes that listen to clicks themselves: Input.film knows. Trees that do not know it yet go by the names)
    let locks = (app.input.film === undefined ? !app.input.lockNames.some((x) => HERS.has(x)) : app.input.film) || app.input.holds('scene') ? app.input.lockNames.sort().join('+') : '';
    // the last evening is one long film in which she has something to do: it says when it waits for her
    if (/^a4s4/.test(c.id)) { const q = app.reporters; let hers = false; for (const k of ['evening', 'bend', 'home', 'letter']) { const s = q[k]?.(); if (s && (s.at || s.waiting || s.seam || s.now === 'hand')) hers = true; } if (hers) locks = locks.split('+').filter((x) => x !== 'cutscene').join('+'); }
    const seen = app.cam.project(her.x, her.y + 0.6, her.z, p) && p.x > 0 && p.y > 0 && p.x < app.width && p.y < app.height, far = Math.hypot(cam.x - last[0], cam.y - last[1], cam.z - last[2]) / Math.max(1, app.cam.dist); last[0] = cam.x; last[1] = cam.y; last[2] = cam.z;
    R.frames.push([R.T, c.id, locks, app.player.walking ? 1 : 0, seen ? 1 : 0, dt > 0 ? far / dt : 0, her.x, her.z]);
    for (const i of c.items.list) { const on = i.active, was = R.items.get(i.id); if (was !== on) { R.items.set(i.id, on); L.push([R.T, c.id, i.id, on ? 1 : 0]); } }
    const st = game.stage; if (st) { for (const s of st.sets) if (s.done && !done.get(s)) { done.set(s, 1); note('solved', s.id ?? 'set'); } for (const r of st.rings) { const n = r.made?.length ?? r.made?.size ?? 0; if (n > (done.get(r) ?? 0)) { done.set(r, n); note('solved', `ring ${r.id}`); } } }
    if (R.hurry) { const film = !!app.film; if (film && !R.pushed) { app.hurryOn?.(); R.pushed = true; } else if (!film) R.pushed = false; }
  });
  return {
    mark: (text) => { R.marks.push([R.T, text]); return R.T; },
    want: (id) => { note('want', id); return R.T; },
    hurry: (on) => { R.hurry = on; },
    take: () => { const r = { T: R.T, frames: R.frames, calls: R.calls, notes: R.notes, marks: R.marks, items: L.slice() }; return r; },
  };
}

// ─────────────────────────────────────────── the reader
const RANK = { says: 5, tells: 5, card: 5, colour: 5, leaf: 4, writes: 4, acts: 4, camera: 3, walk: 3, turn: 2, wait: 4, tween: 2, until: 1, cut: 0 };
/** Whole runs of frames that say yes to `on`; a gap of less than `gap` seconds does not end one. */
function runs(frames, on, gap = 0.12) { const l = []; let a = null, z = 0; for (const f of frames) { if (on(f)) { if (a === null) a = f[0]; z = f[0]; } else if (a !== null && f[0] - z > gap) { l.push([a, z]); a = null; } } if (a !== null) l.push([a, z]); return l; }

export function measure(rec, places, map) {
  const out = {}, where = (raw) => { const f = raw.split(' ').filter(Boolean).map(map); return f.find((x) => /^src\/scenes\//.test(x)) ?? f.find((x) => /^src\/game\//.test(x)) ?? f.find((x) => !/^test\//.test(x)) ?? f[0] ?? '?'; };
  for (const c of rec.calls) { c.t1 ??= rec.T; }
  for (const id of places) {
    const mine = (x) => x === id || (id === 'a4s4' && /^a4s4/.test(x)), F = rec.frames.filter((f) => mine(f[1])); if (!F.length) continue;
    const t0 = F[0][0], t1 = F[F.length - 1][0], tied = (f) => f[2] !== '' && f[2].split('+').some((x) => !FREE.has(x)), ink = (f) => !tied(f) && f[2].split('+').includes('scene');
    const steps = rec.marks.filter(([t]) => t >= t0 - 1 && t <= t1), N = rec.notes.filter(([t]) => t >= t0 && t <= t1 + 0.1), stepAt = (t) => { let s = ''; for (const m of steps) if (m[0] <= t + 0.02) s = m[1]; return s; };
    const calls = rec.calls.filter((c) => c.t1 >= t0 && c.t0 <= t1);
    const films = runs(F, tied).map(([a, z]) => {
      // what was waited for: backwards from the end, each time the thing that ended just then
      const way = [], held = calls.filter((c) => c.by >= a - 0.2 && c.by <= z && c.t0 >= a - 0.4 && c.t1 <= z + 0.1 && c.t1 - c.t0 > 0.05), pool = held.length ? held : calls; let t = z;
      for (let n = 0; n < 3000 && t > a + 0.1; n++) {
        let best = null, bv = -1; for (const c of pool) { if (Math.abs(c.t1 - t) > 0.075 || c.t0 > t - 0.05 || c.t0 < a - 0.4) continue; if (/_hands\.ts/.test(map((c.at.split(' ').find((x) => !/src\/core/.test(map(x)))) ?? ''))) continue; const v = (c.t1 - c.t0) + (RANK[c.k] ?? 0) * 0.02; if (v > bv) { bv = v; best = c; } }
        if (!best) { t -= 1 / 30; const w = way[way.length - 1]; if (w && w.gap) { w.s += 1 / 30; } else way.push({ gap: true, k: '…', s: 1 / 30, t }); continue; }
        way.push({ k: best.k, s: t - best.t0, x: best.x, d: best.d, at: where(best.at), t: best.t0 }); t = best.t0;
      }
      way.reverse(); const inside = N.filter(([u]) => u >= a - 0.05 && u <= z), wonders = inside.filter(([, k]) => k === 'flood' || k === 'solved' || k === 'label').map(([u, k, x]) => `${k} ${x} +${(u - a).toFixed(1)}`);
      return { place: id, from: a - t0, s: z - a, step: stepAt(a), locks: [...new Set(F.filter((f) => f[0] >= a && f[0] <= z).map((f) => f[2]))].slice(0, 3).join(' | '), way: way.filter((w) => w.s > 0.15), wonders, said: calls.filter((c) => (c.k === 'tells' || c.k === 'says' || c.k === 'card') && c.t0 >= a - 0.05 && c.t0 <= z).map((c) => `+${(c.t0 - a).toFixed(1)} ${c.k} “${String(c.x).slice(0, 60)}”`), unseen: F.filter((f) => f[0] >= a && f[0] <= z && !f[4]).length / 30 };
    });
    // from what she does to the next thing she can do
    const gaps = [], wants = rec.notes.filter(([t, k]) => k === 'want' && t >= t0 - 1 && t <= t1 + 20), last = (l, f) => { let r = null; for (const x of l) if (f(x)) r = x; return r; };
    for (let i = 0; i + 1 < wants.length; i++) {
      const did = wants[i], next = wants[i + 1]; const begun = films.find((f) => f.from + t0 >= did[0] - 0.05 && f.from + t0 < next[0] + 0.05), act = begun ? begun.from + t0 : did[0];
      const tap = N.find(([t, k, x]) => t >= next[0] - 0.05 && (k === 'use') && x === next[2])?.[0] ?? next[0];
      const on = last(rec.items, (x) => x[0] <= tap + 0.02 && x[2] === next[2] && x[3] === 1)?.[0] ?? next[0], freed = last(films, (f) => f.from + t0 + f.s <= tap + 0.05); const ready = Math.max(on, freed ? freed.from + t0 + freed.s : t0), s = Math.max(0, Math.min(tap, ready) - act);
      if (act >= t0 && act <= t1) gaps.push({ s, from: act - t0, did: stepAt(did[0]), next: next[2] });
    }
    const go = runs(F, (f) => f[3] === 1 && !tied(f) && !f[2]).map(([a, z]) => { const p = F.filter((f) => f[0] >= a && f[0] <= z); let m = 0; for (let k = 1; k < p.length; k++) m += Math.hypot(p[k][6] - p[k - 1][6], p[k][7] - p[k - 1][7]); return { s: z - a, from: a - t0, m, step: stepAt(a) }; });
    const cams = calls.filter((c) => c.k === 'camera' && c.t0 >= t0), sum = (l) => l.reduce((n, x) => n + x.s, 0), srt = gaps.map((g) => g.s).sort((a, b) => a - b);
    out[id] = { id, all: t1 - t0, tied: sum(films), ink: sum(runs(F, ink).map(([a, z]) => ({ s: z - a }))), write: sum(runs(F, (f) => f[2].split('+').includes('write') && !tied(f)).map(([a, z]) => ({ s: z - a }))), films, gaps, walks: go, cams: cams.length, unseen: F.filter((f) => !f[4] && tied(f)).length / 30, median: srt[srt.length >> 1] ?? 0 };
  }
  return out;
}
const n1 = (x) => x.toFixed(1), worst = (l) => l.reduce((a, b) => (b.s > (a?.s ?? -1) ? b : a), null);
const row = (r) => { const f = r.films, g = worst(r.gaps), w = worst(r.walks); return [r.id, n1(r.all), `${n1(r.tied)} (${Math.round((r.tied / r.all) * 100)} %)`, f.filter((x) => x.s > 6).length, f.filter((x) => x.s > 12).length, n1(worst(f)?.s ?? 0), n1(r.median), r.gaps.filter((x) => x.s > 8).length, n1(g?.s ?? 0), n1(r.walks.reduce((a, b) => a + b.s, 0)), n1(w?.s ?? 0), r.cams, n1(r.unseen)]; };
const HEAD = ['place', 'played', 'tied', '> 6 s', '> 12 s', 'longest', 'next, median', 'next > 8 s', 'next, worst', 'walks', 'longest', 'picture moved', 'she not in it'];
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const film = (f) => [`${f.place} ${n1(f.from)} s, ${n1(f.s)} s tied, after "${f.step}" [${f.locks}]${f.unseen > 0.5 ? `, ${n1(f.unseen)} s without her` : ''}${f.wonders.length ? `   * ${f.wonders.join(', ')}` : ''}`, ...f.way.map((w) => `      ${n1(w.s).padStart(5)}  ${w.k.padEnd(7)}${w.at ? `${w.at.replace('src/scenes/', '')}  ` : ''}${w.x ? `“${String(w.x).slice(0, 90)}”` : ''}${(w.k === 'wait' || w.k === 'tween') && w.d - w.s > 0.3 ? ` (of ${w.d})` : ''}`), ...(f.said.length ? [`      said: ${f.said.join('  ')}`] : [])].join('\n');

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === me) {
  if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const { spawnSync } = await import('node:child_process'), r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
  const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { play } = await import('./player.mjs'), { SourceMap } = createRequire(import.meta.url)('node:module');
  const o = args(), ALL = ['prologue', 'a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a2s1', 'a2s2', 'a2s3', 'a2s4', 'a2f', 'a3s1', 'a3s2', 'a3s3', 'a3s4', 'a4s1', 'a4s2', 'a4s3', 'a4s4', 'a1d', 'a2d', 'a3d', 'a2e', 'a3c', 'a4d'], list = o.all ? ALL : o._, res = {}, long = Number(o.long ?? 5);
  const open = await player({ probe: me }), t0 = Date.now(); let map = null;
  for (const id of list) {
    const b = await open(id === 'a4s4' ? 'a4s4' : id, { fresh: true }); map ??= (() => { const m = new SourceMap(JSON.parse(fs.readFileSync(`${b.file}.map`, 'utf8'))), memo = new Map(), dir = path.dirname(b.file); return (p) => { let r = memo.get(p); if (r === undefined && p) { const [l, c] = p.split(':').map(Number), e = m.findEntry(l - 1, c - 1); r = e.originalSource ? `${path.relative(path.resolve(here, '..'), path.resolve(dir, e.originalSource.replace(/^file:\/\//, '')))}:${e.originalLine + 1}` : '?'; memo.set(p, r); } return r ?? '?'; }; })();
    if (o.load) await b.load(Object.entries(JSON.parse(fs.readFileSync(String(o.load), 'utf8')))); // (what she has behind her changes a place: III-4 without the lamp street has another beginning)
    const run = b.do, spot = b.spot; b.do = async (l) => { await b.probe('mark', l); return run(l); }; b.spot = async (x) => { await b.probe('want', x); return spot(x); }; if (o.hurry) await b.probe('hurry', true);
    let stuck = null; try { await play(b, id, {}); } catch (e) { stuck = e.message.split('\n')[0]; }
    const rec = await b.probe('take'); await b.close(); Object.assign(res, measure(rec, [id], map)); const r = res[id]; if (stuck && r) r.stuck = stuck;
    if (!r) { console.log(`${id}: nothing was played${stuck ? ` (${stuck})` : ''}`); continue; }
    if (!o.brief) { console.log(`\n── ${id}${stuck ? `   STUCK: ${stuck}` : ''}\n${table(HEAD, [row(r)])}`); for (const f of r.films.filter((x) => x.s > long).sort((a, z) => a.from - z.from)) console.log(film(f)); for (const g of r.gaps.filter((x) => x.s > 8)) console.log(`   next: ${n1(g.s)} s from "${g.did}" (${n1(g.from)} s) to ${g.next}`); for (const w of r.walks.filter((x) => x.s > 5)) console.log(`   walk: ${n1(w.s)} s, ${n1(w.m)} m, in "${w.step}" (${n1(w.from)} s)`); }
    else console.error(`${id} ${stuck ?? 'ok'}`);
  }
  const rows = Object.values(res); console.log(`\n${table(HEAD, rows.map(row))}`);
  const all = rows.flatMap((r) => r.films).sort((a, z) => z.s - a.s); if (o.top) { console.log(`\nThe ${Number(o.top) || 10} longest stretches of all:`); for (const f of all.slice(0, Number(o.top) || 10)) console.log(film(f)); }
  if (o.against) { const old = JSON.parse(fs.readFileSync(o.against, 'utf8')); console.log(`\nbefore → after\n${table(['place', 'played', 'tied', '> 6 s', '> 12 s', 'longest', 'next > 8 s', 'next, worst', 'walks'], rows.filter((r) => old[r.id]).map((r) => { const a = row(old[r.id]), z = row(r), k = (i) => `${a[i]} → ${z[i]}`; return [r.id, k(1), k(2), k(3), k(4), k(5), k(7), k(8), k(9)]; }))}`); }
  if (o.json) fs.writeFileSync(o.json, JSON.stringify(res));
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(0);
}
