/**
 * I-4, things: the kite and its string, the washtub, the plough, the bucket, the band round her head, and what stands about in the valley
 * (height post, scarecrow, bath house, racks with rice, a persimmon tree).
 */
import { Euler, Mesh, Quaternion, Vector3, type RawShaderMaterial } from 'three';
import type { SceneCtx } from '../core/scene';
import { JOINTS_MAX, worldMaterial } from '../core/materials';
import type { Courier } from '../chars';
import { INK, PALETTE, PIGMENT } from '../core/look-palette';
import { ink } from '../ink/app';
import { bathHouse, heightPost, lookingStone, plough, scarecrow, tub, type Built } from '../kit/arch';
import { CH_ALWAYS, Geo, TAU, circle, lerp, mix, rng, type V2, type V3 } from '../kit/geo';
import type { Stage } from '../kit/stage';
import type { Words } from './a1s4.land';
import { AT, CROSS, HER, POND, Y, rim } from './a1s4.plan';
import { Water } from './a1s4.water';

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
  readonly home = new Vector3(-6.6, 9.9, -9.4); readonly pos = new Vector3(-6.6, 9.9, -9.4);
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
    // paper against the light: it glows, whichever side one sees
    this.mesh = ctx.prop(g, { shadow: 'live', material: ctx.own(worldMaterial({ double: true, frag: 'shadeOf = .07; if (kind == 4) C = mix(C, vec3(1., .92, .72), .30);' })) });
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
    v.set(0, -Kite.H * 0.40, 0.14).applyQuaternion(q).add(p); this.string.b.value.copy(v); this.string.a.value.copy(hand); this.string.mesh.visible = !this.hidden;
  }
}

/** Everything that stands about. Faces and places are in the world already. */
export interface Things {
  post: Built; scarecrow: Built; bath: Built; tub: Mesh; plough: Mesh; bucket: Mesh; looks: { father: Built; mother: Built; child: Built; secret: Built };
  /** Fronts of the corner stones: 田. */ corners: V3[];
  /** The one warm stone in the wall: 力. */ carved: { at: V3; yaw: number };
}

/** The stone next to his ear. It has wanted to leave for a long time. */
export class Plug {
  readonly mesh: Mesh; private readonly hot: Mesh; private readonly cold: Mesh['geometry']; private readonly rest: V3; private readonly out: V2; private shiver = 0; private t = 0;
  /** It is no longer in the wall. */
  gone = false;
  constructor(readonly ctx: SceneCtx, w: Words) {
    const H = Water.HOLE, a = ((HER.deg - 9.5) * Math.PI) / 180; this.out = [Math.cos(a), Math.sin(a)]; this.rest = [H[0] + this.out[0] * 0.12, H[1], H[2] + this.out[1] * 0.12]; // (far enough out that it is a round stone in a hole, and not a black hook beside the orange one)
    // (only when the water has pushed it half out is it golden and something for the hand: until then it is a stone of the wall like the others, and it was clicked instead of the warm one beside it)
    const stone = (line: 'normal' | 'use') => { const g = ctx.geo(71); g.ico(0.185, 2, { kind: 'stone', color: line === 'use' ? '#f0b429' : '#a89d88', word: line === 'use' ? CH_ALWAYS : w.strength, line }).noise(0.03, 4, 2).scale(1.05, 0.92, 0.72); return g; };
    this.mesh = ctx.prop(stone('normal')); this.hot = ctx.prop(stone('use')); this.hot.visible = false; this.cold = this.mesh.geometry; this.mesh.rotation.y = -a + Math.PI / 2; this.mesh.position.set(...this.rest);
  }
  /** Something moved behind it. */
  shake(): void { this.shiver = 1; }
  /** The water behind it has pushed it half out of its hole: 0 = it sits, 1 = it hangs by a hair. */
  loose(k: number): void { if (this.gone) return; this.pushed = k; if (k > 0) this.mesh.geometry = this.hot.geometry; this.mesh.scale.setScalar(1 + 0.45 * k); this.rests(0); } private pushed = 0;
  private rests(s: number): void { const p = this.mesh.position, d = 0.10 * this.pushed + 0.05 * s * (1 + Math.sin(this.t * 40)); p.set(this.rest[0] + this.out[0] * d, this.rest[1] - 0.02 * this.pushed + 0.012 * s * Math.sin(this.t * 31), this.rest[2] + this.out[1] * d); }
  /** It flies in a bow, turning, and lands in the mud with a thump. */
  async fly(to: V3, seconds: number): Promise<void> { this.gone = true; this.mesh.geometry = this.cold; this.mesh.scale.setScalar(1); const m = this.mesh, [x, y, z] = this.rest; await this.ctx.tween(seconds, (k) => { m.position.set(lerp(x, to[0], k), lerp(y, to[1], k) + 3.4 * k * (1 - k) * 1.6, lerp(z, to[2], k)); m.rotation.x = k * 9; m.rotation.z = k * 5; }, (t) => t); }
  lie(at: V3): void { this.gone = true; this.mesh.geometry = this.cold; this.mesh.scale.setScalar(1); this.mesh.position.set(...at); }
  update(dt: number): void { if (this.gone || this.shiver <= 0) return; this.shiver = Math.max(0, this.shiver - dt * 0.8); this.t += dt; this.rests(this.shiver * this.shiver); }
}

