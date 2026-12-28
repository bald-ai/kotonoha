/**
 * II-F: what happens (docs/acts/act2.md §6). Every state is a save point.
 *
 *   0  three frogs and one match: "hi! hi! hi!". Two square holes in the tube, 花 beside 火
 *   1  three round ones: は な ひ. It coughs. Two drops of river, and ひ is び
 *   2  か え る line up in the right order, and then it is loud: the whole table of sounds in the sky
 *      there is powder left, and no words: any leaf she gives them is written in the sky (a2f.own.ts), for as long as she likes
 *   3  smoke, the moon, two old neighbours, a very long pause
 *   4  one last spark does not go out. It is snow
 */
import { Quaternion, Vector3, Vector4 } from 'three';
import { audio } from '../audio/index.ts';
import { Frog, Gama, Hen, Kachi, Nagi, type Courier } from '../chars';
import { damp, ease } from '../core/ease';
import type { Light } from '../core/fx';
import { MOODS } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import { store } from '../core/store';
import { stage, type Stage } from '../game';
import { game } from '../game/game';
import type { Target } from '../game/stage';
import type { Voice } from '../game/speech';
import type { InkGlyphs } from '../ink';
import { ink } from '../ink/app';
import type { V3 } from '../kit/geo';
import { afloat } from '../kit/nature';
import { settings } from '../ui/settings';
import { BOARD, dome, Turtle } from './a2s1.turtle';
import { Lagoon } from './a2s1.water';
import { Glows } from './a2s3.crowd';
import { Sky } from './a2s4.sky';
import { easy } from './a2s4.things';
import { evening, HUES, Show, type Hue } from './a2f.fire';
import { Own } from './a2f.own';
import { AT, BANK, BOATS, DECK, SHOTS, SKY, TABLE, WALK } from './a2f.plan';
import { bankY, buildBank, CRATE, crateFace, Everybody, KX, lanternFace, PICNIC, Sounds, Tube } from './a2f.things';

export const NIGHT = { ...MOODS.moonNight, dusk: 0.8, disc: 0, light: '#7f97cb', shade: '#2d4170', fog: '#3f5b88', fogNear: 34, fogFar: 150, mist: 0.3, mistTop: 0.16, wind: 0.22, windYaw: 95, sunYaw: 158, sunPitch: 34, horizon: 0 };
export const WORDS = ['花火'] as const;
const LIGHTS = 'ひかなては', WORD = ['は', 'な', 'ひ'];
/** Every sign of the table. */
const ALL = TABLE.join('').replace(/\s/g, '');
const v = new Vector3(), w3 = new Vector3(), q0 = new Quaternion(), q1 = new Quaternion(), UP = new Vector3(0, 1, 0), SPOT = new Float32Array(8);
/** Marks of light on the water: 0-4 the five sounds, then boats, and the last ones for what bursts. */
const BURSTS = 74;

export class Play {
  g!: Stage; sky!: Sky; water!: Lagoon; tube!: Tube; sounds!: Sounds; signs!: InkGlyphs; show!: Show; all!: Everybody; glows!: Glows; turtle!: Turtle;
  nagi!: Nagi; gama!: Gama; kachi!: Kachi; ka!: Frog; e!: Frog; ru!: Frog; private raftLight!: Light; private flash!: Light;
  says!: Record<'nagi' | 'gama' | 'frogs' | 'boats', Voice>; private own!: Own; busy = true; private hands = false; private wet = false; private t = 0; private tug = 0; /** 1 = only the heads look out, more = not even those */ inWater = 0; private flame = 0; private flameG = 0; private spark = -1; private sparkG = 0; private plates0 = 0; private readonly plate = new Float32Array(11); private readonly plateN = new Float32Array(11);
  private far: readonly { on: boolean }[] = []; private burstK = 0; private next = 0; private readonly bursts = new Float32Array(6 * 5); private fast = 0;
  constructor(readonly ctx: SceneCtx) {}
  get her(): Courier { return this.ctx.player as Courier; }
  frogs!: readonly [Frog, Frog, Frog]; hens!: readonly [Hen, Hen];

