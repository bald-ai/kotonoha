/**
 * This side of the last window: an old plank, a frame, two cups, one red scarf round both of them, a candle, an orange, the envelope with her name.
 * Measure: 1 unit = 6 cm. The light is painted into the surfaces (ROOM): a candle and a warm room in front, the blue night behind.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector3, type RawShaderMaterial } from 'three';
import { RED } from '../chars/scarf';
import type { SceneCtx } from '../core/scene';
import { U, worldMaterial } from '../core/materials';
import { ink as brush } from '../ink/app';
import { CH_ALWAYS, clamp, curve, lerp, noise2, smoothstep, type Geo, type V3 } from '../kit/geo';
import { hideUniforms, lightMaterial, stage } from './a4s4.night';

export const CUPS = [
  { x: -3.10, z: 0.05, r: 0.86, h: 1.98, turn: -1.95, sign: '言', glaze: '#f1e4c8', foot: '#b98a60', line: '#a8492f', ink: [0.45, 0.14, 0.09] as V3 },
  { x: -1.08, z: 0.20, r: 0.90, h: 1.84, turn: 1.35, sign: '葉', glaze: '#43638a', foot: '#80583a', line: '#dcb869', ink: [0.90, 0.80, 0.58] as V3 },
] as const;
export const CANDLE: V3 = [-6.95, 0, 0.95];
export const FLAME: V3 = [CANDLE[0], 2.02, CANDLE[2]];
export const ORANGE: V3 = [0.98, 0, -0.62];
/** Where the fox sleeps: on the loose end. */
export const BED: V3 = [3.95, 0.16, 0.30];
export const ENV = { at: [-5.30, 0, -1.42] as V3, w: 3.5, h: 2.5, lean: -0.24, yaw: 0.20 } as const;
export const EDGE = 2.2;
/** Reveal channel of the light round the flame. */
export const FLAME_CH = 36;

/**
 * Its own light, instead of the moon of the mood: a candle on the left, a warm room in front, and what the night lays on everything that looks at the
 * window. Goes into `frag` and ends the shader there. `wrote_` = handwriting on this spot (0 where there is none).
 */
export const ROOM = /* glsl */ `
{ vec3 L = vec3(-6.9, 2.35, 2.7) - W; float d = length(L); L /= d; float wr = .5 + .5 * dot(N, L), a = wr * wr / (1. + d * d * .013), b = .58 + .42 * dot(N, normalize(vec3(-.30, .62, .72))), c = max(dot(N, normalize(vec3(.12, .58, -.80))), 0.);
  float fl = (1. + .040 * sin(uTime * 7.3) * sin(uTime * 2.7 + 1.) + .018 * sin(uTime * 17.)) * uCandle, sh2 = 1. - .50 * clamp(shadeOf, 0., 1.); if (kind == 4 || kind == 22) C /= mix(vec3(1.), vec3(1.85, 1.52, 1.22), uNight.x); if (kind == 5) C /= 1. + .6 * uNight.x;
  vec3 E = vec3(1.42, 1.14, .80) * a * fl * sh2 + mix(vec3(.20, .23, .34), vec3(.80, .74, .67), uCandle) * b * mix(1., sh2, .55) + mix(vec3(.16, .26, .52), vec3(.08, .14, .28), uCandle) * c; C = mix(C, vec3(.075, .060, .085), wrote_); if (kind == 4 || kind == 22) E *= vec3(1.20, 1.18, 1.16); vec3 lit = C * E * mix(1.12, 1., wrote_); if (lum > 0.) lit = mix(lit, C * vec3(1.75, 1.45, 1.05) * mix(.30, 1., uCandle), lum); lit = lit / (1. + max(max(lit.r, lit.g), lit.b) * .42) * 1.12;
  float iz = 24. / dep, sl = max(abs(dFdx(iz)), abs(dFdy(iz))) / iz; oA = vec4(lit, tone * .9); oB = vec4(iz, vAux.x, floodAt(W, vRev, vRevX.x), floor(sat(line * .5) * 31. + .5) + min(sl * 12., .96)); return; }`;
