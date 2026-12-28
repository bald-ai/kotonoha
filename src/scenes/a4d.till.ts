/**
 * The old till of the tea house: a wheel for what, a wheel for its tail, a crank, a bell, and a flag that comes up with the whole word.
 * It is there to be touched: what looks over the upper edge of a wheel comes down with a click (at the lower edge: back), a wheel follows the hand when she drags it, runs on for a
 * little when she lets go, and falls into its notch with a click of brass.
 *
 *   const till = new Till(ctx);  till.stems = ['ake', 'ochi'];  till.tails = ['ます', 'ました'];
 *   till.picked = (stem) => {…}            a wheel has come to rest on something else
 *   till.rung = (stem, tail, who) => {…}   the crank went round, the bell has rung: now it is so
 */
import { Vector3, type Mesh, type RawShaderMaterial } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { bus } from '../core/events';
import { worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink/atlas';
import { Geo, TAU, clamp, curve } from '../kit/geo';
import { toRomaji } from '../lang';
import { flag, GUESTS, STEMS, type Tail } from '../lang/till';
import { rung as shine } from './a4d.air';
import { icon, P_INK, type Icon } from './a4d.icons';
import { C, NEAR, NEAR_TALL, TILL as T, type StemId } from './a4d.plan';

const INK = P_INK.black, RED = P_INK.red;
/** One face of a wheel: a picture, a word, and the small signs that say how its kanji is read. */
interface Face { icon?: Icon; text: string; ruby: string }
const VERB = new Map(STEMS.map((s) => [s.id, s])), WHO = new Map(GUESTS.map((g) => [g.id, g]));
const isKanji = (c: string): boolean => c >= '一' && c <= '\u9fff';
const face = (text: string, kana: string, pic?: Icon): Face => ({ ...(pic ? { icon: pic } : {}), text, ruby: isKanji(text[0] ?? '') ? kana.slice(0, kana.length - (text.length - 1)) : '' });

/** A drum on a lying axle. Its faces are where they are, k is how far it has been turned. */
class Wheel {
  faces: Face[] = [];
  /** Which face is in front, with everything between two of them; and where it wants to be. */
  k = -0; to = 0; private v = -0; private drawn = NaN; private tick = 0; private readonly at = [NaN, NaN, NaN];
  private readonly first: number; readonly chars: number; mesh!: Mesh; shown = 1;
  /** While she holds it. */ held = false; /** the pointer is on it: the next face looks over the edge a little further */ lean = 0;
  constructor(readonly x: number, readonly w: number, chars: number, readonly signs: InkGlyphs, readonly pan: number, readonly tint: readonly [number, number, number]) {
    this.chars = chars; this.first = signs.count; for (let s = 0; s < 3; s++) for (let i = 0; i < chars + 4; i++) signs.add('ー', { position: [0, -90, 0], size: 0.01, style: 'ink', color: i === 0 ? tint : INK, opacity: 0 });
  }
  get n(): number { return this.faces.length; }
  /** The face in front, 0 .. n-1. */
  get now(): number { const n = this.n; return n ? ((this.to % n) + n) % n : 0; }
  /** Show other faces, with this one in front. */
  set(faces: Face[], front = this.now): void { const n = faces.length, was = this.to; this.faces = faces; if (!n) { this.to = this.k = 0; return; } this.to = Math.round(was / n) * n + front; this.k = this.to; this.at.fill(NaN); this.drawn = NaN; }
  step(d: number): void { this.to += d; }
  /** To this face, the shorter way round. */
  turnTo(i: number): void { const n = this.n; let d = (((i - this.now) % n) + n) % n; if (d > n / 2) d -= n; this.to += d; }
  update(dt: number): boolean {
    if (!this.faces.length) return false;
    if (!this.held) { const goal = this.to + this.lean, a = (goal - this.k) * 210 - this.v * 19; this.v += a * dt; this.k += this.v * dt; if (Math.abs(goal - this.k) < 0.0008 && Math.abs(this.v) < 0.01) { this.k = goal; this.v = 0; } } else this.v = 0;
    const t = Math.round(this.k); if (t !== this.tick) { this.tick = t; audio.sfx('ratchet', { gain: 0.8, pitch: this.pan > 0 ? 2 : -2, pan: this.pan }); }
    if (this.k === this.drawn) return false; this.drawn = this.k; this.draw(); return true;
  }
  /** Draw it again, whether it has moved or not. */ stale(): void { this.drawn = NaN; }
  /** A short pull is one word, however fast the hand was. */
  one(from: number, way: number): void { this.held = false; this.v = 0; this.to = Math.round(from) + way; }
  /** Lets go with this speed, in faces per second. */
  let(speed: number, from: number): void {
    const way = this.k - from, start = Math.round(from); this.held = false; this.v = clamp(speed, -14, 14); this.to = Math.round(this.k + clamp(speed, -14, 14) * 0.16);
    if (Math.abs(way) > 0.15 && (this.to - start) % this.n === 0) this.to += this.to === start ? Math.sign(way) : -Math.sign(way); // with two faces a long pull went once round, and nothing had changed
  }
  private draw(): void {
    const n = this.n, S = this.signs, f0 = Math.round(this.k); if (this.mesh) this.mesh.rotation.x = this.k * T.step;
    for (let q = f0 - 1; q <= f0 + 1; q++) {
      const s = ((q % 3) + 3) % 3, base = this.first + s * (this.chars + 4), f = this.faces[((q % n) + n) % n], th = (q - this.k) * T.step, c = Math.cos(th), sn = Math.sin(th), near = clamp(1.25 - Math.abs(th) * 1.25, 0, 1), op = n < 2 && q !== f0 ? 0 : (Math.abs(th) < 0.2 ? 1 : (th < 0 ? 0.25 : 0.80) * near) * this.shown;
      const L = f.text.length, long = L > 2 && !!f.icon, pic = f.icon ? (long ? 0.34 : 0.40) : 0, gap = pic ? (long ? 0.05 : 0.07) : 0, size = Math.min(T.size, (this.w - 0.14 - pic - gap) / Math.max(1, L)), wide = pic + gap + L * size, x0 = this.x - wide / 2;
      if (this.at[s] !== q) { this.at[s] = q; if (f.icon) S.setChar(base, icon(f.icon)); for (let i = 0; i < this.chars; i++) if (i < L) S.setChar(base + 1 + i, f.text[i]); for (let i = 0; i < 3; i++) if (f.ruby[i]) S.setChar(base + 1 + this.chars + i, f.ruby[i]); }
      for (let i = 0; i < this.chars + 4; i++) {
        const ruby = i > this.chars, k = ruby ? i - this.chars - 1 : i - 1, on = i === 0 ? !!f.icon : ruby ? k < f.ruby.length : k < L, sz = i === 0 ? pic : ruby ? 0.125 : size;
        const x = i === 0 ? x0 + pic / 2 : ruby ? x0 + pic + gap + size / 2 + (k - (f.ruby.length - 1) / 2) * 0.13 : x0 + pic + gap + (k + 0.5) * size, up = ruby ? 0.205 : i === 0 ? 0.01 : -0.02, a = th + up / T.r, ca = Math.cos(a), sa = Math.sin(a), R = T.r + 0.012;
        put[0] = at.x + x * at.k; put[1] = at.y + (T.cy + R * sa) * at.k; put[2] = at.z + (T.cz + R * ca) * at.k; put[3] = sz * at.k; put[4] = Math.sin(-a / 2); put[5] = 0; put[6] = 0; put[7] = Math.cos(a / 2); S.put(base + i, put); S.setOpacity(base + i, on ? op : 0);
      }
      void c; void sn;
    }
  }
}
const put = new Float32Array(8);
/** Where the till stands, and how large it is there. It has two places: like a piano in the foreground while the world around the house is turned (far), and, once everybody is
 *  here, small and low before the long table (near), so that one sees faces. Everything below is written for a till at the origin and put there through this. */
const at = { x: T.at[0], y: T.at[1], z: T.at[2], k: 1 };

type Hit = 'stem' | 'tail' | 'who';
const RADII = [['stem', 0.62], ['tail', 0.62], ['who', 0.62], ['bell', 0.2], ['crank', 0.64], ['flag', 0.42]] as const;
export class Till {
  readonly signs: InkGlyphs; readonly stem: Wheel; readonly tail: Wheel; readonly who: Wheel;
  private body!: Mesh; private crank!: Mesh; private bell!: Mesh; private plate!: Mesh; private wing!: Mesh; private readonly flagSigns: InkGlyphs;
  stems: StemId[] = []; tails: Tail[] = []; guests: string[] = []; /** in the toy the verbs are others */ verbs: string[] = [];
  /** 0 = two wheels, 1 = the third one has swung out. */ open = 0;
  picked: (stem: string, tail: Tail) => void = () => { /* nobody looks */ };
  rung: (stem: string, tail: Tail, who?: string) => void = () => { /* nobody listens */ };
  /** She takes hold of the crank. */ pulled: () => void = () => { /* it turns by itself */ };
  /** May the wheels be turned now? */ free: () => boolean = () => true;
  /** The breakfast has begun: the bell changes between its words and the old ones. */ toy = false; flip: () => void = () => { /* nothing yet */ };
  touched = false; /** when she last had her hand on it */ last = -99; private drag: { on: Hit; y: number; k: number; last: number; speed: number; moved: boolean; done: () => void } | null = null;
  /** The crank is going round. */ turning = false; private again = false; private up = 0; private rise = 0; private shownFor = 0; private bob = 0; private swing = 0;
  constructor(readonly ctx: SceneCtx) {
    this.bright = ctx.own(worldMaterial({ frag: 'if (kind == 4) { shadeOf = .10 + .22 * (1. - sh) * step(.0, N.y); tone *= .45; }' }));
    this.signs = ink.signs(ctx, 3 * (6 + 4) + 3 * (4 + 4) + 3 * (4 + 4)); this.flagSigns = ink.signs(ctx, 26);
    this.stem = new Wheel(T.stem, 1.46, 4, this.signs, -0.15, RED); this.tail = new Wheel(T.tail, 1.86, 4, this.signs, 0.15, RED); this.who = new Wheel(T.who, 2.0, 6, this.signs, -0.35, RED); this.who.shown = 0;
    for (let i = 0; i < 26; i++) this.flagSigns.add('ー', { position: [0, -90, 0], size: 0.01, style: 'ink', color: INK, opacity: 0 });
  }
  /** Enamel and paper: they stand with their backs to the sun and must be read all the same. */ readonly bright: RawShaderMaterial;
  build(): void {
    const roll = (e: Event): void => { const w = e as WheelEvent, on = this.over; if (!on || !this.free() || this.drag) return; const now = performance.now(); if (now - this.rolled < 70) return; this.rolled = now; this.touched = true; this.last = this.ctx.time; const wh = this.wheel(on), was = wh.now; wh.step(Math.sign(w.deltaY || w.deltaX) || 1); this.after(on, was); }, cv = this.ctx.app.canvas; cv.addEventListener('wheel', roll, { passive: true }); this.ctx.own({ dispose: () => { cv.removeEventListener('wheel', roll); } });
    this.ctx.on('hover', (e) => { const id = e.id?.startsWith('till:') ? e.id.slice(5) : ''; this.over = id === 'stem' || id === 'tail' || id === 'who' ? id : null; for (const h of ['stem', 'tail', 'who'] as const) { const w = this.wheel(h); w.lean = this.over === h && w.n > 1 && !this.ctx.app.input.touch ? 0.16 : 0; } this.itch = id === 'crank' ? 1 : 0; });
    const { ctx } = this, brass = '#d9a441', dark = '#7c5236';
    const g = new Geo(5); g.paint({ kind: 'metal', color: brass, word: C.till, line: 'use' }); const cy = T.cy, half = T.w / 2, deep = '#a8712a', pale = '#eec56a';
    // a chest of dark wood on lion's feet, with a drawer that has not been opened for a long time
    g.box(T.w + 0.40, 0.20, 1.18, { bevel: 0.03, kind: 'wood', color: dark }).move(0, 0.10, -0.05); g.box(T.w + 0.52, 0.05, 1.28, { bevel: 0.018, kind: 'wood', color: '#5a3a2c' }).move(0, 0.30, -0.05);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.lathe([[0, 0], [0.09, 0.01], [0.12, 0.06], [0.07, 0.12], [0, 0.12]], { sides: 10, color: deep }).move(sx * (half + 0.04), 0, -0.05 + sz * 0.46);
    for (const sx of [-1, 1]) { g.box(0.62, 0.10, 0.03, { bevel: 0.012, color: deep }).move(sx * 0.95, 0.15, 0.55); g.sphere(0.032, { seg: 8, color: pale }).move(sx * 0.95, 0.20, 0.585); }
    // three cheeks of brass that hold the axle; their outline is a wave
    const cheek = (x: number, w: number): void => { g.extrude(curve([[-0.52, 0.35, 0], [0.50, 0.35, 0], [0.56, 0.50, 0], [0.50, 0.66, 0], [0.60, cy, 0], [0.50, cy + 0.36, 0], [0.30, cy + 0.50, 0], [0.12, cy + 0.60, 0], [-0.20, cy + 0.62, 0], [-0.50, cy + 0.40, 0]], 40, true).map(([a, b]) => [a, b] as const), w, { bevel: 0.022 }).rotX(-Math.PI / 2).rotY(-Math.PI / 2).move(x + w / 2, 0, 0); };
    for (const s of [-1, 1]) cheek(s * half, 0.13); cheek((T.stem + T.tail) / 2 - 0.13, 0.10);
    for (const s of [-1, 1]) { g.cyl(0.17, 0.17, 0.03, { sides: 20, color: pale }).rotZ(Math.PI / 2).move(s * (half + 0.10), cy, T.cz); g.cyl(0.07, 0.07, 0.06, { sides: 12, color: deep }).rotZ(Math.PI / 2).move(s * (half + 0.12), cy, T.cz); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.sphere(0.016, { seg: 5, color: deep }).move(s * (half + 0.085), cy + Math.sin(a) * 0.125, T.cz + Math.cos(a) * 0.125); } }
    // the back, the ledge over the wheels with its row of beads, the slit the flags come out of
    g.box(T.w - 0.1, cy + 0.10, 0.08, { color: deep }).move(0, 0.34, -0.47).shade(0.5, 0.9); g.box(T.w - 0.06, 0.07, 0.46, { bevel: 0.02 }).move(0, cy + 0.50, -0.20); g.box(T.w - 0.16, 0.10, 0.05, { bevel: 0.012, color: pale }).move(0, cy + 0.485, 0.045); for (let i = 0; i < 27; i++) g.sphere(0.021, { seg: 6, color: pale }).move((i / 26 - 0.5) * (T.w - 0.34), cy + 0.525, 0.075); g.box(T.w - 0.5, 0.022, 0.07, { color: '#4a3420' }).move(-0.1, cy + 0.565, -0.24);
    g.box(T.w - 0.08, 0.05, 0.10, { bevel: 0.014, color: pale }).move(0, 0.36, 0.52);
    // two small birds on top, looking away from each other
    for (const s of [-1, 1]) { g.sphere(0.066, { seg: 8 }).scale(1.35, 0.95, 0.9).rotZ(s * 0.25).move(s * (half - 0.05), cy + 0.68, -0.14); g.sphere(0.045, { seg: 7 }).move(s * (half + 0.035), cy + 0.755, -0.14); g.cone(0.016, 0.05, { sides: 5, color: deep }).rotZ(-s * Math.PI / 2).move(s * (half + 0.075), cy + 0.755, -0.14); g.box(0.11, 0.016, 0.05).rotZ(-s * 0.4).move(s * (half - 0.15), cy + 0.68, -0.14); }
    this.body = ctx.prop(g);
    for (const w of [this.stem, this.tail]) w.mesh = this.drum(w.w, w.x);
    this.who.mesh = this.drum(this.who.w, this.who.x); { const b = new Geo(6); b.paint({ kind: 'metal', color: brass, word: C.till, line: 'use' }); for (const s of [-1, 1]) b.box(0.10, 0.98, 0.86, { bevel: 0.04 }).move(s * 1.12, 0.34, -0.02); b.box(2.30, 0.07, 0.42, { bevel: 0.02 }).move(0, T.cy + 0.44, -0.16); b.box(2.40, 0.24, 0.98, { bevel: 0.03, kind: 'wood', color: dark }).move(0, 0.10, -0.05); this.wing = ctx.prop(b, { shadow: false }); }
    const c = new Geo(7); c.paint({ kind: 'metal', color: brass, word: C.till, line: 'use' }); c.cyl(0.10, 0.10, 0.22, { sides: 12 }).rotZ(-Math.PI / 2).move(0, 0, 0); c.beam([0.2, 0, 0], [0.2, 0.52, 0], 0.08); c.rod([0.2, 0.5, 0], [0.46, 0.5, 0], 0.035); c.sphere(0.135, { kind: 'wood', color: '#b5452a' }).move(0.46, 0.5, 0);
    this.crank = ctx.prop(c, { shadow: false }); this.crank.rotation.x = -0.5; // (no shadows here: whatever turns would have the whole shadow map drawn again in every frame)
    const b = new Geo(8); b.paint({ kind: 'metal', color: '#e7bd58', word: C.till }); b.lathe([[0.0, 0.17], [0.09, 0.155], [0.14, 0.10], [0.17, 0.02], [0.175, 0]], { sides: 18 }); b.sphere(0.03).move(0, 0.18, 0); this.bell = ctx.prop(b, { shadow: false });
    const p = new Geo(9); p.paint({ kind: 'paper', color: '#fbf4e2', line: 'bold' }); p.box(1, 0.70, 0.03).move(0, -0.31, 0); this.plate = ctx.prop(p, { shadow: false, material: this.bright }); this.plate.visible = false;
    const I = (id: Hit, w: Wheel) => ctx.interact({ id: `till:${id}`, not: () => id !== 'who' || this.open > 0.5, at: { position: this.spots[id] }, lift: 0, r: 0.62, remote: true, quiet: true, priority: 0.5, when: () => this.free() && (id !== 'who' || this.open > 0.5), use: () => this.press(id) });
    I('stem', this.stem); I('tail', this.tail); I('who', this.who); for (const h of ['stem', 'tail', 'who'] as const) this.defs[h] = ctx.items.get(`till:${h}`)!.def as { label?: string };
    ctx.interact({ id: 'till:bell', not: () => { if (!this.free()) return true; this.knock(); return true; }, at: { position: this.spots.bell }, lift: 0, r: 0.2, remote: true, quiet: true, priority: 0.8, when: () => this.free() && this.toy, use: () => { this.knock(); this.flip(); } });
    ctx.interact({ id: 'till:crank', not: true, at: { position: this.spots.crank }, lift: 0, r: 0.48, remote: true, quiet: true, priority: 0.6, when: () => this.free(), use: () => { void this.pull(); } });
    ctx.interact({ id: 'till:flag', not: false, at: { position: this.plate.position }, r: 0.42, remote: true, quiet: true, priority: 0.3, when: () => this.plate.visible && this.up > 0.6 && this.free(), use: () => { this.bob = 0.6; audio.sfx('page', { gain: 0.4 }); } }); this.flagDef = ctx.items.get('till:flag')!.def as { label?: string };
    this.wide(0); this.lay(); ctx.on('resize', () => { this.set(); });
  }
  /** How large it is now. */ get size(): number { return at.k; }
  readonly spots = { stem: new Vector3(), tail: new Vector3(), who: new Vector3(), bell: new Vector3(), crank: new Vector3() };
  /** Which of its two places it stands in. */ near = false;
  /** Puts it there at once (the camera cuts in the same moment). `sunk`: 1 = still under the lower edge of the picture. */
  private get tall(): boolean { return this.ctx.cam.wide < 0.85; }
  stand(near: boolean, sunk = 0): void { this.near = near; this.sunk = sunk; if (near) this.blank(); this.set(); }
  private sunk = 0; /** the flag comes out on top (far), or on the right side, over the empty snow (near) */
  private set(): void {
    const n = this.near, o = this.open, N = this.tall ? NEAR_TALL : NEAR; at.k = n ? N.k : 1; at.x = n ? N.x + (N.x3 - N.x) * o : T.at[0]; at.y = n ? T.at[1] - this.sunk * 0.9 : T.at[1]; at.z = n ? N.z : T.at[2];
    const k = at.k, w = T.who + (1 - o) * 1.6, go = (m: Mesh, x: number, y: number, z: number, sx = 1): void => { m.position.set(at.x + x * k, at.y + y * k, at.z + z * k); m.scale.set(k * sx, k, k); }, S = this.spots, sp = (v: Vector3, x: number, y: number, z: number): void => { v.set(at.x + x * k, at.y + y * k, at.z + z * k); };
    go(this.body, 0, 0, 0); go(this.stem.mesh, T.stem, T.cy, T.cz); go(this.tail.mesh, T.tail, T.cy, T.cz); go(this.who.mesh, w, T.cy, T.cz, Math.max(0.05, o)); go(this.wing, w, 0, 0, Math.max(0.05, o)); go(this.crank, T.w / 2 + 0.06, T.cy, T.cz); go(this.bell, 1.12, T.cy + 0.57, -0.12);
    sp(S.stem, T.stem, T.cy + 0.02, T.cz + T.r); sp(S.tail, T.tail, T.cy + 0.02, T.cz + T.r); sp(S.who, T.who, T.cy + 0.02, T.cz + T.r); sp(S.bell, 1.12, T.cy + 0.68, -0.12); sp(S.crank, T.w / 2 + 0.36, T.cy + 0.28, T.cz);
    for (const [id, r] of RADII) { const d = this.ctx.items.get(`till:${id}`)?.def as { r?: number } | undefined; if (d) d.r = r * k; } this.stem.stale(); this.tail.stale(); this.who.stale(); if (this.plate?.visible) this.flagY();
  }
  /** Where its wheels are, for the fox and for whoever has to look there. */ spot(): [number, number, number] { return [at.x, at.y + at.k, at.z + 0.6 * at.k]; }
  /** Where the flag comes out. */ mouth(): [number, number, number] { return [at.x - 0.1 * at.k, at.y + (T.cy + 1.05) * at.k, at.z - 0.3 * at.k]; }
  /** It comes up from below into the picture. */ async emerge(): Promise<void> { await this.ctx.tween(0.7, (k) => { this.sunk = 1 - k; this.set(); }, ease.back); }
  private flagDef: { label?: string } | null = null;
  private drum(w: number, x: number): Mesh {
    const d = new Geo(4); d.paint({ kind: 'paper', color: '#fbf3df', word: C.till, line: 'thin' });
    const r = T.r / Math.cos(Math.PI / 8); d.prism(8, r, w, { flat: true }).rotY(Math.PI / 8).move(0, -w / 2, 0).rotZ(Math.PI / 2); d.paint({ kind: 'metal', color: '#c08a34' }); for (const s of [-1, 1]) { d.cyl(T.r + 0.07, T.r + 0.07, 0.07, { sides: 24 }).move(0, -0.035, 0).rotZ(Math.PI / 2).move(s * (w / 2 + 0.03), 0, 0); }
    const m = this.ctx.prop(d, { material: this.bright, shadow: false }); void x; return m;
  }
  /** Nobody has a hand on it and nothing turns: its faces may be written anew. */
  get still(): boolean { return !this.drag && !this.turning && [this.stem, this.tail, this.who].every((w) => Math.abs(w.k - w.to) < 0.2); }
  /** Writes the faces of the wheels anew after something has come loose. `stem`, `tail`: what comes to the front. */
  lay(stem?: string, tail?: Tail): void {
    const s = this.verb, t = this.tailNow, names = this.verbs.length ? this.verbs : this.stems;
    this.stem.set(names.map((id) => { const v = VERB.get(id)!; return face(v.text, v.kana, !this.verbs.length || this.met(id) ? (id as Icon) : undefined); }), Math.max(0, names.indexOf(stem ?? s)));
    this.tail.set(this.tails.map((x) => face(x, x, x as Icon)), Math.max(0, this.tails.indexOf(tail ?? t)));
    this.particle(true); this.tags();
  }
  /** With ましょう the third wheel says と by itself. */
  private particle(fresh = false): void {
    if (!this.guests.length) { if (fresh) this.who.set([{ text: 'ー', ruby: '' }], 0); return; }
    const t = this.tailNow, v = this.stem.n ? this.verb : 'nomi', at = this.who.now; this.who.set(this.guests.map((id) => { const f = flag(v, t, id), head = f.text.split(' ')[0], g = WHO.get(id)!; return { text: head, ruby: isKanji(g.text[0]) ? g.kana : '' }; }), at);
  }
  get verb(): string { return (this.verbs.length ? this.verbs : this.stems)[this.stem.now] ?? 'ake'; }
  get tailNow(): Tail { return this.tails[this.tail.now] ?? 'ます'; }
  get whoNow(): string | undefined { return this.guests[this.who.now]; }
  private wheel(h: Hit): Wheel { return h === 'stem' ? this.stem : h === 'tail' ? this.tail : this.who; }

  /** A finger on a wheel. It is hers until she lets go: a short touch turns it by one. */
  private press(on: Hit): Promise<void> {
    const w = this.wheel(on), n = this.ctx.app.input; this.touched = true; this.last = this.ctx.time;
    if (w.n < 2) { audio.sfx('tick', { gain: 0.5 }); w.k += 0.22; return Promise.resolve(); }
    return new Promise((done) => { this.drag = { on, y: n.y, k: w.k, last: n.y, speed: 0, moved: false, done }; });
  }
  private hand(dt: number): void {
    const d = this.drag; if (!d) return; const n = this.ctx.app.input, w = this.wheel(d.on), s = this.spots[d.on], px = this.ctx.cam.pixelsPerMetre(s.x, s.y, s.z) * T.r * at.k * T.step;
    if (n.down) { const y = n.y; if (Math.abs(y - d.y) > 7) d.moved = true; if (d.moved) { w.held = true; w.k = d.k + (y - d.y) / px; if (dt > 0) d.speed += ((y - d.last) / px / dt - d.speed) * Math.min(1, dt * 18); } d.last = y; return; }
    this.drag = null; const before = w.now;
    const pull = this.ctx.app.input.y - d.y; if (d.moved && Math.abs(pull) < 80) w.one(d.k, Math.sign(pull)); else if (d.moved) w.let(d.speed, d.k); else { const p = this.mid; this.ctx.cam.project(s.x, s.y, s.z, p); w.step(d.y > p.y + px * 0.55 ? -1 : 1); }
    d.done(); this.after(d.on, before);
  }
  /** What one reads when one points at a wheel: how it sounds; and what a verb means as soon as she has seen it happen. Then it has its small picture on the wheel, too. */
  met: (verb: string) => boolean = () => false;
  private tags(): void { const v = VERB.get(this.verb), w = WHO.get(this.whoNow ?? ''), d = this.defs; if (d.stem && v) d.stem.label = `${toRomaji(v.kana)}${this.met(v.id) ? `  ·  ${v.en[0]}` : ''}`; if (d.tail) d.tail.label = toRomaji(this.tailNow); if (d.who && w) d.who.label = `${toRomaji(w.kana)}  ·  ${w.en}`; }
  private readonly defs: Partial<Record<Hit, { label?: string }>> = {};
  private after(on: Hit, was: number): void { if (this.wheel(on).now === was) return; if (on !== 'who') this.particle(); this.tags(); this.fresh(on); this.picked(this.verb, this.tailNow); }
  /** The card at the pointer says what is there now, not what was there when the pointer came. */
  private fresh(id: Hit | 'flag'): void { if (this.ctx.app.input.touch) return; void this.ctx.wait(id === 'flag' ? 0 : 0.32).then(() => { if (!this.ctx.gone && this.ctx.app.hover?.id === `till:${id}`) bus.emit('hover', { id: `till:${id}` }); }); }
  private over: Hit | null = null; private rolled = 0; /** the pointer is on the crank: it cannot wait */ private itch = 0; private quiver = 0;
  private readonly mid = { x: 0, y: 0 };
  /** Turns a wheel by itself, for the fox and for something new. */
  async show(stem?: string, tail?: Tail): Promise<void> { const l = this.verbs.length ? this.verbs : this.stems; if (stem) { const i = l.indexOf(stem as StemId); if (i >= 0) this.stem.turnTo(i); } if (tail) { const i = this.tails.indexOf(tail); if (i >= 0) this.tail.turnTo(i); } this.particle(); this.tags(); this.picked(this.verb, this.tailNow); await this.ctx.wait(0.55); }
  /** The right wheel goes once round and stops where it was. */ round(): void { this.tail.to += this.tail.n; }
  /** Turns the third wheel to somebody. */ pick(who: string, now = false): void { const i = this.guests.indexOf(who); if (i >= 0) this.who.turnTo(i); if (now) this.who.k = this.who.to; this.tags(); if (!now) this.picked(this.verb, this.tailNow); }
  /** Somebody has hit the bell: it swings and shines. */
  private knock(): void { this.bob = 1.5; audio.sfx('ding', { gain: 0.8, pan: 0.2 }); shine(this.spots.bell, this.size * 1.6); }
  /** Once round. The bell rings at the top, and then it is so. */
  async pull(): Promise<void> {
    if (this.turning) { this.again = true; return; } this.turning = true; this.touched = true; this.last = this.ctx.time; this.pulled(); const { ctx } = this; for (let i = 0; i < 4; i++) audio.sfx('ratchet', { gain: 0.45 + 0.1 * i, pan: 0.3, pitch: i, delay: i * 0.045 }); audio.sfx('ching', { gain: 0.9, pan: 0.25, delay: 0.125 }); // (its bell is a fifth of a second in: exactly when the flag jumps)
    const verb = this.verb, tail = this.tailNow, who = this.guests.length ? this.whoNow : undefined;
    void ctx.tween(0.62, (k) => { this.crank.rotation.x = -0.5 + k * Math.PI * 2; }, ease.inOut);
    await ctx.wait(0.34); this.bob = 1; this.raise(verb, tail, who); this.rung(verb, tail, who); this.tags();
    await ctx.wait(0.3); this.turning = false; if (this.again) { this.again = false; void this.pull(); }
  }
  /** The flag: the whole word, or the whole sentence. */
  flagged = ''; private len = 0; /** the small signs over its kanji: where they stand */ private readonly small: number[] = [];
  private raise(verb: string, tail: Tail, who?: string): void {
    const f = flag(verb, tail, who), t = [...f.text], S = this.flagSigns, at = t.indexOf(' ') + 1, v = VERB.get(verb)!, over = (k: number, kana: string): void => { [...kana].forEach((c, i) => { if (this.small.length < 8) { S.setChar(18 + this.small.length, c); this.small.push(k + (i - (kana.length - 1) / 2) * 0.36); } }); };
    this.flagged = f.text; this.len = t.length; if (this.flagDef) { const d = this.flagDef; d.label = f.romaji; void this.ctx.wait(who ? 0.2 : 2.4).then(() => { if (this.flagged === f.text) { d.label = `${f.romaji}  ·  ${f.english}`; this.fresh('flag'); } }); } for (let i = 0; i < 18; i++) { if (i < t.length && t[i] !== ' ') { S.setChar(i, t[i]); S.setOpacity(i, 1); } else S.setOpacity(i, 0); }
    this.small.length = 0; if (who && isKanji(t[0])) over(0, WHO.get(who)!.kana); if (isKanji(v.text[0])) over(at, face(v.text, v.kana).ruby); for (let i = 0; i < 8; i++) S.setOpacity(18 + i, i < this.small.length ? 1 : 0);
    this.plate.visible = true; this.up = 0.35; this.rise = 6; this.shownFor = who ? 2.4 : 3.6; this.flagY();
  }
  private flagY(): void {
    const side = this.near && !this.tall, f = this.near ? at.k * (side ? 0.90 : 0.78) : 1, long = this.len * 0.40 + 0.35, x = side ? at.x + at.k * 2.35 + (long * f) * (this.up - 0.5) : at.x - 0.1 * at.k - (this.near ? 0.9 * at.k * this.open : 0), h = side ? at.y + 0.60 * at.k : at.y + (T.cy + 0.18 + this.up * 0.74) * at.k, z = at.z - 0.24 * at.k, sway = Math.sin(this.swing) * 0.03 * this.bob;
    this.plate.position.set(x, h, z); this.plate.rotation.z = sway; this.plate.scale.set(long * f, f, f); put[4] = 0; put[5] = 0; put[6] = Math.sin(sway / 2); put[7] = Math.cos(sway / 2); put[2] = z + 0.025 * f;
    for (let i = 0; i < this.len + this.small.length; i++) { const s = i >= this.len, k = s ? this.small[i - this.len] : i; put[0] = x + (k - (this.len - 1) / 2) * 0.40 * f; put[1] = h - 0.03 * f + (s ? 0.25 * f : 0) + sway * (put[0] - x); put[3] = (s ? 0.135 : 0.40) * f; this.flagSigns.put(s ? 18 + i - this.len : i, put); }
  }
  private blank(): void { this.plate.visible = false; this.len = this.small.length = 0; for (let i = 0; i < 26; i++) this.flagSigns.setOpacity(i, 0); }
  update(dt: number): void {
    if (!this.turning && this.crank) { this.quiver += (this.itch - this.quiver) * Math.min(1, dt * 9); if (this.quiver > 0.01 || this.itch) this.crank.rotation.x = -0.5 + this.quiver * (0.13 + 0.035 * Math.sin(this.ctx.time * 19)); }
    this.hand(dt); this.stem.update(dt); this.tail.update(dt); if (this.open > 0) this.who.update(dt);
    if (this.bob > 0) { this.bob = Math.max(0, this.bob - dt * 0.9); this.swing += dt * 26; this.bell.rotation.z = Math.sin(this.swing) * 0.22 * this.bob * this.bob; }
    if (this.plate?.visible) { this.shownFor -= dt; const want = this.shownFor > 0 ? 1 : 0; this.rise += ((want - this.up) * 150 - this.rise * 15) * dt; const was = this.up; this.up += this.rise * dt; if (Math.abs(this.up - was) > 1e-4 || this.bob > 0) this.flagY(); if (want === 0 && this.up < 0.06) this.blank(); }
  }
  /** Out of the picture, and back: for the one shot in which it would stand in the way. */
  away(on: boolean): void { const v = !on; this.body.visible = this.stem.mesh.visible = this.tail.mesh.visible = this.crank.visible = this.bell.visible = v; this.wing.visible = this.who.mesh.visible = v && this.open > 0.01; this.stem.shown = this.tail.shown = v ? 1 : 0; this.who.shown = v && this.open > 0.98 ? 1 : 0; this.stem.stale(); this.tail.stale(); this.who.stale(); if (on) { this.shownFor = -1; this.blank(); } }
  /** Lays the flag down. */ lower(): void { this.shownFor = Math.min(this.shownFor, 0.01); }
  /** The third wheel swings out. */
  wide(k: number): void { this.open = k; this.wing.visible = this.who.mesh.visible = k > 0.01; this.who.shown = k > 0.98 ? 1 : 0; this.set(); if (k <= 0.98) this.who.update(0); }
}
