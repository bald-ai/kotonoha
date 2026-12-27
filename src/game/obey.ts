/**
 * The word in the hand works on everything (docs/design/bigger.md, 1 to 4). She takes any leaf she can read to anything, or to anybody, and the world obeys for three
 * seconds: 火 on a lantern, 水 on a stone, 夜 to the sky, 休 to whoever stands about.
 *
 *   await obey({ ctx, sign: '火', stuff: 'lamp', at: [x, y, z], size: 0.7 });
 *
 * How it is put together. Every sign has a joke of its own already (src/fx/gags): the thing itself does its best to be what she called it. This file adds what depends on
 * WHAT it is, one table, sign by stuff: water puts a lamp out, fire on water only hisses, a sign of the hour changes the hour, a word for rest makes everybody yawn.
 * '+' = as well as the joke, whatever it is. Where this table is silent, src/fx/matter.ts is asked what that very surface says to the word; and without any entry the joke alone plays. Three seconds later everything is as it was.
 *
 * What it never does: solve anything, block anything, save anything, or say "wrong". Where a tag or a ring is open, that comes first (stage.ts asks it before us).
 * Signs she cannot read yet do nothing but rustle: nothing is given away. What only sounds (か) sounds.
 */
import { audio, type Sfx, type SfxOpts } from '../audio/index.ts';
import type { Actor } from '../core/actor';
import type { MoodSpec } from '../core/mood';
import type { SceneCtx } from '../core/scene';
import { fx, gags, Gags } from '../fx';
import { flockTo } from '../fx/life';
import { meet } from '../fx/matter';
import { refuse } from '../fx/refuse';
import { Performer, type Fox } from '../chars';
import type { Kind, V3 } from '../kit/geo';
import { WORDS } from '../lang/words';
import { isCalled, isMadeOf, right, yes } from './called';

/** What a thing is made of, as far as words care. */
export type Stuff = 'sky' | 'water' | 'tree' | 'wood' | 'stone' | 'ground' | 'snow' | 'lamp' | 'paper' | 'cloth' | 'metal' | 'roof' | 'person' | 'animal' | 'fox';
export interface Asked { ctx: SceneCtx; sign: string; stuff: Stuff; /** its surface, exactly */ of?: Kind | undefined; at: V3; size: number; who?: Actor | null }
type Act = (a: Asked) => void;

const sound = new Map<string, string>();
/** Words in kana mean what they sound like: つき is 月. */
export function meant(sign: string): string { if (!sound.size) for (const w of WORDS) if (w.kanji && !sound.has(w.kana)) sound.set(w.kana, w.kanji); return sound.get(sign) ?? sign; }

// ───────────────────────────────────────────── what the world can do for three seconds

const say = (name: Sfx, a: Asked, o: SfxOpts = {}): void => { fx.sound(name, a.at, o); };
/** Another hour, another weather: the mood dreams, and wakes up again (src/core/mood.ts). Never the direction of the light: the shadows would all have to be drawn again. */
const hour = (a: Asked, m: Partial<MoodSpec>, hold = 2.6): void => { a.ctx.mood.dream(m, hold, 0.55); };
const NIGHT: Partial<MoodSpec> = { night: 1, glow: 1.3, ink: '#090d18', skyLow: '#2f4474', skyHigh: '#121d42', fog: '#3f5680', light: '#6f88be', shade: '#22335a', disc: 1 };
const DAY: Partial<MoodSpec> = { night: 0, skyLow: '#ffe2a6', skyHigh: '#4d8ac8', fog: '#fbf1dc', light: '#fffdf2', shade: '#a7b4e6', disc: 1, ink: '#1b191d' };
const DUSK: Partial<MoodSpec> = { night: 0.35, skyLow: '#ff9d5c', skyHigh: '#7a4a86', fog: '#f0b48a', light: '#ffd2a0', shade: '#7a6fb4' };
const RAIN: Partial<MoodSpec> = { rain: 0.9, disc: 0, skyLow: '#c3ccd2', skyHigh: '#6d8298', light: '#c9d3da', shade: '#7c8cab', wind: 0.6 };

