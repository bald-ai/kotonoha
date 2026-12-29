/**
 * III-4, M2 to M4 (docs/acts/act3.md §6.4, §6.5): the strings that find their way to the tree, "one, and one more", the red box with four
 * sockets, a letter that has to be stolen from another sign, and the lighting: from the star down, once around the whole valley.
 */
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { ease } from '../core/ease';
import { MOODS } from '../core/mood';
import { store } from '../core/store';
import { fx } from '../fx';
import type { WrittenSign } from '../game/signs';
import { Geo, type V3 } from '../kit/geo';
import { byArch, C, P, STALL_LIGHTS, STALL_WORDS } from './a3s4.plan';
import { G, STALL_LAMPS, type Lamp } from './a3s4.lamps';
import type { FolkId } from './a3s4.folk';
import type { Market } from './a3s4.market';
import { ROLL } from './a3s4.called';
import { Turtle } from './a3s2.turtle';
import { land, onStall, toWorld } from './a3s4.town';

const BOX = P.switch, SOCK = 0.41;
const STAR: V3 = [P.tree[0], P.treeH + 0.35, P.tree[2]], FOOT: V3 = [P.tree[0], 0.3, P.tree[2]];
const onBox = (p: V3): V3 => [BOX[0] + p[0], BOX[1] + p[1], BOX[2] + p[2]];
const onPlate = (p: V3): V3 => toWorld([P.plate[0], land(P.plate[0], P.plate[2]), P.plate[2]], 0.22, p);
const onHut = (p: V3): V3 => toWorld([P.hut[0], land(P.hut[0], P.hut[2]), P.hut[2]], P.hutYaw, p);
/** Everybody who has a face and a flame. Noel does not count: it does not work. */
export const CROWD: readonly FolkId[] = ['chika', 'moka', 'seller', 'kidA', 'kidB', 'kidC', 'she', 'he', 'big', 'girl', 'boy', 'taro', 'snowman'];

const { paper, light, shade, stars } = MOODS.snowNight;
/** The current is gone, the moon is not: silver blue on snow and roofs, more stars, and everything can be seen. Every small flame is warm before it. */
export const MOONLIT = { paper: '#a6b7df', light: '#a2c0f6', shade: '#2b4480', stars: 1.4 } as const;
/** And the night with all its lamps again. */
const LAMPLIT = { paper, light, shade, stars };

export class Hub {
  private sockets: Lamp[] = []; private button!: Mesh; private plate: WrittenSign[] = []; private hut: Lamp[] = [];
  private busy = false;
  /** The lamp in her hand, or in the last socket. */
  private stolen: { word: string; i: number; lamp: Lamp; from: V3; yaw: number; lean: number; size: number } | null = null;
  constructor(readonly m: Market) {}
  /** カメ from the lamp street: a camera until she took the ラ away. It is slow, but it comes. */
  private kame: Turtle | null = null;
  async photo(first = false): Promise<void> { const m = this.m, k = this.kame; if (!k) return; if (!first) { await k.turnTo(m.her); void m.her.play('wave'); } void k.play('flash'); await m.ctx.wait(0.5); audio.sfx('switch', { pitch: 6, gain: first ? 0.8 : 1 }); fx.rays([k.pos.x, k.pos.y + 0.65, k.pos.z], { size: first ? 2.6 : 0.9, quiet: true }); await m.ctx.wait(1.2); void k.play('blink'); }
  private get ready(): boolean { const m = this.m; return m.is('str.0') && m.is('str.1') && m.is('str.2'); }
  /** The box hums and waits for a press. */
  private get live(): boolean { return this.ready && !this.m.is('tree') && !this.busy; }

