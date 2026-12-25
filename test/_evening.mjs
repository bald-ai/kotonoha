// The evening of II-3 without a browser: builds the real scene, runs its story, turns the clock by hand and touches things like a player would.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import { workerPlugin } from '../tools/worker-plugin.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), G = globalThis;
const ghost = () => new Proxy(function () {}, { get: (_, k) => (k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : ghost()), set: () => true, apply: () => ghost(), construct: () => ghost(), has: () => true, ownKeys: () => [], getOwnPropertyDescriptor: () => undefined });
const pixels = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, w * h * 4)) });
const pen = (c) => new Proxy({ canvas: c, measureText: (s) => ({ width: String(s).length * 10 }), getImageData: (_x, _y, w, h) => pixels(w, h), createImageData: (w, h) => pixels(w, h) }, { get: (t, k) => (k in t ? t[k] : ghost()), set: () => true });
const canvas = () => { const c = { width: 300, height: 150, style: {}, getContext: () => pen(c), addEventListener() {}, removeEventListener() {}, setAttribute() {}, toDataURL: () => '', remove() {} }; return c; };
const mem = new Map();
G.window ??= G; G.self ??= G; G.document ??= new Proxy({ createElement: (n) => (n === 'canvas' ? canvas() : ghost()), createElementNS: () => ghost(), addEventListener() {}, removeEventListener() {}, hidden: false, body: ghost(), documentElement: ghost() }, { get: (t, k) => (k in t ? t[k] : ghost()) });
for (const [k, v] of Object.entries({ OffscreenCanvas: function (w, h) { const c = canvas(); c.width = w; c.height = h; return c; }, localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) }, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, removeEventListener() {}, location: { hash: '', href: 'http://x/', search: '', pathname: '/' }, history: { replaceState() {} }, Image: function () { return ghost(); }, Worker: function () { return ghost(); }, AudioContext: undefined, devicePixelRatio: 1, innerWidth: 1600, innerHeight: 900 })) if (!(k in G) || k === 'location') try { G[k] = v; } catch { /* read only here */ }

