/**
 * I-3, what happens. The rules are the systems' (src/game); this is the order of events, the jokes and the timing.
 * Spec: docs/acts/act1.md §4. Facts of this place: bench, woke, rest, t1 t2 t3, mori, echo (g.mark); named: named.a1s3.火山, .休火山 …
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import type { SceneCtx } from '../core/scene';
import { ease } from '../core/ease';
import { MOODS } from '../core/mood';
import { store } from '../core/store';
import { game, stage, type Stage } from '../game';
import { v3 } from '../game/stage';
import { ink } from '../ink/app';
import { len2, type V2, type V3 } from '../kit/geo';
import type { Face } from '../kit/arch';
import { LETTER } from '../lang';
import type { NavPiece } from '../core/nav';
import { AT, Y } from './a1s3.plan';
import { Grove, NEST } from './a1s3.world';
import { Life } from './a1s3.life';
/** An upright screen: there the whole picture is too far away, and the camera goes with her. */
const ctxTall = (c: SceneCtx): boolean => c.app.width < c.app.height * 0.85;

const TREES = ['r1', 'r2', 'r3'] as const, DONE = ['t1', 't2', 't3'] as const, WORDS = ['one', 'two', 'three'] as const;
const PLACE = [AT.r1, AT.r2, AT.r3] as const, CROWN = new Float32Array(8);
type I = 0 | 1 | 2;
/** The facts of this place, kept at hand: asked many times a frame, and asking the store builds a key every time. */
const FACTS = ['rest', 'woke', 'mori', 't1', 't2', 't3', 'hayashi', 'echo', 'below'] as const;
type Fact = (typeof FACTS)[number];
const is = Object.fromEntries(FACTS.map((f) => [f, false])) as Record<Fact, boolean>;

export class Play {
  readonly g: Stage;
  /** Somebody is doing something important: the everyday loops wait, the camera belongs to the scene. */
  private show = 0;
  /** The guard is in the middle of a scene of his own. */
  private acting = false; private turn = 0;
  private readonly blocks: NavPiece[] = [];
  private readonly trunks: NavPiece[] = [];
  private bedBlock!: NavPiece; private crowns!: NavPiece; private perch!: NavPiece; private hillBlock!: NavPiece;
  private hopping = false; private wantShot = ''; private wide = 7; private wx = 0; private wz = 0;
  private up = false; private open = false;
  /** She has left the stone once since it went up: now it may show that it can be used. */
  private stepped = false; private ground = 'ground';
  private eyeing = false; private met = false;
  /** She stands before the old milestone: the way on answers from there, too. */
  private reading = false;
  private words3!: ReturnType<typeof ink.signs>;
  private get her(): Courier { return this.ctx.player as Courier; }

  constructor(readonly ctx: SceneCtx, readonly v: Grove) { this.g = stage(ctx, { warm: '人木休火山林森水月日明本' }); }

  private fact(f: Fact, yes = true): void { is[f] = yes; this.g.mark(f, yes); }

  // ───────────────────────────────────────────────────────────── build

  async build(): Promise<void> {
    const { ctx, g, v } = this, p = v.place, cast = v.guard;
    for (const f of FACTS) is[f] = g.is(f);
    this.up = is.mori && !is.below; this.ground = ctx.player.surface;
    this.words3 = ink.signs(ctx, 3); await ctx.breathe(); // painted now, shown later
    g.signs.stampRoom(8, '#8c7a5c', '休');
    // ── writing in the world
    const onFace = (id: string, text: string, f: Face, size: number, style: 'paint' | 'carved', more: { notice?: number; when?: () => boolean } = {}) => g.sign({ id, text, at: [f.at[0] + f.normal[0] * 0.025, f.at[1] + f.normal[1] * 0.025, f.at[2] + f.normal[2] * 0.025], size, yaw: Math.atan2(f.normal[0], f.normal[2]), lean: Math.asin(f.normal[1]), style, ...more });
    const when = () => !this.up; // from the treetops nobody can point at what lies under the leaves
    onFace('bench', '休', p.bench.faces.back, 0.52, 'paint', { when });      // (carved into the dark plate nobody could read it, and it is the first clue)
    onFace('edge', '林', p.hayashi.faces.front, 0.66, 'paint', { when }); onFace('cliff', '森', p.mori.faces.front, 0.80, 'paint', { notice: 30 });
    (['一', '二', '三'] as const).forEach((n, i) => onFace(`kerb${i + 1}`, n, p.pits[i + 1].faces.kerb, 0.25, 'paint', { when }));
    this.milestone(p.echo.faces.front);

    await ctx.breathe();
    // ── feet: he is in the way, and later the wood is
    this.blocks.push(ctx.nav.block([[-1.62, 2.35], [1.62, 2.35], [1.62, 3.55], [-1.62, 3.55]]));
    ctx.nav.block([[-1.2, 0.8], [1.2, 0.8], [1.2, 1.85], [-1.2, 1.85]], { y: [-1, 0.2] }); // nobody walks underneath the stairs
    const bed = Grove.bed(); this.bedBlock = ctx.nav.block({ x: bed.at[0], z: bed.at[2], r: 0.62 }, { on: false });
    for (const [x, z] of v.wood.trunks) this.trunks.push(ctx.nav.block({ x, z, r: 0.3 }, { on: false, y: [-1, 5] }));
    this.crowns = ctx.nav.path([[AT.lift[0], Y.top, AT.lift[2]], ...v.wood.path.map(([x, z]): V3 => [x, Y.top, z]), [4.55, Y.top, -12.75], [5.5, Y.top, -13.9]], 1.9, { on: false }); // past the stone, on its right
    this.perch = ctx.nav.area([[-0.8, -2.9], [0.8, -2.9], [0.8, -1.3], [-0.8, -1.3]], Y.top, { on: false });
    this.hillBlock = ctx.nav.block({ x: AT.hill[0], z: AT.hill[2], r: 2.95 }, { y: [1, 5] });
    this.floors();

    // ── what she can do, in the order of play
    this.bench(); this.ringGuard(); await ctx.breathe(); this.hillNames(); this.hillRests(); await ctx.breathe();
    for (const i of [0, 1, 2] as const) { this.ringTree(i); this.moss(i); }
    this.crown();
    this.onward(); this.secret(); this.touches();

    await ctx.breathe(); new Life(ctx, v, g, p.stumps); await ctx.breathe();
    cast.onThud = (what) => { audio.sfx(what === 'foot' ? 'giantstep' : 'pole', { gain: what === 'foot' ? 0.45 : 0.5 }); if (what === 'foot') ctx.cam.shake(0.12, 0.25); };
    ctx.on('step', (e) => { if (e.who !== 'player' || e.surface !== 'leaves') return; v.fx.many('leaf', 2, [e.x, Y.top + 0.12, e.z], { v: [0, 0.9, 0.2], kick: 0.7, g: 1.6, life: 1.5, size: 0.10, spread: 0.2, colors: ['#cf4c28', '#e67c35', '#f3b552', '#b5342a'] }); });
    ctx.onUpdate((dt) => this.every(dt));
    ctx.on('scene:leave', () => { for (const n of ['birds', 'fire', 'waterfall'] as const) audio.loop(n, 0, 1); });       // endless sounds would follow her
    ctx.zone([[3.4, -23], [9, -23], [9, -19.4], [3.4, -19.4]], { enter: () => { if (is.mori && this.up) void g.next(); } });
    ctx.interact({ id: 'exit', at: [AT.exit[0], Y.top + 0.7, AT.exit[2]], r: 1.4, stand: [AT.exit[0], AT.exit[2] - 0.2], label: 'Up the mountain', priority: -0.3, when: () => is.mori && this.up && (!this.show || this.reading), use: () => undefined });
  }

  /** Which ground is open, from the facts. Also after a reload, before she is put down. */
  private floors(): void {
    const { g, v } = this, rest = is.rest, mori = is.mori;
    v.place.stairs.on = v.place.upper.on = rest; for (const b of this.blocks) b.on = !rest; this.bedBlock.on = rest;
    v.place.top.on = this.crowns.on = this.perch.on = mori && this.up; for (const t of this.trunks) t.on = mori; this.hillBlock.on = !mori;
  }

  // ───────────────────────────────────────────────────────────── start

  /** Everything as the facts say, at once: after a reload, and behind the cover. */
  dress(): void {
    const { ctx, v } = this, named = ctx.named('火山'), calm = ctx.named('休火山');
    v.apply({ rest: is.rest, named, calm, t: [is.t1, is.t2, is.t3], wood: is.mori });
    if (!is.mori) ctx.reveal.set(0, is.rest ? this.daylight : 0);
    if (is.mori) { this.stepped = true; v.wood.front = this.up; v.lift.y = this.up ? Y.top : Y.terrace; this.evening(0); }
    this.floors();
    if (!is.rest) { v.guard.settle(is.woke ? 'cross' : 'doze'); if (!is.woke) this.dozing(true); }
  }
  start(): void {
    const { ctx, g } = this;
    this.dress(); this.goals(); this.score(); this.look(7);
    if (this.where() === 'main' && !is.woke) { ctx.cam.cut({ ...ctx.cam.shots.main, look: [0.2, 6.1, -3.3], frame: [36.5, 20.5] }); void ctx.opened.then(() => ctx.cam.play('main', 6.5)); } else ctx.cam.cut(this.where());
    void (async () => {
      this.crowned(); await ctx.opened; this.open = true; this.wantShot = this.where();
      if (!is.rest) void g.tell('s13.arrive');
      void this.duty(); void this.snoring();
      if (DONE.filter((t) => is[t]).length > 1 && !is.hayashi) { g.confirm('林', 'trees', { quiet: true }); g.take('林'); this.fact('hayashi'); }
      // Everything was there already but the wood has not come up: a reload in the middle of the great moment.
      if (is.t1 && is.t2 && is.t3 && !is.mori) void this.forest();
    })();
  }
  private top = false;
  private goals(): void {
    const { g, ctx } = this;
    g.goal(is.mori && this.top ? 'goal.1-3.f' : is.mori ? 'goal.1-3.e' : !is.rest ? 'goal.1-3.a' : ctx.named('休火山') ? 'goal.1-3.d' : ctx.named('火山') ? 'goal.1-3.c' : 'goal.1-3.b', is.rest && !ctx.named('火山') ? { count: 'set:hill' } : {});
  }
  /** The first word brings the light back: violet shade, warm sun on white paper. Every further one lets a little more colour into it. */
  private get daylight(): number { const { g, ctx } = this; return [0.05, 0.08, 0.11, 0.15, 0.20][[ctx.named('火山'), ctx.named('休火山'), is.t1 || is.t2 || is.t3, is.hayashi].filter(Boolean).length]; }
  /** And the light between the trunks gets warmer with every word: a breath of early gold on white paper first, then broad beams of late sun. */
  private beams(dt: number): void {
    const { ctx, v } = this, n = [ctx.named('火山'), ctx.named('休火山'), is.t1 || is.t2 || is.t3, is.hayashi].filter(Boolean).length, to = is.mori ? 1 : is.rest ? 0.55 + 0.1 * n : 0.38, s = v.shafts;
    if (this.up && !is.mori) return; s.warm = this.open ? s.warm + (to - s.warm) * (1 - Math.exp(-dt * 0.8)) : to; s.amount = 1 + 0.5 * s.warm * (is.mori ? 0 : 1);
  }
  /** One more voice in the round for everything that has come back. */
  private score(): void { const { g, ctx } = this; if (is.rest && !is.mori && !this.show) ctx.reveal.tint(0, this.daylight); audio.layers([is.rest, ctx.named('火山'), ctx.named('休火山'), is.t1, is.t2, is.mori].filter(Boolean).length, 6); }

