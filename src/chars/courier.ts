/**
 * The courier. A small bell in a padded coat, mittens, a flat bag, and a red scarf that is too long for one person.
 * She never speaks. She bows to everything. The scarf does the talking.
 *
 *   const her = new Courier();                      app.setPlayer(her);
 *   await her.play('bow');   her.settle('sit');     her.scarf.mood = 'dance';
 *   her.wearing('hat' | 'hood' | 'none' | 'back');  // back = hat on her back, hair free (from III-4 on)
 *   her.dark = true;                                // prologue: night colours. They sit in CH.dress, so a wave can drain them
 *   her.dress({ hair: '#5a3a22', coat: '#4a7a9a' }) // the colours from the giver's page, at any time
 *   her.hand                                        // Object3D that follows the right mitten: add a leaf, a tag, a brush
 *   her.hold                                        // Object3D between both mittens: a page, an envelope. her.span = half its width, her.twist turns it
 */
import { Object3D, Vector3 } from 'three';
import type { BufferAttribute } from 'three';
import { CH_ALWAYS, Geo, curve, deg, mix, type Col, type V2, type V3 } from '../kit/geo';
import { INK as INKS, PIGMENT as P } from '../core/look-palette';
import { U } from '../core/materials';
import { Rig } from '../core/puppet';
import { CH } from './channels';
import { Performer, TAU, bump, dice, hold, ramp, wave, type Clips } from './perform';
import { RED, Scarf, at3 } from './scarf';

const RIG = new Rig([
  ['hips', null, [0, 0.24, 0]], ['chest', 'hips', [0, 0.40, 0]], ['wrap', 'chest', [0, 0.655, 0]], ['head', 'chest', [0, 0.665, 0]],
  ['hat', 'head', [0, 0.90, -0.02]], ['eyes', 'head', [0, 0.782, 0.13]], ['smile', 'head', [0, 0.733, 0.14]], ['oh', 'head', [0, 0.731, 0.14]], ['hair', 'head', [0, 0.82, -0.05]],
  ['armL', 'chest', [0.112, 0.605, 0]], ['handL', 'armL', [0.178, 0.505, 0.01]], ['armR', 'chest', [-0.112, 0.605, 0]], ['handR', 'armR', [-0.178, 0.505, 0.01]],
  ['legL', 'hips', [0.066, 0.215, 0]], ['bootL', 'legL', [0.068, 0.10, 0]], ['legR', 'hips', [-0.066, 0.215, 0]], ['bootR', 'legR', [-0.068, 0.10, 0]],
  ['hem', 'hips', [0, 0.33, 0]], ['bag', 'hips', [0.17, 0.44, -0.04]], ['hood', 'head', [0, 0.70, -0.10]], ['nose', 'bag', [0.215, 0.40, -0.05]], ['shade', 'head', [0, 0.80, 0.05]], ['badge', 'chest', [-0.088, 0.512, 0.150]], ['mitt', 'handR', [-0.225, 0.425, 0.018]],
]);
type J = (typeof RIG.names)[number];
const j = RIG.id;

export interface CourierLook { hair: Col; coat: Col; boots: Col; skin: Col }
/** Dark hair, a warm yellow coat. */
export const DEFAULT_LOOK: CourierLook = { hair: mix(P.barkDeep, INKS.sumi, 0.45), coat: P.amber, boots: P.bark, skin: P.skin };
const INK = INKS.sumi;

