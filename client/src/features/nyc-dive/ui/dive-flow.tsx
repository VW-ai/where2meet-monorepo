'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, MapPin, Search, Share2 } from 'lucide-react';
import { apiErrorFromResponse } from '@/lib/api/client';
import { inNycAddress, NYC_BOUNDS } from '@/features/nyc-map/model/community';
import {
  searchPlacesAutocomplete,
  type PlacePrediction,
} from '@/shared/lib/google-maps/places-autocomplete';
import {
  depthOf,
  depthSquare,
  DIVE_PATH,
  meetupHref,
  missLine,
  PACKS_PATH,
  parseProgress,
  parseRoundResult,
  playerId,
  ROUND_MAX_DEPTH,
  shareText,
  totalDepth,
  type Dive,
  type DiveAnswer,
  type DiveRound,
  type RoundResult,
} from '../model/dive';
import { DepthGauge, DepthReading } from './depth-gauge';

const SEARCH_DELAY_MS = 300;
const FAILED = 'That dive did not count. Try again.';

const focusRing =
  'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16324a]';
const card = 'rounded-[24px] bg-white p-4 shadow-[0_2px_16px_rgba(23,37,45,0.08)] sm:p-6';
const secondaryButton = `inline-flex min-h-12 items-center justify-center gap-2 rounded-[14px] bg-[#eef1f4] px-3 text-[15px] font-semibold text-[#21252b] hover:bg-[#e4e8ec] ${focusRing}`;
const primaryButton = `inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[#16324a] px-3 text-[15px] font-semibold text-white hover:brightness-110 ${focusRing}`;

interface Sending {
  roundId: string;
  error: string | null;
  busy: boolean;
}

export function DiveFlow({ dive }: { dive: Dive }) {
  const [results, setResults] = useState<RoundResult[] | null>(null);
  const [revealing, setRevealing] = useState<RoundResult | null>(null);
  const [sending, setSending] = useState<Sending | null>(null);

  useEffect(() => {
    let active = true;
    const rounds = dive.rounds.map((round) => round.id).join(',');
    fetch(`/api/dive/progress?player=${playerId()}&rounds=${encodeURIComponent(rounds)}`, {
      cache: 'no-store',
    })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok) throw apiErrorFromResponse(response.status, body);
        return parseProgress(body);
      })
      .catch((error: unknown) => {
        console.error('[nyc-dive] Progress did not load:', error);
        return [];
      })
      .then((loaded) => {
        if (active) setResults(loaded);
      });
    return () => {
      active = false;
    };
  }, [dive.rounds]);

  if (!results) {
    return <div aria-hidden="true" className="h-[180px] rounded-[18px] bg-[#e9ecef]" />;
  }
  const resultOf = (round: DiveRound) => results.find((result) => result.roundId === round.id);
  const current = dive.rounds.findIndex((round) => !resultOf(round));
  const answered = dive.rounds.flatMap((round) => resultOf(round) ?? []);

  async function answer(round: DiveRound, placeId: string) {
    setSending({ roundId: round.id, error: null, busy: true });
    try {
      const response = await fetch('/api/dive/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roundId: round.id, playerId: playerId(), placeId }),
      });
      const body: unknown = await response.json().catch(() => ({}));
      if (!response.ok) throw apiErrorFromResponse(response.status, body);
      const result = parseRoundResult(body);
      if (!result) throw new Error(FAILED);
      setResults((previous) => [...(previous ?? []), result]);
      setRevealing(result);
      setSending(null);
    } catch (error) {
      setSending({
        roundId: round.id,
        error: error instanceof Error ? error.message : FAILED,
        busy: false,
      });
    }
  }

  const revealedIndex = revealing
    ? dive.rounds.findIndex((round) => round.id === revealing.roundId)
    : -1;
  const revealedRound = dive.rounds[revealedIndex];
  const currentRound = dive.rounds[current];
  const shownIndex = revealing ? revealedIndex : current;

  return (
    <div className="grid gap-5">
      {shownIndex >= 0 && <Progress dive={dive} results={results} index={shownIndex} />}
      {revealing && revealedRound ? (
        <Reveal
          round={revealedRound}
          result={revealing}
          last={current === -1}
          onNext={() => setRevealing(null)}
        />
      ) : currentRound ? (
        <Question
          key={currentRound.id}
          round={currentRound}
          sending={sending?.roundId === currentRound.id ? sending : null}
          onAnswer={(placeId) => void answer(currentRound, placeId)}
        />
      ) : (
        <Summary dive={dive} results={answered} />
      )}
    </div>
  );
}

function Progress({
  dive,
  results,
  index,
}: {
  dive: Dive;
  results: readonly RoundResult[];
  index: number;
}) {
  return (
    <div>
      <p className="text-[13px] font-semibold text-[#5b6169]">
        Question {index + 1} of {dive.rounds.length}
      </p>
      <ol aria-hidden="true" className="mt-2 flex gap-1.5">
        {dive.rounds.map((round, position) => {
          const result = results.find((candidate) => candidate.roundId === round.id);
          const fill = result
            ? result.answer.status === 'miss'
              ? 'bg-[#c9ced4]'
              : 'bg-[#3b84a1]'
            : position === index
              ? 'bg-[#16324a]'
              : 'bg-[#dfe3e8]';
          return <li key={round.id} className={`h-1.5 flex-1 rounded-full ${fill}`} />;
        })}
      </ol>
    </div>
  );
}

