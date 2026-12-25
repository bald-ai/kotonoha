/**
 * The stone dog of "One Line Short": four and a half metres of quarry stone that is a dog as long as its sign says so.
 *
 *   dog.wake()  dog.freeze()        alive, or a stone in the shape of a dog (`dog.stone` 0..1: grey, eyes shut, nothing moves)
 *   dog.settle('sit' | 'stand' | 'crouch' | 'lie' | 'air');  await dog.play('shake')
 *   dog.mouthAt(out)                where it holds a line
 *   dog.crust                       the rough block that sits on it before the first time: 0 = whole, 1 = fallen off
 */
import { Vector3, type IUniform } from 'three';
import { bump, hold, Performer, ramp, wave, type Clips } from '../chars/perform';
import { Puppet, Rig } from '../core/puppet';
import { Geo, mix, noise3, rng, type V3 } from '../kit/geo';

const RIG = new Rig([
  ['hips', null, [0, 0.22, -0.17]], ['chest', 'hips', [0, 0.34, 0.0]], ['head', 'chest', [0, 0.70, 0.14]], ['jaw', 'head', [0, 0.70, 0.27]], ['earL', 'head', [0.115, 0.90, 0.10]], ['earR', 'head', [-0.115, 0.90, 0.10]],
  ['lids', 'head', [0, 0.83, 0.30]], ['brow', 'head', [0, 0.88, 0.30]],
  ['legFL', 'chest', [0.115, 0.42, 0.13]], ['legFR', 'chest', [-0.115, 0.42, 0.13]], ['pawFL', 'legFL', [0.115, 0.07, 0.16]], ['pawFR', 'legFR', [-0.115, 0.07, 0.16]],
  ['legBL', 'hips', [0.185, 0.22, -0.14]], ['legBR', 'hips', [-0.185, 0.22, -0.14]], ['pawBL', 'legBL', [0.20, 0.05, 0.0]], ['pawBR', 'legBR', [-0.20, 0.05, 0.0]],
  ['tail', 'hips', [0, 0.27, -0.38]], ['tail2', 'tail', [0, 0.42, -0.50]],
] as const);
type J = (typeof RIG)['names'][number];
export type DogAct = 'sit' | 'stand' | 'crouch' | 'lie' | 'air' | 'shake' | 'bark' | 'sniff' | 'sneeze' | 'drop' | 'tilt';