function model(look: CourierLook, dark: boolean): Geo {
  // Night and day are the same mesh with other colours, so that dress() and dark only repaint it.
  const g = new Geo(12), W = CH.dress, night = (c: Col, k: number): Col => mix(c, INKS.sumi, k), coat: Col = dark ? night(P.indigo, 0.35) : look.coat, trim: Col = dark ? night(P.azurite, 0.15) : INKS.paper, boot: Col = dark ? night(P.indigo, 0.62) : look.boots;
  g.paint({ line: 'bold' });
  // ── coat: three soft puffs on a bell
  const E = 0.89; // a little flatter from the side
  const puff = (n: number, ...p: V2[]): V2[] => curve(p.map(([r, y]): V3 => [r, y, 0]), n).map((q) => [q[0], q[1]] as V2); // round enough that the edge of a wash runs over it as a curve: in the last evening she fills half of the picture
  g.lathe([[0, 0.196], [0.2, 0.18], [0.236, 0.166], [0.247, 0.186], [0.243, 0.214], ...puff(6, [0.231, 0.226], [0.240, 0.262], [0.232, 0.315], [0.205, 0.350]), ...puff(6, [0.205, 0.350], [0.213, 0.386], [0.204, 0.434], [0.178, 0.467]).slice(1), ...puff(8, [0.178, 0.467], [0.183, 0.505], [0.163, 0.56], [0.128, 0.612], [0.086, 0.645]).slice(1), [0, 0.66]],
    { sides: 28, color: coat, kind: 'cloth', word: W, crease: 34 }).skin(j.hem, j.chest, 'y', 0.22, 0.62).tint((_x, y) => (y < 0.2255 ? trim : undefined)).scale(1, 1, E);
  // front edge and two toggles
  const R = (y: number) => 0.244 - 0.10 * Math.max(0, y - 0.22) - 0.55 * Math.max(0, y - 0.47) ** 1.15;
  const edge: V3[] = [0.21, 0.27, 0.34, 0.41, 0.48, 0.55, 0.60].map((y) => { const a = 0.20 - (y - 0.2) * 0.12; return [Math.sin(a) * R(y), y, Math.cos(a) * R(y) * E + 0.001]; });
  g.tube(edge, 0.006, { sides: 4, color: trim, kind: 'cloth', word: W }).skin(j.hem, j.chest, 'y', 0.1, 0.6);
  for (const y of [0.385, 0.50]) g.sphere(0.017, { seg: 8, color: trim, word: W, joint: j.chest }).scale(1.25, 0.8, 0.7).move(0.075, y, R(y) * E * 0.955 + 0.006);
  // ── legs and boots
  for (const s of [1, -1]) {
    const L = s > 0 ? j.legL : j.legR, B = s > 0 ? j.bootL : j.bootR, x = s * 0.068;
    g.cyl(0.036, 0.042, 0.13, { sides: 8, color: dark ? night(P.indigo, 0.55) : P.slate, kind: 'cloth', word: W, joint: L }).move(x, 0.09, 0);
    g.group(() => {
      g.cyl(0.050, 0.055, 0.075, { sides: 10, caps: true }).move(x, 0.045, -0.004);
      g.sphere(0.05, { seg: 10 }).scale(1.05, 0.82, 1.62).warp((p) => { if (p[1] < -0.026) p[1] = -0.026; }).move(x, 0.027, 0.030);
    }, { color: boot, word: W, joint: B, oneId: true });
    g.cyl(0.061, 0.063, 0.026, { sides: 10, color: trim, kind: 'cloth', word: W, joint: B, bevel: 0.006 }).move(x, 0.108, -0.004);
  }
  // ── arms: padded sleeves, mittens with a thumb
  for (const s of [1, -1]) {
    const A = s > 0 ? j.armL : j.armR, H = s > 0 ? j.handL : j.handR;
    const sleeve = g.tube([[s * 0.095, 0.61, 0], [s * 0.128, 0.575, 0.002], [s * 0.158, 0.535, 0.006], [s * 0.182, 0.497, 0.010], [s * 0.204, 0.458, 0.014]], (t) => 0.050 + 0.014 * Math.sin(Math.min(1, t * 1.1) * 2.6), { sides: 9, color: coat, kind: 'cloth', word: W });
    if (s > 0) sleeve.skin(A, H, 'x', 0.42, 0.92); else sleeve.skin(H, A, 'x', 0.08, 0.58);
    g.cyl(0.055, 0.056, 0.03, { sides: 9, color: trim, kind: 'cloth', word: W, joint: H, bevel: 0.006 }).along([s * 0.200, 0.466, 0.0135], [s * 0.222, 0.428, 0.017]);
    g.group(() => {
      g.sphere(0.047, { seg: 10 }).scale(0.92, 1.16, 1.02).rotZ(s * 0.5).move(s * 0.236, 0.399, 0.019);
      g.sphere(0.02, { seg: 7 }).scale(0.9, 1.3, 1).rotZ(s * 0.2).rotX(-0.5).move(s * 0.214, 0.402, 0.058);
    }, { color: dark ? night(P.azurite, 0.10) : INKS.paper, kind: 'cloth', word: W, joint: s > 0 ? H : j.mitt, oneId: true });
    // inside the right mitten there is a hand. Nobody sees it before the last evening
    if (s < 0) g.group(() => {
      g.sphere(0.026, { seg: 8 }).scale(1.0, 1.15, 0.62).rotZ(-0.5).move(-0.232, 0.408, 0.018);
      for (const [q, l] of [[-0.016, 0.021], [-0.005, 0.025], [0.007, 0.024], [0.018, 0.019]] as const) g.rod([-0.240 + q * 0.88, 0.392 + q * 0.48, 0.018], [-0.240 + q * 0.88 - l * 0.48 * 0.9, 0.392 + q * 0.48 - l * 0.88 * 0.9, 0.021], 0.0062, { sides: 5 });
      g.rod([-0.222, 0.412, 0.030], [-0.212, 0.394, 0.043], 0.0068, { sides: 5 });
    }, { color: look.skin, kind: 'skin', word: CH.skin, joint: H, oneId: true });
  }
  // ── head: an egg on its side, very quiet
  {
    const f = g.newId(), S = 0.150, C: V3 = [0, 0.795, 0];
    g.sphere(S, { seg: 22, color: look.skin, kind: 'skin', word: CH.skin, joint: j.head, id: f }).scale(1.05, 0.95, 1).at(C);
    const on = (x: number, y: number, up = 0): V3 => { const X = x / 1.05, Y = y / 0.95; return [x, C[1] + y, Math.sqrt(Math.max(0, S * S - X * X - Y * Y)) + up]; };
    // cheeks lie in the skin: same outline id, so they leave no ring while they are blank
    for (const s of [1, -1]) { const s0 = g.begin({ color: mix(P.vermilion, P.skin, 0.35), kind: 'skin', word: CH.cheeks, joint: j.head, id: f }), c = g.v(...on(s * 0.090, -0.040, 0.0016)), n = 12; const r: number[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; r.push(g.v(...on(s * 0.090 + Math.cos(a) * 0.024, -0.040 + Math.sin(a) * 0.0145, 0.0012))); } for (let i = 0; i < n; i++) g.t(c, r[i], r[(i + 1) % n]); g.end(s0); }
    const dot = (x: number, y: number, rx: number, ry: number, joint: number, color: Col, up: number, id: number) => { const p = on(x, y, up); return g.sphere(1, { seg: 10, color, kind: 'ink', word: CH_ALWAYS, joint, id }).scale(rx, ry, 0.006).rotY(Math.atan2(x, 0.14)).at(p); };
    const e = g.newId();
    for (const s of [1, -1]) { dot(s * 0.056, -0.012, 0.0165, 0.0265, j.eyes, INK, 0.001, e); dot(s * 0.056 + 0.0055, -0.001, 0.0052, 0.0068, j.eyes, '#fffaf0', 0.0062, e); }
    g.tube(curve([[-0.017, 0, 0], [-0.008, -0.0062, 0.002], [0.008, -0.0062, 0.002], [0.017, 0, 0]], 6), 0.0033, { sides: 4, color: '#5a2a2a', kind: 'ink', word: CH_ALWAYS, joint: j.smile, id: e }).at(on(0, -0.061, 0.001));
    g.sphere(1, { seg: 10, color: '#5a2a2a', kind: 'ink', word: CH_ALWAYS, joint: j.oh, id: e }).scale(0.0135, 0.0165, 0.005).at(on(0, -0.064, 0.001));
    // hair: straight fringe, a bob that swings
    const h = g.newId(), Rr = 0.166, hc: V3 = [0, 0.800, -0.004], col = look.hair;
    const hp = (th: number, ph: number, r = Rr): V3 => [hc[0] + Math.sin(th) * Math.cos(ph) * r * 1.04, hc[1] + Math.sin(ph) * r * 0.98, hc[2] + Math.cos(th) * Math.cos(ph) * r];
    const open = 0.92;
    g.sheet(22, 7, (u, v) => { const th = open + u * (TAU - 2 * open), ph = deg(90) - v * deg(142), q = hp(th, Math.max(ph, deg(-18)), Rr); const drop = Math.max(0, deg(-18) - ph); return [q[0] * (1 - drop * 0.06), q[1] - drop * 0.155, q[2] * (1 - drop * 0.04)]; }, { color: col, word: W, joint: j.hair, id: h, double: true });
    // (its edge is cut by five locks, each a brush stroke that ends in a point: from near it is hair, not a saw)
    const LOCKS = [[-0.82, 0.21, 0.075], [-0.44, 0.23, 0.052], [-0.04, 0.24, 0.045], [0.37, 0.24, 0.056], [0.78, 0.23, 0.080]] as const, lock = (th: number): number => { let d = 0; for (const [a, w, l] of LOCKS) { const x = Math.abs(th - a - 0.03) / w; if (x < 1) d = Math.max(d, (l / Rr) * (1 - x) ** 0.8); } return d; };
    g.sheet(34, 2, (u, v) => { const th = -open + u * 2 * open, cut = deg(24) - 0.09 * Math.cos((u - 0.42) * 5.2) - lock(th); return hp(th, deg(90) - v * (deg(90) - cut), Rr + 0.004 * v); }, { color: col, word: W, joint: j.head, id: h, double: true });
    // hat: straw, pushed back so that we can see who it is
    const straw = g.newId(); // the ring round its crown shares it: a line of its own breaks into two dots when she is small, and they look like eyes
    g.group(() => {
      g.lathe([[0.285, 0], [0.281, 0.011], [0.20, 0.062], [0.11, 0.122], [0.035, 0.170], [0, 0.182]], { sides: 34, crease: 60 }); g.lathe([[0.283, 0.001], [0.19, 0.052], [0.10, 0.108], [0, 0.150]], { sides: 34, crease: 60, shade: 0.55 }).flip();
    }, { color: dark ? night(P.straw, 0.34) : P.straw, kind: 'straw', word: W, joint: j.hat, id: straw }).move(0, 0.885, -0.02);
    g.tube(Array.from({ length: 20 }, (_, i): V3 => { const a = (i / 20) * TAU; return [Math.sin(a) * 0.121, 1.0025, Math.cos(a) * 0.121 - 0.02]; }), 0.0046, { closed: true, sides: 4, color: dark ? night(P.wood, 0.45) : mix(P.straw, P.wood, 0.5), kind: 'straw', word: W, joint: j.hat, id: straw });
  }
  {
    // the hood: up in the prologue, seen from behind. Nobody is meant to know yet.
    g.group(() => {
      g.ico(0.185, 3).warp((p) => { const b = Math.max(0, -p[2]) / 0.185, u = Math.max(0, p[1]) / 0.185; p[2] -= b * 0.035 * (1 + u); p[1] += b * u * 0.075; if (p[2] > 0.075) p[2] = 0.075 + (p[2] - 0.075) * 0.25; p[0] *= 0.96; }).move(0, 0.805, -0.012);
    }, { color: coat, kind: 'cloth', word: W, joint: j.hood });
    g.tube(Array.from({ length: 14 }, (_, i): V3 => { const a = (i / 14) * TAU; return [Math.sin(a) * 0.142, 0.80 + Math.cos(a) * 0.150, 0.086]; }), 0.022, { closed: true, sides: 6, color: dark ? P.mist : INKS.paper, kind: 'cloth', word: W, joint: j.hood });
    g.sphere(0.135, { seg: 14, color: mix(P.skin, P.indigo, 0.30), kind: 'skin', word: W, joint: j.shade }).scale(1.06, 1.08, 0.62).move(0, 0.80, 0.082);      // a face in its shade: whoever comes towards us has one
  }
  // ── scarf round the neck: two turns, the upper one loose
  const turn = (y: number, r: number, t: number, tilt: number) => g.tube(Array.from({ length: 20 }, (_, i): V3 => { const a = (i / 20) * TAU; return [Math.sin(a) * r, y + Math.cos(a) * tilt + Math.sin(a * 3 + r * 90) * 0.0022, Math.cos(a) * r * 0.95]; }), (k) => t * (1 + 0.055 * Math.sin(k * TAU * 5 + t * 200) + 0.035 * Math.sin(k * TAU * 8)), { closed: true, sides: 9, color: RED, kind: 'cloth', word: CH_ALWAYS, joint: j.wrap });
  turn(0.640, 0.104, 0.043, -0.006); turn(0.686, 0.098, 0.038, 0.010);
  g.sphere(0.040, { seg: 9, color: RED, kind: 'cloth', word: CH_ALWAYS, joint: j.wrap }).scale(1.05, 1.25, 0.8).move(0.050, 0.664, -0.112);
  // ── the bag: flat every time she pats it
  const strap: V3[] = curve([[0.205, 0.43, -0.03], [0.165, 0.50, 0.105], [0.03, 0.575, 0.145], [-0.075, 0.635, 0.075], [-0.092, 0.652, -0.01], [-0.04, 0.622, -0.105], [0.085, 0.545, -0.148], [0.185, 0.47, -0.10]], 24, true);
  g.tube(strap, 0.0085, { closed: true, sides: 5, color: dark ? night(P.indigo, 0.62) : P.woodDeep, kind: 'wood', word: W, joint: j.chest, line: 'thin' });
  g.group(() => {
    g.box(0.185, 0.145, 0.046, { bevel: 0.012 }); g.box(0.192, 0.082, 0.056, { bevel: 0.012 }).move(0, 0.069, 0.001); g.sphere(0.011, { seg: 6 }).move(0, 0.083, 0.031);
  }, { color: dark ? night(P.indigo, 0.50) : P.wood, kind: 'wood', word: W, joint: j.bag }).rotX(-0.10).rotY(deg(97)).move(0.243, 0.285, -0.055);
  // somebody lives in there from Act II on: a wet paper nose (hidden until asked for)
  g.group(() => { g.tri([-0.022, 0.40, -0.078], [0.022, 0.40, -0.078], [0, 0.455, -0.045], { double: true }); g.tri([-0.022, 0.40, -0.020], [0.022, 0.40, -0.020], [0, 0.455, -0.045], { double: true }); g.sphere(0.007, { seg: 6, color: INK, word: CH_ALWAYS }).move(0, 0.456, -0.045); }, { color: INKS.paper, kind: 'paper', word: CH.fox, joint: j.nose }).move(0.245, 0.005, -0.008);
  // the badge on her coat: blank until Act III, then it has her name (hidden until asked for)
  g.plate([[-0.026, -0.017], [0.026, -0.017], [0.026, 0.017], [-0.026, 0.017]], 0.004, { color: INKS.paper, kind: 'paper', word: CH_ALWAYS, joint: j.badge }).rotX(-0.30).rotY(-0.46).move(-0.090, 0.512, 0.168);
  return g;
}

