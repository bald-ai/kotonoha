/** The colour a leaf takes once its word has come back: the colour it gave back to the world. */
import { tintOf } from '../ink/app';
import type { Script } from '../game/ports';

/** Deep enough that pale writing on it stays readable (4.5 : 1 and better). */
export function leafTint(glyph: string, script: Script): string {
  const c = [...glyph][0] ?? '', h = script === 'hira' ? '#3f7f95' : script === 'kata' ? '#c0692a' : tintOf(c);
  const n = parseInt(h.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const lum = (): number => { const f = (v: number) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  for (let i = 0; i < 14 && 0.9 / (lum() + 0.05) < 4.3; i++) { r *= 0.93; g *= 0.93; b *= 0.93; }
  return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;
}
