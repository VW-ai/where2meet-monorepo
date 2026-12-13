/** Wikimedia asks every client to name itself and give a way to reach its operator. */
export const USER_AGENT =
  'Where2Meet/1.0 (https://www.where2meet.org/contact; victorzhang0218@gmail.com)';

/** CC BY asks us to credit the author, link the license and say when we cropped the photo. */
export const LICENSES = {
  CC0: { url: 'https://creativecommons.org/publicdomain/zero/1.0/', attribution: false },
  'Public domain': { url: null, attribution: false },
  'CC BY 2.0': { url: 'https://creativecommons.org/licenses/by/2.0/', attribution: true },
  'CC BY 3.0': { url: 'https://creativecommons.org/licenses/by/3.0/', attribution: true },
  'CC BY 4.0': { url: 'https://creativecommons.org/licenses/by/4.0/', attribution: true },
} as const satisfies Record<string, { url: string | null; attribution: boolean }>;

export type License = keyof typeof LICENSES;

export function isLicense(value: unknown): value is License {
  return typeof value === 'string' && Object.hasOwn(LICENSES, value);
}

export interface PhotoCredit {
  author: string;
  license: License;
  pageUrl: string;
  cropped: boolean;
}

export interface Photo {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  credit: PhotoCredit;
}

/**
 * Smaller WebP copies the build writes beside each photo, so pages never call Vercel's image
 * optimizer, whose Hobby quota answers 402 once spent and leaves the photo blank.
 */
export const PHOTO_WIDTHS = [640, 960] as const;

export function sizedPhotoPath(path: string, width: number): string {
  return path.replace(/\.jpg$/, `-${width}w.webp`);
}

/** The widths the build writes a WebP copy at: those narrower than the photo. */
export function sizedWidths({ width }: { width: number }): number[] {
  return PHOTO_WIDTHS.filter((size) => size < width);
}

/** Every copy of the photo for an <img> srcset, the full-size JPEG last. */
export function photoSrcSet(photo: Photo): string {
  return [
    ...sizedWidths(photo).map((size) => `${sizedPhotoPath(photo.src, size)} ${size}w`),
    `${photo.src} ${photo.width}w`,
  ].join(', ');
}

/** The JPEG and its WebP copies, as named in public/blog/images. */
export function photoFileNames(image: CommonsImage): string[] {
  return [
    image.fileName,
    ...sizedWidths(image).map((size) => sizedPhotoPath(image.fileName, size)),
  ];
}

export interface CommonsImage extends Photo {
  fileName: string;
  sourceUrl: string;
}

/** The author and license, as printed on a cover and given as the photo's copyright notice. */
export function creditLine({ credit }: Photo): string {
  return `${credit.author}, ${credit.license}`;
}

/** The cover crops every photo to fill its card, so a CC BY credit there always says so. */
export function coverCredit(photo: Photo): string {
  const line = creditLine(photo);
  return LICENSES[photo.credit.license].attribution ? `${line}, cropped` : line;
}

export function showsCrop({ license, cropped }: PhotoCredit): boolean {
  return cropped && LICENSES[license].attribution;
}