  // ───────────────────────────────────────────────────────────── the camera

  /** The picture that belongs to where she is. */
  private where(): string {
    const p = this.ctx.player.pos, { g } = this;
    if (is.mori) { if (!this.up) return p.y > 1.4 ? 'deep' : 'walk'; return p.z < -9.5 ? 'top' : 'canopy'; }
    if (this.ctx.named('休火山') && !ctxTall(this.ctx)) return 'trees';
    if (this.wide > 0) return 'main';
    if (p.y > 1.4) return this.ctx.named('休火山') && len2(p.x - AT.lift[0], p.z - AT.lift[2]) < 0.9 ? 'main' : 'hill';
    return !is.rest && p.x > -2.6 && p.x < 6.6 && p.z < 5.9 ? 'guard' : 'walk';      // further out the picture of the two would cut her off
  }
  /** Back to it after a scene. */
  private async home(seconds = 1.6): Promise<void> { this.wantShot = this.where(); await this.ctx.cam.play(this.wantShot, seconds); }
  /** The whole picture for a while, until she walks on. */
  private look(seconds: number): void { this.wide = seconds; const p = this.ctx.player.pos; this.wx = p.x; this.wz = p.z; }

  private every(dt: number): void {
    const { ctx, g } = this, p = ctx.player.pos, soft = this.up && p.y > 7 && p.z > -12.7 ? 'leaves' : this.ground; if (ctx.player.surface !== soft) ctx.player.surface = soft;
    this.beams(dt); const top = is.mori && p.y > 7 && p.z < -12.7; if (top !== this.top) { this.top = top; this.goals(); } // (she stands between the lanterns: the line about them is done)
    if (this.wide > 0) { this.wide -= dt; if (len2(p.x - this.wx, p.z - this.wz) > 2.2 && this.wide < 5) this.wide = 0; }
    if (!this.show && !g.looking && this.open) { const w = this.where(); if (w !== this.wantShot) { this.wantShot = w; void ctx.cam.play(w, 1.7); } }
    if (!is.rest) this.inTheWay();
    const h = this.v.hill, eye = p.y > 1.4 && !this.up && h.base !== 'sleep' && !this.show; if (eye !== this.eyeing) { this.eyeing = eye; h.lookAt(eye ? ctx.player : null); if (eye && !this.met) { this.met = true; void h.play('peek'); } }
    if (!this.stepped && is.mori && !this.show && len2(p.x - AT.lift[0], p.z - AT.lift[2]) > 3) this.stepped = true;
  }
  /** Until whatever is going on is over: two scenes never play into each other. */
  private async free(): Promise<void> { if (this.show) await this.ctx.until(() => this.show === 0); }
  /** A scene of its own: input rests, the camera is ours, and it can be skipped. */
  private async scene(fn: () => Promise<void>, o: { skip?: boolean; home?: number } = {}): Promise<void> {
    this.show++; try { await this.ctx.cutscene(fn, { skip: o.skip ?? true }); } finally { this.show--; }
    if (!this.show && o.home !== 0) void this.home(o.home ?? 1.6);
  }

  // ───────────────────────────────────────────────────────────── the guard who is not tired

  /** The guard is needed: whatever he was doing gives up at its next beat. Ask the answer after every wait: is it still my turn? */
  private stageIsMine(): () => boolean { if (!is.rest) this.dozing(false); const t = ++this.turn; this.acting = true; return () => t === this.turn; }
  private done(mine: () => boolean): void { if (mine()) this.acting = false; }

  /** She tries to slip past: he hops along with her, as long as she likes. */
  private inTheWay(): void {
    const { ctx, v } = this, h = ctx.player.pos, b = v.guard;
    if (this.hopping || this.acting) return;
    const near = h.z < 5.0 && Math.abs(h.x) < 3.2 && is.woke, x = near ? Math.max(-0.82, Math.min(0.82, h.x * 0.8)) : 0;
    if (Math.abs(x - b.pos.x) < 0.42) return;
    this.hopping = true; const x0 = b.pos.x; b.hop(0.24); audio.sfx('scrape', { gain: 0.25 });
    void ctx.tween(0.30, (k) => { b.pos.x = x0 + (x - x0) * k; }, ease.linear).then(() => { audio.sfx('giantstep', { gain: 0.5 }); ctx.cam.shake(0.14, 0.2); this.dust(b.pos.x, b.pos.z + 0.3); this.hopping = false; });
  }
  /** Small 休 rise from a sleeping head, also from one that denies it. */
  private dozing(on: boolean): void { const b = this.v.guard.pos; this.v.zGuard.over([b.x + 0.2, b.y + 2.95, b.z + 0.1], 0.86, on); }
  private dust(x: number, z: number): void { this.v.fx.many('ash', 5, [x, 0.08, z], { v: [0, 0.35, 0.2], kick: 0.9, size: 0.17, life: 0.7, color: '#cbbf9f', spread: 0.5 }); }

  private readonly voice = () => (this.said ??= this.g.speaker({ id: 'guard', name: 'the guard', folk: 'stone', at: { pos: this.v.guard.pos, lift: 3.0 }, stamps: [[-1.5, 0.02, 4.75], [1.35, 0.02, 4.85], [-0.25, 0.02, 5.35]], stampSize: 0.62, keeps: ['人', '木', '休'] }));
  private said: ReturnType<Stage['speaker']> | null = null;

  /** His day. Every step can be interrupted by what she plants. */
  private async duty(): Promise<void> {
    const { ctx, g, v } = this, b = v.guard, free = () => !this.acting && !is.rest;
    const near = (d: number) => len2(ctx.player.pos.x - b.pos.x, ctx.player.pos.z - b.pos.z) < d;
    let round = 0;
    while (!is.rest) {
      if (!free()) { await ctx.wait(0.3); continue; }
      if (!is.woke) {
        if (!near(5.2)) { if (near(11)) g.saw('休', 'asleep'); await ctx.wait(0.25); continue; }
        // As if SHE had been asleep.
        const mine = this.stageIsMine(); this.fact('woke'); this.dozing(false); v.fx.many('dot', 9, [b.pos.x + 0.6, 3.7, b.pos.z + 0.4], { v: [0, 0.3, 0], kick: 1.6, g: 3, life: 0.5, size: 0.06, spread: 0.5, color: '#1b191d' }); b.lookAt(ctx.player); audio.sfx('hiccup', { pitch: -9 }); await b.play('jolt'); if (!mine()) continue;
        b.settle('cross'); void this.voice().say('人'); await b.play('point'); if (!mine()) continue;
        await b.play('stamp'); if (!mine()) continue;
        await b.play('no'); this.done(mine);
        continue;
      }
      b.lookAt(near(9) ? ctx.player : null); b.settle('cross');
      await ctx.wait(round ? 1.6 : 2.4); if (!free()) continue;
      // Not tired. Not at all.
      b.settle('stand'); audio.sfx('breathe', { pitch: -12 }); await b.play('yawn'); if (!free()) continue;
      if (round) void g.fox.do('yawn');  // it is catching
      b.settle('doze'); this.dozing(true); await ctx.wait(1.3); if (!free()) { this.dozing(false); continue; }
      b.lookAt(null); await b.play('tip'); this.dozing(false); if (!free()) continue;
      b.settle('stand'); b.lookAt([...AT.ringG]); await b.play('feel'); if (!free()) continue;
      if (round % 2 === 0) { void this.voice().say('木'); await ctx.wait(1.0); if (!free()) continue; }
      b.lookAt([...AT.bench]); if (near(9)) g.saw('休', 'longing'); await b.play('longing'); if (!free()) continue;  // as others look at cake
      b.lookAt(near(9) ? ctx.player : null); await b.play('no'); round++;
    }
  }
  /** Two sleepers, two pitches. They have found a rhythm. */
  private async snoring(): Promise<void> {
    const { ctx, g } = this;
    for (let i = 0; ; i++) {
      await ctx.wait(4.6); if (this.show || !is.rest) continue;
      const calm = ctx.named('休火山'); audio.sfx('snore', { pitch: calm && i % 2 ? 7 : -5, gain: 0.22, pan: calm && i % 2 ? -0.1 : 0.25 });
      if (i % 5 === 3) void this.v.guard.play('mumble');
      if (calm && i % 7 === 5) void this.v.hill.play('dream');
    }
  }

