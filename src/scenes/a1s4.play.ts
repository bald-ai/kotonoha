/**
 * I-4, what happens. The rules are the systems' (src/game); this is the order of events, the jokes and the timing. Spec: docs/acts/act1.md §5.
 * What has happened so far: a1s4.facts.ts.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import type { Shot } from '../core/camera';
import { fx } from '../fx';
import { game, stage, type Stage } from '../game';
import type { LookDef } from '../game/look';
import type { TagSet } from '../game/hang';
import { ink } from '../ink/app';
import { place, poleLantern, type Face } from '../kit/arch';
import { CH_ALWAYS, inPoly, len2, lerp, type V2, type V3 } from '../kit/geo';
import { FIELD } from './a1s4.land';
import { AT, CLIMB, CROSS, FIT, HER, POND, SHOTS, Y, over, rim } from './a1s4.plan';
import { harness } from './a1s4.plough';
import { Water } from './a1s4.water';
import { DAY, EVENING, FACE, GOLD, NEAR, OPEN, Terraces } from './a1s4.world';
import { Cast } from './a1s4.cast';
import { FACTS, is, type Fact } from './a1s4.facts';
import { giant } from './a1s4.giant';
import { Life } from './a1s4.life';

const GOAL = { who: 'goal.1-4.a', take: 'goal.1-1.a', next: 'goal.1-2.b', put: 'goal.1-4.put', heavy: 'goal.1-4.b', wear: 'goal.1-4.wear', field: 'goal.1-4.c', man: 'goal.1-4.man', tags: 'goal.1-4.d', stone: 'goal.1-4.stone', gap: 'goal.1-4.e', on: 'goal.1-4.f' } as const;
const ctxTall = (c: SceneCtx): boolean => c.app.width < c.app.height * 0.85;
/** Has she moved? */
const her2 = (p: { x: number; z: number }, x: number, z: number): boolean => len2(p.x - x, p.z - z) > 0.05;
/** His back to the wall where he arrives, his face to us. */
const OUT = -0.52;
const v3 = (p: V2, y: number): V3 => [p[0], y, p[1]];
/** A place to stand with its height: up there and down here lie on top of each other. (Tags and leaves pass it on to walkTo as it is.) */
/** How far the colour runs when somebody has got his word back. */
const WHO = { child: { seconds: 1.6, reach: 3.2 }, mother: { seconds: 1.6, reach: 3.0 }, father: { seconds: 1.8, reach: 9 } } as const;
const up = (deg: number, out: number): V2 => v3(rim(deg, POND.r + out), Y.ledge) as unknown as V2, low = (x: number, z: number): V2 => [x, 0.05, z] as unknown as V2;

export class Play {
  readonly g: Stage; readonly cast: Cast; life!: Life;
  /** Somebody is doing something important: the everyday loops wait, the camera belongs to the scene. */
  show = 0;
  private open = false; private wantShot = ''; private wide = 0; private wx = 0; private wz = 0;
  /** A closer picture of something she has clicked, until she walks on. */
  private near: { shot: string; x: number; z: number; t: number } | null = null; private nearFor = 0;
  /** For a while, or until she walks on. */
  closer(shot: string, at: V2, seconds = 99): void { this.near = { shot, x: at[0], z: at[1], t: seconds }; this.nearFor = 0; }
  private family!: TagSet; private readonly ringAt = new Vector3();
  private leafUp = false; private calm = 0; private sx = 0; private sz = 0;
  private get her(): Courier { return this.ctx.player as Courier; }

  constructor(readonly ctx: SceneCtx, readonly v: Terraces) {
    this.g = stage(ctx, { warm: '力田男女子好人犬大石', ground: (x, z) => (ctx.player.pos.y > 1.6 ? 'stone' : is.water && ctx.player.pos.y < Y.water && inPoly(FIELD, x, z) ? 'water' : 'grass') });
    this.cast = new Cast(this);
  }
  fact(f: Fact): void { is[f] = true; this.g.mark(f); }

  // ───────────────────────────────────────────────────────────── build

  async build(): Promise<void> {
    const { ctx, g, v } = this, th = v.v.things;
    for (const f of FACTS) is[f] = g.is(f);
    g.signs.stampRoom(10, '#a8977a', '力');
    // ── writing in the world
    const onFace = (id: string, text: string, f: Face, size: number, style: 'paint' | 'carved', more: { where?: string; notice?: number; color?: string; use?: () => void } = {}) => g.sign({ id, text, at: [f.at[0] + f.normal[0] * 0.022, f.at[1] + f.normal[1] * 0.022, f.at[2] + f.normal[2] * 0.022], size, yaw: Math.atan2(f.normal[0], f.normal[2]), lean: Math.asin(f.normal[1]), style, ...more });
    const read = (shot: string, at: V2) => ({ use: () => this.closer(shot, at) });
    ['子', '子', '子', '子', '女', '男'].forEach((c, i) => onFace(`post${i + 1}`, c, th.post.faces[`n${i}`], 0.165, 'paint', { where: 'post', notice: 3.5, ...read('post', [AT.post[0], AT.post[2]]) }));
    const curtain = (f: Face): Face => ({ ...f, at: [f.at[0] + f.normal[0] * 0.045, f.at[1], f.at[2] + f.normal[2] * 0.045] });
    onFace('bath.left', '男', curtain(th.bath.faces.left), 0.42, 'paint', { color: '#f6efdc', where: 'bath', notice: 5, use: () => { void this.door(0); } }); onFace('bath.right', '女', curtain(th.bath.faces.right), 0.42, 'paint', { color: '#f6efdc', where: 'bath', notice: 5, use: () => { void this.door(1); } });
    g.sign({ id: 'dam', text: '力', at: th.carved.at, yaw: th.carved.yaw, size: 0.52, style: 'carved', color: '#2a1a16', notice: 5, r: 0.58, use: () => this.touchWarm() });
    th.corners.forEach((at, i) => g.sign({ id: `corner${i + 1}`, text: '田', at, size: 0.32, style: 'carved', where: 'corners', notice: 4 }));
    for (const k of ['father', 'mother', 'child', 'secret'] as const) { const f = th.looks[k].faces.top; g.sign({ id: `look.${k}`, text: '人', at: [f.at[0], f.at[1] + 0.02, f.at[2]], size: 0.40, lean: Math.PI / 2, style: 'carved', color: '#e9e2cf', where: `look.${k}`, touch: false }); }
    await ctx.breathe();
    await ctx.breathe(); this.cast.build(); await ctx.breathe(); this.life = new Life(ctx, v, () => this.show > 0 || !!g.looking); await ctx.breathe();

    // ── what she can do, in the order of play
    const looks = this.threeLooks(); await ctx.breathe();
    this.tooHeavy(); this.strength(); this.ploughing(); await ctx.breathe();
    this.tags(looks); g.first(this.family); /* a leaf in her bag whose place is golden comes first for the fox, as it does for the ribbon */ this.lastStone(); this.gap(); this.onward(); this.secret(); this.touches(); await ctx.breathe();
    // whatever she wants to do somewhere else: first she steps off the flat stone
    ctx.on('use:start', (e) => { const i = ctx.items.get(e.id); if (g.looking && i && !i.def.remote && !e.id.startsWith('look:')) { void g.looking.leave(); this.wantShot = ''; } });
    ctx.onUpdate((dt) => this.every(dt));
    ctx.zone([[2.6, -21.5], [7.4, -21.5], [7.4, -18.2], [2.6, -18.2]], { enter: () => { if (is.hugs) void g.next(); } });
    this.floors(); v.apply(this.state()); if (is.lifted) v.dropped(); this.leafUp = is.lifted;
  }
  private state(): Parameters<Terraces['apply']>[0] { return { ploughed: is.ploughed, family: is.family, water: is.water, dear: is.dear, strong: is.strong }; }
  /** On the old bank in front of the two in the water: dry feet. */
  private readonly bank: V2 = [-0.7, Y.bank, -1.80] as unknown as V2;
  /** Which ground is open, from the facts. */
  private floors(): void { const w = this.v.v.way; w.ledge.on = w.exit.on = is.hugs; }

  // ───────────────────────────────────────────────────────────── start

