/**
 * The fox: a little mind that follows, waits, sits, sniffs, shies away, sleeps, reacts, and helps. Its body comes from the character artist: anything that
 * is an Actor and has a pose() method can be the fox. Until then it is a stand-in made of folded paper.
 *
 *   stage.fox.sit([2, 0, 5])        go there and sit                 stage.fox.follow()     walk with her again
 *   stage.fox.look(at)              look at something                 stage.fox.sleep(at)    curl up (in the envelope, on her boots)
 *   stage.fox.hide() / .show(at)    not in this scene (yet)           await stage.fox.do('sneeze')  one of the short acts
 *
 * What it never does: unfold, let itself be touched, judge. When she is wrong it finds something else to look at (docs/STORY.md §2).
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { Actor, type Spot, spotOf } from '../core/actor';
import type { SceneCtx } from '../core/scene';
import { CH_ALWAYS, Geo, type V3 } from '../kit/geo';
import { Puppet, Rig } from '../core/puppet';

/** Lasting poses. The body blends between them by itself (about 0.25 s) and keeps breathing, looking and flicking its ears in all of them. */
export const FOX_POSES = ['stand', 'sit', 'lie', 'sleep', 'crouch', 'proud', 'offended', 'flat', 'beg'] as const;
export type FoxPose = (typeof FOX_POSES)[number];
/**
 * Short acts, played once over whatever pose it is in. In brackets: seconds.
 * point = nose and one ear towards what it looks at (1.2) · nudge = pushes something with its nose (0.9) · snap = catches something in the air (0.6) · chew = (1.2)
 * sneeze (0.8) · cough (0.7) · shake = shakes something off (0.9) · sniff (1.0) · turn3 = turns three times before lying down (1.6) · draw = the tail tip draws on the ground (1.4)
 * bow (1.0) · shy = one hop back from a hand (0.5) · freeze = nothing at all for half a second, one ear moves (0.6) · pounce (0.7) · yawn (1.4) · ears = both ears up: it heard its name (0.8)
 */
export const FOX_ACTS = { point: 1.2, nudge: 0.9, snap: 0.6, chew: 1.2, sneeze: 0.8, cough: 0.7, shake: 0.9, sniff: 1, turn3: 1.6, draw: 1.4, bow: 1, shy: 0.5, freeze: 0.6, pounce: 0.7, yawn: 1.4, ears: 0.8 } as const;
export type FoxAct = keyof typeof FOX_ACTS;

/** What the character artist's fox has to offer. */
export interface FoxBody extends Actor {
  pose(name: FoxPose): void;
  /** Plays a short act; the mind waits FOX_ACTS[name] seconds. */
  act(name: FoxAct): void;
}

const v = new Vector3(), w = new Vector3();
type Mode = 'follow' | 'stay' | 'errand' | 'sleep' | 'gone';

/** The mind. One for the whole game: it travels with her from place to place. */
export class Fox {
  mode: Mode = 'gone';
  /** Set by the stage when a place starts. */
  ctx: SceneCtx | null = null;
  private idle = 0;
  private think = 0;
  private waited = 0;
  private home = new Vector3();
  private pose: FoxPose = 'stand';
  private job = 0;
  private seed = 1;
  constructor(public body: FoxBody) {}

  private rand(): number { this.seed = (Math.imul(this.seed, 1103515245) + 12345) & 0x7fffffff; return this.seed / 0x7fffffff; }
  private get her(): Actor { return this.ctx!.player; }
  setPose(p: FoxPose): void { if (p !== this.pose) { this.pose = p; this.body.pose(p); } }
  get at(): Vector3 { return this.body.pos; }

  // ───────────────────────────────────────── what a scene can say

