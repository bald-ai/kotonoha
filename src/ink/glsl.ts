// Shader text shared by everything that shows ink. Kept in one place so that a leaf in the world, the writing pad and
// a stone stele all agree on what ink looks like.

/** Integer hash noise: identical on every GPU, no sin(). Needs all 32 bits: without `highp int` a fragment shader may count with 16 (phones, Mesa), the noise is 0 everywhere, and thin strokes lose their ends. */
export const NOISE = /* glsl */ `
precision highp int;
float h21(ivec2 p) {
  uvec2 q = uvec2(p);
  q = 1103515245u * ((q >> 1u) ^ q.yx);
  uint n = 1103515245u * (q.x ^ (q.y >> 3u));
  return float(n >> 8u) * 5.9604648e-8;
}
float vnoise(vec2 p) {
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + ivec2(1, 0)), f.x), mix(h21(i + ivec2(0, 1)), h21(i + ivec2(1, 1)), f.x), f.y);
}
`;

/**
 * What the painter leaves in a tile ("ink buffer"), and how to read it:
 *   r  how much ink stayed on the paper (bristle marks, dry streaks)
 *   g  1 - time the brush got there, as a fraction of the whole character
 *   b  signed distance to the edge of the stroke, 0.5 = edge, +-INK_RANGE box units
 *   a  how wet it was left: 1 where the brush pressed and ink pooled
 */
export const INK_READ = /* glsl */ `
#define INK_RANGE 0.05
struct Ink { float cover; float load; float age; };
// g: texel of the ink buffer. px: box units per screen pixel. progress: 0..1. grain: paper noise 0..1. bleed: how far ink creeps into it.
Ink readInk(vec4 g, float px, float progress, float grain, float bleed) {
  Ink k;
  float t = 1.0 - g.g, pooled = g.a;
  float sd = (g.b * 2.0 - 1.0) * INK_RANGE + (grain - 0.52) * bleed * (1.0 + pooled);
  float soft = max(px * 0.62, 0.0006);
  k.age = progress - t;
  k.cover = smoothstep(-soft, soft, sd) * smoothstep(-0.004, 0.012, k.age + step(1.0, progress));
  k.load = g.r * (1.0 + 0.1 * pooled);
  return k;
}
`;

/** Room around the character's square inside a tile, in box units: sweeps and hooks may leave the square a little. */
export const TILE_PAD = 0.08;

/** GLSL for materials that ink a tile of an InkAtlas onto their own surface. Needs the atlas' uniforms, plus NOISE and INK_READ. */
export const INK_TILE = /* glsl */ `
uniform sampler2D tInk;
uniform vec4 uInkGrid;   // columns, tile size in uv, pad
// box: position inside the character's square, 0..1, y DOWN. slot: from atlas.slot('木').
vec2 inkUv(vec2 box, float slot) {
  vec2 cell = vec2(mod(slot, uInkGrid.x), floor(slot / uInkGrid.x + 0.001));
  vec2 p = clamp((vec2(box.x, 1.0 - box.y) + uInkGrid.z) / (1.0 + 2.0 * uInkGrid.z), 0.004, 0.996);
  return (cell + p) * uInkGrid.y;
}
`;
