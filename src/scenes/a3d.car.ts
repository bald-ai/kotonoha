/**
 * III-D: a car that stands, rolls, bumps and holds hands. Its word is a row of lamps on its side; when it is coupled, the first lamp slides to the left
 * and melts into the last lamp of the car before it: one lamp, big and golden, that belongs to both.
 */
import { Vector3, Vector4 } from 'three';
import { Actor } from '../core/actor';
import type { Light } from '../core/fx';
import { Puppet, type Rig } from '../core/puppet';
import type { SceneCtx } from '../core/scene';
import type { Lamp, LampLetters } from '../game/lamps';
import { mix, type V3 } from '../kit/geo';
import { HUE, model, topOf, WHEEL, type J, type RollId } from './a3d.cars';
import { C, LONG, PITCH, ROW } from './a3d.plan';

const HEAD = 'uniform vec4 uGo;';
const SURF = /* glsl */ `W -= uGo.xyz; nz = texture(uNoise, W.xz * .070 + W.y * vec2(.043, .064)); nf = texture(uNoise, W.xy * .29 + W.z * vec2(.18, .235));`;
const FRAG = 'W += uGo.xyz;';
export const LAMP = 0.56, BIG = 0.70, GOLD = '#ffd24a', DIM = 0.0;

export class Car extends Actor {
  readonly body: Puppet<J>; readonly ch: number; readonly top: number;
  /** Its word, left to right. An empty socket is a lamp without a letter. */ lamps: Lamp[] = [];
  /** 0 asleep .. 1 awake: eyes, and everything that moves by itself. */ wake = 0;
  /** Under how much snow: 1 all of it, 0 swept. */ hood = 1;
  /** 0 = its first lamp hangs on its own side .. 1 = it is the joint with the car before it. */ joinL = 0;
  /** 0 = its last lamp hangs on its own side .. 1 = it has slid to the end, where the next car takes it over. */ joinR = 0;
  /** Its last lamp has melted into the first one of the next car. */ given = false;
  /** Metres it has rolled: its wheels turn. */ rolled = 0;
  /** A push along the track: it leans, and swings back. */ private lean = 0; private leanV = 0;
  /** Everything that wobbles in this car. */ private wob = 0; private wobV = 0;
  /** What the special parts do: 0..1 each, moved by the play. */ readonly k = { a: 0.5, b: 0.5, c: 0.5, d: 0.5, e: 0.5 };
  /** Runs while it is awake. */ private life = 0.5;
  /** It stands across, and its lamps are larger: only on the ring. */ turn = 0; swell = 1;
  light: Light | null = null; private readonly go = new Vector4(); private dirty = true; private readonly last = new Vector4(1e9, 0, 0, 0);