/** Everybody near by who has nothing else to do. */
function all(a: Asked, what: string, reach = 13): void {
  let n = 0; const her = a.ctx.player;
  for (const x of a.ctx.actors) {
    if (!(x instanceof Performer) || !x.greets || !x.visible || x === her || x.name === 'fox' || Math.hypot(x.pos.x - a.at[0], x.pos.z - a.at[2]) > reach) continue;
    const p = x as unknown as Performer<string, string>; if (p.act !== null || p.walking || (p.base !== 'stand' && p.base !== 'sit') || !(p.acts as string[]).includes(what)) continue; const k = 0.12 * n++;
    a.ctx.after(k, () => { if (p.act === null && !p.walking) void p.play(what, { seconds: 2.4 }); });
  }
  const fox = a.ctx.actors.find((x) => x.name === 'fox' && x.visible) as unknown as Fox | undefined, own: Record<string, string> = { yawn: 'yawn', joy: 'joy', listen: 'listen', shiver: 'shiver', surprise: 'leap', nod: 'nod' };
  if (fox && !fox.act && !fox.walking && own[what]) a.ctx.after(0.2 + 0.1 * n, () => { if (!fox.act && !fox.walking) void fox.play(own[what] as never); });
}
/** They fall asleep where they stand, and wake up as if nothing had been. */
function drowse(a: Asked): void {
  const c = a.ctx; let n = 0;
  for (const x of c.actors) {
    if (!(x instanceof Performer) || !x.greets || !x.visible || x === c.player || Math.hypot(x.pos.x - a.at[0], x.pos.z - a.at[2]) > 13) continue; const p = x as unknown as Performer<string, string>, l = p.acts as string[], to = x.name === 'fox' ? 'lie' : l.includes('doze') ? 'doze' : l.includes('sleep') ? 'sleep' : '', was = p.base;
    if (!to || p.act !== null || p.walking || (was !== 'stand' && was !== 'sit')) continue; const k = 0.15 * n++;
    c.after(k, () => { if (p.act === null && !p.walking && p.base === was) p.settle(to); }); c.after(2.9 + k, () => { if (p.base === to) p.settle(was); });
  }
  say('snore', a, { gain: 0.3, pitch: 4 }); say('snore', a, { gain: 0.22, pitch: 8, delay: 1.3 });
}
const up = (a: Asked, y = 0.4): V3 => [a.at[0], a.at[1] + y, a.at[2]];
const floor = (a: Asked): number => { const y = a.ctx.nav.level(a.at[0], a.at[2], a.at[1]); return Number.isNaN(y) || y > a.at[1] ? a.at[1] - a.size : y; };
/** It hisses, and that was all. */
const hiss: Act = (a) => { say('snuff', a); fx.smoke(up(a, 0.05), { size: 0.5, n: 5 }); fx.ring(a.at, { size: 0.7, quiet: true }); };
/** All lamps go out, somebody has to light them again. */
const dark: Act = (a) => { say('snuff', a); fx.water(up(a, 0.2), { size: a.size * 0.5, n: 10, floor: floor(a) }); fx.smoke(up(a, 0.2), { size: 0.4, n: 4 }); hour(a, { glow: 0, night: Math.min(0.55, a.ctx.mood.num('night')) }, 2); a.ctx.after(2.4, () => { if (!a.ctx.gone) say('light', a); }); };
const flare: Act = (a) => { say('fire', a, { gain: 0.6 }); say('light', a, { pitch: 5 }); hour(a, { glow: 2.4, night: Math.max(0.45, a.ctx.mood.num('night')) }, 2.2); fx.sparkle(up(a, 0.1), { size: 0.9, n: 9, quiet: true }); fx.gold(a.at, { size: 0.6, n: 10, quiet: true, floor: floor(a) }); all(a, 'joy'); };
const melt: Act = (a) => { for (let i = 0; i < 5; i++) fx.drip([a.at[0] + (i - 2) * 0.13, a.at[1] + 0.1, a.at[2]], { size: 0.05, delay: 0.5 + i * 0.17, floor: a.at[1] - 0.35, color: '#7fb4d6', gain: i % 2 ? 0 : 1 }); fx.smoke(up(a, 0.1), { size: 0.3, n: 2, delay: 0.6 }); };
const splash: Act = (a) => { fx.water(up(a, 0.15), { size: Math.max(0.5, a.size * 0.8), n: 14, floor: floor(a) }); fx.ring([a.at[0], floor(a) + 0.02, a.at[2]], { size: 0.6, delay: 0.45, n: 3 }); };
const blossom = (kind: 'petals' | 'leaves', green = false): Act => (a) => { for (let i = 0; i < 3; i++) if (kind === 'petals') fx.petals(up(a, 0.5 + a.size * 0.5), { size: 0.9, n: 9, delay: i * 0.35, floor: floor(a) }); else fx.leaves(up(a, 0.5 + a.size * 0.5), { size: 0.9, n: 8, green, quiet: i > 0, delay: i * 0.3, floor: floor(a) }); };
const gust: Act = (a) => { say('whoosh', a); const c = a.ctx.cam.right, p = a.at; for (let i = 0; i < 3; i++) void fx.wind([p[0] - c.x * 5, p[1] + 0.3 + i * 0.5, p[2] - c.z * 5], [p[0] + c.x * 5, p[1] + 0.8 + i * 0.4, p[2] + c.z * 5], { seconds: 1, delay: i * 0.22, leaves: 3, quiet: i > 0 }); hour(a, { wind: 1 }, 2.2); };
/** Rings run over the water, and something shines in it. */
const mirror: Act = (a) => { fx.ring(a.at, { size: 1.1, n: 4 }); fx.sparkle(up(a, 0.03), { size: 0.8, n: 7, delay: 0.3 }); flockTo(a.at); };
const quake = (k: number): Act => (a) => { a.ctx.cam.shake(k, 0.5); say('thud', a, { pitch: -4 }); fx.dust([a.at[0], floor(a) + 0.02, a.at[2]], 'ground', { size: 0.35, n: 7 }); };
const birds: Act = (a) => { say('wings', a, { gain: 0.5 }); flockTo(a.at); };
const both = (...l: Act[]): Act => (a) => { for (const f of l) f(a); };
/** Up there there is no thing that could play a joke: everything a word does to the sky it does to the whole place. */
const sky = (m: Partial<MoodSpec>, then?: Act, hold = 2.8): Act => (a) => { say('rin', a, { gain: 0.35 }); a.ctx.app.lens.wide(hold + 1.5); hour(a, m, hold); if (a.ctx.reveal.strength(0) < 0.5) written(a, hold); then?.(a); };
/** The place has no colours yet, and on bare paper no hour is to be seen: so the word itself stands in the sky, in ink, for as long as it is meant. */
function written(a: Asked, hold: number): void {
  const c = a.ctx.cam, [x, y, z] = a.at, px = c.pixelsPerMetre(x, y, z), size = (a.ctx.app.height * 0.15) / px, down = c.project(x, y, z, at0) ? Math.max(0, a.ctx.app.height * 0.12 - at0.y) / px : 0, u = c.up;
  fx.signs.add(a.sign, x - u.x * down, y - u.y * down, z - u.z * down, { size, life: hold + 0.4, up: 0.02 * size, sway: 0.02 * size });
}
const at0 = { x: 0, y: 0 };