  build(): void {
    const { ctx, letters, g, L } = this.m, m = this.m;
    // ── the old plate at the tree: 一つ、また 一つ
    const b = m.small; b.paint({ word: C.tree, kind: 'wood' });
    b.group(() => { for (const s of [-1, 1]) b.box(0.08, 0.95, 0.08, { color: '#5c3b2a' }).move(s * 0.62, 0, 0); b.box(1.62, 0.44, 0.07, { color: '#8a5c3c', bevel: 0.02, line: 'bold' }).move(0, 0.58, 0.05); b.box(1.7, 0.07, 0.16, { color: '#f7f8f4', kind: 'snow', bevel: 0.03 }).move(0, 1.02, 0.05); }).rotY(0.22).at([P.plate[0], land(P.plate[0], P.plate[2]), P.plate[2]]);
    for (const [i, t, x] of [[0, '一つ、', -0.47], [1, 'また 一つ', 0.31]] as const) {
      g.sign({ id: `plate.${i}`, where: 'plate', text: t, at: onPlate([x, 0.80, 0.10]), size: 0.215, yaw: 0.22, style: 'ink', color: '#3a2620', notice: 5 });
      const lit = g.sign({ id: `plate.${i}l`, text: t, at: onPlate([x, 0.80, 0.115]), size: 0.215, yaw: 0.22, style: 'glow', color: '#ffcf70', touch: false }); lit.opacity(0); this.plate.push(lit);
    }
    // ── the switch: a fat button, and over it ス タ ー and a hole
    this.sockets = ['ス', 'タ', 'ー', 'ト'].map((c, i) => letters.add(c, { at: onBox([(i - 1.5) * SOCK, 1.735, 0.075]), size: 0.39, word: C.switch, color: '#ffc04d', tag: `sock${i}` })); this.sockets[3].ink = 0; this.sockets[3].touch();
    const k = new Geo(152); k.lathe([[0.175, 0], [0.185, 0.05], [0.16, 0.10], [0.05, 0.125], [0, 0.125]], { sides: 22, color: '#e8492c', kind: 'metal', word: C.switch, line: 'use' }).rotX(Math.PI / 2);
    this.button = ctx.prop(k, { shadow: false }); this.button.position.set(...onBox([0, 1.02, 0.245])); L.glow(onBox([0, 1.02, 0.45]), 0.62, '#ff7a4a', G.button);
    const stand: readonly [number, number] = [BOX[0] - 0.95, BOX[2] + 0.75];
    ctx.interact({ id: 'switch', at: onBox([0, 1.05, 0.3]), r: 0.42, stand, when: () => m.is('arch') && (!m.is('tree') || !!this.asked?.()) && !this.busy && !m.carries('lamp'), use: () => (m.is('tree') ? this.again() : this.press()) });
    // the whole machine is the button: a click beside it sent her behind it, where nobody sees her (finish1)
    ctx.interact({ id: 'machine', at: onBox([0, 1.35, 0.2]), r: 0.85, stand, quiet: true, priority: -0.12, when: () => m.is('arch') && !this.busy && !m.carries('lamp'), use: async () => { if (!m.is('tree')) { await this.press(); return; } if (this.asked?.()) { await this.again(); return; } void m.her.play('reach'); audio.sfx('switch'); audio.sfx('sparkle', { gain: 0.5 }); const lit = L.on[G.star]; await ctx.tween(0.9, (k) => { L.on[G.star] = lit + Math.sin(k * Math.PI * 2) ** 2 * 0.5; }); } });
    ctx.interact({ id: 'chika:asks', at: m.chika, lift: 0.9, r: 0.5, quiet: true, priority: -0.05, when: () => m.is('arch') && !m.is('tree') && !this.busy && !m.hand, use: () => this.show() });
    ctx.interact({ id: 'socket', at: onBox([1.5 * SOCK, 1.735, 0.2]), r: 0.34, stand, priority: 0.3, when: () => this.live && m.is('star') && m.carries('lamp'), use: () => this.screwIn() });
    ctx.interact({ id: 'plate', at: onPlate([0, 0.8, 0.1]), r: 0.6, when: () => m.is('arch'), use: async () => { void m.her.play('look'); await ctx.wait(0.5); } });
    if (store.is('a3s2.kame')) { this.kame = ctx.actor(new Turtle(C.gifts), [KAME[0], 0, KAME[1] + 2.2], Math.PI); this.kame.nav = null; this.kame.visible = false; ctx.interact({ id: 'kame', at: { pos: this.kame.pos }, lift: 0.35, r: 0.42, near: 1.0, when: () => m.is('tree') && !this.busy, use: () => this.photo() }); }
    // ── トイレ. Somebody is in there
    this.hut = letters.text('トイレ', { at: onHut([0, 2.86, 0.84]), size: 0.46, yaw: P.hutYaw, word: C.hut, color: '#9fd8ff', lit: 1, tag: 'hut' }); m.signs.set('トイレ', this.hut); this.hut[0].roll = -0.13; this.hut[0].touch();
    const rail = m.small; rail.paint({ word: C.hut, kind: 'metal', color: '#3d3f4a' }); for (const s of [-1, 1]) rail.rod(onHut([s * 0.62, 2.45, 0.80]), onHut([s * 0.62, 2.86, 0.80]), 0.022); rail.rod(onHut([-0.78, 2.86, 0.79]), onHut([0.78, 2.86, 0.79]), 0.022);
    ctx.light(onHut([0, 2.6, 1.0]), { r: 0.9, color: '#9fd0ff', word: C.litHut }); L.set(G.hut, 1); L.set(G.sky, 1);
    ctx.interact({ id: 'hut', at: onHut([0, 1.2, 0.7]), r: 0.75, when: () => m.is('arch') && !this.busy, use: () => this.knock() });
    this.voice = g.speaker({ id: 'hut', name: 'somebody', folk: 'lantern', at: onHut([0, 1.9, 0.75]), pitch: -4 });

    g.names({ 'goal.3-4.e': () => onBox([1.5 * SOCK, 1.7, 0]) }); // "One lamp is missing": the hole in the sign at the tree. The fox looks at the hut that has the lamp, and that is the answer
    g.hint({ id: 'star', goal: () => (m.is('names') ? 'goal.3-4.again' : m.is('to') ? 'goal.3-4.f' : m.carries('lamp') ? 'goal.3-4.put' : m.is('star') ? 'goal.3-4.e' : 'goal.3-4.press'), about: { verb: 'carry a letter', needs: 'スター lights only the star; スタート was the first word she drove with; ト hangs in トイレ and トマト', funny: 'the lamp comes from the toilet, and it gets dark in there' }, open: () => this.live, look: () => (m.is('to') ? { at: onBox([0, 1, 0.3]), thing: 'fat red button' } : m.carries('lamp') ? { at: onBox([1.5 * SOCK, 1.7, 0]), thing: 'empty place for a lamp' } : m.is('star') ? { at: onHut([-0.4, 2.8, 0.8]), thing: 'sign on the small hut' } : { at: onBox([0, 1, 0.3]), thing: 'fat red button' }),
      think: () => (m.is('star') && !m.is('to') && !m.carries('lamp') ? { a: onBox([-0.4, 1.7, 0.1]), aName: 'red box', b: onHut([-0.4, 2.8, 0.8]), bName: 'loose lamp' } : null), show: async () => { if (!m.is('star') || m.is('to')) { await m.goTo(stand as unknown as V3); await this.press(); return; } if (m.carries('lamp') && !m.hand!.id.startsWith('ト')) this.putBack(); if (!m.carries('lamp')) await this.take('トイレ', 0); await m.goTo(stand as unknown as V3); await this.screwIn(); } });
  }
  private voice!: { say(l: { text: string; romaji?: string; words?: readonly string[] }, o?: { now?: boolean; hold?: number }): Promise<void> };
  /** Every lamp of these signs can be unscrewed. Call it after the stalls are built. */
  thieves(): void {
    const { ctx } = this.m, m = this.m;
    for (const [word, lamps] of m.signs) { if (word === 'クリスマス') continue; lamps.forEach((l, i) => { ctx.interact({ id: `lamp:${word}:${i}`, at: { pos: l.pos }, lift: 0, r: 0.24, sign: word, priority: 0.35, near: word === 'トイレ' ? 1.5 : 3.2, when: () => this.live && m.is('star') && !m.is('to') && l.visible && l !== this.stolen?.lamp, use: () => this.take(word, i) }); }); }
    // one of them has sat loosely all evening, and now that a lamp is missing at the tree one sees it: it flickers, and it hangs crooked
    { const l = this.hut[0]; let t = 0; ctx.onUpdate((dt) => { if (!this.live || !m.is('star') || m.is('to') || this.stolen) return; t += dt; const q = t % 2.7, on = q < 1.7 ? 1 : q < 1.8 ? 0.15 : q < 1.95 ? 0.9 : q < 2.25 ? 0.05 : 0.8; if (Math.abs(l.lit - on) > 0.01 || q > 1.7) { l.lit = on; l.roll = -0.13 + (q > 1.7 ? Math.sin(q * 34) * 0.10 : 0); l.touch(); } }); }
    ctx.interact({ id: 'giveback', at: { get pos() { return m.her.pos; } } as never, lift: 1.0, r: 0.3, remote: true, priority: -0.5, when: () => m.carries('lamp') && !this.busy, use: () => this.putBack() });
  }

