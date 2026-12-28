/**
 * I-4: 大 on herself. The best wish of the whole act: Mia and Tom both had it ("if it is 'big', I grow. Ha, please"), and it works at any moment, wherever on her the leaf is let go.
 *
 *   She grows in three hiccups until she can look the mother in the eye. The valley hops, everybody looks up, the fox runs. If the plough still stands there she steps over to it, takes it
 *   between two fingers, and it does not care: tall is not strong. Then the air goes out, and somebody small has to hug a boot that has become small as well.
 *
 * It changes nothing and saves nothing but the word itself: whoever closes the page in the middle opens it with a girl of her own size.
 */
import { audio } from '../audio/index.ts';
import type { Courier } from '../chars';
import { ease } from '../core/ease';
import { fx } from '../fx';
import { game } from '../game';
import { len2, type V2, type V3 } from '../kit/geo';
import { AT } from './a1s4.plan';
import { is } from './a1s4.facts';
import type { Play } from './a1s4.play';

/** How big, down there and up on the ledge (there the picture is closer). */
const TALL = { low: 6, high: 2.1 } as const;

export async function giant(p: Play): Promise<void> {
  const { ctx, g, v, cast } = p, her = ctx.player as Courier, at = her.pos, low = at.y < 1.2, G = low ? TALL.low : TALL.high, m = v.v.things.plough.position, pull = low && !is.ploughed && !is.strong, kid = low && !is.family;
  const holds = is.family ? v.father : v.mother, all = [v.mother, v.father, v.child], eyes = (): V3 => [at.x, at.y + 0.85 * her.scale, at.z];
  /** One of her feet comes down. */
  const thud = (k: number): void => { audio.sfx('giantstep', { gain: 0.5 + 0.5 * k, pitch: -2 * k }); ctx.cam.shake(0.45 * k, 0.35); v.hopAll(0.24 * k); fx.dust([at.x, at.y + 0.05, at.z + 0.05 * her.scale], 'ground', { n: 8, size: 0.09 * her.scale }); };
  let left = false; const print = (): void => { left = !left; const s = 0.066 * G * (left ? 1 : -1), c = Math.cos(her.yaw), n = Math.sin(her.yaw); fx.mark('boot', at.x + c * s, at.y + 0.02, at.z - n * s, 0, 0, 0, { lie: 'ground', size: 0.085 * G, stretch: 1.35, turn: -her.yaw + Math.PI, life: 16, color: '#3a332c', alpha: 0.42, from: 0.9 }); };
  const view = low ? p.valley(at.x) : at.z < -14.6 ? 'exit' : at.y > 4 && at.x < 13.4 ? 'mum' : 'wall'; p.begins(); her.stop();
  try {
    await ctx.cutscene(async () => {
      void ctx.cam.play(view, 1.0); void her.turnTo(0.2); void her.play('surprise'); if (kid && g.fox.here) void flees(p);
      // three hiccups
      let s = 1; for (const [i, k] of [0.2, 0.5, 1].entries()) { const a = s, b = 1 + (G - 1) * k; s = b; audio.sfx('boing', { pitch: -2 - 4 * i, gain: 0.5 + 0.15 * i }); await ctx.tween(0.34, (t) => { her.scale = a + (b - a) * ease.back(t); }, ease.linear); thud(0.3 + 0.35 * i); for (const x of all) x.lookAt(eyes()); await ctx.wait(0.14); }
      her.timeScale = 0.62; audio.sfx('drum', { gain: 0.6 }); p.life.scare(0); p.life.scare(1); audio.sfx('wings', { gain: 0.4 }); cast.crow.hop(0.5); void cast.crow.play('startle'); void v.child.play('surprise'); if (!is.family) void v.father.play('surprise');
      const side = at.x > 4 ? -1 : 1; if (g.knows('大')) game.ui.label({ at: [at.x + side * 3.4, at.y + (low ? 5.6 : 2.4), at.z], kanji: '大', meaning: game.lookup('大')?.meaning ?? 'big', seconds: 3.2 }); else g.confirm('大', 'self', { at: [at.x + side * 3.0, at.y + 0.8 * G, at.z] });
      void her.play('delight'); v.kite.dodge(); audio.sfx('flutter', { delay: 0.2 }); await ctx.wait(1.5);
      if (pull) await plough(p, her, thud, print); else if (low) { // face to face with whoever holds the wall. Then once in the air, for joy, and the whole valley with her
        her.lookAt([holds.pos.x, holds.pos.y + 0.9, holds.pos.z]); audio.sfx('say', { who: 'stone', pitch: 2, delay: 0.2 }); void holds.play('nod'); void her.play('nod'); await ctx.wait(1.2); her.lookAt(null);
        audio.sfx('whoosh', { gain: 0.5, pitch: -6 }); her.hop(1.5); await ctx.wait(0.40); thud(1.6); audio.sfx('drum', { gain: 0.9 }); print(); print(); void v.child.play('joy'); audio.sfx('laugh', { gain: 0.35, pitch: 6, delay: 0.3 }); await ctx.wait(1.1);
      } else { v.plug.shake(); void her.play('delight'); audio.sfx('laugh', { gain: 0.3, pitch: 6, delay: 0.3 }); await ctx.wait(1.1); }
      if (kid) void runs(p);
      // like a balloon that somebody has let go
      her.timeScale = 1; her.lookAt(null); audio.sfx('whistle', { gain: 0.35, pitch: -4 }); void ctx.cam.play(low ? p.close([at.x, at.y + 0.85, at.z]) : view, 0.95);
      await ctx.tween(0.75, (k) => { her.scale = G - (G - 1) * k + 0.16 * Math.sin(k * 26) * (1 - k); her.yaw = 0.2 + 0.5 * Math.sin(k * 19) * (1 - k); }, ease.in); her.scale = 1; audio.sfx('pop', { pitch: 4 }); fx.smoke([at.x, at.y + 0.5, at.z], { size: 0.5, n: 4 }); her.hop(0.35); await ctx.wait(0.45); void her.play('stumble'); await ctx.wait(0.7);
    }, { skip: true });
  } finally { her.scale = 1; her.timeScale = 1; her.lookAt(null); for (const x of all) x.lookAt(null); p.ends(); if (kid && g.fox.here) g.fox.follow(); }
  // … and the small one, who hugs everything, has only now caught up with the boot
  if (kid) { p.ringFrom = ctx.time + 4.5; void cast.meetChild(true); await ctx.wait(2.6); } void p.home(1.6);
}

