/** II-2 Echo Pools: who lives there, and how their words land on the water. */
import { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import type { Actor } from '../core/actor';
import type { SceneCtx } from '../core/scene';
import { Frog, Kachi, Nagi } from '../chars';
import type { FrogSign } from '../chars';
import { game } from '../game';
import type { EchoPool } from '../game/pool/pool';
import type { Voice } from '../game/speech';
import type { Stage } from '../game/stage';
import { signsIn } from '../game/dict';
import { worldMaterial } from '../core/materials';
import { INK_READ, INK_TILE, NOISE } from '../ink';
import { ink } from '../ink/app';
import { CH_ALWAYS, type V3 } from '../kit/geo';
import { AT, CUP, land, WATER, type Channels } from './a2s2.place';

/** Sounds with two drops on them are written with the stone she has: the light says ga, the stone says か. */
const DRY: Readonly<Record<string, string>> = Object.fromEntries([...'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽっゃゅょ'].map((c, i) => [c, 'かきくけこさしすせそたちつてとはひふへほはひふへほつやゆよ'[i]]));

export class Cast {
  ka!: Frog; e!: Frog; ru!: Frog; kachi!: Kachi; nagi!: Nagi; dry: Frog[] = [];
  says!: Record<'ka' | 'e' | 'ru' | 'kachi' | 'nagi' | 'dry', Voice>;
  /** The water their words fall on. */
  pool: EchoPool | null = null;
  constructor(readonly ctx: SceneCtx, readonly g: Stage, readonly W: Channels) {}
  async build(): Promise<void> {
    const { ctx: c, g, W } = this, at = (x: number, z: number): V3 => [x, land(x, z), z], frog = (s: FrogSign, p: V3, yaw: number, scale = 1, word = W.ame) => { const f = c.actor(new Frog(s, { word, scale }), p, yaw); this.belly(f); return f; };
    this.ka = frog('か', at(CUP.x - 2.25, CUP.z - 0.35), 0.75); await c.breathe(); this.e = frog('え', at(CUP.x - 1.45, CUP.z - 1.75), 0.40); await c.breathe(); this.ru = frog('る', at(CUP.x + 1.25, CUP.z - 1.85), -0.35);
    await c.breathe(); this.kachi = c.actor(new Kachi({ word: W.kami }), at(CUP.x + 2.65, CUP.z - 0.75), -0.45);
    await c.breathe(); this.nagi = c.actor(new Nagi({ word: W.kami }), [AT.boat[0] - 0.1, WATER + 0.18, AT.boat[1] - 0.6], 0.25); this.nagi.nav = null; this.nagi.staff = 'none';
    await c.breathe();
    for (const [x, z, k, s] of [[12.4, -8.3, 0.75, 'か'], [15.8, -3.2, 0.62, 'え'], [13.6, 6.9, 0.68, 'る'], [-17.4, -5.2, 0.6, 'か']] as const) { this.dry.push(frog(s, at(x, z), x > 0 ? -0.6 : 0.4, k, W.rain)); await c.breathe(); }
    // they walk where the story says: the floor plan is hers alone, and it is closed while it pours
    for (const a of [this.ka, this.e, this.ru, this.kachi, this.nagi, ...this.dry]) a.nav = null;
    const near = () => this.pool, voice = (id: string, name: string, a: Actor, lift: number, pitch: number) => g.speaker({ id, name, folk: 'river', at: { pos: a.pos, lift }, pitch, beat: (n, sign) => { this.land(n, sign, near()); } });
    this.says = { ka: voice('ka', 'the flat frog', this.ka, 0.75, -2), e: voice('e', 'the round frog', this.e, 0.95, 0), ru: voice('ru', 'the long frog', this.ru, 1.15, 4), kachi: voice('kachi', 'the theatre man', this.kachi, 1.75, -4), nagi: voice('nagi', 'Nagi', this.nagi, 1.95, -6), dry: voice('dry', 'the dry frogs', this.dry[1] /* the one in the open: the first sits behind the big stone */, 0.8, 7) };
    [this.ka, this.e, this.ru, this.kachi, this.nagi, ...this.dry].forEach((a, i) => { this.easy(a, i); });
    this.settle();
  }
  /** Eleven of them for the price of four: who only stands and breathes moves every second frame, and whoever is out of the picture sleeps. */
  private easy(a: Actor & { act?: unknown }, i: number): void {
    const cam = this.ctx.cam, win = cam as unknown as { readonly w: number; readonly h: number }, full = a.update.bind(a), p = { x: 0, y: 0 }, owed = new Float32Array(1); let n = i, seen = true;
    a.update = (dt) => {
      owed[0] += dt; n++; if (n % 8 === 0) seen = cam.project(a.pos.x, a.pos.y + 0.6, a.pos.z, p) && p.x > -120 && p.x < win.w + 120 && p.y > -120 && p.y < win.h + 160;
      if (!a.walking && !a.act && a.gait === 0 && (n & 1 || (!seen && n % 8))) return;
      full(Math.min(owed[0], 0.14)); owed[0] = 0;
    };
  }
  settle(): void { this.ka.settle('handOut'); this.e.settle('gape'); this.ru.settle('stand'); this.kachi.settle('scrap'); this.nagi.settle('cold'); for (const d of this.dry) d.settle('handOut'); }
  /** The sign on a belly: a scrap of the frog's own skin with ink on it. It moves with him and costs one small draw call. */
  private belly(f: Frog): void {
    const c = this.ctx, g = c.geo(61), k = f.signSize / 2; g.sheet(4, 4, (u, v) => { const x = (u - 0.5) * 2 * k, y = (v - 0.5) * 2 * k; return [x, y, 0.012 - (x * x + y * y) * 0.55]; }, { kind: 'ink', color: '#1c2420', word: CH_ALWAYS, id: 0 });
    const m = c.own(worldMaterial({ uniforms: { ...ink.atlas.uniforms, uSlot: { value: ink.atlas.slot(f.sign) } }, head: `uniform float uSlot;`, surface: '', frag: `{ vec2 b2 = vec2(uv.x, 1. - uv.y); vec4 g2 = texture(tInk, inkUv(b2, uSlot), -.7); float px = max(length(dFdx(b2)), length(dFdy(b2))); Ink k2 = readInk(g2, px, 1., .5, 0.); if (k2.cover < .45) discard; C = vec3(.055, .075, .06); tone = .97; line = 0.; }` })); m.fragmentShader = m.fragmentShader.replace('uniform float uSlot;', () => `uniform float uSlot;\n${NOISE}\n${INK_READ}\n${INK_TILE}`);
    const q = new Mesh(c.own(g.bake()), m); q.geometry.computeBoundingSphere(); f.belly.add(q);
  }
  get frogs(): readonly Frog[] { return [this.ka, this.e, this.ru]; }
  /** Everybody on this side who can wear, sing, bow. */
  get folk(): readonly Actor[] { return [this.ka, this.e, this.ru, this.kachi]; }

  // ───────────────────────────────────────── stones out of speech
  private row = ''; private fresh = '';
  /** A ring where the sound falls on the water; the sign appears in it, and the stone is hers. */
  private land(n: number, unit: string, pool: EchoPool | null): void {
    if (n === 0) { this.row = ''; this.fresh = ''; } const p = pool; if (!p || p.open || p.busy) { for (const s of unit) this.own(DRY[s] ?? s); return; }
    const w = p.o.water, s = signsIn(unit).map((c) => DRY[c] ?? c).join(''); if (!s) return; this.row += s; const x = w.at[0] + (n - 1) * w.r * 0.32, z = w.at[2] + w.r * 0.3; w.ring(x, z, 1); audio.sfx('plip', { pitch: n * 2 }); let isNew = false; for (const c of s) if (this.own(c)) { this.fresh += c; isNew = true; } void isNew;
    if (this.row.length <= 10) p.stones.show(this.row, [x, w.at[1] - 0.25 * w.r, z]);
  }
  /** After a line: the stones that are new hop to her, the others go down again. */
  async collect(): Promise<void> { const p = this.pool; if (!p || p.open || !p.stones.length) return; await this.ctx.wait(this.fresh ? 0.9 : 0.4); if (p.open) return; if (this.fresh) { const q = this.ctx.player.pos; p.stones.clear([q.x, q.y + 0.8, q.z]); audio.sfx('leaf'); for (let i = 0; i < Math.min(5, this.fresh.length); i++) audio.sfx('pebble', { delay: 0.25 + i * 0.07, gain: 0.6, pitch: i * 2 }); } else await p.stones.sink(undefined, 0.06); this.fresh = ''; }
  /** The stones she has picked up here, besides every hiragana she knows. */
  get stones(): string { return String(this.ctx.flags.get('a2s2.stones') ?? ''); }
  private own(c: string): boolean { if (!/[ぁ-ん]/.test(c)) return false; const s = this.stones; if (s.includes(c) || game.lex.kana().hira.has(c)) return false; this.ctx.flags.set('a2s2.stones', s + c); return true; }
  /** She reads it off a tag: the same as if somebody had said it, the stones come up in the water and hop to her. */
  async reads(text: string): Promise<void> { [...text].forEach((c, i) => { this.land(i, c, this.pool); }); await this.collect(); }
  give(text: string): void { for (const c of text) this.own(DRY[c] ?? c); }
  /** Everything she can put on the water. */
  *have(): Iterable<string> { const seen = new Set<string>(); for (const c of game.lex.kana().hira) { const b = DRY[c] ?? c; if (!seen.has(b)) { seen.add(b); yield b; } } for (const c of this.stones) if (!seen.has(c)) { seen.add(c); yield c; } }

  /** One of them says it; the stones that fall out of it are collected. */
  async say(who: keyof Cast['says'], line: string | { text: string; romaji?: string }): Promise<void> { await this.says[who].say(line); await this.collect(); }
  /** All three at once. */
  chorus(line: string): void { void this.says.e.say(line); for (const f of this.frogs) void this.ctx.wait(f === this.e ? 0 : 0.12).then(() => f.play('gasp')); }
}
