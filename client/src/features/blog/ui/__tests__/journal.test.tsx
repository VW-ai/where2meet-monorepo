import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { fixtureContent } from '../../__fixtures__/content-files';
import { postPath, type Post } from '../../lib/catalog';
import { parseCatalog } from '../../lib/parse';
import { BlogPageView } from '../blog-page';
import { NewYorkStories, newYorkStories } from '../new-york-stories';

const catalog = parseCatalog(fixtureContent()).catalog;
const article: Post = {
  ...catalog.posts[0],
  slug: 'how-to-pick-a-restaurant-for-a-group-dinner',
  markdown: [
    'Ask for a **head count**.',
    '## Dinner downtown',
    ':::places',
    'Reservations from the menu.',
    '### If a friend comes late',
    'Keep a chair free.',
  ].join('\n\n'),
  places: ['Pizzeria', 'Food hall', 'Deli', 'Ferry café'].map((label, index) => ({
    placeId: `ChIJvbGg56pZwokRp_E3JbivnL${index}`,
    label,
    note: `Walk ${index + 1} blocks.`,
  })),
};
const story = renderToStaticMarkup(
  <BlogPageView page={{ kind: 'post', post: article }} catalog={catalog} />
)
  .replace(/ class="[^"]*"/g, '')
  .replaceAll('&amp;', '&');

describe('reading a guide', () => {
  it('lifts just the opening paragraph above the cover, keeping later advice outside Sources', () => {
    const lead = 'Ask for a <strong>head count</strong>.';
    expect(story.split(lead)).toHaveLength(2);
    expect(story.indexOf(lead)).toBeLessThan(story.indexOf('<figure>'));
    expect(story).toContain(
      '<details><summary>Sources</summary><p>Reservations from the menu.</p></details>'
    );
    expect(story.indexOf('Reservations from the menu.')).toBeLessThan(
      story.indexOf('<h3>If a friend comes late</h3>')
    );
    expect(story).not.toContain(':::places');
  });

  it('includes every pick and map in the HTML with just the first three expanded', () => {
    expect(story).toContain('href="#places"');
    const picks = story.split('id="places">')[1].split('</section>')[0];
    const [first, more] = picks.split('<details>');
    expect(first.match(/<li>/g)).toHaveLength(3);
    expect(more).toContain('See all 4 places');
    expect(more).toContain('<ol start="4">');
    expect(more).toContain('<h3>Ferry café</h3>');
    const links = Array.from(
      picks.matchAll(/href="([^"]+)"/g),
      ([, url]) => new URL(url, 'https://example.com')
    );
    expect(links).toHaveLength(article.places.length * 2);
    article.places.forEach(({ placeId, label }, i) => {
      const [plan, map] = links.slice(i * 2);
      expect(plan.searchParams.get('place')).toBe(placeId);
      expect(plan.searchParams.get('src')).toBe(article.slug);
      expect(map.searchParams.get('query_place_id')).toBe(placeId);
      expect(map.searchParams.get('query')).toBe(label);
    });
  });

  it('uses a published New York cover and its credit, and omits unavailable stories', () => {
    expect(newYorkStories([])).toEqual([]);
    expect(newYorkStories([{ ...article, areas: [] }])).toEqual([]);
    const stories = newYorkStories([article]);
    expect(stories).toHaveLength(1);
    expect(stories[0]).toMatchObject({ href: postPath(article), photo: article.images[0] });
    const home = renderToStaticMarkup(<NewYorkStories stories={stories} home />);
    expect(home).toContain('href="/blog"');
    expect(home).toContain('Photo by');
    expect(home).toContain('Wikimedia Commons');
    expect(renderToStaticMarkup(<NewYorkStories stories={[]} />)).toBe('');
  });
});
