/**
 * Content Metadata Registry
 *
 * Central registry for tracking content freshness across all pages.
 * Used by content audit scripts to identify stale content.
 */

import type { ContentMetadata } from './types/content';
import { createContentMetadata } from './types/content';

/**
 * Registry of all content pages with their metadata
 */
export const CONTENT_REGISTRY: Record<string, ContentMetadata> = {
  // Homepage
  '/': createContentMetadata('landing', 'monthly'),

  // Feature pages
  '/faq': createContentMetadata('faq', 'monthly'),
  '/about': createContentMetadata('landing', 'yearly'),
  '/contact': createContentMetadata('landing', 'yearly'),

  // Scenario pages will be added here as they're created
  // Example:
  // '/scenarios/friends-group-dinner-spot': createContentMetadata('scenario', 'quarterly'),
};

/**
 * Check if content metadata needs review
 */
export function needsReview(metadata: ContentMetadata): boolean {
  const today = new Date();
  const nextReview = new Date(metadata.nextReviewDate);
  return today >= nextReview;
}

/**
 * Check if content is stale (> 6 months without update)
 */
export function isStale(metadata: ContentMetadata): boolean {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const lastModified = new Date(metadata.lastModified);
  return lastModified < sixMonthsAgo;
}
