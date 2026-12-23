#!/usr/bin/env node
// The paper theatre without a browser.
//   node tools/theatre.mjs sheet [ids] [--t 0.4] [--awake] [--jaw 1] [--out f.png]     every puppet, as drawn
//   node tools/theatre.mjs strip "neko ga sakana o taberu" [--n 12] [--px 60]          film strip of a play (several plays: separate with ;)
//   node tools/theatre.mjs set 木,林,森,夜+山 [--px 34 --cols 4]                      what the picture cards unfold
//   node tools/theatre.mjs sim [--full]                                                 plays every sentence and checks it
import { createRequire } from 'node:module';
import path from 'node:path';
import { args } from './chrome.mjs';
import { load } from '../test/_load.mjs';
const sharp = createRequire('/opt/npm-tools/node_modules/')('sharp');
const o = args(), cmd = o._[0] ?? 'sheet';
const T = await load('src/game/theatre/tool.ts');
const render = async (svg, w, h, out) => { await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${svg}</svg>`)).png().toFile(out); console.log(out, `${w}x${h}`); };

if (cmd === 'sheet') {
  const ids = (o._[1] ?? T.ACTORS.join(',')).split(','), px = Number(o.px ?? 150), W = 3.1, H = 2.75, cols = Math.min(ids.length, Number(o.cols ?? 5)), rows = Math.ceil(ids.length / cols);
  let svg = '';
  ids.forEach((id, i) => {
    const c = new T.Cut(T.CAST[id]); c.show(); c.set(0, c.def.hover ?? 0, 0);
    if (o.awake) c.eye = 1; if (o.jaw) c.jaw = Number(o.jaw); if (o.joy) c.joy = 1; if (o.dir) c.dir = Number(o.dir); if (o.sleep) c.asleep = true; c.snap();
    const n = Math.round(Number(o.t ?? 0.4) * 60); for (let k = 0; k < n; k++) { if (o.walk) c.x += c.def.speed / 60; c.update(1 / 60); }
    if (o.walk) { c.x -= (c.def.speed * n) / 60; c.update(0); }
    const cx = (i % cols + 0.5) * W * px, base = (Math.floor(i / cols) + 1) * H * px - 0.2 * px;
    svg += `<rect x="${(i % cols) * W * px}" y="${Math.floor(i / cols) * H * px}" width="${W * px}" height="${H * px}" fill="${o.night ? '#22335e' : (i + Math.floor(i / cols)) & 1 ? '#f1e2bd' : '#f6eacb'}"/><line x1="${cx - 1.4 * px}" x2="${cx + 1.4 * px}" y1="${base}" y2="${base}" stroke="#a98a5c" stroke-width="2"/>`;
    svg += T.drawCuts([c], px, (x) => cx + x * px, (y) => base - y * px);
    svg += `<text x="${cx - 1.45 * px}" y="${base + 0.16 * px}" font-size="${0.13 * px}" font-family="sans-serif" fill="#7c5236">${id}</text>`;
  });
  await render(svg, Math.round(cols * W * px), Math.round(rows * H * px), path.resolve(o.out ?? 'shots/cast.png'));
}

/** Sets the row up, plays it, calls frame(t) at every step. Resolves with the seconds it took. */
async function run(tiles, { frame, dt = 1 / 30, loves = false, night = true, limit = 14, show = null } = {}) {
  const r = T.play(tiles), log = []; if (!r.ok) return { ok: false, problem: r.problem };
  const s = show ?? new T.Show({}); s.loves = loves; s.out.sfx = (n) => log.push(n); s.out.crowd = (n) => log.push('*' + n); s.out.night = () => night;
  const plan = T.planOf(r), all = [...plan.agents.map((q) => [q, 'ga']), ...plan.objects.map((q) => [q, 'o']), ...plan.mates.map((q) => [q, 'to']), ...(plan.goal?.at ? [[plan.goal.at, 'ni']] : [])];
  s.reset(); s.cast(all.map(([q, job], i) => ({ id: q.id, n: q.n, size: q.size, owner: q.owner, job, x: all.length === 1 ? 0 : -2.8 + (5.4 * i) / (all.length - 1) })), true);
  for (let k = 0; k < 12; k++) s.update(dt);
  const act = T.ACTS[plan.verb]; if (!act) throw new Error(`no rule for "${plan.verb}"`);
  let done = false, err = null; s.tags.hidden = true;
  const p = s.perform(() => act(s, plan)).then(() => { done = true; }, (e) => { err = e; done = true; });
  let t = 0; for (; !done && t < limit; t += dt) { s.update(dt); if (frame) frame(t, s); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); if ((Math.round(t / dt) & 7) === 0) await new Promise((q) => setImmediate(q)); }
  await p.catch?.(() => {}); if (err) throw err;
  return { ok: true, t, plan, r, s, done, log };
}

if (cmd === 'strip') {
  const plays = o._[1].split(';').map((x) => x.trim().split(/\s+/)), n = Number(o.n ?? 12), px = Number(o.px ?? 46), W = 10.4, H = 5.0, cols = Number(o.cols ?? 6);
  let svg = '', y0 = 0;
  for (const tiles of plays) {
    const first = await run(tiles, { loves: !!o.loves, night: !o.day }); if (!first.ok) { console.log(tiles.join(' '), first.problem); continue; }
    const at = Array.from({ length: n }, (_, i) => (first.t * (i + 0.6)) / n), shots = []; let k = 0;
    await run(tiles, { loves: !!o.loves, night: !o.day, frame: (t, s) => { if (k < n && t >= at[k]) { const cx = (k % cols + 0.5) * W * px, base = y0 + (Math.floor(k / cols) + 1) * H * px - 0.35 * px; shots.push(`<svg x="${(k % cols) * W * px}" y="${y0 + Math.floor(k / cols) * H * px}" width="${W * px - 3}" height="${H * px - 3}" viewBox="${(k % cols) * W * px} ${y0 + Math.floor(k / cols) * H * px} ${W * px - 3} ${H * px - 3}"><rect x="${(k % cols) * W * px}" y="${y0 + Math.floor(k / cols) * H * px}" width="${W * px}" height="${H * px}" fill="${o.day ? '#f3e2ba' : '#33456f'}"/><rect x="${(k % cols) * W * px}" y="${base}" width="${W * px}" height="${px}" fill="#8a5a38"/>${T.drawShow(s, px, (x) => cx + x * px, (y) => base - y * px)}<text x="${(k % cols) * W * px + 6}" y="${y0 + Math.floor(k / cols) * H * px + 14}" font-size="12" font-family="sans-serif" fill="${o.day ? '#444' : '#dde'}">${t.toFixed(1)}</text></svg>`); k++; } } });
    svg += shots.join(''); const rows = Math.ceil(n / cols); y0 += rows * H * px;
    svg += `<text x="${W * px * 0.5}" y="${y0 - 4}" font-size="13" text-anchor="middle" font-family="sans-serif" fill="#fff">${first.r.text}  ${first.r.english}  ${first.t.toFixed(1)} s</text>`;
    console.log(`${first.t.toFixed(1)} s  ${first.r.text}  ${first.r.english}  ${first.log.join(' ')}`);
  }
  await render(svg, Math.round(cols * W * px), Math.round(y0), path.resolve(o.out ?? 'shots/strip.png'));
}
if (cmd === 'set') {
  const list = (o._[1] ?? T.PICTURED.join(',')).split(','), px = Number(o.px ?? 34), W = 9.6, H = 4.6, cols = Number(o.cols ?? 4), rows = Math.ceil(list.length / cols); let svg = '';
  const SKYS = { 夜: ['#1a2a5c', '#4d669e'], 朝: ['#f0b89e', '#ffd99e'], 雨: ['#8c9fb3', '#ccd4d1'], 雪: ['#b3c7e0', '#f2f5fa'] };
  list.forEach((name, i) => {
    const cards = name.split('+'), set = new T.Scenery(undefined, () => {}), x0 = (i % cols + 0.5) * W * px, y0 = (Math.floor(i / cols) + 1) * H * px - 0.2 * px, sky = SKYS[cards.find((c) => SKYS[c])] ?? ['#9ec7db', '#fbe6b8'];
    set.show(cards, true); for (let k = 0; k < 20; k++) set.update(1 / 30);
    const cat = new T.Cut(T.CAST.neko); cat.show(); cat.set(-1.4, 0, -0.55); cat.snap(); for (let k = 0; k < 10; k++) cat.update(1 / 30); const l = [set.sky, set.land, cat];
    if (cards.includes('人') || cards.includes('休')) { set.man.show(); set.man.set(1.2, 0, -1.2); set.man.snap(); set.man.update(1 / 30); l.push(set.man); }
    svg += `<defs><linearGradient id="g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><clipPath id="c${i}"><rect x="${x0 - 4.7 * px}" y="${y0 - 4.23 * px}" width="${9.4 * px}" height="${4.28 * px}"/></clipPath></defs><rect x="${x0 - 4.7 * px}" y="${y0 - 4.23 * px}" width="${9.4 * px}" height="${4.23 * px}" fill="url(#g${i})"/><g clip-path="url(#c${i})">${T.drawCuts(l, px, (x) => x0 + x * px, (y) => y0 - y * px)}</g>`;
    svg += `<text x="${x0}" y="${y0 + 0.15 * px}" font-size="${0.3 * px}" text-anchor="middle" font-family="sans-serif" fill="#fff">${name}</text>`;
  });
  await render(svg, Math.round(cols * W * px), Math.round(rows * H * px), path.resolve(o.out ?? 'shots/set.png'));
}
export { T, run };

