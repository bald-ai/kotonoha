/**
 * IV-4, home (docs/STORY.md §1.6, 6; docs/acts/act4.md §4.8). A window. Snow behind it, and far away the mountain with every lamp lit. Two cups. One red
 * scarf round both: it is exactly long enough. The fox, covered in handwriting, sleeps on the loose end.
 *
 * The last picture of the game, and from then on the first one, every time she opens it. Nothing here asks for anything.
 * Measure: 1 unit = 6 cm. The picture is 16 x 9 units, about a metre of window sill.
 */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { Fox } from '../chars';
import { RED } from '../chars/scarf';
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { worldMaterial } from '../core/materials';
import { str } from '../game/strings';
import { ink as brush } from '../ink/app';
import { CH_ALWAYS, Geo, lerp, noise2, smoothstep, type V3 } from '../kit/geo';
import { writeOn } from './a4s4.foxink';
import { gift, toHer } from './a4s4.gift';
import { layoutLetter } from './a4s4.layout';
import { Night, Snow, hideUniforms, lightMaterial, stage } from './a4s4.night';
import { LetterInk } from './a4s4.page';
import { here, last } from './a4s4.state';
import { Overlay } from './a4s4.ui';
import { herWords } from './a4s4.words';
import { mountain } from './prologue.set';
import { BufferAttribute, InstancedBufferGeometry } from 'three';
import { U } from '../core/materials';

const CUPS: { x: number; z: number; r: number; h: number; glaze: string; foot: string; line: string }[] = [
  { x: -4.35, z: -0.15, r: 0.80, h: 1.72, glaze: '#efe3c8', foot: '#b9855a', line: '#8d4a33' },
  { x: -1.95, z: 0.05, r: 0.88, h: 1.56, glaze: '#3d5878', foot: '#7c5236', line: '#d9b36a' },
];
const FOX: V3 = [3.55, 0.16, 0.25];
/** How the far world is laid behind the glass: the mountain of the prologue, moved and pulled up a little. */
const FAR = { x: 2.0, y: -2.7, z: -24, k: 0.80, up: 1.16 };
const far = (x: number, y: number, z: number): V3 => [(x - 9.2) * FAR.k + FAR.x, y * FAR.k * FAR.up + FAR.y, z * FAR.k + FAR.z];

export default defineScene({
  id: 'a4s4-home', base: 'manual',
  mood: { ...MOODS.snowNight, snow: 0, snowfall: 0, disc: 0, horizon: -0.4, wind: 0.12, skyLow: '#3b5486', skyHigh: '#142250', fog: '#4c66a0', fogNear: 50, fogFar: 230, mist: 0.2, light: '#c99a68', shade: '#1b2138', sunYaw: -46, sunPitch: 30, margin: 9 },
  shots: { main: { look: [0, 2.72, 0], yaw: 0, pitch: 7.5, fov: 25, frame: [16, 9], parallax: 0.25 }, near: { look: [-0.4, 1.7, 0], yaw: 0, pitch: 10, fov: 25, frame: [10.4, 5.85], parallax: 0.25 }, tree: { look: [2, 8.2, -100], yaw: 0, pitch: 2, fov: 7, frame: [30, 17], parallax: 0.1 } },
  spawns: { sill: { at: [0, -60, 0] } },
  async build(ctx) {
    ctx.reveal.set(0, 1);
    outside(ctx); await ctx.breathe();
    const tree = new Night(ctx, { only: true, at: [...far(9.2, 28.6, -100)] as V3, size: 0.40, capacity: 180 });
    const [tx, ty, tz] = far(9.2, 27.7, -100); tree.at = [tx, ty + 7.1 * 0.40, tz + 2]; void tree; await ctx.breathe();
    const words = herWords(178); await tree.warm(words.map((w) => w.text), () => ctx.breathe());
    for (const w of words) tree.rise(w.text, [0, 0, 0], -1000, 1); tree.set({ tree: 1, feast: 1, light: 1 });
    new Snow(ctx, { from: [-22, -4, -46], to: [22, 14, -4.5], n: 380, size: 0.10 });
    room(ctx); await ctx.breathe(); cups(ctx); scarf(ctx); await ctx.breathe();
    const g = gift(), page = new LetterInk(layoutLetter(g)); await page.paint(() => ctx.breathe()); ctx.own(page);
    const fox = new Fox(); fox.scale = 7.6; ctx.actor(fox, FOX, -0.75); fox.settle('sleep'); const w = writeOn(ctx, fox, page, 0.034); w.outside = 1;
    envelope(ctx, toHer(g).glyphs.map((q) => q.char)); steam(ctx);
    ctx.light([-9.5, 2.6, 6], { r: 5, color: '#ffb455' });
    (ctx as unknown as { fox: Fox }).fox = fox;
  },
  async start(ctx) {
    ctx.player.visible = false; here(ctx, 'a4s4-home', 'home');
    const over = new Overlay(ctx); ctx.app.input.lock('cutscene'); ctx.own({ dispose: () => { /* the lock goes with the scene */ } });
    audio.scene('credits'); audio.loop('clock', 0.7); audio.loop('snow', 0.8);
    await ctx.opened;
    if (last.phase === 'window') { await ctx.wait(1.5); await over.narrate(str('end.1')); await ctx.wait(3); await over.narrate(str('end.2'), 5); last.phase = 'home'; }
  },
});

