/**
 * I-4, things: the kite and its string, the washtub, the plough, the bucket, the band round her head, and what stands about in the valley
 * (height post, scarecrow, bath house, racks with rice, a persimmon tree).
 */
import { DoubleSide, Euler, Quaternion, Vector3, type Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { INK, PALETTE, PIGMENT } from '../core/look-palette';
import { ink } from '../ink/app';
import { bathHouse, heightPost, lookingStone, plough, scarecrow, tub, type Built } from '../kit/arch';
import { CH_ALWAYS, Geo, TAU, circle, curve, lerp, mix, rng, type V2, type V3 } from '../kit/geo';
import { Nature } from '../kit/nature';
import type { Stage } from '../kit/stage';
import type { Words } from './a1s4.land';
import { AT, Y } from './a1s4.plan';

const P = PALETTE.terraces, BAMBOO = '#c2a55a', e = new Euler(0, 0, 0, 'YXZ'), q = new Quaternion(), v = new Vector3();
type Q4 = [number, number, number, number];

/** A string between two things that move: it sags, and it is drawn by the graphics card. */
export class Cord {
  readonly mesh: Mesh;
  readonly a: { value: Vector3 }; readonly b: { value: Vector3 };
  private readonly k: { value: Float32Array };
  constructor(ctx: SceneCtx, o: { r?: number; sag?: number; color?: string; word?: number } = {}) {
    const g = new Geo(3), n = 28; this.a = { value: new Vector3() }; this.b = { value: new Vector3(1, 0, 0) }; this.k = { value: new Float32Array([o.r ?? 0.02, o.sag ?? 0.1, 1, 0]) };
    g.sheet(n, 4, (u, w) => [u, Math.cos(w * TAU), Math.sin(w * TAU)], { closedV: true, color: o.color ?? '#6b5a48', kind: 'cloth', word: o.word ?? CH_ALWAYS, line: 'thin' } as never);
    this.mesh = ctx.prop(g, { shadow: false, material: ctx.own(worldMaterial({ head: 'uniform vec3 uA, uB; uniform vec4 uCord;', uniforms: { uA: this.a, uB: this.b, uCord: this.k }, vert: `{ float t = position.x * uCord.z; vec3 d = uB - uA; float L = length(d); vec3 c = mix(uA, uB, t); c.y -= uCord.y * L * 4. * t * (1. - t) * (1. + .12 * sin(uTime * 2.1 + t * 4.)); vec3 x = normalize(cross(d, vec3(0., 1., .02))), y = normalize(cross(x, d)); wp = c + (x * position.y + y * position.z) * uCord.x; n = normalize(x * position.y + y * position.z); }` })) });
    this.mesh.frustumCulled = false;
  }
  set sag(s: number) { this.k.value[1] = s; }
  /** 0 = wound up, 1 = whole. */
  set length(s: number) { this.k.value[2] = s; }
}

/** A square kite with 男 painted on it. It hangs in the wind at the end of the child's string. */
export class Kite {
  readonly mesh: Mesh; readonly string: Cord;
  private readonly sign: ReturnType<typeof ink.signs>;
  /** Where it wants to be, and where it is. */
  readonly home = new Vector3(-6.6, 8.5, -9.4); readonly pos = new Vector3(-6.6, 8.5, -9.4);
  yaw = 0.06; private t = 1.7; private vx = 0; private vy = 0; private dip = 0; private dipV = 0;
  /** Its paper cannot be seen while she looks through it. */
  hidden = false;
  static readonly W = 2.5; static readonly H = 3.05;
  constructor(ctx: SceneCtx, w: Words) {
    const g = ctx.geo(31), W = Kite.W, H = Kite.H, paper = '#f6ecd2';
    g.group(() => {
      g.sheet(6, 6, (a, b) => [(a - 0.5) * W, (b - 0.5) * H, 0.16 * Math.sin(a * Math.PI) - 0.02], { double: true, kind: 'paper', color: paper, word: CH_ALWAYS, line: 'bold' });
      for (const [a, b] of [[[-W / 2, H / 2], [W / 2, H / 2]], [[-W / 2, -H / 2], [W / 2, -H / 2]], [[-W / 2, -H / 2], [-W / 2, H / 2]], [[W / 2, -H / 2], [W / 2, H / 2]]] as [V2, V2][]) g.rod([a[0], a[1], 0.0], [b[0], b[1], 0.0], 0.035, { sides: 5, color: BAMBOO, kind: 'wood', word: w.man, line: 'normal' });
      // a red sun behind the sign would be pretty, but red belongs to her scarf: a band of indigo along the top and the foot instead
      for (const s of [-1, 1]) g.sheet(6, 1, (a, b) => [(a - 0.5) * W * 0.99, s * H * (0.5 - 0.075 * b), 0.17 * Math.sin(a * Math.PI) - 0.005], { double: true, kind: 'cloth', color: PIGMENT.azurite, word: w.man, line: 'thin' });
      // two long tails
      for (const s of [-1, 1]) g.sheet(1, 14, (a, b) => [s * W * 0.36 + (a - 0.5) * 0.16 + 0.10 * Math.sin(b * 7 + s), -H / 2 - b * 3.0, 0.12 * Math.sin(b * 9 + s * 2)], { double: true, kind: 'cloth', color: paper, word: CH_ALWAYS, line: 'thin' }).swayUp(0).tint(() => undefined);
    });
    this.mesh = ctx.prop(g, { shadow: 'live' });
    this.sign = ink.signs(ctx, 1); this.sign.add('男', { position: [0, -90, 0], size: 2.0, color: [0.07, 0.065, 0.08], style: 'ink' });
    this.string = new Cord(ctx, { r: 0.022, sag: 0.05, color: '#6a5b50' });
  }
  /** It does not like to be reached for. */
  dodge(): void { this.vx += 3.2 * (Math.sin(this.t * 7) > 0 ? 1 : -1); this.vy += 1.6; }
  /** The wind disagrees: it dips once. */
  nod(): void { this.dipV -= 5; }
  private readonly at: [number, number, number] = [0, 0, 0]; private readonly rot: Q4 = [0, 0, 0, 1];
  update(dt: number, hand: Vector3, wind: number): void {
    this.t += dt; const t = this.t, h = this.home, p = this.pos;
    if (dt > 0) { this.dipV += (-this.dip * 26 - this.dipV * 3.4) * dt; this.dip += this.dipV * dt; const gx = h.x + 0.55 * Math.sin(t * 0.63) + 0.25 * Math.sin(t * 1.71), gy = h.y + 0.30 * Math.sin(t * 0.89 + 1) + this.dip * 0.8; this.vx += ((gx - p.x) * 7 - this.vx * 3) * dt; this.vy += ((gy - p.y) * 7 - this.vy * 3) * dt; p.x += this.vx * dt; p.y += this.vy * dt; p.z += (h.z - p.z) * Math.min(1, dt * 3); }
    const roll = -0.10 * Math.sin(t * 0.63 + 0.5) - this.vx * 0.07, pitch = 0.30 + 0.06 * Math.sin(t * 1.3) * (0.5 + wind);
    e.set(pitch, this.yaw, roll); q.setFromEuler(e); this.mesh.position.copy(p); this.mesh.quaternion.copy(q); this.mesh.visible = !this.hidden;
    v.set(0, 0.02, 0.20).applyQuaternion(q).add(p); this.at[0] = v.x; this.at[1] = this.hidden ? -90 : v.y; this.at[2] = v.z; this.rot[0] = q.x; this.rot[1] = q.y; this.rot[2] = q.z; this.rot[3] = q.w; this.sign.place(0, this.at, this.rot, 2.0);
    v.set(0, 0.1, 0.12).applyQuaternion(q).add(p); this.string.b.value.copy(v); this.string.a.value.copy(hand); this.string.mesh.visible = !this.hidden;
  }
}

/** Everything that stands about. Faces and places are in the world already. */
export interface Things { post: Built; scarecrow: Built; bath: Built; tub: Mesh; plough: Mesh; bucket: Mesh; looks: { father: Built; mother: Built; child: Built; secret: Built } }

export async function buildThings(ctx: SceneCtx, w: Words, st: Stage): Promise<Things> {
  const pal = 'terraces';
  void pal;
  const post = st.put(heightPost, { notches: [0.46, 0.62, 0.79, 0.95, 1.55, 1.80], height: 2.35, line: 'normal' }, [AT.post[0], AT.post[2]], 0.12);
  const crow = st.put(scarecrow, { height: 2.35, cloth: PIGMENT.gentian }, [AT.scarecrow[0], AT.scarecrow[2]], 0.1);
  const bath = st.put(bathHouse, { width: 3.5 }, [AT.bath[0], AT.bath[2]], -0.24);
  await ctx.breathe();
  const stone = (p: V3, mossy = false, r = 0.52): Built => st.put(lookingStone, { r, mossy, line: 'use' }, [p[0], p[1], p[2]], 0, { into: 'use', block: false });
  const looks = { child: stone(AT.lookChild), father: stone(AT.lookFather), mother: stone(AT.lookMother), secret: stone(AT.secret, true) };
  const t = ctx.geo(41); tub(t, { r: 0.74, h: 0.52, line: 'use' }); const tm = ctx.prop(t); tm.position.set(...AT.tub);
  const p = ctx.geo(42); plough(p, { line: 'use' }); const pm = ctx.prop(p); pm.position.set(...AT.plough); pm.rotation.y = 1.5;
  const b = ctx.geo(43), B = mix(P.built, PIGMENT.persimmon, 0.45);
  b.group(() => { b.lathe([[0, 0.01], [0.13, 0], [0.165, 0.26], [0.145, 0.26], [0.12, 0.04], [0, 0.04]], { sides: 12, crease: 30, color: B, kind: 'wood', word: CH_ALWAYS }); for (const y of [0.07, 0.19]) b.tube(circle(0.137 + y * 0.115, 14).map(([x, z]): V3 => [x, y, z]), 0.012, { closed: true, sides: 4, color: '#7c5236', kind: 'wood', word: CH_ALWAYS, line: 'thin' }); b.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.155, 0.25 + Math.sin(a) * 0.15, 0]; }), 0.011, { sides: 4, color: '#7c5236', kind: 'wood', word: CH_ALWAYS, line: 'thin' }); });
  const bm = ctx.prop(b); bm.position.set(...AT.bucket);
  void INK; void DoubleSide; void lerp; void curve; void rng; void Y;
  return { post, scarecrow: crow, bath, tub: tm, plough: pm, bucket: bm, looks };
}

