/**
 * Heard words (docs/acts/act2.md §1.1 to §1.3). River people write what they hear, so a word is first a string of paper lights, one for every
 * sound, with the sound written on it. She hangs the string under a board, and finds out which sign says what.
 *
 *   const h = new Heard(ctx, g, { water });
 *   h.board({ id: 'moon', text: 'つき', at: [-7.4, 2.5, -10.6], size: 1.5 });
 *   h.word({ id: 'frogs', text: 'つき', at: () => [x, y, z], thing: 'three frogs' });
 *   h.set({ id: 'four', words: ['frogs', …], boards: ['moon', …], is: { frogs: 'moon', … }, when: () => g.is('up'), right: async () => {…}, wrong: async (miss) => {…} });
 *
 * What it does by itself
 *   tap a string, tap a board (or the other way round, or drag): the lights fly over and hang under the signs, blue = her guess
 *   the same sign on every other board shows the same light, smaller. Two different sounds under one sign knock together: tok, tok
 *   'each': the place answers every word the moment it hangs: right, and it stays, amber; not here, and it flies home (WordSet in src/game/sets.ts; the words are its tags, the boards its leaves)
 *   a board that waits shows an empty light, dashed, under each of its signs; one that has nothing to say yet is blank (sleep, wake), and one that has its word burns low (rest)
 *   a sign she knows carries its amber light for ever, on every board in the place
 * Keys: the nearest speaker with E / Enter, then left and right choose a board, Enter hangs, Esc puts the string back.
 *
 * All lights are four draw calls (plus one for their glow); nothing is made during play, and nothing is sent as a buffer: they always move, so
 * their numbers are uniforms (live() in core/materials).
 */
import { keep } from '../core/keep';
import {
  BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Quaternion, Vector3, type InstancedMesh, type IUniform, type RawShaderMaterial,
} from 'three';
import { audio } from '../audio/index.ts';
import { loosen } from '../core/actor';
import { damp, ease } from '../core/ease';
import { bus } from '../core/events';
import { FX_HIDE } from '../core/look';
import { fxMaterial, live, U, worldMaterial } from '../core/materials';
import type { Not } from '../core/interact';
import type { SceneCtx } from '../core/scene';
import { store } from '../core/store';
import { fx } from '../fx';
import { game } from '../game/game';
import { newSet, WordSet, type SetSave } from '../game/sets';
import type { Stage } from '../game/stage';
import type { InkGlyphs } from '../ink';
import { ink } from '../ink/app';
import { CH_ALWAYS, Geo, type V3 } from '../kit/geo';
import { beats, toBeatRomaji, WORDS } from '../lang';
import type { Lagoon } from './a2s1.water';

const MAX = 72, TILES = 8, ROWS = 4, /** Instead of a sound: an empty light, a dashed outline. */ EMPTY = -2;

// ---------------------------------------------------------------- what the lights look like

const V_HEAD = 'in vec4 iLit; in vec4 iCord; out vec4 vLit; out vec3 vObj;';
/** iLit: syllable, light 0..1, hue (-1 blue, 0 paper, 1 amber), size. iCord: string up to the hook, then the way to the next light. Threads: z = 10 (up) or 11 (to the next). */
const V_BODY = /* glsl */ `
{ vLit = iLit; vObj = position;
  if (position.z > 9.) {
    vec3 top = (instanceMatrix * vec4(0., .54, 0., 1.)).xyz, end = top + (position.z > 10.5 ? iCord.yzw : vec3(0., iCord.x, 0.)); float s = position.y, L = distance(top, end);
    vec3 c = mix(top, end, s); if (position.z > 10.5) c.y -= L * .16 * 4. * s * (1. - s); vec3 d = normalize(end - top + vec3(1e-4, 1e-4, 0.)), side = normalize(cross(d, uFwd));
    wp = c + side * position.x * .013 * step(.02, L); vObj = vec3(9.); n = -uFwd;
  } }`;
const F_HEAD = 'in vec4 vLit; in vec3 vObj; uniform sampler2D uSyl;';
const F_BODY = /* glsl */ `
{ float iz = 24. / dep; vec3 V = normalize(uEye - W);
  if (vObj.x > 8.) { oA = vec4(vec3(.62, .52, .40), .85); oB = vec4(iz, 0., 900., 0.); return; }
  if (vLit.x < -1.5) { // an empty light: only its outline, in dashes, and one sees through it
    float rim = max(dot(N, V), 0.), a = fract(atan(vObj.y, vObj.x) * 2.2282 + .25); if (rim > .58 || a > .62) discard;
    oA = vec4(mix(vec3(.80, .54, .14), vec3(1., .84, .46), vLit.y), .85 - .75 * vLit.y); oB = vec4(iz, 0., 900., 0.); return; }
  float lit = vLit.y, hue = vLit.z, face = max(dot(N, V), 0.), am = max(hue, 0.), bl = max(-hue, 0.), up = vObj.y;
  if (luma(C) < .4) { oA = vec4(mix(C, C + vec3(.30, .15, .04) * am, lit), .74); oB = vec4(iz, vAux.x, 900., 14.); return; }
  float core = smoothstep(.15, 1., face) * (.80 + .20 * (1. - abs(up) * 1.6)), rib = smoothstep(.34, .46, abs(fract(up * 9.) - .5)) * smoothstep(.95, .45, abs(up) * 1.9);
  vec3 pap = mix(vec3(.80, .79, .76), vec3(.985, .965, .91), core), amb = mix(vec3(.90, .46, .15), vec3(1., .92, .66), pow(core, 1.35)), blu = mix(vec3(.20, .42, .80), vec3(.80, .92, 1.), pow(core, 1.2));
  vec3 col = mix(mix(pap, blu, bl * (.35 + .65 * lit)), amb, am * (.35 + .65 * lit)); col *= 1. - rib * .13; col *= .94 + .14 * nf.r;
  // the sound, written on the paper
  if (vObj.z > 0. && vLit.x >= 0.) {
    vec2 b = vec2(vObj.x / .92 + .5, .5 - (up + .01) / .74); 
    if (b.x > .01 && b.x < .99 && b.y > .01 && b.y < .99) { vec2 cell = vec2(mod(vLit.x, ${TILES}.), floor(vLit.x / ${TILES}. + .001)); float t = texture(uSyl, (cell + b) / vec2(${TILES}., ${ROWS}.), -.7).r; col = mix(col, mix(vec3(.10, .09, .12), vec3(.16, .07, .03), am), smoothstep(.28, .62, t) * .94); }
  }
  oA = vec4(col, .05 + .10 * (1. - face)); oB = vec4(iz, vAux.x, 900., 15.); return; }`;

/** The glow. A word that waits for its board (blue) reaches twice as far: it also lights whoever says it. */
const G_VERT = /* glsl */ `
precision highp float; in vec3 position; in vec4 iAt; in vec4 iLit; uniform mat4 viewMatrix, projectionMatrix; uniform float uTime; out vec2 vP; out vec3 vC; out float vDep;
void main() { float k = iLit.y * abs(iLit.z), f = .95 + .05 * sin(uTime * 6. + iAt.x * 5.) * sin(uTime * 2.7 + iAt.z); vP = position.xy; vC = (iLit.z > 0. ? vec3(1., .58, .20) : vec3(.15, .30, .58)) * min(k, .9) * f;
  vec4 p = viewMatrix * vec4(iAt.xyz, 1.); vDep = -p.z - iAt.w * .7; p.xy += position.xy * iAt.w * (iLit.z < 0. ? 4.4 : 2.5) * step(.01, k); gl_Position = projectionMatrix * p; }`;
