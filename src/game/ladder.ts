/**
 * The hint ladder, without the fox: look → think → show. Counts only time in which nothing useful happened. Nobody helps unasked (docs/UI.md §1b): whoever is stuck gets one quiet line, and the
 * fox speaks when she clicks it.
 *
 *   ladder.tick(dt)     'stuck' = no progress for a long time: once, until something useful happens. With the setting "It cannot keep a secret" the steps 1, 2, 3 instead: then the fox comes by itself
 *   ladder.ask()        she called the fox: the next step at once, but the answer only at the third question of her own
 *   ladder.progress()   something useful happened: back to the start
 */
export type Step = 1 | 2 | 3;
/** Seconds without progress until she counts as stuck, by the setting "The fox may help": a little, a lot. */
export const STUCK: Readonly<Record<1 | 2, number>> = { 1: 140, 2: 70 };
/** … and until look, think, show, when it cannot keep a secret. */
export const PATIENCE: readonly number[] = [20, 35, 50];
/** Whoever has not clicked anything at all for so long may not know that she can do something. */
const STILL = 45;

export class Ladder {
  /** 0 = nothing said yet. */
  step: 0 | Step = 0;
  /** Seconds without progress. */
  idle = 0;
  /** After step 3 it starts again at the next puzzle; this counts how often help was taken, for the playtest notes. */
  taken = 0;
  /** Her own questions at this puzzle (two testers felt robbed when their second question solved it). */
  asked = 0;
  /** Seconds in which she has not clicked anything at all. */
  private still = 0; private presses = -1; private told = false;
  /** How much time trying things has bought so far: a minute at most. Who tries one thing after the other for minutes is stuck (Jonas: "silent for five minutes, just when I am stuck"). */
  private lent = 0;
  constructor(public level: 1 | 2 | 3 = 2) {}
  progress(): void { this.idle = this.still = this.lent = 0; this.step = 0; this.asked = 0; this.told = false; }
  /** She did something, though it changed nothing (looked at a clue, tried a leaf): give her a little more time. */
  busy(seconds = 8): void { const t = this.level === 3 ? PATIENCE[this.step] ?? Infinity : STUCK[this.level], d = Math.min(Math.max(0, this.idle - (t - seconds)), this.idle, 60 - this.lent); this.lent += d; this.idle -= d; this.still = Math.min(this.still, STILL - seconds); }
  tick(dt: number, presses = this.presses): 0 | Step | 'stuck' {
    if (presses !== this.presses) { this.presses = presses; this.still = 0; } this.idle += dt; this.still += dt;
    if (this.level === 3) return this.step < 3 && this.idle >= PATIENCE[this.step] ? this.up() : 0;
    if (this.told || (this.idle < STUCK[this.level] && !(this.level === 2 && presses >= 0 && this.still >= STILL))) return 0; this.told = true; return 'stuck';
  }
  ask(): Step {
    this.asked++;
    if (this.step >= 2 && this.asked < 3 && this.level < 3) { this.taken++; return 2; } // once more, in other words
    const s = this.up(); if (this.level === 3) this.idle = Math.max(this.idle, PATIENCE[s - 1]); return s;
  }
  private up(): Step { this.lent = 0; this.step = Math.min(3, this.step + 1) as Step; this.taken++; return this.step; }
}
