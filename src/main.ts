/** Entry point: builds the App, plugs the modules in, opens the first scene. Keep it short: every module has an install function. */
import scenes from 'scenes:all';
import { App } from './core/app';
import { installDebug } from './core/debug';
import { installPostcard } from './core/postcard';
import { params } from './core/params';
import { store } from './core/store';
import { installChars } from './chars';
import { bus } from './core/events';
import { climbOf } from './game/climb';
import { DevUi } from './game/devui';
import { installFx } from './fx';
import { game as theGame, installGame, type Game } from './game/game';
import { installInk } from './ink/app';
import { installUI, type Ui } from './ui';
import { trouble, wake } from './ui/wait';

let app: App;
try { app = new App(document.getElementById('view') as HTMLCanvasElement, document.getElementById('ui') as HTMLElement); } catch (e) { trouble(); throw e; }

async function main(): Promise<void> {
  if (!params.fresh) store.open();
  for (const [k, v] of params.flags) store.set(k, v);
  app.register(scenes);
  installChars(app);
  installInk(app);
  const game = installGame(app), ui = installUI(app, game);
  installFx(app, game);
  game.attach(params.has('devui') ? new DevUi(app, game) : ui);
  installPostcard(app, () => ui.menu.show('postcard'));
  if (params.tier !== null) app.resize(params.tier);
  if (params.scale !== null) { app.governor.locked = true; app.pipe.setScale(params.scale); }
  app.run();
  await Promise.all([app.boot(), ui.ready]);
  // The front door. Tests and bots go straight into a scene: #scene=…, or #manual without #cover.
  if (!params.scene && params.t === null && (!params.manual || params.has('cover'))) { void front(app, game, ui); return; }

  const first = params.scene ?? (store.scene && app.sceneIds.includes(store.scene) ? store.scene : app.sceneIds[0]);
  await app.go(first, params.spawn ?? (first === store.scene ? store.spawn : undefined));
  if (params.t !== null) { app.stopped = true; await app.step(params.t, { dt: 1 / 30, draw: false }); app.draw(); if (params.run) app.stopped = false; }
}
/** The cover over a live scene: hers if there is a saved climb, else the first of the story. Comes back when she asks for it. */
async function front(a: App, game: Game, ui: Ui): Promise<void> {
  for (;;) {
    const saved = game.climb() !== 'new' && a.sceneIds.includes(store.scene) ? store.scene : null, first = climbOf(a.sceneIds)[0]?.id ?? a.sceneIds[0];
    await a.go(saved ?? first, saved ? store.spawn : undefined, { backdrop: true });
    const c = await ui.cover();
    if ('visit' in c) await game.visit(c.visit); else if (c.go === 'read' || c.go === 'answer') bus.emit('cover:letter', { how: c.go }); else await game.begin(c.go === 'fresh');
    await new Promise<void>((r) => { bus.once('cover:wanted', () => r()); });
  }
}
const ready = main();
installDebug(app, ready); wake();
Object.defineProperty((window as unknown as { __k: object }).__k, 'game', { get: () => theGame }); // for bots: tools/bot.mjs
ready.catch((e) => console.error('start-up failed', e));
