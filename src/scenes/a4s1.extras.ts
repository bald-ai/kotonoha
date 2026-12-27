/**
 * Small things that nobody needs: other signs on the tree (林 森 休 椛 橋), wet feet, a snowman who remembers, and the last quiet minute in front of
 * the open screen. None of them touches the puzzle.
 */
import { Vector3, type InstancedMesh, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { fx } from '../fx';
import type { Courier } from '../chars';
import { ease } from '../core/ease';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import type { Sheet } from '../game/sheets';
import { Geo, lerp, rng, TAU, type V3 } from '../kit/geo';
import { AT, TOP, WATER, inPond, isle, land, shore, type Quarter } from './a4s1.data';
import type { GardenerLife } from './a4s1.life';
import { foot, type Play } from './a4s1.play';
import { MORE } from './a4s1.signs';
import { archBridge } from '../kit/arch';

const P = (x: number, y: number, z: number): V3 => [x, y, z];

// ───────────────────────────────────────────────────────────── three signs that are no season

export function otherLeaves(ctx: SceneCtx, play: Play, stone: GardenerLife): void {
  const g = play.g, r = rng(8);
  // 林: a second tree, small, bare and very sudden
  const t = new Geo(4); t.group(() => { t.tube([P(0, -0.1, 0), P(0.05, 0.6, 0), P(-0.03, 1.3, 0), P(0.02, 1.85, 0)], (k) => 0.12 - 0.06 * k, { sides: 7, kind: 'wood', color: '#6e5145', word: 63 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, y = 1.05 + 0.12 * i, l = 0.95 - i * 0.07; t.tube([P(0, y, 0), P(Math.cos(a) * l * 0.5, y + 0.28, Math.sin(a) * l * 0.3), P(Math.cos(a) * l, y + 0.75, Math.sin(a) * l * 0.5)], (k) => 0.045 - 0.035 * k, { sides: 5, kind: 'wood', color: '#6e5145', word: 63 }); } }, { oneId: true });
  const twin = ctx.prop(t, { shadow: false }); twin.visible = false;
  const twin2 = ctx.prop(twin.geometry, { shadow: false }); twin2.visible = false; twin2.rotation.y = 2.1;
  // 橋: a bridge, as big as the leaf that made it. There is a pond here and no way over it, and this one is just wide enough for a fox
  const br = new Geo(9); archBridge(br, { span: 3.5, width: 1.15, rise: 0.82, legs: 0, word: 63 }); const bridge = ctx.prop(br, { shadow: false }); bridge.visible = false;
  let busy = false;
  const pop = async (m: Mesh, x: number, y: number, z: number, hold: number, size = 1): Promise<void> => { m.position.set(x, y, z); m.visible = true; m.scale.setScalar(0.01); audio.sfx('boing'); await ctx.tween(0.5, (k) => m.scale.setScalar(Math.max(0.01, size * k)), ease.back); await ctx.wait(hold); await ctx.tween(0.35, (k) => m.scale.setScalar(size * (1 - k * 0.99)), ease.in); m.visible = false; fx.puff([x, y + 0.7 * size, z]); };
  play.other = async (q: Quarter, w: string, sheet: Sheet) => {
    const f = foot(q), slot = play.s.t[q], side = q === 'E' ? -1 : 1, back = async () => { audio.sfx('slap'); await sheet.shudder(0.5); await g.home(sheet); };
    if (busy || slot || !(w in MORE) || !(await play.near(q))) { await back(); return; }
    busy = true; play.busy = q; sheet.free(); audio.sfx('hang'); const made = MORE[w], shown = play.plates.show(q, w, made, 3.6); g.saw(made, 'tree'); audio.cue('secret');
    if (w === '木') await pop(twin, f[0] + side * 1.7, f[1], f[2] + 0.15, 2.6);
    else if (w === '林') { ctx.after(0.28, () => { void pop(twin2, f[0] + side * 2.9, f[1], f[2] - 0.35, 2.4); }); await pop(twin, f[0] + side * 1.6, f[1], f[2] + 0.2, 2.6); }
    else if (w === '人') { if (play.s.awake && (q === 'S' || q === 'E')) await stone.nap(P(f[0] + 0.55, f[1], f[2] + 0.55), q); else { await Promise.race([g.fox.sit([f[0] + 0.62, f[2] + 0.62], { pose: 'sleep', speed: 4 }), ctx.wait(3)]); audio.sfx('snore', { pitch: 9, gain: 0.4 }); await ctx.wait(2.6); g.fox.follow(); } }
    else if (w === '喬') {
      const x = f[0] + side * 2.1, z = f[2] + 0.55, b = g.fox.body, shows = pop(bridge, x, f[1], z, 4.0, 0.56); await ctx.wait(0.35); await Promise.race([g.fox.sit([x - side * 1.25, z], { pose: 'stand', look: [x, z], speed: 4.6 }), ctx.wait(2.2)]);
      const x0 = b.pos.x, z0 = b.pos.z; if (bridge.visible && Math.hypot(x0 - x, z0 - z) < 1.8) { b.yaw = Math.atan2(side, 0); audio.sfx('foxhop'); await ctx.tween(1.25, (k) => { b.pos.x = lerp(x0, x + side * 1.25, k); b.pos.z = lerp(z0, z, Math.min(1, k * 3)); b.air = 0.46 * Math.sin(k * Math.PI); b.walked += 0.03; b.gait = 0.6; }, ease.linear); b.air = 0; b.gait = 0; void g.fox.do('proud'); }
      await shows; g.fox.follow();
    }
    else for (let i = 0; i < 4; i++) ctx.after(i * 0.4, () => fx.leaves([f[0] + r.range(-0.8, 0.8), f[1] + r.range(2.3, 3.2), f[2] + 0.4], { size: 1.3, n: 9, floor: f[1], quiet: i > 0 }));
    await shown; busy = false; play.busy = null;
  };
}

// ───────────────────────────────────────────────────────────── wet feet

/** Only ice carries her. Everything else on this pond has to be tried once. */
export class Wade {
  private readonly pad: Mesh;
  private busy = false;
  constructor(readonly ctx: SceneCtx, readonly play: Play) {
    const g = new Geo(6); g.sheet(18, 3, (u, w) => { const a = 0.2 + u * (TAU - 0.4), R = 0.52 * w; return P(Math.cos(a) * R, 0.05 * w * w, Math.sin(a) * R); }, { double: true, kind: 'matte', color: '#3f9668', word: 63, line: 'normal' }); this.pad = ctx.prop(g, { shadow: false }); this.pad.visible = false;
    const o = new Vector3(), d = new Vector3();
    ctx.on('walk:click', (e) => {
      const a = ctx.app, n = a.input; if (play.iceNav.on || this.busy || e.y > 1.5) return; ctx.cam.ray(n.x, n.y, o, d); const t = (WATER - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t; if (t < 0 || !inPond(x, z) || isle(x, z) < 1.25) return;
      void this.go(e.x, e.z);
    });
  }
  private async go(x: number, z: number): Promise<void> {
    const c = this.ctx, p = c.player as Courier, id = c.time; this.want = id; await c.wait(0.1); await c.until(() => !p.walking || this.want !== id);
    if (this.want !== id || c.gone || Math.hypot(p.pos.x - x, p.pos.z - z) > 0.6 || shore(p.pos.x, p.pos.z) > 1.4 || c.app.input.locked || this.play.iceNav.on) return;
    // the shortest way to the water
    const e = 0.2, gx = shore(p.pos.x + e, p.pos.z) - shore(p.pos.x - e, p.pos.z), gz = shore(p.pos.x, p.pos.z + e) - shore(p.pos.x, p.pos.z - e), l = Math.hypot(gx, gz) || 1, dx = -gx / l, dz = -gz / l, s = this.play.p.sea.at('S', p.pos.x, 0, p.pos.z), n = store.add(`${c.id}.wet.${s}`);
    if (s > 3) return;
    this.busy = true;
    await c.cutscene(async () => {
      await p.turnTo([p.pos.x + dx, p.pos.z + dz]);
      if (s === 3) { audio.sfx('glass', { gain: 0.6 }); void p.play('peek'); await c.wait(0.7); audio.sfx('crack', { gain: 0.35 }); await c.wait(0.8); return; } // black, and almost ice
      if (s === 0 || n > 2) { audio.sfx('plip'); void p.play('reach'); await c.wait(0.9); return; }
      const a: V3 = [p.pos.x, p.pos.y, p.pos.z], b: V3 = [p.pos.x + dx * 1.25, WATER + 0.06, p.pos.z + dz * 1.25], pad = this.pad;
      if (s === 1) { pad.visible = true; pad.position.set(b[0], WATER + 0.02, b[2]); pad.rotation.set(0, 0.7, 0); pad.scale.setScalar(1); }
      audio.sfx('foxhop'); await c.tween(0.42, (k) => { p.pos.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); p.air = Math.sin(k * Math.PI) * 0.45; }, ease.linear); p.air = 0;
      if (s === 1) { audio.sfx('slap'); void p.play('stumble'); await c.tween(1.0, (k) => { const w = Math.sin(k * 15) * 0.09 * k; pad.rotation.z = w; p.pos.y = WATER + 0.06 - 0.05 * k + Math.abs(w) * 0.2; }, ease.linear); } // it holds. One second
      fx.water([b[0], WATER + 0.1, b[2]], { size: 1.4 }); if (s === 2) audio.sfx('leaves', { gain: 0.7 }); await c.tween(0.35, (k) => { p.pos.y = lerp(WATER, WATER - 0.62, k); if (s === 1) pad.position.y = p.pos.y + lerp(0, 1.24, k); }, ease.out);
      this.play.g.fox.look(p); await c.wait(0.35); audio.sfx('bubble'); await c.wait(1.0);
      const y = p.pos.y; await c.tween(0.55, (k) => { p.pos.set(lerp(b[0], a[0], k), lerp(y, a[1], k) + Math.sin(k * Math.PI) * 0.35, lerp(b[2], a[2], k)); if (s === 1) { pad.position.set(p.pos.x, p.pos.y + 1.24, p.pos.z); } }, ease.inOut);
      audio.sfx('wring'); void p.play('shiver'); await c.wait(0.9);
      if (s === 1) void c.tween(0.5, (k) => { pad.position.set(p.pos.x, p.pos.y + 1.24 * (1 - k), p.pos.z + 0.5 * k); pad.scale.setScalar(1 - 0.9 * k); }).then(() => { pad.visible = false; });
    });
    c.nav.snap(p.pos); this.busy = false;
  }
  private want = 0;
}

// ───────────────────────────────────────────────────────────── sparrows

/** Five small birds: they peck, they hop, and when she comes close they are somewhere else. In winter they sit in a row where the last fruit is. */
export class Sparrows {
  private readonly body: InstancedMesh; private readonly wing: InstancedMesh; private readonly list: { a: [number, number, number]; b: [number, number, number]; t: number; d: number; yaw: number; hop: number; peck: number; up: number }[] = []; private season = -1; private n = 0; private readonly r = rng(77);
  private static readonly SPOTS: readonly V3[] = [[-2.6, 0, 7.0], [2.9, 0, 5.8], [6.3, 0, 7.9], [9.3, 0, 2.2], [-1.2, 0, 10.9], [5.4, 0, 10.4], [12.2, 0, 3.4]];
  constructor(readonly ctx: SceneCtx, readonly play: Play) {
    const b = new Geo(1), w = new Geo(2), B = { kind: 'matte' as const, word: 63 };
    b.group(() => { b.sphere(0.085, { seg: 10, ...B, color: '#a9744a' }).scale(0.9, 0.92, 1.25).tint((_x, y) => (y < -0.015 ? '#f3e8d2' : undefined)); b.sphere(0.062, { seg: 10, ...B, color: '#8a4f33' }).move(0, 0.075, 0.075).tint((_x, y) => (y < 0.055 ? '#f6eddb' : undefined)); b.poly([P(-0.022, 0.015, -0.09), P(0.022, 0.015, -0.09), P(0.034, 0.03, -0.21), P(-0.034, 0.03, -0.21)].reverse(), { ...B, color: '#6b4431', double: true }); }, { oneId: true });
    b.cone(0.018, 0.045, { sides: 4, ...B, color: '#3a2d33' }).rotX(Math.PI / 2).move(0, 0.07, 0.13); for (const s of [-1, 1]) { b.sphere(0.010, { seg: 6, kind: 'ink', color: '#241f26', word: 63 }).move(s * 0.048, 0.09, 0.105); b.rod(P(s * 0.025, -0.07, 0.0), P(s * 0.028, -0.125, 0.02), 0.006, { sides: 3, kind: 'ink', color: '#4a3a36', word: 63 }); }
    for (const s of [-1, 1]) w.poly((s > 0 ? [P(0.05, 0.02, 0.05), P(0.05, 0.02, -0.07), P(0.17, 0.12, -0.10), P(0.24, 0.17, -0.02), P(0.17, 0.13, 0.05)] : [P(-0.05, 0.02, -0.07), P(-0.05, 0.02, 0.05), P(-0.17, 0.13, 0.05), P(-0.24, 0.17, -0.02), P(-0.17, 0.12, -0.10)]), { ...B, color: '#7c4a30', double: true });
    const at = Array.from({ length: 5 }, () => ({ at: [0, -60, 0] as V3 })); this.body = ctx.instances(b, at, { shadow: false, live: true }); this.wing = ctx.instances(w, at, { shadow: false, live: true }); this.body.frustumCulled = this.wing.frustumCulled = false;
    for (let i = 0; i < 5; i++) this.list.push({ a: [0, 0, 0], b: [0, 0, 0], t: 1, d: 1, yaw: this.r() * TAU, hop: this.r() * 3, peck: 0, up: 0 });
    this.flock(2, true); ctx.onUpdate((dt) => this.update(dt));
  }
  private flock(k: number, now = false): void {
    this.n = k; const S = Sparrows.SPOTS[k], win = this.play.p.sea.at('E', AT.bed[0], 2, AT.bed[2]) === 3 && this.play.s.planted;
    this.list.forEach((q, i) => { const x = win ? AT.bed[0] - 0.75 + i * 0.17 : S[0] + this.r.range(-0.9, 0.9), z = win ? AT.bed[2] + 0.05 : S[2] + this.r.range(-0.5, 0.5); q.a = [...q.b]; q.b = [x, win ? land(AT.bed[0], AT.bed[2]) + 2.12 + i * 0.03 : land(x, z) + 0.12, z]; q.t = now ? 1 : -0.12 * i; q.d = Math.max(0.9, Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]) / 6.5); });
  }
  private update(dt: number): void {
    this.body.visible = this.wing.visible = this.season < 4; // an empty world has no birds
    const p = this.ctx.player.pos, B = this.body.instanceMatrix.array as Float32Array, W = this.wing.instanceMatrix.array as Float32Array, t = this.ctx.time, s = this.play.p.sea.at('E', AT.bed[0], 2, AT.bed[2]); let dirty = false, near = false;
    if (s !== this.season) { this.season = s; if (t > 1) { this.flock((this.n + 1) % Sparrows.SPOTS.length); audio.sfx('wings', { gain: 0.35 }); } }
    for (let i = 0; i < 5; i++) {
      const q = this.list[i], fly = q.t < 1; let x = q.b[0], y = q.b[1], z = q.b[2], flap = 0.06, pitch = 0;
      if (fly) { q.t += dt / q.d; const k = Math.max(0, Math.min(1, q.t)), e = k * k * (3 - 2 * k); x = lerp(q.a[0], q.b[0], e); z = lerp(q.a[2], q.b[2], e); y = lerp(q.a[1], q.b[1], e) + Math.sin(k * Math.PI) * (1.1 + q.d * 0.5); flap = Math.sin(t * 46 + i) * 1.0; pitch = Math.cos(k * Math.PI) * -0.5; if (q.t > 0 && k < 1) q.yaw = Math.atan2(q.b[0] - q.a[0], q.b[2] - q.a[2]); dirty = true; }
      else {
        if ((p.x - x) ** 2 + (p.z - z) ** 2 < 3.4 && Math.abs(p.y - y) < 1.6) near = true;
        q.hop -= dt; if (q.hop < 0) { q.hop = 0.7 + this.r() * 3.2; if (this.r() < 0.55) q.peck = 0.5; else { q.up = 0.22; if (y < 1.6) { const nx = x + this.r.range(-0.16, 0.16), nz = z + this.r.range(-0.12, 0.12); q.yaw = Math.atan2(nx - x, nz - z); q.b[0] = nx; q.b[2] = nz; q.b[1] = land(nx, nz) + 0.12; } } }
        if (q.up > 0) { q.up -= dt; y += Math.max(0, Math.sin((q.up / 0.22) * Math.PI)) * 0.09; dirty = true; } if (q.peck > 0) { q.peck -= dt; pitch = 0.85 * Math.abs(Math.sin((q.peck / 0.5) * Math.PI * 2)); dirty = true; }
      }
      if (!fly && q.up <= 0 && q.peck <= 0 && !dirty && t > 2) continue;
      const cy = Math.cos(q.yaw), sy = Math.sin(q.yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), o = i * 16, G = 1.25;
      for (const [m, fy] of [[B, 1], [W, flap]] as const) { m[o] = cy * G; m[o + 1] = 0; m[o + 2] = -sy * G; m[o + 4] = sy * sp * G * fy; m[o + 5] = cp * G * fy; m[o + 6] = cy * sp * G * fy; m[o + 8] = sy * cp * G; m[o + 9] = -sp * G; m[o + 10] = cy * cp * G; m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1; }
      dirty = true;
    }
    if (near) { let k = this.n; while (k === this.n || (Sparrows.SPOTS[k][0] - p.x) ** 2 + (Sparrows.SPOTS[k][2] - p.z) ** 2 < 9) k = (k + 1 + Math.floor(this.r() * 3)) % Sparrows.SPOTS.length; this.flock(k); audio.sfx('wings', { gain: 0.5 }); }
  }
}

