/**
 * Birds. One skeleton, five temperaments. None of them has read the story, all of them have an opinion.
 *
 *   new Hen({ word, look: 'white' | 'brown' })   new Duck()   new Sparrow()   new Crow()   new Heron()
 *   hen.play('peck'); hen.settle('sit'); hen.play('lay'); hen.walkTo(...)     // heads nod when hens walk: the head stays, the body goes on
 */
import { CH_ALWAYS, Geo, curve, mix, type Brush, type Col, type V3 } from '../kit/geo';
import { INK, PIGMENT as P } from '../core/look-palette';
import { Rig, type JointDef } from '../core/puppet';
import { Skin } from './clay';
import { Performer, dice, hold, wave, type Clips } from './perform';

type J = 'hips' | 'neck' | 'neck2' | 'head' | 'jaw' | 'eyes' | 'comb' | 'wingL' | 'tipL' | 'wingR' | 'tipR' | 'tail' | 'legL' | 'footL' | 'legR' | 'footR';
export type BirdAct = 'stand' | 'sit' | 'sleep' | 'swim' | 'peck' | 'look' | 'tilt' | 'call' | 'flap' | 'preen' | 'startle' | 'shake' | 'lay' | 'oneleg' | 'bow' | 'hop';
interface Plan {
  /** Body: middle, half length, half width, half height, how far the tail end is lifted. */ body: V3; size: V3; lift: number;
  /** Neck: from the body to the head, with one bend. */ neck: readonly [V3, V3, V3]; thick: number; head: number;
  /** Beak: length, height. */ beak: readonly [number, number]; flat?: boolean;
  leg: readonly [x: number, z: number, knee: number]; toe: number; web?: boolean; tail: readonly [number, number];
  colors: { body: Col; belly: Col; head: Col; wing: Col; tail: Col; beak: Col; leg: Col; comb?: Col }; comb?: 'hen' | 'crest'; h: number; eye: number;
}
const rig = (b: Plan): Rig<J> => {
  const [n0, n1, hd] = b.neck, [lx, lz, kn] = b.leg, wy = b.body[1] + b.size[2] * 0.45, wx = b.size[1] * 0.88, wz = b.body[2] + b.size[0] * 0.28, hipY = b.body[1] - b.size[2] * 0.55;
  const d: JointDef<J>[] = [['hips', null, [0, b.body[1], b.body[2]]], ['neck', 'hips', n0], ['neck2', 'neck', n1], ['head', 'neck2', hd], ['jaw', 'head', [0, hd[1] - b.head * 0.2, hd[2] + b.head * 0.7]], ['eyes', 'head', [0, hd[1] + b.head * 0.18, hd[2] + b.head * 0.3]], ['comb', 'head', [0, hd[1] + b.head * 0.8, hd[2]]],
    ['wingL', 'hips', [wx, wy, wz]], ['tipL', 'wingL', [wx, wy - b.size[2] * 0.3, wz - b.size[0] * 0.75]], ['wingR', 'hips', [-wx, wy, wz]], ['tipR', 'wingR', [-wx, wy - b.size[2] * 0.3, wz - b.size[0] * 0.75]], ['tail', 'hips', [0, b.body[1] + b.lift * 0.8, b.body[2] - b.size[0] * 0.85]],
    ['legL', 'hips', [lx, hipY, lz]], ['footL', 'legL', [lx, kn, lz]], ['legR', 'hips', [-lx, hipY, lz]], ['footR', 'legR', [-lx, kn, lz]]];
  return new Rig(d);
};
function model(b: Plan, r: Rig<J>, w?: number): Geo {
  const g = new Geo(71).paint({ line: 'bold', kind: 'cloth', word: w }), j = r.id, c = b.colors, id = g.newId(), [L, W, H] = b.size, ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS };
  // body: a drop that rises towards the tail
  const pts = curve([[0, b.body[1] + b.lift, b.body[2] - L], [0, b.body[1] + b.lift * 0.35, b.body[2] - L * 0.5], [0, b.body[1], b.body[2] + L * 0.1], [0, b.body[1] + H * 0.12, b.body[2] + L * 0.62], [0, b.body[1] + H * 0.32, b.body[2] + L]], 14);
  g.tube(pts, (t) => H * Math.max(0.05, Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.90)) ** 0.62), { sides: 14, color: c.body, joint: j.hips, id }).warp((p) => { p[0] *= W / H; }).tint((_x, y) => (y < b.body[1] - H * 0.30 ? c.belly : undefined));
  // neck and head
  const [n0, n1, hd] = b.neck, nk = g.tube(curve([[0, n0[1] - H * 0.25, n0[2] - L * 0.12], n0, n1, [0, hd[1] - b.head * 0.1, hd[2] - b.head * 0.1]], 12), (t) => b.thick * (1.35 - 0.62 * t), { sides: 10, color: c.body, id });
  { const { pos, bon } = g; g.boned = true; for (let v = nk.v0; v < nk.v1; v++) { const y = pos[v * 3 + 1], o = v * 4, a = (y - n0[1]) / Math.max(0.01, n1[1] - n0[1]), q = (y - n1[1]) / Math.max(0.01, hd[1] - n1[1]), s = (x: number) => { const k = Math.max(0, Math.min(1, x)); return Math.round(255 * k * k * (3 - 2 * k)); }; if (y < n0[1]) { bon[o] = j.hips; bon[o + 1] = j.neck; bon[o + 2] = s((y - n0[1] + H * 0.25) / (H * 0.3)); } else if (y < n1[1]) { bon[o] = j.neck; bon[o + 1] = j.neck2; bon[o + 2] = s(a); } else { bon[o] = j.neck2; bon[o + 1] = j.head; bon[o + 2] = s(q); } } }
  nk.gradient(c.body, c.head, 'y', 0.45, 0.9);
  const head = g.sphere(b.head, { seg: 12, color: c.head, joint: j.head, id }).scale(0.92, 0.95, 1.08).at(hd), s = new Skin(g, head), e = g.newId();
  for (const k of [1, -1]) { const yaw = k * 1.02, x = -hd[2] * Math.sin(yaw); s.drop(x, hd[1] + b.head * 0.22, b.eye, b.eye * 1.12, { ...ink, joint: j.eyes, id: e, yaw, up: 0.001 }); s.drop(x + b.eye * 0.3, hd[1] + b.head * 0.22 + b.eye * 0.36, b.eye * 0.3, b.eye * 0.3, { ...ink, color: INK.paper, joint: j.eyes, id: e, yaw, up: b.eye * 0.38, seg: 6 }); }
  const [bl, bh] = b.beak, z0 = hd[2] + b.head * 0.85, y0 = hd[1] - b.head * 0.02, bk = b.flat ? 1.5 : 0.75, tip: V3 = [0, y0 - bh * (b.flat ? 0.1 : 0.45), z0 + bl];
  g.group(() => { const u: V3[] = [[-bh * bk, y0, z0], [0, y0 + bh * 0.62, z0 - bh * 0.1], [bh * bk, y0, z0]], q: V3[] = b.flat ? [[-bh * bk * 0.95, tip[1], tip[2]], [0, tip[1] + bh * 0.25, tip[2]], [bh * bk * 0.95, tip[1], tip[2]]] : [tip, tip, tip]; if (b.flat) { g.quad(u[0], q[0], q[1], u[1]); g.quad(u[1], q[1], q[2], u[2]); g.tri(q[0], q[2], q[1]); g.quad(u[2], q[2], q[0], u[0]); } else { g.tri(u[0], tip, u[1]); g.tri(u[1], tip, u[2]); g.tri(u[2], tip, u[0]); } }, { color: c.beak, joint: j.head, oneId: true });
  g.group(() => { const u: V3[] = [[-bh * bk * 0.82, y0 - bh * 0.04, z0], [bh * bk * 0.82, y0 - bh * 0.04, z0], [0, y0 - bh * 0.42, z0]], t2: V3 = [0, tip[1] - bh * 0.02, z0 + bl * 0.86]; g.tri(u[0], u[1], t2); g.tri(u[0], t2, u[2]); g.tri(u[2], t2, u[1]); }, { color: mix(c.beak, INK.sumi, 0.18), joint: j.jaw, oneId: true });
  if (b.comb === 'hen') { g.group(() => { for (const [z, h] of [[0.55, 0.62], [0.1, 0.95], [-0.4, 0.75]] as const) g.sphere(b.head * 0.34, { seg: 7 }).scale(0.42, h * 1.5, 1).move(0, hd[1] + b.head * (0.98 + h * 0.24), hd[2] + b.head * z); }, { color: c.comb!, joint: j.comb, oneId: true }); g.sphere(b.head * 0.30, { seg: 7, color: c.comb!, joint: j.jaw }).scale(0.45, 1.2, 0.8).move(0, hd[1] - b.head * 0.78, hd[2] + b.head * 0.74); }
  if (b.comb === 'crest') g.tri([0.006, hd[1] + b.head * 0.55, hd[2] - b.head * 0.5], [-0.006, hd[1] + b.head * 0.55, hd[2] - b.head * 0.5], [0, hd[1] + b.head * 0.35, hd[2] - b.head * 4.2], { double: true, color: c.comb!, joint: j.comb });
  // wings lie on the body like closed fans
  for (const k of [1, -1]) {
    const A = k > 0 ? j.wingL : j.wingR, B = k > 0 ? j.tipL : j.tipR, X = W * 1.10, y = b.body[1] + H * 0.38, z = b.body[2] + L * 0.42, m = (q: V3): V3 => [q[0] * k, q[1], q[2]], o = (q: V3[]) => (k > 0 ? q : q.reverse()), wid = g.newId();
    const P0: V3[] = [[X * 0.72, y + H * 0.30, z - L * 0.06], [X * 0.98, y - H * 0.10, z + L * 0.10], [X * 1.05, y - H * 0.62, z - L * 0.16], [X * 1.02, y - H * 0.86, z - L * 0.56], [X * 0.96, y - H * 0.50, z - L * 0.88], [X * 0.70, y + H * 0.26, z - L * 0.82]], P1: V3[] = [[X * 0.70, y + H * 0.26, z - L * 0.82], [X * 0.96, y - H * 0.50, z - L * 0.88], [X * 0.84, y - H * 0.50, z - L * 1.18], [X * 0.66, y - H * 0.16, z - L * 1.44], [X * 0.44, y + b.lift * 0.35 + H * 0.10, z - L * 1.62]];
    g.poly(o(P0.map(m)), { color: c.wing, joint: A, id: wid, double: true }); g.poly(o(P1.map(m)), { color: mix(c.wing, c.tail, 0.5), joint: B, id: wid + 1, double: true });
  }
  // tail: three feathers
  const ty = b.body[1] + b.lift, tz = b.body[2] - L * 0.90, [tl, tw] = b.tail; for (const q of [-1, 0, 1]) g.poly([[q * tw * 0.25 - tw * 0.16, ty - 0.004 * Math.abs(q), tz], [q * tw * 0.25 + tw * 0.16, ty, tz], [q * tw * 0.75 + tw * 0.13, ty + b.lift * 0.75 + tl * 0.16, tz - tl * 0.9], [q * tw * 0.75, ty + b.lift + tl * 0.18, tz - tl], [q * tw * 0.75 - tw * 0.13, ty + b.lift * 0.75 + tl * 0.16, tz - tl * 0.9]], { color: c.tail, joint: j.tail, id: g.newId(), double: true });
  // legs
  const [lx, lz, kn] = b.leg, hipY = b.body[1] - H * 0.55, t = b.toe; for (const k of [1, -1]) {
    const A = k > 0 ? j.legL : j.legR, B = k > 0 ? j.footL : j.footR, x = k * lx, o: Brush = { color: c.leg, line: 'thin' }; g.cone(H * 0.30, H * 0.62, { sides: 7, color: c.body, joint: A, id }).rotX(Math.PI).move(x, hipY + H * 0.30, lz); g.rod([x, hipY, lz], [x, kn, lz], t * 0.13, { ...o, sides: 5, joint: A }); g.rod([x, kn, lz], [x, 0.004, lz], t * 0.12, { ...o, sides: 5, joint: B });
    if (b.web) g.poly([[x, 0.008, lz - t * 0.2], [x + t * 0.55, 0.004, lz + t * 0.8], [x, 0.004, lz + t * 0.98], [x - t * 0.55, 0.004, lz + t * 0.8]], { ...o, joint: B, double: true }); else for (const a of [-0.55, 0, 0.55, Math.PI]) g.rod([x, 0.006, lz], [x + Math.sin(a) * t * (a === Math.PI ? 0.5 : 1), 0.004, lz + Math.cos(a) * t * (a === Math.PI ? 0.5 : 1)], t * 0.11, { ...o, sides: 4, joint: B, r1: t * 0.05 });
  }
  return g;
}
class Bird extends Performer<J, BirdAct> {
  private blinkAt = 1.0000000000000002; private glanceAt = 1.0000000000000002; private gy = -0; private hopAt = -1.5; private hopH = -0;
  constructor(name: string, readonly plan: Plan, o: { word?: number; scale?: number }, r = rig(plan)) {
    super(name, r, model(plan, r, o.word).bake(), 'stand'); this.scale = o.scale ?? 1; this.eyeLevel = plan.neck[2][1]; this.speed = plan.h * 3.2; this.stride = plan.h * 0.42;
    this.spring(16, 0.9, 'hips'); this.spring(24, 0.9, 'neck', 'neck2', 'head'); this.spring(26, 0.35, 'comb'); this.spring(18, 0.5, 'wingL', 'wingR', 'tipL', 'tipR', 'tail'); this.spring(30, 1, 'jaw', 'eyes');
  }
  /** Wings: out from the body, and how far the tips are stretched. */
  private wings(out: number, tip: number, back = 0): void { const g = this.g; g.wingL.rz = out; g.wingR.rz = -out; g.wingL.ry = back; g.wingR.ry = -back; g.tipL.rz = tip * 0.3; g.tipR.rz = -tip * 0.3; g.tipL.ry = -tip; g.tipR.ry = tip; g.wingL.sy = g.wingR.sy = 1 + 0.75 * Math.min(1, Math.max(0, out)); }
  /** Head to the ground: k = 1 the beak touches it. */
  private down(k: number): void { const g = this.g, n = this.plan.neck[2][1] / this.plan.h; g.hips.rx = 0.62 * k; g.neck.rx = (0.70 + 0.5 * n) * k; g.neck2.rx = 0.45 * k; g.head.rx = -0.15 * k; g.legL.rx = g.legR.rx = -0.62 * k; g.tail.rx = -0.3 * k; }
  protected readonly clips: Clips<Bird, BirdAct> = {
    stand: { d: 0, f: (p, t) => { p.g.hips.sy = 1 + wave(t, 0.5) * 0.01; } },
    sit: { d: 0, f: (p, t) => { const g = p.g, y = -(p.plan.body[1] - p.plan.size[2] * 0.95); g.hips.y = y; g.hips.sx = 1.10 + wave(t, 0.35) * 0.012; g.hips.sy = 0.94; g.legL.rx = g.legR.rx = -1.3; g.footL.rx = g.footR.rx = 2.3; p.wings(0.12, 0); g.neck.rx = -0.05; } },
    sleep: { d: 0, f: (p, t) => { p.clips.sit.f(p, t, 1); const g = p.g; g.neck.rx = -0.30; g.neck2.rx = -0.25; g.head.ry = 2.35; g.head.rx = 0.35 + wave(t, 0.2) * 0.02; g.eyes.sy = 0.1; }, eyes: false },
    // on water: no legs, a little to and fro
    swim: { d: 0, f: (p, t) => { const g = p.g; g.hips.y = -(p.plan.body[1] - p.plan.size[2] * 0.42) + wave(t, 0.31) * 0.004; g.hips.rz = wave(t, 0.23) * 0.03; g.hips.rx = wave(t, 0.37) * 0.02; g.legL.rx = g.legR.rx = -1.2; g.footL.rx = g.footR.rx = 1.8; g.tail.ry = wave(t, 1.6) * 0.25 * hold(t % 5, 3, 3.1, 3.6, 3.7); }, walk: true },
    peck: { d: 1.5, f: (p, t) => { const k = hold(t, 0.05, 0.22, 1.15, 1.4), q = Math.max(0, wave(t, 3.4)) * hold(t, 0.3, 0.35, 1.05, 1.1); p.down(k); p.g.neck.rx += 0.28 * q; p.g.head.rx += 0.10 * q; p.g.jaw.rx = 0.3 * (1 - q) * k; }, k: 1.9, eyes: false },
    look: { d: 2.2, f: (p, t) => { const a = (t > 0.1 && t < 0.75 ? 0.9 : t >= 0.8 && t < 1.4 ? -0.8 : t >= 1.45 && t < 1.95 ? 0.35 : 0); p.g.head.ry = a; p.g.neck.rx = -0.12; }, k: 1.7, eyes: false },
    // one eye first, then the other: with eyes at the sides that is the only way
    tilt: { d: 1.6, f: (p, t) => { const a = hold(t, 0.1, 0.16, 0.7, 0.76) - hold(t, 0.8, 0.86, 1.4, 1.46); p.g.head.rz = 0.5 * a; p.g.head.ry = 0.75 * a; }, k: 2, eyes: false },
    call: { d: 1.3, f: (p, t) => { const g = p.g, k = hold(t, 0.05, 0.25, 0.95, 1.25), o = hold(t, 0.3, 0.36, 0.85, 0.95); g.neck.rx = -0.30 * k; g.head.rx = -0.30 * k; g.jaw.rx = 0.62 * o; g.hips.rx = -0.14 * k; g.eyes.sy = 1 - 0.9 * o; p.wings(0.25 * o, 0.1); g.comb.rx = -0.4 * o; }, k: 1.7, eyes: false },
    flap: { d: 1.4, begin: (p) => { p.hopAt = 0.12; p.hopH = p.plan.h * 0.35; }, f: (p, t) => { const k = hold(t, 0.05, 0.15, 1.1, 1.3), s = wave(t, 5.5); p.wings((1.15 + 0.75 * s) * k, 1.1 * k); p.g.hips.rx = -0.25 * k; p.g.neck.rx = 0.15 * k; p.g.legL.rx = 0.3 * k; p.g.legR.rx = 0.1 * k; p.g.jaw.rx = 0.4 * k; }, k: 2.2, eyes: false },
    preen: { d: 2.4, f: (p, t) => { const g = p.g, k = hold(t, 0.1, 0.4, 1.9, 2.3), s = Math.abs(wave(t, 3.2)) * hold(t, 0.5, 0.6, 1.8, 1.9); g.neck.ry = 1.1 * k; g.neck.rx = 0.2 * k; g.head.ry = 1.15 * k; g.head.rx = (0.55 + 0.16 * s) * k; g.wingL.rz = 0.45 * k; g.eyes.sy = 1 - 0.85 * k; g.jaw.rx = 0.25 * s; }, k: 1.4, eyes: false },
    // everything up at once
    startle: { d: 1.1, begin: (p) => { p.hopAt = 0.14; p.hopH = p.plan.h * 0.5; }, f: (p, t) => { const k = hold(t, 0.12, 0.17, 0.6, 0.95), s = wave(t, 8); p.wings((1.3 + 0.4 * s) * k, 1.2 * k); p.g.neck.rx = -0.25 * k; p.g.neck.y = p.plan.h * 0.05 * k; p.g.comb.sy = 1 + 0.5 * k; p.g.jaw.rx = 0.7 * k; p.g.eyes.sx = p.g.eyes.sy = 1 + 0.4 * k; p.g.tail.rx = -0.5 * k; p.g.legL.rx = 0.5 * k; p.g.legR.rx = -0.4 * k; }, k: 2.6, eyes: false },
    shake: { d: 1.1, f: (p, t) => { const k = hold(t, 0.05, 0.15, 0.75, 1.0), s = wave(t, 8.5); p.g.hips.rz = s * 0.14 * k; p.g.head.rz = -s * 0.30 * k; p.g.hips.sx = 1 + 0.10 * k; p.wings(0.35 * k, 0.2 * k); p.g.tail.ry = s * 0.5 * k; p.g.eyes.sy = 1 - 0.9 * k; }, k: 2.4, eyes: false },
    // gets up, turns round, looks: so that was it. The egg is there at 1.5 s
    lay: { d: 3.4, f: (p, t) => { const k = hold(t, 0, 0.1, 1.55, 1.8), s = hold(t, 0.3, 0.5, 1.35, 1.5), l = hold(t, 2.0, 2.3, 3.0, 3.3); if (k > 0) { p.clips.sit.f(p, t, 1); p.g.hips.y *= k; p.g.legL.rx *= k; p.g.legR.rx *= k; p.g.footL.rx *= k; p.g.footR.rx *= k; } p.g.hips.x = wave(t, 11) * 0.004 * s; p.g.hips.sy -= 0.08 * s; p.g.eyes.sy = 1 - 0.85 * s; p.g.jaw.rx = 0.5 * hold(t, 1.45, 1.5, 1.7, 1.8); p.g.neck.ry = 1.2 * l; p.g.head.ry = 1.0 * l; p.g.neck.rx = 0.35 * l; }, k: 1.6, eyes: false },
    // because the ground is cold
    oneleg: { d: 0, f: (p, t) => { const g = p.g; g.legR.rx = -1.1; g.footR.rx = 2.2; g.hips.rz = 0.05; g.neck.rx = -0.15 + wave(t, 0.12) * 0.03; } },
    bow: { d: 1.9, f: (p, t) => { const k = hold(t, 0.1, 0.5, 1.2, 1.7); p.down(0.62 * k); p.g.eyes.sy = 1 - 0.9 * hold(t, 0.4, 0.5, 1.1, 1.2); p.wings(0.3 * k, 0); }, eyes: false },
    hop: { d: 0.5, begin: (p) => { p.hopAt = 0.10; p.hopH = p.plan.h * 0.3; }, f: (p, t) => { const c = hold(t, 0, 0.05, 0.08, 0.12), a = hold(t, 0.1, 0.16, 0.3, 0.42); p.g.hips.y = -p.plan.h * 0.04 * c; p.g.legL.rx = p.g.legR.rx = 0.7 * a; p.wings(0.3 * a, 0.2 * a); }, k: 2.4 },
  };
  protected legs(w: number): void {
    const g = this.g, s = (this.walked / this.stride) * Math.PI, sn = Math.sin(s), cs = Math.cos(s), u = ((s / Math.PI) % 1 + 1) % 1;
    if (this.base !== 'stand' && this.base !== 'swim' && w > 0.04) this.settle('stand'); if (this.base === 'swim') return;
    g.legL.rx = sn * 0.65 * w; g.legR.rx = -sn * 0.65 * w; g.footL.rx = Math.max(0, -cs) * 1.1 * w; g.footR.rx = Math.max(0, cs) * 1.1 * w; g.hips.rz += sn * 0.06 * w; g.hips.y += Math.abs(cs) * this.plan.h * 0.012 * w;
    // the head stays where it is while the body walks on, then it catches up with a jerk
    const jerk = u < 0.72 ? -u / 0.72 : -1 + (u - 0.72) / 0.28, fwd = (0.5 + jerk) * this.plan.h * 0.13 * w; g.neck2.z += fwd * 0.5; g.head.z += fwd * 0.6; g.neck.rx += fwd * 1.2; g.comb.rx += -fwd * 6;
  }
  protected face(dt: number): void {
    const g = this.g; if (this.gait < 0.05 && !this.act && this.base !== 'sleep') { this.glanceAt -= dt; if (this.glanceAt < 0) { const n = ++this.count; this.glanceAt = 0.5 + dice(n) * 1.7; this.gy = (dice(n, 2) - 0.5) * 1.5; if (n % 9 === 5) void this.play(this.plan.h > 0.8 ? 'preen' : 'peck'); } } else this.gy = 0;
    if (this.eyesOn) { const on = Math.abs(this.lookYaw) > 0.03; g.head.ry += on ? this.lookYaw * 0.9 : this.gy; g.head.rx += this.lookPitch * 0.8; }
    this.blinkAt -= dt; if (this.blinkAt < 0) this.blinkAt = 1.5 + dice(++this.count, 4) * 2.5; if (this.blinkAt < 0.08 && g.eyes.sy > 0.4) g.eyes.sy = 0.1;
    if (this.hopAt >= 0) { this.hopAt -= dt; if (this.hopAt < 0) this.hop(this.hopH); }
  }
  /** Tip of its beak, for a leaf or a worm. */
  readonly beakAt = (out: import('three').Vector3): import('three').Vector3 => { const [, , hd] = this.plan.neck; return this.body.point('head', [0, hd[1] - this.plan.beak[1] * 0.4, hd[2] + this.plan.head * 0.85 + this.plan.beak[0]], out); };
}
const O = { word: undefined as number | undefined };
type Opt = Partial<typeof O> & { scale?: number };
const HEN: Plan = { h: 0.50, body: [0, 0.225, -0.02], size: [0.150, 0.098, 0.112], lift: 0.095, neck: [[0, 0.270, 0.085], [0, 0.345, 0.118], [0, 0.408, 0.130]], thick: 0.046, head: 0.046, beak: [0.036, 0.018], leg: [0.045, 0.0, 0.070], toe: 0.055, tail: [0.135, 0.085], comb: 'hen', eye: 0.0125, colors: { body: P.gofun, belly: P.gofun, head: P.gofun, wing: '#efe6d3', tail: '#e8dcc4', beak: P.amber, leg: P.persimmon, comb: P.vermilion } };
const HEN2: Plan = { ...HEN, colors: { body: P.wood, belly: P.straw, head: P.persimmon, wing: P.bark, tail: P.pine, beak: P.amber, leg: P.persimmon, comb: P.vermilion } };
const DUCK: Plan = { h: 0.42, body: [0, 0.165, -0.02], size: [0.165, 0.092, 0.086], lift: 0.050, neck: [[0, 0.215, 0.105], [0, 0.285, 0.130], [0, 0.335, 0.142]], thick: 0.036, head: 0.047, beak: [0.052, 0.020], flat: true, leg: [0.042, -0.02, 0.045], toe: 0.050, web: true, tail: [0.075, 0.070], eye: 0.0115, colors: { body: P.stone, belly: P.gofun, head: P.malachite, wing: P.stoneDeep, tail: P.barkDeep, beak: P.amber, leg: P.persimmon } };
const SPARROW: Plan = { h: 0.20, body: [0, 0.082, -0.005], size: [0.062, 0.050, 0.050], lift: 0.012, neck: [[0, 0.108, 0.030], [0, 0.120, 0.036], [0, 0.134, 0.040]], thick: 0.034, head: 0.036, beak: [0.016, 0.011], leg: [0.018, 0.005, 0.026], toe: 0.024, tail: [0.050, 0.026], eye: 0.0085, colors: { body: P.clay, belly: P.gofun, head: P.bark, wing: P.wood, tail: P.bark, beak: P.slate, leg: P.clay } };
const CROW: Plan = { h: 0.46, body: [0, 0.215, -0.01], size: [0.160, 0.084, 0.082], lift: 0.022, neck: [[0, 0.262, 0.095], [0, 0.315, 0.122], [0, 0.352, 0.132]], thick: 0.044, head: 0.050, beak: [0.075, 0.026], leg: [0.038, 0.01, 0.075], toe: 0.050, tail: [0.150, 0.060], eye: 0.0105, colors: { body: '#33313c', belly: '#33313c', head: '#33313c', wing: '#262530', tail: '#262530', beak: '#262530', leg: '#262530' } };
const HERON: Plan = { h: 1.10, body: [0, 0.560, -0.06], size: [0.200, 0.085, 0.092], lift: 0.010, neck: [[0, 0.625, 0.110], [0, 0.800, 0.080], [0, 0.985, 0.150]], thick: 0.030, head: 0.042, beak: [0.150, 0.020], leg: [0.036, -0.02, 0.265], toe: 0.085, tail: [0.085, 0.050], comb: 'crest', eye: 0.0095, colors: { body: P.gofun, belly: P.gofun, head: P.gofun, wing: P.mist, tail: P.azuritePale, beak: P.amber, leg: P.slate, comb: P.slate } };
/** A hen. White or brown, and sure that all of this is about her. */
export class Hen extends Bird { constructor(o: Opt & { look?: 'white' | 'brown' } = {}) { super('hen', o.look === 'brown' ? HEN2 : HEN, o); } }
export class Duck extends Bird { constructor(o: Opt = {}) { super('duck', DUCK, o); } }
export class Sparrow extends Bird { constructor(o: Opt = {}) { super('sparrow', SPARROW, o); } }
export class Crow extends Bird { constructor(o: Opt = {}) { super('crow', CROW, o); } }
export class Heron extends Bird { constructor(o: Opt = {}) { super('heron', HERON, o); this.speed = 0.9; } }
