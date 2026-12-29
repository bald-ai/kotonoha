/**
 * III-3, the story up to the heart: silence, a first bark, free play with four sounds and three sockets, the locks (heap, light, lift), three drawers, and a
 * heart that beats once. What comes after the second beat: a3s3.mend.ts. docs/acts/act3.md §5.4 to §5.6.
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier, LanternOne } from '../chars';
import type { Karel, Socket, Sound as Four } from '../chars/karel';
import type { Not } from '../core/interact';
import type { NavPiece } from '../core/nav';
import type { SceneCtx } from '../core/scene';
import type { Shot } from '../core/camera';
import { fx } from '../fx';
import { game, type Stage, type Voice } from '../game';
import type { Lights } from '../game/lamps';
import type { WrittenSign } from '../game/signs';
import type { Target } from '../game/stage';
import { Geo, type V2, type V3 } from '../kit/geo';
import { ease } from '../core/ease';
import { G as FG, type Frost } from './a3s3.frost';
import { Guide, Lamp } from './a3s3.guide';
import type { Machine } from './a3s3.machine';
import { C, P, SHED, shots } from './a3s3.plan';
import { GALLERY, type Shed } from './a3s3.shed';
import type { Props } from './a3s3.props';
import type { Sounds, Where, Word } from './a3s3.sounds';
import type { Sources } from './a3s3.sources';
import { GL, land, onPlan, PLAN_MARKS } from './a3s3.yard';

export interface Parts { ctx: SceneCtx; g: Stage; L: Lights; F: Frost; shed: Shed; m: Machine; so: Sounds; src: Sources; k: Karel; chika: LanternOne; taro: LanternOne; pr: Props }
export const HALF: Record<Socket, string> = { 手: 'hand', 目: 'eye', 口: 'mouth' };
const SRC: Record<Four, 'taro' | 'barrel' | 'wheel' | 'ice'> = { ワン: 'taro', ゴロ: 'barrel', グル: 'wheel', キラ: 'ice' }, SOCK: readonly Socket[] = ['手', '目', '口'];
const v = new Vector3();
export type Need = 'bark' | 'heap' | 'handle' | 'peg' | 'light' | 'turn' | 'drawer' | 'hollow' | 'beat' | 'mend';

export class Play {
  /** A show is running: nothing can be used. */ busy = false;
  /** How high the silence hangs over its place, and where it wants to be. */ private lift = 0; private liftV = 0; sunk = 0;
  /** She carries the heart in both arms. */ heart = false; /** Chika goes ahead. */ readonly guide: Guide; private readonly mouthLight: Lamp; /** The heart in the shed throws its red through the cracks, on the boards and on the snow. */ private readonly emberLight: Lamp;
  /** On the gallery. */ up = false; private liftK = 0; private noteWatch = 0;
  private floorLow!: NavPiece; private floorTop!: NavPiece; private gallery!: NavPiece; private way!: NavPiece; private heapBlock!: NavPiece;
  private readonly labels: { k: 'note' | 'coat' | 'heart'; x: number; z: number; i: number[] }[] = []; private marks: WrittenSign[] = [];
  /** Seconds since the heart is in and nothing answers. */ private still = -1; own = false; private barkT = -1; private view = '';
  readonly chika: Voice; readonly karel: Voice; readonly mouth = new Vector3();
  /** The second beat. */ onBeat: () => Promise<void> = async () => { /* a3s3.mend.ts */ };
  constructor(readonly p: Parts) {
    this.chika = p.g.speaker({ id: 'chika', name: 'Chika', folk: 'lantern', at: { pos: p.chika.pos, lift: p.chika.top + 0.2 }, pitch: 4 }); this.karel = p.g.speaker({ id: 'karel', name: 'the robot', folk: 'robot', at: { pos: this.mouth, lift: 0.2 }, pitch: -14 });
    this.emberLight = new Lamp(p.ctx.light([0, -50, 0], { r: 3.6, color: '#ff4633', word: C.litMouth })); this.guide = new Guide(p, this); this.mouthLight = new Lamp(p.ctx.light([0, -50, 0], { r: 2.1, color: '#ff9a4a', word: C.litMouth })); p.ctx.reveal.set(C.litMouth, 1);
    p.ctx.app.report('robot', () => (p.ctx.gone ? null : { busy: this.busy, need: this.need, held: p.so.held ? p.so.held.s + (p.so.held.two ? '2' : '1') : null, sockets: SOCK.map((s) => p.so.plug[s]?.s ?? '-').join(' '), up: this.up, heart: this.heart, own: this.own, kept: this.kept !== null, sure: this.sure, gap: this.bubble?.visible ?? false, lit: p.shed.lit }));
  }
  get her(): Courier { return this.p.ctx.player as Courier; }
  is(k: string): boolean { return this.p.g.is(k); }
  mark(k: string, on: boolean | string = true): void { this.p.g.mark(k, on); }
  /** What has to happen next. */
  get need(): Need {
    const { so } = this.p; if (!this.is('bark')) return 'bark'; if (this.is('hollow')) return this.is('beats') ? 'mend' : 'beat'; if (this.is('box')) return 'hollow';
    if (!this.is('heap')) return 'heap'; if (!this.is('handle')) return 'handle'; if (!this.is('peg')) return 'peg'; if (so.plug.目?.s !== 'キラ') return 'light'; if (so.plug.手?.s !== 'グル') return 'turn'; return 'drawer';
  }
  private get free(): boolean { return !this.busy && !this.is('beats'); }

  // ───────────────────────────────────────── her hands stay free (stage 6, G8)

  /** A film that lets go of her early: what comes after `open()` goes on while she already walks and clicks. Resolves when her hands are free. */
  film(fn: (open: () => void) => Promise<void>): Promise<void> {
    let open!: () => void; const hands = new Promise<void>((r) => { open = r; }); void fn(open).catch((e: unknown) => { if (!this.p.ctx.gone) console.error('a3s3', e); }).then(open); return this.p.ctx.cutscene(() => hands);
  }
  /** The picture stays where something is going on, for so many seconds at most. As soon as she sets out it is hers again; if something else has sent it away it is left alone. Whoever is on her way already keeps her own picture. */
  async stay(seconds: number, shot?: string | Partial<Shot>, s = 1.5): Promise<void> {
    const { ctx } = this.p, h = this.her.pos, x = h.x, z = h.z, t0 = ctx.time, { axis } = ctx.app.input; if (shot !== undefined) { if (this.her.walking || axis.x || axis.y) return; void ctx.cam.play(shot, s); } const mine = ctx.cam.shot;
    await ctx.until(() => { ctx.app.lens.wide(0.3); return ctx.gone || ctx.cam.shot !== mine || ctx.time - t0 > seconds || Math.hypot(h.x - x, h.z - z) > 0.45; }); if (!ctx.gone && ctx.cam.shot === mine && !ctx.app.input.holds('cutscene')) this.look(1.5);
  }

  // ───────────────────────────────────────── what can be touched

  build(): void {
    const { ctx, g, so, m, src, taro, pr } = this.p, nav = ctx.nav, I = ctx.interact.bind(ctx); g.full = () => so.held !== null || this.heart;
    // the four sources
    I({ id: 'taro', at: taro, lift: 0.36, r: 0.6, when: () => this.free && !this.heart && !this.up, near: 1.0, use: () => this.source('ワン') });
    for (const [id, s] of [['barrel', 'ゴロ'], ['wheel', 'グル'], ['ice', 'キラ']] as const) I({ id, at: src.at[id].mid, r: id === 'wheel' ? 0.9 : 0.75, stand: src.at[id].stand, when: () => this.free && !this.up && this.is('bark'), use: () => this.source(s) }); // (they sleep until the dog has been heard: one thing at a time)
    // a sound for somebody who has not asked for one: they do what it says, and give it back
    for (const [id, at, lift, r] of [['chika', this.p.chika, 0.75, 0.5], ['snow', pr.snow, 1.3, 0.8], ['tea', { pos: new Vector3(P.sled[0] + 0.1, 0.5, P.sled[2]) }, 0.1, 0.6]] as const) I({ id: `for:${id}`, at: at as never, lift, r, near: id === 'chika' ? 1.1 : 1.9, quiet: true, priority: 0.12, when: () => this.free && !this.heart && !this.up && !!so.held && so.held.s !== 'ドキ' && (id !== 'snow' || pr.snow.visible), use: () => this.nonsense(id) });
    I({ id: 'hi:chika', at: this.p.chika as never, lift: 0.75, r: 0.5, remote: true, quiet: true, priority: -0.2, when: () => this.free && !so.held && !this.heart && !this.up, use: async () => { this.her.lookAt(this.p.chika); this.shows(); await ctx.wait(0.3); this.her.lookAt(null); } }); // (from wherever she stands, and every time: who is asked answers)
    // the board
    for (const s of SOCK) I({ id: `sock:${s}`, at: { pos: m.at[s] }, lift: 0, r: 0.34, stand: [P.step[0], P.step[2]], sign: s, when: () => this.free && !this.heart && !this.up && so.held?.s !== 'ドキ' && (this.is('bark') || so.plug[s] !== null || (s === '口' && so.held !== null)) && (so.held !== null || so.plug[s] !== null || !this.is('hollow')), use: () => this.socket(s) }); // (her own heartbeat fits one place only)
    // Whoever carries a sound to the big mouth means the mouth, and need not find the small hole that belongs to it.
    for (const [s, at, r] of [['口', m.at.mouth, 0.85], ['目', m.at.eye, 0.8], ['手', m.at.hand, 0.8]] as const) I({ id: `part:${s}`, at: { pos: at }, lift: 0, r, stand: [P.step[0], P.step[2]], quiet: true, priority: -0.1, when: () => this.free && !this.heart && !this.up && so.held !== null && so.held.s !== 'ドキ' && (this.is('bark') || s === '口'), use: () => this.socket(s) });
    I({ id: 'hollow', at: { pos: m.at.心 }, lift: 0, r: 0.48, stand: [P.step[0], P.step[2]], sign: '心', when: () => this.free && !this.up && (this.heart || this.is('hollow')), not: () => (this.up && this.heart ? 'not.3-3.down' : undefined), use: () => this.chest() });
    I({ id: 'foot', at: { pos: m.at.foot }, lift: 0, r: 0.45, stand: [P.step[0] - 0.9, P.step[2] + 0.2], sign: '足', quiet: true, priority: -0.1, when: () => this.free && !this.up && this.is('bark') && !this.is('hollow'), use: () => this.knee() });
    // anywhere else on it: she walks to its front, not to the ground behind it, and knocks
    I({ id: 'body', at: [P.robot[0], 3.6, P.robot[2] + 1.4], r: 2.3, stand: [P.step[0], P.step[2]], quiet: true, priority: -0.4, when: () => !this.busy && !this.up && !this.is('name') && (this.is('bark') || so.held !== null), use: async () => { if (!this.is('bark')) { await this.knock('口'); return; } /* (with the bark in her arms: something in that mouth gives a jerk) */ void this.her.play('knock'); await ctx.wait(0.35); audio.sfx('tok', { pitch: -12, gain: 0.8 }); audio.sfx('clank', { pitch: -9, gain: 0.25 }); await ctx.wait(0.5); } });
    // until the first bark it sleeps, and all of it answers in its sleep, at once, from wherever she clicks
    for (const [id, at, r] of [['head', { pos: m.at.eye }, 1.75], ['body', [P.robot[0], 3.7, P.robot[2] + 1.4], 2.45], ['legs', [P.robot[0] - 0.1, 1.55, P.robot[2] + 2.3], 1.35]] as const) I({ id: `nap:${id}`, at: at as never, lift: 0, r, remote: true, quiet: true, priority: -0.5, when: () => this.free && !this.is('bark') && !so.held && !this.up, use: () => { this.doze(); } });
    for (const s of SOCK) I({ id: `nap:${s}`, at: { pos: m.at[s] }, lift: 0, r: 0.36, remote: true, quiet: true, priority: -0.2, when: () => this.free && !this.is('bark') && !so.held && !this.up, use: () => { this.gap(s); this.doze(1); } });
    { // what a hole is for: an empty speech bubble in the robot's own colours hangs at it. Here a word is missing
      const q = new Geo(301), W = 1.12, H = 0.47, body = (w: number, h: number, y: number, tail: number): V2[] => { const l: V2[] = [], r = Math.min(w, h) * 0.62; for (const [cx, cy, a0] of [[w - r, y + h - r, 0], [-w + r, y + h - r, 1], [-w + r, y - h + r, 2], [w - r, y - h + r, 3]] as const) { for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2; l.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } if (tail && a0 === 0) l.push([0.17, y + h], [0, y + h + tail], [-0.15, y + h]); } return l; };
      q.plate(body(W, H, -H - 0.44, 0.42), 0.05, { word: 63, kind: 'paper', color: '#dcfbf4', line: 'bold' }); q.plate(body(W - 0.14, H - 0.14, -H - 0.44, 0), 0.03, { word: 63, kind: 'cloth', color: '#2f6660', line: 'thin' }).move(0, 0, 0.05); this.bubble = ctx.prop(q, { shadow: false }); this.bubble.visible = false;
    }
    // the heap, the crank, the lift, the drawers
    I({ id: 'heap', at: [P.heap[0] - 2.6, 0.9, P.heap[2] + 0.7], r: 0.9, stand: [P.heap[0] - 3.6, P.heap[2] + 2.1], quiet: true, when: () => this.free && !this.is('heap'), use: async () => { void this.her.play('reach'); await ctx.wait(0.5); audio.sfx('snowfall', { gain: 0.5 }); fx.puff([P.heap[0] - 2.5, 1.2, P.heap[2] + 1.3]); await ctx.wait(0.4); void this.her.play('shake'); } });
    I({ id: 'handle', at: { pos: pr.handleAt }, lift: 0, r: 0.45, near: 0.7, when: () => this.free && this.is('dug') && !this.is('handle'), use: () => this.takeHandle() });
    I({ id: 'crank', at: P.crank, r: 0.5, stand: [P.crank[0] - 0.75, P.crank[2] + 0.95], when: () => this.free && this.is('handle') && !this.is('peg'), use: () => this.putHandle() });
    I({ id: 'crank:stiff', at: P.crank, r: 0.55, stand: [P.crank[0] - 0.75, P.crank[2] + 0.95], quiet: true, when: () => this.free && this.is('peg') && !this.up && so.plug.手?.s !== 'グル', use: () => this.stiff() });
    const high = (): Not => (this.up ? { say: 'not.3-3.dark', why: 'dark' } : { say: 'not.3-3.drawers', why: 'later' }); I({ id: 'drawer:dark', not: false, at: [P.drawers.heart, P.drawers.y - 0.1, P.drawers.z + 0.1], r: 0.9, stand: [P.drawers.heart, GALLERY.z1 - 0.5], quiet: true, when: () => this.free && this.up && !this.is('box') && this.p.shed.light(P.drawers.heart, P.drawers.y, P.drawers.z) <= 0.4, use: async () => { this.busy = true; void this.her.play('reach'); await ctx.wait(0.5); audio.sfx('tok', { pitch: -5 }); audio.sfx('tok', { pitch: -3, delay: 0.3 }); await ctx.wait(0.7); void this.her.play('shake'); this.busy = false; g.once('dark', () => { void g.tell('s33.dark'); }); } });
    I({ id: 'lift', at: { position: this.p.shed.lift.position }, lift: 0.35, r: 0.95, when: () => this.free && this.is('heap') && !this.riding, stand: [P.lift[0], P.lift[2] + 0.15], use: () => this.ride() });
    for (const k of ['note', 'coat', 'heart'] as const) { const x = P.drawers[k]; I({ id: `drawer:${k}`, at: [x, P.drawers.y - 0.1, P.drawers.z + 0.1], r: 0.62, stand: [x, GALLERY.z1 - 0.5], sign: LABEL[k], when: () => this.free && this.up && !(k === 'note' && this.book) && this.p.shed.light(x, P.drawers.y, P.drawers.z) > 0.4 && !(k === 'heart' && this.is('box')), not: () => (k === 'heart' && this.is('box') && this.up ? 'not.3-3.empty' : high()), use: () => this.drawer(k) }); g.sign({ id: `drawer.${k}`, text: LABEL[k], at: [x, P.drawers.y + 0.07, P.drawers.z + 0.5], size: 0.36, advance: 1.0, drawn: false, touch: false }); this.labels.push({ k, x, z: 99, i: [...LABEL[k]].map((c) => m.marks.add(c, { position: [x, -60, 0], size: 0.38, style: 'paint', color: [0.07, 0.06, 0.10], wet: 0, opacity: 0 })) }); }
    // her own heart
    I({ id: 'me', at: { pos: this.meAt }, lift: 0, r: 0.5, remote: true, priority: 0.4, when: () => this.free && this.own && so.held?.s !== 'ドキ', use: () => this.ownBeat() });
    // what is written on the plan and on the machine
    for (const [c, x, y, size] of PLAN_MARKS) { const s = g.sign({ id: `plan.${c}`, text: c, at: onPlan(x, y, 0.09), size, yaw: P.planYaw, style: 'paint', color: c === '心' ? '#a58a5a' : '#4a1a0c' }); if (c === '心') s.opacity(0.34); this.marks.push(s); }
    for (const c of ['手', '目', '口', '心'] as const) { const q = m.at[c]; g.sign({ id: `board.${c}`, text: c, at: [q.x, q.y + (c === '心' ? 0 : 0.44 * P.robotS), q.z], size: 0.45, drawn: false, touch: false }); }
    I({ id: 'plan', at: onPlan(0, 0.25, 0.1), r: 1.05, near: 1.4, stand: onF(P.plan, 0.1, 1.7), quiet: true, priority: -0.4, when: () => this.free && !this.up, use: async () => { void this.her.play('peek'); for (const s of this.marks.slice(0, 4)) { void s.write(0.45); audio.sfx('tok', { gain: 0.3, pitch: 7 }); await ctx.wait(0.22); } } }); // (she looks at the drawing from the front: its four signs write themselves again)
    // 光 for the black shed, from the row or out of her hand: for one second there is light in it. It does not stay, and somebody with a large eye has seen it, too
    { const S = P.shed, dark = (): boolean => this.free && !this.up && !this.heart && !this.p.shed.lit, at = new Vector3((S.x0 + S.x1) / 2, 3.5, S.z1 + 0.4); const air: Target = { id: 'shed:air', pos: at, purpose: 'give', cord: 0, size: 0.6, knot: () => [at.x, at.y, at.z], active: dark, text: () => '', current: () => null, take: async (_item, sheet) => { await sheet.growTo(0.02, 0.2); await this.flash(); if (ctx.gone) return; await sheet.growTo(0.4, 0.2); await g.home(sheet); } };
      g.catch = (sign, x, y, hit) => { if (hit || !dark() || !BRIGHT.includes(sign)) return null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const px of [S.x0, S.x1]) for (const py of [0.3, S.h]) { if (!ctx.cam.project(px, py, S.z1, spot)) return null; x0 = Math.min(x0, spot.x); x1 = Math.max(x1, spot.x); y0 = Math.min(y0, spot.y); y1 = Math.max(y1, spot.y); } return x > x0 && x < x1 && y > y0 && y < y1 ? air : null; }; }
    // a whole word that has been pushed out of the hand lies there and can be taken again
    so.onOut = (w) => { if (w.s !== 'グル' || !w.two || this.kept || this.is('hollow')) return false; this.kept = w; this.mark('kept'); void so.land(w, KEPT[0], KEPT[2], 0.14); return true; };
    I({ id: 'kept', at: { pos: this.keptAt }, lift: 0.1, r: 0.6, near: 1.0, when: () => this.kept !== null && this.free && !this.up && !this.heart && !so.held, use: async () => { const w = this.kept; if (!w) return; this.kept = null; this.mark('kept', false); void this.her.play('take'); this.busy = true; await so.catch(w); this.busy = false; this.widen(); } });
    // floors: the shed opens when the heap has gone; the platform is a floor below or above
    const R = (x: number, z: number): V2 => [P.robot[0] + x * P.robotS, P.robot[2] + z * P.robotS]; nav.block({ x: P.robot[0], z: P.robot[2], r: 1.55 * P.robotS }); nav.block([R(-1.15, 0), R(1.35, 0), R(1.35, 2.75), R(-1.05, 2.75)]); nav.block([[-1.2, -7.4], [6.6, -7.4], [6.6, -5.6], [3.6, -4.7], [0.2, -4.7], [-1.2, -5.6]]); /* behind it nobody can see her */ nav.block([R(1.8, -0.4), R(4.9, 1.6), R(4.7, 2.5), R(4.0, 2.6), R(1.6, 1.0)]);
    nav.block([onF(P.plan, -1.35, -0.3), onF(P.plan, 1.35, -0.3), onF(P.plan, 1.35, 0.35), onF(P.plan, -1.35, 0.35)]); nav.block([[P.barrel[0] - 1.9, P.barrel[2] - 0.6], [P.barrel[0] + 1.9, P.barrel[2] - 0.6], [P.barrel[0] + 1.9, P.barrel[2] + 0.62], [P.barrel[0] - 1.9, P.barrel[2] + 0.62]]); nav.block({ x: P.wheel[0], z: P.wheel[2], r: 0.6 }); nav.block({ x: P.ice[0], z: P.ice[2], r: 0.55 }); nav.block([[P.sled[0] - 1.2, P.sled[2] - 0.5], [P.sled[0] + 1.3, P.sled[2] - 0.6], [P.sled[0] + 1.3, P.sled[2] + 0.4], [P.sled[0] - 1.2, P.sled[2] + 0.5]]);
    nav.block([[P.fir[0] - 4.5, P.fir[2] - 1.05], [P.fir[0] + 4.3, P.fir[2] - 0.75], [P.fir[0] + 4.3, P.fir[2] + 0.75], [P.fir[0] - 4.5, P.fir[2] + 1.05]]);
    const [hx, , hz] = P.heap, [RX, RZ] = P.heapR; this.heapBlock = nav.block(Array.from({ length: 12 }, (_, i): V2 => { const a = (i / 12) * 6.283; return [hx + Math.cos(a) * (RX + 0.55), hz + Math.sin(a) * (RZ + 0.45)]; }));
    this.way = nav.area(SHED, 0.05, { on: false }); nav.block([[14.6, P.shed.z1 - 0.3], [17.4, P.shed.z1 - 0.3], [17.4, P.shed.z1 + 0.15], [14.6, P.shed.z1 + 0.15]], { y: [-1, 2] }); nav.block({ x: 16.5, z: -6.9, r: 0.5 }, { y: [-1, 2] }); nav.block([[9.2, -7.4], [12.7, -7.4], [12.7, -6.5], [9.2, -6.5]], { y: [-1, 2] });
    const [lx, , lz] = P.lift, box = (w: number, d: number): V2[] => [[lx - w, lz - d], [lx + w, lz - d], [lx + w, lz + d], [lx - w, lz + d]]; this.floorLow = nav.area(box(0.78, 0.5), 0.18, { on: true }); this.floorTop = nav.area(box(0.78, 0.75), P.liftTop + 0.18, { on: false }); this.gallery = nav.area([[GALLERY.x0 + 0.3, GALLERY.z0 + 0.35], [GALLERY.x1 - 0.3, GALLERY.z0 + 0.35], [GALLERY.x1 - 0.3, GALLERY.z1 - 0.12], [GALLERY.x0 + 0.3, GALLERY.z1 - 0.12]], P.liftTop + 0.05, { on: false }); void this.floorLow;
    // pictures for the places she walks to
    const zone = (poly: readonly V2[], name: string, seconds = 1.7, when = (): boolean => true): void => { ctx.zone(poly, { enter: () => { if (!when()) return; this.view = name; if (this.free && !ctx.app.input.locked) void ctx.cam.play(name === 'robot' && this.is('hollow') ? 'own' : name, seconds); }, leave: () => { if (this.view === name) { this.view = ''; if (this.free && !ctx.app.input.locked) void ctx.cam.play('walk', seconds); } } }); };
    zone([[-1.4, -2.3], [4.9, -2.3], [4.9, 0.4], [-1.4, 0.4]], 'robot'); zone([[8.9, -2.75], [17.3, -2.75], [17.3, -7.8], [8.9, -7.8]], 'shed');
    // the notebook says two things: what the machine did, and that a heart is not alone
    pr.told = () => { void g.tell('s33.forgot'); }; pr.hearts = () => this.twoHearts();
    zone([[-10.4, -1.0], [-2.4, -1.0], [-2.4, 3.9], [-10.4, 3.9]], 'dog', 1.7, () => !this.is('bark') && !so.held); zone([[-15.4, -2.9], [-10.65, -2.9], [-10.65, -0.4], [-15.4, -0.4]], 'roll', 1.7, () => !this.is('beats')); zone([[-10.6, -6.2], [-4.6, -6.2], [-4.6, -1.3], [-10.6, -1.3]], 'spin', 1.7, () => !this.is('beats'));
    // The fox sits where one can see it, and click it, while she stands at the robot. (Walking with her it got between his feet and into the stove.)
    ctx.zone([[-1.2, -2.3], [4.9, -2.3], [4.9, 0.6], [-1.2, 0.6]], { enter: () => { if (!this.is('beats') && !this.up) void g.fox.sit([P.step[0] - 2.5, 0, P.step[2] + 1.7], { look: [P.robot[0], 3, P.robot[2]] }); }, leave: () => { if (!this.is('beats') && !this.up) g.fox.follow(); } });
    this.hints();
  }
  /** How long she has not moved, and when the next flake says something. */ private rest = 0; private flakeT = 0; private flake = 0; private readonly was = new Vector3();
  readonly meAt = new Vector3(); riding = false;
  /** The picture for where she stands now. */
  look(seconds = 1.6): void { const { ctx } = this.p; if (this.up) void ctx.cam.play('high', seconds); else void ctx.cam.play(this.view || 'walk', seconds); }

  // ───────────────────────────────────────── sounds

  /** A thing does what it does, once, and its sound jumps out. */
  private async source(s: Four): Promise<void> {
    const { ctx, g, so, src, taro } = this.p, id = SRC[s], at: V3 = id === 'taro' ? [taro.pos.x + Math.sin(taro.yaw) * 0.35, 0.75, taro.pos.z + Math.cos(taro.yaw) * 0.35] : src.at[id].mouth; void this.her.play('reach');
    if (id === 'taro') { await taro.turnTo(this.her); taro.lookAt(this.her); void taro.play('jump'); audio.sfx('bark', { gain: 0.9 }); } else src.touch(id); this.colour(s, at); g.saw(s, `${id}`, { heard: true });
    this.p.so.push += 1.2; if (id !== 'taro') await ctx.wait(0.28);
    if (id === 'taro' && !this.is('bark')) { await this.first(at); return; }
    g.confirm(s, `${id}.heard`, { quiet: true }); if (this.is('heap') && !this.is('hollow') && !this.heart) { await this.pair(s, at); return; } // (she knows by now that once is too little: from the third sound on one click is enough)
    const w = so.make(s, false, at, 0.2); audio.sfx('pop', { gain: 0.5 });
    if (this.heart) { await so.go(w, () => so.place(v), { seconds: 0.5 }); audio.sfx('boing'); await so.drop(w); return; } // no hand free
    this.busy = true; const r = await so.catch(w); this.busy = false; if (r === 'joined') { this.paired(); this.widen(); } else if (so.held === w && !this.is('hollow')) g.show('double', { how: 'press', to: id, until: () => this.is('two') && (so.held?.two === true || this.is('heap')), after: 0.6 });
  }
  /** The dog barks twice, side by side, and the two little hooks find each other by themselves: she sees once how it goes, and what lands in her arms is whole. */
  private async first(at: V3): Promise<void> {
    const { ctx, g, so, taro } = this.p, x = taro.pos.x, z = taro.pos.z + 0.2; this.busy = true; if (so.held) void so.drop(so.let()!);
    try {
      const a = so.make('ワン', false, at, 0.2); void so.go(a, () => v.set(x + 1.15, 1.45, z), { seconds: 0.5, size: 0.62, up: 0.7 }); await ctx.wait(0.42); void taro.play('jump'); audio.sfx('bark', { gain: 0.9, pitch: 2 }); so.push += 1.2;
      const b = so.make('ワン', false, at, 0.2); await so.go(b, () => w3.set(x + 3.05, 1.45, z), { seconds: 0.55, size: 0.62, up: 0.7 }); a.state = b.state = 'air'; a.shake = b.shake = 1; audio.sfx('buzz', { gain: 0.25, pitch: 7 }); await ctx.wait(0.5); a.shake = b.shake = 0; const m = x + 2.1;
      await ctx.tween(0.15, (k) => { const u = 0.95 * (1 - k * k) + 0.02; a.pos.x = m - u; b.pos.x = m + u; a.hook = b.hook = 1 - k; }, ease.linear); audio.sfx('tok'); audio.sfx('fuse', { gain: 0.6 }); fx.sparkle([m, 1.5, z + 0.3], { size: 0.9, quiet: true }); ctx.cam.shake(0.03, 0.15); so.free(b); a.two = true; a.pos.set(m, 1.45, z); a.squash = 1; await ctx.wait(0.4); await so.catch(a);
      g.confirm('ワン', 'taro.heard', { quiet: true }); this.paired();
    } finally { this.busy = false; }
    this.widen(60); g.show('part', { how: 'press', to: 'sock:口', until: () => this.is('bark'), after: 0.8 });
  }
  /** The thing does it twice by itself, the two hooks catch each other in the air, and what lands in her arms is whole. */
  private async pair(s: Four, at: V3): Promise<void> {
    const { ctx, so, src, taro } = this.p, x = at[0], y = Math.max(1.55, at[1] + 0.55), z = at[2] + 0.35, a = so.make(s, false, at, 0.2); this.busy = true; audio.sfx('pop', { gain: 0.5 });
    try {
      void so.go(a, () => v.set(x - 0.72, y, z), { seconds: 0.36, size: 0.5, up: 0.5 }); await ctx.wait(0.3); if (s === 'ワン') { void taro.play('jump'); audio.sfx('bark', { gain: 0.9, pitch: 2 }); } else src.touch(SRC[s] as 'barrel'); so.push += 1.2; audio.sfx('pop', { gain: 0.5, pitch: 3 });
      const b = so.make(s, false, at, 0.2); await so.go(b, () => w3.set(x + 0.72, y, z), { seconds: 0.36, size: 0.5, up: 0.5 }); a.state = b.state = 'air'; await ctx.tween(0.14, (k) => { const u = 0.72 * (1 - k * k) + 0.02; a.pos.x = x - u; b.pos.x = x + u; a.hook = b.hook = 1 - k; }, ease.linear); audio.sfx('tok'); audio.sfx('fuse', { gain: 0.6 }); fx.sparkle([x, y + 0.05, z + 0.3], { size: 0.8, quiet: true }); so.free(b); a.two = true; a.pos.set(x, y, z); a.squash = 1; await ctx.wait(0.16); await so.catch(a); this.paired();
    } finally { this.busy = false; } this.widen();
  }
  /** A whole sound in her arms: the picture opens so far that the holes it could go into are in it, too. */
  private widen(seconds = 7): void { const { ctx } = this.p; if (!this.up && !ctx.app.input.holds('cutscene')) void this.stay(seconds, 'bring', 1.6); }
  /**
   * Every solved step wakes a part of the yard, at once and to stay: the drawing with the first bark, the scrap behind him with the first two that belong together, everything
   * rusty when the machine barks, the snowman when its arm rolls, the shed in the light of its eye. What waits for the heart is the machine, the wall, the trees; and the lamps wait for him.
   */
  private wake(k: keyof typeof WAKES, at: V3): void { const r = this.p.ctx.reveal; for (const c of WAKES[k]) if (!r.isOpen(c)) void r.flood(c, at, { seconds: 1.9, reach: 22 }); }
  private paired(): void { if (this.is('two')) return; this.mark('two'); audio.cue('secret'); const c = this.p.chika; this.wake('two', [c.pos.x, 0.9, c.pos.z]); void c.play('clap'); }
  /** The first colours of the place belong to whatever has made a sound. */
  private colour(s: Four, at: V3): void { const c = { ワン: C.taro, ゴロ: C.barrel, グル: C.wheel, キラ: C.ice }[s], f = `heard.${SRC[s]}`; if (this.is(f)) return; this.mark(f); if (s === 'キラ') this.p.src.stay = true; void this.p.ctx.reveal.flood(c, at, { seconds: 1.4, reach: 5 }); if (s === 'ワン') this.wake('heard.taro', at); }

  // ───────────────────────────────────────── the board

  /** Which hole waits for what she carries now. */
  private get waits(): Socket | null { const h = this.p.so.held; if (!h?.two) return null; const n = this.need; return n === 'bark' && h.s === 'ワン' ? '口' : n === 'heap' && h.s === 'ゴロ' ? '手' : n === 'light' && h.s === 'キラ' ? '目' : n === 'turn' && h.s === 'グル' ? '手' : null; }
  /** How fast the holes slide through the picture (their distances a second), and how fast it was when she clicked one of them. */ private pan = 0; private panX = 0; private clicked = 0; private lastUse: string | null = null;
  private async socket(where: Socket): Promise<void> {
    const { ctx, g, so, k } = this.p; if (this.clicked > 2.5 && this.waits) where = this.waits; this.clicked = 0; // (she runs, the picture slides, and under the pointer lies the next hole already: then the one that glows is meant)
    g.saw(where, `board.${where}`); if (!so.held && !so.plug[where]) { await this.knock(where); return; } void this.her.play('hang');
    if (!so.held) { const w = so.out(where); k.sound(where, null); this.mark(`sock.${where}`, false); this.aim(); if (w) { this.busy = true; await so.catch(w); this.busy = false; } audio.sfx('screw', { pitch: 4 }); return; }
    const w = so.let()!, s = w.s as Four; this.busy = true;
    try {
      await so.insert(where, w); if (where === '目') this.eye();
      if (this.is('hollow')) { await this.beside(where, w); return; }
      const stuck = where === '手' && !this.is('bark'); // its arm lies under the snow of many winters
      if (!w.two) { if (stuck) { await this.twitch(); } else { this.aimFor(where, s, false); so.beat(where, s, 0); void ctx.wait(0.28).then(() => so.beat(where, s, 1)); await k.sound(where, s, true); this.p.so.push += 0.5; } if (so.plug[where] === w) { so.out(where); await so.catch(w); } if (!stuck) this.lonely(s); return; }
      this.mark(`sock.${where}`, s); if (stuck) { await this.twitch(); return; } this.aimFor(where, s, true); void k.sound(where, s); await this.ran(where, s);
    } finally { this.busy = false; }
  }
  /**
   * It sleeps, and no hand wakes it. Whatever of it she clicks before the first bark answers in its sleep, at once: a snore, one eye, a sneeze that clears its hat. And
   * each time everybody else shows her who could wake it: the boy points at the tin dog, and the tin dog hops. (A player clicked three times, got nothing, and thought that it was broken.)
   */
  private naps = 0; private napT = -9; private showT = -9; private bubble!: Mesh; private gapT = -9;
  /** At this hole a word is missing: an empty speech bubble grows out of it and waits a moment. */
  private gap(where: Socket): void {
    const { ctx, m } = this.p, b = this.bubble, at = m.at[where], t = (this.gapT = ctx.time), mine = (): boolean => this.gapT === t, sit = (): void => { const c = ctx.cam.cam.position, x = c.x - at.x, y = c.y - at.y, z = c.z - at.z, k = 3.3 / Math.hypot(x, y, z); b.position.set(at.x + x * k, at.y - 0.12 + y * k, at.z + z * k); }; /* (in front of its knees, and its point still in the hole) */ sit(); b.visible = true; audio.sfx('pop', { gain: 0.5, pitch: -5 });
    void (async () => { await ctx.tween(0.28, (q) => { if (mine()) { sit(); b.scale.setScalar(Math.max(0.03, q)); b.rotation.z = 0.12 * (1 - q); } }, ease.back); await ctx.tween(2.3, (q) => { if (mine()) { sit(); b.rotation.z = Math.sin(q * 15) * 0.045 * (1 - q * 0.5); } }, ease.linear); await ctx.tween(0.2, (q) => { if (mine()) { sit(); b.scale.setScalar(Math.max(0.03, 1 - q)); } }); if (mine()) b.visible = false; })();
  }
  private doze(what?: number): void {
    const { ctx, k, m, F } = this.p, n = what ?? this.naps++ % 3, t = (this.napT = ctx.time), mine = (): boolean => this.napT === t && !this.is('bark'), breath = (size: number, up = 0.1): void => fx.smoke([m.at.mouth.x + 0.25, m.at.mouth.y + up, m.at.mouth.z + 0.45], { size, quiet: true }), heave = (y: number): void => F.shift(FG.robot, 0, y, 0);
    k.squint = -1; k.glance = null; heave(0); void (async () => {
      if (n === 0) { // a snore: the jaw rattles, the snow on it goes up and comes down
        audio.sfx('snore', { pitch: -10, gain: 0.9 }); k.rattle = 0.9; await ctx.tween(0.9, (q) => { if (mine()) heave(0.09 * q); }); if (mine()) { breath(0.5); audio.sfx('clank', { gain: 0.18, pitch: -7 }); } await ctx.tween(0.8, (q) => { if (mine()) heave(0.09 * (1 - q)); });
      } else if (n === 1) { // one eye, as far as it goes today: it has seen her, and that was that
        audio.sfx('creak', { gain: 0.5, pitch: -5 }); await ctx.tween(0.45, (q) => { if (mine()) { k.squint = 0.8 - 0.52 * q; k.glance = [0, 0]; } }); await ctx.wait(0.35); await ctx.tween(0.25, (q) => { if (mine()) k.glance = [-q, -0.8 * q]; }); await ctx.wait(1.0); /* (and it rolls down to the tin dog) */ if (mine()) audio.sfx('clank', { gain: 0.3, pitch: -4 }); await ctx.tween(0.16, (q) => { if (mine()) k.squint = 0.28 + 0.6 * q; }, ease.linear); if (mine()) audio.sfx('snore', { pitch: -12, gain: 0.5 });
      } else { // a sneeze
        k.rattle = 0.5; await ctx.tween(0.4, (q) => { if (mine()) heave(0.12 * q); }); if (mine()) { audio.sfx('sneeze', { pitch: -13, gain: 0.8 }); k.rattle = 1; breath(0.8); fx.puff([m.at.eye.x - 0.5, m.at.eye.y + 1.3, m.at.eye.z + 0.3], { size: 1.1 }); fx.puff([m.at.eye.x + 0.7, m.at.eye.y + 1.2, m.at.eye.z + 0.4], { size: 0.9 }); audio.sfx('snowfall', { gain: 0.4 }); ctx.cam.shake(0.04, 0.25); } await ctx.tween(0.14, (q) => { if (mine()) heave(0.12 * (1 - q)); }, ease.linear); await ctx.wait(0.5);
      }
      if (this.napT !== t || ctx.gone) return; k.squint = -1; k.glance = null; heave(0); if (!this.running) k.rattle = 0;
    })();
    this.shows(n === 1); void this.stay(4.5, 'bring', 1.2);
  }
  /** The boy shows what is needed now: every time he is asked, at once, with his own small voice, and with the word for it when it is a sound. */
  private shows(word = true): void {
    const { ctx, so, taro } = this.p, c = this.p.chika, n = this.need, own = { bark: 'ワン', heap: 'ゴロ', light: 'キラ', turn: 'グル' }[n as 'bark'], full = so.held?.two === true && so.held.s === own, w = P[full ? 'robot' : ({ bark: 'taro', heap: 'barrel', handle: 'heap', peg: 'crank', light: 'ice', turn: 'wheel', drawer: 'lift', hollow: 'robot', beat: 'robot', mend: 'robot' } as const)[n]], t = (this.showT = ctx.time);
    if (word && own && !full) void this.chika.say({ text: own + own + '！' }, { now: true, hold: 1.4 }); else audio.sfx('say', { who: 'lantern', pitch: 5 });
    if (n === 'bark' && !full) { taro.lookAt(c); void taro.play('jump'); audio.sfx('tok', { pitch: 12, gain: 0.35, delay: 0.55 }); }
    if (c.walking) return; void (async () => { await c.turnTo([w[0], w[2]] as unknown as V2); if (this.showT !== t || c.walking || ctx.gone) return; void c.play('point'); await ctx.wait(1.7); if (this.showT === t && !c.walking) c.lookAt(this.her); })();
  }
  /** The leaf says light, and the shed does it for one second: long enough to see that something is up there. What it needs is a light that stays: the big eye blinks at her, and the boy shows what sparkles. */
  private async flash(): Promise<void> {
    const { ctx, shed, k, m } = this.p, a = shed.u.uAim.value, to = (w: number, s: number): Promise<void> => { const w0 = a.w; return ctx.tween(s, (q) => { a.w = w0 + (w - w0) * q; }, ease.linear); }; if (a.w > 0.01) return; audio.sfx('light'); void this.stay(4, 'both', 0.7);
    await to(0.85, 0.07); await to(0.3, 0.06); await to(0.95, 0.08); await ctx.wait(0.95); audio.sfx('snuff', { gain: 0.6 }); await to(0.25, 0.06); await to(0.6, 0.05); await to(0, 0.16); a.w = 0; if (ctx.gone) return;
    if (this.is('bark') && !k.hears('目')) void (async () => { k.lookAt([P.shed.x0 + 2, 4, P.shed.z1]); for (let i = 0; i < 2; i++) { k.squint = 0.98; await ctx.wait(0.13); k.squint = 0; await ctx.wait(0.22); } k.squint = -1; fx.sparkle([m.at.eye.x + 0.2, m.at.eye.y, m.at.eye.z + 0.5], { size: 1.0, n: 8, quiet: true }); audio.sfx('sparkle', { gain: 0.5 }); await ctx.wait(1.4); k.lookAt(null); })(); if (this.need === 'light') this.shows();
  }
  /** Empty hands, empty hole: she knocks, and something in there gives a jerk. It could, if it had something to do it with. */
  private async knock(where: Socket): Promise<void> {
    const { ctx, so, m, k, chika } = this.p, o = where === '口' ? m.at.mouth : where === '目' ? m.at.eye : m.at.hand; this.busy = true;
    try {
      void this.her.play('knock'); await ctx.wait(0.35); audio.sfx('tok', { pitch: -9 }); this.gap(where); await ctx.wait(0.25);
      if (where === '手' && !this.is('bark')) await this.twitch(); else { k.rattle = Math.max(k.rattle, 0.4); audio.sfx('clank', { gain: 0.25, pitch: where === '目' ? 9 : -3 }); fx.puff([o.x, o.y + 0.2, o.z + 0.4], { size: 0.5, n: 4, quiet: true }); for (const [i, c] of ['カ', 'タ'].entries()) { so.letter(i ? 'タ' : 'ガ', 'ガタ', 'rattle', [o.x + (i ? 0.7 : -0.7), o.y + 0.35, o.z + 0.4], { size: 0.34, life: 0.8 }); void c; await ctx.wait(0.16); } await ctx.wait(0.5); if (!this.running) k.rattle = 0; }
      void this.her.play('shake'); void chika;
    } finally { this.busy = false; }
  }
  /** ワン for the conductor, グル for the snowman, ゴロ for a teapot. Nothing in this yard says no to a sound; it only does not always help. */
  private async nonsense(id: 'chika' | 'snow' | 'tea'): Promise<void> {
    const { ctx, so, chika, taro, pr, src } = this.p, w = so.held; if (!w) return; const s = w.s as Four, who = id === 'chika' ? chika : id === 'snow' ? pr.snow : null, top = who ? who.top : 0.75, o = who ? who.pos : new Vector3(P.sled[0] + 0.1, 0, P.sled[2]), turns = w.two ? 2 : 1; void src;
    this.busy = true; so.let(); if (who) void who.turnTo(this.her); await so.go(w, () => v.set(o.x, o.y + top + 0.35, o.z + 0.2), { seconds: 0.5, up: 0.5, size: 0.3 }); w.squash = 1; audio.sfx('tok', { gain: 0.6 });
    const pose = who?.base, yaw = who?.yaw ?? 0, y = who?.pos.y ?? 0;
    try {
      for (let n = 0; n < turns; n++) {
        if (s === 'ワン') { for (let i = 0; i < 2; i++) { audio.sfx('bark', { pitch: id === 'chika' ? 7 : id === 'snow' ? -9 : 14, gain: 0.8 }); so.letter(i ? 'ン' : 'ワ', s, 'toss', [o.x, o.y + top * 0.8, o.z + 0.4], { vx: i ? 0.7 : -0.7, vy: 2.2, vz: 1.2, size: 0.42, life: 1.4 }); if (who) void who.play('jump'); this.p.so.push += 0.5; await ctx.wait(0.34); } if (n === 0) { taro.lookAt([o.x, 0.6, o.z]); void taro.play('jump'); audio.sfx('bark', { gain: 0.6 }); } } // (somebody else feels addressed)
        else if (s === 'グル') { audio.sfx('whirr', { gain: 0.5 }); for (let i = 0; i < 4; i++) so.letter(i % 2 ? 'ル' : 'グ', s, 'turn', [o.x, 0, 0], { o: new Vector3(o.x, o.y + top * 0.75, o.z), a: -i * 0.8, r: 0.75, spin: 4.5, size: 0.34, life: 1.6 }); if (who) { await ctx.tween(1.3, (k) => { who.yaw = yaw + k * Math.PI * 6; }, ease.inOut); who.yaw = yaw; if (n === turns - 1) { who.settle('dizzy'); await ctx.wait(1.3); } } else { await ctx.wait(0.5); fx.smoke([o.x + 0.3, 0.8, o.z], { quiet: true }); audio.sfx('whistle', { gain: 0.4, pitch: 5 }); await ctx.wait(0.8); } }
        else if (s === 'ゴロ') { audio.sfx('roll', { gain: 0.6, pitch: id === 'tea' ? 9 : 2 }); if (who) { void who.play('fall'); await ctx.wait(0.8); audio.sfx('pof'); fx.puff([o.x, 0.15, o.z], { quiet: true }); } for (let i = 0; i < 3; i++) { so.letter(i % 2 ? 'ロ' : 'ゴ', s, 'toss', [o.x, 0.5, o.z + 0.3], { vx: (i - 1) * 1.1, vy: 1.6, vz: 0.9, size: 0.36, life: 1.3, spin: (i - 1) * -6 }); await ctx.wait(0.22); } if (who && n === turns - 1) { who.settle('lie'); await ctx.wait(0.9); } }
        else { audio.sfx('sparkle', { gain: 0.7 }); if (who && 'flame' in who) { const f = who.flame; void ctx.tween(1.1, (k) => { who.flame = f + 1.3 * Math.sin(k * Math.PI); }).then(() => { who.flame = f; }); void who.play(id === 'chika' ? 'yoshi' : 'cheer' as never); } for (let i = 0; i < 5; i++) { const a = i * 1.26; so.letter(i % 2 ? 'ラ' : 'キ', s, 'wink', [o.x + Math.cos(a) * 0.7, o.y + top * 0.75 + Math.sin(a) * 0.45, o.z + 0.3], { size: 0.32, life: 0.9 }); await ctx.wait(0.14); } fx.sparkle([o.x, o.y + top * 0.7, o.z + 0.4], { size: 0.9, quiet: true }); await ctx.wait(0.5); }
      }
    } finally { if (who) { who.pos.y = y; who.yaw = yaw; who.settle(pose ?? 'stand'); who.lookAt(null); } }
    void this.her.play('nod'); await so.catch(w); this.busy = false;
  }
  /** A single sound has happened once and is back in her arms: that is no "no", there was only too little of it. The thing it came from gives a hop. */
  private lonely(s: Four): void {
    const { g, src, taro } = this.p, from = SRC[s]; if (!this.p.so.held || this.is('beats')) return; void g;
    if (from === 'taro') { void taro.play('jump'); audio.sfx('bark', { gain: 0.5 }); } else src.touch(from);
  }
  private eye(): void { const { g } = this.p; g.confirm('目', 'board.eye', { at: [P.robot[0], 6.2, P.robot[2] + 1.4] }); if (!g.has('目')) g.take('目', [P.robot[0], 5.2, P.robot[2] + 1.2]); }
  private async twitch(): Promise<void> { const { ctx, m } = this.p; for (let i = 0; i < 3; i++) { this.p.F.shift(FG.arm, 0, 0.05, 0); audio.sfx('snowfall', { gain: 0.35 }); fx.puff([m.at.hand.x - 0.8, m.at.hand.y + 0.5, m.at.hand.z], { size: 0.5, n: 3, quiet: true }); await ctx.wait(0.12); this.p.F.shift(FG.arm, 0, 0, 0); await ctx.wait(0.22); } await ctx.wait(0.4); }
  /** Where its eye and hand go for this sound. */
  private aimFor(where: Socket, s: Four, on: boolean): void { const { k } = this.p; if (where === '目' && s === 'キラ') { k.aim = 1.5; if (on) void this.p.ctx.cam.play('both', 1.8); } if (where === '手') { k.crank = s === 'グル' && this.is('peg') ? crankAt : null; k.lean = s === 'ゴロ' && !this.is('heap') ? 1 : 0; if (on) void this.p.ctx.cam.play('arm', 1.6); } }
  private aim(): void { const { k, so } = this.p; k.crank = so.plug.手?.s === 'グル' && this.is('peg') ? crankAt : null; k.lean = 0; k.aim = 1.5; k.rattle = this.running ? 0.55 : 0; }
  get running(): number { const { k } = this.p; return (k.hears('手') ? 1 : 0) + (k.hears('目') ? 1 : 0) + (k.hears('口') ? 1 : 0); }

  /** A double sound has begun to work. */
  private async ran(where: Socket, s: Four): Promise<void> {
    const { ctx, g, k, so } = this.p; k.rattle = 0.55; g.confirm(s, `board.${where}.${s}`, { quiet: true });
    if (where === '口' && s === 'ワン' && !this.is('bark')) { await this.bark(); return; }
    if (where === '手' && s === 'ゴロ' && !this.is('heap')) { await this.rollHeap(); return; }
    if (where === '手' && s === 'グル') this.forget(); if (where === '手' && s === 'グル' && this.is('peg')) { const news = !this.is('turned'); audio.sfx('creak'); if (news) { this.mark('turned'); audio.yes(); audio.cue('found'); } await ctx.wait(0.4); void this.stay(2.9); return; }
    if (where === '手' && s === 'グル') { await ctx.wait(1.0); void this.spray(); await ctx.wait(0.5); void this.stay(1.2); return; }
    if (where === '目' && s === 'キラ') { audio.sfx('light', { pitch: -5 }); g.once('lit', () => { audio.yes(); audio.cue('found'); }); this.wake('lit', [P.shed.x0 + 1, 4.5, P.shed.z1]); await ctx.wait(0.5); void this.stay(3.4); void this.recall(); return; }
    if (where === '目' && s === 'ワン') { this.guide.wait = 3; this.p.chika.settle('shy'); void this.p.taro.turnTo([P.robot[0], P.robot[2]] as unknown as V2); void ctx.wait(2.4).then(() => { this.p.chika.settle('stand'); }); await ctx.wait(0.9); return; }
    if (where === '口' && s === 'ゴロ') { void this.p.pr.thunder(this.p.m.at.mouth, () => this.p.so.plug.口?.s === 'ゴロ'); await ctx.wait(1.0); return; }
    if (where === '手' && s === 'ワン') { void this.p.pr.shadowDog(() => this.p.so.plug.手?.s === 'ワン'); await ctx.wait(0.9); void this.stay(2.2); return; }
    void so; await ctx.wait(0.9); if (where === '手') void this.stay(1.6);
    if (this.running === 3) g.once('all', () => { void this.dance(); });
  }
  /** グルグル, pushed out of its hand by another sound, does not melt: it lies in the snow beside it. */ private kept: Word | null = null; private readonly keptAt = new Vector3(KEPT[0], 0.33, KEPT[2]);
  /** Another one of its kind is in the hand now, or none is needed any more: it melts like all the others. */
  private forget(): void { const w = this.kept; if (!w) return; this.kept = null; this.mark('kept', false); void this.p.so.drop(w); }
  /** She has turned its hand with this word once already. When there is a crank to turn, the word gets up by itself and goes back where it was: nobody has to fetch it a second time. */
  private async recall(): Promise<void> {
    const { ctx, so, k } = this.p, on = (): boolean => !ctx.gone && this.kept !== null && this.need === 'turn' && !this.up && !this.riding && so.held?.s !== 'グル'; if (!on()) return; this.guide.wait = Math.max(this.guide.wait, 4.5); /* (nobody goes ahead to the wheel for nothing) */ await ctx.wait(1.9); await ctx.until(() => ctx.gone || !this.busy); if (!on()) return;
    const w = this.kept!; this.kept = null; this.busy = true; void this.stay(4.5, 'arm', 1.4); try { audio.sfx('letters', { gain: 0.5 }); w.shake = 1; w.squash = 1; await ctx.wait(0.55); w.shake = 0; await so.insert('手', w); this.mark('kept', false); this.mark('sock.手', 'グル'); this.aimFor('手', 'グル', false); void k.sound('手', 'グル'); await this.ran('手', 'グル'); } finally { this.busy = false; }
  }
  private async dance(): Promise<void> { const { ctx, chika, taro, g } = this.p; audio.cue('secret'); chika.settle('cheer'); for (let i = 0; i < 6; i++) { void taro.play('jump'); fx.note([chika.pos.x, chika.top + 0.4, chika.pos.z], i); await ctx.wait(0.8); } chika.settle('stand'); g.mark('danced'); }
  /** The arm turns, the snow flies, and all of it lands on her. */
  private async spray(): Promise<void> { const { ctx, m } = this.p, h = this.her; for (let i = 0; i < 5; i++) { fx.puff([m.at.hand.x + (h.pos.x - m.at.hand.x) * (0.3 + i * 0.16), 1.4 - i * 0.12, m.at.hand.z + (h.pos.z - m.at.hand.z) * (0.3 + i * 0.16)], { size: 0.7, quiet: true }); await ctx.wait(0.07); } audio.sfx('slap', { gain: 0.6 }); audio.sfx('snowfall'); void h.play('shiver'); }
  /** The knee still works. Nobody is in. */
  private async knee(): Promise<void> { const { ctx, g, k, m } = this.p; void this.her.play('knock'); await ctx.wait(0.35); audio.sfx('tok', { pitch: -9 }); void k.play('kick'); await ctx.wait(0.12); fx.puff([m.at.foot.x, m.at.foot.y + 0.3, m.at.foot.z], { size: 0.8 }); g.confirm('足', 'sole', { at: [m.at.foot.x, 2.4, m.at.foot.z] }); if (!g.has('足')) g.take('足', [m.at.foot.x, m.at.foot.y, m.at.foot.z]); await ctx.wait(0.75); audio.sfx('giantstep', { gain: 0.5 }); ctx.cam.shake(0.05, 0.2); await ctx.wait(0.5); }

  // ───────────────────────────────────────── R1: it barks

  private async bark(): Promise<void> {
    const { ctx, k, F, taro, chika } = this.p; void ctx.cam.play('robot', 0.9); ctx.app.lens.wide(6); // (all of him: his head is what matters now)
    await ctx.wait(0.5); void taro.play('surprise'); void k.play('snow'); await ctx.wait(0.25); audio.sfx('snowfall'); audio.sfx('thud', { delay: 0.5 }); F.start(FG.robot, FG.arm); ctx.cam.shake(0.10, 0.9); await ctx.wait(1.15);
    this.mark('bark'); audio.yes(1, 1); this.wake('bark', [P.robot[0] - 1, 4.5, P.robot[2] + 1.5]); this.ears(); k.settle('sit'); this.stencil(1); audio.cue('word'); void chika.play('surprise'); await ctx.wait(0.5); this.guide.wait = 6; void this.digs();
  }
  /** Taro is beside himself: barks along, digs, brings what he finds. Meanwhile the picture goes to what it is all for: two slow beats of red, up in the black shed, and the snow in front of its door. Her hands are free. */
  private async digs(): Promise<void> {
    const { ctx, g, k, taro, pr } = this.p, at: V3 = [P.robot[0] - 1.7, 0, P.robot[2] + 4.3];
    void taro.walkTo(at, { speed: 4.2 }).then(async () => { for (let i = 0; i < 4; i++) { void taro.play('jump'); audio.sfx('bark', { gain: 0.6, pitch: i }); audio.sfx('dig', { gain: 0.5 }); fx.puff([at[0] + 0.3, 0.1, at[2] + 0.2], { size: 0.6, n: 4, quiet: true }); await ctx.wait(0.42); } if (!this.is('dug')) { await pr.handleOut([at[0] + 0.5, 0.12, at[2] + 0.35], this.her.pos); this.mark('dug'); } });
    await ctx.wait(1.1); g.confirm('口', 'board.mouth', { quiet: true }); if (this.busy || ctx.gone) return; const seen = this.stay(4.6, 'want', 1.8); await ctx.wait(1.2); k.lookAt?.([P.drawers.heart, P.drawers.y, P.drawers.z]);
    for (let i = 0; i < 2; i++) { this.ember0 = ctx.time; audio.sfx('heart', { pitch: -5, gain: 0.55, pan: 0.5 });  await ctx.wait(1.35); } k.lookAt?.(null); await seen;
  }
  /** ロボット on its long arm. */
  stencil(k: number): void { const { m } = this.p; for (const i of m.id.stencil) m.show(i, k); m.show(m.id.foot, k); }

  // ───────────────────────────────────────── R2: the locks

  private async rollHeap(): Promise<void> {
    const { ctx, F, so, pr, m } = this.p; pr.ball.visible = true; F.how(FG.heap, 1.9, -1, 0, 1); let R = 0.35; const roll = (t: number): void => { R = 0.35 + 0.72 * Math.min(1, t / 2.4); const h = m.at.hand; so.ball.set(h.x + 0.55, R * 0.94, h.z + 0.55); so.ballR = R; pr.ball.position.copy(so.ball); pr.ball.scale.setScalar(R); pr.ball.rotation.set(t * 2.3, 0.3, -t * 3.1); F.gather(so.ball.x, so.ball.y, so.ball.z); };
    this.guide.wait = 7; await ctx.wait(0.4); F.start(FG.heap); audio.sfx('roll', { pitch: -4 }); audio.yes(); this.mark('heap'); this.heapBlock.on = false; this.way.on = true; void this.her.play('surprise'); void this.stay(6);
    void this.rolls(roll);
  }
  /** The snow of the whole heap winds itself up into a ball, somebody gives it a push, and Chika makes a snowman of it. Her hands are free all the while. */
  private async rolls(roll: (t: number) => void): Promise<void> {
    const { ctx, so, pr, chika, k } = this.p; await ctx.tween(2.3, (u) => roll(u * 2.7), ease.linear); if (ctx.gone) return; this.wake('heap', [P.heap[0], 1, P.heap[2]]); const R = pr.ball.scale.x, a = so.ball.clone(); audio.sfx('giantstep', { gain: 0.6 }); await ctx.tween(0.8, (u) => { pr.ball.position.set(a.x + (P.ball[0] - a.x) * u, R * 0.94, a.z + (P.ball[2] - a.z) * u); pr.ball.rotation.x = 6 + u * 2.4; }, ease.out); so.ball.y = -50; k.lean = 0; audio.sfx('thud'); ctx.cam.shake(0.05, 0.2);
    void chika.walkTo([P.ball[0] + 0.9, 0, P.ball[2] + 0.55] as unknown as V2, { speed: 3 }).then(async () => { await chika.turnTo([P.ball[0], P.ball[2]] as unknown as V2); void chika.play('reach'); await ctx.wait(0.6); pr.snowman(true); fx.puff([P.ball[0], 1.2, P.ball[2]]); audio.sfx('pop'); void chika.play('clap'); });
  }
  private async takeHandle(): Promise<void> { const { ctx, pr, g } = this.p; void this.her.play('take'); await ctx.wait(0.5); audio.sfx('clank', { pitch: 4 }); await pr.handleTo(this.her.pos); this.mark('handle'); audio.cue('found'); void g; }
  private async putHandle(): Promise<void> { const { ctx, pr } = this.p; void this.her.play('reach'); await pr.handlePeg(); audio.sfx('screw'); audio.sfx('clank'); this.mark('peg'); this.aim(); await ctx.wait(0.3); void this.recall(); }
  /** The crank is on its peg, and she is too small for it. A sound in her arms tries, too: once round, as well as it can without a hand. */
  private async stiff(): Promise<void> {
    const { ctx, pr, so, shed } = this.p, w = so.held; this.busy = true;
    try {
      if (w && w.s !== 'ドキ') { so.let(); await so.go(w, () => v.set(P.crank[0], P.crank[1] + 0.35, P.crank[2] + 0.6), { seconds: 0.5, up: 0.5 }); } else void this.her.play('tug'); const big = w?.s === 'グル' ? 1.3 : 0.22; audio.sfx('creak', { pitch: 3 });
      await ctx.tween(0.9, (k) => { const a = -big * Math.sin(k * Math.PI); pr.turnHandle(a); shed.drum.rotation.z = a; }); audio.sfx('thud', { gain: 0.35, pitch: 6 }); if (w && w.s !== 'ドキ') await so.catch(w); void this.her.play('shake');
      const { hand } = this.p.m.at; fx.sparkle([hand.x, hand.y + 0.6, hand.z + 0.4], { size: 0.9, n: 6, quiet: true }); void this.p.chika.turnTo([hand.x, hand.z] as unknown as V2).then(() => this.p.chika.play('point' as never)); // somebody strong lies right beside it
    } finally { this.busy = false; }
  }
  /** The platform. With a strong arm at the crank it goes where she wants; without one it only creaks. */
  private async ride(): Promise<void> {
    const { ctx, shed, so, k } = this.p, her = this.her, go = this.is('peg') && k.hears('手') === 'グル' && k.crank !== null, [lx, , lz] = P.lift;
    if (!go) { this.busy = true; void her.play('lookup'); audio.sfx('creak', { gain: 0.6 }); await ctx.tween(0.7, (t) => shed.setLift(0.012 * Math.sin(t * Math.PI * 3))); await ctx.wait(0.6); void her.play('shake'); this.busy = false; return; }
    this.riding = true; this.busy = true; const from = this.liftK, to = this.up ? 0 : 1; await her.walkTo([lx, this.up ? P.liftTop + 0.18 : 0.18, lz + 0.05], { free: true, speed: 2 }); her.nav = null; const y0 = from * P.liftTop + 0.18; audio.sfx('creak'); audio.sfx('whirr', { pitch: -9, gain: 0.7 }); void ctx.cam.play(to ? 'high' : 'shed', 2.2); if (so.held) { /* it comes along */ }
    await ctx.tween(2.3, (t) => { this.liftK = from + (to - from) * t; shed.setLift(this.liftK); her.pos.set(lx, y0 + (this.liftK - from) * P.liftTop, lz + 0.05); }, ease.inOut);
    audio.sfx('thud', { gain: 0.5 }); this.up = to === 1; this.floorTop.on = this.gallery.on = this.up; her.nav = ctx.nav; her.place([lx, this.up ? P.liftTop + 0.18 : 0.18, lz + 0.05], her.yaw); this.riding = false; this.busy = false; this.p.g.fox.follow(); if (this.up) { this.p.g.fox.body.stop(); void this.p.g.fox.sit([lx - 1.5, 0.05, lz + 1.9]); void this.asks(); }
  }

  // ───────────────────────────────────────── three drawers

  /** Which drawer it is may be shown: after two others, or when the fox has helped twice. */ get sure(): boolean { return this.helped || (this.is('note') && this.is('coat')); } private helped = false;
  /** What is she looking for? The boy calls it up to her, and its sound stands under it. Then she reads. */
  private async asks(): Promise<void> { const { ctx } = this.p; await ctx.wait(0.35); if (ctx.gone || !this.up || this.heart || this.is('box')) return; audio.sfx('heart', { pitch: -5, gain: 0.5 }); void this.chika.say({ text: 'ハート！', romaji: 'haato!' }, { now: true, hold: 3 }); }
  private async drawer(k: 'note' | 'coat' | 'heart'): Promise<void> {
    const { ctx, g, shed, pr, so } = this.p, d = shed.drawers[k], z = d.position.z; for (const c of LABEL[k]) audio.beat(c, 0.7); g.confirm(LABEL[k], `drawer.${k}.open`, { quiet: k !== 'heart' }); this.busy = true; void this.her.play('reach'); audio.sfx('creak', { gain: 0.5, pitch: 3 }); await ctx.tween(0.5, (t) => { d.position.z = z + 0.42 * t; }, ease.back);
    try {
      if (k === 'note') { const again = this.is('note'); this.mark('note'); void this.reading(again); await ctx.wait(1.1); } else if (k === 'coat') { await pr.coat(this.her, g.fox.body); this.mark('coat'); }
      else { if (so.held) void so.drop(so.let()!); audio.sfx('sparkle', { gain: 0.4 }); pr.heart.visible = true; const a = new Vector3(d.position.x, d.position.y + 0.9, d.position.z + 0.3); await ctx.tween(0.75, (t) => { pr.heart.position.set(a.x, a.y - 0.2 + 0.55 * t, a.z + 0.5 * t); pr.heart.scale.setScalar(0.2 + 0.8 * t); }, ease.back); await ctx.wait(0.2); const b = pr.heart.position.clone(); await ctx.tween(0.6, (t) => { this.arms(v); pr.heart.position.lerpVectors(b, v, t); }); this.heart = true; this.her.settle('carry'); this.mark('box'); audio.cue('word'); g.confirm('ハート', 'drawer.heart.inside', { at: [d.position.x, d.position.y + 1.4, d.position.z] }); }
    } finally { this.busy = false; if (k !== 'note') void ctx.tween(0.4, (t) => { d.position.z = z + 0.42 * (1 - t); }); }
  }
  /** The notebook lies open before her and its pages turn. She has her hands free: when she goes on, or takes something else, it closes. */ private book = false;
  private async reading(again: boolean): Promise<void> {
    const { ctx, shed, pr } = this.p, d = shed.drawers.note, h = this.her.pos, x = h.x, z = h.z; this.book = true; let mine = 0; const t0 = ctx.time, on = (): boolean => !ctx.gone && (ctx.time - t0 < 1.4 || (!this.busy && Math.hypot(h.x - x, h.z - z) < 0.45)); void this.stay(20, 'book', 1.0); mine = d.position.z;
    await pr.notebook(again, on); if (ctx.gone) return; this.book = false; const shot = ctx.cam.shot; if (shot === shots.book) this.look(1.3); await ctx.tween(0.4, (t) => { d.position.z = mine - 0.42 * t; });
  }
  private arms(out: Vector3): Vector3 { const h = this.her; return out.set(h.pos.x + Math.sin(h.yaw) * 0.32, h.pos.y + h.air + 0.62, h.pos.z + Math.cos(h.yaw) * 0.32 + 0.05); }

  // ───────────────────────────────────────── R3: it beats once

  private async chest(): Promise<void> {
    const { ctx, g, so, k, pr, m } = this.p; void this.her.play('give');
    if (so.held?.s === 'ドキ') { const w = so.let()!; this.busy = true; await so.go(w, () => v.copy(m.at.心).add(w3.set(0, 0, 0.3)), { seconds: 0.9, up: 0.5, size: 0.42 }); so.free(w); this.own = false; audio.deaf = false; await this.onBeat(); return; }
    if (!this.heart) { await this.once(); return; }
    this.busy = true; void ctx.cam.play('heart', 1.1); this.heart = false; this.her.settle('stand'); const a = pr.heart.position.clone(); await ctx.tween(0.7, (t) => { pr.heart.position.lerpVectors(a, m.at.心, t); pr.heart.position.y += Math.sin(t * Math.PI) * 0.6; pr.heart.scale.setScalar(1 - 0.35 * t); }, ease.inOut); pr.heart.visible = false; k.heart = 1; audio.sfx('clank', { pitch: -5 }); audio.sfx('screw'); g.confirm('心', 'hollow', { at: [m.at.心.x, m.at.心.y + 0.9, m.at.心.z] }); if (!g.has('心')) g.take('心', [m.at.心.x, m.at.心.y, m.at.心.z]);
    await ctx.wait(0.4); this.forget(); // everything else falls out of its sockets: it needs all its strength for this
    for (const s of SOCK) { const w = so.out(s); if (w) { void so.drop(w); k.sound(s, null); this.mark(`sock.${s}`, false); } } k.rattle = 0; k.crank = null; await ctx.wait(0.25); await this.once(true); this.mark('hollow'); this.silent(); this.busy = false; this.still = 0; void this.stay(40, 'hush', 2.4);
  }
  /** On the last page each of the two hearts says its word, and the two hooks look at each other. */
  private async twoHearts(): Promise<void> {
    const { ctx, so, pr } = this.p, b = pr.bookAt, two = [-0.40, 0.42].map((x) => { const w = so.make('ドキ', false, [b.x + x, b.y + 0.16, b.z + 0.14], 0.02); w.t = x; return w; }); audio.sfx('heart', { pitch: -5, gain: 0.5 }); audio.sfx('heart', { pitch: 4, gain: 0.5, delay: 0.16 });
    await ctx.tween(0.55, (t) => { two.forEach((w, i) => { w.size = 0.02 + 0.155 * t; w.pos.set(b.x + (i ? 0.42 : -0.40) + (i ? 0.16 : -0.16) * t, b.y + 0.16 + 0.42 * t, b.z + 0.16 + 0.12 * t); }); }, ease.back); await ctx.wait(0.35); for (const w of two) w.shake = 0.7; await ctx.wait(1.1); await ctx.tween(0.4, (t) => { for (const w of two) w.size = 0.175 * (1 - t); }); for (const w of two) so.free(w);
  }
  /** What is heard: nothing before the first bark, not even her steps; nothing at all between the first beat and the second. */
  private ears(): void { const o = this.p.g.o as { ground?: false }, quiet = !this.is('bark'); if (quiet) o.ground = false; else delete o.ground; audio.deaf = this.is('hollow') && !this.is('beats') && this.sunk > 0; }
  private silent(): void { audio.hush(0, 0.05); this.sunk = 1; this.ears(); audio.deaf = true; const { k, chika, taro } = this.p; k.settle('off'); chika.settle('droop'); taro.lookAt(null); this.still = 0; }
  /** ドキッ. And nothing. */
  private async once(first = false): Promise<void> {
    const { ctx, so, k, m } = this.p, own = !this.busy; this.busy = true; void k.play('jerk'); audio.sfx('heart', { pitch: -5, gain: 1 }); const w = so.make('ドキ', false, m.at.心, 0.12); w.state = 'air'; ctx.cam.shake(0.05, 0.25); this.p.so.push += first ? 2.5 : 1.4; await ctx.tween(0.5, (t) => { w.pos.set(m.at.心.x, m.at.心.y + 0.75 * t, m.at.心.z + 0.35); w.size = 0.12 + 0.34 * t; }, ease.back); await ctx.wait(0.45); await ctx.tween(0.55, (t) => { w.size = 0.46 * (1 - t); w.pos.y += 0.004; w.roll = t * 0.3; }); so.free(w); if (own) { await ctx.wait(0.3); this.busy = false; this.still = Math.min(this.still, 1.5); }
  }
  /** One beat, one bark. A robot with half a dog's heart. */
  private async beside(where: Socket, w: Word): Promise<void> { const { so, k } = this.p, s = w.s as Four; void this.once(true); so.beat(where, s, 0); void k.sound(where, s, true); await this.p.ctx.wait(1.5); so.out(where); w.two = false; await so.drop(w); this.still = 0; }
  /** What is that? It comes from herself. */
  private async ownBeat(): Promise<void> { const { ctx, g, so } = this.p; if (so.held) void so.drop(so.let()!); void this.her.play('pat'); audio.sfx('heart', { pitch: 3, gain: 0.7 }); g.confirm('ドキ', 'own', { quiet: true }); const w = so.make('ドキ', false, this.meAt, 0.1); this.busy = true; await so.catch(w); this.busy = false; g.once('mine', () => { /* it lies in her hand, warm */ }); await ctx.wait(0.1); }

  // ───────────────────────────────────────── every frame

  private beatT = 0;
  update(dt: number): void {
    const { ctx, F, so, m, k, shed, pr, chika } = this.p, h = this.her; if (dt > 0 && ctx.cam.project(m.at.目.x, m.at.目.y, m.at.目.z, spot)) { const gap = Math.max(20, 0.55 * ctx.cam.pixelsPerMetre(m.at.目.x, m.at.目.y, m.at.目.z)), q = Math.abs(spot.x - this.panX) / dt / gap; this.pan += (Math.min(q, 40) - this.pan) * Math.min(1, dt * 12); this.panX = spot.x; }
    { const u = (ctx.app.using as { id?: string } | null)?.id ?? null; if (u !== this.lastUse) { this.lastUse = u; if (u?.startsWith('sock:')) this.clicked = this.pan; } }
    this.mouth.copy(m.at.mouth); this.mouth.y += 2.2; this.meAt.set(h.pos.x + Math.sin(h.yaw) * 0.12, h.pos.y + 0.66, h.pos.z + Math.cos(h.yaw) * 0.12);
    // silence is a weight. Everything that is heard pushes it up, and then it sinks again
    if (!this.is('beats')) { const want = this.sunk ? 0 : Math.min(3.2, 1.25 * this.running) + (ctx.cam.shot === shots.main || ctx.cam.shot === shots.first ? 0 : -1.15); this.liftV += ((want - this.lift) * 1.6 + so.push * 0.55 * (this.sunk ? 0.25 : 1) - this.liftV * 2.6) * dt; this.lift += this.liftV * dt; const down = this.sinkK += ((this.sunk ? 1 : 0) - this.sinkK) * (1 - Math.exp(-dt * 0.75)), w = Math.sin(ctx.time * 0.5) * 0.05; F.shift(FG.si, -0.1 * down, this.lift - 4.35 * down + w, 0); F.shift(FG.snowSi, -0.1 * down, this.lift - 4.35 * down + w, 0); F.shift(FG.bar, 0, this.lift * 0.9 - 3.0 * down - w, 0.2 * down); F.shift(FG.snowBar, 0, this.lift * 0.9 - 3.0 * down - w, 0.2 * down); F.shift(FG.n, -0.4 * down, this.lift - 4.5 * down + w * 0.7, 0); F.shift(FG.snowN, -0.4 * down, this.lift - 4.5 * down + w * 0.7, 0); }
    // the drum turns, the rope runs
    if (k.crank && k.hears('手') === 'グル') { const a = -this.p.ctx.time * 3.6; shed.drum.rotation.z = a; pr.turnHandle(a); }
    if (dt > 0 && (shed.lit || this.shown)) { this.shown = shed.lit; for (let j = 0; j < this.labels.length; j++) { const l = this.labels[j], o = Math.max(0, Math.min(1, (shed.light(l.x, P.drawers.y, P.drawers.z) - 0.30) * 2.2)), z = shed.drawers[l.k].position.z; for (let i = 0; i < l.i.length; i++) { m.marks.setOpacity(l.i[i], o); if (z !== l.z) { LP[0] = l.x + (i - 1) * 0.37; LP[1] = P.drawers.y - 0.46 + 0.53; LP[2] = z + 0.372; m.marks.place(l.i[i], LP, LQ, 0.38); } } l.z = z; } }
    // now and then a spark of red, high up in the dark. Something is waiting there
    if (dt > 0 && this.is('bark') && !this.is('box')) { const t = (ctx.time - this.ember0) % 6.4; if (t < this.emberT && ctx.time - this.ember0 > 6) audio.sfx('heart', { pitch: -5, gain: this.up ? 0.5 : 0.18, pan: this.up ? 0 : 0.6 }); this.emberT = t; const a = this.up && !this.sure ? 0 /* (heard, not seen: up here she has to read) */ : t < 1.5 ? Math.exp(-t * 3.2) * Math.min(1, t * 14) + 0.7 * Math.exp(-Math.max(0, t - 0.34) * 4) * Math.min(1, Math.max(0, t - 0.34) * 14) : 0; if (a > 0.004 || this.ember > 0) { const k = a * (ctx.time - this.ember0 < 6 ? 1 : 0.5); this.p.L.set(GL.shed, k * 3.0); shed.ember(Math.min(1, k * 1.25)); this.emberLight.at(P.drawers.heart - 2.0, 1.45, P.shed.z1 + 0.1).set(k < 0.02 ? 0 : k * 1.3); this.ember = a > 0.004 ? 1 : 0; } } else if (this.ember) { this.ember = 0; this.p.L.set(GL.shed, 0); shed.ember(0); this.emberLight.set(0); }
    if (this.heart) { this.arms(v); pr.heart.position.lerp(v, 1 - Math.exp(-dt * 18)); pr.heart.rotation.y = h.yaw; }
    // the grid of his mouth is a stove as soon as there is a sound in it
    { const on = !this.is('hollow') && !this.is('beats') && k.hears('口') !== null; if (on) this.mouthLight.at(m.at.mouth.x, m.at.mouth.y + 0.1, m.at.mouth.z + 0.7).set(0.62 + 0.3 * Math.abs(Math.sin(ctx.time * 4.7))); else this.mouthLight.set(0); } this.guide.update(dt);
    // in the silence: her own heart, every four seconds
    if (this.still >= 0 && !this.is('beats') && !this.busy) { this.still += dt; if (this.still > 2.2 && !this.close) { this.close = true; if (ctx.cam.shot === shots.hush) void ctx.cam.play('own', 4); } if (this.still > 2.4) { this.beatT -= dt; if (this.beatT <= 0 && so.held?.s !== 'ドキ') { this.beatT = 3.8; this.own = true; void this.whisper(); } } }
    m.breath += ((so.held && so.held.s !== 'ドキ' && this.free ? 1 : 0) - m.breath) * (1 - Math.exp(-dt * 5));
    // nobody moves for a long time: then one can hear the snow. シンシン
    if (this.busy || Math.abs(h.pos.x - this.was.x) + Math.abs(h.pos.z - this.was.z) > 0.01) { this.rest = 0; this.was.copy(h.pos); } else this.rest += dt;
    if (this.rest > 20 && !this.up) { this.flakeT -= dt; if (this.flakeT <= 0) { this.flakeT = 0.42; const i = this.flake++, a = i * 2.399; so.letter(i % 2 ? 'ン' : 'シ', 'シン', 'rise', [h.pos.x + ((i * 0.618) % 1 - 0.5) * 16, 6.9, h.pos.z - 1.5 + 2.5 * Math.sin(a)], { vy: -0.62, size: 0.27, life: 9.5, r: 0.5, a }); if (i === 6) this.p.g.once('shin', () => { audio.cue('secret'); this.p.g.confirm('シンシン', 'snow', { quiet: true }); }); } }
    void chika; void land; void this.noteWatch;
  }
  /** The camera has come close to the two hearts. */ private close = false;
  private sinkK = 0; private ember = 0; private ember0 = 0; private emberT = 0; private shown = true;
  private async whisper(): Promise<void> { const { ctx, so } = this.p, w = so.make('ドキ', false, this.meAt, 0.05); audio.sfx('heart', { pitch: 6, gain: 0.5 }); await ctx.tween(0.4, (t) => { w.pos.copy(this.meAt); w.pos.y += 0.86 * t; w.pos.z += 0.25; w.size = 0.05 + 0.37 * t; }, ease.back); await ctx.tween(1.5, (t) => { w.pos.copy(this.meAt); w.pos.y += 0.86 + 0.40 * t; w.pos.z += 0.25; w.size = 0.42 * (1 - 0.12 * t); w.roll = Math.sin(t * 5) * 0.1; }, ease.linear); await ctx.tween(0.45, (t) => { w.size = 0.37 * (1 - t); w.pos.y += 0.004; }); if (w.state === 'air') so.free(w); }

  // ───────────────────────────────────────── help

  /** The fox by accident: a pair of this sound for her arms, or, when she has it, into the socket. */
  private async bring(s: Four, where: Socket): Promise<void> { const { so } = this.p, h = so.held; if (this.up) { await this.ride(); return; } if (h && h.s === s && h.two) { await this.her.walkTo([P.step[0], P.step[2]]); await this.socket(where); return; } if (h) void so.drop(so.let()!); const at = SRC[s] === 'taro' ? this.p.taro.pos : this.p.src.at[SRC[s] as 'barrel'].mouth, w = so.make(s, true, at, 0.2); this.colour(s, at instanceof Vector3 ? [at.x, 0.6, at.z] : at); this.busy = true; await so.catch(w); this.busy = false; if (s === 'ワン') this.mark('two'); this.widen(); }
  private hints(): void {
    const { g, m, taro, src, chika } = this.p, arms = (s: Four): boolean => this.p.so.held?.two === true && this.p.so.held.s === s, open = (n: Need) => (): boolean => this.free && this.need === n, M = (s: Where): { pos: Vector3 } => ({ pos: m.at[s] }), T = { pos: taro.pos, lift: 0.5 }, so_ = this.p.so;
    g.hint({ id: 'bark', about: { verb: 'catch a sound, double it, give it to a part of the body', needs: 'a dog that barks twice; two hooks; 口 from the gate', kanji: '口', funny: 'a puppy eye as big as a wheel' }, open: open('bark'), goal: () => (arms('ワン') ? 'goal.3-3.mouth' : 'goal.3-3.a'), look: () => (arms('ワン') ? { at: M('口'), thing: 'hole for a mouth' } : { at: T, thing: 'tin dog' }), think: () => (arms('ワン') ? null : { a: T, aName: 'dog’s mouth', b: M('口'), bName: 'third hole in the robot’s chest' }), /* (with a sound in her arms the talk is about the hole it goes into, and the dog has peace) */ sign: () => (so_.held?.two || this.is('two') ? '口' : null), show: () => this.bring('ワン', '口') });
    g.hint({ id: 'heap', about: { verb: 'the same, with another part', needs: 'something heavy that rolls; 手; the long arm that lies beside the heap', kanji: '手', funny: 'the arm sprays snow all over her' }, open: open('heap'), goal: () => (arms('ゴロ') ? 'goal.3-3.hand' : 'goal.3-3.b'), look: () => (arms('ゴロ') ? { at: M('手'), thing: 'hole for a hand' } : { at: [P.heap[0] - 2.2, 1, P.heap[2] + 1], thing: 'heap of snow' }), think: () => (arms('ゴロ') ? null : { a: src.at.barrel.mid, aName: 'barrel', b: M('手'), bName: 'first hole in the robot’s chest' }), sign: () => '手', show: () => this.bring('ゴロ', '手') });
    g.hint({ id: 'handle', about: { verb: 'pick up', needs: 'a dog that digs because somebody barked back', funny: 'he digs until only his tail is left' }, open: open('handle'), look: () => ({ at: { pos: this.p.pr.handleAt }, thing: 'thing the dog has found' }), show: async () => { await this.her.walkTo([this.p.pr.handleAt.x - 0.5, this.p.pr.handleAt.z + 0.3]); await this.takeHandle(); } });
    g.hint({ id: 'peg', about: { verb: 'put together', needs: 'a handle with a square hole; a square peg beside a rope', funny: 'the fox tries the handle on, too' }, open: open('peg'), look: () => ({ at: P.crank, thing: 'square thing on the shed' }), show: async () => { await this.her.walkTo([P.crank[0] - 0.75, P.crank[2] + 0.95]); await this.putHandle(); } });
    g.hint({ id: 'light', about: { verb: 'the same, with a sign nobody has explained', needs: 'sparkle; a black shed; 目, the only mark that is left, and the line to it on the drawing', kanji: '目', funny: 'a toothpaste smile' }, open: open('light'), goal: () => (arms('キラ') ? 'goal.3-3.eye' : 'goal.3-3.e'), look: () => (arms('キラ') ? { at: M('目'), thing: 'hole for an eye' } : { at: [12, 4, -4], thing: 'black shed' }), think: () => (arms('キラ') ? null : { a: src.at.ice.mid, aName: 'lamp in the ice', b: M('目'), bName: 'middle hole in the robot’s chest' }), sign: () => (g.knows('目') ? null : '目'), show: () => this.bring('キラ', '目') });
    g.hint({ id: 'turn', about: { verb: 'the same, with a tool', needs: 'turning; 手; the handle on its peg; a rope over two wheels', kanji: '手', funny: 'an eye that gets dizzy' }, open: open('turn'), goal: () => (arms('グル') ? 'goal.3-3.crank' : 'goal.3-3.f'), look: () => (arms('グル') ? { at: M('手'), thing: 'hole for a hand' } : { at: [P.lift[0], 1, P.lift[2]], thing: 'lift' }), think: () => (arms('グル') ? null : { a: src.at.wheel.mid, aName: 'wind wheel', b: P.crank, bName: 'handle' }), sign: () => '手', show: () => this.bring('グル', '手') });
    g.names({ 'goal.3-3.g': [P.drawers.coat, P.drawers.y + 0.95, P.drawers.z] }); // (over all three of them: which one it is she has to read)
    g.hint({ id: 'drawer', about: { verb: 'read', needs: 'ノート and コート, so ハート; a heart-shaped hollow with a worn 心', kanji: '心', funny: 'a coat that walks about' }, open: open('drawer'), goal: () => (this.up ? 'goal.3-3.g' : 'goal.3-3.lift'), look: () => ({ at: this.up ? [this.sure ? P.drawers.heart : P.drawers.coat, P.drawers.y, P.drawers.z] : [P.lift[0], 1, P.lift[2]], thing: this.up ? (this.sure ? 'last drawer' : 'row of drawers') : 'lift' }), /* (its first help points at all three) */ think: () => ({ a: M('心'), aName: 'hole where a heart would be', b: [P.drawers.heart, P.drawers.y, P.drawers.z], bName: 'last drawer' }), sign: () => '心', act: (n) => { if (this.up && n === 2) this.helped = true; return this.up || n === 2 ? false : undefined; }, show: async () => { if (!this.up) { await this.her.walkTo([P.lift[0], P.lift[2] + 1.2]); await this.ride(); } else { await this.her.walkTo([P.drawers.heart, GALLERY.z1 - 0.5]); await this.drawer('heart'); } } });
    g.hint({ id: 'hollow', about: { verb: 'carry', needs: 'a heart; the hollow of the same shape', kanji: '心', funny: 'every other sound bounces off it' }, open: open('hollow'), look: () => ({ at: M('心'), thing: 'hole where a heart would be' }), show: async () => { if (this.up) await this.ride(); else { await this.her.walkTo([P.step[0], P.step[2]]); await this.chest(); } } });
    g.hint({ id: 'beat', about: { verb: 'double, for the last time', needs: 'ドキッ has a hook, too; two hearts in the notebook; one of them is a person', kanji: '心', funny: 'one beat and one bark: half a dog’s heart' }, goal: () => (this.p.so.held?.s === 'ドキ' ? 'goal.3-3.mine' : 'goal.3-3.i'), open: () => this.free && this.need === 'beat' && this.still >= 0, look: () => (this.p.so.held?.s === 'ドキ' ? { at: M('心'), thing: 'heart of the robot' } : { at: { pos: this.meAt }, thing: 'front of your coat' }), think: () => (this.p.so.held?.s === 'ドキ' ? null : { a: M('心'), aName: 'quiet heart', b: { pos: this.meAt }, bName: 'one that is not quiet' }), act: async (n) => { if (n === 1) { const f = g.fox.body; await f.walkTo(this.her, { near: 0.5 }); f.lookAt(this.her); await f.play('listen'); return true; } await chika.walkTo([P.step[0] + 1.1, P.step[2] + 0.4] as unknown as V2); void chika.play('look'); chika.settle('talk'); await this.p.ctx.wait(1.6); chika.settle('droop'); return true; }, show: async () => { if (this.p.so.held?.s !== 'ドキ') { this.own = true; await this.ownBeat(); } else { await this.her.walkTo([P.step[0], P.step[2]]); await this.chest(); } } });
    void chika; void shots;
  }

  // ───────────────────────────────────────── coming back

  restore(): void {
    this.ears(); const { ctx, F, k, so, taro, pr, chika } = this.p, r = ctx.reveal; r.set(C.chika, 1); r.set(C.litChika, 1); /* she has had her light since III-1: it is the only one here */ for (const [id, c] of [['taro', C.taro], ['barrel', C.barrel], ['wheel', C.wheel], ['ice', C.ice]] as const) r.set(c, this.is(`heard.${id}`) ? 1 : 0); for (const w in WAKES) if (this.is(w)) for (const c of WAKES[w as keyof typeof WAKES]) r.set(c, 1); this.p.src.stay = this.is('heard.ice'); pr.heart.visible = pr.ball.visible = false; F.how(FG.heap, 1.9, -1, 0, 1); F.how(FG.robot, 0.9, 0.7, 8, 1.5); F.how(FG.arm, 0.7, 0.6, 7, 1.4);
    if (!this.is('bark')) { k.settle('off'); this.stencil(0); for (const s of SOCK) { const w = String(ctx.flags.get(`${ctx.id}.sock.${s}`) ?? ''); if (w && w !== 'false') { so.set(s, w as Four); if (s !== '手') k.sound(s, w as Four); } } this.aim(); return; }
    F.gone(FG.robot, FG.arm); k.settle('sit'); this.stencil(1); taro.place([P.robot[0] - 2.4, 0, P.robot[2] + 4.7], 0.5); if (this.is('dug') && !this.is('handle')) pr.handleRest([P.robot[0] - 1.2, 0.12, P.robot[2] + 4.65]); if (!this.is('dug')) { this.mark('dug'); pr.handleRest([P.robot[0] - 1.2, 0.12, P.robot[2] + 4.65]); } if (this.is('peg')) pr.handleRest('peg'); else if (this.is('handle')) pr.handleRest(null);
    if (this.is('heap')) { F.gone(FG.heap); this.heapBlock.on = false; this.way.on = true; pr.ball.visible = false; pr.snowman(false); } if (this.is('beats')) return;
    if (this.is('hollow')) { k.heart = 1; this.sinkK = 1; this.silent(); void chika; void ctx.opened.then(() => { void ctx.cam.play('hush', 2); }); return; }
    for (const s of SOCK) { const w = String(ctx.flags.get(`${ctx.id}.sock.${s}`) ?? ''); if (w && w !== 'false') { so.set(s, w as Four); k.sound(s, w as Four); } } this.aim(); if (this.is('kept') && so.plug.手?.s !== 'グル') { const w = this.kept = so.make('グル', true, this.keptAt, 0.6); w.state = 'snow'; w.roll = 0.14; void ctx.opened.then(() => this.recall()); } if (this.is('box')) { this.heart = true; pr.heart.visible = true; this.her.settle('carry'); this.arms(pr.heart.position); }
  }
}
const WAKES = { 'heard.taro': [C.plan], two: [C.scrap], bark: [C.scrap], heap: [C.heap], lit: [C.shed, C.lift] } as const;
/** Where a word lies that has been pushed out of its hand; the signs that are light. */
const KEPT: V3 = [P.robot[0] + 2.7, 0, P.robot[2] + 4.5], BRIGHT: readonly string[] = ['光', '明', '日'], spot = { x: 0, y: 0 };
const w3 = new Vector3(), LP: [number, number, number] = [0, 0, 0], LQ: [number, number, number, number] = [0, 0, 0, 1];
export const LABEL = { note: 'ノート', coat: 'コート', heart: 'ハート' } as const;
const crankAt: V3 = (() => { const c = Math.cos(-P.robotYaw), s = Math.sin(-P.robotYaw), x = P.crank[0] - P.robot[0], z = P.crank[2] + 0.35 - P.robot[2]; return [(x * c + z * s) / P.robotS, P.crank[1] / P.robotS + 1.8, (-x * s + z * c) / P.robotS]; })();
const onF = (p: V3, x: number, z: number): V2 => { const c = Math.cos(P.planYaw), s = Math.sin(P.planYaw); return [p[0] + x * c + z * s, p[2] - x * s + z * c]; };
void game;
export type { Mesh };