  start(): void {
    const { ctx, g, v } = this;
    void v; if (len2(ctx.player.pos.x - AT.spawn[0], ctx.player.pos.z - AT.spawn[2]) < 0.6) { g.fox.show([AT.spawn[0] - 1.05, 0, AT.spawn[2] - 0.75], 1.3); g.fox.follow(); } // beside her, not in front of her
    this.goals(); this.score(); this.look(7);
    // it begins with a word in the sky. From there one follows the string down
    const first = !FACTS.some((f) => is[f]) && !g.is('look.child') && !g.is('came'); if (first) { ctx.cam.cut({ ...SHOTS.main, look: [-6.1, 8.75, -8.6], frame: [12.8, 7.2], pitch: 9 }); void ctx.opened.then(() => { g.mark('came'); void ctx.cam.play('first', 4.6); }); } else ctx.cam.cut(this.where());
    void (async () => {
      await ctx.opened; this.open = true; this.wantShot = first ? 'first' : '';
      if (!is.ploughed) void g.tell('s14.arrive');
      this.cast.start();
      if (is.dear && !is.hugs) void this.everybody(); else if (is.hugs) this.cast.after();
    })();
  }
  /** One step at a time (docs/GOALS.md). Also asked 2.5 times a second: two of the steps begin when a leaf is in her bag. */
  goals(): void { const { g } = this, line = is.hugs ? GOAL.on : is.water ? GOAL.gap : is.family ? GOAL.stone : !(is.ploughed && g.has('男')) && this.family?.tags.some((t) => t.active() && !t.current()) ? GOAL.put /* what she has just taken comes first */ : !g.has('女') && (this.cast?.offering || (is.fist && !is.heavy && !is.strong && !is.ploughed)) ? (this.cast?.offering ? GOAL.take : GOAL.who) /* (never ahead of the picture: until his hand is open it is still about what he holds) */ : is.fist && !is.heavy && !is.strong && !is.ploughed && !g.has('子') ? GOAL.next /* (she stands beside the woman, and there it is, in her mouth; the plough is out of the picture up here: Filip, 29 December) */ : is.ploughed ? (g.has('男') ? GOAL.tags : GOAL.man) : is.strong ? GOAL.field : is.heavy ? (g.has('力') ? GOAL.wear : GOAL.heavy) : is.fist ? GOAL.field : GOAL.who; g.goal(line, line === GOAL.tags ? { count: 'set:family' } : {}); }
  private aimT = 0;
  /** What she stood close to is over: the picture that belongs to her now, at once. */
  apart(): void { this.near = null; }
  /** One more voice in the round for everything that has come back. */
  private score(): void { audio.layers([is.strong, is.ploughed, is.family, is.water, is.dear, is.hugs].filter(Boolean).length, 6); audio.folk(is.dear ? 7 : is.family ? 7 : 4); audio.loop('frogs', is.water ? 0.35 : 0.12); audio.loop('crickets', is.family ? 0.25 : 0.1); }

  // ───────────────────────────────────────────────────────────── the camera

  /** She has a leaf in her bag that one of the three is still waiting for. */
  owed(): boolean { const f = this.family; return !!f && !is.family && !this.wants4() && ([['mother', '女'], ['father', '男'], ['child', '子']] as const).some(([k, c]) => this.g.has(c) && !f.tag(k).given); }
  /** The picture that belongs to where she is. */
  private where(): string {
    const p = this.ctx.player.pos;
    if (is.water && !is.dear) return p.y > 1.2 ? 'wall' : 'glide';
    if (this.near) return this.near.shot;
    if (is.hugs && !ctxTall(this.ctx)) return 'away'; // (she, the stairs, and the lamp where the road goes on)
    // From his open hand to the last leaf of the family man, woman, child and plough are all in the picture, with their golden places: two testers held the child's leaf up at the wall, and nothing was there that wanted it.
    // (On an upright screen that is far away: there only while she really carries a leaf for one of them.)
    if (!is.family && this.owed()) return 'three';
    if (!is.family && !ctxTall(this.ctx) && (is.fist || is.lifted || is.heavy || is.strong || is.ploughed)) return 'trio';
    if (is.family && !is.water) return p.y > 1.2 ? 'wall' : p.x > -0.8 && p.z < 1 ? 'stone' : 'main';
    if (this.wide > 0) return is.fist || is.heavy || is.strong || is.ploughed ? 'main' : 'first'; // (as long as he is the only one who matters he is large)
    if (p.y > 1.2) return p.z < -14.6 ? 'exit' : is.hugs && p.y > 3 ? 'leave' : 'wall';
    return 'walk';
  }
  async home(seconds = 1.6): Promise<void> { this.wantShot = this.where(); await this.ctx.cam.play(this.wantShot, seconds); }
  /** The whole valley for a while, until she walks on. */
  look(seconds: number): void { this.wide = seconds; const p = this.ctx.player.pos; this.wx = p.x; this.wz = p.z; }
  private every(dt: number): void {
    this.warmth(dt); this.loose(dt); if ((this.aimT -= dt) <= 0) { this.aimT = 0.4; this.goals(); }
    const { ctx, g } = this, p = ctx.player.pos, r = ctx.cam.right; this.ringAt.set(p.x + r.x * 0.44, p.y + 1.16, p.z + r.z * 0.44 + 0.1); const on = this.wants4(), t = this.v.tie; if (t.visible !== on) t.visible = on; if (on) t.position.copy(this.ringAt);
    if (this.wide > 0) { this.wide -= dt; if (len2(p.x - this.wx, p.z - this.wz) > 2.4) this.wide = 0; }
    // she stands and thinks: after a while the picture takes a step back, and there is the whole valley with its kite
    if (this.show || g.looking || this.near || game.held() || ctx.app.input.locked || (g as unknown as { asking: number }).asking > 0 || her2(p, this.sx, this.sz)) { this.sx = p.x; this.sz = p.z; this.calm = 0; } else if ((this.calm += dt) > 8 && this.wide <= 0) this.look(600);
    if (this.near && ((this.near.t -= dt) < 0 || ((this.nearFor += dt) > 2 && this.owed()) || len2(p.x - this.near.x, p.z - this.near.z) > 2.6)) this.near = null;
    if (!this.show && !g.looking && this.open) { const w = this.where(); if (w !== this.wantShot) { this.wantShot = w; void ctx.cam.play(w, this.near ? 1.1 : 1.8); } }
  }
  /** Until whatever is going on is over: two scenes never play into each other. */
  private async free(): Promise<void> { if (this.show) await this.ctx.until(() => this.show === 0); }
  /** A scene of its own: input rests, the camera is ours, and it can be skipped. */
  private async scene(fn: () => Promise<void>, o: { skip?: boolean; home?: number } = {}): Promise<void> {
    this.show++; this.near = null; try { await this.ctx.cutscene(fn, { skip: o.skip ?? true }); } finally { this.show--; }
    if (!this.show && o.home !== 0) void this.home(o.home ?? 1.6);
  }
  /** The same for a scene that lives in a file of its own (a1s4.giant.ts). */
  begins(): void { game.ui.nudge(null); /* no strip of paper across the joke */ this.show++; this.near = null; this.cast.quiet(true); }
  ends(): void { this.show--; this.cast.quiet(false); }
  /** The whole valley; on an upright screen the part between her and the plough. */
  valley(x: number): string | Partial<Shot> { return ctxTall(this.ctx) ? { ...SHOTS.main, tall: { look: [(x + AT.plough[0] + 2.4) / 2, 5.2, -3.4], pitch: 16, frame: [Math.max(15, Math.abs(x - AT.plough[0] - 2.4) + 9), 30] } } as unknown as Partial<Shot> : 'main'; }
  /** Close to where she stands. */
  close(look: V3): Partial<Shot> { return this.shot({ look, pitch: 11, frame: [8.2, 4.6] }); }
  private readonly shot = (s: Partial<Shot> & { look: V3 }): Partial<Shot> => ({ eye: undefined, follow: 0, limit: undefined, tall: undefined, yaw: -4, fov: 26, parallax: 0.7, ...s } as Partial<Shot>);

  // ───────────────────────────────────────────────────────────── three looks: each of them holds somebody else's word

