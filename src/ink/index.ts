// The ink system. Start with docs/INK.md.
export { addDrawing, allGlyphs, End, glyph, hasGlyph, setGlyphSwap, Start, STROKE_CREDIT } from './strokes.ts';
export type { Component, GlyphDef, StrokeDef } from './strokes.ts';
export { shapeGlyph } from './shape.ts';
export type { InkShape, ShapeOptions } from './shape.ts';
export { InkGpu } from './gpu.ts';
export type { InkTarget } from './gpu.ts';
export { InkPainter } from './painter.ts';
export type { PaintOptions } from './painter.ts';
export { INK_BLACK, InkAtlas, InkGlyphs } from './atlas.ts';
export type { AtlasOptions, GlyphPlace, InkSource, InkStyle } from './atlas.ts';
export { INK_READ, INK_TILE, NOISE, TILE_PAD } from './glsl.ts';
export { FuseMotion, Fusion, planFuse } from './fuse.ts';
export type { FusePlan, FuseSeat } from './fuse.ts';
export { WritePad } from './pad.ts';
export type { PadHooks, PadOptions, Spot, WriteOptions, WriteResult } from './pad.ts';
