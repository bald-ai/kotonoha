/**
 * Writing in the world: carved, painted, luminous. All of a place in one draw call (two with luminous ones), drawn by the brush of src/ink.
 * Every sign can be pointed at: the card shows what she knows about it. Seeing one from close by counts as a situation (lexicon.ts).
 *
 *   g.sign({ id: 'post', text: '川', at: [0, 1.1, 3.2], size: 0.4, style: 'carved' });
 *   const s = g.sign({ id: 'board', text: 'コーヒー', at: [8, 3, 1], size: 0.5, vertical: true, style: 'paint', color: '#f0c35a' });
 *   s.write(1.2);          // writes itself, stroke by stroke
 *
 * Stamps are what stone people say: a square cut into the ground. A word the wind has taken leaves the square empty until she gives the word back.
 */
import { Euler, Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import type { InteractDef } from '../core/interact';
import { ink } from '../ink/app';
import type { InkGlyphs, InkStyle } from '../ink';
import { rect, rgb, type Col, type V3 } from '../kit/geo';
import { scriptOf, signsIn } from './dict';
import { game } from './game';
import type { Stage } from './stage';

export interface SignDef {
  id: string;
  text: string;
  /** Middle of the text, 2 to 3 cm in front of its surface. */
  at: V3;
  /** Edge of one character's square in metres. */
  size: number;
  /** Radians: which way it faces (0 = towards the viewer) and how far it leans back (PI / 2 = lies on the ground). */
  yaw?: number;
  lean?: number;
  vertical?: boolean;
  /** Distance between characters, 1 = touching squares. */
  advance?: number;
  style?: InkStyle | 'glow';
  color?: Col;
  /** 0 = not written yet. */
  progress?: number;
  /** Name of the situation. Signs with the same name count once. Default: the id. */
  where?: string;
  /** How close she must be to notice it by herself, in metres. Default 6. 0 = only when she points at it. */
  notice?: number;
  /** false: no card, no clicking (part of the scenery). */
  touch?: boolean;
  /** false: you have painted it yourself (carved into a model, on a cloth): here it only becomes a clue with a card. */
  drawn?: false;
  /** The words in it, when the spelling is ambiguous. */
  words?: readonly string[];
  /** Runs when she clicks it. */
  use?: () => void | Promise<void>;
  /** How far round its middle a click still means it, when what it is written on is bigger than the writing. */
  r?: number;
  /** Can be clicked and does something, but no gold dust calls her there. */
  quiet?: boolean;
  when?: () => boolean;
  /** What a click gets while `when` says no. Default: nothing is there. */
  not?: InteractDef['not'];
}
export interface WrittenSign {
  readonly def: SignDef;
  /** Change the text (same number of characters or fewer). `words` = the words in it, when the spelling is ambiguous. */
  set(text: string, words?: readonly string[]): void;
  /** Writes itself. */
  write(seconds?: number): Promise<void>;
  opacity(k: number): void;
  readonly pos: Vector3;
}
interface Entry extends Omit<WrittenSign, 'def'> { def: SignDef; seen: boolean; first: number; n: number }

const CARVED: readonly [number, number, number] = [0.27, 0.27, 0.3], PAINT: readonly [number, number, number] = [0.93, 0.76, 0.38], INKC: readonly [number, number, number] = [0.055, 0.06, 0.075];
const e = new Euler(0, 0, 0, 'YXZ'), q = new Quaternion(), out = { x: 0, y: 0 };

export class Signs {
  private readonly plain: InkGlyphs;
  private lit: InkGlyphs | null = null;
  private readonly list: Entry[] = [];
  /** Those the scene has painted itself (`drawn: false`). */
  readonly painted: WrittenSign[] = []; get all(): WrittenSign[] { return this.list as unknown as WrittenSign[]; }
  private readonly stamps: Stamp[] = [];
  private slabs: import('three').InstancedMesh | null = null;
  constructor(readonly stage: Stage, capacity: number) { this.plain = ink.signs(stage.ctx, capacity); }

  add(d: SignDef): WrittenSign {
    const c = this.stage.ctx, glow = d.style === 'glow' && d.drawn !== false, g = glow ? (this.lit ??= ink.signs(c, 48, { glow: true })) : this.plain;
    e.set(-(d.lean ?? 0), d.yaw ?? 0, 0); q.setFromEuler(e);
    const style: InkStyle = d.style && d.style !== 'glow' ? d.style : glow ? 'paint' : 'ink', col = d.color ? rgb(d.color) : glow ? ([1, 0.78, 0.42] as const) : style === 'carved' ? CARVED : style === 'paint' ? PAINT : INKC;
    const first = d.drawn === false ? g.count : g.text(d.text, { position: d.at, rotation: [q.x, q.y, q.z, q.w], size: d.size, vertical: d.vertical, advance: d.advance, style, color: [col[0], col[1], col[2]], progress: d.progress ?? 1, wet: 0.3 }), n = g.count - first;
    const rot = [q.x, q.y, q.z, q.w] as const, down = new Vector3(0, -(d.advance ?? 1) * d.size, 0).applyQuaternion(q);
    const lay = (i: number, char: string) => { const k = i - (n - 1) / 2; g.upright(first + i, char, [d.at[0] + down.x * k, d.at[1] + down.y * k, d.at[2] + down.z * k], rot, d.size); };
    const it: Entry = {
      def: d, seen: false, first, n, pos: new Vector3(...d.at),
      set: (text, words) => { it.def = { ...it.def, text, words }; const cs = [...text].filter((x) => x.trim()); for (let i = 0; i < n; i++) { if (cs[i]) { g.setChar(first + i, cs[i]); if (d.vertical) lay(i, cs[i]); } g.setOpacity(first + i, cs[i] ? 1 : 0); } it.seen = false; },
      write: (s = 0.5 * n + 0.6) => c.tween(s, (k) => { for (let i = 0; i < n; i++) g.setProgress(first + i, Math.max(0.0001, Math.min(1, k * (1 + (n - 1) * 0.6) - i * 0.6))); }, ease.linear),
      opacity: (k) => { for (let i = 0; i < n; i++) g.setOpacity(first + i, k); },
    };
    this.list.push(it); if (d.drawn === false) this.painted.push(it);
    if (d.touch !== false) {
      const len = signsIn(d.text).length ? [...d.text.replace(/\s/g, '')].length : 1, r = d.r ?? Math.max(0.35, d.size * (0.45 + 0.35 * (len - 1)));
      c.interact({ id: `sign:${d.id}`, at: { pos: it.pos }, lift: 0, r: Math.min(r, 1.6), remote: true, quiet: d.quiet ?? !d.use, priority: -0.4, when: d.when, not: d.not ?? false, use: async () => { this.notice(it); audio.sfx('hover'); game.read(`sign:${d.id}`); this.stage.fox.look(d.at); await d.use?.(); } });
    }
    return it;
  }
  /** She has read it. */
  notice(it: WrittenSign): void { const en = it as unknown as Entry; en.seen = true; game.lex.see(en.def.text, `${this.stage.place}:${en.def.where ?? en.def.id}`, en.def.words ? { words: en.def.words } : {}); }
  entry(id: string): WrittenSign | null { for (const x of this.list) if (`sign:${x.def.id}` === id) return x; return null; }
  signOf(id: string): SignDef | null { for (const x of this.list) if (`sign:${x.def.id}` === id) return x.def; return null; }

  /** Where this sign stands now, whether she has looked at it or not: for the ledger. */
  offered(sign: string): string[] {
    const out: string[] = [];
    for (const it of this.list) { if (it.def.touch === false || (it.def.when && !it.def.when()) || !signsIn(it.def.text).includes(sign)) continue; const w = `${this.stage.place}:${it.def.where ?? it.def.id}`; if (!out.includes(w)) out.push(w); }
    return out;
  }

  /** A few times per second: what is close enough, and big enough on the screen, is noticed. */
  watch(): void {
    const c = this.stage.ctx, p = c.player.pos, cam = c.cam;
    for (const it of this.list) {
      if (it.seen || it.def.notice === 0 || (it.def.when && !it.def.when())) continue;
      const d = Math.hypot(it.pos.x - p.x, it.pos.z - p.z);
      if (d > (it.def.notice ?? 6) || !cam.project(it.pos.x, it.pos.y, it.pos.z, out) || out.x < 0 || out.y < 0 || out.x > c.app.width || out.y > c.app.height || cam.pixelsPerMetre(it.pos.x, it.pos.y, it.pos.z) * it.def.size < 9) continue;
      this.notice(it);
    }
  }

  // ───────────────────────────────────────── stamps

  /** Room for so many stamps in this place. Call it in build(). */
  stampRoom(n: number, color: Col = '#9a978d', word?: string): void {
    const c = this.stage.ctx, g = c.geo(23);
    // a shallow square cut: a dark rim, a lighter floor
    g.extrude(rect(1, 1, 0.09), 0.02, { color, kind: 'stone', bevel: 0.01, ...(word ? { word: c.ch(word) } : {}) }); g.extrude(rect(0.86, 0.86, 0.07), 0.024, { color: '#c9c5b8', kind: 'stone', ...(word ? { word: c.ch(word) } : {}) });
    this.slabs = c.instances(g, Array.from({ length: n }, () => ({ at: [0, -50, 0] as V3 })), { shadow: false });
    this.slabs.frustumCulled = false;
  }
  /** Cuts a sign into the ground. Resolves after the *tok*. */
  async stamp(text: string, at: V3, o: { size?: number; yaw?: number; /** 0 = flat on the ground (default), PI / 2 = upright, on a wall. */ lean?: number; taken?: boolean; where?: string } = {}): Promise<Stamp> {
    if (!this.slabs) throw new Error(`Scene ${this.stage.ctx.id}: call g.signs.stampRoom(n) in build() before anybody stamps`);
    const n = this.slabs.count, c = this.stage.ctx, size = o.size ?? 0.62;
    // Whatever stood in this place gives way: two signs on top of each other read as a third one (人 on 日 looks like 囚, a prisoner).
    let s = this.stamps.find((x) => Math.abs(x.at[1] - at[1]) < 0.3 && Math.hypot(x.at[0] - at[0], x.at[2] - at[2]) < Math.max(size, x.size) * 0.55);
    if (!s) { const i = this.stamps.length < n ? this.stamps.length : -1; s = i < 0 ? this.stamps.reduce((a, b) => (a.age < b.age ? a : b)) : new Stamp(i, this.plain.add('一', { position: at, size, progress: 0, style: 'carved', color: CARVED })); if (i >= 0) this.stamps.push(s); }
    s.age = c.time; s.text = text; s.at = at; s.size = size; s.where = o.where ?? 'stamp'; s.taken = o.taken ?? false; s.full = false; s.run++;
    const sign = signsIn(text)[0] ?? text, m = this.slabs, a = m.instanceMatrix.array, k0 = s.i * 16;
    e.set(0, o.yaw ?? 0, 0); q.setFromEuler(e);
    this.plain.setChar(s.glyph, sign); this.plain.setProgress(s.glyph, 0);
    const lean = o.lean ?? 0, cy = Math.cos(o.yaw ?? 0), sy = Math.sin(o.yaw ?? 0), cl = Math.cos(lean), sl = Math.sin(lean), nx = sy * sl, nz = cy * sl; // n = out of the stone
    e.set(lean - Math.PI / 2, o.yaw ?? 0, 0); q.setFromEuler(e);
    const up = Math.max(0.035, size * 0.031); // a large slab is a thick one: the sign lies on it, not in it
    this.plain.place(s.glyph, [at[0] + nx * up, at[1] + cl * up, at[2] + nz * up], [q.x, q.y, q.z, q.w], size * 0.8);
    await c.tween(0.16, (k) => { const g = size * (0.6 + 0.4 * k), d = (1 - k) * 0.5; a[k0] = cy * g; a[k0 + 1] = 0; a[k0 + 2] = -sy * g; a[k0 + 4] = nx * g; a[k0 + 5] = cl * g; a[k0 + 6] = nz * g; a[k0 + 8] = sy * cl * g; a[k0 + 9] = -sl * g; a[k0 + 10] = cy * cl * g; a[k0 + 12] = at[0] + nx * d; a[k0 + 13] = at[1] + cl * d; a[k0 + 14] = at[2] + nz * d; a[k0 + 15] = 1; m.instanceMatrix.needsUpdate = true; }, ease.in);
    audio.sfx('stamp');
    if (!s.taken) await this.carve(s);
    return s;
  }
  private async carve(s: Stamp): Promise<void> {
    const run = s.run; s.full = true;
    await this.stage.ctx.tween(0.4, (k) => { if (run === s.run) this.plain.setProgress(s.glyph, k); }, ease.out);      // (cut over meanwhile: an empty square stays empty)
    if (run === s.run) this.stage.signs.seenStamp(s);
  }
  /** Takes every stamp off the ground again (the world has changed its size, or it has snowed). */
  sweep(): void { const m = this.slabs; if (!m) return; m.instanceMatrix.array.fill(0); m.instanceMatrix.needsUpdate = true; for (const s of this.stamps) { s.at = [0, -90, 0]; s.text = ''; this.plain.setProgress(s.glyph, 0); this.plain.place(s.glyph, s.at, undefined, 0.001); } }
  seenStamp(s: Stamp): void { game.lex.see(s.text, `${this.stage.place}:${s.where}`); }
  /** She has given a word back: every empty square of it fills at once. */
  fill(sign: string): void { for (const s of this.stamps) if (!s.full && signsIn(s.text)[0] === sign) void this.carve(s); }
}
export class Stamp {
  text = ''; at: V3 = [0, 0, 0]; size = 0.6; where = ''; taken = false; full = false; age = 0; /** Counts how often it has been cut anew. */ run = 0;
  constructor(readonly i: number, readonly glyph: number) {}
}
void scriptOf;