  private threeLooks(): Record<'father' | 'mother' | 'child', LookDef> {
    this.ctx.every(2, () => { if (is.fist && !is.ploughed && !is.family && !this.show && !this.g.has('女') && !this.ctx.app.input.locked) this.cast.offered(); }); // (whatever came between: his hand opens again)
    // Out of the mud he owes her something: whoever has not taken his leaf out of his hand gets it now (a tester had two of three words and looked for the third for two minutes)
    this.ctx.every(5, () => { const f = this.v.father; if (is.ploughed && !is.family && !this.show && !this.g.has('女') && !this.ctx.app.input.locked) { this.fact('fist'); this.g.take('女', [f.pos.x, f.pos.y + 0.9, f.pos.z + 0.3]); this.cast.gave('father'); } });
    const { ctx, g, v } = this, th = v.v.things, here = (k: 'father' | 'mother' | 'child' | 'secret'): V3 => { const f = th.looks[k].at.stand; return [f[0], f[1], f[2]]; };
    // ── he opens his hand
    const pit = low(CROSS[0] + 1.22, CROSS[1] + 0.92), wall = up(135.5, 0.74); ctx.interact({ id: 'father', at: v.father, lift: 0.62, r: 0.75, get stand() { return is.family ? wall : pit; }, when: () => !this.show, use: () => this.cast.meetFather() });
    g.hint({ id: 'fist', open: () => !is.fist && !g.has('女'), look: () => ({ at: { pos: v.father.pos, lift: 0.7 }, thing: 'closed fist' }), show: () => { this.use('father'); }, about: { verb: 'visit', needs: 'a click', funny: 'he pulls at his own leg' } });
    g.leaf({ sign: '女', at: { pos: v.palm.pos }, size: 0.36, lean: 0.35, thing: 'leaf in his hand', when: () => is.fist && !this.show && this.cast.offering, stand: low(CROSS[0] + 1.22, CROSS[1] + 0.92), taken: () => this.cast.gave('father') });
    const father: LookDef = {
      id: 'father', at: here('father'), drawn: false, shot: SHOTS.her, spells: '女', seconds: 1.5, stays: true, thing: 'flat stone in the mud', fit: FIT.her, when: () => !is.family && g.has('女') && !this.family?.tag('mother').given,
      fits: () => this.cast.itsMe('mother'), enter: () => { this.cast.herArms(true); }, leave: () => { this.cast.herArms(false); },
      about: { verb: 'look', needs: 'to stand where he stands', kanji: 'a broad woman with her arms spread is 女', funny: 'he waves at her with both arms and nearly loses his balance' },
    };
    g.look(father);
    // ── she has no hand free
    const bank = this.bank; ctx.interact({ id: 'mother', at: v.mother, lift: 0.85, r: 0.85, get stand() { return is.hugs ? bank : wall; }, when: () => !this.show && !this.hugging && (!is.family || is.hugs), use: () => (is.hugs ? this.cast.callOn('mother') : this.cast.meetMother()) });
    g.leaf({ sign: '子', at: { pos: v.teeth.pos }, size: 0.34, lean: 0.1, thing: 'leaf between her teeth', when: () => !this.show && !is.water, stand: up(135.5, 0.74), taken: () => this.cast.gave('mother') });
    const mother: LookDef = {
      id: 'mother', at: here('mother'), drawn: false, shot: SHOTS.kid, spells: '子', seconds: 2.0, stays: true, thing: 'flat stone at the wall', fit: FIT.kid, when: () => !is.family && g.has('子') && !this.family?.tag('child').given,
      fits: () => this.cast.itsMe('child'), enter: () => { this.cast.childArms(true); }, leave: () => { this.cast.childArms(false); },
      about: { verb: 'look', needs: 'to stand where she stands', kanji: 'a big head and two arms wide open is 子', funny: 'it waves with the bucket' },
    };
    g.look(mother);
    // ── up the string, and down again through the paper
    const child: LookDef = {
      id: 'child', at: here('child'), drawn: false, shot: SHOTS.up, spells: '男', seconds: 1.3, stays: true, thing: 'flat stone beside the child', fit: over(2.4), when: () => !is.family && is.ploughed && !this.family?.tag('father').given,
      fits: () => this.cast.itsMe('father'), enter: () => this.upTheString(child), leave: () => { v.through.show(false); v.kite.hidden = false; },
      about: { verb: 'look', needs: 'to look through the kite', kanji: 'the whole valley is 男: the field is 田, the rope is 力', funny: 'the dot in the middle waves' },
    };
    g.look(child);
    return { father, mother, child };
  }
  /** The picture climbs the kite's string, turns over, and there lies the valley, seen through paper. */
  private async upTheString(me: LookDef): Promise<void> {
    const { ctx, g, v } = this, k = v.kite, on = () => g.looking?.def === me; if (!on()) return;
    await ctx.wait(this.flown ? 0.25 : 1.25); if (!on()) return;
    audio.sfx('whoosh', { gain: 0.5 }); audio.sfx('flutter', { delay: 0.5 });
    await ctx.cam.play(this.shot({ look: [k.pos.x, k.pos.y, k.pos.z], yaw: 12, pitch: -24, fov: 26, frame: [6.2, 3.5], parallax: 0 }), this.flown ? 0.7 : 1.35, ease.in); if (!on()) return;
    k.hidden = true; v.through.show(true); await ctx.cam.play(SHOTS.kite, this.flown ? 1.0 : 1.9, ease.out); this.flown = true; if (!on()) return;
    g.saw('田', 'above'); if (!is.ploughed) { void v.father.play('wavesUp'); audio.sfx('whistle', { gain: 0.35, pitch: 5, delay: 0.4 }); }
  }
  private flown = false;
  private use(id: string): void { const i = this.ctx.items.get(id); if (i) void this.ctx.app.use(i); }

  // ───────────────────────────────────────────────────────────── the plough, and somebody else's strength

  private tooHeavy(): void {
    const { ctx, g, v } = this, m = v.v.things.plough;
    ctx.interact({ id: 'plough', at: { position: m.position }, lift: 0.55, r: 0.95, stand: low(AT.plough[0] + 2.0, AT.plough[2] + 0.12), when: () => !this.show && !is.ploughed, use: () => (is.strong ? this.plough() : this.strain()) });
    // all of it that is drawn: the end of the beam (there one pulls) and the two handles. One circle in its middle sent every other click to the grass behind it
    for (const [id, dx, y, r] of [['beam', 1.3, 0.62, 0.62], ['handles', -1.0, 0.95, 0.6]] as const) ctx.interact({ id: `plough:${id}`, at: [AT.plough[0] + dx, y, AT.plough[2]], r, quiet: true, stand: low(AT.plough[0] + 2.0, AT.plough[2] + 0.12), when: () => !this.show && !is.ploughed, use: () => (is.strong ? this.plough() : this.strain()) });
    g.hint({ id: 'heavy', open: () => !is.heavy && !is.strong, look: () => ({ at: { pos: m.position, lift: 0.5 }, thing: 'plough' }), show: () => { this.use('plough'); }, about: { verb: 'pull', needs: 'more strength than she has', funny: 'her boots run on the spot' } });
  }
  /** She pulls. The plough does not. */
  private async strain(): Promise<void> {
    const { ctx, v } = this, her = this.her, p = v.v.things.plough.position, tip: V3 = [p.x + 1.7, 0.6, p.z];
    const first = !is.heavy; this.aside(); this.show++; void ctx.cam.play(this.shot({ look: [AT.plough[0] + 1.6, 1.15, AT.plough[2]], pitch: 14, frame: [9.6, 5.4] }), 0.9); this.near = null;
    try {
      await her.turnTo(Math.PI / 2); harness(her, true, { x: -0.95, z: 0.05 }); her.settle('plough'); audio.sfx('creak', { gain: 0.5 });
      for (let i = 0; i < 7; i++) { await ctx.wait(0.22 - i * 0.012); audio.sfx('step', { on: 'grass', pitch: i * 0.7 }); fx.dust([her.pos.x - 0.1, her.pos.y + 0.03, her.pos.z + 0.12], 'ground', { n: 3 }); if (i === 3) audio.sfx('scrape', { gain: 0.35 }); }
      her.settle('stand'); harness(her, false, { x: 0, z: 0 }); audio.sfx('boing', { gain: 0.45 }); void this.cast.laugh(tip); await her.play('stumble'); this.fact('heavy'); this.goals(); await ctx.wait(0.4);
    } finally { harness(her, false, { x: 0, z: 0 }); her.settle('stand'); this.show--; }
    void this.home(1.4); if (first) void this.notices();
  }

  // ── the only stone in the wall that has kept its colour, because she has her back against it. It is warm, and it can be touched
  private wisp = 2;
  private warmth(dt: number): void { if (is.strong || is.family || is.lifted || (this.wisp -= dt) > 0) return; this.wisp = 2.2; const a = this.v.v.things.carved.at; fx.smoke([a[0], a[1] + 0.34, a[2] + 0.12], { n: 1, size: 0.30, color: '#d98a4a' }); }
  /** She lays her hand on it. Behind the stone somebody pushes, beside it somebody pushes back: like this. */
  private async touchWarm(): Promise<void> {
    if (is.family && !is.water && !this.show) { this.use('stone'); return; } // (the loose stone sits right beside this sign, and the sign is the larger of the two: a player clicked it four times while the ribbon said pull)
    if (this.show || is.family) return; if (this.g.looking) { await this.g.looking.leave(); this.wantShot = ''; } /* (from the father's stone it is right in front of one's eyes: Petra) */ const { ctx, v } = this, her = this.her, a = v.v.things.carved.at, to = up(127, 0.66) as unknown as V3;
    if (her.pos.y < 4 || len2(her.pos.x - to[0], her.pos.z - to[2]) > 0.9) { if (!(await her.walkTo([to[0], to[1], to[2]] as unknown as V2)) || this.show) return; }
    await her.turnTo([a[0], a[2]]); void her.play('pat'); await ctx.wait(0.35); if (this.show) return; audio.sfx('thud', { gain: 0.35, pitch: -4 }); fx.rays([a[0], a[1], a[2] + 0.1], { size: 0.62, n: 11, color: '#e8863a', quiet: true }); v.plug.shake(); await ctx.wait(0.3); if (!this.show && !is.family) void this.cast.meetMother(true);
  }

