/**
 * How long the graphics card needs for a frame, where the browser tells us (most desktop Chromes do). Measures one frame in twenty.
 * Reads results only when they are ready, so it never makes the page wait.
 */
export class GpuTimer {
  /** Smoothed milliseconds per frame; 0 = not known. */
  ms = 0;
  private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;
  private q: WebGLQuery | null = null;
  private state: 'idle' | 'open' | 'waiting' = 'idle';
  private n = 0;
  constructor(private gl: WebGL2RenderingContext) { this.restore(); }
  /** At the start, and again after a lost context (extensions have to be asked for again). */
  restore(): void { this.ext = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.q = this.ext ? this.gl.createQuery() : null; this.state = 'idle'; this.ms = 0; }
  begin(): void {
    const { gl, ext, q } = this; if (!ext || !q) return;
    if (this.state === 'waiting') {
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return;
      const bad = gl.getParameter(ext.GPU_DISJOINT_EXT), v = (gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6;
      if (!bad && v > 0 && v < 500) this.ms = this.ms ? this.ms * 0.8 + v * 0.2 : v;
      this.state = 'idle';
    }
    if (this.state === 'idle' && ++this.n % 20 === 0) { gl.beginQuery(ext.TIME_ELAPSED_EXT, q); this.state = 'open'; }
  }
  end(): void { if (this.state === 'open') { this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT); this.state = 'waiting'; } }
  /** The picture size changed: what was measured no longer counts. */
  reset(): void { this.ms = 0; }
}
