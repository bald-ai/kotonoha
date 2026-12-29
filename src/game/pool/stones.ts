/**
 * Her sounds: smooth river stones, one sign on each. They hop onto the water, float there in a row and sink when she lets the word go.
 *
 *   const s = new PoolStones(ctx, { at: cup, r: 1.08 });
 *   s.show('はし', from);        // the row now reads はし; a new stone comes flying from `from`
 *   s.rings(2);                 // two empty places wait
 *   await s.sink((n, sign) => audio.beat(sign));
 */
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, Matrix4, Quaternion, Vector3, type InstancedMesh } from 'three';
import { ease } from '../../core/ease';
import { worldMaterial } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { ink } from '../../ink/app';
import { INK_READ, INK_TILE, NOISE } from '../../ink';
import { CH_ALWAYS, type V3 } from '../../kit/geo';
import { Dirty } from './dirty';
import { OWN_HEAD, ownEnd } from './night';

const N = 20, RINGS = 10;
const m4 = new Matrix4(), q = new Quaternion(), sv = new Vector3(), Z = new Vector3(0, 0, 1);

const V_HEAD = 'in vec4 iSign; out vec2 vBox; flat out vec4 vSign;';
const V_BODY = /* glsl */ `{ vec3 c = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float ph = iaux.y * .9, S = length(instanceMatrix[0].xyz); vec3 d = wp - c;
  float f = iSign.w; wp.y += (sin(uTime * 1.5 + ph) * .10 + sin(uTime * 2.3 + ph * 2.) * .05) * S * .32 * f; wp.y += d.x * sin(uTime * 1.2 + ph) * .10 * f;
  vBox = vec2(d.x / S, (d.y * .93 - d.z * .37) / S) ; vBox = vec2(vBox.x / .125 * .5 + .5, .5 - (vBox.y - .006) / .125 * .5); vSign = iSign; }`;
const F_HEAD = OWN_HEAD + /* glsl */ `in vec2 vBox; flat in vec4 vSign;
${NOISE}
${INK_READ}
${INK_TILE}`;
const F_BODY = /* glsl */ `{ base = mix(vec3(.93, .90, .82), vec3(.80, .78, .72), smoothstep(.35, .75, nf.g)) * (.95 + .10 * nz.r); base = mix(base, base * vec3(.70, .75, .84), smoothstep(.10, -.35, N.y) * .8); base *= 1. - .10 * smoothstep(.62, .66, abs(fract(W.y * 9. + nz.g * 3.) - .5) * 2.);
  float pp = 1.; if (vSign.x >= 0. && max(abs(vBox.x - .5), abs(vBox.y - .5)) < .57) { vec4 g = texture(tInk, inkUv(vBox, vSign.x), -.7); float px = max(length(dFdx(vBox)), length(dFdy(vBox))); Ink k = readInk(g, px, 1., .5, 0.); pp = 1. - k.cover * (1. - exp(-3.4 * k.load)); }
  base = mix(vec3(.05, .055, .07), base, pp); ao = 1.; ownC = base * .90; }`;
const F_FRAG = /* glsl */ `tone *= .45; if (vSign.x >= 0. && max(abs(vBox.x - .5), abs(vBox.y - .5)) < .57) { vec4 g = texture(tInk, inkUv(vBox, vSign.x), -.7); float px = max(length(dFdx(vBox)), length(dFdy(vBox))); Ink k = readInk(g, px, 1., .5, 0.); float w2 = k.cover * (1. - exp(-3.4 * k.load)); C = mix(C, vec3(.03, .03, .045), w2); tone = mix(tone, .98, w2); } line = max(line, .9);` + ownEnd('.9');

class Stone { i = 0; sign = ''; x = 0; y = -99; z = 0; s = 0; roll = 0; float = 0; slot = -1; free = true; want = -1 }