  /** She knows how to be strong. She is doing it all the time. */
  private strength(): void {
    const { g, v } = this, need = () => !g.has('力') && !is.strong;
    // whatever she calls herself, wherever on her she lets go of it: the end of the scarf is only the place that shines
    g.self = (sign) => (this.show || g.looking ? null : sign === '力' ? async () => { if (is.strong) { this.her.hop(0.3); await this.ctx.wait(0.35); audio.sfx('giantstep'); v.hopAll(0.14); await this.ctx.wait(0.7); return; } await this.wear(); scarf.solved(); } : sign === '大' || ('女男子'.includes(sign) && !g.knows(sign)) ? () => this.worn(sign) : null);
    g.hint({ id: 'lift', open: () => need() && !is.lifted, look: () => ({ at: v.v.things.carved.at, thing: 'orange stone in the wall' }), show: () => { this.use('sign:dam'); }, about: { verb: 'ask', needs: 'the one who holds the wall', kanji: '力 looks like an arm', funny: 'she lifts the wall to show it' } });
    g.leaf({ sign: '力', at: v.fallen, size: 0.40, lean: 0.75, thing: 'leaf beside the wall', when: () => is.lifted && this.leafUp, stand: up(120, 0.62) });
    // 力 is something one can wear. The ring is the end of her scarf
    const scarf = g.ring({
      id: 'scarf', at: { pos: this.ringAt }, r: 0.30, thing: 'end of your scarf', clue: { at: v.v.things.carved.at, name: 'orange stone in the wall' }, wants: ['力'],
      when: () => this.wants4(),
      about: { verb: 'wear', needs: '力', kanji: '力 is strength: it can be borrowed', funny: '大 makes her tall, and tall is not strong' },
      signs: { 力: async (a) => { await this.wear(); a.ring.solved(); } },
      other: (sign) => { if (sign !== '大') return this.worn(sign); void giant(this); return true; }, // (the leaf does not hang there while she is as tall as the kite)
    });
    void this.ctx.until(() => is.strong || (is.heavy && !this.show && g.has('力') && scarf.slots[0].active())).then(() => { if (!is.strong) g.show('self', { leaf: '力', to: 'ring:scarf', after: 1, until: () => is.strong }); });
    // (never while she holds a leaf for somebody: then the ribbon speaks of that one, and two papers asked for two things at once: Ondra)
    const join = (): void => { void this.ctx.until(() => g.has('男') || (is.ploughed && !this.show && g.has('田') && g.has('力') && !this.owed())).then(() => { if (g.has('男')) return; g.show('join', { leaf: '力', keys: ['leaf:田'], after: 2.5, until: () => g.has('男') || this.owed() }); void this.ctx.until(() => g.has('男') || this.owed()).then(() => { if (!g.has('男')) join(); }); }); }; join();
  }
  /** Does her scarf ask for a word? On the ledge only when she has the right one: there it hung in front of the orange stone. */
  /** Not before this moment: somebody is hugging her boot. */
  ringFrom = 0;
  private wants4(): boolean { return !this.show && this.ctx.time > this.ringFrom && !this.g.looking && !is.strong && (game.held() === '力' || (is.heavy && (this.her.pos.y < 2 || this.g.has('力')))); }
  /** The first time she looks at it herself: it is hers, and not the field's. */
  private async notices(): Promise<void> { const { ctx, her } = this; this.wantShot = this.where(); audio.sfx('flutter'); her.lookAt({ pos: this.ringAt }); fx.sparkle([this.ringAt.x, this.ringAt.y, this.ringAt.z + 0.05], { size: 0.42, n: 9 }); await ctx.wait(0.5); if (!her.walking) void her.play('think'); await ctx.wait(1.5); her.lookAt(null); }
  /** From the wall: the leaf comes loose. */
  get fallen(): boolean { return this.leafUp; }
  async falls(): Promise<void> { this.fact('lifted'); audio.sfx('peel'); this.leafUp = true; await this.v.drop(); audio.sfx('leaf'); this.goals(); }

  private async wear(): Promise<void> {
    const { ctx, g, v } = this, her = this.her;
    await this.scene(async () => {
      this.aside(); void her.turnTo(0.25); void ctx.cam.play(this.shot({ look: [her.pos.x, her.pos.y + 1.0, her.pos.z], pitch: 11, frame: [7.4, 4.2] }), 0.6);
      audio.sfx('flutter'); await her.play('take', { speed: 1.6 }); v.band.wear(true); audio.sfx('wring', { gain: 0.6 }); fx.rays([her.pos.x, her.pos.y + 1.0, her.pos.z + 0.2], { size: 0.5, n: 7, quiet: true }); await ctx.wait(0.35);
      her.hop(0.42); audio.sfx('whoosh', { gain: 0.3 }); await ctx.wait(0.56);
      // one stamp, and all stones in the valley hop
      audio.sfx('giantstep'); ctx.cam.shake(0.5, 0.5); fx.dust([her.pos.x, her.pos.y + 0.03, her.pos.z + 0.15], 'ground', { n: 10, size: 0.3 }); v.hopAll(); void ctx.cam.play('main', 1.1);
      this.cast.startled(); void ctx.name('力', [her.pos.x, her.pos.y + 0.2, her.pos.z], { seconds: 3.4, reach: 62 }); audio.sfx('flood'); await ctx.wait(1.4);
    }, { home: 1.8 });
    v.band.wear(true); this.fact('strong'); this.goals(); this.score(); void g;
  }
  /** Out of the picture, please: it sits down beside her instead of in front of her. */
  private aside(): void { const f = this.g.fox, p = this.her.pos; if (f.here && len2(f.at.x - p.x, f.at.z - p.z) < 1.6 && f.at.z > p.z - 0.2) void f.sit([p.x - 1.5, p.y, p.z - 0.25], { look: this.her }).then(() => { this.ctx.after(3, () => f.follow()); }); }
  /** Other words, worn. The ones she knows do their best. */
  private async worn(sign: string): Promise<boolean> {
    const { ctx, g } = this, p = this.her.pos;
    if (sign === '大') { await giant(this); return true; }
    if ('女男子'.includes(sign) && !g.knows(sign)) { await this.notYou(); return true; }
    if (g.knows(sign) && game.gag) { await game.gag(sign, { at: [p.x, p.y + 0.6, p.z], size: 1.0, ctx }); return true; }
    return false;
  }
  /** Somebody else's word on herself. All three look at her, and shake their heads. */
  private async notYou(): Promise<void> {
    const { ctx, v } = this; this.show++; try {
      for (const [i, a] of [v.child, v.father, v.mother].entries()) { a.regard(this.her, 2.4); ctx.after(0.2 + i * 0.22, () => { void a.play('shake'); audio.sfx('say', { who: i ? 'stone' : 'child', gain: 0.6, pitch: [4, -6, 1][i] }); }); }
      void ctx.cam.play('main', 0.9); await ctx.wait(0.5); void this.her.play('think'); await ctx.wait(1.5);
    } finally { this.show--; } void this.home(1.2);
  }

  // ───────────────────────────────────────────────────────────── ploughing: two strokes, very big