  /** Walks with her: a little ahead, a little behind, never in the way. */
  follow(): void { this.show(); this.job++; this.mode = 'follow'; this.waited = 0; this.setPose('stand'); this.body.lookAt(this.her); }
  /** Goes somewhere and stays there until told otherwise. Resolves when it sits. */
  async sit(at: Spot, o: { pose?: FoxPose; look?: Spot | null; speed?: number } = {}): Promise<void> {
    const job = this.start('stay');
    if (!(await this.go(at, job, o.speed))) return;
    this.home.copy(this.body.pos); this.setPose(o.pose ?? 'sit'); this.body.lookAt(o.look === undefined ? this.her : o.look);
  }
  look(at: Spot | null): void { this.body.lookAt(at); }
  async sleep(at?: Spot): Promise<void> { const job = this.start('sleep'); if (at && !(await this.go(at, job))) return; await this.do('turn3'); if (job === this.job) this.setPose('sleep'); }
  hide(): void { this.job++; this.mode = 'gone'; this.body.visible = false; this.body.stop(); }
  show(at?: Spot, yaw?: number): void { this.body.visible = true; if (at) this.body.place(at, yaw); if (this.mode === 'gone') { this.mode = 'stay'; this.home.copy(this.body.pos); } }
  /** One short act. Resolves when it is over. */
  async do(act: FoxAct): Promise<void> { this.body.act(act); if (act === 'sneeze' || act === 'cough' || act === 'yawn' || act === 'ears') audio.sfx('fox'); await this.ctx!.wait(FOX_ACTS[act]); }

  private start(m: Mode): number { this.show(); this.mode = m; this.idle = 0; return ++this.job; }
  private async go(at: Spot, job: number, speed?: number): Promise<boolean> {
    this.setPose('stand');
    await this.body.walkTo(at, { near: 0.1, speed: speed ?? this.body.speed });
    return job === this.job && !this.ctx?.gone;
  }

  // ───────────────────────────────────────── reactions, never a judgement

  /** Something worked. Chest out, walks past her. */
  cheer(): void { if (this.mode === 'gone' || this.mode === 'sleep') return; this.body.hop(0.3); void this.do('ears'); if (this.mode === 'follow') { this.setPose('proud'); this.waited = -1.5; } audio.sfx('foxhop'); }
  /** Something did not. It has just noticed something interesting somewhere else. */
  shrug(): void { if (this.mode === 'gone' || this.mode === 'sleep') return; const p = this.body.pos, a = this.rand() * 6.28; this.body.lookAt([p.x + Math.sin(a) * 4, p.y + 2 + this.rand(), p.z + Math.cos(a) * 4]); void this.do('freeze'); this.waited = 0; this.lookBack = 2.2; }
  /** Somebody reaches for it. */
  async shy(from: Spot): Promise<void> {
    spotOf(from, this.body.pos.y, v); w.copy(this.body.pos).sub(v).setY(0); if (w.lengthSq() < 1e-4) w.set(1, 0, 0); w.normalize().multiplyScalar(1).add(this.body.pos);
    this.ctx?.nav.snap(w, this.body.pos);
    this.body.act('shy'); this.body.hop(0.35); audio.sfx('foxhop');
    await this.body.walkTo([w.x, w.y, w.z], { speed: 6 }); this.body.lookAt(this.her);
  }
  private lookBack = 0;

  // ───────────────────────────────────────── help: the three steps

  /** Goes to a thing, sits, looks at it and back at her. */
  async pointAt(at: Vector3, near = 0.9): Promise<void> {
    if (!this.ctx) return;
    const job = this.start('errand'), c = this.ctx;
    v.copy(at); c.nav.snap(v, this.body.pos);
    if (!(await this.go([v.x, v.y, v.z], job, this.body.speed * 1.3))) { /* somebody else needs it */ if (job !== this.job) return; }
    void near;
    this.setPose('sit'); this.body.lookAt([at.x, at.y, at.z]); await this.do('point'); if (job !== this.job) return;
    this.body.lookAt(this.her); await c.wait(1.1); if (job !== this.job) return;
    this.body.lookAt([at.x, at.y, at.z]);
    c.after(6, () => { if (job === this.job) this.follow(); });
  }
  /** Walks from the clue to the thing and back, for exercise. */
  async pace(a: Vector3, b: Vector3): Promise<void> {
    if (!this.ctx) return;
    const job = this.start('errand');
    for (const p of [a, b, a]) { v.copy(p); this.ctx.nav.snap(v, this.body.pos); if (!(await this.go([v.x, v.y, v.z], job, this.body.speed * 1.2)) && job !== this.job) return; this.body.lookAt([p.x, p.y, p.z]); await this.ctx.wait(0.7); if (job !== this.job) return; }
    await this.do('point');
    if (job === this.job) this.follow();
  }

  // ───────────────────────────────────────── every frame

