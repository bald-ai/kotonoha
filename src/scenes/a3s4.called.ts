/**
 * III-4: names. "In the dark you have to say your name." When every light is out, the conductor counts heads: チカ！ … タロ？ ワン！ … and then a
 * very small voice that nobody has called. Whoever has said a name has it over him from then on, in light. Then all of them look at the one who has none.
 * The presents under the tree need these names; pointing at somebody shows his, and the red button lets everybody say it again.
 */
import { Vector3 } from 'three';
import { audio } from '../audio/index.ts';
import type { Light } from '../core/fx';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { ink } from '../ink/app';
import type { InkGlyphs } from '../ink';
import type { FolkId } from './a3s4.folk';
import type { Market } from './a3s4.market';

export type Named = 'chika' | 'moka' | 'taro' | 'noel' | 'tegami';
export const NAMED: Readonly<Record<Named, string>> = { chika: 'チカ', moka: 'モカ', taro: 'タロ', noel: 'ノエル', tegami: 'テガミ' };
const IDS = Object.keys(NAMED) as Named[];
/** Close together, at the foot of the dark tree. */
export const ROLL = { look: [0.72, 1.5, 0], frame: [9.0, 5.06], yaw: 0, pitch: 8, fov: 30, follow: 0, tall: { frame: [5.4, 8.1] } } as const;
const v = new Vector3();

interface Seat { who: Named; first: number; n: number; on: number }
export class Called {
  private gold!: InkGlyphs; private readonly seats: Seat[] = []; private readonly lamps = new Map<string, Light>();
  /** Has everybody said his name? Then it may be shown. */
  get heard(): boolean { return this.m.is('tree'); }
  constructor(readonly m: Market) {}
  build(): void {
    const { ctx } = this.m; this.gold = ink.signs(ctx, 14, { glow: true }); this.gold.mesh.visible = false;
    for (const who of IDS) { const first = this.gold.count; for (const c of NAMED[who]) this.gold.add(c, { position: [0, -9, 0], size: 0.24, style: 'paint', color: [1, 0.78, 0.36], opacity: 0, wet: 0 }); this.seats.push({ who, first, n: [...NAMED[who]].length, on: 0 }); }
    for (const [id, r, c] of [['chika', 1.15, '#ffc36a'], ['taro', 0.85, '#ffc36a'], ['noel', 0.62, '#ffbe6a'], ['her', 1.0, '#a9c4ff']] as const) { const l = ctx.light([0, 0.6, 0], { r, color: c, word: 63 }); l.power = 0; this.lamps.set(id, l); }
  }
  /** The name on somebody, for a card: nothing before it has been said. */
  sign(who: string): string | undefined { return this.heard ? NAMED[who as Named] : undefined; }
  private spot(who: Named, out: Vector3): number { // where it stands, and how large
    const { m } = this, f = m.g.fox; if (who === 'tegami') { const h = f.here ? f.at : m.her.pos; out.set(h.x, h.y + (f.here ? 0.82 : 1.45), h.z + 0.12); return 0.27; }
    const a = m.cast[who]; out.set(a.pos.x + (who === 'noel' && a.flame < 0.6 ? 0.22 : 0), a.pos.y + a.top + (who === 'taro' ? 0.18 : 0.34), a.pos.z + (who === 'moka' ? 0.9 : 0.12)); return who === 'noel' ? 0.30 : who === 'taro' ? 0.36 : 0.40;
  }
  private place(): void { for (const s of this.seats) { if (s.on <= 0) continue; const z = this.spot(s.who, v); for (let j = 0; j < s.n; j++) this.gold.place(s.first + j, [v.x + (j - (s.n - 1) / 2) * z * 1.04, v.y, v.z], [0, 0, 0, 1], z); } }
  private set(s: Seat, k: number): void { s.on = k; for (let j = 0; j < s.n; j++) this.gold.setOpacity(s.first + j, k); this.gold.mesh.visible = this.seats.some((x) => x.on > 0); }
  /** Follows whoever walks. */
  update(): void { if (this.gold.mesh.visible) this.place(); }

  /** One name comes or goes. */
  async show(who: Named, to: number, s = 0.4): Promise<void> { const x = this.seats.find((y) => y.who === who)!, a = x.on; if (to > 0) { x.on = Math.max(a, 1e-3); this.gold.mesh.visible = true; this.place(); } if (s <= 0) this.set(x, to); else await this.m.ctx.tween(s, (k) => this.set(x, a + (to - a) * k), ease.linear); }
  /** All of them, one after the other. */
  async all(to: number, s: number): Promise<void> { if (s > 0 && to > 0) audio.sfx('sparkle', { gain: 0.6 }); await Promise.all(this.seats.map((x, i) => (s > 0 ? this.m.ctx.wait(to > 0 ? i * s * 0.14 : 0) : Promise.resolve()).then(() => this.show(x.who, to, s * 0.45)))); }