  private ploughing(): void {
    const { g, v } = this, m = v.v.things.plough;
    g.hint({ id: 'plough', open: () => is.strong && !is.ploughed, look: () => ({ at: { pos: m.position, lift: 0.5 }, thing: 'plough' }), think: () => ({ a: { pos: v.kite.pos }, aName: 'kite', b: { pos: m.position }, bName: 'plough' }), sign: () => '田', show: () => { this.use('plough'); }, about: { verb: 'write', needs: 'the two strokes that are missing', kanji: 'a field without its cross is not yet 田', funny: 'he ducks, and the plough parts his hair' } });
    g.hint({ id: 'man', open: () => is.ploughed && !g.has('男') && g.has('田') && g.has('力'), look: () => ({ at: { pos: v.kite.pos }, thing: 'sign on the kite' }), think: () => ({ a: [CROSS[0], 0.5, CROSS[1]], aName: 'field', b: [-0.6, 0.5, 5.2], bName: 'thick rope' }), sign: () => '男', show: () => { game.join(['田', '力']); }, about: { verb: 'join', needs: '田 力', kanji: 'the field above, the rope below: 男', funny: 'the kite tries to look over its own edge' } });
    g.onJoin((c) => { if (c !== '男') return false; v.kite.nod(); this.cast.up(); return true; });
  }
  private brushing = false; private drawn = 0;
  /** She is a very small person with a plough, and the pointer is a very big brush. */
  async plough(): Promise<void> {
    if (this.show) return; const { ctx, g, v } = this, her = this.her, f = v.father, spot = { x: 0, z: 0, yaw: 0 }, nav = her.nav;
    this.show++; this.near = null; this.brushing = true; const unlock = ctx.app.input.lock('cutscene'); let plopped = false;
    try {
      this.cast.quiet(true); harness(her, true, { x: -0.9, z: 0 }); her.settle('plough'); audio.sfx('creak', { gain: 0.5 }); audio.sfx('whoosh', { gain: 0.5, delay: 0.3 });
      const up = ctx.cam.play(SHOTS.kite, 2.0); await ctx.wait(1.05); v.through.show(true); v.kite.hidden = true; her.nav = null; v.furrow(0, 0, 0, spot); f.settle('stuck'); f.lookAt(her); await up; g.saw('田', 'above'); unlock();
      g.nudge('nud.write', { draw: 'hold', at: [CROSS[0], 0.4, CROSS[1] + 4.2], until: () => this.drawn > 1 || !this.brushing, after: 2.5 });
      await v.furrows.draw({
        move: (n, k, speed) => {
          this.drawn = n + k; v.furrow(n, k, speed, spot); const d = Math.hypot(spot.x - CROSS[0], spot.z - CROSS[1]), near = !plopped && n === 0 && Math.hypot(her.pos.x - CROSS[0], her.pos.z - CROSS[1]) + d < 4.6;
          // down goes his head, over goes the plough, up comes his head with a parting
          if (n === 0) f.deep += ((near ? 1.62 : 0.98) - f.deep) * 0.25;
          if (n === 1 && !plopped && spot.x > CROSS[0] - 1.7) { plopped = true; this.plop(); }
        },
        begun: (n) => { if (n) { f.lookAt(her); void f.play('wavesUp'); } },
        done: async () => { fx.puff([spot.x, 0.5, spot.z], { size: 0.5, n: 6, quiet: true }); await ctx.wait(0.45); },
      });
      const lock2 = ctx.app.input.lock('cutscene');
      try {
        if (!plopped) this.plop();
        audio.yes(); await ctx.wait(0.3);
        v.through.show(false); v.kite.hidden = false; this.brushing = false; harness(her, false, { x: 0, z: 0 }); her.settle('stand'); her.nav = nav; v.v.things.plough.position.set(7.4, 0.02, -1.6); v.v.things.plough.rotation.y = 0.5; her.place([5.3, Y.bank, -2.05], -1.2);
        void ctx.cam.play('field', 1.2); await ctx.wait(0.6); void this.cast.offered(); await f.play('boot', { speed: 1.25 }); audio.sfx('laugh', { gain: 0.4 });
        // all this is his: four squares
        void f.play('田'); audio.cue('colour'); audio.sfx('flood'); void ctx.cam.play('main', 3.2);
        g.confirm('田', 'field', { at: [CROSS[0], 2.7, CROSS[1]] }); g.take('田', [CROSS[0], 1.2, CROSS[1]]); void ctx.name('田', [CROSS[0], 0.3, CROSS[1]], { seconds: 4.6, reach: 74 }); void ctx.mood.to(DAY, 3.6); await ctx.wait(1.3); // (the colour runs on over the terraces, and she may walk in it)
      } finally { lock2(); }
      this.fact('ploughed');
    } finally { unlock(); this.brushing = false; her.nav = nav; harness(her, false, { x: 0, z: 0 }); her.settle('stand'); this.show--; this.cast.quiet(false); }
    this.goals(); this.score(); this.look(7); void this.home(1.8);
  }
  /** Where the second line crosses the first the mud lets go. */
  private plop(): void {
    const { ctx, v } = this, f = v.father; f.deep = 0.98; void f.play('plop');
    ctx.after(0.3, () => { audio.sfx('cork'); audio.sfx('pop', { pitch: -9, delay: 0.05 }); fx.water([CROSS[0], 0.3, CROSS[1]], { size: 0.8, n: 14, floor: 0.1, color: '#7a5233' }); v.boot.visible = true; });
    void ctx.tween(0.95, (k) => { f.pos.y = lerp(Y.mud, Y.ridge, Math.min(1, k * 2)); }, ease.linear); ctx.after(0.98, () => { audio.sfx('splash', { gain: 0.5, pitch: -6 }); ctx.cam.shake(0.15, 0.2); });
  }

  // ───────────────────────────────────────────────────────────── who is who

  private tags(looks: Record<'father' | 'mother' | 'child', LookDef>): void {
    const { ctx, g, v } = this, post: { at: V3; name: string } = { at: [AT.post[0], 1.5, AT.post[2]], name: 'post with the marks' };
    this.family = g.set({
      id: 'family', when: () => !this.brushing, // each of the three has an empty place as soon as she carries the leaf for it: one new thing at a time, and never a leaf without its place
      about: { verb: 'name', needs: '女 男 子', kanji: 'each of them is seen from where the other one stands', funny: 'the wall sags a finger, the kite dips' },
      tags: [
        { id: 'mother', is: '女', at: v3(rim(164.5, POND.r + 0.62), Y.ledge + 1.98), cord: 0.32, size: 0.56, joke: { pos: v.mother.pos, lift: 0.7 }, when: () => g.has('女'), thing: 'empty place at the wall', leaves: true, clue: post, stand: up(136.5, 0.76), from: [AT.mother[0], Y.ledge + 0.6, AT.mother[2]] },
        { id: 'father', is: '男', at: { pos: v.father.pos, lift: 1.55, offset: [-1.35, 0, 0.1] }, cord: 0.10, size: 0.62, joke: { pos: v.father.pos, lift: 0.8 }, when: () => g.has('男'), thing: 'empty place in the field', leaves: true, clue: post, stand: low(CROSS[0] + 1.22, CROSS[1] + 0.92) },
        { id: 'child', is: '子', at: v.slip, cord: 0.16, size: 0.50, joke: { pos: v.child.pos, lift: 0.45 }, when: () => g.has('子'), thing: 'empty place at the child', leaves: true, clue: post, stand: low(AT.child[0] + 1.42, AT.child[2] + 0.30) },
      ],
      // try it on: whoever gets a word plays it at once. The right one stays, and with it his colour comes back; a wrong one costs the wall a finger, and the kite dips
      hung: (tag, sign) => { void this.cast.tryOn(tag as 'mother' | 'father' | 'child', sign); },
      yes: (tag, s) => { if (!s.set.complete) void s.give(tag, WHO[tag as 'mother' | 'father' | 'child']); },
      no: () => { v.plug.shake(); v.kite.nod(); audio.sfx('creak', { gain: 0.6, pitch: -5 }); audio.sfx('gravel', { gain: 0.7 }); const h = Water.HOLE; fx.water([h[0] - 0.12, h[1], h[2] + 0.1], { size: 0.22, n: 5, floor: Y.ledge }); this.cast.sag(); return true; },
      right: async (s) => { await this.free(); if (g.looking) await g.looking.leave(true); if (!is.family) await this.reunion(s); },
    });
    // his slip lies back, so that one can read it from the kite as well
    const lay = this.family.tag('father').sheet; lay.lean = 0.95; lay.touch();
    looks.father.tag = this.family.tag('mother'); looks.mother.tag = this.family.tag('child'); looks.child.tag = this.family.tag('father');
    // The man has his word, and which leaf the other two are one sees only from the round stones: that is new here.
    void ctx.until(() => is.family || (is.ploughed && !this.show && !g.looking && g.has('女') && !this.family.tag('mother').given)).then(() => { if (!is.family) g.show('look', { to: 'look:father', after: 9, until: () => g.looking !== null || is.family || this.family.tag('mother').given }); }); // (only while the stone in the mud really shows a sign, and only for somebody who hesitates: it sent a player to a stone without one)
  }

