/**
 * Bits: everything small and solid that flies about: puffs of smoke, drops, pebbles, leaves, petals, scraps of paper, gold leaf, feathers, snow.
 * Two meshes for the whole game (round things and flat things), one draw call each while something is in the air and none otherwise. All motion is
 * worked out on the graphics card from where, when and how fast a bit started; the processor only writes 28 numbers when one is thrown, and they
 * travel as uniforms (live() in core/materials): a flood throws petals, and no buffer may be sent then.
 */
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RawShaderMaterial } from 'three';
import { live, U, worldMaterial } from '../core/materials';
import { CH_ALWAYS, Geo, KIND, rgb, type Col, type Kind } from '../kit/geo';

/** Shapes of flat bits. */
export const FLAKE = { leaf: 0, maple: 1, petal: 2, scrap: 3, gold: 4, feather: 5, slip: 6, square: 7 } as const;
export type Flake = keyof typeof FLAKE;

const HEAD_V = /* glsl */ `
in vec4 iA; in vec4 iB; in vec4 iC; in vec4 iD; in vec4 iE;   // A start, birth · B speed, life · C pull down, drag, size, spin · D floor, start size, end size, seed · E flutter, bounce, shape, blob id
out vec2 vBit; flat out vec3 vBs;
vec3 bitAt(float t) {
  float e = iC.y > .001 ? (1. - exp(-iC.y * t)) / iC.y : t; vec3 c = iA.xyz + iB.xyz * e; c.y -= .5 * iC.x * t * t;
  float s = iD.w * 6.2832; c.xz += iE.x * vec2(sin(t * 3.1 + s), cos(t * 2.3 + s * 1.7)) * min(t, 1.);
  float lo = iD.x + iC.z * .3;
  if (c.y < lo) c.y = iE.y > 0. ? lo + abs(sin((lo - c.y) * 3.)) * iE.y * exp(-(lo - c.y) * 2.) : lo;
  return c;
}
float bitSize(float t, float L) { float k = t / L; return iC.z * mix(iD.y, 1., 1. - exp(-t * 14.)) * mix(1., iD.z, smoothstep(.45, 1., k)) * step(0., t) * step(t, L); }`;
const ROUND = /* glsl */ `
  { float t = uTime - iA.w, s = bitSize(t, iB.w); vec3 c = bitAt(max(t, 0.)); wp = c + position * s * (1. + .12 * sin(iD.w * 40. + position.yzx * 5.)); n = normal; if (s <= 0.) wp = iA.xyz; ax.w = iE.w; vBit = position.xy; vBs = vec3(-1., iD.w, s); }`;
const FLAT = /* glsl */ `
  { float t = uTime - iA.w, s = bitSize(t, iB.w), g = iD.w * 6.2832; vec3 c = bitAt(max(t, 0.)); float rest = step(c.y, iD.x + iC.z * .31), a = g + iC.w * t * (1. - rest), b = g * 1.7 + iC.w * .73 * t * (1. - rest);
    mat3 X = mat3(1., 0., 0., 0., cos(a), sin(a), 0., -sin(a), cos(a)), Z = mat3(cos(b), sin(b), 0., -sin(b), cos(b), 0., 0., 0., 1.); vec3 q = position * s; q.z += (position.x * position.x - .3) * s * .35;
    q = rest > .5 ? vec3(Z * q).xzy : X * (Z * q); wp = c + q; n = rest > .5 ? vec3(0., 1., 0.) : normalize(X * vec3(0., .25, 1.)); if (s <= 0.) wp = iA.xyz; ax.w = iE.w; vBit = position.xy; vBs = vec3(iE.z, iD.w, s); }`;
const HEAD_F = /* glsl */ `
in vec2 vBit; flat in vec3 vBs;
float flake(vec2 p, int s, float seed) {
  float r = length(p), a = atan(p.x, p.y);
  if (s == 0) return .46 * sqrt(max(1. - p.y * p.y, 0.)) * (1. - .3 * p.y) - abs(p.x);
  if (s == 1) { p.y += .1; r = length(p); a = atan(p.x, p.y); float k = a / .88, i = floor(k + .5), d = abs(k - i) * 2., L = i == 0. ? 1. : abs(i) < 1.5 ? .92 : abs(i) < 2.5 ? .66 : .34; return max(mix(.24, L, pow(max(1. - d * 1.02, 0.), 1.35)) - r, .05 - max(abs(p.x), max(p.y, -p.y - .95))); }
  if (s == 2) { float w = .62 * sqrt(max(1. - pow(p.y * .9 - .1, 2.), 0.)); return min(w - abs(p.x), .92 - p.y - .35 * max(0., .18 - abs(p.x)) * 2.); }
  if (s == 3) return min(.80 + .10 * sin(p.y * 7. + seed * 30.) - abs(p.x), .62 + .12 * sin(p.x * 6. + seed * 50.) - abs(p.y));
  if (s == 4) return min(.62 + .2 * sin(p.y * 5. + seed * 60.) - abs(p.x), .60 + .2 * sin(p.x * 4. + seed * 33.) - abs(p.y));
  if (s == 5) { float w = .30 * sqrt(max(1. - p.y * p.y, 0.)) * (1. - .2 * p.y) - .05 * step(.8, fract(p.y * 5. + abs(p.x) * 3.)); return max(w - abs(p.x), min(.035 - abs(p.x), .98 - abs(p.y))); }
  if (s == 6) return .17 * (1. - p.y * p.y) - abs(p.x + .05 * sin(p.y * 2.));
  return .78 - max(abs(p.x), abs(p.y));
}`;
// What is only a few pixels wide is colour, not outline.
const SURF = /* glsl */ `
  { int s = int(vBs.x + .5); line *= smoothstep(1., 13., vBs.z * 2. * uPpm * uLook / dep); if (vBs.x > -.5) { if (flake(vBit, s, vBs.y) < 0.) discard; if (s == 4) { C *= .82 + .5 * fract(vBs.y * 7.7 + uTime * 1.3); line *= .55; } else { line *= .8; if (s < 2) extra += smoothstep(.06, .02, abs(vBit.x)) * .25; if (s == 3) line *= .8; } } }`;

