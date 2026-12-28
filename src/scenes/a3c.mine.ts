/**
 * a3c: the reward. One umbrella has not flown. The rain has washed the name off its tag, and it comes down the chute as the very first thing. She counts it, it knows the
 * way, and the way is not far: it is hers. From then on it carries her through the big empty room: into the round window in front of the moon, into the boat under the
 * roof that nobody has ever asked for, up to the hooks, and down again. The fox is there already. Foxes are.
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { store } from '../core/store';
import { fx } from '../fx';
import { game } from '../game';
import { umbrella } from '../kit/arch';
import type { V2, V3 } from '../kit/geo';
import { G1, LEDGE, P } from './a3c.plan';
import type { Parts, Play } from './a3c.play';

export type Perch = 'sill' | 'boat' | 'ledge';
/** Where she sits, where the fox does, and which way she comes in. */
const SEAT: Readonly<Record<Perch | 'floor', { at: V3; fox: V3; yaw: number; sit: boolean; /** the closed umbrella: its tip, and how it leans */ lean: V3; tilt: number }>> = {
  sill: { at: [-0.28, 3.80, -4.58], fox: [0.62, 3.80, -4.55], yaw: 0.25, sit: true, lean: [-0.92, 4.66, -4.52], tilt: 0.10 }, boat: { at: [-6.45, 9.82, -0.86], fox: [-5.55, 9.90, -0.86], yaw: 0.2, sit: true, lean: [-7.28, 10.60, -0.74], tilt: 0.22 },
  ledge: { at: [0.5, LEDGE, P.ledgeZ], fox: [1.5, LEDGE, P.ledgeZ - 0.1], yaw: 0, sit: false, lean: [-0.35, LEDGE + 0.86, -4.1], tilt: 0.12 }, floor: { at: [1.9, 0, 0.95], fox: [2.8, 0, 1.15], yaw: 0, sit: false, lean: [3.28, 0.86, -0.60], tilt: -0.16 },
};
const v = new Vector3();