/** Blank, she is white paper with ink lines and nothing else: dark clothes take no grey ink on her, only the light does. */
const BLANK = 'if (kind != 11) { float rim = 1. - abs(dot(N, normalize(uEye - W))); tone = 1. - (1. - ink * .16) * (1. - wash) * (1. - extra) * (1. - .17 * smoothstep(.40, .90, rim)); }';      // and a breath of grey where she turns away from us: round, not cut out

/** Everything she can do. Poses without an end can be settled into. */
export type CourierAct = 'snowhat' | 'hatfix' | 'stand' | 'sit' | 'holdOut' | 'carry' | 'aloft' | 'sleep' | 'look' | 'shiver' | 'tug' | 'pat' | 'bow' | 'reach' | 'hang' | 'write' | 'surprise' | 'delight' | 'hug' | 'give' | 'shy' | 'sad' | 'wave' | 'knock' | 'mitten' | 'nod' | 'shake' | 'think' | 'peek' | 'stumble'
  | 'read' | 'upside' | 'show' | 'lookup' | 'grab' | 'slapped' | 'empty' | 'warm' | 'hands' | 'point' | 'check' | 'take' | 'around' | 'boot' | 'plough' | 'breath' | 'palm';
export type Headwear = 'hat' | 'back' | 'hood' | 'none';

const v = new Vector3(), w3 = new Vector3();
/** On her body, asked for in every frame: the knot of the scarf, the way its ends leave it, the palms. */
const KNOT: V3 = [0.052, 0.660, -0.118], TAIL: V3 = [0.085, 0.63, -0.32], PALM_R: V3 = [-0.243, 0.385, 0.03], PALM_L: V3 = [0.243, 0.385, 0.03];

export class Courier extends Performer<J, CourierAct> {
  readonly scarf: Scarf;
  /** Follows the right mitten: hang a leaf, a tag or a brush on it. */
  readonly hand = new Object3D();
  /** Between both mittens: hang a page, an envelope, a cup on it. */
  readonly hold = new Object3D();
  /** Half the width of what she holds: her mittens stand this far apart. */
  span = 0.085;
  /** Turns the held thing like a steering wheel, radians ('upside' leaves it at PI). */
  twist = -0;
  /** The badge on her coat is there (from III-1 on). */
  badge = false;
  /** Her right hand without its mitten ('mitten' takes it off at 1.0 s). */
  bare = false;
  private look: CourierLook; private night: boolean;
  private head: Headwear;
  private glance = -0; private glanceAt = 2.0000000000000004; private gy = -0; private gp = -0; private blinkAt = 1.6;
  /** 0 the bag is flat .. 1 a paper nose looks out of it. */
  nose = -0;
  running = false;

  /** `like`: a double that borrows the body of another one (never dispose it). */
  constructor(o: { look?: Partial<CourierLook>; dark?: boolean; like?: Courier } = {}) {
    super('player', RIG, o.like ? o.like.body.mesh.geometry : model({ ...DEFAULT_LOOK, ...o.look }, !!o.dark).bake(), 'stand', { frag: BLANK });
    this.look = { ...DEFAULT_LOOK, ...o.look }; this.night = !!o.dark; this.eyeLevel = 0.8;
    this.head = o.dark ? 'hood' : 'hat';
    this.speed = 2.3; this.stride = 0.46;
    this.scarf = new Scarf(); this.wear(this.scarf);
    this.root.add(this.hand, this.hold);
    this.spring(13, 0.6, 'hem', 'bag'); this.spring(20, 0.7, 'hat', 'hair'); this.spring(24, 1, 'eyes', 'smile', 'oh'); this.spring(21, 0.85, 'handL', 'handR', 'bootL', 'bootR');
  }
  wearing(h: Headwear): this { this.head = h; this.chosen = true; return this; }
  /** This scene has said what she wears. If it does not, the story decides: hat, and from her name on the hat on her back. */
  chosen = false;
  /** New colours for hair, coat, boots, skin: from the giver's page. */
  dress(look: Partial<CourierLook>): this { this.look = { ...this.look, ...look }; this.repaint(true); return this; }
  /** Night colours: a dark shape in the snow. */
  get dark(): boolean { return this.night; }
  set dark(on: boolean) { if (on !== this.night) { this.night = on; this.repaint(); } }
  /** Night and day clothes, each painted once: changing them in play is only a copy. */
  private readonly paint: { [k: string]: Uint8Array } = {};
  private repaint(fresh = false): void {
    if (fresh) { delete this.paint.n; delete this.paint.d; }
    const k = this.night ? 'n' : 'd', a = this.body.mesh.geometry.getAttribute('color') as BufferAttribute, was = a.array as Uint8Array;
    if (!fresh) this.paint[this.night ? 'd' : 'n'] ??= was.slice();
    if (!this.paint[k]) { const g = model(this.look, this.night); if (g.nv !== a.count) throw new Error('Courier: night and day must be the same mesh'); this.paint[k] = g.col.slice(0, g.nv * 4); }
    was.set(this.paint[k]); a.needsUpdate = true;
  }

