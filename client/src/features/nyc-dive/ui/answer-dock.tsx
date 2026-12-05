'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Search } from 'lucide-react';
import { searchPlacesAutocomplete } from '@/shared/lib/google-maps/places-autocomplete';
import { areaCopy } from '../model/area';
import { searchCountries } from '../model/countries';
import type { DiveRound } from '../model/dive';
import { searchScope } from '../model/search-scope';
import { focusRing } from './dive-page';
import { EASE_OUT } from './street';

const SEARCH_DELAY_MS = 300;
const PRESS = { scale: 0.97 };
const SHOWN = 5;

interface Choice {
  id: string;
  name: string;
  detail: string | null;
}

interface Finder {
  find: (query: string) => Promise<Choice[]>;
  minLength: number;
  delay: number;
  placeholder: string;
  empty: string;
  pick: string;
}

/** How a round's answers are found: Google places in its area, or its list of countries. */
function finderOf(round: DiveRound): Finder {
  if (round.answerKind === 'country') {
    return {
      find: (query) =>
        Promise.resolve(
          searchCountries(round.choices, query).map(({ code, name }) => ({
            id: code,
            name,
            detail: null,
          }))
        ),
      minLength: 1,
      delay: 0,
      placeholder: 'Search a country',
      empty: 'No countries match.',
      pick: 'Pick a country',
    };
  }
  const { keep, ...scope } = searchScope(round.area);
  return {
    find: async (query) =>
      (await searchPlacesAutocomplete(query, scope)).filter(keep).map((prediction) => ({
        id: prediction.place_id,
        name: prediction.main_text,
        detail: prediction.secondary_text,
      })),
    minLength: 2,
    delay: SEARCH_DELAY_MS,
    ...areaCopy(round.area),
    pick: 'Pick a place',
  };
}

export function AnswerDock({
  round,
  sending,
  error,
  onAnswer,
}: {
  round: DiveRound;
  sending: boolean;
  error: string | null;
  onAnswer: (id: string) => void;
}) {
  const [finder] = useState(() => finderOf(round));
  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<Choice[]>([]);
  const [emptyQuery, setEmptyQuery] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Choice | null>(null);
  const searchId = useId();
  const reduce = useReducedMotion() ?? false;
  const timed = (seconds: number, delay = 0) =>
    reduce ? { duration: 0 } : { duration: seconds, ease: EASE_OUT, delay };

  useEffect(() => {
    if (chosen || query.trim().length < finder.minLength) {
      setPredictions([]);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      finder
        .find(query)
        .then((found) => {
          if (!active) return;
          setPredictions(found.slice(0, SHOWN));
          setEmptyQuery(found.length === 0 ? query : null);
        })
        .catch((searchError: unknown) => {
          console.error('[nyc-dive] Answer search failed:', searchError);
          if (active) setPredictions([]);
        });
    }, finder.delay);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, chosen, finder]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (chosen && !sending) onAnswer(chosen.id);
  }

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 28 }}
      transition={timed(0.28)}
      className="fixed inset-x-0 bottom-0 z-30 rounded-t-[22px] bg-white px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_24px_rgba(23,37,45,0.1)] md:static md:mt-6 md:rounded-none md:bg-transparent md:p-0 md:shadow-none"
    >
      <div className="mx-auto grid max-w-xl gap-2.5">
        <AnimatePresence initial={false}>
          {predictions.length > 0 && (
            <motion.ul
              aria-label={`Matching ${round.answerKind === 'country' ? 'countries' : 'places'}`}
              initial={{ opacity: 0, scaleY: 0.94, y: 8 }}
              animate={{ opacity: 1, scaleY: 1, y: 0 }}
              exit={{ opacity: 0, scaleY: 0.96, y: 6 }}
              transition={timed(0.2)}
              className="grid origin-bottom gap-0.5 rounded-[16px] bg-white p-1 shadow-[0_8px_28px_rgba(23,37,45,0.14)]"
            >
              {predictions.map((prediction, index) => (
                <motion.li
                  key={prediction.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={timed(0.22, index * 0.03)}
                >
                  <motion.button
                    type="button"
                    whileTap={PRESS}
                    transition={{ type: 'spring', stiffness: 700, damping: 30 }}
                    onClick={() => {
                      setChosen(prediction);
                      setPredictions([]);
                    }}
                    className={`w-full cursor-pointer rounded-xl px-3 py-2.5 text-left hover:bg-[#f4f1ec] ${focusRing}`}
                  >
                    <span className="block text-[15px] font-semibold leading-snug">
                      {prediction.name}
                    </span>
                    {prediction.detail && (
                      <span className="block truncate text-[13px] text-[#5b6169]">
                        {prediction.detail}
                      </span>
                    )}
                  </motion.button>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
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
            value={chosen ? chosen.name : query}
            onChange={(event) => {
              setChosen(null);
              setQuery(event.target.value);
            }}
            placeholder={finder.placeholder}
            className={`h-[52px] w-full rounded-[16px] border border-[#e3ddd2] bg-white pl-10 pr-3 text-[16px] ${focusRing}`}
          />
        </div>
        {!chosen && emptyQuery === query && (
          <p className="text-[13px] text-[#5b6169]">{finder.empty}</p>
        )}
        {error && (
          <p role="alert" className="text-[14px] font-medium text-[#b42318]">
            {error}
          </p>
        )}
        <motion.button
          type="submit"
          disabled={!chosen || sending}
          whileTap={chosen && !sending ? PRESS : undefined}
          animate={chosen ? { scale: [1, 1.03, 1] } : { scale: 1 }}
          transition={timed(0.28)}
          className={`min-h-[52px] cursor-pointer rounded-[16px] bg-[#bc3942] px-4 text-[16px] font-semibold text-white transition-opacity duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
        >
          {sending ? 'Sniffing…' : chosen ? `Go with ${chosen.name}` : finder.pick}
        </motion.button>
        <p className="text-center text-[13px] text-[#5b6169]">
          One answer per question. No retries.
        </p>
      </div>
    </motion.form>
  );
}
