/**
 * IV-2, the play: what she can do, what happens then, what is remembered. The rules are a4s2.model.ts, the world is a4s2.world.ts; this file connects them
 * with the sentence strip, the small stone, the fox, the camera, the sounds and the story.
 *
 * Order of every change (S2, S3): the word comes out of the stone or drops into it, *tok*. 0.35 s later the world begins to move. A newer change takes over
 * at any moment. Everything is saved at once; a reload shows the state, not the show.
 */
import { Vector3 } from 'three';
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { Actor } from '../core/actor';
import { ease } from '../core/ease';
import { U } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import type { V2, V3 } from '../kit/geo';
import type { Courier } from '../chars';
import { game } from '../game/game';
import type { Strip, StripPart, LeafView } from '../game/ports';
import type { Stage } from '../game';
import { hasEntry } from '../game/dict';
import { GROUP, type Lamp } from './a4s2.light';
import { advice, apply, FULL, goal, idOf, keyOf, line, moonSet, reach, sentence, sizeOf, small, start, sunStone, sunUp, trayOf, wordOf, type Slot, type State, type Stone } from './a4s2.model';
import { MOUNT, BELL, FIR, FOX, HILL, LEDGE, NEEDLE, PIVOT, riverX, STONES, TARN, wx, wz, type StoneId } from './a4s2.plan';
import type { Small } from './a4s2.small';
import type { StoneSet } from './a4s2.stones';
import type { Ways } from './a4s2.nav';
import type { World } from './a4s2.world';
import type { Gust } from './a4s2.props';
import { DAY, NIGHT, TINY } from './a4s2.mood';

export interface Things { tag: Mesh; tile高: Mesh; tile中: Mesh; tile木: Mesh; bell: Mesh; fish: Mesh; drop: Mesh; ducks: Mesh; sparrows: Mesh; rope: Mesh; boat: Mesh }
interface Save { s: State; done: boolean; night: boolean; seen: Record<string, 1> }
const save = (): Save => store.section('a4s2', () => ({ s: start(), done: false, night: false, seen: {} }) as Save);
const ALL: readonly Stone[] = ['A', 'B', 'C', 'W', 'M', 'L', 'T'];
/** How near she must stand to read, metres of her own world. */
const NEAR = 2.45;
const slotOf = (st: Stone, n: number, s: State): Slot | 'roll' | null => { const p = line(s, st)[n]; return !p || p.kind === 'cut' ? null : p.kind === 'roll' ? 'roll' : p.slot!; };
const stoneOf = (slot: Slot): Stone => (slot === 'N' || slot === 'L' ? 'L' : slot);
const FACE: Readonly<Record<Stone, readonly StoneId[]>> = { A: ['A'], B: ['B'], C: ['C1', 'C2'], W: ['W'], M: ['M'], L: ['L'], T: ['T'] };
const v = new Vector3(), v2 = new Vector3();