/** Racks with sheaves of rice hung up to dry: straw-coloured roofs on every terrace. */
export function racks(ctx: SceneCtx, w: Words, at: readonly { at: V3; yaw: number; n: number }[]): void {
  const g = ctx.geo(44), r = rng(9);
  for (const k of at) {
    const L = k.n * 0.42;
    g.group(() => {
      for (const s of [-1, 0, 1]) for (const d of [-1, 1]) g.rod([s * L / 2, -0.1, d * 0.34], [s * L / 2, 1.18, -d * 0.03], 0.03, { sides: 5, color: PIGMENT.woodDeep, kind: 'wood', word: 0, line: 'thin' });
      g.rod([-L / 2 - 0.2, 1.08, 0], [L / 2 + 0.2, 1.08, 0], 0.035, { sides: 5, color: BAMBOO, kind: 'wood', word: 0, line: 'thin' });
      const id = g.newId();
      for (let i = 0; i < k.n; i++) { const x = (i + 0.5 - k.n / 2) * 0.42 + r.bell() * 0.03, h = r.range(0.62, 0.74); for (const d of [-1, 1]) g.sheet(4, 2, (a, b) => [x + (a - 0.5) * lerp(0.20, 0.44, b), 1.14 - h * b, d * (0.05 + 0.20 * b) + 0.05 * Math.sin(a * Math.PI) * d], { double: true, kind: 'straw', color: mix(P.built, '#f0cf7c', 0.5 * r()), word: w.field, line: 'thin', id }).shade(0.75, 1); }
    }).rotY(k.yaw).move(k.at[0], k.at[1], k.at[2]);
  }
  ctx.add(g);
}

/** The persimmon tree at the edge of the picture. */
export function persimmon(ctx: SceneCtx, at: V3, o: { h: number; yaw?: number; seed?: number }): void { const n = new Nature(ctx, { season: 'autumn', seed: 4 }); n.persimmon(at, { h: o.h, yaw: o.yaw ?? 0, seed: o.seed ?? 3, fruit: 1.2 }); n.done(); }
