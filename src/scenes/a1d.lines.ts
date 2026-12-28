/**
 * The line and the dot: two strokes that are things. She has one of each, never more, and wherever she lays them the sign there becomes the next word.
 *
 *   const L = new Lines(ctx, [
 *     { id: 'one', base: '一', at: [-9.9, 1.1, 0.7], size: 1.2, hollows: [{ id: 'one', takes: 'line', makes: '二', stroke: 1 }], changed: (sign, live) => … },
 *     …
 *   ]);
 *   L.where.line = 'one';                      // where the line is: the id of a hollow, 'hand', or a place of its own ('stone', 'hill')
 *
 * A slab shows its sign as ink. In each hollow lies the stroke that is missing, pale; while she holds something that fits it, gold runs along it. When the
 * line lies in it the rest of the old sign moves over (the strokes of 日 are not quite those of 目) and both together are the new sign. The solid stroke is one
 * mesh, stretched to the length and weight of the stroke it stands for. Other places may borrow this file: it knows nothing of a1d.
 */
import { Euler, Quaternion, Vector3, type Mesh } from 'three';
import type { SceneCtx } from '../core/scene';
import { addDrawing, glyph, type GlyphDef } from '../ink';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { Geo, clamp, lerp, type V2, type V3 } from '../kit/geo';

export type Loose = 'line' | 'dot';
export interface Hollow {
  id: string; takes: Loose;
  /** The sign that is there when it lies in it, and which of its strokes it is (0 = the first one written). */
  makes: string; stroke: number;
  /** Not there now. */
  when?: () => boolean;
}
export interface SlabDef {
  id: string; base: string;
  /** Middle of the sign, its edge in metres, which way it looks. */
  at: V3; size: number; yaw?: number; lean?: number;
  hollows: readonly Hollow[];
  /** Where she stands when she does something here. */
  stand: V2 | V3;
  /** The sign is another one now. live = false: she has come back, put things as they are. */
  changed(sign: string, live: boolean): void;
}
/** A stroke in the world: middle, way it runs, length, weight. */
export interface Lie { at: V3; quat: readonly [number, number, number, number]; len: number; wide: number }

const INK: V3 = [0.085, 0.075, 0.085], STONE: V3 = [0.62, 0.585, 0.52], GOLD: V3 = [0.93, 0.72, 0.30];
const q1 = new Quaternion(), q2 = new Quaternion(), e1 = new Euler(0, 0, 0, 'YXZ'), v1 = new Vector3(), v2 = new Vector3();

/** Both ends of a stroke in its square, 0..1, y down. */
export function ends(g: GlyphDef, i: number): readonly [number, number, number, number, number] { const s = g.strokes[Math.min(i, g.strokes.length - 1)], c = s.curve, n = c.length; return [c[0], c[1], c[n - 2], c[n - 1], s.width]; }
/** A sign with one stroke only, or without one: under a private name, so that the brush can paint it like any other. */
let names = 0xe880; const made = new Map<string, string>();
export function part(char: string, stroke: number, only: boolean): string {
  const k = `${char}${stroke}${only ? '+' : '-'}`, hit = made.get(k); if (hit) return hit;
  const name = String.fromCharCode(names++), g = glyph(char), i = Math.min(stroke, g.strokes.length - 1); addDrawing(name, g.strokes.filter((_, n) => (n === i) === only)); made.set(k, name); return name;
}

/** The solid stroke: laid down thick, drawn thin, stopped. One metre long along x, black and a little wet. */
function strokeMesh(g: Geo): void {
  const n = 26, R = 0.052, prof = (t: number): number => R * (0.86 + 0.30 * Math.exp(-((t - 0.05) ** 2) / 0.004) - 0.16 * Math.sin(Math.min(1, t * 1.15) * Math.PI) + 0.42 * Math.exp(-((t - 0.94) ** 2) / 0.006)) * Math.min(1, Math.sqrt(t / 0.03 + 0.12)) * Math.min(1, Math.sqrt((1 - t) / 0.03 + 0.10));
  const path: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n; path.push([t - 0.5, 0.018 * Math.sin(t * Math.PI) - 0.012 * Math.exp(-((t - 0.95) ** 2) / 0.004) + 0.010 * Math.exp(-(t ** 2) / 0.004), 0]); }
  g.tube(path, prof, { sides: 10, color: '#16141a', kind: 'metal', word: 63, line: 'bold' });
}
/** The dot: a drop with a heavy end, as the brush leaves it. */
function dotMesh(g: Geo): void { g.ico(0.5, 2, { color: '#16141a', kind: 'metal', word: 63, line: 'bold' }).warp((p) => { const t = p[0] + 0.5, k = 0.62 + 0.55 * t - 0.12 * t * t; p[1] *= k * 0.62; p[2] *= k * 0.52; p[1] += 0.06 * t; }); }