// ───────────────────────────────────────────────────────────── the snowman

/** Click the heap three times in winter. In every other season he is a puddle with a hat, and when winter comes back, so does he. */
export class Snowman {
  private readonly parts: Mesh[]; private readonly puddle: Mesh; private readonly hat: Mesh; private last = -1; private k = 0;
  constructor(readonly ctx: SceneCtx, readonly play: Play) {
    const at: V3 = [AT.snowman[0], land(AT.snowman[0], AT.snowman[2]), AT.snowman[2]], snow = { kind: 'snow' as const, color: '#f7fafe', word: 63 };
    const heap = new Geo(1); heap.ico(1, 2, snow).noise(0.14, 1.4).smooth(60).scale(0.62, 0.36, 0.5);
    const body = new Geo(2); body.ico(0.44, 2, snow).noise(0.03, 2).smooth(60).move(0, 0.36, 0);
    const head = new Geo(3); head.ico(0.30, 2, snow).noise(0.02, 2).smooth(60).move(0, 0.95, 0); head.group(() => { for (const x of [-0.10, 0.10]) head.sphere(0.034, { seg: 7 }).move(x, 1.0, 0.27); head.tube([P(-0.08, 0.86, 0.27), P(0, 0.835, 0.285), P(0.08, 0.86, 0.27)], 0.014, { sides: 4 }); }, { kind: 'ink', color: '#241f26', word: 63 });
    const hat = new Geo(4); hat.sheet(6, 6, (u, w) => { const a = (u - 0.5) * 2, q = Math.sin(Math.PI * Math.pow(w, 0.8)) * 0.17; return P(a * q, 0.10 - 0.10 * Math.abs(a) - 0.18 * (w - 0.5) ** 2, (w - 0.5) * 0.62); }, { double: true, kind: 'matte', color: '#d9813a', word: 63 }); hat.rod(P(0, 0.05, -0.30), P(0.04, 0.16, -0.42), 0.014, { sides: 4, kind: 'wood', color: '#7c5236', word: 63 });
    const wet = new Geo(5); wet.poly(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU, R = 0.55 + 0.10 * Math.sin(a * 3 + 1); return P(Math.cos(a) * R, 0.03, -Math.sin(a) * R * 0.62); }), { kind: 'matte', color: '#a9cbe0', word: 63, line: 'thin' });
    const put = (g: Geo): Mesh => { const m = ctx.prop(g, { shadow: false }); m.position.set(...at); m.visible = false; return m; };
    this.parts = [put(heap), put(body), put(head)]; this.hat = put(hat); this.puddle = put(wet);
    ctx.interact({ id: 'snowman', at: [at[0], at[1] + 0.5, at[2]], r: 0.6, near: 1.1, priority: -0.3, when: () => play.p.sea.at('S', ...at) === 3 && this.k < 3, use: async () => { this.k = Math.min(3, this.k + 1); play.g.mark('snowman', this.k); audio.sfx(this.k === 3 ? 'pon' : 'land', { on: 'snow' }); void (ctx.player as Courier).play('pat'); this.show(true); await ctx.wait(0.5); if (this.k === 3) { audio.cue('secret'); play.g.fox.look(at); } } });
    ctx.onUpdate(() => { const s = play.p.sea.at('S', ...at); if (s !== this.last) { this.last = s; this.show(false); } });
  }
  restore(): void { this.k = this.play.g.num('snowman'); this.last = -1; }
  private show(pop: boolean): void {
    const w = this.last === 3, k = this.k, y = this.parts[0].position.y, on = [w && k === 0, w && k > 0, w && k > 1]; this.parts.forEach((m, i) => { m.visible = on[i]; });
    this.puddle.visible = !w && this.last < 4 && k > 0; this.hat.visible = this.last < 4 && k > 2; this.hat.position.y = y + (w ? 1.19 : 0.02); this.hat.position.x = this.parts[0].position.x + (w ? 0.02 : 0.12);
    // every winter he comes back with a slightly different face
    this.parts[2].rotation.y = 0.25 * Math.sin(this.play.ever.length * 2.3 + this.ctx.time); this.parts[2].rotation.z = 0.10 * Math.sin(this.ctx.time * 3.1);
    if (pop) { const m = this.parts[Math.max(0, k - 1)] ?? this.parts[0], t = k === 3 ? this.hat : m; void this.ctx.tween(0.35, (q) => t.scale.setScalar(0.4 + 0.6 * q), ease.back); }
  }
}

