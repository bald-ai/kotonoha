/** Light halos and weather: see-through things, one draw call per kind, all motion in the vertex shader. */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector2, Vector3, Vector4, type RawShaderMaterial, type Scene } from 'three';
import { rgb, rng, type Col, type V3 } from '../kit/geo';
import { DRIFT_FRAG, DRIFT_VERT, DROP_FRAG, DROP_VERT, FLECK_FRAG, FLECK_VERT, HALO_FRAG, HALO_VERT, PASS_FRAG, PASS_VERT } from './look';
import { fxMaterial, paintMaterial, U } from './materials';
import { Live } from './live';
import type { Reveal } from './reveal';
import type { Mood } from './mood';

const quad = () => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const still = (m: Mesh) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; return m; };

const FX = { tB: U.tB, uUse: U.uUse, uOut: U.uOut };
/** One per place: the lamps that move in it are told to the shader one by one (src/core/live.ts). */
const haloMat = (uLive: { value: Float32Array }) => fxMaterial(HALO_VERT, HALO_FRAG, { uRev: U.uRev, uRevX: U.uRevX, uTime: U.uTime, uNight: U.uNight, uLive, ...FX });
/** Lanterns that light their surroundings at the same time. */
export const LANTERNS_MAX = 16;

/** What ctx.light() gives back: carry it about, turn it down. Costs four numbers when something changes, nothing when not. */
export class Light {
  private k = 1;
  constructor(private readonly own: Halos, private readonly i: number, private readonly r: number) {}
  move(x: number, y: number, z: number): this { this.own.put(this.i, x, y, z, this.r * this.k); return this; }
  /** 0 = out, 1 = as it was made: how far it reaches and how bright it is. */
  get power(): number { return this.k; }
  set power(k: number) { if (k !== this.k) { this.k = k; this.own.reach(this.i, this.r * k); } }
}

/**
 * Lanterns: ctx.light([x, y, z], { r: 1.6, color: '#ffb45a', word: ch }). Each is a painted halo plus real light on what stands around it
 * at night. The 16 nearest to the middle of the picture light the world; all of them have a halo.
 */