class Slab {
  readonly quat = new Quaternion();
  /** What is written now: base, or what one of its hollows makes. */
  sign: string; readonly lies: Lie[] = [];
  /** 0..1 per hollow: the old sign has moved over. */
  readonly k: number[]; readonly glow: number[]; first = 0;
  constructor(readonly def: SlabDef) {
    this.sign = def.base; this.k = def.hollows.map(() => -0); this.glow = def.hollows.map(() => -0); this.quat.setFromEuler(e1.set(-(def.lean ?? 0), def.yaw ?? 0, 0));
    for (const h of def.hollows) this.lies.push(this.lie(h));
  }
  /** A point of the square in the world, 0..1, y down. */
  point(x: number, y: number, out: Vector3, off = 0): Vector3 { const s = this.def.size; return out.set((x - 0.5) * s, (0.5 - y) * s, off).applyQuaternion(this.quat).add(v2.set(...this.def.at)); }
  private lie(h: Hollow): Lie {
    const [ax, ay, bx, by, w] = ends(glyph(h.makes), h.stroke), a = Math.atan2(-(by - ay), bx - ax), S = this.def.size, len = Math.hypot(bx - ax, by - ay) * S, m = this.point((ax + bx) / 2, (ay + by) / 2, v1, 0.055);
    q1.copy(this.quat).multiply(q2.setFromEuler(e1.set(0, 0, a))); return { at: [m.x, m.y, m.z], quat: [q1.x, q1.y, q1.z, q1.w], len, wide: w * S };
  }
}

export class Lines {
  readonly slabs: Slab[]; private readonly g: InkGlyphs;
  readonly line: Mesh; readonly dot: Mesh;
  /** Where the two are: the id of a hollow, or a word of the scene's own ('hand', 'stone' …). */
  readonly where: Record<Loose, string> = { line: '', dot: '' };
  /** What she could lay down now: the hollows that show themselves. */
  ready: (h: Hollow, slab: SlabDef) => boolean = () => false;
  private t = -0; private readonly flash = { line: -0, dot: -0 };
  /** It wriggles where it lies: here I am. */
  glint(w: Loose): void { this.flash[w] = 1; }
  private wriggles(dt: number): void {
    const f = this.flash; if (f.line > 0) { f.line = Math.max(0, f.line - dt / 0.8); this.line.rotateZ(0.13 * f.line * Math.sin(this.t * 34)); this.line.position.z += 0.05 * f.line; } if (f.dot > 0) { f.dot = Math.max(0, f.dot - dt / 0.8); this.dot.scale.multiplyScalar(1 + 0.22 * f.dot * Math.abs(Math.sin(this.t * 17))); }
  }
  constructor(readonly ctx: SceneCtx, defs: readonly SlabDef[]) {
    this.slabs = defs.map((d) => new Slab(d)); for (const s of this.slabs) s.def.hollows.forEach((h, i) => this.lies.set(h.id, s.lies[i]));
    const one = (fn: (g: Geo) => void, name: string): Mesh => { const g = new Geo(5); fn(g); const m = ctx.prop(g, { shadow: 'live' }); m.name = name; return m; };
    this.line = one(strokeMesh, 'line'); this.dot = one(dotMesh, 'dot');
    this.g = ink.signs(ctx, defs.reduce((n, d) => n + 1 + d.hollows.length * 2, 0));
    for (const s of this.slabs) {
      const d = s.def, rot = [s.quat.x, s.quat.y, s.quat.z, s.quat.w] as const, put = (c: string, off: number, color: V3, opacity: number): number => { s.point(0.5, 0.5, v1, off); return this.g.add(c, { position: [v1.x, v1.y, v1.z], rotation: rot, size: d.size, color, opacity, style: 'paint' }); };
      for (const h of d.hollows) put(part(h.makes, h.stroke, true), 0.022, STONE, 0.6);
      s.first = put(d.base, 0.03, INK, 1); for (const h of d.hollows) put(part(h.makes, h.stroke, false), 0.03, INK, 0);
    }
  }
  slab(id: string): Slab { const s = this.slabs.find((x) => x.def.id === id); if (!s) throw new Error(`Lines: no slab "${id}"`); return s; }
  /** Slab and hollow by the id of the hollow. */
  hollow(id: string): { slab: Slab; h: Hollow; lie: Lie; i: number } | null { for (const slab of this.slabs) { const i = slab.def.hollows.findIndex((h) => h.id === id); if (i >= 0) return { slab, h: slab.def.hollows[i], lie: slab.lies[i], i }; } return null; }
  signOf(id: string): string { return this.slab(id).sign; }
  /** Does anything lie on this slab? */
  taken(s: SlabDef): boolean { for (let i = 0; i < s.hollows.length; i++) { const h = s.hollows[i]; if (this.where[h.takes] === h.id) return true; } return false; }
  /** Where the stroke of a hollow lies, by its id. */
  lieOf(id: string): Lie | undefined { return this.lies.get(id); }
  private readonly lies = new Map<string, Lie>();