export class Play {
  /** what is true */
  s: State;
  /** her place on the plateau, in local metres, while the world changes under her feet */
  private hold: [number, number] | null = null;
  private near: Stone | null = null; private clicked: Stone | null = null; private asking = -1; private stripKey = '';
  /** words that somebody is just handing to her: not in the tray yet */
  private readonly coming = new Set<string>();
  private readonly tj: Record<string, number> = {};
  private job = 0; private wj = 0;
  private unlock: (() => void) | null = null;
  private lastKey = -9;
  readonly spots = new Map<string, { pos: Vector3; stand: [number, number]; def: { r?: number } }>();
  day = false;
  constructor(readonly ctx: SceneCtx, readonly g: Stage, readonly lamp: Lamp, readonly world: World, readonly stones: StoneSet, readonly ways: Ways, readonly kid: Small, readonly gust: Gust, readonly t: Things) {
    this.s = save().s;
    ctx.on('use:start', (e) => { if (e.id.startsWith('stone:')) this.open(e.id.slice(6, 7) as Stone); });
    const key = (e: KeyboardEvent) => { this.lastKey = e.key === 'Tab' ? this.lastKey : ctx.time; }, point = () => { this.lastKey = -9; }; window.addEventListener('keydown', key); window.addEventListener('pointerdown', point);
    ctx.own({ dispose: () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', point); game.ui.strip(null); } });
  }
  get done(): boolean { return save().done; }
  private saveNow(): void { save().s = this.s; store.touch(); }
  private get her(): Courier { return this.ctx.player as Courier; }
  private get size(): 'tiny' | 'low' | 'normal' | 'giant' { return sizeOf(this.s); }

  // ───────────────────────────────────────── where things are

  /** Her place in local metres. */
  local(out: V2 | null = null): [number, number] { void out; const p = this.ctx.player.pos, w = this.world; return [(p.x - this.lamp.ox) / w.s - (this.s.at === 'west' ? this.lamp.shift[GROUP.west * 4] : 0), (p.z - this.lamp.oz) / w.s]; }
  /** Puts her on a local place (used while the world grows or shrinks around her). */
  private stand(x: number, z: number, y = 0): void { const w = this.world, p = this.ctx.player.pos; w.at(x, y, z, this.s.at === 'west' ? GROUP.west : GROUP.east, p); }

  // ───────────────────────────────────────── the strip

  /** Stones she could change now, or after a step over the water. */
  can(st: Stone): boolean {
    if (this.done) return false; const s = this.s, r = reach(s), has = (x: Stone) => r.some((k) => stoneOf(k) === x);
    if (has(st)) return true;
    const over = apply(s, 'cross'); return !!over && reach(over).some((k) => stoneOf(k) === st);
  }
  open(st: Stone): void { if (!reach(this.s).some((k) => stoneOf(k) === st)) { this.clicked = null; return; } this.clicked = st; this.asking = -1; this.show(); }
  /** She walked up to a stone and pressed the key: the first loose word gets the focus. */
  focus(): void { if (this.ctx.time - this.lastKey > 12) return; this.ctx.after(0.1, () => { document.querySelector<HTMLElement>('.strip [data-k^="slot"]')?.focus({ preventScroll: true }); }); }
  private watch(): void {
    const s = this.s, p = this.ctx.player.pos, r = reach(s); let best: Stone | null = null, d0 = 1e9;
    if (!this.done && !this.ctx.app.input.lockNames.includes('ride')) for (const st of ALL) {
      if (!r.some((k) => stoneOf(k) === st)) continue;
      let d = 1e9; for (const id of FACE[st]) { const q = this.spots.get(id)!.pos; d = Math.min(d, Math.hypot(q.x - p.x, q.z - p.z)); }
      if (st === this.near) d -= 0.35; if (st === this.clicked && this.ctx.app.using) d = -1;
      if (d < NEAR && d < d0) { d0 = d; best = st; }
    }
    if (this.clicked && !this.ctx.app.using && best !== this.clicked) this.clicked = null;
    if (this.ctx.app.input.lockNames.includes('ride')) best = this.near && r.some((k) => stoneOf(k) === this.near) ? this.near : null;
    if (best !== this.near) { this.near = best; this.asking = -1; if (best) { const s2 = this.s; game.lex.see(line(s2, best).map((x) => x.text).join(' '), `${this.g.place}:stone.${best}`, { words: line(s2, best).map((x) => x.id).filter((x): x is string => !!x && hasEntry(x)) }); } this.show(); }
  }
  private tray(): (LeafView & { shape: 'thing' | 'how' | 'where' })[] {
    const s = this.s, out: (LeafView & { shape: 'thing' | 'how' | 'where' })[] = [], want = this.near && this.asking >= 0 ? line(s, this.near)[this.asking]?.shape : null;
    for (const [bag, shape] of [[s.how, 'how'], [s.where, 'where'], [s.thing, 'thing']] as const) { const n: Record<string, number> = {}; for (const w of bag) { const k = (n[w] = (n[w] ?? 0) + 1); if (k === 1 && this.coming.has(w)) continue; out.push({ id: idOf(w) + (k > 1 ? `#${k}` : ''), kind: 'tile', glyph: FULL[w] ?? w, script: 'kanji', shape, here: shape === want }); } }
    return out;
  }
  private show(): void {
    const st = this.near ?? this.clicked; if (!st || this.done) { this.stripKey = ''; game.ui.strip(null); return; }
    const parts: StripPart[] = line(this.s, st).map((p) => { const sign = p.text ? game.lookup(p.text) : null; return { text: p.text, kind: p.kind === 'cut' ? 'cut' : p.kind === 'roll' ? 'plate' : 'slot', ...(p.shape ? { shape: p.shape } : {}), ...(sign ? { sign } : {}) }; });
    const strip: Strip = { id: st, parts, tray: this.tray(), slot: (n) => this.slot(st, n), tile: (id, n) => this.tile(st, id, n) };
    this.stripKey = st; game.ui.strip(strip);
  }
  private slot(st: Stone, n: number): void {
    const x = slotOf(st, n, this.s); if (!x) return; if (x === 'roll') { this.do('roll'); return; }
    if (this.s[x]) { this.do(`${x}-`); return; }
    const fit = [...new Set(this.s[trayOf(x)])].filter((w) => !this.coming.has(w));
    if (!fit.length) { audio.sfx('leaf'); return; }
    if (fit.length === 1) { this.do(`${x}+${fit[0]}`); return; }
    this.asking = this.asking === n ? -1 : n; audio.sfx('hover'); this.show();
  }
  private tile(st: Stone, id: string, n?: number): void {
    const w = wordOf(id), s = this.s, bag = 'how where thing'.split(' ').find((b) => s[b as 'how'].includes(w)), parts = line(s, st);
    const fits = (i: number) => { const x = slotOf(st, i, s); return !!x && x !== 'roll' && trayOf(x) === bag; };
    let at = n ?? this.asking; if (at === undefined || at < 0 || !fits(at)) { const l = parts.map((_, i) => i).filter(fits); at = l.find((i) => !parts[i].text) ?? l[0] ?? -1; }
    if (at < 0) { audio.sfx('leaf'); return; } const x = slotOf(st, at, s) as Slot; if (s[x] === w) { audio.sfx('leaf'); return; }
    this.do(`${x}+${w}`);
  }

  // ───────────────────────────────────────── a change

  /** Does it, if it can be done. Every way of playing ends here: clicks, keys, the fox, the bot. */
  do(op: string): boolean {
    const was = this.s, now = apply(was, op); if (!now) { audio.sfx('leaf'); return false; }
    this.s = now; this.asking = -1; this.saveNow(); this.g.progress(); const slot = op[0] as Slot, isWord = op.length > 1 && (op[1] === '-' || op[1] === '+');
    // the word itself
    if (isWord) { audio.sfx(op[1] === '-' ? 'pop' : 'stamp', { pitch: op[1] === '-' ? -4 : 0 }); if (op[1] === '-') audio.sfx('tok', { gain: 0.8 }); void this.move(slot, !!was[slot], !!now[slot]); }
    else if (op === 'roll') { audio.sfx('scrape'); audio.sfx('stamp', { delay: 0.62 }); void this.stones.roll(() => this.stones.show(this.s, this.day)).then(() => this.stones.show(this.s, this.day)); }
    else if (op === 'bell') for (const x of ['A', 'B', 'C', 'W', 'M', 'N', 'L', 'T'] as const) if (was[x] !== now[x]) void this.move(x, !!was[x], !!now[x]);
    if (now.k === 1 && was.k === 0) this.coming.add('高'); if (now.k === 2 && was.k === 1) this.coming.add('中'); if (now.fir !== was.fir) this.coming.add('木');
    this.show();
    // the world
    const job = ++this.wj, wait = this.pause(op, was, now);
    this.ctx.after(op === 'cross' ? 0 : 0.35, () => { if (job === this.wj) void this.react(op, was, job); });
    void wait;
    return true;
  }
  private pause(_op: string, _was: State, _now: State): number { return 0; }
  private async move(slot: Slot, had: boolean, has: boolean): Promise<void> {
    const job = (this.tj[slot] = (this.tj[slot] ?? 0) + 1);
    if (had) { await this.stones.pop(slot, false); if (job !== this.tj[slot]) return; }
    this.stones.show(this.s, this.day);
    if (has) { await this.stones.pop(slot, true); if (job !== this.tj[slot]) return; }
    for (const x of this.stones.tilesOf(slot)) this.stones.setTile(x, 0, 0, 0, this.s[slot] ? 0 : 1); this.stones.moved();
  }

  /** A word comes to her through the air, and only then lies in her tray. */
  async hand(word: '高' | '中' | '木', from: () => Vector3, size: number): Promise<void> {
    const m = word === '高' ? this.t.tile高 : word === '中' ? this.t.tile中 : this.t.tile木, a = from().clone(), p = this.ctx.player.pos; m.visible = true; audio.sfx('flutter');
    await this.ctx.tween(0.75, (k) => { v.set(p.x, p.y + 0.7, p.z).lerp(a, 1 - k); v.y += Math.sin(k * Math.PI) * 0.7; m.position.copy(v); m.scale.setScalar(Math.max(0.001, size * (1 - k) + 0.16 * k)); m.rotation.y = k * 6.28; }, ease.inOut);
    m.visible = false; this.arrive(word);
  }
  private arrive(word: string): void { if (!this.coming.delete(word)) return; audio.cue('found'); this.show(); this.g.progress(); }

  // ───────────────────────────────────────── what a change does

  private readonly named = (w: string): boolean => this.ctx.named(w);
  private name(w: string, at: Vector3 | V3, o: { seconds?: number; reach?: number } = {}): void { if (!this.named(w)) { const p = 'x' in at ? ([at.x, at.y, at.z] as const) : at; void this.ctx.name(w, p, o); audio.sfx('flood', { gain: 0.7 }); audio.cue('word'); } }
  spot(id: string): Vector3 { return this.spots.get(id)!.pos; }

  private async react(op: string, was: State, job: number): Promise<void> {
    const s = this.s, slot = op[0] as Slot, ctx = this.ctx, isWord = op.length > 1 && (op[1] === '-' || op[1] === '+'), alive = () => job === this.wj;
    const bigger = sizeOf(s) !== sizeOf(was), rides = s.M !== was.M, w = this.world;
    if (bigger) { this.resize(was); return; }
    if (rides) { await this.ride(was, job); return; }
    w.apply(s, true); this.ways.set(s); this.light(); this.tagging();
    if (isWord) switch (slot) {
      case 'A': this.name('石', this.spot('A'), { reach: 60 }); this.stone(was); break;
      case 'C': this.name('川', this.spot(s.at === 'west' ? 'C1' : 'C2'), { reach: 90 }); audio.sfx(s.C === '大' ? 'splash' : s.C === '小' ? 'sink' : s.C === '低' ? 'crack' : 'pool'); if (s.C === '低') audio.sfx('gong', { pitch: -7, gain: 0.35, delay: 0.7 }); if (s.C === '高') { audio.sfx('ding', { delay: 0.3 }); void this.ducks(); } this.rivers(); break;
      case 'W': this.name('水', [wx(TARN.at[0], 1), 0, TARN.at[1]]); this.tarn(was, true); if (s.W === '高') void this.g.tell('s42.lake'); break;
      case 'N': case 'L': this.name('月', w.moonPos, { reach: 60 }); if (s.N === '木') this.name('木', [FIR[0], 3, FIR[2]]); this.moonSound(was); break;
      case 'T': void this.sun(was, true); break;
      default: break;
    }
    if (op === 'roll') void this.sun(was, true);
    if (op === 'bell') { void this.gust.blow([ctx.player.pos.x + 4, 1.5, 0], 16, 5); audio.sfx('rin'); audio.sfx('whoosh', { gain: 0.6 }); this.tarn(was, true); this.moonSound(was); void this.sun(was, true); this.stone(was); }
    if (op === 'shake') void this.shakeFir();
    if (alive()) this.finish();
  }

  /** The world grows, or shrinks: the wow of this place. She keeps her size, everything else goes. */
  private resize(was: State): void {
    const s = this.s, ctx = this.ctx, w = this.world, from = sizeOf(was), to = sizeOf(s), change = (from === 'tiny') !== (to === 'tiny') || (from === 'giant') !== (to === 'giant'), first = !save().night;
    if (!change) { w.apply(s, true); this.pressed(); this.tagging(); if (to === 'low') audio.sfx('boing', { pitch: -5 }); this.her.play(to === 'low' ? 'stumble' : 'surprise').catch(() => { /* cut short */ }); this.name('人', this.ctx.player.pos); return; }
    const l = this.local(); this.hold = [l[0], l[1]]; this.lock(true); ctx.player.stop();
    w.apply(s, true); const sec = to === 'tiny' ? 3.6 : 5; this.tagging(); this.pressed();
    if (first) { // the night, with everything in it, runs out from her feet
      save().night = true; store.touch(); void ctx.reveal.flood(0, [ctx.player.pos.x, 0, ctx.player.pos.z], { seconds: 5.6, reach: 95 }); this.name('人', ctx.player.pos, { seconds: 5, reach: 60 }); if (!this.named('木')) void ctx.name('木', [FIR[0], 3, FIR[2]], { seconds: 6, reach: 60 });
    }
    if (from === 'tiny') audio.cue('shrink'); else if (to === 'tiny') { audio.sfx('whoosh', { pitch: -6 }); audio.sfx('gong', { pitch: -9, gain: 0.5, delay: 0.4 }); } else audio.sfx('whoosh', { pitch: to === 'giant' ? 7 : -3 });
    const shot = this.shot(), e = (u: number): number => ease.soft(u); void ctx.cam.play(shot, sec, e); void ctx.mood.to(this.moodNow(), sec);
    this.kidFor(was); this.foxFor(sec);
    const job = ++this.job;
    ctx.after(sec + 0.05, () => { if (job !== this.job || w.size.moving) return; this.hold = null; this.lock(false); this.ways.set(this.s); this.place(); this.finish(); });
    this.rivers();
  }
  private lock(on: boolean): void { if (on) { this.unlock ??= this.ctx.app.input.lock('ride'); this.ctx.player.nav = null; const f = this.g.fox.body; f.nav = null; } else { this.unlock?.(); this.unlock = null; this.ctx.player.nav = this.ctx.nav; this.g.fox.body.nav = this.ctx.nav; } }
  /** Feet on the floor that exists now. */
  private place(): void { const p = this.ctx.player; if (this.ctx.nav.snap(p.pos)) p.place([p.pos.x, p.pos.y, p.pos.z], p.yaw); const f = this.g.fox; if (f.here && !small(this.s)) { this.ctx.nav.snap(f.body.pos, p.pos); f.body.place(f.body.pos); } }

  /** Up, or down: whoever changes the mountain stands on it. */
  private async ride(was: State, job: number): Promise<void> {
    const s = this.s, ctx = this.ctx, w = this.world, up = s.M === '高', down = was.M === '高' && !up, alive = () => job === this.wj, l = this.local(), carried = up || down || Math.hypot((l[0] - HILL[0]) / 6.4, (l[1] - HILL[1]) / 4.8) < 1;
    this.name('山', [HILL[0], 1, HILL[1]], { reach: 70 }); if (up || was.M === '低') { const news = up ? '高い' : '低い'; this.g.confirm(news, 'mountain', { at: [this.spot('M').x, this.spot('M').y + 1.6, this.spot('M').z] }); }
    if (carried) { this.hold = [l[0], l[1]]; this.lock(true); ctx.player.stop(); const f = this.g.fox; if (f.here) { f.body.stop(); } }
    if (up && !save().seen.tagM) { // for one second the mountain is only expensive
      save().seen.tagM = 1; const t = this.t.tag; t.visible = true; audio.sfx('boing', { pitch: 3 }); audio.sfx('ding', { delay: 0.1 });
      await ctx.tween(0.35, (k) => { t.position.set(w.lamp.ox + HILL[0] + 0.9, w.groundOnHill(HILL[0] + 0.9, HILL[1] + 0.8) + 1.35 * k, HILL[1] + 1.2); t.scale.setScalar(Math.max(0.01, 1.15 * k)); t.rotation.set(0, 0, 0.2 * (1 - k)); }, ease.back);
      this.her.lookAt([HILL[0] + 0.9, 1.6, HILL[1]]); await ctx.wait(0.85); if (!alive()) { t.visible = false; return; }
      audio.cue('climb'); ctx.cam.shake(0.25, 1.2); void ctx.tween(0.8, (k) => { t.position.x += 0.05 + k * 0.28; t.position.y += 0.09 + k * 0.2; t.rotation.z -= 0.12; }, ease.linear).then(() => { t.visible = false; this.tagging(); });
      await ctx.wait(0.45); if (!alive()) return;
    } else if (up) audio.cue('climb'); else if (down) { audio.sfx('whoosh', { pitch: -5 }); audio.sfx('thud', { delay: 2.2, pitch: -8 }); } else audio.sfx(s.M === '小' ? 'pof' : 'grow', { pitch: s.M === '大' ? -5 : 0 });
    if (up || down) ctx.cam.shake(0.18, 2.2);
    w.apply(s, true); this.light(); this.tagging(); this.ways.set(s); const lantern = up && s.N === '山' && s.L === '中' && !save().seen.lantern;
    void ctx.mood.to(this.moodNow(), 2.4); this.snore();
    if (lantern) { // the whole mountain stands in the night, light in every cave, a red dot on top
      save().seen.lantern = 1; void ctx.cam.play('far', 3.0, ease.inOut); await ctx.wait(5.6); if (!alive()) return; void ctx.cam.play(this.shot(), 2.2);
    } else void ctx.cam.play(this.shot(), up || down ? 2.4 : 1.4);
    const j2 = ++this.job; await ctx.until(() => !w.hk.moving && !w.hy.moving && !w.lift.moving); if (j2 !== this.job || !alive()) return;
    this.hold = null; this.lock(false); this.place(); if (up) this.her.play('look').catch(() => { /* cut short */ }); this.boat(); this.finish();
  }

  // ───────────────────────────────────────── morning, volcano, one red disc

  /** What the sun's stone makes of the sky. */
  private sky(): 'night' | 'dawn' | 'fire' | 'disc' { const s = this.s; return sunUp(s) ? 'dawn' : s.T !== '中' ? 'night' : s.order ? 'disc' : 'fire'; }
  private skyNow = 'night';
  private async sun(_was: State, live: boolean): Promise<void> {
    const to = this.sky(), was = this.skyNow; if (to === was) return; this.skyNow = to; const ctx = this.ctx, w = this.world, first = !save().seen.dawn, d = live ? 1 : 0;
    w.fire(to === 'fire', to === 'disc', d); this.day = to === 'dawn';
    if (to === 'dawn') {
      const job = ++this.job; if (live) { this.lock(true); audio.hush(0, 0.4); audio.cue('sunrise'); void ctx.cam.play(this.s.at === 'top' ? 'dawn' : 'main', 4.5, ease.inOut); await ctx.wait(0.8); if (this.skyNow !== 'dawn') { this.lock(false); return; } }
      save().seen.dawn = 1; w.day.to(3, live ? 6.4 : 0, ease.linear); void ctx.mood.to(this.moodNow(), live ? 5.2 : 0); w.wake(live);
      if (!live) return;
      await ctx.wait(1.6); this.stones.hours(true); this.her.scarf.mood = 'dance'; await ctx.wait(first ? 4.4 : 2.2); this.her.scarf.mood = 'free'; audio.hush(1, 2); if (job === this.job) { this.lock(false); this.place(); }
      if (this.skyNow === 'dawn') { void ctx.cam.play(this.shot(), 3); this.boat(); this.finish(); }
    } else {
      w.day.to(0, live ? 2.2 : 0, ease.soft); void ctx.mood.to(this.moodNow(), live ? 2 : 0); this.stones.hours(false); w.sleep();
      if (live && to === 'fire') { audio.sfx('fire'); audio.sfx('pof', { pitch: -7, delay: 0.5 }); void this.hotFeet(); } if (live && to === 'disc') audio.sfx('gong', { pitch: -4 });
      if (live && was === 'dawn') audio.sfx('snuff');
    }
  }
  private async hotFeet(): Promise<void> { for (let i = 0; i < 7 && this.skyNow === 'fire'; i++) { this.her.hop(0.16); this.g.fox.body.hop(0.2); await this.ctx.wait(0.42 + (i % 3) * 0.1); } }

  /** The last picture: both sentences are true, letter for letter the line she will read later in another hand. */
  private async finish(): Promise<void> {
    if (!goal(this.s) || this.done || this.world.busy || this.skyNow !== 'dawn') return;
    const ctx = this.ctx; save().done = true; store.touch(); this.near = this.clicked = null; this.show(); this.g.mark('open'); this.boat();
    audio.cue('solved'); await ctx.wait(0.8); const at: V3 = [this.spot('M').x, this.spot('M').y + 1.5, this.spot('M').z], say = this.g.speaker({ id: 'stones', name: 'the stones', folk: 'summit', at });
    await say.say({ text: sentence(this.s, 'M'), hold: 2.2 }); await say.say({ text: sentence(this.s, 'C'), hold: 2.6 });
    this.openPath?.(true); this.g.goal(null);
  }
  openPath: ((live: boolean) => void) | null = null;

  // ───────────────────────────────────────── light, camera, sizes

  shot(): string { const s = this.s; return s.at === 'top' ? 'top' : s.B === '小' ? 'tiny' : s.B === '大' ? 'giant' : 'main'; }
  moodNow() { const s = this.s, base = this.sky() === 'dawn' ? DAY : s.B === '小' ? TINY : NIGHT; return this.sky() === 'disc' ? { ...base, light: '#a8503c', shade: '#3a1420', skyLow: '#8a2a1c' } : this.sky() === 'fire' ? { ...base, light: '#7a5a78' } : base; }
  private light(): void { /* the lamp follows the state in World.apply */ }
  private readonly soft = U.uSoft.value;
  /** 人は 低い: half her height, hat on the ground. */
  private low = 0;
  private pressed(): void { this.lowTo = this.s.B === '低' ? 1 : 0; }
  private lowTo = 0;

  // ───────────────────────────────────────── the small stone

  /** After her own size has changed: where he is now. Nobody sees him go. */
  private kidFor(was: State): void {
    const k = this.kid, s = this.s, job = ++k.job, ctx = this.ctx; if (s.A === '大' || s.A === '低') return;
    if (was.B === '小' && s.k === 0 && s.A !== '大') void (async () => {
      const side = s.at === 'west' ? -10.35 : -8.05; await ctx.wait(1.4); if (job !== k.job) return; k.put(side, 2.98, 0.5); k.body.pose('arms'); k.lookAt(this.her);
      await ctx.wait(5.2); if (job !== k.job) return; k.body.pose('sad'); await ctx.wait(3.2); if (job !== k.job || this.s.A === '大' || small(this.s)) return;
      await this.sneak(-10.38, 2.62, 0.2, job); if (job !== k.job) return; k.body.pose('stand'); k.lookAt([-10.72, 2.3]); await ctx.wait(1.5); if (job !== k.job) return; k.lookAt(this.her); await ctx.wait(1.2); if (job !== k.job) return; k.body.pose('arms');
    })();
    else if (s.B === '小') { k.lookAt(this.her); k.body.pose('stand'); }
  }
  /** Behind a gust of snow he is suddenly somewhere else. */
  async sneak(x: number, z: number, yaw: number, job: number): Promise<void> { const k = this.kid, S = this.world.s, p = k.body.pos; await this.gust.blow([p.x + (x - k.x) * S * 0.5, p.y, p.z + 0.6 * S], Math.max(2.4, Math.abs(x - k.x) + 1.6) * S * 0.9, 0.9 * S, () => { if (job === k.job) k.put(x, z, yaw); }); }

  private stone(was: State): void {
    const k = this.kid, s = this.s; if (s.A === was.A) return; const job = ++k.job; k.settle(); k.flatten(s.A === '低');
    if (s.A === '大') { if (small(s)) { k.put(-15.2, -4.4, 0.6); k.body.pose('stand'); audio.sfx('giantstep'); return; } void this.minute(was.k === 0, job); return; }
    if (was.A === '大') { void this.smallAgain(was, job); return; }
    if (s.A === '低') { audio.sfx('boing', { pitch: -7 }); k.body.pose('stand'); } else if (s.A === '高') { audio.sfx('ding'); k.body.pose('proud'); } else { k.body.pose('stand'); if (was.A === '小' && s.k === 0) { k.lookAt([k.x + 3, k.z - 2]); this.ctx.after(1.6, () => { if (job === k.job) { k.lookAt(this.her); k.body.pose(small(this.s) ? 'arms' : 'stand'); } }); } }
  }
  /** He is as tall as the trees, for as long as she lets him. */
  private async minute(first: boolean, job: number): Promise<void> {
    const k = this.kid, ctx = this.ctx, ok = () => job === k.job, t = this.t.tile高; k.put(-10.5, 2.0, 0.5); k.body.pose('arms'); audio.sfx('grow', { pitch: -9 }); audio.sfx('gong', { pitch: -10, gain: 0.4 });
    void ctx.tween(2.6, (q) => { if (ok()) { k.x = -10.5 - 2.3 * q; k.z = 2.0 - 1.9 * q; } }, ease.soft); await ctx.wait(2.8); if (!ok()) return;
    void this.g.tell('s42.giant'); k.body.pose('stand'); k.body.once('look'); await ctx.wait(2.6); if (!ok()) return;
    if (first && this.coming.has('高')) {
      k.lookAt([NEEDLE[0], NEEDLE[1], NEEDLE[2]]); k.face(NEEDLE[0], NEEDLE[2]); await ctx.wait(0.7); if (!ok()) return;
      if (!(await k.hop(-11.0, -3.4, 1.4, 0.62, job))) return; if (!(await k.hop(-9.4, -7.0, 1.4, 0.6, job))) return;
      k.face(NEEDLE[0] + 0.3, NEEDLE[2] + 0.4); k.body.pose('pick'); await ctx.wait(1.3); if (!ok()) return;
      audio.sfx('pop'); const c = 0.42; k.body.pose('down'); k.face(-7.6, 3.5); let q = 0; const off = ctx.onUpdate((dt) => { q = Math.min(1, q + dt * 2); k.hand(v); t.visible = true; t.position.lerp(v, q); t.scale.setScalar(c + 0.3 * q); });
      await ctx.wait(1.4); off(); if (!ok()) return; await this.hand('高', () => t.position, 0.7); if (!ok()) return;
      k.body.pose('stand'); await ctx.wait(0.5); if (!ok()) return;
      // he steps back into the fir, and apologises to it. Twice.
      if (!(await k.hop(-7.2, -3.3, 1.0, 0.5, job))) return; void this.rustle(); k.face(FIR[0], FIR[2]); await ctx.wait(0.8); if (!ok()) return; for (let i = 0; i < 2; i++) { k.body.once('bow'); await ctx.wait(2.1); if (!ok()) return; }
      if (!(await k.hop(-10.6, -2.2, 1.2, 0.6, job))) return; if (!(await k.hop(-12.8, 0.1, 1.2, 0.6, job))) return;
    }
    k.face(3, 9); k.body.pose('sit'); k.lookAt(null); await ctx.wait(3); if (!ok()) return; const say = this.g.speaker({ id: 'small', name: 'the small stone', folk: 'stone', at: [-9, 0, 4], stamps: [[-8.4, 0.01, 4.3], [-7.9, 0.01, 4.45], [-7.4, 0.01, 4.3]], stampSize: 0.4, keeps: ['小', '大'] });
    for (;;) { if (!ok()) return; k.body.pose('sad'); await say.say('小'); if (!ok()) return; await ctx.wait(1.0); if (!ok()) return; await say.say('小'); await ctx.wait(12); }
  }
  /** One word less, and he is forty centimetres again. In his fist was 中. */
  private async smallAgain(was: State, job: number): Promise<void> {
    const k = this.kid, ctx = this.ctx, ok = () => job === k.job, x0 = k.x, z0 = k.z; if (this.coming.has('高')) { this.t.tile高.visible = false; this.arrive('高'); }
    audio.sfx('pof', { pitch: 2 }); audio.sfx('sink'); k.body.pose('stand'); const l = this.local(), tx = this.s.at === 'west' ? Math.min(-9.95, Math.max(-11.6, l[0] + 0.55)) : -8.1, tz = Math.min(3.7, Math.max(2.75, l[1] + 0.35));
    void ctx.tween(2.2, (q) => { if (ok()) { k.x = x0 + (tx - x0) * q; k.z = z0 + (tz - z0) * q; k.group = k.x < riverX(k.z) ? GROUP.west : GROUP.east; } }, ease.inOut); await ctx.wait(2.5); if (!ok()) { if (this.coming.has('中')) this.arrive('中'); return; }
    k.lookAt(this.her); { const h = this.local(); k.face(h[0], h[1]); }
    if (was.k === 1 && this.coming.has('中')) { k.body.pose('fist'); await ctx.wait(1.5); if (!ok()) { this.arrive('中'); return; } k.body.once('open'); audio.sfx('pop', { pitch: 5 }); void this.hand('中', () => k.hand(v2), 0.12); await ctx.wait(1.4); if (!ok()) return; }
    k.body.pose(this.s.A === '高' ? 'proud' : 'stand');
  }

  // ───────────────────────────────────────── small consequences

  /** The one price tag of the place hangs where 高い stands and nothing is high. */
  private tagOn: 'A' | 'B' | 'C' | 'W' | '' = '';
  private tagging(): void { const s = this.s; this.tagOn = s.A === '高' ? 'A' : s.B === '高' ? 'B' : s.C === '高' ? 'C' : s.W === '高' ? 'W' : ''; this.t.tag.visible = this.tagOn !== ''; this.t.rope.visible = this.tagOn === 'C'; this.tagT = 0; if (this.tagOn === 'B') this.her.settle('shy'); else if (this.her.base === 'shy') this.her.settle('stand'); }
  private tagT = 0;
  private hang(dt: number): void {
    if (!this.tagOn) return; const t = this.t.tag, w = this.world, S = w.s; this.tagT += dt; const drop = Math.min(1, this.tagT * 2.4), sw = Math.sin(this.tagT * 2.1) * 0.10 + Math.sin(this.tagT * 9) * 0.5 * Math.exp(-this.tagT * 3); let size = 0.5;
    if (this.tagOn === 'A') { const k = this.kid; w.at(k.x + 0.10, k.y + k.tall * 1.02, k.z + 0.10, k.group, t.position); size = 0.30 * S; } else if (this.tagOn === 'B') { const p = this.ctx.player.pos, y = this.ctx.player.yaw; t.position.set(p.x + Math.sin(y) * 0.24 + Math.cos(y) * 0.10, p.y + 0.72 * (1 - 0.45 * this.low), p.z + Math.cos(y) * 0.24 - Math.sin(y) * 0.10); size = 0.36; } else if (this.tagOn === 'C') { w.at(riverX(2.95), 0.50, 3.0, GROUP.east, t.position); size = 0.34 * S; } else { w.at(TARN.at[0] - 0.6, 2.0 + 0.05 * Math.sin(this.tagT * 1.3), TARN.at[1] + 0.4, GROUP.east, t.position); size = 1.35 * S; }
    t.scale.setScalar(size * (drop < 1 ? ease.back(drop) : 1)); t.rotation.set(0, this.tagOn === 'B' ? this.ctx.player.yaw : 0, sw);
  }
  private async ducks(): Promise<void> { const d = this.t.ducks, w = this.world, ctx = this.ctx, z = 4.9; d.visible = true; audio.sfx('quack', { delay: 1.6 }); audio.sfx('quack', { delay: 2.0, pitch: 3 }); audio.sfx('quack', { delay: 2.3, pitch: -2 }); const put = (x: number, flip: number) => { w.at(riverX(z) + x, 0.0, z, GROUP.east, d.position); d.scale.setScalar(0.62 * w.s); d.rotation.y = flip; };
    await ctx.tween(1.5, (k) => put(3.4 - 2.6 * k, Math.PI), ease.out); await ctx.wait(0.9); await ctx.tween(0.4, (k) => put(0.8, Math.PI * (1 - k)), ease.inOut); await ctx.tween(2.4, (k) => put(0.8 + 5 * k, 0), ease.in); d.visible = false; }
  /** The tarn and the fish that lives in it. */
  private tarn(was: State, live: boolean): void { this.world.tarn(this.s.W, live); if (live && this.s.W !== was.W) audio.sfx(this.s.W === '大' ? 'rise' : this.s.W === '小' ? 'plip' : this.s.W === '低' ? 'sink' : this.s.W === '高' ? 'ding' : 'pool'); }
  private moonSound(was: State): void { const s = this.s; if (s.N === was.N && s.L === was.L) return; if (!moonSet(s)) { audio.sfx('hush'); return; } audio.sfx('chime', { pitch: s.L === '上' ? 5 : s.L === '下' ? -5 : 0 }); if (s.N === '木' && s.L === '上') { audio.sfx('bell', { gain: 0.35, delay: 1.7, pitch: 12 }); audio.sfx('bell', { gain: 0.3, delay: 1.95, pitch: 12 }); audio.sfx('bell', { gain: 0.25, delay: 2.2, pitch: 12 }); } if (s.N === '木' && s.L === '下') audio.sfx('wings', { delay: 1.8, gain: 0.5 }); }
  private rivers(): void { const s = this.s, near = s.at !== 'top'; audio.loop('river', !near ? 0 : s.C === '大' ? 0.7 : s.C === '小' ? 0.06 : s.C === '低' ? 0.16 : 0.24); audio.loop('wind', s.at === 'top' ? 0.55 : 0.22); }
  private snoring = false;
  private snore(): void { const fat = this.s.M === '大'; if (fat && !this.snoring) { this.snoring = true; void (async () => { while (this.s.M === '大' && !this.ctx.gone) { audio.sfx('snore', { pitch: -7 }); await this.ctx.wait(4.2); } this.snoring = false; })(); } }
  private async rustle(): Promise<void> { audio.sfx('leaves'); audio.sfx('snowfall'); await this.gust.blow([this.lamp.ox + FIR[0] + 0.5, 2.6, FIR[2] + 0.8], 3.2, 3.2, undefined, 1.3); }
  private async shakeFir(): Promise<void> { const m = this.t.tile木; void this.rustle(); this.name('木', [FIR[0], 3, FIR[2]]); m.visible = true; await this.ctx.tween(0.7, (k) => { m.position.set(this.lamp.ox + FIR[0] + 0.9 + 0.3 * k, 3.4 - 3.1 * k * k, FIR[2] + 1.5); m.scale.setScalar(0.34); m.rotation.y = k * 5; }, ease.linear); audio.sfx('tok'); await this.ctx.wait(0.35); await this.hand('木', () => m.position, 0.34); }
  /** Far below on dry sand: a boat with a haystack in it, waiting for a river. */
  private boat(): void { const s = this.s, b = this.t.boat; b.visible = sunUp(s) && s.at === 'top'; this.afloat = s.C === '大'; }
  private afloat = false;

  // ───────────────────────────────────────── the fox

  private foxFor(sec: number): void {
    const f = this.g.fox, s = this.s, b = f.body, ctx = this.ctx, l = this.hold ?? this.local();
    if (small(s)) { f.show(); f.mode = 'stay'; f.settle('lie'); b.stop(); this.foxAt = s.at === 'west' ? [FOX[0], FOX[1]] : [-6.95, 2.95]; b.yaw = s.at === 'west' ? 1.2 : -1.3; b.lookAt(this.her); }
    else { const to: [number, number] = [l[0] + (s.at === 'west' ? -0.7 : 0.75), l[1] + 0.35], a = this.foxAt ?? [b.pos.x, b.pos.z]; f.show(); f.mode = 'stay'; f.settle('stand'); this.foxAt = [a[0], a[1]]; const far = Math.hypot(to[0] - a[0], to[1] - a[1]) > 0.3; if (far) void ctx.tween(sec * 0.42, (k) => { this.foxAt = [a[0] + (to[0] - a[0]) * k, a[1] + (to[1] - a[1]) * k]; b.air = Math.sin(k * Math.PI) * 0.8 * this.world.s; }, ease.inOut).then(() => { b.air = 0; f.settle('sit'); b.lookAt(this.her); }); ctx.after(sec + 0.2, () => { if (!small(this.s)) { this.foxAt = null; f.follow(); } }); }
  }
  /** While set, the fox is part of the world: it lies or leaps at this local place, in the size the world has. */
  private foxAt: [number, number] | null = null;

  // ───────────────────────────────────────── start, frames

  /** After loading: everything as it was, no show. */
  restore(): void {
    const s = this.s, w = this.world, ctx = this.ctx; if (save().night || ctx.app.params.state === 'colour') ctx.reveal.set(0, 1); this.skyNow = 'night'; w.apply(s, false); this.stones.show(s, false); this.stones.sync(s); this.ways.set(s); void this.sun(s, false); this.day = this.sky() === 'dawn'; this.stones.hours(this.day); w.tarn(s.W, false); this.tagging(); this.pressed(); this.low = this.lowTo; ctx.mood.set(this.moodNow());
    const k = this.kid; k.flatten(s.A === '低'); k.body.flat = s.A === '低' ? 1 : 0;
    if (s.A === '大') { if (small(s)) k.put(-15.2, -4.4, 0.6); else { k.put(-12.8, 0.1, 0.7); k.body.pose('sit'); } } else if (small(s) || s.k > 0) { if (s.k > 0) k.put(-10.38, 2.75, 0.4); k.body.pose(s.k ? 'stand' : 'arms'); } else { k.put(-10.38, 2.62, 0.2); k.body.pose('arms'); }
    if (small(s)) this.foxFor(0); else { this.foxAt = null; this.g.fox.follow(); }
    ctx.cam.cut(this.shot()); this.snore(); this.rivers(); this.boat(); if (this.done) this.openPath?.(false);
  }
  update(dt: number): void {
    const w = this.world, S = w.s, p = this.ctx.player, st = this.stones; w.update(dt);
    // she stays where she stands; the world does the rest
    if (this.hold) {
      const top = this.s.at === 'top' || w.hk.v > 0.02; if (top) { const h = this.hold, k = 1 - Math.exp(-dt * 5); h[0] += (Math.min(LEDGE.x1 - 0.8, Math.max(LEDGE.x0 + 1.9, h[0])) - h[0]) * k * (h[0] < LEDGE.x0 + 1.9 || h[0] > LEDGE.x1 - 0.8 ? 1 : 0); h[1] += (Math.min(LEDGE.z1 - 0.45, Math.max(-1.5, h[1])) - h[1]) * k; }
      this.stand(this.hold[0], this.hold[1], S > 0.8 && S < 1.3 ? Math.max(0, w.groundOnHill(this.hold[0], this.hold[1])) : 0);
      const f = this.g.fox; if (f.here && !this.foxAt && (w.hk.moving || w.hy.moving || top)) { const fx = this.hold[0] - 0.95, fz = this.hold[1] + 0.25, b = f.body; w.at(fx, Math.max(0, w.groundOnHill(fx, fz)), fz, GROUP.east, b.pos); b.lookAt(this.her); }
    } else if (this.s.at !== 'top') { const l = this.local(), side = l[0] < riverX(l[1]) ? 'west' : 'east'; if (side !== this.s.at && !this.ctx.app.input.lockNames.includes('hop')) { const n = apply(this.s, 'cross'); if (n) { this.s = n; w.anchorWest = n.at === 'west'; this.saveNow(); this.ways.set(n); this.show(); } } }
    if (w.lift.moving && !this.hold && this.s.at === 'east' && !small(this.s)) { const l = this.local(), y = w.groundOnHill(l[0], l[1]); void y; }
    if (this.foxAt) { const b = this.g.fox.body; w.at(this.foxAt[0], 0, this.foxAt[1], this.foxAt[0] < riverX(this.foxAt[1]) ? GROUP.west : GROUP.east, b.pos); }
    this.g.fox.body.scale = Math.max(0.12, S);
    this.kid.live(dt); this.kid.update(dt);
    st.ride(); if (w.busy || w.lift.moving) st.moved();
    // clickable things follow the world
    for (const [id, q] of this.spots) { if (id in STONES) { const a = STONES[id as StoneId], grp = id === 'A' || id === 'C1' ? GROUP.west : id === 'M' ? GROUP.M : id === 'T' ? GROUP.T : GROUP.east; w.at(a.at[0], a.h * 0.5, a.at[1] + 0.1, grp, q.pos); q.def.r = Math.max(0.34, a.h * 0.52 * S); const off = (0.62 * Math.max(1, 0) + a.w * 0.9 * S); w.at(a.at[0], 0, a.at[1], grp, v); q.stand[0] = v.x + (id === 'M' ? -0.75 : 0.1); q.stand[1] = v.z + Math.max(0.85, off); if (id === 'T') { q.stand[0] = v.x + 0.6; q.stand[1] = v.z + 2.1; } } }
    // 人は 低い
    if (this.low !== this.lowTo) { this.low += (this.lowTo - this.low) * (1 - Math.exp(-dt * 9)); if (Math.abs(this.low - this.lowTo) < 0.004) this.low = this.lowTo; if (this.low === 0) this.soft[3] = 0; }
    if (this.low > 0) { const u = this.soft; u[0] = p.pos.x; u[1] = p.pos.y; u[2] = p.pos.z; u[3] = 0.62; u[4] = 1.15; u[5] = 0.95; u[6] = -1; u[7] = 1; u[8] = 1 + 0.32 * this.low; u[9] = 1 - 0.50 * this.low; u[10] = 1 + 0.32 * this.low; u[11] = 0; for (let i = 12; i < 24; i++) u[i] = 0; u[20] = 1; }
    this.hang(dt); w.pets(dt, this.t, this.s, this.afloat);
    if (this.ctx.time > 0.2) this.watch();
  }
  report(): unknown { return { state: keyOf(this.s), near: this.near, says: Object.fromEntries(ALL.map((x) => [x, sentence(this.s, x)])), tray: this.tray().map((t) => t.glyph), done: this.done, next: advice(this.s), busy: this.world.busy || this.coming.size > 0, sky: this.skyNow }; }
  /** The fox's hint: which stone, which word. */
  next(): { op: string; stone: Stone | null } | null { const op = advice(this.s); if (!op) return null; return { op, stone: op.length > 1 && (op[1] === '-' || op[1] === '+') ? stoneOf(op[0] as Slot) : op === 'roll' ? 'T' : null }; }
  jump(ops: readonly string[]): void { let s = start(); for (const op of ops) { const n = apply(s, op); if (!n) throw new Error(`a4s2: cannot do ${op}`); s = n; } this.set(s); }
  /** Straight to a state: for tests and pictures. */
  set(s: State): void { this.s = s; this.saveNow(); this.coming.clear(); save().done = false; this.hold = null; this.lock(false); this.kid.job++; this.job++; this.wj++; this.near = this.clicked = null; this.restore(); this.world.update(0); this.settleHer(); this.show(); }
  /** Somewhere sensible for the state she is in. */
  settleHer(): void { const s = this.s, p = this.ctx.player, at: V2 = s.at === 'top' ? [6.9, -0.9] : s.at === 'west' ? [-11.1, 3.42] : small(s) || s.B === '大' ? [-7.6, 3.1] : [-7.4, 3.3], y = s.at === 'top' ? LEDGE.y : 0; this.world.at(at[0], y, at[1], s.at === 'west' ? GROUP.west : GROUP.east, v); this.ctx.nav.snap(v); p.place([v.x, v.y, v.z], 0.6); }
}
void MOUNT; void PIVOT; void wz; void BELL; void sunStone;