// ───────────────────────────────────────── behind the glass
function outside(ctx: SceneCtx): void {
  const m = ctx.geo(4), SNOW = '#eef3fb';
  m.sheet(110, 70, (u, v) => { const z = lerp(-30, -122, Math.pow(v, 0.9)), x = 9.2 + lerp(-1, 1, u) * lerp(52, 92, v); return far(x, Math.max(-3, mountain(x, z)) + 0.35 * noise2(x * 0.2, z * 0.16, 3), z); }, { kind: 'rock', color: '#31518c', line: 'thin' })
    .tint((x, y, z) => { const a = Math.atan2(z + 104, x - FAR.x), top = far(0, 28.2, 0)[1], low = top * (0.52 + 0.12 * noise2(a * 9, 2) + 0.06 * noise2(a * 23, 5)), n = noise2(x * 0.2, z * 0.14, 6); return y > low - n * 1.6 ? SNOW : y < 1.6 + n ? '#8fa9d6' : y < 5 + n * 2 ? '#3f659f' : '#2b4884'; });
  ctx.add(m, { shadow: false });
  // the village under it: roofs like pillows, a few windows still lit
  const g = ctx.geo(6);
  const roof = (x: number, z: number, w: number, h: number, yaw: number, lit: boolean): void => { const y = -4.3 + 0.012 * (-24 - z) * 6; g.group(() => {
    g.plate([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.36], [0, h], [-w / 2, h * 0.36]], w * 1.1, { color: '#3b2f3c', kind: 'wood', shade: 0.6 });
    g.plate([[-w * 0.62, h * 0.30], [0, h * 1.10], [w * 0.62, h * 0.30], [w * 0.62, h * 0.52], [0, h * 1.36], [-w * 0.62, h * 0.52]], w * 1.35, { color: SNOW, kind: 'snow', bevel: 0.1 });
    if (lit) g.box(w * 0.26, h * 0.22, 0.1, { color: '#ffd487', kind: 'emissive' }).move(w * 0.10, h * 0.12, w * 0.56);
  }).rotY(yaw).move(x, y, z); if (lit) ctx.light([x + w * 0.1, y + h * 0.24, z + w * 0.7], { r: w * 0.62, color: '#ffb050' }); };
  for (const [x, z, w, h, a, l] of [[-9.5, -21, 5.2, 4.6, 0.5, 1], [-3.8, -27, 4.6, 4.2, 0.2, 1], [1.9, -30, 4.2, 3.6, -0.15, 0], [7.0, -25, 5.0, 4.4, -0.35, 1], [12.4, -21, 5.6, 4.8, -0.6, 0], [-14.8, -29, 5, 4.4, 0.5, 0], [16.6, -30, 5, 4.4, -0.5, 1]] as const) roof(x, z, w, h, a, !!l);
  g.sheet(30, 8, (u, v) => { const x = lerp(-30, 30, u), z = lerp(-9, -34, v); return [x, -4.9 + v * 1.4 + 0.5 * noise2(x * 0.14, z * 0.1, 4), z]; }, { kind: 'snow', color: SNOW });
  ctx.add(g, { shadow: false });
  // every lamp on the way up is lit: her way
  const way: V3[] = []; for (let i = 0; i < 15; i++) { const t = i / 14, x = 9.2 + Math.sin(t * 13 + 0.6) * 7.5 * (1 - t) - 2 * (1 - t), z = lerp(-38, -98, Math.pow(t, 0.8)); way.push(far(x, mountain(x, z) + 0.9, z)); }
  const l = ctx.geo(8); way.forEach((p, i) => { l.ico(0.20 + 0.05 * (1 - i / 14), 1, { color: '#ffe2a0', kind: 'emissive', line: 'thin', id: 0 }).move(p[0], p[1], p[2]); ctx.light([p[0], p[1], p[2] + 0.8], { r: lerp(2.0, 1.4, i / 14), color: '#ffb455' }); }); ctx.add(l, { shadow: false });
}

