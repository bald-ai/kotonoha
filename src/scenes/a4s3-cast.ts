/**
 * The three elders and one old lady. They are not new people: the smallest stone, the ferrywoman and the stationmaster.
 *
 *   const three = await Elders.make(ctx, { koishi: ch1, nagi: ch2, beru: ch3 });     // on the bench, backs to the fire
 *   three.turn = 40;  await three.scrape(90);                                 // everybody turns a little and pretends it was nothing
 *   three.koishi.play('cold');   three.all((e) => e.play('over'));
 */
import type { SceneCtx } from '../core/scene';
import type { Clip } from '../chars/perform';
import type { Vector3 } from 'three';
import { Folk, bump, hold, ramp, wave } from '../chars/folk';
import { SmallStone } from '../chars/stone';
import { Beru } from '../chars/beru';
import { Nagi } from '../chars/river';
import { RING, SEATS, polar, type Who } from './a4s3-place';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Elder = Folk<any> & { /** the kettle that goes from hand to hand, and how much everybody stretches after it even when it is far away */ passing?: { at: Vector3; all: number } };
const D = Math.PI / 180;
/** Where the small stone is found at the end. */
export const NEXT_TO_NAGI = 135;

/** What only these three do, sitting here once a year. Written on the common body language, so it fits a pebble, a haystack and a bell. */
const ACTS: Record<string, Clip<Elder>> = {
  // both hands stretched out into the cold, rubbing: a fire would be just here
  cold: { d: 0, f: (p, t) => { seat(p, t); const [x, y, z] = p.m.lap, h = p.m.h, r = wave(t, 2.3) * hold(t % 5.2, 2.6, 2.8, 4.4, 4.7), sh = wave(t, 11) * hold(t % 5.2, 0.2, 0.4, 1.0, 1.4); p.reach(1, x + h * (0.10 - 0.06 * Math.abs(r)), y + h * (0.10 + 0.02 * r), z + h * 0.18); p.reach(-1, x - h * (0.10 - 0.06 * Math.abs(r)), y + h * (0.10 - 0.02 * r), z + h * 0.18); p.g.chest.rx = 0.12; p.g.head.rx = 0.05; p.g.chest.rz = sh * 0.02; p.g.head.rz = -sh * 0.03; p.lids(0.70 - 0.25 * Math.abs(sh)); p.lips(0.55); } },
  // sees her: everything goes up at once. (The scene stops it when the others have done the same.)
  hello: { d: 0, f: (p, t) => { seat(p, t); const h = p.m.h, k = ramp(t, 0.10, 0.28), s = p.m.arm[0]; p.reach(-1, -s[0] - h * (0.16 + 0.10 * wave(t, 2.5)), h * 1.10, s[2] + h * 0.06, k); p.g.head.rz = 0.08 * k; p.g.chest.rz = -0.05 * k; p.g.hips.y += Math.abs(wave(t, 1.25)) * h * 0.02 * k; p.wide(0.18 * k); p.lips(1.35); }, k: 1.5 },
  // eyes go to one side, then to the other, the arm sinks by itself
  notice: { d: 3.0, f: (p, t) => { seat(p, t); const h = p.m.h, s = p.m.arm[0], k = 1 - ramp(t, 1.2, 2.2), a = hold(t, 0.15, 0.3, 0.75, 0.9), b = hold(t, 0.95, 1.1, 1.5, 1.65); p.reach(-1, -s[0] - h * 0.16, h * 1.10 - h * 0.12 * ramp(t, 0.8, 1.2), s[2] + h * 0.06, k); p.g.eyeL.x = p.g.eyeR.x = (b - a) * h * 0.018; p.g.head.ry = (b - a) * 0.16; p.lids(1 - 0.35 * ramp(t, 1.6, 2.2)); p.lips(1 - 0.5 * ramp(t, 0.3, 0.6)); p.g.chest.y = -h * 0.012 * ramp(t, 1.6, 2.4); }, eyes: false },
  // nobody is here, nobody has waved, the horizon is very interesting
  away: { d: 0, f: (p, t) => { seat(p, t); p.g.head.ry = p.side * 0.30 + wave(t, 0.07) * 0.10; p.g.head.rx = -0.13; p.lids(0.62); p.lips(0.45); }, eyes: false },
  // a look over the shoulder that nobody is supposed to have seen
  over: { d: 1.9, f: (p, t) => { seat(p, t); const k = hold(t, 0.04, 0.16, 0.95, 1.06), s = p.side; p.g.head.ry = s * 1.05 * k - s * 0.22 * bump(t, 1.06, 1.5); p.g.chest.ry = s * 0.42 * k; p.g.head.rx = -0.05 * k; p.wide(0.30 * k); p.g.hat.y = p.m.h * 0.03 * bump(t, 0.05, 0.4); p.lips(1 - k, 0.7 * k); p.g.hips.y += p.m.h * 0.03 * bump(t, 0.02, 0.22); }, k: 2.3, eyes: false },
  // pulls himself round by one hand, freezes, whistles without a sound
  shift: { d: 1.7, f: (p, t) => { seat(p, t); const h = p.m.h, w0 = hold(t, 0.0, 0.07, 0.10, 0.14), a = hold(t, 0.12, 0.20, 0.30, 0.42), w = hold(t, 0.52, 0.66, 1.4, 1.65), n = bump(t, 0.42, 0.56); p.g.hips.sy = 1 - 0.10 * w0 - 0.09 * n; p.g.hips.sx = p.g.hips.sz = 1 + 0.05 * (w0 + n); p.g.hips.y += h * 0.085 * a; p.g.hips.rz = p.side * 0.17 * a; p.g.chest.rz = -p.side * 0.12 * a; p.g.hat.y = h * 0.035 * bump(t, 0.18, 0.50); p.g.head.rx = -0.24 * w; p.g.head.ry = -p.side * 0.34 * w; p.lids(1 - 0.45 * w - 0.7 * w0); p.lips(1 - w, 0.42 * w); p.g.eyeL.y = p.g.eyeR.y = h * 0.007 * w; }, k: 2.4, eyes: false },
  // the hand goes round behind the back all by itself, the face knows nothing about it
  behind: { d: 0, f: (p, t) => { seat(p, t); const h = p.m.h, s = p.side, q = wave(t, 0.9) * 0.05 * h; p.reach(s, s * (p.m.arm[0][0] + h * 0.06) + q, p.m.lap[1] * 0.75, -h * 0.30); p.g.chest.ry = s * 0.34; p.g.head.ry = -s * 0.42; p.g.head.rx = -0.12; p.lids(0.8); p.lips(0.4, 0); }, eyes: false },
  // eats something without anybody noticing: the cheeks give it away
  munch: { d: 3.2, f: (p, t) => { seat(p, t); const h = p.m.h, m = p.m.mouth, k = hold(t, 0.05, 0.35, 0.55, 0.85), c = Math.abs(wave(t, 2.1)) * hold(t, 0.8, 0.9, 2.6, 2.8), j = hold(t, 2.5, 2.7, 3.0, 3.2); p.reach(-1, m[0] - h * 0.02, m[1] - h * 0.03, m[2] + h * 0.03, k); p.g.head.sx = 1 + 0.06 * c; p.g.head.sy = 1 - 0.035 * c; p.lids(1 - 0.92 * j); p.lips(1 + 0.4 * j - 0.4 * c); }, eyes: false },
  // points at something in front, then at himself
  me: { d: 3.0, f: (p, t) => { seat(p, t); const h = p.m.h, s = p.m.arm[0], a = hold(t, 0.05, 0.25, 1.0, 1.2), b = hold(t, 1.25, 1.42, 2.4, 2.8), n = bump(t, 1.45, 1.7) + bump(t, 1.8, 2.05); p.reach(-1, p.side * h * 0.10, s[1], s[2] + h, a); p.reach(-1, 0, s[1] - h * 0.04, s[2] + h * (0.12 - 0.03 * n), b); p.g.chest.rx = 0.05 * a - 0.10 * b; p.g.head.rx = -0.06 * b; p.wide(0.15 * b); p.lips(1 - 0.8 * n, 0.8 * n); }, k: 1.6 },
  // takes a very big breath to say it. Holds it. Lets it go again
  begin: { d: 4.4, f: (p, t) => { seat(p, t); const k = ramp(t, 0.4, 1.3) * (1 - ramp(t, 2.9, 3.6)), o = hold(t, 0.6, 1.0, 2.7, 3.0), d = ramp(t, 3.0, 3.7); p.g.chest.sy = 1 + 0.085 * k; p.g.chest.sx = p.g.chest.sz = 1 + 0.05 * k; p.g.head.rx = -0.14 * k + 0.20 * d; p.g.hips.y += p.m.h * 0.012 * k; p.wide(0.16 * k); p.lids(1 + 0.1 * k - 0.45 * d); p.lips(1 - o - 0.4 * d, o * 0.75); }, eyes: false },
  // it starts at the bottom of the haystack
  laughing: { d: 4.6, f: (p, t) => { seat(p, t); const a = ramp(t, 0, 1.5), b = hold(t, 1.4, 1.6, 3.9, 4.5), h = p.m.h, s = Math.abs(wave(t, 2.5 + a * 1.2)), [x, y, z] = p.m.lap; p.g.hips.rz = wave(t, 5.3) * 0.022 * a; p.g.hips.sy = 1 - s * 0.045 * a; p.g.hips.sx = p.g.hips.sz = 1 + s * 0.03 * a; p.g.chest.rx = -0.16 * b + s * 0.09 * b; p.g.head.rx = -0.28 * b + s * 0.10 * b; p.g.hat.rx = -0.12 * s * b; p.g.hat.y = h * 0.03 * s * b; p.both(x, y + s * h * 0.03, z - h * 0.02, h * 0.16, b * 0.9); p.lids(1 - 0.91 * b); p.lips(1 - b, b * (1 + 0.5 * s)); }, k: 1.8, eyes: false },
  // the moss stands up on end, he has to hold it
  bristle: { d: 3.0, f: (p, t) => { seat(p, t); const k = hold(t, 0.0, 0.08, 1.9, 2.8), q = wave(t, 9) * bump(t, 0, 0.9), h = p.m.h; p.g.hat.sy = 1 + 0.75 * k + 0.12 * q; p.g.hat.sx = p.g.hat.sz = 1 - 0.10 * k; p.g.hat.y = h * 0.05 * k; p.g.x1.rz = 0.25 * q; const u = hold(t, 0.7, 0.95, 1.8, 2.3); p.reach(1, h * 0.26, h * 1.02, h * 0.06, u); p.reach(-1, -h * 0.26, h * 1.02, h * 0.06, u); p.wide(0.35 * k); p.lips(1.3 - 0.9 * bump(t, 0, 0.6), 0.9 * bump(t, 0, 0.6)); p.g.hips.y += h * 0.05 * bump(t, 0, 0.25); }, k: 2, eyes: false },
  // ... ha?
  tilting: { d: 1.9, f: (p, t) => { seat(p, t); const k = hold(t, 0.05, 0.4, 1.4, 1.8); p.g.head.rz = 0.42 * k; p.g.chest.rz = 0.08 * k; p.wide(0.12 * k); p.lips(1 - k, 0.5 * k); }, k: 1.4, eyes: false },
  // ahem: it comes from very far down, and nobody has done it
  ahem: { d: 1.1, f: (p, t) => { seat(p, t); const h = p.m.h, a = bump(t, 0.02, 0.30) + 0.7 * bump(t, 0.34, 0.60), m = p.m.mouth; p.reach(-1, m[0] - h * 0.03, m[1] - h * 0.05, m[2] + h * 0.06, hold(t, 0, 0.12, 0.72, 1.0)); p.g.head.rx = 0.16 * a; p.g.chest.rx = 0.07 * a; p.g.hips.y += h * 0.02 * a; p.lids(0.5); p.lips(0.6, 0.5 * a); }, k: 2, eyes: false },
  // a hand goes out to the handle. It meets two others there, and was never away
  fetch: { d: 1.5, f: (p, t) => { seat(p, t); const h = p.m.h, s = p.m.arm[0], k = hold(t, 0.04, 0.34, 0.66, 0.76), j = bump(t, 0.70, 0.95); p.reach(-1, -p.side * h * 0.02, s[1] + h * 0.20, s[2] + h * 0.92, k); p.g.chest.rx = 0.12 * k - 0.10 * j; p.g.head.rx = -0.10 * k; p.g.hips.y += h * 0.03 * j; p.wide(0.25 * k + 0.35 * j); p.lips(1 - 0.6 * j, 0.6 * j); }, k: 2.2, eyes: false },
  // something hot goes from hand to hand: whoever it is near has both hands on it, the others stretch after it
  pass: { d: 0, f: (p, t) => {
    seat(p, t); const q = p.passing; if (!q) return; const h = p.m.h, S = p.scale || 1, dx = q.at.x - p.pos.x, dz = q.at.z - p.pos.z, c = Math.cos(p.yaw), s = Math.sin(p.yaw), x = (dx * c - dz * s) / S, z = (dx * s + dz * c) / S, y = (q.at.y - 0.40 - p.pos.y) / S, far = Math.sqrt(dx * dx + dz * dz);
    const k = Math.max(q.all, Math.min(1, Math.max(0, (1.45 - far) / 0.6))), near = far < 0.9 ? 1 : 0; p.both(x, y, z, h * 0.20, k); p.g.chest.rx = 0.10 * k; p.g.head.rx = -0.08 * k; p.g.hips.y += h * 0.02 * near * Math.abs(wave(t, 2.2)); p.wide(0.22 * k); p.lips(1 - 0.5 * k, 0.45 * k);
  }, k: 1.6 },
  // arm to the fox (side), arm to her
  yours: { d: 3.4, f: (p, t) => { seat(p, t); const h = p.m.h, s = p.m.arm[0], a = hold(t, 0.1, 0.35, 1.3, 1.6), b = hold(t, 1.7, 1.95, 3.0, 3.3); p.reach(-1, -h * 0.35, s[1] - h * 0.18, s[2] + h * 0.8, a); p.reach(-1, h * 0.12, s[1] + h * 0.02, s[2] + h, b); p.g.head.ry = -0.35 * a + 0.12 * b; p.g.chest.rx = 0.07 * (a + b); p.lips(1.2); }, k: 1.5, eyes: false },
};
const clipsOf = (e: Elder): Record<string, Clip<Elder>> => (e as unknown as { clips: Record<string, Clip<Elder>> }).clips;
/** Sitting on the bench: legs over the edge, breathing. */
function seat(p: Elder, t: number): void { clipsOf(p).sit.f(p, t, 1); }