  constructor(readonly id: RollId, readonly ctx: SceneCtx, letters: LampLetters, readonly text: string, readonly home: V3) {
    super(id); const m = model(id); this.ch = C[id]; this.top = topOf(id); this.k.a = this.k.b = this.k.c = this.k.d = this.k.e = 0; this.life = 0;
    this.body = new Puppet(m.rig as Rig<J>, m.geometry, { uniforms: { uGo: { value: this.go } }, head: HEAD, surface: SURF, frag: FRAG }); this.wear(this.body); this.pos.set(...home);
    for (const c of text) this.lamps.push(letters.add(c, { at: [0, -40, 0], size: LAMP, word: this.ch, color: HUE[id], lit: 0, tag: id }));
  }
  override rescue(): void { /* it stands on rails */ }
  /** x of lamp i in its own frame: spread from end to end; the outer ones slide into the joints. */
  private slot(i: number): number {
    const n = this.lamps.length, e = LONG / 2 - LAMP * 0.56, j = PITCH / 2, l = -e + (-j + e) * this.joinL, r = e + (j - e) * this.joinR;
    return n < 2 ? 0 : i === 0 ? l : i === n - 1 ? r : l + ((r - l) * i) / (n - 1);
  }
  /** World place of its first / last lamp. */
  end(right: boolean, out: Vector3): Vector3 { return out.set(this.pos.x + this.slot(right ? this.lamps.length - 1 : 0), this.pos.y + ROW, this.pos.z + 0.9); }
  /** On the way up all lamps go along with one matrix (LampLetters.ride): nobody writes them one by one. */ still = false;
  /** Says that its lamps have to be laid out again. */
  touch(): void { this.dirty = true; }
  /** Lamps where they belong now. Only when something has moved. */
  lay(): void {
    const p = this.pos, w = this.last, y = this.body.j.body.y; if (!this.dirty && w.x === p.x && w.y === p.y && w.z === p.z && Math.abs(w.w - y) < 0.002) return; this.light?.move(p.x, p.y + this.top * 0.62, p.z + 0.5); if (this.still) return; this.dirty = false; w.set(p.x, p.y, p.z, y); const n = this.lamps.length, hid = this.hood > 0.55 || !this.visible;
    for (let i = 0; i < n; i++) {
      const l = this.lamps[i], s = i === 0 ? this.joinL : 0, a = this.slot(i), b = 0.905 + 0.02 * s, co = Math.cos(this.turn), si = Math.sin(this.turn); l.pos.set(p.x + a * co + b * si, p.y + ROW + y, p.z - a * si + b * co); l.yaw = this.turn; l.size = (LAMP + (BIG - LAMP) * s) * this.swell; l.grow = hid || (i === n - 1 && this.given) ? 0 : 1; l.touch();
    }
  }
  /** Colour of one of its lamps: its own, or gold when it is a joint. */
  gild(k: number): void { const l = this.lamps[0], c = mix(HUE[this.id], GOLD, k); l.color(c); l.touch(); }
  /** Something has hit it (metres per second, sign = direction). */
  bump(v: number): void { this.leanV += v * 0.10; this.wobV += v * 1.4; }
  /** A small hop of everything in it. */
  jolt(k = 1): void { this.wobV += 3 * k; }

