/**
 * What she holds: two mittens, the blank envelope, and the page. One page for the whole prologue, the same sheet as at the end of the game (a4s4.page.ts):
 * close by in her hands, small in the wide picture, and in the wind.
 *
 *   const hold = new Hold(ctx, [0, 0.56, 6.62], 36);   the plane of the close-up: its middle, and how steeply she looks down
 *   hold.close(true)                                    hands and envelope are there; everything follows `hold.at`, in metres on that plane (x right, y up, z towards us)
 *   hold.close(false); hold.pos / hold.rot              the page alone, free in the world
 */
import { Euler, Mesh, Object3D, Quaternion, Vector3 } from 'three';
import { CH_ALWAYS, Geo, curve, lerp, type V2, type V3 } from '../kit/geo';
import { worldMaterial } from '../core/materials';
import { INK, PIGMENT as P } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { gift } from './a4s4.gift';
import { KNIT, hand } from './a4s4.hands';
import { layoutLetter } from './a4s4.layout';
import { LetterPage } from './a4s4.page';
import { NO_SHADOW, envelopeMaterial, veilMaterial } from './prologue.paint';
import { NearSnow } from './prologue.wind';

export interface Place { x: number; y: number; z: number; /** turned in the picture, radians */ r: number; /** leaning towards us */ tilt: number; on: boolean }
const place = (o: Partial<Place> = {}): Place => ({ x: 0, y: 0, z: 0, r: 0, tilt: 0, on: true, ...o });

/** Metres: a page she can hold with two hands, an envelope it fits into when it is folded once. */
export const SHEET = { w: 0.30, h: 0.216 }, ENVELOPE = { w: 0.226, h: 0.160 };
const UP = new Vector3(0, 1, 0);
const S = 0.034; // one unit of the big hands of the last chapter, here

const mix = (a: string, b: string, k: number): V3 => { const n = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255), x = n(a), y = n(b); return [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k]; };

/** The envelope, its flap and the end of the scarf, in metres on the plane of the picture. The last but one picture of the game (a4s4.cover.ts) is made of the same three. */
export function coverParts(): { body: Geo; flap: Geo; tail: Geo } {
  // The envelope: a body with the seams of its folded sides, a pointed flap, and inside a lining the colour of what it smells of.
  const { w, h } = ENVELOPE, X = w / 2, Y = h / 2, e = new Geo(6), f = new Geo(7), white = '#fffaf0', lining = '#e9964a';
  e.group(() => {
    e.box(w, h, 0.004, { color: white, kind: 'paper', bevel: 0.0015, word: CH_ALWAYS, line: 'bold' }).move(0, -Y, 0);
    for (const s of [-1, 1]) e.tri([s * X * 0.99, -Y * 0.98, 0.0031], [s * X * 0.03, -0.004, 0.0032], [s * X * 0.99, Y * 0.98, 0.0031], { double: true, color: white, kind: 'paper', word: CH_ALWAYS, line: 'thin' });
    e.tri([-X * 0.97, -Y * 0.985, 0.0036], [X * 0.97, -Y * 0.985, 0.0036], [0, 0.006, 0.0040], { double: true, color: '#fdf6e8', kind: 'paper', word: CH_ALWAYS, line: 'thin' });
    // where the sides meet: two folds, drawn with a dry pen
    for (const s of [-1, 1]) { const a = [s * X * 0.975, -Y * 0.955] as const, b = [s * 0.004, 0.0035] as const, d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / d) * 0.00042, ny = ((b[0] - a[0]) / d) * 0.00042; e.quad([a[0] - nx, a[1] - ny, 0.0043], [b[0] - nx * 0.5, b[1] - ny * 0.5, 0.0043], [b[0] + nx * 0.5, b[1] + ny * 0.5, 0.0043], [a[0] + nx, a[1] + ny, 0.0043], { double: true, color: '#8d8076', kind: 'paper', word: CH_ALWAYS, line: 'thin', id: 0 }); }
    e.box(w * 0.965, 0.006, 0.0022, { color: lining, kind: 'paper', word: CH_ALWAYS, line: 'thin' }).move(0, Y - 0.0045, -0.0012);
  });
  // the flap hangs from the upper edge; its inside is lined
  f.group(() => {
    const n = 9, tip = (t: number): V3 => [(t * 2 - 1) * X * 0.985, -(1 - Math.min(1, Math.hypot(t * 2 - 1, 0.09))) * h * 0.62, 0]; // a point that has been rounded off
    f.sheet(n * 2, 1, (u, v) => { const p = tip(1 - u); return [p[0], p[1] * v, 0.0004]; }, { color: white, kind: 'paper', word: CH_ALWAYS, line: 'normal' });
    f.sheet(n * 2, 1, (u, v) => { const p = tip(u); return [p[0] * 0.965, p[1] * v * 0.95, -0.0004]; }, { color: lining, kind: 'paper', word: CH_ALWAYS, line: 'thin' });
  });
  // The end of her scarf, blown into the picture from below. The only red in it.
  const t = new Geo(10), path = curve([[0.075, -0.262, 0.05], [0.155, -0.212, 0.045], [0.235, -0.164, 0.03], [0.332, -0.139, 0.01]], 26), W = 0.048;
  t.group(() => {
    const at2 = (u: number): { p: V3; n: V2 } => { const f = u * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), a = path[i], b = path[i + 1], g = f - i, d = Math.hypot(b[0] - a[0], b[1] - a[1]); return { p: [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g, a[2] + (b[2] - a[2]) * g], n: [-(b[1] - a[1]) / d, (b[0] - a[0]) / d] }; };
    const band = (u0: number, u1: number, color: string) => t.sheet(Math.max(2, Math.round((u1 - u0) * 34)), 5, (u, v) => { const k = lerp(u0, u1, u), q = at2(k), w = (v - 0.5) * W * (0.86 + 0.18 * k); return [q.p[0] + q.n[0] * w, q.p[1] + q.n[1] * w, q.p[2] + 0.004 * Math.sin(v * Math.PI)]; }, { color, kind: 'cloth', word: CH_ALWAYS, double: true });
    t.sheet(10, 5, (u, v) => { const w = (v - 0.5) * W * 0.86, x = lerp(-0.03, 0.0755, u), y = lerp(-0.66, -0.2618, u) - 0.03 * Math.sin(u * Math.PI); return [x - w * 0.93, y + w * 0.36, 0.05 + 0.004 * Math.sin(v * Math.PI)]; }, { color: INK.scarf, kind: 'cloth', word: CH_ALWAYS, double: true });
    band(0, 0.86, INK.scarf); band(0.86, 0.925, INK.paper); band(0.925, 1, INK.scarf);
    for (let i = 0; i < 9; i++) { const q = at2(1), w = ((i + 0.5) / 9 - 0.5) * W * 1.02, x = q.p[0] + q.n[0] * w, y = q.p[1] + q.n[1] * w; t.tri([x + q.n[0] * 0.0026, y + q.n[1] * 0.0026, q.p[2]], [x - q.n[0] * 0.0026, y - q.n[1] * 0.0026, q.p[2]], [x + 0.017, y + 0.004 + 0.002 * Math.sin(i * 7), q.p[2]], { double: true, color: INK.scarf, kind: 'cloth', word: CH_ALWAYS }); }
  }, { oneId: true, line: 'bold' });
  return { body: e, flap: f, tail: t };
}

