#!/usr/bin/env node
// GOLD IS WHERE IT GOES (she learns that in Act I). Is that true everywhere? No browser.
//   node tools/gold.mjs [a2s1 a3s2 …] [--all-lines] [--touch] [--size 1536x730]        (no name: every place that has a play file)
// Plays the play file of a place. Before every click and after every step it looks at every golden waiting place in the picture (the dashed outline of a missing leaf: tags, rings, hollows,
// hooks, slips, labels; the empty lights of II-1; the rings on the water of II-2; the gold in the hollow of a tag in III-C; the hole of a sign in III-2; the empty recesses of IV-2) and asks, without clicking: who gets a click on ITS MIDDLE, and who a
// leaf that is let go there?
//   NOBODY   the ground, the sky, the fox, she herself, somebody, or a thing that is asleep
//   OTHER    a place that belongs to a tag or a ring, and something else gets the click (what the next step uses is right, too: one knocks at the gate, wherever one clicks on it)
//   STEP     the step fills this place (it is gone afterwards), but it uses another thing than the one that a click there reaches
//   EDGE     its middle is right, but not everything that glows: eight points round it, just inside its outline
// It is a fault of the place, never of the player. Clicks while the game is busy (a film) do not count. The judge found the first one by hand, 28 December: II-1, the ring under the board.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isMainThread } from 'node:worker_threads';

const me = fileURLToPath(import.meta.url), here = path.dirname(me);

// ───────────────────────────────────────────────────────────────── inside the game (tools/dry.mjs, probe)

