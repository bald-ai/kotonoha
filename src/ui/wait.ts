/** The very first picture: "Grinding the ink." while the game gets ready, and plain words when this browser cannot draw it at all. Uses nothing but the page itself. */
import { bus } from '../core/events';
import { str } from '../game/strings';

const box = (): HTMLElement | null => document.getElementById('wait');
/** Takes the waiting picture away as soon as the first scene is ready behind the ink. */
export function wake(): void { const gone = () => { const b = box(); if (!b) return; b.classList.add('gone'); setTimeout(() => b.remove(), 1000); }; bus.once('scene:backdrop', gone); bus.once('scene:enter', gone); }
export function trouble(): void { const b = box(); if (b) b.replaceChildren(Object.assign(document.createElement('div'), { textContent: str('sys.nogl'), style: 'max-width:26em;text-align:center;padding:0 1.4em' })); }
