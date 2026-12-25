/** The whole game except its interface, started the way src/main.ts does it. For tools/dry.mjs. */
import scenes from 'scenes:all';
import { App } from '../src/core/app';
import { bus } from '../src/core/events';
import { params } from '../src/core/params';
import { store } from '../src/core/store';
import { installChars } from '../src/chars';
import { installFx } from '../src/fx';
import { front } from '../src/game/front';
import { game, installGame } from '../src/game';
import { ink, installInk } from '../src/ink/app';
import { Hands } from './_hands';

export { guessTries } from '../src/game/sets';
export { audio } from '../src/audio/index.ts'; // tools/audio-hear.mjs writes down what it is asked for
export { store };
export { onFloor, strike } from '../src/core/sight'; // tools/silent.mjs: what is there to be seen?
export { KIND } from '../src/kit/geo';
/** Opens the game. `ready` waits for the first scene, or for the cover. */
export function begin(canvas: HTMLCanvasElement, ui: HTMLElement) {
  const app = new App(canvas, ui);
  if (!params.fresh) store.open();
  for (const [k, v] of params.flags) store.set(k, v);
  app.register(scenes); installChars(app); installInk(app);
  const g = installGame(app), hands = new Hands(app, g); installFx(app, g); g.attach(hands);
  bus.on('action', (e) => { if (e.name === 'menu') hands.escape(); });
  const ready = (async () => {
    app.run(); await app.boot();
    if (!params.scene) return front(app, g, hands);
    await app.go(params.scene, params.spawn ?? undefined); void front(app, g, hands, true);
  })();
  return { app, game: g, hands, ready, save: () => store.save(), ink: () => ink };
}
void game;
