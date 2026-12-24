/**
 * Words along the way. She has given a word back in one place; here it stands again in a later one, on something that makes sense there: a water butt,
 * a signpost, a lantern, a parcel. Nobody asks her for it and no puzzle needs it. She just finds that she can read it. Whoever clicks one she knows sees
 * the word do what it says (game.gag); the notebook counts the meeting, and the leaf on the tree grows (src/ui/book.ts).
 *
 * One table for the whole climb, so that the places themselves stay as they are. A row: name of the situation, the text, the thing it stands on, where.
 * Rules: only signs she knows when she gets there (tools/dry.mjs --ledger tells); never where a puzzle is looked at; never more than three in a place;
 * never 力 口 or 二 among katakana, where they look like カ ロ ニ;
 * out of the way of feet and of the camera's focus (two metres off the path). The owner of a place may move or delete his rows without asking.
 */
import type { SceneCtx } from '../core/scene';
import { Geo, type Col, type V2, type V3 } from '../kit/geo';
import { milestone, noticePost, parcel, place, poleLantern, signpost, tub, type Built } from '../kit/arch';
import { game } from './game';
import { stageOf } from './stage';

type Thing = 'post' | 'board' | 'arm' | 'stone' | 'lamp' | 'tub' | 'parcel';
export interface Way {
  /** a3.street:way.<id> in the ledger. */ id: string; text: string; on: Thing; at: V2 | V3; yaw?: number; scale?: number;
  /** Size of one sign in metres. Default 0.3. */ size?: number; vertical?: boolean; color?: Col; when?: () => boolean;
}
/* prettier-ignore */
export const WAYSIDE: Readonly<Record<string, readonly Way[]>> = {
  a2f: [{ id: 'bucket', text: '水', on: 'tub', at: [-1.45, 0.42, -3.45], yaw: -0.15 }],                                        // beside the fireworks, for safety. Nobody has looked at it
  a3s1: [{ id: 'gap', text: '間', on: 'post', at: [-22.3, 0, 3.9], yaw: 0.1 }],                                                // between the platform and the car: mind it
  a3s2: [
    { id: 'butt', text: '雨', on: 'tub', at: [-16, 0, 0.5] },                                                                  // under the eaves of the camera shop
    { id: 'him', text: '男', on: 'post', at: [16.35, 2, 4.1], yaw: -0.2, color: '#a9cdea' }, { id: 'her', text: '女', on: 'post', at: [18.9, 2, 4.3], yaw: -0.35, color: '#f8c0ae' }, // one hut, two signs
  ],
  a3s3: [{ id: 'spare', text: '耳', on: 'parcel', at: [-5.2, 0, 4.7], yaw: 0.25 }],                                            // somebody has ordered a spare one
  a3s4: [{ id: 'small', text: '子', on: 'post', at: [-20.9, 0, 5.6], yaw: 0.35 }],                                             // the ride is for them
  a4s3: [{ id: 'way', text: '門', on: 'post', at: [-6.9, 0, 3.2], yaw: 0.3 }, { id: 'view', text: '見', on: 'stone', at: [-7.7, -0.15, -2.4], yaw: 0.2, scale: 1.4, size: 0.36 }], // look: everything she has climbed lies under the clouds
};

/** The thing, and the name of the face that is written on. */
function build(g: Geo, w: Way): [Built, string] {
  switch (w.on) {
    case 'arm': return [signpost(g, { arms: [{ to: 0 }] }), 'arm0'];
    case 'post': return [noticePost(g, { style: 'plain', w: 0.52, h: 0.52, y: 0.95 }), 'board'];
    case 'board': return [noticePost(g, { w: 0.9, h: 0.5, y: 1.05 }), 'board'];
    case 'stone': return [milestone(g), 'front'];
    case 'lamp': return [poleLantern(g, { style: 'box', height: 1.5 }), 'lamp'];
    case 'parcel': return [parcel(g, { w: 0.66, h: 0.44, d: 0.44 }), 'label'];
    default: { const b = tub(g, { r: 0.42, h: 0.64 }); b.faces.front = { at: [0, 0.34, 0.415], normal: [0, 0, 1], up: [0, 1, 0], w: 0.4, h: 0.4 }; return [b, 'front']; }
  }
}
/** Called by the game when a place has been built (core/app.ts, App.dressed). */
export function wayside(c: SceneCtx): void {
  const rows = WAYSIDE[c.id], stage = stageOf(c); if (!rows || !stage) return;
  const g = c.geo(91);
  for (const w of rows) {
    const [x, z] = w.at.length === 3 ? [w.at[0], w.at[2]] : w.at, y = w.at.length === 3 ? w.at[1] : c.nav.height(x, z, 0, 9); if (Number.isNaN(y)) { if (__DEV__) console.warn(`wayside: no ground at ${w.id} in ${c.id}`); continue; }
    const s = w.scale ?? 1, yaw = w.yaw ?? 0, [made, side] = build(g, w), put = place(made, [x, y, z], yaw, s); for (const q of put.block) c.nav.block(q as Parameters<typeof c.nav.block>[0]); for (const l of put.lights) c.light(l.at, { r: l.r });
    const f = put.faces[side]; if (!f) continue;
    const n = f.normal, size = w.size ?? 0.3, dark = w.on === 'arm' || w.on === 'post' || w.on === 'board' || w.on === 'stone'; // light paint on wood and stone, ink on paper and straw
    stage.sign({ id: `way.${w.id}`, text: w.text, at: [f.at[0] + n[0] * 0.02, f.at[1], f.at[2] + n[2] * 0.02], yaw: Math.atan2(n[0], n[2]), size, ...(w.vertical ? { vertical: true } : {}), style: dark ? 'paint' : 'ink', ...(w.color ? { color: w.color } : dark ? { color: '#f6ead0' } : {}), ...(w.when ? { when: w.when } : {}),
      use: async () => { const t = [...w.text]; if (t.every((k) => stage.knows(k)) && game.gag) await game.gag(t.length === 1 ? w.text : t[0], { at: f.at, size: 0.7, ctx: c }); } });
  }
  c.add(g);
}
