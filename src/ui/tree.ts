/**
 * The bare tree that gains a leaf for every word. Trunk and boughs are strokes of the same brush; the places for the leaves are the ends
 * of the twigs. Same seed, same tree: a word keeps its twig for good.
 */
import { rand } from './cut';

export interface Twig { x: number; y: number; a: number }
export interface TreeShape { strokes: { p: number[]; w0: number; w1: number }[]; twigs: Twig[] }

/** Unit: 1000 wide, 620 high, y down. */
export function growTree(seed = 5, want = 190): TreeShape {
  const r = rand(seed), strokes: TreeShape['strokes'] = [], twigs: Twig[] = [];
  const grow = (x: number, y: number, a: number, len: number, w: number, depth: number): void => {
    const p = [x, y], n = Math.max(4, Math.round(len / 13)); let cx = x, cy = y, ca = a; const bend = (r() - 0.5) * 0.12, kink = 0.15 + depth * 0.055, forks: { x: number; y: number; a: number; k: number }[] = [];
    for (let i = 1; i <= n; i++) {
      ca += bend + (r() - 0.5) * kink;
      // Old trees: big boughs lie down under their own weight, young twigs look up for the light.
      if (depth === 1 || depth === 2) ca += ((Math.cos(ca) > 0 ? -0.34 : -2.8) - ca) * 0.05; else if (depth > 2) ca += (-Math.PI / 2 - ca) * 0.035;
      cx += Math.cos(ca) * (len / n); cy += Math.sin(ca) * (len / n); p.push(cx, cy);
      if (depth < 5 && i > n * (depth ? 0.2 : 0.4) && r() < (depth ? 0.42 : 0.66)) forks.push({ x: cx, y: cy, a: ca, k: i / n });
      if (depth >= 3 && i > 1 && r() < 0.6) twigs.push({ x: cx, y: cy, a: ca + (r() - 0.5) * 2 });
    }
    const end = w * (depth ? 0.34 : 0.55);
    strokes.push({ p, w0: w, w1: depth > 3 ? 0.6 : end });
    let s = r() < 0.5 ? 1 : -1;
    for (const f of forks) { s = -s; const l = len * (depth ? 0.7 - f.k * 0.2 : 1.12 - f.k * 0.12) * (0.82 + r() * 0.34); if (l > 15) grow(f.x, f.y, f.a + s * (depth ? 0.45 + r() * 0.55 : 0.75 + r() * 0.4), l, Math.max(1, (w + (end - w) * f.k) * (depth ? 0.6 : 0.5)), depth + 1); }
    if (depth < 5 && len > 24) { grow(cx, cy, ca + 0.26 + r() * 0.24, len * (depth ? 0.64 : 0.95), end * 0.96, depth + 1); grow(cx, cy, ca - 0.3 - r() * 0.24, len * (depth ? 0.6 : 0.9), end * 0.9, depth + 1); } else twigs.push({ x: cx, y: cy, a: ca });
  };
  grow(0, 0, -Math.PI / 2 - 0.08, 150, 40, 0);
  // Fit the crown into the picture, foot on the ground.
  let x0 = 0, x1 = 0, y0 = 0; for (const b of strokes) for (let i = 0; i < b.p.length; i += 2) { x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); y0 = Math.min(y0, b.p[i + 1]); }
  const kx = 900 / (x1 - x0), ky = 566 / -y0, X = (x: number) => 500 + (x - (x0 + x1) / 2) * kx, Y = (y: number) => 598 + y * ky, k = Math.min(kx, ky);
  for (const b of strokes) { for (let i = 0; i < b.p.length; i += 2) { b.p[i] = X(b.p[i]); b.p[i + 1] = Y(b.p[i + 1]); } b.w0 *= k; b.w1 = Math.max(0.6, b.w1 * k); }
  for (const t of twigs) { t.x = X(t.x); t.y = Y(t.y); }
  // Leaves are dealt out over the whole crown, not branch by branch, and never on top of each other.
  const inside = twigs.filter((t) => t.x > 40 && t.x < 960 && t.y > 26 && t.y < 500), out: Twig[] = [];
  for (let i = inside.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [inside[i], inside[j]] = [inside[j], inside[i]]; }
  for (let gap = 34; gap > 9 && out.length < want; gap -= 4) for (const t of inside) { if (out.length >= want) break; if (!out.some((o) => Math.hypot(o.x - t.x, o.y - t.y) < gap)) out.push(t); }
  return { strokes, twigs: out };
}

