#!/usr/bin/env node
// Plays scenes without a browser: the whole game runs in Node on a stand-in page (test/_stage.mjs), with a stand-in interface (test/_hands.ts) that
// presses the same buttons and complains when a meaning is given away. No pictures, no fonts, no layout, but everything else is real: engine, paths,
// clicks on the picture, puzzles, story, saving. A scene takes seconds and nobody waits for a browser slot. Same play files as tools/bot.mjs.
//
//   node tools/dry.mjs a1s1                 plays test/play/a1s1.txt
//   node tools/dry.mjs a1s1 --reload        a fresh game from the save after every step: nothing may be lost
//   node tools/dry.mjs a1s1 --reload 38     … only from step 38 on (to look for a fault near the end)
//   node tools/dry.mjs a1s1 --help-only     only the fox: hints must lead to the end
//   node tools/dry.mjs a1s1 --hints f.json  everything the fox would name in this place, with the step at which it is first said (--all too): docs/playtests/HINTS.md
//   node tools/dry.mjs a1s1 --first hand    takes every leaf out of the bag first and then clicks the thing; --first drag: drags it there. (Play files click the thing first)
//   node tools/dry.mjs a1s1 --random 30     blind guessing: how many tries does each set of tags take?
//   node tools/dry.mjs a1s1 --wild 600      ten minutes of nonsense
//   node tools/dry.mjs --all [--reload]     the whole climb from the cover, then both ledgers. The road: at every fork she goes on (docs/EXPANSION.md)
//   node tools/dry.mjs --all --detours      … and every long way round that is in this tree
//   node tools/dry.mjs a1s1 --garbage       who makes garbage while she stands still: bytes per frame by function (GATE B8: 4096)
//   node tools/dry.mjs a1s1 --read          also prints everything that was said, shown and stamped, with the time
//   node tools/dry.mjs --all --saves dir   writes the save with which she enters every place: dir/a1s5.json. With one of them the climb can begin there, here or in a real browser:
//   node tools/bot.mjs --all --load dir/a1s5.json --places 2
//   node tools/dry.mjs --all --heap         the climb, and after every place what is still held in memory (GATE B8: at the end 1.2 times the first place at most)
//   node tools/dry.mjs --all --places 5 --leaks   after five places: who still holds the ones that are over? (tools/leaks.mjs)
//   node tools/dry.mjs --visits [a1s4 a2s1] [--load save.json]   from the mountain page to every finished place (or to these) and back: does it open calm?
//   node tools/dry.mjs --all --flames       … and she finds the fourteen lights on her way (--flames a1s1,a2s2: only these). At the window somebody comes down the mountain, with them and without them
//   node tools/dry.mjs --steps flames       a list of steps that belongs to no place (test/play/flames.txt), from an old climb or --load save.json
//   --stubs                               every detour that is not built yet is an empty place with a way on and a way back: for the forks, the map and these tools
//   --verbose  --ledger  --keep  --until n  --size 1280x720  --touch  --json file  --profile (where the time goes)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

// Memory of this machine is short: at most two dry runs at a time (a queue of its own).
// Only when it is started itself: tests and other tools import player() from here, and must not find themselves replaced.
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && !process.env.KOTONOHA_DRY && !process.env.KOTONOHA_NO_QUEUE) {
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'slot.sh'), [process.execPath, ...process.execArgv, fileURLToPath(import.meta.url), ...process.argv.slice(2)],
    { stdio: 'inherit', env: { ...process.env, KOTONOHA_DRY: '1', KOTONOHA_QUEUE: '/tmp/kotonoha.dry.queue', KOTONOHA_SLOTS: '/tmp/kotonoha.dry.slot' } });
  process.exit(r.status ?? 1);
}

const me = fileURLToPath(import.meta.url), root = path.resolve(path.dirname(me), '..');
if (isMainThread) { if (process.argv[1] && path.resolve(process.argv[1]) === me) process.exit(await main()); } else await page();

// ───────────────────────────────────────────────────────────────── one game, in a thread of its own: closing the page gives everything back

