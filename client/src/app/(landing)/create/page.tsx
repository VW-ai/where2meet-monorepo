import type { Metadata } from 'next';
import { CreateView } from '@/features/landing/ui/create-view';
import { isChristmas } from '@/features/landing/model/season';
import { createMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = createMetadata({
  title: 'Plan a Meetup',
  canonical: '/create',
  robots: { index: false, follow: true },
});

/** Rebuilt hourly, so the holiday posters come and go without a deploy. */
export const revalidate = 3600;

export default function CreatePage() {
  return <CreateView christmas={isChristmas(new Date())} />;
}