// ───────────────────────────────────────────── the table

type Row = Partial<Record<Stuff | '+', Act>>;
/** Entries for a stuff REPLACE the joke, unless they are listed in WITH: then both happen. */
const TABLE: Record<string, Row> = {
  // the hours
  日: { sky: sky(DAY), lamp: flare, snow: melt, water: mirror }, 月: { sky: sky(NIGHT, (a) => { all(a, 'look'); say('chime', a, { gain: 0.3 }); }), water: both(mirror, (a) => hour(a, { ...NIGHT, night: 0.8 }, 2)), lamp: (a) => hour(a, { glow: 0.3 }) },
  明: { sky: sky({ ...DAY, light: '#ffffff', skyLow: '#fff3cf' }, (a) => all(a, 'surprise')), lamp: flare, '+': (a) => fx.sparkle(up(a, 0.3), { size: 1, n: 8, quiet: true }) },
  夜: { sky: sky(NIGHT, (a) => all(a, 'yawn')), lamp: flare, '+': (a) => hour(a, NIGHT) }, 朝: { sky: sky({ ...DAY, skyLow: '#ffb598', skyHigh: '#8f9bdc' }, (a) => { all(a, 'yawn'); say('crow', a, { gain: 0.3 }); birds(a); }) }, 夕: { sky: sky(DUSK), '+': (a) => hour(a, DUSK) },
  星: { sky: sky({ ...NIGHT, disc: 0 }, (a) => { for (let i = 0; i < 5; i++) fx.sparkle([a.at[0] + (i - 2) * 1.6, a.at[1] + ((i * 7) % 3) * 0.7, a.at[2]], { size: 1.4, n: 4, delay: i * 0.2, quiet: i > 1 }); }), water: mirror }, 天: { sky: sky(DAY, birds) },
  // fire and water
  火: { sky: sky({ ...DUSK, sparks: 1 }, (a) => { for (let i = 0; i < 3; i++) { fx.rays(a.at, { size: 1.6 + i * 0.5, n: 14, delay: i * 0.35, color: '#e0862c' }); fx.gold([a.at[0] + (i - 1) * 1.5, a.at[1], a.at[2]], { size: 1.6, n: 14, delay: i * 0.35, quiet: i > 0 }); } }), lamp: flare, water: hiss, snow: melt, tree: (a) => { fx.smoke(up(a, 0.4), { size: 0.5, n: 5, delay: 0.7 }); all(a, 'surprise'); } },
  水: { sky: sky(RAIN), lamp: dark, water: both(splash, (a) => fx.water(up(a, 0.6), { size: 1, n: 16, delay: 0.25, floor: a.at[1] })), tree: blossom('leaves', true), stone: splash, wood: splash, ground: splash, metal: splash, roof: splash, paper: (a) => { splash(a); fx.scraps(a.at, { size: 0.5, n: 6, delay: 0.5 }); }, snow: (a) => { say('freeze', a); fx.sparkle(a.at, { size: 0.7, n: 8, color: '#8fc4dc', quiet: true }); }, person: splash, animal: splash },
  雨: { '+': (a) => hour(a, RAIN), sky: sky(RAIN, (a) => all(a, 'look')), lamp: dark }, 雪: { '+': (a) => hour(a, { snowfall: 0.9, snow: 0.8 }), sky: sky({ snowfall: 1, snow: 1, light: '#e9f1fb' }, (a) => all(a, 'shiver')) }, 氷: { water: (a) => { say('freeze', a); fx.sparkle(up(a, 0.03), { size: 1, n: 12, color: '#9fd0ea', quiet: true }); fx.ring(a.at, { size: 1, n: 2, color: '#dff0f5', quiet: true }); } },
  川: { sky: sky(RAIN), ground: splash, stone: splash, water: both(splash, gust) }, 炎: { lamp: flare, water: hiss, snow: melt }, 光: { lamp: flare, sky: sky(DAY), water: mirror }, 灯: { lamp: flare, sky: sky({ ...NIGHT, glow: 2 }), water: mirror },
  // what grows, and the year
  木: { sky: sky({ leaves: 1 }), tree: blossom('leaves'), ground: blossom('leaves', true) }, 林: { sky: sky({ leaves: 1, wind: 0.7 }), tree: blossom('leaves'), '+': birds }, 森: { sky: sky({ leaves: 1, wind: 0.9 }), tree: both(blossom('leaves'), birds), '+': both(blossom('leaves', true), birds) },
  花: { sky: sky({ petals: 1 }), '+': blossom('petals'), tree: blossom('petals') }, 葉: { '+': blossom('leaves'), sky: sky({ leaves: 1 }) }, 春: { '+': (a) => { blossom('petals')(a); hour(a, { petals: 0.9, leaf: '#f3c6cd', leafMix: 0.85 }); }, sky: sky({ petals: 1, skyLow: '#fddccb', skyHigh: '#86b1d6', leaf: '#f3c6cd', leafMix: 0.9 }, birds) }, 夏: { sky: sky({ ...DAY, skyHigh: '#2a74b4', leaf: '#4a9468', leafMix: 0.9 }, (a) => say('buzz', a, { gain: 0.3 })), '+': (a) => hour(a, { leaf: '#4a9468', leafMix: 0.85 }) },
  秋: { sky: sky({ leaves: 1, leaf: '#cf4c28', leafMix: 0.9, skyLow: '#ffd694' }), '+': (a) => { blossom('leaves')(a); hour(a, { leaves: 0.8, leaf: '#cf4c28', leafMix: 0.85 }); } }, 冬: { sky: sky({ snowfall: 1, snow: 1, light: '#e9f1fb' }, (a) => all(a, 'shiver')), '+': (a) => hour(a, { snowfall: 0.8, snow: 0.8 }) }, 田: { ground: blossom('leaves', true), '+': birds },
  // wind and birds
  風: { sky: gust, '+': gust }, 嵐: { sky: both(gust, sky(RAIN)), '+': both(gust, (a) => hour(a, RAIN)) }, 凩: { '+': both(gust, blossom('leaves')) }, 凪: { sky: sky({ wind: 0 }, (a) => fx.hush(2.4)), '+': (a) => { fx.hush(2.4); hour(a, { wind: 0 }); } }, 鳥: { sky: birds, '+': birds, tree: birds }, 鳴: { '+': both(birds, (a) => say('wings', a, { pitch: 7 })) }, 羽: { sky: birds, '+': (a) => fx.feathers(up(a, 0.5), { n: 8, size: 0.7 }) }, 雲: { sky: sky({ disc: 0, light: '#d5dbe4', skyHigh: '#9fb0c4' }, (a) => { for (let i = 0; i < 4; i++) fx.puff([a.at[0] + (i - 1.5) * 1.3, a.at[1] + (i % 2) * 0.5, a.at[2]], { size: 1.6, n: 7, delay: i * 0.15, quiet: i > 0 }); }) },
  雷: { sky: sky({ light: '#ffffff', skyHigh: '#2a2f55', disc: 0 }, both(quake(0.35), (a) => { fx.rays(a.at, { size: 2.4, n: 12 }); all(a, 'surprise'); }), 1), '+': both(quake(0.25), (a) => all(a, 'surprise')) },
  // sizes and strength
  大: { sky: sky({ disc: 1, discR: 0.24 }), '+': (a) => all(a, 'surprise') }, 小: { sky: sky({ disc: 1, discR: 0.018 }) }, 力: { sky: gust, '+': quake(0.18), stone: quake(0.3) }, 山: { sky: (a) => { for (let i = 0; i < 4; i++) fx.puff([a.at[0] + (i - 1.5) * 1.3, a.at[1], a.at[2]], { size: 1.5, n: 7, delay: i * 0.15, quiet: i > 0 }); }, ground: quake(0.2), '+': quake(0.12) }, 岩: { '+': quake(0.2) }, 石: { '+': quake(0.1) }, 火山: { '+': both(quake(0.35), (a) => fx.smoke(up(a, 0.8), { size: 0.7, n: 6, delay: 0.5 })) },
  // what one does, and whom one likes
  休: { sky: sky(DUSK, drowse), lamp: (a) => { hour(a, { glow: 0.2 }); drowse(a); }, '+': drowse }, 休日: { '+': drowse }, 聞: { sky: (a) => { fx.hush(2.4); all(a, 'listen'); }, '+': (a) => { fx.hush(2.2); all(a, 'listen'); } }, 耳: { '+': (a) => all(a, 'listen') }, 問: { sky: (a) => all(a, 'think'), '+': (a) => { all(a, 'huh'); all(a, 'look'); } }, 見: { '+': (a) => all(a, 'look') }, 目: { '+': (a) => all(a, 'look') },
  好: { sky: sky({ petals: 0.8 }, (a) => all(a, 'joy')), '+': (a) => { fx.petals(up(a, 0.7), { n: 12, size: 0.8, floor: floor(a) }); all(a, 'joy'); } }, 大好き: { '+': (a) => { fx.petals(up(a, 0.7), { n: 16, size: 1, floor: floor(a) }); all(a, 'joy'); } }, 来: { sky: birds, '+': (a) => { birds(a); all(a, 'wave'); } }, 開: { sky: sky({ ...DAY, mist: 0 }) }, 閉: { lamp: dark, sky: sky({ disc: 0, light: '#aab3c8' }) }, 言: { '+': (a) => all(a, 'nod') }, 口: { '+': (a) => say('say', a, { who: 'stone', pitch: 5 }) }, 人: { '+': (a) => all(a, 'wave') }, 花火: { sky: (a) => TABLE['火'].sky!(a), '+': (a) => { fx.rays(up(a, 1.4), { size: 1.2, n: 14, color: '#e0862c' }); fx.gold(up(a, 1.4), { size: 1.2, n: 18 }); } },
};
/** Here the thing plays its joke as well, although there is an entry for what it is made of. */
const WITH = new Set(['水:person', '水:animal', '水:stone', '水:wood', '川:ground', '川:stone', '日:water', '日:snow', '月:water', '月:lamp', '火:tree', '火:lamp', '木:ground', '木:tree', '林:tree', '森:tree', '花:tree', '山:ground', '力:stone', '氷:water', '休:lamp', '鳥:tree', '田:ground']);

