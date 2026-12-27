/**
 * Act: the stage of one joke. A joke is a function of time that says, sixty times a second, how everything looks right now:
 *
 *   gag('月', {
 *     props: [crescent],
 *     cues: [[0.34, 'pon']],
 *     act(a, t) {
 *       a.soft.squash(hit(t, 0.34, 0.16));                         // the thing itself
 *       a.top(0, 0, plop(t, 0.1, 0.34) * 0.8, 0, show(t, 0.1, 1.6), 0.25);      // prop 0 lands on its head
 *       a.face.eyes(1); a.face.ly = 0.8;                            // it looks up
 *     },
 *   });
 *
 * Nothing is kept from frame to frame, so a joke can be stopped, repeated and looked at in any moment. Units: S = the size of the joke.
 */
import { Vector3, type Mesh } from 'three';
import type { Sfx, SfxOpts } from '../audio/index.ts';
import type { App } from '../core/app';
import type { SceneCtx } from '../core/scene';
import type { V3 } from '../kit/geo';
import { bakeProps, Cast, type Prop, type PropUse } from './cast';
import { Face } from './face';
import type { FloatStyle } from './signs';
import type { Magic } from './magic';
import { gaze, type Thing } from './probe';
import { Soft } from './soft';

export type Cue = readonly [at: number, name: Sfx, o?: Pick<SfxOpts, 'gain' | 'pitch' | 'who' | 'on'>];
export interface ActDef {
  /** Seconds. Word gags: 2. */
  d?: number;
  props?: readonly (Prop | PropUse)[];
  act(a: Act, t: number): void;
  cues?: readonly Cue[];
  /** Splashes, puffs, signs: once each, at their time. */
  fx?: readonly (readonly [number, (a: Act, m: Magic) => void])[];
  /** What a person does meanwhile, if they can: an act of the courier or of the stone people. */
  her?: string;
  /** Props cast a shadow. Default true. */
  shadow?: boolean;
}
interface Ready { def: ActDef; mesh: Mesh | null; /** How far everything that stands on the thing reaches above it, and to the side of its middle, in units of S. */ up?: number; side?: number }

export class Act {
  readonly props = new Cast('props');
  readonly face = new Face();
  readonly soft = new Soft();
  /** Seconds into the joke. */
  t = 0;
  /** Size of the joke in metres, and what is really there: height and width of the thing. */
  S = 1; H = 1; W = 1;
  who: Thing['who'] = 'thing';
  /** The thing is a person: no face is drawn on them, they have one. */
  person = false;
  /** Which way "the nearest person" is: -1 left, 1 right. */
  near = 1;
  thing!: Thing;
  ctx!: SceneCtx;
  /** Extra places a scene event can remember between its own frames. */
  readonly v = new Float32Array(16);
  private now: Ready | null = null;
  private cue = 0; private ev = 0;
  private done: (() => void) | null = null;
  private tipX = 0; private tipZ = 0; private faceX = 0; private faceY = 0.5; private faceS = 1; private canFace = true; private canMask = false;
  constructor(readonly app: App, readonly m: Magic, private readonly soften: boolean) {}
  get playing(): boolean { return this.now !== null; }

  bake(def: ActDef, seed: number): Ready { return { def, mesh: def.props?.length ? this.props.mesh(bakeProps(def.props, seed), def.shadow !== false) : null }; }

