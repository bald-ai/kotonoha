/**
 * Whatever she clicks answers in the same moment, before she has walked there: wood like wood, water like water, and with the next note of the tune of the place
 * (audio.touch). What a thing is made of is read from its name; a scene can say it itself: ctx.interact({ id: 'gate', touch: 'metal', … }), or touch: false for silence.
 */
import { audio } from '../audio/index.ts';
import type { Touch } from '../audio/names';
import type { App } from '../core/app';
import { bus } from '../core/events';
import { clamp } from '../kit/geo';

const MADE: readonly (readonly [Touch, RegExp])[] = [
  ['paper', /^(sign|leaf|page|read|label|piece|gap|word|tip|fuse|gift|parcel|kite|look|take|bill|write|note|book|fold|hang|to|board)\b/],
  ['glass', /lamp|lantern|cup|crystal|icicle|window|moon|glass|bottle|egg|ornament|toy|[灯月星玉氷]/],
  ['metal', /bell|kettle|switch|socket|tin|lock|key|brazier|crank|lever|vend|robot|horn|machine|noel|cablecar|[金鳴鐘]/],
  ['water', /water|river|drop|koi|kame|spring|pool|raft|tub|drip|fish|frog|well|echo|[水川海雨池魚波]/],
  ['wood', /door|gate|bench|desk|table|barrel|box|stall|stand|rack|plank|plate|post|stairs|shop|drawer|bed|cork|tree|fir|pine|cedar|persimmon|log|plough|scarecrow|hut|seller|boot|hollow|tray|clog|[木森林門本机]/],
  ['stone', /stone|rock|isle|hill|mile|elder|keeper|half|guard|clay|path|way|tunnel|[石山田土]/],
  ['cloth', /sack|bag|bar|flag|curtain|flap|screen|chika|mother|child|gama|nagi|beru|karel|seller|bear|cat|fox|hen|squirrel|heron|bird|crow|woodpecker|shoulder|sleepy|gardener/],
  ['leaf', /vine|flower|plum|grass|crop|rice|nest|[葉花草竹米]/], ['snow', /snow|[雪]/],
];
export const madeOf = (id: string, sign = ''): Touch => MADE.find(([, r]) => r.test(id))?.[0] ?? MADE.find(([, r]) => r.test(sign))?.[0] ?? 'paper';

export function installTouch(app: App): void {
  const p = { x: 0, y: 0 };
  bus.on('use:start', (e) => {
    const i = app.ctx?.items.get(e.id); if (!i || i.def.touch === false) return; const on = app.cam.project(i.pos.x, i.pos.y, i.pos.z, p);
    audio.touch(i.def.touch || madeOf(e.id, i.def.sign), on ? clamp((p.x / app.width) * 2 - 1, -1, 1) * 0.7 : 0);
  });
}
