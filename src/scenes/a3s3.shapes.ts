/**
 * III-3: sounds are things. Every sign that is heard here is a solid piece of painted wood that can be caught, held, hooked into its partner and
 * pushed into a machine. Cut from the same strokes as all writing in the game (src/ink), so they are real letters and follow the blindfold build.
 *
 *   const L = new Letters(ctx);                               // in build(). One instanced mesh per sign, nothing is made later
 *   L.begin(); L.put('ワ', x, y, z, yaw, roll, size, tint); … L.end();     // once a frame, whatever is there now
 *   layout('ワンッ', 'row', out)                               // where the letters of a word sit, in letter heights
 */
import { Euler, InstancedBufferAttribute, Matrix4, Quaternion, Sphere, Vector3, type InstancedMesh, type RawShaderMaterial } from 'three';
import { U, worldMaterial } from '../core/materials';
import type { SceneCtx } from '../core/scene';
import { glyph, shapeGlyph } from '../ink';
import { footWidth, SAMPLES, STRIDE } from '../ink/shape';
import { Geo, type Brush, type Part, type V2, type V3 } from '../kit/geo';
import { perStage } from '../kit/shine';

/** The outline of each stroke of a sign, y up, in a square of 1 with its middle at the origin. `even`: half width of a chisel instead of a brush, for things made of wood. `cuts`: borders between the pieces of a stroke, 0..1 along it. */
export function strokesOf(char: string, weight = 1, step = 7, even = 0): { side: V2[][]; mid: V2[] }[] {
  const s = shapeGlyph(glyph(char), { weight, thirst: 0, seed: 3 }), out: { side: V2[][]; mid: V2[] }[] = [];
  for (let k = 0; k < s.strokes; k++) {
    const at = (i: number): [number, number, number] => { const o = (k * SAMPLES + Math.max(0, Math.min(SAMPLES - 1, i))) * STRIDE; return [s.data[o] - 0.5, 0.5 - s.data[o + 1], s.data[o + 2]]; }, L: V2[] = [], R: V2[] = [], mid: V2[] = [];
    for (let i = 0; i < SAMPLES; i += step) {
      const j = SAMPLES - 1 - i < step ? SAMPLES - 1 : i, a = at(j - 3), b = at(j + 3), p = at(j); let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.sqrt(tx * tx + ty * ty) || 1; tx /= l; ty /= l;
      const u = j / (SAMPLES - 1), w = even ? even * (1 - 0.22 * u * u) : Math.max(0.020, p[2] * footWidth(tx, -ty)), e = j === 0 ? -0.35 * w : j === SAMPLES - 1 ? 0.35 * w : 0, x = p[0] + tx * e, y = p[1] + ty * e;
      L.push([x - ty * w, y + tx * w]); R.push([x + ty * w, y - tx * w]); mid.push([x, y]); if (j === SAMPLES - 1) break;
    }
    out.push({ side: [L, R], mid });
  }
  return out;
}
/** A sign as solid strokes, 1 high, standing around the origin. */
export function solid(g: Geo, char: string, o: Brush & { depth?: number; even?: number; bevel?: number; step?: number } = {}): Part {
  const d = o.depth ?? 0.2, all = strokesOf(char, 1, o.step ?? 7, o.even ?? 0.072);
  return g.group(() => { all.forEach((s, i) => { g.plate([...s.side[0], ...[...s.side[1]].reverse()], d + i * 0.006, { bevel: o.bevel ?? 0.026, crease: 50 }); }); }, { ...o, oneId: true });
}

/** Colours: the wood, and which half of it glows. Red is the heart's alone. */
export const TINT = {
  ワン: [1.0, 0.47, 0.07], ゴロ: [0.80, 0.47, 0.20], グル: [0.12, 0.62, 0.62], キラ: [1.0, 0.86, 0.40], ドキ: [0.90, 0.06, 0.06],
  ガタ: [0.52, 0.60, 0.72], ピカ: [1.0, 0.93, 0.66], シン: [0.93, 0.96, 1.0],
} satisfies Record<string, V3>;
export type Sound = keyof typeof TINT;
/** Everything that can fly here. */
const SIGNS = 'ワンゴログルキラドガタピカシッ';

const m4 = new Matrix4(), q = new Quaternion(), e = new Euler(0, 0, 0, 'YXZ'), p = new Vector3(), s3 = new Vector3();
const FRAG = /* glsl */ `
{ float V = abs(dot(N, normalize(uEye - W))), face = smoothstep(.55, .95, abs(vF)), grain = textureLod(uPaperT, vec2(vUv.y * .9 + vT.r, vUv.x * .23 + vT.g * 3.), 1.).a;
  vec3 wood = vT.rgb * (.86 + .20 * grain) * mix(.55, 1.12, face); wood = mix(wood, vec3(1., .97, .88), .14 * face * V);
  C = uNight.x < .02 ? wood : mix(C * vT.rgb, shine(wood, N, W), vT.a); tone *= mix(.8, .18, vT.a); tone = max(tone, (1. - face) * .22); lum = 0.; }`;

