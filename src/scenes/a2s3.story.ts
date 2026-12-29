/**
 * II-3, the evening itself: K0 to K7 of docs/acts/act2.md §4. One number says how far she is (flag `step`), a few flags say what she has seen; from
 * these every state can be built again after a reload. Whatever she does in any order is answered: the beam, the stand and the rail are always hers
 * unless a play is running.
 *
 *   0 arrival · 1 the wood · 2 the card 来 · 3 two endings · 4 somebody else to eat · 5 the dark · 6 the last word · 7 curtain · 8 the rail is hers
 *
 * The theatre grows with it (Theatre.grow): what is not needed yet is not there yet. First only the stage and the beam; then the right door with its frame, the words and the cord, at last
 * the left door, the drawer かく, and when the play is over the whole chest. One thing to do at a time, and every one is answered at once: a sentence that says something new is played.
 */
import { Quaternion, Vector3 } from 'three';
import { audio } from '../audio/index';
import type { Sfx, SfxOpts } from '../audio/names';
import { Frog, gain, Kachi, Nagi } from '../chars';
import type { Hand } from '../game/pool/hand';
import { ease } from '../core/ease';
import type { Interactable } from '../core/interact';
import { fx } from '../fx';
import { MOODS, type MoodSpec } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { stage, type Stage } from '../game';
import { game } from '../game/game';
import type { Target } from '../game/stage';
import type { LeafView } from '../game/ports';
import { EMPTY, LEAF, type Sheet } from '../game/sheets';
import type { Voice } from '../game/speech';
import { type Part, drawerAt, DRAWERS, FRAME, WING_YAW, freeHook, kanaOf, GLOW, melt, onWing, pool, pushed, STAND, type Drawer, type Play, type Theatre } from '../game/theatre';
import type { ActorId } from '../game/theatre/cast';
import type { Cut } from '../game/theatre/cut';
import { TRAITS } from '../game/theatre/traits';
import type { River } from '../game/theatre/river';
import { planOf } from '../game/theatre/plan';
import type { Outside, Plan, Reaction, Role } from '../game/theatre/show';
import { ink } from '../ink/app';
import type { V3 } from '../kit/geo';
import { play as read } from '../lang/theatre';
import type { Crowd, Glows } from './a2s3.crowd';
import { AT, WATER, SHOTS } from './a2s3.plan';
import { MOON_SIZE, type Heaven } from './a2s3.sky';

export interface Cast { t: Theatre; crowd: Crowd; heaven: Heaven; river: River; glows: Glows; lantern: V3; kachi: Kachi; frogs: readonly [Frog, Frog, Frog]; nagi: Nagi; hand: Hand }

// ───────────────────────────────────────────────────────────────── light
export const DAY: MoodSpec = { ...MOODS.day, disc: 0, cast: 0.55, wind: 0.22, fogNear: 30, fogFar: 120 };
export const NIGHT: MoodSpec = { ...MOODS.moonNight, disc: 0, wind: 0.2, wet: 0.7, fogNear: 30, fogFar: 120, light: '#5b78aa', shade: '#22345a' };
export const MORNING: MoodSpec = { ...MOODS.dawn, disc: 0, wind: 0.25, fogNear: 30, fogFar: 120, night: 0.12 };
/** The third bite. */
export const DARK: MoodSpec = { ...NIGHT, light: '#1d2947', shade: '#0b1124', skyLow: '#141d38', skyHigh: '#070b1b', fog: '#121a33', glow: 1.1 };
export const MOONLIT: MoodSpec = { ...NIGHT, light: '#7f9cc8', shade: '#2a4068', skyLow: '#3d5990', skyHigh: '#141f49', fog: '#4a6799' };

/** What the front row shouts when a picture goes up. */
const CALL: Readonly<Record<string, readonly [text: string, romaji: string]>> = {
  木: ['き！', 'ki!'], 林: ['はやし！', 'hayashi!'], 森: ['もり！', 'mori!'], 人: ['ひと！', 'hito!'], 休: ['やすみ…', 'yasumi…'], 山: ['やま！', 'yama!'], 川: ['かわ！', 'kawa!'], 水: ['みず！', 'mizu!'], 火: ['ひ！', 'hi!'], 雨: ['あめ！', 'ame!'], 雪: ['ゆき！', 'yuki!'],
  日: ['ひ！', 'hi!'], 月: ['つき！', 'tsuki!'], 明: ['あかるい！', 'akarui!'], 朝: ['あさ！', 'asa!'], 夜: ['よる！', 'yoru!'], 花: ['はな！', 'hana!'], 橋: ['はし！', 'hashi!'], 門: ['もん！', 'mon!'], 田: ['た！', 'ta!'], 石: ['いし！', 'ishi!'], 光: ['ひかり！', 'hikari!'], 雷: ['かみなり！', 'kaminari!'], 岩: ['いわ！', 'iwa!'], 炎: ['ほのお！', 'honoo!'],
  大: ['おおきい！', 'ookii!'], 小: ['ちいさい！', 'chiisai!'], 手: ['て！', 'te!'], 口: ['くち！', 'kuchi!'], 耳: ['みみ！', 'mimi!'], 目: ['め！', 'me!'], 子: ['こ！', 'ko!'], 女: ['おんな！', 'onna!'], 男: ['おとこ！', 'otoko!'], 力: ['ちから！', 'chikara!'], 好: ['すき！', 'suki!'], 竹: ['たけ！', 'take!'], 庭: ['にわ！', 'niwa!'],
};
/** Only these pairs melt on the beam: things that can stand on a stage. */
const MELTS = new Set(['林', '森', '休', '明', '光', '炎', '雷', '岩']);
/** Drawers of the free show, a page is one ledge. */
const PAGES: Readonly<Record<Drawer, readonly (readonly string[])[]>> = {
  who: [['neko', 'sakana', 'kitsune', 'inu', 'kaeru'], ['tori', 'kuma', 'obake', 'anata']],
  thing: [['tsuki', 'ringo', 'onigiri', 'hana', 'kasa'], ['hako', 'fune', 'ie', 'yama'], ['kawa', 'hon']],
  where: [['naka', 'ue', 'shita'], ['ookii', 'chiisai']],
  act: [['taberu', 'miru', 'suki', 'neru'], ['odoru', 'noru', 'oikakeru', 'ageru'], ['hairu', 'kakureru', 'yomu', 'kaku'], ['iru', 'aru', 'desu']],
  tag: [['ga', 'o', 'ni', 'to', 'no', 'wa', 'mo', 'ga2']],
};
const OLD = ['neko', 'ga', 'sakana', 'o', 'taberu'] as const;
/** What the front row would like to see when the theatre is hers. They can only say it; the words lie in the drawers. The last one is not called out, and it is not silly. */
const ENCORES: readonly (readonly string[])[] = [
  ['kuma', 'ga', 'odoru'], ['inu', 'ga', 'tsuki', 'o', 'taberu'], ['sakana', 'ga', 'neko', 'o', 'oikakeru'], ['tori', 'ga', 'fune', 'ni', 'noru'], ['obake', 'ga', 'hako', 'ni', 'kakureru'],
  ['chiisai', 'neko', 'ga', 'ookii', 'sakana', 'o', 'taberu'], ['kitsune', 'wa', 'anata', 'ga', 'suki'],
];
/** Where the paper moon waits to be called: x, y while it hides over the edge of the stage, y while it looks in. */
const PEEP = [3.1, 4.8, 3.5] as const;
const HOOK_X = [0.95, 2.35, 3.70] as const, SEAT_Y = -0.60, MAN_X = 1.78;
/** Signs on the bellies: large enough to read across the water. */
const BELLY = [0.42, 0.56, 0.44] as const;
const v = new Vector3(), qt = new Quaternion();
/** Lent out every frame, never kept. */
const AT3: [number, number, number] = [0, 0, 0], AT4: [number, number, number, number] = [0, 0, 0, 1];

const unseen = (): Record<string, 1> => ({}); // (out here: the store remembers it, and with it everything it can see)
export class Story {
  readonly g: Stage;
  readonly beam: (string | null)[] = [null, null, null];
  private free_ = false; private lock = 0;
  /** The beam, the stand and the frogs answer her: the evening allows it, and nothing is moving there right now. */
  get hands(): boolean { return this.free_ && this.lock === 0; }
  set hands(on: boolean) { this.free_ = on; }
  /** The light over everything, and what falls through it. Always changed together: a half finished change would stop the other one. */
  private light: MoodSpec = DAY; private readonly air = { snowfall: 0, rain: 0, petals: 0 };
  private mood(m: MoodSpec | null, seconds = 1.2): Promise<void> { if (m) this.light = m; return this.ctx.mood.to({ ...this.light, ...this.air }, seconds); }
  private readonly ka: Voice; /** The same Kachi, for his two long lines: beside his head they would lie across the cat. */ private readonly kaLong: Voice; private readonly row: Voice; /** Somebody at the far right, for a wish that hangs for nine seconds: over the water, never over the words she needs for it. */ private readonly asks: Voice; /** What is being played, read out: over the right door, not over the stage and not over the words. */ private readonly reads: Voice; private readonly na: Voice;
  private readonly fr: readonly Voice[];
  private readonly bellies: ReturnType<typeof ink.signs>;
  /** Which frog hangs on which of the three hooks. */
  readonly hung: (number | null)[] = [null, null, null];
  private readonly where: (number | null)[] = [null, null, null];
  /** Where a leaf is missing: three places over the stage, and the frame in the right door. */
  private readonly empty: Sheet[] = [];
  private lampGlow: number; private catGlow: number; private fireGlow: number; private readonly hookGlow: number[];
  private asleep = false;
  private page: { d: Drawer; n: number } = { d: 'who', n: 0 };
  /** Which hour is outside. */
  hour: 'day' | 'night' | 'morning' | 'dark' = 'day';
  ring: ReturnType<Stage['ring']> | null = null;

  constructor(readonly ctx: SceneCtx, readonly c: Cast) {
    const g = (this.g = stage(ctx)), { kachi, frogs, nagi } = c;
    this.ka = g.speaker({ id: 'kachi', name: 'Kachi', folk: 'river', at: { pos: kachi.pos, lift: 1.75 } });
    this.kaLong = g.speaker({ id: 'kachi.reads', name: 'Kachi', folk: 'river', at: [-4.7, -0.15, 2.4] });
    this.na = g.speaker({ id: 'nagi', name: 'Nagi', folk: 'river', at: { pos: nagi.pos, lift: 1.9 } });
    this.row = g.speaker({ id: 'crowd', name: 'the front row', folk: 'river', at: [0.15, -0.15, 5.75] }); this.asks = g.speaker({ id: 'crowd', name: 'the front row', folk: 'river', at: [11.0, 3.4, 0] }); this.reads = g.speaker({ id: 'kachi', name: 'Kachi', folk: 'river', at: [7.3, 5.3, 0.6] });
    this.fr = frogs.map((f, i) => g.speaker({ id: `frog${i}`, name: 'one of the frogs', folk: 'river', at: { pos: f.pos, lift: 1.15 }, pitch: (i - 1) * 3 }));
    this.bellies = ink.signs(ctx, 3); frogs.forEach((f) => { this.bellies.add(f.sign, { position: [0, -9, 0], size: f.signSize, wet: 1 } as never); });
    ctx.onUpdate((dt) => { this.gaps(); this.makeRoom(dt); this.lead(dt); this.peep(dt); this.wings(dt); if (this.g.is('moon')) c.heaven.mirror(c.t.playing || c.t.stale ? c.t.show : null, dt); for (let i = 0; i < 3; i++) { frogs[i].signAt(v, qt); v.toArray(AT3); qt.toArray(AT4); this.bellies.place(i, AT3, AT4, BELLY[i]); } });
    this.lampGlow = c.glows.add(); this.catGlow = c.glows.add(); this.fireGlow = c.glows.add(); this.hookGlow = HOOK_X.map(() => c.glows.add());
    this.wire();
  }
  /** Where the camera rests: on the rail; when the road is open, a little wider, so that she sees it. */
  private rest(seconds: number): void { void this.ctx.cam.play(this.step >= 8 ? 'free' : 'rail', seconds); }
  private leadT = 0; private guide = -1; private steps_ = 0;
  /** The play is over and the stage is hers. When she does nothing with it for a while, or walks to the end of the boards, a warm light sets out along the road of the moon, again and again. */
  private lead(dt: number): void {
    const p = this.ctx.player.pos, { t, glows, river } = this.c, off = (): void => { if (this.leadT > 22 && this.guide >= 0) glows.set(this.guide, 0, -50, 0, 0.1, 0); this.leadT = 0; };
    if (this.step < 8 || !t.rail.open || t.playing || !this.hands) { off(); return; } if (this.leadT < 22) { this.leadT += dt * (p.x > 7.2 && p.z < 2.6 ? 8 : this.g.is('over') ? 1 : 6); this.steps_ = 0; if (this.leadT < 22) return; this.leadT = 22.001; if (!this.g.is('over')) this.over(); }
    if (this.guide < 0) this.guide = glows.add(); this.leadT += dt; const u = Math.min(1, (this.leadT - 22) / 3.6), k = Math.sin(u * Math.PI), x = AT.road[0] + 0.4 + (AT.away[0] - AT.road[0]) * u * 0.7, z = AT.road[2] + (AT.away[2] - AT.road[2]) * u * 0.7;
    glows.set(this.guide, x, 0.45, z, 1.5 + u, 0.95 * k, 1.0, 0.66, 0.28); if (Math.floor(u * 6) > this.steps_) { this.steps_ = Math.floor(u * 6); river.ring(x, z, 0.8); fx.sparkle([x, 0.5, z], { size: 0.8 + u, n: 6, quiet: this.steps_ !== 1 }); }
    if (this.leadT > 27.5) { this.leadT = 22.001; this.steps_ = 0; }
  }
  /** Said once, four seconds after the last curtain: new words lie there and glow like the next riddle, and a tester thought she was stuck when she had finished. The picture opens, the light sets out, the line says it. */
  private over(): void { const { ctx, g } = this; g.mark('over'); void ctx.cam.play('main', 2.2); void g.tell('s23.over'); ctx.after(6.5, () => { if (this.step >= 8 && !this.c.t.playing && this.hands) this.rest(2.4); }); }
  private inFront = 0;
  /** To her place beside the stage, and the fox in front of her: neither of them stands before a drawer. */
  private async aside(): Promise<void> { if (await this.ctx.player.walkTo([AT.her[0], AT.her[1], AT.her[2]], { face: [0, 0, 0] }) && this.g.fox.here) void this.g.fox.sit([AT.fox[0], AT.fox[1], AT.fox[2]], { look: [0, 2.4, 0] }); }
  /** She never stands before the words one needs: after a moment she goes back to her place beside the stage. */
  private makeRoom(dt: number): void {
    const her = this.ctx.player, t = this.c.t, p = her.pos; if (!this.hands || !t.rail.open || t.playing || her.walking || Math.abs(p.x) > 6.9 || p.z > 4.6) { this.inFront = 0; return; }
    if ((this.inFront += dt) > 1.5) { this.inFront = 0; void this.aside(); }
  }
  get step(): number { return this.g.num('step'); }
  set step(n: number) { if (n > this.step) this.g.mark('step', n); }