async function page() {
  const { file, hash, size: [w, h], saved, touch, draw, hear, probe } = workerData, { FakeGL, world } = await import('../test/_stage.mjs');
  if (!draw) FakeGL.prototype.linkProgram = function () { /* nobody looks at the picture: no need to read the shaders */ };
  const at = world({ hash, w, h, saved: new Map(saved) }), said = [];
  const say = (x) => (x instanceof Error ? x.stack.split('\n').slice(0, 4).join(' ') : typeof x === 'string' ? x : JSON.stringify(x));
  for (const k of ['error', 'warn']) console[k] = (...a) => { said.push((k === 'warn' ? 'warning: ' : '') + a.map(say).join(' ')); };
  process.on('unhandledRejection', (e) => said.push('uncaught: ' + say(e)));
  const born = new Set(Object.keys(globalThis));
  const more = probe ? await import(pathToFileURL(probe).href) : null, m = await import(pathToFileURL(file).href), g = m.begin(at.canvas, at.ui), { app, game, hands } = g, look = more?.install({ m, g, app, game, hands, at }) ?? null, /* (before the first promise runs) */ sounds = hear ? (await import('./audio-log.mjs')).listen(m.audio, app) : null, CODE = { h: 'KeyH', b: 'KeyB', e: 'KeyE', w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD' };
  let up = false; g.ready.then(() => { up = true; }, (e) => { up = true; said.push('start-up failed: ' + say(e)); });
  for (let t = 0; !up; t++) { app.frame(1 / 30, false); await at.settle(0); if (t > 20000) { said.push('the game did not start'); break; } }
  const point = (x, y) => ({ clientX: x, clientY: y, pointerId: 1, pointerType: touch ? 'touch' : 'mouse', button: 0 });
  const key = (type, k) => at.fire(at.window, type, { code: CODE[k] ?? k, key: k === 'Space' ? ' ' : k, repeat: false, ctrlKey: false, metaKey: false, altKey: false });
  // What a place hangs on the window by hand keeps the whole place in memory after it is over.
  const dead = (x, deep = 1) => { try { return !!x && typeof x === 'object' && ((x.gone === true && !!x.def && !!x.script) || x.ctx?.gone === true || (deep > 0 && Object.values(x).some((y) => dead(y, deep - 1)))); } catch { return false; } };
  const handles = () => { for (const k of Object.keys(globalThis)) if (!born.has(k) && dead(globalThis[k])) { born.add(k); said.push(`window.${k} still holds a place that is over: use ctx.expose('${k}', …)`); } };
  const can = {
    st: () => JSON.parse(JSON.stringify(app.state())),
    // One picture at the end of every step, for a graphics card that only checks: is anything drawn that was thrown away? (She was invisible from I-5 on once.)
    step: async (sec) => { await app.step(sec, { dt: 1 / 30, draw: false }); app.frame(0, true); handles(); },
    tap: (x, y) => { const p = point(x, y); at.fire(at.canvas, 'pointermove', p); at.fire(at.canvas, 'pointerdown', p); at.fire(at.canvas, 'pointerup', p); },
    move: (x, y) => { at.fire(at.canvas, 'pointermove', point(x, y)); }, top: (x, y) => ({ id: app.ctx.items.pick(x, y, app.cam, touch)?.id ?? (app.someone(x, y) ? 'somebody' : null), dom: null }),
    key: (k, how) => { if (how !== 'up') key('keydown', k); if (how !== 'down') key('keyup', k); },
    press: (k) => hands.press(k), buttons: () => hands.buttons(),
    drop: (leaf, x, y) => game.drop(leaf, x, y),
    down: (x, y) => at.fire(at.canvas, 'pointerdown', point(x, y)), up: (x, y) => at.fire(at.canvas, 'pointerup', point(x, y)),
    trace: async (l, pause = 0) => {
      const wait = async () => { if (pause) await app.step(pause, { dt: 1 / 30, draw: false }); };
      at.fire(at.canvas, 'pointerdown', point(l[0], l[1])); for (let i = 2; i < l.length; i += 2) { at.fire(at.canvas, 'pointermove', point(l[i], l[i + 1])); await wait(); } for (let i = 0; i < 6; i++) await wait(); at.fire(at.canvas, 'pointerup', point(l[l.length - 2], l[l.length - 1]));
    },
    sounds: (note) => (note === undefined ? sounds?.take() ?? null : sounds?.note(note) ?? null),
    probe: (name, ...a) => look[name](...a),
    problems: () => [...said, ...hands.problems, ...(at.canvas.gl?.ghosts ?? [])], log: () => hands.log, saved: () => [...at.saved],
    call: (name, a) => {
      switch (name) { case 'join': return game.join(a); case 'hold': game.hold(a); return null; case 'walk': void app.player.walkTo(a); return null; case 'knows': return game.lex.knows(a); case 'save': g.save(); return null; case 'person': return app.person(...[].concat(a)); case 'ground': { const y = app.ctx.nav.level(a[0], a[1], app.player.pos.y), s = { x: 0, y: 0 }; app.cam.project(a[0], Number.isNaN(y) ? app.player.pos.y : y, a[1], s); return s; } case 'eye': { // what the picture shows of her: her middle in it, how big she is, and where the camera stands
          const p = app.player.pos, m = { x: 0, y: 0 }, f = { x: 0, y: 0 }, k = app.player.eyeLevel * app.player.scale, on = app.cam.project(p.x, p.y + k * 0.6, p.z, m), c = app.cam.cam.position, in_ = on && m.x > 0 && m.y > 0 && m.x < app.cssW && m.y < app.cssH; app.cam.project(p.x, p.y, p.z, f);
          return { in: in_, x: Math.round(m.x), y: Math.round(m.y), tall: Math.round(Math.abs(f.y - m.y) / 0.6), cam: [c.x, c.y, c.z], fwd: [app.cam.fwd.x, app.cam.fwd.y, app.cam.fwd.z], her: [p.x, p.y, p.z], unseen: app.player.visible === false };
        } case 'signs': return game.lex.ledger(); case 'rows': return game.diary.rows(); case 'map': return game.map(); case 'visit': void game.visit(a); return null; case 'home': void game.goBack(); return null; case 'next': void game.next(); return null; default: throw new Error(name); }
    },
    close: () => { at.fire(at.window, 'pagehide'); return [...at.saved]; },
    doubles: async () => (await import('./doubles.mjs')).doubles({ app, stage: game.stage, ink: g.ink() }),
    leaks: async () => (await import('./leaks.mjs')).whoHolds(),
    /** What the fox would point at now, for every open puzzle (--hints). */
    tips: () => (game.stage?.puzzles ?? []).filter((p) => p.open()).map((p) => { const l = p.look?.() ?? null, t = p.think?.() ?? null; return { id: p.id, thing: l?.thing ?? null, a: t?.aName ?? null, b: t?.bName ?? null, line: t?.line ?? null, own: p.lines ?? null, sign: p.sign?.() ?? null }; }),
    /** What looks as if one could click it and is asleep, and what a click there gets (tools/silent.mjs). wide: also the whole picture, point by point. */
    silence: (wide, clicks = []) => {
      const c = app.ctx, W = app.width, H = app.height, q = { x: 0, y: 0 }, o = app.player.pos.clone(), d = o.clone(), kinds = Object.fromEntries(Object.entries(m.KIND).map(([k, v]) => [v, k])), here = (i) => { if (i.on === undefined) return; i.on = i.active; };
      const at = (x, y) => { const i = c.items.pick(x, y, app.cam, touch); if (i) return { how: 'awake', id: i.id }; const a = game.asleep.answer(x, y); if (a) return { how: a.kind, id: a.id, say: a.say }; const w = app.someone(x, y); if (w) return { how: 'somebody', id: w.name }; app.cam.ray(x, y, o, d); const h = m.strike(c, o, d); return h ? { how: 'knock', kind: kinds[h.kind], h } : { how: 'sky' }; };
      const items = [], locked = app.input.locked || !!c.only || app.rooted; for (const i of c.items.list) here(i);
      for (const i of c.items.list) {
        if (i.on || i.id === 'fox' || !app.cam.project(i.pos.x, i.pos.y, i.pos.z, q) || q.x < 0 || q.y < 0 || q.x > W || q.y > H) continue;
        let solid = 0; const r = Math.min(170, (i.def.r ?? 0.7) * app.cam.pixelsPerMetre(i.pos.x, i.pos.y, i.pos.z)), x0 = q.x, y0 = q.y, n = { mine: 0, all: 0, say: undefined, how: undefined, over: undefined, kind: undefined };
        for (const [a, b] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]]) { const x = x0 + a * r, y = y0 + b * r; if (x < 0 || y < 0 || x > W || y > H) continue; n.all++; const z = at(x, y); if (z.id === i.id && z.how !== 'awake') { n.mine++; n.how = z.how; n.say = z.say; app.cam.ray(x, y, o, d); const h = m.strike(c, o, d); n.kind ??= kinds[h?.kind]; if ((h && !m.onFloor(c, h) && !/ground|sky|snow|cloud/.test(kinds[h.kind]) && Math.hypot(h.x - i.pos.x, h.y - i.pos.y, h.z - i.pos.z) < Math.max(0.6, (i.def.r ?? 0.7) * 1.4)) || app.someone(x, y)) solid++; } else n.over ??= z.id ?? z.kind; }
        items.push({ id: i.id, x: Math.round(x0), y: Math.round(y0), px: Math.round(r), share: n.all ? n.mine / n.all : 0, how: n.how ?? null, say: n.say, over: n.over, kind: n.kind, solid, none: i.def.not === false });
      }
      const props = {}; if (wide && !locked) { const prop = new Map((c.props ?? []).map((p, k) => [p.mesh, k])); for (let y = 12; y < H; y += H / 18) for (let x = 12; x < W; x += W / 32) { const z = at(x, y); if (z.how !== 'knock' || !prop.has(z.h.of)) continue; const p = (props[prop.get(z.h.of)] ??= { n: 0, kind: z.kind, at: [z.h.x, z.h.y, z.h.z].map((v) => Math.round(v * 10) / 10), x: Math.round(x), y: Math.round(y) }); p.n++; } }
      // where strangers have clicked: whose is that?
      const hits = locked ? [] : clicks.map(([x, y]) => { const z = at(x, y); return { x, y, how: z.how, id: z.id ?? null, kind: z.kind ?? null, floor: !!z.h && m.onFloor(c, z.h), at: z.h ? [z.h.x, z.h.y, z.h.z].map((v) => Math.round(v * 10) / 10) : null }; });
      return { items, props, locked, hits };
    },
    /** What is still held after the rubbish has been taken out: script objects and typed arrays in MB, things on the graphics card. */
    heap: async () => {
      const v8 = await import('node:v8'), vm = await import('node:vm'); v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc'); gc(); await new Promise((r) => { setTimeout(r, 20); }); gc();
      const m = process.memoryUsage(), g = at.canvas.gl?.alive ?? {}; return `heap ${(m.heapUsed / 1e6).toFixed(0)} MB, arrays ${(m.arrayBuffers / 1e6).toFixed(0)} MB, ${g.buffers} buffers, ${g.textures} textures, ${g.programs} programs`;
    },
    /** Bytes per frame by function, after the compiler has had its few thousand calls. */
    garbage: async (warm, frames) => {
      const { Session } = await import('node:inspector/promises'), run = async (n) => { for (let i = 0; i < n; i++) { app.frame(1 / 60, true); if (i % 30 === 0) await at.settle(0); } };
      await run(warm); await new Promise((r) => { setTimeout(r, 400); }); await run(300);
      const v = new Session(); v.connect(); await v.post('HeapProfiler.enable'); await v.post('HeapProfiler.startSampling', { samplingInterval: 512, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
      for (let i = 0; i < frames; i++) app.frame(1 / 60, true);
      const { profile } = await v.post('HeapProfiler.stopSampling'), by = {}; v.disconnect();
      const walk = (n, up) => { const c = n.callFrame, k = `${c.functionName || '(nameless)'}|${c.lineNumber + 1}|${up}`; if (n.selfSize && (c.url.includes('game.mjs') || !c.url)) by[k] = (by[k] ?? 0) + n.selfSize; for (const m of n.children) walk(m, c.functionName || '?'); }; walk(profile.head, '');
      return Object.entries(by).map(([k, x]) => [...k.split('|'), x / frames]).sort((a, b) => b[3] - a[3]);
    },
  };
  parentPort.on('message', async ([n, name, a]) => { try { parentPort.postMessage([n, await can[name](...a)]); } catch (e) { parentPort.postMessage([n, null, say(e)]); } });
  parentPort.postMessage([0]);
}

// ───────────────────────────────────────────────────────────────── the player

async function bundle(scenes = null, stubs = false, map = false) {
  const esbuild = await import('esbuild'), { allScenes } = await import('./build.mjs'), { withStubs } = await import('./climb.mjs'), { workerPlugin } = await import('./worker-plugin.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-dry-')), file = path.join(dir, 'game.mjs');
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  await esbuild.build({
    entryPoints: [path.join(root, 'test/_dry-entry.ts')], outfile: file, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'error', absWorkingDir: root, ...(map ? { sourcemap: 'external' } : {}), plugins: [workerPlugin, stubs ? withStubs(allScenes(scenes), stubs === 'all') : allScenes(scenes)],
    alias: { three: path.join(root, 'node_modules/three/build/three.core.js') }, loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text', '.json': 'json' }, define: { __DEV__: 'false', __BUILD__: '"dry"', __RELEASE__: 'null' },
  });
  await esbuild.stop(); // its helper process would keep 150 MB for as long as we play
  return file;
}
/** Opens games from a bundle: session(scene, { fresh }) like the one in tools/bot.mjs. scenes = only these places are in it, as in a release. */
export async function player({ size = [1280, 720], touch = false, keyless = false, verbose = null, scenes = null, draw = false, hear = false, /** more for the address of every page: 'name=テレザ&hair=%23d2a75c' */ address = '', /** an empty place for every detour that is not built yet, 'all': for every detour (test/_detour-stub.ts) */ stubs = false, /** a module whose install({ m, g, app, game, hands, at }) looks over the game's shoulder: b.probe(name, ...) calls what it returns (tools/pace.mjs) */ probe = null } = {}) {
  const { steps, Stuck, Goals } = await import('./player.mjs'), file = await bundle(scenes, stubs, !!probe), goals = process.env.KOTONOHA_GOALS ? new Goals(process.env.KOTONOHA_GOALS === 'all' ? console.log : null) : null;
  if (goals) process.on('exit', () => goals.sum(console.log)); // for scripts that bring their own steps
  const start = (at, saved) => new Promise((ok, no) => {
    const hash = [at, address].filter(Boolean).join('&'), w = new Worker(me, { workerData: { file, hash, size, touch, saved, draw, hear, probe }, resourceLimits: { maxOldGenerationSizeMb: 1500 } }), open = new Map(); let n = 0;
    w.on('message', ([k, x, err]) => { if (k === 0) { ok(ask); return; } const q = open.get(k); open.delete(k); if (err) q[1](new Error(err)); else q[0](x); });
    w.on('error', (e) => { no(e); for (const q of open.values()) q[1](e); });
    const ask = (name, ...a) => new Promise((yes, bad) => { open.set(++n, [yes, bad]); w.postMessage([n, name, a]); }); ask.stop = () => w.terminate();
  });
  return async (scene, { fresh = false } = {}) => {
    let ask = await start([scene ? `scene=${scene}` : 'cover', 'manual', 'cut', fresh ? 'fresh' : ''].filter(Boolean).join('&'), []), bad = [];
    const look = async () => { bad = await ask('problems'); };
    const b = {
      size, clicks: 0, read: [], problems: () => bad, finger: touch || keyless, press: async (x, y) => { b.at = [x, y]; await ask('down', x, y); }, lift: () => ask('up', ...b.at), trace: async (l, pause) => { await ask('trace', l, pause); await look(); },
      st: () => ask('st'), step: async (s) => { await ask('step', s); await look(); }, top: (x, y) => ask('top', x, y), move: (x, y) => ask('move', x, y), key: (k, how) => ask('key', k, how),
      tap: async (x, y) => { b.clicks++; await ask('tap', x, y); },
      dom: async (k, wait = 8) => { for (let t = 0; t < wait; t += 0.1) { if (await ask('press', k)) { b.clicks++; return; } await ask('step', 0.1); } throw new Stuck(`no button "${k}". There are: ${(await ask('buttons')).join(' ')}`); },
      anyDom: async (r) => { const l = await ask('buttons'); if (l.length) await ask('press', l[Math.floor(r * l.length)]); },
      drag: async (leaf, to) => { const p = await to(); if (!(await ask('drop', leaf, p.x, p.y))) throw new Stuck(`${leaf} could not be dropped there`); },
      call: (name, a) => ask('call', name, a),
      saved: () => ask('saved'),
      /** Everything said, shown and stamped so far, with the time. */ said: () => ask('log'),
      /** With hear: every call of the sound module so far, with the time (tools/audio-log.mjs). With a text: a remark on the same time line. */
      sounds: (note) => ask('sounds', note),
      /** Another climb: the page is closed and opens again with this save, as if she had stopped there. */
      load: async (saved) => { await ask('close'); await ask.stop(); ask = await start('cover&manual&cut', saved); await b.enter(); },
      reopen: async () => { b.read.push(...(await ask('log'))); const saved = await ask('close'); await ask.stop(); ask = await start(['cover&manual&cut', ...(String(scene ?? '').match(/(?:name|kana)=[^&]*/g) ?? [])].join('&'), saved); }, // F5 keeps the address, and with it her name
      close: async () => { if (b.over) return; b.over = true; b.read.push(...(await ask('log'))); await ask.stop(); },
      probe: (name, ...a) => ask('probe', name, ...a), buttons: () => ask('buttons'), heap: () => ask('heap'), doubles: () => ask('doubles'), tips: () => ask('tips'), leaks: () => ask('leaks'), silence: (wide, clicks) => ask('silence', wide, clicks), garbage: (warm, frames) => ask('garbage', warm, frames), file,
    };
    steps(b); void verbose; if (goals) b.goals = goals;
    if (!scene) await b.enter();
    return b;
  };
}
async function main() {
  const { args } = await import('./chrome.mjs'), { command } = await import('./player.mjs'), o = args(), t0 = Date.now();
  const make = await player({ size: String(o.size ?? '1280x720').split('x').map(Number), touch: !!o.touch, keyless: !!o['no-keys'], draw: !!o.garbage, stubs: !!o.stubs }), all = [];
  const session = async (...a) => { const b = await make(...a); all.push(b); return b; };
  if (o.garbage) { // standing in the finished picture: who makes garbage? docs/GATE.md B8 allows 4096 bytes per frame
    const b = await make(o._[0], { fresh: true }); await b.settle(); const rows = await b.garbage(Number(o.warm ?? 6000), 600), sum = rows.reduce((n, r) => n + r[3], 0);
    const lines = fs.readFileSync(b.file, 'utf8').split('\n'), home = (l) => { for (let i = Number(l) - 1; i >= 0; i--) { const m = /^\/\/ (src\/\S+|node_modules\/\S+)/.exec(lines[i]); if (m) return m[1]; } return ''; };
    console.log(`${o._[0]}: ${Math.round(sum)} bytes per frame`); for (const [f, l, up, x] of rows.slice(0, 24)) if (x >= 8) console.log(`${String(Math.round(x)).padStart(7)}  ${f}  < ${up}   ${home(l)}`);
    await b.close(); console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`); return sum > 4096 ? 1 : 0;
  }
  const code = await command(o, { name: 'dry', session, sets: async () => (await import('../test/_load.mjs')).load('src/game/sets.ts') });
  for (const b of all) await b.close().catch(() => {});
  if (o.read) for (const b of all) for (const l of b.read) console.log(l);
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  return code;
}
