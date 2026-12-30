import type { AddressLookup } from '@/shared/ui/address-autocomplete';
import type { LocateResult } from '@/shared/ui/location-field';
import { captureEvent } from './posthog';

/**
 * Custom event tracking helpers. Each event goes to Google Analytics 4 and PostHog.
 *
 * Usage:
 * ```typescript
 * import { analyticsEvents } from '@/lib/analytics/events'
 *
 * // Track event creation
 * analyticsEvents.createEvent(eventId)
 * ```
 */

// Extend Window interface for gtag
declare global {
  interface Window {
    gtag?: (command: string, targetId: string | Date, config?: Record<string, unknown>) => void;
  }
}

/**
 * Track a custom event in Google Analytics and PostHog
 */
export function trackEvent(eventName: string, parameters?: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  window.gtag?.('event', eventName, parameters);
  captureEvent(eventName, parameters);
}

/** Where a share started, when it was one of the invite nudges. */
export type ShareSource = 'prompt' | 'tutorial';

export type CreateBlockedReason = 'address_not_picked';

const sharePromptsSeen = new Set<string>();

/**
 * Predefined analytics events for Where2Meet
 */
export const analyticsEvents = {
  /**
   * Track when a user creates a new event, as soon as the server returns it. `src` names the
   * page that started it.
   */
  createEvent: (eventId: string, { src }: { src?: string } = {}) => {
    trackEvent('create_event', {
      event_id: eventId,
      event_category: 'engagement',
      ...(src && { src }),
    });
  },

  /** Whether the place a link handed to the create page made it into the new event. */
  seedPlaceAdded: (eventId: string, added: boolean) => {
    trackEvent('seed_place_added', { event_id: eventId, added, event_category: 'engagement' });
  },

  /** Start was pressed but the create page stopped it before asking the server. */
  createBlocked: (reason: CreateBlockedReason) => {
    trackEvent('create_blocked', { reason, event_category: 'engagement' });
  },

  /** The server did not create the event. */
  createFailed: () => {
    trackEvent('create_failed', { event_category: 'engagement' });
  },

  /** An address search came back: how many suggestions showed, or that it failed. */
  addressLookup: (result: AddressLookup) => {
    if ('failed' in result) trackEvent('address_lookup_failed', { event_category: 'engagement' });
    else trackEvent('address_suggestions', { count: result.count, event_category: 'engagement' });
  },

  /** How "use my current location" ended. */
  locateMe: (result: LocateResult) => {
    trackEvent('locate_me', { result, event_category: 'engagement' });
  },

  /**
   * Track when a user joins an event as a participant
   */
  joinEvent: (eventId: string, participantId?: string) => {
    trackEvent('join_event', {
      event_id: eventId,
      participant_id: participantId,
      event_category: 'engagement',
    });
  },

  /**
   * Track when a user adds their location to an event
   */
  addLocation: (eventId: string, address?: string) => {
    trackEvent('add_location', {
      event_id: eventId,
      has_address: !!address,
      event_category: 'engagement',
    });
  },

  /**
   * Track when a user votes for a venue
   */
  voteVenue: (eventId: string, venueId: string, voteType: 'up' | 'down') => {
    trackEvent('vote_venue', {
      event_id: eventId,
      venue_id: venueId,
      vote_type: voteType,
      event_category: 'engagement',
    });
  },

  /**
   * Track when a user publishes/finalizes a meeting
   */
  publishMeeting: (eventId: string, venueId?: string) => {
    trackEvent('publish_meeting', {
      event_id: eventId,
      venue_id: venueId,
      event_category: 'conversion',
    });
  },

  /**
   * Track when a user shares an event
   */
  shareEvent: (eventId: string, method: 'link' | 'social', source?: ShareSource) => {
    trackEvent('share', {
      event_id: eventId,
      method,
      source,
      content_type: 'event',
      event_category: 'engagement',
    });
  },

  /**
   * Track when the organizer is shown "send the link" as the main next step, once per meeting
   * per page load: the people panel mounts again every time it opens.
   */
  sharePromptShown: (eventId: string, surface: 'desktop' | 'phone') => {
    if (sharePromptsSeen.has(eventId)) return;
    sharePromptsSeen.add(eventId);
    trackEvent('share_prompt_shown', {
      event_id: eventId,
      surface,
      event_category: 'engagement',
    });
  },

  /**
   * Track when organizer tutorial starts
   */
  tutorialStarted: (eventId: string) => {
    trackEvent('tutorial_started', {
      event_id: eventId,
      tutorial_type: 'organizer_first_time',
      event_category: 'engagement',
    });
  },

  /**
   * Track when a tutorial step is completed
   */
  tutorialStepCompleted: (eventId: string, step: number) => {
    trackEvent('tutorial_step_completed', {
      event_id: eventId,
      step_number: step,
      tutorial_type: 'organizer_first_time',
      event_category: 'engagement',
    });
  },

  /**
   * Track when tutorial is skipped
   */
  tutorialSkipped: (eventId: string, atStep: number) => {
    trackEvent('tutorial_skipped', {
      event_id: eventId,
      at_step: atStep,
      tutorial_type: 'organizer_first_time',
      event_category: 'engagement',
    });
  },

  /**
   * Track when tutorial is completed
   */
  tutorialCompleted: (eventId: string) => {
    trackEvent('tutorial_completed', {
      event_id: eventId,
      tutorial_type: 'organizer_first_time',
      event_category: 'engagement',
    });
  },

  /**
   * Track scroll depth milestone
   */
  scrollDepth: (depth: number, pagePath: string) => {
    trackEvent('scroll_depth', {
      scroll_depth: depth,
      page_path: pagePath,
      event_category: 'engagement',
    });
  },

  /**
   * Track engagement time milestone
   */
  engagementTime: (seconds: number, pagePath: string) => {
    trackEvent('engagement_time', {
      engagement_seconds: seconds,
      page_path: pagePath,
      event_category: 'engagement',
    });
  },

  /**
   * Track CTA click with context
   */
  ctaClick: (params: {
    ctaText: string;
    ctaLocation: string;
    ctaType: string;
    pagePath: string;
    destination?: string;
    customAttributes?: Record<string, string | number | boolean>;
  }) => {
    trackEvent('cta_click', {
      cta_text: params.ctaText,
      cta_location: params.ctaLocation,
      cta_type: params.ctaType,
      page_path: params.pagePath,
      destination: params.destination,
      event_category: 'conversion',
      ...params.customAttributes,
    });
  },

  /**
   * Track exit intent (user about to leave page)
   */
  exitIntent: (pagePath: string, timeOnPage: number) => {
    trackEvent('exit_intent', {
      page_path: pagePath,
      time_on_page: timeOnPage,
      event_category: 'engagement',
    });
  },

  /**
   * Track a click on a partner link under a blog post. `target` is the partner page it points at.
   */
  affiliateClick: (partner: string, post: string, target: string) => {
    trackEvent('affiliate_click', {
      partner,
      post,
      target,
      event_category: 'conversion',
    });
  },
};
