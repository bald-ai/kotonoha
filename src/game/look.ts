/**
 * Looking stones: a flat stone with 人 carved in it. She steps on it, the camera glides to her eye, and from exactly here the world spells something.
 * A leaf in her hand grows as big as the picture and turns see-through, so that she can lay the sign over the world. A leaf dropped anywhere hangs on the
 * one tag in that view.
 *
 *   const a = g.look({
 *     id: 'A', at: [-10.5, 0, 6], shot: { eye: [-10.5, 1.45, 6], look: [-11, 14.9, -194], fov: 13 },
 *     spells: '山', fit: { at: [-10.9, 12, -150], size: 22 },      // where the sign lies over the picture
 *     tag: valley.tag('mountain'),
 *   });
 *
 * Any walking key, Esc, or a click at the edge of the picture leaves.
 */
import { Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import { damp } from '../core/ease';
import type { InteractDef } from '../core/interact';
import type { Shot } from '../core/camera';
import { bus } from '../core/events';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import { circle, type V3 } from '../kit/geo';
import type { About } from './diary';
import { game } from './game';
import type { Puzzle, Stage, Target, Where } from './stage';

export interface LookDef {
  id: string;
  /** Top of the stone, where her feet are. */
  at: V3;
  shot: Partial<Shot> & { look: V3 };
  /** The sign the world spells from here. Counts as a clue for it. */
  spells?: string;
  /** Where that sign lies in the world as seen from here: middle and height in metres. Leaves she holds are laid there. */
  fit?: { at: V3; size: number };
  /** The sign lies exactly on the thing and stays there, wherever the pointer is: whoever holds the leaf must have seen it once (I-1). Default: it hangs at the pointer until that is near. */
  still?: boolean;
  /** With empty hands the grey sign stays over the thing for as long as she stands here. Default: it fades after a moment. */
  stays?: boolean;
  /** Colour of the sign that lies over the view, 0..1. Default: ink. */
  tone?: readonly [number, number, number];
  /** The one tag in this view. */
  tag?: Target;
  /** The sign that hangs here now is the one the world spells from here: its shadow stays, and somebody in the picture says yes. Without this the shadow of a right one fades like that of a wrong one, and she takes it down again. */
  fits?: () => void;
  /** Colour channel of the stone. Default: none. */
  word?: string;
  /** false: you model the stone yourself. */
  drawn?: boolean;
  mossy?: boolean;
  when?: () => boolean;
  /** What she gets for a click while `when` says no (src/game/asleep.ts). */
  not?: InteractDef['not'];
  /** Called when she has arrived / when she leaves. */
  enter?: () => void | Promise<void>;
  leave?: () => void;
  /** Every frame while she stands here. nx, ny = pointer -1..1 (with shot.slide this is where her head is). */
  update?: (nx: number, ny: number, dt: number) => void;
  /** The walking keys belong to the view while this says true (she turns it herself). Default: they lead out. */
  keys?: (x: number, y: number, dt: number) => boolean;
  /** Seconds the camera takes. Default 1.2. */
  seconds?: number;
  /** For the fox: is finding this view a puzzle of its own? Default: yes, if it spells something. */
  thing?: string;
  /** For the puzzle ledger (docs/GATE.md §5). */
  about?: About;
}
const Q = new Quaternion(), v = new Vector3();

export class Look implements Puzzle {
  readonly pos: Vector3;
  private glyph: InkGlyphs | null = null;
  private n = -1;
  private shownSign = '';
  private op = 0;
  private want = 0;
  private ox = 0;
  private oy = 0;
  private before: Partial<Shot> | string = 'main';
  private over: (() => void) | null = null;
  constructor(readonly stage: Stage, readonly def: LookDef) {
    const c = stage.ctx, [x, y, z] = def.at;
    this.pos = new Vector3(x, y, z);
    if (def.drawn !== false) this.draw();
    c.interact({ id: `look:${def.id}`, at: [x, y + 0.15, z], r: 0.75, stand: [x, z], when: () => stage.looking !== this && (def.when?.() ?? true), ...(def.not !== undefined ? { not: def.not } : {}), use: () => { void this.enter(); } });
    if (def.fit) { this.glyph = ink.signs(c, 1, { big: true }); this.n = this.glyph.add('一', { position: def.fit.at, size: def.fit.size, opacity: 0, style: 'ink', ...(def.tone ? { color: [def.tone[0], def.tone[1], def.tone[2]] } : {}) }); }
  }
  get id(): string { return `look:${this.def.id}`; }
  get about(): About | undefined { return this.def.about; }
  get asks(): boolean { return !!this.def.spells; }
  get tag(): Target | undefined { return this.def.tag; }
  /** One can look from here now. */
  get ready(): boolean { return this.def.when?.() ?? true; }
  get seen(): boolean { return this.stage.is(`look.${this.def.id}`); }

  private draw(): void {
    const c = this.stage.ctx, g = c.geo(17), w = this.def.word ? c.ch(this.def.word) : 0, [x, y, z] = this.def.at;
    g.extrude(circle(0.62, 11, 0.54).map(([a, b], i) => [a * (1 + 0.06 * Math.sin(i * 2.3)), b * (1 + 0.07 * Math.cos(i * 1.9))] as const), 0.13, { color: this.def.mossy ? '#7d8a5a' : '#8b8a84', kind: 'stone', word: w, bevel: 0.03 }).move(x, y - 0.1, z);
    // two worn footprints
    for (const s of [-1, 1]) g.extrude(circle(0.075, 9, 0.15), 0.006, { color: '#6d6b66', kind: 'stone', word: w }).rotY(s * 0.14).move(x + s * 0.12, y + 0.031, z + 0.2);
    c.add(g);
    this.stage.sign({ id: `look.${this.def.id}`, text: '人', at: [x, y + 0.045, z - 0.13], size: 0.4, lean: Math.PI / 2, style: 'carved', color: [0.22, 0.22, 0.24], where: `look.${this.def.id}` });
  }

  async enter(): Promise<void> {
    const st = this.stage, c = st.ctx, a = c.app;
    if (st.looking === this) return;
    if (st.looking) await st.looking.leave(true);
    st.looking = this; a.rooted = true;
    game.ui.dismiss(); this.over = game.closeUp(() => { void this.leave(); });
    audio.sfx('step', { on: 'stone' });
    const name = Object.keys(c.cam.shots).find((k) => c.cam.shots[k] === c.cam.shot);
    this.before = name ?? { eye: undefined, slide: undefined, parallax: undefined, follow: undefined, ...c.cam.shot };
    const h = game.held(), hung = this.def.tag && !this.def.tag.over ? this.def.tag.text() : ''; if (h) this.lay(game.bag.glyph(h));
    await c.cam.play({ follow: 0, parallax: 0, ...this.def.shot }, this.def.seconds ?? 1.2);
    if (st.looking !== this) return;
    if (!h && hung && !game.held()) this.dwell(hung); else if (!h && !game.held() && this.def.tag && !this.def.tag.over && this.def.spells) this.like();
    if (this.def.spells) game.lex.see(this.def.spells, `${st.place}:look.${this.def.id}`);
    if (!this.seen) st.mark(`look.${this.def.id}`);
    await this.def.enter?.();
  }
  /** Back to the picture before. */
  async leave(quick = false): Promise<void> {
    const st = this.stage, c = st.ctx;
    if (st.looking !== this) return;
    st.looking = null; c.app.rooted = false; this.want = 0; this.fade(); this.over?.(); this.over = null;
    game.ui.dismiss();
    this.def.leave?.();
    if (!quick) await c.cam.play(this.before, 0.8);
  }
  private rests = 0;
  /** With empty hands: the sign lies over the thing in grey for a moment, as the thing itself writes it. That is the likeness she has to find among her leaves. */
  private like(): void { const me = ++this.rests; this.lay(this.def.spells!); this.want = 0.34; void this.stage.ctx.wait(2.6).then(() => { if (me === this.rests && this.stage.looking === this && !game.held()) { if (this.def.stays) this.want = 0.22; else this.lay(''); } }); }
  /** What hangs here, or has just been hung here, lies over the view for a moment: does it fit, and what is missing? '' = that is enough. */
  dwell(sign: string): void {
    const me = ++this.rests, one = [...sign].length === 1; this.lay(one ? sign : ''); if (!one) return;
    if (this.def.fits && sign === this.def.spells) { void this.stage.ctx.wait(1.3).then(() => { if (me === this.rests && this.stage.looking === this) this.def.fits!(); }); return; }
    void this.stage.ctx.wait(3.4).then(() => { if (me === this.rests && this.stage.looking === this && !game.held()) this.lay(''); });
  }
  /** Lay a sign over the world, '' = take it away. */
  lay(sign: string): void { if (!this.glyph) return; const t = this.def.tag; if (!sign && this.def.stays && this.stage.looking === this && this.def.spells && t && !t.over && !t.text()) { this.shownSign = this.def.spells; this.want = 0.22; this.glyph.setChar(this.n, [...this.shownSign][0]); return; } this.want = sign ? 0.5 : 0; if (sign && sign !== this.shownSign) { this.shownSign = sign; this.glyph.setChar(this.n, [...sign][0]); } }

  /** Every frame while she stands here. */
  update(dt: number): void {
    const c = this.stage.ctx, a = c.app, f = this.def.fit;
    if ((a.input.axis.x || a.input.axis.y) && !this.def.keys?.(a.input.axis.x, a.input.axis.y, dt)) { void this.leave(); return; }
    this.def.update?.(a.input.nx, a.input.ny, dt);
    if (!f || !this.glyph) return;
    // The leaf hangs at the pointer and slides home when it is nearly right.
    const right = this.shownSign === this.def.spells || !game.held(), near = this.def.still || !game.held() || Math.hypot(a.input.nx, a.input.ny) < 0.35;      // (one that hangs here lies where it belongs, whatever it is)
    this.ox = damp(this.ox, right && near ? 0 : a.input.nx * 0.18, 7, dt); this.oy = damp(this.oy, right && near ? 0 : -a.input.ny * 0.18, 7, dt);
    this.op = damp(this.op, this.want, 7, dt);
    v.copy(c.cam.right).multiplyScalar(this.ox * f.size).addScaledVector(c.cam.up, this.oy * f.size);
    c.cam.cam.getWorldQuaternion(Q);
    this.glyph.place(this.n, [f.at[0] + v.x, f.at[1] + v.y, f.at[2] + v.z], [Q.x, Q.y, Q.z, Q.w], f.size);
    this.glyph.setOpacity(this.n, this.op < 0.01 ? 0 : this.op);
  }
  /** Is this spot of the picture where the sign lies (with a hand's breadth around it)? Views without a sign: everywhere. */
  covers(x: number, y: number): boolean {
    const f = this.def.fit, cam = this.stage.ctx.cam, p = { x: 0, y: 0 }; if (!f || !cam.project(f.at[0], f.at[1], f.at[2], p)) return true;
    const r = f.size * 0.62 * cam.pixelsPerMetre(f.at[0], f.at[1], f.at[2]); return Math.abs(x - p.x) < r && Math.abs(y - p.y) < r;
  }
  /** Hide the overlay when she is not here. */
  fade(): void { if (this.op > 0) { this.op = 0; this.glyph?.setOpacity(this.n, 0); } }

  // ───────────────────────────────────────── for the fox: only while she hasn't found this view

  /** Not any more when she has solved its tag without looking. */
  open(): boolean { return !this.seen && !this.def.tag?.over && (this.def.when?.() ?? true); }
  look(): { at: Where; thing: string } { return { at: this.def.at, thing: this.def.thing ?? 'flat stone' }; }
  async show(): Promise<void> { const c = this.stage.ctx; await this.stage.fox.attend([this.def.at[0] + 0.7, this.def.at[1], this.def.at[2]]); const i = c.items.get(this.id); if (i) void c.app.use(i); }
}
void bus;
