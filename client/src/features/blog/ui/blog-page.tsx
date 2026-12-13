import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { StructuredData } from '@/components/seo/structured-data';
import {
  areaPosts,
  areaWithArticle,
  byAreaPosts,
  inArea,
  pagePath,
  pageTrail,
  postChips,
  postPath,
  relatedPosts,
  type AreaPage,
  type BlogPage,
  type Catalog,
  type Crumb,
  type Post,
} from '../lib/catalog';
import { offersFor } from '../lib/affiliate';
import {
  generateBlogPostingSchema,
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from '@/lib/seo/structured-data';
import { AffiliatePicks } from './affiliate-picks';
import { PhotoFigure } from './photo-figure';
import { JournalHeader, PlanCta } from './plan-cta';
import { Byline } from './post-card';
import { MarkdownBody, PostMarkdown } from './post-markdown';
import styles from './journal.module.css';

function articleSeed(post: Post) {
  return { title: post.occasion.label, src: post.slug };
}

export function BlogPageView({ page, catalog }: { page: BlogPage; catalog: Catalog }) {
  const trail = pageTrail(page);
  return (
    <>
      <StructuredData data={generateBreadcrumbSchema([{ name: 'Home', path: '/' }, ...trail])} />
      <JournalHeader seed={page.kind === 'post' ? articleSeed(page.post) : undefined} />
      <main>
        <Breadcrumbs trail={trail} />
        {page.kind === 'post' ? (
          <PostView post={page.post} catalog={catalog} />
        ) : (
          <AreaView page={page} catalog={catalog} />
        )}
      </main>
    </>
  );
}

function PostView({ post, catalog }: { post: Post; catalog: Catalog }) {
  const related = relatedPosts(catalog, post);
  const byArea = byAreaPosts(catalog, post);
  const seed = articleSeed(post);
  // Move only an opening paragraph above the cover. A leading heading, list,
  // photo or place marker still belongs to the Markdown layout.
  const source = post.markdown.trim();
  const first = source.split(/\n\s*\n/, 1)[0];
  const lead = /^(?:#|!\[|:::|[-+*] |\d+\. )/m.test(first) ? '' : first;
  return (
    <>
      <StructuredData
        data={generateBlogPostingSchema({
          title: post.title,
          description: post.description,
          path: postPath(post),
          publishedAt: post.publishedAt,
          updatedAt: post.updatedAt,
          images: post.images,
        })}
      />
      <article className={styles.story}>
        <header className={styles.headline}>
          <h1>{post.title}</h1>
          {post.areas.length > 0 && (
            <ul className={styles.tags}>
              {postChips(post).map((term) => (
                <li key={term.key}>{term.label}</li>
              ))}
            </ul>
          )}
          <Byline post={post} />
          {lead && (
            <div className={styles.lead}>
              <PostMarkdown source={lead} seed={seed} />
            </div>
          )}
          {post.places.length > 0 && (
            <a href="#places" className={styles.jump}>
              Jump to {post.places.length} places <ArrowDown size={16} aria-hidden />
            </a>
          )}
        </header>
        <PhotoFigure
          photo={post.images[0]}
          aboveFold
          sizes="(min-width: 954px) 900px, 94vw"
          className={styles.cover}
        />
        <div className={styles.reading}>
          <MarkdownBody
            markdown={source.slice(lead.length).trimStart()}
            images={post.images}
            places={post.places}
            placesTitle={post.placesTitle}
            seed={seed}
          />
        </div>
        <GuideList heading="By area" posts={byArea} />
      </article>
      <AffiliatePicks post={post.slug} offers={offersFor(post.slug)} />
      <PlanCta
        heading={`Plan your ${post.occasion.label.toLowerCase()} on Where2Meet`}
        seed={seed}
      />
      <GuideList heading="More from the blog" posts={related} />
    </>
  );
}

function AreaView({ page, catalog }: { page: AreaPage; catalog: Catalog }) {
  const area = page.town ?? page.city;
  const posts = areaPosts(catalog, page);
  const towns = page.town ? [] : [...page.city.towns.values()];
  return (
    <>
      <StructuredData data={generateCollectionPageSchema(catalog, page)} />
      <div className={styles.area}>
        <div>
          <h1>{area.seo.title}</h1>
          {area.intro && (
            <div className={styles.intro}>
              <PostMarkdown source={area.intro} />
            </div>
          )}
          {posts.length > 0 && (
            <a className={styles.jump} href="#guides">
              {posts.length} {posts.length === 1 ? 'guide' : 'guides'}{' '}
              <ArrowDown size={16} aria-hidden />
            </a>
          )}
        </div>
        {area.image && (
          <PhotoFigure
            photo={area.image}
            sizes="(min-width: 1120px) 500px, (min-width: 820px) 45vw, 94vw"
            aboveFold
          />
        )}
      </div>
      {towns.length > 0 && (
        <section className={styles.towns}>
          <h2>Neighborhoods and towns</h2>
          <ul>
            {towns.map((town) => (
              <li key={town.slug}>
                <Link href={pagePath({ kind: 'area', city: page.city, town })}>
                  {town.name}
                  <ArrowUpRight size={15} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div id="guides">
        <GuideList heading={`Guides for ${areaWithArticle(area)}`} posts={posts} />
      </div>
      {area.transitNotes && (
        <section className={styles.transit}>
          <h2>Getting around</h2>
          <div className={styles.intro}>
            <PostMarkdown source={area.transitNotes} />
          </div>
        </section>
      )}
      <PlanCta heading={`Plan where to meet ${inArea(area)}`} />
    </>
  );
}

function GuideList({ heading, posts }: { heading: string; posts: readonly Post[] }) {
  if (!posts.length) return null;
  return (
    <section className={styles.list}>
      <h2>{heading}</h2>
      <ul>
        {posts.map((post) => (
          <li key={postPath(post)}>
            <Link href={postPath(post)}>
              <div>
                <span>
                  {[post.areas.at(-1)?.name, post.occasion.label].filter(Boolean).join(' · ')}
                </span>
                <h3>{post.title}</h3>
              </div>
              <ArrowUpRight size={19} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className={styles.crumbs}>
      <ol>
        {trail.map((crumb, index) => (
          <li key={crumb.path} className={index === trail.length - 1 ? 'sr-only' : undefined}>
            {index < trail.length - 1 ? (
              <Link href={crumb.path}>{index === 0 ? 'City guides' : crumb.name}</Link>
            ) : (
              <span aria-current="page">{crumb.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
