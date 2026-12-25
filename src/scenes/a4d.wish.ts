/**
 * IV-D, the toy: over somebody at the table hangs a piece of paper with two small pictures, what and how: that is what he would like to hear. The till can write it:
 * he is on the third wheel. Every wish that comes true stays, so the breakfast gets louder by one voice each time, and after the last one it is a whole orchestra.
 * Nobody has to: the way on is open all the time, and whoever makes her own music just lets them wish.
 */
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { SceneCtx } from '../core/scene';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink/atlas';
import { Geo, type V2 } from '../kit/geo';
import type { Tail } from '../lang/till';
import { P_INK as INK, icon, tailIcon, type Icon } from './a4d.icons';
import { TALL } from './a4d.air';
import type { VerbId } from './a4d.band';
import type { Guests } from './a4d.guests';
import { C, SHOTS } from './a4d.plan';
import type { RawShaderMaterial } from 'three';

export interface Wish { readonly who: string; readonly verb: VerbId; readonly tail: Tail; /** who thinks of it, when it is not himself */ readonly by?: string }
/** In this order: first the beat, then what moves, then the soft ones; then the tails, one after another. */
/* prettier-ignore */
export const WISHES: readonly Wish[] = [
  { who: 'guard', verb: 'tataki', tail: 'ます' }, { who: 'child', verb: 'odori', tail: 'ます' }, { who: 'moka', verb: 'nomi', tail: 'ます' }, { who: 'cat', verb: 'yasumi', tail: 'ます' }, { who: 'gama', verb: 'warai', tail: 'ます' },
  { who: 'kachi', verb: 'tabe', tail: 'ました' }, { who: 'chika', verb: 'ii', tail: 'ません' }, { who: 'day', verb: 'mi', tail: 'ます' }, { who: 'night', verb: 'nomi', tail: 'ません' }, { who: 'kettle', verb: 'ake', tail: 'ました' },
  { who: 'all', verb: 'utai', tail: 'ましょう', by: 'karel' }, // he is the only one who can see them all
];
/** Which picture stands for a verb of the toy. */
const PIC: Readonly<Record<VerbId, Icon>> = { nomi: 'nomi', tabe: 'tabe', warai: 'warai', utai: 'utai', odori: 'odori', kiki: 'kiki', mi: 'mi', tataki: 'tataki', yasumi: 'yasumi', ake: 'ake', otoshi: 'otoshi', ii: 'ii' };
const W = 1.10, H = 0.60, put = new Float32Array(8);