const G_FRAG = 'precision highp float;' + FX_HIDE + /* glsl */ `
in vec2 vP; in vec3 vC; in float vDep; uniform vec4 uNight; layout(location = 0) out vec4 o;
void main() { float r = length(vP), a = max(0., 1. - r); if (a <= 0. || hiddenAt(vDep)) discard; a = a * a * (.20 + .75 * a * a); o = vec4(vC * a * uNight.x, 0.); }`;

/** One paper light. Moves like something hanging on a string. */
class Light {
  x = -0; y = -60.5; z = -0; vx = -0; vy = -0; vz = -0; tx = -0; ty = -0; tz = -0;                                    // -0: a fraction from the start, so that the browser never has to change its mind
  size = -0; sizeTo = -0; lit = -0; litTo = 0.75; hue = -0; hueTo = -0; tile = -1; cord = -0; swing = -0; knock = 0; delay = -0; stiff = 1.0001;
  next: Light | null = null; link = 0;
  /** The hook it hangs from; boards may move, so the way there is worked out every frame. */
  hook: Slot | null = null; hs = -0; hx = -0;
  constructor(readonly i: number, readonly phase: number) {}
  to(x: number, y: number, z: number): void { this.tx = x; this.ty = y; this.tz = z; }
  /** Its hook moves: it goes along, and swings only a little. */
  ride(o: Slot, dx: number, dy: number, dz: number): void { if (this.hook !== o) return; this.x += dx; this.y += dy; this.z += dz; }
  jump(): void { this.x = this.tx; this.y = this.ty; this.z = this.tz; this.vx = this.vy = this.vz = 0; this.size = this.sizeTo; this.lit = this.litTo; this.hue = this.hueTo; }
}

export interface BoardDef {
  id: string; text: string;
  /** Middle of the signs, and the edge of one sign in metres. */
  at: V3; size: number; yaw?: number;
  /** Can a string be hung here? false: it only shows what is known (the umbrella stand, the woodpecker's door). */
  hang?: boolean;
  /** Size of a light under it, share of the sign. */
  light?: number;
  /** Pale writing on a dark board. */
  pale?: boolean;
  /** Its lights have said what they had to say. */
  quiet?: () => boolean;
  /** Not there yet. */
  when?: () => boolean;
  /** What the board is called in the fox's hint lines. */
  thing?: string;
  /** Click ball, metres. */
  r?: number;
  /** Runs when it is tapped and there is nothing to hang. */
  tap?: () => void | Promise<void>;
}
export interface WordDef {
  id: string; text: string;
  /** Middle of the string while it waits with whoever says it. */
  at: () => V3;
  /** 'three frogs' */
  thing: string;
  /** Who can be tapped to take the string: a point and a radius. Default: the string. */
  who?: () => V3; r?: number;
  when?: () => boolean;
  /** She has brought it to a board that says the same word and is not meant (the empty umbrella stand on the pier): the answer of its owner. */
  twin?: () => void;
  /** Said again whenever it is taken: gestures, mouths. */
  say?: () => void;
  size?: number;
}
export interface HeardSetDef {
  id: string; words: readonly string[]; boards: readonly string[]; is: Readonly<Record<string, string>>;
  when?: () => boolean;
  /** 'wind' (default): all together, when the last one hangs. 'now' = the only light and the only hook. 'each' = every word is answered the moment it hangs. */
  judge?: 'wind' | 'now' | 'each';
  /** 'each': this one belongs here, and it is the n-th that does. `right` comes when the last one has finished. */
  yes?: (word: string, board: string, n: number) => void | Promise<void>;
  /** 'each': not here. The place plays its joke while the lights fly home. */
  no?: (word: string, board: string) => void;
  /** Its answer is a whole journey: whoever watches from outside need not wait for the end of it. */
  long?: boolean;
  hung?: (word: string, board: string) => void; taken?: (word: string) => void;
  /** While the wind passes (about a second). */
  test?: () => void;
  right?: () => void | Promise<void>;
  /** Not right. `drop` = the word that goes home, from the third miss on. Resolves when she may go on. */
  wrong?: (miss: number, drop: string | null) => void | Promise<void>;
}

interface Slot { sign: string; a: Light; b: Light; hx: number; hy: number; hz: number; /** The middle of the empty light that hangs from it. */ readonly ring: Vector3 }
export class Board {
  readonly slots: Slot[] = []; first = 0; word: Word | null = null;
  /** Its word is found: the lights burn low, and it steps back behind those that still wait. */ low = false;
  /** 0 while its signs are still being written: no light under them yet. */ ready = true;
  readonly pos = new Vector3(); readonly mid = new Vector3(); shown = 1; readonly quat = new Quaternion();
  constructor(readonly def: BoardDef) { this.pos.set(...def.at); }
  get size(): number { return this.def.size; }
  get lightSize(): number { return this.def.size * (this.def.light ?? 0.74); }
}
export class Word {
  readonly lights: Light[] = []; readonly signs: string[]; readonly sounds: string[]; readonly pos = new Vector3(); /** Where each of its lights is. */ readonly marks: Vector3[] = []; board: Board | null = null; there = false; pulse = -0; set: HeardSet | null = null;
  constructor(readonly def: WordDef) { this.signs = beats(def.text); this.sounds = toBeatRomaji(def.text).split('-'); }
}
const none = (): Record<string, SetSave> => ({}); // (out here: the store remembers it, and with it everything it can see)
export class HeardSet {
  readonly rules: WordSet; busy = false; idle = 0; private round = 0;
  constructor(readonly h: Heard, readonly def: HeardSetDef) {
    const all = store.section('heard', none), key = `${h.ctx.id}/${def.id}`; all[key] ??= newSet();
    this.rules = new WordSet(def.words.map((w) => ({ id: w, is: [def.is[w]] })), (b) => b, all[key], () => store.touch());
    if (def.judge === 'each') for (const w of def.words) if (!this.done && this.rules.save.on[w] !== undefined && !this.right(w)) delete this.rules.save.on[w]; // (a climb from the days when nobody said anything until the last one hung)
  }
  /** This word hangs where it belongs. */
  right(word: string): boolean { return this.rules.isRight(word); }
  /** How many do. */
  get count(): number { let n = 0; for (const w of this.def.words) if (this.right(w)) n++; return n; }
  get done(): boolean { return this.rules.done; }
  /** Somebody has said the first of its words (or one hangs already): from then on its boards ask for one. Before that the lights under them would ask for something that is not there yet. */
  get begun(): boolean { return this.began ||= this.count > 0 || this.def.words.some((w) => this.h.said_(w)); } private began = false;
  get open(): boolean { return !this.done && !this.busy && (this.def.when?.() ?? true); }
  boardOf(word: string): string | null { return this.rules.leafOn(word); }
  /** Everything about this set as if it had been solved (coming back to the place). */
  finish(): void { for (const w of this.def.words) this.rules.save.on[w] = this.def.is[w]; this.rules.save.done = this.rules.save.told = true; }
  touched(): number { return ++this.round; }
  get now(): number { return this.round; }
}

