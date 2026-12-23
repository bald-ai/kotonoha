/**
 * I-4, "Somebody Has to Hold the Wall": the rice terraces. A family is stuck in three places at once, and each of them holds somebody else's word.
 * Spec: docs/acts/act1.md §5. Numbers: a1s4.plan.ts · the valley: a1s4.land.ts
 */
import { defineScene } from '../core/scene';
import { MOODS } from '../core/mood';
import { AT, SHOTS } from './a1s4.plan';
import { Child, Father, Mother } from '../chars';
import { buildLand } from './a1s4.land';
import { HER } from './a1s4.plan';
import { Kite, buildThings, persimmon, racks } from './a1s4.props';
import { Vector3 } from 'three';

export default defineScene({
  id: 'a1s4', title: 'Somebody Has to Hold the Wall',
  words: ['力', '田', '男', '女', '子', '好'],
  mood: { ...MOODS.goldenHour, sunYaw: -128, sunPitch: 25, cast: 0.9, wind: 0.35, leaves: 0, fogNear: 10, fogFar: 60, mist: 0.8, mistTop: -1.5, horizon: 0.80, discX: 0.72, discY: 0.90, discR: 0.05 },
  shots: SHOTS,
  spawns: { path: { at: [...AT.spawn], yaw: 120 } },
  next: ['a1s5'],
  async build(ctx) {
    const w = { field: ctx.ch('田'), strength: ctx.ch('力'), man: ctx.ch('男'), woman: ctx.ch('女'), child: ctx.ch('子'), fond: ctx.ch('好') };
    const v = await buildLand(ctx, w, (st) => buildThings(ctx, w, st));
    const mother = ctx.actor(new Mother({ word: w.woman }), [...AT.mother], HER.yaw), father = ctx.actor(new Father({ word: w.man }), [...AT.father], -0.5), child = ctx.actor(new Child({ word: w.child }), [...AT.child], 0.9);
    for (const a of [mother, father, child]) a.nav = null; mother.pos.set(...AT.mother); father.pos.set(...AT.father); child.pos.set(...AT.child);
    mother.settle('dam'); father.settle('stuck'); child.settle('armsOut');
    const kite = new Kite(ctx, w), hand = new Vector3(); ctx.onUpdate((dt) => { child.body.point('chest', [0, 0.18, 0.12], hand); kite.update(dt, hand, 0.4); });
    racks(ctx, w, [{ at: [-5.4, 1.5, -14.3], yaw: 0.12, n: 7 }, { at: [2.2, 2.3, -17.6], yaw: -0.02, n: 8 }, { at: [-14.6, 2.3, -16.6], yaw: 0.75, n: 6 }, { at: [-3.5, 3.15, -21.8], yaw: 0.0, n: 9 }]);
    persimmon(ctx, [15.4, 0, 9.0], { h: 6.4, yaw: 2.6, seed: 2 });
    void v;
  },
});