  // ───────────────────────────────────────────────────────────────── hooks into the theatre
  readonly out: Outside = {
    sfx: (n, o) => { audio.sfx(n as Sfx, o as SfxOpts); },
    crowd: (r, k) => { this.react(r, k ?? 1); },
    bites: (n) => { this.bitten(n); },
    shake: (k) => { this.ctx.cam.shake(k * 0.12, 0.3); },
    marked: (cut, from) => { const h = this.c.heaven; if (!cut) h.wear.lose(null, true); else if (cut === this.c.t.show.cuts.get('tsuki') && from) h.wear.wear(h.moon, from); },
    night: () => this.hour !== 'morning' && this.hour !== 'day',
    snow: () => this.beam.includes('雪'),
    tongue: async (cut, s) => { const f = this.c.frogs[1]; void f.play('gulp'); audio.sfx('slap', { pitch: 4 }); await s.tween(0.24, (k) => { cut.x += (0.1 - cut.x) * k; cut.y = cut.y * (1 - k) - 1.6 * k; cut.size = Math.max(0.05, cut.size * (1 - 0.5 * k)); }, ease.in); cut.hide(); audio.sfx('pon', { pitch: -3 }); },
  };
  /** Real ones watch the paper ones, and cannot help it: the frogs copy the frog, Tegami copies the fox, half a second late. */
  private copy(p: Play): void {
    const q = p.plan; if (!q) return; const has = (id: ActorId): boolean => q.agents.some((a) => a.id === id), v0 = q.verb;
    if (has('kaeru')) { const a = ({ taberu: 'gulp', miru: 'look', neru: 'yawn', odoru: 'joy', noru: 'highfive', suki: 'friends' } as Record<string, Parameters<Frog['play']>[0]>)[v0]; if (a) this.ctx.after(0.9, () => { this.c.frogs.forEach((f, i) => { this.ctx.after(i * 0.12, () => { void f.play(a); }); }); }); }
    if (has('kitsune')) { const a = ({ taberu: 'eat', miru: 'look', neru: 'yawn', odoru: 'joy', noru: 'leap', yomu: 'tilt', suki: 'listen', oikakeru: 'joy', kakureru: 'shiver' } as Record<string, Parameters<Stage['fox']['do']>[0]>)[v0]; if (a) this.ctx.after(1.5, () => { void this.g.fox.do(a); }); }
  }
  /** The dark minute: no music, only water. */
  private water(): void { audio.scene(null); audio.loop('insects', 0); audio.loop('crowd', 0); audio.loop('river', 0.4); audio.hush(1, 2.5); }
  private music(): void { audio.hush(1, 1); audio.scene('theatre', { layers: this.ctx.namedCount, of: this.ctx.def.words?.length ?? 1 }); audio.loop('insects', 0.35); audio.loop('river', 0.3); }
  private react(r: Reaction, k: number): void {
    const { crowd, frogs, kachi } = this.c, all = (a: Parameters<Frog['play']>[0], s = 1): void => { frogs.forEach((f, i) => { this.ctx.after(i * 0.07, () => { void f.play(a, { speed: s }); }); }); };
    if (r !== 'none') crowd.react(r, k);
    { const h = this.c.hand, a = ({ laugh: 'shrug', cry: 'wag', clap: 'five', aww: 'twitch', gasp: 'crack', what: 'shrug', dance: 'wave' } as Record<string, Parameters<Hand['play']>[0]>)[r]; if (a && h.visible) this.ctx.after(0.35, () => { void h.play(a); }); }
    switch (r) {
      case 'laugh': all('laugh'); audio.sfx('laugh', { gain: 0.5 * k }); break;
      case 'gasp': all('gasp'); audio.sfx('breathe', { gain: 0.5, pitch: 5 }); break;
      case 'cry': frogs.forEach((f) => f.settle('weep')); this.ctx.after(2.8, () => { frogs.forEach((f) => f.settle('sit')); }); break;
      case 'aww': all('look'); break; case 'clap': all('clap'); audio.sfx('clap', { gain: 0.5 }); break;
      case 'dance': frogs.forEach((f, i) => { f.phase = i * 0.33; f.settle('cheer'); }); kachi.settle('groove'); this.ctx.after(5.5, () => { frogs.forEach((f) => f.settle('sit')); kachi.settle('stand'); }); break;
      case 'yawn': all('yawn'); break; case 'duck': all('surprise'); break; case 'moon': all('turn'); break; case 'what': all('look'); break; case 'candy': all('sip'); break; case 'spoons': all('gulp'); break;
      default: break;
    }
  }
  /** What the stage does to its moon happens to the real one. */
  private bitten(n: number): void {
    const { heaven, river } = this.c; heaven.bites.n = n; if (n === 0) { heaven.moon.eye = 0; heaven.moon.scared = 0; if (this.hour === 'dark' && this.step >= 6) void this.relight(); return; }
    heaven.moon.eye = 1.3; heaven.moon.scared = n > 1 ? 1 : 0; heaven.moon.knock(0.5);
    const k = 1 - n / 3; void this.ctx.tween(0.25, (u) => { heaven.light = heaven.light + (0.9 * k - heaven.light) * u; river.moon = heaven.light; });
    if (n === 2) this.ctx.after(0.7, () => { this.g.keep('bite'); });
    if (n < 3) void this.mood({ ...NIGHT, light: n === 1 ? '#4a638f' : '#334772', shade: n === 1 ? '#1c2b4b' : '#15203b' }, 0.3); else this.blackout();
  }
  /** The third bite: every light goes out in the middle of a bar. */
  private blackout(): void {
    const { heaven, river, crowd, t } = this.c; this.hour = 'dark'; void this.mood(DARK, 0.35); heaven.light = 0; river.moon = 0; river.warm = 0; heaven.moon.hide(); audio.hush(0, 0.06); audio.sfx('snuff', { gain: 0.8, pitch: -6 }); this.ctx.after(1.5, () => { this.water(); });
    void this.ctx.tween(0.35, (k) => { t.lamps = 1 - k; crowd.lamps = Math.max(0.35, 1 - k); }); heaven.stars = 0.15;
  }
  /** After the story: a hiccup, and it is back. */
  private async relight(): Promise<void> { const { heaven, river, t, crowd } = this.c; this.hour = 'night'; heaven.moon.show(); heaven.moon.snap(); this.music(); void this.mood(MOONLIT, 0.8); heaven.stars = 1; await this.ctx.tween(0.7, (k) => { heaven.light = k; river.moon = k; t.lamps = k; crowd.lamps = k; river.warm = k; }); }

  private wire(): void {
    const { ctx, g } = this, { t, frogs } = this.c;
    // the beam: three hooks that behave like one
    const hooks = [0, 1, 2].map((i) => this.target(`tag:stage/beam${i}`, () => t.cards.mid(i, v), t.cards.size(i), () => this.beam[i], (s) => this.hang(i, s), () => { this.unhang(i); }));
    // Her leaves lie at the lower edge only while the evening asks for one. At all other times the words of the play need that room: the ledge under them is exactly there.
    { const all = g.lying.bind(g); g.lying = (most) => this.lies(all, most); }
    // where a leaf is missing: one place at a time, the next free one over the stage, or the frame
    for (let i = 0; i < 4; i++) { const q = t.cards.mid(i, new Vector3()), n = t.cards.size(i); this.empty.push(g.sheets.add({ at: [q.x, q.y + n * 0.44, q.z + (i === STAND ? 0.10 : 0.06)], shape: EMPTY, size: n * 0.98, visible: false, face: i !== STAND, ...(i === STAND ? { yaw: -WING_YAW } : {}) } as never)); }
    // The trees that are only pencilled ask louder than the empty hooks over them: a leaf brought there goes up to a hook and means the same. (Jonas lost a minute and a half: "everything pulls you to the dotted trees".)
    for (const [i, x] of [2.55, -2.75, -0.10].entries()) {
      const hook = (): number => Math.max(0, freeHook(this.beam)), here = (): boolean => this.hands && this.planned(this.list()).includes(`?${i + 1}`), hung = (item: string): boolean => { const s = game.bag.glyph(item); if (!s || !here()) return false; game.hold(null); void this.hang(hook(), s); return true; };
      ctx.interact({ id: `pencil${i + 1}`, at: [x, 3.2, -2.2], r: 1.2, remote: true, quiet: true, priority: 0.08, when: here, given: hung, use: () => { const held = game.held(); if (!held || !hung(held)) void g.choose(hooks[hook()]); } });
    }
    // Whoever clicks a puppet (or the moon) means its word: it hops, says who it is, and its word under the stage swings.
    for (const id of ['neko', 'sakana', 'tsuki'] as const) {
      const at = new Vector3(0, -9, 0), here = (): boolean => this.hands && !t.playing && t.rail.open && this.step >= 3 && this.step !== 5 && t.show.cuts.get(id)?.visible === true; ctx.onUpdate(() => { const c = t.show.cuts.get(id); if (c?.visible) at.set(c.x, 1.72 + c.y + c.def.h * 0.5, 0.2); });
      ctx.interact({ id: `puppet:${id}`, at: { pos: at }, lift: 0, r: 0.75, remote: true, quiet: true, priority: 0.12, when: here, use: () => { const c = t.show.cuts.get(id), v0 = TRAITS[id].voice; if (!c) return; c.bump(0.9); t.show.sfx(v0.s, { at: c, ...(v0.p !== undefined ? { pitch: v0.p } : {}), ...(v0.who ? { who: v0.who } : {}) }); t.rail.jolt(id); } });
    }
    // In the dark the one who has eaten the moon glows, and the ribbon speaks of the moon: a finger there, and it hiccups light.
    { const at = new Vector3(0, -9, 0); ctx.onUpdate(() => { const e = this.home ? t.show.eater : null; if (e) at.set(e.x, 2.45, 0.2); }); ctx.interact({ id: 'inside', at: { pos: at }, lift: 0, r: 0.85, remote: true, quiet: true, priority: 0.05, when: () => this.home && this.hands && !this.frogBusy && !!t.show.eater, use: () => { this.hiccup(); } }); }
    // the stand
    this.target('tag:stage/stand', () => t.cards.mid(STAND, v), t.cards.size(STAND), () => t.cards.char(STAND) || null, (s) => this.onStand(s), () => { t.cards.down(STAND); g.mark('stand', ''); }, () => { if (t.cards.char(STAND) !== '来' || this.step < 8) return false; void this.next(); return true; });
    t.moved = (row) => { g.mark('row', row.map((x) => x ?? '').join(',')); this.plays(); };
    t.before = (p) => this.before(p); t.done = (p) => this.after(p);
    // the little Hand is the stagehand
    t.pulling = (open) => { const h = this.c.hand; if (!h.visible) return; h.settle('open'); void h.play(open ? 'wave' : 'squeeze'); };
    // whoever fingers the words while a play is on: the whole front row turns round to her
    // (in the dark the three hooks glow and wait for three frogs, not for her finger: then the frogs show their bellies once more)
    t.rail.hush = (hook) => { if (this.home && hook !== undefined) { frogs.forEach((f, i) => { if (this.where[i] === null) void f.play('belly'); }); return { say: 'not.2-3.frogs', stay: true }; } if (!t.playing) return null; for (const f of frogs) f.regard(ctx.player, 1.7); audio.sfx('ribbit', { gain: 0.3, pitch: -7 }); return true; };
    // the front row, when it has something to say
    frogs.forEach((f, i) => { ctx.interact({ id: `asks:${i}`, at: { pos: f.pos }, lift: 0.45, r: 0.62, remote: true, priority: 0.4, sign: f.sign, when: () => this.encore !== null && !this.c.t.playing, use: () => { this.shout(); } }); }); // what did they say?
    frogs.forEach((f, i) => { ctx.interact({ id: `frog:${['ka', 'e', 'ru'][i]}`, at: { pos: f.pos }, lift: 0.45, r: 0.62, remote: true, priority: 0.5, sign: f.sign, when: () => this.home && this.hands, use: () => { void this.tapFrog(i); } }); });
    // the chest of drawers
    DRAWERS.forEach((d, i) => { const at = drawerAt(i); ctx.interact({ id: `drawer:${d}`, at: { position: new Vector3(at[0], at[1], at[2]) }, r: 0.36, remote: true, priority: 0.3, when: () => this.step >= 8 && t.rail.open, use: () => { this.open(d); } }); });
    // two old drawers in the right door: かく has a brush in it, よむ the two lines he always reads
    const old = (id: string, sign: string, y: number, from: number, use: () => void | Promise<void>): void => { const at = onWing(1, 0, y - 3.62, 0.2); ctx.interact({ id: `drawer:${id}`, at: { position: new Vector3(at[0], at[1], at[2]) }, r: 0.62, remote: true, priority: 0.25, sign, when: () => this.step >= from && t.rail.open && !t.playing, use }); };
    old('yomu', 'よむ', 2.02, 8, async () => { audio.sfx('tray', { pan: 0.7 }); void this.c.kachi.play('proclaim'); await this.say('ka.love'); });
    old('kaku', 'かく', 2.94, 8, async () => { audio.sfx('tray', { pan: 0.7 }); void this.say('ka.kaku'); const a = await game.ui.chooseLeaf({ leaves: game.leaves(), at: [6.6, 3.2, 1.2], purpose: 'set' }); if (!a || !('leaf' in a)) return; const sign = game.bag.glyph(a.leaf); if (!sign) return; const i = Math.max(0, freeHook(this.beam)); await g.brush(sign, { at: [0, 6.5, 0.6], size: 0.8 }); await this.hang(i, sign); });
    // What is there for later does not play dead: it rattles, the little Hand wags a finger, and Kachi says once more what he is waiting for.
    const later = (id: string, at: V3, r: number, when: () => boolean, sound: Sfx, use?: () => void): void => { ctx.interact({ id: `later:${id}`, at: { position: new Vector3(at[0], at[1], at[2]) }, r, remote: true, quiet: true, priority: -0.2, when: () => when() && this.hands && !t.playing, use: async () => { audio.sfx(sound, { gain: 0.6, pan: Math.max(-0.7, Math.min(0.7, at[0] / 8)) }); if (this.c.hand.visible) void this.c.hand.play('wag'); if (id.startsWith('cord')) t.rail.cord.v = -10; if (use) use(); else { await ctx.wait(0.5); this.missing(); } } }); };
    for (const y of [2.32, 3.4, 4.35]) later(`cord:${y}`, [5.02, y, 0.44], y < 3 ? 0.62 : 0.42, () => !t.rail.open && (this.step >= 4 || g.is('open3')), 'creak');
    for (const [id, y] of [['yomu', 2.02], ['kaku', 2.94]] as const) later(id, onWing(1, 0, y - 3.62, 0.2), 0.62, () => (this.step > 2 || g.is('gift')) && this.step < 8 && !this.blank, 'tray', () => { /* it rattles, that is all */ });
    ctx.interact({ id: 'kachi.wish', at: this.c.kachi, lift: 0.9, r: 0.7, remote: true, quiet: true, priority: -0.1, when: () => this.hands && !t.playing && this.step !== 5, use: async () => { if (this.asleep) { void this.say({ text: 'ぐう…', romaji: 'guu…' }, 0.8); return; } if (this.step >= 1 && this.step <= 4) this.missing(); else { void this.c.kachi.play('proclaim'); await this.say('ka.love'); } } });
    const stops: Interactable[] = [t.pulls]; for (const id of ['tag:stage/stand', 'tag:stage/beam0', 'tag:stage/beam1', 'tag:stage/beam2', 'frog:ka', 'frog:e', 'frog:ru', ...DRAWERS.map((d) => `drawer:${d}`), 'drawer:kaku', 'drawer:yomu']) { const it = ctx.items.get(id); if (it) stops.push(it); } t.rail.extra = stops;
    ctx.interact({ id: 'exit', at: { position: new Vector3(AT.road[0] + 0.5, 0.2, AT.road[2]) }, r: 1.9, remote: true, priority: 0.2, when: () => this.step >= 8 && t.rail.open, use: () => this.leave() });
    ctx.zone([[AT.road[0] - 0.7, AT.road[2] - 1.5], [AT.road[0] + 2, AT.road[2] - 1.5], [AT.road[0] + 2, AT.road[2] + 1.5], [AT.road[0] - 0.7, AT.road[2] + 1.5]], { enter: () => { if (this.step >= 8 && t.rail.open) void this.leave(); } }); // walking there is enough
    // To the right of the stage the picture opens up: there lies the road, and the fox sits beside it. (From close by it was beyond the edge, and nobody without keys got away from here.)
    const wide = (on: boolean) => (): void => { if (this.step >= 8 && t.rail.open && !t.playing) void ctx.cam.play(on ? 'main' : 'rail', 1.6); };
    ctx.zone([[7.2, -8], [15, -8], [15, 5], [7.2, 5]], { enter: wide(true), leave: wide(false) });
    ctx.zone([[-20, -4], [-8.2, -4], [-8.2, 9.5], [-20, 9.5]], { enter: wide(true), leave: wide(false) }); // and on the left bank: from close by she was outside, under the two buttons
  }
  /** One place that takes picture leaves. */
  private target(id: string, at: () => Vector3, size: number, now: () => string | null, take: (sign: string) => void | Promise<void>, back: () => void, touch?: () => boolean): Target {
    const g = this.g, pos = new Vector3().copy(at());
    const t: Target = { id, pos, size, cord: 0, r: 0.72, purpose: 'set', only: undefined as never, not: () => { const i = Number(id.slice(-1)); if (Number.isInteger(i) && this.beam[i] && this.step > 1) { this.c.t.cards.nod(i); audio.sfx('leaf', { gain: 0.5 }); return true; } return false; }, beckon: (on: boolean) => { this.empty[id.endsWith('stand') ? STAND : Number(id.slice(-1))]?.beckon(on); }, preview: (sign: string) => { this.empty[id.endsWith('stand') ? STAND : Number(id.slice(-1))]?.set({ glyph: sign, shape: sign ? LEAF : EMPTY }); }, knot: () => { at(); return [v.x, v.y + size / 2, v.z + 0.06]; }, active: () => this.hands && (id.endsWith('stand') ? this.asksWho || this.step >= 8 : this.asksWhat || this.step >= 8), text: () => now() ?? '', current: () => { const s = now(); return s && game.bag.has(s) ? s : null; }, take: (item, sheet) => { sheet.free(); void take(game.bag.glyph(item) || item); }, back,
      touch: () => { if (touch?.()) return; void g.choose(t); } };
    delete (t as { only?: unknown }).only; return g.addTarget(t);
  }

