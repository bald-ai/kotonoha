/**
 * A leaf between two fingers. It is where the pointer is, at once and without lag, but it has weight: it swings behind a quick hand, tips over in the wind of it,
 * hangs still again after a moment, and close to something that would take it, it is drawn there a little.
 *   const w = new Dangle(); w.step(dt, x, y, aim); w.write(element);      // sets --rot --tx --ty --mx --my
 */
export class Dangle {
  private x = NaN; private y = NaN;
  private r = 0.5; private rv = 0.5; private tx = 0.5; private ty = 0.5; private mx = 0.5; private my = 0.5;
  constructor() { this.r = this.rv = this.tx = this.ty = this.mx = this.my = 0; }
  start(): void { this.x = NaN; this.r = this.rv = this.tx = this.ty = this.mx = this.my = 0; }
  /** Is anything still moving? */
  get busy(): boolean { return Math.abs(this.r) + Math.abs(this.rv) * 0.1 + Math.abs(this.tx) + Math.abs(this.ty) > 0.3; }
  step(dt: number, x: number, y: number, aim: { readonly x: number; readonly y: number } | null): void {
    if (dt <= 0) return; if (Number.isNaN(this.x)) { this.x = x; this.y = y; } dt = Math.min(dt, 0.05);
    const vx = (x - this.x) / dt, vy = (y - this.y) / dt, lim = (v: number, m: number): number => Math.max(-m, Math.min(m, v)); this.x = x; this.y = y;
    // a pendulum that the hand pushes: degrees
    for (let i = 0; i < 2; i++) { const h = dt / 2; this.rv += (lim(vx * 0.030, 34) - this.r) * 130 * h - this.rv * 9 * h; this.r += this.rv * h; }
    const k = 1 - Math.exp(-dt * 10); this.tx += (lim(-vy * 0.035, 38) - this.tx) * k; this.ty += (lim(vx * 0.030, 32) - this.ty) * k;
    const m = 1 - Math.exp(-dt * 16); this.mx += ((aim ? lim((aim.x - x) * 0.55, 60) : 0) - this.mx) * m; this.my += ((aim ? lim((aim.y - y) * 0.55, 60) : 0) - this.my) * m;
  }
  write(e: HTMLElement): void {
    const s = e.style; s.setProperty('--rot', `${this.r.toFixed(1)}deg`); s.setProperty('--tx', `${this.tx.toFixed(1)}deg`); s.setProperty('--ty', `${this.ty.toFixed(1)}deg`); s.setProperty('--mx', `${this.mx.toFixed(1)}px`); s.setProperty('--my', `${this.my.toFixed(1)}px`);
  }
}
