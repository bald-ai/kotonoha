/** Bites taken out of the moon: three circles that the shader leaves out. The outline follows by itself, because the look draws lines where things end. */
import { Vector3 } from 'three';
import type { WorldMaterialOptions } from '../../core/materials';
import type { Cut } from './cut';

/** Where the teeth go: x, y, radius in the moon's own metres. */
const TEETH = [[-0.46, 0.24, 0.40], [0.52, 0.80, 0.46], [0.0, 0.62, 0.95]] as const;
const p = new Vector3();
export class Bites {
  /** The moon that is being eaten. */
  of: Cut | null = null;
  n = 0;
  readonly uniform = { value: new Float32Array(12) };
  private readonly k = [0, 0, 0];
  update(dt: number): void {
    const v = this.uniform.value, c = this.of;
    for (let i = 0; i < 3; i++) {
      const on = this.n > i ? 1 : 0; this.k[i] = on ? Math.min(1, this.k[i] + dt * 14) : 0;
      if (!c || !on) { v[i * 4 + 2] = 0; continue; }
      const t = TEETH[i]; c.puppet.point('body', [t[0], t[1], 0], p); v[i * 4] = p.x; v[i * 4 + 1] = p.y; v[i * 4 + 2] = t[2] * c.sizeNow * this.k[i];
    }
  }
}
/** For the moon's own material. */
export const bitten = (b: Bites): WorldMaterialOptions => ({
  head: 'uniform vec4 uBite[3];', uniforms: { uBite: b.uniform },
  frag: /* glsl */ `for (int i = 0; i < 3; i++) { vec2 q = W.xy - uBite[i].xy; float a = atan(q.y, q.x), r = uBite[i].z * (1. + .055 * abs(sin(a * 7.))); if (r > 0. && length(q) < r) discard; }`,
});
/** For drawings on the backdrop: bare paper and ink, as if nobody had named it; uClip = how far the brush has come. */
export const sketched = (clip: { value: number }): WorldMaterialOptions => ({
  head: 'uniform float uClip;', uniforms: { uClip: clip }, vert: 'vRev = vec4(0., 0., 0., -1e4); vRevX.x = 1.;', frag: 'if (W.x > uClip) discard;',
});