export class Halos {
  // Lists of fractions from the first entry on, so that nothing is boxed.
  private pos = new Float64Array(64);
  private col = new Float32Array(64);
  private word = new Uint8Array(16);
  private n = 0;
  private at: InstancedBufferAttribute | null = null;
  mesh: Mesh | null = null;
  add(at: V3, r: number, color: Col, word: number): Light {
    const c = rgb(color), i = this.n++, o = i * 4;
    if (this.n > this.word.length) { const p = new Float64Array(this.pos.length * 2), k = new Float32Array(this.col.length * 2), w = new Uint8Array(this.word.length * 2); p.set(this.pos); k.set(this.col); w.set(this.word); this.pos = p; this.col = k; this.word = w; }
    this.pos[o] = at[0]; this.pos[o + 1] = at[1]; this.pos[o + 2] = at[2]; this.pos[o + 3] = r; this.col[o] = c[0]; this.col[o + 1] = c[1]; this.col[o + 2] = c[2]; this.col[o + 3] = word / 255; this.word[i] = word;
    return new Light(this, i, r);
  }
  /** Light: one of them has moved. */
  put(i: number, x: number, y: number, z: number, r: number): void {
    const p = this.pos, o = i * 4; if (p[o] === x && p[o + 1] === y && p[o + 2] === z && p[o + 3] === r) return;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = r; if (!this.at) return;
    const k = this.live.at(i); if (k >= 0) { const a = this.live.all; a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = r; } else { this.at.setXYZW(i, x, y, z, r); this.at.needsUpdate = true; }
  }
  private readonly live = new Live(24, 1, (i, o) => { this.at!.setXYZW(i, o / 4, 0, 0, -1); this.at!.needsUpdate = true; }, (i) => { const p = this.pos, o = i * 4; this.at!.setXYZW(i, p[o], p[o + 1], p[o + 2], p[o + 3]); this.at!.needsUpdate = true; });
  reach(i: number, r: number): void { const p = this.pos, o = i * 4; this.put(i, p[o], p[o + 1], p[o + 2], r); }
  build(to: Scene): void {
    if (!this.n) return;
    const g = quad();
    g.setAttribute('iPos', (this.at = new InstancedBufferAttribute(new Float32Array(this.pos.subarray(0, this.n * 4)), 4))); g.setAttribute('iCol', new InstancedBufferAttribute(this.col.slice(0, this.n * 4), 4));
    g.instanceCount = this.n;
    this.mesh = still(new Mesh(g, haloMat(this.live.box))); to.add(this.mesh);
  }
  dispose(): void { this.mesh?.geometry.dispose(); (this.mesh?.material as RawShaderMaterial | undefined)?.dispose(); }
  private best = new Int16Array(LANTERNS_MAX);
  private dist = new Float32Array(LANTERNS_MAX);
  /** Hands the nearest lanterns to the shaders. Returns how many. */
  /** Rehearsal: forty lamps (more than can light the world), half of them in a flood that is on its way, some outside of it. When the first colour comes in play, the code has seen it all. */
  practise(): void { const s = Halos.stage; s.at.x = (s.at.x + 0.37) % 9; nearest(s.pos, s.word, 40, s.a, s.b, s.at, this.best, this.dist, s.out); }
  private static readonly stage = (() => { const pos = new Float64Array(160).map((_, i) => (i & 3) === 3 ? (i % 5 ? 1.3 : 0) : Math.sin(i * 7.7) * 3.5), word = new Uint8Array(40).map((_, i) => (i % 9 < 5 ? 0 : i % 5)), a = new Float32Array(20), b = new Float32Array(10).fill(0.7); [1e4, 5.5, -1e4, 6.5, 1e4].forEach((r, c) => { a[c * 4 + 3] = r; }); b[6] = b[8] = -0.6; return { pos, word, a, b, at: new Vector3(0.1, 0.2, 0.3), out: new Float32Array(LANTERNS_MAX * 4) }; })();
  light(at: Vector3, reveal: Reveal): number { return this.n ? nearest(this.pos, this.word, this.n, reveal.a, reveal.b, at, this.best, this.dist, U.uLan.value) : 0; }
}
/** (One loop outside the class: the browser makes it fast within a few frames.) How far the colour of a lamp's word has come is Reveal.reached(). */
function nearest(pos: Float64Array, word: Uint8Array, count: number, a: Float32Array, b: Float32Array, at: Vector3, best: Int16Array, dist: Float32Array, out: Float32Array): number {
  const ax = at.x, ay = at.y, az = at.z; let n = 0;
  for (let i = 0; i < count; i++) {
    const o = i * 4, x = pos[o], y = pos[o + 1], z = pos[o + 2]; if (pos[o + 3] <= 0) continue;
    const c = word[i] * 4, r = a[c + 3]; if (r <= -1e4) continue;
    const outside = b[word[i] * 2] < 0; // colour beyond the radius, blank within
    if (r < 1e4) { const ex = a[c] - x, ey = a[c + 1] - y, ez = a[c + 2] - z, far = r - Math.sqrt(ex * ex + ey * ey + ez * ez); if (outside ? far >= 2 : far <= 0) continue; } else if (outside) continue;
    const dx = x - ax, dy = y - ay, dz = z - az, d = dx * dx + dy * dy + dz * dz;
    let j = Math.min(n, LANTERNS_MAX - 1);
    if (n === LANTERNS_MAX && d >= dist[j]) continue;
    while (j > 0 && dist[j - 1] > d) { dist[j] = dist[j - 1]; best[j] = best[j - 1]; j--; }
    dist[j] = d; best[j] = i; if (n < LANTERNS_MAX) n++;
  }
  for (let j = 0; j < n; j++) {
    const i = best[j], o = i * 4, q = j * 4, x = pos[o], y = pos[o + 1], z = pos[o + 2], c = word[i] * 4, r = a[c + 3]; let k = 1;
    if (r < 1e4) { const ex = a[c] - x, ey = a[c + 1] - y, ez = a[c + 2] - z; k = Math.max(0, Math.min(1, (r - Math.sqrt(ex * ex + ey * ey + ez * ez)) / 2)); }
    if (b[word[i] * 2] < 0) k = 1 - k;
    out[q] = x; out[q + 1] = y; out[q + 2] = z; out[q + 3] = pos[o + 3] * 0.5 * k;
  }
  return n;
}

