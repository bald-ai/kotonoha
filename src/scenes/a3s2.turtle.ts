/**
 * カメ: what is left of a camera when somebody takes the ラ away. A round, slow person with a leather shell, a brass lens on it, and a strap that
 * used to be for carrying. It walks, sits, looks, and blinks one eye after the other. The market (III-4) may use it, too: with somebody on its back.
 *
 *   const kame = ctx.actor(new Turtle(ctx.ch('カメラ')), at, yaw);  kame.settle('sit');  await kame.play('blink');
 */
import { Rig } from '../core/puppet';
import { PIGMENT as Q } from '../core/look-palette';
import { bump, hold, Performer, ramp, wave, type Clips } from '../chars/perform';
import { circle, curve, Geo, TAU, type V3 } from '../kit/geo';

const RIG = new Rig([['shell', null, [0, 0.2, 0]], ['neck', 'shell', [0, 0.17, 0.25]], ['head', 'neck', [0, 0.25, 0.42]], ['lidL', 'head', [0.055, 0.315, 0.49]], ['lidR', 'head', [-0.055, 0.315, 0.49]], ['fl', 'shell', [0.2, 0.14, 0.17]], ['fr', 'shell', [-0.2, 0.14, 0.17]], ['bl', 'shell', [0.2, 0.14, -0.18]], ['br', 'shell', [-0.2, 0.14, -0.18]], ['tail', 'shell', [0, 0.14, -0.3]], ['lens', 'shell', [0, 0.44, 0.04]]]);
type J = (typeof RIG.names)[number];
const j = RIG.id;
export type TurtleAct = 'stand' | 'sit' | 'blink' | 'look' | 'flash' | 'nod' | 'tuck' | 'yawn';

