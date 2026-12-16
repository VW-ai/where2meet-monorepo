import type { Metadata } from 'next';
import { CreateView } from '@/features/landing/ui/create-view';
import { createMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = createMetadata({
  title: 'Plan a Meetup',
  canonical: '/create',
  robots: { index: false, follow: true },
});

export default function CreatePage() {
  return <CreateView />;
}