/** 1 = the candle burns, 0 = somebody has blown it out. One number for everything in the room. */
export const candle = { value: 1 };
export const ROOM_HEAD = 'uniform float uCandle; float wrote_ = 0.;';
/** Puts any surface of the world into the light of this room: the foxes, the sheet. Call it before the material is drawn for the first time. */
export function underLamp(m: RawShaderMaterial): void {
  m.uniforms.uCandle = candle; if (!/float wrote_/.test(m.fragmentShader)) m.fragmentShader = m.fragmentShader.replace('void main() {', `${ROOM_HEAD}\nvoid main() {`); m.fragmentShader = m.fragmentShader.replace(/( *)pigment\(C, tone, W, N, dep, fog, vAux\.x/, (x) => `${ROOM}\n${x}`);
}
const KNIT = /* glsl */ `if (kind == 5) { vec2 q = vec2(uv.y * 30., uv.x * 230.); float s = fract(q.x) - .5; q.y += abs(s) * 1.1; float r = abs(fract(q.y) - .5) * 2., gap = max(smoothstep(.55, 1., r) * .8, smoothstep(.36, .5, abs(s)) * .55); ao *= 1. - .42 * gap; C *= 1. - .22 * gap; }`;

export interface Sill { readonly room: RawShaderMaterial; readonly steam: { value: number[] }; readonly envelope: Mesh; readonly flame: Mesh; readonly orange: Mesh; /** middle of each cup's mouth */ readonly mouths: readonly V3[] }

export async function sill(ctx: SceneCtx, name: readonly string[]): Promise<Sill> {
  const mat = ctx.own(worldMaterial({ uniforms: { uCandle: candle }, head: ROOM_HEAD, surface: KNIT, frag: ROOM }));
  room(ctx, mat); await ctx.breathe(); cups(ctx, mat); scarf(ctx, mat); await ctx.breathe(); const { flame, orange } = small(ctx, mat), envelope = letter(ctx, mat, name); frost(ctx); candle.value = 1;
  ctx.light(FLAME, { r: 1.7, color: '#ffb35c', word: FLAME_CH }); ctx.reveal.set(FLAME_CH, 1);
  return { room: mat, steam: steam(ctx), envelope, flame, orange, mouths: CUPS.map((c) => [c.x, c.h - 0.12, c.z] as V3) };
}

function room(ctx: SceneCtx, material: RawShaderMaterial): void {
  const g = ctx.geo(11), WOOD = '#94623f', DARK = '#5a3a2c', SNOW = '#f4f7fd';
  // the sill: two old planks, rounded by many elbows
  g.box(21, 0.60, 1.90, { color: WOOD, kind: 'wood', bevel: 0.05 }).cuts(12, 'x').jitter(0.015).move(0, -0.60, -1.15);
  g.box(21, 0.62, 2.36, { color: '#a06c45', kind: 'wood', bevel: 0.15 }).cuts(12, 'x').jitter(0.02).move(0, -0.62, EDGE - 1.18);
  g.box(21, 0.30, 0.4, { color: DARK, kind: 'wood', bevel: 0.05 }).move(0, -0.94, EDGE - 0.45); g.box(21, 6, 0.3, { color: '#3b2822', kind: 'wood', shade: 0.6 }).move(0, -7.0, EDGE - 0.7);
  // frame: two posts at the edges of the picture, two slender bars, a beam that is only just to be seen
  const post = (x: number, w: number, d: number, h = 11): void => { g.box(w, h, d, { color: DARK, kind: 'wood', bevel: 0.07, shade: 0.85 }).cuts(5, 'y').move(x, -0.05, -2.35); };
  post(-8.55, 1.1, 1.0); post(8.55, 1.1, 1.0); post(-5.75, 0.24, 0.42, 7.6); post(5.60, 0.24, 0.42, 7.6);
  for (const x of [-7.0, 6.9]) g.box(2.7, 0.20, 0.36, { color: DARK, kind: 'wood', bevel: 0.05 }).move(x, 4.55, -2.35);
  g.box(18, 0.9, 1.0, { color: DARK, kind: 'wood', bevel: 0.08 }).move(0, 7.32, -2.35); g.box(18, 0.40, 0.9, { color: DARK, kind: 'wood', bevel: 0.06 }).move(0, -0.06, -2.35);
  ctx.add(g, { material });
  // the wall around the window: only to be seen when the screen has another shape than the picture (a phone held upright, a very wide screen)
  const w = ctx.geo(13), WALL = '#54423f'; w.box(70, 40, 0.3, { color: WALL, kind: 'matte' }).move(0, 8.16, -2.32); w.box(70, 34, 0.3, { color: '#3b2822', kind: 'wood', shade: 0.6 }).move(0, -35.0, EDGE - 0.72);
  for (const x of [-1, 1]) { w.box(26, 10, 0.3, { color: WALL, kind: 'matte' }).move(x * 22.05, -1, -2.32); w.box(24, 0.60, 1.90, { color: WOOD, kind: 'wood', bevel: 0.05 }).move(x * 22.5, -0.60, -1.15); w.box(24, 0.62, 2.36, { color: '#a06c45', kind: 'wood', bevel: 0.15 }).move(x * 22.5, -0.62, EDGE - 1.18); w.box(24, 0.30, 0.4, { color: DARK, kind: 'wood', bevel: 0.05 }).move(x * 22.5, -0.94, EDGE - 0.45); }
  ctx.add(w, { material, shadow: false });
  // snow against the glass outside, higher in the corners
  const s = ctx.geo(12);
  s.sheet(72, 8, (u, v) => { const x = lerp(-9, 9, u), c = Math.pow(Math.abs(x) / 9, 3.2), h = 0.22 + 0.95 * c + 0.13 * noise2(x * 0.7, 1, 4) + 0.07 * noise2(x * 2.1, 5, 4); return [x, 0.1 + h * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5), -2.75 - v * 1.4]; }, { kind: 'snow', color: SNOW });
  ctx.add(s, { shadow: false });
}

