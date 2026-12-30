import { expect, it } from 'vitest';
import { defaultTitle } from '@/shared/lib/meetup-title';

it('keeps the title within the 100 characters the server accepts for a long account name', () => {
  const title = defaultTitle('A'.repeat(255), new Date('2026-09-30T16:00:00Z'), 'en');
  expect(title.length).toBeLessThanOrEqual(100);
  expect(title).toMatch(/^A+’s meetup · /);
});