// ───────────────────────────────────────────────────────────── one foot in winter

const TIPS: readonly (readonly [string, V3, number])[] = [['c18', [1, 0, 0.27], 0.62], ['c20', [1.03, 0, 0.45], 0.85], ['c23', [0.98, 0, 0.70], 0.7]];
/** She stands on a border: one end of her scarf freezes, and the other one does not care. */
export class Border {
  private readonly ice: Mesh[];
  private k = 0;
  private held = 0;
  constructor(readonly ctx: SceneCtx, readonly play: Play) {
    const g = new Geo(7); g.lathe([[0, 0.05], [0.040, 0.01], [0.032, -0.12], [0.016, -0.22], [0, -0.32]], { sides: 7, kind: 'glass', color: '#d5ebfa', word: 63, line: 'normal' }); const m = ctx.prop(g, { shadow: false }); this.ice = [m, ...[1, 2].map(() => { const q = m.clone(); m.parent!.add(q); return q; })]; for (const q of this.ice) q.visible = false;
    ctx.onUpdate((dt) => this.update(dt));
  }
  private update(dt: number): void {
    const p = this.ctx.player as Courier, sea = this.play.p.sea, x = p.pos.x, y = p.pos.y, z = p.pos.z; let on = false;
    if (!p.walking) { const a = sea.here(x - 0.8, y, z), b = sea.here(x + 0.8, y, z); on = a !== b && (a === 3 || b === 3) && a < 4 && b < 4; }
    this.held = on ? this.held + dt : 0; const was = this.k, want = on && (was > 0 || this.held > 1.2);
    if (!want && !was) return;
    this.k = want ? Math.min(1, was + dt * 1.6) : Math.max(0, was - dt * 5);
    if (want && !was) { audio.sfx('freeze', { gain: 0.3, pitch: 7 }); this.play.g.fox.look(p); if (!this.play.g.is('border')) { this.play.g.mark('border'); audio.cue('secret'); void p.play('shiver'); } }
    if (!want && was === 1) audio.sfx('plip');
    for (let i = 0; i < 3; i++) { const m = this.ice[i], t = TIPS[i]; p.scarf.point(t[0], t[1], m.position); m.visible = this.k > 0; m.scale.setScalar(Math.max(0.01, this.k * t[2])); m.rotation.z = 0.10 * Math.sin(this.ctx.time * 2.1 + i); }
  }
}

