/**
 * IV-2, what the sentences do. The state (a4s2.model.ts) says what is true; this file makes it so: every number of the world glides to where the state
 * wants it, from wherever it is now, so a change can always be interrupted by the next one.
 */
import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { ease, type Ease } from '../core/ease';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { clamp, lerp, smoothstep } from '../kit/geo';
import { GROUP, L, type Lamp, type Caster } from './a4s2.light';
import { sizeOf, small, type State } from './a4s2.model';
import { hillY, M } from './a4s2.mount';
import { FIR, HILL, LEDGE, M_TOP, MOON_R, MOUNT, PIVOT, S_GIANT, S_TINY, STONES, T_UP, TARN, WIDTH } from './a4s2.plan';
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
  /** How long the way takes that it is on (or was on last). */
  get seconds(): number { return this.d; }
}
export interface Hill { rx: number; h: number; rz: number; k: number }

const v = new Vector3(), HAZE_RGB = { r: 1, g: 1, b: 1, setRGB(r: number, g: number, b: number) { this.r = r; this.g = g; this.b = b; return this; } };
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
  /** 山は 小さい: the rice ball that is a mountain, 0..1 (not when the moon is inside: then the hill glows as always) */
  readonly rice = new Glide(0);
  /** the small stone: metres tall */
  readonly koishi = new Glide(0.42);
  /** the tarn: height of its water, share of its bed that is wet, dome of jelly, one floating drop */
  readonly tSurf = new Glide(-0.16); readonly tSize = new Glide(1); readonly tDome = new Glide(0); readonly tDrop = new Glide(0);
  /** a volcano, one red disc, the three countries that wake up */
  readonly red = new Glide(0); readonly disc = new Glide(0); readonly tri = [new Glide(0), new Glide(0), new Glide(0)] as const;
  private readonly all: readonly Glide[] = [this.size, this.width, this.bed, this.hx, this.hy, this.hz, this.hk, this.lift, this.mx, this.my, this.mz, this.mr, this.veil, this.glow, this.reach, this.warm, this.bars, this.inner, this.day, this.rice, this.koishi, this.tSurf, this.tSize, this.tDome, this.tDrop, this.red, this.disc, ...this.tri];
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
    const lo = up ? MOUNT[''] : m; this.hx.to(lo.rx, T(ride)); this.hz.to(lo.rz, T(ride)); this.hy.to(lo.h, T(ride)); this.hk.to(up, T(ride));
    this.rice.to(s.M === '小' && !(s.N === '山' && s.L === '中') ? 1 : 0, T(0.7), s.M === '小' ? ease.back : ease.soft);
    this.lift.to(s.N === '山' && s.L === '下' ? MOON_R * 1.72 : 0, T(1.2), ease.back);
    this.placeMoon(s, live);
    this.koishi.to(s.A === '大' ? 8 : s.A === '低' ? 0.42 : 0.42, T(2.6));
    if (!live) this.update(0);
  }
  placeMoon(s: State, live: boolean): void {
    const T = (sec: number) => (live ? sec : 0), up = s.M === '高', R = MOON_R; let x = HILL[0], y = 0, z = HILL[1], r = R, veil = 0, glow = 1, reach = 10, warm = 0, bars = 0, inner = 0;
    const top = up ? LEDGE.y + T_UP + STONES.T.h - 0.05 : MOUNT[s.M].h;
    if (!s.N || !s.L) { x = -5; y = 15.5; z = -17; veil = 1; glow = 0.12; reach = 26; }
    else if (s.N === '山') {
      if (s.L === '上') { y = top + R * 0.93; if (up) { x = STONES.T.at[0]; z = STONES.T.at[1]; } reach = up ? 7 : 10; }
      else if (s.L === '中') { y = up ? 16 : Math.max(0.2, MOUNT[s.M].h * 0.30); r = up ? 1.75 : Math.min(R, MOUNT[s.M].h * 0.42); inner = 1; warm = 1; glow = up ? 1.1 : 0.85; reach = up ? 30 : 5.5; }
      else { y = R * 0.92; reach = 7.5; }
    } else { x = FIR[0]; z = FIR[2]; if (s.L === '上') { y = FIR[1] + R * 0.90; reach = 11; } else if (s.L === '中') { y = FIR[1] * 0.47; z -= 0.8; r = R * 0.92; bars = 1; reach = 10; } else { y = R * 0.93; x -= 0.7; z += 1.75; reach = 8; } }
    this.lies.to(s.N === '山' && s.L === '上' ? 1 : 0, T(1.5)); const d = T(1.7);
    this.mx.to(x, d); this.my.to(y, d, ease.inOut); this.mz.to(z, d); this.mr.to(r, d); this.veil.to(veil, T(1.2)); this.glow.to(glow, T(1.3)); this.reach.to(reach, T(1.3)); this.warm.to(warm, T(1.3)); this.bars.to(bars, T(1.0)); this.inner.to(inner, T(1.6));
  }
  /** Height of the ground of the hill at a place, now. */
  groundOnHill(x: number, z: number): number { return hillY(x, z, this.hill) + this.lift.v; }

  update(dt: number): void {
    for (let i = 0; i < this.all.length; i++) this.all[i].step(dt); this.lies.step(dt);
    const p = this.lamp, S = this.s, drift = this.drift, H = this.hill;
    H.rx = this.hx.v; H.h = this.hy.v; H.rz = this.hz.v; H.k = clamp(this.hk.v, 0, 1);
    p.s = S; p.ox = PIVOT[0] * (1 - S) + (this.anchorWest ? drift * S : 0); p.oz = PIVOT[1] * (1 - S);
    p.setShift(GROUP.west, -drift, 0); p.setShift(GROUP.corner, -drift, S > 2.6 ? 0 : -80); // the summit comes up through the hill, takes the stone and her along, and pushes the moon up in front of it
    const onM = this.groundOnHill(STONES.M.at[0], STONES.M.at[1] + 0.2), cap = lerp(-9, onM, smoothstep(0, 0.075, H.k)); p.setShift(GROUP.M, (M_TOP[0] - STONES.M.at[0]) * H.k, onM - 0.04, (M_TOP[1] - STONES.M.at[1]) * H.k);
    const rest = lerp(H.h + this.lift.v, cap + T_UP + STONES.T.h - 0.05, smoothstep(0, 0.09, H.k)) + MOON_R * 0.93; this.peakY = lerp(this.my.v, rest, this.lies.v); p.setShift(GROUP.cap, 0, cap - LEDGE.y); p.setShift(GROUP.T, 0, cap + T_UP); L.uHillE.value.set(p.ox + S * HILL[0], p.oz + S * HILL[1], 1 / Math.max(0.01, H.rx * S), 1 / Math.max(0.01, H.rz * S));
    const q = M.uHill.value; q.set(H.rx, H.h, H.rz, H.k); M.uInner.value.x = this.lift.v; M.uInner.value.y = this.inner.v;
    const w = W.uRiver.value; w.x = this.width.v; w.y = drift; w.z = this.bed.v; w.w += dt * 0.9;
    // the lamp
    const D = clamp(this.day.v, 0, 1); { const b = this.rice.v * this.lies.v * (1 - H.k), t = this.flap; this.sway = b > 0.01 ? b * (0.40 * Math.sin(t * 1.35) + 0.15 * Math.sin(t * 3.1 + 1)) : 0; } /* the whole moon on a rice ball: it takes some balancing, and every shadow goes with it */ p.point(this.mx.v + this.sway, this.peakY - 0.09 * this.sway * this.sway, this.mz.v, GROUP.east, this.moonPos); this.moon.rotation.z = -this.sway * 0.55; this.moon.position.copy(this.moonPos); this.moon.scale.setScalar(Math.max(0.001, this.mr.v * S)); this.moon.visible = this.inner.v < 0.98 || this.hk.v < 0.02 ? this.inner.v < 0.96 : false;
    const u = L.uMoon.value; if (D >= 1) { v.set(0.72, 0.30, -0.62).normalize().multiplyScalar(900); u.set(v.x, v.y, v.z, this.mr.v * S); } else u.set(this.moonPos.x, this.moonPos.y + (this.inner.v > 0.5 ? 0.4 * S : 0), this.moonPos.z, this.mr.v * S);
    // high up, with the moon somewhere below her: what light there is comes from the stars, over her left shoulder
    const under = D >= 1 ? 0 : smoothstep(0.35, 0.95, this.hk.v) * smoothstep(LEDGE.y + 2, LEDGE.y - 4, this.my.v); if (under > 0) { u.x += (HILL[0] - 46 - u.x) * under; u.y += (LEDGE.y + 62 - u.y) * under; u.z += (64 - u.z) * under; }
    // while she is tiny the light comes from the left like on a desk, and everything beyond a stone's throw is haze
    const tiny = smoothstep(0.5, 0.96, this.size.v); if (tiny > 0) { u.x += (PIVOT[0] - 74 - u.x) * tiny; u.y += (54 - u.y) * tiny; u.z += (PIVOT[1] + 46 - u.z) * tiny; }
    const hz = L.uHaze.value; hz.set(tiny, 16, 52, 1 - tiny); this.ctx.mood.col('fog', HAZE_RGB); L.uHazeC.value.set(HAZE_RGB.r, HAZE_RGB.g, HAZE_RGB.b, this.blank ? 1 : 0);
    const g = L.uGlow.value, k = this.glow.v, wm = this.warm.v; g.set(1.75 * k, lerp(1.28, 1.02, wm) * k, lerp(0.50, 0.22, wm) * k, this.reach.v * S); L.uBeam.value.x = this.bars.v; L.uBeam.value.y = D; L.uBeam.value.z += dt;
    MOONK.value.y = this.veil.v; HALO.value.x = (1 - 0.8 * this.veil.v) * (1 - D) * (1 - this.inner.v * 0.8) * (1 - 0.62 * clamp(this.rice.v * this.lies.v, 0, 1)) * 0.9; HALO.value.y = 5;
    const h = SKY.uHour.value; h.x = this.day.v; h.z = this.veil.v * (1 - D); h.y = H.k;
    // the sun on the sheet: its rim comes over the clouds, then it climbs
    const up = this.day.v, sp = SKY.uSunP.value, rise = smoothstep(0, 2.6, up); const R = lerp(0.088, 0.148, H.k); sp.set(lerp(1.24, Math.min(0.5, 0.281 * this.ctx.cam.cam.aspect), H.k), h.w - R * 1.15 + (R * 1.15 + lerp(0.21, 0.175, H.k)) * rise, R, smoothstep(0, 0.12, up));
    const tr = SKY.uTri.value; tr.set(this.tri[0].v, this.tri[1].v, this.tri[2].v, this.disc.v); M.uInner.value.z = this.red.v; M.uInner.value.w = this.snoring ? (M.uInner.value.w + dt * 1.5) % 6.2832 : 0;
    const t = W.uTarn.value; t.set(this.tSurf.v, this.tSize.v, this.tDome.v, this.tSize.v > 0.06 ? 1 : 0);
    this.casts.M.h = STONES.M.h; p.update();
  }
  /** 1 = the moon lies on the mountain and goes where the mountain goes */
  private readonly lies = new Glide(1); private peakY = 0;
  /** the snow has no colour yet: far away there is only paper */
  blank = true;
  /** 1 = somebody has just bumped into the fir */
  shiver = 0;
  /** A ring on the tarn, world x and z. */
  rings(x: number, z: number): void { W.uRing.value.set(x, z, U.uTime.value, 1); }
  /** the fat hill breathes */
  snoring = false;
  // ───────────────────────────────────────── the tarn, the sun, small lives
  tarn(w: State['W'], live: boolean): void {
    const T = (x: number) => (live ? x : 0); this.tSurf.to(w === '低' ? -1.0 : w === '小' ? -1.25 : w === '大' ? 0.03 : -0.16, T(w === '低' ? 1.8 : 1.3), ease.inOut); this.tSize.to(w === '小' ? 0.03 : w === '低' ? 0.34 : w === '大' ? 1.04 : 1, T(w === '小' || w === '低' ? 1.7 : 1.3), ease.inOut); this.tDome.to(w === '大' ? 2.0 : 0, T(w === '大' ? 1.8 : 0.9), w === '大' ? ease.back : ease.soft); this.tDrop.to(w === '小' ? 1 : 0, T(w === '小' ? 1.6 : 0.5), w === '小' ? ease.back : ease.soft); this.water = w;
  }
  private water: State['W'] = '';
  fire(on: boolean, disc: boolean, d: number): void { this.red.to(on ? 1 : 0, 1.3 * d); this.disc.to(disc ? 1 : 0, 1.8 * d, disc ? ease.back : ease.soft); }
  private wakes = 0;
  /** One after another the three countries below get their light. */
  wake(live: boolean): void { const j = ++this.wakes, at = [3.2, 5.6, 8.7]; /* the bars of stone, river and lanterns in the cue 'sunrise' */ for (let i = 0; i < 3; i++) if (live) this.ctx.after(at[i], () => { if (j === this.wakes) this.tri[i].to(1, 1.5); }); else this.tri[i].jump(1); }
  sleep(): void { this.wakes++; for (const t of this.tri) t.to(0, 0.8); }
  private swim = 0; private flap = 0;
  /** metres the moon hangs over to one side, on top of the smallest mountain in the world */
  private sway = 0;
  /** What lives here moves, whatever the stones say. */
  pets(dt: number, t: { fish: Mesh; drop: Mesh; rice: Mesh; sparrows: Mesh }, s: State): void {
    const S = this.s, f = t.fish, [cx, cz] = TARN.at, w = this.water; this.swim += dt * (w === '大' ? 0.35 : w === '小' ? 0.9 : 0.42); this.flap += dt; const a = this.swim, far = small(s); f.visible = !far;
    if (!far) {
      let x = cx, y = this.tSurf.v, z = cz, yaw = 0, roll = 0, k = 1.9;
      if (w === '大') { y = this.tSurf.v + this.tDome.v * 0.94 + 0.10 + 0.05 * Math.sin(a * 3); yaw = Math.sin(a) * 1.2 - 0.5; x += 0.25 * Math.cos(a); k = 2.4; roll = 0.42; }
      else if (w === '小') { const d = this.tDrop.v; y = lerp(-1.0, 1.45, clamp(d, 0, 1)) + 0.10 * Math.sin(this.flap * 1.1); yaw = a * 0.8; k = 1.15; }
      else if (w === '低') { y = -0.93; yaw = -0.7; roll = 0.12 + 0.5 * Math.max(0, Math.sin(this.flap * 1.3)) ** 12 * Math.sin(this.flap * 31); k = 2.0; }
      else { const r = 0.55; x += Math.cos(a) * TARN.rx * r; z += Math.sin(a) * TARN.rz * r; y = this.tSurf.v - 0.015; yaw = -Math.atan2(Math.cos(a) * TARN.rz, -Math.sin(a) * TARN.rx); }
      this.at(x, y, z, GROUP.east, f.position); f.scale.setScalar(k * S); f.rotation.set(0, yaw, roll);
    }
    const d = t.drop, dv = this.tDrop.v; d.visible = dv > 0.02 && !far; if (d.visible) { this.at(cx, lerp(-1.0, 1.5, clamp(dv, 0, 1)) + 0.10 * Math.sin(this.flap * 1.1), cz, GROUP.east, d.position); const q = 0.98 * S * Math.min(1.1, dv), wob = 0.05 * Math.sin(this.flap * 4.1); d.scale.set(q * (1 + wob), q * (1 - wob), q * (1 + wob)); }
    const b = t.rice, bk = this.rice.v * smoothstep(2.4, 0.7, this.hill.rx); b.visible = bk > 0.02 && !far; if (b.visible) { this.at(HILL[0], this.lift.v * 1.10, HILL[1], GROUP.east, b.position); b.scale.set(1.6 * S * bk, 1.6 * S * bk * (1 - 0.05 * Math.abs(this.sway)), 1.6 * S * bk); b.rotation.set(0, 0.16, this.sway * 0.30); }
    const q = t.sparrows, on = s.N === '木' && s.L === '下' && !far; this.birds = clamp(this.birds + (on ? dt / 0.7 : -dt / 0.4), 0, 1); q.visible = this.birds > 0.01 && this.birds <= 1 && !far;
    if (q.visible) { const k = this.birds, fly = 1 - smoothstep(0, 1, k); this.at(FIR[0] - 0.7 + 5 * fly, 4.2 * fly + 0.10 * Math.abs(Math.sin(this.flap * 5.2)) * (Math.sin(this.flap * 0.9) > 0.55 ? 1 : 0) * k, FIR[2] + 3.62 + 1.5 * fly, GROUP.east, q.position); q.scale.setScalar(2.1 * S); }
  }
  private birds = 0;
  get busy(): boolean { return this.size.moving || this.width.moving || this.hk.moving || this.hy.moving || this.mx.moving || this.my.moving; }
}