/** She has tried it with her small hands. Now with two fingers. */
async function plough(p: Play, her: Courier, thud: (k: number) => void, print: () => void): Promise<void> {
  const { ctx, v, cast } = p, m = v.v.things.plough.position, to: V2 = [AT.plough[0] + 2.4, AT.plough[2] + 0.35]; her.relax();
  if (len2(her.pos.x - to[0], her.pos.z - to[1]) > 1.2) { const steps = ctx.every(0.36, () => { thud(0.7); print(); }); try { await her.walkTo([to[0], to[1]], { speed: 7.5 }); } finally { steps(); } }
  await her.turnTo(-0.75); her.lookAt([m.x, 0, m.z]); void her.play('reach'); await ctx.wait(0.75); audio.sfx('creak', { gain: 0.7, pitch: -5 }); const x0 = m.x;
  await ctx.tween(1.2, (k) => { m.x = x0 + 0.10 * Math.sin(k * Math.PI) + 0.016 * Math.sin(k * 60); }, ease.linear); m.x = x0;
  audio.sfx('boing', { gain: 0.6, pitch: -9 }); void her.play('stumble'); await ctx.wait(0.7); thud(1.5); audio.sfx('drum', { gain: 0.9 }); her.lookAt(null); void cast.laugh([her.pos.x, 5, her.pos.z]); await ctx.wait(0.35); void her.play('think'); await ctx.wait(1.0);
}

/** Paper, and boots of that size: it runs as far as the scarecrow and looks round its leg. */
async function flees(p: Play): Promise<void> {
  const f = p.g.fox, a = f.at, q: V3 = [a.x + (a.x > p.ctx.player.pos.x ? 3.2 : -3.2), a.y, a.z + 0.8]; audio.sfx('foxhop'); void f.do('leap'); await p.ctx.wait(0.45); if (!p.ctx.gone) await f.sit(q, { pose: 'flat', look: p.ctx.player, speed: 6 });
}

/** The small one comes running while she is still big. */
async function runs(p: Play): Promise<void> {
  const c = p.v.child, h = p.ctx.player.pos, d = len2(c.pos.x - h.x, c.pos.z - h.z); if (d < 1.6) return; p.v.hugging = 0; c.settle('stand'); c.lookAt(null);
  await c.walkTo([h.x + (c.pos.x < h.x ? -1.5 : 1.5), 0, h.z + 0.4], { free: true, speed: Math.min(7, Math.max(3.4, d / 1.6)) });
}
