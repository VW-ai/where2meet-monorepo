import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LandingPage from '@/app/(landing)/page';
import {
  FIXTURE_FILES,
  markdownFile,
  type FixtureFile,
} from '@/features/blog/__fixtures__/content-files';
import { findPoster } from '@/features/poster/model/posters';

const disk = vi.hoisted(() => ({ files: [] as FixtureFile[] }));
vi.mock('node:fs/promises', async (importOriginal) => {
  const { withContentFiles } = await import('@/features/blog/__fixtures__/content-files');
  return withContentFiles(await importOriginal(), () => disk.files);
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }));

const newYork = FIXTURE_FILES.find(({ path }) => path === 'src/content/places/new-york.md')!;

function cityFile(slug: string, name: string, license = 'CC0'): FixtureFile {
  return {
    path: `src/content/places/${slug}.md`,
    text: newYork.text
      .replace('name: New York', `name: ${name}`)
      .replace('title: Where to meet in New York', `title: Where to meet in ${name}`)
      .replace('file_name: midtown-manhattan-skyline-new-york.jpg', `file_name: ${slug}-sample.jpg`)
      .replace('license: CC0', `license: ${license}`),
  };
}

function cityPost(city: string, slug: string, occasion: string): FixtureFile {
  const fileName = `${slug}.jpg`;
  return {
    path: `src/content/posts/${slug}.md`,
    text: markdownFile(
      `${slug}.md`,
      {
        title: `Guide ${slug}`,
        description: `Guide ${slug}, near a station.`,
        occasion,
        city,
        town: null,
        published_at: '2026-11-01',
        updated_at: '2026-11-01',
        images: [
          {
            file_name: fileName,
            source_url: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${fileName}/1280px-${fileName}`,
            page_url: `https://commons.wikimedia.org/wiki/File:${fileName}`,
            width: 1280,
            height: 960,
            alt: `Guide ${slug}`,
            author: 'Phi',
            license: 'CC0',
          },
        ],
      },
      '## Where to go\n\nNear a station.\n'
    ).text,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-01T16:00:00Z') });
  disk.files = [...FIXTURE_FILES, cityFile('boston', 'Boston')];
});

afterEach(() => {
  vi.useRealTimers();
  disk.files = [];
});

async function renderMain() {
  const html = renderToStaticMarkup(await LandingPage())
    .replace(/ (class|style|aria-hidden|id|aria-labelledby|data-leave)="[^"]*"/g, '')
    .replace(/<svg.*?<\/svg>/gs, '')
    .replaceAll('&#x27;', "'");
  return html.match(/<main>(.*)<\/main>/s)?.[1] ?? '';
}

const text = (html: string) => html.replace(/<[^>]+>/g, '');

async function cityTiles() {
  const main = await renderMain();
  const row = main.match(/<h2>Guides by city<\/h2><ul>(.*?)<\/ul>/s)?.[1] ?? '';
  return [...row.matchAll(/<li>(.*?)<\/li>/gs)].map(([, tile]) => {
    const [, href, name] = tile.match(/<h3><a href="([^"]+)">(.*?)<\/a><\/h3>/) ?? [];
    const [occasions, credit] = [...tile.matchAll(/<p>(.*?)<\/p>/g)].map(([, line]) => text(line));
    return { href, name, photo: tile.match(/<img[^>]* alt="([^"]*)"/)?.[1], occasions, credit };
  });
}

