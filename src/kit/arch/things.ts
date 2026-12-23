/** Things with a job: the sky-mirror, a water basin, a fire basket, the giant inkstone with slots. */
import { Geo, TAU, circle, hash3, mix, type Col, type V2, type V3 } from '../geo';
import { INK, PIGMENT } from '../../core/look-palette';
import { bar, built, lineOf, palOf, type Built, type PropOpts } from './common';
import { rope } from './paper';

/**
 * The sky-mirror: a round bronze mirror taller than the courier, held by two wooden cloud scrolls.
 * faces.front = the disc (write 日 or 月 on it), at.front = where to stand. disc: false leaves the disc out, so that you can make
 * it a prop of its own with `mirrorDisc` and let it shine or turn.
 */
export function skyMirror(g: Geo, o: PropOpts & { r?: number; disc?: boolean } = {}): Built {
  const r = o.r ?? 1.05, P = palOf(o), B = P.built, G = P.ground, word = o.word ?? 0, w = { kind: 'wood' as const, word }, cy = r * 1.34 + 0.42, z = 0;
  const part = g.group(() => {
    g.extrude(circle(r * 1.55, 24, r * 0.95), 0.24, { bevel: 0.04, color: G.stone2, kind: 'stone', word }).move(0, -0.06, 0); g.extrude(circle(r * 1.3, 24, r * 0.74), 0.2, { bevel: 0.04, color: G.stone, kind: 'stone', word }).move(0, 0.17, 0);
    // Cloud scrolls left and right.
    const scroll = (s: number) => { const pts: V3[] = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = -0.5 + t * 5.4, q = r * 0.3 * (1 - t * 0.72); pts.push([s * (r * 0.98 + Math.cos(a) * q - r * 0.05), 0.42 + r * 0.5 + Math.sin(a) * q, z]); } bar(g, [[s * r * 0.35, 0.44, z] as const, [s * r * 0.8, 0.42 + r * 0.06, z] as const, [s * r * 1.16, 0.42 + r * 0.25, z] as const, ...pts], (t) => 0.3 * (1 - t * 0.35), (t) => 0.17 * (1 - t * 0.45), { ...w, color: B.wood2 }); };
    scroll(1); scroll(-1);
    g.box(r * 1.5, 0.2, 0.42, { ...w, color: B.wood2, bevel: 0.03 }).move(0, 0.36, z);
    for (const s of [-1, 1]) g.beam([s * r * 0.55, 0.5, z], [s * r * 0.78, cy - r * 0.62, z], 0.16, 0.2, { ...w, color: B.wood2, bevel: 0.02 });
    if (o.disc !== false) mirrorDisc(g, { ...o, r }).part.move(0, cy, z);
  }, lineOf(o));
  return built(part, { block: [[[-r * 1.35, -r * 0.7], [r * 1.35, -r * 0.7], [r * 1.35, r * 0.7], [-r * 1.35, r * 0.7]]], faces: { front: { at: [0, cy, z + 0.1], normal: [0, 0, 1], up: [0, 1, 0], w: r * 1.36, h: r * 1.36 } }, at: { centre: [0, cy, z], front: [0, 0, r * 0.95 + 0.9] } });
}
/** The disc alone, centred on the origin, facing +Z. */
export function mirrorDisc(g: Geo, o: PropOpts & { r?: number; color?: Col } = {}): Built {
  const r = o.r ?? 1.05, B = palOf(o).built, word = o.word ?? 0, c = { word, kind: 'metal' as const };
  const part = g.group(() => {
    g.lathe([[0, 0], [r * 0.98, 0], [r, 0.03], [r, 0.12], [r * 0.95, 0.15], [r * 0.9, 0.15], [r * 0.885, 0.1]], { ...c, sides: 40, color: B.gold, crease: 30 }).rotX(Math.PI / 2).move(0, 0, -0.06);
    g.cyl(r * 0.89, r * 0.89, 0.02, { ...c, kind: 'glass', sides: 40, color: o.color ?? mix(PIGMENT.mist, PIGMENT.azuritePale, 0.25) }).rotX(Math.PI / 2).move(0, 0, 0.03);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + TAU / 16; g.sphere(r * 0.04, { ...c, seg: 8, color: mix(B.gold, PIGMENT.gofun, 0.25) }).move(Math.sin(a) * r * 0.945, Math.cos(a) * r * 0.945, 0.09); }
  }, lineOf(o));
  return built(part, { faces: { front: { at: [0, 0, 0.055], normal: [0, 0, 1], up: [0, 1, 0], w: r * 1.36, h: r * 1.36 } } });
}
/** A hollowed stone full of water, a bamboo spout, a ladle. at.water = middle of the surface. water channel separate, so that 水 can fill it. */
export function basin(g: Geo, o: PropOpts & { r?: number; h?: number; water?: number; spout?: boolean } = {}): Built {
  const r = o.r ?? 0.52, h = o.h ?? 0.62, P = palOf(o), G = P.ground, B = P.built, word = o.word ?? 0, seed = o.seed ?? 5, bam = PIGMENT.willow;
  const part = g.group(() => {
    const n = 11, ring = (k: number, wob: number): V2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = r * k * (1 + wob * (hash3(i, 1, 1, seed) - 0.5)); return [Math.cos(a) * q, Math.sin(a) * q] as const; });
    g.extrude(ring(1.02, 0.26), h, { bevel: 0.07, holes: [circle(r * 0.68, 18)], color: G.stone, kind: 'stone', word, crease: 48 }).tint((_, y) => mix(G.stone, G.moss, 0.7 * Math.max(0, 1 - y / (h * 0.7)))).shade(0.6, 1).move(0, -0.05, 0);
    g.cyl(r * 0.7, r * 0.7, 0.02, { sides: 18, color: PIGMENT.stream, kind: 'water', word: o.water ?? word }).move(0, h - 0.17, 0);
    if (o.spout !== false) {
      g.rod([-r * 1.3, 0, -r * 0.7], [-r * 1.3, h + 0.62, -r * 0.7], 0.06, { sides: 8, color: bam, kind: 'wood', word }); g.rod([-r * 1.42, h + 0.5, -r * 0.76], [-r * 0.12, h + 0.3, -r * 0.08], 0.045, { sides: 8, color: mix(bam, PIGMENT.gofun, 0.12), kind: 'wood', word });
      g.rod([-r * 0.12, h + 0.27, -r * 0.08], [-r * 0.08, h - 0.16, -r * 0.05], 0.016, { sides: 5, color: PIGMENT.azuritePale, kind: 'water', word: o.water ?? word });
    }
    g.rod([-r * 0.7, h + 0.02, r * 0.5], [r * 0.75, h + 0.03, r * 0.28], 0.018, { sides: 5, color: B.wood, kind: 'wood', word }); g.cyl(0.075, 0.085, 0.12, { sides: 9, color: B.wood, kind: 'wood', word }).move(r * 0.72, h - 0.03, r * 0.3);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4, s = 0.1 + 0.1 * hash3(i, 5, 2, seed); g.ico(s, 1, { color: mix(G.stone2, G.moss, hash3(i, 6, 2, seed)), kind: 'stone', word }).noise(s * 0.3, 5, i).scale(1.2, 0.6, 1).smooth(38).move(Math.sin(a) * r * 1.35, s * 0.2, Math.cos(a) * r * 1.25); }
  }, lineOf(o));
  return built(part, { block: [{ x: 0, z: 0, r: r * 1.1 }], at: { water: [0, h - 0.15, 0], front: [0, 0, r + 0.8] } });
}
/** A fire that can be lit. kind 'basket' = iron basket on three legs, 'bowl' = a small clay bowl. Flames take their own channel (火). */
export function fire(g: Geo, o: PropOpts & { kind?: 'basket' | 'bowl'; size?: number; flame?: number; lit?: boolean } = {}): Built {
  const big = o.kind !== 'bowl', s = (o.size ?? 1) * (big ? 1 : 0.42), P = palOf(o), B = P.built, word = o.word ?? 0, iron = { kind: 'metal' as const, color: B.iron, word }, y0 = big ? 0.95 * s : 0.16 * s, em = { kind: 'emissive' as const, word: o.flame ?? word };
  const part = g.group(() => {
    if (big) {
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; g.rod([Math.sin(a) * 0.5 * s, 0, Math.cos(a) * 0.5 * s], [Math.sin(a) * 0.09 * s, y0, Math.cos(a) * 0.09 * s], 0.032 * s, { ...iron, sides: 5 }); }
      for (const [y, r] of [[0, 0.17], [0.17, 0.27], [0.34, 0.33]] as const) g.tube(circle(r * s, 14).map(([x, z]) => [x, y0 + y * s, z] as const), 0.022 * s, { ...iron, sides: 5, closed: true });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.tube([[0.17, 0], [0.27, 0.17], [0.33, 0.36]].map(([r, y]) => [Math.sin(a) * r * s, y0 + y * s, Math.cos(a) * r * s] as const), 0.016 * s, { ...iron, sides: 4 }); }
    } else g.lathe([[0.16, 0], [0.2, 0.02], [0.34, 0.16], [0.42, 0.34], [0.38, 0.35], [0.3, 0.2], [0, 0.17]].map(([a, b]) => [a * s, b * s] as const), { sides: 18, crease: 45, color: P.ground.earth, kind: 'stone', word });
    for (let i = 0; i < 5; i++) { const a = i * 1.27, r = 0.24 * s; g.rod([Math.sin(a) * r, y0 + 0.1 * s, Math.cos(a) * r], [-Math.sin(a) * r * 0.7, y0 + (0.2 + 0.03 * i) * s, -Math.cos(a) * r * 0.7], 0.045 * s, { sides: 6, color: mix(B.wood2, INK.sumi, 0.4), kind: 'wood', word }); }
    if (o.lit !== false) for (const [x, z, h, r, c] of [[0, 0, 0.78, 0.2, PIGMENT.ember], [0.09, 0.05, 0.52, 0.13, PIGMENT.amber], [-0.1, 0.04, 0.46, 0.13, PIGMENT.persimmon], [0.01, 0.11, 0.36, 0.11, PIGMENT.lantern]] as const) g.lathe([[0, 0], [r * 0.8, h * 0.12], [r, h * 0.3], [r * 0.62, h * 0.6], [0, h]].map(([a, b]) => [a * s, b * s] as const), { ...em, sides: 8, crease: 80, color: c }).cuts(5).bend(0.75, x * 30 + 0.6).swayUp(0.55, 1.3).move(x * s, y0 + 0.2 * s, z * s);
  });
  return built(part, { block: big ? [{ x: 0, z: 0, r: 0.42 * s }] : [], lights: o.lit === false ? [] : [{ at: [0, y0 + 0.45 * s, 0], r: 3 * s, color: PIGMENT.ember }], at: { flame: [0, y0 + 0.4 * s, 0], front: [0, 0, 0.5 * s + 0.8] } });
}
/**
 * The giant inkstone: a black slab with a pool of ink at the back and square slots in front, for bringing signs together.
 * faces.slot0, slot1 (slot2) take the pieces, faces.out is where the new sign rises.
 */
