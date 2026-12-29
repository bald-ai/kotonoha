/**
 * The rail in front of the stage: words on wooden plates, small words on round tags, and a cord. Tap a plate, tap a hook; what hung there changes
 * places. Dragging works, too, and so do Tab, the arrows and Enter. The rules of a sentence are not here (src/lang/theatre.ts), only wood and string.
 *
 *   rail.set(['neko', 'ga', 'sakana', 'o', 'taberu'], []);      // what hangs, what lies on the ledge
 *   rail.changed = (row) => …;  rail.pulled = () => …;
 */
import { Quaternion, Vector3 } from 'three';
import type { Interactable, Not } from '../../core/interact';
import type { WorldMaterialOptions } from '../../core/materials';
import type { SceneCtx } from '../../core/scene';
import { THEATRE_TILES } from '../../lang/theatre';
import { ink } from '../../ink/app';
import type { InkGlyphs } from '../../ink';
import type { V2 } from '../../kit/geo';
import { C } from './cast';
import { cutGeometry, cutRig, type CutDef, type Piece } from './cut';
import { Puppet, type Joint } from '../../core/puppet';
import { arc, brush, burst, oval, smooth } from './paper';

export type Shape = 'word' | 'tag' | 'act';
export const shapeOf = (id: string): Shape => { const t = THEATRE_TILES.get(base(id)); return !t ? 'word' : t.kind === 'particle' ? 'tag' : t.kind === 'verb' || t.kind === 'like' || t.kind === 'copula' ? 'act' : 'word'; };
/** 'ga2' is a second plate that says が. */
export const base = (id: string): string => id.replace(/\d$/, '');
export const kanaOf = (id: string): string => THEATRE_TILES.get(base(id))?.kana ?? (id === 'sora' ? 'そら' : id);

const H: Record<Shape, { w: number; h: number }> = { word: { w: 1.72, h: 0.66 }, act: { w: 2.06, h: 0.66 }, tag: { w: 0.74, h: 0.74 } };
const RIM: Readonly<Record<string, string>> = { ga: C.persimmon, o: C.gold, ni: C.stream, to: C.peony, no: C.pine, wa: C.vermilion, mo: C.violet };
/** A plate, drawn with its hook hole at 0,0 and its body below. */
function plate(id: string): Piece {
  const s = shapeOf(id), { w, h } = H[s], x = w / 2, y = -0.06;
  if (s === 'tag') { const c = RIM[base(id)] ?? C.stone, cy = y - h / 2; return { id, p: oval(0, cy, x, h / 2, 0, 26), c, z: 2, part: 1, deco: [{ p: oval(0, cy, x * 0.83, (h / 2) * 0.83, 0, 24), c: C.white }, ...sign(base(id), cy)] }; }
  const p: V2[] = s === 'act' ? smooth([[-x, y - 0.06, 1], [-x + 0.06, y, 1], [x - 0.24, y, 1], [x, y - h / 2, 1], [x - 0.24, y - h, 1], [-x + 0.06, y - h, 1], [-x, y - h + 0.06, 1]], 0.3) : smooth([[-x, y - 0.09, 1], [-x + 0.09, y, 1], [x - 0.09, y, 1], [x, y - 0.09, 1], [x, y - h + 0.09, 1], [x - 0.09, y - h, 1], [-x + 0.09, y - h, 1], [-x, y - h + 0.09, 1]], 0.3);
  const e = 0.05, q = p.map(([a, b]) => [a * (1 - (2 * e) / w), (b - (y - h / 2)) * (1 - (2 * e) / h) + y - h / 2] as const);
  return { id, p, c: s === 'act' ? C.vermilion : C.wood, kind: 'wood', z: 2, part: 1, deco: [{ p: q, c: s === 'act' ? '#fff3dd' : C.white }] };
}
/** The job of a tag as a tiny picture on its rim: a lamp, a hook, a boat, a knot. Drawn above the sign. */
function sign(id: string, cy: number): NonNullable<Piece['deco']> {
  const y = cy + 0.335;
  if (id === 'ga') return [{ p: smooth([[-0.07, y - 0.04, 1], [0.07, y - 0.04, 1], [0.02, y + 0.05], [-0.02, y + 0.05]], 0.1), c: C.white }];
  if (id === 'o') return [{ p: arc(0, y, 0.045, 150, 400, 0.026), c: C.ink }];
  if (id === 'ni') return [{ p: smooth([[-0.09, y + 0.03, 1], [0.09, y + 0.03, 1], [0.05, y - 0.03], [-0.05, y - 0.03]], 0.1), c: C.white }];
  if (id === 'to') return [{ p: brush([[-0.08, y], [0, y - 0.03], [0.08, y]], 0.03), c: C.white }];
  if (id === 'no') return [{ p: oval(-0.03, y, 0.03, 0.025), c: C.white }, { p: oval(0.03, y, 0.03, 0.025), c: C.white }];
  return [{ p: burst(0, y, 0.02, 0.05, 5), c: C.white }];
}

