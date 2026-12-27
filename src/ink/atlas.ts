// Small glyphs for the world. InkAtlas paints each character once into a tile; InkGlyphs draws hundreds of them,
// each at its own progress, in one draw call: a tile remembers WHEN the brush touched every pixel, so writing a
// character is just a number going from 0 to 1 per instance.
import { AddEquation, BufferAttribute, CustomBlending, DoubleSide, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial, Vector4, ZeroFactor } from 'three';
import type { IUniform } from 'three';
import { Live } from '../core/live.ts';
import { verticalForm } from '../lang/kana.ts';
import type { InkTarget } from './gpu.ts';
import { INK_READ, INK_TILE, NOISE, TILE_PAD } from './glsl.ts';
import type { InkPainter } from './painter.ts';
import { shapeGlyph } from './shape.ts';
import { glyph, onGlyphSwap } from './strokes.ts';

export interface AtlasOptions {
  /** Texture size in pixels, 2048 by default. */
  size?: number;
  /** Pixels per tile. 160 is right for characters up to about 200 px on screen. 512 for big ones on banners. */
  tile?: number;
  /** How dry the brush is, 0..1. Small characters read better with a wet brush: default 0.22. */
  thirst?: number;
  weight?: number;
}

/** Anything InkGlyphs can show: an atlas of characters, or the single buffer of a Fusion. */
export interface InkSource {
  readonly uniforms: { tInk: IUniform<WebGLTexture>; uInkGrid: IUniform<Vector4> };
  slot(char: string, hand?: number): number;
  flush(): void;
}

export class InkAtlas implements InkSource {
  readonly target: InkTarget;
  readonly tile: number;
  readonly columns: number;
  readonly capacity: number;
  /** Share these with any material that wants to show ink: see INK_TILE in glsl.ts. */
  readonly uniforms: InkSource['uniforms'];
  private readonly slots = new Map<string, number>();
  private readonly keys: string[] = [];
  private readonly used: number[] = [];
  private stamp = 0;
  private dirty = true;
  private readonly offSwap: () => void;

  constructor(readonly painter: InkPainter, readonly options: AtlasOptions = {}) {
    const size = options.size ?? 2048;
    this.tile = options.tile ?? 160;
    this.columns = Math.floor(size / this.tile);
    this.capacity = this.columns * this.columns;
    this.target = painter.gpu.target(size, size, { mips: true });
    const t = this.target;
    this.uniforms = { tInk: { get value() { return t.tex; }, set value(_) { /* follows the target */ } }, uInkGrid: { value: new Vector4(this.columns, this.tile / size, TILE_PAD, 0) } };
    this.offSwap = onGlyphSwap(this.repaint);
  }

  /**
   * The tile that holds this character; paints it on first use (one draw call, well under a millisecond).
   * Ask for a different `hand` (0, 1, 2 …) when the same character stands twice next to itself.
   */
  slot(char: string, hand = 0): number {
    const key = hand ? char + hand : char;
    let s = this.slots.get(key);
    if (s === undefined) {
      s = this.free();
      this.slots.set(key, s); this.keys[s] = key;
      if (this.lazy) this.unpainted.push([s, char, hand]); else this.draw(s, char, hand);
    } else if (this.unpainted.length && !this.lazy) { const i = this.unpainted.findIndex((q) => q[0] === s); if (i >= 0) this.draw(...this.unpainted.splice(i, 1)[0]); }
    this.used[s] = ++this.stamp;
    return s;
  }
  /** true: tiles are given away but not painted yet, for signs that nobody will see soon. Call rest() before they are shown. */
  lazy = false;
  private readonly unpainted: [slot: number, char: string, hand: number][] = [];
  /** Paints what was put off, `perStep` characters between yields. */
  *rest(perStep = 3): Generator<void> { for (let n = 1; this.unpainted.length; n++) { this.draw(...this.unpainted.shift()!); if (n % perStep === 0) yield; } }
  private free(): number {
    if (this.keys.length < this.capacity) return this.keys.length;
    let old = 0;
    for (let i = 1; i < this.used.length; i++) if (this.used[i] < this.used[old]) old = i;
    this.slots.delete(this.keys[old]);
    return old;
  }
  private draw(s: number, char: string, hand: number): void {
    const { tile, columns, target, options } = this, x = (s % columns) * tile, y = Math.floor(s / columns) * tile;
    const shape = shapeGlyph(glyph(char), { seed: (char.codePointAt(0)! % 97) + hand * 101 + 1, thirst: options.thirst ?? 0.22, weight: options.weight });
    this.painter.paint(shape, target, { x, y, w: tile, h: tile }, { pad: TILE_PAD });
    this.dirty = true;
  }

