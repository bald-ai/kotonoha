/**
 * The whole fireside: place, stand, fire, kettle, presents, his mother, the plank, the pieces, and the three who sit there.
 * IV-3 plays in it and IV-4 begins in it, so there is one builder for both:
 *
 *   const f = await fireside(ctx);            // everything at its first place, nothing burns
 *   const f = await eldersEnd(ctx);           // the last picture of IV-3: blue hour, face to face, the stand full
 */
import { audio } from '../audio/index.ts';
import { Euler, Quaternion, Vector3, type Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { PIGMENT as P } from '../core/look-palette';
import { store } from '../core/store';
import { ink } from '../ink/app';
import { ease } from '../core/ease';
import type { Actor } from '../core/actor';
import { lerp, type V3 } from '../kit/geo';
import { Elders } from './a4s3-cast';
import { bill, chopstick, cup, dent, EKIBEN, ekiben, Fire, HASHI, mittens, pole, POLE, tent, TENT, track, fitting, bathing, kettle, lid, mother, onSignal, plank, rack, Rider, sack, signal, Steam, sweets, table, TIN, tin, towel, type TinName } from './a4s3-things';
import { HEARTH, land, plain, PLANK, polar, POST, RACK, RING, SPRING, summitPlace, type Place } from './a4s3-place';
import { Pieces, type PieceDef, type Pose, type Stuff } from './a4s3-pieces';

const D = Math.PI / 180;
/** Reveal channels of the three, their things, and the pieces they write with. */
export const CHAN = { koishi: 41, nagi: 42, beru: 43, /** the lamps on the stand are lit */ lit: 44, /** somebody is at home in the tent */ tent: 45 } as const;

const ground = (deg: number, r: number, yaw = 0): Pick<PieceDef, 'at' | 'yaw' | 'lean'> => { const p = polar(deg, r); return { at: [p[0], land(p[0], p[2]) - 0.02, p[2]], yaw: yaw * D, lean: -0.10 }; };
const spot = (x: number, z: number, yaw = 0): Pick<PieceDef, 'at' | 'yaw' | 'lean'> => ({ at: [x, land(x, z) - 0.02, z], yaw: yaw * D, lean: -0.10 });
const lampAt = (i: 0 | 1): Pick<PieceDef, 'at' | 'yaw'> => ({ at: onSignal(i).at, yaw: 0 });
const def = (id: string, glyph: string, stuff: Stuff, at: Pick<PieceDef, 'at' | 'yaw' | 'lean'>, hidden = false): PieceDef => ({ id, glyph, stuff, ...at, hidden });

/** Every piece of the evening. The hidden ones come when their time has come. */
export const PIECES: readonly PieceDef[] = [
  // the fire
  def('fire', '火', 'stone', spot(0.42, 2.96, -3)), def('sun', '日', 'stone', spot(0.96, 3.10, 2)), def('water', '水', 'stone', spot(1.50, 2.94, -2)),
  def('hi', 'ひ', 'slat', ground(75, 2.98, 8)), def('mi', 'み', 'slat', ground(83, 3.42, 3)), def('hi2', 'ヒ', 'lamp', lampAt(0)), def('mi2', 'ミ', 'lamp', lampAt(1)),
  // his mother's two children
  def('me', 'め', 'slat', { at: [3.30, land(3.30, 2.25), 2.25], yaw: -0.1, lean: -0.1 }, true), def('me2', 'メ', 'lamp', { at: [-4.62, land(-4.62, 0.55), 0.55], yaw: 0.1 }, true),
  // two ends of a bridge
  def('chop', '箸', 'stone', spot(0.42, 3.05, 1), true), def('bridge', '橋', 'stone', spot(1.35, 3.85, 3), true),
  // the word for words
  def('say', '言', 'stone', ground(-20, 2.95), true), def('leaf', '葉', 'leaf', { at: [0, 0, 0] }, true),
  def('ko', 'こ', 'slat', ground(82, 2.9), true), def('to', 'と', 'slat', ground(88, 2.9), true), def('ha', 'は', 'slat', ground(94, 2.9), true),
  // the last tag
  def('te', 'て', 'slat', ground(82, 2.9), true), def('ga', 'が', 'slat', ground(88, 2.9), true), def('mi3', 'み', 'slat', ground(94, 2.9), true),
  def('te2', 'テ', 'lamp', lampAt(0), true), def('ga2', 'ガ', 'lamp', lampAt(0), true), def('mi4', 'ミ', 'lamp', lampAt(1), true),
  ...([['dog', '犬', -3.62, 2.75], ['paper', '紙', -3.02, 3.40], ['flower', '花', -2.38, 3.02], ['water2', '水', -1.72, 3.62], ['hand', '手', 0.22, 3.42], ['heart', '心', 0.86, 3.80], ['fire2', '火', 1.48, 3.36]] as const).map(([id, gl, x, z], i) => def(id, gl, 'stone', { at: [x, land(x, z) - 0.02, z], yaw: (i - 3) * -0.03, lean: -0.1 }, true)),
  // whatever else goes into the spring
  def('toy', '天', 'stone', { at: [-4.15, land(-4.15, 2.25) - 0.02, 2.25], yaw: 0.12, lean: -0.1 }, true), def('toy1', 'て', 'slat', { at: [3.30, land(3.30, 2.25), 2.25], yaw: -0.1, lean: -0.1 }, true), def('toy2', 'テ', 'lamp', { at: [-4.62, land(-4.62, 0.55), 0.55], yaw: 0.1 }, true),
];

export interface Tin { box: Mesh; lid: Mesh; inside: Mesh; at: V3; yaw: number; /** ink numbers in f.writing.signs; the first is the gap (never filled by itself) */ gap: number; stain: number; open: number }
export const BESIDE = { nagi: polar(73, 1.93, RING.h), beru: polar(-109, 1.93, RING.h), mother: [-0.92, 0, 3.22] as V3 /* (she sat in front of the courier, who was half gone, and the lower edge cut both) */ } as const;
/** Beru's tent on his side of the fire, Nagi's pole on hers. Both labels have lost a sign: this can wait. */
export const TENT_AT = { at: [-5.75, 0, -2.75] as V3, yaw: 0.30 } as const;
export const POLE_AT: V3 = [4.55, 0, -3.75];
/** The small stone's corner of the bench: big chopsticks, tea. And Beru's supper, bought at a station, in front of his tent. */
export const TABLE_AT: V3 = [0.02, RING.h, 1.98];
export const EKIBEN_AT = { at: [-4.95, 0, -1.69] as V3, yaw: 0.20 } as const;
/** The sack stands behind the stand, where he thinks nobody looks. */
export const SACK: V3 = [-4.05, 0, 1.55];
/** Where cups stand: on the rim of the hearth, one in front of each, and hers on the flat stone by the stand. */
export const CUPS: readonly V3[] = [polar(128, HEARTH.r - 0.12, HEARTH.h - 0.012), polar(82, HEARTH.r - 0.12, HEARTH.h - 0.012), polar(252, HEARTH.r - 0.12, HEARTH.h - 0.012), [2.12, 0.30, 2.30]];
/** Where she pours: in the gap between the benches, in front of the fire, seen from the side. */
export const TEA: V3 = [1.10, 0, 1.02];
/** A stone in the hollow on this bank (a = hers, b = the far one). The sign looks at the viewer, the plank rests on its head. */
export const hollow = (k: 'a' | 'b'): Pose => { const p = PLANK[k]; return { at: [p[0], land(p[0], p[2]) - 0.05, p[2]], yaw: 0, lean: 0 }; };
export const PLANK_Y = Math.max(land(PLANK.a[0], PLANK.a[2]), land(PLANK.b[0], PLANK.b[2])) - 0.05 + 0.41 + 0.04;
export const KETTLE: V3 = [0.02, 1.80, 0];

export class Fireside {
  three!: Elders; pieces!: Pieces; fire!: Fire; steam!: Steam;
  kettle!: Mesh; /** tea on its way into a cup: scale.y = how far it falls */ stream!: Mesh; readonly cups: Mesh[] = [];
  tins!: Record<TinName, Tin>;
  mum!: { mesh: Mesh; sign: number; towel: Mesh; /** where the sign on her front is right now */ face(): { at: V3; rot: [number, number, number, number]; yaw: number } };
  readonly beam: { value: number };
  private billSigns!: number[]; private readonly boardSigns: number[] = []; private steamSign!: number; private readonly dropsOf: Mesh[] = []; private envelope!: Mesh;
  /** The two hollows for the ends of the plank, one on each bank. Only to be seen while they are wanted. */
  readonly dents = {} as Record<'a' | 'b', Mesh>;
  bill!: Mesh; plank!: Mesh; board!: Mesh; icicle!: Mesh; mitts!: Mesh;
  /** Labels of the tent and of the mittens: the stain, and the sign that comes back. */
  labels!: Record<'tent' | 'pole', { stain: number; gap: number; at: V3; yaw: number }>;
  readonly writing: Rider;

  constructor(readonly ctx: SceneCtx, readonly place: Place) { this.writing = new Rider(ctx, ink.signs(ctx, 76)); this.beam = place.beam; }
  /** Everything on it, in small bites. */
  async furnish(): Promise<this> {
    const c = this.ctx, fire = this.place.fire, signs = this.writing.signs, rest = (): Promise<void> => c.breathe();
    this.three = await Elders.make(c, CHAN); await rest();
    // ── what never moves: the stand, the signal, a flat stone for her cup
    const g = c.geo(71); rack(g, fire); sack(g, CHAN.koishi).rotY(0.4).move(SACK[0], land(SACK[0], SACK[2]), SACK[2]); signal(g, CHAN.beru).move(POST.at[0], land(POST.at[0], POST.at[2]) - 0.05, POST.at[2]).rotY(0);
    g.ico(0.36, 2, { color: P.stone, kind: 'stone', word: fire }).noise(0.05, 2.4, 3).scale(1.15, 0.46, 0.90).warp((p) => { if (p[1] > 0.13) p[1] = 0.13 + (p[1] - 0.13) * 0.08; }).smooth(40).move(CUPS[3][0], 0.16, CUPS[3][2]);
    const ty = land(TENT_AT.at[0], TENT_AT.at[2]) - 0.02, py = land(POLE_AT[0], POLE_AT[2]);
    const ey = land(EKIBEN_AT.at[0], EKIBEN_AT.at[2]) - 0.02; ekiben(g, CHAN.beru).rotY(EKIBEN_AT.yaw).move(EKIBEN_AT.at[0], ey, EKIBEN_AT.at[2]);
    tent(g, CHAN.beru).rotY(TENT_AT.yaw).move(TENT_AT.at[0], ty, TENT_AT.at[2]); pole(g, CHAN.nagi).move(POLE_AT[0], py, POLE_AT[2]);
    c.add(g); await rest();
    { const m = c.geo(98); mittens(m, CHAN.nagi); this.mitts = c.prop(m); this.mitts.position.set(POLE_AT[0] + 0.048, py + POLE.hook, POLE_AT[2] + 0.02); }
    this.labels = { tent: this.label(TENT_AT.at, TENT_AT.yaw, ty, TENT.board, 0, 'テント', 0.24, [0.25, 0.055, 0.04]), pole: this.label(POLE_AT, 0, py, POLE.board, 0.03, 'てぶくろ', 0.195, [0.12, 0.20, 0.30]) };
    // two ways up here that did not meet: a pebble with a sack, and somebody whose steps are all of one length
    { const p2 = c.geo(99); p2.cyl(0.5, 0.5, 0.003, { sides: 9, color: '#a5b0dc', kind: 'cloth', word: 0, line: 'thin', id: this.place.snowId }).scale(0.62, 1, 1); const w = [...track([[-9.6, 3.4], [-6.0, 3.0], [-3.4, 3.55], [-1.5, 2.95]], 0.26, 0.105, 0.07, 1), ...track([[-10.4, -0.9], [-7.2, -0.9], [-5.2, -1.2], [-3.2, -1.5]], 0.42, 0.21, 0.10, 3)]; c.instances(p2, w.map((q) => ({ at: [q.x, land(q.x, q.z) + 0.009, q.z] as V3, yaw: q.yaw, scale: [q.s, 1, q.s * 1.5] as V3 })), { shadow: false }); }
    await rest(); this.fire = new Fire(c, this.place.glow); c.light([0, 1.0, 0], { r: 3.0, color: '#ffa852', word: fire }); c.light([RACK.at[0] + 0.06, 1.30, RACK.at[2] + 0.62], { r: 1.5, color: '#ffc26a', word: CHAN.lit }); c.light([TENT_AT.at[0] - 0.1, 0.65, TENT_AT.at[2] + 0.75], { r: 1.5, color: '#ffbe62', word: CHAN.tent });
    await rest();
    // ── the kettle and four cups
    const k = c.geo(72); kettle(k, fire); this.kettle = c.prop(k); this.kettle.position.set(...KETTLE); this.kettle.rotation.y = 0.5;
    const tone = ['#8fa3b0', '#cfe0dc', '#e7b36a', '#d9705a'];
    const pour = c.geo(79); pour.rod([0, 0, 0], [0, -1, 0], 0.011, { sides: 5, color: '#b7cc86', kind: 'matte', word: 63 }); this.stream = c.prop(pour); this.stream.visible = false;
    for (let i = 0; i < 4; i++) { const g2 = c.geo(73 + i); cup(g2, 63, tone[i], i === 0 ? 0.82 : 1); const m = c.prop(g2); m.position.set(...CUPS[i]); m.visible = false; this.cups.push(m); }
    await rest();
    // ── the presents
    const box = (who: TinName): Tin => {
      const at = BESIDE[who], yaw = who === 'nagi' ? 0.10 : -0.12, ch = CHAN[who], t = TIN[who], b = c.geo(80), l = c.geo(81), s = c.geo(82);
      tin(b, who, ch); lid(l, who, ch); sweets(s, who);
      const B = c.prop(b), L = c.prop(l), S = c.prop(s); for (const m of [B, L, S]) { m.position.set(...at); m.rotation.y = yaw; } L.position.y += t.h - 0.02; S.visible = false;
      const z = t.d / 2 + 0.016, w = this.writing, col: V3 = who === 'nagi' ? [0.12, 0.20, 0.30] : [0.38, 0.13, 0.10], ghost: V3 = [0.72, 0.66, 0.55];
      if (who === 'nagi') { w.add(B, 'あ', [-0.115, 0.185, z], 0.205, { color: col }); return { box: B, lid: L, inside: S, at, yaw, stain: w.add(B, 'め', [0.115, 0.185, z], 0.205, { color: ghost, opacity: 0.55 }), gap: w.add(B, 'め', [0.115, 0.185, z + 0.002], 0.205, { color: col, opacity: 0 }), open: 0 }; }
      const row = (text: string, y: number, size: number, x0: number, from: number) => { [...text].forEach((ch2, i) => { if (i >= from) w.add(B, ch2, [x0 + i * size * 0.98, y, z], size, { color: col, hand: i % 3 }); }); };
      const y1 = 0.305, s1 = 0.185, x1 = -0.27; row('メリー', y1, s1, x1, 1); row('クリスマス', 0.135, 0.158, -0.31, 0);
      return { box: B, lid: L, inside: S, at, yaw, stain: w.add(B, 'メ', [x1, y1, z], s1, { color: ghost, opacity: 0.55 }), gap: w.add(B, 'メ', [x1, y1, z + 0.002], s1, { color: col, opacity: 0 }), open: 0 };
    };
    const tn = box('nagi'); await rest(); this.tins = { nagi: tn, beru: box('beru') }; await rest();
    // ── what the small stone brought: his best thing, with a card as in a museum, and tea. Beru's supper has a paper sleeve that he cannot read
    { const tg2 = c.geo(102), k = HASHI.card, dark: V3 = [0.10, 0.09, 0.10]; table(tg2, CHAN.koishi); const T2 = c.prop(tg2); T2.position.set(...TABLE_AT); this.corner.push(T2);
      const card: V3 = [-0.14, k.h * 0.5 * Math.cos(k.lean) + 0.004, -0.13 + Math.sin(k.lean) * k.h * 0.5 + 0.016], tea: V3 = [0.42, 0.032 + 0.084, -0.02 + HASHI.caddy.r + 0.022];
      this.hashi = this.writing.add(T2, '箸', card, 0.185, { lean: k.lean, color: dark }); this.writing.add(T2, '葉', tea, 0.142, { color: dark, hand: 1 });
      for (let i = 0; i < 2; i++) { const sg = c.geo(103 + i); chopstick(sg, CHAN.koishi); this.corner.push(c.prop(sg)); } this.beak(0, 0);
      const y = EKIBEN_AT.yaw, cy = Math.cos(y), sy = Math.sin(y), l = EKIBEN.lean, up = 0.235, lx = EKIBEN.sleeve[0], ly = up * Math.cos(l) + 0.020 * Math.sin(l), lz = EKIBEN.sleeve[2] - up * Math.sin(l) + 0.022 * Math.cos(l), q3 = new Quaternion().setFromEuler(new Euler(-l, y, 0, 'YXZ')), at: V3 = [EKIBEN_AT.at[0] + lx * cy + lz * sy, ey + ly, EKIBEN_AT.at[2] - lx * sy + lz * cy];
      signs.add('箸', { position: at, rotation: [q3.x, q3.y, q3.z, q3.w], size: 0.150, color: [0.12, 0.10, 0.11], wet: 0.3, hand: 1 });
      this.clues = { hashi: [TABLE_AT[0] + card[0], TABLE_AT[1] + card[1], TABLE_AT[2] + card[2]], caddy: [TABLE_AT[0] + tea[0], TABLE_AT[1] + tea[1], TABLE_AT[2] + tea[2]], ekiben: at }; }
    await rest();
    // ── his mother
    const mg = c.geo(84), m = mother(mg, c.ch('女')), M = c.prop(mg, { shadow: 'live' }), tg = c.geo(85); towel(tg); const T = c.prop(tg); T.visible = false; const bg2 = c.geo(105); bathing(bg2, land); c.prop(bg2);
    const q = new Quaternion(), v = new Vector3(), e = new Euler(0, 0, 0, 'YXZ');
    this.mum = { mesh: M, towel: T, sign: this.writing.add(M, '女', m.sign, m.size, { color: [0.045, 0.035, 0.05] }), face: () => { M.updateMatrix(); v.set(m.sign[0], m.sign[1], m.sign[2] + 0.02).applyMatrix4(M.matrix); e.copy(M.rotation); q.setFromEuler(e); return { at: [v.x, v.y, v.z], rot: [q.x, q.y, q.z, q.w], yaw: M.rotation.y }; } };
    await rest();
    // ── the bill in its frame, the plank, the board with the first sentence, an icicle on the corner of the little roof
    const bg = c.geo(86); bill(bg, CHAN.beru); this.bill = c.prop(bg); this.bill.visible = false;
    this.billSigns = 'ハシ'.split('').map((x, i) => this.writing.add(this.bill, x, [-0.105 + i * 0.21, 0.205, 0.012], 0.20, { color: [0.14, 0.10, 0.10] }));
    await rest();
    const pg = c.geo(87); plank(pg, c.ch('橋')); this.plank = c.prop(pg); this.plank.visible = false;
    'はし'.split('').forEach((x, i) => this.writing.add(this.plank, x, [-0.26 + i * 0.52, 0.022, 0], 0.40, { lean: Math.PI / 2 }));
    for (const [i, k] of (['a', 'b'] as const).entries()) { const dg = c.geo(107 + i); dent(dg, PLANK[k][0], PLANK[k][2], plain); this.dents[k] = c.prop(dg, { shadow: false }); this.dents[k].visible = false; }
    const wg = c.geo(88); wg.box(1.52, 0.44, 0.045, { bevel: 0.012, color: '#efd6a2', kind: 'letter', word: c.ch('葉') }); for (const x of [-0.62, 0.62]) wg.box(0.05, 0.50, 0.05, { bevel: 0.01, color: P.woodDeep, kind: 'wood', word: c.ch('葉') }).move(x, -0.01, -0.045); this.board = c.prop(wg); this.board.visible = false; this.board.position.set(-0.30, 0.0, 2.66); this.board.rotation.set(-0.20, -0.06, 0);
    let x = -0.655; for (const ch of '言葉は 小さい 葉。') { if (ch !== ' ') this.boardSigns.push(this.writing.add(this.board, ch, [x, 0.225, 0.030], ch === '。' ? 0.16 : 0.165, { color: [0.10, 0.08, 0.09], hand: ch === '葉' && x > 0 ? 1 : 0 })); x += ch === ' ' ? 0.085 : 0.158; }
    const ig = c.geo(89); ig.lathe([[0, 0], [0.030, 0.0], [0.034, 0.05], [0.024, 0.16], [0.014, 0.28], [0.006, 0.38], [0, 0.40]], { sides: 7, crease: 30, color: '#cfe4f2', kind: 'metal', word: 63 }).scale(1, -1, 1); for (const q of [-0.075, 0.08]) ig.lathe([[0, 0], [0.018, 0.0], [0.014, 0.08], [0.005, 0.17], [0, 0.18]], { sides: 6, crease: 30, color: '#dcecf6', kind: 'metal', word: 63 }).scale(1, -1, 1).move(q, 0, 0.01); this.icicle = c.prop(ig); this.icicle.visible = false;
    { const at = fitting('slat', 2, 3).at; this.icicle.position.set(at[0], 1.655, at[2] + 0.16); this.icicle.rotation.y = RACK.yaw; }
    await rest();
    // ── steam: 0 spring, 1 spring (when somebody bathes), 2 kettle, 3..6 cups, 7 her
    this.steam = new Steam(c, [
      { at: [SPRING.at[0] - 0.15, land(SPRING.at[0], SPRING.at[2]) + 0.1, SPRING.at[2]], size: 0.55, high: 1.7, puffs: 7 }, { at: [SPRING.at[0] - 0.2, 0.25, SPRING.at[2] + 0.1], size: 0.7, high: 2.6, puffs: 9 },
      { at: [KETTLE[0] + 0.33, KETTLE[1] - 0.27, 0.18], size: 0.16, high: 0.9, puffs: 6 }, ...CUPS.map((p) => ({ at: [p[0], p[1] + 0.12, p[2]] as V3, size: 0.09, high: 0.55, puffs: 4 })), { at: [0, 0, 0], size: 0.1, high: 0.4, puffs: 1 },
    ]);
    this.steam.on[0] = 0.8;
    // over her cup the steam can write: lines over a round mouth
    this.steamSign = signs.add('言', { position: [CUPS[3][0], CUPS[3][1] + 0.56, CUPS[3][2]], rotation: [0, Math.sin(-0.54), 0, Math.cos(-0.54)], size: 0.70, style: 'ink', color: [0.24, 0.30, 0.42], opacity: 0, progress: 0.0001, wet: 0.8 });
    for (let i = 0; i < 2; i++) { const d = c.geo(96); d.sphere(0.036, { seg: 9, color: '#7fc0dc', kind: 'metal', word: 63 }).scale(1, 1.25, 1); const o = c.prop(d); o.visible = false; this.dropsOf.push(o); }
    const eg = c.geo(97); eg.box(0.34, 0.22, 0.014, { bevel: 0.004, color: '#fbf4e2', kind: 'letter', word: 63 }); eg.tube([[-0.165, 0.215, 0.009], [0, 0.105, 0.012], [0.165, 0.215, 0.009]], 0.0035, { sides: 3, color: '#8a7f70', word: 63 }); eg.sphere(0.024, { seg: 10, color: P.vermilion, kind: 'matte', word: 63 }).scale(1, 1, 0.35).move(0, 0.108, 0.013); this.envelope = c.prop(eg, { shadow: 'live' }); this.envelope.visible = false;
    c.onUpdate(() => { const o = this.envelope, h = this.holder; if (!h) return; const a = Math.sin(h.yaw), b = Math.cos(h.yaw); o.position.set(h.pos.x + a * 0.40, h.pos.y + 0.60, h.pos.z + b * 0.40); o.rotation.set(-0.25, h.yaw, 0); });
    await rest(); this.pieces = await Pieces.make(c, PIECES, { stone: 63, slat: 63, lamp: 63, leaf: 63 });   // she knows every word on them, so they have their colours
    this.seat(this.mum.mesh, BESIDE.mother, -4 * D);
    return this;
  }
  /** A label on something that never moves: the first sign is only a stain. */
  private label(at: V3, yaw: number, y0: number, b: { y: number; w: number; z: number }, x0: number, text: string, size: number, color: V3): { stain: number; gap: number; at: V3; yaw: number } {
    const s = this.writing.signs, c = Math.cos(yaw), n = Math.sin(yaw), rot: [number, number, number, number] = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], pos = (i: number, z: number): V3 => { const x = x0 + (i - (text.length - 1) / 2) * size * 1.02; return [at[0] + x * c + z * n, y0 + b.y, at[2] - x * n + z * c]; };
    [...text].forEach((ch, i) => { if (i) s.add(ch, { position: pos(i, b.z + 0.020), rotation: rot, size, color, wet: 0.3 }); });
    return { stain: s.add(text[0], { position: pos(0, b.z + 0.020), rotation: rot, size, color: [0.72, 0.66, 0.55], opacity: 0.55 }), gap: s.add(text[0], { position: pos(0, b.z + 0.022), rotation: rot, size, color, opacity: 0, wet: 0.3 }), at: pos(0, b.z), yaw };
  }
  /** The corner of the bench: [card, pebble and tea, one chopstick, the other]. */
  private readonly corner: Mesh[] = [];
  /** The ink number of the sign on his card. */
  hashi = -1;
  /** Middle of the signs on it, for the puzzle side: they are clues. */
  clues!: Record<'hashi' | 'caddy' | 'ekiben', V3>;
  /** The chopsticks: 0 = lying on their pebble; open (radians) and up (metres) make them snap like a beak. */
  beak(open: number, up: number): void { for (const i of [1, 2] as const) { const m = this.corner[i], s = i === 1 ? -1 : 1; m.position.set(TABLE_AT[0] - 0.36, TABLE_AT[1] + 0.020 + up, TABLE_AT[2] + 0.095 + s * 0.029); m.rotation.set(0, -s * open, 0.124 + up * 0.8, 'YXZ'); } }
  /** At nightfall he packs his things: 0 = everything lies there, 1 = gone. */
  packed(k: number): void { for (const m of this.corner) { m.visible = k < 0.999; m.scale.setScalar(Math.max(0.001, 1 - k)); } }
  /** The lost sign is back. */
  mended(k: 'tent' | 'pole'): void { const l = this.labels[k]; this.writing.signs.setOpacity(l.gap, 1); this.writing.signs.setOpacity(l.stain, 0); }
  private holder: Actor | null = null;
  /** She holds the envelope out. */
  letter(her: Actor, on: boolean): void { this.holder = on ? her : null; this.envelope.visible = on; }
  /** The bill in Beru's hands: 0 in front of his buttons, 1 above his own flame. */
  billAt(k: number): void { const b = this.three.beru, s = Math.sin(b.yaw), c = Math.cos(b.yaw), z = lerp(0.46, 0.04, k), y = lerp(0.72, 1.62, k); this.bill.position.set(b.pos.x + s * z, b.pos.y + y, b.pos.z + c * z); this.bill.rotation.set(lerp(-0.08, -1.1, k), b.yaw, 0); this.bill.scale.setScalar(1 - 0.5 * k); }
  /** ハシ becomes ゼロ. */
  billPaid(): void { this.writing.signs.setChar(this.billSigns[0], 'ゼ'); this.writing.signs.setChar(this.billSigns[1], 'ロ'); }
  /** The first sentence, 0..1 written. */
  leafLine(k: number): void { const n = this.boardSigns.length; this.boardSigns.forEach((i, j) => this.writing.signs.setProgress(i, Math.max(0.0001, Math.min(1, k * (n + 1) - j)))); }
  /** The steam over her cup stands still and is a sign, stroke by stroke (1), or steam again (0). */
  async breath(ctx: SceneCtx, on: 0 | 1): Promise<void> { const s = this.writing.signs, i = this.steamSign; if (on) { s.setOpacity(i, 0.86); await ctx.tween(1.6, (k) => s.setProgress(i, Math.max(0.0001, k)), ease.linear); } else await ctx.tween(0.9, (k) => s.setOpacity(i, 0.86 * (1 - k))); }
  /** Drops from the icicle: one that misses, or the two that count. */
  async fall(ctx: SceneCtx, seconds: number, both = false): Promise<void> { const p = this.icicle.position; await Promise.all(this.dropsOf.slice(0, both ? 2 : 1).map(async (o, i) => { if (i) await ctx.wait(0.12); o.visible = true; await ctx.tween(seconds, (k) => o.position.set(p.x + (i - 0.5) * 0.05, p.y - 0.40 - k * k * (both ? 0.50 : 1.20), p.z - (both ? 0.10 : 0) * k), ease.linear); o.visible = false; })); }
  /** A drop runs down something. */
  async fall2(ctx: SceneCtx, at: Vector3): Promise<void> { const o = this.dropsOf[0], x = at.x + 0.09, y = at.y + 0.26, z = at.z + 0.05; o.visible = true; await ctx.tween(0.9, (k) => o.position.set(x, y - k * 0.62, z + 0.05 * k), ease.in); o.visible = false; }
  /** Two drops hop off a sign and roll away in the snow. */
  async roll(ctx: SceneCtx, at: Vector3): Promise<void> {
    const pan = Math.max(-1, Math.min(1, at.x / 8)); for (const [i, t] of [[0, 0.73], [1, 0.85], [0, 1.2], [1, 1.32]].entries()) audio.sfx('plip', { gain: 0.5 - 0.1 * i, pitch: 5 + 4 * t[0] + (i > 1 ? 3 : 0), pan, delay: t[1] }); // (they land, and they bounce once)
    await Promise.all(this.dropsOf.map(async (o, i) => { const x = at.x + 0.085 + i * 0.05, y = at.y + 0.27, z = at.z + 0.07, dx = 0.55 + i * 0.35, dz = 1.25 + i * 0.25, g = land(x + dx, z + dz) + 0.045; o.visible = true; await ctx.wait(i * 0.12); await ctx.tween(1.9, (k) => { const h = Math.min(1, k * 2.6), r = Math.max(0, k - 0.385) / 0.615, b = Math.abs(Math.sin(Math.min(1, r * 2.5) * Math.PI)) * 0.12 * (1 - r); o.position.set(x + dx * k, lerp(y, g, h * h) + (h >= 1 ? b : Math.sin(h * Math.PI) * 0.12), z + dz * k); }, ease.out); await ctx.tween(0.5, (k) => o.scale.setScalar(Math.max(0.001, 1 - k))); o.visible = false; o.scale.setScalar(1); }));
  }
  seat(o: Mesh, at: V3, yaw: number): void { o.position.set(...at); o.rotation.set(0, yaw, 0); }
  /** 0 closed, 1 wide open: the lid leans against the back of the box. */
  openTin(who: TinName, k: number): void {
    const t = this.tins[who], s = TIN[who], a = Math.min(1, k * 1.4), up = Math.sin(Math.min(1, k) * Math.PI) * 0.34; t.open = k; t.inside.visible = k > 0.05;
    const c = Math.cos(t.yaw), n = Math.sin(t.yaw), back = -a * (s.d / 2 + 0.10), y = lerp(s.h - 0.02, 0.05, a) + up;
    t.lid.position.set(t.at[0] + n * back, t.at[1] + y, t.at[2] + c * back); t.lid.rotation.set(-a * 1.28, t.yaw, 0);
    this.writing.signs.setOpacity(t.gap, k > 0 ? 1 : 0); this.writing.signs.setOpacity(t.stain, k > 0 ? 0 : 0.55);
  }
  /** Put a piece into the stand at once. */
  fit(id: string, kind: 'stone' | 'slat' | 'lamp', i = 0, of = 1): void { const p = this.pieces.get(id); p.show = 1; p.set(fitting(kind, i, of)); p.where = `rack:${kind}${i}`; }
  /** The plank lies on its two stones. */
  layPlank(): void { const m = this.plank; m.visible = true; m.position.set(PLANK.mid[0], PLANK_Y, PLANK.mid[2]); m.rotation.set(0, PLANK.yaw, 0); }
  /** Everything as it stands when the first hand has written the first tag. */
  presentsOpen(): void { this.openTin('nagi', 1); this.openTin('beru', 1); this.seat(this.mum.mesh, polar(-53, 1.93, RING.h), 0); }
  hideAll(ids: readonly string[]): void { for (const id of ids) { const p = this.pieces.get(id); p.show = 0; p.where = 'gone'; p.dirty = true; } }
}