  // ───────────────────────────────────────── the roll-call

  private lamp(id: string, at: Vector3, to: number, s: number): void { const l = this.lamps.get(id)!, a = l.power; l.move(at.x, at.y + 0.75, at.z + 0.35); void this.m.ctx.tween(s, (k) => { l.power = a + (to - a) * k; }); }
  /** Somebody answers: his flame jumps up, he stands in his own small light, and his name stays over him. */
  private answer(who: 'chika' | 'taro' | 'noel', bright = 1.25, later = 0.9): void {
    const { m } = this, a = m.cast[who], f = a.flame, low = bright * 0.55; this.lamp(who, a.pos, 1, 0.25); void m.ctx.tween(0.22, (k) => { a.flame = f + (bright - f) * k; }).then(() => m.ctx.wait(1.0)).then(() => m.ctx.tween(0.6, (k) => { a.flame = bright + (low - bright) * k; }));
    void m.ctx.wait(later).then(() => this.show(who, 1, 0.5)); m.g.saw(NAMED[who], 'roll'); m.g.confirm(NAMED[who], 'roll', { quiet: true });
  }
  /** Everything is dark. `rings`: the empty places for her own letters. */
  async roll(rings: (k: number) => void, crowd: readonly FolkId[]): Promise<void> {
    const { m } = this, { ctx } = m, { chika: c, taro, noel } = m.cast, say = (t: string, o: Parameters<Market['say']>[2]): void => { m.voice('chika').hush(); void m.say('chika', t, o); };
    for (const id of crowd) m.cast[id].lookAt(null); c.lookAt(null); c.nav = null; taro.nav = null; void taro.walkTo([2.45, 0, 1.75], { free: true, speed: 2, face: -0.2 }); void ctx.mood.to({ paper: '#7e8fbd' /* (deeper than the moonlight of the hub: the names are written in light) */ }, 1.0); await c.walkTo([0.66, 0, 1.45], { free: true, speed: 2.4, face: 0.05 });
    this.answer('chika', 1.25, 0.5); say('チカ！', { act: 'yoshi', hold: 1.4 }); await ctx.wait(1.15);
    void c.turnTo(taro); say('タロ？', { act: 'point', hold: 1.4 }); await ctx.wait(0.65);
    this.answer('taro', 1.4, 0.4); audio.sfx('bark'); void taro.play('jump'); void m.voice('taro').say({ text: 'ワン！', romaji: 'wan!', words: [] }, { now: true, hold: 1.2 }); await ctx.wait(1.15); m.voice('chika').hush(); void c.turnTo(0.05);
    // nobody has called this one, and nobody knows where it came from
    this.answer('noel', 0.5, 0.8); void m.say('noel', 'ノエル…', { act: 'sigh', hold: 1.6 }); await ctx.wait(0.55); void c.play('huh'); for (const id of crowd) m.cast[id].lookAt([noel.pos.x, 0.6, noel.pos.z]); m.her.lookAt([noel.pos.x, 0.6, noel.pos.z] as never); await ctx.wait(1.2);
    // and you?
    void c.turnTo(m.her); for (const id of crowd) m.cast[id].lookAt(m.her); m.g.fox.look(m.her); m.her.lookAt(null); this.lamp('her', m.her.pos, 1, 0.5); await ctx.wait(0.2); await ctx.tween(0.7, rings, ease.linear); await ctx.wait(0.8);
  }
  /** The first lamp on the tree: nobody asks any more. */
  over(rings: (k: number) => void, s = 1.2): void {
    const { ctx, cast } = this.m; void ctx.tween(s, (k) => rings(1 - k)); for (const x of this.seats) if (x.on > 0) void this.show(x.who, 0, s); for (const [id, l] of this.lamps) if (l.power > 0) { const a = l.power; void ctx.tween(s, (k) => { l.power = a * (1 - k); }).then(() => { l.power = 0; }); void id; }
    if (!this.m.is('gift.noel')) cast.noel.flame = 0; cast.chika.nav = ctx.nav;
  }
  /** A right present: the tune of his name and a small shower of gold. (The name itself is said: gold on lit snow cannot be read.) */
  yes(who: Named): void { const { m } = this; this.spot(who, v); fx.gold([v.x, v.y + 0.1, v.z], { n: 26, quiet: true }); [...NAMED[who]].forEach((c, i) => audio.beat(c, 0.9, m.pan(v.x), 0.36 + i * 0.16)); audio.cue('word'); } // (first the two notes of the yes, then his name)
}
