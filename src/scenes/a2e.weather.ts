/**
 * Weather is an animal here. It comes out of the chimney, trots after her, and does what it is. One at a time.
 *
 *   w.come('雲')          out of the chimney, and to wherever home() says          w.leave()   it rains itself away
 *   w.goto(at)            and stays there: on the drum, on the frog, in a lap
 *   w.nap 0..1  w.eyes 0..1  w.tail 0..1     for the small thunder: asleep, awake, and what grows out of it
 */
import { Vector3, type InstancedMesh, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { depthMaterial, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { CH_ALWAYS, Geo, rng, TAU, type V3 } from '../kit/geo';
import { AT } from './a2e.plan';

export type Kind = '雲' | '雪' | '雫' | '雷';
export const KINDS: readonly Kind[] = ['雲', '雪', '雫', '雷'];
/** How high the middle of each one is above its feet. */
const TALL: Record<Kind, number> = { 雲: 0.42, 雪: 0.30, 雫: 0.62, 雷: 0.24 };

function cloud(g: Geo, word: number, col: { base: string; low: string; top: string }, list: readonly (readonly [number, number, number, number])[], kind: 'cloud' | 'cloth' = 'cloud'): void {
  g.group(() => { for (const [x, y, z, r] of list) g.sphere(r, { seg: 13 }).noise(r * 0.05, 3).move(x, y, z); }, { kind, word, color: col.base, oneId: true, line: 'bold' }).gradient(col.low, col.top, 'y', 0.05, 0.85);
}
const FALL = /* glsl */ `{ float s = fract(iaux.y * .1373), t = fract(uTime * (.26 + .16 * s) + s * 7.31); vec3 c0 = instanceMatrix[3].xyz; wp = (wp - c0) * step(.01, uAt.w) * smoothstep(0., .08, t) * smoothstep(1., .9, t) + uAt.xyz + vec3(c0.x + sin(uTime * 1.3 + s * 20.) * .05, -t * uAt.w, c0.z + cos(uTime * 1.1 + s * 31.) * .05); }`;

export class Weather {
  readonly pos = new Vector3(0, -40, 0); private readonly vel = new Vector3(); private readonly goal = new Vector3(0, -40, 0);
  readonly of = {} as Record<Kind, Mesh>; kind: Kind | null = null; private readonly flakes: InstancedMesh; private readonly at = { value: { x: 0, y: -40, z: 0, w: 0 } };
  /** Where it goes when nobody says anything: near her. */ home: (out: Vector3) => void = (o) => { o.set(0, 1, 0); };
  private stays: V3 | null = null; private t = 0; private hop = 0; private squash = 0; private sv = 0; /** 1 = here */ size = 0; private grown = 0; /** Something heavy sits on it. */ load = 0; /** How large it is when it is all there. */ full = 1; /** It can be carried: then it does not trot. */ still = false;
  private readonly eyes: Mesh; private readonly lids: Mesh; nap = 0; private spark = 0; private blink = 2; /** No feet on the ground: it floats. */ float = 0; yaw = 0; private fell = 0;
  constructor(readonly ctx: SceneCtx, W: { cloud: number; snow: number; cat: number }, only: readonly Kind[]) {
    const mk = (seed: number, f: (g: Geo) => void): Mesh => { const g = ctx.geo(seed); f(g); const m = ctx.prop(g, { shadow: 'live' }); m.visible = false; return m; };
    if (only.includes('雲')) this.of.雲 = mk(441, (g) => cloud(g, W.cloud, { base: '#c4cde6', low: '#8d9ac4', top: '#eef1fa' }, [[0, 0, 0, 0.42], [0.42, -0.06, 0.05, 0.33], [-0.42, -0.05, 0.04, 0.34], [0.20, 0.22, -0.05, 0.30], [-0.20, 0.24, -0.04, 0.31], [0.70, -0.13, 0, 0.21], [-0.70, -0.12, 0, 0.22], [0.10, -0.10, 0.28, 0.28], [-0.24, -0.12, 0.24, 0.25], [0.36, -0.14, 0.22, 0.20]]));
    if (only.includes('雪')) this.of.雪 = mk(442, (g) => { cloud(g, W.snow, { base: '#dfe8f6', low: '#9fb4d8', top: '#fbfdff' }, [[0, 0, 0, 0.27], [0.27, -0.03, 0, 0.22], [-0.27, -0.03, 0, 0.23], [0.12, 0.14, 0, 0.20], [-0.13, 0.15, 0, 0.19], [0.46, -0.07, 0, 0.14], [-0.46, -0.07, 0, 0.15], [0, -0.06, 0.18, 0.18]]); for (let i = 0; i < 5; i++) g.cone(0.022, 0.16 + 0.05 * (i % 3), { sides: 5, kind: 'glass', word: W.snow, color: '#bfe0f4', line: 'thin' }).rotX(Math.PI).move(-0.34 + i * 0.17, -0.18, 0.06); });
    if (only.includes('雫')) this.of.雫 = mk(443, (g) => { g.group(() => { g.lathe([[0, -0.60], [0.22, -0.56], [0.44, -0.42], [0.56, -0.18], [0.54, 0.08], [0.40, 0.34], [0.22, 0.56], [0.08, 0.76], [0, 0.88]], { sides: 22, kind: 'glass', color: '#7fc0e6' }).tint((x, y) => (y < -0.30 ? '#4f93cc' : x > 0.12 && y > -0.1 ? '#b8e2f4' : undefined)); g.sphere(1, { seg: 9, kind: 'paper', color: '#ffffff', line: 'thin' }).scale(0.07, 0.15, 0.03).rotZ(0.35).move(-0.28, 0.10, 0.44); g.sphere(0.04, { seg: 7, kind: 'paper', color: '#ffffff', line: 'thin' }).move(-0.33, -0.12, 0.44); }, { word: W.cloud, line: 'bold' }); });
    if (only.includes('雷')) this.of.雷 = mk(444, (g) => { // a loaf: that is how cats lie
      cloud(g, W.cat, { base: '#54437e', low: '#372b5c', top: '#7d6aae' }, [[0, 0, 0, 0.24], [0.22, -0.02, 0, 0.20], [-0.20, -0.02, 0, 0.21], [0.05, 0.10, 0, 0.18], [0.38, -0.05, 0, 0.13], [-0.36, 0.10, 0.06, 0.20], [-0.48, 0.03, 0.10, 0.10], [-0.26, 0.02, 0.13, 0.12]], 'cloth');
      for (const e of [-1, 1]) g.cone(0.075, 0.15, { sides: 6, kind: 'cloth', word: W.cat, color: '#54437e', line: 'bold' }).rotZ(-e * 0.28).move(-0.36 + e * 0.105, 0.24, 0.06); for (const x of [-0.24, -0.08, 0.14]) g.sphere(0.06, { seg: 8, kind: 'cloth', word: W.cat, color: '#7d6aae' }).scale(1.1, 0.7, 1).move(x, -0.19, 0.16);
      g.plate([[-0.015, 0.105], [0.055, 0.105], [0.022, 0.030], [0.066, 0.030], [-0.030, -0.095], [0.000, -0.005], [-0.045, -0.005]], 0.012, { kind: 'gold', word: CH_ALWAYS, color: '#ffd24a', line: 'thin' }).rotX(-0.10).rotZ(-0.12).move(0.10, 0.03, 0.235); // the mark of the family
      for (const e of [-1, 1]) for (const k of [-1, 1]) g.rod([-0.38 + e * 0.12, 0.075, 0.25], [-0.38 + e * 0.27, 0.075 + k * 0.035, 0.27], 0.005, { sides: 3, kind: 'ink', word: CH_ALWAYS, color: '#f4d67a', line: 'thin', id: 0 }); g.sphere(0.020, { seg: 7, kind: 'ink', word: CH_ALWAYS, color: '#f0a0a8', line: 'thin' }).scale(1.2, 0.8, 1).move(-0.37, 0.095, 0.262); });
    const face = (seed: number, f: (g: Geo) => void): Mesh => { const g = ctx.geo(seed); f(g); const m = ctx.prop(g, { shadow: false }); m.visible = false; return m; };
    this.eyes = face(445, (g) => { for (const e of [-1, 1]) { g.sphere(1, { seg: 10, kind: 'emissive', word: CH_ALWAYS, color: '#ffd84a', line: 'normal' }).scale(0.040, 0.046, 0.020).move(-0.37 + e * 0.082, 0.135, 0.243); g.sphere(1, { seg: 7, kind: 'ink', word: CH_ALWAYS, color: '#1b191d', line: 'thin' }).scale(0.011, 0.032, 0.01).move(-0.37 + e * 0.082, 0.135, 0.262); } });
    this.lids = face(446, (g) => { for (const e of [-1, 1]) g.tube([[-0.042, 0.006, 0], [-0.02, -0.014, 0.004], [0.02, -0.014, 0.004], [0.042, 0.006, 0]], 0.0115, { sides: 5, kind: 'ink', word: CH_ALWAYS, color: '#ffd96a', line: 'thin', id: 0 }).move(-0.37 + e * 0.082, 0.135, 0.258); });
    const f = ctx.geo(447); f.ico(0.026, 1, { kind: 'paper', word: CH_ALWAYS, color: '#ffffff', line: 'thin', id: 0 }); const R = rng(5), o = { inst: true, head: 'uniform vec4 uAt;', uniforms: { uAt: this.at as never }, vert: FALL };
    this.flakes = ctx.instances(f, Array.from({ length: 34 }, () => { const a = R() * TAU, r = Math.sqrt(R()) * 0.50; return { at: [Math.cos(a) * r, 0, Math.sin(a) * r * 0.7] as V3, scale: R.range(0.7, 1.35) }; }), { shadow: false, material: ctx.own(worldMaterial(o)), depth: ctx.own(depthMaterial(o)) }); this.flakes.frustumCulled = false; this.flakes.visible = false;
    ctx.onUpdate((dt) => this.update(dt));
  }
  get here(): boolean { return this.kind !== null; }
  /** Out of the chimney. The one that was there rains away. */
  async come(k: Kind): Promise<void> {
    if (this.kind) this.rainOff(); const [x, y, z] = AT.mouth, c = this.ctx; this.stays = null; this.load = 0; this.nap = 0; this.still = false; this.float = 0; this.kind = k; this.size = 0.2; this.fell = 0; this.pos.set(x, y, z); this.vel.set(0, 2.2, 0); this.goal.set(x, y + 0.9, z);
    fx?.puff([x, y + 0.2, z + 0.4], { size: 1.1, quiet: true }); audio.sfx('pof', { pitch: k === '雫' ? 5 : k === '雷' ? -5 : 0 }); for (const n of KINDS) if (this.of[n]) this.of[n].visible = n === k; void c.tween(0.45, (q) => { this.size = 0.2 + 0.8 * q; }); this.hold = 1; await c.wait(0.75); this.hold = 0;
  }
  private hold = 0;
  /** As it lies there after the page was closed. */
  set(k: Kind | null, at?: V3): void { for (const n of KINDS) if (this.of[n]) this.of[n].visible = n === k; this.kind = k; this.size = 1; this.hold = 0; if (at) { this.stays = at; this.pos.set(...at); this.goal.set(...at); } else if (k) { this.home(this.goal); this.pos.copy(this.goal); this.pos.y += TALL[k]; } this.vel.set(0, 0, 0); }
  goto(at: V3 | null): void { this.stays = at; }
  get staying(): boolean { return this.stays !== null; }
  /** How far it still has to go. */ get way(): number { return this.pos.distanceTo(this.goal); }
  async arrives(limit = 4): Promise<void> { const t = this.ctx.time; await this.ctx.until(() => this.way < 0.16 || this.ctx.time - t > limit); }
  /** It has done what it came for. */
  rainOff(): void { const p = this.pos, k = this.kind; if (!k) return; const at: V3 = [p.x, p.y, p.z]; if (k === '雪') fx?.scraps(at, { n: 12, size: 0.8, color: '#ffffff', quiet: true }); else fx?.water(at, { n: 12, size: 0.6, quiet: true }); fx?.puff(at, { size: 0.7, quiet: true }); audio.sfx(k === '雫' ? 'splash' : 'pof', { gain: 0.5, pitch: 7 }); this.of[k].visible = false; this.eyes.visible = this.lids.visible = false; this.kind = null; }
  poke(k = 1): void { this.sv -= 3.2 * k; }
  private update(dt: number): void {
    const k = this.kind; this.t += dt; const fl = k === '雪', wet = fl && !this.dry; if (this.flakes.visible !== wet) this.flakes.visible = wet; if (!k) return; const m = this.of[k], g = this.goal, p = this.pos, v = this.vel, t = this.t;
    if (!this.hold) { if (this.stays) g.set(this.stays[0], this.stays[1], this.stays[2]); else { this.home(g); g.y += TALL[k]; } }
    const dx = g.x - p.x, dy = g.y - p.y, dz = g.z - p.z, far = Math.sqrt(dx * dx + dz * dz), stiff = this.still ? 60 : 7.5, damp = Math.exp(-dt * (this.still ? 14 : 4.6)); v.x = (v.x + dx * stiff * dt) * damp; v.y = (v.y + dy * stiff * dt) * damp; v.z = (v.z + dz * stiff * dt) * damp;
    { const s = Math.sqrt(v.x * v.x + v.z * v.z), top = this.hold ? 9 : 5.2; if (s > top && !this.still) { v.x *= top / s; v.z *= top / s; } } p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    // it trots: small hops, as long as it is on its way over the ground
    const speed = Math.sqrt(v.x * v.x + v.z * v.z), run = this.stays || this.hold || fl || this.still ? 0 : Math.min(1, speed / 1.6); this.hop += dt * (4 + speed * 1.6); const h = Math.abs(Math.sin(this.hop)) * 0.24 * run; if (far > 0.05 && Math.abs(v.x) > 0.3 && k !== '雷') this.yaw += (Math.max(-0.5, Math.min(0.5, v.x * 0.25)) - this.yaw) * Math.min(1, dt * 5); else this.yaw += (0 - this.yaw) * Math.min(1, dt * 3);
    this.sv += (-this.squash * 90 - this.sv * 7) * dt; this.squash += this.sv * dt; const bob = Math.sin(t * (k === '雷' ? 1.35 : 1.9)) * (k === '雫' ? 0.045 : 0.026) * (1 - 0.6 * run), q = Math.max(-0.4, Math.min(0.4, this.squash + bob - this.load * 0.30 - run * 0.10 * Math.cos(this.hop * 2) - v.y * 0.02)), s = this.size * this.full, purr = k === '雷' ? this.nap * 0.010 * Math.sin(t * 38) : 0;
    m.position.set(p.x, p.y + h + (fl || this.float ? Math.sin(t * 1.7) * 0.05 : 0), p.z); m.rotation.set(0, this.yaw + purr, (fl ? 0.05 * Math.sin(t * 2.3) : 0) + (k === '雫' ? Math.sin(t * 2.7) * 0.06 : 0)); m.scale.set(s * (1 - q * 0.6), s * (1 + q), s * (1 - q * 0.6)); this.grown = s;
    if (fl) { const a = this.at.value; a.x = m.position.x; a.y = m.position.y - 0.16; a.z = m.position.z + 0.04; a.w = Math.max(0.3, this.floor === null ? m.position.y : m.position.y - this.floor) - 0.1; }
    const cat = k === '雷'; this.blink -= dt; if (this.blink < -0.12) this.blink = 2.2 + ((this.t * 7.3) % 3); const awake = cat && this.nap < 0.5 && this.blink > 0; if (this.eyes.visible !== awake) this.eyes.visible = awake; const shut = cat && !awake; if (this.lids.visible !== shut) this.lids.visible = shut; if (cat) for (const e of [this.eyes, this.lids]) { e.position.copy(m.position); e.rotation.copy(m.rotation); e.scale.copy(m.scale); }
    if (cat) { this.spark -= dt; if (this.spark < 0) { this.spark = 1.1 + ((this.t * 3.7) % 1.4) + this.nap * 2; fx?.sparkle([p.x + Math.sin(t * 9) * 0.35, p.y + 0.22, p.z + 0.2], { n: 2, size: 0.32, quiet: true }); } }
  }
  /** Where the flakes stop. */ floor: number | null = null; /** No flakes: something else falls out of it (a2e.play.ts, rainSign). */ dry = false;
}
