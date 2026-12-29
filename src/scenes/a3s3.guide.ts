/**
 * III-3: where the next thing is. Chika is a lamp, and hers is the only warm light in this yard: she goes ahead, stands beside whatever is needed now and
 * points at it, and the thing itself lies in a pool of warm light that breathes. She never says what to do with it.
 */
import { Vector3 } from 'three';
import type { Light } from '../core/fx';
import type { V2, V3 } from '../kit/geo';
import { C, P } from './a3s3.plan';
import type { Parts, Play } from './a3s3.play';

/** A light tells the graphics card when it moves. Nobody sees three centimetres, and somebody who breathes moves all the time: so it hears only what can be seen. */
export class Lamp {
  private x = 0; private y = -50; private z = 0; private k = 0;
  constructor(private readonly l: Light) { l.power = 0.0001; }
  at(x: number, y: number, z: number): this { if (Math.abs(x - this.x) + Math.abs(y - this.y) + Math.abs(z - this.z) > 0.12) { this.x = x; this.y = y; this.z = z; if (this.k > 0) this.l.move(x, y, z); } return this; }
  /** How strong, 0 = out. It flickers by itself. */
  set(k: number): void { if (k === this.k || (k > 0 && this.k > 0 && Math.abs(k - this.k) < 0.02)) return; const was = this.k; this.k = k; this.l.power = Math.max(0.0001, k); if (!was) this.l.move(this.x, this.y, this.z); }
  get on(): boolean { return this.k > 0; }
}

const v = new Vector3(), by = (p: V3, x: number, z: number): V2 => [p[0] + x, p[2] + z];
/** Beside him, where she covers nothing. */
const HIS: V2 = [P.robot[0] - 2.75, P.robot[2] + 3.3];
export class Guide {
  private readonly pool: Lamp; private key = ''; private k = 0; private t = 0;
  /** Seconds in which she has something else to do. */ wait = 0;
  constructor(readonly p: Parts, readonly play: Play) { this.pool = new Lamp(p.ctx.light([0, -50, 0], { r: 3.5, color: '#ffb455', word: C.litPool })); p.ctx.reveal.set(C.litPool, 1); }

  /** What is needed now, where the light lies, and where she stands. null = nobody has to be shown anything. */
  private next(): { key: string; at: Vector3; up: number; stand: V2 | null } | null {
    const { p, play } = this, { m, so, src } = p, n = play.need, h = so.held, two = h?.two ? h.s : null, on = (key: string, at: Vector3, stand: V2 | null, up = 0): ReturnType<Guide['next']> => ({ key, at, up, stand }), spot = (q: V3): Vector3 => v.set(q[0], q[1], q[2]), hole = (s: '手' | '目' | '口' | '心'): ReturnType<Guide['next']> => on(s, m.at[s], HIS);
    switch (n) {
      case 'bark': return two === 'ワン' ? hole('口') : on('dog', p.taro.pos, [p.taro.pos.x - 1.5, p.taro.pos.z - 0.7], 0.4);
      case 'heap': return two === 'ゴロ' ? hole('手') : on('barrel', spot(src.at.barrel.mid), by(P.barrel, -2.5, 1.0));
      case 'handle': return on('handle', p.pr.handleAt, null, 0.3);
      case 'peg': return on('crank', spot(P.crank), [P.crank[0] - 2.1, P.crank[2] + 1.6]);
      case 'light': return two === 'キラ' ? hole('目') : on('ice', spot(src.at.ice.mid), by(P.ice, -1.6, 0.9));
      case 'turn': return two === 'グル' ? hole('手') : on('wheel', v.set(src.at.wheel.mid[0], 1.6, src.at.wheel.mid[2]), by(P.wheel, -1.6, 1.4));
      case 'drawer': return play.up ? (!play.sure ? null : /* (three words to read: whoever is shown which one it is has nothing to read) */ on('drawer', v.set(P.drawers.heart, P.drawers.y, P.drawers.z), null)) : on('lift', v.set(P.lift[0], 0.6, P.lift[2]), [P.lift[0] - 1.9, P.lift[2] + 1.0]);
      case 'hollow': return play.up ? on('down', v.set(P.lift[0], P.liftTop + 0.5, P.lift[2]), null) : on('心', m.at.心, HIS);
      default: return null;
    }
  }
  update(dt: number): void {
    const { play, p } = this, n = play.is('beats') || play.is('hollow') ? null : this.next(); this.t += dt; if (this.wait > 0) this.wait -= dt;
    const want = n && !play.busy ? 1 : n && n.key === this.key ? 0.55 : 0, moved = n !== null && n.key !== this.key;
    if (moved && this.k > 0.02) { this.k = Math.max(0, this.k - dt * 3.2); } else {
      if (moved && !play.busy && this.wait <= 0 && !p.ctx.app.input.holds('cutscene')) { this.key = n.key; if (n.stand) this.lead(n.stand, n.at.clone()); }
      this.k += ((moved ? 0 : want) - this.k) * (1 - Math.exp(-dt * 2.6));
    }
    if (n && !moved) this.pool.at(n.at.x, n.at.y + n.up, n.at.z + 0.55); this.pool.set(this.k < 0.03 ? 0 : this.k * (0.80 + 0.24 * Math.sin(this.t * 2.3)));
  }
  private lead(to: V2, at: Vector3): void { const c = this.p.chika, k = this.key; void c.walkTo(to as never, { speed: 2.7 }).then(async (ok) => { if (!ok || k !== this.key || this.play.busy) return; await c.turnTo([at.x, at.z] as never); if (k !== this.key) return; c.lookAt([at.x, at.y, at.z]); void c.play('point'); await this.p.ctx.wait(2.2); if (k === this.key) c.lookAt(this.play.her); }); }
}
