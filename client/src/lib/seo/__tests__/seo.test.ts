import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SITE_CONFIG,
  buildPageTitle,
  createArticleMetadata,
  createMeetingPageMetadata,
  createMetadata,
  toAbsoluteUrl,
} from '@/lib/seo/metadata';
import {
  generateBlogPostingSchema,
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
  generateOrganizationSchema,
  generateWebApplicationSchema,
} from '@/lib/seo/structured-data';
import {
  FIXTURE_FILES,
  fixtureContent,
  markdownFile,
  type FixtureFile,
} from '@/features/blog/__fixtures__/content-files';
import { postPath } from '@/features/blog/lib/catalog';
import { parseCatalog } from '@/features/blog/lib/parse';
import { buildLlmsTxt } from '@/lib/seo/llms-txt';
import { STATIC_PAGES } from '@/lib/seo/site-pages';
import { GET as getLlmsTxt } from '@/app/llms.txt/route';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';
import nextConfig from '../../../../next.config.js';

const disk = vi.hoisted(() => ({ files: [] as FixtureFile[] }));
vi.mock('node:fs/promises', async (importOriginal) => {
  const { withContentFiles } = await import('@/features/blog/__fixtures__/content-files');
  return withContentFiles(await importOriginal(), () => disk.files);
});

const CANONICAL_ORIGIN = 'https://www.where2meet.org';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const IMAGES = `${CANONICAL_ORIGIN}/blog/images`;

async function llmsTxt() {
  return (await getLlmsTxt()).text();
}

