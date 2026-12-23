// The ink system. Start with docs/INK.md.
export { allGlyphs, glyph, hasGlyph, setGlyphSwap, STROKE_CREDIT } from './strokes.ts';
export type { Component, GlyphDef, StrokeDef } from './strokes.ts';
export { shapeGlyph } from './shape.ts';
export type { InkShape, ShapeOptions } from './shape.ts';
export { InkPainter } from './painter.ts';
export type { PaintOptions } from './painter.ts';
export { INK_BLACK, InkAtlas, InkGlyphs } from './atlas.ts';
export type { AtlasOptions, GlyphPlace, InkStyle } from './atlas.ts';
export { INK_READ, INK_TILE, NOISE, TILE_PAD } from './glsl.ts';
