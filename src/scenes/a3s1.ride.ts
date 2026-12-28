/**
 * III-1: how a car moves. A push on the start lever, a pendulum under the rope, clouds that go by, a buffer that says boing until somebody
 * presses stop. The story asks where it is (`u`, 0..1) and is told nothing else.
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { Shot } from '../core/camera';
import { Geo, lerp, type V3 } from '../kit/geo';
import type { Car } from './a3s1.car';
import type { Crew } from './a3s1.crew';
import { bank, type Land } from './a3s1.land';
import { CAR, DOCK } from './a3s1.plan';

export class Ride {
  /** How far along the rope, 0..1. */ u = 0;
  /** What the driver wants: 0 stand, 1 go. */ want = 0;
  /** It is pushing against the buffer. */ atEnd = false;
  /** Metres per second. */ speed = 0; /** 1 = as fast as it can, less while somebody looks for something outside. */ pace = 1;
  private len: number; private swing = 0; private sv = 0; private push = 0; private phase = 0; private hits = 0; private t = 0;
  /** What the camera follows while we travel: it goes along exactly, and the paper with it. */
  readonly anchor = { pos: new Vector3() };
  private lead = 0; private base: number;
  /**
   * A shot that goes along with the car, laid out where the car will be when the camera arrives: then nothing has to catch up. `shot` is drawn
   * for the dock the car started from; `lead` = metres of room ahead of it.
   */
  shot(shot: Shot, seconds: number, lead = 0): Shot {
    const t = Math.min(1, this.u + (this.want ? (Math.max(this.speed, 0.6 * (this.len / this.seconds)) * seconds) / this.len : 0)), a = this.from, b = this.to, x = (b[0] - a[0]) * t, y = (b[1] - a[1]) * t, z = (b[2] - a[2]) * t; this.lead = lead; this.base = a[1] + y;
    const f = this.m.ctx.cam.floorY; this.anchor.pos.set(this.car.pos.x + lead, f + (this.car.pos.y - this.base) / 0.8, this.car.pos.z); this.m.ctx.cam.target = this.anchor; return { ...shot, look: [shot.look[0] + x + lead, shot.look[1] + y, shot.look[2] + z], follow: 1, dead: [0, 0], limit: undefined }; // (the rig mixes a shot with the one before it: no fence of the first picture may come along)
  }
  private clouds: Mesh[] = []; private pass = -1;
  constructor(readonly m: Crew, readonly car: Car, readonly from: V3, readonly to: V3, readonly seconds: number, private readonly land: Partial<Land>, private readonly buffer: boolean) {
    this.len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]); this.base = from[1]; this.place();
  }
  get moving(): boolean { return this.want > 0; }
  /** The cloud it flies through half way: three banks that sweep past, one of them behind the car. */
  build(): void {
    for (const [w, h, seed] of [[17, 4.6, 501], [13, 3.8, 502], [20, 5.2, 503]] as const) { const g = new Geo(90); bank(g, 0, 0, 0, w, h, 6, true, seed, 12); bank(g, -w * 0.32, -h * 0.35, 0.5, w * 0.7, h * 0.8, 4, true, seed + 20, 12); bank(g, w * 0.30, -h * 0.45, 0.9, w * 0.8, h * 0.75, 5, true, seed + 40, 12); const p = this.m.ctx.prop(g, { material: this.m.night.mat, shadow: false }); p.visible = false; this.clouds.push(p); }
  }
  /** At once at this place of the rope. */
  jump(u: number): void { this.u = u; this.atEnd = false; this.place(); }
  start(): void { this.want = 1; }
  stop(): void { if (this.want && !this.atEnd) this.sv += 0.10; this.want = 0; this.atEnd = false; }
  /** It wants to and must not: 20 cm, and back. */
  jerk(): void { this.push = 1; audio.sfx('clank'); this.sv += 0.055; }
  /** Called at every boing. */ bumped: (n: number) => void = () => { /* set by the cabin */ };
  /** Fly through the cloud now. */
  cloud(): void { if (this.pass < 0) this.pass = 0; }

  private place(): void { const { car, from: a, to: b, u } = this; car.pos.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)); }
  update(dt: number): void {
    const { car, len } = this, max = len / this.seconds, near = this.buffer ? 1 - 0.62 * Math.max(0, Math.min(1, (this.u - 0.93) / 0.05)) : 1; this.t += dt;
    const goal = this.want && !this.atEnd ? max * near * this.pace * (0.55 + 0.45 * Math.min(1, this.u * 14)) : 0, was = this.speed; this.speed += (goal - this.speed) * (1 - Math.exp(-dt * (goal > this.speed ? 0.9 : 2.4)));
    if (this.speed < 0.002 && !goal) this.speed = 0;
    this.u = Math.min(1, this.u + (this.speed * dt) / len); this.place();
    let dx = 0; const acc = dt > 0 ? (this.speed - was) / dt : 0;
    if (this.u >= 1 && this.want && !this.atEnd) { this.atEnd = true; this.phase = 0; this.hits = 0; this.speed = 0; this.sv += 0.05; if (this.buffer) audio.sfx('boing', { pan: this.m.pan(car.pos.x) }); }
    if (this.atEnd && this.buffer) { this.phase += dt * 1.75; const n = Math.floor(this.phase / Math.PI); if (n > this.hits) { this.hits = n; audio.sfx('boing', { pitch: n % 2 ? -2 : 0, gain: Math.max(0.35, 0.8 - n * 0.05), pan: this.m.pan(car.pos.x) }); this.sv += 0.030; this.bumped(n); } dx = -0.20 * Math.abs(Math.sin(this.phase)) ** 0.8; }
    if (this.push > 0) { this.push = Math.max(0, this.push - dt * 1.4); dx += 0.2 * Math.sin((1 - this.push) * Math.PI * 2.5) * this.push; }
    car.pos.x += dx;
    // a pendulum: it leans back when it starts, forward when it stops
    this.sv += (-this.swing * 2.6 - this.sv * 0.55 - acc * 0.42) * dt; this.swing += this.sv * dt; this.swing = Math.max(-0.05, Math.min(0.05, this.swing)); if (Math.abs(this.swing) < 2e-5 && Math.abs(this.sv) < 2e-5) this.swing = this.sv = 0; // at the platform it comes to rest, and then costs nothing
    car.swing = this.swing + 0.0035 * Math.sin(this.t * 0.8) * Math.min(1, this.speed * 2 + (this.u > 0 && this.u < 1 ? 0.25 : 0)); car.gauge = this.speed / max; car.run += this.speed * dt + (this.atEnd ? 0 : 0);
    const { wheel1, wheel2 } = this.land, turn = (this.want ? max : this.speed) * dt / 1.25; if (this.buffer && this.speed + this.want > 0) { if (wheel1) wheel1.rotation.z -= turn; if (wheel2) wheel2.rotation.z -= turn; }
    car.settle2(); if (this.pass >= 0) this.sweep(dt);
    const f = this.m.ctx.cam.floorY, { from: a, to: b } = this, v = this.speed / (3.2 * len); // the camera follows a little late: so it is told where the car will be then
    this.anchor.pos.set(car.pos.x - dx + this.lead + (b[0] - a[0]) * v, f + (car.pos.y - this.base + (b[1] - a[1]) * v) / 0.8, car.pos.z + (b[2] - a[2]) * v);
  }
  private sweep(dt: number): void {
    this.pass += dt; const T = 3.4, { car, clouds } = this; let on = false;
    clouds.forEach((c, i) => { const k = (this.pass - i * 0.55) / T, v = k > 0 && k < 1; c.visible = v; if (v) { on = true; c.position.set(car.pos.x + lerp(24, -26, k), car.pos.y + [0.3, 1.2, -0.4][i], car.pos.z + [3.6, -3.4, 5.4][i]); } });
    if (!on && this.pass > 0.1) this.pass = this.pass > T ? -1 : this.pass;
  }
}
/** The ride of part A and the last one, up into the dark. */
export const RISE = DOCK.high[1] - DOCK.low[1]; void CAR;
