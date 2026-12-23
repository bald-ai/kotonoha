/**
 * PALETTES — the game's paint box. Use these names instead of making up hex values; docs/ART.md says which place uses which.
 * Colours are pigments on warm paper: what you write is what a named thing looks like in full light. Before it is named only its DARKNESS counts:
 * below a luminance of about 0.45 a surface takes grey ink, above it stays bare paper. So darkness is a drawing decision.
 */
export const INK = {
  /** Fresh sumi: warm black. */ sumi: '#1b191d', /** Washed-out ink. */ grey: '#8b8680', /** Bare paper. */ paper: '#fbf7ed', /** The one red that is never lost. */ scarf: '#d3141a',
  /** Leaf for the one accent on things that can be used. */ gold: '#e0b050', /** Dark stone for signs: gold or bare-paper strokes on it reach 4.5:1 in every state. */ slate: '#4a4d52',
} as const;

/** Mineral pigments. The whole game is painted with these; each act takes a handful. */
export const PIGMENT = {
  vermilion: '#df6138', vermilionDeep: '#b5452a', bengara: '#8c3b2a', maple: '#cf4c28', mapleDeep: '#b93a22', persimmon: '#e67c35', amber: '#f0a93f', ginkgo: '#f3c65a',
  malachite: '#4f9d7e', malachitePale: '#9dc79c', pine: '#2f7d68', moss: '#74b088', willow: '#a9bf6a', bamboo: '#7fae7a',
  azurite: '#33538a', azuriteDeep: '#295499', azuritePale: '#8fb0d2', stream: '#3f74b8', indigo: '#27406e', lapis: '#24357a', mist: '#dfe6ea',
  goldLeaf: '#e3b653', straw: '#e2b765', rice: '#eac05c', ochre: '#dba14a', earth: '#c99a63', clay: '#cdb183', sand: '#ead9b4',
  stone: '#d6d0bf', stoneDeep: '#a59f90', slate: '#6d7479', bark: '#7a4f3a', barkDeep: '#5a3a2c', wood: '#b0784a', woodDeep: '#7c5236', roof: '#4d6f86',
  plum: '#e9a6b4', cherry: '#f6cdd3', peony: '#c65a78', wisteria: '#a99acb', gentian: '#3a5fae', skin: '#f9dfc2', gofun: '#fbf7ee', lantern: '#ffd98c', ember: '#ff9e45', magenta: '#c0468a',
} as const;
const P = PIGMENT;

