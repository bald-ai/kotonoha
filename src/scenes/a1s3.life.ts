/**
 * I-3, small lives. A woodpecker who keeps time for a sleeping guard, a squirrel who owns the stumps, a bird who has found the only warm place in the wood,
 * and a snail on the old milestone. None of them matter. All of them answer when she touches them.
 */
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import type { Stage } from '../game';
import { CH_ALWAYS, circle, len2, type Geo, type V3 } from '../kit/geo';
import { AT, Y } from './a1s3.plan';
import type { Grove } from './a1s3.world';

const INK = '#26222b';
/** The woodpecker sits on the right edge of its trunk, beak to the left: a bird is a profile. */
const TURN = -Math.PI / 2 + 0.18;
/** Facing +Z, 1 long, feet at the origin. */
function bird(g: Geo, o: { back: string; belly: string; cap?: string; word: number }): void {
  const w = { word: o.word, line: 'normal' as const }, id = g.newId();
  g.sphere(1, { seg: 12, color: o.back, kind: 'matte', id, ...w }).scale(0.23, 0.22, 0.34).rotX(-0.5).move(0, 0.36, 0);
  g.sphere(1, { seg: 10, color: o.belly, kind: 'matte', id, word: o.word, line: 'thin' }).scale(0.18, 0.19, 0.22).move(0, 0.30, 0.13);
  if (o.cap === '#c8372c') for (const s of [-1, 1]) for (const k of [0, 1, 2]) g.sphere(1, { seg: 6, color: o.belly, kind: 'matte', id, word: o.word, line: 'thin' }).scale(0.02, 0.022, 0.10 - k * 0.018).rotX(-0.5 - 0.2).move(s * 0.222, 0.44 - k * 0.075, -0.02 - k * 0.03);
  g.plate([[-0.09, 0], [0.09, 0], [0.13, -0.42], [0, -0.48], [-0.13, -0.42]], 0.035, { color: INK, kind: 'matte', ...w }).rotX(0.62).move(0, 0.24, -0.24);
  for (const s of [-1, 1]) { g.plate([[0, 0.12], [0.10, 0.04], [0.06, -0.30], [-0.06, -0.22]], 0.03, { color: INK, kind: 'matte', word: o.word, line: 'thin' }).rotX(0.45).rotY(s * 1.25).move(s * 0.21, 0.40, -0.03); g.rod([s * 0.07, 0.16, 0.05], [s * 0.08, 0, 0.09], 0.018, { sides: 4, color: INK, kind: 'ink', word: CH_ALWAYS, line: 'thin' }); }
}
function head(g: Geo, o: { back: string; belly: string; cap?: string; word: number; beak: number }): void {
  const id = g.newId();
  g.sphere(1, { seg: 12, color: o.back, kind: 'matte', id, word: o.word }).scale(0.155, 0.15, 0.165); g.sphere(1, { seg: 8, color: o.belly, kind: 'matte', id, word: o.word, line: 'thin' }).scale(0.12, 0.09, 0.10).move(0, -0.045, 0.085);
  if (o.beak > 0.15) for (const s of [-1, 1]) g.sphere(1, { seg: 7, color: o.belly, kind: 'matte', id, word: o.word, line: 'thin' }).scale(0.03, 0.06, 0.085).move(s * 0.128, -0.02, 0.035);
  if (o.cap) g.sphere(1, { seg: 10, color: o.cap, kind: 'matte', id, word: o.word, line: 'thin' }).scale(0.115, 0.075, 0.135).move(0, 0.105, -0.025);
  g.cone(0.035, o.beak, { sides: 6, color: INK, kind: 'ink', word: CH_ALWAYS, line: 'thin' }).rotX(Math.PI / 2).move(0, 0, 0.13);
  for (const s of [-1, 1]) g.sphere(0.022, { seg: 6, color: INK, kind: 'ink', word: CH_ALWAYS, line: 'thin' }).move(s * 0.108, 0.035, 0.092);
}