  // ═══════════════════════════════════════════════════════════════ building
  async build(): Promise<void> {
    const { ctx } = this, on = 63, hanabi = ctx.ch('花火'), g = (this.g = stage(ctx, { fox: 'bag', warm: '花火びかえる', sheets: 10, signs: 18, ground: (x, z) => (z > 6.6 ? 'grass' : 'wood') }));
    this.sky = new Sky(ctx, { main: SHOTS.main, horizon: SKY.horizon, moon: SKY.moon, peak: SKY.peak, finale: true }); this.sky.night = 1; this.water = new Lagoon(ctx, on, [{ x: AT.raft[0], z: AT.raft[2], rx: 3.4, rz: 2.2 }, { x: 0, z: 14, rx: 60, rz: 8 }, ...BOATS.map(([x, z, yaw]) => ({ x, z, rx: 0.7 + 1.7 * Math.abs(Math.sin(yaw)), rz: 0.7 + 1.7 * Math.abs(Math.cos(yaw)) }))], SHOTS.main, this.sky.moonDir); this.water.mist = 0.35; this.water.speed = 1; await ctx.breathe();
    const banks = await buildBank(ctx, on); this.tube = new Tube(ctx, hanabi); await ctx.breathe(); this.all = new Everybody(ctx, on, [[-7.7, 9.3, 1.12, 1], [-6.35, 8.7, 0.82, 2]]); await ctx.breathe(); this.water.mirror(this.all.mesh); for (const m of [...this.tube.solids, ...banks.slice(0, 1)]) this.water.mirror(m);
    this.signs = ink.signs(ctx, 16); this.glows = new Glows(ctx, 45); for (let i = 0; i < 5; i++) this.glows.add(); this.sounds = new Sounds(ctx, LIGHTS, this.signs, [[-4.32, 0.30, -1.5], [-2.90, 0.30, -1.15], [-1.48, 0.30, -1.5], [-0.06, 0.30, -1.1], [1.34, 0.30, -1.5]], KX.map((x): V3 => [AT.tube[0] + x, DECK + 1.12, AT.tube[2] + 0.72]), (i, x, y, z, k) => { this.water.shine(i, x, y, z, k * 0.8, 0.30); this.glows.set(i, x, y, z + 0.12, 0.62, k > 0 ? 0.42 : 0); });
    for (const s of ['か', 'え', 'る']) this.signs.add(s, { position: [0, -50, 0], size: 0.4, style: 'ink', wet: 0 }); for (const at of [AT.holeA, AT.holeB]) this.signs.add('花', { position: [at[0], at[1], at[2] + 0.07], size: 0.68, style: 'ink', wet: 0.3, opacity: 0 }); for (const c of 'かめ') this.signs.add(c, { position: [0, -50, 0], size: 0.6, style: 'ink', wet: 0 });
    // people
    const frog = (s: 'か' | 'え' | 'る', p: V3, yaw: number) => ctx.actor(new Frog(s, { word: on, scale: 1.45 }), p, yaw); this.ka = frog('か', AT.ka, 1.2); await ctx.breathe(); this.e = frog('え', AT.e, 0.9); await ctx.breathe(); this.ru = frog('る', AT.ru, 1.5); this.frogs = [this.ka, this.e, this.ru]; await ctx.breathe();
    this.nagi = ctx.actor(new Nagi({ word: on, scale: 1.42 }), [-0.35, DECK, -4.75], -1.3); this.nagi.staff = 'none'; this.nagi.body.reskin({ uniforms: { uSoot: { value: this.soot } }, head: 'uniform vec4 uSoot;', surface: '{ float q = smoothstep(.66, .24, distance(W, uSoot.xyz) + .10 * (nz.r - .5)) * uSoot.w; if (luma(C) < .86) C = mix(C, vec3(.050, .046, .056), q * .95); }' }); await ctx.breathe(); this.gama = ctx.actor(new Gama({ word: on, scale: 1.45 }), AT.gama, Math.PI + 1.5); this.gama.can = false; await ctx.breathe(); this.kachi = ctx.actor(new Kachi({ word: on, scale: 1.25 }), [-8.9, bankY(-8.9, 8.2), 8.2], Math.PI - 0.2); this.kachi.sticks = false; await ctx.breathe();
    // the two from the garden have come, too: the crate says 鳥 二羽, and Gama's lantern says where he is from
    { const y = bankY(CRATE[0], CRATE[1]) + 0.13; this.hens = [ctx.actor(new Hen({ word: on, look: 'white', scale: 2.0 }), [CRATE[0] - 0.33, y, CRATE[1] - 0.05], Math.PI + 0.35), ctx.actor(new Hen({ word: on, look: 'brown', scale: 2.0 }), [CRATE[0] + 0.33, y, CRATE[1] - 0.05], Math.PI - 0.30)]; for (const h of this.hens) h.nav = null; { const f = crateFace(); g.sign({ id: 'crate', text: '鳥 二羽', at: [f[0] + 0.05, f[1], f[2]], size: 0.35, yaw: 0.10, style: 'paint', color: '#f3ead2', where: 'crate with the two hens', notice: 9 }); } g.sign({ id: 'lantern', text: '庭', at: lanternFace(), size: 0.27, style: 'ink', where: "Gama's lantern" }); } await ctx.breathe();
    this.turtle = ctx.actor(new Turtle(on), AT.turtle, -1.25); this.turtle.scale = 0.72; this.turtle.set({ lid: 1, rise: 0.42, neck: 0.9, swim: 0.15, stone: 1, birds: 1 }); await ctx.breathe(); for (const a of [...this.frogs, this.nagi, this.gama, this.kachi, this.turtle]) a.nav = null; this.water.mirrorPuppet(this.turtle.body);
    // light: lanterns, and small ones that move
    for (const [i, l] of this.all.lights.entries()) { const k = this.glows.add(); if (!i) this.lamp0 = k; this.glows.set(k, l.x, l.y, l.z, 0.85, 0.55); if (l.z < 6) this.water.shine(5 + i, l.x, l.y, l.z, 0.85, 0.27); } this.flameG = this.glows.add(); this.sparkG = this.glows.add(); this.plates0 = this.glows.add(); for (let i = 1; i < 11; i++) this.glows.add();
    this.raftLight = ctx.light([AT.raft[0] - 2.24, 2.5, AT.raft[2] - 1.22], { r: 1.7 }); ctx.light([AT.tube[0] - 0.2, DECK + 0.7, AT.tube[2] + 1.9], { r: 1.7, word: hanabi }); ctx.light([PICNIC[0] + 0.72, BANK + 0.25, PICNIC[1] + 0.75], { r: 1.25 }); this.flash = ctx.light([0, 12, 46], { r: 70, color: '#ffc36a' }); this.flash.power = 0; /* behind the viewer: only its light is seen */ for (const i of [0, 3, 6, 9]) { const l = this.all.lights[i]; if (l) ctx.light([l.x, l.y, l.z], { r: 1.9 }); }
    afloat(ctx, { boats: true, path: [[-27, 0.16, -22], [-9, 0.16, -15], [6, 0.16, -14.5], [28, 0.16, -21]], count: 9, seconds: 480, width: 2.6, size: 0.40 });
    await ctx.breathe();
    // the evening
    const s = (this.show = new Show(ctx, AT.muzzle)); await evening(s, TABLE, (c) => WORD.includes(c) || game.lex.knows(c), { fly: (at, r) => { const k = Math.min(1, r / 11); audio.sfx('rocket', { gain: 0.35 + 0.6 * k, pan: at[0] / 24, pitch: 5 - 8 * k }); }, burst: (at, r, hue) => this.burst(at, r, hue), sing: (c, row, i, at) => this.sing(c, row, i, at), row: (n) => this.row(n), all: () => this.whole(), last: () => { audio.sfx('gong', { gain: 0.5 }); } }); await ctx.breathe(); s.done(); await ctx.breathe(); this.own = new Own(this); await ctx.breathe();
    // floors
    ctx.nav.area([...WALK.raft], () => DECK); ctx.nav.area([...WALK.pier], () => DECK); this.far = [ctx.nav.area([...WALK.pier2], (x, z) => (z > 6.3 ? BANK + 0.02 : DECK), { on: false }), ctx.nav.area([...WALK.bank], bankY, { on: false })]; /* the bank is out of the picture until they go back to it */ ctx.nav.block({ x: AT.tube[0], z: AT.tube[2], r: 0.95 });
    this.puzzles(); const sp = (id: string, name: string, pos: Vector3, lift: number, pitch: number) => g.speaker({ id, name, folk: 'river', at: { pos, lift }, pitch }); this.says = { nagi: sp('nagi', 'Nagi', this.nagi.pos, 2.05, 0), gama: sp('gama', 'Gama', this.gama.pos, 1.9, -7), frogs: sp('frogs', 'the three frogs', this.e.pos, 1.55, 5), boats: g.speaker({ id: 'boats', name: 'people on the boats', folk: 'river', at: [2.2, 2.2, -9], pitch: 2 }) };
    easy(ctx, [this.nagi, this.gama, this.ka, this.e, this.ru, this.kachi, this.turtle, this.hens[0], this.hens[1]]);
    ctx.onUpdate((dt) => this.update(dt)); ctx.app.report('finale', () => (ctx.gone ? null : { busy: this.busy, state: this.state, holes: this.word(), wet: this.wet, clock: Math.round(this.show.clock * 10) / 10 }));
  }
  /** She only comes to see it again: the tube is loaded, she lights it herself, and when the snow falls she is back where she was. */
  again = 0; private waits = false;
  get state(): number { const g = this.g; if (this.again) return this.again; return g.is('closed') ? 5 : g.is('quiet') ? 4 : g.is('shown') ? 3 : g.is('sounds') ? 2 : g.is('pictures') ? 1 : 0; }