function cups(ctx: SceneCtx, material: RawShaderMaterial): void {
  const signs = brush.signs(ctx, 4);
  CUPS.forEach((c, i) => {
    const g = ctx.geo(20 + i), r = c.r, h = c.h;
    g.group(() => {
      g.lathe([[0, 0], [r * 0.60, 0], [r * 0.63, 0.09], [r * 0.80, 0.20], [r * 0.955, 0.52], [r, 0.98], [r * 0.99, h - 0.12], [r * 1.015, h - 0.02], [r * 0.975, h + 0.03], [r * 0.90, h - 0.03], [r * 0.885, h - 0.24], [0, h - 0.24]], { sides: 36, color: c.glaze, kind: 'stone', crease: 60 });
      g.tube(curve([[r * 0.93, h * 0.84, 0], [r * 1.34, h * 0.83, 0], [r * 1.56, h * 0.69, 0], [r * 1.44, h * 0.53, 0], [r * 0.96, h * 0.45, 0]], 14), (t) => 0.105 + 0.035 * Math.pow(Math.abs(t - 0.5) * 2, 2), { sides: 10, color: c.glaze, kind: 'stone' }).rotY(c.turn);
    }, { oneId: true, word: CH_ALWAYS, line: 'normal' }).tint((x, y, z) => { const a = Math.atan2(x, z), drip = 0.36 + 0.09 * Math.sin(a * 3 + i * 2) + 0.05 * Math.sin(a * 7 + i), R = Math.hypot(x, z); return R < r * 0.60 && y > h - 0.3 ? '#4a2a1c' : R < r * 1.05 && y < drip ? c.foot : Math.abs(y - h) < 0.045 && R > r * 0.88 && R < r * 1.03 ? c.line : undefined; });
    const m = ctx.prop(g, { material }); m.position.set(c.x, 0, c.z);
    signs.add(c.sign, { position: [c.x + 0.03, h * 0.745, c.z + r + 0.012], size: 0.66, color: c.ink });
  });
}