// ───────────────────────────────────────────────────────────── the last quiet minute

/** She is up. The screen folds open, she sits down, and somebody comes close. Not that close. She can go whenever she likes. */
export async function evening(ctx: SceneCtx, play: Play): Promise<void> {
  const p = ctx.player as Courier, f = play.g.fox, S = AT.screen, seat: V3 = [S[0] - 0.55, TOP, S[2] + 0.85], gone = () => ctx.gone || play.over;
  const still = () => !gone() && !p.walking && Math.hypot(p.pos.x - seat[0], p.pos.z - seat[2]) < 0.8, pause = async (s: number) => { await ctx.wait(s); return still(); };
  void ctx.cam.play('top', 3.2); await play.unfold(); if (gone()) return;
  if (!(await p.walkTo(seat, { face: 0.25 })) || !(await pause(0.3))) return;
  p.settle('sit'); void ctx.cam.play('two', 9); // slowly closer, while nothing happens
  void (async () => {
    void f.sit([seat[0] + 1.15, TOP, seat[2] + 0.05], { look: p }); if (!(await pause(2.6))) return;
    void f.body.play('sniff'); void play.g.tell('fox.hand4'); if (!(await pause(1.4))) return;
    p.lookAt(f.body); void p.play('hands'); if (!(await pause(1.1))) return; await f.shy(); if (!(await pause(1.6))) return;
    void play.g.tell('s41.touch1'); if (!(await pause(3.6))) return; void play.g.tell('s41.touch2'); f.look(p); if (!(await pause(3))) return; p.lookAt(null);
    void f.sit([S[0] + 0.35, TOP, S[2] - 0.55], { look: p }); // it knows the way. It would never say so
  })();
  await ctx.until(() => !still()); if (!gone()) { p.lookAt(null); void ctx.cam.play('top', 1.8); }
}