const tmp = new Vector3(), dir = new Vector3(), org = new Vector3(), Q0: [number, number, number, number] = [0, 0, 0, 1], P0: [number, number, number] = [0, 0, 0];

export class Heard {
  readonly boards = new Map<string, Board>(); readonly words = new Map<string, Word>(); readonly sets: HeardSet[] = []; private readonly all: Word[] = [];
  /** The string in her hand. */
  held: Word | null = null;
  /** She tapped a board first. */
  wants: Board | null = null;
  /** Seconds that known lights still burn high (after the great flood). */
  bright = -0;
  /** Extra wind on the lights, 0..1. */
  gust = -0;
  private readonly lights: Light[] = []; private readonly mesh: InstancedMesh; private readonly glow: Mesh;
  private readonly lit: InstancedBufferAttribute; private readonly cord: InstancedBufferAttribute; private readonly at: InstancedBufferAttribute;
  private readonly signs: InkGlyphs; private readonly syl = new Map<string, number>(); private readonly pen: CanvasRenderingContext2D; private readonly tex: IUniform<WebGLTexture | null> = { value: null };
  /** The board her string is over now: there it snaps in. */ private over: Board | null = null;
  private focus = -1; private keysOff: (() => void) | null = null; private t = -0; private flying = 0;
  readonly water: Lagoon | null;

  constructor(readonly ctx: SceneCtx, readonly g: Stage, o: { water?: Lagoon; signs?: number; font?: string } = {}) {
    this.water = o.water ?? null;
    this.signs = ink.signs(ctx, o.signs ?? 64);
    // the sounds, written once into a small texture
    const c = document.createElement('canvas'); c.width = TILES * 128; c.height = ROWS * 128; this.pen = c.getContext('2d', { willReadFrequently: true })!; this.pen.fillStyle = '#000'; this.pen.fillRect(0, 0, c.width, c.height);
    this.font = o.font ?? "italic 400 84px Fell, 'IM Fell Double Pica', Georgia, serif";
    // geometry: a round paper lantern with black rims, and two threads
    const k = ctx.geo(71); k.paint({ word: CH_ALWAYS, line: 'normal' });
    k.group(() => {
      k.lathe([[0.17, -0.455], [0.375, -0.365], [0.49, -0.13], [0.49, 0.13], [0.375, 0.365], [0.17, 0.455]], { sides: 12, crease: 180, color: '#ffffff', kind: 'paper' });
      k.cyl(0.19, 0.19, 0.07, { sides: 8, color: '#1b191d', kind: 'wood' }).move(0, -0.52, 0); k.cyl(0.19, 0.19, 0.07, { sides: 8, color: '#1b191d', kind: 'wood' }).move(0, 0.45, 0);
    });
    for (const z of [10, 11]) { const s = k.begin({ kind: 'matte', color: '#fff', line: 'thin' }); let p = -1; for (let i = 0; i <= 8; i++) { const a = k.v(-1, i / 8, z), b = k.v(1, i / 8, z); if (p >= 0) k.q(p, p + 1, b, a); p = a; } k.end(s); if (z === 10) void 0; }
    const geo = k.bake(), zero = () => new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
    this.lit = zero(); this.cord = zero(); this.at = zero();
    geo.setAttribute('iLit', this.lit); geo.setAttribute('iCord', this.cord);
    const m = worldMaterial({ inst: true, double: true, head: 'LIGHT_HEAD', vert: V_BODY, surface: F_BODY, uniforms: { uSyl: this.tex as IUniform } });
    m.vertexShader = m.vertexShader.replace('LIGHT_HEAD', V_HEAD); m.fragmentShader = m.fragmentShader.replace('LIGHT_HEAD', F_HEAD); live(m, ['instanceMatrix', 'iaux', 'iLit', 'iCord']);
    // where a light hangs, and nothing else, is what the mirror and the shadow need
    this.mesh = ctx.instances(geo, Array.from({ length: MAX }, () => ({ at: [0, -60, 0] as V3 })), { material: ctx.own(m), shadow: false }); this.mesh.frustumCulled = false; this.mesh.name = 'lights';
    const q = new InstancedBufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute('iAt', this.at); q.setAttribute('iLit', this.lit); q.instanceCount = MAX;
    this.glow = new Mesh(q, ctx.own(live(fxMaterial(G_VERT, G_FRAG, { uTime: U.uTime, uNight: U.uNight, ...ctx.app.pipe.fxUniforms }), ['iAt', 'iLit'], 200))); this.glow.frustumCulled = false; ctx.mesh(this.glow, 'fx');
    for (let i = 0; i < MAX; i++) this.lights.push(new Light(i, i * 2.399));
    ctx.onUpdate((dt) => this.update(dt));
    ctx.on('walk:click', () => { this.release(); this.wants = null; });
    ctx.on('action', (e) => { if (e.name === 'menu') this.release(); });
    const back = () => this.upload(); ctx.app.canvas.addEventListener('webglcontextrestored', back);
    ctx.own({ dispose: () => { ctx.app.canvas.removeEventListener('webglcontextrestored', back); this.keysOff?.(); if (this.tex.value) ctx.app.pipe.gl.deleteTexture(this.tex.value); } });
    publish(this); loosen(this, this.lights[0]);
  }
  private readonly font: string;
  private used = 0;
  private light(): Light { const l = this.lights[this.used++]; if (!l) throw new Error(`Scene ${this.ctx.id}: more than ${MAX} lights`); return l; }
  private tile(s: string): number { let i = this.syl.get(s); if (i === undefined) { i = this.syl.size; if (i >= TILES * ROWS) throw new Error('heard: too many different sounds'); this.syl.set(s, i); } return i; }
  /** After the last board and word: writes the sounds. Wait for the font first (ui/fonts loadFonts). */
  async ready(fonts?: Promise<unknown>): Promise<void> {
    try { await fonts; } catch { /* the fallback font will do */ }
    const p = this.pen; p.textAlign = 'center'; p.textBaseline = 'alphabetic'; p.font = this.font;
    for (const [s, i] of this.syl) { const x = (i % TILES) * 128, y = Math.floor(i / TILES) * 128; p.fillStyle = '#000'; p.fillRect(x, y, 128, 128); p.fillStyle = '#fff'; p.strokeStyle = '#fff'; p.lineWidth = 1.6; const w = p.measureText(s).width, k = Math.min(1, 82 / w); p.save(); p.translate(x + 64, y + 82); p.scale(k, 1); p.fillText(s, 0, 0); p.strokeText(s, 0, 0); p.restore(); }
    keep(p.canvas as HTMLCanvasElement); this.upload(); this.refresh(true); this.mesh.count = this.used;
  }
  private upload(): void {
    const gl = this.ctx.app.pipe.gl, T = gl.TEXTURE_2D, t = (this.tex.value = gl.createTexture()!);
    gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(T, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, this.pen.canvas); gl.generateMipmap(T);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.ctx.app.pipe.lean.unit15();
  }

  // ---------------------------------------------------------------- boards, words, sets