function model(word: number): Geo {
  const g = new Geo(31), skin = '#8fb08a', skin2 = '#6f9474', hide = '#7c5236'; g.paint({ word });
  // the shell: dark leather with a brass seam, plates like the bellows of an old camera
  g.lathe([[0, 0.10], [0.27, 0.10], [0.335, 0.135], [0.33, 0.18], [0.29, 0.27], [0.21, 0.36], [0.11, 0.41], [0, 0.42]], { sides: 18, color: hide, kind: 'cloth', joint: j.shell, line: 'bold', crease: 60 }).scale(1, 1, 1.12);
  g.tube(circle(0.332, 22).map(([x, z]) => [x, 0.158, z * 1.12] as V3), 0.022, { closed: true, sides: 6, color: Q.goldLeaf, kind: 'metal', joint: j.shell });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; g.tube(curve([[Math.sin(a) * 0.32, 0.19, Math.cos(a) * 0.36], [Math.sin(a) * 0.26, 0.315, Math.cos(a) * 0.29], [Math.sin(a) * 0.13, 0.405, Math.cos(a) * 0.145]], 5), 0.009, { sides: 4, color: Q.barkDeep, joint: j.shell, line: 'thin' }); }
  g.tube(circle(0.17, 14).map(([x, z]) => [x, 0.385, z * 1.12] as V3), 0.009, { closed: true, sides: 4, color: Q.barkDeep, joint: j.shell, line: 'thin' });
  // the lens, looking up at whoever looks down
  g.group(() => { g.cyl(0.108, 0.095, 0.07, { sides: 16, color: Q.goldLeaf, kind: 'metal', bevel: 0.012 }); g.cyl(0.078, 0.078, 0.012, { sides: 16, color: '#1d2433', kind: 'glass' }).move(0, 0.066, 0); g.sphere(0.02, { seg: 6, color: '#dfeef6', kind: 'glass', line: 'thin' }).move(-0.03, 0.078, 0.02); }, { joint: j.lens }).rotX(0.42).move(0, 0.39, 0.05);
  // the strap
  g.tube(curve([[-0.33, 0.17, 0.02], [-0.42, 0.10, 0.14], [-0.40, 0.03, 0.34], [-0.26, 0.02, 0.47], [-0.18, 0.05, 0.42]], 12), 0.014, { sides: 5, color: Q.bengara, kind: 'cloth', joint: j.shell });
  // legs like small elephants', tail, neck, head
  for (const [k, x, z] of [[j.fl, 0.21, 0.2], [j.fr, -0.21, 0.2], [j.bl, 0.21, -0.2], [j.br, -0.21, -0.2]] as const) g.group(() => { g.cyl(0.082, 0.068, 0.15, { sides: 9, color: skin, kind: 'matte' }); for (const s of [-1, 0, 1]) g.sphere(0.019, { seg: 5, color: '#efe6d4', line: 'thin' }).move(s * 0.036, 0.018, 0.068); }, { joint: k, oneId: true }).move(x, 0, z);
  g.cone(0.04, 0.14, { sides: 6, color: skin2, joint: j.tail }).rotX(-1.9).move(0, 0.13, -0.33);
  g.tube([[0, 0.17, 0.24], [0, 0.20, 0.33], [0, 0.25, 0.42]], (t) => 0.075 - 0.012 * t, { sides: 9, color: skin }).skin(j.shell, j.head, 'z', 0.05, 0.9);
  g.group(() => { g.sphere(0.105, { seg: 14, color: skin }).scale(0.95, 0.88, 1.15).move(0, 0.285, 0.46); g.sphere(0.05, { seg: 8, color: skin }).scale(1.1, 0.8, 1).move(0, 0.258, 0.56); }, { joint: j.head, oneId: true, line: 'bold' });
  for (const s of [-1, 1]) { g.sphere(0.024, { seg: 8, color: '#1d1a22', kind: 'ink', word: 63, joint: j.head, line: 'thin' }).move(s * 0.058, 0.315, 0.535); g.sphere(0.007, { seg: 5, color: '#ffffff', word: 63, joint: j.head, line: 'thin' }).move(s * 0.053 - 0.004, 0.325, 0.555); g.sphere(0.031, { seg: 9, color: skin2, joint: s > 0 ? j.lidL : j.lidR }).scale(1.05, 1.0, 0.9).move(s * 0.057, 0.316, 0.532); }
  g.tube(curve([[-0.04, 0.236, 0.585], [0, 0.226, 0.60], [0.04, 0.236, 0.585]], 5), 0.004, { sides: 4, color: '#1d1a22', word: 63, joint: j.head, line: 'thin' });
  return g;
}
export class Turtle extends Performer<J, TurtleAct> {
  private lid = 0; private next = 2;
  constructor(word = 63) { super('turtle', RIG, model(word).bake(), 'stand'); this.scale = 1.25; this.speed = 0.62; this.stride = 0.24; this.surface = 'snow'; this.spring(9, 0.8, 'neck', 'head'); }
  protected readonly clips: Clips<Turtle, TurtleAct> = {
    stand: { d: 0, f: (p, t) => { const b = wave(t, 0.2); p.g.shell.y = b * 0.004; p.g.head.rx = -0.05 + 0.03 * b; p.g.tail.ry = 0.2 * wave(t, 0.4); } },
    sit: { d: 0, f: (p, t) => { const b = wave(t, 0.16); p.g.shell.rx = -0.24; p.g.shell.y = -0.055 + b * 0.003; p.g.head.rx = 0.12 + 0.03 * b; p.g.neck.y = 0.03; p.g.fl.rx = -0.25; p.g.fr.rx = -0.25; p.g.bl.rx = -0.9; p.g.br.rx = -0.9; p.g.head.rz = 0.05 * wave(t, 0.09); } },
    // slowly, one eye after the other
    blink: { d: 2.6, f: (p, t) => { p.wink(hold(t, 0.2, 0.65, 0.95, 1.4), hold(t, 0.75, 1.2, 1.5, 2.1)); p.g.head.rx = 0.06 * bump(t, 0.3, 2.2); } },
    look: { d: 3.2, f: (p, t) => { p.g.head.ry = 0.7 * hold(t, 0.2, 0.9, 1.3, 1.8) - 0.7 * hold(t, 1.6, 2.2, 2.6, 3.1); p.g.neck.z = 0.05 * hold(t, 0.1, 0.8, 2.6, 3.1); } },
    // it is still good for one picture
    flash: { d: 1.4, f: (p, t) => { p.g.lens.sx = p.g.lens.sz = 1 + 0.35 * bump(t, 0.35, 0.75); p.g.shell.rx = -0.12 * hold(t, 0.1, 0.35, 0.8, 1.2); p.wink(hold(t, 0.3, 0.4, 0.7, 0.9), hold(t, 0.3, 0.4, 0.7, 0.9)); } },
    nod: { d: 1.5, f: (p, t) => { p.g.head.rx = 0.35 * bump(t, 0.1, 1.2); } },
    tuck: { d: 2.4, f: (p, t) => { const k = hold(t, 0.02, 0.2, 1.4, 2.2); p.g.neck.z = -0.16 * k; p.g.head.z = -0.05 * k; p.g.head.sx = p.g.head.sy = 1 - 0.25 * k; p.g.shell.y = -0.05 * k; } },
    yawn: { d: 2.2, f: (p, t) => { p.g.head.rx = -0.4 * hold(t, 0.2, 0.8, 1.3, 1.9); p.wink(ramp(t, 0.3, 0.7) * (1 - ramp(t, 1.4, 1.9)), ramp(t, 0.3, 0.7) * (1 - ramp(t, 1.4, 1.9))); } },
  };
  private l = 0; private r = 0;
  /** Lids: left, right, 0 open .. 1 closed. */
  wink(l: number, r: number): void { this.l = l; this.r = r; }
  protected legs(w: number): void { const s = (this.walked / this.stride) * Math.PI, a = Math.sin(s) * 0.5 * w; const g = this.g; g.fl.rx += a; g.br.rx += a; g.fr.rx -= a; g.bl.rx -= a; g.shell.rz += Math.sin(s) * 0.05 * w; g.shell.y += Math.abs(Math.cos(s)) * 0.012 * w; g.head.y += Math.sin(s * 2) * 0.008 * w; }
  protected face(dt: number): void {
    const g = this.g; g.head.ry += this.lookYaw * 0.8; g.head.rx += this.lookPitch * 0.6; this.next -= dt; if (this.next < 0) { this.next = 3.4 + ((this.t * 7.3) % 3); this.lid = 0.22; } this.lid = Math.max(0, this.lid - dt); const b = this.lid > 0 ? 1 : 0;
    for (const [k, x] of [['lidL', Math.max(this.l, b)], ['lidR', Math.max(this.r, b)]] as const) { const q = g[k]; q.rx = -1.5 * (1 - x); q.sx = q.sy = q.sz = 0.3 + 0.7 * Math.max(0.001, x); q.z = -0.03 * (1 - x); } this.l = this.r = 0;
  }
}