export class Mine {
  /** Where she is, up there. null: on her own feet. */ perch: Perch | null = null; private upT = 0;
  /** The picture stays with her for a while; then it opens again, so that everything one can fly to is in it. */
  get close(): boolean { return this.perch !== null && this.upT < 8; }
  readonly open: Mesh; private readonly shut: Mesh; /** She holds it. */ private held = false; private sway = 0; private flap = 0;
  constructor(readonly p: Parts, readonly play: Play) {
    const { ctx } = p, look = { r: 0.66, color: '#3b3f86', ring: '#f6edd8', word: 63 } as const, a = ctx.geo(330); umbrella(a, { ...look, open: 1, handle: 0.98 }); this.open = ctx.prop(a, { shadow: false }); this.open.visible = false; this.open.frustumCulled = false;
    const b = ctx.geo(331); umbrella(b, { ...look, r: 0.5, open: 0, handle: 0.86 }); this.shut = ctx.prop(b, { shadow: false }); this.lean('floor'); this.shut.visible = false;
    // two more places where one can be: a strip on the frame of the window, a bench in the boat
    const n = ctx.nav, strip = (s: V3, w: number): V2[] => [[s[0] - w, s[2] + 0.12], [s[0] + w, s[2] + 0.12], [s[0] + w, s[2] - 0.12], [s[0] - w, s[2] - 0.12]]; n.area(strip(SEAT.sill.at, 0.35), SEAT.sill.at[1]); n.area(strip(SEAT.boat.at, 0.3), SEAT.boat.at[1]);
    const mine = (): boolean => play.is('mine') && play.inside && !play.busy, to = (id: string, at: V3, r: number, where: Perch | 'floor', when: () => boolean, priority: number): void => { ctx.interact({ id: `f:${id}`, at, r, remote: true, priority, touch: 'cloth', not: false, when: () => mine() && when(), use: () => this.float(where) }); };
    to('window', P.round, 1.5, 'sill', () => this.perch !== 'sill', -0.2); to('boat', [-6.35, 9.7, -0.9], 1.0, 'boat', () => this.perch !== 'boat', -0.2); ctx.interact({ id: 'f:swing', at: [-6.35, 9.7, -0.9], r: 1.0, remote: true, priority: 0.1, touch: 'wood', not: false, when: () => mine() && this.perch === 'boat', use: () => this.push() }); to('hooks', [0, LEDGE + 1.3, P.cupboard.z + 0.3], 1.5, 'ledge', () => this.perch !== 'ledge', -0.2);
    to('down', [0, 0.7, 0.7], 1.9, 'floor', () => this.perch !== null, -0.1); to('down2', [-4.4, 0.7, 0.7], 1.9, 'floor', () => this.perch !== null, -0.1); ctx.interact({ id: 'f:mine', at: this.shut, lift: -0.4, r: 0.5, remote: true, priority: 0.15, touch: 'cloth', not: false, when: mine, use: () => this.float(this.perch ? 'floor' : 'sill') }); // the umbrella itself: up, and from anywhere down again
  }
  private lean(where: Perch | 'floor'): void { const S = SEAT[where]; this.shut.position.set(...S.lean); this.shut.rotation.z = S.tilt; }
  /** She closed the game up there: there she is again, sitting, with the umbrella beside her. */
  restore(): void {
    this.shut.visible = this.play.is('mine'); const w = store.get('a3c.mine.perch'), her = this.play.her; if (!this.play.is('mine') || !this.play.inside || (w !== 'sill' && w !== 'boat' && w !== 'ledge')) return;
    const S = SEAT[w]; this.perch = w; this.upT = 0; this.lean(w); her.place(S.at, S.yaw); if (S.sit) her.settle('sit'); void this.p.ctx.opened.then(() => { if (this.perch === w && game.foxMind.here) { this.p.g.fox.show(S.fox, -0.5); void this.p.g.fox.sit(S.fox); } });
  }
  /** It opens where it lies, looks round, and is with her. */
  async give(at: V3): Promise<void> {
    const { ctx, g } = this.p, her = this.play.her, o = this.open; audio.sfx('brolly'); o.visible = true; o.position.set(at[0], at[1] + 1.0, at[2] + 0.2); o.rotation.set(0, 0, 0); await ctx.tween(0.4, (k) => { o.scale.setScalar(Math.max(0.05, k)); }, ease.back); void g.tell('d3c.mine2'); await ctx.wait(0.7); audio.sfx('flutter', { gain: 0.6 });
    const x = o.position.x, y = o.position.y, z = o.position.z; await ctx.tween(1.7, (k) => { this.hand(v); o.position.set(x + (v.x - x) * k, y + (v.y - y) * k + 1.1 * Math.sin(k * Math.PI), z + (v.z - z) * k); o.rotation.z = 0.35 * Math.sin(k * 9) * (1 - k); }, ease.inOut);
    this.held = true; her.settle('aloft'); audio.cue('secret'); fx?.sparkle([her.pos.x, her.pos.y + 2.0, her.pos.z], { size: 0.8, n: 8, quiet: true }); await ctx.wait(0.5); const F = SEAT.floor.at, x0 = her.pos.x, z0 = her.pos.z; her.nav = null; audio.sfx('wings', { gain: 0.4 }); this.play.toy = 0; void this.play.view2('main', 2.6); await ctx.tween(2.6, (k) => { her.pos.set(x0 + (F[0] - x0) * k, 1.0 * Math.sin(k * Math.PI), z0 + (F[2] - z0) * k); }, ease.inOut); her.nav = ctx.nav; her.place(F, 0); // a small hop to the middle of the room: from there one sees all of it
    this.play.mark('mine'); await g.tell('d3c.mine3'); this.letGo();
  }
  private letGo(): void { this.held = false; this.open.visible = false; this.play.her.settle('stand'); this.lean('floor'); this.shut.visible = true; audio.sfx('pof', { gain: 0.4 }); }
  /** The tip of the umbrella when she holds it over her head. */
  private hand(out: Vector3): void { const h = this.play.her.pos; out.set(h.x, h.y + 2.02, h.z + 0.07); }

