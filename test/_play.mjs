// Plays a scene in Node: the real App, game, nav, characters and scripts, no browser, no picture. For testing that a scene's logic holds:
// every state after a reload, every order, any name. What it cannot see: what covers what on the screen (tools/bot.mjs clicks for real).
//
//   import { playground } from './_play.mjs';
//   const p = await playground('a3s4', { hash: 'name=エマ' });
//   await p.use('bell');            walk there, use it, wait until everything is calm     p.has('bell')   is it usable now?
//   await p.put('火', 'chika');     a leaf into a ring or to somebody                      p.press(0.5, 0.4)  finger down at that part of the window
//   await p.step(2);                two seconds                                             p.is('door')    the scene's own flag
//   const q = await p.reload();     the same save, page loaded again
//   p.errors                        everything that was thrown or logged as an error
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { glslMin } from '../tools/build.mjs';
import { workerPlugin } from '../tools/worker-plugin.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), G = globalThis;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kotonoha-play-')); process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const ghost = () => { const f = function () {}; return new Proxy(f, { get: (_, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : ghost()), set: () => true, apply: () => ghost(), construct: () => ghost(), has: () => true }); };
const pixels = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, w * h * 4)) });
const pen = (c) => new Proxy({ canvas: c, measureText: (s) => ({ width: String(s).length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 10 }), getImageData: (x, y, w, h) => pixels(w, h), createImageData: (w, h) => pixels(w, h) }, { get: (t, k) => (k in t ? t[k] : ghost()), set: (t, k, v) => { t[k] = v; return true; } });
const canvas = () => { const on = {}; const c = { width: 300, height: 150, style: {}, on, getContext: () => pen(c), addEventListener(k, f) { (on[k] ??= []).push(f); }, removeEventListener() {}, setPointerCapture() {}, setAttribute() {}, toDataURL: () => '', toBlob() {}, remove() {} }; return c; };
let hash = '', mem = new Map(); const el = (n) => (n === 'canvas' ? canvas() : ghost());
G.window = G; G.self = G; G.document = new Proxy({ createElement: el, createElementNS: (_, n) => el(n), addEventListener() {}, getElementById: () => null, fonts: { add() {}, load: async () => [], ready: Promise.resolve() }, hidden: false, body: ghost(), documentElement: ghost() }, { get: (t, k) => (k in t ? t[k] : ghost()) });
for (const [k, v] of Object.entries({ OffscreenCanvas: function (w, h) { const c = canvas(); c.width = w; c.height = h; return c; }, localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) }, location: { get hash() { return hash ? '#' + hash : ''; }, search: '', href: 'http://play/' }, matchMedia: () => ({ matches: false, addEventListener() {} }), requestAnimationFrame: () => 0, cancelAnimationFrame() {}, addEventListener() {}, removeEventListener() {}, innerWidth: 1600, innerHeight: 900, devicePixelRatio: 1, Path2D: function () { return ghost(); }, Image: function () { return ghost(); }, FontFace: function () { return { load: async () => this }; }, Worker: function () { return ghost(); }, AudioContext: undefined, HTMLElement: class {}, HTMLCanvasElement: class {}, Element: class {}, Node: class {}, Event: class {}, CustomEvent: class {}, FileReader: class {}, alert() {} })) { try { G[k] = v; } catch { Object.defineProperty(G, k, { value: v, configurable: true, writable: true }); } }
try { Object.defineProperty(G, 'navigator', { value: { language: 'en', userAgent: 'play', platform: '', hardwareConcurrency: 4, maxTouchPoints: 0 }, configurable: true }); } catch { /* keep the one we have */ }