export interface CastWords { koishi: number; nagi: number; beru: number }

export class Elders {
  readonly list: readonly (readonly [Who, Elder])[];
  /** 0 = backs to the fire, 180 = face to face. */
  private angle = { koishi: 0, nagi: 0, beru: 0 };

  private constructor(readonly ctx: SceneCtx, readonly koishi: Elder, readonly nagi: Elder, readonly beru: Elder & { flame: number }) {
    this.list = [['koishi', koishi], ['nagi', nagi], ['beru', beru]];
    for (const [who, e] of this.list) { teach(e); ctx.actor(e); e.nav = null; e.side = SEATS[who].dir as 1 | -1; e.settle('cold'); this.put(who); e.cutNow = true; }
  }
  static async make(ctx: SceneCtx, ch: CastWords): Promise<Elders> {
    const k = new SmallStone({ word: ch.koishi }) as unknown as Elder; await ctx.breathe(); const n = new Nagi({ word: ch.nagi, scale: 0.94 }); n.staff = 'none'; await ctx.breathe();
    const b = new Beru({ word: ch.beru, scale: 0.94 }) as unknown as Elder & { flame: number }; await ctx.breathe(); return new Elders(ctx, k, n, b);
  }
  /**
   * Turn one of them to an angle at once (0..180). The small stone is a case of his own: nobody has ever seen him move. As long as the others only
   * peep he sits in front and turns less than they do. When they are face to face he is suddenly sitting next to Nagi, and his place is free.
   */
  put(who: Who, deg = this.angle[who]): void {
    const s = SEATS[who], e = this[who], moved = who === 'koishi' && deg >= 135, at = moved ? NEXT_TO_NAGI : s.deg, p = polar(at, RING.seat, RING.h);
    this.angle[who] = deg; e.pos.set(p[0], p[1], p[2]); e.yaw = (moved ? at + 180 + (180 - deg) : s.deg + s.dir * (who === 'koishi' ? Math.min(62, deg * 0.7) : deg)) * D; if (moved !== this.away) { if (who === 'koishi') { this.away = moved; e.cutNow = true; } }
  }
  private away = false;
  get turn(): number { return this.angle.nagi; }
  set turn(deg: number) { for (const [who] of this.list) this.put(who, deg); }
  all(fn: (e: Elder, who: Who, i: number) => void): void { this.list.forEach(([who, e], i) => fn(e, who, i)); }
  /** One jerk round, on the seat of his trousers. */
  /** Which way he looks now, 0..180. */
  of(who: Who): number { return this.angle[who]; }
  async jerk(who: Who, to: number, seconds = 0.16): Promise<void> { const from = this.angle[who]; await this.ctx.tween(seconds, (k) => this.put(who, from + (to - from) * k)); }
}
/** Give somebody the acts of this scene. The common ones (nod, wave, laugh) play on top of sitting. */
export function teach(e: Elder): void { const c = clipsOf(e); for (const k in ACTS) c[k] ??= ACTS[k]; }