// ───────────────────────────────────────── this side of it
function room(ctx: SceneCtx): void {
  const g = ctx.geo(11), WOOD = '#8a5a3a', DARK = '#4a2f26', SNOW = '#f4f7fd';
  // the sill: one old plank, rounded by many elbows
  g.group(() => { g.box(20, 0.62, 4.3, { color: WOOD, kind: 'wood', bevel: 0.13 }).cuts(14, 'x').jitter(0.02).move(0, -0.62, 0.05); }, { oneId: true });
  g.box(20, 0.34, 0.5, { color: DARK, kind: 'wood', bevel: 0.05 }).move(0, -0.98, 1.7); g.box(20, 6, 0.3, { color: '#2a1d22', kind: 'matte', shade: 0.4 }).move(0, -7.1, 1.35);
  // frame: posts, a transom high up, one slender bar
  const post = (x: number, w: number, d: number): void => { g.box(w, 11, d, { color: DARK, kind: 'wood', bevel: 0.07, shade: 0.85 }).move(x, -0.05, -2.35); };
  post(-7.55, 0.85, 1.0); post(7.55, 0.85, 1.0); post(-5.25, 0.26, 0.5); post(5.6, 0.26, 0.5);
  g.box(16, 0.24, 0.46, { color: DARK, kind: 'wood', bevel: 0.05 }).move(0, 6.15, -2.35); g.box(16.2, 0.42, 1.0, { color: DARK, kind: 'wood', bevel: 0.06 }).move(0, -0.06, -2.3);
  for (const s of [-1, 1]) g.box(6, 14, 1.4, { color: '#241a22', kind: 'matte', shade: 0.35 }).move(s * 10.9, -2, -1.7);
  ctx.add(g);
  // snow lying against the glass outside, higher in the corners
  const s = ctx.geo(12);
  s.sheet(60, 8, (u, v) => { const x = lerp(-7.6, 7.6, u), c = Math.pow(Math.abs(x) / 7.6, 3), h = 0.42 + 0.75 * c + 0.20 * noise2(x * 0.7, 1, 4) + 0.10 * noise2(x * 2.1, 5, 4); return [x, 0.1 + h * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5), -2.75 - v * 1.5]; }, { kind: 'snow', color: SNOW });
  ctx.add(s, { shadow: false });
}
function cups(ctx: SceneCtx): void {
  for (const [i, c] of CUPS.entries()) {
    const g = ctx.geo(20 + i); g.group(() => {
      g.lathe([[0, 0], [c.r * 0.62, 0], [c.r * 0.64, 0.10], [c.r * 0.80, 0.24], [c.r * 0.97, 0.62], [c.r, 1.0], [c.r * 0.985, c.h], [c.r * 0.93, c.h + 0.035], [c.r * 0.87, c.h - 0.02], [c.r * 0.86, c.h - 0.22], [0, c.h - 0.22]], { sides: 32, color: c.glaze, kind: 'stone', crease: 50 })
        .tint((x, y, z) => { const a = Math.atan2(x, z), drip = 0.42 + 0.10 * Math.sin(a * 3 + i * 2) + 0.05 * Math.sin(a * 7); return y < 0.12 || y < drip - 0.1 ? c.foot : y > c.h - 0.30 && Math.hypot(x, z) < c.r * 0.865 ? '#3a2118' : Math.abs(y - (c.h - 0.13)) < 0.05 ? c.line : undefined; });
    }, { oneId: true, word: CH_ALWAYS, line: 'normal' });
    const m = ctx.prop(g); m.position.set(c.x, 0, c.z); m.rotation.y = i * 1.1;
  }
}
/** Once round the first cup, once round the second, and then it lies down. */
function scarf(ctx: SceneCtx): void {
  const [a, b] = CUPS, P: number[][] = [], add = (x: number, y: number, z: number, wx: number, wy: number, wz: number, w: number, t: number) => P.push([x, y, z, wx, wy, wz, w, t]);
  const wind = (c: { x: number; z: number; r: number }, a0: number, a1: number, y0: number, y1: number, n: number): void => { for (let i = 0; i <= n; i++) { const k = i / n, q = a0 + (a1 - a0) * k, R = c.r + 0.20; add(c.x + Math.sin(q) * R, y0 + (y1 - y0) * k + 0.05 * Math.sin(q * 3), c.z + Math.cos(q) * R, 0, 1, 0, 0.74, 0.30); } };
  wind(a, -0.7, 7.2, 0.62, 0.92, 26); // round hers, crossing itself in front
  add((a.x + b.x) / 2, 0.70, 0.62, 0, 0.95, 0.1, 0.66, 0.26);
  wind(b, -0.9, 6.0, 0.60, 0.88, 24);
  add(b.x + 0.75, 0.62, 1.02, 0.15, 0.75, 0.5, 0.74, 0.22); add(b.x + 1.45, 0.24, 1.12, 0.1, 0.25, 0.95, 0.95, 0.16); add(b.x + 2.4, 0.10, 0.92, 0.12, 0.05, 1, 1.12, 0.13); add(b.x + 3.4, 0.16, 0.62, 0.2, 0.08, 1, 1.18, 0.13); add(b.x + 4.5, 0.09, 0.50, 0.05, 0, 1, 1.22, 0.12); add(b.x + 5.7, 0.09, 0.62, -0.12, 0, 1, 1.24, 0.12); add(b.x + 6.9, 0.10, 0.92, -0.42, 0, 0.9, 1.22, 0.12); add(b.x + 7.75, 0.10, 1.55, -0.86, 0, 0.5, 1.2, 0.12);
  add(b.x + 8.02, 0.05, 2.12, -1, 0, 0.12, 1.2, 0.12); add(b.x + 8.05, -0.35, 2.40, -1, 0.02, 0.04, 1.2, 0.12); add(b.x + 8.02, -1.05, 2.44, -1, 0, 0, 1.22, 0.12); add(b.x + 8.10, -1.85, 2.42, -1, 0.03, 0, 1.26, 0.12);
  const n = 190, m = P.length - 1, at = (u: number): number[] => { const f = u * m, i = Math.min(m - 1, Math.floor(f)), t = f - i, p = P[Math.max(0, i - 1)], q = P[i], r = P[i + 1], s = P[Math.min(m, i + 2)]; return q.map((_, k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t * t * t)); };
  const g = ctx.geo(30), A = new Vector3(), B = new Vector3(), W = new Vector3(), T = new Vector3(), N = new Vector3(); let along = 0; const len: number[] = [];
  for (let i = 0; i <= n; i++) { const p = at(i / n), q = at(Math.max(0, i - 1) / n); along += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); len.push(along); }
  g.sheet(n, 14, (u, v) => {
    const p = at(u), q = at(Math.min(1, u + 0.004)), o = at(Math.max(0, u - 0.004)); A.set(p[0], p[1], p[2]); T.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); W.set(p[3], p[4], p[5]).normalize(); N.crossVectors(T, W).normalize(); W.crossVectors(N, T).normalize();
    const f = v * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), e = Math.sign(c) * Math.pow(Math.abs(c), 0.62), wave = 0.05 * Math.sin(u * 160 + c * 2.4) * smoothstep(0.52, 0.6, u) * (1 - smoothstep(0.9, 1, u));
    B.copy(A).addScaledVector(W, e * p[6] * 0.5).addScaledVector(N, s * p[7] * 0.5 + wave); return [B.x, B.y, B.z];
  }, { color: RED, kind: 'cloth', word: CH_ALWAYS, closedU: false, line: 'bold' }).tint((_x, y, z) => (y < -1.30 && y > -1.62 && z > 2 ? '#f4e6cf' : undefined));
  // fringe
  const p = at(1); for (let i = 0; i < 9; i++) { const x = p[0] - p[6] * 0.5 + (i + 0.5) * (p[6] / 9); g.tube([[x, p[1] + 0.05, p[2]], [x + 0.02 * Math.sin(i * 4), p[1] - 0.22, p[2] + 0.01], [x + 0.05 * Math.sin(i * 2.7), p[1] - 0.44, p[2]]], (t) => 0.045 * (1 - t * 0.6), { sides: 5, color: RED, kind: 'cloth', word: CH_ALWAYS, line: 'thin' }); }
  const mesh = ctx.prop(g, { material: worldMaterial({ surface: 'if (kind == 5) { float r = abs(fract(uv.x * 260.) - .5) * 2.; ao *= 1. - .20 * smoothstep(.55, 1., r); }' }) }); void mesh;
}
/** It was never blank. */
function envelope(ctx: SceneCtx, chars: string[]): void {
  const g = ctx.geo(33), W = 2.9, H = 4.2, P = { kind: 'paper', word: CH_ALWAYS, line: 'normal' } as const; let m: Mesh | null = null;
  g.group(() => { g.plate([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], 0.08, { ...P, color: '#eadbb9', bevel: 0.02 }).jitter(0.02); g.plate([[-W / 2 + 0.02, H], [W / 2 - 0.02, H], [W / 2 - 0.4, H - 0.9], [0.2, H - 1.15], [-0.2, H - 1.15], [-W / 2 + 0.4, H - 0.9]], 0.03, { ...P, color: '#e2d0aa' }).move(0, 0, 0.055); }, {});
  m = ctx.prop(g); m.position.set(-6.55, 0.02, -1.35); m.rotation.set(-0.20, 0.34, 0); m.updateMatrixWorld();
  const signs = brush.signs(ctx, 12), size = Math.min(0.56, (H - 1.5) / chars.length / 1.04), v = new Vector3(), q = m.quaternion;
  chars.forEach((c, i) => { v.set(0, H - 1.42 - (i + 0.5) * size * 1.04, 0.10).applyMatrix4(m!.matrixWorld); signs.add(c, { position: [v.x, v.y, v.z], rotation: [q.x, q.y, q.z, q.w], size, color: [0.42, 0.24, 0.10] }); });
}