  /** Paints a list ahead of time, `perStep` characters between yields: `for (const _ of atlas.warm(text)) await nextFrame()`. */
  *warm(chars: Iterable<string>, perStep = 12): Generator<void> {
    let n = 0;
    for (const c of new Set(chars)) { if (!c.trim()) continue; this.slot(c); if (++n % perStep === 0) yield; }
    if (!this.lazy) this.flush();
  }

  /** Call once per frame before drawing. Does nothing when nothing was painted. */
  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.painter.gpu.mips(this.target);
  }

  /** Paints every tile again: after a lost graphics context, or when the shapes were swapped. */
  readonly repaint = (): void => {
    this.keys.forEach((k, s) => { if (this.slots.get(k) === s) { const c = String.fromCodePoint(k.codePointAt(0)!); this.draw(s, c, Number(k.slice(c.length)) || 0); } });
  };

  dispose(): void { this.offSwap(); this.painter.gpu.free(this.target); }
}

/** ink = sumi soaked into the surface, paint = flat opaque colour (signs, lanterns), carved = cut into stone. */
export type InkStyle = 'ink' | 'paint' | 'carved';
const STYLES: Record<InkStyle, number> = { ink: 0, paint: 1, carved: 2 };

/** So many signs of one drawing can move at the same time without a buffer being sent (src/core/live.ts). */
const LIVE = 40;
const VERT = /* glsl */ `
precision highp float;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec4 uInkGrid;
uniform vec4 uLive[${LIVE * 4}]; // signs that move: the four lines below, one after the other
in vec2 corner;
in vec4 iPos;   // xyz, size; or number in uLive, -, -, -1
in vec4 iRot;   // quaternion
in vec4 iInk;   // slot, progress, opacity, style
in vec4 iCol;   // colour, wetness
out vec2 vBox; flat out vec4 vInk; flat out vec4 vCol;
void main() {
  vec4 P = iPos, R = iRot, K = iInk, C = iCol;
  if (P.w < 0.0) { int k = int(P.x + 0.5); P = uLive[k]; R = uLive[k + 1]; K = uLive[k + 2]; C = uLive[k + 3]; }
  float span = 1.0 + 2.0 * uInkGrid.z;
  vBox = corner * span + 0.5;
  vec3 p = vec3(corner.x, -corner.y, 0.0) * span * P.w;
  p += 2.0 * cross(R.xyz, cross(R.xyz, p) + R.w * p);
  vInk = K; vCol = C;
  gl_Position = K.z <= 0.0 || K.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * modelMatrix * vec4(p + P.xyz, 1.0);
}`;