  /** The stage wants a picture now: his wood, or the night. Everything else over the stage sleeps. */
  private get asksWhat(): boolean { return this.step === 1 || (this.step === 4 && this.hour !== 'night'); }
  /** The frame in the door wants a name now: come, or the moon. */
  private get asksWho(): boolean { const g = this.g; return (this.step === 2 && g.is('gift') && !g.is('fish')) || (this.step === 4 && this.hour === 'night' && g.is('night') && !g.is('moon') && !this.dusk); }
  /** What lies in her hand at this moment of the evening: the three times of day that he has just given her, else what the place thinks of (never the right one alone: which one it is, is hers to find). What hangs over the stage or in the door is not in her hand any more, but of trees she has as many as she likes. */
  private lies(all: (most?: number) => LeafView[], most?: number): LeafView[] {
    if (!this.hands) return []; const s = this.step, love = s === 6 && !this.g.is('love'), few = s === 4 && this.asksWhat ? '朝雪夜' : '', hangs = (c: string): boolean => c !== '木' && (this.beam.includes(c) || this.c.t.cards.char(STAND) === c);
    return few ? game.leaves().filter((l) => l.glyph !== '' && few.includes(l.glyph) && !hangs(l.glyph)) : this.asksWhat || this.asksWho || love ? all(most).filter((l) => !hangs(l.glyph)) : [];
  }
  /** An outline where the next leaf belongs, one at a time. */
  gapAt(i: number): boolean { const t = this.c.t; return !t.playing && (i === STAND ? this.asksWho && !t.cards.char(STAND) && !this.calling : this.asksWhat && i === freeHook(this.beam)); }
  /** The first frame over the stage is needed now, or in a moment: whoever sits in it (a2s3.flame.ts) moves up to the roof. */
  get needsFirst(): boolean { return (this.hands && this.gapAt(0)) || (this.step === 3 && this.g.is('other')); }
  private gaps(): void { for (let i = 0; i < 4; i++) { const q = this.empty[i], on = this.hands && this.gapAt(i); if (q && q.visible !== on) { q.grow = on ? 0.01 : 0; q.touch(); if (on) void q.growTo(1, 0.5); } } }
  /** What the house has at this moment of the evening. */
  private parts(): Part[] { const s = this.step, g = this.g, l: Part[] = []; if (s > 2 || g.is('gift')) l.push('frame'); if (s > 3 || g.is('open3') || g.is('old')) l.push('cord'); if (s > 5) l.push('script'); if (s > 6 || (s === 6 && g.is('love'))) l.push('kaku'); if (s > 7) l.push('yomu', 'chest'); return l; }

  // ───────────────────────────────────────────────────────────────── voices
  private say(line: string | { text: string; romaji?: string }, hold?: number): Promise<void> { return (line === 'ka.love' ? this.kaLong : this.ka).say(line, hold !== undefined ? { hold } : {}); }
  /** The front row calls out what it sees, and the leaf in her bag learns how it sounds. */
  private call(sign: string): void { const c = CALL[sign]; if (!c) return; void this.row.say({ text: c[0], romaji: c[1] }, { now: true, hold: 1.1 }); this.g.sound(sign, 'crowd'); }
  private word(w: string, at: V3): void { void this.ctx.name(w, at, { seconds: 1.6, reach: w === '来' ? 26 : 9 }); this.g.confirm(w, 'stage', { at: [at[0], at[1] + 0.9, at[2]] }); audio.cue('word'); }

  // ───────────────────────────────────────────────────────────────── the beam: when and where
  private list(): string[] { return this.beam.filter((x): x is string => !!x); }
  private saveBeam(): void { this.g.mark('beam', this.beam.map((x) => x ?? '_').join('')); }
  /** While he is waiting for his wood: the places where trees belong are pencilled on the back wall, and every tree that comes up stands on one of them. */
  private planned(l: readonly string[]): string[] { if (this.step !== 1) return []; const n = l.includes('森') ? 3 : l.includes('林') ? 2 : l.includes('木') || l.includes('休') ? 1 : 0; return ['?1', '?2', '?3'].slice(n); }
  private picture(now = false): void { const l = this.list(), t = this.c.t; t.picture([...l, ...this.planned(l)], now); this.c.glows.set(this.fireGlow, 3.1, 1.72 + 0.7, -1.3, 2.2, l.includes('火') || l.includes('炎') ? 0.55 : 0, 1, 0.55, 0.2); this.weather(); }
  private weather(): void { if (this.step < 4 && !this.g.is('night')) return; const l = this.list(); const a = this.air, b = { snowfall: l.includes('雪') ? 0.6 : 0, rain: l.includes('雨') ? 0.6 : 0, petals: l.includes('花') ? 0.6 : 0 }; if (a.snowfall === b.snowfall && a.rain === b.rain && a.petals === b.petals) return; Object.assign(a, b); void this.mood(null, 1.2); }
  /** A picture goes up. `who`: her hand, or Kachi's. */
  async hang(i: number, sign: string, who: 'her' | 'kachi' = 'her'): Promise<void> {
    const { t } = this.c, b = this.beam; this.lock++; this.g.progress();
    try {
      if (this.asleep && who === 'her' && '木林森'.includes(sign)) { await this.wake(); if (sign !== '木') { await this.grow(sign); return; } }
      const free = freeHook(b), at = b[i] || free < 0 ? i : free; // where she has put it, there it hangs; what it contradicts falls down beside it
      for (const j of pushed(b, sign)) { b[j] = null; t.cards.down(j); }
      b[at] = sign; t.cards.hang(at, sign); audio.sfx('hang', { pan: (at - 1) * 0.4 });
      if (sign === '人') await this.manComes();
      let m = melt(b);
      if (m && MELTS.has(m.char)) {
        await this.ctx.wait(0.35);
        while (m && MELTS.has(m.char)) { const [p, q] = m.from; audio.sfx('fuse'); t.cards.nod(p, -1); t.cards.nod(q, 1); await this.ctx.wait(0.22); b[p] = b[q] = null; for (const x of [p, q]) if (x !== m.at) t.cards.down(x); b[m.at] = m.char; t.cards.swap(m.at, m.char); game.bag.add(m.char, game.placeId(this.ctx)); sign = m.char; m = melt(b); }
      }
      if (who === 'her') { const pan = (at - 1) * 0.4; if (this.step === 1 && '木林森'.includes(sign)) audio.yes(sign === '森' ? 2 : 1, 2, { pan }); else if (this.step === 4 && sign === '夜') audio.yes(1, 1, { pan }); }
      this.g.saw(sign, 'scenery'); this.picture(); this.saveBeam(); await this.shown(sign, who);
    } finally { this.lock--; }
  }
  private unhang(i: number): void { const c = this.beam[i]; if (!c) return; this.beam[i] = null; this.c.t.cards.down(i); audio.sfx('unhang'); this.picture(); this.saveBeam(); if (c === '人' || c === '休') this.manGoes(); if (c === '休' && this.asleep) { this.sleep(false); this.ctx.after(1.4, () => { this.wish(); }); } }
  /** What a new picture means for the house and for the world outside. */
  private async shown(sign: string, who: 'her' | 'kachi'): Promise<void> {
    const { crowd } = this.c;
    if (sign === '休') { this.sleep(true); return; }
    if (this.asleep) { await this.ctx.wait(0.8); return; }                              // fire, rain, a mountain: they sleep through all of it
    if (this.step !== 5 && ['雪', '月', '花'].every((c) => this.beam.includes(c))) { await this.snowMoonFlowers(); return; }
    this.ctx.after(0.35, () => { this.call(sign); });
    if (sign === '雪' && who === 'her') { this.ctx.after(1.6, () => { if (this.beam.includes('雪') && !this.asleep) { void this.c.kachi.play('shiver'); audio.sfx('sneeze', { pitch: -3 }); } }); } // she has made it snow, and somebody minds
    if (sign === '朝' && !this.g.is('night') && who === 'her') this.ctx.after(0.7, () => { this.react('yawn', 1); audio.sfx('crow', { gain: 0.3, pitch: 3 }); }); // morning: everybody yawns, and nobody new is about
    if (sign === '明') { audio.sfx('chime', { pitch: 7 }); crowd.react('duck'); this.c.frogs.forEach((f) => { void f.play('surprise'); }); await this.ctx.wait(1.2); return; }
    if (this.step === 1 && who === 'her') this.ctx.after(1.5, () => { if (!'木林森'.includes(sign)) { this.react('what', 1); this.ctx.after(0.7, () => { this.wish(); }); } else if (!this.beam.includes('森')) this.react('clap', 0.5); }); // pretty, but not what he meant; or: half of it
    if (sign === '雷') { crowd.react('duck'); this.ctx.cam.shake(0.05, 0.6); audio.sfx('drum', { pitch: -6 }); return; }
    if (this.step === 5) { if (sign === '火' || sign === '炎') void crowd.fewComeBack(); return; }                                                        // no card brings the light back. A paper fire helps a little
    if (sign === '夜') { await this.nightfall(); return; }
    if (sign === '朝' && this.g.is('night')) { if (!this.ctx.named('朝')) this.word('朝', [-2.6, 6.4, 1]); await this.morning(); return; } // it was dark, and now it is not: nobody has to tell her what that sign means
    if ((sign === '日' || sign === '明') && this.g.is('night') && who === 'her') { await this.morning(); return; }
    if (this.rainAndSun()) { void this.foxWedding(); }
  }
  private rainAndSun(): boolean { const b = this.beam; return b.includes('雨') && (b.includes('日') || b.includes('朝')) && this.c.t.show.cuts.get('kitsune')?.visible === true; }
  /** 雪月花: nobody calls out anything. */
  private async snowMoonFlowers(): Promise<void> { const { kachi, frogs, nagi } = this.c; this.g.once('setsugekka', () => { audio.cue('secret'); }); audio.hush(0.35, 1); kachi.settle('longing'); frogs.forEach((f) => f.settle('moon')); nagi.settle('ride'); await this.ctx.wait(2.2); this.g.keep('three'); await this.ctx.wait(2.8); audio.hush(1, 2); kachi.settle('stand'); frogs.forEach((f) => f.settle('sit')); }
  /** Sun and rain together: somewhere foxes are getting married. */
private async foxWedding(): Promise<void> { if (this.c.t.playing) return; this.g.once('wedding', () => { audio.cue('secret'); }); void this.ctx.wait(6.5).then(() => { this.g.keep('wedding', 'wedding', { at: [FRAME.at[0], FRAME.at[1], FRAME.at[2]], r: 2.6 }); }); await this.c.t.wedding(); }

