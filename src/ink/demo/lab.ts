// Look-development bench: still frames on request, nothing runs by itself. Driven by shoot.mjs, see docs/INK.md §5.
//   sheet('永木', 700, 2)                    characters on paper, each at full resolution
//   world(['木が林に'], 64)                  the same through the atlas, as the game shows them, at 64 px
//   film('木', { at: [1, 2.5, 4.6] })        frames of the writing moment with a make-believe player; strip() puts them on one sheet
//   fusion(['人', '木'], '休', [0, 0.4, 1])  frames of a fusion
//   leaf(1024)                               the bare sheet
import { GLSL3, Group, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RawShaderMaterial, Vector2 } from 'three';
import type { IUniform } from 'three';
import { InkAtlas, InkGlyphs } from '../atlas.ts';
import type { InkStyle } from '../atlas.ts';
import { Fusion } from '../fuse.ts';
import { INK_READ, NOISE } from '../glsl.ts';
import { InkGpu } from '../gpu.ts';
import type { InkTarget } from '../gpu.ts';
import { bakeLeaf } from '../leaf.ts';
import { WritePad } from '../pad.ts';
import { InkPainter } from '../painter.ts';
import { SAMPLES, shapeGlyph, STRIDE } from '../shape.ts';
import { glyph } from '../strokes.ts';

const canvas = document.getElementById('view') as HTMLCanvasElement;
canvas.width = canvas.height = 64;
const gpu = InkGpu.on(canvas), painter = new InkPainter(gpu), { lean, gl } = gpu;
const size = (w: number, h: number) => { canvas.width = w; canvas.height = h; lean.begin(); gpu.screen(); };
const png = () => canvas.toDataURL('image/png');
const wipe = (hex: number) => { gl.clearBufferfv(gl.COLOR, 0, [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, 1]); };

const FULL = 'precision highp float; in vec3 position; out vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** A picture that covers the canvas. */
function full(frag: string, uniforms: Record<string, IUniform>): () => void {
  const mat = new RawShaderMaterial({ glslVersion: GLSL3, blending: NoBlending, depthTest: false, depthWrite: false, uniforms, vertexShader: FULL, fragmentShader: 'precision highp float; in vec2 v; out vec4 o;' + frag });
  lean.fresh(mat); lean.full(mat);
  return () => { lean.fresh(mat); lean.full(mat); };
}
const flat = (o: OrthographicCamera, root: Group | Mesh) => { o.updateMatrixWorld(); root.updateMatrixWorld(); lean.draw(root, o.matrixWorldInverse.elements, o.projectionMatrix.elements, false); };

const onPaper = { map: { value: null as WebGLTexture | null }, uPx: { value: 0 }, uSize: { value: new Vector2() }, uProgress: { value: 1 }, uDebug: { value: 0 } };
let paper: (() => void) | null = null;

function sheet(text: string, tile: number, cols: number, opt: { progress?: number; debug?: number; seed?: number; thirst?: number; weight?: number; from?: number; count?: number } = {}): string {
  const chars = [...text], W = cols * tile, H = Math.ceil(chars.length / cols) * tile, pad = 0.06;
  size(W, H);
  const t: InkTarget = gpu.target(W, H, { half: true });
  chars.forEach((c, i) => {
    if (c === ' ') return;
    painter.paint(shapeGlyph(glyph(c), { seed: opt.seed ?? i + 1, thirst: opt.thirst, weight: opt.weight }), t, { x: (i % cols) * tile, y: H - tile - Math.floor(i / cols) * tile, w: tile, h: tile }, { pad, from: opt.from, count: opt.count });
  });
  gpu.screen();
  onPaper.map.value = t.tex; onPaper.uPx.value = (1 + 2 * pad) / tile; onPaper.uSize.value.set(W, H); onPaper.uProgress.value = opt.progress ?? 1; onPaper.uDebug.value = opt.debug ?? 0;
  if (paper) paper(); else paper = full(`uniform sampler2D map; uniform float uPx, uProgress, uDebug; uniform vec2 uSize; ${NOISE} ${INK_READ}
    void main() {
      vec2 px = v * uSize; float grain = vnoise(px * 0.45) * 0.5 + vnoise(px * 0.9 + 40.0) * 0.3 + vnoise(px * 0.13 + 9.0) * 0.2;
      vec3 c = vec3(0.955, 0.93, 0.87) * (0.985 + 0.03 * vnoise(px * 0.02) - 0.02 * (grain - 0.5)); vec4 g = texture(map, v);
      Ink k = readInk(g, uPx, uProgress, grain, 0.0022); c *= exp(-k.cover * k.load * vec3(2.75, 2.62, 2.45));
      if (uDebug > 0.5) c = uDebug < 1.5 ? g.rrr : uDebug < 2.5 ? g.ggg : uDebug < 3.5 ? g.bbb : g.aaa;
      o = vec4(c, 1.0); }`, onPaper);
  const url = png(); gpu.free(t);
  return url;
}