  // ═══════════════════════════════════════════════════════════════ what can be touched
  private puzzles(): void {
    const { ctx, g } = this, st = (n: number) => () => this.state === n && this.hands;
    for (const [h, id] of ['left', 'right'].entries()) {
      const at = h ? AT.holeB : AT.holeA, t: Target = { id: `tag:tube/${id}`, pos: new Vector3(at[0], at[1], at[2] + 0.14), size: 0.74, cord: 0, r: 0.52, purpose: 'set', stand: [h ? -2.75 : -3.15, -3.2], knot: () => [at[0], at[1] + 0.33, at[2] + 0.18], active: () => this.state === 0 && this.hands, text: () => this.pics[h] ?? '', current: () => { const c = this.pics[h]; return c && game.bag.has(c) ? c : null; }, back: () => { void this.picture(h, null); }, touch: () => { void g.choose(t); }, take: (item, sheet) => { sheet.free(); void this.picture(h, game.bag.glyph(item) || item); } }; g.addTarget(t);
    }
    g.hint({ id: 'tube', open: () => this.state === 0 && this.hands, sign: () => (this.pics[0] === '花' ? '火' : '花'), about: { verb: 'join', needs: '花 + 火, in this order', kanji: 'two pictures make one word: a flower of fire', funny: '火花, sparks: no more eyebrows' }, look: () => { const h = this.pics[0] === '花' ? 1 : 0; return { at: h ? AT.holeB : AT.holeA, thing: h ? 'right square hole in the tube' : 'left square hole in the tube' }; }, show: async () => { const h = this.pics[0] === '花' ? 1 : 0; if (this.pics[h]) await this.picture(h, null); await this.picture(h, h ? '火' : '花'); } });
    for (let i = 0; i < 5; i++) ctx.interact({ id: `sound:${i}`, at: { pos: this.sounds.at[i] }, lift: 0, r: 0.42, remote: true, quiet: true, priority: 0.25, sign: LIGHTS[i], when: () => this.state === 1 && this.hands && !this.wet, not: () => { audio.beat(LIGHTS[i], 0.8, g.pan({ pos: this.sounds.at[i] })); return true; }, use: () => this.hang(i) });
    // the hole with ひ in it, once it only wants its two drops. The water beside it will do, too, and the bucket
    ctx.interact({ id: 'drop:hi', at: [AT.tube[0] + KX[2], DECK + 1.12, AT.tube[2] + 0.75], r: 0.5, remote: true, priority: 0.5, when: () => this.wet && this.hands, use: () => { void this.twoDrops(); } }); ctx.interact({ id: 'drop:bucket', at: [AT.raft[0] + 2.2, DECK + 0.35, AT.raft[2] + 0.95], r: 0.55, remote: true, priority: 0.2, when: () => this.wet && this.hands, use: () => { void this.twoDrops(); } });
    ctx.interact({ id: 'light', at: [AT.tube[0], DECK + 2, AT.tube[2] + 0.6], r: 1.3, remote: true, sign: '花火', when: () => this.waits, use: () => { this.waits = false; } });
    ctx.interact({ id: 'nagi', at: this.nagi, lift: 0.9, r: 0.7, remote: true, when: () => this.hands, use: async () => { void this.nagi.play('sniff'); audio.sfx('sniff'); await ctx.wait(0.9); } });
    for (const [i, f] of [this.ka, this.e, this.ru].entries()) ctx.interact({ id: `frog:${i}`, at: f, lift: 0.7, r: 0.55, remote: true, sign: f.sign, when: () => this.hands, use: async () => { audio.sfx('ribbit', { pitch: i * 3, pan: g.pan(f) }); void f.play('gasp'); await ctx.wait(0.7); } });
    g.hint({ id: 'sounds', open: st(1), about: { verb: 'spell', needs: 'は な ひ, and two drops', funny: 'a paper flower on a wire that hangs its head' }, look: () => (this.wet ? { at: [AT.tube[0] + KX[2], DECK + 1.1, AT.tube[2] + 0.8], thing: 'last round hole' } : { at: [AT.tube[0] + KX[Math.max(0, this.word().indexOf(''))], DECK + 1.1, AT.tube[2] + 0.8], thing: 'empty round hole' }), show: async () => { if (this.wet) { void this.twoDrops(); return; } const w = this.word(), i = w.findIndex((c, k) => c !== WORD[k]); if (i < 0) return; if (w[i]) { await this.hang(LIGHTS.indexOf(w[i])); return; } await this.hang(LIGHTS.indexOf(WORD[i])); } });
  }
  // ───────────────────────────────────────── two pictures side by side
  private readonly pics: (string | null)[] = [null, null];
  /** A picture goes into its square, or out of it. */
  private async picture(h: number, sign: string | null, now = false): Promise<void> {
    const { g, signs, tube } = this, was = this.pics[h]; this.pics[h] = sign; g.mark('pics', this.pics.map((c) => c ?? '_').join('')); g.progress(); if (sign) { const o = 1 - h; if (this.pics[o] === sign) { this.pics[o] = null; signs.setOpacity(8 + o, 0); } signs.setChar(8 + h, sign); } signs.setOpacity(8 + h, sign ? 1 : 0); if (now) return;
    if (!sign) { if (was) audio.sfx('unhang'); return; } game.lex.see(sign, `${g.place}:tube`); audio.sfx('stamp', { gain: 0.7 }); tube.shake(0.012); fx?.scraps([(h ? AT.holeB : AT.holeA)[0], AT.holeA[1], AT.holeA[2] + 0.3], { n: 3, quiet: true }); if (this.pics.every(Boolean)) await this.reads0();
  }
  private async reads0(): Promise<void> {
    const { ctx, g, tube } = this, w = this.pics.join(''); this.hands = false; await ctx.wait(0.55);
    if (w === '花火') {
      this.busy = true; audio.cue('colour'); audio.sfx('flood'); tube.hum = 1; for (const f of this.frogs) void f.play('gasp'); void this.nagi.play('surprise'); g.confirm('花火', 'tube', { at: [AT.tube[0], DECK + 4.1, AT.tube[2] + 0.6] }); await ctx.name('花火', [AT.tube[0], DECK + 2, AT.tube[2] + 0.6], { seconds: 2.4, reach: 11 }); audio.cue('word'); await ctx.wait(0.4); g.mark('pictures'); await this.sounding(); return;
    }
    if (w === '火花') await this.sparks(); else if (w === '火山') await this.volcano(); else { tube.shake(0.03); audio.sfx('cough', { pitch: -9 }); fx?.puff([AT.muzzle[0], AT.muzzle[1] + 0.1, AT.muzzle[2]], { size: 1.0 }); for (const f of this.frogs) void f.play('shake'); await ctx.wait(1.2); }
    audio.sfx('unhang'); for (const h of [0, 1]) await this.picture(h, null); this.hands = true; g.progress();
  }
  /** 火 before 山: a very small volcano, on a raft. */
  private async volcano(): Promise<void> { const { ctx, tube } = this, m = AT.muzzle; tube.shake(0.05); tube.bump(0.05); audio.sfx('giantstep', { gain: 0.6 }); ctx.cam.shake(0.05); for (let i = 0; i < 7; i++) ctx.after(i * 0.16, () => { fx?.gold([m[0], m[1] + 0.2, m[2]], { n: 6 }); fx?.puff([m[0] + 0.3 * Math.sin(i * 2), m[1] + 0.4 + i * 0.12, m[2]], { size: 0.9, quiet: true }); audio.sfx('fire', { gain: 0.4 }); }); for (const f of this.frogs) void f.play('gasp'); await ctx.wait(2.0); for (const f of this.frogs) void f.play('laugh'); }
  /** What the three holes say now. */
  private word(): string[] { return [0, 1, 2].map((h) => { const i = this.sounds.inHole(h); return i < 0 ? '' : LIGHTS[i]; }); }

