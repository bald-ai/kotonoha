/**
 * Everything the game can ask of music and sound. All of it is synthesised by our own code; nothing here ever throws, and every call is a
 * no-op while (or if) there is no sound, so callers never need to check.
 *
 *   audio.init()                       once at start-up. Sound begins with the player's first click, tap or key.
 *   audio.scene('grove')               the music of a place; the old one fades out under it. scene(null) = no music
 *   audio.layers(2, 6)                 2 of 6 words are back: that share of the instruments plays. 0 = wind, paper and one lonely line
 *   audio.mood('night')                some places have several (list in docs/AUDIO.md); 'spring+winter' plays two at once, a second word says which one is near
 *   audio.folk(3)                      three stone people have their word back: the stone tune of Act I has three notes
 *   audio.cue('word')                  a short phrase in the key of the place; the theme steps back for it
 *   audio.beat('か')                    the note of one kana, always the same one; a word is a small tune, te-ga-mi is D A B
 *   audio.tune('アナタへ', 'all')        a whole word or name: 'box' = music box, 'all' = everybody
 *   audio.read(12, 'stone')            word 12 of the letter: the whole letter is one melody, played at her speed
 *   audio.sfx('step', { on: 'snow' })  one sound; pan it with { pan: x } where x = -1..1 across the screen
 *   audio.yes(2, 3, { pan })           a leaf has found its place, the second of three: tok, and two notes, a step higher every time. No: audio.sfx('no', { pan })
 *   audio.loop('river', 0.8)           a sound that stays until you set it to 0
 *   audio.brush(speed)                 every frame while the brush is on the paper, speed 0..1; brush(0) or a pause lifts it
 *   audio.intensity(0.3)               0 = calm (writing, reading), 0.5 = normal, 1 = excited
 *   audio.hush(0, 0.4)                 music and loops fall silent (the wind stops); hush(1) lets them come back
 *   audio.settings({ music: 0.6 })     change and/or read volumes; the game saves them
 *
 * How it runs: a worker renders the music a second ahead, in pieces of a third of a second, and all effects into buffers; the page only schedules them.
 */
import { TUNED, WHOLE, bandOf, ladderOf } from './cues.ts';
import { CHUNK, Core, LIGHT, RATE, type Answer, type Ask } from './core.ts';
import type { AudioSettings, Cue, Loop, SceneMusic, Sfx, SfxOpts, Touch } from './names.ts';
import { LIFE, Flock, type Call } from './life.ts';
import { SOUNDS } from './sfx.ts';
import type { SpaceId } from './space.ts';
import type { EXTRA, Giver } from './read.ts';
import { READ } from './read.ts';
import { KANA, NEEDS } from './needs.ts';
import { LAYERS, THEMES } from './themes/index.ts';
import { lasts, tuneOf } from './tunes.ts';
import workerSource from './worker.ts?worker';
import { STEPS, rungOf } from './yesno.ts';
export type { AudioSettings, Cue, Ground, Loop, SceneMusic, Sfx, SfxOpts, Voice } from './names.ts';

/** Under every piece of music hangs a net: it fades out in its last NET seconds, unless the next one arrives in time and takes that back. So a busy machine makes a pause, never a crack. */
const NET = 0.05;
/** What moves a little while a yes is heard: it stays, but far behind. */
const SMALL = /^(foxhop|foxstep|fox|flutter|leaf|page|whoosh|wings|sparkle|step:\w+|say:\w+)$/, OWN = /^(lock|near|no|take|caught|lift|glow|hover|click|inkdrop|touch:\w+)$/;
const RUSH = 10; // from this speed on (audio.hurry) a film is not hurried but skipped
const AHEAD = 5, DEEP = 12;  // pieces of music in the pipe: 1.7 seconds, so that a page that builds a place cannot starve it; on a machine that stalls the pipe grows to 4 seconds
const STOCK_MB = 32, PIECES_MB = 40, LOOPS_KEPT = 6; // effect buffers and made-to-order pieces kept in memory; endless sounds that are not playing (2 to 4 MB each)
const loud = (v: number): number => Math.max(0, Math.min(1, v)) ** 1.6;
/** The last fader. With the settings as they come, a full orchestra stands at about -18 LUFS, like other things she plays in the evening (measured: tools/audio-hear.mjs). */
const BEND = 0.65, ROOM = 0.17;
const WIDE = 4, MASTER = 1.84, EFFECTS = 0.8, WHITE = 0.8, AIR = 1.4; // things she does lie a little behind the music, and a little more in the white world, where the music is thin; rivers and wind (AIR, on top of EFFECTS) stay where they were measured

/** How far the theme steps back for a cue, and for how long. */
const DUCK: Record<Cue, [level: number, sec: number]> = {
  found: [0.6, 1], word: [0.16, 9], solved: [0.2, 3.7], tegami: [0.4, 2], fox: [0.55, 1], act: [0, 11], secret: [0.6, 1.4], colour: [0.2, 4.4], gather: [0, 11], wind: [0, 14], wave: [0, 9], refold: [0, 3], fold: [0.25, 3.4], onetree: [0, 7], warm: [0, 5.6], nightfall: [0.08, 5], eyes: [0, 2.4], forest: [0, 8], ride: [0.15, 3], almost: [0, 10], dear: [0, 5], blossom: [0, 13.5], breakfast: [0, 9.5], signs: [0, 14], lampline: [0, 10.5], endless: [0, 3.4], umbrellas: [0, 24], steps: [0, 11],
  deep: [0, 6], moon: [0.15, 7], scale: [0, 7], treelight: [0, 12.5], name: [0, 14], shrink: [0, 4], climb: [0, 7], sunrise: [0, 14], twist: [0, 6], unfold: [0, 7], delivered: [0, 7], reply: [0, 8], whole: [0, 8],
};
/** One reward at a time: a small piece that is asked for while a greater one has only just begun is not played (a word on top of the first chord of the game, a find on top of a flood of colour). Its place in the order. */
const RANK: Partial<Record<Cue, number>> = { found: 0, fox: 0, word: 1, tegami: 1, secret: 1, colour: 2, solved: 2 }, rank = (q: Cue): number => RANK[q] ?? 3;
/** … and for how many seconds it is only just beginning. */
const fresh = (q: Cue): number => (q === 'word' ? 2 : rank(q) ? 0.7 * DUCK[q][1] : 0.8);
/** The cues of single moments, in the order in which a place comes to them. Two are always ready; when one has been heard the next is made (a big one takes as much memory as twenty notes of signs). */
const SOON: Partial<Record<SceneMusic, Cue[]>> = { title: ['wind'], prologue: ['wind', 'wave', 'fold'], trailhead: ['act', 'onetree', 'warm'], shrine: ['nightfall', 'eyes'], grove: ['forest'], terraces: ['ride', 'almost', 'dear'], gate: ['steps', 'dear'], ferry: ['act', 'moon', 'deep'], theatre: ['moon'], finale: ['moon'], cablecar: ['act'], weather: ['lampline'], bamboo: ['signs'], nighttrain: ['endless'], lostfound: ['umbrellas'], teahouse: ['breakfast'], market: ['scale', 'treelight', 'name'], seasons: ['act'], steles: ['shrink', 'climb', 'sunrise'], elders: ['twist'], tree: ['fold', 'unfold', 'act', 'delivered', 'dear', 'blossom', 'whole', 'refold'] };
const BASIC: Cue[] = ['found', 'solved', 'tegami', 'fox', 'secret', 'colour'];
/** Effects every scene uses; everything else is made the first time a scene asks for it. */
const STOCK = ['answer:no', 'answer:later', 'answer:asleep', 'answer:full', 'answer:dark', 'touch:paper', 'touch:wood', 'touch:stone', 'step:paper', 'step:snow', 'step:stone', 'step:wood', 'step:grass', 'step:leaves', 'foxstep', 'fox', 'fold', 'ear', 'leaf', 'page', 'hang', 'unhang', 'click', 'hover', 'open', 'close', 'tick', 'inkdrop', 'brushdown', 'brushup', 'say:stone', 'say:river', 'say:lantern', 'say:fox', 'plip', 'flood', 'fuse', 'stamp', 'lock', 'take', 'caught', 'lift', 'near', 'no', 'card', 'keep', 'strike', 'line', 'glow'];

interface Deck { id: number; scene: SceneMusic; g: GainNode; /** see chunk() */ net: GainNode; at: number; /** pieces in the pipe, pieces that have come */ n: number; got: number; free: AudioBuffer[]; spare: ArrayBuffer[]; /** when the last pieces came */ times: number[]; dead: boolean; /** what happens when its first piece has come */ first?: () => void; /** pieces that are laid out */ line: Piece[]; /** held in the middle of a bar: what is still to be played, and how many pieces have to be asked for afterwards */ kept?: { b: AudioBuffer; off: number }[]; owed: number }
interface Piece { s: AudioBufferSourceNode; b: AudioBuffer; at: number; off: number }
interface Room { id: SpaceId; in: GainNode; out: GainNode; nodes: AudioNode[] }
/** Seconds of reverb one ConvolverNode gets. The browser prepares it on the main thread in one go: 0.25 s takes 2 ms, from 0.28 s on it starts threads of its own for it and takes 12, 40, 100 (measured in Chrome). */
const TAIL = 0.25;
interface Shelf { a: (AudioBuffer | undefined)[]; asked: Set<number>; used: number; bytes: number; last: number; at: number; /** how often it was heard just now, and in the last minutes */ often: number; long: number; pitch: number; /** its last fader, for cut() */ now?: GainNode }