/** 力, worn: the end of the scarf round her head, a knot over one ear, two short ends that fly. */
export class Band {
  readonly mesh: Mesh;
  constructor(ctx: SceneCtx, readonly her: Courier) {
    const g = ctx.geo(72), j = (her.body.rig.id as Record<string, number>).head, red = INK.scarf;
    g.paint({ color: red, kind: 'cloth', word: CH_ALWAYS, joint: j, line: 'normal' });
    g.tube(Array.from({ length: 22 }, (_, i): V3 => { const a = (i / 22) * TAU; return [Math.sin(a) * 0.170, 0.866 + 0.012 * Math.cos(a), Math.cos(a) * 0.164 - 0.004]; }), 0.019, { closed: true, sides: 6 });
    const k: V3 = [0.120, 0.880, 0.120]; g.sphere(0.034, { seg: 8 }).scale(1.15, 0.95, 0.9).move(...k);
    for (const [dx, dy] of [[0.125, 0.115], [0.165, 0.020]] as const) g.sheet(1, 4, (u, v) => { const q = v * v * 0.03; return [k[0] + dx * v + (u - 0.5) * -0.020 * dy / 0.085, k[1] + dy * v - q + (u - 0.5) * 0.050 * (0.6 + 0.6 * v), k[2] + 0.02 + 0.015 * Math.sin(v * 4)]; }, { double: true });
    const uJ = (her.body.mesh.material as RawShaderMaterial).uniforms.uJ;
    this.mesh = new Mesh(g.bake(), ctx.own(worldMaterial({ defines: { PUPPET: 1, JOINTS: JOINTS_MAX }, double: true, uniforms: { uJ: uJ as { value: Float32Array } } })));
    this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; this.mesh.visible = false; ctx.scene.add(this.mesh);
  }
  /** The hat goes on her back meanwhile. (Every new place dresses her again by itself.) */
  wear(on: boolean): void { if (on === this.mesh.visible) return; this.mesh.visible = on; this.her.wearing(on ? 'back' : 'hat'); this.her.chosen = on; }
}

/** Whose ring is it? The end of her own scarf is knotted to it. (Petra took it for the field's and poured water into it for three minutes.) Its middle is where the ring is. */
export function tie(ctx: SceneCtx, r: number): Mesh {
  const g = ctx.geo(74), a = 3.86, k: V3 = [Math.cos(a) * r, Math.sin(a) * r, 0.02]; g.paint({ color: INK.scarf, kind: 'cloth', word: CH_ALWAYS, line: 'normal' });
  // from her neck to the rim, a few turns round it, a knot, and two ends that hang down
  g.sheet(1, 7, (u, v) => { const x = lerp(-0.42, k[0], v), y = lerp(-0.43, k[1], v) - 0.10 * Math.sin(v * Math.PI), w = lerp(0.055, 0.035, v); return [x + (u - 0.5) * w * 0.8, y + (u - 0.5) * w * 1.6, lerp(-0.10, 0.02, v)]; }, { double: true });
  g.tube(Array.from({ length: 9 }, (_, i): V3 => { const q = a - 0.36 + (i / 8) * 0.72; return [Math.cos(q) * r, Math.sin(q) * r, 0]; }), r * 0.17, { sides: 7 });
  g.sphere(0.040, { seg: 8 }).scale(1.1, 0.95, 0.9).move(k[0], k[1], 0.045);
  for (const [dx, dy] of [[-0.10, -0.20], [0.035, -0.24]] as const) g.sheet(1, 4, (u, v) => [k[0] + dx * v + (u - 0.5) * 0.05 * (0.7 + 0.5 * v), k[1] + dy * v, 0.05 + 0.014 * Math.sin(v * 4 + dx * 9)], { double: true });
  const m = ctx.prop(g, { shadow: false }); m.visible = false; return m;
}

