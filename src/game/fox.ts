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
import { perch } from '../core/sight';
import { Fox as Body, type FoxAct } from '../chars';
import { fx } from '../fx';
import type { V3 } from '../kit/geo';
import { flockNear } from '../fx/life';

export type { FoxAct };
const v = new Vector3(), w = new Vector3(), at2 = { x: 0, y: 0 };
/** What it does when she does something. */
const COPY: Record<string, FoxAct> = { snowhat: 'shake', shiver: 'shiver', tug: 'shake', pat: 'scratch', breath: 'sneeze', look: 'look', nod: 'nod', bow: 'bow', boot: 'paws', stumble: 'tilt' };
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
  /** It sits there to show something: now it is what one means, also among other figures. */
  get showing(): boolean { return this.mode === 'errand'; }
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

  /** Beside the thing, not on it: it covers nothing, one sees it, and nobody else sits there (it wants to be clicked). */
  private by(at: Vector3): Spot {
    const c = this.ctx!; let r = 0.35, d = 0.45; for (const i of c.items.list) { if (i.id === 'fox') continue; const q = i.pos.distanceTo(at); if (q < d) { d = q; r = Math.max(0.2, Math.min(0.9, i.def.r ?? 0.7)); } }
    const s = perch(c, this.body, at, r); if (s) return [s.x, s.y, s.z]; v.copy(at); c.nav.snap(v, this.body.pos); return [v.x, v.y, v.z];
  }
  /** Goes to a thing, sits, points at it, looks back at her, and stays for a moment. */
  async pointAt(at: Vector3): Promise<void> {
    if (!this.ctx || !this.here) return;
    const job = this.lend(), c = this.ctx, x = at.x, y = at.y, z = at.z;
    if (!(await this.go(this.by(at), job, this.body.speed * 1.3))) return;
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
      if (!(await this.go(this.by(p), job, this.body.speed * (i < 2 ? 1.7 : 1.1)))) return;
      this.body.lookAt([p.x, p.y, p.z]); await c.wait(i < 2 ? 0.45 : 0.7); if (job !== this.job) return;
      if (i === 1 && there) { await there(); if (job !== this.job) return; }
    }
    this.settle('sit'); this.linger = 4;
  }
  /** Goes there and sits: a hint, too. While it rides in her bag it stays in the bag. */
  async attend(at: Spot, o: { pose?: FoxAct; look?: Spot | null; speed?: number; /** at is the thing itself, not a place to sit on */ beside?: boolean } = {}): Promise<void> {
    if (!this.ctx || !this.here) return;
    const job = this.lend();
    if (!(await this.go(o.beside ? this.by(spotOf(at, 0, new Vector3())) : at, job, o.speed ?? this.body.speed * 1.2))) return;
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

  // ───────────────────────────────────────── play: she stands and thinks, and it is a fox
  // Never near anything that can be used, never for long, and it stops in the middle when she walks on.

  private set = false; private ahead = false;
  private fun = 0; private playing = false; private games = 0; private next = 9; private copied: string | null = null;
  private stopPlay(): void { if (!this.playing) return; this.playing = false; this.fun++; this.settle('stand'); this.body.lookAt(this.her); this.think = 0; }
  /** Is this a place for games: free, at her height, and no thing or person near it? */
  private lawn(x: number, z: number): Spot | null {
    const c = this.ctx!, y = c.nav.height(x, z, this.her.pos.y); if (Number.isNaN(y) || !c.nav.free(x, z, y)) return null;
    for (const i of c.items.list) if (i.id !== 'fox' && i.on && !i.def.quiet && Math.hypot(i.pos.x - x, i.pos.z - z) < 0.9 && i.pos.y < y + 1.4) return null;
    for (const a of c.actors) if (a !== this.body && a.visible && Math.hypot(a.pos.x - x, a.pos.z - z) < 0.6) return null;
    return [x, y, z];
  }
  // The pointer wriggles in front of its nose: that is something to catch.
  private tease = 0; private mx = 0; private my = 0;
  private teased(dt: number): boolean {
    const c = this.ctx!, i = c.app.input, d = Math.abs(i.x - this.mx) + Math.abs(i.y - this.my); this.mx = i.x; this.my = i.y; this.tease = Math.max(0, this.tease - dt * 330);
    if (!i.over || i.touch || i.locked || c.app.rooted || d < 1 || !c.cam.project(this.body.pos.x, this.body.pos.y + 0.3, this.body.pos.z, at2) || Math.hypot(at2.x - i.x, at2.y - i.y) > 190) return false;
    this.tease += Math.min(d, 90); if (this.tease < 620) return false; this.tease = 0; return true;
  }
  private async pounce(): Promise<void> {
    const c = this.ctx!, b = this.body, me = ++this.fun, on = (): boolean => me === this.fun && this.mode === 'follow' && this.ctx === c && !c.gone && !c.app.input.locked, aim = (): V3 | null => { c.cam.ray(c.app.input.x, c.app.input.y, v, w); return c.nav.pick(v, w, b.pos, w) && Math.hypot(w.x - b.pos.x, w.z - b.pos.z) < 3.6 ? [w.x, w.y, w.z] : null; };
    this.playing = true; b.relax(); this.next = 12;
    for (let n = 0; n < 4; n++) {
      let at = aim(); if (!at) break; b.lookAt(at); this.settle('wary'); await b.turnTo(at); if (!on()) return; await c.wait(0.28); if (!on()) return;
      at = aim(); if (!at) break; this.settle('stand'); await b.walkTo(at, { near: 0.35, speed: 5.4 }); if (!on()) return; audio.sfx('foxhop', { gain: 0.35 }); void b.play('leap'); await c.wait(0.66); if (!on()) return; fx?.dust([b.pos.x, b.pos.y, b.pos.z], c.mood.num('snow') > 0.4 ? 'snow' : 'ground', { size: 0.13, n: 3 });
      await c.wait(0.25); if (!on()) return; const again = aim(); if (!again || Math.hypot(again[0] - b.pos.x, again[2] - b.pos.z) < 0.7) break;
    }
    b.lookAt(null); this.settle('sit'); await b.play('paw'); if (!on()) return; this.settle('proud'); audio.sfx('fox', { gain: 0.4 }); await c.wait(1.6); if (!on()) return; b.lookAt(this.her); this.settle('sit'); this.playing = false; this.idle = 0;
  }
  private async play(): Promise<void> {
    const c = this.ctx!, b = this.body, h = this.her, me = ++this.fun, on = (): boolean => me === this.fun && this.mode === 'follow' && this.ctx === c && !c.gone && !c.app.input.locked, n = this.games++, bird = flockNear(b.pos.x, b.pos.z, 4.5);
    this.playing = true; this.next = 13 + this.rand() * 12;
    if (bird && n % 3 === 1) { // a bird! On its belly, very slowly … and they are always faster
      const at: Spot = [bird.x, bird.y, bird.z]; b.lookAt(at); await b.turnTo(at); if (!on()) return; this.settle('wary'); await b.walkTo(at, { near: 1.25, speed: 0.55 }); if (!on()) return;
      await c.wait(0.7); if (!on()) return; this.settle('stand'); await b.walkTo(at, { near: 0.25, speed: 5 }); if (!on()) return; void b.play('leap'); await c.wait(1); if (!on()) return; b.lookAt([bird.x, bird.y + 4, bird.z]); await b.play('look'); if (!on()) return; await b.play('offended');
    } else if (n % 3 === 0) { // something comes down out of the air: whatever falls here. It has it under its paw. It has nothing under its paw
      let at: Spot | null = null; for (let t = 0; t < 8 && !at; t++) { const a = this.rand() * 6.28; at = this.lawn(b.pos.x + Math.sin(a) * 1.25, b.pos.z + Math.cos(a) * 1.25); } if (!at || !fx) { this.playing = false; return; }
      const [x, y, z] = at as readonly [number, number, number], snow = c.mood.num('snow') > 0.4, act = c.id[1], up = 2.1, v0 = 0.95;
      fx.flakes.add(x, y + up, z, 0, -v0, 0, { shape: snow ? 'petal' : act === '1' ? 'maple' : act === '2' ? 'leaf' : 'scrap', kind: snow ? 'paper' : 'matte', color: snow ? '#ffffff' : act === '1' ? '#dd612f' : act === '2' ? '#9bb062' : '#fbf7ee', size: 0.085, spin: 2.6, flutter: 0.16, life: 5, from: 1, to: 0, floor: y }, this.rand());
      b.lookAt([x, y + 1.7, z]); void b.play('tilt'); await b.turnTo([x, z]); if (!on()) return; await c.wait(0.7); if (!on()) return; b.relax(); this.settle('wary'); b.lookAt([x, y + 0.6, z]); await c.wait(0.75); if (!on()) return;
      this.settle('stand'); await b.walkTo(at, { near: 0.42, speed: 4.6 }); if (!on()) return; void b.play('leap'); audio.sfx('foxhop', { gain: 0.35 }); await c.wait(0.62); if (!on()) return; fx.dust([x, y, z], snow ? 'snow' : 'ground', { size: 0.14 }); await c.wait(0.3); if (!on()) return;
      b.lookAt(null); this.settle('sit'); await b.play('paw'); if (!on()) return; await b.play('offended');
    } else { // once round her, as fast as it can
      const a0 = Math.atan2(b.pos.x - h.pos.x, b.pos.z - h.pos.z), way = this.rand() < 0.5 ? 1 : -1; this.settle('stand'); audio.sfx('foxhop', { gain: 0.3 }); await b.play('bow', { speed: 1.5 }); if (!on()) return;
      for (let i = 1; i <= 6; i++) { const a = a0 + way * i * 1.05, at = this.lawn(h.pos.x + Math.sin(a) * 1.2, h.pos.z + Math.cos(a) * 1.2); if (!at) break; void h.regard(b, 0.6); await b.walkTo(at, { near: i < 6 ? 0.25 : 0.05, speed: 4.4 }); if (!on()) return; }
      void b.play('joy'); audio.sfx('foxhop', { gain: 0.3 }); await c.wait(1.7);
    }
    if (!on()) return; b.lookAt(h); this.settle('sit'); this.playing = false; this.idle = 0;
  }

  // ───────────────────────────────────────── every frame

  update(dt: number): void {
    const c = this.ctx; if (!c || !this.here) return;
    if (this.lookBack > 0 && (this.lookBack -= dt) <= 0) this.body.lookAt(this.her);
    const b = this.body, h = this.her, d = Math.hypot(h.pos.x - b.pos.x, h.pos.z - b.pos.z);
    if (this.linger > 0 && !c.app.rooted && (this.linger -= d > 7 && h.walking ? dt * 4 : dt) <= 0) { void this.back(); return; } // (from a looking stone she cannot see it: it waits until she looks up)
    if (this.mode !== 'follow') { this.playing = this.ahead = false; return; }
    this.think -= dt;
    if (h.walking || h.gait > 0.1) this.waited = Math.min(0, this.waited + dt); else this.waited += dt;
    if (this.playing) { if (this.waited > 0 && !c.app.input.locked && d < 6) return; this.stopPlay(); }
    // Now and then it knows already where she is going, runs ahead, sits down there and looks back: where are you?
    if (!h.walking) this.set = false; else if (!this.set) { this.set = true; if (h.remaining > 1.7 && d < 5 && this.rand() < 0.4 && h.bound(w)) { const a = Math.atan2(h.pos.x - w.x, h.pos.z - w.z) + (this.rand() < 0.5 ? 1.7 : -1.7); w.x += Math.sin(a) * 1.05; w.z += Math.cos(a) * 1.05; if (c.nav.empty || c.nav.snap(w, h.pos)) { this.ahead = true; this.settle('stand'); audio.sfx('foxhop', { gain: 0.25 }); void b.walkTo(w, { near: 0.1, speed: Math.min(6.4, h.speed * 2.1) }); } } }
    if (this.ahead) { if (h.walking) { this.idle = 0; if (!b.walking && b.gait < 0.03) { this.settle('sit'); b.lookAt(h); } return; } this.ahead = false; }
    if (d > 2.1 && this.think <= 0) {
      this.think = 0.4;
      // Beside her path, on the side where it already is: it never crosses in front of her feet.
      const side = (b.pos.x - h.pos.x) * Math.cos(h.yaw) - (b.pos.z - h.pos.z) * Math.sin(h.yaw) > 0 ? 1 : -1, ahead = h.gait > 0.3 ? 0.7 : 0.1;
      w.set(h.pos.x + Math.cos(h.yaw) * side * 1.05 + Math.sin(h.yaw) * ahead, h.pos.y, h.pos.z - Math.sin(h.yaw) * side * 1.05 + Math.cos(h.yaw) * ahead);
      if (c.nav.empty || c.nav.snap(w, h.pos)) { this.settle('stand'); void b.walkTo(w, { near: 0.15, speed: Math.min(6.4, Math.max(h.speed * (d > 5 ? 1.9 : 1.15), h.walking ? h.mo.walkSpeed * 1.08 : 0)) }); }
    }
    if (b.walking) { this.idle = 0; return; }
    // Standing around: sits down, sniffs, scratches, yawns, lies down.
    this.idle += dt;
    if (this.waited > 1.2 && this.pose === 'stand') this.settle('sit');
    if (this.waited > 80 && this.pose === 'sit') this.settle('lie');
    // What she does, it has to do, too.
    const does = (h as Actor & { act?: string | null }).act ?? null; if (does !== this.copied) { this.copied = does; const mine = does && this.pose !== 'lie' ? COPY[does] : undefined; if (mine && this.rand() < 0.7) { this.idle = -3; c.after(0.55, () => { if (this.mode === 'follow' && !this.playing && b.act === null && !b.walking) void b.play(mine); }); } }
    if (this.waited > 0.8 && b.act === null && this.teased(dt)) { void this.pounce(); return; }
    if ((this.next -= dt) <= 0 && this.waited > 7 && this.pose !== 'lie' && b.act === null && !c.app.input.locked && !c.app.rooted) { void this.play(); return; }
    if (this.idle > 6 && this.pose !== 'lie') { this.idle = -this.rand() * 7; const r = this.rand(); void this.body.play(r < 0.35 ? 'sniff' : r < 0.6 ? 'tilt' : r < 0.8 ? 'scratch' : 'yawn'); }
  }
  report(): unknown { return { mode: this.mode, pose: this.pose, at: [Math.round(this.body.pos.x * 10) / 10, Math.round(this.body.pos.z * 10) / 10] }; }
}
