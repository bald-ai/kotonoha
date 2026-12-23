/** Light halos and weather: see-through things, one draw call per kind, all motion in the vertex shader. */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector2, Vector3, Vector4, type RawShaderMaterial, type Scene } from 'three';
import { rgb, rng, type Col, type V3 } from '../kit/geo';
import { DRIFT_FRAG, DRIFT_VERT, DROP_FRAG, DROP_VERT, HALO_FRAG, HALO_VERT } from './look';
import { fxMaterial, paintMaterial, U } from './materials';
import type { Reveal } from './reveal';
import type { Mood } from './mood';

const quad = () => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const still = (m: Mesh) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; return m; };

const FX = { tB: U.tB, uUse: U.uUse, uOut: U.uOut };
const haloMat = fxMaterial(HALO_VERT, HALO_FRAG, { uRev: U.uRev, uRevX: U.uRevX, uTime: U.uTime, uNight: U.uNight, ...FX });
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
  private pos: number[] = [];
  private col: number[] = [];
  private at: InstancedBufferAttribute | null = null;
  mesh: Mesh | null = null;
  add(at: V3, r: number, color: Col, word: number): Light { const c = rgb(color); this.pos.push(at[0], at[1], at[2], r); this.col.push(c[0], c[1], c[2], word / 255); return new Light(this, this.pos.length / 4 - 1, r); }
  /** Light: one of them has moved. */
  put(i: number, x: number, y: number, z: number, r: number): void { const p = this.pos, o = i * 4; if (p[o] === x && p[o + 1] === y && p[o + 2] === z && p[o + 3] === r) return; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = r; if (this.at) { this.at.setXYZW(i, x, y, z, r); this.at.needsUpdate = true; } }
  reach(i: number, r: number): void { const p = this.pos, o = i * 4; this.put(i, p[o], p[o + 1], p[o + 2], r); }
  build(to: Scene): void {
    if (!this.pos.length) return;
    const g = quad();
    g.setAttribute('iPos', (this.at = new InstancedBufferAttribute(new Float32Array(this.pos), 4))); g.setAttribute('iCol', new InstancedBufferAttribute(new Float32Array(this.col), 4));
    g.instanceCount = this.pos.length / 4;
    this.mesh = still(new Mesh(g, haloMat)); to.add(this.mesh);
  }
  dispose(): void { this.mesh?.geometry.dispose(); }
  private best = new Int16Array(LANTERNS_MAX);
  private dist = new Float32Array(LANTERNS_MAX);
  /** Hands the nearest lanterns to the shaders. Returns how many. */
  light(at: Vector3, reveal: Reveal): number {
    const { pos, col, best, dist } = this, out = U.uLan.value; let n = 0;
    for (let i = 0; i * 4 < pos.length; i++) {
      const o = i * 4, k = reveal.reached(Math.round(col[o + 3] * 255), pos[o], pos[o + 1], pos[o + 2]);
      if (k <= 0 || pos[o + 3] <= 0) continue;
      const dx = pos[o] - at.x, dy = pos[o + 1] - at.y, dz = pos[o + 2] - at.z, d = dx * dx + dy * dy + dz * dz;
      let j = Math.min(n, LANTERNS_MAX - 1);
      if (n === LANTERNS_MAX && d >= dist[j]) continue;
      while (j > 0 && dist[j - 1] > d) { dist[j] = dist[j - 1]; best[j] = best[j - 1]; j--; }
      dist[j] = d; best[j] = i; if (n < LANTERNS_MAX) n++;
    }
    for (let j = 0; j < n; j++) { const o = best[j] * 4; out[j * 4] = pos[o]; out[j * 4 + 1] = pos[o + 1]; out[j * 4 + 2] = pos[o + 2]; out[j * 4 + 3] = pos[o + 3] * 0.5 * reveal.reached(Math.round(col[o + 3] * 255), pos[o], pos[o + 1], pos[o + 2]); }
    return n;
  }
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
  private items: { mesh: Mesh; def: DriftDef; shape: Vector4 }[] = [];
  private centre = new Vector3();
  private seen = 0;
  constructor() {
    const r = rng(77);
    for (const d of KINDS) {
      const g = quad(), seed = new Float32Array(d.n * 4), a = rgb(d.a), b = rgb(d.b), shape = new Vector4(...d.shape, 0);
      for (let i = 0; i < seed.length; i++) seed[i] = r();
      g.setAttribute('seed', new InstancedBufferAttribute(seed, 4)); g.instanceCount = d.n;
      const m = fxMaterial(DRIFT_VERT, DRIFT_FRAG, {
        uTime: U.uTime, uCentre: { value: this.centre }, uBox: { value: new Vector3(...d.box) }, uFall: { value: new Vector4(...d.fall) }, uShape: { value: shape },
        uTintA: { value: new Vector3(...a) }, uTintB: { value: new Vector3(...b) }, uDrift: { value: new Vector2() }, uRound: { value: d.round }, uAdd: { value: d.add }, uNight: U.uNight, uWind: U.uWind, uRev: U.uRev, uRevX: U.uRevX, ...FX,
      });
      const mesh = still(new Mesh(g, m)); mesh.visible = false;
      this.items.push({ mesh, def: d, shape });
    }
  }
  /** Moves the weather into the scene that is on screen. */
  attach(scene: Scene): void { for (const i of this.items) scene.add(i.mesh); }
  update(mood: Mood, at: Vector3): void {
    const dt = Math.min(0.1, Math.max(0, U.uTime.value - this.seen)); this.seen = U.uTime.value;
    this.centre.x = at.x; this.centre.y = at.y + 3; this.centre.z = at.z;
    for (const i of this.items) {
      const a = i.def.amount(mood);
      i.mesh.visible = a > 0.01;
      if (!i.mesh.visible) continue;
      i.shape.w = a; (i.mesh.geometry as InstancedBufferGeometry).instanceCount = i.def.n;
      // Added up step by step, so that nothing jumps when the wind changes.
      const d = (i.mesh.material as RawShaderMaterial).uniforms.uDrift.value as Vector2, k = i.def.gust * (0.25 + mood.num('wind')) * dt, w = U.uWind.value;
      d.x += w.x * k; d.y += w.z * k;
    }
  }
  /** Back to where it was when the game started: pictures for tests can be repeated exactly. */
  rewind(): void { this.seen = 0; for (const i of this.items) ((i.mesh.material as RawShaderMaterial).uniforms.uDrift.value as Vector2).set(0, 0); }
  get meshes(): Mesh[] { return this.items.map((i) => i.mesh); }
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