  /** A word in the ring beside him. */
  private ringGuard(): void {
    const { g, v, ctx } = this, b = v.guard, C: V3 = [AT.ringG[0], 0.08, AT.ringG[2]];
    // The joke has the ring for two seconds; then she may put the next leaf in, and the joke goes on until that one takes his attention away (`mine`).
    const act = (fn: (mine: () => boolean) => Promise<void>, most = 2.2) => async (a: { ring: { clear(): void } }) => {
      const mine = this.stageIsMine(); let up = true; const free = (): void => { if (up) { up = false; this.show--; } }; this.show++; this.fact('woke'); void ctx.cam.play('guard', 0.8); a.ring.clear(); audio.sfx('dig', { gain: 0.5 }); b.lookAt(C); b.settle('cross');
      const all = fn(mine).finally(() => { free(); this.done(mine); }); await Promise.race([all, ctx.wait(most)]); free();
    };
    const wet = act(async (mine) => {
      audio.sfx('rise'); for (let i = 0; i < 9; i++) v.fx.many('drop', 6, C, { v: [-3.9 + i * 0.10, 5.2 + i * 0.12, 0.35], kick: 0.55, g: 11, life: 0.95, size: 0.135, delay: i * 0.055, spread: 0.24, colors: ['#3f78ab', '#5c97c4', '#8fc0da', '#dcecf2'] }); v.fx.many('steam', 5, [C[0] - 0.4, 0.5, C[2]], { v: [-1.4, 1.6, 0], kick: 0.6, life: 0.9, size: 0.34, color: '#e6f0f4', over: 0.3 });
      await ctx.wait(0.55); audio.sfx('splash'); v.fx.many('drop', 30, [b.pos.x + 0.3, 2.1, b.pos.z + 0.5], { v: [-0.6, 1.4, 1.6], kick: 2.4, g: 10, life: 0.8, size: 0.10, colors: ['#5c97c4', '#8fc0da', '#dcecf2'] }); v.fx.many('steam', 6, [b.pos.x + 0.2, 2.0, b.pos.z + 0.6], { v: [-0.3, 0.8, 0.8], kick: 0.9, life: 0.8, size: 0.4, color: '#e6f0f4' });
      await b.play('wipe'); if (!mine()) return; audio.sfx('pole'); await b.play('salute');
    });
    const shine = (what: 'sun' | 'moon') => v.sprouts.flower(what, [C[0], 0.1, C[2] + 0.05], what === 'sun' ? 2.2 : 3.2, () => { audio.sfx(what === 'sun' ? 'chime' : 'bell', { gain: 0.5 }); });
    // (his ring of stones is empty: here her leaf makes the thing, and that is new. The finger shows the place, and never which leaf)
    void ctx.until(() => is.rest || (is.woke && !this.show)).then(() => { if (!is.rest) g.show('ring', { to: 'ring:guard', how: 'press', after: 6, until: () => is.rest || g.rings[0].slots[0].current() !== null }); });
    g.ring({
      id: 'guard', at: [AT.ringG[0], 0.95, AT.ringG[2] + 0.1], foot: { at: [AT.ringG[0], 0.12, AT.ringG[2] + 0.2], r: 0.95 }, drawn: false, r: 0.46, stand: [5.35, 4.35], thing: 'empty ring of stones', clue: { at: [...p3(v.place.bench.faces.back)], name: 'bench' },
      when: () => !is.rest && !this.show, wants: ['木'],
      about: { verb: 'plant', needs: '木', kanji: '人 beside 木 is 休', funny: 'every wrong word wakes him up a little more, except the moon' },
      signs: {
        木: async (a) => { a.ring.clear(); await this.rests(); a.ring.solved(); },
        水: wet, 川: wet,
        火: act(async (mine) => {
          audio.sfx('light'); for (let i = 0; i < 26; i++) v.fx.many('flame', 2, C, { v: [0, 0.8, 0], kick: 0.25, spread: 0.34, life: 0.8, size: 0.34, delay: i * 0.12 }); v.fx.many('spark', 12, [C[0], 0.6, C[2]], { v: [0, 1.6, 0], kick: 0.7, life: 1.2, size: 0.035, color: '#ffb04a', over: 3 });
          audio.loop('fire', 0.5); await b.play('warm'); audio.loop('fire', 0); audio.sfx('snuff', { gain: 0.5 }); v.fx.many('soot', 5, [C[0], 0.6, C[2]], { v: [0, 0.8, 0], life: 1.4, size: 0.4 }); if (mine()) await b.play('salute');
        }, 3.0),
        月: act(async (mine) => { const m = shine('moon'); await ctx.wait(0.8); if (!mine()) return; b.settle('doze'); await ctx.wait(1.2); if (!mine()) return; await b.play('catch'); if (!mine()) return; b.settle('cross'); await m; if (mine()) await b.play('no'); }, 2.6),
        日: act(async (mine) => { const m = shine('sun'); await ctx.wait(0.6); if (!mine()) return; await b.play('shade'); await m; }),
        明: act(async (mine) => { const m = shine('sun'); await ctx.wait(0.6); if (!mine()) return; await b.play('shade'); await m; if (mine()) await b.play('salute'); }),
        人: act(async (mine) => {
          const c = v.clay, gone = (): boolean => { if (mine()) return false; c.visible = false; return true; }; // (the next leaf is in the ring already)
          c.stop(); c.visible = true; c.place([C[0], 0.04, C[2]], -0.25); c.settle('stand'); audio.sfx('grow', { pitch: 7, gain: 0.7 });
          await ctx.tween(0.55, (k) => { const t = k - 1; c.scale = 0.40 * Math.max(0.02, 1 + 2.9 * t * t * t + 1.9 * t * t); }, ease.linear); audio.sfx('pof');
          if (gone()) return; c.lookAt(b); b.lookAt(c); void c.play('salute'); await ctx.wait(0.7); if (gone()) return; await b.play('salute'); if (gone()) return;
          const y = c.play('yawn'); await ctx.wait(0.5); if (gone()) return; await Promise.all([y, b.play('yawn')]); if (gone()) return; c.settle('sleep'); await ctx.wait(0.4); if (gone()) return;
          audio.sfx('gravel', { pitch: 3 }); v.fx.many('ash', 14, [C[0], 0.4, C[2]], { v: [0, 0.6, 0], kick: 0.8, size: 0.24, life: 0.9, color: '#b9ad95', spread: 0.4 });
          await ctx.tween(0.4, (k) => { c.scale = 0.40 * (1 - k) + 0.001; }, ease.in); c.visible = false; if (mine()) await b.play('no');
        }, 3.2),
        山: act(async () => {
          audio.sfx('rise', { pitch: -5 }); const at: V3 = [b.pos.x, 0, b.pos.z], up = v.sprouts.mound(at, 2.6, (y) => { b.pos.y = y; }); ctx.cam.shake(0.3, 0.5); void b.play('jolt');
          await ctx.wait(1.1); b.lookAt([AT.spawn[0], 0, AT.spawn[2]]); void b.play('salute'); await up; b.pos.y = 0; audio.sfx('giantstep');
        }, 4),
        大: act(async () => { audio.sfx('grow', { pitch: -7 }); await ctx.tween(0.7, (k) => { b.scale = 1 + 0.32 * ease.back(k); }, ease.linear); await b.play('salute'); void b.play('yawn'); await ctx.wait(0.7); audio.sfx('melt'); await ctx.tween(0.5, (k) => { b.scale = 1.32 - 0.32 * k; }); b.scale = 1; }, 5),
      },
    });
  }

  /** She makes room and watches. */
  private async aside(to: V2, watch: V2): Promise<void> { const p = this.ctx.player; if (is.rest || len2(p.pos.x - to[0], p.pos.z - to[1]) > 3) return; await p.walkTo([to[0], 0, to[1]], { speed: 1.5 }); if (!is.rest) await p.turnTo(Math.atan2(watch[0] - p.pos.x, watch[1] - p.pos.z)); }
  /** 人 beside 木. A tree, five metres in a second and a half. He looks left. He looks right. He leans. It fits. */
  private async rests(): Promise<void> {
    const { ctx, g, v } = this, b = v.guard, bed = Grove.bed(), mine = this.stageIsMine();
    await this.scene(async () => {
      void ctx.cam.play('guard', 0.7); b.scale = 1; b.pos.y = 0;
      audio.sfx('grow'); audio.sfx('leaves', { delay: 0.5 }); ctx.cam.shake(0.22, 0.6); this.dust(AT.ringG[0], AT.ringG[2] + 0.4);
      const tree = v.his.grow(1.5); await ctx.wait(0.25); b.lookAt([AT.ringG[0], 4, AT.ringG[2]]); void b.play('jolt'); void this.her.play('surprise'); ctx.after(1.1, () => { void this.aside([6.55, 4.9], [2.6, 3.6]); }); v.fx.many('leaf', 16, [AT.ringG[0], 4.4, AT.ringG[2]], { v: [0, 0.4, 0.4], kick: 1.5, g: 0.9, life: 3.2, size: 0.10, delay: 0.7, over: 0.8, colors: ['#cf4c28', '#e67c35', '#f3b552'] });
      await tree; await ctx.wait(0.2);
      b.lookAt(null); b.settle('stand'); await b.play('both', { speed: 1.2 });     // nobody is looking
      v.staff.lean(); b.hasStaff = false; audio.sfx('pole', { gain: 0.35 });       // put away properly: he is on duty
      await b.walkTo([1.75, 0, 4.15], { free: true, speed: 2.3 }); await b.walkTo(bed.at, { free: true, speed: 2.0, face: bed.yaw });
      // He leans, and there it stands: somebody beside a tree. The sign writes itself over him while he is still settling down.
      b.place(bed.at, bed.yaw); const down = b.play('lean', { speed: 1.15 }), at: V3 = [3.35, 6.75, 3.2]; void ctx.cam.play({ look: [2.7, 3.75, 3], yaw: 0, pitch: 9, fov: 26, frame: [18.4, 10.35], follow: 0, limit: undefined }, 1.3); await ctx.wait(1.0);
      const sign = await ink.fuse(ctx, { parts: ['人', '木'], result: '休', place: { position: at, size: 2.3 }, seats: [{ x: -0.02, y: 0.62, size: 0.62 }, { x: 0.92, y: 0.40, size: 0.86 }], contact: () => { audio.cue('word'); audio.sfx('flood'); void v.spill('rest'); void ctx.reveal.flood(0, [AT.ringG[0], 0.5, AT.ringG[2]], { seconds: 4.5, reach: 60, strength: this.daylight }); } });
      ctx.after(1.7, () => sign.remove()); g.confirm('休', 'guard', { at: [at[0] + 2.6, at[1] + 0.1, at[2]] }); g.take('休', at); await down;
    }, { home: 0 });
    // Skipped or watched: from here on it is like this.
    v.his.set(1); b.place(bed.at, bed.yaw); b.settle('sleep'); b.hasStaff = false; b.lookAt(null); g.take('休'); g.confirm('休', 'guard', { quiet: true }); void v.spill('rest', 0.01); if (!ctx.reveal.isOpen(0)) ctx.reveal.set(0, this.daylight); this.fact('rest'); this.done(mine);
    this.floors(); this.goals(); this.score(); game.openJoining();
    this.look(7); void this.home(1.8); void this.staffFalls();
  }
  /** Her hands are free, he sleeps. Then the staff slides. The whole wood holds its breath. He goes on sleeping. */
  private async staffFalls(): Promise<void> {
    const { ctx, g, v } = this, b = v.guard; v.staff.lean(); audio.sfx('breathe', { pitch: -12 }); await ctx.wait(1.1); audio.hush(0.35, 0.5);
    await v.staff.slide((h) => { audio.sfx('clap', { gain: 0.5 * h, pitch: -4 }); audio.sfx('pole', { gain: 0.6 * h }); });
    await ctx.wait(0.7); v.asleep(); audio.sfx('snore', { pitch: -5, gain: 0.5 }); v.snore(); audio.hush(1, 1.2); g.keep('rest', 'rest', { at: { pos: b.pos, lift: 1.2 }, r: 2.4 });
  }