describe('the homepage', () => {
  it('leads with the way to plan a meetup, then how it works, then the city guides', async () => {
    const main = await renderMain();
    const outline = [...main.matchAll(/<(h[123])>(.*?)<\/\1>|<a href="\/create">(.*?)<\/a>/g)];

    expect(outline.map(([, tag, heading, link]) => link ?? `${tag} ${text(heading)}`)).toEqual([
      'h1 Plan it together. Find the spot.',
      'Plan a meetup',
      // The scroll story on a wide screen, then the same two steps on a phone.
      "h2 Drop where you're coming from",
      'h2 Pick the place together',
      'Plan a meetup',
      "h2 Drop where you're coming from",
      'h2 Pick the place together',
      'Plan a meetup',
      'h2 Guides by city',
      'h3 New York',
    ]);
    expect(text(main.match(/<section>(?:(?!<section>).)*$/s)?.[0] ?? '')).toBe(
      'Guides by cityNew YorkTeam welcome · Group dinner'
    );
  });

  it('starts a plan from every poster and ticket around the headline', async () => {
    const links = [...(await renderMain()).matchAll(/href="\/create\?(poster|title)=([^"]+)"/g)];
    const values = (kind: string) => links.filter((m) => m[1] === kind).map((m) => m[2]);

    expect(values('poster').length).toBeGreaterThan(0);
    expect(values('poster').filter((id) => !findPoster(id))).toEqual([]);
    expect(new Set(values('title').map(decodeURIComponent))).toEqual(
      new Set(['Birthday dinner', 'After work', 'Pickup game'])
    );
  });

  it('shows holiday plans in December and the usual ones after New Year', async () => {
    const titles = async () =>
      [...(await renderMain()).matchAll(/href="\/create\?title=([^"]+)"/g)].map((m) =>
        decodeURIComponent(m[1])
      );

    vi.setSystemTime(new Date('2026-12-24T17:00:00Z'));
    expect(await titles()).toContain('Christmas Eve');
    vi.setSystemTime(new Date('2027-01-02T17:00:00Z'));
    expect(await titles()).not.toContain('Christmas Eve');
  });

  it("links each city that has guides, with its photo and its guides' occasions", async () => {
    expect(await cityTiles()).toEqual([
      {
        href: '/blog/new-york',
        name: 'New York',
        photo: 'The Midtown Manhattan skyline with the Empire State Building',
        occasions: 'Team welcome · Group dinner',
        credit: undefined,
      },
    ]);
  });

  it('credits a photo whose license asks for a credit', async () => {
    disk.files = [
      ...FIXTURE_FILES,
      cityFile('boston', 'Boston', 'CC BY 4.0'),
      cityPost('boston', 'team-meeting-boston', 'team-meeting'),
    ];

    expect((await cityTiles()).map(({ name, credit }) => [name, credit])).toEqual([
      ['New York', undefined],
      ['Boston', 'Photo by CommunistSquared (CC BY 4.0, cropped) via Wikimedia Commons'],
    ]);
  });

  it('puts the city with the most guides first and names its two most common occasions', async () => {
    const guides = { 'team-meeting': 3, 'group-dinner': 2, 'date-night': 1 };
    disk.files.push(
      ...Object.entries(guides).flatMap(([occasion, count]) =>
        Array.from({ length: count }, (_, index) =>
          cityPost('boston', `${occasion}-${index}-boston`, occasion)
        )
      )
    );

    expect((await cityTiles()).map(({ name, occasions }) => `${name} | ${occasions}`)).toEqual([
      'Boston | Team meeting · Group dinner',
      'New York | Team welcome · Group dinner',
    ]);
  });

  it('leaves out a city that has no photo', async () => {
    const boston = cityFile('boston', 'Boston');
    disk.files = [
      ...FIXTURE_FILES,
      { ...boston, text: boston.text.replace(/image:\n(?: {2}.*\n)+/, '') },
      cityPost('boston', 'team-meeting-boston', 'team-meeting'),
    ];

    expect((await cityTiles()).map(({ name }) => name)).toEqual(['New York']);
  });

  it('shows five cities at most', async () => {
    const more = { austin: 'Austin', chicago: 'Chicago', denver: 'Denver', seattle: 'Seattle' };
    disk.files.push(
      cityPost('boston', 'team-meeting-boston', 'team-meeting'),
      ...Object.entries(more).flatMap(([slug, name]) => [
        cityFile(slug, name),
        cityPost(slug, `team-meeting-${slug}`, 'team-meeting'),
      ])
    );

    expect((await cityTiles()).map(({ name }) => name)).toEqual([
      'New York',
      'Austin',
      'Boston',
      'Chicago',
      'Denver',
    ]);
  });
});