export function install({ app, game }) {
  const v = { x: 0, y: 0 }, EMPTY = 2;
  const see = (p) => app.cam.project(p.x, p.y, p.z, v) && v.x > 0 && v.y > 0 && v.x < app.cssW && v.y < app.cssH ? { x: v.x, y: v.y } : null;
  /** Who would get a click there? The order of App.press. */
  const click = (x, y) => {
    const c = app.ctx, i = c.items.pick(x, y, app.cam, app.input.touch); if (i) return i.id === 'fox' ? 'the fox' : i.id; const a = game.asleep?.answer(x, y); if (a) return `asleep: ${a.id}`; const w = app.someone(x, y); return w ? `somebody: ${w.name}` : 'the ground';
  };
  const golden = () => {
    const c = app.ctx, g = game.stage, out = [], add = (key, p, px, o = {}) => { const at = see(p); if (at) out.push({ key, x: Math.round(at.x), y: Math.round(at.y), px: Math.round(px), at: [p.x, p.y, p.z].map((k) => Math.round(k * 100) / 100), ...o }); };
    if (!c || !g || g.ctx !== c) return out;
    const per = (p) => app.cam.pixelsPerMetre(p.x, p.y, p.z), m = app.player.pos.clone();
    for (const s of g.sheets.all) { if (s.shape !== EMPTY || s.grow < 0.3) continue; g.sheets.middle(s, m); const t = g.targets.find((q) => q.sheet === s); add(`sheet ${s.index}`, m.clone(), Math.max(g.sheets.minPx, s.size * per(m)), { want: t?.id ?? null, lit: s.lit > 0.5, w: 0.30, h: 0.42 }); }
    // the empty recesses of the stones in IV-2: dashes of gold as long as the word is out (stones.tileOut: 1 = out, 1.5 = the whole stone sleeps and shows neither)
    const st = globalThis.__steles; if (c.id === 'a4s2' && st?.play) for (const [t, w] of st.play.words) { const out = st.stones.tileOut(t); if (!t.startsWith('roll') && out > 0.5 && out < 1.25) { m.copy(w.pos); add(`recess ${t}`, m.clone(), (w.def.r ?? 0.3) * 2 * per(m), { w: 0.16, h: 0.38 }); /* (the words stand upright: narrow and high) */ } }
    c.scene.traverseVisible((o) => {
      if (o.name === 'gold' && o.isInstancedMesh) { const A = o.instanceMatrix.array; o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); for (let i = 0; i < o.count; i++) { m.set(A[i * 16 + 12], A[i * 16 + 13], A[i * 16 + 14]); const k = Math.hypot(A[i * 16], A[i * 16 + 1], A[i * 16 + 2]); if (m.y < -50 || k < 0.02) continue; add(`water ${i}`, m.clone(), 2 * k * 0.185 * per(m), { w: 0.42, h: 0.25 }); } return; } // the rings on the water of II-2
      if (o.name === 'gold') { o.getWorldPosition(m); o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius * o.scale.x * per(m); add(`mesh ${Math.round(m.x * 50)},${Math.round(m.y * 50)}`, m.clone(), r * 2, { w: 0.42, h: 0.42 }); }
      if (o.name === 'lights' && o.geometry?.attributes.iLit) { const L = o.geometry.attributes.iLit.array, A = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) if (L[i * 4] === -2 && L[i * 4 + 3] > 0.3) { m.set(A[i * 16 + 12], A[i * 16 + 13], A[i * 16 + 14]); add(`light ${i}`, m.clone(), L[i * 4 + 3] * per(m), { w: 0.45, h: 0.45 }); } }
    });
    return out;
  };
  /** Two names of one thing: board:ki and board:ki:0, ring:S and ring:S:foot, an alias. */
  const things = () => game.stage?.things ?? new Map(), same = (a, b) => a === b || (!!a && !!b && (a.startsWith(`${b}:`) || b.startsWith(`${a}:`) || (things().has(a) && things().get(a) === things().get(b))));
  return {
    gold: (leaf, uses, next) => {
      const s = game.stage, free = !app.input.locked && !!app.ctx && !app.ctx.only && !app.held.size && !app.using && s?.ctx === app.ctx, held = game.held(), hand = held ?? (leaf && game.bag.has(leaf) ? leaf : null), l = free ? golden() : [];
      const px = (id) => { const i = app.ctx.items.get(id); return i && app.cam.project(i.pos.x, i.pos.y, i.pos.z, v) ? [Math.round(v.x), Math.round(v.y)] : null; };
      for (const z of l) {
        z.click = held ? null : click(z.x, z.y); if (hand) { const t = s.targetAt(z.x, z.y, hand); z.drop = t ? t.id : null; z.leaf = hand; }
        const got = z.click ?? z.drop; z.next = !!next && !!z.click && same(z.click, next); if (z.click) { z.off = []; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, x = z.x + Math.cos(a) * z.w * z.px, y = z.y + Math.sin(a) * z.h * z.px; if (x < 1 || y < 1 || x > app.cssW - 1 || y > app.cssH - 1) continue; const to = click(x, y); if (!same(to, z.click) && !same(to, z.want) && !(next && same(to, next))) z.off.push(`${Math.round(x)},${Math.round(y)} ${to}`); } }
        z.ok = z.want ? same(z.click ?? z.want, z.want) && (!hand || z.drop === undefined || z.drop === null ? !hand || !held : same(z.drop, z.want)) : undefined; z.uses = uses ? same(got, uses) || (!!z.drop && same(z.drop, uses)) : undefined; if (uses) { const q = px(uses); z.far = q ? Math.round(Math.hypot(q[0] - z.x, q[1] - z.y)) : null; }
      }
      return { free, held, l };
    },
  };
}

