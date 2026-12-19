import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { offersFor, type Offer } from '../../lib/affiliate';
import { AffiliatePicks } from '../affiliate-picks';

const offer = (href: string | null): Offer => ({
  partner: 'viator',
  title: 'Evening tours',
  blurb: 'A night tour.',
  target: 'https://www.viator.com/New-York-City/d687',
  href,
});

describe('AffiliatePicks', () => {
  it('shows only offers that have a tracked link', () => {
    const offers = { post: [offer(null), offer('https://example.test/tracked')] };
    expect(offersFor('post', offers).map(({ href }) => href)).toEqual([
      'https://example.test/tracked',
    ]);
    expect(offersFor('other', offers)).toEqual([]);
  });

  it('renders nothing until a post has a tracked link', () => {
    expect(renderToStaticMarkup(<AffiliatePicks post="post" offers={[]} />)).toBe('');
  });

  it('marks partner links as sponsored and discloses the commission', () => {
    const html = renderToStaticMarkup(
      <AffiliatePicks
        post="post"
        offers={offersFor('post', { post: [offer('https://example.test/t')] })}
      />
    );
    expect(html).toContain(
      'href="https://example.test/t" target="_blank" rel="sponsored noopener noreferrer"'
    );
    expect(html).toContain('Where2Meet may earn a commission');
  });
});