  // ───────────────────────────────────────────────────────────── the hill

  /** 山火 and 山水 are words of their own: hers from the first moment of the joke (the page may be closed in the middle of it), and the name stands over the hill at its end. */
  private jokeName(word: string): () => void {
    if ((word !== '山火' && word !== '山水') || game.lex.knows(word)) return () => {};
    this.g.confirm(word, 'hill'); const meaning = game.lookup(word)?.meaning ?? '';
    return () => { game.ui.label({ at: [AT.hill[0], 6.4, AT.hill[2]], kanji: word, meaning, seconds: 4 }); };
  }

  private hillNames(): void {
    const { ctx, g, v } = this, h = v.hill;
    const rope = g.set({
      id: 'hill', when: () => is.rest, confirms: ['火山'],
      about: { verb: 'name', needs: '火 山', kanji: '火山 is a mountain, 山火 is a fire: the last sign says what it is', funny: 'the grass on it burns, or it poses as a painting' },
      tags: [
        { id: 'left', is: '火', word: null, at: { pos: v.rope[0] }, cord: 0.14, size: 0.60, of: [AT.hill[0], Y.terrace + 2.6, AT.hill[2]], thing: 'left place on the rope', clue: { at: { pos: v.breath.at }, name: 'smoke' }, stand: [-1.45, -3.0] },
        { id: 'right', is: '山', word: null, at: { pos: v.rope[1] }, cord: 0.14, size: 0.60, of: [AT.hill[0], Y.terrace + 2.6, AT.hill[2]], thing: 'right place on the rope', clue: { at: [1.5, 4.2, -5.6], name: 'shape of the hill' }, stand: [1.45, -3.0] },
      ],
      // The hill is the 山 itself, so one leaf is enough for a whole joke: 火 on its right is a wildfire (the last sign says what the thing is), 水 on its right a painted landscape, 大 on its left the great mountain that gives birth to a mouse.
      no: async (tag, sign) => {
        const t = tag === 'left' ? `${sign}山` : `山${sign}`, name = this.jokeName(t); await this.free();
        if (t === '山火') { // Wildfire.
          this.show++; void ctx.cam.play('hill', 0.6); h.lookAt(null); audio.sfx('light'); audio.loop('fire', 0.6);
          for (let i = 0; i < 24; i++) { const a = -1.9 + 3.8 * v.fx.r(), y = v.fx.r() * 1.1, q = 2.75 - 1.1 * y; v.fx.many('flame', 2, [AT.hill[0] + Math.sin(a) * q, Y.terrace + y, AT.hill[2] + Math.cos(a) * q], { v: [0, 0.7, 0], kick: 0.2, spread: 0.1, life: 0.75, size: 0.30, delay: i * 0.085 }); }
          for (let i = 1; i < 5; i++) ctx.after(i * 0.5, () => { audio.sfx('thud', { gain: 0.5 }); ctx.cam.shake(0.18, 0.2); });
          await h.play('burn'); audio.loop('fire', 0); audio.sfx('snuff'); h.grass = 0; v.fx.many('soot', 9, [AT.hill[0], 3.4, AT.hill[2] + 1.6], { v: [0, 0.9, 0.2], kick: 0.6, life: 1.8, size: 0.5, spread: 1.3 });
          name(); void ctx.tween(5, (k) => { h.grass = k; }); this.show--; return true;
        }
        if (t === '大山') { // 大山鳴動して鼠一匹: the great mountain rumbles, and out comes one mouse.
          this.show++; void ctx.cam.play({ look: [0.3, 4.5, -5.4], frame: [14.4, 8.1], yaw: 0, pitch: 13, fov: 26, follow: 0, limit: undefined }, 0.9); h.lookAt(null); h.settle('proud'); audio.sfx('rise', { pitch: -9 }); audio.sfx('drum', { delay: 0.9, gain: 0.7 }); audio.sfx('drum', { delay: 1.5, gain: 0.8 }); audio.sfx('drum', { delay: 2.0, gain: 0.9 });
          for (let i = 0; i < 6; i++) ctx.after(0.3 + i * 0.35, () => ctx.cam.shake(0.25 + i * 0.12, 0.4));
          await ctx.tween(2.6, (k) => { h.scale = 1 + 0.30 * ease.soft(k) + 0.012 * Math.sin(k * 90) * k; }, ease.linear); await ctx.wait(0.45);
          audio.sfx('pof', { gain: 0.6 }); await ctx.tween(0.25, (k) => { h.scale = 1.30 - 0.36 * k; }, ease.in); await ctx.tween(0.3, (k) => { h.scale = 0.94 + 0.06 * k; }); h.scale = 1;
          await v.mouse.appear(v.breath.at, () => audio.sfx('pop', { pitch: 9, gain: 0.5 })); void h.play('sky'); audio.sfx('whistle', { gain: 0.5 }); this.show--; void this.home(1.2); return true;
        }
        if (t === '山水') { // A painted landscape. It holds perfectly still.
          this.show++; void ctx.cam.play({ look: [0, 4.6, -5.4], frame: [13, 7.3], yaw: 0, pitch: 13, fov: 26, follow: 0, limit: undefined }, 0.7); audio.sfx('bell', { gain: 0.5 }); audio.loop('waterfall', 0.35); const smoke = h.smoke;
          void v.sprouts.pine(2.6); for (let i = 0; i < 26; i++) v.fx.many('drop', 3, [0.98, 4.25, -5.50], { v: [0.42, 0.0, 0.52], kick: 0.07, spread: 0.10, g: 3.0, life: 1.05, size: 0.075, delay: 0.2 + i * 0.085, colors: ['#eef5f7', '#c3dbe8', '#8fb6d0'] });
          v.fx.many('steam', 12, [0, 2.7, -3.9], { v: [0.12, 0.05, 0], kick: 0.2, life: 3, size: 0.75, spread: 2.3, color: '#fbf7ed' });
          await h.play('noble'); h.smoke = smoke; audio.loop('waterfall', 0); name(); await h.play('huff'); this.show--; void this.home(1.2); return true;
        }
        void h.play('huff'); audio.sfx('honk', { pitch: -8, gain: 0.4 }); return sign === '山'; // (what it is on the right it cannot be on the left: it snorts, and the leaf is off)
      },
      right: async (s) => {
        await this.free();
        await this.scene(async () => {
          void ctx.cam.play('hill', 0.8); h.lookAt(ctx.player);
          void s.give('left'); void s.give('right'); await ctx.wait(0.8);
          h.onSpit = () => { h.onSpit = null; this.hrrumpf(); }; h.settle('proud');
          void h.play('hrrumpf'); await ctx.wait(1.35);
          void ctx.name('火山', [AT.hill[0], Y.terrace + 2.8, AT.hill[2]], { reach: 9, seconds: 2.4 }); this.goals(); await ctx.wait(0.9);
          game.ui.label({ at: [AT.hill[0], 6.6, AT.hill[2]], kanji: '火山', meaning: 'volcano', seconds: 4.5 }); await ctx.wait(0.4);
        });
        h.settle('proud'); this.score(); this.goals();
      },
    });
    void ctx.until(() => is.rest && !this.show && rope.tags.every((t) => t.active())).then(() => { g.show('order', { to: ['hill/left', 'hill/right'], after: 10, until: () => rope.done || rope.tags.some((t) => t.current()) }); });
  }
  /** One great noise. Soot all over her face. Behind them somebody waves the smoke away without waking up. */
  private hrrumpf(): void {
    const { ctx, v } = this, c = v.breath.at, p = this.her;
    audio.sfx('drum', { gain: 0.9 }); audio.sfx('pof', { pitch: -12 }); ctx.cam.shake(0.7, 0.6);
    v.fx.many('soot', 22, [c.x, c.y, c.z], { v: [0, 3.2, 0.6], kick: 1.5, life: 2.2, size: 0.62, spread: 0.3 });
    v.fx.many('soot', 14, [c.x * 0.4 + p.pos.x * 0.6, 3.9, p.pos.z - 1.4], { v: [0, -0.5, 1.6], kick: 0.8, life: 1.7, size: 0.46, spread: 0.7, delay: 0.3 });
    v.fx.many('spark', 22, [c.x, c.y, c.z], { v: [0, 5.4, 0.6], kick: 2.2, g: 7, life: 1.3, size: 0.05, colors: ['#ffb04a', '#ff7a35', '#ffe08a'] });
    ctx.after(0.45, () => { if (p.pos.y > 1.4) { void p.play('surprise'); audio.sfx('cough'); v.soot(8); } });
    ctx.after(1.5, () => { void v.guard.play('wave'); });
  }

