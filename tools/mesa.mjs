// WebGL 2 for Node: the calls our engine makes (src/core/lean.ts, pipeline.ts, paper.ts, shadow.ts, src/ink/gpu.ts), carried out by Mesa's software
// renderer through a small bridge in C (tools/mesa.c, compiled by itself, takes half a second once). No browser, no window, no queue.
//   const gl = await mesa(canvas); ... gl.picture()  → { width, height, data } of what is on the canvas, top row first
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// Mesa keeps the machine code of its shaders on disk and does not notice when the computer has got another processor over night (24 December: every picture
// ended in "Illegal instruction"). So every kind of processor has a drawer of its own.
if (!process.env.MESA_SHADER_CACHE_DIR) try { const cpu = fs.readFileSync('/proc/cpuinfo', 'utf8').split('\n\n')[0].split('\n').filter((l) => /^(model name|flags|stepping|model|cpu family)\s*:/.test(l)).join(); process.env.MESA_SHADER_CACHE_DIR = `/tmp/kotonoha-mesa/cache-${createHash('md5').update(cpu).digest('hex').slice(0, 8)}`; fs.mkdirSync(process.env.MESA_SHADER_CACHE_DIR, { recursive: true }); } catch { /* not Linux: Mesa's own place */ }
function bridge() {
  const src = path.join(here, 'mesa.c'), dir = '/tmp/kotonoha-mesa', out = path.join(dir, `${createHash('md5').update(fs.readFileSync(src)).digest('hex').slice(0, 10)}.node`);
  if (!fs.existsSync(out)) {
    fs.mkdirSync(dir, { recursive: true }); const tmp = `${out}.${process.pid}`, r = spawnSync('gcc', ['-O2', '-shared', '-fPIC', `-I${path.join(path.dirname(process.execPath), '../include/node')}`, '-o', tmp, src, '-ldl'], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('mesa.c does not compile:\n' + r.stderr); fs.renameSync(tmp, out);
  }
  return createRequire(import.meta.url)(out);
}
export const CONST = {
  DEPTH_BUFFER_BIT: 0x100, COLOR_BUFFER_BIT: 0x4000, STENCIL_BUFFER_BIT: 0x400, TRIANGLES: 4, TRIANGLE_STRIP: 5, LINES: 1, ZERO: 0, ONE: 1, NONE: 0, SRC_COLOR: 0x300, ONE_MINUS_SRC_COLOR: 0x301, SRC_ALPHA: 0x302, ONE_MINUS_SRC_ALPHA: 0x303, DST_ALPHA: 0x304, ONE_MINUS_DST_ALPHA: 0x305, DST_COLOR: 0x306, ONE_MINUS_DST_COLOR: 0x307, SRC_ALPHA_SATURATE: 0x308,
  FUNC_ADD: 0x8006, MIN: 0x8007, MAX: 0x8008, FUNC_SUBTRACT: 0x800a, FUNC_REVERSE_SUBTRACT: 0x800b, ARRAY_BUFFER: 0x8892, ELEMENT_ARRAY_BUFFER: 0x8893, UNIFORM_BUFFER: 0x8a11, STREAM_DRAW: 0x88e0, STATIC_DRAW: 0x88e4, DYNAMIC_DRAW: 0x88e8, FRONT: 0x404, BACK: 0x405, FRONT_AND_BACK: 0x408, CULL_FACE: 0xb44, BLEND: 0xbe2, DITHER: 0xbd0, STENCIL_TEST: 0xb90, DEPTH_TEST: 0xb71, SCISSOR_TEST: 0xc11, POLYGON_OFFSET_FILL: 0x8037, RASTERIZER_DISCARD: 0x8c89, CW: 0x900, CCW: 0x901,
  BYTE: 0x1400, UNSIGNED_BYTE: 0x1401, SHORT: 0x1402, UNSIGNED_SHORT: 0x1403, INT: 0x1404, UNSIGNED_INT: 0x1405, FLOAT: 0x1406, HALF_FLOAT: 0x140b, DEPTH_COMPONENT: 0x1902, RED: 0x1903, RG: 0x8227, RGB: 0x1907, RGBA: 0x1908, RGBA8: 0x8058, RGB8: 0x8051, RG8: 0x822b, R8: 0x8229, RGBA16F: 0x881a, RGBA32F: 0x8814, RG16F: 0x822f, RG32F: 0x8230, R16F: 0x822d, R32F: 0x822e, DEPTH_COMPONENT16: 0x81a5, DEPTH_COMPONENT24: 0x81a6, DEPTH_COMPONENT32F: 0x8cac,
  FRAGMENT_SHADER: 0x8b30, VERTEX_SHADER: 0x8b31, COMPILE_STATUS: 0x8b81, LINK_STATUS: 0x8b82, ACTIVE_UNIFORMS: 0x8b86, ACTIVE_ATTRIBUTES: 0x8b89, SAMPLER_2D: 0x8b5e, SAMPLER_2D_SHADOW: 0x8b62, NEVER: 0x200, LESS: 0x201, EQUAL: 0x202, LEQUAL: 0x203, GREATER: 0x204, NOTEQUAL: 0x205, GEQUAL: 0x206, ALWAYS: 0x207, VENDOR: 0x1f00, RENDERER: 0x1f01, VERSION: 0x1f02,
  NEAREST: 0x2600, LINEAR: 0x2601, NEAREST_MIPMAP_NEAREST: 0x2700, LINEAR_MIPMAP_NEAREST: 0x2701, NEAREST_MIPMAP_LINEAR: 0x2702, LINEAR_MIPMAP_LINEAR: 0x2703, TEXTURE_MAG_FILTER: 0x2800, TEXTURE_MIN_FILTER: 0x2801, TEXTURE_WRAP_S: 0x2802, TEXTURE_WRAP_T: 0x2803, TEXTURE_COMPARE_MODE: 0x884c, TEXTURE_COMPARE_FUNC: 0x884d, COMPARE_REF_TO_TEXTURE: 0x884e, TEXTURE_2D: 0xde1, TEXTURE: 0x1702, TEXTURE0: 0x84c0, TEXTURE_MAX_LEVEL: 0x813d, TEXTURE_BASE_LEVEL: 0x813c, REPEAT: 0x2901, CLAMP_TO_EDGE: 0x812f, MIRRORED_REPEAT: 0x8370,
  FRAMEBUFFER: 0x8d40, READ_FRAMEBUFFER: 0x8ca8, DRAW_FRAMEBUFFER: 0x8ca9, RENDERBUFFER: 0x8d41, COLOR_ATTACHMENT0: 0x8ce0, DEPTH_ATTACHMENT: 0x8d00, FRAMEBUFFER_COMPLETE: 0x8cd5, COLOR: 0x1800, DEPTH: 0x1801, STENCIL: 0x1802, UNPACK_ALIGNMENT: 0xcf5, PACK_ALIGNMENT: 0xd05, UNPACK_ROW_LENGTH: 0xcf2, UNPACK_FLIP_Y_WEBGL: 0x9240, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241, UNPACK_COLORSPACE_CONVERSION_WEBGL: 0x9243, QUERY_RESULT: 0x8866, QUERY_RESULT_AVAILABLE: 0x8867, MAX_TEXTURE_SIZE: 0xd33, NO_ERROR: 0,
  SYNC_GPU_COMMANDS_COMPLETE: 0x9117, ALREADY_SIGNALED: 0x911a, CONDITION_SATISFIED: 0x911c,
};
const BYTES = (type) => ({ 0x1401: 1, 0x1400: 1, 0x1403: 2, 0x1402: 2, 0x140b: 2, 0x1405: 4, 0x1406: 4, 0x1404: 4 })[type] ?? 1, PARTS = (f) => ({ 0x1903: 1, 0x1902: 1, 0x8227: 2, 0x1907: 3, 0x1908: 4 })[f] ?? 4;
const id = (x) => (x ? x.h : 0);

let N = null;
class MesaGL {
  lost = false; drawingBufferWidth = 1; drawingBufferHeight = 1; flip = false; pre = false; f = {}; screen = 0; screenTex = 0; bound = 0; size = [0, 0];
  constructor(canvas) { this.canvas = canvas; N ??= bridge(); this.renderer = N.begin(); }
  /** One of GL's own functions. */
  c(name, ...a) { return N.call((this.f[name] ??= N.find(name)), ...a); }
  getExtension(name) { return name.startsWith('EXT_color_buffer') || name === 'OES_texture_float_linear' || name === 'EXT_float_blend' ? {} : null; }
  getContextAttributes() { return {}; } isContextLost() { return false; } getSupportedExtensions() { return []; }
  getParameter(p) { return p === CONST.RENDERER ? this.renderer : p === CONST.MAX_TEXTURE_SIZE ? 8192 : 0; }
  createShader(t) { return { h: this.c('glCreateShader', t), src: '' }; } shaderSource(s, src) { s.src = src; N.source(s.h, src); } getShaderSource(s) { return s.src; } compileShader(s) { this.c('glCompileShader', s.h); } deleteShader(s) { this.c('glDeleteShader', id(s)); }
  getShaderInfoLog(s) { return N.geti('glGetShaderiv', s.h, CONST.COMPILE_STATUS) ? '' : N.log('glGetShaderInfoLog', s.h); } getShaderParameter(s, p) { return N.geti('glGetShaderiv', s.h, p); }
  createProgram() { return { h: this.c('glCreateProgram') }; } deleteProgram(p) { this.c('glDeleteProgram', id(p)); } attachShader(p, s) { this.c('glAttachShader', p.h, s.h); } bindAttribLocation(p, i, n) { this.c('glBindAttribLocation', p.h, i, n); } linkProgram(p) { this.c('glLinkProgram', p.h); } useProgram(p) { this.c('glUseProgram', id(p)); }
  getProgramInfoLog(p) { return N.log('glGetProgramInfoLog', p.h); } getProgramParameter(p, w) { const v = N.geti('glGetProgramiv', p.h, w); return w === CONST.LINK_STATUS ? !!v : v; }
  getActiveUniform(p, i) { return N.active('glGetActiveUniform', p.h, i); } getActiveAttrib(p, i) { return N.active('glGetActiveAttrib', p.h, i); }
  getUniformLocation(p, n) { const l = this.c('glGetUniformLocation', p.h, n); return l < 0 ? null : { l }; } getAttribLocation(p, n) { return this.c('glGetAttribLocation', p.h, n); }
  uniform1i(l, v) { if (l) this.c('glUniform1i', l.l, Number(v)); } uniform1ui(l, v) { if (l) this.c('glUniform1ui', l.l, v); } uniform2i(l, x, y) { if (l) this.c('glUniform2i', l.l, x, y); }
  bufferData(t, d, u) { if (typeof d === 'number') this.c('glBufferData', t, d, null, u); else this.c('glBufferData', t, d.byteLength, d, u); }
  bufferSubData(t, at, d, from = 0, n = 0) { const v = from || n ? d.subarray(from, n ? from + n : undefined) : d; this.c('glBufferSubData', t, at, v.byteLength, v); }
  bindFramebuffer(t, f) { this.bound = f ? f.h : 0; this.c('glBindFramebuffer', t, f ? f.h : this.paper()); }
  /** The canvas: a frame buffer of our own, as large as the canvas is now. */
  paper() {
    const w = this.canvas.width, h = this.canvas.height; if (this.screen && w === this.size[0] && h === this.size[1]) return this.screen;
    if (!this.screen) { this.screen = N.gen('glGenFramebuffers'); this.screenTex = N.gen('glGenRenderbuffers'); } this.size = [w, h]; this.drawingBufferWidth = w; this.drawingBufferHeight = h;
    this.c('glBindRenderbuffer', CONST.RENDERBUFFER, this.screenTex); this.c('glRenderbufferStorage', CONST.RENDERBUFFER, CONST.RGBA8, w, h); this.c('glBindFramebuffer', CONST.FRAMEBUFFER, this.screen); this.c('glFramebufferRenderbuffer', CONST.FRAMEBUFFER, CONST.COLOR_ATTACHMENT0, CONST.RENDERBUFFER, this.screenTex); return this.screen;
  }
  drawBuffers(l) { this.c('glDrawBuffers', l.length, new Uint32Array(l)); }
  clearBufferfv(b, i, v) { this.c('glClearBufferfv', b, i, v); } clearDepth(d) { N.real(0, d); } polygonOffset(a, b) { N.real(1, a, b); } texParameterf(t, p, v) { N.real(2, t, p, v); }
  vertexAttribPointer(i, n, t, norm, stride, off) { this.c('glVertexAttribPointer', i, n, t, norm, stride, off); }
  pixelStorei(p, v) { if (p === CONST.UNPACK_FLIP_Y_WEBGL) this.flip = !!v; else if (p === CONST.UNPACK_PREMULTIPLY_ALPHA_WEBGL) this.pre = !!v; else if (p !== CONST.UNPACK_COLORSPACE_CONVERSION_WEBGL) this.c('glPixelStorei', p, v); }
  /** Numbers, or a canvas: its pixels. */
  from(src, format, type) {
    if (src === null || src === undefined) return { data: null }; if (ArrayBuffer.isView(src)) return { data: src };
    const c = src.real ?? src, w = src.width, h = src.height, g = c.getContext?.('2d'), all = src.data?.length ? src.data : g?.getImageData?.(0, 0, w, h)?.data; if (!all) return { w, h, data: new Uint8Array(w * h * PARTS(format) * BYTES(type)) };
    const k = PARTS(format), out = new Uint8Array(w * h * k); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((this.flip ? h - 1 - y : y) * w + x) * k, j = (y * w + x) * 4, a = this.pre ? all[j + 3] / 255 : 1; for (let p = 0; p < k; p++) out[i + p] = p === 3 ? all[j + 3] : all[j + p] * a; }
    return { w, h, data: out };
  }
  texImage2D(t, level, inner, ...r) { if (r.length <= 3) { const [format, type, src] = r, p = this.from(src, format, type); this.c('glPixelStorei', CONST.UNPACK_ALIGNMENT, 1); this.c('glTexImage2D', t, level, inner, p.w, p.h, 0, format, type, p.data); } else { const [w, h, border, format, type, src] = r; this.c('glTexImage2D', t, level, inner, w, h, border, format, type, this.from(src, format, type).data); } }
  texSubImage2D(t, level, x, y, ...r) { if (r.length <= 3) { const [format, type, src] = r, p = this.from(src, format, type); this.c('glPixelStorei', CONST.UNPACK_ALIGNMENT, 1); this.c('glTexSubImage2D', t, level, x, y, p.w, p.h, format, type, p.data); } else { const [w, h, format, type, src] = r; this.c('glTexSubImage2D', t, level, x, y, w, h, format, type, this.from(src, format, type).data); } }
  framebufferTexture2D(t, at, k, tex, level) { this.c('glFramebufferTexture2D', t, at, k, id(tex), level); } framebufferRenderbuffer(t, at, k, r) { this.c('glFramebufferRenderbuffer', t, at, k, id(r)); }
  readPixels(x, y, w, h, f, t, out) { this.c('glReadPixels', x, y, w, h, f, t, out); }
  fenceSync() { return {}; } clientWaitSync() { return CONST.ALREADY_SIGNALED; } deleteSync() {} createQuery() { return {}; } deleteQuery() {} beginQuery() {} endQuery() {} getQueryParameter() { return 0; } readBuffer() {}
  getError() { return this.c('glGetError'); }
  /** What is on the canvas now. */
  picture() {
    const w = this.canvas.width, h = this.canvas.height, raw = new Uint8Array(w * h * 4), data = new Uint8Array(w * h * 3); this.c('glBindFramebuffer', CONST.FRAMEBUFFER, this.paper()); this.c('glReadPixels', 0, 0, w, h, CONST.RGBA, CONST.UNSIGNED_BYTE, raw);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, j = (y * w + x) * 3; data[j] = raw[i]; data[j + 1] = raw[i + 1]; data[j + 2] = raw[i + 2]; } return { width: w, height: h, data };
  }
}
Object.assign(MesaGL.prototype, CONST);
for (const [k, one] of [['Buffer', 'glGenBuffers glDeleteBuffers'], ['Texture', 'glGenTextures glDeleteTextures'], ['VertexArray', 'glGenVertexArrays glDeleteVertexArrays'], ['Framebuffer', 'glGenFramebuffers glDeleteFramebuffers'], ['Renderbuffer', 'glGenRenderbuffers glDeleteRenderbuffers']]) { const [g, d] = one.split(' '); MesaGL.prototype['create' + k] = () => ({ h: N.gen(g) }); MesaGL.prototype['delete' + k] = (x) => { if (x) N.del(d, x.h); }; }
for (const [k, n] of [['bindBuffer', 'glBindBuffer'], ['bindTexture', 'glBindTexture'], ['bindRenderbuffer', 'glBindRenderbuffer']]) MesaGL.prototype[k] = function (t, x) { this.c(n, t, id(x)); };
MesaGL.prototype.bindVertexArray = function (x) { this.c('glBindVertexArray', id(x)); };
/** WebGL 2: a stretch of a longer list (srcOffset, srcLength; 0 = to its end). */
const part = (v, from, count) => { const a = v instanceof Float32Array ? v : new Float32Array(v); return from || count ? a.subarray(from, count ? from + count : undefined) : a; };
for (const [k, n] of [['uniform1fv', 1], ['uniform2fv', 2], ['uniform3fv', 3], ['uniform4fv', 4]]) MesaGL.prototype[k] = function (l, v, from = 0, count = 0) { if (l) { const a = part(v, from, count); this.c('gl' + k[0].toUpperCase() + k.slice(1), l.l, Math.floor(a.length / n), a); } };
for (const [k, n] of [['uniformMatrix3fv', 9], ['uniformMatrix4fv', 16]]) MesaGL.prototype[k] = function (l, t, v, from = 0, count = 0) { if (l) { const a = part(v, from, count); this.c('gl' + k[0].toUpperCase() + k.slice(1), l.l, a.length / n, t, a); } };
for (const k of ['activeTexture', 'enable', 'disable', 'cullFace', 'frontFace', 'depthFunc', 'depthMask', 'colorMask', 'blendEquation', 'blendEquationSeparate', 'blendFunc', 'blendFuncSeparate', 'viewport', 'scissor', 'texParameteri', 'texStorage2D', 'generateMipmap', 'enableVertexAttribArray', 'disableVertexAttribArray', 'vertexAttribDivisor', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'renderbufferStorage', 'clear', 'flush', 'finish', 'invalidateFramebuffer', 'checkFramebufferStatus'])
  MesaGL.prototype[k] ??= k === 'invalidateFramebuffer' ? () => {} : function (...a) { return this.c('gl' + k[0].toUpperCase() + k.slice(1), ...a); };
export const mesa = (canvas) => new MesaGL(canvas);
