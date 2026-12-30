'use client';

import { useEffect } from 'react';
import { phonePlan, usePhonePlanStore } from '@/features/meeting/model/phone-plan-store';

const KEY = 'w2mPlaces';

// Strict mode runs effects twice, and going back twice would leave the meeting
let leaving = false;

const inPlacesEntry = (state: unknown) => !!(state as Record<string, unknown> | null)?.[KEY];

/** Gives the places a history entry of their own, so Back goes to the people, not off the page. */
export function usePlacesHistory(onPlaces: boolean) {
  useEffect(() => {
    const inEntry = inPlacesEntry(window.history.state);
    if (onPlaces && !inEntry) {
      window.history.pushState({ [KEY]: true }, '');
    } else if (!onPlaces && inEntry && !leaving) {
      leaving = true;
      window.history.back();
    }
  }, [onPlaces]);

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      leaving = false;
      const { section } = usePhonePlanStore.getState();
      if (inPlacesEntry(event.state)) {
        phonePlan.seePlaces();
      } else if (section === 'places') {
        usePhonePlanStore.setState({ draft: null, pendingLike: null });
        phonePlan.showPeople();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => {
      leaving = false;
      window.removeEventListener('popstate', onPop);
    };
  }, []);
}
