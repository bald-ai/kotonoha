/**
 * I-4, the great brush. She has looked down through the kite: two strokes are missing in the field. Now her pointer is the brush, and far below somebody very
 * small runs along under it with a plough and throws up the earth. Strokes 3 and 4 of 田.
 *
 *   await new Furrows(ctx, …).draw(hooks)      resolves when both paths lie there
 *
 * The rules are those of the writing sheet (docs/INK.md): press and draw, lenient, nothing can go wrong. The plough stands at the beginning of the stroke and
 * runs after the brush as fast as boots go. Space or Enter: it runs by itself. Esc: it is done at once. While nobody draws, a light shows the way.
 */
import { Mesh, PlaneGeometry, Vector3, type IUniform } from 'three';
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import type { SceneCtx } from '../core/scene';
import { fxMaterial, worldMaterial } from '../core/materials';
import { fx } from '../fx';
import { game } from '../game';
import { ink } from '../ink/app';
import { Fude } from '../ink/fude';
import { Geo, clamp, lerp, type V2 } from '../kit/geo';
import { NEW, bank, type Words } from './a1s4.land';
import { Y, over } from './a1s4.plan';

const EARTH = '#8d6238', GRASS = '#dcb264', o3 = new Vector3(), d3 = new Vector3();

/** The brush of the writing sheet, fourteen metres long. Its hairs are as broad as the bank that the plough throws up. */
class GreatBrush {
  private readonly f = new Fude(); private x = 0; private z = 0; private on = 0; private lift = 1.2; private press = 0; private static readonly S = 12.5;
  constructor(ctx: SceneCtx) {
    this.f.lean.value.set(0.80, -0.74, 0, 0); this.f.opacity = 0; ctx.own({ dispose: () => this.f.dispose() });
    for (const m of [this.f.shadow, this.f.mesh]) { m.rotation.x = -Math.PI / 2; m.scale.setScalar(GreatBrush.S); m.position.y = Y.bank + 0.3; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.updateMatrix(); m.matrixWorld.copy(m.matrix); ctx.mesh(m, 'fx'); }
  }
  /** Where its tip is. After a pause it starts there at once. */
  at(x: number, z: number): void { this.x = x; this.z = z; }
  update(dt: number, x: number, z: number, down: boolean, want: number): void {
    const { f } = this, S = GreatBrush.S, k = 1 - Math.exp(-dt / (down ? 0.045 : 0.09)), dx = (x - this.x) * k, dz = (z - this.z) * k, v = Math.hypot(dx, dz) || 1, go = Math.min(1, v / Math.max(dt, 0.004) / 9); this.x += dx; this.z += dz;
    this.on += (want - this.on) * Math.min(1, dt * 9); this.lift += ((down ? 0 : want ? 0.5 : 1.5) - this.lift) * Math.min(1, dt * (down ? 26 : 9)); this.press += ((down ? 0.85 : 0) - this.press) * Math.min(1, dt * 16);
    const l = f.lean.value, d = Math.min(1, dt * 11); l.x += (0.80 + (dx / v) * go * 0.12 - l.x) * d; l.y += (-0.74 - (dz / v) * go * 0.10 - l.y) * d; l.z += ((down ? (-dx / v) * 0.05 * go : 0) - l.z) * d; l.w += ((down ? (dz / v) * 0.05 * go : 0) - l.w) * d;
    f.tip.value.set(this.x / S, -this.z / S, this.lift, this.press); f.opacity = this.on < 0.01 ? 0 : this.on;
  }
}