  // ───────────────────────────────────────────────────────────────── K1: the wood
  private wishes = 0;
  /** What Kachi wants, without a word of it being known: he spreads his arms at the stage, says it, and the pencilled places give a jerk. */
  private wish(): void {
    if (this.step !== 1 || this.asleep || this.lock || this.beam.includes('森')) return; const { kachi, t } = this.c;
    void kachi.play('begin'); void this.say({ text: 'もり…？', romaji: 'mori…?' }, 1.0); this.ctx.after(0.5, () => { t.set.beg(); audio.sfx('tok', { pitch: 4, gain: 0.5 }); }); this.wishes++;
  }
  private sleep(on: boolean): void {
    const { crowd, frogs, kachi } = this.c; this.asleep = on; crowd.sleep(on);
    if (on) { void this.ctx.cam.play('main', 4.5); this.c.hand.settle('rest'); audio.hush(0.15, 1.2); void this.row.say('fr.yasumi', { now: true, hold: 2 }); this.g.sound('休', 'crowd'); frogs.forEach((f, i) => { this.ctx.after(0.2 + i * 0.35, () => { if (this.asleep) f.settle('snooze'); }); }); this.ctx.after(0.8, () => { if (this.asleep) kachi.settle('sleep'); }); void this.g.fox.sleep([3.4, 0, 2.9]); this.snore(); } else { this.c.hand.settle('open'); void this.c.hand.play('crack'); audio.hush(1, 0.3); frogs.forEach((f) => { f.settle('sit'); void f.play('wake'); }); kachi.settle('stand'); void kachi.play('surprise'); this.g.fox.follow(); }
  }
  private snores = 0;
  private snore(): void { if (!this.asleep) return; if (this.snores++ % 3 === 1) void (this.snores % 2 ? this.ka : this.row).say({ text: 'ぐう… ぐう…', romaji: 'guu… guu…' }, { now: true, hold: 1.0 }); audio.sfx('snore', { gain: 0.32, pan: Math.random() * 1.6 - 0.8, pitch: Math.floor(Math.random() * 7) - 3 }); this.ctx.after(1.9 + Math.random(), () => { this.snore(); }); }
  private async manComes(): Promise<void> { const m = this.c.t.set.man, s = this.c.t.show; m.reset(); m.set(-6.4, 0, -1.2); m.dir = 1; m.snap(); m.show(); this.ctx.after(0.3, () => { this.call('人'); }); await s.walk(m, MAN_X, { speed: 1.5 }); m.lean = 0.16; m.look(0, -1); s.sfx('hang', { at: m }); m.asleep = true; await this.ctx.wait(0.25); }
  private manGoes(): void { const m = this.c.t.set.man, s = this.c.t.show; if (!m.visible) return; m.asleep = false; m.lean = 0; void s.hop(m, m.x, 0, 0.3, 0.3).then(() => s.walk(m, 6.6, { speed: 1.4 })).then(() => { m.hide(); }); }
  /** The sleeper takes his hat and leaves; a tree stays where he leaned. */
  private async wake(): Promise<void> {
    const { t } = this.c, b = this.beam, at = b.indexOf('休'); if (at >= 0) { audio.sfx('split'); t.cards.swap(at, '木'); b[at] = '木'; } this.manGoes(); this.sleep(false); await this.ctx.wait(0.7);
  }
  /** She hangs a whole grove or a wood at once: the trees still come up one by one, and every name is called. */
  private async grow(sign: string): Promise<void> {
    const { t } = this.c, b = this.beam; b.fill(null); for (const i of [0, 2]) t.cards.down(i); const steps = sign === '林' ? ['林'] : ['林', '森'];
    for (const s of steps) { b[1] = s; t.cards.swap(1, s); audio.sfx('fuse'); this.picture(); this.call(s); await this.ctx.wait(1.3); } this.saveBeam();
  }

  /** He hangs up one tree himself, and a paper tree unfolds: that is the whole rule. Two more are only drawn. */
  private async wood(): Promise<void> {
    const { kachi, t } = this.c, { ctx, g } = this;
    if (!this.beam.some((x) => x)) { this.rest(1.8); this.picture(); void kachi.play('drawer', { speed: 2 }); audio.sfx('tray'); await ctx.wait(0.5); await this.hang(1, '木', 'kachi'); ctx.after(0.9, () => { this.wish(); }); }
    else if (this.beam.includes('休')) { this.asleep = false; const m = t.set.man; m.set(MAN_X, 0, -1.2); m.lean = 0.16; m.asleep = true; m.show(); m.snap(); this.sleep(true); }
    this.hands = true; g.mark('open1'); const trees = (): number => (this.beam.includes('森') ? 3 : this.beam.includes('林') ? 2 : 1); g.show('stage', { leaf: '木', to: 'tag:stage/beam2', until: () => trees() > 1 || this.step !== 1, after: 1.4 });
    await ctx.until(() => this.beam.includes('森') && !this.lock); this.hands = false; this.step = 2; g.mark('forest'); this.react('clap', 1); void kachi.play('joy'); g.fox.cheer(); await ctx.wait(0.7);
  }

  // ───────────────────────────────────────────────────────────────── K1b: one real ray of sun, a door, and 来
  private async cards(): Promise<void> {
    const { kachi, frogs, heaven, t } = this.c, { ctx, g } = this;
    if (!g.is('gift')) { // a paper sun, and a real one finds the stage; the right door swings open, with an empty frame in it; and he has the leaf for it
      await this.hang(2, '日', 'kachi'); audio.sfx('chime', { gain: 0.5 }); frogs.forEach((f) => f.settle('moon')); void ctx.tween(1.6, (k) => { heaven.sunbeam = k; }).then(() => ctx.wait(1.2)).then(() => { frogs.forEach((f) => f.settle('sit')); return ctx.tween(3, (k) => { heaven.sunbeam = Math.max(0, heaven.sunbeam * (1 - k * 0.6)); }); });
      await ctx.wait(0.5); void t.grow('frame', 0.9); await ctx.wait(0.8); void kachi.play('give'); if (!game.bag.has('来')) g.take('来', [AT.kachi[0] + 0.6, 1.6, AT.kachi[2] + 0.75]); g.saw('来', 'drawer'); g.mark('gift'); await ctx.wait(0.5);
    }
    this.hands = true; g.mark('open2'); g.progress();
    await ctx.until(() => g.is('cat') && g.is('fish') && !this.calling); game.hold(null); this.step = 3;
  }
  /** Something is on the stand: only 来 means anything there. */
  private async onStand(sign: string): Promise<void> {
    const { t } = this.c, g = this.g, { ctx } = this; t.cards.hang(STAND, sign); audio.sfx('hang', { pan: 0.7 }); g.progress();
    // At night she calls the moon by its name: whoever is announced comes.
    if (sign === '月' && this.hour === 'night' && !g.is('moon') && !this.calling && !t.playing) { this.calling = true; audio.yes(1, 1, { pan: 0.6 }); try { await ctx.wait(0.35); g.mark('called'); await this.moonComes(); } finally { this.calling = false; } return; }
    if (sign !== '来') { this.lock++; if (this.step === 2) this.shy = 9; this.react('lean', 1); await ctx.wait(0.6); audio.sfx('no', { pan: 0.6 }); this.react(sign === '好' ? 'aww' : 'what', 1); t.cards.nod(STAND); await ctx.wait(0.6); t.cards.down(STAND); audio.sfx('unhang', { pan: 0.7 }); this.lock--; if (this.hour === 'night') this.shy = 2.4; this.missing(sign); this.missed(); return; }
    g.saw('来', 'stand'); if (this.step === 2) audio.yes(1, 1, { pan: 0.6 }); if (!ctx.named('来')) { void ctx.name('来', AT.stand as unknown as V3, { seconds: 2.6, reach: 24 }); audio.cue('colour'); audio.sfx('flood', { gain: 0.8 }); g.confirm('来', 'stand', { at: [7.3, 5.6, 1.2] }); }
    g.mark('stand', '来'); await ctx.wait(0.35); await this.next();
  }
  /** A leaf that is not it falls off, the rope has nothing to do yet, a drawer is stuck: nobody says "wrong", but everybody looks at what is missing, and that moves. (Jonas: "three wrong things and not one word about why": the one place where he would have closed the game.) */
  private missing(sign = ''): void {
    const { t, frogs, kachi } = this.c, all = (a: Parameters<Frog['play']>[0]): void => { frogs.forEach((f, i) => { this.ctx.after(i * 0.09, () => { void f.play(a); }); }); }; void sign;
    if (this.step === 1) { this.wish(); return; }
    if (this.step === 2) { this.shy = 0; this.waitT = 0.2; all('handOut'); void kachi.play('begin'); audio.sfx('ribbit', { gain: 0.35, pitch: 4 }); return; }                 // somebody waits in the wings and looks out, and three hands ask for it: come!
    if (this.step === 3) { for (const id of ['ga', 'o']) t.rail.jolt(id); void t.tease(); all('turn'); void kachi.play('scratch'); audio.sfx('tok', { gain: 0.5, pitch: 5 }); return; } // the two small round words: they jerk, and the lamp and the hook try it out
    if (this.step === 4 && this.hour !== 'night') { const i = this.beam.findIndex((c) => c === '日' || c === '朝' || c === '明'); if (i >= 0) t.cards.nod(i, 1.8); frogs.forEach((f) => { f.settle('moon'); }); this.ctx.after(2.2, () => { frogs.forEach((f) => { if (this.step === 4) f.settle('sit'); }); }); audio.sfx('tok', { gain: 0.5, pitch: 5 }); // it is day: everybody looks up at the card that says so,
      const h = this.hour; void this.ctx.mood.to({ ...NIGHT, ...this.air }, 0.8); this.ctx.after(1.9, () => { if (this.step === 4 && this.hour === h) void this.mood(null, 1.1); }); } // and for a moment the evening tries it out
  }
  /** The second time something falls off, the fox comes by itself, as soon as everybody has looked; the third time it draws what is on the right leaf. */
  private misses = { step: 0, n: 0 };
  private missed(): void { const s = this.step, m = this.misses; if (m.step !== s) { m.step = s; m.n = 0; } if (++m.n >= 2) this.ctx.after(3.6, () => { if (this.step === s && this.hands && !this.c.t.playing) this.g.offer(); }); }
  private calling = false;
  private peeper: Cut | null = null; private peepT = 0; private shy = 0;
  /** It is night, and somebody has been waiting for that: the paper moon looks in from above, sees the frame in the door, and hides again. Any other word than "come" makes it duck. */
  private peep(dt: number): void {
    const { t } = this.c, g = this.g, on = this.step === 4 && this.hour === 'night' && this.hands && !this.dusk && g.is('night') && !g.is('moon') && !this.calling && !t.playing; this.shy = Math.max(0, this.shy - dt);
    if (!on && !this.peeper?.visible) return; const m = (this.peeper ??= t.show.extra('tsuki')); if (on && !m.visible) { m.size = 1; m.z = -1.0; m.set(PEEP[0], PEEP[1]); m.snap(); m.show(); this.peepT = 0; }
    this.peepT += dt; const u = this.peepT % 5.4, k = on && this.shy <= 0 && this.peepT > 0.6 ? ease.soft(Math.min(1, u / 0.9)) * (1 - ease.soft(Math.max(0, Math.min(1, (u - 4.0) / 0.5)))) : 0;
    m.y += (PEEP[1] - (PEEP[1] - PEEP[2]) * k - m.y) * (1 - Math.exp(-dt * 8)); m.eye = 1; m.look(1, -0.5); if (on && k > 0.5 && !this.seenPeep) { this.seenPeep = true; audio.sfx('chime', { gain: 0.3, pitch: 5 }); this.react('moon', 0.7); }
    if (!on && m.y > PEEP[1] - 0.1) m.hide();
  }
  private seenPeep = false; private dusk = false;
  /** The stage is ready and two actors wait in the wings: the next one looks round the edge, sees the frame in the door, and draws back. Any word that is not "come" makes it duck. (Without that 来 was one leaf in three, found by trying.) */
  private readonly waits: Partial<Record<'neko' | 'sakana', Cut>> = {}; private waitT = 0;
  private wings(dt: number): void {
    const { t } = this.c, g = this.g, on = this.step === 2 && this.hands && !this.calling && !t.playing && this.hour === 'day', who = !g.is('cat') ? 'neko' : 'sakana', side = who === 'neko' ? -1 : 1; this.waitT = on ? this.waitT + dt : 0;
    if (on && (this.waitT > 1.2 || this.waits[who])) { const m = (this.waits[who] ??= t.show.extra(who)); if (!m.visible) { m.size = 1; m.z = -1.0; m.dir = -side as 1 | -1; m.set(side * 6.2, 0); m.snap(); m.show(); } }
    for (const [id, m] of Object.entries(this.waits)) { if (!m?.visible) continue; const s = id === 'neko' ? -1 : 1, u = (this.waitT + 1) % 5.6, k = on && id === who && this.shy <= 0 ? ease.soft(Math.min(1, u / 0.9)) * (1 - ease.soft(Math.max(0, Math.min(1, (u - 4.2) / 0.5)))) : 0; m.x += (s * (6.2 - 1.85 * k) - m.x) * (1 - Math.exp(-dt * 7)); m.look(-s, 0); if (!(on && id === who) && Math.abs(m.x) > 6.0) m.hide(); }
  }
  /** Next one, please: the cat, and right behind it the fish. */
  private async next(): Promise<void> {
    const { t } = this.c, g = this.g; if (this.calling || t.playing) return; this.calling = true; t.cards.nod(STAND, 1.4); audio.sfx('bell', { gain: 0.4, pitch: 9, pan: 0.7 });
    try {
      if (!g.is('cat') || !g.is('fish')) { const cat = g.is('cat') ? null : this.enter('neko', -2.4, 'ka.cat', 'ねこ'); if (cat) await this.ctx.wait(1.5); await Promise.all([cat, this.enter('sakana', 1.6, 'ka.fish', 'さかな')]); g.mark('cat'); g.mark('fish'); }
      else if (this.hour === 'night' && !g.is('moon')) { await this.who(); t.cards.down(STAND); g.mark('stand', ''); audio.sfx('unhang', { pan: 0.7 }); }
      else if (this.step >= 8) await this.visitor(); else await this.nobody();
    } finally { this.calling = false; }
  }
  /** "Come" alone is not enough at night: the bell rings, everybody looks to one side and to the other, and wants to know who. She calls the moon by its name (or says "come" often enough: then it takes pity). */
  private async who(): Promise<void> {
    const { t, frogs } = this.c; this.shy = 0; this.peepT = 0.7; await this.ctx.wait(0.4); this.react('lean', 1); frogs.forEach((f, i) => { this.ctx.after(i * 0.12, () => { void f.play('turn'); }); }); await this.ctx.wait(0.5); this.react('what', 0.8); await this.row.say('fr.who', { now: true, hold: 1.0 }); t.cards.nod(STAND, 1); audio.sfx('chime', { gain: 0.3, pitch: 5 });
  }
  private async enter(id: ActorId, x: number, line: string, w: string): Promise<void> {
    const s = this.c.t.show, side = x < 0 ? -1 : 1, c = s.make(id); if (!c.visible) { s.home(c, side * 6.6); c.dir = -side as 1 | -1; c.z = side < 0 ? -0.55 : -1; c.snap(); c.show(); }
    this.ctx.after(0.55, () => { this.word(w, [c.x, 2.6, 0]); }); void this.say(line); await s.walk(c, x); c.dir = -side as 1 | -1; c.look(0, 0); if (id === 'neko') audio.sfx('purr', { gain: 0.4 }); this.react('aww', 0.7);
  }
  private guestN = 0;
  /** In the free show somebody always comes: whoever is not on the rail looks in, says who it is in its own way, and goes. */
  private async visitor(): Promise<void> {
    const { t } = this.c, s = t.show, on = new Set(t.rail.tiles), all = (['inu', 'kaeru', 'kitsune', 'tori', 'kuma', 'obake', 'neko', 'sakana', 'anata', 'ringo', 'kasa', 'hako'] as const).filter((x) => !on.has(x)), id = all[this.guestN++ % all.length], c = s.make(id); if (t.playing || c.visible) return;
    c.reset(); s.home(c, 6.6); c.z = -1.5; c.dir = -1; c.snap(); c.show(); s.wake(c); void this.say({ text: `${kanaOf(id)}が きました。` }); await s.walk(c, 3.0); c.look(0, 0); c.joy = 1; c.bump(0.7); const v0 = TRAITS[id].voice; s.sfx(v0.s, { at: c, ...(v0.p !== undefined ? { pitch: v0.p } : {}), ...(v0.who ? { who: v0.who } : {}) }); s.emote('note', c, { n: 2 }); this.react('aww', 0.6); await this.ctx.wait(1.3); c.joy = 0; if (!t.playing && !t.rail.tiles.includes(id)) await s.leave(c);
  }
  private leafN = 0;
  /** By day nobody else is about: a leaf rolls by. Every time another one. */
  private async nobody(): Promise<void> { const s = this.c.t.show, n = this.leafN++; audio.sfx('leaves', { gain: 0.5 }); for (let i = 0; i < 3; i++) this.ctx.after(i * 0.5, () => { audio.sfx('leaf', { gain: 0.3, pan: 0.6 - i * 0.5 }); }); s.air.add('leaf', 5.4, 1.72 + 0.22 + 0.1 * (n % 3), -0.5, { vx: -3.4 - (n % 2) * 0.8, vy: 0.5, g: 0.35, d: 3.0, s: 1.3 + 0.2 * (n % 2), vr: 5 + n % 3 }); this.react('lean', 1); await this.ctx.wait(2.2); this.react(n % 2 ? 'what' : 'laugh', 0.5); }

