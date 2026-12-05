'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Search } from 'lucide-react';
import {
  searchPlacesAutocomplete,
  type PlacePrediction,
} from '@/shared/lib/google-maps/places-autocomplete';
import type { Area } from '../model/dive';
import { searchScope } from '../model/search-scope';
import { focusRing } from './dive-page';
import { EASE_OUT } from './street';

const SEARCH_DELAY_MS = 300;
const PRESS = { scale: 0.97 };

export function AnswerDock({
  area,
  sending,
  error,
  onAnswer,
}: {
  area: Area;
  sending: boolean;
  error: string | null;
  onAnswer: (placeId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [emptyQuery, setEmptyQuery] = useState<string | null>(null);
  const [chosen, setChosen] = useState<PlacePrediction | null>(null);
  const searchId = useId();
  const reduce = useReducedMotion() ?? false;
  const timed = (seconds: number, delay = 0) =>
    reduce ? { duration: 0 } : { duration: seconds, ease: EASE_OUT, delay };

  useEffect(() => {
    if (chosen || query.trim().length < 2) {
      setPredictions([]);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      const { keep, ...scope } = searchScope(area);
      searchPlacesAutocomplete(query, scope)
        .then((found) => {
          const inArea = found.filter(keep);
          if (!active) return;
          setPredictions(inArea.slice(0, 5));
          setEmptyQuery(inArea.length === 0 ? query : null);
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
  }, [query, chosen, area]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (chosen && !sending) onAnswer(chosen.place_id);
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
              aria-label="Matching places"
              initial={{ opacity: 0, scaleY: 0.94, y: 8 }}
              animate={{ opacity: 1, scaleY: 1, y: 0 }}
              exit={{ opacity: 0, scaleY: 0.96, y: 6 }}
              transition={timed(0.2)}
              className="grid origin-bottom gap-0.5 rounded-[16px] bg-white p-1 shadow-[0_8px_28px_rgba(23,37,45,0.14)]"
            >
              {predictions.map((prediction, index) => (
                <motion.li
                  key={prediction.place_id}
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
                      {prediction.main_text}
                    </span>
                    <span className="block truncate text-[13px] text-[#5b6169]">
                      {prediction.secondary_text}
                    </span>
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
            value={chosen ? chosen.main_text : query}
            onChange={(event) => {
              setChosen(null);
              setQuery(event.target.value);
            }}
            placeholder="Search a place in NYC"
            className={`h-[52px] w-full rounded-[16px] border border-[#e3ddd2] bg-white pl-10 pr-3 text-[16px] ${focusRing}`}
          />
        </div>
        {!chosen && emptyQuery === query && (
          <p className="text-[13px] text-[#5b6169]">No places in New York City match.</p>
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
          {sending ? 'Sniffing…' : chosen ? `Go with ${chosen.main_text}` : 'Pick a place'}
        </motion.button>
        <p className="text-center text-[13px] text-[#5b6169]">
          One answer per question. No retries.
        </p>
      </div>
    </motion.form>
  );
}