  // ═══════════════════════════════════════════════════════════════ every frame
  private update(dt: number): void {
    const { tube, glows } = this, t = (this.t += dt);
    // one match, three frogs
    const m = tube.match, F = this.frogs; if (this.tug > 0) { const q = this.tug * (0.09 * Math.sin(t * 6.1) + 0.05 * Math.sin(t * 9.7 + 1)); for (let i = 0; i < 3; i++) { F[i].pos.x = STAND[i][0] + q * (i === 1 ? 1.2 : 0.8); F[i].air = 0; } m.position.set(AT.match[0] - 0.35 + q, AT.match[1] + 0.12 + 0.02 * Math.sin(t * 7), AT.match[2]); m.rotation.set(0, 0.10 + 0.05 * Math.sin(t * 5.2), 0.12 + 0.05 * Math.sin(t * 6.1)); }
    // its flame
    if (this.flame > 0.01) { v.set(1.05, 0.16, 0).applyEuler(m.rotation).add(m.position); glows.set(this.flameG, v.x, v.y + 0.05, v.z + 0.1, 0.55 + 0.06 * Math.sin(t * 23), this.flame * (0.85 + 0.15 * Math.sin(t * 31)), 1, 0.72, 0.34); if (Math.random() < dt * 5) fx?.sparkle([v.x, v.y + 0.1, v.z + 0.1], { n: 1 } as never); } else if (this.flame > -1) { glows.set(this.flameG, 0, -9, 0, 0.1, 0); this.flame = -1; }
    // the fuse: from the match, round the foot of the tube, up into it
    if (this.spark >= 0) { const k = this.spark, a = AT.match, b = AT.tube; if (k < 0.5) { const u = k * 2; v.set(a[0] + 0.7 + (b[0] - 0.4 - a[0] - 0.7) * u, DECK + 0.62 - 0.5 * Math.sin(u * Math.PI) - 0.1 * u, a[2] + (b[2] + 0.75 - a[2]) * u); } else { const u = (k - 0.5) * 2; v.set(b[0] - 0.4 + 0.9 * u, DECK + 0.5 + 0.3 * u, b[2] + 0.72); } glows.set(this.sparkG, v.x, v.y, v.z + 0.1, 0.5 + 0.15 * Math.sin(t * 40), 1, 1, 0.8, 0.45); if (Math.random() < dt * 26) fx?.sparkle([v.x, v.y, v.z + 0.1], { n: 2 } as never); } else if (this.spark > -2) { glows.set(this.sparkG, 0, -9, 0, 0.1, 0); this.spark = -2; }
    if (this.soot.w > 0) { const n = this.nagi; this.soot.x = n.pos.x + Math.sin(n.yaw) * 0.26; this.soot.y = n.pos.y + 1.60; this.soot.z = n.pos.z + Math.cos(n.yaw) * 0.26; }
    // bellies
    for (let i = 0; i < 3; i++) { const f = F[i]; f.signAt(v, q0); this.glyph(5 + i, f.signSize); f.voice = damp(f.voice, 0, 7, dt); if (this.inWater > 0) f.pos.y = -0.62 * this.inWater + 0.05 * Math.sin(t * 1.7 + i * 2) + 0.12 * f.voice; }
    // the turtle's own board, from the first evening
    { const T = this.turtle; T.spot(BOARD.at, w3); T.shellQuat(q0); q1.setFromAxisAngle(UP, BOARD.yaw); q0.multiply(q1); for (let i = 0; i < 2; i++) { v.set((i - 0.5) * BOARD.size * 1.02 * T.scale, 0, 0.07 * BOARD.size * T.scale).applyQuaternion(q0).add(w3); this.glyph(10 + i, BOARD.size * 0.86 * T.scale); } }
    // what a burst leaves: light on everything, a road on the water
    this.burstK = this.burstK < 0.004 ? 0 : this.burstK * Math.exp(-dt * 2.0); this.flash.power = this.burstK; const B = this.bursts; for (let i = 0; i < 6; i++) { const o = i * 5; if (B[o + 3] <= 0) continue; B[o + 3] = B[o + 3] < 0.02 ? 0 : B[o + 3] * Math.exp(-dt * 1.15); this.water.shine(BURSTS + i, B[o], B[o + 1], B[o + 2], B[o + 3], B[o + 4]); }
    // plates on the back of the turtle: one for every row she has heard
    for (let i = 0; i < 11; i++) { if (Math.abs(this.plate[i] - this.plateN[i]) < 0.004 && this.plateN[i] < 0.01) continue; this.plateN[i] = damp(this.plateN[i], this.plate[i], 4, dt); this.turtle.spot(PLATES[i], w3); glows.set(this.plates0 + i, w3.x, w3.y, w3.z, 0.85, this.plateN[i] * (0.8 + 0.1 * Math.sin(t * 2 + i)), 1, 0.78, 0.36); }
    this.fast = Math.max(0, this.fast - dt); if (this.show.running) this.show.pace = this.fast > 0 ? 3.6 : 1;
  }
  /** Sign i stands at v, turned like q0. Written directly: a call with numbers per sign and frame would make garbage. */
  private glyph(i: number, size: number): void { const p = SPOT; p[0] = v.x; p[1] = v.y; p[2] = v.z; p[3] = size; p[4] = q0.x; p[5] = q0.y; p[6] = q0.z; p[7] = q0.w; this.signs.put(i, p); }
  /** Light on everybody, as strong as this at least. */
  light(k: number): void { this.burstK = Math.max(this.burstK, k * (settings.calm ? 0.35 : 1)); }
  /** Every lantern on the boats and on the bank: 1 = burning. */
  lamps(k: number): void { for (const [i, l] of this.all.lights.entries()) { this.glows.set(this.lamp0 + i, l.x, l.y, l.z, 0.85, 0.55 * k); if (l.z < 6) this.water.shine(5 + i, l.x, l.y, l.z, 0.85 * k, 0.27); } }
  private lamp0 = 5;
  /** Something bursts. */
  burst(at: V3, r: number, hue: Hue): void {
    const soft = settings.calm ? 0.35 : 1, c = HUES[hue], k = Math.min(1, r / 11), i = this.next++ % 6, B = this.bursts, o = i * 5; this.sky.flash(at[0], at[1], at[2], (0.55 + 1.5 * k) * soft, 0.24 + 0.50 * k, c[0], c[1], c[2]); this.burstK = Math.max(this.burstK, (0.45 + 0.6 * k) * soft); B[o] = at[0]; B[o + 1] = 7; B[o + 2] = Math.max(-26, at[2]); B[o + 3] = (hue === 3 ? -1 : 1) * 0; B[o + 3] = 0.55 + 0.45 * k; B[o + 4] = 0.9 + 2.6 * k;
    if (r > 7) { void this.hens[this.next & 1].play('startle'); void this.hens[1 - (this.next & 1)].play('flap'); audio.sfx('wings', { gain: 0.3, delay: 0.15, pan: 0.5 }); this.ctx.cam.shake(0.10); this.all.joy = 1; this.ctx.after(1.6, () => { this.all.joy = 0; }); } this.sky.veil = Math.min(0.92, this.sky.veil + 0.035 + 0.03 * k);
  }
  /** The frogs sing it, each on its own note. */
  private sing(c: string, row: number, i: number, at: V3): void { audio.beat(c, 1, at[0] / 26); audio.beat(c, 0.5, at[0] / 26, 0.03); const f = this.frogs[(row + i) % 3]; f.voice = 1; void f.play('sing', { speed: 1.4 }); audio.sfx('pop', { gain: 0.35, pitch: i * 2, pan: at[0] / 26 }); this.sky.flash(at[0], at[1], at[2], 0.22, 0.20, 1, 0.85, 0.55); this.burstK = Math.max(this.burstK, settings.calm ? 0.1 : 0.30); this.sky.veil = Math.min(0.92, this.sky.veil + 0.004); }
  /** A row begins. The sky says it: a ribbon with the same signs would only lie over the lowest ones. */
  private row(n: number): void { this.plate[n] = 1; this.g.saw(TABLE[n].replace(/\s+/g, ''), 'sky', { words: [] }); }
  private whole(): void { this.all.joy = 1; for (const f of this.frogs) { f.voice = 1; f.settle('cheer'); } audio.cue('solved'); [...'あかさたなはまやらわ'].forEach((c, i) => audio.beat(c, 0.7, 0.8 - i * 0.16, i * 0.13)); const soft = settings.calm ? 0.35 : 1; this.burstK = soft; this.sky.flash(0, 12, -24, soft, 0.9, 1, 0.8, 0.45); this.ctx.after(3.5, () => { this.all.joy = 0.35; }); }