  // ───────────────────────────────────────────────────────────────── K2, K3: the old ending and the other one
  private async oldEnding(): Promise<void> {
    const { t, kachi } = this.c, { ctx, g } = this, row = [...OLD];
    if (!g.is('old')) { // the words of the play come up one by one, a cord falls down. She pulls it, and it ends as it always does
      this.rest(1.0); void kachi.play('proclaim'); t.rail.open = false;
      for (let i = g.is('open3') ? 4 : 0; i < 5; i++) { t.rail.set(row.map((x, k) => (k <= i ? x : null)), [], { locked: row }); audio.sfx('tok', { pitch: i * 2, pan: -0.6 + i * 0.3 }); if (i > 0) t.preview(); await ctx.wait(0.2); }
      await t.grow('cord', 0.6); t.rail.only([]); this.hands = true; t.rail.open = true; g.mark('open3'); g.mark('row', row.join(',')); g.progress(); g.show('cord', { to: 'cord', until: () => g.is('old') || t.playing, after: 0.7 });
      await ctx.until(() => g.is('old') && !t.playing);
    }
    // One click on が or を and the two change places. The lamp goes over to the fish, and that is another play
    t.rail.pair = ['ga', 'o']; t.rail.only(['ga', 'o']); this.hands = true; t.rail.open = true; g.mark('open3'); g.progress(); g.show('who', { to: 'plate:ga', until: () => g.is('other') || this.last === 'neko,o,sakana,ga,taberu', after: 0.9 });
    await ctx.until(() => (g.is('other') || g.is('eaten')) && !t.playing); this.step = 4;
  }
  private autoN = 0; private last = '';
  /** The row says something new, so it is played: after a breath the little Hand pulls the cord by itself. She can pull it sooner, and as often as she likes. */
  private plays(): void {
    const { t } = this.c, my = ++this.autoN, s = this.step; if (s < 3 || s > 6 || (s === 3 && !this.g.is('old'))) return; const r = read(t.rail.tiles); if (!r.ok || t.rail.tiles.join() === this.last) return;
    const { ctx } = this, ready = (): boolean => !t.playing && t.rail.open && this.hands && !t.rail.held; // (the curtain may still be moving, or she has the next word in her hand)
    ctx.after(t.rail.pair ? 0.45 : 0.7, () => { const end = ctx.time + 4; void ctx.until(() => my !== this.autoN || ready() || ctx.time > end).then(() => { if (my === this.autoN && ready()) t.tug(); }); });
  }

  // ───────────────────────────────────────────────────────────────── K4: night
  private async somebody(): Promise<void> {
    const { t } = this.c, { ctx, g } = this; t.rail.pair = null; t.rail.only(g.is('moon') ? ['neko', 'sakana', 'tsuki'] : []); t.rail.open = !t.playing;
    await this.hours(); this.hands = true; g.mark('open4'); g.progress(); this.last ||= 'neko,o,sakana,ga,taberu'; this.plays(); /* (the page was closed while they were playing something else: then that is played now) */ await ctx.until(() => g.is('eaten') && !t.playing); this.step = 5;
  }
  /** Both ends are sad. He has three more pictures, and one of them is the night. He looks for them while everybody is still laughing. */
  private hours(): Promise<void> { return (this.found ??= this.finds()); }
  private found: Promise<void> | null = null;
  private async finds(): Promise<void> {
    const { kachi } = this.c, { ctx, g } = this; if (g.is('night') || g.is('hours')) return;
    void kachi.play('drawer', { speed: 2 }); audio.sfx('tray'); await ctx.wait(0.5); void kachi.play('give'); for (const [i, c] of ['朝', '雪', '夜'].entries()) { if (!game.bag.has(c)) g.take(c, [AT.kachi[0] + 0.3 + i * 0.5, 1.6, AT.kachi[2] + 0.75]); g.saw(c, 'drawer'); await ctx.wait(0.15); } g.mark('hours');
  }
  /** The big flood: the paper sun goes down on its stick, the clouds open, and there it is. */
  private async nightfall(): Promise<void> {
    const { ctx, g } = this, { heaven, crowd, river, t, kachi } = this.c, first = !g.is('night'); this.hour = 'night'; heaven.sunbeam = 0; kachi.settle('stand');
    if (!first) { void this.mood(g.is('back') ? MOONLIT : NIGHT, 1.4); heaven.stars = 1; heaven.open = 1; void ctx.tween(1.2, (k) => { heaven.up = Math.max(heaven.up, k); if (g.is('moon')) { heaven.light = Math.max(heaven.light, k); river.moon = heaven.light; } }); t.lamps = 1; crowd.lamps = 1; river.warm = 1; return; }
    g.mark('night'); this.dusk = true; heaven.up = 1; void ctx.cam.play('main', 1.8); this.react('gasp', 0.8); audio.sfx('flood'); audio.cue('colour'); audio.loop('insects', 0.35); audio.loop('river', 0.3);
    void this.mood(NIGHT, 2.4); void ctx.reveal.flood(0, [0, 3, 0], { seconds: 3.8, reach: 150 }); void ctx.name('夜', [0, 3, 0], { seconds: 3.8, reach: 150 }); g.confirm('夜', 'beam', { at: [2.6, 7.6, 1] });
    ctx.after(0.5, () => { t.lamps = 1; }); void ctx.tween(1.2, (k) => { crowd.lamps = k; river.warm = k; }); river.flow = 1; heaven.stars = 1; t.cards.down(STAND); g.mark('stand', ''); await ctx.tween(3.4, (k) => { heaven.open = k; }, ease.soft); this.react('moon', 1); this.dusk = false; g.progress(); ctx.after(0.6, () => { this.rest(1.8); }); // and in the door the frame is empty again
  }
  private async morning(): Promise<void> { const { heaven, crowd, river } = this.c; this.hour = 'morning'; void this.mood(MORNING, 1.8); heaven.stars = 0; crowd.lamps = 0; river.warm = 0; await this.ctx.tween(1.8, (k) => { heaven.light *= 1 - k; river.moon = heaven.light; heaven.up = 1 - k; }); }
  /** つきが きました。 Down on a thread. */
  private async moonComes(): Promise<void> {
    const { ctx, g } = this, { t, heaven, river } = this.c, s = t.show, m = s.make('tsuki'), h = m.def.hover ?? 1.35; void ctx.cam.play('main', 1.4); t.rail.open = false;
    m.size = 1; m.z = -1.0; m.set(this.peeper?.visible ? PEEP[0] : 0.2, 4.6); m.snap(); m.show(); const x0 = m.x; m.eye = 0; audio.sfx('rise', { gain: 0.6 }); void this.say('ka.moon'); await s.tween(1.3, (k) => { m.x = x0 + (0.2 - x0) * k; m.y = 4.6 + (h - 4.6) * k; }, ease.back);
    g.mark('moon'); this.word('つき', [m.x, 3.6, 0]); void ctx.reveal.flood(ctx.ch('つき'), [AT.moon[0], AT.moon[1] - 8, AT.moon[2]], { seconds: 2.4, reach: 120 }); void this.mood(NIGHT, 1); void ctx.tween(2.2, (k) => { heaven.light = 0.9 * k; river.moon = 0.9 * k; });
    await ctx.wait(0.8); this.react('aww', 1); const l = t.rail.ledge; if (!l.includes('tsuki') && !t.rail.row.includes('tsuki')) { t.rail.set(t.rail.row, [...l, 'tsuki']); audio.sfx('tok', { pitch: 7 }); } t.rail.only(['neko', 'sakana', 'tsuki']); await ctx.wait(0.5); void s.leave(m); this.rest(1.5); t.rail.open = true; g.progress();
    { const q = ctx.items.get('plate:tsuki'); g.nudge('nud.play', { draw: 'click', ...(q ? { at: { pos: q.pos } } : {}), until: () => g.is('eaten') || t.rail.row.includes('tsuki'), after: 1.4 }); }
  }

  // ───────────────────────────────────────────────────────────────── the plays
  private key(p: Play): string { const q = p.plan; return q ? `${q.agents.map((a) => a.id).sort().join('+')}>${q.verb}>${[...q.objects, ...q.mates].map((a) => a.id).join('+')}` : ''; }
  private before(p: Play): boolean {
    const g = this.g; g.progress(); this.last = p.tiles.join(); this.autoN++; if (p.tiles.length) g.mark('moved', this.key(p) !== 'neko>taberu>sakana' || g.is('moved'));
    this.copy(p); if (p.plan) { const l = p.result; if (l.ok && this.step >= 3) void this.reads.say({ text: l.text, romaji: l.romaji }, { now: true, hold: 1.4 }); if (p.plan.objects.some((o) => o.id === 'tsuki') || p.plan.agents.some((o) => o.id === 'tsuki') || p.plan.goal?.at?.id === 'tsuki') void this.ctx.cam.play(this.step >= 8 ? 'free' : 'main', 1.0); else void this.ctx.cam.play(this.step >= 8 ? 'rail' : 'play', 1.1); }
    return true;
  }
  private async after(p: Play): Promise<void> {
    const { ctx, g } = this, { t, kachi } = this.c, k = this.key(p), s = this.step; g.progress();
    if (!p.result.ok) { if (p.again >= 3) game.ui.hint(p.result.hint, 1); this.rest(1.2); await ctx.wait(0.4); if (s < 8) await t.fresh(); return; }
    const ate = p.plan!.verb === 'taberu', moon = ate && p.plan!.objects.some((o) => o.id === 'tsuki');
    if (ate && !g.knows('たべる')) g.confirm('たべる', 'stage', { at: [2.9, 5.7, 0.4] }); // she has pulled the cord, somebody has been eaten: now a slip says the word (Jonas used it three times, "no paper ever says it")
    if (s >= 3 && s <= 4 && moon) { g.mark('eater', p.plan!.agents[0]?.id ?? 'neko'); t.hold = true; t.keepMoon = true; g.mark('eaten'); return; }
    if (s >= 8) { if (this.encore && this.gist(p.plan!) === this.encore.is) void this.granted(); this.watched(k, p.result.ok ? p.result.english : ''); this.rest(1.4); if (moon) { await ctx.wait(1.6); const e = t.show.eater; if (e) { audio.sfx('hiccup'); e.bump(0.9); e.jaw = 0.8; ctx.after(0.2, () => { e.jaw = 0; }); } t.show.bite(t.show.make('tsuki'), 0); } return; }
    if (k === 'neko>taberu>sakana') { if (!t.show.loves) { g.mark('old'); this.react('cry', 1); kachi.settle('sad'); await ctx.wait(0.8); void this.say('ka.mata', 0.8); ctx.after(1.8, () => { if (!t.playing) kachi.settle('stand'); }); await ctx.wait(0.5); } else { await ctx.wait(0.8); void this.say('ka.demo'); } }
    else if (k === 'sakana>taberu>neko') { await ctx.wait(0.15); if (!g.is('other')) { g.mark('other'); audio.sfx('laugh', { gain: 0.6 }); if (s === 3) ctx.after(0.25, () => { void this.hours(); }); } this.react('laugh', 1); await ctx.wait(0.7); void this.say('ka.demo'); }
    else if (k === 'neko+sakana>taberu>' && t.show.loves) { g.mark('together'); t.hold = true; return; }
    else if (k === 'neko+sakana>taberu>') { await ctx.wait(0.8); await this.say('ka.demo'); }
    else if (moon) { await ctx.wait(1.4); const e = t.show.eater; if (e) { audio.sfx('hiccup'); e.bump(0.9); } t.show.bite(t.show.make('tsuki'), 0); await ctx.wait(1.0); }
    else await ctx.wait(1.0);
    this.rest(1.2); await t.fresh();
  }
  /** In the free show the narrator reads out what the row meant, once for every new one. */
  private watched(k: string, english: string): void { const seen = store.section('a2s3.plays', unseen); if (seen[k]) return; seen[k] = 1; store.touch(); if (english) void game.ui.narrate(english); if (Object.keys(seen).length % 10 === 0) { audio.cue('secret'); this.react('clap', 1); } }