/** What is heard in the first seconds after her very first click. */
const FIRST = ['click', 'ding', 'light', 'leaf', 'page', 'sparkle'];

class Engine {
  set: AudioSettings = { music: 0.8, sfx: 0.9, muted: false };
  private on = false; private ctx?: AudioContext; private post?: (q: Ask, soon?: boolean, move?: Transferable[]) => void;
  private master!: GainNode; private fx!: GainNode; private fxRoom!: GainNode; private music!: GainNode; private duck!: GainNode; private still!: GainNode; private quill!: GainNode; private air!: GainNode; private loops!: GainNode; private roomIn!: GainNode; private rooms: Room[] = []; private irs = new Map<SpaceId, AudioBuffer>();
  private deck?: Deck; private ids = 0; private want: { scene: SceneMusic | null; layers: number; mood: string; near: string; folk: number; heat: number } = { scene: null, layers: 99, mood: '', near: '', folk: 8, heat: 0.5 };
  private shelf = new Map<string, Shelf>(); private bytes = 0; private late = new Map<string, () => void>(); private pieces = new Map<string, AudioBuffer>(); private heap = 0; private playing?: GainNode; private asked = new Set<string>(); private step = 0; private act = ''; private hidden = false;
  private live = new Map<Loop, { g: GainNode; src: AudioBufferSourceNode[] }>(); private loopWant = new Map<Loop, number>(); private loopBuf = new Map<string, AudioBuffer[]>();
  private hand?: { src: AudioBufferSourceNode; bp: BiquadFilterNode; g: GainNode; pan: StereoPannerNode }; private handAt = 0; private handTimer = 0;
  private rate = RATE;
  /** For tests and the performance page. */
  stats = { gaps: 0, chunks: 0, worker: false, ahead: 0, main: 0 };