export function inkstone(g: Geo, o: PropOpts & { slots?: 2 | 3; width?: number } = {}): Built {
  const n = o.slots ?? 2, W = o.width ?? 0.9 + n * 0.95, D = 2.1, H = 0.42, P = palOf(o), word = o.word ?? 0, c = { kind: 'stone' as const, word }, ink = P.built.slate, s = 0.74, faces: Built['faces'] = {}, zs = 0.42;
  const part = g.group(() => {
    g.box(W + 0.5, 0.2, D + 0.4, { ...c, color: P.ground.stone2, bevel: 0.04 }).move(0, -0.08, 0);
    const pool: V2[] = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU; return [Math.cos(a) * W * 0.4, -D * 0.27 + Math.sin(a) * D * 0.15] as const; }), sl = (i: number) => (i - (n - 1) / 2) * 0.98, holes: V2[][] = [pool];
    for (let i = 0; i < n; i++) { const x = sl(i), q = s / 2; holes.push([[x - q, zs - q], [x + q, zs - q], [x + q, zs + q], [x - q, zs + q]]); }
    g.extrude([[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], H, { ...c, bevel: 0.06, holes, color: ink }).move(0, 0.08, 0);
    g.extrude(pool, 0.02, { kind: 'water', word, color: INK.sumi }).move(0, H - 0.03, 0);
    for (let i = 0; i < n; i++) { const x = sl(i); g.box(s + 0.02, 0.05, s + 0.02, { ...c, color: mix(P.built.gold, ink, 0.55) }).move(x, H - 0.09, zs); faces['slot' + i] = { at: [x, H - 0.03, zs], normal: [0, 1, 0], up: [0, 0, -1], w: s * 0.9, h: s * 0.9 }; }
    // The ink stick rests on the rim.
    g.box(0.2, 0.12, 0.62, { ...c, color: INK.sumi, bevel: 0.02 }).rotY(0.5).move(W * 0.36, H + 0.08, -D * 0.08); g.box(0.14, 0.004, 0.3, { kind: 'metal', word, color: P.built.gold }).rotY(0.5).move(W * 0.36, H + 0.2, -D * 0.08);
  }, lineOf(o));
  faces.out = { at: [0, H + 0.9, -D * 0.27], normal: [0, 0, 1], up: [0, 1, 0], w: 1, h: 1 };
  return built(part, { block: [[[-W / 2 - 0.2, -D / 2 - 0.15], [W / 2 + 0.2, -D / 2 - 0.15], [W / 2 + 0.2, D / 2 + 0.15], [-W / 2 - 0.2, D / 2 + 0.15]]], faces, at: { front: [0, 0, D / 2 + 0.9], pool: [0, H, -D * 0.27] } });
}
/** A post with a rope to the next one: for edges nobody should walk over. */
export function ropeRail(g: Geo, pts: readonly V3[], o: PropOpts & { h?: number } = {}): Built {
  const h = o.h ?? 0.75, B = palOf(o).built, word = o.word ?? 0;
  const part = g.group(() => {
    for (const p of pts) g.cyl(0.07, 0.06, h, { sides: 7, color: B.wood2, kind: 'wood', word, bevel: 0.012 }).move(p[0], p[1] - 0.05, p[2]);
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], m = 8; rope(g, Array.from({ length: m + 1 }, (_, k) => { const t = k / m; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h * 0.82 - 0.2 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t] as const; }), 0.03, o); }
  }, lineOf(o));
  return built(part, { block: pts.map((p) => ({ x: p[0], z: p[2], r: 0.08 })) });
}