  // ═══════════════════════════════════════════════════════════════ begin, or go on
  async start(): Promise<void> {
    if (this.g.is('closed') && game.visiting) this.again = 2; const { ctx, g } = this, s = this.state; audio.loop('river', 0.35); audio.loop('insects', 0.25); ctx.own({ dispose: () => { for (const l of ['river', 'insects', 'fire'] as const) audio.loop(l, 0); audio.intensity(0.5); } }); /* they stay until somebody ends them, and up there it is winter */ this.sky.moon = 0; this.sky.veil = 0.42; this.water.moon = 0;
    { const p = String(store.get(`${ctx.id}.pics`) ?? '__'); for (const h of [0, 1]) { const c = s >= 1 ? '花火'[h] : p[h]; if (c && c !== '_') void this.picture(h, c, true); } } if (s === 1) [...String(store.get(`${ctx.id}.holes`) ?? '')].forEach((c, h) => { if (c !== '_') this.sounds.put(Number(c), h, true); }); if (s >= 1) { ctx.reveal.set(ctx.ch('花火'), 1); this.tube.hum = 1; } if (s >= 2) { for (const [h, c] of WORD.entries()) this.sounds.put(LIGHTS.indexOf(c), h, true); this.sounds.change(0, 'び'); } if (s >= 3) this.after();
    await ctx.opened; if (this.again) { this.waits = this.hands = true; this.busy = false; this.gama.settle('sit'); void ctx.cam.play('tube', 1.6); await ctx.until(() => !this.waits); this.hands = false; this.busy = true; }
    if (s === 0) await this.argue(); else if (s === 1) await this.sounding(); else if (s === 2) await this.lineUp(); else if (s === 3) { this.busy = false; await this.own.run(true); await this.quiet(); } else await this.snow();
  }

  // ═══════════════════════════════════════════════════════════════ 0: one match
  private async argue(): Promise<void> {
    const { ctx, g } = this; this.busy = true; this.tug = 1; for (const f of this.frogs) { f.settle('hangOn'); } this.ka.yaw = 1.35; this.e.yaw = 1.15; this.ru.yaw = 1.5; this.nagi.lookAt(this.e); this.gama.settle('sit'); this.kachi.settle('stand');
    const first = !g.is('met');
    await ctx.cutscene(async () => {
      if (first) await ctx.wait(3.6); void ctx.cam.play('tube', first ? 3.6 : 1.2); /* first a long look at all of it, while the title is there */ void this.her.walkTo([-5.1, DECK, -3.3], { face: AT.tube, speed: 2.4 }); await ctx.wait(first ? 2.2 : 0.6);
      for (let i = 0; i < 3; i++) { const f = this.frogs[i]; audio.beat('ひ', 0.9, -0.2); audio.sfx('ribbit', { pitch: 4 + i * 3, gain: 0.7 }); void f.play('argue', { speed: 1.3 }); if (i === 0) void this.says.frogs.say({ text: 'ひ！ ひ！ ひ！', romaji: 'hi! hi! hi!' }, { now: true }); if (i === 1) { this.flame = 1; audio.sfx('light', { gain: 0.8 }); } await ctx.wait(0.75); for (const x of this.frogs) if (x.base !== 'hangOn') x.settle('hangOn'); }
      g.sound('火', 'match'); g.saw('ひ', 'match', { heard: true }); await ctx.wait(0.7); audio.sfx('snuff', { gain: 0.6 }); this.flame = 0; await ctx.wait(0.3);
    }, { skip: true });
    g.mark('met'); this.hands = true; this.busy = false; if (this.pics.every(Boolean)) void this.reads0(); const again = ctx.every(7.5, () => { if (this.state !== 0 || !this.hands) return; const f = this.frogs[Math.floor(this.t) % 3]; void f.play('argue'); audio.sfx('ribbit', { gain: 0.35, pitch: 5 }); }); await ctx.until(() => this.state !== 0); again();
  }
  /** 火花: small, pretty, and right in front of somebody's nose. */
  private async sparks(): Promise<void> {
    const { ctx, g, nagi } = this; const at: V3 = [AT.tube[0] + 0.5, AT.muzzle[1] - 0.1, AT.tube[2] + 0.5]; audio.sfx('fire', { gain: 0.9 }); g.saw('ひばな', 'tube'); nagi.lookAt([at[0], at[1], at[2]]);
    for (let i = 0; i < 9; i++) ctx.after(i * 0.09, () => { fx?.gold([at[0] + 0.25 * Math.sin(i * 2), at[1] - i * 0.12, at[2] + 0.2], { n: 5 }); fx?.sparkle([nagi.pos.x - 0.25, nagi.pos.y + 1.5, nagi.pos.z + 0.2], { n: 3 } as never); audio.sfx('sparkle', { gain: 0.3, pitch: i }); }); this.raftLight.power = 2; await ctx.wait(0.55); void nagi.play('surprise'); void this.says.boats.say({ text: 'ひばな', romaji: 'hibana' }, { now: true }); await ctx.wait(0.5); this.raftLight.power = 1; fx?.puff([nagi.pos.x - 0.1, nagi.pos.y + 1.45, nagi.pos.z + 0.35], { size: 0.8 }); this.bald(true); audio.sfx('pof'); ctx.after(0.9, () => { g.keep('brows', 'brows', { at: { pos: nagi.pos, lift: 1.4 }, r: 1.2 }); }); g.confirm('火花', 'tube', { at: [AT.tube[0], DECK + 4.1, AT.tube[2] + 0.6] }); /* her wrong way round is a word as well, and a slip says which: fire flower, sparks */ await ctx.wait(1.0); for (const f of this.frogs) void f.play('laugh'); void nagi.play('innocent'); audio.sfx('laugh', { gain: 0.5 }); await ctx.wait(1.6); nagi.lookAt(null); ctx.after(20, () => this.bald(false));
  }
  /** Nagi was very close. Two white eyes are left, no eyebrows. */
  private bald(on: boolean): void { const s = this.soot, a = s.w; void this.ctx.tween(on ? 0.12 : 2.5, (k) => { s.w = a + ((on ? 1 : 0) - a) * k; }); }
  private readonly soot = new Vector4(0, -9, 0, 0);

