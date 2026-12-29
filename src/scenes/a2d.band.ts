/**
 * The band on the hill: twenty-one bellies. Each of them has one pattern of one bar, and every pattern fits every other, so it does not matter who is there.
 *
 *   band.on(i)            number i has sat down and joins with the next bar        band.off(i)
 *   band.play = true      from the next bar on                                     band.bar   how many bars have been played
 *
 * ぽんぽこ ぽん: L and R are the paws, a small letter is a soft one. Eight eighths to a bar. From four bellies on they say that word together, every fourth bar;
 * from six on the bamboo plays its tune to it, stem against stem: the same tune that hid in the wood all evening (src/audio/themes/river.ts, bamboo).
 */
import { audio } from '../audio/index.ts';
import type { SfxOpts } from '../audio/names.ts';
import type { Tanuki, Troop } from './a2d.tanuki';
import type { Wood } from './a2d.wood';
import type { Sky } from './a2d.sky';

/** The pace of the tune in the wood: 112. */
export const EIGHTH = 60 / 112 / 2;
/** The drum of the workshop sounds B flat; the wood is in E. */
const ROOT = -6;
/** Low ones first: the ground, the answer, the runs, the jokers. Semitones above ROOT. */
export const PARTS: readonly (readonly [bar: string, pitch: number, gain: number])[] = [
  ['L...R...', -9, 0.55], ['L.....rl', -5, 0.42], ['..L...R.', -2, 0.40], ['L.lr..L.', 0, 0.36], ['...L..R.', 3, 0.34], ['.l.r.l.r', 7, 0.20], ['L..R..L.', 5, 0.32],
  ['....L.rl', -5, 0.36], ['..lr..lr', 10, 0.22], ['L.......', -12, 0.60], ['.L..R...', 0, 0.32], ['....LrLr', 3, 0.30], ['..L..R..', 7, 0.26], ['L.R.L...', -7, 0.38],
  ['......LR', 12, 0.22], ['.r.l..R.', 5, 0.26], ['L...r.l.', -2, 0.34], ['...r...L', 10, 0.24], ['..R.L.r.', 0, 0.30], ['L..l..r.', -9, 0.44], ['lrlrL...', 8, 0.26],
];
/** ぽん ぽこ ぽん */
export const WORD = 'B.lrB...';
/** One plank is a D. e g a b, d, and the same above. */
const NOTE: Record<string, number> = { e: 2, g: 5, a: 7, b: 9, d: 12, E: 14, G: 17, A: 19 };
export const TUNE = ['a.a.b.b.', 'a.b.....', '....Edb.', '........', 'a.a.b.b.', 'd.b.....', 'gab.a.g.', 'e.......', 'E.E.d.b.', 'dba.....', 'a.bd..a.', 'b.......', 'E.E.d.E.', 'GEd...b.', 'abag..g.', 'e...E...'] as const;

export class Band {
  readonly here: boolean[] = PARTS.map(() => false); play = false; bar = 0; private t = 0; private step = -1; /** the one in the middle is he himself */ readonly him = 10; loud = 1;
  /** Called with every beat: 0 .. 7. */ tick: (step: number, bar: number) => void = () => { /* nobody dances */ };
  /** One slip of paper for each of them, written again for every hit. */ private readonly slip: SfxOpts[];
  private readonly stem: SfxOpts = { band: true, gain: 0.5, pitch: 0, pan: 0, delay: 0 };
  constructor(readonly troop: Troop, readonly boss: () => Tanuki | null, readonly wood: Wood, readonly sky: Sky, readonly pan: (i: number) => number) { this.slip = PARTS.map((p, i) => ({ band: true, pitch: p[1] + ROOT, gain: p[2], pan: pan(i), delay: 0.004 })); }
  get count(): number { let n = 0; for (const h of this.here) if (h) n++; return n; }
  /** Begin at once, at the first beat. */
  start(): void { this.play = true; this.t = 0; this.step = -1; this.bar = 0; }
  private paw(i: number, paw: number, k: number): void { if (i === this.him) this.boss()?.beat_(paw, k); else this.troop.hit(i, paw, k); }
  private sound(i: number, gain: number, late: number): void { const s = this.slip[i]; s.gain = Math.min(0.9, gain); s.delay = 0.003 + late + (i * 7 % 5) * 0.002; audio.sfx('pon', s); }
  /** One hit, outside the music: somebody has just sat down and tries his belly. */
  hit(i: number, paw = 0, k = 1, pitch = 0): void { const p = PARTS[i % PARTS.length]; audio.sfx('pon', { pitch: p[1] + ROOT + pitch, gain: Math.min(1, p[2] * 1.7 * k), pan: this.pan(i) }); this.paw(i, paw, k); }
  update(dt: number): void {
    if (!this.play) return; this.t += dt; const s = Math.floor((this.t + 0.030) / EIGHTH); if (s <= this.step) return; this.step = s; // a little ahead, so that every sound can be put exactly where it belongs
    const late = Math.max(0, s * EIGHTH - this.t), e = s % 8, bar = (this.bar = Math.floor(s / 8)), n = this.count; if (!n) return;
    const together = n > 3 && bar % 4 === 3, thin = Math.max(1, n * 0.42) ** -0.3; // (every belly more makes the feast a little louder)
    if (together) {
      const c = WORD[e], big = c === 'B'; if (c !== '.') { let heard = 0; for (let i = 0; i < PARTS.length; i++) { if (!this.here[i]) continue; if (big) { this.paw(i, 0, 1); this.paw(i, 1, 1); } else this.paw(i, c === 'l' ? 0 : 1, 0.7); if (heard < 9) { heard++; this.sound(i, (big ? 0.62 : 0.34) * PARTS[i][2] * 2.2 * this.loud / Math.sqrt(Math.min(9, n) * 0.6), late); } } if (big) { this.wood.beat(Math.min(1.9, 0.5 + n * 0.08)); this.sky.beat(Math.min(1.6, n * 0.09)); } }
    } else {
      for (let i = 0; i < PARTS.length; i++) { if (!this.here[i]) continue; const p = PARTS[i], c = p[0][e]; if (c === '.') continue; const k = c === 'l' || c === 'r' ? 0.55 : 1; this.paw(i, c === 'L' || c === 'l' ? 0 : 1, k); this.sound(i, p[2] * k * thin * 2.1 * this.loud, late); }
      if (e === 0 || (e === 4 && n > 4)) { this.wood.beat(Math.min(1.5, 0.25 + n * 0.07)); this.sky.beat(Math.min(1, n * 0.06)); }
    }
    // the stems knock against each other, and it is a tune
    if (n > 5 && bar > 3) { const c = TUNE[bar % 16][e], q = NOTE[c]; if (q !== undefined) { const o = this.stem; o.pitch = q; o.gain = 0.8 * this.loud; o.pan = -0.45 + 0.05 * q; o.delay = 0.003 + late; audio.sfx('xylo', o); if (n > 13) { o.pitch = q - 12; o.gain = 0.44 * this.loud; o.pan = -o.pan!; o.delay += 0.006; audio.sfx('xylo', o); } } }
    this.tick(e, bar);
  }
}