interface Plate { id: string; shape: Shape; j: Joint; sheet: Puppet; pos: Vector3; to: Vector3; a: number; va: number; glyphs: number[]; kana: string; size: number; hook: number; ledge: number; shown: boolean; k: number; item: Interactable; locked: boolean; moved: boolean; lift: number }
interface Hook { x: number; shape: Shape; pos: Vector3; item: Interactable }
const Z = 0.80, HOOK_Y = 1.52, LEDGE_Y = 0.85, q = new Quaternion(), AX = new Vector3(0, 0, 1), o = new Vector3(), d = new Vector3(), ZERO = { x: 0, y: 0, z: 0 }, XYZ: [number, number, number] = [0, 0, 0], QQ: [number, number, number, number] = [0, 0, 0, 1];

/** Where the hooks are: five, or seven in the free show. */
export const HOOKS5: readonly { x: number; shape: Shape }[] = [{ x: -4.2, shape: 'word' }, { x: -2.82, shape: 'tag' }, { x: -0.75, shape: 'word' }, { x: 0.63, shape: 'tag' }, { x: 3.2, shape: 'act' }];
export const HOOKS7: readonly { x: number; shape: Shape }[] = [{ x: -4.48, shape: 'word' }, { x: -3.2, shape: 'tag' }, { x: -1.86, shape: 'word' }, { x: -0.58, shape: 'tag' }, { x: 0.76, shape: 'word' }, { x: 2.04, shape: 'tag' }, { x: 3.98, shape: 'act' }];