  // ───────────────────────────────────────── one, and one more

  /** A string has something to shine for: 0 stalls, 1 Moka, 2 words. The light runs along it to the tree. */
  async strung(n: 0 | 1 | 2): Promise<void> {
    const m = this.m, { ctx, L } = m, group = [G.strStalls, G.strMoka, G.strWords][n]; if (m.is(`str.${n}`)) return; m.mark(`str.${n}`);
    const k = [0, 1, 2].filter((i) => m.is(`str.${i}`)).length, gone = (): boolean => ctx.gone || m.is('star'); m.g.progress();
    void m.stay(k === 3 ? 4 : 5.2, 'main', 1.6); await ctx.wait(0.5); if (gone()) return; // (she has her hands free all the while: whoever has something else to do goes and does it)
    audio.sfx('relay'); void L.fade(group, 1, 1.7, 'climb'); for (let i = 0; i < 12; i++) audio.sfx('ornament', { gain: 0.35, pitch: i * 0.8 - 4, delay: 0.1 + i * 0.13, pan: n === 1 ? -0.5 + i * 0.05 : n === 2 ? 0.5 - i * 0.05 : 0 });
    const c = m.chika; void c.walkTo(P.chika2, { speed: 3.2 }); await ctx.wait(1.6); if (gone()) return;
    m.g.saw(k === 1 ? '一つ' : 'また一つ', 'plate.lit'); void ctx.tween(0.8, (q) => { this.plate[k === 1 ? 0 : 1].opacity(k === 3 ? 0.4 + 0.6 * Math.abs(Math.cos(q * Math.PI * 1.5)) : q); }); void c.turnTo([P.plate[0], P.plate[2]] as never);
    void m.say('chika', k === 1 ? 'ヒトツ！' : 'マタ ヒトツ！', { act: 'jump', romaji: k === 1 ? 'hitotsu!' : 'mata hitotsu!', hold: 2.2, words: [] }); if (k === 1) m.g.confirm('一つ', 'plate', { quiet: true }); await ctx.wait(1.1);
    if (this.ready && !gone()) await this.hum();
    m.g.progress();
  }
  private async hum(live = true): Promise<void> {
    const m = this.m, { ctx, L } = m; audio.loop('neon', 0.35); for (let i = 0; i < 3; i++) { const l = this.sockets[i]; if (live) void ctx.wait(i * 0.2).then(() => m.glow(l, 0.45, 0.5)); else { l.lit = 0.45; l.touch(); } } L.set(G.button, live ? 0 : 1); if (!live) { ctx.reveal.set(C.switch, 1); return; }
    void ctx.reveal.flood(C.switch, onBox([0, 1.6, 0]), { seconds: 1.6, reach: 5 }); void L.fade(G.button, 1, 0.9);
    void m.stay(60, 'walk', 1.6); const c = m.chika; await c.walkTo([1.25, 0, 1.1], { speed: 3.0 }); if (ctx.gone || m.is('star')) return; void c.turnTo([0, 0.3] as never); void c.play('point'); await ctx.wait(1.4); c.lookAt(m.her);
  }
  async knock(): Promise<void> { const m = this.m; audio.sfx('knock'); await m.ctx.wait(0.5); void this.voice.say({ text: 'ハイッテマス！', romaji: 'haittemasu!', words: [] }, { now: true, hold: 0.8 }); await m.ctx.wait(0.6); }