  init(o?: Partial<AudioSettings>): void {
    if (o) Object.assign(this.set, o); if (this.on || typeof window === 'undefined') return; if (!(window.AudioContext ?? (window as { webkitAudioContext?: unknown }).webkitAudioContext)) return; this.on = true;
    if (!this.post) this.startWorkshop(); this.room(this.space()); for (const k of STOCK) this.fetch(k); this.soon(this.want.scene); if (this.next !== this.want.scene) this.soon(this.next); // (a place may have asked for its music before)
    const go = (): void => { if (!this.ctx) this.build(); const c = this.ctx; if (!c) return; if (c.state !== 'running' && !this.hidden) void c.resume().then(() => { if (c.state === 'running') off(); }, () => {}); else off(); };
    const ev = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'], add = (): void => { for (const e of ev) window.addEventListener(e, go, { capture: true, passive: true }); }, off = (): void => { for (const e of ev) window.removeEventListener(e, go, { capture: true }); };
    add(); this.relisten = add;
    document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; const c = this.ctx; if (!c) return; if (this.hidden) { this.level(); setTimeout(() => { if (this.hidden) void c.suspend().catch(() => {}); }, 140); } else { this.level(); this.relisten(); void c.resume().catch(() => {}); } /* (an iPad may refuse to go on by itself after a call or a locked screen: then her next touch wakes the sound, and it is not at zero) */ });
  }
  private relisten: () => void = () => {};

  /** The cover is up and she looks at it: what the first seconds after her click need is made now. Everything else waits for init(), so that the picture that is still opening keeps the processor. */
  ready(first: boolean): void {
    if (this.post || typeof window === 'undefined' || !(window.AudioContext ?? (window as { webkitAudioContext?: unknown }).webkitAudioContext)) return; this.startWorkshop();
    for (const k of first ? FIRST : ['click']) this.fetch(k, true);
    if (first) { for (const name of ['wind', 'snow'] as const) { this.asked.add('loop' + name); this.post!({ t: 'loop', name }, true); } this.prepare('stroke/home/z', true); for (const i of [0, 1, 2, 'over', 3, 4, 7, 5, 6] as const) this.prepare(`read/${i}/${typeof i === 'number' ? READ[i].who : 'lantern'}`, i === 0 || i === 1 || i === 2); this.fetch('breathe'); this.fetch('bell'); /* (the first line of the letter, word by word, and what else is to be heard round it) */ }
    this.room(this.space()); const s = this.want.scene; if (s && !this.warmed.has(s)) { this.warmed.add(s); this.post!({ t: 'warm', scene: s }); }
  }
  /** The first page of all: one chord with her click, at once snow and wind, and no music before somebody says hold(false). The door says it with the click and the place says it when it begins: whatever the page still has to build in between, nobody sits in silence. */
  greet(): void {
    const now = performance.now(); if (now - this.met > 30000) this.perform('stroke/home/z', { gain: 1.2, room: 0.5, patience: 1.5, music: false }); this.met = now;
    this.hold(true); this.greeted = true; this.loop('snow', 1.2, 0.5); this.loop('wind', 0.5, 0.6);
  }
  /** The light at the top of the mountain. star(false): everything holds its breath, the last notes too (after 0.9 s it comes back by itself, whatever has become of the film). star(): the chord of her first click once more, wider, and after it the music begins. */
  star(on = true): void {
    const c = this.ctx; if (c && !this.hidden && !this.set.muted) { const g = this.master.gain, t = c.currentTime, full = MASTER / WIDE; g.cancelScheduledValues(t); if (on) g.setTargetAtTime(full, t, 0.004); else { g.setTargetAtTime(full * 0.06, t, 0.09); g.setTargetAtTime(full, t + 0.9, 0.06); } }
    if (on) this.perform('stroke/home/z', { gain: 1.25, room: 0.7, patience: 0.4, music: false });
  }
  private met = -1e9; private greeted = false;

  // ---- the workshop: a worker if we may have one, small slices of the main thread if not ----
  private startWorkshop(light = false): void {
    const got = (a: Answer): void => { const t = performance.now(); this.answer(a); this.stats.main = Math.max(this.stats.main, performance.now() - t); };
    const here = (): void => { this.rate = LIGHT; const core = new Core((a) => got(a), LIGHT); let busy = false; const pump = (): void => { busy = core.run(3); if (busy) setTimeout(pump, 5); }; this.stats.worker = false; this.post = (q, soon) => { core.ask(q, soon); if (!busy) { busy = true; setTimeout(pump, 0); } }; };
    if (light) return here();
    try {
      const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' })), w = new Worker(url); let ok = false; const sent: [Ask, boolean][] = [];
      w.onmessage = (e: MessageEvent<Answer>) => { if (!ok) { ok = true; sent.length = 0; URL.revokeObjectURL(url); } got(e.data); };
      w.onerror = (e) => { e.preventDefault(); if (ok) return; w.terminate(); here(); for (const [q, s] of sent) this.post!(q, s); };
      this.crew = w; this.stats.worker = true; this.post = (q, soon = false, move = []) => { if (!ok) sent.push([q, soon]); w.postMessage([q, soon], move); };
    } catch { here(); }
  }
  private crew?: Worker; private pings = 0; private answered = false; private revived = false;
  /** The workshop is asked every ten seconds whether it is still there. A system that is short of memory may take a worker away without a word, and then there would be no music for the rest of the evening: after fifty seconds of silence it is opened again, and if that does not help either (or if it never said anything), the page does the work itself. */
  private watch(): void {
    if (!this.stats.worker) return; const c = this.ctx; if (!c || this.hidden || c.state !== 'running') this.pings = 0; else if (this.pings > 4) this.reopen(); else if (this.pings++ === 0) this.post!({ t: 'ping' }); setTimeout(() => this.watch(), 10000);
  }
  private reopen(): void {
    this.crew?.terminate(); this.pings = 0; this.asked.clear(); this.warmed.clear(); this.late.clear(); for (const s of this.shelf.values()) s.asked = new Set(s.a.flatMap((b, i) => (b ? [i] : [])));
    this.startWorkshop(this.revived || !this.answered); this.revived = true; this.enter(this.space()); this.soon(this.want.scene, false); for (const [n, v] of this.loopWant) if (v > 0) this.loop(n, v); this.play(1);
  }
  private answer(a: Answer): void {
    this.answered = true; if (a.t === 'pong') { this.pings = 0; return; }
    if (a.t === 'chunk') return this.chunk(a.id, a.buf); if (a.t === 'room') { this.asked.delete(`room/${a.space}`); this.irs.set(a.space, this.buffer(a.ch)); if (this.ctx) this.enter(this.space()); return; }
    if (a.t === 'loop') { this.loopBuf.set(a.name, a.ch.map((c) => this.buffer([c]))); if (a.name !== 'brush') this.loop(a.name as Loop, this.loopWant.get(a.name as Loop) ?? 0); return; }
    const key = a.key, b = this.buffer(a.ch); if (a.t === 'piece') { const was = this.pieces.get(key); this.pieces.set(key, b); this.heap += b.length * b.numberOfChannels * 4 - (was ? was.length * was.numberOfChannels * 4 : 0); this.trim(key); } else { const s = this.shelfOf(a.key); s.a[a.take] = b; s.bytes += b.length * b.numberOfChannels * 4; this.bytes += b.length * b.numberOfChannels * 4; this.tidy(); }
    for (const w of a.t === 'sound' ? [key, `${key}#${a.take}`] : [key]) { const l = this.late.get(w); if (l) { this.late.delete(w); l(); } }
  }
  /**
   * Too much in memory, the one that was not used for longest goes first: what has been played and will hardly come again (the cue of one moment, the phrase of a word that is back, whether it was heard or not, a tune, a word of the
   * letter) and what belongs to another act; then the notes of signs that nobody says here; then cues of another act that nobody has heard yet; the notes that are said here go last of all.
   */
  private trim(key: string): void {
    const goes = (k: string, pass: number): boolean => {
      const [kind, name, act, , place] = k.split('/'), own = kind === 'cue' && name !== 'word' && !BASIC.includes(name as Cue), said = (/^(yes|card|stroke)$/.test(kind) && name === this.act) || (kind === 'beat' && act === this.act && (KANA[this.want.scene ?? 'title'] ?? '').includes(name)), away = kind !== 'read' && !said && (act !== this.act || (!!place && !!this.want.scene && place !== this.want.scene));
      return pass === 0 ? (own || kind === 'tune' || kind === 'read' ? this.played.has(k) : away || (name === 'word' && (this.played.has(k) || +k.split('/')[3] < this.share(this.count)))) : pass === 1 ? kind !== 'cue' && !said : pass === 2 ? own && away : said;
    };
    for (const pass of [0, 1, 2, 3]) for (const [k, x] of this.pieces) { if (this.heap < PIECES_MB * 1048576) return; if (k === key || !goes(k, pass)) continue; this.pieces.delete(k); this.asked.delete(k); this.played.delete(k); this.heap -= x.length * x.numberOfChannels * 4; }
  }
  private played = new Set<string>();
  private buffer(ch: Float32Array<ArrayBuffer>[]): AudioBuffer { const b = new AudioBuffer({ length: ch[0].length, numberOfChannels: ch.length, sampleRate: this.rate }); ch.forEach((c, i) => b.copyToChannel(c, i)); return b; }

  // ---- the desk ----
  private build(): void {
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; let c: AudioContext; try { c = new AC({ latencyHint: 'interactive', sampleRate: this.rate }); } catch { c = new AC(); }
      this.ctx = c; const gain = (v = 1): GainNode => { const g = c.createGain(); g.gain.value = v; return g; };
      // safety ceiling: a straight line up to BEND, then it bends and never passes BEND + ROOM = 0.85 (-1.4 dB, so that also the curve between two samples stays below -1). A curve of the browser goes from -1 to 1; this one stands for -WIDE to WIDE, so the fader before it is divided by WIDE
      const N = 2049, curve = new Float32Array(N); for (let i = 0; i < N; i++) { const x = ((i / (N - 1)) * 2 - 1) * WIDE, a = Math.abs(x); curve[i] = a <= BEND ? x : Math.sign(x) * (BEND + ROOM * Math.tanh((a - BEND) / ROOM)); }
      const top = c.createWaveShaper(); top.curve = curve; this.master = gain(0); this.master.connect(top).connect(c.destination);
      this.roomIn = gain(); this.fx = gain(); this.fx.connect(this.master); this.fxRoom = gain(); this.fxRoom.connect(this.roomIn); this.loops = gain(); this.air = gain(AIR); this.loops.connect(this.air).connect(this.fx);
      this.music = gain(); this.duck = gain(); this.still = gain(); this.quill = gain(); this.duck.connect(this.still).connect(this.quill).connect(this.music).connect(this.master); // (its room is in it already: behind.ts)
      c.onstatechange = () => { if (c.state !== 'running' && !this.hidden) this.relisten(); }; this.level(); this.quieten(0.01, this.guest === 'title'); this.enter(this.space()); this.play(); for (const [n, v] of this.loopWant) this.loop(n, v); this.watch();
    } catch { this.ctx = undefined; this.on = false; }
  }
  private to(p: AudioParam, v: number, sec: number): void { const t = this.ctx!.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, Math.max(0.004, sec / 4)); }
  private level(): void { if (!this.ctx) return; this.to(this.master.gain, this.set.muted || this.hidden ? 0 : MASTER / WIDE, 0.12); this.to(this.music.gain, loud(this.set.music) * 1.4, 0.15); const e = loud(this.set.sfx) * 1.18 * EFFECTS * (this.want.scene && this.want.layers === 0 ? WHITE : 1); this.to(this.fx.gain, e, 0.15); this.to(this.fxRoom.gain, e, 0.15); }
  private space(s: SceneMusic | null = this.want.scene): SpaceId { return this.rate < RATE ? 'room' : s ? THEMES[s].space : 'snow'; }
  /** Walk into another room: its reverb is put together piece by piece, then fades in while the old one rings out and is taken away. */
  private room(id: SpaceId): void { const k = `room/${id}`; if (this.irs.has(id) || this.asked.has(k)) return; this.asked.add(k); this.post!({ t: 'room', space: id }); }
  private enter(id: SpaceId): void {
    const c = this.ctx!; if (this.rooms[0]?.id === id) return; const ir = this.irs.get(id); if (!ir) { this.room(id); return; }
    const i = c.createGain(), out = c.createGain(), room: Room = { id, in: i, out, nodes: [i, out] }, n = Math.round(TAIL * this.rate); i.gain.value = 0; out.connect(this.master); this.rooms.unshift(room);
    const leave = (r: Room, ms: number): void => { this.to(r.in.gain, 0, 1.2); setTimeout(() => { for (const x of r.nodes) x.disconnect(); }, ms); };
    const piece = (k: number): void => {
      if (this.rooms[0] !== room) return leave(room, 100); const len = Math.min(n, ir.length - k * n), b = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: this.rate }), v = c.createConvolver(); for (let q = 0; q < 2; q++) b.copyToChannel(ir.getChannelData(q).subarray(k * n, k * n + len), q);
      v.normalize = false; v.buffer = b; let from: AudioNode = i; if (k) { const d = c.createDelay(8); d.delayTime.value = k * TAIL; i.connect(d); room.nodes.push(d); from = d; } from.connect(v).connect(out); room.nodes.push(v);
      if ((k + 1) * n < ir.length) { setTimeout(() => piece(k + 1), 25); return; }
      this.roomIn.connect(i); this.to(i.gain, 1, 1.2); for (const r of this.rooms) if (r !== room) leave(r, 7000); this.rooms = [room];
    };
    piece(0); for (const k of this.irs.keys()) if (this.irs.size > 2 && k !== id) this.irs.delete(k);
  }

  // ---- music ----
  scene(name: SceneMusic | null, o: { layers?: number; of?: number; mood?: string; fade?: number } = {}): void {
    const still = this.holds && (this.greeted || performance.now() - this.holdsAt < 120); this.hold(false); if (still && name) queueMicrotask(() => this.hold(true)); /* (a place may say in its start(), a moment before its music begins, that it waits) */ if (name) { this.quiet = false; this.lastPlace = name; } if (name === this.want.scene && this.deck) { if (o.layers !== undefined) this.layers(o.layers, o.of); if (o.mood !== undefined) this.mood(o.mood); return; }
    this.want.scene = name; this.entered = true; this.want.layers = o.layers === undefined ? 99 : share(o.layers, o.of); if (o.mood !== undefined || !knows(name, this.want.mood)) { this.want.mood = o.mood ?? (name ? THEMES[name].mood : '') ?? ''; this.want.near = ''; } this.step = this.count = o.layers ?? 0; this.rung = 0; this.of = o.of ?? 0; if (!this.on) return;
    if (!name && this.guest?.startsWith('act')) this.over(null); // (whoever asks for silence gets it)
    if (this.ctx) { this.enter(this.space()); if (!this.guest) this.play(o.fade); this.level(); } else if (name) this.room(this.space());
    if (name) { this.act = bandOf(name); this.soon(name, false); }
  }
  /** The place that comes next: its room, one take of every sound it uses (needs.ts) and its cues are made while the picture is still being built. */
  soon(name: SceneMusic | null | undefined, busy = true): void {
    if (!name) return; if (!this.on) { this.next = name; return; } if (busy && this.deck && this.deck.scene !== name) this.deepen(this.deck, 4); /* the page is going to build: more music in the pipe */ this.room(this.space(name)); if (!this.warmed.has(name)) { this.warmed.add(name); this.post!({ t: 'warm', scene: name }); }
    const own = SOON[name] ?? []; if (own[0] === 'act') { const g = this.between(name); if (g && !this.warmed.has(g)) { this.warmed.add(g); this.post!({ t: 'warm', scene: g }); this.room(this.space(g)); } } // a new act begins with its title, and the title with this
    for (const k of (NEEDS[name] ?? '').split(' ')) { if (!SOUNDS[k]) continue; const s = this.shelfOf(k); s.used = this.ctx?.currentTime ?? 0; if (!s.a.some(Boolean) && !s.asked.size) { s.asked.add(0); this.post!({ t: 'sound', key: k, take: 0 }); } }
    const band = bandOf(name); for (const k of ['yes/0', 'yes/1', 'yes/a', 'card', 'yes/2', 'yes/3', 'yes/4', 'yes/5', 'yes/b', 'yes/6', 'yes/7']) this.prepare(k.replace(/^\w+/, `$&/${band}`));
    if (name !== 'tree') { for (const q of BASIC) this.order(q, name, q === 'found' ? this.finds % 4 : 0); if (name === this.want.scene) this.words(); else this.order('word', name); } if (own.length) this.plan = own; for (const q of own.filter((x) => x !== 'act' || name === 'tree').slice(0, 2)) this.order(q, name);
    for (const k of KANA[name] ?? '') this.prepare(`beat/${k}/${bandOf(name)}`); // the note of every sign that is said here
  }
  private next: SceneMusic | null = null; private warmed = new Set<SceneMusic>();
  private play(fade = 2.2): void {
    const c = this.ctx!, old = this.deck, w = this.want, before = old?.first; let gone = !old;
    // the old music goes when the first piece of the new one is there: on a slow machine that is a second later, and a second too long is better than a hole
    const leave = (): void => { before?.(); if (gone || !old) return; gone = true; this.to(old.g.gain, 0, fade); setTimeout(() => { old.dead = true; this.fading.delete(old.id); this.post!({ t: 'drop', id: old.id }); setTimeout(() => old.g.disconnect(), 1500); }, fade * 1000 + 200); };
    const what = this.guest ?? w.scene; if (old) { this.deck = undefined; this.fading.set(old.id, old); } if (!what) return leave();
    const g = c.createGain(); g.connect(this.duck); g.gain.value = 0; const net = c.createGain(); net.connect(g);
    const d: Deck = (this.deck = { id: ++this.ids, scene: what, g, net, at: 0, n: 0, got: 0, free: [], spare: [], times: [], dead: false, line: [], owed: 0, first: () => { d.first = undefined; g.gain.setTargetAtTime(1, c.currentTime + (gone ? 0 : fade * 0.35), 0.25); leave(); } }); if (old) setTimeout(() => leave(), 6000);
    // whoever calls scene() says in the same breath how many words are back and which mood it is. Wait for that, or the white world begins with a bar of the whole orchestra
    queueMicrotask(() => { if (this.deck !== d) return; this.post!({ t: 'deck', id: d.id, scene: what, layers: this.guest ? 99 : w.layers, mood: this.guest ? '' : w.mood, near: w.near, folk: w.folk, seed: (Date.now() & 0xffff) + d.id, heat: w.heat }); this.depth = Math.max(AHEAD, this.depth - 2); this.deepen(d, this.depth); });
  }
  private depth = AHEAD;
  /** Longer pipe: for this music, and if the machine gave reason for it (`slow`) also for the next. */
  private deepen(d: Deck, k: number, slow = false): void { for (; k > 0 && d.n < DEEP; k--) { d.n++; this.pull(d); } if (slow) this.depth = Math.max(this.depth, d.n); }
  private pull(d: Deck): void { if (d.dead) return; const buf = d.spare.pop(); this.post!({ t: 'pull', id: d.id, buf }, false, buf ? [buf] : []); }
  private chunk(id: number, buf: ArrayBuffer): void {
    const d = this.deck?.id === id ? this.deck : this.fading.get(id); if (!d || d.dead) return; const c = this.ctx!, now = c.currentTime;
    d.first?.(); d.times.push(now); if (d.times.length > 6) d.times.shift(); const n = d.net.gain, R = this.rate, end = d.at / R, dry = !d.kept && end < now + 0.004; if (dry) { if (!d.at) d.at = Math.ceil((now + 0.03) * R); else { // the pipe ran dry: one rest and not a stutter. The music waits until there is something in the pipe again and comes back softly
      this.stats.gaps++; const pace = d.times.slice(1).map((t, i) => t - d.times[i]).sort((a, b) => a - b), at = now + Math.min(6, Math.max(0.9, 6 * ((pace[pace.length >> 1] ?? 0) - CHUNK / R))); // if every piece takes too long: phrases of two seconds with rests between them
      n.cancelScheduledValues(now); n.setValueAtTime(0, now); n.setValueAtTime(0, at); n.linearRampToValueAtTime(1, at + 0.28); d.at = Math.ceil(at * R); this.deepen(d, 3, true); } }
    const b = d.free.pop() ?? new AudioBuffer({ length: CHUNK, numberOfChannels: 2, sampleRate: R }); for (let k = 0; k < 2; k++) b.copyToChannel(new Float32Array(buf, k * CHUNK * 4, CHUNK), k); d.spare.push(buf);
    d.got++; if (d.kept) { d.kept.push({ b, off: 0 }); return; } if (d.got > d.n && end - now < 0.6) this.deepen(d, 1, true); // that was close
    this.lay(d, b, 0, dry); this.stats.chunks++; this.stats.ahead = d.at / R - now;
  }
  /** Puts a piece behind the last one. `fresh`: whoever calls has already said how the music comes in. */
  private lay(d: Deck, b: AudioBuffer, off: number, fresh: boolean): void {
    const c = this.ctx!, R = this.rate, n = d.net.gain, at = d.at / R, s = c.createBufferSource(), x: Piece = { s, b, at, off }; if (!fresh) { n.cancelScheduledValues(at - NET - 0.001); n.setValueAtTime(1, Math.max(c.currentTime, at - NET)); }
    s.buffer = b; s.connect(d.net); s.onended = () => { s.disconnect(); s.buffer = null; d.line.splice(d.line.indexOf(x), 1); d.free.push(b); this.pull(d); }; d.line.push(x); s.start(at, off); d.at += CHUNK - Math.round(off * R); const stop = d.at / R; n.setValueAtTime(1, stop - NET); n.linearRampToValueAtTime(0, stop);
  }
  /** The music stops in the middle of a bar, and later it goes on from exactly there: somebody hides, and the tune hides with him. Rivers, steps and cues sound on. */
  hold(on: boolean): void {
    this.holds = on; this.holdsAt = performance.now(); if (!on) this.greeted = false; const d = this.deck, c = this.ctx; if (!d || !c || on === !!d.kept) return; const now = c.currentTime, n = d.net.gain, R = this.rate;
    if (on) { const cut = now + 0.12; n.cancelScheduledValues(now); n.setTargetAtTime(0, now, 0.03); d.kept = []; for (const x of d.line) { x.s.onended = () => { x.s.disconnect(); x.s.buffer = null; }; if (x.at + CHUNK / R - x.off > cut) d.kept.push({ b: x.b, off: x.off + Math.max(0, cut - x.at) }); else { d.free.push(x.b); d.owed++; } x.s.stop(Math.max(cut, x.at)); } d.line = []; return; }
    const kept = d.kept!, at = now + 0.04; d.kept = undefined; n.cancelScheduledValues(now); n.setValueAtTime(0, now); n.setValueAtTime(0, at); n.linearRampToValueAtTime(1, at + 0.06); d.at = Math.ceil(at * R); kept.forEach((k, i) => this.lay(d, k.b, k.off, !i)); for (; d.owed > 0; d.owed--) this.pull(d);
  }
  private holds = false; private holdsAt = -1e9;
  private fading = new Map<number, Deck>();
  private tell(q: { layers?: number; mood?: string; near?: string; folk?: number; heat?: number }): void { if (this.deck && !this.guest) this.post!({ t: 'set', id: this.deck.id, ...q }); }
  private between(s: SceneMusic | null): SceneMusic | null { return s && s !== 'tree' ? (({ stone: 'act1', river: 'act2', lantern: 'act3', summit: 'act4' } as Partial<Record<string, SceneMusic>>)[bandOf(s)] ?? null) : null; }
  /** Music that comes for a while over the music of the place, which waits meanwhile and remembers everything: the title on the cover, the tune between two acts. null = the place goes on. */
  over(name: SceneMusic | null, fade = 2.2): void { if (name === this.guest) return; if (name === 'title' || this.guest === 'title') this.quieten(1.2, name === 'title'); this.guest = name; clearTimeout(this.guestTimer); if (!this.on || !this.ctx) return; this.enter(this.space()); this.play(fade); }
  private guest: SceneMusic | null = null; private guestTimer = 0;
  layers(n: number, of?: number): void { this.count = n; if (of) this.of = of; if (this.entered) { this.entered = false; this.rung = Math.min(4, n); if (this.whole() && !WHOLE[this.want.scene!]?.born) this.crowned = this.want.scene; } /* (she comes back to a place that is whole: it has had its great chord) */ const w = this.want.scene, by = w ? WHOLE[w]?.by : undefined; if (w && by !== undefined && this.on && this.whole()) window.setTimeout(() => { if (this.want.scene === w && this.whole()) this.cue('solved'); }, by * 1000); if (n === 0) this.step = 0; if (this.on) this.words(); const v = share(n, of); if (v === this.want.layers) return; const white = v === 0 || this.want.layers === 0; this.want.layers = v; this.tell({ layers: v }); if (white) this.level(); }
  mood(m: string, near = ''): void { if (m !== this.want.mood || near !== this.want.near) { this.want.mood = m; this.want.near = near; this.tell({ mood: m, near }); } }
  /** The same as mood, with a loudness 0..1 for each: mix({ winter: 1, spring: 0.25 }). */
  mix(w: Record<string, number>): void { const m = Object.keys(w).filter((k) => w[k] > 0.01).map((k) => `${k}:${w[k].toFixed(2)}`).join('+'); this.mood(m || '-'); }
  folk(n: number): void { if (n !== this.want.folk) { this.want.folk = n; this.tell({ folk: n }); } }
  intensity(x: number): void { if (Math.abs(x - this.want.heat) > 0.02) { this.want.heat = x; this.tell({ heat: x }); } }
  /** True: nothing new is heard at all, no step, no brush, no button (III-3: the silence of a heart that has stopped). Whoever sets it takes it back when the place is left. */
  deaf = false;
  /** The hiding lights: which burn (bit 0 = the first one), and which has just been lit (0..13; left out = none). A row of small notes, at most five seconds; the music steps back a little. */
  flames(mask: number, now = -1): void { if (mask || now >= 0) this.perform(`flames/${mask}/${now}`, { gain: 0.9, room: 0.36, patience: 2.5, music: true, then: (b, at) => { const p = this.duck.gain; p.cancelScheduledValues(at); p.setTargetAtTime(0.5, at, 0.12); p.setTargetAtTime(1, at + Math.max(0.6, b.duration - 1.8), 0.6); } }); }
  /** `air`: how much of the endless sounds is left, if that is not the same (the music goes behind a window, the clock in the room does not). */
  hush(level: number, sec = 0.6, air = level): void { this.calm[0] = clamp01(level); this.calm[1] = clamp01(air); if (this.guest !== 'title') this.quieten(sec); }
  /** What the place has asked for. The title has its own music, also over a place that is silent: until she goes on, the wish waits. */ private readonly calm = [1, 1];
  private quieten(sec: number, title = false): void { if (this.ctx) { this.to(this.still.gain, title ? 1 : this.calm[0], sec); this.to(this.loops.gain, title ? 1 : this.calm[1], sec); } }

  // ---- pieces made on demand: cues, kana notes, names, the words of the letter ----
  private prepare(k: string, soon = false): void { if (!this.post || this.pieces.has(k) || this.asked.has(k)) return; this.asked.add(k); this.post!({ t: 'piece', key: k }, soon); }
  private order(q: Cue, scene: SceneMusic, step = 0): void { this.prepare(this.keyOf(q, scene, step)); }
  private keyOf(q: Cue, scene: SceneMusic, step = 0): string { return `cue/${q}/${bandOf(scene)}/${step}${TUNED.includes(q) ? `/${scene === 'title' ? 'letter' : scene}` : ''}`; }
  /** The tune of a place grows with its words: how much of it (0..7) belongs to word number n. */
  private share(n: number): number { return Math.max(0, Math.min(7, this.of ? Math.ceil((n * 8) / this.of) - 1 : n - 1)); }
  private words(): void { const s = this.want.scene; if (s) for (const n of new Set([this.count + 1, this.count + 2, this.of || 1])) this.order('word', s, this.share(n)); if (s && this.whole(1)) this.order('solved', s, 1); }
  private of = 0; private count = 0;
  private here(): string { return bandOf(this.want.scene ?? 'title'); }
  /** Plays a piece now, or as soon as it is ready if that is within `patience` seconds. */
  private perform(k: string, o: { gain?: number; pan?: number; room: number; delay?: number; patience: number; music: boolean; solo?: boolean; then?: (b: AudioBuffer, at: number, g: GainNode) => void }): void {
    const c = this.ctx; if (!c || this.hidden || this.pace >= RUSH || (this.deaf && this.guest !== 'title')) return; const asked = c.currentTime;
    const go = (): void => {
      const b = this.pieces.get(k); if (!b || c.currentTime > asked + o.patience) return; this.played.add(k); this.pieces.delete(k); this.pieces.set(k, b); const s = c.createBufferSource(), g = c.createGain(), r = c.createGain(), at = Math.max(c.currentTime, asked + (o.delay ?? 0)); s.buffer = b; g.gain.value = (o.gain ?? 1) * (o.music ? loud(this.set.music) * 1.4 : 1); r.gain.value = o.room; s.connect(g); let out: AudioNode = g;
      if (b.numberOfChannels < 2) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan ?? 0)) * 0.8; g.connect(p); out = p; } /* always through the panner: in the middle a single channel would be twice as strong without it */ out.connect(o.music ? this.master : this.fx); out.connect(r).connect(o.music ? this.roomIn : this.fxRoom); s.onended = () => { g.disconnect(); r.disconnect(); out.disconnect(); if (this.playing === g) this.playing = undefined; };
      if (o.solo) { if (this.playing) { const old = at - this.since; this.to(this.playing.gain, 0, old < 0.25 ? 0.03 : old < 1.8 ? 0.35 : 1.5); } /* (a chord that has rung for a while goes softly under the next one: the same key, and nothing is cut off) */ this.playing = g; this.since = at; } s.start(at); o.then?.(b, at, g);
    };
    if (this.pieces.has(k)) go(); else { this.late.set(k, go); this.asked.delete(k); this.prepare(k, true); }
  }
  /**
   * A leaf has found its place (stage 6, G4): a dry tok at once, and two warm notes of the ladder of the act. A STAIR: every right leaf of a place is one step higher than the one before it, whichever puzzle it belongs to; after the last one of a
   * puzzle, which stays open and leads into cue('solved') or cue('colour') (they wait for it by themselves), the next puzzle begins two steps lower than this one ended. n = the how manieth right one in its puzzle, this one included, of = how many there are.
   */
  yes(n = 0, of = 0, o: { pan?: number; gain?: number; delay?: number } = {}): void {
    this.agrees?.();
    const c = this.ctx; if (!c) return; const last = of > 1 && n >= of, r = this.rung, k = last ? (r > 3 ? 'b' : 'a') : String(this.stair()), d = o.delay ?? 0; this.rung = last ? Math.max(1, Math.min(r, STEPS) - 2) : r + 1;
    const at = this.locked = c.currentTime + d, white = !!this.want.scene && !this.want.layers, e = this.early; this.agreed = at + (last ? 1 : white ? 0.8 : 0.64);
    if (e && c.currentTime - e.at < 0.05) { this.early = undefined; this.late.delete(e.k); if (e.g) { this.to(e.g.gain, 0, 0.01); if (this.playing === e.g) this.playing = undefined; } this.step = e.step; this.finds = e.finds; this.told.name = ''; this.great.until = -9; this.cue(e.name, e.o); } // (the place has given its reward a moment before the yes: it takes a step back and comes after the two notes)
    this.sfx('lock', o); this.dip(white ? 0.05 : 0.42, at, last ? 1.35 : white ? 0.95 : 0.75);
    if (white) { const g = this.loops.gain; g.cancelScheduledValues(at); g.setTargetAtTime(this.calm[1] * 0.1, at, 0.03); g.setTargetAtTime(this.calm[1], at + 0.95, 0.7); } // the first word of a place: snow and wind hold their breath
    this.perform(`yes/${this.here()}/${k}`, { gain: o.gain ?? 1, pan: (o.pan ?? 0) * 0.5, room: 0.36, delay: d + 0.105, patience: 0.25 + d, music: false }); // tok, di, ding: a figure of three, evenly
  }
  /** Every yes is seen, too, whoever says it: the picture breathes in (game.ts). */
  agrees: (() => void) | null = null;
  /** She writes: the orchestra and the wind step back until the sign lies there. */
  writing(on: boolean): void { this.intensity(on ? 0.15 : 0.5); if (!this.ctx) return; this.to(this.quill.gain, on ? 0.38 : 1, on ? 1.4 : 2); this.to(this.air.gain, AIR * (on ? 0.5 : 1), on ? 1.4 : 2); if (on) for (const k of ['0', '1', '2', 'z', '3', '4']) this.prepare(`stroke/${this.here()}/${k}`); }
  /** Stroke number i (from 0) has settled: a drop of ink, and one note of the chord of the place, from below upwards. After the last one the whole chord is strummed once: the sign is there. */
  stroke(i: number, last = false, pan = 0): void {
    const now = this.ctx?.currentTime ?? 0, a = this.here(), close = now < this.locked + 1.25; if (this.ran !== this.locked) { this.ran = this.locked; this.run = 0; } const delay = close ? Math.max(0, this.locked + 0.46 + 0.18 * this.run++ - now) : 0; // (a sign as large as the sky writes itself at the moment of the yes: first the two notes, then quickly after them its strokes)
    this.sfx('inkdrop', { gain: 0.55, pan, delay }); if (last && close && this.great.rank >= 2 && now - this.since < 0.4) return; // … and the colour opens the chord itself
    this.perform(`stroke/${a}/${last ? 'z' : Math.min(11, i)}`, { pan: pan * 0.6, room: 0.36, delay, patience: 0.25 + delay, music: false }); if (!last) this.prepare(`stroke/${a}/${Math.min(11, i + 2)}`);
  }
  private ran = -9; private run = 0;
  /** What `sfx` began and what is still to be heard of it, stops: he had water up to his ears, and then he flew. */
  cut(name: Sfx, sec = 0.06): void { const g = this.shelf.get(name)?.now; if (g && this.ctx) this.to(g.gain, 0, sec * 4); }
  /** The orchestra lifts its bows for a moment, so that a yes or a no is heard. Not while a cue is playing: then it has stepped back already. */
  private dip(level: number, at: number, sec: number): void { if (at < this.great.until) return; const p = this.duck.gain; p.cancelScheduledValues(at); p.setTargetAtTime(level, at, 0.025); p.setTargetAtTime(1, at + sec, 0.35); }
  /** So many right leaves in this place (see yes). */ private rung = 0;
  /** The step of the next one. Up there it goes to and fro: never the same twice in a row. */ private stair(): number { return this.rung < STEPS ? this.rung : STEPS - 2 + (this.rung % 2); }
  /** The small reward that was asked for last, and how things stood before it. */
  private early?: { name: Cue; o: { by?: 'stone' | 'river' | 'lantern' | 'summit' | 'home'; delay?: number }; at: number; step: number; finds: number; k: string; g?: GainNode };
  /** When the stone of the last yes fell, and when its notes have been heard: what follows waits for that. */
  private locked = -9; private agreed = -9; private glint = { n: 0, at: -9 };
  /** A click hurries a film on: `speed` = how many times as fast it runs now, 1 = it is over. What the film says with a delay comes sooner by as much, and a long piece that belongs to it takes its leave with it (one that has only just begun stays). over = false: only the pace is as before, the film goes on (something new begins that is to be seen). */
  hurry(speed = 1, over = speed <= 1): void {
    const was = this.pace, now = this.ctx?.currentTime ?? 0, m = this.missed; this.pace = Math.max(1, speed); if (this.pace > 1) this.rushed = true; if (this.pace >= RUSH) { if (was < RUSH) { this.missed = undefined; this.leave(0.8); } return; }
    if (was >= RUSH) { this.missed = undefined; this.rushed = false; if (m && now - m.at < 2 / was) this.cue(m.name, m.o); } else if (over && this.rushed) { this.rushed = false; if (now - this.since >= 2) this.leave(1.6); }
  }
  private leave(sec: number): void { if (!this.playing) return; const now = this.ctx!.currentTime, p = this.duck.gain; this.to(this.playing.gain, 0, sec); this.playing = undefined; this.great.until = -9; p.cancelScheduledValues(now); p.setTargetAtTime(1, now, 0.5); }
  /** From RUSH on the rest of a film flies past in a second: nobody makes a sound, and only the reward that was asked for last, at the very end, is still given. */
  private pace = 1; private rushed = false; private missed?: { name: Cue; o: { by?: 'stone' | 'river' | 'lantern' | 'summit' | 'home'; delay?: number }; at: number };
  /** The words of its last picture are back, and nobody has said so yet: then the closing chord is the great one (cues.ts: WHOLE, crownSound). Once in a place. */
  private whole(early = 0): boolean { const s = this.want.scene; return !!s && this.crowned !== s && this.count >= (WHOLE[s]?.words ?? 1e3) - early; }
  private crowned: SceneMusic | null = null; private entered = false;
  /** How many leaves she has found: the three notes of a find come in four ways. */ private finds = 0;
  private joined = -9; private great = { rank: 0, until: -9 }; private since = -9; private told = { name: '', at: -9 }; private plan: Cue[] = [];
  /** by = whose players (else those of the place); delay = seconds from now, for a quiet moment that must not come late: ask early. cue(null): the piece that is playing fades away. */
  cue(name: Cue | null, o: { by?: 'stone' | 'river' | 'lantern' | 'summit' | 'home'; delay?: number } = {}): void {
    if (!name) { const g = this.playing, now = this.ctx?.currentTime ?? 0; for (const k of [...this.late.keys()]) if (k.startsWith('cue/')) this.late.delete(k); this.told.name = ''; this.great.until = -9; if (g) { this.to(g.gain, 0, 0.35); this.playing = undefined; const p = this.duck.gain; p.cancelScheduledValues(now); p.setTargetAtTime(1, now, 0.8); } return; }
    if (this.pace >= RUSH) { this.missed = { name, o, at: this.ctx?.currentTime ?? 0 }; return; }
    // a new act begins with one line more of the letter's tune: too long for a cue, so an orchestra plays it, and after that the place comes in
    if (name === 'act') { const g = this.between(this.want.scene); if (g) { this.over(g, 0.8); if (this.ctx) this.guestTimer = window.setTimeout(() => this.over(null, 3), (lasts(THEMES[g]) - 1.5) * 1000); return; } }
    const now = this.ctx?.currentTime ?? 0; if (name === this.told.name && now - this.told.at < 1.5) { if (name === 'word') this.told.at = now; return; } this.told = { name, at: now }; // three finds in the same moment are one find, and five words that come back in one breath are one phrase and not five beginnings
    const e = { name, o, at: now, step: this.step, finds: this.finds, k: '' } as NonNullable<Engine['early']>; if (name === 'word') this.step = Math.max(this.count, this.step + 1); const step = name === 'word' ? this.share(this.step) : name === 'found' ? this.finds++ % 4 : name === 'solved' && !o.by && this.whole() ? 1 : 0, crown = name === 'solved' && step === 1; if (name === 'found' && this.want.scene) this.order(name, this.want.scene, this.finds % 4); // (whether the place counts its word before the sound or after it)
    const i = this.plan.indexOf(name); if (i >= 0) for (const q of this.plan.slice(i + 1, i + 3)) this.order(q, this.want.scene ?? 'title');
    const r = rank(name); if (now < this.great.until && (r < this.great.rank || (r === 2 && this.great.rank === 2 && !crown))) return; if (crown) this.crowned = this.want.scene;
    // two signs have just joined: first the wood closes and the bowl agrees, then comes the reward
    const wait = Math.max(o.delay ?? 0, r < 3 && now - this.joined < 1.05 ? this.joined + 1.05 - now : 0, r < 3 || name === 'warm' ? this.agreed - now : 0, crown && this.playing && this.great.rank === 2 ? this.since + 2.6 - now : 0 /* first the colour runs, then everybody plays */); this.great = crown ? { rank: 3, until: now + wait + 5.5 } : { rank: r, until: now + wait + fresh(name) };
    const alone = (!this.want.scene || (this.want.scene === 'robot' && !this.want.layers) || this.calm[0] <= 0.25) && ['found', 'word', 'secret', 'fox'].includes(name); // a small reward in a place without music, or while the wind holds its breath, is not a fanfare
    e.k = o.by ? `cue/${name}/${o.by}/0` : this.keyOf(name, this.want.scene ?? 'title', step); this.early = r < 3 && !crown && wait < 0.05 ? e : undefined;
    this.perform(e.k, { gain: alone ? 0.6 : 1, delay: wait, room: 0.34, patience: 2.5 + wait, music: true, solo: name !== 'found' && name !== 'fox', then: (b, at, g) => { e.g = g; const [lv, sec] = crown ? [0.03, b.duration - 3.2] : DUCK[name], p = this.duck.gain; p.cancelScheduledValues(at); p.setTargetAtTime(lv, at, 0.06); p.setTargetAtTime(1, at + Math.min(sec, Math.max(0.6, b.duration - 1.6)), 0.6); } });
  }
  beat(kana: string, gain = 1, pan = 0, delay = 0): void { if (kana) this.perform(`beat/${flat(kana)}/${this.here()}`, { gain, pan, delay, room: 0.3, patience: 0.25 + delay, music: false }); }
  tune(text: string, how: 'box' | 'all' = 'box'): void { this.perform(`tune/${text}/${this.here()}/${how}`, { room: 0.36, patience: 3, music: true, solo: true, then: (b, at) => { const p = this.duck.gain; p.cancelScheduledValues(at); p.setTargetAtTime(how === 'all' ? 0 : 0.2, at, 0.1); p.setTargetAtTime(1, at + b.duration - 1.5, 0.8); } }); }
  /** Makes the tune of a word, and the note of every sign in it, ahead of time: played by everybody it takes a moment to write, and a name must not come late. */
  learn(text: string, how: 'box' | 'all' = 'box'): void { for (const c of flat(text)) this.prepare(`beat/${c}/${this.here()}`); this.prepare(`tune/${text}/${this.here()}/${how}`); }
  /** Word i of the letter as it is written, 0..68, punctuation not counted (the fold is 47..60), or 'dai' 'suki' for the halves of the last word, 'from' for the signature. */
  read(i: number | keyof typeof EXTRA, who?: Giver, gain = 1): void {
    const w = who ?? (typeof i === 'number' ? READ[i]?.who : undefined) ?? 'lantern'; this.perform(`read/${i}/${w}`, { gain, room: 0.42, patience: 0.6, music: true });
    if (typeof i === 'number') for (const k of [i + 1, i + 2, ...(i === 46 ? [61, 62] : [])]) if (READ[k]) this.prepare(`read/${k}/${READ[k].who}`);
  }

  // ---- effects ----
  private shelfOf(k: string): Shelf { let s = this.shelf.get(k); if (!s) this.shelf.set(k, (s = { a: [], asked: new Set(), used: 0, bytes: 0, last: -1, at: -1, often: 0, long: 0, pitch: 0 })); return s; }
  private fetch(k: string, soon = false): void { const n = Math.min(this.rate < RATE ? 1 : 99, SOUNDS[k]?.takes ?? 0), s = this.shelfOf(k); for (let i = 0; i < n; i++) if (!s.a[i] && !s.asked.has(i)) { const first = soon || !s.asked.size && !s.a.some(Boolean); s.asked.add(i); this.post!({ t: 'sound', key: k, take: i, more: !first }, soon); soon = false; } }
  /**
   * Too much on the shelf: first the second and third takes of long sounds go, so that everything a place needs is there at least once; then what was not used for the
   * longest time. One take of the stock (steps, paper, ink) stays always.
   */
  private tidy(): void {
    const cap = STOCK_MB * 1048576; if (this.bytes <= cap) return; const old = [...this.shelf].filter(([, s]) => s.bytes).sort((a, b) => a[1].used - b[1].used);
    for (const [, s] of old) { if (s.bytes < 250000) continue; const keep = s.a[s.last] ? s.last : s.a.findIndex(Boolean); for (let i = 0; i < s.a.length; i++) { const b = s.a[i]; if (this.bytes <= cap) return; if (!b || i === keep) continue; const n = b.length * b.numberOfChannels * 4; s.a[i] = undefined; s.asked.delete(i); s.bytes -= n; this.bytes -= n; } }
    const here = new Set((NEEDS[this.lastPlace] ?? '').split(' ')); // what this place is about to need goes last: once it was thrown away for the third voice of a bird
    for (const need of [false, true]) for (const [k, s] of old) { if (this.bytes <= cap) return; if (STOCK.includes(k) || here.has(k) !== need || !this.shelf.has(k)) continue; this.bytes -= s.bytes; this.shelf.delete(k); }
  }
  /**
   * What is heard again and again moves into the background by itself: a sound every two seconds loses 2 dB, two a second lose 10 within some seconds and 20 when it
   * goes on for minutes (a robot that barks, a tub that splashes along). A row of the same sound at other heights is a tune and stays. Steps and voices have their own measure.
   */
  private tired(k: string, s: Shelf, now: number, pitch: number): number {
    if (/^(step|land|say|touch|foxstep|tick|hover|click|lock|take|caught|lift|near|card|keep|strike|line|glow)/.test(k)) return 1; const d = s.at < 0 ? 1e3 : Math.max(0, now - s.at), more = Math.abs(pitch - s.pitch) > 0.6 ? 0.25 : 1;
    s.often = s.often * Math.exp(-d / 9) + more; s.long = s.long * Math.exp(-d / 70) + more; s.pitch = pitch; return Math.max(0.16, 1 / (1 + 0.16 * Math.max(0, s.often - 3))) * Math.max(0.3, 1 / (1 + 0.02 * Math.max(0, s.long - 10)));
  }
  sfx(name: Sfx, o: SfxOpts = {}): void {
    if (name === 'right') { if (o.pitch === undefined) { this.yes(0, 0, o); return; } o = { take: 0, ...o }; } /* (with a pitch it is one of the notes that rise from people who sing: fx.note) */ if (name === 'near') o = { ...o, pitch: rungOf(ladderOf((this.want.scene ? this.here() : 'home') as Parameters<typeof ladderOf>[0]), this.stair()) + 12 - 86 }; if (name === 'wrong') name = 'no'; // (two older words for the same thing: some twenty places still use them, and yes and no sound the same everywhere)
    const c = this.ctx; if (!c || this.hidden || this.pace >= RUSH || (this.deaf && this.guest !== 'title') || this.set.sfx <= 0) return; const k = name === 'step' || name === 'land' ? `${name}:${o.on ?? 'paper'}` : name === 'say' ? `say:${o.who ?? 'stone'}` : name === 'touch' ? `touch:${o.of ?? 'paper'}` : name === 'answer' ? `answer:${o.why ?? 'no'}` : name, m = SOUNDS[k]; if (!m) return; if (this.pace > 1 && o.delay) o = { ...o, delay: o.delay / this.pace };
    const s = this.shelfOf(k), now = c.currentTime;
    // nothing lies on top of a yes: the colour runs under its second note, the card and the stroke of the strip come when both have been heard
    if (now < this.agreed) { const w = name === 'flood' ? this.agreed - 0.3 - now : name === 'strike' || name === 'card' || name === 'line' ? this.agreed - now : 0; if (w > (o.delay ?? 0)) o = { ...o, delay: w }; else if (now + (o.delay ?? 0) < this.locked + 0.55 && SMALL.test(k)) o = { ...o, gain: (o.gain ?? 1) * 0.3 }; /* a fox that hops, a sheet that unrolls: one sees it anyway */ else if (now + (o.delay ?? 0) < this.locked + 0.3 && !OWN.test(k)) o = { ...o, delay: this.locked + 0.42 - now }; } // what the thing itself answers, a flame, a splash: after the second note, not on it
    if (name === 'glow' && o.take === undefined) { const g = this.glint; g.n = now - g.at > 0.8 ? 0 : (g.n + 1) % m.takes; g.at = now; o = { ...o, take: g.n }; }
    if (name === 'card' && !this.playing) this.perform(`card/${this.here()}`, { gain: o.gain ?? 1, room: 0.3, delay: (o.delay ?? 0) + 0.12, patience: 0.5 + (o.delay ?? 0), music: false });
    if (now - s.at < m.gap / 1000 && !o.delay) return; if (name === 'no') this.dip(0.5, now + (o.delay ?? 0), 1.5); /* (the orchestra holds its breath until the leaf has had the last word) */ if (name === 'cork') this.cut('fill'); const tired = o.band ? 1 : this.tired(k, s, now, o.pitch ?? 0); s.at = now; s.used = now; if (name === 'fuse') this.joined = now + (o.delay ?? 0);
    const go = (): void => {
      const at = now + (o.delay ?? 0); if (c.currentTime > at + 0.2) return; const have: number[] = []; s.a.forEach((b, i) => { if (b && i !== s.last) have.push(i); }); const i = o.take !== undefined && s.a[o.take] ? o.take : have.length ? have[Math.floor(Math.random() * have.length)] : s.last, b = s.a[i]; if (!b) return; s.last = i;
      const src = c.createBufferSource(), g = c.createGain(), r = c.createGain(), p = c.createStereoPanner(); src.buffer = b; src.playbackRate.value = 2 ** (((o.pitch ?? 0) + (Math.random() * 2 - 1) * m.vary) / 12); g.gain.value = (o.gain ?? 1) * (0.9 + Math.random() * 0.16) * tired; s.now = g; r.gain.value = m.send; p.pan.value = Math.max(-1, Math.min(1, o.pan ?? 0)) * 0.8;
      const t = Math.max(at, c.currentTime), far = Math.max(0, Math.min(1, o.far ?? 0)); if (o.to !== undefined) { p.pan.setValueAtTime(p.pan.value, t); p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, o.to)) * 0.8, t + b.duration); }
      const air = far ? c.createBiquadFilter() : null, dry = far ? c.createGain() : null; if (air && dry) { air.type = 'lowpass'; air.Q.value = 0.3; air.frequency.value = 1500 + 13500 * (1 - far) ** 1.8; dry.gain.value = 1 - 0.65 * far; r.gain.value = m.send + 0.8 * far; src.connect(air).connect(g); p.connect(dry).connect(this.fx); } else { src.connect(g); p.connect(this.fx); }
      g.connect(p); p.connect(r).connect(this.fxRoom); src.onended = () => { g.disconnect(); p.disconnect(); r.disconnect(); air?.disconnect(); dry?.disconnect(); }; src.start(t);
    };
    const ready = o.take !== undefined ? !!s.a[o.take] : s.a.some(Boolean); if (ready) go(); else { this.late.set(o.take === undefined ? k : `${k}#${o.take}`, go); /* every take waits for itself: the four creases of the small fox are asked for in one breath */ if (o.take !== undefined && !s.asked.has(o.take)) { s.asked.add(o.take); this.post!({ t: 'sound', key: k, take: o.take }, true); } } this.fetch(k, !ready);
  }
  /** A finger on a thing. It answers at once, in what it is made of, and with the next note of the tune of the place: who touches one thing after another plays it. */
  touch(of: Touch = 'paper', pan = 0, gain = 1): void {
    const s = this.guest ?? this.want.scene ?? 'letter', now = performance.now(), T = this.hum?.of === s ? this.hum : (this.hum = { of: s, notes: tuneOf(THEMES[s]).notes.map((n) => n.m), at: 0, i: -1 });
    T.i = now - T.at > 8000 ? 0 : (T.i + 1) % T.notes.length; T.at = now; let m = T.notes[T.i] - 74; while (m > 12) m -= 12; while (m < -10) m += 12; this.sfx('touch', { of, pan, gain, pitch: m });
  }
  private hum?: { of: SceneMusic; notes: number[]; at: number; i: number };

  // ---- what lives around her: one voice at a time, each from its own place (life.ts) ----
  private flocks = new Map<Loop, Flock[]>(); private alive = 0;
  private wake(): void {
    if (this.alive) return; const beat = (): void => {
      this.alive = 0; let any = false; for (const [name, level] of this.loopWant) { const l = LIFE[name]; if (!l || level <= 0.02) { this.flocks.delete(name); continue; } any = true; let f = this.flocks.get(name); if (!f) this.flocks.set(name, (f = l.map((k) => new Flock(k, Math.random)))); if (this.hidden || (this.deaf && this.guest !== 'title')) continue; for (const x of f) { const q = x.step(0.25); if (q) this.call(q, level ** 0.7); } }
      if (any) this.alive = window.setTimeout(beat, 250);
    }; this.alive = window.setTimeout(beat, 250);
  }
  /** One of them makes itself heard. The ear that is turned away hears it later and duller; what is far away is soft, has lost its brilliance and lies in the room. */
  /** Nobody but her: birds, embers and branches keep still until the next music begins (scene). For a moment in which one small sound has to be heard. */
  alone(on = true): void { this.quiet = on; }
  private quiet = false; private lastPlace: SceneMusic = 'title';
  private call(q: Call, level: number): void {
    if (this.quiet) return;
    const c = this.ctx, k = `life:${q.what}`, s = this.shelfOf(k); if (!c) return; const have = s.a.flatMap((b, i) => (b && i !== s.last ? [i] : [])), i = have.length ? have[Math.floor(Math.random() * have.length)] : s.last, b = s.a[i]; s.used = c.currentTime; this.fetch(k); if (!b) return; s.last = i;
    const src = c.createBufferSource(), air = c.createBiquadFilter(), g = c.createGain(), r = c.createGain(), nodes: AudioNode[] = [air, g, r], t = c.currentTime + 0.01; src.buffer = b; src.playbackRate.value = 2 ** (((Math.random() * 2 - 1) * 0.5) / 12); air.type = 'lowpass'; air.Q.value = 0.3; air.frequency.value = 1500 + 13500 * (1 - q.far) ** 1.8; g.gain.value = 1.55 * level * q.gain; r.gain.value = 0.25 + 0.9 * q.far; src.connect(air).connect(g); const near = 1 - 0.6 * q.far;
    if (q.to !== undefined) { const p = c.createStereoPanner(), d = c.createGain(); d.gain.value = near; p.pan.setValueAtTime(q.pan, t); p.pan.linearRampToValueAtTime(q.to, t + b.duration); g.connect(p).connect(d).connect(this.loops); p.connect(r); nodes.push(p, d); }
    else { const m = c.createChannelMerger(2); for (const ear of [0, 1]) { const away = Math.max(0, ear ? -q.pan : q.pan), d = c.createDelay(0.01), f = c.createBiquadFilter(), v = c.createGain(); d.delayTime.value = 0.00062 * away; f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = 18000 - 14500 * away; v.gain.value = near * (1 - 0.55 * away) * 0.85; g.connect(d).connect(f).connect(v).connect(m, 0, ear); nodes.push(d, f, v); } m.connect(this.loops); g.connect(r); nodes.push(m); }
    r.connect(this.fxRoom); src.onended = () => { for (const n of nodes) n.disconnect(); }; src.start(t);
  }
  loop(name: Loop, level: number, fade = 1.2): void {
    this.loopWant.set(name, level); if (level > 0.02 && LIFE[name] && this.ctx) { this.wake(); for (const k of LIFE[name]!) this.fetch(`life:${k.what}`); } const c = this.ctx; if (!c) { if (this.on && level > 0 && !this.loopBuf.has(name) && !this.asked.has('loop' + name)) { this.asked.add('loop' + name); this.post!({ t: 'loop', name }); } return; } const l = this.live.get(name);
    if (l) { this.to(l.g.gain, level, fade); if (level <= 0) { this.live.delete(name); setTimeout(() => { for (const s of l.src) s.stop(); l.g.disconnect(); for (const k of this.loopBuf.keys()) { if (this.loopBuf.size <= LOOPS_KEPT) break; if (k !== 'brush' && !this.live.has(k as Loop)) this.loopBuf.delete(k); } }, fade * 1500 + 200); } return; } if (level <= 0) return;
    const b = this.loopBuf.get(name); if (!b) { this.post!({ t: 'loop', name }); return; } const g = c.createGain(); g.gain.value = 0; g.connect(this.loops); const r = c.createGain(); r.gain.value = 0.12; g.connect(r).connect(this.fxRoom);
    const src = b.map((x, i) => { const s = c.createBufferSource(), p = c.createStereoPanner(); s.buffer = x; s.loop = true; p.pan.value = b.length < 2 ? 0 : i ? 0.75 : -0.75; s.connect(p).connect(g); s.start(0, Math.random() * x.duration); return s; }); this.live.set(name, { g, src }); this.to(g.gain, level, fade);
  }
  /** Hairs on paper: louder and brighter with speed. Cheap enough for every frame. */
  brush(speed: number, pan = 0): void {
    const c = this.ctx; if (!c || this.hidden) return; const h = this.hand, now = performance.now();
    if (speed <= 0.001 || this.deaf) { if (h) { h.g.gain.setTargetAtTime(0, c.currentTime, 0.03); if (!this.handTimer) this.handTimer = window.setTimeout(() => { this.handTimer = 0; if (performance.now() - this.handAt < 700) return; h.src.stop(); h.pan.disconnect(); this.hand = undefined; }, 900); } return; }
    if (h && now - this.handAt < 24) return; this.handAt = now; const b = this.loopBuf.get('brush')?.[0]; if (!b) { if (!this.asked.has('brush')) { this.asked.add('brush'); this.post!({ t: 'loop', name: 'brush' }, true); } return; }
    let n = h; if (!n) { const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); src.buffer = b; src.loop = true; bp.type = 'lowpass'; bp.Q.value = 0.4; g.gain.value = 0; src.connect(bp).connect(g).connect(p).connect(this.fx); src.start(0, Math.random() * b.duration); n = this.hand = { src, bp, g, pan: p }; }
    const v = Math.min(1, speed), t = c.currentTime; n.g.gain.setTargetAtTime(0.9 * v ** 0.65, t, 0.035); n.bp.frequency.setTargetAtTime(900 + 5200 * v, t, 0.05); n.src.playbackRate.setTargetAtTime(0.86 + 0.3 * v, t, 0.06); n.pan.pan.setTargetAtTime(pan * 0.7, t, 0.05);
  }

  settings(s?: Partial<AudioSettings>): AudioSettings { if (s) { Object.assign(this.set, s); this.level(); } return { ...this.set }; }
}
/** Is this a mood of that music? Places often name it in start(), a moment before the engine starts the music of the place. */
const knows = (s: SceneMusic | null, mood: string): boolean => { if (!s || !mood) return false; const t = THEMES[s]; return !!t.moods?.[mood] || mood.split('+').some((x) => Object.values(t.parts).some((p) => p.tag && p.tag === x.split(':')[0])); };
/** n of `of` words -> layers of the score; without `of`, n is the number of layers itself. The first word always brings something. */
const flat = (s: string): string => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)); // ア sounds like あ: one buffer for both
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
const share = (n: number, of?: number): number => (of === undefined ? n : n <= 0 ? 0 : n >= of ? LAYERS : Math.max(1, Math.min(LAYERS - 1, Math.round((n / of) * LAYERS))));

export const audio = new Engine();