function linksIn(text: string) {
  return [...text.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map((match) => match[1]);
}

afterEach(() => {
  disk.files = [];
});

/** Strip Next.js metadata union types by round-tripping through JSON. */
function asJson<T>(value: unknown): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

describe('SITE_CONFIG', () => {
  it('uses the canonical www host', () => {
    expect(SITE_CONFIG.url).toBe(CANONICAL_ORIGIN);
  });

  it('keeps the default description within the snippet window', () => {
    expect(SITE_CONFIG.description.length).toBeGreaterThanOrEqual(120);
    expect(SITE_CONFIG.description.length).toBeLessThanOrEqual(160);
  });

  it('resolves relative paths against the www host', () => {
    expect(toAbsoluteUrl('/faq')).toBe(`${CANONICAL_ORIGIN}/faq`);
    expect(toAbsoluteUrl('https://example.com/x')).toBe('https://example.com/x');
  });
});

describe('createMetadata', () => {
  it('appends the site name exactly once', () => {
    const metadata = createMetadata({ title: 'FAQ' });
    expect(metadata.title).toBe('FAQ | Where2Meet');
    expect(String(metadata.title).match(/Where2Meet/g)).toHaveLength(1);
  });

  it('falls back to the default title without a suffix', () => {
    expect(buildPageTitle()).toBe(SITE_CONFIG.defaultTitle);
    expect(createMetadata().title).toBe(SITE_CONFIG.defaultTitle);
  });

  it('does not emit a keywords meta tag', () => {
    expect(createMetadata({ title: 'Anything' })).not.toHaveProperty('keywords');
  });

  it('emits canonical and Open Graph URLs on the www host', () => {
    const metadata = asJson<{
      alternates: { canonical: string };
      openGraph: { url: string };
    }>(createMetadata({ title: 'FAQ', canonical: '/faq' }));

    expect(metadata.alternates.canonical).toBe(`${CANONICAL_ORIGIN}/faq`);
    expect(metadata.openGraph.url).toBe(`${CANONICAL_ORIGIN}/faq`);
  });

  it('links the site share image by default', () => {
    const metadata = asJson<{ openGraph: { images: unknown[] } }>(createMetadata({ title: 'FAQ' }));
    expect(metadata.openGraph.images).toEqual([
      {
        url: '/opengraph-image',
        alt: 'Where2Meet: Plan where to meet, together',
        width: 1200,
        height: 630,
      },
    ]);
  });

  it('builds article metadata with its own share image and dates', () => {
    const metadata = asJson<{
      title: string;
      alternates: { canonical: string };
      openGraph: { type: string; publishedTime: string; modifiedTime: string; images: unknown[] };
    }>(
      createArticleMetadata({
        title: 'A post',
        description: 'About a post',
        canonical: '/blog/a-post',
        image: { url: '/blog/a-post/cover.png', alt: 'The cover' },
        publishedTime: '2026-10-04',
        modifiedTime: '2026-10-05',
      })
    );
    expect(metadata.title).toBe('A post | Where2Meet');
    expect(metadata.alternates.canonical).toBe(`${CANONICAL_ORIGIN}/blog/a-post`);
    expect(metadata.openGraph).toMatchObject({
      type: 'article',
      publishedTime: '2026-10-04',
      modifiedTime: '2026-10-05',
      images: [{ url: '/blog/a-post/cover.png', alt: 'The cover', width: 1200, height: 630 }],
    });
  });

  it('marks meeting pages noindex but follow', () => {
    const metadata = asJson<{ robots: { index: boolean; follow: boolean } }>(
      createMeetingPageMetadata({ title: 'Team lunch', description: 'Vote on a spot' })
    );
    expect(metadata.robots).toMatchObject({ index: false, follow: true });
  });
});

describe('sitemap', () => {
  it('lists every public page once, and /blog undated before anything is published', async () => {
    const entries = await sitemap();
    expect(entries.map(({ url, lastModified, images }) => [url, lastModified, images])).toEqual([
      [CANONICAL_ORIGIN, '2026-12-16', undefined],
      [`${CANONICAL_ORIGIN}/faq`, '2026-10-19', undefined],
      [`${CANONICAL_ORIGIN}/about`, '2026-11-16', undefined],
      [`${CANONICAL_ORIGIN}/contact`, '2026-10-21', undefined],
      [`${CANONICAL_ORIGIN}/developers`, '2026-12-08', undefined],
      [`${CANONICAL_ORIGIN}/privacy`, '2026-11-05', undefined],
      [`${CANONICAL_ORIGIN}/blog`, undefined, undefined],
    ]);
  });

  it('lists every post, city and town at its /blog URL with its update date and its photos, a hub dated by its newest post', async () => {
    disk.files = [...FIXTURE_FILES];
    const blogEntries = (await sitemap()).filter((entry) =>
      entry.url.startsWith(`${CANONICAL_ORIGIN}/blog`)
    );
    expect(
      blogEntries.map(({ url, lastModified, images }) => [
        url.slice(CANONICAL_ORIGIN.length),
        lastModified,
        images?.map((image) => image.replace(CANONICAL_ORIGIN, '')),
      ])
    ).toEqual([
      ['/blog', '2026-10-08', undefined],
      [
        '/blog/new-york/midtown/a-team-welcome-lunch-in-bryant-park',
        '2026-10-08',
        [
          '/blog/images/bryant-park-carousel-midtown.jpg',
          '/blog/images/midtown-view-from-empire-state-building.jpg',
          '/blog/images/seventh-avenue-times-square-north.jpg',
        ],
      ],
      [
        '/blog/how-to-plan-a-team-welcome-lunch',
        '2026-10-08',
        [
          '/blog/images/grand-central-main-concourse-new-york.jpg',
          '/blog/images/rockefeller-center-concourse.jpg',
          '/blog/images/rockefeller-center-lights-at-sunset.jpg',
        ],
      ],
      [
        '/blog/new-york/group-dinner-spots-near-herald-square',
        '2026-10-07',
        [
          '/blog/images/herald-square-plaza-new-york.jpg',
          '/blog/images/times-square-crowds-new-york.jpg',
          '/blog/images/hot-dog-stand-times-square.jpg',
        ],
      ],
      [
        '/blog/new-york/midtown/quiet-places-for-a-small-team-meeting',
        '2026-10-07',
        [
          '/blog/images/new-york-public-library-lion-midtown.jpg',
          '/blog/images/bryant-park-from-one-vanderbilt.jpg',
          '/blog/images/grand-central-concourse-windows.jpg',
        ],
      ],
      ['/blog/new-york', '2026-10-08', ['/blog/images/midtown-manhattan-skyline-new-york.jpg']],
      ['/blog/new-york/midtown', '2026-10-08', ['/blog/images/bryant-park-lawn-midtown.jpg']],
    ]);
  });

  it("dates the home page by the day a city it links got its first guide, not by the city's later guides", async () => {
    const redated = (slug: string, date: string) => (file: FixtureFile) =>
      file.path.endsWith(`/${slug}.md`)
        ? { ...file, text: file.text.replace(/(published_at|updated_at): \S+/g, `$1: ${date}`) }
        : file;
    disk.files = FIXTURE_FILES.map(redated('quiet-places-for-a-small-team-meeting', '2027-01-01'))
      .map(redated('group-dinner-spots-near-herald-square', '2027-01-10'))
      .map(redated('a-team-welcome-lunch-in-bryant-park', '2027-01-10'));
    const home = (await sitemap()).find(({ url }) => url === CANONICAL_ORIGIN);
    expect(home?.lastModified).toBe('2027-01-01');
  });

  it('lists the place pages and leaves out /blog/content.json, which is data', async () => {
    disk.files = [...FIXTURE_FILES];
    const urls = (await sitemap()).map(({ url }) => url);
    expect(
      [`${CANONICAL_ORIGIN}/blog/new-york`, `${CANONICAL_ORIGIN}/blog/content.json`].map((url) =>
        urls.includes(url)
      )
    ).toEqual([true, false]);
  });

  it('uses fixed ISO content dates for lastModified, never the build time', async () => {
    disk.files = [...FIXTURE_FILES];
    const entries = await sitemap();
    for (const entry of entries) {
      expect(typeof entry.lastModified).toBe('string');
      expect(entry.lastModified).toMatch(ISO_DATE);
    }
    expect(await sitemap()).toEqual(entries);
  });

  it('never exposes meeting, dashboard or auth pages', async () => {
    disk.files = [...FIXTURE_FILES];
    for (const entry of await sitemap()) {
      expect(entry.url).not.toMatch(/\/(meet|dashboard|auth|api)\b/);
    }
  });
});

describe('robots', () => {
  const config = robots();
  const rules = Array.isArray(config.rules) ? config.rules : [config.rules];

  it('points to the sitemap on the www host', () => {
    expect(config.sitemap).toBe(`${CANONICAL_ORIGIN}/sitemap.xml`);
  });

  it('has a wildcard rule plus explicit AI retrieval bot rules', () => {
    const agents = rules.flatMap((rule) => rule.userAgent ?? []);
    expect(agents).toContain('*');
    expect(agents).toEqual(
      expect.arrayContaining(['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'PerplexityBot'])
    );
  });

  it('blocks private routes and the debug pages, but not meeting pages', () => {
    for (const rule of rules) {
      expect(rule.allow).toBe('/');
      expect(rule.disallow).toEqual(
        expect.arrayContaining([
          '/dashboard',
          '/auth/',
          '/api/',
          '/debug-claim-tokens.html',
          '/clear-invalid-tokens.html',
        ])
      );
      // Meeting pages carry a noindex meta tag; crawlers must be able to fetch it.
      expect(rule.disallow).not.toContain('/meet');
    }
  });
});

describe('structured data', () => {
  it('uses www URLs in the Organization schema', () => {
    const organization = generateOrganizationSchema();
    expect(organization.url).toBe(CANONICAL_ORIGIN);
    expect(organization.logo).toBe(`${CANONICAL_ORIGIN}/logo.png`);
  });

  it('links the Organization to its official profiles', () => {
    expect(generateOrganizationSchema().sameAs).toEqual([
      'https://www.producthunt.com/products/where2meet-2',
      'https://www.indiehackers.com/product/where2meet',
      'https://www.saashub.com/where2meet',
      'https://alternativeto.net/software/where2meet/about/',
    ]);
  });

  it('describes a post as a BlogPosting with each photo as a credited, licensed ImageObject', () => {
    const catalog = parseCatalog(fixtureContent()).catalog;
    const post = catalog.posts.find(
      ({ slug }) => slug === 'group-dinner-spots-near-herald-square'
    )!;
    expect(
      generateBlogPostingSchema({
        title: post.title,
        description: post.description,
        path: postPath(post),
        publishedAt: post.publishedAt,
        updatedAt: post.updatedAt,
        images: post.images.slice(0, 2),
      })
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': `${CANONICAL_ORIGIN}/blog/new-york/group-dinner-spots-near-herald-square#article`,
      headline: 'Group dinner spots near Herald Square',
      description:
        'Sample post: group dinner spots near Herald Square that a big group can reach on one train, with tips on booking and getting home late.',
      image: [
        {
          '@type': 'ImageObject',
          contentUrl: `${IMAGES}/herald-square-plaza-new-york.jpg`,
          width: { '@type': 'QuantitativeValue', value: 1280, unitCode: 'E37' },
          height: { '@type': 'QuantitativeValue', value: 960, unitCode: 'E37' },
          caption: "Herald Square's plaza",
          creditText: 'Ypsilonatshared',
          creator: { '@type': 'Person', name: 'Ypsilonatshared' },
          copyrightNotice: 'Ypsilonatshared, Public domain',
          acquireLicensePage: 'https://commons.wikimedia.org/wiki/File:Herald_Square_wts.jpg',
        },
        {
          '@type': 'ImageObject',
          contentUrl: `${IMAGES}/times-square-crowds-new-york.jpg`,
          width: { '@type': 'QuantitativeValue', value: 1280, unitCode: 'E37' },
          height: { '@type': 'QuantitativeValue', value: 854, unitCode: 'E37' },
          caption: 'Times Square, a few blocks north',
          creditText: 'Larry D. Moore',
          creator: { '@type': 'Person', name: 'Larry D. Moore' },
          copyrightNotice: 'Larry D. Moore, CC BY 4.0',
          license: 'https://creativecommons.org/licenses/by/4.0/',
          acquireLicensePage:
            'https://commons.wikimedia.org/wiki/File:Times_Square_New_York_May_2022.jpg',
        },
      ],
      datePublished: '2026-10-06',
      dateModified: '2026-10-07',
      author: { '@id': `${CANONICAL_ORIGIN}/#organization` },
      publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
      isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `${CANONICAL_ORIGIN}/blog/new-york/group-dinner-spots-near-herald-square`,
      },
    });
  });

  it("lists a city page's posts, its towns' included, as its guide cards do, dated like its sitemap entry", () => {
    const catalog = parseCatalog(fixtureContent()).catalog;
    const city = catalog.cities.get('new-york')!;
    expect(generateCollectionPageSchema(catalog, { kind: 'area', city, town: null })).toEqual({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${CANONICAL_ORIGIN}/blog/new-york`,
      url: `${CANONICAL_ORIGIN}/blog/new-york`,
      name: city.seo.title,
      description: city.seo.description,
      dateModified: '2026-10-08',
      isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            url: `${CANONICAL_ORIGIN}/blog/new-york/midtown/a-team-welcome-lunch-in-bryant-park`,
            name: 'A team welcome lunch in Bryant Park',
          },
          {
            '@type': 'ListItem',
            position: 2,
            url: `${CANONICAL_ORIGIN}/blog/new-york/group-dinner-spots-near-herald-square`,
            name: 'Group dinner spots near Herald Square',
          },
          {
            '@type': 'ListItem',
            position: 3,
            url: `${CANONICAL_ORIGIN}/blog/new-york/midtown/quiet-places-for-a-small-team-meeting`,
            name: 'Quiet places for a small team meeting in Midtown',
          },
        ],
      },
    });
  });

  it('leaves the list out of a city page with no posts yet', () => {
    const places = FIXTURE_FILES.filter(({ path }) => !path.includes('/posts/'));
    const catalog = parseCatalog(fixtureContent(places)).catalog;
    const city = catalog.cities.get('new-york')!;
    expect(
      generateCollectionPageSchema(catalog, { kind: 'area', city, town: null })
    ).not.toHaveProperty('mainEntity');
  });

  it('numbers breadcrumbs from 1 with absolute www URLs', () => {
    expect(
      generateBreadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
      ])
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${CANONICAL_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${CANONICAL_ORIGIN}/blog` },
      ],
    });
  });

  it('describes a free web application without fabricated ratings', () => {
    const app = asJson<{ offers: { price: string }; aggregateRating?: unknown }>(
      generateWebApplicationSchema()
    );
    expect(app.offers.price).toBe('0');
    expect(app).not.toHaveProperty('aggregateRating');
  });
});