/** Once round both of them, crossing itself in front, and then it lies down. */
function scarf(ctx: SceneCtx, material: RawShaderMaterial): void {
  const [a, b] = CUPS, P: number[][] = [], add = (x: number, y: number, z: number, wx: number, wy: number, wz: number, w: number, t: number): void => { P.push([x, y, z, wx, wy, wz, w, t]); }, H = Math.PI;
  /** The belt round both cups: s = 0 front of hers .. .25 front of his .. .5 behind his .. .75 behind hers. */
  const belt = (s: number, y: number, out: number, w: number, t: number): void => {
    const u = ((s % 1) + 1) % 1; let x: number, z: number;
    if (u < 0.25) { const k = u / 0.25, dip = Math.sin(k * H); x = lerp(a.x, b.x, k); z = lerp(a.z + a.r, b.z + b.r, k) + out - 0.30 * dip * dip; y -= 0.05 * dip; }
    else if (u < 0.5) { const q = ((u - 0.25) / 0.25) * H, R = b.r + out; x = b.x + Math.sin(q) * R; z = b.z + Math.cos(q) * R; }
    else if (u < 0.75) { const k = (u - 0.5) / 0.25; x = lerp(b.x, a.x, k); z = lerp(b.z - b.r, a.z - a.r, k) - out; }
    else { const q = H + ((u - 0.75) / 0.25) * H, R = a.r + out; x = a.x + Math.sin(q) * R; z = a.z + Math.cos(q) * R; }
    add(x, y + 0.03 * Math.sin(s * 23), z, 0, 1, 0.02, w, t);
  };
  for (let i = 0; i <= 44; i++) { const k = i / 44, s = lerp(-0.42, 1.05, k); belt(s, lerp(0.46, 0.80, smoothstep(0.35, 0.95, k)), 0.17 + 0.15 * smoothstep(0.62, 0.95, k), 0.70, 0.30); }
  add(-1.62, 0.70, 1.52, 0.34, 0.92, 0.1, 0.66, 0.30); add(-0.95, 0.46, 1.66, 0.62, 0.74, 0.2, 0.72, 0.26); add(-0.30, 0.20, 1.62, 0.55, 0.36, 0.75, 0.86, 0.20);
  add(0.50, 0.21, 1.42, 0.30, 0.04, 1, 1.02, 0.16); add(1.45, 0.29, 1.10, 0.22, 0.10, 1, 1.12, 0.16); add(2.45, 0.19, 0.78, 0.12, 0, 1, 1.20, 0.15); add(3.7, 0.16, 0.66, 0.0, 0, 1, 1.26, 0.14); add(4.9, 0.17, 0.80, -0.16, 0, 1, 1.26, 0.14); add(5.9, 0.22, 1.12, -0.48, 0.03, 0.9, 1.22, 0.14); add(6.52, 0.19, 1.64, -0.90, 0, 0.45, 1.2, 0.14);
  add(6.72, 0.05, 2.12, -1, 0, 0.12, 1.2, 0.13); add(6.76, -0.34, 2.40, -1, 0.02, 0.04, 1.2, 0.13); add(6.74, -0.98, 2.44, -1, 0, 0, 1.22, 0.13); add(6.84, -1.70, 2.42, -1, 0.03, 0, 1.26, 0.13);
  const n = 250, m = P.length - 1, at = (u: number): number[] => { const f = clamp(u, 0, 1) * m, i = Math.min(m - 1, Math.floor(f)), t = f - i, p = P[Math.max(0, i - 1)], q = P[i], r = P[i + 1], s = P[Math.min(m, i + 2)]; return q.map((_, k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t * t * t)); };
  // even steps along the cloth, so that the stitches are all the same size
  const len = [0]; for (let i = 1, o = at(0); i <= 900; i++) { const p = at(i / 900); len.push(len[i - 1] + Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2])); o = p; }
  const even = (k: number): number => { const d = k * len[900]; let lo = 0, hi = 900; while (hi - lo > 1) { const c = (lo + hi) >> 1; if (len[c] < d) lo = c; else hi = c; } return (lo + (d - len[lo]) / Math.max(1e-6, len[hi] - len[lo])) / 900; };
  const g = ctx.geo(30), A = new Vector3(), B = new Vector3(), W = new Vector3(), T = new Vector3(), N = new Vector3();
  g.sheet(n, 16, (k, v) => {
    const u = even(k), p = at(u), q = at(u + 0.003), o = at(u - 0.003); A.set(p[0], p[1], p[2]); T.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); W.set(p[3], p[4], p[5]).normalize(); N.crossVectors(T, W).normalize(); W.crossVectors(N, T).normalize();
    const f = v * H * 2, c = Math.cos(f), s = Math.sin(f), e = Math.sign(c) * Math.pow(Math.abs(c), 0.62), flat = smoothstep(0.60, 0.72, k), wave = flat * (1 - smoothstep(0.94, 1, k)) * Math.max(-0.01, 0.045 * Math.sin(k * 120 + c * 2.4) + 0.03 * Math.sin(k * 67 - c * 1.3)), fold = (1 - flat) * 0.055 * Math.sin(k * 41 + c * 5.5);
    B.copy(A).addScaledVector(W, e * p[6] * 0.5).addScaledVector(N, s * p[7] * 0.5 + wave + fold); return [B.x, B.y, B.z];
  }, { color: RED, kind: 'cloth', word: CH_ALWAYS, line: 'bold' }).tint((_x, y, z) => (z > EDGE - 0.1 && y < -1.02 && y > -1.34 ? '#f4e6cf' : undefined));
  const p = at(1); for (let i = 0; i < 11; i++) { const x = p[0] - p[6] * 0.5 + (i + 0.5) * (p[6] / 11); g.tube([[x, p[1] + 0.06, p[2]], [x + 0.02 * Math.sin(i * 4), p[1] - 0.22, p[2] + 0.02], [x + 0.05 * Math.sin(i * 2.7), p[1] - 0.44, p[2]]], (t) => 0.048 * (1 - t * 0.5), { sides: 5, color: RED, kind: 'cloth', word: CH_ALWAYS, line: 'thin' }); }
  ctx.prop(g, { material });
}

