// Reads the compact stroke asset (assets/strokes/strokes.ts, built by tools/strokes.mjs from KanjiVG).
// Coordinates are in a unit box, y downwards, exactly as a character sits in its square on the page.
import { CHARS, COMPONENTS, DATA } from '../../assets/strokes/strokes.ts';

/** Show this in the credits: the licence asks for it. */
export const STROKE_CREDIT = 'Stroke data: KanjiVG © Ulrich Apel, kanjivg.tagaini.net, CC BY-SA 3.0';

/** How the brush leaves the paper. */
export const enum End { Stop, Sweep, Press, Hook, Flick, Dot, Ring, Lift }
/** How it lands. */
export const enum Start { Press, Soft, Thin, Join }

export interface StrokeDef {
  start: Start;
  end: End;
  /** The stroke stops on another stroke, so it needs no foot of its own. */
  joined: boolean;
  /** Recommended full width of the line, in box units. */
  width: number;
  /** Turns within the stroke: position along it (0..1) and angle in radians. */
  corners: { u: number; turn: number }[];
  /** Cubic Bézier chain: x0,y0, x1,y1,x2,y2,x3,y3, … */
  curve: Float32Array;
}

/** A named part of a character, e.g. 木 inside 休. `orig` is the full form when `el` is a squeezed one (亻 → 人). */
export interface Component { el: string; orig: string; strokes: number[]; box: [number, number, number, number] }

export interface GlyphDef { char: string; strokes: StrokeDef[]; components: Component[] }

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const SIX = new Uint8Array(128);
for (let i = 0; i < 64; i++) SIX[ALPHABET.charCodeAt(i)] = i;

let index: Map<string, number> | null = null; // char -> offset in DATA
const cache = new Map<string, GlyphDef>();
let comps: Map<string, string> | null = null;

function at(o: number): number { return SIX[DATA.charCodeAt(o)]; }

function buildIndex(): Map<string, number> {
  const m = new Map<string, number>();
  let o = 0;
  for (const c of CHARS) {
    m.set(c, o);
    for (let n = at(o++); n > 0; n--) o += 4 + at(o + 3) * 2 + (at(o + 2) * 3 + 1) * 4;
  }
  return m;
}

export function hasGlyph(char: string): boolean { return (index ??= buildIndex()).has(char); }

/** All characters in the asset, in glyphs.txt order. */
export function allGlyphs(): string[] { return [...CHARS]; }

/**
 * Blindfold mode for playtests: every shape the ink system draws is looked up through glyph(), so one function can swap
 * them all. `setGlyphSwap(blindGlyph)` and か is drawn as another kana everywhere, while the game still means か.
 */
export function setGlyphSwap(fn: ((char: string) => string) | null): void { swap = fn; for (const f of listeners) f(); }
/** Tells caches to redraw when the swap changes. Returns the off switch. */
export function onGlyphSwap(fn: () => void): () => void { listeners.add(fn); return () => listeners.delete(fn); }
let swap: ((char: string) => string) | null = null;
const listeners = new Set<() => void>();

/** The strokes of a character. THE lookup: nothing else in the game may ask what a sign looks like. */
export function glyph(char: string): GlyphDef { return load(swap ? swap(char) : char); }

/** A small drawing of our own under a private name (U+E000 …), so that it can be written, shown and melted like any sign. See game/doodles.ts. */
export function addDrawing(name: string, strokes: StrokeDef[], components: Component[] = []): void { cache.set(name, { char: name, strokes, components }); }

function load(char: string): GlyphDef {
  const hit = cache.get(char);
  if (hit) return hit;
  let o = (index ??= buildIndex()).get(char) ?? -1;
  if (o < 0) throw new Error(`ink: no strokes for "${char}" — add it to src/ink/glyphs.txt and run node tools/strokes.mjs`);
  const strokes: StrokeDef[] = [];
  for (let n = at(o++); n > 0; n--) {
    const kind = at(o), width = at(o + 1) / 512, cubics = at(o + 2), turns = at(o + 3);
    o += 4;
    const corners: StrokeDef['corners'] = [];
    for (let i = 0; i < turns; i++, o += 2) corners.push({ u: at(o) / 63, turn: (at(o + 1) / 63) * Math.PI });
    const curve = new Float32Array((cubics * 3 + 1) * 2);
    for (let i = 0; i < curve.length; i++, o += 2) curve[i] = ((at(o) * 64 + at(o + 1)) / 4095) * 1.25 - 0.125;
    strokes.push({ start: (kind >> 3) & 3, end: kind & 7, joined: kind > 31, width, corners, curve });
  }
  const def: GlyphDef = { char, strokes, components: readComponents(char, strokes) };
  cache.set(char, def);
  return def;
}

function readComponents(char: string, strokes: StrokeDef[]): Component[] {
  if (!comps) {
    comps = new Map();
    for (const entry of COMPONENTS.split(';')) {
      const c = String.fromCodePoint(entry.codePointAt(0)!);
      comps.set(c, entry.slice(c.length));
    }
  }
  const text = comps.get(char);
  if (!text) return [];
  return text.split(',').map((part) => {
    const [name, ranges] = part.split(':');
    const [el, orig = ''] = name.split('=');
    const list: number[] = [];
    for (const r of ranges.split('+')) {
      const [a, b = a] = r.split('-').map(Number);
      for (let i = a; i <= b; i++) list.push(i);
    }
    return { el, orig, strokes: list, box: boundsOf(strokes, list) };
  });
}

/** Tight box around the centre lines of some strokes: [x0, y0, x1, y1]. */
export function boundsOf(strokes: StrokeDef[], list: number[]): [number, number, number, number] {
  let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
  for (const i of list) {
    const c = strokes[i].curve;
    for (let k = 0; k + 7 < c.length; k += 6)
      for (let j = 0; j <= 8; j++) {
        const t = j / 8, s = 1 - t, a = s * s * s, b = 3 * s * s * t, d = 3 * s * t * t, e = t * t * t;
        const x = a * c[k] + b * c[k + 2] + d * c[k + 4] + e * c[k + 6], y = a * c[k + 1] + b * c[k + 3] + d * c[k + 5] + e * c[k + 7];
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
  }
  return [x0, y0, x1, y1];
}
