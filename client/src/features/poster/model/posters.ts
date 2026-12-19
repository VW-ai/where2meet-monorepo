import type { PhotoCredit } from '@/features/blog/lib/photos';

export type FontId = 'classic' | 'serif' | 'bold' | 'fun' | 'fancy' | 'soft' | 'block';

/** Every title font. CJK titles fall back to the system font. */
export const FONTS: Record<FontId, { family: string; weight: number }> = {
  classic: { family: "Inter, 'PingFang SC', sans-serif", weight: 600 },
  serif: { family: "'Instrument Serif', serif", weight: 400 },
  bold: { family: "Anton, 'PingFang SC', sans-serif", weight: 400 },
  fun: { family: "'Bagel Fat One', 'PingFang SC', sans-serif", weight: 400 },
  fancy: { family: 'Shrikhand, serif', weight: 400 },
  soft: { family: 'Fraunces, serif', weight: 600 },
  block: { family: "'Rubik Mono One', 'PingFang SC', sans-serif", weight: 400 },
};

/** The fonts a host can choose for the title; the others only come with a poster. */
export const TITLE_FONTS = ['classic', 'serif', 'bold', 'fun', 'fancy'] as const;
export type TitleFont = (typeof TITLE_FONTS)[number];

/** Drawn in christmas-art.tsx. */
export type ChristmasArt = 'tree' | 'gift' | 'skate' | 'cookie' | 'sweater' | 'cocoa' | 'disco';

/** What the cat carries on its head. */
export type CatProp =
  | 'party'
  | 'ramen'
  | 'drinks'
  | 'hoops'
  | 'book'
  | 'coffee'
  | 'picnic'
  | ChristmasProp;

/** Only offered from December 1 to January 1, but saved plans keep them. */
export type ChristmasProp = 'santa' | 'gift' | 'tree';

export type PosterArt =
  | 'bowl'
  | 'moon'
  | 'grid'
  | 'route'
  | 'confetti'
  | 'dice'
  | ChristmasArt
  | `cat-${CatProp}`;

interface PosterBase {
  id: string;
  /** The plan it suggests, and the title a plan started from it gets. */
  name: string;
  font: FontId;
  /** Title size, in percent of the poster's width. */
  size: number;
  color: string;
  textCase?: 'uppercase' | 'lowercase';
  /** The link preview's background. Light, because its text is dark. */
  wash: string;
}

export interface PhotoPoster extends PosterBase {
  kind: 'photo';
  photo: string;
  credit: PhotoCredit;
}

export interface DrawnPoster extends PosterBase {
  kind: 'drawn';
  background: string;
  art: PosterArt;
}

export type Poster = PhotoPoster | DrawnPoster;

/** Offered only in the season. Plans keep theirs after it, so don't delete one. */
const CHRISTMAS_POSTER_LIST = [
  {
    id: 'tree',
    kind: 'drawn',
    name: 'Tree lighting',
    font: 'fancy',
    size: 14,
    color: '#ffe9b8',
    background: '#17305f',
    art: 'tree',
    wash: '#cfdcf7',
  },
  {
    id: 'santa',
    kind: 'drawn',
    name: 'Secret Santa',
    font: 'fun',
    size: 15.5,
    color: '#a8172f',
    background: '#f9bcc6',
    art: 'gift',
    wash: '#fbd3da',
  },
  {
    id: 'skate',
    kind: 'drawn',
    name: 'Ice skating',
    font: 'bold',
    size: 18,
    textCase: 'uppercase',
    color: '#16356b',
    background: '#bfe3f5',
    art: 'skate',
    wash: '#cfe9f7',
  },
  {
    id: 'cookies',
    kind: 'drawn',
    name: 'Cookie swap',
    font: 'soft',
    size: 16,
    textCase: 'lowercase',
    color: '#fff3dc',
    background: '#17594a',
    art: 'cookie',
    wash: '#cbe6da',
  },
  {
    id: 'sweater',
    kind: 'drawn',
    name: 'Ugly sweater party',
    font: 'block',
    size: 10.5,
    textCase: 'uppercase',
    color: '#fff3dc',
    background: '#c3263a',
    art: 'sweater',
    wash: '#fbd0cb',
  },
  {
    id: 'cocoa',
    kind: 'drawn',
    name: 'Hot cocoa',
    font: 'serif',
    size: 21,
    color: '#5a2316',
    background: '#f6b545',
    art: 'cocoa',
    wash: '#fde2ae',
  },
  {
    id: 'nye',
    kind: 'drawn',
    name: "New Year's Eve",
    font: 'bold',
    size: 15.5,
    textCase: 'uppercase',
    color: '#ffd76a',
    background: '#231744',
    art: 'disco',
    wash: '#dcd2f5',
  },
] as const satisfies readonly Poster[];

