/**
 * III-4: Karel, if she has woken him in III-3 (store 'a3s3.out'). He has carried the fir here on his shoulder. On the square there is no room for him, so he
 * stands behind the stalls and looks over the roofs. In the dark his heart is the only red light, and he says her name last, with the door of his stove.
 */
import { audio } from '../audio/index.ts';
import { store } from '../core/store';
import { Karel } from '../chars/karel';
import type { Voice } from '../game';
import type { V3 } from '../kit/geo';
import { C } from './a3s4.plan';
import { G } from './a3s4.lamps';
import type { Market } from './a3s4.market';
import { toWorld } from './a3s4.town';

export const KAREL: { at: V3; yaw: number; size: number } = { at: [-6.3, 0.2, -12.6], yaw: 0.42, size: 1.14 };
const on = (p: V3): V3 => toWorld(KAREL.at, KAREL.yaw, [p[0] * KAREL.size, p[1] * KAREL.size, p[2] * KAREL.size]);

export class Giant {
  readonly k: Karel; private readonly voice: Voice; private next = 1.2;
  /** null when he is still asleep in his yard, or she has not been there. */
  static here(m: Market): Giant | null { return store.is('a3s3.out') ? new Giant(m) : null; }
  private constructor(readonly m: Market) {
    const { ctx, g, L } = m, k = (this.k = ctx.actor(new Karel({ word: C.giant, scale: KAREL.size }), KAREL.at, KAREL.yaw)); k.nav = null; k.heart = 1; k.pole = false; k.settle('stand'); ctx.reveal.set(C.giant, 1); // she has given him his colours, and he keeps them
    this.voice = g.speaker({ id: 'karel', name: 'Karel', folk: 'lantern', at: { pos: k.pos, lift: 8.6 * KAREL.size }, pitch: -17 });
    L.glow(on([0, 6.92, 1.25]), 1.35, '#ffcf7a', G.sky); L.glow(on([0, 4.66, 1.45]), 0.85, '#ff4a30', G.sky);
  }
  /** The heart has all the time in the world. He looks at whoever carries things around down there. */
  update(dt: number): void { this.next -= dt; if (this.next < 0) { this.next = 1.6; this.k.beat(); } }
  look(at: V3 | null): void { this.k.lookAt(at ?? this.m.her); }
  /** He says it slowly, and the door claps with every sound. */
  say(text: string): void { void this.k.play('spell'); audio.sfx('heart', { gain: 0.4, pitch: -4 }); void this.voice.say({ text, words: [] }, { now: true, hold: 1.8 }); }
  cheer(): void { void this.k.play('happy'); }
  /** Where the letters of his own name hang. */
  get chest(): V3 { return on([0, 4.6, 1.3]); }
}