  override update(dt: number): void {
    if (!this.visible) return; this.t += dt; const d = Math.min(dt, 0.04), q = this.body.j, t = this.t, w = this.wake, k = this.k;
    this.leanV += (-this.lean * 90 - this.leanV * 7) * d; this.lean += this.leanV * d; this.wobV += (-this.wob * 130 - this.wobV * 4.2) * d; this.wob += this.wobV * d; if (Math.abs(this.lean) + Math.abs(this.leanV) < 1e-4) this.lean = this.leanV = 0; if (Math.abs(this.wob) + Math.abs(this.wobV) < 1e-4) this.wob = this.wobV = 0;
    q.w0.rz = q.w1.rz = -this.rolled / WHEEL; q.body.rz = this.lean; q.body.y = 0; this.life += dt * w;
    const o = w > 0.5 ? 1 : 0, blink = o && t % 4.3 < 0.13 ? 0 : o; q.open.sx = q.open.sy = q.open.sz = blink ? 1 : 0.001; q.shut.sx = q.shut.sy = q.shut.sz = blink ? 0.001 : 1; const o2 = o && (t + 1.7) % 5.1 < 0.13 ? 0 : o; q.open2.sx = q.open2.sy = q.open2.sz = o2 ? 1 : 0.001; q.shut2.sx = q.shut2.sy = q.shut2.sz = o2 ? 0.001 : 1;
    const s = Math.sin(t * 1.5), nod = (1 - w) * (0.10 + 0.05 * s); q.p.rx = nod; q.p.rz = this.wob * 0.12 - (1 - w) * 0.10; q.q.rx = nod * 0.8; q.q.rz = this.wob * 0.14 + (1 - w) * 0.12; q.p.sy = q.q.sy = 1 + 0.012 * Math.sin(t * (1.5 + w)) - this.wob * 0.05;
    const h = this.hood; q.hood.sx = 1 + (1 - h) * 0.12; q.hood.sy = Math.max(0.001, h > 0 ? h * (h < 1 ? 1 : 1) : 0.001); q.hood.sz = h > 0 ? 1 + (1 - h) * 0.25 : 0.001; if (h <= 0) q.hood.sx = 0.001;
    this.special(dt, q, w, k); this.go.x = this.pos.x - this.home[0]; this.go.y = this.pos.y - this.home[1]; this.go.z = this.pos.z - this.home[2]; this.body.place(this.pos, this.turn, 1); this.lay();
  }
  /** What makes it this car and no other. */
  private special(dt: number, q: Puppet<J>['j'], w: number, k: { a: number; b: number; c: number; d: number; e: number }): void {
    const t = this.t, o = this.wob; void dt;
    switch (this.id) {
      case 'light': q.a.ry = k.a; q.b.rz = k.b + o * 0.1; break;
      case 'toilet': q.a.ry = -1.9 * k.a; q.c.rz = o * 0.2; break;
      case 'record': q.a.ry = -this.life * 3.4 - k.a * 6; q.b.ry = -0.34 * w + k.b * 0.5 + 0.015 * Math.sin(t * 6.6) * w; q.b.rz = o * 0.12; q.c.sx = q.c.sz = 1 + 0.03 * w * Math.max(0, Math.sin(t * 6.6)) + o * 0.06; q.c.sy = 1 + 0.02 * w * Math.sin(t * 3.3); q.d.rx = this.life * 2; break;
      case 'door': q.a.ry = -1.75 * k.a; q.c.rz = 0.10 * Math.sin(t * 1.7) + o * 0.5; break;
      case 'ice': q.a.rz = o * 0.22 + 0.012 * Math.sin(t * 1.3); q.c.rz = o * 0.2; q.c.y = 0.10 * k.c; break;
      case 'soup': { const b = Math.max(0, Math.sin(t * 6.6)) * w; q.a.y = 0.05 * b + 0.12 * Math.abs(o); q.a.rz = 0.05 * Math.sin(t * 6.6 + 1) * w + o * 0.3; q.b.rz = o * 0.2; break; }
      case 'pudding': {
        const up = k.c, flat = k.e; q.a.sx = q.a.sz = (1 - o * 0.10 - up * 0.05) * (1 - 0.0 * flat); q.a.sy = (1 + o * 0.16 + 0.014 * Math.sin(t * 2.1) + up * 0.10) * (1 - 0.97 * flat); q.b.rz = o * 0.16 * (1 - up * 0.6); q.b.rx = 0.02 * Math.sin(t * 1.7) + 0.55 * k.d; q.b.x = -o * 0.06;
        q.c.sx = q.c.sy = q.c.sz = Math.max(0.001, up); q.c.y = 0.12 * Math.sin(Math.min(1, up) * Math.PI) + (up > 0 ? 0 : -0.3); q.c.rz = -0.10 * up; q.e.sx = q.e.sz = Math.max(0.001, flat); q.e.sy = Math.max(0.001, flat); q.d.sx = q.d.sy = q.d.sz = 1; if (flat > 0.5) { q.open.sx = q.open.sy = q.open.sz = q.shut.sx = q.shut.sy = q.shut.sz = 0.001; } break;
      }
      case 'start': q.a.rz = 0.62 - 1.24 * k.a + o * 0.06; q.b.rz = 1.9 - 3.8 * Math.max(k.b, 0) + 0.05 * Math.sin(t * 9) * w; break;
      default: break;
    }
  }
  /** Its snow slides off. */
  async sweep(live = true): Promise<void> { if (!live) { this.hood = 0; this.touch(); return; } if (this.hood < 1) return; await this.ctx.tween(0.7, (x) => { this.hood = Math.max(0.0001, 1 - x); this.touch(); }); this.hood = 0; this.touch(); }
}
