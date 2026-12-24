/** Written by tools/audio-needs.mjs from play-throughs: the effects of each place, in the order in which she hears them, without the stock that is always there. */
import type { SceneMusic } from './names.ts';

export const NEEDS: Partial<Record<SceneMusic, string>> = {
  prologue: 'light ding sparkle flutter knock snowfall pof snuff slap glass tok',
  trailhead: 'flutter foxhop pebbles whoosh splash bubble cork rise creak grow wings',
  shrine: 'chime sparkle flutter pebbles foxhop purr peel snuff knock splash snore fire creak thud whoosh rin gate light',
  grove: 'knock breathe hiccup pop pole giantstep scrape sparkle flutter dig bell foxhop grow leaves clap snore pon light crack pof whistle thud snuff drum cough splash scorch creak bubble rise wings',
  terraces: 'heart creak breathe say:child drum pebbles peel crow whoosh flutter whistle scrape boing laugh wring giantstep foxhop dig cork pop splash step:water rise thud rin pool tub tok sparkle',
  gate: 'say:child knock creak cork flutter chip foxhop sparkle wings say:gate gate thud drum clap breathe leaves chime rin whoosh bolt giantstep',
  ferry: 'leaves pole knock tok row creak thud rise splash bolt whoosh ribbit pof pon clap grow bubble pool flutter wings scrape light sparkle snuff fire laugh buzz cough boing whistle',
  pools: 'rise unfold pop clap sink pool xylo breathe ribbit pof bubble flutter pebbles splash crack lacquer giantstep whoosh wring cough leaves sniff tok creak grow light thud knock sparkle laugh',
  theatre: 'knock thud gate tok sweep tray snore flutter split clap foxhop sneeze chime bell purr whoosh pon pof laugh bubble say:child leaves breathe rise snuff light boing row ribbit hiccup heart',
  bamboo: 'snip ribbit pop plip tok right light flutter pon laugh xylo leaves whoosh creak unfold tub purr sniff dig giantstep knock sparkle rise foxhop thud bubble',
  garden: 'thud peel slap pof gate flutter breathe laugh wring pop tub light tray crow sparkle scrape wings roll foxhop whoosh pool step:water',
  finale: 'rocket wings pop gong foxhop sparkle sneeze snowfall switch',
  cablecar: 'snore knock flutter fire light sparkle pof relay whistle foxhop switch ding peel cabledoor snowfall lever clank thud whirr sweep whoosh chime boing creak pop tray freeze glass melt tok scrape crack pen sneeze xylo',
  shops: 'thud tray pof switch relay light whistle bubble bell knock snore pop sniff breathe foxhop buzz clank sweep creak tok scrape rin sparkle screw crack bump giantstep grow snowfall chime bolt whoosh gate roll boing',
  robot: 'bark letters thud tok buzz screw snowfall clank dig roll pop giantstep pof sparkle glass light whirr creak heart leaves sneeze crack pole whistle snuff flutter say:robot foxhop laugh',
  market: 'flutter fire foxhop light pof whistle bell switch cabledoor thud relay clank whirr dig screw buzz pon whoosh bark tray ornament snore snuff scorch boing sparkle clap bump chime pop snowfall rin slap heart sniff crack drum knock',
  seasons: 'foxhop creak switch pebbles flutter knock snowfall glass wings scrape sparkle sweep snore freeze crack grow dig pop leaves chime whoosh rin snip roll purr sniff pof pon',
  steles: 'pop tok pool sink creak whoosh land:snow foxhop grow gong giantstep thud flutter leaves snowfall sparkle pof boing ding land:paper hush chime pole splash row rin pon snore bell fire wings snuff quack',
  elders: 'hush clap sparkle ornament roll light fire boing scrape tok thud splash bubble melt pof knock chip ding pop pole foxhop creak snowfall laugh breathe whistle glass freeze bark split flutter heart pen cough chime plip',
  tree: 'cough clap melt unfoldstep flutter snowfall tok sneeze',
};
/** … and the signs of the kana whose note is heard there (audio.beat). */
export const KANA: Partial<Record<SceneMusic, string>> = {
  ferry: 'てがみいるあなたのきかわにつさひとふっよえめやまへうばはび',
  pools: 'あめてかみちいさりがとうはしをくだおきこのわたるべらず',
  theatre: 'はじめまうきつねいえてがみですひとやしもりゆこたさかなだらべをるよのにあそおっくわ',
  garden: 'こではきものをぬいくださにわとりがるあうひつまた',
  finale: 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをんがで',
  cablecar: 'かわつきやまちよしてがみあなたどべるれすーとらいっぷぜろんおう',
  shops: 'ぴあのさむいかめらこーひほてるよしばなとまぶつすきれどりろぼっ',
  robot: 'ろぼっとのーこはですかれるあいうえおなためらぴも',
  market: 'ちかよしてがみあなたどべるれらいとわつきやますーくりっぷぶばひさむこのけうぞだめろへんえは',
  seasons: 'ぐー',
  steles: 'かわない',
  elders: 'ひめはしないおきですねぜろまことばかにさむわんびれけーあてがみ',
  tree: 'みがて',
  letter: 'てがみいる',
};
