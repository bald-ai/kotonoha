// Look-development bench. Renders still frames on request; tools: src/ink/demo/shoot.mjs
import { Camera, ColorManagement, GLSL3, HalfFloatType, LinearFilter, LinearSRGBColorSpace, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene, RawShaderMaterial, RGBAFormat, UnsignedByteType, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { glyph } from '../strokes.ts';
import { shapeGlyph } from '../shape.ts';
import { InkPainter } from '../painter.ts';
import { InkAtlas, InkGlyphs } from '../atlas.ts';
import type { InkStyle } from '../atlas.ts';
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

function sheet(text: string, tile: number, cols: number, opt: { progress?: number; debug?: number; seed?: number; thirst?: number; weight?: number; half?: boolean } = {}): string {
  const chars = [...text], rows = Math.ceil(chars.length / cols), W = cols * tile, H = rows * tile;
  renderer.setSize(W, H, false);
  const rt = new WebGLRenderTarget(W, H, { format: RGBAFormat, type: opt.half === false ? UnsignedByteType : HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear();
  const pad = 0.06;
  chars.forEach((c, i) => {
    if (c === ' ') return;
    const s = shapeGlyph(glyph(c), { seed: opt.seed ?? i + 1, thirst: opt.thirst, weight: opt.weight });
    painter.paint(s, rt, { x: (i % cols) * tile, y: H - tile - Math.floor(i / cols) * tile, w: tile, h: tile }, { pad });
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
Object.assign(window, { sheet, world, ready: true });