  private own(k: Thing): number { return this.person ? k.h * 0.74 : Math.min(2.4, Math.max(0.4, (k.w + Math.min(k.h, k.w * 2.2)) * 0.5)); }
  /** How big a joke is here: as big as the thing, but never too small to be seen, and never so big that it leaves the whole picture at the top. */
  private grow(k: Thing, up: number): number {
    const c = this.app.cam, px = this.app.lens.pixels(k.x, k.y + k.h * 0.5, k.z) * (900 / this.app.height), S = Math.max(this.own(k), 82 / Math.max(px, 1));
    const e = c.base(E), x = k.x - e.x, y = k.y + k.h - e.y, z = k.z - e.z, d = x * c.fwd.x + y * c.fwd.y + z * c.fwd.z, room = (d * c.half * 0.94 - (x * c.up.x + y * c.up.y + z * c.up.z)) / Math.max(0.2, c.up.y); return Math.min(S, Math.max(S * 0.6, room / Math.max(0.4, up)));
  }
  /**
   * What the joke needs of the picture: told to the camera before the leaf has arrived, and again when it begins. The two depend on each other (a joke is never too small to be seen,
   * and the camera makes room for all of it), so they are settled here and now: the tenth throw finds the picture of the first. Returns the size.
   */
  tell(r: Ready, k: Thing, seconds: number, size = 0): number {
    if (!this.now) this.reach(r); const up = r.up ?? 1.2, was = this.person, L = this.app.lens; this.person = k.who !== 'thing'; let S = size || this.own(k);
    for (let i = 0; i < 5; i++) { L.joke(k.x, k.y, k.z, k.h + up * S, Math.max(k.w * 0.5, Math.min(2.2, (r.side ?? 1) * S)), seconds); const n = size || this.grow(k, up); if (n <= S * 1.005) { S = Math.min(S, n); break; } S = n; }
    this.person = was; return S;
  }
  /** Goes through the joke once, unseen, and measures it. What only flashes by up there (the last fifth) does not count. */
  reach(r: Ready): void {
    if (r.up !== undefined || this.now) return; const d = r.def, L = d.d ?? 2, n = d.props?.length ?? 0, P = r.mesh?.geometry.getAttribute('position'), B = r.mesh?.geometry.getAttribute('bone'), box = new Float32Array(n * 3), m = this.props.data, tops: number[] = [], sides: number[] = [];
    if (P && B) for (let v = 0; v < P.count; v++) { const i = B.getX(v) * 3, y = P.getY(v); if (y < box[i]) box[i] = y; if (y > box[i + 1]) box[i + 1] = y; box[i + 2] = Math.max(box[i + 2], Math.abs(P.getX(v))); }
    this.thing = NOBODY; this.S = this.H = this.W = 1; this.who = 'thing'; this.person = false; this.near = 1; this.faceX = this.tipX = this.tipZ = 0; this.faceY = 0.56; this.faceS = 1;
    for (let i = 0; i < 24; i++) {
      this.soft.rest(); this.face.calm(); this.props.begin(0, 0, 0, 1, 0); this.face.cast.begin(0, 0, 0, 1, 0); d.act(this, ((i + 0.5) / 24) * L); let top = this.soft.su + this.soft.y, side = 0.5 * this.soft.sr;
      for (let k = 0; k < n; k++) { const q = k * 12; if (!m[q + 5] && !m[q + 4] && !m[q + 6]) continue; for (let e = 0; e < 4; e++) { const x = e & 1 ? box[k * 3 + 2] : -box[k * 3 + 2], y = box[k * 3 + (e >> 1)]; top = Math.max(top, m[q + 4] * x + m[q + 5] * y + m[q + 7]); side = Math.max(side, Math.abs(m[q] * x + m[q + 1] * y + m[q + 3])); } }
      tops.push(top); sides.push(side);
    }
    tops.sort((a, b) => a - b); sides.sort((a, b) => a - b); r.up = Math.min(2.6, Math.max(0.35, tops[19] - 1)); r.side = Math.min(2.4, sides[19]); this.soft.rest(); this.props.data.fill(0); this.face.cast.data.fill(0); this.face.cast.group.visible = false;
  }

