/**
 * What every part of the interface shares: the page layers, the game's clock, sounds, keys and settings.
 * `Stage` is the small piece of App the interface really uses, so the lab (demo/lab.ts) can run without the 3D world.
 */
import { audio, type Sfx, type SfxOpts } from '../audio/index.ts';
import type { GamePort } from '../game/ports';
import { el, rem } from './dom';
import { Pins } from './pins';

export interface Stage {
  readonly ui: HTMLElement;
  readonly width: number;
  readonly height: number;
  readonly cam: { project(x: number, y: number, z: number, out: { x: number; y: number }): boolean; pixelsPerMetre(x: number, y: number, z: number): number };
  readonly late: ((dt: number) => void)[];
  readonly script: { wait(s: number): Promise<void>; after(s: number, fn: () => void): () => void; tween(s: number, fn: (k: number) => void): Promise<void> };
  readonly input: { lock(name: string): () => void; readonly touch: boolean };
  readonly mood: { num(k: 'night'): number };
  readonly frames: number;
  /** The camera that goes nearer (core/lens.ts): it is told how much of the lower edge is covered. */
  readonly lens?: { foot: number };
  hold(name: string): () => void;
}

/** Keys go to whatever was opened last. A handler returns true when it used the key; then the world never hears of it. */
type KeyFn = (e: KeyboardEvent) => boolean | void;
const keys: KeyFn[] = [];
let listening = false;
/** (A function of its own: what listens to the window for ever keeps everything in memory that stands beside it, here the first handler.) */
function listen(): void {
  if (listening) return; listening = true;
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    for (let i = keys.length - 1; i >= 0; i--) if (keys[i](e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  }, true);
}
export function onKeys(fn: KeyFn): () => void {
  listen();
  keys.push(fn);
  return () => { const i = keys.indexOf(fn); if (i >= 0) keys.splice(i, 1); };
}
export const typing = (e: KeyboardEvent): boolean => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;

export class Desk {
  /** Things that hang on points of the world. */ readonly world = el('div', 'ly world');
  /** Notebook mark, bag, menu mark, narrator. */ readonly play = el('div', 'ly play');
  /** Pages that cover the picture. */ readonly full = el('div', 'ly full');
  readonly pins: Pins;
  constructor(readonly stage: Stage, readonly game: GamePort) {
    stage.ui.append(this.world, this.play, this.full);
    this.pins = new Pins(stage, this.world);
  }
  /** Seconds of game time: tests stop the clock and turn it by hand. */
  wait(s: number): Promise<void> { return this.stage.script.wait(s); }
  after(s: number, fn: () => void): () => void { return this.stage.script.after(s, fn); }
  sfx(name: Sfx, o?: SfxOpts): void { audio.sfx(name, o); }
  private readonly feet = new Map<string, number>();
  /**
   * Something lies along the edge of the picture now, `rem` tall (0 = gone again): speech, labels and slips in the world keep off it.
   * 'line' is the narrator's sheet: at the lower edge, but at the upper one while a question is open below ('high': always up there).
   */
  reserve(name: 'line' | 'high' | 'fan' | 'strip' | 'spell', rem: number): void {
    if (rem) this.feet.set(name, rem); else this.feet.delete(name);
    if (name === 'line') this.play.classList.toggle('lined', rem > 0); // a nudge makes room for the narrator
    this.edges();
  }
  private question = false;
  /** A question is open (the fan, the spelling board, a choice). */
  asking(on: boolean): void { this.question = on; this.play.classList.toggle('asking', on); this.edges(); }
  private edges(): void {
    let most = 0; for (const [n, v] of this.feet) if (n !== 'line' && n !== 'high') most = Math.max(most, v);
    if (this.stage.lens) this.stage.lens.foot = most && this.stage.height ? (most * rem()) / this.stage.height : 0;
    const line = this.feet.get('line') ?? 0, up = Math.max(this.feet.get('high') ?? 0, this.question ? line : 0);
    this.pins.foot = most + (line && !this.question ? line + 2.7 : 0); this.pins.head = up && up + 1.9;
  }
  /** Every element that should fade in needs one frame without the class first. */
  show(e: HTMLElement, cls = 'on'): void { void this.wait(0).then(() => { e.classList.add(cls); }); }
}

/** How tall the narrator's sheet is, in rem: one line of text, or two. */
export const sheetTall = (text: string): number => (text.length > 64 ? 5.3 : 3.4);
/** How long somebody needs to read a line: calm, for a reader whose first language is another one. */
export const readingTime = (text: string): number => 1.6 + text.length * 0.062;