const atlases = new Map<number, InkAtlas>();
function world(lines: string[], px: number, opt: { progress?: number; style?: InkStyle; bg?: number; color?: [number, number, number]; tilt?: number; tile?: number; glow?: boolean } = {}): string {
  const cols = Math.max(...lines.map((l) => [...l].length)), W = Math.round(cols * px + px * 0.5), H = Math.round(lines.length * px * 1.12 + px * 0.4), tile = opt.tile ?? 160;
  let atlas = atlases.get(tile); if (!atlas) atlases.set(tile, (atlas = new InkAtlas(painter, { tile })));
  const g = new InkGlyphs(atlas, 512, { glow: opt.glow });
  size(W, H);
  lines.forEach((l, r) => g.text(l, { position: [px * 0.75, -(px * 0.76 + r * px * 1.12), 0], size: px, align: 'left', progress: opt.progress, style: opt.style, color: opt.color }));
  atlas.flush(); g.mesh.rotation.y = opt.tilt ?? 0;
  gpu.screen(); wipe(opt.bg ?? 0xf3ebda); flat(new OrthographicCamera(0, W, 0, -H, -1000, 1000), g.mesh);
  const url = png(); g.dispose();
  return url;
}

function leaf(px: number, what = 0, bg = [0.42, 0.45, 0.47]): string {
  const t = bakeLeaf(gpu, px); size(px, px);
  full('uniform sampler2D t; uniform float w; uniform vec3 bg; void main() { vec4 c = texture(t, v); o = vec4(w > 0.5 ? (w < 1.5 ? c.rrr : w < 2.5 ? c.ggg : w < 3.5 ? c.bbb : c.aaa) : mix(bg, c.rgb, c.a), 1.0); }', { t: { value: what ? t.body.tex : t.leaf.tex }, w: { value: what }, bg: { value: bg } });
  const url = png(); t.dispose();
  return url;
}

// ---- the writing moment, stepped by hand: a make-believe player with a slightly unsteady hand
interface Film {
  w?: number; h?: number; at: number[]; color?: [number, number, number]; to?: [number, number, number]; from?: [number, number, number]; scrim?: number;
  /** Hold the key instead of drawing. */ auto?: boolean;
  /** Strokes that go wrong on the first try. */ bad?: number[];
  speed?: number; shake?: number; back?: boolean; touch?: boolean; short?: number; reduced?: boolean; crop?: [number, number, number, number]; scale?: number;
}
let pad: WritePad | null = null;
const S = { s: { value: new Vector2(1, 1) } };
let hills: (() => void) | null = null;
function backdrop(W: number, H: number): void {
  S.s.value.set(W, H); lean.begin(); gpu.screen();
  if (hills) hills(); else hills = full(`uniform vec2 s; ${NOISE}
    float ridge(float x, float f, float k) { return vnoise(vec2(x * f + k, k)) * 0.6 + vnoise(vec2(x * f * 2.7, k + 3.0)) * 0.3 + vnoise(vec2(x * f * 9.0, k + 7.0)) * 0.1; }
    void main() { vec2 p = vec2(v.x * s.x / s.y, v.y); vec3 c = mix(vec3(0.95, 0.92, 0.85), vec3(0.74, 0.79, 0.80), smoothstep(0.35, 1.0, v.y));
      for (int i = 0; i < 4; i++) { float k = float(i), y = 0.62 - k * 0.13 + 0.20 * ridge(p.x, 1.4 + k * 0.5, k * 11.0); vec3 g = mix(vec3(0.84, 0.86, 0.85), vec3(0.56, 0.60, 0.60), k / 3.0); g = mix(g, vec3(0.93, 0.91, 0.86), smoothstep(0.0, 0.16, y - v.y) * 0.8); c = mix(c, g, smoothstep(0.003, -0.003, v.y - y)); c = mix(c, vec3(0.25, 0.27, 0.30), smoothstep(0.0035, 0.0, abs(v.y - y)) * 0.8); }
      o = vec4(c * (0.98 + 0.04 * vnoise(p * 300.0)), 1.0); }`, S);
}