  /** Plays it. Resolves when it is over; a new one cuts the old one short. */
  play(r: Ready, thing: Thing, ctx: SceneCtx, size = 0): Promise<void> {
    this.stop(); this.reach(r); const told = this.soften ? this.tell(r, thing, r.def.d ?? 2, size) : 0;
    const c = this.app.cam, k = thing; this.thing = k; this.ctx = ctx; this.now = r; this.t = 0; this.cue = this.ev = 0; this.v.fill(0); this.who = k.who; this.person = k.who !== 'thing'; this.H = k.h; this.W = k.w;
    const px = this.app.lens.pixels(k.x, k.y + k.h * 0.5, k.z) * (900 / this.app.height); this.S = size || told || this.grow(k, r.up ?? 1.2);
    // The face: on the middle of a stone, in the crown of a tree, above the paper that hangs in front; none on a thin post.
    let s = Math.min(this.S * 0.95, k.w * 1.3), y = k.h > k.w * 1.5 ? k.h - k.w * 0.55 : k.h * 0.56; this.faceX = 0; this.tipX = k.tip?.x ?? 0; this.tipZ = k.tip?.z ?? 0; if (k.face) { y = k.face.y; this.faceX = k.face.x; s = Math.min(s, k.face.size * 1.45); } const thin = !this.person && ((k.w < 0.34 && k.h > k.w * 2.4) || (!!k.face && !k.part && k.face.size > 0.015 && k.face.size * 1.45 < this.S * 0.42 && k.h > 0.6)); if (thin) s = Math.max(s, Math.min(this.S * 0.62, k.h * 0.45, 0.8)); // a post, a stalk: eyes wider than itself, as when somebody hides behind a thin tree
    this.canFace = !this.person && (k.w > 0.24 || thin) && k.h > 0.2 && s * px > 26; this.canMask = this.person && this.soften && k.h * 0.42 * px > 20;
    if (!k.face && !Number.isNaN(k.paper) && Math.abs(y - k.paper) < 0.34 + s * 0.2) { y = k.paper + 0.36 + s * 0.22; if (y > k.h) { y = k.paper - 0.36 - s * 0.22; if (y < k.h * 0.2) this.canFace = false; } }
    this.faceY = y; this.faceS = s; this.props.pull.value = this.face.cast.pull.value = Math.max(k.front, 0.05) + 0.06;
    const o = this.soft; o.on = this.soften; o.fx = k.x; o.fy = k.y; o.fz = k.z; o.h = k.h; o.block = k.block; o.people = this.person; o.rx = c.right.x; o.rz = c.right.z; o.r = this.person ? Math.max(0.42, k.w * 0.6) : k.part ? k.w * 0.32 : k.w * 0.72 + 0.1; o.outer = o.r * (k.part ? 2.2 : 1.25) + 0.05; o.rest();
    const p = this.app.player.pos, dx = p.x - k.x, dz = p.z - k.z; this.near = k.who === 'her' ? this.nearest(k) : dx * o.rx + dz * o.rz < 0 ? -1 : 1;
    if (this.person && r.def.her && k.actor) { const q = k.actor as unknown as { acts?: readonly string[]; play?: (n: string) => unknown }; if (q.acts?.includes(r.def.her)) void q.play?.(r.def.her); }
    for (const g of [this.props.group, this.face.cast.group]) if (g.parent !== ctx.scene) ctx.scene.add(g); if (this.props.shadows.parent !== ctx.castLive) ctx.castLive.add(this.props.shadows);
    this.show(true); this.frame(0);
    return new Promise((res) => { this.done = res; });
  }
  private nearest(k: Thing): number { let d = Infinity, n = 1; for (const x of this.ctx.actors) { if (x === k.actor || !x.visible) continue; const a = x.pos.x - k.x, b = x.pos.z - k.z, e = a * a + b * b; if (e < d) { d = e; n = a * this.app.cam.right.x + b * this.app.cam.right.z < 0 ? -1 : 1; } } return n; }
  private show(on: boolean): void { const m = this.now?.mesh; this.props.group.visible = this.props.shadows.visible = on && !!m; if (m) { m.visible = on; const s = m.userData.shadow as Mesh | undefined; if (s) s.visible = on; } if (!on) this.face.cast.group.visible = false; }
  stop(): void { if (!this.now) return; this.show(false); this.now = null; if (this.soften) this.soft.off(this.app); const f = this.done; this.done = null; f?.(); }

  /** Goes through a joke in one breath without showing anything: afterwards the hot code is compiled, and the first real joke makes no garbage. */
  rehearse(d: ActDef, frames: number): void {
    if (this.now) return; this.thing = NOBODY; this.S = this.H = this.W = 1; this.who = 'thing'; this.person = false; this.near = 1; this.faceX = 0; this.faceY = 0.56; this.faceS = 1; this.canFace = true; const L = d.d ?? 2;
    for (let i = 0; i < frames; i++) { const t = ((i + 0.5) / frames) * L; this.soft.rest(); this.face.calm(); this.props.begin(0, 0, 0, 1, 0); this.face.cast.begin(0, 0, 0, 1, 0); d.act(this, t); this.face.pose(t); }
    this.face.cast.group.visible = false; this.soft.rest(); this.props.data.fill(0); this.face.cast.data.fill(0);
  }

