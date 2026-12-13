import { Fragment } from 'react';
import Markdown from 'react-markdown';
import Link from 'next/link';
import { layoutBody } from '../lib/body';
import type { CuratedPlace } from '../lib/catalog';
import type { CommonsImage } from '../lib/photos';
import { planHref, type PlanSeed } from '@/features/landing/model/plan-seed';
import { CuratedPlaces } from './curated-places';
import { PhotoFigure } from './photo-figure';
import { PlanLink } from './plan-cta';
import styles from './journal.module.css';

const ALLOWED_ELEMENTS = ['p', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'h2', 'h3'];

function safeUrl(url: string): string | undefined {
  return url.startsWith('https://') || /^\/(?!\/)/.test(url) ? url : undefined;
}

export function PostMarkdown({ source, seed }: { source: string; seed?: PlanSeed }) {
  return (
    <Markdown
      allowedElements={ALLOWED_ELEMENTS}
      unwrapDisallowed
      skipHtml
      urlTransform={safeUrl}
      components={{
        a: ({ href, children }) => {
          if (!href) return <>{children}</>;
          if (!href.startsWith('/')) return <a href={href}>{children}</a>;
          return <Link href={href === '/' && seed ? planHref(seed) : href}>{children}</Link>;
        },
      }}
    >
      {source}
    </Markdown>
  );
}

export function MarkdownBody({
  markdown,
  images,
  places,
  placesTitle,
  seed,
}: {
  markdown: string;
  images: readonly CommonsImage[];
  places: readonly CuratedPlace[];
  placesTitle: string;
  seed: PlanSeed;
}) {
  const blocks = layoutBody(markdown, images, places.length > 0);
  return blocks.map((block, index) => {
    if (block.kind === 'photo') {
      return <PhotoFigure key={index} photo={block.image} sizes="(min-width: 860px) 800px, 94vw" />;
    }
    if (block.kind === 'places') {
      return (
        <div key={index} className={styles.picks} id="places">
          <CuratedPlaces title={placesTitle} places={places} seed={seed} />
        </div>
      );
    }
    if (block.kind === 'plan') {
      return <PlanLink key={index} label="Plan this with your group" seed={seed} />;
    }
    // The contract puts one sourcing paragraph directly after :::places.
    // Keep it accessible even when photos or later sections follow in this block.
    if (blocks[index - 1]?.kind === 'places' && !block.source.startsWith('#')) {
      const [note, ...rest] = block.source.split(/\n\s*\n/);
      return (
        <Fragment key={index}>
          <details className={styles.sources}>
            <summary>Sources</summary>
            <PostMarkdown source={note} seed={seed} />
          </details>
          {rest.length > 0 && <PostMarkdown source={rest.join('\n\n')} seed={seed} />}
        </Fragment>
      );
    }
    return <PostMarkdown key={index} source={block.source} seed={seed} />;
  });
}