  // ═══════════════════════════════════════════════════════════════ 1: three sounds, two drops
  private async sounding(): Promise<void> {
    const { ctx, g } = this; this.tug = this.tug || 1; for (const f of this.frogs) f.settle('hangOn'); this.gama.settle('sit'); void ctx.cam.play('tube', 1.6); this.hands = true; this.busy = false; if (g.is('wilted')) { for (const [h, c] of WORD.entries()) this.sounds.put(LIGHTS.indexOf(c), h, true); this.tube.out = this.tube.droop = 1; this.wetNow(); }
    else g.nudge('nud.hear', { draw: 'click', at: { pos: this.sounds.at[4] }, until: () => this.word().some(Boolean) || this.state !== 1, after: 6 }); if (this.word().every(Boolean)) await this.reads();
  }
  /** From the water into the first free hole, or out of its hole again. */
  private async hang(i: number): Promise<void> {
    const { ctx, sounds: S, g } = this; if (i < 0 || !this.hands) return; g.progress(); const c = LIGHTS[i]; audio.beat(c, 0.9, g.pan([S.at[i].x, 1, S.at[i].z]));
    if (S.hole(i) !== null) { S.put(i, null); this.keep(); audio.sfx('unhang'); audio.sfx('plip', { delay: 0.55 }); ctx.after(0.6, () => this.water.ring(S.at[i].x, S.at[i].z, 0.7)); return; }
    const h = [0, 1, 2].find((k) => S.inHole(k) < 0); if (h === undefined) return; this.water.ring(S.at[i].x, S.at[i].z, 0.8); S.put(i, h); this.keep(); audio.sfx('leaf', { gain: 0.6 }); await ctx.wait(0.62); audio.sfx('hang'); this.tube.shake(0.012); this.tube.bump(0.01); if (this.word().every(Boolean)) await this.reads();
  }
  private keep(): void { this.g.mark('holes', [0, 1, 2].map((h) => { const i = this.sounds.inHole(h); return i < 0 ? '_' : i; }).join('')); }
  private async reads(): Promise<void> {
    const { ctx, g, sounds: S, tube } = this, w = this.word().join(''); this.hands = false; await ctx.wait(0.35); for (let h = 0; h < 3; h++) { const i = S.inHole(h); S.lit[i] = 1.3; audio.beat(LIGHTS[i], 1); await ctx.wait(0.26); }
    if (w === 'はなひ') { await this.wilt(); return; }
    tube.shake(0.03); audio.sfx('cough', { pitch: -9 }); fx?.puff([AT.muzzle[0], AT.muzzle[1] + 0.1, AT.muzzle[2]], { size: 1.1 }); if (w.startsWith('はな')) { tube.out = 0.7; ctx.after(1.0, () => { tube.out = 0; }); audio.sfx('boing', { gain: 0.5 }); } for (const f of this.frogs) void f.play('shake'); await ctx.wait(1.2);
    for (let h = 0; h < 3; h++) { const i = S.inHole(h); if (w.startsWith('はな') && h < 2) continue; if (i >= 0) { S.put(i, null); S.lit[i] = 0.6; audio.sfx('plip', { delay: 0.5 + h * 0.1 }); } } this.keep(); this.hands = true; g.progress();
  }
  /** It hums, it coughs, and what comes out is made of paper. */
  private async wilt(): Promise<void> {
    const { ctx, g, tube } = this; this.busy = true;
    await ctx.cutscene(async () => {
      audio.sfx('buzz', { gain: 0.4 }); tube.shake(0.04); audio.sfx('cough', { pitch: -9 }); await ctx.wait(0.55); tube.shake(0.05); audio.sfx('cough', { pitch: -7 }); fx?.puff([AT.muzzle[0], AT.muzzle[1] + 0.1, AT.muzzle[2]], { size: 0.8 }); await ctx.wait(0.4); tube.out = 1; audio.sfx('boing'); for (const f of this.frogs) void f.play('gasp'); void this.nagi.play('surprise'); await ctx.wait(1.3); tube.droop = 1; audio.sfx('whistle', { gain: 0.4, pitch: -6 }); await ctx.wait(1.2);
      for (const f of this.frogs) void f.play('shake'); g.saw('はなび', 'frogs', { heard: true }); await Promise.race([this.says.frogs.say({ text: 'はな び！', romaji: 'ha-na BI!' }, { now: true }), ctx.wait(2.6)]); await ctx.wait(0.3);
    }, { skip: true });
    tube.out = tube.droop = 1; g.mark('wilted'); this.wetNow(); this.hands = true; this.busy = false;
  }
  /** Now it only wants two drops. After a while the river sees to it. */
  private wetNow(): void { const { ctx } = this; this.wet = true; this.g.nudge('nud.rain', { draw: 'click', seconds: 12, at: { pos: this.sounds.at[0] }, until: () => !this.wet, after: 5 }); let n = 0; const stop = ctx.every(4.5, () => { if (!this.wet) { stop(); return; } n++; this.tube.bump(0.03 + n * 0.012); audio.sfx('creak', { gain: 0.4 }); this.water.ring(AT.raft[0] + 2.6, AT.raft[2] + 2.0, 0.9); audio.sfx('plip', { delay: 0.2, gain: 0.5 }); void this.frogs[n % 3].play('shake'); if (n === 2 || n === 4) void this.says.frogs.say({ text: 'び！', romaji: 'bi!' }, { now: true, hold: 0.8 }); if (n >= 5) void this.twoDrops(); }); }
  private async twoDrops(): Promise<void> {
    const { ctx, g, sounds: S, tube } = this; if (!this.wet) return; this.wet = false; this.hands = false; this.busy = true; const x = AT.tube[0] + KX[2] + 0.13, y = DECK + 1.12 + 0.16, z = AT.tube[2] + 0.9;
    await ctx.cutscene(async () => {
      tube.bump(0.11); audio.sfx('splash', { gain: 0.6 }); audio.sfx('creak', { gain: 0.6 }); for (const f of this.frogs) void f.play('gasp'); this.water.ring(AT.raft[0] + 1.6, AT.raft[2] + 2.1, 1); const a: V3 = [AT.raft[0] + 1.4, 0.1, AT.raft[2] + 2.3];
      for (const k of [0, 1]) ctx.after(0.25 + k * 0.32, () => { void ctx.tween(0.55, (u) => { const px = a[0] + (x + k * 0.09 - a[0]) * u, py = a[1] + (y - a[1]) * u + Math.sin(u * Math.PI) * 1.5, pz = a[2] + (z - a[2]) * u; if (Math.floor(u * 12) % 2 === 0) fx?.water([px, py, pz], { n: 1 } as never); }, ease.linear).then(() => { fx?.splash([x + k * 0.09, y, z], { size: 0.25 } as never); audio.sfx('plip', { pitch: 4 + k * 3 }); S.lit[0] = 1.0 + k * 0.5; if (k) { S.change(0, 'び'); tube.shake(0.01); } }); }); await ctx.wait(1.45);
      audio.beat('は', 1, 0); audio.beat('な', 1, 0, 0.24); audio.beat('ひ', 1, 0, 0.48); g.confirm('はなび', 'tube', { at: [AT.tube[0], DECK + 0.4, AT.tube[2] + 1.0] }); g.confirm('び', 'drops', { quiet: true }); audio.cue('word'); for (const f of this.frogs) void f.play('joy'); await ctx.wait(0.8); tube.droop = 0; await ctx.wait(0.4); tube.out = 0; audio.sfx('pof', { gain: 0.6 }); await ctx.wait(0.7);
    }, { skip: true });
    S.change(0, 'び'); tube.out = tube.droop = 0; g.mark('sounds'); await this.lineUp();
  }

