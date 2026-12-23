/**
 * IV-2, the small stone and his minute (docs/acts/act4.md §2.4, P1 to P3). Nobody has ever seen him move: he changes his place behind a gust of snow.
 * Until a stone says that he is big. A giant cannot do it in secret.
 */
import { Vector3 } from 'three';
import type { Actor } from '../core/actor';
import type { SceneCtx } from '../core/scene';
import { damp, dampAngle, ease } from '../core/ease';
import { SmallStone, type SmallStoneAct } from '../chars';
import type { FolkAct } from '../chars/folk';
import { ramp, hold, wave } from '../chars/perform';
import type { V2 } from '../kit/geo';
import { audio } from '../audio/index.ts';
import { GROUP } from './a4s2.light';
import type { World } from './a4s2.world';
import { KOISHI, riverX } from './a4s2.plan';

type Own = SmallStoneAct | FolkAct | 'pick' | 'down' | 'fist' | 'open' | 'arms';
/** The same stone with three more things to say, and he can be flat. */
export class Koishi extends SmallStone {
  /** 1 = a pancake with two eyes */
  flat = 0;
  constructor(word: number) {
    super({ word });
    const H = 0.42, clips = this.clips as unknown as Record<string, unknown>;
    // up to something high, with two fingers · down to somebody small · a closed fist, held out · and it opens
    clips.pick = { d: 0, f: (p: Koishi, t: number) => { const k = ramp(t, 0.1, 0.9); p.hang(); p.reach(1, 0.05, H * (1.02 + 0.02 * Math.sin(t * 2)), H * 0.42, k); p.g.armL.sy = 1 + 0.9 * k; p.g.handL.sy = 1 + 0.5 * k; p.g.head.rx = -0.30 * k; p.g.hips.sy = 1 + 0.05 * k; p.lids(1); p.lips(0.7); }, k: 1.2, eyes: false };
    clips.down = { d: 0, f: (p: Koishi, t: number) => { const k = ramp(t, 0.1, 1.0); p.hang(); p.reach(1, 0.06, H * 0.10, H * 0.62, k); p.g.armL.sy = 1 + 0.6 * k; p.g.hips.rx = 0.12 * k; p.g.chest.rx = 0.10 * k; p.g.head.rx = -0.04 * k; p.lids(0.85); p.lips(1.1); }, k: 1.1, eyes: false };
    clips.fist = { d: 0, f: (p: Koishi, t: number) => { const k = ramp(t, 0.1, 0.5); p.hang(); p.breathe(wave(t, 0.3)); p.reach(1, 0.03, H * 0.42, H * 0.58, k); p.g.handL.sx = p.g.handL.sz = 1 + 0.12 * k; p.g.head.rx = -0.16 * k; p.lids(1.05); p.lips(0.8); }, k: 1.6, eyes: false };
    clips.open = { d: 1.6, f: (p: Koishi, t: number) => { const k = hold(t, 0, 0.05, 1.2, 1.55); p.hang(); p.reach(1, 0.03, H * 0.44, H * 0.62, k); p.g.handL.sx = 1 + 0.45 * k; p.g.handL.sy = 1 - 0.25 * k; p.g.head.rx = -0.14 * k; p.lids(1 - 0.8 * hold(t, 0.4, 0.5, 0.9, 1.1)); p.lips(1.4); }, k: 1.8, eyes: false };
    // both arms as wide as they go, and there they stay
    clips.arms = { d: 0, f: (p: Koishi, t: number) => { const k = ramp(t, 0, 0.3); p.hang(); p.stroke(0.42 + 1.12 * k, 0.10 * k, 1 + 0.9 * k); p.g.hips.sy = 1 + 0.08 * k + 0.012 * wave(t, 0.4); p.g.head.rx = -0.06 * k; p.g.x1.sy = 1 + 0.6 * k; p.lids(1); p.lips(1.3); }, k: 1.7 };
  }
  once(name: Own): void { this.play(name as SmallStoneAct).catch(() => { /* interrupted */ }); }
  pose(name: Own): this { this.settle(name as 'stand'); return this; }
  protected override face(dt: number): void { super.face(dt); const f = this.flat; if (f > 0) { const h = this.g.hips; h.sy *= 1 - 0.76 * f; h.sx *= 1 + 0.62 * f; h.sz *= 1 + 0.55 * f; this.g.hat.sy *= 1 - 0.5 * f; } }
}