  private hillRests(): void {
    const { ctx, g, v } = this, h = v.hill;
    const act = (fn: () => Promise<void>, most = 2.6) => async () => { // (as with the guard: the ring is free again before he has done with it)
      await this.free(); let up = true; const free = (): void => { if (up) { up = false; this.show--; } }; this.show++; h.settle('proud'); void ctx.cam.play('hill', 0.7); await Promise.race([fn().finally(free), ctx.wait(most)]); free();
    };
    g.ring({
      id: 'hill', at: { pos: v.rope[2] }, r: 0.36, stand: [-0.75, -2.7], thing: 'third place on the rope', clue: { at: { pos: v.guard.pos, lift: 1.2 }, name: 'guard' },
      when: () => ctx.named('火山') && !ctx.named('休火山'), wants: ['休'],
      about: { verb: 'put to rest', needs: '休', kanji: '休 in front of 火山: 休火山, a sleeping volcano', funny: 'it sneezes the water back out' },
      signs: {
        休: async (a) => { await this.free(); await this.calms(); a.ring.solved(); },
        水: act(async () => {
          const c = v.breath.at; v.fx.many('drop', 18, [c.x - 2.2, c.y + 1.2, c.z], { v: [3.4, 1.2, 0], kick: 0.5, g: 7, life: 0.7, size: 0.09, over: 0.3, color: '#5c97c4' }); audio.sfx('splash', { delay: 0.45 });
          await ctx.wait(0.5); audio.sfx('scorch'); v.fx.many('steam', 22, [c.x, c.y + 0.2, c.z], { v: [0, 2.6, 0], kick: 0.8, life: 1.8, size: 0.6, spread: 0.4, over: 0.9 });
          h.onSpit = () => { h.onSpit = null; audio.sfx('light'); ctx.cam.shake(0.3, 0.3); v.fx.many('spark', 16, [c.x, c.y, c.z], { v: [0, 4, 0], kick: 1.5, g: 7, life: 1, size: 0.05, color: '#ff8a3c' }); v.fx.many('soot', 8, [c.x, c.y, c.z], { v: [0, 2, 0], kick: 0.6, life: 1.6, size: 0.5 }); };
          await h.play('hiss');
        }, 3.2),
        月: act(async () => { void ctx.mood.to({ night: 0.5, light: '#9aa2c4', shade: '#5a628f', skyLow: '#8f9bc4', skyHigh: '#4a568f' }, 1.0); const c = v.breath.at; audio.sfx('bell', { gain: 0.5 }); v.fx.one('dot', [c.x - 2.1, c.y + 2.2, c.z - 1], { size: 0.62, life: 3.9, color: '#fbf0c4' }); h.lookAt([c.x - 2.1, c.y + 2.2, c.z + 3]); await h.play('moon'); audio.sfx('breathe', { pitch: -9 }); h.lookAt(null); this.day(1.2); }),
        木: act(async () => { const c = v.breath.at; audio.sfx('pof'); v.fx.many('leaf', 26, [c.x, c.y + 0.5, c.z], { v: [0, 0.7, 0], kick: 0.6, g: 0.7, life: 1.7, size: 0.16, spread: 0.55, colors: ['#cf4c28', '#e67c35', '#f3b552'] }); await h.play('wear'); audio.sfx('light'); for (let i = 0; i < 9; i++) v.fx.many('flame', 3, [c.x, c.y + 0.1, c.z], { v: [0, 1.4, 0], kick: 0.4, life: 0.7, size: 0.4, spread: 0.4, delay: i * 0.1 }); v.fx.many('soot', 9, [c.x, c.y + 0.8, c.z], { v: [0, 1.6, 0], kick: 0.5, life: 1.8, size: 0.5, delay: 0.7 }); await ctx.wait(1.0); audio.sfx('whistle'); void h.play('sky'); }, 3.8),
      },
    });
  }
  /** Signs side by side in the air, as they stand in the word. They write themselves and fade. */
  private async banner(text: string, at: V3, size: number): Promise<void> {
    const { ctx } = this, w = this.words3, C = [...text], q = ctx.cam.cam.quaternion.setFromRotationMatrix(ctx.cam.cam.matrixWorld), rot = [q.x, q.y, q.z, q.w] as const;
    C.forEach((c, i) => { const p: V3 = [at[0] + (i - (C.length - 1) / 2) * size * 1.06 * ctx.cam.right.x, at[1], at[2] + (i - (C.length - 1) / 2) * size * 1.06 * ctx.cam.right.z]; if (w.count <= i) w.add(c, { position: p, size, rotation: rot, progress: 0.001 }); else { w.setChar(i, c); w.place(i, p, rot, size); w.setProgress(i, 0.001); } w.setOpacity(i, 1); });
    await ctx.tween(1.15, (k) => { C.forEach((_, i) => w.setProgress(i, Math.max(0.001, Math.min(1, k * 1.7 - i * 0.35)))); }, ease.linear);
    void ctx.wait(1.9).then(() => ctx.tween(0.7, (k) => { C.forEach((_, i) => w.setOpacity(i, 1 - k)); }));
  }
  private day(seconds: number): void { void this.ctx.mood.to(this.ctx.def.mood ?? MOODS.goldenHour, seconds); }

  /** It yawns, and the crater is the mouth. The word writes itself into the yawn; then it settles like a hen, and she can go on already. */
  private async calms(): Promise<void> {
    const { ctx, g, v } = this, h = v.hill, at: V3 = [AT.hill[0], 7.4, AT.hill[2] + 0.6];
    await this.scene(async () => {
      void ctx.cam.play('hill', 0.6); audio.hush(0.3, 1.2); audio.sfx('breathe', { pitch: -14 }); const mouth = h.play('yawn', { speed: 1.15 }); await ctx.wait(1.3);
      audio.cue('word'); void v.spill('calm'); await Promise.all([mouth, this.banner('休火山', at, 1.45)]); g.confirm('休火山', 'hill', { at: [at[0], at[1] - 1.9, at[2]] });
    }, { home: 0 });
    h.settle('sleep'); void v.spill('calm', 0.01); g.confirm('休火山', 'hill', { quiet: true }); audio.hush(1, 1.5); this.goals(); this.score(); this.look(5); void this.home(1.8); void this.nestles();
    if (is.t1 && is.t2 && is.t3) void this.forest();
  }
  private async nestles(): Promise<void> {
    const { ctx, v } = this, h = v.hill, c = v.breath.at; audio.sfx('scrape', { gain: 0.4, pitch: -6 }); await h.play('nestle'); if (is.mori) return;
    h.settle('sleep'); v.fx.many('steam', 7, [c.x, c.y, c.z], { v: [0, 0.8, 0], kick: 0.3, life: 2, size: 0.42 }); audio.sfx('snore', { pitch: 7, gain: 0.5 });
  }

  // ───────────────────────────────────────────────────────────── one, two, three

  private ringTree(i: I): void {
    const { g, ctx, v } = this, P = PLACE[i];
    const many = (n: number) => async () => { await this.plant(i, n); };
    g.ring({
      id: TREES[i], at: [P[0], P[1] + 0.95, P[2] + 0.1], foot: { at: [P[0], P[1] + 0.12, P[2] + 0.2], r: 0.95 }, drawn: false, r: 0.46, stand: [AT.lift[0], AT.lift[2] + 0.05], thing: 'empty ring of stones', clue: { at: v.place.hayashi.faces.front.at, name: 'stone with the small trees' },
      when: () => is.rest && !is[DONE[i]] && !is.mori && !this.show && !this.word1(), wants: () => (ctx.named('休火山') ? ['木'] : null),
      about: { verb: 'plant', needs: '木', kanji: '木 + 木 is 林, and a third one makes 森', funny: 'tree, burnt match, ash' },
      signs: { 木: many(1), 林: many(2), 森: many(3) },
      other: async (s) => { if (s === '火' || s === '水' || s === '休') { v.fx.many(s === '火' ? 'flame' : s === '水' ? 'drop' : 'leaf', 14, [P[0], P[1] + 0.3, P[2]], { v: [0, s === '水' ? 3 : 1, 0], kick: 0.6, g: s === '水' ? 8 : 0, life: 0.9, size: s === '水' ? 0.08 : 0.24, over: 0.6, color: '#5c97c4' }); audio.sfx(s === '火' ? 'light' : s === '水' ? 'splash' : 'leaves'); if (s === '火' && !ctx.named('休火山')) { void v.hill.play('sky'); } await ctx.wait(1.2); return true; } return false; },
    });
  }

