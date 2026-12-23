/** A stand-in courier until the real one arrives: a straw hat, a cloak and the red scarf. */
import { CH_ALWAYS, Geo } from '../kit/geo';
import { Actor } from './actor';
import { Puppet, Rig } from './puppet';

const RIG = new Rig([['hips', null, [0, 0.3, 0]], ['body', 'hips', [0, 0.35, 0]], ['head', 'body', [0, 0.72, 0]], ['legL', 'hips', [0.09, 0.3, 0]], ['legR', 'hips', [-0.09, 0.3, 0]], ['s1', 'body', [0, 0.68, -0.12]], ['s2', 's1', [0, 0.62, -0.32]], ['s3', 's2', [0, 0.55, -0.55]]]);

export class StandIn extends Actor {
  body: Puppet<(typeof RIG.names)[number]>;
  constructor() {
    super('player');
    const g = new Geo(12), j = RIG.id;
    g.paint({ word: CH_ALWAYS });
    g.cyl(0.055, 0.05, 0.3, { color: '#3b3f55', joint: j.legL, sides: 6 }).move(0.09, 0, 0); g.cyl(0.055, 0.05, 0.3, { color: '#3b3f55', joint: j.legR, sides: 6 }).move(-0.09, 0, 0);
    g.lathe([[0, 0.02], [0.27, 0], [0.25, 0.12], [0.16, 0.36], [0.1, 0.48], [0, 0.5]], { sides: 12, color: '#efe3c6', kind: 'cloth', joint: j.body }).move(0, 0.22, 0);
    g.sphere(0.135, { color: '#f3d3b0', kind: 'skin', joint: j.head, seg: 12 }).move(0, 0.83, 0);
    g.lathe([[0.36, 0], [0.34, 0.03], [0.05, 0.19], [0, 0.2]], { sides: 14, color: '#d9b46a', joint: j.head }).move(0, 0.88, 0);
    g.lathe([[0.33, 0.0], [0.0, 0.1]], { sides: 14, color: '#a87f3f', joint: j.head }).flip().move(0, 0.885, 0);
    g.tube([[0, 0, 0.1], [0.11, 0, 0.03], [0.09, 0, -0.09], [-0.09, 0, -0.09], [-0.11, 0, 0.03]], 0.055, { closed: true, sides: 6, color: '#d8372b', kind: 'cloth', joint: j.body }).move(0, 0.7, 0);
    g.sheet(2, 9, (u, v) => [(u - 0.5) * 0.14, 0.68 - v * 0.17, -0.1 - v * 0.62], { double: true, color: '#d8372b', kind: 'cloth' }).tint((_x, _y, z) => (z < -0.62 ? '#b52a22' : undefined));
    const scarf = g.all(); void scarf;
    // The tail follows three joints.
    for (let v = 0; v < g.nv; v++) { const z = g.pos[v * 3 + 2], y = g.pos[v * 3 + 1]; if (z < -0.105 && y < 0.69 && y > 0.45 && Math.abs(g.pos[v * 3]) < 0.08 && g.col[v * 4] > 170 && g.col[v * 4 + 1] < 70) { const t = (-z - 0.1) / 0.62 * 3, a = Math.min(2, Math.floor(t)); g.bon[v * 4] = j.s1 + a; g.bon[v * 4 + 1] = Math.min(j.s3, j.s1 + a + 1); g.bon[v * 4 + 2] = Math.round((t - a) * 255); } }
    this.body = new Puppet(RIG, g.bake());
    this.wear(this.body);
  }
  protected override animate(dt: number): void {
    void dt;
    const b = this.body.j, s = (this.walked / this.stride) * Math.PI, w = this.gait, br = Math.sin(this.t * 1.9);
    b.legL.rx = Math.sin(s) * 0.75 * w; b.legR.rx = -Math.sin(s) * 0.75 * w;
    b.hips.y = Math.abs(Math.cos(s)) * 0.035 * w; b.hips.rz = Math.sin(s) * 0.04 * w;
    b.body.rx = 0.1 * w; b.body.sy = 1 + br * 0.012 * (1 - w);
    b.head.ry = this.lookYaw; b.head.rx = this.lookPitch - 0.06 * w + br * 0.012;
    const f = Math.sin(this.t * 6.1) * 0.16 * (0.4 + w) + 0.55 * w;
    b.s1.rx = f * 0.6; b.s2.rx = Math.sin(this.t * 6.1 - 0.9) * 0.2 * (0.35 + w) + 0.15 * w; b.s3.rx = Math.sin(this.t * 6.1 - 1.8) * 0.26 * (0.35 + w); b.s1.ry = Math.sin(this.t * 2.3) * 0.12;
  }
}
