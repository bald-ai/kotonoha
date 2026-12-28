/**
 * The sound workshop: everything that computes samples, behind a message interface. It normally lives in a Worker (worker.ts). If a page is not allowed
 * to start one, index.ts runs the same class on the main thread in slices of a few milliseconds.
 */
import { Behind, echo, type Echo } from './behind.ts';
import { piece } from './cues.ts';
import { smooth } from './dsp.ts';
import type { SceneMusic } from './names.ts';
import { BLOCK, Orchestra, players, Rack } from './orchestra.ts';
import { LOOP_SOUNDS, SOUNDS, brushLoop } from './sfx.ts';
import { impulse, type SpaceId } from './space.ts';
import { THEMES } from './themes/index.ts';

/** Samples per second of everything we make. */
export const RATE = 48000;
/** … when the page itself has to do the work, because it may not have a worker: half the samples, a smaller band (LIGHT_PLAYERS), one room. */
export const LIGHT = 24000;
const LIGHT_PLAYERS = 9;
/** One piece of streamed music: about a third of a second, left and then right, with its room behind it. */
export const CHUNK = 16384;

export type Ask =
  | { t: 'deck'; id: number; scene: SceneMusic; layers: number; mood: string; near: string; folk: number; seed: number; heat: number }
  | { t: 'set'; id: number; layers?: number; mood?: string; near?: string; folk?: number; heat?: number }
  | { t: 'drop'; id: number }
  | { t: 'pull'; id: number; buf?: ArrayBuffer }
  /** Are you still there? */
  | { t: 'ping' }
  | { t: 'room'; space: SpaceId }
  /** Instruments and room of a music are made before anybody asks for the first note. */
  | { t: 'warm'; scene: SceneMusic }
  | { t: 'sound'; key: string; take: number; /** another take of something that is there already: when there is nothing better to do */ more?: boolean }
  | { t: 'loop'; name: string }
  /** See piece() in cues.ts for the keys. */
  | { t: 'piece'; key: string };
export type Answer =
  | { t: 'pong' }
  | { t: 'chunk'; id: number; buf: ArrayBuffer }
  | { t: 'room'; space: SpaceId; ch: Float32Array<ArrayBuffer>[] }
  | { t: 'sound'; key: string; take: number; ch: Float32Array<ArrayBuffer>[] }
  | { t: 'loop'; name: string; ch: Float32Array<ArrayBuffer>[] }
  | { t: 'piece'; key: string; ch: Float32Array<ArrayBuffer>[] };

/** Lower goes first: music that is about to be needed, then what somebody just asked for, then stock for later. */
const URGENT: Record<Ask['t'], number> = { deck: 0, set: 0, drop: 0, pull: 0, ping: 0, room: 1, warm: 1, sound: 2, loop: 3, piece: 4 };
interface Job { p: number; q: Ask; g: Generator<void, void, void> }

type Start = Extract<Ask, { t: 'deck' }>;
interface Deck { o: Orchestra; room: Behind; q: Start }

export class Core {
  private rack: Rack; private decks = new Map<number, Deck>(); private echoes = new Map<SpaceId, Echo>(); private b = [0, 1, 2, 3].map(() => new Float32Array(BLOCK)); private send2 = [new Float32Array(CHUNK), new Float32Array(CHUNK)]; private jobs: Job[] = []; private send: (a: Answer, move: ArrayBuffer[]) => void;
  constructor(send: (a: Answer, move: ArrayBuffer[]) => void, readonly rate = RATE) { this.send = send; this.rack = new Rack(rate); }

  /** The echoes of a place, for the music. Two places are remembered. */
  private echo(id: SpaceId, ir?: ReturnType<typeof impulse>): Echo { let e = this.echoes.get(id); if (!e) { this.echoes.set(id, (e = echo(ir ?? impulse(id, this.rate), CHUNK))); for (const k of this.echoes.keys()) if (this.echoes.size > 2) this.echoes.delete(k); } return e; }
  /** The same room for steps, voices and cues, which the page has to do by itself: only its first second or so. */
  private room(id: SpaceId): Float32Array<ArrayBuffer>[] { const ir = impulse(id, this.rate), n = Math.min(ir[0].length, Math.round(1.25 * this.rate)), f = Math.round(0.6 * this.rate); this.echo(id, ir); return n === ir[0].length ? ir : ir.map((x) => { const y = x.slice(0, n); for (let i = 0; i < f; i++) y[n - 1 - i] *= smooth(i / f); return y; }); }