  // ── beside the word
  /** Over the first tree that stays stands its word, and beside the word there is room. She writes on, and the wood does the same: 木, 木木, 森. The other two rings are only moss from then on. */
  private readonly free3 = new Vector3(0, -60, 0); private over!: ReturnType<typeof ink.signs>;
  private standing(): I[] { return ([0, 1, 2] as I[]).filter((k) => is[DONE[k]]); }
  private word1(): boolean { return this.ctx.named('休火山') && !is.mori && this.standing().length > 0; }
  private crown(): void {
    const { g, ctx, v } = this; this.over = ink.signs(ctx, 1); this.over.add('木', { position: [0, -60, 0], size: 2, style: 'ink', wet: 0.3, opacity: 0 });
    const grow = (n: number) => async (): Promise<void> => { const up = this.standing(), c = this.chosen; this.chosen = null; const next = c !== null && !up.includes(c) ? c : up.length === 1 ? (up[0] === 0 ? 1 : 0) : ([0, 1, 2] as I[]).find((k) => !up.includes(k)); if (next !== undefined) await this.plant(next as I, n); };
    g.ring({
      id: 'crown', at: { pos: this.free3 }, r: 0.95, stand: [AT.lift[0], AT.lift[2] + 0.05], thing: 'empty place over the trees', clue: { at: v.place.hayashi.faces.front.at, name: 'stone with the small trees' },
      when: () => this.word1() && !this.show, wants: () => ['木'], about: { verb: 'write on a word', needs: '木 beside 木, and one more on top', kanji: '木 + 木 is 林, and a third one makes 森', funny: '人 beside the tree is 休: the fox lies down there' },
      signs: { 木: grow(1), 林: grow(2), 森: grow(3) },
      other: async (s) => {
        if (s === '人' && this.standing().length === 1) { // that is the word of this place, too
          const P = PLACE[this.standing()[0]]; this.show++; try { this.over.setChar(0, '休'); audio.sfx('leaves', { gain: 0.5 }); g.fox.show([P[0] + 0.9, P[1], P[2] + 1.2], -0.6); g.fox.settle('sleep'); audio.sfx('snore', { gain: 0.35, pitch: 9 }); await ctx.wait(3.4); this.over.setChar(0, '木'); g.fox.follow(); } finally { this.show--; } return true;
        }
        if (game.gag && g.knows(s)) await game.gag(s, { at: v3(this.free3), size: 1.2, ctx }); else audio.sfx('leaf'); return true;
      },
    });
  }
  /** 二 and 三 stand on the other two rings, and whoever brings the second tree to ring two has read them. It grows there as well, and the word over the trees writes on by itself. (Petra dropped it there and got a joke for an answer: "the ring said it wanted one too, and refused".) */
  private chosen: I | null = null;
  private moss(i: I): void {
    const { g } = this, P = PLACE[i], tree = (item: string): boolean => { const s = game.bag.glyph(item); const crown = g.rings.find((r) => r.def.id === 'crown'); if (s !== '木' || !crown) return false; game.hold(null); this.chosen = i; void g.bring(crown.slots[0], item); return true; }; // (by way of the ring over the trees: what lies there is saved, also when she closes the game while it grows)
    this.ctx.interact({ id: `moss${i + 1}`, at: [P[0], P[1] + 0.12, P[2] + 0.2], r: 0.9, remote: true, quiet: true, priority: 0.1, when: () => is.rest && !is[DONE[i]] && !this.show && this.word1(), given: tree, use: () => { const held = game.held(), crown = g.rings.find((r) => r.def.id === 'crown'); if (held && tree(held)) return; if (crown && !held) void g.choose(crown.slots[0]); } });
  }
  /** Word and ring go where they belong: over the only tree, or between two of them. */
  private crowned(): void {
    const up = this.standing(), on = this.word1() && up.length < 3, F = this.free3; if (!on) { this.over.setOpacity(0, 0); F.set(0, -60, 0); return; }
    const A = PLACE[up[0]], B = PLACE[up[1] ?? up[0]], side = up.length === 2 ? 0 : up[0] === 0 ? 1 : -1, x = (A[0] + B[0]) / 2 - side * 0.35, y = Math.max(A[1], B[1]) + 7.0, z = (A[2] + B[2]) / 2 + 0.5, k = up.length === 2 ? 2.7 : 2.2;
    F.set(side ? x + side * 2.3 : x, side ? y : y + 2.5, z); this.over.setChar(0, up.length === 2 ? '林' : '木'); const p = CROWN; p[0] = x; p[1] = y; p[2] = z; p[3] = k; p[4] = p[5] = p[6] = 0; p[7] = 1; this.over.put(0, p); void this.ctx.tween(0.6, (q) => { this.over.setOpacity(0, q); });
  }

  private async plant(i: I, count: number): Promise<void> {
    const { ctx, g, v } = this;
    for (const r of g.rings) if (r.def.id === TREES[i] || r.def.id === 'crown') r.clear();
    await this.free();
    if (!ctx.named('休火山')) { await this.burns(i); return; }
    // The hill is asleep: it stays.
    const spots = [i, ...([0, 1, 2] as I[]).filter((k) => k !== i)].filter((k) => !is[DONE[k]]).slice(0, count);
    this.show++; void ctx.cam.play('main', 0.9);
    try {
      const last = DONE.filter((t) => !is[t]).length <= spots.length;
      await Promise.all(spots.map(async (k, n) => { await ctx.wait(n * 0.35); await this.grows(k, 1.5); void v.spill(WORDS[k]); this.fact(DONE[k]); }));
      for (const r of g.rings) if (r.def.id === 'r1' || r.def.id === 'r2' || r.def.id === 'r3') if (is[DONE[TREES.indexOf(r.def.id)]]) r.solved();
      this.score();
      if (!last) { const up = [0, 1, 2].filter((k) => is[DONE[k]]); if (up.length === 2 && !is.hayashi) { this.over.setOpacity(0, 0); /* it slides together with the new one */ await this.pair(up[0] as I, up[1] as I); } }
      if (last) { if (!is.hayashi) { g.confirm('林', 'trees', { quiet: true }); g.take('林'); this.fact('hayashi'); } await this.forest(); }
    } finally { this.show--; this.crowned(); if (!is.mori) { this.look(3); void this.home(1.6); } }
  }
  private async grows(i: I, seconds: number): Promise<void> {
    const { ctx, v } = this, P = PLACE[i];
    audio.sfx('grow', { pitch: i * 2, pan: i === 0 ? -0.4 : i === 1 ? 0.4 : 0 }); audio.sfx('leaves', { delay: 0.6, gain: 0.6 }); ctx.cam.shake(0.14, 0.5);
    v.fx.many('ash', 6, [P[0], P[1] + 0.1, P[2] + 0.4], { v: [0, 0.4, 0.2], kick: 0.9, size: 0.2, life: 0.8, color: '#cbbf9f', spread: 0.5 });
    v.fx.many('leaf', 14, [P[0], P[1] + 4.2, P[2]], { v: [0, 0.4, 0.3], kick: 1.4, g: 0.9, life: 3, size: 0.10, delay: 0.7, over: 0.7, colors: ['#cf4c28', '#e67c35', '#f3b552'] });
    await v.trees[i].grow(seconds);
  }
  /** Tree, burnt match, ash. The hill whistles and studies the sky. */
  private async burns(i: I): Promise<void> {
    const { ctx, g, v } = this, h = v.hill, P = PLACE[i], n = g.num('burnt'), t = v.trees[i], c = v.breath.at, top: V3 = [P[0], P[1] + 4.0, P[2]], flood = ctx.named('火山');
    this.show++; void ctx.cam.play(i === 2 ? 'main' : 'hill', 0.8); g.mark('burnt', n + 1);
    try {
      if (n >= 2) { // It has heard about this place.
        audio.sfx('grow', { pitch: 5, gain: 0.5 }); await ctx.tween(0.7, (k) => { t.k = 0.27 * k; }); h.lookAt(top); void h.play('peek'); await ctx.wait(1.4); audio.sfx('sink'); await ctx.tween(0.35, (k) => { t.k = 0.27 * (1 - k); }, ease.in); t.set(0); audio.sfx('pof', { gain: 0.5 }); await ctx.wait(0.7); return;
      }
      await this.grows(i, n ? 1.0 : 1.3); h.lookAt(top); h.settle('watch'); await ctx.wait(n ? 0.35 : 0.8);
      let hit!: () => void; const flown = new Promise<void>((r) => { hit = r; });
      h.onSpit = () => {
        h.onSpit = null; audio.sfx('pon', { pitch: -3 }); const T = 0.62, g0 = 9;
        v.fx.one('spark', [c.x, c.y, c.z], { v: [(top[0] - c.x) / T, (top[1] - c.y) / T + 0.5 * g0 * T, (top[2] - c.z) / T], g: g0, life: T + 0.05, size: 0.13, color: '#ffa53f' }); v.fx.many('soot', 3, [c.x, c.y, c.z], { v: [0, 1.2, 0], life: 1.1, size: 0.34 }); ctx.after(T, () => hit());
      };
      void h.play('spit'); await Promise.race([flown, ctx.wait(3)]); ctx.after(0.75, () => { g.keep('burnt', 'burnt', { at: [P[0], P[1] + 2.6, P[2]], r: 4 }); });
      audio.sfx('light'); audio.loop('fire', 0.6); const H = t.h, ends = [[0, 0.97], [-0.40, 0.69], [0.42, 0.73], [-0.22, 0.45], [0.22, 0.45], [0, 0.68]] as const;
      for (let k = 0; k < 9; k++) for (const [x, y] of ends) v.fx.many('flame', 1, [P[0] + x * H, P[1] + y * H, P[2] + 0.35], { v: [0, 0.9, 0], kick: 0.25, spread: 0.42, life: 0.62, size: 0.62, delay: k * 0.11 + 0.10 * Math.abs(x) }); v.fx.many('soot', 12, [P[0], P[1] + 4.6, P[2]], { v: [0, 1.6, 0], kick: 0.5, life: 1.9, size: 0.62, spread: 0.9, over: 0.9, delay: 0.3 });
      await t.char(0.9); audio.loop('fire', 0); h.lookAt(null); h.settle(flood ? 'proud' : 'stand'); await ctx.wait(0.45);
      audio.sfx('crack'); await t.crumble(0.4); audio.sfx('pof'); v.fx.many('ash', 16, [P[0], P[1] + 0.3, P[2]], { v: [0, 0.5, 0.2], kick: 1.0, size: 0.34, life: 1.4, color: '#77716f', spread: 0.6 });
      audio.sfx('whistle', { delay: 0.3 }); void h.play('sky'); // (it has nothing to do with this)
    } finally { h.settle(ctx.named('火山') ? 'proud' : 'stand'); h.lookAt(null); this.show--; void this.home(1.2); }
  }
  /** Two trees lean towards each other. 木 and 木. Moss runs from one to the other. */
  private async pair(a: I, b: I): Promise<void> {
    const { ctx, g, v } = this, [l, r] = PLACE[a][0] < PLACE[b][0] ? [a, b] : [b, a], L = PLACE[l], R = PLACE[r], mid: V3 = [(L[0] + R[0]) / 2, Math.max(L[1], R[1]) + 6.9, (L[2] + R[2]) / 2];
    await ctx.wait(0.3); audio.sfx('creak');
    void ctx.tween(1.6, (k) => { const s = Math.sin(k * Math.PI) * 0.16; v.trees[l].lean(s); v.trees[r].lean(-s); }, ease.linear);
    const size = 3.4, dx = Math.min(1.0, (R[0] - L[0]) / 2 / size);
    const sign = await ink.fuse(ctx, { parts: ['木', '木'], result: '林', speed: 0.8, place: { position: mid, size }, seats: [{ x: 0.5 - dx, y: 0.62, size: 0.62 }, { x: 0.5 + dx, y: 0.62, size: 0.62 }], contact: () => audio.cue('word') });
    g.confirm('林', 'trees', { at: [mid[0], mid[1] - size / 2 - 1.6, mid[2]] }); g.take('林', mid); this.fact('hayashi');
    const M: V3 = [mid[0], Y.terrace, mid[2] + 0.5]; void ctx.name('林', M, { reach: 12, seconds: 2.4 }); audio.sfx('bubble', { delay: 0.3 }); void ctx.tween(2.4, (k) => { v.moss.r = 0.3 + 12 * k; }); for (let k = 0; k < 9; k++) ctx.after(0.5 + k * 0.16, () => audio.sfx('pop', { pitch: k * 1.5, gain: 0.35 }));
    ctx.after(1.5, () => sign.remove()); ctx.after(2.4, () => { v.moss.r = 99; }); await ctx.wait(0.5);
  }

