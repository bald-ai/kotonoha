/** Entry point: builds the App, plugs the modules in, opens the first scene. Keep it short: every module has an install function. */
import scenes from 'scenes:all';
import { App } from './core/app';
import { installDebug } from './core/debug';
import { installPostcard } from './core/postcard';
import { params } from './core/params';
import { store } from './core/store';
import { installChars } from './chars';
import { DevUi } from './game/devui';
import { game as theGame, installGame } from './game/game';
import { installInk } from './ink/app';

const app = new App(document.getElementById('view') as HTMLCanvasElement, document.getElementById('ui') as HTMLElement);

async function main(): Promise<void> {
  if (!params.fresh) store.open();
  for (const [k, v] of params.flags) store.set(k, v);
  app.register(scenes);
  installChars(app);
  installPostcard(app);
  installInk(app);
  const game = installGame(app);
  game.attach(new DevUi(app, game)); // until src/ui is here: game.attach(installUI(app, game))
  if (params.tier !== null) app.resize(params.tier);
  if (params.scale !== null) { app.governor.locked = true; app.pipe.setScale(params.scale); }
  app.run();
  await app.boot();

  const first = params.scene ?? (store.scene && app.sceneIds.includes(store.scene) ? store.scene : app.sceneIds[0]);
  await app.go(first, params.spawn ?? (first === store.scene ? store.spawn : undefined));
  if (params.t !== null) { app.stopped = true; await app.step(params.t, { dt: 1 / 30, draw: false }); app.draw(); if (params.run) app.stopped = false; }
}
const ready = main();
installDebug(app, ready);
Object.defineProperty((window as unknown as { __k: object }).__k, 'game', { get: () => theGame }); // for bots: tools/bot.mjs
ready.catch((e) => console.error('start-up failed', e));
