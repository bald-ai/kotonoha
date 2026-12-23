/**
 * Governor — keeps the game at the display's own refresh rate by drawing the 3D picture at a slightly lower resolution when the
 * GPU can't keep up, and going back up when it can. Pure logic: feed it frame intervals, read `scale`.
 *
 * It learns the refresh rate from the shortest regular interval it sees, then watches for frames that took longer.
 * After a step up that failed it waits twice as long before trying again, so the picture doesn't pump.
 */
export class Governor {
  static readonly STEPS = [0.5, 0.58, 0.67, 0.76, 0.86, 1];
  private level = Governor.STEPS.length - 1;
  /** Best guess of the display's frame time in ms. */
  period = 1000 / 60;
  /** The last frame intervals in 1/32 ms: whole numbers, so that counting them makes no garbage. */
  private hist = new Int32Array(48);
  private n = 0;
  private late = 0;
  private seen = 0;
  private calm = -0;
  private patience = 2.5;
  private triedUp = false;
  private known = false;
  /** Where the way down began, and how long a picture took there: when painting less brings nothing, the browser is holding the rate down (battery saving), and we go back at once. */
  private from = -1;
  private was = -0;
  /** GPU ms per frame if the browser tells us, else 0. */
  gpu = -0;
  locked = false;

  get scale(): number { return Governor.STEPS[this.level]; }
  /** Which of STEPS that is. */
  get step(): number { return this.level; }
  /** Seconds of good running at full scale since the last change, and how many frames were late in them. */
  private good = -0;
  private goodLate = 0;
  private goodN = 0;
  /** Could the picture be bigger? True after 20 seconds without trouble, if the graphics card (where it can be asked) would still have room. */
  roomFor(factor: number): boolean {
    return this.scale === 1 && this.good > 20 && this.goodLate / Math.max(1, this.goodN) < 0.01 && (this.gpu <= 0 || this.gpu * factor < this.period * 0.6);
  }
  /** The picture size was changed from outside: watch afresh from full scale. */
  restart(): void { this.level = Governor.STEPS.length - 1; this.from = -1; this.patience = 2.5; this.triedUp = false; this.good = this.goodLate = this.goodN = 0; this.clear(); }
  /** Start lower on machines that are likely to struggle. */
  start(level: number): void { this.level = Math.max(0, Math.min(Governor.STEPS.length - 1, level)); }

  /** One frame took `iv` ms (from requestAnimationFrame timestamps). Returns true when the scale changed. */
  frame(iv: number): boolean {
    if (iv <= 0 || iv > 250) { this.late = this.seen = 0; return false; } // paused, tab switch, scene build
    this.hist[this.n++ % this.hist.length] = (iv * 32 + 0.5) | 0;
    if (this.n >= 24 && this.n % (this.known ? 48 : 12) === 0) { const l = this.level; this.learn(); if (this.level !== l) return true; }
    if (this.locked) return false;
    this.seen++; this.calm += iv / 1000; this.good += iv / 1000; this.goodN++;
    if (iv > this.period * 1.45) { this.late++; this.goodLate++; }
    if (this.seen < 30) return false;
    const missed = this.late / this.seen;
    const heavy = this.gpu > 0 && this.gpu > this.period * 0.92;
    if ((missed > 0.12 || heavy) && this.level > 0) {
      // The card has time to spare and still nearly every picture is late: less paint would not help. That is how long a picture takes here.
      if (missed > 0.8 && this.gpu > 0 && this.gpu < this.period * 0.6) { const p = this.usual(this.seen); if (p > this.period * 1.08) { this.period = p; this.known = true; this.clear(); return false; } }
      if (this.from < 0) { this.from = this.level; this.was = this.usual(this.seen); }
      // Far too slow: take a bigger step at once.
      const steps = missed > 0.8 ? 2 : 1;
      this.level = Math.max(0, this.level - steps);
      if (this.triedUp) { this.patience = Math.min(60, this.patience * 2); this.triedUp = false; }
      this.clear();
      return true;
    }
    if (missed > 0.03) { this.late = this.seen = 0; this.calm = 0; return false; }
    if (this.seen > 90) this.late = this.seen = 0;
    const room = this.gpu <= 0 || this.gpu * this.costOfUp() < this.period * 0.8;
    if (this.calm > 1) this.from = -1; // here it holds
    if (this.calm > this.patience && room && this.level < Governor.STEPS.length - 1) {
      this.level++; this.triedUp = true;
      this.clear();
      return true;
    }
    if (this.triedUp && this.calm > 6) this.triedUp = false; // it held
    return false;
  }
  private costOfUp(): number { const a = Governor.STEPS[this.level], b = Governor.STEPS[Math.min(this.level + 1, Governor.STEPS.length - 1)]; return (b * b) / (a * a); }
  /** Engine warm-up: runs the arithmetic on a double, so that nothing changes here. */
  practise(): void { const g = (this.double ??= new Governor()), iv = 16.4 + (g.n % 8) * 0.07; g.frame(iv); steadyDt(iv, g.period); }
  private double: Governor | null = null;
  private clear(): void { this.late = this.seen = 0; this.calm = 0; this.good = this.goodLate = this.goodN = 0; }
  /** The refresh period is the shortest interval that keeps coming back. Longer ones are believed only when we can't draw any less. */
  private learn(): void {
    const p = this.usual(); if (!p) return;
    // Slower than any display means that we are the slow part: that says nothing about the display.
    if (p < this.period * 0.95 || (!this.known && p < 21)) this.period = p;
    else if (p > this.period * 1.08 && this.level === 0) {
      this.period = p; this.patience = 2.5; this.clear();
      if (this.from > 0 && this.was > 0 && Math.abs(this.was - p) < p * 0.08) this.level = this.from; // a quarter of the paint, and not one picture more: it was not us
      this.from = -1;
    }
    this.known = true;
  }
  /** The shortest interval that keeps coming back among the last ones, in ms; 0 = none does. */
  private usual(last = 48): number {
    const h = this.hist, m = Math.min(this.n, h.length, last), need = m / 5;
    let best = 1 << 20;
    for (let i = 1; i <= m; i++) { const v = h[(this.n - i) % h.length]; if (v >= 96 && v < best && this.like(v, m) >= need) best = v; }
    if (best === 1 << 20) return 0;
    let s = 0, c = 0;
    for (let i = 1; i <= m; i++) { const v = h[(this.n - i) % h.length]; if (near(v, best)) { s += v; c++; } }
    return snapPeriod(s / c / 32);
  }
  /** How many of the last intervals were about this long? */
  private like(v: number, m: number): number { let n = 0; for (let j = 1; j <= m; j++) if (near(this.hist[(this.n - j) % this.hist.length], v)) n++; return n; }
}

/** Within 12 %. */
const near = (a: number, b: number): boolean => (a > b ? a - b : b - a) * 25 < b * 3;
const RATES = [240, 165, 144, 120, 100, 90, 75, 60, 50];
/** 16.71 -> 16.667 */
function snapPeriod(ms: number): number {
  for (const r of RATES) if (Math.abs(1000 / r - ms) < ms * 0.035) return 1000 / r;
  return ms;
}

/** Turns jittery timestamps into even steps: a frame that took "about one refresh" counts as exactly one. */
export function steadyDt(iv: number, period: number): number {
  const k = Math.round(iv / period);
  return k >= 1 && k <= 4 && Math.abs(iv - k * period) < period * 0.3 ? k * period : iv;
}
