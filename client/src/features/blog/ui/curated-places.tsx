'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { CuratedPlace } from '../lib/catalog';
import { dataProviders, type PlaceSummary } from '../lib/places';
import { PlaceCard, PlacesCredits } from './place-card';
import type { PlanSeed } from '@/features/landing/model/plan-seed';
import styles from './places.module.css';

interface Picks {
  places: readonly CuratedPlace[];
  seed: PlanSeed;
}

const PREVIEW = 3;

export function CuratedPlaces({ title, places, seed }: Picks & { title: string }) {
  const headingId = useId();
  const [requested, requestMore] = useState(false);
  return (
    <section aria-labelledby={headingId} className={styles.places}>
      <h2 id={headingId}>{title}</h2>
      <PlaceList places={places} seed={seed} start={0} end={PREVIEW} active />
      {places.length > PREVIEW && (
        <details
          className={styles.more}
          onToggle={(event) => {
            if (event.currentTarget.open) requestMore(true);
          }}
        >
          <summary>
            <span>See all {places.length} places</span>
            <span>Show fewer places</span>
            <ChevronDown size={17} aria-hidden />
          </summary>
          <PlaceList places={places} seed={seed} start={PREVIEW} active={requested} />
        </details>
      )}
    </section>
  );
}

/** Keep every note and link in the server HTML. Request Google's data only for
 * visible rows, once per group, and leave the list usable without a Maps key. */
function PlaceList({
  places,
  seed,
  start,
  end,
  active,
}: Picks & { start: number; end?: number; active: boolean }) {
  const list = useRef<HTMLOListElement>(null);
  const [found, setFound] = useState<ReadonlyMap<string, PlaceSummary>>();
  useEffect(() => {
    const node = list.current;
    if (
      !node ||
      !active ||
      !process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
      !('IntersectionObserver' in window)
    )
      return;
    let mounted = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const ids = places.slice(start, end).map((p) => p.placeId);
        import('../lib/google-places')
          .then(({ fetchPlaces }) => fetchPlaces(ids))
          .then((results) => {
            if (mounted) setFound(results);
          })
          .catch((error) => console.error('[CuratedPlaces] Google Maps failed:', error));
      },
      { rootMargin: '200px' }
    );
    observer.observe(node);
    return () => {
      mounted = false;
      observer.disconnect();
    };
  }, [places, start, end, active]);
  return (
    <>
      <ol start={start + 1} ref={list}>
        {places.slice(start, end).map((place, index) => (
          <PlaceCard
            key={place.placeId}
            place={place}
            details={found?.get(place.placeId)}
            index={start + index}
            seed={seed}
          />
        ))}
      </ol>
      {found && found.size > 0 && <PlacesCredits providers={dataProviders([...found.values()])} />}
    </>
  );
}
