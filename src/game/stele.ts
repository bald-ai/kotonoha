/**
 * Sentence stones in the world. What the stone says is true, so she changes what it says.
 *
 *   const st = g.steles({
 *     tray: [],
 *     stones: {
 *       M: { line: ['yama', 'wa', { how: 'hikui' }], at: [8.4, 2, -2], size: 0.42, says: (w, live) => mountain.be(w[2], live) },
 *       C: { line: ['kawa', 'wa', { how: 'ookii' }], at: [[-10, 1, 4.6], [-8, 1, 4.6]], says: (w, live) => river.be(w[2], live) },   // twin stones
 *     },
 *   });
 *   st.gain('takai');     // she found a tile
 *   st.reset();           // the wind bell
 *
 * Words are ids of src/lang/steles.ts. When she stands within `r` of a stone its sentence unrolls along the lower edge of the screen with her loose
 * tiles; walking away rolls it up. `says` runs 0.35 s after every change, also when a recess is empty (null: the thing goes back to what it is by
 * itself), and once with live = false when the place opens. Every change can be undone where she stands, so there is no dead end.
 */
import { audio } from '../audio/index.ts';
import { store } from '../core/store';
import type { V3 } from '../kit/geo';
import { hasEntry } from './dict';
import { game } from './game';
import type { Strip, StripPart } from './ports';
import { safely } from './safely';
import type { Stage } from './stage';
import { Board, newStones, shapeOf, textOf, type StoneSave, type Word } from './stones';
import type { WrittenSign } from './signs';

export interface StoneDef {
  line: readonly Word[];
  /** Middle of the first sign, cut from top to bottom. Two places = twin stones that say the same. */
  at: V3 | readonly V3[];
  size?: number;
  yaw?: number;
  style?: 'carved' | 'paint';
  color?: string;
  /** How close she must be to read it. Default 2.2. */
  r?: number;
  when?: () => boolean;
  says: (words: readonly (string | null)[], live: boolean) => void | Promise<void>;
  /** 'the tall stone', for the fox. */
  thing?: string;
}
export interface StelesDef {
  id?: string;
  /** Tiles she holds at the start. */
  tray?: readonly string[];
  stones: Readonly<Record<string, StoneDef>>;
  /** After any change. For flags, goals, the fox. */
  changed?: (s: Steles) => void;
}
interface Face { id: string; def: StoneDef; at: V3; signs: (WrittenSign | null)[] }
const all = () => store.section('stones', () => ({}) as Record<string, StoneSave>);

export class Steles {
  readonly board: Board;
  private readonly faces: Face[] = [];
  private near: Face | null = null;
  private asking = -1;
  private readonly timers = new Map<string, () => void>();
  constructor(readonly stage: Stage, readonly def: StelesDef) {
    const c = stage.ctx, key = `${c.id}/${def.id ?? 'stones'}`, a = all();
    a[key] ??= newStones();
    this.board = new Board(Object.fromEntries(Object.entries(def.stones).map(([k, s]) => [k, s.line])), def.tray ?? [], a[key], () => store.touch());
    for (const id in def.stones) {
      const d = def.stones[id], places = (typeof d.at[0] === 'number' ? [d.at] : d.at) as readonly V3[], size = d.size ?? 0.42;
      places.forEach((at, n) => {
        // From afar the whole stone is one thing to walk to. Close by each of its words can be pointed at.
        let face: Face | null = null;
        const here = () => face !== null && this.near === face, there = () => this.near !== face && (d.when?.() ?? true);
        let y = 0;
        const signs = d.line.map((w, i) => {
          const texts = typeof w === 'string' ? [textOf(w)] : 'plate' in w ? w.plate.map(textOf) : this.candidates(w), len = Math.max(...texts.map((t) => [...t].length)), at2: V3 = [at[0], at[1] - (y + (len - 1) / 2) * size, at[2]];
          y += len + 0.25;
          return stage.sign({ id: `stone.${id}.${n}.${i}`, text: '一'.repeat(len), at: at2, size: size * 0.94, yaw: d.yaw, vertical: true, style: d.style ?? 'carved', ...(d.color ? { color: d.color } : {}), where: `stone.${id}`, notice: 0, when: here });
        });
        face = { id, def: d, at, signs };
        this.faces.push(face);
        c.interact({ id: `stone:${id}${n ? n + 1 : ''}`, at: [at[0], at[1] - size * 2, at[2]], r: 0.9, near: (d.r ?? 2.2) * 0.7, when: there, use: () => { /* walking there is all it takes */ } });
      });
      this.carve(id);
    }
    c.onUpdate(() => this.watch());
    void c.opened.then(() => { for (const id in def.stones) void def.stones[id].says(this.board.words(id), false); });
  }
  /** Every text that may ever stand in a recess: the longest one sets its height. */
  private candidates(w: Word): string[] { const s = (['thing', 'how', 'where', 'little', 'does'] as const).find((x) => typeof w !== 'string' && x in w)!, out = [s === 'how' ? '大きい' : s === 'where' ? '上' : '山'], tiles = [...(this.def.tray ?? []), ...Object.values(this.def.stones).flatMap((d) => d.line.flatMap((x) => (typeof x === 'string' || 'plate' in x ? [] : Object.values(x).filter((t): t is string => !!t))))]; for (const t of tiles) if (shapeOf(t) === s) out.push(textOf(t)); return out; }
  /** The stone itself shows the same words. */
  private carve(id: string): void { const w = this.board.words(id); for (const f of this.faces) if (f.id === id) f.signs.forEach((s, i) => { const x = w[i], id2 = x && lexId(x); s?.set(x ? textOf(x) : '', id2 ? [id2] : undefined); }); }

