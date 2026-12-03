'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Check, MapPin, Search, Share2 } from 'lucide-react';
import { apiErrorFromResponse } from '@/lib/api/client';
import { inNycAddress, NYC_BOUNDS } from '@/features/nyc-map/model/community';
import {
  searchPlacesAutocomplete,
  type PlacePrediction,
} from '@/shared/lib/google-maps/places-autocomplete';
import {
  meetupHref,
  missLine,
  parseResult,
  playerId,
  shareText,
  type DiveAnswer,
  type DiveQuestion,
  type DiveResult,
} from '../model/dive';
import { DepthGauge, DepthReading } from './depth-gauge';

const SEARCH_DELAY_MS = 300;

const focusRing =
  'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324a]';

type Answered = DiveResult & { answer: DiveAnswer };

type Phase =
  | { kind: 'loading' }
  | { kind: 'playing'; error: string | null }
  | { kind: 'sending' }
  | { kind: 'answered'; result: Answered };

function answered(result: DiveResult): result is Answered {
  return result.answer !== null;
}

export function DiveGame({ question }: { question: DiveQuestion }) {
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });

  useEffect(() => {
    let active = true;
    const url = `/api/dive/${encodeURIComponent(question.id)}/results?player=${playerId()}`;
    fetch(url, { cache: 'no-store' })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok) throw apiErrorFromResponse(response.status, body);
        return parseResult(body);
      })
      .then((result) => {
        if (!active) return;
        setPhase(
          answered(result) ? { kind: 'answered', result } : { kind: 'playing', error: null }
        );
      })
      .catch((error: unknown) => {
        console.error('[nyc-dive] Results did not load:', error);
        if (active) setPhase({ kind: 'playing', error: null });
      });
    return () => {
      active = false;
    };
  }, [question.id]);

  async function dive(placeId: string) {
    setPhase({ kind: 'sending' });
    try {
      const response = await fetch('/api/dive/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: question.id, playerId: playerId(), placeId }),
      });
      const body: unknown = await response.json().catch(() => ({}));
      if (!response.ok) throw apiErrorFromResponse(response.status, body);
      const result = parseResult(body);
      if (!answered(result)) throw new Error('That dive did not count. Try again.');
      setPhase({ kind: 'answered', result });
    } catch (error) {
      setPhase({
        kind: 'playing',
        error: error instanceof Error ? error.message : 'That dive did not count. Try again.',
      });
    }
  }

  if (phase.kind === 'loading') {
    return <div aria-hidden="true" className="h-[124px] rounded-[18px] bg-[#e9ecef]" />;
  }
  if (phase.kind === 'answered') return <DiveResultView result={phase.result} />;
  return (
    <AnswerForm
      sending={phase.kind === 'sending'}
      error={phase.kind === 'playing' ? phase.error : null}
      onDive={dive}
    />
  );
}