  // ───────────────────────────────────────────────────────────────── K5: the dark
  /** The three frogs are the only ones left, and they look at her. */
  private home = false;
  private async dark(): Promise<void> {
    const { ctx, g } = this, { t, crowd, frogs, kachi, lantern, glows, heaven, river } = this.c, who = (store.get(`${ctx.id}.eater`) as string) || 'neko'; this.hands = false; t.rail.open = false; t.hold = true; t.keepMoon = true;
    glows.set(this.lampGlow, lantern[0], lantern[1], lantern[2] + 0.1, 2.6, 0.75); this.glowing(true); void this.c.hand.sink();
    const eater = t.show.make(who as ActorId); if (Math.abs(eater.x + 0.6) > 0.1) void t.show.walk(eater, -0.6, { speed: 0.7 }).then(() => { eater.look(0, 0.2); }); // whoever has eaten it stands in the middle, in its own light
    if (!g.is('gone')) {
      void ctx.cam.play('quiet', 5); await ctx.wait(0.7); void g.fox.sit([3.6, 0, 3.4], { pose: 'innocent' });
      const say = (n: number, at: V3): void => { if (n % 3 === 0 && n < 10) /* everybody says it, but only two flags at a time, and none in front of the frogs, who wear the same word */ void g.speaker({ id: `home${n}`, name: 'somebody going home', folk: 'river', at }).say({ text: 'かえる…', romaji: 'kaeru…' }, { now: true, hold: 1.6 }); audio.sfx('say', { who: 'river', gain: 0.4, pan: Math.max(-1, Math.min(1, at[0] / 12)), pitch: -2 + (n % 3) * 2 }); audio.sfx('row', { gain: 0.25, pan: Math.max(-1, Math.min(1, at[0] / 12)) }); };
      void crowd.goHome(7.5, say); g.saw('かえる', 'crowd', { heard: true }); await ctx.wait(1.2); void kachi.walkTo([-6.15, 0, 2.75], { speed: 0.9 }); void ctx.player.walkTo([5.5, 0, 3.2], { face: [2.4, 0, 1] }); await ctx.wait(0.7); const kana = kanaOf(who); eater.look(0, 0.4); void this.say(who === 'neko' ? 'ka.inside' : { text: `${kana}の なかに つきが ある。` }, 1.8); await ctx.wait(1.2); g.mark('gone');
    } else { crowd.away(); kachi.place([-6.15, 0, 2.75], 0.5); void ctx.player.walkTo([5.5, 0, 3.2], { face: [2.4, 0, 1] }); }
    // つきが そらに … and three empty hooks
    t.show.jobs.clear(); t.show.tags.hidden = true; t.rail.set(['tsuki', 'ga', 'sora', 'ni'], [], {}); for (let i = 0; i < 4; i++) ctx.after(0.1 + i * 0.16, () => { audio.sfx('tok', { pitch: i * 2 }); }); t.board.hooks(true); void ctx.tween(1.2, (k) => { this.hookLight(k); }); void ctx.cam.play('home', 1.8); await ctx.wait(0.2);
    kachi.settle('sad'); await Promise.all(frogs.map(async (f, i) => { await ctx.wait(i * 0.16); river.ring(f.pos.x, f.pos.z, 1); audio.sfx('ribbit', { gain: 0.4, pitch: (i - 1) * 4 }); await this.leap(f, AT.edge[i]); audio.sfx('step', { on: 'wood', gain: 0.6 }); void f.turnTo(0); })); await ctx.wait(0.1); frogs.forEach((f) => { void f.play('belly'); }); g.saw('かえる', 'bellies'); this.home = true; this.hands = true; g.mark('open5'); g.progress(); void heaven; void river;
    await ctx.until(() => g.is('back') && !this.inMoment); this.step = 6;
  }
  /** Three hooks nobody has hung anything on yet. */
  private hookLight(k: number): void { this.hookGlow.forEach((g, i) => { this.c.glows.set(g, HOOK_X[i], 1.30, 0.9, 0.62, 0.34 * k); }); }
  /** The one who has eaten it glows from inside. */
  private glowing(on: boolean): void { const { t, glows } = this.c; if (!on) { glows.set(this.catGlow, 0, -9, 0, 1, 0); pool(0, 1, 0); this.ctx.reveal.set(GLOW, 0); return; } let lit = false; const f = (): void => { const e = t.show.eater; if (e && this.hour === 'dark') { const near = Math.abs(e.x + 0.6) < 0.7; if (near !== lit) { lit = near; this.ctx.reveal.set(GLOW, near ? 1 : 0); } // the lamp in the middle belongs to whoever stands there
      const p = t.show.spot(e, 'belly'), k = 0.55 + 0.08 * Math.sin(this.ctx.time * 2.1); glows.set(this.catGlow, p.x, p.y + 1.72 + 0.1, 0.1, 2.3, k); pool(p.x, 1.7, 0.9 + 0.25 * (k - 0.55)); } }; const off = this.ctx.onUpdate(() => { if (!t.show.eater || this.hour !== 'dark') { off(); this.glowing(false); return; } f(); }); }
  private frogBusy = false;
  /** A frog hops up to the next free hook and says its sound. It belongs there: it stays. If not, the hook lets go, and whoever has the moon inside hiccups a flash of light. */
  private async tapFrog(i: number): Promise<void> {
    if (this.frogBusy || this.where[i] !== null) return; const { frogs } = this.c, { ctx } = this, f = frogs[i], free = this.hung.indexOf(null), right = i === free; if (free < 0) return; this.g.progress(); this.frogBusy = true;
    void this.fr[i].say({ text: f.sign, romaji: ['ka', 'e', 'ru'][i] }, { now: true, hold: 0.6 }); audio.sfx('ribbit', { pitch: (i - 1) * 4, gain: 0.5 }); audio.beat(f.sign, 0.8, 0.2); await this.leap(f, [HOOK_X[free], this.hangY(f), 1.0]); f.settle('hangOn'); audio.sfx('hang', { pan: 0.3 });
    if (right) { this.hung[free] = i; this.where[i] = free; audio.yes(free + 1, 3, { pan: 0.25 }); fx?.gold([HOOK_X[free], 1.2, 1.3], { n: 8 }); this.frogBusy = false; if (!this.hung.includes(null)) { this.frogBusy = true; await ctx.wait(0.25); await this.moment(); this.frogBusy = false; } return; }
    await ctx.wait(0.3); audio.sfx('no', { pan: 0.25 }); f.settle('sit'); void f.play('shake'); this.hiccup(); await this.leap(f, AT.edge[i]); this.frogBusy = false; this.g.progress();
  }
  /** Whoever has the moon inside hiccups a flash of light. */
  private hiccup(): void { const { t, glows } = this.c, e = t.show.eater ?? t.show.make('neko'); audio.sfx('hiccup'); e.bump(1); e.jaw = 0.9; void this.ctx.tween(0.5, (k) => { glows.set(this.catGlow, e.x, 1.72 + 0.8, 0.2, 2.3 + 5 * Math.sin(k * Math.PI), 0.55 + 0.9 * Math.sin(k * Math.PI)); }).then(() => { e.jaw = 0; }); }
  /** All three bellies at one height, so that they can be read like a word. */
  private hangY(f: Frog): number { return 0.95 - f.m.chest[1] * f.scale; }
  private async leap(f: Frog, to: V3): Promise<void> { const a = f.pos.clone(); audio.sfx('foxhop', { gain: 0.5, pitch: -5 }); await this.ctx.tween(0.55, (k) => { f.pos.set(a.x + (to[0] - a.x) * k, a.y + (to[1] - a.y) * k + 4 * 0.9 * k * (1 - k), a.z + (to[2] - a.z) * k); }, ease.linear); }
  // ───────────────────────────────────────────────────────────────── the moment
  /** か え る. It goes home. */
  private inMoment = false;
  private async moment(): Promise<void> {
    const { ctx, g } = this, { t, frogs, heaven, river, crowd, kachi, glows } = this.c, s = t.show; this.hands = false; this.home = false; this.inMoment = true; g.mark('back');
    await ctx.cutscene(async () => {
      for (let i = 0; i < 3; i++) { const f = frogs[this.hung[i]!]; void f.play('sing'); void this.fr[this.hung[i]!].say({ text: f.sign, romaji: ['ka', 'e', 'ru'][i] }, { now: true, hold: 0.9 }); audio.sfx('ribbit', { pitch: [0, 5, 9][i], gain: 0.5 }); audio.beat(f.sign, 1, 0.2 + i * 0.1); this.word_(i); await ctx.wait(0.33); }
      g.confirm('かえる', 'frogs', { at: [2.4, 2.4, 1.2] }); void this.say('ka.home', 2.2); await ctx.wait(0.35);
      const e = s.eater ?? s.make('neko'), m0 = s.spot(e, 'mouth'); audio.sfx('hiccup'); e.look(0, 0.6); e.jaw = 1.7; e.sq = 0.1; await ctx.wait(0.35);
      // out it rolls, no bigger than a melon
      const mo = heaven.moon; heaven.bites.n = 0; mo.eye = 1; mo.scared = 0; mo.show(); ctx.reveal.set(ctx.ch('つき'), 1); const p0: V3 = [m0.x + e.dir * 0.2, 1.72 + m0.y, 0.5]; heaven.at = { x: p0[0], y: p0[1], z: p0[2] }; heaven.size = 0.36 / MOON_SIZE; heaven.light = 0.35; heaven.update(0); mo.snap(); /* first small and in the mouth, then at once: it once stood in front of the stage as large as in the sky */ s.wardrobe.lose(e); s.eater = null; this.glowing(false); audio.sfx('pon', { pitch: 4 }); audio.sfx('rise');
      await ctx.tween(0.7, (k) => { heaven.at = { x: p0[0] + e.dir * 0.7 * k, y: p0[1] + 0.5 * k * k, z: 0.5 + 0.9 * k }; heaven.size = (0.36 + 0.34 * k) / MOON_SIZE; }, ease.out); e.jaw = 0; e.sq = 0; e.look(0.4, 1); e.eye = 1.3;
      audio.hush(1, 0.4); audio.cue('moon'); const a: V3 = [heaven.at.x, heaven.at.y, heaven.at.z], b: V3 = [a[0] + 1.5, 11.5, 5], c: V3 = [15, 30, -34], d = AT.moon; void ctx.cam.play('sky', 3.9); frogs.forEach((f) => { f.settle('moon'); });
      await ctx.tween(4.1, (k) => {
        const u = 1 - k, q = (i: 0 | 1 | 2): number => u * u * u * a[i] + 3 * u * u * k * b[i] + 3 * u * k * k * c[i] + k * k * k * d[i]; heaven.at = { x: q(0), y: q(1), z: q(2) }; heaven.size = (0.70 + (MOON_SIZE - 0.70) * Math.pow(k, 1.7)) / MOON_SIZE; heaven.light = 0.35 + 0.65 * k; river.moon = Math.max(0, k * 1.4 - 0.4); heaven.stars = 0.15 + 0.85 * k;
      }, ease.inOut);
      heaven.at = null; heaven.size = 1; heaven.light = 1; river.moon = 1; this.hour = 'night'; audio.cue('colour'); void ctx.cam.play('main', 2.0);
    }, { skip: true });
    t.keepMoon = false; t.hold = false; this.inMoment = false; void this.comesHome();
  }
  /** The light comes down the hills, over the water, over one face after another, and the front row goes back to its places. Her hands are free: the last door is opening. */
  private async comesHome(): Promise<void> {
    const { ctx, g } = this, { t, frogs, river, crowd, kachi, glows } = this.c; ctx.after(1.2, () => { this.music(); }); void this.mood(MOONLIT, 2.4); void ctx.tween(2.2, (k) => { t.lamps = k; river.warm = k; crowd.lamps = k; }); glows.set(this.lampGlow, this.c.lantern[0], this.c.lantern[1], this.c.lantern[2] + 0.1, 1.5, 0.6);
    g.mark('road'); this.hung.fill(null); this.where.fill(null); this.hookLight(0); ctx.after(1.0, () => { void ctx.name('かえる', [6, 1, -2], { seconds: 2.2, reach: 14 }); crowd.comeBack(); }); void ctx.tween(3.6, (k) => { river.road = k; }, ease.soft).then(() => { g.keep('road'); });
    void Promise.all(frogs.map(async (f, i) => { await ctx.wait(i * 0.12); f.settle('sit'); await this.leap(f, [AT.frogs[i][0], SEAT_Y, AT.frogs[i][2]]); river.ring(f.pos.x, f.pos.z, 1); audio.sfx('plip'); void f.turnTo(Math.PI); })); void kachi.walkTo([AT.kachi[0], 0, AT.kachi[2]]); kachi.settle('stand'); void this.c.hand.rise().then(() => { void this.c.hand.play('five'); }); g.fox.follow();
  }
  private word_(i: number): void { this.c.river.ring(HOOK_X[i], 5, 0.8); }