export class Furrows {
  private readonly brush: GreatBrush;
  /** The two new banks. 0 = not there, 1 = whole. */
  private readonly k: readonly [IUniform<number>, IUniform<number>] = [{ value: 0 }, { value: 0 }];
  readonly meshes: readonly Mesh[];
  private readonly guide: Mesh; private readonly g: { uK: IUniform<Float32Array> };
  private readonly line: readonly (readonly V2[])[] = NEW; private readonly len: readonly number[];
  constructor(readonly ctx: SceneCtx, w: Words) {
    this.len = NEW.map((l) => l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0));
    this.meshes = NEW.map((l, i) => {
      const g = ctx.geo(61 + i); bank(g, l, 0.44, Y.ridge, -0.04, { color: EARTH, grass: GRASS, word: w.field, seed: 11 + i, round: 0.3 });
      const m = ctx.prop(g, { material: ctx.own(worldMaterial({ head: 'uniform float uK;', uniforms: { uK: this.k[i] }, vert: 'wp.y -= .42 * smoothstep(uK - .07, uK + .01, uv.x);', surface: 'if (vUv.x > uK) discard;' })), shadow: false });
      m.visible = false; return m;
    });
    this.brush = new GreatBrush(ctx);
    // ── the way to go: a pale red stroke, and a light that runs along it
    const g = new Geo(63); for (const [i, l] of NEW.entries()) g.ribbon(l.map((p) => [p[0], Y.bank + 0.15, p[1]] as const), 0.62, { double: false, color: '#c4512d' }).paint({ shade: i ? 1 : 0 });
    const uK = { value: new Float32Array([0, 0, 0, 0]) }; this.g = { uK }; const L = this.len;
    this.guide = ctx.mesh(new Mesh(g.bake(), ctx.own(fxMaterial(/* glsl */ `precision highp float; in vec3 position; in vec4 color; in vec2 uv; uniform mat4 viewMatrix, projectionMatrix; out vec2 vP; flat out float vI; void main() { vP = uv; vI = color.a; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
      /* glsl */ `precision highp float; in vec2 vP; flat in float vI; uniform vec4 uK; uniform float uTime; layout(location = 0) out vec4 o; // which stroke, how far, how clear
void main() { if (abs(vI - uK.x) > .5) discard; float L = vI > .5 ? ${L[1].toFixed(2)} : ${L[0].toFixed(2)}, s = vP.x / L, e = abs(vP.y - .5) * 2., edge = smoothstep(1., .72, e + .10 * sin(vP.x * 3.1) + .06 * sin(vP.x * 8.3)) * smoothstep(-.02, .02, s) * smoothstep(1.02, .97, s), run = fract(uTime * .42) * 1.5 - .15, lit = exp(-pow((s - run) * 7., 2.));
  float a = edge * uK.z * step(uK.y, s) * (.40 + .55 * lit); vec3 c = mix(vec3(.80, .27, .14), vec3(1., .82, .50), lit * .7); o = vec4(c * a, a); }`, { uK, uTime: game.app ? (UT ??= timeOf(ctx)) : timeOf(ctx) }))), 'fx');
    this.guide.visible = false; this.guide.frustumCulled = false;
  }
  /** After a reload: both are there. */
  set(k: number): void { this.k[0].value = this.k[1].value = k; for (const m of this.meshes) m.visible = k > 0; }
  /** Where stroke n is after a share k of its length, and which way it goes there. */
  at(n: number, k: number, out: { x: number; z: number; yaw: number }): typeof out { const l = this.line[n], f = clamp(k, 0, 0.99999) * (l.length - 1), i = Math.floor(f), a = l[i], b = l[i + 1]; out.x = lerp(a[0], b[0], f - i); out.z = lerp(a[1], b[1], f - i); out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return out; }

  /**
   * The writing moment. `step` puts her and the plough where they are now, `begun(n)` when stroke n waits for its first touch, `done(n)` when it is ready.
   * With "leave it to the fox" in the settings it draws by itself.
   */
  async draw(h: { move: (n: number, k: number, speed: number) => void; begun?: (n: number) => void; done?: (n: number) => void | Promise<void> }): Promise<void> {
    const { ctx } = this, app = ctx.app, unlock = app.input.lock('write'), c = app.canvas, F = this.g.uK.value;
    let down = false, auto = game.prefs.brush === 'skip', rush = false, px = -1, py = -1; const tip = { x: 0, z: 0, yaw: 0 }, old = c.style.cursor; this.at(0, 0, tip); this.brush.at(tip.x + 2.4, tip.z + 1.6); let shown = 1; const paint = ctx.onUpdate((dt) => { if (c.style.cursor !== 'none' && shown) c.style.cursor = 'none'; this.brush.update(dt, tip.x, tip.z, down || auto || rush, shown); });
    const at = (e: PointerEvent): void => { const r = c.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; if (this.ground(px, py)) { tip.x = o3.x; tip.z = o3.z; } };
    // How far her hand has been. She pulls slower than a hand draws, and she goes on to there, also when it has let go long ago (Bára, 31: "It stopped. Did I do it wrong?"). One jump is less than half a furrow: it is a line, not a click.
    let nth = 0, far1 = 0, reach = 0; const seen = (): void => { const t = this.under(nth, px, py), r = Math.max(far1, reach); if (t > r - 0.12) reach = Math.max(r, Math.min(t, r + 0.45)); };
    const press = (e: PointerEvent): void => { e.preventDefault(); e.stopImmediatePropagation(); if (e.button > 0) return; at(e); down = true; seen(); }, move = (e: PointerEvent): void => { e.stopImmediatePropagation(); if (!auto && !rush) { at(e); if (down) seen(); } }, up = (e: PointerEvent): void => { e.stopImmediatePropagation(); down = false; };
    const key = (e: KeyboardEvent): void => { const w = e.key === ' ' || e.key === 'Enter', x = e.key === 'Escape'; if (!w && !x) return; e.preventDefault(); e.stopImmediatePropagation(); if (x) { if (e.type === 'keydown') rush = true; } else auto = e.type === 'keydown' || game.prefs.brush === 'skip'; };
    const o = { capture: true, passive: false }, on = (f: 'addEventListener' | 'removeEventListener'): void => { c[f]('pointerdown', press as EventListener, o); c[f]('pointermove', move as EventListener, o); c[f]('pointerup', up as EventListener, o); c[f]('pointercancel', up as EventListener, o); window[f]('keydown', key as EventListener, o); window[f]('keyup', key as EventListener, o); /* o, not true: Node forgets to take a listener off again otherwise (tools/dry.mjs) */ };
    on('addEventListener'); let over = false; const end = (): void => { if (over) return; over = true; on('removeEventListener'); unlock(); this.guide.visible = false; audio.brush(0); c.style.cursor = old; shown = 0; ctx.after(0.6, paint); }; ctx.own({ dispose: end });
    // what is left of the stroke, as points on the screen: tools/player.mjs plays without keys, too
    app.report('brush', () => { if (over || ctx.gone) return null; const l = this.line[nth], s = { x: 0, y: 0 }, out: number[] = []; for (let i = Math.floor(far1 * (l.length - 1)); i < l.length; i += i + 3 < l.length || i === l.length - 1 ? 3 : l.length - 1 - i) { ctx.cam.project(l[i][0], Y.bank, l[i][1], s); out.push(s.x, s.y); } return out; });
    try {
      for (let n = 0; n < 2; n++) {
        nth = n; far1 = reach = 0;
        let k = 0, v = 0, idle = 0, sound = 0, kind = false; /* kind: nobody has touched it for a long time, so it is done for her (like the writing leaf, src/ink/pad.ts) */ const L = this.len[n], u = this.k[n], m = this.meshes[n]; u.value = 0; m.visible = true; F[0] = n; F[1] = 0; this.guide.visible = true; h.begun?.(n); h.move(n, 0, 0);
        const off = ctx.onUpdate((dt) => {
          if (dt <= 0 || k >= 1) return;
          if (down) kind = false; else if (idle > 26) kind = true;
          let goal = k; if (auto || rush || kind) goal = 1; else { if (down) seen(); goal = Math.max(k, reach); }
          idle = goal > k ? 0 : idle + dt; const far = (goal - k) * L, want = rush ? 40 : Math.min(auto || kind ? 6.5 : 11, far * 9); v += (want - v) * Math.min(1, dt * (want > v ? 7 : 12));
          k = Math.min(1, k + (v * dt) / L); if (k > 0.94 && (down || auto || rush || idle > 0.3)) k = Math.min(1, k + dt * 0.5);
          if (auto || rush || kind) this.at(n, k, tip); far1 = k;
          u.value = k * 1.0001; F[1] = k; F[2] += ((idle > 0.25 || k < 0.01 ? 1 : 0.55) - F[2]) * Math.min(1, dt * 6); h.move(n, k, v);
          audio.brush(Math.min(1, v / 9), (px / Math.max(1, app.width) - 0.5) * 0.6); sound -= v * dt; if (sound < 0 && v > 0.6) { sound = 1.1; audio.sfx('dig', { gain: 0.32, pitch: -3 + (k * 10) % 5 }); }
        });
        await ctx.until(() => k >= 1); off(); audio.brush(0); audio.sfx('inkdrop', { pitch: n * 3 }); this.guide.visible = false; await h.done?.(n); if (ctx.gone) return;
      }
    } finally { end(); }
  }
  /** What the pointer is over, down there: o3. */
  private ground(x: number, y: number): boolean { this.ctx.cam.ray(x, y, o3, d3); if (d3.y > -0.05) return false; o3.addScaledVector(d3, (Y.bank - o3.y) / d3.y); return true; }
  /** The place on stroke n nearest to the pointer, or -1 when it is nowhere near. */
  private under(n: number, x: number, y: number): number {
    if (x < 0 || !this.ground(x, y)) return -1; const gx = o3.x, gz = o3.z, l = this.line[n]; let best = 1e9, at = -1;
    for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], ux = b[0] - a[0], uz = b[1] - a[1], q = clamp(((gx - a[0]) * ux + (gz - a[1]) * uz) / (ux * ux + uz * uz), 0, 1), e = (gx - a[0] - ux * q) ** 2 + (gz - a[1] - uz * q) ** 2; if (e < best) { best = e; at = (i + q) / (l.length - 1); } }
    return best < 3.2 * 3.2 ? at : -1;
  }
}
let UT: IUniform<number> | null = null;
/** Time for a shader that is not one of the shared ones. */
function timeOf(ctx: SceneCtx): IUniform<number> { const u = { value: 0 }; ctx.onUpdate((dt) => { u.value += dt; }); return u; }

/**
 * What one sees through the paper of the kite: its two bamboo sides at the edges of the picture, thin bones across, washi over everything between, and 男
 * itself, pale, exactly on the valley.
 */
export class Through {
  private readonly pane: Mesh; private readonly u: IUniform<Float32Array>; private readonly sign: ReturnType<typeof ink.signs>; private want = 0; private now = 0;
  /** How clearly the painted sign stands over the valley, 0..1. */
  pale = 0.30;
  constructor(readonly ctx: SceneCtx) {
    this.u = { value: new Float32Array([0, 0, 16 / 9, 0]) };
    this.pane = ctx.mesh(new Mesh(new PlaneGeometry(2, 2), ctx.own(fxMaterial('precision highp float; in vec3 position; out vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', /* glsl */ `precision highp float; in vec2 vP; uniform vec4 uP; layout(location = 0) out vec4 o; // on, sway, aspect, half width of the paper in half heights
float rod(float d, float w) { return smoothstep(w, w * .55, abs(d)); }
void main() { vec2 p = vec2(vP.x * uP.z, vP.y); p.x += uP.y * .02 * (1. + p.y); float w = uP.w, in_ = smoothstep(w + .004, w - .004, abs(p.x));
  float f = .5 + .5 * sin(p.x * 140. + sin(p.y * 9.) * 3.), h = .5 + .5 * sin(p.y * 90. + sin(p.x * 7.) * 4.), wash = in_ * (.13 + .035 * f * h);
  vec4 c = vec4(vec3(.985, .945, .84) * wash, wash); float bone = max(rod(p.x - w, .030), rod(p.x + w, .030)), thin = max(rod(p.x * .985 + p.y * w * .82, .010), rod(p.x * .985 - p.y * w * .82, .010)) * in_ * .16;
  vec3 b = mix(vec3(.66, .50, .25), vec3(.90, .76, .46), smoothstep(-.03, .02, min(abs(p.x - w), abs(p.x + w)) - .012)); float knot = smoothstep(.012, .004, abs(abs(p.y - .1) - .52)); b *= 1. - .45 * knot;
  c = mix(c, vec4(vec3(.45, .36, .22), 1.), thin); c = mix(c, vec4(b, 1.), bone); float shade = in_ * smoothstep(.16, .0, w - abs(p.x)) * .16; c.rgb *= 1. - shade; c.a = max(c.a, shade); o = c * uP.x; }`, { uP: this.u }))), 'fx');
    this.pane.frustumCulled = false; this.pane.visible = false;
    this.sign = ink.signs(ctx, 1, { big: true }); const o = over(2.2); this.sign.add('男', { position: o.at, size: o.size, rotation: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2], opacity: 0, color: [0.13, 0.11, 0.14], style: 'ink' });
  }
  show(on: boolean): void { this.want = on ? 1 : 0; }
  private pale0 = -1;
  update(dt: number): void {
    this.now += (this.want - this.now) * Math.min(1, dt * (this.want ? 3.2 : 9)); if (Math.abs(this.want - this.now) < 0.004) this.now = this.want;
    const a = this.u.value, c = this.ctx.app; a[0] = this.now; a[1] = Math.sin(this.ctx.time * 0.8); a[2] = c.width / c.height; a[3] = 1.52; const v = this.now > 0.01; if (this.pane.visible !== v) this.pane.visible = v;
    const s = this.now * this.pale; if (Math.abs(s - this.pale0) > 0.002) { this.pale0 = s; this.sign.setOpacity(0, s); }
  }
}

/** A breath of mist that stands still in the air for a moment: something pale to write on. */
export class Mist {
  private readonly mesh: Mesh; private readonly u = { value: new Float32Array([0, 0, 0, 1]) }; private readonly k = { value: new Float32Array([0, 0]) };
  constructor(readonly ctx: SceneCtx) {
    const m = (this.mesh = ctx.mesh(new Mesh(new PlaneGeometry(2, 2), ctx.own(fxMaterial('precision highp float; in vec3 position; uniform vec4 uM; uniform mat4 viewMatrix, projectionMatrix; out vec2 vP; void main() { vP = position.xy; vec4 c = viewMatrix * vec4(uM.xyz, 1.); c.xy += position.xy * uM.w * vec2(1.35, .82); gl_Position = projectionMatrix * c; }', /* glsl */ `precision highp float; in vec2 vP; uniform vec2 uA; layout(location = 0) out vec4 o;
void main() { float a = atan(vP.y, vP.x), r = length(vP) * (1. + .07 * sin(a * 3. + uA.y * .5) + .05 * sin(a * 7. - uA.y * .35) + .03 * sin(a * 13.)), k = smoothstep(1., .55, r) * uA.x; k = clamp(k * 1.25, 0., 1.) * .90; o = vec4(vec3(1., .975, .915) * k, k); }`, { uM: this.u, uA: this.k }))), 'fx'));
    m.frustumCulled = false; m.visible = false;
  }
  async at(p: readonly [number, number, number], size: number, seconds: number): Promise<void> { const { u, k, mesh, ctx } = this, a = u.value; a[0] = p[0]; a[1] = p[1]; a[2] = p[2]; a[3] = size * 0.5; mesh.visible = true; await ctx.tween(seconds, (t) => { k.value[1] = t * seconds; k.value[0] = Math.min(1, t * seconds / 0.7, (1 - t) * seconds / 0.9); }, (t) => t); mesh.visible = false; }
}
/** Earth flies where the plough goes. */
export function soil(x: number, z: number, yaw: number, speed: number): void {
  const s = Math.min(1, speed / 7), R = fx.rnd; for (let i = 0; i < 2; i++) { const side = i ? 1 : -1, a = yaw + Math.PI / 2 * side + (R() - 0.5) * 0.9, v = 1.1 + 1.6 * R() * s; fx.blobs.add(x, Y.ridge, z, Math.sin(a) * v, 1.6 + 1.8 * R(), Math.cos(a) * v, { color: R() < 0.5 ? '#7a5233' : '#a07048', kind: 'matte', size: 0.07 + 0.08 * R(), pull: 9, life: 0.55 + 0.25 * R(), from: 1, to: 0.6, floor: Y.mud + 0.05 }, R(), 0); }
}
/** She pulls: the end of her scarf is tied to the plough. */
export function harness(her: Courier, on: boolean, back: { x: number; z: number }): void { if (on) { her.scarf.mood = 'flag'; her.scarf.pull[0] = back.x; her.scarf.pull[1] = -0.35; her.scarf.pull[2] = back.z; } else her.scarf.mood = 'free'; }
