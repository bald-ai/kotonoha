/**
 * What happens on the summit, in order. docs/acts/act4.md §3.4, docs/STORY.md §1.5.
 *
 *   E0 met      three backs, three waves, three shaken heads        E1 fire     three people say the same thing to nobody
 *   E2 kin      two labels with a hole, and his mother              E3 bridge   one plank on two stones
 *   E4 kotoba   somebody has to begin                               E5 done     one tag left  ->  IV-4 goes on in the same picture
 *
 * Everything that has happened is a flag (a4s3.fire ...). restore() builds the evening from the flags alone, so any reload fits.
 * Pieces are carried over the head: click a piece = up, click the stand = down. Nothing can be lost: what is put down elsewhere goes home.
 *
 * Two kinds of things happen here. A show() has the picture and her hands: only the moment itself, a few seconds. What people do about it afterwards is meanwhile(): they turn round, eat, laugh,
 * talk, one thing after the other, and she can walk and click the next thing while they are at it (28 December: two thirds of this evening her hands had been tied).
 */
import { Quaternion, Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { LOOPS } from '../audio/names.ts';
import { CH, type Courier } from '../chars';
import type { Actor } from '../core/actor';
import type { Shot } from '../core/camera';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { game, stage, type Stage } from '../game';
import { legs } from '../game/legs';
import { EMPTY, type Sheet } from '../game/sheets';
import { str, type StrId } from '../game/strings';
import { fx } from '../fx';
import { ink } from '../ink/app';
import { ONE_CHIP, ONE_STONE } from '../lang';
import { lerp, type V3 } from '../kit/geo';
import type { Elder } from './a4s3-cast';
import { ditchAt, GATE, land, PLANK, POOL_Y, polar, RACK, RING, SEATS, SPRING, DITCH, type Who } from './a4s3-place';
import { mute, type Now } from './a4s3-mute';
import { teach, type Piece } from './a4s3-pieces';
import { apart, BESIDE, CHAN, CUPS, hollow, KETTLE, PLANK_Y, POLE_AT, SACK, tagFull, TEA, TENT_AT, type Fireside } from './a4s3-set';
import { Cuts, fitting, RACK_STAND, TIN, type TinName } from './a4s3-things';

type Kind = 'stone' | 'slat' | 'lamp';
/** One word, three ways to write it, and whose way it is. */
const FIRE: Readonly<Record<string, string>> = { stone: '火', slat: 'ひ', lamp: 'ヒ' }, OWNER = { stone: 'koishi', slat: 'nagi', lamp: 'beru' } as const;
/** How high it burns with none, one and two of them. */
const SPARK = [0, 0.26, 0.46] as const;
const D = Math.PI / 180;
const v = new Vector3();
/** Where she puts her feet for things. */
const STAND = { nagi: [2.72, 1.35], beru: [-2.05, 0.30], hammer: [-2.85, -2.65], spring: [6.45, -2.35], a: [3.55, 3.45], cup: [1.55, 3.1], kettle: [-0.25, 3.35] } as const satisfies Record<string, readonly [number, number]>;
/** Out in front of the stand again, where every picture sees her: beside the sign that has just flown past her, or on the side of the fire. */
const OUT = { sign: [-3.72, 2.12], fire: [RACK_STAND[0], RACK_STAND[2]], side: [-2.75, 2.35] } as const satisfies Record<string, readonly [number, number]>;
/** In front of Beru, her back to him. */
const LAP: V3 = [-2.36, 0, -1.62];
/** The last places, agreed with IV-4. */
export const LAST = { her: [-1.95, 0, 2.55] as V3, herYaw: -140 * D, fox: [-1.15, 0, 3.15] as V3, foxYaw: 30 * D };

/** Small leaves behind the line of the strip, one for each thing that is asked for (src/ui/tell.ts). */
const many = (of: number, done: () => number, when: () => boolean = () => true): object => ({ count: () => (when() ? { of, done: done() } : null) });

export class Evening {
  readonly g: Stage;
  /** Shows that are running. While there is one, things wait. */
  private shows = 0;
  private carrying = false;
  private readonly slots = new Map<string, Piece>();
  private readonly cuts: Cuts;
  private readonly say: { nagi: ReturnType<Stage['speaker']>; beru: ReturnType<Stage['speaker']> };
  private readonly her: Courier;
  private misses = 0;
  private shot = '';
  /** A twig right before the lens. Only the arrival has it. */
  twig: Mesh | null = null;
  /** Into the upper left corner of the picture as it is now, whatever shape the window has. */
  private hangTwig(): void {
    const t = this.twig, c = this.ctx.cam, { width: w, height: h } = this.ctx.app, tall = w < h * 0.85; if (!t) return;
    const d = tall ? 14 : 5.96, up = Math.tan((c.cam.fov / 2) * D) * d, half = (up * w) / h; t.position.copy(c.cam.position).addScaledVector(c.fwd, d).addScaledVector(c.right, -half + (tall ? 0.6 : 0.27)).addScaledVector(c.up, up * (tall ? 0.80 : 0.77)); t.visible = true;
  }
  private plankUp: ReturnType<SceneCtx['nav']['area']>;

  constructor(readonly ctx: SceneCtx, readonly f: Fireside) {
    const g = this.g = stage(ctx, { warm: '火日水女箸橋言葉手紙犬花心', card: 'later' }), { three } = f; g.full = () => !!this.held || this.carrying; this.her = ctx.player as Courier; teach(this.her);
    this.cuts = new Cuts(ctx, f.writing, [[-0.26, 0, 2.74]], CHAN.koishi);
    this.say = { nagi: g.speaker({ id: 'nagi', name: 'Nagi', folk: 'river', at: { pos: three.nagi.pos, lift: 1.62 } }), beru: g.speaker({ id: 'beru', name: 'Beru', folk: 'lantern', at: { pos: three.beru.pos, lift: 1.80 } }) };
    this.plankUp = this.floors(); this.things(); this.outlines(); this.hints();
    legs(ctx, { far: 4.2, run: 4.2, when: () => !this.carrying });
    ctx.onUpdate((dt) => this.update(dt));
  }
  private is(n: string): boolean { return this.g.is(n); }
  /** Which part of the evening it is. */
  get part(): 0 | 1 | 2 | 3 | 4 | 5 | 6 { return this.is('done') ? 6 : this.is('kotoba') ? 5 : this.is('bridge') ? 4 : this.is('kin') ? 3 : this.is('fire') ? 2 : this.is('met') ? 1 : 0; }
  private get free(): boolean { return this.shows === 0; }
  private get held(): Piece | null { return this.f.pieces.held; }

  // ─────────────────────────────────────────────────────────── floor and camera

  private floors(): ReturnType<SceneCtx['nav']['area']> {
    const n = this.ctx.nav, c = Math.cos(PLANK.yaw), s = Math.sin(PLANK.yaw), L = PLANK.long / 2 + 0.25, at = (x: number, z: number): [number, number] => [PLANK.mid[0] + x * c + z * s, PLANK.mid[2] - x * s + z * c];
    n.area([[-10.6, 6.6], [-6, 8], [1.6, 7.6], [3.2, 5.4], [3.85, 3.4], [4.75, 1.3], [5.6, -0.5], [6.55, -1.7], [6.9, -2.45], [6.1, -4.0], [2, -4.5], [-4, -4.3], [-8, -2.7], [-11.2, 0]], land);
    n.block([[RACK.at[0] - 0.75, RACK.at[2] - 0.28], [RACK.at[0] + 0.75, RACK.at[2] - 0.32], [RACK.at[0] + 0.78, RACK.at[2] + 0.22], [RACK.at[0] - 0.72, RACK.at[2] + 0.30]]);
    for (const { deg } of Object.values(SEATS)) n.block(Array.from({ length: 14 }, (_, i): [number, number] => { const a = (deg + (i < 7 ? -39 + i * 13 : 39 - (i - 7) * 13)) * D, r = i < 7 ? RING.outer : RING.inner; return [Math.sin(a) * r, Math.cos(a) * r]; }));
    n.block({ x: 0, z: 0, r: 0.86 }); n.block({ x: 2.12, z: 2.30, r: 0.40 }); n.block({ x: -1.86, z: -2.75, r: 0.16 }); n.block({ x: TENT_AT.at[0], z: TENT_AT.at[2], r: 1.05 }); n.block({ x: POLE_AT[0], z: POLE_AT[2], r: 0.18 }); n.block({ x: 5.72, z: -3.30, r: 0.20 });   // her pail (the sandals stay free: with a block there nobody gets through to the water)
    const far = n.area([[5.9, 3.1], [6.6, 2.6], [9.6, 2.5], [9.8, 4.6], [6.6, 5.0], [5.6, 4.5]], land, { on: false }), up = n.area([at(-L, -0.17), at(L, -0.17), at(L, 0.17), at(-L, 0.17)], () => PLANK_Y, { on: false });
    this.far = far; return up;
  }
  private far!: ReturnType<SceneCtx['nav']['area']>;
  private bridgeOpen(on: boolean): void { this.plankUp.on = on; this.far.on = on; }
  /** The picture that belongs to where she stands and to what is going on. */
  private frame(): string {
    const p = this.her.pos;
    if (((p.x > 5.0 && p.z < 0.2) || (p.x > 4.4 && p.z < -1.4)) && !(this.carrying && this.is('me') && !this.is('me2'))) /* (out of the bath with her on her back: the man with the hammer is in the picture) */ return 'spring';   // (3.4 lay on the left edge of that very picture: in a small window nobody got out of it by clicking to the left)
    if (this.part === 4 && this.is('cups') && !this.is('tea') && Math.hypot(p.x - TEA[0], p.z - TEA[2]) < 1.7) return 'tea';
    if (this.part === 3 && p.x > 1.9 && p.z > 1.7) return 'plank';
    if (this.part === 3 && this.f.plank.visible) return 'main';   // the board, both stones and both hollows, one of them on the far bank: near the fire the ribbon spoke of a board that nobody saw
    const sits = this.part === 2 && !this.carrying && !(this.is('me') && this.is('me2'));   // the old lady waits somewhere, and she still has to be carried to the water or to the hammer
    if (p.x < -1.25 && p.z < (this.part < 3 ? 0.55 : -0.6) && this.part > 0 && !(sits && this.is('merry'))) return 'signal';   // at the lamp post and at his tin the stand would hide her
    if (sits) return 'main';   // the old lady, the courier and the steam of the spring in one picture (Alena, one box full: "I do not know where I left her")
    if (this.carrying && p.x > -1.2) return 'main';   // so that she sees the warm water from the fire
    const tall = this.ctx.app.width < this.ctx.app.height * 0.85;   // an upright picture is narrower, and she must not walk out of it; and the nearer she comes, the narrower a picture is (on the plank she stood outside)
    if (tall ? Math.hypot(p.x + 0.4, p.z - 1) < 4.2 : Math.hypot(p.x + 0.4, p.z - 1) < 5.4 && Math.abs(p.x + 0.35) < 4.5 - 0.41 * Math.max(0, p.z)) return 'ring';
    return 'main';
  }
  private quietCam = false;
  /** (scene time) the picture stays where it is until then: something is on its way in it that she should see. */
  private stay = 0;
  private cam(shot: string, s = 1.8): Promise<void> { this.shot = shot; if (s === 0) { this.ctx.cam.cut(shot as unknown as Shot); return Promise.resolve(); } return this.ctx.cam.play(shot as unknown as Shot, s); }

  // Pressing a piece and letting go somewhere else means: take this there.
  private pressed = false; private grab = false; private px = 0; private py = 0; private letGo = false; private asks = 0; private onto: string | null = null; private dx = 0; private dy = 0;
  private drag(): void {
    const c = this.ctx, n = c.app.input;
    if (n.down && !this.pressed) { this.pressed = true; this.px = n.x; this.py = n.y; this.letGo = false; this.grab = this.free && !!c.items.pick(n.x, n.y, c.cam, n.touch)?.id.startsWith('piece:'); } else if (!n.down && this.pressed) { this.pressed = false; if (this.grab && Math.hypot(n.x - this.px, n.y - this.py) > 40) { this.letGo = true; this.asks = 0; this.dx = n.x; this.dy = n.y; this.onto = this.under(n.x, n.y); } this.grab = false; }
    if (!this.letGo || !this.held || !this.free || n.locked) return;
    // (the stand takes a piece only from the moment she holds it, and that is one picture later: ask again until something answers, for a second)
    const i = this.onto ? c.items.get(this.onto) : c.items.pick(this.dx, this.dy, c.cam, n.touch); if (i?.active && !i.id.startsWith('piece:')) { this.letGo = false; void c.app.use(i); } else if ((this.asks += 1) > 60) this.letGo = false;
  }
  /** What did she let go over? Asked at once: the picture moves while she fetches the piece. The gold of a place means the place. */
  private under(x: number, y: number): string | null { if (this.overRack(x, y)) return 'rack'; const id = this.ctx.items.pick(x, y, this.ctx.cam, this.ctx.app.input.touch)?.id; return id && !id.startsWith('piece:') && id !== 'fox' ? this.golden.get(id) ?? id : null; }
  private readonly golden = new Map<string, string>();
  private overRack(x: number, y: number): boolean { const o = new Vector3(), d = new Vector3(), m = new Vector3(RACK.at[0], 0.95, RACK.at[2]); this.ctx.cam.ray(x, y, o, d); d.normalize(); return o.addScaledVector(d, m.clone().sub(o).dot(d)).distanceTo(m) < 1.0; }
  private readonly back = new Vector3();
  private update(dt: number): void {
    this.drag(); this.holding(dt); this.outline();
    if (this.free && this.part > 0 && !this.ctx.behind && this.ctx.time >= this.stay) { const want = this.frame(); if (this.quietCam && want === 'ring') { /* the three have the picture for a moment */ } else if (want !== this.shot) { this.quietCam = false; void this.cam(want, 1.9); } }
    if (this.carrying) {
      const h = this.her, m = this.f.mum.mesh, s = Math.sin(h.yaw), c = Math.cos(h.yaw), bob = Math.abs(Math.sin((h.walked / h.stride) * Math.PI)) * 0.03 * h.gait;
      this.back.set(h.pos.x - s * 0.24, h.pos.y + h.air + 0.36 + bob, h.pos.z - c * 0.24); m.position.copy(this.back); m.rotation.set(0.20, h.yaw, Math.sin((h.walked / h.stride) * Math.PI) * 0.05 * h.gait);
      const to = this.whereTo(); if (to) { const dx = to[0] - h.pos.x, dz = to[2] - h.pos.z, l = Math.hypot(dx, dz) || 1, k = (1 - h.gait) * (0.05 + 0.05 * Math.sin(this.ctx.time * 2.4)) + 0.34 * this.urge; m.quaternion.premultiply(this.tilt.setFromAxisAngle(this.back.set(dz / l, 0, -dx / l), k)); }
    }
    { const { mesh: m, towel: T } = this.f.mum; if (T.visible) { T.position.copy(this.back.set(0, 0.866, 0.048).applyEuler(m.rotation)).add(m.position); T.rotation.copy(m.rotation); T.rotation.x += 0.14; } }   // whoever wants a bath has the cloth on her head already
  }
  private readonly tilt = new Quaternion(); private urge = 0;
  /** Where somebody on her back wants to go: into the warm water, and then to the man with the hammer. */
  private whereTo(): V3 | null { const b = this.f.three.beru.pos; return !this.is('me') ? SPRING.at : !this.is('me2') ? [b.x, b.y, b.z] : null; }
  /** She leans over to where she wants to go, and says so. */
  private async lean(): Promise<void> { if (!this.whereTo()) return; audio.sfx('say', { who: 'stone', pitch: 4, gain: 0.6 }); await this.ctx.tween(1.5, (k) => { this.urge = Math.sin(k * Math.PI) * (1 + 0.25 * Math.sin(k * 16)); }, ease.linear); this.urge = 0; }
  /** She holds one of the two stones that the plank wants to lie on. */
  private get bedding(): boolean { return this.part === 3 && (this.held?.id === 'chop' || this.held?.id === 'bridge'); }
  /** Where what she holds is, and where it belongs: both can be clicked to put it down. */
  private readonly inHand = { pos: new Vector3() }; private readonly itsPlace = { pos: new Vector3() }; private beat = 0;
  /** The two hollows can be seen while a plank lies about, and call as long as she holds a stone for them. */
  private holding(dt: number): void {
    const p = this.held, three = this.part === 3; if (p) { this.inHand.pos.copy(p.pos); this.itsPlace.pos.set(...p.home.at); }
    for (const k of ['a', 'b'] as const) this.f.dents[k].visible = three && !this.at(k);
    if (!this.bedding || !this.free) { this.beat = 0.3; return; } if ((this.beat -= dt) > 0) return; this.beat = 1.5;
    for (const k of ['a', 'b'] as const) if (!this.at(k)) { const [x, , z] = PLANK[k]; fx.ring([x, land(x, z) + 0.03, z], { size: 0.62, quiet: true }); }
  }
  /** A show: nobody can walk or click, she can skip it. */
  private async show(fn: () => Promise<void>): Promise<void> { this.shows++; if (this.tapping) { this.tapping = false; this.f.three.put('beru'); } game.ui.dismiss(); try { await this.ctx.cutscene(fn, { skip: true }); } finally { this.shows--; } }

  private going: Promise<void> = Promise.resolve();
  /** What they do beside her, one thing after the other. Everything that has to be true is a flag already, so it may be closed or overtaken at any moment. */
  private meanwhile(fn: () => Promise<void>): void { const c = this.ctx; this.going = this.going.then(() => (c.gone || this.part >= 6 ? undefined : fn())); }
  /** They are where they belong again (or have had time enough for it). */
  private async settled(most = 2.5): Promise<void> { await Promise.race([this.going, this.ctx.wait(most)]); }

  // ─────────────────────────────────────────────────────────── things to use

  private things(): void {
    const { ctx, f } = this, P = f.pieces;
    for (const p of P.list) {
      const rackish = (): boolean => p.where.startsWith('rack'), me = p.id.startsWith('me') || p.id.startsWith('toy');
      ctx.interact({ id: `piece:${p.id}`, at: p, lift: 0.2, r: 0.31, near: me ? 1.3 : 0.95, priority: 0.35, sign: p.glyph, when: () => this.free && this.part > 0 && p.show > 0.5 && (p.where === 'home' || rackish() || ((p.where === 'a' || p.where === 'b') && !this.sliding)) && !this.fixed(p) && !(this.held && rackish() && this.held.stuff !== p.stuff), use: () => this.take(p) });
    }
    // what she holds can be put down again: a click on it, or on the place where it stood (or beside it), and it stands there. Dragged out of her hands it goes where it is let go
    ctx.interact({ id: 'piece:held', at: this.inHand, lift: 0.2, r: 0.31, remote: true, pointer: true, quiet: true, when: () => this.free && !!this.held && ctx.time - this.took > 0.7, use: async () => { const n = ctx.app.input, x = n.x, y = n.y; await ctx.until(() => !n.down); if (Math.hypot(n.x - x, n.y - y) <= 40) await this.putBack(); } });
    ctx.interact({ id: 'place', at: this.itsPlace, lift: 0.1, r: 0.6, near: 1.1, quiet: true, priority: -0.1, when: () => this.free && !!this.held && ctx.time - this.took > 0.7, use: () => this.putBack() });
    ctx.interact({ id: 'rack', at: [RACK.at[0], 0.95, RACK.at[2]], r: 0.95, stand: [RACK_STAND[0], RACK_STAND[2]], when: () => this.free && !!this.held && this.fits(this.held), use: () => this.put() });
    // two halves of the hollow, when a word needs two stones
    for (const i of [0, 1] as const) { const at = fitting('stone', i, 2).at; ctx.interact({ id: `rack:${i ? 'right' : 'left'}`, at: [at[0], at[1] + 0.2, at[2]], r: 0.30, priority: 0.5, stand: [RACK_STAND[0], RACK_STAND[2]], when: () => this.free && !!this.held && this.two && this.fits(this.held), use: () => this.put(i) }); }
    const self = this; ctx.interact({ get remote() { return self.carrying; } /* (who clicks the lady on her back does not make her look for the lady behind her) */, id: 'mother', at: f.mum.mesh, lift: 0.45, r: 0.46, near: 1.0, priority: 0.2, sign: '女', when: () => this.free && this.part === 2 && !this.held, use: () => (this.carrying ? this.lean() : this.lift()) }); // (a second click used to put her down, and Anna picked her up and put her down for two minutes)
    ctx.interact({ id: 'spring', at: [SPRING.at[0] - 0.3, 0.35, SPRING.at[2] + 0.2], r: 1.0, stand: STAND.spring, when: () => this.free && this.part >= 2 && this.part < 5 && (this.carrying || (this.part === 2 && !this.is('me')) || (this.held?.stuff === 'stone' && this.part > 2)), use: () => (this.carrying ? this.bathe() : this.part === 2 ? this.dip() : this.toy('spring')) });
    for (const who of ['nagi', 'beru'] as const) {
      const t = f.tins[who], c = TIN[who]; ctx.interact({ id: `tin:${who}`, at: [t.at[0], t.at[1] + c.h * 0.6, t.at[2]], r: c.w * 0.55, stand: STAND[who], priority: 0.25, sign: who === 'nagi' ? 'あ' : 'リークリスマス', when: () => this.free && this.part === 2 && t.open === 0, use: () => this.tin(who) });
    }
    const tap = (): boolean => this.carrying || this.beside() || (this.held?.stuff === 'stone' && this.part > 2 && this.part < 5);
    for (const [who, e] of f.three.list) ctx.interact({ id: `elder:${who}`, at: e, lift: who === 'koishi' ? 0.35 : 0.95, r: who === 'koishi' ? 0.36 : 0.5, near: who === 'koishi' ? 2.1 : 1.6, get stand() { return who !== 'beru' ? undefined : tap() ? STAND.hammer : STAND.beru; } /* (behind the stand only when he has something to tap) */, priority: who === 'beru' ? 0.1 : 0, when: () => this.free && this.part < 6, use: () => (this.part === 0 ? this.hello() : who === 'beru' && tap() ? (this.carrying || this.beside() ? this.hammer() : this.toy('hammer')) : this.poke(who, e)) });
    for (const k of ['a', 'b'] as const) { const h = hollow(k); ctx.interact({ id: `hollow:${k}`, at: [h.at[0], h.at[1] + 0.15, h.at[2]], r: 0.42, stand: STAND.a, priority: 0.7 /* before the fox, who likes to sit there, also while he shows something */, when: () => this.free && this.part === 3 && !this.at(k) && (this.held?.id === 'chop' || this.held?.id === 'bridge'), use: () => this.bed(k) }); }
    ctx.interact({ id: 'plank', at: f.plank, lift: 0.1, r: 0.75, stand: STAND.a, priority: 0.1, sign: 'はし', when: () => this.free && this.part === 3 && f.plank.visible, use: () => this.lay() });
    ctx.interact({ id: 'kettle', at: [KETTLE[0], KETTLE[1] - 0.40, KETTLE[2]], r: 0.42, stand: STAND.kettle, priority: 0.4, when: () => this.free && this.part === 4 && this.sung && !this.is('cups') && !this.is('tea'), use: () => this.tea() });
    for (const i of [0, 1, 2, 3] as const) ctx.interact({ id: `cup:${i}`, at: f.cups[i], lift: 0.12, r: 0.32, stand: [TEA[0], TEA[2]], priority: 0.5, when: () => this.free && this.part === 4 && this.is('cups') && !this.is('tea') && !this.is(`pour${i}`), use: () => (i === 3 ? this.mine() : this.pour(i)) });
    for (const [k, r, text] of [['tent', 0.62, 'ント'], ['pole', 0.55, 'ぶくろ']] as const) { const l = f.labels[k], fits = (): boolean => this.held?.glyph === (k === 'tent' ? 'テ' : 'て'); ctx.interact({ get quiet() { return !fits(); } /* no gold dust before she has the sign for it: it is a present, not a task */, id: `label:${k}`, at: [l.at[0] + 0.3, l.at[1], l.at[2]], r, near: 1.5, priority: 0.05, sign: text, when: () => this.free && this.part > 0 && this.part < 5 && !this.is(`mend.${k}`), use: () => this.mend(k) }); }
    ctx.interact({ id: 'sack', at: [SACK[0], 0.25, SACK[2]], r: 0.34, near: 1.0, priority: 0.15, when: () => this.free && this.part >= 3 && this.part < 5, use: () => this.dig() });
    // what lies about with a sign on it: his chopsticks snap when she tries them, the tea and the supper are only there to be read
    const g = this.g, lies = (): boolean => this.part > 0 && this.part < 5; g.sign({ id: 'hashi', text: '箸', at: f.clues.hashi, size: 0.185, drawn: false, quiet: true /* (gold dust on them said 'use me', and they are no tool) */, notice: 4.5, when: lies, use: () => this.clack() }); g.sign({ id: 'caddy', text: '葉', at: f.clues.caddy, size: 0.142, drawn: false, notice: 4, when: lies }); g.sign({ id: 'ekiben', text: '箸', at: f.clues.ekiben, size: 0.15, drawn: false, notice: 5, when: lies });
    ctx.interact({ id: 'icicle', at: f.icicle, lift: -0.12, r: 0.34, stand: [RACK_STAND[0], RACK_STAND[2]], priority: 0.6, when: () => this.free && this.is('words') && !this.is('kotoba') && f.icicle.visible, use: () => this.drip() });
    ctx.interact({ id: 'drops', at: P.get('ga'), lift: 0.24, r: 0.24, stand: [RACK_STAND[0], RACK_STAND[2]], priority: 0.7, when: () => this.free && this.part === 5 && !this.is('drops') && !this.held && P.get('ga').where.startsWith('rack'), use: () => this.shake() });
    // whatever is not its turn says so (a4s3-mute.ts)
    const now: Now = this.now = { get part() { return me.part; }, get held() { return me.held; }, get carrying() { return me.carrying; }, is: (k) => me.is(k), fixed: (p) => me.fixed(p), at: (k) => me.at(k), piece: (id) => P.list.find((p) => p.id === id) }, me = this;
    for (const i of ctx.items.list) if (i.def.not === undefined) i.def.not = () => (this.free ? mute(i.id, now) : null);
  }
  /** What waits for a word up here looks as it does everywhere: a leaf is missing. The three fittings of the stand, the free half of its hollow, the gaps on two labels, two hollows in the snow. */
  private readonly waits: { readonly s: Sheet; readonly on: () => boolean; readonly call: () => boolean; readonly mid: Vector3 }[] = [];
  private outlines(): void {
    const S = this.g.sheets, put = (c: V3, size: number, yaw: number, on: () => boolean, call: () => boolean, lean = 0, like?: string, fit?: (p: Piece) => boolean, taken?: () => boolean): void => { const mid = new Vector3(...c); if (like && fit && taken) this.area(`gold:${this.waits.length}`, mid, size, () => on() && !taken(), like, fit); this.waits.push({ mid, s: S.add({ at: [c[0] - Math.sin(yaw) * Math.sin(lean) * size * 0.5, c[1] + Math.cos(lean) * size * 0.52, c[2] - Math.cos(yaw) * Math.sin(lean) * size * 0.5], shape: EMPTY, size, face: false, yaw, lean, visible: false }), on, call }); }, stand = (): boolean => !!this.held && this.fits(this.held);
    const front = (p: { at: V3; yaw?: number }, up: number, out: number): V3 => { const y = p.yaw ?? 0; return [p.at[0] + Math.sin(y) * out, p.at[1] + up, p.at[2] + Math.cos(y) * out]; };
    for (const [k, up] of [['stone', 0.19], ['slat', 0.15], ['lamp', 0.15]] as const) { const p = fitting(k); put(front(p, up, 0.10), 0.36, p.yaw ?? 0, () => this.part === 1 && !this.at(`rack:${k}0`), () => this.held?.stuff === k, 0, 'rack', (q) => q.stuff === k, stand); }
    for (const i of [0, 1] as const) { const p = fitting('stone', i, 2); put(front(p, 0.19, 0.10), 0.36, p.yaw ?? 0, () => !this.at(`rack:stone${i}`) && (this.part === 5 ? this.ready && this.is('drops') : i === 1 && this.part === 4 && this.is('tea') && !this.is('words')), stand, 0, 'rack', (q) => this.fits(q), stand); }
    for (const who of ['nagi', 'beru'] as const) { const t = this.f.tins[who], x = who === 'nagi' ? 0.115 : -0.27, y = who === 'nagi' ? 0.185 : 0.305, z = TIN[who].d / 2 + 0.05, c = Math.cos(t.yaw), s = Math.sin(t.yaw), want = who === 'nagi' ? 'me' : 'me2'; put([t.at[0] + x * c + z * s, t.at[1] + y, t.at[2] - x * s + z * c], who === 'nagi' ? 0.21 : 0.17, t.yaw, () => this.part === 2 && this.is(want) && t.open === 0, () => this.held?.id === want);
      // (the gap on the label is the tin, too, in front of the old lady who sits before it, and wherever from afar it is drawn larger than it is)
      const w = this.waits[this.waits.length - 1]; this.ctx.interact({ id: `tin:${who}:gold`, at: { pos: w.mid }, lift: 0, r: 0.15, stand: STAND[who], pointer: true, quiet: true, not: false, priority: 0.8, when: () => this.free && w.on(), use: () => this.tin(who) }); }
    for (const k of ['a', 'b'] as const) { const h = hollow(k); put([h.at[0], land(h.at[0], h.at[2]) + 0.05, h.at[2]], 0.62, 0, () => this.part === 3 && this.f.plank.visible && !this.at(k), () => this.bedding, 1.35, `hollow:${k}`, (q) => q.id === 'chop' || q.id === 'bridge', () => this.bedding); }
  }
  /**
   * Gold is where it goes: with the right thing in her hands the stand and the hollows take it, wherever on them she clicks. But the gold asks as soon as it is there, and a click on it with empty hands sent her for a
   * walk (the judge's NO in II-1, 28 December, looked for in all places). So each outline is a click area of its own: whatever would go in there stirs where it lies, and the stand says what it always says.
   */
  private area(id: string, mid: Vector3, size: number, when: () => boolean, like: string, fit: (p: Piece) => boolean): void {
    this.golden.set(id, like); this.ctx.interact({ id, at: { pos: mid }, lift: 0, r: size * 0.62, remote: true, pointer: true, quiet: true, not: false, priority: 0.3, when: () => this.free && when(), use: () => {
      const { ctx, f } = this; audio.sfx('leaf'); if (ctx.time - this.stirred > 0.8) { this.stirred = ctx.time; const l = f.pieces.list.filter((p) => p.show > 0.5 && p.where === 'home' && fit(p)); if (l.length) void f.pieces.shiver(l, 0.7); }
      const n = this.now ? mute(like, this.now) : null, say = typeof n === 'string' || Array.isArray(n) ? n as StrId | readonly StrId[] : null; if (say) game.asleep.remark(say);
    } });
  }
  private stirred = -9; private now: Now | null = null;
  private outline(): void { for (let i = 0; i < this.waits.length; i++) { const { s, on, call, mid } = this.waits[i], v2 = on(); if (s.visible) this.g.sheets.middle(s, mid); if (s.visible !== v2) { s.set({ visible: v2 }); if (v2) { s.grow = 0.01; s.touch(); void s.growTo(1, 0.45); } } if (v2) s.beckon(call()); } }
  /** The hollow has room for two stones. */
  private get two(): boolean { return this.part === 5 || (this.part === 4 && this.is('tea')); }
  /** Pieces that stay where they are. */
  private fixed(p: Piece): boolean { return p.id === 'say' || (this.part === 1 && p.where.startsWith('rack') && FIRE[p.stuff] === p.glyph) || (this.part >= 4 && p.stuff !== 'stone' && p.stuff !== 'leaf' && !p.id.startsWith('toy')) || (this.part >= 4 && (p.where === 'a' || p.where === 'b')); }
  private fits(p: Piece): boolean { return (this.part === 1 && !this.lit().includes(p.stuff)) || (this.two && (this.part === 4 ? p.id === 'leaf' : p.stuff === 'stone' && p.id !== 'toy')); }
  private at(name: string): Piece | null { return this.slots.get(name) ?? null; }
  /** The first word: which of the three ways to write it stand in their places already. */
  private lit(): readonly string[] { return (['stone', 'slat', 'lamp'] as const).filter((k) => this.at(`rack:${k}0`)?.glyph === FIRE[k]); }

  /** Where the loose pieces are, so that a reload finds them there. */
  private keep(): void { const o: string[] = []; if (this.held) o.push(`${this.held.id}=held`); for (const [k, p] of this.slots) o.push(`${p.id}=${k}`); if (this.carrying) o.push('mother=held'); store.set('a4s3.at', o.join(' ')); }
  private free1(p: Piece): void { for (const [k, q] of this.slots) if (q === p) this.slots.delete(k); }

  /** (scene time) when she picked something up: whoever clicks twice wants to have it, and not to put it down again. */
  private took = -9;
  /** Up over her head. What she had goes back where it belongs. */
  private async take(p: Piece): Promise<void> {
    const P = this.f.pieces, old = this.held; if (old) void P.back(old); if (this.carrying) await this.setDown();
    this.free1(p); P.lift(p); this.took = this.ctx.time; this.keep();
  }
  /** Out of her hands, back to where it stood. */
  private async putBack(): Promise<void> { const p = this.held; if (!p) return; await this.f.pieces.back(p); this.keep(); }
  /** Into the stand. Every piece knows its own fitting. */
  private async put(half?: 0 | 1, p = this.held): Promise<void> {
    const P = this.f.pieces; if (!p) return; this.free1(p);
    const kind: Kind = p.stuff === 'leaf' ? 'stone' : p.stuff, two = this.two && kind === 'stone', i = !two ? 0 : this.part === 5 && p.glyph === '手' ? 0 : this.part === 5 && p.glyph === '紙' ? 1 : (half ?? this.side()), name = `rack:${kind}${i}`, there = this.at(name);
    if (there) { this.slots.delete(name); void P.back(there); }
    this.slots.set(name, p);
    await P.put(p, this.pose(kind, i, two ? 2 : 1), name); this.keep();
    await this.judge(p);
  }
  /** Left or right half of the stand: where was the click? */
  private side(): 0 | 1 { const c = this.ctx, o = { x: 0, y: 0 }; c.cam.project(RACK.at[0], 0.6, RACK.at[2], o); return c.app.input.x < o.x ? 0 : 1; }
  private pose(kind: Kind, i: number, of: number): ReturnType<typeof fitting> { return fitting(kind, i, of); }

  private async judge(p: Piece): Promise<void> {
    if (this.part === 1) return this.hi(p);
    if (this.part === 4) return this.order();
    if (this.part === 5) return this.last();
  }
  /** Every one of the three is answered at once. Right: it stays, a spark jumps into the wood, and the one who writes like that looks round. The sun is "hi", too. Anything else goes home. */
  private async hi(p: Piece): Promise<void> {
    if (p.glyph === '日') return this.sun(); if (FIRE[p.stuff] !== p.glyph) return this.nope(p);
    const { ctx, f } = this, n = this.lit().length, e = f.three[OWNER[p.stuff as Kind]], a: V3 = [p.pos.x, p.pos.y + 0.2, p.pos.z + 0.1]; audio.yes(n, 3, { pan: this.g.pan({ pos: p.pos }) }); fx.gold(a, { n: 9, size: 0.8, floor: 0.1, quiet: true }); if (n === 3) return this.burn();
    void f.fire.to(SPARK[n], 0.3, 1.7).then(() => f.fire.to(SPARK[n], 0.5, 1)); audio.sfx('light', { gain: 0.6 }); fx.smoke([0, 1.0, 0]); e.lookAt(this.her); void e.play('over'); ctx.after(1.6, () => e.lookAt(null));
  }
  /** They shiver, a cold gust, and it goes back to where it lay. */
  private async nope(p: Piece): Promise<void> {
    const { ctx, f } = this; this.misses++; audio.sfx('no'); f.three.all((e) => { void e.play('shiver'); }); const w = ctx.mood.real('wind'); void ctx.mood.to({ wind: 0.9 }, 0.3).then(() => ctx.mood.to({ wind: w }, 1.4));
    await f.pieces.shiver([p], 0.45); this.free1(p); void f.pieces.back(p, 0.6).then(() => this.keep()); this.g.fox.shrug(); this.keep();
  }

  // ─────────────────────────────────────────────────────────── somebody clicks a stubborn old person

  /** The first line in the strip says: say hello. So whoever she clicks, she goes there and waves (and they have noticed her on the way). */
  private async hello(): Promise<void> { await this.her.play('wave'); }

  private pokes = 0;
  private async poke(who: Who, e: Elder): Promise<void> {
    const her = this.her, n = this.pokes++;
    e.lookAt(her);
    if (this.part >= 4) { audio.sfx('say', { who: who === 'koishi' ? 'stone' : who === 'nagi' ? 'river' : 'lantern' }); await e.play(n % 2 ? 'nod' : 'wave'); return; }
    if (n < 3 && this.part === 1 && !this.held) { // is it for you? A head is shaken. All three have been asked before they know each other's answer
      this.f.letter(her, true); her.settle('holdOut'); audio.sfx('leaf'); await this.ctx.wait(0.6); void e.play('shake'); await this.ctx.wait(1.1); this.f.letter(her, false); her.settle('stand'); void her.play('pat'); e.lookAt(null); return;
    }
    if (n % 3 === 0) { void her.play('wave'); await this.ctx.wait(0.4); audio.sfx('say', { who: who === 'koishi' ? 'stone' : who === 'nagi' ? 'river' : 'lantern', pitch: 3 }); await e.play('wave'); await e.play('over'); } else await e.play(n % 3 === 1 ? 'over' : 'shift');
    e.lookAt(null);
  }

  /** The best thing the small stone owns. They snap twice, like the beak of a heron, and he tells everybody what they are. */
  private async clack(): Promise<void> {
    const { ctx, f, g, her } = this, t = f.three.koishi; if (!this.free || this.part < 2) return; if (this.held || this.carrying) { t.lookAt(this.her); audio.sfx('say', { who: 'stone', pitch: -2 }); await t.play('shake'); t.lookAt(null); return; }
    await this.show(async () => {
      void g.fox.sit([1.95, 2.60], { speed: 4, look: f.clues.hashi }); void this.cam('table', 1.1); await her.walkTo([1.12, 2.24], { face: [0, 0, 1.95] }); void her.play('reach'); await ctx.wait(0.25); t.lookAt(her); audio.sfx('pop', { gain: 0.3 }); await ctx.tween(0.35, (k) => f.beak(0, k * 0.36), ease.back);
      for (let i = 0; i < 2; i++) { await ctx.tween(0.17, (k) => f.beak(k * 0.40, 0.36), ease.out); await ctx.tween(0.07, (k) => f.beak((1 - k) * 0.40, 0.36), ease.linear); audio.sfx('clap', { pitch: 9, gain: 0.6 }); }
      t.lookAt(null); void t.play('proud'); audio.sfx('say', { who: 'stone', pitch: 3 }); this.pulse(f.hashi, true); await ctx.wait(0.7); await ctx.tween(0.4, (k) => f.beak(0, (1 - k) * 0.36), ease.inOut); f.beak(0, 0); audio.sfx('tok', { gain: 0.3 }); await ctx.wait(1.1);
    });
  }

  // ─────────────────────────────────────────────────────────── from the flags to a picture

  /** Everything as it must be at this moment. No animation. */
  restore(): void {
    const { ctx, f } = this, P = f.pieces, n = this.part, r = ctx.reveal; this.slots.clear(); P.held = null;
    const world = n > 0 ? 1 : 0; r.set(0, world); f.place.sky.at(n === 0 ? 0 : n < 5 ? [1.1, 1.1, 1.1, 2, 2.9][n] : 5); f.place.sky.wet(n > 0 ? 1 : 0);
    r.set(ctx.ch('火'), n >= 2 ? 1 : 0); r.set(ctx.ch('女'), n >= 3 || this.is('me') ? 1 : 0); f.mum.towel.visible = n <= 2;   // the fire has given everybody back their colours, only not her: she is waiting for warm water
    r.set(ctx.ch('橋'), n >= 4 ? 1 : n >= 3 ? 1 : 0); r.set(ctx.ch('葉'), n >= 4 ? 1 : 0);
    const own = this.warmth(); for (const c of [CHAN.koishi, CHAN.nagi, CHAN.beru]) r.set(c, own);
    f.fire.set(n >= 2 ? 1 : 0); f.place.melt.value = this.melted(); f.three.turn = this.angle(); f.steam.on[2] = n >= 3 ? 0.5 : 0;
    f.three.all((e) => { e.settle(n <= 1 ? 'cold' : n < 4 ? 'sit' : 'sit'); e.cutNow = true; });
    // the presents
    if (n === 2) { const q = String(store.get('a4s3.mum') ?? '').split(' ').map(Number); if (q.length === 3 && q.every((x) => Number.isFinite(x))) { f.seat(f.mum.mesh, [q[0], q[1], q[2]], -0.05); if (q[0] > 6.6) f.steam.on[1] = 1; } }
    if (this.is('ame') || n >= 3) f.openTin('nagi', 1); if (this.is('merry') || n >= 3) f.openTin('beru', 1); if (n >= 3) f.presentsOpen();
    // pieces: who is here at this hour
    const here: readonly string[] = n <= 1 ? ['fire', 'sun', 'water', 'hi', 'mi', 'hi2', 'mi2'] : n === 2 ? [...(this.is('me') && !this.is('ame') ? ['me'] : []), ...(this.is('me2') && !this.is('merry') ? ['me2'] : [])] : n === 3 ? ['chop', 'bridge'] : n === 4 ? ['say', ...(this.is('tea') ? ['leaf'] : []), ...(this.is('words') ? ['ko', 'to', 'ha'] : [])] : n === 5 ? ['te', 'ga', 'mi3', 'te2', 'ga2', 'mi4', 'dog', 'paper', 'flower', 'water2', 'hand', 'heart', 'fire2'] : [];
    for (const p of P.list) { const on = here.includes(p.id); p.show = on ? 1 : 0; p.where = on ? 'home' : 'gone'; p.set(p.home); }
    if (n === 3) this.plankHome();
    if (n >= 4) { this.laid(); this.bridgeOpen(true); }
    if (n === 4) { this.stand('say', 'stone', 0, 1); this.sung = true; if (this.is('tea')) { this.cupsOut(); this.leafInCup(); } else if (this.is('cups')) { for (const c of f.cups) c.visible = true; for (const i of [0, 1, 2]) if (this.is(`pour${i}`)) f.steam.on[3 + i] = 0.7; this.wait4(); } if (this.is('words')) { this.stand('say', 'stone', 0, 2); this.stand('leaf', 'stone', 1, 2); this.wordSlats(); f.icicle.visible = true; } }
    if (n >= 5) { this.cupsOut(); f.board.visible = false; for (const [i, id] of (['te', 'ga', 'mi3'] as const).entries()) f.fit(id, 'slat', i, 3); for (const [i, id] of (['te2', 'ga2', 'mi4'] as const).entries()) f.fit(id, 'lamp', i, 3); r.set(CHAN.lit, 1); if (this.is('drops')) { P.write(P.get('ga'), 'か'); this.apart(1); } }
    if (n === 6) tagFull(f); this.ready = n >= 5;
    f.packed(n >= 5 ? 1 : 0);
    for (const k of ['tent', 'pole'] as const) if (this.is(`mend.${k}`)) { f.mended(k); if (k === 'pole') f.mitts.visible = false; else r.set(CHAN.tent, 1); }
    // what she was carrying, and what already stood somewhere
    for (const s of String(store.get('a4s3.at') ?? '').split(' ')) {
      const [id, where] = s.split('='); if (!where) continue;
      if (id === 'mother') { if (n === 2) this.shoulder(); continue; }
      const p = P.list.find((x) => x.id === id); if (!p || p.show < 0.5 || this.fixed(p)) continue;
      if (where === 'held') { P.held = p; p.where = 'held'; this.her.settle('lift' as never); this.her.cutNow = true; } else if (where.startsWith('rack:')) { const kind = where.slice(5, -1) as Kind, i = Number(where.slice(-1)); if (!this.at(where)) { p.set(this.pose(kind, i, this.two ? 2 : 1)); p.where = where; this.slots.set(where, p); } } else if ((where === 'a' || where === 'b') && n === 3) { p.set(hollow(where)); p.where = where; this.slots.set(where, p); }
    }
    if (n === 1) f.fire.set(SPARK[this.lit().length] ?? 0);
  }
  private stand(id: string, kind: Kind, i: number, of: number): void { this.f.fit(id, kind, i, of); }
  private warmth(): number { const n = this.part; return n >= 4 ? 1 : n >= 3 ? 0.72 : n >= 2 ? 0.42 + (this.is('ame') ? 0.15 : 0) + (this.is('merry') ? 0.15 : 0) : 0; }
  private melted(): number { const n = this.part; return n >= 5 ? 4.6 : n >= 4 ? 4.1 : n >= 3 ? 3.5 : n >= 2 ? 2.9 : 0; }
  private angle(): number { const n = this.part; return n >= 4 ? 180 : n >= 3 ? 90 : n >= 2 ? 40 + (this.is('ame') ? 25 : 0) + (this.is('merry') ? 25 : 0) : 0; }
  private warmer(): void { const { ctx, f } = this, a = f.place.melt.value, b = this.melted(), w = this.warmth(); void ctx.tween(3, (k) => { f.place.melt.value = a + (b - a) * k; }, ease.out); for (const c of [CHAN.koishi, CHAN.nagi, CHAN.beru]) if (ctx.reveal.isOpen(c)) ctx.reveal.tint(c, w); }

  async start(spawn: string): Promise<void> {
    void spawn; const { ctx } = this;
    this.dressed(); if (this.part === 2 && this.is('ame') && this.is('merry')) this.g.mark('kin'); this.restore();
    const n = this.part; this.tunes(); ctx.after(0.3, () => this.tunes()); this.sounds();
    if (n === 0) { ctx.cam.cut('vista'); this.shot = 'vista'; this.hangTwig(); if (ctx.behind) await ctx.opened; await this.arrive(); } else { const cut = (): void => { this.shot = ctx.behind ? 'title' : this.frame(); ctx.cam.cut(this.shot as never); }; cut(); ctx.after(0.06, cut); if (ctx.behind) await ctx.opened; void this.g.card(); if (n === 6) void this.leave(); }
    this.life();
  }
  /** Opened straight from the address she still has her face, her hair and her coat. */
  private dressed(): void { const r = this.ctx.reveal; for (const k of ['skin', 'cheeks', 'dress'] as const) if (!store.is(`her.${k}`)) { store.set(`her.${k}`, true); r.set(CH[k], 1); } this.her.wearing('back'); }

  /** Three tunes in three different times. Every word that fits brings them closer; when the three sit face to face they are one tune. */
  private tunes(): void { const n = this.part, k = [1, 1, 2, 4, 6, 7, 7][n] + (n === 2 && (this.is('ame') || this.is('merry')) ? 1 : 0); audio.layers(k, 7); audio.mood(k <= 2 ? 'apart' : k <= 5 ? 'nearer' : 'together'); audio.intensity(n >= 5 ? 0.35 : 0.5); }
  /** What the place sounds like: wind in the open, the fire once it burns, the ditch when she is near it. */
  private sounds(): void {
    const { ctx, f } = this, now = { wind: -1, fire: -1, river: -1 }, set = (k: 'wind' | 'fire' | 'river', v2: number): void => { if (Math.abs(now[k] - v2) > 0.03 || (v2 === 0 && now[k] !== 0)) { now[k] = v2; audio.loop(k, v2); } }, near = (d: number, a: number, b: number): number => Math.max(0, Math.min(1, 1 - (d - a) / (b - a)));
    const hear = (): void => { const p = this.her.pos; set('wind', this.part >= 5 ? 0.14 : this.part >= 2 ? 0.24 : 0.36); set('fire', f.fire.high > 0.05 ? 0.12 + 0.34 * near(Math.hypot(p.x, p.z), 2, 9) : 0); set('river', 0.40 * near(ditchAt(p.x, p.z), 0.6, 5)); };
    for (const k of LOOPS) if (!(k in now)) audio.loop(k, 0); audio.hush(1, 0.3);   // whatever the places below have left running stays below
    hear(); ctx.every(0.5, hear); ctx.own({ dispose: () => { for (const k of ['wind', 'fire', 'river'] as const) audio.loop(k, 0); audio.intensity(0.5); audio.hush(1, 0.1); } });
  }
  /** Small things between the great ones: they mutter, peep over their shoulders, eat in secret. */
  private life(): void {
    const { ctx, f } = this; let turn = 0;
    let next = 0; ctx.every(0.5, () => { if (!this.free || this.part !== 2 || this.is('me2')) next = ctx.time + 2.4; else if (ctx.time > next) { next = ctx.time + 8.5; void this.ting(); } });
    ctx.every(2.8, () => { if (this.free && this.part === 2 && !this.is('me') && !this.carrying) void this.freeze(); });
    ctx.every(6.2, () => {
      if (!this.free) return; const n = this.part, i = turn++;
      if (n === 1) { this.mutter(); return; }
      const [, e] = f.three.list[i % 3];
      if (n === 2 || n === 3) { if (!e.act) void e.play((['over', 'shift', n === 3 ? 'munch' : 'over'] as const)[(i * 7) % 3]); } else if (n >= 4 && !e.act) void e.play((['sip', 'nod', 'laugh', 'munch'] as const)[(i * 5) % 4] as never);
    });
  }
  /** The fire is burning, and there is one who is still cold. */
  private async freeze(): Promise<void> { const m = this.f.mum.mesh; await this.ctx.tween(0.8, (k) => { if (!this.carrying) m.rotation.z = Math.sin(k * Math.PI * 14) * 0.022 * Math.sin(k * Math.PI); }, ease.linear); }
  /**
   * He cannot help himself: what stands near him gets three taps. He turns towards her for it, over his tin with the hole in the label. This time it is the
   * stone bench, and with every tap a flake jumps off it. That is all one has to know about メ.
   */
  private async ting(): Promise<void> {
    const { ctx, f } = this, b = f.three.beru; if (b.act || this.tapping) return; this.tapping = true; const y0 = b.yaw, on = (): boolean => this.tapping && this.free && this.part === 2; let d = (325 * D - y0) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    await ctx.tween(0.35, (k) => { if (on()) b.yaw = y0 + d * k; }); if (!on()) return; void b.play('tock');
    for (const [i, t] of [0.55, 0.85, 1.15].entries()) ctx.after(t, () => { if (!on()) return; audio.sfx('ding', { gain: 0.16, pitch: 5 + i }); audio.sfx('rap', { gain: 0.25, pitch: 4 }); fx.scraps([b.pos.x + Math.sin(b.yaw) * 0.5, RING.h + 0.06, b.pos.z + Math.cos(b.yaw) * 0.5], { n: 3, size: 0.6, color: '#b9b2a2', floor: RING.h, quiet: true }); });
    await ctx.wait(2.1); if (!on()) return; await ctx.tween(0.35, (k) => { if (on()) b.yaw = y0 + d * (1 - k); }); if (on()) { f.three.put('beru'); this.tapping = false; }
  }
  private tapping = false;
  /** All three say it at the same moment, for the same reason. */
  private mutter(): void {
    void this.cuts.say('火'); const { ctx } = this;
    ctx.after(0.25, () => { if (this.part === 1 && this.free) void this.say.nagi.say({ text: 'ひ…', romaji: 'hi…' }, { now: true, hold: 2.2 }); }); ctx.after(0.5, () => { if (this.part === 1 && this.free) void this.say.beru.say({ text: 'ヒ…', romaji: 'hi…' }, { now: true, hold: 2.2 }); });
  }

  // ─────────────────────────────────────────────────────────── E0 · three waves

  /** The picture is there and she may go. Nobody has noticed her yet: they do when she comes near, or after a while. */
  private async arrive(): Promise<void> {
    const { ctx, f, g, her } = this, sky = f.place.sky, r = ctx.reveal, dark = !game.have.includes('a4s2');   // with the stelae in the build the sun has come up there already
    her.place(GATE, 100 * D); g.fox.follow(); if (!dark) { sky.at(1); sky.wet(1); r.set(0, 1); }
    await ctx.opened; void g.card(); if (dark) { audio.cue('colour'); void sky.go(1, 6.5); void ctx.tween(6.0, (k) => sky.wet(k), ease.inOut); ctx.after(1.6, () => { void r.flood(0, [2.4, 2.0, -9], { seconds: 6.2, reach: 34 }); audio.sfx('flood', { gain: 0.5 }); }); }
    ctx.after(0.7, () => { void g.tell('s43.arrive', { high: true }); }); // (at the lower edge it lay on 火 and 日)
    const t0 = ctx.time; await ctx.wait(0.5); if (!her.walking && !ctx.app.using) void her.walkTo([-6.9, 4.8], { speed: 0.9 });
    await ctx.until(() => ctx.gone || Math.hypot(her.pos.x, her.pos.z) < 6.6 || ctx.time - t0 > 5); if (!ctx.gone) await this.greeting();
  }
  /** Three waves, one after the other, and each of them hears that he is not the only one. She walks on meanwhile, and the picture comes nearer with her. */
  private async greeting(): Promise<void> {
    const { ctx, f, g, her } = this, { koishi, nagi, beru } = f.three, r = ctx.reveal, at = (e: Actor): V3 => [e.pos.x, e.pos.y + 0.5, e.pos.z], ch = [CHAN.koishi, CHAN.beru, CHAN.nagi], who: Elder[] = [koishi, beru, nagi], voice = ['stone', 'lantern', 'river'] as const;
    void f.place.sky.go(1.1, 9); void this.cam('gag', 2.4); if (!her.walking) void her.walkTo([-2.55, 3.45], { speed: 2.6, face: [-0.2, 0] }); await ctx.wait(0.8); if (this.twig) this.twig.visible = false;
    // the smallest one sees her first
    for (const [i, e] of who.entries()) { e.lookAt(her); void r.flood(ch[i], at(e), { seconds: 0.7, reach: 2.4 }); e.settle('hello'); audio.sfx('say', { who: voice[i], pitch: 5 }); await ctx.wait(0.55); }
    if (!her.walking) void her.play('wave'); for (let k = 0; k < 2; k++) { audio.sfx('say', { who: voice[k], pitch: 3 + k * 2 }); await ctx.wait(0.4); }
    // ... and hears that he is not the only one
    for (const e of who) { e.lookAt(null); void e.play('notice'); e.settle('away'); } audio.sfx('ear'); await ctx.wait(1.4);
    for (const [i, e] of who.entries()) void r.drain(ch[i], at(e), { seconds: 1.4, reach: 2.6 }); audio.sfx('hush', { gain: 0.5 }); await ctx.wait(0.6);
    for (const e of who) e.settle('cold'); g.mark('met'); void this.cam('ring', 1.6); ctx.after(0.9, () => { void g.tell('s43.know'); }); /* (first the new line in the strip: it is longer, and lay on the paper) */ this.mutter(); this.teach_();
  }
  /** One word can be written in three ways: the rule of the first deed up here, shown once. */
  private teach_(): void { if (this.part === 1) this.g.show('three', { to: 'piece:fire', until: () => this.part > 1 || this.lit().length > 0 || !!this.held, after: 1.2 }); }

  // ─────────────────────────────────────────────────────────── E1 · fire

  private async burn(): Promise<void> {
    const { ctx, f, g } = this, P = f.pieces, three = f.three, ids = ['fire', 'hi', 'hi2'] as const;
    await this.show(async () => {
      g.mark('fire'); this.slots.clear(); this.keep(); void this.cam('gag', 1.0); await ctx.wait(0.5);
      // one after the other they jump off the stand, into the cold bowl
      for (const [i, id] of ids.entries()) { const p = P.get(id); p.where = 'busy'; await P.fly(p, { at: [0.06 * (i - 1), 0.55, 0.05], yaw: 1.2 * (i + 1), lean: -0.8, size: 0.7 }, 0.42, 1.0); void P.grow(p, 0, 0.18); audio.sfx(i < 2 ? 'light' : 'fire'); audio.beat('ひ', 0.6); void f.fire.to([0.40, 0.62, 1.22][i], 0.35, 1.6); }
      ctx.cam.shake(0.05, 0.3); fx.rays([0, 1.0, 0.2], { size: 1.5 }); fx.gold([0, 1.2, 0.2], { n: 14, floor: 0.45, quiet: true }); fx.smoke([0, 1.9, 0]); for (const id of ['sun', 'water', 'mi', 'mi2']) void P.grow(P.get(id), 0, 0.5);
      for (const c of [CHAN.koishi, CHAN.nagi, CHAN.beru]) void ctx.reveal.flood(c, [0, 0.6, 0], { seconds: 1.1, reach: 4, strength: 0.42 });
      void ctx.name('火', [0, 0.5, 0], { seconds: 2.4, reach: 7 }); g.confirm(['火'], 'hearth', { at: [0, 2.0, 0] }); this.tunes();
      // three startled looks over three shoulders, three heads snap back
      ctx.after(0.10, () => audio.sfx('boing', { gain: 0.35 })); three.all((e, _w, i) => { e.lookAt(null); ctx.after(0.05 * i, () => { void e.play('over'); }); }); await ctx.wait(1.1);
    });
    void f.fire.to(1, 1.2, 1); three.all((e) => e.settle('sit')); this.warmer(); this.cuts.clear();
    // they come round a little, and three hands go to what they have hidden behind their backs. She is free already, and somebody is still cold
    this.meanwhile(async () => { await ctx.wait(0.9); await this.scrape(40); f.steam.on[0] = 1; for (const [who, e] of three.list) { void e.play('over'); audio.sfx('tok', { gain: 0.4 }); if (who !== 'koishi') void this.nudge(f.tins[who].box, f.tins[who].lid); else void this.freeze(); await ctx.wait(0.6); } });
  }
  private async nudge(...o: { rotation: { z: number } }[]): Promise<void> { await this.ctx.tween(0.5, (k) => { for (const m of o) m.rotation.z = Math.sin(k * Math.PI * 3) * 0.05 * (1 - k); }, ease.linear); }
  /** Round they go, by inches, and nobody has done anything. The small stone turns while the others make noise. */
  private async scrape(to: number, steps = 2): Promise<void> {
    const { ctx, f } = this, t = f.three, a = t.turn; if (this.tapping) { this.tapping = false; t.put('beru'); }
    for (let i = 1; i <= steps; i++) {
      const q = a + ((to - a) * i) / steps;
      audio.sfx('scrape', { pan: 0.25 }); void t.nagi.play('shift'); await ctx.wait(0.14); this.dust('nagi'); await t.jerk('nagi', q); t.put('koishi', q); await ctx.wait(0.42);
      audio.sfx('scrape', { pan: -0.2, pitch: 3 }); void t.beru.play('shift'); await ctx.wait(0.14); this.dust('beru'); await t.jerk('beru', q); await ctx.wait(0.62);
    }
    void t.koishi.play('look'); await ctx.wait(0.5);
  }
  /** Whoever slides on snow raises some of it. */
  private dust(who: Who): void { const p = this.f.three[who].pos; fx.puff([p.x, p.y + 0.05, p.z + 0.12], { size: 0.5, quiet: true }); }
  /** Not that hi. */
  private async sun(): Promise<void> {
    const { ctx, f } = this, stone = f.pieces.get('sun');
    await this.show(async () => {
      audio.sfx('right'); await ctx.wait(0.35); audio.sfx('sparkle'); void ctx.reveal.flood(ctx.ch('火'), [0, 0.6, 0], { seconds: 0.9, reach: 5, strength: 0.7 }); void ctx.mood.to({ light: '#fffdf2', glow: 1.6 }, 0.5); f.beam.value = 0; void ctx.tween(0.6, (k) => { f.beam.value = k; f.place.sky.peep(k); }, ease.back);
      f.three.all((e) => { e.settle('warm'); }); await ctx.wait(1.4);
      void ctx.tween(0.6, (k) => { f.beam.value = 1 - k; f.place.sky.peep(1 - k); }); void ctx.reveal.drain(ctx.ch('火'), [0, 0.6, 0], { seconds: 1.0, reach: 5 }); f.place.sky.at(f.place.sky.hour); f.three.all((e) => { void e.play('sad' as never); e.settle('cold'); });
      await ctx.wait(0.4); this.free1(stone); audio.sfx('roll'); void f.pieces.back(stone, 0.7).then(() => this.keep()); this.keep();
    });
  }

  // ─────────────────────────────────────────────────────────── E2 · two labels, and his mother

  private speed = 0;
  private shoulder(): void { if (!this.carrying) this.speed = this.her.speed; this.carrying = true; this.her.speed = this.speed * 0.9; this.her.settle('piggyback' as never); this.keep(); }
  private down(): void { this.carrying = false; this.her.speed = this.speed || 2.5; this.her.settle('stand'); this.keep(); }
  /** Somebody small carries somebody heavy. */
  private async lift(): Promise<void> {
    const { ctx, her, f } = this, m = f.mum.mesh, a = m.position.clone(), y0 = m.rotation.y;
    void her.play('bow'); await ctx.wait(0.55); audio.sfx('thud', { gain: 0.4 }); this.shoulder(); this.carrying = false; const s = Math.sin(her.yaw), c = Math.cos(her.yaw), b: V3 = [her.pos.x - s * 0.24, her.pos.y + 0.36, her.pos.z - c * 0.24]; let d = (her.yaw - y0) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    await ctx.tween(0.42, (k) => { m.position.set(lerp(a.x, b[0], k), lerp(a.y, b[1], k) + Math.sin(k * Math.PI) * 0.35, lerp(a.z, b[2], k)); m.rotation.set(0.2 * k, y0 + d * k, 0); });
    this.carrying = true; this.keep(); void this.g.tell('s43.carry'); void her.turnTo(0.45); /* her face to us: from behind one saw an old lady and nobody under her */ void this.lean();
  }
  /** Down on the ground, next to her. */
  private async setDown(): Promise<void> { const h = this.her, a = h.yaw + 1.35, p = v.set(h.pos.x + Math.sin(a) * 0.75, h.pos.y, h.pos.z + Math.cos(a) * 0.75); this.ctx.nav.snap(p, h.pos); await this.set([p.x, land(p.x, p.z), p.z], -0.05, 0.38, 0.22); audio.sfx('thud', { gain: 0.45 }); this.mumAt(); }
  /** Remember where the old lady sits. */
  private mumAt(): void { const p = this.f.mum.mesh.position; store.set('a4s3.mum', this.carrying ? '' : `${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)}`); }
  /** She flies off the back to a place. */
  private async set(to: V3, yaw: number, s = 0.5, up = 0.4): Promise<void> {
    const m = this.f.mum.mesh; this.down(); const a = m.position.clone(), y0 = m.rotation.y, x0 = m.rotation.x; let d = (yaw - y0) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
    await this.ctx.tween(s, (k) => { m.position.set(lerp(a.x, to[0], k), lerp(a.y, to[1], k) + Math.sin(k * Math.PI) * up, lerp(a.z, to[2], k)); m.rotation.set(x0 * (1 - k), y0 + d * k, 0); });
  }
  private async tin(who: TinName): Promise<void> {
    const { ctx, f, g, her } = this, t = f.tins[who], e = f.three[who], p = this.held, want = who === 'nagi' ? 'me' : 'me2';
    if (this.carrying) {   // right idea, far too heavy
      const m = f.mum.mesh; await this.show(async () => {
        await this.set([t.at[0], t.at[1] + TIN[who].h, t.at[2]], who === 'nagi' ? 0.2 : -0.3, 0.45, 0.35); audio.sfx('thud'); audio.sfx(who === 'nagi' ? 'clank' : 'boing', { gain: 0.5 }); void e.play('surprise');
        const side = who === 'nagi' ? 1 : -1, a = m.position.clone(), to: V3 = who === 'nagi' ? [2.72, land(2.72, 1.05), 1.05] : [-2.72, land(-2.72, -0.9), -0.9];
        await ctx.tween(0.55, (k) => { const q = Math.sin(Math.min(1, k * 1.6) * Math.PI); t.box.rotation.z = t.lid.rotation.z = -side * q * 0.30; m.position.set(lerp(a.x, to[0], k), lerp(a.y, to[1], k * k), lerp(a.z, to[2], k)); m.rotation.z = -side * Math.sin(k * Math.PI) * 0.35; }, ease.in);
        audio.sfx('snowfall'); audio.sfx('thud', { gain: 0.5 }); void her.play('stumble'); m.rotation.z = 0; t.box.rotation.z = t.lid.rotation.z = 0; await ctx.wait(0.9);
        if (who === 'nagi' && !this.is('me')) { const n = f.three.nagi; n.lookAt([SPRING.at[0], 0.6, SPRING.at[2]]); void n.play('call'); audio.sfx('say', { who: 'river', pitch: 3 }); f.steam.on[1] = 0.8; void this.cam('main', 1.2); await ctx.wait(2.2); f.steam.on[1] = 0; n.lookAt(null); }   // not with that on it: go and have a bath
      }); this.keep(); this.mumAt(); if (who === 'beru' && !this.is('me2')) await this.hammer(); return;   // she has come down right beside him, and he cannot help himself
    }
    if (p?.id === want) return this.fill(who, p);
    { audio.sfx('tok', { gain: 0.5 }); void this.nudge(t.box, t.lid); void e.play('over'); this.pulse(t.stain); if (p) await f.pieces.shiver([p], 0.4); else await ctx.wait(0.8); }
  }
  /** The lost sign is back on the label, and the lid flies open. */
  private async fill(who: TinName, p: Piece): Promise<void> {
    const { ctx, f, g } = this, t = f.tins[who], e = f.three[who]; if (who === 'nagi') audio.learn('あめ'); else audio.learn('メリークリスマス', 'all'); // (sung by everybody in a moment)
    await this.show(async () => {
      const z = TIN[who].d / 2 + 0.03, x = who === 'nagi' ? 0.115 : -0.27, y = (who === 'nagi' ? 0.185 : 0.305) - 0.12, c = Math.cos(t.yaw), s = Math.sin(t.yaw);
      await f.pieces.put(p, { at: [t.at[0] + x * c + z * s, t.at[1] + y, t.at[2] - x * s + z * c], yaw: t.yaw, size: 0.62 }, 'busy'); await ctx.wait(0.25);
      void f.pieces.grow(p, 0, 0.25); f.writing.signs.setOpacity(t.gap, 1); f.writing.signs.setOpacity(t.stain, 0); g.mark(who === 'nagi' ? 'ame' : 'merry'); this.keep();
      const word = who === 'nagi' ? 'あめ' : 'メリークリスマス', both = this.is('ame') && this.is('merry'); audio.yes(both ? 2 : 1, 2, { pan: g.pan({ pos: e.pos }) }); audio.tune(word, who === 'nagi' ? 'box' : 'all'); await ctx.wait(who === 'nagi' ? 0.7 : 1.1);
      audio.sfx('pop'); audio.sfx('sparkle'); await ctx.tween(0.6, (k) => f.openTin(who, k), ease.back); f.openTin(who, 1); g.confirm([word], `tin.${who}`, { at: [t.at[0], t.at[1] + 0.9, t.at[2]] });
      void e.play('joy'); await ctx.wait(0.2); if (both) g.mark('kin');
    });
    this.warmer(); this.tunes(); if (this.part === 3) this.meanwhile(() => this.kin()); else this.meanwhile(() => this.scrape(this.angle(), 1));
  }
  private pulse(i: number, whole = false): void { const s = this.f.writing.signs; void this.ctx.tween(1.1, (k) => s.setOpacity(i, whole ? 1 - 0.55 * Math.sin(k * Math.PI) : 0.55 + 0.4 * Math.sin(k * Math.PI)), ease.linear); }   // a stain glows and is a stain again; whole: written ink fades and comes back

  /** 女 in warm water: the lines let go of the stone, and what swims away is め. */
  private async bathe(): Promise<void> {
    const { ctx, f, g, her } = this, m = f.mum.mesh, P = f.pieces, slat = P.get('me'), again = this.is('me');
    await this.show(async () => {
      void this.cam('bath', 1.2); const pool: V3 = [SPRING.at[0] - 0.30, POOL_Y - 0.20, SPRING.at[2] + 0.34];
      await this.set(pool, -0.12, 0.5, 0.6); audio.sfx('splash'); f.steam.on[1] = 1; void ctx.tween(0.5, (k) => { m.position.y = pool[1] - 0.05 * Math.sin(k * Math.PI * 2); });
      if (!again) void ctx.reveal.flood(ctx.ch('女'), [pool[0], pool[1], pool[2] + 0.3], { seconds: 1.5, reach: 2.4, strength: 0.8 }); await ctx.wait(0.4); audio.sfx('plip'); await ctx.wait(0.5); audio.sfx('bubble');
      if (!again) {
        audio.hush(0.25, 0.6); audio.sfx('melt'); f.writing.signs.setOpacity(f.mum.sign, 0); const s = f.mum.face(), show = await ink.fuse(ctx, { parts: ['女'], result: 'め', speed: 0.62, seats: [{ x: 0.5, y: 0.5, size: 1 }], place: { position: s.at, rotation: s.rot, size: 0.24, style: 'ink', color: [0.10, 0.085, 0.10] } });
        await ctx.wait(0.3); show.remove(); audio.hush(1, 0.8); g.mark('me'); slat.set({ at: [s.at[0], s.at[1] - 0.17, s.at[2] + 0.02], yaw: -0.1, lean: 0, size: 0.9 }); slat.show = 1; slat.where = 'busy'; slat.dirty = true; audio.sfx('pof'); g.confirm(['女'], 'spring', { quiet: true });
        void ctx.tween(0.9, (k) => f.writing.signs.setOpacity(f.mum.sign, k)); void this.swim(slat);   // it swims by itself: she has the old lady to think of
      } else { this.pulse(f.mum.sign, true); await ctx.wait(1.0); }
      if (this.is('me2') || this.is('merry')) { this.mumAt(); return; }   // nobody needs her for the moment, and the water is warm
      f.steam.on[1] = 0.25; void her.play('reach'); audio.sfx('splash', { gain: 0.6 }); await this.climb(); void her.turnTo(0.45);   // (her face to us, as when she took her up: else nobody sees whom she carries)
    });
  }
  /** Out of the water, on to her back, dripping. */
  private async climb(): Promise<void> { const { her, f, ctx } = this, m = f.mum.mesh, a = m.position.clone(), y0 = m.rotation.y, s = Math.sin(her.yaw), c = Math.cos(her.yaw); await ctx.tween(0.5, (k) => { m.position.set(lerp(a.x, her.pos.x - s * 0.24, k), lerp(a.y, her.pos.y + 0.36, k) + Math.sin(k * Math.PI) * 0.5, lerp(a.z, her.pos.z - c * 0.24, k)); m.rotation.y = y0 + (her.yaw - y0) * k; }); this.shoulder(); }
  /** Down the ditch on its back, and out where the path is. */
  private async swim(p: Piece): Promise<void> {
    const { ctx, f } = this, way: V3[] = [[p.pos.x, POOL_Y - 0.10, p.pos.z + 0.35], ...DITCH.slice(1, 5).map(([x, z]): V3 => [x, land(x, z) + 0.40, z])]; way[way.length - 1] = [5.35, land(5.35, 2.4) + 0.40, 2.4]; const from = p.pos.clone();
    way.unshift([from.x, from.y, from.z]); void this.cam('main', 2.6); this.stay = ctx.time + 3.6; const n = way.length - 1;
    await ctx.tween(3.3, (k) => { const u = k * n, i = Math.min(n - 1, Math.floor(u)), t = u - i, a = way[i], b = way[i + 1]; p.pos.set(lerp(a[0], b[0], t), lerp(a[1], b[1], t) + Math.sin(k * 40) * 0.015, lerp(a[2], b[2], t)); p.lean = -1.15 * Math.min(1, k * 4); p.yaw = -0.1 + Math.sin(k * 9) * 0.5; p.size = 1; p.dirty = true; }, ease.linear);
    audio.sfx('plip'); await f.pieces.fly(p, p.home, 0.5, 0.7); p.where = 'home'; audio.sfx('clap', { gain: 0.4, pitch: -4 });
  }
  /** The old lady sits near the man with the hammer, and has not been tapped yet. */
  private beside(): boolean { const m = this.f.mum.mesh.position, b = this.f.three.beru.pos; return this.part === 2 && !this.is('me2') && Math.hypot(m.x - b.x, m.z - b.z) < 2.8; }
  /** Her fingers in the warm water. By the fire somebody has heard it. */
  private async dip(): Promise<void> {
    const { ctx, f, her } = this, m = f.mum.mesh, y = m.position.y; void her.play('reach'); await ctx.wait(0.35); audio.sfx('plip'); audio.sfx('bubble', { gain: 0.6 }); f.steam.on[1] = 0.8; ctx.after(3, () => { if (this.part === 2 && !this.is('me')) f.steam.on[1] = 0; });
    void this.cam('main', 1.2); await ctx.wait(0.7); audio.sfx('say', { who: 'stone', pitch: 5, gain: 0.6 }); await ctx.tween(0.9, (k) => { if (!this.carrying) m.position.y = y + Math.abs(Math.sin(k * Math.PI * 2)) * 0.16; }, ease.linear); await ctx.wait(0.5);
  }
  /** Railway people tap things to hear whether they are sound. */
  private async hammer(): Promise<void> {
    const { ctx, f, g, her } = this, b = f.three.beru, P = f.pieces, lamp = P.get('me2'), again = this.is('me2');
    await this.show(async () => {
      void this.cam('hammer', 0); await this.set([LAP[0], land(LAP[0], LAP[2]), LAP[2]], -62 * D, 0.55, 0.3); audio.sfx('thud', { gain: 0.6 }); await ctx.wait(0.3);
      const yaw = b.yaw; void ctx.tween(0.3, (k) => { b.yaw = yaw + (-94 * D + Math.PI * 2 - yaw) * k; }); await ctx.wait(0.35); void b.play('tock'); for (const t of [0.55, 0.30, 0.30]) { await ctx.wait(t); audio.sfx('rap', { pitch: 4 }); m1(f); }
      await ctx.wait(0.25);
      if (!again) {
        audio.sfx('chip'); audio.sfx('ding', { gain: 0.6 }); const s = f.mum.face(); g.mark('me2'); lamp.set({ at: [s.at[0], s.at[1] - 0.1, s.at[2]], yaw: s.yaw, size: 0.35 }); lamp.show = 1; lamp.where = 'busy'; lamp.dirty = true; void b.play('surprise');
        // she runs after it, round the stand, and the picture opens when she comes out in front of it (art: of her only a speck was left, behind the empty stand)
        const stays = this.is('me') || this.is('ame'), off = stays ? her.walkTo(OUT.sign, { face: lamp.home.at }) : null;
        await P.fly(lamp, { ...lamp.home, roll: Math.PI * 4 }, 1.25, 1.35); lamp.roll = 0; lamp.dirty = true; lamp.where = 'home'; audio.sfx('ornament'); void ctx.tween(0.4, (k) => { b.yaw = lerp(-94 * D + Math.PI * 2, yaw, k); });
        await ctx.wait(0.2); if (stays) this.mumAt(); else await this.climb(); if (!off) { void her.walkTo(OUT.fire, { face: 0.4 }); await ctx.wait(0.6); } void this.cam('ring', 0);   // she is on her way out in front, and free already
        return;
      }
      audio.sfx('clank'); void b.play('shake'); await ctx.wait(0.8);
      void ctx.tween(0.4, (k) => { b.yaw = lerp(-94 * D + Math.PI * 2, yaw, k); }); void her.play('nod'); if (this.is('me') || this.is('ame')) this.mumAt(); else await this.climb();
      void her.walkTo(OUT.fire, { face: 0.4 }); await ctx.wait(0.6); void this.cam('ring', 0);
    });
    function m1(x: Fireside): void { const m = x.mum.mesh; void ctx.tween(0.18, (k) => { m.position.y = land(LAP[0], LAP[2]) - Math.sin(k * Math.PI) * 0.03; m.rotation.z = Math.sin(k * Math.PI) * 0.03; }); }
  }
  /** Both of them have found their sign in the same stone. They all see it at the same moment, and nobody waits for anybody. */
  private async kin(): Promise<void> {
    const { ctx, f, g } = this, t = f.three, m = f.mum.mesh; if (Math.hypot(this.her.pos.x - OUT.side[0], this.her.pos.z - OUT.side[1]) < 1.4 || this.her.pos.x < -1.6) void this.her.walkTo(OUT.side, { face: [0, 0, 0] });   // she makes room: between the stand and the old lady one saw half of her
    if (this.carrying) this.down(); f.mum.towel.visible = false; f.steam.on[1] = 0; const a = m.position.clone(), far = Math.hypot(a.x, a.z) > 4, y0 = m.rotation.y, to: V3 = [...polar(-53, 1.93, RING.h)];
    const hops = far ? 6 : 3; let n = 0; await ctx.tween(far ? 1.6 : 0.8, (k) => { m.position.set(lerp(a.x, to[0], k), lerp(a.y, to[1], k) + Math.abs(Math.sin(k * Math.PI * hops)) * 0.35 * (1 - k * 0.5), lerp(a.z, to[2], k)); m.rotation.set(0, lerp(y0, 0, k), Math.sin(k * Math.PI * hops * 2) * 0.05); if (Math.floor(k * hops) !== n) { n = Math.floor(k * hops); audio.sfx('tok', { gain: 0.4 }); } }, ease.linear); m.rotation.z = 0; audio.sfx('thud', { gain: 0.5 }); void ctx.name('女', [to[0], 0.8, to[2]], { reach: 3, seconds: 1.4 });
    if (this.part !== 3) return; t.all((e) => e.settle('sit')); await ctx.wait(0.25); t.nagi.lookAt([to[0], 0.9, to[2]]); t.beru.lookAt([to[0], 0.9, to[2]]); void t.nagi.play('me'); audio.sfx('say', { who: 'river', pitch: 2 }); ctx.after(0.3, () => { void t.beru.play('me'); audio.sfx('say', { who: 'lantern', pitch: 4 }); }); audio.beat('め', 0.8, 0.3, 1.3); audio.beat('メ', 0.8, -0.3, 1.8);
    ctx.after(1.0, () => t.koishi.lookAt(t.nagi)); ctx.after(1.7, () => t.koishi.lookAt(t.beru)); ctx.after(2.4, () => t.koishi.lookAt(null)); void g.tell('s43.stones'); g.confirm(['め', 'メ'], 'mother', { quiet: true }); void f.place.sky.go(2, 12);
    await ctx.wait(2.3); if (this.part === 3) await this.nobody();
  }

  // ─────────────────────────────────────────────────────────── E3 · one plank, two stones

  private plankHome(): void { const m = this.f.plank; m.visible = true; m.position.set(2.75, land(2.75, 4.75) + 0.07, 4.75); m.rotation.set(0, 0.10, 0); }
  private laid(): void { const P = this.f.pieces; this.f.layPlank(); for (const [id, k] of [['chop', this.is('swap') ? 'b' : 'a'], ['bridge', this.is('swap') ? 'a' : 'b']] as const) { const p = P.get(id); p.show = 1; p.set(hollow(k)); p.where = k; } }
  /** A bridge! There is none! Two people have one, and it is not the same. The board, his stone and hers are there within three seconds; what they think of each other's comes after that. */
  private async nobody(): Promise<void> {
    const { ctx, f } = this, t = f.three, P = f.pieces, s = P.get('chop'), b = P.get('bridge'), m = f.plank, here = (): boolean => this.part === 3; t.beru.lookAt(null); t.nagi.lookAt([5.4, 0, 3]); void t.nagi.play('call'); void this.say.nagi.say('n.nothere', { hold: 2.4 }).then(() => t.nagi.lookAt(null)); await ctx.wait(0.7); if (!here()) return;
    this.plankHome(); const y = m.position.y; void ctx.tween(0.5, (k) => { m.position.y = y + (1 - k) * (1 - k) * 2.2; m.rotation.z = (1 - k) * 0.25; }, ease.linear).then(() => audio.sfx('clap', { pitch: -9 })); this.stay = ctx.time + 2.4; void this.cam('main', 1.5);
    // he pulls out the best thing he ever made a sign for. She has one too: she laid it at the pools
    s.set({ at: [t.koishi.pos.x + 0.1, 0.5, t.koishi.pos.z + 0.3], size: 0.4 }); s.show = 1; s.where = 'busy'; void t.koishi.play('proud'); audio.sfx('scrape'); void P.fly(s, s.home, 0.7, 0.5).then(() => { s.where = 'home'; audio.sfx('stamp', { gain: 0.6 }); });
    await ctx.wait(0.6); if (!here()) return; b.set({ at: [this.her.pos.x, 1.1, this.her.pos.z], size: 0.4 }); b.show = 1; b.where = 'busy'; if (!this.her.walking) void this.her.play('pat'); await P.fly(b, b.home, 0.7, 0.6); b.where = 'home'; audio.sfx('stamp', { gain: 0.6 });
    await this.scrape(90, 1); if (!here() || this.is('bridge')) return; f.bill.visible = true; f.billAt(0); void t.beru.play('proudly'); audio.sfx('ding', { gain: 0.5 }); void this.say.beru.say({ text: 'ハシ。', romaji: 'hashi.' }, { hold: 2.0 }); await ctx.wait(2.6); if (!this.is('bridge')) f.bill.visible = false; t.beru.relax(); t.all((e) => { void e.play('munch'); });
  }
  /** A stone into a hollow. */
  private async bed(k: 'a' | 'b', p = this.held): Promise<void> { if (!p) return; this.free1(p); this.slots.set(k, p); await this.f.pieces.put(p, hollow(k), k); this.keep(); }
  /** The plank has been tried without two stones and is on its way home by itself. */
  private sliding = false;
  /** She pushes the plank across, and it does what planks do. Only the way across ties her hands: what it does then it does beside her, and she can fetch the next stone. */
  private async lay(): Promise<void> {
    void this.putBack();   // two hands for a plank
    if (this.sliding) { await this.ctx.until(() => !this.sliding); if (this.part !== 3) return; }
    const { ctx, f, her } = this, m = f.plank, a = this.at('a'), b = this.at('b'), home = m.position.clone(), yaw0 = m.rotation.y;
    if (a && b) return this.across();
    this.misses++; this.sliding = true; const s = a ? 1 : b ? -1 : 0;
    await this.show(async () => {
      void this.cam('plank', 1.0); void her.play('reach'); audio.sfx('pole'); const over: V3 = [PLANK.mid[0], PLANK_Y + 0.25, PLANK.mid[2]];
      await ctx.tween(0.7, (k) => { m.position.set(lerp(home.x, over[0], k), lerp(home.y, over[1], k) + Math.sin(k * Math.PI) * 0.4, lerp(home.z, over[2], k)); m.rotation.y = lerp(yaw0, PLANK.yaw, k); });
      if (!s) { const y = land(PLANK.mid[0], PLANK.mid[2]) + 0.30; await ctx.tween(0.42, (k) => { m.position.y = lerp(over[1], y, k * k); m.rotation.z = 0.22 * k; m.rotation.x = 0.35 * k; }, ease.linear); audio.sfx('splash'); void f.three.nagi.play('over'); this.g.fox.look([...PLANK.mid] as V3); }
      else { await ctx.tween(0.35, (k) => { m.position.y = lerp(over[1], PLANK_Y - 0.10, k * k); m.rotation.z = -s * 0.17 * k; }, ease.linear); audio.sfx('clap', { pitch: -9 }); }
    });
    void this.slips(s, (a ?? b)?.glyph ?? '', home, yaw0).finally(() => { this.sliding = false; });
  }
  /** In the water it lies there and is wet. On one stone the other end hangs in the air, and the fox has a look at it. Then it is back where it was. */
  private async slips(s: 1 | -1 | 0, one: string, home: Vector3, yaw0: number): Promise<void> {
    const { ctx, f } = this, m = f.plank, t = f.three; if (!s) await ctx.wait(0.9);
    else {
      await ctx.wait(0.1); await this.seesaw(s); if (ctx.gone) return;
      if (one === '橋') { void t.nagi.play('nod'); void this.say.nagi.say({ text: 'はし。', romaji: 'hashi.' }, { hold: 1.4 }); audio.sfx('scrape', { pitch: 5 }); void t.jerk('koishi', this.angle() - 14).then(() => t.koishi.play('look')); } else { void t.koishi.play('nod'); audio.sfx('say', { who: 'stone' }); audio.sfx('scrape', { delay: 0.3 }); void t.jerk('nagi', this.angle() - 14).then(() => t.nagi.play('shift')); }
      await ctx.wait(0.4); void this.g.tell('s43.one', { again: true });
    }
    if (ctx.gone) return; const c = m.position.clone(), z0 = m.rotation.z, x0 = m.rotation.x, y0 = m.rotation.y; audio.sfx('pole', { gain: 0.6 });
    await ctx.tween(0.7, (k) => { m.position.set(lerp(c.x, home.x, k), lerp(c.y, home.y, k) + Math.sin(k * Math.PI) * 0.5, lerp(c.z, home.z, k)); m.rotation.set(x0 * (1 - k), lerp(y0, yaw0, k), z0 * (1 - k)); }); audio.sfx('clap', { pitch: -9, gain: 0.6 });
  }
  /** A point on the plank, x metres from its middle; +x is the far bank. */
  private on(x: number, y = PLANK_Y): V3 { return [PLANK.mid[0] + x * Math.cos(PLANK.yaw), y, PLANK.mid[2] - x * Math.sin(PLANK.yaw)]; }
  /** The fox comes and waits where the plank begins. */
  private async foxTo(at: V3): Promise<void> { const fox = this.g.fox; fox.show(); await Promise.race([fox.sit([at[0], at[2]], { speed: 4.2 }), this.ctx.wait(3.5)]); fox.body.stop(); }
  private async hop(from: V3, to: V3, s = 0.32, up = 0.24): Promise<void> { const b = this.g.fox.body; audio.sfx('foxhop'); await this.ctx.tween(s, (k) => { b.pos.set(lerp(from[0], to[0], k), lerp(from[1], to[1], k), lerp(from[2], to[2], k)); b.air = Math.sin(k * Math.PI) * up; }, ease.linear); b.air = 0; }
  /** One stone, so the plank has a short end. The fox sits down on it. It is a very soft curve. */
  private async seesaw(s: 1 | -1): Promise<void> {
    const { ctx, f } = this, fox = this.g.fox, b = fox.body, m = f.plank, end = PLANK.long / 2 - 0.16, tip = 0.17, high = (x: number): number => PLANK_Y - 0.10 - s * x * Math.sin(tip), g0 = this.on(-PLANK.long / 2 - 0.40), from: V3 = [g0[0], land(g0[0], g0[2]), g0[2]];
    await this.foxTo(from); const nav = b.nav; b.nav = null; b.yaw = Math.PI / 2 - PLANK.yaw * -1; void b.play('tilt'); await ctx.wait(0.5);
    await this.hop(from, this.on(-end, high(-end)), 0.34); b.settle('stand'); if (s < 0) { await b.walkTo(this.on(end, high(end)), { speed: 1.1, free: true }); }
    b.settle('sit'); await ctx.wait(0.45); audio.sfx('creak', { gain: 0.6 }); await ctx.tween(0.20, (k) => { m.rotation.z = -s * tip * (1 - 2.1 * k * k); b.air = -0.16 * k; }, ease.linear); audio.sfx('thud', { gain: 0.6 }); await ctx.wait(0.12);
    // and the long end comes down again
    audio.sfx('boing'); void ctx.tween(0.14, (k) => { m.rotation.z = -s * tip * (-1.1 + 2.1 * k); }, ease.linear); b.settle('flat'); const to: V3 = [1.7, land(1.7, 5.5), 5.5], a = b.pos.clone(), y0 = b.yaw;
    await ctx.tween(1.2, (k) => { b.pos.set(lerp(a.x, to[0], k), lerp(a.y, to[1], k), lerp(a.z, to[2], k)); b.air = Math.sin(k * Math.PI) * 2.3; b.yaw = y0 + k * 9; }, ease.linear); b.air = 0;
    audio.sfx('snowfall'); audio.sfx('pof'); b.nav = nav; ctx.after(0.7, () => { b.settle('sit'); void b.play('shake'); fox.follow(); });
  }
  /** It lies still. One sound on two stones. That is the moment; then she may go over it, or put her nose into the kettle, while the fox walks across and somebody begins to laugh. */
  private async across(): Promise<void> {
    const { ctx, f, g, her } = this, m = f.plank, home = m.position.clone(), yaw0 = m.rotation.y, stones = ['chop', 'bridge'].map((x) => f.pieces.get(x).pos.clone());
    await this.show(async () => {
      if (this.at('b')?.id === 'chop') g.mark('swap'); g.mark('bridge'); this.slots.clear(); store.set('a4s3.at', '');
      void this.cam('plank', 0.9); void her.play('reach'); audio.sfx('pole'); await ctx.tween(0.6, (k) => { m.position.set(lerp(home.x, PLANK.mid[0], k), lerp(home.y, PLANK_Y - 0.0 + 0.25, k) + Math.sin(k * Math.PI) * 0.4, lerp(home.z, PLANK.mid[2], k)); m.rotation.y = lerp(yaw0, PLANK.yaw, k); });
      await ctx.tween(0.2, (k) => { m.position.y = lerp(PLANK_Y + 0.25, PLANK_Y, k * k); }, ease.linear); audio.sfx('clap', { pitch: -7 }); f.layPlank(); audio.hush(0, 0.15); audio.yes(3, 3, { pan: 0.4 }); void ctx.name('橋', [...PLANK.mid] as V3, { reach: 4, seconds: 1.6 }); g.confirm(['橋', '箸'], 'plank', { quiet: true }); await ctx.wait(1.1);
    });
    this.bridgeOpen(true); this.stay = ctx.time + 1.6; ctx.after(1.8, () => { if (!this.sung) this.sing(); }); void this.foxOver(); this.meanwhile(() => this.laughed(stones));
  }
  /** One paper step after another, very straight. */
  private async foxOver(): Promise<void> {
    const { ctx } = this, fox = this.g.fox, b = fox.body, L = PLANK.long / 2, a0 = this.on(-L - 0.40), from: V3 = [a0[0], land(a0[0], a0[2]), a0[2]]; await this.foxTo(from); if (ctx.gone) return; const nav = b.nav; b.nav = null; b.yaw = Math.PI / 2 + PLANK.yaw;
    const s0 = this.on(-L + 0.2), e0 = this.on(L - 0.2), x1 = this.on(L + 0.55), e1: V3 = [x1[0], land(x1[0], x1[2]), x1[2]]; await this.hop(from, s0); b.settle('proud'); await ctx.wait(0.2); let step = 0;
    await Promise.all([b.walkTo(e0, { speed: 0.9, free: true }), ctx.tween(2.4, (k) => { const n = Math.floor(k * 9); if (n !== step) { step = n; audio.sfx('foxstep', { gain: 1 }); } }, ease.linear)]);
    await this.hop(e0, e1); b.settle('sit'); b.nav = nav; await ctx.wait(2.2); if (!ctx.gone && this.part < 6) fox.follow();
  }
  /** She reads the one stone, she reads the other, and something begins to shake inside the haystack. While she says it they all come round, and then they sit face to face. */
  private async laughed(stones: readonly Vector3[]): Promise<void> {
    const { ctx, f } = this, t = f.three, here = (): boolean => this.part === 4; t.all((e) => e.settle('sit')); t.nagi.lookAt([stones[0].x, 0.3, stones[0].z]); await ctx.wait(0.7); t.nagi.lookAt([stones[1].x, 0.3, stones[1].z]); await ctx.wait(0.7); t.nagi.lookAt(null); if (!here()) return;
    void t.nagi.play('laughing'); ctx.after(0.9, () => audio.sfx('laugh')); ctx.after(1.8, () => audio.sfx('laugh', { pitch: 2 })); audio.hush(1, 1.6); this.tunes(); await ctx.wait(2.7); if (!here()) return;
    void this.say.nagi.say('n.bridge', { hold: 3.4 }); await this.scrape(180, 2); audio.cue('solved'); void f.fire.to(1.3, 0.5, 1.5).then(() => f.fire.to(1, 1.4)); this.warmer(); if (!here()) return; void f.place.sky.go(2.9, 10);
    await this.nobodyBegins(); if (!here() || this.is('cups')) return;
    // he has waited a hundred years for that word; and somebody has a bill in his pocket that is worth nothing now
    audio.sfx('pop'); void t.koishi.play('bristle'); f.bill.visible = true; f.billAt(0); void t.beru.play('proudly'); await ctx.wait(0.7); void this.say.beru.say('be.paid', { hold: 1.8 }); f.billPaid(); await ctx.wait(1.3); void t.beru.play('feed'); await ctx.wait(0.45); await ctx.tween(0.9, (k) => f.billAt(k), ease.inOut); f.bill.visible = false; audio.sfx('fire'); void ctx.tween(0.4, (k) => { t.beru.flame = 0.4 + 0.6 * k; }).then(() => ctx.tween(1.4, (k) => { t.beru.flame = 1 - k; }));
  }

  // ─────────────────────────────────────────────────────────── E4 · somebody has to begin

  /** The kettle sings: somebody should do something. */
  private sung = false;
  /** Face to face at last. A very deep breath, all at once, and nothing. */
  private async nobodyBegins(): Promise<void> {
    const { ctx, f } = this, t = f.three, P = f.pieces; void t.nagi.play('begin'); void this.say.nagi.say('n.say', { hold: 1.3 }); ctx.after(0.5, () => { void t.beru.play('begin'); void this.say.beru.say('be.say', { hold: 1.3 }); }); audio.sfx('breathe', { gain: 0.4, delay: 0.9 });
    t.koishi.lookAt(t.nagi); await ctx.wait(1.3); t.koishi.lookAt(t.beru); await ctx.wait(1.4); void t.koishi.play('begin'); await ctx.wait(0.6); void P; await this.spoken(); t.koishi.lookAt(null);
  }
  /** 言: what he has instead of a voice. It comes to the stand once, and stays there. */
  private async spoken(): Promise<void> {
    const s = this.f.pieces.get('say'), k = this.f.three.koishi.pos; if (s.show > 0.5 || this.part !== 4) return; s.set({ at: [k.x - 0.1, 0.5, k.z + 0.2], size: 0.4 }); s.show = 1; s.where = 'busy'; audio.sfx('scrape'); await this.f.pieces.fly(s, { ...fitting('stone', 0, 1), size: 1 }, 0.8, 0.8); s.where = 'rack:stone0'; audio.sfx('stamp');
  }
  private sing(): void { const { ctx, f } = this; this.sung = true; f.steam.on[2] = 1; audio.sfx('whistle', { gain: 0.5 }); const stop = ctx.every(5.5, () => { if (this.is('cups') || this.is('tea')) { stop(); return; } if (this.free) { audio.sfx('whistle', { gain: 0.35 }); void ctx.tween(0.8, (k) => { f.kettle.rotation.z = Math.sin(k * 40) * 0.05 * (1 - k); }, ease.linear); } }); }
  private cupsOut(): void { const f = this.f; for (const c of f.cups) c.visible = true; for (let i = 3; i < 7; i++) f.steam.on[i] = 0.7; f.steam.on[2] = 0.45; }
  private leafInCup(): void { const p = this.f.pieces.get('leaf'), c = this.f.cups[3].position; p.home = { at: [c.x + 0.015, c.y + 0.045, c.z], yaw: 0.05, lean: -0.12, roll: -0.16, size: 0.62 }; p.set(p.home); p.show = 1; if (p.where === 'gone') p.where = 'home'; }
  /**
   * Four empty cups. She pours for the three, and each of them drinks and has seen nothing. Then her own is left, and nobody pours for himself: three people cough.
   * One hand goes to the kettle, a second, a third. The first thing they do together in a hundred years, one step before they find the word for it, and they
   * do it because she left something undone. Nobody says a word about it, the voice neither.
   */
  private async tea(): Promise<void> {
    const { ctx, f, g, her } = this;
    await this.show(async () => {
      g.mark('cups'); void her.play('reach'); audio.sfx('open');
      for (const [i, c] of f.cups.entries()) { const y = c.position.y; c.visible = true; void ctx.tween(0.34, (k) => { c.position.y = y + (1 - k) * 0.5; c.scale.setScalar(0.3 + 0.7 * k); }, ease.back); audio.sfx('glass', { pitch: i * 3, gain: 0.6 }); await ctx.wait(0.16); }
      f.three.all((e) => { void e.play('over'); }); await ctx.wait(0.25);
    });
  }
  /** The kettle goes somewhere, in a soft arc. */
  private kj = 0;
  private async bring4(to: readonly [number, number, number], sec: number, arc = 0.2): Promise<void> { const k = this.f.kettle.position, a = k.clone(), j = ++this.kj; await this.ctx.tween(sec, (t) => { if (j === this.kj) k.set(lerp(a.x, to[0], t), lerp(a.y, to[1], t) + Math.sin(t * Math.PI) * arc, lerp(a.z, to[2], t)); }, ease.inOut); }
  /** Where the kettle is (its hook) when its spout is over a cup. */
  private over4(c: { x: number; y: number; z: number }): [number, number, number] { return [c.x - 0.106, c.y + 0.80, c.z + 0.058]; }
  /** Tilts, a thin green line falls into the cup, and up again. */
  private async tip(c: { x: number; y: number; z: number }): Promise<void> {
    const { ctx, f } = this, k = f.kettle, st = f.stream, z0 = 0; await ctx.tween(0.22, (t) => { k.rotation.z = z0 - 0.62 * t; }, ease.out);
    st.position.set(c.x, c.y + 0.80 - 0.435, c.z); st.visible = true; void ctx.tween(0.16, (t) => { st.scale.set(1, 0.30 * t + 0.001, 1); }); for (let n = 0; n < 5; n++) audio.sfx('plip', { gain: 0.45, pitch: n * 2 - 3, delay: 0.1 + n * 0.13 }); audio.sfx('pool', { gain: 0.25, pitch: 7 });
    await ctx.wait(0.7); st.visible = false; await ctx.tween(0.16, (t) => { k.rotation.z = z0 - 0.62 * (1 - t); });
  }
  private async home4(sec = 0.6): Promise<void> { const k = this.f.kettle, j = this.kj + 1; await this.bring4(KETTLE, sec, 0.12); if (j !== this.kj) return; k.position.set(...KETTLE); k.rotation.z = 0; audio.sfx('tok', { gain: 0.3 }); }
  /** For one of the three. He drinks, and the horizon is very interesting. The next cup can be clicked as soon as the tea is in this one. */
  private async pour(i: 0 | 1 | 2): Promise<void> {
    const { ctx, f, g, her } = this, t = f.three, who = [t.koishi, t.nagi, t.beru][i], c = f.cups[i].position;
    await this.show(async () => {
      void her.walkTo([TEA[0], TEA[2]], { face: [TEA[0] - 2, TEA[2] - 0.4] }); g.mark(`pour${i}`); her.settle('holdOut'); audio.sfx('creak', { gain: 0.25, pitch: 6 });
      await this.bring4(this.over4(c), 0.6, 0.25); await this.tip(c); audio.yes(([0, 1, 2] as const).filter((n) => this.is(`pour${n}`)).length, 3, { pan: g.pan({ pos: who.pos }) });
    });
    her.settle('stand'); void ctx.tween(0.9, (q) => { f.steam.on[3 + i] = 0.7 * q; }); void this.home4(); void who.play('sip' as never); audio.sfx('breathe', { gain: 0.2 }); ctx.after(0.35, () => t.all((e) => { if (e !== who) void e.play('over'); }));
    if (i !== 0 && !this.is('pour0')) { const o = f.cups[0].position, x = o.x; void ctx.tween(0.18, (q) => { o.x = x + 0.06 * q; }); audio.sfx('scrape', { gain: 0.35, pitch: 7 }); }      // his cup has come a little nearer. Nobody has seen him do it
    this.wait4();
  }
  private async ahem(): Promise<void> { const { ctx, f } = this; f.three.all((e, _w, i) => { ctx.after(i * 0.30, () => { void e.play('ahem'); audio.sfx('cough', { pitch: [-9, -5, -2][i], gain: 0.6, pan: [-0.1, 0.35, -0.4][i] }); }); }); await ctx.wait(1.3); }
  /** Her own cup. Oh no. */
  private async mine(): Promise<void> {
    if (this.served) { await this.together(); return; } const { ctx, f, her } = this, k = f.kettle, y = KETTLE[1];
    await this.show(async () => { void her.play('reach'); await ctx.tween(0.35, (t) => { k.position.y = y + 0.05 * t; k.rotation.y = 0.5 + 0.25 * t; }); await this.ahem(); await ctx.tween(0.25, (t) => { k.position.y = y + 0.05 * (1 - t); k.rotation.y = 0.75 - 0.25 * t; }); audio.sfx('tok', { gain: 0.3 }); });
  }
  private get served(): boolean { return this.is('pour0') && this.is('pour1') && this.is('pour2'); }
  /** All three have tea. If she does nothing now, that is exactly right. */
  private wait4(): void { if (this.served && !this.is('tea')) this.ctx.after(1.7, () => { if (this.free && this.part === 4 && !this.is('tea')) void this.together(); }); }
  /**
   * Nobody pours for himself. Three people cough; three hands go to the same handle; she holds out her empty cup, and the kettle goes from hand to hand until it is full. Ten seconds, and no word.
   * Then they drink, and in her own cup lies a leaf: over it the steam stands still, lines over a round mouth.
   */
  private async together(): Promise<void> {
    if (this.is('tea')) return; await this.settled(); if (this.is('tea') || !this.free) return; const { ctx, f, g, her } = this, t = f.three, k = f.kettle, mine = f.cups[3].position, from = mine.clone(), bases = [t.koishi, t.nagi, t.beru].map((e) => e.base), hands = { at: k.position, all: 0 };
    const held = [TEA[0] - 0.36, 0.60 + her.pos.y, TEA[2] + 0.02] as const, cup = (q: number): void => { mine.set(lerp(from.x, held[0], q), lerp(from.y, held[1], q) + Math.sin(q * Math.PI) * 0.35, lerp(from.z, held[2], q)); };
    await this.show(async () => {
      void this.cam('tea', 1.2); void her.walkTo([TEA[0], TEA[2]], { face: [TEA[0] - 2, TEA[2]] }); this.kj++; k.position.set(...KETTLE); k.rotation.z = 0; void this.ahem(); await ctx.wait(1.0);
      // one hand goes to the handle, a second, a third. They meet, and nobody was ever there
      for (const [n, e] of [t.beru, t.nagi, t.koishi].entries()) ctx.after(n * 0.22, () => { void e.play('fetch'); audio.sfx('scrape', { gain: 0.25, pitch: 4 + n * 2 }); }); await ctx.wait(0.9); audio.sfx('clap', { gain: 0.35, pitch: 6 }); void ctx.tween(1.0, (q) => { k.rotation.z = Math.sin(q * 22) * 0.16 * (1 - q); }, ease.linear); await ctx.wait(0.9);
      // so she does the only thing that is left: she holds out her empty cup, with both hands
      her.settle('holdOut'); audio.sfx('glass', { gain: 0.3 }); await ctx.tween(0.5, cup, ease.inOut); await ctx.wait(0.5);
      // and it goes from hand to hand
      t.all((e) => { e.passing = hands; e.lookAt({ pos: k.position }); e.settle('pass'); }); audio.sfx('creak', { gain: 0.3, pitch: 4 }); const tok = (who: 'lantern' | 'stone' | 'river', p: number): void => { audio.sfx('say', { who, pitch: p, gain: 0.5 }); audio.sfx('tok', { gain: 0.25, pitch: p }); };
      await this.bring4([-0.78, 1.24, -0.95], 0.6, 0.1); tok('lantern', 3); await ctx.wait(0.2); await this.bring4([1.02, 1.20, -1.02], 0.75, 0.35); tok('stone', 5); await ctx.wait(0.2); await this.bring4([1.34, 1.26, -0.12], 0.5, 0.1); tok('river', 7); await ctx.wait(0.15);
      void ctx.tween(0.5, (q) => { hands.all = 0.75 * q; }); audio.sfx('chime', { gain: 0.35 }); await this.bring4(this.over4(mine), 0.7, 0.12); await this.tip(mine); void her.play('nod'); g.mark('tea'); void this.spoken(); await ctx.wait(0.3);
    });
    void ctx.tween(0.5, (q) => { hands.all = 0.75 * (1 - q); }); void this.home4(0.8).then(() => { t.all((e, _w, n) => { if (e.base === ('pass' as never)) e.settle(bases[n]); e.lookAt(null); delete e.passing; void e.play('sip' as never); }); });
    her.settle('stand'); await ctx.tween(0.6, (q) => cup(1 - q), ease.inOut); mine.set(...CUPS[3]); this.cupsOut(); this.leafInCup(); const p = f.pieces.get('leaf'); p.show = 0; void f.pieces.grow(p, 1, 0.5); audio.sfx('plip');
    // the picture goes down to her cup, unless she is on her way already
    if (this.part !== 4 || this.is('words')) return; if (!her.walking && !this.held) { this.stay = ctx.time + 3.6; void this.cam('cup', 1.4); void her.walkTo([1.46, 1.68], { face: [2.12, 2.3] }); void g.fox.sit([3.05, 1.15], { speed: 3.4, look: [2.12, 0.5, 2.3] }).then(() => ctx.wait(2.5)).then(() => { if (!ctx.gone && this.part < 6) g.fox.follow(); }); }
    audio.sfx('breathe', { gain: 0.3 }); await f.breath(ctx, 1); await ctx.wait(1.9); void f.breath(ctx, 0);
  }
  /** 葉言: three heads tilt. 言葉: the leaves of talking. */
  private async order(): Promise<void> {
    const { ctx, f, g } = this, P = f.pieces, leaf = P.get('leaf'), say = P.get('say'), right = leaf.where === 'rack:stone1';
    await this.show(async () => {
      if (!right) { void P.fly(say, fitting('stone', 1, 2), 0.3, 0.1); await ctx.wait(0.5); f.three.all((e, _w, i) => { ctx.after(i * 0.18, () => { void e.play('tilting'); audio.sfx('say', { who: (['stone', 'river', 'lantern'] as const)[i], pitch: 6 }); }); }); await ctx.wait(1.3); this.free1(leaf); void P.fly(say, fitting('stone', 0, 1), 0.3, 0.1); await P.back(leaf, 0.6); this.misses++; this.keep(); return; }
      this.slots.clear(); await P.fly(say, fitting('stone', 0, 2), 0.3, 0.08); audio.yes(1, 2, { pan: -0.4 }); g.mark('words'); this.keep(); void ctx.name('葉', [RACK.at[0], 0.6, RACK.at[2]], { reach: 3, seconds: 1.2 }); this.tunes(); await ctx.wait(0.4);
      for (const [i, id] of (['ko', 'to', 'ha'] as const).entries()) { const p = P.get(id); p.set({ at: [f.three.nagi.pos.x + 0.2, 1.2, f.three.nagi.pos.z + 0.3], size: 0.5 }); p.show = 1; p.where = 'busy'; void P.fly(p, fitting('slat', i, 3), 0.7, 0.9).then(() => { p.where = `rack:slat${i}`; p.size = 1; p.dirty = true; audio.sfx('clap', { pitch: -4, gain: 0.5 }); }); await ctx.wait(0.2); }
    });
    if (!right) return; // she reads it out. Something is missing, and something begins to hang from the beam over it
    ctx.after(0.6, () => { if (this.part !== 4) return; f.icicle.visible = true; void ctx.tween(0.7, (k) => f.icicle.scale.set(1, k, 1), ease.out); audio.sfx('freeze', { gain: 0.5 }); this.drop(); });
    this.meanwhile(async () => { await ctx.wait(0.5); if (this.part !== 4) return; void f.three.nagi.play('think' as never); await this.say.nagi.say({ text: 'こと…は？', romaji: 'koto… ha?' }, { hold: 1.8 }); if (this.part === 4) { void f.three.nagi.play('shake'); void f.three.beru.play('shake'); } });
  }
  private wordSlats(): void { for (const [i, id] of (['ko', 'to', 'ha'] as const).entries()) this.stand(id, 'slat', i, 3); this.drop(); }
  /** The icicle drips. It is not in a hurry. */
  private dripping = false;
  private drop(): void { if (this.dripping) return; this.dripping = true; const { ctx, f } = this, stop = ctx.every(2.6, () => { if (this.part !== 4) { stop(); return; } if (!this.free) return; audio.sfx('plip', { gain: 0.35 }); void f.fall(ctx, 0.35); }); }
  private async drip(): Promise<void> {
    const { ctx, f, g } = this, P = f.pieces, t = f.three; audio.learn('ことば', 'all');
    await this.show(async () => {
      void this.her.play('reach'); audio.sfx('glass', { gain: 0.5 }); void ctx.tween(0.5, (k) => { f.icicle.rotation.z = Math.sin(k * 20) * 0.10 * (1 - k); }, ease.linear); await ctx.wait(0.2); await f.fall(ctx, 0.32, true); audio.sfx('plip'); audio.sfx('plip', { delay: 0.12, pitch: 4 });
      P.write(P.get('ha'), 'ば'); void P.shiver([P.get('ha')], 0.4); await ctx.wait(0.35); void t.nagi.play('surprise'); g.mark('kotoba'); audio.yes(2, 2, { pan: -0.4 }); audio.tune('ことば', 'all'); g.confirm(['言葉'], 'stand', { at: [RACK.at[0], 1.9, RACK.at[2]] }); g.confirm(['葉'], 'cup', { quiet: true }); void this.say.nagi.say({ text: 'ことば！', romaji: 'kotoba!' }, { hold: 1.2 }); await ctx.wait(0.5);
    });
    this.meanwhile(async () => { await ctx.wait(1.3); await this.evening(); });
  }
  /** They all start at once: a hundred years of small talk in four seconds. */
  private async talk(): Promise<void> {
    const { ctx, f, say } = this, t = f.three; t.all((e) => e.settle('talk' as never));
    const N = ['かに！', 'さむい！', 'はなび！', 'おおきい！', 'ねこ！', 'あめ！'], B = ['ゼロ！', 'ワン！', 'トイレ！', 'ハイ！', 'ケーキ！', 'コーヒー！'], K = ['山', '大', '火', '川', '木', '人'];
    for (let i = 0; i < 6; i++) { void say.nagi.say({ text: N[i] }, { now: true, hold: 0.7 }); ctx.after(0.28, () => { void say.beru.say({ text: B[i] }, { now: true, hold: 0.7 }); }); void this.cuts.say(K[i]); audio.sfx('laugh', { gain: 0.3, pitch: i - 2 }); void [t.nagi, t.beru, t.koishi][i % 3].play((['laugh', 'clap', 'joy'] as const)[i % 3] as never); await ctx.wait(0.68); }
    t.all((e) => e.settle('sit'));
  }
  /** Nobody looks at the time: while they talk the day goes, the lanterns come, and the first thing she writes down leans against the bench. She walks about among all that. */
  private async evening(): Promise<void> {
    const { ctx, f, g } = this, P = f.pieces, b = f.board, y = b.position.y; this.tunes(); this.warmer(); f.steam.on[2] = 0.3; const dusk = f.place.sky.go(5, 6.5), chat = this.talk();
    for (const id of ['say', 'leaf', 'ko', 'to', 'ha']) void P.grow(P.get(id), 0, 0.6); f.icicle.visible = false; ctx.after(1.4, () => { void ctx.tween(0.5, (k) => f.packed(k), ease.inOut); });
    b.visible = true; f.leafLine(0); audio.sfx('clap', { pitch: -8 }); await ctx.tween(0.4, (k) => { b.position.y = y + (1 - k) * 0.6; }, ease.back); g.confirm(['言葉', '葉', '小'], 'board', { quiet: true }); void ctx.tween(2.2, (k) => f.leafLine(k), ease.linear).then(() => this.say.nagi.say('n.leaf', { hold: 2.6 }));
    void g.fox.sit([LAST.fox[0], LAST.fox[2]], { pose: 'lie' }); await chat; this.cuts.clear(); void dusk; f.packed(1); await this.nameless();
  }

  // ─────────────────────────────────────────────────────────── E5 · one tag left

  /** Everyone knows what it is called. Two of them can write it, both at the same moment. The third one lifts his arm, looks at his feet, and puts down everything he has. */
  private async nameless(): Promise<void> {
    const { ctx, f, g } = this, t = f.three, P = f.pieces, fox = g.fox; if (this.held) { P.held = null; this.her.settle('stand'); } for (const id of ['toy', 'toy1', 'toy2']) if (P.get(id).show > 0) void P.grow(P.get(id), 0, 0.4); this.slots.clear(); if (fox.mode !== 'stay') void fox.sit([LAST.fox[0], LAST.fox[2]], { pose: 'lie' });
    if (!this.her.walking) { this.stay = ctx.time + 2.9; void this.cam('tag', 1.3); } await ctx.wait(0.6); f.board.visible = false; /* somebody has taken the paper down, nobody has seen who: from now on the fox stands there, and it is made of writing itself */ void g.tell('s43.tag'); await ctx.wait(1.0);
    const bring = async (ids: readonly string[], kind: Kind, from: V3): Promise<void> => { for (const [i, id] of ids.entries()) { const p = P.get(id); p.set({ at: from, size: 0.5 }); p.show = 1; p.where = 'busy'; void P.fly(p, fitting(kind, i, 3), 0.7, 0.8).then(() => { p.where = `rack:${kind}${i}`; p.size = 1; p.dirty = true; audio.sfx(kind === 'slat' ? 'clap' : 'ornament', { pitch: -4, gain: 0.5 }); }); await ctx.wait(0.22); } await ctx.wait(0.6); };
    void t.nagi.play('yours'); audio.cue('tegami'); void this.say.nagi.say({ text: 'てがみ。', romaji: 'Tegami.' }, { hold: 1.8 }); const a = bring(['te', 'ga', 'mi3'], 'slat', [t.nagi.pos.x + 0.1, 1.2, t.nagi.pos.z + 0.3]); await ctx.wait(0.7);
    void t.beru.play('yours'); void this.say.beru.say({ text: 'テガミ。', romaji: 'Tegami.' }, { hold: 1.8 }); ctx.after(1.1, () => { void ctx.reveal.flood(CHAN.lit, [RACK.at[0], 1.3, RACK.at[2]], { seconds: 0.6, reach: 3 }); }); await Promise.all([a, bring(['te2', 'ga2', 'mi4'], 'lamp', [t.beru.pos.x, 1.4, t.beru.pos.z + 0.3])]);
    // both look at him. He lifts his arm, stops, looks at his feet
    t.nagi.lookAt(t.koishi); t.beru.lookAt(t.koishi); t.koishi.lookAt(null); void t.koishi.play('almost'); await ctx.wait(1.2); ctx.after(1.6, () => { t.nagi.lookAt(null); t.beru.lookAt(null); });
    for (const id of ['dog', 'paper', 'flower', 'water2', 'hand', 'heart', 'fire2']) { const p = P.get(id); p.set({ at: [t.koishi.pos.x, 0.6, t.koishi.pos.z + 0.2], size: 0.3 }); p.show = 1; p.where = 'busy'; void P.fly(p, p.home, 0.6, 0.7).then(() => { p.where = 'home'; audio.sfx('stamp', { gain: 0.4, pitch: -2 }); }); await ctx.wait(0.13); } this.ready = true;
  }
  /** The seven stones lie there: the last question can be asked. */
  private ready = false;
  /** The slats stand apart: て, and かみ. */
  private apart(k: number): void { apart(this.f, k); }
  /** Two drops of rain, for the last time. */
  private async shake(): Promise<void> {
    const { ctx, f, g } = this, P = f.pieces, p = P.get('ga');
    await this.show(async () => { void this.her.play('reach'); await P.shiver([p], 0.35); audio.sfx('split'); audio.sfx('plip'); audio.sfx('plip', { delay: 0.14, pitch: 5 }); P.write(p, 'か'); void f.roll(ctx, p.pos); g.mark('drops'); await ctx.wait(0.4); audio.beat('か', 0.7); await ctx.tween(0.6, (k) => this.apart(k), ease.back); this.apart(1); void f.three.nagi.play('surprise'); await ctx.wait(0.3); });
    if (this.at('rack:stone0') && this.at('rack:stone1')) await this.last();   // both stones stood there already: that was right, too
  }
  /** Which stones carry this name? */
  private async last(): Promise<void> {
    const { ctx, f, g } = this, P = f.pieces, a = this.at('rack:stone0'), b = this.at('rack:stone1'), fox = g.fox, slats = ['te', 'ga', 'mi3'].map((x) => P.get(x));
    const out = async (p: Piece): Promise<void> => { this.free1(p); audio.sfx('roll'); await P.back(p, 0.7); this.keep(); };
    const gag = async (p: Piece): Promise<boolean> => {
      switch (p.glyph) {
        case '犬': fox.settle('sulk'); void fox.do('offended'); audio.sfx('bark', { gain: 0.35 }); await ctx.wait(1.4); break;
        case '花': void fox.do('tilt'); await ctx.wait(0.9); void fox.do('sniff'); await ctx.wait(0.9); break;
        case '水': { audio.sfx('foxhop'); const h = this.her.pos; void fox.sit([h.x - 0.6, h.z + 0.25], { speed: 6 }); await ctx.wait(1.3); break; }
        case '心': void fox.do('nod'); await ctx.wait(1.3); break;
        case '火': audio.sfx('foxhop'); void fox.sit([LAST.fox[0] + 1.6, LAST.fox[2] + 1.1], { speed: 5 }); await ctx.wait(1.2); break;
        default: return false;
      }
      return true;
    };
    for (const p of [a, b]) if (p && p.glyph !== '手' && p.glyph !== '紙') { this.misses++; await this.show(async () => { await gag(p); await out(p); fox.settle('lie'); }); return; }
    if ((a ? 1 : 0) + (b ? 1 : 0) === 1 || !this.is('drops')) audio.yes(a && b ? 2 : 1, 2, { pan: -0.4 });
    if (!a || !b) { if (!this.is('drops') && (b?.glyph === '紙' || a?.glyph === '紙')) { await this.show(async () => { await P.shiver(slats, 0.6); audio.sfx('plip'); void f.fall2(ctx, P.get('ga').pos); await ctx.wait(0.8); }); } return; }
    if (a.glyph !== '手') { /* (a climb from before: they stand the wrong way round) */ this.misses++; await this.show(async () => { audio.sfx('clap', { pitch: -2, gain: 0.5 }); void ctx.tween(0.5, (k) => { for (const [i, p] of slats.entries()) { p.pos.y = fitting('slat', i, 3).at[1] + Math.abs(Math.sin(k * Math.PI * 2)) * 0.16 * (1 - k * 0.5); p.dirty = true; } }, ease.linear).then(() => this.apart(this.is('drops') ? 1 : 0)); await ctx.wait(0.6); this.slots.clear(); void P.back(a, 0.6); await P.back(b, 0.7); this.keep(); }); return; }
    if (!this.is('drops')) { await this.show(async () => { await P.shiver(slats, 0.7); void f.fall2(ctx, P.get('ga').pos); audio.sfx('plip'); await ctx.wait(0.6); }); return; }
    await this.leave();
  }
  /** The fox lies exactly where IV-4 finds him: he always stops a hand's breadth early, the rest he slides while the camera moves. */
  private async foxHome(): Promise<void> {
    const { ctx, g } = this, b = g.fox.body, [x, , z] = LAST.fox; if (Math.hypot(b.pos.x - x, b.pos.z - z) > 0.5) await g.fox.sit([x, z], { pose: 'lie' });
    const x0 = b.pos.x, z0 = b.pos.z; void b.turnTo(LAST.foxYaw); await ctx.tween(0.9, (k) => { b.pos.x = lerp(x0, x, k); b.pos.z = lerp(z0, z, k); }, ease.inOut); b.settle('lie');
  }
  /** All three fittings are full. The two stones stand next to each other and do not join. The small stone looks up. */
  private async leave(): Promise<void> {
    const { ctx, f, g, her } = this, t = f.three;
    await this.show(async () => {
      g.mark('done'); this.slots.clear(); store.set('a4s3.at', ''); g.fox.settle('lie'); for (const id of ['dog', 'flower', 'water2', 'heart', 'fire2']) void f.pieces.grow(f.pieces.get(id), 0, 0.5); void her.walkTo(LAST.her, { face: LAST.herYaw }); const lies = this.foxHome(); void this.cam('rack', 2.6); void ctx.tween(2.6, (k) => { f.place.sky.pan = 1 - k; }, ease.soft); await ctx.wait(2.4); t.koishi.lookAt([RACK.at[0], 1.0, RACK.at[2]]); void t.koishi.play('look'); await ctx.wait(1.2); await lies;
    });
    // IV-4 goes on in the same picture
    void (game.have.includes('a4s4') && !game.visiting ? ctx.app.go('a4s4', 'word', { cut: true }) : game.next()); // (who only came to see it goes back to where she was)
  }

  // ─────────────────────────────────────────────────────────── the fox helps, by accident

  private helping = false;
  private async help(fn: () => Promise<void>): Promise<void> { if (this.helping || !this.free) return; this.helping = true; try { await fn(); } finally { this.helping = false; } }
  /** The fox runs to a thing, leans against it, looks the other way. */
  private async shove(at: V3): Promise<void> { const { ctx, g } = this, fox = g.fox; fox.show(); await Promise.race([fox.sit([at[0] + 0.45, at[2] + 0.35], { speed: 4.5, pose: 'stand', look: at }), ctx.wait(2.4)]); void fox.do('push'); await ctx.wait(0.45); audio.sfx('foxhop'); fox.body.settle('innocent'); ctx.after(2.2, () => fox.follow()); }
  private at3(p: Piece): V3 { return [p.pos.x, p.pos.y, p.pos.z]; }
  /** The old lady goes by herself: she hops, and she is not slow. */
  private async hops(to: V3): Promise<void> {
    const { ctx, f } = this, m = f.mum.mesh; if (this.carrying) this.down(); const a = m.position.clone(), n = Math.max(3, Math.round(Math.hypot(to[0] - a.x, to[2] - a.z) / 0.9)), yaw = Math.atan2(to[0] - a.x, to[2] - a.z); let i = 0;
    await ctx.tween(n * 0.24, (k) => { const x = lerp(a.x, to[0], k), z = lerp(a.z, to[2], k); m.position.set(x, land(x, z) + Math.abs(Math.sin(k * n * Math.PI)) * 0.26, z); m.rotation.set(0, yaw, Math.sin(k * n * Math.PI * 2) * 0.05); if (Math.floor(k * n) !== i) { i = Math.floor(k * n); audio.sfx('tok', { gain: 0.4 }); } }, ease.linear); this.mumAt();
  }

  private hints(): void {
    const { g, f } = this, P = f.pieces, t = f.three, up = (id: string) => P.get(id), rack: V3 = [RACK.at[0], 0.6, RACK.at[2]];
    const push = (id: string, half?: 0 | 1): Promise<void> => this.help(async () => { const p = up(id); if (this.held !== p) await this.shove(this.at3(p)); await this.put(half, p); });
    g.hint({ id: 'hello', open: () => this.part === 0, look: () => ({ at: { pos: t.koishi.pos, lift: 0.8 }, thing: 'three people at the cold fire' }) });
    g.hint({ id: 'fire', ...many(3, () => this.lit().length), open: () => this.part === 1, look: () => ({ at: { pos: t.koishi.pos, lift: 0.8 }, thing: 'three open mouths' }), think: () => ({ a: { pos: t.nagi.pos, lift: 1.2 }, aName: 'three open mouths', b: rack, bName: 'empty stand' }), sign: () => '火', about: { verb: 'put', needs: 'three people who say the same word at the same moment', kanji: 'the picture on the stone tells which hi it is', funny: 'the sun looks into the bowl' },
      show: async () => { for (const [id, s] of [['fire', 'stone'], ['hi', 'slat'], ['hi2', 'lamp']] as const) if (this.at(`rack:${s}0`)?.id !== id) { await push(id); break; } } });
    const has = (id: string): boolean => this.held?.id === id; // (with a piece in her hands the talk is about where it goes)
    // The four lines about the old lady mean her, as long as she sits somewhere; on the back of the courier they mean where she is to go
    { const lady = { pos: f.mum.mesh.position, lift: 0.45 }, bath = () => (this.carrying ? [SPRING.at[0] - 0.3, 0.5, SPRING.at[2]] as V3 : lady), tap = () => (this.carrying ? { pos: t.beru.pos, lift: 1.2 } : lady); g.names({ 'goal.4-3.c': bath, 'goal.4-3.bath': bath, 'goal.4-3.d': tap, 'goal.4-3.tap': tap, 'goal.4-3.j': () => ({ pos: up('leaf').pos, lift: 0.2 }) }); }
    g.hint({ id: 'labels', goal: () => (!this.is('me') ? (this.is('merry') ? 'goal.4-3.bath' : 'goal.4-3.c') : !this.is('me2') ? (this.is('ame') ? 'goal.4-3.tap' : 'goal.4-3.d') : 'goal.4-3.e'), ...many(2, () => (this.is('ame') ? 1 : 0) + (this.is('merry') ? 1 : 0)), open: () => this.part === 2, look: () => (has('me') ? { at: f.tins.nagi.at, thing: 'gap on the small box' } : has('me2') ? { at: f.tins.beru.at, thing: 'gap on the big box' } : this.carrying && !this.is('me') ? { at: [SPRING.at[0] - 0.3, 0.5, SPRING.at[2]] as V3, thing: 'warm water' } : this.carrying && !this.is('me2') ? { at: { pos: t.beru.pos, lift: 1.2 }, thing: 'man with the hammer' } : this.is('me') && !this.is('ame') ? { at: { pos: up('me').pos, lift: 0.2 }, thing: 'wet piece of wood in the snow' } : this.is('me2') && !this.is('merry') ? { at: { pos: up('me2').pos, lift: 0.2 }, thing: 'small lamp in the snow' } : { at: f.tins[this.is('me') ? 'beru' : 'nagi'].at, thing: 'pale mark on the label' }), think: () => (this.carrying || has('me') || has('me2') ? null : { a: { pos: f.mum.mesh.position, lift: 0.4 }, aName: 'old lady', ...(this.is('me') ? { b: { pos: t.beru.pos, lift: 1.2 }, bName: 'man with the hammer' } : { b: [SPRING.at[0] - 0.3, 0.5, SPRING.at[2]] as V3, bName: 'warm water' }) }), sign: () => (this.is('me') ? 'メ' : 'め'), about: { verb: 'change', needs: 'two labels with a hole, warm water, a hammer', kanji: '女 is the mother of め and メ', funny: 'an old lady sits on the sweets' },
      show: () => this.help(async () => {
        for (const [id, done, who] of [['me', 'ame', 'nagi'], ['me2', 'merry', 'beru']] as const) if (this.is(id) && !this.is(done)) { const p = up(id); if (this.held !== p) await this.shove(this.at3(p)); await this.fill(who, p); return; }
        const m = f.mum.mesh.position; if (!this.carrying) await this.shove([m.x, m.y, m.z]); if (!this.is('me')) { await this.hops([6.45, 0, -2.6]); await this.bathe(); } else { await this.hops([LAP[0], 0, LAP[2]]); await this.hammer(); }
      }) });
    g.hint({ id: 'plank', goal: () => (this.at('a') && this.at('b') ? 'goal.4-3.g' : 'goal.4-3.f'), ...many(2, () => (this.at('a') ? 1 : 0) + (this.at('b') ? 1 : 0), () => !(this.at('a') && this.at('b'))), open: () => this.part === 3 && f.plank.visible, look: () => (this.at('a') && this.at('b') ? { at: f.plank.position.toArray() as V3, thing: 'board with a stone for each end' } : { at: this.at('a') || this.at('b') ? hollow(this.at('a') ? 'b' : 'a').at : this.bedding ? hollow('a').at : f.plank.position.toArray() as V3, thing: this.at('a') || this.at('b') ? 'empty hole beside the water' : this.bedding ? 'golden places in the snow' : 'long board' }), think: () => (this.bedding || this.at('a') || this.at('b') ? null : { a: { pos: up('chop').pos, lift: 0.2 }, aName: 'his stone', b: { pos: up('bridge').pos, lift: 0.2 }, bName: 'hers', line: str('s43.plank') }), sign: () => '橋', about: { verb: 'put', needs: 'his stone and hers, one at each end', kanji: '橋 and 箸, one sound', funny: 'the fox flies' },
      show: () => this.help(async () => { for (const k of ['a', 'b'] as const) if (!this.at(k)) { const p = [this.held, up('chop'), up('bridge')].find((x) => x && (x.id === 'chop' || x.id === 'bridge') && (x.where === 'home' || x.where === 'held')); if (!p) return; if (this.held !== p) await this.shove(this.at3(p)); await this.bed(k, p); return; } await this.shove(f.plank.position.toArray() as V3); await this.lay(); }) });
    g.hint({ id: 'tea', goal: () => (this.is('cups') ? 'goal.4-3.i' : 'goal.4-3.h'), ...many(3, () => [0, 1, 2].filter((n) => this.is(`pour${n}`)).length, () => this.is('cups')), open: () => this.part === 4 && this.sung && !this.is('tea'), look: () => { const i = [0, 1, 2].find((n) => !this.is(`pour${n}`)); return this.is('cups') && i !== undefined ? { at: f.cups[i].position.toArray() as V3, thing: 'empty cup' } : { at: [KETTLE[0], 1.4, KETTLE[2]], thing: 'singing kettle' }; }, show: () => this.help(async () => { const i = ([0, 1, 2] as const).find((n) => !this.is(`pour${n}`)); if (!this.is('cups')) await this.tea(); else if (i !== undefined) await this.pour(i); else await this.together(); }) });
    g.hint({ id: 'words', open: () => this.part === 4 && this.is('tea') && !this.is('words'), look: () => (has('leaf') ? { at: rack, thing: 'empty place beside the stone' } : { at: f.cups[3].position.toArray() as V3, thing: 'leaf in your cup' }), think: () => (has('leaf') ? null : { a: f.cups[3].position.toArray() as V3, aName: 'leaf', b: rack, bName: 'stone that stopped talking' }), sign: () => '葉', about: { verb: 'put', needs: 'the leaf on the right side of the stone', kanji: '言 + 葉', funny: 'three tilted heads' }, show: () => push('leaf', 1) });
    g.hint({ id: 'drops', open: () => this.part === 4 && this.is('words'), look: () => ({ at: { pos: f.icicle.position }, thing: 'icicle' }), think: () => ({ a: { pos: f.icicle.position }, aName: 'two drops', b: { pos: up('ha').pos, lift: 0.2 }, bName: 'last piece of wood' }), show: () => this.help(async () => { const at = up('ha').pos; await this.shove([at.x, 0, at.z + 0.2]); await this.drip(); }) });
    // The last word it does not help with. It hides behind her legs, and the others do what they can
    const drops = (): boolean => this.is('drops'), hand = (): boolean => this.at('rack:stone0')?.glyph === '手';
    g.hint({ id: 'tag', goal: () => (drops() ? 'goal.4-3.m' : 'goal.4-3.l'), ...many(2, () => (this.at('rack:stone0')?.glyph === '手' ? 1 : 0) + (this.at('rack:stone1')?.glyph === '紙' ? 1 : 0), drops), open: () => this.part === 5 && this.ready, get lines() { return drops() && (has('hand') || has('paper')) ? (['s43.place1', 's43.place2', 's43.help3'] as const) : !drops() ? (['s43.drops1', 's43.drops2', 's43.help3'] as const) : hand() ? (['s43.paper1', 's43.paper2', 's43.help3'] as const) : (['s43.half1', 's43.half2', 's43.help3'] as const); }, look: () => ({ at: drops() && (has('hand') || has('paper')) ? rack : drops() ? { pos: up(hand() ? 'paper' : 'hand').pos, lift: 0.2 } : { pos: up('ga').pos, lift: 0.3 }, thing: !drops() ? 'two loose drops' : has('hand') || has('paper') ? 'stand with room for two words' : hand() ? 'stone that says paper' : 'stone that says hand' }), act: async (n) => { const h = this.her.pos; void g.fox.sit([h.x - 0.35, h.z + 0.45], { pose: 'sit', look: null }); void t.nagi.play('yours'); if (n === 2 && !this.is('drops')) void P.shiver([up('ga')], 0.6); await this.ctx.wait(0.4); return true; },
      show: () => this.help(async () => { void t.nagi.play('yours'); await this.ctx.wait(0.5); if (!this.is('drops')) { await this.shake(); return; } if (this.at('rack:stone0')?.glyph !== '手') await this.put(0, up('hand')); else if (this.at('rack:stone1')?.glyph !== '紙') await this.put(1, up('paper')); }), about: { verb: 'change', needs: 'two drops, the end of a sleeve, a sheet of paper', kanji: '手 and 紙', funny: 'what the fox thinks of 犬 花 水 心' } });
  }

  // ─────────────────────────────────────────────────────────── a toy: whatever else goes into the spring, or under the hammer

  private dug = 0;
  /** One more stone out of the sack. */
  private async dig(): Promise<void> {
    const P = this.f.pieces, p = P.get('toy'), c = this.f.three.koishi; if (this.held === p) await P.back(p); this.free1(p); if (p.show > 0.5) await P.grow(p, 0, 0.18);
    P.write(p, TOYS[this.dug++ % TOYS.length].kanji); p.set({ at: [SACK[0], 0.25, SACK[2]], yaw: 0.4, size: 0.4 }); p.show = 1; p.where = 'busy'; c.lookAt([SACK[0], 0.4, SACK[2]]); void c.play('proud'); audio.sfx('roll', { gain: 0.6 }); await P.fly(p, p.home, 0.5, 0.6); p.size = 1; p.where = 'home'; p.dirty = true; audio.sfx('stamp', { gain: 0.5 }); c.lookAt(null);
  }
  /** One stone, three scripts: worn smooth in the water it is a river sign, a chip of it is a lantern sign. Not every stone wants to. */
  private async toy(where: 'spring' | 'hammer'): Promise<void> {
    const { ctx, f, g } = this, P = f.pieces, p = this.held, b = f.three.beru, t = TOYS.find((x) => x.kanji === p?.glyph); if (!p) return;
    await this.show(async () => {
      if (where === 'spring') {
        void this.cam('spring', 1.2); await P.put(p, { at: [SPRING.at[0] - 0.30, POOL_Y - 0.12, SPRING.at[2] + 0.34], yaw: -0.1, lean: -0.12 }, 'busy'); audio.sfx('splash'); f.steam.on[1] = 0.8; await ctx.wait(0.8); audio.sfx('bubble');
        if (t?.hira) {
          audio.sfx('melt'); P.opacity(p, 0); const at: V3 = [p.pos.x, p.pos.y + 0.205, p.pos.z + 0.11], show = await ink.fuse(ctx, { parts: [t.kanji], result: t.hira, speed: 0.75, seats: [{ x: 0.5, y: 0.5, size: 1 }], place: { position: at, rotation: [-0.06, -0.05, 0, 1], size: 0.32, style: 'paint', color: [0.985, 0.945, 0.83] } }); await ctx.wait(0.3); show.remove();
          const s = P.get('toy1'); this.free1(s); if (this.held === s) P.held = null; P.write(s, t.hira); s.set({ at: [at[0], at[1] - 0.17, at[2]], yaw: -0.1, size: 0.9 }); s.show = 1; s.where = 'busy'; s.dirty = true; audio.sfx('pof'); audio.beat(t.hira); void ctx.tween(0.8, (k) => P.opacity(p, k)); this.found(t.kanji, t.hira); await this.swim(s);
        } else { audio.sfx('sparkle'); await ctx.wait(0.9); }
        f.steam.on[1] = 0; audio.sfx('splash', { gain: 0.5 }); await P.back(p, 0.9);
      } else {
        void this.cam('hammer', 0); await P.put(p, { at: [LAP[0], land(LAP[0], LAP[2]), LAP[2]], yaw: -58 * D }, 'busy'); const y = b.yaw; void ctx.tween(0.3, (k) => { b.yaw = y + (-94 * D + Math.PI * 2 - y) * k; }); await ctx.wait(0.35); void b.play('tock'); for (const s of [0.55, 0.30, 0.30]) { await ctx.wait(s); audio.sfx('rap', { pitch: 4 }); } await ctx.wait(0.2);
        if (t?.kata) { const l = P.get('toy2'); this.free1(l); if (this.held === l) P.held = null; P.write(l, t.kata); audio.sfx('chip'); audio.sfx('ding', { gain: 0.6 }); l.set({ at: [p.pos.x, p.pos.y + 0.1, p.pos.z], size: 0.35 }); l.show = 1; l.where = 'busy'; l.dirty = true; audio.beat(t.kata); this.found(t.kanji, t.kata); await P.fly(l, { ...l.home, roll: Math.PI * 4 }, 1.15, 1.3); l.roll = 0; l.where = 'home'; l.dirty = true; audio.sfx('ornament'); } else { audio.sfx('clank'); void b.play('shake'); await ctx.wait(1.0); }
        void ctx.tween(0.4, (k) => { b.yaw = lerp(-94 * D + Math.PI * 2, y, k); }); const off = this.her.walkTo(OUT.fire, { face: 0.4 }); await P.back(p, 0.8); void this.cam('ring', 0); await Promise.race([off, ctx.wait(3)]);
      }
    }); void g;
  }
  /** Two more labels have lost a sign, and one more stone fits both of them. */
  private async mend(k: 'tent' | 'pole'): Promise<void> {
    const { ctx, f, g } = this, l = f.labels[k], p = this.held, want = k === 'tent' ? 'テ' : 'て', word = k === 'tent' ? 'テント' : 'てぶくろ', e = k === 'tent' ? f.three.beru : f.three.nagi;
    if (p?.glyph !== want || p.stuff === 'stone') { audio.sfx('tok', { gain: 0.5 }); this.pulse(l.stain); void e.play('over'); if (p) await f.pieces.shiver([p], 0.4); else await ctx.wait(0.7); return; }
    await this.show(async () => {
      await f.pieces.put(p, { at: [l.at[0], l.at[1] - 0.12, l.at[2] + 0.06], yaw: l.yaw, size: 0.7 }, 'busy'); await ctx.wait(0.2); void f.pieces.grow(p, 0, 0.25); f.mended(k); g.mark(`mend.${k}`); this.keep(); audio.tune(word, k === 'tent' ? 'all' : 'box'); audio.cue('secret'); g.confirm([word], `label.${k}`, { at: [l.at[0] + 0.3, l.at[1] + 0.7, l.at[2]] }); await ctx.wait(0.7);
      if (k === 'tent') { void ctx.reveal.flood(CHAN.tent, l.at, { seconds: 0.8, reach: 4 }); audio.sfx('light'); void e.play('joy'); const c = Math.cos(TENT_AT.yaw), n = Math.sin(TENT_AT.yaw), at: V3 = [TENT_AT.at[0] + n * 1.25, 0, TENT_AT.at[2] + c * 1.25]; await Promise.race([g.fox.sit([at[0], at[2]], { speed: 4.5, look: this.her }), ctx.wait(3)]); await ctx.wait(1.4); g.fox.follow(); }
      else { audio.sfx('pof'); const m = f.mitts, a = m.position.clone(), b = f.three.nagi.pos; await ctx.tween(0.7, (q) => { m.position.set(lerp(a.x, b.x + 0.1, q), lerp(a.y, b.y + 0.95, q) + Math.sin(q * Math.PI) * 0.6, lerp(a.z, b.z + 0.25, q)); m.rotation.y = q * 6.28; }, ease.linear); m.visible = false; void e.play('clap'); audio.sfx('clap', { gain: 0.4, pitch: -7 }); await ctx.wait(1.6); }
    });
  }
  private found(kanji: string, kana: string): void { const k = `toy.${kana}`; if (this.is(k)) return; this.g.mark(k); audio.cue('secret'); this.g.confirm([kana], `stone.${kanji}`, { quiet: true }); }
}
/** Stones from the sack: all of these really are the mothers of their kana. */
const TOYS: readonly { kanji: string; hira?: string; kata?: string }[] = ['天', '加', '三', '毛', '世', '八', '己', '利', '千', '二'].map((k) => { const o = ONE_STONE.find((x) => x.kanji === k), c = ONE_CHIP.find((x) => x.kanji === k); return { kanji: k, ...(o ? { hira: o.hira, kata: o.kata } : {}), ...(c ? { kata: c.kata } : {}) }; });