export class Hold {
  readonly page: LetterPage;
  readonly at = { left: place(), right: place(), env: place(), flap: place(), page: place({ on: false }) };
  /** The page in the world, when it is not in the close-up. */
  readonly pos = new Vector3(); readonly rot = new Euler(0, 0, 0, 'YXZ');
  /** How big the page is drawn: 1 = 30 cm wide. */
  size = 1;
  private readonly root = new Object3D();
  private readonly arms: Mesh[] = []; private readonly thumbs: Mesh[] = [];
  private readonly env: Mesh; private readonly flap: Mesh; private readonly tail: Mesh; private readonly flakes: NearSnow; private readonly back: Mesh;
  private readonly veilU = { uVeil: { value: 1 }, uWarm: { value: 1 } };
  private readonly q = new Quaternion(); private readonly e = new Euler(0, 0, 0, 'ZYX'); private readonly o = new Object3D(); private readonly k: number;
  private near = false; private clock = 0;

  constructor(private readonly ctx: SceneCtx, at: V3, pitch: number) {
    const night = (c: string, k: number) => mix(c, INK.sumi, k), coat = night(P.indigo, 0.30), wool = mix(P.azurite, P.mist, 0.22), trim = mix(P.azurite, P.mist, 0.50);
    this.root.position.set(...at); this.root.rotation.x = (-pitch * Math.PI) / 180; this.root.updateMatrix();
    const knit = ctx.own(worldMaterial({ uniforms: { uKnit: { value: [30, 6.2] }, uBand: { value: [0.62, 0.62, 9, 1] }, uBandC: { value: mix(P.azurite, P.mist, 0.72) }, uInner: { value: [0, 0, 0, 0] } }, head: 'uniform vec2 uKnit; uniform vec4 uBand; uniform vec3 uBandC; uniform vec4 uInner;', surface: 'float t0_ = 0.;' + KNIT, frag: 'tone = 1. - (1. - tone) * (1. - t0_ * .16);' + NO_SHADOW }));
    for (const s of [-1, 1] as const) {
      const h = hand(s, coat, wool, trim);
      // sleeves that go on below the picture: in a tall window one sees that far
      h.arm.tube(curve([[3.3 * s, -13.5, 4.4], [2.7 * s, -9.6, 2.9], [1.62 * s, -5.6, 1.18], [1.45 * s, -5.0, 0.94]], 12), (k) => lerp(1.7, 1.27, k), { sides: 22, color: coat, kind: 'cloth', word: CH_ALWAYS, caps: false });
       this.arms.push(ctx.prop(h.arm, { material: knit, shadow: false })); this.thumbs.push(ctx.prop(h.thumb, { material: knit, shadow: false })); }
    for (const m of [...this.arms, ...this.thumbs]) m.scale.setScalar(S);
    const { body: e, flap: f, tail: t } = coverParts();
    const paper = ctx.own(envelopeMaterial());
    this.env = ctx.prop(e, { shadow: false, material: paper }); this.flap = ctx.prop(f, { shadow: false, material: paper });
    const cloth = ctx.own(worldMaterial({ double: true, frag: NO_SHADOW + 'C *= 1.25;', vert: '{ float k = smoothstep(.10, .36, position.x), s = uTime * 2.1; vec3 up = normalize(vec3(0., .81, -.59)); wp += up * k * (.0095 * sin(position.x * 21. - s) + .0045 * sin(position.x * 37. - s * 1.7 + 1.)) + vec3(0., .59, .81) * k * .012 * sin(position.x * 17. - s * .9 + 2.); }' }));
    this.tail = ctx.prop(t, { shadow: false, material: cloth });
    this.tail.position.copy(this.root.position); this.tail.quaternion.setFromEuler(this.root.rotation);
    // The painted night: upright behind her hands, and from where it would go into the snow on it lies on the ground towards us, so that the crane sees no edge of it.
    const b = new Geo(11), sn = Math.sin((pitch * Math.PI) / 180), cs = Math.cos((pitch * Math.PI) / 180), low = -(at[1] - 0.26 * sn - 0.06) / cs;
    b.sheet(1, 36, (u, v) => { const x = (u - 0.5) * 2.8, y = (v - 0.5) * 3.6; return y >= low ? [x, y, 0] : [x, low - (low - y) * sn, (low - y) * cs]; }, { kind: 'sky', id: 0, word: CH_ALWAYS });
    for (let i = 0; i < b.nv; i++) { const v = Math.floor(i / 2) / 36; b.uvs[i * 2] = b.pos[i * 3]; b.uvs[i * 2 + 1] = (v - 0.5) * 3.6; }
    this.back = ctx.prop(b, { shadow: false, material: ctx.own(veilMaterial(this.veilU)) });
    this.back.position.set(0, 0, -0.26).applyQuaternion(this.root.quaternion).add(this.root.position); this.back.quaternion.copy(this.root.quaternion);
    this.flakes = new NearSnow(ctx, 150, { mid: [at[0] + 0.05, at[1] + 0.17, at[2] + 0.20], box: [0.95, 0.62, 0.62], lens: [0.0021, 0.10, 0.26], speed: [0.030, -0.105, 0.012] });
    this.page = new LetterPage(ctx, { layout: layoutLetter(gift()), scale: 0.01 }); this.page.open = 0; this.page.width = SHEET.w; this.k = this.page.at.scale.x;
    this.page.sky(0.98, 1.02, 1.12);
    this.mine = { world: [...this.arms, ...this.thumbs, this.env, this.flap, this.tail, this.back, this.page.paper], fx: [this.flakes.mesh], letters: [this.page.lettering] };
    this.reset(); this.close(false); this.page.visible = false;
    ctx.onUpdate((dt) => this.update(dt));
  }
  /** Envelope in both hands, flap closed, page inside. */
  reset(): void {
    const { at } = this, X = ENVELOPE.w / 2;
    Object.assign(at.left, place({ x: -X, y: -0.012 })); Object.assign(at.right, place({ x: X, y: -0.012 })); Object.assign(at.env, place()); Object.assign(at.flap, place()); Object.assign(at.page, place({ on: false })); this.scarf(0);
    this.stiff(0); this.page.book = 0; this.page.flag = 0; this.page.flutter(0); this.page.wrap(0); this.size = 1;
  }
  /** 0 = it bows between her hands and breathes, 1 = pressed flat, in the envelope: nothing written is to be seen from outside. */
  stiff(k: number): void { const p = this.page; p.belly = 0.8 * (1 - k); p.curl = 0.5 * (1 - k); p.breath = 0.05 * (1 - k); p.inkAmount = 1 - k; }
  /** The painted night behind her hands: 1 there, 0 dissolved. */
  veil(k: number): void { this.veilU.uVeil.value = k; this.back.visible = this.near && k > 0.01; this.alone(); }
  /** While the painted night covers the whole picture nothing of the street has to be drawn. (Below .995 it dissolves, see veilMaterial.) */
  private alone(): void { this.ctx.only = this.near && this.veilU.uVeil.value >= 0.995 ? this.mine : null; }
  private readonly mine: NonNullable<SceneCtx['only']>;
  /** The end of the scarf: 0 in the picture, 1 blown out of it, down and to the left. */
  scarf(k: number): void { this.tail.position.set(-0.34 * k, -0.16 * k, 0).applyQuaternion(this.root.quaternion).add(this.root.position); this.tail.visible = this.near && k < 0.99; }
  /** How warm the lantern is in the corner. */
  set warm(k: number) { this.veilU.uWarm.value = k; }
  close(on: boolean): void { this.near = on; this.alone(); this.tail.visible = this.flakes.mesh.visible = on; this.back.visible = on && this.veilU.uVeil.value > 0.01; if (!on) for (const m of [...this.arms, ...this.thumbs, this.env, this.flap]) m.visible = false; }
  get isClose(): boolean { return this.near; }
  /** The empty envelope by itself, anywhere in the world: for the moment it goes into her bag. null = away. */
  loose(at: V3 | null, yaw = 0, roll = 0, size = 1): void { const e = this.env; e.visible = !!at; if (!at) { e.scale.setScalar(1); return; } e.position.set(...at); this.e.set(0, 0, roll); e.quaternion.setFromEuler(this.e).premultiply(this.q.setFromAxisAngle(UP, yaw)); e.scale.setScalar(size); }