describe('next.config redirects and headers', () => {
  it('sends non-canonical hosts to www and keeps the retired-page redirects', async () => {
    const redirects = await nextConfig.redirects();
    for (const host of ['where2meet.org', 'where2meet-steel.vercel.app']) {
      expect(redirects).toContainEqual({
        source: '/:path*',
        has: [{ type: 'host', value: host }],
        destination: `${CANONICAL_ORIGIN}/:path*`,
        permanent: true,
      });
    }
    expect(redirects).toContainEqual({
      source: '/how-it-works',
      destination: '/',
      permanent: true,
    });
    for (const source of ['/scenarios', '/scenarios/:slug']) {
      expect(redirects).toContainEqual({ source, destination: '/blog', permanent: true });
    }
  });

  it('sends the date night scenario to the date post, ahead of the other scenarios', async () => {
    const scenarios = (await nextConfig.redirects()).filter(({ source }) =>
      source.startsWith('/scenarios/')
    );
    expect(scenarios.map(({ source, destination }) => [source, destination])).toEqual([
      [
        '/scenarios/date-night-equal-distance',
        '/blog/new-york/union-square/how-to-pick-a-date-spot',
      ],
      ['/scenarios/:slug', '/blog'],
    ]);
  });

  it('moves /where-to-meet and every path under it to the same path under /blog for good', async () => {
    const redirects = await nextConfig.redirects();
    expect(redirects.filter(({ source }) => source.startsWith('/where-to-meet'))).toEqual([
      { source: '/where-to-meet', destination: '/blog', permanent: true },
      { source: '/where-to-meet/:path*', destination: '/blog/:path*', permanent: true },
    ]);
  });

  it('moves the four original posts and their covers to their New York towns for good', async () => {
    const redirects = await nextConfig.redirects();
    expect(redirects.filter(({ source }) => source.startsWith('/blog/how-to-'))).toEqual([
      {
        source: '/blog/how-to-choose-a-team-meeting-location',
        destination: '/blog/new-york/midtown/how-to-choose-a-team-meeting-location',
        permanent: true,
      },
      {
        source: '/blog/how-to-choose-a-team-meeting-location/cover.png',
        destination: '/blog/new-york/midtown/how-to-choose-a-team-meeting-location/cover.png',
        permanent: true,
      },
      {
        source: '/blog/how-to-pick-a-restaurant-for-a-group-dinner',
        destination: '/blog/new-york/lower-manhattan/how-to-pick-a-restaurant-for-a-group-dinner',
        permanent: true,
      },
      {
        source: '/blog/how-to-pick-a-restaurant-for-a-group-dinner/cover.png',
        destination:
          '/blog/new-york/lower-manhattan/how-to-pick-a-restaurant-for-a-group-dinner/cover.png',
        permanent: true,
      },
      {
        source: '/blog/how-to-pick-a-date-spot',
        destination: '/blog/new-york/union-square/how-to-pick-a-date-spot',
        permanent: true,
      },
      {
        source: '/blog/how-to-pick-a-date-spot/cover.png',
        destination: '/blog/new-york/union-square/how-to-pick-a-date-spot/cover.png',
        permanent: true,
      },
      {
        source: '/blog/how-to-plan-a-weekend-hangout-with-friends',
        destination: '/blog/new-york/upper-west-side/how-to-plan-a-weekend-hangout-with-friends',
        permanent: true,
      },
      {
        source: '/blog/how-to-plan-a-weekend-hangout-with-friends/cover.png',
        destination:
          '/blog/new-york/upper-west-side/how-to-plan-a-weekend-hangout-with-friends/cover.png',
        permanent: true,
      },
    ]);
  });

  it('marks the debug pages noindex', async () => {
    const headers = await nextConfig.headers();
    for (const source of ['/debug-claim-tokens.html', '/clear-invalid-tokens.html']) {
      expect(headers).toContainEqual({
        source,
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      });
    }
  });
});

