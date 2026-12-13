import Link from 'next/link';
import { ArrowUpRight, MapPin, Star } from 'lucide-react';
import { mapsUrl } from '@/shared/lib/google-maps/place-link';
import { planHref, type PlanSeed } from '@/features/landing/model/plan-seed';
import { rememberPick } from '@/features/landing/model/suggested-place';
import { formatRating, type Credit, type PlaceSummary } from '../lib/places';
import type { CuratedPlace } from '../lib/catalog';
import styles from './places.module.css';

export function PlaceCard({
  place,
  details,
  index,
  seed,
}: {
  place: CuratedPlace;
  details?: PlaceSummary;
  index: number;
  seed: PlanSeed;
}) {
  const photo = details?.photo;
  return (
    <li className={styles.row}>
      <span className={styles.number} aria-hidden>
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className={styles.entry}>
        <h3>{place.label}</h3>
        {details && (
          <div className={styles.facts}>
            {details.type && <span>{details.type}</span>}
            {details.rating && (
              <span>
                <Star size={13} fill="currentColor" aria-hidden />
                <span className="sr-only">Rated </span>
                {formatRating(details.rating)}
              </span>
            )}
            {details.address && <span>{details.address}</span>}
          </div>
        )}
        {place.note && <p>{place.note}</p>}
        <div className={styles.actions}>
          <Link
            href={planHref({ ...seed, placeId: place.placeId })}
            prefetch={false}
            onNavigate={() => rememberPick(place.placeId, place.label)}
          >
            Plan here<span className="sr-only"> with friends at {place.label}</span>
            <ArrowUpRight size={16} aria-hidden />
          </Link>
          <a href={details?.mapsUrl ?? mapsUrl(place)} target="_blank" rel="noopener noreferrer">
            <MapPin size={14} aria-hidden />
            Map
            <span className="sr-only"> of {place.label} on Google Maps (opens in a new tab)</span>
          </a>
        </div>
      </div>
      {photo && (
        <div className={styles.livePhoto}>
          {/* Google's photos must bypass image optimizers and caches. */}
          <img src={photo.url} alt="" loading="lazy" />
          {photo.credits.length > 0 && (
            <p>
              Photo by <CreditLinks credits={photo.credits} />
            </p>
          )}
        </div>
      )}
    </li>
  );
}

export function PlacesCredits({ providers }: { providers: Credit[] }) {
  return (
    <div className={styles.attribution}>
      {providers.length > 0 && (
        <p>
          Data from <CreditLinks credits={providers} />
        </p>
      )}
      <p translate="no" className="font-[Roboto,Arial,sans-serif]">
        Google Maps
      </p>
    </div>
  );
}

function CreditLinks({ credits }: { credits: Credit[] }) {
  return credits.map((credit, index) => (
    <span key={`${credit.name}-${index}`}>
      {index > 0 && ', '}
      {credit.url ? (
        <a href={credit.url} target="_blank" rel="noopener noreferrer">
          {credit.name}
        </a>
      ) : (
        credit.name
      )}
    </span>
  ));
}
