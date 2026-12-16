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

export type PosterArt = 'bowl' | 'moon' | 'grid' | 'route' | 'confetti' | 'dice';

interface PosterBase {
  id: string;
  /** The plan it suggests, and the title a plan started from it gets. */
  name: string;
  font: FontId;
  /** Title size, in percent of the poster's width. */
  size: number;
  color: string;
  textCase?: 'uppercase' | 'lowercase';
  /** The create page's background while this poster is chosen. */
  theme: string;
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
    theme: '#7a1a16',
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
    theme: '#1d2433',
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
    theme: '#2a0d27',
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
    theme: '#2b1a22',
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
    theme: '#123d30',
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
    theme: '#26401a',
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
    theme: '#1e2a1f',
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
    theme: '#7a2c0b',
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
    theme: '#14306f',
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
    theme: '#2a2520',
  },
] as const satisfies readonly Poster[];

export type PosterId = (typeof POSTER_LIST)[number]['id'];

export const POSTERS: readonly (Poster & { id: PosterId })[] = POSTER_LIST;

export const DEFAULT_POSTER = POSTERS[0];

/** The poster with this ID, or undefined for one this build doesn't have. */
export function findPoster(id: string | null | undefined) {
  return POSTERS.find((poster) => poster.id === id);
}

export function parseTitleFont(value: string | null | undefined): TitleFont | null {
  return TITLE_FONTS.find((font) => font === value) ?? null;
}