function AnswerForm({
  sending,
  error,
  onDive,
}: {
  sending: boolean;
  error: string | null;
  onDive: (placeId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [emptyQuery, setEmptyQuery] = useState<string | null>(null);
  const [chosen, setChosen] = useState<PlacePrediction | null>(null);
  const searchId = useId();

  useEffect(() => {
    if (chosen || query.trim().length < 2) {
      setPredictions([]);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      searchPlacesAutocomplete(query, { restriction: NYC_BOUNDS })
        .then((found) => {
          const inNyc = found.filter((prediction) => inNycAddress(prediction.secondary_text));
          if (!active) return;
          setPredictions(inNyc.slice(0, 5));
          setEmptyQuery(inNyc.length === 0 ? query : null);
        })
        .catch((searchError: unknown) => {
          console.error('[nyc-dive] Place search failed:', searchError);
          if (active) setPredictions([]);
        });
    }, SEARCH_DELAY_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, chosen]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (chosen && !sending) onDive(chosen.place_id);
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <label htmlFor={searchId} className="sr-only">
        Your answer
      </label>
      <div className="relative">
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5b6169]"
        />
        <input
          id={searchId}
          type="search"
          autoComplete="off"
          value={chosen ? chosen.main_text : query}
          onChange={(event) => {
            setChosen(null);
            setQuery(event.target.value);
          }}
          placeholder="Search a place in NYC"
          className={`h-14 w-full rounded-[16px] border border-[#dfe3e8] bg-white pl-10 pr-3 text-[16px] shadow-[0_2px_10px_rgba(23,37,45,0.06)] ${focusRing}`}
        />
      </div>
      {predictions.length > 0 && (
        <ul aria-label="Matching places" className="grid gap-0.5 rounded-[16px] bg-white p-1">
          {predictions.map((prediction) => (
            <li key={prediction.place_id}>
              <button
                type="button"
                onClick={() => {
                  setChosen(prediction);
                  setPredictions([]);
                }}
                className={`w-full cursor-pointer rounded-xl px-3 py-2.5 text-left hover:bg-[#eef3f6] ${focusRing}`}
              >
                <span className="block text-[15px] font-semibold leading-snug">
                  {prediction.main_text}
                </span>
                <span className="block truncate text-[13px] text-[#5b6169]">
                  {prediction.secondary_text}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!chosen && emptyQuery === query && (
        <p className="text-[13px] text-[#5b6169]">No places in New York City match.</p>
      )}
      {error && (
        <p role="alert" className="text-[14px] font-medium text-[#b42318]">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!chosen || sending}
        className={`min-h-14 cursor-pointer rounded-[16px] bg-[#16324a] px-4 text-[16px] font-semibold text-white transition-[filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
      >
        {sending ? 'Diving…' : chosen ? `Dive with ${chosen.main_text}` : 'Pick a place to dive'}
      </button>
      <p className="text-center text-[13px] text-[#5b6169]">One answer a day. No retries.</p>
    </form>
  );
}

function DiveResultView({ result }: { result: Answered }) {
  const { answer, question, validTotal, top } = result;
  return (
    <div className="grid gap-6">
      <section
        aria-label="Your dive"
        className="flex gap-4 rounded-[24px] bg-white p-4 shadow-[0_2px_16px_rgba(23,37,45,0.08)] sm:gap-6 sm:p-6"
      >
        <DepthGauge depth={answer.status === 'valid' ? answer.depth : null} />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="truncate text-[14px] font-semibold text-[#5b6169]">{answer.name}</p>
          {answer.status === 'valid' ? (
            <>
              <div className="mt-2">
                <DepthReading depth={answer.depth} />
              </div>
              <p className="mt-3 text-[17px] font-semibold leading-snug">
                {answer.picks === 1
                  ? 'Only you picked this.'
                  : `${answer.picks} of ${validTotal} divers picked this.`}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-[34px] font-bold leading-none tracking-[-1px] text-[#16324a] sm:text-[40px]">
                You surfaced
              </p>
              <p className="mt-3 text-[15px] leading-snug">{missLine(answer, question)}</p>
            </>
          )}
          <div className="mt-auto grid gap-2 pt-5">
            <ShareButton text={shareText(answer, question)} />
            <Link
              href={meetupHref(answer)}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-[14px] bg-[#eef1f4] px-3 text-[15px] font-semibold text-[#21252b] hover:bg-[#e4e8ec] ${focusRing}`}
            >
              <MapPin size={17} aria-hidden="true" />
              Plan a meetup here
            </Link>
          </div>
        </div>
      </section>

      {top.length > 0 && (
        <section aria-labelledby="dive-top">
          <h2 id="dive-top" className="text-[17px] font-bold">
            Most picked today
          </h2>
          <ol className="mt-2 grid">
            {top.map((pick, index) => {
              const mine = pick.placeId === answer.placeId;
              return (
                <li
                  key={pick.placeId}
                  className="flex items-baseline gap-3 border-b border-[#e6e9ec] py-2.5 last:border-b-0"
                >
                  <span className="w-4 text-[13px] tabular-nums text-[#5b6169]">{index + 1}</span>
                  <span
                    className={`min-w-0 flex-1 truncate text-[15px] ${mine ? 'font-bold' : ''}`}
                  >
                    {pick.name}
                    {mine && <span className="ml-2 text-[13px] text-[#3b84a1]">You</span>}
                  </span>
                  <span className="text-[13px] tabular-nums text-[#5b6169]">
                    {pick.picks} {pick.picks === 1 ? 'diver' : 'divers'}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      <p className="text-center text-[13px] text-[#5b6169]">
        A new question at midnight, New York time.
      </p>
    </div>
  );
}

function ShareButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[#16324a] px-3 text-[15px] font-semibold text-white hover:brightness-110 ${focusRing}`}
    >
      {copied ? <Check size={17} aria-hidden="true" /> : <Share2 size={17} aria-hidden="true" />}
      {copied ? 'Copied' : 'Share your dive'}
    </button>
  );
}