/** Build all of it. */
export async function fireside(ctx: SceneCtx): Promise<Fireside> {
  const place = await summitPlace(ctx, ctx.ch('火')); await ctx.breathe();
  return new Fireside(ctx, place).furnish();
}

/** The last picture of IV-3: blue hour, everybody face to face, tea, all three fittings full. */
export function endState(f: Fireside): void {
  const { ctx, three, pieces } = f;
  f.place.sky.at(5); f.place.sky.wet(1); f.place.melt.value = 4.6; three.turn = 180; f.fire.set(1);
  for (const ch of [0, ctx.ch('火'), ctx.ch('女'), ctx.ch('橋'), ctx.ch('葉'), CHAN.koishi, CHAN.nagi, CHAN.beru]) ctx.reveal.set(ch, 1);
  f.presentsOpen(); f.packed(1); f.layPlank(); for (const c of f.cups) c.visible = true; for (let i = 3; i < 7; i++) f.steam.on[i] = 0.6; f.steam.on[2] = 0.7;
  f.hideAll(pieces.list.map((p) => p.id));
  const st = pieces.get('chop'), br = pieces.get('bridge'); st.show = br.show = 1; const other = store.is('a4s3.swap'); st.set(hollow(other ? 'b' : 'a')); br.set(hollow(other ? 'a' : 'b')); st.where = br.where = 'plank';
  for (const k of ['tent', 'pole'] as const) if (store.is(`a4s3.mend.${k}`)) { f.mended(k); if (k === 'pole') f.mitts.visible = false; else ctx.reveal.set(CHAN.tent, 1); }
  tagFull(f);
  three.all((e) => { e.settle('sit' as never); e.cutNow = true; });
}
/** The slats stand apart, て over 手 and かみ over 紙. k: 0 = side by side, 1 = apart. */
export function apart(f: Fireside, k: number): void {
  const x = [-0.060, 0.035, 0.060], c = Math.cos(RACK.yaw), s = Math.sin(RACK.yaw);
  for (const [i, id] of (['te', 'ga', 'mi3'] as const).entries()) { const p = f.pieces.get(id), b = fitting('slat', i, 3).at; p.pos.set(b[0] + x[i] * k * c, b[1], b[2] - x[i] * k * s); p.dirty = true; }
}
/** て · かみ on the stones 手 and 紙, テガミ above them. They stand next to each other and do not join. */
export function tagFull(f: Fireside): void {
  const p = f.pieces; f.fit('te', 'slat', 0, 3); p.write(p.get('ga'), 'か'); f.fit('ga', 'slat', 1, 3); f.fit('mi3', 'slat', 2, 3); apart(f, 1);
  f.fit('te2', 'lamp', 0, 3); f.fit('ga2', 'lamp', 1, 3); f.fit('mi4', 'lamp', 2, 3); f.ctx.reveal.set(CHAN.lit, 1); f.fit('hand', 'stone', 0, 2); f.fit('paper', 'stone', 1, 2);
}
/** The word is out (IV-4): when two words join, the second catches its raindrops. て | かみ closes to てがみ, and stays so. k: 0 = as she left it, 1 = the word. */
export function joined(f: Fireside, k = 1): void { apart(f, 1 - k); f.pieces.write(f.pieces.get('ga'), k > 0.7 ? 'が' : 'か'); }
export async function eldersEnd(ctx: SceneCtx): Promise<Fireside> { const f = await fireside(ctx); endState(f); return f; }