export class Wishes {
  /** So many have come true. */ done = 0; /** The table is hers now, and somebody may wish for something. */ on = false;
  now: Wish | null = null; private rest = 9; private up = 0; private v = 0; private sway = 0; private wob = 0; private s = 1; private readonly at: [number, number, number] = [0, 0, 0];
  readonly plate: Mesh; private readonly signs: InkGlyphs;
  /** Somebody has a wish. */ raised: (w: Wish) => void = () => { /* nobody looks */ };
  constructor(readonly ctx: SceneCtx, readonly guests: Guests, readonly kettle: { readonly pos: { x: number; y: number; z: number } }, paper: RawShaderMaterial, pick: (who: string) => void) {
    // a piece of paper with round corners, and a small tail that says who
    const g = new Geo(70), r = 0.16, pts: V2[] = []; for (const [cx, cy, a] of [[W / 2 - r, H / 2 - r, 0], [r - W / 2, H / 2 - r, 90], [r - W / 2, r - H / 2, 180], [W / 2 - r, r - H / 2, 270]] as const) { if (a === 270) pts.push([-0.13, -H / 2], [0.03, -H / 2 - 0.22], [0.06, -H / 2]); for (let i = 0; i <= 5; i++) { const b = ((a + i * 18) * Math.PI) / 180; pts.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); } }
    g.paint({ kind: 'paper', color: '#fbf4e2', word: C.table, line: 'bold' }); g.plate(pts, 0.03, {});
    this.plate = ctx.prop(g, { shadow: false, material: paper }); this.plate.visible = false; this.signs = ink.signs(ctx, 2); for (let i = 0; i < 2; i++) this.signs.add('ー', { position: [0, -90, 0], size: 0.01, style: 'ink', color: i ? INK.red : INK.black, opacity: 0 });
    ctx.interact({ id: 'wish', not: false, at: { position: this.plate.position }, lift: 0, r: 0.5, remote: true, quiet: true, priority: 0.2, when: () => this.on && !!this.now && this.up > 0.5, use: () => { const w = this.now; if (!w) return; this.wob = 1; audio.sfx('page', { gain: 0.4 }); pick(w.who); } });
  }
  get left(): boolean { return this.done < WISHES.length; }
  /** Which one is next, for the fox. */ get next(): Wish | null { return this.now; }
  /** She has cranked a sentence. true = that was it. */
  heard(who: string, verb: VerbId, tail: Tail): boolean {
    const w = this.now ?? WISHES[this.done]; if (!w || !this.on) return false; // (nobody has to wait until it is written on paper)
    if (w.verb !== verb || w.tail !== tail || (w.who !== who && tail !== 'ましょう')) { if (w.who === who) this.wob = 1; return false; }
    this.now = null; this.done++; this.v = 3.2; this.rest = 5.5; return true;
  }
  /** The game has been opened again: the paper hangs there at once. */ soon(): void { this.rest = 0.8; }
  private raise(): void {
    const w = WISHES[this.done]; if (!w) return; const by = w.by ?? w.who, s = this.guests.list.find((x) => x.id === by), a = this.at; this.now = w; this.s = by === 'karel' ? 1.45 : 0.88;
    if (s) { a[0] = s.at[0] - 0.05; a[1] = s.at[1] + (TALL[by] ?? 1.2) + 0.52; a[2] = s.at[2]; if (by === 'karel') { a[1] += 0.9; a[2] += 0.6; } } else { a[0] = this.kettle.pos.x - 0.05; a[1] = this.kettle.pos.y + 1.55; a[2] = this.kettle.pos.z; }
    if (by !== 'karel') { const E = SHOTS.wall.eye!, z = Math.max(1.1, a[2] + 0.1), k = (E[2] - z) / (E[2] - a[2]); a[0] = E[0] + (a[0] - E[0]) * k; a[1] = E[1] + (a[1] - E[1]) * k; a[2] = z; } // in front of the parasol, and for the eye still over his head
    this.signs.setChar(0, icon(PIC[w.verb])); this.signs.setChar(1, tailIcon(w.tail)); this.wob = 0.6; audio.sfx('page', { gain: 0.5, pan: Math.max(-0.7, Math.min(0.7, a[0] / 6)) }); this.raised(w);
  }
  /** On every beat of the band it nods a little. */ beat(): void { if (this.up > 0.5) this.wob = Math.max(this.wob, 0.22); }
  update(dt: number): void {
    if (dt <= 0) return; if (this.on && !this.now && this.left && (this.rest -= dt) <= 0 && this.up < 0.02) this.raise();
    const want = this.on && this.now ? 1 : 0; if (want === 0 && this.up <= 0.004) { if (this.plate.visible) { this.plate.visible = false; this.up = this.v = 0; this.signs.setOpacity(0, 0); this.signs.setOpacity(1, 0); } return; }
    if (!this.plate.visible) { this.plate.visible = true; this.signs.setOpacity(0, 1); this.signs.setOpacity(1, 1); } this.v += ((want - this.up) * 120 - this.v * 13) * dt; this.up = Math.max(0, this.up + this.v * dt); this.wob = Math.max(0, this.wob - dt * 1.1); this.sway += dt * 13;
    const k = this.up * this.s, a = 0.035 + Math.sin(this.sway) * 0.16 * this.wob * this.wob, x = this.at[0], y = this.at[1] - (1 - Math.min(1, this.up)) * 0.8, z = this.at[2], P = this.plate; P.position.set(x, y, z); P.rotation.z = a; P.scale.setScalar(Math.max(0.02, k));
    put[2] = z + 0.022 * k; put[3] = 0.44 * k; put[4] = put[5] = 0; put[6] = Math.sin(a / 2); put[7] = Math.cos(a / 2); for (let i = 0; i < 2; i++) { const d = (i ? 0.25 : -0.26) * k; put[0] = x + Math.cos(a) * d; put[1] = y + Math.sin(a) * d - 0.01; this.signs.put(i, put); }
  }
}
