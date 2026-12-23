// A stage without a browser: just enough window, document and WebGL 2 for the whole engine to run in Node. No picture comes out, but
// everything else is real: scenes, loop, input, camera, shaders' uniform lists, what is sent to the graphics card and when.
//
//   const s = await stage();                 // App with the courier and the example scene
//   await s.go('example');                   // through the ink, like the game
//   s.run(2);                                // two seconds of frames; await s.settle() lets promises go on
//   s.gl.n.uploads, .draws, .uniforms ...    // counted since the start; s.count(fn) counts during fn
//   s.gl.check = true;                       // at every draw call: does the program know the present value of every shared uniform?
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from './_load.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { float: 0x1406, vec2: 0x8b50, vec3: 0x8b51, vec4: 0x8b52, int: 0x1404, bool: 0x8b56, uint: 0x1405, ivec2: 0x8b53, mat3: 0x8b5b, mat4: 0x8b5c, sampler2D: 0x8b5e, sampler2DShadow: 0x8b62 };
const REAL = { FLOAT: 0x1406, UNSIGNED_BYTE: 0x1401, UNSIGNED_SHORT: 0x1403, UNSIGNED_INT: 0x1405, SAMPLER_2D: 0x8b5e, SAMPLER_2D_SHADOW: 0x8b62, LINK_STATUS: 0x8b82, ACTIVE_UNIFORMS: 0x8b86, ACTIVE_ATTRIBUTES: 0x8b89, VERTEX_SHADER: 0x8b31, FRAGMENT_SHADER: 0x8b30, TRIANGLES: 4, TEXTURE0: 0x84c0, NONE: 0 };

/** #define NAME value, #ifdef, #ifndef, #else, #endif: all that our shaders use. */
function preprocess(src) {
  const defs = new Set(), on = [], out = [];
  for (const line of src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) {
    const m = /^\s*#\s*(\w+)\s*(\w*)/.exec(line), live = on.every(Boolean);
    if (m && m[1] === 'ifdef') on.push(defs.has(m[2])); else if (m && m[1] === 'ifndef') on.push(!defs.has(m[2])); else if (m && m[1] === 'else') on.push(!on.pop()); else if (m && m[1] === 'endif') on.pop();
    else if (live) { if (m && m[1] === 'define') defs.add(m[2]); out.push(line.replace(/\/\/.*/, '')); }
  }
  return out.join('\n');
}