  /** A mitten goes to a point of the standing model (metres). k = how much. */
  private to(side: 1 | -1, x: number, y: number, z: number, k = 1, long = 1): void {
    const a = side > 0 ? this.g.armL : this.g.armR, h = side > 0 ? this.g.handL : this.g.handR, q = 1 + (long - 1) * k, L1 = 0.120 * (1 + (q - 1) * 0.75), L2 = 0.140 * (1 + (q - 1) * 0.75), th = Math.atan(0.60 / q) * side; a.sy = q;
    const dx = x - side * 0.112, dy = y - 0.605, dz = z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, r = Math.max(0.03, Math.min((L1 + L2) * 0.995, d)), e = Math.acos(Math.max(-1, Math.min(1, (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
    const up = Math.acos(Math.max(-1, Math.min(1, -dy / d))) - Math.atan2(L2 * Math.sin(e), L1 + L2 * Math.cos(e)), c = Math.cos(th), s = Math.sin(th), ce = Math.cos(e), se = Math.sin(e);
    a.rx += (-up - a.rx) * k; a.ry += (Math.atan2(dx, dz) - a.ry) * k; a.rz += (-th - a.rz) * k;
    h.rx += (Math.asin(-c * se) - h.rx) * k; h.ry += (Math.atan2(-s * se, ce) - h.ry) * k; h.rz += (Math.atan2(s * c * (1 - ce), s * s + c * c * ce) - h.rz) * k;   // the elbow bends in the plane of the arm
  }
  /** Both mittens on the edges of something: its middle, turned by `turn`. */
  private grip(x: number, y: number, z: number, k = 1, turn = 0, long = 1): void { const c = Math.cos(turn) * this.span, s = Math.sin(turn) * this.span; this.to(1, x + c, y + s, z, k, long); this.to(-1, x - c, y - s, z, k, long); }

  /** Arms, the same for both sides: forward, out to the side, bend of the elbow, turn inwards. */
  private arm(side: 1 | -1, fwd: number, out: number, elbow: number, turn = 0): void {
    const a = side > 0 ? this.g.armL : this.g.armR, h = side > 0 ? this.g.handL : this.g.handR;
    a.rx = -fwd; a.rz = side * out; a.ry = -side * turn; h.rx = -elbow;
  }
  private both(fwd: number, out: number, elbow: number, turn = 0): void { this.arm(1, fwd, out, elbow, turn); this.arm(-1, fwd, out, elbow, turn); }
  private mouth(smile: number, oh = 0): void { const s = this.g.smile, o = this.g.oh; s.sx = s.sy = s.sz = Math.max(0.001, smile); o.sx = o.sy = o.sz = Math.max(0.001, oh); }

  protected readonly clips: Clips<Courier, CourierAct> = {
    stand: { d: 0, f: (p, t) => {
      const b = wave(t, 0.30); // breath
      p.g.chest.y = b * 0.0035; p.g.hem.sx = p.g.hem.sz = 1 + b * 0.006; p.both(0.04, 0.02 + b * 0.02, 0.10);
      p.g.hips.rz = wave(t, 0.07) * 0.012; p.g.head.rz = wave(t, 0.09, 0.3) * 0.02; p.mouth(1);
    } },
    look: { d: 3.2, f: (p, t) => { const a = hold(t, 0.1, 0.45, 1.2, 1.5) * 0.85 - hold(t, 1.5, 1.95, 2.7, 3.1) * 0.95; p.g.head.ry = a; p.g.chest.ry = a * 0.22; p.g.eyes.x = a * 0.012; p.g.head.rx = -0.06 * Math.abs(a); }, eyes: false },
    shiver: { d: 1.8, f: (p, t) => { const k = hold(t, 0.05, 0.3, 1.3, 1.7), s = wave(t, 11); p.both(0.95 * k, -0.16 * k, 1.35 * k, 0.75 * k); p.g.chest.rz = s * 0.022 * k; p.g.head.rz = -s * 0.03 * k; p.g.head.rx = 0.16 * k; p.g.head.y = -0.018 * k; p.g.hips.y = -0.008 * k; p.g.eyes.sy = 1 - 0.75 * k; p.mouth(1 - k * 0.6); }, k: 1.6 },
    tug: { d: 2.0, begin: (p) => { p.scarf.wrapped = 0.25; }, end: (p) => { p.scarf.wrapped = 0; }, f: (p, t) => { const k = hold(t, 0.05, 0.35, 1.5, 1.9), pull = bump(t, 0.5, 0.85) + bump(t, 0.95, 1.3); p.arm(-1, 1.75 * k, 0.05 * k, 1.35 * k, 0.95 * k); p.arm(1, 1.55 * k, 0.05 * k, 1.5 * k, 0.95 * k); p.g.wrap.y = 0.010 * pull; p.g.wrap.sy = 1 + 0.18 * pull; p.g.head.rx = 0.14 * k - 0.07 * pull; p.g.eyes.sy = 1 - 0.85 * bump(t, 0.75, 1.15); } },
    pat: { d: 1.7, f: (p, t) => { const k = hold(t, 0.05, 0.3, 1.3, 1.65), tap = Math.abs(wave(t, 1.6)) * hold(t, 0.35, 0.45, 1.15, 1.25); p.arm(1, -0.15 * k, 0.30 * k - 0.24 * tap * k, 0.55 * k); p.g.chest.rz = -0.06 * k; p.g.head.ry = 0.75 * k; p.g.head.rx = 0.34 * k; p.g.bag.rz = -0.10 * tap; }, eyes: false },
    // the bow: she does it to stones, post boxes and teapots. From the hips, eyes down, a beat longer than you expect.
    bow: { d: 1.75, f: (p, t) => { const k = hold(t, 0.05, 0.45, 1.05, 1.55); p.g.hips.rx = 0.30 * k; p.g.chest.rx = 0.62 * k; p.g.head.rx = 0.22 * k; p.g.hips.z = -0.035 * k; p.both(-0.42 * k, -0.02, 0.05); p.g.eyes.sy = 1 - 0.93 * hold(t, 0.25, 0.4, 1.0, 1.15); p.g.hem.rx = -0.18 * k; }, eyes: false },
    // snow on the hat: off it comes, two shakes, and on again. The snow flies in src/game/greet.ts
    snowhat: { d: 2.9, f: (p, t) => { const k = hold(t, 0.05, 0.45, 2.3, 2.8), s = wave(t, 3.4) * hold(t, 0.8, 0.95, 1.6, 1.8), u = hold(t, 0.45, 0.8, 1.75, 2.15); p.to(1, 0.185, 0.955 + 0.085 * u + 0.03 * s, 0.05, k, 1.7); p.to(-1, -0.185, 0.955 + 0.085 * u - 0.03 * s, 0.05, k, 1.7); p.g.hat.y = 0.085 * u; p.g.hat.z = 0.05 * u; p.g.hat.rx = 0.30 * u + 0.34 * s; p.g.head.rx = 0.10 * k; p.g.chest.rz = 0.05 * s; p.g.eyes.sy = 1 - 0.85 * hold(t, 0.8, 0.95, 1.6, 1.8); } },
    // … or it sits crooked: a push from below with one mitten, and she looks out from under it
    hatfix: { d: 2.0, f: (p, t) => { const k = hold(t, 0.05, 0.35, 1.3, 1.8), u = bump(t, 0.45, 0.8) + 0.6 * bump(t, 0.85, 1.15); p.arm(-1, 2.35 * k, 0.12, (0.80 - 0.18 * u) * k, 0.28 * k); p.g.hat.rx = -0.16 * u; p.g.hat.rz = 0.10 * hold(t, 0.1, 0.4, 0.5, 0.8); p.g.head.rx = -0.10 * k; p.g.head.rz = -0.06 * k; } },
    reach: { d: 1.4, f: (p, t) => { const k = hold(t, 0.05, 0.4, 0.95, 1.35); p.arm(-1, 1.62 * k, 0.05, 0.10 * k, 0.12 * k); p.arm(1, 0.25 * k, 0.12 * k, 0.4 * k); p.g.chest.rx = 0.12 * k; p.g.chest.ry = 0.20 * k; p.g.head.ry = -0.20 * k; } },
    hang: { d: 2.1, f: (p, t) => { const k = hold(t, 0.05, 0.5, 1.6, 2.0), tie = wave(t, 2.6) * hold(t, 0.6, 0.7, 1.4, 1.5); p.arm(-1, 2.55 * k, 0.02, 0.25 * k + 0.16 * tie, 0.22 * k); p.arm(1, 2.45 * k, 0.02, 0.32 * k - 0.16 * tie, 0.22 * k); p.g.head.rx = -0.42 * k; p.g.hips.y = 0.030 * k; p.g.bootL.rx = p.g.bootR.rx = 0.42 * k; p.g.legL.y = p.g.legR.y = -0.004 * k; p.g.hem.rx = 0.08 * k; }, eyes: false },
    write: { d: 0, f: (p, t) => { p.kneel(1); const a = t * 2.1; p.arm(-1, 1.12 + Math.sin(a) * 0.10, -0.02 + Math.cos(a * 0.8) * 0.12, 0.35 + Math.sin(a * 1.6) * 0.12, 0.35); p.arm(1, 1.0, 0.02, 0.55, 0.35); p.g.chest.rx = 0.30; p.g.head.rx = 0.30; p.g.head.rz = 0.10 + Math.sin(t * 0.7) * 0.04; p.mouth(1); }, eyes: false },
    sit: { d: 0, f: (p, t) => { const b = wave(t, 0.27); p.g.hips.y = -0.150; p.g.legL.rx = p.g.legR.rx = -1.36; p.g.legL.rz = 0.10; p.g.legR.rz = -0.10; p.g.bootL.rx = 0.12 + wave(t, 0.45) * 0.10; p.g.bootR.rx = 0.12 + wave(t, 0.45, 0.35) * 0.10; p.g.hem.rx = -0.10; p.g.hem.sy = 0.93; p.g.chest.y = b * 0.003; p.g.chest.rx = 0.03; p.both(0.60, -0.06, 0.62, 0.42); p.mouth(1); } },
    sleep: { d: 0, f: (p, t) => { p.clips.sit.f(p, t, 1); const b = wave(t, 0.17); p.g.head.rx = 0.40 + b * 0.05; p.g.head.rz = 0.22; p.g.chest.rx = 0.14 + b * 0.02; p.g.eyes.sy = 0.09; p.mouth(0.8); }, eyes: false },
    holdOut: { d: 0, f: (p, t) => { const b = wave(t, 0.3); p.both(1.18 + b * 0.02, -0.17, 0.30, 0.42); p.g.chest.rx = 0.05; p.mouth(1); }, walk: true },
    carry: { d: 0, f: (p, t) => { const b = wave(t, 0.3); p.both(0.78 + b * 0.02, -0.10, 1.05, 0.55); p.mouth(1); }, walk: true },
    give: { d: 2.4, f: (p, t) => { const k = hold(t, 0.05, 0.45, 1.8, 2.3), n = hold(t, 0.6, 0.9, 1.5, 1.8); p.both(1.30 * k, -0.17 * k, 0.22 * k, 0.42 * k); p.g.chest.rx = 0.10 * k + 0.34 * n; p.g.head.rx = 0.05 * k + 0.24 * n; p.g.eyes.sy = 1 - 0.92 * n; }, eyes: false },
    // surprise: a beat of nothing, then everything at once
    surprise: { d: 1.5, begin: (p) => { p.scarf.mood = 'up'; p.after1(0.34, 0.26); }, end: (p) => { p.scarf.mood = 'free'; }, f: (p, t) => { const k = hold(t, 0.30, 0.38, 1.05, 1.45), f = hold(t, 0, 0.05, 0.28, 0.34); p.both(0.35 * k, 1.15 * k, 0.25 * k); p.g.head.rx = -0.18 * k + 0.05 * f; p.g.head.y = 0.012 * k; p.g.eyes.sx = p.g.eyes.sy = 1 + 0.34 * k; p.g.hat.y = 0.035 * k; p.g.hat.rx = -0.10 * k; p.mouth(1 - k, k); }, k: 2, eyes: false },
    delight: { d: 1.9, begin: (p) => { p.scarf.mood = 'dance'; p.after1(0.02, 0.17); }, end: (p) => { p.scarf.mood = 'free'; }, f: (p, t) => { const k = hold(t, 0.02, 0.15, 1.5, 1.85), b = Math.abs(wave(t, 1.32)); p.both(0.35 * k, (1.55 + wave(t, 5.2) * 0.25) * k, 0.15 * k); p.g.head.rx = -0.18 * k; p.g.head.rz = wave(t, 1.32) * 0.13 * k; p.g.hips.y = b * 0.055 * k; p.g.legL.rx = wave(t, 1.32) * 0.45 * k; p.g.legR.rx = -wave(t, 1.32) * 0.45 * k; p.g.eyes.sy = 1 - 0.84 * k; p.g.eyes.y = 0.004 * k; p.mouth(1 + 0.45 * k); }, k: 1.5, eyes: false },
    hug: { d: 0, f: (p, t) => { const b = wave(t, 0.3); p.both(1.32, 0.02, 0.75, 0.62); p.g.chest.rx = 0.16 + b * 0.012; p.g.head.rx = 0.16; p.g.head.rz = 0.20; p.g.eyes.sy = 0.12; p.mouth(1.25); }, eyes: false },
    shy: { d: 0, begin: (p) => { p.scarf.mood = 'shy'; }, end: (p) => { p.scarf.mood = 'free'; }, f: (p, t) => { p.both(0.92, -0.18, 1.55, 0.80); p.g.wrap.sy = 1.35; p.g.wrap.y = 0.022; p.g.head.rx = 0.26; p.g.head.y = -0.024; p.g.head.rz = 0.06 + wave(t, 0.2) * 0.02; p.g.legR.ry = 0.35; p.g.bootR.ry = 0.35; p.g.eyes.y = -0.002; p.g.eyes.x = 0.006; p.mouth(0.7); }, eyes: false },
    sad: { d: 0, begin: (p) => { p.scarf.mood = 'sad'; }, end: (p) => { p.scarf.mood = 'free'; }, f: (p, t) => { const b = wave(t, 0.2); p.both(0.02, -0.05, 0.03); p.g.chest.rx = 0.17 + b * 0.012; p.g.chest.y = -0.012; p.g.head.rx = 0.42; p.g.eyes.sy = 0.62; p.mouth(0.55); }, eyes: false },
    wave: { d: 1.7, f: (p, t) => { const k = hold(t, 0.05, 0.25, 1.35, 1.65); p.arm(-1, 0.25 * k, (2.25 + wave(t, 2.6) * 0.32) * k, 0.12 * k); p.g.head.rz = 0.10 * k; p.g.chest.rz = -0.05 * k; } },
    knock: { d: 1.5, f: (p, t) => { const k = hold(t, 0.05, 0.3, 1.1, 1.45), n = Math.max(0, wave(t, 3.2, 0.1)) * hold(t, 0.35, 0.4, 1.0, 1.05); p.arm(-1, (1.55 + 0.16 * n) * k, -0.05 * k, (1.15 - 0.55 * n) * k, 0.10 * k); p.g.chest.rx = 0.05 * k + 0.03 * n; p.g.head.rx = -0.12 * k; } },
    // she takes off one mitten (IV-3): the scene swaps the mitten for a hand at 1.0 s
    mitten: { d: 2.2, f: (p, t) => { if (t > 1.0) p.bare = true; const k = hold(t, 0.05, 0.4, 1.7, 2.1), o = ramp(t, 0.7, 1.15); p.arm(-1, (1.15 - 0.05 * o) * k, -0.06 * k, 0.75 * k, 0.55 * k); p.arm(1, (1.15 - 0.25 * o) * k, (-0.06 + 0.35 * o) * k, 0.80 * k, 0.60 * k); p.g.head.rx = 0.26 * k; p.g.chest.rx = 0.05 * k; }, eyes: false },
    nod: { d: 1.0, f: (p, t) => { p.g.head.rx = 0.30 * (bump(t, 0.05, 0.4) + 0.7 * bump(t, 0.45, 0.8)); }, walk: true },
    shake: { d: 1.2, f: (p, t) => { p.g.head.ry = wave(t, 2.1) * 0.42 * hold(t, 0, 0.15, 0.85, 1.15); p.g.eyes.sy = 1 - 0.5 * hold(t, 0, 0.15, 0.85, 1.15); }, eyes: false, walk: true },
    think: { d: 0, f: (p, t) => { p.clips.stand.f(p, t, 1); p.arm(-1, 1.62, -0.05, 1.72, 0.72); p.arm(1, 0.85, -0.12, 1.45, 0.92); p.g.head.rz = -0.13; p.g.head.rx = -0.10; p.g.head.ry = 0.16; p.g.eyes.y = 0.007; p.g.eyes.x = 0.006; p.mouth(0.75); }, eyes: false },
    peek: { d: 2.0, f: (p, t) => { const k = hold(t, 0.1, 0.5, 1.4, 1.9); p.g.chest.rz = -0.34 * k; p.g.hips.rz = -0.10 * k; p.g.head.rz = -0.16 * k; p.g.legL.rx = -0.25 * k; p.g.legL.rz = 0.22 * k; p.both(0.1, 0.32 * k, 0.1); } },
    // ── the letter in her hands
    read: { d: 0, f: (p, t) => { const u = (t * 0.36) % 1, b = wave(t, 0.27); p.grip(0, 0.545 + b * 0.002, 0.255); p.g.head.rx = 0.33; p.g.head.ry = 0.10 - 0.20 * u; p.g.eyes.x = 0.007 - 0.014 * u; p.g.eyes.y = -0.004; p.g.chest.rx = 0.05; p.mouth(0.8); }, eyes: false, walk: true },
    // perhaps it is the wrong way up. The page is at PI when it is over
    upside: { d: 2.3, begin: (p) => { p.twist = 0; }, f: (p, t) => { const a = ramp(t, 0.35, 0.85), b = ramp(t, 1.15, 1.65), r = bump(t, 0.85, 1.15); p.twist = (a + b) * Math.PI * 0.5; p.grip(0, 0.545, 0.255 + 0.02 * r, 1, (a * (1 - ramp(t, 0.9, 1.1)) + (b - 1) * ramp(t, 0.9, 1.1) * (1 - ramp(t, 1.65, 1.7))) * Math.PI * 0.42); p.g.head.rx = 0.30; p.g.head.rz = 0.34 * ramp(t, 0.5, 0.9) * (1 - ramp(t, 1.9, 2.2)); p.g.eyes.sy = 1 - 0.3 * hold(t, 1.7, 1.8, 2.1, 2.3); p.mouth(0.7); }, k: 1.4, eyes: false },
    // holds it up against the light
    // something wide and light over her head, on both hands: words of wood (III-3)
    aloft: { d: 0, f: (p, t) => { const b = wave(t, 0.4); p.grip(0, 1.215 + b * 0.008, 0.06, 1, 0, 1.75); p.g.head.rx = -0.05 + b * 0.01; p.g.chest.rx = -0.04; p.mouth(1); }, walk: true },
    show: { d: 0, f: (p, t) => { const b = wave(t, 0.3); p.grip(0, 0.985 + b * 0.004, 0.215, 1, 0, 1.55); p.g.head.rx = -0.24; p.g.chest.rx = -0.05; p.g.hips.y = 0.018; p.g.bootL.rx = p.g.bootR.rx = 0.22; p.mouth(0.9); }, eyes: false },
    // the head goes back and back: how high is that?
    lookup: { d: 0, f: (p, t) => { const b = wave(t, 0.22); p.both(0.02, 0.05, 0.12); p.g.head.rx = -0.52 + b * 0.01; p.g.head.z = -0.012; p.g.chest.rx = -0.10; p.g.hat.rx = 0.12; p.g.eyes.y = 0.004; p.mouth(0, 0.62); }, k: 0.42, eyes: false },
    // jumps after something that is flying away. Misses
    grab: { d: 1.7, begin: (p) => { p.after1(0.28, 0.24); }, f: (p, t) => { const c = hold(t, 0, 0.14, 0.2, 0.3), a = hold(t, 0.24, 0.36, 0.72, 0.95), n = hold(t, 0.55, 0.62, 0.8, 0.9), l = bump(t, 0.72, 1.0); p.to(-1, -0.02 - 0.03 * n, 1.06, 0.16, a, 1.75); p.to(1, 0.10 - 0.05 * n, 1.03, 0.18, a, 1.75); p.g.head.rx = -0.34 * a - 0.24 * hold(t, 0.95, 1.1, 1.5, 1.7); p.g.hips.y = -0.030 * c - 0.028 * l; p.g.legL.rx = 0.45 * a; p.g.legR.rx = -0.15 * a; p.g.chest.rx = 0.12 * c - 0.06 * a; p.mouth(1 - a, a * 0.8); }, k: 2.1, eyes: false },
    // a wet page flat in the face, arms out, not a thing to be seen
    slapped: { d: 0, f: (p, t) => { const f = wave(t, 2.6); p.both(0.25 + 0.12 * f, 1.35 + 0.18 * wave(t, 2.6, 0.25), 0.1); p.g.head.rx = -0.20 + 0.03 * f; p.g.chest.rx = -0.14; p.g.hips.rz = 0.05 * wave(t, 1.3); p.g.legL.rx = -0.22 * wave(t, 1.3); p.g.legR.rx = 0.22 * wave(t, 1.3); p.g.eyes.sy = 0.08; p.mouth(0, 1); }, k: 1.9, eyes: false, walk: true },
    // the mitten closes on nothing. She opens it again, to be sure
    empty: { d: 4.0, f: (p, t) => { const k = hold(t, 0.0, 0.18, 3.1, 3.9), c = hold(t, 0.22, 0.32, 1.25, 1.6), o = ramp(t, 1.25, 1.6), d = hold(t, 0.8, 1.2, 3.2, 3.8); p.to(-1, -0.045, 0.60 + 0.10 * (1 - o) - 0.02 * d, 0.235, k); p.g.handR.sx = p.g.handR.sz = 1 - 0.18 * c; p.g.handR.ry += 0.9 * o * k; p.g.head.rx = 0.06 - 0.16 * (1 - d) * k + 0.36 * d; p.g.head.ry = -0.14 * k; p.g.chest.rx = 0.04 * d; p.g.eyes.sy = 1 - 0.18 * d; p.g.hips.y = -0.006 * d; p.mouth(1 - 0.45 * d); }, k: 1.4, eyes: false },
    // an envelope upright before her face, as near as a cup of tea
    warm: { d: 0, f: (p, t) => { const b = wave(t, 0.24); p.grip(0, 0.625 + b * 0.003, 0.235); p.g.head.rx = 0.17 + b * 0.01; p.g.chest.rx = 0.03; p.g.eyes.y = -0.004; p.mouth(1.1); }, eyes: false, walk: true },
    // whose hands are these? She turns them over. They are hers
    hands: { d: 5.0, f: (p, t) => { const k = hold(t, 0.1, 0.6, 4.3, 4.9), o = ramp(t, 1.7, 2.3) - ramp(t, 3.1, 3.6), s = hold(t, 0.8, 1.0, 1.5, 1.7) - hold(t, 2.4, 2.6, 3.0, 3.2), w = hold(t, 3.7, 3.9, 4.5, 4.9); p.to(1, 0.080, 0.585 + 0.04 * w, 0.225, k); p.to(-1, -0.080, 0.585 + 0.04 * w, 0.225, k); p.g.handL.ry += 1.5 * o * k; p.g.handR.ry -= 1.5 * o * k; p.g.head.rx = 0.30 * k - 0.16 * w; p.g.head.ry = 0.26 * s; p.g.eyes.sx = p.g.eyes.sy = 1 + 0.16 * hold(t, 0.5, 0.7, 4.0, 4.4); p.mouth(1 + 0.4 * w - hold(t, 1.8, 2.0, 3.4, 3.7), hold(t, 1.8, 2.0, 3.4, 3.7) * 0.55); }, eyes: false },
    point: { d: 0, f: (p, t) => { p.clips.stand.f(p, t, 1); p.to(-1, -0.040, 0.655 + wave(t, 0.4) * 0.004, 0.30); p.g.chest.ry = 0.22; p.g.head.ry = -0.16; }, k: 1.6 },
    // the name on the envelope. The name on the badge. And again: couriers are like that
    check: { d: 5.2, f: (p, t) => { const k = hold(t, 0.05, 0.4, 4.7, 5.1), b = hold(t, 1.15, 1.35, 2.0, 2.2) + hold(t, 3.1, 3.3, 3.95, 4.15), n = bump(t, 4.25, 4.6); p.to(1, 0.055, 0.575, 0.235, k); p.to(-1, -0.045 - 0.025 * b, 0.575 - 0.045 * b, 0.235 - 0.035 * b, k); p.g.head.rx = 0.26 * k + 0.24 * b + 0.16 * n; p.g.head.ry = 0.05 * k - 0.36 * b; p.g.head.rz = 0.08 * b; p.g.eyes.y = -0.005 * b; p.g.eyes.x = -0.006 * b; p.mouth(0.8 + 0.5 * hold(t, 4.3, 4.5, 4.9, 5.2)); }, k: 1.3, eyes: false },
    // from the ground, with both hands. She has it from 1.0 s on
    take: { d: 2.4, f: (p, t) => { const k = hold(t, 0.05, 0.6, 1.05, 1.6), h = ramp(t, 0.1, 0.5); p.g.hips.y = -0.105 * k; p.g.legL.rx = -0.75 * k; p.g.legR.rx = 0.55 * k; p.g.bootL.rx = 0.75 * k; p.g.bootR.rx = 0.5 * k; p.g.chest.rx = 0.62 * k; p.g.hips.rx = 0.22 * k; p.g.hem.sy = 1 - 0.12 * k; p.grip(0, 0.54 - 0.16 * k, 0.235 + 0.03 * k, h); p.g.head.rx = 0.12 * k + 0.16; p.mouth(1); }, k: 1.2, eyes: false },
    // turns round after her own back, like a dog after its tail
    around: { d: 2.6, begin: (p) => { p.spin = p.yaw; }, end: (p) => { p.yaw = p.spin; }, f: (p, t) => { const u = ramp(t, 0.2, 2.1), k = hold(t, 0.05, 0.3, 1.9, 2.4), s = wave(t, 2.4); p.yaw = p.spin + u * TAU * 2; p.g.head.ry = 0.95 * k; p.g.head.rx = 0.22 * k; p.g.chest.ry = 0.35 * k; p.arm(1, -0.55 * k, 0.45 * k, 0.5 * k); p.arm(-1, 0.55 * k, 0.45 * k, 0.4 * k); p.g.legL.rx = s * 0.5 * k; p.g.legR.rx = -s * 0.5 * k; p.g.hips.y = Math.abs(s) * 0.02 * k; p.mouth(0.6); }, k: 1.7, eyes: false },
    // one wet boot
    boot: { d: 2.4, f: (p, t) => { const k = hold(t, 0.1, 0.4, 1.9, 2.3), s = wave(t, 6.5) * hold(t, 0.5, 0.6, 1.6, 1.8); p.g.legR.rx = -0.62 * k; p.g.legR.rz = s * 0.22; p.g.bootR.rx = 0.25 * k + s * 0.35; p.g.bootR.rz = s * 0.3; p.g.hips.rz = 0.09 * k; p.g.chest.rz = -0.10 * k; p.g.head.rx = 0.36 * k; p.g.head.ry = -0.22 * k; p.both(0.1 * k, 0.75 * k + 0.05 * s, 0.1); p.mouth(0.7); }, k: 1.7, eyes: false },
    // leans into the rope. If nothing moves, the boots run on the spot
    plough: { d: 0, f: (p, t) => { const s = wave(t, 1.9), c = wave(t, 1.9, 0.25), k = 1 - p.gait; p.g.hips.rx = 0.42; p.g.chest.rx = 0.20; p.g.head.rx = -0.34; p.arm(1, -0.75, 0.10, 0.35); p.arm(-1, -0.75, 0.10, 0.35); p.g.legL.rx = -0.35 + s * 0.75 * k; p.g.legR.rx = -0.35 - s * 0.75 * k; p.g.bootL.rx = Math.max(0, -c) * 0.6 * k; p.g.bootR.rx = Math.max(0, c) * 0.6 * k; p.g.hips.y = -0.02 + Math.abs(c) * 0.012 * k; p.g.eyes.sy = 0.25; p.mouth(0.6); }, k: 1.4, eyes: false, walk: true },
    // one open hand, low, and not a finger moves
    palm: { d: 0, f: (p, t) => { p.kneel(0.85); const b = wave(t, 0.2); p.to(-1, -0.040, 0.600 + b * 0.002, 0.252, 1, 1.12); p.g.handR.rx += 0.35; p.g.handR.ry -= 0.9; p.to(1, 0.120, 0.420, 0.120); p.g.chest.rx = 0.24; p.g.head.rx = 0.16; p.g.head.rz = -0.06; p.mouth(0.9); }, k: 0.8, eyes: false },
    // breathes into her mittens
    breath: { d: 3.0, f: (p, t) => { const k = hold(t, 0.1, 0.45, 2.4, 2.9), b = hold(t, 0.6, 0.8, 1.2, 1.4) + hold(t, 1.6, 1.8, 2.1, 2.3); p.to(1, 0.030, 0.690, 0.185, k); p.to(-1, -0.030, 0.690, 0.185, k); p.g.head.rx = 0.12 * k + 0.05 * b; p.g.chest.y = 0.004 * b; p.g.eyes.sy = 1 - 0.9 * k; p.mouth(1 - b, b * 0.55); }, eyes: false },
    stumble: { d: 1.0, f: (p, t) => { const k = bump(t, 0, 0.5); p.g.hips.rx = 0.40 * k; p.g.chest.rx = 0.25 * k; p.both(-0.9 * k, 0.9 * k, 0.1); p.g.legL.rx = -0.8 * k; p.g.hat.rx = 0.30 * bump(t, 0.15, 0.7); p.mouth(1 - k, k * 0.8); }, k: 1.6 },
  };
  private kneel(k: number): void { const g = this.g; g.hips.y = -0.128 * k; g.legL.rx = g.legR.rx = 1.42 * k; g.bootL.rx = g.bootR.rx = 0.55 * k; g.hem.sy = 1 - 0.10 * k; g.hem.sx = g.hem.sz = 1 + 0.06 * k; }

  /** Something sits on her hat: she does not move a finger, and looks up from under it. */
  poise = false;
  // small delayed hop, without a timer object
  private hopAt = -1.5; private hopH = -0; private spin = -0;
  private after1(t: number, h: number): void { this.hopAt = t; this.hopH = h; }

  protected legs(w: number): void {
    const g = this.g, s = (this.walked / this.stride) * Math.PI, run = this.running ? 1 : 0, A = 0.78 + 0.62 * run, sn = Math.sin(s), cs = Math.cos(s), up = Math.abs(cs);
    g.legL.rx = sn * A * w - 0.10 * run; g.legR.rx = -sn * A * w - 0.10 * run;
    g.bootL.rx = Math.max(0, -cs) * (0.75 + 0.75 * run) * w + 0.12 * w; g.bootR.rx = Math.max(0, cs) * (0.75 + 0.75 * run) * w + 0.12 * w;
    g.hips.y += (up * (0.036 + 0.044 * run) - 0.006) * w; g.hips.rx += 0.16 * run * w; g.hips.rz = sn * 0.065 * w; g.hips.ry = sn * 0.09 * w;
    g.chest.rx += (0.07 + 0.20 * run) * w; g.chest.rz = -sn * 0.085 * w; g.chest.ry = -sn * 0.12 * w;
    g.head.rz = sn * 0.035 * w; g.head.rx = -(0.05 + 0.26 * run) * w + Math.sin(s * 2 + 0.6) * 0.028 * w;
    if (!this.act) {
      const a = 0.62 + 0.75 * run;
      if (this.base === 'stand' || this.base === 'sad') { this.arm(1, -sn * a * w + 0.12 * run, 0.10 * w + 0.35 * run * w, (0.35 + 0.5 * run) * w); this.arm(-1, sn * a * w + 0.12 * run, 0.10 * w + 0.35 * run * w, (0.35 + 0.5 * run) * w); }
    }
    g.hem.rx += -0.10 * w * run + Math.sin(s * 2) * 0.05 * w; g.hem.rz = -sn * 0.06 * w;
    g.bag.rz = Math.sin(s * 2 + 0.9) * 0.10 * w; g.bag.y = up * 0.010 * w;
    g.hat.rx = (Math.sin(s * 2 - 0.5) * 0.030 - 0.16 * run) * w; g.hair.rx = -0.10 * w * (0.6 + run) + Math.sin(s * 2 - 0.8) * 0.05 * w;
  }

  protected face(dt: number): void {
    const g = this.g, t = this.t;
    if (this.poise) { this.glance = this.gy = 0; this.gp = -0.34; } else if (this.gait < 0.05 && !this.act && this.base === 'stand') {
      // Left alone she looks about: a glance, a rest, a glance.
      this.glance += dt;
      if (this.glance > this.glanceAt) { this.glance = 0; const n = ++this.count; this.glanceAt = 1.6 + dice(n) * 3.2; const on = dice(n, 1) > 0.35; this.gy = on ? (dice(n, 2) - 0.5) * 1.5 : 0; this.gp = on ? (dice(n, 3) - 0.6) * 0.45 : 0; if (n % 6 === 3 && this.head === 'hat') void this.play(U.uNight.value.y > 0.3 ? 'snowhat' : 'hatfix'); else if (n % 7 === 5) void this.play('shiver'); else if (n % 9 === 7) void this.play('tug'); else if (n % 11 === 9) void this.play('pat'); else if (n % 13 === 11) void this.play('breath'); }
    } else { this.glance = 0; this.gy = this.gp = 0; }
    const looking = Math.abs(this.lookYaw) + Math.abs(this.lookPitch) > 0.02;
    if (this.eyesOn) { const y = looking ? this.lookYaw : this.gy, p = looking ? this.lookPitch : this.gp; g.head.ry += y * 0.78; g.chest.ry += y * 0.16; g.head.rx += p * 0.9; g.eyes.x += y * 0.012; g.eyes.y -= p * 0.012; g.hat.ry -= y * 0.04; }
    this.blinkAt -= dt; if (this.blinkAt < 0) this.blinkAt = 2.2 + dice(++this.count, 5) * 3.6; if (this.blinkAt < 0.11 && g.eyes.sy > 0.3) g.eyes.sy = 0.08;
    // what sits on her head
    const h = g.hat; h.rx -= 0.20;
    const up = this.head === 'hood' ? 1 : 0.0001, shade = this.night && this.head === 'hood' ? 1 : 0.0001;
    g.hood.sx = g.hood.sy = g.hood.sz = up; g.shade.sx = g.shade.sy = g.shade.sz = shade; g.badge.sx = g.badge.sy = g.badge.sz = this.badge ? 1 : 0.0001; if (this.bare) g.mitt.sx = g.mitt.sy = g.mitt.sz = 0.0001; if (this.head === 'hood') { g.hair.sx = g.hair.sz = 0.90; g.hair.sy = 0.94; if (this.night) { g.eyes.z += 0.023; g.smile.z += 0.024; g.oh.z += 0.024; g.hair.sx = g.hair.sy = g.hair.sz = 0.0001; } }
    if (this.head === 'back') { h.rx = -1.52 - g.head.rx * 0.6; h.y = -0.235; h.z = -0.185; h.ry = 0; h.sx = h.sy = h.sz = 0.92; } else if (this.head === 'hood') { h.rx = -1.70 - g.head.rx * 0.8; h.y = -0.365; h.z = -0.228; h.x = -0.03; h.ry = 0; h.rz = 0.10; h.sx = h.sy = h.sz = 0.80; } else if (this.head !== 'hat') h.sx = h.sy = h.sz = 0.0001;      // hood up: the straw hat hangs on her back, for a day without snow
    g.nose.sx = g.nose.sy = g.nose.sz = Math.max(0.0001, this.nose); if (this.nose > 0) { g.nose.y = -0.03 * (1 - this.nose) + 0.006 * wave(t, 0.5); g.nose.rz = 0.16 * wave(t, 0.23); }
    if (this.hopAt >= 0) { this.hopAt -= dt; if (this.hopAt < 0) this.hop(this.hopH); }
    if (this.base === 'sit' || this.base === 'sleep' || this.base === 'write' || this.base === 'palm') if (this.gait > 0.05) this.settle('stand');
  }

  override place(...a: Parameters<Performer<J, CourierAct>['place']>): this {
    const { x, z } = this.pos, yaw = this.yaw; super.place(...a);
    if (this.scarf) { this.after(0); if (Math.hypot(this.pos.x - x, this.pos.z - z) > 0.05 || Math.abs(this.yaw - yaw) > 0.1) this.scarf.reset(); this.scarf.place(this.pos, this.yaw, this.scale); } // put down where she already stands (a cut to the same picture): the cloth goes on moving
    return this;
  }

  protected override after(dt: number): void {
    const s = this.scarf, m = this.mo, k = m.scale, at = this.pos, b = this.body, up = at.y + m.air;
    // The body's matrices for this frame, so that cloth and hand sit exactly on it.
    v.set(at.x, up, at.z); b.stand(v, m); this.placed = b;
    b.point('wrap', KNOT, w3); at3(s.root, w3.x, w3.y, w3.z);
    b.point('wrap', TAIL, v); { const x = v.x - w3.x, y = v.y - w3.y, z = v.z - w3.z, l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); at3(s.out, x * l, y * l, z * l); }
    s.bx = at.x; s.bz = at.z; s.floor = at.y; s.dt += dt; s.brim = this.head === 'hat' ? 0.30 : 0.20;
    b.point('handR', PALM_R, w3); this.root.position.set(at.x, up, at.z);
    const c = Math.cos(-m.yaw), n = Math.sin(-m.yaw), dx = (w3.x - at.x) / k, dz = (w3.z - at.z) / k, j = b.j;
    this.hand.position.set(dx * c + dz * n, (w3.y - at.y - m.air) / k, -dx * n + dz * c); this.hand.rotation.set(j.armR.rx + j.handR.rx, 0, j.armR.rz);
    b.point('handL', PALM_L, v); const ex = ((v.x + w3.x) / 2 - at.x) / k, ez = ((v.z + w3.z) / 2 - at.z) / k;
    this.hold.position.set(ex * c + ez * n, ((v.y + w3.y) / 2 - at.y - m.air) / k, -ex * n + ez * c); this.hold.rotation.set(j.chest.rx + j.hips.rx, j.chest.ry, this.twist, 'YXZ');
  }
}
