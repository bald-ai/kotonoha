/**
 * The hint ladder, without the fox: look → think → show. Counts only time in which nothing useful happened.
 *
 *   ladder.tick(dt)     returns the step to take now, or 0. By itself it only says where to look and what to think: the answer is hers
 *                       (except with the setting "It cannot keep a secret")
 *   ladder.ask()        she called the fox: the next step at once, but the answer only at the third question of her own
 *   ladder.progress()   something useful happened: back to the start
 */
export type Step = 1 | 2 | 3;
/** Seconds without progress until look, think, show, by the setting "The fox may help": a little, a lot, it cannot keep a secret. */
export const PATIENCE: Readonly<Record<1 | 2 | 3, readonly number[]>> = { 1: [120, 240, Infinity], 2: [70, 130, Infinity], 3: [20, 35, 50] };

export class Ladder {
  /** 0 = nothing said yet. */
  step: 0 | Step = 0;
  /** Seconds without progress. */
  idle = 0;
  /** After step 3 it starts again at the next puzzle; this counts how often help was taken, for the playtest notes. */
  taken = 0;
  /** Her own questions at this puzzle. What the fox said by itself is not one of them (two testers felt robbed when their second question solved it). */
  asked = 0;
  /** Seconds in which she has not clicked anything at all (default setting only): then the first small sign comes after 45, she may not know that she can do something. */
  private still = 0; private presses = -1;
  /** How much time trying things has bought so far at this step: a minute at most. Who tries one thing after the other for minutes is stuck (Jonas: "silent for five minutes, just when I am stuck"). */
  private lent = 0;
  constructor(public level: 1 | 2 | 3 = 2) {}
  progress(): void { this.idle = this.still = this.lent = 0; this.step = 0; this.asked = 0; }
  /** She did something, though it changed nothing (looked at a clue, tried a leaf): give her a little more time. */
  busy(seconds = 8): void { const t = PATIENCE[this.level][this.step] ?? Infinity, d = Math.min(Math.max(0, this.idle - (t - seconds)), this.idle, 60 - this.lent); this.lent += d; this.idle -= d; this.still = Math.min(this.still, 45 - seconds); }
  tick(dt: number, presses = this.presses): 0 | Step {
    if (presses !== this.presses) { this.presses = presses; this.still = 0; } this.idle += dt; this.still += dt;
    return this.step < 3 && this.idle >= PATIENCE[this.level][this.step] || this.step === 0 && this.level === 2 && presses >= 0 && this.still >= 45 ? this.up() : 0;
  }
  ask(): Step {
    const p = PATIENCE[this.level]; this.asked++;
    if (this.step >= 2 && this.asked < 3 && this.level < 3) { this.taken++; return 2; } // once more, in other words
    const s = this.up(); this.idle = Math.max(this.idle, Number.isFinite(p[s - 1]) ? p[s - 1] : 0); return s;
  }
  private up(): Step { this.lent = 0; this.step = Math.min(3, this.step + 1) as Step; this.taken++; return this.step; }
}