if (cmd === 'sim') {
  const N = T.ACTORS, V2 = ['taberu', 'miru', 'oikakeru', 'ageru', 'yomu', 'kaku'], V3 = ['noru', 'kakureru', 'hairu'], ALL = [...V2, ...V3, 'odoru', 'neru', 'iru', 'aru'];
  const full = !!o.full, some = (l, k, salt) => (full ? l : l.filter((_, i) => (i * 7 + salt * 5) % k === 0)), rows = [];
  for (const v of ALL) rows.push([v]);
  for (const v of ALL) for (const a of N) rows.push([a, 'ga', v]);
  for (const v of V2) for (const a of some(N, 3, v.length)) for (const b of some(N, 4, a.length + v.length)) rows.push([a, 'ga', b, 'o', v]);
  for (const v of V2) for (const b of some(N, 3, v.length)) rows.push([b, 'o', v]);
  for (const v of V3) for (const a of some(N, 3, v.length)) for (const b of some(N, 3, a.length + v.length)) rows.push([a, 'ga', b, 'ni', v]);
  for (const a of some(N, 4, 1)) for (const b of some(N, 4, 2)) for (const c of some(N, 5, 3)) rows.push([a, 'ga', b, 'ni', c, 'o', 'ageru']);
  for (const v of ['taberu', 'odoru', 'neru', 'miru', 'iru']) for (const a of some(N, 3, v.length)) for (const b of some(N, 4, a.length)) rows.push([a, 'to', b, 'ga', v]);
  for (const v of ['odoru', 'neru', 'kakureru', 'iru']) for (const a of some(N, 4, 1)) for (const b of some(N, 4, 3)) rows.push([a, 'ga', b, 'to', v]);
  for (const sp of ['naka', 'ue', 'shita']) for (const v of ['iru', 'aru', 'noru', 'kakureru', 'hairu']) for (const a of some(N, 4, v.length)) for (const b of some(N, 5, a.length)) rows.push([a, 'no', sp, 'ni', b, 'ga', v]);
  for (const a of some(N, 2, 1)) for (const b of some(N, 3, a.length)) rows.push([a, 'wa', b, 'ga', 'suki'], [a, 'wa', b, 'desu']);
  for (const a of N) rows.push([a, 'wa', 'ookii'], [a, 'wa', 'chiisai'], [a, 'ga', 'suki'], [a, 'desu'], ['ookii', a, 'ga', 'neko', 'o', 'taberu'], ['chiisai', a, 'ga', 'kuma', 'o', 'oikakeru'], [a, 'no', 'kasa', 'ga', 'odoru'], ['neko', 'to', a, 'o', 'taberu'], ['naka', 'ni', a, 'ga', 'hairu']);
  const uniq = [...new Map(rows.map((r) => [r.join(' '), r])).values()], t0 = Date.now(), show = new T.Show({}), stats = {}, bad = []; let n = 0, min = 99, max = 0, sum = 0;
  for (const id of N) { show.make(id); show.make(id, 1); }
  for (const r of uniq) {
    const key = r.join(' ');
    try {
      let nan = false, wild = false;
      const q = await run(r, { show, dt: 1 / 24, night: n % 2 === 0, loves: n % 5 === 0, frame: (t, s) => { for (const c of s.all) if (c.visible && c !== s.tools) { if (!(Number.isFinite(c.x) && Number.isFinite(c.y) && Number.isFinite(c.sizeNow) && Number.isFinite(c.turnNow))) nan = true; if (Math.abs(c.x) > 9.5 || c.y > 7 || c.y < -7 || c.sizeNow > 4) wild = true; } } });
      if (!q.ok) { stats[q.problem] = (stats[q.problem] ?? 0) + 1; continue; }
      n++; min = Math.min(min, q.t); max = Math.max(max, q.t); sum += q.t; stats[q.plan.verb] = Math.max(stats[q.plan.verb] ?? 0, q.t);
      if (!q.done) bad.push(`${key}: never ends`); else if (nan) bad.push(`${key}: not a number`); else if (wild) bad.push(`${key}: somebody has left the picture`); else if (q.t < 1.1 || q.t > 8.5) bad.push(`${key}: ${q.t.toFixed(1)} s`);
    } catch (e) { bad.push(`${key}: ${e.stack?.split('\n').slice(0, 2).join(' ')}`); show.cancel(); }
  }
  console.log(`${uniq.length} rows, ${n} plays, ${min.toFixed(1)} to ${max.toFixed(1)} s, ${(sum / n).toFixed(1)} on average, ${bad.length} with problems, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  console.log(Object.entries(stats).map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(1) : v}`).join(' · '));
  for (const b of bad.slice(0, Number(o.show ?? 40))) console.log('  ' + b);
  process.exitCode = bad.length ? 1 : 0;
}