const FRAG = /* glsl */ `
precision highp float;
in vec2 vBox; flat in vec4 vInk; flat in vec4 vCol;
out vec4 o;
${NOISE}
${INK_READ}
${INK_TILE}
#ifdef DEPTH
uniform highp sampler2D tDepth; uniform vec2 uUse, uScreen; uniform float uFade; uniform mat4 projectionMatrix;
float metres(float z) { return projectionMatrix[3][2] / (z * 2.0 - 1.0 + projectionMatrix[2][2]); }
#endif
void main() {
#ifdef DEPTH
  // Drawn after the print, without a depth buffer: look up what the world has there and stay behind it.
  if (metres(texture(tDepth, gl_FragCoord.xy / uScreen * uUse).r) < metres(gl_FragCoord.z) - 0.09) discard;
#endif
  vec4 g = texture(tInk, inkUv(vBox, vInk.x), -0.6);
  float px = max(length(dFdx(vBox)), length(dFdy(vBox)));
  float near = clamp(1.6 - px * 90.0, 0.0, 1.0);                      // paper tooth only where it can be seen
  float grain = near > 0.0 ? mix(0.5, vnoise(vBox * 170.0) * 0.6 + vnoise(vBox * 390.0) * 0.4, near) : 0.5;
  float small = clamp((px - 0.026) * 28.0, 0.0, 1.0);                 // from 38 pixels down to 16: a wetter brush and fuller strokes, or thin hairs of ink turn into grey
  g.b += small * 0.10;
  Ink k = readInk(g, px, vInk.y, grain, 0.0035); k.load = mix(k.load, 1.0, small * 0.6);
  float wet = vCol.a * exp(-max(k.age, 0.0) * 5.0) * k.cover;
  float a; vec3 c = vCol.rgb;
#ifdef GLOW
  float halo = smoothstep(0.0, 0.5, g.b) * smoothstep(-0.01, 0.02, k.age + step(1.0, vInk.y));
  a = max(k.cover * smoothstep(0.02, 0.4, k.load), halo * halo * 0.4);
  c = mix(c, vec3(1.0), 0.55 * k.cover * k.load);
#else
  if (vInk.w < 0.5) { a = k.cover * (1.0 - exp(-2.7 * k.load)); a = min(1.0, a * (1.0 + 0.25 * wet)); c *= 1.0 - 0.5 * wet; }
  else if (vInk.w < 1.5) { a = k.cover * smoothstep(0.05, 0.55, k.load); c *= 0.86 + 0.2 * k.load; }
  else {                                                              // cut into stone: dark slope, lit slope, shadowed bottom
    float sd = g.b * 2.0 - 1.0; vec2 n = vec2(dFdx(sd), dFdy(sd)) / max(px, 1e-5) * 0.05;
    float slope = 1.0 - smoothstep(0.1, 0.55, sd), light = clamp(dot(n, vec2(-0.7, 0.7)) * 1.4, -1.0, 1.0) * slope;
    a = k.cover * 0.9; c = mix(c * 0.92, light > 0.0 ? vec3(1.0) : vec3(0.0), abs(light) * (light > 0.0 ? 0.5 : 0.6));
  }
#endif
  a *= vInk.z;
#ifdef DEPTH
  a *= uFade;
  { vec2 ed = min(gl_FragCoord.xy, uScreen - gl_FragCoord.xy) * (900.0 / uScreen.y); float e = min(ed.x, ed.y);      // the sheet ends here: writing stops short of the torn edge like everything else
    if (e < 26.0) a *= smoothstep(-1.5, 2.5, e - 10.0 + (vnoise(gl_FragCoord.xy * 0.045) - 0.5) * 13.0); }
#endif
  if (a < 0.004) discard;
  o = vec4(c * a, a);
}`;

export type XYZ = readonly [number, number, number];
export type Quat = readonly [number, number, number, number];

export interface GlyphPlace {
  position: XYZ;
  /** Quaternion x, y, z, w. Unrotated glyphs stand upright and face +Z. */
  rotation?: Quat;
  /** Edge of the character's square, in world units. */
  size: number;
  color?: XYZ;
  /** 0 = not written yet, 1 = finished. Default 1. */
  progress?: number;
  opacity?: number;
  style?: InkStyle;
  /** 0..1: how wet fresh strokes look while progress moves. Default 0.6. */
  wet?: number;
  hand?: number;
}

/** Fresh sumi: not black, a very dark blue-grey. */
export const INK_BLACK: XYZ = [0.055, 0.06, 0.075];

/**
 * Up to `capacity` characters in one draw call. Put `.mesh` in the scene's see-through layer (it blends, it does not write depth).
 * Colours are display-space 0..1. The target's alpha is the engine's glow channel: ink leaves it alone, a `glow` mesh raises it.
 */
export class InkGlyphs {
  readonly mesh: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  count = 0;
  private pos: InstancedBufferAttribute;
  private rot: InstancedBufferAttribute;
  private ink: InstancedBufferAttribute;
  private col: InstancedBufferAttribute;
  private readonly live = new Live(LIVE, 4,
    (i, o) => { const a = this.live.all; [this.pos, this.rot, this.ink, this.col].forEach((b, k) => { for (let c = 0; c < 4; c++) a[o + k * 4 + c] = (b.array as Float32Array)[i * 4 + c]; }); this.pos.setXYZW(i, o / 4, 0, 0, -1); this.pos.needsUpdate = true; },
    (i, o) => { const a = this.live.all; [this.pos, this.rot, this.ink, this.col].forEach((b, k) => { b.setXYZW(i, a[o + k * 4], a[o + k * 4 + 1], a[o + k * 4 + 2], a[o + k * 4 + 3]); b.needsUpdate = true; }); });

