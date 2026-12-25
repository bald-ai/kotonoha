/**
 * The right word. She may call everything and everybody by any word she knows (Stage.call): mostly it is a joke, the thing tries to be that for two seconds.
 * But a father is 父, a crow is 鳥 and a rock is 石. Then nobody has to try anything: the word comes down on it as a seal, is said aloud, and who can, is glad.
 *
 * Nothing asks for this, nothing is solved by it and nothing is saved. Who sleeps goes on sleeping, only the seal comes. The fox has a word as well: the
 * animal it looks like. It has no other one here.
 */
import { audio } from '../audio/index.ts';
import type { Actor } from '../core/actor';
import type { SceneCtx } from '../core/scene';
import { tallOf } from '../core/sight';
import { LanternOne, Performer } from '../chars';
import type { Magic } from '../fx/magic';
import type { Thing } from '../fx/matter';
import type { Kind, V3 } from '../kit/geo';
import { kanji } from '../lang/kanji';
import { WORDS } from '../lang/words';

const STONE = ['人', '石', 'ひと', 'いし'], LAMP = ['人', '灯', '明', 'ひと'], BIRD = ['鳥', 'とり'], FROG = ['かえる'];
const WHO: Readonly<Record<string, readonly string[]>> = {
  father: ['父', '男', '人', '大人', 'ひと'], mother: ['母', '女', '人', '大人', 'ひと'], child: ['子', '人', 'こ', 'ひと'], koishi: ['石', '小', '人', 'いし'], guard: STONE, hill: ['山', '石', '人', 'やま'], gardener: ['人', 'はにわ', '土'], haniwa: ['はにわ', '土'],
  day: ['日', '人', '明', 'ひ'], night: ['月', '人', '夜', 'つき'], nagi: ['人', '女', 'ひと'], kachi: ['人', 'ひと'], gama: ['かえる', '水'], tanuki: ['たぬき'], karel: ['ロボット'], beru: LAMP, bear: ['くま'], turtle: ['かめ', 'カメ'], snowman: ['雪', 'ゆき'],
  crow: BIRD, hen: [...BIRD, 'にわとり'], duck: BIRD, sparrow: BIRD, heron: BIRD, cat: ['ねこ', '猫'], koi: ['さかな', '魚'], crab: ['かに'], crabs: ['かに'], crocs: ['わに'], beetle: ['むし', '虫'], fox: ['きつね'],
};
/** What a material is called. Glass and cloth have no word that she learns. */
const MADE: Partial<Record<Kind, readonly string[]>> = {
  stone: ['石', 'いし'], rock: ['石', '岩', 'いし'], wood: ['木', 'き'], foliage: ['木', '林', '森', '葉', 'き'], water: ['水', '川', 'みず', 'かわ'], waterfall: ['水', '川', 'みず'], snow: ['雪', 'ゆき'], paper: ['紙', 'かみ'], emissive: ['火', '明', '灯', '光', 'ひ'], gold: ['金'],
};
const GLAD = ['yoshi', 'joy', 'proud', 'proudly', 'happy', 'cheer', 'clap', 'laugh', 'wave', 'dance', 'flap', 'bow', 'blink', 'nod'], REST = ['sleep', 'doze', 'doorsleep', 'nap', 'snooze', 'asleep', 'off', 'down', 'faint', 'hide', 'iced', 'blue', 'cold'];

/** Is that what he is called? People with a lantern for a head have names of their own; they are people all the same. */
export const isCalled = (who: Actor, word: string): boolean => { const k = who.name.toLowerCase(), l = WHO[k] ?? (/^frog/.test(k) ? FROG : who instanceof LanternOne ? LAMP : []); return l.includes(word); };
export const isMadeOf = (it: Thing, word: string): boolean => !!MADE[it.kind]?.includes(word);

/** The word as it is said: the way the river people say it. First as a whole (大人 is おとな), only then sign by sign. */
export const spoken = (w: string): string => WORDS.find((x) => x.kanji === w)?.kana ?? [...w].map((c) => { const r = kanji(c)?.readings[0]; return r ? r.kana + (r.tail ?? '') : c; }).join('');

/** Yes. `top` = where the word comes down. Seals side by side, one for every sign, and the notes of the word. */
function seal(fx: Magic, word: string, top: V3, size: number, ctx: SceneCtx): void {
  const l = [...word], r = ctx.cam.right, w = size * 0.86; l.forEach((c, i) => { const k = (i - (l.length - 1) / 2) * w; fx.stamp([top[0] + r.x * k, top[1], top[2] + r.z * k], c, { size, seconds: 2.3, delay: i * 0.13, quiet: i > 0, turn: (i % 2 ? 0.05 : -0.04) }); });
  [...spoken(word)].forEach((c, i) => { audio.beat(c, 0.9, fx.pan(top) * 0.5, 0.25 + i * 0.26); });
}
/** Somebody is called by his right word. */
export function yes(fx: Magic, who: Actor, word: string, her: Actor, ctx: SceneCtx): void {
  const h = tallOf(who), px = ctx.cam.pixelsPerMetre(who.pos.x, who.pos.y + h, who.pos.z), size = Math.min(1.1, Math.max(0.28, h * 0.3, 40 / Math.max(1, px))), top: V3 = [who.pos.x, who.pos.y + h + size * 0.75, who.pos.z]; seal(fx, word, top, size, ctx);
  const p = who instanceof Performer ? (who as unknown as Performer<string, string>) : null; if (p && REST.includes(p.base)) return; who.regard(her, 3.2);
  ctx.after(0.45, () => { if (ctx.gone) return; const a = p && p.act === null && !who.walking ? GLAD.find((x) => (p.acts as string[]).includes(x)) : undefined; if (a) void p!.play(a, { seconds: 2.2 }); else who.hop(Math.min(0.16, h * 0.12)); fx.sparkle([who.pos.x, who.pos.y + h * 0.8, who.pos.z], { size: Math.min(1.2, h * 0.5), n: 7, quiet: true }); });
}
/** A thing is called by what it is. */
export function right(fx: Magic, it: Thing, word: string, ctx: SceneCtx): void {
  const s = Math.min(1.4, Math.max(0.3, it.size * 0.8)), d = ctx.cam.fwd; seal(fx, word, [it.at[0] - d.x * 0.3, it.at[1] + s * 0.1 - d.y * 0.3, it.at[2] - d.z * 0.3], s, ctx); audio.sfx('tok', { gain: 0.5, pan: fx.pan(it.at) * 0.7, delay: 0.1 }); fx.sparkle(it.at, { size: s, n: 5, quiet: true });
}
