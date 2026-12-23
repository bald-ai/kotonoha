/**
 * The fox: a little mind that follows, waits, sits, sniffs, shies away, sleeps, reacts, and helps. The body and all its acts are src/chars/fox.ts.
 *
 *   g.fox.sit([2, 0, 5])          go there and sit                  g.fox.follow()      walk with her again
 *   g.fox.look(at)                look at something                 g.fox.sleep(at)     curl up (in the envelope, on her boots)
 *   g.fox.hide()  .show(at)       not in this scene (yet)           await g.fox.do('sneeze')   any act of the body
 *   g.fox.bag()                   rides in her bag, nose out: hints come from there
 *   g.fox.attend(at)              for a hint: goes there and sits, and later goes back to what it did before
 *
 * What it never does: unfold, let itself be touched, judge. When she is wrong it finds something else to look at (docs/STORY.md §2).
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { spotOf, type Actor, type Spot } from '../core/actor';
import type { SceneCtx } from '../core/scene';
import { Fox as Body, type FoxAct } from '../chars';
import { fx } from '../fx';

export type { FoxAct };
const v = new Vector3(), w = new Vector3();
type Mode = 'follow' | 'stay' | 'errand' | 'sleep' | 'bag' | 'gone';

/** The mind. One for the whole game: it travels with her from place to place. */
export class FoxMind {
  mode: Mode = 'gone';
  /** The place it is in. */
  ctx: SceneCtx | null = null;
  readonly body = new Body();
  private idle = -0;
  private think = -0;
  private waited = -0;
  private pose: FoxAct = 'sit';
  private job = 0;
  private seed = 1;
  private lookBack = -0;
  /** What it was doing when it went off to help, and how many seconds it still stays there (0 = its business is not done yet). */
  private before: { mode: Mode; at: Vector3; yaw: number; pose: FoxAct } | null = null;
  private linger = -0;

  private rand(): number { this.seed = (Math.imul(this.seed, 1103515245) + 12345) & 0x7fffffff; return this.seed / 0x7fffffff; }
  private get her(): Actor { return this.ctx!.player; }
  /** What it does when nothing is asked of it: stand, sit, lie, sleep, proud, sulk (sits with its back to you), flat (plays dead), innocent. */
  settle(p: FoxAct): void { if (p !== this.pose || this.body.base !== p) { this.pose = p; this.body.settle(p); } }
  get at(): Vector3 { return this.body.pos; }
  /** Where one points when one means it: its chest, or her bag while it rides there. false = it is not in this place. */
  spot(out: Vector3): boolean { if (this.mode === 'gone' || !this.ctx) return false; const bag = this.mode === 'bag', p = bag ? this.her.pos : this.body.pos; if (!(bag ? this.her : this.body).visible) return false; out.set(p.x, p.y + (bag ? 0.5 : 0.28), p.z); return true; }
  get here(): boolean { return this.mode !== 'gone' && this.mode !== 'bag'; }

  // ───────────────────────────────────────── what a scene can say