  update(dt: number): void {
    const r = this.now; if (!r) return;
    if (this.ctx.gone || this.app.ctx !== this.ctx) { this.stop(); return; }
    this.t += dt; if (this.t >= (r.def.d ?? 2)) { this.stop(); return; }
    this.frame(this.t);
  }
  private frame(t: number): void {
    const r = this.now!, d = r.def, k = this.thing, o = this.soft; if (k.actor) { k.x = o.fx = k.actor.pos.x; k.y = o.fy = k.actor.pos.y + k.actor.air; k.z = o.fz = k.actor.pos.z; }
    o.rx = this.app.cam.right.x; o.rz = this.app.cam.right.z; o.rest(); this.face.calm(); this.face.x = this.faceX; this.face.y = this.faceY; this.face.z = 0; this.face.s = this.faceS; this.face.tilt = 0;
    if (this.person) gaze(k, o.rx, o.rz, this.see);
    this.props.begin(k.x, k.y, k.z, o.rx, o.rz); this.face.cast.begin(k.x, k.y, k.z, o.rx, o.rz);
    d.act(this, t); if (this.soften) this.props.pull.value = this.face.cast.pull.value = Math.max(k.front, 0.05) * Math.max(1, o.sn * (1 + Math.max(0, o.belly))) + 0.06; this.face.mask = 0; if (this.canMask) this.mask(k); else if (!this.canFace) this.face.on = 0; this.face.cast.still.value = this.face.still ? 1 : 0; this.face.pose(t); if (this.soften) o.write(this.app);
    const q = d.cues; if (q) while (this.cue < q.length && q[this.cue][0] <= t) { const c = q[this.cue++]; this.at(0, this.H, 0, P); this.m.sound(c[1], P, c[2]); }
    const e = d.fx; if (e) while (this.ev < e.length && e[this.ev][0] <= t) e[this.ev++][1](this, this.m);
  }