/** One straw boot. It has decided to stay in the field. Later it floats, and that suits it. */
export function strawBoot(ctx: SceneCtx, w: Words): Mesh {
  const g = ctx.geo(73); g.group(() => {
    g.cyl(0.128, 0.140, 0.25, { sides: 10, caps: false }).move(0, 0.05, 0); g.sphere(1, { seg: 10 }).scale(0.138, 0.098, 0.225).warp((p) => { if (p[1] < -0.055) p[1] = -0.055; }).move(0, 0.056, 0.075);
    g.tube(circle(0.146, 12).map(([x, z]): V3 => [x, 0.295, z]), 0.020, { closed: true, sides: 5 }); g.extrude(circle(0.115, 10), 0.01, { color: '#4a3a2c' }).move(0, 0.262, 0);
  }, { color: PIGMENT.straw, kind: 'straw', word: w.field, line: 'normal' });
  const m = ctx.prop(g); m.position.set(CROSS[0] + 0.62, Y.mud - 0.02, CROSS[1] + 0.75); m.rotation.set(-0.34, 0.7, 0.16); m.visible = false; return m;
}

export async function buildThings(ctx: SceneCtx, w: Words, st: Stage): Promise<Things> {
  const pal = 'terraces';
  void pal;
  const post = st.put(heightPost, { notches: [0.46, 0.62, 0.79, 0.95, 1.55, 1.80], height: 2.35, line: 'normal' }, [AT.post[0], AT.post[2]], 0.12);
  const crow = st.put(scarecrow, { height: 2.35, cloth: PIGMENT.gentian }, [AT.scarecrow[0], AT.scarecrow[2]], 0.1);
  const bath = st.put(bathHouse, { width: 3.5 }, [AT.bath[0], AT.bath[2]], -0.24);
  await ctx.breathe();
  const stone = (p: V3, mossy = false, r = 0.52): Built => st.put(lookingStone, { r, mossy, line: 'use' }, [p[0], p[1], p[2]], 0, { into: 'use', block: false });
  const looks = { child: stone(AT.lookChild), father: stone(AT.lookFather), mother: stone(AT.lookMother), secret: stone(AT.secret, true) };
  const t = ctx.geo(41); tub(t, { r: 0.74, h: 0.52, line: 'use', word: w.woman }); const tm = ctx.prop(t); tm.position.set(...AT.tub);
  const p = ctx.geo(42); plough(p, { line: 'use' }); const pm = ctx.prop(p); pm.position.set(...AT.plough); pm.rotation.y = 1.5;
  const b = ctx.geo(43), B = mix(P.built, PIGMENT.persimmon, 0.45);
  b.group(() => { b.lathe([[0, 0.01], [0.13, 0], [0.165, 0.26], [0.145, 0.26], [0.12, 0.04], [0, 0.04]], { sides: 12, crease: 30, color: B, kind: 'wood', word: CH_ALWAYS }); for (const y of [0.07, 0.19]) b.tube(circle(0.137 + y * 0.115, 14).map(([x, z]): V3 => [x, y, z]), 0.012, { closed: true, sides: 4, color: '#7c5236', kind: 'wood', word: CH_ALWAYS, line: 'thin' }); b.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.155, 0.25 + Math.sin(a) * 0.15, 0]; }), 0.011, { sides: 4, color: '#7c5236', kind: 'wood', word: CH_ALWAYS, line: 'thin' }); });
  const bm = ctx.prop(b, { shadow: 'live' }); bm.position.set(...AT.bucket); // (the child never leaves it alone)
  // ── the two curtains of the bath house, dark enough to write on before they have a colour
  for (const [k, c] of [['left', '#1f3766'], ['right', '#6e2440']] as const) { const f = bath.faces[k], n = f.normal, sx = n[2], sz = -n[0]; st.geo('built').sheet(4, 3, (a, b) => { const q = (a - 0.5) * 0.86, w = 0.030 + 0.022 * Math.sin(a * 6.5) * (1 - b); return [f.at[0] + sx * q + n[0] * w, f.at[1] + (b - 0.5) * 0.56, f.at[2] + sz * q + n[2] * w]; }, { double: true, kind: 'matte', color: c, line: 'thin' }); }
  // ── four small stones at the corners of his field, and one in the wall beside her. She has her back against that one: it kept its colour
  const u = st.geo('built'), corners: V3[] = [[-6.05, 0, -0.25], [6.75, 0, -0.95]].map(([x, z]) => {
    u.box(0.44, 0.62, 0.30, { kind: 'stone', color: '#cfc7b4', word: w.field, bevel: 0.05 }).noise(0.012, 5, x).move(x, -0.06, z); return [x, 0.34, z + 0.165] as V3; });
  const a = (131 * Math.PI) / 180, ka = -a + Math.PI / 2, kp = rim(131, POND.r + 0.20), carved: V3 = [kp[0] + Math.cos(a) * 0.125, Y.ledge + 1.46, kp[1] + Math.sin(a) * 0.125];
  u.box(0.92, 0.80, 0.20, { kind: 'stone', color: '#efbf86', word: CH_ALWAYS, bevel: 0.07 }).noise(0.02, 3, 4).tint((x, y) => mix('#f3c88f', '#e2ab6d', 0.5 + 0.5 * Math.sin(x * 9 + y * 7))).rotY(ka).move(kp[0], Y.ledge + 1.06, kp[1]);
  // the hole the plug sits in
  const H = Water.HOLE, ha = ((HER.deg - 9.5) * Math.PI) / 180; u.extrude(circle(0.17, 12), 0.03, { kind: 'matte', color: '#2b2730', word: CH_ALWAYS, line: 'thin' }).rotX(Math.PI / 2).rotY(-ha + Math.PI / 2).move(H[0] + Math.cos(ha) * 0.045, H[1], H[2] + Math.sin(ha) * 0.045);
  return { post, scarecrow: crow, bath, tub: tm, plough: pm, bucket: bm, looks, corners, carved: { at: carved, yaw: ka } };
}