function small(ctx: SceneCtx, material: RawShaderMaterial): { flame: Mesh; orange: Mesh } {
  const g = ctx.geo(35), [x, , z] = CANDLE, on = { word: CH_ALWAYS } as const;
  // a candle in a saucer
  g.lathe([[0, 0], [0.62, 0], [0.80, 0.10], [0.86, 0.20], [0.80, 0.19], [0.60, 0.07], [0, 0.07]], { sides: 28, color: '#6d86a0', kind: 'stone', crease: 60, ...on }).move(x, 0, z);
  g.lathe([[0, 0.05], [0.40, 0.05], [0.385, 0.5], [0.375, 1.30], [0.33, 1.40], [0.20, 1.36], [0, 1.31]], { sides: 22, color: '#fbeed0', kind: 'emissive', crease: 60, ...on }).warp((p) => { const a = Math.atan2(p[0], p[2]); if (p[1] > 1.2) p[1] += 0.06 * Math.sin(a * 2 + 1) + 0.03 * Math.sin(a * 5); }).move(x, 0, z);
  g.tube([[x + 0.40, 1.28, z + 0.08], [x + 0.41, 0.9, z + 0.09], [x + 0.415, 0.62, z + 0.09]], (t) => 0.035 + 0.035 * t, { sides: 6, color: '#fbeed0', kind: 'emissive', line: 'thin', ...on });
  g.tube([[x, 1.28, z], [x + 0.01, 1.50, z], [x + 0.03, 1.60, z]], 0.018, { sides: 5, color: '#2a2024', line: 'thin', ...on });
  // one orange, and the peel of another: that is what the letter smells of
  const [ox, , oz] = ORANGE, q = ctx.geo(37);
  q.sphere(0.47, { seg: 22, color: '#f58a1f', ...on }).warp((p) => { p[1] *= 0.86; const r = Math.hypot(p[0], p[2]); if (p[1] > 0.3) p[1] -= 0.10 * (1 - smoothstep(0, 0.2, r)); });
  q.lathe([[0, 0], [0.055, 0.01], [0.05, 0.05], [0, 0.06]], { sides: 6, color: '#5f7a3c', line: 'thin', ...on }).move(0, 0.305, 0); const orange = ctx.prop(q, { material }); orange.position.set(ox, 0.40, oz);
  g.ribbon(curve([[ox + 0.75, 0.03, oz + 0.35], [ox + 1.02, 0.05, oz + 0.05], [ox + 0.88, 0.16, oz - 0.24], [ox + 0.62, 0.30, oz - 0.12], [ox + 0.74, 0.34, oz + 0.10]], 22), (t) => 0.20 * Math.sin(Math.PI * clamp(t * 0.94 + 0.05, 0, 1)) + 0.03, { color: '#f39a3d', double: true, line: 'thin', ...on });
  ctx.prop(g, { material });
  const f = ctx.geo(36); f.lathe([[0, 0], [0.075, 0.04], [0.115, 0.14], [0.10, 0.26], [0.055, 0.42], [0.018, 0.56], [0, 0.62]], { sides: 12, color: '#fff0b8', kind: 'emissive', line: 'thin', id: 0, ...on }); f.lathe([[0, 0], [0.05, 0.03], [0.06, 0.09], [0.03, 0.17], [0, 0.20]], { sides: 8, color: '#8fb4ff', kind: 'emissive', line: 'thin', id: 0, ...on }).move(0, -0.03, 0.09);
  const flame = ctx.prop(f, { shadow: false, material: ctx.own(worldMaterial({ frag: 'lum = 0.; C = mix(vec3(2.1, 1.05, .34), vec3(2.2, 1.75, 1.05), smoothstep(.05, .35, position_y));'.replace('position_y', '(W.y - 1.62)'), vert: '{ float k = position.y; wp.x += k * k * (.10 * sin(uTime * 3.1) + .05 * sin(uTime * 7.7 + 1.)); wp.y += k * .06 * sin(uTime * 9.1); }' })) }); flame.position.set(x + 0.03, 1.60, z); return { flame, orange };
}