  constructor(readonly atlas: InkSource, public capacity = 256, options: { glow?: boolean; depth?: Record<string, IUniform> } = {}) {
    const g = new InstancedBufferGeometry(), at = (n: number) => { const a = new InstancedBufferAttribute(new Float32Array(capacity * n), n); a.setUsage(DynamicDrawUsage); return a; };
    g.setAttribute('corner', new BufferAttribute(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), 2));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    const pos = at(4), rot = at(4), ink = at(4), col = at(4);
    g.setAttribute('iPos', pos); g.setAttribute('iRot', rot); g.setAttribute('iInk', ink); g.setAttribute('iCol', col);
    g.instanceCount = 0;
    this.mesh = new Mesh(g, new RawShaderMaterial({
      glslVersion: GLSL3, defines: { ...(options.glow ? { GLOW: 1 } : {}), ...(options.depth ? { DEPTH: 1 } : {}) }, vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { ...atlas.uniforms, ...options.depth, uLive: this.live.box }, transparent: true, depthWrite: false, side: DoubleSide,
      blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, 
      blendSrcAlpha: options.glow ? OneFactor : ZeroFactor, blendDstAlpha: options.glow ? OneMinusSrcAlphaFactor : OneFactor,
    }));
    this.pos = pos; this.rot = rot; this.ink = ink; this.col = col;
    this.mesh.frustumCulled = false;
  }

  /** More characters than somebody thought: twice the room, once. A full buffer must never stop the game. (A new geometry, so that the renderer builds its record anew.) */
  private grow(): void {
    if (this.capacity >= 4096) { this.count--; return; } // the last one is written over
    if (__DEV__) console.warn(`InkGlyphs: ${this.capacity} characters are not enough here`, new Error().stack);
    this.capacity *= 2;
    const old = this.mesh.geometry, g = new InstancedBufferGeometry(), bigger = (name: string, a: InstancedBufferAttribute): InstancedBufferAttribute => {
      const b = new InstancedBufferAttribute(new Float32Array(this.capacity * 4), 4); (b.array as Float32Array).set(a.array as Float32Array); b.setUsage(DynamicDrawUsage); g.setAttribute(name, b); return b;
    };
    g.setAttribute('corner', new BufferAttribute(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
    this.pos = bigger('iPos', this.pos); this.rot = bigger('iRot', this.rot); this.ink = bigger('iInk', this.ink); this.col = bigger('iCol', this.col);
    g.instanceCount = this.count; this.mesh.geometry = g; old.dispose();
  }

  /** Adds a character, returns its index. */
  add(char: string, p: GlyphPlace): number {
    if (this.count >= this.capacity) this.grow();
    const i = this.count++;
    this.mesh.geometry.instanceCount = this.count;
    this.place(i, p.position, p.rotation, p.size);
    const c = p.color ?? INK_BLACK, tile = this.atlas.slot(char, p.hand), style = STYLES[p.style ?? 'ink'], o = this.live.has(i);
    if (o >= 0) this.live.all.set([tile, p.progress ?? 1, p.opacity ?? 1, style, c[0], c[1], c[2], p.wet ?? 0.6], o + 8); else {
      this.ink.setXYZW(i, tile, p.progress ?? 1, p.opacity ?? 1, style); this.col.setXYZW(i, c[0], c[1], c[2], p.wet ?? 0.6);
      this.ink.needsUpdate = this.col.needsUpdate = true;
    }
    return i;
  }
  /** Writes a line of text, characters side by side, centred on `position` unless align is 'left'. Returns the index of the first one. */
  text(line: string, p: GlyphPlace & { advance?: number; vertical?: boolean; align?: 'left' | 'center' }): number {
    const chars = [...line], first = this.count, step = (p.advance ?? 1) * p.size, start = p.align === 'left' ? 0 : (-(chars.length - 1) / 2) * step;
    const [x, y, z, w] = p.rotation ?? [0, 0, 0, 1], v = p.vertical;
    // right (or down) vector of the rotated line
    const rx = v ? -(2 * (x * y - w * z)) : 1 - 2 * (y * y + z * z), ry = v ? -(1 - 2 * (x * x + z * z)) : 2 * (x * y + w * z), rz = v ? -(2 * (y * z + w * x)) : 2 * (x * z - w * y);
    chars.forEach((c, i) => {
      if (c === ' ' || c === '\u3000') return;
      const d = start + i * step, at: XYZ = [p.position[0] + rx * d, p.position[1] + ry * d, p.position[2] + rz * d], k = this.add(c, { ...p, position: at });
      if (v) this.upright(k, c, at, p.rotation, p.size);
    });
    return first;
  }
  /** place() for writing from top to bottom: the long mark ー stands up, small signs and 、。 move to the upper right of their square. */
  upright(i: number, char: string, at: XYZ, rotation: Quat | undefined, size: number): void {
    const form = verticalForm(char), [x, y, z, w] = rotation ?? [0, 0, 0, 1];
    if (form === 'plain') { this.place(i, at, rotation, size); return; }
    if (form === 'bar') { const h = Math.SQRT1_2; this.place(i, at, [(x - y) * h, (x + y) * h, (z - w) * h, (w + z) * h], size); return; } // a quarter turn to the right
    const r = (form === 'corner' ? 0.6 : 0.13) * size, u = (form === 'corner' ? 0.6 : 0.1) * size;
    this.place(i, [at[0] + (1 - 2 * (y * y + z * z)) * r + 2 * (x * y - w * z) * u, at[1] + 2 * (x * y + w * z) * r + (1 - 2 * (x * x + z * z)) * u, at[2] + 2 * (x * z - w * y) * r + 2 * (y * z + w * x) * u], rotation, size);
  }

  place(i: number, position: XYZ, rotation: Quat | undefined, size: number): void {
    const o = this.live.at(i);
    if (o >= 0) { const a = this.live.all; a[o] = position[0]; a[o + 1] = position[1]; a[o + 2] = position[2]; a[o + 3] = size; if (rotation) { a[o + 4] = rotation[0]; a[o + 5] = rotation[1]; a[o + 6] = rotation[2]; a[o + 7] = rotation[3]; } else { a[o + 4] = a[o + 5] = a[o + 6] = 0; a[o + 7] = 1; } return; }
    this.pos.setXYZW(i, position[0], position[1], position[2], size);
    if (rotation) this.rot.setXYZW(i, rotation[0], rotation[1], rotation[2], rotation[3]); else this.rot.setXYZW(i, 0, 0, 0, 1);
    this.pos.needsUpdate = this.rot.needsUpdate = true;
  }
  /** place() for signs that move in every frame, with numbers from a list so that nothing is made on the way: x, y, z, size, and the four of a quaternion. */
  put(i: number, from: Float32Array, k = 0): void {
    const o = this.live.at(i); if (o >= 0) { const a = this.live.all; for (let c = 0; c < 8; c++) a[o + c] = from[k + c]; return; }
    this.pos.setXYZW(i, from[k], from[k + 1], from[k + 2], from[k + 3]); this.rot.setXYZW(i, from[k + 4], from[k + 5], from[k + 6], from[k + 7]); this.pos.needsUpdate = this.rot.needsUpdate = true;
  }
  /** Where sign i is: x, y, z, size, the four of its quaternion, how much of it is written, how strong it is. */
  read(i: number, to: Float32Array): void {
    const o = this.live.has(i); if (o >= 0) { const a = this.live.all; for (let c = 0; c < 8; c++) to[c] = a[o + c]; to[8] = a[o + 9]; to[9] = a[o + 10]; return; }
    const p = this.pos.array, r = this.rot.array, k = this.ink.array, j = i * 4; for (let c = 0; c < 4; c++) { to[c] = p[j + c]; to[4 + c] = r[j + c]; } to[8] = k[j + 1]; to[9] = k[j + 2];
  }
  /** One of the numbers of sign i in iInk. */
  private tell(i: number, n: number, v: number): void {
    const was = this.live.has(i), b = this.ink.array as Float32Array; if ((was >= 0 ? this.live.all[was + 8 + n] : b[i * 4 + n]) === Math.fround(v)) return;
    const o = this.live.at(i); if (o >= 0) this.live.all[o + 8 + n] = v; else { b[i * 4 + n] = v; this.ink.needsUpdate = true; }
  }
  setChar(i: number, char: string, hand = 0): void { this.tell(i, 0, this.atlas.slot(char, hand)); }
  /** 0..1: how much of the character is written. */
  setProgress(i: number, v: number): void { this.tell(i, 1, v); }
  setOpacity(i: number, v: number): void { this.tell(i, 2, v); }
  setColor(i: number, r: number, g: number, b: number): void { const o = this.live.at(i); if (o >= 0) { const a = this.live.all; a[o + 12] = r; a[o + 13] = g; a[o + 14] = b; } else { this.col.setXYZ(i, r, g, b); this.col.needsUpdate = true; } }
  clear(): void { this.count = 0; this.mesh.geometry.instanceCount = 0; this.live.clear(); }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
