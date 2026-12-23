/** Mineral pigments of the mountain, by season. One place to retune every plant. */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const PAL = {
  bark: '#7d5441', barkDark: '#5a3d36', barkGrey: '#8a7a6c', cherryBark: '#6a4640', cedarBark: '#8a5140',
  pine: ['#3f8a6e', '#2f7461', '#579b74'], cedar: ['#3b7a5c', '#2f6a55', '#4d8a62'],
  bamboo: ['#7fae6a', '#6a9c60', '#93bb74'], bambooLeaf: ['#5c9a62', '#4a8a5c', '#7fb06c'], willow: ['#8fb56a', '#79a45f', '#a8c47c'],
  maple: { spring: ['#a9c46c', '#8fb35c', '#c4d48a'], summer: ['#5f9a5c', '#4c8955', '#7cae68'], autumn: ['#b93a22', '#cf4c28', '#dd612f', '#e67c35', '#ee9a41', '#f3b552'], winter: [] },
  gold: { spring: ['#b4cb74', '#9cbb64', '#cbd98e'], summer: ['#6fa35c', '#5a9254', '#89b46a'], autumn: ['#d97c2c', '#e59434', '#ecab41', '#f0bd52', '#f4cd6b', '#f7dc8d'], winter: [] },
  cherry: ['#f4c3c8', '#f8d6d6', '#fbe7e2', '#eeb0ba'], plum: ['#d8465a', '#e4687a', '#f3a7ad'], plumWhite: ['#fbf3ea', '#f7e6e0', '#fdf8f0'],
  fruit: ['#e8762c', '#dc5f24', '#f09038'],
  rock: ['#a7a294', '#b8b2a2', '#97968c'], rockDark: '#7c7d78', moss: ['#6f9a56', '#5c8a52', '#8cae62'],
  grass: { spring: ['#8fbe5c', '#a8cc70'], summer: ['#5f9c58', '#76ac60'], autumn: ['#c7a24a', '#a89a4c', '#d9b65c'], winter: ['#b9a886', '#a3987e'] },
  plume: '#f2dfb4', reed: '#8a9a52',
  paddy: { spring: '#a9cdd2', summer: '#7fb765', autumn: '#e6b84e', winter: '#cbb98e' }, bank: { spring: '#8fb06a', summer: '#6f9c5c', autumn: '#a9a05c', winter: '#a79a7c' },
  mount: ['#35598c', '#2b4a78'], mountFoot: '#5f9a90', ridge: ['#6f9aa6', '#88adb2', '#a6c2c0'], snow: '#f7f6f2', cloud: '#fbf5e6',
  water: '#3f7fb0', waterDeep: '#2b61ab', fall: '#eef3ee', ice: '#cfe2ea',
} as const;
