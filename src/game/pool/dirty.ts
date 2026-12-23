/** Says that item i of a buffer has changed. Everything that changed in a frame goes to the graphics card in one piece, and nothing is allocated for it. */
export class Dirty {
  private readonly r = { start: 0, count: 0 };
  constructor(private readonly a: { readonly updateRanges: { start: number; count: number }[]; needsUpdate: boolean }, private readonly stride: number) {}
  at(i: number): void {
    const r = this.r, s = i * this.stride, l = this.a.updateRanges;
    if (!l.length) { r.start = s; r.count = this.stride; l.push(r); } else { const e = Math.max(r.start + r.count, s + this.stride); r.start = Math.min(r.start, s); r.count = e - r.start; }
    this.a.needsUpdate = true;
  }
}
