/**
 * Words that are not things: wind, love, a song, good night. The world does them itself, for a few seconds, and everybody on the bank joins in.
 */
import { BufferAttribute, BufferGeometry, Mesh } from 'three';
import { audio } from '../../audio/index.ts';
import type { Actor } from '../../core/actor';
import { ease } from '../../core/ease';
import { fxMaterial, U } from '../../core/materials';
import { FX_HIDE } from '../../core/look';
import { MOODS, type MoodSpec } from '../../core/mood';
import type { SceneCtx } from '../../core/scene';
import type { V3 } from '../../kit/geo';
import type { Fall } from './fall';
import type { Drops } from './fx';
import type { World as WorldWord } from './words';
import type { EchoPool } from './pool';

type Player = Actor & { play(act: string, o?: { speed?: number }): Promise<boolean>; settle(act: string): unknown };
const GLOW: Readonly<Record<string, string>> = { yellow: '#ffd75e', blue: '#74b9ff', electricity: '#fff3b0', courage: '#ff9d5c', red: '#ff7a5c', miso: '#ffb36b', indigo: '#4c62c8' };

export class World {
  /** Everybody who can join in: frogs, Kachi, Nagi. */
  folk: () => readonly Actor[] = () => [];
  /** The mood of the place as it is now, to come back to. */
  base: () => Partial<MoodSpec> = () => ({});
  private arc: Mesh | null = null; private readonly uArc = { value: 0 };
  constructor(readonly ctx: SceneCtx, readonly drops: Drops, readonly fall: Fall) {}
  private everybody(act: string): void { for (const a of this.folk()) { const p = a as Player & { acts?: string[] }, can = [act, 'groove', 'clap', 'bow'].find((x) => p.acts?.includes(x)); if (a.visible && can) void this.ctx.wait(Math.abs(Math.sin(a.pos.x * 9)) * 0.4).then(() => p.play(can)); } } // not everybody can sing
  private her(act: string): void { void (this.ctx.player as Player).play?.(act); }
  private async mood(m: Partial<MoodSpec>, there: number, stay: number, back: number): Promise<void> { const c = this.ctx; await c.mood.to(m, there); await c.wait(stay); void c.mood.to(this.base(), back); }