/**
 * Words said to somebody. The people of the climb have acts of their own, and a word they care about gets one of them; said again, it gets the joke that everybody knows.
 * Signs, not kana: つき and 月 are the same to a frog (meant()). A name matches the beginning of Actor.name.
 */
const WHO: readonly (readonly [RegExp, Readonly<Record<string, string>>])[] = [
  [/^nagi/, { 川: 'splash', 水: 'splash', 雨: 'hatdown', 風: 'hatdown', 休: 'innocent', 橋: 'innocent', 箸: 'innocent', 魚: 'sniff', 花: 'sniff', 冬: 'cold', 雪: 'cold', 氷: 'cold', 一: 'count', 二: 'count', 三: 'count', 人: 'me', 好: 'hatup', 火: 'kick', 手: 'tap', 来: 'toHer' }],
  [/^frog/, { 月: 'sing', 夜: 'sing', 星: 'gasp', 鳥: 'gasp', 雨: 'highfive', 水: 'gulp', 魚: 'gulp', 好: 'highfive', 大: 'belly', 田: 'roll', 手: 'highfive', 火: 'gasp', 言: 'argue', 人: 'turn' }],
  [/^kachi/, { 紙: 'proclaim', 書: 'proclaim', 読: 'begin', 本: 'begin', 言: 'proclaim', 木: 'clack', 石: 'clack', 門: 'clack', 花: 'proclaim', 好: 'proclaim', 雨: 'drawer', 小: 'foldBall', 名: 'proclaim' }],
  [/^gama/, { 風: 'breath', 花: 'ribbon', 好: 'ribbon', 水: 'water', 庭: 'water', 木: 'water', 大: 'breath', 火: 'relief', 休: 'relief' }],
  [/^karel/, { 犬: 'wag', 好: 'happy', 心: 'happy', 雪: 'snow', 火: 'lamp', 光: 'lamp', 灯: 'lamp', 明: 'lamp', 夜: 'lamp', 名: 'spell', 人: 'me', 口: 'spell', 水: 'jerk', 手: 'wave', 見: 'nod', 小: 'pat', 休: 'nod' }],
  [/^beru/, { 火: 'proudly', 石: 'tock', 力: 'tock', 一: 'tally', 二: 'tally', 三: 'tally', 冬: 'shiver', 好: 'proudly', 木: 'proudly' }],
  [/^(chika|moka|taro|seller|kid|she|he|big|girl|boy|lantern)/, { 火: 'hikari', 光: 'hikari', 灯: 'hikari', 明: 'hikari', 水: 'panic', 雨: 'panic', 風: 'dizzy', 嵐: 'dizzy', 休: 'yawn', 夜: 'yawn', 好: 'shy', 大好き: 'shy', 花: 'cheer', 春: 'cheer', 大: 'cheer', 手: 'clap', 見: 'peer', 冬: 'shiver', 雪: 'shiver', 車: 'yoshi', 書: 'write', 力: 'puff', 口: 'eat', 人: 'salute' }],
  [/^(cat)/, { 好: 'stretch', 鳥: 'pounce', 魚: 'pounce', 休: 'yawn', 日: 'stretch', 水: 'wash', 手: 'shove', 小: 'look', 見: 'one', 犬: 'miss' }],
  [/^(hen|sparrow|crow|heron|duck)/, { 日: 'call', 朝: 'call', 来: 'hop', 風: 'flap', 火: 'startle', 水: 'shake', 雨: 'shake', 食: 'peck', 田: 'peck', 好: 'bow', 休: 'preen', 見: 'look', 聞: 'tilt' }],
  [/^child/, { 好: '好', 大: 'armsOut', 子: 'joy', 手: 'reachUp', 犬: 'joy', 雨: 'jump' }],
  [/^koishi/, { 好: 'joy', 山: '山', 川: '川', 木: '木', 人: '人', 大: '大', 小: '小', 見: 'search', 書: 'letter' }],
  [/^(day|night)/, { 火: 'light', 明: 'light', 水: 'pour', 見: 'see', 日: 'joy', 月: 'joy' }],
];
let nth = 0; let last = '';
/** His own answer to this word, or none: he is busy, does not care, or has just given it. */
function own4(a: Asked, sign: string): Promise<unknown> | null {
  const x = a.who; if (!x || !(x instanceof Performer) || x === a.ctx.player) return null; const p = x as unknown as Performer<string, string>, key = `${x.name} ${sign}`; nth = key === last ? nth + 1 : 0; last = key; if (nth % 2) return null;
  const act = WHO.find(([r]) => r.test(x.name))?.[1][sign]; if (!act || p.act !== null || p.walking || !(p.acts as string[]).includes(act)) return null;
  x.regard(a.ctx.player, 2); return p.play(act, { seconds: 2.8 });
}