  update(dt: number): void {
    const c = this.ctx; if (!c || this.mode === 'gone') return;
    if (this.lookBack > 0 && (this.lookBack -= dt) <= 0) this.body.lookAt(this.her);
    if (this.mode !== 'follow') return;
    const b = this.body, h = this.her, d = Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z);
    this.think -= dt;
    if (h.walking || h.gait > 0.1) this.waited = Math.min(0, this.waited + dt); else this.waited += dt;
    if (d > 2.1 && this.think <= 0) {
      this.think = 0.4;
      // Beside her path, on the side where it already is: it never crosses in front of her feet.
      const side = (b.pos.x - h.pos.x) * Math.cos(h.yaw) - (b.pos.z - h.pos.z) * Math.sin(h.yaw) > 0 ? 1 : -1, ahead = h.gait > 0.3 ? 0.7 : 0.1;
      w.set(h.pos.x + Math.cos(h.yaw) * side * 1.05 + Math.sin(h.yaw) * ahead, h.pos.y, h.pos.z - Math.sin(h.yaw) * side * 1.05 + Math.cos(h.yaw) * ahead);
      if (c.nav.empty || c.nav.snap(w, h.pos)) { this.setPose('stand'); void b.walkTo(w, { near: 0.15, speed: Math.min(6, h.speed * (d > 5 ? 1.9 : 1.15)) }); }
    }
    if (b.walking) { this.idle = 0; return; }
    // Standing around: sits down, sniffs, yawns, lies down.
    this.idle += dt;
    if (this.waited > 1.2 && this.pose === 'stand') this.setPose('sit');
    if (this.waited > 22 && this.pose === 'sit') this.setPose('lie');
    if (this.idle > 5 + this.rand() * 0.02) { this.idle = -this.rand() * 6; if (this.pose !== 'lie') b.act(this.rand() < 0.6 ? 'sniff' : 'yawn'); }
  }
  report(): unknown { return { mode: this.mode, pose: this.pose, at: [Math.round(this.body.pos.x * 10) / 10, Math.round(this.body.pos.z * 10) / 10] }; }
}

// ───────────────────────────────────────── the stand-in