/** One palette per place: big calm masses first, then the accent. `ground` and `far` carry the picture, `accent` marks the goal, `spare` is used once. */
export interface Palette { ground: string; ground2: string; mass: string; mass2: string; far: string; built: string; built2: string; water: string; accent: string; spare: string }
export const PALETTE = {
  // Prologue: indigo snow, amber windows
  prologue: { ground: P.gofun, ground2: P.mist, mass: P.pine, mass2: P.barkDeep, far: P.azurite, built: P.woodDeep, built2: P.roof, water: P.indigo, accent: P.ember, spare: P.vermilion },
  // Act I, Stone: vermilion, moss, gold
  trailhead: { ground: P.sand, ground2: P.moss, mass: P.pine, mass2: P.maple, far: P.azuriteDeep, built: P.vermilion, built2: P.stone, water: P.stream, accent: P.goldLeaf, spare: P.gentian },
  sunMoon: { ground: P.sand, ground2: P.malachitePale, mass: P.pine, mass2: P.ginkgo, far: P.azuritePale, built: P.stone, built2: P.vermilionDeep, water: P.azurite, accent: P.goldLeaf, spare: P.persimmon },
  grove: { ground: P.moss, ground2: P.clay, mass: P.maple, mass2: P.persimmon, far: P.malachitePale, built: P.wood, built2: P.stone, water: P.stream, accent: P.ginkgo, spare: P.indigo },
  terraces: { ground: P.rice, ground2: P.malachitePale, mass: P.willow, mass2: P.amber, far: P.azuritePale, built: P.straw, built2: P.earth, water: P.azuritePale, accent: P.vermilion, spare: P.gentian },
  gate: { ground: P.stone, ground2: P.moss, mass: P.barkDeep, mass2: P.mapleDeep, far: P.azurite, built: P.bengara, built2: P.stoneDeep, water: P.indigo, accent: P.goldLeaf, spare: P.vermilion },
  // Act II, River: moonlit indigo, teal, willow
  ferry: { ground: P.malachitePale, ground2: P.sand, mass: P.willow, mass2: P.pine, far: P.azuritePale, built: P.wood, built2: P.straw, water: P.azurite, accent: P.lantern, spare: P.vermilion },
  echoPools: { ground: P.moss, ground2: P.slate, mass: P.pine, mass2: P.bamboo, far: P.azurite, built: P.stone, built2: P.wood, water: P.lapis, accent: P.wisteria, spare: P.plum },
  theatre: { ground: P.sand, ground2: P.willow, mass: P.willow, mass2: P.bamboo, far: P.azuritePale, built: P.vermilionDeep, built2: P.wood, water: P.stream, accent: P.goldLeaf, spare: P.peony },
  garden: { ground: P.malachitePale, ground2: P.sand, mass: P.bamboo, mass2: P.willow, far: P.mist, built: P.gofun, built2: P.roof, water: P.azuritePale, accent: P.vermilion, spare: P.ginkgo },
  // Act III, Lantern: navy, amber, a little magenta, snow
  cableCar: { ground: P.gofun, ground2: P.slate, mass: P.pine, mass2: P.barkDeep, far: P.indigo, built: P.vermilionDeep, built2: P.woodDeep, water: P.lapis, accent: P.ember, spare: P.magenta },
  shops: { ground: P.gofun, ground2: P.stoneDeep, mass: P.woodDeep, mass2: P.roof, far: P.indigo, built: P.wood, built2: P.bengara, water: P.lapis, accent: P.lantern, spare: P.magenta },
  robot: { ground: P.gofun, ground2: P.slate, mass: P.woodDeep, mass2: P.slate, far: P.lapis, built: P.bengara, built2: P.stoneDeep, water: P.indigo, accent: P.ember, spare: P.azuritePale },
  market: { ground: P.gofun, ground2: P.mist, mass: P.pine, mass2: P.bengara, far: P.indigo, built: P.vermilion, built2: P.wood, water: P.lapis, accent: P.lantern, spare: P.magenta },
  // Act IV, Summit: snow and dawn, all pigments come back one by one
  seasons: { ground: P.gofun, ground2: P.moss, mass: P.cherry, mass2: P.maple, far: P.azuritePale, built: P.stone, built2: P.wood, water: P.azuritePale, accent: P.goldLeaf, spare: P.plum },
  steles: { ground: P.gofun, ground2: P.mist, mass: P.pine, mass2: P.slate, far: P.azuritePale, built: P.slate, built2: P.stone, water: P.stream, accent: P.goldLeaf, spare: P.vermilion },
  elders: { ground: P.gofun, ground2: P.sand, mass: P.barkDeep, mass2: P.pine, far: P.plum, built: P.stone, built2: P.straw, water: P.azuritePale, accent: P.persimmon, spare: P.indigo },
  tree: { ground: P.gofun, ground2: P.mist, mass: P.barkDeep, mass2: P.ginkgo, far: P.cherry, built: P.stone, built2: P.wood, water: P.azuritePale, accent: P.goldLeaf, spare: P.vermilion },
} satisfies Record<string, Palette>;
export type PlaceName = keyof typeof PALETTE;

/** Leaves of one tree run through these from its shaded foot to its lit crown. */
export const CROWN = {
  maple: ['#b93a22', '#cf4c28', '#dd612f', '#e67c35', '#ee9a41', '#f3b552'], ginkgo: ['#d99a34', '#e5ae41', '#f0bd52', '#f4cd6b', '#f7dc8d'], pine: ['#24604f', '#2f7d68', '#4f9d7e', '#66ad86'],
  cherry: ['#dd94a4', '#eab0bb', '#f3c6cd', '#f9dce0'], willow: ['#7e9a4e', '#95ae5a', '#a9bf6a', '#c2d184'], summer: ['#2f7d5a', '#4a9468', '#6aab76', '#93c389'], bamboo: ['#4f8a5e', '#6a9f6c', '#7fae7a', '#a2c48f'],
} as const;
