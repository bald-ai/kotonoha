// A Web Audio machine for Node, turned by hand: just the nodes that src/audio/index.ts uses, 128 samples at a time, as fast as the processor can.
// With it the REAL sound module of the game runs without a browser (tools/audio-hear.mjs): its gains, ducking, loops, rooms, lateness and mistakes.
// Reverbs are not computed here: what goes into each room is written down (`rooms`), whoever wants to hear it convolves it afterwards.
const Q = 128;

export class AudioBuffer {
  constructor({ length, numberOfChannels = 1, sampleRate }) { this.length = length; this.numberOfChannels = numberOfChannels; this.sampleRate = sampleRate; this.ch = Array.from({ length: numberOfChannels }, () => null); }
  get duration() { return this.length / this.sampleRate; }
  getChannelData(k) { return (this.ch[k] ??= new Float32Array(this.length)); }
  copyToChannel(x, k, from = 0) { if (x.keep && !from && x.length === this.length) this.ch[k] = x; else this.getChannelData(k).set(x.length + from > this.length ? x.subarray(0, this.length - from) : x, from); this.tag ??= x.tag; }
}
class Param {
  constructor(c, v) { this.c = c; this.ev = []; this.mode = 0; this.v = v; this.t0 = 0; this.goal = v; this.tc = 1; this.a = this.b = v; this.q = -1; }
  get value() { return this.b; }
  set value(v) { this.setValueAtTime(v, this.c.currentTime); this.block(-2); this.a = this.b; }
  add(e) { let i = this.ev.length; while (i > 0 && this.ev[i - 1].t > e.t) i--; this.ev.splice(i, 0, e); return this; }
  setValueAtTime(v, t) { return this.add({ k: 0, t, v }); }
  linearRampToValueAtTime(v, t) { return this.add({ k: 1, t, v }); }
  exponentialRampToValueAtTime(v, t) { return this.add({ k: 1, t, v }); }
  setTargetAtTime(v, t, tc) { return this.add({ k: 2, t, v, tc: Math.max(1e-5, tc) }); }
  cancelScheduledValues(t) { this.ev = this.ev.filter((e) => e.t < t); return this; }
  now(t) { return this.mode === 2 ? this.goal + (this.v - this.goal) * Math.exp(-Math.max(0, t - this.t0) / this.tc) : this.v; }
  at(t) {
    const { ev } = this;
    while (ev.length && ev[0].t <= t) { const e = ev.shift(); if (e.k === 2) { this.v = this.now(e.t); this.goal = e.v; this.tc = e.tc; this.mode = 2; } else { this.v = e.v; this.mode = 0; } this.t0 = e.t; }
    if (ev.length && ev[0].k === 1) { const e = ev[0], v0 = this.now(t); return e.t > this.t0 ? v0 + (e.v - v0) * Math.max(0, (t - this.t0) / (e.t - this.t0)) : v0; }
    return this.now(t);
  }
  /** Value at the beginning (a) and at the end (b) of this block. */
  block(q) { if (q === this.q) return this; this.q = q; this.a = this.b; if (!this.ev.length && this.mode === 0) { this.b = this.v; return this; } this.b = this.at(this.c.currentTime + (q < 0 ? 0 : Q / this.c.sampleRate)); return this; }
}
class Node {
  constructor(c) { this.c = c; this.context = c; this.ins = []; this.outs = []; this.o = [new Float32Array(Q), new Float32Array(Q)]; this.n = 0; this.q = -1; this.channelCount = 2; this.channelCountMode = 'max'; this.channelInterpretation = 'speakers'; }
  connect(d, out = 0, input = 0) { d.ins.push({ s: this, out, input }); this.outs.push(d); return d; }
  disconnect() { for (const d of this.outs) d.ins = d.ins.filter((x) => x.s !== this); this.outs = []; }
  /** How many channels come in, summed up in `to`. 0 = silence. */
  sum(q, to, input = -1) {
    let n = 0; const live = []; for (const x of this.ins) { if (input >= 0 && x.input !== input) continue; const k = x.s.pull(q, x.out); if (k) { live.push(x); n = Math.max(n, x.s.split ? 1 : k); } }
    if (!n) return 0; if (this.channelCountMode === 'explicit') n = this.channelCount; for (let k = 0; k < n; k++) { (to[k] ??= new Float32Array(Q)).fill(0); }
    for (const x of live) { const src = x.s.split ? [x.s.o[x.out]] : x.s.o, m = x.s.split ? 1 : x.s.n; for (let k = 0; k < n; k++) { const y = src[m === 1 && this.channelInterpretation === 'speakers' ? 0 : k]; if (k >= m && !(m === 1 && this.channelInterpretation === 'speakers' && k < 2)) continue; const z = to[k]; for (let i = 0; i < Q; i++) z[i] += y[i]; } }
    return n;
  }
  pull(q) { if (this.q !== q) { this.q = q; this.n = this.work(q); } return this.n; }
}
class Gain extends Node {
  constructor(c) { super(c); this.gain = new Param(c, 1); }
  work(q) { const n = this.sum(q, this.o), { a, b } = this.gain.block(q); if (!n) return 0; if (a === 0 && b === 0) return 0; if (a !== 1 || b !== 1) for (let k = 0; k < n; k++) { const x = this.o[k], d = (b - a) / Q; let g = a; for (let i = 0; i < Q; i++) { x[i] *= g += d; } } return n; }
}
class Panner extends Node {
  constructor(c) { super(c); this.pan = new Param(c, 0); }
  work(q) {
    const n = this.sum(q, this.o), p = Math.max(-1, Math.min(1, this.pan.block(q).b)); if (!n) return 0; const l = this.o[0], r = this.o[1];
    if (n === 1) { const x = ((p + 1) / 2) * (Math.PI / 2), a = Math.cos(x), b = Math.sin(x); for (let i = 0; i < Q; i++) { const y = l[i]; l[i] = y * a; r[i] = y * b; } return 2; }
    const x = (p <= 0 ? p + 1 : p) * (Math.PI / 2), a = Math.cos(x), b = Math.sin(x); for (let i = 0; i < Q; i++) { const y = l[i], z = r[i]; if (p <= 0) { l[i] = y + z * a; r[i] = z * b; } else { l[i] = y * a; r[i] = z + y * b; } } return 2;
  }
}
class Biquad extends Node {
  constructor(c) { super(c); this.type = 'lowpass'; this.frequency = new Param(c, 350); this.Q = new Param(c, 1); this.z = [0, 0, 0, 0]; }
  work(q) {
    const n = this.sum(q, this.o), f = this.frequency.block(q).b, w = 2 * Math.PI * Math.min(0.49, f / this.c.sampleRate), al = Math.sin(w) / (2 * 10 ** (this.Q.block(q).b / 20)), cs = Math.cos(w), a0 = 1 + al, b1 = (1 - cs) / a0, b0 = b1 / 2, a1 = (-2 * cs) / a0, a2 = (1 - al) / a0;
    for (let k = 0; k < Math.max(1, n); k++) { const x = this.o[k]; if (!n) x.fill(0); let z1 = this.z[k * 2], z2 = this.z[k * 2 + 1]; for (let i = 0; i < Q; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b0 * v - a2 * y; x[i] = y; } this.z[k * 2] = z1; this.z[k * 2 + 1] = z2; }
    return n;
  }
}
class Shaper extends Node { constructor(c) { super(c); this.curve = null; } work(q) { return this.sum(q, this.o); } } // the ceiling comes last, after the rooms: see run()
class Split extends Node { constructor(c, n) { super(c); this.split = true; this.o = Array.from({ length: n }, () => new Float32Array(Q)); this.t = [[], []]; this.channelCount = n; this.channelCountMode = 'explicit'; this.channelInterpretation = 'discrete'; } work(q) { return this.sum(q, this.o) ? 1 : 0; } }
class Merge extends Node {
  constructor(c, n) { super(c); this.many = n; this.t = [new Float32Array(Q)]; }
  work(q) { let any = 0; for (let k = 0; k < this.many; k++) { (this.o[k] ??= new Float32Array(Q)).fill(0); const m = this.sum(q, this.t, k); if (m) { this.o[k].set(this.t[0]); any = this.many; } } return any; }
}
class Delay extends Node { // (the long ones belong to rooms and are put together afterwards; here only the few samples between one ear and the other)
  constructor(c) { super(c); this.delayTime = new Param(c, 0); this.old = new Float32Array(Q); }
  work(q) { const k = Math.round(this.delayTime.b * this.c.sampleRate); if (k >= Q) return 0; const n = this.sum(q, this.o), x = this.o[0]; if (!n) x.fill(0); if (!k) { this.old.set(x); return n ? 1 : 0; } const y = x.slice(); for (let i = Q - 1; i >= 0; i--) x[i] = i >= k ? y[i - k] : this.old[Q + i - k]; this.old.set(y); return 1; }
}
class Convolver extends Node { constructor(c) { super(c); this.normalize = true; this.buffer = null; c.convolvers.push(this); } work() { return 0; } }
class Analyser extends Node { work(q) { return this.sum(q, this.o); } }
class Source extends Node {
  constructor(c) { super(c); this.playbackRate = new Param(c, 1); this.loop = false; this.buffer = null; this.onended = null; this.t0 = Infinity; this.t1 = Infinity; this.p = 0; this.over = false; }
  start(t = 0, from = 0) { const c = this.c; this.t0 = Math.max(Math.round(t * c.sampleRate), c.frame); this.p = from * this.buffer.sampleRate; this.b = this.buffer; this.begun = c.frame; this.from = this.p; c.live.add(this); c.onstart?.(this); }
  stop(t = 0) { this.t1 = Math.max(Math.round(t * this.c.sampleRate), this.c.frame); }
  end() { if (this.over) return; this.over = true; this.c.live.delete(this); this.c.ended.push(this); this.c.onend?.(this); }
  work(q) {
    const c = this.c, f = c.frame; if (this.over || f + Q <= this.t0) return 0; if (f >= this.t1) { this.end(); return 0; }
    const b = this.b, n = b.numberOfChannels, r = this.playbackRate.block(q).b * (b.sampleRate / c.sampleRate), L = b.length, i0 = Math.max(0, this.t0 - f), i1 = Math.min(Q, this.t1 - f); let p = this.p, i = i0;
    for (let k = 0; k < n; k++) { const o = (this.o[k] ??= new Float32Array(Q)), x = b.getChannelData(k); o.fill(0); p = this.p; i = i0;
      if (r === 1 && Number.isInteger(p) && !this.loop) { const m = Math.min(i1 - i, L - p); if (m > 0) { if (m === Q) o.set(x.subarray(p, p + Q)); else o.set(x.subarray(p, p + m), i); } p += i1 - i; }
      else for (; i < i1; i++) { if (p >= L) { if (!this.loop) { p += r * (i1 - i); break; } p -= L; } const j = p | 0, y = x[j], z = j + 1 < L ? x[j + 1] : this.loop ? x[0] : 0; o[i] = y + (z - y) * (p - j); p += r; } }
    this.p = p; if (!this.loop && p >= L) this.end(); return n;
  }
}
const listeners = () => { const m = new Map(); return { add: (t, f) => { (m.get(t) ?? m.set(t, new Set()).get(t)).add(f); }, off: (t, f) => m.get(t)?.delete(f), fire: (t) => { for (const f of [...(m.get(t) ?? [])]) f({ type: t }); } }; };

