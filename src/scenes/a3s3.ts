/** III-3 It Used to Know Everybody: the robot. docs/acts/act3.md §5, docs/STORY.md. Layout: a3s3.plan.ts. */
import { Vector3, type Mesh } from 'three';
import { audio } from '../audio/index.ts';
import { Karel } from '../chars/karel';
import { LanternOne, LOOKS } from '../chars/lantern';
import { MOODS } from '../core/mood';
import { defineScene, type SceneCtx } from '../core/scene';
import { stage } from '../game';
import { Lights } from '../game/lamps';
import type { V3 } from '../kit/geo';
import { flame } from './a3s3.flame';
import { Frost, G as FG, heap, silence, snowOnMachine } from './a3s3.frost';
import { Machine } from './a3s3.machine';
import { Mend } from './a3s3.mend';
import { near } from '../kit/nature';
import { C, P, shots, spawns, WORDS, YARD } from './a3s3.plan';
import { Play, type Parts } from './a3s3.play';
import { Props } from './a3s3.props';
import { Letters } from './a3s3.shapes';
import { Shed } from './a3s3.shed';
import { Sounds } from './a3s3.sounds';
import { Sources } from './a3s3.sources';
import { land, yard } from './a3s3.yard';

/** The last of the evening still lies violet behind the mountains: whatever is grey stands dark and clear before it. */
export const NIGHT = { ...MOODS.snowNight, dusk: 0.8, skyLow: '#7a6a9c', skyHigh: '#0f1a48', fog: '#7a78ac', light: '#a4b2e0', shade: '#2b3a70', fogNear: 12, fogFar: 62, mist: 0.8, mistTop: 0.4, wind: 0, snowfall: 0.16, sunYaw: -112, sunPitch: 26, disc: 1, discX: 1.045, discY: 0.655, discR: 0.150, horizon: 0.375 };
interface Here { bough: Mesh; p: Parts; play: Play; mend: Mend }
const here = new WeakMap<SceneCtx, Here>();

