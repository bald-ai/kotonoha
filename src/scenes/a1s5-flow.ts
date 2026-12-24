/**
 * The puzzle of scene 1-5 (docs/acts/act1.md §6): give the gate a face, then one ring and many words.
 *
 * What is remembered (g.mark):  asked 0 none · 1 "人？" · 2 "水？"     seen  the three lines through the crack     told  川     turned     rain
 * What lies in the ring and what hangs on the question slip is saved by the systems. Everything else follows from these, see restore().
 *
 * TO MAKE IT SHORTER after a playtest, set CUT.horns / CUT.hearing / CUT.week to true. Nothing else depends on them.
 */
import { Euler, Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Cat, Child, Courier } from '../chars';
import type { Actor } from '../core/actor';
import { damp, ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { game, stage, type Look, type Ring, type Slip, type Stage, type StrId, type TagSet } from '../game';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { V3 } from '../kit/geo';
import { clamp, lerp } from '../kit/geo';
import type { Mesh } from 'three';
import type { DoorStone, Hand } from './a1s5-folk';
import { M, type Gate } from './a1s5-gate';
import { AFTER, END, HOME, LATE, MOON, NIGHT, walk } from './a1s5-plan';
import type { Blade, Dust, Flock, Slabs } from './a1s5-things';
import { EYE, SLIDE, type Peep, type Valley } from './a1s5-valley';

export const CUT = {
  /** The two horns and their pipe: a toy, and the second meeting with 口 and 耳. */ horns: false,
  /** After 人。 the gate repeats 木 · 人 · 水 before it asks 水？. true: it asks at once. */ hearing: false,
};

export interface Parts {
  gate: Gate; hands: readonly [Hand, Hand]; stones: readonly [DoorStone, DoorStone]; slabs: Slabs; valley: Valley; peep: Peep; dust: Dust; blade: Blade; flock: Flock; bar: Mesh;
  child: Child; cat: Cat; crowd: readonly (Actor & { settle(pose: never): unknown })[];
  /** Middle of the writing: on the signpost, on the board of the small gate, and beside the charcoal drawing on the rock. */
  signpost: V3; toy: V3; drawing: { mouth: V3; ear: V3; hand: V3 };
}
/** Which flagstone says what. */
const SLAB = { who: [0, 1, 2], what: 3, child: 4 } as const;
const e = new Euler(0, 0, 0, 'YXZ'), q = new Quaternion(), v = new Vector3(), v2 = new Vector3();
const pan = (x: number): number => clamp(x / 18, -0.8, 0.8);

export class Flow {
  readonly g: Stage;
  private set!: TagSet; private ring!: Ring; private slip!: Slip; private gap: Look | null = null;
  // points that move with the gate
  private readonly boardAt = new Vector3(); private readonly ringAt = new Vector3(); private readonly slipAt = new Vector3(); private readonly crackAt = new Vector3();
  private readonly stoneTags = [new Vector3(), new Vector3()] as const; private readonly earLeaf = new Vector3(); private readonly mouthLeaf = new Vector3(); private readonly thumbLeaf = new Vector3(); private readonly handTag = new Vector3();
  /** Writing on the two boards and on the doors. */
  private board!: InkGlyphs; private doors!: InkGlyphs; private eyes!: InkGlyphs;
  private boardText = ''; private doorText = ''; private doorK = 0; private boardK = 0;
  /** Counts up whenever something else happens at the ring: loops of the state before stop by themselves. */
  private run = 0;
  /** It is thinking about an answer. */
  private reading = false;
  private shown = { x: 0, y: 0 };
  private stillT = 0; private driftT = 0; private led = false; private lastX = 0;
  private lookT = 2;
  /** Nothing at the gate can be used: a set piece is on. */
  private hold = false;

  constructor(readonly ctx: SceneCtx, readonly p: Parts) { this.g = stage(ctx, { warm: '門口耳手人木水火山川日月問聞間開閂閃閑閊好？。', sheets: 40, signs: 24 }); }

  // ───────────────────────────────────────── state

  get asked(): number { return this.g.num('asked'); }
  get awake(): boolean { return this.set.done; }
  get told(): boolean { return this.g.is('told'); }
  get turned(): boolean { return this.g.is('turned'); }
  private get sign(): string { return this.ring?.hollows.save.in[0] ?? ''; }
  /** While she is busy with the four words, the picture comes closer at the sides. */
  get closeUp(): boolean { return !this.set.done && !this.hold && !this.g.looking; }
  /** Where the picture belongs while nothing special goes on: close to the face while she stands at the gate and talks with it, wide when she walks away, and at the open doors at the end. */
  private view(): string { const h = this.ctx.player.pos; return this.turned ? 'open' : this.awake && Math.abs(h.x) < (this.at === 'near' ? 9.2 : 7.6) && h.z < (this.at === 'near' ? 6.4 : 4.6) ? 'near' : 'main'; }
  private at = 'main';
  private home(seconds = 1.8): Promise<void> { this.at = this.view(); return this.ctx.cam.play(this.at, seconds); }

  // ───────────────────────────────────────── building

  build(): void {
    const { g, ctx, p } = this, { gate } = p;
    this.track();
    this.board = ink.signs(ctx, 2); this.doors = ink.signs(ctx, 1, { big: true });
    for (let i = 0; i < 2; i++) this.board.add('門', { position: [0, -90, 0], size: 2.35, progress: 0, color: i ? [1.0, 0.88, 0.58] : [0.09, 0.07, 0.08] }); // the one on its back is only seen by moonlight
    this.doors.add('耳', { position: [0, -90, 0], size: 5.3, progress: 0, color: [0.10, 0.075, 0.08], wet: 0.8 });

    this.eyes = ink.signs(ctx, 2, { glow: true }); for (let i = 0; i < 2; i++) this.eyes.add('川', { position: [0, -90, 0], size: 1.3, progress: 0, color: [0.72, 0.9, 1.0] });

    // ---- clues
    const S = p.signpost;
    g.sign({ id: 'signpost', text: '門', at: S, size: 0.62, style: 'paint', color: '#fbf3dc', notice: 9 });
    g.sign({ id: 'toy', text: '門', at: p.toy, size: 0.5, lean: -0.07, style: 'ink', notice: 8, use: async () => { audio.sfx('knock', { pan: 0.3, pitch: 7 }); await ctx.wait(0.2); } });
    // somebody small has drawn somebody loud on the rock, and written next to it what is what
    for (const [k, c] of [['mouth', '口'], ['ear', '耳'], ['hand', '手']] as const) g.sign({ id: `drawing.${k}`, text: c, at: p.drawing[k], size: 0.8, style: 'ink', color: [0.12, 0.1, 0.11], notice: 16 });
    if (!CUT.horns) {
      g.sign({ id: 'horn.mouth', text: '口', at: [-5, 0.32, 8.06], size: 0.46, style: 'paint', color: '#fbf3dc', notice: 5, use: () => this.shout('mouth') });
      g.sign({ id: 'horn.ear', text: '耳', at: [5, 0.32, 8.06], size: 0.46, style: 'paint', color: '#fbf3dc', notice: 5, use: () => this.shout('ear') });
      ctx.interact({ id: 'horn.mouth', at: [-5, 1.44, 8.2], r: 0.8, stand: [-5, 9.6], label: 'A stone horn', use: () => this.shout('mouth') });
      ctx.interact({ id: 'horn.ear', at: [5, 1.44, 8.2], r: 0.8, stand: [5, 9.6], label: 'A stone horn', use: () => this.shout('ear') });
    }
    this.post = g.sign({ id: 'palms', text: '手', at: [M.post + 0.02, 3.85, HOME.gate[2] + 0.9], size: 0.92, style: 'paint', color: '#fff8e4', notice: 5, when: () => !this.turned && !this.hold });

    // ---- leaves: everybody has somebody else's word
    const it = (pos: Vector3) => ({ pos });
    g.leaf({ sign: '耳', at: it(this.mouthLeaf), size: 1.15, stand: [-9.2, 3.0], thing: 'shouting stone', taken: () => this.unplugged() });
    g.leaf({ sign: '口', at: it(this.earLeaf), size: 1.05, stand: [9.3, 3.0], thing: 'stone with the big ears', taken: () => { p.stones[1].bump(1.4); audio.sfx('say', { who: 'stone', pitch: 3, pan: 0.5 }); } });
    g.leaf({ sign: '手', at: it(this.thumbLeaf), size: 1.15, stand: [-11.6, 6.6], thing: 'tall stones with five ends', taken: () => { p.hands[0].set({ thumb: 0, spread: 1.1, wave: 1.6 }); audio.sfx('knock', { pan: -0.6, pitch: -4 }); ctx.after(1.4, () => p.hands[0].set({})); } });
    g.leaf({ sign: '門', at: it(this.crackAt), size: 1.3, stand: [0, -5.2], thing: 'crack in the wood', taken: () => { gate.shock(0.5); audio.sfx('creak', { gain: 0.6 }); } });

    // ---- the four tags
    this.set = g.set({
      id: 'face', flood: { seconds: 3.2, reach: 60 },
      tags: [
        { id: 'board', is: '門', at: it(this.boardAt), size: 2.0, cord: 0.45, stand: [0, 0.5], thing: 'blank board', from: [0, 12, -6.5], clue: { at: S, name: 'signpost' } },
        { id: 'mouth', is: '口', at: it(this.stoneTags[0]), size: 1.1, cord: 0.4, stand: [-8.4, 3.2], thing: 'shouting stone', from: [-10.4, 1.4, 1.4], ...(CUT.horns ? {} : { clue: { at: [-5, 1, 7.6] as V3, name: 'horn' } }) },
        { id: 'ear', is: '耳', at: it(this.stoneTags[1]), size: 1.1, cord: 0.4, stand: [8.4, 3.2], thing: 'stone with the big ears', from: [10.4, 1.8, 1.4], ...(CUT.horns ? {} : { clue: { at: [5, 1, 7.6] as V3, name: 'horn' } }) },
        { id: 'hand', is: '手', at: it(this.handTag), size: 1.15, cord: 0.4, stand: [11.4, 7.2], thing: 'tall stones with five ends', from: [13.6, 2.5, 5.4], clue: { at: [M.post, 1.2, HOME.gate[2] + 1.6], name: 'post of the gate' } },
      ],
      about: { verb: 'hang', needs: 'four parts of a face, each in the wrong place', kanji: 'mouth, ear, hand and gate are what they look like', funny: 'a tile slides off the roof, the child changes legs' },
      wrong: (n) => { if (n % 2) { gate.shock(0.8); audio.sfx('creak'); audio.sfx('chip', { delay: 0.5, gain: 0.8 }); p.dust.puff(6, 0.2, -4.6); } else { p.child.hop(0.25); audio.sfx('say', { who: 'child', pan: -0.4 }); } },
      right: () => this.wake(),
    });

    // ---- one ring, many words
    const free = () => this.set.done && !this.hold && !this.reading && !this.turned;
    this.ring = g.ring({
      id: 'gate', at: it(this.ringAt), fixed: ['門'], keep: true, drawn: false, r: 1.5, only: ['口', '耳', '手', '日', '月', '人', '木', '山', '水', '一'], label: { pos: this.boardAt, offset: [0, 4.6, 0] }, stand: [0, -3.6], thing: 'gold ring', when: free,
      about: { verb: 'put', needs: 'it can ask or listen, never both; light shows what is behind it', kanji: '門 with something inside: 問 聞 間 開', funny: '山 gets stuck, 水 is a floodgate, 木 is peace and quiet' },
      put: () => { this.run++; this.still(); this.ctx.app.lens.wide(8); /* its whole face answers */ }, out: () => { this.run++; this.still(); if (this.awake && !this.turned && !this.hold) this.rest(); },
      ready: (c) => c !== '手' || this.told, early: () => this.tugOfWar(),
      makes: { 問: (a) => this.ask(a.live), 聞: (a) => this.listen(a.live), 間: (a) => this.crack(a.live), 閃: (a) => this.flash(a.live), 閑: (a) => this.quiet(a.live), 閊: (a) => this.stuck(a.live), 閂: (a) => this.bolted(a.live) },
      signs: { 手: (a) => this.lift(a.live), 水: (a) => this.floodgate(a.live) },
      other: () => this.chew(),
    });
    this.slip = g.slip({
      id: 'answer', only: ['人', '木', '山', '川', '火', '水', '日', '月'], at: it(this.slipAt), size: 1.2, cord: 0.45, stand: [0.5, -2.7], when: () => this.awake && this.asked > 0 && !this.told && !this.turned && !this.hold,
      hung: (s) => { this.ctx.app.lens.wide(8); return this.answered(s); },
    });

    // ---- looking stones
    g.look({
      id: 'road', at: [HOME.look[0], 0.04, HOME.look[2]], shot: { eye: [0, 1.6, HOME.look[2]], look: [0, 7.6, -8], fov: 52 }, spells: '門', fit: { at: [0, 7.6, -6.6], size: 21 }, tag: this.set.tag('board'), thing: 'flat stone in the road',
      when: () => !this.hold, about: { verb: 'look', needs: 'one step in the right place', kanji: 'the gate is the sign' },
      enter: () => { if (this.turned) g.once('moon', () => { audio.cue('secret'); game.lex.see('月', `${g.place}:doorway`); ctx.after(0.8, () => { g.keep('doorway'); }); }); },
    });
    this.gap = g.look({
      id: 'gap', at: [0, 0.05, EYE[2]], shot: { eye: EYE, look: [0, EYE[1] + 0.06, -7.4], fov: 40, slide: SLIDE }, seconds: 1.1, when: () => this.awake && !this.hold && !this.turned && (this.sign === '日' || this.sign === '月'), thing: 'light on the road',
      enter: () => this.peepIn(), leave: () => this.peepOut(), update: (nx, _ny, dt) => this.peeping(nx, dt),
      about: { verb: 'look', needs: 'three things seen one after another', kanji: 'three lines side by side are 川' },
    });
    this.helps();
    ctx.interact({ id: 'bar', at: [-7.4, M.bar, HOME.gate[2] + 1.8], r: 1.1, remote: true, label: 'A long wooden bar', when: () => this.awake && !this.hold && !this.turned && !this.sign, use: () => this.tapBar() });
    ctx.interact({ id: 'child', at: { get pos() { return p.child.pos; } }, r: 0.7, stand: [-8.2, -3.6], label: 'A small stone person', when: () => !this.hold && !this.turned, use: async () => { audio.sfx('say', { who: 'child', pan: -0.4 }); void p.child.play('好'); await p.slabs.say(SLAB.child, '好'); game.lex.see('好', `${g.place}:child`); } });
    ctx.interact({ id: 'cat', at: { get pos() { return p.cat.pos; } }, lift: 0.3, r: 0.6, stand: [4.6, 0.2], label: 'A cat', use: async () => { audio.sfx('purr', { pan: 0.25 }); await p.cat.play('one'); } });
  }
  private post!: { opacity(k: number): void };

  /** The fox helps with the first of these that is open. They stand in the order of play. */
  private helps(): void {
    const { g } = this, open = () => this.awake && !this.hold && !this.reading && !this.turned, ringPos = { pos: this.ringAt }, slipPos = { pos: this.slipAt };
    const put = (c: string) => async () => { if (g.has(c)) await g.bring(this.ring.slots[0], c); };
    g.hint({ id: 'ask', open: () => open() && this.asked === 0, look: () => ({ at: ringPos, thing: 'gold ring' }), think: () => ({ a: HOME.mouthStone, aName: 'shouting stone', b: ringPos, bName: 'gold ring' }), show: put('口'), about: { verb: 'put', needs: 'a hole where a mouth would be', kanji: '口 in 門 is 問, to ask' } });
    g.hint({ id: 'hear', open: () => open() && this.asked === 1 && this.sign !== '耳', look: () => ({ at: ringPos, thing: 'big mouth' }), think: () => ({ a: HOME.earStone, aName: 'stone with the big ears', b: ringPos, bName: 'gate' }), show: put('耳'), about: { verb: 'put', needs: 'it asks and cannot hear', kanji: '耳 in 門 is 聞, to hear', funny: 'answers are blown into the grass' } });
    g.hint({ id: 'who', open: () => open() && this.asked === 1 && this.sign === '耳', look: () => ({ at: slipPos, thing: 'blank tag under the gate' }), show: async () => { if (g.has('人')) await g.bring(this.slip, '人'); }, about: { verb: 'hang', needs: 'it asked 人？ and somebody is here', kanji: '人 answers 人？' } });
    g.hint({ id: 'light', open: () => open() && this.asked === 2 && !g.is('seen') && this.sign !== '日' && this.sign !== '月', look: () => ({ at: [0, 0.2, -4.2], thing: 'thin line of light' }), think: () => ({ a: [0, 0.2, -3], aName: 'line of light', b: ringPos, bName: 'gate' }), show: put('日'), about: { verb: 'put', needs: 'where is the water? Something shines behind it', kanji: '日 or 月 in 門 is 間, the light between' } });
    g.hint({ id: 'peep', open: () => open() && this.asked === 2 && !g.is('seen'), look: () => ({ at: EYE, thing: 'crack in the gate' }), show: () => { const i = this.ctx.items.get('look:gap'); this.led = true; if (i) void this.ctx.app.use(i); }, about: { verb: 'look', needs: 'three lines, one at a time', kanji: 'three lines are 川' } });
    g.hint({ id: 'hear2', open: () => open() && this.asked === 2 && g.is('seen') && !this.told && this.sign !== '耳', look: () => ({ at: ringPos, thing: 'gate' }), think: () => ({ a: HOME.earStone, aName: 'stone with the big ears', b: ringPos, bName: 'gate' }), show: put('耳') });
    g.hint({ id: 'what', open: () => open() && this.asked === 2 && g.is('seen') && !this.told, look: () => ({ at: slipPos, thing: 'blank tag under the gate' }), think: () => ({ a: EYE, aName: 'crack in the gate', b: slipPos, bName: 'blank tag' }), show: async () => { if (g.has('川')) await g.bring(this.slip, '川'); }, about: { verb: 'hang', needs: 'what is the water behind it?', kanji: '川, seen as three lines, is the answer', funny: 'it imagines every other word behind its back' } });
    g.hint({ id: 'open', open: () => open() && this.told, look: () => ({ at: [HOME.handR[0], 3, HOME.handR[2]], thing: 'two big hands' }), think: () => ({ a: [-13, 1, 6], aName: 'big hand', b: ringPos, bName: 'gate' }), show: put('手'), about: { verb: 'put', needs: 'something has to lift the bar', kanji: 'two hands under a bar in 門 is 開' } });
    g.hint({ id: 'through', open: () => this.turned && g.is('rain') && !this.leaving, look: () => ({ at: [0, 0.5, -9], thing: 'way that is open now' }), show: () => { void this.ctx.player.walkTo([0, 0, -11]); } });
  }

  // ───────────────────────────────────────── every frame

  /** Points on things that move. */
  private track(): void {
    const { gate, hands, stones } = this.p, b = gate.body;
    b.point('board', ON.board, this.boardAt); b.point('body', ON.ring, this.ringAt); b.point('body', ON.slip, this.slipAt); b.point('body', ON.crack, this.crackAt);
    stones[0].body.point('body', ON.mouth, this.mouthLeaf); stones[1].body.point('body', ON.ear, this.earLeaf);
    stones[0].body.point('body', this.turned ? ON.tagR : ON.tagL, this.stoneTags[0]); stones[1].body.point('body', this.turned ? ON.tagL : ON.tagR, this.stoneTags[1]); // on the outside when the doors are open
    hands[0].body.point('th1', ON.thumb, this.thumbLeaf); hands[1].body.point('palm', ON.palm, this.handTag);
  }
  update(dt: number): void {
    const { gate, slabs, child, blade } = this.p, { ctx } = this;
    this.track();
    this.write(dt);
    if (this.set.done && !this.hold && !this.reading && !this.g.looking && !this.leaving && this.view() !== this.at) void this.home();
    // the child rides on the leg of the gate
    if (!this.childFree) { gate.body.point('legL', ON.leg, v); child.pos.copy(v); child.pos.y = Math.max(0, v.y); child.yaw = gate.yaw + 1.25; }
    slabs.light(ctx.mood.num('night'));
    blade.on = this.g.looking !== this.gap;
    this.moon();
    // it looks at her, then at something else, then at her again
    if (this.awake && !this.reading && !this.hold && !this.turned) {
      this.lookT -= dt; const h = ctx.player.pos;
      if (this.lookT <= 0) this.lookT = 5 + 4 * Math.abs(Math.sin(ctx.time * 1.7));
      if (this.lookT > 1.6) gate.lookAt(h.x, h.y + 0.7, h.z); else gate.lookAt(Math.sin(ctx.time * 0.9) * 30, 9, 20);
    }
  }
  childFree = false;
  /** The disc of the sky is a real moon behind the gate: it stays where it is while the camera moves. */
  private moon(): void {
    const c = this.ctx.cam, h = this.ctx.app.height, s = this.shown, d = this.disc, m = this.ctx.mood, t = this.night ? MOON.door : MOON.rise; if (!c.project(t[0], t[1], t[2], s)) return;
    d.discX = s.x / h; d.discY = 1 - s.y / h; d.discR = (MOON.r * c.pixelsPerMetre(t[0], t[1], t[2])) / h;
    if (Math.abs(m.num('discX') - d.discX) + Math.abs(m.num('discY') - d.discY) + Math.abs(m.num('discR') - d.discR) > 0.0006) m.pin(d);
  }
  private readonly disc = { discX: 0, discY: 0, discR: 0 };
  /** It has turned: the moon is behind it now. */
  private night = false;

  // ───────────────────────────────────────── writing on the gate

  /** The river, written into its eyes line by line. */
  private river3(seconds: number): Promise<void> {
    const { gate } = this.p; return this.ctx.tween(seconds, (k) => { e.set(0, gate.yaw, 0); q.setFromEuler(e); at4(q); for (let i = 0; i < 2; i++) { gate.body.point(i ? 'irisR' : 'irisL', [(i ? M.eye : -M.eye) + 0.1, 10.92, 0.44], v); this.eyes.place(i, xyz(v), Q4, 1.8); this.eyes.setProgress(i, Math.max(0.0001, k)); } }, ease.linear);
  }
  /** What stands on its two name boards, and big on its doors. */
  private say(board: string, door = '', now = false): void {
    if (board !== this.boardText) { this.boardText = board; if (board) { this.board.setChar(0, board); this.board.setChar(1, board); this.boardK = 0; } }
    if (door !== this.doorText) { if (door) { this.doors.setChar(0, door); const sun = door === '日' || door === '月'; this.doors.setColor(0, sun ? 0.72 : 0.1, sun ? 0.36 : 0.075, sun ? 0.1 : 0.08); this.doorK = 0; } this.doorText = door; }
    if (now) { this.boardK = board ? 1 : 0; this.doorK = door ? 1 : 0; this.wrote = -1; this.write(0); }
  }
  private wrote = -1;
  private readonly was = new Float32Array(5);
  /** The writing follows the gate. Nothing is touched while nothing moves. */
  private write(dt: number): void {
    const { gate } = this.p, y = gate.yaw, a = this.boardK, d = this.doorK, w = this.was;
    this.boardK = damp(a, this.boardText ? 1 : 0, 5, dt); if (Math.abs(this.boardK - (this.boardText ? 1 : 0)) < 0.004) this.boardK = this.boardText ? 1 : 0;
    this.doorK = damp(d, this.doorText ? 1 : 0, this.doorText ? 3.2 : 9, dt); if (Math.abs(this.doorK - (this.doorText ? 1 : 0)) < 0.004) this.doorK = this.doorText ? 1 : 0;
    gate.body.point('board', FRONT, v); gate.body.point('body', BACK, v2);
    const moved = Math.abs(v.x - w[0]) + Math.abs(v.y - w[1]) + Math.abs(v.z - w[2]) + Math.abs(y - w[3]) * 9 + Math.abs(v2.y - w[4]) > 0.002;
    if (moved || this.wrote < 0) {
      w[0] = v.x; w[1] = v.y; w[2] = v.z; w[3] = y; w[4] = v2.y;
      e.set(0.07, y, 0); q.setFromEuler(e); at4(q); this.board.place(0, xyz(v), Q4, 2.3); e.set(0.07, y + Math.PI, 0); q.setFromEuler(e); at4(q); this.board.place(1, xyz(v2), Q4, 2.3);
      gate.body.point('body', DOORS, v); e.set(0, y, gate.roll); q.setFromEuler(e); at4(q); this.doors.place(0, xyz(v), Q4, 5.3);
    }
    if (this.boardK !== a || this.wrote < 0) for (let i = 0; i < 2; i++) { this.board.setProgress(i, Math.max(0.0001, this.boardK)); this.board.setOpacity(i, this.boardK > 0.01 ? 1 : 0); }
    if (this.doorK !== d || this.wrote < 0) { if (this.doorText) this.doors.setProgress(0, Math.max(0.0001, this.doorK)); this.doors.setOpacity(0, this.doorText ? 1 : this.doorK); }
    this.wrote = 1;
  }
  /** A character she has made for the first time counts as a word of this place: the music gets another voice, mouth and ears fill with colour. */
  private made(c: string, live: boolean): void { const x = this.ctx; if (x.named(c)) return; if (live) void x.name(c, [this.ringAt.x, this.ringAt.y, this.ringAt.z], { seconds: 1.8, reach: 16 }); else { x.flags.set(`named.${x.id}.${c}`); x.reveal.set(x.ch(c), 1); } }
  /** The leaf in the ring sinks into the gate. */
  private melt(live: boolean): void { const s = this.ring.slots[0].sheet; if (!s) return; if (live) void s.growTo(0, 0.45); else { s.grow = 0; s.touch(); } }
  /** Whatever the ring made it do, it stops. */
  private still(): void { const { gate, blade } = this.p; gate.earTurn = 0; gate.lookAhead(); blade.goal = this.asked >= 2 && !this.turned ? 0.2 : 0; }
  /** Nothing in the ring: 門, eyes half shut. */
  private rest(): void { const { gate } = this.p; this.say('門'); gate.feel('sleepy'); }
  private voice(i = 0, gain = 1): void { audio.sfx('say', { who: 'gate', pitch: -2 + i * 2, gain }); }

  // ───────────────────────────────────────── arriving

  async start(): Promise<void> {
    const { g, ctx, p } = this, first = !g.is('in');
    this.restore(); g.goal(this.goal());
    if (first) ctx.cam.cut('arrive');
    await ctx.opened;
    if (!first) return;
    g.mark('in');
    await ctx.wait(1.1);
    if (!g.looking) void ctx.cam.play('main', 4.2);
    void g.tell('s15.arrive');
    await ctx.wait(3.4);
    audio.sfx('say', { who: 'child', pan: -0.4 }); void p.child.play('好'); await p.slabs.say(SLAB.child, '好'); game.lex.see('好', `${g.place}:child`);
    g.goal(this.goal());
  }
  private goal(): StrId {
    if (!this.awake) return 'goal.1-5.a';
    if (this.turned) return 'goal.1-5.f';
    if (this.told) return 'goal.1-5.e';
    if (this.asked === 2) return 'goal.1-5.d';
    return this.asked ? 'goal.1-5.c' : 'goal.1-5.b';
  }
  /** After a reload: everything as she left it. */
  private restore(): void {
    const { p, g, ctx } = this, { gate, stones, slabs, blade, peep } = p;
    p.child.settle('hug'); p.child.grip = 0.42; p.cat.settle('sleep');
    this.post.opacity(1);
    if (!this.set.done) { gate.feel('asleep'); gate.settle(); return; }
    for (const s of stones) { s.goal = 0; s.strain = 0; }
    this.stow(); ctx.reveal.set(0, 0.92); gate.feel('sleepy'); gate.settle(); this.say('門', '', true); ctx.mood.set(LATE);
    if (g.is('in')) void slabs.say(SLAB.child, '好', { quick: true });
    if (this.asked >= 1) for (const i of SLAB.who) void slabs.say(i, this.asked === 1 ? '人？' : i ? '' : '人。', { quick: true });
    if (this.asked >= 2) { void slabs.say(SLAB.what, this.told ? '川。' : '水？', { quick: true }); blade.goal = 0.2; blade.settle(); }
    if (g.is('seen')) peep.all();
    if (this.turned) { this.after(); return; }
    const s = this.sign; if (s) this.again(s);
  }
  /** After a reload the gate is at once what lies in its ring. (The ring calls the same act again when the ink has opened.) */
  private again(s: string): void {
    const acts: Record<string, (live: boolean) => unknown> = { 口: this.ask, 耳: this.listen, 日: this.crack, 月: this.crack, 人: this.flash, 木: this.quiet, 山: this.stuck, 一: this.bolted, 水: this.floodgate };
    void acts[s]?.call(this, false);
  }
  /** The leaf on the name board has soaked into the board. */
  private stow(): void { const s = this.set.tag('board').sheet; s.follow = null; s.pos.set(0, -80, 0); s.touch(); }
  private unplugged(): void { const s = this.p.stones[0]; s.bump(1.6); audio.sfx('cork', { pan: -0.5 }); audio.sfx('say', { who: 'stone', pitch: -4, pan: -0.5, delay: 0.15 }); this.p.gate.shock(0.35); }

  // ───────────────────────────────────────── 5: everybody gets their word back

  private async wake(): Promise<void> {
    const { ctx, g, p, set } = this, { gate, stones } = p;
    this.hold = true;
    void ctx.cam.play('face', 1.8);
    await ctx.wait(0.7);
    // 門: red runs through the wood, and it opens its eyes
    void ctx.reveal.flood(0, [0, 6, -7], { seconds: 6.5, reach: 95, strength: 0.92 });
    fx.gold([0, 13.4, -5.4], { size: 1.8, n: 16, floor: 9 }); void set.give('board', { seconds: 3.4 }); void set.tag('board').sheet.growTo(0, 0.6).then(() => this.stow());
    this.say('門');
    await ctx.wait(1.15);
    audio.sfx('creak'); gate.shock(0.9); p.flock.fly(); this.shed(18); gate.feel('sleepy', { lid: 0.2 }); await ctx.wait(1.0);
    gate.feel('sleepy', { lid: 0.34 }); gate.lookAt(-24, 6, 12); await ctx.wait(1.1); gate.blink(); gate.lookAt(24, 6, 12); await ctx.wait(1.0);
    gate.blink(); gate.feel('curious'); { const h = ctx.player.pos; gate.lookAt(h.x, 0.8, h.z); } this.voice(1, 0.7); audio.sfx('gate', { gain: 0.5 });
    await ctx.wait(1.2);
    this.at = 'main'; void ctx.cam.play('main', 1.8);
    // 口: it shuts its mouth, for the first time in a hundred years
    void set.give('mouth'); await ctx.wait(0.45); stones[0].goal = 0; audio.sfx('thud', { pan: -0.55, pitch: 4 }); stones[0].bump(1.2); await ctx.wait(1.15);
    // 耳: pins and needles
    void set.give('ear'); await ctx.wait(0.35); stones[1].goal = 0; stones[1].shake = 1; audio.sfx('knock', { pan: 0.55, pitch: 3 }); await ctx.wait(1.2); stones[1].shake = 0;
    // 手: both stretch and crack their knuckles
    void set.give('hand'); await ctx.wait(0.4); await this.crackle();
    void ctx.mood.to(LATE, 7);
    await this.clap();
    gate.feel('sleepy'); this.hold = false;
    g.goal(this.goal());
  }
  private async crackle(): Promise<void> {
    const { hands, stones, gate } = this.p, c = this.ctx;
    for (const h of hands) h.set({ curl: 0.95, thumb: 0.9, spread: 0 }); await c.wait(0.5);
    for (let i = 0; i < 4; i++) { audio.sfx('knock', { pitch: -9 + i * 2, pan: i % 2 ? 0.5 : -0.5 }); hands[i % 2].air = 0.12; gate.shock(0.25); await c.wait(0.13); hands[i % 2].air = 0; }
    for (const h of hands) h.set({ curl: -0.12, spread: 1.4, thumb: 0, wave: 0 }); for (const s of stones) s.bump(0.5); audio.sfx('drum', { gain: 0.6 }); await c.wait(0.55);
    for (const h of hands) h.set({});
  }
  /** The hands applaud: fingers on palm, twice. Everything hops. */
  async clap(): Promise<void> {
    const { hands, stones, gate, child, cat } = this.p, c = this.ctx;
    for (let i = 0; i < 2; i++) {
      for (const h of hands) h.set({ curl: 0.78, spread: 0, thumb: 0.35, wave: 0 }); await c.wait(0.16);
      audio.sfx('clap', { pitch: -9, pan: -0.5 }); audio.sfx('clap', { pitch: -7, pan: 0.5, delay: 0.03 });
      gate.shock(0.7); for (const s of stones) s.hop(2.6); child.hop(0.18); if (!i) void cat.play('one'); if (c.player.gait < 0.1) c.player.hop(0.12); c.cam.shake(0.16, 0.25);
      await c.wait(0.12); for (const h of hands) h.set({ curl: 0, spread: 0.8, wave: 0 }); await c.wait(0.18);
    }
    for (const h of hands) h.set({});
  }

  // ───────────────────────────────────────── 6: 口, it asks

  /** A hundred winters of leaves come down from its hat. */
  private shed(n: number): void { const { gate } = this.p; fx.leaves([gate.pos.x + 3, 21, gate.pos.z + 3.4], { size: 3.2, n, floor: 0.1, quiet: true }); fx.leaves([gate.pos.x - 5, 20.4, gate.pos.z + 3.2], { size: 2.6, n: Math.ceil(n / 2), floor: 0.1, quiet: true }); }
  /** A sound that somebody can see: it comes from there and goes into one of the fans. */
  private heard(from: V3, side: -1 | 1): void { const { gate } = this.p; gate.body.point('body', [side * 10.2, 12.4, 0.4], v2); void fx.wind(from, [v2.x, v2.y, v2.z], { leaves: 0, width: 0.24, seconds: 1.0, bend: [0, 2.4, 0], quiet: true }); }

  /** One call: the mouth opens, a flagstone tips up. */
  private async call(text: string, slab: number, loud = 1): Promise<void> {
    const { gate, slabs, dust } = this.p, c = this.ctx, my = this.run;
    gate.goal.open = 1; gate.goal.brow = 0.6; gate.goal.lid = 0.85; this.voice(slab % 3, loud); gate.shock(0.4 * loud);
    if (loud > 0.7) { c.cam.shake(0.1, 0.2); fx.rays([gate.pos.x, 4.4, gate.pos.z + 2.2], { size: 3.1, n: 11, quiet: true }); }
    void slabs.say(slab, text, { quiet: loud < 0.4 }); if (loud > 0.7) { const s = slabs.places[slab].at; dust.puff(s[0], 0.1, s[2] - 0.6); }
    await c.wait(0.42); if (my !== this.run) return;
    gate.goal.open = 0.22; gate.goal.brow = 0.3; gate.goal.lid = 0.68;
  }
  private get question(): string { return this.asked >= 2 ? '水？' : '人？'; }
  private async ask(live: boolean): Promise<void> {
    const { gate } = this.p, c = this.ctx, my = live ? this.run : ++this.run;
    this.say('問', '', !live); this.melt(live); this.made('問', live); gate.feel('ask'); if (!live) { gate.settle(); void this.nag(my); return; }
    audio.sfx('gate'); await c.wait(0.55); if (my !== this.run) return;
    if (this.told) { await this.call('川。', SLAB.what); return; }
    if (this.asked < 2) { for (const i of SLAB.who) { await this.call('人？', i); if (my !== this.run) return; if (i === 0) { this.g.mark('asked', 1); this.g.goal(this.goal()); } await c.wait(0.42); if (my !== this.run) return; } }
    else { await this.call('水？', SLAB.what); await c.wait(0.4); }
    game.lex.see(this.asked < 2 ? '人' : '水', `${this.g.place}:question`);
    this.g.goal(this.goal());
    void this.nag(my);
  }
  /** It never waits for an answer. */
  private async nag(my: number): Promise<void> {
    const c = this.ctx;
    for (let n = 0; my === this.run && !c.gone; n++) {
      await c.wait(3.4 + Math.min(n, 5) * 1.3); if (my !== this.run || this.told) return;
      const a = this.asked < 2 ? SLAB.who[n % 3] : SLAB.what; await this.call(this.question, a, Math.max(0.3, 0.75 - n * 0.15));
      if (this.slip.value) await this.blow();
    }
  }
  /** Its breath takes every answer away. */
  private async blow(): Promise<void> {
    const { hands } = this.p; for (const h of hands) h.set({ curl: 0.7, nod: 0.5, spread: 0.1 });       // they can't look
    await this.slip.blow([this.ctx.player.pos.x > 0 ? -6.5 : 6.5, 0, 4.5]); for (const h of hands) h.set({});
  }

  /** She has hung something on the question. */
  private async answered(s: string): Promise<void> {
    const c = this.ctx;
    if (this.sign === '口') { await c.wait(0.45); if (this.sign !== '口') return; this.run++; void this.nag(this.run); await this.call(this.question, this.asked < 2 ? 0 : SLAB.what); await this.blow(); return; }
    if (this.sign === '耳' && !this.reading) { await c.wait(0.3); await this.read(s); return; }
    const { gate } = this.p; v.copy(this.slipAt); gate.lookAt(v.x, v.y - 2, v.z + 1); gate.goal.lid = 0.6; this.lookT = 1.5; // it looks down its own front, and can't hear what it says
  }

  // ───────────────────────────────────────── 7: 耳, it hears

  private async listen(live: boolean): Promise<void> {
    const { gate } = this.p, c = this.ctx, my = live ? this.run : ++this.run;
    this.say('聞', '耳', !live); this.melt(live); this.made('聞', live); gate.feel('listen'); if (!live) { gate.settle(); if (this.slip.value) void this.read(this.slip.value); return; }
    audio.sfx('fold'); audio.sfx('creak', { gain: 0.5 }); await c.wait(0.9); if (my !== this.run) return;
    if (this.asked && !this.told && this.slip.value) { await this.read(this.slip.value); return; }
    if (!this.asked) { // nobody has asked anything yet: it hears the wind
      gate.earTurn = -0.7; this.heard([-27, 12.5, -7], -1); audio.sfx('whoosh', { pan: -0.5, gain: 0.6 }); await c.wait(0.9); gate.earTurn = 0.7; this.heard([25, 13, -8], 1); audio.sfx('leaves', { pan: 0.5, gain: 0.6 }); await c.wait(0.9); gate.earTurn = 0;
      gate.goal.brow = -0.3; gate.goal.hat = 0.25; await c.wait(0.5); if (my === this.run) { gate.goal.brow = 0.2; gate.goal.hat = 0; }
    }
  }
  private async read(s: string): Promise<void> {
    if (this.reading || !this.asked || this.told) return;
    this.reading = true;
    try { if (this.asked === 1) { if (s === '人') await this.person(); else await this.notThat(s); } else if (s === '川') await this.river(); else await this.imagine(s); } finally { this.reading = false; }
    if (this.slip.value && this.sign === '耳' && !this.told) await this.read(this.slip.value);
  }
  /** 人. It looks at her, all the way down. */
  private async person(): Promise<void> {
    const { gate, slabs } = this.p, c = this.ctx, h = c.player.pos, g = this.g, her = c.player as Courier;
    gate.feel('wide', { ears: 1, ring: 0 }); audio.hush(0.25, 0.4); audio.sfx('breathe'); void c.cam.play('face', 1.6);
    gate.lookAt(h.x, 14, h.z); await c.wait(0.7); await c.tween(1.3, (k) => gate.lookAt(h.x, lerp(12, 0.5, k), h.z + 1), ease.inOut); gate.blink(); await c.wait(0.5);
    her.scarf.mood = 'up'; void slabs.shut(1); void slabs.shut(2); await slabs.say(0, '人。'); this.voice(2, 0.6);
    her.scarf.mood = 'free'; void her.play('wave'); gate.feel('happy', { ears: 1, ring: 0 }); audio.hush(1, 1.5); audio.cue('found');
    await c.wait(1.5); void this.home();
    if (!CUT.hearing) {
      void g.tell('s15.hear'); await c.wait(0.8);
      // it goes on listening, for a long time
      gate.earTurn = -0.8; gate.feel('listen'); gate.lookAt(-26, 12, -4); this.heard([-25, 14, -8], -1); audio.sfx('leaves', { pan: -0.6 }); await c.wait(0.9); await slabs.say(1, '木'); game.lex.see('木', `${g.place}:heard`); gate.goal.hat = 0.2; await c.wait(0.9);
      gate.earTurn = 0; gate.goal.hat = 0; gate.lookAt(h.x, 0.6, h.z); this.heard([h.x, 1.4, h.z], h.x < 0 ? -1 : 1); await c.wait(0.8); await slabs.say(2, '人'); gate.blink(); await c.wait(0.9);
    }
    // water. Left? Right? There is none
    gate.earTurn = 0.8; this.heard([9, 24, -30], 1); audio.sfx('plip', { pan: 0.4, gain: 0.8 }); audio.loop('river', 0.16); await c.wait(1.0); await slabs.say(SLAB.what, '水'); game.lex.see('水', `${g.place}:heard`);
    gate.feel('curious', { ears: 1, ring: 0 }); gate.lookAt(30, 6, 14); await c.wait(1.0); gate.lookAt(-30, 6, 14); gate.earTurn = -0.8; await c.wait(1.0);
    // over its own shoulder. Every beam creaks
    gate.earTurn = 0; gate.goal.lean = -0.035; audio.sfx('creak'); gate.lookAt(-40, 14, -20); await c.wait(0.8); gate.goal.lean = 0.04; audio.sfx('creak', { pitch: 3 }); gate.lookAt(40, 14, -20); await c.wait(0.8); gate.goal.lean = 0; gate.shock(0.6); this.p.dust.puff(-M.post, 0.1, -6.4); await c.wait(0.4);
    gate.lookAt(h.x, 0.6, h.z); await slabs.say(SLAB.what, '水？'); this.voice(1); void slabs.shut(1); void slabs.shut(2);
    g.mark('asked', 2); this.slip.back(); this.p.blade.goal = 0.2; gate.feel('listen'); g.goal(this.goal());
  }
  /** It is not that. It asks again, with its eyebrows. */
  private async notThat(s: string): Promise<void> {
    const { gate, slabs } = this.p, c = this.ctx; gate.feel('listen', { lid: 0.8, brow: 0.6 });
    if (s === '木') { gate.lookAt(-26, 12, -4); await c.wait(1.0); } else if (s === '山') { gate.lookAt(20, 20, 0); await c.wait(1.0); } else { gate.lookAt(this.slipAt.x, 1, this.slipAt.z); await c.wait(0.7); }
    await this.shake(); void slabs.say(0, '人？'); await c.wait(0.7); this.slip.back(); gate.feel('listen');
  }
  private async shake(n = 3): Promise<void> { const { gate } = this.p, y = gate.yaw; audio.sfx('creak', { gain: 0.7 }); await this.ctx.tween(0.32 * n, (k) => { gate.yaw = y + Math.sin(k * n * Math.PI * 2) * 0.028 * (1 - k * 0.5); }, ease.linear); gate.yaw = y; }
  /** Every other word: for a moment it thinks that this is what is behind it. */
  private async imagine(s: string): Promise<void> {
    const { gate, dust } = this.p, c = this.ctx, L = { ears: 1, ring: 0 };
    switch (s) {
      case '水': gate.feel('curious', L); gate.goal.lean = 0; await c.tween(0.7, (k) => { gate.bow = 0.055 * k; }, ease.inOut); audio.sfx('gate', { gain: 0.5 }); gate.lookAt(c.player.pos.x, 0.5, c.player.pos.z); await c.wait(1.0); void this.p.slabs.say(SLAB.what, '水？'); await c.wait(0.6); await c.tween(0.5, (k) => { gate.bow = 0.055 * (1 - k); }); break;
      case '火': gate.feel('wide', L); audio.sfx('fire'); await c.wait(0.25); audio.sfx('boing', { pitch: -9 }); await c.tween(0.42, (k) => { gate.pos.y = Math.sin(k * Math.PI) * 1.1; }, ease.linear); gate.pos.y = 0; gate.squash = 1; gate.shock(1); c.cam.shake(0.3, 0.3); audio.sfx('giantstep'); dust.puff(-M.post, 0.1, -6.8); dust.puff(M.post, 0.1, -6.8); await c.wait(0.9); break;
      case '山': gate.feel('cross', L); await c.tween(0.35, (k) => { gate.bow = 0.07 * k; }, ease.back); audio.sfx('creak'); await c.wait(0.4); await c.tween(0.6, (k) => { gate.bow = 0.07 * (1 - k); }); break;
      case '月': gate.feel('listen', { lid: 0.18, tip: 0.6 }); audio.sfx('breathe'); await c.wait(1.2); await this.shake(2); break;
      case '木': gate.feel('listen', { lid: 0.7 }); gate.lookAt(-26, 12, -4); audio.sfx('leaves', { pan: -0.5 }); await c.wait(1.1); await this.shake(2); break;
      case '人': gate.feel('happy', L); gate.lookAt(c.player.pos.x, 0.5, c.player.pos.z); gate.blink(); await c.wait(1.1); await this.shake(2); break;
      default: gate.feel('listen', { brow: -0.4 }); gate.lookAt(this.slipAt.x, 1, this.slipAt.z); await c.wait(0.8); await this.shake();
    }
    gate.feel('listen'); this.slip.back();
  }

  // ───────────────────────────────────────── 8: 日 or 月, light through the crack

  private async crack(live: boolean): Promise<void> {
    const { gate, blade } = this.p, c = this.ctx;
    this.say('間', this.sign || '日', !live); this.melt(live); this.made('間', live); gate.feel('curious', { gap: 1, ring: 0, brow: 0.2, hat: 0 }); blade.goal = 1;
    if (!live) { gate.settle(); blade.settle(); return; }
    audio.sfx('gate'); audio.sfx('creak', { delay: 0.2 }); await c.wait(0.5); audio.sfx('chime', { gain: 0.7 }); fx.sparkle([0, 3.4, -6.6], { size: 1.8, n: 9, quiet: true }); c.cam.shake(0.1, 0.4);
    if (!this.told) audio.loop('river', 0.3); await c.wait(0.8);
    game.lex.see('間', `${this.g.place}:light`);
  }
  private peepIn(): void {
    const { peep, gate, valley } = this.p, c = this.ctx; valley.close.value = 1; peep.mesh.visible = true; this.doors.setOpacity(0, 0); gate.now.gap = gate.goal.gap = 8; c.player.visible = false; void c.mood.to(NIGHT, 0.7); audio.loop('river', 0.55); this.stillT = this.led ? 9 : 0; this.lastX = c.app.input.nx; c.cam.sway = 0;
    game.lex.see('間', `${this.g.place}:gap`);
  }
  private peepOut(): void {
    const { peep, gate, valley } = this.p, c = this.ctx; valley.close.value = 0; peep.hide(); c.player.visible = true; c.cam.sway = 0; this.p.valley.shift.value = 0; this.doors.setOpacity(0, this.doorText ? 1 : 0); gate.now.gap = gate.goal.gap = this.sign === '日' || this.sign === '月' ? 1 : 0; void c.mood.to(LATE, 0.7); audio.loop('river', this.told ? 0 : 0.3);
  }
  /** Her head follows the pointer. Without one (keys only) it sways by itself, so that nobody misses a line: at once when the fox has led her here, and it goes on where it was
   *  when she comes back (every call for help takes her out of the view). */
  private peeping(nx: number, dt: number): void {
    const { peep } = this.p, c = this.ctx, g = this.g;
    if (Math.abs(nx - this.lastX) > 0.004) { this.lastX = nx; this.stillT = 0; } else this.stillT += dt;
    if (this.stillT > 3 && !g.is('seen')) { this.driftT += dt; c.cam.sway = damp(c.cam.sway, Math.sin(this.driftT * 0.75) * 1.05 - c.cam.px, 3, dt); } else c.cam.sway = damp(c.cam.sway, 0, 4, dt);
    const off = c.cam.cam.position.x - EYE[0]; this.p.valley.shift.value = off;
    const n = peep.look(off, dt);
    if (n > this.lines) { this.lines = n; audio.sfx('rin', { pitch: n * 2, gain: 0.7 }); }
    if (n >= 3 && !g.is('seen')) { g.mark('seen'); audio.cue('found'); game.lex.see('川', `${g.place}:gap`); }
  }
  private lines = 0;

  /** 川. Very quietly. Then it pulls, and the bar holds it. */
  private async river(): Promise<void> {
    const { gate, slabs, hands, bar, dust } = this.p, c = this.ctx, g = this.g;
    audio.hush(0.15, 0.8); gate.feel('hush', { ears: 1, ring: 0 }); await c.wait(1.1); await slabs.say(SLAB.what, '川。', { quiet: true }); this.voice(2, 0.35); await c.wait(0.9);
    this.slip.back(); g.mark('told'); void c.cam.play('face', 1.6); gate.feel('wide', { ears: 1, ring: 0 }); gate.lookAt(0, 30, 30); await c.wait(0.6); audio.hush(1, 1.2);
    const y = gate.yaw;
    for (let i = 0; i < 3; i++) { // it wants to turn round. The rock does not let go of the bar
      const d = i % 2 ? -1 : 1; audio.sfx('creak', { pitch: i * 2 }); gate.goal.lid = 0.55; await c.tween(0.34, (k) => { gate.yaw = y + d * 0.075 * k; bar.rotation.y = d * 0.02 * k; bar.position.z = HOME.bar[2] + 0.22 * k; }, ease.out); dust.puff(d * 9.6, M.bar, -6.4); audio.sfx('thud'); gate.shock(0.5); c.cam.shake(0.14, 0.3);
      await c.tween(0.28, (k) => { gate.yaw = y + d * 0.075 * (1 - k); bar.rotation.y = d * 0.02 * (1 - k); bar.position.z = HOME.bar[2] + 0.22 * (1 - k); }, ease.inOut); await c.wait(0.12);
    }
    gate.yaw = y; gate.feel('curious', { ears: 0.4, ring: 0 });
    this.at = 'main'; void c.cam.play('main', 1.6); gate.lookAt(-34, 4, 26); await c.wait(1.0); gate.lookAt(34, 4, 26); await c.wait(0.8);
    for (const h of hands) h.set({ wave: 3.2, spread: 0.9 }); audio.sfx('knock', { pan: -0.6, pitch: 4 }); audio.sfx('knock', { pan: 0.6, pitch: 6, delay: 0.12 }); await c.wait(1.6); for (const h of hands) h.set({ wave: 1.2 });
    g.goal(this.goal());
  }

  // ───────────────────────────────────────── the other settings of the gate

  /** 手 before it knows why: everybody pulls, nothing gives. */
  private async tugOfWar(): Promise<void> {
    const { gate, hands, bar } = this.p, c = this.ctx;
    this.say('門'); this.melt(true); gate.feel('cross', { ring: 0 }); for (const h of hands) h.set({ curl: 0.9, thumb: 0.8, spread: 0, nod: 0.35 }); await c.wait(0.4);
    for (let i = 0; i < 3; i++) { audio.sfx('creak', { pitch: i }); await c.tween(0.2, (k) => { bar.position.y = M.bar + 0.10 * Math.sin(k * Math.PI); }, ease.linear); gate.goal.lean = i % 2 ? 0.02 : -0.02; await c.wait(0.12); }
    gate.goal.lean = 0; await this.shake(2); for (const h of hands) h.set({ curl: 0.12, spread: 1.1, twist: 0.9, tilt: 0.6 }); await c.wait(0.9); for (const h of hands) h.set({}); // a shrug
    this.ctx.after(0.05, () => { if (this.sign === '手' && !this.told) this.ring.pop(); });
  }
  private async flash(live: boolean): Promise<void> {
    const { gate, blade } = this.p, c = this.ctx; this.say('閃', '人', !live); this.melt(live); gate.feel('wide', { ring: 0 }); if (!live) { gate.settle(); return; }
    await c.wait(0.4); for (let i = 0; i < 2; i++) { blade.k.value = 1.6; gate.now.gap = 1; fx.rays([0, 5, -6.4], { size: 5.2, n: 16, quiet: true, color: '#fff6dc' }); audio.sfx('sparkle'); await c.wait(0.12); if (i) this.g.keep('flash'); blade.goal = this.asked >= 2 ? 0.2 : 0; gate.goal.gap = 0; await c.wait(0.22); } (c.player as Courier).scarf.mood = 'up'; await c.wait(0.8); (c.player as Courier).scarf.mood = 'free'; gate.feel('curious', { ring: 0 });
  }
  /** Peace and quiet. Six seconds in which nothing happens, on purpose. */
  private async quiet(live: boolean): Promise<void> {
    const { gate } = this.p, c = this.ctx, my = live ? this.run : ++this.run; this.say('閑', '木', !live); this.melt(live); gate.feel('hush', { ring: 0 }); if (!live) { gate.settle(); return; }
    audio.hush(0, 1.2); audio.loop('insects', 0.5); await c.wait(1.2); void (async () => { await c.wait(5); audio.loop('insects', 0); audio.hush(1, 2); if (my === this.run) gate.feel('sleepy', { ring: 0 }); })();
  }
  private async stuck(live: boolean): Promise<void> {
    const { gate, hands, dust } = this.p, c = this.ctx; this.say('閊', '山', !live); this.melt(live); gate.feel('wide', { ring: 0, brow: -0.4 }); if (!live) { gate.feel('cross', { ring: 0 }); gate.settle(); return; }
    await c.wait(0.4); for (const h of hands) h.set({ nod: 0.6, curl: 0.1 });
    for (let i = 0; i < 3; i++) { audio.sfx('creak', { pitch: -2 + i }); await c.tween(0.24, (k) => { gate.squash = Math.sin(k * Math.PI) * 1.2; }, ease.linear); }
    this.g.keep('stuck'); audio.sfx('cork', { pitch: -8 }); gate.shock(1.2); fx.puff([0, 4.6, -5.6], { size: 2.4, quiet: true }); this.shed(10); c.cam.shake(0.25, 0.3); for (const h of hands) h.set({}); gate.feel('sleepy', { ring: 0 }); this.ctx.after(0.05, () => { if (this.sign === '山') this.ring.pop(); });
  }
  private async bolted(live: boolean): Promise<void> { const { gate, bar } = this.p; this.say('閂', '', !live); this.melt(live); gate.feel('cross', { ring: 0 }); if (!live) { gate.settle(); return; } audio.sfx('bolt'); await this.ctx.tween(0.3, (k) => { bar.position.y = M.bar + 0.5 * (1 - k); }, ease.bounce); gate.shock(0.8); await this.ctx.wait(0.7); }
  /** 水門, a floodgate. */
  private async floodgate(live: boolean): Promise<void> {
    const { gate, dust, stones, hands } = this.p, c = this.ctx; this.say('門', '水', !live); this.melt(live); gate.feel('wide', { ring: 0 }); if (!live) { gate.settle(); return; }
    await c.wait(0.3); audio.sfx('splash'); audio.loop('river', 0.7); for (const s of stones) s.hop(4.2); for (const h of hands) h.set({ curl: -0.1, spread: 1.2 }); c.player.hop(0.5); for (let i = 0; i < 4; i++) { for (const x of [-4.4, -1.4, 1.6, 4.6]) fx.water([x + i * 0.4, 0.7 + 0.5 * (i % 2), -5.7 + i * 0.7], { size: 3.4, n: 16, floor: 0.06, quiet: true }); audio.sfx('splash', { pan: pan((i - 1.5) * 6), pitch: i, gain: 0.6 }); await c.wait(0.18); }
    await c.wait(0.7); audio.loop('river', 0); for (const h of hands) h.set({}); gate.feel('sleepy', { ring: 0 });
    if (!this.g.has('水門')) game.bag.add('水門', game.placeId(c));
  }
  /** Anything else: it chews, thinks, and spits it out. */
  private async chew(): Promise<boolean> {
    const { gate } = this.p, c = this.ctx; this.melt(true); gate.feel('ask', { open: 0, lid: 0.5, ring: 0 }); await c.wait(0.3);
    for (let i = 0; i < 4; i++) { gate.goal.open = i % 2 ? 0 : 0.35; audio.sfx('knock', { pitch: -6 + i, gain: 0.5 }); await c.wait(0.17); }
    gate.goal.brow = -0.5; await c.wait(0.45); gate.goal.open = 1; audio.sfx('pof', { pitch: -5 }); gate.shock(0.6); fx.scraps([0, 4.4, -5.8], { size: 1.6, n: 14, floor: 0.1, quiet: true }); this.ring.pop(); gate.feel('ask', { open: 1, ring: 0 }); await c.wait(0.35); this.rest(); return true;
  }
  private async tapBar(): Promise<void> { const { gate, bar } = this.p; this.say('閂'); audio.sfx('knock', { pitch: -8 }); await this.ctx.tween(0.4, (k) => { bar.position.y = M.bar + 0.14 * Math.sin(k * Math.PI * 3) * (1 - k); }, ease.linear); gate.shock(0.3); game.lex.see('閂', `${this.g.place}:bar`); await this.ctx.wait(1.4); if (!this.sign && !this.turned) this.say('門'); }

  /** She shouts into one horn, and it comes out of the other. */
  private async shout(from: 'mouth' | 'ear'): Promise<void> {
    const c = this.ctx, s = from === 'mouth' ? -1 : 1, her = c.player as Courier;
    void her.play('peek'); audio.sfx('say', { who: 'child', pan: s * 0.3, pitch: 5 }); await c.wait(0.35);
    for (let i = 0; i < 4; i++) { audio.sfx('bubble', { pan: s * 0.3 * (1 - i / 1.5), pitch: i * 2, gain: 0.7 }); await c.wait(0.14); }
    this.p.dust.puff(-s * 5, 1.4, 8.6); audio.sfx('honk', { pan: -s * 0.3 }); c.cam.shake(0.08, 0.2);
    const f = this.g.fox; if (f.here && Math.hypot(f.at.x + s * 5, f.at.z - 8.6) < 4.5) { f.body.hop(0.4); void f.do('flat'); await c.wait(0.9); void f.do('shake'); } else f.shrug();
    game.lex.see('口', `${this.g.place}:horn.mouth`); game.lex.see('耳', `${this.g.place}:horn.ear`);
  }

  // ───────────────────────────────────────── 9 to 12: it opens, it turns round

  private async lift(live: boolean): Promise<void> {
    if (this.turned || this.hold) return;
    if (!this.told) { this.ctx.after(0.05, () => { if (this.sign === '手') this.ring.pop(); }); return; }
    this.melt(live); if (!live) await this.ctx.wait(0.6);
    this.hold = true; void this.opening();
  }

  private async opening(): Promise<void> {
    const { ctx: c, g, p } = this, { gate, hands, bar, slabs, dust } = p, her = c.player as Courier, [L, R] = hands;
    if (g.looking) await g.looking.leave(true);
    await c.cutscene(async () => {
      this.run++; this.say('開'); gate.feel('curious', { ring: 0 }); audio.sfx('gate');
      this.at = 'main'; void c.cam.play('main', 1.4); void her.walkTo([0.4, 0, 9.6], { face: [0, 5, -8] }); g.fox.follow();
      for (const h of hands) h.set({ curl: 0.3, spread: 0.2, wave: 0 }); await c.wait(0.45);
      // two hands walk over to the gate, on two fingers each
      await Promise.all([this.stroll(L, [-6.4, 0, -4.6], 0), this.stroll(R, [6.4, 0, -4.6], 0)]);
      // up they go, and take the bar
      audio.sfx('whoosh', { pitch: -5 }); for (const h of hands) h.set({ curl: 0.62, thumb: 0.7, spread: 0.05, wave: 0 });
      await c.tween(0.5, (k) => { for (const h of hands) { h.pos.y = lerp(0, M.bar - 3.05, ease.out(k)); h.pos.z = lerp(-4.6, -5.55, k); h.pitch = 0; } }, ease.linear);
      audio.sfx('thud', { pan: -0.3 }); audio.sfx('thud', { pan: 0.3 }); gate.shock(0.5); await c.wait(0.35);
      game.lex.made('開', ['門', '一', '手'], `${g.place}:gate`); game.confirm(['開'], `${g.place}:gate`, [0, 9.4, -6]); // a bar and two hands under it, in a gate game.bag.add('開', game.placeId(c)); void c.name('開', [0, M.bar, -6], { seconds: 3, reach: 60 });
      audio.sfx('creak'); const y0 = L.pos.y; await c.tween(1.0, (k) => { const d = 1.5 * k; bar.position.y = M.bar + d; for (const h of hands) h.pos.y = y0 + d; }, ease.inOut); audio.sfx('bolt');
      // and carry it away
      await c.tween(1.5, (k) => { const z = 7.6 * k, up = 1.5 + 1.2 * Math.sin(k * Math.PI) - k * 7.6, x = -k * 5; bar.position.set(x, M.bar + up, HOME.bar[2] + z); bar.rotation.y = 0.32 * k; for (const [i, h] of hands.entries()) { h.pos.set((i ? 6.4 : -6.4) + x, y0 + up, -5.55 + z + (i ? -2 : 2) * k); } }, ease.inOut);
      bar.rotation.y = 0; bar.visible = false; audio.sfx('drum'); c.cam.shake(0.3, 0.35); dust.puff(-6, 0.1, 2.2); dust.puff(2, 0.1, 1.6);
      for (const h of hands) h.set({}); slabs.shutAll(); await c.wait(0.35);
      await this.turnRound();
    }, { skip: true });
    this.hold = false;
    await this.rain();
  }
  /** A hand walks on two fingers. */
  private async stroll(h: Hand, to: V3, yaw: number): Promise<void> {
    const c = this.ctx, a = h.pos.clone(), y0 = h.yaw, d = Math.hypot(to[0] - a.x, to[2] - a.z), n = Math.max(4, Math.round(d / 1.7)); let last = -1;
    h.set({ curl: 0.55, thumb: 0.5, spread: 0, wave: 0, nod: 0.25 });
    await c.tween(1.25, (k) => { const s = k * n; h.pos.set(lerp(a.x, to[0], k), 0, lerp(a.z, to[2], k)); h.yaw = lerp(y0, yaw, k); h.air = Math.abs(Math.sin(s * Math.PI)) * 0.55; h.roll = Math.sin(s * Math.PI) * 0.12; h.own[0] = Math.sin(s * Math.PI) * 0.5; h.own[1] = -Math.sin(s * Math.PI) * 0.5; if (Math.floor(s) !== last) { last = Math.floor(s); audio.sfx('step', { on: 'stone', pitch: -7, pan: pan(h.pos.x) }); } }, ease.inOut);
    h.air = 0; h.roll = 0; h.own.fill(0);
  }

  /** The wow. Two movers and a wardrobe: it walks out of its hole in the rock, turns round and sits down. Beats: audio cue 'steps'. */
  async turnRound(): Promise<void> {
    const { ctx: c, p } = this, { gate, hands, stones, dust, blade, cat } = p, [L, R] = hands;
    blade.goal = 0; this.post.opacity(0);
    gate.feel('wide', { ring: 0, ears: 0.35 }); this.say('開');
    for (const a of p.crowd) show(a); // the people of the act have come up the road
    void this.audience();
    // each hand takes one side
    const from = [L.pos.clone(), R.pos.clone()], turn = [L.yaw, R.yaw];
    await c.tween(0.8, (k) => { for (let i = 0; i < 2; i++) { const d = i ? 1 : -1, h = hands[i], a = from[i]; h.pos.set(lerp(a.x, d * 9.0, k), lerp(a.y, 1.2, k) + Math.sin(k * Math.PI) * 1.2, lerp(a.z, HOME.gate[2] + 0.6, k)); h.yaw = lerp(turn[i], -d * 1.35, k); } }, ease.inOut);
    for (const h of hands) h.set({ curl: 0.42, thumb: 0.5, spread: 0.1, wave: 0 });
    audio.cue('steps'); audio.folk(8);
    const T0 = c.time; let step = -1;
    for (const s of stones) s.hop(5.2); const sx = [stones[0].pos.x, stones[1].pos.x]; void c.tween(0.5, (k) => { for (let i = 0; i < 2; i++) { const to = i ? AFTER.earStone : AFTER.mouthStone; stones[i].pos.x = lerp(sx[i], to[0], k); stones[i].pos.z = lerp(0.5, to[2], k); } });
    await c.tween(8.4, () => {
      const w = walk(c.time - T0, gate), i = w.step;
      if (w.down && step < i) { // boom
        step = i; const fx = w.x, fz = w.z, f = 1 - i * 0.12;
        gate.squash = f; gate.shock(1.3 * f); c.cam.shake(0.55 * f, 0.45); this.shed(7); dust.puff(fx, 0.1, fz); if (i < 3) dust.puff(fx + 1, 0.1, fz + 0.6); audio.sfx('giantstep', { pan: pan(fx), gain: 0.35 });
        for (const q2 of stones) q2.hop(2.8 * f); if (c.player.gait < 0.1) c.player.hop(0.16 * f);
        if (i === 2) gate.toe = 0; if (i === 3) void cat.play('one');
      }
      // the movers keep hold of it
      for (const [n, h] of hands.entries()) { const d = n ? 1 : -1; gate.body.point('body', [d * 9.0, 1.2, 0.6], v2); h.pos.set(v2.x, Math.max(0.6, v2.y), v2.z); h.yaw = gate.yaw - d * 1.35; h.roll = -gate.roll * 0.6; }
      const h2 = c.player.pos; gate.lookAt(h2.x, 1, h2.z);
    }, ease.linear);
    // it sits down, with its back to us
    gate.roll = 0; gate.yaw = -Math.PI; gate.pos.set(END[0], 0, END[1]); gate.toe = 0; gate.squash = 1.2; gate.shock(0.7); dust.puff(-6, 0.1, -2); dust.puff(6, 0.1, -2); audio.sfx('drum'); c.cam.shake(0.35, 0.5);
    this.g.mark('turned'); this.g.goal(this.goal()); this.say('');
    void this.stroll2(L, AFTER.handL, 0.35); void this.stroll2(R, AFTER.handR, -0.35);
    // on its back sticks something white. A letter? She runs
    const her = c.player as Courier;
    void c.cam.play('back', 1.3); her.scarf.mood = 'up'; void her.walkTo([1.2, 0, 3.9], { speed: 5.2, face: [2.9, 3, -3] }).then(() => { her.scarf.mood = 'free'; her.lookAt([2.9, 4, -3]); });
    await c.until(() => c.time >= T0 + 11); this.g.keep('turned');
    // 11.0: silence. The doors swing open, night comes through
    her.lookAt(null); void her.turnTo(Math.PI);
    this.fall(5); gate.feel('wide', { ring: 0, swing: 1, ears: 1 }); gate.lookAt(0, 4, -80); audio.sfx('gate'); audio.sfx('creak', { delay: 0.4 }); audio.loop('river', 0.35); await c.wait(0.9); void c.cam.play('valley', 4.6);
    this.open(); await c.wait(3.4);
    // its face, seen from the other side. A hundred years, and it was behind it all the time
    c.cam.cut('eyes'); gate.lookAt(0, 9, -60); gate.feel('wide', { ring: 0, swing: 1, ears: 1, lid: 0.9 }); audio.sfx('breathe'); await c.wait(0.7);
    void this.g.tell('s15.turn'); void this.river3(1.5); audio.sfx('chime', { gain: 0.6 }); await c.wait(1.9); gate.blink(); await c.wait(1.0); gate.goal.cheek = 0.3; await c.wait(0.9);
    c.cam.cut('valley'); for (let i = 0; i < 2; i++) this.eyes.setProgress(i, 0);
    // it has asked in the wrong direction for a hundred years
    await p.slabs.say(0, '人。'); this.voice(2, 0.5); await c.wait(2.2);
    gate.feel('happy', { ring: 0, swing: 1 }); await p.slabs.say(SLAB.child, '好', { quick: true }); await p.slabs.say(1, '好。'); this.voice(0, 0.5); audio.cue('dear');
    await c.wait(0.8); void c.name('好', [0, 2, 0], { seconds: 3.5, reach: 70 }); this.dear(); this.ring.solved(); void this.clap();
    await c.wait(1.4);
  }
  private async stroll2(h: Hand, to: V3, yaw: number): Promise<void> { const c = this.ctx, y = h.pos.y; await c.tween(0.35, (k) => { h.pos.y = y * (1 - k); }, ease.in); await this.stroll(h, to, yaw); h.set({}); }
  private async audience(): Promise<void> {
    const c = this.ctx, spots = CROWD;
    this.p.crowd.forEach((a, i) => { (a as { beat?: number }).beat = 0.6; a.place([spots[i][0] * 1.15, 0, 14.4], Math.PI); void a.walkTo(spots[i], { face: [0, 4, -4] }).then(() => { a.settle('groove' as never); }); }); for (let i = 0; i < 14; i++) { await c.wait(0.6); const a = this.p.crowd[i % this.p.crowd.length]; fx.note([a.pos.x, a.pos.y + 1.7, a.pos.z], i, { size: 0.42 }); } for (const a of this.p.crowd) a.settle('stand' as never);
  }
  /** Night falls through the open doors. */
  private fall(seconds: number): void { this.night = true; void this.ctx.mood.to(NIGHT, seconds); this.p.blade.goal = 0; }
  /** The way through is free. */
  private open(): void { this.way.on = true; for (const b of this.before) b.on = false; for (const b of this.later) b.on = true; }
  /** Floor plan: the road behind the gate, what stands in the way before it has turned, and after. */
  way!: { on: boolean }; before: { on: boolean }[] = []; later: { on: boolean }[] = [];

  /** 11: first drops. The fox had not thought about that. */
  private async rain(): Promise<void> {
    const { ctx: c, g } = this, her = c.player as Courier, f = g.fox;
    if (g.is('rain')) return;
    void this.home(3); await c.wait(1.2);
    void c.mood.to({ rain: 0.55, wind: 0.45 }, 4); audio.loop('rain', 0.4);
    if (f.here) { await f.sit([0.8, 0, -4.2], { look: [0, 1, -20] }); audio.sfx('plip'); await f.do('sneeze'); await g.tell('act1.close1'); await f.body.walkTo(her, { near: 0.5, speed: 5 }); f.bag(); her.nose = 1; audio.sfx('leaf'); void her.play('pat'); }
    g.mark('rain'); g.goal(this.goal()); await g.tell('act1.close2');
  }
  /** 10 and later, after a reload: it has turned, the doors are open, it is night. */
  private after(): void {
    const { ctx: c, p, g } = this, { gate, bar, stones, hands, slabs, blade } = p;
    gate.pos.set(END[0], 0, END[1]); gate.yaw = -Math.PI; gate.toe = 0; gate.feel('happy', { ring: 0, swing: 1 }); gate.lookAt(0, 9, -60); gate.settle(); this.say('', '', true); this.post.opacity(0);
    this.night = true; bar.visible = false; stones[0].pos.set(...AFTER.mouthStone); stones[1].pos.set(...AFTER.earStone); hands[0].pos.set(...AFTER.handL); hands[1].pos.set(...AFTER.handR); hands[0].yaw = 0.35; hands[1].yaw = -0.35;
    void slabs.say(0, '人。', { quick: true }); void slabs.shut(SLAB.what, 0); void slabs.say(1, '好。', { quick: true }); blade.goal = 0; blade.settle(); c.mood.set({ ...NIGHT, rain: g.is('rain') ? 0.55 : 0 }); audio.loop('river', 0.35); this.open(); this.ring.solved();
    for (const a of p.crowd) show(a); p.crowd.forEach((a, i) => { a.place(CROWD[i], CROWD[i][0] > 0 ? -2.8 : 2.8); });
    if (!g.is('rain')) void c.opened.then(() => this.rain()); else { audio.loop('rain', 0.4); void c.opened.then(() => { g.fox.bag(); (c.player as Courier).nose = 1; }); }
    this.dear();
  }
  /** 好, the last word of the act: a leaf, and hers. */
  private dear(): void { const g = this.g; if (!g.knows('好')) game.confirm(['好'], `${g.place}:river`, [3.3, 2.4, 3.2]); if (!g.has('好')) g.take('好', [3.3, 1.6, 2.6]); }
  /** 12: under the gate stands a person. 人 in 間. */
  async through(): Promise<void> {
    const { ctx: c, g } = this; if (this.leaving || !this.turned) return; this.leaving = true;
    await c.cutscene(async () => { if (!g.is('rain')) await this.rain(); this.p.gate.lookAhead(); void c.cam.play('last', 2.4); this.say('間'); audio.cue('secret'); game.bag.add('人間', game.placeId(c)); game.lex.see('人間', `${g.place}:doorway`); void c.player.walkTo([0, 0, -11.4]); await c.wait(3.4); });
    await g.next();
  }
  private leaving = false;
}
/** Where the people of the act stand and watch. */
const CROWD: readonly V3[] = [[-6.2, 0, 11.6], [-8.0, 0, 10.8], [10.2, 0, 11.0], [4.4, 0, 13.0]];
/** The three from the act: until they come they are not only invisible, they do not even breathe (see a1s5.ts). */
const show = (a: Actor): void => { a.visible = true; delete (a as { update?: unknown }).update; };
/** Where things sit on the gate, the stones and the hands, in the rest pose of each. */
const ON = {
  board: [0, M.board + 1.62, M.boardZ + 0.34] as V3, ring: [0, M.ring, M.front + 0.35] as V3, slip: [2.55, 3.0, 1.3] as V3, crack: [0.12, 2.35, 0.36] as V3, leg: [-M.post - 1.12, 0, 0.35] as V3,
  mouth: [0.05, 1.72, 0.98] as V3, ear: [1.72, 2.92, 0.42] as V3, tagL: [2.05, 3.75, 0.5] as V3, tagR: [-2.05, 3.75, 0.5] as V3, thumb: [1.18, 1.72, 0.62] as V3, palm: [-0.72, 2.5, 0.62] as V3,
};
const FRONT: V3 = [0, M.board - 0.17, M.boardZ + 0.2], BACK: V3 = [0, M.board - 0.17, -M.boardZ + 0.02], DOORS: V3 = [0, 4.35, 0.12];
const P3: [number, number, number] = [0, 0, 0], Q4: [number, number, number, number] = [0, 0, 0, 1];
const xyz = (p: Vector3): V3 => { P3[0] = p.x; P3[1] = p.y; P3[2] = p.z; return P3; };
const at4 = (r: Quaternion): void => { Q4[0] = r.x; Q4[1] = r.y; Q4[2] = r.z; Q4[3] = r.w; };