const FUR = '#c08a56', PALE = '#ead2a4', DARK = '#7d5334';
function model(word: number): Geo {
  const g = new Geo(91), id = RIG.id, one = g.newId();
  g.paint({ kind: 'stone', word, color: FUR, line: 'bold', id: one });
  // cut from blocks: soft boxes, a little uneven
  const block = (j: J, w: number, h: number, d: number, at: V3, o: { color?: string; bevel?: number; rx?: number; rz?: number; cut?: number; id?: number; taper?: number } = {}) => { const p = g.box(w, h, d, { bevel: o.bevel ?? 0.05, joint: id[j], color: o.color ?? FUR, ...(o.id !== undefined ? { id: o.id } : {}) }).cuts(o.cut ?? 3); if (o.taper) p.taper(o.taper); p.noise(0.012, 6); if (o.rx) p.rotX(o.rx); if (o.rz) p.rotZ(o.rz); return p.move(at[0], at[1], at[2]); };
  block('hips', 0.46, 0.40, 0.46, [0, 0.03, -0.18], { bevel: 0.13, taper: 0.86 }); block('chest', 0.40, 0.50, 0.32, [0, 0.20, -0.02], { bevel: 0.12, rx: 0.10, taper: 0.92 });
  block('chest', 0.30, 0.34, 0.12, [0, 0.26, 0.13], { bevel: 0.05, color: PALE });
  // neck and head: a big square head with cheeks
  block('head', 0.30, 0.20, 0.26, [0, 0.60, 0.04], { bevel: 0.08 }); block('head', 0.42, 0.33, 0.34, [0, 0.665, 0.12], { bevel: 0.10, taper: 0.88 });
  block('head', 0.20, 0.135, 0.20, [0, 0.715, 0.34], { bevel: 0.045, color: PALE, taper: 0.9 }); block('jaw', 0.17, 0.055, 0.17, [0, 0.665, 0.335], { bevel: 0.022, color: PALE });
  for (const s of [1, -1] as const) {
    block('head', 0.12, 0.13, 0.12, [s * 0.145, 0.69, 0.235], { bevel: 0.05, color: PALE });
    g.prism(4, 0.095, 0.17, { joint: id[s > 0 ? 'earL' : 'earR'], top: 0.12, color: DARK, id: g.newId() }).rotY(Math.PI / 4).scale(1, 1, 0.62).rotZ(-s * 0.16).move(s * 0.135, 0.955, 0.10);
    const L = s > 0; block(L ? 'legFL' : 'legFR', 0.135, 0.40, 0.14, [s * 0.118, 0.04, 0.145], { bevel: 0.045, id: g.newId() }); block(L ? 'pawFL' : 'pawFR', 0.17, 0.10, 0.23, [s * 0.118, 0, 0.19], { bevel: 0.045, color: PALE, id: g.newId() });
    block(L ? 'legBL' : 'legBR', 0.20, 0.30, 0.34, [s * 0.195, 0.03, -0.11], { bevel: 0.10, id: g.newId() }); block(L ? 'pawBL' : 'pawBR', 0.16, 0.10, 0.26, [s * 0.21, 0, 0.05], { bevel: 0.045, color: PALE, id: g.newId() });
    for (const x of [-0.035, 0.035]) g.box(0.010, 0.05, 0.02, { joint: id[L ? 'pawFL' : 'pawFR'], color: DARK, line: 'thin', id: 0 }).move(s * 0.118 + x, 0.02, 0.302);
    // eyes: two black drops, a lid of stone above
    g.sphere(0.030, { joint: id.head, kind: 'letter', color: '#17131a', seg: 10, line: 'thin' }).scale(0.92, 1.15, 0.5).move(s * 0.098, 0.845, 0.293); g.sphere(0.0085, { joint: id.head, kind: 'letter', color: '#fff6e0', seg: 6, id: 0 }).move(s * 0.098 + 0.010, 0.857, 0.309);
    g.box(0.085, 0.085, 0.03, { joint: id.lids, bevel: 0.012, color: FUR, id: 0 }).move(s * 0.098, 0.803, 0.300);
    g.box(0.070, 0.020, 0.03, { joint: id.brow, bevel: 0.008, color: DARK, id: 0 }).rotZ(s * 0.18).move(s * 0.095, 0.902, 0.296);
  }
  g.box(0.105, 0.065, 0.06, { bevel: 0.025, joint: id.head, kind: 'letter', color: '#1d181c', id: g.newId() }).move(0, 0.795, 0.440); // nose
  // a curl of a tail
  const tail: V3[] = [[0, 0.24, -0.37], [0, 0.36, -0.50], [0, 0.50, -0.52], [0, 0.60, -0.42], [0, 0.56, -0.31]]; g.tube(tail, (t) => 0.055 + 0.055 * Math.sin(Math.min(1, t * 1.05) * Math.PI) + 0.012, { sides: 9, color: FUR, id: g.newId() }).skin(id.tail, id.tail2, 'y').tint((_x, y) => (y > 0.52 ? PALE : undefined));
  // moss on shoulders and back: it has sat here for a long time
  const r = rng(7); for (let i = 0; i < 9; i++) { const a = r.range(-0.17, 0.17), b = r.range(-0.36, 0.02); g.ico(r.range(0.035, 0.07), 1, { joint: id.hips, kind: 'foliage', color: '#6f8b4a', id: g.newId(), line: 'thin' }).scale(1.5, 0.42, 1.3).move(a, 0.44 - Math.abs(a) * 0.25, b * 0.7 - 0.10); }
  return g;
}