export default defineScene({
  id: 'a3s3', title: 'It Used to Know Everybody', words: WORDS, base: 'manual', mood: NIGHT, shots, spawns, next: ['a3s4'],
  async build(ctx) {
    const g = stage(ctx, { card: 'later', fox: 'with', sheets: 14, signs: 40, warm: '手目口心足耳火見光兄名' });
    await ctx.breathe();
    const L = new Lights(ctx), shed = new Shed(ctx), src = new Sources(ctx), pr = new Props(ctx, shed); await ctx.breathe(); const yd = await yard(ctx, L, shed); const bough = near(ctx, shots.first, { kind: 'fir', corner: 'tl', snow: true, reach: 0.24, shift: [0, 0], word: C.ground, seed: 4 }); src.build(L); ctx.own({ dispose: () => { audio.deaf = false; } }); await ctx.breathe(); L.build(); await ctx.breathe();
    const letters = await new Letters(ctx).build(); await ctx.breathe();
    const k = ctx.actor(new Karel({ word: C.robot, scale: P.robotS }), P.robot, P.robotYaw), chika = ctx.actor(new LanternOne({ ...LOOKS.chika, word: C.chika }, 'chika'), [-8.9, 0, 4.9], 1.6), taro = ctx.actor(new LanternOne({ ...LOOKS.taro, word: C.taro }, 'taro'), P.taro, 0.6); k.nav = null; await ctx.breathe();
    k.update(0.016); const m = new Machine(ctx, k, shed), so = new Sounds(ctx, letters, m); m.update(); await ctx.breathe();
    const F = new Frost(ctx), v = new Vector3(); silence(F); await ctx.breathe(); heap(F, land); await ctx.breathe(); snowOnMachine(F, (j, at) => { m.point(j as 'chest', at, v); return [v.x, v.y, v.z] as V3; }); F.build(); await ctx.breathe(); pr.build(); await ctx.breathe();
    F.how(FG.si, 1.5, 0.9, 3.2, 3.4); F.how(FG.bar, 1.3, 0.9, 3.2, 3.4); F.how(FG.n, 1.2, 0.9, 3.4, 3.2); for (const i of [FG.snowSi, FG.snowBar, FG.snowN]) F.how(i, 0.6, 0.6, 5.5, 2.2); F.how(FG.badge, 0.25, 0.5, 6, 1.2);
    const p: Parts = { ctx, g, L, F, shed, m, so, src, k, chika, taro, pr }, play = new Play(p), mend = new Mend(p, play, yd); ctx.nav.area(YARD, land); play.build(); await ctx.breathe(); mend.build(); play.onBeat = () => mend.beats(); flame(ctx, k, () => g.is('see'));
    here.set(ctx, { bough, p, play, mend }); Object.defineProperty(ctx, 'yard', { value: { ...p, play, mend, audio }, configurable: true }); // for tests and pictures
  },
  early: true,
  async start(ctx) {
    const { p, play, mend } = here.get(ctx)!, { g, chika, k } = p; ctx.reveal.set(C.ground, 1); ctx.reveal.set(C.town, 1); play.restore(); mend.restore(); void k;
    if (!play.is('beats')) ctx.cam.cut(play.is('hollow') ? 'hush' : play.is('card') ? 'walk' : 'first'); const quiet = (): void => audio.hush(play.is('beats') ? 1 : 0, 0.6); if (ctx.behind) void ctx.opened.then(quiet); else quiet(); // (the title has its music, also over the yard where nothing makes a sound)
    if (play.is('card')) chika.place([P.robot[0] - 3.4, 0, P.robot[2] + 2.9], 0.4);
    await ctx.opened;
    if (!play.is('card')) await arrive(ctx, p, play); else if (!play.is('beats')) chika.settle('stand');
    void g;
  },
  update(dt, ctx) { const h = here.get(ctx); if (!h) return; const { p } = h; p.src.update(dt, p.L); p.F.update(dt); p.m.update(); h.play.update(dt); h.mend.update(dt); p.so.update(dt); moon(ctx); h.bough.visible = ctx.cam.cam.aspect > 1; /* upright it would float in the middle of the sky */ },
});

/** The moon stands still in the sky: when the camera looks further down, it climbs in the picture. So it is never behind the wall. */
const eye = new Vector3();
function moon(ctx: SceneCtx): void { const y = NIGHT.discY + (-Math.asin(ctx.cam.cam.getWorldDirection(eye).y) * 180 / Math.PI - shots.first.pitch!) * 0.021; const x = ctx.cam.cam.aspect < 1 ? 0.475 : NIGHT.discX; if (Math.abs(ctx.mood.real('discY') - y) + Math.abs(ctx.mood.real('discX') - x) > 0.002) ctx.mood.pin({ discX: x, discY: y }); }

/** R0: no wind, no step, no sound. Chika goes on tiptoe, says what it is, very quietly, and waits. */
async function arrive(ctx: SceneCtx, p: Parts, play: Play): Promise<void> {
  const { g, chika, taro } = p; play.mark('card'); void g.card().then(() => g.tell('s33.arrive', { high: true })); chika.speed = 1.4; void chika.walkTo([P.robot[0] - 3.4, 0, P.robot[2] + 2.9]) /* behind the barks, not on them */.then(async () => { await chika.turnTo([P.robot[0], P.robot[2]] as never); void chika.play('peer' as never); chika.settle('stand'); void play.chika.say({ text: 'ロボット…' }, { hold: 1.4 }); void chika.play('point', { speed: 0.7 }); await ctx.wait(1.8); chika.lookAt(play.her); }); await ctx.wait(3.4);
  if (!play.busy && ctx.cam.shot === shots.first) void ctx.cam.play('walk', 3.4); void taro;
}
