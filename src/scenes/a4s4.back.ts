/**
 * The back of the page: a few words of his, in any language, or drawn by his own hand. If he left it empty, one red paw print, like a seal.
 * And always the station's stamp with the date of the day she got it. Painted once on a canvas while the scene is built.
 */
import { keep } from '../core/keep';
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';
import type { SceneCtx } from '../core/scene';
import { rng } from '../kit/geo';
import { TITLE } from '../lang/lines';
import { drawInk } from '../ui/brush';
import { loadFonts } from '../ui/fonts';
import type { Gift } from './a4s4.gift';
import type { Layout } from './a4s4.layout';

const INK = '#2b2434', RED = '#b5301f', HANDWRITING = "'Klee','Fell','Segoe Print','Bradley Hand','Comic Sans MS',cursive";

export async function backOfPage(ctx: SceneCtx, L: Layout, g: Gift): Promise<CanvasTexture> {
  const W = 2048, H = Math.round((W * L.h) / L.w), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true })!, u = W / L.w;                                               // u = pixels per sign
  await Promise.race([loadFonts(), new Promise((r) => setTimeout(r, 1500))]); await ctx.breathe();
  if (g.drawing) drawn(x, g.drawing, W, H); else if (g.note) written(x, g.note, W, H, u); else paw(x, W * 0.5, H * 0.47, u * 2.5, -0.22);
  stamp(x, W - u * 5.2, H - u * 4.3, u * 2.45);
  keep(c); const t = new CanvasTexture(c); t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.premultiplyAlpha = true;
  return ctx.own(t);
}
/** Handwriting, as large as the sheet allows: three words fill it, three sentences still fit. */
function written(x: CanvasRenderingContext2D, text: string, W: number, H: number, u: number): void {
  const wide = W - u * 8.5, high = H - u * 6.2; let size = u * 2.6, lines: string[] = [];
  const wrap = (s: number): string[] => { x.font = `600 ${s}px ${HANDWRITING}`; const out: string[] = []; for (const para of text.split(/\n/)) { let l = ''; for (const w of para.split(/\s+/).filter(Boolean)) { const t = l ? `${l} ${w}` : w; if (l && x.measureText(t).width > wide) { out.push(l); l = w; } else l = t; } while (x.measureText(l).width > wide && l.length > 1) { let k = l.length - 1; while (k > 1 && x.measureText(l.slice(0, k)).width > wide) k--; out.push(l.slice(0, k)); l = l.slice(k); } out.push(l); } return out; };
  for (;;) { lines = wrap(size); if (lines.length * size * 1.42 <= high && lines.every((l) => x.measureText(l).width <= wide) || size < u * 0.62) break; size *= 0.94; }
  const r = rng(text.length + 3), step = size * 1.42, w = Math.max(...lines.map((l) => x.measureText(l).width)), y0 = H * 0.46 - ((lines.length - 1) / 2) * step, x0 = W / 2 - Math.min(wide, w) / 2;
  x.fillStyle = INK; x.textBaseline = 'middle';
  // One hand, one evening: no line is quite straight, no word quite where the last one was.
  lines.forEach((l, i) => { x.save(); x.translate(x0 + (r() - 0.5) * size * 0.4 + (lines.length === 1 ? 0 : size * 0.10 * i * 0.2), y0 + i * step + (r() - 0.5) * size * 0.12); x.rotate(-0.012 + (r() - 0.5) * 0.012); let px = 0; for (const word of l.split(/(\s+)/)) { x.globalAlpha = 0.90 + r() * 0.10; x.fillText(word, px, (r() - 0.5) * size * 0.05); px += x.measureText(word).width; } x.restore(); });
  x.globalAlpha = 1;
}
/** x, y, pressure … in shares of the width of the sheet he wrote on. */
function drawn(x: CanvasRenderingContext2D, strokes: readonly (readonly number[])[], W: number, H: number): void {
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (const s of strokes) for (let i = 0; i + 2 < s.length; i += 3) { x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); }
  const k = Math.min((W * 0.74) / Math.max(0.05, x1 - x0), (H * 0.70) / Math.max(0.05, y1 - y0), W * 1.25), ox = W / 2 - ((x0 + x1) / 2) * k, oy = H * 0.47 - ((y0 + y1) / 2) * k;
  x.strokeStyle = x.fillStyle = INK; x.lineCap = x.lineJoin = 'round';
  for (const s of strokes) {
    if (s.length === 3) { x.beginPath(); x.arc(ox + s[0] * k, oy + s[1] * k, k * 0.006, 0, 7); x.fill(); continue; }
    for (let i = 3; i + 2 < s.length; i += 3) { x.lineWidth = k * (0.0035 + 0.0085 * Math.max(0.1, Math.min(1, s[i + 2]))); x.beginPath(); x.moveTo(ox + s[i - 3] * k, oy + s[i - 2] * k); x.lineTo(ox + s[i] * k, oy + s[i + 1] * k); x.stroke(); }
  }
}
/** Somebody small has signed for it. */
function paw(x: CanvasRenderingContext2D, cx: number, cy: number, s: number, turn: number): void {
  const r = rng(8); x.save(); x.translate(cx, cy); x.rotate(turn); x.fillStyle = RED;
  const pad = (px: number, py: number, a: number, b: number, t: number): void => { x.save(); x.translate(px * s, py * s); x.rotate(t); x.beginPath(); for (let i = 0; i <= 40; i++) { const q = (i / 40) * Math.PI * 2, w = 1 + 0.035 * Math.sin(q * 5 + px * 9) + 0.02 * Math.sin(q * 11); x.lineTo(Math.cos(q) * a * s * w, Math.sin(q) * b * s * w); } x.fill(); x.restore(); };
  // a fox: a small three-lobed pad, four narrow toes, the middle two far in front
  x.globalAlpha = 0.92; pad(0, 0.42, 0.42, 0.33, 0); pad(-0.27, 0.56, 0.22, 0.20, 0.5); pad(0.27, 0.56, 0.22, 0.20, -0.5); pad(-0.24, -0.46, 0.185, 0.30, -0.08); pad(0.24, -0.46, 0.185, 0.30, 0.08); pad(-0.68, 0.00, 0.17, 0.28, -0.42); pad(0.68, 0.00, 0.17, 0.28, 0.42);
  // paste never covers everything
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 130; i++) { x.globalAlpha = 0.25 + 0.5 * r(); x.beginPath(); x.arc((r() - 0.5) * 2 * s, (r() - 0.42) * 1.9 * s, s * (0.006 + 0.020 * r() * r()), 0, 7); x.fill(); }
  x.restore(); x.globalAlpha = 1;
}
/** A mountain, a rope, a small car: where the letter was on its way, and when. */
function stamp(x: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  const r = rng(4), d = new Date(), date = `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}`;
  x.save(); x.translate(cx, cy); x.rotate(0.13); x.strokeStyle = x.fillStyle = RED; x.globalAlpha = 0.80; x.lineJoin = x.lineCap = 'round';
  x.lineWidth = s * 0.055; x.beginPath(); x.arc(0, 0, s, 0, 7); x.stroke(); x.lineWidth = s * 0.022; x.beginPath(); x.arc(0, 0, s * 0.91, 0, 7); x.stroke();
  x.lineWidth = s * 0.034; x.beginPath(); x.moveTo(-0.78 * s, 0.26 * s); x.lineTo(-0.44 * s, -0.10 * s); x.lineTo(-0.30 * s, 0.03 * s); x.lineTo(0.02 * s, -0.60 * s); x.lineTo(0.30 * s, -0.02 * s); x.lineTo(0.44 * s, -0.16 * s); x.lineTo(0.78 * s, 0.26 * s); x.stroke();
  x.lineWidth = s * 0.018; x.beginPath(); x.moveTo(-0.86 * s, 0.14 * s); x.lineTo(0.02 * s, -0.52 * s); x.stroke(); x.fillRect(-0.50 * s, -0.10 * s, 0.20 * s, 0.13 * s); x.fillRect(-0.41 * s, -0.17 * s, 0.02 * s, 0.08 * s);
  x.font = `600 ${s * 0.255}px 'Klee','Fell',serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(date, 0, s * 0.45);
  [...TITLE.text].forEach((ch, i) => drawInk(x, ch, (-0.30 + i * 0.205) * s, 0.565 * s, s * 0.19, { color: RED, hairs: false, weight: 1.2 }));
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90; i++) { x.globalAlpha = 0.3 + 0.5 * r(); x.beginPath(); x.arc((r() - 0.5) * 2.1 * s, (r() - 0.5) * 2.1 * s, s * (0.006 + 0.03 * r() * r()), 0, 7); x.fill(); }
  x.restore(); x.globalAlpha = 1;
}
