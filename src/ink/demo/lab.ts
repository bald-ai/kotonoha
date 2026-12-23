// Look-development bench. Renders still frames on request; tools: src/ink/demo/shoot.mjs
import { Camera, ColorManagement, GLSL3, HalfFloatType, LinearFilter, LinearSRGBColorSpace, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, RawShaderMaterial, RGBAFormat, UnsignedByteType, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { glyph } from '../strokes.ts';
import { SAMPLES, shapeGlyph, STRIDE } from '../shape.ts';
import { InkPainter } from '../painter.ts';
import { InkAtlas, InkGlyphs } from '../atlas.ts';
import type { InkStyle } from '../atlas.ts';
import { bakeLeaf } from '../leaf.ts';
import { WritePad } from '../pad.ts';
import { Fusion } from '../fuse.ts';
import { INK_READ, NOISE } from '../glsl.ts';

const canvas = document.getElementById('view') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.autoClear = false; renderer.outputColorSpace = LinearSRGBColorSpace; ColorManagement.enabled = false;
const painter = new InkPainter(renderer);

const quad = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({
  glslVersion: GLSL3, blending: NoBlending, depthTest: false, depthWrite: false,
  uniforms: { map: { value: null }, uPx: { value: 0 }, uSize: { value: new Vector2() }, uProgress: { value: 1 }, uDebug: { value: 0 } },
  vertexShader: `in vec3 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `precision highp float; uniform sampler2D map; uniform float uPx, uProgress, uDebug; uniform vec2 uSize; in vec2 vUv; out vec4 o;
  ${NOISE} ${INK_READ}
  void main() {
    vec2 px = vUv * uSize;
    float grain = vnoise(px * 0.45) * 0.5 + vnoise(px * 0.9 + 40.0) * 0.3 + vnoise(px * 0.13 + 9.0) * 0.2;
    vec3 paper = vec3(0.955, 0.93, 0.87) * (0.985 + 0.03 * vnoise(px * 0.02) - 0.02 * (grain - 0.5));
    vec4 g = texture(map, vUv);
    Ink k = readInk(g, uPx, uProgress, grain, 0.0022);
    vec3 c = paper * exp(-k.cover * k.load * vec3(2.75, 2.62, 2.45));
    if (uDebug > 0.5) c = uDebug < 1.5 ? g.rrr : uDebug < 2.5 ? g.ggg : uDebug < 3.5 ? g.bbb : g.aaa;
    o = vec4(c, 1.0);
  }` }));
quad.frustumCulled = false;
const cam = new Camera();

function sheet(text: string, tile: number, cols: number, opt: { progress?: number; debug?: number; seed?: number; thirst?: number; weight?: number; half?: boolean; from?: number; count?: number } = {}): string {
  const chars = [...text], rows = Math.ceil(chars.length / cols), W = cols * tile, H = rows * tile;
  renderer.setSize(W, H, false);
  const rt = new WebGLRenderTarget(W, H, { format: RGBAFormat, type: opt.half === false ? UnsignedByteType : HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear();
  const pad = 0.06;
  chars.forEach((c, i) => {
    if (c === ' ') return;
    const s = shapeGlyph(glyph(c), { seed: opt.seed ?? i + 1, thirst: opt.thirst, weight: opt.weight });
    painter.paint(s, rt, { x: (i % cols) * tile, y: H - tile - Math.floor(i / cols) * tile, w: tile, h: tile }, { pad, from: opt.from, count: opt.count });
  });
  const u = (quad.material as RawShaderMaterial).uniforms;
  u.map.value = rt.texture; u.uPx.value = (1 + 2 * pad) / tile; u.uSize.value.set(W, H); u.uProgress.value = opt.progress ?? 1; u.uDebug.value = opt.debug ?? 0;
  renderer.setRenderTarget(null);
  renderer.render(quad, cam);
  const url = canvas.toDataURL('image/png');
  rt.dispose();
  return url;
}

/** The world side: every glyph is one instance; `px` = size on screen. */
let atlas: InkAtlas | null = null;
function world(lines: string[], px: number, opt: { progress?: number; style?: InkStyle; bg?: number; color?: [number, number, number]; tilt?: number; tile?: number; glow?: boolean } = {}): string {
  const cols = Math.max(...lines.map((l) => [...l].length)), W = Math.round(cols * px + px * 0.5), H = Math.round(lines.length * px * 1.12 + px * 0.4);
  renderer.setSize(W, H, false);
  if (!atlas || (opt.tile && atlas.tile !== opt.tile)) atlas = new InkAtlas(painter, { tile: opt.tile });
  const g = new InkGlyphs(atlas, 512, { glow: opt.glow }), cam3 = new OrthographicCamera(0, W, 0, -H, -1000, 1000);
  lines.forEach((l, r) => g.text(l, { position: [px * 0.75, -(px * 0.76 + r * px * 1.12), 0], size: px, align: 'left', progress: opt.progress, style: opt.style, color: opt.color }));
  g.mesh.rotation.y = opt.tilt ?? 0;
  const scene = new Scene(); scene.add(g.mesh);
  renderer.setRenderTarget(null); renderer.setClearColor(opt.bg ?? 0xf3ebda, 1); renderer.clear();
  renderer.render(scene, cam3);
  const url = canvas.toDataURL('image/png'); g.dispose();
  return url;
}

/** The raw leaf, on a mid tone so that the edge can be judged. */
function leaf(size: number, what = 0, bg = [0.42, 0.45, 0.47]): string {
  const t = bakeLeaf(renderer, size);
  renderer.setSize(size, size, false);
  const m = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, uniforms: { t: { value: what ? t.body : t.leaf }, w: { value: what }, bg: { value: bg } }, depthTest: false,
    vertexShader: 'in vec3 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'precision highp float; in vec2 vUv; uniform sampler2D t; uniform float w; uniform vec3 bg; out vec4 o; void main() { vec4 c = texture(t, vUv); o = vec4(w > 0.5 ? (w < 1.5 ? c.rrr : w < 2.5 ? c.ggg : w < 3.5 ? c.bbb : c.aaa) : mix(bg, c.rgb, c.a), 1.0); }' }));
  m.frustumCulled = false;
  renderer.setRenderTarget(null); renderer.render(m, cam);
  const url = canvas.toDataURL('image/png'); t.dispose();
  return url;
}

// ---- the writing pad, stepped by hand: a make-believe player with a slightly unsteady hand
interface Film { w?: number; h?: number; at: number[]; color?: [number, number, number]; to?: [number, number, number]; from?: [number, number, number]; auto?: boolean; bad?: number[]; speed?: number; shake?: number; scrim?: number; crop?: [number, number, number, number]; scale?: number; back?: boolean; touch?: boolean; short?: number }
let pad: WritePad | null = null;
function backdrop(W: number, H: number): void {
  bg.scale.set(1, 1, 1); (bg.material as RawShaderMaterial).uniforms.s.value.set(W, H);
  renderer.setRenderTarget(null); renderer.render(bg, cam);
}
const bg = new Mesh(new PlaneGeometry(2, 2), new RawShaderMaterial({ glslVersion: GLSL3, depthTest: false, uniforms: { s: { value: new Vector2(1, 1) } }, vertexShader: 'in vec3 position; in vec2 uv; out vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `precision highp float; in vec2 v; uniform vec2 s; out vec4 o; ${NOISE}
  float ridge(float x, float f, float k) { return vnoise(vec2(x * f + k, k)) * 0.6 + vnoise(vec2(x * f * 2.7, k + 3.0)) * 0.3 + vnoise(vec2(x * f * 9.0, k + 7.0)) * 0.1; }
  void main() { float a = s.x / s.y; vec2 p = vec2(v.x * a, v.y); vec3 c = mix(vec3(0.95, 0.92, 0.85), vec3(0.74, 0.79, 0.80), smoothstep(0.35, 1.0, v.y));
    for (int i = 0; i < 4; i++) { float k = float(i), y = 0.62 - k * 0.13 + 0.20 * ridge(p.x, 1.4 + k * 0.5, k * 11.0); float m = smoothstep(0.003, -0.003, v.y - y); vec3 g = mix(vec3(0.84, 0.86, 0.85), vec3(0.56, 0.60, 0.60), k / 3.0); g = mix(g, vec3(0.93, 0.91, 0.86), smoothstep(0.0, 0.16, y - v.y) * 0.8); c = mix(c, g, m); c = mix(c, vec3(0.25, 0.27, 0.30), smoothstep(0.0035, 0.0, abs(v.y - y)) * 0.8); }
    o = vec4(c * (0.98 + 0.04 * vnoise(p * 300.0)), 1.0); }` }));
bg.frustumCulled = false;

function film(char: string, o: Film): Record<string, string> | string[] {
  const W = o.w ?? 1280, H = o.h ?? 720;
  renderer.setSize(W, H, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  let time = 0; const shots: string[] = [], log: string[] = [];
  pad ??= new WritePad(renderer, painter, canvas, { reducedMotion: false });
  pad.hooks = { strokeEnd: (k, ok) => log.push(`${time.toFixed(2)} stroke ${k + 1} ${ok ? 'ok' : 'wild'}`), finish: () => log.push(time.toFixed(2) + ' finish'), land: () => log.push(time.toFixed(2) + ' land'), ready: () => log.push(time.toFixed(2) + ' ready') };
  const spot = (t?: [number, number, number]) => t && { x: t[0], y: t[1], size: t[2] };
  void pad.write(char, { color: o.color, to: spot(o.to), from: spot(o.from), scrim: o.scrim });
  const box = Math.round(Math.min(H * 0.545, W * 0.74, 860)), cx = W / 2, cy = H * 0.505, ideal = shapeGlyph(glyph(char), { seed: 5 }), times = [...o.at].sort((a, b) => a - b);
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
      const t0 = ideal.times[stroke * 2], t1 = ideal.times[stroke * 2 + 1], T = (t1 - t0) / (o.speed ?? 1), wrong = o.bad?.includes(stroke) && tries === 0;
      for (let sub = 0; sub < 2; sub++) {
        u += step / 2 / T; if (u < 0) continue;
        const end = o.short && ideal.strokes > 1 ? o.short : 1, f = Math.min(1, u) * end, i = Math.min(SAMPLES - 1, Math.round(f * (SAMPLES - 1))), p = (stroke * SAMPLES + (o.back ? SAMPLES - 1 - i : i)) * STRIDE;
        const sh = o.shake ?? 0.010; wx = wx * 0.93 + rand() * sh * 0.30; wy = wy * 0.93 + rand() * sh * 0.30;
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
      } else shots.push(canvas.toDataURL('image/png'));
    }
  }
  console.log(char + ': ' + log.join(' | '));
  return shots;
}
/** Several frames on one sheet. */
async function strip(char: string, o: Film, cols = 4): Promise<string> {
  const urls = film(char, o) as string[], imgs = await Promise.all(urls.map((u) => new Promise<HTMLImageElement>((r) => { const i = new Image(); i.onload = () => r(i); i.src = u; })));
  const w = imgs[0].width, h = imgs[0].height, c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = cols * (w + 6) - 6; c.height = Math.ceil(imgs.length / cols) * (h + 6) - 6; g.fillStyle = '#111'; g.fillRect(0, 0, c.width, c.height);
  imgs.forEach((im, i) => g.drawImage(im, (i % cols) * (w + 6), Math.floor(i / cols) * (h + 6)));
  return c.toDataURL('image/png');
}

/** Frames of a fusion on plain paper. */
async function fusion(parts: string[], result: string, at: number[], px = 190, cols = 6): Promise<string> {
  const f = new Fusion(painter), g = new InkGlyphs(f, 1), W = Math.round(px * 2.3), H = Math.round(px * 1.5), cam3 = new OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10), scene = new Scene();
  g.add('', { position: [0, 0, 0], size: px, wet: 1 }); scene.add(g.mesh);
  renderer.setSize(W, H, false);
  void f.play(parts, result);
  const c = document.createElement('canvas'), k = c.getContext('2d')!; c.width = cols * (W + 4); c.height = Math.ceil(at.length / cols) * (H + 4);
  let t = 0, i = 0;
  while (i < at.length) {
    if (t >= at[i] - 1e-6) { renderer.setRenderTarget(null); renderer.setClearColor(0xf3ebda, 1); renderer.clear(); renderer.render(scene, cam3); renderer.setClearColor(0, 0); k.drawImage(canvas, (i % cols) * (W + 4), Math.floor(i / cols) * (H + 4)); i++; continue; }
    f.update(1 / 120); t += 1 / 120;
  }
  f.dispose(); g.dispose();
  return c.toDataURL('image/png');
}
Object.assign(window, { sheet, world, leaf, film, strip, fusion, ready: true });
