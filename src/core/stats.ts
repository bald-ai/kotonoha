/** Frame times of the last minute, for the performance postcard. Writing allocates nothing. */
export class FrameStats {
  private ring = new Float32Array(7200);
  private n = 0;
  /** Seconds since the start in which frames were counted. */
  seconds = 0;
  /** Longest frame since the last reset (scene changes don't count: call mute()). */
  longest = 0;
  private muted = 0;
  /** Ignore the next frames: a scene is being built behind the ink. */
  mute(frames = 3): void { this.muted = Math.max(this.muted, frames); }
  frame(ms: number): void {
    if (this.muted > 0) { this.muted--; return; }
    if (ms > 1000) return; // the tab was away
    this.ring[this.n++ % this.ring.length] = ms; this.seconds += ms / 1000;
    if (ms > this.longest) this.longest = ms;
  }
  reset(): void { this.n = 0; this.seconds = 0; this.longest = 0; }
  /** Sorts a copy: only call it when somebody wants to read it. */
  summary(period: number): { frames: number; median: number; worst1: number; longest: number; onTime: number } {
    const m = Math.min(this.n, this.ring.length), a = this.ring.slice(0, m).sort();
    if (!m) return { frames: 0, median: 0, worst1: 0, longest: 0, onTime: 1 };
    const k = Math.max(1, Math.floor(m * 0.01)); let s = 0, ok = 0;
    for (let i = m - k; i < m; i++) s += a[i];
    for (let i = 0; i < m; i++) if (a[i] < period * 1.45) ok++;
    return { frames: m, median: a[m >> 1], worst1: s / k, longest: this.longest, onTime: ok / m };
  }
}