interface DriftDef { n: number; box: [number, number, number]; fall: [number, number, number, number]; shape: [number, number, number]; a: Col; b: Col; gust: number; round: number; add: number; amount: (m: Mood) => number }
const KINDS: DriftDef[] = [
  { n: 900, box: [34, 18, 26], fall: [0.75, 0.45, 0.042, 0.6], shape: [1, 0, 0], a: '#ffffff', b: '#e6edf6', gust: 1.6, round: 1, add: 0, amount: (m) => m.num('snowfall') },
  { n: 1300, box: [30, 18, 22], fall: [11, 0, 0.014, 0], shape: [32, 0, 0], a: '#dfe8ee', b: '#a9bccb', gust: 2.4, round: 0, add: 0, amount: (m) => m.num('rain') },
  { n: 260, box: [32, 15, 24], fall: [0.55, 0.7, 0.075, 1.5], shape: [0.8, 1, 0], a: '#f7c9d0', b: '#fbe6e6', gust: 2.2, round: 1, add: 0, amount: (m) => m.num('petals') },
  { n: 160, box: [32, 15, 24], fall: [0.6, 0.8, 0.12, 1.7], shape: [0.95, 1, 0], a: '#c8452c', b: '#e39a35', gust: 2.4, round: 2, add: 0, amount: (m) => m.num('leaves') },
  { n: 160, box: [22, 9, 18], fall: [-0.18, 0.9, 0.06, 0], shape: [1, 0, 1], a: '#ffd070', b: '#ff9a3c', gust: 0.6, round: 1, add: 1, amount: (m) => m.num('sparks') },
];

/** Snow, rain, petals, leaves, sparks. Driven by the mood; what isn't falling costs nothing. */
export class Weather {
  private items: { mesh: Mesh; def: DriftDef; shape: Vector4; drift: Vector2 }[] = [];
  private centre = new Vector3();
  private seen = 0;
  private moodSeen = -1;
  constructor() {
    const r = rng(77);
    for (const d of KINDS) {
      const g = quad(), seed = new Float32Array(d.n * 4), a = rgb(d.a), b = rgb(d.b), shape = new Vector4(...d.shape, 0), drift = new Vector2();
      for (let i = 0; i < seed.length; i++) seed[i] = r();
      g.setAttribute('seed', new InstancedBufferAttribute(seed, 4)); g.instanceCount = d.n;
      const m = fxMaterial(DRIFT_VERT, DRIFT_FRAG, {
        uTime: U.uTime, uCentre: { value: this.centre }, uBox: { value: new Vector3(...d.box) }, uFall: { value: new Vector4(...d.fall) }, uShape: { value: shape },
        uTintA: { value: new Vector3(...a) }, uTintB: { value: new Vector3(...b) }, uDrift: { value: drift }, uRound: { value: d.round }, uAdd: { value: d.add }, uNight: U.uNight, uWind: U.uWind, uRev: U.uRev, uRevX: U.uRevX, ...FX,
      });
      const mesh = still(new Mesh(g, m)); mesh.visible = false;
      this.items.push({ mesh, def: d, shape, drift });
    }
  }
  /** Moves the weather into the scene that is on screen. */
  attach(scene: Scene): void { for (const i of this.items) scene.add(i.mesh); }
  update(mood: Mood, at: Vector3): void {
    const dt = Math.min(0.1, Math.max(0, U.uTime.value - this.seen)); this.seen = U.uTime.value;
    this.centre.x = at.x; this.centre.y = at.y + 3; this.centre.z = at.z;
    if (mood.version !== this.moodSeen) {
      this.moodSeen = mood.version; this.breeze[0] = 0.25 + mood.num('wind');
      for (const i of this.items) { const a = i.def.amount(mood); i.mesh.visible = a > 0.01; i.shape.w = a; (i.mesh.geometry as InstancedBufferGeometry).instanceCount = i.def.n; }
    }
    // Added up step by step, so that nothing jumps when the wind changes.
    const w = U.uWind.value, s = this.breeze[0] * dt;
    for (let n = 0; n < this.items.length; n++) { const i = this.items[n]; if (!i.mesh.visible) continue; const k = i.def.gust * s; i.drift.x += w.x * k; i.drift.y += w.z * k; }
  }
  private readonly breeze = new Float64Array(1);
  /** Back to where it was when the game started: pictures for tests can be repeated exactly. */
  rewind(): void { this.seen = 0; for (const i of this.items) i.drift.set(0, 0); }
  get meshes(): Mesh[] { return this.items.map((i) => i.mesh); }
}