let M = null;
export async function world() {
  if (M) return M;
  const tmp = path.join('/tmp', `evening-${process.pid}.mjs`);
  await esbuild.build({ stdin: { contents: `export { default as def } from './src/scenes/a2s3.ts'; export { SceneCtx } from './src/core/scene.ts'; export { CameraRig } from './src/core/camera.ts'; export { Mood, MOODS } from './src/core/mood.ts'; export { Script } from './src/core/script.ts'; export { Actor } from './src/core/actor.ts'; export { store } from './src/core/store.ts'; export { params } from './src/core/params.ts'; export { installGame, game } from './src/game/game.ts'; export { installChars } from './src/chars/index.ts'; export { installInk, ink } from './src/ink/app.ts'; export { stage } from './src/game/stage.ts'; export { play } from './src/lang/theatre.ts';`, resolveDir: root, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', target: 'node22', outfile: tmp, logLevel: 'error', absWorkingDir: root, plugins: [workerPlugin], loader: { '.woff2': 'binary', '.bin': 'binary', '.glsl': 'text', '.txt': 'text', '.svg': 'text' }, define: { __DEV__: 'true', __BUILD__: '"evening"', __RELEASE__: 'null' } });
  try { M = await import(pathToFileURL(tmp).href); } finally { fs.rmSync(tmp, { force: true }); }
  return M;
}
const tick = () => new Promise((r) => setImmediate(r));
/** Opens the scene with these flags (what a reload keeps). `quick` = lines are read in no time. */
export async function evening(flags = {}, { quick = 0.6, dt = 1 / 20, log = null } = {}) {
  const { def, ...m } = await world(), S = m.store; if (flags !== 'reload') { S.reset(); for (const [k, v] of Object.entries(flags)) S.set(k, v); }
  const locks = new Set(), input = { get locked() { return locks.size > 0; }, get lockNames() { return [...locks]; }, lock(n) { locks.add(n); return () => locks.delete(n); }, axis: { x: 0, y: 0 }, over: false, down: false, touch: false, x: 0, y: 0 };
  const cam = new m.CameraRig(), mood = new m.Mood(), parts = { cam, mood, player: new m.Actor('player'), params: Object.assign(Object.create(m.params), { manual: true, fresh: false, has: () => false }), nextFrame: () => tick(), shadows: { dirty: false }, ctx: null, time: 0, sceneIds: ['a2s2', def.id], late: [], times: [], breathe: () => Promise.resolve(), setPlayer(a) { parts.player = a; }, addCompanion() {}, went: null, go(id) { parts.went = id; return new Promise(() => {}); }, report() {}, register() {}, mark() {}, skippable() {}, input, ui: ghost(), pipe: new Proxy({ fxUniforms: {} }, { get: (t, k) => (k in t ? t[k] : ghost()) }), canvas: canvas(), width: 1600, height: 900, onClick: null, onUse: null, use: async (i) => { await i.def.use(); } }, app = new Proxy(parts, { get: (t, k) => (k in t ? t[k] : ghost()), set: (t, k, v) => { t[k] = v; return true; } });
  m.installChars(app); m.installInk(app); m.installGame(app); const g = M.game;
  const said = [], pages = {}; const e = { said, app, store: S, t: 0, pages };
  mood.set(def.mood); cam.shots = def.shots; cam.cut('main');
  const ctx = new m.SceneCtx(app, def); parts.ctx = ctx; e.ctx = ctx;
  const note = (x) => { said.push(x); log?.(`${e.t.toFixed(1).padStart(6)}  ${x}`); };
  g.ui = { chooseLeaf: async () => null, spell: async () => null, choose: async (a) => a.options[0]?.id ?? null, dismiss() {}, say: (_a, l) => { note(`"${l.text}" ${l.romaji ?? ''}`); return { done: ctx.wait(quick), close() {} }; }, narrate: async (t) => { note(`voice: ${t}`); await ctx.wait(quick); }, nudge() {}, hover() {}, label: (l) => { note(`label: ${l.kana ?? l.kanji} = ${l.meaning}`); }, leafGained: (l) => { note(`leaf: ${l.glyph}`); }, wordConfirmed() {}, hint: (t) => { note(`hint: ${t}`); }, goal() {}, strip() {}, card: async (c) => { note(`card: ${c.title}`); e.ended = c.title; return new Promise(() => {}); } };
  M.ink.write = async (c) => { note(`writes ${c}`); await ctx.wait(1); };
  g.app = app; if (g.prepare) g.prepare(def.id);
  await def.build(ctx); ctx.finishBuild(); const sp = Object.values(def.spawns)[0]; ctx.actor(parts.player, sp.at, 1.2); cam.target = parts.player; ctx.restoreWords();
  m.stage(ctx).open?.();
  e.g = g.stage; e.game = g; e.theatre = ctx.theatre; e.story = ctx.story;
  e.step = async (sec) => { for (let i = 0; i < Math.max(1, Math.round(sec / dt)); i++) { e.t += dt; parts.time = e.t; ctx.update(dt); mood.update(dt); ctx.reveal.update?.(dt); cam.update(dt); await tick(); if (e.broken) throw e.broken; } };
  e.until = async (what, limit = 90) => { const f = typeof what === 'function' ? what : () => S.is(`a2s3.${what}`); for (let t = 0; t < limit; t += dt * 4) { if (f()) return e.t; await e.step(dt * 4); } throw new Error(`"${what}" never happened. step ${e.story.step}, last words: ${said.slice(-6).join(' | ')}`); };
  e.item = (id) => ctx.items.get(id); e.can = (id) => !!e.item(id)?.active;
  e.use = async (id, wait = 0.4) => { for (let n = 0; n < 60 && !e.can(id); n++) await e.step(0.25); if (!e.can(id)) throw new Error(`"${id}" cannot be used. Can: ${ctx.items.list.filter((i) => i.active).map((i) => i.id).join(' ')}`); void Promise.resolve(e.item(id).def.use()).catch((x) => { e.broken = x; }); await e.step(wait); };
  e.bring = async (sign, id, wait = 1.6) => { const t = g.stage.targets.find((x) => x.id === id); if (!t) throw new Error(`no target ${id}`); for (let n = 0; n < 60 && !t.active(); n++) await e.step(0.25); if (!t.active()) throw new Error(`${id} takes nothing now`); if (!g.bag.has(sign)) throw new Error(`she does not have ${sign}. Bag: ${g.leaves().map((l) => l.glyph).join('')}`); void Promise.resolve(g.stage.bring(t, sign)).catch((x) => { e.broken = x; }); await e.step(wait); };
  e.close = () => { ctx.gone = true; };
  const p = def.start?.(ctx); if (p) p.catch((x) => { e.broken = x; });
  ctx.openedNow(); return e;
}
