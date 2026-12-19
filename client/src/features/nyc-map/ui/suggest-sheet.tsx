'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Check, Search } from 'lucide-react';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { apiErrorFromResponse } from '@/lib/api/client';
import {
  searchPlacesAutocomplete,
  type PlacePrediction,
} from '@/shared/lib/google-maps/places-autocomplete';
import { inNycAddress, NOTE_MAX, NYC_BOUNDS, type MapPlace } from '../model/community';
import { themePath, type LiveTheme } from '../model/themes';
import { focusRing, Sheet } from './place-sheet';

/** Each keystroke would be a billed Google request, so the search waits for a pause. */
const SEARCH_DELAY_MS = 300;

type Chosen = { placeId: string; name: string };
type Sending =
  | { status: 'editing'; error: string | null }
  | { status: 'sending' }
  | { status: 'sent'; label: string };

/**
 * A visitor suggests a place for this theme. It goes to review first, so the sheet says
 * the place shows on the map once it is approved, not right away.
 */
export function SuggestSheet({
  theme,
  places,
  onClose,
}: {
  theme: LiveTheme;
  places: readonly MapPlace[];
  onClose: () => void;
}) {
  const user = useAuthStore((state) => state.user);
  const authReady = useAuthStore((state) => state.isAuthInitialized);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);

  return (
    <Sheet label="Suggest a place" onClose={onClose}>
      <div className="grid gap-3 px-4 pb-5 pt-3 md:pt-4">
        <div>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="pr-8 font-bold leading-[1.12] focus:outline-none"
            style={{ fontFamily: 'var(--display)', fontSize: 'calc(23px * var(--display-scale))' }}
          >
            Suggest a place
          </h2>
          <p className="mt-1 text-[14px] leading-snug text-[var(--muted)]">
            Know a spot that belongs on {theme.title}? We check each suggestion, then add it to the
            map for everyone.
          </p>
        </div>
        {!authReady ? (
          <div aria-hidden="true" className="h-12 rounded-[14px] bg-[#eef1f4]" />
        ) : user ? (
          <SuggestForm theme={theme} places={places} onClose={onClose} />
        ) : (
          <Link
            href={`/auth/signin?next=${encodeURIComponent(themePath(theme))}`}
            className={`inline-flex min-h-12 items-center justify-center rounded-[14px] bg-[var(--accent)] px-4 text-[15px] font-semibold text-[var(--accent-ink)] hover:brightness-95 ${focusRing}`}
          >
            Sign in to suggest a place
          </Link>
        )}
      </div>
    </Sheet>
  );
}

function SuggestForm({
  theme,
  places,
  onClose,
}: {
  theme: LiveTheme;
  places: readonly MapPlace[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  // The query whose search found nothing in New York City, so the sheet can say so.
  const [emptyQuery, setEmptyQuery] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState<Sending>({ status: 'editing', error: null });
  const searchId = useId();
  const noteId = useId();

  useEffect(() => {
    if (chosen || query.trim().length < 2) {
      setPredictions([]);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      searchPlacesAutocomplete(query, { restriction: NYC_BOUNDS })
        .then((found) => {
          // The API refuses a place outside the five boroughs, so the search never offers one.
          const inNyc = found.filter((prediction) => inNycAddress(prediction.secondary_text));
          if (!active) return;
          setPredictions(inNyc.slice(0, 5));
          setEmptyQuery(inNyc.length === 0 ? query : null);
        })
        .catch((error: unknown) => {
          console.error('[nyc-map] Place search failed:', error);
          if (active) setPredictions([]);
        });
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, chosen]);

  const listed = chosen ? places.some((place) => place.placeId === chosen.placeId) : false;
  const canSend = chosen && !listed && note.trim() && sending.status === 'editing';

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!chosen || !canSend) return;
    setSending({ status: 'sending' });
    try {
      const response = await fetch('/api/theme-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeSlug: theme.slug, placeId: chosen.placeId, note }),
      });
      const body: unknown = await response.json().catch(() => ({}));
      if (!response.ok) throw apiErrorFromResponse(response.status, body);
      setSending({ status: 'sent', label: chosen.name });
    } catch (error) {
      setSending({
        status: 'editing',
        error: error instanceof Error ? error.message : 'That did not send. Try again.',
      });
    }
  }

  if (sending.status === 'sent') {
    return (
      <div role="status" className="grid gap-3">
        <p className="flex items-start gap-2 rounded-2xl bg-[var(--soft)] p-3 text-[15px] leading-snug">
          <Check size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--accent)]" />
          Thanks! {sending.label} goes on the map once we&apos;ve checked it.
        </p>
        <button
          type="button"
          onClick={onClose}
          className={`min-h-11 cursor-pointer rounded-[14px] bg-[#f1f2f4] px-4 text-sm font-semibold hover:bg-[#e8eaed] ${focusRing}`}
        >
          Back to the map
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="grid gap-3">
      <div className="grid gap-1.5">
        <label htmlFor={searchId} className="text-[13px] font-semibold">
          Place
        </label>
        <div className="relative">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
          />
          <input
            id={searchId}
            type="search"
            autoComplete="off"
            value={chosen ? chosen.name : query}
            onChange={(event) => {
              setChosen(null);
              setQuery(event.target.value);
            }}
            placeholder="Search a cafe, library, park…"
            className={`h-12 w-full rounded-[14px] border border-[#dfe3e8] bg-white pl-9 pr-3 text-[15px] ${focusRing}`}
          />
        </div>
        {predictions.length > 0 && (
          <ul
            aria-label="Matching places"
            className="grid gap-0.5 rounded-2xl border border-[#eceef1] p-1"
          >
            {predictions.map((prediction) => (
              <li key={prediction.place_id}>
                <button
                  type="button"
                  onClick={() => {
                    setChosen({ placeId: prediction.place_id, name: prediction.main_text });
                    setPredictions([]);
                  }}
                  className={`w-full cursor-pointer rounded-xl px-3 py-2 text-left hover:bg-[var(--soft)] ${focusRing}`}
                >
                  <span className="block text-[15px] font-semibold leading-snug">
                    {prediction.main_text}
                  </span>
                  <span className="block truncate text-[13px] text-[var(--muted)]">
                    {prediction.secondary_text}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!chosen && emptyQuery === query && (
          <p className="text-[13px] text-[var(--muted)]">
            No places in New York City match. This map only takes spots in the five boroughs.
          </p>
        )}
        {listed && (
          <p className="text-[13px] text-[var(--muted)]">That place is already on this map.</p>
        )}
      </div>
      <div className="grid gap-1.5">
        <label htmlFor={noteId} className="text-[13px] font-semibold">
          Why it belongs here
        </label>
        <textarea
          id={noteId}
          value={note}
          maxLength={NOTE_MAX}
          rows={3}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Long tables and outlets on the second floor."
          className={`w-full resize-none rounded-[14px] border border-[#dfe3e8] bg-white p-3 text-[15px] leading-snug ${focusRing}`}
        />
        <p className="text-right text-[12px] tabular-nums text-[var(--muted)]">
          {note.length}/{NOTE_MAX}
        </p>
      </div>
      {sending.status === 'editing' && sending.error && (
        <p role="alert" className="text-[14px] font-medium text-[#b42318]">
          {sending.error}
        </p>
      )}
      <button
        type="submit"
        disabled={!canSend}
        className={`min-h-12 cursor-pointer rounded-[14px] bg-[var(--accent)] px-4 text-[15px] font-semibold text-[var(--accent-ink)] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
      >
        {sending.status === 'sending' ? 'Sending…' : 'Send for review'}
      </button>
    </form>
  );
}