const STEAM_VERT = /* glsl */ `precision highp float; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; in vec3 position; in vec2 uv; in vec4 iC; out vec2 vUv; flat out float vS; void main() { vUv = uv; vS = iC.w; gl_Position = projectionMatrix * viewMatrix * vec4(position + iC.xyz, 1.); }`;
const STEAM_FRAG = /* glsl */ `precision highp float; precision highp int; in vec2 vUv; flat in float vS; out vec4 o; uniform float uTime; uniform sampler2D uNoise; uniform vec2 uPuff;
uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform float uFade; uniform mat4 projectionMatrix; float metres(float z) { return projectionMatrix[3][2] / (z * 2.0 - 1.0 + projectionMatrix[2][2]); }
void main() {
  if (metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - .05) discard; float y = vUv.y, x = vUv.x - .5, t = uTime * .13 + vS * 3.7, a = 0., k = vS < .5 ? uPuff.x : uPuff.y;
  for (int i = 0; i < 2; i++) { float s = float(i) + vS * 2., sw = (texture(uNoise, vec2(y * .30 - t, .2 + s * .23)).r - .5) * .62 * y + sin(y * 5.5 - uTime * .8 + s * 2.) * .045 * y + (float(i) - .5) * .13, w = .020 + .085 * y * y, q = (x - sw) / w, n = texture(uNoise, vec2(x * 1.3 + s, y * .8 - t * 1.5)).g; a += exp(-q * q) * (.30 + .85 * smoothstep(.35, .72, n)) + exp(-pow((abs(q) - 1.6) * 1.7, 2.)) * .22 * n * y; }
  a *= smoothstep(0., .10, y) * pow(max(1. - y, 0.), 1.15) * .36 * k; if (a < .004) discard; vec3 c = mix(vec3(1., .90, .76), vec3(.80, .88, 1.), smoothstep(.1, .8, y)); o = vec4(c * a, a * .5) * uFade;
}`;
export const PUFF = { value: [1, 1] };
function steam(ctx: SceneCtx): void {
  const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1.5, 0, 0, 1.5, 0, 0, 1.5, 5.2, 0, -1.5, 5.2, 0]), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const c = CUPS; g.setAttribute('iC', new InstancedAttr(new Float32Array([c[0].x, c[0].h - 0.15, c[0].z, 0, c[1].x, c[1].h - 0.15, c[1].z, 1]), 4)); g.instanceCount = 2;
  stage(ctx, new MeshOf(g, lightMaterial(STEAM_VERT, STEAM_FRAG, { ...hideUniforms(ctx), uTime: U.uTime, uNoise: U.uNoise, uPuff: PUFF })));
}
import { InstancedBufferAttribute as InstancedAttr, Mesh as MeshOf } from 'three';
void Geo;