  /** After where.line or where.dot has changed: every slab says what it says now, and tells its thing. */
  settle(live: boolean): void {
    for (const s of this.slabs) { const h = s.def.hollows.find((x) => this.where[x.takes] === x.id), sign = h ? h.makes : s.def.base; if (!live) s.def.hollows.forEach((x, i) => { s.k[i] = x === h ? 1 : 0; }); if (sign !== s.sign || !live) { s.sign = sign; s.def.changed(sign, live); } }
  }
  /** Puts one of the two at a place, at once. */
  set(w: Loose, l: Lie): void { const m = w === 'line' ? this.line : this.dot; m.position.set(l.at[0], l.at[1], l.at[2]); m.quaternion.set(l.quat[0], l.quat[1], l.quat[2], l.quat[3]); this.stretch(w, l.len, l.wide); }
  /** A thin line for a small sign, a heavy one for a big sign. */
  stretch(w: Loose, len: number, wide: number): void { if (w === 'line') { const k = wide / 0.094; this.line.scale.set(len * 1.03, k, Math.min(k, 1.6)); } else this.dot.scale.setScalar(Math.max(len * 1.35, wide * 1.6)); }

  update(dt: number): void {
    this.t += dt; this.wriggles(dt); const g = this.g, e = 1 - Math.exp(-dt * 11);
    for (let q = 0; q < this.slabs.length; q++) {
      const s = this.slabs[q], n = s.def.hollows.length, full = this.taken(s.def); let shown = 0;
      for (let i = 0; i < n; i++) {
        const h = s.def.hollows[i], on = this.where[h.takes] === h.id ? 1 : 0; s.k[i] += (on - s.k[i]) * e; if (Math.abs(on - s.k[i]) < 0.004) s.k[i] = on; shown = Math.max(shown, s.k[i]); g.setOpacity(s.first + 1 + i, clamp(s.k[i] * 1.6 - 0.3, 0, 1));
        const r = !on && !full && this.ready(h, s.def) ? 1 : 0; s.glow[i] += (r - s.glow[i]) * (1 - Math.exp(-dt * 5)); const w = s.glow[i], j = s.first - n + i, p = w > 0.01 ? w * (0.72 + 0.28 * Math.sin(this.t * 3.1 + i * 1.7)) : 0;
        g.setColor(j, lerp(STONE[0], GOLD[0], p), lerp(STONE[1], GOLD[1], p), lerp(STONE[2], GOLD[2], p)); g.setOpacity(j, (h.when && !h.when() ? 0 : full && !on ? 0.28 : 0.55 + 0.45 * w) * (1 - s.k[i]));
      }
      g.setOpacity(s.first, clamp(1.3 - shown * 1.6, 0, 1));
    }
  }
}