const POSTER_LIST = [
  {
    id: 'ramen',
    kind: 'drawn',
    name: 'Ramen night',
    font: 'bold',
    size: 19,
    textCase: 'uppercase',
    color: '#ffd23f',
    background: '#d2342c',
    art: 'bowl',
    wash: '#ffd3c4',
  },
  {
    id: 'book',
    kind: 'photo',
    name: 'Book club',
    font: 'serif',
    size: 15,
    color: '#fff',
    photo: '/home/book-club.jpg',
    credit: {
      author: 'Eden, Janine and Jim',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Union_Square_Distance_(50014229868).jpg',
      cropped: true,
    },
    wash: '#cddaf5',
  },
  {
    id: 'date',
    kind: 'drawn',
    name: 'Date night',
    font: 'soft',
    size: 17,
    textCase: 'lowercase',
    color: '#ffc1d4',
    background: '#3b1236',
    art: 'moon',
    wash: '#f7cfe2',
  },
  {
    id: 'kbbq',
    kind: 'photo',
    name: 'K-BBQ + karaoke',
    font: 'bold',
    size: 14,
    textCase: 'uppercase',
    color: '#fff',
    photo: '/home/karaoke.jpg',
    credit: {
      author: 'Ajay Suresh',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Koreatown,_Manhattan_(51877264332).jpg',
      cropped: true,
    },
    wash: '#f8d6c6',
  },
  {
    id: 'lunch',
    kind: 'drawn',
    name: 'Team lunch',
    font: 'block',
    size: 12,
    textCase: 'uppercase',
    color: '#0f3d2e',
    background: '#bfe8d2',
    art: 'grid',
    wash: '#c9efdb',
  },
  {
    id: 'run',
    kind: 'drawn',
    name: 'Run club',
    font: 'fun',
    size: 19,
    textCase: 'lowercase',
    color: '#16301b',
    background: '#d4f25c',
    art: 'route',
    wash: '#e3f79a',
  },
  {
    id: 'hoops',
    kind: 'photo',
    name: 'Pickup game',
    font: 'fun',
    size: 14,
    color: '#fff',
    photo: '/home/pickup-game.jpg',
    credit: {
      author: 'Stefano Brivio',
      license: 'CC BY 2.0',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Rucker_Park.jpg',
      cropped: true,
    },
    wash: '#d3e8c6',
  },
  {
    id: 'bday',
    kind: 'drawn',
    name: 'Birthday drinks',
    font: 'fancy',
    size: 13,
    color: '#fff4e0',
    background: '#f0631f',
    art: 'confetti',
    wash: '#ffd7a8',
  },
  {
    id: 'games',
    kind: 'drawn',
    name: 'Board games',
    font: 'block',
    size: 11,
    textCase: 'uppercase',
    color: '#fff',
    background: '#2c5fd6',
    art: 'dice',
    wash: '#cbdaff',
  },
  {
    id: 'coffee',
    kind: 'photo',
    name: 'Coffee catch-up',
    font: 'soft',
    size: 13,
    textCase: 'lowercase',
    color: '#fff',
    photo: '/home/coffee.jpg',
    credit: {
      author: 'Ypsilonatshared',
      license: 'Public domain',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Herald_Square_wts.jpg',
      cropped: true,
    },
    wash: '#eedfc9',
  },
] as const satisfies readonly Poster[];

export type PosterId = (typeof POSTER_LIST | typeof CHRISTMAS_POSTER_LIST)[number]['id'];

/** Drawn posters. The home page shows them; the create page now gives plans a cat instead. */
const POSTERS: readonly (Poster & { id: PosterId })[] = [...CHRISTMAS_POSTER_LIST, ...POSTER_LIST];

export interface CatPoster extends DrawnPoster {
  prop: CatProp;
}

function catPoster(
  prop: CatProp,
  name: string,
  font: FontId,
  size: number,
  background: string,
  wash: string
): CatPoster {
  return {
    id: `cat-${prop}`,
    kind: 'drawn',
    art: `cat-${prop}`,
    prop,
    name,
    font,
    size,
    color: '#1a161b',
    background,
    wash,
    ...(font === 'bold' && { textCase: 'uppercase' }),
  };
}

