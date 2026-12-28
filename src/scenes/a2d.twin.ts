/**
 * He has been found as a stone, so now he is somebody whom nobody will ever look for: her. Two girls with a scarf, and a tail looks out under one of the coats.
 * Whatever she does, the other one does it a moment later; wherever she goes, it walks beside her. One click on the right one (that is: on the wrong one).
 * Her hands are free all the time. Nothing of it is saved: whoever closes the game here finds him among the stems.
 */
import { audio } from '../audio/index.ts';
import { AT, HIS_STEM, STEMS } from './a2d.plan';
import type { Play } from './a2d.play';

const APART = AT.twinB[0] - AT.twinA[0];

export class Twins {
  /** There are two of her. */ on = false; private t = 0; private n = 0; private far = false; private gx = 0; private gz = 0;
  constructor(readonly p: Play) {}

  /** He runs to the front and turns into her. */
  async begin(): Promise<void> {
    const { p } = this, { ctx, her, him, twin, g } = p, A = AT.twinA, B = AT.twinB; void ctx.cam.play('twins', 1.3);
    void her.walkTo([A[0], A[1], A[2]], { free: true, speed: 3.4 }).then(() => her.turnTo(0.12)); await him.walkTo([B[0], B[1], B[2]], { free: true, speed: 4.0 }); void him.turnTo(0); void him.play('pon'); await ctx.wait(0.62);
    p.pon([B[0], 0.7, B[2]], 0.95, 5); him.visible = false; twin.place(B, -0.12); twin.visible = true; twin.settle('stand'); this.on = true; this.t = 2.2; this.n = 0; this.far = false;
    void Promise.race([g.fox.sit([(A[0] + B[0]) / 2, 0, A[2] + 0.62], { pose: 'stand', look: [A[0], 0.8, A[2]], speed: 3.4 }), ctx.wait(1.8)]).then(() => this.sniffs()); void ctx.wait(0.45).then(() => { if (this.on) { void her.play('surprise'); void ctx.wait(0.26).then(() => { if (this.on) void twin.play('surprise'); }); } });
  }
  /** Only the fox knows whom to ask. */
  private async sniffs(): Promise<void> {
    const { p } = this, { ctx, twin, g } = p, f = g.fox; for (let k = 0; this.on && !ctx.gone; k++) { await ctx.wait(k ? 3.2 : 0.4); if (!this.on || p.her.walking) continue; f.look([twin.pos.x, 0.5, twin.pos.z]); audio.sfx('sniff', { pan: 0.15, pitch: 2 }); void f.do('sniff'); p.wag = 1; }
  }
  /** One of the two has been clicked. */
  async click(right: boolean): Promise<void> {
    const { p } = this, { ctx, her, twin } = p; if (!this.on) return;
    if (!right) { void her.play('bow'); audio.sfx('no'); await ctx.wait(0.24); if (this.on) void twin.play('bow'); p.wag = 1; await ctx.wait(0.4); return; } // it is you, and it is you as well
    this.on = false; audio.yes(); void this.over();
  }
  /** Off he goes, and the next moment there is one bamboo more than before. */
  private async over(): Promise<void> {
    const { p } = this, { ctx, g, her, him, twin, wood } = p, x = twin.pos.x, z = twin.pos.z, sx = STEMS[HIS_STEM][0]; p.pon([x, 0.7, z], 0.95, 7); twin.stop(); twin.visible = false; him.visible = true; him.place([x, 0, z], 0); void him.play('caught'); void her.play('delight'); audio.sfx('laugh', { pitch: 6 }); g.fox.follow(); await ctx.wait(0.8);
    void ctx.cam.play('stems', 1.6); if (z > -4.8) await him.walkTo([6.35, 0, -3.9], { free: true, speed: 4.6 }); await him.walkTo([sx, 0, -7.4], { free: true, speed: 4.6 }); void him.turnTo(0); void him.play('pon'); await ctx.wait(0.62);
    p.pon([sx, 0.8, -7.6], 1.0, 3); him.visible = false; audio.hold(true); await ctx.tween(0.3, (k) => { wood.here(HIS_STEM, k); }); g.mark('stalk'); p.rows[`stem${HIS_STEM}`].show = 1; p.faces(); g.progress(); await ctx.wait(0.7); audio.hold(false);
  }
  update(dt: number): void {
    if (!this.on) return; const { p } = this, { her, twin, ctx } = p, x = her.pos.x + APART, z = her.pos.z, d = Math.hypot(twin.pos.x - x, twin.pos.z - z);
    if (d > 0.32) { if (!twin.walking || Math.hypot(x - this.gx, z - this.gz) > 0.4) { this.gx = x; this.gz = z; void twin.walkTo([x, 0, z], { free: true, speed: 3.2 }); } } else if (!her.walking && !twin.walking) { this.t -= dt; if (this.t < 0) { this.t = 3.4; const a = (['bow', 'look', 'surprise'] as const)[this.n++ % 3]; void her.play(a); ctx.after(0.24, () => { if (this.on) void twin.play(a); }); } if (Math.abs(twin.yaw - her.yaw) > 0.4) void twin.turnTo(her.yaw); }
    const far = Math.hypot(her.pos.x - AT.twinA[0], her.pos.z - AT.twinA[2]) > 1.6; if (far !== this.far && !ctx.app.input.locked) { this.far = far; void ctx.cam.play(far ? 'hunt' : 'twins', 1.5); }
  }
}