  // ───────────────────────────────────────────────────────────────── K6: the last card
  private async lastCard(): Promise<void> {
    const { ctx, g } = this, { t, kachi } = this.c, row = ['neko', 'o', 'sakana', 'ga', 'taberu'], fresh = !g.is('last'); this.hands = false; t.rail.pair = null;
    if (!g.is('love')) t.show.loves = false; const saved = this.savedRow(); if (saved?.includes('to')) g.mark('to');
    await t.curtain(0, 0.3); t.board.hooks(false); t.show.cancel(); t.show.reset(); t.show.tags.hidden = false; const now = fresh || !saved || saved.length < 5 || saved.includes('tsuki') || saved.includes('sora') ? row : saved; t.rail.set(now, g.is('to') ? ['to', 'ga', 'o'].filter((x) => !now.includes(x)) : [], { locked: row }); this.last = now.includes('to') ? '' : now.join(); g.mark('last'); g.mark('row', now.join(',')); t.preview(true); void t.curtain(1, 0.4);
    // The left door: he has written down why it always ends the same way, and one sign is missing
    this.frame(!g.is('love')); void t.grow('script', 0.9); void kachi.play('clack'); void this.say('ka.owari'); if (!game.bag.has('好')) g.take('好', [AT.kachi[0], 1.4, AT.kachi[2]]); if (g.is('love')) ctx.after(0.2, () => { this.rest(1.8); }); /* else the picture stays wide and still while she aims, and comes closer as the answer (love) */ await ctx.wait(fresh ? 1.2 : 0.7); this.hands = true; t.rail.open = false; g.mark('open6'); g.progress();
    if (!g.is('love')) { await ctx.until(() => g.is('love') && !this.loving); game.hold(null); }
    if (!g.is('to')) await this.paint();
    t.rail.open = !t.playing; t.rail.only(['to', 'ga', 'o']); g.progress(); this.plays(); await ctx.until(() => g.is('together') && !t.playing); this.step = 7;
  }
  private loving = false;
  /** She may write it. True while the drawer かく waits for her. */
  private blank = false;
  /** One word has been missing all evening, and it stands in the title: と. The drawer that is called かく has a brush in it: she writes it, and it becomes a round word, like が and を. */
  private async paint(): Promise<void> {
    const { ctx, g } = this, { t, kachi } = this.c; let who: 'her' | 'him' | null = null; this.hands = false; await t.grow('kaku', 0.5); void this.say({ text: 'かく？', romaji: 'kaku?' }, 3); this.hands = this.blank = true; g.progress();
    const d = onWing(1, 0, 2.94 - 3.62, 0.2), at = new Vector3(d[0], d[1], d[2]), on = (id: string, p: Vector3, r: number, use: 'her' | 'him', o: { lift?: number; sign?: string } = {}): Interactable => ctx.interact({ id, at: { position: p }, r, remote: true, priority: 0.9, ...o, when: () => who === null, use: () => { who = use; } });
    const l = [on('brush', at, 0.8, 'her', { sign: 'かく' }), on('kachi', kachi.pos, 0.8, 'him', { lift: 0.8 })], call = ctx.every(1.6, () => { if (who === null) ctx.app.ripple(d[0], d[1], d[2] + 0.1, 0.7); });
    await ctx.until(() => who !== null); call(); for (const i of l) ctx.items.remove(i); this.blank = false; audio.sfx('tray', { pan: 0.7 });
    if (who === 'her') await g.brush('と', { at: [0, 1.0, 1.3], size: 0.9 }); else { void kachi.play('scratch'); audio.sfx('brushdown'); await ctx.wait(0.8); }
    t.rail.set(t.rail.row, ['to'], { locked: ['neko', 'sakana', 'taberu'] }); audio.sfx('stamp', { gain: 0.7 }); audio.yes(1, 1); fx?.gold([0, 1.0, 1.2], { n: 8 }); g.saw('と', 'tag'); g.mark('to'); await ctx.wait(0.3);
  }
  private framed = false;
  /** An empty square on the script board, over すき: the size of one of her leaves. */
  frame(on: boolean): void { this.framed = on; this.room(on); this.c.t.board.frame(on); this.g.sheets.minPx = !on && this.g.is('love') ? 28 : 50; } // later the leaf stands in the line like a letter and grows and shrinks with it
  /** The lines on the board step aside for it, once. */
  private roomy = false; private room(slowly: boolean): void { if (this.roomy) return; this.roomy = true; const b = this.c.t.board; if (slowly && this.ctx.time > 2) void this.ctx.tween(0.7, (k) => { b.gap(k); }, ease.back); else b.gap(1); }
  /** 好 is in the frame: from now on it cannot eat it. */
  async love(live: boolean): Promise<void> {
    const { t } = this.c, { ctx, g } = this; t.show.loves = true; if (!live) return; this.loving = true; g.mark('love'); this.rest(1.4); this.word('好き', [FRAME.at[0], FRAME.at[1], FRAME.at[2]]);
    const s = t.show, cat = s.cuts.get('neko'), fish = s.cuts.get('sakana'); t.rail.open = false; if (cat?.visible && fish?.visible) { cat.look(-1, 0.4); await ctx.wait(0.5); cat.look(0, 0); cat.eye = 1.3; await ctx.wait(0.25); await s.walk(cat, fish.x - 1.35, { speed: 1.1 }); cat.dir = 1; cat.lean = 0.25; cat.joy = 1; fish.eye = 1.3; fish.dir = -1; s.emote('heart', cat, { n: 2 }); audio.sfx('heart'); audio.sfx('purr'); this.react('aww', 1); await ctx.wait(1.1); }
    void this.c.kachi.play('surprise'); this.frame(false); g.progress(); this.loving = false;
  }

  // ───────────────────────────────────────────────────────────────── K7: curtain
  private async curtainCall(): Promise<void> {
    const { ctx, g } = this, { t, kachi, frogs } = this.c; t.hold = true; t.rail.open = false; this.hands = false; this.frame(false); this.autoN++;
    if (!g.is('ended')) { // they have dinner; his last picture is hers, and it hangs in the door
      this.react('clap', 1); audio.cue('solved'); kachi.settle('happyTears'); void this.say('ka.together'); await ctx.wait(1.0); void ctx.cam.play('main', 2.2); t.cards.hang(STAND, 'と'); audio.sfx('stamp', { gain: 0.6 }); this.react('clap', 1); void g.tell('s23.together'); await ctx.wait(1.4); g.mark('ended');
    }
    if (!g.is('flowers')) {
      this.air.petals = 1; void this.mood(null, 0.8); t.set.fall.petals = 1; void this.row.say('fr.flowers', { now: true }); g.saw('花', 'petals'); g.saw('花', 'crowd'); g.sound('花', 'crowd'); ctx.after(0.5, () => { this.word('花', [0, 5, 2]); }); await ctx.wait(0.9); g.take('花', [0, 4.6, 1]); g.mark('flowers'); await ctx.wait(0.8);
    }
    if (!g.is('you')) { // and one more of them comes out to bow. She has a red scarf
      await ctx.cutscene(async () => {
        kachi.settle('stand'); void kachi.play('give'); const s = t.show, her = ctx.player as unknown as { play?: (a: string) => Promise<boolean> }; void ctx.player.walkTo([AT.her[0], AT.her[1], AT.her[2]], { speed: 3 }); if (t.stale) await t.fresh(); t.rail.open = false; s.cast([], true); void ctx.cam.play('play', 1.5); const y = s.make('anata'); s.home(y, -6.6); y.dir = 1; y.z = -0.55; y.snap(); y.show(); void this.say('ka.you'); await s.walk(y, 0, { speed: 2.0 }); y.look(0, 0); await ctx.wait(0.3); this.word('あなた', [0, 3.4, 0]); y.lean = 0.45; await ctx.wait(0.8); y.lean = 0;
        // the puppet has red cheeks. And so has she
        ctx.player.stop(); void ctx.player.turnTo(0.15); const p = ctx.player.pos; await ctx.cam.play({ ...SHOTS.her, look: [p.x - 0.35, p.y + 0.92, p.z - 0.2] }, 1.4); void her.play?.('bow'); await ctx.wait(0.4); void gain(ctx.reveal, 'cheeks', [ctx.player.pos.x, 1, ctx.player.pos.z], 1.2); audio.sfx('chime', { gain: 0.5 }); void g.tell('name.2'); this.react('aww', 1); await ctx.wait(1.0);
      }, { skip: true });
      g.mark('you');
    }
    this.air.petals = this.beam.includes('花') ? 0.6 : 0; void this.mood(null, 4); t.set.fall.petals = this.beam.includes('花') ? 1 : 0; frogs.forEach((f) => f.settle('sit')); kachi.settle('stand'); if (!this.g.knows('雪')) this.g.confirm('雪', 'beam', { quiet: true }); this.step = 8;
  }

  // ───────────────────────────────────────────────────────────────── encores
  private encore: { is: string; text: string; romaji: string; shy: boolean } | null = null;
  /** Who does what to whom, whatever order the words lie in. */
  private gist(q: Plan): string { const who = (l: readonly Role[]): string => l.map((r) => `${r.id}${r.size}`).sort().join('+'); return `${who(q.agents)}>${q.verb}>${who(q.objects)}>${who(q.mates)}>${q.goal ? `${q.goal.where}${q.goal.at?.id ?? ''}` : ''}`; }
  /** The front row has a wish, one after the other, for as long as she stays. Nobody has to grant it: the road over the water is open. */
  private async encores(): Promise<void> {
    const { ctx, g } = this, { t } = this.c;
    for (let n = g.num('encore'); n < ENCORES.length && !ctx.gone; n = g.num('encore')) {
      let calm = 0, last = ctx.time; const quiet = (): boolean => { const d = ctx.time - last; last = ctx.time; calm = t.playing || !this.hands || !t.rail.open ? 0 : calm + d; return calm > (n ? 5 : 3.5); };
      await ctx.until(quiet); const r = read([...ENCORES[n]]); if (!r.ok) return;
      this.encore = { is: this.gist(planOf(r)), text: r.text, romaji: r.romaji, shy: n === ENCORES.length - 1 }; this.shout(); let again = 0; calm = 0; last = ctx.time;
      await ctx.until(() => { if (quiet() && calm > 26 && again < 2) { again++; calm = 0; this.shout(); } return g.num('encore') > n; });
    }
  }
  private shout(): void {
    const e = this.encore, { frogs, kachi } = this.c; if (!e) return;
    if (e.shy) { void kachi.play('scratch'); void this.ka.say({ text: `${e.text}。`, romaji: `${e.romaji}.` }, { now: true, hold: 8 }); return; }
    audio.sfx('clap', { gain: 0.5 }); frogs.forEach((f, i) => { this.ctx.after(i * 0.16, () => { void f.play('gasp'); audio.sfx('ribbit', { gain: 0.4, pitch: i * 4 }); }); }); void this.asks.say({ text: `${e.text}！`, romaji: `${e.romaji}!` }, { now: true, hold: 9 });
  }
  /** They got what they wanted, and now they want more. */
  private async granted(): Promise<void> {
    const e = this.encore!, { ctx, g } = this, { frogs, kachi, t } = this.c, n = g.num('encore') + 1; this.encore = null; g.mark('encore', n); g.progress(); this.react('clap', 1); audio.cue(e.shy ? 'secret' : 'solved');
    if (e.shy) { this.react('aww', 1); g.fox.do('joy'); void (ctx.player as unknown as { play?: (a: string) => Promise<boolean> }).play?.('delight'); await ctx.wait(1.5); return; }
    void kachi.play('joy'); frogs.forEach((f, i) => { this.ctx.after(i * 0.14, () => { void f.play(i === 1 ? 'highfive' : 'gasp'); }); }); const was = t.set.fall.petals; t.set.fall.petals = 1; ctx.after(3.2, () => { t.set.fall.petals = this.beam.includes('花') ? 1 : was < 1 ? was : 0; });
    await ctx.wait(0.9); void this.row.say('fr.encore', { now: true, hold: 1.6 });
  }

  // ───────────────────────────────────────────────────────────────── the rail is hers
  private async free(): Promise<void> {
    const { ctx, g } = this, { t, frogs } = this.c; t.hold = false; t.keepMoon = false; t.show.loves = false; t.rail.loose = true; t.rail.pair = null; this.hands = true; void t.grow('chest', 0.9); void t.grow('kaku'); void t.grow('yomu'); if (t.cards.char(STAND) !== 'と' && !t.cards.char(STAND)) t.cards.hang(STAND, 'と', true); const r = this.savedRow(); t.rail.set(r && r.length === 7 ? r : ['neko', 'to', 'sakana', 'ga', null, null, 'odoru'], []); this.open('who', 0); t.show.cancel(); t.show.reset(); t.show.tags.hidden = false; t.preview(true); await t.curtain(1, 0.5); t.rail.open = true; this.rest(1.6); frogs.forEach((f) => f.settle('sit')); g.mark('open8'); g.progress(); void this.encores(); this.road(true); void g.fox.sit([9.6, 0, -1.6], { look: [AT.away[0], 1, AT.away[2]] });
  }
  /** A drawer: its plates come up on the ledge. The same drawer again: the next page. */
  open(d: Drawer, page?: number): void { const t = this.c.t, P = PAGES[d], n = page ?? (this.page.d === d ? (this.page.n + 1) % P.length : 0); this.page = { d, n }; audio.sfx('tray', { pan: 0.7 }); const row = t.rail.row, l = P[n].filter((x) => !row.includes(x)); t.rail.set(row, l); if (l.length === 0 && P.length > 1 && page === undefined) this.open(d, (n + 1) % P.length); }
  /** Feet may go onto the water, and the fox is there already. */
  road: (on: boolean) => void = () => { /* the scene knows */ };
  /** Out over the road of the moon. Until the garden exists, the evening ends here: two on the bank who do not look at each other. */
  private async leave(): Promise<void> {
    const { ctx, g } = this, { nagi, kachi, t } = this.c, more = game.have.includes('a2s4'); t.rail.open = false; this.hands = false;
    await ctx.cutscene(async () => {
      if (!more && !g.is('closed')) {
        void ctx.cam.play('bank', 3); nagi.visible = true; void nagi.walkTo([-10.9, 0, 3.5], { free: true, speed: 1.2 }); void kachi.walkTo([-9.0, 0, 3.4]); await ctx.wait(2.8); nagi.settle('hatdown'); void nagi.turnTo(0.9); void kachi.turnTo(0.7); await ctx.wait(1.4); audio.cue('moon');
        await this.na.say('n.moon'); await ctx.wait(1.8); await this.ka.say('ga.yes'); await ctx.wait(1.2); void nagi.play('toHer'); await this.na.say('n.read'); void nagi.play('hatup'); await ctx.wait(0.6); g.mark('closed'); await g.tell('act2.close');
      }
      void ctx.cam.play('main', 2.2); this.road(true); void ctx.player.walkTo([AT.away[0], AT.away[1], AT.away[2]], { speed: 2.2 }); g.fox.follow(); await ctx.wait(3.4);
    });
    await g.next();
  }