  words(id: string): readonly (string | null)[] { return this.board.words(id); }
  gain(tile: string): void { if (this.board.gain(tile)) { audio.cue('found'); this.stage.progress(); this.show(); } }
  reset(): void { this.board.reset(); audio.sfx('rin'); for (const id in this.def.stones) this.speak(id, 0.1); this.show(); }

  private watch(): void {
    const p = this.stage.ctx.player.pos; let best: Face | null = null, d0 = 1e9;
    for (const f of this.faces) { if (f.def.when && !f.def.when()) continue; const d = Math.hypot(f.at[0] - p.x, f.at[2] - p.z), r = (f.def.r ?? 2.2) + (f === this.near ? 0.4 : 0); if (d < r && d < d0) { d0 = d; best = f; } }
    if (best?.id === this.near?.id) return;
    this.near = best; this.asking = -1;
    if (best) game.lex.see(this.board.words(best.id).map((w) => (w ? textOf(w) : '')).join(' '), `${this.stage.place}:stone.${best.id}`, { words: this.ids(best.id) });
    this.show();
  }
  private ids(id: string): string[] { return this.board.words(id).filter((w): w is string => !!w).map(lexId).filter((x): x is string => !!x); }
  private show(): void {
    const f = this.near; if (!f) { game.ui.strip(null); return; }
    const w = this.board.words(f.id), look = (t: string) => { const v = t ? game.lookup(t) : null; return !v ? undefined : t === 'は' && v.sound ? { ...v, sound: 'wa' } : v; }; // in a sentence は is heard as "wa"
    const parts: StripPart[] = f.def.line.map((x, i) => { const text = w[i] ? textOf(w[i]!) : '', kind = typeof x === 'string' ? 'cut' : 'plate' in x ? 'plate' : 'slot', shape = this.board.shape(f.id, i) ?? undefined, sign = look(text); return { text, kind, ...(shape ? { shape } : {}), ...(sign ? { sign } : {}) }; });
    const strip: Strip = { id: f.id, parts, tray: this.board.tray.map((t) => ({ id: t, kind: 'tile' as const, glyph: textOf(t), script: 'kanji' as const, shape: shapeOf(t), here: this.asking >= 0 && this.board.shape(f.id, this.asking) === shapeOf(t) })), slot: (n) => this.slot(f.id, n), tile: (t, n) => this.tile(f.id, t, n) };
    game.ui.strip(strip);
  }
  private slot(id: string, n: number): void { const r = this.board.slot(id, n); if (r === 'ask') { this.asking = this.asking === n ? -1 : n; this.show(); return; } if (r) this.done(id); else audio.sfx('leaf'); }
  private tile(id: string, t: string, n?: number): void { if (this.board.put(t, id, n ?? (this.asking >= 0 ? this.asking : undefined))) this.done(id); else audio.sfx('leaf'); }
  private done(id: string): void {
    this.asking = -1; audio.sfx('stamp'); this.carve(id); this.show();
    const w = this.ids(id); game.lex.see(this.board.words(id).map((x) => (x ? textOf(x) : '')).join(' '), `${this.stage.place}:stone.${id}`, { words: w });
    this.stage.progress(); this.speak(id, 0.35); this.def.changed?.(this);
  }
  /** The world starts to move. A newer change replaces one that has not started yet. */
  private speak(id: string, after: number): void { const old = this.timers.get(id); if (old) { old(); this.moving--; } this.moving++; this.timers.set(id, this.stage.ctx.after(after, () => { this.timers.delete(id); void safely(`stone ${id}`, () => this.def.stones[id].says(this.board.words(id), true)).then(() => { this.moving--; }); })); }
  /** How many stones are being obeyed right now. */
  private moving = 0;
  /** For your own g.hint(): where the stone is. */
  where(id: string): V3 { const f = this.faces.find((x) => x.id === id); if (!f) throw new Error(`steles: no stone "${id}"`); return f.at; }
  report(): unknown { return { near: this.near?.id ?? null, busy: this.moving > 0, tray: [...this.board.tray], says: Object.fromEntries(Object.keys(this.def.stones).map((k) => [k, this.board.words(k)])) }; }
}
const LEX: Readonly<Record<string, string>> = { yama: 'yama', kawa: 'kawa', hi: 'hi.sun', hana: 'hana.flower', kami: 'kami.paper', ame: 'ame.rain', hashi: 'hashi.bridge', wa: 'p.wa', ga: 'p.ga', no: 'p.no', ni: 'p.ni', o: 'p.o', mo: 'p.mo', to: 'p.to' };
/** Stele word → page in the book. */
const lexId = (w: string): string | null => { const id = LEX[w] ?? w; return hasEntry(id) ? id : null; };