  // ═══════════════════════════════════════════════════════════════ 2: together, and then it is loud
  private async lineUp(): Promise<void> {
    const { ctx, g, tube, her, nagi, gama } = this, [ka, e, ru] = this.frogs; this.busy = true; this.hands = false; const line: readonly V3[] = [[-5.15, DECK, -3.75], [-4.45, DECK, -3.75], [-3.75, DECK, -3.75]];
    await ctx.cutscene(async () => {
      for (const a of this.far) a.on = true; this.tug = 0; for (const f of this.frogs) f.settle('stand'); void (async () => { for (const [p, v2] of [[[-5.4, DECK, -2.9], 2.8], [[-5.6, BANK, 7.2], 3.6], [[-6.6, BANK, 11.6], 3.6], [[AT.nagi[0], BANK, 11.6], 3.6]] as const) if (!(await nagi.walkTo(p as unknown as V3, { free: true, speed: v2 }))) return; void nagi.walkTo([AT.nagi[0], BANK, AT.nagi[2]], { free: true, speed: 2.8, face: Math.PI - 0.8 }); })(); void (async () => { for (const p of [[-5.5, DECK, 6.8], [-6.2, BANK, 11.4], [AT.seat[0], BANK, 11.4]] as V3[]) if (!(await her.walkTo(p, { speed: 3.6 }))) return; void her.walkTo([AT.seat[0], BANK, AT.seat[2]], { speed: 3.2, face: Math.PI }); })(); // behind the viewer's back, not across the picture
      void ctx.cam.play('tube', 1.2); ka.lookAt(e); e.lookAt(ru); ru.lookAt(ka); await ctx.wait(0.9); for (const [i, f] of this.frogs.entries()) { f.lookAt(null); void f.walkTo(line[i], { free: true, speed: 2.4, face: 0.25 }); } await ctx.wait(1.3);
      // か え る, for the second time in their lives
      for (const [i, f] of this.frogs.entries()) { void f.play('belly'); audio.beat(f.sign, 1, -0.3 + i * 0.1); await ctx.wait(0.30); } g.saw('かえる', 'raft'); await ctx.wait(0.8); void this.says.frogs.say('fr.together', { now: true }); for (const f of this.frogs) f.settle('carry'); const m = tube.match; m.rotation.set(0, 0, 0.10); void ctx.tween(0.7, (k) => { m.position.set(-4.35 + 0.2 * k, DECK + 0.86 + 0.12 * k, -3.32); }); await ctx.wait(1.0); this.flame = 1; audio.sfx('light'); await ctx.wait(0.7);
      this.spark = 0; audio.loop('fire', 0.5); await ctx.tween(1.9, (k) => { this.spark = k; }, ease.linear); this.spark = -1; audio.loop('fire', 0); this.flame = 0; tube.hum = 3; audio.sfx('buzz', { gain: 0.6 }); for (const f of this.frogs) void f.play('gasp'); void ctx.cam.play('main', 1.9); await ctx.wait(0.45); this.dive(); await ctx.wait(0.9);
    }, { skip: true });
    this.dive(true); this.flame = 0; this.spark = -1; tube.match.visible = false; await this.loud();
  }
  /** Better in the water. Only the heads look out. */
  private dive(now = false): void { const at: readonly V3[] = [[1.35, 0, -0.7], [2.45, 0, -0.2], [3.55, 0, -0.8]]; for (const [i, f] of this.frogs.entries()) { f.settle('stand'); f.stop(); f.lookAt(null); if (now) { f.place([at[i][0], 0, at[i][2]], 2.6 + i * 0.15); f.air = 0; this.inWater = 1; continue; } const a = f.pos.clone(); audio.sfx('splash', { delay: 0.45 + i * 0.12, gain: 0.7 }); void this.ctx.tween(0.55 + i * 0.1, (k) => { f.pos.set(a.x + (at[i][0] - a.x) * k, a.y * (1 - k) + Math.sin(k * Math.PI) * 1.2 - 0.62 * k, a.z + (at[i][2] - a.z) * k); f.yaw = 0.25 + 2.35 * k; }, ease.linear).then(() => { fx?.splash([at[i][0], 0.1, at[i][2]], { size: 0.8 } as never); this.water.ring(at[i][0], at[i][2], 1); if (i === 2) this.inWater = 1; }); } }
  private async loud(): Promise<void> {
    const { ctx, g, show, her, nagi, gama, tube } = this; for (const a of this.far) a.on = true; this.busy = true; ctx.app.rooted = true; nagi.stop(); nagi.place([AT.nagi[0], BANK, AT.nagi[2]], Math.PI - 0.8); nagi.settle('sit'); gama.place(AT.gama, Math.PI + 1.5); gama.settle('sit'); her.stop(); her.place([AT.seat[0], BANK, AT.seat[2]], Math.PI); her.settle('sit'); her.nose = 0.45; tube.hum = 0; void ctx.cam.play('main', 0.01); void ctx.mood.to({ stars: 1 } as never, 1); audio.scene('finale'); audio.mood('loud'); audio.layers(1, 1); audio.intensity(1); this.sky.veil = 0.12; this.all.awe = 1;
    const faster = (): void => { this.fast = 1.6; }, off = (): void => { ctx.app.canvas.removeEventListener('pointerdown', faster); window.removeEventListener('keydown', faster); }; ctx.app.canvas.addEventListener('pointerdown', faster); window.addEventListener('keydown', faster); ctx.own({ dispose: off });
    try { await ctx.cutscene(async () => {
      show.start(0); tube.shake(0.05); fx?.smoke([AT.muzzle[0], AT.muzzle[1] + 0.2, AT.muzzle[2]], { size: 1.6 } as never); ctx.cam.shake(0.08); await ctx.until(() => show.clock > 3.5); void this.says.boats.say('boats', { now: true }); await ctx.until(() => show.clock > show.end - 0.05);
    }, { skip: true }); } finally { off(); }
    g.confirm([...ALL], 'fireworks', { quiet: true, gift: true }); g.mark('shown'); if (this.again) this.again = 3; show.stop(); this.after(); this.busy = false; await this.seen(); await this.own.run(); await this.quiet();
  }
  /** A test that turns the clock by hand looks at every state for a moment. For a player one scene follows the other at once: her buttons would blink into the silence. */
  private seen(): Promise<void> { return this.ctx.app.params.manual ? this.ctx.wait(1.3) : Promise.resolve(); }
  /** Everything as it is when the noise is over. */
  private after(): void {
    const { nagi, gama, her, tube, sky } = this; for (const a of this.far) a.on = true; this.tug = 0; this.flame = 0; this.spark = -1; tube.match.visible = false; tube.hum = 0; this.plate.fill(1); this.inWater = 1; for (const f of this.frogs) f.settle('stand'); this.dive(true); nagi.place([AT.nagi[0], BANK, AT.nagi[2]], Math.PI - 0.8); nagi.settle('sit'); gama.place(AT.gama, Math.PI + 1.5); gama.settle('sit'); her.place([AT.seat[0], BANK, AT.seat[2]], Math.PI); her.settle('sit'); her.nose = 0.6; this.ctx.app.rooted = true; this.all.joy = 0; this.all.awe = 0; sky.veil = 0.92; this.sky.moon = 1; if (this.g.is('quiet')) { sky.veil = 0; this.water.moon = 1; }
  }