  // ───────────────────────────────────────── the button

  /** Chika works here: she points at the next thing that is still dark, and there it glitters for a moment. */
  private async show(): Promise<void> {
    const m = this.m, c = m.chika, to = !m.is('stalls') ? P.boards : !m.is('orders') ? P.moka : !m.is('words') ? (m.is('read') ? P.fire : P.words) : P.switch;
    await c.turnTo([to[0], to[2]] as never); void c.play('point'); fx.sparkle([to[0], 1.4, to[2] + 0.5], { size: 1.0, n: 9, quiet: true }); await m.ctx.wait(1.1);
  }
  private async press(): Promise<void> {
    const m = this.m, { ctx } = m; if (this.dim) { this.dim.count++; return; } if (this.busy) return; const z = this.button.position.z; void m.her.play('reach'); audio.sfx('switch'); void ctx.tween(0.3, (k) => { this.button.position.z = z - Math.sin(k * Math.PI) * 0.07; });
    if (!this.ready) { // too early: its lamps try, and whoever works here points at what is still dark
      await ctx.wait(0.25); audio.sfx('buzz', { gain: 0.3 }); const three = this.sockets.slice(0, 3), was = three.map((s) => s.lit); for (const k of [0.5, 0.05, 0.35, 0]) { three.forEach((s, i) => { s.lit = was[i] + k; s.touch(); }); await ctx.wait(0.09); } three.forEach((s, i) => { s.lit = was[i]; s.touch(); }); audio.sfx('clank', { gain: 0.4 }); await this.show(); return;
    }
    if (m.is('to')) { await this.lighting(); return; }
    this.busy = true;
    await m.film(async (free) => {
      const first = !m.is('star'); void ctx.cam.play(first ? 'switch' : 'walk', 0.7); await ctx.wait(0.25); const three = this.sockets.slice(0, 3);
      await m.spell(three, { step: 0.2, gain: 1 }); m.g.saw('スター', 'switch');
      if (!first) { void ctx.tween(0.9, (k) => { m.L.on[G.star] = 1 + Math.sin(k * Math.PI) * 0.6; }); await ctx.wait(0.3); this.busy = false; free(); await ctx.wait(0.5); if (!m.is('to')) m.lit(three, 0.45); return; }
      void ctx.cam.play('tree', 1.7); await ctx.wait(1.0); m.L.set(G.star, 0); void m.L.fade(G.star, 1, 0.8); audio.sfx('sparkle'); audio.cue('word'); m.mark('star'); m.g.confirm('スター', 'top', { at: STAR });
      for (const id of CROWD) { const w = m.cast[id]; w.lookAt(STAR); void ctx.wait(Math.random() * 0.4).then(() => w.play('surprise')); } m.her.lookAt(STAR as never); void m.g.fox.look(STAR as never); await ctx.wait(1.5);
      this.busy = false; free(); void m.stay(5.5); m.her.lookAt(null);
      // politely, nothing. She may be on her way already
      audio.hush(0.25, 1.0); await ctx.wait(1.2); void m.cast.she.play('clap'); audio.sfx('clap', { gain: 0.5 }); await ctx.wait(1.2); audio.hush(1, 1.0);
      for (const id of CROWD) m.cast[id].lookAt(null); m.g.fox.look(null); if (m.is('to') || this.stolen) return; m.lit(three, 0.45); void m.say('chika', 'スター…', { act: 'huh', hold: 1.4 }); audio.sfx('buzz', { gain: 0.35 }); const s = this.sockets[3]; for (const k of [0.25, 0, 0.3, 0, 0.3, 0]) { s.lit = k; s.touch(); await ctx.wait(0.14); }
    });
    this.busy = false; m.g.progress();
  }

  // ───────────────────────────────────────── stealing a letter