  async run(what: WorldWord, p: EchoPool, id = ''): Promise<void> {
    const c = this.ctx, w = p.o.water, [x, y, z] = w.at, r = w.r, all = p.bank, k = p.o.size, sky = k > 2 ? 1 : 0.45, wide = k > 2 ? 9 : 2.6, top: V3 = [x, y + 0.1, z];
    const ring = (n: number, s: number, gap = 0.16) => { for (let i = 0; i < n; i++) c.after(i * gap, () => { w.ring(x, z, s); }); };
    switch (what) {
      case 'love': w.love = 1; this.fall.go('hearts', top, r * 1.3, 5); this.everybody('joy'); all.all('dance'); audio.tune('すき', 'box'); await p.pause(2.6); c.after(7, () => { w.love = 0; }); break;
      case 'heart': w.love = 1; this.fall.go('hearts', top, r * 1.4, 6); void this.mood({ skyLow: '#26407e', skyHigh: '#0c1440' }, 1, 5, 2); await p.pause(2); c.after(6, () => { w.love = 0; }); break;
      case 'snow': this.fall.go('snow', [x, y - 0.1, z], wide, 11); this.everybody('surprise'); audio.sfx('snowfall'); await p.pause(2.4); break;
      case 'petals': this.fall.go('petals', [x, y - 0.1, z], wide * 1.25, 18); all.poses('sit'); audio.sfx('flutter'); audio.sfx('leaves', { delay: 0.4 }); c.after(16, () => { all.poses('stand'); }); await p.pause(2.6); break;
      case 'bubbles': this.fall.go('bubbles', top, r * 1.5, 7); for (let i = 0; i < 6; i++) audio.sfx('bubble', { delay: i * 0.17, pitch: i * 2 - 4 }); await p.pause(1.8); break;
      case 'song': { this.fall.go('notes', top, r * 1.6, 6); all.all('dance'); this.everybody('sing'); this.everybody('groove'); [0, 2, 4, 7, 9, 7, 4, 2, 0].forEach((n, i) => { audio.sfx('xylo', { pitch: n, delay: i * 0.24 }); c.after(i * 0.24, () => { w.ring(x + Math.sin(i * 2) * r * 0.5, z + Math.cos(i * 2) * r * 0.4, 0.6); }); }); await p.pause(2.8); break; }
      case 'sneeze': this.her('shiver'); await p.pause(0.4); audio.sfx('sneeze'); all.all('sneeze'); this.everybody('shiver'); await p.pause(1.2); all.blow([x, z], 0.7); break;
      case 'wind': audio.sfx('whoosh'); void this.mood({ wind: 1 }, 0.4, 3.5, 2); await p.pause(0.4); all.blow([x - 9, z], 1.5); this.everybody('surprise'); this.her('tug'); this.fall.go('petals', [x + 1, y, z], wide * 1.2, 3); await p.pause(1.6); break;
      case 'dawn': { audio.sfx('crow'); const b = MOODS.dawn; void this.mood({ skyLow: b.skyLow, skyHigh: b.skyHigh, fog: b.fog, light: b.light, shade: b.shade, night: 0, paper: b.paper, ink: b.ink }, 2, 12, 4); this.everybody('yawn'); all.all('stretch'); await p.pause(3); break; }
      case 'night': case 'sleep': void this.mood({ skyLow: '#1c2a55', skyHigh: '#0a1030', light: '#40587f', shade: '#18253c' }, 1.5, 6, 3); this.everybody('yawn'); all.poses('lie'); audio.sfx('snore', { delay: 1, gain: 0.5 }); c.after(8, () => { all.poses('stand'); }); await p.pause(2.4); break;
      case 'dark': void this.mood({ skyLow: '#0e1430', skyHigh: '#05070f', light: '#26344f', shade: '#0e1626' }, 0.4, 1.8, 1.2); await p.pause(2.2); this.everybody('surprise'); break;
      case 'star': { audio.sfx('whistle', { pitch: 7 }); const a: V3 = [x - 2.2 * sky * 3, y + 3 * sky * 3, z - 1]; for (let i = 0; i < 16; i++) { const q = i / 16; this.drops.drop([a[0] + (x - a[0]) * q, a[1] + (y - a[1]) * q, a[2] + (z - a[2]) * q], [2, -2.6, 0.3], 0.05 * sky * 2, y, '#ffe9a0', q * 0.5); } await p.pause(0.55); this.drops.splash(x, y, z, k > 2 ? 2 : 0.8, 26); audio.sfx('sparkle'); ring(3, 1.2); w.glowAt(x, z, r * 0.35, '#ffe9a8'); w.glow = 1; await p.pause(1.6); this.linger(p, 14); break; }
      case 'glow': case 'warm': w.glowAt(x, z, r * 0.95, GLOW[id] ?? '#ffe08a'); w.glow = 1; audio.sfx(id === 'electricity' ? 'switch' : 'light'); if (what === 'warm') this.fall.go('bubbles', top, r, 3); await p.pause(1.8); this.linger(p, 3); break;
      case 'ink': w.glowAt(x, z, r * 1.6, '#14121c'); w.glow = 1; audio.sfx('inkdrop'); ring(3, 1.2, 0.3); await p.pause(2.2); this.linger(p, 5); break;
      case 'white': audio.sfx('hush'); void this.mood({ fog: '#fffdf6', fogNear: -30, fogFar: -4, mist: 1 }, 0.5, 1.0, 1.4); await p.pause(2.2); this.everybody('look'); break;
      case 'wave': { ring(5, 1.5, 0.12); audio.sfx('splash', { pitch: -3 }); await p.pause(0.4); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; this.drops.splash(x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r * 0.9, k > 2 ? 0.9 : 0.35, 6); } all.all('startle'); await p.pause(0.7); if (id === 'wave' || id === 'sea') for (const l of all.at('bank')) { void all.home(l, { quick: true }); await p.pause(0.12); } break; }
      case 'splash': ring(3, 1.4); this.drops.splash(x, y, z, k > 2 ? 3 : 1.4, 60); audio.sfx('splash'); this.her('surprise'); await p.pause(1.2); break;
      case 'cute': this.fall.go('hearts', top, r * 1.6, 5); all.all('spin'); this.everybody('joy'); for (const l of all.list) l.thing.happy = 1; audio.sfx('sparkle'); await p.pause(2); break;
      case 'thanks': await p.up('open'); p.hand.settle('shrug'); all.all('bow'); this.everybody('bow'); this.her('bow'); await p.pause(1.6); await p.down(); break;
      case 'bye': await p.up('open'); void p.hand.play('wave'); this.everybody('wave'); this.her('wave'); all.all('bow'); await p.pause(1.5); for (const l of all.at('bank')) { void all.home(l, { quick: true }); await p.pause(0.2); } await p.down(); break;
      case 'nod': await p.up('thumb'); all.all('nod'); this.everybody('nod'); this.her('nod'); await p.pause(1.3); await p.down(); break;
      case 'no': await p.up('point'); void p.hand.play('wag'); all.all('no'); this.everybody('shake'); this.her('shake'); await p.pause(1.8); await p.down(); break;
      case 'plop': await p.pause(0.5); w.ring(x, z, 1.2); this.drops.splash(x, y, z, 0.4, 8); audio.sfx('plip', { pitch: -5 }); await p.pause(2.4); break;
      case 'wait': await p.up('rest'); for (let i = 0; i < 3; i++) { await p.hand.play('tap'); audio.sfx('tok', { pitch: -i }); } await p.pause(0.6); await p.down(); break;
      case 'dream': { const l = all.at('bank').filter((q) => !q.busy), y0 = l.map((q) => q.thing.pos.y); audio.sfx('breathe'); this.fall.go('bubbles', top, wide, 7); let u = 0; for (const [i, q] of l.entries()) { q.busy = true; const t = q.thing, px = t.pos.x, pz = t.pos.z; t.follow = (s) => { s.pos.set(px + Math.sin(s.t * 0.7) * 0.12, y0[i] + (0.55 + 0.1 * Math.sin(s.t * 1.3)) * u, pz); s.yaw += 0.004; }; } await c.tween(2, (q) => { u = q; }); await p.pause(0.6); void c.wait(4).then(() => c.tween(1.6, (q) => { u = 1 - q; })).then(() => { for (const q of l) { q.thing.follow = null; q.thing.ground = all.o.ground; q.busy = false; } }); break; }
      case 'rainbow': this.rainbow(p); audio.sfx('sparkle'); [0, 2, 4, 5, 7, 9, 11].forEach((n, i) => { audio.sfx('xylo', { pitch: n, delay: i * 0.12, gain: 0.7 }); }); this.everybody('surprise'); await p.pause(2.6); break;
      case 'edge': { const h = p.hand, x0 = h.pos.x, z0 = h.pos.z; await p.up('point'); const R = r * 1.02; await p.tween(1.9, (q) => { const a = Math.PI * (1.05 - q * 1.1); h.pos.x = x + Math.cos(a) * R; h.pos.z = z - Math.sin(a) * R * 0.75; h.leanZ = -Math.cos(a) * 0.35; h.tiltX = 0.9; }); audio.sfx('scrape', { gain: 0.5 }); await p.down(); h.pos.x = x0; h.pos.z = z0; h.leanZ = 0; h.tiltX = 0; break; }
      default: ring(2, 1); await p.pause(1);
    }
  }
  /** The light stays for a while after the answer. */
  private linger(p: EchoPool, s: number): void { const w = p.o.water; void this.ctx.wait(0.1).then(async () => { const n = ++this.n; for (let t = 0; t < s && n === this.n && !p.busy; t += 0.25) { w.glow = Math.max(w.glow, 0.75); await this.ctx.wait(0.25); } if (n === this.n) { w.glow = 0; await this.ctx.wait(1.2); w.glowAt(w.at[0], w.at[2], w.r * 0.42, '#cfeaf2'); } }); }
  private n = 0;
  private rainbow(p: EchoPool): void {
    const w = p.o.water, R = p.o.size > 2 ? 9 : 2.3;
    if (!this.arc) {
      const n = 48, pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; for (const q of [0.80, 1]) { pos.push(Math.cos(a) * q, Math.sin(a) * q, 0); uv.push(i / n, (q - 0.8) / 0.2); } if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx);
      this.arc = new Mesh(g, this.ctx.own(fxMaterial(`precision highp float; in vec3 position; in vec2 uv; uniform mat4 viewMatrix, projectionMatrix, modelMatrix; uniform vec3 uFwd, uEye; out vec2 vU; out float vDep; void main() { vec4 q = modelMatrix * vec4(position, 1.); vU = uv; vDep = dot(q.xyz - uEye, uFwd); gl_Position = projectionMatrix * viewMatrix * q; }`,
        `precision highp float;` + FX_HIDE + `in vec2 vU; in float vDep; uniform float uArc; layout(location = 0) out vec4 o; void main() { if (vU.x > uArc || hiddenAt(vDep)) discard; float b = floor(vU.y * 5.), f = fract(vU.y * 5.); vec3 c = b < 1. ? vec3(.62, .56, .86) : b < 2. ? vec3(.48, .70, .92) : b < 3. ? vec3(.62, .86, .70) : b < 4. ? vec3(.99, .86, .55) : vec3(.95, .55, .50); float a = .62 * smoothstep(0., .08, f) * smoothstep(1., .92, f) * smoothstep(0., .10, vU.x) * smoothstep(1., .90, vU.x) * min(1., (2. - uArc) * 1.0); o = vec4(c * a, a); }`, { uFwd: U.uFwd, uEye: U.uEye, tB: U.tB, uUse: U.uUse, uOut: U.uOut, uArc: this.uArc })));
      this.arc.frustumCulled = false; this.ctx.fx.add(this.arc);
    }
    const m = this.arc; m.visible = true; m.position.set(w.at[0], w.at[1] - 0.1, w.at[2] - 0.6 * R); m.scale.set(R, R * 0.95, 1); m.updateMatrix(); m.matrixAutoUpdate = false; m.matrixWorld.copy(m.matrix); m.matrixWorldAutoUpdate = false;
    void this.ctx.tween(1.4, (k) => { this.uArc.value = k * 1.001; }, ease.inOut).then(() => this.ctx.wait(11)).then(() => this.ctx.tween(2, (k) => { this.uArc.value = 1 + k; })).then(() => { m.visible = false; this.uArc.value = 0; });
  }
}
