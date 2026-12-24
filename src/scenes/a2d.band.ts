/**
 * The band on the hill: twenty-one bellies. Each of them has one pattern of one bar, and every pattern fits every other, so it does not matter who is there.
 *
 *   band.on(i)            number i has sat down and joins with the next bar        band.off(i)
 *   band.play = true      from the next bar on                                     band.bar   how many bars have been played
 *
 * ぽんぽこ ぽん: L and R are the paws, a small letter is a soft one. Eight eighths to a bar.
 */
import { audio } from '../audio/index.ts';
import type { Tanuki, Troop } from './a2d.tanuki';
import type { Wood } from './a2d.wood';
import type { Sky } from './a2d.sky';

export const EIGHTH = 0.268;
/** Low ones first: the ground, the answer, the runs, the jokers. Semitones above the drum of the workshop. */
export const PARTS: readonly (readonly [bar: string, pitch: number, gain: number])[] = [
  ['L...R...', -9, 0.55], ['L.....rl', -5, 0.42], ['..L...R.', -2, 0.40], ['L.lr..L.', 0, 0.36], ['...L..R.', 3, 0.34], ['.l.r.l.r', 7, 0.20], ['L..R..L.', 5, 0.32],
  ['....L.rl', -5, 0.36], ['..lr..lr', 10, 0.22], ['L.......', -12, 0.60], ['.L..R...', 0, 0.32], ['....LrLr', 3, 0.30], ['..L..R..', 7, 0.26], ['L.R.L...', -7, 0.38],
  ['......LR', 12, 0.22], ['.r.l..R.', 5, 0.26], ['L...r.l.', -2, 0.34], ['...r...L', 10, 0.24], ['..R.L.r.', 0, 0.30], ['L..l..r.', -9, 0.44], ['lrlrL...', 8, 0.26],
];

export class Band {
  readonly here: boolean[] = PARTS.map(() => false); play = false; bar = 0; private t = 0; private step = -1; /** the one in the middle is he himself */ readonly him = 10; loud = 1;
  /** Called with every beat: 0 .. 7. */ tick: (step: number, bar: number) => void = () => { /* nobody dances */ };
  constructor(readonly troop: Troop, readonly boss: () => Tanuki | null, readonly wood: Wood, readonly sky: Sky, readonly pan: (i: number) => number) {}
  get count(): number { let n = 0; for (const h of this.here) if (h) n++; return n; }
  /** Begin at once, at the first beat. */
  start(): void { this.play = true; this.t = 0; this.step = -1; this.bar = 0; }
  /** One hit, outside the music: somebody has just sat down and tries his belly. */
  hit(i: number, paw = 0, k = 1, pitch = 0): void { const p = PARTS[i % PARTS.length]; audio.sfx('pon', { pitch: p[1] + pitch, gain: Math.min(1, p[2] * 1.7 * k), pan: this.pan(i) }); if (i === this.him) this.boss()?.beat_(paw, k); else this.troop.hit(i, paw, k); }
  update(dt: number): void {
    if (!this.play) return; this.t += dt; const s = Math.floor(this.t / EIGHTH); if (s === this.step) return; this.step = s; const e = s % 8, bar = (this.bar = Math.floor(s / 8)), n = this.count; if (!n) return;
    const thin = 1 / Math.sqrt(Math.max(1, n * 0.42)); let sum = 0;
    for (let i = 0; i < PARTS.length; i++) {
      if (!this.here[i]) continue; const [p, pitch, gain] = PARTS[i], c = p[e]; if (c === '.') continue; const soft = c === 'l' || c === 'r', paw = c === 'L' || c === 'l' ? 0 : 1, k = soft ? 0.55 : 1; sum += k * gain;
      if (i === this.him) this.boss()?.beat_(paw, k); else this.troop.hit(i, paw, k); audio.sfx('pon', { pitch, gain: Math.min(0.9, gain * k * thin * 2.1 * this.loud), pan: this.pan(i) });
    }
    if (e === 0 || (e === 4 && n > 4)) { this.wood.beat(Math.min(1.5, 0.25 + n * 0.07)); this.sky.beat(Math.min(1, n * 0.06)); } void sum; this.tick(e, bar);
  }
}
