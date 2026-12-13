import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { StructuredData } from '@/components/seo/structured-data';
import {
  citiesWithPosts,
  inArea,
  pagePath,
  postPath,
  type Post,
} from '@/features/blog/lib/catalog';
import { loadCatalog } from '@/features/blog/lib/source';
import { CITY_ABBREVIATIONS, type Guide } from '@/features/blog/lib/guide-search';
import { GuideFinder } from '@/features/blog/ui/guide-finder';
import { NewYorkStories, newYorkStories } from '@/features/blog/ui/new-york-stories';
import { JournalHeader } from '@/features/blog/ui/plan-cta';
import { PostCard } from '@/features/blog/ui/post-card';
import styles from '@/features/blog/ui/journal.module.css';
import { createMetadata } from '@/lib/seo/metadata';
import { generateBreadcrumbSchema } from '@/lib/seo/structured-data';

export const metadata: Metadata = createMetadata({
  title: 'City guides for making plans with friends',
  description:
    'Find a table, a court or a good place to start a Saturday. Local guides to meeting up in Boston, New York, Chicago, San Francisco and Los Angeles.',
  canonical: '/blog',
  robots: { index: true, follow: true },
});

// Pass only searchable strings and destinations to the browser, never the article bodies.
function searchEntry(post: Post): Guide {
  const area = post.areas
    .toReversed()
    .map((a) => a.name)
    .join(', ');
  return {
    href: postPath(post),
    title: post.title,
    area,
    terms: [
      post.occasion.label,
      post.mainKeyword,
      post.description,
      ...post.places.map((place) => place.label),
    ].join(' '),
  };
}

export default async function BlogIndexPage() {
  const catalog = await loadCatalog();
  const cities = citiesWithPosts(catalog);
  const stories = newYorkStories(catalog.posts);
  const featured = new Set(stories.map(({ href }) => href));
  const general = catalog.posts.filter(({ areas }) => areas.length === 0);
  const shelves = [
    ...cities.map(({ city, posts }) => ({
      heading: `Newest guides ${inArea(city)}`,
      posts: posts.filter((post) => !featured.has(postPath(post))).slice(0, 3),
      more: {
        href: pagePath({ kind: 'area', city, town: null }),
        label: `See all guides ${inArea(city)}`,
      },
    })),
    ...(general.length > 0 ? [{ heading: 'Guides for any city', posts: general, more: null }] : []),
  ].filter((shelf) => shelf.posts.length);

  return (
    <>
      <StructuredData
        data={generateBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ])}
      />
      <JournalHeader />
      <main>
        <div className={styles.directory}>
          <h1>
            City <em>guides.</em>
          </h1>
          {catalog.posts.length > 0 && <GuideFinder guides={catalog.posts.map(searchEntry)} />}
        </div>
        {cities.length > 0 && (
          <section className={styles.cities}>
            <h2 className="sr-only">Guides by city</h2>
            <ul>
              {cities.map(({ city }) => (
                <li key={city.slug}>
                  <Link href={pagePath({ kind: 'area', city, town: null })}>
                    {CITY_ABBREVIATIONS.has(city.name) ? (
                      <>
                        <span className={styles.cityName}>{city.name}</span>
                        <span className={styles.shortName} aria-hidden>
                          {CITY_ABBREVIATIONS.get(city.name)}
                        </span>
                      </>
                    ) : (
                      city.name
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <NewYorkStories stories={stories} />
        {shelves.map((shelf, shelfIndex) => (
          <section key={shelf.heading} className={styles.shelf}>
            <h2>{shelf.heading}</h2>
            <ul>
              {shelf.posts.map((post, index) => (
                <li key={postPath(post)}>
                  <PostCard
                    post={post}
                    aboveFold={!stories.length && shelfIndex === 0 && index === 0}
                  />
                </li>
              ))}
            </ul>
            {shelf.more && (
              <Link href={shelf.more.href} className={styles.seeAll}>
                {shelf.more.label} <ArrowUpRight size={16} aria-hidden />
              </Link>
            )}
          </section>
        ))}
      </main>
    </>
  );
}
