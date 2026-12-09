export type ChangeFrequency =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never';

export interface StaticPageEntry {
  /** Path relative to the site root ('/' for the home page) */
  path: string;
  /**
   * ISO 8601 date (YYYY-MM-DD) of the last CONTENT change to the page.
   * Hand-maintained on purpose: a build-time `new Date()` would tell search
   * engines every page changed on every deploy, which they learn to ignore.
   */
  lastModified: string;
  changeFrequency: ChangeFrequency;
  priority: number;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type IsoDate = `${number}-${number}-${number}`;

export function isIsoDate(value: string): value is IsoDate {
  return ISO_DATE_PATTERN.test(value) && !Number.isNaN(Date.parse(value));
}

/** Fails at module load so a typo breaks the build instead of shipping a bad lastmod. */
export function assertIsoDate<T extends string>(value: T, label: string): T {
  if (!isIsoDate(value)) {
    throw new Error(`${label} must be an ISO date (YYYY-MM-DD), received "${value}"`);
  }
  return value;
}

// Update `lastModified` when a page's content changes. The home page's is its own copy;
// the sitemap dates it later when it starts linking a city (`homeUpdatedAt` in app/sitemap.ts).
const pages: StaticPageEntry[] = [
  { path: '/', lastModified: '2026-11-25', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/faq', lastModified: '2026-10-19', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/about', lastModified: '2026-11-16', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/contact', lastModified: '2026-10-21', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/developers', lastModified: '2026-12-08', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/privacy', lastModified: '2026-11-05', changeFrequency: 'yearly', priority: 0.3 },
];

/**
 * Public marketing pages that belong in the sitemap.
 *
 * Meeting pages (/meet/[id]) are intentionally excluded because they are
 * user-generated, noindex, and would expose private event IDs.
 */
export const STATIC_PAGES: readonly StaticPageEntry[] = pages.map((entry) => ({
  ...entry,
  lastModified: assertIsoDate(entry.lastModified, `STATIC_PAGES[${entry.path}].lastModified`),
}));