export class FakeGL {
  /** Counted since the start. */
  n = { draws: 0, tris: 0, uploads: 0, uniforms: 0, links: 0, reads: 0, calls: 0 };
  /** Compare what programs know with what they should know, at every draw call. Needs `expect`: name -> value or undefined. */
  check = false; expect = () => undefined; stale = [];
  prog = null; lost = false; alive = { buffers: 0, textures: 0, programs: 0, arrays: 0 };
  constructor(canvas) { this.canvas = canvas; this.drawingBufferWidth = 1; this.drawingBufferHeight = 1; }
  getExtension(name) { return name.startsWith('EXT_color_buffer') ? {} : null; }
  getContextAttributes() { return {}; }
  isContextLost() { return this.lost; }
  createShader(type) { return { type, src: '' }; }
  shaderSource(s, src) { s.src = src; }
  getShaderSource(s) { return s.src; }
  getShaderInfoLog() { return ''; }
  getProgramInfoLog() { return ''; }
  createProgram() { this.alive.programs++; return { sh: [], bound: new Map(), uniforms: [], attribs: [] }; }
  deleteProgram() { this.alive.programs--; }
  attachShader(p, s) { p.sh.push(s); }
  bindAttribLocation(p, i, name) { p.bound.set(name, i); }
  linkProgram(p) {
    this.n.links++;
    const all = p.sh.map((s) => preprocess(s.src)), text = all.join('\n'), names = new Set();
    for (const m of text.matchAll(/\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g)) for (const d of m[2].split(',')) {
      const q = /^\s*(\w+)\s*(?:\[\s*(\w+)\s*\])?/.exec(d), name = q[1]; if (names.has(name)) continue; names.add(name);
      if (!TYPES[m[1]]) throw new Error(`stage: uniform type ${m[1]}?`);
      if ((text.match(new RegExp(`\\b${name}\\b`, 'g')) ?? []).length - all.filter((t) => new RegExp(`\\buniform\\b[^;]*\\b${name}\\b`).test(t)).length > 0) p.uniforms.push({ name, type: TYPES[m[1]], array: !!q[2], loc: { name, value: null } });
    }
    let free = 11; const vs = preprocess(p.sh.find((s) => s.type === REAL.VERTEX_SHADER).src);
    for (const m of vs.matchAll(/(?:^|[\n;])\s*(?:layout\s*\([^)]*\)\s*)?in\s+(\w+)\s+([^;]+);/g)) for (const d of m[2].split(',')) { const name = d.trim(); p.attribs.push({ name, type: TYPES[m[1]], loc: p.bound.get(name) ?? free++ }); }
  }
  getProgramParameter(p, what) { this.n.reads++; return what === REAL.LINK_STATUS ? true : what === REAL.ACTIVE_UNIFORMS ? p.uniforms.length : what === REAL.ACTIVE_ATTRIBUTES ? p.attribs.length : true; }
  getActiveUniform(p, i) { const u = p.uniforms[i]; return { name: u.name + (u.array ? '[0]' : ''), type: u.type, size: 1 }; }
  getActiveAttrib(p, i) { return { name: p.attribs[i].name, type: p.attribs[i].type, size: 1 }; }
  getUniformLocation(p, name) { return p.uniforms.find((u) => u.name === name.replace(/\[0\]$/, ''))?.loc ?? null; }
  getAttribLocation(p, name) { return p.attribs.find((a) => a.name === name)?.loc ?? -1; }
  useProgram(p) { this.prog = p; }
  readPixels() { this.n.reads++; }
  /** Drawn with something that has been thrown away: no error anywhere, it is simply missing in the picture. */
  ghosts = []; vao = null;
  ghost(what) { if (this.ghosts.length < 5) this.ghosts.push(`something is drawn with ${what} that was deleted: it is missing in the picture`); }
  bindVertexArray(v) { this.vao = v; }
  bindTexture(where, t) { if (t?.dead) this.ghost('a texture'); }
  /** Every shared uniform the current program uses must hold what the game says now. */
  drawn(mode, count, inst = 1) {
    this.n.draws++; if (mode === 4) this.n.tris += (count / 3) * inst;
    if (this.vao?.dead) this.ghost('a shape');
    if (this.check && this.prog && this.stale.length < 20) for (const u of this.prog.uniforms) { const want = this.expect(u.name); if (want === undefined) continue; const have = u.loc.value; if (!have || want.some((x, i) => Math.fround(x) !== have[i])) this.stale.push(`${u.name}: program has ${have && [...have.slice(0, 4)]}, should be ${want.slice(0, 4)}`); }
  }
  drawArrays(m, f, c) { this.drawn(m, c); }
  drawElements(m, c) { this.drawn(m, c); }
  drawArraysInstanced(m, f, c, i) { this.drawn(m, c, i); }
  drawElementsInstanced(m, c, t, o, i) { this.drawn(m, c, i); }
  uniform1i(l, v) { this.n.uniforms++; }
  uniform1ui(l, v) { this.n.uniforms++; }
  uniform2i() { this.n.uniforms++; }
}
const put = function (l, v) { this.n.uniforms++; const a = l.value ??= new Float32Array(v.length); for (let i = 0; i < v.length; i++) a[i] = v[i]; };
const stretch = (v, from, count) => (from || count ? v.subarray(from, count ? from + count : undefined) : v); // WebGL 2: srcOffset, srcLength
for (const k of ['uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv']) FakeGL.prototype[k] = function (l, v, from = 0, count = 0) { put.call(this, l, stretch(v, from, count)); };
for (const k of ['uniformMatrix3fv', 'uniformMatrix4fv']) FakeGL.prototype[k] = function (l, t, v, from = 0, count = 0) { put.call(this, l, stretch(v, from, count)); };
for (const k of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'bufferData', 'bufferSubData']) FakeGL.prototype[k] = function () { this.n.uploads++; };
for (const [k, what] of [['Buffer', 'buffers'], ['Texture', 'textures'], ['VertexArray', 'arrays']]) { FakeGL.prototype['create' + k] = function () { this.alive[what]++; return {}; }; FakeGL.prototype['delete' + k] = function (x) { if (x) { this.alive[what]--; x.dead = true; } }; }
// Everything else that the sources mention: constants get numbers, functions do nothing.
{
  let next = 0x100000; const seen = new Set();
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith('.ts')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bgl\.(\w+)/g)) seen.add(m[1]); } };
  walk(path.join(root, 'src'));
  for (const k of seen) { if (k in FakeGL.prototype) continue; if (/^[A-Z][A-Z0-9_]*$/.test(k)) FakeGL.prototype[k] = REAL[k] ?? next++; else if (/^[a-z]\w*$/.test(k)) FakeGL.prototype[k] = k.startsWith('create') || k.startsWith('fence') ? function () { return {}; } : function () { return undefined; }; }
}