  // ═══════════════════════════════════════════════════════════════ 3: nobody says anything
  private async quiet(): Promise<void> {
    const { ctx, g, sky, water, nagi, gama, her } = this; this.busy = true; this.hands = false; audio.scene('finale'); audio.mood('quiet'); audio.intensity(0.1); audio.loop('river', 0.3); audio.loop('insects', 0.12);
    await ctx.cutscene(async () => {
      void ctx.cam.play('main', 1.5); await ctx.wait(1.6); void ctx.tween(8.5, (k) => { sky.veil = 0.92 * (1 - k); }, ease.linear); void ctx.wait(3.4).then(() => ctx.tween(5.5, (k) => { water.moon = k; }, ease.linear)); await ctx.wait(3.8); void ctx.cam.play('bank', 5.5); await ctx.wait(4.6); audio.cue('moon'); await ctx.wait(0.8);
      await this.says.nagi.say('n.moon'); await ctx.wait(4.6); void gama.play('relief'); await ctx.wait(1.4); await this.says.gama.say('ga.yes'); g.keep('moon'); await ctx.wait(0.8);
      // back again, slowly: everybody is looking at the same moon. The line stands high in the empty sky, below it would lie on the two it is about
      void ctx.cam.play('main', 5.5); await ctx.wait(2.6); await g.tell('s2f.ne', { high: true }); await ctx.wait(1.4);
      // and then, with her chin, at the fox
      void ctx.cam.play('bank', 3.4); await ctx.wait(2.2); nagi.lookAt(her); void nagi.play('toFox'); her.nose = 1; await ctx.wait(1.3); await this.says.nagi.say('n.read'); void ctx.cam.play('fox', 2.6); await ctx.wait(1.0); this.foxOut(); audio.sfx('foxhop', { gain: 0.5 }); await g.tell('s2f.ask'); await ctx.wait(1.6); nagi.lookAt(null);
    }, { skip: true });
    sky.veil = 0; water.moon = 1; g.mark('quiet'); if (this.again) this.again = 4; this.busy = false; await this.seen(); await this.snow();
  }

  /** Out of the bag, and very interested in the sky. */
  private foxOut(): void { const { fox } = this.g; this.her.nose = 0; fox.show([AT.seat[0] - 1.02, BANK, AT.seat[2] + 0.1], -2.05); fox.settle('sit'); fox.body.lookAt([-6, 16, -22]); }

  // ═══════════════════════════════════════════════════════════════ 4: the last spark
  private async snow(): Promise<void> {
    const { ctx, g, sky, her, glows } = this; this.busy = true; this.hands = false; if (!g.fox.here) this.foxOut();
    await ctx.cutscene(async () => {
      void ctx.cam.play('fox', 2); const G = this.sparkG, f0 = g.fox.body, to: V3 = [f0.pos.x - 0.24, BANK + 0.72, f0.pos.z + 0.05]; audio.sfx('sparkle', { gain: 0.25 });
      // one spark does not go out. On its way down it loses its colour, and lands on a nose
      await ctx.tween(6.4, (k) => { const s = Math.sin(k * 8) * 0.42 * (1 - k), w = Math.min(1, Math.max(0, (k - 0.5) / 0.35)); glows.set(G, to[0] + 0.9 * (1 - k) + s, to[1] + 3.6 * (1 - k), to[2] - 0.8 * (1 - k), 0.17 - 0.05 * w, 1, 1, 0.76 + 0.22 * w, 0.36 + 0.64 * w); }, ease.linear); glows.set(G, 0, -9, 0, 0.1, 0); f0.lookAt(null); await ctx.wait(0.5); audio.sfx('sneeze', { gain: 0.6 }); void g.fox.do('sneeze'); await ctx.wait(1.0); audio.sfx('snowfall', { gain: 0.8 }); void her.play('look'); her.lookAt([5, 12, -10]); void ctx.mood.to({ snowfall: 0.85 }, 3.5); void ctx.cam.play('bank', 4.2); this.nagi.lookAt([1, 9, -6]); this.gama.lookAt([5, 9, -6]); await ctx.wait(3.4);
      // か え る go home, in the right order
      void ctx.cam.play('home', 2.6); const f = this.frogs; for (const [i, x] of f.entries()) ctx.after(i * 0.5, () => { x.place([-5.4, DECK, 3.4], 0); void x.walkTo([-4.85 + i * 1.2, bankY(-4.85 + i * 1.2, 8.5), 8.5], { free: true, speed: 2.9, face: 0.05 }); }); this.inWater = 0; await ctx.wait(3.1);
      for (const x of f) { void x.play('belly'); audio.beat(x.sign, 1, -0.3); await ctx.wait(0.36); } void this.says.frogs.say({ text: 'かえる', romaji: 'kaeru' }, { now: true, hold: 1.2 }); await ctx.wait(1.9); for (const x of f) void x.play('bow'); await ctx.wait(1.3); for (const [i, x] of f.entries()) ctx.after(i * 0.32, () => { void x.walkTo([-14, BANK, 9.0], { free: true, speed: 2.5 }); }); await ctx.wait(2.2); audio.scene(null);
      void ctx.cam.play('up', 4.6); await ctx.wait(2.6); audio.sfx('switch', { gain: 0.5 }); void ctx.tween(4.6, (k) => { sky.lamps = k; }, ease.linear); await g.tell('act2.close'); await ctx.wait(2.8);
    }, { skip: true });
    ctx.mood.set({ snowfall: 0.85 }); sky.lamps = 1; g.mark('closed'); g.fox.bag(); ctx.app.rooted = false; await g.next();
  }
}
/** Eleven plates that show towards us. */
const PLATES: readonly V3[] = ([[3.33, 0.96], [3.33, -0.96], [1.66, 1.92], [1.66, 0], [1.66, -1.92], [1.66, 3.84], [3.33, 2.88], [3.33, -2.88], [1.66, -3.84], [0, 2.9], [0, -0.9]] as const).map(([x, z]): V3 => [x, dome(x, z) + 0.35, z]);
const STAND = [AT.ka, AT.e, AT.ru] as const;