  /** They look at each other for the first time in a long while. Then he goes up to her, ten minutes in three seconds, and takes the wall. From then on her hands are free. */
  private async reunion(s: TagSet): Promise<void> {
    const { ctx, v } = this, { mother, father, child } = v;
    await this.scene(async () => {
      this.cast.quiet(true); mother.settle('dam'); father.settle('stand'); child.settle('stand'); v.hugging = 0;
      const c = child.pos; if (len2(c.x - AT.child[0], c.z - AT.child[2]) > 0.3) void child.walkTo([...AT.child], { free: true, speed: 4.5 });
      void ctx.cam.play('main', 1.2);
      // the word that was still missing; then they look at each other
      const last = (['child', 'mother', 'father'] as const).find((k) => !s.tag(k).given); if (last) { audio.folk(6); void s.give(last, { ...WHO[last], label: 1.9 }); await ctx.wait(1.4); }
      child.lookAt(mother); mother.lookAt(child); father.lookAt(mother); audio.folk(7); await ctx.wait(0.6); mother.lookAt(father);
      child.settle('jump'); audio.sfx('boing', { gain: 0.25, pitch: 7 }); void father.play('wavesUp'); await ctx.wait(0.9);
      // up he goes, and the picture goes with him
      void ctx.mood.to(EVENING, 6.5); void this.her.walkTo([AT.watch[0], AT.watch[2]], { speed: 4.6 }); void this.g.fox.sit([AT.foxWatch[0], AT.foxWatch[1], AT.foxWatch[2]], { speed: 4.8 }); audio.cue('found'); void ctx.cam.play('stone', 3.0);
      let n = 0; const steps = ctx.every(0.12, () => { n++; audio.sfx('step', { on: n < 12 ? 'water' : father.pos.y > 1 ? 'stone' : 'grass', gain: 0.35, pitch: (n % 2) * 2 - 3 }); if (n % 2) fx.dust([father.pos.x, father.pos.y + 0.03, father.pos.z], 'ground', { n: 2 }); });
      for (const p of CLIMB) await father.walkTo(p, { free: true, speed: 9.6 }); steps();
      father.yaw = OUT; father.pos.y = Y.ledge;
      // she hands it over the way one hands over a baby
      mother.side = 1; father.lookAt(null); mother.lookAt(father);
      const hands = mother.play('over', { speed: 1.35 }); await ctx.wait(1.1); father.settle('dam'); audio.sfx('creak', { gain: 0.5, pitch: -4 }); void fx.dust([father.pos.x, Y.ledge + 0.05, father.pos.z], 'ground', { n: 4 }); await hands;
    }, { home: 0 });
    this.fact('family'); mother.side = 1; mother.settle('stand'); this.goals(); this.score(); this.letting = this.letsGo();
  }
  /** She steps back, and lets go. Nothing happens. But one stone in the wall is loose, and it drips. */
  private letting: Promise<void> | null = null;
  private async letsGo(): Promise<void> {
    const { ctx, v } = this, { mother, father } = v, a = rim(HER.deg, POND.r + 0.44), x0 = father.pos.x, z0 = father.pos.z, y0 = father.yaw, ok = (): boolean => !is.water && !this.show;
    mother.lookAt(null); void ctx.tween(1.1, (k) => { if (!is.water) { father.pos.x = lerp(x0, a[0], k); father.pos.z = lerp(z0, a[1], k); father.yaw = lerp(y0, HER.yaw, k); } });
    await mother.walkTo(AT.wait, { free: true, speed: 2.0 }); if (!ok()) return; await mother.turnTo(HER.yaw - 0.3); void ctx.tween(0.5, (k) => { if (!is.water) v.plug.loose(k); }, ease.back); audio.sfx('pop', { pitch: -6, gain: 0.6 }); audio.hush(0.4, 0.4); mother.lookAt(father); await ctx.wait(0.6); audio.hush(1, 0.8); if (!ok()) return; audio.sfx('breathe', { pitch: -8 }); await mother.play('nod');
  }
  /** It shakes and drips until somebody touches it. */
  private drip = 0.6; private drips = 0;
  private loose(dt: number): void {
    if (!is.family || is.water || this.show || (this.drip -= dt) > 0) return; this.drip = 0.55; const h = Water.HOLE, big = ++this.drips % 4 === 0;
    fx.water([h[0] - 0.10, h[1], h[2] + 0.14], { size: big ? 0.34 : 0.16, n: big ? 8 : 2, floor: Y.ledge, quiet: true }); if (big) { this.v.plug.shake(); audio.sfx('gravel', { gain: 0.35, pan: this.g.pan([h[0], h[1], h[2]]) }); fx.rays([h[0], h[1], h[2] + 0.2], { size: 0.85, n: 13, color: '#e8a81e', quiet: true }); }
  }
  private lastStone(): void {
    const { ctx, g, v } = this, open = (): boolean => is.family && !is.water && !this.show, at = { position: v.plug.mesh.position };
    ctx.interact({ id: 'stone', at, lift: 0, r: 0.62, remote: true, priority: 0.5, label: 'Pull it out', when: open, use: () => { void this.flood(); } });
    g.hint({ id: 'stone', open, look: () => ({ at: [...Water.HOLE], thing: 'loose stone in the wall' }), show: () => { this.use('stone'); }, about: { verb: 'pull', needs: 'a click', funny: 'she lets go of the wall, and nothing happens' } });
  }

  // ───────────────────────────────────────────────────────────── water

  /** One stone, next to his ear. Then a valley full of evening. */
  private async flood(): Promise<void> {
    if (is.water || this.show) return; const { ctx, v } = this, { mother, father, child, water, plug } = v, tub = v.v.things.tub, H = Water.HOLE, her = this.her, q = { x: 0, y: 0, z: 0 };
    const put = (k: number): void => { v.ride(k, q); tub.position.set(q.x, q.y, q.z); v.tubY = q.y; mother.pos.set(q.x, q.y + 0.09, q.z); mother.yaw = lerp(HER.yaw + 0.2, FACE + Math.PI * 2, k * (2 - k)); tub.rotation.y = mother.yaw; };
    await this.scene(async () => {
      this.cast.quiet(true); her.lookAt(mother); if (len2(her.pos.x - AT.watch[0], her.pos.z - AT.watch[2]) > 0.8 || her.pos.y > 2) void her.walkTo([...AT.watch], { speed: 5 }); this.g.fox.show([...AT.foxWatch], -0.6); void this.g.fox.sit([...AT.foxWatch], { look: mother });
      const w = rim(HER.deg, POND.r + 0.44); father.pos.set(w[0], Y.ledge, w[1]); father.yaw = HER.yaw; father.settle('dam'); mother.stop(); mother.settle('stand'); void mother.walkTo(AT.jump, { free: true, speed: 2.4 }).then(() => mother.turnTo(HER.yaw + 0.2));
      plug.shake(); audio.sfx('creak', { pitch: 4 }); father.lookAt([H[0] - 0.3, H[1], H[2] + 0.4]); await ctx.wait(0.4);
      // the stone flies
      audio.sfx('cork'); void plug.fly([...AT.cork], 1.15).then(() => { audio.sfx('thud', { gain: 0.6 }); fx.dust([...AT.cork], 'ground', { n: 6 }); }); void ctx.cam.play(this.shot({ look: [5.6, 2.9, -7.6], yaw: -8, pitch: 19, frame: [21, 11.8] }), 1.4); await ctx.wait(0.3);
      // the water leaps, over the ledge, past the tub, down two terraces
      audio.loop('waterfall', 0.7, 0.3); audio.sfx('rise'); void mother.play('surprise'); void ctx.tween(1.4, (k) => { water.wet(0, water.length * k); }, ease.linear).then(() => { v.sound([6, 0.3, -6.8], 'splash'); fx.water([6.1, 0.35, -6.8], { size: 0.8, n: 14, floor: 0.2 }); }); ctx.after(0.55, () => { v.sound([9.2, 2.6, -8.6], 'splash'); fx.water([8.9, 2.7, -8.7], { size: 0.7, n: 12, floor: 2.5 }); v.rock = 0.7; });
      const foam = ctx.every(0.16, () => { if (!water.falls.visible) return; fx.water([8.85, Y.low + 0.12, -8.75], { size: 0.42, n: 4, floor: Y.low, quiet: true }); fx.water([6.2, Y.water + 0.05, -6.85], { size: 0.5, n: 5, floor: Y.mud, quiet: true }); }); // (what one hears of it is the waterfall)
      await ctx.wait(1.35);
      // four squares, four rising notes, each of them a piece of evening sky
      water.mirror(true); void ctx.cam.play(this.shot({ look: [1.2, 0.8, -5.0], pitch: 24, frame: [17.6, 9.9] }), 1.9); v.v.things.bucket.position.set(...AT.bucket); v.keepBucket = false;
      for (let i = 0; i < 4; i++) { audio.sfx('rin', { pitch: [0, 4, 7, 12][i], gain: 0.8 }); audio.sfx('pool', { gain: 0.35, pitch: i * 2 }); void ctx.tween(1.9, (k) => { water.square(i, k); }, ease.out); if (i === 0) this.childRuns(); await ctx.wait(0.48); }
      v.v.mud.visible = false; v.afloat = true; await ctx.wait(0.4);
      // the tub. The child. The tub
      void ctx.cam.play(this.shot({ look: [9.5, 4.0, -9.0], yaw: -16, pitch: 13, frame: [9.4, 5.3] }), 0.9);
      mother.stop(); if (len2(mother.pos.x - AT.jump[0], mother.pos.z - AT.jump[2]) > 0.3) mother.place([...AT.jump], HER.yaw + 0.2); mother.yaw = HER.yaw + 0.2; const leap = mother.play('leapIn', { speed: 1.3 }), J = AT.jump, T = AT.tub; await ctx.wait(1.8); audio.sfx('whoosh', { gain: 0.5 });
      await ctx.tween(0.72, (k) => { mother.pos.set(lerp(J[0], T[0], k), lerp(J[1], T[1] + 0.12, k * k), lerp(J[2], T[2], k)); }, ease.linear);
      // boing, over the edge, boing, and it is out on the field
      v.sound(T, 'boing'); v.sound(T, 'tub'); ctx.cam.shake(0.3, 0.3); v.rock = 1.6; v.aboard = true; mother.settle('tub'); audio.cue('ride'); void leap;
      void ctx.cam.play('glide', 2.7); let fell = false, last = false;
      await ctx.tween(2.8, (k) => { put(0.76 * k); if (!fell && k > 0.53) { fell = true; v.sound([6, 0.3, -7], 'boing', { pitch: -3 }); fx.water([6, 0.35, -6.95], { size: 1.0, n: 16, floor: 0.25 }); fx.ring([6, Y.water, -6.95], { size: 1.6, n: 3, quiet: true }); v.rock = 1.5; } if (!last && k > 0.90) { last = true; v.sound([0.6, 0.3, -6.2], 'boing', { pitch: 3 }); v.rock = 1.2; } }, ease.linear);
      // all noise stops: she has found out how to hold it with one bare foot
      audio.loop('waterfall', 0, 0.7); foam(); void ctx.tween(0.9, (k) => { water.wet(water.length * k, water.length); }, ease.linear); fx.ring([q.x, Y.water, q.z], { size: 1.4, n: 3, quiet: true }); audio.cue('almost'); await ctx.wait(0.5);
    }, { home: 0 });
    // It glides on by itself, slower and slower, and her hands are free: two metres are missing.
    this.fact('water'); this.goals(); this.score(); this.wantShot = this.where(); void ctx.cam.play(this.wantShot, 1.2);
    this.gliding = (async () => { const nr = ++this.rides; await ctx.tween(4.2, (k) => { if (nr === this.rides) put(0.76 + 0.24 * k); }, ease.out); if (nr !== this.rides || is.dear || this.show) return; child.stop(); v.apply(this.state()); this.cast.stretch(); })();
  }
  /** The tub is still on its way to where it stops. */
  private gliding: Promise<void> | null = null;
  /** Down the new bank, arms already out. */
  private childRuns(): void {
    const { v, ctx } = this, c = v.child, A = AT.arms; v.kite.home.set(A[0] + 2.2, 7.4, A[2] - 9.5); c.settle('stand'); c.lookAt(null);
    void (async () => { for (const p of [[-7.4, 0, -0.6], [-5.4, Y.bank, -4.15], [-4.4, Y.ridge, -4.3], A] as V3[]) await c.walkTo(p, { free: true, speed: 5.4 }); void c.turnTo(OPEN); c.settle('reachUp'); })();
    let n = 0; const off = ctx.every(0.12, () => { audio.sfx('step', { on: 'grass', gain: 0.25, pitch: 6 + (n % 2) }); if (++n > 24) off(); });
  }