  private async take(word: string, i: number): Promise<void> {
    const m = this.m, { ctx } = m; if (m.carries('lamp')) await this.putBack(); if (m.hand) return; const lamps = m.signs.get(word)!, l = lamps[i], her = m.her;
    this.stolen = { word, i, lamp: l, from: [l.pos.x, l.pos.y, l.pos.z], yaw: l.yaw, lean: l.lean, size: l.size }; void her.play('grab'); audio.sfx('screw'); await ctx.wait(0.3); l.lit = 0; l.touch(); audio.beat(l.char, 0.6);
    await l.fly({ at: [her.pos.x, her.pos.y + 0.62, her.pos.z + 0.3], yaw: 0, lean: 0, size: 0.36 }, 0.7, 0.4);
    m.carry({ kind: 'lamp', id: `${l.char}:${word}:${i}`, up: 0.62, ahead: 0.32, follow: (x, y, z) => { l.pos.set(x, y, z); l.yaw = 0; l.touch(); } }); m.g.saw(l.char, 'stolen'); m.g.progress();
    // what is left has something to say, too
    const rest = lamps.filter((x) => x !== l), text = rest.map((x) => x.char).join('');
    if (word === 'トイレ') { void m.L.fade(G.hut, 0, 0.12); m.lamp(C.litHut, false); m.lit(rest, 0.12); if (i === 0) m.g.saw(text, 'hut'); audio.sfx('bump'); await ctx.wait(0.3); void this.voice.say({ text: 'ワッ！', romaji: 'wa!', words: [] }, { now: true, hold: 0.8 }); }
    else if (text === 'マト') { m.g.saw('マト', 'stall'); void this.arrow(word); } else { for (const k of [0.4, 1]) { m.lit(rest, k); await ctx.wait(0.08); } if (text.length > 1) m.g.saw(text, 'stall'); }
  }
  /** トマト without its first lamp: マト, a target. Somebody takes it at its word. */
  private async arrow(word: string): Promise<void> {
    const m = this.m, { ctx } = m, i = P.stalls.findIndex((_, k) => { const l = m.signs.get(word)![1]; return Math.abs(P.stalls[k][0] - l.pos.x) < 1.3; }); if (i < 0) return;
    if (!this.shaft) { const g = new Geo(154); g.rod([0, 0, 0], [0, 0, 0.62], 0.014, { color: '#8a5c3c', kind: 'wood', word: 63 }); for (const a of [0, 1.05, 2.1]) g.box(0.10, 0.006, 0.13, { color: '#f7efdc', kind: 'paper', word: 63 }).rotZ(a).move(0, 0, 0.56); this.shaft = ctx.prop(g, { shadow: false }); }
    const a = this.shaft, to = onStall(i, [0.05, 1.56, -0.2]), from: V3 = [to[0] + 2.4, to[1] + 0.9, 3.5]; a.visible = true; audio.sfx('whoosh'); a.rotation.set(0, Math.atan2(from[0] - to[0], from[2] - to[2]), 0);
    await ctx.tween(0.32, (k) => { a.position.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * 0.2, from[2] + (to[2] - from[2]) * k); }, ease.linear); audio.sfx('thud'); await ctx.tween(0.7, (k) => { a.rotation.x = Math.sin(k * 40) * 0.09 * (1 - k); }); void m.cast.boy.play('clap');
  }
  private shaft: Mesh | null = null;
  private async putBack(): Promise<void> {
    const m = this.m, s = this.stolen; if (!s) return; m.drop(); this.stolen = null; await this.flyHome(s);
  }
  private async flyHome(s: NonNullable<Hub['stolen']>): Promise<void> {
    const m = this.m; audio.sfx('unhang'); await s.lamp.fly({ at: s.from, yaw: s.yaw, lean: s.lean, size: s.size }, 0.8, 0.8); audio.sfx('screw', { gain: 0.7 }); if (s.word === 'トイレ') { s.lamp.roll = -0.13 * (s.i === 0 ? 1 : 0); m.L.set(G.hut, 1); m.lamp(C.litHut, true); } if (this.shaft) this.shaft.visible = false; m.lit(m.signs.get(s.word)!, 1);
  }
  private async screwIn(): Promise<void> {
    const m = this.m, { ctx } = m, s = this.stolen; if (!s || this.busy) return; this.busy = true; m.drop();
    await m.film(async (free) => {
      void ctx.cam.play('switch', 0.9); void m.her.play('hang'); const at = this.sockets[3].pos; await s.lamp.fly({ at: [at.x, at.y, at.z + 0.012], yaw: 0, lean: 0, size: 0.40 }, 0.5, 0.3); audio.sfx('screw'); await ctx.wait(0.12);
      const row = [...this.sockets.slice(0, 3), s.lamp]; await m.spell(row, { step: 0.17, gain: 0.9 });
      if (s.lamp.char === 'ト') {
        m.mark('to'); audio.yes(1, 1); m.g.saw('スタート', 'switch'); void m.say('chika', 'スタート！！', { act: 'jump', hold: 1.2 }); m.g.confirm('スタート', 'switch', { quiet: true }); void m.L.fade(G.button, 1.6, 0.6); for (const id of CROWD) if (id !== 'chika') m.cast[id].lookAt(onBox([0, 1, 0])); await ctx.wait(0.5); return;
      }
      const t = `スター${s.lamp.char}？`; void m.say('chika', t, { act: 'huh', words: [], hold: 1.2 }); await ctx.wait(0.7); audio.sfx('no'); m.lit(row, 0); await ctx.wait(0.12); m.lit(row, 0.5); this.stolen = null; this.busy = false; free(); await this.flyHome(s); if (!m.is('to')) m.lit(this.sockets.slice(0, 3), 0.45);
    });
    if (!m.is('to')) void ctx.cam.play('walk', 1.4);
    this.busy = false; m.g.progress();
  }

  // ───────────────────────────────────────── the lighting. It is hers: 一つ、また 一つ, one, and one more

  private get row(): Lamp[] { return [...this.sockets.slice(0, 3), this.stolen?.lamp ?? this.sockets[3]]; }
  /** The first press: everything goes out, and in the dark they say their names. Then the button glows, the only thing that does, and every press lights one more ring of the tree. */
  private async lighting(live = true): Promise<void> {
    const m = this.m, { ctx } = m, cam = ctx.cam, row = this.row; if (this.busy) return; this.busy = true;
    if (!this.stolen) { this.sockets[3].ink = 1; this.sockets[3].touch(); }
    await ctx.cutscene(async () => {
      if (!live) { void cam.play(ROLL, 1.6); await this.dark(); await ctx.wait(0.4); return; }
      void cam.play('switch', 0.6); await ctx.wait(0.25); await m.spell(row, { step: 0.17, gain: 1 }); audio.sfx('relay'); await ctx.wait(0.15);
      await this.dark(); void cam.play(ROLL, 1.4, ease.inOut); await ctx.wait(0.35); await m.called.roll((k) => this.rings?.(k), CROWD); m.mark('names');
    });
    this.busy = false; m.g.progress(); void this.presses();
  }
  /** Everything is out and the button waits: in the dark every click is the button. */ private dim: ReturnType<Market['taps']> | null = null;
  /** Nobody has to aim. Whoever only looks gets the next ring after a while. */
  private async presses(): Promise<void> {
    const m = this.m, { ctx, L } = m, taps = (this.dim = m.taps()); let t = 0; const beat = ctx.onUpdate((dt) => { t += dt; if (this.dim) L.on[G.button] = 0.95 + 0.45 * Math.sin(t * 4.2); });
    for (let n = 0; n < RUNGS.length; n++) { await taps.wait(n + 1, n ? 5 : 7); if (ctx.gone) return; if (n === RUNGS.length - 1) { this.dim = null; beat(); taps.end(); } await this.rung(n, taps.count > n + 1); }
  }
  /** One ring, and one more. The last one lets go of everything. */
  private async rung(n: number, fast: boolean): Promise<void> {
    const m = this.m, { ctx, L } = m, [a, b, s] = RUNGS[n], last = n === RUNGS.length - 1, z = 0.245, hurry = fast ? 0.55 : 1;
    void m.her.play('reach'); audio.sfx('switch'); audio.yes(n + 1, RUNGS.length); void ctx.tween(0.26, (k) => { this.button.position.z = onBox([0, 0, z - Math.sin(k * Math.PI) * 0.07])[2]; });
    if (!n) { // nobody has an answer to who she is. Then the tree has one
      for (const id of CROWD) m.cast[id].lookAt(STAR); m.g.fox.look(STAR as never); m.called.over((k) => this.rings?.(k), 1.2); void ctx.mood.to(MOONLIT, 1.4); void ctx.cam.play('tree', 2.0, ease.inOut);
      L.on[G.ember] = 1.5; L.run[G.ember] = 0.2; L.on[G.tree] = 1.4; void m.give('スタート', STAR, { seconds: 7, reach: 11.5 }); void ctx.tween(0.5, (k) => { L.run[G.ember] = 0.2 + 0.55 * k; });
    }
    this.plate[Math.min(1, n)].opacity(1); for (let i = 0; i < 7; i++) audio.sfx('ornament', { gain: 0.34, pitch: n * 5 + i * 0.9 - 5, delay: 0.05 + (i * s * hurry) / 8 });
    const l = n === 1 ? m.fir.garland.slice(0, 3) : n === 2 ? m.fir.garland.slice(3) : []; for (const [i, x] of l.entries()) void ctx.wait(0.15 + i * 0.17 * hurry).then(() => { audio.beat(x.char, 1, (i - l.length / 2) * 0.12); void m.glow(x, 1.6, 0.10).then(() => m.glow(x, 1.3, 0.5)); m.g.saw(x.char, 'garland'); });
    if (last) { this.busy = true; m.mark('tree'); }
    const run = ctx.tween(s * hurry, (k) => { const r = a + (b - a) * k; L.run[G.tree] = r; m.fir.warm(r, 1); }, ease.linear);
    if (!last) { await run; return; }
    await m.film(async (free) => { await run; L.run[G.tree] = 1; await this.ring(free); }); this.busy = false; m.g.progress();
  }
  /** The brazier belongs to the word stall. */
  fire: ((k: number, seconds: number) => void) | null = null;
  /** What comes with the bells: a shadow before the moon, while the picture is still wide, and four boxes in the snow. */
  after: ((free: () => void) => Promise<void>) | null = null;
  /** Everything goes out. Stars. Snow. */
  private async dark(): Promise<void> {
    const m = this.m, { ctx, L } = m; audio.hush(0, 0.15); audio.loop('neon', 0); audio.loop('crowd', 0); audio.loop('fire', 0); const on = Float32Array.from(L.on), lamps = m.letters.list, lit = lamps.map((l) => l.lit), fl = CROWD.map((id) => m.cast[id].flame); this.before = on;
    for (const c of LIT) ctx.reveal.set(c, 0); void ctx.mood.to(MOONLIT, 0.7); this.fire?.(0.0, 0.35);
    await ctx.tween(0.3, (k) => { for (let i = 0; i < on.length; i++) if (i !== G.star && i !== G.sky) L.on[i] = on[i] * (1 - k); L.on[G.star] = 1 + 0.55 * k; L.on[G.sky] = 1 + 0.5 * k; lamps.forEach((l, i) => { if (lit[i] > 0) { l.lit = lit[i] * (1 - k); l.touch(); } }); CROWD.forEach((id, i) => { m.cast[id].flame = fl[i] + (0.10 - fl[i]) * k; }); });
    for (const id of CROWD) m.cast[id].lookAt(STAR); m.her.lookAt(STAR as never); m.g.fox.look(STAR as never);
  }
  private before: Float32Array | null = null;
  /** The empty places for the letters of her own name, over her head. */
  rings: ((k: number) => void) | null = null;
  /** Presents are waiting: she may want to hear the names once more. */
  asked: (() => boolean) | null = null;
  /** Light off, names, light on: whoever thinks of the red button when nobody wears a name plate is right. */
  private async again(): Promise<void> {
    const m = this.m, { ctx, L } = m; this.busy = true;
    await ctx.cutscene(async () => {
      void ctx.cam.play('switch', 0.6); await ctx.wait(0.3); await m.spell(this.row, { step: 0.16, gain: 0.8 }); audio.sfx('relay'); const on = Float32Array.from(L.on), lit = m.letters.list.map((l) => l.lit), fl = CROWD.map((id) => m.cast[id].flame); await ctx.wait(0.2); await this.dark(); void ctx.cam.play(ROLL, 1.6, ease.inOut); await ctx.wait(0.6);
      await m.called.roll((k) => this.rings?.(k), CROWD); m.called.over((k) => this.rings?.(k), 0.6);
      audio.sfx('relay'); audio.sfx('light', { gain: 0.6 }); audio.hush(1, 1.4); audio.loop('crowd', 0.55); audio.loop('fire', 0.4); void ctx.mood.to(LAMPLIT, 0.9); this.fire?.(0.8, 0.7);
      for (const c of LIT) void ctx.reveal.flood(c, FOOT, { seconds: 1.3, reach: 30 }); await ctx.tween(0.9, (k) => { for (let i = 0; i < on.length; i++) L.on[i] = on[i] * (i === G.sky || i === G.star ? 1 : k); m.letters.list.forEach((l, i) => { if (lit[i] > 0) { l.lit = lit[i] * k; l.touch(); } }); CROWD.forEach((id, i) => { m.cast[id].flame = 0.1 + (fl[i] - 0.1) * k; }); });
      for (const id of CROWD) m.cast[id].lookAt(null); m.her.lookAt(null); await ctx.cam.play(m.view, 1.5);
    });
    this.busy = false; m.g.progress();
  }
  /** A ring of colour runs from the foot of the tree over the square, the roofs, the valley, up the mountain. */
  private async ring(free: () => void): Promise<void> {
    const m = this.m, { ctx, L } = m; audio.cue('treelight'); audio.sfx('flood'); audio.hush(1, 0.8); audio.layers(6, 6); audio.loop('crowd', 0.6); audio.loop('fire', 0.4);
    for (const c of PLACES) if (!ctx.reveal.isOpen(c)) void ctx.reveal.flood(c, FOOT, { seconds: 3.0, reach: 30 }); void ctx.reveal.flood(C.town, FOOT, { seconds: 5.0, reach: 125 }); void ctx.mood.to(LAMPLIT, 1.6); void ctx.wait(0.5).then(() => this.fire?.(0.8, 0.7));
    for (const c of LIT) void ctx.reveal.flood(c, FOOT, { seconds: 2.6, reach: 30 }); void ctx.tween(1.6, (k) => { L.on[G.star] = 1.55 - 0.45 * k; L.on[G.tree] = 1.4 - 0.4 * k; L.on[G.ember] = 1.5 - 0.5 * k; });
    const at: readonly (readonly [number, number])[] = [[G.strStalls, 0.1], [G.strMoka, 0.1], [G.strWords, 0.1], [G.tabA, 0.35], [G.tabC, 0.4], [G.tabB, 0.45], [G.words, 0.5], [G.moka, 0.55], ...STALL_LAMPS.map((g) => [g, 0.6] as const), [G.tabD, 0.65], [G.hut, 0.8], [G.box, 1.1], [G.ride, 1.1], [G.arch, 1.0], [G.fire, 0.5]];
    for (const [g, t] of at) void ctx.wait(t).then(() => L.fade(g, 1, 0.35)); void ctx.wait(1.0).then(() => L.fade(G.town, 1, 3.6, 'climb'));
    void ctx.wait(0.3).then(() => { for (const l of m.letters.list) if (l.visible && l.ink > 0 && l.word !== 63) void m.glow(l, 1, 0.5); }); L.run[G.ember] = 1;
    CROWD.forEach((id, i) => { const w = m.cast[id]; void ctx.wait(0.25 + (i % 5) * 0.09).then(() => { const a = w.flame; void ctx.tween(0.5, (k) => { w.flame = a + (1.35 - a) * k; }); w.lookAt(null); }); });
    m.her.lookAt(null); void m.her.play('surprise'); await ctx.wait(0.4); void ctx.cam.play('crane', 3.6, ease.inOut);
    for (const [i, id] of (['moka', 'seller'] as const).entries()) void ctx.wait(1.3 + i * 0.8).then(() => m.say(id, 'メリークリスマス！', { hold: 2.4 })); /* everybody calls it; only the two at the edges write it, so that the lit tree stands free */
    if (m.giant) { const k = m.giant; void ctx.wait(1.3).then(() => { k.cheer(); }); void ctx.wait(4.4).then(() => { k.say('メリー… クリスマス！'); }); }
    for (const id of CROWD) if (id !== 'moka' && id !== 'snowman') void m.pose(id, 'cheer', 5.5); m.g.confirm('メリークリスマス', 'tree', { at: STAR, quiet: true }); void m.g.fox.do('joy');
    if (this.kame) { const k = this.kame; k.visible = true; void k.walkTo([KAME[0], 0, KAME[1]], { free: true, speed: 0.95 }).then(() => { k.settle('sit'); return this.photo(true); }); }
    void ctx.wait(4.0).then(() => m.g.keep('tree', 'メリークリスマス！')); void ctx.wait(6.5).then(() => { for (const id of CROWD) { const w = m.cast[id]; void ctx.tween(1.2, (k) => { w.flame = 1.35 - 0.35 * k; }); } void ctx.tween(2, (k) => { L.on[G.sky] = 1.5 - 0.5 * k; }); });
    // while everybody still shouts, something with bells goes past the moon. The feast goes on; her hands are free when it has gone and the presents come down
    await ctx.wait(4.1); await this.after?.(free); free();
  }
  /** Before the name every borrowed lamp flies home, so that all signs are whole. */
  whole(live = true): void { const s = this.stolen; this.stolen = null; this.sockets[3].ink = 1; if (s) { if (live) void this.flyHome(s); else { s.lamp.pos.set(...s.from); s.lamp.yaw = s.yaw; s.lamp.lean = s.lean; s.lamp.size = s.size; s.lamp.touch(); } } this.sockets[3].lit = this.sockets[0].lit; this.sockets[3].touch(); }

  restore(): void {
    const m = this.m, { L, ctx } = m; [G.strStalls, G.strMoka, G.strWords].forEach((g, n) => { if (m.is(`str.${n}`)) L.set(g, 1); }); m.lamp(C.litHut, true);
    const k = [0, 1, 2].filter((i) => m.is(`str.${i}`)).length; if (k > 0) this.plate[0].opacity(1); if (k > 1) this.plate[1].opacity(1);
    if (m.is('star')) L.set(G.star, 1);
    if (m.is('to')) { this.sockets[3].ink = 1; this.sockets[3].touch(); }
    if (!m.is('tree')) { if (this.ready) void this.hum(false); if (m.is('names')) void ctx.opened.then(() => this.lighting(false)); return; }
    if (this.kame) { this.kame.visible = true; this.kame.place([KAME[0], 0, KAME[1]], 0.3); this.kame.settle('sit'); }
    for (const c of [...PLACES, ...LIT, C.town, C.tree]) ctx.reveal.set(c, 1); for (const g of [G.arch, ...STALL_LAMPS, G.moka, G.words, G.tree, G.star, G.hut, G.fire, G.town, G.tabA, G.tabB, G.tabC, G.tabD, G.box, G.ride, G.ember]) L.set(g, 1); m.fir.warm(1, 1); m.lit(m.fir.garland, 1); m.lit(this.sockets, 1);
  }
}
/** The rings of the tree, from the star down: how far each one runs (0..1 of all its lamps), and in how many seconds. */
const RUNGS: readonly (readonly [number, number, number])[] = [[0, 0.16, 1.1], [0.16, 0.36, 1.1], [0.36, 0.86, 1.5], [0.86, 1, 0.5]];
/** Where the old camera sits down. */
const KAME: readonly [number, number] = [0.9, 4.9];
/** Places that get their colour with the great ring, and lamps that only give light. Chika, the dog and Noel are not among them: they stay white until they have their present. */
const PLACES = [C.ground, C.arch, C.stalls, ...STALL_WORDS, C.moka, C.stand, C.giant, C.chika, C.words, C.tabA, C.tabB, C.tabC, C.tabD, C.box, C.ride, C.post, C.seller, C.kids, C.hut, C.gifts, C.stairs, C.switch];
const LIT = [C.litArch, ...STALL_LIGHTS, C.litMoka, C.litWords, C.litA, C.litB, C.litC, C.litD, C.litTree, C.litChika, C.litHut, C.litBox, C.litFire];
void byArch;