// The renderer is the only thing that is missing.
const PIPE = `
import { Group } from 'three';
export const TIERS = [2.1e6, 3.8e6, 8.3e6];
const g = globalThis.__ghost;
export class Pipeline { P = new Proxy({ uWipe: { value: { x: 1, y: 0.5, z: 0, w: 0.3 } }, uSoak: { value: { x: 0.5, y: 0.5, z: 0, w: 0 } }, uMargin: { value: 9 }, uAllNamed: { value: 0 } }, { get: (t, k) => (k in t ? t[k] : (t[k] = { value: 0 })) }); tier = 0; lost = false; screen = { x: 1600, y: 900 }; use = { x: 1, y: 1 }; size = { x: 1600, y: 900 }; letters = new Group(); depth = null; shadows = { dirty: false, aim() {}, drawStatic() {}, drawDynamic() {}, noDynamic() {}, redraws: 0 }; timer = { begin() {}, end() {}, reset() {}, ms: 0 }; lean = new Proxy({ compile() {}, compiled: () => true, upload1: () => 0, dry: false, calls: 0, tris: 0, alive: {} }, { get: (t, k) => (k in t ? t[k] : g()), set: (t, k, v) => { t[k] = v; return true; } }); fxUniforms = {}; constructor() { return new Proxy(this, { get: (t, k) => (k in t ? t[k] : g()), set: (t, k, v) => { t[k] = v; return true; } }); } begin() {} world() {} finish() {} resize() {} setScale() {} async compile() {} }
export const fullMaterial = () => g();
`;
G.__ghost = ghost;
const stub = { name: 'no-renderer', setup(b) { b.onResolve({ filter: /\/pipeline(\.ts)?$/ }, (a) => ({ path: a.path, namespace: 'pipe' })); b.onLoad({ filter: /.*/, namespace: 'pipe' }, () => ({ contents: PIPE, loader: 'js', resolveDir: root })); } };
let built = null, n = 0;
async function bundle(scene) {
  if (built?.scene === scene) return built.file; const file = path.join(dir, `play-${scene}.mjs`), entry = fs.readdirSync(path.join(root, 'src/scenes')).find((f) => f === `${scene}.ts`); if (!entry) throw new Error(`no scene ${scene}`);
  await esbuild.build({ stdin: { contents: `export { default as def } from './src/scenes/${entry}'; export { App } from './src/core/app.ts'; export { store } from './src/core/store.ts'; export { params } from './src/core/params.ts'; export { bus } from './src/core/events.ts'; export { installGame, game } from './src/game/game.ts'; export { NullUi } from './src/game/ports.ts'; export { installChars } from './src/chars/index.ts'; export { installInk } from './src/ink/app.ts'; export { stageOf } from './src/game/stage.ts'; export { installFx, fx, gags } from './src/fx/index.ts'; export { U } from './src/core/materials.ts';`, resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', target: 'node22', outfile: file, logLevel: 'error', absWorkingDir: root, plugins: [stub, workerPlugin, glslMin], loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text' }, define: { __DEV__: 'true', __BUILD__: '"play"', __RELEASE__: 'null' } });
  built = { scene, file }; return file;
}