export class Rail {
  /** Tiles on the hooks, null = empty. */
  row: (string | null)[] = [];
  hooks: Hook[] = [];
  readonly plates = new Map<string, Plate>();
  held: Plate | null = null;
  /** The row has changed because she did something. */
  changed: (row: readonly (string | null)[]) => void = () => { /* nobody listens */ };
  /** She has pulled the cord. */
  pulled: () => void = () => { /* nobody listens */ };
  /** A sound by name, pan -1..1. */
  sfx: (name: string, pan?: number) => void = () => { /* silence */ };
  /** May she touch it now? */
  open = false;
  readonly cord = { y: 0, v: 0, to: 0 };
  private readonly sheets: Puppet[] = [];
  private readonly ink: InkGlyphs;
  private readonly pool: Hook[] = [];
  private focus = -1;
  constructor(readonly ctx: SceneCtx, ids: readonly string[], opt: { word: number; material?: WorldMaterialOptions }) {
    this.ink = ink.signs(ctx, ids.reduce((n, id) => n + [...kanaOf(id)].length, 0) + 4);
    // plates share sheets of at most twenty
    for (let s = 0; s < ids.length; s += 20) {
      const part = ids.slice(s, s + 20), def: CutDef = { id: `plates${s}`, w: 1, h: 1, mass: 0, gait: 'float', speed: 1, stride: 1, spots: {}, pieces: part.map(plate) }, rig = cutRig(def);
      const p = new Puppet(rig, cutGeometry(def, rig, { word: opt.word, line: 'use', block: 50 + s / 20 }), { ...opt.material });
      ctx.scene.add(p.mesh); this.sheets.push(p);
      for (const id of part) this.plates.set(id, this.make(id, p));
    }
    for (let i = 0; i < 7; i++) this.pool.push(this.hookAt(i));
    ctx.onUpdate((dt) => { this.update(dt); });
    this.listen();
  }
  /** Somebody touches the words (or an empty hook: which one) while the rail is closed: what the audience thinks of that. */
  hush: ((hook?: number) => Not) | null = null;
  private make(id: string, sheet: Puppet): Plate {
    const shape = shapeOf(id), kana = kanaOf(id), n = [...kana].length, { w, h } = H[shape], room = shape === 'act' ? w - 0.40 : w - 0.24, size = shape === 'tag' ? 0.50 : Math.min(0.50, room / n), pos = new Vector3(0, -3, Z);
    const glyphs = [...kana].map((c, i) => this.ink.add(c, { position: [0, -9, 0], size, hand: [...kana].indexOf(c) === i ? 0 : 1 } as never));
    const pl: Plate = { id, shape, j: sheet.j[id], sheet, pos, to: new Vector3(), a: 0, va: 0, glyphs, kana, size, hook: -1, ledge: -1, shown: false, k: 0, item: null as never, locked: false, moved: true, lift: 0 };
    void h;
    const mid = new Vector3(); (pl as unknown as { mid: Vector3 }).mid = mid;
    pl.item = this.ctx.interact({ id: `plate:${id}`, at: { position: mid }, lift: 0, r: shape === 'tag' ? 0.46 : shape === 'act' ? 1.0 : 0.88, remote: true, priority: 0.35, sign: kana, when: () => pl.shown && this.open && !pl.locked && !(this.held && this.held === pl), not: () => (!pl.shown ? false : !this.open ? this.hush?.() ?? null : pl.locked ? 'not.2-3.stays' : null), use: () => { this.tap(pl); } });
    return pl;
  }
  private hookAt(i: number): Hook {
    const h: Hook = { x: 0, shape: 'word', pos: new Vector3(0, HOOK_Y - 0.36, Z), item: null as never };
    h.item = this.ctx.interact({ id: `hook:${i}`, at: { position: h.pos }, r: 0.7, remote: true, priority: 0.3, when: () => this.open && this.hooks[i] === h && this.held !== null && this.held.shape === h.shape && this.row[i] === null, not: () => (this.hooks[i] !== h || this.row[i] !== null ? false : !this.open ? this.hush?.(i) ?? null : { say: this.held ? 'not.2-3.shape' : 'not.2-3.hook', stay: true }), use: () => { this.put(i); } });
    return h;
  }
  private layout(n: number): void { const L = n === 7 ? HOOKS7 : HOOKS5; this.hooks = L.map((l, i) => { const h = this.pool[i]; h.x = l.x; h.shape = l.shape; h.pos.x = l.x; return h; }); }

  // ───────────────────────── what hangs where
  /** Puts everything in its place. Plates that were not there come up from below. */
  set(row: readonly (string | null)[], ledge: readonly string[] = [], o2: { locked?: readonly string[]; now?: boolean } = {}): void {
    this.held = null; this.layout(row.length > 5 || row.length === 4 ? 7 : 5); // four tiles: the row that waits for the frogs
    this.row = this.hooks.map((_, i) => row[i] ?? null);
    for (const p of this.plates.values()) { p.hook = this.row.indexOf(p.id); p.ledge = ledge.indexOf(p.id); const on = p.hook >= 0 || p.ledge >= 0; if (on && !p.shown) { this.goal(p); p.pos.copy(p.to); p.pos.y -= 0.5; p.k = 0; } p.shown = on; p.locked = o2.locked?.includes(p.id) ?? false; }
    this.spread();
    if (o2.now) for (const p of this.plates.values()) { this.goal(p); p.pos.copy(p.to); p.k = p.shown ? 1 : 0; p.moved = true; }
  }
  /** The spare plates, in order. */
  get ledge(): string[] { return [...this.plates.values()].filter((p) => p.shown && p.hook < 0).sort((a, b) => a.ledge - b.ledge).map((p) => p.id); }
  private spread(): void {
    const l = [...this.plates.values()].filter((p) => p.shown && p.hook < 0).sort((a, b) => a.ledge - b.ledge), gap = 0.18, W = l.reduce((s, p) => s + H[p.shape].w + gap, -gap); let x = -W / 2;
    l.forEach((p, i) => { p.ledge = i; p.to.set(x + H[p.shape].w / 2, LEDGE_Y, Z); x += H[p.shape].w + gap; });
    for (const p of this.plates.values()) if (p.hook >= 0) this.goal(p);
  }
  private goal(p: Plate): void { if (p.hook >= 0) p.to.set(this.hooks[p.hook].x, HOOK_Y, Z); }
  /** Whole again: the row without its holes. */
  get tiles(): string[] { return this.row.filter((x): x is string => x !== null).map(base); }

