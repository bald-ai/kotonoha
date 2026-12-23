/**
 * IV-2, what the sentences do. The state (a4s2.model.ts) says what is true; this file makes it so: every number of the world glides to where the state
 * wants it, from wherever it is now, so a change can always be interrupted by the next one.
 */
import { Object3D, Vector3 } from 'three';
import type { Mesh } from 'three';
import { ease, type Ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { clamp, lerp, smoothstep } from '../kit/geo';
import { GROUP, L, type Lamp, type Caster } from './a4s2.light';
import { sizeOf, small, sunUp, type State } from './a4s2.model';
import { hillY, M } from './a4s2.mount';
import { FIR, HILL, LEDGE, MOON_R, MOUNT, PEAK, PIVOT, S_GIANT, S_TINY, STONES, TARN, WIDTH } from './a4s2.plan';
import { HALO, MOONK, SKY } from './a4s2.sky';
import { W } from './a4s2.water';

/** A number on its way somewhere. */
export class Glide {
  private a: number; private b: number; private t = 1; private d = 1; private e: Ease = ease.soft;
  constructor(public v: number) { this.a = this.b = v; }
  to(b: number, seconds: number, e: Ease = ease.soft): void { if (b === this.b && this.t < 1) return; if (b === this.v) { this.b = b; this.t = 1; return; } this.a = this.v; this.b = b; this.t = 0; this.d = Math.max(seconds, 1e-3); this.e = e; if (seconds <= 0) this.jump(b); }
  jump(b: number): void { this.v = this.a = this.b = b; this.t = 1; }
  step(dt: number): void { if (this.t >= 1) return; this.t = Math.min(1, this.t + dt / this.d); this.v = this.t >= 1 ? this.b : this.a + (this.b - this.a) * this.e(this.t); }
  get moving(): boolean { return this.t < 1; }
  get goal(): number { return this.b; }
}
export interface Hill { rx: number; h: number; rz: number; k: number }

const v = new Vector3();
export class World {
  /** log10 of the size of the world: 1 = she is tiny, 0 = as usual, -0.9 = she is a giant */
  readonly size = new Glide(1);
  readonly width = new Glide(8);
  /** height of the river bed */
  readonly bed = new Glide(-0.24);
  readonly hx = new Glide(MOUNT['低'].rx); readonly hy = new Glide(MOUNT['低'].h); readonly hz = new Glide(MOUNT['低'].rz); readonly hk = new Glide(0);
  /** the hill rides on the moon */
  readonly lift = new Glide(0);
  readonly mx = new Glide(HILL[0]); readonly my = new Glide(3); readonly mz = new Glide(HILL[1]); readonly mr = new Glide(MOON_R);
  /** 0 = shines, 1 = behind its cloud */
  readonly veil = new Glide(0);
  /** light: strength, reach, warmth, bars */
  readonly glow = new Glide(1); readonly reach = new Glide(8.5); readonly warm = new Glide(0); readonly bars = new Glide(0); readonly inner = new Glide(0);
  readonly day = new Glide(0);
  /** the small stone: metres tall */
  readonly koishi = new Glide(0.42);
  readonly casts: { koishi: Caster; M: Caster; T: Caster; her: Caster };
  /** which bank stands still when the river drifts apart: the one she is on */
  anchorWest = true;
  readonly hill: Hill = { rx: 5.2, h: 1.2, rz: 2.7, k: 0 };
  readonly moonPos = new Vector3();
  constructor(readonly ctx: SceneCtx, readonly lamp: Lamp, readonly moon: Mesh, casts: World['casts']) { this.casts = casts; }

  get s(): number { return Math.pow(10, this.size.v); }
  get drift(): number { return Math.max(0, this.width.v - WIDTH['']); }
  /** Local place on a group → world. */
  at(x: number, y: number, z: number, group: number, out: Vector3): Vector3 { this.lamp.point(x, y, z, group, out); return out; }

  /** Everything goes where the state says. seconds 0 = at once. */
  apply(s: State, live: boolean): void {
    const T = (sec: number) => (live ? sec : 0), sz = sizeOf(s);
    this.anchorWest = s.at === 'west';
    this.size.to(sz === 'tiny' ? Math.log10(S_TINY) : sz === 'giant' ? Math.log10(S_GIANT) : 0, T(sz === 'tiny' ? 3.6 : 5), ease.soft);
    this.width.to(WIDTH[s.C], T(s.C === '小' ? 3.2 : s.C === '大' ? 3 : 1.8)); this.bed.to(s.C === '低' ? -5.3 : s.C === '小' ? -0.026 : -0.24, T(s.C === '低' ? 1.6 : 2.2), ease.inOut);
    const m = MOUNT[s.M], up = s.M === '高' ? 1 : 0, was = this.hk.goal, ride = up !== was ? 2.4 : 1.4;
    this.hx.to(m.rx, T(ride)); this.hz.to(up ? MOUNT[''].rz : m.rz, T(ride)); this.hy.to(up ? MOUNT[''].h : m.h, T(ride)); this.hk.to(up, T(ride));
    this.lift.to(s.N === '山' && s.L === '下' ? MOON_R * 1.72 : 0, T(1.2), ease.back);
    this.placeMoon(s, live);
    this.koishi.to(s.A === '大' ? 8 : s.A === '低' ? 0.42 : 0.42, T(2.6));
    this.day.to(sunUp(s) ? 3 : 0, T(7), ease.linear);
    if (!live) this.update(0);
  }
  placeMoon(s: State, live: boolean): void {
    const T = (sec: number) => (live ? sec : 0), up = s.M === '高', R = MOON_R; let x = HILL[0], y = 0, z = HILL[1], r = R, veil = 0, glow = 1, reach = 8.5, warm = 0, bars = 0, inner = 0;
    const top = up ? PEAK + 2.95 : MOUNT[s.M].h;
    if (!s.N || !s.L) { x = -5; y = 15.5; z = -17; veil = 1; glow = 0.12; reach = 26; }
    else if (s.N === '山') {
      if (s.L === '上') { y = top + R * 0.93; if (up) z -= 0.75; reach = up ? 7 : 8.5; }
      else if (s.L === '中') { y = up ? 13 : Math.max(0.2, MOUNT[s.M].h * 0.30); r = up ? 1.75 : Math.min(R, MOUNT[s.M].h * 0.42); inner = 1; warm = 1; glow = up ? 1.1 : 0.85; reach = up ? 30 : 5.5; }
      else { y = R * 0.92; reach = 7.5; }
    } else { x = FIR[0]; z = FIR[2]; if (s.L === '上') { y = FIR[1] + R * 0.90; reach = 11; } else if (s.L === '中') { y = FIR[1] * 0.46; z += 0.25; r = R * 0.94; bars = 1; reach = 10; } else { y = R * 0.93; x += 0.5; z += 1.75; reach = 8; } }
    const d = T(1.7);
    this.mx.to(x, d); this.my.to(y, d, ease.inOut); this.mz.to(z, d); this.mr.to(r, d); this.veil.to(veil, T(1.2)); this.glow.to(glow, T(1.3)); this.reach.to(reach, T(1.3)); this.warm.to(warm, T(1.3)); this.bars.to(bars, T(1.0)); this.inner.to(inner, T(1.6));
  }
  /** Height of the ground of the hill at a place, now. */
  groundOnHill(x: number, z: number): number { return hillY(x, z, this.hill) + this.lift.v; }

  update(dt: number): void {
    for (const g of [this.size, this.width, this.bed, this.hx, this.hy, this.hz, this.hk, this.lift, this.mx, this.my, this.mz, this.mr, this.veil, this.glow, this.reach, this.warm, this.bars, this.inner, this.day, this.koishi] as const) g.step(dt);
    const p = this.lamp, S = this.s, drift = this.drift, H = this.hill;
    H.rx = this.hx.v; H.h = this.hy.v; H.rz = this.hz.v; H.k = smoothstep(0, 1, this.hk.v);
    p.s = S; p.ox = PIVOT[0] * (1 - S) + (this.anchorWest ? drift * S : 0); p.oz = PIVOT[1] * (1 - S);
    p.setShift(GROUP.west, -drift, 0); p.setShift(GROUP.M, 0, this.groundOnHill(STONES.M.at[0], STONES.M.at[1] + 0.2) - 0.04); p.setShift(GROUP.cap, 0, (H.k - 1) * (LEDGE.y + 5)); p.setShift(GROUP.T, 0, lerp(H.h * 0.95 - STONES.T.h + 0.32 + this.lift.v, LEDGE.y + 0.95, H.k));
    const q = M.uHill.value; q.set(H.rx, H.h, H.rz, H.k); M.uInner.value.x = this.lift.v; M.uInner.value.y = this.inner.v;
    const w = W.uRiver.value; w.x = this.width.v; w.y = drift; w.z = this.bed.v; w.w += dt * 0.9;
    // the lamp
    const D = clamp(this.day.v, 0, 1); p.point(this.mx.v, this.my.v, this.mz.v, GROUP.east, this.moonPos); this.moon.position.copy(this.moonPos); this.moon.scale.setScalar(Math.max(0.001, this.mr.v * S)); this.moon.visible = this.inner.v < 0.98 || this.hk.v < 0.02 ? this.inner.v < 0.96 : false;
    const u = L.uMoon.value; if (D >= 1) { v.set(0.72, 0.30, -0.62).normalize().multiplyScalar(900); u.set(v.x, v.y, v.z, this.mr.v * S); } else u.set(this.moonPos.x, this.moonPos.y + (this.inner.v > 0.5 ? 0.4 * S : 0), this.moonPos.z, this.mr.v * S);
    const g = L.uGlow.value, k = this.glow.v, wm = this.warm.v; g.set(1.75 * k, lerp(1.28, 1.02, wm) * k, lerp(0.50, 0.22, wm) * k, this.reach.v * S); L.uBeam.value.x = this.bars.v; L.uBeam.value.y = D; L.uBeam.value.z += dt;
    MOONK.value.y = this.veil.v; HALO.value.x = (1 - 0.8 * this.veil.v) * (1 - D) * (1 - this.inner.v * 0.8) * 0.9; HALO.value.y = 5;
    const h = SKY.uHour.value; h.x = this.day.v; h.z = this.veil.v * (1 - D); h.y = H.k;
    this.casts.M.h = STONES.M.h; p.update();
  }
  get busy(): boolean { return this.size.moving || this.width.moving || this.hk.moving || this.hy.moving || this.mx.moving || this.my.moving; }
  static dummy = new Object3D();
}
export { small, TARN };
