#!/usr/bin/env node
// THE RULES IN PLAY (docs/acts/rules.md). Plays without a browser and watches every g.show and g.met: which rule comes in which place and when, does the ghost find its leaf and its place
// when it would start, are they in the picture, and has she learned it when she goes on?
//
//   node tools/rules.mjs --all              one whole climb with every detour: is each rule new where src/game/rules.ts says that it is needed first?
//   node tools/rules.mjs a1s3 a2s1          these places, each from its own beginning (then a rule of an earlier place comes, too)
//   … --load test/saves-whole/a3s1.json --places 4    the climb goes on from this save, so many places      --json f.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread } from 'node:worker_threads';

const me = fileURLToPath(import.meta.url), here = path.dirname(me), root = path.resolve(here, '..');

// ─────────────────────────────────────────── inside the game (tools/dry.mjs calls it before the first promise runs)
export function install({ app, game, hands }) {
  const list = [], q = { x: 0, y: 0 }; let stage = game.stage;
  const watch = (st) => {
    const P = st && Object.getPrototypeOf(st); if (!P || P.watched) return; P.watched = true; const { show, met } = P;
    P.met = function (rule) { list.push({ place: this.ctx.id, rule, at: this.ctx.time, met: true, to: [], leaf: [] }); return met.call(this, rule); };
    P.show = function (rule, o = {}) {
      const had = this.ruleNow; show.call(this, rule, o); if (this.ruleNow !== rule || had === rule) return; const c = this.ctx, r = { place: c.id, rule, at: c.time, to: [], leaf: [], ghost: 0, step: '' }; list.push(r);
      const names = o.to === undefined ? [] : Array.isArray(o.to) && typeof o.to[0] !== 'number' ? o.to : [o.to], over = () => c.gone || this.ruleNow !== rule || o.until?.() === true, has = (s) => game.leaves().some((l) => l.glyph === s || l.id === s);
      const look = () => {
        r.to = names.map((x) => {
          const name = typeof x === 'string' ? x : 'a point', n = this.named(x); if (!n) return `${name} MISSING`; const p = 'pos' in n.at ? n.at.pos : Array.isArray(n.at) ? { x: n.at[0], y: n.at[1], z: n.at[2] } : n.at;
          const on = app.cam.project(p.x, p.y + (n.at.lift ?? 0), p.z, q) && q.x > 8 && q.y > 8 && q.x < app.width - 8 && q.y < app.height - 8; return `${name}${on ? '' : ' (outside of the picture)'}${n.t && !n.t.active() ? ' (asleep)' : ''}${n.item && !n.item.active ? ' (asleep)' : ''}`;
        });
        for (const k of o.keys ?? []) r.to.push(k.startsWith('leaf:') ? `${k}${has(k.slice(5)) ? '' : ' MISSING'}` : `${k}${hands.buttons().includes(k) ? '' : ' MISSING'}`);
        r.leaf = [].concat(o.leaf ?? []).map((s) => `${s}${has(s) ? '' : ' NOT IN HER HAND'}`);
      };
      void (async () => { await c.opened; await c.wait(o.after ?? 1.5); r.sentence = !over(); look(); if (!r.sentence) r.early = true; })();
    };
  };
  Object.defineProperty(game, 'stage', { configurable: true, enumerable: true, get: () => stage, set(v) { stage = v; watch(v); } }); watch(stage);
  if (!hands.show) hands.show = (s) => { if (s) { const r = list.findLast((x) => !x.met); if (r) r.ghost++; } };
  return { rules: () => list };
}

// ─────────────────────────────────────────── outside
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === me) {
  if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const { spawnSync } = await import('node:child_process'), r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
  const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { climb, play } = await import('./player.mjs'), { load } = await import('../test/_load.mjs'), { RULES } = await load('src/game/rules.ts');
  const o = args(), open = await player({ probe: me }), t0 = Date.now(), rows = [], known = {}, need = new Map(RULES.map((r) => [r.id, r.place])); let bad = 0;
  const flags = async (b) => { const s = new Map(await b.saved()).get('kotonoha.save'), f = s ? (JSON.parse(s).flags ?? {}) : {}; for (const [k, v] of Object.entries(f)) if (k.startsWith('rule.')) known[k.slice(5)] = Number(v); };
  const print = (r) => {
    const wrong = [...r.to, ...r.leaf].some((x) => /MISSING|NOT IN/.test(x)), away = r.place.split('-')[0] !== need.get(r.rule); if (wrong && !r.early) bad++;
    console.log(`${r.place.padEnd(8)} ${r.rule.padEnd(8)} ${r.at.toFixed(0).padStart(4)} s  ${r.met ? 'learned by doing' : `${r.early ? 'done before its sentence came' : 'sentence'}  ${[...r.leaf, ...r.to].join(' · ')}`}${known[r.rule] === 2 ? '' : known[r.rule] === 1 ? '   NOT LEARNED' : '   never on the page'}${away ? `   (needed first in ${need.get(r.rule)})` : ''}`);
  };
  if (o.all || o.load) {
    const b = await open(null, { fresh: false }); if (o.load) await b.load(Object.entries(JSON.parse(fs.readFileSync(path.resolve(root, String(o.load)), 'utf8'))));
    try { await climb(b, { detours: true, places: o.places }, (l) => console.log(`  ${l}`)); } catch (e) { bad++; console.log(`STUCK  ${e.message}`); } await b.call('save').catch(() => {}); await flags(b); rows.push(...(await b.probe('rules'))); await b.close();
  } else for (const id of o._) { const b = await open(id, { fresh: true }); try { await play(b, id, {}); } catch (e) { bad++; console.log(`${id}  STUCK  ${e.message.split('\n')[0]}`); } await b.call('save').catch(() => {}); await flags(b); rows.push(...(await b.probe('rules'))); await b.close(); }
  for (const r of rows) print(r);
  const came = new Set(rows.map((r) => r.rule)), missing = RULES.filter((r) => !r.basic && !came.has(r.id) && (o.all || o._.includes(r.place))); if (missing.length) console.log(`never came: ${missing.map((r) => `${r.id} (${r.place})`).join(', ')}`);
  if (o.json) fs.writeFileSync(o.json, JSON.stringify({ rows, known }, null, 1)); console.log(`${rows.length} rules, ${bad} faults (${((Date.now() - t0) / 1000).toFixed(0)} s)`); process.exit(bad || missing.length ? 1 : 0);
}
