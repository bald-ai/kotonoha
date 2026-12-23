/**
 * The paper: three textures every picture is made with, painted once at start-up on the GPU (a few milliseconds; the prototype needed 0.8 s of JavaScript).
 *   uNoise  512   r soft noise, g marbled noise, b distance to a cell centre, a cell id
 *   uPaperT 1024  r grain, g fibres, b mottling, a bristle streaks along x
 *   uSheet  1024  r grain, g how far ink creeps ahead here, b droplets thrown ahead of the front (distance), a droplet id
 * All tile in both directions.
 */
import { GLSL3, NoBlending, RawShaderMaterial, type IUniform } from 'three';
import { len2, rng, type Rng } from '../kit/geo';
import type { Lean } from './lean';
import { FULL_VERT } from './look';
import { U } from './materials';

const LATTICE = /* glsl */ `
precision highp float; precision highp int;
in vec2 vUv; layout(location = 0) out vec4 o;
float h2(ivec2 p, int seed) { uvec2 q = uvec2(p) * uvec2(1597334673u, 3812015801u) + uint(seed) * uvec2(2798796415u, 1979697957u); uint n = (q.x ^ q.y) * 1597334673u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13; return float(n >> 8) / 16777215.; }
// lattice noise that repeats every n cells
float vn(vec2 p, int n, int seed) {
  vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); ivec2 a = (ivec2(i) % n + n) % n, b = (a + 1) % n;
  return mix(mix(h2(a, seed), h2(ivec2(b.x, a.y), seed), f.x), mix(h2(ivec2(a.x, b.y), seed), h2(b, seed), f.x), f.y);
}
`;
const NOISE = LATTICE + /* glsl */ `
void main() {
  vec2 u = vUv; float a = 0., s = 0., am = .5; int n = 4;
  for (int i = 0; i < 6; i++) { a += am * vn(u * float(n), n, 11 + i * 7); s += am; am *= .52; n *= 2; } a /= s;
  vec2 w = (vec2(vn(u * 4., 4, 201), vn(u * 4., 4, 202)) - .5) * .16; float b = 0.; s = 0.; am = .5; n = 8;
  for (int i = 0; i < 4; i++) { b += am * vn((u + w) * float(n), n, 91 + i * 5); s += am; am *= .55; n *= 2; } b /= s;
  const int C = 14; vec2 p = u * float(C); ivec2 c = ivec2(floor(p)); float best = 9., id = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 q = c + ivec2(i, j), k = (q % C + C) % C; vec2 d = vec2(q) + vec2(h2(k, 77), h2(k, 78)) - p; float dd = dot(d, d); if (dd < best) { best = dd; id = h2(k, 79); } }
  o = vec4((a - .5) * 1.75 + .5, (b - .5) * 1.75 + .5, min(1., sqrt(best) * .8235), id);
}`;
const PAPER = LATTICE + /* glsl */ `
uniform sampler2D uFibre;
float strip(vec2 u, int n, int sx, int seed) { vec2 p = u * vec2(float(sx), float(n)), i = floor(p), f = p - i; f.x = f.x * f.x * (3. - 2. * f.x); ivec2 m = ivec2(sx, n), a = (ivec2(i) % m + m) % m, b = (a + 1) % m; return mix(mix(h2(a, seed), h2(ivec2(b.x, a.y), seed), f.x), mix(h2(ivec2(a.x, b.y), seed), h2(b, seed), f.x), f.y); }
void main() {
  vec2 u = vUv; float f = texture(uFibre, u).r;
  float h = vn(u * 256., 256, 31) * .30 + vn(u * 128., 128, 32) * .18 + vn(u * 512., 512, 33) * .52, m = vn(u * 6., 6, 34) * .6 + vn(u * 13., 13, 35) * .4;
  float b = strip(u, 256, 7, 36) * .4 + strip(u, 128, 5, 37) * .35 + strip(u, 64, 3, 38) * .25;
  o = vec4((h - .5) * 1.15 + .5 + (f - .12) * .42, f, m, (b - .5) * 2.1 + .5);
}`;
/** Droplets: one quad each; the nearest wins through the depth test, which carries its id along. */
const DROP_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec4 drop; out vec2 vP; flat out vec4 vD; flat out vec2 vC;    // drop: centre (0..1024), radius, id
void main() { float m = drop.z + 34.; vP = position.xy * m; vD = drop; vC = drop.xy; gl_Position = vec4((drop.xy + vP) / 512. - 1., 0., 1.); }`;
const DROP_FRAG = LATTICE.replace('in vec2 vUv;', '') + /* glsl */ `
in vec2 vP; flat in vec4 vD; flat in vec2 vC;
void main() {
  float a = atan(vP.y, vP.x), l = length(vP), ph = vD.w * 9., R = vD.z, w = R * (1. + .07 * sin(a * 2. + ph) + .04 * sin(a * 5. + ph * 3.)); vec2 g = mod(vC + vP, 1024.);
  float v = w - l + (vn(g / 16., 64, 57) - .5) * min(17., R * .95) + (vn(g * .1875, 192, 56) - .5) * min(6., R * .5);
  float d = clamp(v / 64. + .5, 0., 1.); gl_FragDepth = 1. - d; o = vec4(d, vD.w, 0., 1.);
}`;
const SHEET = LATTICE + /* glsl */ `
uniform sampler2D uPaperT; uniform sampler2D uDrops;
void main() {
  vec2 u = vUv, w = (vec2(vn(u * 6., 6, 54), vn(u * 6., 6, 55)) - .5) * .12, q = u + w; vec4 p = texture(uPaperT, u), d = texture(uDrops, u);
  float a = vn(q * 12., 12, 51), b = vn(q * 24., 24, 52), c = vn(q * 48., 48, 53), e = vn(u * 192., 192, 56), ridge = 1. - abs(b - .5) * 3.4;
  float x = (a - .5) * 74. + (b - .5) * 30. + ridge * 20. + (c - .5) * 20. + (e - .5) * 13. + (p.g - .16) * 40. + (p.r - .5) * 20.;
  o = vec4(p.r, x / 160. + .5, d.r, d.g);
}`;

/** Kozo fibres, drawn with the canvas: long thin curves that wrap around the edges. */
function fibres(size: number, r: Rng): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#000'; g.fillRect(0, 0, size, size); g.lineCap = 'round';
  // Eight strengths, one path each: a few big strokes are much cheaper than thousands of small ones.
  for (let k = 0; k < 8; k++) {
    g.strokeStyle = `rgba(255,255,255,${0.07 + (k / 7) ** 2 * 0.45})`; g.lineWidth = (0.5 + ((k * 3) % 8) / 7) * (size / 1024) * 1.2; g.beginPath();
    for (let i = 0; i < 300; i++) {
      const x = r() * size, y = r() * size, a = r() * 6.28, L = ((14 + r() * r() * 150) * size) / 1024, b = (r() - 0.5) * 0.9, m = L * 1.1;
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        if (x + ox < -m || x + ox > size + m || y + oy < -m || y + oy > size + m) continue;
        const X = x + ox, Y = y + oy; g.moveTo(X, Y);
        g.bezierCurveTo(X + Math.cos(a) * L * 0.3, Y + Math.sin(a) * L * 0.3, X + Math.cos(a + b) * L * 0.7, Y + Math.sin(a + b) * L * 0.7, X + Math.cos(a + b * 1.7) * L, Y + Math.sin(a + b * 1.7) * L);
      }
    }
    g.stroke();
  }
  return c;
}
/** Many specks, a few big blooms, none overlapping. Those near an edge appear on the other side too. */
function droplets(r: Rng): Float32Array {
  const S = 1024, list: number[][] = [], out: number[] = [];
  for (let i = 0; i < 900 && list.length < 175; i++) {
    const R = list.length < 20 ? 13 + r() * 19 : 1.6 + Math.pow(r(), 2.4) * 8, x = r() * S, y = r() * S;
    if (list.some((q) => { let dx = Math.abs(q[0] - x), dy = Math.abs(q[1] - y); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); return len2(dx, dy) < q[2] + R + 7; })) continue;
    const id = r(); list.push([x, y, R]);
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const m = R + 34, X = x + ox, Y = y + oy; if (X > -m && X < S + m && Y > -m && Y < S + m) out.push(X, Y, R, id); }
  }
  return new Float32Array(out);
}

/**
 * All three, put into the shared uniforms. The shaders are compiled side by side in the background; `paint()` waits for them if it is called too early and
 * takes a few milliseconds of the graphics card. Nothing can be drawn before it.
 */
export function makePaper(lean: Lean): { paint(): void } {
  const gl = lean.gl, T = gl.TEXTURE_2D;
  const texture = (size: number, levels: number) => {
    const t = gl.createTexture()!; gl.bindTexture(T, t); gl.texStorage2D(T, levels, gl.RGBA8, size, size);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return t;
  };
  const material = (frag: string, uniforms: Record<string, IUniform>) => { const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: FULL_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, blending: NoBlending }); lean.compileMaterial(m); return m; };
  const uF = { value: null as WebGLTexture | null }, uP = { value: null as WebGLTexture | null }, uD = { value: null as WebGLTexture | null };
  const noise = material(NOISE, {}), sheet = material(PAPER, { uFibre: uF }), blots = material(SHEET, { uPaperT: uP, uDrops: uD });
  // Droplets by hand: instanced quads with their own depth buffer.
  const prog = gl.createProgram()!, sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(prog, s); return s; };
  const a = sh(gl.VERTEX_SHADER, DROP_VERT), b = sh(gl.FRAGMENT_SHADER, DROP_FRAG);
  gl.bindAttribLocation(prog, 0, 'position'); gl.bindAttribLocation(prog, 1, 'drop'); gl.linkProgram(prog);
  let done = false;
  const paint = () => {
    if (done) return; done = true;
    const fbo = gl.createFramebuffer()!;
    const print = (size: number, levels: number, m: RawShaderMaterial) => {
      const t = texture(size, levels);
      lean.begin(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, t, 0);
      lean.into(fbo, size, size); lean.full(m); m.dispose();
      if (levels > 1) { gl.bindTexture(T, t); gl.generateMipmap(T); }
      lean.clean();
      return t;
    };
    U.uNoise.value = print(512, 10, noise);

    const f = texture(1024, 1); gl.bindTexture(T, f); gl.texSubImage2D(T, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, fibres(1024, rng(5)));
    uF.value = f; U.uPaperT.value = uP.value = print(1024, 11, sheet);

    const drops = texture(1024, 1), data = droplets(rng(303)), depth = gl.createRenderbuffer()!, vao = gl.createVertexArray()!;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('droplets: ' + gl.getShaderInfoLog(a) + gl.getShaderInfoLog(b) + gl.getProgramInfoLog(prog));
    lean.begin(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, 1024, 1024);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, drops, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    gl.viewport(0, 0, 1024, 1024); gl.clearBufferfv(gl.COLOR, 0, new Float32Array([0, 0, 0, 1])); gl.clearBufferfv(gl.DEPTH, 0, new Float32Array([1]));
    gl.useProgram(prog); gl.bindVertexArray(vao); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    const q = gl.createBuffer(), i = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, i); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 4);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null);
    gl.bindVertexArray(null); gl.deleteVertexArray(vao); gl.deleteBuffer(q); gl.deleteBuffer(i); gl.deleteRenderbuffer(depth); gl.deleteProgram(prog); gl.deleteShader(a); gl.deleteShader(b);
    lean.clean();

    uD.value = drops; U.uSheet.value = print(1024, 11, blots);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fbo); gl.deleteTexture(f); gl.deleteTexture(drops);
  };
  return { paint };
}