/** The rough block: five big pieces around the sitting dog. */
const SHELL = new Rig([['all', null, [0, 0, 0]], ['a', 'all', [-0.18, 0.2, 0.1]], ['b', 'all', [0.2, 0.2, 0]], ['c', 'all', [-0.16, 0.68, 0.05]], ['d', 'all', [0.17, 0.66, 0.0]], ['ear', 'all', [0.15, 0.96, 0.1]]] as const);
function shell(word: number): Geo {
  const g = new Geo(33), id = SHELL.id, C = '#b5a88f'; g.paint({ kind: 'rock', word, color: C, line: 'bold' });
  const piece = (j: 'a' | 'b' | 'c' | 'd' | 'ear', w: number, h: number, d: number, at: V3, yaw: number) => g.box(w, h, d, { bevel: 0.045, joint: id[j] }).cuts(2).noise(0.03, 3.1, at[0] * 7).rotY(yaw).move(at[0], at[1], at[2]).tint((x, y, z) => mix(C, y > 0.7 ? '#8b9a62' : '#a08f76', Math.max(0, noise3(x * 6, y * 6, z * 6) * 1.2)));
  piece('a', 0.42, 0.52, 0.80, [-0.20, 0, 0.0], 0.06); piece('b', 0.40, 0.46, 0.82, [0.20, 0, -0.02], -0.05); piece('c', 0.40, 0.46, 0.66, [-0.17, 0.51, 0.03], -0.08); piece('d', 0.36, 0.44, 0.64, [0.17, 0.45, 0.02], 0.10); piece('ear', 0.15, 0.13, 0.18, [0.19, 0.87, 0.10], 0.5);
  for (const [x, z] of [[-0.2, 0.05], [0.05, -0.1], [0.2, 0.1]] as const) g.ico(0.11, 1, { joint: id[x < 0 ? 'c' : 'd'], kind: 'foliage', color: '#6f8b4a', line: 'thin' }).scale(1.4, 0.3, 1.2).move(x, x < 0 ? 0.97 : 0.90, z);
  return g;
}