  /** Through the room, slowly, with a sway, as one does with an umbrella. */
  async float(where: Perch | 'floor'): Promise<void> {
    const { ctx, g } = this.p, { play } = this, her = play.her, S = SEAT[where]; if (play.busy) return;
    await play.act(async () => {
      play.self(); this.shut.visible = false; this.open.visible = true; this.open.scale.setScalar(1); this.held = true; her.settle('aloft'); audio.sfx('brolly'); her.nav = null; await ctx.wait(0.25);
      const a = her.pos.clone(), d = Math.hypot(S.at[0] - a.x, S.at[1] - a.y, S.at[2] - a.z), T = Math.min(4.6, 1.6 + d * 0.28), front = 0.9; audio.sfx('whoosh', { gain: 0.35, pitch: -4 }); void play.view2(where === 'floor' ? 'main' : where === 'ledge' ? 'roof' : where, T); // the picture flies with her
      await ctx.tween(T, (k) => { const q = k * k * (3 - 2 * k), w = Math.sin(k * Math.PI); her.pos.set(a.x + (S.at[0] - a.x) * q + 0.35 * w * Math.sin(k * 7), a.y + (S.at[1] - a.y) * q + 0.7 * w + 0.05 * Math.sin(k * 30) * w, a.z + (S.at[2] - a.z) * q + (front - Math.max(a.z, S.at[2])) * w * 0.8); her.yaw = 0.5 * Math.sin(k * 6) * w; if (S.sit && k > 0.88 && her.base !== 'sit') her.settle('sit'); /* legs in before she lands: not through the hull */ this.sway = 0.22 * Math.cos(k * 7) * w; if (k * T > this.flap + 0.9) { this.flap = k * T; audio.sfx('flutter', { gain: 0.2 }); } }, ease.linear); this.flap = 0; this.sway = 0;
      her.nav = ctx.nav; her.place(S.at, S.yaw); this.perch = where === 'floor' ? null : where; this.upT = 0; store.set('a3c.mine.perch', where); this.p.g.progress(); audio.sfx('pof', { gain: 0.4, pitch: 3 }); if (S.sit) { this.held = false; this.open.visible = false; her.settle('sit'); } else if (where === 'floor') this.letGo(); else { this.held = false; this.open.visible = false; her.settle('stand'); }
      if (where !== 'floor') { this.lean(where); this.shut.visible = true; } if (where === 'boat') this.speed += 0.2;
      if (game.foxMind.here) { g.fox.show(S.fox, where === 'floor' ? -0.6 : -0.5); if (where === 'floor') g.fox.follow(); else void g.fox.sit(S.fox); } if (where === 'floor') return;
      if (where !== 'ledge') { await ctx.wait(0.8); await g.tell(where === 'sill' ? 'd3c.sill' : 'd3c.boat'); }
    });
  }
  /** The boat hangs on two ropes: how far it has swung out, and how fast. */ private out = 0; private speed = 0; private pushes = 0;
  /** Another click on the boat she sits in, and it swings a little further. */
  private push(): void { const her = this.play.her; this.upT = 0; this.speed += (this.speed < 0 ? -1 : 1) * 0.16; audio.sfx('creak', { gain: 0.5, pitch: this.pushes % 3 }); if (++this.pushes % 4 === 3 && her.act === null) void her.play('delight'); }
  private swing(dt: number): void {
    const { hall, ctx, g } = this.p, h = Math.min(dt, 0.05), M = 0.13; this.speed += (-4.4 * this.out - 0.16 * this.speed + 0.012 * Math.sin(ctx.time * 1.9)) * h; this.out += this.speed * h; if (Math.abs(this.out) > M) { this.out = Math.sign(this.out) * M; this.speed *= 0.5; }
    hall.boat.rotation.z = this.out; if (this.perch !== 'boat' || this.held) return;
    const S = SEAT.boat, at = (p: { x: number; y: number }, x: number, y: number): void => { const c = Math.cos(this.out), s = Math.sin(this.out), dx = x - P.boat[0], dy = y - P.boat[1]; p.x = P.boat[0] + dx * c - dy * s; p.y = P.boat[1] + dx * s + dy * c; }; // whoever sits in it goes with it
    at(this.play.her.pos, S.at[0], S.at[1]); at(this.shut.position, S.lean[0], S.lean[1]); this.shut.rotation.z = S.tilt + this.out; if (game.foxMind.here) at(g.fox.body.pos, S.fox[0], S.fox[1]);
  }
  update(dt: number): void { if (this.perch) this.upT += dt; if (this.play.inside) this.swing(dt); if (!this.held) return; this.hand(v); this.open.position.copy(v); this.open.rotation.z = this.sway; }
}
export { G1 };