  /** People have a face of their own. They only borrow the bubble, the sweat, and, if they look at us, a very big mouth. */
  private mask(k: Thing): void { const f = this.face, yaw = k.actor?.yaw ?? 0, e = this.app.cam.cam.position, dx = e.x - k.x, dz = e.z - k.z, L = Math.hypot(dx, dz) || 1; f.mask = (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / L > 0.45 ? 2 : 1; f.x = this.see.x; f.y = this.see.y; f.z = this.see.z; f.s = this.see.s; }

  /** Stretch for the next prop only: a.size(1, 0.5).top(0, …). */
  size(x: number, y = 1, z = 1): this { this.props.size(x, y, z); return this; }

  // ───────────────────────────────────────── placing props. x, y, z and s in units of S; rz turns in the picture, ry around the upright, rx towards you
  /** Measured from the top of the thing. */
  top(i: number, x: number, y: number, z: number, s = 1, rz = 0, ry = 0, rx = 0): void { const S = this.S; this.props.put(i, this.tipX + x * S, this.H + y * S, this.tipZ + z * S, s * S, rz, ry, rx); }
  /** For what sits on the side of a head (ears, horns, a comb): x and y for top(), u = -1 its left edge, 0 the middle, 1 its right edge. */
  hx(u: number): number { const r = this.person ? this.thing.roof : undefined; return (u * (r ? r.r : this.W * 0.5)) / this.S; }
  hy(u: number): number { const r = this.person ? this.thing.roof : undefined; if (!r) return 0; const n = r.y.length - 1, q = Math.max(0, Math.min(n - 1e-3, ((u + 1) / 2) * n)), i = Math.floor(q); return Math.min(0, (r.y[i] + (r.y[i + 1] - r.y[i]) * (q - i) - this.H) / this.S); }
  /** From its foot, on the ground. */
  foot(i: number, x: number, y: number, z: number, s = 1, rz = 0, ry = 0, rx = 0): void { const S = this.S; this.props.put(i, x * S, y * S, z * S, s * S, rz, ry, rx); }
  /** From the middle of its body. */
  mid(i: number, x: number, y: number, z: number, s = 1, rz = 0, ry = 0, rx = 0): void { const S = this.S; this.props.put(i, x * S, this.H * 0.5 + y * S, z * S, s * S, rz, ry, rx); }
  /** On its face (or where it would be): for moustaches, glasses, noses. Use { p, front: true }. */
  on(i: number, x: number, y: number, s = 1, rz = 0, ry = 0, rx = 0, z = 0.05): void { const S = this.head, e = this.see, me = this.person; this.props.put(i, (me ? e.x : this.faceX) + x * S, this.eyes + y * S, (me ? e.z : 0) + z * S, s * S, rz, ry, rx); }
  /** On its side: d = -1 left, 1 right; x counts outwards from its edge, h = how high, 0..1. */
  side(i: number, d: number, x: number, h: number, s = 1, rz = 0, ry = 0, rx = 0, z = 0): void { const S = this.S; this.props.put(i, d * (this.W * 0.5 + x * S), this.H * h, z * S, s * S, rz, ry, rx); }
  /** Height of the eyes above the foot, and the size of the face. */
  get eyes(): number { return this.person ? this.see.y : this.faceY; }
  get head(): number { return this.person ? this.see.s : this.faceS; }
  private readonly see = { x: 0, y: 0, z: 0, s: 1 };
  /** World point: right, up, near in metres from the foot. */
  at(x: number, y: number, z: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] { const k = this.thing, r = this.app.cam.right; out[0] = k.x + r.x * x - r.z * z; out[1] = k.y + y; out[2] = k.z + r.z * x + r.x * z; return out; }
  /** The same point, but in front of everything that is drawn on the face: for signs on a card. */
  pulled(x: number, y: number, z: number): V3 { const p = this.at(x, y, z), e = this.app.cam.cam.position, d = Math.hypot(e.x - p[0], e.y - p[1], e.z - p[2]) || 1, k = (this.props.pull.value + 0.04) / d; p[0] += (e.x - p[0]) * k; p[1] += (e.y - p[1]) * k; p[2] += (e.z - p[2]) * k; return p; }
  /** World point above the head, in units of S. */
  above(y = 0, x = 0): V3 { return this.at(this.tipX + x * this.S, this.H + y * this.S, 0); }
  /** World point in front of the middle. */
  belly(y = 0.5, x = 0): V3 { return this.at(x * this.S, this.H * y, this.thing.front); }
  /** Point on the ground beside it. */
  ground(x = 0, z = 0): V3 { return this.at(x * this.S, 0.02, z * this.S); }
  /** The courier does something meanwhile, if she knows how. */
  hers(act: string): void { const p = this.ctx.player as unknown as { acts?: readonly string[]; play?: (n: string) => unknown }; if (p?.acts?.includes(act)) void p.play?.(act); }
  /** The fox does something meanwhile, if it is here. */
  foxes(act: string): void { for (const x of this.ctx.actors) if (x.name === 'fox' && x.visible) { const f = x as unknown as { acts?: readonly string[]; play?: (n: string) => unknown }; if (f.acts?.includes(act)) void f.play?.(act); } }
  /** A sign drifts off from above its head. */
  sign(char: string, x: number, y: number, o: FloatStyle = {}): void { const p = this.at(x * this.S, this.H + y * this.S, 0.1), k = Math.max(this.S, 0.62); this.m.signs.add(char, p[0], p[1], p[2], { ...o, color: o.color ?? this.m.ink(p), size: (o.size ?? 0.34) * k, up: (o.up ?? 0.5) * k, right: (o.right ?? 0) * k, sway: (o.sway ?? 0.05) * k }); }
}
const P: [number, number, number] = [0, 0, 0], E = new Vector3();
const NOBODY: Thing = { who: 'thing', actor: null, x: 0, y: 0, z: 0, h: 1, w: 1, block: -1, front: 0.3, paper: NaN, part: false };
