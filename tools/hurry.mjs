#!/usr/bin/env node
// A click hurries every film on, a second one goes to its end (src/core/app.ts, hurryOn). Is everything the same afterwards as if she had watched it?
//   node tools/hurry.mjs a1s3 [a1s4 …] | --all        every place three times: she watches (A), one key press in every film (B), as many as it takes to its end (C)
//   … --how one|end|clicks                            only one of them. clicks: anywhere in the picture, again and again, while a film runs (then she may stand somewhere else)
//   … --say                                           every step, and how long the films were
// After every step of the play file A and the other are compared: flags, words, sets, rings, what can be clicked, where she stands. A fault is only what is still there sixteen seconds later (a squirrel comes and goes).
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isMainThread } from 'node:worker_threads';
const me = fileURLToPath(import.meta.url), here = path.dirname(me);

/** Inside the game (tools/dry.mjs, probe): somebody without patience. He presses as soon as a film runs, in the way of a hand: between two pictures. tied: seconds on the wall clock. */
export function install({ app, at }) {
  let films = 0, was = false, tied = 0, t = 0, how = '', next = 0, seed = 7, pressed = 0; const R = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x80000000);
  const key = (k) => { for (const type of ['keydown', 'keyup']) at.fire(at.window, type, { code: k, key: ' ', repeat: false, ctrlKey: false, metaKey: false, altKey: false }); };
  const click = (x, y) => { const p = { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', button: 0 }; for (const type of ['pointermove', 'pointerdown', 'pointerup']) at.fire(at.canvas, type, p); };
  const frame = app.frame.bind(app); app.frame = (...a) => {
    const f = app.input.film; if (f && !was) { films++; next = app.wall + 0.4; } if (was) tied += app.wall - t; t = app.wall; was = f;
    if (how && f && !app.rushing && app.wall > next) { next = app.wall + (how === 'one' ? 1e9 : how === 'end' ? 0.35 : 0.2 + R() * 1.2); pressed++; if (how === 'clicks') click(R() * app.width, R() * app.height); else key('Space'); }
    return frame(...a);
  };
  return { be: (h, s) => { how = h; seed = s ?? 7; }, film: () => ({ films, tied, pressed }) };
}

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === me) {
  if (!process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) { const r = spawnSync(path.join(here, 'slot.sh'), [process.execPath, me, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } }); process.exit(r.status ?? 1); }
  const { args } = await import('./chrome.mjs'), { player } = await import('./dry.mjs'), { stepsOf, playFile, errors } = await import('./player.mjs'), { climbTable } = await import('./climb.mjs'), fs = await import('node:fs');
  const o = args(), t = climbTable(), places = (o.all ? t.with(t.detours.map((d) => d.id)) : o._).filter((id) => fs.existsSync(playFile(id))), hows = o.how ? String(o.how).split(',') : ['one', 'end'], open = await player({ probe: me }); let bad = 0, seed = Number(o.seed ?? 7);
  const NOT = /^(n\.|fox\.|see\.|heard|look|told\.|said|settings|time|goal\.)/;
  const see = async (b) => { const s = await b.st(), g = s.game ?? {}; return { scene: s.scene, flags: Object.fromEntries(Object.entries(s.flags).filter(([k]) => !NOT.test(k))), words: s.words, sets: Object.fromEntries((g.sets ?? []).map((x) => [x.id, JSON.stringify([x.done, x.hung ?? x.on ?? null])])), rings: Object.fromEntries((g.rings ?? []).map((x) => [x.id, JSON.stringify([x.value, x.made])])), items: Object.fromEntries((s.items ?? []).map((i) => [i.id, i.active])), at: s.player.at, bag: JSON.stringify(g.bag ?? null), locked: s.locked.join() }; };
  const keys = (a, b, name) => { const l = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) l.push(`${name} ${k}: ${JSON.stringify(a[k])} / ${JSON.stringify(b[k])}`); return l; };
  const differ = (a, b, how) => (a.scene !== b.scene ? [`scene ${a.scene} / ${b.scene}`] : [...keys(a.flags, b.flags, 'flag'), ...keys(a.words, b.words, 'word'), ...keys(a.sets, b.sets, 'set'), ...keys(a.rings, b.rings, 'ring'), ...keys(a.items, b.items, 'item'), ...(a.bag !== b.bag ? [`bag ${a.bag} / ${b.bag}`] : []), ...(how !== 'clicks' && Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) > 1.2 ? [`she stands at ${b.at} instead of ${a.at}`] : [])]);
  for (const id of places) for (const how of hows) {
    const t0 = Date.now(), steps = stepsOf(id), A = await open(id, { fresh: true }), B = await open(id, { fresh: true }); A.from = B.from = id; await B.probe('be', how, ++seed); let faults = 0, n = 0, seen = new Set();
    try {
      for (const [i, l] of steps.entries()) {
        const line = l.replace(/\s*&$/, ''); n++; let stuck = null;
        for (const [k, b] of [['watching', A], ['hurrying', B]]) { b.onward = /^walk/.test(line) && /^walk/.test(steps[i + 1] ?? ''); try { await b.do(line); } catch (e) { stuck = `${k}: ${e.message.split('\n')[0]}`; break; } if (errors(b).length) { stuck = `${k}: ${errors(b)[0]}`; break; } }
        if (stuck) { bad++; faults++; console.log(`FAULT  ${id} (${how}) ${n} "${line}": ${stuck.slice(0, 400)}`); break; }
        let a = await see(A), b = await see(B), d = differ(a, b, how).filter((x) => !seen.has(x)); if (d.length && !/&$/.test(l)) { for (let q = 0; q < 8 && d.length; q++) { await A.step(2); await B.step(2); a = await see(A); b = await see(B); d = differ(a, b, how).filter((x) => !seen.has(x)); } }
        if (o.say) console.log(`  ${id} ${how} ${n} ${line}   films ${JSON.stringify(await B.probe('film'))}`);
        if (d.length && !/&$/.test(l) && i < steps.length - 1) { faults++; bad++; for (const x of d) seen.add(x); console.log(`FAULT  ${id} (${how}) ${n} "${line}": ${d.slice(0, 6).join('; ').slice(0, 700)}`); }
        if (a.scene !== id && b.scene !== id) break;
      }
    } catch (e) { bad++; faults++; console.log(`FAULT  ${id} (${how}) ${n}: ${e.message.split('\n')[0]}`); }
    const fa = await A.probe('film'), fb = await B.probe('film'); await A.close(); await B.close(); console.log(`${faults ? 'FAIL' : 'ok  '}  ${id} (${how}): ${n} steps, ${fb.films} films, ${fa.tied.toFixed(0)} s when she watches, ${fb.tied.toFixed(0)} s with ${fb.pressed} presses, ${faults} faults (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  process.exit(bad ? 1 : 0);
}