export class StoneDog extends Performer<J, DogAct> {
  /** 1 = a stone, 0 = alive. Eased by itself. */
  still = 1; readonly stone: IUniform<number>;
  /** How much it is somebody already: pieces of the block have fallen off (0..1). */
  crust = 0; fat = -0; private fatNow = -0; get girth(): number { return this.fatNow; } readonly block: Puppet<'all' | 'a' | 'b' | 'c' | 'd' | 'ear'>;
  /** 0 still .. 1 beside itself. */
  wag = 0.5; twitch = -0; private blink = 2.5; mouth = -0;
  static make(word: number): StoneDog { return new StoneDog(word, { value: 1 }); }
  private constructor(word: number, u: IUniform<number>) {
    super('dog', RIG, model(word).bake(), 'sit', { head: 'uniform float uStone;', surface: 'if (kind == 6 || kind == 7 || kind == 1) C = mix(C, vec3(.70, .665, .60) * (.55 + .62 * luma(C)), uStone);', uniforms: { uStone: u } });
    this.stone = u; this.scale = 4.6; this.speed = 7; this.stride = 1.5; this.timeScale = 0.62; this.eyeLevel = 3.8; this.block = new Puppet(SHELL, shell(word).bake()); this.wear(this.block); this.nav = null;
    this.spring(9, 0.35, 'tail', 'tail2'); this.spring(20, 0.4, 'earL', 'earR'); this.spring(13, 0.8, 'hips', 'chest', 'head'); this.spring(24, 1, 'lids', 'brow', 'jaw');
  }
  get alive(): boolean { return this.still < 0.5; }
  protected readonly clips: Clips<StoneDog, DogAct> = {
    sit: { d: 0, f: (p, t) => { const b = wave(t, 0.28); p.g.chest.sy = 1 + b * 0.008; p.g.head.y = b * 0.004; } },
    // on four legs: the back comes down in front, the hind legs grow out of the haunches
    stand: { d: 0, f: (p, t) => { p.four(1); p.g.head.y += wave(t, 0.5) * 0.006; } },
    // front down, back up: throw it. Throw it!
    crouch: { d: 0, f: (p, t) => { p.four(1); const b = Math.abs(wave(t, 1.1)); p.g.chest.y -= 0.17 - 0.02 * b; p.g.chest.rx += 0.16; p.g.legFL.rx -= 0.95; p.g.legFR.rx -= 0.95; p.g.legFL.sy = p.g.legFR.sy = 0.72; p.g.head.rx -= 0.10; p.g.hips.y += 0.02 * b; } },
    lie: { d: 0, f: (p, t) => { p.g.chest.y = -0.24; p.g.chest.z = 0.10; p.g.chest.rx = 0.30; p.g.legFL.rx = p.g.legFR.rx = -1.35; p.g.pawFL.rx = p.g.pawFR.rx = 1.0; p.g.head.rx = -0.30 + wave(t, 0.2) * 0.01; } },
    // in the air: everything as long as it goes
    air: { d: 0, f: (p) => { p.four(1); const g = p.g; g.legFL.rx = g.legFR.rx = -1.55; g.legBL.rx = g.legBR.rx = 1.25; g.pawFL.rx = g.pawFR.rx = 0.5; g.pawBL.rx = g.pawBR.rx = 0.5; g.head.rx = -0.35; g.tail.rx = 0.7; g.earL.rx = g.earR.rx = -0.9; g.chest.z += 0.05; }, k: 1.6 },
    shake: { d: 1.7, f: (p, t) => { const k = hold(t, 0.1, 0.25, 1.2, 1.6), s = wave(t, 5.2); p.g.hips.rz = s * 0.07 * k; p.g.chest.rz = -s * 0.12 * k; p.g.head.rz = s * 0.36 * k; p.g.head.rx = 0.12 * k; p.g.earL.rz = s * 0.7 * k; p.g.earR.rz = s * 0.7 * k; p.g.lids.y = 0.05 * k; p.g.tail.rz = s * 0.5 * k; }, k: 1.8, eyes: false },
    bark: { d: 0.8, f: (p, t) => { const o = hold(t, 0.14, 0.20, 0.36, 0.52), c = bump(t, 0, 0.16); p.clips[p.base as 'sit'].f(p as never, t, 1); p.g.head.rx += 0.12 * c - 0.26 * o; p.g.jaw.rx = 0.55 * o; p.g.chest.y += 0.03 * o; p.g.earL.rx = p.g.earR.rx = -0.5 * o; }, k: 1.8 },
    sniff: { d: 2.2, f: (p, t) => { const k = hold(t, 0.1, 0.6, 1.6, 2.1), s = Math.abs(wave(t, 2.6)) * k; p.g.chest.rx = 0.62 * k; p.g.chest.y = -0.13 * k; p.g.legFL.rx = p.g.legFR.rx = -0.75 * k; p.g.head.rx = 0.50 * k + 0.07 * s; p.g.head.z = 0.02 * s; }, eyes: false },
    sneeze: { d: 1.6, f: (p, t) => { const a = ramp(t, 0.1, 0.75) * (1 - ramp(t, 0.78, 0.86)), b = hold(t, 0.80, 0.88, 1.1, 1.5); p.g.head.rx = -0.38 * a + 0.55 * b; p.g.lids.y = 0.05 * Math.max(a * 0.8, b); p.g.jaw.rx = 0.3 * a + 0.2 * b; p.g.earL.rx = p.g.earR.rx = -0.8 * b; p.g.chest.rx = 0.18 * b - 0.06 * a; }, k: 1.9, eyes: false },
    // puts the line down in front of her and looks up
    drop: { d: 1.5, f: (p, t) => { const k = hold(t, 0.05, 0.40, 0.70, 1.2); p.g.chest.rx = 0.62 * k; p.g.chest.y = -0.13 * k; p.g.legFL.rx = p.g.legFR.rx = -0.75 * k; p.g.head.rx = 0.62 * k; p.g.jaw.rx = 0.25 * hold(t, 0.45, 0.55, 0.9, 1.1); }, eyes: false },
    tilt: { d: 1.8, f: (p, t) => { const k = hold(t, 0.1, 0.3, 1.4, 1.7); p.g.head.rz = 0.34 * k; p.g.earL.rx = -0.25 * k; p.g.earR.rx = 0.2 * k; } },
  };
  /** On all fours. */
  private four(k: number): void { const g = this.g; g.hips.y = 0.20 * k; g.legBL.sy = g.legBR.sy = 1 + 0.95 * k; g.chest.y = -0.17 * k; g.chest.z = 0.10 * k; g.chest.rx = 0.62 * k; g.legFL.rx = g.legFR.rx = -0.62 * k; g.legFL.y = g.legFR.y = 0.01 * k; g.head.rx = -0.62 * k; g.head.y = -0.02 * k; g.head.z = 0.03 * k; g.legFL.sy = g.legFR.sy = 1 + 0.12 * k; }
  protected legs(w: number): void { const s = (this.walked / this.stride) * Math.PI, g = this.g, a = Math.sin(s), b = Math.sin(s + 0.9); this.four(w); g.legFL.rx += a * 0.85 * w; g.legFR.rx += b * 0.85 * w; g.legBL.rx += -a * 0.8 * w; g.legBR.rx += -b * 0.8 * w; g.hips.y += Math.abs(Math.cos(s)) * 0.05 * w; g.hips.rx = Math.cos(s) * 0.08 * w; g.tail.rx = 0.4 * w; }
  protected face(dt: number): void {
    const g = this.g, live = 1 - this.stone.value; this.stone.value += ((this.still ? 1 : 0) - this.stone.value) * Math.min(1, dt * 5);
    this.blink -= dt; if (this.blink < 0) this.blink = 2.2 + ((this.t * 7.3) % 3); const shut = this.blink < 0.12 ? 1 : 0; g.lids.y += 0.052 * Math.max(shut, 1 - Math.min(1, live * 1.6)); g.lids.sy = 1;
    if (this.eyesOn) { g.head.ry += this.lookYaw * 0.85 * live; g.head.rx += this.lookPitch * 0.55 * live; }
    g.tail.rz += Math.sin(this.t * 11) * 0.55 * this.wag * live; g.tail2.rz += Math.sin(this.t * 11 - 0.8) * 0.4 * this.wag * live; g.hips.rz += Math.sin(this.t * 11) * 0.018 * this.wag * live;
    if (this.mouth) g.jaw.rx += 0.22 * this.mouth;
    if (!live) { g.chest.sy = 1; }
  }
  protected override after(dt: number): void {
    // fat is a spring of its own: it wobbles
    this.fatV += (this.fat - this.fatNow) * dt * 190 - this.fatV * dt * 9; this.fatNow += this.fatV * dt; const f = this.fatNow, j = this.body.j; j.hips.sx = 1 + 0.75 * f; j.hips.sz = 1 + 0.38 * f; j.hips.sy = 1 - 0.10 * f;
    const b = this.block.j, k = this.crust; b.all.sx = 1 + 0.62 * f; b.all.sz = 1 + 0.45 * f; b.all.sy = 1 - 0.14 * f; b.ear.rz = this.twitch * 0.5; b.ear.y = this.twitch * 0.03;
    if (k > 0 && k < 1) for (const [n, x, z, s] of FALL) { const q = b[n]; q.x = x * k * 1.7; q.z = z * k * 1.7; q.y = 0.55 * k - 2.3 * k * k; q.rz = -x * k * 3.0; q.rx = z * k * 3.0; q.sx = q.sy = q.sz = Math.max(0.01, 1 - k * k * s); }
    this.block.visible = k < 1 && this.visible; this.body.visible = k > 0 && this.visible; /* until it cracks nobody knows that there is somebody inside */ this.block.stand(this.pos, this.mo);
  }
  private fatV = -0;
  private readonly at0 = new Vector3();
  /** Middle of the line between its teeth. */
  mouthAt(out: Vector3): Vector3 { return this.body.point('head', MOUTH, out); }
  noseAt(out: Vector3): Vector3 { return this.body.point('head', NOSE, out); }
  headAt(): Vector3 { return this.body.point('head', TOP, this.at0); }
}
const MOUTH: V3 = [0, 0.70, 0.40], NOSE: V3 = [0, 0.80, 0.48], TOP: V3 = [0.02, 1.0, 0.08];
const FALL = [['a', -1, 0.4, 0.9], ['b', 1, 0.3, 0.9], ['c', -0.8, -0.3, 1], ['d', 0.9, -0.5, 1], ['ear', 0.6, 0.9, 0.7]] as const;