const PARTY = catPoster('party', 'Party', 'fancy', 14, '#ffc93c', '#ffeab3');

/** The create page gives every plan one of these, so a saved event can name any of them. */
export const CAT_POSTERS: readonly CatPoster[] = [
  PARTY,
  catPoster('ramen', 'Ramen night', 'bold', 18, '#ff6b4a', '#ffd5c9'),
  catPoster('drinks', 'Friday drinks', 'serif', 17, '#f7a3c0', '#fcdde8'),
  catPoster('hoops', 'Pickup game', 'bold', 18, '#ff9f43', '#ffe0bf'),
  catPoster('book', 'Book club', 'soft', 14, '#a9cdf5', '#dceafb'),
  catPoster('coffee', 'Coffee catch-up', 'fun', 14, '#e6c39c', '#f5e6d5'),
  catPoster('picnic', 'Picnic in the park', 'fun', 14, '#93d17c', '#dbf0d3'),
];

const SANTA = catPoster('santa', 'Holiday party', 'fancy', 14, '#e64553', '#ffd6da');

/** The cats the create page gives from December 1 to January 1. */
export const CHRISTMAS_CAT_POSTERS: readonly CatPoster[] = [
  SANTA,
  catPoster('gift', 'Secret Santa', 'fancy', 14, '#ff9fb2', '#ffe1e7'),
  catPoster('tree', 'Tree lighting', 'fancy', 14, '#8fd3a8', '#d9f2e2'),
];

/** Checked before the everyday words, so a Christmas dinner gets the Santa hat. */
const CHRISTMAS_WORDS: readonly [CatProp, RegExp][] = [
  ['gift', /\b(secret santa|gifts?|presents?|white elephant|swap|exchange)\b|礼物|交换/i],
  ['tree', /\b(tree|lights|lighting|rockefeller)\b|圣诞树|灯/i],
  ['santa', /\b(christmas|xmas|x-mas|holidays?|santa|new year'?s?|nye|festive)\b|圣诞|跨年|新年/i],
];

/** Checked in this order, so a birthday dinner is a birthday. */
const PLAN_WORDS: readonly [CatProp, RegExp][] = [
  ['party', /\b(birthday|bday|b-day|party)\b|生日|派对/i],
  ['coffee', /\b(coffee|caf[eé]|tea|boba|catch[- ]?up)(?![a-z])|咖啡|喝茶|奶茶|下午茶/i],
  [
    'drinks',
    /\b(drinks?|cocktails?|bars?|wine|beers?|happy hour|after work|date night)\b|喝酒|酒吧|小酌|约会/i,
  ],
  [
    'ramen',
    /\b(ramen|noodles?|dinner|lunch|brunch|breakfast|supper|food|eat|eats|hot ?pot|sushi|k?-?bbq|pho|pizza|tacos?|dumplings?|dim sum)\b|拉面|吃|饭|火锅|烧烤|聚餐|早午餐/i,
  ],
  ['hoops', /\b(basketball|hoops|pickup|b-?ball)\b|篮球|打球/i],
  ['book', /\b(books?|read|reading|study|library)\b|读书|看书|自习|图书馆/i],
  ['picnic', /\b(picnic|park|beach|hike|hiking)\b|野餐|公园|海边|爬山/i],
];

const ALL_CATS = [...CAT_POSTERS, ...CHRISTMAS_CAT_POSTERS];

/**
 * The cat that suits a plan's title. A title that says nothing special gets the party hat, or
 * the Santa hat at Christmas.
 */
export function catPosterFor(title: string, christmas = false): CatPoster {
  const words = christmas ? [...CHRISTMAS_WORDS, ...PLAN_WORDS] : PLAN_WORDS;
  const prop = words.find(([, pattern]) => pattern.test(title))?.[0];
  return ALL_CATS.find((poster) => poster.prop === prop) ?? (christmas ? SANTA : PARTY);
}

/** The poster with this ID, or undefined for one this build doesn't have. */
export function findPoster(id: string | null | undefined): Poster | undefined {
  return [...POSTERS, ...ALL_CATS].find((poster) => poster.id === id);
}

export function parseTitleFont(value: string | null | undefined): TitleFont | null {
  return TITLE_FONTS.find((font) => font === value) ?? null;
}

/** Long titles step down so they stay on the poster. */
export function titleScale(title: string): number {
  if (title.length > 60) return 0.45;
  if (title.length > 36) return 0.58;
  if (title.length > 20) return 0.75;
  return 1;
}