const RIG = new Rig([['hips', null, [0, 0.16, -0.08]], ['chest', 'hips', [0, 0.18, 0.08]], ['head', 'chest', [0, 0.3, 0.16]], ['earL', 'head', [0.05, 0.4, 0.14]], ['earR', 'head', [-0.05, 0.4, 0.14]], ['tail', 'hips', [0, 0.2, -0.16]], ['fl', 'chest', [0.05, 0.14, 0.12]], ['fr', 'chest', [-0.05, 0.14, 0.12]], ['bl', 'hips', [0.05, 0.14, -0.12]], ['br', 'hips', [-0.05, 0.14, -0.12]]]);
export class PaperFox extends Actor implements FoxBody {
  private readonly p: Puppet<(typeof RIG.names)[number]>;
  private want: FoxPose = 'stand';
  private k: Record<string, number> = { sit: 0, lie: 0, proud: 0, back: 0 };
  private act_: FoxAct | null = null;
  private actT = 0;
  constructor() {
    super('fox'); this.speed = 3.1; this.stride = 0.32;
    const g = new Geo(5), j = RIG.id; g.paint({ color: '#f7f3ea', kind: 'paper', word: CH_ALWAYS });
    const tri = (a: V3, b: V3, c: V3, joint: number, color?: string) => g.tri(a, b, c, { double: true, joint, color });
    // folded planes only: no curves anywhere
    tri([0, 0.32, 0.18], [0.09, 0.12, 0.1], [0, 0.2, -0.16], j.chest); tri([0, 0.32, 0.18], [0, 0.2, -0.16], [-0.09, 0.12, 0.1], j.chest, '#ece5d6');
    tri([0, 0.24, -0.02], [0.08, 0.1, -0.16], [0, 0.22, -0.2], j.hips); tri([0, 0.24, -0.02], [0, 0.22, -0.2], [-0.08, 0.1, -0.16], j.hips, '#ece5d6');
    tri([0, 0.4, 0.12], [0.085, 0.34, 0.14], [0, 0.27, 0.36], j.head); tri([0, 0.4, 0.12], [0, 0.27, 0.36], [-0.085, 0.34, 0.14], j.head, '#efe8da');
    tri([0.03, 0.38, 0.14], [0.09, 0.36, 0.13], [0.075, 0.5, 0.11], j.earL); tri([-0.03, 0.38, 0.14], [-0.075, 0.5, 0.11], [-0.09, 0.36, 0.13], j.earR);
    tri([0, 0.2, -0.16], [0.05, 0.3, -0.36], [0, 0.42, -0.42], j.tail); tri([0, 0.2, -0.16], [0, 0.42, -0.42], [-0.05, 0.3, -0.36], j.tail, '#ece5d6'); tri([0.012, 0.4, -0.41], [0, 0.47, -0.45], [-0.012, 0.4, -0.41], j.tail, '#23222b');
    for (const [x, z, n] of [[0.05, 0.12, j.fl], [-0.05, 0.12, j.fr], [0.05, -0.12, j.bl], [-0.05, -0.12, j.br]] as const) tri([x - 0.02, 0.15, z], [x + 0.02, 0.15, z], [x, 0, z + 0.015], n);
    this.p = new Puppet(RIG, g.bake()); this.wear(this.p);
  }
  pose(n: FoxPose): void { this.want = n; }
  act(n: FoxAct): void { this.act_ = n; this.actT = 0; }
  protected override animate(dt: number): void {
    const b = this.p.j, k = this.k, s = (this.walked / this.stride) * Math.PI, g = this.gait, e = 1 - Math.exp(-10 * dt), to = (n: string, x: number) => { k[n] += (x - k[n]) * e; };
    to('sit', this.want === 'sit' || this.want === 'proud' || this.want === 'offended' || this.want === 'beg' ? 1 : 0); to('lie', this.want === 'lie' || this.want === 'sleep' || this.want === 'flat' || this.want === 'crouch' ? 1 : 0); to('proud', this.want === 'proud' ? 1 : 0);
    const sit = k.sit * (1 - g), lie = k.lie * (1 - g), br = Math.sin(this.t * 2.1) * 0.02;
    b.hips.y = -0.09 * lie - 0.03 * sit + Math.abs(Math.cos(s)) * 0.02 * g; b.hips.rx = -0.5 * sit; b.chest.rx = 0.25 * sit - 0.15 * k.proud + br; b.head.rx = this.lookPitch + 0.25 * sit + 0.5 * lie; b.head.ry = this.lookYaw;
    b.tail.ry = Math.sin(this.t * 1.7) * 0.25; b.tail.rx = 0.6 * sit + 0.5 * lie; b.earL.rx = Math.sin(this.t * 0.9) > 0.97 ? -0.5 : 0; b.earR.rx = 0;
    for (const [n, f] of [['fl', 0], ['fr', Math.PI], ['bl', Math.PI], ['br', 0]] as const) b[n].rx = Math.sin(s + f) * 0.7 * g + (n[0] === 'b' ? 0.9 * sit : 0.35 * sit) + (n[0] === 'b' ? 1.2 : -1.2) * lie;
    if (this.act_) {
      this.actT += dt; const u = this.actT / FOX_ACTS[this.act_], q = Math.sin(Math.min(1, u) * Math.PI);
      switch (this.act_) {
        case 'point': b.head.rx -= 0.15 * q; b.earL.rx = -0.4 * q; break;
        case 'nudge': case 'sniff': b.head.rx += 0.7 * q; break;
        case 'snap': case 'pounce': b.head.rx -= 0.6 * q; b.hips.y += 0.1 * q; break;
        case 'sneeze': case 'cough': b.head.rx += (u < 0.5 ? -0.4 : 0.9) * q; break;
        case 'shake': b.head.rz = Math.sin(this.actT * 40) * 0.35 * q; b.tail.ry += Math.sin(this.actT * 40) * 0.5 * q; break;
        case 'draw': b.tail.rx += 1.5 * q; b.tail.ry += Math.sin(this.actT * 9) * 0.5; break;
        case 'bow': b.chest.rx += 0.6 * q; b.head.rx += 0.4 * q; break;
        case 'turn3': b.hips.ry = u * Math.PI * 6; break;
        case 'ears': b.earL.rx = b.earR.rx = -0.5 * q; b.head.rx -= 0.2 * q; break;
        default: break;
      }
      if (u >= 1) { this.act_ = null; b.head.rz = 0; b.hips.ry = 0; }
    }
  }
}