interface Pile { mesh: InstancedMesh; tint: InstancedBufferAttribute; n: number; was: number }
export class Letters {
  private readonly glyphs = new Map<string, Pile>(); private readonly piles: Pile[] = [];
  /** How many letters one sign can have in the air at once. */
  constructor(private readonly ctx: SceneCtx, readonly capacity = 14) {}
  async build(): Promise<this> {
    const { ctx, capacity } = this, mat: RawShaderMaterial = ctx.own(perStage(worldMaterial({ inst: true, head: '//WOOD', vert: 'vT = iTint; vF = normal.z;', frag: FRAG }), '//WOOD', 'in vec4 iTint; out vec4 vT; out float vF;', 'in vec4 vT; in float vF;'));
    void U;
    for (const c of SIGNS) {
      const g = new Geo(300); g.paint({ word: 63, color: '#ffffff', kind: 'matte', line: 'bold' }); solid(g, c, { depth: 0.26, even: 'ガゴグド'.includes(c) ? 0.080 : c === 'ッ' ? 0.110 : 0.100 });
      const mesh = ctx.instances(g, Array.from({ length: capacity }, () => ({ at: [0, -60, 0] as V3 })), { shadow: false, material: mat }); mesh.frustumCulled = false; mesh.boundingSphere = new Sphere(new Vector3(), 1e4); mesh.count = 0; mesh.visible = false;
      const tint = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4); mesh.geometry.setAttribute('iTint', tint); { const pile: Pile = { mesh, tint, n: 0, was: 0 }; this.glyphs.set(c, pile); this.piles.push(pile); } await ctx.breathe();
    }
    return this;
  }
  begin(): void { const a = this.piles; for (let i = 0; i < a.length; i++) a[i].n = 0; }
  /** glow 0 = lies there like wood in the snow, 1 = shines by itself. */
  put(char: string, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, size: number, tint: V3, glow = 1): void {
    const g = this.glyphs.get(char); if (!g || g.n >= this.capacity || size < 0.004) return; const i = g.n++;
    q.setFromEuler(e.set(pitch, yaw, roll)); this.write(g, i, x, y, z, size, size, tint, glow);
  }
  /** The same with a quaternion and a squash. */
  putQ(char: string, x: number, y: number, z: number, rot: Quaternion, sx: number, sy: number, tint: V3, glow = 1): void { const g = this.glyphs.get(char); if (!g || g.n >= this.capacity || sx < 0.004) return; q.copy(rot); this.write(g, g.n++, x, y, z, sx, sy, tint, glow); }
  private write(g: { mesh: InstancedMesh; tint: InstancedBufferAttribute }, i: number, x: number, y: number, z: number, sx: number, sy: number, t: V3, glow: number): void {
    m4.compose(p.set(x, y, z), q, s3.set(sx, sy, sx)); m4.toArray(g.mesh.instanceMatrix.array, i * 16); const a = g.tint.array as Float32Array; a[i * 4] = t[0]; a[i * 4 + 1] = t[1]; a[i * 4 + 2] = t[2]; a[i * 4 + 3] = glow;
  }
  end(): void { const a = this.piles; for (let i = 0; i < a.length; i++) { const g = a[i]; if (g.n) { g.mesh.instanceMatrix.needsUpdate = true; g.tint.needsUpdate = true; } if (g.n !== g.was) { g.mesh.count = g.n; g.mesh.visible = g.n > 0; g.was = g.n; } } }
}

/** Where the letters of a word sit, x y in letter heights around its middle, third number = size. `row`: side by side, the small ッ low behind them. `plug`: two and two, as it sits in a socket. */
export function layout(half: string, form: 'one' | 'two' | 'plug', i: number, out: [number, number, number]): string | null {
  const n = half.length;
  if (form === 'one') { if (i > n) return null; const w = n * 0.94 + 0.5; if (i === n) { out[0] = w / 2 - 0.26; out[1] = -0.20; out[2] = 0.60; return 'ッ'; } out[0] = -w / 2 + 0.47 + i * 0.94; out[1] = 0; out[2] = 1; return half[i]; }
  if (i >= n * 2) return null; const c = half[i % n];
  if (form === 'two') { out[0] = (i - (n * 2 - 1) / 2) * 0.94; out[1] = 0; out[2] = 1; } else { out[0] = ((i % n) - (n - 1) / 2) * 0.90; out[1] = i < n ? 0.46 : -0.46; out[2] = 0.98; }
  return c;
}
