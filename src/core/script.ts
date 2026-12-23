/**
 * Script — time for cutscenes and little animations, driven by the game clock.
 *
 *   await s.wait(0.5);
 *   await s.tween(1.2, (k) => { door.rotation.y = k * 1.5; door.updateMatrix(); });
 *   await s.until(() => player.pos.x > 4);
 *   await Promise.all([cam.play(shot, 2), fox.walkTo([3, 0, 1])]);
 *
 * Use the one on the scene context (ctx.wait, ctx.tween, ...). When the player leaves the scene, everything still
 * waiting is dropped: code after the `await` simply never runs, so there is nothing to clean up.
 * Updating allocates nothing; only starting something does.
 */
import { ease, type Ease } from './ease';

interface Task {
  t: number;
  d: number;
  fn: ((k: number) => void) | null;
  cond: (() => boolean) | null;
  loop: (() => void) | null;
  e: Ease;
  done: (() => void) | null;
  dead: boolean;
}

export class Script {
  private tasks: Task[] = [];
  /** Seconds of game time this script has seen. */
  time = -0;

  /** Continue after `seconds` of game time. */
  wait(seconds: number): Promise<void> { return this.add(seconds, null, null); }
  /** Continue on the next frame. */
  frame(): Promise<void> { return this.add(0, null, null); }
  /** Calls fn(k) every frame with k going 0 → 1 (eased), always ending exactly on 1. */
  tween(seconds: number, fn: (k: number) => void, e: Ease = ease.inOut): Promise<void> { return this.add(seconds, fn, null, e); }
  /** Continue as soon as cond() is true (checked once per frame). */
  until(cond: () => boolean): Promise<void> { return cond() ? Promise.resolve() : this.add(0, null, cond); }
  /** Call fn every `seconds`. Returns a function that stops it. */
  every(seconds: number, fn: () => void): () => void {
    const task: Task = { t: 0, d: seconds, fn: null, cond: null, loop: fn, e: ease.linear, done: null, dead: false };
    this.tasks.push(task);
    return () => { task.dead = true; };
  }
  /** Call fn once, later. Returns a function that cancels it. */
  after(seconds: number, fn: () => void): () => void {
    const task: Task = { t: 0, d: seconds, fn: null, cond: null, loop: null, e: ease.linear, done: fn, dead: false };
    this.tasks.push(task);
    return () => { task.dead = true; };
  }
  /** Something is still running or waiting (repeating timers don't count). */
  get busy(): boolean { for (const t of this.tasks) if (!t.dead && !t.loop) return true; return false; }

  private add(d: number, fn: ((k: number) => void) | null, cond: (() => boolean) | null, e: Ease = ease.linear): Promise<void> {
    if (fn) fn(e(0));
    return new Promise((done) => { this.tasks.push({ t: 0, d, fn, cond, loop: null, e, done, dead: false }); });
  }

  update(dt: number): void {
    this.time += dt;
    const list = this.tasks, n = list.length; // tasks added while running start next frame
    let keep = 0;
    for (let i = 0; i < n; i++) {
      const k = list[i];
      if (!k.dead) {
        k.t += dt;
        if (k.loop) {
          if (k.t >= k.d) { k.t = k.d > 0 ? k.t % k.d : 0; k.loop(); }
        } else if (k.cond) {
          if (k.cond()) k.dead = true;
        } else if (k.t >= k.d) {
          k.dead = true;
          if (k.fn) k.fn(k.e(1));
        } else if (k.fn) k.fn(k.e(k.t / k.d));
        if (k.dead && k.done) k.done();
      }
      if (!k.dead) list[keep++] = k;
    }
    if (keep !== n) {
      for (let i = n; i < list.length; i++) list[keep++] = list[i];
      list.length = keep;
    }
  }
  /** Forget everything that is still pending. */
  clear(): void { for (const t of this.tasks) t.dead = true; this.tasks.length = 0; }
}