  // ───────────────────────────────────────────────────────────── 森

  /** The great moment. Seconds as in docs/acts/act1.md §4, "Wow". */
  private async forest(): Promise<void> {
    const { ctx, g, v } = this, p = this.her, h = v.hill, W = v.w, r = ctx.reveal;
    if (is.mori) return;
    this.show++;
    if (len2(p.pos.x - AT.lift[0], p.pos.z - AT.lift[2]) > 0.5) await Promise.race([p.walkTo([AT.lift[0], AT.lift[2]], { near: 0.1 }), ctx.wait(4)]);
    const done = () => {
      v.wood.show(true); v.wood.wave = v.wood.waveFront = 400; v.lift.y = Y.top; for (let c = 0; c <= 8; c++) r.set(c, 1); v.dry(); this.up = true; this.fact('mori'); this.fact('below', false); store.set(`named.${ctx.id}.森`); for (const w of ['一', '二', '三', '林']) store.set(`named.${ctx.id}.${w}`);
      h.place([...NEST], 0.35); v.breath.size = 0.75; v.shafts.warm = 1; this.floors();
    };
    await ctx.cutscene(async () => {
      const t0 = ctx.time, at = (t: number) => ctx.until(() => ctx.time - t0 >= t);
      const L = AT.lift; p.stop(); if (len2(p.pos.x - L[0], p.pos.z - L[2]) > 0.75 || p.pos.y < 1.4) p.place([L[0], Y.terrace + 0.12, L[2]], 0); else void p.turnTo(0);
      g.fox.show([L[0] + 0.55, Y.terrace + 0.12, L[2] + 0.35], 0); g.fox.settle('stand');
      audio.cue('forest'); audio.hush(0, 0.2); void ctx.mood.to({ wind: 0 }, 0.3); void ctx.cam.play('main', 0.5);
      void r.drain(0, [L[0], Y.terrace, L[2]], { seconds: 1.0, reach: 50 }); // even the light goes: back to ink
      void h.play('peek'); void p.play('look');
      // 0.5 three 木 rise out of three crowns and slide together, two below, one above
      await at(0.45);
      const C: V3 = [0.1, 9.6, -5.2], size = 6.4, seat = (P: V3, y: number) => { const q = { x: 0, y: 0 }, o = { x: 0, y: 0 }, e = { x: 0, y: 0 }; ctx.cam.project(P[0], y, P[2], q); ctx.cam.project(C[0], C[1], C[2], o); ctx.cam.project(C[0], C[1] + size, C[2], e); const s = Math.max(1, o.y - e.y); return { x: 0.5 + (q.x - o.x) / s, y: 0.5 + (q.y - o.y) / s, size: 0.46 }; };
      const sign = ink.fuse(ctx, { parts: ['木', '木', '木'], result: '森', speed: 0.70, place: { position: C, size }, seats: [seat(AT.r3, Y.ledge + 4.6), seat(AT.r1, Y.terrace + 4.4), seat(AT.r2, Y.terrace + 4.4)] });
      // 1.2 a stamp the size of the clearing
      await at(1.2); audio.sfx('stamp'); ctx.cam.shake(1.0, 0.7); this.fact('t1'); this.fact('t2'); this.fact('t3');
      v.fx.many('dot', 26, [C[0], C[1] - 1.2, C[2] + 1], { v: [0, 0, 1.2], kick: 5, g: 5, life: 0.8, size: 0.14, spread: 2, color: '#17151a' });
      const flood = [0, W.rest, W.hill, W.calm, W.one, W.two, W.three, W.grove, W.wood];
      const from = flood.map((c) => [r.a[c * 4 + 3], c] as const);
      const wave = ctx.tween(3.4, (k) => { const m = 3 + k * 80 + 300 * k ** 4; for (const [r0, c] of from) { const i = c * 4; if (c === 0 || c === W.wood || r0 < 60) { r.a[i] = L[0]; r.a[i + 1] = Y.terrace; r.a[i + 2] = L[2]; r.a[i + 3] = Math.max(m + 4, 0.01); r.b[c * 2] = 1; } } }, ease.linear);
      // 1.3 the wood
      await at(1.3); v.wood.show(true); v.wood.front = false; v.wood.wave = 0; v.wood.waveFront = 0; v.shafts.warm = 1; audio.sfx('leaves', { gain: 0.8 }); audio.loop('birds', 0.25);
      const rise = ctx.tween(3.1, (k) => { v.wood.wave = 2 + 20 * 3.1 * k + 60 * k * k * k; }, ease.linear);
      void sign.then((s) => { ctx.after(0.05, () => s.remove()); });
      // 1.5 the stone under her feet goes up with it
      await at(1.5); this.up = true; const y0 = v.lift.y, hx = h.pos.x, hy = h.pos.y, hz = h.pos.z; void ctx.cam.play('ride', 0.75); audio.sfx('rise', { pitch: -7 }); g.fox.settle('stand');
      void p.play('surprise'); void ctx.after(1.35, () => { void ctx.cam.play('canopy', 1.45, ease.soft); });
      void ctx.after(1.75, () => { v.wood.front = true; audio.sfx('leaves', { pitch: -3 }); void ctx.tween(1.25, (k) => { v.wood.waveFront = 3 + 46 * k; }, ease.linear).then(() => { v.wood.waveFront = 400; }); }); // and now towards us
      const fox = g.fox.body;
      await ctx.tween(2.35, (k) => {
        const e = back(k, 0.9), y = y0 + (Y.top - y0) * e; v.lift.y = y; p.pos.y = y + 0.12; fox.pos.y = y + 0.12;
        const q = Math.min(1, k * 1.15), s = q * q * (3 - 2 * q); h.pos.set(hx + (NEST[0] - hx) * s, hy + (NEST[1] - hy) * back(q, 1.2), hz + (NEST[2] - hz) * s); h.yaw = 0.35 * s; v.breath.size = 1 - 0.25 * s;
      }, ease.linear);
      // 4.2 red to the horizon
      await at(4.1); audio.hush(1, 0.8); this.evening(1.6); void ctx.mood.to({ wind: 0.45 }, 1); void wave; void rise;
      v.birds.fly([-26, 14.5, -34], [1, 0.08, 0.18], 8, 16); audio.sfx('wings', { gain: 0.5 }); void p.play('delight');
      g.confirm('森', 'trees', { at: [AT.lift[0] + 1.6, Y.top + 4.6, AT.lift[2] - 2] }); g.take('森', [AT.lift[0], Y.top + 1.4, AT.lift[2]]);
      done(); await ctx.wait(1.5);
    }, { skip: true });
    done(); this.evening(0.01); v.wood.front = true; audio.hush(1, 0.3); g.confirm('森', 'trees', { quiet: true }); g.take('森');
    if (p.pos.y < Y.top - 0.5) p.place([AT.lift[0], Y.top, AT.lift[2]], 0); else p.pos.y = Y.top;
    this.show--; this.wide = 0; this.goals(); this.score(); g.fox.follow(); void this.home(1.6);
  }
  /** The sky opens. */
  private evening(seconds: number): void {
    void this.ctx.mood.to({ ...(this.up ? { fogNear: 26, fogFar: 170, mist: 0.75, mistTop: 5.6, disc: 1, discX: 1.04, discY: 0.625, discR: 0.078, horizon: 0.52, leaves: 0.22 } : { fogNear: 8, fogFar: 46, mist: 0.6, mistTop: -0.4, disc: 0, horizon: 0.3, leaves: 0.45 }) }, seconds);
  }

  /** The stone goes down again, and up again: the wood from inside. */
  private async ride(): Promise<void> {
    const { ctx, v, g } = this, p = ctx.player, down = this.up, L = AT.lift, to = down ? Y.terrace : Y.top;
    if (this.show) return;
    this.show++;
    try {
      await p.walkTo([L[0], down ? Y.top : Y.terrace, L[2]], { near: 0.12 }); await p.turnTo(0);
      const unlock = ctx.app.input.lock('ride'), y0 = v.lift.y, fox = g.fox.body; g.fox.show([L[0] + 0.55, y0 + 0.12, L[2] + 0.35], 0); g.fox.settle('stand');
      audio.sfx('rise', { pitch: down ? -9 : -5 }); this.up = !down; this.fact('below', down); v.wood.front = false; void ctx.cam.play(down ? 'deep' : 'ride', 1.6); this.evening(1.6);
      await ctx.tween(2.0, (k) => { const y = y0 + (to - y0) * ease.inOut(k); v.lift.y = y; p.pos.y = y + 0.12; fox.pos.y = y + 0.12; }, ease.linear);
      audio.sfx('giantstep', { gain: 0.4 }); this.floors(); p.place([L[0], to, L[2]], 0); v.wood.front = this.up; unlock(); g.fox.follow();
    } finally { this.show--; void this.home(1.3); }
  }