/** Crumbs of pigment that fly up behind a flood (FLECK_VERT in look.ts). One draw call, and only while one is on its way. */
export class Flecks {
  readonly mesh: Mesh;
  /** Share of them that is shown: less for players who want it calm. */
  amount = 1;
  private readonly from = new Vector4();
  private readonly run = new Vector4();
  constructor() {
    const g = quad(), r = rng(41), n = 2200, seed = new Float32Array(n * 4); for (let i = 0; i < seed.length; i++) seed[i] = r();
    g.setAttribute('seed', new InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    this.mesh = still(new Mesh(g, fxMaterial(FLECK_VERT, FLECK_FRAG, { uFrom: { value: this.from }, uRun: { value: this.run }, tA: U.tA, uEye: U.uEye, uPan: U.uPan, uAspect: U.uAspect, uWind: U.uWind, uNight: U.uNight, ...FX }))); this.mesh.visible = false;
  }
  update(front: Float64Array | null): void {
    const on = !!front && front[5] > 0; if (this.mesh.visible !== on) this.mesh.visible = on;
    if (on) { this.from.set(front[0], front[1], front[2], front[3]); this.run.set(front[4], front[5], this.amount, 0); }
  }
}

/**
 * Something always passes by: every half minute or so wild geese cross the sky in a hooked line, at night sometimes a star falls instead. They fly 300 m away, so
 * mountains, roofs and rooms hide them by themselves. One drawing, and only while something is there.
 */
export class Passing {
  readonly mesh: Mesh;
  private readonly at = new Vector4(); private readonly go = new Vector4(); private readonly dice = rng(77); private wait = 21; private long = 0;
  constructor() {
    const g = quad(), r = rng(9), n = 7, seed = new Float32Array(n * 4); for (let i = 0; i < n; i++) { seed[i * 4] = i; for (let k = 1; k < 4; k++) seed[i * 4 + k] = r(); }
    g.setAttribute('seed', new InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    this.mesh = still(new Mesh(g, fxMaterial(PASS_VERT, PASS_FRAG, { uAt: { value: this.at }, uGo: { value: this.go }, uInk: U.uInk, tA: U.tA, ...FX }))); this.mesh.visible = false;
  }
  /** A new place: nothing is in the air yet. */
  arrive(): void { this.mesh.visible = false; this.wait = 16 + this.dice() * 14; this.go.z = 0; }
  /** free: nothing else is going on that wants to be looked at. */
  update(dt: number, eye: Vector3, fwd: Vector3, right: Vector3, up: Vector3, fov: number, aspect: number, night: number, free: boolean): void {
    if (this.mesh.visible) { if ((this.go.z += dt) > this.long) { this.mesh.visible = false; this.wait = 32 + this.dice() * 30; } return; }
    if ((this.wait -= dt) > 0 || !free) return;
    const r = this.dice, tall = 600 * Math.tan((fov * Math.PI) / 360), s = tall / 10, star = night > 0.6 && r() < 0.45, side = r() < 0.62 ? -1 : 1; // (geese that come home fly to the left)
    const x = star ? (r() - 0.5) * aspect * 5 - side * 1.6 : -side * (aspect * 5 + 1.2), y = star ? 3.4 + r() * 1.3 : 2.5 + r() * 1.6, dy = star ? -0.42 - r() * 0.25 : (r() - 0.72) * 0.16, l = Math.hypot(1, dy);
    this.at.set(eye.x + fwd.x * 300 + (right.x * x + up.x * y) * s, eye.y + fwd.y * 300 + (right.y * x + up.y * y) * s, eye.z + fwd.z * 300 + (right.z * x + up.z * y) * s, s);
    this.go.set(side / l, dy / l, 0, star ? 1 : 0); this.long = star ? 0.85 : (aspect * 10 + 5) / 0.95; this.mesh.visible = true;
  }
}

/** The answer to every click, in the very next picture: a drop of ink. */
export class Drops {
  private readonly at = new Float32Array(16);
  private readonly k = new Float32Array(16);
  private next = 0;
  private live = 0;
  readonly mesh: Mesh;
  constructor() {
    const g = quad(); g.setAttribute('slot', new InstancedBufferAttribute(new Float32Array([0, 1, 2, 3]), 1)); g.instanceCount = 4;
    this.mesh = still(new Mesh(g, paintMaterial(DROP_VERT, DROP_FRAG, { uDrop: { value: this.at }, uDropK: { value: this.k }, uInk: U.uInk })));
    this.mesh.visible = false;
    for (let i = 0; i < 4; i++) this.at[i * 4 + 3] = 1;
  }
  /** facing = a ring around a thing, towards the viewer; otherwise it lies on the ground. */
  add(x: number, y: number, z: number, radius: number, facing: boolean): void {
    const o = this.next * 4; this.next = (this.next + 1) & 3;
    this.at[o] = x; this.at[o + 1] = y; this.at[o + 2] = z; this.at[o + 3] = 0.04; this.k[o] = radius; this.k[o + 1] = facing ? 1 : 0; this.k[o + 2] = (x * 7.3 + z * 3.1) % 6.28;
    this.live = 0.7; this.mesh.visible = true;
  }
  update(dt: number): void {
    if (this.live <= 0) return;
    this.live -= dt;
    for (let o = 3; o < 16; o += 4) if (this.at[o] < 1) this.at[o] = Math.min(1, this.at[o] + dt / 0.6);
    if (this.live <= 0) this.mesh.visible = false;
  }
}