  board(d: BoardDef): Board {
    const b = new Board(d), cs = [...d.text], n = cs.length; this.boards.set(d.id, b);
    b.first = this.signs.count;
    for (let i = 0; i < n; i++) { this.signs.add(cs[i], { position: d.at, size: d.size, style: d.pale ? 'paint' : 'ink', ...(d.pale ? { color: [0.95, 0.92, 0.84] as [number, number, number] } : {}), hand: cs.indexOf(cs[i]) < i ? 1 : 0, wet: 0.2 }); b.slots.push({ sign: cs[i], a: this.light(), b: this.light(), hx: 0, hy: 0, hz: 0, ring: new Vector3() }); }
    this.place(b, d.at, d.yaw ?? 0);
    this.g.sign({ id: `board.${d.id}`, text: d.text, at: d.at, size: d.size, drawn: false, touch: false, notice: 90, when: () => b.shown > 0.5 });     // what stands on it counts as seen as soon as it is in the picture
    this.ctx.interact({ id: `board:${d.id}`, at: { pos: b.mid }, lift: 0, r: d.r ?? d.size * (0.62 + 0.45 * n), remote: true, priority: 0.1, sign: d.text, mum: true, when: () => this.live(b), not: () => this.mute(b), use: () => this.tapBoard(b) });
    // Gold is where it goes, she has learned that in Act I. So every empty light is a place of its own for a click and for a string that is let go, larger than what glows; with a string in her hand nothing else wins there,
    // not the ground, not she, not the fox. (The judge, 28 December: the glow hung below the board's click ball. A click on the gold sent her there with empty hands, and nobody said a word.)
    const me = this; if (d.hang !== false) for (const [i, o] of b.slots.entries()) this.ctx.interact({ id: `board:${d.id}:${i}`, at: { pos: o.ring }, lift: 0, r: b.lightSize * 0.9, remote: true, pointer: true, quiet: true, touch: 'paper', get priority(): number { return me.held ? 0.9 : 0.32; }, when: () => this.waits(b) && this.live(b), not: () => (this.waits(b) ? this.mute(b) : false), use: () => this.tapBoard(b) });
    return b;
  }
  /** Boards on something that moves: call it when it has moved. `quat` turns the board as a whole. */
  place(b: Board, at: V3, yaw = 0, quat?: Quaternion): void {
    const s = b.size, n = b.slots.length, q = b.quat; if (quat) q.copy(quat); else q.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
    b.pos.set(at[0], at[1], at[2]); Q0[0] = q.x; Q0[1] = q.y; Q0[2] = q.z; Q0[3] = q.w;
    for (let i = 0; i < n; i++) {
      const o = b.slots[i], hx = (i - (n - 1) / 2) * s * 1.02;
      tmp.set(hx, 0, s * 0.05).applyQuaternion(q); P0[0] = at[0] + tmp.x; P0[1] = at[1] + tmp.y; P0[2] = at[2] + tmp.z; this.signs.place(b.first + i, P0, Q0, s * 0.94);
      tmp.set(hx + s * 0.06, -s * 0.76, s * 0.10).applyQuaternion(q); const x = at[0] + tmp.x, y = at[1] + tmp.y, z = at[2] + tmp.z, dx = (x - o.hx) * 0.93, dy = (y - o.hy) * 0.93, dz = (z - o.hz) * 0.93; o.hx = x; o.hy = y; o.hz = z; o.ring.set(x, y - b.lightSize * 0.64, z + 0.02);
      o.a.ride(o, dx, dy, dz); o.b.ride(o, dx, dy, dz); if (b.word && i < b.word.lights.length) b.word.lights[i].ride(o, dx, dy, dz);
    }
    b.mid.set(at[0], at[1] - s * 0.35, at[2]);
  }
  /** A board that nobody has asked for yet is blank, and nothing on it can be clicked. */
  sleep(id: string): void { const b = this.boards.get(id)!; b.low = false; b.ready = false; this.show(b, 0); for (let i = 0; i < b.slots.length; i++) this.signs.setProgress(b.first + i, 0); this.refresh(); }
  /** Its turn: the brush writes its signs, one after the other, and under each of them hangs an empty light. `sec` = 0: it has been awake for a while. */
  async wake(id: string, sec = 0.7): Promise<void> {
    const b = this.boards.get(id)!, n = b.slots.length, set = (k: number): void => { for (let i = 0; i < n; i++) this.signs.setProgress(b.first + i, Math.max(0, Math.min(1, k * n - i))); };
    if (b.shown > 0.5 && b.ready) { this.rest(id, false); if (sec) this.nod(b); return; } b.low = false; b.ready = sec <= 0; this.show(b, 1); if (sec <= 0) { set(1); this.refresh(); return; }
    set(0); for (let i = 0; i < n; i++) audio.sfx('brushdown', { delay: (i * sec) / n, gain: 0.5, pan: this.pan(b.pos.x, b.pos.y, b.pos.z) });
    await this.ctx.tween(sec, set, ease.linear); if (b.shown < 0.5) return; b.ready = true; this.refresh();
  }
  /** Its word is found: it steps back. */
  rest(id: string, on = true): void { const b = this.boards.get(id)!; if (b.low === on) return; b.low = on; for (let i = 0; i < b.slots.length; i++) this.signs.setOpacity(b.first + i, on ? 0.5 : 1); this.refresh(); }
  /** Look here: its lights swing. */
  nod(board: Board | string): void { const b = typeof board === 'string' ? this.boards.get(board)! : board; for (const o of b.slots) { o.a.vy += 0.8; o.b.vy += 0.8; } }
  /** She reads it out loud: sign after sign. */
  read(id: string, gap = 0.3): void { const b = this.boards.get(id)!; b.slots.forEach((_, i) => { this.ctx.after(i * gap, () => { this.blink(b, i, true); }); }); }
  /** Does this board wait for a word right now? */
  private waits(b: Board): boolean { if (!b.ready || b.low || b.word || b.shown <= 0.5) return false; for (const s of this.sets) if (s.def.judge === 'each' && !s.done && s.def.boards.includes(b.def.id) && s.begun) return true; return false; }
  /** Is this word in the air? */ said_(id: string): boolean { const w = this.words.get(id); return !!w && this.here(w); }
  /** How much of a board's writing is there, 0..1. */
  show(b: Board, k: number): void { const on = b.shown > 0.5; b.shown = k; if (on !== k > 0.5) this.refresh(); for (let i = 0; i < b.slots.length; i++) this.signs.setOpacity(b.first + i, k); }
  word(d: WordDef): Word {
    const w = new Word(d); this.words.set(d.id, w); this.all.push(w);
    for (const s of w.sounds) { const l = this.light(); l.tile = this.tile(s); l.sizeTo = 0; w.lights.push(l); }
    for (let i = 0; i + 1 < w.lights.length; i++) w.lights[i].next = w.lights[i + 1];
    this.ctx.interact({ id: `word:${d.id}`, at: { pos: w.pos }, lift: 0, r: d.r ?? 0.95, remote: true, priority: 0.25, when: () => !w.board && this.setOf(w)?.open === true && this.here(w), use: () => this.tapWord(w) });
    // Every light can be taken by itself: whoever pulls a string pulls the light under her pointer, and that hangs in the air beside the one who said it (a player pulled three times, and nothing happened).
    w.lights.forEach((_, i) => { const pos = new Vector3(); w.marks.push(pos); this.ctx.interact({ id: `word:${d.id}:${i}`, at: { pos }, lift: 0, r: (d.size ?? 0.68) * 0.66, remote: true, pointer: true, quiet: true, touch: 'paper', priority: 0.3, not: false, when: () => this.held !== w && !w.board && this.setOf(w)?.open === true && this.here(w), use: () => this.tapWord(w) }); });
    return w;
  }
  set(d: HeardSetDef): HeardSet { const s = new HeardSet(this, d); this.sets.push(s); for (const w of d.words) { const b = s.boardOf(w), W = this.words.get(w)!; W.set = s; if (b) { const B = this.boards.get(b); if (B) { W.board = B; B.word = W; } } } return s; }
  setOf(w: Word): HeardSet | null { return w.set; }
  private here(w: Word): boolean { return w.def.when?.() ?? true; }
  private openSet(b: Board): HeardSet | null { for (let i = 0; i < this.sets.length; i++) { const s = this.sets[i]; if (s.def.boards.includes(b.def.id) && s.open) return s; } return null; }
  private live(b: Board): boolean { return b.shown > 0.5 && (b.def.when?.() ?? true) && (!!this.openSet(b) || !!b.def.tap); }
  /** A click on a board that is still blank. True = it has had its answer. */
  blank: ((b: Board) => boolean) | null = null;
  /** Clicked while nothing can hang on it: it says itself, if she has heard what it says. */
  private mute(b: Board): Not {
    if (b.shown <= 0.5) return this.blank?.(b) ?? false; if (this.held && this.twin(this.held, b)) { this.release(); return true; } if (b.word) { this.speak(b.word); this.says(b); return true; }
    if (this.g.knows(b.def.text)) { this.says(b); [...b.def.text].forEach((c, i) => { this.ctx.after(i * 0.24, () => { audio.beat(c, 0.7, this.pan(b.pos.x, b.pos.y, b.pos.z)); }); }); return true; }
    return { say: ['not.2-1.board1', 'not.2-1.board2'], why: 'later' };
  }
  /** … and a slip says what it means, for whoever comes back to it: the sound alone is no answer to somebody who plays without sound. (Jonas clicked かわ after the crab had taken its lights, and nothing happened.) */
  private said = -9;
  private says(b: Board): void {
    const k = WORDS.find((x) => x.kana === b.def.text && x.kanji)?.kanji, kanji = k && this.g.knows(k) ? k : undefined, w = game.lookup(kanji ?? b.def.text), t = this.ctx.time; if (w?.state !== 'known' || !w.meaning || t - this.said < 3.4) return; this.said = t;
    game.ui.label({ at: [b.pos.x, b.pos.y + b.size * 0.95, b.pos.z], ...(kanji ? { kanji } : {}), kana: b.def.text, meaning: w.meaning, seconds: 2.8 });
  }
  sound(sign: string): string { return toBeatRomaji(sign); }

