/**
 * The sound workshop: everything that computes samples, behind a message interface. It normally lives in a Worker (worker.ts). If a page is not allowed
 * to start one, index.ts runs the same class on the main thread in slices of a few milliseconds.
 */
import { piece } from './cues.ts';
import type { SceneMusic } from './names.ts';
import { BLOCK, Orchestra, Rack } from './orchestra.ts';
import { LOOP_SOUNDS, SOUNDS, brushLoop } from './sfx.ts';
import { impulse, type SpaceId } from './space.ts';
import { THEMES } from './themes/index.ts';

/** Samples per second of everything we make. */
export const RATE = 48000;
/** One piece of streamed music: about a third of a second, four channels (dry left/right, room left/right) one after the other. */
export const CHUNK = 16384;

export type Ask =
  | { t: 'deck'; id: number; scene: SceneMusic; layers: number; mood: string; near: string; folk: number; seed: number; heat: number }
  | { t: 'set'; id: number; layers?: number; mood?: string; near?: string; folk?: number; heat?: number }
  | { t: 'drop'; id: number }
  | { t: 'pull'; id: number; buf?: ArrayBuffer }
  | { t: 'room'; space: SpaceId }
  | { t: 'sound'; key: string; take: number }
  | { t: 'loop'; name: string }
  /** See piece() in cues.ts for the keys. */
  | { t: 'piece'; key: string };
export type Answer =
  | { t: 'chunk'; id: number; buf: ArrayBuffer }
  | { t: 'room'; space: SpaceId; ch: Float32Array<ArrayBuffer>[] }
  | { t: 'sound'; key: string; take: number; ch: Float32Array<ArrayBuffer>[] }
  | { t: 'loop'; name: string; ch: Float32Array<ArrayBuffer>[] }
  | { t: 'piece'; key: string; ch: Float32Array<ArrayBuffer>[] };

/** Lower goes first: music that is about to be needed, then what somebody just asked for, then stock for later. */
const URGENT: Record<Ask['t'], number> = { deck: 0, set: 0, drop: 0, pull: 0, room: 1, sound: 2, loop: 3, piece: 4 };
interface Job { p: number; g: Generator<void, void, void> }

export class Core {
  private rack = new Rack(RATE); private decks = new Map<number, Orchestra>(); private b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK)); private jobs: Job[] = []; private send: (a: Answer, move: ArrayBuffer[]) => void;
  constructor(send: (a: Answer, move: ArrayBuffer[]) => void) { this.send = send; }

  /** soon: somebody is waiting for it right now. */
  ask(q: Ask, soon = false): void {
    if (q.t === 'drop') { this.decks.delete(q.id); return; }
    const j = { p: URGENT[q.t] - (soon ? 1.5 : 0), g: this.make(q) }; let i = this.jobs.length; while (i > 0 && this.jobs[i - 1].p > j.p) i--; this.jobs.splice(i, 0, j);
  }
  /** Work for about ms milliseconds. Returns false when there is nothing left to do. */
  run(ms: number): boolean { const end = performance.now() + ms; do { const j = this.jobs[0]; if (!j) return false; if (j.g.next().done) this.jobs.splice(this.jobs.indexOf(j), 1); } while (performance.now() < end); return this.jobs.length > 0; }

  private *make(q: Ask): Generator<void, void, void> {
    if (q.t === 'pull') {
      const o = this.decks.get(q.id); if (!o) return; const buf = q.buf ?? new ArrayBuffer(CHUNK * 16), out = [0, 1, 2, 3].map((k) => new Float32Array(buf, k * CHUNK * 4, CHUNK)), b = this.b;
      for (let i = 0; i < CHUNK; i += BLOCK) { o.render(b[0], b[1], b[2], b[3]); for (let k = 0; k < 4; k++) out[k].set(b[k], i); if (i % (BLOCK * 8) === 0) yield; }
      if (this.decks.get(q.id) === o) this.send({ t: 'chunk', id: q.id, buf }, [buf]);
    } else if (q.t === 'deck') { const o = new Orchestra(THEMES[q.scene], RATE, this.rack, { seed: q.seed, layers: q.layers, mood: q.mood, folk: q.folk }); o.mood(q.mood, q.near); o.intensity(q.heat); this.decks.set(q.id, o); }
    else if (q.t === 'set') { const o = this.decks.get(q.id); if (o) { if (q.layers !== undefined) o.layers(q.layers); if (q.mood !== undefined) o.mood(q.mood, q.near); if (q.folk !== undefined) o.folk(q.folk); if (q.heat !== undefined) o.intensity(q.heat); } }
    else if (q.t !== 'drop') {
      const ch: Float32Array<ArrayBuffer>[] = q.t === 'room' ? impulse(q.space, RATE) : q.t === 'sound' ? sound(q.key, q.take) : q.t === 'loop' ? (q.name === 'brush' ? brushLoop(RATE) : LOOP_SOUNDS[q.name as 'wind'](RATE)) : yield* piece(q.key, RATE, this.rack);
      this.send({ ...q, ch } as Answer, ch.map((c) => c.buffer));
    }
  }
}
function sound(key: string, take: number): Float32Array<ArrayBuffer>[] { const s = SOUNDS[key]; if (!s) return [new Float32Array(1)]; const r = s.make(RATE, take); return r.stereo ? [r.l, r.r] : [r.l]; }
