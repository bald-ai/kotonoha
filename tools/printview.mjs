// The prints of the notebook without a browser: records what src/ui/print draws on its canvas, writes it as SVG and turns it into a PNG with sharp.
//   node tools/printview.mjs morning --on 川=川,山=山 --out /tmp/a.png        --all: every field as written;  --t 3: time;  --alive 0.7;  --box 100,200,500,300: a detail, larger
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]); };
const root = resolve(import.meta.dirname, '..'), out = '/tmp/printview'; mkdirSync(out, { recursive: true });
await build({ entryPoints: [resolve(root, 'src/ui/print/view.ts')], bundle: true, format: 'esm', platform: 'node', outfile: `${out}/view.mjs`, logLevel: 'warning', define: { 'import.meta.env.DEV': 'false' } });
const { draw, SHEETS } = await import(`file://${out}/view.mjs?${Date.now()}`);
const name = process.argv[2], sheet = SHEETS.find((s) => s.id === name) ?? SHEETS[0];

const f = (x) => (Math.round(x * 100) / 100).toString(), esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
class Pen { // just enough of CanvasRenderingContext2D
  body = []; defs = []; n = 0; stack = []; m = [1, 0, 0, 1, 0, 0]; d = '';
  s = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1, globalCompositeOperation: 'source-over', font: '10px serif', textAlign: 'start', textBaseline: 'alphabetic', open: 0 };
  static { for (const k of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'globalAlpha', 'globalCompositeOperation', 'font', 'textAlign', 'textBaseline', 'filter']) Object.defineProperty(this.prototype, k, { get() { return this.s[k]; }, set(v) { this.s[k] = v; } }); }
  save() { this.stack.push([{ ...this.s, open: 0 }, [...this.m], this.s.open]); this.s = { ...this.s, open: 0 }; }
  restore() { const [s, m, open] = this.stack.pop(); this.body.push('</g>'.repeat(this.s.open)); this.s = { ...s, open }; this.m = m; }
  mul(a, b, c, d, e, g) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * g + m[4], m[1] * e + m[3] * g + m[5]]; }
  translate(x, y) { this.mul(1, 0, 0, 1, x, y); } scale(x, y = x) { this.mul(x, 0, 0, y, 0, 0); } rotate(a) { this.mul(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); }
  setTransform(a, b, c, d, e, g) { this.m = [a, b, c, d, e, g]; }
  p(x, y) { const m = this.m; return `${f(m[0] * x + m[2] * y + m[4])} ${f(m[1] * x + m[3] * y + m[5])}`; }
  beginPath() { this.d = ''; } moveTo(x, y) { this.d += `M${this.p(x, y)}`; } lineTo(x, y) { this.d += `${this.d ? 'L' : 'M'}${this.p(x, y)}`; } closePath() { this.d += 'Z'; }
  bezierCurveTo(a, b, c, d, x, y) { this.d += `C${this.p(a, b)} ${this.p(c, d)} ${this.p(x, y)}`; } quadraticCurveTo(a, b, x, y) { this.d += `Q${this.p(a, b)} ${this.p(x, y)}`; }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  arc(x, y, r, a, b) { const n = 32; for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n; this[i || this.d ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r); } }
  grad(kind, at, r) { const id = `g${this.n++}`, stops = [], m = this.m, self = this; return { addColorStop(k, c) { stops.push(`<stop offset="${f(k)}" stop-color="${c}"/>`); }, use() { if (stops) { self.defs.push(`<${kind}Gradient id="${id}" gradientUnits="userSpaceOnUse" ${at} gradientTransform="matrix(${m.map(f).join(' ')})">${stops.join('')}</${kind}Gradient>`); this.use = () => `url(#${id})`; } return `url(#${id})`; } }; }
  createLinearGradient(a, b, c, d) { return this.grad('linear', `x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(d)}"`); }
  createRadialGradient(a, b, r0, c, d, r) { return this.grad('radial', `cx="${f(c)}" cy="${f(d)}" r="${f(r)}" fx="${f(a)}" fy="${f(b)}"`); }
  paint(c) { return typeof c === 'string' ? c : c.use(); }
  mix() { const o = this.s.globalCompositeOperation, a = this.s.globalAlpha; return (o === 'multiply' ? ' style="mix-blend-mode:multiply"' : '') + (a < 1 ? ` opacity="${f(a)}"` : ''); }
  fill(rule) { this.body.push(`<path d="${this.d}" fill="${this.paint(this.s.fillStyle)}"${rule === 'evenodd' ? ' fill-rule="evenodd"' : ''}${this.mix()}/>`); }
  stroke() { this.body.push(`<path d="${this.d}" fill="none" stroke="${this.paint(this.s.strokeStyle)}" stroke-width="${f(this.s.lineWidth * Math.hypot(this.m[0], this.m[1]))}" stroke-linecap="${this.s.lineCap}" stroke-linejoin="${this.s.lineJoin}"${this.mix()}/>`); }
  clip(rule) { const id = `c${this.n++}`; this.defs.push(`<clipPath id="${id}"><path d="${this.d}"${rule === 'evenodd' ? ' clip-rule="evenodd"' : ''}/></clipPath>`); this.body.push(`<g clip-path="url(#${id})">`); this.s.open++; }
  fillRect(x, y, w, h) { const d = this.d; this.d = ''; this.rect(x, y, w, h); this.fill(); this.d = d; }
  strokeRect(x, y, w, h) { const d = this.d; this.d = ''; this.rect(x, y, w, h); this.stroke(); this.d = d; }
  fillText(t, x, y) { const z = parseFloat(this.s.font.match(/([\d.]+)px/)?.[1] ?? 10) * Math.hypot(this.m[0], this.m[1]); this.body.push(`<text x="0" y="0" transform="translate(${this.p(x, y)}) rotate(${f((Math.atan2(this.m[1], this.m[0]) * 180) / Math.PI)})" font-family="Noto Serif CJK JP" font-weight="bold" font-size="${f(z)}" fill="${this.paint(this.s.fillStyle)}" text-anchor="${this.s.textAlign === 'center' ? 'middle' : 'start'}" dominant-baseline="${this.s.textBaseline === 'middle' ? 'central' : 'auto'}"${this.mix()}>${esc(t)}</text>`); }
  drawImage() {} setLineDash() {} measureText(t) { return { width: t.length * parseFloat(this.s.font) }; }
}
const on = {}; if (arg('all')) for (const p of sheet.fields) on[p.id] = [...p.want]; else for (const q of String(arg('on', '')).split(',').filter(Boolean)) { const [k, v] = q.split('='); on[k] = v.includes('+') || v.length > 3 ? v.split('+') : [...v]; }
const g = new Pen(), t0 = Date.now(); draw(g, sheet, { on, t: Number(arg('t', 0)), alive: Number(arg('alive', 0)), signs: !arg('nosigns'), ink: (c, x, y, z, color) => { g.save(); g.fillStyle = color; g.font = `${z}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, x, y); g.restore(); } });
const box = String(arg('box', '0,0,1200,800')).split(',').map(Number), W = Number(arg('w', 1200)), H = Math.round((W * box[3]) / box[2]);
const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${box.join(' ')}"><defs>${g.defs.join('')}</defs><rect x="-99" y="-99" width="1500" height="1100" fill="#ece2cb"/>${g.body.join('')}</svg>`;
const png = resolve(String(arg('out', `${out}/${sheet.id}.png`))); writeFileSync(png.replace(/\.png$/, '.svg'), s);
const sharp = createRequire('/opt/npm-tools/')('sharp'); await sharp(Buffer.from(s), { unlimited: true }).png().toFile(png);
console.log(png, `${g.body.length} strokes, ${(s.length / 1024).toFixed(0)} KB svg, ${Date.now() - t0} ms`);