  /** The rail is hers: with a word in her hand a touch below the rail lays it down on the ledge. (In the riddles it only goes back.) */
  loose = false; private low: Interactable | null = null;
  private lay(): void { this.low ??= this.ctx.interact({ id: 'ledge', at: { position: new Vector3(6.6, LEDGE_Y, Z) }, lift: 0, r: 12, /* beside the last word: wherever nothing else is */ remote: true, quiet: true, priority: -0.4, not: false, when: () => this.loose && this.open && this.held !== null && this.held.hook >= 0, use: () => { this.down(); } }); }
  /** Only these words can be moved now, the others hang there and sleep. null = all of them. */
  only(ids: readonly string[] | null): void { for (const p of this.plates.values()) p.locked = ids !== null && !ids.includes(p.id); }
  /** This word gives a jerk on its hook: here, please. */
  jolt(id: string): void { for (const p of this.plates.values()) if (p.shown && base(p.id) === id) { p.va += 4; p.moved = true; } }
  /** These two change places with one click on either of them: the first time she meets them there is only this one thing to do. */
  pair: readonly [string, string] | null = null;
  private trade([a, b]: readonly [string, string]): void {
    const p = this.plates.get(a)!, q = this.plates.get(b)!, i = p.hook, j = q.hook; if (i < 0 || j < 0) return; this.row[i] = b; this.row[j] = a; p.hook = j; q.hook = i; p.va += 5; q.va -= 5; p.pos.y += 0.5; q.pos.y -= 0.4; p.pos.z += 0.3; p.moved = q.moved = true; this.spread(); this.sfx('hang', p.pos.x / 7); this.changed(this.row);
  }
  tap(p: Plate): void {
    if (this.pair?.includes(p.id)) { this.trade(this.pair); return; }
    const h = this.held;
    if (!h) { this.held = p; p.lift = 1; this.sfx('unhang', p.pos.x / 7); return; }
    if (h === p) { this.back(); return; }
    if (p.hook >= 0 && p.shape === h.shape) { this.put(p.hook); return; }
    if (p.hook < 0 && h.hook >= 0 && p.shape === h.shape) { const i = h.hook; this.held = p; this.put(i); return; } // one from the rail, one from the ledge: they change places too
    this.held = p; this.sfx('unhang', p.pos.x / 7); // another one, then
  }
  /** The plate in her hand goes to a hook; what hung there takes its old place. */
  put(i: number): void {
    const p = this.held, k = this.hooks[i]; if (!p || !k || k.shape !== p.shape) { this.sfx('wrong'); return; }
    const was = this.row[i], other = was ? this.plates.get(was)! : null, from = p.hook;
    if (from === i) { this.back(); return; }
    if (from >= 0) this.row[from] = other ? other.id : null;
    if (other) { other.hook = from; if (from < 0) other.ledge = p.ledge; other.va += 2; }
    this.row[i] = p.id; p.hook = i; p.va += 3; this.held = null;
    this.spread(); this.sfx('hang', k.x / 7); this.changed(this.row);
  }
  /** From the rail down to the ledge. */
  down(): void { const p = this.held; if (!p || p.hook < 0) { this.back(); return; } this.row[p.hook] = null; p.hook = -1; p.ledge = 99; this.held = null; this.spread(); this.sfx('unhang', p.pos.x / 7); this.changed(this.row); }
  back(): void { if (!this.held) return; this.held = null; this.sfx('hang'); }