  // ---------------------------------------------------------------- her hands

  private tapWord(w: Word): void {
    const s = this.setOf(w); if (!s?.open || w.board) return;
    this.g.progress();
    if (this.held === w) { this.release(); return; }
    w.def.say?.(); this.speak(w);
    const target = this.wants; // it lies in her hand now: also the first one of all is hung up by her, not by itself
    if (target && s.def.boards.includes(target.def.id)) { this.wants = null; this.hang(w, target); return; }
    this.take(w);
  }
  private take(w: Word): void {
    const each = w.set?.def.judge === 'each'; this.release(); this.held = w; this.over = null; this.focus = -1; w.pulse = 1; audio.sfx(each ? 'lift' : 'leaf', { pan: this.pan(w.pos.x, w.pos.y, w.pos.z) });
    if (each) { let i = 0; for (const b of this.boards.values()) if (this.waits(b)) audio.sfx('glow', { pan: this.pan(b.pos.x, b.pos.y, b.pos.z), delay: 0.12 + 0.1 * i++ }); } // every place that could take it calls
    for (const l of w.lights) { l.litTo = 1; l.stiff = 1.5; }
    this.refresh(); this.listen(true); this.drag = this.ctx.app.input.down; this.dragX = this.ctx.app.input.x; this.dragY = this.ctx.app.input.y;
  }
  private drag = false; private dragX = 0; private dragY = 0;
  /** Puts the string back where it came from. */
  release(): void { const w = this.held; if (!w) return; this.held = null; this.listen(false); for (const l of w.lights) { l.litTo = 0.75; l.stiff = 1; } audio.sfx('unhang', { gain: 0.6 }); this.refresh(); }
  private tapBoard(b: Board): void | Promise<void> {
    const s = this.openSet(b); this.g.progress();
    if (!s) return b.def.tap?.();
    if (this.held && s.def.words.includes(this.held.def.id)) { this.hang(this.held, b); return; }
    if (b.word) { const w = b.word; if (s.def.judge === 'each') { this.speak(w); this.says(b); return; } this.unhang(w); this.take(w); return; }
    const left = s.def.words.filter((x) => !this.words.get(x)!.board && this.here(this.words.get(x)!));
    if (left.length === 1) { const w = this.words.get(left[0])!; this.speak(w); this.hang(w, b); return; }
    // the board first: every string that could come here stirs
    this.wants = b; audio.sfx('leaf'); for (const x of left) { const w = this.words.get(x)!; w.pulse = 1; for (const l of w.lights) l.vy += 1.6; }
  }
  private unhang(w: Word): void { const s = this.setOf(w)!, b = w.board; if (!b) return; s.rules.take(w.def.id); s.touched(); w.board = null; b.word = null; s.def.taken?.(w.def.id); audio.sfx('unhang'); this.refresh(); }
  /** Hangs a string under a board. Whoever hung there goes home. */
  hang(w: Word, b: Board): void {
    const s = this.setOf(w); if (!s?.open) return;
    if (this.held === w) { this.held = null; this.listen(false); }
    this.wants = null;
    if (w.board === b) return;
    if (s.def.judge === 'each' && b.word) { audio.sfx('no', { pan: this.pan(b.pos.x, b.pos.y, b.pos.z) }); for (const l of [...b.word.lights, ...w.lights]) l.vx += 1.2; s.def.no?.(w.def.id, b.def.id); this.refresh(); return; } // that one has its word
    if (b.word && b.word !== w) { const o = b.word; o.board = null; s.rules.take(o.def.id); s.def.taken?.(o.def.id); b.word = null; }
    if (w.board) w.board.word = null;
    s.rules.put(w.def.id, b.def.id); w.board = b; b.word = w; const round = s.touched();
    this.flying++;
    w.lights.forEach((l, i) => { l.delay = i * 0.13; l.stiff = 1; l.litTo = 0.95; this.ctx.after(0.42 + i * 0.13, () => { if (w.board !== b) return; audio.beat(w.signs[i], 0.8, this.pan(l.tx, l.ty, l.tz)); if (s.def.judge !== 'each') audio.sfx('hang', { gain: 0.5, pan: this.pan(l.tx, l.ty, l.tz), pitch: i * 2 }); l.vy -= 0.8; }); });
    this.g.progress(); game.lex.see(w.def.text, `${this.g.place}:~string`, { heard: true });
    s.def.hung?.(w.def.id, b.def.id);
    this.refresh(); const near = w.lights[0]; if (near) this.ctx.app.lens.look([near.tx, near.ty + 0.7, near.tz], 1.9, 1.3); // does it fit? The camera goes and looks
    this.ctx.after((s.def.judge === 'each' ? 0.40 : 0.55) + w.lights.length * 0.13, () => { this.flying--; if (s.def.judge === 'each') { if (w.board === b && s.now === round) void this.answer(s, w, b); } else if (s.now === round && s.rules.full) void this.judge(s, round); });
  }
  /** 'each': the world says at once whether this is where it belongs. */
  private async answer(s: HeardSet, w: Word, b: Board): Promise<void> {
    const id = w.def.id, pan = this.pan(b.pos.x, b.pos.y, b.pos.z), save = s.rules.save;
    if (!s.right(id)) { // the lights knock together, the place has its joke, and they are back where they came from
      save.tries++; save.misses++; audio.sfx('no', { pan }); w.lights.forEach((l, i) => { l.vx += i % 2 ? -2.6 : 2.6; l.litTo = 0.3; }); s.def.no?.(id, b.def.id); await this.ctx.wait(0.42);
      if (w.board === b) { s.rules.take(id); s.touched(); w.board = null; b.word = null; for (const l of w.lights) l.litTo = 0.75; } this.refresh(); store.touch(); return;
    }
    const n = s.count, all = n === s.def.words.length; s.busy = true; this.release(); this.wants = null; if (all) { s.rules.judge(); s.rules.told(); } confirm(this.g, [...new Set(w.signs)], `boards-${s.def.id}`); store.save(); // first of all: whoever leaves now has learned them
    audio.yes(n, s.def.words.length, { pan }); w.lights.forEach((l, i) => { l.hueTo = 1; l.litTo = 1; l.vy += 0.9; fx.sparkle([l.tx, l.ty, l.tz + 0.2], { size: b.lightSize * 0.9, n: 9, quiet: true, delay: i * 0.08 }); }); this.water?.ring(b.pos.x, b.pos.z + 0.3, 0.7); this.refresh(); this.g.progress();
    await s.def.yes?.(id, b.def.id, n); if (all) await s.def.right?.(); s.busy = false; store.save(); this.refresh();
  }
  private async judge(s: HeardSet, round: number): Promise<void> {
    const c = this.ctx;
    if (s.def.judge !== 'now') { await c.wait(0.45); if (s.now !== round || !s.rules.full || s.busy || s.done) return; }
    s.busy = true; this.release(); this.wants = null; store.save();
    if (s.def.judge !== 'now') {
      audio.sfx('windtest'); s.def.test?.();
      const list = s.def.words.map((w) => this.words.get(w)!.board!).sort((a, b) => a.pos.x - b.pos.x);
      for (let i = 0; i + 1 < list.length; i++) void this.g.wind.send([list[i].pos.x, list[i].pos.y + 0.6, list[i].pos.z + 0.4], [list[i + 1].pos.x, list[i + 1].pos.y + 0.6, list[i + 1].pos.z + 0.4], { seconds: 1, delay: i * 0.14, width: 4 });
      void c.tween(1.7, (k) => { this.gust = Math.sin(k * Math.PI); }, ease.linear);
      await c.wait(1.25);
    }
    const v = s.rules.judge();
    if (v.right) { s.rules.told(); confirm(this.g, [...new Set(s.def.words.flatMap((w) => this.words.get(w)!.signs))], `boards-${s.def.id}`); } // first of all: whoever leaves now has learned them
    store.save();
    if (v.right) {
      const order = s.def.words.map((w) => this.words.get(w)!).sort((a, b) => a.board!.pos.x - b.board!.pos.x);
      for (const w of order) { audio.cue('word'); w.lights.forEach((l) => { l.hueTo = 1; l.litTo = 1; l.vy += 0.9; }); if (this.water) this.water.ring(w.board!.pos.x, w.board!.pos.z + 0.3, 0.7); await c.wait(s.def.judge === 'now' ? 0.35 : 0.42); }
      this.refresh();
      if (s.def.judge !== 'now') { audio.sfx('right'); audio.cue('solved'); }
      this.g.progress();
      await s.def.right?.();
      s.busy = false; store.save();
      return;
    }
    audio.sfx('wrong'); this.g.fox.shrug();
    let drop: string | null = null;
    if (v.drop) drop = v.drop;
    await s.def.wrong?.(v.misses, drop);
    if (drop) { const w = this.words.get(drop)!; s.busy = false; this.unhang(w); }
    s.busy = false; this.refresh(); game.checkpoint();
  }
  /** Says a word once more: its lights glow one after the other, each with its note. */
  /** The lights of a board that only shows what is known (the woodpecker's door) go out: white paper, but one can still read them. */
  dark(b: Board): void { for (const o of b.slots) { o.a.hueTo = 0; o.a.litTo = 0.05; } }
  /** One of them glows for a moment; with `sound` it is lit for good, swings and says it. */
  blink(b: Board, i: number, sound = false): void { const o = b.slots[i], l = o?.a; if (!l) return; if (!sound) { l.hue = 0.55; l.lit = 0.8; return; } l.hue = l.hueTo = 1; l.lit = 1.4; l.litTo = 0.95; l.vy += 0.9; audio.beat(o.sign, 0.8, this.pan(l.x, l.y, l.z)); }
  speak(w: Word): void { w.lights.forEach((l, i) => { this.ctx.after(i * 0.24, () => { l.lit = 1.15; l.vy += 0.7; audio.beat(w.signs[i], 0.7, this.pan(l.x, l.y, l.z)); audio.sfx('say', { who: 'river', gain: 0.5, pitch: i * 2, pan: this.pan(l.x, l.y, l.z) }); }); }); }