const v = new Vector3();
/** Where he is and what he is doing. Coordinates are local (the plateau at normal size). */
export class Small {
  readonly body: Koishi;
  x = KOISHI[0]; z = KOISHI[1]; y = 0; group: number = GROUP.west;
  yaw = 0.7; private yawTo = 0.7;
  /** counts up whenever something new begins: what is still running from before stops by itself */
  job = 0;
  private hopK = 0;
  constructor(readonly ctx: SceneCtx, readonly world: World, word: number) { this.body = ctx.actor(new Koishi(word), [0, 0, 0]); this.body.nav = null; this.body.pose('arms'); }

  put(x: number, z: number, yaw = this.yaw): void { this.x = x; this.z = z; this.yaw = this.yawTo = yaw; this.group = x < riverX(z) ? GROUP.west : GROUP.east; this.sync(); this.body.place(this.body.pos, yaw); }
  face(x: number, z: number): void { this.yawTo = Math.atan2(x - this.x, z - this.z); }
  /** His height in metres of the plateau. */
  get tall(): number { return this.world.koishi.v; }
  sync(): void { const w = this.world; w.at(this.x, this.y, this.z, this.group, this.body.pos); this.body.scale = (w.koishi.v / 0.42) * w.s; }
  update(dt: number): void {
    this.yaw = dampAngle(this.yaw, this.yawTo, this.tall > 2 ? 2.6 : 7, dt); this.sync(); this.body.yaw = this.yaw; this.body.air = this.hopK * this.world.s;
    const c = this.world.casts.koishi; c.x = this.x; c.z = this.z; c.group = this.group; c.y = this.y + this.hopK; c.h = this.tall * 0.98; c.w = this.tall * 0.40; c.k = this.tall > 1 ? 1 : 0.9;
  }
  /** One heavy hop. The ground says so. */
  async hop(x: number, z: number, h: number, sec: number, job: number): Promise<boolean> {
    const x0 = this.x, z0 = this.z, b = this.body; this.face(x, z); await this.ctx.wait(0.28); if (job !== this.job) return false;
    audio.sfx('whoosh', { pitch: -9, gain: 0.5 });
    await this.ctx.tween(sec, (k) => { if (job !== this.job) return; this.x = x0 + (x - x0) * k; this.z = z0 + (z - z0) * k; this.hopK = Math.sin(k * Math.PI) * h; }, ease.linear);
    if (job !== this.job) return false;
    this.hopK = 0; b.once('stamp'); audio.sfx('giantstep'); audio.sfx('thud', { pitch: -12 }); this.ctx.cam.shake(0.32, 0.45); this.boom?.();
    await this.ctx.wait(0.35); return job === this.job;
  }
  /** Snow falls off the fir, crystals jump: set by the scene. */
  boom: (() => void) | null = null;
  settle(): void { this.hopK = 0; this.y = 0; }
  /** The point his left hand holds. */
  hand(out: Vector3): Vector3 { this.body.body.point('handL', [0.138, 0.158 - 0.070 - 0.072, 0.045], out); return out; }
  lookAt(a: Actor | V2 | null): void { this.body.lookAt(a as Actor); }
  flatten(on: boolean): void { this.flatTo = on ? 1 : 0; }
  private flatTo = 0;
  live(dt: number): void { this.body.flat = damp(this.body.flat, this.flatTo, 9, dt); if (this.body.flat < 0.003) this.body.flat = 0; }
}
void v;