  // ───────────────────────────────────────────────────────────────── begin, or go on
  private savedRow(): (string | null)[] | null { const s = store.get(`${this.ctx.id}.row`); return typeof s === 'string' && s ? s.split(',').map((x) => x || null) : null; }
  /** The light this moment of the evening has: sky, river, lamps, moon. The engine puts the scene's first mood back when it goes on stage, so this runs once more on the first frame. */
  daylight(): void {
    const { ctx, g } = this, { t, heaven, river, crowd } = this.c, s = this.step, night = g.is('night'), moon = g.is('moon'), dark = this.hour === 'dark', l = this.list();
    this.light = dark ? DARK : !night ? DAY : this.hour === 'morning' ? MORNING : s >= 6 ? MOONLIT : NIGHT; if (night) Object.assign(this.air, { snowfall: l.includes('雪') ? 0.6 : 0, rain: l.includes('雨') ? 0.6 : 0, petals: l.includes('花') ? 0.6 : 0 }); ctx.mood.set({ ...this.light, ...this.air }); ctx.reveal.set(0, night ? 1 : 0);
    heaven.open = night ? 1 : 0; heaven.up = night && this.hour !== 'morning' ? 1 : 0; heaven.stars = this.hour === 'night' ? 1 : dark ? 0.15 : 0; heaven.light = moon && this.hour === 'night' ? (s >= 6 ? 1 : 0.9) : 0; river.moon = heaven.light; river.road = g.is('road') ? 1 : 0; river.flow = night ? 1 : 0.25; river.warm = this.hour === 'night' ? 1 : 0;
    t.lamps = dark ? 0 : 1; if (!night) ctx.reveal.set(50, 1); crowd.lamps = this.hour === 'night' ? 1 : dark ? 0.35 : 0; if (moon) { heaven.moon.snap(); }
  }
  /** Everything as it was when she closed the page. */
  restore(): void {
    const { ctx, g } = this, { t, heaven, frogs, kachi } = this.c, s = this.step, beam = store.get(`${ctx.id}.beam`), night = g.is('night'), moon = g.is('moon'), dark = s === 5;
    if (g.is('gift') && !game.bag.has('来')) game.bag.add('来', game.placeId(ctx)); if (g.is('hours') || s > 4) for (const c of ['朝', '雪', '夜']) if (!game.bag.has(c)) game.bag.add(c, game.placeId(ctx)); // hers since Kachi gave them to her, whatever happened to the page
    if (typeof beam === 'string') [...beam].forEach((c, i) => { if (c !== '_' && i < 3) { this.beam[i] = c; t.cards.hang(i, c, true); } });
    t.picture(this.list(), true); if (store.get(`${ctx.id}.stand`) === '来' && (s === 2 || s === 3 || (s === 4 && !night))) t.cards.hang(STAND, '来', true); if (g.is('ended')) t.cards.hang(STAND, 'と', true);
    if (s === 2 && t.cards.char(STAND) === '来' && !g.is('fish')) void ctx.opened.then(() => ctx.until(() => this.hands)).then(() => { if (!g.is('fish')) void this.next(); }); // the page was closed while the cat was on its way
    if (g.is('called') && !moon) void ctx.opened.then(() => ctx.until(() => this.hands)).then(() => { if (!g.is('moon')) void this.moonComes(); }); // … or the moon
    frogs.forEach((f, i) => { f.place([AT.frogs[i][0], SEAT_Y, AT.frogs[i][2]], Math.PI); f.settle('sit'); }); kachi.settle('stand');
    const l = this.list(), day = l.includes('朝') || l.includes('日') || l.includes('明'); this.hour = dark ? 'dark' : night ? (day ? 'morning' : 'night') : 'day';
    this.daylight();
    { const h = this.c.hand; h.level = 0.36; h.settle(s === 1 ? 'rest' : 'open'); if (s >= 1 && !dark) void h.rise(0.01); }
    t.dress(this.parts()); t.unfold(s >= 1 ? 1 : Number(store.get(`${ctx.id}.unfold`) ?? 0)); t.box.curtain.open.value = s >= 1 ? 1 : 0; t.show.loves = g.is('love') && s < 8;
    if (night) this.c.glows.set(this.lampGlow, this.c.lantern[0], this.c.lantern[1], this.c.lantern[2] + 0.1, dark ? 2.6 : 1.5, dark ? 0.75 : 0.6);
    // who stands on the stage
    if (s === 2) { const c: { id: ActorId; x: number; job: null }[] = []; if (g.is('cat')) c.push({ id: 'neko', x: -2.4, job: null }); if (g.is('fish')) c.push({ id: 'sakana', x: 1.6, job: null }); t.show.cast(c, true); }
    if (s === 3 || s === 4) { const r = this.savedRow() ?? [...OLD]; t.rail.set(g.is('old') ? r : [], g.is('old') ? [...OLD, ...(moon ? ['tsuki'] : [])].filter((x) => !r.includes(x)) : [], { now: true }); if (g.is('old')) t.preview(true); else t.show.cast([{ id: 'neko', x: -2.4, job: null }, { id: 'sakana', x: 1.6, job: null }], true); }
    if (dark) { const who = ((store.get(`${ctx.id}.eater`) as string) || 'neko') as ActorId; t.show.cast([{ id: who, x: -0.6, job: null }], true); const e = t.show.make(who); t.show.wake(e); t.show.wardrobe.wear(e, 'tsuki'); t.show.eater = e; t.show.bites = 3; heaven.bites.n = 3; heaven.moon.hide(); t.stale = true; }
    if (s === 7) { t.show.cast([{ id: 'neko', x: -1.6, job: null }, { id: 'sakana', x: 1.6, job: null }], true); t.show.lay(-1); t.stale = true; }
    if (s >= 8) this.road(true); if (s >= 6) this.room(false);
  }
  async run(): Promise<void> {
    const { ctx, g } = this, { t, kachi } = this.c;
    audio.loop('river', this.hour === 'dark' ? 0.4 : 0.25); if (this.hour === 'dark') this.water(); else if (this.hour === 'night') audio.loop('insects', 0.35);
    await ctx.opened; void this.aside();
    for (const w of ['ねこ', 'さかな']) { g.saw(w, 'title'); g.saw(w, 'script'); } g.saw('と', 'title'); g.saw('すき', 'script');
    if (this.step === 0) {
      void g.tell('s23.arrive'); await ctx.wait(0.6); void kachi.play('clack'); audio.sfx('rap', { pitch: 6 }); void this.say('ka.begin');
      for (let i = 0; i < 7; i++) ctx.after(0.1 + i * 0.42, () => { audio.sfx(i === 3 ? 'gate' : i > 4 ? 'tok' : 'thud', { gain: 0.6, pitch: 2 - i }); }); { const h = this.c.hand; void h.rise(); (['c1', 'c2', 'c3', 'c4', 'c5'] as const).forEach((c, i) => { ctx.after(0.3 + i * 0.6, () => { h.settle(c); }); }); ctx.after(3.7, () => { h.settle('thumb'); }); } await ctx.tween(3.2, (k) => { t.unfold(k); }, ease.linear);
      await t.curtain(1, 0.5); void g.fox.sit([3.2, 0, 2.6], { look: [0, 2.4, 0] }); void this.fr[0].say('fr.fox').then(() => this.fr[2].say('fr.no')); audio.cue('tegami'); this.step = 1;
    }
    if (this.step === 1) await this.wood();
    if (this.step === 2) await this.cards();
    if (this.step === 3) await this.oldEnding();
    if (this.step === 4) await this.somebody();
    if (this.step === 5) await this.dark();
    if (this.step === 6) await this.lastCard();
    if (this.step === 7) await this.curtainCall();
    if (this.step >= 8) await this.free();
  }
  /** What the fox helps with, in the order of the evening (act2.md, "Help"). */
  hints(): void {
    const { g, c } = this, { t } = c, stand: V3 = [7, 4.4, 0.8], beam: V3 = [0, 6.5, 0.5], bring = async (sign: string, id: string): Promise<void> => { const q = g.targets.find((x) => x.id === id); if (q && game.bag.has(sign)) await g.bring(q, sign); };
    const COUNTS: Readonly<Record<string, () => { of: number; done: number }>> = { wood: () => ({ of: 2, done: this.beam.includes('森') ? 2 : this.beam.includes('林') ? 1 : 0 }), home: () => ({ of: 3, done: this.hung.filter((x) => x !== null).length }) };
    type Name = string | (() => string); const say = (x: Name): string => (typeof x === 'string' ? x : x());
    const p = (id: string, open: () => boolean, at: V3 | { pos: Vector3; lift: number }, thing: Name, a: V3 | { pos: Vector3; lift: number }, aName: Name, sign: string | null, show: () => void | Promise<void>, about: { verb: string; needs: string; kanji: string; funny: string }): void => { g.hint({ id, open, look: () => ({ at, thing: say(thing) }), think: () => ({ a, aName: say(aName), b: at, bName: say(thing) }), ...(sign ? { sign: () => sign } : {}), ...(COUNTS[id] ? { count: COUNTS[id] } : {}), show, about: about as never }); };
    const gap = (): string => `tag:stage/beam${Math.max(0, freeHook(this.beam))}`, place = (): Vector3 => this.ctx.items.get(gap())!.pos; // where the outline stands
    const tree = (): boolean => this.list().some((c) => '木林'.includes(c)); // (she may have put something else there: then the paper tree has left the stage, and only the pencil is left)
    p('wood', () => this.step === 1 && this.hands, [-1.4, 3.4, -1], () => (tree() ? 'empty places beside the tree' : 'trees that are only drawn'), [2.5, 2.6, -1], () => (tree() ? 'lonely paper tree' : 'last of the three'), '木', () => bring('木', this.beam[2] ? 'tag:stage/beam0' : 'tag:stage/beam2'), { verb: 'hang', needs: 'a tree beside a tree, as she planted them in the grove', kanji: '木 木 is a grove, 木 木 木 a wood, 人 beside 木 is rest', funny: 'the whole house falls asleep' });
    p('come', () => this.step === 2 && this.hands && g.is('gift'), stand, 'empty frame in the right door', [-7.4, 1.4, 1.6], 'theatre man', '来', () => bring('来', 'tag:stage/stand'), { verb: 'put', needs: 'three cards nobody can read and a stand for whoever is next', kanji: '来 is come, 朝 morning, 夜 night: their pictures say it', funny: 'nobody comes, politely' });
    p('cord', () => this.step === 3 && this.hands && !g.is('old') && !t.playing, [5.02, 2.6, 0.5], 'cord beside the stage', [-1.6, 1.2, 1], 'sentence under the stage', null, () => { t.tug(); }, { verb: 'pull', needs: 'nothing: it is the first thing the sentence can do', kanji: 'none', funny: 'a cat with fins' });
    p('swap', () => this.step === 3 && this.hands && g.is('old') && !t.playing, [-1.6, 1.2, 1], 'small round signs', [-2.8, 1.2, 1], 'lamp', null, () => { t.rail.tap(t.rail.plates.get('ga')!); }, { verb: 'swap', needs: 'the lamp and the hook that the round tags let down', kanji: 'reading ねこ and さかな on the plates', funny: 'a fish with ears' });
    p('night', () => this.step === 4 && !g.is('night') && this.hands, { get pos() { return place(); }, lift: 0 }, 'empty frame over the stage', [0.6, 0.5, 7.0], 'lanterns in the audience', '夜', () => bring('夜', gap()), { verb: 'hang', needs: 'who is only about when it is dark?', kanji: '夜 beside 日 on the beam; 月 beside 日 is too bright', funny: 'everybody covers their eyes' });
    p('moon', () => this.step === 4 && g.is('night') && !g.is('moon') && this.hands, stand, 'frame in the right door', [PEEP[0], PEEP[2], 0.4], 'paper moon that looks over the edge', '月', () => bring('月', 'tag:stage/stand'), { verb: 'call by name', needs: 'who? 月 where 来 hangs', kanji: '月 with 来: the moon, please', funny: 'come! and everybody asks who' });
    p('eat', () => this.step === 4 && g.is('moon') && this.hands && !t.playing, [0, 0.6, 1], 'new word on the shelf', [0, 3.4, 0], 'paper moon', null, () => this.serveMoon(), { verb: 'swap', needs: 'something on the ledge that is not an actor', kanji: 'つき', funny: 'the real moon has a bite in it' });
    p('home', () => this.step === 5 && this.home && this.hands, [2.4, 1.2, 1], 'three empty hooks', [0.1, 0.4, 5.7], 'three frogs', null, () => this.tapFrog(this.nextFrog()), { verb: 'spell', needs: 'the word everybody said as they left', kanji: 'none: sounds only', funny: 'the cat hiccups a flash of light' });
    p('love', () => this.step === 6 && this.hands && !g.is('love'), [FRAME.at[0], FRAME.at[1], FRAME.at[2]], 'empty frame on the left door', [0, 3.2, 0], 'cat and the fish', '好', async () => { if (this.ring) await g.bring(this.ring.slots[0], '好'); }, { verb: 'put', needs: '好 stands over すき', kanji: '好: a woman and a child, and it means to like', funny: 'the cat blushes' });
    p('paint', () => this.step === 6 && this.blank, [6.6, 2.9, 0.9], 'upper drawer in the right door', [0, 7.5, 1.8], 'title board', 'と', () => { const i = this.ctx.items.get('brush'); if (i) void i.def.use(); }, { verb: 'write', needs: 'the drawer that is called かく', kanji: 'none: the sound と, from the title of the play', funny: 'Kachi paints it himself, badly' });
    p('road', () => this.step >= 8 && t.rail.open && this.hands && !t.playing, [AT.road[0] + 0.5, 0.3, AT.road[2]], 'road of light on the water', [10.4, 2.6, 2.4], 'last lamp on the boards', null, () => this.leave(), { verb: 'walk on', needs: 'the light that the moon lays on the water', kanji: 'none', funny: 'every sentence she can think of, as long as she likes' });
    p('and', () => this.step === 6 && this.hands && g.is('to') && t.rail.open && !t.playing, [0, 1.2, 1], 'small round signs', [0, 7.5, 1.8], 'title board', null, () => this.lastHelp(), { verb: 'swap', needs: 'the title of the play: cat AND fish', kanji: 'none', funny: 'the cat opens its mouth, and cannot' });
  }
  private nextFrog(): number { return Math.max(0, this.hung.indexOf(null)); }
  private serveMoon(): void { this.setRow(['tsuki', 'o', 'sakana', 'ga', 'taberu']); void this.c.t.pull(); }
  private setRow(n: (string | null)[]): void { const t = this.c.t, all = [...t.rail.row, ...t.rail.ledge].filter((x): x is string => !!x); t.rail.set(n, all.filter((x) => !n.includes(x))); t.rail.changed(t.rail.row); audio.sfx('hang'); }
  private lastHelp(): void { this.setRow(['neko', 'to', 'sakana', 'ga', 'taberu']); void this.c.t.pull(); }
}
void WATER; void read;