/** It was never blank. */
function letter(ctx: SceneCtx, material: RawShaderMaterial, chars: readonly string[]): Mesh {
  const g = ctx.geo(33), { w, h } = ENV, P = { kind: 'paper', word: CH_ALWAYS, line: 'normal' } as const;
  g.plate([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.07, { ...P, color: '#f3e6c8', bevel: 0.015 }).jitter(0.015);
  const m = ctx.prop(g, { material }); m.position.set(...ENV.at); m.rotation.set(ENV.lean, ENV.yaw, 0); m.updateMatrixWorld();
  const signs = brush.signs(ctx, 12), size = Math.min(0.50, (h - 0.5) / chars.length / 1.04), v = new Vector3(), q = m.quaternion, L = chars.length * size * 1.04;
  chars.forEach((c, i) => { v.set(0.1, h / 2 + L / 2 - (i + 0.5) * size * 1.04, 0.06).applyMatrix4(m.matrixWorld); signs.add(c, { position: [v.x, v.y, v.z], rotation: [q.x, q.y, q.z, q.w], size, color: [0.16, 0.12, 0.13] }); });
  return m;
}

// ───────────────────────────────────────── light things: ice on the glass, two threads of steam
const FROST_VERT = /* glsl */ `precision highp float; uniform mat4 viewMatrix, projectionMatrix; in vec3 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FROST_FRAG = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uNoise, uPaperT; uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform float uFade, uTime; uniform mat4 projectionMatrix;
float metres(float z) { return projectionMatrix[3][2] / (z * 2.0 - 1.0 + projectionMatrix[2][2]); }
float fern(vec2 p) { vec2 w = texture(uNoise, p * .11).rg - .5; p += w * 1.3; float a = texture(uNoise, p * vec2(.42, .17)).g, b = texture(uNoise, p * vec2(.95, .40) + .3).g, c = texture(uNoise, p * vec2(2.3, .9) + .7).r; float r = 1. - abs(a * 2. - 1.) * 2.2, s = 1. - abs(b * 2. - 1.) * 2.6; return max(r, 0.) * .55 + max(s, 0.) * .40 + c * .25; }
void main() {
  if (metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - .05) discard;
  vec2 p = vUv, q = abs(p) - vec2(0.); float side = max(8.05 - abs(p.x), 0.), low = max(p.y - .35, 0.), top = max(7.3 - p.y, 0.), bar = min(abs(p.x + 5.75), abs(p.x - 5.60));
  float n = texture(uNoise, p * .06 + .2).g, edge = min(min(side * .85, low * .95), min(top * 1.1, bar * 2.2 + low * .16)), corner = 1.35 + 1.0 * n - .10 * max(p.y, 0.);
  float k = smoothstep(corner, corner * .10, edge + (n - .5) * .7), f = fern(p * 1.25), a = k * smoothstep(.34 - .22 * k, .95 - .30 * k, f) * .62 + pow(k, 3.) * .20;
  a *= uFade; if (a < .004) discard; vec3 c = mix(vec3(.60, .72, 1.), vec3(1., .88, .72), smoothstep(-2., -8., p.x) * .6); o = vec4(c * a * .72, a * .55);
}`;
function frost(ctx: SceneCtx): void {
  const g = new BufferGeometryOf([[-9.2, 0.1], [9.2, 0.1], [9.2, 8.2], [-9.2, 8.2]], -2.30); stage(ctx, new Mesh(g, lightMaterial(FROST_VERT, FROST_FRAG, { ...hideUniforms(ctx), uTime: U.uTime, uNoise: U.uNoise, uPaperT: U.uPaperT })));
}
import { BufferGeometry } from 'three';
class BufferGeometryOf extends BufferGeometry { constructor(p: readonly (readonly [number, number])[], z: number) { super(); this.setAttribute('position', new BufferAttribute(new Float32Array(p.flatMap(([x, y]) => [x, y, z])), 3)); this.setAttribute('uv', new BufferAttribute(new Float32Array(p.flat()), 2)); this.setIndex([0, 1, 2, 0, 2, 3]); } }

const STEAM_VERT = /* glsl */ `precision highp float; uniform mat4 viewMatrix; uniform mat4 projectionMatrix; in vec3 position; in vec2 uv; in vec4 iC; out vec2 vUv; flat out float vS; void main() { vUv = uv; vS = iC.w; gl_Position = projectionMatrix * viewMatrix * vec4(position + iC.xyz, 1.); }`;
const STEAM_FRAG = /* glsl */ `precision highp float; precision highp int; in vec2 vUv; flat in float vS; out vec4 o; uniform float uTime; uniform sampler2D uNoise; uniform vec2 uPuff;
uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform float uFade; uniform mat4 projectionMatrix; float metres(float z) { return projectionMatrix[3][2] / (z * 2.0 - 1.0 + projectionMatrix[2][2]); }
void main() {
  if (metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - .05) discard; float y = vUv.y, x = vUv.x - .5, t = uTime * .13 + vS * 3.7, a = 0., k = vS < .5 ? uPuff.x : uPuff.y;
  for (int i = 0; i < 2; i++) { float s = float(i) + vS * 2., sw = (texture(uNoise, vec2(y * .30 - t, .2 + s * .23)).r - .5) * .62 * y + sin(y * 5.5 - uTime * .8 + s * 2.) * .045 * y + (float(i) - .5) * .13, w = .020 + .085 * y * y, q = (x - sw) / w, n = texture(uNoise, vec2(x * 1.3 + s, y * .8 - t * 1.5)).g; a += exp(-q * q) * (.30 + .85 * smoothstep(.35, .72, n)) + exp(-pow((abs(q) - 1.6) * 1.7, 2.)) * .22 * n * y; }
  a *= smoothstep(0., .10, y) * pow(max(1. - y, 0.), 1.15) * .36 * k; if (a < .004) discard; vec3 c = mix(vec3(1., .90, .76), vec3(.80, .88, 1.), smoothstep(.1, .8, y)); o = vec4(c * a, a * .5) * uFade;
}`;
function steam(ctx: SceneCtx): { value: number[] } {
  const puff = { value: [1, 1] }, g = new InstancedBufferGeometry(), c = CUPS; g.setAttribute('position', new BufferAttribute(new Float32Array([-1.5, 0, 0, 1.5, 0, 0, 1.5, 4.6, 0, -1.5, 4.6, 0]), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iC', new InstancedBufferAttribute(new Float32Array([c[0].x, c[0].h - 0.2, c[0].z, 0, c[1].x, c[1].h - 0.2, c[1].z, 1]), 4)); g.instanceCount = 2;
  stage(ctx, new Mesh(g, lightMaterial(STEAM_VERT, STEAM_FRAG, { ...hideUniforms(ctx), uTime: U.uTime, uNoise: U.uNoise, uPuff: puff }))); return puff;
}
export type { Geo };