describe('llms.txt', () => {
  const pageUrls = STATIC_PAGES.map((page) =>
    page.path === '/' ? `${CANONICAL_ORIGIN}/` : `${CANONICAL_ORIGIN}${page.path}`
  );
  const sitePages = [...pageUrls.slice(0, 2), `${CANONICAL_ORIGIN}/blog`, ...pageUrls.slice(2)];

  it('is served as UTF-8 plain text', async () => {
    expect((await getLlmsTxt()).headers.get('content-type')).toBe('text/plain; charset=utf-8');
  });

  it('links every site page, then each city with its places and posts newest first, then posts with no city', async () => {
    disk.files = [...FIXTURE_FILES];
    const text = await llmsTxt();
    expect(text.match(/^## .+/gm)).toEqual([
      '## Pages',
      '## New York',
      '## More guides',
      '## Optional',
    ]);
    expect(linksIn(text)).toEqual([
      ...sitePages,
      `${CANONICAL_ORIGIN}/blog/new-york`,
      `${CANONICAL_ORIGIN}/blog/new-york/midtown`,
      `${CANONICAL_ORIGIN}/blog/new-york/midtown/a-team-welcome-lunch-in-bryant-park`,
      `${CANONICAL_ORIGIN}/blog/new-york/group-dinner-spots-near-herald-square`,
      `${CANONICAL_ORIGIN}/blog/new-york/midtown/quiet-places-for-a-small-team-meeting`,
      `${CANONICAL_ORIGIN}/blog/how-to-plan-a-team-welcome-lunch`,
      `${CANONICAL_ORIGIN}/sitemap.xml`,
    ]);
  });

  it('links the place pages and leaves out /blog/content.json, which is data', async () => {
    disk.files = [...FIXTURE_FILES];
    const links = linksIn(await llmsTxt());
    expect(
      [`${CANONICAL_ORIGIN}/blog/new-york`, `${CANONICAL_ORIGIN}/blog/content.json`].map((url) =>
        links.includes(url)
      )
    ).toEqual([true, false]);
  });

  it('links a post and a place with their descriptions', async () => {
    disk.files = [...FIXTURE_FILES];
    const lines = (await llmsTxt()).split('\n');
    expect(lines.filter((line) => /herald-square|new-york\)/.test(line))).toEqual([
      `- [Where to meet in New York](${CANONICAL_ORIGIN}/blog/new-york): Sample page: places in New York that work for groups, from team lunches to group dinners, plus how to get around by subway.`,
      `- [Group dinner spots near Herald Square](${CANONICAL_ORIGIN}/blog/new-york/group-dinner-spots-near-herald-square): Sample post: group dinner spots near Herald Square that a big group can reach on one train, with tips on booking and getting home late.`,
    ]);
  });

  it('links only the site pages, with no empty sections, before anything is published', async () => {
    const text = await llmsTxt();
    expect(text.match(/^## .+/gm)).toEqual(['## Pages', '## Optional']);
    expect(linksIn(text)).toEqual([...sitePages, `${CANONICAL_ORIGIN}/sitemap.xml`]);
  });

  it('keeps place copy on one list line with its link intact', () => {
    const testville = markdownFile(
      'testville.md',
      {
        name: 'Testville',
        region: 'TV',
        country: 'US',
        center: { lat: 42.36, lng: -71.06 },
        updated_at: '2026-10-05',
        seo: { title: 'Where to meet [beta]', description: 'Two lines\nof copy.' },
      },
      'Hello\n'
    );
    const { catalog } = parseCatalog({ ...fixtureContent([]), places: [testville] });
    expect(buildLlmsTxt(catalog)).toContain(
      `- [Where to meet \\[beta\\]](${CANONICAL_ORIGIN}/blog/testville): Two lines of copy.\n`
    );
  });
});

describe('positioning copy', () => {
  it('never calls the spot fair or says "meet in the middle"', async () => {
    disk.files = [...FIXTURE_FILES];
    for (const text of [
      SITE_CONFIG.defaultTitle,
      SITE_CONFIG.description,
      SITE_CONFIG.tagline,
      SITE_CONFIG.pitch,
      await llmsTxt(),
      ...FIXTURE_FILES.map(({ text }) => text),
    ]) {
      expect(text).not.toMatch(/\bfair/i);
      expect(text).not.toMatch(/meet in the middle/i);
    }
  });
});