  // ───────────────────────────────────────────────────────────── 好

  /** Two metres of water, and over them two empty places side by side: hers and the child's. When both leaves lie there they glide together, and so do the two below. */
  private gap(): void {
    const { g, v } = this, open = (): boolean => is.water && !is.dear && !this.show;
    g.ring({
      id: 'gap', slots: [[-2.55, 2.02, -5.30], [-1.02, 2.02, -4.86]], r: 0.52, own: ['女', '子'], wants: ['女', '子'], melt: 'ink', stand: [AT.watch[0], AT.watch[2]] as V2, thing: 'two empty places between mother and child', when: open, soon: () => is.water && !is.dear,
      clue: { at: { pos: v.mother.pos }, name: 'two arms that are too short' }, about: { verb: 'join', needs: '女 子', kanji: 'the two of them side by side are 好, the word the child has been saying all along', funny: 'two metres' },
      put: (_, r) => { if (r.hollows.save.in.every(Boolean)) this.comes(); },
      makes: { 好: async (a) => { await this.dear(true); a.ring.solved(); } }, signs: { 好: async (a) => { a.ring.clear(); await this.dear(); a.ring.solved(); } },
    });
    g.onJoin((c) => { if (c !== '好') return false; if (open()) void this.dear(); else if (!is.dear) this.cast.fond(); return true; });
  }
  /** The tub comes the rest of the way. */
  private near2: Promise<void> | null = null; private rides = 0;
  private comes(): Promise<void> {
    if (this.near2) return this.near2; const { ctx, v } = this, tub = v.v.things.tub, B = AT.there, x = tub.position.x, z = tub.position.z, y0 = tub.rotation.y; this.rides++; v.child.stop(); v.child.settle('armsOut'); v.child.lookAt(v.mother); v.mother.settle('armsTo'); v.mother.lookAt(v.child);
    return (this.near2 = ctx.tween(1.7, (k) => { tub.position.set(lerp(x, B[0], k), v.tubY, lerp(z, B[2], k)); v.mother.yaw = tub.rotation.y = lerp(y0, NEAR, k); }));
  }
  private async dear(pair = false): Promise<void> {
    if (is.dear) return; await this.free(); if (is.dear) return; const { ctx, g, v } = this, { mother, child } = v, B = AT.there, mid: V3 = [(AT.arms[0] + B[0]) / 2, 2.75, -5.15];
    await this.scene(async () => {
      this.cast.quiet(true); audio.hush(0.4, 0.3); void ctx.cam.play(this.shot({ look: [-1.0, 1.1, -5.0], pitch: 20, frame: [10.2, 5.75] }), 1.5);
      const sign = pair ? null : ink.fuse(ctx, { parts: ['女', '子'], result: '好', speed: 0.9, place: { position: mid, size: 2.0 } }); if (!pair) v.mist([mid[0], mid[1], mid[2] - 0.4], 2.9, 4.2); await Promise.all([this.comes(), sign]); if (sign) void sign.then((x) => { ctx.after(2.6, () => x.remove()); });
      // it takes the last step itself
      audio.sfx('tub', { gain: 0.6 }); v.rock = 0.7; child.grip = 0.3; child.hop(0.22); const c = child.pos, x = c.x, z = c.z, y = child.yaw; void ctx.tween(0.32, (k) => { c.x = lerp(x, B[0] + 0.66, k); c.z = lerp(z, B[2] + 0.50, k); child.yaw = lerp(y, -1.75, k); }).then(() => v.embrace()); mother.lookAt(null); mother.settle('hug'); audio.hush(1, 0.4);
      ctx.after(0.6, () => audio.cue('dear')); /* the note that was missing, and nothing beside it */ void ctx.mood.to(GOLD, 5); void ctx.name('好', [mid[0], 0.8, mid[2]], { seconds: 4.6, reach: 80 }); fx.petals([mid[0], 2.2, mid[2]], { n: 14, color: '#f3c46a' });
      if (!pair) game.ui.label({ at: [mid[0] + 1.7, mid[1] + 0.1, mid[2]], kanji: '好', meaning: game.lookup('好')?.meaning ?? 'to like', seconds: 4.5 }); await ctx.wait(1.0); g.keep('dear', 'Two metres. And then none.'); void ctx.cam.play('main', 3.4); await ctx.wait(2.0);
    }, { home: 0 });
    g.confirm('好', 'arms', { quiet: true }); this.fact('dear'); this.look(5); this.wantShot = 'main'; void this.everybody();
  }

  // ───────────────────────────────────────────────────────────── everybody gets one

  /** The mother, a boot, and then the fox. The way on is open already: whoever goes on is run after for a while. */
  private hugging = false;
  private async everybody(): Promise<void> {
    const { ctx, g, v } = this, { child, mother } = v, her = this.her; this.fact('hugs'); this.floors(); this.goals(); this.score(); this.hugging = true; this.cast.quiet(true);
    // (in a hug the child turns its head to its left: it has to stand on the right of whatever it hugs, or one does not see its face)
    const hug = async (at: { readonly x: number; readonly y: number; readonly z: number }, dx: number, grip: number): Promise<boolean> => {
      child.settle('stand'); child.lookAt(null); for (let i = 0; i < 4; i++) { if (at.y > 1.6 || len2(at.x - child.pos.x, at.z - child.pos.z) > 11) return false; await child.walkTo([at.x + dx, at.y, at.z - 0.08], { free: true, speed: 3.6 }); if (len2(at.x - child.pos.x, at.z - child.pos.z) < 0.7) break; }
      if (len2(at.x - child.pos.x, at.z - child.pos.z) > 0.7) return false; child.yaw = -1.15; child.grip = grip; child.settle('hug'); audio.sfx('heart', { gain: 0.35 }); return true;
    };
    try {
      if (len2(child.pos.x - AT.there[0], child.pos.z - AT.there[2]) > 1.2) v.embrace(); void child.play('好'); await ctx.wait(2.2); mother.settle('tub'); mother.lookAt(her);
      child.settle('stand'); for (const p of [[-0.1, Y.ridge, -4.68], [0.62, Y.ridge, -3.4]] as V3[]) await child.walkTo(p, { free: true, speed: 3.6 });
      if (await hug(her.pos, 0.40, 0.10)) { if (!her.walking) void her.play('surprise'); await child.play('好'); }
      const f = g.fox.at, near = g.fox.here && len2(f.x - child.pos.x, f.z - child.pos.z) < 9; if (near) g.fox.settle('innocent');
      if (near && (await hug(f, 0.42, 0.14))) { // the fox counts to three
        void child.play('好'); await ctx.wait(1.0); for (let i = 0; i < 3; i++) { audio.sfx('tok', { gain: 0.7, pitch: i * 2 }); await ctx.wait(0.42); }
        child.settle('stand'); void g.tell('s14.hug'); void g.fox.shy(child); audio.sfx('foxhop'); await ctx.wait(0.9); child.lookAt(g.fox.body); void child.play('surprise'); await ctx.wait(0.8);
      }
    } finally { this.hugging = false; if (!ctx.gone) this.cast.after(); }
  }

