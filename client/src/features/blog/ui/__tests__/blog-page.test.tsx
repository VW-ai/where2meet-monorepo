import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { fixtureContent, markdownFile } from '../../__fixtures__/content-files';
import { findPage, type Catalog, type Post } from '../../lib/catalog';
import { parseCatalog } from '../../lib/parse';
import { BlogPageView } from '../blog-page';

const ORIGIN = 'https://www.where2meet.org';
const catalog = parseCatalog(fixtureContent()).catalog;

function render(path: string, from: Catalog = catalog) {
  const page = findPage(from, path.split('/'));
  if (!page) throw new Error(`Nothing is published at /blog/${path}`);
  return renderToStaticMarkup(<BlogPageView page={page} catalog={from} />)
    .replace(/ class="[^"]*"/g, '')
    .replace(/ (srcSet|sizes|decoding|style|data-nimg)="[^"]*"/g, '')
    .replaceAll('&amp;', '&')
    .replaceAll('&#x27;', "'");
}

function outline(html: string) {
  const article = html.match(/<article>(.*)<\/article>/s)?.[1] ?? '';
  return [
    ...article.matchAll(
      /<h([12])>(.*?)<\/h\1>|<figure><img alt="([^"]*)"[^>]*?src="([^"]+)"[^>]*\/><figcaption>(.*?)<\/figcaption><\/figure>|<section aria-labelledby="[^"]+"><h2 id="[^"]+">(.*?)<\/h2>|<a href="\/(?:\?[^"]*)?"><span>(.*?)<\/span>/gs
    ),
  ].map(([, level, heading, alt, src, caption, places, plan]) => {
    if (heading !== undefined) return `h${level} ${heading}`;
    if (places !== undefined) return `places: ${places}`;
    if (plan !== undefined) return `plan: ${plan}`;
    return `figure ${decodeURIComponent(src)} "${alt}" | ${caption.replace(/<[^>]+>/g, '')}`;
  });
}

function links(html: string, heading: string) {
  const section = html.match(new RegExp(`<section><h2>${heading}</h2>(.*?)</section>`, 's'))?.[1];
  return [...(section ?? '').matchAll(/<a href="([^"]+)">/g)].map(([, href]) => href);
}

function structuredData(html: string) {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    ([, json]) => JSON.parse(json)
  );
}