  /** After the great moment there is nothing left to solve, but there is a way to find. */
  private onward(): void {
    const { ctx, g } = this, to = (): { at: V3; thing: string; go: V3 } => (!this.up ? { at: [AT.lift[0], Y.terrace + 0.3, AT.lift[2]], thing: 'flat stone that went up with you', go: [AT.lift[0], Y.terrace, AT.lift[2]] } : !is.echo ? { at: [AT.echo[0], Y.top + 1.2, AT.echo[2]], thing: 'old milestone on the cliff', go: [AT.echo[0], Y.top, AT.echo[2] + 1.6] } : { at: [AT.exit[0], Y.top + 0.6, AT.exit[2]], thing: 'path behind the milestone', go: [AT.exit[0], Y.top, AT.exit[2]] });
    g.hint({ id: 'onward', open: () => is.mori && !this.show, look: () => { const t = to(); return { at: t.at, thing: t.thing }; }, show: async () => { if (!this.up) { await this.ride(); return; } await ctx.player.walkTo(to().go); } });
  }

  // ───────────────────────────────────────────────────────────── smaller things

  /** She sits down and breathes out. */
  private bench(): void {
    const { ctx, g, v } = this, b = v.place.bench, L = b.at.sitL, f = b.faces.back.normal, yaw = Math.atan2(f[0], f[2]);
    let sitting = false;
    ctx.interact({ id: 'bench', at: [L[0], 0.7, L[2]], r: 0.85, stand: [L[0] + f[0] * 0.75, L[2] + f[2] * 0.75], when: () => !sitting && !this.up, use: async () => {
      const p = this.her; sitting = true; await p.turnTo(yaw); for (const n of b.nav) n.on = false; audio.sfx('step', { on: 'stone' });
      const x0 = p.pos.x, z0 = p.pos.z; p.settle('sit'); p.hop(0.22); await ctx.tween(0.34, (k) => { p.pos.x = x0 + (L[0] - x0) * k; p.pos.z = z0 + (L[2] - z0) * k; p.pos.y = L[1] * k; }, ease.linear);
      audio.sfx('breathe'); v.fx.many('steam', 4, [L[0] + f[0] * 0.25, L[1] + 0.72, L[2] + f[2] * 0.25], { v: [f[0] * 0.5, 0.18, f[2] * 0.5], life: 1.3, size: 0.13, over: 0.5, color: '#fbf7ed' });
      void g.fox.sleep([L[0] + f[0] * 0.62 + 0.18, 0, L[2] + f[2] * 0.62]); g.once('bench', () => undefined);
      // as long as she likes: the next step gets her up
      const sx = p.pos.x, sz = p.pos.z; void ctx.until(() => len2(p.pos.x - sx, p.pos.z - sz) > 0.35 || p.walking).then(() => { g.fox.follow(); return ctx.until(() => len2(p.pos.x - sx, p.pos.z - sz) > 2.3 || p.pos.y > 2); }).then(() => { sitting = false; for (const n of b.nav) n.on = true; });
    } });
  }
  /** 本: the tree, and a line at its foot. */
  private secret(): void {
    const { ctx, g, v } = this, s = v.place.secret, T = AT.ringG;
    g.look({
      id: 'root', at: [AT.secret[0], s.at.stand[1] - 0.12, AT.secret[2]], drawn: false, mossy: true, when: () => is.rest && !this.show && !(is.mori && this.up), seconds: 1.4,
      shot: { eye: [AT.secret[0] + 0.25, 1.22, AT.secret[2] + 0.18], look: [T[0], 2.3, T[2]], fov: 52 },
      enter: () => { ctx.after(0.7, () => { g.confirm('本', 'root', { at: [T[0], 4.9, T[2]] }); g.once('hon', () => { audio.cue('secret'); g.take('本', [T[0], 2.6, T[2]]); }); ctx.after(1.0, () => { g.keep('hon'); }); }); },
    });
  }
  private milestone(f: Face): void {
    const { ctx, g } = this, text = LETTER.find((l) => l.echo?.act === 1)!, whole = text.tokens.map((t) => t.text).join(''), cut = whole.indexOf('、') + 1;
    // Two columns, the right one first. Commas and full stops of upright writing sit in the upper right corner of their square: they get a place of their own.
    const cols = [whole.slice(0, cut), whole.slice(cut)].map((t) => ({ t: t.slice(0, -1), end: t.slice(-1) })), n = Math.max(...cols.map((c) => c.t.length)), size = Math.min(f.w * 0.44, (f.h * 0.95) / (n + 0.4)), yaw = Math.atan2(f.normal[0], f.normal[2]), lean = Math.asin(f.normal[1]);
    const at = (x: number, y: number): V3 => [f.at[0] + Math.cos(yaw) * x + f.normal[0] * 0.02, f.at[1] + y, f.at[2] - Math.sin(yaw) * x + f.normal[2] * 0.02], top = ((n + 0.4) * size) / 2, look = { size, yaw, lean, style: 'carved' as const, color: '#d8cfb8' };
    cols.forEach((c, i) => {
      const x = (0.5 - i) * size * 1.12;
      g.sign({ ...look, id: `echo${i}`, text: c.t, where: 'milestone', at: at(x, top - (c.t.length * size) / 2), vertical: true, notice: 3.2 });
      g.sign({ ...look, id: `echo${i}.`, text: c.end, at: at(x + size * 0.60, top - (c.t.length + 0.5 - 0.60) * size), touch: false, notice: 0 });
    });
    const read = async () => {
      const p = ctx.player, seat: V2 = [AT.echo[0] + 1.12, AT.echo[2] + 0.75]; this.show++; this.reading = true; void ctx.cam.play('echo', 1.5); let came = false; void p.walkTo([seat[0], seat[1]], { face: [AT.echo[0], Y.top + 1.3, AT.echo[2]] }).then(() => { came = true; }); void g.fox.sit([AT.echo[0] - 0.95, Y.top, AT.echo[2] + 0.75], { pose: 'proud', look: [AT.echo[0], Y.top + 1.4, AT.echo[2]] });
      // The close picture lasts as long as she stands here. Whoever goes on at once takes it along: nobody walks out of the picture.
      const off = () => came && len2(p.pos.x - seat[0], p.pos.z - seat[1]) > 0.9;
      if (!is.echo) { this.fact('echo'); for (let t = 0; t < 1.9 && !off(); t += 0.1) await ctx.wait(0.1); if (!off()) void g.tell('s13.echo'); }
      await ctx.wait(0.3); await ctx.until(off); this.show--; this.reading = false; g.fox.follow(); void this.home(1.2);
    };
    let open = false; const once = () => { if (open || !this.up || !is.mori) return; open = true; void read().then(() => { ctx.after(2, () => { open = false; }); }); };
    ctx.interact({ id: 'echo', at: [AT.echo[0], Y.top + 0.6, AT.echo[2]], r: 0.8, stand: [AT.echo[0] + 1.12, AT.echo[2] + 0.75], when: () => this.up && !open, use: once });
    ctx.zone([[6.4, -15.7], [8.9, -15.7], [8.9, -13.9], [6.4, -13.9]], { enter: () => { if (!is.echo) once(); } });
  }
  /** Everything that answers when she touches it. */
  private touches(): void {
    const { ctx, g, v } = this, b = v.guard, h = v.hill;
    ctx.interact({ id: 'guard', at: { pos: b.pos }, lift: 1.5, r: 1.05, near: 2.0, priority: -0.2, when: () => !this.show && !this.up, use: async () => {
      if (is.rest) { audio.sfx('snore', { pitch: -5, gain: 0.4 }); await b.play('mumble'); return; }
      if (this.acting || !is.woke) return;
      const mine = this.stageIsMine(); b.lookAt(ctx.player); await b.play('point'); if (!mine()) return; void this.voice().say('人'); await b.play('no'); this.done(mine);
    } });
    // the way she came: she knocks on the dark, and it knocks back
    ctx.interact({ id: 'tunnel', at: [AT.tunnel[0], 1.1, AT.tunnel[2] + 0.2], r: 1.0, stand: [-9.0, 3.2], priority: -0.4, when: () => !this.show && !this.up, use: async () => {
      await this.her.play('knock'); audio.sfx('knock'); for (let i = 1; i < 5; i++) audio.sfx('knock', { gain: 0.42 / i, pitch: -2 * i, delay: 0.28 + i * 0.34, pan: -0.5 }); void g.fox.do('tilt'); await ctx.wait(1.5); await this.her.play('peek');
    } });
    // the oldest tree of the grove wears a rope: one bows
    ctx.interact({ id: 'cedar', at: [AT.cedar[0], AT.cedar[1] + 1.8, AT.cedar[2]], r: 1.5, stand: [9.5, -3.4], priority: -0.4, when: () => !this.show && is.rest && !this.up, use: async () => {
      await this.her.play('bow'); audio.sfx('leaves', { gain: 0.6 }); v.fx.many('leaf', 12, [AT.cedar[0] - 0.6, 8.2, AT.cedar[2] + 1.2], { v: [-0.3, -0.2, 0.3], kick: 0.9, g: 0.7, life: 4.2, size: 0.11, spread: 1.4, colors: ['#7d9a5a', '#a5b36a', '#e0a94a'] }); await ctx.wait(1.4);
    } });
    let pokes = 0;
    ctx.interact({ id: 'hill', at: { pos: h.pos }, lift: 1.6, r: 1.25, near: 3.4, priority: -0.3, when: () => !this.show && is.rest && !this.up, use: async () => {
      if (ctx.named('休火山')) { audio.sfx('snore', { pitch: 7, gain: 0.35 }); await h.play('dream'); return; }
      const say = pokes++ % 3; audio.sfx(say === 2 ? 'whistle' : 'honk', { pitch: -9, gain: 0.35 }); h.lookAt(ctx.player); await h.play(say === 0 ? 'huff' : say === 1 ? 'peek' : 'sky'); h.lookAt(null);
    } });
    ctx.interact({ id: 'lift', at: { position: v.lift.at }, lift: 0.1, r: 0.8, stand: undefined, priority: -0.1, when: () => this.stepped && is.mori && !this.show, use: () => this.ride() });
  }
}
/** Overshoots by `s`, then settles. */
const back = (k: number, s: number): number => { const t = k - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
const p3 = (f: Face): V3 => [f.at[0], f.at[1], f.at[2]];
