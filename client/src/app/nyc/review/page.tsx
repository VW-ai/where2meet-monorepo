import type { Metadata } from 'next';
import { ReviewQueue } from '@/features/nyc-map/ui/review-queue';

export const metadata: Metadata = {
  title: 'Review place suggestions',
  robots: { index: false, follow: false },
};

export default function NycReviewPage() {
  return <ReviewQueue />;
}