  /** o goes to a place on the plane; `br` = her breath, `tilt` = leaning towards us, x y z = a point of its own that sits there. */
  private set(o: Object3D, a: Place, br: number, tilt = a.tilt, x = 0, y = 0, z = 0): void {
    this.e.set(tilt, 0, a.r); this.q.setFromEuler(this.e);
    o.position.set(x, y, z).applyQuaternion(this.q); o.position.x += a.x; o.position.y += a.y + br; o.position.z += a.z;
    o.position.applyQuaternion(this.root.quaternion).add(this.root.position); o.quaternion.copy(this.root.quaternion).multiply(this.q);
  }
  /** A part of a hand, in the axes of its wrist (this.o). */
  private limb(m: Mesh, x: number, y: number, z: number, rx: number, rz: number): void {
    m.position.set(x * S, y * S, z * S).applyQuaternion(this.o.quaternion).add(this.o.position).applyQuaternion(this.root.quaternion).add(this.root.position);
    this.e.set(rx, 0, rz); m.quaternion.setFromEuler(this.e).premultiply(this.o.quaternion).premultiply(this.root.quaternion);
  }
  update(dt: number): void {
    const { at, page } = this; this.clock += dt;
    if (!this.near) { page.at.position.copy(this.pos); page.at.quaternion.setFromEuler(this.rot); page.at.scale.setScalar(this.k * this.size); return; }
    this.flakes.update(dt); const br = 0.0009 * Math.sin(this.clock * 1.1);
    for (let i = 0; i < 2; i++) {
      const a = i ? at.right : at.left, s = i ? 1 : -1, arm = this.arms[i], th = this.thumbs[i], bob = br + 0.0005 * Math.sin(this.clock * 1.7 + i * 2);
      arm.visible = th.visible = a.on; if (!a.on) continue;
      this.o.position.set(a.x + s * 0.10 * S, a.y - 0.9 * S + bob, a.z); this.e.set(-0.04, 0, s * 0.05 + a.r); this.o.quaternion.setFromEuler(this.e);
      this.limb(arm, 0, 0, 0, 0, 0); this.limb(th, s * (-0.10 + 0.30 * a.tilt), 0.42 - 0.35 * a.tilt, 0.40 + 0.30 * a.tilt, -0.16 + 0.35 * a.tilt, s * (0.10 - 0.95 * a.tilt));
    }
    this.env.visible = at.env.on; if (at.env.on) this.set(this.env, at.env, br);
    this.flap.visible = at.flap.on;
    if (at.flap.on) { const k = Math.min(1, -at.flap.tilt / 3); this.set(this.flap, at.env, br, 0, 0, ENVELOPE.h / 2 - 0.0006, 0.0046 - 0.0078 * k); this.e.set(at.flap.tilt, 0, 0); this.flap.quaternion.multiply(this.q.setFromEuler(this.e)); }
    page.visible = at.page.on; if (!at.page.on) return;
    this.set(page.at, at.page, br); page.at.scale.setScalar(this.k * this.size);
  }
}