export class PoolStones {
  private readonly all: Stone[] = [];
  private readonly row: Stone[] = [];
  private readonly mesh: InstancedMesh; private readonly sign: InstancedBufferAttribute; private readonly signs: Dirty; private readonly mats: Dirty;
  private readonly ringMesh: InstancedMesh; private ringsShown = 0;
  readonly size: number;
  constructor(readonly ctx: SceneCtx, readonly o: { at: V3; r: number; /** more than this many in a row and it breaks into two */ line?: number; /** how high they float, in radii: seen from low down they have to lie further out of the water */ lift?: number; /** the row lies this much further back, in radii: her spelling board covers the front of a big pool */ back?: number }) {
    this.size = o.r * 1.02;
    const g = ctx.geo(21); g.ico(1, 3, { kind: 'stone', color: '#e4dcc8', word: CH_ALWAYS, line: 'bold' }).noise(0.10, 1.3).scale(0.172, 0.135, 0.150);
    const mat = ctx.own(worldMaterial({ inst: true, uniforms: { ...ink.atlas.uniforms }, head: '//POOLHEAD', vert: V_BODY, surface: F_BODY, frag: F_FRAG }));
    // vertex and fragment stage need different declarations
    mat.vertexShader = mat.vertexShader.replace('//POOLHEAD', V_HEAD); mat.fragmentShader = mat.fragmentShader.replace('//POOLHEAD', () => F_HEAD);
    const geo = g.bake(); this.sign = new InstancedBufferAttribute(new Float32Array(N * 4).fill(-1), 4); this.sign.setUsage(DynamicDrawUsage); geo.setAttribute('iSign', this.sign as unknown as BufferAttribute);
    this.mesh = ctx.instances(geo, Array.from({ length: N }, () => ({ at: [0, -99, 0] as V3 })), { shadow: false, material: mat }); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(DynamicDrawUsage); this.mesh.visible = false; this.signs = new Dirty(this.sign, 4); this.mats = new Dirty(this.mesh.instanceMatrix, 16);
    for (let i = 0; i < N; i++) { const s = new Stone(); s.i = i; this.all.push(s); this.write(s); }
    // an empty place that waits: dashed, softly gold, like every other in the game
    const h = ctx.geo(22); for (let k = 0; k < 11; k++) h.tube(Array.from({ length: 5 }, (_, i): V3 => { const a = ((k + (i / 4) * 0.62) / 11) * Math.PI * 2; return [Math.cos(a) * 0.185, 0, Math.sin(a) * 0.150]; }), 0.0165, { sides: 4, color: '#f4c04e', kind: 'letter', word: CH_ALWAYS, line: 'thin', id: 0 });
    this.ringMesh = ctx.instances(h, Array.from({ length: RINGS }, () => ({ at: [0, -99, 0] as V3 })), { shadow: false }); this.ringMesh.name = 'gold' /* (tools/gold.mjs asks who answers there) */; this.ringMesh.frustumCulled = false; this.ringMesh.instanceMatrix.setUsage(DynamicDrawUsage); this.ringMesh.visible = false;
  }
  /** Place n of a word of `len`: a gentle bow in the front half of the bowl, two rows when it is long. The big pool is seen from low down: there the rows lie far apart, or the front one covers the signs behind it. */
  spot(n: number, len: number, out = sv): Vector3 {
    const R = this.o.r, most = this.o.line ?? 5, rows = len > most ? 2 : 1, per = rows === 2 && R > 3 ? Math.ceil(len / 2) : most, row = n < per ? 0 : 1, inRow = rows === 1 ? len : row === 0 ? per : len - per, k = n - row * per, step = Math.min(0.40, 1.86 / Math.max(inRow, 1)) * R, x = (k - (inRow - 1) / 2) * step;
    return out.set(this.o.at[0] + x, this.o.at[1] + (this.o.lift ?? 0.03) * R, this.o.at[2] + R * ((rows === 1 ? 0.42 : row === 0 ? (R > 3 ? -0.04 : 0.20) : R > 3 ? 0.70 : 0.60) - (this.o.back ?? 0)) - (x / R) * (x / R) * 0.16 * R);
  }
  get text(): string { return this.row.map((s) => s.sign).join(''); }
  /** The row reads `text` from now on. What was there and fits stays where it is. */
  show(text: string, from?: V3): void {
    const want = [...text]; this.mesh.visible = true;
    while (this.row.length > want.length) this.off(this.row.pop()!);
    want.forEach((c, i) => {
      const s = this.row[i];
      if (s) { if (s.sign !== c) { this.glyph(s, c); void this.nod(s); } this.go(s, i, want.length, 0.22); return; }
      const f = this.all.find((x) => x.free); if (!f) return;
      f.free = false; this.row.push(f); this.glyph(f, c); const p = from ?? [this.o.at[0], this.o.at[1] + this.o.r, this.o.at[2] + this.o.r * 3]; f.x = p[0]; f.y = p[1]; f.z = p[2]; f.s = this.size * 0.5; f.float = 0; void this.hop(f, i, want.length);
    });
    this.place();
  }
  /** Empty places wait on the water for n signs. 0 = none. */
  rings(n: number): void { this.ringsShown = n; this.place(); }
  get ringed(): number { return this.ringsShown; }
  private place(): void {
    const n = Math.max(this.ringsShown, this.row.length), on = this.ringsShown > 0; this.ringMesh.visible = on; if (!on) return;
    for (let i = 0; i < RINGS; i++) { const show = i < this.ringsShown && i >= this.row.length; if (show) this.spot(i, n); else sv.set(0, -99, 0); const y = sv.y - 0.015 * this.o.r, k = this.size; m4.makeScale(k, k, k); m4.setPosition(sv.x, y, sv.z); m4.toArray(this.ringMesh.instanceMatrix.array, i * 16); }
    this.ringMesh.instanceMatrix.needsUpdate = true;
  }
  private glyph(s: Stone, c: string): void { s.sign = c; s.slot = ink.atlas.slot(c); ink.atlas.flush(); this.write(s); }
  private write(s: Stone): void {
    const o = s.i * 4, a = this.sign.array as Float32Array; a[o] = s.slot; a[o + 1] = 0; a[o + 2] = 0; a[o + 3] = s.float; this.signs.at(s.i);
    q.setFromAxisAngle(Z, s.roll); m4.compose(sv.set(s.x, s.y, s.z), q, sv2.setScalar(Math.max(1e-4, s.s))); m4.toArray(this.mesh.instanceMatrix.array, s.i * 16); this.mats.at(s.i);
  }
  /** Called when a stone touches the water. */
  onPlip: (x: number, z: number, n: number, sign: string) => void = () => { /* nobody listens */ };
  private async hop(s: Stone, i: number, len: number): Promise<void> {
    const x0 = s.x, y0 = s.y, z0 = s.z, k0 = s.s; s.want = i;
    await this.ctx.tween(0.34, (k) => { if (s.free) return; this.spot(this.row.indexOf(s), this.row.length); const X = sv.x, Y = sv.y, Zz = sv.z, u = k; s.x = x0 + (X - x0) * u; s.z = z0 + (Zz - z0) * u; s.y = y0 + (Y - y0) * u + Math.sin(u * Math.PI) * 0.55 * this.o.r; s.s = k0 + (this.size - k0) * u; s.roll = (1 - u) * 5; this.write(s); }, ease.linear);
    if (s.free) return; s.float = 1; s.roll = 0; this.write(s); this.onPlip(s.x, s.z, i, s.sign); void len;
  }
  private go(s: Stone, i: number, len: number, d: number): void { if (!s.float) return; const x0 = s.x, z0 = s.z; this.spot(i, len); const X = sv.x, Zz = sv.z; if (Math.hypot(X - x0, Zz - z0) < 0.004) return; void this.ctx.tween(d, (k) => { if (s.free) return; s.x = x0 + (X - x0) * k; s.z = z0 + (Zz - z0) * k; this.write(s); }, ease.out); }
  private async nod(s: Stone): Promise<void> { const y0 = s.y; await this.ctx.tween(0.25, (k) => { if (!s.free) { s.y = y0 - Math.sin(k * Math.PI) * 0.06 * this.o.r; this.write(s); } }, ease.linear); }
  private off(s: Stone): void {
    s.free = true; s.float = 0; const x0 = s.x, y0 = s.y, z0 = s.z, k0 = s.s;
    void this.ctx.tween(0.26, (k) => { if (!s.free) return; s.y = y0 + Math.sin(k * 2.4) * 0.35 * this.o.r - k * k * 0.5 * this.o.r; s.z = z0 + k * 1.1 * this.o.r; s.x = x0; s.s = k0 * (1 - k * 0.75); this.write(s); }, ease.linear).then(() => { if (s.free) { s.y = -99; s.s = 0; this.write(s); } });
  }
  /** The one stone that is wrong rocks. */
  async rock(n: number): Promise<void> { const s = this.row[n]; if (!s) return; await this.ctx.tween(0.9, (k) => { s.roll = Math.sin(k * 22) * 0.35 * (1 - k); this.write(s); }, ease.linear); }
  /** They go down one after another. */
  async sink(each?: (n: number, sign: string, x: number, z: number) => void, gap = 0.13): Promise<void> {
    const list = this.row.splice(0); this.rings(0);
    await Promise.all(list.map(async (s, i) => { await this.ctx.wait(i * gap); each?.(i, s.sign, s.x, s.z); const y0 = s.y, cx = this.o.at[0], cz = this.o.at[2], x0 = s.x, z0 = s.z; s.float = 0.4; await this.ctx.tween(0.42, (k) => { const a = k * 1.1, dx = x0 - cx, dz = z0 - cz, c = Math.cos(a), n = Math.sin(a), w = 1 - k * 0.45; s.x = cx + (dx * c - dz * n) * w; s.z = cz + (dx * n + dz * c) * w; s.y = y0 - k * 0.30 * this.o.r; s.roll = k * 1.2; this.write(s); }, ease.in); s.free = true; s.float = 0; s.y = -99; s.s = 0; this.write(s); }));
  }
  /** All of them hop back to her. */
  clear(to?: V3): void { let i = 0; for (const s of this.row.splice(0)) { if (to) void this.fly(s, to, i++ * 0.09); else this.off(s); } this.rings(0); }
  private async fly(s: Stone, to: V3, late: number): Promise<void> { s.free = true; s.float = 0; await this.ctx.wait(late); const x0 = s.x, y0 = s.y, z0 = s.z, k0 = s.s; await this.ctx.tween(0.55, (k) => { if (!s.free) return; s.x = x0 + (to[0] - x0) * k; s.z = z0 + (to[2] - z0) * k; s.y = y0 + (to[1] - y0) * k + Math.sin(k * Math.PI) * 0.9; s.s = k0 * (1 - k * 0.6); s.roll = k * 7; this.write(s); }, ease.inOut); if (s.free) { s.y = -99; s.s = 0; this.write(s); } }
  /** Which floating stone is at this pixel? -1 = none. */
  at(px: number, py: number): number {
    const p = { x: 0, y: 0 }, cam = this.ctx.cam; let best = -1, d = 1e9;
    this.row.forEach((s, i) => { if (!cam.project(s.x, s.y + 0.03, s.z, p)) return; const r = Math.max(26, cam.pixelsPerMetre(s.x, s.y, s.z) * this.size * 0.2), e = Math.hypot(p.x - px, p.y - py) / r; if (e < 1 && e < d) { d = e; best = i; } });
    return best;
  }
  get length(): number { return this.row.length; }
}
const sv2 = new Vector3();