/** Paints trunk, boughs and twigs. `s` = pixels per unit. */
export function paintTree(g: CanvasRenderingContext2D, t: TreeShape, s: number, color = '#2b2529'): void {
  g.lineCap = 'round'; g.lineJoin = 'round'; const r = rand(9);
  for (const b of t.strokes) {
    const n = b.p.length / 2;
    g.fillStyle = color; g.globalAlpha = b.w0 > 6 ? 0.94 : 0.82;
    // One closed outline per bough, wobbling a little on both sides: thick where the brush pressed.
    const L: number[] = [], R: number[] = [];
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), w = (b.w0 + (b.w1 - b.w0) * k) * 0.5 * (0.9 + r() * 0.22), x0 = b.p[Math.max(0, i - 1) * 2], y0 = b.p[Math.max(0, i - 1) * 2 + 1], x1 = b.p[Math.min(n - 1, i + 1) * 2], y1 = b.p[Math.min(n - 1, i + 1) * 2 + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l;
      L.push((b.p[i * 2] + nx * w) * s, (b.p[i * 2 + 1] + ny * w) * s); R.push((b.p[i * 2] - nx * w) * s, (b.p[i * 2 + 1] - ny * w) * s);
    }
    g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) g.lineTo(L[i], L[i + 1]); for (let i = R.length - 2; i >= 0; i -= 2) g.lineTo(R[i], R[i + 1]); g.closePath(); g.fill();
    // Bark: dry streaks where the bough is wide.
    if (b.w0 > 9) { g.globalCompositeOperation = 'destination-out'; g.lineWidth = Math.max(0.7, 1.1 * s); for (let q = 0; q < b.w0 * 0.55; q++) { const c = (r() * 1.5 - 0.75), from = Math.floor(r() * (n - 3)), to = Math.min(n - 1, from + 2 + Math.floor(r() * 6)); g.globalAlpha = 0.2 + r() * 0.4; g.beginPath(); for (let i = from; i <= to; i++) { const f = L.length / 2 - 1 < i ? L.length / 2 - 1 : i, x = (L[f * 2] + R[f * 2]) / 2 + ((L[f * 2] - R[f * 2]) / 2) * c, y = (L[f * 2 + 1] + R[f * 2 + 1]) / 2 + ((L[f * 2 + 1] - R[f * 2 + 1]) / 2) * c; if (i === from) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); } g.globalCompositeOperation = 'source-over'; }
  }
  g.globalAlpha = 1;
  // The ground: one wash and a few grasses.
  const w = g.createLinearGradient(0, 578 * s, 0, 622 * s); w.addColorStop(0, 'rgba(60,54,58,0)'); w.addColorStop(0.4, 'rgba(60,54,58,.2)'); w.addColorStop(1, 'rgba(60,54,58,0)');
  g.fillStyle = w; g.beginPath(); g.ellipse((t.strokes[0].p[0] + 6) * s, 600 * s, 350 * s, 15 * s, 0, 0, 6.3); g.fill();
  g.strokeStyle = color; for (let i = 0; i < 34; i++) { const x = t.strokes[0].p[0] - 300 + r() * 600, h = 7 + r() * 17, d = (r() - 0.5) * 12; g.globalAlpha = 0.35 + r() * 0.4; g.lineWidth = (0.7 + r()) * s; g.beginPath(); g.moveTo(x * s, (600 + r() * 6) * s); g.quadraticCurveTo((x + d * 0.2) * s, (600 - h * 0.6) * s, (x + d) * s, (600 - h) * s); g.stroke(); }
  g.globalAlpha = 1;
}
/** One small leaf at the end of its twig. */
export function paintLeaf(g: CanvasRenderingContext2D, t: Twig, s: number, color: string, size = 11): void {
  g.save(); g.translate(t.x * s, t.y * s); g.rotate(t.a + Math.PI / 2 + Math.sin(t.x * 7.1) * 0.9); g.scale(size * s * (0.86 + 0.28 * Math.abs(Math.sin(t.y * 3.3))), size * s);
  g.beginPath(); g.moveTo(0, 0.1); g.bezierCurveTo(-0.95, -0.1, -0.85, -1.05, 0.03, -1.75); g.bezierCurveTo(0.88, -1.05, 0.95, -0.12, 0, 0.1); g.fillStyle = color; g.fill();
  g.globalAlpha = 0.5; g.lineWidth = 0.09; g.strokeStyle = '#fff3dc'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0.02, -1.4); g.stroke(); g.globalAlpha = 0.75; g.strokeStyle = '#2b2529'; g.lineWidth = 0.12; g.beginPath(); g.moveTo(0, 0.05); g.lineTo(-0.05, 0.5); g.stroke();
  g.restore();
}