/** A page with one scene in it. `keep`: a Map with what the browser has saved. */
export async function playground(scene, o = {}) {
  const errors = []; hash = ['manual', 'cut', `scene=${scene}`, o.hash ?? ''].filter(Boolean).join('&'); mem = o.keep ?? new Map();
  const M = await import(`${pathToFileURL(await bundle(scene)).href}?${n++}`), old = console.error; console.error = (...a) => { errors.push(a.map((x) => x?.stack ?? String(x)).join(' ')); if (o.loud !== false) old(...a); };
  const wire = (e) => { errors.push(String(e?.stack ?? e)); if (o.loud !== false) old('unhandled', e); }; process.on('unhandledRejection', wire);
  M.store.open?.(); for (const [k, v] of Object.entries(o.flags ?? {})) M.store.set(k, v);
  const view = canvas(), app = new M.App(view, ghost()); app.register([M.def]); M.installChars(app); M.installInk(app); const game = M.installGame(app); M.installFx(app, game); const said = [], told = [], labels = [];
  let want = null; class Ui extends M.NullUi {
    say(_a, l) { said.push(l.text); let over; const done = new Promise((r) => { over = r; }), beats = [...l.text].filter((c) => /[぀-ヿ一-鿿]/.test(c)).length, s = 0.13 * beats + (typeof l.hold === 'number' ? l.hold : 0.8); for (let i = 0; i < beats; i++) void app.script.wait(0.13 * i).then(() => l.onBeat?.(i)); void app.script.wait(s).then(over); return { done, close: over }; }
    async narrate(t) { told.push(t); await app.script.wait(2.4); }
    async card(c) { await app.script.wait(1.2); return c.options?.[0]?.id; }
    async chooseLeaf(a) { const w = want; want = null; await app.script.wait(0.3); if (w === null) return null; if (!a.leaves.some((l) => l.glyph === w || l.id === w)) { errors.push(`no leaf ${w} among ${a.leaves.map((l) => l.glyph).join('')}`); return null; } return { leaf: a.leaves.find((l) => l.glyph === w || l.id === w).id }; }
    label(l) { labels.push(l.meaning); }
  }
  game.attach(new Ui());
  let going = true; const job = app.go(scene, o.spawn).finally(() => { going = false; }); for (let i = 0; i < 4000 && going; i++) { await app.step(0, { draw: false }); await new Promise((r) => setImmediate(r)); } await job;
  const ctx = () => app.ctx, flag = (k) => M.store.is(`${scene}.${k}`);
  const p = {
    M, app, game, errors, said, told, labels, keep: mem, get ctx() { return ctx(); }, get stage() { return M.stageOf(ctx()); }, time: 0,
    is: flag, store: M.store,
    async step(s, dt = 1 / 30) { p.time += s; await app.step(s, { dt, draw: false }); },
    /** Nothing is going on any more. */
    async calm(limit = 60) { let quiet = 0; for (let t = 0; t < limit; t += 0.25) { await p.step(0.25); const st = p.stage, busy = app.player.walking || app.using || app.input.locked || (st?.flying ?? 0) > 0 || (st?.rings ?? []).some((r) => r.busy) || (st?.sets ?? []).some((r) => r.busy); quiet = busy ? 0 : quiet + 1; if (quiet >= 3) return; } errors.push(`never calm: ${JSON.stringify({ walking: app.player.walking, using: app.using?.id, locked: app.input.lockNames })}`); throw new Error(errors.at(-1)); },
    items: () => ctx().items.list?.filter?.((i) => i.active).map((i) => i.id) ?? [],
    get: (id) => ctx().items.get(id), has: (id) => !!ctx().items.get(id)?.active,
    async use(id, o2 = {}) { const i = ctx().items.get(id); if (!i) throw new Error(`there is no "${id}"`); for (let k = 0; k < 40 && !i.active; k++) await p.step(0.5); if (!i.active) throw new Error(`"${id}" is not active. Usable: ${p.items().join(' ')}`); if (app.input.locked) await p.calm(); void app.use(i); await p.step(0.1); if (o2.calm !== false) await p.calm(o2.limit); },
    /** A real click: where the thing is on the screen, on whatever lies in front there. Walks towards it when it is out of the picture. */
    async click(id, o2 = {}) {
      const i = ctx().items.get(id), W = G.innerWidth, H = G.innerHeight, at = { x: 0, y: 0 }; if (!i) throw new Error(`there is no "${id}"`); for (let k = 0; k < 40 && !i.active; k++) await p.step(0.5); if (!i.active) throw new Error(`"${id}" is not active. Usable: ${p.items().join(' ')}`); if (app.input.locked) await p.calm();
      for (let k = 0; k < 14; k++) {
        for (let j = 0; j < 20 && app.cam.moving; j++) await p.step(0.2); if (!i.active) throw new Error(`"${id}" went away on the way there`);
        app.cam.project(i.pos.x, i.pos.y, i.pos.z, at); const inside = at.x > 8 && at.x < W - 8 && at.y > 8 && at.y < H - 8;
        if (inside) { let front = null; for (const [dx, dy] of [[0, 0], [0, -9], [9, 0], [-9, 0], [0, 9], [15, -12], [-15, -12], [15, 12], [-15, 12], [22, 0], [-22, 0], [0, 22], [0, -22]]) { const hit = ctx().items.pick(at.x + dx, at.y + dy, app.cam, !!o2.touch); if (hit?.id === id) { p.pointer('down', (at.x + dx) / W, (at.y + dy) / H, o2.touch ? 'touch' : 'mouse'); p.pointer('up', (at.x + dx) / W, (at.y + dy) / H, o2.touch ? 'touch' : 'mouse'); await p.step(0.1); if (o2.calm !== false) await p.calm(o2.limit); return; } front ??= hit?.id; } throw new Error(`"${id}" is at ${Math.round(at.x)},${Math.round(at.y)} but ${front ?? 'nothing'} is there`); }
        // not in the picture: a click on the ground in that direction, every time a little nearer to the middle (as in tools/player.mjs)
        const x0 = Math.max(60, Math.min(W - 60, at.x)), y0 = Math.max(80, Math.min(H - 60, at.y)); let x = x0, y = y0; for (let q = (k % 4) * 0.12; q < 1; q += 0.12) { x = x0 + (W / 2 - x0) * q; y = y0 + (H * 0.7 - y0) * q; if (!ctx().items.pick(x, y, app.cam, false)) break; }
        if (process.env.CLICKS) console.log(`   ${id} at ${Math.round(at.x)},${Math.round(at.y)}: she clicks on the ground ${Math.round(x)},${Math.round(y)}, stands at ${app.player.pos.x.toFixed(1)},${app.player.pos.z.toFixed(1)}`); p.pointer('down', x / W, y / H); p.pointer('up', x / W, y / H); await p.step(1.2);
      }
      throw new Error(`"${id}" never comes into the picture`);
    },
    /** Put a leaf where it is asked for: ring, tag, somebody. */
    async put(sign, id) { const t = p.stage.targets.find((x) => x.id === id || x.id === `ring:${id}` || x.id.endsWith(`/${id}`)); if (!t) throw new Error(`no target "${id}": ${p.stage.targets.map((x) => x.id).join(' ')}`); if (!t.active()) throw new Error(`target "${id}" is not active`); want = sign; void p.stage.touch(t); await p.step(0.1); await p.calm(); },
    /** Finger on the glass: x, y = 0..1 of the window. */
    pointer(kind, x, y, type = 'mouse') { for (const f of view.on[`pointer${kind}`] ?? []) f({ pointerId: 1, pointerType: type, button: 0, clientX: x * G.innerWidth, clientY: y * G.innerHeight, preventDefault() {} }); },
    async reload(o2 = {}) { M.store.save?.(); p.close(); return playground(scene, { ...o, flags: {}, ...o2, keep: mem }); },
    close() { console.error = old; process.off('unhandledRejection', wire); },
  };
  return p;
}