export class Context {
  constructor(o = {}) { this.sampleRate = o.sampleRate ?? 48000; this.frame = 0; this.block = 0; this.state = 'suspended'; this.live = new Set(); this.ended = []; this.convolvers = []; this.destination = new Node(this); this.destination.work = function (q) { return this.sum(q, this.o); }; this.onstatechange = null; Context.last = this; }
  get currentTime() { return this.frame / this.sampleRate; }
  resume() { this.state = 'running'; this.onstatechange?.(); return Promise.resolve(); }
  suspend() { this.state = 'suspended'; this.onstatechange?.(); return Promise.resolve(); }
  createGain() { return new Gain(this); } createStereoPanner() { return new Panner(this); } createBiquadFilter() { return new Biquad(this); } createWaveShaper() { return new Shaper(this); }
  createChannelSplitter(n = 6) { return new Split(this, n); } createChannelMerger(n = 6) { return new Merge(this, n); } createDelay() { return new Delay(this); } createConvolver() { return new Convolver(this); } createBufferSource() { return new Source(this); } createAnalyser() { return new Analyser(this); }
  /** The rooms that are open now: what goes in, and its whole impulse response, put together again from its pieces. */
  rooms() {
    const by = new Map(); for (const v of this.convolvers) { if (!v.buffer || !v.ins.length || !v.outs.length) continue; const s = v.ins[0].s, d = s instanceof Delay, i = d ? s.ins[0]?.s : s; if (!i) continue; (by.get(i) ?? by.set(i, []).get(i)).push([d ? s.delayTime.b : 0, v.buffer]); } return by;
  }
  /** One block: what goes to the ceiling, without the rooms. */
  turn() {
    const d = this.destination, n = d.pull(++this.block); for (const i of this.rooms().keys()) i.pull(this.block);
    for (const s of this.live) if (s.q !== this.block) s.pull(this.block); // connected to nothing: it still has to come to its end
    this.frame += Q; if (!this.asleep) { const e = this.ended; this.ended = []; for (const s of e) s.onended?.(); } return n ? d : null;
  }
}
/** Puts a stand-in page around the sound module. now() = seconds of the page. */
export function page(now) {
  const G = globalThis, w = listeners(), d = listeners(), timers = []; let id = 0;
  const target = (l) => ({ addEventListener: l.add, removeEventListener: l.off }), later = (f, ms = 0) => { timers.push({ id: ++id, t: now() + ms / 1000, f }); return id; };
  const window = Object.assign(target(w), { AudioContext: Context, setTimeout: later }), document = Object.assign(target(d), { hidden: false });
  Object.assign(G, { window, document, AudioBuffer, AudioNode: Node, __later: later, __forget: (i) => { const k = timers.findIndex((x) => x.id === i); if (k >= 0) timers.splice(k, 1); }, __now: () => now() * 1000 });
  return { fire: w.fire, hide: (x) => { document.hidden = x; d.fire('visibilitychange'); }, run: () => { for (let k = 0; k < timers.length;) { if (timers[k].t <= now() + 1e-9) { const [x] = timers.splice(k, 1); x.f(); k = 0; } else k++; } } };
}
export { Q };