  // ---------------------------------------------------------------- keyboard

  /** Every board it could hang under now, from left to right. */
  private choice(w: Word): Board[] { return this.setOf(w)!.def.boards.map((b) => this.boards.get(b)!).filter((b) => b.shown > 0.5).sort((a, b) => a.pos.x - b.pos.x); }

  private listen(on: boolean): void {
    this.keysOff?.(); this.keysOff = null; if (!on) return;
    const f = (e: KeyboardEvent) => {
      const w = this.held; if (!w || this.ctx.app.input.locked) return;
      const list = this.choice(w), n = list.length; if (!n) return;
      const d = e.code === 'ArrowRight' || e.code === 'KeyD' ? 1 : e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 0;
      if (d) this.focus = this.focus < 0 ? (d > 0 ? 0 : n - 1) : (this.focus + d + n) % n;
      else if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') && this.focus >= 0) this.hang(w, list[this.focus]);
      else if (e.code === 'Escape') this.release(); else return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', f, { capture: true }); this.keysOff = () => window.removeEventListener('keydown', f, { capture: true });
  }
  /** 'board:me', and 'board:me:eye' = another thing that means the same board. */
  private boardOf(id: string | undefined): Board | null { return id?.startsWith('board:') ? this.boards.get(id.slice(6).split(':')[0]) ?? null : null; }
  /** Brought to a board with the very same word that is not the one: a good thought, and whoever owns the word says so. */
  private twin(w: Word, b: Board): boolean { if (!w.def.twin || b.def.text !== w.def.text || this.setOf(w)!.def.boards.includes(b.def.id)) return false; this.g.progress(); this.speak(w); w.def.twin(); return true; }
  private aim(w: Word): Board | null {
    const s = this.setOf(w)!;
    if (this.focus >= 0) return this.choice(w)[this.focus] ?? null;
    const h = this.boardOf(this.ctx.app.hover?.id); return h && s.def.boards.includes(h.def.id) ? h : null;
  }

  // ---------------------------------------------------------------- which light hangs where

  /** Works out every light from the rules: what is known, what hangs, what follows from it on the other boards. */
  refresh(now = false): void {
    const guess = (sign: string, not: Board): string[] => { const out: string[] = []; for (const w of this.words.values()) if (w.board && w.board !== not && w.set?.def.judge !== 'each') w.signs.forEach((_, i) => { if (w.board!.slots[i]?.sign === sign && !out.includes(w.sounds[i])) out.push(w.sounds[i]); }); return out; };
    for (const b of this.boards.values()) { const waits = this.waits(b); b.slots.forEach((o, i) => {
      const known = this.known(o.sign) ? this.sound(o.sign) : null, mine = b.word ? b.word.sounds[i] : null, list: { s: string; hue: number; k: number }[] = [];
      if (known !== null && known !== mine && !b.def.quiet?.()) list.push({ s: known, hue: 1, k: b.word ? 1 : 0.86 });
      if (known === null) for (const s of guess(o.sign, b)) if (s !== mine && list.length < 2) list.push({ s, hue: -1, k: 0.68 });
      const clash = list.length + (mine !== null ? 1 : 0) > 1;
      for (const [n, l] of [o.a, o.b].entries()) {
        if (waits && n === 1) { // the empty place
          if (l.tile !== EMPTY || l.size < 0.05) { l.tile = EMPTY; l.hue = 0; l.lit = 0; } l.sizeTo = b.lightSize * 1.02; l.hueTo = 0; l.litTo = this.held ? 1 : 0.42; l.knock = 0; this.under(l, o, b.lightSize, 0); if (l.size < 0.05) { l.x = l.tx; l.y = l.ty; l.z = l.tz; } l.cord = -0; continue;
        }
        const x = list[n], on = !!x && b.shown > 0.5 && b.ready; if (on) { if (waits) x.k = 0.60; else if (b.low) x.k *= 0.72; } l.sizeTo = on ? b.lightSize * x.k : 0; if (!on) continue;
        if (l.tile !== this.tile(x.s) || l.size < 0.05) { l.tile = this.tile(x.s); l.hue = l.hueTo = x.hue; l.lit = 0; } else l.hueTo = x.hue;
        l.litTo = x.hue > 0 ? (b.low ? 0.18 : this.held || this.bright > 0 || b.word || waits ? 0.95 : 0.40) : 0.75; const side = clash ? (mine !== null ? -0.27 : n ? 0.27 : -0.27) : 0; l.knock = clash ? 1 : 0; this.under(l, o, b.lightSize * x.k, side * b.lightSize, waits ? b.lightSize : 0); if (l.size < 0.05) { l.x = l.tx; l.y = l.ty; l.z = l.tz; }
      }
      if (b.word) { const l = b.word.lights[i]; if (l) { const k = b.lightSize * (b.low ? 0.72 : 1); l.sizeTo = b.shown > 0.5 && !b.def.quiet?.() ? k : 0; l.hueTo = known === mine ? 1 : -1; if (b.low) l.litTo = 0.18; l.knock = clash ? 1 : 0; this.under(l, o, k, (clash ? 0.27 : 0) * b.lightSize); l.link = 0; } }
    }); }
    if (now) for (const l of this.lights) l.jump();
  }
  /** `inside`: it hangs in the middle of an empty light of that size. */
  private under(l: Light, o: Slot, size: number, dx: number, inside = 0): void { l.cord = inside ? inside * 0.64 - size * 0.54 : size * 0.10; l.hook = o; l.hs = size; l.hx = dx; l.to(o.hx + dx, o.hy - size * 0.54 - l.cord, o.hz + 0.02); }
  known(sign: string): boolean { return game.lex.knows(sign); }
  private pan(x: number, y: number, z: number): number { const p = { x: 0, y: 0 }; this.ctx.cam.project(x, y, z, p); return Math.max(-1, Math.min(1, (p.x / this.ctx.app.width) * 2 - 1)); }

  /** The light of a sign jumps to every board that has it, one after the other. */
  async spread(signs: readonly string[], from: V3, gap = 0.12): Promise<void> {
    const list: { l: Light; s: string }[] = [];
    this.bright = 7; this.refresh();
    for (const b of this.boards.values()) if (b.shown > 0.5) for (const o of b.slots) if (signs.includes(o.sign) && !b.word) list.push({ l: o.a, s: o.sign });
    list.sort((a, b) => Math.hypot(a.l.tx - from[0], a.l.tz - from[2]) - Math.hypot(b.l.tx - from[0], b.l.tz - from[2]));
    for (const { l } of list) { l.x = from[0]; l.y = from[1]; l.z = from[2]; l.size = 0; l.lit = 1.2; l.delay = 9; }
    for (const { l, s } of list) { l.delay = 0; l.vy = 3.5; this.ctx.after(0.5, () => { audio.beat(s, 0.7, this.pan(l.tx, l.ty, l.tz)); if (this.water) this.water.ring(l.tx, l.tz + 0.2, 0.5); }); await this.ctx.wait(gap); }
    await this.ctx.wait(0.7);
  }

  // ---------------------------------------------------------------- every frame

  private update(dt: number): void {
    this.t += dt; const { t } = this, inp = this.ctx.app.input, cam = this.ctx.cam;
    if (this.bright > 0) { this.bright -= dt; if (this.bright <= 0) this.refresh(); }
    // she came back while the wind was still on its way: it reads now
    for (let k = 0; k < this.sets.length; k++) { const s = this.sets[k]; if (this.flying || !s.open || !s.rules.unread || s.def.judge === 'each') { s.idle = 0; continue; } s.idle += dt; if (s.idle > 1.4) { s.idle = 0; void this.judge(s, s.now); } }
    for (let k = 0; k < this.all.length; k++) {
      const w = this.all[k];
      const s = this.setOf(w), on = !w.board && this.here(w) && !!s && !s.done && (s.busy || s.open), p = w.def.at(), n = w.lights.length, size = w.def.size ?? 0.68, gap = size * 1.08; w.there = on;
      const who = w.def.who?.() ?? p; w.pos.set((p[0] + who[0]) / 2, (p[1] + who[1]) / 2, (p[2] + who[2]) / 2);
      w.pulse = damp(w.pulse, 0, 1.6, dt);
      if (w.board) continue;
      let x = p[0], y = p[1], z = p[2], held = this.held === w, target: Board | null = null;
      if (held) {
        target = this.aim(w); if (target !== this.over) { this.over = target; if (target && w.set?.def.judge === 'each' && !target.word) audio.sfx('near', { pan: this.pan(target.pos.x, target.pos.y, target.pos.z) }); }
        if (!target && this.focus < 0 && inp.over && !inp.touch || (held && this.drag && inp.down && Math.hypot(inp.x - this.dragX, inp.y - this.dragY) > 14)) { // follows the pointer at the depth of its owner
          const far = (p[0] - cam.cam.position.x) * cam.fwd.x + (p[1] - cam.cam.position.y) * cam.fwd.y + (p[2] - cam.cam.position.z) * cam.fwd.z; cam.ray(inp.x, inp.y - 26, org, dir); const k = (far - 3) / (dir.x * cam.fwd.x + dir.y * cam.fwd.y + dir.z * cam.fwd.z); x = org.x + dir.x * k; y = Math.max(0.7, org.y + dir.y * k); z = org.z + dir.z * k;
        } else y += 0.45;
        if (this.drag && !inp.down) { this.drag = false; if (Math.hypot(inp.x - this.dragX, inp.y - this.dragY) > 14) { const i = this.ctx.items.pick(inp.x, inp.y, cam, inp.touch); const b = this.boardOf(i?.id); if (b && this.setOf(w)!.def.boards.includes(b.def.id)) { this.hang(w, b); continue; } if (b) this.twin(w, b); this.release(); held = false; } }
      }
      for (let i = 0; i < n; i++) {
        const l = w.lights[i]; w.marks[i].set(l.x, l.y, l.z); l.sizeTo = on ? size * (held ? 1.12 : 1) : 0; l.hueTo = held ? -1 : -0.55; if (!held) l.litTo = 0.62 + 0.38 * w.pulse; l.knock = 0;
        if (target) { const o = target.slots[Math.min(i, target.slots.length - 1)]; this.under(l, o, target.lightSize, (i - Math.min(i, target.slots.length - 1)) * target.lightSize * 0.5); l.sizeTo = target.lightSize * 0.94; l.link = 0; continue; }
        l.cord = 0; l.hook = null; l.link = i + 1 < n ? 1 : 0;
        l.to(x + (i - (n - 1) / 2) * gap, y + Math.sin(t * 1.25 + i * 1.1 + w.def.id.length) * 0.05, z);
        if (l.size < 0.03) { if (w.def.who) { l.x = who[0]; l.y = who[1] + 0.5; l.z = who[2]; } else { l.x = l.tx; l.y = l.ty - 0.35; l.z = l.tz; } l.vx = l.vy = l.vz = 0; l.hue = l.hueTo; } // (it comes out of the mouth of whoever says it)
      }
    }
    this.move(dt);
  }
  private move(dt: number): void { this.swing(dt); this.write(dt); }
  /** Two functions, so that the browser can build the small ones they call into them: together they were too long for that, and every number handed over was thrown away. */
  private swing(dt: number): void {
    const steps = Math.max(1, Math.ceil(dt / 0.017)), h = dt / steps;
    for (let i = 0; i < this.used; i++) {
      const l = this.lights[i], k0 = l.hook; if (k0) l.to(k0.hx + l.hx, k0.hy - l.hs * 0.54 - l.cord, k0.hz + 0.02);
      if (l.delay > 0) l.delay -= dt; else {
        const w = 7.4 * l.stiff, w2 = w * w, z = 2 * 0.72 * w;
        for (let s = 0; s < steps; s++) { l.vx += ((l.tx - l.x) * w2 - l.vx * z) * h; l.vy += ((l.ty - l.y) * w2 - l.vy * z) * h; l.vz += ((l.tz - l.z) * w2 - l.vz * z) * h; l.x += l.vx * h; l.y += l.vy * h; l.z += l.vz * h; }
      }
    }
  }
  private write(dt: number): void {
    const M = this.mesh.instanceMatrix.array as Float32Array, A = this.lit.array as Float32Array, C = this.cord.array as Float32Array, P = this.at.array as Float32Array, { t, gust } = this;
    const kSize = 1 - Math.exp(-9 * dt), kLit = 1 - Math.exp(-4.5 * dt), kHue = 1 - Math.exp(-4 * dt);
    for (let i = 0; i < this.used; i++) {
      const l = this.lights[i], o = i * 16, q = i * 4;
      l.size += (l.sizeTo - l.size) * kSize; l.lit += (l.litTo - l.lit) * kLit; l.hue += (l.hueTo - l.hue) * kHue;
      const near = l.size > 0.02, kn = l.knock ? Math.sin(t * 8.6 + (l.i & 1) * Math.PI) * 0.10 * Math.max(0, Math.sin(t * 1.35)) : 0;
      const a = Math.max(-0.7, Math.min(0.7, -l.vx * 0.10 + Math.sin(t * 1.15 + l.phase) * (0.045 + 0.16 * gust) + gust * 0.10 + kn)), c = Math.cos(a) * l.size, s = Math.sin(a) * l.size, piv = l.cord > 0 ? (l.cord + l.size * 0.54) : 0;
      // hangs from its hook: turns around the hook, not around its own middle
      const px = l.x + Math.sin(a) * piv, py = near ? l.y + (1 - Math.cos(a)) * piv : -60, pz = l.z;
      M[o] = c; M[o + 1] = s; M[o + 2] = 0; M[o + 4] = -s; M[o + 5] = c; M[o + 6] = 0; M[o + 8] = 0; M[o + 9] = 0; M[o + 10] = l.size; M[o + 12] = px; M[o + 13] = py; M[o + 14] = pz;
      A[q] = l.tile; A[q + 1] = l.lit; A[q + 2] = l.hue; A[q + 3] = l.size; P[q] = px; P[q + 1] = py; P[q + 2] = pz; P[q + 3] = l.size;
      const nx = l.next; C[q] = l.cord; if (nx && l.link && near) { C[q + 1] = nx.x - l.x; C[q + 2] = (nx.y + nx.size * 0.54) - (l.y + l.size * 0.54); C[q + 3] = nx.z - l.z; } else C[q + 1] = C[q + 2] = C[q + 3] = 0;
      if (this.water) this.water.shine(i, px, near ? py : 0, pz, near && py > 0 ? l.lit * (l.hue > 0 ? l.hue : l.hue * 0.8) : 0, l.size * 0.42);
      if (l.knock && near && Math.sin(t * 1.35) > 0.2 && (l.i & 1) === 0) { const k = Math.floor((t * 8.6) / Math.PI); if (k !== this.knocked) { this.knocked = k; audio.sfx('tok', { gain: 0.4, pan: this.pan(px, py, pz) }); } }
    }
  }
  private knocked = 0;

  /** `long`: a set whose answer is a whole journey; nobody has to wait for its end. */
  report(): unknown { return { busy: this.flying > 0 || this.sets.some((s) => (s.open && s.rules.unread) || (s.busy && !(s.def.long && s.done))), held: this.held?.def.id ?? null, flying: this.flying, sets: this.sets.map((s) => ({ id: s.def.id, open: s.open, done: s.done, busy: s.busy, misses: s.rules.save.misses, tries: s.rules.save.tries, on: { ...s.rules.save.on }, words: s.def.words, boards: s.def.boards })) }; }
  /** For the mirror. */
  get body(): InstancedMesh { return this.mesh; }
}
/** For the bots. When the place is gone, nothing here holds on to it. */
function publish(h: Heard): void { let me: Heard | null = h; game.app.report('heard', () => me?.report() ?? null); h.ctx.own({ dispose: () => { me = null; } }); }
/** The world has agreed: these signs have their sounds now. */
export function confirm(g: Stage, texts: readonly string[], where: string): void { const c = (g as unknown as { confirm?(t: readonly string[], w: string, o: { quiet: boolean }): void }).confirm; if (c) c.call(g, texts, where, { quiet: true }); else game.lex.confirm(texts, `${g.place}:${where}`); }
void bus; void Geo;