  // ───────────────────────── fingers and keys
  private px = 0; private py = 0; private drag = false;
  private listen(): void {
    this.lay();
    const c = this.ctx, el = c.app.canvas;
    const down = (e: PointerEvent): void => { this.px = e.clientX; this.py = e.clientY; this.drag = false; const h = this.held, on = h ? c.items.pick(e.clientX, e.clientY, c.cam, c.app.input.touch) : null; if (h && !(on && /^(plate|hook|cord|ledge)/.test(on.id))) this.ctx.after(0.15, () => { if (this.held === h && !this.drag && !c.app.input.down) { if (h.hook >= 0 && this.below(this.px, this.py)) this.down(); else this.back(); } }); }; // a click on anything that is no word and no hook: it goes back, instead of floating over the next thing she wants (once it hung before the frame in the door)
    const move = (e: PointerEvent): void => { if (this.held && c.app.input.down && Math.hypot(e.clientX - this.px, e.clientY - this.py) > 14) this.drag = true; };
    const up = (e: PointerEvent): void => {
      if (!this.drag || !this.held || !this.open) { this.drag = false; return; } this.drag = false;
      const i = this.near(e.clientX, e.clientY); if (i >= 0) this.put(i); else if (this.held.hook >= 0 && this.below(e.clientX, e.clientY)) this.down(); else this.back();
    };
    const key = (e: KeyboardEvent): void => { this.key(e); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); window.addEventListener('keydown', key, true);
    c.own({ dispose: () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); window.removeEventListener('keydown', key, true); } });
  }
  /** Hook under the pointer that takes what she holds. */
  private near(x: number, y: number): number { let best = -1, m = 1e9; this.hooks.forEach((h, i) => { if (!this.held || h.shape !== this.held.shape) return; const p = { x: 0, y: 0 }; if (!this.ctx.cam.project(h.pos.x, h.pos.y, h.pos.z, p)) return; const r = this.ctx.cam.pixelsPerMetre(h.pos.x, h.pos.y, h.pos.z) * (h.shape === 'tag' ? 0.75 : 1.05), k = Math.hypot(p.x - x, p.y - y); if (k < r && k < m) { m = k; best = i; } }); return best; }
  private below(x: number, y: number): boolean { const p = { x: 0, y: 0 }; void x; return this.ctx.cam.project(0, LEDGE_Y, Z, p) && y > p.y - 10; }
  /** Things to step through with the keyboard, left to right, top to bottom. */
  extra: Interactable[] = [];
  private stops(): Interactable[] { const l: Interactable[] = []; this.hooks.forEach((h, i) => { const id = this.row[i]; if (id) { const p = this.plates.get(id)!; if (p.item.active) l.push(p.item); } else if (h.item.active) l.push(h.item); }); for (const id of this.ledge) { const p = this.plates.get(id)!; if (p.item.active) l.push(p.item); } for (const e of this.extra) if (e.active) l.push(e); return l; }
  /** Where the keyboard is, for the ring of light. */
  focused: Interactable | null = null;
  private key(e: KeyboardEvent): void {
    if (!this.open || this.ctx.gone || this.ctx.app.input.locked) { this.focused = null; return; }
    const t = e.target as HTMLElement | null; if (t && t !== document.body && t !== this.ctx.app.canvas && t.tagName !== 'HTML') return;
    const tab = e.code === 'Tab', step = tab ? (e.shiftKey ? -1 : 1) : this.focused && (e.code === 'ArrowRight' || e.code === 'ArrowDown') ? 1 : this.focused && (e.code === 'ArrowLeft' || e.code === 'ArrowUp') ? -1 : 0;
    if (step) { const l = this.stops(); if (!l.length) return; let i = this.focused ? l.indexOf(this.focused) : -1; i = i < 0 ? (step > 0 ? 0 : l.length - 1) : (i + step + l.length) % l.length; this.focused = l[i]; this.focus = i; this.sfx('hover'); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (this.focused && (e.code === 'Enter' || e.code === 'Space')) { const f = this.focused; if (f.active) { void this.ctx.app.use(f); const l = this.stops(); if (!l.includes(f)) this.focused = l[Math.min(this.focus, l.length - 1)] ?? null; } e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.code === 'Escape' && (this.held || this.focused)) { this.back(); this.focused = null; e.stopImmediatePropagation(); }
  }

  // ───────────────────────── every frame
  private update(dt: number): void {
    const c = this.ctx, inp = c.app.input, f = 1 - Math.exp(-dt * 13); let any = false;
    for (const p of this.plates.values()) {
      const held = this.held === p; let tx = p.to.x, ty = p.to.y, tz = p.to.z;
      if (held) {
        ty += 0.16; tz += 0.35;
        if ((inp.over || this.drag) && !inp.touch || this.drag) { c.cam.ray(inp.x, inp.y, o, d); const t = (Z + 0.35 - o.z) / d.z, wx = o.x + d.x * t, wy = o.y + d.y * t, far = Math.hypot(wx - p.to.x, wy + 0.36 - p.to.y); if (far > 0.5 || this.drag) { tx = wx; ty = Math.max(-0.4, Math.min(8.4, wy + 0.36)); tx = Math.max(-8, Math.min(8, tx)); } }
      }
      const k = p.shown ? 1 : 0;
      if (p.k !== k) { p.k += (k - p.k) * f; if (Math.abs(p.k - k) < 0.01) p.k = k; p.moved = true; }
      const dx = tx - p.pos.x, dy = ty - p.pos.y, dz = tz - p.pos.z;
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 0.002) { p.pos.x += dx * f; p.pos.y += dy * f; p.pos.z += dz * f; p.va -= dx * f * 2.2; p.moved = true; }
      if (Math.abs(p.a) + Math.abs(p.va) > 0.002) { const h = Math.min(dt, 0.03); p.va += (-p.a * 90 - p.va * 5) * h; p.a = Math.max(-0.6, Math.min(0.6, p.a + p.va * h)); p.moved = true; } else p.a = p.va = 0;
      if (!p.moved) continue;
      p.moved = false; any = true; this.draw(p);
    }
    if (any) for (const s of this.sheets) s.place(ZERO, 0, 1);
    const w = this.cord; w.v += ((w.to - w.y) * 160 - w.v * 9) * Math.min(dt, 0.03); w.y += w.v * Math.min(dt, 0.03);
  }
  private draw(p: Plate): void {
    const j = p.j, k = p.k, s = Math.sin(p.a), co = Math.cos(p.a), h = H[p.shape].h, mid = (p as unknown as { mid: Vector3 }).mid, my = -0.06 - h / 2;
    j.x = p.pos.x; j.y = p.pos.y; j.z = p.pos.z; j.rz = p.a; j.sx = j.sy = k < 0.02 ? 0 : k;
    mid.set(p.pos.x - s * my, p.pos.y + co * my, p.pos.z + 0.05);
    q.setFromAxisAngle(AX, p.a); QQ[0] = q.x; QQ[1] = q.y; QQ[2] = q.z; QQ[3] = q.w;
    const n = p.glyphs.length, adv = p.size * 0.98, x0 = -((n - 1) * adv) / 2 + (p.shape === 'act' ? -0.10 : 0);
    for (let i = 0; i < n; i++) { const lx = (x0 + i * adv) * k, ly = (my - (p.shape === 'tag' ? 0.02 : 0)) * k; XYZ[0] = p.pos.x + lx * co - ly * s; XYZ[1] = p.pos.y + lx * s + ly * co; XYZ[2] = p.pos.z + 0.055; this.ink.place(p.glyphs[i], XYZ, QQ, p.size * Math.max(0.001, k)); this.ink.setOpacity(p.glyphs[i], k < 0.05 ? 0 : 1); }
  }
}
