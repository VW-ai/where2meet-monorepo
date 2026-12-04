/**
 * Content Metadata Types for SEO Freshness Tracking
 *
 * Tracks when content was created, updated, reviewed to ensure freshness
 * and help maintain SEO relevance over time.
 */

export type ContentType = 'article' | 'landing' | 'feature' | 'faq' | 'scenario';

export type UpdateFrequency = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type ContentStatus = 'current' | 'needs_review' | 'stale';

/**
 * Content metadata for tracking freshness and update schedules
 */
export interface ContentMetadata {
  /** ISO 8601 date when content was first published */
  publishedDate: string;

  /** ISO 8601 date when content was last modified */
  lastModified: string;

  /** ISO 8601 date when content was last reviewed for accuracy */
  lastReviewed: string;

  /** ISO 8601 date when content should be reviewed next */
  nextReviewDate: string;

  /** Type of content for categorization */
  contentType: ContentType;

  /** How often content should be reviewed/updated */
  updateFrequency: UpdateFrequency;

  /** Current status of the content */
  status: ContentStatus;

  /** Optional: Who last updated the content */
  lastUpdatedBy?: string;

  /** Optional: Notes about what was changed */
  updateNotes?: string;
}

/**
 * Helper to calculate next review date based on update frequency
 */
export function calculateNextReviewDate(
  lastReviewDate: string,
  frequency: UpdateFrequency
): string {
  const date = new Date(lastReviewDate);

  switch (frequency) {
    case 'weekly':
      date.setDate(date.getDate() + 7);
      break;
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'quarterly':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1);
      break;
  }

  return date.toISOString().split('T')[0]; // Return YYYY-MM-DD
}

/**
 * Helper to create initial content metadata
 */
export function createContentMetadata(
  contentType: ContentType,
  frequency: UpdateFrequency = 'quarterly'
): ContentMetadata {
  const today = new Date().toISOString().split('T')[0];

  return {
    publishedDate: today,
    lastModified: today,
    lastReviewed: today,
    nextReviewDate: calculateNextReviewDate(today, frequency),
    contentType,
    updateFrequency: frequency,
    status: 'current',
  };
}
