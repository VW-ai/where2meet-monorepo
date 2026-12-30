'use client';

import { useEffect } from 'react';
import { useSignInNudge } from '@/features/auth/model/sign-in-nudge';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { phonePlan, usePhonePlanStore } from '@/features/meeting/model/phone-plan-store';

/** What Back closes, one step at a time: first whatever is on top, then the places. */
type Layer = 'places' | 'overlay';

const KEY = 'w2mLayers';

function openLayers(): Layer[] {
  const { section, timeSheet, ticketShown } = usePhonePlanStore.getState();
  const published = !!useMeetingStore.getState().currentEvent?.publishedAt;
  const onPlaces = section === 'places' && !published;
  const overlay = !!timeSheet || ticketShown || useSignInNudge.getState().nudge !== null;
  return [...(onPlaces ? ['places' as const] : []), ...(overlay ? ['overlay' as const] : [])];
}

function closeTop(layer: Layer) {
  if (layer === 'places') {
    usePhonePlanStore.setState({ draft: null, pendingLike: null });
    phonePlan.showPeople();
  } else if (useSignInNudge.getState().nudge) {
    useSignInNudge.getState().dismiss();
  } else {
    usePhonePlanStore.setState({ timeSheet: null, ticketShown: false });
  }
}

const layersIn = (state: unknown): Layer[] =>
  (state as Record<string, Layer[] | undefined> | null)?.[KEY] ?? [];

// A step back that this code asked for. It outlives a remount, so strict mode can't ask twice.
let settling = false;
let settled: Event | null = null;
/** The page these layers belong to. Its stores can still change once another page has opened. */
let meeting: string | null = null;

/** Makes the browser's history as deep as what is open. */
function sync() {
  if (settling || window.location.pathname !== meeting) return;
  const open = openLayers();
  const extra = layersIn(window.history.state).length - open.length;
  if (extra > 0) {
    settling = true;
    window.addEventListener(
      'popstate',
      (event) => {
        settling = false;
        settled = event;
        sync();
      },
      { once: true }
    );
    window.history.go(-extra);
    return;
  }
  for (let depth = open.length + extra + 1; depth <= open.length; depth += 1) {
    window.history.pushState({ [KEY]: open.slice(0, depth) }, '');
  }
  // ?ticket= has done its work once nothing is on top. The state is kept, as Next reads it.
  if (!open.includes('overlay') && window.location.search.includes('ticket=')) {
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }
}

/** Lets Back close what is open on the phone page before it leaves the meeting. */
export function usePhoneHistory(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const onPop = (event: PopStateEvent) => {
      if (settling || settled === event) return;
      const wanted = layersIn(event.state);
      const open = openLayers();
      if (wanted.includes('places') && open.length === 0) phonePlan.seePlaces();
      for (const layer of open.slice(wanted.length).reverse()) closeTop(layer);
      sync();
    };
    meeting = window.location.pathname;
    sync();
    const stops = [
      usePhonePlanStore.subscribe(sync),
      useMeetingStore.subscribe(sync),
      useSignInNudge.subscribe(sync),
    ];
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      stops.forEach((stop) => stop());
      // Next copies the state onto the page it opens, where these layers mean nothing
      if (window.location.pathname !== meeting && layersIn(window.history.state).length > 0) {
        window.history.replaceState({ ...window.history.state, [KEY]: undefined }, '');
      }
    };
  }, [ready]);
}
