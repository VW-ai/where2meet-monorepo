import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Info } from 'lucide-react';
import { postPath, type Post } from '../lib/catalog';
import { CreditLine, photoLoading } from './photo-figure';
import styles from './stories.module.css';

// A hand-edited front page. The titles used by search and by the articles stay descriptive.
const edition = [
  {
    slug: 'how-to-pick-a-restaurant-for-a-group-dinner',
    title: 'Six, maybe',
    accent: 'eight.',
    subject: 'Group dinner',
    area: 'Lower Manhattan',
    caption: 'Where to book dinner downtown when the head count keeps changing.',
  },
  {
    slug: 'pickup-basketball-new-york',
    title: 'Who’s got',
    accent: 'next?',
    subject: 'Pickup basketball',
    area: 'New York City',
    caption: 'Seven New York courts, and where to go if the first one is full.',
  },
  {
    slug: 'how-to-plan-a-weekend-hangout-with-friends',
    title: 'Which',
    accent: 'entrance?',
    subject: 'Museum day',
    area: 'Upper West Side',
    caption: 'A Saturday on the Upper West Side, from a cookie to a dinosaur.',
  },
];

export function newYorkStories(posts: readonly Post[]) {
  return edition.flatMap((item) => {
    const post = posts.find((p) => p.slug === item.slug && p.areas[0]?.slug === 'new-york');
    if (!post) return [];
    const [photo] = post.images;
    return [{ ...item, photo, href: postPath(post), article: post.title }];
  });
}

export function NewYorkStories({
  stories,
  home = false,
}: {
  stories: ReturnType<typeof newYorkStories>;
  home?: boolean;
}) {
  if (!stories.length) return null;
  return (
    <section
      aria-labelledby="new-york-edition"
      data-leave="0"
      className={home ? styles.home : styles.edition}
    >
      <div className={styles.head}>
        <h2 id="new-york-edition">
          Out in <em>New York.</em>
        </h2>
        <Link href={home ? '/blog' : '/blog/new-york'}>
          {home ? 'All city guides' : 'All New York guides'} <ArrowUpRight size={16} aria-hidden />
        </Link>
      </div>
      <ul className={styles.stories}>
        {stories.map(({ href, article, title, accent, caption, subject, area, photo }, i) => (
          <li key={href}>
            <Link className={styles.story} href={href}>
              <span className={styles.photo}>
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  sizes={
                    home
                      ? '(min-width: 760px) 345px, 82vw'
                      : i === 0
                        ? '(min-width: 960px) 600px, 100vw'
                        : '(min-width: 640px) 190px, 33vw'
                  }
                  {...photoLoading(!home && i === 0)}
                />
              </span>
              <div className={styles.copy}>
                <span className={styles.label}>
                  {subject} · {area}
                </span>
                <h3>
                  {title} <em>{accent}</em>
                </h3>
                {!home && <span className={styles.caption}>{caption}</span>}
                <span className="sr-only">{article}</span>
              </div>
            </Link>
            <details className={styles.credit}>
              <summary aria-label={`Photo credit for ${article}`}>
                <Info aria-hidden size={16} />
              </summary>
              <p>
                <CreditLine credit={{ ...photo.credit, cropped: true }} />
              </p>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