/** What a bit is: colour, surface and how it moves. Puffs are of the same paper as the place: their shade is grey ink until its first word is known. */
export interface BitStyle {
  color?: Col; kind?: Kind; /** flat ones */ shape?: Flake;
  /** Seconds, metres, metres per second squared, per second. */
  life?: number; size?: number; pull?: number; drag?: number;
  spin?: number; flutter?: number; bounce?: number;
  /** Size at the start and at the end, as a share. */
  from?: number; to?: number;
  /** Height where it lands. Default: far below. */
  floor?: number;
  /** Bits with the same number melt into one outline (a puff is one cloud, not ten balls). 0 = no line at all. */
  id?: number;
}

/** Same materials for both stages, declarations filled in per stage. */
function material(vert: string): RawShaderMaterial {
  const m = worldMaterial({ head: 'BIT_HEAD', vert, surface: SURF, defines: { OWN_SOFT: 1 }, double: true });
  m.vertexShader = m.vertexShader.replace('BIT_HEAD', HEAD_V); m.fragmentShader = m.fragmentShader.replace('BIT_HEAD', HEAD_F); m.name = 'fx bits'; return live(m, ['iA', 'iB', 'iC', 'iD', 'iE', 'color', 'aux']);
}

/** Colours have 256 steps, as everywhere in the world. */
const byte = (x: number): number => Math.round(x * 255) / 255;

export class Bits {
  readonly mesh: Mesh;
  private readonly at: InstancedBufferAttribute[];
  private readonly col: InstancedBufferAttribute;
  private readonly aux: InstancedBufferAttribute;
  private next = 0;
  private until = -1;
  constructor(readonly round: boolean, readonly n: number) {
    const g = new InstancedBufferGeometry(), s = new Geo(3);
    if (round) s.ico(1, 1); else { s.sheet(2, 2, (u, v) => [u * 2 - 1, v * 2 - 1, 0]); }
    const b = s.bake({ noBounds: true }); g.setAttribute('position', b.getAttribute('position')); g.setAttribute('normal', b.getAttribute('normal')); g.setAttribute('uv', b.getAttribute('uv')); g.setIndex(b.index!);
    const inst = (name: string, k = 4) => { const a = new InstancedBufferAttribute(new Float32Array(n * k), k); g.setAttribute(name, a); return a; };
    this.at = ['iA', 'iB', 'iC', 'iD', 'iE'].map((x) => inst(x)); this.at[0].array.fill(-99); this.at[1].array.fill(0.001);
    this.col = inst('color'); this.aux = inst('aux'); this.col.array.fill(1);
    g.instanceCount = 0; g.dispose = () => { /* lives as long as the game */ };
    void BufferAttribute;
    this.mesh = new Mesh(g, material(round ? ROUND : FLAT)); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = this.mesh.matrixWorldAutoUpdate = false; this.mesh.visible = false; this.mesh.userData.fx = true; this.mesh.name = round ? 'fx blobs' : 'fx flakes';
  }
  private high = 0;
  /** Throws one. `delay` in seconds. */
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, o: BitStyle, seed: number, delay = 0): void {
    const i = this.next; this.next = (i + 1) % this.n; const t = U.uTime.value + delay, L = o.life ?? 1.4, [A, B, C, D, E] = this.at, c = rgb(o.color ?? '#ffffff');
    A.setXYZW(i, x, y, z, t); B.setXYZW(i, vx, vy, vz, L); C.setXYZW(i, o.pull ?? 0, o.drag ?? 0, o.size ?? 0.1, o.spin ?? 0); D.setXYZW(i, o.floor ?? y - 50, o.from ?? 0.2, o.to ?? 0, seed); E.setXYZW(i, o.flutter ?? 0, o.bounce ?? 0, FLAKE[o.shape ?? 'leaf'], o.id ?? 4 + ((i * 4) % 248));
    this.col.setXYZW(i, byte(c[0]), byte(c[1]), byte(c[2]), 1); this.aux.setXYZW(i, (this.round && (o.kind ?? 'paper') === 'paper' ? 0 : CH_ALWAYS) + 64, 0, KIND[o.kind ?? 'paper'], 4);
    this.high = Math.max(this.high, i + 1); (this.mesh.geometry as InstancedBufferGeometry).instanceCount = this.high; this.until = Math.max(this.until, t + L); this.mesh.visible = true;
  }
  /** Nothing in the air: nothing to draw. */
  update(): void { if (this.mesh.visible && U.uTime.value > this.until) { this.mesh.visible = false; this.next = this.high = 0; } }
  clear(): void { this.at[0].array.fill(-99); this.until = -1; this.mesh.visible = false; this.next = this.high = 0; }
}