  /** Walks with her: a little ahead, a little behind, never in the way. */
  follow(): void { this.show(); this.job++; this.before = null; this.linger = 0; this.mode = 'follow'; this.waited = 0; this.settle('stand'); this.body.lookAt(this.her); }
  /** Goes somewhere and stays there until told otherwise. Resolves when it sits. */
  async sit(at: Spot, o: { pose?: FoxAct; look?: Spot | null; speed?: number } = {}): Promise<void> {
    const job = this.start('stay');
    if (!(await this.go(at, job, o.speed))) return;
    // its legs are still moving: a pose given now would be thrown away by the next step
    await this.ctx!.until(() => this.body.gait < 0.03 || job !== this.job); if (job !== this.job) return;
    this.settle(o.pose ?? 'sit'); this.body.lookAt(o.look === undefined ? this.her : o.look);
  }
  look(at: Spot | null): void { if (this.here) this.body.lookAt(at); }
  /** Turns three times and curls up. */
  async sleep(at?: Spot): Promise<void> { const job = this.start('sleep'); if (at && !(await this.go(at, job))) return; for (let i = 0; i < 3 && job === this.job; i++) await this.body.turnTo(this.body.yaw + 2.1); if (job === this.job) this.settle('sleep'); }
  hide(): void { this.job++; this.before = null; this.linger = 0; this.mode = 'gone'; this.body.stop(); this.body.visible = false; }
  /** In her bag, only the nose looks out (the courier's body shows it). Hints still come. */
  bag(): void { this.hide(); this.mode = 'bag'; }
  show(at?: Spot, yaw?: number): void { this.body.visible = true; if (at) this.body.place(at, yaw); if (!this.here) { this.mode = 'stay'; this.job++; } }
  /** Any act of the body, once. Resolves when it is over. */
  async do(act: FoxAct): Promise<void> {
    if (!this.here) return;
    if (act === 'sneeze' || act === 'cough' || act === 'yawn') audio.sfx('fox');
    await this.body.play(act);
  }
  private start(m: Mode): number { this.show(); this.mode = m; this.idle = 0; this.linger = 0; if (m !== 'errand') this.before = null; return ++this.job; }
  private async go(at: Spot, job: number, speed?: number): Promise<boolean> {
    this.settle('stand');
    await this.body.walkTo(at, { near: 0.1, speed: speed ?? this.body.speed });
    return job === this.job && !this.ctx?.gone;
  }

  // ───────────────────────────────────────── reactions, never a judgement

  /** Something worked. */
  cheer(): void { if (!this.here || this.mode === 'sleep') return; audio.sfx('foxhop'); void this.do(this.rand() < 0.5 ? 'joy' : 'nod'); if (this.mode === 'follow') this.waited = -1.5; }
  /** Something did not. It has just noticed something interesting somewhere else. */
  shrug(): void { if (!this.here || this.mode === 'sleep') return; const p = this.body.pos, a = this.rand() * 6.28; this.body.lookAt([p.x + Math.sin(a) * 4, p.y + 2 + this.rand(), p.z + Math.cos(a) * 4]); if (this.rand() < 0.5) void this.do('look'); this.waited = 0; this.lookBack = 2.2; }
  /** Somebody reaches for it: the hand joke. */
  async shy(from: Actor = this.her): Promise<void> { if (!this.here) return; audio.sfx('foxhop'); await this.body.shy(from); this.body.lookAt(from); }

  // ───────────────────────────────────────── help: the three steps
  // To help, it leaves whatever it was doing, and goes back to it afterwards: walks with her again, or sits where the scene had put it.

  /** Goes to a thing, sits, points at it, looks back at her, and stays for a moment. */
  async pointAt(at: Vector3): Promise<void> {
    if (!this.ctx || !this.here) return;
    const job = this.lend(), c = this.ctx, x = at.x, y = at.y, z = at.z;
    v.copy(at); c.nav.snap(v, this.body.pos);
    if (!(await this.go([v.x, v.y, v.z], job, this.body.speed * 1.3))) return;
    await this.body.turnTo([x, z]); if (job !== this.job) return;
    if (fx) { fx.sparkle([x, y, z], { size: Math.max(0.5, 40 / c.cam.pixelsPerMetre(x, y, z)), quiet: true }); audio.sfx('sparkle', { gain: 0.3, pan: fx.pan([x, y, z]) }); }
    this.body.lookAt([x, y, z]); this.settle('point'); await c.wait(1.5); if (job !== this.job) return;
    this.settle('sit'); this.body.lookAt(this.her); await c.wait(1.2); if (job !== this.job) return;
    this.body.lookAt([x, y, z]); this.linger = 6;
  }
  /** Walks from the clue to the thing and back, for exercise. `there` runs beside the thing. */
  async pace(a: Vector3, b: Vector3, there?: () => Promise<void>): Promise<void> {
    if (!this.ctx || !this.here) { await there?.(); return; }
    const job = this.lend(), c = this.ctx, stops = [a.clone(), b.clone(), a.clone()];
    for (const [i, p] of stops.entries()) {
      v.copy(p); c.nav.snap(v, this.body.pos); if (!(await this.go([v.x, v.y, v.z], job, this.body.speed * (i < 2 ? 1.7 : 1.1)))) return;
      this.body.lookAt([p.x, p.y, p.z]); await c.wait(i < 2 ? 0.45 : 0.7); if (job !== this.job) return;
      if (i === 1 && there) { await there(); if (job !== this.job) return; }
    }
    this.settle('sit'); this.linger = 4;
  }
  /** Goes there and sits: a hint, too. While it rides in her bag it stays in the bag. */
  async attend(at: Spot, o: { pose?: FoxAct; look?: Spot | null; speed?: number } = {}): Promise<void> {
    if (!this.ctx || !this.here) return;
    const job = this.lend();
    if (!(await this.go(at, job, o.speed ?? this.body.speed * 1.2))) return;
    this.settle(o.pose ?? 'sit'); this.body.lookAt(o.look === undefined ? this.her : o.look); this.linger = 14;
  }
  /** Something useful happened: no need to stay any longer. */
  thanks(): void { if (this.mode === 'errand') this.linger = 1.4; }
  private lend(): number {
    const b = this.body;
    if (this.mode !== 'errand') this.before = { mode: this.mode, at: b.pos.clone(), yaw: b.yaw, pose: this.pose };
    return this.start('errand');
  }
  private async back(): Promise<void> {
    const w = this.before, b = this.body;
    if (!w || w.mode === 'follow') { this.follow(); return; }
    const job = this.start(w.mode);
    if (!(await this.go([w.at.x, w.at.y, w.at.z], job))) return;
    if (b.pos.distanceTo(w.at) > 0.3) { b.hop(0.4); await this.ctx!.wait(0.25); if (job !== this.job) return; b.place([w.at.x, w.at.y, w.at.z]); } // it sat on something
    await b.turnTo(w.yaw); if (job !== this.job) return;
    this.settle(w.pose); this.body.lookAt(w.mode === 'sleep' ? null : this.her);
  }

