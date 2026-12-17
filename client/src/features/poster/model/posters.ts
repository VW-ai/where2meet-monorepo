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

/** What the cat carries on its head. */
export type CatProp = 'party' | 'ramen' | 'drinks' | 'hoops' | 'book' | 'coffee' | 'picnic';

export type PosterArt = 'bowl' | 'moon' | 'grid' | 'route' | 'confetti' | 'dice' | `cat-${CatProp}`;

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

export type PosterId = (typeof POSTER_LIST)[number]['id'];

export const POSTERS: readonly (Poster & { id: PosterId })[] = POSTER_LIST;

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

/** The cat that suits a plan's title. A title that says nothing special gets the party hat. */
export function catPosterFor(title: string): CatPoster {
  const prop = PLAN_WORDS.find(([, words]) => words.test(title))?.[0];
  return CAT_POSTERS.find((poster) => poster.prop === prop) ?? PARTY;
}

/** The poster with this ID, or undefined for one this build doesn't have. */
export function findPoster(id: string | null | undefined): Poster | undefined {
  return [...POSTERS, ...CAT_POSTERS].find((poster) => poster.id === id);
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