  private onward(): void {
    const { ctx, g, v } = this;
    // The lamp of the road. It is lit when everybody is hugged, and from then on it is the one thing that glows; a click on it, or anywhere on the wall, the stairs and the hill behind the pond, takes her all the way out.
    const q = ctx.geo(233), made = place(poleLantern(q, { style: 'hook', height: 2.3, color: '#ffc52e', word: CH_ALWAYS }), [...AT.lamp], 0.25, 1.9), post = ctx.prop(q), hang = made.lights[0].at, open = (): boolean => is.hugs && !this.show;
    const lit = (): void => { if (post.visible || !is.hugs) return; post.visible = true; ctx.light(hang, { r: 5.5, color: '#ffb52a' }).power = 1; ctx.every(2.4, () => { if (!this.show && !this.hugging) fx.rays([hang[0], hang[1], hang[2] + 0.4], { size: 1.7, n: 14, color: '#f0a818', quiet: true }); }); }; post.visible = false; lit(); ctx.every(0.4, lit);
    const go = async (): Promise<void> => { if (g.looking) await g.looking.leave(); this.hugging = false; await this.her.walkTo([...AT.exit], { speed: 4.6 }); };
    ctx.interact({ id: 'exit', at: hang, lift: -0.4, r: 1.5, remote: true, label: 'Go on', priority: 0.6, when: open, use: go });
    for (const [k, at, r] of [['stairs', [10.4, 3.2, -6.4], 3.0], ['pond', [13.4, 7.2, -13.2], 5.0], ['hill', [5.6, 5.4, -19.0], 3.2]] as const) ctx.interact({ id: `exit:${k}`, at: [...at], lift: 0, r, remote: true, quiet: true, pointer: true, priority: -0.5, when: open, use: go });
    g.hint({ id: 'on', open: () => is.hugs, look: () => ({ at: [...hang], thing: 'lamp up there' }), show: async () => { await this.her.walkTo([...AT.exit]); }, about: { verb: 'walk', needs: 'a way past somebody', funny: 'he breathes in' } });
    // he breathes in, she squeezes past
    ctx.zone([...[128, 140, 152, 164].map((d) => rim(d, POND.r + 1.6)), ...[164, 152, 140, 128].map((d) => rim(d, POND.r - 0.4))], { enter: () => { if (!is.hugs || this.ctx.player.pos.y < 4) return; audio.sfx('breathe', { pitch: -9 }); void v.father.play('breathIn'); } });
  }

  // ───────────────────────────────────────────────────────────── small answers

  /** The doors of the bath house. It does not matter which one. */
  private async door(n: 0 | 1): Promise<void> {
    const { ctx } = this, x = AT.bath[0] + (n ? 0.85 : -0.85), z = AT.bath[2] + 1.2; if (this.show) return; this.closer('bath', [AT.bath[0], AT.bath[2] + 1.6]);
    audio.sfx('knock'); await ctx.wait(0.5); await this.cast.flung([x, 0.9, z], n);
  }
  /** 石 for whoever never found the three stones in I-1: her boot finds one. Nobody walks up those stairs without it. */
  private stone(): void {
    const { ctx, g, v } = this, p = v.plug.mesh.position, at: V3 = [p.x, p.y + 0.35, p.z]; audio.sfx('tok', { gain: 0.8, pitch: -3 }); audio.sfx('pebble', { gain: 0.7, delay: 0.25 }); fx.dust([p.x, 0.04, p.z], 'ground', { n: 4, size: 0.16 });
    void ctx.tween(0.5, (k) => { p.y = 0.12 + 0.55 * 4 * k * (1 - k) * (1 - 0.3 * k); v.plug.mesh.rotation.z = k * Math.PI * 2; }, ease.linear).then(() => { p.y = 0.12; audio.sfx('thud', { gain: 0.35 }); });
    if (g.has('石')) return; g.saw('石', 'cork'); g.confirm('石', 'cork', { at: [p.x, p.y + 0.9, p.z] }); g.take('石', at);
  }
  /** Mossy stone: arms and legs spread, 大. Then a crow sits down beside its head. */
  private secret(): void {
    const { ctx, g, v } = this, s = AT.scarecrow, at = v.v.things.looks.secret.at.stand, head: V3 = [s[0], 1.45, s[2]];
    g.look({ id: 'secret', at: [at[0], at[1], at[2]], drawn: false, mossy: true, shot: { eye: [at[0] - 0.05, 1.15, at[2]], look: [s[0], 1.38, s[2]], fov: 32, parallax: 0 }, seconds: 1.3, fit: { at: head, size: 2.7 }, enter: () => this.cast.dog() });
    void ctx;
  }
  private touches(): void {
    const { ctx, v, bank } = this, th = v.v.things;
    // it does not like to be reached for
    ctx.interact({ id: 'kite', at: v.kite, lift: 0, r: 1.35, remote: true, sign: '男', priority: -0.2, when: () => !this.show && !v.kite.hidden, use: () => { v.kite.dodge(); audio.sfx('flutter'); this.g.saw('男', 'kite'); void this.her.play('reach'); } });
    // (while the loose stone is the thing to pull it does not call; whoever clicks it all the same hears it knock, and the man shakes his head and looks at the stone)
    ctx.interact({ id: 'tub', at: th.tub, lift: 0.3, r: 0.8, remote: true, priority: -0.3, get quiet() { return is.family; }, when: () => !this.show && !v.aboard, use: () => { audio.sfx('tub'); v.rock = 0.9; if (is.family && !is.water) { const h = Water.HOLE; v.father.lookAt([h[0], h[1], h[2]]); void v.father.play('shake'); this.drips = 3; this.drip = 0.5; } } });
    // the round stone beside the orange one: a cork. She pulls, it squirts, and up there somebody is frightened
    ctx.interact({ id: 'plug', at: { position: v.plug.mesh.position }, lift: 0, r: 0.24, remote: true, quiet: true, priority: 0.1, when: () => !this.show && !is.family, use: async () => { const h = v.plug.mesh.position; v.plug.shake(); audio.sfx('cork', { gain: 0.35, pitch: 5 }); fx.water([h.x - 0.05, h.y, h.z + 0.12], { size: 0.30, n: 9, floor: Y.ledge }); void v.mother.play('shake'); if (len2(this.her.pos.x - h.x, this.her.pos.z - h.z) < 2.4) void this.her.play('surprise'); await ctx.wait(0.8); audio.sfx('creak', { gain: 0.4, pitch: -5 }); if (!is.lifted && !is.strong) await this.touchWarm(); /* whatever she tries at this wall leads to the one who is strong */ } });
    // … and when it has flown out it lies at the foot of the stairs: a stone, and that is a word
    const cork = { position: v.plug.mesh.position };
    ctx.interact({ id: 'cork', at: cork, lift: 0.12, r: 0.42, near: 1.0, quiet: this.g.has('石'), when: () => !this.show && is.hugs, use: () => { this.stone(); } });
    ctx.zone([[8.2, 0.6], [11.4, 0.6], [11.4, -2.2], [8.2, -2.2]], { enter: () => { if (is.hugs && this.ctx.player.pos.y < 1.4 && !this.g.has('石')) this.stone(); } });
    // the doors under the curtains with the signs (Bára clicked the wood)
    for (const n of [0, 1] as const) ctx.interact({ id: `bath:${n}`, at: [AT.bath[0] + (n ? 0.85 : -0.85), 0.95, AT.bath[2] + 0.9], r: 0.8, remote: true, quiet: true, priority: -0.6, when: () => !this.show, use: () => this.door(n) });
    ctx.interact({ id: 'child', at: v.child, lift: 0.5, r: 0.55, near: 1.2, get stand() { return is.hugs ? bank : (undefined as unknown as V2); }, when: () => !this.show && !this.hugging && (!is.family || is.hugs), use: () => (is.hugs ? this.cast.callOn('child') : this.cast.meetChild()) });
    ctx.interact({ id: 'boot', at: { position: v.boot.position }, lift: 0.15, r: 0.4, remote: true, priority: -0.3, when: () => is.ploughed && !this.show, use: () => { audio.sfx('honk', { gain: 0.35, pitch: 5 }); void ctx.tween(0.3, (k) => { v.boot.scale.setScalar(1 + 0.15 * Math.sin(k * Math.PI)); }); } });
  }
}
