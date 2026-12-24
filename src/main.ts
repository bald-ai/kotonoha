/** Entry point: builds the App, plugs the modules in, opens the first scene. Keep it short: every module has an install function. */
import scenes from 'scenes:all';
import { audio } from './audio/index.ts';
import { App } from './core/app';
import { installDebug } from './core/debug';
import { installPostcard } from './core/postcard';
import { bus } from './core/events';
import { params } from './core/params';
import { store } from './core/store';
import { installChars } from './chars';
import { installFx } from './fx';
import { front } from './game/front';
import { game as theGame, installGame } from './game';
import { ink, installInk } from './ink/app';
import { installUI, settings } from './ui';
import { gift, isPersonal } from './ui/gift';
import { trouble, wake } from './ui/wait';

let app: App;
try { app = new App(document.getElementById('view') as HTMLCanvasElement, document.getElementById('ui') as HTMLElement); } catch (e) { trouble(); throw e; }

async function main(): Promise<void> {
  if (!params.fresh) store.open();
  for (const [k, v] of params.flags) store.set(k, v);
  app.register(scenes);
  const her = installChars(app), g = gift();
  if (g.set) her.dress({ hair: g.hair, coat: g.coat }); // as the giver described her
  installInk(app);
  const game = installGame(app), ui = installUI(app, game);
  installFx(app, game);
  game.attach(ui);
  const wishes = () => { const s = settings.get(); game.prefs.help = s.help; game.prefs.brush = s.brush; ink.pad.reducedMotion = settings.calm; app.flecks.amount = settings.calm ? 0.25 : 1; app.lens.on = !settings.calm && !params.whole; };
  wishes(); bus.on('settings', wishes);
  if (!isPersonal()) installPostcard(app, () => ui.menu.show('postcard')); // a tool for him who tries the game out, not for her
  if (params.tier !== null) app.resize(params.tier);
  if (params.scale !== null) { app.governor.locked = true; app.pipe.setScale(params.scale); }
  app.run();
  // Sound: music begins with her first click, tap or key. The workshop wants a processor of its own for some seconds, so it starts when the first
  // picture is up, or with that click if she is faster. A still picture (#t=…) needs none.
  if (params.t === null) void Promise.race([new Promise<void>((r) => { app.behind(r); }), new Promise<void>((r) => { for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, () => r(), { capture: true, once: true }); })]).then(() => audio.init());
  const door = !params.scene && params.t === null && (!params.manual || params.has('cover'));
  await app.boot(door && !params.manual && game.climb() === 'new'); // the very first cover is two hands and an envelope
  // The front door. Tests and bots go straight into a scene: #scene=…, or #manual without #cover (then: where she stopped, else the first one).
  if (door) return front(app, game, ui);
  await ui.ready;
  const first = params.scene ?? game.where;
  await app.go(first, params.spawn ?? (first === store.scene ? store.spawn : undefined));
  if (params.t !== null) { app.stopped = true; await app.step(params.t, { dt: 1 / 30, draw: false }); app.draw(); if (params.run) app.stopped = false; }
  void front(app, game, ui, true);
}
const ready = main();
installDebug(app, ready); wake();
Object.defineProperties((window as unknown as { __k: object }).__k, { game: { get: () => theGame }, ink: { get: () => ink } }); // for bots: tools/bot.mjs
ready.catch((e) => console.error('start-up failed', e));