/** Rice hung up to dry over long poles, thick as thatch: small straw roofs without a house. And straw that already stands on its own feet: a crowd of little people in skirts, [x, y, z, size]. */
export function racks(ctx: SceneCtx, w: Words, at: readonly { at: V3; yaw: number; n: number }[], stacks: readonly (readonly [number, number, number, number])[] = []): void {
  const g = ctx.geo(44), r = rng(9), STEP = 0.27;
  for (const k of at) {
    const L = k.n * STEP;
    g.group(() => {
      for (const s of k.n > 12 ? [-1, 0, 1] : [-1, 1]) for (const d of [-1, 1]) g.rod([s * (L / 2 + 0.10), -0.1, d * 0.42], [s * (L / 2 + 0.10), 1.42, -d * 0.05], 0.035, { sides: 5, color: PIGMENT.woodDeep, kind: 'wood', word: 0, line: 'thin' });
      g.rod([-L / 2 - 0.35, 1.26, 0], [L / 2 + 0.35, 1.26, 0], 0.04, { sides: 5, color: BAMBOO, kind: 'wood', word: 0, line: 'thin' });
      const id = g.newId();
      for (let i = 0; i < k.n; i++) {
        const x = (i + 0.5 - k.n / 2) * STEP + r.bell() * 0.03, h = r.range(0.84, 0.98), c = mix('#d9a63f', '#f0cf7c', 0.6 * r());
        for (const d of [-1, 1]) g.sheet(3, 3, (a, b) => [x + (a - 0.5) * lerp(0.24, 0.40, b), 1.33 - h * b, d * (0.04 + 0.30 * b) + 0.07 * Math.sin(a * Math.PI) * d], { double: true, kind: 'straw', color: c, word: w.field, line: 'thin', id }).shade(0.62, 1);
      }
      // the thick ridge where the sheaves are tied
      g.rod([-L / 2, 1.33, 0], [L / 2, 1.33, 0], 0.09, { sides: 6, color: '#c08f3c', kind: 'straw', word: w.field, line: 'thin' });
    }).rotY(k.yaw).move(k.at[0], k.at[1], k.at[2]);
  }
  for (const [i, [x, y, z, k]] of stacks.entries()) g.group(() => {
    const id = g.newId();
    g.lathe([[0.50, -0.05], [0.53, 0.04], [0.45, 0.32], [0.31, 0.70], [0.17, 1.00], [0.135, 1.06], [0.15, 1.12], [0.10, 1.20], [0, 1.22]], { sides: 11, crease: 60, kind: 'straw', color: '#dcae52', word: w.field, line: 'normal', id }).noise(0.035, 2.4, i + 3).shade(0.5, 1).tint((_x, h) => mix('#b98534', '#f2cf7a', h / 1.2));
    for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU + i, q = 0.13 + 0.10 * r(); g.rod([Math.cos(a) * 0.05, 1.08, Math.sin(a) * 0.05], [Math.cos(a) * q, 1.34 + 0.16 * r(), Math.sin(a) * q], 0.022, { sides: 3, color: '#ecc974', kind: 'straw', word: w.field, line: 'thin', id }); }
    g.tube(circle(0.150, 10).map(([a, b]): V3 => [a, 1.06, b]), 0.028, { closed: true, sides: 5, color: '#8f6a34', kind: 'straw', word: w.field, line: 'thin' });
  }).rotY(i * 1.3).rotX(0.05 * Math.sin(i * 2.1)).rotZ(0.06 * Math.cos(i * 1.7)).scale(k, k, k).move(x, y, z);
  ctx.add(g);
}
