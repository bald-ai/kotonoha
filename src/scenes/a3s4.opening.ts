/**
 * III-4, the opening at the arch (docs/acts/act3.md §7.1). Only for builds without the cable car: a dark conductor, a big switchboard, a
 * merry-go-round that is the dynamo of the arch. need = door open ? ドア : no night ? ライト : not turning ? スタート : fox riding ? ストップ : nothing.
 * Later it stays there as a toy.
 */
import { Mesh, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { fxMaterial, U } from '../core/materials';
import { INK, PIGMENT as Q } from '../core/look-palette';
import { game } from '../game';
import { str } from '../game/strings';
import type { InkGlyphs } from '../ink';
import { circle, curve, Geo, rect, TAU, type V2, type V3 } from '../kit/geo';
import { ARCH_YAW, byArch, C, P } from './a3s4.plan';
import { G, type Lamp } from './a3s4.lamps';
import type { Market } from './a3s4.market';
import { GATE, land, onArch, snowCap, snowSlab, toWorld, WOOD, WOOD_D, WOOD_L } from './a3s4.town';

const BYAW = ARCH_YAW - 0.10, PYAW = ARCH_YAW + 0.12, IRON = '#3d3f4a';
export const onBox = (p: V3): V3 => toWorld([P.box[0], land(P.box[0], P.box[2]), P.box[2]], BYAW, p);
/** Rows of the switchboard, top to bottom. */
const ROWS = { door: 2.66, light: 2.17, bell: 1.68, start: 1.19, stop: 0.70 } as const;
type Key = 'door' | 'open' | 'shut' | 'light' | 'bell' | 'start' | 'stop';
const LABEL = { door: 'ドア', light: 'ライト', bell: 'ベル', start: 'スタート', stop: 'ストップ' } as const;
const gold: V3 = [0.95, 0.78, 0.40];

export class Opening {
  private readonly labels = {} as Record<keyof typeof LABEL, Lamp[]>;
  private sticker!: Mesh; private bell!: Mesh; private ride!: Mesh; private door!: Mesh; private snowOn!: Mesh; private cap!: Mesh; private screens!: [Mesh, Mesh]; private cloth!: Mesh; private beam!: Mesh;
  private stones!: InkGlyphs; private stone0 = 0; private ads!: InkGlyphs;
  private angle = 0; private speed = 0; private want = 0; private pause = 0;
  private adList: { word: string; first: number; n: number; size: number; a: number }[] = [];
  /** クリス▢ス: the letters over the way in. */
  arch: Lamp[] = [];
  private calling = 0; private busy = false; private bells = 0;
  private readonly beamU = { uBeam: { value: new Float32Array([0, 0]) } };
  constructor(readonly m: Market, private readonly front: Geo) {}

  // ───────────────────────────────────────── what is there

  build(): void {
    const { ctx, letters, L } = this.m, g = this.front, yard = !this.m.full;
    // the letters of the arch hang on a wire; behind them a dark cloth, under them two paper screens. All three roll up together
    const cs = ['ク', 'リ', 'ス', 'マ', 'ス'];
    this.arch = cs.map((c, i) => letters.add(c, { at: onArch((i - 2) * GATE.gap, GATE.signY, 0.16), yaw: ARCH_YAW, size: GATE.lamp, word: C.arch, color: '#e2589f', tag: `arch${i}` }));
    this.arch[3].ink = 0; this.arch[3].touch();
    this.m.signs.set('クリスマス', this.arch);
    const cloth = new Geo(63); cloth.sheet(14, 3, (u, v) => [(u - 0.5) * GATE.half * 2.1, 5.36 - v * 1.28, -0.02 + Math.sin(u * 22) * 0.035], { color: '#3b2f4f', kind: 'cloth', word: C.arch, double: true, line: 'bold' });
    this.cloth = ctx.prop(cloth); this.cloth.rotation.y = ARCH_YAW; this.cloth.position.set(P_ARCH[0], 0, P_ARCH[2]);
    const screen = (s: 1 | -1): Mesh => {
      const q = new Geo(64 + s), W = GATE.half;
      q.box(W - 0.06, 3.82, 0.03, { color: '#efe5cf', kind: 'paper', word: C.arch }).move(s * W / 2, 0.05, 0);
      for (const y of [0.06, 1.3, 2.56, 3.8]) q.box(W - 0.02, 0.09, 0.07, { color: WOOD, kind: 'wood', word: C.arch }).move(s * W / 2, y, 0.01); for (const x of [0.05, 0.5, 0.95]) q.box(0.06, 3.82, 0.06, { color: WOOD, kind: 'wood', word: C.arch, line: 'thin' }).move(s * W * x, 0.05, 0.01);
      const msh = ctx.prop(q); msh.rotation.y = ARCH_YAW; msh.position.set(P_ARCH[0], land(P_ARCH[0], P_ARCH[2]), P_ARCH[2]); return msh;
    };
    this.screens = [screen(-1), screen(1)];

    if (yard) this.yard(g);
    if (g.nv) ctx.add(g);
    void L;
  }

  private yard(g: Geo): void {
    const { ctx, letters, L } = this.m, sg = this.m.g;
    // ── the old signpost of the three peoples: 川 月 山, かわ つき やま, カワ ツキ ヤマ
    g.paint({ word: C.post });
    g.group(() => {
      for (const q of [-1, 1]) g.box(0.12, 2.3, 0.12, { color: WOOD_D, kind: 'wood', bevel: 0.02 }).move(q * 0.86, 0, 0);
      g.box(1.72, 1.52, 0.1, { color: '#fff8e8', kind: 'paper', bevel: 0.025, line: 'bold' }).move(0, 0.62, 0.02);
      g.box(1.72, 0.035, 0.02, { color: Q.vermilionDeep }).move(0, 1.6, 0.075); g.box(1.72, 0.035, 0.02, { color: Q.stream }).move(0, 1.12, 0.075);
      snowSlab(g, 2.05, 0.42, 0.18, { seed: 14 }).move(0, 2.2, 0);
    }).rotY(PYAW).at([P.post[0], land(P.post[0], P.post[2]), P.post[2]]);
    const col = [['川', 'かわ', 'カワ'], ['月', 'つき', 'ツキ'], ['山', 'やま', 'ヤマ']] as const, post = (p: V3): V3 => toWorld([P.post[0], land(P.post[0], P.post[2]), P.post[2]], PYAW, p);
    col.forEach((c, i) => c.forEach((t, r) => { sg.sign({ id: `post.${i}${r}`, where: `post.${i}`, text: t, at: post([(i - 1) * 0.56, 1.87 - r * 0.48, 0.095]), size: r === 0 ? 0.38 : 0.27, yaw: PYAW, style: 'ink', color: r === 0 ? '#1b191d' : r === 1 ? '#12265c' : '#6e1409' }); }));

    // ── the switchboard
    g.paint({ word: C.box });
    g.group(() => {
      for (const q of [-1, 1]) g.box(0.16, 0.6, 0.16, { color: IRON, kind: 'metal', bevel: 0.02 }).move(q * 0.8, 0, -0.02);
      g.box(2.42, 2.66, 0.24, { color: '#33475f', kind: 'metal', bevel: 0.05, line: 'bold' }).move(0, 0.36, -0.06);
      g.box(2.2, 2.44, 0.03, { color: '#22303f', kind: 'metal', bevel: 0.01 }).move(0, 0.47, 0.065);
      g.box(2.66, 0.12, 0.5, { color: WOOD_D, kind: 'wood', bevel: 0.02 }).move(0, 3.0, -0.02); snowSlab(g, 2.84, 0.66, 0.22, { seed: 15 }).move(0, 3.1, -0.02);
      for (const y of [ROWS.light, ROWS.start, ROWS.stop]) g.cyl(0.19, 0.19, 0.05, { sides: 18, color: '#c98f3c', kind: 'metal' }).rotX(Math.PI / 2).move(-0.86, y, 0.08);
      for (const [x] of [[-0.86], [-0.40]] as const) g.box(0.42, 0.42, 0.08, { color: INK.slate, kind: 'stone', bevel: 0.03 }).move(x, ROWS.door - 0.21, 0.09);
      g.tube(curve([[1.1, 0.6, 0], [1.5, 0.1, 0.05], [0.6, 0.05, -0.6], [-1.2, 0.05, -0.8], [-1.9, 0.06, -0.7]], 14), 0.045, { sides: 5, color: IRON, kind: 'metal' });
    }).rotY(BYAW).at([P.box[0], land(P.box[0], P.box[2]), P.box[2]]);
    for (const k of Object.keys(LABEL) as (keyof typeof LABEL)[]) {
      const n = [...LABEL[k]].length, s = 0.405;
      this.labels[k] = k === 'door' ? [] : letters.text(LABEL[k], { at: onBox([-0.56 + (n * s * 1.03) / 2, ROWS[k], 0.13]), yaw: BYAW, size: s, gap: 1.03, word: C.box, color: k === 'stop' ? '#ff8a6a' : k === 'start' ? '#9fe0a0' : '#ffd070', tag: k });
    }
    g.group(() => {
      for (const [y, c] of [[ROWS.light, '#f0c35a'], [ROWS.start, '#4f9d7e'], [ROWS.stop, '#cf5a38']] as const) g.lathe([[0.145, 0], [0.15, 0.05], [0.12, 0.085], [0, 0.095]], { sides: 20, color: c, kind: 'metal', word: C.box, line: 'use' }).rotX(Math.PI / 2).move(-0.86, y, 0.12);
      for (const x of [-0.86, -0.40]) g.box(0.36, 0.36, 0.06, { color: INK.slate, kind: 'stone', bevel: 0.03, word: C.box, line: 'use' }).move(x, ROWS.door - 0.18, 0.15);
    }).rotY(BYAW).at([P.box[0], land(P.box[0], P.box[2]), P.box[2]]);
    this.stones = this.m.ink; this.stone0 = this.stones.count;
    const rot = quatY(BYAW);
    this.stones.add('開', { position: onBox([-0.86, ROWS.door, 0.225]), rotation: rot, size: 0.3, style: 'paint', color: gold }); this.stones.add('閉', { position: onBox([-0.40, ROWS.door, 0.225]), rotation: rot, size: 0.3, style: 'paint', color: gold });
    for (const i of [0, 1]) this.stones.setOpacity(this.stone0 + i, 0); // (nobody can see them yet: two signs in one place read as a third)
    // the paper that somebody once stuck over them
    const st = new Geo(67); st.sheet(8, 2, (u, v) => [(u - 0.5) * 1.12, 0.24 - v * 0.48, Math.sin(u * 9) * 0.008], { color: '#f3ead6', kind: 'paper', word: 63, double: true, line: 'bold' }).flip();
    this.sticker = ctx.prop(st, { shadow: false }); this.sticker.rotation.y = BYAW; this.sticker.position.set(...onBox([-0.62, ROWS.door, 0.255]));
    this.stones.add('ド', { position: onBox([-0.86, ROWS.door, 0.275]), rotation: rot, size: 0.38, style: 'ink' }); this.stones.add('ア', { position: onBox([-0.42, ROWS.door, 0.275]), rotation: rot, size: 0.38, style: 'ink' });
    // the bell and its rope
    const be = new Geo(68); be.lathe([[0.17, 0], [0.15, 0.04], [0.11, 0.12], [0.09, 0.2], [0.03, 0.25], [0, 0.25]], { sides: 16, color: '#d59a44', kind: 'metal', word: C.box, line: 'use' }).move(0, -0.28, 0); be.sphere(0.035, { seg: 8, color: IRON, word: C.box }).move(0, -0.28, 0); be.rod([0, -0.3, 0], [0, -0.52, 0.02], 0.012, { color: '#cf5a38', word: C.box });
    this.bell = ctx.prop(be, { shadow: false }); this.bell.rotation.y = BYAW; this.bell.position.set(...onBox([-0.86, ROWS.bell + 0.17, 0.2]));

    // ── the merry-go-round
    this.carousel(g);
    // snow on Chika's cap
    const cap = new Geo(69); snowCap(cap, 0.27, 0.16).paint({ word: C.chika }); this.cap = ctx.prop(cap, { shadow: false });

    // the headlamp: a cone of light
    const q = new Geo(1); q.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]); const bm = new Mesh(q.bake(), ctx.own(fxMaterial(BEAM_VERT, BEAM_FRAG, { ...this.beamU, uTime: U.uTime, uNoise: U.uNoise, ...ctx.app.pipe.fxUniforms }))); bm.frustumCulled = false; bm.visible = false; ctx.mesh(bm, 'fx'); this.beam = bm;
    ctx.light(onBox([0.1, 2.0, 0.9]), { r: 1.1, color: '#ffd9a0', word: C.litBox });
    void L;
    this.controls();
  }

  private carousel(g: Geo): void {
    const { ctx, L } = this.m, R = 1.75, at: V3 = [P.ride[0], land(P.ride[0], P.ride[2]), P.ride[2]];
    g.paint({ word: C.ride });
    g.lathe([[0, 0], [R + 0.22, 0], [R + 0.24, 0.16], [R + 0.05, 0.2], [0, 0.2]], { sides: 26, color: '#8c3b2a', kind: 'wood', line: 'bold' }).at(at);
    const r = new Geo(70); r.paint({ word: C.ride });
    r.lathe([[0, 0.2], [R, 0.2], [R, 0.28], [0, 0.28]], { sides: 26, color: '#e9dcc0', kind: 'wood' });
    r.cyl(0.24, 0.19, 2.6, { sides: 12, color: '#d59a44', kind: 'metal' }).move(0, 0.26, 0);
    // roof: striped, with a rim that carries the advertisements
    const n = 12, stripe = ['#b5452a', '#f1e6cf'];
    for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU; r.sheet(2, 4, (u, v) => { const a = a0 + (a1 - a0) * u, q = (R + 0.2) * v + 0.06, y = 3.62 - Math.pow(v, 0.8) * 0.82; return [Math.sin(a) * q, y, Math.cos(a) * q]; }, { color: stripe[i % 2], kind: 'cloth', double: true, id: 88 }); }
    r.lathe([[R + 0.19, 2.42], [R + 0.23, 2.42], [R + 0.23, 2.84], [R + 0.19, 2.86]], { sides: 30, color: '#33538a', kind: 'wood', line: 'bold' });
    r.sphere(0.13, { seg: 12, color: '#d59a44', kind: 'metal' }).move(0, 3.72, 0);
    r.lathe([[R + 0.3, 2.86], [R + 0.26, 2.98], [R * 0.6, 3.32], [0.2, 3.66], [0, 3.72]], { sides: 26, color: '#f7f8f4', kind: 'snow' });
    // six seats: a rabbit, a coach, a fish, a duck, a horse, a snail
    const seat = (i: number, fn: () => void): void => { const a = (i / 6) * TAU; r.rod([Math.sin(a) * 1.28, 0.28, Math.cos(a) * 1.28], [Math.sin(a) * 1.28, 2.85, Math.cos(a) * 1.28], 0.026, { color: '#d59a44', kind: 'metal' }); r.group(fn, { line: 'normal' }).rotY(a + Math.PI / 2).move(Math.sin(a) * 1.28, 0.62, Math.cos(a) * 1.28); };
    const ball = (x: number, y: number, z: number, a: number, b: number, c: number, color: string): void => { r.sphere(1, { seg: 10, color, kind: 'wood' }).scale(a, b, c).move(x, y, z); };
    seat(0, () => { ball(0, 0, 0, 0.17, 0.16, 0.30, '#f4ead4'); ball(0, 0.2, 0.26, 0.12, 0.12, 0.13, '#f4ead4'); for (const s of [-1, 1]) r.sphere(1, { seg: 8, color: '#f4ead4', kind: 'wood' }).scale(0.035, 0.17, 0.05).rotX(-0.35).move(s * 0.06, 0.42, 0.2); ball(0, 0.03, -0.3, 0.06, 0.06, 0.06, '#ffffff'); r.box(0.2, 0.05, 0.2, { color: '#b5452a', bevel: 0.015 }).move(0, 0.13, -0.02); });
    seat(2, () => { ball(0, 0, 0, 0.12, 0.2, 0.34, '#4f9d7e'); r.plate([[-0.02, 0], [0.2, 0.16], [0.2, -0.16]], 0.04, { color: '#2f7d68' }).rotY(Math.PI / 2).move(0, 0, -0.3); ball(0.1, 0.05, 0.22, 0.02, 0.025, 0.025, '#1d1a22'); });
    seat(3, () => { ball(0, -0.02, 0, 0.17, 0.15, 0.28, '#f3c65a'); ball(0, 0.22, 0.2, 0.11, 0.11, 0.11, '#f3c65a'); r.box(0.09, 0.03, 0.12, { color: '#e67c35', bevel: 0.01 }).move(0, 0.19, 0.33); });
    seat(4, () => { ball(0, 0, 0, 0.13, 0.14, 0.3, '#8c5a3c'); r.tube([[0, 0.02, 0.22], [0, 0.22, 0.36], [0, 0.36, 0.38]], 0.075, { sides: 8, color: '#8c5a3c', kind: 'wood' }); ball(0, 0.36, 0.46, 0.065, 0.075, 0.14, '#8c5a3c'); for (const [x, z] of [[-0.07, 0.2], [0.07, 0.2], [-0.07, -0.2], [0.07, -0.2]] as const) r.rod([x, -0.05, z], [x, -0.3, z + 0.05], 0.03, { color: '#8c5a3c', kind: 'wood' }); });
    seat(5, () => { ball(0, -0.1, 0.05, 0.12, 0.08, 0.34, '#c65a78'); ball(0, 0.1, -0.06, 0.12, 0.2, 0.2, '#e9a6b4'); });
    // the little coach, looked into from its side: this is the door that stands open
    r.group(() => { r.lathe([[0.1, -0.3], [0.36, -0.18], [0.42, 0.12], [0.36, 0.42], [0.12, 0.56], [0, 0.58]], { sides: 14, color: '#3d5c8a', kind: 'wood', line: 'bold' }).scale(1.05, 1, 0.78); for (const s of [-1, 1]) for (const z of [-0.3, 0.3]) r.cyl(0.15, 0.15, 0.04, { sides: 12, color: '#d59a44', kind: 'wood' }).rotX(Math.PI / 2).move(s * 0.3, -0.24, z); r.box(0.34, 0.5, 0.05, { color: '#141a28', kind: 'cloth' }).move(0, -0.2, 0.31); r.sphere(0.05, { seg: 8, color: '#d59a44', kind: 'metal' }).move(0, 0.6, 0); }).rotY(TAU / 6).move(Math.sin(TAU / 6) * 1.28, 0.62, Math.cos(TAU / 6) * 1.28);
    this.ride = ctx.prop(r); this.ride.position.set(...at);
    const d = new Geo(71); d.box(0.34, 0.52, 0.035, { color: '#e3b653', kind: 'wood', word: C.ride, bevel: 0.012, line: 'use' }).move(0.17, -0.2, 0); d.box(0.17, 0.16, 0.045, { color: '#dfe6ea', word: C.ride }).move(0.17, 0.05, 0); d.sphere(0.022, { seg: 7, color: IRON, word: C.ride }).move(0.29, 0.02, 0.03);
    this.door = ctx.prop(d); this.ride.add(this.door); this.door.position.set(Math.sin(TAU / 6) * 1.28 + Math.cos(TAU / 6) * -0.17 + Math.sin(TAU / 6) * 0.34, 0.62, Math.cos(TAU / 6) * 1.28 - Math.sin(TAU / 6) * -0.17 + Math.cos(TAU / 6) * 0.34);
    // snow on the seats, until it turns
    const s = new Geo(72); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; snowCap(s, i === 1 ? 0.36 : 0.22, 0.2).paint({ word: C.ride }).move(Math.sin(a) * 1.28, i === 1 ? 1.16 : 0.86, Math.cos(a) * 1.28); } s.ico(0.3, 2, { color: '#f7f8f4', kind: 'snow', word: C.ride }).scale(0.8, 0.7, 0.9).move(Math.sin(TAU / 6) * 1.72, 0.42, Math.cos(TAU / 6) * 1.72);
    this.snowOn = ctx.prop(s); this.ride.add(this.snowOn);
    // small bulbs under the rim. They stand still while the roof turns above them
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; L.bulb([at[0] + Math.sin(a) * (R + 0.16), at[1] + 2.36, at[2] + Math.cos(a) * (R + 0.16)], G.ride, { t: i / 15, size: 0.06, color: i % 2 ? '#ffd98c' : '#ff9e63', word: C.ride, glow: 0.34 }); }
    ctx.light([at[0], at[1] + 2.0, at[2]], { r: 1.8, color: '#ffbf70', word: C.litBox });
    // advertisements: the goods of the market go round once before she meets them on the stalls
    const words = this.m.goods.words.map((w) => w.kata); this.ads = this.m.ink;
    words.forEach((w, i) => { const k = [...w].length, size = Math.min(0.33, 1.42 / k), first = this.ads.count; for (const c of w) this.ads.add(c, { position: [0, 0, 0], size, style: 'paint', color: [0.98, 0.95, 0.86] }); this.adList.push({ word: w, first, n: k, size, a: (i / words.length) * TAU }); });
    this.turnTo(this.rest);
    ctx.interact({ id: 'ride', at: [at[0], at[1] + 2.0, at[2]], r: 1.3, remote: true, priority: -0.3, label: 'The merry-go-round', when: () => this.m.is('night') && !this.busy, use: () => { if (this.want > 0.05) { this.pause = 2.6; audio.sfx('tick'); } else void ctx.tween(1.1, (k) => { this.turnTo(this.angle0 - (k * TAU) / words.length); }, ease.inOut).then(() => { this.angle0 -= TAU / words.length; }); if (this.want <= 0.05) this.angle0 = this.angle; } });
  }
  private angle0 = 0;
  /** The coach with its door looks at the switchboard. */
  private readonly rest = ARCH_YAW - TAU / 6;
  private readonly qv = new Vector3();
  private turnTo(a: number): void {
    this.angle = a; this.ride.rotation.y = a;
    const R = 2.02, y = this.ride.position.y + 2.635;
    for (const d of this.adList) for (let i = 0; i < d.n; i++) { const t = a + d.a + ((i - (d.n - 1) / 2) * d.size * 1.02) / R; this.qv.set(Math.sin(t) * R + this.ride.position.x, y, Math.cos(t) * R + this.ride.position.z); this.ads.place(d.first + i, [this.qv.x, this.qv.y, this.qv.z], quatY(t), d.size); }
  }

  // ───────────────────────────────────────── the switchboard

  /** What Chika needs right now. */
  get need(): 'door' | 'light' | 'start' | 'stop' | null { const m = this.m; return !m.is('lit') || !m.is('badge') ? null : !m.is('door') ? 'door' : !m.is('night') ? 'light' : !m.is('turn') ? 'start' : !m.is('stop') ? 'stop' : null; }
  private controls(): void {
    const { ctx } = this.m, stand = byArch(6.25, 2.0), s2: V2 = [stand[0], stand[2]];
    const key = (id: Key, p: V3, r: number, when: () => boolean): void => { ctx.interact({ id: `box:${id}`, at: onBox(p), r, stand: s2, remote: false, when: () => when() && !this.busy, use: () => this.press(id) }); };
    key('door', [-0.62, ROWS.door, 0.25], 0.5, () => !this.m.is('peel'));
    key('open', [-0.86, ROWS.door, 0.25], 0.23, () => this.m.is('peel')); key('shut', [-0.40, ROWS.door, 0.25], 0.23, () => this.m.is('peel'));
    key('light', [0.0, ROWS.light, 0.25], 0.3, () => true); key('bell', [-0.5, ROWS.bell, 0.25], 0.3, () => true); key('start', [0.0, ROWS.start, 0.25], 0.3, () => true); key('stop', [0.0, ROWS.stop, 0.25], 0.3, () => true);
    this.m.g.hint({ id: 'box', about: { verb: 'press and watch', needs: 'Chika points and calls; the letters light as she says them', kanji: '開 and 閉 under the paper', funny: 'the flash in her face; snow on the fox' }, open: () => this.need !== null, look: () => ({ at: { pos: this.m.chika.pos, lift: 0.6 }, thing: 'girl with the cap' }), think: () => null, show: () => { const n = this.need; if (n) void this.press(n === 'door' ? (this.m.is('peel') ? 'shut' : 'door') : n); } });
  }

  /** Any press, in any order, at any time: something always happens. */
  async press(k: Key): Promise<void> {
    const m = this.m, { ctx } = m, chika = m.chika, open = !m.is('door') ? !this.shutNow : this.openAgain;
    if (this.busy) return;
    this.calling = 0;
    void m.her.play('reach'); audio.sfx(k === 'bell' ? 'bell' : 'switch', { gain: 0.8 });
    if (!m.is('lit')) { // nobody at home: a dull knock, the snow on her cap slides
      audio.sfx('knock'); void chika.play('nod'); await ctx.tween(0.5, (q) => { this.cap.rotation.z = Math.sin(q * Math.PI) * 0.12; }); return;
    }
    this.busy = true;
    try {
      const label = k === 'open' || k === 'shut' ? 'door' : k;
      if (label !== 'door') { m.g.saw(LABEL[label], 'box'); void m.spell(this.labels[label], { stay: m.is('stop') }); }
      if (k === 'door') await this.peel();
      else if (k === 'bell') { void ctx.tween(1.4, (q) => { this.bell.rotation.z = Math.sin(q * 22) * 0.35 * (1 - q); }); void m.say('chika', 'ベル！', { act: 'nod' }); this.confirm('ベル'); await ctx.wait(0.8); if (m.is('stop') && this.bells++ % 3 === 0) { audio.sfx('say', { who: 'lantern', pitch: -9, gain: 0.3, delay: 0.5 }); } }
      else if (k === 'open') await this.swing(true);
      else if (k === 'shut') await this.swing(false);
      else if (k === 'light') {
        if (m.is('night')) { void chika.play('nod'); await ctx.wait(0.4); } else if (open) { // a flash in your face
          audio.sfx('light'); void chika.play('surprise'); chika.flame = 2.6; void m.her.play('surprise'); await ctx.wait(0.35); chika.flame = 1; void m.say('chika', 'ライト？！', { act: 'hide' }); chika.settle('hide'); await ctx.wait(1.5); chika.settle('stand'); await this.wants('door');
        } else await this.night();
      } else if (k === 'start') {
        if (open) { await this.jerk(); void m.say('chika', 'ドア！', { act: 'panic' }); await ctx.wait(1.0); await this.wants('door'); } else if (!m.is('night')) { await this.jerk(); await this.wants('light'); } else await this.go();
      } else if (k === 'stop') { if (this.want > 0.05) await this.halt(); else { audio.sfx('whirr', { gain: 0.4 }); void chika.play('nod'); await ctx.wait(0.6); } }
    } finally { this.busy = false; }
  }
  private confirm(w: string): void { this.m.g.confirm(w, 'box', { quiet: true }); }
  private get shutNow(): boolean { return this.m.is('door'); }
  private openAgain = false;
  private async jerk(): Promise<void> { audio.sfx('clank'); const a = this.angle; await this.m.ctx.tween(0.5, (k) => { this.turnTo(a + Math.sin(k * Math.PI * 3) * 0.05 * (1 - k)); }); }

  private async peel(): Promise<void> {
    const m = this.m, { ctx } = m; if (m.is('peel')) return;
    audio.sfx('page');
    const [x, y, z] = [this.sticker.position.x, this.sticker.position.y, this.sticker.position.z], f = [Math.sin(BYAW), Math.cos(BYAW)];
    void ctx.tween(0.45, (k) => { for (const i of [2, 3]) this.stones.setOpacity(this.stone0 + i, 1 - k); }).then(() => { for (const i of [0, 1]) this.stones.setOpacity(this.stone0 + i, 1); });
    await ctx.tween(1.1, (k) => { this.sticker.rotation.x = -k * 1.9; this.sticker.position.set(x + f[0] * k * 0.5, y - k * k * 2.4, z + f[1] * k * 0.5); this.sticker.rotation.z = k * 0.5; }, ease.linear);
    this.sticker.visible = false; m.mark('peel');
    void m.say('chika', 'アレ？', { act: 'huh' }); await ctx.wait(1.1);
  }
  private async swing(open: boolean): Promise<void> {
    const m = this.m, { ctx } = m;
    if (open && this.want > 0.05) { void m.say('chika', 'ダメ！', { act: 'shake' }); await ctx.wait(0.7); return; }
    const was = m.is('door') ? this.openAgain : true;
    if (open === was) { audio.sfx('clank', { gain: 0.6 }); await ctx.tween(0.35, (k) => { this.door.rotation.y = (was ? OPEN : TAU / 6) + Math.sin(k * Math.PI) * 0.1; }); if (open) { // it bangs, and a load of snow falls on the fox
      void m.g.fox.do('shiver'); audio.sfx('pof'); } return; }
    audio.sfx('cabledoor');
    await ctx.tween(0.5, (k) => { this.door.rotation.y = open ? TAU / 6 + (OPEN - TAU / 6) * k : OPEN + (TAU / 6 - OPEN) * k; }, ease.back);
    if (open) { this.openAgain = true; return; }
    this.openAgain = false; audio.sfx('thud', { gain: 0.6 });
    if (!m.is('door')) {
      m.mark('door'); this.confirm('ドア'); audio.sfx('pof');
      const y0 = this.snowOn.position.y; await ctx.tween(0.6, (k) => { this.snowOn.position.y = y0 - k * k * 0.9; this.snowOn.scale.setScalar(1 - k * 0.35); }, ease.linear); this.snowOn.visible = false;
      await m.call([P.ride[0], 1, P.ride[2]], 'ドア', { yoshi: true });
      await this.wants('light');
    }
  }
  /** She points at the thing she needs and names it. */
  async wants(n: 'door' | 'light' | 'start' | 'stop' | null = this.need): Promise<void> {
    const m = this.m; if (!n) return;
    const w = LABEL[n], lamps = n === 'door' ? undefined : this.labels[n], at: V3 = n === 'door' ? [P.ride[0], 1, P.ride[2]] : n === 'light' ? byArch(-2, -30, 12) : n === 'start' ? [P.ride[0], 1.4, P.ride[2]] : [this.foxAt.x, 1, this.foxAt.z];
    if (lamps) { m.g.saw(w, 'box'); void m.spell(lamps, { stay: false, gain: 0.5 }); }
    await m.call(at, w, { quick: true });
  }

  // ───────────────────────────────────────── light her

  /** 火 on 人 = 光. */
  ring(): void {
    const m = this.m, { ctx } = m, head = { pos: m.chika.pos, lift: 0.84 };
    m.g.ring({ id: 'chika', at: head, drawn: false, r: 0.36, fixed: ['人'], layout: 'tb', stand: v2(byArch(2.7, 3.6)), thing: 'dark girl with the cap', wants: ['火'], when: () => !m.is('lit'),
      about: { verb: 'give', needs: 'a lamp without a fire; 火 from the shrine; signs can be put on people', kanji: '火 on 人 makes 光, light', funny: '木 lets her snore louder, 山 makes her a hermit' },
      makes: { 光: () => this.wake(), 兄: async () => { void m.say('chika', 'ダメ！', { act: 'shake' }); await ctx.wait(1.2); } },
      signs: { 木: async () => { audio.sfx('snore'); void m.chika.play('sigh'); await ctx.wait(1.6); }, 山: async () => { const y = m.chika.pos.y; await ctx.tween(2.6, (k) => { m.chika.pos.y = y + Math.sin(k * Math.PI) * 0.22; }); m.chika.pos.y = y; }, 水: async () => { audio.sfx('splash'); void m.chika.play('shiver'); await ctx.wait(1.4); } } });
  }
  private async wake(): Promise<void> {
    const m = this.m, { ctx } = m, c = m.chika, at: V3 = [c.pos.x, 1, c.pos.z];
    m.mark('lit');
    void ctx.cutscene(async () => {
      audio.sfx('fire'); void ctx.cam.play({ look: byArch(3.0, 1.9, 1.05), frame: [6.4, 3.6], pitch: 5 }, 1.6);
      c.flame = 0.5; await ctx.wait(0.35); c.flame = 0.1; await ctx.wait(0.3); c.flame = 1.6; audio.sfx('light');
      c.settle('stand'); void c.play('surprise');
      void ctx.tween(0.7, (k) => { this.cap.position.y -= 0.03 * k; this.cap.rotation.z = k * 0.9; this.cap.position.x += Math.cos(BYAW) * 0.012; }).then(() => { this.cap.visible = false; audio.sfx('pof', { gain: 0.5 }); });
      m.lamp(C.litChika, true, at); void m.give('光', at, { seconds: 1.8, reach: 9 }); void m.flood(C.box, onBox([0, 1.5, 0]), { seconds: 2.4, reach: 7 });
      m.g.confirm('光', 'chika', { at: [at[0], 1.9, at[2]] });
      await ctx.wait(1.4); c.flame = 1;
      await this.round();
    });
  }
  /** Her round: herself, the fox, and you. */
  private async round(): Promise<void> {
    const m = this.m, { ctx } = m, c = m.chika, her = m.her;
    void m.g.tell('s31.check');
    void ctx.cam.play('arch', 1.8);
    c.settle('salute'); audio.sfx('whistle', { gain: 0.5 }); await ctx.wait(0.5); c.settle('stand');
    void c.play('yoshi'); await m.say('chika', 'チカ、ヨシ！', { hold: 0.6 }); await ctx.wait(0.2);
    const f = m.g.fox; if (f.here) { void f.sit([her.pos.x + 0.9, her.pos.y, her.pos.z - 0.3]); await ctx.wait(0.5); }
    await c.turnTo([f.at.x, f.at.z]); void c.play('point'); audio.cue('tegami'); await m.say('chika', 'テガミ？', { hold: 0.5 }); void c.play('yoshi'); void m.g.fox.do('nod'); void ctx.wait(0.5).then(() => m.print('a3s4.chika', str('pic.chika.a'))); await m.say('chika', 'テガミ、ヨシ！', { hold: 0.6 });
    await c.turnTo(her); void c.play('point'); await m.say('chika', 'アナタ…', { hold: 0.9 }); await c.play('huh');
    await c.walkTo([her.pos.x + (c.pos.x - her.pos.x) * 0.42, 0, her.pos.z + (c.pos.z - her.pos.z) * 0.42], { near: 0.6 }); void c.play('reach'); audio.sfx('stamp', { gain: 0.5 }); her.scarf.mood = 'up'; await ctx.wait(0.8); her.scarf.mood = 'free'; m.mark('badge');
    await c.walkTo(P.chika, { face: her as never }); await c.turnTo(her); void c.play('yoshi'); await m.say('chika', 'アナタ… ヨシ！', { hold: 0.8 });
    void m.g.tell('s31.badge');
    // and to work. The middle of the paper, as always: nothing. Then the fox steps on the bell, by accident
    await c.turnTo(ARCH_YAW + 2.6); void m.say('chika', 'ドア！', { act: 'point' }); await ctx.wait(1.1);
    await m.g.fox.sit([byArch(4.1, 1.5)[0], 0, byArch(4.1, 1.5)[2]]); void m.g.fox.do('push'); audio.sfx('bell'); void ctx.tween(1.2, (q) => { this.bell.rotation.z = Math.sin(q * 20) * 0.35 * (1 - q); }); void m.spell(this.labels.bell, { stay: false }); void m.say('chika', 'ベル！', { act: 'surprise' }); this.confirm('ベル'); void m.g.tell('acc.3');
    await ctx.wait(1.2); m.g.fox.follow(); void this.wants('door');
  }

  // ───────────────────────────────────────── the night, the wow

  private async night(): Promise<void> {
    const m = this.m, { ctx } = m, c = m.chika;
    m.mark('night'); this.confirm('ライト');
    await ctx.cutscene(async () => {
      const head: V3 = [c.pos.x, 0.95, c.pos.z];
      void ctx.cam.play('night', 2.6); await c.turnTo(ARCH_YAW + Math.PI + 0.25); c.settle('peer'); await ctx.wait(1.0);
      audio.sfx('relay'); c.flame = 0.15; await ctx.wait(0.55);                          // half a second of nothing
      audio.sfx('light', { pitch: -5 }); audio.cue('colour'); c.flame = 2.4; this.beam.visible = true; this.placeBeam(head);
      void ctx.tween(0.5, (k) => { this.beamU.uBeam.value[0] = k; }); void ctx.tween(5.2, (k) => { this.beamU.uBeam.value[1] = k; }, ease.linear);
      await ctx.wait(0.3);
      void ctx.mood.to(NIGHT_AIR, 3.4); void ctx.reveal.flood(0, head, { seconds: 4.2, reach: 95 }); audio.sfx('flood', { gain: 0.9 });
      await ctx.wait(3.9);
      void ctx.tween(1.6, (k) => { this.beamU.uBeam.value[0] = 1 - k; }).then(() => { this.beam.visible = false; });
      c.flame = 1; c.settle('stand'); m.lamp(C.litBox, true, onBox([0, 1.6, 0.5])); void m.flood(C.post, [P.post[0], 1, P.post[2]], { seconds: 2, reach: 6 });
      void c.play('yoshi'); void m.say('chika', 'ライト、ヨシ！', { hold: 0.7 }); await ctx.wait(1.5);
      // proud: she names what has come back. The three rows of the signpost light with her
      for (const [w, at] of [['カワ', byArch(-9, -22, -4)], ['ツキ', byArch(-9, -40, 22)], ['ヤマ', byArch(9, -40, 12)]] as const) { await m.call(at, `${w}…`, { quick: true }); m.g.confirm(w, 'post', { quiet: true }); await ctx.wait(0.35); }
      await ctx.cam.play('arch', 2.0);
    });
    await this.wants('start');
  }
  private placeBeam(head: V3): void { const u = (this.beam.material as { uniforms?: unknown }).uniforms as { uFrom?: { value: Vector3 }; uTo?: { value: Vector3 } }; void u; const p = this.beam.geometry.getAttribute('position'); const far = byArch(-1.2, -46, 11), w = 13, A = head, S: V3 = [Math.cos(ARCH_YAW), 0, -Math.sin(ARCH_YAW)]; const V = [[A[0], A[1], A[2]], [far[0] + S[0] * w, far[1] - 9, far[2] + S[2] * w], [far[0] + S[0] * w * 0.2, far[1] + 15, far[2] + S[2] * w * 0.2], [A[0], A[1] + 0.1, A[2]]]; V.forEach((q, i) => p.setXYZ(i, q[0], q[1], q[2])); p.needsUpdate = true; }

  // ───────────────────────────────────────── round and round

  private readonly foxAt = new Vector3();
  private async go(): Promise<void> {
    const m = this.m, { ctx } = m, c = m.chika;
    if (this.want > 0.05) { void c.play('nod'); return; }
    this.confirm('スタート'); audio.sfx('clank'); audio.loop('generator', 0.5); void m.flood(C.ride, [P.ride[0], 1, P.ride[2]], { seconds: 2.6, reach: 7 }); void m.L.fade(G.ride, 1, 1.6, 'climb');
    this.want = 0.55; await ctx.wait(0.9);
    if (!m.is('turn')) {
      m.mark('turn'); for (const d of this.adList) m.g.saw(d.word, 'ride');
      void m.say('chika', 'スタート、ヨシ！', { act: 'yoshi' });
      // with the first round the letters of the arch flicker on, all but one
      for (const i of [0, 1, 2, 4]) { const l = this.arch[i]; void (async () => { await ctx.wait(0.35 * i); for (const k of [0.7, 0.1, 0.9, 0.2, 1]) { l.lit = k; l.touch(); await ctx.wait(0.07); } audio.beat(l.char, 0.7); })(); }
      await ctx.wait(1.2); void this.rideFox();
    }
  }
  private riding = 0;
  private async rideFox(): Promise<void> {
    const m = this.m, f = m.g.fox; await f.sit([P.ride[0] + 1.9, 0, P.ride[2] + 1.2]); audio.sfx('foxhop'); this.riding = 1; void m.g.fox.do('leap');
  }
  private async halt(): Promise<void> {
    const m = this.m, { ctx } = m; this.confirm('ストップ'); audio.loop('generator', 0); audio.sfx('whirr'); this.want = 0; void m.say('chika', 'ストップ！', { act: 'yoshi' });
    await ctx.until(() => this.speed < 0.02); const a = this.angle; await ctx.tween(0.9, (k) => { this.turnTo(a + Math.sin(k * 9) * 0.03 * (1 - k)); this.ride.rotation.z = Math.sin(k * 8) * 0.012 * (1 - k); }); this.ride.rotation.z = 0;
    if (this.riding) { this.riding = 0; audio.sfx('foxhop'); const f = m.g.fox, p = byArch(-3.9, 5.0); f.body.pos.y = land(p[0], p[2]); void f.body.walkTo([p[0], 0, p[2]], { free: true, speed: 1.1 }).then(() => { f.settle('lie'); audio.sfx('pof'); void ctx.wait(2.2).then(() => f.follow()); }); }
    if (!m.is('stop')) { m.mark('stop'); await ctx.wait(0.8); this.done?.(); }
  }
  /** What comes after the opening. */
  done: (() => void) | null = null;

  // ───────────────────────────────────────── the arch

  /** Only the two paper screens, down again or up (the toy: a3s4.toy.ts). */
  async pull(down: boolean, seconds = 0.8): Promise<void> {
    audio.sfx('whoosh', { gain: 0.5 }); for (const s of this.screens) s.visible = true; const y = land(P_ARCH[0], P_ARCH[2]);
    await this.m.ctx.tween(seconds, (t) => { const k = down ? 1 - t : t; for (const s of this.screens) { s.scale.y = Math.max(0.02, 1 - k); s.position.y = y + k * 3.86; } }, ease.inOut); if (!down) for (const s of this.screens) s.visible = false;
  }
  /** Screens and cloth roll up together; the letters stay hanging in the air. */
  async rollUp(seconds = 1.5): Promise<void> {
    if (seconds > 0) audio.sfx('whoosh');
    const set = (k: number): void => { for (const s of this.screens) { s.scale.y = Math.max(0.02, 1 - k); s.position.y = land(P_ARCH[0], P_ARCH[2]) + k * 3.86; } this.cloth.scale.y = Math.max(0.03, 1 - k); this.cloth.position.y = k * 5.32; };
    if (seconds > 0) await this.m.ctx.tween(seconds, set, ease.inOut); else set(1); for (const q of [...this.screens, this.cloth]) q.visible = false;
  }

  // ───────────────────────────────────────── as the save says

  restore(): void {
    const m = this.m; if (m.full) { this.buttonsOff(); return; }
    const c = m.chika; if (m.is('badge')) m.print('a3s4.chika', str('pic.chika.a'), false);
    if (m.is('peel')) { this.sticker.visible = false; for (let i = 0; i < 4; i++) this.stones.setOpacity(this.stone0 + i, i < 2 ? 1 : 0); }
    this.door.rotation.y = m.is('door') ? TAU / 6 : OPEN; this.snowOn.visible = !m.is('door'); this.cap.visible = !m.is('lit');
    if (m.is('lit')) { m.ctx.reveal.set(C.box, 1); m.lamp(C.litChika, true); }
    if (m.is('night')) { m.ctx.reveal.set(C.post, 1); m.lamp(C.litBox, true); }
    if (m.is('turn')) { m.ctx.reveal.set(C.ride, 1); m.L.set(G.ride, 1); for (const i of [0, 1, 2, 4]) { this.arch[i].lit = 1; this.arch[i].touch(); } if (!m.is('stop')) { this.want = 0.55; this.speed = 0.5; this.riding = 1; } }
    if (!m.is('lit')) { c.light(0); c.settle('sleep'); } else if (!m.is('badge')) void m.ctx.opened.then(() => m.ctx.cutscene(() => this.round()));
  }
  private buttonsOff(): void { /* nothing was built */ }

  update(dt: number): void {
    const m = this.m, c = m.chika; if (m.full || !this.ride) return;
    if (this.cap.visible && !m.is('lit')) { c.body.point('hat', [0, 1.02, 0], this.qv); this.cap.position.copy(this.qv); this.cap.rotation.y = c.yaw; }
    if (this.pause > 0) this.pause -= dt;
    const goal = this.pause > 0 ? 0 : this.want; this.speed += (goal - this.speed) * (1 - Math.exp(-dt * (goal > this.speed ? 0.9 : 1.9)));
    if (this.speed > 0.004) this.turnTo(this.angle + this.speed * dt); else if (this.speed > 0) this.speed = 0;
    if (this.riding) { // on the rabbit. The faces it makes get worse with every round
      this.riding += this.speed * dt; const f = m.g.fox.body, a = this.angle; this.foxAt.set(P.ride[0] + Math.sin(a) * 1.28, 0, P.ride[2] + Math.cos(a) * 1.28); f.stop(); f.pos.set(this.foxAt.x, this.ride.position.y + 0.80, this.foxAt.z); f.yaw = a + Math.PI / 2; m.g.fox.settle(this.riding < 5 ? 'proud' : this.riding < 9 ? 'sit' : 'flat');
    }
    // every seven seconds she says again what she needs
    if (!this.busy && this.need && !m.ctx.app.input.locked) { this.calling += dt; if (this.calling > 7) { this.calling = 0; void this.wants(); } }
  }
}
const OPEN = TAU / 6 + 2.05;
const P_ARCH = byArch(0, 0);
const v2 = (p: V3): V2 => [p[0], p[2]];
const quatY = (a: number): readonly [number, number, number, number] => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
/** Clear cold night air. */
export const NIGHT_AIR = { paper: '#fbf7ed', dusk: 0.75, fogNear: 26, fogFar: 150, mist: 0.0, mistTop: -2 } as const;
/** Before: one sees as far as the arch, the rest is untouched paper. */
export const WHITE_AIR = { paper: '#d5dde8' /* snow in the evening: every small lamp in it is warm */, dusk: 0, fogNear: 0, fogFar: 9, mist: 0, mistTop: 0 } as const;
void circle; void rect; void game; void WOOD_L;

const BEAM_VERT = /* glsl */ `
precision highp float; in vec3 position; in vec2 uv; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; out vec2 vP; out float vDep;
void main() { vP = uv; vec4 p = viewMatrix * vec4(position, 1.); vDep = -p.z; gl_Position = projectionMatrix * p; }`;
const BEAM_FRAG = /* glsl */ `
precision highp float; in vec2 vP; in float vDep; uniform float uBeam[2]; uniform float uTime; uniform sampler2D uNoise; layout(location = 0) out vec4 o;
void main() {
  float x = vP.x, y = vP.y, edge = smoothstep(0., .22, y) * smoothstep(1., .78, y), n = texture(uNoise, vec2(x * 1.4 - uTime * .05, y * .8)).r;
  float a = uBeam[0] * edge * (1. - .72 * x) * (.75 + .5 * n) * smoothstep(0., .02, x) * .55; o = vec4(vec3(1., .86, .56) * a, a * .15); }`;