function film(char: string, o: Film): string[] {
  const W = o.w ?? 1280, H = o.h ?? 720;
  size(W, H); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  let time = 0; const shots: string[] = [], log: string[] = [];
  pad ??= new WritePad(painter, canvas);
  pad.reducedMotion = !!o.reduced;
  pad.hooks = { strokeEnd: (k, ok) => log.push(`${time.toFixed(2)} stroke ${k + 1} ${ok ? 'ok' : 'wild'}`), finish: () => log.push(time.toFixed(2) + ' finish'), land: () => log.push(time.toFixed(2) + ' land'), ready: () => log.push(time.toFixed(2) + ' ready') };
  const spot = (t?: [number, number, number]) => t && { x: t[0], y: t[1], size: t[2] };
  void pad.write(char, { color: o.color, to: spot(o.to), from: spot(o.from), scrim: o.scrim });
  const { x: cx, y: cy, size: box } = pad.place, ideal = shapeGlyph(glyph(char), { seed: 5 }), times = [...o.at].sort((a, b) => a - b);
  let stroke = 0, u = -0.25, tries = 0, wx = 0, wy = 0, rnd = 12345, down = false;
  const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const fire = (type: string, x: number, y: number) => {
    const e = new PointerEvent(type, { bubbles: true, clientX: cx + (x - 0.5) * box, clientY: cy + (y - 0.5) * box, pointerId: 7, pointerType: o.touch ? 'touch' : 'mouse', button: 0, buttons: 1 });
    Object.defineProperty(e, 'timeStamp', { value: time * 1000 }); canvas.dispatchEvent(e);
  };
  if (o.auto) pad.hold(true);
  const step = 1 / 60;
  while (times.length && time < 40) {
    if (!o.auto && pad.writing && stroke < ideal.strokes) {
      const T = (ideal.times[stroke * 2 + 1] - ideal.times[stroke * 2]) / (o.speed ?? 1), wrong = o.bad?.includes(stroke) && tries === 0;
      for (let sub = 0; sub < 2; sub++) {
        u += step / 2 / T; if (u < 0) continue;
        const f = Math.min(1, u) * (o.short ?? 1), i = Math.min(SAMPLES - 1, Math.round(f * (SAMPLES - 1))), p = (stroke * SAMPLES + (o.back ? SAMPLES - 1 - i : i)) * STRIDE, sh = o.shake ?? 0.010;
        wx = wx * 0.93 + rand() * sh * 0.30; wy = wy * 0.93 + rand() * sh * 0.30;
        let x = ideal.data[p] + wx + 0.02 * Math.sin(stroke * 7 + 1), y = ideal.data[p + 1] + wy + 0.018 * Math.cos(stroke * 5);
        if (wrong) { x = 0.25 + 0.5 * f; y = 0.8 - 0.5 * Math.sin(f * 9); }
        if (!down) { fire('pointerdown', x, y); down = true; } else fire('pointermove', x, y);
        if (u >= 1) { fire('pointerup', x, y); down = false; u = -0.16 / T; if (wrong) tries++; else { stroke++; tries = 0; } wx = wy = 0; break; }
      }
    }
    pad.update(step); time += step;
    if (time >= times[0]) {
      times.shift(); backdrop(W, H); pad.render();
      if (o.crop || o.scale) {
        const c = document.createElement('canvas'), [x, y, w, h] = o.crop ?? [0, 0, W, H], k = o.scale ?? 1; c.width = w * k; c.height = h * k;
        const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(canvas, x, y, w, h, 0, 0, w * k, h * k); shots.push(c.toDataURL('image/png'));
      } else shots.push(png());
    }
  }
  console.log(char + ': ' + log.join(' | '));
  return shots;
}
async function strip(char: string, o: Film, cols = 4): Promise<string> {
  const imgs = await Promise.all(film(char, o).map((u) => new Promise<HTMLImageElement>((r) => { const i = new Image(); i.onload = () => r(i); i.src = u; })));
  const w = imgs[0].width, h = imgs[0].height, c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = cols * (w + 6) - 6; c.height = Math.ceil(imgs.length / cols) * (h + 6) - 6; g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height);
  imgs.forEach((im, i) => g.drawImage(im, (i % cols) * (w + 6), Math.floor(i / cols) * (h + 6)));
  return c.toDataURL('image/png');
}

function fusion(parts: string[], result: string, at: number[], px = 190, cols = 6, tall = 1.5): string {
  const f = new Fusion(painter), g = new InkGlyphs(f, 1), W = Math.round(px * 2.3), H = Math.round(px * tall), cam = new OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10);
  g.add('', { position: [0, 0, 0], size: px, wet: 1 });
  size(W, H);
  void f.play(parts, result);
  const c = document.createElement('canvas'), k = c.getContext('2d')!; c.width = cols * (W + 4); c.height = Math.ceil(at.length / cols) * (H + 4);
  let t = 0, i = 0;
  while (i < at.length) {
    if (t >= at[i] - 1e-6) { lean.begin(); f.flush(); gpu.screen(); wipe(0xf3ebda); flat(cam, g.mesh); k.drawImage(canvas, (i % cols) * (W + 4), Math.floor(i / cols) * (H + 4)); i++; continue; }
    f.update(1 / 120); t += 1 / 120;
  }
  f.dispose(); g.dispose();
  return c.toDataURL('image/png');
}

Object.assign(window, { sheet, world, leaf, film, strip, fusion, lab: { gpu, painter, get pad() { return pad; } }, ready: true });