  // ───────────────────────────────────────── every frame

  update(dt: number): void {
    const c = this.ctx; if (!c || !this.here) return;
    if (this.lookBack > 0 && (this.lookBack -= dt) <= 0) this.body.lookAt(this.her);
    const b = this.body, h = this.her, d = Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z);
    if (this.linger > 0 && !c.app.rooted && (this.linger -= d > 7 && h.walking ? dt * 4 : dt) <= 0) { void this.back(); return; } // (from a looking stone she cannot see it: it waits until she looks up)
    if (this.mode !== 'follow') return;
    this.think -= dt;
    if (h.walking || h.gait > 0.1) this.waited = Math.min(0, this.waited + dt); else this.waited += dt;
    if (d > 2.1 && this.think <= 0) {
      this.think = 0.4;
      // Beside her path, on the side where it already is: it never crosses in front of her feet.
      const side = (b.pos.x - h.pos.x) * Math.cos(h.yaw) - (b.pos.z - h.pos.z) * Math.sin(h.yaw) > 0 ? 1 : -1, ahead = h.gait > 0.3 ? 0.7 : 0.1;
      w.set(h.pos.x + Math.cos(h.yaw) * side * 1.05 + Math.sin(h.yaw) * ahead, h.pos.y, h.pos.z - Math.sin(h.yaw) * side * 1.05 + Math.cos(h.yaw) * ahead);
      if (c.nav.empty || c.nav.snap(w, h.pos)) { this.settle('stand'); void b.walkTo(w, { near: 0.15, speed: Math.min(6, h.speed * (d > 5 ? 1.9 : 1.15)) }); }
    }
    if (b.walking) { this.idle = 0; return; }
    // Standing around: sits down, sniffs, scratches, yawns, lies down.
    this.idle += dt;
    if (this.waited > 1.2 && this.pose === 'stand') this.settle('sit');
    if (this.waited > 26 && this.pose === 'sit') this.settle('lie');
    if (this.idle > 6 && this.pose !== 'lie') { this.idle = -this.rand() * 7; const r = this.rand(); void this.body.play(r < 0.35 ? 'sniff' : r < 0.6 ? 'tilt' : r < 0.8 ? 'scratch' : 'yawn'); }
  }
  report(): unknown { return { mode: this.mode, pose: this.pose, at: [Math.round(this.body.pos.x * 10) / 10, Math.round(this.body.pos.z * 10) / 10] }; }
}
void spotOf;