describe('BlogPageView', () => {
  it('renders a town post with chips, both dates, its cover and its photos and places in the body', () => {
    const html = render('new-york/midtown/quiet-places-for-a-small-team-meeting');

    expect(html).toContain(
      '<h1>Quiet places for a small team meeting in Midtown</h1><ul><li>Team meeting</li><li>Weekday lunch</li><li>Small group, 3 to 6</li><li>Inexpensive</li></ul>'
    );
    expect(html).toContain(
      '<p><a href="/about">The Where2Meet team</a><span> · Published <time dateTime="2026-10-05">October 5, 2026</time></span><span> · Updated <time dateTime="2026-10-07">October 7, 2026</time></span></p>'
    );
    expect(outline(html)).toEqual([
      'h1 Quiet places for a small team meeting in Midtown',
      'figure /_next/image?url=/blog/images/new-york-public-library-lion-midtown.jpg&w=3840&q=75 "The stone lion outside the New York Public Library\'s main branch" | The library\'s stone lion on Fifth Avenue. Photo by John Dillenbeck (CC0) via Wikimedia Commons',
      'h2 Where can a small team meet quietly in Midtown?',
      'figure /_next/image?url=/blog/images/bryant-park-from-one-vanderbilt.jpg&w=3840&q=75 "Bryant Park and the library seen from the top of One Vanderbilt" | Bryant Park from above. Photo by Larry D. Moore (CC BY 4.0, cropped) via Wikimedia Commons',
      'h2 Which places take bookings?',
      'places: Our picks in Midtown',
      'plan: Plan this with your group',
      'h2 When is Midtown quietest?',
      'figure /_next/image?url=/blog/images/grand-central-concourse-windows.jpg&w=3840&q=75 "Light through the tall windows of Grand Central\'s main concourse" | Grand Central\'s main concourse at midday. Photo by Warren LeMay (CC0) via Wikimedia Commons',
      'h2 How to do it in Where2Meet',
      'h2 Common questions',
    ]);
    expect(html).toContain(
      'Photo by Larry D. Moore (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, cropped) via <a href="https://commons.wikimedia.org/wiki/File:Bryant_Park_from_One_Vanderbilt_New_York_City_2022.jpg">Wikimedia Commons</a>'
    );
    expect(html).toContain('<h2>Plan your team meeting on Where2Meet</h2>');
    expect(links(html, 'More from the blog')).toEqual([
      '/blog/new-york/midtown/a-team-welcome-lunch-in-bryant-park',
      '/blog/new-york/group-dinner-spots-near-herald-square',
      '/blog/how-to-plan-a-team-welcome-lunch',
    ]);
  });

  it.each([
    [
      'new-york/midtown/quiet-places-for-a-small-team-meeting',
      [
        'fetchPriority="high" loading="eager" 1280x960',
        'loading="lazy" 1280x853',
        'loading="lazy" 1280x960',
      ],
    ],
    ['new-york', ['fetchPriority="high" loading="eager" 1280x853']],
    ['new-york/midtown', ['fetchPriority="high" loading="eager" 1280x960']],
  ])(
    'loads the photo on top of /blog/%s at once and first, and every other photo lazily',
    (path, images) => {
      expect(
        [...render(path).matchAll(/<img alt="[^"]*" (.*?) width="(\d+)" height="(\d+)"/g)].map(
          ([, attributes, width, height]) => `${attributes} ${width}x${height}`
        )
      ).toEqual(images);
    }
  );

  it('puts a general post’s unplaced photos and place cards after its second section, without chips', () => {
    const html = render('how-to-plan-a-team-welcome-lunch');
    expect(html).not.toContain('<h1>How to plan a team welcome lunch</h1><ul>');
    expect(outline(html).map((line) => line.split(' | ')[0])).toEqual([
      'h1 How to plan a team welcome lunch',
      'figure /_next/image?url=/blog/images/grand-central-main-concourse-new-york.jpg&w=3840&q=75 "Grand Central Terminal\'s main concourse with its clock and ticket windows"',
      'h2 Where should a team welcome lunch be?',
      'h2 How far ahead should you book a team welcome lunch?',
      'figure /_next/image?url=/blog/images/rockefeller-center-concourse.jpg&w=3840&q=75 "The underground concourse at Rockefeller Center with shops on both sides"',
      'figure /_next/image?url=/blog/images/rockefeller-center-lights-at-sunset.jpg&w=3840&q=75 "Rockefeller Center\'s towers lit up at sunset"',
      'places: Our picks',
      'plan: Plan this with your group',
      'h2 How long should the lunch take?',
      'h2 How to do it in Where2Meet',
      'h2 Common questions',
      'h2 A quick checklist',
    ]);
  });

  it('starts each plan link on a post from its occasion and slug, and a place card’s from its place', () => {
    const plans = [
      ...render('how-to-plan-a-team-welcome-lunch').matchAll(/<a href="(\/\?[^"]*)"/g),
    ].map(([, href]) => href);
    const post = '&src=how-to-plan-a-team-welcome-lunch';
    expect(plans).toEqual([
      `/?title=Team+welcome${post}`,
      `/?title=Team+welcome&place=ChIJvbGg56pZwokRp_E3JbivnLQ${post}`,
      `/?title=Team+welcome&place=ChIJC4bmgFVYwokRu5RK8aA7ikY${post}`,
      `/?title=Team+welcome&place=ChIJw2lMFL9ZwokRosAtly52YX4${post}`,
      `/?title=Team+welcome${post}`,
      `/?title=Team+welcome${post}`,
    ]);
  });

  it('links a city post to its town posts for the same occasion, and each of those back up, in the body', () => {
    const page = findPage(catalog, [
      'new-york',
      'midtown',
      'quiet-places-for-a-small-team-meeting',
    ]);
    if (page?.kind !== 'post') throw new Error('The Midtown team meeting post is missing');
    const cityMeeting: Post = {
      ...page.post,
      slug: 'team-meeting-spots-in-new-york',
      title: 'Team meeting spots in New York',
      areas: [page.post.areas[0]!],
    };
    const withCityMeeting = { ...catalog, posts: [cityMeeting, ...catalog.posts] };

    expect(
      links(render('new-york/team-meeting-spots-in-new-york', withCityMeeting), 'By area')
    ).toEqual(['/blog/new-york/midtown/quiet-places-for-a-small-team-meeting']);
    expect(
      links(
        render('new-york/midtown/quiet-places-for-a-small-team-meeting', withCityMeeting),
        'By area'
      )
    ).toEqual(['/blog/new-york/team-meeting-spots-in-new-york']);
    expect(
      render('new-york/midtown/a-team-welcome-lunch-in-bryant-park', withCityMeeting)
    ).not.toContain('By area');
  });

  it('lists a BlogPosting’s photos and breadcrumbs from Home down to a town post', () => {
    const [breadcrumbs, posting] = structuredData(
      render('new-york/midtown/a-team-welcome-lunch-in-bryant-park')
    );
    expect(
      breadcrumbs.itemListElement.map(({ name, item }: { name: string; item: string }) => [
        name,
        item,
      ])
    ).toEqual([
      ['Home', `${ORIGIN}/`],
      ['Blog', `${ORIGIN}/blog`],
      ['New York', `${ORIGIN}/blog/new-york`],
      ['Midtown', `${ORIGIN}/blog/new-york/midtown`],
      [
        'A team welcome lunch in Bryant Park',
        `${ORIGIN}/blog/new-york/midtown/a-team-welcome-lunch-in-bryant-park`,
      ],
    ]);
    expect(posting.image.map(({ contentUrl }: { contentUrl: string }) => contentUrl)).toEqual([
      `${ORIGIN}/blog/images/bryant-park-carousel-midtown.jpg`,
      `${ORIGIN}/blog/images/midtown-view-from-empire-state-building.jpg`,
      `${ORIGIN}/blog/images/seventh-avenue-times-square-north.jpg`,
    ]);
  });

  it('renders a city with its photo, intro, transit notes, posts and towns', () => {
    const html = render('new-york');
    expect(outline(html.replace(/^.*?<h1>/s, '<article><h1>') + '</article>')).toEqual(
      expect.arrayContaining([
        'h1 Where to meet in New York',
        'figure /_next/image?url=/blog/images/midtown-manhattan-skyline-new-york.jpg&w=3840&q=75 "The Midtown Manhattan skyline with the Empire State Building" | The Midtown Manhattan skyline. Photo by CommunistSquared (CC0) via Wikimedia Commons',
      ])
    );
    expect(html).toContain('<h2>Getting around</h2>');
    expect(links(html, 'Guides for New York')).toEqual([
      '/blog/new-york/midtown/a-team-welcome-lunch-in-bryant-park',
      '/blog/new-york/group-dinner-spots-near-herald-square',
      '/blog/new-york/midtown/quiet-places-for-a-small-team-meeting',
    ]);
    expect(links(html, 'Neighborhoods and towns')).toEqual(['/blog/new-york/midtown']);
    expect(html).toContain('<h2>Plan where to meet in New York</h2>');
  });

  it('names a town with "the" and "on" when its last word asks for them, and plainly otherwise', () => {
    const fixtures = fixtureContent();
    const photo = (fileName: string) => ({
      file_name: fileName,
      source_url: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${fileName}/1280px-${fileName}`,
      page_url: `https://commons.wikimedia.org/wiki/File:${fileName}`,
      width: 1280,
      height: 960,
      alt: 'Riverside Park by the Hudson',
      author: 'Phi',
      license: 'CC0',
    });
    const withUpperWestSide = parseCatalog({
      ...fixtures,
      places: [
        ...fixtures.places,
        markdownFile(
          'new-york/upper-west-side.md',
          {
            name: 'Upper West Side',
            center: { lat: 40.787, lng: -73.975 },
            updated_at: '2026-10-13',
            seo: { title: 'Where to meet on the Upper West Side', description: 'Riverside Park.' },
            image: photo('riverside-park-upper-west-side.jpg'),
          },
          'Homes between two parks.\n'
        ),
      ],
      posts: [
        ...fixtures.posts,
        markdownFile(
          'a-picnic-in-riverside-park.md',
          {
            title: 'A picnic in Riverside Park',
            description: 'Where to spread a blanket by the Hudson.',
            occasion: 'weekend-hangout',
            city: 'new-york',
            town: 'upper-west-side',
            published_at: '2026-10-13',
            updated_at: '2026-10-13',
            places: [{ place_id: 'ChIJriverside', label: 'Riverside Park', note: 'By the river.' }],
            images: [photo('riverside-park-picnic-lawn.jpg')],
          },
          '## Where to sit\n\nOn the lawn.\n'
        ),
      ],
    }).catalog;

    const town = render('new-york/upper-west-side', withUpperWestSide);
    expect(town).toContain('<h2>Guides for the Upper West Side</h2>');
    expect(town).toContain('<h2>Plan where to meet on the Upper West Side</h2>');
    expect(
      outline(render('new-york/upper-west-side/a-picnic-in-riverside-park', withUpperWestSide))
    ).toContain('places: Our picks on the Upper West Side');

    const midtown = render('new-york/midtown', withUpperWestSide);
    expect(midtown).toContain('<h2>Guides for Midtown</h2>');
    expect(midtown).toContain('<h2>Plan where to meet in Midtown</h2>');
  });
});
