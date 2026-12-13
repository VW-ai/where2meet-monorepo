import Image from 'next/image';
import Link from 'next/link';
import { BLOG_AUTHOR, postPath, type Post } from '../lib/catalog';
import { CreditLine, photoLoading } from './photo-figure';
import styles from './journal.module.css';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

function DateTime({ date }: { date: string }) {
  return <time dateTime={date}>{dateFormat.format(new Date(date))}</time>;
}

export function Byline({ post }: { post: Post }) {
  return (
    <p className={styles.byline}>
      <Link href="/about">{BLOG_AUTHOR}</Link>
      <span className={styles.published}>
        {' '}
        · Published <DateTime date={post.publishedAt} />
      </span>
      <span>
        {' '}
        · Updated <DateTime date={post.updatedAt} />
      </span>
    </p>
  );
}

export function PostCard({ post, aboveFold = false }: { post: Post; aboveFold?: boolean }) {
  const [photo] = post.images;
  return (
    <article className={styles.storyCard}>
      <Image
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        sizes="(min-width: 1120px) 350px, (min-width: 760px) 31vw, (min-width: 540px) 46vw, 100vw"
        {...photoLoading(aboveFold)}
      />
      <div>
        <h3>
          <Link href={postPath(post)}>{post.title}</Link>
        </h3>
        <p className={styles.deck}>{post.description}</p>
        <p className={styles.credit}>
          <CreditLine credit={{ ...photo.credit, cropped: true }} />
        </p>
      </div>
    </article>
  );
}