/** て, が, み, 紙, and the word they make: it only has a cold (docs/STORY.md §1.4). Whole words only: みず has a み in it, and water does frighten the fox. */
const COLD = /^(?:[てがみ紙]|かみ|てがみ|手紙)$/;

/** The leaf is on its way: the camera makes room for what will be seen there, for everybody and everything alike (core/lens.ts, joke). Up in the sky it shows the whole place anyway. */
export function room(a: Asked): void { const sign = meant(a.sign), k = a.who?.pos; if (a.stuff === 'sky') return; if (Gags.of(sign)) gags.room(sign, { at: a.at, size: a.size, ctx: a.ctx }, 3.4); else a.ctx.app.lens.joke(k?.x ?? a.at[0], k?.y ?? a.at[1] - a.size * 0.5, k?.z ?? a.at[2], a.who ? a.who.eyeLevel * a.who.scale + 1 : a.size + 1, Math.max(0.5, a.size * 0.6), 3.4); }

/** Three seconds. Resolves when the thing has given up. */
export async function obey(a: Asked): Promise<void> {
  const sign = meant(a.sign), c = a.ctx;
  // The right word: nothing has to try to be anything. It comes down as a seal, is said aloud, and who can is glad (called.ts).
  if (a.who && a.who !== c.player && !COLD.test(a.sign) && (isCalled(a.who, a.sign) || isCalled(a.who, sign))) { yes(fx, a.who, a.sign, c.player, c); await c.wait(2.6); return; }
  if (a.stuff === 'fox' && a.who) {
    const fox = a.who as unknown as Fox;
    if (COLD.test(a.sign)) { audio.sfx('sneeze'); await fox.play('sneeze'); if (c.gone) return; void fox.shy(c.player); return; }
    await refuse(sign, fox, c, fx); return;
  }
  const row = TABLE[sign], own = row?.[a.stuff], joke = a.stuff !== 'sky' && !!Gags.of(sign);
  if (!row && !joke) { // a sound has no meaning yet: the thing says it
    if (a.who) a.who.hop(0.14); else c.app.touch.pop({ x: a.at[0], y: a.at[1], z: a.at[2] }, Math.max(0.7, a.size), c.cam);
    fx.note(up(a, 0.4), 2, { quiet: true }); audio.beat([...a.sign][0], 0.7, fx.pan(a.at) * 0.7); await c.wait(0.6); return;
  }
  const thing = !a.who && a.of && a.stuff !== 'sky' ? { at: a.at, size: a.size, kind: a.of } : null; if (thing && (isMadeOf(thing, a.sign) || isMadeOf(thing, sign))) { right(fx, thing, a.sign, c); own?.(a); await c.wait(2.4); return; }
  // Said for the first time to somebody who has an act of his own for it. In a wide picture nobody sees two small arms go up (I-1, Petra: "no answer that I can see", three times): there the joke that everybody knows plays along with it.
  const his = own4(a, sign); if (his) { own?.(a); if (joke && c.cam.pixelsPerMetre(a.at[0], a.at[1], a.at[2]) < 64) void gags.play(sign, { at: a.at, size: a.size, ctx: c }); await Promise.race([his, c.wait(4)]); return; }
  if (own) own(a); else if (a.stuff === 'sky') sky({ light: '#ffffff' }, undefined, 1)(a); else { row?.['+']?.(a); if (a.of) meet(fx, sign, { at: a.at, size: Math.min(1.6, a.size), kind: a.of }, c); } // (matter.ts: what else this very surface has to say to that word)
  if (joke && (!own || WITH.has(`${sign}:${a.stuff}`))) await gags.play(sign, { at: a.at, size: a.size, ctx: c }); else await c.wait(2.6); // (as long as the hour dreams: the leaf comes home when the world wakes up)
}