  /** soon: somebody is waiting for it right now. (Then a loop goes before the rooms, and a cue before the stock of effects.) */
  ask(q: Ask, soon = false): void {
    if (q.t === 'drop') { this.decks.delete(q.id); return; } if (q.t === 'ping') { this.send({ t: 'pong' }, []); return; }
    const j = { p: q.t === 'sound' && q.more ? 5 : URGENT[q.t] - (!soon ? 0 : q.t === 'loop' ? 2.4 : q.t === 'piece' ? 2.6 : 1.5), q, g: this.make(q) }; let i = this.jobs.length; while (i > 0 && this.jobs[i - 1].p > j.p) i--; this.jobs.splice(i, 0, j);
  }
  /** Work for about ms milliseconds. Returns false when there is nothing left to do. */
  run(ms: number): boolean { const end = performance.now() + ms; do { const j = this.jobs[0]; if (!j) return false; let done: boolean | undefined; try { done = j.g.next().done; } catch (e) { done = true; this.broken(j.q, e); } if (done) this.jobs.splice(this.jobs.indexOf(j), 1); } while (performance.now() < end); return this.jobs.length > 0; }

  /** A recipe that breaks must never take the music with it: whoever waits for it gets silence, and an orchestra begins again. */
  private broken(q: Ask, e: unknown): void {
    console.warn('audio:', q, e); if (q.t === 'pull') { const buf = new ArrayBuffer(CHUNK * 8), d = this.decks.get(q.id); if (!d) return; try { this.decks.set(q.id, this.deck({ ...d.q, seed: d.q.seed + 1 })); } catch { /* then it stays as it is */ } this.send({ t: 'chunk', id: q.id, buf }, [buf]); }
    else if (q.t === 'sound' || q.t === 'loop' || q.t === 'piece' || q.t === 'room') { const ch = [new Float32Array(1), new Float32Array(1)]; this.send({ ...q, ch } as Answer, ch.map((c) => c.buffer)); }
  }
  private deck(q: Start): Deck {
    const o = new Orchestra(THEMES[q.scene], this.rate, this.rack, { seed: q.seed, layers: q.layers, mood: q.mood, folk: q.folk, most: this.rate < RATE ? LIGHT_PLAYERS : 99 }); o.mood(q.mood, q.near); o.intensity(q.heat); return { o, q, room: new Behind(this.echo(this.rate < RATE ? 'room' : THEMES[q.scene].space)) };
  }
  private *make(q: Ask): Generator<void, void, void> {
    if (q.t === 'pull') {
      const d = this.decks.get(q.id); if (!d) return; const { o } = d, buf = q.buf ?? new ArrayBuffer(CHUNK * 8), out = [0, 1].map((k) => new Float32Array(buf, k * CHUNK * 4, CHUNK)), to = [...out, ...this.send2], b = this.b;
      for (let i = 0; i < CHUNK; i += BLOCK) { o.render(b[0], b[1], b[2], b[3]); for (let k = 0; k < 4; k++) to[k].set(b[k], i); if (i % (BLOCK * 8) === 0) yield; }
      d.room.run(to[2], to[3], out[0], out[1]); let sum = 0; for (let i = 0; i < CHUNK; i += 64) sum += out[0][i] + out[1][i]; if (!Number.isFinite(sum)) { out[0].fill(0); out[1].fill(0); this.decks.set(q.id, this.deck(d.q)); } // (it never happened; if it does, the music begins again)
      if (this.decks.has(q.id)) this.send({ t: 'chunk', id: q.id, buf }, [buf]);
    } else if (q.t === 'warm') {
      const th = THEMES[q.scene]; for (const k of players(th)) { const d = th.parts[k]; if (d.in.startsWith('drum:')) { this.rack.get(d.in.slice(5)); yield; } }
      const { o } = this.deck({ t: 'deck', id: 0, scene: q.scene, layers: 99, mood: '', near: '', folk: 8, seed: 1, heat: 0.5 }), { b } = this; for (let i = 0; i < CHUNK; i += BLOCK) { o.render(b[0], b[1], b[2], b[3]); if (i % (BLOCK * 8) === 0) yield; }
    } else if (q.t === 'deck') this.decks.set(q.id, this.deck(q));
    else if (q.t === 'set') { const o = this.decks.get(q.id)?.o; if (o) { if (q.layers !== undefined) o.layers(q.layers); if (q.mood !== undefined) o.mood(q.mood, q.near); if (q.folk !== undefined) o.folk(q.folk); if (q.heat !== undefined) o.intensity(q.heat); } }
    else if (q.t !== 'drop' && q.t !== 'ping') {
      const ch: Float32Array<ArrayBuffer>[] = q.t === 'room' ? this.room(q.space) : q.t === 'sound' ? sound(q.key, q.take, this.rate) : q.t === 'loop' ? (q.name === 'brush' ? brushLoop(this.rate) : LOOP_SOUNDS[q.name as 'wind'](this.rate)) : yield* piece(q.key, this.rate, this.rack);
      for (const c of ch) for (let i = 0; i < c.length; i++) if (c[i] !== c[i]) c[i] = 0; // whatever happens in a recipe: nothing that is not a number may reach a reverb, it would never leave it again
      this.send({ ...q, ch } as Answer, ch.map((c) => c.buffer));
    }
  }
}
function sound(key: string, take: number, rate: number): Float32Array<ArrayBuffer>[] { const s = SOUNDS[key]; if (!s) return [new Float32Array(1)]; const r = s.make(rate, take); return r.stereo ? [r.l, r.r] : [r.l]; }
