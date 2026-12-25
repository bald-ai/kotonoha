/**
 * Knock on anything: whatever she points at and clicks answers with what it is made of. Trees let go of some leaves, stone says tok, snow slides, water rings,
 * lamps flicker, a cloud puffs. It explains nothing and stops nobody: she walks on to where the click means, as always.
 *
 * One line of sight per click (src/core/sight.ts, strike), small effects that exist already, no new drawing call. Things that can be used have their own answers.
 */
import { audio, type Sfx } from '../audio/index.ts';
import type { App } from '../core/app';
import { onFloor, strike } from '../core/sight';
import { KIND, type V3 } from '../kit/geo';
import type { Magic } from './magic';

const NAME = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [v, k])) as Record<number, keyof typeof KIND>;
const PAPER = '#fbf7ee';

export function installKnock(app: App, fx: Magic): void {
  let n = 0, last = -9;
  app.onKnock = (o, d, mute) => {
    const c = app.ctx; if (!c || c.only) return null;
    const h = strike(c, o, d); if (!h) return null;
    const px = c.cam.pixelsPerMetre(h.x, h.y, h.z), far = px < 26, s = Math.min(1.2, Math.max(0.22, 26 / px)), kind = NAME[h.kind] ?? 'matte', named = c.reveal.strength(0) > 0.3, winter = c.mood.num('snow') > 0.4;
    const p: V3 = [h.x - d.x * 0.12, h.y - d.y * 0.12, h.z - d.z * 0.12];
    const say = (name: Sfx, gain: number, pitch = 0): void => { if (mute || app.time - last < 0.09) return; last = app.time; audio.sfx(name, { gain: gain * (far ? 0.45 : 1), pitch: pitch + ((n * 5) % 7) - 3, pan: fx.pan(p) * 0.7 }); }; n++;
    if (kind !== 'ground' && kind !== 'water' && kind !== 'snow' && !far) app.touch.pop({ x: h.x, y: h.y, z: h.z }, 0.75, c.cam);
    switch (kind) {
      case 'foliage': say('leaves', 0.4); if (winter) fx.dust(p, 'snow', { size: s * 1.1, n: 5, floor: p[1] - 2 }); if (named) fx.leaves(p, { n: 5, size: s * 0.8, quiet: true, floor: p[1] - 3.2, green: c.mood.num('leafMix') < 0.35 && !c.id.startsWith('a1') }); else fx.scraps(p, { n: 4, size: s * 0.7, quiet: true, floor: p[1] - 3.2 }); break;
      case 'water': case 'waterfall': say('plip', 0.5); fx.ring([h.x, h.y + 0.01, h.z], { size: s * 1.5, quiet: true }); fx.water([h.x, h.y + 0.02, h.z], { size: s * 0.6, n: 5, quiet: true, floor: h.y }); break;
      case 'snow': say('snowfall', 0.35, 3); fx.dust(p, 'snow', { size: s * 1.2, n: 5, floor: h.y - 0.5 }); break;
      case 'roof': case 'straw': if (winter) { say('snowfall', 0.45); fx.dust(p, 'snow', { size: s * 1.6, n: 7, floor: h.y - 2.5 }); } else { say(kind === 'roof' ? 'tok' : 'sweep', 0.25, -4); fx.dust(p, 'ground', { size: s, n: 3 }); } break;
      case 'stone': case 'rock': say('tok', 0.32, far ? -9 : -3); fx.dust(p, 'ground', { size: s * 0.9, n: 3, floor: h.y - 1 }); break;
      case 'wood': say('knock', 0.28, far ? -6 : 0); if (winter) fx.dust(p, 'snow', { size: s, n: 4, floor: h.y - 1.5 }); break;
      case 'metal': say('chime', 0.22); fx.sparkle(p, { size: s * 0.6, n: 3, quiet: true }); break;
      case 'gold': say('rin', 0.2); fx.gold(p, { size: s * 0.6, n: 5, quiet: true }); break;
      case 'glass': say('glass', 0.2, 4); fx.sparkle(p, { size: s * 0.5, n: 3, quiet: true }); break;
      case 'emissive': say('light', 0.3, 5); fx.sparkle(p, { size: s * 0.8, n: 5, quiet: true }); break;
      case 'cloth': case 'pattern': say('flutter', 0.35); break;
      case 'paper': case 'letter': say('page', 0.3); if (!far) fx.scraps(p, { n: 2, size: s * 0.5, color: PAPER, quiet: true }); break;
      case 'cloud': say('pof', 0.2, 5); fx.puff(p, { size: s * 2.4, n: 6, quiet: true }); break;
      default: if (kind !== 'ground' && kind !== 'sky') { say('tok', 0.2, 2); }
    }
    return far || kind === 'ground' || kind === 'snow' || kind === 'water' || kind === 'waterfall' || kind === 'sky' || kind === 'cloud' || onFloor(c, h) ? null : [h.x, h.y, h.z];
  };
}