// ───────────────────────────────────────────────────────────────── outside

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === me) {
  if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
  const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { play, stepsOf } = await import('./player.mjs'), o = args(), size = String(o.size ?? '1536x730').split('x').map(Number);
  const places = o._.length ? o._ : ['prologue', ...['a1s1', 'a1s2', 'a1s3', 'a1s4', 'a1s5', 'a1d', 'a2s1', 'a2s2', 'a2s3', 'a2s4', 'a2f', 'a2d', 'a2e', 'a3s1', 'a3s2', 'a3s3', 'a3s4', 'a3c', 'a3d', 'a4s1', 'a4s2', 'a4s3', 'a4s4', 'a4d']];
  const open = await player({ size, touch: !!o.touch, probe: me }); let faults = 0;
  const thing = (line) => { const [verb, ...a] = line.replace(/^\? /, '').replace(/\s*&$/, '').split(/\s+/); return verb === 'use' ? { uses: a[0] } : /^(hang|put|give|drag)$/.test(verb) ? { leaf: a[0], name: a[1], verb } : {}; };
  for (const id of places) {
    try { if (!stepsOf(id).length) continue; } catch { console.log(`${id}: no play file`); continue; }
    const b = await open(id, {}), seen = new Map(), bad = new Map(), say = (kind, n, line, z, more) => { const k = `${kind}|${z.want ?? z.key}|${more}`; const w = bad.get(k); if (w) w.times++; else bad.set(k, { kind, n, line, z, more, times: 1 }); };
    let n = 0, line = '', before = null, stuck = null; const all = stepsOf(id), /** what the next step that clicks on something uses */ follows = () => { for (const l of all.slice(n)) { const t = thing(l); if (t.uses) return t.uses; if (t.name) return null; } return null; };
    const look = async (when) => {
      const t = thing(line); let uses = t.uses; if (t.name && when === 'click') uses = await b.find(t.name, t.verb === 'put' ? ['ring'] : t.verb === 'give' ? ['give'] : ['tag', 'slip', 'ring', 'give']);
      const r = await b.probe('gold', t.leaf, when === 'click' ? uses : null, when === 'click' ? uses : follows()); if (!r.free) return null;
      for (const z of r.l) {
        const got = z.click ?? z.drop, who = z.want ?? '(own)'; seen.set(`${who} -> click ${z.click ?? '·'}${z.leaf ? `, leaf ${z.drop ?? 'nobody'}` : ''}`, (seen.get(`${who} -> click ${z.click ?? '·'}${z.leaf ? `, leaf ${z.drop ?? 'nobody'}` : ''}`) ?? 0) + 1);
        if (o['all-lines']) console.log(`     ${n} ${when} ${line}: ${z.key} ${z.x},${z.y} ${z.px}px want ${z.want} click ${z.click} drop ${z.drop} (${z.leaf ?? ''}) uses ${z.uses} far ${z.far}`);
        if (z.click && /^(the |asleep|somebody)/.test(z.click)) say('NOBODY', n, line, z, `a click gets ${z.click}`); else if (z.want && z.click && z.ok === false && z.click !== z.want && !z.next) say('OTHER', n, line, z, `a click gets ${z.click}`); else if (z.off?.length) say('EDGE', n, line, z, `${z.off.length} of 8 points of its outline are somewhere else: ${[...new Set(z.off.map((q) => q.replace(/^\S+ /, '')))].join(', ')}`);
        if (z.leaf && z.want && !z.drop) say('NOBODY', n, line, z, 'a leaf that is let go there is taken by nobody'); void got;
      }
      return { l: r.l, uses, n, line };
    };
    const tap = b.tap, step = b.do; b.tap = async (x, y) => { const r = await look('click'); if (r?.uses) before = r; return tap(x, y); };
    b.do = async (l) => {
      if (!l.startsWith('?') || !line.endsWith(l)) { n++; line = l; } before = null; const r = await step(l), after = await look('after');
      if (before && after) { const gone = before.l.filter((z) => !after.l.some((y) => y.key === z.key)), near = gone.filter((z) => z.far !== null).sort((x, y) => x.far - y.far)[0]; if (near && near.uses === false && near.far < Math.max(90, near.px * 1.2)) say('STEP', n, line, near, `the step uses ${before.uses}, ${near.far} px away, a click there gets ${near.click ?? near.drop}`); }
      return r;
    };
    try { await b.settle(); await play(b, id, {}); } catch (e) { stuck = e.message.split('\n')[0]; }
    await b.close().catch(() => {}); faults += bad.size;
    console.log(`\n${id}: ${n} steps, ${seen.size} different answers of golden places, ${bad.size ? `${bad.size} FAULTS` : 'all of them are where they glow'}${stuck ? `   (stuck: ${stuck.slice(0, 200)})` : ''}`);
    for (const f of [...bad.values()].sort((x, y) => y.z.px * y.times - x.z.px * x.times)) console.log(`  ${f.kind}  ${String(f.times).padStart(3)}x  first at step ${f.n} "${f.line}": gold at ${f.z.x},${f.z.y} (${f.z.px} px, ${f.z.want ?? f.z.key}, world ${f.z.at}): ${f.more}`);
    for (const [k, c] of seen) console.log(`     ${String(c).padStart(3)}x ${k}`);
  }
  console.log(faults ? `\n${faults} faults` : '\nGold is where it goes.'); process.exit(faults ? 1 : 0);
}
