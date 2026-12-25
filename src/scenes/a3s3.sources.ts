/**
 * III-3: where the sounds come from. A tin dog, a barrel in a trough, a wind wheel, a lamp in the ice. Each of them does one thing when it is touched, and
 * its sound jumps out of it as a word made of wood.
 */
import type { Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { INK, PIGMENT as Q } from '../core/look-palette';
import type { SceneCtx } from '../core/scene';
import { fx } from '../fx';
import type { Lights } from '../game/lamps';
import { circle, Geo, lerp, mix, rng, TAU, type V2, type V3 } from '../kit/geo';
import { C, P } from './a3s3.plan';
import { snowCap } from './a3s4.town';
import { BRASS, IR, TIMBER, TIMBER2 } from './a3s3.shed';
import { drift, GL, land } from './a3s3.yard';

const TROUGH = { r: 0.52, half: 1.5 };
export class Sources {
  barrel!: Mesh; rotor!: Mesh; private swing = 0; private swingT = 9; private spin = 0; private angle = 0.4; private glint = 9;
  constructor(readonly ctx: SceneCtx) {}
  /** Where each sound jumps out, and where she stands to touch the thing. */
  readonly at: Record<'barrel' | 'wheel' | 'ice', { mouth: V3; mid: V3; stand: V2 }> = {
    barrel: { mouth: [P.barrel[0] + 0.3, 1.5, P.barrel[2] + 0.5], mid: [P.barrel[0], 0.85, P.barrel[2]], stand: [P.barrel[0] + 2.15, P.barrel[2] + 1.05] },
    wheel: { mouth: [P.wheel[0], 3.5, P.wheel[2] + 0.5], mid: [P.wheel[0], 3.2, P.wheel[2] + 0.2], stand: [P.wheel[0] + 0.1, P.wheel[2] + 1.35] },
    ice: { mouth: [P.ice[0], 2.0, P.ice[2] + 0.4], mid: [P.ice[0], 1.55, P.ice[2]], stand: [P.ice[0] + 1.45, P.ice[2] + 1.0] },
  };
  build(L: Lights): void {
    const { ctx } = this, g = ctx.geo(14), r = rng(4), [bx, , bz] = P.barrel, [wx, , wz] = P.wheel, [ix, , iz] = P.ice;
    // a trough of two bent beams on legs: whatever lies in it rolls to and fro
    const y = (x: number): number => 0.30 + 0.30 * (x / TROUGH.half) ** 2; g.paint({ word: C.barrel, kind: 'wood' });
    g.group(() => { for (const z of [-0.36, 0.36]) { g.tube(Array.from({ length: 11 }, (_, i) => { const x = lerp(-TROUGH.half - 0.25, TROUGH.half + 0.25, i / 10); return [x, y(x), z] as V3; }), 0.075, { sides: 6, color: TIMBER }); for (const x of [-1.35, -0.45, 0.45, 1.35]) g.box(0.12, y(x) + 0.05, 0.12, { color: TIMBER2, bevel: 0.015 }).move(x, -0.05, z); } for (const x of [-1.35, 1.35]) g.box(0.10, 0.10, 0.86, { color: TIMBER2 }).move(x, 0.16, 0); }).move(bx, land(bx, bz), bz);
    drift(g, bx - 0.5, land(bx, bz), bz - 0.7, 3.4, 1.0, 0.32);
    // a wind wheel on a pole, its tail a tin fish
    g.paint({ word: C.wheel, kind: 'wood' }); g.group(() => { g.cyl(0.10, 0.07, 3.25, { sides: 8, color: TIMBER }); g.beam([0.45, 0, 0.1], [0.03, 1.1, 0.02], 0.07, 0.07, { color: TIMBER2 }); g.beam([-0.45, 0, 0.1], [-0.03, 1.1, 0.02], 0.07, 0.07, { color: TIMBER2 }); g.rod([0, 3.2, 0.30], [0, 3.24, -0.9], 0.035, { ...IR }); g.plate([[0, 0], [0.25, 0.16], [0.6, 0.15], [0.78, 0.02], [0.98, 0.18], [0.93, 0], [0.98, -0.18], [0.78, -0.04], [0.6, -0.16], [0.25, -0.15]].map((p) => [p[0] - 0.1, p[1]] as V2), 0.03, { color: '#4f8f92', kind: 'metal' }).rotY(Math.PI / 2 + 0.35).move(0, 3.25, -0.72); }).move(wx, land(wx, wz), wz); snowCap(g, 0.3, 0.12).move(wx, land(wx, wz), wz).paint({ word: C.ground });
    // a street lamp that has frozen in the middle of dripping: the glass still shows, and from the rim of its hat hang icicles as long as an arm
    const HY = 1.18; g.paint({ word: C.ice }); g.group(() => { g.lathe([[0.27, 0], [0.28, 0.10], [0.15, 0.20], [0.17, 0.30], [0.10, 0.44], [0.065, 0.6], [0.06, 0.92], [0.10, 0.97], [0.06, 1.03], [0.05, HY]], { sides: 9, crease: 35 }); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; g.rod([Math.cos(a) * 0.23, HY, Math.sin(a) * 0.23], [Math.cos(a) * 0.36, HY + 0.70, Math.sin(a) * 0.36], 0.024, { line: 'thin' }); } g.cyl(0.36, 0.34, 0.06, { sides: 4, flat: true }).rotY(Math.PI / 4).move(0, HY - 0.05, 0); g.cyl(0.60, 0.16, 0.24, { sides: 4, flat: true }).rotY(Math.PI / 4).move(0, HY + 0.70, 0); g.sphere(0.07, { seg: 7 }).move(0, HY + 1.0, 0); }, { ...IR, line: 'bold' }).move(ix, land(ix, iz), iz);
    g.group(() => { g.cyl(0.29, 0.42, 0.66, { sides: 4, flat: true }).rotY(Math.PI / 4).move(0, HY + 0.02, 0); }, { color: '#dff0f4', kind: 'glass', line: 'thin' }).move(ix, land(ix, iz), iz);
    g.group(() => { for (let i = 0; i < 18; i++) { const u = (i + 0.5) / 18, side = Math.floor(u * 4), f = (u * 4 - side) * 2 - 1, c = 0.42, [x, z] = side === 0 ? [f * c, c] : side === 1 ? [c, -f * c] : side === 2 ? [-f * c, -c] : [-c, f * c], h = side === 0 && Math.abs(f) < 0.5 ? r.range(0.14, 0.26) : r.range(0.42, 1.15); g.cone(0.035 + h * 0.055, h, { sides: 5 }).rotX(Math.PI).move(x, HY + 0.73, z); } for (const [x, z, h] of [[0.12, 0.10, 0.34], [-0.10, 0.12, 0.24], [0.0, -0.13, 0.4], [-0.16, -0.05, 0.28]] as const) g.cone(0.05, h, { sides: 5 }).rotX(Math.PI).move(x, HY - 0.02, z); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; g.cone(0.085, r.range(0.12, 0.34), { sides: 5 }).move(Math.cos(a) * 0.40, 0, Math.sin(a) * 0.40); } g.cyl(0.46, 0.30, 0.12, { sides: 11 }).jitter(0.03).move(0, -0.02, 0); }, { color: '#cfeaf4', kind: 'glass', line: 'normal' }).move(ix, land(ix, iz), iz);
    snowCap(g, 0.50, 0.30).move(ix, land(ix, iz) + HY + 0.80, iz).paint({ word: C.ground }); L.glow([ix, HY + 0.34, iz + 0.2], 2.0, '#ffe6a8', GL.ice); L.glow([ix, HY + 0.34, iz + 0.2], 0.7, '#fff4cf', GL.ice);
    ctx.add(g);
    const b = ctx.geo(15); b.paint({ word: C.barrel, kind: 'wood' }); b.group(() => { const R = TROUGH.r; b.lathe([[0, -0.62], [R * 0.80, -0.62], [R * 0.84, -0.58], [R, -0.1], [R, 0.1], [R * 0.84, 0.58], [R * 0.80, 0.62], [0, 0.62]], { sides: 14, color: '#a8713f', crease: 30, line: 'use' }); for (const h of [-0.42, 0.42]) b.lathe([[R * 0.90, h - 0.05], [R * 0.93, h - 0.045], [R * 0.93, h + 0.045], [R * 0.90, h + 0.05]], { sides: 14, ...IR }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; b.rod([Math.cos(a) * R * 0.86, -0.56, Math.sin(a) * R * 0.86], [Math.cos(a) * R * 1.004, 0, Math.sin(a) * R * 1.004], 0.008, { color: '#5a3a26', line: 'thin' }); b.rod([Math.cos(a) * R * 1.004, 0, Math.sin(a) * R * 1.004], [Math.cos(a) * R * 0.86, 0.56, Math.sin(a) * R * 0.86], 0.008, { color: '#5a3a26', line: 'thin' }); } b.cyl(0.07, 0.07, 0.05, { sides: 8, color: INK.sumi, kind: 'ink' }).rotZ(Math.PI / 2).move(-R + 0.03, 0.0, 0); }).rotX(Math.PI / 2); this.barrel = ctx.prop(b, { shadow: 'live' }); this.roll(0);
    const f = ctx.geo(16); f.paint({ word: C.wheel, kind: 'metal' }); f.group(() => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = i % 2 ? '#e9e2cf' : '#2f9a94'; f.plate([[0.10, -0.02], [0.30, -0.12], [0.80, -0.20], [0.92, 0.0], [0.80, 0.12], [0.30, 0.06]], 0.025, { color: c }).rotX(0.35).rotZ(a); } f.cyl(0.13, 0.10, 0.12, { sides: 10, ...BRASS }).rotX(Math.PI / 2).move(0, 0, -0.02); f.tube(circle(0.62, 24).map((p) => [p[0], p[1], 0] as V3), 0.014, { closed: true, sides: 4, color: mix(Q.stoneDeep, INK.sumi, 0.3) }); }, { line: 'use' }); this.rotor = ctx.prop(f, { shadow: false }); this.rotor.position.set(wx, land(wx, wz) + 3.2, wz + 0.36);
  }
  private roll(x: number): void { const [bx, , bz] = P.barrel; this.barrel.position.set(bx + x, land(bx, bz) + 0.30 + 0.30 * (x / TROUGH.half) ** 2 + TROUGH.r + 0.05, bz); this.barrel.rotation.set(0, 0, -x / TROUGH.r); }
  /** One of them does its one thing. */
  touch(id: 'barrel' | 'wheel' | 'ice'): void {
    if (id === 'barrel') { this.swing = 1.25; this.swingT = 0; audio.sfx('roll', { gain: 0.6, pitch: 3 }); } else if (id === 'wheel') { this.spin = 11; audio.sfx('whirr', { gain: 0.5 }); audio.sfx('creak', { gain: 0.25, pitch: 5 }); } else { this.glint = 0; audio.sfx('sparkle', { gain: 0.6 }); audio.sfx('glass', { gain: 0.3, pitch: 7 }); fx.sparkle([P.ice[0], 1.6, P.ice[2] + 0.5], { size: 1.1, quiet: true }); }
  }
  /** It has been found: a small light stays on in the ice. */ stay = false; private low = 0;
  update(dt: number, L: Lights): void {
    if (this.swingT < 6) { this.swingT += dt; const t = this.swingT; this.roll(this.swing * Math.sin(t * 2.7) * Math.exp(-t * 0.75)); if (this.swingT >= 6) this.roll(0); }
    if (this.spin > 0.01 || this.spin < -0.01) { this.angle += this.spin * dt; this.spin *= Math.exp(-dt * 0.85); this.rotor.rotation.z = -this.angle; }
    if (this.glint < 3) { this.glint += dt; L.set(GL.ice, Math.max(this.low, Math.sin(Math.min(1, this.glint / 0.35) * Math.PI * 0.5) * Math.exp(-Math.max(0, this.glint - 0.35) * 1.6)) * (0.75 + 0.25 * Math.sin(this.glint * 31))); if (this.glint >= 3) L.set(GL.ice, this.low); }
    else if (this.stay && this.low < 0.55) { this.low = Math.min(0.55, this.low + dt * 0.5); L.set(GL.ice, this.low); }
  }
}
