/** Entry of the audio worker. tools/build.mjs bundles it into a string (see tools/worker-plugin.mjs); index.ts starts it from a blob. */
import { Core, type Ask } from './core.ts';

const self_ = globalThis as unknown as { postMessage(m: unknown, move: ArrayBuffer[]): void; onmessage: (e: { data: [Ask, boolean] }) => void };
const core = new Core((a, move) => self_.postMessage(a, move));
// Work in short slices and look at the post in between: a long cue must never make the music wait.
const again = new MessageChannel(); let busy = false;
const pump = (): void => { busy = core.run(12); if (busy) again.port2.postMessage(0); };
again.port1.onmessage = pump;
self_.onmessage = (e) => { core.ask(e.data[0], e.data[1]); if (!busy) { busy = true; again.port2.postMessage(0); } };
