/**
 * a3c: the rabbit. It sits between four stuffed birds, very upright, and nobody knows how to count it. In Japan it is counted like a bird: then its ears are the wings.
 */
import { Performer, bump, hold, wave, type Clips } from '../chars/perform';
import { INK, PIGMENT as P } from '../core/look-palette';
import { Rig } from '../core/puppet';
import { CH_ALWAYS, Geo, circle, curve, type Brush, type V3 } from '../kit/geo';

const RIG = new Rig([['body', null, [0, 0.10, 0]], ['head', 'body', [0, 0.36, 0.03]], ['earL', 'head', [0.045, 0.55, 0.0]], ['earR', 'head', [-0.045, 0.55, 0.0]], ['tipL', 'earL', [0.062, 0.76, 0.0]], ['tipR', 'earR', [-0.062, 0.76, 0.0]], ['eyeL', 'head', [0.062, 0.47, 0.13]], ['eyeR', 'head', [-0.062, 0.47, 0.13]], ['armL', 'body', [0.09, 0.27, 0.09]], ['armR', 'body', [-0.09, 0.27, 0.09]], ['footL', 'body', [0.085, 0.05, 0.05]], ['footR', 'body', [-0.085, 0.05, 0.05]], ['vest', 'body', [0, 0.2, 0]], ['watch', 'armR', [-0.08, 0.20, 0.16]], ['cup', null, [0, 0, 0]], ['nose', 'head', [0, 0.43, 0.15]]]);
type J = (typeof RIG.names)[number];
export type RabbitAct = 'upright' | 'fly' | 'long' | 'flat' | 'cup' | 'small' | 'late' | 'nod';
export class Rabbit extends Performer<J, RabbitAct> {
  constructor(o: { word: number; scale?: number }) {
    const g = new Geo(65).paint({ line: 'bold' }), j = RIG.id, w = o.word, fur: Brush = { color: '#fbf5ea', kind: 'cloth', word: w }, ink: Brush = { color: INK.sumi, kind: 'ink', word: CH_ALWAYS }, id = g.newId();
    g.lathe([[0, 0.02], [0.13, 0.03], [0.175, 0.12], [0.165, 0.22], [0.12, 0.32], [0.085, 0.38], [0, 0.40]], { ...fur, sides: 18, joint: j.body, id }).scale(1, 1, 0.92); g.sphere(0.055, { ...fur, seg: 9, joint: j.body, id }).move(0, 0.10, -0.16);
    g.sphere(0.125, { ...fur, seg: 16, joint: j.head, id }).scale(1.08, 0.95, 0.98).move(0, 0.455, 0.03); for (const k of [1, -1]) g.sphere(0.038, { ...fur, seg: 8, joint: j.head, id }).scale(1.1, 0.8, 0.8).move(k * 0.026, 0.412, 0.135);
    for (const k of [1, -1] as const) {
      const E = k > 0 ? j.earL : j.earR, T = k > 0 ? j.tipL : j.tipR, path: V3[] = [[k * 0.045, 0.54, 0], [k * 0.055, 0.64, 0], [k * 0.062, 0.76, 0], [k * 0.064, 0.88, 0], [k * 0.060, 0.95, 0]];
      g.tube(curve(path, 12), (t) => 0.024 + 0.030 * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.7, { ...fur, sides: 9, id }).skin(E, T, 'y', 0.35, 0.75).warp((p) => { p[2] *= 0.42; }); g.ribbon(curve(path.map(([x, y]) => [x, y + 0.012, 0.022] as V3), 8), (t) => 0.050 * Math.sin((0.12 + t * 0.8) * Math.PI), { color: P.plum, kind: 'cloth', word: w, up: [0, 0, 1], line: 'thin', id }).skin(E, T, 'y', 0.35, 0.75);
      const Y = k > 0 ? j.eyeL : j.eyeR; g.sphere(0.021, { ...ink, seg: 9, joint: Y }).scale(1, 1.2, 0.5).move(k * 0.062, 0.475, 0.138); g.sphere(0.007, { color: INK.paper, kind: 'paper', word: CH_ALWAYS, seg: 5, joint: Y, line: 'thin' }).move(k * 0.062 + 0.006, 0.487, 0.150);
      for (const q of [0, 1]) g.tri([k * 0.045, 0.418 - q * 0.008, 0.160], [k * 0.045, 0.4205 - q * 0.008, 0.160], [k * 0.14, 0.43 - q * 0.026, 0.135], { ...ink, joint: j.head, double: true, id: 0 });
      g.tube([[k * 0.09, 0.275, 0.09], [k * 0.085, 0.23, 0.13], [k * 0.05, 0.205, 0.155]], (t) => 0.034 - 0.006 * t, { ...fur, sides: 8, joint: k > 0 ? j.armL : j.armR, id }); g.sphere(0.058, { ...fur, seg: 10, joint: k > 0 ? j.footL : j.footR, id }).scale(0.85, 0.55, 1.7).move(k * 0.085, 0.032, 0.11);
    }
    g.sphere(0.013, { ...ink, color: '#c0606a', word: w, seg: 6, joint: j.nose }).scale(1.3, 0.8, 0.7).move(0, 0.435, 0.170);
    // folded away until somebody counts it as a person, or as a cup
    g.group(() => { g.lathe([[0.150, 0.10], [0.186, 0.12], [0.178, 0.22], [0.134, 0.32], [0.110, 0.345]], { sides: 18 }).scale(1, 1, 0.94); for (const y of [0.15, 0.21, 0.27]) g.sphere(0.012, { color: P.goldLeaf, kind: 'metal', seg: 6 }).move(0.0, y, 0.176 - (y - 0.12) * 0.24); }, { color: P.bengara, kind: 'cloth', word: CH_ALWAYS, joint: j.vest });
    g.group(() => { g.cyl(0.05, 0.05, 0.02, { sides: 14, color: P.goldLeaf, kind: 'metal' }).rotX(Math.PI / 2).move(-0.07, 0.24, 0.19); g.cyl(0.040, 0.040, 0.004, { sides: 12, color: P.gofun, kind: 'paper', line: 'thin' }).rotX(Math.PI / 2).move(-0.07, 0.24, 0.213); g.rod([-0.07, 0.24, 0.219], [-0.055, 0.262, 0.219], 0.003, { ...ink, sides: 4, line: 'thin' }); g.rod([-0.07, 0.24, 0.219], [-0.085, 0.247, 0.219], 0.003, { ...ink, sides: 4, line: 'thin' }); }, { word: CH_ALWAYS, joint: j.watch });
    g.group(() => { g.lathe([[0, 0], [0.13, 0], [0.16, 0.03], [0.21, 0.16], [0.225, 0.24], [0.21, 0.243], [0.19, 0.16], [0.12, 0.05], [0, 0.04]], { sides: 22, color: P.gofun, kind: 'stone', crease: 46 }); g.tube(curve([[0.205, 0.20, 0], [0.31, 0.205, 0], [0.32, 0.11, 0], [0.17, 0.06, 0]], 10), 0.019, { color: P.gofun, kind: 'stone', sides: 7 }); g.tube(circle(0.212, 20).map(([x, z]) => [x, 0.165, z] as V3), 0.006, { closed: true, sides: 4, color: P.azurite, line: 'thin' }); }, { word: CH_ALWAYS, joint: j.cup });
    super('rabbit', RIG, g.bake(), 'upright', {}); this.scale = o.scale ?? 1.15; this.eyeLevel = 0.5; this.stride = 0.3; this.spring(16, 0.42, 'earL', 'earR'); this.spring(11, 0.35, 'tipL', 'tipR'); this.spring(30, 0.8, 'nose'); this.spring(16, 0.5, 'vest', 'cup', 'watch');
  }
  private hide(vest = 0, cup = 0): void { const g = this.g, h = 0.0001; for (const [q, k] of [[g.vest, vest], [g.watch, vest], [g.cup, cup]] as const) q.sx = q.sy = q.sz = Math.max(h, k); }
  lids(k: number): void { this.g.eyeL.sy = this.g.eyeR.sy = Math.max(0.1, k); }
  private base0(t: number): void { const g = this.g; this.hide(); g.body.sy = 1 + 0.012 * wave(t, 0.4); g.nose.y = 0.004 * Math.max(0, wave(t, 3.1)) * hold(t % 3, 0.2, 0.3, 1.4, 1.5); g.earL.rz = -0.06 - 0.35 * bump(t % 4.7, 0, 0.25); g.earR.rz = 0.06 + 0.3 * bump(t % 6.1, 0.4, 0.65); this.lids(1 - 0.9 * bump(t % 3.9, 0, 0.16)); }
  protected readonly clips: Clips<never, RabbitAct> = {
    upright: { d: 0, f: (p: Rabbit, t) => { p.base0(t); } },
    // two ears, and up it goes. It has always known
    fly: { d: 0, f: (p: Rabbit, t) => { p.base0(t); const b = wave(t, 3.4), g = p.g; g.earL.rz = -1.15 - 0.75 * b; g.earR.rz = 1.15 + 0.75 * b; g.tipL.rz = -0.25 + 0.55 * wave(t, 3.4, -0.16); g.tipR.rz = 0.25 - 0.55 * wave(t, 3.4, -0.16); g.earL.sx = g.earR.sx = 1.9; g.earL.sy = g.earR.sy = 1.35; g.body.y = 0.05 * wave(t, 3.4, 0.5); g.footL.rx = g.footR.rx = 1.1 + 0.15 * wave(t, 1.1); p.lids(0.75); g.head.rx = -0.12; } },
    long: { d: 0, f: (p: Rabbit, t) => { p.base0(t); const g = p.g; g.earL.sy = g.earR.sy = 4.2; g.earL.rz = -0.12 + 0.05 * wave(t, 0.5); g.earR.rz = 0.10 + 0.05 * wave(t, 0.43); g.tipL.rz = -1.1 + 0.12 * wave(t, 0.7); g.tipR.rz = 0.9 + 0.12 * wave(t, 0.6); g.head.rx = -0.25 + 0.1 * wave(t, 0.2); } },
    flat: { d: 0, f: (p: Rabbit, t) => { p.base0(t); const g = p.g; g.body.sz = 0.05; g.body.sx = 1.22; g.body.rx = -0.12; g.body.ry = 0.35 * wave(t, 0.35); g.body.rz = 0.03 * wave(t, 0.9); } },
    cup: { d: 0, f: (p: Rabbit, t) => { p.base0(t); const g = p.g; p.hide(0, 1); g.body.sy = 0.62 + 0.03 * wave(t, 0.5); g.body.sx = g.body.sz = 1.05; g.body.y = 0.05; g.head.y = 0.02; g.head.sy = 1.3; g.earL.rz = -0.35; g.earR.rz = 0.30; g.tipL.rz = -0.8; } },
    // a small animal. That is what everybody says
    small: { d: 0, f: (p: Rabbit, t) => { p.base0(t); const g = p.g, k = 0.72; g.body.sx = g.body.sy = g.body.sz = k; g.earL.rx = g.earR.rx = -0.9; g.tipL.rx = g.tipR.rx = -0.5; g.head.rx = 0.25; g.head.ry = 0.3 * wave(t, 0.12); p.lids(0.6); } },
    late: { d: 0, f: (p: Rabbit, t) => { p.base0(t); const g = p.g; p.hide(1); const s = wave(t, 2.6); g.body.y = 0.05 + 0.03 * Math.abs(s); g.footL.rx = 0.8 * s; g.footR.rx = -0.8 * s; g.armR.rx = -0.7 * hold(t % 2.6, 0.3, 0.5, 1.5, 1.7); g.head.rx = 0.25 * hold(t % 2.6, 0.3, 0.5, 1.5, 1.7); g.earL.rz = -0.12 + 0.2 * s; g.earR.rz = 0.12 + 0.2 * s; p.wide(); } },
    nod: { d: 1.2, f: (p: Rabbit, t) => { p.base0(t); p.g.head.rx = 0.4 * bump(t, 0.1, 0.6) + 0.3 * bump(t, 0.6, 1.1); }, eyes: false },
  };
  private wide(): void { this.g.eyeL.sx = this.g.eyeR.sx = 1.3; this.g.eyeL.sy = this.g.eyeR.sy = 1.3; }
  protected legs(w: number): void { const s = Math.abs(Math.sin((this.walked / this.stride) * Math.PI)); this.g.body.y += 0.10 * s * w; this.g.earL.rz -= 0.3 * s * w; this.g.earR.rz += 0.3 * s * w; }
  protected face(_dt: number): void { if (this.eyesOn) { this.g.head.ry += this.lookYaw * 0.7; this.g.head.rx += this.lookPitch * 0.5; } }
}