const flat = (v) => (typeof v === 'number' ? [v] : v === null || v === undefined ? undefined : ArrayBuffer.isView(v) ? Array.from(v) : v.elements ? v.elements : v.isTexture ? undefined : 'w' in v ? [v.x, v.y, v.z, v.w] : 'z' in v ? [v.x, v.y, v.z] : 'y' in v ? [v.x, v.y] : undefined);
/** A 2D drawing context that draws nothing and measures everything the same. */
const pixels = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(4, w * h * 4)) });
const pen = (canvas) => new Proxy({
  canvas, measureText: (t) => ({ width: String(t).length * 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 10, fontBoundingBoxAscent: 9, fontBoundingBoxDescent: 3 }),
  getImageData: (x, y, w, h) => pixels(w, h), createImageData: (w, h) => pixels(w, h), isPointInPath: () => false,
}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 1, addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
class Path { }
for (const k of ['moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'closePath', 'addPath']) Path.prototype[k] = () => {};
class Element2 extends EventTarget {
  addEventListener(t, f, o) { super.addEventListener(t, f, o === true ? { capture: true } : o); } removeEventListener(t, f, o) { super.removeEventListener(t, f, o === true ? { capture: true } : o); }
  style = { setProperty() {}, removeProperty() {} }; classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } }; children = []; tagName;
  constructor(tag) { super(); this.tagName = tag.toUpperCase(); }
  getBoundingClientRect() { return { x: 0, y: 0, left: 0, top: 0, right: 100, bottom: 60, width: 100, height: 60 }; } querySelector() { return null; } focus() {} blur() {} contains() { return false; } closest() { return null; } matches() { return false; } insertBefore(x) { this.children.push(x); return x; } replaceChildren(...x) { this.children = x; } removeAttribute() {} getAttribute() { return null; } animate() { return { finished: Promise.resolve(), cancel() {} }; }
  dataset = {}; textContent = ''; innerHTML = ''; offsetWidth = 100; offsetHeight = 60;
  append(...x) { this.children.push(...x); } appendChild(x) { this.children.push(x); return x; } remove() {} setAttribute() {} querySelectorAll() { return []; } setPointerCapture() {}
  getContext(kind) { if (kind === 'webgl2') return (this.gl ??= new FakeGL(this)); return (this.g2 ??= pen(this)); }
  width = 300; height = 150; toDataURL() { return 'data:,'; } toBlob(f) { f(null); }
}

/** Puts window, document, location, frames and localStorage where the game looks for them. `saved` = what localStorage holds. */
export function world({ hash = '', w = 1280, h = 720, saved = new Map() } = {}) {
  // Node does not take a listener off again that was added with `true`; browsers do.
  class Target extends EventTarget { addEventListener(t, f, o) { super.addEventListener(t, f, o === true ? { capture: true } : o); } removeEventListener(t, f, o) { super.removeEventListener(t, f, o === true ? { capture: true } : o); } }
  const G = globalThis, page = new Target(), doc = Object.assign(new Target(), { hidden: false, createElement: (t) => new Element2(t), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], fonts: { add() {}, load: async () => [], check: () => true, ready: Promise.resolve() }, body: new Element2('body'), documentElement: new Element2('html') });
  let queue = [], id = 0, now = 0;
  Object.assign(page, { innerWidth: w, innerHeight: h, devicePixelRatio: 1 });
  const set = (k, v) => Object.defineProperty(G, k, { value: v, configurable: true, writable: true });
  set('window', page); set('document', doc); set('location', { hash: '#' + hash }); set('MessageChannel', class { constructor() { const a = this.port1 = { onmessage: null }; this.port2 = { postMessage: (d) => setImmediate(() => a.onmessage?.({ data: d })) }; } }); // (the real one would keep Node awake)
  set('requestAnimationFrame', (f) => { queue.push([++id, f]); return id; }); set('cancelAnimationFrame', (i) => { queue = queue.filter((q) => q[0] !== i); });
  set('localStorage', { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => { saved.set(k, String(v)); }, removeItem: (k) => { saved.delete(k); } });
  for (const [k, v] of Object.entries({ Path2D: Path, OffscreenCanvas: class extends Element2 { constructor(a, b) { super('canvas'); this.width = a; this.height = b; } }, Image: class extends Element2 { constructor() { super('img'); } }, FontFace: class { async load() { return this; } }, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) })) if (!(k in G)) set(k, v);
  const settle = (n = 3) => new Promise((r) => { const f = () => (n-- > 0 ? setImmediate(f) : r()); f(); });
  return {
    window: page, document: doc, saved, settle, canvas: new Element2('canvas'), ui: new Element2('div'),
    frame: (ms = 1000 / 60) => { now += ms; const q = queue; queue = []; for (const [, f] of q) f(now); },
    get waiting() { return queue.length; },
    fire: (t, type, more = {}) => { const e = new Event(type, { cancelable: true }); for (const k in more) Object.defineProperty(e, k, { value: more[k] }); t.dispatchEvent(e); return e; },
  };
}
/** hash: switches as in the address. entry: another bundle, for tests of a whole scene (it re-exports _stage-entry.ts and more). Every call gives a fresh game. */
export async function stage({ hash = '', w = 1280, h = 720, chars = true, entry = 'test/_stage-entry.ts' } = {}) {
  const at = world({ hash, w, h }), { canvas, frame, settle, fire } = at;
  const m = await load(entry), app = new m.App(canvas, at.ui), gl = canvas.gl;
  gl.expect = (name) => (name in m.U ? flat(m.U[name].value) : undefined);
  app.register([m.example]); if (chars) m.installChars(app);
  const s = {
    ...m, app, gl, canvas, window: at.window, document: at.document, saved: at.saved, frame, settle, fire,
    get waiting() { return at.waiting; },
    /** Seconds of frames without letting promises run; what a promise continues comes after settle(). */
    run: (seconds, ms = 1000 / 60) => { for (let t = 0; t < seconds * 1000; t += ms) frame(ms); },
    /** Frames until a promise is done, with everything that hangs on it. */
    until: async (p, limit = 60) => { let done = false, err = null; p.then(() => { done = true; }, (e) => { done = true; err = e; }); for (let t = 0; !done; t += 1 / 60) { frame(); await settle(1); if (t > limit) throw new Error('stage: still not done after ' + limit + ' s: ' + JSON.stringify(app.state()).slice(0, 600)); } if (err) throw err; },
    /** Through the ink, until the picture is clear. */
    go: (i, spawn, how) => s.until(app.go(i, spawn, how)),
    walk: async (seconds) => { for (let t = 0; t < seconds; t += 1 / 60) { frame(); await settle(1); } },
    /** What fn costs. */
    count: async (fn) => { const a = { ...gl.n }; await fn(); return Object.fromEntries(Object.entries(gl.n).map(([k, v]) => [k, v - a[k]])); },
    /** A real click at a place on the screen. */
    click: (x, y, more = {}) => { const p = { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', button: 0, ...more }; fire(canvas, 'pointermove', p); fire(canvas, 'pointerdown', p); fire(canvas, 'pointerup', p); },
  };
  app.run(); await s.until(app.boot());
  return s;
}