export class Life {
  private readonly pecker: Mesh; private readonly peck: Mesh; private readonly squirrel: Mesh; private readonly tail: Mesh; private readonly dozer: Mesh; private readonly dozing: Mesh;
  private knocks = 0; private wait = 4; private out = 0; private want = 0; private seen = 3; private spot = 0; private puff = 0;
  /** Stumps the squirrel considers its own: x, y, z of the top. */
  constructor(private readonly ctx: SceneCtx, private readonly v: Grove, g: Stage, private readonly stumps: readonly V3[]) {
    const red = { back: '#3a3339', belly: '#efe6d4', cap: '#c8372c', word: v.w.wood }, tit = { back: '#6f7f8c', belly: '#e8b75a', cap: '#2b2a33', word: v.w.wood }, S = '#a4572e';
    const a = ctx.geo(1), b = ctx.geo(2), c = ctx.geo(3), d = ctx.geo(4), e = ctx.geo(5), f = ctx.geo(6);
    bird(a, red); head(b, { ...red, beak: 0.22 }); bird(c, tit); head(d, { ...tit, beak: 0.10 });
    // a squirrel, sitting: a pear, a head, two ears, two hands, and somewhere behind it much more tail than animal
    const id = e.newId(); e.sphere(1, { seg: 12, color: S, kind: 'matte', id, word: v.w.wood }).scale(0.135, 0.19, 0.145).move(0, 0.19, 0); e.sphere(1, { seg: 9, color: '#f0e2c6', kind: 'matte', id, word: v.w.wood, line: 'thin' }).scale(0.088, 0.14, 0.09).move(0, 0.19, 0.075); e.sphere(1, { seg: 12, color: S, kind: 'matte', word: v.w.wood }).scale(0.105, 0.095, 0.115).move(0, 0.425, 0.05);
    for (const s of [-1, 1]) { e.cone(0.032, 0.095, { sides: 5, color: S, kind: 'matte', word: v.w.wood }).move(s * 0.06, 0.495, 0.03); e.sphere(0.017, { seg: 6, color: INK, kind: 'ink', word: CH_ALWAYS, line: 'thin' }).move(s * 0.070, 0.440, 0.118); e.sphere(1, { seg: 6, color: S, kind: 'matte', word: v.w.wood, line: 'thin' }).scale(0.03, 0.055, 0.035).move(s * 0.05, 0.275, 0.135); } e.sphere(0.014, { seg: 6, color: INK, kind: 'ink', word: CH_ALWAYS, line: 'thin' }).move(0, 0.412, 0.166); e.sphere(1, { seg: 8, color: '#8a5a34', kind: 'wood', word: v.w.wood }).scale(0.045, 0.055, 0.045).move(0, 0.29, 0.175);
    const t = f.newId(); f.tube([[0, 0.02, -0.08], [0, 0.10, -0.24], [0, 0.32, -0.30], [0, 0.52, -0.22], [0, 0.60, -0.32]], (k) => 0.045 + 0.10 * Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.06)), { sides: 9, color: '#b8693a', kind: 'matte', word: v.w.wood, id: t });
    this.pecker = ctx.prop(a, { shadow: false }); this.peck = ctx.prop(b, { shadow: false }); this.dozer = ctx.prop(c, { shadow: false }); this.dozing = ctx.prop(d, { shadow: false }); this.squirrel = ctx.prop(e, { shadow: false }); this.tail = ctx.prop(f, { shadow: false });
    const k = 0.95, P: V3 = [-9.25, Y.shoulder + 2.9, -5.30]; for (const m of [this.pecker, this.peck]) m.scale.setScalar(k);
    this.pecker.position.set(P[0], P[1], P[2]); this.pecker.rotation.set(-1.12, TURN, 0); this.head(0);
    ctx.interact({ id: 'woodpecker', at: P, r: 0.75, remote: true, priority: -0.5, use: () => { audio.sfx('flutter'); this.knocks = 0; this.wait = 2.2; this.puff = 1; ctx.after(0.5, () => { g.keep('bird', 'bird', { at: P, r: 1.4 }); }); } });
    ctx.interact({ id: 'squirrel', at: { position: this.squirrel.position }, lift: 0.3, r: 0.5, remote: true, priority: -0.4, when: () => this.out > 0.5, use: () => { this.want = 0; this.seen = 5; audio.sfx('pop', { gain: 0.5 }); } });
    ctx.interact({ id: 'sleepy bird', at: { position: this.dozer.position }, lift: 0.3, r: 0.5, remote: true, priority: -0.4, when: () => this.dozer.visible, use: () => { audio.sfx('wings', { gain: 0.3 }); this.puff = 1; } });
    this.squirrel.visible = this.tail.visible = this.dozer.visible = this.dozing.visible = false;
    this.snail(g);
    ctx.onUpdate((dt) => this.update(dt));
  }
  /** Its shell is a sign she cannot read yet: の. Children in the snow learn it from snails, too. */
  private snail(g: Stage): void {
    const c = this.ctx, q = c.geo(7), at: V3 = [AT.echo[0] - 0.62, Y.top + 0.31, AT.echo[2] + 0.62], w = { word: this.v.w.wood }, k = 0.30, id = q.newId();
    q.extrude(circle(0.5, 22), 0.34, { color: '#e0a765', kind: 'matte', bevel: 0.10, ...w }).rotX(Math.PI / 2).move(0, 0.56, -0.17); q.tube([[-0.62, 0.05, 0], [-0.2, 0.09, 0], [0.35, 0.10, 0], [0.70, 0.22, 0], [0.86, 0.50, 0]], (t) => 0.10 * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12))), { sides: 7, color: '#c7b18c', kind: 'matte', id, ...w });
    for (const s of [-1, 1]) { q.rod([0.86, 0.52, s * 0.04], [1.02, 0.80, s * 0.10], 0.018, { sides: 4, color: '#c7b18c', kind: 'matte', id, ...w }); q.sphere(0.036, { seg: 6, color: INK, kind: 'ink', word: CH_ALWAYS, line: 'thin' }).move(1.02, 0.81, s * 0.10); }
    q.all().scale(k).move(at[0], at[1] - 0.30, at[2]); c.add(q);
    g.sign({ id: 'snail', text: 'の', at: [at[0], at[1] - 0.30 + 0.56 * k, at[2] + 0.175 * k + 0.07], size: 0.23, style: 'ink', notice: 0 });
  }
  /** The woodpecker's head: k = 1 beak in the bark. */
  private head(k: number): void { const m = this.peck, p = this.pecker.position; m.position.set(p.x + 0.42 - 0.15 * k, p.y + 0.50 - 0.02 * k, p.z + 0.02); m.rotation.set(-0.30 + 0.42 * k, TURN, 0); }

  private update(dt: number): void {
    const { v, ctx } = this, up = v.wood.wave > 100, t = ctx.time;
    // four knocks, a pause, four knocks: exactly between two snores
    if (this.puff > 0) this.puff = Math.max(0, this.puff - dt * 0.8);
    this.wait -= dt;
    if (this.wait < 0) { if (this.knocks < 7) { this.knocks++; this.wait = 0.085; if (this.knocks % 2) audio.sfx('knock', { gain: 0.10, pitch: 9, pan: -0.5 }); } else { this.knocks = 0; this.wait = 5.4 + (Math.floor(t) % 4); } }
    const hit = this.knocks > 0 && this.knocks < 7 && this.knocks % 2 === 1 ? 1 : 0; this.head(this.puff > 0 ? -0.6 : hit); if (this.puff > 0) this.peck.rotation.y = TURN + 1.5 * Math.sin(this.puff * Math.PI);
    // the squirrel looks out of a stump, sees her, and was never there
    const h = ctx.player.pos, s = this.stumps[this.spot], near = len2(h.x - s[0], h.z - s[2]) < 2.1 && Math.abs(h.y - s[1]) < 2;
    this.seen -= dt;
    if (near && this.want) { this.want = 0; this.seen = 4; audio.sfx('pop', { gain: 0.3, pitch: 4 }); }
    else if (this.seen < 0) { if (this.want) { this.want = 0; this.seen = 3.5; } else if (this.out < 0.02) { this.spot = (this.spot + 1 + (Math.floor(t * 7) % (this.stumps.length - 1))) % this.stumps.length; const q = this.stumps[this.spot]; if (len2(h.x - q[0], h.z - q[2]) > 2.6 && !up) { this.want = 1; this.seen = 6.5; } else this.seen = 1; } }
    this.out += (this.want - this.out) * Math.min(1, dt * (this.want ? 7 : 16)); if (this.out < 0.004) this.out = 0;
    const on = this.out > 0.01; if (this.squirrel.visible !== on) this.squirrel.visible = this.tail.visible = on;
    if (on) { const q = this.stumps[this.spot], k = ease.out(this.out) * 1.25; this.squirrel.position.set(q[0], q[1] - 0.45 * (1 - this.out), q[2]); this.squirrel.scale.set(1.25, k, 1.25); this.squirrel.rotation.y = 0.5 * Math.sin(Math.floor(t * 0.7) * 2.4); this.tail.position.copy(this.squirrel.position); this.tail.scale.copy(this.squirrel.scale); this.tail.rotation.set(0.10 * Math.sin(t * 9) * (Math.sin(t * 1.3) > 0.4 ? 1 : 0), this.squirrel.rotation.y, 0); }
    // somebody has found the only warm place
    if (this.dozer.visible !== up) this.dozer.visible = this.dozing.visible = up;
    if (up) { const c = v.breath.at, b = 0.012 * Math.sin(t * 1.4), f = this.puff; this.dozer.position.set(c.x + 0.80, c.y - 0.06 + b + 0.25 * f, c.z + 0.20); this.dozer.rotation.set(0, -0.7, 0); this.dozer.scale.set(0.98 + 0.25 * f, 0.92 + 1.2 * b, 0.98 + 0.25 * f); this.dozing.position.set(c.x + 0.80 - 0.10, c.y + 0.42 + b * 2 + 0.3 * f, c.z + 0.20 + 0.14); this.dozing.rotation.set(0.42 - 0.6 * f, -0.7, 0); this.dozing.scale.setScalar(0.98); }
  }
}
