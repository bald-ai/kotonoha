/**
 * The game-wide event bus.
 *
 *   const off = bus.on('word:named', (e) => play('chime', e.word));
 *   bus.emit('word:named', { word: '木', scene: 'trailhead' });
 *
 * Add your own events from your own file, no need to touch this one:
 *
 *   declare module '../core/events' { interface Events { 'tag:hung': { tag: string; word: string } } }
 */
import type { Flag } from './store';

export interface Events {
  /** The first click, tap or key press. Start audio here. */
  gesture: undefined;
  /** A scene is on stage and playable. */
  'scene:enter': { id: string; from: string | null };
  /** A scene will run behind the title screen: no music, no title card, no input. Time to put everything where it belongs, before its first picture is made ready. 'scene:enter' follows when app.begin() is called. */
  'scene:backdrop': { id: string };
  /** The picture behind the title screen is ready, the ink opens now. */
  'scene:ready': { id: string };
  /** About to leave (the ink is closing). */
  /** cut = without the empty sheet in between. */
  'scene:leave': { id: string; to: string; cut?: boolean };
  /** A word was understood and its colour starts to flood out. */
  'word:named': { word: string; scene: string; at: readonly [number, number, number] };
  /** A story flag changed. */
  flag: { key: string; value: Flag };
  /** The pointer is over an interactable, or over none (null). */
  hover: { id: string | null };
  /** The player clicked an interactable (acknowledged at once, before walking there). */
  'use:start': { id: string };
  /** The player clicked the ground. */
  /** thing: something of the scenery was clicked there; she turns to it when she has arrived. */
  'walk:click': { x: number; y: number; z: number; thing?: readonly [number, number, number] };
  /** A cutscene that may be skipped starts / ends: show a small "skip". app.skip() runs it to its end at once. */
  cutscene: { on: boolean };
  /** An action key: 'menu' (Esc), 'book' (B/J), 'hint' (H), 'use' (Enter/Space/E). */
  action: { name: 'menu' | 'book' | 'hint' | 'use' | 'skip' | 'how' };
  /** Something made a sound. The audio module turns names into sounds. */
  sfx: { name: string; at?: readonly [number, number, number]; gain?: number; rate?: number };
  /** A foot touches the ground. */
  step: { who: string; surface: string; x: number; z: number };
  /** Game hidden / shown again. */
  pause: undefined;
  resume: undefined;
  resize: { w: number; h: number };
}

type Fn<T> = (e: T) => void;

export class Bus {
  private map = new Map<string, Fn<never>[]>();
  on<K extends keyof Events>(name: K, fn: Fn<Events[K]>): () => void {
    let l = this.map.get(name);
    if (!l) this.map.set(name, (l = []));
    l.push(fn as Fn<never>);
    return () => { const i = l.indexOf(fn as Fn<never>); if (i >= 0) l.splice(i, 1); };
  }
  once<K extends keyof Events>(name: K, fn: Fn<Events[K]>): () => void {
    const off = this.on(name, (e) => { off(); fn(e); });
    return off;
  }
  emit<K extends keyof Events>(name: K, ...e: Events[K] extends undefined ? [] : [Events[K]]): void {
    const l = this.map.get(name);
    if (!l || !l.length) return;
    for (const fn of l.slice()) { try { (fn as Fn<unknown>)(e[0]); } catch (err) { console.error(`event "${name}"`, err); } }
  }
}
export const bus = new Bus();