function Question({
  round,
  sending,
  onAnswer,
}: {
  round: DiveRound;
  sending: Sending | null;
  onAnswer: (placeId: string) => void;
}) {
  return (
    <section aria-labelledby={`q-${round.id}`} className="grid gap-4">
      <h2
        id={`q-${round.id}`}
        className="text-[26px] font-bold leading-[1.15] tracking-[-0.5px] sm:text-[32px]"
      >
        {round.prompt}
      </h2>
      <AnswerForm
        sending={sending?.busy ?? false}
        error={sending?.error ?? null}
        onDive={onAnswer}
      />
    </section>
  );
}

function picksLine(answer: Extract<DiveAnswer, { status: 'valid' }>, validTotal: number) {
  if (answer.picks === 1) return 'Only you picked this.';
  const others = answer.picks - 1;
  return `${others} other ${others === 1 ? 'diver' : 'divers'} picked this, of ${validTotal}.`;
}

function Reveal({
  round,
  result,
  last,
  onNext,
}: {
  round: DiveRound;
  result: RoundResult;
  last: boolean;
  onNext: () => void;
}) {
  const { answer, validTotal } = result;
  return (
    <section aria-label="Your answer" className={`flex gap-4 sm:gap-6 ${card}`}>
      <DepthGauge depth={answer.status === 'valid' ? answer.depth : null} />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[13px] leading-snug text-[#5b6169]">{round.prompt}</p>
        <p className="mt-2 truncate text-[15px] font-semibold">{answer.name}</p>
        {answer.status === 'valid' ? (
          <>
            <div className="mt-2">
              <DepthReading depth={answer.depth} />
            </div>
            <p className="mt-3 text-[16px] font-semibold leading-snug">
              {picksLine(answer, validTotal)}
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-[30px] font-bold leading-none tracking-[-1px] text-[#16324a] sm:text-[36px]">
              You surfaced
            </p>
            <p className="mt-3 text-[15px] leading-snug">{missLine(answer, round)}</p>
          </>
        )}
        <div className="mt-auto grid gap-2 pt-5">
          <button type="button" onClick={onNext} className={primaryButton} autoFocus>
            {last ? 'See your dive' : 'Next question'}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
          <Link href={meetupHref(answer)} className={secondaryButton}>
            <MapPin size={17} aria-hidden="true" />
            Plan a meetup here
          </Link>
        </div>
      </div>
    </section>
  );
}

function shortMiss(answer: Extract<DiveAnswer, { status: 'miss' }>): string {
  switch (answer.reason) {
    case 'area':
      return 'Outside NYC';
    case 'type':
      return 'Wrong kind of place';
    case 'borough':
      return 'Wrong borough';
    case 'reviews':
      return 'Review count missed';
    case 'rating':
      return 'Rating too low';
  }
}

function Summary({ dive, results }: { dive: Dive; results: readonly RoundResult[] }) {
  const max = dive.rounds.length * ROUND_MAX_DEPTH;
  const total = totalDepth(results);
  return (
    <div className="grid gap-6">
      <section aria-label="Your dive" className={`flex gap-4 sm:gap-6 ${card}`}>
        <DepthGauge depth={total} max={max} />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-[14px] font-semibold text-[#5b6169]">Your dive</p>
          <div className="mt-2">
            <DepthReading depth={total} />
          </div>
          <p className="mt-2 text-[14px] text-[#5b6169]">of {max} m possible</p>
          <p
            aria-label="Depth by question"
            className="mt-4 whitespace-nowrap text-[19px] leading-none sm:text-[24px]"
          >
            {results.map((result) => depthSquare(result.answer)).join('')}
          </p>
          <div className="mt-auto grid gap-2 pt-5">
            <ShareButton text={shareText(dive, results)} />
            <Link href={dive.kind === 'daily' ? PACKS_PATH : DIVE_PATH} className={secondaryButton}>
              {dive.kind === 'daily' ? 'Play a themed pack' : 'Play today’s dive'}
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="dive-answers">
        <h2 id="dive-answers" className="text-[17px] font-bold">
          Your answers
        </h2>
        <ol className="mt-2 grid">
          {dive.rounds.map((round) => {
            const result = results.find((candidate) => candidate.roundId === round.id);
            if (!result) return null;
            const { answer } = result;
            return (
              <li
                key={round.id}
                className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-b border-[#e6e9ec] py-3 last:border-b-0"
              >
                <p className="col-span-2 text-[13px] leading-snug text-[#5b6169]">{round.prompt}</p>
                <p className="min-w-0 truncate text-[15px] font-semibold">
                  <span aria-hidden="true" className="mr-2">
                    {depthSquare(answer)}
                  </span>
                  {answer.name}
                </p>
                <p className="text-right text-[14px] tabular-nums text-[#5b6169]">
                  {answer.status === 'valid' ? `${depthOf(answer)} m` : shortMiss(answer)}
                </p>
                <Link
                  href={meetupHref(answer)}
                  className={`col-span-2 inline-flex w-fit items-center gap-1.5 rounded-md text-[13px] font-semibold text-[#3b84a1] hover:underline ${focusRing}`}
                >
                  <MapPin size={14} aria-hidden="true" />
                  Plan a meetup here
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
      {dive.kind === 'daily' && (
        <p className="text-center text-[13px] text-[#5b6169]">
          A new dive at midnight, New York time.
        </p>
      )}
    </div>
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
      <p className="text-center text-[13px] text-[#5b6169]">One answer per question. No retries.</p>
    </form>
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
    <button type="button" onClick={() => void share()} className={primaryButton}>
      {copied ? <Check size={17} aria-hidden="true" /> : <Share2 size={17} aria-hidden="true" />}
      {copied ? 'Copied' : 'Share your dive'}
    </button>
  );
}
