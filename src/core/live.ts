/**
 * Many small things in one drawing keep their places in instanced attributes. When one of them moves all the time, sending that buffer again in every
 * frame makes a graphics card wait for itself. So whoever keeps moving gets a row in a small list of uniforms, and its attribute says, once, which row.
 *
 *   const live = new Live(24, 1, (i, o) => { … copy instance i into live.all from o on, write the row number o / 4 into its attribute … }, (i, o) => { … back … });
 *   put(i, x, y, z, r) { const o = live.at(i); if (o >= 0) { live.all[o] = x; … } else { attribute.setXYZW(i, x, y, z, r); attribute.needsUpdate = true; } }
 *
 * In the shader:  uniform vec4 uLive[24];  vec4 P = iPos.w < 0. ? uLive[int(iPos.x)] : iPos;
 */
export class Live {
  /** For the material. It only grows as long as the rows that are in use. */
  readonly box: { value: Float32Array };
  /** Every row, `wide` times four numbers each. */
  readonly all: Float32Array;
  private readonly who: Int16Array;
  private readonly last: Float64Array;
  private row = new Int16Array(32).fill(-1);
  private times = new Uint8Array(32);
  private used = 0;
  private clock = 0.5;

  /** rows x wide = how many vec4 the shader has (a vertex shader may count on 256 in all). into: a thing gets a row that begins at all[o]; back: it has to give it back, because another one needs it more. */
  constructor(readonly rows: number, private readonly wide: number, private readonly into: (i: number, o: number) => void, private readonly back: (i: number, o: number) => void) {
    this.all = new Float32Array(rows * wide * 4); this.who = new Int16Array(rows).fill(-1); this.last = new Float64Array(rows);
    this.box = { value: this.all.subarray(0, wide * 4) };
  }
  /** Thing i is about to change. Where its numbers live in `all`, or -1: still in its attribute. (Placed once or twice while a scene is built: that is not moving.) */
  at(i: number): number {
    if (i >= this.row.length) this.more(i);
    const k = this.row[i]; this.clock += 1;
    if (k >= 0) { this.last[k] = this.clock; return k * this.wide * 4; }
    if (this.times[i] < 3) { this.times[i]++; return -1; }
    return this.wake(i);
  }
  /** Where they are, without a change: -1 = in the attribute. */
  has(i: number): number { return i < this.row.length && this.row[i] >= 0 ? this.row[i] * this.wide * 4 : -1; }
  private wake(i: number): number {
    let k = this.used;
    if (k < this.rows) { this.used++; const n = Math.min(this.rows, Math.ceil(this.used / 4) * 4) * this.wide * 4; if (this.box.value.length < n) this.box.value = this.all.subarray(0, n); }
    else {
      k = 0; for (let j = 1; j < this.rows; j++) if (this.last[j] < this.last[k]) k = j;
      if (this.clock - this.last[k] < this.rows * 6) return -1; // all of them are moving: the rest stays where it is
      const old = this.who[k]; this.back(old, k * this.wide * 4); this.row[old] = -1; this.times[old] = 0;
    }
    this.who[k] = i; this.row[i] = k; this.last[k] = this.clock; const o = k * this.wide * 4; this.into(i, o); return o;
  }
  private more(i: number): void { const n = Math.max(i + 1, this.row.length * 2), r = new Int16Array(n).fill(-1), t = new Uint8Array(n); r.set(this.row); t.set(this.times); this.row = r; this.times = t; }
  /** Everybody has left: the instances start again from their attributes. */
  clear(): void { this.row.fill(-1); this.times.fill(0); this.who.fill(-1); this.used = 0; }
}
